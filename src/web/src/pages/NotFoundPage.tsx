import React, { useEffect, useCallback, useMemo } from 'react'; // ^18.2.0
import { useNavigate, useLocation } from 'react-router-dom'; // ^6.8.0

// Internal imports
import Layout from '../components/common/Layout/Layout';
import Button from '../components/common/Buttons/Button';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useOfflineStatus } from '../hooks/useOfflineStatus';
import { 
  getDefaultRouteForRole, 
  DASHBOARD_ROUTES, 
  AUTH_ROUTES,
  ROUTE_METADATA,
  NAVIGATION_MENU_STRUCTURE 
} from '../constants/routes';
import { UserRole } from '../types/auth';
import { handleError } from '../utils/errorHandling';

// Global constants for 404 error handling and analytics
const ERROR_404_ANALYTICS_EVENT = 'page_not_found'; // Analytics event name for 404 error tracking
const NAVIGATION_RETRY_DELAY = 1000; // Delay in milliseconds before allowing navigation retry
const ERROR_RECOVERY_SUGGESTIONS_COUNT = 3; // Maximum number of navigation suggestions to display
const OFFLINE_ERROR_CACHE_DURATION = 86400000; // 24-hour cache duration for offline error pages

// =============================================================================
// TYPE DEFINITIONS FOR 404 ERROR HANDLING
// =============================================================================

/**
 * Interface defining navigation suggestion structure with educational context 
 * and accessibility metadata for optimal user experience and educational workflow recovery.
 */
export interface NavigationSuggestion {
  route: string;
  label: string;
  description: string;
  icon: string;
  priority: number;
  offlineAccessible: boolean;
  educationalContext: string;
}

/**
 * Interface for context-aware error messages with educational guidance 
 * and compliance considerations for FERPA-appropriate error communication.
 */
export interface ErrorContextMessage {
  title: string;
  message: string;
  guidance: string;
  severity: 'info' | 'warning' | 'error';
  educationalContext: string;
}

/**
 * Interface for navigation context preservation and educational workflow continuity 
 * during error recovery and page transitions.
 */
export interface NavigationContext {
  preserveWorkflow: boolean;
  educationalWorkflow: string | null;
  replaceBrowserHistory: boolean;
  trackAnalytics: boolean;
}

/**
 * Interface for error metadata collection with educational compliance 
 * and analytics requirements for comprehensive error tracking.
 */
export interface ErrorMetadata {
  timestamp: Date;
  userAgent: string;
  referrer: string | null;
  sessionId: string;
  networkStatus: 'online' | 'offline';
  educationalContext: string | null;
}

// =============================================================================
// MAIN 404 NOT FOUND PAGE COMPONENT
// =============================================================================

/**
 * Main 404 Not Found page component providing comprehensive error handling for the School Management System PWA.
 * Implements educational context-aware error messaging, role-based navigation suggestions, offline-first functionality,
 * accessibility compliance, and FERPA-compliant error reporting for optimal user experience and educational workflow recovery.
 * 
 * Features:
 * - Educational context-aware error messaging with role-specific guidance
 * - Role-based navigation suggestions for optimal workflow recovery
 * - Offline-first functionality with network-aware content and suggestions
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * - FERPA-compliant error logging without exposing sensitive data
 * - PWA-optimized performance with proper caching and service worker integration
 * 
 * @returns Complete 404 error page with educational layout, role-based navigation, and accessibility features
 */
const NotFoundPage: React.FC = () => {
  // Initialize component state with authentication context and role identification
  const { user, isAuthenticated, hasRole } = useAuth();
  const { currentTheme, systemPreferences } = useTheme();
  const { isOffline, isOnline } = useOfflineStatus();
  const navigate = useNavigate();
  const location = useLocation();

  // Extract attempted route information from React Router location state
  const attemptedPath = location.pathname;
  const referrer = location.state?.from || document.referrer || null;
  const sessionId = user?.sessionId || 'anonymous';

  // Generate role-based navigation suggestions based on user permissions and educational workflows
  const navigationSuggestions = useMemo(() => 
    getRoleBasedNavigationSuggestions(user?.role || null, isAuthenticated, isOffline),
    [user?.role, isAuthenticated, isOffline]
  );

  // Generate context-aware error message with educational terminology and user guidance
  const errorContextMessage = useMemo(() => 
    getErrorContextMessage(attemptedPath, user?.role || null, isOffline),
    [attemptedPath, user?.role, isOffline]
  );

  // Log 404 error event with educational context for analytics and compliance tracking
  const logErrorEvent = useCallback(() => {
    const metadata: ErrorMetadata = {
      timestamp: new Date(),
      userAgent: navigator.userAgent,
      referrer,
      sessionId,
      networkStatus: isOffline ? 'offline' : 'online',
      educationalContext: user ? `${user.role}:${user.schoolId}` : null
    };

    // Use error handling utility to log 404 event with educational context
    const error404 = new Error(`404 Not Found: ${attemptedPath}`);
    handleError(error404, {
      educationalContext: {
        entityType: 'navigation',
        userId: user?.id,
        schoolId: user?.schoolId,
        affectedStudents: 0,
        complianceImpact: 'NONE' as any
      },
      userRole: user?.role,
      notifyUser: false, // Don't notify user for 404 errors
      logError: true,
      retryable: false
    }).catch(loggingError => {
      console.warn('Failed to log 404 error:', loggingError);
    });
  }, [attemptedPath, user, isOffline, referrer, sessionId]);

  // Handle navigation actions from 404 error page with educational context preservation
  const handleNavigationAction = useCallback(async (
    targetRoute: string, 
    context: NavigationContext = {
      preserveWorkflow: true,
      educationalWorkflow: null,
      replaceBrowserHistory: false,
      trackAnalytics: true
    }
  ) => {
    try {
      // Validate target route accessibility based on user role and permissions
      const routeMetadata = ROUTE_METADATA[targetRoute];
      if (routeMetadata && routeMetadata.permissions && routeMetadata.permissions.length > 0) {
        const hasPermission = routeMetadata.permissions.some(permission => 
          user && hasRole(permission as any)
        );
        if (!hasPermission) {
          throw new Error('Access denied to target route');
        }
      }

      // Check offline availability of target route for PWA functionality
      if (isOffline && routeMetadata && !routeMetadata.offlineSupport) {
        throw new Error('Target route not available offline');
      }

      // Execute navigation with React Router while maintaining educational session
      if (context.replaceBrowserHistory) {
        navigate(targetRoute, { replace: true });
      } else {
        navigate(targetRoute);
      }

      // Log navigation recovery event for educational analytics and optimization
      if (context.trackAnalytics) {
        const recoveryEvent = {
          event: 'navigation_recovery',
          from: attemptedPath,
          to: targetRoute,
          userRole: user?.role,
          workflow: context.educationalWorkflow,
          timestamp: new Date().toISOString()
        };

        // Store analytics event for background sync
        const analyticsQueue = JSON.parse(localStorage.getItem('analytics_queue') || '[]');
        analyticsQueue.push(recoveryEvent);
        localStorage.setItem('analytics_queue', JSON.stringify(analyticsQueue));
      }
    } catch (navigationError) {
      console.error('Navigation recovery failed:', navigationError);
      
      // Handle navigation errors with appropriate user feedback and fallback options
      handleError(navigationError as Error, {
        educationalContext: {
          entityType: 'navigation',
          userId: user?.id,
          schoolId: user?.schoolId,
          affectedStudents: 0,
          complianceImpact: 'NONE' as any
        },
        userRole: user?.role,
        notifyUser: true,
        logError: true,
        retryable: true
      });
    }
  }, [navigate, attemptedPath, user, hasRole, isOffline]);

  // Log error event on component mount with comprehensive educational context
  useEffect(() => {
    logErrorEvent();

    // Update document title and meta information for accessibility and SEO
    document.title = 'Page Not Found - School Management System';
    
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', 
        'The requested page was not found. Navigate back to your educational dashboard or use the suggestions below.'
      );
    }

    // Announce error to screen readers for accessibility compliance
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = `${errorContextMessage.title}. ${errorContextMessage.message}. Navigation suggestions are available.`;
    document.body.appendChild(announcement);

    // Cleanup announcement element
    return () => {
      if (document.body.contains(announcement)) {
        document.body.removeChild(announcement);
      }
    };
  }, [logErrorEvent, errorContextMessage]);

  // Render educational layout structure with appropriate header, content, and footer configuration
  return (
    <Layout
      showHeader={true}
      showSidebar={false} // Hide sidebar for error page to focus on recovery
      showFooter={true}
    >
      {/* Main content area with role="main" for screen reader navigation */}
      <main 
        role="main" 
        className="flex-1 flex items-center justify-center min-h-screen p-4"
        aria-labelledby="error-title"
        aria-describedby="error-description"
      >
        <div className="max-w-2xl w-full text-center space-y-8">
          {/* Error illustration and status indicator */}
          <div className="space-y-4">
            {/* Large 404 display with educational theming */}
            <div 
              className={`text-9xl font-bold ${
                currentTheme.mode === 'dark' 
                  ? 'text-gray-400' 
                  : 'text-gray-300'
              } select-none`}
              aria-hidden="true"
            >
              404
            </div>

            {/* Offline indicator if applicable */}
            {isOffline && (
              <div 
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm ${
                  currentTheme.mode === 'dark'
                    ? 'bg-orange-900 text-orange-200'
                    : 'bg-orange-100 text-orange-800'
                }`}
                role="status"
                aria-label="Currently offline"
              >
                <svg 
                  className="w-4 h-4 mr-2" 
                  fill="currentColor" 
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 6.707 6.293a1 1 0 00-1.414 1.414L8.586 11l-3.293 3.293a1 1 0 001.414 1.414L10 12.414l3.293 3.293a1 1 0 001.414-1.414L11.414 11l3.293-3.293z" clipRule="evenodd" />
                </svg>
                Offline Mode
              </div>
            )}
          </div>

          {/* Error message with educational context */}
          <div className="space-y-4">
            <h1 
              id="error-title"
              className={`text-3xl font-bold ${
                currentTheme.mode === 'dark' 
                  ? 'text-white' 
                  : 'text-gray-900'
              }`}
            >
              {errorContextMessage.title}
            </h1>

            <div 
              id="error-description"
              className="space-y-2"
            >
              <p 
                className={`text-lg ${
                  currentTheme.mode === 'dark' 
                    ? 'text-gray-300' 
                    : 'text-gray-600'
                }`}
              >
                {errorContextMessage.message}
              </p>

              <p 
                className={`text-base ${
                  currentTheme.mode === 'dark' 
                    ? 'text-gray-400' 
                    : 'text-gray-500'
                }`}
              >
                {errorContextMessage.guidance}
              </p>

              {/* Educational context information */}
              {errorContextMessage.educationalContext && (
                <p 
                  className={`text-sm italic ${
                    currentTheme.mode === 'dark' 
                      ? 'text-gray-500' 
                      : 'text-gray-400'
                  }`}
                >
                  {errorContextMessage.educationalContext}
                </p>
              )}
            </div>
          </div>

          {/* Role-specific navigation suggestions */}
          {navigationSuggestions.length > 0 && (
            <div className="space-y-4">
              <h2 
                className={`text-xl font-semibold ${
                  currentTheme.mode === 'dark' 
                    ? 'text-white' 
                    : 'text-gray-900'
                }`}
              >
                Suggested Actions
              </h2>

              <div 
                className="grid gap-4 md:grid-cols-3"
                role="navigation"
                aria-label="Recovery navigation suggestions"
              >
                {navigationSuggestions.slice(0, ERROR_RECOVERY_SUGGESTIONS_COUNT).map((suggestion, index) => (
                  <Button
                    key={suggestion.route}
                    variant={index === 0 ? 'primary' : 'secondary'}
                    size="lg"
                    onClick={() => handleNavigationAction(suggestion.route, {
                      preserveWorkflow: true,
                      educationalWorkflow: suggestion.educationalContext,
                      replaceBrowserHistory: false,
                      trackAnalytics: true
                    })}
                    className="h-auto p-4 text-left flex flex-col items-start space-y-2"
                    aria-label={`${suggestion.label}: ${suggestion.description}`}
                  >
                    <div className="flex items-center space-x-2">
                      <span aria-hidden="true">{suggestion.icon}</span>
                      <span className="font-medium">{suggestion.label}</span>
                    </div>
                    <span className="text-sm opacity-80">
                      {suggestion.description}
                    </span>
                    {suggestion.offlineAccessible && isOffline && (
                      <span className="text-xs bg-green-500 bg-opacity-20 text-green-600 px-2 py-1 rounded">
                        Available Offline
                      </span>
                    )}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Additional recovery options */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              variant="ghost"
              size="md"
              onClick={() => window.history.back()}
              className="flex items-center space-x-2"
              aria-label="Go back to previous page"
            >
              <svg 
                className="w-4 h-4" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Go Back</span>
            </Button>

            <Button
              variant="ghost"
              size="md"
              onClick={() => handleNavigationAction(
                isAuthenticated ? getDefaultRouteForRole(user?.role) : AUTH_ROUTES.LOGIN,
                {
                  preserveWorkflow: false,
                  educationalWorkflow: null,
                  replaceBrowserHistory: true,
                  trackAnalytics: true
                }
              )}
              className="flex items-center space-x-2"
              aria-label={isAuthenticated ? "Go to your dashboard" : "Go to login page"}
            >
              <svg 
                className="w-4 h-4" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              <span>{isAuthenticated ? 'Dashboard' : 'Login'}</span>
            </Button>
          </div>

          {/* PWA-specific offline guidance */}
          {isOffline && (
            <div 
              className={`p-4 rounded-lg border ${
                currentTheme.mode === 'dark'
                  ? 'bg-blue-900 bg-opacity-20 border-blue-800 text-blue-200'
                  : 'bg-blue-50 border-blue-200 text-blue-700'
              }`}
              role="status"
              aria-label="Offline mode information"
            >
              <div className="flex items-start space-x-3">
                <svg 
                  className="w-5 h-5 mt-0.5 flex-shrink-0" 
                  fill="currentColor" 
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <div className="flex-1">
                  <h3 className="font-medium">You're currently offline</h3>
                  <p className="text-sm mt-1">
                    Core educational features remain available. Your work will sync automatically when you're back online.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </Layout>
  );
};

// =============================================================================
// HELPER FUNCTIONS FOR EDUCATIONAL NAVIGATION AND ERROR HANDLING
// =============================================================================

/**
 * Generates contextual navigation suggestions based on educational user role, permissions, 
 * and current workflow context. Provides intelligent route recommendations for optimal 
 * educational workflow recovery from 404 errors.
 * 
 * @param userRole - Current user's educational role for context-aware suggestions
 * @param isAuthenticated - Authentication status for suggestion filtering
 * @param isOffline - Offline status for offline-capable route filtering
 * @returns Array of contextual navigation suggestions with educational workflow guidance
 */
function getRoleBasedNavigationSuggestions(
  userRole: UserRole | null, 
  isAuthenticated: boolean, 
  isOffline: boolean
): NavigationSuggestion[] {
  const suggestions: NavigationSuggestion[] = [];

  // Generate role-specific primary navigation suggestions for educational workflows
  if (!isAuthenticated) {
    suggestions.push({
      route: AUTH_ROUTES.LOGIN,
      label: 'Sign In',
      description: 'Access your educational dashboard',
      icon: '🔐',
      priority: 1,
      offlineAccessible: false,
      educationalContext: 'Authentication required for school system access'
    });
    return suggestions;
  }

  // Role-based suggestions with educational workflow context
  switch (userRole) {
    case UserRole.PRINCIPAL:
      suggestions.push(
        {
          route: DASHBOARD_ROUTES.ROOT,
          label: 'Principal Dashboard',
          description: 'School overview and administrative tools',
          icon: '🏫',
          priority: 1,
          offlineAccessible: true,
          educationalContext: 'Administrative oversight and school management'
        },
        {
          route: '/students',
          label: 'Student Management',
          description: 'Enrollment and student records',
          icon: '👨‍🎓',
          priority: 2,
          offlineAccessible: true,
          educationalContext: 'Student data management and enrollment'
        },
        {
          route: '/staff',
          label: 'Staff Management',
          description: 'Teacher and staff oversight',
          icon: '👩‍🏫',
          priority: 3,
          offlineAccessible: true,
          educationalContext: 'Personnel management and staff coordination'
        }
      );
      break;

    case UserRole.TEACHER:
      suggestions.push(
        {
          route: DASHBOARD_ROUTES.ROOT,
          label: 'Teacher Dashboard',
          description: 'Your classes and assignments',
          icon: '📚',
          priority: 1,
          offlineAccessible: true,
          educationalContext: 'Classroom management and student progress'
        },
        {
          route: '/attendance',
          label: 'Take Attendance',
          description: 'Daily attendance tracking',
          icon: '✅',
          priority: 2,
          offlineAccessible: true,
          educationalContext: 'Student attendance management'
        },
        {
          route: '/students',
          label: 'My Students',
          description: 'View assigned student information',
          icon: '👨‍🎓',
          priority: 3,
          offlineAccessible: true,
          educationalContext: 'Student roster and academic tracking'
        }
      );
      break;

    case UserRole.SUPPLY_OFFICER:
      suggestions.push(
        {
          route: DASHBOARD_ROUTES.ROOT,
          label: 'Supply Dashboard',
          description: 'Inventory management overview',
          icon: '📦',
          priority: 1,
          offlineAccessible: true,
          educationalContext: 'Educational supply chain management'
        },
        {
          route: '/supplies',
          label: 'Manage Inventory',
          description: 'Supply tracking and allocation',
          icon: '📋',
          priority: 2,
          offlineAccessible: true,
          educationalContext: 'Educational resource distribution'
        },
        {
          route: '/infrastructure',
          label: 'Infrastructure',
          description: 'Facility and equipment status',
          icon: '🏗️',
          priority: 3,
          offlineAccessible: true,
          educationalContext: 'School facility and infrastructure management'
        }
      );
      break;

    case UserRole.DISTRICT_ADMIN:
      suggestions.push(
        {
          route: DASHBOARD_ROUTES.ROOT,
          label: 'District Dashboard',
          description: 'Multi-school administrative overview',
          icon: '🌐',
          priority: 1,
          offlineAccessible: true,
          educationalContext: 'District-wide educational administration'
        },
        {
          route: '/reports',
          label: 'District Reports',
          description: 'Performance and compliance reports',
          icon: '📊',
          priority: 2,
          offlineAccessible: true,
          educationalContext: 'Educational data analytics and reporting'
        },
        {
          route: '/schools',
          label: 'School Management',
          description: 'Manage schools in district',
          icon: '🏫',
          priority: 3,
          offlineAccessible: true,
          educationalContext: 'Multi-school coordination and oversight'
        }
      );
      break;

    default:
      suggestions.push({
        route: DASHBOARD_ROUTES.ROOT,
        label: 'Dashboard',
        description: 'Return to your main dashboard',
        icon: '🏠',
        priority: 1,
        offlineAccessible: true,
        educationalContext: 'Main educational system dashboard'
      });
  }

  // Filter offline-inaccessible routes when offline
  if (isOffline) {
    return suggestions.filter(suggestion => suggestion.offlineAccessible);
  }

  return suggestions.sort((a, b) => a.priority - b.priority);
}

/**
 * Generates context-aware error messages for 404 pages with educational terminology, 
 * role-specific guidance, and appropriate privacy compliance. Provides user-friendly 
 * error communication while maintaining FERPA compliance.
 * 
 * @param attemptedPath - The route path that resulted in 404 error
 * @param userRole - Current user role for context-appropriate messaging
 * @param isOffline - Offline status for network-aware messaging
 * @returns Context-appropriate error message with educational guidance and next steps
 */
function getErrorContextMessage(
  attemptedPath: string, 
  userRole: UserRole | null, 
  isOffline: boolean
): ErrorContextMessage {
  let title = 'Page Not Found';
  let message = 'The requested page could not be located in the school management system.';
  let guidance = 'Please use the navigation suggestions below to return to your educational workflow.';
  let severity: 'info' | 'warning' | 'error' = 'error';
  let educationalContext = '';

  // Analyze attempted path for educational context
  if (attemptedPath.includes('/student')) {
    title = 'Student Page Not Found';
    message = 'The requested student information page is not available.';
    guidance = 'You may not have permission to access this student data, or the student record may not exist.';
    educationalContext = 'Student data access is restricted to authorized educational personnel only.';
  } else if (attemptedPath.includes('/class') || attemptedPath.includes('/course')) {
    title = 'Class Page Not Found';
    message = 'The requested class or course page could not be found.';
    guidance = 'The class may have been moved or is no longer active for this academic year.';
    educationalContext = 'Class access is limited to assigned teachers and administrators.';
  } else if (attemptedPath.includes('/supply') || attemptedPath.includes('/inventory')) {
    title = 'Supply Page Not Found';
    message = 'The requested supply or inventory page is not available.';
    guidance = 'Supply information may be restricted based on your role permissions.';
    educationalContext = 'Supply management access is limited to supply officers and administrators.';
  } else if (attemptedPath.includes('/report')) {
    title = 'Report Not Found';
    message = 'The requested report or analytics page could not be located.';
    guidance = 'Report access depends on your educational role and data permissions.';
    educationalContext = 'Educational reports contain sensitive data and access is carefully controlled.';
  }

  // Apply role-specific messaging
  if (userRole) {
    switch (userRole) {
      case UserRole.TEACHER:
        if (attemptedPath.includes('/admin') || attemptedPath.includes('/district')) {
          title = 'Administrative Page Not Available';
          message = 'This administrative page is not accessible with your teacher account.';
          guidance = 'Teachers have access to classroom management and student tracking features.';
          educationalContext = 'Administrative functions are restricted to principals and administrators.';
          severity = 'warning';
        }
        break;

      case UserRole.SUPPLY_OFFICER:
        if (attemptedPath.includes('/student') || attemptedPath.includes('/grade')) {
          title = 'Student Data Not Available';
          message = 'Student information pages are not accessible with your supply officer account.';
          guidance = 'Supply officers have access to inventory and infrastructure management features.';
          educationalContext = 'Student data access is restricted to educational staff only.';
          severity = 'warning';
        }
        break;

      case UserRole.PRINCIPAL:
        guidance = 'As a principal, you have access to most school management features. Please use the suggestions below.';
        educationalContext = 'Principal access includes school-wide data with appropriate educational oversight.';
        break;

      case UserRole.DISTRICT_ADMIN:
        guidance = 'As a district administrator, you have broad access to educational data across multiple schools.';
        educationalContext = 'District admin access includes multi-school data with comprehensive oversight permissions.';
        break;
    }
  }

  // Apply offline-specific messaging
  if (isOffline) {
    title = `${title} (Offline)`;
    message = `${message} Some features may not be available while offline.`;
    guidance = 'You can continue using cached educational features. Data will sync when you\'re back online.';
    severity = 'info';
  }

  return {
    title,
    message,
    guidance,
    severity,
    educationalContext
  };
}

/**
 * Validates whether a suggested navigation route supports offline access for PWA functionality.
 * Ensures navigation suggestions account for current network status and offline capabilities.
 * 
 * @param routePath - Route path to validate for offline accessibility
 * @param userRole - User role for role-specific offline route filtering
 * @returns True if route supports offline access, false if online connectivity required
 */
function isRouteOfflineAccessible(routePath: string, userRole: UserRole | null): boolean {
  // Check route against service worker cache manifest for offline availability
  const routeMetadata = ROUTE_METADATA[routePath];
  if (routeMetadata && routeMetadata.offlineSupport !== undefined) {
    return routeMetadata.offlineSupport;
  }

  // Apply default offline accessibility rules based on route patterns
  const offlineRoutePatterns = [
    '/dashboard',
    '/students',
    '/classes',
    '/attendance',
    '/supplies',
    '/infrastructure'
  ];

  const onlineOnlyPatterns = [
    '/api/',
    '/sync',
    '/export',
    '/admin/system'
  ];

  // Check if route requires online connectivity
  if (onlineOnlyPatterns.some(pattern => routePath.includes(pattern))) {
    return false;
  }

  // Check if route has offline support
  if (offlineRoutePatterns.some(pattern => routePath.startsWith(pattern))) {
    return true;
  }

  // Default to requiring online connectivity for unknown routes
  return false;
}

export default NotFoundPage;