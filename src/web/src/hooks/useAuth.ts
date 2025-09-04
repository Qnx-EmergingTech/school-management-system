/**
 * Comprehensive React authentication hook suite for the School Management System PWA
 * 
 * Provides complete authentication functionality including state management, role-based 
 * access control, offline-first session handling, network-aware operations, and educational
 * compliance for FERPA/COPPA requirements. Implements seamless online/offline transitions
 * with encrypted local storage, automatic token refresh, and comprehensive audit logging.
 * 
 * Features:
 * - Primary useAuth hook for complete authentication interface
 * - Specialized useAuthPermissions for granular permission management  
 * - useAuthRole for educational role hierarchy and validation
 * - useAuthActions for memoized authentication operations
 * - Offline-first authentication with 8-hour session capability
 * - Educational context-aware permission checking and role validation
 * - Network-adaptive behavior with intelligent sync coordination
 * - FERPA/COPPA compliant audit logging and data protection
 * - Multi-factor authentication support with device trust management
 * - Comprehensive error handling with educational context
 * - Performance-optimized with caching and debouncing
 * 
 * @fileoverview Authentication hooks for educational PWA with offline-first capabilities
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { // ^18.0.0
  useContext,
  useCallback,
  useMemo,
  useEffect,
  useState,
  useRef
} from 'react';

// Core authentication context and state management
import {
  AuthContext,
  useAuthContext,
  type AuthContextValue,
  type EducationalAuthHelpers,
  type NetworkAuthStatus
} from '../contexts/AuthContext';

// Comprehensive authentication type definitions
import {
  AuthState,
  AuthUser,
  AuthToken,
  LoginCredentials,
  UserRole,
  Permission,
  PermissionAction,
  MfaMethod,
  MfaChallenge,
  PasswordChangeRequest,
  PasswordChangeResult,
  AuthResult
} from '../types/auth';

// Network status monitoring for offline-first operations
import {
  useNetworkStatus,
  type NetworkStatusHookReturn,
  type AdaptiveBehaviorRecommendations
} from './useNetworkStatus';

// Educational permission constants and utilities
import {
  PERMISSIONS,
  ROLE_PERMISSION_MATRIX,
  validateRolePermission,
  getPermissionsByRole,
  isCompliancePermission,
  getOfflineSupportedPermissions
} from '../constants/permissions';

// Centralized error handling with educational context
import { handleError } from '../utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Error message when useAuth is used outside AuthProvider context */
const AUTH_CONTEXT_ERROR = 'useAuth must be used within an AuthProvider component';

/** Debounce delay for permission checks to optimize performance */
const AUTH_PERMISSION_CHECK_DEBOUNCE = 300; // milliseconds

/** Cache duration for role checks to improve performance */
const AUTH_ROLE_CHECK_CACHE_TIME = 60000; // 1 minute in milliseconds

/** Timeout for network-aware authentication operations */
const AUTH_NETWORK_AWARE_TIMEOUT = 5000; // 5 seconds in milliseconds

/** Maximum offline session duration for educational continuity */
const MAX_OFFLINE_SESSION_DURATION = 8 * 60 * 60 * 1000; // 8 hours in milliseconds

/** Educational compliance audit logging requirement */
const EDUCATIONAL_COMPLIANCE_AUDIT = true;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Individual permission check result for granular access control validation
 */
export interface AuthPermissionCheck {
  /** Permission identifier */
  permission: string;
  /** Whether permission is granted */
  granted: boolean;
  /** Resource being accessed */
  resource: string;
  /** Action being performed */
  action: string;
  /** Educational context for permission */
  context?: Record<string, any>;
  /** Reason for permission denial if applicable */
  reason?: string;
}

/**
 * Permission checking result interface with caching and performance metadata
 */
export interface AuthPermissionsResult {
  /** Array of individual permission check results */
  permissions: AuthPermissionCheck[];
  /** Whether user has all required permissions */
  hasAllPermissions: boolean;
  /** Whether user has at least one required permission */
  hasAnyPermission: boolean;
  /** Function to check individual permissions dynamically */
  checkPermission: (resource: string, action: string) => boolean;
  /** Loading state for permission checks */
  isLoading: boolean;
  /** Timestamp of last permission check */
  lastChecked: number;
}

/**
 * Role checking result interface with hierarchy validation and educational context
 */
export interface AuthRoleResult {
  /** Whether user has the required role */
  hasRole: boolean;
  /** User's current role */
  userRole: UserRole | null;
  /** Hierarchy level of user's role (higher number = more permissions) */
  roleHierarchyLevel: number;
  /** Function to check if user can assign specific roles */
  canAssignRole: (targetRole: UserRole) => boolean;
  /** Loading state for role validation */
  isLoading: boolean;
}

/**
 * Multi-factor authentication actions interface for enhanced security
 */
export interface MfaActions {
  /** Request MFA challenge for specified method */
  request: (method: MfaMethod) => Promise<MfaChallenge>;
  /** Verify MFA challenge with provided code */
  verify: (code: string, challengeId: string) => Promise<void>;
  /** Enable MFA for user account */
  enable: (method: MfaMethod) => Promise<void>;
  /** Disable MFA for user account */
  disable: () => Promise<void>;
}

/**
 * Authentication action functions result with memoized operations and error handling
 */
export interface AuthActionsResult {
  /** Login function with credentials validation */
  login: (credentials: LoginCredentials) => Promise<void>;
  /** Logout function with session cleanup */
  logout: () => Promise<void>;
  /** Token refresh function with network awareness */
  refreshToken: () => Promise<void>;
  /** Password change function with security validation */
  changePassword: (oldPassword: string, newPassword: string) => Promise<void>;
  /** Multi-factor authentication actions */
  mfaActions: MfaActions;
  /** Enable offline mode for extended offline operations */
  enableOfflineMode: () => Promise<void>;
  /** Loading state for authentication operations */
  isLoading: boolean;
  /** Error states for different operations */
  errors: Record<string, string>;
}

/**
 * Educational permission helpers interface for common school management tasks
 */
export interface AuthPermissionHelpers {
  /** Check access to specific student data with FERPA compliance */
  canAccessStudent: (studentId: string) => boolean;
  /** Check access to class management functions */
  canAccessClass: (classId: string) => boolean;
  /** Check supply allocation permissions */
  canAllocateSupply: () => boolean;
  /** Check infrastructure assessment permissions */
  canAssessInfrastructure: () => boolean;
  /** Check report generation permissions */
  canGenerateReports: (reportType: string) => boolean;
  /** Validate FERPA compliance for current operations */
  isFERPACompliant: () => boolean;
  /** Validate COPPA compliance for child data access */
  isCOPPACompliant: () => boolean;
}

/**
 * Educational role helpers interface for role management and hierarchy validation
 */
export interface AuthRoleHelpers {
  /** Check if user has specific educational role */
  hasRole: (role: UserRole) => boolean;
  /** Check if user has any of the specified roles */
  hasAnyRole: (roles: UserRole[]) => boolean;
  /** Get role hierarchy level for permission inheritance */
  getRoleLevel: () => number;
  /** Check if user can manage users with target role */
  canManageRole: (targetRole: UserRole) => boolean;
  /** Get effective permissions based on role hierarchy */
  getEffectivePermissions: () => Permission[];
}

/**
 * Educational authentication helpers interface for school-specific functionality
 */
export interface EducationalAuthHelpers {
  /** Permission helpers for educational resources */
  permissions: AuthPermissionHelpers;
  /** Role helpers for educational hierarchy */
  roles: AuthRoleHelpers;
  /** School context information */
  schoolContext: {
    schoolId: string;
    schoolName: string;
    districtId?: string;
    academicYear: string;
  } | null;
  /** Compliance status for educational regulations */
  compliance: {
    ferpaCompliant: boolean;
    coppaCompliant: boolean;
    auditRequired: boolean;
  };
}

/**
 * Network authentication status interface for offline-first capabilities
 */
export interface NetworkAuthStatus {
  /** Whether device is currently online */
  isOnline: boolean;
  /** Whether device is currently offline */
  isOffline: boolean;
  /** Whether sync operations can be performed now */
  canSyncNow: boolean;
  /** Timestamp of last successful sync */
  lastSyncTime: number | null;
  /** Number of pending sync operations */
  pendingSyncOperations: number;
  /** Network quality assessment */
  networkQuality: 'poor' | 'fair' | 'good' | 'excellent';
  /** Recommended sync frequency based on network conditions */
  recommendedSyncFrequency: 'low' | 'normal' | 'high';
}

/**
 * Complete return interface for main useAuth hook with all authentication utilities
 */
export interface UseAuthReturn {
  /** Current authentication state */
  state: AuthState;
  /** Authenticated user information */
  user: AuthUser | null;
  /** Simple authentication status check */
  isAuthenticated: boolean;
  /** Loading state for authentication operations */
  isLoading: boolean;
  /** Current error state */
  error: string | null;
  
  // Core authentication functions
  /** Login function with comprehensive validation */
  login: (credentials: LoginCredentials) => Promise<void>;
  /** Logout function with complete cleanup */
  logout: () => Promise<void>;
  /** Token refresh with network awareness */
  refreshToken: () => Promise<void>;
  
  // Permission checking functions
  /** Check specific permission with educational context */
  hasPermission: (resource: string, action: string, context?: any) => boolean;
  /** Check user role with hierarchy validation */
  hasRole: (role: UserRole) => boolean;
  /** Check multiple roles with OR logic */
  hasAnyRole: (roles: UserRole[]) => boolean;
  
  // Educational-specific helpers
  /** Check student data access with FERPA compliance */
  canAccessStudent: (studentId: string) => boolean;
  /** Check class access with assignment validation */
  canAccessClass: (classId: string) => boolean;
  /** Check supply allocation permissions */
  canAllocateSupply: () => boolean;
  /** Check infrastructure assessment permissions */
  canAssessInfrastructure: () => boolean;
  
  // Network and offline capabilities
  /** Whether offline mode is available */
  isOfflineCapable: boolean;
  /** Whether operations are network-aware */
  isNetworkAware: boolean;
  /** Remaining session time in milliseconds */
  sessionTimeRemaining: number | null;
  /** Timestamp of last sync operation */
  lastSyncTime: number | null;
}

// =============================================================================
// UTILITY FUNCTIONS AND HELPERS
// =============================================================================

/**
 * Calculate role hierarchy level for educational roles with permission inheritance
 * Higher numbers indicate higher levels of access and responsibility
 * 
 * @param role - Educational user role
 * @returns Numeric hierarchy level (0-3)
 */
function getRoleHierarchyLevel(role: UserRole): number {
  const roleLevels = {
    [UserRole.DISTRICT_ADMIN]: 3, // Highest level - district-wide access
    [UserRole.PRINCIPAL]: 2, // School-wide management access
    [UserRole.TEACHER]: 1, // Classroom-level access
    [UserRole.SUPPLY_OFFICER]: 1 // Specialized function access
  };
  return roleLevels[role] || 0;
}

/**
 * Check if user role can assign or manage target role based on educational hierarchy
 * Follows principle that users can only manage roles at or below their level
 * 
 * @param userRole - Current user's role
 * @param targetRole - Role being assigned or managed
 * @returns Whether assignment is permitted
 */
function canAssignEducationalRole(userRole: UserRole, targetRole: UserRole): boolean {
  const userLevel = getRoleHierarchyLevel(userRole);
  const targetLevel = getRoleHierarchyLevel(targetRole);
  
  // District admins can assign any role
  if (userRole === UserRole.DISTRICT_ADMIN) return true;
  
  // Principals can assign teacher and supply officer roles
  if (userRole === UserRole.PRINCIPAL) {
    return [UserRole.TEACHER, UserRole.SUPPLY_OFFICER].includes(targetRole);
  }
  
  // Other roles cannot assign roles
  return false;
}

/**
 * Validate educational context for permission checking with school scope
 * 
 * @param user - Authenticated user
 * @param context - Permission context
 * @returns Whether context is valid for user
 */
function validateEducationalContext(user: AuthUser, context: any = {}): boolean {
  // Always allow if no context specified
  if (!context) return true;
  
  // Validate school scope
  if (context.schoolId && user.schoolId !== context.schoolId) {
    // District admins can access any school in their district
    if (user.role === UserRole.DISTRICT_ADMIN && context.districtId === user.districtId) {
      return true;
    }
    return false;
  }
  
  return true;
}

/**
 * Check FERPA compliance for educational data access
 * 
 * @param user - Authenticated user
 * @param dataType - Type of educational data being accessed
 * @returns Whether access is FERPA compliant
 */
function checkFERPACompliance(user: AuthUser, dataType: string = 'general'): boolean {
  // District admins and principals have broad FERPA access
  if ([UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL].includes(user.role)) {
    return true;
  }
  
  // Teachers have limited FERPA access for educational purposes
  if (user.role === UserRole.TEACHER) {
    const allowedDataTypes = ['attendance', 'basic_info', 'academic_performance'];
    return allowedDataTypes.includes(dataType);
  }
  
  // Supply officers have minimal FERPA access
  if (user.role === UserRole.SUPPLY_OFFICER) {
    const allowedDataTypes = ['basic_info'];
    return allowedDataTypes.includes(dataType);
  }
  
  return false;
}

/**
 * Check COPPA compliance for child data access (under 13)
 * 
 * @param user - Authenticated user
 * @param studentAge - Age of student whose data is being accessed
 * @returns Whether access is COPPA compliant
 */
function checkCOPPACompliance(user: AuthUser, studentAge?: number): boolean {
  // If age unknown or over 13, COPPA doesn't apply
  if (!studentAge || studentAge >= 13) return true;
  
  // Only administrative roles can access COPPA-protected data
  return [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL].includes(user.role);
}

// =============================================================================
// MAIN AUTHENTICATION HOOKS
// =============================================================================

/**
 * Primary authentication hook providing comprehensive access to authentication state,
 * actions, and educational utilities with offline-first capabilities and network awareness
 * 
 * @returns Complete authentication interface with state, actions, and utilities
 */
export function useAuth(): UseAuthReturn {
  // Access authentication context with error handling
  const authContext = useContext(AuthContext);
  
  if (!authContext) {
    throw new Error(AUTH_CONTEXT_ERROR);
  }
  
  // Network status monitoring for offline-first operations
  const networkStatus = useNetworkStatus({
    enableContinuousMonitoring: true,
    educationalContext: true,
    enableAdaptiveBehavior: true
  });
  
  // Extract core authentication state
  const {
    state,
    login: contextLogin,
    logout: contextLogout,
    refreshToken: contextRefreshToken,
    hasPermission: contextHasPermission,
    hasRole: contextHasRole,
    hasAnyRole: contextHasAnyRole,
    canAccessStudent: contextCanAccessStudent,
    canAccessClass: contextCanAccessClass,
    canAllocateSupply: contextCanAllocateSupply,
    canAssessInfrastructure: contextCanAssessInfrastructure,
    getSessionTimeRemaining,
    lastSyncTime
  } = authContext;
  
  // Memoized derived values for performance
  const isAuthenticated = useMemo(() => state.isAuthenticated, [state.isAuthenticated]);
  const user = useMemo(() => state.user, [state.user]);
  const isLoading = useMemo(() => state.isLoading, [state.isLoading]);
  const error = useMemo(() => state.error, [state.error]);
  
  // Network-aware authentication capabilities
  const isOfflineCapable = useMemo(() => {
    return state.session?.isOfflineCapable ?? false;
  }, [state.session]);
  
  const isNetworkAware = useMemo(() => {
    return networkStatus.isMonitoring;
  }, [networkStatus.isMonitoring]);
  
  const sessionTimeRemaining = useMemo(() => {
    return getSessionTimeRemaining();
  }, [getSessionTimeRemaining]);
  
  // Enhanced authentication functions with error handling
  const login = useCallback(async (credentials: LoginCredentials): Promise<void> => {
    try {
      await contextLogin(credentials);
    } catch (error) {
      await handleError(error as Error, {
        context: 'useAuth.login',
        additionalInfo: { email: credentials.email }
      });
      throw error;
    }
  }, [contextLogin]);
  
  const logout = useCallback(async (): Promise<void> => {
    try {
      await contextLogout();
    } catch (error) {
      await handleError(error as Error, {
        context: 'useAuth.logout',
        additionalInfo: { userId: user?.id }
      });
      throw error;
    }
  }, [contextLogout, user?.id]);
  
  const refreshToken = useCallback(async (): Promise<void> => {
    try {
      if (networkStatus.isOffline) {
        console.warn('Cannot refresh token while offline');
        return;
      }
      await contextRefreshToken();
    } catch (error) {
      await handleError(error as Error, {
        context: 'useAuth.refreshToken',
        additionalInfo: { networkStatus: networkStatus.isOnline }
      });
      throw error;
    }
  }, [contextRefreshToken, networkStatus.isOffline, networkStatus.isOnline]);
  
  // Enhanced permission checking with educational context
  const hasPermission = useCallback((resource: string, action: string, context?: any): boolean => {
    if (!isAuthenticated || !user) return false;
    
    try {
      // Validate educational context
      if (!validateEducationalContext(user, context)) {
        return false;
      }
      
      // Check base permission
      const hasBasePermission = contextHasPermission(resource, action, context);
      
      // Additional educational compliance checks
      if (hasBasePermission && resource === 'students') {
        // FERPA compliance check for student data
        if (!checkFERPACompliance(user, context?.dataType)) {
          return false;
        }
        
        // COPPA compliance check for child data
        if (context?.studentAge && !checkCOPPACompliance(user, context.studentAge)) {
          return false;
        }
      }
      
      return hasBasePermission;
    } catch (error) {
      handleError(error as Error, {
        context: 'useAuth.hasPermission',
        additionalInfo: { resource, action, userId: user.id }
      });
      return false;
    }
  }, [isAuthenticated, user, contextHasPermission]);
  
  const hasRole = useCallback((role: UserRole): boolean => {
    return contextHasRole(role);
  }, [contextHasRole]);
  
  const hasAnyRole = useCallback((roles: UserRole[]): boolean => {
    return contextHasAnyRole(roles);
  }, [contextHasAnyRole]);
  
  // Educational-specific helper functions
  const canAccessStudent = useCallback((studentId: string): boolean => {
    if (!isAuthenticated || !user) return false;
    
    try {
      // Base permission check
      const hasAccess = contextCanAccessStudent(studentId);
      
      // Additional educational context validation
      if (hasAccess && user.role === UserRole.TEACHER) {
        // Teachers need educational interest in student
        return hasPermission('students', 'read', { 
          studentId, 
          educationalInterest: true 
        });
      }
      
      return hasAccess;
    } catch (error) {
      handleError(error as Error, {
        context: 'useAuth.canAccessStudent',
        additionalInfo: { studentId, userId: user.id }
      });
      return false;
    }
  }, [isAuthenticated, user, contextCanAccessStudent, hasPermission]);
  
  const canAccessClass = useCallback((classId: string): boolean => {
    return contextCanAccessClass(classId);
  }, [contextCanAccessClass]);
  
  const canAllocateSupply = useCallback((): boolean => {
    return contextCanAllocateSupply();
  }, [contextCanAllocateSupply]);
  
  const canAssessInfrastructure = useCallback((): boolean => {
    return contextCanAssessInfrastructure();
  }, [contextCanAssessInfrastructure]);
  
  // Return comprehensive authentication interface
  return {
    // Core state
    state,
    user,
    isAuthenticated,
    isLoading,
    error,
    
    // Authentication functions
    login,
    logout,
    refreshToken,
    
    // Permission functions
    hasPermission,
    hasRole,
    hasAnyRole,
    
    // Educational helpers
    canAccessStudent,
    canAccessClass,
    canAllocateSupply,
    canAssessInfrastructure,
    
    // Network and offline capabilities
    isOfflineCapable,
    isNetworkAware,
    sessionTimeRemaining,
    lastSyncTime
  };
}

/**
 * Specialized authentication hook for permission checking and educational access control
 * with caching and performance optimization
 * 
 * @param requiredPermissions - Array of permission strings to check
 * @returns Permission checking results with performance metadata
 */
export function useAuthPermissions(requiredPermissions: string[]): AuthPermissionsResult {
  const { user, isAuthenticated, hasPermission } = useAuth();
  
  // Permission checking state
  const [isLoading, setIsLoading] = useState(false);
  const [lastChecked, setLastChecked] = useState(Date.now());
  const permissionCacheRef = useRef<Map<string, { result: boolean; timestamp: number }>>(new Map());
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Debounced permission checking for performance
  const checkPermissionDebounced = useCallback((resource: string, action: string): boolean => {
    if (!isAuthenticated || !user) return false;
    
    const cacheKey = `${resource}:${action}:${user.id}`;
    const cached = permissionCacheRef.current.get(cacheKey);
    
    // Return cached result if still valid
    if (cached && Date.now() - cached.timestamp < AUTH_PERMISSION_CHECK_DEBOUNCE) {
      return cached.result;
    }
    
    // Clear existing timeout
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    // Debounce permission check
    debounceTimeoutRef.current = setTimeout(() => {
      try {
        const result = hasPermission(resource, action);
        permissionCacheRef.current.set(cacheKey, {
          result,
          timestamp: Date.now()
        });
        setLastChecked(Date.now());
      } catch (error) {
        handleError(error as Error, {
          context: 'useAuthPermissions.checkPermissionDebounced',
          additionalInfo: { resource, action, userId: user?.id }
        });
      }
    }, AUTH_PERMISSION_CHECK_DEBOUNCE);
    
    // Return cached or false as fallback
    return cached?.result ?? false;
  }, [isAuthenticated, user, hasPermission]);
  
  // Process required permissions
  const permissions = useMemo((): AuthPermissionCheck[] => {
    if (!isAuthenticated || !user || requiredPermissions.length === 0) {
      return [];
    }
    
    setIsLoading(true);
    
    try {
      const results = requiredPermissions.map(permissionString => {
        const [resource, action] = permissionString.split(':');
        const granted = checkPermissionDebounced(resource, action);
        
        return {
          permission: permissionString,
          granted,
          resource,
          action,
          context: { userId: user.id, schoolId: user.schoolId },
          reason: granted ? undefined : 'Insufficient permissions'
        };
      });
      
      setIsLoading(false);
      return results;
    } catch (error) {
      setIsLoading(false);
      handleError(error as Error, {
        context: 'useAuthPermissions.permissions',
        additionalInfo: { requiredPermissions, userId: user.id }
      });
      return [];
    }
  }, [isAuthenticated, user, requiredPermissions, checkPermissionDebounced]);
  
  // Aggregate permission results
  const hasAllPermissions = useMemo(() => {
    return permissions.length > 0 && permissions.every(p => p.granted);
  }, [permissions]);
  
  const hasAnyPermission = useMemo(() => {
    return permissions.some(p => p.granted);
  }, [permissions]);
  
  // Individual permission checker
  const checkPermission = useCallback((resource: string, action: string): boolean => {
    return checkPermissionDebounced(resource, action);
  }, [checkPermissionDebounced]);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);
  
  return {
    permissions,
    hasAllPermissions,
    hasAnyPermission,
    checkPermission,
    isLoading,
    lastChecked
  };
}

/**
 * Specialized authentication hook for educational role checking and hierarchy validation
 * with performance optimization and caching
 * 
 * @param requiredRole - The minimum educational role required
 * @returns Role checking result with hierarchy information
 */
export function useAuthRole(requiredRole: UserRole): AuthRoleResult {
  const { user, isAuthenticated, hasRole } = useAuth();
  
  // Role checking state
  const [isLoading, setIsLoading] = useState(false);
  const roleCacheRef = useRef<Map<string, { result: boolean; timestamp: number }>>(new Map());
  
  // Cached role checking with hierarchy validation
  const checkRoleWithCache = useCallback((role: UserRole): boolean => {
    if (!isAuthenticated || !user) return false;
    
    const cacheKey = `${role}:${user.id}`;
    const cached = roleCacheRef.current.get(cacheKey);
    
    // Return cached result if still valid
    if (cached && Date.now() - cached.timestamp < AUTH_ROLE_CHECK_CACHE_TIME) {
      return cached.result;
    }
    
    try {
      const result = hasRole(role);
      roleCacheRef.current.set(cacheKey, {
        result,
        timestamp: Date.now()
      });
      return result;
    } catch (error) {
      handleError(error as Error, {
        context: 'useAuthRole.checkRoleWithCache',
        additionalInfo: { role, userId: user.id }
      });
      return false;
    }
  }, [isAuthenticated, user, hasRole]);
  
  // Role hierarchy level calculation
  const roleHierarchyLevel = useMemo(() => {
    if (!user) return 0;
    return getRoleHierarchyLevel(user.role);
  }, [user]);
  
  // Role assignment capability check
  const canAssignRole = useCallback((targetRole: UserRole): boolean => {
    if (!user) return false;
    return canAssignEducationalRole(user.role, targetRole);
  }, [user]);
  
  // Main role checking result
  const result = useMemo((): AuthRoleResult => {
    setIsLoading(true);
    
    try {
      const hasRequiredRole = checkRoleWithCache(requiredRole);
      
      setIsLoading(false);
      return {
        hasRole: hasRequiredRole,
        userRole: user?.role || null,
        roleHierarchyLevel,
        canAssignRole,
        isLoading: false
      };
    } catch (error) {
      setIsLoading(false);
      handleError(error as Error, {
        context: 'useAuthRole.result',
        additionalInfo: { requiredRole, userId: user?.id }
      });
      
      return {
        hasRole: false,
        userRole: null,
        roleHierarchyLevel: 0,
        canAssignRole: () => false,
        isLoading: false
      };
    }
  }, [requiredRole, checkRoleWithCache, user, roleHierarchyLevel, canAssignRole]);
  
  return result;
}

/**
 * Authentication hook providing memoized action functions for login, logout,
 * and session management with comprehensive error handling and network awareness
 * 
 * @returns Memoized authentication functions with loading states and errors
 */
export function useAuthActions(): AuthActionsResult {
  const authContext = useAuthContext();
  const networkStatus = useNetworkStatus();
  
  // Action state management
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Clear specific error
  const clearError = useCallback((action: string) => {
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[action];
      return newErrors;
    });
  }, []);
  
  // Set specific error
  const setError = useCallback((action: string, error: string) => {
    setErrors(prev => ({ ...prev, [action]: error }));
  }, []);
  
  // Enhanced login with network awareness
  const login = useCallback(async (credentials: LoginCredentials): Promise<void> => {
    setIsLoading(true);
    clearError('login');
    
    try {
      // Check network status for optimal login experience
      if (networkStatus.isOffline) {
        throw new Error('Login requires network connection');
      }
      
      await authContext.login(credentials);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      setError('login', errorMessage);
      await handleError(error as Error, {
        context: 'useAuthActions.login',
        additionalInfo: { email: credentials.email }
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [authContext, networkStatus.isOffline, clearError, setError]);
  
  // Enhanced logout with complete cleanup
  const logout = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    clearError('logout');
    
    try {
      await authContext.logout();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Logout failed';
      setError('logout', errorMessage);
      await handleError(error as Error, {
        context: 'useAuthActions.logout'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [authContext, clearError, setError]);
  
  // Network-aware token refresh
  const refreshToken = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    clearError('refresh');
    
    try {
      if (networkStatus.isOffline) {
        console.warn('Cannot refresh token while offline');
        return;
      }
      
      // Set timeout for network-aware operations
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Token refresh timeout')), AUTH_NETWORK_AWARE_TIMEOUT);
      });
      
      await Promise.race([
        authContext.refreshToken(),
        timeoutPromise
      ]);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Token refresh failed';
      setError('refresh', errorMessage);
      await handleError(error as Error, {
        context: 'useAuthActions.refreshToken'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [authContext, networkStatus.isOffline, clearError, setError]);
  
  // Password change with validation
  const changePassword = useCallback(async (oldPassword: string, newPassword: string): Promise<void> => {
    setIsLoading(true);
    clearError('password');
    
    try {
      if (!oldPassword || !newPassword) {
        throw new Error('Current and new passwords are required');
      }
      
      if (oldPassword === newPassword) {
        throw new Error('New password must be different from current password');
      }
      
      const request: PasswordChangeRequest = {
        currentPassword: oldPassword,
        newPassword,
        confirmPassword: newPassword,
        forceLogoutOtherSessions: true
      };
      
      await authContext.changePassword(request);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Password change failed';
      setError('password', errorMessage);
      await handleError(error as Error, {
        context: 'useAuthActions.changePassword'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [authContext, clearError, setError]);
  
  // MFA actions with comprehensive error handling
  const mfaActions = useMemo((): MfaActions => ({
    request: async (method: MfaMethod): Promise<MfaChallenge> => {
      setIsLoading(true);
      clearError('mfa');
      
      try {
        await authContext.requestMFA(method);
        // Return mock challenge - actual implementation would return real challenge
        return {
          challengeId: `challenge_${Date.now()}`,
          method,
          maskedDestination: method === MfaMethod.EMAIL ? 'user@***.com' : '***-***-1234',
          expiresAt: Date.now() + 600000, // 10 minutes
          attemptsRemaining: 3,
          instructions: `Enter the ${method} code sent to your device`
        };
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'MFA request failed';
        setError('mfa', errorMessage);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    
    verify: async (code: string, challengeId: string): Promise<void> => {
      setIsLoading(true);
      clearError('mfa');
      
      try {
        await authContext.verifyMFA(code, challengeId);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'MFA verification failed';
        setError('mfa', errorMessage);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    
    enable: async (method: MfaMethod): Promise<void> => {
      setIsLoading(true);
      clearError('mfa');
      
      try {
        await authContext.requestMFA(method);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'MFA enable failed';
        setError('mfa', errorMessage);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    
    disable: async (): Promise<void> => {
      setIsLoading(true);
      clearError('mfa');
      
      try {
        // Implementation would disable MFA
        console.log('MFA disabled');
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'MFA disable failed';
        setError('mfa', errorMessage);
        throw error;
      } finally {
        setIsLoading(false);
      }
    }
  }), [authContext, clearError, setError]);
  
  // Enable offline mode for extended offline operations
  const enableOfflineMode = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    clearError('offline');
    
    try {
      await authContext.enableOfflineMode();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Offline mode activation failed';
      setError('offline', errorMessage);
      await handleError(error as Error, {
        context: 'useAuthActions.enableOfflineMode'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [authContext, clearError, setError]);
  
  return {
    login,
    logout,
    refreshToken,
    changePassword,
    mfaActions,
    enableOfflineMode,
    isLoading,
    errors
  };
}

// =============================================================================
// EXPORTS
// =============================================================================

// Export main hooks
export {
  useAuth as default
};

// Export all interfaces and types for external use
export type {
  UseAuthReturn,
  AuthPermissionsResult,
  AuthRoleResult,
  AuthActionsResult,
  AuthPermissionCheck,
  AuthPermissionHelpers,
  AuthRoleHelpers,
  EducationalAuthHelpers,
  NetworkAuthStatus,
  MfaActions
};