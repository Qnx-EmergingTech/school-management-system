/**
 * Barrel export file for the ErrorBoundary module providing centralized access to comprehensive 
 * React Error Boundary components, interfaces, and utilities for the School Management System PWA.
 * 
 * This index file serves as the single entry point for importing error handling components with 
 * educational context-aware error management, offline-first error recovery, FERPA-compliant error 
 * reporting, and accessibility-focused error fallback UI. Facilitates clean component imports while 
 * maintaining module encapsulation and supporting comprehensive error handling across the educational 
 * PWA architecture.
 * 
 * Features:
 * - Centralized exports for React Error Boundary components and TypeScript interfaces
 * - Educational context-aware error management with role-based error handling
 * - FERPA-compliant error reporting and privacy-aware error information display
 * - Offline-first error recovery with PWA-specific error scenarios and sync-aware handling
 * - Comprehensive accessibility support with WCAG 2.1 AA compliance and screen reader optimization
 * - Analytics integration for educational error tracking and performance monitoring
 * - TypeScript barrel export pattern with comprehensive type safety and developer experience
 * - Clean module boundaries enabling isolated testing and dependency management
 * 
 * @fileoverview ErrorBoundary module barrel exports for educational PWA error handling
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, WCAG 2.1 AA, COPPA
 */

// =============================================================================
// GLOBAL CONSTANTS AND MODULE CONFIGURATION
// =============================================================================

/**
 * Version identifier for ErrorBoundary module exports ensuring compatibility
 * tracking and dependency management across the educational PWA architecture
 */
export const ERROR_BOUNDARY_MODULE_VERSION = '1.0.0';

/**
 * Namespace for educational error boundary components providing consistent
 * component identification and debugging support across the PWA application
 */
export const EDUCATIONAL_ERROR_BOUNDARY_NAMESPACE = 'SchoolManagement.ErrorBoundary';

// =============================================================================
// COMPONENT IMPORTS AND RE-EXPORTS
// =============================================================================

/**
 * Import main React Error Boundary class component with educational context-aware
 * error handling, offline-first capabilities, and FERPA-compliant error management
 */
import ErrorBoundaryComponent, {
  ErrorBoundaryProps as ErrorBoundaryPropsInterface,
  ErrorBoundaryState as ErrorBoundaryStateInterface,
  EducationalErrorContext as EducationalErrorContextInterface
} from './ErrorBoundary';

/**
 * Import educational context-aware error fallback UI component with accessibility
 * compliance, role-based recovery actions, and FERPA-compliant error display
 */
import ErrorFallbackComponent, {
  ErrorFallbackProps as ErrorFallbackPropsInterface
} from './ErrorFallback';

// =============================================================================
// PRIMARY COMPONENT EXPORTS
// =============================================================================

/**
 * Main React Error Boundary class component providing comprehensive error catching 
 * and recovery with educational context, offline-first capabilities, and FERPA-compliant 
 * error management for the School Management System PWA.
 * 
 * The ErrorBoundary component serves as a critical reliability layer for the educational
 * PWA, intercepting JavaScript errors that occur in child components and providing
 * graceful error handling with educational context awareness. Features comprehensive
 * error classification, automatic retry logic, role-based error messaging, and 
 * seamless integration with PWA offline capabilities and educational workflows.
 * 
 * Key capabilities include:
 * - React Error Boundary lifecycle methods (getDerivedStateFromError, componentDidCatch)
 * - Educational context-aware error messaging with role-based recovery actions
 * - FERPA-compliant error reporting with privacy-aware error details and audit logging
 * - Offline-first error management with local error storage and sync-aware error handling
 * - PWA-specific error handling for service worker, cache, and background sync issues
 * - Comprehensive accessibility support with WCAG 2.1 AA compliance and screen reader optimization
 * - Analytics integration for educational error tracking and performance monitoring
 * - Automatic error classification with intelligent recovery strategies and retry logic
 * - Role-based error handling with appropriate messaging for educational stakeholders
 * - Emergency mode support for extended offline operations and critical error scenarios
 * 
 * @component ErrorBoundary
 * @see {@link ErrorBoundaryProps} for component configuration options
 * @see {@link ErrorBoundaryState} for component state management
 * @example
 * ```tsx
 * import { ErrorBoundary } from 'src/components/common/ErrorBoundary';
 * 
 * <ErrorBoundary
 *   educationalContext={{
 *     userRole: UserRole.TEACHER,
 *     schoolId: 'school-123',
 *     academicYear: '2024-2025',
 *     currentFeature: 'attendance',
 *     isOffline: false,
 *     syncStatus: 'synced',
 *     hasStudentData: true,
 *     isAccessible: true
 *   }}
 *   enableAnalytics={true}
 *   enableReporting={true}
 *   maxRetries={3}
 *   autoRetry={false}
 *   onError={(error, errorInfo, context) => {
 *     console.log('Error occurred:', error.message);
 *   }}
 * >
 *   <StudentDashboard />
 * </ErrorBoundary>
 * ```
 */
export const ErrorBoundary: React.ComponentClass<ErrorBoundaryProps, ErrorBoundaryState> = ErrorBoundaryComponent;

/**
 * Educational context-aware error fallback UI component with accessibility compliance,
 * role-based recovery actions, and FERPA-compliant error display for user-friendly 
 * error handling in educational environments.
 * 
 * The ErrorFallback component provides a comprehensive error display interface that
 * replaces the normal component tree when errors are caught by the ErrorBoundary.
 * Designed specifically for educational contexts with role-appropriate messaging,
 * recovery options, and compliance with educational data protection requirements.
 * 
 * Features comprehensive error visualization with:
 * - Role-based error messaging appropriate for Principal, Teacher, Supply Officer, District Admin
 * - FERPA-compliant error sanitization and reporting with privacy protection
 * - Offline-first error handling with network-aware recovery options and PWA integration
 * - WCAG 2.1 AA accessibility compliance with screen reader support and keyboard navigation
 * - Educational design system integration with trust-building UI and consistent styling
 * - Comprehensive analytics tracking for error patterns and recovery success monitoring
 * - Context-aware error classification and intelligent recovery strategies
 * - PWA offline capability with background sync integration and cache management
 * 
 * @component ErrorFallback
 * @see {@link ErrorFallbackProps} for component configuration options
 * @example
 * ```tsx
 * import { ErrorFallback } from 'src/components/common/ErrorBoundary';
 * 
 * <ErrorFallback
 *   error={new Error('Component failed to render')}
 *   errorInfo={{ componentStack: '...' }}
 *   resetErrorBoundary={() => window.location.reload()}
 *   educationalContext={{
 *     userRole: UserRole.TEACHER,
 *     schoolId: 'school-123',
 *     academicYear: '2024-2025',
 *     currentFeature: 'grading',
 *     isOffline: false,
 *     syncStatus: 'synced',
 *     hasStudentData: true,
 *     isAccessible: true
 *   }}
 *   showTechnicalDetails={false}
 *   enableReporting={true}
 *   supportEmail="support@schoolmanagement.edu"
 *   reportingEnabled={true}
 * />
 * ```
 */
export const ErrorFallback: React.FC<ErrorFallbackProps> = ErrorFallbackComponent;

// =============================================================================
// TYPESCRIPT INTERFACE EXPORTS
// =============================================================================

/**
 * TypeScript interface defining props for ErrorBoundary component with comprehensive 
 * configuration options for educational error handling, analytics integration, and 
 * PWA-specific features.
 * 
 * Provides complete configuration interface for the ErrorBoundary component including
 * educational context customization, error handling callbacks, recovery options,
 * analytics integration, and compliance settings for educational environments.
 * 
 * Configuration options support:
 * - Children component tree for error boundary protection
 * - Custom fallback component with educational context integration
 * - Error callback with educational context and compliance information
 * - Educational context for role-based error handling and privacy compliance
 * - Analytics integration for educational error tracking and performance monitoring
 * - Error reporting configuration with FERPA-compliant data collection
 * - Retry mechanism configuration with automatic and manual recovery options
 * - Styling customization with educational design system integration
 * - Isolation controls for preventing error propagation in component hierarchies
 * 
 * @interface ErrorBoundaryProps
 * @see {@link ErrorBoundary} for component implementation details
 */
export interface ErrorBoundaryProps {
  /**
   * React children components that will be protected by the error boundary.
   * When an error occurs in any child component, the error boundary will catch
   * it and display the fallback UI instead of the failed component tree.
   */
  children: React.ReactNode;
  
  /**
   * Optional custom fallback component to display when errors occur.
   * If not provided, the default ErrorFallback component will be used.
   * The fallback component receives error details and recovery functions.
   */
  fallback?: React.ComponentType<ErrorFallbackProps>;
  
  /**
   * Callback function invoked when an error is caught by the boundary.
   * Receives the error object, React error info, and educational context
   * for comprehensive error handling, logging, and analytics integration.
   * 
   * @param error - The JavaScript error that was thrown
   * @param errorInfo - React ErrorInfo with component stack trace
   * @param context - Educational context for role-based error handling
   */
  onError?: (error: Error, errorInfo: React.ErrorInfo, context: EducationalErrorContext) => void;
  
  /**
   * Educational context information for role-based error handling, compliance
   * requirements, and educational workflow integration. Provides user role,
   * school identification, academic context, and PWA status information.
   */
  educationalContext: EducationalErrorContext;
  
  /**
   * Enable analytics tracking for error events and recovery actions.
   * When enabled, error occurrences, user interactions, and recovery success
   * are tracked in the educational analytics system for performance monitoring.
   * @default true
   */
  enableAnalytics?: boolean;
  
  /**
   * Enable error reporting functionality for manual and automatic error submission.
   * When enabled, users can submit error reports with additional context and
   * errors are automatically reported based on severity and configuration.
   * @default true
   */
  enableReporting?: boolean;
  
  /**
   * Maximum number of automatic retry attempts before displaying error fallback.
   * Controls the automatic recovery behavior with exponential backoff between
   * retry attempts to prevent overwhelming the system during error conditions.
   * @default 3
   */
  maxRetries?: number;
  
  /**
   * Enable automatic retry for recoverable errors without user intervention.
   * When enabled, the error boundary will automatically attempt recovery
   * for transient errors like network issues or temporary service disruptions.
   * @default false
   */
  autoRetry?: boolean;
  
  /**
   * Additional CSS classes for styling the error boundary container.
   * Supports educational design system integration and custom styling
   * for consistent visual appearance across the PWA application.
   */
  className?: string;
  
  /**
   * Isolate error boundary to prevent error propagation to parent components.
   * When enabled, errors are contained within this boundary and do not bubble
   * up to parent error boundaries, providing granular error containment.
   * @default false
   */
  isolate?: boolean;
}

/**
 * TypeScript interface defining state structure for ErrorBoundary component tracking 
 * comprehensive error information, recovery attempts, and educational context for 
 * proper error management.
 * 
 * Maintains complete error state information including error details, recovery attempts,
 * reporting status, educational context, and timing information for comprehensive
 * error lifecycle management in educational PWA environments.
 * 
 * State management includes:
 * - Error occurrence tracking with unique identification and timestamps
 * - React error information with component stack traces for debugging
 * - Recovery attempt counting and timing for retry logic implementation
 * - Reporting status tracking for manual and automatic error submission
 * - Educational context preservation for role-based error handling
 * - Error classification for appropriate recovery strategy selection
 * - PWA offline status integration for sync-aware error management
 * 
 * @interface ErrorBoundaryState
 * @see {@link ErrorBoundary} for component implementation using this state
 */
export interface ErrorBoundaryState {
  /**
   * Boolean flag indicating whether an error has been caught by the boundary.
   * When true, triggers the display of error fallback UI instead of children.
   */
  hasError: boolean;
  
  /**
   * The JavaScript error object that was caught by the error boundary.
   * Contains error message, stack trace, and error-specific properties.
   * Null when no error has occurred or after successful recovery.
   */
  error: Error | null;
  
  /**
   * React ErrorInfo object containing component stack trace information.
   * Provides debugging context about which components were involved in the error.
   * Null when no error has occurred or after successful recovery.
   */
  errorInfo: React.ErrorInfo | null;
  
  /**
   * Unique identifier for the error occurrence used for tracking and correlation.
   * Generated automatically when errors occur for analytics and support purposes.
   * Null when no error has occurred or after successful recovery.
   */
  errorId: string | null;
  
  /**
   * Unix timestamp of when the error occurred for timing analysis and audit trails.
   * Used for error lifecycle tracking and performance monitoring in educational contexts.
   */
  timestamp: number;
  
  /**
   * Number of automatic retry attempts made for error recovery.
   * Incremented with each retry attempt and compared against maxRetries configuration.
   */
  retryCount: number;
  
  /**
   * Boolean flag indicating whether the error has been reported to support systems.
   * Prevents duplicate error reports and tracks reporting workflow completion.
   */
  isReported: boolean;
  
  /**
   * Boolean flag indicating whether error recovery is currently in progress.
   * Prevents concurrent recovery attempts and provides UI loading state indication.
   */
  isRecovering: boolean;
  
  /**
   * Unix timestamp of the last retry attempt for timing control and backoff calculation.
   * Used to implement exponential backoff between retry attempts.
   * Null when no retry attempts have been made.
   */
  lastRetryTime: number | null;
  
  /**
   * Educational context information captured at the time of error occurrence.
   * Preserves role-based information, school context, and PWA status for
   * appropriate error handling and recovery strategy selection.
   * Null when educational context is not available.
   */
  educationalContext: EducationalErrorContext | null;
}

/**
 * TypeScript interface defining props for ErrorFallback component with error context,
 * recovery functionality, and educational customization options.
 * 
 * Provides comprehensive configuration interface for the ErrorFallback component
 * including error information display, recovery action configuration, educational
 * context integration, compliance settings, and accessibility customization.
 * 
 * Configuration supports:
 * - Error information display with technical details for appropriate user roles
 * - Recovery action configuration with role-based action availability
 * - Educational context integration for compliance and workflow preservation
 * - Support contact configuration with multiple communication channels
 * - Analytics and reporting integration for error tracking and user feedback
 * - Accessibility customization for WCAG 2.1 AA compliance and inclusive design
 * - PWA offline awareness with network-dependent action availability
 * 
 * @interface ErrorFallbackProps
 * @see {@link ErrorFallback} for component implementation using these props
 */
export interface ErrorFallbackProps {
  /**
   * The JavaScript error object that triggered the error boundary.
   * Contains error message, stack trace, and technical error details
   * for debugging and user-appropriate error display.
   */
  error: Error;
  
  /**
   * React ErrorInfo object with component stack trace and debugging context.
   * Provides technical information about component hierarchy at error occurrence
   * for development debugging and technical support.
   */
  errorInfo: React.ErrorInfo;
  
  /**
   * Function to reset the error boundary and attempt to restore normal operation.
   * Clears error state and triggers re-rendering of the protected component tree
   * with educational context preservation and analytics tracking.
   */
  resetErrorBoundary: () => void;
  
  /**
   * Educational context information for role-based error handling and compliance.
   * Provides user role, school identification, academic context, and PWA status
   * for appropriate error messaging and recovery option presentation.
   */
  educationalContext: EducationalErrorContext;
  
  /**
   * Whether to display technical error details to users with appropriate permissions.
   * Technical details are only shown to District Admin and Principal roles
   * for security and user experience optimization.
   * @default false
   */
  showTechnicalDetails?: boolean;
  
  /**
   * Whether error reporting functionality is enabled and available to users.
   * Controls display of error reporting options and manual error submission
   * workflow with FERPA-compliant data collection and privacy protection.
   * @default true
   */
  enableReporting?: boolean;
  
  /**
   * Custom retry action handler for error recovery attempts with educational context.
   * If provided, overrides default retry behavior with custom recovery logic
   * specific to educational workflows and data operations.
   */
  onRetry?: () => void;
  
  /**
   * Additional CSS classes for styling the error fallback component.
   * Supports educational design system integration and custom styling
   * for consistent visual appearance across the PWA application.
   */
  className?: string;
  
  /**
   * Support email address for user contact and manual error reporting.
   * Displayed to users for direct support contact when automated error
   * resolution is not available or appropriate.
   * @default "support@schoolmanagement.edu"
   */
  supportEmail?: string;
  
  /**
   * Whether error reporting is enabled for the current educational context.
   * Controls availability of error reporting functionality based on
   * educational policy, user role, and compliance requirements.
   * @default true
   */
  reportingEnabled?: boolean;
}

/**
 * Educational context interface for error boundary with role-based information,
 * PWA status, and compliance considerations for FERPA-compliant error handling.
 * 
 * Provides comprehensive educational context information required for role-based
 * error handling, compliance enforcement, and educational workflow preservation
 * during error scenarios. Includes user identification, school context, academic
 * information, and PWA operational status for intelligent error management.
 * 
 * Context information includes:
 * - User role and permissions for role-based error messaging and recovery options
 * - School and academic year identification for data scoping and compliance
 * - Current feature and operation context for targeted error handling
 * - PWA operational status including offline mode and data synchronization
 * - Accessibility preferences for inclusive error handling and UI adaptation
 * - Student data presence indicators for FERPA compliance and privacy protection
 * - Emergency mode status for extended offline operations and critical scenarios
 * 
 * @interface EducationalErrorContext
 * @see {@link ErrorBoundary} for usage in error boundary component
 * @see {@link ErrorFallback} for usage in error fallback component
 */
export interface EducationalErrorContext {
  /**
   * Current user's role in the educational hierarchy for role-based error handling.
   * Determines appropriate error messaging, available recovery actions, and
   * technical detail visibility based on educational responsibilities.
   */
  userRole: import('../../../types/auth').UserRole;
  
  /**
   * Unique identifier of the school associated with the current user session.
   * Used for error scoping, compliance enforcement, and support channel routing
   * in multi-school educational district environments.
   */
  schoolId: string;
  
  /**
   * Current academic year for temporal context and data scoping in error handling.
   * Formatted as "YYYY-YYYY" (e.g., "2024-2025") for academic calendar alignment
   * and historical data management during error scenarios.
   */
  academicYear: string;
  
  /**
   * Current feature or page context where the error occurred for targeted handling.
   * Identifies the educational workflow or module affected by the error for
   * appropriate recovery strategies and user guidance.
   */
  currentFeature: string;
  
  /**
   * PWA offline status indicating whether the application is currently operating
   * without network connectivity. Affects available recovery actions and error
   * handling strategies for offline-first educational workflows.
   */
  isOffline: boolean;
  
  /**
   * Current data synchronization status for PWA offline-first operations.
   * Indicates sync state between local IndexedDB and cloud storage for
   * appropriate error handling and data consistency messaging.
   */
  syncStatus: import('../../../types/sync').SyncStatus;
  
  /**
   * Boolean flag indicating whether student data is present in current context.
   * Triggers FERPA compliance protocols for error handling and reporting
   * with appropriate privacy protection and data access controls.
   */
  hasStudentData: boolean;
  
  /**
   * Accessibility mode status for WCAG 2.1 AA compliance and inclusive design.
   * Enables appropriate error handling adaptations for users with disabilities
   * including screen reader optimization and keyboard navigation support.
   */
  isAccessible: boolean;
  
  /**
   * Optional current class identifier for class-specific error context.
   * Provides additional scoping for classroom-related errors and recovery
   * actions with appropriate permission and access control.
   */
  currentClassId?: string | null;
  
  /**
   * Optional current student identifier for student-specific error context.
   * Note: This is typically anonymized in error reports for FERPA compliance
   * and privacy protection in educational environments.
   */
  currentStudentId?: string | null;
  
  /**
   * Optional emergency mode status for extended offline operations.
   * Indicates critical operational mode when PWA has been offline for
   * extended periods (>72 hours) requiring special error handling procedures.
   */
  isEmergencyMode?: boolean;
  
  /**
   * Optional device type identification for device-specific error handling.
   * Supports responsive error handling and recovery options appropriate
   * for mobile, tablet, or desktop educational device environments.
   */
  deviceType?: string;
}

// =============================================================================
// DEFAULT EXPORT AND LEGACY COMPATIBILITY
// =============================================================================

/**
 * Default export providing the main ErrorBoundary component for legacy import patterns
 * and simplified import syntax. Maintains backward compatibility while encouraging
 * named import patterns for better tree-shaking and dependency clarity.
 * 
 * @default ErrorBoundary
 * @example
 * ```tsx
 * // Named import (recommended)
 * import { ErrorBoundary } from 'src/components/common/ErrorBoundary';
 * 
 * // Default import (legacy compatibility)
 * import ErrorBoundary from 'src/components/common/ErrorBoundary';
 * ```
 */
export default ErrorBoundaryComponent;

// =============================================================================
// MODULE METADATA AND VERSION EXPORTS
// =============================================================================

/**
 * Module metadata for ErrorBoundary package including version information,
 * feature capabilities, and compliance status for external consumption
 * and dependency management in educational PWA architecture.
 */
export const ErrorBoundaryModule = {
  /** Module version for compatibility tracking */
  version: ERROR_BOUNDARY_MODULE_VERSION,
  
  /** Module namespace for component identification */
  namespace: EDUCATIONAL_ERROR_BOUNDARY_NAMESPACE,
  
  /** Supported features and capabilities */
  features: [
    'react-error-boundary',
    'educational-context',
    'ferpa-compliance',
    'offline-first',
    'accessibility-wcag',
    'analytics-integration',
    'role-based-handling',
    'pwa-support'
  ] as const,
  
  /** Compliance frameworks supported */
  compliance: [
    'FERPA',
    'COPPA', 
    'WCAG-2.1-AA'
  ] as const,
  
  /** PWA compatibility status */
  pwaCompatible: true,
  
  /** Offline operation support */
  offlineSupport: true,
  
  /** Last module update timestamp */
  lastUpdated: new Date().toISOString()
} as const;

// =============================================================================
// TYPE UTILITY EXPORTS
// =============================================================================

/**
 * Type utility for ErrorBoundary component props validation and type checking
 * in educational TypeScript applications with strict type safety requirements.
 */
export type ErrorBoundaryComponentType = React.ComponentClass<ErrorBoundaryProps, ErrorBoundaryState>;

/**
 * Type utility for ErrorFallback component props validation and type checking
 * in educational React functional components with comprehensive type safety.
 */
export type ErrorFallbackComponentType = React.FC<ErrorFallbackProps>;

/**
 * Union type for all error boundary related interfaces providing comprehensive
 * type coverage for error handling components in educational PWA environments.
 */
export type ErrorBoundaryTypes = ErrorBoundaryProps | ErrorBoundaryState | ErrorFallbackProps | EducationalErrorContext;

/**
 * Utility type for extracting educational context from error boundary props
 * for use in other components and utilities requiring educational information.
 */
export type ExtractEducationalContext<T> = T extends { educationalContext: infer U } ? U : never;

// =============================================================================
// NAMED RE-EXPORTS FOR COMPREHENSIVE MODULE ACCESS
// =============================================================================

// Export interfaces with explicit names for clear dependency management
export type { ErrorBoundaryPropsInterface as ErrorBoundaryProps };
export type { ErrorBoundaryStateInterface as ErrorBoundaryState };
export type { ErrorFallbackPropsInterface as ErrorFallbackProps };
export type { EducationalErrorContextInterface as EducationalErrorContext };

// =============================================================================
// MODULE DOCUMENTATION AND USAGE EXAMPLES
// =============================================================================

/**
 * @example Basic ErrorBoundary usage with educational context
 * ```tsx
 * import { ErrorBoundary, EducationalErrorContext } from 'src/components/common/ErrorBoundary';
 * import { UserRole } from 'src/types/auth';
 * 
 * const educationalContext: EducationalErrorContext = {
 *   userRole: UserRole.TEACHER,
 *   schoolId: 'lincoln-elementary',
 *   academicYear: '2024-2025', 
 *   currentFeature: 'attendance-tracking',
 *   isOffline: false,
 *   syncStatus: 'synced',
 *   hasStudentData: true,
 *   isAccessible: true
 * };
 * 
 * function AttendanceApp() {
 *   return (
 *     <ErrorBoundary
 *       educationalContext={educationalContext}
 *       enableAnalytics={true}
 *       enableReporting={true}
 *       maxRetries={3}
 *       onError={(error, errorInfo, context) => {
 *         console.log(`Error in ${context.currentFeature}:`, error.message);
 *       }}
 *     >
 *       <AttendanceTracker />
 *       <StudentRoster />
 *     </ErrorBoundary>
 *   );
 * }
 * ```
 * 
 * @example Custom fallback component with educational styling
 * ```tsx
 * import { ErrorBoundary, ErrorFallbackProps } from 'src/components/common/ErrorBoundary';
 * 
 * const CustomEducationalFallback: React.FC<ErrorFallbackProps> = (props) => (
 *   <div className="educational-error-container">
 *     <h2>Classroom System Temporarily Unavailable</h2>
 *     <p>Your work is saved. Please try again in a moment.</p>
 *     <button onClick={props.resetErrorBoundary}>
 *       Return to Dashboard
 *     </button>
 *   </div>
 * );
 * 
 * function ClassroomApp() {
 *   return (
 *     <ErrorBoundary
 *       fallback={CustomEducationalFallback}
 *       educationalContext={educationalContext}
 *     >
 *       <LessonPlanner />
 *     </ErrorBoundary>
 *   );
 * }
 * ```
 * 
 * @example Offline-first error handling with sync awareness
 * ```tsx
 * import { ErrorBoundary, EducationalErrorContext } from 'src/components/common/ErrorBoundary';
 * import { useOfflineStatus } from 'src/hooks/useOfflineStatus';
 * 
 * function OfflineAwareApp() {
 *   const { isOffline, syncStatus } = useOfflineStatus();
 *   
 *   const offlineContext: EducationalErrorContext = {
 *     userRole: UserRole.PRINCIPAL,
 *     schoolId: 'washington-high',
 *     academicYear: '2024-2025',
 *     currentFeature: 'school-management',
 *     isOffline,
 *     syncStatus,
 *     hasStudentData: true,
 *     isAccessible: false,
 *     isEmergencyMode: isOffline && Date.now() - lastOnline > 259200000 // 3 days
 *   };
 *   
 *   return (
 *     <ErrorBoundary
 *       educationalContext={offlineContext}
 *       autoRetry={!isOffline}
 *       maxRetries={isOffline ? 1 : 5}
 *     >
 *       <SchoolDashboard />
 *     </ErrorBoundary>
 *   );
 * }
 * ```
 */