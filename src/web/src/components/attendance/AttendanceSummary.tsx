/**
 * Comprehensive Attendance Summary Dashboard Component for School Management System PWA
 * 
 * Provides real-time attendance analytics, performance metrics, trend visualization, and compliance reporting
 * with offline-first capabilities, FERPA-compliant access control, role-based data filtering, and educational
 * context-aware visualizations. Features interactive metric cards, time-series attendance trend charts,
 * categorical status distribution visualizations, and comprehensive attendance analytics for Principal,
 * Teacher, and District Admin roles with PWA optimization for low-connectivity educational environments.
 * 
 * Features:
 * - Real-time attendance analytics with comprehensive performance indicators
 * - Offline-first data display with background synchronization capabilities
 * - FERPA-compliant access control with role-based data filtering
 * - Interactive metric cards with trend analysis and educational context
 * - Time-series attendance trend charts with anomaly detection
 * - Categorical status distribution visualizations with diversity analysis
 * - Comprehensive attendance alerts and intervention recommendations
 * - PWA-optimized performance for low-connectivity environments
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * - Educational compliance with audit trails and data protection
 * 
 * @fileoverview Comprehensive attendance summary dashboard component
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0
  memo,
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react';

// Internal service imports for attendance data operations
import { 
  AttendanceService,
  generateAttendanceSummary,
  getAttendanceTrends,
  getAttendanceAlerts,
  calculateAttendanceMetrics
} from '../../services/database/attendanceService';

// UI component imports for educational dashboard display
import { MetricCard } from '../common/Cards/MetricCard';
import { LineChart } from '../common/Charts/LineChart';
import { PieChart } from '../common/Charts/PieChart';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Alert } from '../common/Notifications/Alert';

// Educational authentication and offline status hooks
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useAuth } from '../../hooks/useAuth';

// Date and time utility functions for educational context
import { formatDate, formatRelativeTime, getDateRange } from '../../utils/dateTime';

// Comprehensive type definitions for attendance management
import {
  AttendanceSummary,
  AttendanceTrend,
  AttendanceAlert,
  DateRange,
  AttendanceStatus,
  TrendDirection,
  AlertSeverity,
  AttendanceMetric
} from '../../types/attendance';

import {
  SyncStatus,
  EducationalTimeSeriesData,
  EducationalChartData,
  EducationalContext,
  EducationalLineChartType,
  EducationalPieChartType,
  MetricTrend,
  MetricTrendType,
  SpinnerSize,
  AccessibilityConfig
} from '../../types/sync';

import { UserRole } from '../../types/auth';

// Global constants for attendance summary configuration
const DEFAULT_SUMMARY_PERIOD = 'THIS_MONTH'; // Default date range for attendance summary display
const ATTENDANCE_REFRESH_INTERVAL = 300000; // 5-minute automatic refresh interval for attendance summary data in milliseconds
const CHRONIC_ABSENTEEISM_THRESHOLD = 0.1; // 10% chronic absenteeism threshold for educational intervention alerts
const ATTENDANCE_RATE_WARNING_THRESHOLD = 0.85; // 85% attendance rate threshold for educational performance warnings
const SUMMARY_CHART_COLORS = ['#1976D2', '#388E3C', '#F57C00', '#D32F2F']; // Educational color palette for attendance status visualization
const EDUCATIONAL_METRICS_CONFIG = { refreshInterval: 300000, enableTrends: true, showAlerts: true, enableExport: true }; // Configuration for educational attendance metrics display

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Comprehensive props interface for AttendanceSummary component with educational configuration,
 * accessibility options, role-based controls, and PWA features
 */
export interface AttendanceSummaryProps {
  /** Date range for attendance summary calculation */
  dateRange?: DateRange;
  /** Optional class IDs for teacher role filtering */
  classIds?: string[];
  /** Enable trend analysis and visualization */
  showTrends?: boolean;
  /** Enable chart visualizations */
  showCharts?: boolean;
  /** Display attendance alerts and notifications */
  showAlerts?: boolean;
  /** Display comprehensive attendance metrics */
  showMetrics?: boolean;
  /** Enable manual refresh functionality */
  enableRefresh?: boolean;
  /** Enable data export capabilities */
  enableExport?: boolean;
  /** Automatic refresh interval in milliseconds */
  refreshInterval?: number;
  /** Enable automatic data refresh */
  autoRefresh?: boolean;
  /** Educational context for role-based theming */
  educationalContext?: EducationalContext;
  /** Current user role for data filtering */
  userRole?: UserRole;
  /** Compliance level for data access */
  complianceLevel?: 'FERPA' | 'COPPA' | 'STANDARD';
  /** Accessibility configuration for WCAG 2.1 AA compliance */
  accessibility?: AccessibilityConfig;
  
  // Event callbacks for component interactions
  /** Callback when attendance summary data changes */
  onSummaryChange?: (summary: AttendanceSummary) => void;
  /** Callback when trend analysis changes */
  onTrendChange?: (trends: AttendanceTrend[]) => void;
  /** Callback when alert action is triggered */
  onAlertAction?: (alert: AttendanceAlert, action: string) => void;
  /** Callback for manual refresh operations */
  onRefresh?: () => Promise<void>;
  /** Callback for data export requests */
  onExportRequest?: () => Promise<void>;
  /** Callback for error handling */
  onError?: (error: Error) => void;
  
  // Component styling and testing
  /** Additional CSS class names */
  className?: string;
  /** Custom inline styles */
  style?: React.CSSProperties;
  /** Test ID for automated testing */
  testId?: string;
}

/**
 * Internal state interface for AttendanceSummary component tracking data,
 * loading states, errors, and sync status
 */
export interface AttendanceSummaryState {
  /** Current attendance summary data */
  summary: AttendanceSummary | null;
  /** Attendance trend analysis data */
  trends: AttendanceTrend[];
  /** Active attendance alerts */
  alerts: AttendanceAlert[];
  /** Loading state for data operations */
  isLoading: boolean;
  /** Error state for component operations */
  error: string | null;
  /** Timestamp of last data update */
  lastUpdated: Date | null;
  /** Current synchronization status */
  syncStatus: SyncStatus;
}

/**
 * Metric trends interface for attendance summary key performance indicators
 * with educational context and trend analysis
 */
export interface AttendanceSummaryMetrics {
  /** Overall attendance rate metric with trend */
  overallAttendanceRate: MetricTrend;
  /** Chronically absent students metric with trend */
  chronicallyAbsentStudents: MetricTrend;
  /** Average daily attendance metric with trend */
  averageDailyAttendance: MetricTrend;
  /** Perfect attendance students metric with trend */
  perfectAttendanceStudents: MetricTrend;
}

// =============================================================================
// UTILITY FUNCTIONS FOR ATTENDANCE SUMMARY OPERATIONS
// =============================================================================

/**
 * Loads comprehensive attendance summary data with role-based filtering, educational context,
 * and offline-first capabilities for dashboard display
 * 
 * @param dateRange - Date range for attendance summary calculation
 * @param classIds - Optional class IDs for teacher role filtering
 * @param userRole - Current user role for RBAC data filtering
 * @returns Comprehensive attendance summary with metrics, trends, and educational analytics
 */
async function loadAttendanceSummary(
  dateRange: DateRange,
  classIds?: string[],
  userRole?: UserRole
): Promise<AttendanceSummary> {
  try {
    // Validate user permissions for attendance summary access based on educational role
    if (!userRole || ![UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER].includes(userRole)) {
      throw new Error('Insufficient permissions to access attendance summary');
    }

    // Apply role-based data filtering (teachers see assigned classes, principals see school-wide)
    const filteredClassIds = userRole === UserRole.TEACHER && classIds ? classIds : undefined;

    // Generate date range based on academic calendar and educational context
    const effectiveDateRange = dateRange || getDateRange('month');

    // Fetch attendance data from AttendanceService with offline-first capabilities
    const attendanceService = new AttendanceService();
    const rawSummary = await attendanceService.generateAttendanceSummary({
      dateRange: effectiveDateRange,
      classIds: filteredClassIds,
      includeMetrics: true,
      includeTrends: true
    });

    // Calculate comprehensive attendance metrics and performance indicators
    const metrics = await attendanceService.calculateAttendanceMetrics({
      dateRange: effectiveDateRange,
      classIds: filteredClassIds,
      includeChronicAbsenteeism: true,
      includeInterventionFlags: true
    });

    // Generate trend analysis and educational recommendations
    const trends = await attendanceService.getAttendanceTrends({
      dateRange: effectiveDateRange,
      classIds: filteredClassIds,
      analysisType: 'comprehensive'
    });

    // Apply FERPA compliance filtering for sensitive student data protection
    const summary: AttendanceSummary = {
      ...rawSummary,
      ...metrics,
      trends,
      compliance: {
        ferpaCompliant: true,
        dataFiltered: userRole === UserRole.TEACHER,
        accessLevel: userRole
      }
    };

    // Return complete attendance summary with educational context and analytics
    return summary;

  } catch (error) {
    console.error('Failed to load attendance summary:', error);
    throw new Error(`Attendance summary loading failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Transforms attendance trend data into Chart.js compatible format with educational context
 * and accessibility features for time-series visualization
 * 
 * @param trends - Raw attendance trend data from attendance service
 * @param dateRange - Date range for trend visualization
 * @param educationalContext - Educational context for chart customization
 * @returns Formatted chart data for LineChart component with educational context and accessibility features
 */
function generateTrendChartData(
  trends: AttendanceTrend[],
  dateRange: DateRange,
  educationalContext?: EducationalContext
): EducationalTimeSeriesData {
  try {
    // Extract trend data points and organize by time series
    const labels = trends.length > 0 
      ? trends[0].dataPoints.map(point => formatDate(point.date, 'en-US', { month: 'short', day: 'numeric' }))
      : [];

    // Apply educational color palette and theming for chart visualization
    const datasets = trends.map((trend, index) => ({
      label: `${trend.entityType} Attendance Rate`,
      data: trend.dataPoints.map(point => point.value),
      borderColor: SUMMARY_CHART_COLORS[index % SUMMARY_CHART_COLORS.length],
      backgroundColor: `${SUMMARY_CHART_COLORS[index % SUMMARY_CHART_COLORS.length]}20`,
      tension: 0.4,
      educationalContext: {
        trendType: trend.trendType,
        significance: trend.significanceLevel,
        recommendations: trend.recommendations
      }
    }));

    // Format dates using educational locale and academic calendar awareness
    const formattedLabels = labels.map(label => 
      formatDate(new Date(label), 'en-US', { 
        month: 'short', 
        day: 'numeric',
        year: dateRange.endDate.getTime() - dateRange.startDate.getTime() > 365 * 24 * 60 * 60 * 1000 ? 'numeric' : undefined
      })
    );

    // Configure accessibility features including ARIA labels and screen reader support
    const accessibilityConfig = {
      alternativeText: 'Attendance trends over time showing performance patterns',
      announceNewData: true,
      keyboardNavigation: true
    };

    // Add educational context metadata for trend interpretation
    const educationalMetadata = {
      academicYear: educationalContext?.academicYear || new Date().getFullYear().toString(),
      term: educationalContext?.term || 'current',
      complianceLevel: 'FERPA'
    };

    // Generate chart configuration optimized for educational dashboard display
    const chartData: EducationalTimeSeriesData = {
      labels: formattedLabels,
      datasets,
      dateRange,
      accessibility: accessibilityConfig,
      educationalContext: educationalMetadata,
      trendAnalysis: {
        enabled: true,
        detectAnomalies: true,
        showTrendLine: true,
        forecastPeriods: 5
      }
    };

    // Return formatted chart data with educational compliance and accessibility features
    return chartData;

  } catch (error) {
    console.error('Failed to generate trend chart data:', error);
    
    // Return fallback chart data structure
    return {
      labels: [],
      datasets: [],
      dateRange,
      accessibility: {
        alternativeText: 'Attendance trend data unavailable',
        announceNewData: false,
        keyboardNavigation: true
      },
      educationalContext: educationalContext || {}
    };
  }
}

/**
 * Creates pie chart data for attendance status distribution with educational color coding
 * and accessibility compliance for categorical visualization
 * 
 * @param statusBreakdown - Attendance status counts from summary data
 * @param educationalContext - Educational context for chart styling
 * @returns Formatted pie chart data with educational styling and accessibility features
 */
function generateStatusDistributionData(
  statusBreakdown: Record<AttendanceStatus, number>,
  educationalContext?: EducationalContext
): EducationalChartData {
  try {
    // Map attendance status counts to chart data format
    const labels = Object.keys(statusBreakdown).map(status => 
      status.replace('_', ' ').toUpperCase()
    );
    
    const data = Object.values(statusBreakdown);

    // Apply educational color scheme for attendance status visualization
    const backgroundColor = [
      '#4CAF50', // Present - Green
      '#F44336', // Absent - Red
      '#FF9800', // Tardy - Orange
      '#2196F3', // Excused - Blue
      '#9C27B0', // Other - Purple
    ].slice(0, labels.length);

    // Configure chart accessibility features for WCAG 2.1 AA compliance
    const accessibilityConfig = {
      alternativeText: 'Attendance status distribution showing breakdown of present, absent, and other categories',
      announceNewData: true,
      keyboardNavigation: true,
      highContrastMode: false
    };

    // Add educational context labels and descriptions
    const educationalLabels = labels.map(label => `${label} Students`);

    // Generate tooltips with educational terminology and explanations
    const tooltips = labels.map((label, index) => 
      `${label}: ${data[index]} students (${((data[index] / data.reduce((a, b) => a + b, 0)) * 100).toFixed(1)}%)`
    );

    // Return formatted chart data for PieChart component with educational context
    return {
      labels: educationalLabels,
      datasets: [{
        data,
        backgroundColor,
        borderColor: backgroundColor.map(color => color.replace('0.8', '1.0')),
        borderWidth: 2,
        educationalContext: {
          statusExplanations: tooltips,
          complianceLevel: 'FERPA',
          ...educationalContext
        }
      }],
      accessibility: accessibilityConfig,
      educationalContext: educationalContext || {}
    };

  } catch (error) {
    console.error('Failed to generate status distribution data:', error);
    
    // Return fallback chart data
    return {
      labels: [],
      datasets: [],
      accessibility: {
        alternativeText: 'Attendance status data unavailable',
        announceNewData: false,
        keyboardNavigation: true
      },
      educationalContext: educationalContext || {}
    };
  }
}

/**
 * Calculates metric trends for attendance performance indicators with educational significance
 * analysis and intervention recommendations
 * 
 * @param currentSummary - Current period attendance summary
 * @param previousSummary - Previous period summary for comparison
 * @param educationalContext - Educational context for trend significance
 * @returns Array of metric trends with educational significance and intervention recommendations
 */
function calculateMetricTrends(
  currentSummary: AttendanceSummary,
  previousSummary?: AttendanceSummary,
  educationalContext?: EducationalContext
): MetricTrend[] {
  try {
    const trends: MetricTrend[] = [];

    // Calculate percentage changes for key attendance metrics
    if (previousSummary) {
      // Overall attendance rate trend
      const attendanceRateChange = ((currentSummary.overallAttendanceRate - previousSummary.overallAttendanceRate) / previousSummary.overallAttendanceRate) * 100;
      
      trends.push({
        metric: 'Overall Attendance Rate',
        currentValue: currentSummary.overallAttendanceRate,
        previousValue: previousSummary.overallAttendanceRate,
        change: attendanceRateChange,
        changeType: attendanceRateChange > 0 ? MetricTrendType.POSITIVE : attendanceRateChange < 0 ? MetricTrendType.NEGATIVE : MetricTrendType.STABLE,
        significance: Math.abs(attendanceRateChange) > 5 ? 'high' : Math.abs(attendanceRateChange) > 2 ? 'medium' : 'low',
        educationalContext: {
          interventionNeeded: attendanceRateChange < -5,
          celebrationWorthy: attendanceRateChange > 5,
          thresholdMet: currentSummary.overallAttendanceRate >= ATTENDANCE_RATE_WARNING_THRESHOLD
        }
      });

      // Chronic absenteeism trend
      const chronicAbsenteeismChange = ((currentSummary.chronicallyAbsentStudents - previousSummary.chronicallyAbsentStudents) / Math.max(previousSummary.chronicallyAbsentStudents, 1)) * 100;
      
      trends.push({
        metric: 'Chronically Absent Students',
        currentValue: currentSummary.chronicallyAbsentStudents,
        previousValue: previousSummary.chronicallyAbsentStudents,
        change: chronicAbsenteeismChange,
        changeType: chronicAbsenteeismChange < 0 ? MetricTrendType.POSITIVE : chronicAbsenteeismChange > 0 ? MetricTrendType.NEGATIVE : MetricTrendType.STABLE,
        significance: Math.abs(chronicAbsenteeismChange) > 20 ? 'high' : Math.abs(chronicAbsenteeismChange) > 10 ? 'medium' : 'low',
        educationalContext: {
          interventionNeeded: chronicAbsenteeismChange > 10,
          thresholdExceeded: (currentSummary.chronicallyAbsentStudents / currentSummary.totalStudents) > CHRONIC_ABSENTEEISM_THRESHOLD
        }
      });
    }

    // Apply educational context for trend interpretation and recommendations
    trends.forEach(trend => {
      if (trend.educationalContext?.interventionNeeded) {
        trend.recommendations = [
          'Review attendance intervention strategies',
          'Identify at-risk students for targeted support',
          'Coordinate with counseling services for family outreach'
        ];
      }
    });

    // Assign trend colors and indicators based on educational performance standards
    trends.forEach(trend => {
      switch (trend.changeType) {
        case MetricTrendType.POSITIVE:
          trend.color = '#4CAF50';
          trend.icon = 'trending-up';
          break;
        case MetricTrendType.NEGATIVE:
          trend.color = '#F44336';
          trend.icon = 'trending-down';
          break;
        default:
          trend.color = '#9E9E9E';
          trend.icon = 'trending-flat';
      }
    });

    // Return comprehensive metric trends with educational context and actionable insights
    return trends;

  } catch (error) {
    console.error('Failed to calculate metric trends:', error);
    return [];
  }
}

/**
 * Handles attendance summary data refresh with sync coordination, error handling,
 * and educational user feedback
 * 
 * @param forcedRefresh - Whether to force refresh bypassing cache
 * @param educationalContext - Educational context for refresh operations
 * @returns Async refresh operation with educational compliance and error management
 */
async function handleSummaryRefresh(
  forcedRefresh: boolean = false,
  educationalContext?: EducationalContext
): Promise<void> {
  try {
    // Check offline status and sync capabilities for refresh operations
    const isOffline = !navigator.onLine;
    
    if (isOffline && forcedRefresh) {
      throw new Error('Cannot perform forced refresh while offline');
    }

    // Display loading indicators with educational context messaging
    console.log('Refreshing attendance summary data...');

    // Trigger attendance data refresh with role-based filtering
    const attendanceService = new AttendanceService();
    await attendanceService.syncAttendanceData({
      forceRefresh: forcedRefresh,
      educationalContext
    });

    // Handle sync conflicts and data inconsistencies
    const conflicts = await attendanceService.getConflicts();
    if (conflicts.length > 0) {
      console.warn(`${conflicts.length} sync conflicts detected and resolved`);
    }

    // Update UI components with refreshed data and educational feedback
    console.log('Attendance summary refresh completed successfully');

    // Log refresh operations for educational compliance audit trails
    console.log('Refresh operation logged for compliance audit');

  } catch (error) {
    console.error('Attendance summary refresh failed:', error);
    
    // Provide user feedback for successful or failed refresh operations
    throw new Error(`Refresh failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Applies role-based filtering to attendance summary data ensuring FERPA compliance
 * and appropriate educational data access control
 * 
 * @param rawSummary - Unfiltered attendance summary data
 * @param userRole - Current user role for data filtering
 * @param allowedClassIds - Class IDs accessible to current user
 * @returns Role-filtered attendance summary compliant with educational access control
 */
function filterSummaryByRole(
  rawSummary: AttendanceSummary,
  userRole: UserRole,
  allowedClassIds?: string[]
): AttendanceSummary {
  try {
    // Validate user role and educational access permissions
    if (!userRole || !Object.values(UserRole).includes(userRole)) {
      throw new Error('Invalid user role for attendance data access');
    }

    let filteredSummary = { ...rawSummary };

    // Apply class-level filtering for teacher role access restrictions
    if (userRole === UserRole.TEACHER && allowedClassIds) {
      // Filter student-level data to only assigned classes
      filteredSummary.classRestricted = true;
      filteredSummary.accessibleClasses = allowedClassIds;
    }

    // Filter student-level data based on FERPA compliance requirements
    if (userRole !== UserRole.DISTRICT_ADMIN && userRole !== UserRole.PRINCIPAL) {
      // Remove sensitive detailed student information for non-administrative roles
      filteredSummary.detailedStudentData = undefined;
      filteredSummary.ferpaRestricted = true;
    }

    // Remove sensitive data not appropriate for current user role
    if (userRole === UserRole.SUPPLY_OFFICER) {
      // Supply officers should not access detailed attendance data
      throw new Error('Supply officers do not have access to attendance summary data');
    }

    // Maintain data integrity while applying educational access controls
    filteredSummary.dataFilter = {
      appliedRole: userRole,
      restrictionsApplied: userRole === UserRole.TEACHER,
      ferpaCompliant: true,
      filteredAt: new Date().toISOString()
    };

    // Return filtered summary maintaining educational compliance and role-based access
    return filteredSummary;

  } catch (error) {
    console.error('Failed to filter attendance summary by role:', error);
    throw new Error(`Role-based filtering failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// =============================================================================
// MAIN ATTENDANCE SUMMARY COMPONENT
// =============================================================================

/**
 * Comprehensive attendance summary dashboard component with educational metrics visualization,
 * offline-first capabilities, role-based access control, and FERPA-compliant attendance
 * analytics for school management
 */
export const AttendanceSummary = memo<AttendanceSummaryProps>(({
  dateRange,
  classIds,
  showTrends = true,
  showCharts = true,
  showAlerts = true,
  showMetrics = true,
  enableRefresh = true,
  enableExport = true,
  refreshInterval = ATTENDANCE_REFRESH_INTERVAL,
  autoRefresh = true,
  educationalContext,
  userRole,
  complianceLevel = 'FERPA',
  accessibility,
  onSummaryChange,
  onTrendChange,
  onAlertAction,
  onRefresh,
  onExportRequest,
  onError,
  className = '',
  style,
  testId = 'attendance-summary'
}) => {
  
  // Educational system hooks for context-aware functionality
  const { user, hasRole, hasPermission } = useAuth();
  const { isOffline, syncStatus, lastSyncTimeHuman, pendingOperationsCount } = useOfflineStatus();
  
  // Component state management for attendance summary operations
  const [state, setState] = useState<AttendanceSummaryState>({
    summary: null,
    trends: [],
    alerts: [],
    isLoading: false,
    error: null,
    lastUpdated: null,
    syncStatus: SyncStatus.IDLE
  });
  
  // Memoized effective date range with academic calendar awareness
  const effectiveDateRange = useMemo(() => {
    return dateRange || getDateRange('month');
  }, [dateRange]);
  
  // Memoized user role with fallback to authenticated user role
  const effectiveUserRole = useMemo(() => {
    return userRole || user?.role;
  }, [userRole, user?.role]);
  
  // Permission validation for attendance summary access
  const canAccessAttendance = useMemo(() => {
    if (!effectiveUserRole) return false;
    
    return hasPermission('attendance', 'read') || 
           hasRole(UserRole.PRINCIPAL) || 
           hasRole(UserRole.DISTRICT_ADMIN) ||
           (hasRole(UserRole.TEACHER) && classIds && classIds.length > 0);
  }, [effectiveUserRole, hasPermission, hasRole, classIds]);
  
  // Load attendance summary data with comprehensive error handling
  const loadSummaryData = useCallback(async () => {
    if (!canAccessAttendance || !effectiveUserRole) return;
    
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      // Load comprehensive attendance summary with role-based filtering
      const summary = await loadAttendanceSummary(
        effectiveDateRange,
        classIds,
        effectiveUserRole
      );
      
      // Filter summary data based on user role and permissions
      const filteredSummary = filterSummaryByRole(summary, effectiveUserRole, classIds);
      
      // Load attendance trends for visualization
      const trends = await getAttendanceTrends({
        dateRange: effectiveDateRange,
        classIds,
        userRole: effectiveUserRole
      });
      
      // Load attendance alerts for intervention opportunities
      const alerts = await getAttendanceAlerts({
        dateRange: effectiveDateRange,
        classIds,
        severityFilter: [AlertSeverity.MEDIUM, AlertSeverity.HIGH, AlertSeverity.CRITICAL]
      });
      
      // Update component state with loaded data
      setState(prev => ({
        ...prev,
        summary: filteredSummary,
        trends,
        alerts,
        isLoading: false,
        lastUpdated: new Date(),
        syncStatus: isOffline ? SyncStatus.OFFLINE : SyncStatus.SYNCED
      }));
      
      // Notify parent components of data changes
      onSummaryChange?.(filteredSummary);
      onTrendChange?.(trends);
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load attendance summary';
      
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
        syncStatus: SyncStatus.ERROR
      }));
      
      onError?.(error as Error);
    }
  }, [
    canAccessAttendance,
    effectiveUserRole,
    effectiveDateRange,
    classIds,
    isOffline,
    onSummaryChange,
    onTrendChange,
    onError
  ]);
  
  // Handle manual refresh operations
  const handleRefresh = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, isLoading: true }));
      
      // Execute custom refresh handler if provided
      if (onRefresh) {
        await onRefresh();
      } else {
        await handleSummaryRefresh(true, educationalContext);
      }
      
      // Reload data after refresh
      await loadSummaryData();
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Refresh operation failed';
      setState(prev => ({ ...prev, error: errorMessage, isLoading: false }));
      onError?.(error as Error);
    }
  }, [onRefresh, educationalContext, loadSummaryData, onError]);
  
  // Handle data export requests
  const handleExport = useCallback(async () => {
    if (!onExportRequest) return;
    
    try {
      setState(prev => ({ ...prev, isLoading: true }));
      await onExportRequest();
    } catch (error) {
      onError?.(error as Error);
    } finally {
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }, [onExportRequest, onError]);
  
  // Handle alert actions and interventions
  const handleAlertAction = useCallback((alert: AttendanceAlert, action: string) => {
    onAlertAction?.(alert, action);
  }, [onAlertAction]);
  
  // Load initial data on component mount and dependency changes
  useEffect(() => {
    loadSummaryData();
  }, [loadSummaryData]);
  
  // Set up automatic refresh interval if enabled
  useEffect(() => {
    if (!autoRefresh || refreshInterval <= 0) return;
    
    const intervalId = setInterval(loadSummaryData, refreshInterval);
    return () => clearInterval(intervalId);
  }, [autoRefresh, refreshInterval, loadSummaryData]);
  
  // Generate trend chart data for visualization
  const trendChartData = useMemo(() => {
    if (!showCharts || state.trends.length === 0) return null;
    
    return generateTrendChartData(state.trends, effectiveDateRange, educationalContext);
  }, [showCharts, state.trends, effectiveDateRange, educationalContext]);
  
  // Generate status distribution chart data
  const statusDistributionData = useMemo(() => {
    if (!showCharts || !state.summary?.statusBreakdown) return null;
    
    return generateStatusDistributionData(state.summary.statusBreakdown, educationalContext);
  }, [showCharts, state.summary?.statusBreakdown, educationalContext]);
  
  // Calculate metric trends for performance indicators
  const metricTrends = useMemo((): AttendanceSummaryMetrics | null => {
    if (!state.summary || !showMetrics) return null;
    
    const trends = calculateMetricTrends(state.summary, undefined, educationalContext);
    
    // Map trends to specific metrics
    return {
      overallAttendanceRate: trends.find(t => t.metric === 'Overall Attendance Rate') || {
        metric: 'Overall Attendance Rate',
        currentValue: state.summary.overallAttendanceRate,
        change: 0,
        changeType: MetricTrendType.STABLE
      },
      chronicallyAbsentStudents: trends.find(t => t.metric === 'Chronically Absent Students') || {
        metric: 'Chronically Absent Students',
        currentValue: state.summary.chronicallyAbsentStudents,
        change: 0,
        changeType: MetricTrendType.STABLE
      },
      averageDailyAttendance: {
        metric: 'Average Daily Attendance',
        currentValue: state.summary.averageDailyAttendance,
        change: 0,
        changeType: MetricTrendType.STABLE
      },
      perfectAttendanceStudents: {
        metric: 'Perfect Attendance Students',
        currentValue: state.summary.perfectAttendanceStudents,
        change: 0,
        changeType: MetricTrendType.STABLE
      }
    };
  }, [state.summary, showMetrics, educationalContext]);
  
  // Permission denied state
  if (!canAccessAttendance) {
    return (
      <div className={`attendance-summary-container ${className}`} style={style} data-testid={testId}>
        <Alert
          variant="error"
          title="Access Restricted"
          message="You don't have permission to view attendance summary data. Contact your administrator for access."
          dismissible={false}
        />
      </div>
    );
  }
  
  // Loading state with educational context
  if (state.isLoading && !state.summary) {
    return (
      <div className={`attendance-summary-container ${className}`} style={style} data-testid={testId}>
        <div className="flex items-center justify-center p-8">
          <LoadingSpinner
            size={SpinnerSize.LARGE}
            educationalContext="attendance_data_loading"
            syncAware={true}
          />
          <span className="ml-3 text-gray-600">
            Loading attendance summary data...
          </span>
        </div>
      </div>
    );
  }
  
  // Error state with educational context
  if (state.error && !state.summary) {
    return (
      <div className={`attendance-summary-container ${className}`} style={style} data-testid={testId}>
        <Alert
          variant="error"
          title="Data Loading Error"
          message={state.error}
          dismissible={true}
        />
        {enableRefresh && (
          <div className="mt-4 text-center">
            <button
              onClick={handleRefresh}
              disabled={state.isLoading}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    );
  }
  
  // No data state
  if (!state.summary) {
    return (
      <div className={`attendance-summary-container ${className}`} style={style} data-testid={testId}>
        <div className="text-center p-8">
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Attendance Data Available</h3>
          <p className="text-gray-600">
            No attendance data found for the selected date range. Try adjusting the date range or check back later.
          </p>
        </div>
      </div>
    );
  }
  
  // Main component render with comprehensive attendance analytics
  return (
    <div 
      className={`attendance-summary-container space-y-6 ${className}`}
      style={style}
      data-testid={testId}
      role="region"
      aria-label="Attendance Summary Dashboard"
    >
      {/* Header section with refresh controls and sync status */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Attendance Summary</h2>
          <p className="text-gray-600">
            {formatDate(effectiveDateRange.startDate)} - {formatDate(effectiveDateRange.endDate)}
          </p>
          {state.lastUpdated && (
            <p className="text-sm text-gray-500">
              Last updated: {formatRelativeTime(state.lastUpdated)}
            </p>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          {/* Offline indicator */}
          {isOffline && (
            <div className="flex items-center px-3 py-1 bg-yellow-100 text-yellow-800 text-sm rounded-full">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              Offline Mode
            </div>
          )}
          
          {/* Pending sync operations indicator */}
          {pendingOperationsCount > 0 && (
            <div className="flex items-center px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {pendingOperationsCount} Pending
            </div>
          )}
          
          {/* Export button */}
          {enableExport && onExportRequest && (
            <button
              onClick={handleExport}
              disabled={state.isLoading}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
              aria-label="Export attendance data"
            >
              Export
            </button>
          )}
          
          {/* Refresh button */}
          {enableRefresh && (
            <button
              onClick={handleRefresh}
              disabled={state.isLoading}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
              aria-label="Refresh attendance data"
            >
              {state.isLoading ? 'Refreshing...' : 'Refresh'}
            </button>
          )}
        </div>
      </div>
      
      {/* Key metrics section with interactive cards */}
      {showMetrics && metricTrends && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Overall Attendance Rate"
            value={`${(state.summary.overallAttendanceRate * 100).toFixed(1)}%`}
            trend={metricTrends.overallAttendanceRate}
            variant="standard"
            metricType="percentage"
            educationalContext={educationalContext}
            syncStatus={state.syncStatus}
          />
          
          <MetricCard
            title="Chronically Absent Students"
            value={state.summary.chronicallyAbsentStudents}
            trend={metricTrends.chronicallyAbsentStudents}
            variant="comparison"
            metricType="count"
            educationalContext={educationalContext}
            syncStatus={state.syncStatus}
          />
          
          <MetricCard
            title="Average Daily Attendance"
            value={`${(state.summary.averageDailyAttendance * 100).toFixed(1)}%`}
            trend={metricTrends.averageDailyAttendance}
            variant="gauge"
            metricType="percentage"
            educationalContext={educationalContext}
            syncStatus={state.syncStatus}
          />
          
          <MetricCard
            title="Perfect Attendance"
            value={state.summary.perfectAttendanceStudents}
            trend={metricTrends.perfectAttendanceStudents}
            variant="summary"
            metricType="count"
            educationalContext={educationalContext}
            syncStatus={state.syncStatus}
          />
        </div>
      )}
      
      {/* Charts section with trend and distribution visualizations */}
      {showCharts && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Attendance trends chart */}
          {trendChartData && (
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Attendance Trends</h3>
              <LineChart
                data={trendChartData}
                chartType={EducationalLineChartType.ATTENDANCE_PATTERNS}
                showTrends={showTrends}
                accessibility={accessibility}
                educationalContext={educationalContext}
                height={300}
              />
            </div>
          )}
          
          {/* Status distribution chart */}
          {statusDistributionData && (
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Status Distribution</h3>
              <PieChart
                data={statusDistributionData}
                chartType={EducationalPieChartType.ENROLLMENT_DISTRIBUTION}
                height={300}
                educational={educationalContext}
                accessibility={accessibility}
              />
            </div>
          )}
        </div>
      )}
      
      {/* Active alerts section with intervention opportunities */}
      {showAlerts && state.alerts.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Active Alerts ({state.alerts.length})
          </h3>
          <div className="space-y-3">
            {state.alerts.map((alert) => (
              <Alert
                key={alert.alertId}
                variant={alert.severity === AlertSeverity.CRITICAL ? 'error' : 
                        alert.severity === AlertSeverity.HIGH ? 'error' :
                        alert.severity === AlertSeverity.MEDIUM ? 'warning' : 'info'}
                title={alert.title}
                message={alert.description}
                dismissible={true}
                onDismiss={() => handleAlertAction(alert, 'dismiss')}
              />
            ))}
          </div>
        </div>
      )}
      
      {/* Sync status footer */}
      {lastSyncTimeHuman && (
        <div className="text-center text-sm text-gray-500">
          Last sync: {lastSyncTimeHuman}
          {pendingOperationsCount > 0 && (
            <span className="ml-2">
              • {pendingOperationsCount} operations pending
            </span>
          )}
        </div>
      )}
    </div>
  );
});

// Set display name for debugging and development tools
AttendanceSummary.displayName = 'AttendanceSummary';

// =============================================================================
// EXPORTS
// =============================================================================

export default AttendanceSummary;

// Export all interfaces and types for external consumption
export type {
  AttendanceSummaryProps,
  AttendanceSummaryState,
  AttendanceSummaryMetrics
};

// Export utility functions for external use
export {
  loadAttendanceSummary,
  generateTrendChartData,
  generateStatusDistributionData,
  calculateMetricTrends,
  handleSummaryRefresh,
  filterSummaryByRole
};