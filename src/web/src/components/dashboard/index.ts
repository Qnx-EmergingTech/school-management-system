/**
 * Central export index for the School Management System PWA dashboard components module
 * 
 * This index file aggregates and re-exports all dashboard-related components including 
 * ExecutiveDashboard, DashboardLayout, KeyMetrics, QuickActions, RecentActivities, 
 * and EnrollmentOverview to provide a clean, organized import interface for educational 
 * dashboard functionality.
 * 
 * Supports:
 * - Role-based dashboard composition (Principal, Teacher, Supply Officer, District Admin)
 * - Offline-first PWA architecture with IndexedDB persistence
 * - Educational compliance (FERPA/COPPA) and accessibility (WCAG 2.1 AA)
 * - Comprehensive dashboard orchestration and data visualization
 * - Real-time metrics, analytics, and activity tracking
 * - Mobile-first responsive design with touch optimization
 * 
 * @module Dashboard Components
 * @version 1.0.0
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @offline-first 30-day offline operation capability
 */

// Import dashboard components with default imports
import ExecutiveDashboardComponent from './ExecutiveDashboard';
import DashboardLayoutComponent from './DashboardLayout';
import KeyMetricsComponent from './KeyMetrics';
import QuickActionsComponent from './QuickActions';
import RecentActivitiesComponent from './RecentActivities';
import EnrollmentOverviewComponent from './EnrollmentOverview';

// Re-export all dashboard components as named exports for clean import interface
export { ExecutiveDashboardComponent as ExecutiveDashboard };
export { DashboardLayoutComponent as DashboardLayout };
export { KeyMetricsComponent as KeyMetrics };
export { QuickActionsComponent as QuickActions };
export { RecentActivitiesComponent as RecentActivities };
export { EnrollmentOverviewComponent as EnrollmentOverview };

// Export TypeScript interfaces and types for external consumption
export type {
  // ExecutiveDashboard types
  ExecutiveDashboardProps,
  DashboardMetrics,
  ExecutiveDashboardState,
  EducationalMetric,
  MetricCategory,
  DashboardAlert
} from './ExecutiveDashboard';

export type {
  // DashboardLayout types
  DashboardLayoutProps,
  DashboardConfig,
  RoleDashboardConfig,
  DashboardSection,
  DashboardLayoutState
} from './DashboardLayout';

export type {
  // KeyMetrics types
  KeyMetricsProps,
  EducationalMetric as KeyEducationalMetric,
  MetricCard,
  KeyMetricsState,
  MetricTrend,
  MetricThreshold
} from './KeyMetrics';

export type {
  // QuickActions types
  QuickActionsProps,
  QuickAction,
  EducationalActionContext,
  ActionPermission,
  QuickActionState,
  ActionCategory
} from './QuickActions';

export type {
  // RecentActivities types
  RecentActivitiesProps,
  ActivityItemDisplay,
  RecentActivitiesState,
  ActivityFilter,
  ActivityType,
  EducationalActivity
} from './RecentActivities';

export type {
  // EnrollmentOverview types
  EnrollmentOverviewProps,
  EnrollmentData,
  GradeEnrollmentData,
  EnrollmentTrendData,
  CapacityMetrics,
  EnrollmentTrend
} from './EnrollmentOverview';

/**
 * Dashboard module configuration for educational PWA
 * 
 * Provides centralized configuration for all dashboard components
 * with educational context, offline support, and compliance features.
 */
export interface DashboardModuleConfig {
  // Educational context configuration
  educationalContext: {
    schoolId: string;
    academicYear: string;
    userRole: string;
    permissions: string[];
    classAssignments?: string[];
  };
  
  // Offline-first configuration
  offlineSupport: {
    enableOfflineMode: boolean;
    syncInterval: number;
    cacheDuration: number;
    maxOfflineDays: number;
  };
  
  // Accessibility and compliance
  accessibility: {
    wcagLevel: 'A' | 'AA' | 'AAA';
    screenReaderSupport: boolean;
    keyboardNavigation: boolean;
    highContrastMode: boolean;
  };
  
  // Performance optimization
  performance: {
    enableVirtualization: boolean;
    chunkLoading: boolean;
    imageOptimization: boolean;
    cacheStrategy: 'aggressive' | 'moderate' | 'minimal';
  };
}

/**
 * Educational dashboard component registry
 * 
 * Centralized registry of all available dashboard components
 * for dynamic dashboard composition based on user role.
 */
export const DASHBOARD_COMPONENT_REGISTRY = {
  ExecutiveDashboard: {
    component: ExecutiveDashboardComponent,
    roles: ['principal', 'district_admin', 'national_admin'],
    permissions: ['dashboard_executive_view'],
    priority: 1,
    category: 'executive'
  },
  DashboardLayout: {
    component: DashboardLayoutComponent,
    roles: ['principal', 'teacher', 'supply_officer', 'district_admin'],
    permissions: ['dashboard_access'],
    priority: 0,
    category: 'layout'
  },
  KeyMetrics: {
    component: KeyMetricsComponent,
    roles: ['principal', 'teacher', 'district_admin'],
    permissions: ['metrics_view'],
    priority: 2,
    category: 'analytics'
  },
  QuickActions: {
    component: QuickActionsComponent,
    roles: ['principal', 'teacher', 'supply_officer'],
    permissions: ['actions_access'],
    priority: 3,
    category: 'actions'
  },
  RecentActivities: {
    component: RecentActivitiesComponent,
    roles: ['principal', 'teacher', 'supply_officer', 'district_admin'],
    permissions: ['activity_view'],
    priority: 4,
    category: 'monitoring'
  },
  EnrollmentOverview: {
    component: EnrollmentOverviewComponent,
    roles: ['principal', 'district_admin'],
    permissions: ['enrollment_analytics'],
    priority: 5,
    category: 'analytics'
  }
} as const;

/**
 * Default dashboard configuration for different user roles
 */
export const DEFAULT_ROLE_DASHBOARDS = {
  principal: [
    'DashboardLayout',
    'ExecutiveDashboard',
    'KeyMetrics',
    'QuickActions',
    'RecentActivities',
    'EnrollmentOverview'
  ],
  teacher: [
    'DashboardLayout',
    'KeyMetrics',
    'QuickActions',
    'RecentActivities'
  ],
  supply_officer: [
    'DashboardLayout',
    'QuickActions',
    'RecentActivities'
  ],
  district_admin: [
    'DashboardLayout',
    'ExecutiveDashboard',
    'KeyMetrics',
    'RecentActivities',
    'EnrollmentOverview'
  ]
} as const;

/**
 * Dashboard theme configuration for educational context
 */
export const DASHBOARD_THEMES = {
  default: {
    primary: '#2196F3',
    secondary: '#4CAF50',
    accent: '#FF9800',
    background: '#F5F5F5',
    surface: '#FFFFFF',
    text: '#212121'
  },
  accessible: {
    primary: '#1976D2',
    secondary: '#388E3C',
    accent: '#F57C00',
    background: '#FAFAFA',
    surface: '#FFFFFF',
    text: '#000000'
  },
  dark: {
    primary: '#64B5F6',
    secondary: '#81C784',
    accent: '#FFB74D',
    background: '#121212',
    surface: '#1E1E1E',
    text: '#FFFFFF'
  }
} as const;

/**
 * Educational dashboard constants
 */
export const DASHBOARD_CONSTANTS = {
  // Refresh intervals (in milliseconds)
  METRICS_REFRESH_INTERVAL: 30000, // 30 seconds
  ACTIVITIES_REFRESH_INTERVAL: 15000, // 15 seconds
  ENROLLMENT_REFRESH_INTERVAL: 60000, // 1 minute
  
  // Cache durations (in milliseconds)
  METRICS_CACHE_DURATION: 300000, // 5 minutes
  ACTIVITIES_CACHE_DURATION: 180000, // 3 minutes
  ENROLLMENT_CACHE_DURATION: 600000, // 10 minutes
  
  // Performance limits
  MAX_RECENT_ACTIVITIES: 50,
  MAX_METRIC_HISTORY_POINTS: 24,
  MAX_ENROLLMENT_TREND_PERIODS: 12,
  
  // Educational context
  ACADEMIC_YEAR_FORMAT: 'YYYY-YYYY',
  DEFAULT_TIMEZONE: 'America/New_York',
  FERPA_COMPLIANCE_LEVEL: 'strict'
} as const;

/**
 * Dashboard utility functions
 */
export const DashboardUtils = {
  /**
   * Determines which dashboard components a user can access based on role and permissions
   */
  getAvailableComponents: (userRole: string, permissions: string[]) => {
    return Object.entries(DASHBOARD_COMPONENT_REGISTRY)
      .filter(([_, config]) => {
        const hasRole = config.roles.includes(userRole);
        const hasPermissions = config.permissions.every(permission => 
          permissions.includes(permission)
        );
        return hasRole && hasPermissions;
      })
      .map(([componentName]) => componentName);
  },

  /**
   * Gets the default dashboard configuration for a user role
   */
  getDefaultDashboardForRole: (userRole: string) => {
    return DEFAULT_ROLE_DASHBOARDS[userRole as keyof typeof DEFAULT_ROLE_DASHBOARDS] || [];
  },

  /**
   * Validates dashboard configuration against user permissions
   */
  validateDashboardConfig: (config: string[], userRole: string, permissions: string[]) => {
    const availableComponents = DashboardUtils.getAvailableComponents(userRole, permissions);
    return config.filter(component => availableComponents.includes(component));
  }
} as const;

// Export version and metadata
export const DASHBOARD_MODULE_VERSION = '1.0.0';
export const DASHBOARD_MODULE_METADATA = {
  name: 'School Management Dashboard Components',
  description: 'Comprehensive dashboard components for educational PWA',
  compliance: ['FERPA', 'COPPA', 'WCAG 2.1 AA'],
  offlineCapable: true,
  maxOfflineDays: 30,
  supportedRoles: ['principal', 'teacher', 'supply_officer', 'district_admin', 'national_admin'],
  lastUpdated: '2024-01-01T00:00:00.000Z'
} as const;