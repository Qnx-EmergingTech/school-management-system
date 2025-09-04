/**
 * Barrel export file providing centralized access to all React Context providers and utilities
 * for the School Management System PWA. Consolidates authentication, notification, offline,
 * synchronization, and theme contexts into a single import interface for simplified component
 * integration throughout the application.
 * 
 * This centralized export enables clean imports while maintaining proper separation of concerns
 * for educational PWA architecture with offline-first capabilities, RBAC, comprehensive 
 * accessibility support, and FERPA/COPPA compliance.
 * 
 * Features:
 * - Unified import interface for all context providers and hooks
 * - Educational context integration with role-based access control
 * - Offline-first PWA capabilities with 30+ day operation support
 * - Comprehensive accessibility compliance (WCAG 2.1 AA)
 * - FERPA and COPPA compliant data handling
 * - Real-time sync coordination with conflict resolution
 * - Multi-channel notification system with educational workflows
 * - Adaptive theme management with educational design system
 * 
 * @fileoverview Centralized context exports for School Management System PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

// =============================================================================
// AUTHENTICATION CONTEXT EXPORTS
// =============================================================================

/**
 * React authentication context with JWT, RBAC, and offline session management
 * for educational PWA with comprehensive role-based access control
 */
export { AuthContext } from './AuthContext';

/**
 * Authentication provider component with educational compliance and offline capabilities
 * supporting District Admin, Principal, Teacher, and Supply Officer roles
 */
export { AuthProvider } from './AuthContext';

/**
 * TypeScript interface for authentication context value with educational utilities
 * and offline support for comprehensive PWA session management
 */
export type { AuthContextValue } from './AuthContext';

/**
 * Authentication action types for reducer pattern with educational state management
 * and compliance tracking for audit trails and regulatory requirements
 */
export type { AuthAction } from './AuthContext';

/**
 * Custom hook for accessing authentication context with type safety validation
 * and error handling for educational PWA components
 */
export { useAuthContext } from './AuthContext';

/**
 * Educational-specific helper functions for school management tasks with
 * FERPA/COPPA compliance and role-based permission validation
 */
export type { EducationalAuthHelpers } from './AuthContext';

/**
 * Network-aware authentication status interface for offline-first PWA capabilities
 * with sync tracking and adaptive behavior management
 */
export type { NetworkAuthStatus } from './AuthContext';

// =============================================================================
// NOTIFICATION CONTEXT EXPORTS
// =============================================================================

/**
 * Multi-channel notification provider with offline queuing, role-based delivery,
 * and educational compliance for comprehensive school communication workflows
 */
export { NotificationProvider } from './NotificationContext';

/**
 * Custom hook for accessing notification context with educational validation
 * and error handling for PWA notification management
 */
export { useNotificationContext } from './NotificationContext';

/**
 * TypeScript interface for notification context with multi-channel delivery
 * and educational workflows supporting parent engagement and staff communication
 */
export type { NotificationContextValue } from './NotificationContext';

/**
 * Educational-specific notification utilities for school communication workflows
 * and parent engagement with FERPA compliance and role-based delivery
 */
export type { EducationalNotificationHelpers } from './NotificationContext';

// =============================================================================
// OFFLINE CONTEXT EXPORTS
// =============================================================================

/**
 * Offline-first provider managing network awareness, emergency operations,
 * and adaptive behavior for 30+ day offline PWA operation capability
 */
export { OfflineProvider } from './OfflineContext';

/**
 * Custom hook for accessing offline context with network status, capabilities,
 * and emergency management for educational PWA offline operations
 */
export { useOfflineContext } from './OfflineContext';

/**
 * TypeScript interface for offline state with educational emergency management
 * and network adaptation for comprehensive PWA offline capabilities
 */
export type { OfflineState } from './OfflineContext';

/**
 * Offline action types for reducer pattern with network-aware state management
 * and emergency protocols for educational PWA resilience
 */
export type { OfflineAction } from './OfflineContext';

// =============================================================================
// SYNC CONTEXT EXPORTS
// =============================================================================

/**
 * Data synchronization provider with conflict resolution, Redux integration,
 * and educational data management for comprehensive PWA sync coordination
 */
export { SyncContextProvider } from './SyncContext';

/**
 * Custom hook for accessing sync context with educational data management
 * and conflict resolution for PWA synchronization operations
 */
export { useSyncContext } from './SyncContext';

/**
 * TypeScript interface for sync context with conflict resolution capabilities
 * and Redux integration for educational data synchronization
 */
export type { SyncContextType } from './SyncContext';

// =============================================================================
// THEME CONTEXT EXPORTS
// =============================================================================

/**
 * React theme context with WCAG 2.1 AA compliance, educational design system,
 * and offline persistence for comprehensive PWA theming
 */
export { ThemeContext } from './ThemeContext';

/**
 * Theme provider component with accessibility compliance, educational theming,
 * and system preference detection for PWA theme management
 */
export { ThemeProvider } from './ThemeContext';

/**
 * Custom hook for theme context with educational accessibility, PWA integration,
 * and role-based theming for comprehensive theme management
 */
export { useTheme } from './ThemeContext';

/**
 * Custom hook for system accessibility and theme preferences with real-time updates
 * and browser detection for adaptive PWA theming
 */
export { useSystemPreferences } from './ThemeContext';

/**
 * Custom hook for educational role-based theming with context-aware configuration
 * and compliance validation for personalized educational experiences
 */
export { useEducationalTheme } from './ThemeContext';

/**
 * TypeScript interface for theme context value with educational accessibility methods
 * and system integration for comprehensive PWA theme management
 */
export type { ThemeContextValue } from './ThemeContext';

/**
 * Props interface for ThemeProvider with educational context, role configuration,
 * and accessibility settings for PWA theme customization
 */
export type { ThemeProviderProps } from './ThemeContext';

/**
 * Interface for system accessibility and theme preferences with browser capability
 * detection and compliance for adaptive PWA theming
 */
export type { SystemPreferences } from './ThemeContext';

// =============================================================================
// ADDITIONAL TYPE EXPORTS FOR COMPREHENSIVE CONTEXT INTEGRATION
// =============================================================================

/**
 * Export additional notification types for comprehensive integration
 */
export type {
  NotificationQueueStatus,
  EducationalNotificationParams,
  EmergencyAlert,
  AcademicUpdate,
  SupplyAllocation,
  InfrastructureIssue,
  WeatherClosure,
  ConferenceDetails,
  NotificationDeliveryResult,
  ComplianceValidationResult,
  NotificationFilter
} from './NotificationContext';

/**
 * Export additional offline types for comprehensive integration
 */
export type {
  OfflineContextValue,
  OfflineProviderProps,
  OfflineAdaptiveBehavior,
  OfflineMetrics,
  StorageQuotaInfo,
  OfflineCapabilityValidationResult,
  OfflineBehaviorRecommendations,
  StorageCapacityCheck,
  StorageOptimizationResult
} from './OfflineContext';

/**
 * Export additional sync types for comprehensive integration
 */
export type {
  SyncContextOptions,
  SyncStatusUpdate
} from './SyncContext';

/**
 * Export additional theme types for comprehensive integration
 */
export type {
  ThemeSettings,
  EducationalThemeConfig,
  RoleThemeConfig,
  AccessibilityThemeConfig,
  ThemeValidationResult,
  EducationalThemeResult,
  ThemeMode,
  FontSize,
  EducationalThemeVariant
} from './ThemeContext';

// =============================================================================
// UTILITY FUNCTION EXPORTS FOR THEME MANAGEMENT
// =============================================================================

/**
 * Export theme utility functions for advanced theme management
 */
export {
  detectSystemPreferences,
  applyThemeToDOM,
  validateThemeSettings,
  getEducationalThemeDefaults,
  mergeThemeSettings,
  DEFAULT_THEME_SETTINGS,
  EDUCATIONAL_THEME_VARIANTS
} from './ThemeContext';

// =============================================================================
// CONTEXT PROVIDER INTEGRATION HELPERS
// =============================================================================

/**
 * Re-export main context objects for direct access when needed
 * (typically for testing or advanced integration scenarios)
 */
export { NotificationContext } from './NotificationContext';
export { OfflineContext } from './OfflineContext';
export { SyncContext } from './SyncContext';

// =============================================================================
// EXPORT SUMMARY DOCUMENTATION
// =============================================================================

/**
 * This barrel export provides unified access to all React contexts in the School Management
 * System PWA, enabling developers to import any context provider, hook, or type definition
 * from a single location while maintaining proper TypeScript support and educational
 * compliance requirements.
 * 
 * Key Integration Patterns:
 * 
 * 1. Basic Context Usage:
 *    ```typescript
 *    import { useAuthContext, useTheme } from '@/contexts';
 *    const { user, hasPermission } = useAuthContext();
 *    const { currentTheme, setTheme } = useTheme();
 *    ```
 * 
 * 2. Provider Setup:
 *    ```typescript
 *    import { 
 *      AuthProvider, 
 *      ThemeProvider, 
 *      NotificationProvider,
 *      OfflineProvider,
 *      SyncContextProvider 
 *    } from '@/contexts';
 *    ```
 * 
 * 3. Type Definitions:
 *    ```typescript
 *    import type { 
 *      AuthContextValue, 
 *      ThemeSettings, 
 *      NotificationContextValue 
 *    } from '@/contexts';
 *    ```
 * 
 * Educational Compliance Features:
 * - FERPA and COPPA compliant data handling
 * - Role-based access control with educational hierarchies
 * - Accessibility compliance (WCAG 2.1 AA)
 * - Offline-first architecture with 30+ day operation capability
 * - Educational workflow optimization and parent engagement
 * - Comprehensive audit logging and compliance reporting
 */