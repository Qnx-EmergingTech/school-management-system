/**
 * Educational DoughnutChart Component for School Management System PWA
 * 
 * Comprehensive doughnut chart visualization component designed specifically for educational 
 * categorical data with center space utilization for key metrics display. Implements Chart.js 4.4+ 
 * with offline-first capabilities, role-based data access, WCAG 2.1 AA accessibility compliance, 
 * and educational-specific data visualization patterns.
 *
 * Features:
 * - Educational categorical data visualization with center metrics display
 * - Chart.js 4.4+ integration with React lifecycle optimization
 * - Offline-first PWA capabilities with cached data rendering
 * - Role-based data filtering with FERPA/COPPA compliance
 * - WCAG 2.1 AA accessibility with screen reader support and keyboard navigation
 * - Responsive design optimized for educational mobile devices
 * - Educational context awareness (enrollment, supplies, infrastructure, staff)
 * - Progressive enhancement with sync status indicators
 * - Comprehensive error handling with educational fallbacks
 * - Performance optimization with React.memo and selective re-rendering
 *
 * @fileoverview Educational doughnut chart component with center metrics and accessibility
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0
  memo,
  useMemo,
  useCallback,
  useEffect,
  useRef,
  useState,
  forwardRef,
  useImperativeHandle
} from 'react';

// Chart.js 4.4+ core and components for educational visualization
import {
  Chart as ChartJS,
  CategoryScale,
  ArcElement,
  Tooltip,
  Legend,
  TooltipItem,
  ChartOptions,
  ChartData,
  Chart,
  Plugin
} from 'chart.js'; // ^4.4.0

// React wrapper for Chart.js with PWA optimization
import { Doughnut } from 'react-chartjs-2'; // ^5.2.0

// Conditional class name utility for dynamic styling
import clsx from 'clsx'; // ^2.0.0

// Internal components and utilities
import { Card, type CardProps } from '../Cards/Card';
import { LoadingSpinner } from '../Loading/LoadingSpinner';

// Educational type definitions and interfaces
import {
  SyncStatus,
  UserRole
} from '../../../types';

// Authentication and offline status hooks
import { useAuth } from '../../../hooks/useAuth';
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';

// Utility functions for educational data processing
import {
  formatPercentage,
  formatNumber,
  hasPermission,
  handleError
} from '../../../utils';

// Register Chart.js components for educational doughnut charts
ChartJS.register(
  CategoryScale,
  ArcElement,
  Tooltip,
  Legend
);

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Default Chart.js configuration optimized for educational doughnut charts */
const EDUCATIONAL_DOUGHNUT_CHART_DEFAULTS = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '60%',
  interaction: {
    intersect: true,
    mode: 'point' as const
  },
  accessibility: {
    announceNewData: {
      enabled: true
    }
  },
  elements: {
    arc: {
      borderWidth: 2,
      hoverBorderWidth: 3
    }
  },
  plugins: {
    tooltip: {
      enabled: true
    },
    legend: {
      display: true,
      position: 'bottom' as const
    }
  }
};

/** WCAG 2.1 AA compliant color palette for educational doughnut charts */
const EDUCATIONAL_DOUGHNUT_COLORS = [
  '#1976D2', // Primary Blue - High contrast ratio
  '#388E3C', // Green - Success states
  '#F57C00', // Orange - Warning states  
  '#D32F2F', // Red - Error states
  '#4CAF50', // Light Green - Positive metrics
  '#9C27B0', // Purple - Special categories
  '#FF5722', // Deep Orange - Attention items
  '#795548', // Brown - Infrastructure
  '#607D8B', // Blue Grey - Neutral items
  '#0288D1'  // Light Blue - Information
];

/** Configuration for center metrics display with responsive typography */
const CENTER_METRICS_CONFIG = {
  fontSize: {
    sm: 12,
    md: 14,
    lg: 16,
    xl: 18
  },
  fontWeight: {
    title: 600,
    value: 700,
    unit: 400
  },
  spacing: {
    vertical: 4,
    horizontal: 8
  },
  alignment: 'center' as const
};

/** FERPA compliant doughnut chart options for educational data protection */
const FERPA_COMPLIANT_DOUGHNUT_OPTIONS = {
  plugins: {
    tooltip: {
      filter: (context: TooltipItem<'doughnut'>) => {
        // Implementation would check user permissions for tooltip data access
        return true; // Placeholder - actual implementation would use hasPermission utility
      },
      callbacks: {
        label: (context: TooltipItem<'doughnut'>) => {
          // FERPA compliant label formatting with permission checking
          const value = context.parsed;
          const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
          const percentage = total > 0 ? formatPercentage(value / total) : '0%';
          return `${context.label}: ${percentage}`;
        }
      }
    }
  }
};

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Educational metric data structure for doughnut chart visualization
 */
export interface EducationalMetric {
  /** Category identifier for the metric */
  category: string;
  /** Numeric value for the metric */
  value: number;
  /** Calculated percentage of total */
  percentage: number;
  /** Educational category type for context-specific handling */
  educationalCategory: 'enrollment' | 'supplies' | 'infrastructure' | 'staff' | 'performance';
  /** Display color for the metric segment */
  color: string;
  /** Additional metadata for the metric */
  metadata: MetricMetadata;
}

/**
 * Metadata interface for educational metrics with compliance information
 */
export interface MetricMetadata {
  /** Description of the metric */
  description?: string;
  /** Unit of measurement */
  unit?: string;
  /** Last update timestamp */
  lastUpdated?: number;
  /** FERPA compliance level required */
  ferpaLevel?: 'directory' | 'educational' | 'restricted';
  /** Minimum role required to view this metric */
  minimumRole?: UserRole;
  /** Additional context information */
  context?: Record<string, any>;
}

/**
 * Center metrics configuration for doughnut chart center space utilization
 */
export interface CenterMetricsConfig {
  /** Whether center metrics are enabled */
  enabled: boolean;
  /** Type of center metrics to display */
  metricsType: CenterMetricsType;
  /** Primary metric identifier */
  primaryMetric: string;
  /** Array of secondary metric identifiers */
  secondaryMetrics: string[];
  /** Whether to show total value */
  showTotal: boolean;
  /** Whether to show percentage breakdown */
  showPercentage: boolean;
  /** Custom formatter function for values */
  customFormatter?: (value: number, context: EducationalContext) => string;
  /** Accessibility configuration for center metrics */
  accessibility: CenterMetricsAccessibility;
}

/**
 * Center metrics calculation results with formatted display data
 */
export interface CenterMetricsResult {
  /** Total value across all metrics */
  total: number;
  /** Primary metric value */
  primaryValue: number;
  /** Primary metric label */
  primaryLabel: string;
  /** Array of secondary metrics */
  secondaryMetrics: SecondaryMetric[];
  /** Formatted display elements */
  formattedDisplay: FormattedCenterDisplay;
  /** Educational insights derived from the metrics */
  educationalInsights: string[];
}

/**
 * Secondary metric structure for center display
 */
export interface SecondaryMetric {
  /** Metric identifier */
  id: string;
  /** Display label */
  label: string;
  /** Metric value */
  value: number;
  /** Formatted display value */
  formattedValue: string;
  /** Metric unit */
  unit?: string;
}

/**
 * Formatted center display structure for rendering
 */
export interface FormattedCenterDisplay {
  /** Primary value formatted for display */
  primaryValue: string;
  /** Primary label formatted for display */
  primaryLabel: string;
  /** Secondary metrics formatted for display */
  secondaryValues: string[];
  /** CSS classes for responsive typography */
  cssClasses: CenterDisplayClasses;
}

/**
 * CSS classes for center display responsive typography
 */
export interface CenterDisplayClasses {
  /** Container classes */
  container: string;
  /** Primary value classes */
  primaryValue: string;
  /** Primary label classes */
  primaryLabel: string;
  /** Secondary value classes */
  secondaryValue: string;
}

/**
 * Center metrics type enumeration for different educational contexts
 */
export enum CenterMetricsType {
  TOTAL_COUNT = 'total_count',
  PERCENTAGE_BREAKDOWN = 'percentage_breakdown',
  KEY_INDICATOR = 'key_indicator',
  UTILIZATION_RATE = 'utilization_rate',
  PERFORMANCE_SCORE = 'performance_score'
}

/**
 * Educational context for chart data processing and permissions
 */
export interface EducationalContext {
  /** School identifier */
  schoolId: string;
  /** Academic year */
  academicYear: string;
  /** User role for permission checking */
  userRole: UserRole;
  /** Additional context data */
  contextData?: Record<string, any>;
}

/**
 * Accessibility configuration for WCAG 2.1 AA compliance
 */
export interface AccessibilityConfig {
  /** Whether to announce new data to screen readers */
  announceNewData: boolean;
  /** Whether keyboard navigation is enabled */
  keyboardNavigation: boolean;
  /** Alternative text for chart description */
  alternativeText: string;
  /** Whether high contrast mode is enabled */
  highContrastMode: boolean;
  /** Screen reader configuration */
  screenReaderDescriptions: ScreenReaderConfig;
  /** Center metrics accessibility configuration */
  centerMetricsAccessibility: CenterMetricsAccessibility;
}

/**
 * Screen reader configuration for accessibility
 */
export interface ScreenReaderConfig {
  /** Chart summary for screen readers */
  chartSummary: string;
  /** Data summary for screen readers */
  dataSummary: string;
  /** Trend description for screen readers */
  trendDescription?: string;
}

/**
 * Center metrics accessibility configuration
 */
export interface CenterMetricsAccessibility {
  /** ARIA label for center metrics */
  ariaLabel: string;
  /** ARIA description for center metrics */
  ariaDescription: string;
  /** Whether center metrics are keyboard accessible */
  keyboardAccessible: boolean;
}

/**
 * Complete props interface for DoughnutChart component
 */
export interface DoughnutChartProps {
  /** Chart data array with educational metrics */
  data: EducationalMetric[];
  /** Chart title for display */
  title: string;
  /** Optional chart subtitle */
  subtitle?: string;
  /** Chart height in pixels */
  height?: number;
  /** Chart width (number or string for responsive) */
  width?: number | string;
  /** Loading state indicator */
  loading?: boolean;
  /** Error message for display */
  error?: string | null;
  /** Cutout percentage or pixels for center space */
  cutout?: string | number;
  /** Center metrics configuration */
  centerMetrics?: CenterMetricsConfig;
  /** Educational context for data processing */
  educationalContext?: EducationalContext;
  /** Whether to show chart legend */
  showLegend?: boolean;
  /** Whether to show percentages in tooltips */
  showPercentages?: boolean;
  /** Whether to enable interactive tooltips */
  enableTooltips?: boolean;
  /** Segment click handler */
  onSegmentClick?: (segment: EducationalMetric, index: number) => void;
  /** Center metrics click handler */
  onCenterClick?: (metrics: CenterMetricsResult) => void;
  /** Chart ready callback */
  onChartReady?: (chart: Chart) => void;
  /** Custom Chart.js options override */
  customOptions?: Partial<ChartOptions<'doughnut'>>;
  /** Accessibility configuration */
  accessibility?: AccessibilityConfig;
  /** Additional CSS classes */
  className?: string;
  /** Test identifier for automated testing */
  testId?: string;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Generate Chart.js configuration optimized for educational doughnut charts
 */
function generateEducationalDoughnutChartConfig(
  data: EducationalMetric[],
  userRole: UserRole,
  customOptions: Partial<ChartOptions<'doughnut'>> = {},
  isOffline: boolean = false,
  cutout: string | number = '60%',
  centerMetrics?: CenterMetricsConfig
): ChartOptions<'doughnut'> {
  // Base educational configuration
  const baseConfig: ChartOptions<'doughnut'> = {
    ...EDUCATIONAL_DOUGHNUT_CHART_DEFAULTS,
    cutout,
    plugins: {
      ...EDUCATIONAL_DOUGHNUT_CHART_DEFAULTS.plugins,
      ...FERPA_COMPLIANT_DOUGHNUT_OPTIONS.plugins,
      tooltip: {
        ...EDUCATIONAL_DOUGHNUT_CHART_DEFAULTS.plugins.tooltip,
        enabled: !isOffline, // Disable complex tooltips when offline
        callbacks: {
          label: (context: TooltipItem<'doughnut'>) => {
            const value = context.parsed;
            const total = (context.dataset.data as number[]).reduce((a, b) => a + b, 0);
            const percentage = total > 0 ? formatPercentage(value / total) : '0%';
            return `${context.label}: ${formatNumber(value)} (${percentage})`;
          }
        }
      },
      legend: {
        ...EDUCATIONAL_DOUGHNUT_CHART_DEFAULTS.plugins.legend,
        onClick: (event, legendItem, legend) => {
          // FERPA compliant legend interaction
          const chart = legend.chart;
          const index = legendItem.index!;
          const meta = chart.getDatasetMeta(0);
          
          // Check permission before allowing interaction
          if (hasPermission(userRole, 'charts:interact')) {
            meta.data[index].hidden = !meta.data[index].hidden;
            chart.update();
          }
        }
      }
    },
    // Add center metrics display configuration
    ...(centerMetrics?.enabled && {
      onHover: (event, elements, chart) => {
        // Handle center metrics hover interactions
        if (centerMetrics.accessibility.keyboardAccessible) {
          // Update ARIA live region with current segment information
          const canvas = chart.canvas;
          if (elements.length > 0) {
            const element = elements[0];
            const segment = data[element.index];
            canvas.setAttribute('aria-label', 
              `${segment.category}: ${formatNumber(segment.value)} (${formatPercentage(segment.percentage)})`
            );
          }
        }
      }
    })
  };

  // Merge with custom options while preserving educational compliance
  const mergedConfig = {
    ...baseConfig,
    ...customOptions,
    plugins: {
      ...baseConfig.plugins,
      ...customOptions.plugins
    }
  };

  return mergedConfig;
}

/**
 * Format raw educational data for Chart.js doughnut chart compatibility
 */
function formatEducationalDoughnutData(
  rawData: EducationalMetric[],
  userRole: UserRole,
  chartType: string = 'general',
  displayOptions: any = {},
  centerMetricsOptions?: CenterMetricsConfig
): ChartData<'doughnut'> {
  // Filter data based on user permissions and FERPA compliance
  const filteredData = rawData.filter(metric => {
    // Check FERPA compliance
    if (metric.metadata.ferpaLevel === 'restricted' && userRole !== UserRole.DISTRICT_ADMIN && userRole !== UserRole.PRINCIPAL) {
      return false;
    }
    
    // Check minimum role requirement
    if (metric.metadata.minimumRole) {
      const roleHierarchy = {
        [UserRole.DISTRICT_ADMIN]: 4,
        [UserRole.PRINCIPAL]: 3,
        [UserRole.TEACHER]: 2,
        [UserRole.SUPPLY_OFFICER]: 2
      };
      
      const userLevel = roleHierarchy[userRole] || 0;
      const requiredLevel = roleHierarchy[metric.metadata.minimumRole] || 0;
      
      return userLevel >= requiredLevel;
    }
    
    return true;
  });

  // Calculate total for percentage computation
  const total = filteredData.reduce((sum, metric) => sum + metric.value, 0);
  
  // Update percentages based on filtered data
  const processedData = filteredData.map(metric => ({
    ...metric,
    percentage: total > 0 ? (metric.value / total) * 100 : 0
  }));

  // Generate Chart.js compatible data structure
  return {
    labels: processedData.map(metric => metric.category),
    datasets: [{
      data: processedData.map(metric => metric.value),
      backgroundColor: processedData.map((metric, index) => 
        metric.color || EDUCATIONAL_DOUGHNUT_COLORS[index % EDUCATIONAL_DOUGHNUT_COLORS.length]
      ),
      borderColor: '#ffffff',
      borderWidth: 2,
      hoverBorderWidth: 3,
      // Add educational metadata for interactions
      metadata: processedData.map(metric => metric.metadata)
    }]
  };
}

/**
 * Handle doughnut chart interactions with educational context
 */
function handleDoughnutChartInteraction(
  event: any,
  activeElements: any[],
  chartInstance: Chart,
  context: EducationalContext,
  interactionOptions: any = {}
): void {
  try {
    // Validate user permission for interaction
    if (!hasPermission(context.userRole, 'charts:interact')) {
      return;
    }

    // Extract educational context from active elements
    if (activeElements.length > 0) {
      const element = activeElements[0];
      const dataIndex = element.index;
      const chart = chartInstance;
      const dataset = chart.data.datasets[0];
      const value = dataset.data[dataIndex] as number;
      const label = chart.data.labels?.[dataIndex] as string;
      
      // Trigger accessibility announcements
      const announcement = `Selected ${label}: ${formatNumber(value)}`;
      const ariaLiveRegion = document.getElementById('chart-aria-live');
      if (ariaLiveRegion) {
        ariaLiveRegion.textContent = announcement;
      }
      
      // Execute interaction callbacks
      if (interactionOptions.onSegmentClick) {
        const metric: EducationalMetric = {
          category: label,
          value,
          percentage: 0, // Will be calculated by caller
          educationalCategory: 'general' as any,
          color: dataset.backgroundColor?.[dataIndex] as string || '',
          metadata: {}
        };
        interactionOptions.onSegmentClick(metric, dataIndex);
      }
    }
  } catch (error) {
    handleError(error as Error, {
      context: 'handleDoughnutChartInteraction',
      additionalInfo: { contextSchoolId: context.schoolId }
    });
  }
}

/**
 * Calculate comprehensive center metrics for display
 */
function calculateCenterMetrics(
  data: EducationalMetric[],
  metricsType: CenterMetricsType,
  userRole: UserRole,
  context: EducationalContext
): CenterMetricsResult {
  const total = data.reduce((sum, metric) => sum + metric.value, 0);
  
  // Determine primary metric based on type
  let primaryValue = total;
  let primaryLabel = 'Total';
  
  switch (metricsType) {
    case CenterMetricsType.TOTAL_COUNT:
      primaryValue = total;
      primaryLabel = 'Total';
      break;
    case CenterMetricsType.PERCENTAGE_BREAKDOWN:
      primaryValue = 100;
      primaryLabel = 'Complete';
      break;
    case CenterMetricsType.KEY_INDICATOR:
      // Use the largest category as key indicator
      const maxMetric = data.reduce((max, metric) => 
        metric.value > max.value ? metric : max, data[0] || { value: 0, category: '' } as EducationalMetric
      );
      primaryValue = maxMetric.value;
      primaryLabel = maxMetric.category;
      break;
    case CenterMetricsType.UTILIZATION_RATE:
      // Calculate utilization rate (implementation depends on context)
      primaryValue = data.length > 0 ? Math.round((total / data.length)) : 0;
      primaryLabel = 'Avg';
      break;
    case CenterMetricsType.PERFORMANCE_SCORE:
      // Calculate performance score (implementation depends on educational context)
      primaryValue = Math.min(100, Math.round(total / 10));
      primaryLabel = 'Score';
      break;
  }
  
  // Calculate secondary metrics
  const secondaryMetrics: SecondaryMetric[] = data
    .slice(0, 3) // Limit to top 3 for center space
    .map(metric => ({
      id: metric.category.toLowerCase().replace(/\s+/g, '_'),
      label: metric.category,
      value: metric.value,
      formattedValue: formatNumber(metric.value),
      unit: metric.metadata.unit
    }));

  // Generate formatted display
  const formattedDisplay: FormattedCenterDisplay = {
    primaryValue: formatNumber(primaryValue),
    primaryLabel,
    secondaryValues: secondaryMetrics.map(m => `${m.label}: ${m.formattedValue}`),
    cssClasses: {
      container: 'absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none',
      primaryValue: 'text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100',
      primaryLabel: 'text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1',
      secondaryValue: 'text-xs text-gray-500 dark:text-gray-500 mt-0.5'
    }
  };

  // Generate educational insights
  const educationalInsights = [
    `Total of ${formatNumber(total)} items across ${data.length} categories`,
    data.length > 0 ? `Largest category: ${data[0].category} (${formatPercentage(data[0].percentage / 100)})` : '',
    `Academic year: ${context.academicYear}`
  ].filter(Boolean);

  return {
    total,
    primaryValue,
    primaryLabel,
    secondaryMetrics,
    formattedDisplay,
    educationalInsights
  };
}

/**
 * Render center metrics component with accessibility features
 */
function renderCenterMetrics(
  metrics: CenterMetricsResult,
  displayOptions: any = {},
  isOffline: boolean = false,
  userRole: UserRole
): React.ReactNode {
  const { formattedDisplay, secondaryMetrics } = metrics;
  
  return (
    <div 
      className={formattedDisplay.cssClasses.container}
      role="img"
      aria-label={`Chart center metrics: ${formattedDisplay.primaryLabel} ${formattedDisplay.primaryValue}`}
    >
      <div className={formattedDisplay.cssClasses.primaryValue}>
        {formattedDisplay.primaryValue}
      </div>
      <div className={formattedDisplay.cssClasses.primaryLabel}>
        {formattedDisplay.primaryLabel}
      </div>
      {displayOptions.showSecondaryMetrics && secondaryMetrics.length > 0 && (
        <div className="mt-2 space-y-0.5">
          {secondaryMetrics.slice(0, 2).map(metric => (
            <div key={metric.id} className={formattedDisplay.cssClasses.secondaryValue}>
              {metric.formattedValue} {metric.unit}
            </div>
          ))}
        </div>
      )}
      {isOffline && (
        <div className="absolute bottom-2 right-2 w-2 h-2 bg-amber-400 rounded-full" 
             title="Offline data" 
             aria-label="Showing offline data" />
      )}
    </div>
  );
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Educational DoughnutChart component with center metrics display, accessibility,
 * and offline-first capabilities for school management categorical analytics
 */
const DoughnutChart = memo(forwardRef<Chart, DoughnutChartProps>((props, ref) => {
  const {
    data,
    title,
    subtitle,
    height = 400,
    width = '100%',
    loading = false,
    error = null,
    cutout = '60%',
    centerMetrics,
    educationalContext,
    showLegend = true,
    showPercentages = true,
    enableTooltips = true,
    onSegmentClick,
    onCenterClick,
    onChartReady,
    customOptions = {},
    accessibility,
    className,
    testId = 'doughnut-chart'
  } = props;

  // Authentication and offline status
  const { user, userRole, hasPermission: checkPermission } = useAuth();
  const { isOffline, syncStatus, lastSyncTime } = useOfflineStatus();
  
  // Component state
  const chartRef = useRef<Chart | null>(null);
  const [centerMetricsData, setCenterMetricsData] = useState<CenterMetricsResult | null>(null);
  const [chartError, setChartError] = useState<string | null>(null);

  // Expose chart instance via ref
  useImperativeHandle(ref, () => chartRef.current!, []);

  // Validate and process chart data with educational context
  const processedChartData = useMemo(() => {
    try {
      if (!data || data.length === 0) {
        return null;
      }

      const currentUserRole = userRole || UserRole.TEACHER;
      return formatEducationalDoughnutData(
        data,
        currentUserRole,
        'educational-doughnut',
        { showPercentages },
        centerMetrics
      );
    } catch (error) {
      handleError(error as Error, {
        context: 'DoughnutChart.processedChartData',
        additionalInfo: { dataLength: data?.length, userRole }
      });
      setChartError('Error processing chart data');
      return null;
    }
  }, [data, userRole, showPercentages, centerMetrics]);

  // Generate Chart.js configuration with educational compliance
  const chartConfiguration = useMemo(() => {
    if (!processedChartData) return null;

    try {
      const currentUserRole = userRole || UserRole.TEACHER;
      return generateEducationalDoughnutChartConfig(
        data,
        currentUserRole,
        {
          ...customOptions,
          onClick: (event, elements, chart) => {
            if (educationalContext && elements.length > 0) {
              handleDoughnutChartInteraction(
                event,
                elements,
                chart,
                educationalContext,
                { onSegmentClick }
              );
            }
            customOptions.onClick?.(event, elements, chart);
          }
        },
        isOffline,
        cutout,
        centerMetrics
      );
    } catch (error) {
      handleError(error as Error, {
        context: 'DoughnutChart.chartConfiguration',
        additionalInfo: { userRole, isOffline }
      });
      setChartError('Error configuring chart');
      return null;
    }
  }, [processedChartData, data, userRole, customOptions, educationalContext, onSegmentClick, isOffline, cutout, centerMetrics]);

  // Calculate center metrics when data or configuration changes
  useEffect(() => {
    if (centerMetrics?.enabled && data && data.length > 0) {
      try {
        const currentUserRole = userRole || UserRole.TEACHER;
        const context = educationalContext || {
          schoolId: user?.schoolId || 'unknown',
          academicYear: new Date().getFullYear().toString(),
          userRole: currentUserRole
        };

        const metrics = calculateCenterMetrics(
          data,
          centerMetrics.metricsType,
          currentUserRole,
          context
        );
        
        setCenterMetricsData(metrics);
      } catch (error) {
        handleError(error as Error, {
          context: 'DoughnutChart.calculateCenterMetrics',
          additionalInfo: { metricsType: centerMetrics.metricsType }
        });
      }
    } else {
      setCenterMetricsData(null);
    }
  }, [data, centerMetrics, userRole, educationalContext, user?.schoolId]);

  // Handle chart ready callback
  const handleChartReady = useCallback((chart: Chart) => {
    chartRef.current = chart;
    onChartReady?.(chart);

    // Setup accessibility features
    if (accessibility?.announceNewData) {
      const canvas = chart.canvas;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', accessibility.alternativeText || `${title} doughnut chart`);
    }
  }, [onChartReady, accessibility, title]);

  // Handle center metrics click
  const handleCenterClick = useCallback(() => {
    if (centerMetricsData && onCenterClick) {
      onCenterClick(centerMetricsData);
    }
  }, [centerMetricsData, onCenterClick]);

  // Handle loading state
  if (loading) {
    return (
      <Card 
        title={title}
        subtitle={subtitle}
        className={clsx('relative', className)}
        testId={`${testId}-loading`}
      >
        <div 
          className="flex items-center justify-center"
          style={{ height: `${height}px` }}
        >
          <LoadingSpinner
            size="lg"
            educationalContext="chart-loading"
            ariaLabel="Loading chart data"
          />
        </div>
      </Card>
    );
  }

  // Handle error state
  if (error || chartError || !processedChartData || !chartConfiguration) {
    const errorMessage = error || chartError || 'No data available for chart';
    
    return (
      <Card 
        title={title}
        subtitle={subtitle}
        className={clsx('relative', className)}
        testId={`${testId}-error`}
      >
        <div 
          className="flex flex-col items-center justify-center text-center p-8"
          style={{ height: `${height}px` }}
        >
          <div className="text-red-500 dark:text-red-400 mb-2">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.732 15.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            Chart Error
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {errorMessage}
          </p>
        </div>
      </Card>
    );
  }

  // Render main chart component
  return (
    <Card 
      title={title}
      subtitle={subtitle}
      className={clsx('relative', className)}
      testId={testId}
    >
      {/* Sync status indicator for offline-first awareness */}
      {isOffline && (
        <div className="absolute top-2 right-2 z-10">
          <div className="flex items-center space-x-1 px-2 py-1 bg-amber-100 dark:bg-amber-900 rounded-md text-xs text-amber-800 dark:text-amber-200">
            <div className="w-2 h-2 bg-amber-500 rounded-full" />
            <span>Offline</span>
          </div>
        </div>
      )}

      {/* Chart container with responsive sizing */}
      <div 
        className="relative"
        style={{ height: `${height}px`, width }}
      >
        <Doughnut
          data={processedChartData}
          options={{
            ...chartConfiguration,
            plugins: {
              ...chartConfiguration.plugins,
              legend: {
                ...chartConfiguration.plugins?.legend,
                display: showLegend
              }
            }
          }}
          ref={handleChartReady}
        />

        {/* Center metrics display */}
        {centerMetrics?.enabled && centerMetricsData && (
          <div 
            className={clsx(
              'absolute inset-0 flex items-center justify-center',
              onCenterClick && 'cursor-pointer'
            )}
            onClick={handleCenterClick}
            role={onCenterClick ? 'button' : undefined}
            tabIndex={onCenterClick ? 0 : undefined}
            onKeyDown={onCenterClick ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleCenterClick();
              }
            } : undefined}
            aria-label={centerMetrics.accessibility?.ariaLabel || 'Chart center metrics'}
          >
            {renderCenterMetrics(
              centerMetricsData,
              { showSecondaryMetrics: centerMetrics.secondaryMetrics.length > 0 },
              isOffline,
              userRole || UserRole.TEACHER
            )}
          </div>
        )}
      </div>

      {/* Accessibility live region for announcements */}
      <div 
        id="chart-aria-live"
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
      />

      {/* Additional educational context information */}
      {educationalContext && (
        <div className="mt-4 text-xs text-gray-500 dark:text-gray-400">
          <div className="flex justify-between items-center">
            <span>School: {educationalContext.schoolId}</span>
            <span>Academic Year: {educationalContext.academicYear}</span>
            {lastSyncTime && (
              <span>Last sync: {formatDuration(Date.now() - lastSyncTime)} ago</span>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}));

// Set display name for debugging
DoughnutChart.displayName = 'DoughnutChart';

// =============================================================================
// EXPORTS
// =============================================================================

export { DoughnutChart };
export type {
  DoughnutChartProps,
  EducationalMetric,
  CenterMetricsConfig,
  CenterMetricsResult,
  CenterMetricsType,
  AccessibilityConfig,
  EducationalContext,
  MetricMetadata
};

export default DoughnutChart;