/**
 * Comprehensive React component for displaying and managing attendance records in a table format 
 * for the School Management System PWA. Implements offline-first attendance data display with 
 * role-based access control, real-time filtering, bulk operations, and educational compliance.
 * 
 * Provides responsive mobile-first design with touch-friendly interactions, FERPA-compliant 
 * data masking, optimistic UI updates, and seamless integration with background sync for 
 * reliable attendance management in resource-constrained educational environments.
 * 
 * @fileoverview AttendanceList component for educational attendance management
 * @version 1.0.0
 * @author School Management System Team  
 * @since 2024
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react'; // ^18.0.0
import {
  AttendanceRecord,
  AttendanceStatus,
  AttendanceFilter,
  DailyAttendance,
  BulkAttendanceOperation,
  AttendanceValidationRule,
  SyncStatus
} from '../../types/attendance';
import { Student } from '../../types/student';
import { DateRange } from '../../types/auth';
import { DataTable, DataTableProps } from '../common/Tables/DataTable';
import { StudentCard } from '../common/Cards/StudentCard';
import { AttendanceService } from '../../services/database/attendanceService';
import { useAuth } from '../../hooks/useAuth';
import { useAsyncOperation } from '../../hooks/useAsyncOperation';
import { STUDENT_PERMISSIONS } from '../../constants/permissions';
import { formatDate, formatTime, isAttendanceDateValid } from '../../utils/dateTime';

// Global constants for attendance list configuration and educational standards
const ATTENDANCE_LIST_PAGE_SIZE = 50;
const ATTENDANCE_STATUS_COLORS = {
  PRESENT: '#4CAF50',
  ABSENT: '#F44336', 
  TARDY: '#FF9800',
  EXCUSED_ABSENT: '#2196F3'
};
const MOBILE_BREAKPOINT = 768;
const REFRESH_INTERVAL = 300000; // 5 minutes

/**
 * Props interface for AttendanceList component with comprehensive filtering, 
 * bulk operations, and event handling configuration for educational contexts
 */
export interface AttendanceListProps {
  /** Class identifier to filter attendance records */
  classId?: string;
  /** Array of specific student IDs to display */
  studentIds?: string[];
  /** Date range for filtering attendance records */
  dateRange?: DateRange;
  /** Whether to show filtering controls */
  showFilters?: boolean;
  /** Whether to enable bulk operation capabilities */
  allowBulkOperations?: boolean;
  /** Callback when attendance record is updated */
  onAttendanceUpdate?: (record: AttendanceRecord) => void;
  /** Callback when student is selected from the list */
  onStudentSelect?: (studentId: string) => void;
  /** Additional CSS classes for styling */
  className?: string;
}

/**
 * Enhanced attendance list item interface combining attendance records with 
 * student data and display properties for comprehensive educational display
 */
export interface AttendanceListItem {
  /** Complete attendance record data */
  attendanceRecord: AttendanceRecord;
  /** Associated student information */
  student: Student;
  /** Formatted display name for the student */
  displayName: string;
  /** Color code for attendance status visualization */
  statusColor: string;
  /** Formatted date string for display */
  formattedDate: string;
  /** Formatted time string for display */
  formattedTime: string;
  /** Whether current user can edit this record */
  canEdit: boolean;
  /** Synchronization status for offline operations */
  syncStatus: SyncStatus;
}

/**
 * Internal state interface for attendance list component with comprehensive 
 * data management, filtering, selection, and synchronization state
 */
export interface AttendanceListState {
  /** Raw attendance records from database */
  attendanceRecords: AttendanceRecord[];
  /** Processed and filtered attendance items for display */
  filteredRecords: AttendanceListItem[];
  /** Array of selected record IDs for bulk operations */
  selectedRecords: string[];
  /** Current filter configuration */
  filters: AttendanceFilter;
  /** Loading state for data operations */
  loading: boolean;
  /** Error message if any operation fails */
  error: string | null;
  /** Timestamp of last data refresh */
  lastRefresh: number;
  /** Whether more data is available for pagination */
  hasMoreData: boolean;
}

/**
 * Action handler interface for attendance list operations including comprehensive
 * CRUD operations, filtering, bulk operations, and data export capabilities
 */
export interface AttendanceListActions {
  /** Refresh attendance data from local database and trigger sync */
  handleRefresh: () => Promise<void>;
  /** Update filter configuration and refresh display */
  handleFilterChange: (filters: Partial<AttendanceFilter>) => void;
  /** Update individual attendance record with optimistic UI */
  handleAttendanceUpdate: (recordId: string, status: AttendanceStatus) => Promise<void>;
  /** Perform bulk attendance status updates */
  handleBulkUpdate: (recordIds: string[], status: AttendanceStatus) => Promise<void>;
  /** Handle selection changes for bulk operations */
  handleSelectionChange: (selectedIds: string[]) => void;
  /** Load additional records for pagination */
  handleLoadMore: () => Promise<void>;
  /** Export attendance data in specified format */
  handleExport: (format: 'csv' | 'pdf') => Promise<void>;
}

/**
 * Main AttendanceList component providing comprehensive attendance record display
 * and management with offline-first capabilities and educational compliance
 */
const AttendanceList: React.FC<AttendanceListProps> = ({
  classId,
  studentIds,
  dateRange,
  showFilters = true,
  allowBulkOperations = true,
  onAttendanceUpdate,
  onStudentSelect,
  className = ''
}) => {
  // Authentication and permissions
  const { user, hasPermission, canAccessClass } = useAuth();
  
  // Async operation management for data operations
  const {
    execute: executeAttendanceOperation,
    isLoading: isOperationLoading,
    error: operationError,
    data: operationData
  } = useAsyncOperation();

  // Component state management
  const [state, setState] = useState<AttendanceListState>({
    attendanceRecords: [],
    filteredRecords: [],
    selectedRecords: [],
    filters: {
      studentIds: studentIds || [],
      classIds: classId ? [classId] : [],
      status: [],
      dateRange: dateRange || {
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        endDate: new Date()
      }
    },
    loading: false,
    error: null,
    lastRefresh: 0,
    hasMoreData: true
  });

  // Check user permissions for attendance operations
  const canViewAttendance = useMemo(() => {
    return hasPermission(STUDENT_PERMISSIONS.VIEW_ATTENDANCE.id);
  }, [hasPermission]);

  const canEditAttendance = useMemo(() => {
    return hasPermission(STUDENT_PERMISSIONS.EDIT_ATTENDANCE.id);
  }, [hasPermission]);

  /**
   * Load attendance records with educational context validation and offline support
   */
  const loadAttendanceRecords = useCallback(async () => {
    if (!canViewAttendance) {
      setState(prev => ({ 
        ...prev, 
        error: 'Insufficient permissions to view attendance records' 
      }));
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const result = await executeAttendanceOperation(async () => {
        // Query attendance with current filters
        const records = await AttendanceService.queryAttendance(state.filters, {
          limit: ATTENDANCE_LIST_PAGE_SIZE,
          offset: state.attendanceRecords.length,
          orderBy: 'attendanceDate',
          orderDirection: 'DESC'
        });

        return records;
      });

      if (result) {
        setState(prev => ({
          ...prev,
          attendanceRecords: [...prev.attendanceRecords, ...result],
          lastRefresh: Date.now(),
          hasMoreData: result.length === ATTENDANCE_LIST_PAGE_SIZE,
          loading: false
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to load attendance records',
        loading: false
      }));
    }
  }, [canViewAttendance, state.filters, state.attendanceRecords.length, executeAttendanceOperation]);

  /**
   * Process raw attendance records into enhanced display items with student data
   */
  const processAttendanceRecords = useCallback(async (records: AttendanceRecord[]): Promise<AttendanceListItem[]> => {
    const processedItems: AttendanceListItem[] = [];

    for (const record of records) {
      try {
        // Get student data for this attendance record
        const student = await AttendanceService.getStudentForAttendance(record.studentId);
        if (!student) continue;

        // Check if user can access this specific record
        const canAccessRecord = classId ? canAccessClass(record.classId) : true;
        if (!canAccessRecord) continue;

        // Create enhanced attendance item
        const item: AttendanceListItem = {
          attendanceRecord: record,
          student,
          displayName: `${student.personalInfo.firstName} ${student.personalInfo.lastName}`,
          statusColor: ATTENDANCE_STATUS_COLORS[record.status] || '#9E9E9E',
          formattedDate: formatDate(record.attendanceDate, { includeYear: true }),
          formattedTime: record.timestamp ? formatTime(new Date(record.timestamp)) : '',
          canEdit: canEditAttendance && canAccessRecord,
          syncStatus: record.syncStatus
        };

        processedItems.push(item);
      } catch (error) {
        console.warn(`Failed to process attendance record ${record.attendanceId}:`, error);
      }
    }

    return processedItems;
  }, [classId, canAccessClass, canEditAttendance]);

  /**
   * Update filtered records when raw records or filters change
   */
  useEffect(() => {
    const updateFilteredRecords = async () => {
      const processedItems = await processAttendanceRecords(state.attendanceRecords);
      
      // Apply additional filtering based on current filter state
      const filtered = processedItems.filter(item => {
        // Filter by student IDs if specified
        if (state.filters.studentIds.length > 0 && 
            !state.filters.studentIds.includes(item.attendanceRecord.studentId)) {
          return false;
        }

        // Filter by attendance status if specified
        if (state.filters.status.length > 0 && 
            !state.filters.status.includes(item.attendanceRecord.status)) {
          return false;
        }

        // Filter by date range
        if (state.filters.dateRange) {
          const recordDate = new Date(item.attendanceRecord.attendanceDate);
          if (recordDate < state.filters.dateRange.startDate || 
              recordDate > state.filters.dateRange.endDate) {
            return false;
          }
        }

        return true;
      });

      setState(prev => ({ ...prev, filteredRecords: filtered }));
    };

    updateFilteredRecords();
  }, [state.attendanceRecords, state.filters, processAttendanceRecords]);

  /**
   * Action handlers for attendance list operations
   */
  const actions: AttendanceListActions = {
    handleRefresh: useCallback(async () => {
      setState(prev => ({ ...prev, attendanceRecords: [] }));
      await loadAttendanceRecords();
    }, [loadAttendanceRecords]),

    handleFilterChange: useCallback((newFilters: Partial<AttendanceFilter>) => {
      setState(prev => ({
        ...prev,
        filters: { ...prev.filters, ...newFilters },
        attendanceRecords: [] // Reset records to trigger fresh load
      }));
    }, []),

    handleAttendanceUpdate: useCallback(async (recordId: string, status: AttendanceStatus) => {
      if (!canEditAttendance) {
        setState(prev => ({ 
          ...prev, 
          error: 'Insufficient permissions to edit attendance' 
        }));
        return;
      }

      try {
        await executeAttendanceOperation(async () => {
          const result = await AttendanceService.updateAttendanceRecord(recordId, {
            status,
            lastModifiedBy: user?.id || 'unknown',
            timestamp: Date.now()
          });

          // Optimistic UI update
          setState(prev => ({
            ...prev,
            attendanceRecords: prev.attendanceRecords.map(record =>
              record.attendanceId === recordId
                ? { ...record, status, syncStatus: SyncStatus.PENDING }
                : record
            )
          }));

          // Notify parent component
          if (onAttendanceUpdate && result) {
            onAttendanceUpdate(result);
          }

          return result;
        });

      } catch (error) {
        setState(prev => ({
          ...prev,
          error: error instanceof Error ? error.message : 'Failed to update attendance'
        }));
      }
    }, [canEditAttendance, user?.id, executeAttendanceOperation, onAttendanceUpdate]),

    handleBulkUpdate: useCallback(async (recordIds: string[], status: AttendanceStatus) => {
      if (!canEditAttendance || !allowBulkOperations) {
        setState(prev => ({ 
          ...prev, 
          error: 'Insufficient permissions for bulk operations' 
        }));
        return;
      }

      try {
        await executeAttendanceOperation(async () => {
          const bulkOperation: BulkAttendanceOperation = {
            operationId: `bulk_${Date.now()}`,
            operation: 'UPDATE',
            recordIds,
            data: { status },
            timestamp: Date.now(),
            userId: user?.id || 'unknown'
          };

          const results = await AttendanceService.executeBulkOperation(bulkOperation);

          // Optimistic UI update for all records
          setState(prev => ({
            ...prev,
            attendanceRecords: prev.attendanceRecords.map(record =>
              recordIds.includes(record.attendanceId)
                ? { ...record, status, syncStatus: SyncStatus.PENDING }
                : record
            ),
            selectedRecords: [] // Clear selection after bulk update
          }));

          return results;
        });

      } catch (error) {
        setState(prev => ({
          ...prev,
          error: error instanceof Error ? error.message : 'Failed to perform bulk update'
        }));
      }
    }, [canEditAttendance, allowBulkOperations, user?.id, executeAttendanceOperation]),

    handleSelectionChange: useCallback((selectedIds: string[]) => {
      setState(prev => ({ ...prev, selectedRecords: selectedIds }));
    }, []),

    handleLoadMore: useCallback(async () => {
      if (state.hasMoreData && !state.loading) {
        await loadAttendanceRecords();
      }
    }, [state.hasMoreData, state.loading, loadAttendanceRecords]),

    handleExport: useCallback(async (format: 'csv' | 'pdf') => {
      try {
        await executeAttendanceOperation(async () => {
          const exportData = state.filteredRecords.map(item => ({
            studentName: item.displayName,
            studentId: item.student.studentId,
            className: item.attendanceRecord.classId,
            date: item.formattedDate,
            time: item.formattedTime,
            status: item.attendanceRecord.status,
            notes: item.attendanceRecord.notes || ''
          }));

          // Export using appropriate service
          if (format === 'csv') {
            const { exportToCSV } = await import('../../utils/csvExport');
            await exportToCSV(exportData, `attendance_${Date.now()}.csv`);
          } else {
            const { generatePDF } = await import('../../utils/pdfGeneration');
            await generatePDF(exportData, `attendance_${Date.now()}.pdf`);
          }
        });

      } catch (error) {
        setState(prev => ({
          ...prev,
          error: error instanceof Error ? error.message : 'Failed to export data'
        }));
      }
    }, [state.filteredRecords, executeAttendanceOperation])
  };

  /**
   * Load initial data on component mount and when filters change
   */
  useEffect(() => {
    loadAttendanceRecords();
  }, [loadAttendanceRecords]);

  /**
   * Set up periodic refresh for real-time updates
   */
  useEffect(() => {
    const refreshInterval = setInterval(() => {
      if (!state.loading && Date.now() - state.lastRefresh > REFRESH_INTERVAL) {
        actions.handleRefresh();
      }
    }, REFRESH_INTERVAL);

    return () => clearInterval(refreshInterval);
  }, [actions, state.loading, state.lastRefresh]);

  /**
   * Define table columns for DataTable component
   */
  const tableColumns = useMemo(() => [
    {
      id: 'student',
      header: 'Student',
      accessor: 'displayName',
      sortable: true,
      render: (item: AttendanceListItem) => (
        <StudentCard
          student={item.student}
          onClick={() => onStudentSelect?.(item.student.studentId)}
          showPhoto={true}
          privacyLevel="BASIC"
          className="cursor-pointer hover:bg-gray-50"
        />
      )
    },
    {
      id: 'date',
      header: 'Date',
      accessor: 'formattedDate',
      sortable: true,
      className: 'text-sm text-gray-600'
    },
    {
      id: 'time',
      header: 'Time',
      accessor: 'formattedTime',
      sortable: false,
      className: 'text-sm text-gray-500'
    },
    {
      id: 'status',
      header: 'Status',
      accessor: 'attendanceRecord.status',
      sortable: true,
      render: (item: AttendanceListItem) => (
        <div className="flex items-center space-x-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: item.statusColor }}
          />
          <span className="text-sm font-medium">
            {item.attendanceRecord.status.replace('_', ' ')}
          </span>
          {item.syncStatus === SyncStatus.PENDING && (
            <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" 
                 title="Sync pending" />
          )}
        </div>
      )
    },
    {
      id: 'notes',
      header: 'Notes',
      accessor: 'attendanceRecord.notes',
      sortable: false,
      className: 'text-sm text-gray-600 max-w-xs truncate'
    },
    {
      id: 'actions',
      header: 'Actions',
      accessor: '',
      sortable: false,
      render: (item: AttendanceListItem) => (
        item.canEdit && (
          <div className="flex space-x-2">
            {Object.values(AttendanceStatus).map(status => (
              <button
                key={status}
                onClick={() => actions.handleAttendanceUpdate(
                  item.attendanceRecord.attendanceId, 
                  status
                )}
                className={`px-2 py-1 text-xs rounded ${
                  item.attendanceRecord.status === status
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
                disabled={isOperationLoading}
              >
                {status.replace('_', ' ')}
              </button>
            ))}
          </div>
        )
      )
    }
  ], [actions, onStudentSelect, isOperationLoading]);

  // Show error if no permissions
  if (!canViewAttendance) {
    return (
      <div className="flex items-center justify-center h-64 bg-red-50 rounded-lg">
        <div className="text-center">
          <div className="text-red-600 text-lg font-semibold mb-2">Access Denied</div>
          <div className="text-red-500">You don't have permission to view attendance records.</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`attendance-list ${className}`}>
      {/* Header with actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 space-y-4 sm:space-y-0">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Attendance Records</h2>
          <p className="text-sm text-gray-600">
            {state.filteredRecords.length} records
            {state.lastRefresh > 0 && (
              <span className="ml-2">
                • Last updated {formatTime(new Date(state.lastRefresh))}
              </span>
            )}
          </p>
        </div>

        <div className="flex space-x-3">
          <button
            onClick={actions.handleRefresh}
            disabled={state.loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {state.loading ? 'Refreshing...' : 'Refresh'}
          </button>

          {allowBulkOperations && state.selectedRecords.length > 0 && (
            <div className="flex space-x-2">
              {Object.values(AttendanceStatus).map(status => (
                <button
                  key={status}
                  onClick={() => actions.handleBulkUpdate(state.selectedRecords, status)}
                  disabled={isOperationLoading}
                  className="px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 disabled:opacity-50"
                >
                  Mark as {status.replace('_', ' ')}
                </button>
              ))}
            </div>
          )}

          <div className="flex space-x-2">
            <button
              onClick={() => actions.handleExport('csv')}
              disabled={state.filteredRecords.length === 0}
              className="px-3 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50"
            >
              Export CSV
            </button>
            <button
              onClick={() => actions.handleExport('pdf')}
              disabled={state.filteredRecords.length === 0}
              className="px-3 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50"
            >
              Export PDF
            </button>
          </div>
        </div>
      </div>

      {/* Error display */}
      {(state.error || operationError) && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex">
            <div className="text-red-600 text-sm">
              {state.error || operationError}
            </div>
          </div>
        </div>
      )}

      {/* Main data table */}
      <DataTable
        data={state.filteredRecords}
        columns={tableColumns}
        loading={state.loading || isOperationLoading}
        onRowClick={(item) => onStudentSelect?.(item.student.studentId)}
        selectable={allowBulkOperations}
        selectedRows={state.selectedRecords}
        onSelectionChange={actions.handleSelectionChange}
        educationalContext={{
          complianceLevel: 'FERPA',
          userRole: user?.role || 'unknown',
          schoolId: user?.schoolId || '',
          auditLogging: true
        }}
        virtualScrolling={true}
        stickyHeader={true}
        responsive={true}
        className="shadow-sm"
      />

      {/* Load more button */}
      {state.hasMoreData && (
        <div className="mt-6 text-center">
          <button
            onClick={actions.handleLoadMore}
            disabled={state.loading}
            className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50"
          >
            {state.loading ? 'Loading...' : 'Load More Records'}
          </button>
        </div>
      )}

      {/* Empty state */}
      {!state.loading && state.filteredRecords.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 text-lg mb-2">No attendance records found</div>
          <div className="text-gray-500 text-sm">
            Try adjusting your filters or check back later.
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceList;
export type { AttendanceListProps, AttendanceListItem, AttendanceListState, AttendanceListActions };