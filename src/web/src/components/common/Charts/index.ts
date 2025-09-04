/**
 * @fileoverview Central index file for educational chart components in the School Management System PWA
 * @description Provides unified exports for all Chart.js 4.4+ based chart components including BarChart,
 * LineChart, PieChart, DoughnutChart, and RadarChart with their associated TypeScript interfaces,
 * educational data types, and configuration objects. Implements comprehensive offline-first chart
 * visualization capabilities, WCAG 2.1 AA accessibility compliance, role-based data access
 * (FERPA/COPPA compliant), and educational-specific data visualization patterns for enrollment
 * analytics, attendance tracking, performance monitoring, supply management, and infrastructure
 * assessment visualization.
 * 
 * @version 4.4.0 // Chart.js version used across all educational chart components
 * @author School Management System Development Team
 * @since 2024
 * 
 * Features:
 * - Offline-first chart visualization with IndexedDB caching
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * - Role-based data access control (Principal, Teacher, Supply Officer, District Admin)
 * - FERPA/COPPA compliant student data visualization
 * - Progressive Web App optimized chart components
 * - Educational-specific chart types and analysis tools
 * - Multi-dimensional data visualization for skill assessments
 * - Real-time sync capabilities with conflict resolution
 * - Cross-platform compatibility (mobile-first design)
 * - High contrast mode and keyboard navigation support
 */

// =============================================================================
// CHART COMPONENTS EXPORTS
// =============================================================================

/**
 * Educational bar chart component for categorical data visualization including
 * enrollment by grade, attendance rates, performance distributions, supply
 * utilization, and infrastructure condition assessments.
 * 
 * Features:
 * - Chart.js 4.4+ integration with educational styling
 * - Offline-first data caching and visualization
 * - Role-based access control with FERPA compliance
 * - WCAG 2.1 AA accessibility with screen reader support
 * - Statistical analysis with insights and recommendations
 * - Touch-friendly interactions for mobile devices
 * - High contrast mode support
 * - Real-time data updates with sync status indicators
 */
export { BarChart } from './BarChart';

/**
 * Educational line chart component for time-series data visualization including
 * enrollment trends, attendance patterns, academic performance progression,
 * and supply usage analytics.
 * 
 * Features:
 * - Advanced time-series visualization with trend analysis
 * - Educational trend forecasting and insights
 * - Offline-first operation with background sync
 * - Interactive data point selection and drill-down
 * - WCAG 2.1 AA compliant with keyboard navigation
 * - Role-based data filtering for privacy compliance
 * - Mobile-optimized touch interactions
 * - Customizable date ranges and time periods
 */
export { LineChart } from './LineChart';

/**
 * Educational pie chart component for categorical distribution visualization
 * including enrollment distribution, staff role composition, supply category
 * allocation, and budget breakdown analysis.
 * 
 * Features:
 * - Interactive segment selection with detailed analytics
 * - Educational category analysis with diversity index
 * - Offline-first visualization with cached data
 * - WCAG 2.1 AA accessibility compliance
 * - Role-based data masking for privacy protection
 * - Touch-friendly segment interactions
 * - Screen reader compatible with segment announcements
 * - Educational insights and actionable recommendations
 */
export { PieChart } from './PieChart';

/**
 * Educational doughnut chart component for categorical data with center metrics
 * display including enrollment totals, resource utilization rates, infrastructure
 * health scores, and staff composition analytics.
 * 
 * Features:
 * - Unique center metrics display for key performance indicators
 * - Educational categorical data visualization
 * - Configurable cutout percentage for center content
 * - Offline-first operation with data persistence
 * - WCAG 2.1 AA accessibility with center metrics narration
 * - Role-based access control with data filtering
 * - Mobile-optimized layout with responsive center metrics
 * - Real-time metrics updates with sync indicators
 */
export { DoughnutChart } from './DoughnutChart';

/**
 * Educational radar chart component for multi-dimensional data visualization
 * including student skill assessments, staff competency profiles, school
 * performance metrics, and comparative school analysis.
 * 
 * Features:
 * - Advanced multi-dimensional educational data visualization
 * - Comprehensive profile analysis with strengths/weaknesses identification
 * - Educational benchmarking and comparative analysis
 * - Offline-first operation with complex data caching
 * - WCAG 2.1 AA accessibility with dimension announcements
 * - Role-based profile access with FERPA/COPPA compliance
 * - Interactive dimension selection and detailed insights
 * - Educational recommendations based on profile analysis
 */
export { RadarChart } from './RadarChart';

// =============================================================================
// PROPS INTERFACES EXPORTS
// =============================================================================

/**
 * TypeScript props interface for BarChart component with educational categorical
 * context and accessibility support.
 * 
 * @interface BarChartProps
 * @property {EducationalChartData} data - Structured educational chart data with metadata
 * @property {string} title - Chart title for accessibility and display
 * @property {string} [subtitle] - Optional chart subtitle for additional context
 * @property {number} [height] - Chart height in pixels (default: 400)
 * @property {EducationalChartType} chartType - Specific educational chart type for analytics
 * @property {AccessibilityConfig} [accessibility] - WCAG 2.1 AA accessibility configuration
 * @property {boolean} [loading] - Loading state for data fetching
 * @property {string} [error] - Error message for display
 * @property {Function} [onBarClick] - Click handler for bar interactions
 * @property {SyncStatus} [syncStatus] - Current data synchronization status
 */
export type { BarChartProps } from './BarChart';

/**
 * TypeScript props interface for LineChart component with comprehensive educational
 * configuration and accessibility options.
 * 
 * @interface LineChartProps
 * @property {EducationalTimeSeriesData} data - Time-series educational data structure
 * @property {string} title - Chart title with educational context
 * @property {EducationalLineChartType} [chartType] - Specific line chart type for educational analytics
 * @property {TrendAnalysisConfig} [trendAnalysis] - Configuration for trend analysis features
 * @property {AccessibilityConfig} [accessibility] - Comprehensive accessibility settings
 * @property {DateRange} [dateRange] - Time period for data visualization
 * @property {boolean} [showTrends] - Enable/disable trend line display
 * @property {Function} [onDataPointClick] - Handler for data point interactions
 * @property {SyncStatus} [syncStatus] - Data synchronization status indicator
 */
export type { LineChartProps } from './LineChart';

/**
 * TypeScript props interface for PieChart component with comprehensive educational
 * configuration and accessibility options.
 * 
 * @interface PieChartProps
 * @property {EducationalPieChartData} data - Categorical educational data for pie visualization
 * @property {string} title - Chart title with educational context
 * @property {EducationalPieChartType} [chartType] - Specific pie chart type for categorization
 * @property {CategoryAnalysisConfig} [categoryAnalysis] - Configuration for category analysis
 * @property {AccessibilityConfig} [accessibility] - WCAG 2.1 AA accessibility settings
 * @property {Function} [onSegmentClick] - Handler for pie segment interactions
 * @property {boolean} [showLegend] - Control legend display
 * @property {SyncStatus} [syncStatus] - Data synchronization status
 */
export type { PieChartProps } from './PieChart';

/**
 * TypeScript props interface for DoughnutChart component with educational
 * categorical context and center metrics configuration.
 * 
 * @interface DoughnutChartProps
 * @property {EducationalMetric[]} data - Array of educational metrics for visualization
 * @property {string} title - Chart title with educational context
 * @property {CenterMetricsConfig} [centerMetrics] - Configuration for center metrics display
 * @property {string | number} [cutout] - Cutout percentage for doughnut hole
 * @property {AccessibilityConfig} [accessibility] - Accessibility configuration
 * @property {Function} [onSegmentClick] - Handler for segment interactions
 * @property {boolean} [showLabels] - Control label display
 * @property {SyncStatus} [syncStatus] - Data synchronization status
 */
export type { DoughnutChartProps } from './DoughnutChart';

/**
 * TypeScript props interface for RadarChart component with comprehensive
 * educational configuration and accessibility options.
 * 
 * @interface RadarChartProps
 * @property {EducationalRadarChartData} data - Multi-dimensional educational data
 * @property {string} title - Chart title with educational context
 * @property {EducationalRadarChartType} [chartType] - Specific radar chart type
 * @property {ProfileAnalysisConfig} [profileAnalysis] - Configuration for profile analysis
 * @property {AccessibilityConfig} [accessibility] - Comprehensive accessibility settings
 * @property {Function} [onDimensionClick] - Handler for dimension interactions
 * @property {ScaleConfig} [scaleConfig] - Scale configuration for radar dimensions
 * @property {SyncStatus} [syncStatus] - Data synchronization status
 */
export type { RadarChartProps } from './RadarChart';

// =============================================================================
// DATA INTERFACES EXPORTS
// =============================================================================

/**
 * Educational chart data interface with metadata, sync status, and compliance
 * information for bar and categorical chart types.
 * 
 * @interface EducationalChartData
 * @property {string[]} labels - Category labels for chart axes
 * @property {EducationalDataset[]} datasets - Array of educational data sets
 * @property {ChartMetadata} [metadata] - Educational context and compliance metadata
 * @property {SyncStatus} [syncStatus] - Current synchronization status
 * @property {string} [schoolId] - School identifier for data ownership
 * @property {string} [academicYear] - Academic year for temporal data context
 * @property {DataSource} [dataSource] - Source of the educational data
 * @property {PermissionLevel} [permissionLevel] - Required permission level for access
 */
export type { EducationalChartData } from './BarChart';

/**
 * Educational time-series data structure for line charts with trend analysis
 * and date range support.
 * 
 * @interface EducationalTimeSeriesData
 * @property {string[] | Date[]} labels - Time period labels or date objects
 * @property {EducationalTimeSeriesDataset[]} datasets - Time-series educational datasets
 * @property {DateRange} [dateRange] - Start and end dates for the data period
 * @property {EducationalTrendAnalysis} [trendAnalysis] - Comprehensive trend analysis results
 * @property {ChartMetadata} [metadata] - Educational context and compliance metadata
 * @property {SyncStatus} [syncStatus] - Current synchronization status
 * @property {TimeSeriesFrequency} [frequency] - Data frequency (daily, weekly, monthly)
 * @property {ForecastData} [forecast] - Predictive analytics for educational planning
 */
export type { EducationalTimeSeriesData } from './LineChart';

/**
 * Educational pie chart data interface for categorical distribution visualization
 * with comprehensive educational analytics support.
 * 
 * @interface EducationalPieChartData
 * @property {string[]} labels - Category labels for pie segments
 * @property {EducationalPieDataset[]} datasets - Pie chart educational datasets
 * @property {EducationalCategoryAnalysis} [categoryAnalysis] - Category analysis results
 * @property {ChartMetadata} [metadata] - Educational context and compliance metadata
 * @property {SyncStatus} [syncStatus] - Current synchronization status
 * @property {CategoryInsights} [insights] - Educational insights and recommendations
 * @property {DiversityMetrics} [diversity] - Category diversity analysis
 */
export type { EducationalPieChartData } from './PieChart';

/**
 * Educational metric interface for doughnut chart visualization with center
 * metrics display capabilities.
 * 
 * @interface EducationalMetric
 * @property {string} category - Metric category name
 * @property {number} value - Numerical value of the metric
 * @property {number} [percentage] - Percentage value for proportional display
 * @property {string} [color] - Custom color for the metric segment
 * @property {string} [description] - Detailed description for accessibility
 * @property {MetricTrend} [trend] - Trend information for the metric
 * @property {string} [unit] - Unit of measurement for the metric
 * @property {number} [target] - Target value for goal tracking
 */
export type { EducationalMetric } from './DoughnutChart';

/**
 * Educational radar chart data interface for multi-dimensional visualization
 * with comprehensive profile analysis capabilities.
 * 
 * @interface EducationalRadarChartData
 * @property {string[]} labels - Dimension labels for radar chart axes
 * @property {EducationalRadarDataset[]} datasets - Multi-dimensional datasets
 * @property {EducationalProfileAnalysis} [profileAnalysis] - Comprehensive profile analysis
 * @property {RadarScaleConfig} [scaleConfig] - Scale configuration for dimensions
 * @property {ChartMetadata} [metadata] - Educational context and compliance metadata
 * @property {SyncStatus} [syncStatus] - Current synchronization status
 * @property {BenchmarkData} [benchmarks] - Comparative benchmarking data
 * @property {ProfileInsights} [insights] - Educational insights and recommendations
 */
export type { EducationalRadarChartData } from './RadarChart';

// =============================================================================
// CHART TYPE ENUMERATIONS EXPORTS
// =============================================================================

/**
 * Educational bar chart type enumeration for categorizing different types of
 * categorical school management data visualization.
 * 
 * @enum EducationalChartType
 * @readonly
 * 
 * Available chart types:
 * - ENROLLMENT_BY_GRADE: Student enrollment distribution across grade levels
 * - ATTENDANCE_SUMMARY: Daily, weekly, or monthly attendance rate summaries
 * - PERFORMANCE_DISTRIBUTION: Academic performance across different metrics
 * - SUPPLY_UTILIZATION: Supply usage and allocation across categories
 * - INFRASTRUCTURE_CONDITION: Facility condition assessment across buildings
 */
export { EducationalChartType } from './BarChart';

/**
 * Educational line chart type enumeration for time-series data categorization.
 * 
 * @enum EducationalLineChartType
 * @readonly
 * 
 * Available time-series chart types:
 * - ENROLLMENT_TRENDS: Student enrollment patterns over time
 * - ATTENDANCE_PATTERNS: Attendance rate fluctuations and trends
 * - PERFORMANCE_PROGRESSION: Academic performance development over time
 * - SUPPLY_CONSUMPTION: Supply usage trends and forecasting
 * - INFRASTRUCTURE_MAINTENANCE: Facility condition changes over time
 */
export type { EducationalLineChartType } from './LineChart';

/**
 * Educational pie chart type enumeration for categorical distribution analysis.
 * 
 * @enum EducationalPieChartType
 * @readonly
 * 
 * Available categorical chart types:
 * - ENROLLMENT_DISTRIBUTION: Student distribution across categories
 * - STAFF_COMPOSITION: Staff role and department distribution
 * - SUPPLY_ALLOCATION: Supply distribution across departments/classes
 * - BUDGET_BREAKDOWN: Financial allocation across categories
 * - FACILITY_UTILIZATION: Space usage across different functions
 */
export type { EducationalPieChartType } from './PieChart';

/**
 * Educational radar chart type enumeration for multi-dimensional analysis.
 * 
 * @enum EducationalRadarChartType
 * @readonly
 * 
 * Available multi-dimensional chart types:
 * - STUDENT_SKILLS: Student skill assessment across multiple domains
 * - STAFF_COMPETENCIES: Staff competency evaluation across areas
 * - SCHOOL_PERFORMANCE: Comprehensive school performance metrics
 * - INFRASTRUCTURE_HEALTH: Multi-dimensional facility assessment
 * - COMPARATIVE_ANALYSIS: Cross-school or cross-time comparisons
 */
export type { EducationalRadarChartType } from './RadarChart';

// =============================================================================
// ANALYSIS INTERFACES EXPORTS
// =============================================================================

/**
 * Comprehensive trend analysis results interface for educational time-series
 * data with insights and forecasting.
 * 
 * @interface EducationalTrendAnalysis
 * @property {'increasing' | 'decreasing' | 'stable'} trendDirection - Overall trend direction
 * @property {TimeSeriesDataPoint[]} trendLine - Calculated trend line data points
 * @property {EducationalInsight[]} insights - Generated insights from trend analysis
 * @property {number} confidence - Confidence level in trend analysis (0-1)
 * @property {ForecastData} [forecast] - Future projections based on current trends
 * @property {TrendMetrics} [metrics] - Statistical metrics for trend analysis
 * @property {SeasonalPatterns} [seasonality] - Identified seasonal patterns
 * @property {AnomalyDetection} [anomalies] - Detected anomalies in the data
 */
export type { EducationalTrendAnalysis } from './LineChart';

/**
 * Comprehensive category analysis results interface for educational pie chart
 * data with insights and actionable recommendations.
 * 
 * @interface EducationalCategoryAnalysis
 * @property {PieSegmentData} dominantCategory - Most significant category in the distribution
 * @property {number} diversityIndex - Measure of distribution diversity (0-1)
 * @property {EducationalInsight[]} insights - Generated insights from category analysis
 * @property {EducationalRecommendation[]} recommendations - Actionable recommendations
 * @property {CategoryTrends} [trends] - Historical trends for each category
 * @property {OutlierAnalysis} [outliers] - Identification of unusual category values
 * @property {ComplianceCheck} [compliance] - FERPA/COPPA compliance validation
 * @property {CategoryMetrics} [metrics] - Statistical metrics for categories
 */
export type { EducationalCategoryAnalysis } from './PieChart';

/**
 * Comprehensive profile analysis results interface for educational radar charts
 * with insights, recommendations, and benchmarking.
 * 
 * @interface EducationalProfileAnalysis
 * @property {number} overallScore - Composite score across all dimensions (0-100)
 * @property {ProfileStrength[]} strengths - Identified strengths in the profile
 * @property {ProfileWeakness[]} weaknesses - Areas needing improvement
 * @property {EducationalRecommendation[]} recommendations - Targeted improvement recommendations
 * @property {BenchmarkComparison} [benchmarks] - Comparison with peer benchmarks
 * @property {ProfileTrends} [trends] - Historical profile development trends
 * @property {GapAnalysis} [gaps] - Analysis of performance gaps
 * @property {DevelopmentPlan} [plan] - Suggested development plan
 */
export type { EducationalProfileAnalysis } from './RadarChart';

// =============================================================================
// CONFIGURATION INTERFACES EXPORTS
// =============================================================================

/**
 * Configuration interface for center metrics display with educational formatting
 * and accessibility features.
 * 
 * @interface CenterMetricsConfig
 * @property {boolean} enabled - Enable/disable center metrics display
 * @property {CenterMetricsType} metricsType - Type of metrics to display in center
 * @property {string} primaryMetric - Primary metric label for center display
 * @property {CenterMetricsAccessibility} accessibility - Accessibility settings for center content
 * @property {string} [secondaryMetric] - Optional secondary metric
 * @property {CenterMetricsTheme} [theme] - Visual theme for center metrics
 * @property {AnimationConfig} [animation] - Animation settings for metric updates
 * @property {FormattingConfig} [formatting] - Number and text formatting options
 */
export type { CenterMetricsConfig } from './DoughnutChart';

/**
 * Accessibility configuration interface for WCAG 2.1 AA compliant educational
 * chart visualization with comprehensive accessibility support.
 * 
 * @interface AccessibilityConfig
 * @property {boolean} announceNewData - Announce data updates to screen readers
 * @property {boolean} keyboardNavigation - Enable keyboard navigation support
 * @property {string} alternativeText - Alternative text description for the chart
 * @property {boolean} highContrastMode - Enable high contrast mode support
 * @property {boolean} [screenReaderDescriptions] - Detailed descriptions for screen readers
 * @property {KeyboardShortcuts} [keyboardShortcuts] - Custom keyboard shortcuts
 * @property {FocusManagement} [focusManagement] - Focus management configuration
 * @property {AriaLabels} [ariaLabels] - Custom ARIA labels for chart elements
 */
export type { AccessibilityConfig } from './BarChart';

/**
 * Trend analysis configuration interface for educational time-series analysis
 * with forecasting and insight generation.
 * 
 * @interface TrendAnalysisConfig
 * @property {boolean} enabled - Enable/disable trend analysis
 * @property {TrendMethod} method - Statistical method for trend calculation
 * @property {number} confidenceLevel - Confidence level for trend analysis
 * @property {boolean} [showForecast] - Display future projections
 * @property {ForecastPeriod} [forecastPeriod] - Period for future projections
 * @property {SeasonalityDetection} [seasonality] - Seasonal pattern detection
 * @property {AnomalyDetection} [anomalyDetection] - Anomaly detection configuration
 */
export type { TrendAnalysisConfig } from './LineChart';

/**
 * Category analysis configuration interface for educational pie chart analysis
 * with diversity metrics and insights.
 * 
 * @interface CategoryAnalysisConfig
 * @property {boolean} enabled - Enable/disable category analysis
 * @property {boolean} calculateDiversity - Calculate diversity index
 * @property {number} significanceThreshold - Threshold for significant categories
 * @property {boolean} [generateInsights] - Generate educational insights
 * @property {boolean} [generateRecommendations] - Generate actionable recommendations
 * @property {OutlierDetection} [outlierDetection] - Outlier detection configuration
 * @property {ComplianceChecks} [complianceChecks] - FERPA/COPPA compliance validation
 */
export type { CategoryAnalysisConfig } from './PieChart';

/**
 * Profile analysis configuration interface for educational radar chart analysis
 * with comprehensive assessment capabilities.
 * 
 * @interface ProfileAnalysisConfig
 * @property {boolean} enabled - Enable/disable profile analysis
 * @property {boolean} identifyStrengths - Identify profile strengths
 * @property {boolean} identifyWeaknesses - Identify areas for improvement
 * @property {number} strengthThreshold - Threshold for identifying strengths
 * @property {number} weaknessThreshold - Threshold for identifying weaknesses
 * @property {BenchmarkConfig} [benchmarks] - Benchmarking configuration
 * @property {RecommendationEngine} [recommendations] - Recommendation generation settings
 * @property {GapAnalysisConfig} [gapAnalysis] - Gap analysis configuration
 */
export type { ProfileAnalysisConfig } from './RadarChart';

// =============================================================================
// EDUCATIONAL DATA TYPE EXPORTS
// =============================================================================

/**
 * Educational dataset interface for chart data with role-based access and
 * compliance features.
 * 
 * @interface EducationalDataset
 * @property {string} label - Dataset label for display and accessibility
 * @property {number[]} data - Numerical data points for visualization
 * @property {string} [backgroundColor] - Background color for dataset
 * @property {string} [borderColor] - Border color for dataset
 * @property {DataClassification} [classification] - Data sensitivity classification
 * @property {PermissionLevel} [requiredPermission] - Required permission for access
 * @property {EducationalContext} [context] - Educational context and meaning
 */
export type { EducationalDataset } from './BarChart';

/**
 * Educational time-series dataset interface with temporal data and trend analysis.
 * 
 * @interface EducationalTimeSeriesDataset
 * @property {string} label - Dataset label for identification
 * @property {TimeSeriesDataPoint[]} data - Time-stamped data points
 * @property {TrendData} [trend] - Trend analysis for this dataset
 * @property {SeasonalData} [seasonal] - Seasonal pattern information
 * @property {string} [color] - Color scheme for visualization
 * @property {DataQuality} [quality] - Data quality metrics and indicators
 */
export type { EducationalTimeSeriesDataset } from './LineChart';

/**
 * Educational pie dataset interface for categorical data with educational analytics.
 * 
 * @interface EducationalPieDataset
 * @property {string} label - Dataset label for accessibility
 * @property {number[]} data - Categorical data values
 * @property {string[]} backgroundColor - Colors for each category
 * @property {PieSegmentData[]} [segments] - Detailed segment information
 * @property {CategoryMetadata} [metadata] - Category-specific metadata
 */
export type { EducationalPieDataset } from './PieChart';

/**
 * Educational radar dataset interface for multi-dimensional data visualization.
 * 
 * @interface EducationalRadarDataset
 * @property {string} label - Dataset label for identification
 * @property {number[]} data - Multi-dimensional data values
 * @property {RadarDimensionData[]} [dimensions] - Detailed dimension information
 * @property {ProfileMetadata} [metadata] - Profile-specific metadata
 * @property {string} [color] - Color scheme for the radar plot
 */
export type { EducationalRadarDataset } from './RadarChart';

// =============================================================================
// SUPPORTING TYPE EXPORTS
// =============================================================================

/**
 * Pie chart segment data interface with educational analytics and interaction support.
 * 
 * @interface PieSegmentData
 * @property {string} category - Segment category name
 * @property {number} value - Numerical value of the segment
 * @property {number} percentage - Percentage of total
 * @property {string} color - Segment color
 * @property {SegmentMetadata} [metadata] - Additional segment information
 */
export type { PieSegmentData } from './PieChart';

/**
 * Time-series data point interface with timestamp and educational context.
 * 
 * @interface TimeSeriesDataPoint
 * @property {Date | string} x - Timestamp or date identifier
 * @property {number} y - Data value at this time point
 * @property {DataPointMetadata} [metadata] - Additional context for the data point
 */
export type { TimeSeriesDataPoint } from './LineChart';

/**
 * Radar chart dimension data interface for multi-dimensional analysis.
 * 
 * @interface RadarDimensionData
 * @property {string} dimension - Dimension name
 * @property {number} value - Dimension value (0-100)
 * @property {number} [benchmark] - Benchmark value for comparison
 * @property {DimensionMetadata} [metadata] - Dimension-specific information
 */
export type { RadarDimensionData } from './RadarChart';

/**
 * Profile strength identification interface for radar chart analysis.
 * 
 * @interface ProfileStrength
 * @property {string} dimension - Dimension name where strength is identified
 * @property {number} score - Strength score (0-100)
 * @property {string} description - Description of the strength
 * @property {EducationalRecommendation[]} [recommendations] - Leverage recommendations
 */
export type { ProfileStrength } from './RadarChart';

/**
 * Profile weakness identification interface for radar chart analysis.
 * 
 * @interface ProfileWeakness
 * @property {string} dimension - Dimension name where weakness is identified
 * @property {number} score - Weakness score (0-100)
 * @property {string} description - Description of the weakness
 * @property {EducationalRecommendation[]} [recommendations] - Improvement recommendations
 */
export type { ProfileWeakness } from './RadarChart';

/**
 * Educational insight interface for chart analysis results.
 * 
 * @interface EducationalInsight
 * @property {string} type - Type of insight (trend, pattern, anomaly)
 * @property {string} title - Insight title for display
 * @property {string} description - Detailed insight description
 * @property {InsightSeverity} severity - Importance level of the insight
 * @property {EducationalRecommendation[]} [recommendations] - Related recommendations
 */
export type { EducationalInsight } from './LineChart';

/**
 * Educational recommendation interface for actionable insights.
 * 
 * @interface EducationalRecommendation
 * @property {string} title - Recommendation title
 * @property {string} description - Detailed recommendation description
 * @property {RecommendationPriority} priority - Priority level for implementation
 * @property {string[]} [actionSteps] - Specific action steps
 * @property {string} [targetRole] - Target role for implementation
 */
export type { EducationalRecommendation } from './PieChart';

// =============================================================================
// CHART METADATA AND CONTEXT EXPORTS
// =============================================================================

/**
 * Chart metadata interface for educational context and compliance tracking.
 * 
 * @interface ChartMetadata
 * @property {string} chartId - Unique identifier for the chart
 * @property {Date} createdAt - Chart creation timestamp
 * @property {Date} [updatedAt] - Last update timestamp
 * @property {string} createdBy - User who created the chart
 * @property {string} [schoolId] - Associated school identifier
 * @property {string} [academicYear] - Academic year for temporal context
 * @property {DataSource} dataSource - Source of the chart data
 * @property {ComplianceInfo} compliance - FERPA/COPPA compliance information
 */
export type { ChartMetadata } from './BarChart';

/**
 * Synchronization status interface for offline-first chart data management.
 * 
 * @interface SyncStatus
 * @property {'synced' | 'pending' | 'error' | 'conflict'} status - Current sync status
 * @property {Date} [lastSyncAt] - Timestamp of last successful sync
 * @property {Date} [nextSyncAt] - Scheduled next sync time
 * @property {string} [errorMessage] - Error details if sync failed
 * @property {ConflictInfo[]} [conflicts] - Data conflicts requiring resolution
 */
export type { SyncStatus } from './BarChart';

/**
 * Date range interface for time-series chart data filtering.
 * 
 * @interface DateRange
 * @property {Date} startDate - Start date for the range
 * @property {Date} endDate - End date for the range
 * @property {string} [preset] - Predefined range preset (week, month, quarter, year)
 * @property {string} [academicYear] - Academic year for educational context
 */
export type { DateRange } from './LineChart';

// =============================================================================
// CENTER METRICS TYPE EXPORTS
// =============================================================================

/**
 * Center metrics type enumeration for doughnut chart center display.
 * 
 * @enum CenterMetricsType
 * @readonly
 * 
 * Available center metric types:
 * - TOTAL_COUNT: Display total count with unit
 * - PERCENTAGE: Display primary percentage value
 * - AVERAGE: Display average value across categories
 * - TARGET_PROGRESS: Display progress toward target goal
 * - CUSTOM: Custom metric display format
 */
export type { CenterMetricsType } from './DoughnutChart';

/**
 * Center metrics accessibility interface for screen reader support.
 * 
 * @interface CenterMetricsAccessibility
 * @property {string} ariaLabel - ARIA label for center metrics
 * @property {string} [description] - Detailed description for screen readers
 * @property {boolean} [announceUpdates] - Announce metric updates
 * @property {string} [updateAnnouncement] - Custom update announcement template
 */
export type { CenterMetricsAccessibility } from './DoughnutChart';

// =============================================================================
// HELPER FUNCTION EXPORTS
// =============================================================================

/**
 * Generate Chart.js configuration optimized for educational bar chart visualization
 * with accessibility, offline support, and role-based access control.
 * 
 * @param {EducationalChartData} data - Educational chart data
 * @param {BarChartProps} props - Component props for configuration
 * @param {AccessibilityConfig} accessibility - Accessibility settings
 * @returns {ChartConfiguration} Chart.js configuration object
 */
export { generateEducationalBarChartConfig } from './BarChart';

/**
 * Format raw educational data into Chart.js compatible bar chart format with
 * role-based filtering and educational metadata.
 * 
 * @param {RawEducationalData} rawData - Raw educational data
 * @param {EducationalChartType} chartType - Specific chart type for formatting
 * @param {UserRole} userRole - Current user role for data filtering
 * @returns {EducationalChartData} Formatted chart data
 */
export { formatEducationalBarData } from './BarChart';

/**
 * Validate educational bar chart data against schema and compliance requirements.
 * 
 * @param {EducationalChartData} data - Chart data to validate
 * @param {ValidationConfig} config - Validation configuration
 * @returns {ValidationResult} Validation results with errors and warnings
 */
export { validateEducationalBarData } from './BarChart';

/**
 * Prepare educational time-series data for line chart visualization with trend
 * analysis and educational insights.
 * 
 * @param {RawTimeSeriesData} rawData - Raw time-series educational data
 * @param {DateRange} dateRange - Date range for data filtering
 * @param {UserRole} userRole - User role for data access control
 * @returns {EducationalTimeSeriesData} Prepared time-series data
 */
export { prepareEducationalTimeSeriesData } from './LineChart';

/**
 * Generate Chart.js options optimized for educational line chart visualization
 * with accessibility and offline support.
 * 
 * @param {LineChartProps} props - Component props for configuration
 * @param {AccessibilityConfig} accessibility - Accessibility settings
 * @returns {ChartOptions} Chart.js options object
 */
export { generateEducationalChartOptions } from './LineChart';

/**
 * Calculate comprehensive trend analysis for educational time-series data.
 * 
 * @param {EducationalTimeSeriesData} data - Time-series data for analysis
 * @param {TrendAnalysisConfig} config - Analysis configuration
 * @returns {EducationalTrendAnalysis} Comprehensive trend analysis results
 */
export { calculateEducationalTrendAnalysis } from './LineChart';

/**
 * Prepare educational categorical data for pie chart visualization with category
 * analysis and insights.
 * 
 * @param {RawCategoricalData} rawData - Raw categorical educational data
 * @param {UserRole} userRole - User role for data filtering
 * @returns {EducationalPieChartData} Prepared pie chart data
 */
export { prepareEducationalPieChartData } from './PieChart';

/**
 * Generate Chart.js options optimized for educational pie chart visualization
 * with accessibility and interaction support.
 * 
 * @param {PieChartProps} props - Component props for configuration
 * @param {AccessibilityConfig} accessibility - Accessibility settings
 * @returns {ChartOptions} Chart.js options object
 */
export { generateEducationalPieChartOptions } from './PieChart';

/**
 * Calculate comprehensive category analysis for educational pie chart data.
 * 
 * @param {EducationalPieChartData} data - Pie chart data for analysis
 * @param {CategoryAnalysisConfig} config - Analysis configuration
 * @returns {EducationalCategoryAnalysis} Comprehensive category analysis results
 */
export { calculateEducationalCategoryAnalysis } from './PieChart';

/**
 * Generate Chart.js configuration optimized for educational doughnut chart
 * visualization with center metrics and accessibility.
 * 
 * @param {EducationalMetric[]} data - Educational metrics data
 * @param {DoughnutChartProps} props - Component props for configuration
 * @param {CenterMetricsConfig} centerMetrics - Center metrics configuration
 * @returns {ChartConfiguration} Chart.js configuration object
 */
export { generateEducationalDoughnutChartConfig } from './DoughnutChart';

/**
 * Format raw educational metrics data for doughnut chart visualization with
 * center metrics calculation.
 * 
 * @param {RawMetricsData} rawData - Raw educational metrics
 * @param {CenterMetricsConfig} centerConfig - Center metrics configuration
 * @returns {EducationalMetric[]} Formatted metrics data
 */
export { formatEducationalDoughnutData } from './DoughnutChart';

/**
 * Render center metrics content for doughnut chart with accessibility support.
 * 
 * @param {EducationalMetric[]} data - Metrics data for center calculation
 * @param {CenterMetricsConfig} config - Center metrics configuration
 * @param {AccessibilityConfig} accessibility - Accessibility settings
 * @returns {CenterMetricsContent} Rendered center metrics content
 */
export { renderCenterMetrics } from './DoughnutChart';

/**
 * Prepare educational multi-dimensional data for radar chart visualization
 * with profile analysis.
 * 
 * @param {RawProfileData} rawData - Raw multi-dimensional educational data
 * @param {UserRole} userRole - User role for data access control
 * @returns {EducationalRadarChartData} Prepared radar chart data
 */
export { prepareEducationalRadarData } from './RadarChart';

/**
 * Generate Chart.js options optimized for educational radar chart visualization
 * with accessibility and interaction support.
 * 
 * @param {RadarChartProps} props - Component props for configuration
 * @param {AccessibilityConfig} accessibility - Accessibility settings
 * @returns {ChartOptions} Chart.js options object
 */
export { generateEducationalRadarOptions } from './RadarChart';

/**
 * Calculate comprehensive profile analysis for educational radar chart data.
 * 
 * @param {EducationalRadarChartData} data - Radar chart data for analysis
 * @param {ProfileAnalysisConfig} config - Analysis configuration
 * @returns {EducationalProfileAnalysis} Comprehensive profile analysis results
 */
export { calculateEducationalProfileAnalysis } from './RadarChart';

/**
 * Announce chart updates to screen readers for accessibility compliance.
 * 
 * @param {string} message - Message to announce
 * @param {AnnouncementPriority} priority - Priority level for announcement
 * @param {AnnouncementConfig} config - Announcement configuration
 * @returns {void}
 */
export { announceToScreenReader } from './RadarChart';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATIONS
// =============================================================================

/**
 * Chart.js version used across all educational chart components.
 * Ensures consistency and compatibility across the chart library.
 */
export const EDUCATIONAL_CHART_LIBRARY_VERSION = '4.4.0' as const;

/**
 * Default accessibility configuration for all educational charts.
 * Provides WCAG 2.1 AA compliant default settings that can be overridden.
 */
export const COMMON_ACCESSIBILITY_CONFIG: AccessibilityConfig = {
  announceNewData: true,
  keyboardNavigation: true,
  highContrastMode: false,
  screenReaderDescriptions: true,
  alternativeText: 'Educational data visualization chart'
} as const;

/**
 * Available theme options for educational chart components.
 * Supports light, dark, and high-contrast themes for accessibility.
 */
export const EDUCATIONAL_CHART_THEMES = {
  light: 'light',
  dark: 'dark',
  highContrast: 'high-contrast'
} as const;

/**
 * Display names for chart components used in accessibility announcements
 * and user interface labels.
 */
export const CHART_COMPONENT_DISPLAY_NAMES = {
  BarChart: 'Educational Bar Chart',
  LineChart: 'Educational Line Chart', 
  PieChart: 'Educational Pie Chart',
  DoughnutChart: 'Educational Doughnut Chart',
  RadarChart: 'Educational Radar Chart'
} as const;

/**
 * Educational color palette optimized for accessibility and data visualization.
 * Ensures sufficient contrast ratios and educational context appropriateness.
 */
export const EDUCATIONAL_COLOR_PALETTE = {
  primary: {
    blue: '#1976D2',    // Professional trust and stability
    green: '#388E3C',   // Growth and achievement
    orange: '#F57C00',  // Attention and important notices
    red: '#D32F2F',     // Urgent attention and alerts
    purple: '#7B1FA2',  // Creativity and advanced analytics
    teal: '#00796B'     // Balance and comprehensive data
  },
  accessibility: {
    highContrast: {
      foreground: '#000000',
      background: '#FFFFFF',
      accent: '#0066CC',
      warning: '#FF6600',
      error: '#CC0000'
    },
    colorBlind: {
      safeBlue: '#0173B2',
      safeOrange: '#DE8F05',
      safeGreen: '#029E73',
      safeRed: '#CC78BC',
      safeBrown: '#CA9161'
    }
  }
} as const;

/**
 * Default chart configuration settings for educational visualizations.
 * Provides consistent behavior and appearance across all chart types.
 */
export const DEFAULT_EDUCATIONAL_CHART_CONFIG = {
  responsive: true,
  maintainAspectRatio: false,
  resizeDelay: 100,
  devicePixelRatio: window.devicePixelRatio || 1,
  animations: {
    enabled: true,
    duration: 750,
    easing: 'easeOutQuart'
  },
  accessibility: {
    announceNewData: true,
    keyboardNavigation: true,
    screenReader: true
  },
  offline: {
    cacheData: true,
    showSyncStatus: true,
    enableOfflineInteractions: true
  }
} as const;

/**
 * Educational role-based permission levels for chart data access.
 * Defines granular access control for different educational roles.
 */
export const EDUCATIONAL_PERMISSION_LEVELS = {
  DISTRICT_ADMIN: 'district_admin',
  PRINCIPAL: 'principal', 
  TEACHER: 'teacher',
  SUPPLY_OFFICER: 'supply_officer',
  READONLY: 'readonly'
} as const;

/**
 * Chart performance optimization settings for mobile and low-end devices.
 * Ensures optimal performance in resource-constrained educational environments.
 */
export const CHART_PERFORMANCE_CONFIG = {
  maxDataPoints: {
    mobile: 100,
    tablet: 250,
    desktop: 500
  },
  animationDuration: {
    mobile: 500,
    tablet: 750,
    desktop: 1000
  },
  updateMode: {
    realTime: 'active',
    batch: 'normal',
    manual: 'none'
  }
} as const;

// =============================================================================
// RE-EXPORTS FROM CHART COMPONENTS
// =============================================================================

// Export all additional types and interfaces used by chart components
export type {
  // Data structure interfaces
  EducationalContext,
  DataClassification,
  PermissionLevel,
  DataSource,
  ComplianceInfo,
  ValidationResult,
  ValidationConfig,
  
  // Analysis and insight interfaces
  TrendMetrics,
  SeasonalPatterns,
  AnomalyDetection,
  CategoryTrends,
  OutlierAnalysis,
  ComplianceCheck,
  CategoryMetrics,
  
  // Profile analysis interfaces
  BenchmarkComparison,
  ProfileTrends,
  GapAnalysis,
  DevelopmentPlan,
  BenchmarkData,
  ProfileInsights,
  
  // Configuration interfaces
  KeyboardShortcuts,
  FocusManagement,
  AriaLabels,
  TrendMethod,
  ForecastPeriod,
  SeasonalityDetection,
  OutlierDetection,
  ComplianceChecks,
  BenchmarkConfig,
  RecommendationEngine,
  GapAnalysisConfig,
  
  // Metadata interfaces
  SegmentMetadata,
  DataPointMetadata,
  DimensionMetadata,
  CategoryMetadata,
  ProfileMetadata,
  
  // Supporting type interfaces
  InsightSeverity,
  RecommendationPriority,
  MetricTrend,
  ConflictInfo,
  CenterMetricsContent,
  CenterMetricsTheme,
  AnimationConfig,
  FormattingConfig,
  
  // Chart.js integration types
  ChartConfiguration,
  ChartOptions,
  
  // Educational data types
  RawEducationalData,
  RawTimeSeriesData,
  RawCategoricalData,
  RawMetricsData,
  RawProfileData,
  UserRole,
  TimeSeriesFrequency,
  ForecastData,
  CategoryInsights,
  DiversityMetrics,
  RadarScaleConfig,
  ScaleConfig
} from './BarChart';

// =============================================================================
// DEFAULT EXPORT FOR CONVENIENCE
// =============================================================================

/**
 * Default export object containing all chart components and common utilities
 * for convenient importing in educational applications.
 */
export default {
  // Chart Components
  BarChart,
  LineChart,
  PieChart,
  DoughnutChart,
  RadarChart,
  
  // Constants
  EDUCATIONAL_CHART_LIBRARY_VERSION,
  COMMON_ACCESSIBILITY_CONFIG,
  EDUCATIONAL_CHART_THEMES,
  CHART_COMPONENT_DISPLAY_NAMES,
  EDUCATIONAL_COLOR_PALETTE,
  DEFAULT_EDUCATIONAL_CHART_CONFIG,
  EDUCATIONAL_PERMISSION_LEVELS,
  CHART_PERFORMANCE_CONFIG,
  
  // Utility Functions
  generateEducationalBarChartConfig,
  formatEducationalBarData,
  validateEducationalBarData,
  prepareEducationalTimeSeriesData,
  generateEducationalChartOptions,
  calculateEducationalTrendAnalysis,
  prepareEducationalPieChartData,
  generateEducationalPieChartOptions,
  calculateEducationalCategoryAnalysis,
  generateEducationalDoughnutChartConfig,
  formatEducationalDoughnutData,
  renderCenterMetrics,
  prepareEducationalRadarData,
  generateEducationalRadarOptions,
  calculateEducationalProfileAnalysis,
  announceToScreenReader
} as const;

// =============================================================================
// TYPE GUARDS AND UTILITY FUNCTIONS
// =============================================================================

/**
 * Type guard to check if data is valid EducationalChartData.
 * 
 * @param {unknown} data - Data to validate
 * @returns {data is EducationalChartData} Type guard result
 */
export const isEducationalChartData = (data: unknown): data is EducationalChartData => {
  if (!data || typeof data !== 'object') return false;
  const chartData = data as EducationalChartData;
  return Array.isArray(chartData.labels) && 
         Array.isArray(chartData.datasets) &&
         chartData.labels.length > 0 &&
         chartData.datasets.length > 0;
};

/**
 * Type guard to check if data is valid EducationalTimeSeriesData.
 * 
 * @param {unknown} data - Data to validate
 * @returns {data is EducationalTimeSeriesData} Type guard result
 */
export const isEducationalTimeSeriesData = (data: unknown): data is EducationalTimeSeriesData => {
  if (!data || typeof data !== 'object') return false;
  const timeSeriesData = data as EducationalTimeSeriesData;
  return Array.isArray(timeSeriesData.labels) &&
         Array.isArray(timeSeriesData.datasets) &&
         timeSeriesData.labels.length > 0 &&
         timeSeriesData.datasets.length > 0;
};

/**
 * Type guard to check if data is valid EducationalMetric array.
 * 
 * @param {unknown} data - Data to validate
 * @returns {data is EducationalMetric[]} Type guard result
 */
export const isEducationalMetricArray = (data: unknown): data is EducationalMetric[] => {
  if (!Array.isArray(data)) return false;
  return data.every(item => 
    item && 
    typeof item === 'object' &&
    typeof item.category === 'string' &&
    typeof item.value === 'number'
  );
};

/**
 * Utility function to create accessibility-compliant chart descriptions.
 * 
 * @param {string} chartType - Type of chart
 * @param {string} title - Chart title
 * @param {number} dataPointCount - Number of data points
 * @returns {string} Accessibility description
 */
export const createAccessibilityDescription = (
  chartType: string,
  title: string,
  dataPointCount: number
): string => {
  return `${chartType} chart titled "${title}" containing ${dataPointCount} data points. Use arrow keys to navigate between data points and Enter to select.`;
};

/**
 * Utility function to determine appropriate chart height based on device and data.
 * 
 * @param {number} dataPointCount - Number of data points
 * @param {string} deviceType - Device type (mobile, tablet, desktop)
 * @returns {number} Recommended chart height in pixels
 */
export const calculateOptimalChartHeight = (
  dataPointCount: number,
  deviceType: 'mobile' | 'tablet' | 'desktop' = 'desktop'
): number => {
  const baseHeights = {
    mobile: 250,
    tablet: 350,
    desktop: 400
  };
  
  const heightAdjustment = Math.min(dataPointCount * 2, 100);
  return baseHeights[deviceType] + heightAdjustment;
};

/**
 * Utility function to generate FERPA-compliant chart configuration.
 * 
 * @param {UserRole} userRole - Current user role
 * @param {boolean} containsStudentData - Whether chart contains student data
 * @returns {Partial<ChartConfiguration>} FERPA-compliant configuration
 */
export const createFERPACompliantConfig = (
  userRole: UserRole,
  containsStudentData: boolean = false
): Partial<ChartConfiguration> => {
  return {
    plugins: {
      legend: {
        display: userRole !== 'readonly',
      },
      tooltip: {
        enabled: userRole !== 'readonly',
        callbacks: {
          title: function(context: any) {
            // Mask sensitive data for unauthorized roles
            if (containsStudentData && !['principal', 'district_admin'].includes(userRole)) {
              return 'Educational Data';
            }
            return context[0].label;
          }
        }
      }
    }
  };
};

// =============================================================================
// EDUCATIONAL CHART LIBRARY METADATA
// =============================================================================

/**
 * Educational Chart Library metadata for system identification and versioning.
 */
export const EDUCATIONAL_CHART_LIBRARY_INFO = {
  name: 'Educational Chart Components Library',
  version: '1.0.0',
  description: 'Comprehensive chart visualization library for educational data in PWA environments',
  chartJsVersion: '4.4.0',
  accessibility: 'WCAG 2.1 AA compliant',
  compliance: ['FERPA', 'COPPA'],
  features: [
    'Offline-first visualization',
    'Role-based access control',
    'Educational analytics',
    'Mobile-optimized interactions',
    'Screen reader compatibility',
    'High contrast mode support',
    'Real-time sync capabilities',
    'Multi-dimensional analysis'
  ],
  supportedChartTypes: [
    'BarChart - Categorical data visualization',
    'LineChart - Time-series data visualization', 
    'PieChart - Distribution analysis',
    'DoughnutChart - Metrics with center display',
    'RadarChart - Multi-dimensional profile analysis'
  ]
} as const;