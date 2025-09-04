/**
 * School Management System PWA - Login Page Component
 * 
 * Comprehensive React page component providing secure, accessible, offline-first authentication
 * experience for the School Management System PWA. Features educational role-based access control,
 * FERPA/COPPA compliance, progressive enhancement for resource-constrained environments, and
 * seamless integration with onboarding workflows for uninterrupted educational operations.
 * 
 * Key Features:
 * - Progressive Web Application authentication with offline capabilities
 * - Educational role-based routing (Principal, Teacher, Supply Officer, District Admin)
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * - Responsive design optimized for educational devices (mobile, tablet, desktop)
 * - FERPA/COPPA compliant authentication with educational data privacy controls
 * - Offline-first login experience with 30-day cached credential support
 * - Seamless PWA installation and onboarding integration
 * - Comprehensive error handling with educational context awareness
 * - Real-time sync status and network connectivity indicators
 * - Educational branding and school-specific customization
 * 
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // v18.2.0
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react';
import { 
  useNavigate, // v6.8.0
  useLocation,
  Navigate
} from 'react-router-dom';

// Internal component imports for authentication and UI
import { LoginForm } from '../components/auth/LoginForm';
import { OfflineIndicator } from '../components/common/Notifications/OfflineIndicator';
import { Alert } from '../components/common/Notifications/Alert';
import { LoadingSpinner } from '../components/common/Loading/LoadingSpinner';

// Context and hooks for authentication, theme, and offline functionality
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../contexts/ThemeContext';
import { useOfflineStatus } from '../hooks/useOfflineStatus';

// Routing constants and utilities
import {
  AUTH_ROUTES,
  DASHBOARD_ROUTES,
  SPECIAL_ROUTES,
  getDefaultRouteForRole
} from '../constants/routes';

// Type definitions for authentication and educational context
import {
  UserRole,
  AuthUser,
  EducationalContext
} from '../types/auth';

// Error handling utilities for educational compliance
import { handleError } from '../utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

// Page title for SEO and accessibility
const LOGIN_PAGE_TITLE = 'School Management System - Login';

// Delay in milliseconds before redirecting after successful login
const DEFAULT_REDIRECT_DELAY = 1500;

// Maximum time to wait for authentication response
const AUTHENTICATION_TIMEOUT = 30000;

// Roles requiring onboarding flow
const ONBOARDING_REQUIRED_ROLES = ['TEACHER', 'SUPPLY_OFFICER'];

// Analytics event for page tracking
const LOGIN_PAGE_ANALYTICS = 'login_page_view';

// Default educational context for login page
const DEFAULT_EDUCATIONAL_CONTEXT: EducationalContext = {
  schoolId: 'default',
  academicYear: new Date().getFullYear().toString(),
  complianceLevel: 'enhanced',
  privacyMode: 'FERPA_COMPLIANT',
  auditingEnabled: true,
  dataRetentionPolicy: 'educational_standard'
};

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Props interface for LoginPage component with optional configuration
 */
export interface LoginPageProps {
  /** Optional redirect URL after successful authentication */
  redirectUrl?: string;
  /** Educational context for school-specific configuration */
  schoolContext?: EducationalContext;
  /** Callback function for authentication success events */
  onAuthenticationSuccess?: (user: AuthUser) => void;
  /** Enable analytics tracking for educational usage monitoring */
  enableAnalytics?: boolean;
}

/**
 * Internal state interface for login page authentication flow management
 */
export interface AuthenticationFlowState {
  /** Loading state for authentication operations */
  isLoading: boolean;
  /** Error message for user feedback */
  error: string | null;
  /** Show onboarding prompt for first-time users */
  showOnboardingPrompt: boolean;
  /** Redirect URL from location state */
  redirectUrl: string | null;
  /** Number of authentication attempts for security monitoring */
  authenticationAttempts: number;
}

// =============================================================================
// MAIN COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Main authentication page component for the School Management System PWA providing
 * secure, accessible, offline-first login experience with role-based routing,
 * educational compliance, and seamless integration with onboarding workflows
 */
export const LoginPage: React.FC<LoginPageProps> = ({
  redirectUrl: propRedirectUrl,
  schoolContext,
  onAuthenticationSuccess,
  enableAnalytics = true
}) => {
  // =============================================================================
  // HOOKS AND CONTEXT INITIALIZATION
  // =============================================================================

  // Authentication context for user state and authentication actions
  const { 
    isAuthenticated, 
    user, 
    isLoading: authLoading,
    hasRole
  } = useAuth();

  // Theme context for educational branding and accessibility preferences
  const { 
    currentTheme, 
    systemPreferences
  } = useTheme();

  // Offline status monitoring for network-aware authentication behavior
  const {
    isOffline,
    syncStatus,
    canOperate,
    offlineCapabilities,
    emergencyMode,
    networkQuality,
    triggerSync
  } = useOfflineStatus({
    enableContinuousMonitoring: true,
    enableNetworkQualityTracking: true,
    enableSyncCoordination: true,
    autoActivateEmergencyMode: true,
    enableMetricsCollection: enableAnalytics
  });

  // React Router navigation hooks for post-authentication routing
  const navigate = useNavigate();
  const location = useLocation();

  // =============================================================================
  // STATE MANAGEMENT
  // =============================================================================

  // Authentication flow state management
  const [authState, setAuthState] = useState<AuthenticationFlowState>({
    isLoading: false,
    error: null,
    showOnboardingPrompt: false,
    redirectUrl: null,
    authenticationAttempts: 0
  });

  // =============================================================================
  // COMPUTED VALUES AND MEMOIZATION
  // =============================================================================

  // Extract redirect URL from location state or props
  const targetRedirectUrl = useMemo(() => {
    return propRedirectUrl || 
           (location.state as any)?.from?.pathname || 
           authState.redirectUrl ||
           null;
  }, [propRedirectUrl, location.state, authState.redirectUrl]);

  // Generate educational context configuration
  const educationalContext = useMemo(() => {
    return schoolContext || DEFAULT_EDUCATIONAL_CONTEXT;
  }, [schoolContext]);

  // Determine if current user needs onboarding
  const requiresOnboarding = useMemo(() => {
    if (!user) return false;
    
    return user.isFirstLogin || 
           ONBOARDING_REQUIRED_ROLES.includes(user.role) ||
           !user.profileCompleted;
  }, [user]);

  // Generate page title with educational branding
  const pageTitle = useMemo(() => {
    if (schoolContext?.schoolName) {
      return `${schoolContext.schoolName} - Login`;
    }
    return LOGIN_PAGE_TITLE;
  }, [schoolContext]);

  // =============================================================================
  // CALLBACK FUNCTIONS
  // =============================================================================

  /**
   * Handles successful authentication with role-based routing, onboarding detection,
   * analytics tracking, and educational compliance logging
   */
  const handleAuthenticationSuccess = useCallback(async (authenticatedUser: AuthUser): Promise<void> => {
    try {
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }));

      // Log authentication success for educational audit trail
      console.info('Authentication successful:', {
        userId: authenticatedUser.id,
        role: authenticatedUser.role,
        schoolId: authenticatedUser.schoolId,
        timestamp: new Date().toISOString(),
        networkStatus: isOffline ? 'offline' : 'online'
      });

      // Track authentication analytics for educational usage monitoring
      if (enableAnalytics) {
        // Analytics tracking would be implemented here
        console.debug('Login success analytics:', {
          event: 'authentication_success',
          userId: authenticatedUser.id,
          role: authenticatedUser.role,
          offlineMode: isOffline,
          emergencyMode: emergencyMode
        });
      }

      // Determine appropriate post-login route
      const destinationRoute = determinePostLoginRoute(authenticatedUser, targetRedirectUrl);

      // Execute callback if provided
      if (onAuthenticationSuccess) {
        onAuthenticationSuccess(authenticatedUser);
      }

      // Check if user requires onboarding flow
      if (requiresOnboarding) {
        setAuthState(prev => ({ 
          ...prev, 
          showOnboardingPrompt: true,
          redirectUrl: destinationRoute
        }));
        
        // Delay navigation to show onboarding prompt
        setTimeout(() => {
          navigate(SPECIAL_ROUTES.ONBOARDING, { 
            state: { 
              redirectUrl: destinationRoute,
              user: authenticatedUser,
              schoolContext: educationalContext
            },
            replace: true
          });
        }, DEFAULT_REDIRECT_DELAY);
      } else {
        // Direct navigation to appropriate dashboard
        setTimeout(() => {
          navigate(destinationRoute, { replace: true });
        }, DEFAULT_REDIRECT_DELAY / 2);
      }

      setAuthState(prev => ({ ...prev, isLoading: false }));
    } catch (error) {
      console.error('Post-authentication flow error:', error);
      await handleError(error as Error, {
        context: 'LoginPage.handleAuthenticationSuccess',
        severity: 'medium',
        educationalContext: {
          entityType: 'authentication',
          operation: 'post_login',
          userId: authenticatedUser.id,
          schoolId: educationalContext.schoolId
        }
      });
      
      setAuthState(prev => ({ 
        ...prev, 
        isLoading: false,
        error: 'Authentication completed but navigation failed. Please try again.'
      }));
    }
  }, [
    isOffline,
    emergencyMode,
    enableAnalytics,
    targetRedirectUrl,
    requiresOnboarding,
    onAuthenticationSuccess,
    educationalContext,
    navigate
  ]);

  /**
   * Handles authentication errors with user-friendly messaging, error categorization,
   * retry mechanisms, and educational context-aware feedback
   */
  const handleAuthenticationError = useCallback((error: Error): void => {
    console.error('Authentication error:', error);

    setAuthState(prev => ({ 
      ...prev, 
      isLoading: false,
      authenticationAttempts: prev.authenticationAttempts + 1
    }));

    // Categorize error type for appropriate user feedback
    let userFriendlyMessage = 'Login failed. Please check your credentials and try again.';
    
    if (error.message.includes('network') || error.message.includes('offline')) {
      userFriendlyMessage = isOffline 
        ? 'Working offline. Please check your saved credentials or try when connection is restored.'
        : 'Network error. Please check your connection and try again.';
    } else if (error.message.includes('credentials')) {
      userFriendlyMessage = 'Invalid email or password. Please check your credentials.';
    } else if (error.message.includes('account')) {
      userFriendlyMessage = 'Account issue detected. Please contact your school administrator.';
    } else if (error.message.includes('mfa') || error.message.includes('verification')) {
      userFriendlyMessage = 'Additional verification required. Please complete the verification process.';
    }

    setAuthState(prev => ({ ...prev, error: userFriendlyMessage }));

    // Track authentication failure for security monitoring
    if (enableAnalytics) {
      console.debug('Login failure analytics:', {
        event: 'authentication_failure',
        errorType: error.name,
        attempts: authState.authenticationAttempts + 1,
        offlineMode: isOffline,
        networkQuality
      });
    }

    // Log error for educational compliance and debugging
    handleError(error, {
      context: 'LoginPage.handleAuthenticationError',
      severity: 'medium',
      educationalContext: {
        entityType: 'authentication',
        operation: 'login_attempt',
        schoolId: educationalContext.schoolId
      }
    });
  }, [
    isOffline,
    enableAnalytics,
    authState.authenticationAttempts,
    networkQuality,
    educationalContext
  ]);

  /**
   * Determines appropriate navigation route after successful authentication based on
   * user role, first login status, and educational context
   */
  const determinePostLoginRoute = useCallback((
    authenticatedUser: AuthUser,
    redirectUrl: string | null
  ): string => {
    // Validate and use explicit redirect URL if provided
    if (redirectUrl) {
      // Security check: ensure redirect URL is internal and safe
      if (redirectUrl.startsWith('/') && !redirectUrl.startsWith('//')) {
        return redirectUrl;
      }
    }

    // Apply role-based routing logic for educational hierarchy
    const defaultRoute = getDefaultRouteForRole(authenticatedUser.role as UserRole);
    
    // Return appropriate dashboard based on user role
    switch (authenticatedUser.role) {
      case UserRole.PRINCIPAL:
        return DASHBOARD_ROUTES.PRINCIPAL_DASHBOARD;
      case UserRole.TEACHER:
        return DASHBOARD_ROUTES.TEACHER_DASHBOARD;
      case UserRole.SUPPLY_OFFICER:
        return DASHBOARD_ROUTES.SUPPLY_OFFICER_DASHBOARD;
      case UserRole.DISTRICT_ADMIN:
        return DASHBOARD_ROUTES.DISTRICT_ADMIN_DASHBOARD;
      default:
        return defaultRoute || DASHBOARD_ROUTES.TEACHER_DASHBOARD;
    }
  }, []);

  /**
   * Configures page-level analytics tracking for educational usage monitoring,
   * accessibility metrics, and authentication flow analysis
   */
  const setupPageAnalytics = useCallback(() => {
    if (!enableAnalytics) return;

    // Track login page view event
    console.debug('Login page analytics:', {
      event: LOGIN_PAGE_ANALYTICS,
      timestamp: Date.now(),
      offlineMode: isOffline,
      emergencyMode: emergencyMode,
      networkQuality: networkQuality,
      theme: currentTheme?.mode || 'light',
      accessibility: {
        highContrast: systemPreferences?.highContrast || false,
        reducedMotion: systemPreferences?.reducedMotion || false,
        fontSize: systemPreferences?.fontSize || 'medium'
      },
      educationalContext: {
        schoolId: educationalContext.schoolId,
        academicYear: educationalContext.academicYear
      }
    });
  }, [
    enableAnalytics,
    isOffline,
    emergencyMode,
    networkQuality,
    currentTheme,
    systemPreferences,
    educationalContext
  ]);

  /**
   * Generates educational context configuration for school-specific branding,
   * compliance requirements, and authentication policies
   */
  const generateEducationalContext = useCallback((schoolId: string | null = null): EducationalContext => {
    // Create comprehensive educational context for authentication
    return {
      ...educationalContext,
      schoolId: schoolId || educationalContext.schoolId,
      timestamp: Date.now(),
      sessionId: `login_${Date.now()}`,
      networkStatus: isOffline ? 'offline' : 'online',
      capabilities: offlineCapabilities,
      emergencyMode: emergencyMode
    };
  }, [educationalContext, isOffline, offlineCapabilities, emergencyMode]);

  // =============================================================================
  // EFFECT HOOKS
  // =============================================================================

  // Set page title for SEO and accessibility
  useEffect(() => {
    document.title = pageTitle;
    
    // Set meta description for educational context
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', 
        'Secure login portal for the School Management System. Access student records, attendance, and educational resources with offline capability.'
      );
    }
  }, [pageTitle]);

  // Setup page analytics and monitoring
  useEffect(() => {
    setupPageAnalytics();
  }, [setupPageAnalytics]);

  // Authentication status monitoring and redirection
  useEffect(() => {
    if (isAuthenticated && user && !authState.isLoading) {
      // User is already authenticated, redirect to appropriate dashboard
      const route = determinePostLoginRoute(user, targetRedirectUrl);
      navigate(route, { replace: true });
    }
  }, [isAuthenticated, user, authState.isLoading, determinePostLoginRoute, targetRedirectUrl, navigate]);

  // Clear error state when authentication status changes
  useEffect(() => {
    if (authState.error && (isAuthenticated || authLoading)) {
      setAuthState(prev => ({ ...prev, error: null }));
    }
  }, [authState.error, isAuthenticated, authLoading]);

  // =============================================================================
  // EARLY RETURNS AND LOADING STATES
  // =============================================================================

  // Redirect if already authenticated
  if (isAuthenticated && user && !authState.isLoading) {
    const route = determinePostLoginRoute(user, targetRedirectUrl);
    return <Navigate to={route} replace />;
  }

  // Show loading spinner during authentication
  if (authLoading || authState.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <LoadingSpinner size="large" />
          <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
            {authLoading ? 'Checking authentication...' : 'Signing you in...'}
          </p>
        </div>
      </div>
    );
  }

  // =============================================================================
  // MAIN RENDER
  // =============================================================================

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Accessibility announcements */}
      <div 
        aria-live="polite" 
        aria-atomic="true" 
        className="sr-only"
        role="status"
      >
        {authState.error && `Login error: ${authState.error}`}
        {authState.isLoading && 'Signing you in, please wait'}
        {isOffline && 'Working offline. Limited functionality available.'}
      </div>

      {/* Offline status indicator */}
      <div className="fixed top-4 right-4 z-50">
        <OfflineIndicator
          variant="standard"
          showDuration={true}
          showCapabilities={true}
          showSyncStatus={true}
          interactive={true}
          enableTooltip={true}
          position="floating"
          educationalContext={{
            userRole: 'teacher', // Default for login page
            schoolId: educationalContext.schoolId,
            academicYear: educationalContext.academicYear,
            operationalMode: emergencyMode ? 'emergency' : 'normal',
            priorityWorkflows: ['authentication', 'user_management'],
            availableFeatures: offlineCapabilities
          }}
          onSyncTrigger={triggerSync}
        />
      </div>

      {/* Main login content */}
      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          {/* Header section */}
          <div className="text-center">
            {/* School logo and branding */}
            <div className="mx-auto h-16 w-16 flex items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
              <svg 
                className="h-10 w-10 text-blue-600 dark:text-blue-400" 
                fill="currentColor" 
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M12 3L1 9L12 15L21 9V16H23V9M5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18Z" />
              </svg>
            </div>

            {/* Page title and description */}
            <h1 className="mt-6 text-3xl font-extrabold text-gray-900 dark:text-white">
              {schoolContext?.schoolName || 'School Management System'}
            </h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Sign in to access your educational dashboard
              {isOffline && (
                <span className="block mt-1 text-orange-600 dark:text-orange-400 font-medium">
                  Working offline • {offlineCapabilities.length} features available
                </span>
              )}
            </p>
          </div>

          {/* Error alert */}
          {authState.error && (
            <Alert
              variant="error"
              title="Authentication Error"
              message={authState.error}
              dismissible={true}
              onDismiss={() => setAuthState(prev => ({ ...prev, error: null }))}
              educationalContext={{
                schoolLevel: 'district',
                userRole: 'teacher',
                complianceLevel: 'enhanced',
                requiresAcknowledgment: false,
                emergencyProtocol: false
              }}
              className="mb-6"
            />
          )}

          {/* Onboarding prompt */}
          {authState.showOnboardingPrompt && (
            <Alert
              variant="info"
              title="Welcome to the School Management System"
              message="We'll help you set up your profile and show you around the system."
              dismissible={false}
              showIcon={true}
              educationalContext={{
                schoolLevel: 'district',
                userRole: user?.role || 'teacher',
                complianceLevel: 'enhanced',
                requiresAcknowledgment: false,
                emergencyProtocol: false
              }}
              className="mb-6"
            />
          )}

          {/* Emergency mode indicator */}
          {emergencyMode && (
            <Alert
              variant="warning"
              title="Emergency Mode Active"
              message="System is operating in emergency mode due to connectivity issues. Limited functionality is available."
              dismissible={false}
              showIcon={true}
              educationalContext={{
                schoolLevel: 'district',
                userRole: 'teacher',
                complianceLevel: 'enhanced',
                requiresAcknowledgment: false,
                emergencyProtocol: true
              }}
              className="mb-6"
            />
          )}

          {/* Login form */}
          <div className="bg-white dark:bg-gray-800 py-8 px-6 shadow-lg rounded-lg border border-gray-200 dark:border-gray-700">
            <LoginForm
              redirectTo={targetRedirectUrl}
              onSuccess={handleAuthenticationSuccess}
              onError={handleAuthenticationError}
              enableOfflineLogin={canOperate}
              educationalContext={generateEducationalContext()}
              className="w-full"
              // Pass additional props from the login form specification
              showRememberMe={true}
              enableMFA={true}
              showSchoolSelection={true}
              offlineMode={isOffline}
              emergencyMode={emergencyMode}
              networkQuality={networkQuality}
              authenticationAttempts={authState.authenticationAttempts}
            />
          </div>

          {/* Additional information */}
          <div className="text-center">
            <div className="text-sm space-y-2">
              <p className="text-gray-600 dark:text-gray-400">
                Need help? Contact your school administrator.
              </p>
              
              {/* Accessibility information */}
              <p className="text-xs text-gray-500 dark:text-gray-500">
                This system is designed for accessibility. 
                <span className="sr-only">
                  Press Tab to navigate, Enter to select, and Escape to cancel.
                </span>
              </p>

              {/* Privacy compliance notice */}
              <p className="text-xs text-gray-500 dark:text-gray-500">
                Protected by FERPA and COPPA compliance standards.
              </p>

              {/* Offline capability notice */}
              {canOperate && (
                <p className="text-xs text-green-600 dark:text-green-400">
                  ✓ Offline login available for uninterrupted access
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer with system information */}
      <footer className="py-4 text-center text-xs text-gray-500 dark:text-gray-400">
        <div className="space-x-4">
          <span>School Management System v1.0.0</span>
          <span>•</span>
          <span>
            Status: {isOffline ? 'Offline' : 'Online'}
            {syncStatus && syncStatus !== 'idle' && (
              <span className="ml-1 text-blue-600 dark:text-blue-400">
                (Syncing...)
              </span>
            )}
          </span>
          {emergencyMode && (
            <>
              <span>•</span>
              <span className="text-orange-600 dark:text-orange-400">
                Emergency Mode
              </span>
            </>
          )}
        </div>
      </footer>
    </div>
  );
};

// Export default component
export default LoginPage;

// Export types for external use
export type {
  LoginPageProps,
  AuthenticationFlowState
};