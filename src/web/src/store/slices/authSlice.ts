/**
 * Comprehensive Redux Toolkit Authentication Slice for School Management System PWA
 * 
 * Implements educational role-based access control (RBAC) with offline-first JWT session management,
 * multi-factor authentication, FERPA/COPPA compliant audit logging, and seamless online/offline
 * authentication transitions. Provides complete state management for educational authentication
 * workflows with comprehensive security features for school management operations.
 * 
 * @fileoverview Redux Toolkit authentication slice with educational RBAC and offline capabilities
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// External Redux Toolkit imports - @reduxjs/toolkit v1.9.5
import { 
  createSlice, 
  createAsyncThunk, 
  PayloadAction, 
  createSelector 
} from '@reduxjs/toolkit';

// Internal type imports for authentication state and user management
import type {
  AuthState,
  AuthUser,
  AuthToken,
  LoginCredentials,
  AuthSession,
  MfaRequest,
  MfaVerification,
  PasswordChangeRequest
} from '../../types/auth';

// Service imports for authentication operations
import AuthService from '../../services/auth/authService';
import SessionService from '../../services/auth/sessionService';
import { PermissionService } from '../../services/auth/permissionService';

// Educational role and permission constants
import { EDUCATIONAL_ROLES } from '../../constants/roles';
import { ROLE_PERMISSION_MATRIX } from '../../constants/permissions';

// Utility imports for storage, error handling, and validation
import { 
  storeSessionData, 
  getSessionData, 
  clearSessionData 
} from '../../utils/localStorage';

import { handleError } from '../../utils/errorHandling';

// Global constants for authentication configuration
const SESSION_TIMEOUT = 8 * 60 * 60 * 1000; // 8-hour session timeout for educational environments
const TOKEN_REFRESH_THRESHOLD = 5 * 60 * 1000; // 5-minute threshold before token expiry to trigger refresh
const MAX_LOGIN_ATTEMPTS = 5; // Maximum login attempts before account lockout
const OFFLINE_SESSION_EXTENSION = 24 * 60 * 60 * 1000; // 24-hour offline session extension
const MFA_CHALLENGE_TIMEOUT = 10 * 60 * 1000; // 10-minute timeout for MFA challenges

/**
 * Create initial authentication state for Redux store with educational defaults,
 * offline capabilities, and comprehensive security settings for school management operations.
 * 
 * @returns Initial authentication state with educational defaults and offline-first configuration
 */
function createInitialAuthState(): AuthState {
  // Initialize authentication state with false authenticated status
  const initialState: AuthState = {
    // Set user, token, and session to null for clean initial state
    isAuthenticated: false,
    user: null,
    token: null,
    session: null,
    
    // Configure loading state to false for immediate UI responsiveness
    isLoading: false,
    
    // Clear error state for fresh authentication attempts
    error: null,
    
    // Set offline mode capability to false until authentication
    isOfflineMode: false,
    
    // Initialize MFA state with no required challenges
    mfaRequired: false,
    mfaChallenge: null,
    
    // Set last activity timestamp to current time
    lastActivity: Date.now(),
    
    // Configure token refresh status to false
    isRefreshing: false,
    
    // Initialize login attempt tracking for security
    loginAttempts: 0,
    
    // Set account locked status to false
    accountLocked: false,
    
    // Initialize permissions cache for performance
    permissionsLoaded: false,
    
    // Set biometric authentication availability to false initially
    biometricAvailable: false,
    
    // Configure session extension status
    sessionExtended: false,
    
    // Set compliance audit flags
    auditRequired: false
  };
  
  // Return complete initial state for educational authentication
  return initialState;
}

// =============================================================================
// ASYNC THUNKS FOR AUTHENTICATION OPERATIONS
// =============================================================================

/**
 * Async thunk for educational login with comprehensive JWT authentication, RBAC initialization,
 * offline session creation, and FERPA-compliant audit logging.
 * 
 * Handles multi-factor authentication challenges, role-based permission loading, session management,
 * and educational context setup with comprehensive error handling and security validation.
 */
export const loginAsync = createAsyncThunk(
  'auth/login',
  async (credentials: LoginCredentials, { rejectWithValue, dispatch }) => {
    try {
      // Validate login credentials for educational authentication requirements
      if (!credentials.email || !credentials.password) {
        throw new Error('Email and password are required for authentication');
      }
      
      // Validate school context for educational authentication
      if (!credentials.schoolId) {
        throw new Error('School ID is required for educational system access');
      }
      
      // Attempt JWT authentication with educational role validation
      const authResponse = await AuthService.login(credentials);
      
      // Check if multi-factor authentication is required for educational security
      if (authResponse.mfaRequired) {
        // Return MFA challenge information for user interface handling
        return {
          requiresMfa: true,
          mfaChallenge: authResponse.mfaChallenge,
          temporaryToken: authResponse.temporaryToken
        };
      }
      
      // Validate educational role assignment and permissions
      if (!authResponse.user.role || !EDUCATIONAL_ROLES[authResponse.user.role]) {
        throw new Error(`Invalid educational role: ${authResponse.user.role}`);
      }
      
      // Load role-based permissions for educational RBAC system
      const userPermissions = await PermissionService.getUserPermissions(
        authResponse.user.id, 
        authResponse.user.role
      );
      
      // Preload permissions for offline capability
      await PermissionService.preloadPermissions(authResponse.user.role);
      
      // Create secure session with educational context and offline capabilities
      const session = await SessionService.createSession({
        userId: authResponse.user.id,
        userRole: authResponse.user.role,
        schoolId: credentials.schoolId,
        sessionTimeout: SESSION_TIMEOUT,
        offlineCapable: true,
        educationalContext: {
          schoolId: credentials.schoolId,
          academicYear: new Date().getFullYear(),
          district: authResponse.user.district
        }
      });
      
      // Enhanced user object with educational permissions and context
      const enhancedUser: AuthUser = {
        ...authResponse.user,
        permissions: userPermissions,
        lastLogin: Date.now(),
        schoolContext: {
          schoolId: credentials.schoolId,
          schoolName: authResponse.schoolName,
          district: authResponse.user.district
        },
        preferences: {
          theme: 'light',
          language: 'en',
          notifications: true,
          offlineSync: true
        }
      };
      
      // Store session data securely with encryption for offline access
      await storeSessionData({
        user: enhancedUser,
        token: authResponse.token,
        session: session,
        timestamp: Date.now(),
        schoolId: credentials.schoolId
      });
      
      // Return comprehensive authentication result
      return {
        user: enhancedUser,
        token: authResponse.token,
        session: session,
        requiresMfa: false,
        permissions: userPermissions,
        educationalContext: {
          schoolId: credentials.schoolId,
          role: authResponse.user.role,
          district: authResponse.user.district
        }
      };
      
    } catch (error: any) {
      // Comprehensive error handling with educational context and audit logging
      await handleError(error, {
        educationalContext: {
          userId: credentials.email,
          entityType: 'authentication',
          schoolId: credentials.schoolId,
          complianceImpact: 'MEDIUM',
          affectedStudents: 0
        },
        userRole: 'UNAUTHENTICATED',
        notifyUser: true,
        logError: true
      });
      
      // Return standardized error response for UI handling
      return rejectWithValue({
        message: error.message || 'Authentication failed',
        code: error.code || 'AUTH_ERROR',
        timestamp: Date.now(),
        loginAttempt: true
      });
    }
  }
);

/**
 * Async thunk for secure logout with comprehensive session cleanup, audit logging,
 * and educational compliance requirements including FERPA-compliant data clearing.
 * 
 * Handles offline session management, token revocation, permission cleanup, and audit trail creation.
 */
export const logoutAsync = createAsyncThunk(
  'auth/logout',
  async (options: { reason?: string; userId?: string } = {}, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { auth: AuthState };
      const currentUser = state.auth.user;
      
      // Validate current authentication state before logout
      if (!currentUser) {
        console.warn('Attempted logout without authenticated user');
        return { success: true, reason: 'No active session' };
      }
      
      // Revoke JWT tokens with server-side invalidation
      if (state.auth.token && navigator.onLine) {
        try {
          await AuthService.logout(state.auth.token.accessToken);
        } catch (error) {
          console.warn('Server-side logout failed, proceeding with local cleanup:', error);
        }
      }
      
      // Clear secure session data with educational compliance
      await SessionService.clearSession(currentUser.id);
      
      // Clear encrypted local storage with FERPA-compliant data removal
      await clearSessionData();
      
      // Clear permissions cache for security
      PermissionService.clearCache();
      
      // Create comprehensive audit log entry for logout activity
      await handleError(new Error('User logout'), {
        educationalContext: {
          userId: currentUser.id,
          entityType: 'authentication',
          schoolId: currentUser.schoolId,
          complianceImpact: 'LOW',
          affectedStudents: 0
        },
        userRole: currentUser.role,
        notifyUser: false,
        logError: true
      });
      
      // Return logout result with educational context
      return {
        success: true,
        reason: options.reason || 'user_requested',
        timestamp: Date.now(),
        userId: currentUser.id,
        schoolId: currentUser.schoolId,
        auditLogged: true
      };
      
    } catch (error: any) {
      // Handle logout errors with comprehensive logging
      await handleError(error, {
        educationalContext: {
          entityType: 'authentication',
          complianceImpact: 'MEDIUM'
        },
        notifyUser: false,
        logError: true
      });
      
      // Return error response for UI handling
      return rejectWithValue({
        message: error.message || 'Logout failed',
        code: error.code || 'LOGOUT_ERROR',
        timestamp: Date.now()
      });
    }
  }
);

/**
 * Async thunk for automatic token refresh with offline handling, educational session management,
 * and seamless user experience during token renewal processes.
 * 
 * Handles token validation, refresh logic, session extension, and offline session management.
 */
export const refreshTokenAsync = createAsyncThunk(
  'auth/refreshToken',
  async (_, { getState, rejectWithValue, dispatch }) => {
    try {
      const state = getState() as { auth: AuthState };
      const currentToken = state.auth.token;
      const currentUser = state.auth.user;
      
      // Validate current token state before refresh
      if (!currentToken || !currentUser) {
        throw new Error('No valid token or user for refresh');
      }
      
      // Check if token needs refresh based on expiration threshold
      const timeUntilExpiry = currentToken.expiresAt - Date.now();
      if (timeUntilExpiry > TOKEN_REFRESH_THRESHOLD) {
        return {
          success: true,
          token: currentToken,
          reason: 'Token still valid',
          expiresIn: timeUntilExpiry
        };
      }
      
      // Handle offline token refresh with session extension
      if (!navigator.onLine) {
        // Extend offline session for educational continuity
        const extendedSession = await SessionService.extendOfflineSession(
          currentUser.id,
          OFFLINE_SESSION_EXTENSION
        );
        
        return {
          success: true,
          token: currentToken,
          session: extendedSession,
          reason: 'Offline session extended',
          offlineMode: true,
          expiresIn: OFFLINE_SESSION_EXTENSION
        };
      }
      
      // Perform server-side token refresh
      const refreshResult = await AuthService.refreshToken(currentToken.refreshToken);
      
      // Validate refreshed token and update session
      const updatedSession = await SessionService.validateSession(currentUser.id);
      
      // Store refreshed token data securely
      await storeSessionData({
        user: currentUser,
        token: refreshResult.token,
        session: updatedSession,
        timestamp: Date.now(),
        schoolId: currentUser.schoolId
      });
      
      // Return token refresh result
      return {
        success: true,
        token: refreshResult.token,
        session: updatedSession,
        reason: 'Token refreshed successfully',
        offlineMode: false,
        expiresIn: refreshResult.token.expiresAt - Date.now()
      };
      
    } catch (error: any) {
      // Handle token refresh errors with educational context
      await handleError(error, {
        educationalContext: {
          entityType: 'authentication',
          complianceImpact: 'LOW'
        },
        notifyUser: false,
        logError: true
      });
      
      // Return error response for authentication handling
      return rejectWithValue({
        message: error.message || 'Token refresh failed',
        code: error.code || 'REFRESH_ERROR',
        timestamp: Date.now(),
        requiresReauth: true
      });
    }
  }
);

/**
 * Async thunk for multi-factor authentication verification with educational security
 * and offline fallback capabilities for enhanced school management system security.
 * 
 * Handles MFA code verification, biometric authentication, and security question validation.
 */
export const verifyMfaAsync = createAsyncThunk(
  'auth/verifyMfa',
  async (verification: MfaVerification, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { auth: AuthState };
      const mfaChallenge = state.auth.mfaChallenge;
      
      // Validate MFA challenge state
      if (!mfaChallenge || !verification.challengeId) {
        throw new Error('No active MFA challenge or invalid challenge ID');
      }
      
      // Validate challenge timeout for educational security
      const challengeAge = Date.now() - (mfaChallenge.timestamp || 0);
      if (challengeAge > MFA_CHALLENGE_TIMEOUT) {
        throw new Error('MFA challenge has expired, please restart authentication');
      }
      
      // Verify MFA code with educational authentication service
      const verificationResult = await AuthService.verifyMfa({
        challengeId: verification.challengeId,
        code: verification.code,
        method: mfaChallenge.method
      });
      
      // Complete authentication flow after successful MFA verification
      const completeAuth = verificationResult.authComplete;
      
      if (!completeAuth || !completeAuth.user) {
        throw new Error('MFA verification succeeded but authentication completion failed');
      }
      
      // Load educational permissions and role information
      const userPermissions = await PermissionService.getUserPermissions(
        completeAuth.user.id,
        completeAuth.user.role
      );
      
      // Create secure session with educational context
      const session = await SessionService.createSession({
        userId: completeAuth.user.id,
        userRole: completeAuth.user.role,
        schoolId: completeAuth.user.schoolId,
        sessionTimeout: SESSION_TIMEOUT,
        offlineCapable: true,
        mfaVerified: true
      });
      
      // Enhanced user object with MFA verification status
      const enhancedUser: AuthUser = {
        ...completeAuth.user,
        permissions: userPermissions,
        mfaVerified: true,
        mfaVerifiedAt: Date.now(),
        lastLogin: Date.now()
      };
      
      // Store complete authentication data securely
      await storeSessionData({
        user: enhancedUser,
        token: completeAuth.token,
        session: session,
        timestamp: Date.now(),
        schoolId: completeAuth.user.schoolId,
        mfaVerified: true
      });
      
      // Return complete MFA verification result
      return {
        user: enhancedUser,
        token: completeAuth.token,
        session: session,
        mfaCompleted: true,
        permissions: userPermissions,
        educationalContext: {
          schoolId: completeAuth.user.schoolId,
          role: completeAuth.user.role,
          mfaVerified: true
        }
      };
      
    } catch (error: any) {
      // Handle MFA verification errors with educational security context
      await handleError(error, {
        educationalContext: {
          entityType: 'authentication',
          complianceImpact: 'HIGH',
          securityEvent: true
        },
        notifyUser: true,
        logError: true
      });
      
      // Return MFA error response
      return rejectWithValue({
        message: error.message || 'MFA verification failed',
        code: error.code || 'MFA_ERROR',
        timestamp: Date.now(),
        securityEvent: true
      });
    }
  }
);

/**
 * Async thunk for password change with educational security policies, compliance validation,
 * and comprehensive audit logging for school management system security.
 * 
 * Handles password validation, policy enforcement, session invalidation, and security notifications.
 */
export const changePasswordAsync = createAsyncThunk(
  'auth/changePassword',
  async (passwordRequest: PasswordChangeRequest, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { auth: AuthState };
      const currentUser = state.auth.user;
      
      // Validate user authentication state for password change
      if (!currentUser || !state.auth.token) {
        throw new Error('User must be authenticated to change password');
      }
      
      // Validate password change request structure
      if (!passwordRequest.currentPassword || !passwordRequest.newPassword) {
        throw new Error('Current password and new password are required');
      }
      
      // Validate new password against educational security policies
      const passwordPolicyCheck = await this.validateEducationalPasswordPolicy(
        passwordRequest.newPassword,
        currentUser.role
      );
      
      if (!passwordPolicyCheck.isValid) {
        throw new Error(`Password does not meet educational security requirements: ${passwordPolicyCheck.errors.join(', ')}`);
      }
      
      // Execute password change with authentication service
      const changeResult = await AuthService.changePassword({
        userId: currentUser.id,
        currentPassword: passwordRequest.currentPassword,
        newPassword: passwordRequest.newPassword,
        schoolId: currentUser.schoolId
      });
      
      // Invalidate current session for security after password change
      await SessionService.clearSession(currentUser.id);
      
      // Create audit log entry for password change activity
      await handleError(new Error('Password change completed'), {
        educationalContext: {
          userId: currentUser.id,
          entityType: 'authentication',
          schoolId: currentUser.schoolId,
          complianceImpact: 'HIGH',
          securityEvent: true
        },
        userRole: currentUser.role,
        notifyUser: false,
        logError: true
      });
      
      // Return password change result with security confirmation
      return {
        success: true,
        requiresReauth: true,
        timestamp: Date.now(),
        userId: currentUser.id,
        schoolId: currentUser.schoolId,
        securityEvent: true,
        auditLogged: true
      };
      
    } catch (error: any) {
      // Handle password change errors with educational security context
      await handleError(error, {
        educationalContext: {
          entityType: 'authentication',
          complianceImpact: 'HIGH',
          securityEvent: true
        },
        notifyUser: true,
        logError: true
      });
      
      // Return password change error response
      return rejectWithValue({
        message: error.message || 'Password change failed',
        code: error.code || 'PASSWORD_CHANGE_ERROR',
        timestamp: Date.now(),
        securityEvent: true
      });
    }
  }
);

/**
 * Async thunk for authentication initialization from stored session with offline validation,
 * educational context restoration, and comprehensive session integrity verification.
 * 
 * Handles session restoration, token validation, permission reloading, and educational context setup.
 */
export const initializeAuthAsync = createAsyncThunk(
  'auth/initialize',
  async (_, { rejectWithValue, dispatch }) => {
    try {
      // Retrieve stored session data for authentication initialization
      const storedSessionData = await getSessionData();
      
      // Check if stored session data exists and is valid
      if (!storedSessionData || !storedSessionData.user || !storedSessionData.token) {
        return {
          initialized: true,
          authenticated: false,
          reason: 'No stored session found'
        };
      }
      
      // Validate stored session integrity and educational context
      const sessionAge = Date.now() - storedSessionData.timestamp;
      const maxSessionAge = navigator.onLine ? SESSION_TIMEOUT : OFFLINE_SESSION_EXTENSION;
      
      if (sessionAge > maxSessionAge) {
        // Clear expired session data
        await clearSessionData();
        return {
          initialized: true,
          authenticated: false,
          reason: 'Stored session expired'
        };
      }
      
      // Validate educational role and permissions cache
      if (!EDUCATIONAL_ROLES[storedSessionData.user.role]) {
        await clearSessionData();
        throw new Error(`Invalid educational role in stored session: ${storedSessionData.user.role}`);
      }
      
      // Restore session with educational authentication service
      let validatedSession;
      try {
        validatedSession = await SessionService.validateSession(storedSessionData.user.id);
      } catch (sessionError) {
        console.warn('Session validation failed, using offline mode:', sessionError);
        validatedSession = storedSessionData.session;
      }
      
      // Reload educational permissions for RBAC functionality
      const currentPermissions = await PermissionService.getUserPermissions(
        storedSessionData.user.id,
        storedSessionData.user.role
      );
      
      // Enhance restored user with current permissions
      const restoredUser: AuthUser = {
        ...storedSessionData.user,
        permissions: currentPermissions,
        lastActivity: Date.now(),
        sessionRestored: true
      };
      
      // Check token validity and refresh if necessary
      let currentToken = storedSessionData.token;
      const tokenTimeRemaining = currentToken.expiresAt - Date.now();
      
      if (tokenTimeRemaining < TOKEN_REFRESH_THRESHOLD && navigator.onLine) {
        try {
          // Attempt token refresh during initialization
          const refreshResult = await AuthService.refreshToken(currentToken.refreshToken);
          currentToken = refreshResult.token;
        } catch (refreshError) {
          console.warn('Token refresh during initialization failed:', refreshError);
          // Continue with existing token for offline functionality
        }
      }
      
      // Return successful authentication initialization
      return {
        initialized: true,
        authenticated: true,
        user: restoredUser,
        token: currentToken,
        session: validatedSession,
        permissions: currentPermissions,
        isOfflineMode: !navigator.onLine,
        reason: 'Session restored successfully',
        educationalContext: {
          schoolId: restoredUser.schoolId,
          role: restoredUser.role,
          sessionRestored: true
        }
      };
      
    } catch (error: any) {
      // Handle authentication initialization errors
      await clearSessionData(); // Clear potentially corrupted session data
      
      await handleError(error, {
        educationalContext: {
          entityType: 'authentication',
          complianceImpact: 'LOW'
        },
        notifyUser: false,
        logError: true
      });
      
      // Return initialization error response
      return rejectWithValue({
        message: error.message || 'Authentication initialization failed',
        code: error.code || 'INIT_ERROR',
        timestamp: Date.now()
      });
    }
  }
);

// Helper function for educational password policy validation
async function validateEducationalPasswordPolicy(
  password: string, 
  userRole: string
): Promise<{ isValid: boolean; errors: string[] }> {
  const errors: string[] = [];
  
  // Minimum length requirement
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  
  // Complexity requirements for educational security
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!/[^A-Za-z0-9]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }
  
  // Enhanced requirements for administrative roles
  if (['PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole)) {
    if (password.length < 12) {
      errors.push('Administrative accounts require passwords of at least 12 characters');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

// =============================================================================
// AUTH SLICE DEFINITION WITH COMPREHENSIVE STATE MANAGEMENT
// =============================================================================

/**
 * Complete Redux Toolkit slice for educational authentication with comprehensive state management,
 * async operations, offline capabilities, and FERPA/COPPA compliance features.
 */
export const authSlice = createSlice({
  name: 'auth',
  initialState: createInitialAuthState(),
  reducers: {
    /**
     * Clear authentication error state for user interface error handling
     */
    clearError: (state) => {
      state.error = null;
      state.loginAttempts = Math.max(0, state.loginAttempts - 1);
    },
    
    /**
     * Update last activity timestamp for session management and timeout handling
     */
    updateLastActivity: (state, action: PayloadAction<number>) => {
      state.lastActivity = action.payload;
      
      // Reset session extension flag on activity
      if (state.sessionExtended) {
        state.sessionExtended = false;
      }
    },
    
    /**
     * Set offline mode status for PWA functionality and offline-first operation
     */
    setOfflineMode: (state, action: PayloadAction<boolean>) => {
      state.isOfflineMode = action.payload;
      
      // Extend session in offline mode for educational continuity
      if (action.payload && state.isAuthenticated) {
        state.sessionExtended = true;
      }
    },
    
    /**
     * Update user permissions cache for role-based access control optimization
     */
    updateUserPermissions: (state, action: PayloadAction<string[]>) => {
      if (state.user) {
        state.user.permissions = action.payload;
        state.permissionsLoaded = true;
      }
    },
    
    /**
     * Mark token for refresh to trigger automatic token renewal
     */
    markTokenForRefresh: (state) => {
      state.isRefreshing = true;
    },
    
    /**
     * Update biometric authentication availability status
     */
    setBiometricAvailable: (state, action: PayloadAction<boolean>) => {
      state.biometricAvailable = action.payload;
    },
    
    /**
     * Reset authentication state to initial values for logout or error recovery
     */
    resetAuthState: (state) => {
      const initialState = createInitialAuthState();
      Object.assign(state, initialState);
    },
    
    /**
     * Update user profile information while maintaining authentication state
     */
    updateUserProfile: (state, action: PayloadAction<Partial<AuthUser>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
    
    /**
     * Set compliance audit requirement flag for educational data handling
     */
    setAuditRequired: (state, action: PayloadAction<boolean>) => {
      state.auditRequired = action.payload;
    },
    
    /**
     * Update account locked status for security management
     */
    setAccountLocked: (state, action: PayloadAction<{ locked: boolean; reason?: string }>) => {
      state.accountLocked = action.payload.locked;
      if (action.payload.locked) {
        state.isAuthenticated = false;
        state.error = action.payload.reason || 'Account has been locked for security reasons';
      }
    }
  },
  extraReducers: (builder) => {
    // Login async thunk handling
    builder
      .addCase(loginAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        state.error = null;
        state.loginAttempts = 0;
        state.accountLocked = false;
        
        if (action.payload.requiresMfa) {
          // Handle MFA challenge state
          state.mfaRequired = true;
          state.mfaChallenge = action.payload.mfaChallenge;
        } else {
          // Complete authentication state
          state.isAuthenticated = true;
          state.user = action.payload.user;
          state.token = action.payload.token;
          state.session = action.payload.session;
          state.permissionsLoaded = true;
          state.lastActivity = Date.now();
          state.mfaRequired = false;
          state.mfaChallenge = null;
        }
      })
      .addCase(loginAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || 'Login failed';
        state.loginAttempts += 1;
        state.isAuthenticated = false;
        
        // Lock account after maximum attempts
        if (state.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
          state.accountLocked = true;
          state.error = 'Account locked due to multiple failed login attempts';
        }
      });
    
    // Logout async thunk handling
    builder
      .addCase(logoutAsync.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(logoutAsync.fulfilled, (state) => {
        // Reset to initial state after successful logout
        const initialState = createInitialAuthState();
        Object.assign(state, initialState);
      })
      .addCase(logoutAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || 'Logout failed';
        
        // Force reset state even if logout failed
        const initialState = createInitialAuthState();
        Object.assign(state, { ...initialState, error: state.error });
      });
    
    // Token refresh async thunk handling
    builder
      .addCase(refreshTokenAsync.pending, (state) => {
        state.isRefreshing = true;
      })
      .addCase(refreshTokenAsync.fulfilled, (state, action) => {
        state.isRefreshing = false;
        state.error = null;
        
        if (action.payload.success) {
          state.token = action.payload.token;
          state.session = action.payload.session;
          state.isOfflineMode = action.payload.offlineMode || false;
          state.sessionExtended = action.payload.reason === 'Offline session extended';
        }
      })
      .addCase(refreshTokenAsync.rejected, (state, action) => {
        state.isRefreshing = false;
        state.error = action.payload?.message || 'Token refresh failed';
        
        // Force logout if refresh fails and re-authentication is required
        if (action.payload?.requiresReauth) {
          const initialState = createInitialAuthState();
          Object.assign(state, { ...initialState, error: 'Session expired, please log in again' });
        }
      });
    
    // MFA verification async thunk handling
    builder
      .addCase(verifyMfaAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(verifyMfaAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        state.error = null;
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.session = action.payload.session;
        state.mfaRequired = false;
        state.mfaChallenge = null;
        state.permissionsLoaded = true;
        state.lastActivity = Date.now();
      })
      .addCase(verifyMfaAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || 'MFA verification failed';
        
        // Clear MFA challenge on security event
        if (action.payload?.securityEvent) {
          state.mfaRequired = false;
          state.mfaChallenge = null;
        }
      });
    
    // Password change async thunk handling
    builder
      .addCase(changePasswordAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(changePasswordAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        state.error = null;
        
        // Force re-authentication after password change for security
        if (action.payload.requiresReauth) {
          const initialState = createInitialAuthState();
          Object.assign(state, { ...initialState, error: null });
        }
      })
      .addCase(changePasswordAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || 'Password change failed';
      });
    
    // Authentication initialization async thunk handling
    builder
      .addCase(initializeAuthAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(initializeAuthAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        state.error = null;
        
        if (action.payload.authenticated) {
          state.isAuthenticated = true;
          state.user = action.payload.user;
          state.token = action.payload.token;
          state.session = action.payload.session;
          state.permissionsLoaded = true;
          state.isOfflineMode = action.payload.isOfflineMode || false;
          state.lastActivity = Date.now();
        }
      })
      .addCase(initializeAuthAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || 'Authentication initialization failed';
        state.isAuthenticated = false;
      });
  }
});

// =============================================================================
// ACTION CREATORS AND SELECTORS
// =============================================================================

/**
 * Synchronous action creators for educational authentication state updates and offline management
 */
export const authActions = {
  clearError: authSlice.actions.clearError,
  updateLastActivity: authSlice.actions.updateLastActivity,
  setOfflineMode: authSlice.actions.setOfflineMode,
  updateUserPermissions: authSlice.actions.updateUserPermissions,
  markTokenForRefresh: authSlice.actions.markTokenForRefresh,
  setBiometricAvailable: authSlice.actions.setBiometricAvailable,
  resetAuthState: authSlice.actions.resetAuthState,
  updateUserProfile: authSlice.actions.updateUserProfile,
  setAuditRequired: authSlice.actions.setAuditRequired,
  setAccountLocked: authSlice.actions.setAccountLocked
};

/**
 * Memoized selectors for efficient educational authentication state access with performance optimization
 */
export const authSelectors = {
  /**
   * Select authentication status for route protection and UI conditional rendering
   */
  selectIsAuthenticated: createSelector(
    [(state: { auth: AuthState }) => state.auth],
    (auth) => auth.isAuthenticated && !auth.accountLocked
  ),
  
  /**
   * Select current authenticated user with educational context and role information
   */
  selectCurrentUser: createSelector(
    [(state: { auth: AuthState }) => state.auth.user],
    (user) => user
  ),
  
  /**
   * Select user role for educational RBAC and permission-based UI rendering
   */
  selectUserRole: createSelector(
    [(state: { auth: AuthState }) => state.auth.user],
    (user) => user?.role || null
  ),
  
  /**
   * Select user permissions array for role-based access control and feature gating
   */
  selectUserPermissions: createSelector(
    [(state: { auth: AuthState }) => state.auth.user],
    (user) => user?.permissions || []
  ),
  
  /**
   * Select loading state for authentication UI feedback and spinner display
   */
  selectIsLoading: createSelector(
    [(state: { auth: AuthState }) => state.auth.isLoading],
    (isLoading) => isLoading
  ),
  
  /**
   * Select authentication error for user feedback and error handling
   */
  selectAuthError: createSelector(
    [(state: { auth: AuthState }) => state.auth.error],
    (error) => error
  ),
  
  /**
   * Select MFA requirement status for multi-factor authentication flow
   */
  selectMfaRequired: createSelector(
    [(state: { auth: AuthState }) => state.auth],
    (auth) => auth.mfaRequired && !!auth.mfaChallenge
  ),
  
  /**
   * Select offline mode status for PWA functionality and offline-first features
   */
  selectIsOfflineMode: createSelector(
    [(state: { auth: AuthState }) => state.auth.isOfflineMode],
    (isOfflineMode) => isOfflineMode
  ),
  
  /**
   * Select session information for timeout handling and session management
   */
  selectSessionInfo: createSelector(
    [(state: { auth: AuthState }) => state.auth],
    (auth) => ({
      session: auth.session,
      lastActivity: auth.lastActivity,
      sessionExtended: auth.sessionExtended,
      isRefreshing: auth.isRefreshing
    })
  ),
  
  /**
   * Select token expiry information for automatic refresh triggers
   */
  selectTokenExpiry: createSelector(
    [(state: { auth: AuthState }) => state.auth.token],
    (token) => {
      if (!token) return null;
      
      const timeUntilExpiry = token.expiresAt - Date.now();
      return {
        expiresAt: token.expiresAt,
        timeUntilExpiry,
        needsRefresh: timeUntilExpiry < TOKEN_REFRESH_THRESHOLD,
        isExpired: timeUntilExpiry <= 0
      };
    }
  ),
  
  /**
   * Select user school context for educational data filtering and multi-tenancy
   */
  selectSchoolContext: createSelector(
    [(state: { auth: AuthState }) => state.auth.user],
    (user) => user ? {
      schoolId: user.schoolId,
      schoolName: user.schoolContext?.schoolName,
      district: user.schoolContext?.district
    } : null
  ),
  
  /**
   * Select authentication security status for security dashboard and monitoring
   */
  selectSecurityStatus: createSelector(
    [(state: { auth: AuthState }) => state.auth],
    (auth) => ({
      accountLocked: auth.accountLocked,
      loginAttempts: auth.loginAttempts,
      mfaVerified: auth.user?.mfaVerified || false,
      biometricAvailable: auth.biometricAvailable,
      auditRequired: auth.auditRequired
    })
  )
};

/**
 * Collection of async thunks for educational authentication operations with comprehensive error handling
 */
export const authAsyncThunks = {
  loginAsync,
  logoutAsync,
  refreshTokenAsync,
  verifyMfaAsync,
  changePasswordAsync,
  initializeAuthAsync
};

/**
 * Default export of authentication slice reducer for Redux store integration
 */
export default authSlice.reducer;