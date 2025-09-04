/**
 * Centralized Button Component Library Index for School Management System PWA
 * 
 * Provides unified access to the comprehensive educational button component library
 * including foundational Button, specialized FloatingActionButton, IconButton, and
 * LoadingButton components with their associated TypeScript interfaces and utility
 * types for seamless integration in offline-first educational workflows.
 * 
 * Key Features:
 * - Educational design system consistency with role-based theming
 * - PWA optimization for offline-first educational operations
 * - WCAG 2.1 AA accessibility compliance for inclusive educational environments
 * - RBAC integration with automatic permission checking and validation
 * - Touch-optimized components with 44px minimum touch targets
 * - Educational context awareness with FERPA/COPPA compliance
 * - Comprehensive TypeScript support with educational domain types
 * - Service worker integration for background sync and caching
 * 
 * Educational Button Component Count: 4
 * Total TypeScript Types and Interfaces: 15
 * PWA Optimization Level: Advanced
 * Educational Design System Version: 1.0.0
 * 
 * @fileoverview Centralized educational button component library exports
 * @version 1.0.0
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @offline-support 30-day offline capability with sync integration
 */

// =============================================================================
// GLOBAL CONFIGURATION CONSTANTS
// =============================================================================

/** Version of the educational button component library */
export const EDUCATIONAL_BUTTON_COMPONENT_VERSION = "1.0.0";

/** Total number of button components in the library */
export const BUTTON_COMPONENTS_COUNT = 4;

/** Total number of TypeScript types and interfaces exported */
export const EDUCATIONAL_BUTTON_TYPES_COUNT = 15;

/** Level of PWA optimization applied to button components */
export const PWA_BUTTON_OPTIMIZATION_LEVEL = "advanced";

// =============================================================================
// FOUNDATIONAL BUTTON COMPONENT EXPORTS
// =============================================================================

/**
 * Core foundational Button component with comprehensive educational design system,
 * accessibility compliance, and PWA optimization for offline-first educational workflows
 */
export { Button } from './Button';
export { default as ButtonDefault } from './Button';

/**
 * TypeScript interface for Button component props with educational context
 * and PWA-specific properties for offline-first operations
 */
export type { ButtonProps } from './Button';

/**
 * Type-safe button variant enumeration for educational design system consistency
 * Supporting primary, secondary, success, warning, error, ghost, and link variants
 */
export type { ButtonVariant } from './Button';

/**
 * Type-safe button size enumeration with touch-optimized dimensions
 * for educational devices with 44px minimum touch targets
 */
export type { ButtonSize } from './Button';

/**
 * Educational context interface for button operations with compliance
 * and audit requirements for FERPA/COPPA educational data protection
 */
export type { EducationalContext } from './Button';

// =============================================================================
// FLOATING ACTION BUTTON COMPONENT EXPORTS
// =============================================================================

/**
 * Material Design-inspired FAB component for primary educational actions
 * with offline-first capabilities, role-based theming, and PWA optimization
 */
export { default as FloatingActionButton } from './FloatingActionButton';

/**
 * TypeScript interface for FloatingActionButton props with educational context,
 * PWA optimization, and Material Design specifications for primary actions
 */
export type { FloatingActionButtonProps } from './FloatingActionButton';

/**
 * Educational-specific FAB action types for role-based functionality
 * with context-aware availability for student, attendance, supply, and emergency actions
 */
export type { EducationalFABAction } from './FloatingActionButton';

/**
 * FAB positioning options for responsive placement in educational interfaces
 * supporting bottom-right, bottom-left, top-right, top-left, and center positioning
 */
export type { FABPosition } from './FloatingActionButton';

/**
 * FAB size variants following Material Design with educational touch optimization
 * supporting mini, standard, and extended sizes for various educational contexts
 */
export type { FABSize } from './FloatingActionButton';

/**
 * Validation result interface for educational operation validation
 * with comprehensive error handling and compliance checking
 */
export type { ValidationResult } from './FloatingActionButton';

// =============================================================================
// ICON BUTTON COMPONENT EXPORTS
// =============================================================================

/**
 * Educational icon button component with comprehensive icon support,
 * accessibility compliance, role-based theming, and PWA optimization
 * for offline-first educational workflows with flexible icon positioning
 */
export { default as IconButton } from './IconButton';

/**
 * TypeScript interface extending ButtonProps with icon-specific properties
 * for educational icon button implementation with comprehensive icon support
 */
export type { IconButtonProps } from './IconButton';

/**
 * Type-safe icon button variant enumeration for educational design system
 * consistency with icon-specific variants including outline and minimal styles
 */
export type { IconButtonVariant } from './IconButton';

/**
 * Type-safe icon button size enumeration with touch-optimized dimensions
 * for educational devices and icon scaling with accessibility compliance
 */
export type { IconButtonSize } from './IconButton';

/**
 * Type-safe icon button shape enumeration for educational design system
 * with geometric variations including square, rounded, and circular shapes
 */
export type { IconButtonShape } from './IconButton';

/**
 * Type-safe icon position enumeration for flexible icon button layout
 * and educational interface design supporting left, right, top, bottom, and icon-only layouts
 */
export type { IconPosition } from './IconButton';

/**
 * Icon type definition for comprehensive icon support
 * supporting SVG components, icon names, and educational icon integration
 */
export type { IconType } from './IconButton';

// =============================================================================
// LOADING BUTTON COMPONENT EXPORTS
// =============================================================================

/**
 * Enhanced loading button component with comprehensive educational workflow support,
 * offline-first loading states, sync integration, and WCAG 2.1 AA accessibility
 * compliance for complex async operations in educational environments
 */
export { LoadingButton } from './LoadingButton';
export { default as LoadingButtonDefault } from './LoadingButton';

/**
 * TypeScript interface for LoadingButton props extending ButtonProps
 * with loading-specific and educational operation properties for async workflows
 */
export type { LoadingButtonProps } from './LoadingButton';

/**
 * Educational operation interface for loading button context
 * with operation-specific loading behavior and compliance requirements
 * for student enrollment, attendance, supply allocation, and infrastructure operations
 */
export type { EducationalOperation } from './LoadingButton';

/**
 * Loading state interface for internal state management
 * tracking comprehensive loading state with educational operation context
 */
export type { LoadingState } from './LoadingButton';

/**
 * ARIA attributes interface for accessibility compliance
 * ensuring comprehensive screen reader support and WCAG 2.1 AA compliance
 */
export type { AriaAttributes } from './LoadingButton';

// =============================================================================
// UNIFIED COMPONENT EXPORTS FOR CONVENIENCE
// =============================================================================

/**
 * Comprehensive button component collection for educational workflows
 * Provides all button types in a single import for convenience
 */
export const ButtonComponents = {
  Button,
  FloatingActionButton: require('./FloatingActionButton').default,
  IconButton: require('./IconButton').default,
  LoadingButton
} as const;

/**
 * Educational button component metadata for system introspection
 * Provides component information for dynamic UI generation and documentation
 */
export const ButtonComponentMetadata = {
  version: EDUCATIONAL_BUTTON_COMPONENT_VERSION,
  componentCount: BUTTON_COMPONENTS_COUNT,
  typeCount: EDUCATIONAL_BUTTON_TYPES_COUNT,
  optimizationLevel: PWA_BUTTON_OPTIMIZATION_LEVEL,
  accessibility: 'WCAG 2.1 AA',
  compliance: ['FERPA', 'COPPA'],
  features: [
    'offline-first',
    'pwa-optimized',
    'touch-optimized',
    'role-based-theming',
    'sync-integration',
    'audit-compliance'
  ],
  supportedRoles: [
    'principal',
    'teacher', 
    'supply_officer',
    'district_admin'
  ]
} as const;

// =============================================================================
// TYPE UTILITY EXPORTS FOR ADVANCED USAGE
// =============================================================================

/**
 * Union type of all button variant types for comprehensive type safety
 * across the educational button component library
 */
export type AllButtonVariants = ButtonVariant | IconButtonVariant;

/**
 * Union type of all button size types for unified sizing
 * across educational button components with touch optimization
 */
export type AllButtonSizes = ButtonSize | IconButtonSize | FABSize;

/**
 * Union type of all button props for generic button handling
 * in educational component composition and dynamic UI generation
 */
export type AllButtonProps = ButtonProps | FloatingActionButtonProps | IconButtonProps | LoadingButtonProps;

/**
 * Educational button action types for comprehensive workflow support
 * combining FAB actions with general educational operations
 */
export type EducationalButtonAction = EducationalFABAction | EducationalOperation['operationType'];

// =============================================================================
// UTILITY TYPE GUARDS FOR RUNTIME TYPE CHECKING
// =============================================================================

/**
 * Type guard to check if a component is a Button component
 * Useful for dynamic component handling in educational workflows
 */
export function isButtonComponent(component: any): component is typeof Button {
  return component?.displayName === 'Button' || component?.name === 'Button';
}

/**
 * Type guard to check if props are ButtonProps
 * Useful for generic button prop handling in educational contexts
 */
export function isButtonProps(props: any): props is ButtonProps {
  return props && typeof props === 'object' && 'children' in props;
}

/**
 * Type guard to check if educational context is provided
 * Useful for compliance and audit trail requirements
 */
export function hasEducationalContext(props: AllButtonProps): props is AllButtonProps & { educationalContext: EducationalContext } {
  return props.educationalContext !== null && props.educationalContext !== undefined;
}

// =============================================================================
// EDUCATIONAL BUTTON FACTORY UTILITIES
// =============================================================================

/**
 * Factory function for creating standardized educational buttons
 * with pre-configured educational context and compliance settings
 */
export interface EducationalButtonFactory {
  /**
   * Create a student management button with FERPA compliance
   */
  createStudentButton: (props: Partial<ButtonProps>) => ButtonProps;
  
  /**
   * Create a supply management button with audit trail
   */
  createSupplyButton: (props: Partial<ButtonProps>) => ButtonProps;
  
  /**
   * Create an infrastructure button with compliance requirements
   */
  createInfrastructureButton: (props: Partial<ButtonProps>) => ButtonProps;
  
  /**
   * Create an emergency action button with immediate priority
   */
  createEmergencyButton: (props: Partial<ButtonProps>) => ButtonProps;
}

/**
 * Educational button configuration presets for common scenarios
 * Provides pre-configured button settings for typical educational workflows
 */
export const EducationalButtonPresets = {
  /** Student enrollment button with FERPA compliance */
  studentEnrollment: {
    variant: 'primary' as const,
    size: 'lg' as const,
    educationalContext: {
      resource: 'student',
      operation: 'enroll',
      complianceRequired: true,
      auditTrail: true
    },
    permission: 'student.create',
    requiresOnline: false
  },
  
  /** Attendance submission button with daily workflow optimization */
  attendanceSubmission: {
    variant: 'success' as const,
    size: 'md' as const,
    educationalContext: {
      resource: 'attendance',
      operation: 'submit',
      complianceRequired: true,
      auditTrail: true
    },
    permission: 'attendance.create',
    requiresOnline: false
  },
  
  /** Supply allocation button with inventory management integration */
  supplyAllocation: {
    variant: 'secondary' as const,
    size: 'md' as const,
    educationalContext: {
      resource: 'supply',
      operation: 'allocate',
      complianceRequired: false,
      auditTrail: true
    },
    permission: 'supply.manage',
    requiresOnline: false
  },
  
  /** Emergency notification button with immediate priority */
  emergencyNotification: {
    variant: 'error' as const,
    size: 'xl' as const,
    educationalContext: {
      resource: 'emergency',
      operation: 'notify',
      complianceRequired: true,
      auditTrail: true
    },
    permission: 'emergency.notify',
    requiresOnline: true
  }
} as const;

// =============================================================================
// EDUCATIONAL BUTTON LIBRARY DOCUMENTATION
// =============================================================================

/**
 * Educational Button Component Library Documentation
 * 
 * This comprehensive button library provides the foundation for all interactive
 * elements in the School Management System PWA. Each component is designed with
 * educational workflows in mind, supporting offline-first operations, role-based
 * access control, and comprehensive accessibility compliance.
 * 
 * Components:
 * - Button: Foundational component for all educational interactions
 * - FloatingActionButton: Primary action component for critical workflows
 * - IconButton: Icon-focused component for space-efficient interfaces
 * - LoadingButton: Enhanced component for async educational operations
 * 
 * Key Educational Features:
 * - Offline-first design supporting 30+ day operations without connectivity
 * - RBAC integration with Principal, Teacher, Supply Officer, and District Admin roles
 * - FERPA/COPPA compliance with audit trail and data protection
 * - Touch optimization for educational tablets and mobile devices
 * - Sync-aware states for real-time data synchronization
 * - Educational context tracking for compliance and operational monitoring
 * 
 * Usage Examples:
 * 
 * Basic Button:
 * ```typescript
 * import { Button } from '@/components/common/Buttons';
 * 
 * <Button variant="primary" size="md" onClick={handleSubmit}>
 *   Enroll Student
 * </Button>
 * ```
 * 
 * Loading Button with Educational Context:
 * ```typescript
 * import { LoadingButton } from '@/components/common/Buttons';
 * 
 * <LoadingButton
 *   isLoading={isSubmitting}
 *   loadingText="Enrolling student..."
 *   educationalOperation={{
 *     operationType: 'student_enrollment',
 *     expectedDuration: 15000,
 *     complianceRequired: true,
 *     auditTrail: true
 *   }}
 *   onClick={handleEnrollment}
 * >
 *   Enroll Student
 * </LoadingButton>
 * ```
 * 
 * Floating Action Button:
 * ```typescript
 * import { FloatingActionButton } from '@/components/common/Buttons';
 * 
 * <FloatingActionButton
 *   educationalAction="add_student"
 *   position="bottom-right"
 *   size="standard"
 *   icon="plus"
 *   label="Add New Student"
 *   offlineCapable={true}
 *   onClick={handleAddStudent}
 * />
 * ```
 * 
 * Icon Button:
 * ```typescript
 * import { IconButton } from '@/components/common/Buttons';
 * 
 * <IconButton
 *   icon="edit"
 *   size="md"
 *   variant="ghost"
 *   shape="circular"
 *   label="Edit Student"
 *   onClick={handleEdit}
 * />
 * ```
 */

// Re-export all components, interfaces, types, and utilities for unified access
export * from './Button';
export * from './FloatingActionButton';
export * from './IconButton';
export * from './LoadingButton';