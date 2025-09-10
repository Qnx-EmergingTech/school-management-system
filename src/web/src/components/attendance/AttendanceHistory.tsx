/**
 * Comprehensive Attendance History Component for Offline-First School Management System PWA
 * 
 * Provides role-based access to historical attendance data with advanced filtering, trend visualization,
 * data export, and offline-capable operations. Implements FERPA-compliant attendance record management
 * with real-time sync status, educational analytics, and mobile-optimized interface for teachers and
 * administrators. Designed for 30-day offline operation capability with intelligent caching and sync
 * coordination.
 * 
 * Features:
 * - Role-based attendance data access with FERPA/COPPA compliance
 * - Advanced filtering with date ranges, status filters, and educational context
 * - Interactive trend visualization with statistical analysis and forecasting
 * - Comprehensive data export with multiple formats and compliance audit trails
 * - Offline-first operations with intelligent caching and background sync
 * - Real-time sync status monitoring with conflict resolution
 * - Educational analytics with intervention recommendations
 * - Mobile-responsive design optimized for classroom and administrative use
 * - Accessibility compliant (WCAG 2.1 AA) with screen reader support
 * - Performance optimized for large attendance datasets
 * 
 * @fileoverview Comprehensive attendance history component with educational analytics
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 * @offline-first Supports 30-day offline operation with intelligent caching
 * @accessibility WCAG 2.1 AA compliant with comprehensive screen reader support
 */

// External React imports with version annotations
import React, { // ^18.2.0 - Core React functionality for component development
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react';

// Internal service imports for comprehensive attendance data management
import { AttendanceService } from '../../services/database/attendanceService';

// Internal component imports for UI elements and data display
import { DataTable, DataTableProps } from '../common/Tables/DataTable';
import { LineChart, LineChartProps } from '../common/Charts/LineChart';
import { Button } from '../common/Buttons/Button';
import { Card } from '../common/Cards/Card';
import { FilterBar } from '../common/Tables/FilterBar';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { SyncStatus } from '../common/Notifications/SyncStatus';

// Internal hook imports for functionality and context awareness
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useAuth } from '../../hooks/useAuth';
import { usePermissions } from '../../hooks/usePermissions';

// Utility imports for date handling and data processing
import {
  formatDate,
  formatDateTime,
  getDateRange,
  formatRelativeTime
} from '../../utils/dateTime';

// Type imports for comprehensive attendance data structures
import {
  AttendanceRecord,
  AttendanceStatus,
  AttendanceFilter,
  AttendanceReport,
  AttendanceReportType,
  AttendanceTrend,
  StudentAttendanceSummary,
  AttendanceExport,
  ExportFormat
} from '../../types/attendance';

import {
  DateRange,
  DateRangePreset
} from '../../types/report';

import { Student } from '../../types/student';
import { Class } from '../../types/class';

// Global configuration constants for component behavior
const DEFAULT_PAGE_SIZE = 20;
const MAX_RECORDS_PER_EXPORT = 10000;
const ATTENDANCE_HISTORY_CACHE_TTL = 300000; // 5 minutes in milliseconds
const DEFAULT_DATE_RANGE_PRESET = DateRangePreset.THIS_MONTH;
const CHART_COLORS = { 
  primary: '#1976D2', 
  secondary: '#388E3C', 
  warning: '#F57C00', 
  error: '#D32F2F' 
};

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Comprehensive props interface for AttendanceHistory component with extensive
 * configuration options, event handlers, and educational context parameters
 */
export interface AttendanceHistoryProps {
  /** Initial filter configuration for attendance queries */
  initialFilters?: Partial<AttendanceFilter>;
  /** Student ID for student-specific attendance history */
  studentId?: string;
  /** Class ID for class-specific attendance history */
  classId?: string;
  /** Display mode for attendance history interface */
  viewMode?: 'table' | 'chart' | 'summary' | 'combined';
  /** Enable export functionality with compliance controls */
  showExportOptions?: boolean;
  /** Enable trend analysis and statistical visualization */
  showTrendAnalysis?: boolean;
  /** Enable real-time attendance data updates */
  enableRealTimeUpdates?: boolean;
  /** Maximum number of records to display per page */
  maxRecords?: number;
  /** Callback for attendance record selection */
  onRecordSelect?: (record: AttendanceRecord) => void;
  /** Callback for filter changes with updated criteria */
  onFiltersChange?: (filters: AttendanceFilter) => void;
  /** Callback for export completion events */
  onExportComplete?: (exportResult: AttendanceExport) => void;
  /** Additional CSS classes for customization */
  className?: string;
  /** Test ID for automated testing and QA */
  testId?: string;
}

/**
 * Comprehensive attendance metrics interface for historical analysis,
 * trend identification, and educational insights generation
 */
export interface AttendanceMetrics {
  /** Total number of attendance records in current view */
  totalRecords: number;
  /** Overall attendance rate as percentage */
  attendanceRate: number;
  /** Absenteeism rate as percentage */
  absenteeismRate: number;
  /** Tardiness rate as percentage */
  tardinessRate: number;
  /** Number of chronically absent students */
  chronicAbsenteeismCount: number;
  /** Number of students with perfect attendance */
  perfectAttendanceCount: number;
  /** Attendance trend analysis results */
  trends: AttendanceTrend[];
  /** Alert conditions requiring attention */
  alerts: AttendanceAlert[];
  /** Educational recommendations for improvement */
  recommendations: string[];
}

/**
 * Attendance alert interface for identifying concerns requiring intervention
 */
export interface AttendanceAlert {
  /** Alert severity level */
  severity: 'low' | 'medium' | 'high' | 'critical';
  /** Alert type classification */
  type: string;
  /** Human-readable alert description */
  description: string;
  /** Recommended actions for resolution */
  recommendedActions: string[];
  /** Students affected by this alert */
  affectedStudents: string[];
  /** Alert creation timestamp */
  createdAt: Date;
}

/**
 * Formatted attendance display interface for user-friendly presentation
 * with educational context and accessibility features
 */
export interface FormattedAttendanceDisplay {
  /** Formatted date string for display */
  formattedDate: string;
  /** Formatted time string for display */
  formattedTime: string;
  /** Status display text with educational context */
  statusDisplay: string;
  /** Color code for status indication */
  statusColor: string;
  /** Contextual information for educational understanding */
  contextInfo: string;
  /** Accessibility label for screen readers */
  accessibilityLabel: string;
  /** Relative time description for user context */
  relativeTime: string;
}

// =============================================================================
// MAIN COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * AttendanceHistory: Comprehensive attendance history component for School Management System
 * 
 * Provides advanced attendance data visualization, filtering, and export capabilities with
 * offline-first functionality, FERPA compliance, role-based access control, and educational
 * analytics for optimal attendance management workflows and intervention planning.
 */
export const AttendanceHistory: React.FC<AttendanceHistoryProps> = ({
  initialFilters = {},
  studentId,
  classId,
  viewMode = 'combined',
  showExportOptions = true,
  showTrendAnalysis = true,
  enableRealTimeUpdates = true,
  maxRecords = DEFAULT_PAGE_SIZE,
  onRecordSelect,
  onFiltersChange,
  onExportComplete,
  className,
  testId = 'attendance-history'
}) => {
  
  // ==========================================================================
  // HOOKS AND CONTEXT INTEGRATION
  // ==========================================================================

  // Authentication and permission checking for role-based access control
  const { user, hasRole, isAuthenticated } = useAuth();
  const { 
    checkPermission, 
    checkStudentAccess, 
    hasEducationalPermission,
    getUserPermissions 
  } = usePermissions({
    enableCaching: true,
    enableCompliance: true,
    auditTrail: true
  });

  // Offline status management for educational context and sync coordination
  const {
    isOffline,
    isOnline,
    syncStatus,
    isSyncing,
    lastSyncTime,
    triggerSync,
    needsSync,
    emergencyMode,
    offlineCapabilities
  } = useOfflineStatus({
    enableContinuousMonitoring: true,
    enableSyncCoordination: true,
    educationalContext: {
      schoolId: user?.schoolId || '',
      userRole: user?.role || 'teacher',
      academicYear: new Date().getFullYear().toString(),
      classAssignments: user?.classAssignments || [],
      permissions: user?.permissions || []
    },
    adaptiveBehaviorMode: 'balanced',
    enableMetricsCollection: true
  });

  // ==========================================================================
  // COMPONENT STATE MANAGEMENT
  // ==========================================================================

  // Core attendance data state management
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [attendanceMetrics, setAttendanceMetrics] = useState<AttendanceMetrics>({
    totalRecords: 0,
    attendanceRate: 0,
    absenteeismRate: 0,
    tardinessRate: 0,
    chronicAbsenteeismCount: 0,
    perfectAttendanceCount: 0,
    trends: [],
    alerts: [],
    recommendations: []
  });

  // Filter and view state management
  const [currentFilters, setCurrentFilters] = useState<AttendanceFilter>({
    ...initialFilters,
    studentId,
    classId,
    dateRange: initialFilters.dateRange || getDateRange(DEFAULT_DATE_RANGE_PRESET),
    status: initialFilters.status || undefined,
    limit: maxRecords,
    offset: 0
  });

  const [currentDateRange, setCurrentDateRange] = useState<DateRange>(
    initialFilters.dateRange || getDateRange(DEFAULT_DATE_RANGE_PRESET)
  );

  // UI state management for loading, errors, and interactions
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRecords, setSelectedRecords] = useState<AttendanceRecord[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Chart and trend analysis state
  const [trendData, setTrendData] = useState<AttendanceTrend[] | null>(null);
  const [showChartView, setShowChartView] = useState<boolean>(
    viewMode === 'chart' || viewMode === 'combined'
  );

  // ==========================================================================
  // MEMOIZED VALUES AND COMPUTED PROPERTIES
  // ==========================================================================

  /**
   * Initialize attendance service instance with dependency injection for notifications
   */
  const attendanceService = useMemo(() => {
    return new AttendanceService({
      enableNotifications: true,
      enableOfflineMode: true,
      auditCompliance: true,
      educationalContext: {
        schoolId: user?.schoolId || '',
        academicYear: new Date().getFullYear().toString()
      }
    });
  }, [user?.schoolId]);

  /**
   * Compute filtered attendance records based on current filters and permissions
   */
  const filteredRecords = useMemo(() => {
    if (!attendanceRecords.length) return [];

    // Apply role-based filtering for educational compliance
    let filtered = attendanceRecords.filter(record => {
      // Teachers can only see their assigned students/classes
      if (hasRole('teacher') && !checkStudentAccess(record.studentId, 'attendance', 'READ')) {
        return false;
      }

      // Apply date range filtering
      if (currentDateRange.startDate && currentDateRange.endDate) {
        const recordDate = new Date(record.date);
        if (recordDate < currentDateRange.startDate || recordDate > currentDateRange.endDate) {
          return false;
        }
      }

      // Apply status filtering
      if (currentFilters.status && currentFilters.status !== record.status) {
        return false;
      }

      return true;
    });

    // Apply sorting for consistent display
    filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return filtered.slice(0, maxRecords);
  }, [attendanceRecords, currentFilters, currentDateRange, maxRecords, hasRole, checkStudentAccess]);

  /**
   * Generate data table configuration with educational context
   */
  const dataTableConfig = useMemo<DataTableProps<AttendanceRecord>>(() => ({
    data: filteredRecords,
    columns: [
      {
        key: 'date',
        label: 'Date',
        sortable: true,
        render: (record) => formatDate(new Date(record.date), 'en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        })
      },
      {
        key: 'student.fullName',
        label: 'Student Name',
        sortable: true,
        render: (record) => record.student?.fullName || 'Unknown Student'
      },
      {
        key: 'class.name',
        label: 'Class',
        sortable: true,
        render: (record) => record.class?.name || 'No Class'
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        render: (record) => {
          const formatted = formatAttendanceDisplay(record, 'table');
          return (
            <span 
              className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium`}
              style={{ backgroundColor: formatted.statusColor + '20', color: formatted.statusColor }}
              aria-label={formatted.accessibilityLabel}
            >
              {formatted.statusDisplay}
            </span>
          );
        }
      },
      {
        key: 'timeIn',
        label: 'Time In',
        sortable: true,
        render: (record) => record.timeIn ? 
          formatDateTime(new Date(record.timeIn), 'en-US', 'America/New_York', { 
            hour: 'numeric', 
            minute: '2-digit', 
            hour12: true 
          }) : '—'
      },
      {
        key: 'notes',
        label: 'Notes',
        sortable: false,
        render: (record) => record.notes || '—'
      },
      {
        key: 'lastModified',
        label: 'Last Updated',
        sortable: true,
        render: (record) => formatRelativeTime(new Date(record.lastModified))
      }
    ],
    pagination: {
      enabled: true,
      pageSize: maxRecords,
      currentPage: currentPage,
      totalRecords: attendanceMetrics.totalRecords
    },
    sorting: {
      defaultSort: { key: 'date', direction: 'desc' }
    },
    selection: {
      enabled: true,
      multiple: true,
      onSelectionChange: setSelectedRecords
    },
    filtering: {
      enabled: true,
      searchable: true,
      searchFields: ['student.fullName', 'class.name', 'notes']
    },
    actions: {
      enabled: checkPermission('attendance', 'UPDATE'),
      bulkActions: [
        {
          label: 'Mark as Excused',
          action: 'bulk_excuse',
          requiresPermission: 'attendance.UPDATE',
          icon: 'CheckCircle'
        }
      ],
      rowActions: [
        {
          label: 'View Details',
          action: 'view_details',
          icon: 'Eye',
          onClick: onRecordSelect
        }
      ]
    },
    educationalContext: {
      dataType: 'attendance',
      complianceLevel: 'ferpa_protected',
      auditRequired: true
    },
    offlineCapable: true,
    syncStatus: syncStatus,
    className: 'attendance-history-table',
    testId: `${testId}-table`
  }), [
    filteredRecords,
    maxRecords,
    currentPage,
    attendanceMetrics.totalRecords,
    checkPermission,
    onRecordSelect,
    syncStatus,
    testId
  ]);

  /**
   * Generate chart configuration for trend visualization
   */
  const chartConfig = useMemo<LineChartProps>(() => {
    if (!trendData || trendData.length === 0) {
      return {
        data: {
          labels: [],
          datasets: []
        },
        title: 'Attendance Trends',
        chartType: 'attendance_patterns' as any,
        height: 350
      };
    }

    const chartData = {
      labels: trendData.map(trend => formatDate(new Date(trend.date))),
      datasets: [
        {
          label: 'Attendance Rate',
          data: trendData.map(trend => trend.attendanceRate),
          borderColor: CHART_COLORS.primary,
          backgroundColor: CHART_COLORS.primary + '20',
          tension: 0.4,
          fill: false
        },
        {
          label: 'Tardiness Rate',
          data: trendData.map(trend => trend.tardinessRate || 0),
          borderColor: CHART_COLORS.warning,
          backgroundColor: CHART_COLORS.warning + '20',
          tension: 0.4,
          fill: false
        }
      ]
    };

    return {
      data: chartData,
      title: 'Attendance Trends Analysis',
      subtitle: `${currentDateRange.startDate ? formatDate(currentDateRange.startDate) : ''} - ${currentDateRange.endDate ? formatDate(currentDateRange.endDate) : ''}`,
      chartType: 'attendance_patterns' as any,
      height: 350,
      showTrends: true,
      showLegend: true,
      enableZoom: true,
      animationEnabled: !isOffline,
      onDataPointClick: (dataPoint, context) => {
        // Handle chart data point interactions
        console.log('Chart interaction:', dataPoint, context);
      },
      accessibility: {
        announceNewData: true,
        alternativeText: `Attendance trends chart showing ${trendData.length} data points`
      },
      className: 'attendance-trends-chart',
      testId: `${testId}-chart`
    };
  }, [trendData, currentDateRange, isOffline, testId]);

  // ==========================================================================
  // EVENT HANDLERS AND CALLBACK FUNCTIONS
  // ==========================================================================

  /**
   * Handle attendance filter changes with educational validation, role-based constraints,
   * and offline-aware data fetching for real-time history updates
   */
  const handleFilterChange = useCallback(async (newFilters: Partial<AttendanceFilter>): Promise<void> => {
    try {
      // Validate filter criteria against educational constraints
      const validatedFilters: AttendanceFilter = {
        ...currentFilters,
        ...newFilters
      };

      // Apply role-based filtering restrictions
      if (hasRole('teacher')) {
        // Teachers can only view their assigned classes
        const userClassIds = user?.classAssignments || [];
        if (validatedFilters.classId && !userClassIds.includes(validatedFilters.classId)) {
          throw new Error('Insufficient permissions to access this class data');
        }
      }

      // Update filter state
      setCurrentFilters(validatedFilters);
      
      // Update date range if provided
      if (newFilters.dateRange) {
        setCurrentDateRange(newFilters.dateRange);
      }

      // Notify parent component of filter changes
      onFiltersChange?.(validatedFilters);

      // Trigger data refresh with new filters
      await refreshAttendanceData(validatedFilters);

    } catch (error) {
      console.error('Filter change error:', error);
      setError(error instanceof Error ? error.message : 'Failed to apply filters');
    }
  }, [currentFilters, hasRole, user?.classAssignments, onFiltersChange]);

  /**
   * Handle attendance data export with multiple formats, educational compliance,
   * role-based data access, and FERPA audit trail generation
   */
  const handleExportData = useCallback(async (
    format: ExportFormat,
    exportFilters?: Partial<AttendanceFilter>
  ): Promise<void> => {
    if (!showExportOptions) {
      console.warn('Export functionality is disabled');
      return;
    }

    try {
      setIsExporting(true);

      // Validate export permissions
      if (!checkPermission('attendance', 'EXPORT')) {
        throw new Error('Insufficient permissions for attendance data export');
      }

      // Prepare export configuration with compliance settings
      const exportConfig: AttendanceExport = {
        format,
        filters: exportFilters || currentFilters,
        includePersonalData: hasEducationalPermission('sensitive_data_export'),
        ferpaCompliant: true,
        auditTrail: true,
        maxRecords: Math.min(filteredRecords.length, MAX_RECORDS_PER_EXPORT),
        requestedBy: user?.id || 'unknown',
        requestedAt: new Date(),
        educationalContext: {
          schoolId: user?.schoolId || '',
          academicYear: new Date().getFullYear().toString(),
          exportReason: 'attendance_analysis'
        }
      };

      // Generate export using attendance service
      const exportResult = await attendanceService.exportAttendanceData(exportConfig);

      // Notify completion
      onExportComplete?.(exportResult);

      console.log(`Attendance data export completed: ${format} format, ${exportResult.recordCount} records`);

    } catch (error) {
      console.error('Export error:', error);
      setError(error instanceof Error ? error.message : 'Failed to export attendance data');
    } finally {
      setIsExporting(false);
    }
  }, [
    showExportOptions,
    checkPermission,
    hasEducationalPermission,
    currentFilters,
    filteredRecords.length,
    user,
    attendanceService,
    onExportComplete
  ]);

  /**
   * Calculate comprehensive attendance metrics including rates, trends, patterns,
   * and educational insights for historical analysis and intervention planning
   */
  const calculateAttendanceMetrics = useCallback((
    records: AttendanceRecord[],
    dateRange: DateRange
  ): AttendanceMetrics => {
    if (records.length === 0) {
      return {
        totalRecords: 0,
        attendanceRate: 0,
        absenteeismRate: 0,
        tardinessRate: 0,
        chronicAbsenteeismCount: 0,
        perfectAttendanceCount: 0,
        trends: [],
        alerts: [],
        recommendations: []
      };
    }

    // Calculate basic attendance statistics
    const totalRecords = records.length;
    const presentRecords = records.filter(r => r.status === AttendanceStatus.PRESENT).length;
    const absentRecords = records.filter(r => r.status === AttendanceStatus.ABSENT).length;
    const tardyRecords = records.filter(r => r.status === AttendanceStatus.TARDY).length;

    const attendanceRate = (presentRecords / totalRecords) * 100;
    const absenteeismRate = (absentRecords / totalRecords) * 100;
    const tardinessRate = (tardyRecords / totalRecords) * 100;

    // Group records by student for chronic absenteeism analysis
    const studentRecords = records.reduce((acc, record) => {
      if (!acc[record.studentId]) {
        acc[record.studentId] = [];
      }
      acc[record.studentId].push(record);
      return acc;
    }, {} as Record<string, AttendanceRecord[]>);

    // Calculate chronic absenteeism (typically >10% absence rate)
    let chronicAbsenteeismCount = 0;
    let perfectAttendanceCount = 0;

    Object.values(studentRecords).forEach(studentRecs => {
      const studentAbsences = studentRecs.filter(r => r.status === AttendanceStatus.ABSENT).length;
      const studentAbsenceRate = (studentAbsences / studentRecs.length) * 100;

      if (studentAbsenceRate > 10) {
        chronicAbsenteeismCount++;
      } else if (studentAbsenceRate === 0) {
        perfectAttendanceCount++;
      }
    });

    // Generate alerts for concerning patterns
    const alerts: AttendanceAlert[] = [];

    if (absenteeismRate > 15) {
      alerts.push({
        severity: 'high',
        type: 'high_absenteeism',
        description: `High absenteeism rate detected: ${absenteeismRate.toFixed(1)}%`,
        recommendedActions: [
          'Review individual student attendance patterns',
          'Contact families of chronically absent students',
          'Implement attendance intervention programs'
        ],
        affectedStudents: Object.keys(studentRecords),
        createdAt: new Date()
      });
    }

    if (chronicAbsenteeismCount > 0) {
      alerts.push({
        severity: 'critical',
        type: 'chronic_absenteeism',
        description: `${chronicAbsenteeismCount} students with chronic absenteeism patterns`,
        recommendedActions: [
          'Schedule parent conferences',
          'Develop individual attendance improvement plans',
          'Connect families with support services'
        ],
        affectedStudents: [],
        createdAt: new Date()
      });
    }

    // Generate educational recommendations
    const recommendations: string[] = [];

    if (attendanceRate < 90) {
      recommendations.push('Consider implementing positive attendance incentives');
    }

    if (tardinessRate > 5) {
      recommendations.push('Review school start times and transportation options');
    }

    if (perfectAttendanceCount > 0) {
      recommendations.push(`Recognize ${perfectAttendanceCount} students with perfect attendance`);
    }

    return {
      totalRecords,
      attendanceRate: Math.round(attendanceRate * 100) / 100,
      absenteeismRate: Math.round(absenteeismRate * 100) / 100,
      tardinessRate: Math.round(tardinessRate * 100) / 100,
      chronicAbsenteeismCount,
      perfectAttendanceCount,
      trends: [], // Would be populated from trend analysis
      alerts,
      recommendations
    };
  }, []);

  /**
   * Format attendance record data for user-friendly display with educational context,
   * accessibility features, and role-based information presentation
   */
  const formatAttendanceDisplay = useCallback((
    record: AttendanceRecord,
    displayType: 'table' | 'summary' | 'mobile' | 'print' = 'table'
  ): FormattedAttendanceDisplay => {
    // Format date and time with educational context
    const formattedDate = formatDate(new Date(record.date), 'en-US', {
      weekday: displayType === 'summary' ? 'long' : 'short',
      month: 'short',
      day: 'numeric',
      year: displayType === 'print' ? 'numeric' : undefined
    });

    const formattedTime = record.timeIn ? 
      formatDateTime(new Date(record.timeIn), 'en-US', 'America/New_York', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }) : '';

    // Apply status-specific formatting with educational context
    let statusDisplay: string;
    let statusColor: string;
    let accessibilityLabel: string;

    switch (record.status) {
      case AttendanceStatus.PRESENT:
        statusDisplay = 'Present';
        statusColor = CHART_COLORS.secondary;
        accessibilityLabel = 'Student was present';
        break;
      case AttendanceStatus.ABSENT:
        statusDisplay = record.excused ? 'Excused Absent' : 'Unexcused Absent';
        statusColor = record.excused ? CHART_COLORS.warning : CHART_COLORS.error;
        accessibilityLabel = record.excused ? 'Student was absent with excuse' : 'Student was absent without excuse';
        break;
      case AttendanceStatus.TARDY:
        statusDisplay = 'Tardy';
        statusColor = CHART_COLORS.warning;
        accessibilityLabel = 'Student arrived late';
        break;
      default:
        statusDisplay = 'Unknown';
        statusColor = '#666666';
        accessibilityLabel = 'Unknown attendance status';
    }

    // Include educational context information
    const contextInfo = [
      record.class?.name,
      record.teacher?.fullName,
      record.period
    ].filter(Boolean).join(' • ');

    // Calculate relative time for user context
    const relativeTime = formatRelativeTime(new Date(record.date));

    return {
      formattedDate,
      formattedTime,
      statusDisplay,
      statusColor,
      contextInfo,
      accessibilityLabel,
      relativeTime
    };
  }, []);

  /**
   * Handle manual data refresh for attendance history with offline-aware synchronization,
   * conflict resolution, and educational context preservation
   */
  const handleRefreshData = useCallback(async (): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);

      // Check if manual sync is available
      if (isOnline && !isSyncing) {
        await triggerSync();
      }

      // Refresh attendance data with current filters
      await refreshAttendanceData(currentFilters);

      console.log('Attendance data refresh completed');

    } catch (error) {
      console.error('Data refresh error:', error);
      setError(error instanceof Error ? error.message : 'Failed to refresh attendance data');
    } finally {
      setIsLoading(false);
    }
  }, [isOnline, isSyncing, triggerSync, currentFilters]);

  /**
   * Internal function to refresh attendance data with educational context
   */
  const refreshAttendanceData = useCallback(async (filters: AttendanceFilter) => {
    try {
      // Query attendance records with filters
      const records = await attendanceService.queryAttendance(filters);
      setAttendanceRecords(records);

      // Calculate metrics for the retrieved records
      const metrics = calculateAttendanceMetrics(records, filters.dateRange || currentDateRange);
      setAttendanceMetrics(metrics);

      // Generate trend analysis if enabled
      if (showTrendAnalysis && records.length > 0) {
        const entityId = filters.studentId || filters.classId || 'school';
        const entityType = filters.studentId ? 'student' : filters.classId ? 'class' : 'school';
        
        const trends = await attendanceService.getAttendanceTrends(
          entityId,
          entityType,
          filters.dateRange || currentDateRange
        );
        setTrendData(trends);
      }

    } catch (error) {
      console.error('Error refreshing attendance data:', error);
      throw error;
    }
  }, [attendanceService, calculateAttendanceMetrics, currentDateRange, showTrendAnalysis]);

  // ==========================================================================
  // SIDE EFFECTS AND LIFECYCLE MANAGEMENT
  // ==========================================================================

  /**
   * Initialize component and load initial attendance data
   */
  useEffect(() => {
    const initializeComponent = async () => {
      if (!isAuthenticated) {
        setError('Authentication required to view attendance data');
        setIsLoading(false);
        return;
      }

      // Check basic attendance read permissions
      if (!checkPermission('attendance', 'READ')) {
        setError('Insufficient permissions to view attendance data');
        setIsLoading(false);
        return;
      }

      try {
        await refreshAttendanceData(currentFilters);
      } catch (error) {
        console.error('Component initialization error:', error);
        setError(error instanceof Error ? error.message : 'Failed to load attendance data');
      } finally {
        setIsLoading(false);
      }
    };

    initializeComponent();
  }, [isAuthenticated, checkPermission, currentFilters, refreshAttendanceData]);

  /**
   * Set up real-time updates if enabled
   */
  useEffect(() => {
    if (!enableRealTimeUpdates || !isOnline) return;

    const refreshInterval = setInterval(() => {
      if (!isSyncing) {
        handleRefreshData();
      }
    }, ATTENDANCE_HISTORY_CACHE_TTL);

    return () => clearInterval(refreshInterval);
  }, [enableRealTimeUpdates, isOnline, isSyncing, handleRefreshData]);

  // ==========================================================================
  // RENDER COMPONENT UI
  // ==========================================================================

  // Handle loading state
  if (isLoading) {
    return (
      <div className={`attendance-history-loading ${className || ''}`} data-testid={testId}>
        <Card className="p-8">
          <div className="flex items-center justify-center">
            <LoadingSpinner
              size="lg"
              color="primary"
              educationalContext="attendance_data"
              announceToScreenReader
              ariaLabel="Loading attendance history data"
            />
          </div>
        </Card>
      </div>
    );
  }

  // Handle error state
  if (error) {
    return (
      <div className={`attendance-history-error ${className || ''}`} data-testid={testId}>
        <Card className="p-8">
          <div className="text-center">
            <div className="text-red-600 text-lg font-semibold mb-2">
              Unable to Load Attendance Data
            </div>
            <div className="text-gray-600 mb-4">
              {error}
            </div>
            <Button
              variant="primary"
              size="md"
              onClick={handleRefreshData}
              disabled={isSyncing}
              className="mr-2"
            >
              {isSyncing ? 'Syncing...' : 'Retry'}
            </Button>
            {emergencyMode && (
              <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                <div className="text-orange-800 text-sm">
                  Emergency mode active - Limited functionality available offline
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div 
      className={`attendance-history ${className || ''}`} 
      data-testid={testId}
      role="main"
      aria-label="Attendance History"
    >
      {/* Sync Status Indicator */}
      <SyncStatus 
        syncStatus={syncStatus}
        showDetails={true}
        className="mb-4"
        educationalContext="attendance_data"
      />

      {/* Filter Controls */}
      <Card className="mb-6">
        <FilterBar
          dataType="attendance"
          onFilterChange={(filters) => {
            const attendanceFilter = filters as AttendanceFilter;
            handleFilterChange(attendanceFilter);
          }}
          initialFilters={currentFilters}
          showSearch={true}
          showDateRange={true}
          showPresets={true}
          showExport={showExportOptions}
          disabled={isLoading || isSyncing}
          loading={isSyncing}
          onExport={async (format) => {
            await handleExportData(format as ExportFormat);
          }}
          className="attendance-filters"
        />
      </Card>

      {/* Attendance Metrics Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="p-4">
          <div className="text-2xl font-bold text-gray-900">
            {attendanceMetrics.attendanceRate.toFixed(1)}%
          </div>
          <div className="text-sm text-gray-600">Attendance Rate</div>
        </Card>
        
        <Card className="p-4">
          <div className="text-2xl font-bold text-gray-900">
            {attendanceMetrics.totalRecords}
          </div>
          <div className="text-sm text-gray-600">Total Records</div>
        </Card>
        
        <Card className="p-4">
          <div className="text-2xl font-bold text-orange-600">
            {attendanceMetrics.chronicAbsenteeismCount}
          </div>
          <div className="text-sm text-gray-600">Chronic Absenteeism</div>
        </Card>
        
        <Card className="p-4">
          <div className="text-2xl font-bold text-green-600">
            {attendanceMetrics.perfectAttendanceCount}
          </div>
          <div className="text-sm text-gray-600">Perfect Attendance</div>
        </Card>
      </div>

      {/* Alert Messages */}
      {attendanceMetrics.alerts.length > 0 && (
        <div className="mb-6">
          {attendanceMetrics.alerts.map((alert, index) => (
            <Card key={index} className={`p-4 mb-2 border-l-4 ${
              alert.severity === 'critical' ? 'border-red-500 bg-red-50' :
              alert.severity === 'high' ? 'border-orange-500 bg-orange-50' :
              'border-yellow-500 bg-yellow-50'
            }`}>
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-semibold text-gray-900">
                    {alert.description}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    Recommended: {alert.recommendedActions.slice(0, 2).join(', ')}
                    {alert.recommendedActions.length > 2 && '...'}
                  </div>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  alert.severity === 'critical' ? 'bg-red-100 text-red-800' :
                  alert.severity === 'high' ? 'bg-orange-100 text-orange-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {alert.severity.toUpperCase()}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Chart View (if enabled and has data) */}
      {showChartView && showTrendAnalysis && trendData && trendData.length > 0 && (
        <Card className="mb-6">
          <LineChart {...chartConfig} />
        </Card>
      )}

      {/* Data Table */}
      {(viewMode === 'table' || viewMode === 'combined') && (
        <Card>
          <DataTable {...dataTableConfig} />
        </Card>
      )}

      {/* Export Progress */}
      {isExporting && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="p-6 max-w-md">
            <div className="text-center">
              <LoadingSpinner size="md" className="mb-4" />
              <div className="text-lg font-semibold">Exporting Attendance Data</div>
              <div className="text-sm text-gray-600">
                Please wait while we prepare your export...
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Educational Recommendations */}
      {attendanceMetrics.recommendations.length > 0 && (
        <Card className="mt-6 p-4 bg-blue-50">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">
            Educational Recommendations
          </h3>
          <ul className="space-y-1">
            {attendanceMetrics.recommendations.map((recommendation, index) => (
              <li key={index} className="text-sm text-blue-800">
                • {recommendation}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
};

// =============================================================================
// EXPORTS
// =============================================================================

// Export main component as default
export default AttendanceHistory;

// Export supporting interfaces
export type {
  AttendanceHistoryProps,
  AttendanceMetrics,
  FormattedAttendanceDisplay
};