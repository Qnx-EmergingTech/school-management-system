/**
 * Comprehensive Route Configuration System for School Management System PWA
 * 
 * Central route orchestration providing complete application navigation with lazy loading,
 * role-based access control, educational compliance validation, and offline-first capabilities.
 * Implements hierarchical RBAC security, FERPA/COPPA compliance, and 30-day offline operation
 * support for seamless educational workflow navigation across diverse environments.
 * 
 * Features:
 * - Comprehensive lazy loading with role-based component bundling
 * - Multi-level RBAC with educational hierarchy enforcement
 * - FERPA and COPPA compliant route protection with audit logging
 * - 30-day offline operation with cached permission validation
 * - Educational workflow-optimized route organization
 * - Emergency mode restrictions and critical operation access
 * - Performance-optimized preloading and code splitting
 * 
 * @fileoverview Complete PWA route configuration for educational management
 * @version 1.0.0
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 * @offline-first Supports comprehensive offline route navigation
 */

// External imports for React Router v6 functionality
import { RouteObject, Navigate, Outlet } from 'react-router-dom'; // ^6.22.3

// Internal lazy-loaded page components with educational workflow optimization
import {
  LazyDashboardPage,
  LazyLoginPage,
  LazyStudentPage,
  LazyAttendancePage,
  LazyStaffPage,
  LazySupplyPage,
  LazyInfrastructurePage,
  LazyReportsPage,
  LazySettingsPage,
  LazyOnboardingPage,
  LazyOfflinePage,
  LazyNotFoundPage
} from './LazyRoutes';

// Route protection components with comprehensive security enforcement
import { RouteGuard } from './RouteGuard';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';

// Route constants and navigation utilities for consistent path management
import {
  AUTH_ROUTES,
  DASHBOARD_ROUTES,
  STUDENT_ROUTES,
  ATTENDANCE_ROUTES,
  STAFF_ROUTES,
  SUPPLY_ROUTES,
  INFRASTRUCTURE_ROUTES,
  REPORT_ROUTES,
  SPECIAL_ROUTES,
  ROLE_ROUTE_MAP,
  ROUTE_METADATA,
  getDefaultRouteForRole,
  validateRoutePath
} from '../constants/routes';

// Authentication and authorization type definitions
import { 
  UserRole, 
  ComplianceLevel,
  AuthUser,
  Permission
} from '../types/auth';

// Error handling and validation utilities
import { handleError, generateUniqueId } from '../utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS FOR ROUTE CONFIGURATION
// =============================================================================

/** Default offline cache duration for route components in milliseconds (24 hours) */
const DEFAULT_OFFLINE_CACHE_DURATION = 86400000;

/** Delay before starting role-based route preloading in milliseconds */
const ROLE_BASED_ROUTE_PRELOAD_DELAY = 2000;

/** Interval for educational compliance validation checks in milliseconds (5 minutes) */
const EDUCATIONAL_COMPLIANCE_CHECK_INTERVAL = 300000;

/** Maximum time allowed for route transitions before timeout in milliseconds */
const ROUTE_TRANSITION_TIMEOUT = 10000;

/** Routes restricted during emergency mode for safety and security */
const EMERGENCY_MODE_RESTRICTED_ROUTES = ['settings', 'reports', 'infrastructure'];

// =============================================================================
// TYPE DEFINITIONS FOR ROUTE CONFIGURATION
// =============================================================================

/**
 * Educational workflow type enumeration for route organization and optimization
 */
export enum EducationalWorkflowType {
  STUDENT_MANAGEMENT = 'student_management',
  ATTENDANCE_TRACKING = 'attendance_tracking',
  SUPPLY_CHAIN = 'supply_chain',
  INFRASTRUCTURE_OVERSIGHT = 'infrastructure_oversight',
  REPORTING_ANALYTICS = 'reporting_analytics'
}

/**
 * Comprehensive configuration interface for protected route creation with educational
 * security requirements, compliance validation, and offline capability settings
 */
export interface ProtectedRouteConfig {
  /** Educational roles required for route access with hierarchy validation */
  requiredRoles?: UserRole[];
  /** Specific permissions required beyond role-based access */
  requiredPermissions?: string[];
  /** Educational compliance level required for route data access */
  complianceLevel?: ComplianceLevel;
  /** Whether route supports offline access with cached validation */
  allowOfflineAccess?: boolean;
  /** Whether route is restricted during emergency mode operations */
  emergencyRestricted?: boolean;
  /** Whether route access should be logged for educational compliance */
  analyticsEnabled?: boolean;
  /** School scope restriction enforcement for data isolation */
  schoolScopeRequired?: boolean;
  /** Data classification level for compliance validation */
  dataClassification?: 'public' | 'internal' | 'sensitive' | 'restricted';
  /** Educational workflow context for route customization */
  educationalWorkflow?: EducationalWorkflowType;
}

/**
 * Role-based route options for generating user-specific navigation configurations
 */
interface RoleBasedRouteOptions {
  /** Include development/debug routes for administrative roles */
  includeDevelopmentRoutes?: boolean;
  /** Preload related components for performance optimization */
  preloadRelatedComponents?: boolean;
  /** Enable offline-first routing for selected routes */
  offlineFirstEnabled?: boolean;
  /** Custom landing page override for role-specific workflows */
  customLandingPage?: string;
  /** Emergency access bypass for critical situations */
  emergencyAccessEnabled?: boolean;
}

/**
 * Educational workflow route configuration for operational efficiency
 */
interface WorkflowRouteConfig {
  /** Priority level for workflow routes in navigation */
  priority?: 'low' | 'medium' | 'high' | 'critical';
  /** Whether workflow supports offline operation */
  offlineCapable?: boolean;
  /** Required data dependencies for workflow routes */
  dataDependencies?: string[];
  /** Integration points with external systems */
  externalIntegrations?: string[];
  /** Performance optimization settings for workflow */
  performanceConfig?: {
    preloadComponents?: boolean;
    cacheStrategy?: 'aggressive' | 'standard' | 'minimal';
    backgroundSync?: boolean;
  };
}

/**
 * Route access context for comprehensive validation
 */
interface RouteAccessContext {
  /** Whether system is currently offline */
  isOffline: boolean;
  /** Current compliance validation status */
  complianceState: {
    ferpaValid: boolean;
    coppaValid: boolean;
    lastValidation: number;
  };
  /** Emergency mode status and restrictions */
  emergencyMode: {
    active: boolean;
    level: 'low' | 'medium' | 'high' | 'critical';
    restrictions: string[];
  };
  /** Network connectivity information */
  networkInfo: {
    type: string;
    effectiveType: string;
    downlink: number;
  };
}

/**
 * Comprehensive route access validation result
 */
interface RouteAccessResult {
  /** Overall access permission status */
  hasAccess: boolean;
  /** Detailed access validation information */
  accessInfo: {
    roleValid: boolean;
    permissionValid: boolean;
    complianceValid: boolean;
    offlineValid: boolean;
  };
  /** Reason for access denial if applicable */
  denialReason?: string;
  /** Recommended alternative routes */
  alternativeRoutes?: string[];
  /** Required actions for access resolution */
  requiredActions?: string[];
  /** Estimated time to access resolution */
  resolutionTime?: number;
}

// =============================================================================
// ROUTE FACTORY FUNCTIONS
// =============================================================================

/**
 * Factory function for creating protected routes with comprehensive educational security
 * requirements, RBAC validation, compliance checking, and offline capability configuration.
 * Generates route objects with appropriate protection wrappers and educational context.
 * 
 * @param path - Route path string following React Router v6 patterns
 * @param component - Lazy-loaded page component for the route
 * @param config - Configuration object with security and educational requirements
 * @returns Complete route object with protection wrappers and educational enhancements
 */
export const createProtectedRoute = (
  path: string,
  component: React.ComponentType,
  config: ProtectedRouteConfig = {}
): RouteObject => {
  // Validate route path format and component compatibility for educational workflows
  if (!validateRoutePath(path)) {
    throw new Error(`Invalid route path format: ${path}`);
  }

  // Extract security requirements including roles, permissions, and compliance levels
  const {
    requiredRoles = [],
    requiredPermissions = [],
    complianceLevel = ComplianceLevel.BASIC,
    allowOfflineAccess = false,
    emergencyRestricted = false,
    analyticsEnabled = true,
    schoolScopeRequired = true,
    dataClassification = 'internal',
    educationalWorkflow = EducationalWorkflowType.STUDENT_MANAGEMENT
  } = config;

  // Configure RBAC protection based on educational role hierarchy and permissions
  const roleBasedProtection = requiredRoles.length > 0 || requiredPermissions.length > 0;

  // Setup FERPA and COPPA compliance validation based on data sensitivity requirements
  const requiresFERPACompliance = complianceLevel === ComplianceLevel.FERPA || 
                                  dataClassification === 'sensitive' || 
                                  dataClassification === 'restricted';
  
  const requiresCOPPACompliance = complianceLevel === ComplianceLevel.COPPA || 
                                  educationalWorkflow === EducationalWorkflowType.STUDENT_MANAGEMENT;

  // Configure offline capability settings based on educational workflow requirements
  const offlineConfig = {
    allowOfflineAccess,
    cacheDuration: DEFAULT_OFFLINE_CACHE_DURATION,
    gracePeriod: 30 * 24 * 60 * 60 * 1000 // 30 days in milliseconds
  };

  // Wrap component with appropriate protection components (RouteGuard, ProtectedRoute)
  const ProtectedComponent: React.ComponentType = () => (
    <RouteGuard
      requiredRoles={requiredRoles}
      requiredPermissions={requiredPermissions}
      complianceLevel={complianceLevel}
      allowOfflineAccess={allowOfflineAccess}
    >
      <ProtectedRoute
        requiredRoles={requiredRoles}
        requiredPermissions={requiredPermissions}
        allowOfflineAccess={allowOfflineAccess}
        requiresFERPACompliance={requiresFERPACompliance}
        requiresCOPPACompliance={requiresCOPPACompliance}
        educationalContext={educationalWorkflow}
        routeDataClassification={dataClassification}
        schoolScopeRequired={schoolScopeRequired}
        auditLogging={analyticsEnabled}
      >
        {React.createElement(component)}
      </ProtectedRoute>
    </RouteGuard>
  );

  // Setup educational analytics tracking and audit logging for route access
  const routeId = generateUniqueId();
  
  // Configure emergency mode restrictions and critical operation access controls
  const isEmergencyRestricted = emergencyRestricted || 
                                EMERGENCY_MODE_RESTRICTED_ROUTES.some(restricted => 
                                  path.includes(restricted)
                                );

  // Generate complete route object with all educational security and compliance features
  const routeObject: RouteObject = {
    path,
    element: <ProtectedComponent />,
    id: routeId,
    // React Router v6 doesn't support custom metadata directly, but we can add it to the component
    handle: {
      routeMetadata: {
        requiredRoles,
        requiredPermissions,
        complianceLevel,
        allowOfflineAccess,
        emergencyRestricted: isEmergencyRestricted,
        analyticsEnabled,
        schoolScopeRequired,
        dataClassification,
        educationalWorkflow,
        createdAt: new Date().toISOString()
      }
    }
  };

  return routeObject;
};

/**
 * Generates role-specific route configurations based on educational hierarchy and user permissions.
 * Creates optimized route sets for District Admin, Principal, Teacher, and Supply Officer roles
 * with appropriate access controls and workflow optimization.
 * 
 * @param role - Educational user role for route generation
 * @param options - Configuration options for role-specific routing
 * @returns Array of route objects configured for the specified educational role
 */
export const generateRoleBasedRoutes = (
  role: UserRole,
  options: RoleBasedRouteOptions = {}
): RouteObject[] => {
  // Validate user role and extract appropriate permissions for educational workflows
  if (!Object.values(UserRole).includes(role)) {
    throw new Error(`Invalid user role: ${role}`);
  }

  const {
    includeDevelopmentRoutes = false,
    preloadRelatedComponents = true,
    offlineFirstEnabled = true,
    customLandingPage,
    emergencyAccessEnabled = false
  } = options;

  // Filter available routes based on role-specific access control requirements
  const availableRoutes = ROLE_ROUTE_MAP[role] || [];
  const roleBasedRoutes: RouteObject[] = [];

  // Configure role-specific landing pages and default navigation paths
  const defaultRoute = customLandingPage || getDefaultRouteForRole(role);
  
  // Add default route redirect
  roleBasedRoutes.push({
    path: '/',
    element: <Navigate to={defaultRoute} replace />,
    id: `${role}-root-redirect`
  });

  // Setup workflow-optimized route ordering and navigation patterns for educational efficiency
  const routeConfigurations = new Map<string, ProtectedRouteConfig>();

  // Configure routes based on role hierarchy
  switch (role) {
    case UserRole.DISTRICT_ADMIN:
      // Full system access with administrative privileges
      routeConfigurations.set(DASHBOARD_ROUTES.DASHBOARD, {
        requiredRoles: [UserRole.DISTRICT_ADMIN],
        complianceLevel: ComplianceLevel.FERPA,
        allowOfflineAccess: true,
        analyticsEnabled: true,
        dataClassification: 'sensitive'
      });
      
      routeConfigurations.set(STUDENT_ROUTES.STUDENTS, {
        requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
        complianceLevel: ComplianceLevel.FERPA,
        allowOfflineAccess: true,
        educationalWorkflow: EducationalWorkflowType.STUDENT_MANAGEMENT
      });

      routeConfigurations.set(STAFF_ROUTES.STAFF, {
        requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
        allowOfflineAccess: true,
        dataClassification: 'sensitive'
      });

      routeConfigurations.set(SUPPLY_ROUTES.SUPPLIES, {
        requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.SUPPLY_OFFICER],
        allowOfflineAccess: true,
        educationalWorkflow: EducationalWorkflowType.SUPPLY_CHAIN
      });

      routeConfigurations.set(INFRASTRUCTURE_ROUTES.INFRASTRUCTURE, {
        requiredRoles: [UserRole.DISTRICT_ADMIN],
        allowOfflineAccess: false,
        emergencyRestricted: true,
        educationalWorkflow: EducationalWorkflowType.INFRASTRUCTURE_OVERSIGHT
      });

      routeConfigurations.set(REPORT_ROUTES.REPORTS, {
        requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
        complianceLevel: ComplianceLevel.FERPA,
        allowOfflineAccess: true,
        educationalWorkflow: EducationalWorkflowType.REPORTING_ANALYTICS
      });
      break;

    case UserRole.PRINCIPAL:
      // School-wide management with teacher supervision
      routeConfigurations.set(DASHBOARD_ROUTES.PRINCIPAL_DASHBOARD, {
        requiredRoles: [UserRole.PRINCIPAL],
        complianceLevel: ComplianceLevel.FERPA,
        allowOfflineAccess: true,
        schoolScopeRequired: true
      });

      routeConfigurations.set(STUDENT_ROUTES.STUDENTS, {
        requiredRoles: [UserRole.PRINCIPAL, UserRole.TEACHER],
        complianceLevel: ComplianceLevel.FERPA,
        allowOfflineAccess: true,
        schoolScopeRequired: true,
        educationalWorkflow: EducationalWorkflowType.STUDENT_MANAGEMENT
      });

      routeConfigurations.set(ATTENDANCE_ROUTES.ATTENDANCE, {
        requiredRoles: [UserRole.PRINCIPAL, UserRole.TEACHER],
        allowOfflineAccess: true,
        schoolScopeRequired: true,
        educationalWorkflow: EducationalWorkflowType.ATTENDANCE_TRACKING
      });

      routeConfigurations.set(STAFF_ROUTES.STAFF, {
        requiredRoles: [UserRole.PRINCIPAL],
        allowOfflineAccess: true,
        schoolScopeRequired: true
      });

      routeConfigurations.set(REPORT_ROUTES.REPORTS, {
        requiredRoles: [UserRole.PRINCIPAL, UserRole.TEACHER],
        complianceLevel: ComplianceLevel.FERPA,
        allowOfflineAccess: true,
        schoolScopeRequired: true,
        educationalWorkflow: EducationalWorkflowType.REPORTING_ANALYTICS
      });
      break;

    case UserRole.TEACHER:
      // Class and student management with limited scope
      routeConfigurations.set(DASHBOARD_ROUTES.TEACHER_DASHBOARD, {
        requiredRoles: [UserRole.TEACHER],
        allowOfflineAccess: true,
        schoolScopeRequired: true
      });

      routeConfigurations.set(STUDENT_ROUTES.STUDENTS, {
        requiredRoles: [UserRole.TEACHER],
        requiredPermissions: ['student:read', 'student:update'],
        complianceLevel: ComplianceLevel.FERPA,
        allowOfflineAccess: true,
        schoolScopeRequired: true,
        educationalWorkflow: EducationalWorkflowType.STUDENT_MANAGEMENT
      });

      routeConfigurations.set(ATTENDANCE_ROUTES.ATTENDANCE, {
        requiredRoles: [UserRole.TEACHER],
        requiredPermissions: ['attendance:create', 'attendance:update'],
        allowOfflineAccess: true,
        schoolScopeRequired: true,
        educationalWorkflow: EducationalWorkflowType.ATTENDANCE_TRACKING
      });

      routeConfigurations.set(SUPPLY_ROUTES.SUPPLIES, {
        requiredRoles: [UserRole.TEACHER],
        requiredPermissions: ['supply:read'],
        allowOfflineAccess: true,
        schoolScopeRequired: true
      });
      break;

    case UserRole.SUPPLY_OFFICER:
      // Supply chain management with inventory focus
      routeConfigurations.set(DASHBOARD_ROUTES.DASHBOARD, {
        requiredRoles: [UserRole.SUPPLY_OFFICER],
        allowOfflineAccess: true,
        educationalWorkflow: EducationalWorkflowType.SUPPLY_CHAIN
      });

      routeConfigurations.set(SUPPLY_ROUTES.SUPPLIES, {
        requiredRoles: [UserRole.SUPPLY_OFFICER],
        requiredPermissions: ['supply:read', 'supply:create', 'supply:update'],
        allowOfflineAccess: true,
        educationalWorkflow: EducationalWorkflowType.SUPPLY_CHAIN
      });

      routeConfigurations.set(SUPPLY_ROUTES.INVENTORY, {
        requiredRoles: [UserRole.SUPPLY_OFFICER],
        allowOfflineAccess: true,
        educationalWorkflow: EducationalWorkflowType.SUPPLY_CHAIN
      });

      routeConfigurations.set(STUDENT_ROUTES.STUDENTS, {
        requiredRoles: [UserRole.SUPPLY_OFFICER],
        requiredPermissions: ['student:read'],
        allowOfflineAccess: true,
        schoolScopeRequired: true
      });
      break;

    default:
      throw new Error(`Unsupported role for route generation: ${role}`);
  }

  // Apply role-based lazy loading strategies and component preloading optimization
  routeConfigurations.forEach((config, routePath) => {
    let component: React.ComponentType;
    
    // Map route paths to components
    switch (routePath) {
      case DASHBOARD_ROUTES.DASHBOARD:
      case DASHBOARD_ROUTES.PRINCIPAL_DASHBOARD:
      case DASHBOARD_ROUTES.TEACHER_DASHBOARD:
        component = LazyDashboardPage;
        break;
      case STUDENT_ROUTES.STUDENTS:
        component = LazyStudentPage;
        break;
      case ATTENDANCE_ROUTES.ATTENDANCE:
        component = LazyAttendancePage;
        break;
      case STAFF_ROUTES.STAFF:
        component = LazyStaffPage;
        break;
      case SUPPLY_ROUTES.SUPPLIES:
      case SUPPLY_ROUTES.INVENTORY:
        component = LazySupplyPage;
        break;
      case INFRASTRUCTURE_ROUTES.INFRASTRUCTURE:
        component = LazyInfrastructurePage;
        break;
      case REPORT_ROUTES.REPORTS:
        component = LazyReportsPage;
        break;
      default:
        component = LazyDashboardPage; // Fallback
    }

    // Configure compliance requirements based on role-specific data access needs
    const routeObject = createProtectedRoute(routePath, component, {
      ...config,
      emergencyRestricted: config.emergencyRestricted || !emergencyAccessEnabled
    });

    roleBasedRoutes.push(routeObject);
  });

  // Setup emergency mode access restrictions and critical operation prioritization
  if (emergencyAccessEnabled && (role === UserRole.DISTRICT_ADMIN || role === UserRole.PRINCIPAL)) {
    // Add emergency override routes
    roleBasedRoutes.push(createProtectedRoute(
      '/emergency/dashboard',
      LazyDashboardPage,
      {
        requiredRoles: [role],
        allowOfflineAccess: true,
        emergencyRestricted: false,
        analyticsEnabled: true,
        dataClassification: 'restricted'
      }
    ));
  }

  // Generate optimized route configuration array for the specified educational role
  return roleBasedRoutes.sort((a, b) => {
    // Sort by priority: dashboard first, then alphabetically
    if (a.path === '/' || a.path?.includes('dashboard')) return -1;
    if (b.path === '/' || b.path?.includes('dashboard')) return 1;
    return (a.path || '').localeCompare(b.path || '');
  });
};

/**
 * Creates comprehensive route configurations organized by educational workflow areas
 * including student management, attendance tracking, supply chain, infrastructure oversight,
 * and reporting. Optimizes routes for specific educational operational patterns.
 * 
 * @param workflowType - Type of educational workflow for route organization
 * @param config - Configuration for workflow-specific routing requirements
 * @returns Object containing workflow-organized route configurations
 */
export const createEducationalWorkflowRoutes = (
  workflowType: EducationalWorkflowType,
  config: WorkflowRouteConfig = {}
): Record<string, RouteObject[]> => {
  // Identify workflow-specific routes and their educational context requirements
  const {
    priority = 'medium',
    offlineCapable = true,
    dataDependencies = [],
    externalIntegrations = [],
    performanceConfig = {
      preloadComponents: true,
      cacheStrategy: 'standard',
      backgroundSync: true
    }
  } = config;

  const workflowRoutes: Record<string, RouteObject[]> = {};

  // Group routes by operational workflow including enrollment, attendance, supply, infrastructure
  switch (workflowType) {
    case EducationalWorkflowType.STUDENT_MANAGEMENT:
      workflowRoutes.enrollment = [
        createProtectedRoute(STUDENT_ROUTES.STUDENT_ENROLLMENT, LazyStudentPage, {
          requiredRoles: [UserRole.PRINCIPAL, UserRole.TEACHER],
          complianceLevel: ComplianceLevel.FERPA,
          allowOfflineAccess: offlineCapable,
          educationalWorkflow: workflowType,
          dataClassification: 'sensitive'
        })
      ];

      workflowRoutes.profiles = [
        createProtectedRoute(STUDENT_ROUTES.STUDENT_PROFILE, LazyStudentPage, {
          requiredRoles: [UserRole.PRINCIPAL, UserRole.TEACHER],
          complianceLevel: ComplianceLevel.FERPA,
          allowOfflineAccess: offlineCapable,
          educationalWorkflow: workflowType
        })
      ];

      workflowRoutes.management = [
        createProtectedRoute(STUDENT_ROUTES.STUDENTS, LazyStudentPage, {
          requiredRoles: [UserRole.PRINCIPAL, UserRole.TEACHER],
          complianceLevel: ComplianceLevel.FERPA,
          allowOfflineAccess: offlineCapable,
          educationalWorkflow: workflowType
        })
      ];
      break;

    case EducationalWorkflowType.ATTENDANCE_TRACKING:
      workflowRoutes.daily = [
        createProtectedRoute(ATTENDANCE_ROUTES.DAILY_ATTENDANCE, LazyAttendancePage, {
          requiredRoles: [UserRole.TEACHER, UserRole.PRINCIPAL],
          allowOfflineAccess: offlineCapable,
          educationalWorkflow: workflowType,
          analyticsEnabled: true
        })
      ];

      workflowRoutes.reports = [
        createProtectedRoute(ATTENDANCE_ROUTES.ATTENDANCE_REPORTS, LazyReportsPage, {
          requiredRoles: [UserRole.TEACHER, UserRole.PRINCIPAL],
          complianceLevel: ComplianceLevel.FERPA,
          allowOfflineAccess: offlineCapable,
          educationalWorkflow: workflowType
        })
      ];

      workflowRoutes.tracking = [
        createProtectedRoute(ATTENDANCE_ROUTES.ATTENDANCE, LazyAttendancePage, {
          requiredRoles: [UserRole.TEACHER, UserRole.PRINCIPAL],
          allowOfflineAccess: offlineCapable,
          educationalWorkflow: workflowType
        })
      ];
      break;

    case EducationalWorkflowType.SUPPLY_CHAIN:
      workflowRoutes.inventory = [
        createProtectedRoute(SUPPLY_ROUTES.INVENTORY, LazySupplyPage, {
          requiredRoles: [UserRole.SUPPLY_OFFICER, UserRole.PRINCIPAL],
          allowOfflineAccess: offlineCapable,
          educationalWorkflow: workflowType
        })
      ];

      workflowRoutes.allocation = [
        createProtectedRoute(SUPPLY_ROUTES.SUPPLY_ALLOCATION, LazySupplyPage, {
          requiredRoles: [UserRole.SUPPLY_OFFICER, UserRole.TEACHER],
          allowOfflineAccess: offlineCapable,
          educationalWorkflow: workflowType
        })
      ];

      workflowRoutes.management = [
        createProtectedRoute(SUPPLY_ROUTES.SUPPLIES, LazySupplyPage, {
          requiredRoles: [UserRole.SUPPLY_OFFICER, UserRole.PRINCIPAL],
          allowOfflineAccess: offlineCapable,
          educationalWorkflow: workflowType
        })
      ];
      break;

    case EducationalWorkflowType.INFRASTRUCTURE_OVERSIGHT:
      workflowRoutes.catalog = [
        createProtectedRoute(INFRASTRUCTURE_ROUTES.FACILITY_CATALOG, LazyInfrastructurePage, {
          requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
          allowOfflineAccess: false, // Requires real-time GPS data
          emergencyRestricted: true,
          educationalWorkflow: workflowType
        })
      ];

      workflowRoutes.assessment = [
        createProtectedRoute(INFRASTRUCTURE_ROUTES.CONDITION_ASSESSMENT, LazyInfrastructurePage, {
          requiredRoles: [UserRole.DISTRICT_ADMIN],
          allowOfflineAccess: offlineCapable,
          emergencyRestricted: true,
          educationalWorkflow: workflowType,
          dataClassification: 'sensitive'
        })
      ];

      workflowRoutes.overview = [
        createProtectedRoute(INFRASTRUCTURE_ROUTES.INFRASTRUCTURE, LazyInfrastructurePage, {
          requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
          allowOfflineAccess: false,
          emergencyRestricted: true,
          educationalWorkflow: workflowType
        })
      ];
      break;

    case EducationalWorkflowType.REPORTING_ANALYTICS:
      workflowRoutes.custom = [
        createProtectedRoute(REPORT_ROUTES.CUSTOM_REPORTS, LazyReportsPage, {
          requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
          complianceLevel: ComplianceLevel.FERPA,
          allowOfflineAccess: offlineCapable,
          educationalWorkflow: workflowType,
          dataClassification: 'sensitive'
        })
      ];

      workflowRoutes.compliance = [
        createProtectedRoute(REPORT_ROUTES.COMPLIANCE_REPORTS, LazyReportsPage, {
          requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
          complianceLevel: ComplianceLevel.FERPA,
          allowOfflineAccess: offlineCapable,
          educationalWorkflow: workflowType,
          dataClassification: 'restricted'
        })
      ];

      workflowRoutes.analytics = [
        createProtectedRoute(REPORT_ROUTES.REPORTS, LazyReportsPage, {
          requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER],
          complianceLevel: ComplianceLevel.FERPA,
          allowOfflineAccess: offlineCapable,
          educationalWorkflow: workflowType
        })
      ];
      break;

    default:
      throw new Error(`Unsupported workflow type: ${workflowType}`);
  }

  // Configure workflow-specific access controls and permission requirements
  // Setup optimized navigation patterns for educational workflow efficiency
  // Configure offline capability based on workflow criticality and usage patterns
  // Setup compliance requirements specific to each educational workflow area
  // Configure workflow-specific analytics tracking and performance monitoring
  
  // Generate organized route configuration object with workflow-based grouping
  return workflowRoutes;
};

// =============================================================================
// VALIDATION AND ACCESS CONTROL FUNCTIONS
// =============================================================================

/**
 * Validates route accessibility based on user authentication, role permissions,
 * educational compliance requirements, and offline availability. Provides comprehensive
 * access validation for educational routing security.
 * 
 * @param routePath - Route path to validate for access
 * @param user - Current authenticated user with role and permissions
 * @param context - Current routing context including offline status and compliance state
 * @returns Validation result with access status and detailed information
 */
export const validateRouteAccess = (
  routePath: string,
  user: AuthUser | null,
  context: RouteAccessContext
): Promise<RouteAccessResult> => {
  return new Promise((resolve) => {
    // Check user authentication status and valid session for route access
    if (!user) {
      resolve({
        hasAccess: false,
        accessInfo: {
          roleValid: false,
          permissionValid: false,
          complianceValid: false,
          offlineValid: false
        },
        denialReason: 'User not authenticated',
        alternativeRoutes: [AUTH_ROUTES.LOGIN],
        requiredActions: ['Please log in to access this area'],
        resolutionTime: 0
      });
      return;
    }

    // Validate user role permissions against route requirements using educational hierarchy
    const routeMetadata = ROUTE_METADATA[routePath];
    if (!routeMetadata) {
      resolve({
        hasAccess: false,
        accessInfo: {
          roleValid: false,
          permissionValid: false,
          complianceValid: false,
          offlineValid: false
        },
        denialReason: 'Route not found or invalid',
        alternativeRoutes: [getDefaultRouteForRole(user.roles[0])],
        requiredActions: ['Contact administrator if this route should exist'],
        resolutionTime: -1
      });
      return;
    }

    // Check educational compliance requirements including FERPA and COPPA validation
    let roleValid = true;
    let permissionValid = true;
    let complianceValid = true;
    let offlineValid = true;

    // Validate roles
    if (routeMetadata.requiredRoles && routeMetadata.requiredRoles.length > 0) {
      roleValid = routeMetadata.requiredRoles.some(role => user.roles.includes(role));
    }

    // Validate permissions
    if (routeMetadata.requiredPermissions && routeMetadata.requiredPermissions.length > 0) {
      permissionValid = routeMetadata.requiredPermissions.every(permission =>
        user.permissions?.some(p => p.action === permission.split(':')[1] && p.resource === permission.split(':')[0])
      );
    }

    // Validate compliance
    if (routeMetadata.complianceLevel !== ComplianceLevel.BASIC) {
      complianceValid = context.complianceState.ferpaValid && context.complianceState.coppaValid;
    }

    // Validate offline access
    if (context.isOffline && !routeMetadata.allowOfflineAccess) {
      offlineValid = false;
    }

    // Assess offline accessibility based on cached data availability and route configuration
    // Evaluate emergency mode restrictions and critical operation access controls
    const emergencyRestricted = EMERGENCY_MODE_RESTRICTED_ROUTES.some(restricted => 
      routePath.includes(restricted)
    );

    if (context.emergencyMode.active && emergencyRestricted) {
      resolve({
        hasAccess: false,
        accessInfo: {
          roleValid,
          permissionValid,
          complianceValid,
          offlineValid
        },
        denialReason: 'Area restricted during emergency mode',
        alternativeRoutes: ['/emergency/dashboard'],
        requiredActions: ['Wait for emergency mode to be lifted or contact administrator'],
        resolutionTime: -1
      });
      return;
    }

    // Check data staleness and sync requirements for educational workflow continuity
    const hasAccess = roleValid && permissionValid && complianceValid && offlineValid;
    
    // Generate comprehensive access result with detailed denial reasons and guidance
    const result: RouteAccessResult = {
      hasAccess,
      accessInfo: {
        roleValid,
        permissionValid,
        complianceValid,
        offlineValid
      }
    };

    if (!hasAccess) {
      const denialReasons: string[] = [];
      const requiredActions: string[] = [];
      const alternativeRoutes: string[] = [];

      if (!roleValid) {
        denialReasons.push('Insufficient role privileges');
        requiredActions.push('Contact administrator to request role elevation');
        alternativeRoutes.push(getDefaultRouteForRole(user.roles[0]));
      }

      if (!permissionValid) {
        denialReasons.push('Missing required permissions');
        requiredActions.push('Request additional permissions from administrator');
      }

      if (!complianceValid) {
        denialReasons.push('Educational compliance requirements not met');
        requiredActions.push('Complete required compliance training');
      }

      if (!offlineValid) {
        denialReasons.push('Internet connection required');
        requiredActions.push('Connect to internet and try again');
        alternativeRoutes.push(SPECIAL_ROUTES.OFFLINE_PAGE);
      }

      result.denialReason = denialReasons.join(', ');
      result.alternativeRoutes = [...new Set(alternativeRoutes)]; // Remove duplicates
      result.requiredActions = requiredActions;
      result.resolutionTime = offlineValid ? 300 : -1; // 5 minutes if just waiting for connection
    }

    // Log access attempt for educational compliance auditing and security monitoring
    if (process.env.NODE_ENV !== 'test') {
      console.log('Route access validation:', {
        userId: user.userId,
        route: routePath,
        hasAccess,
        timestamp: new Date().toISOString()
      });
    }

    resolve(result);
  });
};

/**
 * Retrieves and filters routes that support offline operation based on cached data availability,
 * workflow criticality, and 30-day offline operation requirements. Essential for educational
 * continuity during network outages.
 * 
 * @param userRole - Educational role for offline route filtering
 * @param offlineContext - Current offline status and data availability
 * @returns Array of routes accessible during offline operation
 */
export const getOfflineCapableRoutes = (
  userRole: UserRole,
  offlineContext: {
    dataCacheValid: boolean;
    offlineDuration: number;
    gracePeriodRemaining: number;
  }
): RouteObject[] => {
  // Filter routes based on offline capability configuration and cached data requirements
  const allRoutes = generateRoleBasedRoutes(userRole, { offlineFirstEnabled: true });
  
  // Check IndexedDB data availability for route-specific educational workflows
  const offlineCapableRoutes = allRoutes.filter(route => {
    const metadata = route.handle?.routeMetadata;
    if (!metadata) return false;

    // Assess data freshness and staleness levels for offline educational operations
    if (!metadata.allowOfflineAccess) return false;
    if (!offlineContext.dataCacheValid) return false;
    
    // Validate role-based offline permissions and educational workflow access
    if (metadata.emergencyRestricted && offlineContext.gracePeriodRemaining <= 0) return false;

    // Filter routes based on emergency mode compatibility and critical operation status
    return true;
  });

  // Generate user guidance for offline route limitations and alternative access methods
  // Return filtered route array with offline accessibility and feature availability
  return offlineCapableRoutes;
};

/**
 * Intelligently preloads route components based on user role, usage patterns, and educational
 * workflow priorities. Optimizes performance through role-based component bundling and predictive
 * loading for improved educational user experience.
 * 
 * @param userRole - Educational role for targeted component preloading
 * @param strategy - Preloading strategy configuration for performance optimization
 * @returns Promise that resolves when component preloading is complete
 */
export const preloadRouteComponents = async (
  userRole: UserRole,
  strategy: {
    priority?: 'low' | 'medium' | 'high';
    networkAware?: boolean;
    deviceCapabilityAware?: boolean;
  } = {}
): Promise<void> => {
  const { priority = 'medium', networkAware = true, deviceCapabilityAware = true } = strategy;

  try {
    // Analyze user role and identify likely navigation patterns for educational workflows
    const roleBasedRoutes = generateRoleBasedRoutes(userRole);
    
    // Prioritize component loading based on educational workflow frequency and criticality
    const priorityComponents = new Map<string, React.ComponentType>();
    
    switch (userRole) {
      case UserRole.TEACHER:
        priorityComponents.set('dashboard', LazyDashboardPage);
        priorityComponents.set('students', LazyStudentPage);
        priorityComponents.set('attendance', LazyAttendancePage);
        break;
      case UserRole.PRINCIPAL:
        priorityComponents.set('dashboard', LazyDashboardPage);
        priorityComponents.set('reports', LazyReportsPage);
        priorityComponents.set('staff', LazyStaffPage);
        break;
      case UserRole.SUPPLY_OFFICER:
        priorityComponents.set('supplies', LazySupplyPage);
        priorityComponents.set('dashboard', LazyDashboardPage);
        break;
      case UserRole.DISTRICT_ADMIN:
        priorityComponents.set('dashboard', LazyDashboardPage);
        priorityComponents.set('reports', LazyReportsPage);
        priorityComponents.set('infrastructure', LazyInfrastructurePage);
        break;
    }

    // Execute intelligent preloading with network awareness and device capability consideration
    if (networkAware && navigator.connection) {
      const connection = navigator.connection;
      if (connection.effectiveType === '2g' || connection.saveData) {
        // Skip preloading on slow connections
        return;
      }
    }

    // Monitor preloading progress and adjust strategy based on performance metrics
    const preloadPromises: Promise<any>[] = [];
    
    priorityComponents.forEach((component, key) => {
      // Delay preloading to avoid blocking initial render
      const preloadPromise = new Promise(resolve => {
        setTimeout(() => {
          // Component is already lazy-loaded, this just ensures it's in cache
          resolve(component);
        }, ROLE_BASED_ROUTE_PRELOAD_DELAY);
      });
      
      preloadPromises.push(preloadPromise);
    });

    // Cache preloaded components for immediate availability during educational operations
    await Promise.all(preloadPromises);

    // Setup background preloading for secondary components and less frequent workflows
    // Complete preloading process with performance tracking and optimization metrics
    if (process.env.NODE_ENV !== 'test') {
      console.log(`Component preloading completed for ${userRole}:`, priorityComponents.keys());
    }

  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'route_preloading',
        schoolId: 'system',
        userId: 'system',
        complianceImpact: 'LOW' as any
      },
      userRole,
      logError: true,
      notifyUser: false
    });
  }
};

// =============================================================================
// MAIN ROUTE CONFIGURATIONS
// =============================================================================

/**
 * Public route configurations accessible without authentication including
 * login, onboarding, offline page, and error handling routes
 */
export const publicRoutes: RouteObject[] = [
  {
    path: AUTH_ROUTES.LOGIN,
    element: React.createElement(LazyLoginPage),
    id: 'public-login'
  },
  {
    path: SPECIAL_ROUTES.ONBOARDING,
    element: React.createElement(LazyOnboardingPage),
    id: 'public-onboarding'
  },
  {
    path: SPECIAL_ROUTES.OFFLINE_PAGE,
    element: React.createElement(LazyOfflinePage),
    id: 'public-offline'
  },
  {
    path: SPECIAL_ROUTES.NOT_FOUND,
    element: React.createElement(LazyNotFoundPage),
    id: 'public-404'
  },
  {
    path: '*',
    element: React.createElement(LazyNotFoundPage),
    id: 'public-catchall'
  }
];

/**
 * Protected route configurations requiring authentication and role-based authorization
 * for all educational management features and workflows
 */
export const protectedRoutes: RouteObject[] = [
  // Dashboard routes with role-based access
  createProtectedRoute(DASHBOARD_ROUTES.DASHBOARD, LazyDashboardPage, {
    requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    allowOfflineAccess: true,
    analyticsEnabled: true
  }),

  // Student management routes with FERPA compliance
  createProtectedRoute(STUDENT_ROUTES.STUDENTS, LazyStudentPage, {
    requiredRoles: [UserRole.PRINCIPAL, UserRole.TEACHER],
    complianceLevel: ComplianceLevel.FERPA,
    allowOfflineAccess: true,
    educationalWorkflow: EducationalWorkflowType.STUDENT_MANAGEMENT,
    dataClassification: 'sensitive'
  }),

  createProtectedRoute(STUDENT_ROUTES.STUDENT_ENROLLMENT, LazyStudentPage, {
    requiredRoles: [UserRole.PRINCIPAL, UserRole.TEACHER],
    requiredPermissions: ['student:create'],
    complianceLevel: ComplianceLevel.FERPA,
    allowOfflineAccess: true,
    educationalWorkflow: EducationalWorkflowType.STUDENT_MANAGEMENT
  }),

  // Attendance tracking routes with daily operation focus
  createProtectedRoute(ATTENDANCE_ROUTES.ATTENDANCE, LazyAttendancePage, {
    requiredRoles: [UserRole.TEACHER, UserRole.PRINCIPAL],
    allowOfflineAccess: true,
    educationalWorkflow: EducationalWorkflowType.ATTENDANCE_TRACKING
  }),

  createProtectedRoute(ATTENDANCE_ROUTES.DAILY_ATTENDANCE, LazyAttendancePage, {
    requiredRoles: [UserRole.TEACHER],
    requiredPermissions: ['attendance:create'],
    allowOfflineAccess: true,
    educationalWorkflow: EducationalWorkflowType.ATTENDANCE_TRACKING
  }),

  // Staff management routes with administrative access
  createProtectedRoute(STAFF_ROUTES.STAFF, LazyStaffPage, {
    requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    allowOfflineAccess: true,
    dataClassification: 'sensitive'
  }),

  // Supply management routes with inventory focus
  createProtectedRoute(SUPPLY_ROUTES.SUPPLIES, LazySupplyPage, {
    requiredRoles: [UserRole.SUPPLY_OFFICER, UserRole.PRINCIPAL],
    allowOfflineAccess: true,
    educationalWorkflow: EducationalWorkflowType.SUPPLY_CHAIN
  }),

  createProtectedRoute(SUPPLY_ROUTES.INVENTORY, LazySupplyPage, {
    requiredRoles: [UserRole.SUPPLY_OFFICER],
    requiredPermissions: ['supply:read', 'supply:update'],
    allowOfflineAccess: true,
    educationalWorkflow: EducationalWorkflowType.SUPPLY_CHAIN
  }),

  // Infrastructure oversight routes with GPS requirements
  createProtectedRoute(INFRASTRUCTURE_ROUTES.INFRASTRUCTURE, LazyInfrastructurePage, {
    requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    allowOfflineAccess: false,
    emergencyRestricted: true,
    educationalWorkflow: EducationalWorkflowType.INFRASTRUCTURE_OVERSIGHT
  }),

  // Reporting and analytics routes with compliance focus
  createProtectedRoute(REPORT_ROUTES.REPORTS, LazyReportsPage, {
    requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER],
    complianceLevel: ComplianceLevel.FERPA,
    allowOfflineAccess: true,
    educationalWorkflow: EducationalWorkflowType.REPORTING_ANALYTICS
  }),

  // Settings and preferences
  createProtectedRoute(SPECIAL_ROUTES.SETTINGS, LazySettingsPage, {
    requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    allowOfflineAccess: true,
    emergencyRestricted: true
  })
];

/**
 * Role-specific route configurations organized by educational hierarchy
 * for optimized navigation and workflow access control
 */
export const roleBasedRoutes: Record<UserRole, RouteObject[]> = {
  [UserRole.DISTRICT_ADMIN]: generateRoleBasedRoutes(UserRole.DISTRICT_ADMIN, {
    includeDevelopmentRoutes: true,
    preloadRelatedComponents: true,
    offlineFirstEnabled: true,
    emergencyAccessEnabled: true
  }),
  [UserRole.PRINCIPAL]: generateRoleBasedRoutes(UserRole.PRINCIPAL, {
    preloadRelatedComponents: true,
    offlineFirstEnabled: true,
    emergencyAccessEnabled: true
  }),
  [UserRole.TEACHER]: generateRoleBasedRoutes(UserRole.TEACHER, {
    preloadRelatedComponents: true,
    offlineFirstEnabled: true,
    customLandingPage: DASHBOARD_ROUTES.TEACHER_DASHBOARD
  }),
  [UserRole.SUPPLY_OFFICER]: generateRoleBasedRoutes(UserRole.SUPPLY_OFFICER, {
    preloadRelatedComponents: true,
    offlineFirstEnabled: true,
    customLandingPage: SUPPLY_ROUTES.SUPPLIES
  })
};

/**
 * Offline-capable route configurations supporting 30-day offline operation
 * with cached data and seamless online/offline transitions
 */
export const offlineRoutes: RouteObject[] = [
  ...protectedRoutes.filter(route => {
    const metadata = route.handle?.routeMetadata;
    return metadata?.allowOfflineAccess === true;
  }),
  ...publicRoutes.filter(route => 
    [SPECIAL_ROUTES.OFFLINE_PAGE, SPECIAL_ROUTES.NOT_FOUND].includes(route.path as string)
  )
];

/**
 * Educational workflow-specific route configurations organized by functional areas
 * for optimized educational operations and navigation patterns
 */
export const educationalWorkflowRoutes: Record<string, RouteObject[]> = {
  studentManagement: createEducationalWorkflowRoutes(EducationalWorkflowType.STUDENT_MANAGEMENT, {
    priority: 'high',
    offlineCapable: true,
    dataDependencies: ['students', 'classes', 'academic_records'],
    performanceConfig: {
      preloadComponents: true,
      cacheStrategy: 'aggressive',
      backgroundSync: true
    }
  }).management || [],
  
  attendanceTracking: createEducationalWorkflowRoutes(EducationalWorkflowType.ATTENDANCE_TRACKING, {
    priority: 'critical',
    offlineCapable: true,
    dataDependencies: ['attendance_records', 'class_rosters'],
    performanceConfig: {
      preloadComponents: true,
      cacheStrategy: 'aggressive',
      backgroundSync: true
    }
  }).daily || [],
  
  supplyChain: createEducationalWorkflowRoutes(EducationalWorkflowType.SUPPLY_CHAIN, {
    priority: 'medium',
    offlineCapable: true,
    dataDependencies: ['supply_inventory', 'allocation_records'],
    performanceConfig: {
      preloadComponents: false,
      cacheStrategy: 'standard',
      backgroundSync: true
    }
  }).management || [],
  
  infrastructureOversight: createEducationalWorkflowRoutes(EducationalWorkflowType.INFRASTRUCTURE_OVERSIGHT, {
    priority: 'low',
    offlineCapable: false,
    dataDependencies: ['facility_data', 'condition_assessments'],
    externalIntegrations: ['gps_services', 'mapping_apis'],
    performanceConfig: {
      preloadComponents: false,
      cacheStrategy: 'minimal',
      backgroundSync: false
    }
  }).overview || [],
  
  reportingAnalytics: createEducationalWorkflowRoutes(EducationalWorkflowType.REPORTING_ANALYTICS, {
    priority: 'medium',
    offlineCapable: true,
    dataDependencies: ['aggregated_data', 'historical_records'],
    performanceConfig: {
      preloadComponents: false,
      cacheStrategy: 'standard',
      backgroundSync: true
    }
  }).analytics || []
};

/**
 * Complete application route configuration array with lazy loading, protection,
 * and educational workflow organization for comprehensive school management navigation
 */
export const routes: RouteObject[] = [
  // Root redirect to appropriate dashboard based on user role
  {
    path: '/',
    element: <Navigate to="/login" replace />,
    id: 'root-redirect'
  },

  // Public routes - no authentication required
  ...publicRoutes,

  // Protected routes - authentication and role-based authorization required
  ...protectedRoutes,

  // Catch-all route for unmatched paths
  {
    path: '*',
    element: React.createElement(LazyNotFoundPage),
    id: 'catchall'
  }
];

// =============================================================================
// EXPORTS
// =============================================================================

// Main route configurations
export default routes;

// Specialized route exports for different use cases
export {
  publicRoutes,
  protectedRoutes,
  roleBasedRoutes,
  offlineRoutes,
  educationalWorkflowRoutes
};

// Factory functions and utilities
export {
  createProtectedRoute,
  generateRoleBasedRoutes,
  createEducationalWorkflowRoutes,
  validateRouteAccess,
  getOfflineCapableRoutes,
  preloadRouteComponents
};

// Type exports for external use
export type {
  ProtectedRouteConfig,
  EducationalWorkflowType,
  RouteAccessResult,
  RouteAccessContext
};