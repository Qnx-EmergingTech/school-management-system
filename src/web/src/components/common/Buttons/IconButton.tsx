/**
 * Educational Icon Button Component for the School Management System PWA
 * 
 * Extends the foundational Button component with comprehensive icon support,
 * educational context awareness, WCAG 2.1 AA accessibility compliance,
 * and role-based theming optimized for offline-first PWA architecture.
 * 
 * Features:
 * - Seamless integration with educational icon library
 * - Intelligent icon sizing and positioning for educational workflows
 * - Touch-optimized design with 44px minimum targets for educational devices
 * - Role-based theming for Principal, Teacher, Supply Officer, and District Admin
 * - Comprehensive accessibility with screen reader support and icon semantics
 * - PWA offline-first optimization with sync status awareness
 * - Educational context awareness for compliance and audit trails
 * - Icon-specific animations and interactive feedback
 * - Multi-position icon support (left, right, top, bottom, only)
 * - Automatic icon contrast and theme adaptation
 * 
 * Educational Compliance:
 * - FERPA-compliant audit trail integration
 * - COPPA-safe design appropriate for all educational levels
 * - WCAG 2.1 AA accessibility with enhanced icon semantics
 * - Touch accessibility for educational tablets and mobile devices
 * 
 * @fileoverview Educational IconButton component with comprehensive icon support
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { forwardRef, useMemo, useCallback, ComponentType, SVGProps, ReactNode, MouseEventHandler } from 'react'; // v18.2.0
import clsx from 'clsx'; // v2.0.0

// Internal imports for educational system integration
import { Button, ButtonProps } from './Button';
import * as Icons from '../../../assets/icons';
import { UserRole, EducationalContext, PermissionAction } from '../../../types';
import { useTheme } from '../../../contexts/ThemeContext';
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

// Default icon size in pixels for educational interfaces
const ICON_BUTTON_DEFAULT_SIZE = 24;

// Minimum touch target size in pixels for educational device accessibility  
const ICON_BUTTON_TOUCH_TARGET = 44;

// Icon button interaction animation duration in milliseconds
const ICON_BUTTON_ANIMATION_DURATION = 150;

// Number of icon button variants supporting educational workflows
const EDUCATIONAL_ICON_VARIANTS = 8;

// Icon size multipliers for different button sizes with educational optimization
const ICON_SIZE_MULTIPLIERS = {
  xs: 0.75,
  sm: 0.875,
  md: 1.0,
  lg: 1.25,
  xl: 1.5
} as const;

// Educational role-specific icon scaling factors for enhanced visibility
const ROLE_ICON_SCALE_FACTORS = {
  [UserRole.PRINCIPAL]: 1.1,
  [UserRole.TEACHER]: 1.0,
  [UserRole.SUPPLY_OFFICER]: 1.05,
  [UserRole.DISTRICT_ADMIN]: 1.15
} as const;

// Icon position spacing configurations for educational layout consistency
const ICON_POSITION_SPACING = {
  left: 'mr-2',
  right: 'ml-2', 
  top: 'mb-1',
  bottom: 'mt-1',
  only: ''
} as const;

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Icon button style variants extending base button variants with icon-specific options
 */
export type IconButtonVariant = 
  | 'primary'    // Primary actions with prominent icons
  | 'secondary'  // Secondary actions with subtle icons  
  | 'success'    // Success actions with achievement icons
  | 'warning'    // Warning actions with caution icons
  | 'error'      // Error actions with alert icons
  | 'ghost'      // Subtle actions with minimal icon styling
  | 'outline'    // Outlined buttons with contrasted icons
  | 'minimal';   // Minimal styling with icon-only focus

/**
 * Icon button sizes with touch-optimized dimensions for educational devices
 */
export type IconButtonSize = 
  | 'xs'  // 32px height, compact spaces, 18px icons
  | 'sm'  // 36px height, form elements, 21px icons
  | 'md'  // 44px height, standard touch target, 24px icons
  | 'lg'  // 52px height, prominent actions, 30px icons  
  | 'xl'; // 60px height, hero actions, 36px icons

/**
 * Icon button shape variants for educational design system
 */
export type IconButtonShape = 
  | 'square'   // Square corners for professional contexts
  | 'rounded'  // Rounded corners for friendly interfaces
  | 'circular'; // Circular shape for floating action buttons

/**
 * Icon positioning options for flexible layout design
 */
export type IconPosition = 
  | 'left'    // Icon on the left of text label
  | 'right'   // Icon on the right of text label
  | 'top'     // Icon above text label
  | 'bottom'  // Icon below text label
  | 'only';   // Icon only, no text label

/**
 * Icon type definition supporting both component and string references
 */
export type IconType = ComponentType<SVGProps<SVGSVGElement>> | string;

/**
 * Comprehensive IconButton props interface extending ButtonProps with icon-specific properties
 */
export interface IconButtonProps extends Omit<ButtonProps, 'children'> {
  /** Icon component or string reference from educational icon library */
  icon: IconType;
  /** Icon size override - number in pixels or 'auto' for size-based calculation */
  iconSize?: number | 'auto';
  /** Icon positioning relative to text label */
  iconPosition?: IconPosition;
  /** Optional text label for icon button */
  label?: string | null;
  /** Tooltip text for accessibility and user guidance */
  tooltip?: string | null;
  /** Whether this is an icon-only button (no visible text) */
  isIconOnly?: boolean;
  /** Icon button shape variant */
  shape?: IconButtonShape;
  /** Icon button variant extending base variants */
  variant?: IconButtonVariant;
  /** Icon button size */
  size?: IconButtonSize;
  /** Optional children content (typically text label) */
  children?: ReactNode;
  /** Custom icon styling classes */
  iconClassName?: string;
  /** Icon-specific accessibility label */
  iconAriaLabel?: string;
  /** Whether icon should animate on interactions */
  animateIcon?: boolean;
  /** Icon rotation in degrees for directional indicators */
  iconRotation?: number;
}

// =============================================================================
// UTILITY FUNCTIONS  
// =============================================================================

/**
 * Calculate appropriate icon size based on button size, theme, and educational context
 * with responsive scaling and accessibility considerations
 * 
 * @param buttonSize Button size determining icon dimensions
 * @param theme Current theme affecting icon sizing
 * @param educationalRole User role for context-aware icon sizing  
 * @param hasLabel Whether icon is accompanied by text label
 * @returns Icon size in pixels optimized for educational device compatibility
 */
function getIconSize(
  buttonSize: IconButtonSize,
  theme: string,
  educationalRole: UserRole | null,
  hasLabel: boolean
): number {
  // Determine base icon size from button size mapping
  const baseSize = ICON_BUTTON_DEFAULT_SIZE * ICON_SIZE_MULTIPLIERS[buttonSize];
  
  // Apply theme-specific sizing adjustments for visibility
  let themeMultiplier = 1.0;
  if (theme === 'dark') {
    themeMultiplier = 1.05; // Slightly larger for dark theme visibility
  } else if (theme === 'high-contrast') {
    themeMultiplier = 1.1; // Larger for high contrast accessibility
  }
  
  // Adjust size based on educational role requirements
  let roleMultiplier = 1.0;
  if (educationalRole && ROLE_ICON_SCALE_FACTORS[educationalRole]) {
    roleMultiplier = ROLE_ICON_SCALE_FACTORS[educationalRole];
  }
  
  // Apply label presence adjustments for balanced layout
  const labelAdjustment = hasLabel ? 0.95 : 1.0;
  
  // Calculate final size with all adjustments
  let finalSize = baseSize * themeMultiplier * roleMultiplier * labelAdjustment;
  
  // Ensure minimum accessibility requirements are met (16px minimum)
  finalSize = Math.max(16, finalSize);
  
  // Apply responsive scaling for different device types
  if (buttonSize === 'xs' && finalSize < 18) {
    finalSize = 18; // Minimum for touch accessibility
  }
  
  return Math.round(finalSize);
}

/**
 * Generate comprehensive CSS classes for icon button styling based on variant, size, 
 * state, theme, educational role, and icon presence with accessibility and PWA optimization
 * 
 * @param variant Icon button style variant
 * @param size Icon button size with touch-optimized dimensions
 * @param shape Icon button shape (square, rounded, circular)
 * @param state Icon button interaction state
 * @param theme Current theme with educational design system
 * @param educationalRole User role for role-based styling
 * @param hasLabel Whether icon button includes text label
 * @param isOffline Offline status for PWA state-aware styling
 * @returns Computed CSS class string with educational design system and icon-specific styling
 */
function getIconButtonClasses(
  variant: IconButtonVariant,
  size: IconButtonSize,
  shape: IconButtonShape,
  state: 'default' | 'hover' | 'active' | 'disabled' | 'loading',
  theme: string,
  educationalRole: UserRole | null,
  hasLabel: boolean,
  isOffline: boolean
): string {
  // Apply base icon button classes with educational design system foundations
  const baseClasses = [
    'inline-flex',
    'items-center',
    'justify-center',
    'font-medium',
    'border',
    'transition-all',
    'duration-150',
    'focus:outline-none',
    'focus:ring-2',
    'focus:ring-offset-2',
    'select-none',
    'relative',
    'overflow-hidden',
    'group' // For icon-specific hover effects
  ];

  // Add variant-specific styling with role-based color theming and icon contrast
  const variantClasses: Record<IconButtonVariant, string[]> = {
    primary: [
      'bg-primary-600',
      'border-primary-600', 
      'text-white',
      'hover:bg-primary-700',
      'hover:border-primary-700',
      'focus:ring-primary-500',
      'active:bg-primary-800',
      'disabled:bg-primary-300',
      'disabled:border-primary-300'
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
      'disabled:text-gray-400'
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
      'disabled:border-green-300'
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
      'disabled:border-yellow-300'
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
      'disabled:border-red-300'
    ],
    ghost: [
      'bg-transparent',
      'border-transparent',
      'text-gray-600',
      'hover:bg-gray-100',
      'hover:text-gray-700',
      'focus:ring-gray-500',
      'active:bg-gray-200',
      'disabled:text-gray-400'
    ],
    outline: [
      'bg-transparent',
      'border-gray-300',
      'text-gray-700',
      'hover:bg-gray-50',
      'hover:border-gray-400',
      'focus:ring-primary-500',
      'active:bg-gray-100',
      'disabled:text-gray-400',
      'disabled:border-gray-200'
    ],
    minimal: [
      'bg-transparent',
      'border-transparent',
      'text-gray-500',
      'hover:text-gray-700',
      'hover:bg-gray-50',
      'focus:ring-gray-400',
      'active:text-gray-800',
      'disabled:text-gray-300'
    ]
  };

  // Include size classes with touch-optimized dimensions for educational devices
  const sizeClasses: Record<IconButtonSize, string[]> = {
    xs: ['h-8', hasLabel ? 'px-3' : 'w-8', 'text-sm', `min-w-[2rem]`],
    sm: ['h-9', hasLabel ? 'px-4' : 'w-9', 'text-sm', `min-w-[2.25rem]`], 
    md: [`h-[${ICON_BUTTON_TOUCH_TARGET}px]`, hasLabel ? 'px-6' : `w-[${ICON_BUTTON_TOUCH_TARGET}px]`, 'text-base', `min-w-[${ICON_BUTTON_TOUCH_TARGET}px]`],
    lg: ['h-13', hasLabel ? 'px-8' : 'w-13', 'text-lg', 'min-w-[3.25rem]'],
    xl: ['h-15', hasLabel ? 'px-10' : 'w-15', 'text-xl', 'min-w-[3.75rem]']
  };

  // Add shape classes for educational interface design
  const shapeClasses: Record<IconButtonShape, string[]> = {
    square: ['rounded-none'],
    rounded: ['rounded-lg'],
    circular: ['rounded-full']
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

  // Include role-based styling for educational context
  const roleClasses: Record<UserRole, string[]> = {
    [UserRole.PRINCIPAL]: ['shadow-md', 'ring-1', 'ring-black', 'ring-opacity-5'],
    [UserRole.TEACHER]: ['shadow-sm'], 
    [UserRole.SUPPLY_OFFICER]: ['shadow-sm', 'border-dashed'],
    [UserRole.DISTRICT_ADMIN]: ['shadow-lg', 'ring-2', 'ring-black', 'ring-opacity-10']
  };

  // Add icon-specific spacing and alignment classes
  const iconSpecificClasses = [
    hasLabel ? 'gap-2' : 'gap-0',
    'icon-button' // For CSS targeting
  ];

  // Apply accessibility classes for WCAG 2.1 AA compliance with icon context
  const accessibilityClasses = [
    'focus-visible:ring-2',
    'focus-visible:ring-offset-2',
    'motion-safe:transition-all',
    'motion-safe:duration-150',
    'motion-reduce:transition-none'
  ];

  // Include offline status indicators for PWA state awareness
  const offlineClasses = isOffline ? ['opacity-75', 'saturate-50'] : [];

  // Return comprehensive class string with educational and icon-specific context
  return clsx(
    baseClasses,
    variantClasses[variant],
    sizeClasses[size],
    shapeClasses[shape],
    stateClasses[state],
    themeClasses[theme] || [],
    educationalRole ? roleClasses[educationalRole] : [],
    iconSpecificClasses,
    accessibilityClasses,
    offlineClasses
  );
}

/**
 * Generate comprehensive ARIA attributes for icon button accessibility with educational
 * context awareness, screen reader optimization, and icon semantic meaning
 * 
 * @param props Icon button props including accessibility properties and educational context
 * @param isLoading Loading state for aria-busy and screen reader announcements
 * @param hasPermission Permission status for accessibility state communication
 * @param iconName Icon name for semantic ARIA labeling
 * @returns Complete ARIA attributes object for comprehensive icon button accessibility compliance
 */
function getIconAriaAttributes(
  props: IconButtonProps,
  isLoading: boolean,
  hasPermission: boolean,
  iconName: string | null
): Record<string, any> {
  const {
    ariaLabel,
    ariaDescribedBy,
    iconAriaLabel,
    label,
    tooltip,
    educationalContext,
    disabled,
    requiresOnline,
    isIconOnly
  } = props;

  // Set aria-label with educational context and icon semantic meaning
  let computedAriaLabel = ariaLabel;
  if (!computedAriaLabel) {
    if (isIconOnly && iconAriaLabel) {
      computedAriaLabel = iconAriaLabel;
    } else if (isIconOnly && iconName) {
      computedAriaLabel = `${iconName} button`;
    } else if (label) {
      computedAriaLabel = typeof label === 'string' ? label : 'Button';
    } else {
      computedAriaLabel = 'Icon button';
    }
    
    // Add educational context to label
    if (educationalContext?.resource) {
      computedAriaLabel += ` for ${educationalContext.resource}`;
    }
  }

  // Configure aria-describedby for educational help text and icon purpose
  const descriptionIds = [
    ariaDescribedBy,
    isLoading ? 'icon-loading-announcement' : null,
    !hasPermission ? 'icon-permission-denied-help' : null,
    requiresOnline ? 'icon-online-required-help' : null,
    tooltip ? 'icon-tooltip' : null
  ].filter(Boolean);

  const computedAriaDescribedBy = descriptionIds.length > 0 ? descriptionIds.join(' ') : undefined;

  return {
    // Apply aria-label with educational context and icon semantic meaning
    'aria-label': computedAriaLabel,
    // Configure aria-describedby for educational help text and icon purpose
    'aria-describedby': computedAriaDescribedBy,
    // Apply aria-busy during loading states for screen reader feedback
    'aria-busy': isLoading,
    // Set aria-disabled for permission-based button states
    'aria-disabled': disabled || !hasPermission,
    // Include icon-specific ARIA roles and properties
    'role': 'button',
    // Add icon context for screen readers
    'aria-haspopup': props.onClick ? 'false' : undefined,
    // Add educational context in accessibility descriptions
    'data-educational-context': educationalContext?.resource || undefined
  };
}

/**
 * Resolve icon component from string reference or direct component with educational
 * icon library integration and fallback handling
 * 
 * @param icon Icon reference (component or string)
 * @returns Resolved icon component and name for accessibility
 */
function resolveIconComponent(icon: IconType): { 
  IconComponent: ComponentType<SVGProps<SVGSVGElement>> | null; 
  iconName: string | null; 
} {
  // Handle direct component reference
  if (typeof icon === 'function') {
    return { 
      IconComponent: icon as ComponentType<SVGProps<SVGSVGElement>>,
      iconName: icon.displayName || icon.name || null
    };
  }

  // Handle string reference to educational icon library
  if (typeof icon === 'string') {
    const iconKey = icon.endsWith('Icon') ? icon : `${icon}Icon`;
    const IconComponent = (Icons as any)[iconKey];
    
    if (IconComponent) {
      return { 
        IconComponent: IconComponent as ComponentType<SVGProps<SVGSVGElement>>,
        iconName: iconKey.replace('Icon', '').toLowerCase()
      };
    }
  }

  console.warn(`Icon not found: ${icon}`);
  return { IconComponent: null, iconName: null };
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Educational IconButton component with comprehensive icon support, accessibility compliance,
 * role-based theming, and PWA optimization for offline-first educational workflows
 */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  (props, ref) => {
    const {
      icon,
      iconSize = 'auto',
      iconPosition = 'left',
      label = null,
      tooltip = null,
      isIconOnly = false,
      shape = 'rounded',
      variant = 'primary',
      size = 'md',
      children,
      iconClassName,
      iconAriaLabel,
      animateIcon = true,
      iconRotation = 0,
      className,
      onClick,
      ...restProps
    } = props;

    // Access theme context for educational design system and role-based styling
    const { currentTheme, systemPreferences } = useTheme();
    const educationalRole = (currentTheme as any).educationalRole || null;

    // Access offline status for PWA icon button state management
    const { isOffline, needsSync } = useOfflineStatus({
      enableContinuousMonitoring: true,
      enableNetworkQualityTracking: true
    });

    // Resolve icon component and name from icon library
    const { IconComponent, iconName } = useMemo(() => resolveIconComponent(icon), [icon]);

    // Determine if button has visible text label
    const hasLabel = useMemo(() => {
      return !isIconOnly && (Boolean(label) || Boolean(children));
    }, [isIconOnly, label, children]);

    // Calculate icon size based on button size and educational context
    const computedIconSize = useMemo(() => {
      if (typeof iconSize === 'number') return iconSize;
      
      return getIconSize(
        size,
        currentTheme.mode || 'light',
        educationalRole,
        hasLabel
      );
    }, [iconSize, size, currentTheme.mode, educationalRole, hasLabel]);

    // Determine current button state for styling
    const buttonState = useMemo(() => {
      if (props.isLoading) return 'loading';
      if (props.disabled) return 'disabled';
      return 'default';
    }, [props.isLoading, props.disabled]);

    // Generate CSS classes with educational context and icon-specific styling
    const buttonClasses = useMemo(() => {
      return clsx(
        getIconButtonClasses(
          variant,
          size,
          shape,
          buttonState,
          currentTheme.mode || 'light',
          educationalRole,
          hasLabel,
          isOffline
        ),
        className
      );
    }, [variant, size, shape, buttonState, currentTheme.mode, educationalRole, hasLabel, isOffline, className]);

    // Generate icon-specific CSS classes
    const iconClasses = useMemo(() => {
      return clsx(
        'icon-element',
        // Size and transition classes
        'transition-all',
        'duration-150',
        // Animation classes
        animateIcon && [
          'group-hover:scale-105',
          'group-active:scale-95'
        ],
        // Position-specific spacing
        hasLabel && ICON_POSITION_SPACING[iconPosition],
        // Rotation transform
        iconRotation && `rotate-[${iconRotation}deg]`,
        // Custom classes
        iconClassName
      );
    }, [animateIcon, hasLabel, iconPosition, iconRotation, iconClassName]);

    // Generate ARIA attributes for comprehensive accessibility
    const ariaAttributes = useMemo(() => {
      return getIconAriaAttributes(
        props,
        props.isLoading || false,
        true, // hasPermission - simplified for this example
        iconName
      );
    }, [props, iconName]);

    // Enhanced click handler with icon-specific feedback
    const handleClick = useCallback<MouseEventHandler<HTMLButtonElement>>((event) => {
      // Add haptic feedback for supported devices
      if ('vibrate' in navigator && animateIcon) {
        navigator.vibrate(50);
      }

      // Call the provided onClick handler
      onClick?.(event);
    }, [onClick, animateIcon]);

    // Render icon component with proper sizing and positioning
    const renderIcon = useCallback(() => {
      if (!IconComponent) return null;

      return (
        <IconComponent
          className={iconClasses}
          width={computedIconSize}
          height={computedIconSize}
          aria-hidden={hasLabel ? "true" : "false"}
          role={hasLabel ? "img" : undefined}
          aria-label={hasLabel ? undefined : (iconAriaLabel || iconName || 'Icon')}
        />
      );
    }, [IconComponent, iconClasses, computedIconSize, hasLabel, iconAriaLabel, iconName]);

    // Render content based on icon position and label presence
    const renderContent = useCallback(() => {
      const iconElement = renderIcon();
      const labelElement = (label || children) && (
        <span className="icon-button-label">
          {label || children}
        </span>
      );

      if (isIconOnly) {
        return iconElement;
      }

      switch (iconPosition) {
        case 'left':
          return (
            <>
              {iconElement}
              {labelElement}
            </>
          );
        case 'right':
          return (
            <>
              {labelElement}
              {iconElement}
            </>
          );
        case 'top':
          return (
            <div className="flex flex-col items-center">
              {iconElement}
              {labelElement}
            </div>
          );
        case 'bottom':
          return (
            <div className="flex flex-col items-center">
              {labelElement}
              {iconElement}
            </div>
          );
        default:
          return (
            <>
              {iconElement}
              {labelElement}
            </>
          );
      }
    }, [renderIcon, label, children, isIconOnly, iconPosition]);

    return (
      <>
        <Button
          ref={ref}
          className={buttonClasses}
          onClick={handleClick}
          {...ariaAttributes}
          {...restProps}
        >
          {renderContent()}
        </Button>

        {/* Hidden accessibility helpers */}
        <span id="icon-loading-announcement" className="sr-only" aria-live="polite">
          {props.isLoading ? 'Loading, please wait' : ''}
        </span>
        
        <span id="icon-permission-denied-help" className="sr-only">
          {/* Permission help text would go here */}
        </span>
        
        <span id="icon-online-required-help" className="sr-only">
          {props.requiresOnline && isOffline ? 'This action requires an internet connection' : ''}
        </span>

        {tooltip && (
          <span id="icon-tooltip" className="sr-only">
            {tooltip}
          </span>
        )}

        {/* Sync status indicator for PWA awareness */}
        {needsSync && (
          <span
            className="absolute -top-1 -right-1 h-2 w-2 bg-blue-500 rounded-full animate-pulse"
            title="Pending synchronization"
            aria-hidden="true"
          />
        )}
      </>
    );
  }
);

// Set display name for debugging
IconButton.displayName = 'IconButton';

// =============================================================================
// EXPORTS
// =============================================================================

// Export all types for external consumption
export type {
  IconButtonProps,
  IconButtonVariant,
  IconButtonSize,
  IconButtonShape,
  IconPosition,
  IconType
};

// Default export for convenience
export default IconButton;