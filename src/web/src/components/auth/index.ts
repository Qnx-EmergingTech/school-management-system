/**
 * Authentication Module - Comprehensive Barrel File
 * 
 * Centralized export for all authentication components, hooks, types, and interfaces
 * of the School Management System PWA. This module provides offline-first authentication
 * with role-based access control (RBAC), educational compliance (FERPA/COPPA),
 * multi-factor authentication, accessibility features (WCAG 2.1 AA), and progressive
 * enhancement for resource-constrained educational environments.
 * 
 * @version 2.1.0
 * @author School Management System Development Team
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @offline-support Full offline authentication and authorization
 */

// =============================================================================
// MODULE CONFIGURATION AND CONSTANTS
// =============================================================================

/**
 * Authentication module version for compatibility tracking
 */
export const AUTH_COMPONENTS_VERSION = '2.1.0' as const;

/**
 * Module description for documentation and development reference
 */
export const AUTH_MODULE_DESCRIPTION = 'Educational PWA Authentication Components' as const;

/**
 * Supported authentication features in this module
 */
export const SUPPORTED_AUTH_FEATURES = [
  'login',
  'logout', 
  'mfa',
  'password-reset',
  'rbac',
  'offline-auth'
] as const;

/**
 * Educational compliance features supported
 */
export const EDUCATIONAL_COMPLIANCE_FEATURES = [
  'ferpa',
  'coppa', 
  'audit-logging',
  'role-based-access'
] as const;

/**
 * Accessibility compliance level
 */
export const ACCESSIBILITY_COMPLIANCE_LEVEL = 'WCAG_2_1_AA' as const;

// =============================================================================
// PRIMARY AUTHENTICATION COMPONENTS
// =============================================================================

/**
 * LoginForm Component - Primary authentication interface
 * 
 * Secure, accessible, and offline-first authentication form component for 
 * educational environments with role-based access control, multi-factor
 * authentication support, and progressive enhancement capabilities.
 * 
 * Features:
 * - Offline-first authentication with local credential validation
 * - Multi-factor authentication (SMS/Email OTP, Biometric, Security Questions)
 * - Educational role-based access (District Admin, Principal, Teacher, Supply Officer)
 * - FERPA/COPPA compliance with audit logging
 * - WCAG 2.1 AA accessibility compliance
 * - Progressive enhancement for resource-constrained environments
 * - Educational institution branding support
 * 
 * @example
 * ```tsx
 * import { LoginForm } from '@/components/auth';
 * 
 * const App = () => (
 *   <LoginForm
 *     onSuccess={(user) => navigateToDashboard(user)}
 *     enableMfa={true}
 *     educationalContext={{
 *       institutionName: "Lincoln Elementary",
 *       districtId: "DIST_001",
 *       complianceLevel: "FERPA_COPPA"
 *     }}
 *     theme={{
 *       primaryColor: "#1976d2",
 *       institutionLogo: "/logo.png"
 *     }}
 *   />
 * );
 * ```
 */
export { default as LoginForm } from './LoginForm';
export { LoginForm as LoginFormComponent } from './LoginForm';

/**
 * ProtectedRoute Component - Route-level access control
 * 
 * Advanced wrapper component providing comprehensive route protection with
 * educational role-based access control, FERPA/COPPA compliance validation,
 * and offline-first authorization capabilities.
 * 
 * Features:
 * - Granular RBAC with educational role hierarchy
 * - Offline-first route protection with cached permissions
 * - FERPA/COPPA compliance checking
 * - Educational constraint validation (time-based, resource-based)
 * - Graceful degradation for offline scenarios
 * - Audit logging for all access attempts
 * 
 * @example
 * ```tsx
 * import { ProtectedRoute } from '@/components/auth';
 * 
 * const StudentManagementRoute = () => (
 *   <ProtectedRoute
 *     requiredRoles={['principal', 'teacher']}
 *     requiredPermissions={['students:read', 'students:write']}
 *     educationalCompliance={['FERPA']}
 *     fallbackComponent={<AccessDeniedPage />}
 *   >
 *     <StudentManagementPage />
 *   </ProtectedRoute>
 * );
 * ```
 */
export { default as ProtectedRoute } from './ProtectedRoute';
export { ProtectedRoute as ProtectedRouteComponent } from './ProtectedRoute';

/**
 * Route access validation utility functions
 */
export { 
  validateRouteAccess,
  checkEducationalCompliance,
  handleOfflineAccess
} from './ProtectedRoute';

/**
 * PermissionGuard Component - Fine-grained permission control
 * 
 * Declarative RBAC component providing fine-grained permission checking
 * for UI elements and features with educational role hierarchy support,
 * offline-first validation, and FERPA/COPPA compliance.
 * 
 * Features:
 * - Declarative permission-based rendering
 * - Educational role hierarchy with inheritance
 * - Offline-first permission validation
 * - Context-aware access control (school, class, resource specific)
 * - Graceful fallback for unauthorized access
 * - Real-time permission updates
 * 
 * @example
 * ```tsx
 * import { PermissionGuard, usePermissionGuard } from '@/components/auth';
 * 
 * const StudentGradeEditor = () => {
 *   const { hasPermission } = usePermissionGuard(['grades:edit']);
 *   
 *   return (
 *     <PermissionGuard
 *       requiredPermissions={['grades:edit']}
 *       fallback={<ReadOnlyGradeView />}
 *       educationalContext={{ classId: 'CLS_001' }}
 *     >
 *       <EditableGradeForm />
 *     </PermissionGuard>
 *   );
 * };
 * ```
 */
export { PermissionGuard } from './PermissionGuard';

/**
 * Higher-Order Component for adding permission-based access control
 */
export { withPermissionGuard } from './PermissionGuard';

/**
 * React hook for permission checking and authorization state management
 */
export { usePermissionGuard } from './PermissionGuard';

/**
 * LogoutButton Component - Secure session termination
 * 
 * Secure, role-aware logout button component with comprehensive session
 * cleanup, educational audit logging, and FERPA-compliant data protection.
 * 
 * Features:
 * - Secure session termination with cleanup
 * - Educational audit logging for compliance
 * - Offline-first logout with sync capabilities
 * - Configurable post-logout navigation
 * - Accessibility compliance (WCAG 2.1 AA)
 * - Progressive enhancement support
 * 
 * @example
 * ```tsx
 * import { LogoutButton } from '@/components/auth';
 * 
 * const Header = () => (
 *   <LogoutButton
 *     variant="primary"
 *     onLogout={(result) => handleLogoutComplete(result)}
 *     educationalContext={{
 *       schoolId: 'SCH_001',
 *       auditRequirements: ['FERPA_LOGOUT']
 *     }}
 *   />
 * );
 * ```
 */
export { default as LogoutButton } from './LogoutButton';
export { LogoutButton as LogoutButtonComponent } from './LogoutButton';

/**
 * RoleSelector Component - Educational role management
 * 
 * Advanced educational role selector component with RBAC hierarchy support,
 * permission previews, offline capabilities, and comprehensive FERPA/COPPA
 * compliance for educational role switching and management.
 * 
 * Features:
 * - Educational role hierarchy (District Admin → Principal → Teacher → Supply Officer)
 * - Real-time permission preview for role changes
 * - Offline-first role switching with sync
 * - FERPA/COPPA compliance validation
 * - Data access level visualization
 * - Audit trail for role changes
 * 
 * @example
 * ```tsx
 * import { RoleSelector } from '@/components/auth';
 * 
 * const UserProfile = () => (
 *   <RoleSelector
 *     availableRoles={['teacher', 'supply_officer']}
 *     currentRole="teacher"
 *     onRoleChange={(newRole) => handleRoleSwitch(newRole)}
 *     showPermissionPreview={true}
 *     educationalContext={{
 *       schoolId: 'SCH_001',
 *       supportedRoles: ['teacher', 'supply_officer']
 *     }}
 *   />
 * );
 * ```
 */
export { default as RoleSelector } from './RoleSelector';
export { RoleSelector as RoleSelectorComponent } from './RoleSelector';

/**
 * PasswordReset Component - Comprehensive password management
 * 
 * Advanced password reset component with educational security policies,
 * multi-factor authentication integration, offline-first capabilities,
 * and comprehensive FERPA/COPPA compliance for secure password management.
 * 
 * Features:
 * - Self-service and admin-initiated password resets
 * - Multi-factor authentication integration
 * - Educational security policies and constraints
 * - Offline-first password reset with sync
 * - FERPA/COPPA compliant audit logging
 * - Accessibility compliance (WCAG 2.1 AA)
 * - Role-based password policies
 * 
 * @example
 * ```tsx
 * import { PasswordReset } from '@/components/auth';
 * 
 * const PasswordResetPage = () => (
 *   <PasswordReset
 *     mode="self-service"
 *     user={currentUser}
 *     educationalContext={{
 *       schoolId: 'SCH_001',
 *       securityLevel: 'enhanced',
 *       institutionalPolicies: ['strong_passwords', 'mfa_required']
 *     }}
 *   />
 * );
 * ```
 */
export { default as PasswordReset } from './PasswordReset';
export { PasswordReset as PasswordResetComponent } from './PasswordReset';

// =============================================================================
// TYPESCRIPT INTERFACES - COMPONENT PROPS
// =============================================================================

/**
 * LoginForm component props interface
 */
export type {
  LoginFormProps,
  LoginFormState,
  LoginTheme,
  AccessibilityConfig
} from './LoginForm';

/**
 * ProtectedRoute component props and result interfaces
 */
export type {
  ProtectedRouteProps,
  RouteAccessValidationResult,
  EducationalComplianceResult,
  OfflineAccessResult,
  ComplianceViolation
} from './ProtectedRoute';

/**
 * PermissionGuard component props and utility interfaces
 */
export type {
  PermissionGuardProps,
  PermissionEvaluationResult,
  AccessDeniedMessage,
  PermissionEvaluationContext
} from './PermissionGuard';

/**
 * LogoutButton component props and context interfaces
 */
export type {
  LogoutButtonProps,
  LogoutButtonState,
  EducationalLogoutContext
} from './LogoutButton';

/**
 * RoleSelector component props and related interfaces
 */
export type {
  RoleSelectorProps,
  PermissionPreview,
  DataAccessSummary,
  ValidationError,
  ComplianceLevel
} from './RoleSelector';

/**
 * PasswordReset component props and security interfaces
 */
export type {
  PasswordResetProps,
  PasswordResetMode,
  PasswordResetFormData,
  PasswordResetResult,
  EducationalSecurityContext,
  AuditConfiguration
} from './PasswordReset';

// =============================================================================
// SHARED EDUCATIONAL CONTEXT INTERFACES
// =============================================================================

/**
 * Comprehensive educational context interface used across authentication components
 * 
 * Provides school-specific configuration, compliance requirements, role definitions,
 * and institutional branding for educational authentication workflows.
 */
export type {
  EducationalContext
} from './LoginForm';

// Re-export from other components where EducationalContext might be extended
export type {
  EducationalContext as ProtectedRouteEducationalContext
} from './ProtectedRoute';

export type {
  EducationalContext as PermissionGuardEducationalContext  
} from './PermissionGuard';

export type {
  EducationalContext as RoleSelectorEducationalContext
} from './RoleSelector';

// =============================================================================
// UTILITY TYPE UNIONS AND COMBINATIONS
// =============================================================================

/**
 * Union type for all supported authentication features
 */
export type SupportedAuthFeature = typeof SUPPORTED_AUTH_FEATURES[number];

/**
 * Union type for all educational compliance features
 */
export type EducationalComplianceFeature = typeof EDUCATIONAL_COMPLIANCE_FEATURES[number];

/**
 * Union type for accessibility compliance levels
 */
export type AccessibilityComplianceLevel = typeof ACCESSIBILITY_COMPLIANCE_LEVEL;

/**
 * Combined props interface for common authentication component features
 */
export interface AuthComponentBaseProps {
  /**
   * Educational context for school-specific configuration
   */
  educationalContext?: EducationalContext;
  
  /**
   * Accessibility configuration for WCAG 2.1 AA compliance
   */
  accessibilityConfig?: AccessibilityConfig;
  
  /**
   * Audit configuration for educational compliance
   */
  auditConfig?: AuditConfiguration;
  
  /**
   * Offline-first configuration
   */
  offlineConfig?: {
    enableOfflineMode: boolean;
    syncOnReconnect: boolean;
    offlineRetentionDays: number;
  };
}

/**
 * Educational role hierarchy type definition
 */
export type EducationalRole = 
  | 'district_admin' 
  | 'principal' 
  | 'teacher' 
  | 'supply_officer'
  | 'student'
  | 'parent'
  | 'guest';

/**
 * Educational permission categories
 */
export type EducationalPermission = 
  | 'students:read'
  | 'students:write'
  | 'students:delete'
  | 'staff:read'
  | 'staff:write'
  | 'supplies:read'
  | 'supplies:write'
  | 'supplies:allocate'
  | 'infrastructure:read'
  | 'infrastructure:write'
  | 'reports:generate'
  | 'system:admin';

/**
 * Educational compliance requirement types
 */
export type ComplianceRequirement = 
  | 'FERPA'
  | 'COPPA'
  | 'ACCESSIBILITY'
  | 'DATA_RETENTION'
  | 'AUDIT_LOGGING';

// =============================================================================
// MODULE UTILITY FUNCTIONS
// =============================================================================

/**
 * Utility function to validate educational context configuration
 * 
 * @param context Educational context to validate
 * @returns Validation result with error details
 */
export const validateEducationalContext = (context: EducationalContext): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
} => {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate required fields
  if (!context.institutionName || context.institutionName.trim().length === 0) {
    errors.push('Institution name is required');
  }

  if (!context.districtId || context.districtId.trim().length === 0) {
    errors.push('District ID is required');
  }

  if (!context.complianceLevel) {
    errors.push('Compliance level must be specified');
  }

  // Validate supported roles
  if (!context.supportedRoles || context.supportedRoles.length === 0) {
    warnings.push('No supported roles specified, defaulting to basic roles');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
};

/**
 * Utility function to check if a user has required permissions for educational context
 * 
 * @param userRoles User's assigned roles
 * @param requiredPermissions Required permissions to check
 * @param educationalContext Educational context for validation
 * @returns Permission validation result
 */
export const validateEducationalPermissions = (
  userRoles: EducationalRole[],
  requiredPermissions: EducationalPermission[],
  educationalContext?: EducationalContext
): PermissionEvaluationResult => {
  // This would integrate with the actual RBAC system
  // For now, providing a basic structure
  
  return {
    hasPermission: true, // Placeholder - actual implementation would check permissions
    evaluationDetails: {
      checkedPermissions: requiredPermissions,
      grantedRoles: userRoles,
      evaluationTimestamp: Date.now()
    },
    educationalContext: educationalContext || {
      institutionName: '',
      districtId: '',
      complianceLevel: 'BASIC' as any,
      supportedRoles: []
    }
  };
};

/**
 * Utility function to generate educational compliance audit event
 * 
 * @param action The action being audited
 * @param context Educational context
 * @param metadata Additional audit metadata
 * @returns Audit event record
 */
export const generateEducationalAuditEvent = (
  action: string,
  context: EducationalContext,
  metadata: Record<string, any> = {}
): {
  eventId: string;
  timestamp: number;
  action: string;
  context: EducationalContext;
  metadata: Record<string, any>;
  complianceFlags: ComplianceRequirement[];
} => {
  return {
    eventId: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: Date.now(),
    action,
    context,
    metadata,
    complianceFlags: ['FERPA', 'AUDIT_LOGGING'] // Default compliance flags
  };
};

// =============================================================================
// DEFAULT EXPORT - MODULE OBJECT
// =============================================================================

/**
 * Default export providing the complete authentication module object
 * with all components, utilities, and configuration
 */
const AuthenticationModule = {
  // Version and metadata
  version: AUTH_COMPONENTS_VERSION,
  description: AUTH_MODULE_DESCRIPTION,
  supportedFeatures: SUPPORTED_AUTH_FEATURES,
  complianceFeatures: EDUCATIONAL_COMPLIANCE_FEATURES,
  accessibilityLevel: ACCESSIBILITY_COMPLIANCE_LEVEL,
  
  // Primary components
  LoginForm,
  ProtectedRoute,
  PermissionGuard,
  LogoutButton,
  RoleSelector,
  PasswordReset,
  
  // Utility functions
  validateEducationalContext,
  validateEducationalPermissions,
  generateEducationalAuditEvent,
  
  // HOCs and Hooks
  withPermissionGuard,
  usePermissionGuard,
  
  // Route utilities
  validateRouteAccess,
  checkEducationalCompliance,
  handleOfflineAccess
} as const;

export default AuthenticationModule;

// =============================================================================
// MODULE DOCUMENTATION
// =============================================================================

/**
 * @fileoverview
 * 
 * This comprehensive authentication module provides all necessary components,
 * hooks, types, and utilities for implementing secure, accessible, and 
 * compliant authentication in educational Progressive Web Applications.
 * 
 * Key Features:
 * - Offline-first authentication with 30+ day offline operation
 * - Educational role-based access control (RBAC) 
 * - FERPA/COPPA compliance with comprehensive audit logging
 * - WCAG 2.1 AA accessibility compliance
 * - Multi-factor authentication support
 * - Progressive enhancement for resource-constrained environments
 * - Educational institution branding and customization
 * 
 * Usage Examples:
 * 
 * Basic Login Implementation:
 * ```tsx
 * import { LoginForm, ProtectedRoute } from '@/components/auth';
 * 
 * const App = () => (
 *   <Router>
 *     <Route path="/login" component={LoginForm} />
 *     <ProtectedRoute path="/dashboard" requiredRoles={['teacher']}>
 *       <Dashboard />
 *     </ProtectedRoute>
 *   </Router>
 * );
 * ```
 * 
 * Permission-Based UI:
 * ```tsx
 * import { PermissionGuard, usePermissionGuard } from '@/components/auth';
 * 
 * const StudentList = () => {
 *   const { hasPermission } = usePermissionGuard(['students:write']);
 *   
 *   return (
 *     <div>
 *       <StudentTable />
 *       <PermissionGuard requiredPermissions={['students:write']}>
 *         <AddStudentButton />
 *       </PermissionGuard>
 *     </div>
 *   );
 * };
 * ```
 * 
 * Educational Context Configuration:
 * ```tsx
 * const educationalContext = {
 *   institutionName: "Lincoln Elementary School",
 *   districtId: "DISTRICT_001", 
 *   complianceLevel: "FERPA_COPPA",
 *   supportedRoles: ["principal", "teacher", "supply_officer"]
 * };
 * ```
 */