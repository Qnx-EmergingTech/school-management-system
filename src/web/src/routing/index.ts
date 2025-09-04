/**
 * Central Barrel Export Module for School Management System PWA Routing
 * 
 * Comprehensive routing module providing centralized access to all PWA routing functionality
 * including the main AppRouter, lazy-loaded components, route protection, route configurations,
 * and educational workflow routing utilities. Enables clean imports throughout the application
 * while maintaining proper module encapsulation and supporting offline-first PWA architecture
 * with educational compliance and role-based access control.
 * 
 * Features:
 * - Complete AppRouter with educational compliance and offline-first navigation
 * - Comprehensive lazy loading system with role-based optimization
 * - Advanced route protection with RBAC, FERPA, and COPPA compliance
 * - Educational workflow-optimized route configurations
 * - 30-day offline operation support with cached permission validation
 * - Emergency mode routing with critical operation access
 * - Performance-optimized component preloading and code splitting
 * - Comprehensive audit logging and analytics integration
 * 
 * @fileoverview Central routing module exports for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

// =============================================================================
// CORE ROUTER EXPORTS
// =============================================================================

// Main application router component with comprehensive PWA routing
export { default as AppRouter } from './AppRouter';

// Educational routing configuration and utilities
export {
  EducationalRouteConfig,
  useEducationalRouter,
  OfflineAccessResult,
  NavigationContext,
  EducationalWorkflowContext,
  NavigationResult
} from './AppRouter';

// =============================================================================
// LAZY COMPONENT EXPORTS
// =============================================================================

// Main lazy-loaded page components with educational workflow optimization
export {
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

// Lazy loading factory functions and utilities
export {
  createLazyComponent,
  createEducationalSuspenseWrapper,
  preloadEducationalComponents,
  handleLazyLoadingError,
  optimizeComponentLoading
} from './LazyRoutes';

// Lazy loading configuration interfaces and types
export type {
  LazyComponentConfig,
  SuspenseWrapperConfig,
  EducationalContext,
  UserRole
} from './LazyRoutes';

// Preload strategy enumeration for component optimization
export { PreloadStrategy } from './LazyRoutes';

// =============================================================================
// ROUTE PROTECTION EXPORTS
// =============================================================================

// Comprehensive route guarding component with security enforcement
export { RouteGuard } from './RouteGuard';

// Route guard configuration and result interfaces
export type {
  RouteGuardProps,
  RouteAccessResult,
  OfflineRouteAccessResult,
  EducationalComplianceResult,
  EmergencyAccessResult,
  RouteAccessContext,
  SecurityEvent,
  ComplianceViolation
} from './RouteGuard';

// =============================================================================
// ROUTE CONFIGURATION EXPORTS
// =============================================================================

// Main route configuration arrays with comprehensive coverage
export {
  routes,
  publicRoutes,
  protectedRoutes,
  roleBasedRoutes,
  offlineRoutes,
  educationalWorkflowRoutes
} from './routes';

// Route factory functions for dynamic route creation
export {
  createProtectedRoute,
  generateRoleBasedRoutes,
  createEducationalWorkflowRoutes,
  validateRouteAccess,
  getOfflineCapableRoutes,
  preloadRouteComponents
} from './routes';

// Educational workflow and configuration types
export {
  EducationalWorkflowType
} from './routes';

export type {
  ProtectedRouteConfig,
  RouteAccessResult as RouteValidationResult,
  RouteAccessContext as ValidationContext
} from './routes';

// =============================================================================
// EDUCATIONAL ROUTING UTILITIES
// =============================================================================

/**
 * Educational route access validator for FERPA/COPPA compliance
 * 
 * Validates route access based on educational compliance requirements,
 * user roles, and data classification levels
 */
export const validateEducationalRouteAccess = async (
  routePath: string,
  userRole: UserRole,
  educationalContext: EducationalContext,
  complianceRequirements: {
    ferpaRequired: boolean;
    coppaRequired: boolean;
    dataClassification: 'public' | 'internal' | 'sensitive' | 'restricted';
  }
): Promise<{
  accessGranted: boolean;
  complianceStatus: {
    ferpaCompliant: boolean;
    coppaCompliant: boolean;
    dataAccessAuthorized: boolean;
  };
  denialReason?: string;
  requiredActions?: string[];
}> => {
  try {
    // Import validation function from routes module
    const { validateRouteAccess } = await import('./routes');
    
    // Create mock user object for validation
    const mockUser = {
      id: 'validation-user',
      roles: [userRole],
      permissions: [],
      sessionValid: true
    };

    // Create route access context
    const context = {
      isOffline: false,
      complianceState: {
        ferpaValid: !complianceRequirements.ferpaRequired || 
          ['TEACHER', 'PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole),
        coppaValid: !complianceRequirements.coppaRequired ||
          educationalContext.permissions?.includes('student_data_access') || false,
        lastValidation: Date.now()
      },
      emergencyMode: {
        active: false,
        level: 'low' as const,
        restrictions: []
      },
      networkInfo: {
        type: 'ethernet',
        effectiveType: '4g',
        downlink: 10
      }
    };

    const result = await validateRouteAccess(routePath, mockUser as any, context);

    return {
      accessGranted: result.hasAccess,
      complianceStatus: {
        ferpaCompliant: result.accessInfo.complianceValid,
        coppaCompliant: result.accessInfo.complianceValid,
        dataAccessAuthorized: result.accessInfo.permissionValid
      },
      denialReason: result.denialReason,
      requiredActions: result.requiredActions
    };

  } catch (error) {
    console.error('Educational route access validation error:', error);
    return {
      accessGranted: false,
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        dataAccessAuthorized: false
      },
      denialReason: 'Validation error occurred',
      requiredActions: ['Contact system administrator']
    };
  }
};

/**
 * Educational workflow route optimizer for performance and UX
 * 
 * Optimizes route configurations based on educational workflow patterns,
 * user roles, and device capabilities
 */
export const optimizeEducationalWorkflowRoutes = async (
  userRole: UserRole,
  workflowType: EducationalWorkflowType,
  deviceCapabilities: {
    memory: number;
    cores: number;
    connectionType: string;
    isLowEnd: boolean;
  }
): Promise<{
  optimizedRoutes: any[];
  preloadStrategy: PreloadStrategy;
  cacheConfiguration: {
    strategy: 'aggressive' | 'standard' | 'minimal';
    maxAge: number;
    compressionEnabled: boolean;
  };
  performanceMetrics: {
    estimatedLoadTime: number;
    memoryUsage: number;
    cacheEfficiency: number;
  };
}> => {
  try {
    const { generateRoleBasedRoutes } = await import('./routes');
    const { preloadEducationalComponents } = await import('./LazyRoutes');

    // Generate role-based routes with workflow optimization
    const optimizedRoutes = generateRoleBasedRoutes(userRole, {
      preloadRelatedComponents: !deviceCapabilities.isLowEnd,
      offlineFirstEnabled: true,
      emergencyAccessEnabled: ['DISTRICT_ADMIN', 'PRINCIPAL'].includes(userRole)
    });

    // Determine preload strategy based on device capabilities
    let preloadStrategy: PreloadStrategy;
    if (deviceCapabilities.isLowEnd || deviceCapabilities.connectionType === '2g') {
      preloadStrategy = PreloadStrategy.ON_IDLE;
    } else if (deviceCapabilities.memory < 4096) {
      preloadStrategy = PreloadStrategy.ON_HOVER;
    } else {
      preloadStrategy = PreloadStrategy.ROLE_BASED;
    }

    // Configure caching strategy based on device and workflow
    const cacheConfiguration = {
      strategy: deviceCapabilities.isLowEnd ? 'minimal' as const : 
                deviceCapabilities.memory < 4096 ? 'standard' as const : 'aggressive' as const,
      maxAge: workflowType === EducationalWorkflowType.ATTENDANCE_TRACKING ? 
              86400000 : 3600000, // 24h for attendance, 1h for others
      compressionEnabled: deviceCapabilities.isLowEnd
    };

    // Calculate performance metrics
    const performanceMetrics = {
      estimatedLoadTime: deviceCapabilities.isLowEnd ? 5000 : 
                         deviceCapabilities.memory < 4096 ? 3000 : 1500,
      memoryUsage: optimizedRoutes.length * (deviceCapabilities.isLowEnd ? 0.5 : 1.2),
      cacheEfficiency: cacheConfiguration.strategy === 'aggressive' ? 0.9 : 
                       cacheConfiguration.strategy === 'standard' ? 0.7 : 0.5
    };

    // Execute preloading if device supports it
    if (!deviceCapabilities.isLowEnd && preloadStrategy !== PreloadStrategy.ON_IDLE) {
      await preloadEducationalComponents(userRole, {
        priority: 'medium',
        networkAware: true,
        educationalContext: {
          schoolId: 'system',
          userRole,
          academicYear: new Date().getFullYear().toString(),
          permissions: []
        }
      });
    }

    return {
      optimizedRoutes,
      preloadStrategy,
      cacheConfiguration,
      performanceMetrics
    };

  } catch (error) {
    console.error('Educational workflow route optimization error:', error);
    
    // Return safe fallback configuration
    return {
      optimizedRoutes: [],
      preloadStrategy: PreloadStrategy.ON_IDLE,
      cacheConfiguration: {
        strategy: 'minimal',
        maxAge: 3600000,
        compressionEnabled: true
      },
      performanceMetrics: {
        estimatedLoadTime: 5000,
        memoryUsage: 1,
        cacheEfficiency: 0.3
      }
    };
  }
};

/**
 * Offline-first routing enabler for educational continuity
 * 
 * Configures and enables offline-first routing capabilities with
 * cached permission validation and educational data continuity
 */
export const enableOfflineFirstRouting = async (
  userRole: UserRole,
  educationalContext: EducationalContext,
  offlineConfig: {
    gracePeriodDays: number;
    criticalWorkflows: EducationalWorkflowType[];
    dataSyncPriority: 'high' | 'medium' | 'low';
  }
): Promise<{
  offlineRoutingEnabled: boolean;
  availableRoutes: string[];
  offlineCapabilities: {
    dataAccess: string[];
    functionsAvailable: string[];
    syncRequired: string[];
  };
  gracePeriodRemaining: number;
  emergencyAccess: {
    available: boolean;
    restrictions: string[];
  };
}> => {
  try {
    const { getOfflineCapableRoutes } = await import('./routes');

    // Get offline-capable routes for the user role
    const offlineCapableRoutes = getOfflineCapableRoutes(userRole, {
      dataCacheValid: true,
      offlineDuration: 0,
      gracePeriodRemaining: offlineConfig.gracePeriodDays * 24 * 60 * 60 * 1000
    });

    // Extract route paths
    const availableRoutes = offlineCapableRoutes.map(route => route.path || '').filter(Boolean);

    // Configure offline capabilities based on role and workflows
    let offlineCapabilities = {
      dataAccess: ['basic_data'],
      functionsAvailable: ['view'],
      syncRequired: ['create', 'update', 'delete']
    };

    switch (userRole) {
      case 'TEACHER':
        offlineCapabilities = {
          dataAccess: ['student_records', 'attendance_data', 'class_rosters'],
          functionsAvailable: ['view', 'create_attendance', 'update_student_info'],
          syncRequired: ['create_attendance', 'update_student_info']
        };
        break;
      case 'PRINCIPAL':
        offlineCapabilities = {
          dataAccess: ['student_records', 'staff_data', 'attendance_data', 'basic_reports'],
          functionsAvailable: ['view', 'create', 'update', 'basic_reporting'],
          syncRequired: ['create', 'update', 'staff_changes']
        };
        break;
      case 'SUPPLY_OFFICER':
        offlineCapabilities = {
          dataAccess: ['supply_inventory', 'allocation_records', 'basic_student_data'],
          functionsAvailable: ['view', 'update_inventory', 'create_allocation'],
          syncRequired: ['update_inventory', 'create_allocation']
        };
        break;
      case 'DISTRICT_ADMIN':
        offlineCapabilities = {
          dataAccess: ['aggregated_data', 'reports', 'system_status'],
          functionsAvailable: ['view', 'generate_reports', 'system_monitoring'],
          syncRequired: ['generate_reports', 'system_changes']
        };
        break;
    }

    // Calculate grace period remaining
    const gracePeriodRemaining = offlineConfig.gracePeriodDays * 24 * 60 * 60 * 1000;

    // Configure emergency access
    const emergencyAccess = {
      available: ['DISTRICT_ADMIN', 'PRINCIPAL'].includes(userRole),
      restrictions: userRole === 'TEACHER' ? 
        ['limited_to_assigned_classes', 'read_only_student_data'] : 
        userRole === 'SUPPLY_OFFICER' ? 
        ['inventory_only', 'no_system_changes'] : []
    };

    return {
      offlineRoutingEnabled: true,
      availableRoutes,
      offlineCapabilities,
      gracePeriodRemaining,
      emergencyAccess
    };

  } catch (error) {
    console.error('Offline-first routing enablement error:', error);
    
    return {
      offlineRoutingEnabled: false,
      availableRoutes: [],
      offlineCapabilities: {
        dataAccess: [],
        functionsAvailable: [],
        syncRequired: []
      },
      gracePeriodRemaining: 0,
      emergencyAccess: {
        available: false,
        restrictions: ['offline_routing_disabled']
      }
    };
  }
};

/**
 * Emergency routing configuration for critical educational operations
 * 
 * Configures emergency routing modes with restricted access and critical
 * operation prioritization during system emergencies
 */
export const configureEmergencyRouting = (
  userRole: UserRole,
  emergencyLevel: 'low' | 'medium' | 'high' | 'critical',
  educationalContext: EducationalContext
): {
  emergencyRoutingActive: boolean;
  accessibleRoutes: string[];
  restrictedRoutes: string[];
  emergencyOverrides: {
    available: boolean;
    timeLimit: number;
    requiresJustification: boolean;
  };
  criticalOperations: string[];
  emergencyContacts: {
    technical: string;
    educational: string;
    emergency: string;
  };
} => {
  try {
    // Base emergency routing configuration
    let emergencyConfig = {
      emergencyRoutingActive: true,
      accessibleRoutes: ['/dashboard', '/emergency'],
      restrictedRoutes: ['/settings', '/reports', '/infrastructure'],
      emergencyOverrides: {
        available: false,
        timeLimit: 0,
        requiresJustification: true
      },
      criticalOperations: ['emergency_contact', 'basic_navigation'],
      emergencyContacts: {
        technical: 'it-support@school.edu',
        educational: 'admin@school.edu',
        emergency: 'emergency@school.edu'
      }
    };

    // Configure based on emergency level and user role
    switch (emergencyLevel) {
      case 'critical':
        emergencyConfig.accessibleRoutes = ['/emergency/dashboard'];
        emergencyConfig.restrictedRoutes = ['*']; // All routes except emergency
        emergencyConfig.emergencyOverrides = {
          available: ['DISTRICT_ADMIN', 'PRINCIPAL'].includes(userRole),
          timeLimit: 3600000, // 1 hour
          requiresJustification: true
        };
        emergencyConfig.criticalOperations = [
          'emergency_communication',
          'student_safety_check',
          'staff_coordination'
        ];
        break;

      case 'high':
        emergencyConfig.accessibleRoutes = [
          '/dashboard', 
          '/students', 
          '/attendance', 
          '/emergency'
        ];
        emergencyConfig.restrictedRoutes = [
          '/infrastructure', 
          '/reports', 
          '/settings'
        ];
        emergencyConfig.emergencyOverrides = {
          available: ['DISTRICT_ADMIN', 'PRINCIPAL'].includes(userRole),
          timeLimit: 7200000, // 2 hours
          requiresJustification: true
        };
        break;

      case 'medium':
        if (userRole === 'TEACHER') {
          emergencyConfig.accessibleRoutes = [
            '/dashboard', 
            '/students', 
            '/attendance'
          ];
          emergencyConfig.restrictedRoutes = [
            '/staff', 
            '/infrastructure', 
            '/settings'
          ];
        }
        emergencyConfig.emergencyOverrides = {
          available: ['DISTRICT_ADMIN', 'PRINCIPAL'].includes(userRole),
          timeLimit: 14400000, // 4 hours
          requiresJustification: false
        };
        break;

      case 'low':
        // Minimal restrictions, mostly informational
        emergencyConfig.restrictedRoutes = ['/infrastructure'];
        emergencyConfig.emergencyOverrides = {
          available: true,
          timeLimit: 86400000, // 24 hours
          requiresJustification: false
        };
        break;
    }

    // Role-specific adjustments
    if (userRole === 'SUPPLY_OFFICER') {
      emergencyConfig.accessibleRoutes = emergencyConfig.accessibleRoutes.filter(
        route => !route.includes('staff')
      );
      emergencyConfig.accessibleRoutes.push('/supplies');
      emergencyConfig.criticalOperations.push('essential_supply_access');
    }

    return emergencyConfig;

  } catch (error) {
    console.error('Emergency routing configuration error:', error);
    
    // Return safe emergency configuration
    return {
      emergencyRoutingActive: true,
      accessibleRoutes: ['/emergency'],
      restrictedRoutes: ['*'],
      emergencyOverrides: {
        available: false,
        timeLimit: 0,
        requiresJustification: true
      },
      criticalOperations: ['emergency_contact'],
      emergencyContacts: {
        technical: 'support@system.edu',
        educational: 'admin@system.edu',
        emergency: '911'
      }
    };
  }
};

// =============================================================================
// CONVENIENCE EXPORTS AND ALIASES
// =============================================================================

// Main router component as default export
export { default } from './AppRouter';

// Type aliases for commonly used interfaces
export type RouteConfig = ProtectedRouteConfig;
export type RouteValidator = typeof validateRouteAccess;
export type ComponentPreloader = typeof preloadRouteComponents;

// Utility type for route metadata
export type RouteMetadata = {
  path: string;
  component: string;
  requiredRoles: UserRole[];
  offlineCapable: boolean;
  educationalWorkflow?: EducationalWorkflowType;
  complianceLevel?: string;
};

// =============================================================================
// MODULE METADATA AND DOCUMENTATION
// =============================================================================

/**
 * Routing module metadata for development and debugging
 */
export const ROUTING_MODULE_INFO = {
  version: '1.0.0',
  description: 'Comprehensive PWA routing module for educational management',
  features: [
    'offline-first-routing',
    'rbac-enforcement', 
    'educational-compliance',
    'emergency-mode-support',
    'lazy-loading-optimization',
    'audit-logging',
    'performance-monitoring'
  ],
  compliance: ['FERPA', 'COPPA', 'WCAG-2.1-AA'],
  supportedRoles: ['DISTRICT_ADMIN', 'PRINCIPAL', 'TEACHER', 'SUPPLY_OFFICER'],
  offlineCapability: {
    maxDuration: '30-days',
    criticalWorkflows: [
      'student-management',
      'attendance-tracking', 
      'emergency-access'
    ],
    syncRequirements: [
      'attendance-data',
      'student-updates',
      'emergency-logs'
    ]
  }
} as const;