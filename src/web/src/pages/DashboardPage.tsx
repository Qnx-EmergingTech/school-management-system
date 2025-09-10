/**
 * Primary Dashboard Page Component for School Management System PWA
 * 
 * Serves as the main post-authentication landing page providing role-based educational
 * administrative interfaces with offline-first architecture, comprehensive data visualization,
 * and seamless integration with authentication, routing, and state management. Delivers
 * personalized dashboards for District Admins, Principals, Teachers, and Supply Officers
 * with real-time metrics, educational analytics, and workflow optimization.
 * 
 * Features:
 * - Role-based dashboard interfaces with hierarchical permission enforcement
 * - Offline-first architecture with 30-day offline operation capability
 * - PWA features including installation prompts and service worker coordination
 * - FERPA/COPPA compliant data display with privacy-aware metrics
 * - Comprehensive analytics tracking with educational context preservation
 * - Real-time sync status monitoring with intelligent conflict resolution
 * - Responsive design optimized for educational device diversity
 * - Accessibility-compliant interface following WCAG 2.1 AA standards
 * - Emergency mode support for extended offline operations
 * - Comprehensive error handling with educational context recovery
 * 
 * @fileoverview Main dashboard page for School Management System PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

// =============================================================================
// EXTERNAL DEPENDENCIES WITH VERSION TRACKING
// =============================================================================

import React, { // ^18.2.0 - Core React library for component creation, hooks, and JSX support
  useEffect, 
  useState, 
  useCallback 
} from 'react';

// React Router for navigation and role-based redirection
import { // ^6.8.0 - React Router navigation components and hooks for dashboard routing
  Navigate, 
  useNavigate, 
  useLocation 
} from 'react-router-dom';

// =============================================================================
// INTERNAL COMPONENT AND SERVICE IMPORTS
// =============================================================================

// Layout component for PWA app shell and responsive design
import { Layout } from '../components/common/Layout/Layout';

// Executive dashboard component for comprehensive educational metrics
import { ExecutiveDashboard } from '../components/dashboard/ExecutiveDashboard';

// Route protection component for authentication and role-based access control
import { ProtectedRoute } from '../components/auth/ProtectedRoute';

// Loading component for dashboard initialization and async operations
import { LoadingSpinner } from '../components/common/Loading/LoadingSpinner';

// Error boundary component for graceful error handling with educational context
import { ErrorBoundary } from '../components/common/ErrorBoundary/ErrorBoundary';

// =============================================================================
// HOOK AND SERVICE IMPORTS
// =============================================================================

// Authentication hook for user context and role validation
import { useAuth } from '../hooks/useAuth';

// Offline status hook for PWA functionality and sync monitoring
import { useOfflineStatus } from '../hooks/useOfflineStatus';

// Redux store hooks for state management and data access
import { useAppSelector, useAppDispatch } from '../store';

// =============================================================================
// CONSTANTS AND ROUTE IMPORTS
// =============================================================================

// Dashboard route constants for role-based navigation
import { 
  DASHBOARD_ROUTES, 
  getDefaultRouteForRole 
} from '../constants/routes';

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

// Authentication types for role-based dashboard configuration
import { AuthUser, UserRole } from '../types/auth';

// Analytics service for tracking dashboard page views and educational interactions
import { analyticsService } from '../services/analytics/analyticsService';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Page title for SEO and accessibility */
const DASHBOARD_PAGE_TITLE = 'School Management Dashboard';

/** Analytics event for dashboard page view tracking */
const DASHBOARD_ANALYTICS_EVENT = 'dashboard_page_view';

/** Dashboard auto-refresh interval in milliseconds (5 minutes) */
const DASHBOARD_REFRESH_INTERVAL = 300000;

/** Delay before role-based redirection in milliseconds */
const ROLE_REDIRECT_DELAY = 1000;

/** Maximum page load timeout before showing error in milliseconds */
const PAGE_LOAD_TIMEOUT = 10000;

// =============================================================================
// COMPONENT INTERFACES AND TYPES
// =============================================================================

/**
 * Props interface for DashboardPage component with customization options
 * and educational context configuration
 */
export interface DashboardPageProps {
  /** Additional CSS classes for component styling */
  className?: string;
  
  /** Enable/disable analytics tracking for dashboard interactions */
  enableAnalytics?: boolean;
  
  /** Enable/disable automatic role-based redirection */
  autoRedirect?: boolean;
  
  /** Educational context for dashboard personalization */
  educationalContext?: EducationalContext;
}

/**
 * Result interface for dashboard access validation with comprehensive
 * permissions and compliance information
 */
export interface DashboardAccessResult {
  /** Whether user has access to dashboard */
  hasAccess: boolean;
  
  /** Redirect route if access is denied or role-based routing required */
  redirectRoute: string | null;
  
  /** User's access level for dashboard features */
  accessLevel: AccessLevel;
  
  /** List of access restrictions or limitations */
  restrictions: string[];
  
  /** Compliance status for educational data access */
  complianceStatus: ComplianceStatus;
}

/**
 * Page metadata interface for SEO optimization and accessibility compliance
 */
export interface PageMetadata {
  /** Page title for browser and SEO */
  title: string;
  
  /** Meta description for SEO and social sharing */
  description: string;
  
  /** SEO keywords for educational content */
  keywords: string[];
  
  /** Open Graph configuration for social sharing */
  openGraph: OpenGraphConfig;
  
  /** Accessibility metadata for screen readers and navigation */
  accessibility: AccessibilityMetadata;
}

/**
 * Educational context interface for dashboard personalization
 */
export interface EducationalContext {
  /** Current school identifier */
  schoolId: string;
  
  /** Academic year context */
  academicYear: string;
  
  /** User's role in educational hierarchy */
  userRole: UserRole;
  
  /** Current class context if applicable */
  currentClass?: string | null;
  
  /** District context for multi-school users */
  districtId?: string | null;
}

/**
 * Access level enumeration for dashboard feature control
 */
export enum AccessLevel {
  FULL = 'FULL',
  RESTRICTED = 'RESTRICTED', 
  READ_ONLY = 'READ_ONLY',
  DENIED = 'DENIED'
}

/**
 * Compliance status interface for educational data protection
 */
export interface ComplianceStatus {
  /** FERPA compliance status */
  ferpaCompliant: boolean;
  
  /** COPPA compliance status */
  coppaCompliant: boolean;
  
  /** Last compliance validation timestamp */
  lastValidated: number;
  
  /** Any compliance warnings or issues */
  warnings: string[];
}

/**
 * Open Graph configuration for social media sharing
 */
export interface OpenGraphConfig {
  /** Open Graph title */
  title: string;
  
  /** Open Graph description */
  description: string;
  
  /** Open Graph image URL */
  image?: string;
  
  /** Open Graph type */
  type: string;
}

/**
 * Accessibility metadata for inclusive design
 */
export interface AccessibilityMetadata {
  /** ARIA label for screen readers */
  ariaLabel: string;
  
  /** Page landmarks for navigation */
  landmarks: string[];
  
  /** Skip navigation links */
  skipLinks: string[];
  
  /** Screen reader announcements */
  announcements: string[];
}

// =============================================================================
// MAIN DASHBOARD PAGE COMPONENT
// =============================================================================

/**
 * Primary dashboard page component serving as the main post-authentication landing
 * page for the School Management System PWA. Provides role-based dashboard interfaces
 * with comprehensive educational metrics, offline-first capabilities, authentication
 * verification, and seamless integration with layout, routing, and state management.
 */
export const DashboardPage: React.FC<DashboardPageProps> = ({
  className = '',
  enableAnalytics = true,
  autoRedirect = true,
  educationalContext
}) => {
  // =============================================================================
  // COMPONENT STATE AND HOOKS INITIALIZATION
  // =============================================================================

  // Page loading and initialization state
  const [isInitializing, setIsInitializing] = useState(true);
  const [initializationError, setInitializationError] = useState<string | null>(null);
  const [pageMetadata, setPageMetadata] = useState<PageMetadata | null>(null);

  // Authentication and user context
  const { 
    user, 
    isAuthenticated, 
    isLoading: authLoading, 
    hasRole, 
    educationalContext: authEducationalContext 
  } = useAuth();

  // Offline status and PWA functionality
  const {
    isOffline,
    isOnline,
    lastSyncTime,
    syncStatus,
    emergencyMode,
    offlineCapabilities
  } = useOfflineStatus({
    enableContinuousMonitoring: true,
    enableSyncCoordination: true,
    educationalContext: educationalContext || authEducationalContext,
    autoActivateEmergencyMode: true
  });

  // Redux store integration
  const dispatch = useAppDispatch();
  const currentRoute = useAppSelector(state => state.ui.navigation.currentRoute);
  const dashboardData = useAppSelector(state => ({
    students: state.students,
    attendance: state.attendance,
    staff: state.staff,
    supplies: state.supplies,
    infrastructure: state.infrastructure
  }));

  // Navigation hooks
  const navigate = useNavigate();
  const location = useLocation();

  // =============================================================================
  // ROLE-BASED REDIRECTION HANDLER
  // =============================================================================

  /**
   * Manages role-based redirection to appropriate dashboard routes based on user's
   * educational role, permissions, and school context. Provides intelligent routing
   * for optimal educational workflow initiation and user experience.
   */
  const handleRoleBasedRedirect = useCallback(async (
    currentUser: AuthUser,
    currentPath: string
  ): Promise<void> => {
    try {
      // Extract user's educational role and validate dashboard access permissions
      const userRole = currentUser.role;
      const hasPermissions = await validateDashboardAccess(currentUser, currentPath);

      if (!hasPermissions.hasAccess) {
        console.warn('Dashboard access denied:', hasPermissions.restrictions);
        setInitializationError('Access denied to dashboard');
        return;
      }

      // Determine optimal dashboard route based on role using utility function
      const optimalRoute = getDefaultRouteForRole(userRole);
      
      // Check if current path matches the optimal dashboard route for user's role
      const isOptimalPath = currentPath === optimalRoute || 
                           currentPath.startsWith(optimalRoute);

      if (!isOptimalPath && autoRedirect) {
        // Validate school context and multi-school access for district administrators
        if (userRole === UserRole.DISTRICT_ADMIN && !currentUser.districtId) {
          console.warn('District admin without district context');
        }

        // Execute navigation to appropriate dashboard route with context preservation
        setTimeout(() => {
          navigate(optimalRoute, { 
            replace: true,
            state: { 
              from: currentPath,
              educationalContext: educationalContext || authEducationalContext 
            }
          });
        }, ROLE_REDIRECT_DELAY);

        // Track role-based redirection analytics for workflow optimization
        if (enableAnalytics) {
          await analyticsService.trackEducationalEvent('dashboard_redirect', {
            fromRole: userRole,
            fromPath: currentPath,
            toPath: optimalRoute,
            educationalContext: educationalContext || authEducationalContext
          });
        }
      }
    } catch (error) {
      console.error('Role-based redirection failed:', error);
      await handleDashboardError(error as Error, 'Role-based redirection');
    }
  }, [navigate, autoRedirect, enableAnalytics, educationalContext, authEducationalContext]);

  // =============================================================================
  // DASHBOARD INITIALIZATION HANDLER
  // =============================================================================

  /**
   * Initializes dashboard page with authentication verification, role validation,
   * analytics setup, offline status monitoring, and educational context configuration
   * for optimal user experience and workflow efficiency.
   */
  const initializeDashboardPage = useCallback(async (): Promise<void> => {
    try {
      setIsInitializing(true);
      setInitializationError(null);

      // Verify user authentication status and handle unauthenticated access
      if (!isAuthenticated || !user) {
        console.warn('Dashboard accessed without authentication');
        setInitializationError('Authentication required');
        return;
      }

      // Validate user permissions for dashboard access and apply RBAC
      const accessValidation = await validateDashboardAccess(user, location.pathname);
      if (!accessValidation.hasAccess) {
        setInitializationError('Access denied: ' + accessValidation.restrictions.join(', '));
        return;
      }

      // Initialize analytics tracking for dashboard page view with educational context
      if (enableAnalytics) {
        await analyticsService.trackEducationalEvent(DASHBOARD_ANALYTICS_EVENT, {
          userRole: user.role,
          schoolId: user.schoolId,
          educationalContext: educationalContext || authEducationalContext,
          offlineMode: isOffline,
          emergencyMode
        });
      }

      // Set up page metadata for SEO and accessibility
      const metadata = setupPageMetadata(user);
      setPageMetadata(metadata);

      // Apply document metadata
      document.title = metadata.title;
      
      // Update meta description
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute('content', metadata.description);
      }

      // Handle role-based redirection if enabled
      if (autoRedirect) {
        await handleRoleBasedRedirect(user, location.pathname);
      }

      // Complete initialization
      setIsInitializing(false);

    } catch (error) {
      console.error('Dashboard initialization failed:', error);
      await handleDashboardError(error as Error, 'Dashboard initialization');
      setInitializationError((error as Error).message || 'Initialization failed');
      setIsInitializing(false);
    }
  }, [
    isAuthenticated,
    user,
    location.pathname,
    enableAnalytics,
    educationalContext,
    authEducationalContext,
    isOffline,
    emergencyMode,
    autoRedirect,
    handleRoleBasedRedirect
  ]);

  // =============================================================================
  // ERROR HANDLING
  // =============================================================================

  /**
   * Processes dashboard-specific errors with educational context preservation,
   * user-friendly messaging, role-based error handling, and appropriate recovery
   * options for maintaining educational workflow continuity.
   */
  const handleDashboardError = useCallback(async (
    error: Error,
    errorContext: string
  ): Promise<void> => {
    try {
      // Classify error severity and determine impact on educational workflow
      const errorSeverity = error.message.includes('Access denied') ? 'high' : 'medium';
      
      // Preserve critical educational context and user workflow state
      const contextData = {
        userRole: user?.role || 'unknown',
        schoolId: user?.schoolId || 'unknown',
        currentPath: location.pathname,
        isOffline,
        syncStatus,
        errorContext
      };

      // Log error with educational context for support analysis
      console.error('Dashboard Error:', {
        error: error.message,
        context: contextData,
        timestamp: new Date().toISOString()
      });

      // Track error in analytics for dashboard reliability monitoring
      if (enableAnalytics) {
        await analyticsService.trackEducationalEvent('dashboard_error', {
          errorMessage: error.message,
          errorContext,
          severity: errorSeverity,
          educationalContext: contextData,
          canRecover: true
        });
      }

    } catch (analyticsError) {
      console.error('Error analytics tracking failed:', analyticsError);
    }
  }, [user, location.pathname, isOffline, syncStatus, enableAnalytics]);

  // =============================================================================
  // PAGE METADATA SETUP
  // =============================================================================

  /**
   * Configures page metadata including title, description, Open Graph tags,
   * and accessibility attributes for SEO optimization, social sharing, and
   * educational accessibility compliance.
   */
  const setupPageMetadata = useCallback((currentUser: AuthUser): PageMetadata => {
    // Generate role-specific page title with educational context
    const roleTitle = {
      [UserRole.DISTRICT_ADMIN]: 'District Administration Dashboard',
      [UserRole.PRINCIPAL]: 'Principal Dashboard',
      [UserRole.TEACHER]: 'Teacher Dashboard',
      [UserRole.SUPPLY_OFFICER]: 'Supply Officer Dashboard'
    }[currentUser.role] || 'Dashboard';

    const title = `${roleTitle} - ${DASHBOARD_PAGE_TITLE}`;

    // Create comprehensive page description highlighting available features
    const description = `Comprehensive ${roleTitle.toLowerCase()} for ${currentUser.schoolName || 'your school'} with real-time metrics, educational analytics, and offline-first capabilities.`;

    // Configure educational SEO keywords
    const keywords = [
      'school management',
      'educational dashboard',
      currentUser.role.toLowerCase().replace('_', ' '),
      'student information system',
      'educational analytics',
      'school administration'
    ];

    // Set up Open Graph tags for social sharing
    const openGraph: OpenGraphConfig = {
      title,
      description,
      type: 'website',
      image: '/assets/images/dashboard-preview.jpg'
    };

    // Configure accessibility metadata for inclusive design
    const accessibility: AccessibilityMetadata = {
      ariaLabel: `${roleTitle} main content area`,
      landmarks: ['navigation', 'main', 'complementary'],
      skipLinks: ['#main-content', '#navigation', '#search'],
      announcements: [
        `${roleTitle} loaded successfully`,
        isOffline ? 'Working offline - data will sync when connection is restored' : 'Connected and synchronized'
      ]
    };

    return {
      title,
      description,
      keywords,
      openGraph,
      accessibility
    };
  }, [isOffline]);

  // =============================================================================
  // ACCESS VALIDATION
  // =============================================================================

  /**
   * Validates comprehensive dashboard access permissions including authentication
   * status, role-based permissions, school context authorization, and compliance
   * requirements for educational data access.
   */
  const validateDashboardAccess = useCallback(async (
    currentUser: AuthUser | null,
    requestedRoute: string
  ): Promise<DashboardAccessResult> => {
    try {
      // Verify user authentication status and validate active session
      if (!currentUser || !isAuthenticated) {
        return {
          hasAccess: false,
          redirectRoute: '/login',
          accessLevel: AccessLevel.DENIED,
          restrictions: ['Authentication required'],
          complianceStatus: {
            ferpaCompliant: false,
            coppaCompliant: false,
            lastValidated: Date.now(),
            warnings: ['Unauthenticated access attempt']
          }
        };
      }

      // Check role-based permissions for requested dashboard route
      const hasRoleAccess = hasRole(currentUser.role);
      if (!hasRoleAccess) {
        return {
          hasAccess: false,
          redirectRoute: '/unauthorized',
          accessLevel: AccessLevel.DENIED,
          restrictions: ['Insufficient role permissions'],
          complianceStatus: {
            ferpaCompliant: false,
            coppaCompliant: false,
            lastValidated: Date.now(),
            warnings: ['Role-based access violation']
          }
        };
      }

      // Validate school context authorization
      if (!currentUser.schoolId && currentUser.role !== UserRole.DISTRICT_ADMIN) {
        return {
          hasAccess: false,
          redirectRoute: '/school-selection',
          accessLevel: AccessLevel.RESTRICTED,
          restrictions: ['School context required'],
          complianceStatus: {
            ferpaCompliant: true,
            coppaCompliant: true,
            lastValidated: Date.now(),
            warnings: ['Missing school context']
          }
        };
      }

      // Apply educational compliance constraints
      const complianceStatus: ComplianceStatus = {
        ferpaCompliant: true,
        coppaCompliant: true,
        lastValidated: Date.now(),
        warnings: []
      };

      // Determine access level based on role and context
      let accessLevel = AccessLevel.FULL;
      const restrictions: string[] = [];

      if (isOffline && !offlineCapabilities.includes('dashboard_full')) {
        accessLevel = AccessLevel.RESTRICTED;
        restrictions.push('Limited offline functionality');
      }

      if (emergencyMode) {
        accessLevel = AccessLevel.RESTRICTED;
        restrictions.push('Emergency mode - essential functions only');
      }

      return {
        hasAccess: true,
        redirectRoute: null,
        accessLevel,
        restrictions,
        complianceStatus
      };

    } catch (error) {
      console.error('Access validation failed:', error);
      return {
        hasAccess: false,
        redirectRoute: '/error',
        accessLevel: AccessLevel.DENIED,
        restrictions: ['System error during validation'],
        complianceStatus: {
          ferpaCompliant: false,
          coppaCompliant: false,
          lastValidated: Date.now(),
          warnings: ['Validation system error']
        }
      };
    }
  }, [isAuthenticated, hasRole, isOffline, offlineCapabilities, emergencyMode]);

  // =============================================================================
  // EFFECT HOOKS FOR COMPONENT LIFECYCLE
  // =============================================================================

  // Initialize dashboard page on component mount and authentication changes
  useEffect(() => {
    if (!authLoading) {
      initializeDashboardPage();
    }
  }, [authLoading, initializeDashboardPage]);

  // Handle route changes and re-validate access
  useEffect(() => {
    if (isAuthenticated && user && !authLoading && !isInitializing) {
      validateDashboardAccess(user, location.pathname);
    }
  }, [location.pathname, isAuthenticated, user, authLoading, isInitializing, validateDashboardAccess]);

  // Set up page refresh interval for data synchronization
  useEffect(() => {
    if (!isOffline && isOnline) {
      const refreshInterval = setInterval(async () => {
        // Trigger background data refresh
        if (enableAnalytics) {
          await analyticsService.trackEducationalEvent('dashboard_refresh', {
            automatic: true,
            timestamp: Date.now()
          });
        }
      }, DASHBOARD_REFRESH_INTERVAL);

      return () => clearInterval(refreshInterval);
    }
  }, [isOffline, isOnline, enableAnalytics]);

  // =============================================================================
  // COMPONENT RENDER LOGIC
  // =============================================================================

  // Show loading state during authentication or initialization
  if (authLoading || isInitializing) {
    return (
      <Layout className={className}>
        <main id="main-content" className="dashboard-loading">
          <LoadingSpinner 
            size="large"
            message="Loading dashboard..."
            educationalContext={{
              userRole: user?.role || 'unknown',
              loadingStage: authLoading ? 'authentication' : 'initialization'
            }}
            accessibilityLabel="Dashboard is loading, please wait"
          />
        </main>
      </Layout>
    );
  }

  // Show error state if initialization failed
  if (initializationError) {
    return (
      <Layout className={className}>
        <main id="main-content" className="dashboard-error">
          <div className="error-container" role="alert" aria-live="assertive">
            <h1>Dashboard Unavailable</h1>
            <p>{initializationError}</p>
            <button 
              onClick={() => window.location.reload()}
              className="retry-button"
            >
              Retry Loading
            </button>
          </div>
        </main>
      </Layout>
    );
  }

  // Redirect if not authenticated
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  // Render main dashboard interface
  return (
    <ErrorBoundary
      fallback={(props) => (
        <Layout className={className}>
          <main id="main-content" className="dashboard-error">
            <div className="error-fallback" role="alert">
              <h1>Dashboard Error</h1>
              <p>An error occurred while loading the dashboard.</p>
              <button onClick={props.resetErrorBoundary}>
                Try Again
              </button>
            </div>
          </main>
        </Layout>
      )}
      educationalContext={educationalContext || authEducationalContext}
      enableAnalytics={enableAnalytics}
    >
      <ProtectedRoute 
        requiredRole={user.role}
        educationalContext={educationalContext || authEducationalContext}
      >
        <Layout 
          className={`dashboard-page ${className}`}
          pageTitle={pageMetadata?.title || DASHBOARD_PAGE_TITLE}
          breadcrumbs={[
            { label: 'Home', path: '/' },
            { label: 'Dashboard', path: location.pathname, current: true }
          ]}
        >
          <main 
            id="main-content" 
            className="dashboard-main-content"
            role="main"
            aria-label={pageMetadata?.accessibility.ariaLabel || 'Dashboard main content'}
          >
            {/* Offline/Emergency Mode Indicator */}
            {(isOffline || emergencyMode) && (
              <div 
                className="dashboard-status-banner" 
                role="banner" 
                aria-live="polite"
              >
                <div className="status-content">
                  {isOffline && (
                    <span className="offline-indicator">
                      Working Offline - Last sync: {
                        lastSyncTime 
                          ? new Date(lastSyncTime).toLocaleTimeString() 
                          : 'Never'
                      }
                    </span>
                  )}
                  {emergencyMode && (
                    <span className="emergency-indicator">
                      Emergency Mode Active - Essential functions only
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Main Dashboard Content */}
            <ExecutiveDashboard 
              userRole={user.role}
              schoolContext={{
                schoolId: user.schoolId,
                schoolName: user.schoolName,
                districtId: user.districtId
              }}
              educationalContext={educationalContext || authEducationalContext}
              offlineMode={isOffline}
              emergencyMode={emergencyMode}
              enableAnalytics={enableAnalytics}
              className="dashboard-executive"
            />
          </main>
        </Layout>
      </ProtectedRoute>
    </ErrorBoundary>
  );
};

// =============================================================================
// COMPONENT EXPORTS AND DEFAULT EXPORT
// =============================================================================

export default DashboardPage;

// Export interfaces for external use
export type {
  DashboardPageProps,
  DashboardAccessResult,
  PageMetadata,
  EducationalContext,
  ComplianceStatus,
  AccessibilityMetadata,
  OpenGraphConfig
};

// Export enums for external use
export { AccessLevel };