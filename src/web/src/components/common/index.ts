/**
 * @fileoverview Master barrel export file for the comprehensive School Management System PWA common component library
 * @description Serves as the primary entry point providing centralized access to all common UI components including
 * Layout, Navigation, Forms, Buttons, Tables, Notifications, Charts, Cards, Modals, Loading, and ErrorBoundary
 * components. Implements unified educational component architecture with offline-first PWA capabilities, 
 * WCAG 2.1 AA accessibility compliance, FERPA/COPPA educational data protection, role-based access control 
 * integration, and comprehensive TypeScript support for the entire common component ecosystem.
 * 
 * @version 1.0.0
 * @author School Management System Development Team
 * @since 2024
 * 
 * Architecture Features:
 * - Progressive Web Application (PWA) optimized components with offline-first capabilities
 * - Comprehensive accessibility support (WCAG 2.1 AA compliance) with screen reader compatibility
 * - Role-based access control integration (Principal, Teacher, Supply Officer, District Administrator)
 * - FERPA/COPPA compliant educational data handling and privacy protection
 * - Mobile-first responsive design with touch-friendly interactions
 * - IndexedDB integration for offline data persistence and synchronization
 * - Service Worker coordination for background sync and caching strategies
 * - Real-time sync capabilities with conflict resolution mechanisms
 * - Educational context awareness with domain-specific validation and workflows
 * - Cross-platform compatibility with optimized performance for educational devices
 * - Comprehensive TypeScript support with educational domain types and interfaces
 * - Advanced component composition patterns with educational configuration presets
 * 
 * Usage Examples:
 * @example Basic component import
 * ```typescript
 * import { Header, Button, DataTable, StudentCard } from '@/components/common';
 * ```
 * 
 * @example Batch import with types
 * ```typescript
 * import { 
 *   Layout, 
 *   type LayoutProps,
 *   MainNavigation,
 *   type MainNavigationProps,
 *   Input,
 *   type InputProps,
 *   EDUCATIONAL_COMPONENT_DEFAULTS
 * } from '@/components/common';
 * ```
 * 
 * @example Advanced configuration usage
 * ```typescript
 * import { 
 *   createEducationalComponentConfig,
 *   validateComponentAccessibility,
 *   COMMON_ACCESSIBILITY_CONFIG
 * } from '@/components/common';
 * ```
 * 
 * Compliance & Standards:
 * - FERPA (Family Educational Rights and Privacy Act) compliant data handling
 * - COPPA (Children's Online Privacy Protection Act) compliant for under-13 users
 * - WCAG 2.1 AA accessibility standards with comprehensive screen reader support
 * - PWA best practices with offline-first architecture and service worker integration
 * - Educational sector security standards with role-based access control
 * - Mobile-first design principles optimized for educational device ecosystems
 * - TypeScript 5.3+ strict mode compliance with comprehensive type safety
 * - React 18.2+ compatibility with concurrent features and Suspense support
 */

// =============================================================================
// LAYOUT COMPONENTS EXPORTS
// =============================================================================

/**
 * PWA app shell layout components providing comprehensive structural foundation
 * for educational interfaces with offline-first capabilities, role-based theming,
 * and accessibility compliance.
 * 
 * Components include:
 * - Header: Top navigation bar with user context, offline indicators, and sync status
 * - Footer: Application footer with compliance information and accessibility links
 * - Layout: Main app shell container with responsive grid and theme support
 * - Sidebar: Collapsible navigation sidebar with role-based menu rendering
 * 
 * Features:
 * - Offline-first operation with cached rendering and sync awareness
 * - Role-based UI adaptation (Principal, Teacher, Supply Officer, District Admin)
 * - WCAG 2.1 AA accessibility with keyboard navigation and screen reader support
 * - Mobile-first responsive design with touch-friendly interactions
 * - Educational theme integration with institutional branding support
 * - Real-time sync status indicators and offline operation feedback
 */
export {
  Header,
  Footer,
  Layout,
  Sidebar
} from './Layout';

/**
 * Layout component TypeScript interfaces providing comprehensive type safety
 * for educational app shell configuration and theming.
 */
export type {
  HeaderProps,
  FooterProps,
  LayoutProps,
  SidebarProps,
  LayoutTheme,
  ResponsiveBreakpoint,
  OfflineLayoutConfig
} from './Layout';

// =============================================================================
// NAVIGATION COMPONENTS EXPORTS
// =============================================================================

/**
 * Educational navigation components providing comprehensive role-based navigation
 * with offline-capable routing, accessibility compliance, and educational workflow
 * optimization.
 * 
 * Components include:
 * - MainNavigation: Primary navigation menu with role-based item filtering
 * - MobileNavigation: Mobile-optimized navigation with touch gestures
 * - BreadcrumbNavigation: Hierarchical navigation breadcrumbs with educational context
 * - TabNavigation: Tabbed interface navigation with educational workflow organization
 * 
 * Features:
 * - Role-based menu item visibility and access control (FERPA compliant)
 * - Offline-capable routing with cached navigation states
 * - WCAG 2.1 AA accessibility with keyboard navigation and ARIA support
 * - Educational workflow optimization with context-aware navigation
 * - Mobile-first design with responsive navigation patterns
 * - Real-time permission updates with dynamic menu adjustment
 */
export {
  MainNavigation,
  MobileNavigation,
  BreadcrumbNavigation,
  TabNavigation
} from './Navigation';

/**
 * Navigation component TypeScript interfaces providing comprehensive type safety
 * for educational navigation configuration and role-based access control.
 */
export type {
  MainNavigationProps,
  MobileNavigationProps,
  BreadcrumbNavigationProps,
  TabNavigationProps,
  NavigationItem,
  EducationalRoute,
  AccessLevel,
  NavigationConfig,
  BreadcrumbItem,
  TabItem
} from './Navigation';

// =============================================================================
// FORM COMPONENTS EXPORTS
// =============================================================================

/**
 * Comprehensive educational form components providing FERPA-compliant data handling,
 * offline validation, accessibility support, and educational domain-specific
 * form controls optimized for school management workflows.
 * 
 * Components include:
 * - Input: Enhanced text input with educational validation and accessibility
 * - Select: Dropdown selection with educational data sources and filtering
 * - Checkbox: Accessible checkbox with educational context and validation
 * - DatePicker: Educational calendar with academic year awareness and accessibility
 * - TimePicker: Time selection with school schedule integration and validation
 * - FileUpload: FERPA-compliant file upload with encryption and access control
 * - PhotoCapture: Mobile-optimized photo capture with compression and privacy
 * - FormValidation: Real-time validation with educational business rules
 * 
 * Features:
 * - FERPA/COPPA compliant data collection and validation
 * - Offline form completion with background sync capabilities
 * - WCAG 2.1 AA accessibility with comprehensive screen reader support
 * - Educational domain validation (student IDs, academic years, etc.)
 * - Role-based form field visibility and access control
 * - Mobile-optimized input methods with touch-friendly interactions
 * - Real-time validation with educational business rule enforcement
 * - Photo capture with automatic compression and EXIF data handling
 */
export {
  Input,
  Select,
  Checkbox,
  DatePicker,
  TimePicker,
  FileUpload,
  PhotoCapture,
  FormValidation
} from './Forms';

/**
 * Form component TypeScript interfaces providing comprehensive type safety
 * for educational form configuration, validation, and accessibility.
 */
export type {
  InputProps,
  SelectProps,
  CheckboxProps,
  DatePickerProps,
  TimePickerProps,
  FileUploadProps,
  PhotoCaptureProps,
  FormValidationProps,
  EducationalFormConfig,
  ValidationRule,
  FormFieldAccessibility,
  EducationalValidationResult,
  FormSyncStatus
} from './Forms';

// =============================================================================
// BUTTON COMPONENTS EXPORTS
// =============================================================================

/**
 * Educational action components providing accessibility-compliant user interactions,
 * PWA optimization, role-based styling, and comprehensive touch support for
 * educational workflows across diverse device ecosystems.
 * 
 * Components include:
 * - Button: Primary action button with educational context and accessibility
 * - IconButton: Icon-based action button with screen reader support
 * - FloatingActionButton: FAB component with educational quick actions
 * - LoadingButton: Button with loading states and offline operation feedback
 * 
 * Features:
 * - WCAG 2.1 AA accessibility with comprehensive keyboard and screen reader support
 * - Role-based styling and action availability (Principal, Teacher, Supply Officer)
 * - PWA optimization with touch-friendly interactions and gesture support
 * - Offline operation awareness with sync status indicators
 * - Educational context integration with domain-specific action workflows
 * - Loading states with progress indicators and user feedback
 * - Consistent educational theming with institutional branding support
 * - Advanced interaction patterns with confirmation dialogs and tooltips
 */
export {
  Button,
  IconButton,
  FloatingActionButton,
  LoadingButton
} from './Buttons';

/**
 * Button component TypeScript interfaces providing comprehensive type safety
 * for educational action configuration, styling, and accessibility.
 */
export type {
  ButtonProps,
  IconButtonProps,
  FloatingActionButtonProps,
  LoadingButtonProps,
  ButtonVariant,
  ButtonSize,
  EducationalButtonConfig,
  ButtonAccessibility,
  ActionPermission
} from './Buttons';

// =============================================================================
// TABLE COMPONENTS EXPORTS
// =============================================================================

/**
 * Educational data table components providing comprehensive data presentation
 * with offline sorting, role-based filtering, accessibility compliance,
 * and educational domain-specific data management capabilities.
 * 
 * Components include:
 * - DataTable: Advanced data table with educational data sources and filtering
 * - FilterBar: Comprehensive filtering interface with role-based options
 * - Pagination: Educational data pagination with accessibility and performance
 * - SortableHeader: Sortable column headers with educational data type awareness
 * 
 * Features:
 * - Role-based data filtering with FERPA/COPPA compliance
 * - Offline sorting and filtering with cached data management
 * - WCAG 2.1 AA accessibility with comprehensive keyboard navigation
 * - Educational data type awareness (student records, staff data, supplies)
 * - Advanced filtering with educational domain-specific filters
 * - Performance optimization for large educational datasets
 * - Mobile-responsive design with touch-friendly table interactions
 * - Real-time data updates with sync status indicators
 */
export {
  DataTable,
  FilterBar,
  Pagination,
  SortableHeader
} from './Tables';

/**
 * Table component TypeScript interfaces providing comprehensive type safety
 * for educational data presentation, filtering, and accessibility.
 */
export type {
  DataTableProps,
  FilterBarProps,
  PaginationProps,
  SortableHeaderProps,
  TableColumn,
  EducationalDataSource,
  FilterConfig,
  SortConfig,
  TableAccessibility,
  PaginationInfo
} from './Tables';

// =============================================================================
// NOTIFICATION COMPONENTS EXPORTS
// =============================================================================

/**
 * PWA notification components providing comprehensive offline-aware messaging,
 * educational context notifications, accessibility compliance, and role-based
 * notification management with FERPA-compliant messaging systems.
 * 
 * Components include:
 * - Alert: Educational alert component with role-based styling and accessibility
 * - Toast: Temporary notification with offline awareness and sync status
 * - NotificationCenter: Comprehensive notification management interface
 * - OfflineIndicator: Real-time offline status with educational context
 * - SyncStatus: Data synchronization status with educational operation feedback
 * 
 * Features:
 * - PWA push notification integration with offline queuing
 * - Educational context messaging with role-based content filtering
 * - WCAG 2.1 AA accessibility with screen reader announcements
 * - FERPA-compliant notification content with privacy protection
 * - Offline notification queuing with background sync delivery
 * - Role-based notification styling and content customization
 * - Real-time sync status with educational operation progress
 * - Emergency notification support with priority messaging
 */
export {
  Alert,
  Toast,
  NotificationCenter,
  OfflineIndicator,
  SyncStatus
} from './Notifications';

/**
 * Notification component TypeScript interfaces providing comprehensive type safety
 * for educational messaging, accessibility, and offline notification management.
 */
export type {
  AlertProps,
  ToastProps,
  NotificationCenterProps,
  OfflineIndicatorProps,
  SyncStatusProps,
  NotificationConfig,
  NotificationSeverity,
  EducationalNotification,
  SyncStatusInfo,
  OfflineStatus
} from './Notifications';

// =============================================================================
// CHART COMPONENTS EXPORTS
// =============================================================================

/**
 * Educational data visualization components providing comprehensive Chart.js 4.4+
 * integration with offline capabilities, accessibility compliance, role-based
 * data access, and educational analytics optimized for school management insights.
 * 
 * Components include:
 * - BarChart: Educational categorical data visualization with accessibility
 * - LineChart: Time-series data visualization with trend analysis
 * - PieChart: Distribution analysis with educational category insights
 * - DoughnutChart: Metrics visualization with center display capabilities
 * - RadarChart: Multi-dimensional profile analysis with educational benchmarking
 * 
 * Features:
 * - Chart.js 4.4+ integration with educational styling and theming
 * - Offline-first data visualization with IndexedDB caching
 * - WCAG 2.1 AA accessibility with screen reader support and keyboard navigation
 * - Role-based data access control with FERPA/COPPA compliance
 * - Educational analytics with insights, trends, and recommendations
 * - Mobile-optimized chart interactions with touch-friendly controls
 * - Real-time data updates with sync status indicators
 * - Advanced educational data analysis with forecasting and benchmarking
 */
export {
  BarChart,
  LineChart,
  PieChart,
  DoughnutChart,
  RadarChart
} from './Charts';

/**
 * Chart component TypeScript interfaces providing comprehensive type safety
 * for educational data visualization, analytics, and accessibility.
 */
export type {
  BarChartProps,
  LineChartProps,
  PieChartProps,
  DoughnutChartProps,
  RadarChartProps,
  EducationalChartData,
  EducationalTimeSeriesData,
  EducationalPieChartData,
  EducationalMetric,
  EducationalRadarChartData,
  ChartAccessibilityConfig,
  EducationalTrendAnalysis,
  EducationalCategoryAnalysis,
  EducationalProfileAnalysis
} from './Charts';

// =============================================================================
// CARD COMPONENTS EXPORTS
// =============================================================================

/**
 * Educational content presentation cards providing FERPA-compliant data display,
 * role-based access control, accessibility compliance, and educational
 * domain-specific content organization for school management workflows.
 * 
 * Components include:
 * - Card: Base card component with educational theming and accessibility
 * - StudentCard: FERPA-compliant student information display with role-based access
 * - StaffCard: Staff information presentation with role-based visibility
 * - MetricCard: Key performance indicator display with educational analytics
 * - SupplyCard: Supply and inventory information with allocation tracking
 * 
 * Features:
 * - FERPA/COPPA compliant student data presentation with privacy protection
 * - Role-based content visibility and access control
 * - WCAG 2.1 AA accessibility with comprehensive keyboard navigation
 * - Educational theming with institutional branding support
 * - Offline data display with sync status indicators
 * - Mobile-responsive design with touch-friendly interactions
 * - Advanced content organization with educational workflow optimization
 * - Real-time data updates with change tracking and audit trails
 */
export {
  Card,
  StudentCard,
  StaffCard,
  MetricCard,
  SupplyCard
} from './Cards';

/**
 * Card component TypeScript interfaces providing comprehensive type safety
 * for educational content presentation, privacy compliance, and accessibility.
 */
export type {
  CardProps,
  StudentCardProps,
  StaffCardProps,
  MetricCardProps,
  SupplyCardProps,
  EducationalCardConfig,
  StudentDisplayData,
  StaffDisplayData,
  MetricDisplayData,
  SupplyDisplayData
} from './Cards';

// =============================================================================
// MODAL COMPONENTS EXPORTS
// =============================================================================

/**
 * Educational modal dialog components providing accessibility-compliant user
 * interactions, FERPA-compliant data handling, offline form management,
 * and comprehensive educational workflow support with role-based access control.
 * 
 * Components include:
 * - Modal: Base modal component with educational theming and accessibility
 * - ConfirmationModal: Educational confirmation dialogs with context awareness
 * - FormModal: FERPA-compliant form dialogs with offline form handling
 * - PhotoModal: Educational photo display and management with privacy controls
 * 
 * Features:
 * - WCAG 2.1 AA accessibility with focus management and screen reader support
 * - FERPA-compliant data handling in modal interactions
 * - Offline form completion with background sync capabilities
 * - Educational workflow integration with role-based modal content
 * - Mobile-responsive design with touch-friendly modal interactions
 * - Advanced modal management with stacking and z-index handling
 * - Real-time validation with educational business rule enforcement
 * - Photo handling with compression, EXIF removal, and privacy protection
 */
export {
  Modal,
  ConfirmationModal,
  FormModal,
  PhotoModal
} from './Modals';

/**
 * Modal component TypeScript interfaces providing comprehensive type safety
 * for educational dialog management, accessibility, and data handling.
 */
export type {
  ModalProps,
  ConfirmationModalProps,
  FormModalProps,
  PhotoModalProps,
  ModalConfig,
  ConfirmationConfig,
  EducationalModalContext,
  ModalAccessibility
} from './Modals';

// =============================================================================
// LOADING COMPONENTS EXPORTS
// =============================================================================

/**
 * PWA loading components providing comprehensive sync-aware loading states,
 * accessibility compliance, educational context messaging, and offline operation
 * feedback optimized for educational workflows and user experience.
 * 
 * Components include:
 * - LoadingSpinner: Accessible loading spinner with educational context messaging
 * - LoadingOverlay: Full-screen loading overlay with sync status and progress
 * - ProgressBar: Progress indication with educational operation tracking
 * - SkeletonLoader: Content placeholder with educational layout awareness
 * 
 * Features:
 * - PWA sync-aware loading states with offline operation feedback
 * - WCAG 2.1 AA accessibility with screen reader announcements
 * - Educational context messaging with operation-specific feedback
 * - Role-based loading content with appropriate permission-aware messaging
 * - Mobile-optimized loading indicators with touch-friendly interactions
 * - Advanced progress tracking with educational operation context
 * - Skeleton loading with educational content structure awareness
 * - Real-time sync progress with background operation visibility
 */
export {
  LoadingSpinner,
  LoadingOverlay,
  ProgressBar,
  SkeletonLoader
} from './Loading';

/**
 * Loading component TypeScript interfaces providing comprehensive type safety
 * for educational loading states, progress tracking, and accessibility.
 */
export type {
  LoadingSpinnerProps,
  LoadingOverlayProps,
  ProgressBarProps,
  SkeletonLoaderProps,
  LoadingConfig,
  ProgressInfo,
  SkeletonConfig,
  LoadingAccessibility
} from './Loading';

// =============================================================================
// ERROR BOUNDARY COMPONENTS EXPORTS
// =============================================================================

/**
 * Educational error handling components providing FERPA-compliant error reporting,
 * comprehensive error recovery mechanisms, accessibility support, and educational
 * context error management with privacy protection and user-friendly recovery options.
 * 
 * Components include:
 * - ErrorBoundary: React error boundary with educational context and recovery
 * - ErrorFallback: Educational error display with recovery options and support
 * 
 * Features:
 * - FERPA-compliant error reporting with sensitive data protection
 * - Comprehensive error recovery with educational workflow restoration
 * - WCAG 2.1 AA accessibility with screen reader error announcements
 * - Educational context error messaging with user-friendly explanations
 * - Offline error handling with sync-aware error recovery
 * - Role-based error information with appropriate detail levels
 * - Advanced error tracking with educational operation context
 * - User-friendly error recovery with guided resolution steps
 */
export {
  ErrorBoundary,
  ErrorFallback
} from './ErrorBoundary';

/**
 * Error boundary component TypeScript interfaces providing comprehensive type safety
 * for educational error handling, recovery mechanisms, and accessibility.
 */
export type {
  ErrorBoundaryProps,
  ErrorFallbackProps,
  EducationalErrorInfo,
  ErrorRecoveryAction,
  ErrorBoundaryConfig,
  ErrorDisplayConfig
} from './ErrorBoundary';

// =============================================================================
// UTILITY FUNCTIONS AND HELPERS
// =============================================================================

/**
 * Create comprehensive educational component configuration with PWA optimization,
 * accessibility compliance, and role-based customization.
 * 
 * @param {Partial<EducationalComponentConfig>} overrides - Configuration overrides
 * @returns {EducationalComponentConfig} Complete component configuration
 */
export const createEducationalComponentConfig = (
  overrides: Partial<EducationalComponentConfig> = {}
): EducationalComponentConfig => {
  return {
    ...EDUCATIONAL_COMPONENT_DEFAULTS,
    accessibility: {
      ...EDUCATIONAL_COMPONENT_DEFAULTS.accessibility,
      ...overrides.accessibility
    },
    pwa: {
      ...EDUCATIONAL_COMPONENT_DEFAULTS.pwa,
      ...overrides.pwa
    },
    educational: {
      ...EDUCATIONAL_COMPONENT_DEFAULTS.educational,
      ...overrides.educational
    },
    ...overrides
  };
};

/**
 * Validate component accessibility configuration against WCAG 2.1 AA standards
 * with educational-specific requirements and comprehensive validation.
 * 
 * @param {ComponentAccessibilityConfig} config - Accessibility configuration to validate
 * @returns {AccessibilityValidationResult} Validation results with recommendations
 */
export const validateComponentAccessibility = (
  config: ComponentAccessibilityConfig
): AccessibilityValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const recommendations: string[] = [];

  // Validate WCAG 2.1 AA requirements
  if (!config.keyboardNavigation) {
    errors.push('Keyboard navigation is required for WCAG 2.1 AA compliance');
  }

  if (!config.screenReaderSupport) {
    errors.push('Screen reader support is required for educational accessibility');
  }

  if (!config.ariaLabels || Object.keys(config.ariaLabels).length === 0) {
    warnings.push('ARIA labels should be provided for better accessibility');
  }

  if (!config.highContrastSupport) {
    recommendations.push('High contrast mode support is recommended for visual accessibility');
  }

  if (!config.focusManagement?.trapFocus) {
    warnings.push('Focus trapping is recommended for modal and overlay components');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    recommendations,
    score: calculateAccessibilityScore(config),
    compliance: {
      wcag21AA: errors.length === 0,
      educationalStandards: errors.length === 0 && warnings.length === 0
    }
  };
};

/**
 * Create FERPA-compliant component props with privacy protection, role-based
 * access control, and educational data handling compliance.
 * 
 * @param {UserRole} userRole - Current user role for access control
 * @param {EducationalDataType} dataType - Type of educational data being handled
 * @param {Partial<FERPAComplianceConfig>} config - FERPA compliance configuration
 * @returns {FERPACompliantProps} FERPA-compliant component properties
 */
export const createFERPACompliantProps = (
  userRole: UserRole,
  dataType: EducationalDataType,
  config: Partial<FERPAComplianceConfig> = {}
): FERPACompliantProps => {
  const accessLevel = determineAccessLevel(userRole, dataType);
  
  return {
    dataClassification: classifyEducationalData(dataType),
    accessLevel,
    encryptionRequired: isEncryptionRequired(dataType),
    auditLogging: true,
    userRole,
    dataType,
    privacySettings: {
      maskSensitiveData: shouldMaskData(userRole, dataType),
      limitDataExposure: true,
      requireConsent: isConsentRequired(dataType),
      ...config.privacySettings
    },
    accessControls: {
      readPermission: hasReadPermission(userRole, dataType),
      writePermission: hasWritePermission(userRole, dataType),
      deletePermission: hasDeletePermission(userRole, dataType),
      sharePermission: hasSharePermission(userRole, dataType)
    }
  };
};

/**
 * Generate comprehensive educational theme configuration with institutional
 * branding, accessibility compliance, and role-based customization.
 * 
 * @param {ThemePreference} preference - Base theme preference (light, dark, auto)
 * @param {InstitutionalBranding} branding - Institutional branding configuration
 * @param {UserRole} userRole - User role for role-based theming
 * @returns {EducationalTheme} Complete educational theme configuration
 */
export const generateEducationalTheme = (
  preference: ThemePreference = 'light',
  branding: InstitutionalBranding = {},
  userRole: UserRole = 'teacher'
): EducationalTheme => {
  return {
    mode: preference,
    colors: {
      primary: branding.primaryColor || EDUCATIONAL_COMPONENT_DEFAULTS.colors.primary,
      secondary: branding.secondaryColor || EDUCATIONAL_COMPONENT_DEFAULTS.colors.secondary,
      success: EDUCATIONAL_COMPONENT_DEFAULTS.colors.success,
      warning: EDUCATIONAL_COMPONENT_DEFAULTS.colors.warning,
      error: EDUCATIONAL_COMPONENT_DEFAULTS.colors.error,
      info: EDUCATIONAL_COMPONENT_DEFAULTS.colors.info,
      background: getThemeBackgroundColor(preference),
      surface: getThemeSurfaceColor(preference),
      text: getThemeTextColor(preference)
    },
    typography: {
      fontFamily: branding.fontFamily || EDUCATIONAL_COMPONENT_DEFAULTS.typography.fontFamily,
      fontSize: EDUCATIONAL_COMPONENT_DEFAULTS.typography.fontSize,
      fontWeight: EDUCATIONAL_COMPONENT_DEFAULTS.typography.fontWeight,
      lineHeight: EDUCATIONAL_COMPONENT_DEFAULTS.typography.lineHeight,
      accessibility: {
        minFontSize: 14,
        maxLineLength: 80,
        contrastRatio: 4.5
      }
    },
    spacing: EDUCATIONAL_COMPONENT_DEFAULTS.spacing,
    breakpoints: EDUCATIONAL_COMPONENT_DEFAULTS.breakpoints,
    accessibility: {
      highContrast: preference === 'high-contrast',
      reducedMotion: false,
      forceFocus: true,
      announceChanges: true
    },
    roleSpecific: {
      userRole,
      customizations: getRoleSpecificCustomizations(userRole)
    },
    institutional: branding
  };
};

/**
 * Create offline-first component configuration with sync management,
 * caching strategies, and educational data persistence.
 * 
 * @param {OfflineStrategy} strategy - Offline operation strategy
 * @param {CachingConfig} caching - Caching configuration options
 * @returns {OfflineComponentConfig} Offline component configuration
 */
export const createOfflineComponentConfig = (
  strategy: OfflineStrategy = 'cache-first',
  caching: CachingConfig = {}
): OfflineComponentConfig => {
  return {
    strategy,
    caching: {
      enabled: true,
      ttl: 3600000, // 1 hour default
      maxSize: 50 * 1024 * 1024, // 50MB default
      compressionEnabled: true,
      encryptionEnabled: true,
      ...caching
    },
    sync: {
      enabled: true,
      interval: 300000, // 5 minutes
      retryAttempts: 3,
      conflictResolution: 'last-write-wins',
      batchSize: 100
    },
    persistence: {
      indexedDB: true,
      localStorage: false,
      sessionStorage: false,
      cacheAPI: true
    },
    offline: {
      enableOfflineIndicators: true,
      offlineTimeoutMs: 5000,
      enableBackgroundSync: true,
      queueOfflineActions: true
    }
  };
};

// =============================================================================
// TYPE GUARDS AND VALIDATION FUNCTIONS
// =============================================================================

/**
 * Type guard to validate if an object is a valid educational component props configuration.
 * 
 * @param {unknown} props - Object to validate
 * @returns {props is EducationalComponentProps} Type guard result
 */
export const isEducationalComponentProps = (props: unknown): props is EducationalComponentProps => {
  if (!props || typeof props !== 'object') return false;
  
  const componentProps = props as EducationalComponentProps;
  return (
    'accessibility' in componentProps &&
    'educational' in componentProps &&
    typeof componentProps.accessibility === 'object' &&
    typeof componentProps.educational === 'object'
  );
};

/**
 * Type guard to validate if a user role is a valid educational user role.
 * 
 * @param {unknown} role - Role to validate
 * @returns {role is UserRole} Type guard result
 */
export const isValidUserRole = (role: unknown): role is UserRole => {
  return typeof role === 'string' && 
    ['principal', 'teacher', 'supply_officer', 'district_admin', 'student', 'parent'].includes(role);
};

/**
 * Type guard to validate if data classification is a valid educational data type.
 * 
 * @param {unknown} dataType - Data type to validate
 * @returns {dataType is EducationalDataType} Type guard result
 */
export const isValidEducationalDataType = (dataType: unknown): dataType is EducationalDataType => {
  return typeof dataType === 'string' && 
    ['student_pii', 'academic_records', 'staff_info', 'supply_data', 'infrastructure_data', 'public_info'].includes(dataType);
};

/**
 * Validate component accessibility configuration for educational compliance.
 * 
 * @param {ComponentAccessibilityConfig} config - Configuration to validate
 * @returns {boolean} Validation result
 */
export const isAccessibilityCompliant = (config: ComponentAccessibilityConfig): boolean => {
  return config.keyboardNavigation &&
    config.screenReaderSupport &&
    config.ariaLabels &&
    Object.keys(config.ariaLabels).length > 0 &&
    config.focusManagement?.trapFocus !== false;
};

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATIONS
// =============================================================================

/**
 * Registry of all common component modules for dynamic loading and introspection.
 * Provides comprehensive module metadata and loading capabilities for educational
 * component ecosystem management.
 */
export const COMMON_COMPONENT_REGISTRY = {
  Layout: {
    module: 'Layout Module',
    components: ['Header', 'Footer', 'Layout', 'Sidebar'],
    description: 'PWA app shell layout components with offline-first capabilities',
    features: ['responsive design', 'role-based theming', 'accessibility compliance'],
    compliance: ['WCAG 2.1 AA', 'PWA standards']
  },
  Navigation: {
    module: 'Navigation Module',
    components: ['MainNavigation', 'MobileNavigation', 'BreadcrumbNavigation', 'TabNavigation'],
    description: 'Educational navigation components with role-based menus',
    features: ['offline routing', 'role-based access', 'educational workflows'],
    compliance: ['FERPA', 'WCAG 2.1 AA']
  },
  Forms: {
    module: 'Forms Module',
    components: ['Input', 'Select', 'Checkbox', 'DatePicker', 'TimePicker', 'FileUpload', 'PhotoCapture', 'FormValidation'],
    description: 'FERPA-compliant form components with offline validation',
    features: ['educational validation', 'offline forms', 'data encryption'],
    compliance: ['FERPA', 'COPPA', 'WCAG 2.1 AA']
  },
  Buttons: {
    module: 'Buttons Module',
    components: ['Button', 'IconButton', 'FloatingActionButton', 'LoadingButton'],
    description: 'Educational action components with accessibility compliance',
    features: ['PWA optimization', 'role-based styling', 'touch support'],
    compliance: ['WCAG 2.1 AA', 'PWA best practices']
  },
  Tables: {
    module: 'Tables Module',
    components: ['DataTable', 'FilterBar', 'Pagination', 'SortableHeader'],
    description: 'Educational data table components with offline sorting',
    features: ['role-based filtering', 'offline operation', 'performance optimization'],
    compliance: ['FERPA', 'WCAG 2.1 AA']
  },
  Notifications: {
    module: 'Notifications Module',
    components: ['Alert', 'Toast', 'NotificationCenter', 'OfflineIndicator', 'SyncStatus'],
    description: 'PWA notification components with offline awareness',
    features: ['push notifications', 'offline queuing', 'role-based messaging'],
    compliance: ['FERPA', 'PWA notifications', 'WCAG 2.1 AA']
  },
  Charts: {
    module: 'Charts Module',
    components: ['BarChart', 'LineChart', 'PieChart', 'DoughnutChart', 'RadarChart'],
    description: 'Educational data visualization with offline capabilities',
    features: ['Chart.js integration', 'educational analytics', 'accessibility support'],
    compliance: ['FERPA', 'WCAG 2.1 AA', 'Chart.js 4.4+']
  },
  Cards: {
    module: 'Cards Module',
    components: ['Card', 'StudentCard', 'StaffCard', 'MetricCard', 'SupplyCard'],
    description: 'Educational content cards with FERPA compliance',
    features: ['role-based visibility', 'privacy protection', 'educational theming'],
    compliance: ['FERPA', 'COPPA', 'WCAG 2.1 AA']
  },
  Modals: {
    module: 'Modals Module',
    components: ['Modal', 'ConfirmationModal', 'FormModal', 'PhotoModal'],
    description: 'Educational modal dialogs with accessibility compliance',
    features: ['offline forms', 'FERPA compliance', 'focus management'],
    compliance: ['FERPA', 'WCAG 2.1 AA', 'PWA patterns']
  },
  Loading: {
    module: 'Loading Module',
    components: ['LoadingSpinner', 'LoadingOverlay', 'ProgressBar', 'SkeletonLoader'],
    description: 'PWA loading components with sync awareness',
    features: ['sync status', 'educational context', 'accessibility support'],
    compliance: ['WCAG 2.1 AA', 'PWA performance']
  },
  ErrorBoundary: {
    module: 'ErrorBoundary Module',
    components: ['ErrorBoundary', 'ErrorFallback'],
    description: 'Educational error handling with FERPA-compliant reporting',
    features: ['error recovery', 'privacy protection', 'user-friendly messaging'],
    compliance: ['FERPA', 'WCAG 2.1 AA', 'React best practices']
  }
} as const;

/**
 * Default configuration for educational components with comprehensive PWA support,
 * accessibility compliance, and educational domain optimization.
 */
export const EDUCATIONAL_COMPONENT_DEFAULTS = {
  theme: 'educational',
  accessibility: {
    wcagLevel: 'AA',
    keyboardNavigation: true,
    screenReaderSupport: true,
    highContrastSupport: true,
    reducedMotionSupport: true,
    focusManagement: {
      trapFocus: true,
      restoreFocus: true,
      skipLinks: true
    },
    ariaLabels: {
      required: 'Required field',
      optional: 'Optional field',
      error: 'Error',
      loading: 'Loading',
      offline: 'Offline mode'
    }
  },
  compliance: {
    ferpa: true,
    coppa: true,
    gdpr: false,
    ccpa: false
  },
  offline: {
    enabled: true,
    cacheStrategy: 'cache-first',
    syncInterval: 300000,
    maxOfflineDays: 30
  },
  roleAware: {
    enabled: true,
    inheritPermissions: true,
    cascadeRestrictions: true
  },
  pwa: {
    serviceWorkerEnabled: true,
    pushNotificationsEnabled: true,
    backgroundSyncEnabled: true,
    installPromptEnabled: true
  },
  educational: {
    academicYearAware: true,
    gradeAware: true,
    roleBasedTheming: true,
    institutionalBranding: true,
    educationalValidation: true
  },
  performance: {
    lazyLoading: true,
    codesplitting: true,
    imageOptimization: true,
    bundleOptimization: true
  },
  colors: {
    primary: '#1976D2',
    secondary: '#424242',
    success: '#4CAF50',
    warning: '#FF9800',
    error: '#F44336',
    info: '#2196F3'
  },
  typography: {
    fontFamily: 'Roboto, Arial, sans-serif',
    fontSize: {
      xs: '0.75rem',
      sm: '0.875rem',
      md: '1rem',
      lg: '1.125rem',
      xl: '1.25rem',
      xxl: '1.5rem'
    },
    fontWeight: {
      light: 300,
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700
    },
    lineHeight: {
      tight: 1.25,
      normal: 1.5,
      relaxed: 1.75
    }
  },
  spacing: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem',
    xxl: '3rem'
  },
  breakpoints: {
    xs: '320px',
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    xxl: '1536px'
  }
} as const;

/**
 * Educational user roles with comprehensive permission mapping and access control
 * configuration for role-based component behavior and data access.
 */
export const EDUCATIONAL_USER_ROLES = {
  PRINCIPAL: {
    role: 'principal',
    displayName: 'Principal',
    permissions: ['all'],
    dataAccess: ['student_pii', 'academic_records', 'staff_info', 'supply_data', 'infrastructure_data'],
    features: ['full_dashboard', 'reports', 'user_management', 'emergency_notifications'],
    restrictions: [],
    theme: 'principal'
  },
  TEACHER: {
    role: 'teacher',
    displayName: 'Teacher',
    permissions: ['read_students', 'write_students', 'read_academic', 'write_academic'],
    dataAccess: ['assigned_students', 'academic_records', 'attendance_data'],
    features: ['class_management', 'attendance', 'gradebook', 'parent_communication'],
    restrictions: ['limited_student_access', 'assigned_classes_only'],
    theme: 'teacher'
  },
  SUPPLY_OFFICER: {
    role: 'supply_officer',
    displayName: 'Supply Officer',
    permissions: ['read_supplies', 'write_supplies', 'allocate_supplies'],
    dataAccess: ['supply_data', 'infrastructure_data', 'basic_student_info'],
    features: ['inventory_management', 'supply_allocation', 'maintenance_tracking'],
    restrictions: ['no_academic_data', 'limited_student_info'],
    theme: 'supply'
  },
  DISTRICT_ADMIN: {
    role: 'district_admin',
    displayName: 'District Administrator',
    permissions: ['all', 'multi_school_access', 'policy_management'],
    dataAccess: ['all_data_types'],
    features: ['multi_school_dashboard', 'district_reports', 'policy_management', 'compliance_monitoring'],
    restrictions: [],
    theme: 'district'
  },
  STUDENT: {
    role: 'student',
    displayName: 'Student',
    permissions: ['read_own_data'],
    dataAccess: ['own_academic_records', 'own_attendance'],
    features: ['student_portal', 'own_grades', 'assignments'],
    restrictions: ['own_data_only', 'no_other_students'],
    theme: 'student'
  },
  PARENT: {
    role: 'parent',
    displayName: 'Parent/Guardian',
    permissions: ['read_child_data'],
    dataAccess: ['child_academic_records', 'child_attendance'],
    features: ['parent_portal', 'child_progress', 'communication'],
    restrictions: ['child_data_only', 'no_other_families'],
    theme: 'parent'
  }
} as const;

/**
 * PWA configuration constants for educational component integration with
 * service workers, offline capabilities, and progressive enhancement.
 */
export const PWA_EDUCATIONAL_CONFIG = {
  serviceWorker: {
    enabled: true,
    cacheStrategy: 'cache-first',
    backgroundSync: true,
    pushNotifications: true,
    updateNotifications: true
  },
  manifest: {
    name: 'School Management System',
    shortName: 'SchoolMS',
    theme_color: '#1976D2',
    background_color: '#ffffff',
    display: 'standalone',
    orientation: 'portrait-primary',
    categories: ['education', 'productivity', 'utilities'],
    lang: 'en'
  },
  offline: {
    maxCacheDays: 30,
    fallbackPages: ['/offline', '/login'],
    cacheKeyPrefix: 'school-ms-v1',
    enableOfflineIndicator: true,
    syncRetryDelay: 5000,
    maxRetryAttempts: 3
  },
  performance: {
    prefetchRoutes: true,
    lazyLoadComponents: true,
    imageOptimization: true,
    criticalResourceHints: true
  }
} as const;

/**
 * Accessibility configuration constants ensuring WCAG 2.1 AA compliance
 * across all educational components with comprehensive support features.
 */
export const ACCESSIBILITY_CONFIG = {
  wcag: {
    level: 'AA',
    version: '2.1'
  },
  features: {
    keyboardNavigation: true,
    screenReaderSupport: true,
    highContrastMode: true,
    reducedMotion: true,
    focusVisible: true,
    skipLinks: true,
    ariaLive: true,
    colorContrast: true
  },
  announcements: {
    routeChanges: true,
    formErrors: true,
    loadingStates: true,
    statusUpdates: true,
    dataChanges: true
  },
  keyboard: {
    tabNavigation: true,
    arrowKeyNavigation: true,
    escapeKey: true,
    enterKey: true,
    spaceKey: true
  },
  screenReader: {
    ariaLabels: true,
    ariaDescriptions: true,
    ariaLive: true,
    roleAttributes: true,
    landmarkRegions: true
  }
} as const;

// =============================================================================
// PERFORMANCE MONITORING AND OPTIMIZATION
// =============================================================================

/**
 * Component performance monitoring configuration for educational PWA optimization.
 */
export const COMPONENT_PERFORMANCE_CONFIG = {
  monitoring: {
    enabled: process.env.NODE_ENV === 'production',
    metricsEndpoint: '/api/metrics',
    sampleRate: 0.1,
    maxMetricsBuffer: 100
  },
  thresholds: {
    componentMount: 100, // ms
    renderTime: 16, // ms (60fps)
    memoryUsage: 50, // MB
    bundleSize: 5 // MB per component module
  },
  optimization: {
    lazyLoading: true,
    treeSahking: true,
    bundleSplitting: true,
    imageOptimization: true,
    cacheOptimization: true
  }
} as const;

// =============================================================================
// DEFAULT EXPORT OBJECT
// =============================================================================

/**
 * Default export object providing convenient access to all common components,
 * utilities, constants, and configuration for educational applications.
 */
export default {
  // Layout Components
  Header,
  Footer,
  Layout,
  Sidebar,
  
  // Navigation Components
  MainNavigation,
  MobileNavigation,
  BreadcrumbNavigation,
  TabNavigation,
  
  // Form Components
  Input,
  Select,
  Checkbox,
  DatePicker,
  TimePicker,
  FileUpload,
  PhotoCapture,
  FormValidation,
  
  // Button Components
  Button,
  IconButton,
  FloatingActionButton,
  LoadingButton,
  
  // Table Components
  DataTable,
  FilterBar,
  Pagination,
  SortableHeader,
  
  // Notification Components
  Alert,
  Toast,
  NotificationCenter,
  OfflineIndicator,
  SyncStatus,
  
  // Chart Components
  BarChart,
  LineChart,
  PieChart,
  DoughnutChart,
  RadarChart,
  
  // Card Components
  Card,
  StudentCard,
  StaffCard,
  MetricCard,
  SupplyCard,
  
  // Modal Components
  Modal,
  ConfirmationModal,
  FormModal,
  PhotoModal,
  
  // Loading Components
  LoadingSpinner,
  LoadingOverlay,
  ProgressBar,
  SkeletonLoader,
  
  // Error Boundary Components
  ErrorBoundary,
  ErrorFallback,
  
  // Utility Functions
  createEducationalComponentConfig,
  validateComponentAccessibility,
  createFERPACompliantProps,
  generateEducationalTheme,
  createOfflineComponentConfig,
  
  // Type Guards
  isEducationalComponentProps,
  isValidUserRole,
  isValidEducationalDataType,
  isAccessibilityCompliant,
  
  // Constants and Configuration
  COMMON_COMPONENT_REGISTRY,
  EDUCATIONAL_COMPONENT_DEFAULTS,
  EDUCATIONAL_USER_ROLES,
  PWA_EDUCATIONAL_CONFIG,
  ACCESSIBILITY_CONFIG,
  COMPONENT_PERFORMANCE_CONFIG
} as const;

// =============================================================================
// COMPONENT LIBRARY METADATA
// =============================================================================

/**
 * Educational Common Components Library metadata for system identification,
 * versioning, and comprehensive feature documentation.
 */
export const EDUCATIONAL_COMPONENTS_LIBRARY_INFO = {
  name: 'School Management System Common Components Library',
  version: '1.0.0',
  description: 'Comprehensive PWA component library for educational management systems',
  author: 'School Management System Development Team',
  license: 'Educational Use License',
  repository: {
    type: 'git',
    url: 'https://github.com/school-ms/components'
  },
  technologies: {
    react: '18.2+',
    typescript: '5.3+',
    tailwindcss: '3.4+',
    chartjs: '4.4+',
    indexeddb: 'native',
    serviceWorker: 'native'
  },
  features: [
    'Progressive Web Application (PWA) optimized components',
    'Offline-first architecture with comprehensive caching',
    'WCAG 2.1 AA accessibility compliance',
    'FERPA/COPPA educational data protection',
    'Role-based access control integration',
    'Mobile-first responsive design',
    'Educational domain-specific validation',
    'Real-time sync with conflict resolution',
    'Comprehensive TypeScript support',
    'Educational analytics and insights',
    'Multi-language support preparation',
    'Institutional branding customization'
  ],
  compliance: [
    'FERPA (Family Educational Rights and Privacy Act)',
    'COPPA (Children\'s Online Privacy Protection Act)',
    'WCAG 2.1 AA (Web Content Accessibility Guidelines)',
    'PWA Best Practices and Standards',
    'React 18+ Concurrent Features',
    'TypeScript 5.3+ Strict Mode'
  ],
  modules: {
    layout: 'App shell and structural components',
    navigation: 'Educational navigation with role-based menus',
    forms: 'FERPA-compliant form components with validation',
    buttons: 'Accessible action components with PWA optimization',
    tables: 'Educational data presentation with filtering',
    notifications: 'PWA notifications with offline awareness',
    charts: 'Educational data visualization with analytics',
    cards: 'Content presentation with privacy compliance',
    modals: 'Dialog components with accessibility support',
    loading: 'PWA loading states with sync awareness',
    errorBoundary: 'Error handling with educational context'
  }
} as const;