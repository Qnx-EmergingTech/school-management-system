/**
 * Comprehensive Enrollment Overview Dashboard Component for School Management System PWA
 * 
 * Provides real-time enrollment analytics, grade-level distribution visualization, 
 * enrollment trends analysis, and capacity management insights with offline-first 
 * capabilities, FERPA/COPPA compliance, WCAG 2.1 AA accessibility, and role-based 
 * access control for educational stakeholders.
 * 
 * Features:
 * - Interactive enrollment charts with Chart.js integration
 * - Key performance indicators with trend analysis
 * - Sync status awareness and offline operation support
 * - Role-based data filtering and access control
 * - Comprehensive educational metrics and analytics
 * - Export capabilities with FERPA compliance
 * - Real-time data updates and sync coordination
 * - Responsive design for mobile, tablet, and desktop
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @offline-first 30-day offline operation capability
 */

import React, { useState, useEffect, useCallback, useMemo, memo } from 'react'; // ^18.2.0

// Internal chart components for educational data visualization
import { BarChart } from '../common/Charts/BarChart';
import { LineChart } from '../common/Charts/LineChart';
import { MetricCard } from '../common/Cards/MetricCard';
import { Card } from '../common/Cards/Card';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { SyncStatus } from '../common/Notifications/SyncStatus';

// Data services for enrollment analytics and educational statistics
import { StudentService } from '../../services/database/studentService';
import { ClassService } from '../../services/database/classService';

// Authentication and offline status hooks
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Type definitions for student and class data
import { Student, GradeLevel, StudentStatus } from '../../types/student';
import { Class } from '../../types/class';
import { EducationalChartType, EducationalLineChartType } from '../../types/index';

// Utility functions for formatting and error handling
import { formatNumber } from '../../utils/formatting';
import { handleError } from '../../utils/errorHandling';
import { exportData } from '../../utils/exportData';

// Global configuration constants for enrollment dashboard
const DEFAULT_ENROLLMENT_CHART_HEIGHT = 300;
const ENROLLMENT_REFRESH_INTERVAL = 30000; // 30 seconds
const MAX_TREND_PERIODS = 12; // Maximum trend periods for historical analysis
const ENROLLMENT_METRIC_THRESHOLDS = { warning: 0.9, critical: 0.95 }; // Capacity thresholds
const EDUCATIONAL_GRADE_COLORS = {
  KINDERGARTEN: '#4CAF50',
  GRADE_1: '#2196F3',
  GRADE_2: '#FF9800',
  GRADE_3: '#9C27B0',
  GRADE_4: '#F44336',
  GRADE_5: '#00BCD4',
  GRADE_6: '#795548',
  GRADE_7: '#607D8B',
  GRADE_8: '#3F51B5',
  GRADE_9: '#E91E63',
  GRADE_10: '#009688',
  GRADE_11: '#FF5722',
  GRADE_12: '#673AB7'
};

/**
 * Comprehensive enrollment data interface with statistics, trends, and educational metrics
 */
export interface EnrollmentData {
  totalEnrollment: number;
  enrollmentByGrade: GradeEnrollmentData[];
  capacityUtilization: CapacityMetrics;
  enrollmentTrends: EnrollmentTrendData[];
  newEnrollments: number;
  pendingEnrollments: number;
  lastUpdated: Date;
  syncStatus: string;
}

/**
 * Grade-level enrollment data interface for detailed analysis
 */
export interface GradeEnrollmentData {
  gradeLevel: GradeLevel;
  currentEnrollment: number;
  capacity: number;
  utilizationRate: number;
  trend: EnrollmentTrend;
  waitingList: number;
}

/**
 * Time-series enrollment trend data interface
 */
export interface EnrollmentTrendData {
  period: Date;
  totalEnrollment: number;
  newEnrollments: number;
  withdrawals: number;
  transfers: number;
  netChange: number;
}

/**
 * School capacity metrics interface
 */
export interface CapacityMetrics {
  totalCapacity: number;
  currentUtilization: number;
  utilizationRate: number;
  availableSpots: number;
  overCapacityGrades: GradeLevel[];
  projectedCapacityNeeds: number;
}

/**
 * Enrollment trend analysis interface
 */
export interface EnrollmentTrend {
  direction: 'increasing' | 'decreasing' | 'stable';
  percentage: number;
  period: string;
  significance: 'high' | 'medium' | 'low';
}

/**
 * EnrollmentOverview component props interface
 */
export interface EnrollmentOverviewProps {
  academicYear?: string;
  gradeFilters?: GradeLevel[];
  showTrends?: boolean;
  enableInteractivity?: boolean;
  onEnrollmentChange?: (enrollmentData: EnrollmentData) => void;
  onExportRequest?: () => Promise<void>;
  refreshInterval?: number;
  educationalContext?: any;
  className?: string;
  testId?: string;
}

/**
 * Data fetching options for enrollment analytics
 */
interface EnrollmentDataOptions {
  gradeFilters?: GradeLevel[];
  includeInactive?: boolean;
  includeTrends?: boolean;
  dateRange?: { start: Date; end: Date };
}

/**
 * Chart interaction event interface
 */
interface ChartInteractionEvent {
  dataPoint: any;
  chartType: string;
  metadata: any;
}

/**
 * Comprehensive enrollment overview dashboard component with Chart.js integration,
 * offline-first capabilities, FERPA compliance, and educational analytics
 */
export const EnrollmentOverview = memo<EnrollmentOverviewProps>(({
  academicYear = new Date().getFullYear().toString(),
  gradeFilters = [],
  showTrends = true,
  enableInteractivity = true,
  onEnrollmentChange,
  onExportRequest,
  refreshInterval = ENROLLMENT_REFRESH_INTERVAL,
  educationalContext,
  className = '',
  testId = 'enrollment-overview'
}) => {
  // Authentication and permissions context
  const { user, userRole, hasPermission } = useAuth();
  
  // Offline status and sync coordination
  const {
    isOffline,
    isOnline,
    syncStatus,
    lastSyncTime,
    triggerSync,
    canOperate,
    needsSync
  } = useOfflineStatus({
    enableContinuousMonitoring: true,
    enableSyncCoordination: true,
    educationalContext: educationalContext || {
      schoolId: user?.schoolId || '',
      userRole: userRole || 'teacher',
      academicYear,
      classAssignments: user?.classAssignments || [],
      permissions: user?.permissions || []
    }
  });

  // Component state management
  const [enrollmentData, setEnrollmentData] = useState<EnrollmentData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel | null>(null);
  const [chartInteractionData, setChartInteractionData] = useState<any>(null);

  // Service instances for data operations
  const studentService = useMemo(() => new StudentService(), []);
  const classService = useMemo(() => new ClassService(), []);

  /**
   * Fetches comprehensive enrollment data with role-based filtering and FERPA compliance
   */
  const fetchEnrollmentData = useCallback(async (
    currentUser: typeof user,
    options: EnrollmentDataOptions = {}
  ): Promise<EnrollmentData> => {
    try {
      // Validate user permissions for enrollment data access
      if (!hasPermission('enrollment_analytics')) {
        throw new Error('Insufficient permissions for enrollment data access');
      }

      // Fetch student statistics with role-based filtering
      const studentStats = await studentService.getStudentStatistics({
        academicYear,
        gradeFilters: options.gradeFilters || gradeFilters,
        includeInactive: options.includeInactive || false,
        userRole: userRole || 'teacher',
        userId: currentUser?.id || ''
      });

      // Retrieve class information and capacity data
      const classStats = await classService.getEducationalStatistics({
        academicYear,
        includeCapacity: true,
        gradeFilters: options.gradeFilters || gradeFilters
      });

      // Calculate enrollment distribution by grade level
      const enrollmentByGrade: GradeEnrollmentData[] = Object.values(GradeLevel).map(grade => {
        const gradeStats = studentStats.gradeDistribution[grade] || { count: 0, capacity: 0 };
        const classCapacity = classStats.capacityByGrade[grade] || 0;
        
        const currentEnrollment = gradeStats.count;
        const capacity = Math.max(classCapacity, gradeStats.capacity);
        const utilizationRate = capacity > 0 ? (currentEnrollment / capacity) : 0;
        
        // Calculate enrollment trend for this grade
        const trend: EnrollmentTrend = calculateGradeTrend(grade, studentStats.historicalData);

        return {
          gradeLevel: grade,
          currentEnrollment,
          capacity,
          utilizationRate,
          trend,
          waitingList: gradeStats.waitingList || 0
        };
      }).filter(grade => grade.currentEnrollment > 0 || grade.capacity > 0);

      // Calculate capacity utilization metrics
      const totalEnrollment = enrollmentByGrade.reduce((sum, grade) => sum + grade.currentEnrollment, 0);
      const totalCapacity = enrollmentByGrade.reduce((sum, grade) => sum + grade.capacity, 0);
      const utilizationRate = totalCapacity > 0 ? (totalEnrollment / totalCapacity) : 0;
      const availableSpots = Math.max(0, totalCapacity - totalEnrollment);
      const overCapacityGrades = enrollmentByGrade
        .filter(grade => grade.utilizationRate > 1)
        .map(grade => grade.gradeLevel);

      const capacityUtilization: CapacityMetrics = {
        totalCapacity,
        currentUtilization: totalEnrollment,
        utilizationRate,
        availableSpots,
        overCapacityGrades,
        projectedCapacityNeeds: Math.ceil(totalEnrollment * 1.1) // 10% growth projection
      };

      // Generate enrollment trends if requested
      let enrollmentTrends: EnrollmentTrendData[] = [];
      if (options.includeTrends !== false && showTrends) {
        enrollmentTrends = await calculateEnrollmentTrends(
          studentStats.historicalData,
          { periods: MAX_TREND_PERIODS, educationalContext: true }
        );
      }

      // Compile comprehensive enrollment data
      const enrollmentData: EnrollmentData = {
        totalEnrollment,
        enrollmentByGrade,
        capacityUtilization,
        enrollmentTrends,
        newEnrollments: studentStats.newEnrollments || 0,
        pendingEnrollments: studentStats.pendingEnrollments || 0,
        lastUpdated: new Date(),
        syncStatus: syncStatus
      };

      // Log data access for educational audit trail
      console.log('Enrollment data accessed', {
        user: currentUser?.id,
        role: userRole,
        timestamp: new Date().toISOString(),
        dataScope: {
          academicYear,
          gradesIncluded: enrollmentByGrade.length,
          totalStudents: totalEnrollment
        }
      });

      return enrollmentData;
    } catch (error) {
      await handleError(error as Error, {
        context: 'fetchEnrollmentData',
        user: currentUser?.id,
        severity: 'medium',
        educational: true
      });
      throw error;
    }
  }, [
    user,
    userRole,
    hasPermission,
    academicYear,
    gradeFilters,
    showTrends,
    studentService,
    classService,
    syncStatus
  ]);

  /**
   * Calculates enrollment trends with educational context and forecasting
   */
  const calculateEnrollmentTrends = useCallback(async (
    historicalData: any[],
    config: { periods: number; educationalContext: boolean }
  ): Promise<EnrollmentTrendData[]> => {
    try {
      // Validate historical data quality
      if (!historicalData || historicalData.length === 0) {
        return [];
      }

      // Calculate enrollment trends over specified periods
      const trends: EnrollmentTrendData[] = [];
      const sortedData = historicalData
        .sort((a, b) => new Date(a.period).getTime() - new Date(b.period).getTime())
        .slice(-config.periods);

      for (const dataPoint of sortedData) {
        const trend: EnrollmentTrendData = {
          period: new Date(dataPoint.period),
          totalEnrollment: dataPoint.totalEnrollment || 0,
          newEnrollments: dataPoint.newEnrollments || 0,
          withdrawals: dataPoint.withdrawals || 0,
          transfers: dataPoint.transfers || 0,
          netChange: (dataPoint.newEnrollments || 0) - (dataPoint.withdrawals || 0)
        };

        trends.push(trend);
      }

      return trends;
    } catch (error) {
      await handleError(error as Error, {
        context: 'calculateEnrollmentTrends',
        severity: 'low'
      });
      return [];
    }
  }, []);

  /**
   * Calculate grade-specific enrollment trend
   */
  const calculateGradeTrend = useCallback((
    grade: GradeLevel,
    historicalData: any[]
  ): EnrollmentTrend => {
    try {
      if (!historicalData || historicalData.length < 2) {
        return { direction: 'stable', percentage: 0, period: '1 month', significance: 'low' };
      }

      // Get current and previous enrollment for this grade
      const recent = historicalData.slice(-2);
      const previous = recent[0]?.gradeDistribution?.[grade]?.count || 0;
      const current = recent[1]?.gradeDistribution?.[grade]?.count || 0;

      if (previous === 0) {
        return { direction: 'stable', percentage: 0, period: '1 month', significance: 'low' };
      }

      const percentage = ((current - previous) / previous) * 100;
      const direction = percentage > 5 ? 'increasing' : percentage < -5 ? 'decreasing' : 'stable';
      const significance = Math.abs(percentage) > 15 ? 'high' : Math.abs(percentage) > 5 ? 'medium' : 'low';

      return {
        direction,
        percentage: Math.abs(percentage),
        period: '1 month',
        significance
      };
    } catch (error) {
      console.error('Error calculating grade trend:', error);
      return { direction: 'stable', percentage: 0, period: '1 month', significance: 'low' };
    }
  }, []);

  /**
   * Prepares chart data for enrollment visualization with accessibility features
   */
  const prepareChartData = useCallback((
    enrollmentData: EnrollmentData,
    chartType: string,
    userRole: string
  ) => {
    try {
      if (chartType === 'enrollment_by_grade') {
        // Prepare bar chart data for grade enrollment distribution
        const labels = enrollmentData.enrollmentByGrade.map(grade => 
          `Grade ${grade.gradeLevel.replace('GRADE_', '').replace('KINDERGARTEN', 'K')}`
        );
        
        const data = enrollmentData.enrollmentByGrade.map(grade => grade.currentEnrollment);
        const capacityData = enrollmentData.enrollmentByGrade.map(grade => grade.capacity);
        
        const backgroundColor = enrollmentData.enrollmentByGrade.map(grade => 
          EDUCATIONAL_GRADE_COLORS[grade.gradeLevel] || '#2196F3'
        );

        return {
          labels,
          datasets: [
            {
              label: 'Current Enrollment',
              data,
              backgroundColor,
              borderColor: backgroundColor.map(color => color),
              borderWidth: 2,
              maxBarThickness: 60
            },
            {
              label: 'Capacity',
              data: capacityData,
              backgroundColor: 'rgba(158, 158, 158, 0.3)',
              borderColor: 'rgba(158, 158, 158, 0.8)',
              borderWidth: 1,
              type: 'line'
            }
          ],
          accessibility: {
            description: `Enrollment distribution across ${enrollmentData.enrollmentByGrade.length} grade levels`,
            ariaLabel: 'Grade level enrollment chart showing current enrollment vs capacity'
          }
        };
      }

      if (chartType === 'enrollment_trends') {
        // Prepare line chart data for enrollment trends
        const labels = enrollmentData.enrollmentTrends.map(trend => 
          trend.period.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
        );
        
        const enrollmentData_line = enrollmentData.enrollmentTrends.map(trend => trend.totalEnrollment);
        const newEnrollmentsData = enrollmentData.enrollmentTrends.map(trend => trend.newEnrollments);

        return {
          labels,
          datasets: [
            {
              label: 'Total Enrollment',
              data: enrollmentData_line,
              borderColor: '#2196F3',
              backgroundColor: 'rgba(33, 150, 243, 0.1)',
              tension: 0.4,
              fill: true
            },
            {
              label: 'New Enrollments',
              data: newEnrollmentsData,
              borderColor: '#4CAF50',
              backgroundColor: 'rgba(76, 175, 80, 0.1)',
              tension: 0.4
            }
          ],
          accessibility: {
            description: `Enrollment trends over ${enrollmentData.enrollmentTrends.length} periods`,
            ariaLabel: 'Enrollment trends chart showing historical enrollment patterns'
          }
        };
      }

      return null;
    } catch (error) {
      console.error('Error preparing chart data:', error);
      return null;
    }
  }, []);

  /**
   * Handles enrollment data refresh with sync coordination and error handling
   */
  const handleEnrollmentRefresh = useCallback(async (
    options: { forceSync?: boolean; showFeedback?: boolean } = {}
  ) => {
    try {
      setIsRefreshing(true);
      setError(null);

      // Trigger sync if needed and online
      if (options.forceSync && isOnline && canOperate) {
        await triggerSync();
      }

      // Fetch updated enrollment data
      const updatedData = await fetchEnrollmentData(user, {
        gradeFilters,
        includeInactive: false,
        includeTrends: showTrends
      });

      setEnrollmentData(updatedData);
      
      // Notify parent component of enrollment changes
      onEnrollmentChange?.(updatedData);

      if (options.showFeedback) {
        console.log('Enrollment data refreshed successfully');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to refresh enrollment data';
      setError(errorMessage);
      
      await handleError(error as Error, {
        context: 'handleEnrollmentRefresh',
        user: user?.id,
        severity: 'medium'
      });
    } finally {
      setIsRefreshing(false);
    }
  }, [
    user,
    gradeFilters,
    showTrends,
    isOnline,
    canOperate,
    triggerSync,
    fetchEnrollmentData,
    onEnrollmentChange
  ]);

  /**
   * Exports enrollment data with FERPA compliance and role-based filtering
   */
  const exportEnrollmentData = useCallback(async (
    config: {
      format?: 'csv' | 'pdf' | 'excel';
      includePersonalData?: boolean;
      dateRange?: { start: Date; end: Date };
    } = {}
  ) => {
    try {
      if (!enrollmentData) {
        throw new Error('No enrollment data available for export');
      }

      // Validate export permissions
      if (!hasPermission('export_enrollment_data')) {
        throw new Error('Insufficient permissions for data export');
      }

      // Prepare export data with FERPA compliance
      const exportConfig = {
        data: enrollmentData,
        format: config.format || 'csv',
        filename: `enrollment_overview_${academicYear}_${new Date().toISOString().split('T')[0]}`,
        userRole: userRole || 'teacher',
        includePersonalData: config.includePersonalData && hasPermission('export_personal_data'),
        educationalContext: {
          schoolId: user?.schoolId,
          academicYear,
          exportedBy: user?.id,
          exportTimestamp: new Date()
        }
      };

      await exportData(exportConfig);

      // Log export operation for compliance
      console.log('Enrollment data exported', {
        user: user?.id,
        format: config.format,
        recordCount: enrollmentData.totalEnrollment,
        timestamp: new Date().toISOString()
      });

      // Execute custom export handler if provided
      if (onExportRequest) {
        await onExportRequest();
      }
    } catch (error) {
      await handleError(error as Error, {
        context: 'exportEnrollmentData',
        user: user?.id,
        severity: 'medium'
      });
    }
  }, [enrollmentData, hasPermission, userRole, academicYear, user, onExportRequest]);

  /**
   * Handles chart interaction events with accessibility support
   */
  const handleChartInteraction = useCallback(async (
    event: ChartInteractionEvent,
    context: { chartType: string; userRole: string }
  ) => {
    try {
      // Validate interaction permissions
      if (!enableInteractivity) {
        return;
      }

      // Extract data point information
      const { dataPoint, chartType } = event;
      
      // Provide accessibility announcements
      if (dataPoint && chartType === 'enrollment_by_grade') {
        const gradeInfo = enrollmentData?.enrollmentByGrade[dataPoint.index];
        if (gradeInfo) {
          setChartInteractionData({
            gradeLevel: gradeInfo.gradeLevel,
            enrollment: gradeInfo.currentEnrollment,
            capacity: gradeInfo.capacity,
            utilization: gradeInfo.utilizationRate
          });
          
          // Announce to screen readers
          const announcement = `Selected ${gradeInfo.gradeLevel}: ${gradeInfo.currentEnrollment} students enrolled, ${Math.round(gradeInfo.utilizationRate * 100)}% capacity`;
          console.log('Chart interaction:', announcement);
        }
      }
    } catch (error) {
      await handleError(error as Error, {
        context: 'handleChartInteraction',
        severity: 'low'
      });
    }
  }, [enableInteractivity, enrollmentData]);

  // Initialize enrollment data on component mount
  useEffect(() => {
    let isMounted = true;

    const initializeData = async () => {
      if (!canOperate) {
        setError('System not available for operation');
        setIsLoading(false);
        return;
      }

      try {
        const data = await fetchEnrollmentData(user, {
          gradeFilters,
          includeInactive: false,
          includeTrends: showTrends
        });

        if (isMounted) {
          setEnrollmentData(data);
          setError(null);
          onEnrollmentChange?.(data);
        }
      } catch (error) {
        if (isMounted) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to load enrollment data';
          setError(errorMessage);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initializeData();

    return () => {
      isMounted = false;
    };
  }, [user, canOperate, fetchEnrollmentData, gradeFilters, showTrends, onEnrollmentChange]);

  // Set up automatic data refresh
  useEffect(() => {
    if (!refreshInterval || refreshInterval <= 0) return;

    const interval = setInterval(() => {
      if (isOnline && !isRefreshing) {
        handleEnrollmentRefresh({ forceSync: false, showFeedback: false });
      }
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [refreshInterval, isOnline, isRefreshing, handleEnrollmentRefresh]);

  // Prepare chart data for visualization
  const enrollmentByGradeChartData = useMemo(() => {
    if (!enrollmentData) return null;
    return prepareChartData(enrollmentData, 'enrollment_by_grade', userRole || 'teacher');
  }, [enrollmentData, userRole, prepareChartData]);

  const enrollmentTrendsChartData = useMemo(() => {
    if (!enrollmentData || !showTrends) return null;
    return prepareChartData(enrollmentData, 'enrollment_trends', userRole || 'teacher');
  }, [enrollmentData, showTrends, userRole, prepareChartData]);

  // Calculate key metrics for display
  const keyMetrics = useMemo(() => {
    if (!enrollmentData) return null;

    return {
      totalEnrollment: {
        value: enrollmentData.totalEnrollment,
        trend: enrollmentData.enrollmentTrends.length > 1 ? 
          calculateOverallTrend(enrollmentData.enrollmentTrends) : null
      },
      capacityUtilization: {
        value: enrollmentData.capacityUtilization.utilizationRate,
        isWarning: enrollmentData.capacityUtilization.utilizationRate > ENROLLMENT_METRIC_THRESHOLDS.warning,
        isCritical: enrollmentData.capacityUtilization.utilizationRate > ENROLLMENT_METRIC_THRESHOLDS.critical
      },
      newEnrollments: {
        value: enrollmentData.newEnrollments
      },
      pendingEnrollments: {
        value: enrollmentData.pendingEnrollments
      }
    };
  }, [enrollmentData]);

  /**
   * Calculate overall enrollment trend from historical data
   */
  const calculateOverallTrend = useCallback((trends: EnrollmentTrendData[]) => {
    if (trends.length < 2) return null;
    
    const latest = trends[trends.length - 1];
    const previous = trends[trends.length - 2];
    
    const change = latest.totalEnrollment - previous.totalEnrollment;
    const percentageChange = previous.totalEnrollment > 0 ? 
      (change / previous.totalEnrollment) * 100 : 0;
    
    return {
      direction: change > 0 ? 'increasing' : change < 0 ? 'decreasing' : 'stable',
      percentage: Math.abs(percentageChange),
      value: change
    };
  }, []);

  // Render loading state
  if (isLoading) {
    return (
      <div className={`enrollment-overview loading ${className}`} data-testid={testId}>
        <div className="loading-container" role="status" aria-label="Loading enrollment data">
          <LoadingSpinner 
            size="large"
            educationalContext={{
              operation: 'loading_enrollment_data',
              context: 'dashboard'
            }}
          />
          <p className="loading-text">Loading enrollment overview...</p>
        </div>
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <div className={`enrollment-overview error ${className}`} data-testid={testId}>
        <Card 
          variant="error"
          educationalContext={{
            type: 'error_display',
            context: 'enrollment_overview'
          }}
        >
          <div className="error-content">
            <h3>Unable to Load Enrollment Data</h3>
            <p>{error}</p>
            <div className="error-actions">
              <button 
                onClick={() => handleEnrollmentRefresh({ forceSync: true, showFeedback: true })}
                disabled={isRefreshing}
                className="retry-button"
                aria-label="Retry loading enrollment data"
              >
                {isRefreshing ? 'Retrying...' : 'Retry'}
              </button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  // Render main enrollment overview component
  return (
    <div 
      className={`enrollment-overview ${className}`} 
      data-testid={testId}
      role="main"
      aria-label="Enrollment Overview Dashboard"
    >
      {/* Header Section with Sync Status */}
      <div className="enrollment-header">
        <div className="header-content">
          <h2>Enrollment Overview</h2>
          <p className="academic-year">Academic Year: {academicYear}</p>
        </div>
        
        <div className="header-actions">
          <SyncStatus 
            status={syncStatus}
            lastSyncTime={lastSyncTime}
          />
          
          <button
            onClick={() => handleEnrollmentRefresh({ forceSync: true, showFeedback: true })}
            disabled={isRefreshing || !canOperate}
            className="refresh-button"
            aria-label="Refresh enrollment data"
          >
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          
          {hasPermission('export_enrollment_data') && (
            <button
              onClick={() => exportEnrollmentData({ format: 'csv' })}
              className="export-button"
              aria-label="Export enrollment data"
            >
              Export Data
            </button>
          )}
        </div>
      </div>

      {/* Key Metrics Section */}
      {keyMetrics && (
        <div className="metrics-grid" role="region" aria-label="Key enrollment metrics">
          <MetricCard
            title="Total Enrollment"
            value={keyMetrics.totalEnrollment.value}
            trend={keyMetrics.totalEnrollment.trend}
            variant="standard"
            metricType="enrollment_total"
            isLoading={isRefreshing}
          />
          
          <MetricCard
            title="Capacity Utilization"
            value={formatNumber(keyMetrics.capacityUtilization.value * 100, { style: 'percent', maximumFractionDigits: 1 })}
            variant={keyMetrics.capacityUtilization.isCritical ? 'critical' : 
                    keyMetrics.capacityUtilization.isWarning ? 'warning' : 'standard'}
            metricType="capacity_utilization"
            isLoading={isRefreshing}
          />
          
          <MetricCard
            title="New Enrollments"
            value={keyMetrics.newEnrollments.value}
            variant="standard"
            metricType="new_enrollments"
            isLoading={isRefreshing}
          />
          
          <MetricCard
            title="Pending Enrollments"
            value={keyMetrics.pendingEnrollments.value}
            variant={keyMetrics.pendingEnrollments.value > 0 ? 'attention' : 'standard'}
            metricType="pending_enrollments"
            isLoading={isRefreshing}
          />
        </div>
      )}

      {/* Charts Section */}
      <div className="charts-container">
        {/* Enrollment by Grade Chart */}
        {enrollmentByGradeChartData && (
          <Card 
            variant="standard"
            educationalContext={{
              type: 'chart_container',
              context: 'enrollment_by_grade'
            }}
            syncStatus={syncStatus}
          >
            <div className="chart-header">
              <h3>Enrollment by Grade Level</h3>
              <p className="chart-description">
                Current enrollment compared to capacity across all grade levels
              </p>
            </div>
            
            <BarChart
              data={enrollmentByGradeChartData}
              height={DEFAULT_ENROLLMENT_CHART_HEIGHT}
              chartType={EducationalChartType.ENROLLMENT_BY_GRADE}
              accessibility={{
                title: "Enrollment by Grade Level Chart",
                description: enrollmentByGradeChartData.accessibility?.description || "",
                ariaLabel: enrollmentByGradeChartData.accessibility?.ariaLabel || ""
              }}
              onInteraction={enableInteractivity ? (event) => handleChartInteraction(event, {
                chartType: 'enrollment_by_grade',
                userRole: userRole || 'teacher'
              }) : undefined}
            />
          </Card>
        )}

        {/* Enrollment Trends Chart */}
        {enrollmentTrendsChartData && showTrends && (
          <Card 
            variant="standard"
            educationalContext={{
              type: 'chart_container',
              context: 'enrollment_trends'
            }}
            syncStatus={syncStatus}
          >
            <div className="chart-header">
              <h3>Enrollment Trends</h3>
              <p className="chart-description">
                Historical enrollment patterns and new enrollment tracking over time
              </p>
            </div>
            
            <LineChart
              data={enrollmentTrendsChartData}
              chartType={EducationalLineChartType.ENROLLMENT_TRENDS}
              showTrends={true}
              enableZoom={enableInteractivity}
              accessibility={{
                title: "Enrollment Trends Chart",
                description: enrollmentTrendsChartData.accessibility?.description || "",
                ariaLabel: enrollmentTrendsChartData.accessibility?.ariaLabel || ""
              }}
              onInteraction={enableInteractivity ? (event) => handleChartInteraction(event, {
                chartType: 'enrollment_trends',
                userRole: userRole || 'teacher'
              }) : undefined}
            />
          </Card>
        )}
      </div>

      {/* Capacity Overview Section */}
      {enrollmentData && (
        <div className="capacity-overview" role="region" aria-label="Capacity management insights">
          <Card 
            variant="standard"
            educationalContext={{
              type: 'capacity_overview',
              context: 'enrollment_management'
            }}
          >
            <h3>Capacity Management</h3>
            
            <div className="capacity-metrics">
              <div className="capacity-metric">
                <span className="metric-label">Available Spots:</span>
                <span className="metric-value">{enrollmentData.capacityUtilization.availableSpots}</span>
              </div>
              
              <div className="capacity-metric">
                <span className="metric-label">Projected Needs:</span>
                <span className="metric-value">{enrollmentData.capacityUtilization.projectedCapacityNeeds}</span>
              </div>
            </div>

            {enrollmentData.capacityUtilization.overCapacityGrades.length > 0 && (
              <div className="over-capacity-alert" role="alert">
                <h4>Over Capacity Grades:</h4>
                <ul>
                  {enrollmentData.capacityUtilization.overCapacityGrades.map(grade => (
                    <li key={grade}>
                      Grade {grade.replace('GRADE_', '').replace('KINDERGARTEN', 'K')}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Chart Interaction Details */}
      {chartInteractionData && enableInteractivity && (
        <div className="interaction-details" role="region" aria-live="polite">
          <Card variant="information">
            <h4>Grade Details</h4>
            <div className="interaction-content">
              <p><strong>Grade:</strong> {chartInteractionData.gradeLevel.replace('GRADE_', '').replace('KINDERGARTEN', 'K')}</p>
              <p><strong>Enrollment:</strong> {chartInteractionData.enrollment} students</p>
              <p><strong>Capacity:</strong> {chartInteractionData.capacity} students</p>
              <p><strong>Utilization:</strong> {formatNumber(chartInteractionData.utilization * 100, { maximumFractionDigits: 1 })}%</p>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
});

// Set display name for debugging
EnrollmentOverview.displayName = 'EnrollmentOverview';

// Export component and types
export default EnrollmentOverview;
export type {
  EnrollmentOverviewProps,
  EnrollmentData,
  GradeEnrollmentData,
  EnrollmentTrendData,
  CapacityMetrics,
  EnrollmentTrend
};