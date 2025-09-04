/**
 * Barrel export file for educational loading components in the School Management System PWA
 * 
 * Provides centralized access to LoadingSpinner, LoadingOverlay, ProgressBar, and SkeletonLoader
 * components with their associated TypeScript interfaces, utility functions, and educational
 * context types. Implements comprehensive PWA loading patterns with offline-first capabilities,
 * WCAG 2.1 AA accessibility compliance, role-based theming, and educational workflow integration
 * for student enrollment, attendance tracking, supply management, and infrastructure assessment.
 * 
 * Features:
 * - Complete loading component ecosystem for educational management
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * - Role-based theming for Principal, Teacher, Supply Officer, and District Administrator
 * - Offline-first PWA architecture with sync-aware loading states
 * - Educational context awareness for school management workflows
 * - Performance-optimized with reduced motion and slow connection support
 * - Comprehensive TypeScript type safety with educational domain types
 * - Tree-shakable exports for optimal bundle size
 * 
 * @fileoverview Educational loading components barrel export for PWA architecture
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// =============================================================================
// COMPONENT EXPORTS
// =============================================================================

// LoadingSpinner component and related exports
export {
  LoadingSpinner,
  type LoadingSpinnerProps,
  type SpinnerSize,
  type SpinnerVariant,
  type SpinnerColor,
  type EducationalContext,
  getSpinnerAriaLabel,
  getSpinnerEducationalMessage,
  getSpinnerSyncMessage
} from './LoadingSpinner';

// LoadingOverlay component and related exports
export {
  LoadingOverlay,
  type LoadingOverlayProps,
  type OverlayBackdrop,
  type OverlaySize,
  type OverlayAnimation,
  useLoadingOverlay,
  type LoadingOverlayOptions,
  type EducationalOperationType,
  createLoadingOverlay,
  dismissLoadingOverlay
} from './LoadingOverlay';

// ProgressBar component and related exports
export {
  ProgressBar,
  type ProgressBarProps,
  type EducationalProgressThresholds,
  type SyncProgressState,
  type ProgressVariant,
  calculateProgressPercentage,
  announceProgressToScreenReader,
  formatEducationalProgressMessage,
  getProgressColorScheme
} from './ProgressBar';

// SkeletonLoader component and related exports
export {
  SkeletonLoader,
  type SkeletonLoaderProps,
  type SkeletonShape,
  type EducationalContentType,
  type EducationalSkeletonPattern
} from './SkeletonLoader';

// =============================================================================
// EDUCATIONAL TYPE DEFINITIONS
// =============================================================================

/**
 * Unified educational context type for all loading components
 * Represents different educational workflows and operations
 */
export type EducationalLoadingContext = 
  | 'student_enrollment'
  | 'attendance_tracking'
  | 'supply_management'
  | 'infrastructure_assessment'
  | 'staff_management'
  | 'academic_reporting'
  | 'data_synchronization'
  | 'system_administration'
  | 'compliance_monitoring'
  | 'emergency_operations';

/**
 * Loading component variant type for consistent theming across all components
 */
export type LoadingComponentVariant = 
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'neutral';

/**
 * Network-aware loading behavior configuration
 */
export interface NetworkAwareLoadingConfig {
  /** Enable reduced animations on slow connections */
  adaptToNetworkSpeed: boolean;
  /** Show offline indicators */
  showOfflineStatus: boolean;
  /** Enable sync progress tracking */
  enableSyncTracking: boolean;
  /** Estimated data size for progress calculation */
  estimatedDataSize?: number;
}

/**
 * Educational accessibility configuration for loading components
 */
export interface EducationalAccessibilityConfig {
  /** Enable screen reader announcements */
  enableScreenReaderText: boolean;
  /** Respect reduced motion preferences */
  respectReducedMotion: boolean;
  /** Enable high contrast mode support */
  enableHighContrast: boolean;
  /** Provide estimated loading times */
  announceEstimatedTime: boolean;
  /** Use educational language for announcements */
  useEducationalLanguage: boolean;
}

/**
 * Role-based loading theme configuration
 */
export interface RoleBasedLoadingTheme {
  /** Primary brand color for role */
  primaryColor: string;
  /** Secondary accent color */
  secondaryColor: string;
  /** Background color theme */
  backgroundColor: string;
  /** Text color for accessibility */
  textColor: string;
  /** Animation style preference */
  animationStyle: 'subtle' | 'standard' | 'enhanced';
}

// =============================================================================
// GLOBAL CONSTANTS AND REGISTRIES
// =============================================================================

/**
 * Educational loading component registry for dynamic component loading and management
 * Enables programmatic access to all loading components by string identifier
 */
export const LOADING_COMPONENT_REGISTRY = {
  LoadingSpinner: 'LoadingSpinner',
  LoadingOverlay: 'LoadingOverlay', 
  ProgressBar: 'ProgressBar',
  SkeletonLoader: 'SkeletonLoader'
} as const;

/**
 * Default configuration for educational loading components with PWA optimization
 * and educational best practices for accessibility and performance
 */
export const EDUCATIONAL_LOADING_DEFAULTS = {
  /** Default spinner size for educational contexts */
  defaultSpinnerSize: 'md' as const,
  /** Default overlay backdrop style */
  defaultOverlayBackdrop: 'blur' as const,
  /** Default progress bar variant */
  defaultProgressVariant: 'primary' as const,
  /** Default skeleton animation state */
  defaultSkeletonAnimation: true,
  /** Default accessibility compliance level */
  defaultAccessibilityLevel: 'AA' as const,
  /** Default sync awareness */
  defaultSyncAware: true,
  /** Default network adaptation */
  defaultNetworkAdaptive: true,
  /** Default educational context */
  defaultEducationalContext: 'data_synchronization' as const
} as const;

/**
 * Educational role-based loading theme configurations
 * Provides consistent theming across all loading components based on user roles
 */
export const EDUCATIONAL_LOADING_THEMES: Record<string, RoleBasedLoadingTheme> = {
  DISTRICT_ADMIN: {
    primaryColor: '#1976d2', // Deep blue for administrative authority
    secondaryColor: '#42a5f5', // Light blue accent
    backgroundColor: '#e3f2fd', // Very light blue background
    textColor: '#0d47a1', // Dark blue text for high contrast
    animationStyle: 'enhanced'
  },
  PRINCIPAL: {
    primaryColor: '#388e3c', // Green for school leadership
    secondaryColor: '#66bb6a', // Light green accent
    backgroundColor: '#e8f5e8', // Very light green background
    textColor: '#1b5e20', // Dark green text
    animationStyle: 'enhanced'
  },
  TEACHER: {
    primaryColor: '#f57c00', // Orange for educational focus
    secondaryColor: '#ffb74d', // Light orange accent
    backgroundColor: '#fff3e0', // Very light orange background
    textColor: '#e65100', // Dark orange text
    animationStyle: 'standard'
  },
  SUPPLY_OFFICER: {
    primaryColor: '#7b1fa2', // Purple for supply management
    secondaryColor: '#ba68c8', // Light purple accent
    backgroundColor: '#f3e5f5', // Very light purple background
    textColor: '#4a148c', // Dark purple text
    animationStyle: 'subtle'
  },
  DEFAULT: {
    primaryColor: '#424242', // Neutral gray
    secondaryColor: '#757575', // Medium gray
    backgroundColor: '#f5f5f5', // Light gray background
    textColor: '#212121', // Dark gray text
    animationStyle: 'standard'
  }
} as const;

/**
 * Educational loading message templates for different contexts and operations
 * Provides contextual, educational-appropriate loading messages
 */
export const EDUCATIONAL_LOADING_MESSAGES = {
  STUDENT_ENROLLMENT: {
    loading: 'Enrolling student in the system...',
    syncing: 'Syncing enrollment data with district database...',
    offline: 'Student enrolled locally. Will sync when online.',
    error: 'Unable to complete enrollment. Please try again.'
  },
  ATTENDANCE_TRACKING: {
    loading: 'Recording student attendance...',
    syncing: 'Synchronizing attendance with central records...',
    offline: 'Attendance recorded locally. Will sync when connected.',
    error: 'Unable to record attendance. Please verify and retry.'
  },
  SUPPLY_MANAGEMENT: {
    loading: 'Processing supply allocation...',
    syncing: 'Updating inventory across all locations...',
    offline: 'Supply changes saved locally. Will sync when online.',
    error: 'Unable to process supply changes. Check inventory limits.'
  },
  INFRASTRUCTURE_ASSESSMENT: {
    loading: 'Saving facility assessment...',
    syncing: 'Uploading photos and assessment data...',
    offline: 'Assessment saved locally. Photos will upload when connected.',
    error: 'Unable to save assessment. Please check all required fields.'
  },
  DATA_SYNCHRONIZATION: {
    loading: 'Synchronizing school data...',
    syncing: 'Merging local changes with cloud database...',
    offline: 'Working offline. Changes will sync automatically.',
    error: 'Sync failed. Some data may not be up to date.'
  },
  STAFF_MANAGEMENT: {
    loading: 'Processing staff information...',
    syncing: 'Updating staff directory across system...',
    offline: 'Staff changes saved locally. Will sync when online.',
    error: 'Unable to update staff information. Please verify permissions.'
  },
  ACADEMIC_REPORTING: {
    loading: 'Generating academic report...',
    syncing: 'Compiling data from all sources...',
    offline: 'Using locally available data for report.',
    error: 'Unable to generate report. Some data may be missing.'
  },
  SYSTEM_ADMINISTRATION: {
    loading: 'Applying system changes...',
    syncing: 'Propagating configuration across all modules...',
    offline: 'Configuration saved locally. Will apply when online.',
    error: 'Unable to apply system changes. Check administrative permissions.'
  }
} as const;

/**
 * Performance configuration constants for educational loading components
 * Optimized for low-end devices common in educational environments
 */
export const LOADING_PERFORMANCE_CONFIG = {
  /** Maximum animation duration for accessibility */
  MAX_ANIMATION_DURATION: 2000,
  /** Minimum animation duration for visibility */
  MIN_ANIMATION_DURATION: 300,
  /** Debounce delay for rapid state changes */
  STATE_CHANGE_DEBOUNCE: 150,
  /** Skeleton count limits for performance */
  MAX_SKELETON_COUNT: 50,
  /** Progress update throttle interval */
  PROGRESS_UPDATE_THROTTLE: 100,
  /** Overlay fade transition duration */
  OVERLAY_TRANSITION_DURATION: 250,
  /** Cache TTL for loading state persistence */
  LOADING_STATE_CACHE_TTL: 300000 // 5 minutes
} as const;

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Gets the appropriate loading theme configuration based on user role
 * 
 * @param userRole - User role for theme selection
 * @returns Role-based loading theme configuration
 */
export function getEducationalLoadingTheme(userRole: string): RoleBasedLoadingTheme {
  return EDUCATIONAL_LOADING_THEMES[userRole] || EDUCATIONAL_LOADING_THEMES.DEFAULT;
}

/**
 * Determines optimal loading component based on educational context and user preferences
 * 
 * @param context - Educational loading context
 * @param isOffline - Whether system is offline
 * @param userRole - User role for context-aware recommendations
 * @returns Recommended loading component configuration
 */
export function getOptimalLoadingComponent(
  context: EducationalLoadingContext,
  isOffline: boolean,
  userRole: string
): {
  component: keyof typeof LOADING_COMPONENT_REGISTRY;
  config: Record<string, any>;
} {
  const theme = getEducationalLoadingTheme(userRole);
  
  // Context-specific component recommendations
  switch (context) {
    case 'student_enrollment':
    case 'staff_management':
      return {
        component: 'LoadingOverlay',
        config: {
          message: EDUCATIONAL_LOADING_MESSAGES.STUDENT_ENROLLMENT.loading,
          showProgress: true,
          backdrop: 'blur',
          educationalContext: context,
          syncAware: true
        }
      };
      
    case 'attendance_tracking':
      return {
        component: 'ProgressBar',
        config: {
          variant: 'primary',
          showPercentage: true,
          educationalContext: context,
          ferpaCompliant: true
        }
      };
      
    case 'supply_management':
    case 'infrastructure_assessment':
      return {
        component: 'LoadingSpinner',
        config: {
          size: 'md',
          variant: 'circular',
          educationalContext: context,
          syncAware: true,
          networkStatus: isOffline ? 'offline' : 'online'
        }
      };
      
    case 'academic_reporting':
    case 'data_synchronization':
      return {
        component: 'SkeletonLoader',
        config: {
          contentType: context === 'academic_reporting' ? 'student_profile' : 'staff_directory',
          educationalPattern: 'dashboard_metric_layout',
          count: 3,
          enableAnimation: !isOffline,
          syncAware: true
        }
      };
      
    default:
      return {
        component: 'LoadingSpinner',
        config: {
          size: 'md',
          variant: 'circular',
          color: 'primary',
          educationalContext: 'data_synchronization'
        }
      };
  }
}

/**
 * Creates a unified loading state configuration for educational workflows
 * 
 * @param options - Loading state configuration options
 * @returns Standardized loading state configuration
 */
export function createEducationalLoadingState(options: {
  context: EducationalLoadingContext;
  userRole: string;
  isOffline: boolean;
  syncRequired: boolean;
  estimatedDuration?: number;
  accessibilityEnabled?: boolean;
}): {
  component: keyof typeof LOADING_COMPONENT_REGISTRY;
  props: Record<string, any>;
  messages: typeof EDUCATIONAL_LOADING_MESSAGES[keyof typeof EDUCATIONAL_LOADING_MESSAGES];
} {
  const { component, config } = getOptimalLoadingComponent(options.context, options.isOffline, options.userRole);
  const theme = getEducationalLoadingTheme(options.userRole);
  const messages = EDUCATIONAL_LOADING_MESSAGES[options.context.toUpperCase() as keyof typeof EDUCATIONAL_LOADING_MESSAGES] 
    || EDUCATIONAL_LOADING_MESSAGES.DATA_SYNCHRONIZATION;
  
  // Enhanced props with educational context
  const enhancedProps = {
    ...config,
    ...EDUCATIONAL_LOADING_DEFAULTS,
    
    // Accessibility configuration
    enableScreenReaderText: options.accessibilityEnabled !== false,
    accessibilityLabel: messages.loading,
    estimatedLoadTime: options.estimatedDuration,
    
    // Educational theming
    userRole: options.userRole,
    primaryColor: theme.primaryColor,
    
    // PWA configuration
    syncAware: options.syncRequired,
    networkAdaptive: true,
    offlineCapable: true,
    
    // Performance optimization
    disableAnimationOnSlowConnection: true,
    respectReducedMotion: true
  };
  
  return {
    component,
    props: enhancedProps,
    messages
  };
}

/**
 * Validates loading component configuration for educational compliance
 * 
 * @param config - Loading component configuration to validate
 * @returns Validation result with compliance status
 */
export function validateEducationalLoadingConfig(config: Record<string, any>): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  complianceLevel: 'WCAG_A' | 'WCAG_AA' | 'WCAG_AAA' | 'NON_COMPLIANT';
} {
  const errors: string[] = [];
  const warnings: string[] = [];
  let complianceLevel: 'WCAG_A' | 'WCAG_AA' | 'WCAG_AAA' | 'NON_COMPLIANT' = 'WCAG_AAA';
  
  // Accessibility validation
  if (!config.enableScreenReaderText) {
    warnings.push('Screen reader text is disabled - reduces accessibility');
    complianceLevel = 'WCAG_A';
  }
  
  if (!config.accessibilityLabel && !config.message) {
    errors.push('Missing accessibility label or message');
    complianceLevel = 'NON_COMPLIANT';
  }
  
  // Educational context validation
  if (!config.educationalContext && !config.contentType) {
    warnings.push('No educational context specified - using generic loading');
  }
  
  if (!config.userRole) {
    warnings.push('No user role specified - using default theme');
  }
  
  // PWA validation
  if (config.syncAware === false && config.educationalContext) {
    warnings.push('Sync awareness disabled for educational context - may impact user experience');
  }
  
  // Performance validation
  if (config.count && config.count > LOADING_PERFORMANCE_CONFIG.MAX_SKELETON_COUNT) {
    errors.push(`Skeleton count (${config.count}) exceeds maximum recommended (${LOADING_PERFORMANCE_CONFIG.MAX_SKELETON_COUNT})`);
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    complianceLevel
  };
}

/**
 * Creates accessibility-compliant loading component props for educational environments
 * 
 * @param baseProps - Base component props
 * @param educationalContext - Educational context for compliance
 * @returns Enhanced props with accessibility compliance
 */
export function createAccessibleLoadingProps<T extends Record<string, any>>(
  baseProps: T,
  educationalContext: EducationalLoadingContext
): T & EducationalAccessibilityConfig & NetworkAwareLoadingConfig {
  return {
    ...baseProps,
    
    // Accessibility compliance
    enableScreenReaderText: true,
    respectReducedMotion: true,
    enableHighContrast: true,
    announceEstimatedTime: true,
    useEducationalLanguage: true,
    
    // Network awareness
    adaptToNetworkSpeed: true,
    showOfflineStatus: true,
    enableSyncTracking: true,
    
    // Educational context
    educationalContext
  };
}

/**
 * Generates consistent loading component test IDs for automated testing
 * 
 * @param componentType - Loading component type
 * @param context - Educational context
 * @param index - Optional index for multiple components
 * @returns Standardized test ID
 */
export function generateLoadingTestId(
  componentType: keyof typeof LOADING_COMPONENT_REGISTRY,
  context: EducationalLoadingContext,
  index?: number
): string {
  const baseId = `loading-${componentType.toLowerCase()}-${context.replace(/_/g, '-')}`;
  return index !== undefined ? `${baseId}-${index}` : baseId;
}

/**
 * Manages loading component lifecycle with educational context awareness
 * 
 * @param context - Educational loading context
 * @param duration - Expected loading duration
 * @returns Loading lifecycle management functions
 */
export function useEducationalLoadingLifecycle(
  context: EducationalLoadingContext,
  duration?: number
) {
  return {
    /**
     * Starts loading with educational context
     */
    startLoading: (message?: string) => {
      // Implementation would integrate with loading overlay hook
      console.log(`Starting educational loading for ${context}:`, message);
    },
    
    /**
     * Updates loading progress with educational messaging
     */
    updateProgress: (progress: number, message?: string) => {
      // Implementation would update progress indicators
      console.log(`Educational loading progress for ${context}: ${progress}%`, message);
    },
    
    /**
     * Completes loading with success messaging
     */
    completeLoading: (successMessage?: string) => {
      // Implementation would clean up loading states
      console.log(`Educational loading completed for ${context}:`, successMessage);
    },
    
    /**
     * Handles loading errors with educational context
     */
    errorLoading: (error: string) => {
      // Implementation would handle error states
      console.error(`Educational loading error for ${context}:`, error);
    }
  };
}

// =============================================================================
// EDUCATIONAL COMPONENT FACTORY
// =============================================================================

/**
 * Factory interface for creating educational loading components
 */
export interface EducationalLoadingFactory {
  /**
   * Creates a loading spinner for educational contexts
   */
  createSpinner: (context: EducationalLoadingContext, userRole: string) => React.ComponentType;
  
  /**
   * Creates a loading overlay for educational workflows
   */
  createOverlay: (context: EducationalLoadingContext, userRole: string) => React.ComponentType;
  
  /**
   * Creates a progress bar for educational operations
   */
  createProgressBar: (context: EducationalLoadingContext, userRole: string) => React.ComponentType;
  
  /**
   * Creates a skeleton loader for educational content
   */
  createSkeleton: (context: EducationalLoadingContext, userRole: string) => React.ComponentType;
}

// =============================================================================
// RE-EXPORT COMMONLY USED TYPES FROM DEPENDENCIES
// =============================================================================

// Re-export user role for convenience
export { UserRole } from '../../../types/auth';

// =============================================================================
// DEFAULT EXPORT
// =============================================================================

/**
 * Default export object providing complete loading component ecosystem
 * for educational management system with centralized configuration
 */
const EducationalLoadingComponents = {
  // Components
  LoadingSpinner,
  LoadingOverlay,
  ProgressBar,
  SkeletonLoader,
  
  // Registries
  LOADING_COMPONENT_REGISTRY,
  EDUCATIONAL_LOADING_DEFAULTS,
  EDUCATIONAL_LOADING_THEMES,
  EDUCATIONAL_LOADING_MESSAGES,
  LOADING_PERFORMANCE_CONFIG,
  
  // Utilities
  getEducationalLoadingTheme,
  getOptimalLoadingComponent,
  createEducationalLoadingState,
  validateEducationalLoadingConfig,
  createAccessibleLoadingProps,
  generateLoadingTestId,
  useEducationalLoadingLifecycle
} as const;

export default EducationalLoadingComponents;