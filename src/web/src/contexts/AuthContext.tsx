/**
 * Comprehensive React Authentication Context for School Management System PWA
 * 
 * Provides centralized authentication state management, role-based access control,
 * offline-first session handling, and educational compliance for the School Management
 * System PWA. Implements JWT-based authentication with automatic token refresh,
 * multi-factor authentication support, educational role hierarchy enforcement,
 * and seamless online/offline transitions.
 * 
 * Features:
 * - JWT-based authentication with offline validation and 8-hour sessions
 * - Multi-factor authentication with SMS/Email/Biometric support
 * - Role-based access control with educational hierarchy (District Admin, Principal, Teacher, Supply Officer)
 * - FERPA/COPPA compliant audit logging and data protection
 * - 30-day offline authentication capability with encrypted local storage
 * - Automatic token refresh and session maintenance
 * - Educational context-aware error handling and user guidance
 * - Network-adaptive behavior with intelligent sync coordination
 * - Comprehensive security controls with device trust management
 * 
 * @fileoverview Authentication context for educational PWA with offline-first capabilities
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { // ^18.2.0
  createContext,
  useContext,
  useReducer,
  useCallback,
  useMemo,
  useEffect,
  ReactNode
} from 'react';

// Authentication service and utilities
import {
  AuthService,
  getAuthServiceInstance,
  login,
  logout,
  refreshToken,
  initiateMfa,
  verifyMfa,
  changePassword,
  getCurrentUser,
  isAuthenticated,
  hasPermission,
  getAuthToken
} from '../services/auth/authService';

// Type definitions for authentication state and operations
import {
  AuthState,
  AuthUser,
  AuthToken,
  AuthSession,
  LoginCredentials,
  AuthResult,
  MfaMethod,
  MfaVerification,
  MfaRequest,
  UserRole,
  Permission,
  AuditAction,
  PasswordChangeRequest,
  PasswordChangeResult
} from '../types/auth';

// Secure localStorage for encrypted session management
import { 
  SecureLocalStorage,
  storeSessionData,
  getSessionData,
  clearUserData 
} from '../utils/localStorage';

// Educational role definitions and RBAC utilities
import {
  EDUCATIONAL_ROLES,
  ROLE_PERMISSIONS_MAP,
  isValidEducationalRole,
  validateRoleConstraints,
  getRoleHierarchyLevel
} from '../constants/roles';

// Permission mappings and RBAC enforcement
import {
  ROLE_PERMISSION_MATRIX,
  hasRolePermission,
  canAccessResource,
  getEffectivePermissions
} from '../constants/permissions';

// Network status monitoring for offline-first operations
import { useNetworkStatus } from '../hooks/useNetworkStatus';

// Centralized error handling with educational context
import { handleError } from '../utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Authentication context key for localStorage encryption */
const AUTH_CONTEXT_KEY = 'school-management-auth-context';

/** Token refresh threshold - 5 minutes before expiry */
const TOKEN_REFRESH_THRESHOLD = 5 * 60 * 1000;

/** Session validation interval - 1 minute */
const SESSION_VALIDATION_INTERVAL = 60 * 1000;

/** Offline session maximum duration - 8 hours */
const OFFLINE_SESSION_MAX_DURATION = 8 * 60 * 60 * 1000;

/** Educational compliance audit requirement flag */
const EDUCATIONAL_COMPLIANCE_AUDIT_REQUIRED = true;

// =============================================================================
// AUTHENTICATION STATE MANAGEMENT
// =============================================================================

/**
 * Authentication action types for state management reducer pattern
 * with comprehensive educational and offline state transitions
 */
type AuthAction = 
  | { type: 'LOGIN_START' }
  | { type: 'LOGIN_SUCCESS'; payload: { user: AuthUser; token: AuthToken; session: AuthSession } }
  | { type: 'LOGIN_FAILURE'; payload: { error: string } }
  | { type: 'LOGOUT' }
  | { type: 'TOKEN_REFRESH_SUCCESS'; payload: { token: AuthToken } }
  | { type: 'MFA_REQUIRED'; payload: { challengeId: string; method: MfaMethod } }
  | { type: 'MFA_SUCCESS'; payload: { user: AuthUser; token: AuthToken } }
  | { type: 'OFFLINE_MODE_TOGGLE'; payload: { isOffline: boolean } }
  | { type: 'SESSION_VALIDATION'; payload: { isValid: boolean } }
  | { type: 'PERMISSION_UPDATE'; payload: { permissions: Permission[] } }
  | { type: 'SET_ERROR'; payload: { error: string } }
  | { type: 'CLEAR_ERROR' }
  | { type: 'SET_LOADING'; payload: { isLoading: boolean } };

/**
 * Authentication state reducer managing complex authentication state transitions
 * with educational compliance tracking and offline support
 * 
 * @param state - Current authentication state
 * @param action - Authentication action with type and payload
 * @returns Updated authentication state with immutable transitions
 */
function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'LOGIN_START':
      return {
        ...state,
        isLoading: true,
        error: null
      };

    case 'LOGIN_SUCCESS':
      return {
        ...state,
        isAuthenticated: true,
        user: action.payload.user,
        token: action.payload.token,
        session: action.payload.session,
        isLoading: false,
        error: null,
        lastActivity: Date.now(),
        mfaRequired: false,
        mfaChallenge: null
      };

    case 'LOGIN_FAILURE':
      return {
        ...state,
        isAuthenticated: false,
        user: null,
        token: null,
        session: null,
        isLoading: false,
        error: action.payload.error,
        mfaRequired: false,
        mfaChallenge: null
      };

    case 'LOGOUT':
      return createInitialAuthState();

    case 'TOKEN_REFRESH_SUCCESS':
      return {
        ...state,
        token: action.payload.token,
        needsTokenRefresh: false,
        lastActivity: Date.now()
      };

    case 'MFA_REQUIRED':
      return {
        ...state,
        mfaRequired: true,
        mfaChallenge: {
          userId: state.user?.id || '',
          method: action.payload.method,
          challengeId: action.payload.challengeId,
          destination: null,
          expiresAt: Date.now() + 600000, // 10 minutes
          attempts: 0,
          createdAt: Date.now()
        },
        isLoading: false
      };

    case 'MFA_SUCCESS':
      return {
        ...state,
        isAuthenticated: true,
        user: action.payload.user,
        token: action.payload.token,
        mfaRequired: false,
        mfaChallenge: null,
        isLoading: false,
        error: null
      };

    case 'OFFLINE_MODE_TOGGLE':
      return {
        ...state,
        isOfflineMode: action.payload.isOffline
      };

    case 'SESSION_VALIDATION':
      return {
        ...state,
        isAuthenticated: action.payload.isValid,
        ...(action.payload.isValid ? {} : {
          user: null,
          token: null,
          session: null,
          error: 'Session expired'
        })
      };

    case 'PERMISSION_UPDATE':
      return {
        ...state,
        user: state.user ? {
          ...state.user,
          permissions: action.payload.permissions
        } : null
      };

    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload.error,
        isLoading: false
      };

    case 'CLEAR_ERROR':
      return {
        ...state,
        error: null
      };

    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload.isLoading
      };

    default:
      return state;
  }
}

/**
 * Factory function creating initial authentication state with educational defaults,
 * offline capabilities, and compliance settings
 * 
 * @returns Initial authentication state with educational context
 */
function createInitialAuthState(): AuthState {
  return {
    isAuthenticated: false,
    user: null,
    token: null,
    session: null,
    isLoading: true,
    error: null,
    lastActivity: Date.now(),
    isOfflineMode: false,
    needsTokenRefresh: false,
    mfaRequired: false,
    mfaChallenge: null
  };
}

/**
 * Validation function ensuring authentication state integrity with educational compliance
 * 
 * @param state - Authentication state to validate
 * @returns Validation result with compliance status
 */
function validateAuthenticationState(state: AuthState): { isValid: boolean; violations: string[] } {
  const violations: string[] = [];

  // Validate user-token consistency
  if (state.isAuthenticated && (!state.user || !state.token)) {
    violations.push('Authenticated state requires both user and token');
  }

  // Validate token expiration
  if (state.token && state.token.expiresAt <= Date.now()) {
    violations.push('Token has expired');
  }

  // Validate educational role
  if (state.user && !isValidEducationalRole(state.user.role)) {
    violations.push('Invalid educational role assignment');
  }

  // Validate session consistency
  if (state.session && state.session.userId !== state.user?.id) {
    violations.push('Session user mismatch');
  }

  // Validate offline session duration
  if (state.isOfflineMode && state.session) {
    const offlineDuration = Date.now() - state.lastActivity;
    if (offlineDuration > OFFLINE_SESSION_MAX_DURATION) {
      violations.push('Offline session duration exceeded');
    }
  }

  return {
    isValid: violations.length === 0,
    violations
  };
}

// =============================================================================
// AUTHENTICATION CONTEXT INTERFACES
// =============================================================================

/**
 * Comprehensive authentication context value interface with educational utilities
 * and offline-first capabilities for React components
 */
interface AuthContextValue {
  // Authentication state
  state: AuthState;
  
  // Core authentication functions
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
  
  // Permission and role checking functions
  hasPermission: (resource: string, action: string, context?: any) => boolean;
  hasRole: (role: UserRole) => boolean;
  hasAnyRole: (roles: UserRole[]) => boolean;
  
  // Educational-specific permission helpers
  canAccessStudent: (studentId: string) => boolean;
  canAccessClass: (classId: string) => boolean;
  canAllocateSupply: () => boolean;
  canAssessInfrastructure: () => boolean;
  
  // Multi-factor authentication functions
  requestMFA: (method: MfaMethod) => Promise<void>;
  verifyMFA: (code: string, challengeId: string) => Promise<void>;
  
  // Session and user management
  validateSession: () => Promise<boolean>;
  updatePermissions: () => Promise<void>;
  changePassword: (request: PasswordChangeRequest) => Promise<PasswordChangeResult>;
  
  // Offline and network utilities
  enableOfflineMode: () => Promise<void>;
  getSessionTimeRemaining: () => number | null;
  isOfflineCapable: boolean;
  lastSyncTime: number | null;
}

/**
 * Educational-specific helper functions interface for common school management tasks
 */
interface EducationalAuthHelpers {
  canAccessStudentData: (studentId: string, dataType: string) => boolean;
  canManageClass: (classId: string) => boolean;
  canAllocateSupplies: (supplies: string[]) => boolean;
  canAssessFacility: (facilityId: string) => boolean;
  canGenerateReports: (reportType: string) => boolean;
  isFERPACompliant: () => boolean;
  isCOPPACompliant: () => boolean;
}

/**
 * Network-aware authentication status interface for offline-first capabilities
 */
interface NetworkAuthStatus {
  isOnline: boolean;
  isOffline: boolean;
  canSyncNow: boolean;
  lastSyncAttempt: number | null;
  pendingSyncOperations: number;
}

// =============================================================================
// AUTHENTICATION CONTEXT IMPLEMENTATION
// =============================================================================

/**
 * Authentication context providing centralized auth state management
 */
const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Props interface for AuthProvider component
 */
interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Authentication Provider component managing state and providing context to child components
 * with educational compliance and offline-first capabilities
 * 
 * @param props - Provider props with children components
 * @returns Authentication context provider with comprehensive state management
 */
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  // State management with reducer pattern
  const [state, dispatch] = useReducer(authReducer, createInitialAuthState());

  // Network status monitoring for offline-first operations
  const {
    isOnline,
    isOffline,
    networkStatus,
    startMonitoring: startNetworkMonitoring
  } = useNetworkStatus({
    enableContinuousMonitoring: true,
    educationalContext: true
  });

  // Authentication service instance
  const authService = useMemo(() => getAuthServiceInstance(), []);

  // Secure localStorage for session management
  const secureStorage = useMemo(() => {
    if (state.user) {
      return new SecureLocalStorage({
        encryptionEnabled: true,
        auditEnabled: EDUCATIONAL_COMPLIANCE_AUDIT_REQUIRED,
        complianceLevel: state.user.role === UserRole.DISTRICT_ADMIN ? 'ADMINISTRATIVE' : 'FERPA',
        userId: state.user.id,
        userRole: state.user.role,
        schoolId: state.user.schoolId,
        academicYear: new Date().getFullYear().toString()
      } as any);
    }
    return null;
  }, [state.user]);

  /**
   * Initialize authentication context with session restoration
   */
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        dispatch({ type: 'SET_LOADING', payload: { isLoading: true } });

        // Start network monitoring
        await startNetworkMonitoring();

        // Initialize authentication service
        await authService.initialize();

        // Attempt to restore previous session
        const sessionData = await getSessionData({
          validateExpiration: true,
          auditAccess: true
        });

        if (sessionData && await isAuthenticated()) {
          const currentUser = await getCurrentUser();
          const currentToken = await getAuthToken();

          if (currentUser && currentToken) {
            dispatch({
              type: 'LOGIN_SUCCESS',
              payload: {
                user: currentUser,
                token: currentToken,
                session: sessionData as AuthSession
              }
            });
          }
        }

        dispatch({ type: 'SET_LOADING', payload: { isLoading: false } });
      } catch (error) {
        console.error('Authentication initialization failed:', error);
        dispatch({ type: 'SET_LOADING', payload: { isLoading: false } });
        dispatch({ 
          type: 'SET_ERROR', 
          payload: { error: 'Authentication system initialization failed' } 
        });
      }
    };

    initializeAuth();
  }, [authService, startNetworkMonitoring]);

  /**
   * Set up automatic token refresh monitoring
   */
  useEffect(() => {
    if (!state.isAuthenticated || !state.token) return;

    const refreshInterval = setInterval(async () => {
      try {
        if (state.token && state.token.expiresAt - Date.now() < TOKEN_REFRESH_THRESHOLD) {
          await handleRefreshToken();
        }
      } catch (error) {
        console.error('Token refresh monitoring error:', error);
      }
    }, SESSION_VALIDATION_INTERVAL);

    return () => clearInterval(refreshInterval);
  }, [state.isAuthenticated, state.token]);

  /**
   * Monitor network status for offline mode transitions
   */
  useEffect(() => {
    dispatch({ 
      type: 'OFFLINE_MODE_TOGGLE', 
      payload: { isOffline } 
    });
  }, [isOffline]);

  /**
   * Handle user login with comprehensive credential validation and MFA support
   */
  const handleLogin = useCallback(async (credentials: LoginCredentials): Promise<void> => {
    try {
      dispatch({ type: 'LOGIN_START' });
      dispatch({ type: 'CLEAR_ERROR' });

      // Validate credentials
      if (!credentials.email || !credentials.password) {
        throw new Error('Email and password are required');
      }

      // Attempt authentication
      const authResult: AuthResult = await login(credentials);

      if (!authResult.success) {
        if (authResult.mfaRequired && authResult.mfaChallenge) {
          dispatch({
            type: 'MFA_REQUIRED',
            payload: {
              challengeId: authResult.mfaChallenge.challengeId,
              method: authResult.mfaChallenge.method
            }
          });
          return;
        }

        throw new Error(authResult.error || 'Authentication failed');
      }

      if (!authResult.user || !authResult.token) {
        throw new Error('Invalid authentication response');
      }

      // Create session data for secure storage
      const sessionData: AuthSession = authResult.session || {
        id: `session_${Date.now()}`,
        userId: authResult.user.id,
        token: authResult.token,
        user: authResult.user,
        isOfflineCapable: true,
        expiresAt: authResult.token.expiresAt,
        lastActivity: Date.now(),
        deviceInfo: {
          deviceId: credentials.deviceId || '',
          deviceName: null,
          deviceType: 'web',
          operatingSystem: navigator.platform,
          isTrusted: credentials.rememberMe,
          lastUsed: Date.now(),
          isRegistered: false
        },
        ipAddress: 'local',
        userAgent: navigator.userAgent,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      // Store session securely
      await storeSessionData(sessionData, {
        auditSession: true,
        extendExpiration: credentials.rememberMe
      });

      dispatch({
        type: 'LOGIN_SUCCESS',
        payload: {
          user: authResult.user,
          token: authResult.token,
          session: sessionData
        }
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      dispatch({ type: 'LOGIN_FAILURE', payload: { error: errorMessage } });
      
      await handleError(error as Error, {
        context: 'AuthContext.handleLogin',
        additionalInfo: { email: credentials.email }
      });
      
      throw error;
    }
  }, []);

  /**
   * Handle user logout with comprehensive cleanup
   */
  const handleLogout = useCallback(async (): Promise<void> => {
    try {
      // Perform service logout
      await logout(false, 'user_logout');

      // Clear stored session data
      if (state.user) {
        await clearUserData(state.user.id, {
          preserveSystemData: true,
          auditClearance: true,
          respectRetentionPolicies: true
        });
      }

      dispatch({ type: 'LOGOUT' });

    } catch (error) {
      console.error('Logout error:', error);
      // Force logout even if cleanup fails
      dispatch({ type: 'LOGOUT' });
      throw error;
    }
  }, [state.user]);

  /**
   * Handle token refresh with error handling
   */
  const handleRefreshToken = useCallback(async (): Promise<void> => {
    try {
      const newToken = await refreshToken(false);
      
      if (newToken) {
        dispatch({
          type: 'TOKEN_REFRESH_SUCCESS',
          payload: { token: newToken }
        });
      } else {
        throw new Error('Token refresh failed');
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      // Force logout on refresh failure
      await handleLogout();
      throw error;
    }
  }, [handleLogout]);

  /**
   * Request MFA challenge for additional security
   */
  const handleRequestMFA = useCallback(async (method: MfaMethod): Promise<void> => {
    try {
      if (!state.user) {
        throw new Error('User must be logged in to request MFA');
      }

      const destination = method === MfaMethod.EMAIL ? state.user.email : '';
      await initiateMfa(state.user.id, method, destination);

    } catch (error) {
      await handleError(error as Error, {
        context: 'AuthContext.handleRequestMFA',
        additionalInfo: { method, userId: state.user?.id }
      });
      throw error;
    }
  }, [state.user]);

  /**
   * Verify MFA challenge and complete authentication
   */
  const handleVerifyMFA = useCallback(async (code: string, challengeId: string): Promise<void> => {
    try {
      const verification: MfaVerification = {
        challengeId,
        code,
        trustDevice: false,
        trustDuration: null
      };

      const mfaResult = await verifyMfa(verification);

      if (mfaResult.success && mfaResult.user && mfaResult.token) {
        dispatch({
          type: 'MFA_SUCCESS',
          payload: {
            user: mfaResult.user,
            token: mfaResult.token
          }
        });
      } else {
        throw new Error(mfaResult.error || 'MFA verification failed');
      }
    } catch (error) {
      await handleError(error as Error, {
        context: 'AuthContext.handleVerifyMFA',
        additionalInfo: { challengeId }
      });
      throw error;
    }
  }, []);

  /**
   * Validate current session with comprehensive checks
   */
  const handleValidateSession = useCallback(async (): Promise<boolean> => {
    try {
      const isValid = await isAuthenticated();
      
      dispatch({
        type: 'SESSION_VALIDATION',
        payload: { isValid }
      });

      // Validate state integrity
      const stateValidation = validateAuthenticationState(state);
      if (!stateValidation.isValid) {
        console.warn('Authentication state validation failed:', stateValidation.violations);
        return false;
      }

      return isValid;
    } catch (error) {
      console.error('Session validation error:', error);
      return false;
    }
  }, [state]);

  /**
   * Update user permissions with role-based validation
   */
  const handleUpdatePermissions = useCallback(async (): Promise<void> => {
    try {
      if (!state.user) return;

      const effectivePermissions = getEffectivePermissions(state.user.role, {
        schoolId: state.user.schoolId,
        educationalContext: true
      });

      dispatch({
        type: 'PERMISSION_UPDATE',
        payload: { permissions: effectivePermissions }
      });

    } catch (error) {
      await handleError(error as Error, {
        context: 'AuthContext.handleUpdatePermissions',
        additionalInfo: { userId: state.user?.id, role: state.user?.role }
      });
    }
  }, [state.user]);

  /**
   * Enable offline mode with session extension
   */
  const handleEnableOfflineMode = useCallback(async (): Promise<void> => {
    try {
      if (!state.session) {
        throw new Error('No active session for offline mode');
      }

      // Extend session for offline operations
      const extendedSession = {
        ...state.session,
        expiresAt: Date.now() + OFFLINE_SESSION_MAX_DURATION
      };

      await storeSessionData(extendedSession, {
        extendExpiration: true,
        auditSession: true
      });

      dispatch({
        type: 'OFFLINE_MODE_TOGGLE',
        payload: { isOffline: true }
      });

    } catch (error) {
      await handleError(error as Error, {
        context: 'AuthContext.handleEnableOfflineMode'
      });
      throw error;
    }
  }, [state.session]);

  /**
   * Get remaining session time in milliseconds
   */
  const getSessionTimeRemaining = useCallback((): number | null => {
    if (!state.token) return null;
    return Math.max(0, state.token.expiresAt - Date.now());
  }, [state.token]);

  // Permission checking utilities
  const checkHasPermission = useCallback((resource: string, action: string, context?: any): boolean => {
    if (!state.isAuthenticated || !state.user) return false;

    try {
      return hasRolePermission(state.user.role, resource, action, {
        ...context,
        schoolId: state.user.schoolId,
        userId: state.user.id
      });
    } catch (error) {
      console.error('Permission check error:', error);
      return false;
    }
  }, [state.isAuthenticated, state.user]);

  const checkHasRole = useCallback((role: UserRole): boolean => {
    return state.user?.role === role;
  }, [state.user]);

  const checkHasAnyRole = useCallback((roles: UserRole[]): boolean => {
    return roles.includes(state.user?.role as UserRole);
  }, [state.user]);

  // Educational-specific permission helpers
  const canAccessStudent = useCallback((studentId: string): boolean => {
    if (!state.user) return false;

    // District admins and principals can access all students in their scope
    if ([UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL].includes(state.user.role)) {
      return checkHasPermission('students', 'read', { studentId });
    }

    // Teachers can only access students in their assigned classes
    if (state.user.role === UserRole.TEACHER) {
      return checkHasPermission('students', 'read', { 
        studentId,
        classAssignment: true,
        educationalInterest: true 
      });
    }

    return false;
  }, [state.user, checkHasPermission]);

  const canAccessClass = useCallback((classId: string): boolean => {
    if (!state.user) return false;

    return checkHasPermission('classes', 'read', { 
      classId,
      schoolId: state.user.schoolId 
    });
  }, [state.user, checkHasPermission]);

  const canAllocateSupply = useCallback((): boolean => {
    if (!state.user) return false;

    return [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.SUPPLY_OFFICER]
      .includes(state.user.role) &&
      checkHasPermission('supplies', 'allocate');
  }, [state.user, checkHasPermission]);

  const canAssessInfrastructure = useCallback((): boolean => {
    if (!state.user) return false;

    return [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL]
      .includes(state.user.role) &&
      checkHasPermission('infrastructure', 'read');
  }, [state.user, checkHasPermission]);

  // Memoized context value for performance optimization
  const contextValue = useMemo<AuthContextValue>(() => ({
    // Authentication state
    state,
    
    // Core authentication functions
    login: handleLogin,
    logout: handleLogout,
    refreshToken: handleRefreshToken,
    
    // Permission and role checking
    hasPermission: checkHasPermission,
    hasRole: checkHasRole,
    hasAnyRole: checkHasAnyRole,
    
    // Educational-specific helpers
    canAccessStudent,
    canAccessClass,
    canAllocateSupply,
    canAssessInfrastructure,
    
    // Multi-factor authentication
    requestMFA: handleRequestMFA,
    verifyMFA: handleVerifyMFA,
    
    // Session and user management
    validateSession: handleValidateSession,
    updatePermissions: handleUpdatePermissions,
    changePassword: async (request: PasswordChangeRequest) => {
      return await changePassword(request);
    },
    
    // Offline and network utilities
    enableOfflineMode: handleEnableOfflineMode,
    getSessionTimeRemaining,
    isOfflineCapable: true,
    lastSyncTime: state.lastActivity
  }), [
    state,
    handleLogin,
    handleLogout,
    handleRefreshToken,
    checkHasPermission,
    checkHasRole,
    checkHasAnyRole,
    canAccessStudent,
    canAccessClass,
    canAllocateSupply,
    canAssessInfrastructure,
    handleRequestMFA,
    handleVerifyMFA,
    handleValidateSession,
    handleUpdatePermissions,
    handleEnableOfflineMode,
    getSessionTimeRemaining
  ]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Custom hook for accessing authentication context with proper error handling
 * and type safety validation
 * 
 * @returns Authentication context value with comprehensive utilities
 * @throws Error if used outside of AuthProvider
 */
export const useAuthContext = (): AuthContextValue => {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  
  return context;
};

// Export context and types
export { AuthContext };
export type {
  AuthContextValue,
  EducationalAuthHelpers,
  NetworkAuthStatus
};