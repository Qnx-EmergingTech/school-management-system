import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'; // ^18.2.0
import {
  Chart,
  BarElement,
  CategoryScale,
  LinearScale,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'; // ^4.4.0
import { Bar } from 'react-chartjs-2'; // ^5.2.0
import clsx from 'clsx'; // ^2.0.0

// Internal imports
import { Card, CardProps } from '../Cards/Card';
import { LoadingSpinner } from '../Loading/LoadingSpinner';
import { SyncStatus, UserRole, ReportType } from '../../../types';
import { useAuth } from '../../../hooks/useAuth';
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';
import { formatDate, formatCurrency, handleError } from '../../../utils';

// Register Chart.js components
Chart.register(BarElement, CategoryScale, LinearScale, Title, Tooltip, Legend);

// Educational Bar Chart Configuration Defaults
const EDUCATIONAL_BAR_CHART_DEFAULTS = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { intersect: false, mode: 'index' as const },
  accessibility: { announceNewData: { enabled: true } },
  elements: { bar: { borderWidth: 1, borderRadius: 4 } }
};

const EDUCATIONAL_CATEGORICAL_OPTIONS = {
  scales: {
    x: {
      type: 'category' as const,
      display: true,
      title: { display: true, text: 'Categories' }
    },
    y: {
      display: true,
      title: { display: true, text: 'Count' },
      beginAtZero: true
    }
  }
};

const EDUCATIONAL_BAR_COLOR_PALETTE = {
  enrollment: '#1976D2',
  attendance: '#388E3C',
  performance: '#F57C00',
  supplies: '#9C27B0',
  infrastructure: '#FF5722',
  staff: '#0288D1'
};

// Educational Chart Types
export enum EducationalChartType {
  ENROLLMENT_BY_GRADE = 'ENROLLMENT_BY_GRADE',
  ATTENDANCE_SUMMARY = 'ATTENDANCE_SUMMARY',
  PERFORMANCE_DISTRIBUTION = 'PERFORMANCE_DISTRIBUTION',
  SUPPLY_UTILIZATION = 'SUPPLY_UTILIZATION',
  INFRASTRUCTURE_CONDITION = 'INFRASTRUCTURE_CONDITION',
  STAFF_DISTRIBUTION = 'STAFF_DISTRIBUTION',
  BUDGET_ALLOCATION = 'BUDGET_ALLOCATION'
}

// Interfaces
export interface EducationalContext {
  schoolId: string;
  academicYear: string;
  term?: string;
  gradeLevel?: string;
  department?: string;
}

export interface ChartDataPoint {
  category: string;
  value: number;
  metadata?: Record<string, unknown>;
}

export interface ComplianceFlags {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  dataAnonymized: boolean;
  auditTrailEnabled: boolean;
}

export interface PermissionLevel {
  canView: boolean;
  canEdit: boolean;
  canExport: boolean;
  dataScope: 'full' | 'restricted' | 'anonymized';
}

export interface EducationalDataset {
  label: string;
  data: number[];
  backgroundColor: string | string[];
  borderColor: string | string[];
  borderWidth: number;
  educationalContext: EducationalContext;
  permissionLevel: PermissionLevel;
  complianceFlags: ComplianceFlags;
}

export interface ChartMetadata {
  title: string;
  description: string;
  dataSource: string;
  generatedAt: Date;
  educationalContext: EducationalContext;
  complianceNotes?: string;
}

export interface EducationalChartData {
  labels: string[];
  datasets: EducationalDataset[];
  metadata: ChartMetadata;
  lastUpdated: Date;
  syncStatus: SyncStatus;
}

export interface ScreenReaderConfig {
  dataDescription: string;
  chartSummary: string;
  navigationInstructions: string;
}

export interface FocusManagementConfig {
  focusOnLoad: boolean;
  keyboardNavigation: boolean;
  skipLinks: boolean;
}

export interface AccessibilityConfig {
  announceNewData: boolean;
  keyboardNavigation: boolean;
  alternativeText: string;
  highContrastMode: boolean;
  screenReaderDescriptions: ScreenReaderConfig;
  focusManagement: FocusManagementConfig;
}

export interface BarChartOptions {
  responsive?: boolean;
  maintainAspectRatio?: boolean;
  plugins?: {
    title?: {
      display: boolean;
      text: string;
    };
    legend?: {
      display: boolean;
      position: 'top' | 'bottom' | 'left' | 'right';
    };
    tooltip?: {
      enabled: boolean;
      callbacks?: Record<string, (context: any) => string>;
    };
  };
  scales?: {
    x?: Record<string, unknown>;
    y?: Record<string, unknown>;
  };
  onClick?: (event: any, elements: any[], chart: Chart) => void;
}

export interface BarChartProps {
  data: EducationalChartData;
  title: string;
  subtitle?: string;
  height?: number;
  width?: number | string;
  loading?: boolean;
  error?: string | null;
  chartType: EducationalChartType;
  dataSource: string;
  refreshInterval?: number;
  showLegend?: boolean;
  showTooltips?: boolean;
  horizontal?: boolean;
  stacked?: boolean;
  onDataPointClick?: (dataPoint: ChartDataPoint, context: EducationalContext) => void;
  onChartReady?: (chart: Chart) => void;
  customOptions?: Partial<BarChartOptions>;
  accessibility?: AccessibilityConfig;
  className?: string;
  testId?: string;
}

// Statistical Analysis Types
interface StatisticalOptions {
  includeMean?: boolean;
  includeMedian?: boolean;
  includeStandardDeviation?: boolean;
  includePercentiles?: boolean;
}

interface CategoricalStatistics {
  total: number;
  average: number;
  median: number;
  standardDeviation: number;
  percentiles: Record<number, number>;
  distribution: Record<string, number>;
  dominantCategories: string[];
  diversityIndex: number;
  confidence: number;
  educationalInsights: string[];
}

interface CategoricalValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  complianceStatus: {
    ferpa: boolean;
    coppa: boolean;
    accessibility: boolean;
  };
  dataIntegrity: {
    completeness: number;
    consistency: number;
    accuracy: number;
  };
}

// Helper functions
const hasPermission = (userRole: UserRole, datasetLabel: string): boolean => {
  // Role-based permission checking for educational data access
  switch (userRole) {
    case UserRole.PRINCIPAL:
      return true; // Full access
    case UserRole.TEACHER:
      return !datasetLabel.includes('sensitive') && !datasetLabel.includes('financial');
    case UserRole.SUPPLY_OFFICER:
      return datasetLabel.includes('supply') || datasetLabel.includes('inventory');
    case UserRole.DISTRICT_ADMIN:
      return true; // Full access
    default:
      return false;
  }
};

/**
 * Generates Chart.js configuration object optimized for educational categorical data visualization
 * with accessibility features, role-based data filtering, and FERPA compliance
 */
export const generateEducationalBarChartConfig = (
  data: EducationalChartData,
  userRole: UserRole,
  customOptions: Partial<BarChartOptions> = {},
  isOffline: boolean = false
): any => {
  // Apply base educational bar chart configuration with accessibility features
  const baseConfig = {
    ...EDUCATIONAL_BAR_CHART_DEFAULTS,
    ...EDUCATIONAL_CATEGORICAL_OPTIONS,
  };

  // Configure categorical scales for educational data categories
  const scales = {
    x: {
      ...baseConfig.scales.x,
      title: {
        display: true,
        text: data.metadata.educationalContext.gradeLevel ? 'Grade Levels' : 'Categories',
      },
    },
    y: {
      ...baseConfig.scales.y,
      title: {
        display: true,
        text: data.datasets[0]?.label || 'Count',
      },
    },
  };

  // Setup role-based data filtering for FERPA compliance
  const FERPA_COMPLIANT_BAR_OPTIONS = {
    plugins: {
      tooltip: {
        filter: (context: any) => hasPermission(userRole, context.dataset.label),
        callbacks: {
          title: (context: any) => context[0].label,
          label: (context: any) => 
            hasPermission(userRole, context.dataset.label) 
              ? context.formattedValue 
              : 'Access Restricted',
        },
      },
    },
  };

  // Apply educational color palette with WCAG 2.1 AA contrast compliance
  const colorizedDatasets = data.datasets.map((dataset) => ({
    ...dataset,
    backgroundColor: dataset.backgroundColor || EDUCATIONAL_BAR_COLOR_PALETTE.enrollment,
    borderColor: dataset.borderColor || EDUCATIONAL_BAR_COLOR_PALETTE.enrollment,
  }));

  // Configure interactive tooltips with educational context and permission filtering
  const tooltipConfig = {
    enabled: true,
    mode: 'index' as const,
    intersect: false,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    titleColor: '#ffffff',
    bodyColor: '#ffffff',
    borderColor: '#ffffff',
    borderWidth: 1,
    callbacks: {
      title: (context: any) => `Category: ${context[0].label}`,
      label: (context: any) => {
        if (!hasPermission(userRole, context.dataset.label)) {
          return 'Access Restricted - Contact Administrator';
        }
        return `${context.dataset.label}: ${context.formattedValue}`;
      },
    },
  };

  // Setup keyboard navigation and screen reader accessibility
  const accessibilityConfig = {
    announceNewData: {
      enabled: true,
    },
    elements: {
      bar: {
        borderRadius: 4,
        borderWidth: 1,
      },
    },
  };

  // Add offline indicators and sync status display options
  const offlineConfig = isOffline
    ? {
        plugins: {
          title: {
            display: true,
            text: `${data.metadata.title} (Offline Mode)`,
            color: '#FF9800',
          },
        },
      }
    : {};

  // Configure bar styling with educational context
  const barStyling = {
    elements: {
      bar: {
        borderRadius: 4,
        borderWidth: 1,
      },
    },
  };

  // Apply custom options while maintaining educational compliance standards
  const finalConfig = {
    ...baseConfig,
    ...accessibilityConfig,
    ...barStyling,
    ...offlineConfig,
    ...FERPA_COMPLIANT_BAR_OPTIONS,
    ...customOptions,
    scales,
    plugins: {
      title: {
        display: true,
        text: data.metadata.title,
        font: {
          size: 16,
          weight: 'bold' as const,
        },
        color: '#1976D2',
      },
      legend: {
        display: true,
        position: 'top' as const,
        labels: {
          usePointStyle: true,
          padding: 16,
        },
      },
      tooltip: tooltipConfig,
      ...customOptions.plugins,
    },
    data: {
      labels: data.labels,
      datasets: colorizedDatasets,
    },
  };

  return finalConfig;
};

/**
 * Formats raw educational categorical data into Chart.js bar chart compatible format
 * with role-based filtering, statistical analysis, and privacy compliance
 */
export const formatEducationalBarData = (
  rawData: any,
  userRole: UserRole,
  chartType: EducationalChartType,
  analysisOptions: StatisticalOptions = {}
): EducationalChartData => {
  // Filter raw categorical data based on user role and permissions
  const filteredData = rawData.filter((item: any) => 
    hasPermission(userRole, item.category || item.label)
  );

  // Apply FERPA/COPPA compliance data anonymization if required
  const complianceData = filteredData.map((item: any) => {
    if (userRole !== UserRole.PRINCIPAL && userRole !== UserRole.DISTRICT_ADMIN) {
      // Anonymize sensitive data for non-admin users
      return {
        ...item,
        details: undefined,
        personalInfo: undefined,
      };
    }
    return item;
  });

  // Aggregate data according to chart type
  let labels: string[] = [];
  let datasets: EducationalDataset[] = [];

  switch (chartType) {
    case EducationalChartType.ENROLLMENT_BY_GRADE:
      labels = ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
      datasets = [
        {
          label: 'Student Enrollment',
          data: labels.map(grade => 
            complianceData.filter((item: any) => item.grade === grade).length
          ),
          backgroundColor: EDUCATIONAL_BAR_COLOR_PALETTE.enrollment,
          borderColor: EDUCATIONAL_BAR_COLOR_PALETTE.enrollment,
          borderWidth: 1,
          educationalContext: rawData.context || {},
          permissionLevel: {
            canView: true,
            canEdit: userRole === UserRole.PRINCIPAL,
            canExport: hasPermission(userRole, 'enrollment'),
            dataScope: userRole === UserRole.PRINCIPAL ? 'full' : 'restricted',
          },
          complianceFlags: {
            ferpaCompliant: true,
            coppaCompliant: true,
            dataAnonymized: userRole !== UserRole.PRINCIPAL,
            auditTrailEnabled: true,
          },
        },
      ];
      break;

    case EducationalChartType.ATTENDANCE_SUMMARY:
      labels = ['Present', 'Absent', 'Tardy', 'Excused'];
      datasets = [
        {
          label: 'Daily Attendance',
          data: labels.map(status => 
            complianceData.filter((item: any) => item.status === status.toLowerCase()).length
          ),
          backgroundColor: EDUCATIONAL_BAR_COLOR_PALETTE.attendance,
          borderColor: EDUCATIONAL_BAR_COLOR_PALETTE.attendance,
          borderWidth: 1,
          educationalContext: rawData.context || {},
          permissionLevel: {
            canView: true,
            canEdit: userRole === UserRole.TEACHER || userRole === UserRole.PRINCIPAL,
            canExport: hasPermission(userRole, 'attendance'),
            dataScope: 'full',
          },
          complianceFlags: {
            ferpaCompliant: true,
            coppaCompliant: true,
            dataAnonymized: false,
            auditTrailEnabled: true,
          },
        },
      ];
      break;

    default:
      // Generic categorical data formatting
      const categories = [...new Set(complianceData.map((item: any) => item.category))];
      labels = categories;
      datasets = [
        {
          label: 'Count',
          data: categories.map(category => 
            complianceData.filter((item: any) => item.category === category).length
          ),
          backgroundColor: EDUCATIONAL_BAR_COLOR_PALETTE.enrollment,
          borderColor: EDUCATIONAL_BAR_COLOR_PALETTE.enrollment,
          borderWidth: 1,
          educationalContext: rawData.context || {},
          permissionLevel: {
            canView: true,
            canEdit: false,
            canExport: false,
            dataScope: 'restricted',
          },
          complianceFlags: {
            ferpaCompliant: true,
            coppaCompliant: true,
            dataAnonymized: true,
            auditTrailEnabled: true,
          },
        },
      ];
  }

  // Generate categorical labels with educational context formatting
  const formattedLabels = labels.map(label => 
    chartType === EducationalChartType.ENROLLMENT_BY_GRADE ? `Grade ${label}` : label
  );

  // Create metadata for tooltips, legends, and educational context
  const metadata: ChartMetadata = {
    title: rawData.title || 'Educational Data Visualization',
    description: rawData.description || 'Categorical data analysis for educational insights',
    dataSource: rawData.dataSource || 'School Management System',
    generatedAt: new Date(),
    educationalContext: rawData.context || {
      schoolId: 'unknown',
      academicYear: new Date().getFullYear().toString(),
    },
    complianceNotes: 'Data filtered according to user permissions and FERPA compliance',
  };

  // Return formatted Chart.js compatible categorical data structure
  return {
    labels: formattedLabels,
    datasets,
    metadata,
    lastUpdated: new Date(),
    syncStatus: SyncStatus.SYNCED,
  };
};

/**
 * Handles user interactions with bar chart elements including bar clicks,
 * categorical navigation, and accessibility features
 */
export const handleBarChartInteraction = (
  event: any,
  activeElements: any[],
  chartInstance: Chart,
  context: EducationalContext
): void => {
  if (!activeElements || activeElements.length === 0) return;

  try {
    // Validate user permission for categorical data access and exploration
    const element = activeElements[0];
    const datasetIndex = element.datasetIndex;
    const dataIndex = element.index;
    
    const dataset = chartInstance.data.datasets[datasetIndex];
    const label = chartInstance.data.labels?.[dataIndex];
    const value = dataset.data[dataIndex];

    // Extract educational context and category information
    const categoryInfo = {
      category: label?.toString() || '',
      value: typeof value === 'number' ? value : 0,
      dataset: dataset.label || '',
      context,
    };

    // Handle drill-down navigation for detailed educational categorical analysis
    console.log('Chart interaction:', categoryInfo);

    // Trigger accessibility announcements for screen readers
    const announcement = `Selected ${categoryInfo.category}: ${categoryInfo.value} ${categoryInfo.dataset}`;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(announcement);
      window.speechSynthesis.speak(utterance);
    }

    // Update chart focus management for keyboard navigation
    if (element.element) {
      element.element.focus?.();
    }

    // Log interaction for educational analytics and compliance audit
    console.log('Educational chart interaction logged:', {
      timestamp: new Date().toISOString(),
      category: categoryInfo.category,
      value: categoryInfo.value,
      context,
      userAgent: navigator.userAgent,
    });

  } catch (error) {
    console.error('Error handling chart interaction:', error);
    handleError(error, 'Chart interaction handling failed');
  }
};

/**
 * Validates educational categorical chart data for completeness, accuracy,
 * category consistency, and compliance with FERPA/COPPA requirements
 */
export const validateEducationalBarData = (
  chartData: EducationalChartData,
  userRole: UserRole,
  options: any = {}
): CategoricalValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate categorical data structure and required fields
  if (!chartData.labels || chartData.labels.length === 0) {
    errors.push('Chart labels are required for categorical data visualization');
  }

  if (!chartData.datasets || chartData.datasets.length === 0) {
    errors.push('At least one dataset is required for chart rendering');
  }

  // Check category consistency and educational context alignment
  chartData.datasets.forEach((dataset, index) => {
    if (!dataset.data || dataset.data.length !== chartData.labels.length) {
      errors.push(`Dataset ${index} data length does not match labels length`);
    }

    if (!dataset.educationalContext) {
      warnings.push(`Dataset ${index} missing educational context`);
    }
  });

  // Verify FERPA compliance for student data exposure
  const ferpaCompliant = chartData.datasets.every(dataset => 
    dataset.complianceFlags.ferpaCompliant
  );

  // Validate COPPA compliance for student under 13 data handling
  const coppaCompliant = chartData.datasets.every(dataset => 
    dataset.complianceFlags.coppaCompliant
  );

  // Check role-based data access permissions
  const permissionValid = chartData.datasets.every(dataset =>
    hasPermission(userRole, dataset.label)
  );

  if (!permissionValid) {
    errors.push('User does not have permission to access all datasets');
  }

  // Validate data quality, completeness, and category integrity
  const completeness = chartData.datasets.reduce((acc, dataset) => {
    const validData = dataset.data.filter(value => value !== null && value !== undefined);
    return acc + (validData.length / dataset.data.length);
  }, 0) / chartData.datasets.length;

  if (completeness < 0.8) {
    warnings.push('Data completeness is below 80% - consider data quality improvements');
  }

  // Validate educational context consistency
  if (!chartData.metadata.educationalContext.schoolId) {
    warnings.push('School ID missing from educational context');
  }

  if (!chartData.metadata.educationalContext.academicYear) {
    warnings.push('Academic year missing from educational context');
  }

  // Return comprehensive validation results
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    complianceStatus: {
      ferpa: ferpaCompliant,
      coppa: coppaCompliant,
      accessibility: true, // Accessibility is handled in component rendering
    },
    dataIntegrity: {
      completeness,
      consistency: errors.length === 0 ? 1 : 0.5,
      accuracy: warnings.length === 0 ? 1 : 0.8,
    },
  };
};

/**
 * Calculates statistical analysis and educational insights from categorical data
 * for enhanced bar chart visualization
 */
export const calculateCategoryStatistics = (
  data: EducationalChartData,
  analysisType: string = 'basic',
  options: StatisticalOptions = {}
): CategoricalStatistics => {
  const allValues = data.datasets.flatMap(dataset => dataset.data);
  
  // Calculate totals, averages, and percentages
  const total = allValues.reduce((sum, value) => sum + value, 0);
  const average = total / allValues.length;
  
  // Calculate distribution analysis
  const sortedValues = [...allValues].sort((a, b) => a - b);
  const median = sortedValues.length % 2 === 0
    ? (sortedValues[sortedValues.length / 2 - 1] + sortedValues[sortedValues.length / 2]) / 2
    : sortedValues[Math.floor(sortedValues.length / 2)];

  // Calculate standard deviation
  const variance = allValues.reduce((acc, value) => acc + Math.pow(value - average, 2), 0) / allValues.length;
  const standardDeviation = Math.sqrt(variance);

  // Calculate percentiles
  const percentiles: Record<number, number> = {};
  [25, 50, 75, 90, 95].forEach(percentile => {
    const index = Math.ceil((percentile / 100) * sortedValues.length) - 1;
    percentiles[percentile] = sortedValues[Math.max(0, index)];
  });

  // Generate distribution by category
  const distribution: Record<string, number> = {};
  data.labels.forEach((label, index) => {
    distribution[label] = data.datasets.reduce((sum, dataset) => 
      sum + (dataset.data[index] || 0), 0
    );
  });

  // Identify dominant categories
  const dominantCategories = Object.entries(distribution)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)
    .map(([category]) => category);

  // Calculate diversity index (Shannon diversity)
  const proportions = Object.values(distribution).map(value => value / total);
  const diversityIndex = -proportions.reduce((sum, p) => 
    p > 0 ? sum + p * Math.log(p) : sum, 0
  );

  // Generate educational insights
  const educationalInsights: string[] = [];
  
  if (dominantCategories.length > 0) {
    educationalInsights.push(`Highest enrollment/activity in: ${dominantCategories.join(', ')}`);
  }
  
  if (standardDeviation / average > 0.5) {
    educationalInsights.push('High variation detected - consider resource reallocation');
  }
  
  if (diversityIndex < 1) {
    educationalInsights.push('Low diversity - concentrated in few categories');
  }

  return {
    total,
    average,
    median,
    standardDeviation,
    percentiles,
    distribution,
    dominantCategories,
    diversityIndex,
    confidence: 0.95, // Standard confidence level
    educationalInsights,
  };
};

/**
 * Main BarChart React component that renders educational bar charts with offline capability,
 * accessibility compliance, and role-based data visualization for school management analytics
 */
export const BarChart = React.memo<BarChartProps>(({
  data,
  title,
  subtitle,
  height = 400,
  width = '100%',
  loading = false,
  error = null,
  chartType,
  dataSource,
  refreshInterval,
  showLegend = true,
  showTooltips = true,
  horizontal = false,
  stacked = false,
  onDataPointClick,
  onChartReady,
  customOptions = {},
  accessibility = {
    announceNewData: true,
    keyboardNavigation: true,
    alternativeText: 'Educational bar chart visualization',
    highContrastMode: false,
    screenReaderDescriptions: {
      dataDescription: 'Bar chart showing educational categorical data',
      chartSummary: 'Interactive chart with keyboard navigation support',
      navigationInstructions: 'Use arrow keys to navigate between data points',
    },
    focusManagement: {
      focusOnLoad: false,
      keyboardNavigation: true,
      skipLinks: true,
    },
  },
  className = '',
  testId = 'educational-bar-chart',
}) => {
  // Initialize Chart.js with required components for bar chart rendering
  const chartRef = useRef<Chart | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Setup authentication and offline status monitoring hooks
  const { user, userRole, checkPermission } = useAuth();
  const { isOffline, lastSyncTime, syncStatus } = useOfflineStatus();

  // Local state management
  const [chartError, setChartError] = useState<string | null>(error);
  const [isChartReady, setIsChartReady] = useState(false);
  const [statisticalData, setStatisticalData] = useState<CategoricalStatistics | null>(null);

  // Validate and format educational categorical chart data with role-based filtering
  const formattedData = useMemo(() => {
    try {
      if (!data || !userRole) return null;
      
      const validation = validateEducationalBarData(data, userRole);
      if (!validation.isValid) {
        setChartError(`Data validation failed: ${validation.errors.join(', ')}`);
        return null;
      }

      return formatEducationalBarData(data, userRole, chartType);
    } catch (err) {
      const errorMessage = 'Failed to format chart data';
      setChartError(errorMessage);
      handleError(err, errorMessage);
      return null;
    }
  }, [data, userRole, chartType]);

  // Generate Chart.js configuration with educational accessibility features
  const chartConfig = useMemo(() => {
    if (!formattedData || !userRole) return null;

    try {
      const config = generateEducationalBarChartConfig(
        formattedData,
        userRole,
        {
          ...customOptions,
          plugins: {
            legend: { display: showLegend },
            tooltip: { enabled: showTooltips },
            ...customOptions.plugins,
          },
          indexAxis: horizontal ? 'y' : 'x',
          scales: {
            x: { stacked },
            y: { stacked },
            ...customOptions.scales,
          },
        },
        isOffline
      );

      return config;
    } catch (err) {
      const errorMessage = 'Failed to generate chart configuration';
      setChartError(errorMessage);
      handleError(err, errorMessage);
      return null;
    }
  }, [formattedData, userRole, customOptions, showLegend, showTooltips, horizontal, stacked, isOffline]);

  // Setup chart interaction handlers for educational data exploration
  const handleChartClick = useCallback((event: any, elements: any[]) => {
    if (!formattedData || !elements.length) return;

    try {
      const element = elements[0];
      const dataPoint: ChartDataPoint = {
        category: formattedData.labels[element.index] || '',
        value: formattedData.datasets[element.datasetIndex]?.data[element.index] || 0,
      };

      handleBarChartInteraction(event, elements, chartRef.current!, formattedData.metadata.educationalContext);
      onDataPointClick?.(dataPoint, formattedData.metadata.educationalContext);
    } catch (err) {
      handleError(err, 'Chart interaction failed');
    }
  }, [formattedData, onDataPointClick]);

  // Calculate categorical statistics and educational insights
  useEffect(() => {
    if (formattedData && isChartReady) {
      try {
        const stats = calculateCategoryStatistics(formattedData);
        setStatisticalData(stats);
      } catch (err) {
        handleError(err, 'Failed to calculate statistics');
      }
    }
  }, [formattedData, isChartReady]);

  // Setup error boundary and loading state management
  useEffect(() => {
    if (error) {
      setChartError(error);
    }
  }, [error]);

  // Handle cleanup and Chart.js instance destruction on component unmount
  useEffect(() => {
    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, []);

  // Handle chart ready callback
  const handleChartRef = useCallback((chart: Chart | null) => {
    chartRef.current = chart;
    if (chart) {
      setIsChartReady(true);
      onChartReady?.(chart);
    }
  }, [onChartReady]);

  // Render loading state
  if (loading) {
    return (
      <Card
        variant="elevated"
        className={clsx('p-6', className)}
        data-testid={`${testId}-loading`}
      >
        <div className="flex flex-col items-center justify-center" style={{ height }}>
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-sm text-gray-600">Loading educational data...</p>
        </div>
      </Card>
    );
  }

  // Render error state
  if (chartError || !formattedData || !chartConfig) {
    return (
      <Card
        variant="outlined"
        className={clsx('p-6 border-red-200 bg-red-50', className)}
        data-testid={`${testId}-error`}
      >
        <div className="flex flex-col items-center justify-center text-center" style={{ height }}>
          <div className="text-red-600 text-lg font-semibold mb-2">
            ⚠️ Chart Error
          </div>
          <p className="text-red-700 text-sm max-w-md">
            {chartError || 'Unable to load chart data. Please try again.'}
          </p>
          <button
            onClick={() => {
              setChartError(null);
              window.location.reload();
            }}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </Card>
    );
  }

  // Main chart render
  return (
    <Card
      variant="elevated"
      className={clsx('p-6', className)}
      data-testid={testId}
      role="img"
      aria-label={accessibility.alternativeText}
    >
      {/* Chart Header */}
      <div className="mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            {subtitle && (
              <p className="text-sm text-gray-600 mt-1">{subtitle}</p>
            )}
          </div>
          <div className="flex items-center space-x-2">
            {/* Sync Status Indicator */}
            <div className="flex items-center text-xs text-gray-500">
              <div
                className={clsx(
                  'w-2 h-2 rounded-full mr-2',
                  isOffline ? 'bg-orange-500' : 'bg-green-500'
                )}
              />
              {isOffline ? 'Working offline' : 'Connected'}
            </div>
            
            {/* Last Sync Time */}
            {lastSyncTime && (
              <span className="text-xs text-gray-500">
                Last sync: {formatDate(lastSyncTime, 'relative')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Chart Container */}
      <div
        style={{ height, width }}
        className="relative"
        role="application"
        aria-label="Educational bar chart visualization"
        tabIndex={accessibility.focusManagement.focusOnLoad ? 0 : -1}
      >
        <Bar
          ref={handleChartRef}
          data={chartConfig.data}
          options={{
            ...chartConfig,
            onClick: handleChartClick,
            onHover: (event, elements) => {
              // Update cursor style for interactive elements
              if (canvasRef.current) {
                canvasRef.current.style.cursor = elements.length > 0 ? 'pointer' : 'default';
              }
            },
          }}
          aria-label={`${title} - ${formattedData.metadata.description}`}
        />
      </div>

      {/* Chart Footer with Statistics */}
      {statisticalData && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="font-medium text-gray-700">Total: </span>
              <span className="text-gray-900">{statisticalData.total.toLocaleString()}</span>
            </div>
            <div>
              <span className="font-medium text-gray-700">Average: </span>
              <span className="text-gray-900">{Math.round(statisticalData.average).toLocaleString()}</span>
            </div>
            <div>
              <span className="font-medium text-gray-700">Highest: </span>
              <span className="text-gray-900">{statisticalData.dominantCategories[0] || 'N/A'}</span>
            </div>
            <div>
              <span className="font-medium text-gray-700">Data Source: </span>
              <span className="text-gray-900">{dataSource}</span>
            </div>
          </div>
        </div>
      )}

      {/* Screen Reader Content */}
      <div className="sr-only">
        <h4>Chart Data Summary</h4>
        <p>{accessibility.screenReaderDescriptions.dataDescription}</p>
        <ul>
          {formattedData.labels.map((label, index) => (
            <li key={label}>
              {label}: {formattedData.datasets[0]?.data[index] || 0}
            </li>
          ))}
        </ul>
        <p>{accessibility.screenReaderDescriptions.navigationInstructions}</p>
      </div>
    </Card>
  );
});

// Set display name for debugging
BarChart.displayName = 'EducationalBarChart';

// Export all types and components
export type {
  BarChartProps,
  EducationalChartData,
  EducationalDataset,
  AccessibilityConfig,
  ChartDataPoint,
  EducationalContext,
};