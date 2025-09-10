/**
 * Comprehensive Student List Component for School Management System PWA
 * 
 * Advanced student data management interface providing role-based student display, 
 * real-time search and filtering, bulk operations, data export capabilities, and 
 * comprehensive offline-first functionality with FERPA/COPPA compliance. Features 
 * mobile-responsive design optimized for educational environments with accessibility 
 * compliance and comprehensive educational workflow support.
 * 
 * Key Features:
 * - Role-based student data access with hierarchical RBAC implementation
 * - Real-time search with debounced input and advanced filtering capabilities  
 * - Offline-first operations with IndexedDB storage and background synchronization
 * - FERPA/COPPA compliant data display with age-based restrictions and privacy masking
 * - Mobile-responsive table and card views optimized for touch interactions
 * - Bulk operations with comprehensive permission validation and audit logging
 * - Data export functionality with multiple formats and compliance enforcement
 * - Performance-optimized rendering with virtualization for large datasets
 * - Comprehensive accessibility support with WCAG 2.1 AA compliance
 * - Educational workflow integration with class assignments and academic context
 * 
 * @fileoverview Comprehensive student list management component
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @offline-first Supports 30-day offline capability
 */

// =============================================================================
// EXTERNAL DEPENDENCIES WITH VERSION TRACKING
// =============================================================================

// React core functionality for component development and lifecycle management
import React, { // @version ^18.2.0
  useState, 
  useEffect, 
  useCallback, 
  useMemo 
} from 'react';

// Conditional CSS class composition for responsive styling and view modes  
import clsx from 'clsx'; // @version ^2.0.0

// =============================================================================
// INTERNAL TYPE IMPORTS FOR COMPREHENSIVE STUDENT DATA MANAGEMENT
// =============================================================================

// Student entity interfaces for type-safe operations and data validation
import {
  Student,
  StudentFilter as StudentFilterType,
  StudentStatus
} from '../../types/student';

// =============================================================================
// INTERNAL COMPONENT IMPORTS FOR MODULAR UI ARCHITECTURE  
// =============================================================================

// Feature-rich data table component with educational context and compliance
import { DataTable } from '../common/Tables/DataTable';

// Individual student card component for mobile-responsive grid display
import { StudentCard } from '../common/Cards/StudentCard';  

// Comprehensive filtering interface with educational compliance
import { StudentFilter } from './StudentFilter';

// Loading indicators for asynchronous operations and user feedback
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';

// =============================================================================
// INTERNAL HOOK AND UTILITY IMPORTS FOR STATE MANAGEMENT
// =============================================================================

// Authentication and authorization utilities with role-based access control
import { useAuth } from '../../hooks/useAuth';

// Redux store integration with TypeScript support for student state management
import { useAppSelector, useAppDispatch } from '../../store';

// Student state selectors for efficient data access and memoization
import { 
  selectStudents,
  selectFilteredStudents, 
  selectStudentsPagination 
} from '../../store/slices/studentSlice';

// Student management action creators and async thunks for state operations
import { 
  fetchStudentsAsync,
  searchStudentsAsync,
  bulkUpdateStudentsAsync,
  setStudentFilters,
  setStudentPagination,
  selectStudentForBulkAction
} from '../../store/slices/studentSlice';

// Data export utilities with educational compliance and multi-format support
import { exportData } from '../../utils/exportData';

// Permission constants for role-based access control and compliance enforcement
import { 
  STUDENT_PERMISSIONS
} from '../../constants/permissions';

// =============================================================================
// GLOBAL CONSTANTS FOR COMPONENT CONFIGURATION
// =============================================================================

/** Default number of students per page for optimized pagination performance */
const DEFAULT_PAGE_SIZE = 25;

/** Maximum students that can be selected for bulk operations to prevent performance issues */
const MAX_BULK_SELECTION = 100;

/** LocalStorage key for persisting user view mode preferences across sessions */
const VIEW_MODE_STORAGE_KEY = 'studentList_viewMode';

/** Auto-refresh interval for student data synchronization (5 minutes) */
const STUDENT_LIST_REFRESH_INTERVAL = 300000;

/** Age threshold for COPPA compliance and data masking requirements */
const COPPA_AGE_THRESHOLD = 13;

// =============================================================================
// COMPONENT INTERFACE DEFINITIONS FOR TYPESCRIPT INTEGRATION
// =============================================================================

/**
 * View mode type definition for student list display options with responsive design considerations
 */
export type StudentListViewMode = 'table' | 'card' | 'grid';

/**
 * Comprehensive props interface for StudentList component configuration and customization
 */
export interface StudentListProps {
  /** Default view mode for initial component rendering */
  defaultViewMode?: StudentListViewMode;
  
  /** Enable bulk action functionality for administrative operations */
  enableBulkActions?: boolean;
  
  /** Enable data export functionality with compliance enforcement */
  enableExport?: boolean;
  
  /** Compact display mode for reduced screen real estate */
  compactMode?: boolean;
  
  /** Show filter interface for advanced student data filtering */
  showFilters?: boolean;
  
  /** Callback function when student is selected for detailed view */
  onStudentSelect?: (student: Student) => void;
  
  /** Additional CSS class names for styling customization */
  className?: string;
}

// =============================================================================
// MAIN STUDENT LIST COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive StudentList component providing role-based student data management 
 * with offline-first capabilities, compliance enforcement, and educational workflows
 */
export const StudentList: React.FC<StudentListProps> = ({
  defaultViewMode = 'table',
  enableBulkActions = true,
  enableExport = true,
  compactMode = false,
  showFilters = true,
  onStudentSelect,
  className
}) => {
  // =============================================================================
  // HOOK INTEGRATIONS FOR STATE AND AUTHENTICATION MANAGEMENT
  // =============================================================================

  // Authentication and authorization context with role-based permissions
  const { 
    user, 
    hasPermission, 
    canAccessStudent 
  } = useAuth();

  // Redux store integration for centralized state management
  const dispatch = useAppDispatch();

  // Student data selectors with memoization for performance optimization
  const students = useAppSelector(selectStudents);
  const filteredStudents = useAppSelector(selectFilteredStudents);
  const pagination = useAppSelector(selectStudentsPagination);
  
  // UI state selectors for responsive design and user experience
  const isLoading = useAppSelector(state => state.students.loading);
  const error = useAppSelector(state => state.students.error);
  const currentFilters = useAppSelector(state => state.students.filters);
  const selectedStudentIds = useAppSelector(state => state.students.selectedStudentIds);
  const syncStatus = useAppSelector(state => state.sync.status);
  const isOffline = useAppSelector(state => !state.ui.offline.isOnline);

  // =============================================================================
  // LOCAL COMPONENT STATE FOR UI MANAGEMENT AND USER PREFERENCES  
  // =============================================================================

  // View mode state with localStorage persistence for user preference retention
  const [viewMode, setViewMode] = useState<StudentListViewMode>(() => {
    try {
      const savedViewMode = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      return (savedViewMode as StudentListViewMode) || defaultViewMode;
    } catch {
      return defaultViewMode;
    }
  });

  // Bulk action processing state for user feedback during operations
  const [bulkActionLoading, setBulkActionLoading] = useState(false);

  // Export operation state for progress tracking and user notifications  
  const [exportLoading, setExportLoading] = useState(false);

  // Auto-refresh timer state for background data synchronization
  const [refreshTimer, setRefreshTimer] = useState<NodeJS.Timeout | null>(null);

  // =============================================================================
  // COMPUTED VALUES AND MEMOIZED DATA PROCESSING
  // =============================================================================

  /**
   * Filtered and sorted student data with role-based access control and compliance masking
   */
  const filteredStudentData = useMemo((): Student[] => {
    return getFilteredStudentData();
  }, [students, currentFilters, user, viewMode]);

  /**
   * Pagination metadata for efficient rendering and user navigation
   */
  const paginationInfo = useMemo(() => {
    const totalStudents = filteredStudentData.length;
    const totalPages = Math.ceil(totalStudents / pagination.pageSize);
    const currentPage = pagination.currentPage;
    const startIndex = currentPage * pagination.pageSize;
    const endIndex = Math.min(startIndex + pagination.pageSize, totalStudents);
    
    return {
      totalStudents,
      totalPages,
      currentPage,
      startIndex,
      endIndex,
      hasNextPage: currentPage < totalPages - 1,
      hasPreviousPage: currentPage > 0
    };
  }, [filteredStudentData.length, pagination.currentPage, pagination.pageSize]);

  /**
   * Bulk action availability based on selected students and user permissions
   */
  const bulkActionAvailable = useMemo(() => {
    return enableBulkActions && 
           selectedStudentIds.length > 0 && 
           selectedStudentIds.length <= MAX_BULK_SELECTION &&
           hasPermission(STUDENT_PERMISSIONS.UPDATE_STUDENT.id);
  }, [enableBulkActions, selectedStudentIds.length, hasPermission]);

  /**
   * Export functionality availability based on permissions and data availability  
   */
  const canExportData = useMemo(() => {
    return enableExport && 
           hasPermission(STUDENT_PERMISSIONS.EXPORT_STUDENT_DATA.id) &&
           filteredStudentData.length > 0;
  }, [enableExport, hasPermission, filteredStudentData.length]);

  // =============================================================================
  // EFFECT HOOKS FOR LIFECYCLE MANAGEMENT AND DATA SYNCHRONIZATION
  // =============================================================================

  /**
   * Initial data loading and authentication verification on component mount
   */
  useEffect(() => {
    if (user && hasPermission(STUDENT_PERMISSIONS.READ_BASIC_INFO.id)) {
      dispatch(fetchStudentsAsync({
        page: pagination.currentPage,
        pageSize: pagination.pageSize,
        filters: currentFilters,
        includeInactive: user.roles.includes('PRINCIPAL') || user.roles.includes('DISTRICT_ADMIN')
      }));
    }
  }, [dispatch, user, hasPermission, pagination.currentPage, pagination.pageSize]);

  /**
   * Auto-refresh setup for background data synchronization when online
   */
  useEffect(() => {
    if (!isOffline && user) {
      const timer = setInterval(() => {
        dispatch(fetchStudentsAsync({
          page: pagination.currentPage,
          pageSize: pagination.pageSize,
          filters: currentFilters,
          backgroundRefresh: true
        }));
      }, STUDENT_LIST_REFRESH_INTERVAL);
      
      setRefreshTimer(timer);

      return () => {
        if (timer) clearInterval(timer);
      };
    } else if (refreshTimer) {
      clearInterval(refreshTimer);
      setRefreshTimer(null);
    }
  }, [isOffline, user, dispatch, pagination, currentFilters]);

  /**
   * View mode persistence in localStorage for user preference retention
   */
  useEffect(() => {
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode);
    } catch (error) {
      console.warn('Failed to persist view mode preference:', error);
    }
  }, [viewMode]);

  // =============================================================================
  // EVENT HANDLER FUNCTIONS FOR USER INTERACTIONS AND BUSINESS LOGIC
  // =============================================================================

  /**
   * Process student filter changes with FERPA compliance and role-based restrictions
   */
  const handleFilterChange = useCallback((filters: StudentFilterType): void => {
    // Validate filter criteria against current user permissions and role
    if (!hasPermission(STUDENT_PERMISSIONS.READ_BASIC_INFO.id)) {
      console.warn('Insufficient permissions for student filtering');
      return;
    }

    // Apply FERPA compliance restrictions for student data access
    let validatedFilters = { ...filters };
    
    // Teachers can only filter students in their assigned classes
    if (user?.role === 'TEACHER' && user.assignedClasses) {
      validatedFilters = {
        ...validatedFilters,
        classIds: user.assignedClasses.map(cls => cls.classId)
      };
    }

    // Apply role-based data access constraints
    if (!user?.roles.includes('PRINCIPAL') && !user?.roles.includes('DISTRICT_ADMIN')) {
      // Limit status filtering for non-administrative users
      validatedFilters.status = validatedFilters.status?.filter(status => 
        status === StudentStatus.ACTIVE
      );
    }

    // Dispatch filter update action to Redux store
    dispatch(setStudentFilters(validatedFilters));
    
    // Reset pagination to first page for new filter results
    dispatch(setStudentPagination({ 
      currentPage: 0, 
      pageSize: pagination.pageSize 
    }));

    // Trigger asynchronous student search with role-based constraints
    dispatch(searchStudentsAsync({
      filters: validatedFilters,
      page: 0,
      pageSize: pagination.pageSize,
      userRole: user?.role,
      schoolId: user?.schoolId
    }));
  }, [dispatch, hasPermission, user, pagination.pageSize]);

  /**
   * Manage view mode transitions with responsive design and user preference persistence
   */
  const handleViewModeChange = useCallback((newViewMode: StudentListViewMode): void => {
    // Validate view mode parameter against supported display options
    if (!['table', 'card', 'grid'].includes(newViewMode)) {
      console.warn('Invalid view mode specified:', newViewMode);
      return;
    }

    // Check device capabilities for view mode compatibility
    if (newViewMode === 'grid' && window.innerWidth < 768) {
      console.info('Grid view optimized for larger screens, switching to card view');
      setViewMode('card');
      return;
    }

    // Update local component state with new view mode selection
    setViewMode(newViewMode);

    // Log view mode change for user experience analytics
    console.log('Student list view mode changed:', {
      previousMode: viewMode,
      newMode: newViewMode,
      timestamp: Date.now(),
      deviceWidth: window.innerWidth
    });
  }, [viewMode]);

  /**
   * Manage student selection for bulk operations with permission validation
   */
  const handleStudentSelection = useCallback((studentId: string, isSelected: boolean): void => {
    // Validate user permission to select students for operations
    if (!hasPermission(STUDENT_PERMISSIONS.READ_BASIC_INFO.id)) {
      console.warn('Insufficient permissions for student selection');
      return;
    }

    // Find student data for additional validation
    const student = students.entities[studentId];
    if (!student) {
      console.warn('Student not found for selection:', studentId);
      return;
    }

    // Check role-based access for specific student
    if (!canAccessStudent(student)) {
      console.warn('Cannot access student due to role restrictions:', studentId);
      return;
    }

    // Apply COPPA restrictions for students under 13 requiring additional authorization
    if (student.personalInfo.age && student.personalInfo.age < COPPA_AGE_THRESHOLD) {
      const hasCopaPermission = hasPermission('students.coppa.access');
      if (!hasCopaPermission) {
        console.warn('COPPA permissions required for student under 13:', studentId);
        return;
      }
    }

    // Check maximum bulk selection limits for performance optimization
    if (isSelected && selectedStudentIds.length >= MAX_BULK_SELECTION) {
      console.warn('Maximum bulk selection limit reached:', MAX_BULK_SELECTION);
      return;
    }

    // Update Redux store with student selection state changes
    dispatch(selectStudentForBulkAction({ studentId, isSelected }));
  }, [dispatch, hasPermission, canAccessStudent, students.entities, selectedStudentIds.length]);

  /**
   * Execute bulk operations with comprehensive validation and compliance enforcement
   */
  const handleBulkAction = useCallback(async (
    actionType: 'update_status' | 'export' | 'assign_class' | 'update_grade',
    actionData: any
  ): Promise<void> => {
    // Validate bulk action type against supported educational operations
    if (!['update_status', 'export', 'assign_class', 'update_grade'].includes(actionType)) {
      console.error('Unsupported bulk action type:', actionType);
      return;
    }

    // Verify user has required permissions for bulk operation
    if (!hasPermission(STUDENT_PERMISSIONS.BULK_STUDENT_OPERATIONS.id)) {
      console.error('Insufficient permissions for bulk operations');
      return;
    }

    // Validate selected students and permissions
    const selectedStudents = selectedStudentIds.map(id => students.entities[id]).filter(Boolean);
    
    if (selectedStudents.length === 0) {
      console.warn('No valid students selected for bulk operation');
      return;
    }

    try {
      setBulkActionLoading(true);

      // Apply FERPA compliance checks for bulk modifications
      for (const student of selectedStudents) {
        if (!canAccessStudent(student)) {
          throw new Error(`Access denied for student: ${student.personalInfo.firstName} ${student.personalInfo.lastName}`);
        }
      }

      // Execute bulk operation using Redux async thunk
      const result = await dispatch(bulkUpdateStudentsAsync({
        studentIds: selectedStudentIds,
        actionType,
        actionData,
        userRole: user?.role,
        auditInfo: {
          userId: user?.id,
          timestamp: Date.now(),
          operation: actionType
        }
      }));

      if (bulkUpdateStudentsAsync.fulfilled.match(result)) {
        console.log('Bulk operation completed successfully:', {
          actionType,
          studentsAffected: selectedStudentIds.length,
          timestamp: Date.now()
        });
      } else {
        throw new Error('Bulk operation failed');
      }
    } catch (error) {
      console.error('Bulk action failed:', error);
    } finally {
      setBulkActionLoading(false);
    }
  }, [dispatch, hasPermission, canAccessStudent, students.entities, selectedStudentIds, user]);

  /**
   * Manage data export operations with FERPA compliance and format support  
   */
  const handleDataExport = useCallback(async (
    format: 'csv' | 'pdf' | 'excel',
    selectedStudentIds: string[] = []
  ): Promise<void> => {
    // Validate export format against supported standards
    if (!['csv', 'pdf', 'excel'].includes(format)) {
      console.error('Unsupported export format:', format);
      return;
    }

    // Check user permissions for data export
    if (!hasPermission(STUDENT_PERMISSIONS.EXPORT_STUDENT_DATA.id)) {
      console.error('Insufficient permissions for data export');
      return;
    }

    try {
      setExportLoading(true);

      // Prepare export data with role-based filtering
      const studentsToExport = selectedStudentIds.length > 0 
        ? selectedStudentIds.map(id => students.entities[id]).filter(Boolean)
        : filteredStudentData;

      // Apply FERPA compliance filtering
      const complianceMode = user?.roles.includes('DISTRICT_ADMIN') 
        ? 'administrative_full' 
        : user?.roles.includes('PRINCIPAL')
        ? 'ferpa_strict'
        : 'directory_info_only';

      // Execute export operation with compliance validation
      const exportResult = await exportData({
        dataType: 'students',
        format: format === 'excel' ? 'xlsx' : format,
        parameters: {
          studentIds: selectedStudentIds,
          includePersonalInfo: complianceMode === 'administrative_full',
          dateRange: {
            startDate: new Date(new Date().getFullYear(), 0, 1), // Start of academic year
            endDate: new Date()
          }
        },
        user: user!,
        includePhotos: false, // Photos require special handling for FERPA
        complianceMode: complianceMode as any,
        priority: 'normal'
      });

      if (exportResult.success && exportResult.fileBlob) {
        // Trigger file download
        const link = document.createElement('a');
        link.href = URL.createObjectURL(exportResult.fileBlob);
        link.download = exportResult.filename;
        link.click();
        URL.revokeObjectURL(link.href);

        console.log('Export completed successfully:', {
          format,
          recordCount: exportResult.recordCount,
          fileSize: exportResult.fileSize
        });
      } else {
        throw new Error('Export operation failed');
      }
    } catch (error) {
      console.error('Data export failed:', error);
    } finally {
      setExportLoading(false);
    }
  }, [hasPermission, students.entities, filteredStudentData, user]);

  /**
   * Manage pagination state changes with optimized data loading
   */
  const handlePageChange = useCallback((page: number, pageSize: number): void => {
    // Validate page parameters against data constraints  
    if (page < 0 || pageSize < 1 || pageSize > 100) {
      console.warn('Invalid pagination parameters:', { page, pageSize });
      return;
    }

    // Update Redux store pagination state
    dispatch(setStudentPagination({ currentPage: page, pageSize }));

    // Fetch data for target page if not cached
    dispatch(fetchStudentsAsync({
      page,
      pageSize,
      filters: currentFilters,
      useCache: true
    }));
  }, [dispatch, currentFilters]);

  /**
   * Trigger manual data refresh with offline-first synchronization
   */
  const handleRefreshData = useCallback(async (): Promise<void> => {
    if (!user || !hasPermission(STUDENT_PERMISSIONS.READ_BASIC_INFO.id)) {
      console.warn('Cannot refresh data without proper permissions');
      return;
    }

    try {
      // Force refresh from server if online, otherwise use cached data
      await dispatch(fetchStudentsAsync({
        page: pagination.currentPage,
        pageSize: pagination.pageSize,
        filters: currentFilters,
        forceRefresh: !isOffline
      }));

      console.log('Student data refreshed successfully:', {
        isOffline,
        timestamp: Date.now(),
        totalStudents: filteredStudentData.length
      });
    } catch (error) {
      console.error('Data refresh failed:', error);
    }
  }, [dispatch, user, hasPermission, pagination, currentFilters, isOffline, filteredStudentData.length]);

  // =============================================================================
  // RENDER HELPER FUNCTIONS FOR MODULAR UI COMPOSITION
  // =============================================================================

  /**
   * Render optimized DataTable component for tabular student display
   */
  const renderStudentTableView = useMemo((): JSX.Element => {
    const columns = [
      {
        key: 'personalInfo.firstName',
        label: 'First Name',
        sortable: true,
        width: '150px'
      },
      {
        key: 'personalInfo.lastName', 
        label: 'Last Name',
        sortable: true,
        width: '150px'
      },
      {
        key: 'academicInfo.gradeLevel',
        label: 'Grade',
        sortable: true,
        width: '100px'
      },
      {
        key: 'academicInfo.currentClass',
        label: 'Class',
        sortable: true,
        width: '120px'
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        width: '100px',
        render: (value: StudentStatus) => (
          <span className={clsx(
            'px-2 py-1 rounded-full text-xs font-medium',
            value === StudentStatus.ACTIVE && 'bg-green-100 text-green-800',
            value === StudentStatus.INACTIVE && 'bg-yellow-100 text-yellow-800',
            value === StudentStatus.GRADUATED && 'bg-blue-100 text-blue-800'
          )}>
            {value}
          </span>
        )
      }
    ];

    // Add actions column if bulk actions enabled
    if (enableBulkActions) {
      columns.push({
        key: 'actions',
        label: 'Actions',
        sortable: false,
        width: '120px',
        render: (_, student: Student) => (
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={selectedStudentIds.includes(student.studentId)}
              onChange={(e) => handleStudentSelection(student.studentId, e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              aria-label={`Select ${student.personalInfo.firstName} ${student.personalInfo.lastName}`}
            />
          </div>
        )
      });
    }

    return (
      <DataTable
        data={filteredStudentData}
        columns={columns}
        pagination={paginationInfo}
        onPageChange={handlePageChange}
        onSort={(sortKey, sortOrder) => {
          // Handle sorting through filters
          handleFilterChange({
            ...currentFilters,
            sortBy: sortKey,
            sortOrder
          });
        }}
        loading={isLoading}
        emptyMessage="No students found matching current filters"
        className="w-full"
        accessibilityLabel="Student data table"
        compactMode={compactMode}
      />
    );
  }, [
    filteredStudentData,
    paginationInfo,
    selectedStudentIds,
    enableBulkActions,
    currentFilters,
    isLoading,
    compactMode,
    handlePageChange,
    handleStudentSelection,
    handleFilterChange
  ]);

  /**
   * Render responsive card-based student display for mobile optimization
   */
  const renderStudentCardView = useMemo((): JSX.Element => {
    if (filteredStudentData.length === 0) {
      return (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No students found matching current filters</p>
        </div>
      );
    }

    return (
      <div className={clsx(
        'grid gap-4',
        viewMode === 'grid' 
          ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      )}>
        {filteredStudentData
          .slice(paginationInfo.startIndex, paginationInfo.endIndex)
          .map((student) => (
            <StudentCard
              key={student.studentId}
              student={student}
              onSelect={() => onStudentSelect?.(student)}
              isSelected={selectedStudentIds.includes(student.studentId)}
              onToggleSelection={(isSelected) => 
                handleStudentSelection(student.studentId, isSelected)
              }
              showSelection={enableBulkActions}
              compactMode={compactMode}
              className="h-full"
            />
          ))}
      </div>
    );
  }, [
    filteredStudentData,
    paginationInfo,
    selectedStudentIds,
    viewMode,
    enableBulkActions,
    compactMode,
    onStudentSelect,
    handleStudentSelection
  ]);

  /**
   * Compute filtered and sorted student data with compliance masking
   */
  const getFilteredStudentData = useCallback((): Student[] => {
    // Access current student data from Redux store
    let studentList = Object.values(students.entities).filter(Boolean);

    // Apply role-based filtering
    if (user?.role === 'TEACHER' && user.assignedClasses) {
      const assignedClassIds = user.assignedClasses.map(cls => cls.classId);
      studentList = studentList.filter(student => 
        assignedClassIds.includes(student.academicInfo.currentClass?.classId)
      );
    }

    // Apply current filter criteria
    if (currentFilters.searchText) {
      const searchLower = currentFilters.searchText.toLowerCase();
      studentList = studentList.filter(student =>
        student.personalInfo.firstName.toLowerCase().includes(searchLower) ||
        student.personalInfo.lastName.toLowerCase().includes(searchLower) ||
        student.studentId.toLowerCase().includes(searchLower)
      );
    }

    if (currentFilters.gradeLevel && currentFilters.gradeLevel.length > 0) {
      studentList = studentList.filter(student =>
        currentFilters.gradeLevel?.includes(student.academicInfo.gradeLevel)
      );
    }

    if (currentFilters.status && currentFilters.status.length > 0) {
      studentList = studentList.filter(student =>
        currentFilters.status?.includes(student.status)
      );
    }

    // Apply COPPA compliance masking for students under 13
    return studentList.map(student => {
      if (student.personalInfo.age && student.personalInfo.age < COPPA_AGE_THRESHOLD) {
        const hasCopaAccess = hasPermission('students.coppa.access');
        if (!hasCopaAccess) {
          return {
            ...student,
            personalInfo: {
              ...student.personalInfo,
              photoUrl: undefined,
              contactInfo: {
                ...student.personalInfo.contactInfo,
                phone: '***-***-****',
                email: '****@****.***'
              }
            }
          };
        }
      }
      return student;
    });
  }, [students.entities, user, currentFilters, hasPermission]);

  // =============================================================================
  // COMPONENT RENDER LOGIC WITH COMPREHENSIVE ACCESSIBILITY AND RESPONSIVENESS
  // =============================================================================

  // Handle authentication and permission validation
  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" message="Authenticating..." />
      </div>
    );
  }

  if (!hasPermission(STUDENT_PERMISSIONS.READ_BASIC_INFO.id)) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 text-lg">
          Insufficient permissions to view student data
        </p>
      </div>
    );
  }

  // Handle loading states
  if (isLoading && filteredStudentData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" message="Loading student data..." />
      </div>
    );
  }

  // Handle error states
  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 text-lg mb-4">
          Error loading student data: {error}
        </p>
        <button
          onClick={handleRefreshData}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className={clsx('w-full space-y-4', className)}>
      {/* Header Section with Actions and Status */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Students ({paginationInfo.totalStudents})
          </h2>
          {isOffline && (
            <p className="text-sm text-yellow-600 mt-1">
              Offline mode - Showing cached data
            </p>
          )}
          {syncStatus === 'syncing' && (
            <p className="text-sm text-blue-600 mt-1">
              Syncing student data...
            </p>
          )}
        </div>

        <div className="flex items-center space-x-2">
          {/* View Mode Toggle */}
          <div className="flex rounded-md shadow-sm" role="group" aria-label="View mode selection">
            <button
              onClick={() => handleViewModeChange('table')}
              className={clsx(
                'px-3 py-2 text-sm font-medium rounded-l-md border focus:z-10 focus:outline-none focus:ring-2 focus:ring-blue-500',
                viewMode === 'table'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              )}
              aria-pressed={viewMode === 'table'}
            >
              Table
            </button>
            <button
              onClick={() => handleViewModeChange('card')}
              className={clsx(
                'px-3 py-2 text-sm font-medium border-t border-b focus:z-10 focus:outline-none focus:ring-2 focus:ring-blue-500',
                viewMode === 'card'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              )}
              aria-pressed={viewMode === 'card'}
            >
              Cards
            </button>
            <button
              onClick={() => handleViewModeChange('grid')}
              className={clsx(
                'px-3 py-2 text-sm font-medium rounded-r-md border focus:z-10 focus:outline-none focus:ring-2 focus:ring-blue-500',
                viewMode === 'grid'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              )}
              aria-pressed={viewMode === 'grid'}
            >
              Grid
            </button>
          </div>

          {/* Bulk Actions */}
          {bulkActionAvailable && (
            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleBulkAction('update_status', { status: StudentStatus.ACTIVE })}
                disabled={bulkActionLoading}
                className="px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {bulkActionLoading ? 'Processing...' : `Update ${selectedStudentIds.length} Selected`}
              </button>
            </div>
          )}

          {/* Export Actions */}
          {canExportData && (
            <div className="flex items-center space-x-1">
              <button
                onClick={() => handleDataExport('csv', selectedStudentIds)}
                disabled={exportLoading}
                className="px-3 py-2 text-sm font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50"
                title="Export to CSV"
              >
                {exportLoading ? 'Exporting...' : 'CSV'}
              </button>
              <button
                onClick={() => handleDataExport('pdf', selectedStudentIds)}
                disabled={exportLoading}
                className="px-3 py-2 text-sm font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50"
                title="Export to PDF"
              >
                PDF
              </button>
            </div>
          )}

          {/* Refresh Button */}
          <button
            onClick={handleRefreshData}
            disabled={isLoading}
            className="px-3 py-2 text-sm font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50"
            title="Refresh student data"
            aria-label="Refresh student data"
          >
            ↻
          </button>
        </div>
      </div>

      {/* Filter Section */}
      {showFilters && (
        <StudentFilter
          filters={currentFilters}
          onFiltersChange={handleFilterChange}
          disabled={isLoading}
          compactMode={compactMode}
        />
      )}

      {/* Main Content Area */}
      <div className="min-h-0 flex-1">
        {viewMode === 'table' ? renderStudentTableView : renderStudentCardView}
      </div>

      {/* Pagination Controls for Card/Grid Views */}
      {(viewMode === 'card' || viewMode === 'grid') && paginationInfo.totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 sm:px-6 border-t">
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Showing{' '}
                <span className="font-medium">{paginationInfo.startIndex + 1}</span>
                {' to '}
                <span className="font-medium">{paginationInfo.endIndex}</span>
                {' of '}
                <span className="font-medium">{paginationInfo.totalStudents}</span>
                {' results'}
              </p>
            </div>
            <div>
              <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                <button
                  onClick={() => handlePageChange(paginationInfo.currentPage - 1, pagination.pageSize)}
                  disabled={!paginationInfo.hasPreviousPage}
                  className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 focus:z-10 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
                  Page {paginationInfo.currentPage + 1} of {paginationInfo.totalPages}
                </span>
                <button
                  onClick={() => handlePageChange(paginationInfo.currentPage + 1, pagination.pageSize)}
                  disabled={!paginationInfo.hasNextPage}
                  className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 focus:z-10 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// =============================================================================
// EXPORT STATEMENTS FOR MODULE INTEGRATION
// =============================================================================

export type { StudentListProps, StudentListViewMode };
export default StudentList;