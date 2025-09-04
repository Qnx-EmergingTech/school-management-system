/**
 * Educational loading spinner component for the School Management System PWA with comprehensive
 * accessibility compliance, offline-first design, role-based theming, and educational context awareness.
 * Implements WCAG 2.1 AA standards with screen reader announcements, reduced motion support, and
 * PWA-optimized performance for sync operations, student enrollment, attendance tracking, and
 * supply management workflows.
 * 
 * Features:
 * - WCAG 2.1 AA accessibility compliance with 4.5:1 contrast ratios
 * - Educational role-based theming (Principal, Teacher, Supply Officer, District Admin)
 * - Offline-first design with sync-aware loading states
 * - Multiple size variants optimized for different educational use cases
 * - Educational context awareness for contextual messaging
 * - Screen reader announcements with educational context
 * - Reduced motion support for vestibular disorder accommodation
 * - PWA-optimized performance with efficient animations
 * - Network status integration for sync operation feedback
 * 
 * @fileoverview Comprehensive educational loading spinner component
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { // v18.0.0 - Core React functionality for component creation and performance optimization
  forwardRef, 
  useMemo, 
  useEffect, 
  useState, 
  useCallback
} from 'react';
import clsx from 'clsx'; // v2.0.0 - Conditional CSS class composition for dynamic spinner styling

// Internal imports for PWA functionality and educational compliance
import { useTheme } from '../../../contexts/ThemeContext';
import { UserRole } from '../../../types/auth';
import { NetworkStatus } from '../../../types/sync';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/**
 * Educational spinner size variants optimized for different use cases and device types
 * with touch-friendly dimensions and visual hierarchy support
 */
const SPINNER_SIZE_MAP = {
  xs: '16px',
  sm: '20px', 
  md: '24px',
  lg: '32px',
  xl: '40px',
  xxl: '48px'
} as const;

/**
 * Educational design system color integration with CSS custom properties
 * supporting role-based theming and accessibility compliance
 */
const EDUCATIONAL_COLOR_MAP = {
  primary: 'var(--color-primary)',
  secondary: 'var(--color-secondary)', 
  warning: 'var(--color-warning)',
  error: 'var(--color-error)',
  success: 'var(--color-success)',
  neutral: 'var(--color-neutral)'
} as const;

/**
 * CSS animation class mapping for different spinner variants with accessibility considerations
 * and reduced motion support
 */
const SPINNER_ANIMATION_CLASSES = {
  spin: 'animate-spin',
  pulse: 'animate-pulse',
  bounce: 'animate-bounce'
} as const;

/**
 * Screen reader announcements for educational context with descriptive messaging
 * for comprehensive accessibility support
 */
const ACCESSIBILITY_ANNOUNCEMENTS = {
  loading: 'Loading content, please wait',
  syncing: 'Synchronizing data, please wait', 
  processing: 'Processing request, please wait'
} as const;

/**
 * Educational role-specific color preferences for visual hierarchy and context
 * aligned with educational design system requirements
 */
const ROLE_COLOR_PREFERENCES = {
  [UserRole.DISTRICT_ADMIN]: 'primary',
  [UserRole.PRINCIPAL]: 'secondary',
  [UserRole.TEACHER]: 'success',
  [UserRole.SUPPLY_OFFICER]: 'warning'
} as const;

/**
 * Network status color mapping for sync-aware visual feedback with accessibility compliance
 * and educational workflow awareness
 */
const NETWORK_STATUS_COLORS = {
  [NetworkStatus.ONLINE]: 'success',
  [NetworkStatus.OFFLINE]: 'neutral', 
  [NetworkStatus.SYNCING]: 'primary'
} as const;

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Loading spinner size variants optimized for different educational use cases
 * and device types with accessibility considerations
 */
export type SpinnerSize = keyof typeof SPINNER_SIZE_MAP;

/**
 * Visual animation variants for loading spinner with educational context
 * and accessibility considerations for reduced motion support
 */
export type SpinnerVariant = 'circular' | 'dots' | 'bars' | 'pulse';

/**
 * Educational color system integration for loading spinner visual feedback
 * and context awareness with role-based theming support
 */
export type SpinnerColor = keyof typeof EDUCATIONAL_COLOR_MAP;

/**
 * Educational operation contexts for contextual loading spinner messaging
 * and accessibility announcements with comprehensive workflow coverage
 */
export type EducationalContext = 
  | 'student_enrollment'
  | 'attendance_tracking'
  | 'supply_management'
  | 'infrastructure_assessment'
  | 'data_synchronization'
  | 'report_generation'
  | 'general_loading';

/**
 * Comprehensive props interface for LoadingSpinner with educational, accessibility,
 * and PWA configuration options supporting complete customization
 */
export interface LoadingSpinnerProps {
  /** Spinner size variant for different use cases */
  size?: SpinnerSize;
  
  /** Educational color system integration */
  color?: SpinnerColor;
  
  /** Visual animation variant */
  variant?: SpinnerVariant;
  
  /** Educational operation context for messaging */
  educationalContext?: EducationalContext;
  
  /** Current user's educational role for theming */
  userRole?: UserRole;
  
  /** Enable sync-aware loading states */
  syncAware?: boolean;
  
  /** Disable animations for accessibility */
  disableAnimation?: boolean;
  
  /** Enable screen reader announcements */
  announceToScreenReader?: boolean;
  
  /** Custom accessibility label */
  ariaLabel?: string;
  
  /** Current network status for sync operations */
  networkStatus?: NetworkStatus;
  
  /** Additional CSS class names */
  className?: string;
  
  /** Custom inline styles */
  style?: React.CSSProperties;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Generates contextual ARIA label for loading spinner based on educational operation type,
 * user role, and network status for comprehensive screen reader accessibility
 * 
 * @param educationalContext - Current educational operation context
 * @param userRole - Current user's educational role for personalized messaging
 * @param customLabel - Optional custom accessibility label override
 * @param networkStatus - Current network status for sync-aware messaging
 * @returns Contextual ARIA label for screen reader accessibility
 */
export function getSpinnerAriaLabel(
  educationalContext: EducationalContext = 'general_loading',
  userRole: UserRole = UserRole.TEACHER,
  customLabel?: string,
  networkStatus?: NetworkStatus
): string {
  // Return custom label if provided for override functionality
  if (customLabel) {
    return customLabel;
  }

  // Base operation context mapping with educational workflow awareness
  const contextMessages = {
    student_enrollment: 'Loading student enrollment data',
    attendance_tracking: 'Loading attendance information',
    supply_management: 'Loading supply inventory data',
    infrastructure_assessment: 'Loading infrastructure status',
    data_synchronization: 'Synchronizing educational data',
    report_generation: 'Generating educational reports',
    general_loading: 'Loading educational content'
  };

  // Get base message from educational context
  let baseMessage = contextMessages[educationalContext];

  // Apply role-specific messaging for educational workflow awareness
  const roleAdjustments = {
    [UserRole.DISTRICT_ADMIN]: 'district-wide',
    [UserRole.PRINCIPAL]: 'school',
    [UserRole.TEACHER]: 'classroom',
    [UserRole.SUPPLY_OFFICER]: 'inventory'
  };

  const roleContext = roleAdjustments[userRole];
  if (roleContext && educationalContext !== 'general_loading') {
    baseMessage = `Loading ${roleContext} ${educationalContext.replace('_', ' ')}`;
  }

  // Include sync progress indication if network status is available
  if (networkStatus === NetworkStatus.SYNCING) {
    baseMessage += ', synchronization in progress';
  } else if (networkStatus === NetworkStatus.OFFLINE) {
    baseMessage += ', working offline';
  }

  // Add standard accessibility instruction
  return `${baseMessage}, please wait`;
}

/**
 * Computes CSS classes for loading spinner based on size, variant, color, educational context,
 * and accessibility preferences for comprehensive styling and behavior control
 * 
 * @param size - Spinner size variant for dimensions
 * @param variant - Visual animation variant for appearance
 * @param color - Educational color system integration
 * @param reducedMotion - Accessibility reduced motion preference
 * @param educationalContext - Educational context for styling adjustments
 * @param userRole - User role for theme integration
 * @returns Computed CSS class string for spinner styling
 */
export function getSpinnerClasses(
  size: SpinnerSize = 'md',
  variant: SpinnerVariant = 'circular',
  color: SpinnerColor = 'primary',
  reducedMotion: boolean = false,
  educationalContext?: EducationalContext,
  userRole?: UserRole
): string {
  const classes: string[] = [];

  // Base spinner classes for common styling
  classes.push('inline-block', 'relative');

  // Map size to CSS dimension classes with educational design system
  const sizeClasses = {
    xs: 'w-4 h-4',
    sm: 'w-5 h-5',
    md: 'w-6 h-6', 
    lg: 'w-8 h-8',
    xl: 'w-10 h-10',
    xxl: 'w-12 h-12'
  };
  classes.push(sizeClasses[size]);

  // Apply variant-specific styling with accessibility considerations
  switch (variant) {
    case 'circular':
      classes.push('border-2', 'border-current', 'border-t-transparent', 'rounded-full');
      if (!reducedMotion) {
        classes.push(SPINNER_ANIMATION_CLASSES.spin);
      }
      break;
      
    case 'dots':
      classes.push('flex', 'space-x-1');
      if (!reducedMotion) {
        classes.push(SPINNER_ANIMATION_CLASSES.pulse);
      }
      break;
      
    case 'bars':
      classes.push('flex', 'space-x-1');
      if (!reducedMotion) {
        classes.push(SPINNER_ANIMATION_CLASSES.bounce);
      }
      break;
      
    case 'pulse':
      classes.push('rounded-full', 'bg-current');
      if (!reducedMotion) {
        classes.push(SPINNER_ANIMATION_CLASSES.pulse);
      }
      break;
  }

  // Integrate educational color system with role-based preferences
  let effectiveColor = color;
  if (userRole && ROLE_COLOR_PREFERENCES[userRole] && !color) {
    effectiveColor = ROLE_COLOR_PREFERENCES[userRole] as SpinnerColor;
  }

  // Apply color classes with CSS custom properties
  const colorClasses = {
    primary: 'text-primary',
    secondary: 'text-secondary',
    warning: 'text-warning', 
    error: 'text-error',
    success: 'text-success',
    neutral: 'text-neutral'
  };
  classes.push(colorClasses[effectiveColor]);

  // Handle reduced motion accessibility requirements
  if (reducedMotion) {
    classes.push('motion-reduce:animate-none');
  }

  // Add educational context-specific styling
  if (educationalContext === 'data_synchronization') {
    classes.push('opacity-90');
  }

  // Combine classes with conditional logic for final styling
  return clsx(classes);
}

// =============================================================================
// LOADING SPINNER COMPONENT
// =============================================================================

/**
 * Educational loading spinner component with comprehensive accessibility, PWA optimization,
 * role-based theming, and educational context awareness. Provides visual feedback for
 * loading states in educational workflows with full WCAG 2.1 AA compliance.
 * 
 * Supports multiple sizes, colors, variants, and educational contexts with sync-aware
 * functionality, reduced motion accessibility, and screen reader announcements.
 * Optimized for offline-first PWA architecture with educational role-based theming.
 */
export const LoadingSpinner = forwardRef<HTMLDivElement, LoadingSpinnerProps>(({
  size = 'md',
  color,
  variant = 'circular', 
  educationalContext = 'general_loading',
  userRole,
  syncAware = false,
  disableAnimation = false,
  announceToScreenReader = true,
  ariaLabel,
  networkStatus,
  className,
  style,
  ...props
}, ref) => {
  // Get theme context for accessibility and design system integration
  const { currentTheme, systemPreferences } = useTheme();
  
  // State for dynamic accessibility announcements
  const [announcementText, setAnnouncementText] = useState<string>('');

  // Determine effective color based on role preferences and network status
  const effectiveColor = useMemo(() => {
    // Network status takes priority for sync-aware functionality
    if (syncAware && networkStatus && NETWORK_STATUS_COLORS[networkStatus]) {
      return NETWORK_STATUS_COLORS[networkStatus] as SpinnerColor;
    }
    
    // Use provided color or role-based default
    if (color) return color;
    if (userRole && ROLE_COLOR_PREFERENCES[userRole]) {
      return ROLE_COLOR_PREFERENCES[userRole] as SpinnerColor;
    }
    
    return 'primary';
  }, [color, userRole, syncAware, networkStatus]);

  // Check for reduced motion preference for accessibility compliance
  const shouldReduceMotion = useMemo(() => {
    return disableAnimation || currentTheme.reducedMotion || systemPreferences.prefersReducedMotion;
  }, [disableAnimation, currentTheme.reducedMotion, systemPreferences.prefersReducedMotion]);

  // Generate contextual ARIA label for accessibility
  const accessibilityLabel = useMemo(() => {
    return getSpinnerAriaLabel(educationalContext, userRole, ariaLabel, networkStatus);
  }, [educationalContext, userRole, ariaLabel, networkStatus]);

  // Compute CSS classes for spinner styling
  const spinnerClasses = useMemo(() => {
    return getSpinnerClasses(
      size,
      variant,
      effectiveColor,
      shouldReduceMotion,
      educationalContext,
      userRole
    );
  }, [size, variant, effectiveColor, shouldReduceMotion, educationalContext, userRole]);

  // Update screen reader announcements when context changes
  useEffect(() => {
    if (announceToScreenReader) {
      setAnnouncementText(accessibilityLabel);
    }
  }, [announceToScreenReader, accessibilityLabel]);

  // Render variant-specific spinner content
  const renderSpinnerContent = useCallback(() => {
    switch (variant) {
      case 'dots':
        return (
          <>
            <div className="w-1/4 h-1/4 bg-current rounded-full" />
            <div className="w-1/4 h-1/4 bg-current rounded-full" />
            <div className="w-1/4 h-1/4 bg-current rounded-full" />
          </>
        );
        
      case 'bars':
        return (
          <>
            <div className="w-1/6 h-full bg-current" />
            <div className="w-1/6 h-full bg-current" />
            <div className="w-1/6 h-full bg-current" />
          </>
        );
        
      case 'pulse':
      case 'circular':
      default:
        return null;
    }
  }, [variant]);

  // Set custom CSS properties for size and color integration
  const customStyle = useMemo(() => {
    const dimensions = SPINNER_SIZE_MAP[size];
    return {
      width: dimensions,
      height: dimensions,
      color: EDUCATIONAL_COLOR_MAP[effectiveColor],
      ...style
    };
  }, [size, effectiveColor, style]);

  return (
    <>
      {/* Main spinner element with comprehensive accessibility */}
      <div
        ref={ref}
        className={clsx(spinnerClasses, className)}
        style={customStyle}
        role="progressbar"
        aria-label={accessibilityLabel}
        aria-live="polite"
        aria-busy="true"
        data-testid="educational-loading-spinner"
        data-educational-context={educationalContext}
        data-user-role={userRole}
        data-sync-aware={syncAware}
        data-network-status={networkStatus}
        {...props}
      >
        {renderSpinnerContent()}
      </div>

      {/* Screen reader announcement area for accessibility */}
      {announceToScreenReader && announcementText && (
        <div
          className="sr-only"
          aria-live="assertive"
          aria-atomic="true"
          role="status"
        >
          {announcementText}
        </div>
      )}
    </>
  );
});

// Set display name for debugging and development tools
LoadingSpinner.displayName = 'LoadingSpinner';

// =============================================================================
// EXPORTS
// =============================================================================

// Export all types and interfaces for external consumption
export type {
  LoadingSpinnerProps,
  SpinnerSize,
  SpinnerVariant, 
  SpinnerColor,
  EducationalContext
};

// Export utility functions for advanced usage
export {
  getSpinnerAriaLabel,
  getSpinnerClasses,
  SPINNER_SIZE_MAP,
  EDUCATIONAL_COLOR_MAP,
  ACCESSIBILITY_ANNOUNCEMENTS
};

// Default export of the main component
export default LoadingSpinner;