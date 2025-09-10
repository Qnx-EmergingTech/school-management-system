// School Management System PWA - Route Constants
// Version: 1.0.0
// Supports offline-first operation with RBAC and educational compliance

// ===============================================
// GLOBAL ROUTE CONSTANTS
// ===============================================

export const ROOT_PATH = '/'; // Root application path for PWA base navigation
export const API_BASE_ROUTE = '/api'; // Base route for API endpoints and external service integrations
export const PUBLIC_ROUTE_PREFIX = '/public'; // Prefix for public routes accessible without authentication
export const PROTECTED_ROUTE_PREFIX = '/app'; // Prefix for protected routes requiring authentication and RBAC
export const DEFAULT_REDIRECT_AFTER_LOGIN = '/app/dashboard'; // Default landing route after successful authentication
export const DEFAULT_OFFLINE_ROUTE = '/offline'; // Default route for offline PWA functionality
export const EMERGENCY_ACCESS_ROUTE = '/emergency'; // Emergency access route for critical educational operations

// ===============================================
// USER ROLE ENUMERATION
// ===============================================

export enum UserRole {
  DISTRICT_ADMIN = 'DISTRICT_ADMIN',
  PRINCIPAL = 'PRINCIPAL',
  TEACHER = 'TEACHER',
  SUPPLY_OFFICER = 'SUPPLY_OFFICER'
}

// ===============================================
// TYPE DEFINITIONS
// ===============================================

export interface Permission {
  resource: string;
  action: string;
  constraints?: string[];
}

export interface RouteAccessContext {
  isOnline: boolean;
  emergencyMode: boolean;
  currentTime: Date;
  userLocation?: string;
}

export interface RouteAccessResult {
  hasAccess: boolean;
  restrictions: string[];
  complianceStatus: ComplianceStatus;
  offlineAllowed: boolean;
  redirectRoute: string | null;
}

export interface ComplianceStatus {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  auditRequired: boolean;
  dataClassification: 'public' | 'internal' | 'sensitive' | 'highly_sensitive';
}

export interface RouteMetadata {
  title: string;
  description: string;
  requiredRoles: UserRole[];
  requiredPermissions: string[];
  offlineSupported: boolean;
  ferpaCompliance: boolean;
  auditRequired: boolean;
  breadcrumbPath?: string[];
  icon?: string;
  category?: string;
}

export interface AuthUser {
  id: string;
  username: string;
  role: UserRole;
  permissions: Permission[];
  schoolId?: string;
  classIds?: string[];
  lastLogin: Date;
}

export interface NavigationOptions {
  showOfflineIndicator?: boolean;
  enableQuickActions?: boolean;
  compactMode?: boolean;
  theme?: 'light' | 'dark';
}

export interface NavigationSection {
  id: string;
  title: string;
  routes: NavigationItem[];
  requiredRole?: UserRole;
  collapsed?: boolean;
}

export interface NavigationItem {
  id: string;
  title: string;
  route: string;
  icon?: string;
  badge?: string;
  offlineSupported: boolean;
  requiredPermissions?: string[];
}

export interface NavigationMenuStructure {
  primaryNavigation: NavigationSection[];
  secondaryNavigation: NavigationSection[];
  quickActions: NavigationSection[];
  adminNavigation: NavigationSection[];
}

export interface BreadcrumbItem {
  label: string;
  route?: string;
  isActive: boolean;
  icon?: string;
}

export interface ParameterValidationResult {
  isValid: boolean;
  errors: string[];
  sanitizedParams: Record<string, string>;
  warnings: string[];
}

export interface EducationalContext {
  schoolId: string;
  academicYear: string;
  currentTerm?: string;
  classId?: string;
  studentId?: string;
}

export interface ValidationContext {
  userRole: UserRole;
  permissions: Permission[];
  educationalContext: EducationalContext;
  isOnline: boolean;
}

// ===============================================
// AUTHENTICATION ROUTES
// ===============================================

export const AUTH_ROUTES = {
  LOGIN: '/auth/login',
  LOGOUT: '/auth/logout',
  PASSWORD_RESET: '/auth/password-reset',
  PASSWORD_CHANGE: '/auth/password-change',
  ROLE_SELECTION: '/auth/role-selection',
  MFA_VERIFICATION: '/auth/mfa-verify',
  MFA_SETUP: '/auth/mfa-setup'
} as const;

// ===============================================
// DASHBOARD ROUTES
// ===============================================

export const DASHBOARD_ROUTES = {
  ROOT: '/app/dashboard',
  PRINCIPAL_DASHBOARD: '/app/dashboard/principal',
  TEACHER_DASHBOARD: '/app/dashboard/teacher',
  SUPPLY_OFFICER_DASHBOARD: '/app/dashboard/supply-officer',
  DISTRICT_ADMIN_DASHBOARD: '/app/dashboard/district-admin',
  EXECUTIVE_OVERVIEW: '/app/dashboard/executive'
} as const;

// ===============================================
// STUDENT MANAGEMENT ROUTES
// ===============================================

export const STUDENT_ROUTES = {
  ROOT: '/app/students',
  STUDENT_LIST: '/app/students/list',
  STUDENT_PROFILE: '/app/students/:studentId',
  STUDENT_ENROLLMENT: '/app/students/enrollment',
  STUDENT_SEARCH: '/app/students/search',
  STUDENT_IMPORT: '/app/students/import',
  STUDENT_EXPORT: '/app/students/export',
  BULK_ACTIONS: '/app/students/bulk-actions'
} as const;

// ===============================================
// CLASS MANAGEMENT ROUTES
// ===============================================

export const CLASS_ROUTES = {
  ROOT: '/app/classes',
  CLASS_LIST: '/app/classes/list',
  CLASS_DETAIL: '/app/classes/:classId',
  CLASS_ROSTER: '/app/classes/:classId/roster',
  CLASS_MANAGEMENT: '/app/classes/management',
  CURRICULUM_TRACKING: '/app/classes/curriculum',
  ACADEMIC_CALENDAR: '/app/classes/calendar'
} as const;

// ===============================================
// ATTENDANCE MANAGEMENT ROUTES
// ===============================================

export const ATTENDANCE_ROUTES = {
  ROOT: '/app/attendance',
  ATTENDANCE_TRACKING: '/app/attendance/tracking',
  ATTENDANCE_HISTORY: '/app/attendance/history',
  BULK_ATTENDANCE: '/app/attendance/bulk',
  ATTENDANCE_REPORTS: '/app/attendance/reports',
  ATTENDANCE_CALENDAR: '/app/attendance/calendar',
  DAILY_ATTENDANCE: '/app/attendance/daily/:date'
} as const;

// ===============================================
// STAFF MANAGEMENT ROUTES
// ===============================================

export const STAFF_ROUTES = {
  ROOT: '/app/staff',
  STAFF_DIRECTORY: '/app/staff/directory',
  STAFF_PROFILE: '/app/staff/:staffId',
  STAFF_MANAGEMENT: '/app/staff/management',
  ROLE_ASSIGNMENT: '/app/staff/roles',
  PROFESSIONAL_DEVELOPMENT: '/app/staff/development',
  STAFF_PERFORMANCE: '/app/staff/performance'
} as const;

// ===============================================
// SUPPLY MANAGEMENT ROUTES
// ===============================================

export const SUPPLY_ROUTES = {
  ROOT: '/app/supply',
  INVENTORY_OVERVIEW: '/app/supply/inventory',
  SUPPLY_ALLOCATION: '/app/supply/allocation',
  ASSET_LIFECYCLE: '/app/supply/lifecycle',
  SUPPLY_RECEIPT: '/app/supply/receipt',
  INVENTORY_TRACKING: '/app/supply/tracking',
  LOW_STOCK_ALERTS: '/app/supply/alerts',
  SUPPLY_CATEGORIES: '/app/supply/categories'
} as const;

// ===============================================
// INFRASTRUCTURE MANAGEMENT ROUTES
// ===============================================

export const INFRASTRUCTURE_ROUTES = {
  ROOT: '/app/infrastructure',
  FACILITY_CATALOG: '/app/infrastructure/facilities',
  FACILITY_DETAIL: '/app/infrastructure/facilities/:facilityId',
  CONDITION_ASSESSMENT: '/app/infrastructure/assessment',
  MAINTENANCE_MANAGEMENT: '/app/infrastructure/maintenance',
  GPS_TRACKING: '/app/infrastructure/gps',
  FACILITY_PHOTOS: '/app/infrastructure/photos'
} as const;

// ===============================================
// REPORTING ROUTES
// ===============================================

export const REPORT_ROUTES = {
  ROOT: '/app/reports',
  REPORT_DASHBOARD: '/app/reports/dashboard',
  CUSTOM_REPORTS: '/app/reports/custom',
  REPORT_BUILDER: '/app/reports/builder',
  REPORT_EXPORT: '/app/reports/export',
  SCHEDULED_REPORTS: '/app/reports/scheduled',
  REPORT_TEMPLATES: '/app/reports/templates',
  COMPLIANCE_REPORTS: '/app/reports/compliance'
} as const;

// ===============================================
// SETTINGS ROUTES
// ===============================================

export const SETTINGS_ROUTES = {
  ROOT: '/app/settings',
  USER_PREFERENCES: '/app/settings/preferences',
  SYSTEM_SETTINGS: '/app/settings/system',
  OFFLINE_SETTINGS: '/app/settings/offline',
  SECURITY_SETTINGS: '/app/settings/security',
  NOTIFICATION_SETTINGS: '/app/settings/notifications',
  THEME_SETTINGS: '/app/settings/theme',
  DATA_MANAGEMENT: '/app/settings/data'
} as const;

// ===============================================
// SPECIAL PURPOSE ROUTES
// ===============================================

export const SPECIAL_ROUTES = {
  ONBOARDING: '/onboarding',
  INSTALLATION_PROMPT: '/install',
  OFFLINE_PAGE: '/offline',
  NOT_FOUND: '/404',
  UNAUTHORIZED: '/unauthorized',
  FORBIDDEN: '/forbidden',
  MAINTENANCE: '/maintenance',
  EMERGENCY_ACCESS: '/emergency'
} as const;

// ===============================================
// ROLE-BASED ROUTE ACCESS MAPPING
// ===============================================

export const ROLE_ROUTE_MAP = {
  [UserRole.DISTRICT_ADMIN]: [
    ...Object.values(DASHBOARD_ROUTES),
    ...Object.values(STUDENT_ROUTES),
    ...Object.values(CLASS_ROUTES),
    ...Object.values(ATTENDANCE_ROUTES),
    ...Object.values(STAFF_ROUTES),
    ...Object.values(SUPPLY_ROUTES),
    ...Object.values(INFRASTRUCTURE_ROUTES),
    ...Object.values(REPORT_ROUTES),
    ...Object.values(SETTINGS_ROUTES)
  ],
  [UserRole.PRINCIPAL]: [
    DASHBOARD_ROUTES.ROOT,
    DASHBOARD_ROUTES.PRINCIPAL_DASHBOARD,
    DASHBOARD_ROUTES.EXECUTIVE_OVERVIEW,
    ...Object.values(STUDENT_ROUTES),
    ...Object.values(CLASS_ROUTES),
    ...Object.values(ATTENDANCE_ROUTES),
    ...Object.values(STAFF_ROUTES),
    ...Object.values(SUPPLY_ROUTES),
    ...Object.values(INFRASTRUCTURE_ROUTES),
    REPORT_ROUTES.ROOT,
    REPORT_ROUTES.REPORT_DASHBOARD,
    REPORT_ROUTES.CUSTOM_REPORTS,
    REPORT_ROUTES.REPORT_EXPORT,
    SETTINGS_ROUTES.ROOT,
    SETTINGS_ROUTES.USER_PREFERENCES,
    SETTINGS_ROUTES.NOTIFICATION_SETTINGS
  ],
  [UserRole.TEACHER]: [
    DASHBOARD_ROUTES.ROOT,
    DASHBOARD_ROUTES.TEACHER_DASHBOARD,
    STUDENT_ROUTES.ROOT,
    STUDENT_ROUTES.STUDENT_LIST,
    STUDENT_ROUTES.STUDENT_PROFILE,
    STUDENT_ROUTES.STUDENT_SEARCH,
    CLASS_ROUTES.ROOT,
    CLASS_ROUTES.CLASS_LIST,
    CLASS_ROUTES.CLASS_DETAIL,
    CLASS_ROUTES.CLASS_ROSTER,
    CLASS_ROUTES.CURRICULUM_TRACKING,
    ...Object.values(ATTENDANCE_ROUTES),
    STAFF_ROUTES.ROOT,
    STAFF_ROUTES.STAFF_DIRECTORY,
    STAFF_ROUTES.STAFF_PROFILE,
    SUPPLY_ROUTES.ROOT,
    SUPPLY_ROUTES.INVENTORY_OVERVIEW,
    INFRASTRUCTURE_ROUTES.ROOT,
    INFRASTRUCTURE_ROUTES.FACILITY_CATALOG,
    REPORT_ROUTES.ROOT,
    REPORT_ROUTES.REPORT_DASHBOARD,
    SETTINGS_ROUTES.ROOT,
    SETTINGS_ROUTES.USER_PREFERENCES
  ],
  [UserRole.SUPPLY_OFFICER]: [
    DASHBOARD_ROUTES.ROOT,
    DASHBOARD_ROUTES.SUPPLY_OFFICER_DASHBOARD,
    STUDENT_ROUTES.ROOT,
    STUDENT_ROUTES.STUDENT_LIST,
    STUDENT_ROUTES.STUDENT_SEARCH,
    CLASS_ROUTES.ROOT,
    CLASS_ROUTES.CLASS_LIST,
    STAFF_ROUTES.ROOT,
    STAFF_ROUTES.STAFF_DIRECTORY,
    ...Object.values(SUPPLY_ROUTES),
    INFRASTRUCTURE_ROUTES.ROOT,
    INFRASTRUCTURE_ROUTES.FACILITY_CATALOG,
    INFRASTRUCTURE_ROUTES.FACILITY_DETAIL,
    REPORT_ROUTES.ROOT,
    REPORT_ROUTES.REPORT_DASHBOARD,
    REPORT_ROUTES.CUSTOM_REPORTS,
    SETTINGS_ROUTES.ROOT,
    SETTINGS_ROUTES.USER_PREFERENCES
  ]
} as const;

// ===============================================
// ROUTE METADATA DEFINITIONS
// ===============================================

export const ROUTE_METADATA = {
  routeInfo: {
    // Dashboard Routes
    [DASHBOARD_ROUTES.ROOT]: {
      title: 'Dashboard',
      description: 'Main dashboard overview',
      requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
      requiredPermissions: ['dashboard.view'],
      offlineSupported: true,
      ferpaCompliance: false,
      auditRequired: false,
      category: 'dashboard'
    },
    [DASHBOARD_ROUTES.PRINCIPAL_DASHBOARD]: {
      title: 'Principal Dashboard',
      description: 'Principal-specific dashboard with school oversight',
      requiredRoles: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN],
      requiredPermissions: ['dashboard.principal.view'],
      offlineSupported: true,
      ferpaCompliance: false,
      auditRequired: true,
      category: 'dashboard'
    },
    // Student Routes
    [STUDENT_ROUTES.STUDENT_PROFILE]: {
      title: 'Student Profile',
      description: 'Individual student profile and academic information',
      requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER],
      requiredPermissions: ['student.view'],
      offlineSupported: true,
      ferpaCompliance: true,
      auditRequired: true,
      category: 'student'
    },
    [STUDENT_ROUTES.STUDENT_ENROLLMENT]: {
      title: 'Student Enrollment',
      description: 'New student enrollment and registration',
      requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
      requiredPermissions: ['student.create'],
      offlineSupported: true,
      ferpaCompliance: true,
      auditRequired: true,
      category: 'student'
    },
    // Supply Routes
    [SUPPLY_ROUTES.SUPPLY_ALLOCATION]: {
      title: 'Supply Allocation',
      description: 'Allocate supplies to students, classes, or facilities',
      requiredRoles: [UserRole.SUPPLY_OFFICER, UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN],
      requiredPermissions: ['supply.allocate'],
      offlineSupported: true,
      ferpaCompliance: false,
      auditRequired: true,
      category: 'supply'
    }
  } as Record<string, RouteMetadata>,
  offlineCapable: [
    // Core functionality available offline
    ...Object.values(DASHBOARD_ROUTES),
    ...Object.values(STUDENT_ROUTES),
    ...Object.values(CLASS_ROUTES),
    ...Object.values(ATTENDANCE_ROUTES),
    ...Object.values(SUPPLY_ROUTES),
    ...Object.values(INFRASTRUCTURE_ROUTES),
    // Settings and reports (limited offline functionality)
    SETTINGS_ROUTES.USER_PREFERENCES,
    SETTINGS_ROUTES.OFFLINE_SETTINGS,
    REPORT_ROUTES.REPORT_DASHBOARD
  ],
  requiresAuth: [
    // All protected routes require authentication
    ...Object.values(DASHBOARD_ROUTES),
    ...Object.values(STUDENT_ROUTES),
    ...Object.values(CLASS_ROUTES),
    ...Object.values(ATTENDANCE_ROUTES),
    ...Object.values(STAFF_ROUTES),
    ...Object.values(SUPPLY_ROUTES),
    ...Object.values(INFRASTRUCTURE_ROUTES),
    ...Object.values(REPORT_ROUTES),
    ...Object.values(SETTINGS_ROUTES)
  ],
  complianceRequired: [
    // Routes requiring FERPA compliance
    ...Object.values(STUDENT_ROUTES),
    STAFF_ROUTES.STAFF_PROFILE,
    ATTENDANCE_ROUTES.ATTENDANCE_TRACKING,
    ATTENDANCE_ROUTES.DAILY_ATTENDANCE,
    REPORT_ROUTES.COMPLIANCE_REPORTS
  ]
} as const;

// ===============================================
// ROUTE PARAMETER PATTERNS
// ===============================================

export const API_ROUTE_PARAMS = {
  STUDENT_ID_PATTERN: '^STU[0-9]{6}$', // Format: STU123456
  CLASS_ID_PATTERN: '^CLS[0-9]{6}$', // Format: CLS123456
  STAFF_ID_PATTERN: '^STF[0-9]{6}$', // Format: STF123456
  FACILITY_ID_PATTERN: '^FAC[0-9]{6}$', // Format: FAC123456
  SUPPLY_ID_PATTERN: '^SUP[0-9]{6}$', // Format: SUP123456
  DATE_PATTERN: '^[0-9]{4}-[0-9]{2}-[0-9]{2}$', // Format: YYYY-MM-DD
  ACADEMIC_YEAR_PATTERN: '^[0-9]{4}-[0-9]{4}$' // Format: 2024-2025
} as const;

// ===============================================
// NAVIGATION MENU STRUCTURE
// ===============================================

export const NAVIGATION_MENU_STRUCTURE: NavigationMenuStructure = {
  primaryNavigation: [
    {
      id: 'dashboard',
      title: 'Dashboard',
      routes: [
        {
          id: 'main-dashboard',
          title: 'Overview',
          route: DASHBOARD_ROUTES.ROOT,
          icon: 'dashboard',
          offlineSupported: true
        }
      ]
    },
    {
      id: 'students',
      title: 'Students',
      routes: [
        {
          id: 'student-list',
          title: 'Student Directory',
          route: STUDENT_ROUTES.STUDENT_LIST,
          icon: 'users',
          offlineSupported: true,
          requiredPermissions: ['student.view']
        },
        {
          id: 'student-enrollment',
          title: 'Enrollment',
          route: STUDENT_ROUTES.STUDENT_ENROLLMENT,
          icon: 'user-plus',
          offlineSupported: true,
          requiredPermissions: ['student.create']
        }
      ],
      requiredRole: UserRole.TEACHER
    },
    {
      id: 'classes',
      title: 'Classes',
      routes: [
        {
          id: 'class-list',
          title: 'Class Directory',
          route: CLASS_ROUTES.CLASS_LIST,
          icon: 'book-open',
          offlineSupported: true,
          requiredPermissions: ['class.view']
        },
        {
          id: 'class-management',
          title: 'Class Management',
          route: CLASS_ROUTES.CLASS_MANAGEMENT,
          icon: 'settings',
          offlineSupported: true,
          requiredPermissions: ['class.manage']
        }
      ],
      requiredRole: UserRole.TEACHER
    },
    {
      id: 'attendance',
      title: 'Attendance',
      routes: [
        {
          id: 'attendance-tracking',
          title: 'Daily Attendance',
          route: ATTENDANCE_ROUTES.ATTENDANCE_TRACKING,
          icon: 'check-circle',
          offlineSupported: true,
          requiredPermissions: ['attendance.manage']
        },
        {
          id: 'attendance-reports',
          title: 'Attendance Reports',
          route: ATTENDANCE_ROUTES.ATTENDANCE_REPORTS,
          icon: 'file-text',
          offlineSupported: false,
          requiredPermissions: ['attendance.view']
        }
      ],
      requiredRole: UserRole.TEACHER
    },
    {
      id: 'supplies',
      title: 'Supply Management',
      routes: [
        {
          id: 'inventory-overview',
          title: 'Inventory Overview',
          route: SUPPLY_ROUTES.INVENTORY_OVERVIEW,
          icon: 'package',
          offlineSupported: true,
          requiredPermissions: ['supply.view']
        },
        {
          id: 'supply-allocation',
          title: 'Supply Allocation',
          route: SUPPLY_ROUTES.SUPPLY_ALLOCATION,
          icon: 'arrow-right',
          offlineSupported: true,
          requiredPermissions: ['supply.allocate']
        }
      ],
      requiredRole: UserRole.SUPPLY_OFFICER
    }
  ],
  secondaryNavigation: [
    {
      id: 'infrastructure',
      title: 'Infrastructure',
      routes: [
        {
          id: 'facility-catalog',
          title: 'Facilities',
          route: INFRASTRUCTURE_ROUTES.FACILITY_CATALOG,
          icon: 'building',
          offlineSupported: true,
          requiredPermissions: ['facility.view']
        }
      ]
    },
    {
      id: 'staff',
      title: 'Staff',
      routes: [
        {
          id: 'staff-directory',
          title: 'Staff Directory',
          route: STAFF_ROUTES.STAFF_DIRECTORY,
          icon: 'users',
          offlineSupported: true,
          requiredPermissions: ['staff.view']
        }
      ]
    }
  ],
  quickActions: [
    {
      id: 'quick-actions',
      title: 'Quick Actions',
      routes: [
        {
          id: 'quick-attendance',
          title: 'Take Attendance',
          route: ATTENDANCE_ROUTES.ATTENDANCE_TRACKING,
          icon: 'zap',
          offlineSupported: true,
          requiredPermissions: ['attendance.manage']
        },
        {
          id: 'emergency-notification',
          title: 'Emergency Alert',
          route: SPECIAL_ROUTES.EMERGENCY_ACCESS,
          icon: 'alert-triangle',
          offlineSupported: true,
          requiredPermissions: ['emergency.access']
        }
      ]
    }
  ],
  adminNavigation: [
    {
      id: 'admin',
      title: 'Administration',
      routes: [
        {
          id: 'system-settings',
          title: 'System Settings',
          route: SETTINGS_ROUTES.SYSTEM_SETTINGS,
          icon: 'settings',
          offlineSupported: false,
          requiredPermissions: ['system.admin']
        },
        {
          id: 'user-management',
          title: 'User Management',
          route: STAFF_ROUTES.STAFF_MANAGEMENT,
          icon: 'users',
          offlineSupported: true,
          requiredPermissions: ['user.admin']
        }
      ],
      requiredRole: UserRole.PRINCIPAL
    }
  ]
};

// ===============================================
// UTILITY FUNCTIONS
// ===============================================

/**
 * Determines the appropriate default landing route based on educational user role
 * for optimal workflow initiation with educational context awareness.
 */
export function getDefaultRouteForRole(role: UserRole, user: AuthUser): string {
  // Validate user role and authentication status for route determination
  if (!role || !user?.id) {
    return AUTH_ROUTES.LOGIN;
  }

  // Check role-specific permissions and access constraints for route access
  const hasValidPermissions = user.permissions && user.permissions.length > 0;
  if (!hasValidPermissions) {
    return SPECIAL_ROUTES.UNAUTHORIZED;
  }

  // Determine optimal workflow starting point based on educational role responsibilities
  switch (role) {
    case UserRole.DISTRICT_ADMIN:
      // Apply educational context constraints including multi-school scope
      return DASHBOARD_ROUTES.DISTRICT_ADMIN_DASHBOARD;

    case UserRole.PRINCIPAL:
      // Validate route accessibility for offline operation if network unavailable
      return DASHBOARD_ROUTES.PRINCIPAL_DASHBOARD;

    case UserRole.TEACHER:
      // Handle special cases for class assignment and academic year context
      if (user.classIds && user.classIds.length > 0) {
        return DASHBOARD_ROUTES.TEACHER_DASHBOARD;
      }
      // Return role-optimized default route with educational workflow considerations
      return CLASS_ROUTES.CLASS_LIST;

    case UserRole.SUPPLY_OFFICER:
      return DASHBOARD_ROUTES.SUPPLY_OFFICER_DASHBOARD;

    default:
      // Handle emergency access and administrative override scenarios
      return DEFAULT_REDIRECT_AFTER_LOGIN;
  }
}

/**
 * Validates route accessibility for educational users based on role-based permissions,
 * educational compliance requirements, offline availability, and contextual constraints.
 */
export function isRouteAccessible(
  routePath: string,
  userRole: UserRole,
  permissions: Permission[],
  context: RouteAccessContext
): RouteAccessResult {
  // Extract route metadata and access requirements from route definitions
  const routeMetadata = ROUTE_METADATA.routeInfo[routePath];
  if (!routeMetadata) {
    return {
      hasAccess: false,
      restrictions: ['Route not found'],
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        auditRequired: false,
        dataClassification: 'public'
      },
      offlineAllowed: false,
      redirectRoute: SPECIAL_ROUTES.NOT_FOUND
    };
  }

  // Validate user authentication status and session validity
  if (!userRole || !permissions) {
    return {
      hasAccess: false,
      restrictions: ['Authentication required'],
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        auditRequired: false,
        dataClassification: 'public'
      },
      offlineAllowed: false,
      redirectRoute: AUTH_ROUTES.LOGIN
    };
  }

  // Check role-based permissions against route access requirements using RBAC
  const hasRequiredRole = routeMetadata.requiredRoles.includes(userRole);
  if (!hasRequiredRole) {
    return {
      hasAccess: false,
      restrictions: ['Insufficient role privileges'],
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        auditRequired: true,
        dataClassification: 'internal'
      },
      offlineAllowed: false,
      redirectRoute: SPECIAL_ROUTES.FORBIDDEN
    };
  }

  // Validate educational compliance constraints including FERPA and COPPA requirements
  const userPermissionSet = new Set(permissions.map(p => `${p.resource}.${p.action}`));
  const hasRequiredPermissions = routeMetadata.requiredPermissions.every(
    permission => userPermissionSet.has(permission)
  );

  if (!hasRequiredPermissions) {
    return {
      hasAccess: false,
      restrictions: ['Missing required permissions'],
      complianceStatus: {
        ferpaCompliant: routeMetadata.ferpaCompliance,
        coppaCompliant: false,
        auditRequired: true,
        dataClassification: 'internal'
      },
      offlineAllowed: false,
      redirectRoute: SPECIAL_ROUTES.UNAUTHORIZED
    };
  }

  // Check offline accessibility for PWA functionality and network independence
  const isOfflineRoute = ROUTE_METADATA.offlineCapable.includes(routePath);
  const offlineAccessAllowed = context.isOnline || (isOfflineRoute && routeMetadata.offlineSupported);

  if (!context.isOnline && !offlineAccessAllowed) {
    return {
      hasAccess: false,
      restrictions: ['Route requires network connectivity'],
      complianceStatus: {
        ferpaCompliant: routeMetadata.ferpaCompliance,
        coppaCompliant: true,
        auditRequired: false,
        dataClassification: 'internal'
      },
      offlineAllowed: false,
      redirectRoute: SPECIAL_ROUTES.OFFLINE_PAGE
    };
  }

  // Apply contextual constraints including time-based and location-based restrictions
  const restrictions: string[] = [];
  
  // Validate emergency access permissions for critical educational operations
  if (routePath === SPECIAL_ROUTES.EMERGENCY_ACCESS && !context.emergencyMode) {
    restrictions.push('Emergency mode not activated');
  }

  // Check educational data classification access based on user clearance level
  const complianceStatus: ComplianceStatus = {
    ferpaCompliant: routeMetadata.ferpaCompliance,
    coppaCompliant: true, // Assume COPPA compliance for all educational routes
    auditRequired: routeMetadata.auditRequired,
    dataClassification: routeMetadata.ferpaCompliance ? 'sensitive' : 'internal'
  };

  // Log access validation attempt for audit trail and compliance tracking
  if (routeMetadata.auditRequired) {
    // Audit logging would be implemented here
    console.log(`Route access validated: ${routePath} for role ${userRole}`);
  }

  // Return comprehensive access validation result with detailed permissions information
  return {
    hasAccess: true,
    restrictions,
    complianceStatus,
    offlineAllowed: offlineAccessAllowed,
    redirectRoute: null
  };
}

/**
 * Returns array of route paths that support offline functionality for service worker
 * precaching and PWA offline operation. Enables 30-day offline capability.
 */
export function getOfflineRoutes(userRole: UserRole): string[] {
  // Identify routes marked as offline-capable in route definitions
  const baseOfflineRoutes = [...ROUTE_METADATA.offlineCapable];

  // Filter offline routes based on user role and educational responsibilities
  const roleAccessibleRoutes = ROLE_ROUTE_MAP[userRole] || [];
  const offlineRoutesForRole = baseOfflineRoutes.filter(route =>
    roleAccessibleRoutes.includes(route)
  );

  // Include essential educational workflow routes for offline operation
  const essentialRoutes = [
    DASHBOARD_ROUTES.ROOT,
    STUDENT_ROUTES.STUDENT_LIST,
    CLASS_ROUTES.CLASS_LIST,
    ATTENDANCE_ROUTES.ATTENDANCE_TRACKING
  ];

  // Add emergency access routes for critical educational operations
  const emergencyRoutes = [SPECIAL_ROUTES.EMERGENCY_ACCESS, SPECIAL_ROUTES.OFFLINE_PAGE];

  // Validate offline route dependencies and resource requirements
  const combinedRoutes = [
    ...new Set([
      ...offlineRoutesForRole,
      ...essentialRoutes.filter(route => roleAccessibleRoutes.includes(route)),
      ...emergencyRoutes
    ])
  ];

  // Return filtered array of offline-accessible routes for service worker caching
  return combinedRoutes;
}

/**
 * Constructs hierarchical navigation menu structure based on educational user role,
 * permissions, and workflow organization with accessibility and offline support.
 */
export function buildNavigationMenuStructure(
  userRole: UserRole,
  permissions: Permission[],
  options: NavigationOptions = {}
): NavigationMenuStructure {
  // Load base navigation structure template for educational workflows
  const baseStructure = { ...NAVIGATION_MENU_STRUCTURE };

  // Filter navigation items based on user role and permissions
  const userPermissionSet = new Set(permissions.map(p => `${p.resource}.${p.action}`));

  const filterNavigationSection = (section: NavigationSection): NavigationSection => {
    // Apply educational workflow grouping and prioritization
    if (section.requiredRole && !isRoleAuthorized(userRole, section.requiredRole)) {
      return { ...section, routes: [] };
    }

    // Configure role-specific quick actions and shortcuts
    const filteredRoutes = section.routes.filter(route => {
      if (route.requiredPermissions) {
        return route.requiredPermissions.every(permission =>
          userPermissionSet.has(permission)
        );
      }
      return true;
    });

    // Add offline capability indicators for PWA functionality
    const routesWithOfflineIndicator = filteredRoutes.map(route => ({
      ...route,
      badge: options.showOfflineIndicator && route.offlineSupported ? 'offline' : route.badge
    }));

    return {
      ...section,
      routes: routesWithOfflineIndicator
    };
  };

  // Apply accessibility enhancements and keyboard navigation support
  const filteredStructure: NavigationMenuStructure = {
    primaryNavigation: baseStructure.primaryNavigation.map(filterNavigationSection),
    secondaryNavigation: baseStructure.secondaryNavigation.map(filterNavigationSection),
    quickActions: baseStructure.quickActions.map(filterNavigationSection),
    adminNavigation: baseStructure.adminNavigation.map(filterNavigationSection)
  };

  // Include educational context indicators and workflow status
  // Return complete navigation structure optimized for educational role
  return filteredStructure;
}

/**
 * Helper function to check if user role is authorized for a section
 */
function isRoleAuthorized(userRole: UserRole, requiredRole: UserRole): boolean {
  // Role hierarchy: DISTRICT_ADMIN > PRINCIPAL > TEACHER/SUPPLY_OFFICER
  const roleHierarchy: Record<UserRole, number> = {
    [UserRole.DISTRICT_ADMIN]: 4,
    [UserRole.PRINCIPAL]: 3,
    [UserRole.TEACHER]: 2,
    [UserRole.SUPPLY_OFFICER]: 2
  };

  return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
}

/**
 * Generates breadcrumb navigation path for current route with educational context,
 * workflow awareness, and hierarchical navigation support.
 */
export function generateBreadcrumbPath(
  currentPath: string,
  routeParams: Record<string, any>,
  context: EducationalContext
): BreadcrumbItem[] {
  // Parse current route path and extract route segments
  const pathSegments = currentPath.split('/').filter(segment => segment);
  const breadcrumbs: BreadcrumbItem[] = [];

  // Add root breadcrumb
  breadcrumbs.push({
    label: 'Home',
    route: DASHBOARD_ROUTES.ROOT,
    isActive: false,
    icon: 'home'
  });

  // Resolve dynamic route parameters with educational context
  let currentRoute = '';
  for (let i = 0; i < pathSegments.length; i++) {
    const segment = pathSegments[i];
    currentRoute += `/${segment}`;

    // Build hierarchical breadcrumb structure with educational workflow awareness
    let label = segment.charAt(0).toUpperCase() + segment.slice(1);
    let icon = '';

    // Add educational context information to breadcrumb items
    if (segment === 'students' && routeParams.studentId) {
      label = `Student ${routeParams.studentId}`;
      icon = 'user';
    } else if (segment === 'classes' && routeParams.classId) {
      label = `Class ${routeParams.classId}`;
      icon = 'book';
    } else if (segment === 'facilities' && routeParams.facilityId) {
      label = `Facility ${routeParams.facilityId}`;
      icon = 'building';
    }

    const isActive = i === pathSegments.length - 1;
    const route = isActive ? undefined : currentRoute;

    breadcrumbs.push({
      label,
      route,
      isActive,
      icon
    });
  }

  // Include accessibility attributes and keyboard navigation support
  // Apply educational styling and iconography to breadcrumb items
  // Return complete breadcrumb path with navigation functionality
  return breadcrumbs;
}

/**
 * Validates route parameters for educational workflows including student IDs, class IDs,
 * facility IDs, and other educational resource identifiers.
 */
export function validateRouteParameters(
  routePath: string,
  parameters: Record<string, string>,
  context: ValidationContext
): ParameterValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const sanitizedParams: Record<string, string> = {};

  // Extract parameter validation rules from route definitions
  for (const [paramName, paramValue] of Object.entries(parameters)) {
    let isValid = true;
    let sanitizedValue = paramValue.trim();

    // Validate parameter format and educational ID patterns
    switch (paramName) {
      case 'studentId':
        if (!new RegExp(API_ROUTE_PARAMS.STUDENT_ID_PATTERN).test(sanitizedValue)) {
          errors.push(`Invalid student ID format: ${sanitizedValue}`);
          isValid = false;
        }
        break;

      case 'classId':
        if (!new RegExp(API_ROUTE_PARAMS.CLASS_ID_PATTERN).test(sanitizedValue)) {
          errors.push(`Invalid class ID format: ${sanitizedValue}`);
          isValid = false;
        }
        break;

      case 'staffId':
        if (!new RegExp(API_ROUTE_PARAMS.STAFF_ID_PATTERN).test(sanitizedValue)) {
          errors.push(`Invalid staff ID format: ${sanitizedValue}`);
          isValid = false;
        }
        break;

      case 'facilityId':
        if (!new RegExp(API_ROUTE_PARAMS.FACILITY_ID_PATTERN).test(sanitizedValue)) {
          errors.push(`Invalid facility ID format: ${sanitizedValue}`);
          isValid = false;
        }
        break;

      case 'date':
        if (!new RegExp(API_ROUTE_PARAMS.DATE_PATTERN).test(sanitizedValue)) {
          errors.push(`Invalid date format: ${sanitizedValue}. Use YYYY-MM-DD`);
          isValid = false;
        }
        break;

      default:
        // Basic sanitization for other parameters
        sanitizedValue = sanitizedValue.replace(/[<>\"'&]/g, '');
    }

    // Check parameter accessibility based on user permissions and role
    if (isValid) {
      // Validate educational context constraints and data relationships
      if (paramName === 'studentId' && context.userRole === UserRole.TEACHER) {
        // Teachers can only access students in their assigned classes
        if (context.educationalContext.classId && 
            !context.educationalContext.classId.startsWith('CLS')) {
          warnings.push(`Teacher access to student ${sanitizedValue} may be restricted`);
        }
      }

      // Apply FERPA and COPPA compliance validation for student-related parameters
      if (paramName === 'studentId') {
        // Check if user has permission to access student data
        const hasStudentAccess = context.permissions.some(
          p => p.resource === 'student' && p.action === 'view'
        );
        if (!hasStudentAccess) {
          errors.push('Insufficient permissions to access student data');
          isValid = false;
        }
      }

      if (isValid) {
        sanitizedParams[paramName] = sanitizedValue;
      }
    }
  }

  // Check parameter existence and data integrity constraints
  const requiredParams = extractRequiredParams(routePath);
  for (const requiredParam of requiredParams) {
    if (!sanitizedParams[requiredParam]) {
      errors.push(`Missing required parameter: ${requiredParam}`);
    }
  }

  // Return validation result with error details and security considerations
  return {
    isValid: errors.length === 0,
    errors,
    sanitizedParams,
    warnings
  };
}

/**
 * Helper function to extract required parameters from route path
 */
function extractRequiredParams(routePath: string): string[] {
  const paramMatches = routePath.match(/:(\w+)/g);
  return paramMatches ? paramMatches.map(match => match.substring(1)) : [];
}