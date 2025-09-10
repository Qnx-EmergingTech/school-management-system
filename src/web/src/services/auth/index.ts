/**
 * Authentication Services Module - Barrel Export File
 * 
 * Provides centralized access to all authentication, authorization, and session management
 * functionality for the School Management System PWA. This module consolidates exports
 * from authService, permissionService, and sessionService to create a unified authentication
 * API for offline-first educational operations with FERPA/COPPA compliance, role-based
 * access control, and comprehensive audit logging.
 * 
 * Features:
 * - Unified authentication API with offline-first capabilities
 * - Role-based access control for educational hierarchies (District Admin, Principal, Teacher, Supply Officer)
 * - Multi-factor authentication with SMS/Email OTP and security questions
 * - 30-day offline authentication capability with encrypted local storage
 * - FERPA/COPPA compliant audit logging and data protection
 * - Comprehensive session management with JWT handling and automatic refresh
 * - Permission validation with constraint evaluation and offline-capable authorization
 * - Seamless online/offline authentication transitions with intelligent sync coordination
 * 
 * Architecture:
 * - AuthService: Core authentication service for user login, logout, and credential management
 * - PermissionService: RBAC service with educational role hierarchy and constraint validation
 * - SessionService: Session management with JWT handling and localized permission validation
 * - Circular dependency prevention through IndexedDBService integration for audit logging
 * - Localized permission validation in SessionService to eliminate service dependencies
 * 
 * @fileoverview Centralized authentication module for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// =============================================================================
// AUTHENTICATION SERVICE EXPORTS
// =============================================================================

/**
 * Core authentication service class providing comprehensive authentication,
 * authorization, and session management for educational PWA with offline-first capabilities
 */
export { 
  AuthService,
  getAuthServiceInstance
} from './authService';

/**
 * Primary user authentication function with educational credentials, MFA handling,
 * and session creation for school management system users
 */
export { login } from './authService';

/**
 * User logout function with comprehensive cleanup, audit logging,
 * and multi-device session termination for secure authentication management
 */
export { logout } from './authService';

/**
 * JWT token refresh function with automatic renewal and educational context
 * preservation for uninterrupted system operations
 */
export { refreshToken } from './authService';

/**
 * Current user retrieval function with educational context and role-specific
 * data access based on hierarchical permissions
 */
export { getCurrentUser } from './authService';

/**
 * Authentication status checking function with session validation and
 * educational context awareness for secure access control
 */
export { isAuthenticated } from './authService';

/**
 * Permission checking function with RBAC evaluation and educational context
 * validation for resource access control
 */
export { hasPermission } from './authService';

/**
 * MFA challenge initiation function with educational security compliance
 * and method selection (SMS, Email, Security Questions)
 */
export { initiateMfa } from './authService';

/**
 * MFA verification function with device trust management and secure
 * session establishment for enhanced educational security
 */
export { verifyMfa } from './authService';

/**
 * Password change function with validation, security policy compliance,
 * and educational audit logging for credential management
 */
export { changePassword } from './authService';

/**
 * Authentication token retrieval function with automatic refresh and
 * validity verification for secure API requests
 */
export { getAuthToken } from './authService';

// =============================================================================
// PERMISSION SERVICE EXPORTS
// =============================================================================

/**
 * Comprehensive permission service for educational RBAC with offline-first
 * capabilities, FERPA/COPPA compliance, and IndexedDBService integration
 * for audit logging to eliminate circular dependencies
 */
export { 
  PermissionService,
  getPermissionServiceInstance
} from './permissionService';

/**
 * Check if user has any of multiple permissions for flexible access control
 * in educational environments with role hierarchy evaluation
 */
export { hasAnyPermission } from './permissionService';

/**
 * Resource-specific access validation with educational constraints and compliance
 * using IndexedDBService audit logging for comprehensive security tracking
 */
export { checkResourceAccess } from './permissionService';

/**
 * Retrieve comprehensive user permission set with educational role hierarchy
 * and inheritance resolution for complete access control visibility
 */
export { getUserPermissions } from './permissionService';

/**
 * Get all permissions for specific educational role with inheritance resolution
 * and hierarchical permission mapping for role management
 */
export { getRolePermissions } from './permissionService';

/**
 * Comprehensive constraint validation for educational permission contexts
 * with time-based, resource-specific, and separation of duties validation
 */
export { validateConstraints } from './permissionService';

/**
 * Cache management function for performance optimization and security
 * with IndexedDBService audit logging for permission system maintenance
 */
export { clearPermissionCache } from './permissionService';

/**
 * Preload permissions for offline-first operations with educational context
 * and IndexedDBService audit logging for seamless offline functionality
 */
export { preloadUserPermissions } from './permissionService';

// =============================================================================
// SESSION SERVICE EXPORTS
// =============================================================================

/**
 * Comprehensive session management service for offline-first educational
 * authentication with JWT handling, localized RBAC validation, and
 * FERPA-compliant audit logging
 */
export { 
  SessionService,
  getSessionServiceInstance
} from './sessionService';

/**
 * Standalone function for creating authenticated sessions with educational
 * context and encrypted storage for secure session establishment
 */
export { createSession } from './sessionService';

/**
 * Standalone function for retrieving and validating current active session
 * with comprehensive session integrity and educational context validation
 */
export { getCurrentSession } from './sessionService';

/**
 * Standalone function for comprehensive session validation with educational
 * security compliance and offline-first session integrity checking
 */
export { validateSession } from './sessionService';

/**
 * Standalone function for secure session termination with audit logging
 * and comprehensive cleanup for proper session lifecycle management
 */
export { terminateSession } from './sessionService';

/**
 * Standalone function for session maintenance and expired session cleanup
 * with automated housekeeping for optimal session storage management
 */
export { cleanupExpiredSessions } from './sessionService';

// =============================================================================
// ADDITIONAL SESSION UTILITIES
// =============================================================================

/**
 * Session-specific permission validation functions that use localized
 * role matrix to eliminate circular dependencies with PermissionService
 */
export { 
  validateUserPermissions,
  hasSessionPermission,
  refreshUserPermissions
} from './sessionService';

// =============================================================================
// TYPE EXPORTS FOR EXTERNAL CONSUMPTION
// =============================================================================

/**
 * Core authentication types for external integration and type safety
 */
export type {
  AuthUser,
  AuthToken,
  LoginCredentials,
  AuthResult,
  MfaMethod,
  MfaVerification,
  PasswordChangeRequest,
  AuditAction
} from '../../types/auth';

// =============================================================================
// UNIFIED AUTHENTICATION FACADE
// =============================================================================

/**
 * Unified authentication facade providing simplified access to core authentication
 * functionality with educational context awareness and offline-first capabilities.
 * 
 * This facade provides a simplified API surface for common authentication operations
 * while maintaining access to the full feature set through individual service exports.
 * Designed specifically for educational environments with FERPA/COPPA compliance.
 * 
 * @example
 * ```typescript
 * import { AuthenticationFacade } from '@/services/auth';
 * 
 * // Initialize authentication system
 * const auth = new AuthenticationFacade();
 * await auth.initialize();
 * 
 * // Authenticate user with educational credentials
 * const result = await auth.authenticateUser({
 *   email: 'teacher@school.edu',
 *   password: 'securePassword',
 *   schoolId: 'school-123'
 * });
 * 
 * // Check user permissions for educational resources
 * const canAccessGrades = await auth.hasPermission('grades', 'read', {
 *   classId: 'class-456'
 * });
 * 
 * // Get current user with educational context
 * const currentUser = await auth.getCurrentUser();
 * ```
 */
export class AuthenticationFacade {
  private authService: AuthService;
  private permissionService: PermissionService;
  private sessionService: SessionService;
  private isInitialized: boolean = false;

  /**
   * Initialize the authentication facade with all dependent services
   */
  constructor() {
    // Import service classes - version comments for third-party dependencies
    this.authService = new AuthService(); // Internal service
    this.permissionService = new PermissionService(); // Internal service  
    this.sessionService = new SessionService(); // Internal service
  }

  /**
   * Initialize all authentication services and restore previous session
   * 
   * @returns Promise that resolves when initialization is complete
   */
  async initialize(): Promise<void> {
    try {
      // Initialize dependent services in correct order
      await this.sessionService.initialize();
      await this.permissionService.initialize();
      await this.authService.initialize();

      this.isInitialized = true;
      console.log('AuthenticationFacade initialized successfully');
    } catch (error) {
      console.error('Failed to initialize AuthenticationFacade:', error);
      throw new Error(`Authentication system initialization failed: ${(error as Error).message}`);
    }
  }

  /**
   * Authenticate user with educational credentials and context
   * 
   * @param credentials - User login credentials with educational context
   * @param options - Authentication options including MFA preferences
   * @returns Promise resolving to authentication result
   */
  async authenticateUser(
    credentials: LoginCredentials,
    options: { skipMfa?: boolean } = {}
  ): Promise<AuthResult> {
    this.ensureInitialized();
    return await this.authService.authenticateUser(credentials, options);
  }

  /**
   * Terminate user session with comprehensive cleanup
   * 
   * @param options - Logout options including multi-device termination
   * @returns Promise that resolves when logout is complete
   */
  async logout(options: { clearAllDevices?: boolean; reason?: string } = {}): Promise<void> {
    this.ensureInitialized();
    return await this.authService.terminateSession(options);
  }

  /**
   * Check if user is currently authenticated with valid session
   * 
   * @returns Promise resolving to true if authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    this.ensureInitialized();
    return await this.authService.validateSession();
  }

  /**
   * Get current authenticated user with educational context
   * 
   * @returns Promise resolving to current user or null if not authenticated
   */
  async getCurrentUser(): Promise<AuthUser | null> {
    this.ensureInitialized();
    return await getCurrentUser();
  }

  /**
   * Check user permission for educational resources with RBAC evaluation
   * 
   * @param resource - Resource identifier to check permission for
   * @param action - Action to perform on the resource
   * @param context - Additional context for permission evaluation
   * @returns Promise resolving to true if user has permission
   */
  async hasPermission(
    resource: string,
    action: string,
    context: Record<string, any> = {}
  ): Promise<boolean> {
    this.ensureInitialized();
    return await hasPermission(resource, action, context);
  }

  /**
   * Get comprehensive authentication state for application state management
   * 
   * @returns Promise resolving to complete authentication state
   */
  async getAuthenticationState(): Promise<{
    user: AuthUser | null;
    token: AuthToken | null;
    isAuthenticated: boolean;
    sessionValid: boolean;
    offlineCapable: boolean;
  }> {
    this.ensureInitialized();
    return await this.authService.getAuthenticationState();
  }

  /**
   * Preload user permissions for offline-first operations
   * 
   * @param userId - User ID to preload permissions for
   * @returns Promise resolving when permissions are preloaded
   */
  async preloadUserPermissions(userId: string): Promise<void> {
    this.ensureInitialized();
    await preloadUserPermissions(userId);
  }

  /**
   * Clean up authentication facade resources
   * 
   * @returns Promise that resolves when cleanup is complete
   */
  async dispose(): Promise<void> {
    try {
      if (this.authService?.dispose) {
        await this.authService.dispose();
      }
      if (this.permissionService?.dispose) {
        await this.permissionService.dispose();
      }
      if (this.sessionService?.dispose) {
        await this.sessionService.dispose();
      }

      this.isInitialized = false;
      console.log('AuthenticationFacade disposed successfully');
    } catch (error) {
      console.error('Error disposing AuthenticationFacade:', error);
    }
  }

  /**
   * Ensure the facade is properly initialized before operations
   * 
   * @private
   */
  private ensureInitialized(): void {
    if (!this.isInitialized) {
      throw new Error('AuthenticationFacade must be initialized before use. Call initialize() first.');
    }
  }
}

// =============================================================================
// DEFAULT FACADE INSTANCE
// =============================================================================

/**
 * Default authentication facade instance for convenient access throughout the application.
 * Provides a singleton pattern for consistent authentication state management.
 * 
 * @example
 * ```typescript
 * import { defaultAuthFacade } from '@/services/auth';
 * 
 * // Initialize once in your application bootstrap
 * await defaultAuthFacade.initialize();
 * 
 * // Use throughout your application
 * const isAuth = await defaultAuthFacade.isAuthenticated();
 * ```
 */
export const defaultAuthFacade = new AuthenticationFacade();

// =============================================================================
// CONVENIENCE RE-EXPORTS
// =============================================================================

/**
 * Convenience re-exports for backward compatibility and simplified imports.
 * These exports provide direct access to commonly used functionality.
 */

// Core authentication functions with educational context
export { login as authenticateUser } from './authService';
export { logout as signOut } from './authService';
export { isAuthenticated as checkAuthStatus } from './authService';

// Permission checking functions with educational RBAC
export { hasPermission as checkPermission } from './authService';
export { hasAnyPermission as checkAnyPermission } from './permissionService';

// Session management functions with offline-first capabilities
export { validateSession as checkSession } from './sessionService';
export { getCurrentSession as getActiveSession } from './sessionService';

// =============================================================================
// MODULE METADATA
// =============================================================================

/**
 * Authentication module metadata for debugging and introspection
 */
export const AUTH_MODULE_INFO = {
  name: 'Authentication Services Module',
  version: '1.0.0',
  description: 'Unified authentication API for offline-first educational PWA',
  features: [
    'Offline-first authentication with 30-day capability',
    'Role-based access control for educational hierarchies', 
    'Multi-factor authentication with multiple methods',
    'FERPA/COPPA compliant audit logging',
    'JWT session management with automatic refresh',
    'Comprehensive permission validation with constraints',
    'Seamless online/offline transitions',
    'IndexedDBService integration for audit logging'
  ],
  services: {
    authService: 'Core authentication and credential management',
    permissionService: 'RBAC with educational role hierarchy',
    sessionService: 'JWT session management with localized validation'
  },
  compliance: ['FERPA', 'COPPA', 'Educational Data Privacy'],
  architecture: 'Offline-first PWA with circular dependency prevention'
} as const;

/**
 * Export module info for external introspection and debugging
 */
export { AUTH_MODULE_INFO as moduleInfo };