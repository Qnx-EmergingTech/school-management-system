/**
 * Core foundational Button component for the School Management System PWA.
 * 
 * Implements comprehensive educational design patterns with offline-first capabilities,
 * WCAG 2.1 AA accessibility compliance, and role-based theming. Serves as the base
 * component for all educational button interactions including student management,
 * attendance tracking, supply allocation, and infrastructure management workflows.
 * 
 * Features:
 * - Intelligent permission integration with automatic access control
 * - Loading state management with educational context awareness
 * - Progressive enhancement for optimal PWA performance
 * - Role-based theming for Principal, Teacher, Supply Officer, and District Admin
 * - Offline-first architecture with sync status awareness
 * - Touch-optimized design for educational devices (44px minimum target)
 * - Comprehensive accessibility with screen reader support
 * - Educational compliance (FERPA/COPPA) with audit trail integration
 * 
 * @fileoverview Educational Button component with offline-first PWA optimization
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { forwardRef, useMemo, useCallback, MouseEventHandler } from 'react'; // v18.2.0
import { ButtonHTMLAttributes, ReactNode } from 'react'; // v18.2.0
import clsx from 'clsx'; // v2.0.0

// Internal imports for educational system integration
import { useTheme } from '../../contexts/ThemeContext';
import { usePermissions } from '../../../hooks/usePermissions';
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';
import { LoadingSpinner } from '../Loading/LoadingSpinner';
import { UserRole, PermissionAction } from '../../../types';

// =============================================================================
// CONSTANTS AND CONFIGURATION
// =============================================================================

// Minimum touch target size in pixels for educational device accessibility
const BUTTON_TOUCH_TARGET_SIZE = 44;

// Button interaction animation duration in milliseconds  
const BUTTON_ANIMATION_DURATION = 200;

// Number of button variants supporting educational workflows
const EDUCATIONAL_BUTTON_VARIANTS = 7;

// 5-minute TTL for cached permission results
const BUTTON_PERMISSION_CACHE_TTL = 300000;

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Button style variants for educational design system consistency
 */
export type ButtonVariant = 
  | 'primary'    // Primary actions (enrollment, submission)
  | 'secondary'  // Secondary actions (cancel, back)
  | 'success'    // Positive actions (approve, complete)
  | 'warning'    // Caution actions (pending review)
  | 'error'      // Destructive actions (delete, remove)
  | 'ghost'      // Subtle actions (view details)
  | 'link';      // Navigation actions (external links)

/**
 * Button sizes with touch-optimized dimensions for educational devices
 */
export type ButtonSize = 
  | 'xs'  // 32px height, compact spaces
  | 'sm'  // 36px height, form buttons
  | 'md'  // 44px height, standard touch target
  | 'lg'  // 52px height, prominent actions
  | 'xl'; // 60px height, hero actions

/**
 * Educational context interface for button operations with compliance requirements
 */
export interface EducationalContext {
  /** Educational resource being operated on */
  resource: string;
  /** Specific resource identifier if applicable */
  resourceId: string | null;
  /** Operation being performed */
  operation: string;
  /** Whether FERPA/COPPA compliance is required */
  complianceRequired: boolean;
  /** Whether audit trail logging is required */
  auditTrail: boolean;
}

/**
 * Comprehensive button props interface with educational and PWA-specific properties
 */
export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'onClick'> {
  /** Button style variant */
  variant?: ButtonVariant;
  /** Button size with touch optimization */
  size?: ButtonSize;
  /** Loading state with async operation support */
  isLoading?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Permission required to interact with button */
  permission?: string | null;
  /** Specific permission action type */
  permissionAction?: PermissionAction;
  /** Educational context for compliance and audit */
  educationalContext?: EducationalContext | null;
  /** Whether button requires online connectivity */
  requiresOnline?: boolean;
  /** Custom loading text for accessibility */
  loadingText?: string | null;
  /** Button content */
  children: ReactNode;
  /** Click handler with enhanced event information */
  onClick?: MouseEventHandler<HTMLButtonElement>;
  /** Button type */
  type?: 'button' | 'submit' | 'reset';
  /** Additional CSS classes */
  className?: string;
  /** Accessible label override */
  ariaLabel?: string;
  /** Accessible description reference */
  ariaDescribedBy?: string;
  /** Tab index override */
  tabIndex?: number;
  /** Auto focus on mount */
  autoFocus?: boolean;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Generate CSS classes for button styling based on variant, size, state, theme, and educational role
 * with comprehensive accessibility and PWA optimization
 * 
 * @param variant Button style variant (primary, secondary, success, warning, error, ghost, link)
 * @param size Button size (xs, sm, md, lg, xl) with touch-optimized dimensions
 * @param state Button interaction state (default, hover, active, disabled, loading)
 * @param theme Current theme (light, dark, high-contrast) with educational design system
 * @param educationalRole User role for role-based styling and theming
 * @param isOffline Offline status for PWA state management
 * @returns Computed CSS class string with educational design system and accessibility compliance
 */
function getButtonClasses(
  variant: ButtonVariant,
  size: ButtonSize,
  state: 'default' | 'hover' | 'active' | 'disabled' | 'loading',
  theme: string,
  educationalRole: UserRole | null,
  isOffline: boolean
): string {
  // Apply base button classes with educational design system foundations
  const baseClasses = [
    'inline-flex',
    'items-center',
    'justify-center',
    'font-medium',
    'rounded-lg',
    'border',
    'transition-all',
    'duration-200',
    'focus:outline-none',
    'focus:ring-2',
    'focus:ring-offset-2',
    'select-none',
    'relative',
    'overflow-hidden'
  ];

  // Add variant-specific styling with role-based color theming
  const variantClasses: Record<ButtonVariant, string[]> = {
    primary: [
      'bg-primary-600',
      'border-primary-600',
      'text-white',
      'hover:bg-primary-700',
      'hover:border-primary-700',
      'focus:ring-primary-500',
      'active:bg-primary-800',
      'disabled:bg-primary-300',
      'disabled:border-primary-300',
      'disabled:cursor-not-allowed'
    ],
    secondary: [
      'bg-gray-100',
      'border-gray-300',
      'text-gray-700',
      'hover:bg-gray-200',
      'hover:border-gray-400',
      'focus:ring-gray-500',
      'active:bg-gray-300',
      'disabled:bg-gray-50',
      'disabled:text-gray-400',
      'disabled:cursor-not-allowed'
    ],
    success: [
      'bg-green-600',
      'border-green-600',
      'text-white',
      'hover:bg-green-700',
      'hover:border-green-700',
      'focus:ring-green-500',
      'active:bg-green-800',
      'disabled:bg-green-300',
      'disabled:border-green-300',
      'disabled:cursor-not-allowed'
    ],
    warning: [
      'bg-yellow-500',
      'border-yellow-500',
      'text-white',
      'hover:bg-yellow-600',
      'hover:border-yellow-600',
      'focus:ring-yellow-400',
      'active:bg-yellow-700',
      'disabled:bg-yellow-300',
      'disabled:border-yellow-300',
      'disabled:cursor-not-allowed'
    ],
    error: [
      'bg-red-600',
      'border-red-600',
      'text-white',
      'hover:bg-red-700',
      'hover:border-red-700',
      'focus:ring-red-500',
      'active:bg-red-800',
      'disabled:bg-red-300',
      'disabled:border-red-300',
      'disabled:cursor-not-allowed'
    ],
    ghost: [
      'bg-transparent',
      'border-transparent',
      'text-gray-600',
      'hover:bg-gray-100',
      'hover:text-gray-700',
      'focus:ring-gray-500',
      'active:bg-gray-200',
      'disabled:text-gray-400',
      'disabled:cursor-not-allowed'
    ],
    link: [
      'bg-transparent',
      'border-transparent',
      'text-primary-600',
      'hover:text-primary-700',
      'hover:underline',
      'focus:ring-primary-500',
      'active:text-primary-800',
      'disabled:text-primary-300',
      'disabled:cursor-not-allowed'
    ]
  };

  // Include size classes with touch-optimized dimensions for educational devices
  const sizeClasses: Record<ButtonSize, string[]> = {
    xs: ['h-8', 'px-3', 'text-sm', 'min-w-[2rem]'],
    sm: ['h-9', 'px-4', 'text-sm', 'min-w-[2.25rem]'],
    md: [`h-[${BUTTON_TOUCH_TARGET_SIZE}px]`, 'px-6', 'text-base', `min-w-[${BUTTON_TOUCH_TARGET_SIZE}px]`],
    lg: ['h-13', 'px-8', 'text-lg', 'min-w-[3.25rem]'],
    xl: ['h-15', 'px-10', 'text-xl', 'min-w-[3.75rem]']
  };

  // Apply state-specific styling for interactive feedback and accessibility
  const stateClasses: Record<typeof state, string[]> = {
    default: [],
    hover: [],
    active: [],
    disabled: ['opacity-50', 'cursor-not-allowed', 'pointer-events-none'],
    loading: ['cursor-wait', 'pointer-events-none']
  };

  // Add theme classes for light/dark/high-contrast educational environments
  const themeClasses: Record<string, string[]> = {
    light: [],
    dark: ['dark:bg-opacity-90', 'dark:border-opacity-90'],
    'high-contrast': ['high-contrast:border-2', 'high-contrast:font-bold']
  };

  // Include role-based styling for Principal/Teacher/Supply Officer/District Admin
  const roleClasses: Record<UserRole, string[]> = {
    [UserRole.PRINCIPAL]: ['shadow-md', 'ring-1', 'ring-black', 'ring-opacity-5'],
    [UserRole.TEACHER]: ['shadow-sm'],
    [UserRole.SUPPLY_OFFICER]: ['shadow-sm', 'border-dashed'],
    [UserRole.DISTRICT_ADMIN]: ['shadow-lg', 'ring-2', 'ring-black', 'ring-opacity-10']
  };

  // Add offline status indicators for PWA state awareness
  const offlineClasses = isOffline ? ['opacity-75', 'saturate-50'] : [];

  // Apply accessibility classes for WCAG 2.1 AA compliance
  const accessibilityClasses = [
    'focus-visible:ring-2',
    'focus-visible:ring-offset-2',
    'motion-safe:transition-all',
    'motion-safe:duration-200',
    'motion-reduce:transition-none'
  ];

  // Return comprehensive class string with educational context
  return clsx(
    baseClasses,
    variantClasses[variant],
    sizeClasses[size],
    stateClasses[state],
    themeClasses[theme] || [],
    educationalRole ? roleClasses[educationalRole] : [],
    offlineClasses,
    accessibilityClasses
  );
}

/**
 * Generate comprehensive ARIA attributes for button accessibility with educational context awareness
 * and screen reader optimization
 * 
 * @param props Button props including accessibility properties and educational context
 * @param isLoading Loading state for aria-busy and screen reader announcements
 * @param hasPermission Permission status for accessibility state communication
 * @returns Complete ARIA attributes object for comprehensive accessibility compliance
 */
function getAriaAttributes(
  props: ButtonProps,
  isLoading: boolean,
  hasPermission: boolean
): Record<string, any> {
  const {
    ariaLabel,
    ariaDescribedBy,
    educationalContext,
    disabled,
    requiresOnline,
    children
  } = props;

  // Set aria-label with educational context and role-appropriate language
  const computedAriaLabel = ariaLabel || 
    (typeof children === 'string' ? children : 'Button') +
    (educationalContext ? ` for ${educationalContext.resource}` : '');

  // Configure aria-describedby for educational help text and guidance
  const computedAriaDescribedBy = [
    ariaDescribedBy,
    isLoading ? 'loading-announcement' : null,
    !hasPermission ? 'permission-denied-help' : null,
    requiresOnline ? 'online-required-help' : null
  ].filter(Boolean).join(' ') || undefined;

  return {
    // Apply aria-busy during loading states for screen reader feedback
    'aria-busy': isLoading,
    // Set aria-disabled for permission-based button states
    'aria-disabled': disabled || !hasPermission,
    // Set aria-label with educational context
    'aria-label': computedAriaLabel,
    // Configure aria-describedby for educational help text
    'aria-describedby': computedAriaDescribedBy,
    // Add role for enhanced screen reader support
    role: 'button',
    // Add aria-live region for dynamic state announcements
    'aria-live': isLoading ? 'polite' : undefined
  };
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Foundational Button component with comprehensive educational design system, 
 * accessibility compliance, and PWA optimization for offline-first educational workflows
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (props, ref) => {
    const {
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled = false,
      permission = null,
      permissionAction = PermissionAction.READ,
      educationalContext = null,
      requiresOnline = false,
      loadingText = null,
      children,
      onClick,
      type = 'button',
      className,
      tabIndex,
      autoFocus = false,
      ...restProps
    } = props;

    // Access theme context for educational design system and role-based styling
    const { theme, educationalRole } = useTheme();

    // Access permissions for educational RBAC integration and access control
    const { checkPermission, isLoading: permissionsLoading } = usePermissions({
      cacheEnabled: true,
      cacheTTL: BUTTON_PERMISSION_CACHE_TTL,
      educationalContext: educationalContext || undefined
    });

    // Access offline status for PWA button state management and user feedback
    const { isOffline, requiresSync } = useOfflineStatus({
      monitorNetworkQuality: true,
      adaptToConnection: true
    });

    // Check if user has required permission for button interaction
    const hasPermission = useMemo(() => {
      if (!permission) return true;
      
      return checkPermission(permission, {
        action: permissionAction,
        resource: educationalContext?.resource || 'general',
        resourceId: educationalContext?.resourceId || undefined
      });
    }, [permission, permissionAction, educationalContext, checkPermission]);

    // Determine if button should be disabled based on various conditions
    const isDisabled = useMemo(() => {
      return disabled || 
             !hasPermission || 
             (requiresOnline && isOffline) || 
             permissionsLoading;
    }, [disabled, hasPermission, requiresOnline, isOffline, permissionsLoading]);

    // Determine current button state for styling
    const buttonState = useMemo(() => {
      if (isLoading) return 'loading';
      if (isDisabled) return 'disabled';
      return 'default';
    }, [isLoading, isDisabled]);

    // Generate CSS classes with educational context and accessibility
    const buttonClasses = useMemo(() => {
      return clsx(
        getButtonClasses(
          variant,
          size,
          buttonState,
          theme,
          educationalRole,
          isOffline
        ),
        className
      );
    }, [variant, size, buttonState, theme, educationalRole, isOffline, className]);

    // Generate ARIA attributes for accessibility compliance
    const ariaAttributes = useMemo(() => {
      return getAriaAttributes(props, isLoading, hasPermission);
    }, [props, isLoading, hasPermission]);

    // Enhanced click handler with educational context and offline awareness
    const handleClick = useCallback<MouseEventHandler<HTMLButtonElement>>((event) => {
      // Prevent action if disabled or loading
      if (isDisabled || isLoading) {
        event.preventDefault();
        return;
      }

      // Check online requirement
      if (requiresOnline && isOffline) {
        event.preventDefault();
        // Could emit an event or show toast notification here
        return;
      }

      // Audit trail logging for educational compliance
      if (educationalContext?.auditTrail) {
        console.info('[Button] Educational action logged:', {
          resource: educationalContext.resource,
          operation: educationalContext.operation,
          user: educationalRole,
          timestamp: new Date().toISOString(),
          compliance: educationalContext.complianceRequired
        });
      }

      // Call the provided onClick handler
      onClick?.(event);
    }, [isDisabled, isLoading, requiresOnline, isOffline, educationalContext, educationalRole, onClick]);

    // Determine loading spinner properties
    const loadingSpinnerProps = useMemo(() => ({
      size: size === 'xs' ? 'xs' : size === 'sm' ? 'sm' : 'md',
      color: variant === 'primary' || variant === 'success' || variant === 'error' || variant === 'warning' 
        ? 'white' : 'current',
      variant: 'spinning' as const,
      educationalContext: educationalContext || undefined,
      userRole: educationalRole,
      syncAware: true
    }), [size, variant, educationalContext, educationalRole]);

    return (
      <button
        ref={ref}
        type={type}
        className={buttonClasses}
        disabled={isDisabled}
        tabIndex={tabIndex}
        autoFocus={autoFocus}
        onClick={handleClick}
        {...ariaAttributes}
        {...restProps}
      >
        {/* Loading state with spinner */}
        {isLoading && (
          <span className="mr-2 -ml-1">
            <LoadingSpinner {...loadingSpinnerProps} />
          </span>
        )}
        
        {/* Button content with loading text override */}
        <span className={clsx(isLoading && 'opacity-70')}>
          {isLoading && loadingText ? loadingText : children}
        </span>

        {/* Screen reader announcements for state changes */}
        {isLoading && (
          <span
            id="loading-announcement"
            className="sr-only"
            aria-live="polite"
          >
            {loadingText || 'Loading, please wait'}
          </span>
        )}

        {/* Offline status indicator */}
        {requiresOnline && isOffline && (
          <span
            className="absolute -top-1 -right-1 h-3 w-3 bg-orange-500 rounded-full"
            title="Online connection required"
            aria-hidden="true"
          />
        )}

        {/* Sync status indicator */}
        {requiresSync && (
          <span
            className="absolute -top-1 -right-1 h-3 w-3 bg-blue-500 rounded-full animate-pulse"
            title="Pending synchronization"
            aria-hidden="true"
          />
        )}

        {/* Hidden accessibility helpers */}
        <span id="permission-denied-help" className="sr-only">
          {!hasPermission ? 'You do not have permission to perform this action' : ''}
        </span>
        
        <span id="online-required-help" className="sr-only">
          {requiresOnline && isOffline ? 'This action requires an internet connection' : ''}
        </span>
      </button>
    );
  }
);

// Set display name for debugging
Button.displayName = 'Button';

// =============================================================================
// EXPORTS
// =============================================================================

// Export types for external consumption
export type { ButtonVariant, ButtonSize, ButtonProps, EducationalContext };

// Default export for convenience
export default Button;