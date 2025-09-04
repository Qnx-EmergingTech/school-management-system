// Infrastructure Management Page Component for School Management System PWA
// Comprehensive facility oversight, condition assessment, maintenance tracking, and GPS-based asset location management
// Implements educational role-based access control, FERPA compliance, and seamless offline-to-online synchronization
// Version: 1.0.0
// React: ^18.2.0, React Router DOM: ^6.8.0

import React, { useCallback, useMemo } from 'react'; // ^18.2.0
import { useNavigate } from 'react-router-dom'; // ^6.8.0

// Internal component imports for PWA app shell and infrastructure management
import { Layout } from '../components/common/Layout/Layout';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { FacilityManagement } from '../components/infrastructure/FacilityManagement';

// Custom hooks for authentication, offline status, and educational context
import { useAuth } from '../hooks/useAuth';
import { useOfflineStatus } from '../hooks/useOfflineStatus';

// Type definitions for educational authentication and infrastructure management
import { UserRole } from '../types/auth';
import { Infrastructure } from '../types/infrastructure';

// Permission constants and routing for educational RBAC implementation
import { PERMISSIONS } from '../constants/permissions';
import { INFRASTRUCTURE_ROUTES } from '../constants/routes';

// Global constants for infrastructure page configuration and educational compliance
const PAGE_TITLE = 'Infrastructure Management';
const REQUIRED_INFRASTRUCTURE_ROLES = [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN];
const INFRASTRUCTURE_PERMISSIONS = [
  PERMISSIONS.INFRASTRUCTURE_PERMISSIONS.VIEW_FACILITIES.id,
  PERMISSIONS.INFRASTRUCTURE_PERMISSIONS.ADD_FACILITY.id,
  PERMISSIONS.INFRASTRUCTURE_PERMISSIONS.UPDATE_FACILITY.id
];
const EDUCATIONAL_CONTEXT = 'infrastructure_oversight';

// Breadcrumb item interface for navigation hierarchy
interface BreadcrumbItem {
  label: string;
  route?: string;
  isActive: boolean;
  icon?: string;
}

// Facility management configuration interface for permission-based feature enablement
interface FacilityManagementConfig {
  showCreateButton: boolean;
  readOnly: boolean;
  enableExport: boolean;
  onFacilitySelect: (facility: Infrastructure) => void;
}

/**
 * Generates educational context-aware breadcrumb navigation for infrastructure page 
 * with proper hierarchy and accessibility support for screen readers
 */
function generateBreadcrumbs(): BreadcrumbItem[] {
  return [
    {
      label: 'Dashboard',
      route: '/app/dashboard',
      isActive: false,
      icon: 'home'
    },
    {
      label: 'Infrastructure Management',
      isActive: true,
      icon: 'building'
    }
  ];
}

/**
 * Computes user permission-based configuration for facility management component 
 * with educational role considerations and offline capabilities
 */
function getUserPermissionConfig(
  user: ReturnType<typeof useAuth>['user'],
  hasPermission: ReturnType<typeof useAuth>['hasPermission'],
  navigate: ReturnType<typeof useNavigate>
): FacilityManagementConfig {
  // Check infrastructure creation permissions for create button display
  const canCreate = hasPermission(PERMISSIONS.INFRASTRUCTURE_PERMISSIONS.ADD_FACILITY.id);
  
  // Validate infrastructure editing permissions for read-only mode determination
  const canUpdate = hasPermission(PERMISSIONS.INFRASTRUCTURE_PERMISSIONS.UPDATE_FACILITY.id);
  
  // Check data export permissions for export functionality enablement
  const canExport = hasPermission(PERMISSIONS.INFRASTRUCTURE_PERMISSIONS.GENERATE_FACILITY_REPORTS.id);
  
  // Apply educational role hierarchy rules for feature access control
  const isReadOnly = !canUpdate || !user;

  return {
    showCreateButton: canCreate,
    readOnly: isReadOnly,
    enableExport: canExport,
    onFacilitySelect: (facility: Infrastructure) => {
      // Validate facility object and extract facilityId for navigation
      if (!facility?.facilityId) {
        console.error('Invalid facility object provided for navigation');
        return;
      }

      // Check user permissions for facility detail access using educational RBAC
      const hasDetailAccess = hasPermission(PERMISSIONS.INFRASTRUCTURE_PERMISSIONS.VIEW_FACILITIES.id);
      if (!hasDetailAccess) {
        console.warn('User lacks permissions to access facility details');
        return;
      }

      try {
        // Navigate to facility detail route with facility ID parameter
        navigate(INFRASTRUCTURE_ROUTES.FACILITY_DETAIL.replace(':facilityId', facility.facilityId));
        
        // Log facility access attempt for educational audit trail and compliance
        console.log(`Facility access: ${facility.facilityId} by user: ${user?.id}`);
      } catch (error) {
        console.error('Navigation to facility detail failed:', error);
      }
    }
  };
}

/**
 * Main infrastructure management page component providing comprehensive facility oversight,
 * condition assessment, maintenance tracking, and GPS-based asset management with educational
 * role-based access control and offline-first capabilities for school infrastructure operations
 */
export const InfrastructurePage: React.FC = () => {
  // Setup authentication and permission validation using useAuth hook for educational RBAC
  const { user, hasRole, hasPermission } = useAuth();
  
  // Initialize offline status monitoring using useOfflineStatus for PWA functionality
  const { isOffline, syncStatus } = useOfflineStatus();
  
  // Create navigation helper using useNavigate for facility detail routing
  const navigate = useNavigate();

  // Generate page breadcrumbs with infrastructure context for educational navigation
  const breadcrumbs = useMemo(() => generateBreadcrumbs(), []);

  // Configure user permission-based component props for role-specific functionality
  const facilityManagementConfig = useMemo(
    () => getUserPermissionConfig(user, hasPermission, navigate),
    [user, hasPermission, navigate]
  );

  // Define facility selection handler with navigation to facility detail pages
  const handleFacilitySelect = useCallback((facility: Infrastructure) => {
    facilityManagementConfig.onFacilitySelect(facility);
  }, [facilityManagementConfig]);

  // Setup page metadata and SEO information for educational PWA requirements
  const pageMetadata = useMemo(() => ({
    title: PAGE_TITLE,
    description: 'Comprehensive school infrastructure management with offline-first facility oversight, condition assessment, and maintenance tracking',
    keywords: ['infrastructure', 'facilities', 'school management', 'maintenance', 'educational facilities']
  }), []);

  return (
    <ProtectedRoute
      requiredRoles={REQUIRED_INFRASTRUCTURE_ROLES}
      requiredPermissions={INFRASTRUCTURE_PERMISSIONS}
      allowOfflineAccess={true}
      educationalContext={EDUCATIONAL_CONTEXT}
    >
      <Layout
        title={PAGE_TITLE}
        breadcrumbs={breadcrumbs}
      >
        <div className="infrastructure-page min-h-screen bg-gray-50 dark:bg-gray-900">
          {/* Page Header Section with Title and Status Indicators */}
          <div className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                      <svg 
                        className="w-5 h-5 text-blue-600 dark:text-blue-400" 
                        fill="none" 
                        viewBox="0 0 24 24" 
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path 
                          strokeLinecap="round" 
                          strokeLinejoin="round" 
                          strokeWidth={2} 
                          d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-4m-5 0H3m2 0h4M9 7h6m-6 4h6m-6 4h6" 
                        />
                      </svg>
                    </div>
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                      {PAGE_TITLE}
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      Manage school facilities, track conditions, and schedule maintenance
                    </p>
                  </div>
                </div>

                {/* Offline Status Indicator */}
                {isOffline && (
                  <div className="flex items-center space-x-2 px-3 py-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
                    <span className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                      Offline Mode
                    </span>
                    {syncStatus === 'pending' && (
                      <span className="text-xs text-yellow-600 dark:text-yellow-300">
                        ({syncStatus})
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Main Content Area with Facility Management Component */}
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="space-y-6">
              {/* Infrastructure Management Dashboard */}
              <div className="bg-white dark:bg-gray-800 shadow-sm rounded-lg border border-gray-200 dark:border-gray-700">
                <FacilityManagement
                  showCreateButton={facilityManagementConfig.showCreateButton}
                  readOnly={facilityManagementConfig.readOnly}
                  onFacilitySelect={handleFacilitySelect}
                  enableExport={facilityManagementConfig.enableExport}
                />
              </div>
              
              {/* User Role and Permission Information (Development/Debug) */}
              {process.env.NODE_ENV === 'development' && user && (
                <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">
                    Debug Information (Development Only)
                  </h3>
                  <div className="text-xs text-blue-600 dark:text-blue-300 space-y-1">
                    <div>User Role: {user.role}</div>
                    <div>School ID: {user.schoolId || 'Not assigned'}</div>
                    <div>Can Create: {facilityManagementConfig.showCreateButton ? 'Yes' : 'No'}</div>
                    <div>Read Only: {facilityManagementConfig.readOnly ? 'Yes' : 'No'}</div>
                    <div>Can Export: {facilityManagementConfig.enableExport ? 'Yes' : 'No'}</div>
                    <div>Offline Status: {isOffline ? 'Offline' : 'Online'}</div>
                    <div>Sync Status: {syncStatus}</div>
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      </Layout>
    </ProtectedRoute>
  );
};

// Default export for React Router lazy loading and code splitting optimization
export default InfrastructurePage;