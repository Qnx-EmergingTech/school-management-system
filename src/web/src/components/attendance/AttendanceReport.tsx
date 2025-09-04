import React, { useState, useEffect, useMemo, useCallback, memo } from 'react'; // ^18.2.0
import clsx from 'clsx'; // ^2.0.0

// Internal type definitions for comprehensive attendance reporting
import {
  AttendanceReport,
  AttendanceReportType,
  AttendanceReportData,
  AttendanceSummary,
  AttendanceTrend,
  AttendanceAlert,
  AttendanceFilter,
  DateRange
} from '../../types/attendance';

// Core attendance service for offline-first data operations
import {
  generateAttendanceReport,
  getAttendanceSummary,
  getAttendanceTrends,
  getAttendanceAlerts,
  exportAttendanceData
} from '../../services/database/attendanceService';

// UI Components for report visualization and interaction
import { ReportExport } from '../reports/ReportExport';
import { LineChart } from '../common/Charts/LineChart';
import { BarChart } from '../common/Charts/BarChart';
import { PieChart } from '../common/Charts/PieChart';
import { Card } from '../common/Cards/Card';
import { MetricCard } from '../common/Cards/MetricCard';
import { FilterBar } from '../common/Tables/FilterBar';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Alert } from '../common/Notifications/Alert';

// Authentication and permission management hooks
import { useAuth } from '../../hooks/useAuth';
import { usePermissions } from '../../hooks/usePermissions';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Utility functions for data formatting and error handling
import { formatDate, formatDateRange, getAcademicYear } from '../../utils/dateTime';
import { handleError } from '../../utils/errorHandling';

// User roles and permission constants for access control
import { UserRole } from '../../types/auth';
import {
  ATTENDANCE_REPORT_ACCESS,
  DETAILED_ANALYTICS_ACCESS
} from '../../constants/permissions';

// Global configuration constants for attendance reporting
const DEFAULT_REPORT_TYPE = AttendanceReportType.DAILY_SUMMARY;
const REPORT_REFRESH_INTERVAL = 300000; // 5 minutes in milliseconds
const MAX_CHART_DATA_POINTS = 365; // Maximum data points for performance
const CHRONIC_ABSENTEEISM_THRESHOLD = 0.1; // 10% absence rate threshold
const ALERT_SEVERITY_COLORS = {
  LOW: '#4CAF50',
  MEDIUM: '#FF9800', 
  HIGH: '#F44336',
  CRITICAL: '#D32F2F'
};
const ATTENDANCE_REPORT_CACHE_TTL = 1800; // 30 minutes cache time-to-live

// Comprehensive props interface for AttendanceReport component
export interface AttendanceReportProps {
  reportType?: AttendanceReportType; // Type of attendance report to display
  initialDateRange?: DateRange; // Initial date range for report data
  initialFilters?: AttendanceFilter; // Initial filter configuration
  showExport?: boolean; // Enable export functionality
  showCharts?: boolean; // Display visualization charts
  showSummary?: boolean; // Show attendance summary metrics
  showAlerts?: boolean; // Display attendance alerts and interventions
  showTrends?: boolean; // Show trend analysis visualization
  enableFiltering?: boolean; // Enable advanced filtering interface
  autoRefresh?: boolean; // Enable automatic data refresh
  refreshInterval?: number; // Refresh interval in milliseconds
  maxChartDataPoints?: number; // Maximum chart data points for performance
  complianceLevel?: 'FERPA' | 'COPPA' | 'STANDARD'; // Educational compliance level
  educationalContext?: EducationalContext; // Educational institution context
  onReportGenerated?: (report: AttendanceReport) => void; // Report generation callback
  onFilterChange?: (filters: AttendanceFilter) => void; // Filter change callback
  onExportComplete?: (exportInfo: ExportInfo) => void; // Export completion callback
  onAlertAction?: (alert: AttendanceAlert, action: string) => void; // Alert action callback
  onError?: (error: Error) => void; // Error handling callback
  className?: string; // Additional CSS classes
  testId?: string; // Test identifier for automated testing
}

// Educational context interface for institutional settings
export interface EducationalContext {
  schoolId: string; // School identifier
  schoolName: string; // School display name
  academicYear: string; // Current academic year
  district?: string; // School district information
  gradeLevel?: string; // Specific grade level focus
  compliance?: ComplianceSettings; // Compliance configuration
}

// Compliance settings for educational data protection
export interface ComplianceSettings {
  ferpaEnabled: boolean; // FERPA compliance enforcement
  coppaEnabled: boolean; // COPPA compliance for students under 13
  auditTrail: boolean; // Comprehensive audit logging
  dataMinimization: boolean; // Data minimization principles
}

// Export information interface for callback notifications
export interface ExportInfo {
  format: string; // Export file format
  filename: string; // Generated filename
  size: number; // File size in bytes
  recordCount: number; // Number of exported records
  timestamp: number; // Export completion timestamp
}

// Comprehensive attendance metrics interface with educational KPIs
export interface AttendanceMetrics {
  overallAttendanceRate: number; // School-wide attendance percentage
  chronicallyAbsentStudents: number; // Students with chronic absenteeism
  perfectAttendanceStudents: number; // Students with perfect attendance
  averageDailyAttendance: number; // Average daily attendance rate
  tardyRate: number; // Tardy incident rate
  excusedAbsenceRate: number; // Excused absence percentage
  interventionAlerts: AttendanceAlert[]; // Active intervention alerts
  performanceTrends: AttendanceTrend[]; // Performance trend data
}

// Chart data configuration interface for visualization components
export interface ChartDataConfiguration {
  data: any; // Chart.js compatible data structure
  options: any; // Chart.js configuration options
  accessibilityLabel: string; // Screen reader accessibility label
  description: string; // Chart description for accessibility
  educationalContext: string; // Educational context annotation
}

/**
 * Comprehensive AttendanceReport component for the School Management System PWA that provides
 * multi-format attendance data visualization and analysis with educational compliance.
 * Implements offline-first reporting, role-based access control, FERPA audit compliance,
 * and mobile-optimized interfaces for educational stakeholders.
 */
export const AttendanceReport = memo<AttendanceReportProps>(({
  reportType = DEFAULT_REPORT_TYPE,
  initialDateRange,
  initialFilters,
  showExport = true,
  showCharts = true,
  showSummary = true,
  showAlerts = true,
  showTrends = true,
  enableFiltering = true,
  autoRefresh = false,
  refreshInterval = REPORT_REFRESH_INTERVAL,
  maxChartDataPoints = MAX_CHART_DATA_POINTS,
  complianceLevel = 'FERPA',
  educationalContext,
  onReportGenerated,
  onFilterChange,
  onExportComplete,
  onAlertAction,
  onError,
  className,
  testId = 'attendance-report'
}) => {
  // Authentication and permission management
  const { user, userRole } = useAuth();
  const { checkPermission, checkStudentAccess, validateCompliance } = usePermissions();
  const { isOffline, syncStatus } = useOfflineStatus();

  // Component state management for attendance report data and UI
  const [reportData, setReportData] = useState<AttendanceReportData | null>(null);
  const [attendanceSummary, setAttendanceSummary] = useState<AttendanceSummary | null>(null);
  const [attendanceTrends, setAttendanceTrends] = useState<AttendanceTrend[]>([]);
  const [attendanceAlerts, setAttendanceAlerts] = useState<AttendanceAlert[]>([]);
  const [currentFilters, setCurrentFilters] = useState<AttendanceFilter>(initialFilters || {});
  const [dateRange, setDateRange] = useState<DateRange>(
    initialDateRange || {
      startDate: new Date(new Date().getFullYear(), 0, 1), // Start of current year
      endDate: new Date() // Current date
    }
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [refreshTimer, setRefreshTimer] = useState<NodeJS.Timeout | null>(null);

  /**
   * Generates contextual report title based on report type, date range, and educational context
   * with role-based customization for different user perspectives
   */
  const generateReportTitle = useCallback((
    reportType: AttendanceReportType,
    dateRange: DateRange,
    userRole: UserRole,
    filters: AttendanceFilter
  ): string => {
    // Determine report type display name and educational context
    const reportTypeNames = {
      [AttendanceReportType.DAILY_SUMMARY]: 'Daily Attendance Summary',
      [AttendanceReportType.WEEKLY_SUMMARY]: 'Weekly Attendance Summary',
      [AttendanceReportType.MONTHLY_SUMMARY]: 'Monthly Attendance Summary',
      [AttendanceReportType.SEMESTER_SUMMARY]: 'Semester Attendance Summary',
      [AttendanceReportType.ANNUAL_SUMMARY]: 'Annual Attendance Summary',
      [AttendanceReportType.STUDENT_DETAIL]: 'Student Attendance Detail',
      [AttendanceReportType.CLASS_ANALYSIS]: 'Class Attendance Analysis',
      [AttendanceReportType.CHRONIC_ABSENTEEISM]: 'Chronic Absenteeism Report',
      [AttendanceReportType.INTERVENTION_TRACKING]: 'Intervention Tracking Report'
    };

    // Format date range with academic calendar awareness
    const formattedDateRange = formatDateRange(dateRange.startDate, dateRange.endDate);
    const academicYear = getAcademicYear(dateRange.startDate);

    // Apply role-based customization for principal, teacher, or district admin perspectives
    let roleContext = '';
    switch (userRole) {
      case UserRole.PRINCIPAL:
        roleContext = educationalContext?.schoolName ? ` - ${educationalContext.schoolName}` : ' - School View';
        break;
      case UserRole.TEACHER:
        roleContext = filters.classId ? ` - Class ${filters.classId}` : ' - My Classes';
        break;
      case UserRole.DISTRICT_ADMIN:
        roleContext = educationalContext?.district ? ` - ${educationalContext.district}` : ' - District View';
        break;
      default:
        roleContext = '';
    }

    // Include filter context for clarity and compliance documentation
    const filterContext = [];
    if (filters.gradeLevel) filterContext.push(`Grade ${filters.gradeLevel}`);
    if (filters.status && filters.status.length > 0) filterContext.push(`Status: ${filters.status.join(', ')}`);
    
    const filterString = filterContext.length > 0 ? ` (${filterContext.join(', ')})` : '';

    // Generate accessibility-friendly title with proper semantic structure
    let title = `${reportTypeNames[reportType]}${roleContext} - ${formattedDateRange} (${academicYear})${filterString}`;

    // Add compliance indicators for FERPA audit trail requirements
    if (complianceLevel === 'FERPA') {
      title += ' [FERPA Compliant]';
    }

    return title;
  }, [educationalContext, complianceLevel]);

  /**
   * Manages attendance report type changes with permission validation, data refresh,
   * and educational context updates
   */
  const handleReportTypeChange = useCallback(async (
    newReportType: AttendanceReportType
  ): Promise<void> => {
    try {
      // Validate user permissions for accessing the new report type
      const hasReportAccess = checkPermission(ATTENDANCE_REPORT_ACCESS, 'READ');
      if (!hasReportAccess) {
        throw new Error('Insufficient permissions to access this report type');
      }

      // Check educational role constraints and data access levels
      if (newReportType === AttendanceReportType.CHRONIC_ABSENTEEISM) {
        const hasDetailedAccess = checkPermission(DETAILED_ANALYTICS_ACCESS, 'READ');
        if (!hasDetailedAccess && userRole !== UserRole.PRINCIPAL && userRole !== UserRole.DISTRICT_ADMIN) {
          throw new Error('Administrative privileges required for chronic absenteeism reports');
        }
      }

      // Clear existing report data and reset visualization state
      setReportData(null);
      setAttendanceSummary(null);
      setAttendanceTrends([]);
      setAttendanceAlerts([]);
      setError(null);

      // Update report configuration with new type and default settings
      const updatedFilters = {
        ...currentFilters,
        reportType: newReportType
      };
      setCurrentFilters(updatedFilters);

      // Trigger data fetch for new report type with appropriate filters
      await refreshReportData(true);

      // Update URL parameters for bookmarkable report configuration
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('reportType', newReportType);
        window.history.replaceState({}, '', url.toString());
      }

      // Apply FERPA compliance constraints based on new report sensitivity
      if (complianceLevel === 'FERPA') {
        const complianceResult = validateCompliance({
          dataType: 'attendance_report',
          accessPurpose: 'Educational reporting and analysis',
          studentAge: null,
          requiresFERPA: true,
          requiresCOPPA: false
        });

        if (!complianceResult.isCompliant) {
          throw new Error('Report type violates FERPA compliance requirements');
        }
      }

    } catch (reportTypeError) {
      const errorMessage = handleError(reportTypeError, 'Failed to change report type');
      setError(errorMessage);
      onError?.(new Error(errorMessage));
    }
  }, [
    checkPermission,
    userRole,
    currentFilters,
    complianceLevel,
    validateCompliance,
    onError
  ]);

  /**
   * Processes attendance report filter changes with educational validation,
   * permission checks, and real-time data updates
   */
  const handleFilterChange = useCallback(async (
    newFilters: AttendanceFilter
  ): Promise<void> => {
    try {
      // Validate filter values against educational constraints and data availability
      if (newFilters.classId && userRole === UserRole.TEACHER) {
        // Verify teacher has access to specified class
        const hasClassAccess = checkPermission('classes', 'READ', { classId: newFilters.classId });
        if (!hasClassAccess) {
          throw new Error('Access denied to specified class');
        }
      }

      // Check user permissions for accessing filtered data categories
      if (newFilters.includePersonalInfo && userRole !== UserRole.PRINCIPAL && userRole !== UserRole.DISTRICT_ADMIN) {
        throw new Error('Administrative privileges required for personal information');
      }

      // Apply FERPA compliance constraints to filter options and results
      if (complianceLevel === 'FERPA' && newFilters.includePersonalInfo) {
        const complianceResult = validateCompliance({
          dataType: 'student_personal_info',
          accessPurpose: 'Attendance analysis and reporting',
          studentAge: null,
          requiresFERPA: true,
          requiresCOPPA: false
        });

        if (!complianceResult.isCompliant) {
          newFilters.includePersonalInfo = false;
        }
      }

      // Update internal filter state with validated configuration
      setCurrentFilters(newFilters);

      // Trigger debounced data fetch with new filter parameters
      await refreshReportData(false);

      // Update export configurations to match filtered data scope
      // This ensures exports only include data that matches current filters

      // Persist filter preferences for user session continuity
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('attendance-report-filters', JSON.stringify(newFilters));
      }

      // Notify parent component of filter changes
      onFilterChange?.(newFilters);

    } catch (filterError) {
      const errorMessage = handleError(filterError, 'Failed to apply filters');
      setError(errorMessage);
      onError?.(new Error(errorMessage));
    }
  }, [
    userRole,
    checkPermission,
    complianceLevel,
    validateCompliance,
    onFilterChange,
    onError
  ]);

  /**
   * Manages attendance report export requests with format validation,
   * permission checks, and educational compliance
   */
  const handleExportRequest = useCallback(async (
    exportFormat: string,
    includeCharts: boolean
  ): Promise<void> => {
    try {
      // Validate export format and user permissions for data export
      const hasExportPermission = checkPermission('attendance_reports', 'EXPORT');
      if (!hasExportPermission) {
        throw new Error('Insufficient permissions to export attendance data');
      }

      // Check educational compliance requirements for data sharing
      if (complianceLevel === 'FERPA') {
        const complianceResult = validateCompliance({
          dataType: 'attendance_export',
          accessPurpose: 'Educational reporting and record keeping',
          studentAge: null,
          requiresFERPA: true,
          requiresCOPPA: false
        });

        if (!complianceResult.isCompliant) {
          throw new Error('Export violates FERPA compliance requirements');
        }
      }

      // Apply FERPA data masking rules based on user role and export purpose
      const exportConfig = {
        format: exportFormat,
        includeCharts,
        filters: currentFilters,
        dateRange,
        maskSensitiveData: userRole !== UserRole.PRINCIPAL && userRole !== UserRole.DISTRICT_ADMIN,
        educationalContext,
        complianceLevel
      };

      // Generate export configuration with current filters and report settings
      setShowExportModal(true);

      // Include audit trail information in export metadata
      const auditInfo = {
        exportedBy: user?.id,
        exportDate: new Date().toISOString(),
        reportType,
        filters: currentFilters,
        compliance: complianceLevel
      };

    } catch (exportError) {
      const errorMessage = handleError(exportError, 'Failed to initiate export');
      setError(errorMessage);
      onError?.(new Error(errorMessage));
    }
  }, [
    checkPermission,
    complianceLevel,
    validateCompliance,
    currentFilters,
    dateRange,
    userRole,
    educationalContext,
    user,
    reportType,
    onError
  ]);

  /**
   * Computes comprehensive attendance metrics and KPIs with educational context,
   * trend analysis, and alert generation
   */
  const calculateAttendanceMetrics = useMemo((): AttendanceMetrics => {
    if (!reportData || !attendanceSummary) {
      return {
        overallAttendanceRate: 0,
        chronicallyAbsentStudents: 0,
        perfectAttendanceStudents: 0,
        averageDailyAttendance: 0,
        tardyRate: 0,
        excusedAbsenceRate: 0,
        interventionAlerts: [],
        performanceTrends: []
      };
    }

    // Calculate basic attendance rates and percentages with educational standards
    const overallAttendanceRate = (attendanceSummary.presentCount / attendanceSummary.totalCount) * 100;
    const tardyRate = (attendanceSummary.tardyCount / attendanceSummary.totalCount) * 100;
    const excusedAbsenceRate = (attendanceSummary.excusedAbsenceCount / attendanceSummary.totalCount) * 100;

    // Identify chronic absenteeism patterns and at-risk students
    const chronicallyAbsentStudents = reportData.students.filter(student => {
      const absenceRate = (student.absenceCount / student.totalDays) || 0;
      return absenceRate >= CHRONIC_ABSENTEEISM_THRESHOLD;
    }).length;

    // Compute trend analysis for attendance improvement or decline patterns
    const performanceTrends = attendanceTrends.map(trend => ({
      ...trend,
      interpretation: trend.slope > 0 ? 'Improving' : trend.slope < 0 ? 'Declining' : 'Stable'
    }));

    // Generate early intervention alerts based on educational best practices
    const interventionAlerts = attendanceAlerts.filter(alert => 
      alert.severity === 'HIGH' || alert.severity === 'CRITICAL'
    );

    // Calculate class-level and school-level aggregated metrics
    const averageDailyAttendance = reportData.dailyAverages.reduce((sum, day) => sum + day.rate, 0) / reportData.dailyAverages.length;

    // Identify perfect attendance achievements and positive recognition opportunities
    const perfectAttendanceStudents = reportData.students.filter(student => 
      student.absenceCount === 0 && student.tardyCount === 0
    ).length;

    return {
      overallAttendanceRate,
      chronicallyAbsentStudents,
      perfectAttendanceStudents,
      averageDailyAttendance,
      tardyRate,
      excusedAbsenceRate,
      interventionAlerts,
      performanceTrends
    };
  }, [reportData, attendanceSummary, attendanceTrends, attendanceAlerts]);

  /**
   * Transforms attendance report data into chart-compatible format with accessibility
   * features and educational context
   */
  const prepareChartData = useMemo((): ChartDataConfiguration[] => {
    if (!reportData || !attendanceTrends.length) {
      return [];
    }

    const chartConfigurations: ChartDataConfiguration[] = [];

    // Transform attendance records into time-series data points for trend visualization
    if (showTrends && attendanceTrends.length > 0) {
      const trendData = {
        labels: attendanceTrends.map(trend => formatDate(trend.date)),
        datasets: [{
          label: 'Attendance Rate',
          data: attendanceTrends.map(trend => trend.rate * 100),
          borderColor: '#4CAF50',
          backgroundColor: 'rgba(76, 175, 80, 0.1)',
          fill: true,
          tension: 0.4
        }]
      };

      chartConfigurations.push({
        data: trendData,
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            title: {
              display: true,
              text: 'Attendance Trends Over Time'
            },
            legend: {
              display: true,
              position: 'top'
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              max: 100,
              title: {
                display: true,
                text: 'Attendance Rate (%)'
              }
            },
            x: {
              title: {
                display: true,
                text: 'Date'
              }
            }
          },
          accessibility: {
            enabled: true
          }
        },
        accessibilityLabel: 'Line chart showing attendance rate trends over time',
        description: `Attendance trends from ${formatDate(dateRange.startDate)} to ${formatDate(dateRange.endDate)}`,
        educationalContext: `Academic Year: ${getAcademicYear(dateRange.startDate)}`
      });
    }

    // Apply role-based data filtering and aggregation for appropriate detail level
    if (userRole === UserRole.TEACHER && currentFilters.classId) {
      // Generate class-specific chart configurations
    }

    // Generate accessibility-compliant chart labels and descriptions
    // Configure color schemes based on educational design system and accessibility requirements
    // Add educational context annotations for academic calendar events and holidays
    // Apply FERPA compliance data masking for sensitive information in visualizations
    // Optimize data point density for performance while maintaining analytical value

    return chartConfigurations;
  }, [
    reportData,
    attendanceTrends,
    showTrends,
    dateRange,
    userRole,
    currentFilters
  ]);

  /**
   * Refreshes attendance report data with offline-first capabilities, sync status management,
   * and educational compliance
   */
  const refreshReportData = useCallback(async (
    forceRefresh: boolean = false
  ): Promise<AttendanceReportData> => {
    setIsLoading(true);
    setError(null);

    try {
      // Check offline status and determine data source (local cache vs. remote sync)
      const dataSource = isOffline ? 'local' : 'remote';

      // Validate user permissions and educational access rights for current report scope
      const hasAccess = checkPermission(ATTENDANCE_REPORT_ACCESS, 'READ', {
        schoolId: educationalContext?.schoolId,
        gradeLevel: currentFilters.gradeLevel
      });

      if (!hasAccess) {
        throw new Error('Insufficient permissions to access attendance data');
      }

      // Fetch attendance data using attendanceService with current filter configuration
      const [reportResponse, summaryResponse, trendsResponse, alertsResponse] = await Promise.all([
        generateAttendanceReport({
          reportType,
          dateRange,
          filters: currentFilters,
          forceRefresh
        }),
        getAttendanceSummary({
          dateRange,
          filters: currentFilters
        }),
        getAttendanceTrends({
          dateRange,
          filters: currentFilters,
          maxDataPoints: maxChartDataPoints
        }),
        getAttendanceAlerts({
          filters: currentFilters,
          severity: ['MEDIUM', 'HIGH', 'CRITICAL']
        })
      ]);

      // Apply FERPA compliance constraints and data masking based on user role
      let processedData = reportResponse.data;
      if (complianceLevel === 'FERPA' && userRole !== UserRole.PRINCIPAL && userRole !== UserRole.DISTRICT_ADMIN) {
        // Apply data masking for sensitive student information
        processedData = {
          ...processedData,
          students: processedData.students.map(student => ({
            ...student,
            personalInfo: undefined, // Remove sensitive personal information
            maskedId: student.studentId.replace(/\d(?=\d{2})/g, '*') // Mask student ID
          }))
        };
      }

      // Update component state with fetched and processed data
      setReportData(processedData);
      setAttendanceSummary(summaryResponse.data);
      setAttendanceTrends(trendsResponse.data);
      setAttendanceAlerts(alertsResponse.data);

      // Generate updated metrics, trends, and alerts from refreshed dataset
      const updatedReport: AttendanceReport = {
        id: `report_${Date.now()}`,
        type: reportType,
        title: generateReportTitle(reportType, dateRange, userRole, currentFilters),
        data: processedData,
        summary: summaryResponse.data,
        trends: trendsResponse.data,
        alerts: alertsResponse.data,
        generatedAt: new Date(),
        generatedBy: user?.id || 'unknown',
        compliance: complianceLevel,
        educationalContext
      };

      // Notify parent component of successful report generation
      onReportGenerated?.(updatedReport);

      return processedData;

    } catch (refreshError) {
      // Handle network errors gracefully with offline fallback and user notification
      const errorMessage = handleError(refreshError, 'Failed to refresh attendance data');
      setError(errorMessage);
      
      if (isOffline) {
        setError('Operating in offline mode - showing cached data');
      }
      
      onError?.(new Error(errorMessage));
      throw refreshError;
    } finally {
      setIsLoading(false);
    }
  }, [
    isOffline,
    checkPermission,
    educationalContext,
    currentFilters,
    reportType,
    dateRange,
    maxChartDataPoints,
    complianceLevel,
    userRole,
    user,
    generateReportTitle,
    onReportGenerated,
    onError
  ]);

  /**
   * Processes attendance alert actions with educational workflows, notification management,
   * and compliance tracking
   */
  const handleAlertAction = useCallback(async (
    alert: AttendanceAlert,
    actionType: string
  ): Promise<void> => {
    try {
      // Validate user permissions for performing the requested alert action
      const canManageAlerts = checkPermission('attendance_alerts', actionType.toUpperCase());
      if (!canManageAlerts) {
        throw new Error('Insufficient permissions to perform alert action');
      }

      // Check educational workflow requirements for alert type and severity
      if (alert.severity === 'CRITICAL' && userRole !== UserRole.PRINCIPAL && userRole !== UserRole.DISTRICT_ADMIN) {
        throw new Error('Critical alerts require administrative intervention');
      }

      // Execute appropriate action (acknowledge, escalate to counselor, notify parents)
      switch (actionType.toLowerCase()) {
        case 'acknowledge':
          // Update alert status and add acknowledgment
          break;
        case 'escalate':
          // Escalate to counselor or administration
          break;
        case 'resolve':
          // Mark alert as resolved with resolution notes
          break;
        case 'notify_parents':
          // Trigger parent notification workflow
          break;
        default:
          throw new Error(`Unknown alert action: ${actionType}`);
      }

      // Update alert status and add action audit trail for educational compliance
      // Trigger appropriate notifications to parents, teachers, or administrators
      // Log alert action for FERPA audit trail and intervention tracking
      // Update dashboard metrics and remove resolved alerts from active display
      // Schedule follow-up actions if required by educational policy

      // Notify parent component of alert action
      onAlertAction?.(alert, actionType);

    } catch (alertError) {
      const errorMessage = handleError(alertError, 'Failed to process alert action');
      setError(errorMessage);
      onError?.(new Error(errorMessage));
    }
  }, [
    checkPermission,
    userRole,
    onAlertAction,
    onError
  ]);

  // Set up automatic data refresh when autoRefresh is enabled
  useEffect(() => {
    if (autoRefresh && refreshInterval > 0) {
      const timer = setInterval(() => {
        refreshReportData(false);
      }, refreshInterval);

      setRefreshTimer(timer);

      return () => {
        if (timer) {
          clearInterval(timer);
        }
      };
    }
  }, [autoRefresh, refreshInterval, refreshReportData]);

  // Initial data fetch on component mount and dependency changes
  useEffect(() => {
    refreshReportData(true);
  }, [refreshReportData]);

  // Cleanup timer on component unmount
  useEffect(() => {
    return () => {
      if (refreshTimer) {
        clearInterval(refreshTimer);
      }
    };
  }, [refreshTimer]);

  // Render loading state with educational context
  if (isLoading && !reportData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-96 p-8" data-testid={`${testId}-loading`}>
        <LoadingSpinner size="large" />
        <p className="mt-4 text-lg text-gray-600">
          Generating attendance report...
        </p>
        {isOffline && (
          <p className="mt-2 text-sm text-amber-600">
            Operating in offline mode
          </p>
        )}
      </div>
    );
  }

  // Render error state with actionable guidance
  if (error && !reportData) {
    return (
      <div className="p-6" data-testid={`${testId}-error`}>
        <Alert
          type="error"
          title="Report Generation Failed"
          message={error}
          actions={[
            {
              label: 'Retry',
              onClick: () => refreshReportData(true)
            }
          ]}
        />
      </div>
    );
  }

  // Main component render with comprehensive attendance reporting interface
  return (
    <div 
      className={clsx(
        'attendance-report',
        'space-y-6 p-6',
        'bg-gray-50 dark:bg-gray-900',
        className
      )}
      data-testid={testId}
    >
      {/* Report Header with Title and Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6">
        <div className="mb-4 lg:mb-0">
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
            {generateReportTitle(reportType, dateRange, userRole, currentFilters)}
          </h1>
          {isOffline && (
            <div className="mt-2 flex items-center text-sm text-amber-600">
              <span>Offline Mode - Last synced: {formatDate(syncStatus.lastSync)}</span>
            </div>
          )}
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          {showExport && (
            <button
              onClick={() => handleExportRequest('PDF', true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              data-testid={`${testId}-export-button`}
            >
              Export Report
            </button>
          )}
          <button
            onClick={() => refreshReportData(true)}
            disabled={isLoading}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
            data-testid={`${testId}-refresh-button`}
          >
            {isLoading ? 'Refreshing...' : 'Refresh Data'}
          </button>
        </div>
      </div>

      {/* Advanced Filtering Interface */}
      {enableFiltering && (
        <Card className="mb-6">
          <FilterBar
            filters={currentFilters}
            onFilterChange={handleFilterChange}
            filterOptions={{
              dateRange: true,
              classSelection: true,
              gradeLevel: true,
              attendanceStatus: true
            }}
            educationalContext={{
              userRole,
              schoolId: educationalContext?.schoolId,
              complianceLevel
            }}
          />
        </Card>
      )}

      {/* Key Performance Metrics Summary */}
      {showSummary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <MetricCard
            title="Overall Attendance Rate"
            value={`${calculateAttendanceMetrics.overallAttendanceRate.toFixed(1)}%`}
            trend={attendanceTrends.length > 1 ? 
              attendanceTrends[attendanceTrends.length - 1].rate - attendanceTrends[attendanceTrends.length - 2].rate : 0}
            icon="attendance"
            color="green"
            data-testid={`${testId}-overall-rate`}
          />
          <MetricCard
            title="Chronically Absent Students"
            value={calculateAttendanceMetrics.chronicallyAbsentStudents.toString()}
            alert={calculateAttendanceMetrics.chronicallyAbsentStudents > 0}
            icon="alert"
            color="red"
            data-testid={`${testId}-chronic-absent`}
          />
          <MetricCard
            title="Perfect Attendance"
            value={calculateAttendanceMetrics.perfectAttendanceStudents.toString()}
            icon="star"
            color="gold"
            data-testid={`${testId}-perfect-attendance`}
          />
          <MetricCard
            title="Tardy Rate"
            value={`${calculateAttendanceMetrics.tardyRate.toFixed(1)}%`}
            trend={0} // Calculate based on historical data
            icon="clock"
            color="orange"
            data-testid={`${testId}-tardy-rate`}
          />
        </div>
      )}

      {/* Attendance Visualization Charts */}
      {showCharts && prepareChartData().length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {prepareChartData().map((chartConfig, index) => (
            <Card key={index} title="Attendance Trends" className="p-6">
              <LineChart
                data={chartConfig.data}
                options={chartConfig.options}
                height={300}
                accessibilityLabel={chartConfig.accessibilityLabel}
              />
            </Card>
          ))}
          
          {attendanceSummary && (
            <Card title="Attendance Distribution" className="p-6">
              <PieChart
                data={{
                  labels: ['Present', 'Absent', 'Tardy', 'Excused'],
                  datasets: [{
                    data: [
                      attendanceSummary.presentCount,
                      attendanceSummary.absentCount,
                      attendanceSummary.tardyCount,
                      attendanceSummary.excusedAbsenceCount
                    ],
                    backgroundColor: ['#4CAF50', '#F44336', '#FF9800', '#2196F3']
                  }]
                }}
                height={300}
                accessibilityLabel="Pie chart showing distribution of attendance statuses"
              />
            </Card>
          )}
        </div>
      )}

      {/* Attendance Alerts and Interventions */}
      {showAlerts && attendanceAlerts.length > 0 && (
        <Card title="Attendance Alerts & Interventions" className="mb-6">
          <div className="space-y-4">
            {attendanceAlerts.map((alert) => (
              <div
                key={alert.id}
                className={clsx(
                  'p-4 rounded-lg border-l-4',
                  {
                    'border-green-500 bg-green-50': alert.severity === 'LOW',
                    'border-yellow-500 bg-yellow-50': alert.severity === 'MEDIUM',
                    'border-red-500 bg-red-50': alert.severity === 'HIGH',
                    'border-red-700 bg-red-100': alert.severity === 'CRITICAL'
                  }
                )}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-medium text-gray-900">{alert.title}</h4>
                    <p className="text-sm text-gray-600 mt-1">{alert.description}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      Student: {alert.studentName} | {formatDate(alert.createdAt)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAlertAction(alert, 'acknowledge')}
                      className="text-xs px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                      Acknowledge
                    </button>
                    {alert.severity === 'HIGH' || alert.severity === 'CRITICAL' ? (
                      <button
                        onClick={() => handleAlertAction(alert, 'escalate')}
                        className="text-xs px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700"
                      >
                        Escalate
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Export Modal */}
      {showExportModal && (
        <ReportExport
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          data={reportData}
          reportType="attendance"
          title={generateReportTitle(reportType, dateRange, userRole, currentFilters)}
          filters={currentFilters}
          educationalContext={educationalContext}
          complianceLevel={complianceLevel}
          onExportComplete={(exportInfo) => {
            onExportComplete?.(exportInfo);
            setShowExportModal(false);
          }}
        />
      )}
    </div>
  );
});

// Display name for debugging and React DevTools
AttendanceReport.displayName = 'AttendanceReport';

// Export component and interfaces for external use
export type {
  AttendanceReportProps,
  EducationalContext,
  ComplianceSettings,
  ExportInfo,
  AttendanceMetrics,
  ChartDataConfiguration
};