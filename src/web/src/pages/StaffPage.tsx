/**
 * Staff Management Page Component for School Management System PWA
 * 
 * Provides comprehensive educational workforce administration with role-based access control,
 * offline-first capabilities, FERPA compliance, and responsive layout integration. Orchestrates
 * staff operations through protected routing with Principal and District Admin access levels
 * for complete staff lifecycle management including role definitions, permission assignments,
 * professional development tracking, and performance evaluation workflows.
 *
 * Features:
 * - Role-based staff management access control with educational context
 * - PWA offline-first architecture with 30-day offline operation capability
 * - FERPA-compliant staff data access and audit logging
 * - Progressive enhancement with graceful degradation
 * - Responsive design optimized for educational environments
 * - Comprehensive error handling with educational context preservation
 * - Background synchronization with conflict resolution
 * - Educational workflow navigation and breadcrumb management
 *
 * @fileoverview Staff management page for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { useEffect, useCallback, useMemo } from 'react'; // ^18.2.0
import { Helmet } from 'react-helmet-async'; // ^1.3.0

// Internal component imports for staff management page infrastructure
import { StaffManagement, StaffManagementProps } from '../components/staff/StaffManagement';
import { Layout, LayoutProps } from '../components/common/Layout/Layout';
import { ProtectedRoute, ProtectedRouteProps } from '../components/auth/ProtectedRoute';
import { LoadingSpinner } from '../components/common/Loading/LoadingSpinner';
import { ErrorBoundary } from '../components/common/ErrorBoundary/ErrorBoundary';

// Custom hooks for authentication, permissions, and offline status
import { useAuth } from '../hooks/useAuth';
import { useOfflineStatus } from '../hooks/useOfflineStatus';

// Type definitions for authentication and role-based access control
import { UserRole } from '../types/auth';

// Application constants for routing and educational context
import { STAFF_ROUTES } from '../constants/routes';

// Utility functions for error handling and educational context management
import { handleError } from '../utils/errorHandling';

// Global configuration constants for staff page operation and educational compliance
const STAFF_PAGE_TITLE = 'Staff Management - School Management System';
const STAFF_PAGE_DESCRIPTION = 'Comprehensive educational workforce administration with role-based access control and FERPA compliance';
const REQUIRED_PERMISSIONS = ['staff.read', 'staff.write']; // Staff management permissions for page access
const EDUCATIONAL_CONTEXT = 'staff_management'; // Educational workflow context for staff administration
const OFFLINE_FALLBACK_MESSAGE = 'Staff management available offline with limited functionality. Data will sync when connection is restored.';

/**
 * Configuration interface for staff page initialization with access control,
 * permissions, and educational context settings
 */
export interface StaffPageConfiguration {
  hasAccess: boolean;
  userRole: UserRole;
  permissions: string[];
  isOffline: boolean;
  educationalContext: string;
  ferpaCompliance: boolean;
  availableFeatures: string[];
  schoolScope: string | null;
}

/**
 * Navigation configuration options for staff page routing with educational
 * context preservation and user experience optimization
 */
export interface NavigationOptions {
  preserveState: boolean;
  educationalContext: string;
  confirmNavigation: boolean;
  analyticsTracking: boolean;
}

/**
 * Custom hook for staff page configuration management including authentication validation,
 * permission checking, offline status monitoring, and educational context setup for
 * comprehensive staff administration access control
 */
const useStaffPageConfiguration = (): StaffPageConfiguration => {
  // Extract authentication state and user context from AuthContext for role validation
  const { user, isAuthenticated, hasRole, hasPermission } = useAuth();
  
  // Monitor offline status for staff page functionality adaptation and user feedback
  const { isOffline, educationalContext, offlineCapabilities } = useOfflineStatus({
    educationalContext: {
      schoolId: user?.schoolId || 'unknown',
      userRole: (user?.role as 'principal' | 'teacher' | 'supply_officer' | 'district_admin') || 'teacher',
      academicYear: new Date().getFullYear().toString(),
      classAssignments: user?.classAssignments || [],
      permissions: user?.permissions || []
    },
    enableMetricsCollection: true,
    autoActivateEmergencyMode: true
  });

  return useMemo((): StaffPageConfiguration => {
    try {
      // Validate user permissions for staff management operations including read and write access
      const hasRequiredPermissions = REQUIRED_PERMISSIONS.every(permission => 
        hasPermission(permission)
      );

      // Determine educational context and school scope for staff data filtering
      const schoolScope = user?.schoolId || null;
      const userRole = user?.role as UserRole || UserRole.PRINCIPAL;

      // Validate user role for staff management access (Principal and District Admin only)
      const hasRequiredRole = hasRole(UserRole.PRINCIPAL) || hasRole(UserRole.DISTRICT_ADMIN);

      // Configure FERPA compliance settings based on user role and data access permissions
      const ferpaCompliance = isAuthenticated && hasRequiredRole && hasRequiredPermissions;

      // Calculate available staff management features based on user role and permissions
      const availableFeatures: string[] = [];
      if (hasRole(UserRole.DISTRICT_ADMIN)) {
        availableFeatures.push('multi_school_management', 'district_reporting', 'policy_management');
      }
      if (hasRole(UserRole.PRINCIPAL) || hasRole(UserRole.DISTRICT_ADMIN)) {
        availableFeatures.push('staff_hiring', 'performance_evaluation', 'role_assignment');
      }
      if (hasRequiredPermissions) {
        availableFeatures.push('staff_directory', 'professional_development', 'schedule_management');
      }

      // Add offline capabilities to available features
      if (isOffline && offlineCapabilities.includes('manage_staff')) {
        availableFeatures.push('offline_staff_management');
      }

      // Return comprehensive page configuration with all access controls and feature availability
      return {
        hasAccess: isAuthenticated && hasRequiredRole && hasRequiredPermissions,
        userRole,
        permissions: user?.permissions || [],
        isOffline,
        educationalContext: EDUCATIONAL_CONTEXT,
        ferpaCompliance,
        availableFeatures,
        schoolScope
      };
    } catch (error) {
      // Setup error handling configuration for staff page operations and user notifications
      handleError(error as Error, {
        context: 'useStaffPageConfiguration',
        severity: 'medium',
        userId: user?.id,
        additionalInfo: {
          educationalContext: EDUCATIONAL_CONTEXT,
          attemptedPermissions: REQUIRED_PERMISSIONS
        }
      });

      // Return safe fallback configuration
      return {
        hasAccess: false,
        userRole: UserRole.PRINCIPAL,
        permissions: [],
        isOffline: true,
        educationalContext: EDUCATIONAL_CONTEXT,
        ferpaCompliance: false,
        availableFeatures: [],
        schoolScope: null
      };
    }
  }, [user, isAuthenticated, hasRole, hasPermission, isOffline, educationalContext, offlineCapabilities]);
};

/**
 * Manages staff page navigation events including breadcrumb updates, URL changes,
 * and educational context preservation for seamless navigation within staff management workflows
 */
const handleStaffPageNavigation = useCallback(async (
  targetRoute: string,
  options: NavigationOptions = {
    preserveState: true,
    educationalContext: EDUCATIONAL_CONTEXT,
    confirmNavigation: false,
    analyticsTracking: true
  }
): Promise<void> => {
  try {
    // Validate target route accessibility based on user permissions and educational context
    if (!targetRoute.startsWith(STAFF_ROUTES.ROOT)) {
      throw new Error(`Invalid staff route: ${targetRoute}`);
    }

    // Preserve current staff management state and form data if navigation allows
    if (options.preserveState) {
      const currentState = {
        scrollPosition: window.scrollY,
        formData: {}, // Would extract current form data if needed
        timestamp: Date.now()
      };
      sessionStorage.setItem('staffPageState', JSON.stringify(currentState));
    }

    // Update page metadata including title, description, and educational context information
    document.title = `${STAFF_PAGE_TITLE} - ${targetRoute.split('/').pop()?.replace(/-/g, ' ')}`;

    // Log navigation event for educational analytics and workflow tracking
    if (options.analyticsTracking) {
      // Analytics tracking would be implemented here
      console.log(`Staff page navigation: ${targetRoute}`, {
        context: options.educationalContext,
        timestamp: new Date().toISOString()
      });
    }

    // Execute navigation with proper error handling and fallback options
    window.history.pushState(null, '', targetRoute);
    
  } catch (error) {
    await handleError(error as Error, {
      context: 'handleStaffPageNavigation',
      severity: 'low',
      additionalInfo: {
        targetRoute,
        navigationOptions: options
      }
    });
    throw error;
  }
}, []);

/**
 * Processes staff page-level errors with educational context preservation,
 * user-friendly messaging, and appropriate recovery options for staff management workflow continuity
 */
const handleStaffPageError = useCallback((
  error: Error,
  context: string
): void => {
  try {
    // Classify error severity and determine appropriate response for educational continuity
    const errorSeverity = error.name === 'NetworkError' ? 'medium' : 'high';
    
    // Log error details with staff management context and user role for support analysis
    handleError(error, {
      context: `StaffPage.${context}`,
      severity: errorSeverity,
      additionalInfo: {
        educationalContext: EDUCATIONAL_CONTEXT,
        pageLocation: window.location.pathname,
        timestamp: new Date().toISOString()
      }
    });

    // Preserve staff management workflow data before error recovery attempts
    const workflowData = {
      currentView: window.location.hash,
      userActions: [], // Would capture recent user actions
      timestamp: Date.now()
    };
    localStorage.setItem('staffWorkflowBackup', JSON.stringify(workflowData));

  } catch (handlingError) {
    // Fallback error handling to prevent cascading failures
    console.error('Error in staff page error handler:', handlingError);
  }
}, []);

/**
 * Renders staff page metadata including title, description, Open Graph tags,
 * and PWA-specific meta information for educational staff management with
 * SEO optimization and accessibility support
 */
const renderStaffPageMetadata = useMemo(() => (
  user: any,
  isOffline: boolean
): React.ReactElement => {
  // Generate role-specific page title with educational context and user identification
  const pageTitle = `${STAFF_PAGE_TITLE}${user?.role ? ` - ${user.role.replace('_', ' ').toUpperCase()}` : ''}`;
  
  // Create comprehensive page description highlighting staff management capabilities and compliance
  const pageDescription = `${STAFF_PAGE_DESCRIPTION}. ${isOffline ? OFFLINE_FALLBACK_MESSAGE : 'Real-time staff management with cloud synchronization.'}`;

  return (
    <Helmet>
      {/* Basic page metadata with role-specific context */}
      <title>{pageTitle}</title>
      <meta name="description" content={pageDescription} />
      
      {/* Open Graph tags for social sharing with educational branding */}
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDescription} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={window.location.href} />
      <meta property="og:site_name" content="School Management System" />
      
      {/* PWA-specific meta tags for app-like experience and offline functionality */}
      <meta name="theme-color" content="#1976d2" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      <meta name="apple-mobile-web-app-title" content="Staff Management" />
      
      {/* Educational schema markup for search engine optimization */}
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          "name": "School Management System - Staff Management",
          "applicationCategory": "EducationalApplication",
          "operatingSystem": "Web Browser",
          "description": pageDescription,
          "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
          }
        })}
      </script>
      
      {/* Accessibility meta information including screen reader enhancements */}
      <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=yes" />
      <meta name="format-detection" content="telephone=no" />
      
      {/* Cache control for offline functionality */}
      {isOffline && <meta httpEquiv="Cache-Control" content="max-age=31536000" />}
    </Helmet>
  );
}, []);

/**
 * Main staff management page component providing comprehensive educational workforce
 * administration with role-based access control, offline-first capabilities, FERPA
 * compliance, and responsive layout integration. Orchestrates staff operations through
 * protected routing with Principal and District Admin access levels for complete
 * staff lifecycle management.
 */
const StaffPage: React.FC = () => {
  // Initialize staff page configuration hook with authentication validation and permission checking
  const staffPageConfig = useStaffPageConfiguration();
  const { user, isAuthenticated } = useAuth();
  const { isOffline } = useOfflineStatus();

  // Set up error handling and recovery mechanisms for staff page operations
  useEffect(() => {
    const handleUnhandledError = (event: ErrorEvent) => {
      handleStaffPageError(new Error(event.message), 'unhandledError');
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      handleStaffPageError(new Error(event.reason), 'unhandledRejection');
    };

    window.addEventListener('error', handleUnhandledError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleUnhandledError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  // Setup educational context and FERPA compliance configuration for staff data access
  useEffect(() => {
    if (staffPageConfig.ferpaCompliance) {
      // Log FERPA-compliant access to staff management page
      handleError(new Error('FERPA_AUDIT_LOG'), {
        context: 'StaffPage.ferpaAccess',
        severity: 'info',
        userId: user?.id,
        additionalInfo: {
          educationalContext: EDUCATIONAL_CONTEXT,
          permissions: staffPageConfig.permissions,
          schoolScope: staffPageConfig.schoolScope
        }
      });
    }
  }, [staffPageConfig.ferpaCompliance, user?.id, staffPageConfig.permissions, staffPageConfig.schoolScope]);

  // Initialize offline status monitoring and functionality adaptation for staff operations
  useEffect(() => {
    if (isOffline) {
      console.log('Staff page operating in offline mode:', {
        availableFeatures: staffPageConfig.availableFeatures.filter(f => f.includes('offline')),
        educationalContext: EDUCATIONAL_CONTEXT
      });
    }
  }, [isOffline, staffPageConfig.availableFeatures]);

  // Memoized StaffManagement props for performance optimization
  const staffManagementProps = useMemo((): StaffManagementProps => ({
    educationalContext: {
      schoolId: staffPageConfig.schoolScope || 'unknown',
      academicYear: new Date().getFullYear().toString(),
      userRole: staffPageConfig.userRole
    },
    offlineMode: isOffline,
    permissions: staffPageConfig.permissions,
    onError: (error: Error) => handleStaffPageError(error, 'StaffManagement'),
    ferpaCompliant: staffPageConfig.ferpaCompliance
  }), [staffPageConfig, isOffline]);

  // Memoized Layout props for consistent page structure
  const layoutProps = useMemo((): LayoutProps => ({
    title: "Staff Management",
    breadcrumbs: [
      { label: "Dashboard", href: "/dashboard" },
      { label: "Staff Management", href: STAFF_ROUTES.ROOT, active: true }
    ],
    showOfflineIndicator: isOffline,
    educationalContext: EDUCATIONAL_CONTEXT,
    userRole: staffPageConfig.userRole
  }), [isOffline, staffPageConfig.userRole]);

  // Memoized ProtectedRoute props for access control
  const protectedRouteProps = useMemo((): ProtectedRouteProps => ({
    requiredRoles: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN],
    requiredPermissions: REQUIRED_PERMISSIONS,
    educationalContext: EDUCATIONAL_CONTEXT,
    fallbackUrl: '/dashboard',
    loadingComponent: <LoadingSpinner 
      message="Validating staff management access..." 
      educationalContext={EDUCATIONAL_CONTEXT}
    />
  }), []);

  // Loading state while configuration is being determined
  if (!isAuthenticated) {
    return (
      <LoadingSpinner 
        message="Loading staff management..." 
        educationalContext={EDUCATIONAL_CONTEXT}
      />
    );
  }

  // Return complete staff page with all educational workforce administration capabilities
  return (
    <ErrorBoundary
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Staff Management Temporarily Unavailable
            </h2>
            <p className="text-gray-600 mb-4">
              We're experiencing technical difficulties. Please try refreshing the page.
            </p>
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              Refresh Page
            </button>
          </div>
        </div>
      }
      onError={(error) => handleStaffPageError(error, 'ErrorBoundary')}
    >
      {/* Render staff page metadata with SEO optimization and PWA configuration */}
      {renderStaffPageMetadata(user, isOffline)}
      
      {/* Wrap staff management in ProtectedRoute with required roles and permissions */}
      <ProtectedRoute {...protectedRouteProps}>
        {/* Integrate Layout component with educational context and responsive design */}
        <Layout {...layoutProps}>
          {/* Configure loading states and offline indicators for user feedback */}
          {!staffPageConfig.hasAccess ? (
            <div className="min-h-screen flex items-center justify-center">
              <div className="text-center p-6 max-w-md mx-auto">
                <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.502 0L4.312 18.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Restricted</h2>
                <p className="text-gray-600 mb-4">
                  You don't have the required permissions to access staff management. 
                  Contact your administrator if you believe this is an error.
                </p>
                <button 
                  onClick={() => window.history.back()}
                  className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                >
                  Go Back
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Apply educational styling and accessibility features for inclusive design */}
              <div className="staff-page-container" data-testid="staff-page">
                {/* Render StaffManagement component with full configuration and educational context */}
                <StaffManagement {...staffManagementProps} />
              </div>
              
              {/* Handle authentication redirects and unauthorized access scenarios */}
              {isOffline && (
                <div className="fixed bottom-4 right-4 bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-2 rounded-md shadow-lg">
                  <div className="flex items-center">
                    <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <span className="text-sm font-medium">
                      {OFFLINE_FALLBACK_MESSAGE}
                    </span>
                  </div>
                </div>
              )}
            </>
          )}
        </Layout>
      </ProtectedRoute>
    </ErrorBoundary>
  );
};

// Export interfaces and component for external use
export type { StaffPageConfiguration, NavigationOptions };
export default StaffPage;