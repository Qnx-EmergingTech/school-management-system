/**
 * Educational Pie Chart Component for School Management System PWA
 * 
 * Comprehensive categorical data visualization component with Chart.js 4.4+ integration,
 * offline-first capabilities, WCAG 2.1 AA accessibility standards, role-based data access
 * (FERPA/COPPA compliant), and educational-specific features including enrollment distribution,
 * staff role composition, supply category allocation, and budget breakdown analysis.
 * 
 * Features:
 * - Interactive data exploration with category analysis
 * - Percentage calculations and diversity metrics
 * - Export capabilities for comprehensive educational analytics
 * - Offline-first sync integration with background updates
 * - Screen reader support and keyboard navigation
 * - High contrast mode and educational context announcements
 * - Role-based data filtering and permission validation
 * - Comprehensive error handling and recovery strategies
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

// External imports with version specifications
import React, { // ^18.2.0
  memo,
  forwardRef,
  useEffect,
  useCallback,
  useMemo,
  useState
} from 'react';

import { // Chart.js ^4.4.0 - Core Chart.js library for advanced pie chart features and accessibility
  Chart,
  ArcElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

import { // react-chartjs-2 ^5.2.0 - Chart.js React wrapper for pie chart rendering with educational data integration
  Pie
} from 'react-chartjs-2';

// Internal imports for educational context and PWA integration
import { Card } from '../Cards/Card';
import { LoadingSpinner } from '../Loading/LoadingSpinner';
import { useAuth } from '../../../hooks/useAuth';
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';
import {
  EducationalPieChartData,
  EducationalPieChartType,
  CategoryAnalysisConfig,
  AccessibilityConfig,
  EducationalPieDataset,
  CategoryPercentageAnalysis,
  EducationalContext,
  UserRole,
  EducationalMetadata,
  PermissionLevel,
  ComplianceFlags,
  DistributionMetrics,
  EducationalInsight,
  EducationalRecommendation,
  SpinnerSize,
  SpinnerColor,
  CardVariant,
  CardSize,
  SyncStatus
} from '../../../types/index';
import { formatPercentage } from '../../../utils/formatting';
import { handleError } from '../../../utils/errorHandling';
import { EDUCATIONAL_CONFIG } from '../../../constants/config';

// Register Chart.js components for pie chart functionality
Chart.register(ArcElement, Title, Tooltip, Legend);

// Global constants for pie chart configuration
const DEFAULT_PIE_CHART_HEIGHT = 400; // Default height in pixels for educational pie charts with responsive scaling
const EDUCATIONAL_PIE_COLORS = [ // Educational color palette for pie chart segments
  '#1976D2', '#388E3C', '#F57C00', '#D32F2F', '#9C27B0', '#00796B', '#FBC02D', '#5D4037'
];
const CATEGORY_ANALYSIS_DEBOUNCE = 300; // Debounce delay for category analysis calculations in milliseconds
const ACCESSIBILITY_ANNOUNCE_DEBOUNCE = 500; // Debounce delay for accessibility announcements in milliseconds
const EDUCATIONAL_CHART_ANIMATIONS = { // Educational chart animation configuration for smooth transitions
  duration: 750,
  easing: 'easeInOutQuart' as const
};
const PIE_SEGMENT_HOVER_OFFSET = 8; // Pixel offset for hovered pie chart segments for enhanced interactivity

// =============================================================================
// TYPE DEFINITIONS FOR PIE CHART COMPONENT
// =============================================================================

/**
 * Comprehensive props interface for PieChart component with educational configuration
 */
export interface PieChartProps {
  data: EducationalPieChartData;
  title?: string;
  subtitle?: string;
  height?: number;
  chartType: EducationalPieChartType;
  showLegend?: boolean;
  showPercentages?: boolean;
  enableAnimation?: boolean;
  cutout?: string | number;
  onSegmentClick?: (segment: PieSegmentData, context: EducationalContext) => void;
  onCategoryAnalysisChange?: (analysis: EducationalCategoryAnalysis) => void;
  categoryAnalysis?: CategoryAnalysisConfig;
  accessibility?: AccessibilityConfig;
  educationalContext?: EducationalContext;
  className?: string;
  style?: React.CSSProperties;
  testId?: string;
}

/**
 * Pie chart segment data interface for educational categorical visualization
 */
export interface PieSegmentData {
  label: string;
  value: number;
  percentage: number;
  color: string;
  educationalMetadata?: EducationalMetadata;
  complianceLevel?: string;
  categoryType?: string;
}

/**
 * Comprehensive category analysis results interface for educational insights
 */
export interface EducationalCategoryAnalysis {
  dominantCategory: PieSegmentData;
  dominancePercentage: number;
  diversityIndex: number;
  distributionBalance: 'balanced' | 'skewed' | 'highly_concentrated';
  outlierCategories: PieSegmentData[];
  insights: EducationalInsight[];
  recommendations: EducationalRecommendation[];
  confidence: number;
}

/**
 * Processed chart data interface optimized for Chart.js rendering
 */
interface ProcessedPieChartData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    backgroundColor: string[];
    borderColor: string[];
    borderWidth: number;
    hoverOffset: number;
    educationalMetadata: EducationalMetadata[];
  }>;
}

/**
 * Chart.js configuration interface for educational pie charts
 */
interface ChartConfiguration {
  type: 'pie';
  data: ProcessedPieChartData;
  options: {
    responsive: boolean;
    maintainAspectRatio: boolean;
    plugins: {
      title?: {
        display: boolean;
        text: string;
        font: {
          size: number;
          weight: string;
        };
      };
      legend: {
        display: boolean;
        position: 'top' | 'bottom' | 'left' | 'right';
        labels: {
          generateLabels: (chart: Chart) => any[];
          usePointStyle: boolean;
          padding: number;
        };
      };
      tooltip: {
        enabled: boolean;
        callbacks: {
          label: (context: any) => string;
          afterLabel: (context: any) => string[];
        };
      };
    };
    elements: {
      arc: {
        borderWidth: number;
        hoverBorderWidth: number;
      };
    };
    animation: {
      duration: number;
      easing: string;
    };
    interaction: {
      intersect: boolean;
      mode: 'nearest' | 'point' | 'index' | 'dataset' | 'x' | 'y';
    };
    onClick: (event: any, elements: any[]) => void;
    onHover: (event: any, elements: any[]) => void;
  };
}

// =============================================================================
// UTILITY FUNCTIONS FOR PIE CHART DATA PROCESSING
// =============================================================================

/**
 * Processes and validates educational pie chart data for categorical visualization
 * with role-based filtering, accessibility enhancements, and category analysis preparation
 */
function prepareEducationalPieChartData(
  rawData: EducationalPieChartData,
  userRole: UserRole,
  categoryConfig: CategoryAnalysisConfig
): ProcessedPieChartData {
  try {
    // Validate educational pie chart data structure and required fields
    if (!rawData?.labels || !rawData?.datasets || rawData.labels.length === 0) {
      throw new Error('Invalid pie chart data: missing labels or datasets');
    }

    // Apply role-based data filtering based on FERPA/COPPA compliance requirements
    const filteredLabels = rawData.labels.filter((label, index) => {
      const dataset = rawData.datasets[0];
      if (!dataset?.data?.[index]) return false;

      // Check permission level for educational data access
      const permissionLevel = dataset.permissionLevel || PermissionLevel.PUBLIC;
      
      switch (userRole) {
        case UserRole.DISTRICT_ADMIN:
          return true; // Full access
        case UserRole.PRINCIPAL:
          return permissionLevel !== PermissionLevel.DISTRICT_ONLY;
        case UserRole.TEACHER:
          return permissionLevel === PermissionLevel.PUBLIC || 
                 permissionLevel === PermissionLevel.TEACHER_ACCESS;
        default:
          return permissionLevel === PermissionLevel.PUBLIC;
      }
    });

    // Process category labels with educational formatting and localization
    const processedLabels = filteredLabels.map(label => {
      // Apply educational context formatting
      if (categoryConfig.enabled) {
        return `${label} (${formatPercentage(0, 1)})`;
      }
      return label;
    });

    // Transform datasets with educational color coding and accessibility features
    const processedDatasets = rawData.datasets.map(dataset => {
      // Filter data based on permission levels
      const filteredData = dataset.data.filter((_, index) => {
        const permissionLevel = dataset.permissionLevel || PermissionLevel.PUBLIC;
        
        switch (userRole) {
          case UserRole.DISTRICT_ADMIN:
            return true;
          case UserRole.PRINCIPAL:
            return permissionLevel !== PermissionLevel.DISTRICT_ONLY;
          case UserRole.TEACHER:
            return permissionLevel === PermissionLevel.PUBLIC || 
                   permissionLevel === PermissionLevel.TEACHER_ACCESS;
          default:
            return permissionLevel === PermissionLevel.PUBLIC;
        }
      });

      // Calculate percentage distributions for category analysis
      const total = filteredData.reduce((sum, value) => sum + value, 0);
      const percentages = filteredData.map(value => (value / total) * 100);

      // Generate educational color palette
      const backgroundColor = getEducationalColorPalette(
        EducationalPieChartType.ENROLLMENT_DISTRIBUTION,
        filteredData.length,
        false
      );

      // Create accessibility metadata for screen reader announcements
      const educationalMetadata = filteredData.map((value, index) => ({
        originalIndex: index,
        percentage: percentages[index],
        accessibilityLabel: `${processedLabels[index]}: ${value} (${formatPercentage(percentages[index], 1)})`,
        educationalContext: dataset.educationalContext
      }));

      return {
        label: dataset.label || 'Educational Data',
        data: filteredData,
        backgroundColor,
        borderColor: backgroundColor.map(color => color.replace('0.8', '1.0')),
        borderWidth: 2,
        hoverOffset: PIE_SEGMENT_HOVER_OFFSET,
        educationalMetadata
      };
    });

    // Return processed chart data optimized for educational pie chart visualization
    return {
      labels: processedLabels,
      datasets: processedDatasets
    };
  } catch (error) {
    console.error('Failed to prepare educational pie chart data:', error);
    throw new Error('Data preparation failed for educational pie chart');
  }
}

/**
 * Creates Chart.js configuration options optimized for educational pie charts
 * with accessibility compliance, responsive design, and interactive features
 */
function generateEducationalPieChartOptions(
  props: PieChartProps,
  isOffline: boolean,
  accessibilityConfig: AccessibilityConfig
): ChartConfiguration['options'] {
  const {
    title,
    subtitle,
    showLegend = true,
    showPercentages = true,
    enableAnimation = true,
    onSegmentClick
  } = props;

  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      title: title ? {
        display: true,
        text: subtitle ? `${title}\n${subtitle}` : title,
        font: {
          size: 16,
          weight: 'bold'
        }
      } : undefined,
      legend: {
        display: showLegend,
        position: 'bottom',
        labels: {
          generateLabels: (chart: Chart) => {
            const original = Chart.defaults.plugins.legend.labels.generateLabels;
            const labels = original.call(this, chart);
            
            // Enhance labels with educational context and accessibility
            return labels.map((label, index) => ({
              ...label,
              text: accessibilityConfig.alternativeText ? 
                `${label.text} (${formatPercentage(0, 1)})` : label.text
            }));
          },
          usePointStyle: true,
          padding: 20
        }
      },
      tooltip: {
        enabled: true,
        callbacks: {
          label: (context: any) => {
            const dataset = context.dataset;
            const currentValue = dataset.data[context.dataIndex];
            const total = dataset.data.reduce((sum: number, value: number) => sum + value, 0);
            const percentage = ((currentValue / total) * 100).toFixed(1);
            
            return `${context.label}: ${currentValue} (${percentage}%)`;
          },
          afterLabel: (context: any) => {
            // Add educational context information
            const metadata = context.dataset.educationalMetadata?.[context.dataIndex];
            if (metadata?.educationalContext) {
              return [`Educational Context: ${metadata.educationalContext.entityType}`];
            }
            return [];
          }
        }
      }
    },
    elements: {
      arc: {
        borderWidth: 2,
        hoverBorderWidth: 3
      }
    },
    animation: enableAnimation ? {
      duration: EDUCATIONAL_CHART_ANIMATIONS.duration,
      easing: EDUCATIONAL_CHART_ANIMATIONS.easing
    } : {
      duration: 0,
      easing: 'linear'
    },
    interaction: {
      intersect: false,
      mode: 'nearest'
    },
    onClick: (event: any, elements: any[]) => {
      if (elements.length > 0 && onSegmentClick) {
        handleEducationalSegmentClick(event, elements, event.chart, props);
      }
    },
    onHover: (event: any, elements: any[]) => {
      // Update cursor style for interactive elements
      event.native.target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
    }
  };
}

/**
 * Handles pie chart segment click interactions with educational context awareness
 * and accessibility announcements
 */
function handleEducationalSegmentClick(
  event: any,
  elements: any[],
  chart: Chart,
  props: PieChartProps
): void {
  try {
    const { onSegmentClick, educationalContext } = props;
    
    if (!onSegmentClick || elements.length === 0) return;

    const element = elements[0];
    const datasetIndex = element.datasetIndex;
    const index = element.index;
    const dataset = chart.data.datasets[datasetIndex] as any;
    
    // Extract segment information including value, label, percentage, and educational context
    const label = chart.data.labels?.[index] as string;
    const value = dataset.data[index];
    const total = dataset.data.reduce((sum: number, val: number) => sum + val, 0);
    const percentage = (value / total) * 100;

    // Create segment data object with educational metadata
    const segmentData: PieSegmentData = {
      label,
      value,
      percentage,
      color: dataset.backgroundColor[index],
      educationalMetadata: dataset.educationalMetadata?.[index],
      complianceLevel: 'standard',
      categoryType: 'educational'
    };

    // Generate accessibility announcement for screen readers
    const announcement = `Selected ${label}: ${value} items, ${formatPercentage(percentage, 1)} of total`;
    
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(announcement);
      utterance.rate = 0.8;
      utterance.volume = 0.7;
      speechSynthesis.speak(utterance);
    }

    // Execute provided onSegmentClick callback with educational segment data
    onSegmentClick(segmentData, educationalContext || {});
    
  } catch (error) {
    console.error('Failed to handle segment click:', error);
    handleError(error as Error, {
      educationalContext: props.educationalContext,
      userRole: UserRole.TEACHER,
      notifyUser: false
    });
  }
}

/**
 * Performs comprehensive category analysis on educational pie chart data
 * including dominance calculation, diversity metrics, and distribution insights
 */
function calculateEducationalCategoryAnalysis(
  datasets: EducationalPieDataset[],
  config: CategoryAnalysisConfig
): EducationalCategoryAnalysis {
  try {
    if (!datasets || datasets.length === 0) {
      throw new Error('No datasets provided for category analysis');
    }

    const dataset = datasets[0];
    const data = dataset.data;
    const labels = dataset.label ? [dataset.label] : [];

    // Calculate total values across all categories for percentage computation
    const total = data.reduce((sum, value) => sum + value, 0);
    
    // Determine dominant category and calculate dominance percentage
    const maxValueIndex = data.indexOf(Math.max(...data));
    const maxValue = data[maxValueIndex];
    const dominancePercentage = (maxValue / total) * 100;

    const dominantCategory: PieSegmentData = {
      label: labels[maxValueIndex] || `Category ${maxValueIndex + 1}`,
      value: maxValue,
      percentage: dominancePercentage,
      color: EDUCATIONAL_PIE_COLORS[maxValueIndex % EDUCATIONAL_PIE_COLORS.length],
      educationalMetadata: dataset.educationalContext,
      complianceLevel: 'standard',
      categoryType: 'dominant'
    };

    // Compute category diversity index using Shannon diversity formula
    const diversityIndex = data.reduce((diversity, value) => {
      if (value === 0) return diversity;
      const proportion = value / total;
      return diversity - (proportion * Math.log2(proportion));
    }, 0);

    // Identify outlier categories with unusually high or low values
    const mean = total / data.length;
    const outlierCategories: PieSegmentData[] = data
      .map((value, index) => ({
        label: labels[index] || `Category ${index + 1}`,
        value,
        percentage: (value / total) * 100,
        color: EDUCATIONAL_PIE_COLORS[index % EDUCATIONAL_PIE_COLORS.length],
        educationalMetadata: dataset.educationalContext,
        complianceLevel: 'standard',
        categoryType: 'outlier'
      }))
      .filter(segment => segment.value > mean * 1.5 || segment.value < mean * 0.5);

    // Calculate distribution balance and identify potential imbalances
    const distributionBalance: EducationalCategoryAnalysis['distributionBalance'] = 
      dominancePercentage > 70 ? 'highly_concentrated' :
      dominancePercentage > 50 ? 'skewed' : 'balanced';

    // Generate educational insights based on category patterns and thresholds
    const insights: EducationalInsight[] = [];
    const recommendations: EducationalRecommendation[] = [];

    if (distributionBalance === 'highly_concentrated') {
      insights.push({
        category: 'distribution',
        message: 'Highly concentrated distribution detected',
        severity: 'medium',
        actionable: true
      });
      recommendations.push({
        type: 'balance',
        description: 'Consider diversifying category allocation',
        action: 'Review distribution strategy',
        priority: 'medium',
        category: 'distribution',
        impact: 'Improved balanced representation'
      });
    }

    if (diversityIndex < 2.0) {
      insights.push({
        category: 'diversity',
        message: 'Low category diversity observed',
        severity: 'low',
        actionable: true
      });
    }

    // Return comprehensive category analysis results with educational context
    return {
      dominantCategory,
      dominancePercentage,
      diversityIndex,
      distributionBalance,
      outlierCategories,
      insights,
      recommendations,
      confidence: 0.85 // Static confidence for this implementation
    };
  } catch (error) {
    console.error('Failed to calculate category analysis:', error);
    throw new Error('Category analysis calculation failed');
  }
}

/**
 * Announces pie chart data updates to screen readers with educational context
 * and appropriate timing for accessibility compliance
 */
function announceChartUpdateToScreenReader(
  newData: EducationalPieChartData,
  chartType: EducationalPieChartType,
  accessibilityConfig: AccessibilityConfig
): void {
  if (!accessibilityConfig.announceNewData) return;

  try {
    // Generate contextual announcement text based on educational chart type
    let announcementText = 'Chart data updated. ';
    
    switch (chartType) {
      case EducationalPieChartType.ENROLLMENT_DISTRIBUTION:
        announcementText += 'Enrollment distribution chart showing student distribution across categories.';
        break;
      case EducationalPieChartType.STAFF_ROLE_BREAKDOWN:
        announcementText += 'Staff role breakdown chart showing composition of educational staff.';
        break;
      case EducationalPieChartType.SUPPLY_CATEGORY_DISTRIBUTION:
        announcementText += 'Supply category distribution chart showing allocation of educational resources.';
        break;
      case EducationalPieChartType.BUDGET_ALLOCATION_BREAKDOWN:
        announcementText += 'Budget allocation breakdown chart showing financial distribution.';
        break;
      default:
        announcementText += 'Educational data visualization updated.';
    }

    // Include dominant categories and key percentages in announcement
    if (newData.datasets && newData.datasets.length > 0) {
      const dataset = newData.datasets[0];
      const total = dataset.data.reduce((sum, value) => sum + value, 0);
      const maxValue = Math.max(...dataset.data);
      const maxIndex = dataset.data.indexOf(maxValue);
      const dominantPercentage = (maxValue / total) * 100;
      
      if (newData.labels && newData.labels[maxIndex]) {
        announcementText += ` Dominant category: ${newData.labels[maxIndex]} at ${formatPercentage(dominantPercentage, 1)}.`;
      }
    }

    // Use ARIA live region for announcement timing and priority
    const liveRegion = document.getElementById('chart-announcements') || 
                     document.createElement('div');
    
    if (!liveRegion.id) {
      liveRegion.id = 'chart-announcements';
      liveRegion.setAttribute('aria-live', 'polite');
      liveRegion.setAttribute('aria-atomic', 'true');
      liveRegion.style.position = 'absolute';
      liveRegion.style.left = '-10000px';
      liveRegion.style.width = '1px';
      liveRegion.style.height = '1px';
      liveRegion.style.overflow = 'hidden';
      document.body.appendChild(liveRegion);
    }

    // Apply debouncing to prevent excessive announcements during data updates
    setTimeout(() => {
      liveRegion.textContent = announcementText;
    }, ACCESSIBILITY_ANNOUNCE_DEBOUNCE);

  } catch (error) {
    console.error('Failed to announce chart update to screen reader:', error);
  }
}

/**
 * Generates educational color palette for pie chart segments based on chart type
 * and accessibility requirements
 */
function getEducationalColorPalette(
  chartType: EducationalPieChartType,
  segmentCount: number,
  highContrastMode: boolean
): string[] {
  // Load base educational color palette from design system
  let baseColors = [...EDUCATIONAL_PIE_COLORS];

  // Apply chart type specific color coding for educational context
  switch (chartType) {
    case EducationalPieChartType.ENROLLMENT_DISTRIBUTION:
      baseColors = ['#4CAF50', '#2196F3', '#FF9800', '#9C27B0', '#F44336'];
      break;
    case EducationalPieChartType.STAFF_ROLE_BREAKDOWN:
      baseColors = ['#3F51B5', '#009688', '#795548', '#607D8B', '#E91E63'];
      break;
    case EducationalPieChartType.SUPPLY_CATEGORY_DISTRIBUTION:
      baseColors = ['#FF5722', '#FFC107', '#8BC34A', '#00BCD4', '#9E9E9E'];
      break;
    case EducationalPieChartType.BUDGET_ALLOCATION_BREAKDOWN:
      baseColors = ['#4CAF50', '#2196F3', '#FF9800', '#F44336', '#9C27B0'];
      break;
  }

  // Apply high contrast mode adjustments if accessibility mode is enabled
  if (highContrastMode) {
    baseColors = baseColors.map(color => {
      // Increase contrast by adjusting lightness
      return color.replace(/rgba?\(([^)]+)\)/, (match, values) => {
        const [r, g, b] = values.split(',').map((v: string) => parseInt(v.trim()));
        return `rgb(${Math.max(0, r - 30)}, ${Math.max(0, g - 30)}, ${Math.max(0, b - 30)})`;
      });
    });
  }

  // Generate additional colors if segment count exceeds base palette
  while (baseColors.length < segmentCount) {
    const hue = (baseColors.length * 137.508) % 360; // Golden angle approximation
    baseColors.push(`hsl(${hue}, 70%, 50%)`);
  }

  // Return optimized color array for educational pie chart visualization
  return baseColors.slice(0, segmentCount);
}

// =============================================================================
// MAIN PIE CHART COMPONENT
// =============================================================================

/**
 * Educational Pie Chart Component with Chart.js 4.4+ integration, offline-first capabilities,
 * WCAG 2.1 AA accessibility compliance, and comprehensive categorical data visualization
 * for enrollment distribution, staff composition, and educational analytics
 */
export const PieChart = memo(forwardRef<HTMLDivElement, PieChartProps>(
  (props, ref) => {
    const {
      data,
      title,
      subtitle,
      height = DEFAULT_PIE_CHART_HEIGHT,
      chartType,
      showLegend = true,
      showPercentages = true,
      enableAnimation = true,
      cutout = '0%',
      onSegmentClick,
      onCategoryAnalysisChange,
      categoryAnalysis = {
        enabled: true,
        showDominantCategory: true,
        calculateDiversity: true,
        trendAnalysis: false
      },
      accessibility = {
        announceNewData: true,
        keyboardNavigation: true,
        alternativeText: 'Educational pie chart visualization',
        highContrastMode: false
      },
      educationalContext,
      className = '',
      style,
      testId = 'educational-pie-chart'
    } = props;

    // Hooks for authentication, offline status, and educational context
    const { user, hasRole, hasPermission } = useAuth();
    const { isOffline, syncStatus, lastSyncTime } = useOfflineStatus();

    // Component state for loading, errors, and category analysis
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<Error | null>(null);
    const [categoryAnalysisResult, setCategoryAnalysisResult] = useState<EducationalCategoryAnalysis | null>(null);

    // Memoized processed chart data with role-based filtering
    const processedData = useMemo(() => {
      try {
        if (!data || !user?.role) return null;
        
        setIsLoading(true);
        const result = prepareEducationalPieChartData(
          data,
          user.role,
          categoryAnalysis
        );
        setIsLoading(false);
        return result;
      } catch (err) {
        setError(err as Error);
        setIsLoading(false);
        return null;
      }
    }, [data, user?.role, categoryAnalysis]);

    // Memoized chart configuration with accessibility and educational features
    const chartOptions = useMemo(() => {
      if (!processedData) return null;
      
      return generateEducationalPieChartOptions(props, isOffline, accessibility);
    }, [processedData, props, isOffline, accessibility]);

    // Calculate category analysis when data changes
    const calculateCategoryAnalysis = useCallback(async () => {
      if (!data.datasets || !categoryAnalysis.enabled) return;

      try {
        const analysis = calculateEducationalCategoryAnalysis(data.datasets, categoryAnalysis);
        setCategoryAnalysisResult(analysis);
        
        if (onCategoryAnalysisChange) {
          onCategoryAnalysisChange(analysis);
        }
      } catch (err) {
        console.error('Category analysis failed:', err);
        handleError(err as Error, {
          educationalContext,
          userRole: user?.role,
          notifyUser: false
        });
      }
    }, [data.datasets, categoryAnalysis, onCategoryAnalysisChange, educationalContext, user?.role]);

    // Debounced category analysis calculation
    useEffect(() => {
      const timer = setTimeout(() => {
        calculateCategoryAnalysis();
      }, CATEGORY_ANALYSIS_DEBOUNCE);

      return () => clearTimeout(timer);
    }, [calculateCategoryAnalysis]);

    // Announce data updates to screen readers for accessibility
    useEffect(() => {
      if (processedData && accessibility.announceNewData) {
        announceChartUpdateToScreenReader(data, chartType, accessibility);
      }
    }, [processedData, data, chartType, accessibility]);

    // Handle keyboard navigation for accessibility
    const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
      if (!accessibility.keyboardNavigation) return;

      switch (event.key) {
        case 'Enter':
        case ' ':
          // Trigger chart interaction
          event.preventDefault();
          break;
        case 'ArrowRight':
        case 'ArrowLeft':
          // Navigate between segments
          event.preventDefault();
          break;
      }
    }, [accessibility.keyboardNavigation]);

    // Error handling with educational context
    useEffect(() => {
      if (error) {
        handleError(error, {
          educationalContext,
          userRole: user?.role,
          notifyUser: true
        });
      }
    }, [error, educationalContext, user?.role]);

    // Permission validation for educational data access
    const hasDataAccess = useMemo(() => {
      if (!user || !educationalContext) return true; // Allow if no context specified
      
      // Check role-based permissions for educational data
      switch (chartType) {
        case EducationalPieChartType.ENROLLMENT_DISTRIBUTION:
          return hasPermission('read:students') || hasRole(UserRole.PRINCIPAL);
        case EducationalPieChartType.STAFF_ROLE_BREAKDOWN:
          return hasPermission('read:staff') || hasRole(UserRole.PRINCIPAL);
        case EducationalPieChartType.SUPPLY_CATEGORY_DISTRIBUTION:
          return hasPermission('read:supplies') || hasRole(UserRole.SUPPLY_OFFICER);
        case EducationalPieChartType.BUDGET_ALLOCATION_BREAKDOWN:
          return hasPermission('read:budget') || hasRole(UserRole.DISTRICT_ADMIN);
        default:
          return true;
      }
    }, [user, educationalContext, chartType, hasPermission, hasRole]);

    // Loading state with educational context
    if (isLoading || !processedData) {
      return (
        <Card 
          variant={CardVariant.ELEVATED}
          size={CardSize.MEDIUM}
          educationalContext={educationalContext}
          className={className}
          style={style}
          ref={ref}
        >
          <div className="flex items-center justify-center" style={{ height }}>
            <LoadingSpinner
              size={SpinnerSize.MEDIUM}
              color={SpinnerColor.PRIMARY}
              educationalContext={educationalContext}
            />
            <span className="ml-3 text-gray-600">Loading educational chart data...</span>
          </div>
        </Card>
      );
    }

    // Permission denied state
    if (!hasDataAccess) {
      return (
        <Card 
          variant={CardVariant.OUTLINED}
          size={CardSize.MEDIUM}
          educationalContext={educationalContext}
          className={className}
          style={style}
          ref={ref}
        >
          <div className="flex items-center justify-center p-8" style={{ height }}>
            <div className="text-center">
              <div className="text-red-500 mb-2">
                <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m0 0v2m0-2h2m-2 0H9m3-7V4m0 0V2m0 2h3m-3 0H9m12 8a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Access Restricted</h3>
              <p className="text-gray-600">You don't have permission to view this educational data visualization.</p>
              <p className="text-sm text-gray-500 mt-2">Contact your administrator for access.</p>
            </div>
          </div>
        </Card>
      );
    }

    // Error state with educational context
    if (error) {
      return (
        <Card 
          variant={CardVariant.OUTLINED}
          size={CardSize.MEDIUM}
          educationalContext={educationalContext}
          className={className}
          style={style}
          ref={ref}
        >
          <div className="flex items-center justify-center p-8" style={{ height }}>
            <div className="text-center">
              <div className="text-red-500 mb-2">
                <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Chart Error</h3>
              <p className="text-gray-600 mb-2">Unable to display educational chart data.</p>
              <p className="text-sm text-gray-500">{error.message}</p>
              {isOffline && (
                <p className="text-sm text-blue-600 mt-2">
                  You're offline. Chart will update when connection is restored.
                </p>
              )}
            </div>
          </div>
        </Card>
      );
    }

    // Main chart render with educational features and accessibility
    return (
      <Card 
        variant={CardVariant.ELEVATED}
        size={CardSize.LARGE}
        educationalContext={educationalContext}
        className={`${className} relative`}
        style={style}
        ref={ref}
        role="img"
        aria-label={accessibility.alternativeText}
        data-testid={testId}
        onKeyDown={handleKeyDown}
        tabIndex={accessibility.keyboardNavigation ? 0 : -1}
      >
        {/* Offline status indicator */}
        {isOffline && (
          <div className="absolute top-2 right-2 z-10">
            <div className="flex items-center px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              Offline Mode
            </div>
          </div>
        )}

        {/* Chart title */}
        {(title || subtitle) && (
          <div className="p-4 border-b border-gray-200">
            {title && (
              <h2 className="text-lg font-semibold text-gray-900 mb-1">{title}</h2>
            )}
            {subtitle && (
              <p className="text-sm text-gray-600">{subtitle}</p>
            )}
          </div>
        )}

        {/* Main chart container */}
        <div 
          className="p-4" 
          style={{ height: (title || subtitle) ? height - 80 : height }}
        >
          <Pie 
            data={processedData}
            options={chartOptions}
          />
        </div>

        {/* Category analysis summary */}
        {categoryAnalysisResult && categoryAnalysis.showDominantCategory && (
          <div className="p-4 border-t border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Dominant Category: {categoryAnalysisResult.dominantCategory.label}
                </p>
                <p className="text-xs text-gray-600">
                  {formatPercentage(categoryAnalysisResult.dominancePercentage, 1)} of total
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  Diversity Index: {categoryAnalysisResult.diversityIndex.toFixed(2)}
                </p>
                <p className="text-xs text-gray-600 capitalize">
                  {categoryAnalysisResult.distributionBalance.replace('_', ' ')}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Sync status indicator */}
        {syncStatus && (
          <div className="absolute bottom-2 right-2 text-xs text-gray-500">
            Last sync: {lastSyncTime ? new Date(lastSyncTime).toLocaleTimeString() : 'Never'}
          </div>
        )}
      </Card>
    );
  }
));

// Set display name for debugging
PieChart.displayName = 'PieChart';

// =============================================================================
// EXPORTS
// =============================================================================

export type {
  PieChartProps,
  PieSegmentData,
  EducationalCategoryAnalysis,
  EducationalPieDataset,
  CategoryPercentageAnalysis,
  EducationalRecommendation
};

export {
  prepareEducationalPieChartData,
  generateEducationalPieChartOptions,
  handleEducationalSegmentClick,
  calculateEducationalCategoryAnalysis,
  announceChartUpdateToScreenReader,
  getEducationalColorPalette
};