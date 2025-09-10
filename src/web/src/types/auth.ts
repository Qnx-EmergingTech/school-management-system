/**
 * Comprehensive TypeScript type definitions for authentication, authorization, and role-based access control (RBAC)
 * in the School Management System PWA. Provides complete type safety for JWT-based authentication, educational
 * role hierarchy, multi-factor authentication, offline session management, and FERPA/COPPA compliant audit logging.
 * Supports offline-first PWA architecture with encrypted token storage and seamless online/offline authentication transitions.
 *
 * @fileoverview Authentication and authorization types for educational management system
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// Global configuration constants for educational authentication system
export const DEFAULT_SESSION_TIMEOUT = 8 * 60 * 60 * 1000; // 8-hour default session timeout for educational environments
export const TOKEN_REFRESH_THRESHOLD = 5 * 60 * 1000; // 5-minute threshold before token expiry to trigger refresh
export const MAX_MFA_ATTEMPTS = 3; // Maximum MFA verification attempts before lockout
export const OFFLINE_SESSION_GRACE_PERIOD = 24 * 60 * 60 * 1000; // 24-hour grace period for offline session extension

/**
 * Educational role hierarchy enumeration for RBAC implementation with specific permission levels
 * and access control in school management system. Follows hierarchical structure where higher
 * roles inherit permissions from lower roles.
 */
export enum UserRole {
  DISTRICT_ADMIN = 'DISTRICT_ADMIN', // Highest level with multi-school oversight
  PRINCIPAL = 'PRINCIPAL', // School-wide management and administration
  TEACHER = 'TEACHER', // Classroom and student management
  SUPPLY_OFFICER = 'SUPPLY_OFFICER' // Inventory and supply chain management
}

/**
 * Enumeration of permission actions for granular access control on educational resources
 * with RBAC enforcement. Supports fine-grained permission management for educational workflows.
 */
export enum PermissionAction {
  CREATE = 'create', // Create new resources
  READ = 'read', // Read/view existing resources
  UPDATE = 'update', // Modify existing resources
  DELETE = 'delete', // Remove resources
  EXPORT = 'export', // Export data to external formats
  BULK_CREATE = 'bulk_create', // Bulk creation operations
  MANAGE = 'manage', // Full management permissions
  AUDIT = 'audit' // Audit and compliance access
}

/**
 * Multi-factor authentication method enumeration for enhanced security in educational
 * administrative roles with offline fallback options. Supports various authentication
 * factors based on security requirements and user preferences.
 */
export enum MfaMethod {
  SMS = 'sms', // SMS-based one-time password
  EMAIL = 'email', // Email-based one-time password
  AUTHENTICATOR = 'authenticator', // TOTP authenticator app
  BIOMETRIC = 'biometric', // Biometric authentication (WebAuthn)
  SECURITY_QUESTIONS = 'security_questions' // Security questions fallback
}

/**
 * Audit action enumeration for comprehensive security event logging and FERPA compliance
 * in educational environments. Tracks all significant authentication and authorization events.
 */
export enum AuditAction {
  LOGIN = 'LOGIN', // User login attempt
  LOGOUT = 'LOGOUT', // User logout
  TOKEN_REFRESH = 'TOKEN_REFRESH', // JWT token refresh
  PASSWORD_CHANGE = 'PASSWORD_CHANGE', // Password modification
  MFA_ENABLE = 'MFA_ENABLE', // MFA activation
  MFA_DISABLE = 'MFA_DISABLE', // MFA deactivation
  PERMISSION_GRANTED = 'PERMISSION_GRANTED', // Access granted
  PERMISSION_DENIED = 'PERMISSION_DENIED', // Access denied
  ROLE_CHANGED = 'ROLE_CHANGED', // Role modification
  SESSION_EXPIRED = 'SESSION_EXPIRED' // Session timeout
}

/**
 * Constraint type enumeration for educational permission restrictions with school hierarchy,
 * academic, and compliance-based limitations. Enables context-aware access control.
 */
export enum ConstraintType {
  SCHOOL_SCOPE = 'SCHOOL_SCOPE', // School-specific access limitation
  CLASS_ASSIGNMENT = 'CLASS_ASSIGNMENT', // Class-based access control
  GRADE_LEVEL = 'GRADE_LEVEL', // Grade-level restrictions
  TIME_WINDOW = 'TIME_WINDOW', // Time-based access limitations
  ACADEMIC_YEAR = 'ACADEMIC_YEAR', // Academic year constraints
  DATA_SENSITIVITY = 'DATA_SENSITIVITY', // Data classification-based access
  FERPA_LEVEL = 'FERPA_LEVEL' // FERPA compliance level restrictions
}

/**
 * Constraint operator enumeration for flexible permission constraint evaluation
 * with comparison and set operations. Supports complex business rules.
 */
export enum ConstraintOperator {
  EQUALS = 'EQUALS', // Exact match comparison
  IN = 'IN', // Set membership check
  NOT_IN = 'NOT_IN', // Set exclusion check
  CONTAINS = 'CONTAINS', // Substring/element containment
  GREATER_THAN = 'GREATER_THAN', // Numerical comparison
  LESS_THAN = 'LESS_THAN', // Numerical comparison
  BETWEEN = 'BETWEEN' // Range comparison
}

/**
 * Educational data compliance level enumeration for FERPA, COPPA, and administrative
 * data protection requirements. Determines access control and audit requirements.
 */
export enum ComplianceLevel {
  GENERAL = 'GENERAL', // General information access
  FERPA = 'FERPA', // FERPA-protected student records
  COPPA = 'COPPA', // COPPA-protected children data
  ADMINISTRATIVE = 'ADMINISTRATIVE', // Administrative sensitive data
  HIGH_SECURITY = 'HIGH_SECURITY' // Highest security classification
}

/**
 * Audit result enumeration for comprehensive security event outcome tracking
 * and compliance reporting. Standardizes audit event results.
 */
export enum AuditResult {
  SUCCESS = 'SUCCESS', // Operation completed successfully
  FAILURE = 'FAILURE', // Operation failed
  DENIED = 'DENIED', // Access denied by policy
  PARTIAL = 'PARTIAL', // Partially successful operation
  ERROR = 'ERROR' // System error occurred
}

/**
 * Complete authenticated user profile interface with educational context, role information,
 * permissions, and school association for RBAC enforcement and session management.
 * Includes all necessary fields for educational user management.
 */
export interface AuthUser {
  id: string; // Unique user identifier
  email: string; // User email address (primary login)
  firstName: string; // User first name
  lastName: string; // User last name
  role: UserRole; // User's primary role in educational hierarchy
  permissions: Permission[]; // Array of assigned permissions
  schoolId: string; // Associated school identifier
  schoolName: string; // Associated school name for display
  districtId: string | null; // District identifier (null for single school)
  profilePhoto: string | null; // Profile photo URL
  lastLoginAt: number; // Last login timestamp (Unix timestamp)
  isActive: boolean; // Account active status
  emailVerified: boolean; // Email verification status
  mfaEnabled: boolean; // Multi-factor authentication status
  preferences: UserPreferences; // User preference settings
  createdAt: number; // Account creation timestamp
  updatedAt: number; // Last profile update timestamp
}

/**
 * JWT authentication token structure for PWA session management with refresh capabilities,
 * offline support, and educational compliance requirements. Includes all necessary
 * claims for secure authentication and authorization.
 */
export interface AuthToken {
  accessToken: string; // JWT access token
  refreshToken: string; // JWT refresh token for token renewal
  tokenType: string; // Token type (typically "Bearer")
  expiresAt: number; // Token expiration timestamp
  issuedAt: number; // Token issue timestamp
  scope: string[]; // Token scope and permissions
  audience: string; // Token audience (application identifier)
  issuer: string; // Token issuer (authentication service)
  jwtId: string; // Unique JWT identifier
  offlineCapable: boolean; // Whether token supports offline operations
}

/**
 * User login credentials interface with school context, persistent session option,
 * and device tracking for educational authentication. Supports multi-school environments.
 */
export interface LoginCredentials {
  email: string; // User email address
  password: string; // User password
  schoolId: string | null; // Optional school context for multi-school districts
  rememberMe: boolean; // Persistent session preference
  deviceId: string | null; // Device identifier for trusted device tracking
  clientInfo: ClientInfo; // Client device and browser information
}

/**
 * Comprehensive user session management interface for PWA with offline capability,
 * automatic expiration, and device tracking for educational security.
 * Maintains complete session context for audit and security purposes.
 */
export interface AuthSession {
  id: string; // Unique session identifier
  userId: string; // Associated user identifier
  token: AuthToken; // Authentication token information
  user: AuthUser; // Complete user profile
  isOfflineCapable: boolean; // Session offline capability status
  expiresAt: number; // Session expiration timestamp
  lastActivity: number; // Last user activity timestamp
  deviceInfo: DeviceInfo; // Device information for session tracking
  ipAddress: string; // Client IP address
  userAgent: string; // Client user agent string
  createdAt: number; // Session creation timestamp
  updatedAt: number; // Last session update timestamp
}

/**
 * Granular permission interface for educational resource access control with constraints,
 * context, and compliance requirements for RBAC enforcement. Supports complex
 * educational permission scenarios.
 */
export interface Permission {
  id: string; // Unique permission identifier
  resource: string; // Protected resource name
  action: PermissionAction; // Permitted action on resource
  constraints: PermissionConstraint[]; // Additional access constraints
  context: PermissionContext | null; // Educational context for permission
  description: string; // Human-readable permission description
  complianceLevel: ComplianceLevel; // Required compliance level
  offlineSupported: boolean; // Whether permission works offline
  auditRequired: boolean; // Whether permission requires audit logging
}

/**
 * Permission constraint definition for educational role-based access control
 * with flexible value types and operators. Enables fine-grained access control.
 */
export interface PermissionConstraint {
  type: ConstraintType; // Type of constraint being applied
  value: string | string[] | number | boolean; // Constraint value(s)
  operator: ConstraintOperator; // Constraint comparison operator
  description: string; // Human-readable constraint description
}

/**
 * Educational context for permission evaluation with school hierarchy, academic constraints,
 * and time-based restrictions. Provides context-aware access control.
 */
export interface PermissionContext {
  schoolId: string | null; // School-specific context
  districtId: string | null; // District-specific context
  classId: string | null; // Class-specific context
  gradeLevel: string | null; // Grade level context
  academicYear: string | null; // Academic year context
  department: string | null; // Department context
  timeConstraints: TimeConstraint | null; // Time-based access restrictions
}

/**
 * Multi-factor authentication challenge request interface with expiration,
 * attempt tracking, and educational security context. Manages MFA workflow.
 */
export interface MfaRequest {
  userId: string; // User requesting MFA
  method: MfaMethod; // MFA method being used
  challengeId: string; // Unique challenge identifier
  destination: string | null; // MFA delivery destination (phone/email)
  expiresAt: number; // Challenge expiration timestamp
  attempts: number; // Number of verification attempts made
  createdAt: number; // Challenge creation timestamp
}

/**
 * MFA verification interface with trust device option for reduced authentication
 * friction in educational environments. Balances security with usability.
 */
export interface MfaVerification {
  challengeId: string; // MFA challenge identifier
  code: string; // Verification code provided by user
  trustDevice: boolean; // Whether to trust this device
  trustDuration: number | null; // How long to trust device (in ms)
}

/**
 * Comprehensive authentication state interface for React context and Redux integration
 * with offline support and MFA status. Maintains complete authentication state.
 */
export interface AuthState {
  isAuthenticated: boolean; // Whether user is authenticated
  user: AuthUser | null; // Current authenticated user
  token: AuthToken | null; // Current authentication token
  session: AuthSession | null; // Current user session
  isLoading: boolean; // Authentication loading state
  error: string | null; // Last authentication error
  lastActivity: number; // Last user activity timestamp
  isOfflineMode: boolean; // Whether app is in offline mode
  needsTokenRefresh: boolean; // Whether token needs refreshing
  mfaRequired: boolean; // Whether MFA is required for current operation
  mfaChallenge: MfaRequest | null; // Current MFA challenge if active
}

/**
 * Educational institution password policy configuration with security requirements,
 * expiration rules, and compliance specifications. Enforces strong passwords.
 */
export interface PasswordPolicy {
  minLength: number; // Minimum password length
  maxLength: number; // Maximum password length
  requireUppercase: boolean; // Require uppercase letters
  requireLowercase: boolean; // Require lowercase letters
  requireNumbers: boolean; // Require numeric characters
  requireSpecialChars: boolean; // Require special characters
  expiryDays: number; // Password expiration period
  historyCount: number; // Number of previous passwords to remember
  lockoutAttempts: number; // Failed attempts before lockout
  lockoutDuration: number; // Lockout duration in milliseconds
}

/**
 * Comprehensive audit logging interface for FERPA compliance and security monitoring
 * in educational environments with detailed context tracking. Ensures complete audit trail.
 */
export interface AuditLog {
  id: string; // Unique audit log identifier
  userId: string; // User who performed the action
  action: AuditAction; // Action that was performed
  result: AuditResult; // Result of the action
  resourceType: string | null; // Type of resource accessed
  resourceId: string | null; // Identifier of accessed resource
  details: Record<string, any>; // Additional action details
  ipAddress: string; // Client IP address
  userAgent: string; // Client user agent
  sessionId: string; // Associated session identifier
  timestamp: number; // Action timestamp
  schoolId: string; // School context for action
  complianceFlags: ComplianceFlag[]; // Compliance-related flags
}

/**
 * Time-based constraint interface for educational access control with school schedule
 * and academic calendar restrictions. Supports time-sensitive permissions.
 */
export interface TimeConstraint {
  startTime: string | null; // Start time (HH:MM format)
  endTime: string | null; // End time (HH:MM format)
  daysOfWeek: number[] | null; // Allowed days of week (0=Sunday, 6=Saturday)
  timezone: string; // Timezone for time constraints
  academicCalendar: boolean; // Whether to respect academic calendar
}

/**
 * User preference interface for personalized educational interface configuration
 * with accessibility and notification settings. Customizes user experience.
 */
export interface UserPreferences {
  language: string; // Preferred language code
  theme: string; // UI theme preference
  timezone: string; // User timezone
  dateFormat: string; // Preferred date format
  timeFormat: string; // Preferred time format (12/24 hour)
  notifications: NotificationPreferences; // Notification preferences
  accessibility: AccessibilityPreferences; // Accessibility settings
  dashboardLayout: Record<string, any>; // Customizable dashboard layout
}

/**
 * Notification preference configuration for educational communication channels
 * with quiet hours and category controls. Manages communication preferences.
 */
export interface NotificationPreferences {
  email: boolean; // Enable email notifications
  push: boolean; // Enable push notifications
  sms: boolean; // Enable SMS notifications
  categories: Record<string, boolean>; // Notification category preferences
  quietHours: QuietHours | null; // Quiet hours configuration
}

/**
 * Accessibility preference interface for educational interface customization
 * with disability support and WCAG compliance. Ensures inclusive access.
 */
export interface AccessibilityPreferences {
  highContrast: boolean; // High contrast mode
  largeText: boolean; // Large text mode
  screenReader: boolean; // Screen reader optimization
  keyboardNavigation: boolean; // Keyboard navigation mode
  reducedMotion: boolean; // Reduced motion preference
  colorBlindness: string | null; // Color blindness type
}

/**
 * Client device information interface for authentication logging and educational
 * device compatibility tracking. Supports device management and security.
 */
export interface ClientInfo {
  userAgent: string; // Browser user agent string
  platform: string; // Operating system platform
  browserName: string; // Browser name
  browserVersion: string; // Browser version
  isMobile: boolean; // Whether client is mobile device
  screenResolution: string; // Screen resolution
  language: string; // Browser language preference
}

/**
 * Device information interface for session tracking and trusted device management
 * in educational environments. Enables device-based security policies.
 */
export interface DeviceInfo {
  deviceId: string; // Unique device identifier
  deviceName: string | null; // User-defined device name
  deviceType: string; // Device type (mobile, tablet, desktop)
  operatingSystem: string; // Operating system name and version
  isTrusted: boolean; // Whether device is trusted for MFA bypass
  lastUsed: number; // Last usage timestamp
  isRegistered: boolean; // Whether device is registered with user
}

/**
 * Quiet hours configuration interface for educational notification scheduling
 * with respect for work-life balance. Controls notification timing.
 */
export interface QuietHours {
  startTime: string; // Start time for quiet hours (HH:MM)
  endTime: string; // End time for quiet hours (HH:MM)
  timezone: string; // Timezone for quiet hours
  daysOfWeek: number[]; // Days when quiet hours apply
}

/**
 * Compliance flag interface for educational data protection and regulatory
 * requirement tracking in audit logs. Supports compliance monitoring.
 */
export interface ComplianceFlag {
  type: ComplianceLevel; // Type of compliance requirement
  description: string; // Description of compliance issue
  severity: string; // Severity level of compliance flag
  requiresAction: boolean; // Whether flag requires immediate action
}

/**
 * Authentication result interface providing comprehensive login outcome with MFA
 * requirements and error details for educational security. Complete auth response.
 */
export interface AuthResult {
  success: boolean; // Whether authentication was successful
  user: AuthUser | null; // Authenticated user (if successful)
  token: AuthToken | null; // Authentication token (if successful)
  session: AuthSession | null; // Created session (if successful)
  mfaRequired: boolean; // Whether MFA is required to complete login
  mfaChallenge: MfaRequest | null; // MFA challenge (if MFA required)
  error: string | null; // Error message (if authentication failed)
  warnings: string[]; // Non-fatal warnings about authentication
}

/**
 * Logout configuration interface with multi-device logout capability and audit
 * trail requirements for educational compliance. Comprehensive logout options.
 */
export interface LogoutOptions {
  clearAllDevices: boolean; // Whether to clear sessions on all devices
  reason: string | null; // Reason for logout (for audit purposes)
  auditMessage: string | null; // Additional audit information
}

/**
 * Password change request interface with validation requirements and session
 * management options for educational security. Secure password change workflow.
 */
export interface PasswordChangeRequest {
  currentPassword: string; // User's current password
  newPassword: string; // New password
  confirmPassword: string; // New password confirmation
  forceLogoutOtherSessions: boolean; // Whether to logout other sessions
}

/**
 * MFA challenge response interface with method-specific information and educational
 * security guidance for user completion. User-friendly MFA workflow.
 */
export interface MfaChallenge {
  challengeId: string; // Unique challenge identifier
  method: MfaMethod; // MFA method being used
  maskedDestination: string | null; // Masked delivery destination
  expiresAt: number; // Challenge expiration timestamp
  attemptsRemaining: number; // Remaining verification attempts
  instructions: string; // User instructions for MFA completion
}

/**
 * MFA verification result interface with authentication status, device trust
 * configuration, and educational security feedback. Complete MFA response.
 */
export interface MfaResult {
  success: boolean; // Whether MFA verification was successful
  token: AuthToken | null; // Updated authentication token
  deviceTrusted: boolean; // Whether device was marked as trusted
  trustExpiresAt: number | null; // Device trust expiration timestamp
  error: string | null; // Error message (if verification failed)
  attemptsRemaining: number; // Remaining verification attempts
}

/**
 * Password change result interface with security validation, expiration tracking,
 * and session management for educational compliance. Password change response.
 */
export interface PasswordChangeResult {
  success: boolean; // Whether password change was successful
  error: string | null; // Error message (if change failed)
  passwordExpiresAt: number | null; // New password expiration timestamp
  mustLogoutOtherSessions: boolean; // Whether other sessions must be logged out
  warnings: string[]; // Security warnings about password change
}