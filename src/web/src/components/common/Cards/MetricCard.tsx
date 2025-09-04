import React, { memo, forwardRef, useMemo, useState, useCallback, useEffect } from 'react'; // ^18.2.0
import clsx from 'clsx'; // ^2.0.0

// Internal component imports
import { Card } from './Card';
import { LineChart } from '../Charts/LineChart';
import { BarChart } from '../Charts/BarChart';
import { DoughnutChart } from '../Charts/DoughnutChart';
import { LoadingSpinner } from '../Loading/LoadingSpinner';

// Hook imports for state management and offline capabilities
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';
import { useAuth } from '../../../hooks/useAuth';

// Utility function imports
import { formatNumber } from '../../../utils/formatting';
import { formatDuration } from '../../../utils/dateTime';
import { handleError } from '../../../utils/errorHandling';

// Type imports from the comprehensive type system
import type {
  EducationalChartData,
  SyncStatus,
  UserRole,
  EducationalContext,
  AccessibilityConfig,
  EducationalErrorContext,
  ComplianceImpact
} from '../../../types/index';

// =============================================================================
// CONSTANTS FOR EDUCATIONAL METRIC SYSTEM
// =============================================================================

/**
 * Educational metric card display variants for different visualization needs
 */
const METRIC_CARD_VARIANTS = {
  standard: 'basic metric display',
  comparison: 'with trend comparison',
  gauge: 'progress gauge display',
  chart: 'with embedded chart',
  summary: 'aggregated metrics'
} as const;

/**
 * School management metric categories for educational context
 */
const EDUCATIONAL_METRIC_TYPES = {
  enrollment: 'student enrollment metrics',
  attendance: 'attendance rate metrics',
  performance: 'academic performance metrics',
  supply: 'supply utilization metrics',
  infrastructure: 'facility condition metrics',
  staff: 'staff performance metrics'
} as const;

/**
 * Metric trend visualization indicators for educational analytics
 */
const METRIC_TREND_INDICATORS = {
  increasing: 'positive trend indicator',
  decreasing: 'negative trend indicator',
  stable: 'stable trend indicator',
  volatile: 'high variance indicator'
} as const;

/**
 * WCAG 2.1 AA compliance configuration for metric display
 */
const ACCESSIBILITY_METRIC_CONFIG = {
  announceChanges: true,
  keyboardNavigation: true,
  screenReaderOptimized: true,
  highContrastSupport: true
} as const;

/**
 * PWA performance optimizations for metric cards
 */
const PWA_METRIC_OPTIMIZATIONS = {
  dataCompression: true,
  offlineCaching: true,
  syncIndicators: true,
  performanceThrottling: true
} as const;

// =============================================================================
// TYPE DEFINITIONS FOR METRIC CARD SYSTEM
// =============================================================================

/**
 * Educational metric type enumeration for school management data categorization
 */
export type EducationalMetricType = 
  | 'enrollment'
  | 'attendance'
  | 'performance'
  | 'supply'
  | 'infrastructure'
  | 'staff';

/**
 * Chart visualization types supported in MetricCard for educational data representation
 */
export type MetricChartType = 
  | 'line'
  | 'bar'
  | 'doughnut'
  | 'gauge';

/**
 * User interaction types supported by MetricCard for educational workflow integration
 */
export type MetricInteractionType = 
  | 'drill_down'
  | 'refresh'
  | 'export'
  | 'compare';

/**
 * Metric trend analysis interface with direction, significance, and educational context
 */
export interface MetricTrend {
  /** Trend direction indicator */
  direction: 'increasing' | 'decreasing' | 'stable' | 'volatile';
  /** Percentage change value */
  percentage: number;
  /** Statistical significance level */
  significance: 'high' | 'medium' | 'low';
  /** Time period for trend calculation */
  period: string;
  /** Human-readable trend label */
  label: string;
  /** Color code for trend visualization */
  color: string;
}

/**
 * Educational MetricCard component configuration options
 */
interface MetricCardOptions {
  /** Enable FERPA compliance features */
  enableFerpaCompliance?: boolean;
  /** Enable COPPA compliance features */
  enableCoppaCompliance?: boolean;
  /** Enable audit trail logging */
  enableAuditTrail?: boolean;
  /** Enable data encryption for sensitive metrics */
  enableEncryption?: boolean;
  /** Custom educational formatting rules */
  educationalFormatting?: boolean;
}

/**
 * Trend calculation configuration for educational metrics
 */
interface TrendCalculationOptions {
  /** Minimum data points required for trend analysis */
  minDataPoints?: number;
  /** Time window for trend calculation */
  timeWindow?: number;
  /** Educational weighting factors */
  educationalWeighting?: Record<EducationalMetricType, number>;
  /** Statistical confidence threshold */
  confidenceThreshold?: number;
}

/**
 * Interaction event interface for user interactions with metric cards
 */
interface InteractionEvent {
  /** Event type (click, keyboard, touch) */
  type: 'click' | 'keyboard' | 'touch';
  /** Timestamp of interaction */
  timestamp: number;
  /** Target element identifier */
  target: string;
  /** Additional event data */
  data?: Record<string, any>;
}

/**
 * Comprehensive TypeScript props interface for MetricCard with educational configuration
 */
export interface MetricCardProps {
  // Core metric properties
  /** Primary metric title */
  title: string;
  /** Metric value (numeric or formatted string) */
  value: number | string;
  /** Optional unit specification for metric display */
  unit?: string;
  /** Optional subtitle for additional context */
  subtitle?: string;
  /** Optional description for detailed information */
  description?: string;
  /** Trend analysis data with educational context */
  trend?: MetricTrend;

  // Visual configuration
  /** Metric card display variant */
  variant?: 'standard' | 'comparison' | 'gauge' | 'chart' | 'summary';
  /** Card size specification */
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  /** Educational metric type for specialized formatting */
  metricType?: EducationalMetricType;

  // Chart integration
  /** Chart data for embedded visualization */
  chartData?: EducationalChartData;
  /** Chart type for metric visualization */
  chartType?: MetricChartType;
  /** Chart height in pixels */
  chartHeight?: number;

  // State and interaction
  /** Loading state indicator */
  isLoading?: boolean;
  /** Show trend visualization */
  showTrend?: boolean;
  /** Show embedded chart */
  showChart?: boolean;
  /** Enable user interactions */
  interactive?: boolean;
  /** Enable refresh functionality */
  refreshable?: boolean;
  /** Enable data export functionality */
  exportable?: boolean;

  // Event handlers
  /** Click event handler */
  onClick?: (event: React.MouseEvent<HTMLDivElement>) => void;
  /** Refresh event handler */
  onRefresh?: () => Promise<void>;
  /** Export event handler */
  onExport?: () => Promise<void>;

  // Educational context and compliance
  /** Educational context for FERPA/COPPA compliance */
  educationalContext?: EducationalContext;
  /** Current user role for access control */
  userRole?: UserRole;
  /** Data synchronization status */
  syncStatus?: SyncStatus;
  /** Last updated timestamp */
  lastUpdated?: Date | null;
  /** Data source identifier */
  dataSource?: string;
  /** Required permission for metric access */
  permission?: string;
  /** Compliance level requirement */
  complianceLevel?: 'FERPA' | 'COPPA' | 'STANDARD';

  // Accessibility and customization
  /** Accessibility configuration for WCAG compliance */
  accessibility?: AccessibilityConfig;
  /** Custom CSS class names */
  className?: string;
  /** Custom inline styles */
  style?: React.CSSProperties;
  /** Test identifier for automation */
  testId?: string;
}

// =============================================================================
// UTILITY FUNCTIONS FOR METRIC PROCESSING
// =============================================================================

/**
 * Formats metric values for educational display with appropriate units, decimal places,
 * and localization support for various educational metrics
 */
export function formatMetricValue(
  value: number | string,
  metricType: EducationalMetricType,
  unit?: string,
  precision: number = 2
): string {
  try {
    // Convert string values to numbers for processing
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    
    // Handle edge cases for zero, negative, or null values in educational context
    if (isNaN(numValue)) {
      return 'N/A';
    }

    if (numValue === 0) {
      return metricType === 'attendance' ? '0%' : '0';
    }

    // Determine appropriate formatting based on metric type
    switch (metricType) {
      case 'enrollment':
        return formatNumber(numValue, {
          style: 'decimal',
          maximumFractionDigits: 0,
          useGrouping: true
        }) + (unit || ' students');

      case 'attendance':
        const percentage = numValue > 1 ? numValue : numValue * 100;
        return formatNumber(percentage, {
          style: 'percent',
          minimumFractionDigits: 1,
          maximumFractionDigits: 2
        });

      case 'performance':
        return formatNumber(numValue, {
          style: 'decimal',
          minimumFractionDigits: 1,
          maximumFractionDigits: precision
        }) + (unit || ' pts');

      case 'supply':
        return formatNumber(numValue, {
          style: 'decimal',
          maximumFractionDigits: 0,
          useGrouping: true
        }) + (unit || ' items');

      case 'infrastructure':
        return formatNumber(numValue, {
          style: 'percent',
          minimumFractionDigits: 0,
          maximumFractionDigits: 1
        });

      case 'staff':
        return formatNumber(numValue, {
          style: 'decimal',
          maximumFractionDigits: 0,
          useGrouping: true
        }) + (unit || ' staff');

      default:
        return formatNumber(numValue, {
          style: 'decimal',
          maximumFractionDigits: precision,
          useGrouping: true
        }) + (unit ? ` ${unit}` : '');
    }
  } catch (error) {
    handleError(error, {
      educationalContext: {
        entityType: 'metric_formatting',
        complianceImpact: ComplianceImpact.LOW,
        affectedStudents: 0
      } as EducationalErrorContext
    });
    return 'Error';
  }
}

/**
 * Calculates trend direction and percentage change for educational metrics with
 * historical data comparison and statistical analysis
 */
export function calculateTrend(
  historicalData: number[],
  currentValue: number,
  options: TrendCalculationOptions = {}
): MetricTrend {
  const {
    minDataPoints = 2,
    timeWindow = 30,
    educationalWeighting = {},
    confidenceThreshold = 0.1
  } = options;

  try {
    // Validate historical data array and current value for statistical analysis
    if (!Array.isArray(historicalData) || historicalData.length < minDataPoints) {
      return {
        direction: 'stable',
        percentage: 0,
        significance: 'low',
        period: 'insufficient data',
        label: 'Insufficient data for trend analysis',
        color: '#9E9E9E'
      };
    }

    // Calculate percentage change from previous period with educational context
    const previousValue = historicalData[historicalData.length - 1];
    const percentageChange = previousValue !== 0 ? 
      ((currentValue - previousValue) / Math.abs(previousValue)) * 100 : 0;

    // Determine trend direction with significance thresholds
    let direction: MetricTrend['direction'];
    let significance: MetricTrend['significance'];
    let color: string;

    const absChange = Math.abs(percentageChange);

    if (absChange < confidenceThreshold) {
      direction = 'stable';
      significance = 'low';
      color = '#9E9E9E';
    } else if (percentageChange > 0) {
      direction = 'increasing';
      significance = absChange > 10 ? 'high' : absChange > 5 ? 'medium' : 'low';
      color = '#4CAF50';
    } else {
      direction = 'decreasing';
      significance = absChange > 10 ? 'high' : absChange > 5 ? 'medium' : 'low';
      color = '#F44336';
    }

    // Check for volatility in data
    if (historicalData.length > 3) {
      const variance = historicalData.reduce((sum, val, i, arr) => {
        if (i === 0) return 0;
        return sum + Math.abs(val - arr[i - 1]);
      }, 0) / (historicalData.length - 1);
      
      const avgValue = historicalData.reduce((sum, val) => sum + val, 0) / historicalData.length;
      const volatilityRatio = avgValue !== 0 ? variance / Math.abs(avgValue) : 0;

      if (volatilityRatio > 0.3) {
        direction = 'volatile';
        color = '#FF9800';
        significance = 'high';
      }
    }

    // Generate human-readable label with educational context
    const formatChange = Math.abs(percentageChange).toFixed(1);
    let label: string;

    switch (direction) {
      case 'increasing':
        label = `Trending up ${formatChange}%`;
        break;
      case 'decreasing':
        label = `Trending down ${formatChange}%`;
        break;
      case 'volatile':
        label = `High variability detected`;
        break;
      default:
        label = `Stable trend`;
    }

    return {
      direction,
      percentage: percentageChange,
      significance,
      period: `${timeWindow} days`,
      label,
      color
    };
  } catch (error) {
    handleError(error, {
      educationalContext: {
        entityType: 'trend_calculation',
        complianceImpact: ComplianceImpact.LOW,
        affectedStudents: 0
      } as EducationalErrorContext
    });

    return {
      direction: 'stable',
      percentage: 0,
      significance: 'low',
      period: 'error',
      label: 'Unable to calculate trend',
      color: '#9E9E9E'
    };
  }
}

/**
 * Generates CSS classes for metric card styling based on variant, status, theme,
 * accessibility requirements, and educational context
 */
export function getMetricCardClasses(
  props: MetricCardProps,
  isOffline: boolean,
  userRole: UserRole,
  syncStatus: SyncStatus
): string {
  const {
    variant = 'standard',
    size = 'md',
    isLoading = false,
    interactive = false,
    className = ''
  } = props;

  return clsx(
    // Base metric card classes with educational design system tokens
    'metric-card',
    'relative',
    'overflow-hidden',
    'transition-all',
    'duration-200',
    'ease-in-out',

    // Variant-specific styling
    {
      'metric-card--standard': variant === 'standard',
      'metric-card--comparison': variant === 'comparison',
      'metric-card--gauge': variant === 'gauge',
      'metric-card--chart': variant === 'chart',
      'metric-card--summary': variant === 'summary',
    },

    // Size-specific classes
    {
      'metric-card--sm': size === 'sm',
      'metric-card--md': size === 'md',
      'metric-card--lg': size === 'lg',
      'metric-card--xl': size === 'xl',
      'metric-card--full': size === 'full',
    },

    // Status-specific classes for sync indicators and offline states
    {
      'metric-card--offline': isOffline,
      'metric-card--syncing': syncStatus === 'syncing',
      'metric-card--sync-error': syncStatus === 'error',
      'metric-card--loading': isLoading,
    },

    // Role-based educational theming
    {
      'metric-card--principal': userRole === UserRole.PRINCIPAL,
      'metric-card--teacher': userRole === UserRole.TEACHER,
      'metric-card--supply-officer': userRole === UserRole.SUPPLY_OFFICER,
      'metric-card--district-admin': userRole === UserRole.DISTRICT_ADMIN,
    },

    // Interactive and accessibility classes
    {
      'metric-card--interactive': interactive,
      'cursor-pointer': interactive,
      'focus:outline-none': interactive,
      'focus:ring-2': interactive,
      'focus:ring-blue-500': interactive,
      'focus:ring-opacity-50': interactive,
    },

    // Custom classes
    className
  );
}

/**
 * Renders appropriate chart visualization for metric data based on metric type,
 * user preferences, and educational context with accessibility compliance
 */
export function renderMetricChart(
  chartData: EducationalChartData,
  chartType: MetricChartType,
  accessibility: AccessibilityConfig,
  userRole: UserRole
): React.ReactNode {
  try {
    // Validate chart data and determine optimal visualization type
    if (!chartData || !chartData.datasets || chartData.datasets.length === 0) {
      return (
        <div className="flex items-center justify-center h-24 text-gray-500">
          No chart data available
        </div>
      );
    }

    // Configure educational color scheme and theming for chart visualization
    const chartProps = {
      data: chartData,
      accessibility,
      educationalContext: {
        userRole,
        showLegend: true,
        showTooltips: true,
        responsive: true
      }
    };

    // Return appropriate chart component based on chart type
    switch (chartType) {
      case 'line':
        return (
          <LineChart
            {...chartProps}
            showTrends={true}
            height={100}
          />
        );

      case 'bar':
        return (
          <BarChart
            {...chartProps}
            height={100}
          />
        );

      case 'doughnut':
        return (
          <DoughnutChart
            data={chartData.datasets[0].data as number[]}
            cutout="60%"
            accessibility={accessibility}
            educationalContext={{
              userRole,
              showLabels: true
            }}
          />
        );

      case 'gauge':
        // For gauge charts, we'll use a doughnut chart with specific configuration
        const gaugeValue = Array.isArray(chartData.datasets[0].data) 
          ? chartData.datasets[0].data[0] as number 
          : 0;
        const maxValue = 100;
        
        return (
          <DoughnutChart
            data={[gaugeValue, maxValue - gaugeValue]}
            cutout="70%"
            accessibility={accessibility}
            educationalContext={{
              userRole,
              showLabels: false,
              isGauge: true
            }}
          />
        );

      default:
        return (
          <div className="flex items-center justify-center h-24 text-gray-500">
            Unsupported chart type
          </div>
        );
    }
  } catch (error) {
    handleError(error, {
      educationalContext: {
        entityType: 'chart_rendering',
        complianceImpact: ComplianceImpact.LOW,
        affectedStudents: 0
      } as EducationalErrorContext
    });

    return (
      <div className="flex items-center justify-center h-24 text-red-500">
        Chart rendering error
      </div>
    );
  }
}

/**
 * Handles user interactions with metric card including drill-down, data refresh,
 * and educational context actions with permission validation
 */
export async function handleMetricInteraction(
  event: InteractionEvent,
  interactionType: MetricInteractionType,
  context: EducationalContext,
  userRole: UserRole
): Promise<void> {
  try {
    // Validate user permissions for requested interaction type in educational context
    const hasPermission = await validateInteractionPermissions(interactionType, context, userRole);
    if (!hasPermission) {
      throw new Error(`Insufficient permissions for ${interactionType} interaction`);
    }

    // Check offline/online status for interaction availability
    const isOnline = navigator.onLine;
    
    // Execute interaction with appropriate educational workflow integration
    switch (interactionType) {
      case 'drill_down':
        await handleDrillDownInteraction(event, context, userRole);
        break;

      case 'refresh':
        if (isOnline) {
          await handleRefreshInteraction(event, context, userRole);
        } else {
          console.warn('Refresh interaction requires online connection');
        }
        break;

      case 'export':
        await handleExportInteraction(event, context, userRole);
        break;

      case 'compare':
        await handleCompareInteraction(event, context, userRole);
        break;

      default:
        throw new Error(`Unsupported interaction type: ${interactionType}`);
    }

    // Log interaction for educational compliance audit trail
    console.log(`Metric interaction completed: ${interactionType}`, {
      timestamp: event.timestamp,
      userRole,
      context: context.schoolId
    });

  } catch (error) {
    handleError(error, {
      educationalContext: {
        entityType: 'metric_interaction',
        complianceImpact: ComplianceImpact.MEDIUM,
        affectedStudents: 0,
        schoolId: context.schoolId
      } as EducationalErrorContext
    });
  }
}

// Helper functions for interaction handling
async function validateInteractionPermissions(
  interactionType: MetricInteractionType,
  context: EducationalContext,
  userRole: UserRole
): Promise<boolean> {
  // Simple permission validation - in real implementation, this would
  // check against a comprehensive permission system
  switch (interactionType) {
    case 'export':
      return userRole === UserRole.PRINCIPAL || userRole === UserRole.DISTRICT_ADMIN;
    case 'drill_down':
    case 'refresh':
    case 'compare':
      return true; // All roles can perform these actions
    default:
      return false;
  }
}

async function handleDrillDownInteraction(
  event: InteractionEvent,
  context: EducationalContext,
  userRole: UserRole
): Promise<void> {
  // Implementation would navigate to detailed view
  console.log('Drill-down interaction handled');
}

async function handleRefreshInteraction(
  event: InteractionEvent,
  context: EducationalContext,
  userRole: UserRole
): Promise<void> {
  // Implementation would trigger data refresh
  console.log('Refresh interaction handled');
}

async function handleExportInteraction(
  event: InteractionEvent,
  context: EducationalContext,
  userRole: UserRole
): Promise<void> {
  // Implementation would export metric data
  console.log('Export interaction handled');
}

async function handleCompareInteraction(
  event: InteractionEvent,
  context: EducationalContext,
  userRole: UserRole
): Promise<void> {
  // Implementation would open comparison view
  console.log('Compare interaction handled');
}

// =============================================================================
// MAIN METRIC CARD COMPONENT
// =============================================================================

/**
 * Educational MetricCard component with comprehensive chart integration, offline-first
 * data display, role-based access control, and WCAG 2.1 AA accessibility compliance
 * for school management analytics
 */
export const MetricCard = memo(
  forwardRef<HTMLDivElement, MetricCardProps>(function MetricCard(
    {
      title,
      value,
      unit,
      subtitle,
      description,
      trend,
      variant = 'standard',
      size = 'md',
      metricType = 'performance',
      chartData,
      chartType = 'line',
      chartHeight = 100,
      isLoading = false,
      showTrend = true,
      showChart = false,
      interactive = false,
      refreshable = false,
      exportable = false,
      onClick,
      onRefresh,
      onExport,
      educationalContext,
      userRole,
      syncStatus = 'synced',
      lastUpdated,
      dataSource,
      permission,
      complianceLevel = 'STANDARD',
      accessibility = ACCESSIBILITY_METRIC_CONFIG,
      className,
      style,
      testId = 'metric-card',
      ...rest
    },
    ref
  ) {
    // Hook usage for educational context and offline capabilities
    const { user, userRole: authUserRole } = useAuth();
    const { 
      isOffline, 
      syncStatus: offlineSyncStatus, 
      lastSyncTime,
      lastSyncTimeHuman 
    } = useOfflineStatus();

    // State management for component interaction
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string>('');

    // Determine effective user role and sync status
    const effectiveUserRole = userRole || authUserRole || UserRole.TEACHER;
    const effectiveSyncStatus = syncStatus || offlineSyncStatus || 'synced';

    // Memoized formatted metric value with educational context
    const formattedValue = useMemo(() => {
      try {
        return formatMetricValue(value, metricType, unit);
      } catch (error) {
        setHasError(true);
        setErrorMessage('Error formatting metric value');
        return 'Error';
      }
    }, [value, metricType, unit]);

    // Memoized trend data with statistical analysis
    const trendData = useMemo(() => {
      if (!trend || !showTrend) return null;
      return trend;
    }, [trend, showTrend]);

    // Memoized CSS classes based on current state
    const cardClasses = useMemo(() => {
      return getMetricCardClasses(
        { variant, size, isLoading, interactive, className },
        isOffline,
        effectiveUserRole,
        effectiveSyncStatus
      );
    }, [variant, size, isLoading, interactive, className, isOffline, effectiveUserRole, effectiveSyncStatus]);

    // Chart rendering with educational context
    const chartComponent = useMemo(() => {
      if (!showChart || !chartData || !chartType) return null;
      
      return renderMetricChart(
        chartData,
        chartType,
        accessibility,
        effectiveUserRole
      );
    }, [showChart, chartData, chartType, accessibility, effectiveUserRole]);

    // Handle click interactions with permission validation
    const handleClick = useCallback(async (event: React.MouseEvent<HTMLDivElement>) => {
      if (!interactive || isLoading || isRefreshing) return;

      try {
        // Execute custom click handler if provided
        if (onClick) {
          onClick(event);
        }

        // Handle drill-down interaction if educational context available
        if (educationalContext) {
          await handleMetricInteraction(
            {
              type: 'click',
              timestamp: Date.now(),
              target: 'metric-card',
              data: { metricType, value }
            },
            'drill_down',
            educationalContext,
            effectiveUserRole
          );
        }
      } catch (error) {
        handleError(error, {
          educationalContext: {
            entityType: 'metric_interaction',
            complianceImpact: ComplianceImpact.LOW,
            affectedStudents: 0,
            schoolId: educationalContext?.schoolId
          } as EducationalErrorContext
        });
      }
    }, [
      interactive,
      isLoading,
      isRefreshing,
      onClick,
      educationalContext,
      effectiveUserRole,
      metricType,
      value
    ]);

    // Handle refresh functionality with offline awareness
    const handleRefresh = useCallback(async () => {
      if (!refreshable || isRefreshing || isOffline) return;

      setIsRefreshing(true);
      setHasError(false);

      try {
        if (onRefresh) {
          await onRefresh();
        }
      } catch (error) {
        setHasError(true);
        setErrorMessage('Failed to refresh metric data');
        
        handleError(error, {
          educationalContext: {
            entityType: 'metric_refresh',
            complianceImpact: ComplianceImpact.MEDIUM,
            affectedStudents: 0,
            schoolId: educationalContext?.schoolId
          } as EducationalErrorContext
        });
      } finally {
        setIsRefreshing(false);
      }
    }, [refreshable, isRefreshing, isOffline, onRefresh, educationalContext]);

    // Handle export functionality with compliance validation
    const handleExport = useCallback(async () => {
      if (!exportable) return;

      try {
        // Validate export permissions for educational data
        const canExport = effectiveUserRole === UserRole.PRINCIPAL || 
                         effectiveUserRole === UserRole.DISTRICT_ADMIN;
        
        if (!canExport) {
          throw new Error('Insufficient permissions to export metric data');
        }

        if (onExport) {
          await onExport();
        }
      } catch (error) {
        handleError(error, {
          educationalContext: {
            entityType: 'metric_export',
            complianceImpact: ComplianceImpact.HIGH,
            affectedStudents: 0,
            schoolId: educationalContext?.schoolId
          } as EducationalErrorContext
        });
      }
    }, [exportable, effectiveUserRole, onExport, educationalContext]);

    // Keyboard navigation support for accessibility
    const handleKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!interactive) return;

      switch (event.key) {
        case 'Enter':
        case ' ':
          event.preventDefault();
          handleClick(event as any);
          break;
        case 'r':
          if (event.ctrlKey && refreshable) {
            event.preventDefault();
            handleRefresh();
          }
          break;
        case 'e':
          if (event.ctrlKey && exportable) {
            event.preventDefault();
            handleExport();
          }
          break;
      }
    }, [interactive, handleClick, refreshable, handleRefresh, exportable, handleExport]);

    // Effect for announcing changes to screen readers
    useEffect(() => {
      if (accessibility.announceChanges && !isLoading) {
        const announcement = `${title}: ${formattedValue}${trendData ? `, ${trendData.label}` : ''}`;
        // Would announce to screen reader in real implementation
        console.log('Screen reader announcement:', announcement);
      }
    }, [accessibility.announceChanges, isLoading, title, formattedValue, trendData]);

    // Loading state with educational spinner
    if (isLoading || isRefreshing) {
      return (
        <Card
          ref={ref}
          variant="elevated"
          size={size}
          className={cardClasses}
          style={style}
          data-testid={testId}
          educationalContext={educationalContext}
          syncStatus={effectiveSyncStatus}
          {...rest}
        >
          <div className="flex flex-col items-center justify-center p-6">
            <LoadingSpinner
              size="md"
              color="primary"
              educationalContext={educationalContext}
            />
            <p className="mt-2 text-sm text-gray-600">
              {isRefreshing ? 'Refreshing metric...' : 'Loading metric...'}
            </p>
          </div>
        </Card>
      );
    }

    // Error state display
    if (hasError) {
      return (
        <Card
          ref={ref}
          variant="outlined"
          size={size}
          className={clsx(cardClasses, 'border-red-300')}
          style={style}
          data-testid={testId}
          educationalContext={educationalContext}
          syncStatus="error"
          {...rest}
        >
          <div className="flex flex-col items-center justify-center p-6 text-red-600">
            <svg className="w-8 h-8 mb-2" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <p className="text-sm font-medium">{errorMessage}</p>
            {refreshable && (
              <button
                onClick={handleRefresh}
                className="mt-2 px-3 py-1 text-xs bg-red-100 text-red-800 rounded hover:bg-red-200"
              >
                Retry
              </button>
            )}
          </div>
        </Card>
      );
    }

    // Main metric card component render
    return (
      <Card
        ref={ref}
        variant={variant === 'standard' ? 'elevated' : 'filled'}
        size={size}
        className={cardClasses}
        style={style}
        data-testid={testId}
        educationalContext={educationalContext}
        syncStatus={effectiveSyncStatus}
        onClick={interactive ? handleClick : undefined}
        onKeyDown={interactive ? handleKeyDown : undefined}
        tabIndex={interactive ? 0 : undefined}
        role={interactive ? 'button' : undefined}
        aria-label={`${title} metric: ${formattedValue}`}
        aria-describedby={description ? `${testId}-description` : undefined}
        {...rest}
      >
        {/* Header section with title and actions */}
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-gray-900 truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="text-sm text-gray-600 truncate">
                {subtitle}
              </p>
            )}
          </div>
          
          {/* Action buttons */}
          <div className="flex items-center space-x-2 ml-4">
            {refreshable && !isOffline && (
              <button
                onClick={handleRefresh}
                className="p-1 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 rounded"
                aria-label="Refresh metric data"
                title="Refresh metric data"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
            )}
            
            {exportable && (
              <button
                onClick={handleExport}
                className="p-1 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 rounded"
                aria-label="Export metric data"
                title="Export metric data"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Main metric value display */}
        <div className="mb-4">
          <div className="text-3xl font-bold text-gray-900 mb-1">
            {formattedValue}
          </div>
          
          {/* Trend indicator */}
          {trendData && showTrend && (
            <div className="flex items-center text-sm">
              <span 
                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                style={{ 
                  backgroundColor: `${trendData.color}20`,
                  color: trendData.color 
                }}
              >
                {trendData.direction === 'increasing' && (
                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 7.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 5.414V17a1 1 0 11-2 0V5.414L6.707 7.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                )}
                {trendData.direction === 'decreasing' && (
                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M14.707 12.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 14.586V3a1 1 0 112 0v11.586l2.293-2.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
                {trendData.direction === 'volatile' && (
                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                )}
                {trendData.label}
              </span>
            </div>
          )}
        </div>

        {/* Chart visualization */}
        {showChart && chartComponent && (
          <div className="mb-4" style={{ height: chartHeight }}>
            {chartComponent}
          </div>
        )}

        {/* Description and metadata */}
        {description && (
          <p 
            id={`${testId}-description`}
            className="text-sm text-gray-600 mb-2"
          >
            {description}
          </p>
        )}

        {/* Status indicators and metadata */}
        <div className="flex items-center justify-between text-xs text-gray-500 mt-auto">
          <div className="flex items-center space-x-2">
            {/* Offline/sync status indicator */}
            {isOffline ? (
              <span className="inline-flex items-center px-2 py-1 rounded-full bg-yellow-100 text-yellow-800">
                <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                Offline
              </span>
            ) : effectiveSyncStatus === 'syncing' ? (
              <span className="inline-flex items-center px-2 py-1 rounded-full bg-blue-100 text-blue-800">
                <svg className="w-3 h-3 mr-1 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Syncing
              </span>
            ) : effectiveSyncStatus === 'error' ? (
              <span className="inline-flex items-center px-2 py-1 rounded-full bg-red-100 text-red-800">
                <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                Sync Error
              </span>
            ) : (
              <span className="inline-flex items-center px-2 py-1 rounded-full bg-green-100 text-green-800">
                <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Synced
              </span>
            )}

            {/* Data source indicator */}
            {dataSource && (
              <span title={`Data source: ${dataSource}`}>
                Source: {dataSource}
              </span>
            )}
          </div>

          {/* Last updated timestamp */}
          <div>
            {lastUpdated ? (
              <span title={`Last updated: ${lastUpdated.toLocaleString()}`}>
                Updated {formatDuration(lastUpdated)}
              </span>
            ) : lastSyncTimeHuman ? (
              <span title={`Last synced: ${lastSyncTimeHuman}`}>
                Synced {lastSyncTimeHuman}
              </span>
            ) : (
              <span>No update time available</span>
            )}
          </div>
        </div>
      </Card>
    );
  })
);

// Display name for debugging
MetricCard.displayName = 'MetricCard';

// Default export for convenience
export default MetricCard;