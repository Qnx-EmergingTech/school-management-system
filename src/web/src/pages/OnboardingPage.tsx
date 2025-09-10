import React, { useState, useEffect, useCallback } from 'react'; // ^18.2.0
import { useNavigate, useLocation } from 'react-router-dom'; // ^6.8.0

// Internal component imports
import { OnboardingFlow } from '../components/onboarding/OnboardingFlow';
import { Layout } from '../components/common/Layout/Layout';

// Hook imports
import { useAuth } from '../contexts/AuthContext';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useOfflineStatus } from '../hooks/useOfflineStatus';

// Route and type imports
import { getDefaultRouteForRole, SPECIAL_ROUTES, DASHBOARD_ROUTES } from '../constants/routes';
import { UserRole } from '../types/auth';

// Global constants for onboarding page configuration
const ONBOARDING_COMPLETION_STORAGE_KEY = 'school_management_onboarding_completed'; // localStorage key for onboarding completion status
const ONBOARDING_PAGE_TITLE = 'Welcome to School Management System - Setup Guide'; // Page title for accessibility and SEO
const ONBOARDING_SUCCESS_ANALYTICS_EVENT = 'onboarding_completed_successfully'; // Analytics event for successful onboarding completion
const ONBOARDING_ABANDONMENT_ANALYTICS_EVENT = 'onboarding_abandoned'; // Analytics event for onboarding process abandonment
const DEFAULT_EDUCATIONAL_CONTEXT = { schoolYear: new Date().getFullYear(), isNewUser: true }; // Default educational context for onboarding

/**
 * Interface for comprehensive onboarding page configuration with educational context,
 * layout settings, analytics tracking, and accessibility options.
 */
export interface OnboardingPageConfig {
  layoutConfig: {
    showSidebar: boolean;
    showHeader: boolean;
    showFooter: boolean;
  };
  flowConfig: {
    initialStep: number;
    enableAnalytics: boolean;
    educationalContext: EducationalContext | null;
  };
  educationalContext: EducationalContext;
  analyticsConfig: {
    trackingEnabled: boolean;
    sessionId: string;
    userId: string | null;
  };
  accessibilityConfig: {
    highContrastMode: boolean;
    screenReaderOptimized: boolean;
    keyboardNavigationEnabled: boolean;
  };
}

/**
 * Interface for onboarding completion data storage and analytics tracking
 * with educational context preservation and compliance requirements.
 */
export interface OnboardingCompletionData {
  completedAt: number;
  selectedRole: UserRole;
  educationalContext: EducationalContext;
  pwaInstalled: boolean;
  completionDuration: number;
  stepsCompleted: number[];
}

/**
 * Interface for educational context during onboarding with school information,
 * academic year, and new user status for role-specific customization.
 */
interface EducationalContext {
  schoolYear: number;
  isNewUser: boolean;
  schoolId?: string;
  districtId?: string;
}

/**
 * Interface for onboarding result from OnboardingFlow component with complete
 * user setup information and educational context.
 */
interface OnboardingResult {
  selectedRole: UserRole;
  educationalContext: EducationalContext;
  pwaInstalled: boolean;
  completedSteps: number[];
  preferences: {
    theme: string;
    language: string;
    notifications: boolean;
  };
  deviceInfo: {
    isMobile: boolean;
    supportsNotifications: boolean;
    isStandalone: boolean;
  };
}

/**
 * Interface for onboarding state management with progress tracking,
 * error handling, and completion status.
 */
interface OnboardingState {
  isCompleted: boolean;
  currentStep: number;
  startTime: number;
  completedSteps: number[];
  lastActivity: number;
}

/**
 * Main onboarding page component providing comprehensive new user experience orchestration
 * with educational role setup, offline-first tutorial, PWA installation guidance, and seamless
 * transition to role-appropriate dashboards. Manages page-level state, authentication integration,
 * route handling, and educational compliance for optimal onboarding experience.
 */
const OnboardingPage: React.FC = () => {
  // Authentication and user context
  const { state: authState, isAuthenticated, user, login } = useAuth();
  
  // Navigation and routing
  const navigate = useNavigate();
  const location = useLocation();
  
  // Network and offline status
  const { isOffline, isOnline } = useOfflineStatus();
  
  // Local storage for onboarding completion tracking
  const [onboardingCompletionData, setOnboardingCompletionData] = useLocalStorage<OnboardingCompletionData | null>(
    ONBOARDING_COMPLETION_STORAGE_KEY,
    null
  );
  
  // Page-level state management
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [onboardingState, setOnboardingState] = useState<OnboardingState>({
    isCompleted: false,
    currentStep: 0,
    startTime: Date.now(),
    completedSteps: [],
    lastActivity: Date.now()
  });
  const [pageConfig, setPageConfig] = useState<OnboardingPageConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  /**
   * Validates whether current user requires onboarding experience based on authentication
   * state, previous completion status, and educational context. Provides intelligent
   * onboarding flow determination for new and returning users.
   */
  const checkOnboardingRequirement = useCallback((): boolean => {
    // Check if user is authenticated and has valid session
    if (!isAuthenticated || !user) {
      return true; // Require onboarding for unauthenticated users
    }

    // Check if onboarding was previously completed
    if (onboardingCompletionData?.completedAt) {
      // Check if role has changed requiring re-onboarding
      if (onboardingCompletionData.selectedRole !== user.role) {
        return true;
      }
      
      // Check if educational context has changed significantly
      const currentYear = new Date().getFullYear();
      if (onboardingCompletionData.educationalContext.schoolYear !== currentYear) {
        return true;
      }
      
      return false; // Onboarding not required
    }

    // Check if user has accessed core system features
    if (user.lastLoginAt && (Date.now() - user.lastLoginAt) > (7 * 24 * 60 * 60 * 1000)) {
      return true; // Require onboarding if inactive for more than 7 days
    }

    return true; // Default to requiring onboarding for new users
  }, [isAuthenticated, user, onboardingCompletionData]);

  /**
   * Initializes analytics tracking for onboarding experience with educational context,
   * user information, and PWA capabilities. Provides comprehensive data collection
   * for onboarding effectiveness measurement and improvement.
   */
  const initializeOnboardingAnalytics = useCallback((educationalContext: EducationalContext): void => {
    try {
      // Initialize analytics session with educational context
      const analyticsData = {
        event: 'onboarding_started',
        timestamp: Date.now(),
        educationalContext,
        userAgent: navigator.userAgent,
        isStandalone: window.matchMedia('(display-mode: standalone)').matches,
        supportsServiceWorker: 'serviceWorker' in navigator,
        supportsNotifications: 'Notification' in window,
        screenResolution: `${screen.width}x${screen.height}`,
        language: navigator.language,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      };

      // Track onboarding start event
      if (typeof window !== 'undefined' && (window as any).analytics) {
        (window as any).analytics.track('onboarding_started', analyticsData);
      }

      console.log('[OnboardingPage] Analytics initialized:', analyticsData);
    } catch (error) {
      console.error('[OnboardingPage] Analytics initialization failed:', error);
    }
  }, []);

  /**
   * Generates comprehensive page configuration based on user authentication state,
   * educational context, device capabilities, and accessibility preferences.
   * Provides optimized onboarding experience configuration for different educational environments.
   */
  const getOnboardingPageConfiguration = useCallback((
    authState: any,
    isOffline: boolean
  ): OnboardingPageConfig => {
    const educationalContext: EducationalContext = {
      ...DEFAULT_EDUCATIONAL_CONTEXT,
      schoolId: user?.schoolId,
      districtId: user?.districtId
    };

    return {
      layoutConfig: {
        showSidebar: false, // Hide sidebar during onboarding for focus
        showHeader: true, // Keep header for branding and accessibility
        showFooter: false // Hide footer to maximize content area
      },
      flowConfig: {
        initialStep: onboardingState.currentStep,
        enableAnalytics: true,
        educationalContext
      },
      educationalContext,
      analyticsConfig: {
        trackingEnabled: !isOffline, // Disable tracking when offline
        sessionId: `onboarding_${Date.now()}`,
        userId: user?.id || null
      },
      accessibilityConfig: {
        highContrastMode: user?.preferences?.accessibility?.highContrast || false,
        screenReaderOptimized: user?.preferences?.accessibility?.screenReader || false,
        keyboardNavigationEnabled: user?.preferences?.accessibility?.keyboardNavigation || true
      }
    };
  }, [user, onboardingState.currentStep]);

  /**
   * Manages route redirection logic for post-onboarding navigation with role-based routing,
   * educational context preservation, and accessibility considerations. Ensures seamless
   * transition to appropriate dashboard functionality.
   */
  const handleRouteRedirection = useCallback(async (
    userRole: UserRole,
    educationalContext: EducationalContext
  ): Promise<void> => {
    try {
      // Validate role and educational context
      if (!userRole || !Object.values(UserRole).includes(userRole)) {
        throw new Error('Invalid user role for redirection');
      }

      // Determine appropriate dashboard route
      const defaultRoute = getDefaultRouteForRole(userRole);
      
      if (!defaultRoute) {
        console.error('[OnboardingPage] No default route found for role:', userRole);
        navigate('/dashboard'); // Fallback to generic dashboard
        return;
      }

      // Preserve educational context in navigation state
      const navigationState = {
        fromOnboarding: true,
        educationalContext,
        completedAt: Date.now(),
        role: userRole
      };

      console.log('[OnboardingPage] Redirecting to:', defaultRoute, 'with state:', navigationState);

      // Navigate to role-specific dashboard with context
      navigate(defaultRoute, { 
        state: navigationState,
        replace: true // Replace history entry to prevent back navigation to onboarding
      });

    } catch (error) {
      console.error('[OnboardingPage] Route redirection failed:', error);
      setError('Failed to navigate to dashboard. Please try again.');
    }
  }, [navigate]);

  /**
   * Handles successful onboarding completion with role assignment, authentication integration,
   * analytics tracking, and navigation to appropriate dashboard. Ensures secure transition
   * from onboarding to productive system use with educational context preservation.
   */
  const handleOnboardingComplete = useCallback(async (result: OnboardingResult): Promise<void> => {
    try {
      setIsLoading(true);

      // Extract and validate onboarding result data
      const {
        selectedRole,
        educationalContext,
        pwaInstalled,
        completedSteps,
        preferences,
        deviceInfo
      } = result;

      if (!selectedRole || !Object.values(UserRole).includes(selectedRole)) {
        throw new Error('Invalid role selection during onboarding completion');
      }

      // Create completion data for storage
      const completionData: OnboardingCompletionData = {
        completedAt: Date.now(),
        selectedRole,
        educationalContext,
        pwaInstalled,
        completionDuration: Date.now() - onboardingState.startTime,
        stepsCompleted: completedSteps
      };

      // Store completion data in localStorage
      setOnboardingCompletionData(completionData);

      // Update onboarding state
      setOnboardingState(prev => ({
        ...prev,
        isCompleted: true,
        completedSteps,
        lastActivity: Date.now()
      }));

      // Track completion analytics
      if (isOnline) {
        const analyticsData = {
          event: ONBOARDING_SUCCESS_ANALYTICS_EVENT,
          selectedRole,
          educationalContext,
          completionDuration: completionData.completionDuration,
          pwaInstalled,
          deviceInfo,
          completedSteps: completedSteps.length,
          timestamp: Date.now()
        };

        if (typeof window !== 'undefined' && (window as any).analytics) {
          (window as any).analytics.track(ONBOARDING_SUCCESS_ANALYTICS_EVENT, analyticsData);
        }
      }

      console.log('[OnboardingPage] Onboarding completed successfully:', completionData);

      // Navigate to appropriate dashboard
      await handleRouteRedirection(selectedRole, educationalContext);

    } catch (error) {
      console.error('[OnboardingPage] Onboarding completion failed:', error);
      setError(error instanceof Error ? error.message : 'Onboarding completion failed');
    } finally {
      setIsLoading(false);
    }
  }, [
    onboardingState.startTime,
    setOnboardingCompletionData,
    isOnline,
    handleRouteRedirection
  ]);

  /**
   * Manages onboarding process errors with user-friendly messaging, recovery options,
   * and educational context preservation. Provides comprehensive error handling for
   * authentication failures, network issues, and validation problems.
   */
  const handleOnboardingError = useCallback((error: Error, stepData?: any): void => {
    console.error('[OnboardingPage] Onboarding error occurred:', error, stepData);

    // Classify error type for appropriate response
    let errorMessage = 'An unexpected error occurred during onboarding.';
    let recoveryActions: string[] = [];

    if (error.message.includes('network') || error.message.includes('offline')) {
      errorMessage = 'Network connectivity issue. You can continue offline or try again when connected.';
      recoveryActions = ['Continue in offline mode', 'Retry when online'];
    } else if (error.message.includes('authentication') || error.message.includes('auth')) {
      errorMessage = 'Authentication error. Please verify your credentials and try again.';
      recoveryActions = ['Retry login', 'Contact administrator'];
    } else if (error.message.includes('role') || error.message.includes('permission')) {
      errorMessage = 'Role assignment error. Please verify your educational role and try again.';
      recoveryActions = ['Select different role', 'Contact administrator'];
    }

    // Track error analytics
    if (isOnline) {
      const errorData = {
        event: ONBOARDING_ABANDONMENT_ANALYTICS_EVENT,
        error: error.message,
        step: stepData?.currentStep || onboardingState.currentStep,
        timestamp: Date.now(),
        userAgent: navigator.userAgent,
        educationalContext: pageConfig?.educationalContext
      };

      if (typeof window !== 'undefined' && (window as any).analytics) {
        (window as any).analytics.track(ONBOARDING_ABANDONMENT_ANALYTICS_EVENT, errorData);
      }
    }

    // Update error state with recovery information
    setError(`${errorMessage} Recovery options: ${recoveryActions.join(', ')}`);

    // Preserve current progress for recovery
    setOnboardingState(prev => ({
      ...prev,
      lastActivity: Date.now()
    }));
  }, [isOnline, onboardingState.currentStep, pageConfig?.educationalContext]);

  // Initialize page configuration on mount and authentication changes
  useEffect(() => {
    const initializePage = async (): Promise<void> => {
      try {
        setIsLoading(true);
        setError(null);

        // Set document title for accessibility and SEO
        document.title = ONBOARDING_PAGE_TITLE;

        // Add meta description for SEO
        let metaDescription = document.querySelector('meta[name="description"]');
        if (!metaDescription) {
          metaDescription = document.createElement('meta');
          metaDescription.setAttribute('name', 'description');
          document.head.appendChild(metaDescription);
        }
        metaDescription.setAttribute('content', 'Complete setup guide for School Management System with role selection, offline tutorial, and PWA installation.');

        // Check if onboarding is required
        const requiresOnboarding = checkOnboardingRequirement();
        
        if (!requiresOnboarding && isAuthenticated && user) {
          // User doesn't need onboarding, redirect to appropriate dashboard
          const defaultRoute = getDefaultRouteForRole(user.role);
          if (defaultRoute) {
            navigate(defaultRoute, { replace: true });
            return;
          }
        }

        // Generate page configuration
        const config = getOnboardingPageConfiguration(authState, isOffline);
        setPageConfig(config);

        // Initialize analytics
        initializeOnboardingAnalytics(config.educationalContext);

        console.log('[OnboardingPage] Page initialized with config:', config);

      } catch (error) {
        console.error('[OnboardingPage] Page initialization failed:', error);
        setError('Failed to initialize onboarding page. Please refresh and try again.');
      } finally {
        setIsLoading(false);
      }
    };

    initializePage();
  }, [
    authState,
    isAuthenticated,
    user,
    isOffline,
    navigate,
    checkOnboardingRequirement,
    getOnboardingPageConfiguration,
    initializeOnboardingAnalytics
  ]);

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      // Track abandonment if onboarding was not completed
      if (!onboardingState.isCompleted && isOnline) {
        const abandonmentData = {
          event: ONBOARDING_ABANDONMENT_ANALYTICS_EVENT,
          reason: 'component_unmount',
          currentStep: onboardingState.currentStep,
          timeSpent: Date.now() - onboardingState.startTime,
          timestamp: Date.now()
        };

        if (typeof window !== 'undefined' && (window as any).analytics) {
          (window as any).analytics.track(ONBOARDING_ABANDONMENT_ANALYTICS_EVENT, abandonmentData);
        }
      }
    };
  }, [onboardingState.isCompleted, onboardingState.currentStep, onboardingState.startTime, isOnline]);

  // Show loading state during initialization
  if (isLoading || !pageConfig) {
    return (
      <Layout
        showSidebar={false}
        showHeader={true}
        showFooter={false}
      >
        <div className="flex items-center justify-center min-h-screen bg-gray-50" role="status" aria-label="Loading onboarding page">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4" aria-hidden="true"></div>
            <h2 className="text-xl font-semibold text-gray-700 mb-2">Preparing Your Onboarding Experience</h2>
            <p className="text-gray-600">
              {isOffline ? 'Working in offline mode...' : 'Loading educational setup guide...'}
            </p>
          </div>
        </div>
      </Layout>
    );
  }

  // Show error state with recovery options
  if (error) {
    return (
      <Layout
        showSidebar={false}
        showHeader={true}
        showFooter={false}
      >
        <div className="flex items-center justify-center min-h-screen bg-gray-50">
          <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6 text-center" role="alert">
            <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.694-.833-2.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">Onboarding Setup Issue</h2>
            <p className="text-gray-600 mb-4">{error}</p>
            <div className="space-y-2">
              <button
                onClick={() => window.location.reload()}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                type="button"
              >
                Refresh Page
              </button>
              {isAuthenticated && (
                <button
                  onClick={() => navigate('/dashboard')}
                  className="w-full bg-gray-600 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                  type="button"
                >
                  Skip to Dashboard
                </button>
              )}
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  // Render main onboarding page
  return (
    <Layout
      showSidebar={pageConfig.layoutConfig.showSidebar}
      showHeader={pageConfig.layoutConfig.showHeader}
      showFooter={pageConfig.layoutConfig.showFooter}
    >
      <main 
        className="flex-1 bg-gradient-to-br from-blue-50 via-white to-indigo-50 min-h-screen"
        role="main"
        aria-labelledby="onboarding-title"
      >
        {/* Accessibility-focused page header */}
        <div className="sr-only">
          <h1 id="onboarding-title">School Management System Onboarding</h1>
          <p>Complete setup guide with role selection, offline tutorial, and app installation.</p>
        </div>

        {/* Offline status indicator */}
        {isOffline && (
          <div className="bg-amber-100 border-l-4 border-amber-500 p-4" role="status">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-amber-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-amber-700">
                  <strong>Working Offline:</strong> You can complete onboarding without internet connection. 
                  Your progress will be saved and synced when you're back online.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Main onboarding flow container */}
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <OnboardingFlow
            onComplete={handleOnboardingComplete}
            onError={handleOnboardingError}
            initialStep={pageConfig.flowConfig.initialStep}
            educationalContext={pageConfig.flowConfig.educationalContext}
            enableAnalytics={pageConfig.flowConfig.enableAnalytics && isOnline}
            accessibilityConfig={pageConfig.accessibilityConfig}
            offlineMode={isOffline}
          />
        </div>

        {/* Progress persistence indicator */}
        <div className="fixed bottom-4 right-4 bg-white rounded-lg shadow-lg p-3 max-w-xs" role="status">
          <div className="flex items-center text-sm text-gray-600">
            <svg className="w-4 h-4 text-green-500 mr-2" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span>Progress automatically saved</span>
          </div>
        </div>
      </main>
    </Layout>
  );
};

export default OnboardingPage;

// Export additional interfaces and types for external use
export type { OnboardingPageConfig, OnboardingCompletionData };