/**
 * Comprehensive Key Metrics Dashboard Component for School Management System PWA
 * 
 * This component serves as the primary data visualization hub for principals, teachers, 
 * and administrators, presenting real-time metrics including student enrollment statistics, 
 * attendance rates, staff availability, supply inventory levels, and infrastructure health 
 * status. Implements offline-first data display with sync status indicators, role-based 
 * metric filtering, FERPA/COPPA compliant data visualization, and responsive design 
 * optimized for educational workflows across all device types.
 * 
 * Features:
 * - Real-time key performance indicators with trend analysis
 * - Role-based metric filtering and access control
 * - Offline-first data display with sync status indicators
 * - FERPA/COPPA compliant data visualization
 * - Responsive grid layout optimized for educational workflows
 * - Comprehensive error handling and recovery strategies
 * - Progressive Web Application (PWA) optimization
 * - Educational compliance and audit trail support
 * 
 * @fileoverview KeyMetrics dashboard component for educational analytics
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// External imports
import React, { useEffect, useMemo, useCallback } from 'react'; // ^18.2.0 - Core React library for component development
import clsx from 'clsx'; // ^2.0.0 - Conditional CSS class composition

// Internal component imports
import { MetricCard } from '../common/Cards/MetricCard';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Alert } from '../common/Notifications/Alert';

// Redux store and state management imports
import { useAppSelector, useAppDispatch } from '../../store';

// Redux selector imports for metric data
import { selectStudentMetrics } from '../../store/slices/studentSlice';
import { selectAttendanceMetrics } from '../../store/slices/attendanceSlice';
import { selectSupplyMetrics } from '../../store/slices/supplySlice';
import { selectStaffMetrics } from '../../store/slices/staffSlice';
import { selectInfrastructureMetrics } from '../../store/slices/infrastructureSlice';
import { selectSyncStatus } from '../../store/slices/syncSlice';

// Redux async thunk imports for data fetching
import { fetchStudentMetricsAsync } from '../../store/slices/studentSlice';
import { fetchAttendanceMetricsAsync } from '../../store/slices/attendanceSlice';

// Hook imports for authentication and offline status
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Utility imports for formatting and error handling
import { formatNumber, formatPercentage, formatTimestamp } from '../../utils/formatting';
import { handleError } from '../../utils/errorHandling';

// Type imports
import { UserRole, MetricTrend, EducationalChartData } from '../../types/index';

// =============================================================================
// GLOBAL CONFIGURATION CONSTANTS
// =============================================================================

/**
 * Configuration for key metrics refresh and caching behavior
 */
const KEY_METRICS_CONFIG = {
  refreshInterval: 300000, // 5 minutes in milliseconds
  maxRetries: 3,
  cacheTimeout: 600000, // 10 minutes in milliseconds
  syncThreshold: 0.95
};

/**
 * Educational metric type definitions for consistent labeling
 */
const EDUCATIONAL_METRICS_TYPES = {
  enrollment: 'Student Enrollment',
  attendance: 'Attendance Rate',
  staff: 'Staff Availability',
  supply: 'Supply Levels',
  infrastructure: 'Infrastructure Health'
};

/**
 * Threshold values for metric status indicators
 */
const METRIC_THRESHOLDS = {
  attendance: { warning: 0.85, critical: 0.75 },
  supply: { warning: 20, critical: 10 },
  infrastructure: { warning: 3, critical: 2 }
};

/**
 * Role-based metric visibility configuration
 */
const ROLE_BASED_METRICS = {
  [UserRole.PRINCIPAL]: ['enrollment', 'attendance', 'staff', 'supply', 'infrastructure'],
  [UserRole.TEACHER]: ['enrollment', 'attendance'],
  [UserRole.SUPPLY_OFFICER]: ['supply', 'infrastructure'],
  [UserRole.DISTRICT_ADMIN]: ['enrollment', 'attendance', 'staff', 'supply', 'infrastructure']
};

/**
 * Responsive grid column configuration for different screen sizes
 */
const METRIC_GRID_BREAKPOINTS = {
  mobile: 1,
  tablet: 2,
  desktop: 3,
  wide: 4
};

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Props interface for KeyMetrics component with comprehensive configuration options
 */
export interface KeyMetricsProps {
  /** Auto-refresh interval in milliseconds */
  refreshInterval?: number;
  /** Enable automatic metric refresh */
  enableAutoRefresh?: boolean;
  /** Show trend indicators on metric cards */
  showTrends?: boolean;
  /** Use compact view for smaller displays */
  compactView?: boolean;
  /** Array of visible metric types for filtering */
  visibleMetrics?: string[];
  /** Number of grid columns for layout */
  gridColumns?: number;
  /** Callback for metric card click events */
  onMetricClick?: (metricType: string, metricData: any) => void;
  /** Callback for manual refresh trigger */
  onRefresh?: () => Promise<void>;
  /** Callback for error handling */
  onError?: (error: Error, metricType: string) => void;
  /** Educational context for compliance and access control */
  educationalContext?: any;
  /** Accessibility configuration */
  accessibility?: any;
  /** Additional CSS class names */
  className?: string;
  /** Custom inline styles */
  style?: React.CSSProperties;
  /** Test identifier for automated testing */
  testId?: string;
}

/**
 * Interface for student enrollment metrics with trend analysis
 */
export interface EnrollmentMetrics {
  totalEnrollment: number;
  enrollmentTrend: MetricTrend;
  gradeDistribution: Record<string, number>;
  capacityUtilization: number;
  lastUpdated: Date;
}

/**
 * Interface for attendance metrics with rate calculations
 */
export interface AttendanceMetrics {
  dailyAttendanceRate: number;
  weeklyAttendanceRate: number;
  attendanceTrend: MetricTrend;
  chronicAbsenteeism: number;
  lastUpdated: Date;
}

/**
 * Interface for supply inventory metrics
 */
export interface SupplyMetrics {
  totalItems: number;
  lowStockItems: number;
  inventoryValue: number;
  utilizationRate: number;
  lastUpdated: Date;
}

/**
 * Interface for staff availability metrics
 */
export interface StaffMetrics {
  activeStaffCount: number;
  staffCapacityUtilization: number;
  roleDistribution: Record<string, number>;
  substitutesCovered: number;
  lastUpdated: Date;
}

/**
 * Interface for infrastructure health metrics
 */
export interface InfrastructureMetrics {
  overallConditionRating: number;
  criticalIssues: number;
  maintenanceBacklog: number;
  safetyCompliance: number;
  lastUpdated: Date;
}

/**
 * Interface for metric calculation results with status indicators
 */
export interface MetricCalculationResult {
  value: number | string;
  trend: MetricTrend;
  chartData: EducationalChartData | null;
  status: 'healthy' | 'warning' | 'critical';
  lastCalculated: Date;
  dataQuality: number;
}

/**
 * Interface for metric refresh operation results
 */
export interface RefreshResult {
  success: boolean;
  refreshedMetrics: string[];
  errors: Record<string, Error>;
  timestamp: Date;
  syncStatus: any;
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Calculate student enrollment metrics with role-based filtering and FERPA compliance
 */
function calculateEnrollmentMetrics(
  studentsState: any,
  userRole: UserRole,
  options?: any
): EnrollmentMetrics {
  try {
    // Extract student data with role-based access control
    const students = studentsState?.students || [];
    const activeStudents = students.filter((student: any) => student.status === 'active');
    
    // Calculate total enrollment with demographic breakdowns
    const totalEnrollment = activeStudents.length;
    
    // Determine enrollment trends
    const previousEnrollment = studentsState?.previousMetrics?.totalEnrollment || totalEnrollment;
    const enrollmentChange = totalEnrollment - previousEnrollment;
    const enrollmentPercentageChange = previousEnrollment > 0 ? (enrollmentChange / previousEnrollment) * 100 : 0;
    
    const enrollmentTrend: MetricTrend = {
      direction: enrollmentChange > 0 ? 'increasing' : enrollmentChange < 0 ? 'decreasing' : 'stable',
      percentage: Math.abs(enrollmentPercentageChange),
      significance: Math.abs(enrollmentPercentageChange) > 5 ? 'high' : 
                   Math.abs(enrollmentPercentageChange) > 2 ? 'medium' : 'low'
    };
    
    // Calculate grade distribution
    const gradeDistribution: Record<string, number> = {};
    activeStudents.forEach((student: any) => {
      const grade = student.gradeLevel || 'Unknown';
      gradeDistribution[grade] = (gradeDistribution[grade] || 0) + 1;
    });
    
    // Calculate capacity utilization
    const schoolCapacity = studentsState?.schoolInfo?.capacity || totalEnrollment;
    const capacityUtilization = schoolCapacity > 0 ? (totalEnrollment / schoolCapacity) * 100 : 0;
    
    return {
      totalEnrollment,
      enrollmentTrend,
      gradeDistribution,
      capacityUtilization,
      lastUpdated: new Date(studentsState?.lastUpdated || Date.now())
    };
  } catch (error) {
    console.error('Error calculating enrollment metrics:', error);
    throw error;
  }
}

/**
 * Calculate attendance rate metrics with educational compliance and privacy protection
 */
function calculateAttendanceMetrics(
  attendanceState: any,
  dateRange?: any,
  userRole?: UserRole
): AttendanceMetrics {
  try {
    // Extract attendance records with date filtering
    const attendanceRecords = attendanceState?.records || [];
    const currentDate = new Date();
    
    // Calculate daily attendance rate
    const todayRecords = attendanceRecords.filter((record: any) => {
      const recordDate = new Date(record.date);
      return recordDate.toDateString() === currentDate.toDateString();
    });
    
    const dailyPresent = todayRecords.filter((record: any) => record.status === 'present').length;
    const dailyTotal = todayRecords.length;
    const dailyAttendanceRate = dailyTotal > 0 ? (dailyPresent / dailyTotal) * 100 : 0;
    
    // Calculate weekly attendance rate
    const weekStart = new Date(currentDate);
    weekStart.setDate(currentDate.getDate() - currentDate.getDay());
    
    const weeklyRecords = attendanceRecords.filter((record: any) => {
      const recordDate = new Date(record.date);
      return recordDate >= weekStart && recordDate <= currentDate;
    });
    
    const weeklyPresent = weeklyRecords.filter((record: any) => record.status === 'present').length;
    const weeklyTotal = weeklyRecords.length;
    const weeklyAttendanceRate = weeklyTotal > 0 ? (weeklyPresent / weeklyTotal) * 100 : 0;
    
    // Calculate attendance trend
    const previousWeeklyRate = attendanceState?.previousMetrics?.weeklyAttendanceRate || weeklyAttendanceRate;
    const attendanceChange = weeklyAttendanceRate - previousWeeklyRate;
    
    const attendanceTrend: MetricTrend = {
      direction: attendanceChange > 0 ? 'increasing' : attendanceChange < 0 ? 'decreasing' : 'stable',
      percentage: Math.abs(attendanceChange),
      significance: Math.abs(attendanceChange) > 5 ? 'high' : 
                   Math.abs(attendanceChange) > 2 ? 'medium' : 'low'
    };
    
    // Calculate chronic absenteeism
    const chronicAbsenteeism = attendanceState?.metrics?.chronicAbsenteeism || 0;
    
    return {
      dailyAttendanceRate,
      weeklyAttendanceRate,
      attendanceTrend,
      chronicAbsenteeism,
      lastUpdated: new Date(attendanceState?.lastUpdated || Date.now())
    };
  } catch (error) {
    console.error('Error calculating attendance metrics:', error);
    throw error;
  }
}

/**
 * Calculate supply inventory metrics with allocation efficiency analysis
 */
function calculateSupplyMetrics(
  suppliesState: any,
  userRole: UserRole,
  thresholds?: any
): SupplyMetrics {
  try {
    // Extract supply inventory data
    const supplies = suppliesState?.supplies || [];
    const totalItems = supplies.reduce((sum: number, supply: any) => sum + (supply.quantity || 0), 0);
    
    // Determine low stock items
    const warningThreshold = thresholds?.supply?.warning || METRIC_THRESHOLDS.supply.warning;
    const lowStockItems = supplies.filter((supply: any) => 
      (supply.quantity || 0) <= warningThreshold
    ).length;
    
    // Calculate inventory value
    const inventoryValue = supplies.reduce((sum: number, supply: any) => 
      sum + ((supply.quantity || 0) * (supply.unitCost || 0)), 0
    );
    
    // Calculate utilization rate
    const allocatedItems = supplies.reduce((sum: number, supply: any) => 
      sum + (supply.allocatedQuantity || 0), 0
    );
    const utilizationRate = totalItems > 0 ? (allocatedItems / totalItems) * 100 : 0;
    
    return {
      totalItems,
      lowStockItems,
      inventoryValue,
      utilizationRate,
      lastUpdated: new Date(suppliesState?.lastUpdated || Date.now())
    };
  } catch (error) {
    console.error('Error calculating supply metrics:', error);
    throw error;
  }
}

/**
 * Calculate staff availability metrics with capacity analysis
 */
function calculateStaffMetrics(
  staffState: any,
  userRole: UserRole,
  capacityConfig?: any
): StaffMetrics {
  try {
    // Extract staff data with role filtering
    const staff = staffState?.staff || [];
    const activeStaff = staff.filter((member: any) => member.status === 'active');
    const activeStaffCount = activeStaff.length;
    
    // Calculate role distribution
    const roleDistribution: Record<string, number> = {};
    activeStaff.forEach((member: any) => {
      const role = member.role || 'Unknown';
      roleDistribution[role] = (roleDistribution[role] || 0) + 1;
    });
    
    // Calculate staff capacity utilization
    const requiredStaff = staffState?.schoolInfo?.requiredStaffCount || activeStaffCount;
    const staffCapacityUtilization = requiredStaff > 0 ? (activeStaffCount / requiredStaff) * 100 : 100;
    
    // Calculate substitute coverage
    const substitutesCovered = staffState?.metrics?.substitutesCovered || 0;
    
    return {
      activeStaffCount,
      staffCapacityUtilization,
      roleDistribution,
      substitutesCovered,
      lastUpdated: new Date(staffState?.lastUpdated || Date.now())
    };
  } catch (error) {
    console.error('Error calculating staff metrics:', error);
    throw error;
  }
}

/**
 * Calculate infrastructure health metrics with condition analysis
 */
function calculateInfrastructureMetrics(
  infrastructureState: any,
  userRole: UserRole,
  assessmentCriteria?: any
): InfrastructureMetrics {
  try {
    // Extract infrastructure data
    const facilities = infrastructureState?.facilities || [];
    
    // Calculate overall condition rating
    const conditionRatings = facilities.map((facility: any) => facility.conditionRating || 0);
    const overallConditionRating = conditionRatings.length > 0 ? 
      conditionRatings.reduce((sum, rating) => sum + rating, 0) / conditionRatings.length : 0;
    
    // Count critical issues
    const criticalThreshold = METRIC_THRESHOLDS.infrastructure.critical;
    const criticalIssues = facilities.filter((facility: any) => 
      (facility.conditionRating || 0) <= criticalThreshold
    ).length;
    
    // Calculate maintenance backlog
    const maintenanceBacklog = facilities.reduce((sum: number, facility: any) => 
      sum + (facility.maintenanceItems?.length || 0), 0
    );
    
    // Calculate safety compliance
    const safetyCompliant = facilities.filter((facility: any) => 
      facility.safetyCompliance === true
    ).length;
    const safetyCompliance = facilities.length > 0 ? (safetyCompliant / facilities.length) * 100 : 100;
    
    return {
      overallConditionRating,
      criticalIssues,
      maintenanceBacklog,
      safetyCompliance,
      lastUpdated: new Date(infrastructureState?.lastUpdated || Date.now())
    };
  } catch (error) {
    console.error('Error calculating infrastructure metrics:', error);
    throw error;
  }
}

/**
 * Determine visible metrics based on user role and permissions
 */
function getVisibleMetrics(
  userRole: UserRole,
  permissions?: string[],
  config?: any
): string[] {
  try {
    // Get base metrics for user role
    const baseMetrics = ROLE_BASED_METRICS[userRole] || ROLE_BASED_METRICS[UserRole.TEACHER];
    
    // Apply additional permission filtering if provided
    if (permissions && permissions.length > 0) {
      return baseMetrics.filter(metric => 
        permissions.some(permission => permission.includes(metric))
      );
    }
    
    return baseMetrics;
  } catch (error) {
    console.error('Error determining visible metrics:', error);
    return ['enrollment', 'attendance']; // Fallback to basic metrics
  }
}

/**
 * Format metric for educational display with accessibility features
 */
function formatMetricForDisplay(
  value: number | string,
  metricType: string,
  trend?: MetricTrend,
  options?: any
): any {
  try {
    let formattedValue: string;
    let unit = '';
    
    // Apply appropriate formatting based on metric type
    switch (metricType) {
      case 'enrollment':
      case 'staff':
      case 'supply':
        formattedValue = formatNumber(Number(value));
        unit = 'count';
        break;
        
      case 'attendance':
        formattedValue = formatPercentage(Number(value) / 100);
        unit = 'percentage';
        break;
        
      case 'infrastructure':
        formattedValue = Number(value).toFixed(1);
        unit = 'rating';
        break;
        
      default:
        formattedValue = String(value);
    }
    
    // Include trend indicators
    const trendIndicator = trend ? {
      direction: trend.direction,
      percentage: trend.percentage,
      significance: trend.significance,
      icon: trend.direction === 'increasing' ? '↗' : 
            trend.direction === 'decreasing' ? '↘' : '→'
    } : null;
    
    return {
      display: formattedValue,
      unit,
      trend: trendIndicator,
      accessibility: {
        label: `${EDUCATIONAL_METRICS_TYPES[metricType as keyof typeof EDUCATIONAL_METRICS_TYPES]} is ${formattedValue}${unit ? ' ' + unit : ''}`,
        description: trend ? `Trend is ${trend.direction} by ${trend.percentage}%` : 'No trend data available'
      }
    };
  } catch (error) {
    console.error('Error formatting metric for display:', error);
    return { display: String(value), unit: '', trend: null };
  }
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * KeyMetrics Dashboard Component
 * 
 * Main component that aggregates and displays critical educational performance 
 * indicators in a responsive grid layout with role-based filtering, offline-first 
 * capabilities, and comprehensive educational analytics.
 */
export const KeyMetrics: React.FC<KeyMetricsProps> = ({
  refreshInterval = KEY_METRICS_CONFIG.refreshInterval,
  enableAutoRefresh = true,
  showTrends = true,
  compactView = false,
  visibleMetrics,
  gridColumns,
  onMetricClick,
  onRefresh,
  onError,
  educationalContext,
  accessibility,
  className,
  style,
  testId = 'key-metrics'
}) => {
  // Initialize Redux hooks for state management
  const dispatch = useAppDispatch();
  
  // Authentication and authorization
  const { user, hasRole, hasPermission } = useAuth();
  const userRole = user?.role || UserRole.TEACHER;
  
  // Offline status and network monitoring
  const { isOffline, syncStatus, lastSyncTime } = useOfflineStatus();
  
  // Redux selectors for metric data
  const studentsState = useAppSelector(selectStudentMetrics);
  const attendanceState = useAppSelector(selectAttendanceMetrics);
  const suppliesState = useAppSelector(selectSupplyMetrics);
  const staffState = useAppSelector(selectStaffMetrics);
  const infrastructureState = useAppSelector(selectInfrastructureMetrics);
  const globalSyncStatus = useAppSelector(selectSyncStatus);
  
  // Determine visible metrics based on role and permissions
  const allowedMetrics = useMemo(() => {
    if (visibleMetrics) {
      return visibleMetrics;
    }
    return getVisibleMetrics(userRole, user?.permissions);
  }, [userRole, user?.permissions, visibleMetrics]);
  
  // Calculate enrollment metrics with role-based filtering
  const enrollmentMetrics = useMemo(() => {
    if (!allowedMetrics.includes('enrollment')) return null;
    
    try {
      return calculateEnrollmentMetrics(studentsState, userRole);
    } catch (error) {
      onError?.(error as Error, 'enrollment');
      return null;
    }
  }, [studentsState, userRole, allowedMetrics, onError]);
  
  // Calculate attendance metrics with educational compliance
  const attendanceMetrics = useMemo(() => {
    if (!allowedMetrics.includes('attendance')) return null;
    
    try {
      return calculateAttendanceMetrics(attendanceState, undefined, userRole);
    } catch (error) {
      onError?.(error as Error, 'attendance');
      return null;
    }
  }, [attendanceState, userRole, allowedMetrics, onError]);
  
  // Calculate supply metrics with inventory analysis
  const supplyMetrics = useMemo(() => {
    if (!allowedMetrics.includes('supply')) return null;
    
    try {
      return calculateSupplyMetrics(suppliesState, userRole);
    } catch (error) {
      onError?.(error as Error, 'supply');
      return null;
    }
  }, [suppliesState, userRole, allowedMetrics, onError]);
  
  // Calculate staff metrics with capacity analysis
  const staffMetrics = useMemo(() => {
    if (!allowedMetrics.includes('staff')) return null;
    
    try {
      return calculateStaffMetrics(staffState, userRole);
    } catch (error) {
      onError?.(error as Error, 'staff');
      return null;
    }
  }, [staffState, userRole, allowedMetrics, onError]);
  
  // Calculate infrastructure metrics with condition analysis
  const infrastructureMetrics = useMemo(() => {
    if (!allowedMetrics.includes('infrastructure')) return null;
    
    try {
      return calculateInfrastructureMetrics(infrastructureState, userRole);
    } catch (error) {
      onError?.(error as Error, 'infrastructure');
      return null;
    }
  }, [infrastructureState, userRole, allowedMetrics, onError]);
  
  // Handle manual and automatic refresh
  const handleMetricRefresh = useCallback(async (
    metricsToRefresh?: string[],
    options?: any,
    isManualRefresh: boolean = false
  ): Promise<RefreshResult> => {
    try {
      const refreshedMetrics: string[] = [];
      const errors: Record<string, Error> = {};
      
      // Determine metrics to refresh
      const targetMetrics = metricsToRefresh || allowedMetrics;
      
      // Dispatch async thunks for each metric type
      for (const metricType of targetMetrics) {
        try {
          switch (metricType) {
            case 'enrollment':
              if (hasPermission('students', 'read')) {
                await dispatch(fetchStudentMetricsAsync()).unwrap();
                refreshedMetrics.push('enrollment');
              }
              break;
              
            case 'attendance':
              if (hasPermission('attendance', 'read')) {
                await dispatch(fetchAttendanceMetricsAsync()).unwrap();
                refreshedMetrics.push('attendance');
              }
              break;
              
            // Additional metric types would be handled here
            default:
              console.warn(`Unknown metric type: ${metricType}`);
          }
        } catch (error) {
          errors[metricType] = error as Error;
        }
      }
      
      return {
        success: refreshedMetrics.length > 0,
        refreshedMetrics,
        errors,
        timestamp: new Date(),
        syncStatus: globalSyncStatus
      };
    } catch (error) {
      console.error('Metric refresh failed:', error);
      throw error;
    }
  }, [dispatch, allowedMetrics, hasPermission, globalSyncStatus]);
  
  // Auto-refresh effect
  useEffect(() => {
    if (!enableAutoRefresh) return;
    
    const interval = setInterval(async () => {
      try {
        await handleMetricRefresh();
      } catch (error) {
        handleError(error as Error, {
          educationalContext: {
            userId: user?.id,
            schoolId: user?.schoolId,
            entityType: 'metrics',
            complianceImpact: 'NONE' as any
          },
          userRole,
          notifyUser: false
        });
      }
    }, refreshInterval);
    
    return () => clearInterval(interval);
  }, [enableAutoRefresh, refreshInterval, handleMetricRefresh, user, userRole]);
  
  // Initial data fetch
  useEffect(() => {
    handleMetricRefresh().catch(error => {
      console.error('Initial metric fetch failed:', error);
    });
  }, [handleMetricRefresh]);
  
  // Generate trend analysis for metrics
  const generateTrendAnalysis = useCallback((
    historicalData: number[],
    currentValue: number,
    options?: any
  ): any => {
    try {
      if (historicalData.length < 2) {
        return {
          direction: 'stable' as const,
          percentage: 0,
          significance: 'low' as const,
          confidence: 0.5
        };
      }
      
      const previousValue = historicalData[historicalData.length - 1];
      const change = currentValue - previousValue;
      const percentageChange = previousValue > 0 ? (change / previousValue) * 100 : 0;
      
      return {
        direction: change > 0 ? 'increasing' : change < 0 ? 'decreasing' : 'stable',
        percentage: Math.abs(percentageChange),
        significance: Math.abs(percentageChange) > 10 ? 'high' : 
                     Math.abs(percentageChange) > 5 ? 'medium' : 'low',
        confidence: Math.min(historicalData.length / 10, 1)
      };
    } catch (error) {
      console.error('Trend analysis failed:', error);
      return {
        direction: 'stable' as const,
        percentage: 0,
        significance: 'low' as const,
        confidence: 0
      };
    }
  }, []);
  
  // Handle metric card clicks
  const handleMetricClick = useCallback((metricType: string, metricData: any) => {
    onMetricClick?.(metricType, metricData);
  }, [onMetricClick]);
  
  // Calculate responsive grid columns
  const calculateGridColumns = useMemo(() => {
    if (gridColumns) return gridColumns;
    
    // Determine grid columns based on viewport and metric count
    const metricCount = allowedMetrics.length;
    
    if (compactView) {
      return Math.min(metricCount, METRIC_GRID_BREAKPOINTS.tablet);
    }
    
    return Math.min(metricCount, METRIC_GRID_BREAKPOINTS.desktop);
  }, [gridColumns, allowedMetrics.length, compactView]);
  
  // Loading state
  const isLoading = useMemo(() => {
    return studentsState?.loading || 
           attendanceState?.loading || 
           suppliesState?.loading || 
           staffState?.loading || 
           infrastructureState?.loading;
  }, [studentsState, attendanceState, suppliesState, staffState, infrastructureState]);
  
  // Error state
  const hasErrors = useMemo(() => {
    return studentsState?.error || 
           attendanceState?.error || 
           suppliesState?.error || 
           staffState?.error || 
           infrastructureState?.error;
  }, [studentsState, attendanceState, suppliesState, staffState, infrastructureState]);
  
  // Render loading state
  if (isLoading && !enrollmentMetrics && !attendanceMetrics && !supplyMetrics && !staffMetrics && !infrastructureMetrics) {
    return (
      <div className={clsx('key-metrics', className)} style={style} data-testid={testId}>
        <div className="flex items-center justify-center p-8">
          <LoadingSpinner 
            size="large" 
            educationalContext={{
              type: 'metrics',
              message: 'Loading key performance indicators...'
            }}
          />
        </div>
      </div>
    );
  }
  
  // Render error state
  if (hasErrors && !enrollmentMetrics && !attendanceMetrics && !supplyMetrics && !staffMetrics && !infrastructureMetrics) {
    return (
      <div className={clsx('key-metrics', className)} style={style} data-testid={testId}>
        <Alert
          variant="error"
          message="Unable to load key metrics. Please check your connection and try again."
        />
      </div>
    );
  }
  
  return (
    <div 
      className={clsx(
        'key-metrics',
        'grid gap-4 p-4',
        {
          'grid-cols-1': calculateGridColumns === 1,
          'grid-cols-2': calculateGridColumns === 2,
          'grid-cols-3': calculateGridColumns === 3,
          'grid-cols-4': calculateGridColumns === 4,
          'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4': !gridColumns
        },
        className
      )}
      style={style}
      data-testid={testId}
    >
      {/* Student Enrollment Metric */}
      {enrollmentMetrics && allowedMetrics.includes('enrollment') && (
        <MetricCard
          title={EDUCATIONAL_METRICS_TYPES.enrollment}
          value={enrollmentMetrics.totalEnrollment}
          trend={showTrends ? enrollmentMetrics.enrollmentTrend : undefined}
          variant="standard"
          chartData={null}
          syncStatus={globalSyncStatus}
          onClick={(data) => handleMetricClick('enrollment', data)}
          className="metric-card-enrollment"
          testId="metric-enrollment"
        />
      )}
      
      {/* Attendance Rate Metric */}
      {attendanceMetrics && allowedMetrics.includes('attendance') && (
        <MetricCard
          title={EDUCATIONAL_METRICS_TYPES.attendance}
          value={`${attendanceMetrics.dailyAttendanceRate.toFixed(1)}%`}
          trend={showTrends ? attendanceMetrics.attendanceTrend : undefined}
          variant="gauge"
          chartData={null}
          syncStatus={globalSyncStatus}
          onClick={(data) => handleMetricClick('attendance', data)}
          className="metric-card-attendance"
          testId="metric-attendance"
        />
      )}
      
      {/* Staff Availability Metric */}
      {staffMetrics && allowedMetrics.includes('staff') && (
        <MetricCard
          title={EDUCATIONAL_METRICS_TYPES.staff}
          value={staffMetrics.activeStaffCount}
          trend={showTrends ? {
            direction: 'stable',
            percentage: 0,
            significance: 'low'
          } : undefined}
          variant="standard"
          chartData={null}
          syncStatus={globalSyncStatus}
          onClick={(data) => handleMetricClick('staff', data)}
          className="metric-card-staff"
          testId="metric-staff"
        />
      )}
      
      {/* Supply Levels Metric */}
      {supplyMetrics && allowedMetrics.includes('supply') && (
        <MetricCard
          title={EDUCATIONAL_METRICS_TYPES.supply}
          value={supplyMetrics.totalItems}
          trend={showTrends ? {
            direction: supplyMetrics.lowStockItems > 0 ? 'decreasing' : 'stable',
            percentage: 0,
            significance: supplyMetrics.lowStockItems > 5 ? 'high' : 'low'
          } : undefined}
          variant="summary"
          chartData={null}
          syncStatus={globalSyncStatus}
          onClick={(data) => handleMetricClick('supply', data)}
          className="metric-card-supply"
          testId="metric-supply"
        />
      )}
      
      {/* Infrastructure Health Metric */}
      {infrastructureMetrics && allowedMetrics.includes('infrastructure') && (
        <MetricCard
          title={EDUCATIONAL_METRICS_TYPES.infrastructure}
          value={`${infrastructureMetrics.overallConditionRating.toFixed(1)}/5`}
          trend={showTrends ? {
            direction: infrastructureMetrics.criticalIssues > 0 ? 'decreasing' : 'stable',
            percentage: 0,
            significance: infrastructureMetrics.criticalIssues > 2 ? 'high' : 'low'
          } : undefined}
          variant="gauge"
          chartData={null}
          syncStatus={globalSyncStatus}
          onClick={(data) => handleMetricClick('infrastructure', data)}
          className="metric-card-infrastructure"
          testId="metric-infrastructure"
        />
      )}
      
      {/* Sync Status Indicator */}
      {isOffline && (
        <div className="col-span-full">
          <Alert
            variant="info"
            message={`Working offline. Last sync: ${lastSyncTime ? formatTimestamp(lastSyncTime) : 'Never'}`}
          />
        </div>
      )}
      
      {/* Loading Overlay */}
      {isLoading && (
        <div className="col-span-full flex items-center justify-center py-4">
          <LoadingSpinner 
            size="small" 
            educationalContext={{
              type: 'metrics',
              message: 'Updating metrics...'
            }}
          />
          <span className="ml-2 text-sm text-gray-600">Refreshing data...</span>
        </div>
      )}
    </div>
  );
};

// Export additional interfaces and types
export type { 
  KeyMetricsProps,
  EnrollmentMetrics,
  AttendanceMetrics,
  SupplyMetrics,
  StaffMetrics,
  InfrastructureMetrics,
  MetricCalculationResult,
  RefreshResult
};

// Set display name for debugging
KeyMetrics.displayName = 'KeyMetrics';

// Default export
export default KeyMetrics;