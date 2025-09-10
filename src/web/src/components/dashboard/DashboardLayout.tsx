/**
 * Specialized Dashboard Layout Component for School Management System PWA
 * 
 * Provides role-based dashboard orchestration, educational workflow optimization, and comprehensive
 * offline-first dashboard functionality. Extends the base Layout component with dashboard-specific
 * features including executive metrics display, quick action access, real-time sync status, and
 * adaptive dashboard configuration for Principal, Teacher, Supply Officer, and District Admin roles
 * with educational context awareness.
 * 
 * Features:
 * - Role-based dashboard configuration with educational workflow optimization
 * - Comprehensive offline-first operation with cached dashboard data and sync status
 * - Executive metrics display with real-time educational KPI monitoring
 * - Quick action panels for efficient educational task completion
 * - Recent activities feed with educational workflow tracking
 * - Mobile-first responsive design with touch-optimized dashboard controls
 * - WCAG 2.1 AA compliant accessibility with screen reader and keyboard navigation support
 * - Real-time sync status integration with offline operation indicators
 * - Educational context preservation and FERPA/COPPA compliance
 * - Emergency mode support for extended offline operations
 * 
 * @fileoverview Dashboard layout component for educational PWA with role-based configuration
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0 - React library for dashboard component creation
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react';

// React Router integration for dashboard navigation
import { // ^6.8.0 - React Router for navigation and routing
  Outlet,
  useNavigate,
  useLocation
} from 'react-router-dom';

// CSS utility library for responsive styling
import classNames from 'classnames'; // ^2.3.0 - Conditional CSS classes for responsive design

// Base layout component for structural foundation
import { Layout } from '../common/Layout/Layout';

// Dashboard-specific components for executive functionality
import { ExecutiveDashboard } from './ExecutiveDashboard';
import { KeyMetrics } from './KeyMetrics';
import { QuickActions } from './QuickActions';
import { RecentActivities } from './RecentActivities';

// Status and notification components for PWA functionality
import { SyncStatus } from '../common/Notifications/SyncStatus';
import { OfflineIndicator } from '../common/Notifications/OfflineIndicator';

// Error boundary for robust error handling
import { ErrorBoundary } from '../common/ErrorBoundary/ErrorBoundary';

// Authentication hook for role-based dashboard configuration
import { useAuth } from '../../hooks/useAuth';

// Offline context for PWA offline-first functionality
import { useOfflineContext } from '../../contexts/OfflineContext';

// Network status monitoring for adaptive behavior
import { useNetworkStatus } from '../../hooks/useNetworkStatus';

// Route constants for dashboard navigation
import {
  DASHBOARD_ROUTES,
  getDefaultRouteForRole
} from '../../constants/routes';

// User role definitions for role-based configuration
import { UserRole } from '../../types/auth';

// Utility functions for error handling and date formatting
import { formatDuration } from '../../utils/dateTime';
import { handleError } from '../../utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS FOR DASHBOARD LAYOUT
// =============================================================================

/** Dashboard layout container identifier for accessibility and testing */
const DASHBOARD_LAYOUT_ID = 'school-management-dashboard-layout';

/** Dashboard-specific header height in pixels for metrics and quick actions */
const DASHBOARD_HEADER_HEIGHT = 72;

/** Dashboard sidebar width in pixels for role-based navigation */
const DASHBOARD_SIDEBAR_WIDTH = 280;

/** Dashboard content area padding in pixels for optimal educational content spacing */
const DASHBOARD_CONTENT_PADDING = 24;

/** Dashboard metrics refresh interval in milliseconds for real-time educational data */
const DASHBOARD_METRIC_REFRESH_INTERVAL = 30000;

/** Dashboard offline indicator display timeout in milliseconds */
const DASHBOARD_OFFLINE_INDICATOR_TIMEOUT = 5000;

/** Role-based dashboard priority configuration for educational workflow optimization */
const ROLE_DASHBOARD_PRIORITIES = {
  principal: ['enrollment', 'performance', 'staff'],
  teacher: ['attendance', 'grades', 'communication'],
  supply_officer: ['inventory', 'allocation', 'audit'],
  district_admin: ['analytics', 'compliance', 'oversight']
};

// =============================================================================
// TYPE DEFINITIONS FOR DASHBOARD LAYOUT
// =============================================================================

/**
 * Dashboard configuration interface for role-specific settings and educational optimization
 */
export interface DashboardConfiguration {
  role: UserRole;
  visiblePanels: DashboardPanel[];
  availableQuickActions: QuickAction[];
  metricsConfiguration: MetricsConfiguration;
  navigationRestrictions: string[];
  themeConfiguration: DashboardThemeConfig;
  accessibilitySettings: AccessibilitySettings;
  educationalFeatures: EducationalFeature[];
}

/**
 * Dashboard navigation configuration with educational context validation
 */
export interface DashboardNavigationOptions {
  preserveDashboardState: boolean;
  validateRole: boolean;
  educationalContext: EducationalContext;
  offlineAllowed: boolean;
  requiresPermission: string;
}

/**
 * Dashboard metrics refresh result with educational context and offline support
 */
export interface DashboardMetricsResult {
  success: boolean;
  metrics: DashboardMetric[];
  lastUpdated: number;
  source: 'cache' | 'network' | 'offline';
  educationalContext: EducationalContext;
  errors: string[];
}

/**
 * Quick action execution result with educational workflow integration
 */
export interface QuickActionResult {
  success: boolean;
  actionId: string;
  result: any;
  educationalWorkflow: string;
  nextActions: string[];
  error: string | null;
}

/**
 * Dashboard access validation result with educational compliance
 */
export interface DashboardAccessResult {
  hasAccess: boolean;
  permissions: string[];
  restrictions: string[];
  educationalCompliance: ComplianceStatus;
  accessLevel: AccessLevel;
  redirectRoute: string | null;
}

/**
 * Dashboard panel type enumeration for role-based visibility
 */
export type DashboardPanel = 'metrics' | 'quickActions' | 'recentActivities' | 'analytics' | 'notifications' | 'status';

/**
 * Metrics configuration interface for educational prioritization
 */
export interface MetricsConfiguration {
  refreshInterval: number;
  priorityMetrics: string[];
  educationalContext: boolean;
  offlineCalculations: boolean;
  complianceMetrics: boolean;
}

/**
 * Props interface for DashboardLayout component with educational configuration
 */
export interface DashboardLayoutProps {
  children?: React.ReactNode;
  className?: string;
  role?: UserRole;
  showMetrics?: boolean;
  showQuickActions?: boolean;
  showRecentActivities?: boolean;
  metricsRefreshInterval?: number;
  enableOfflineMode?: boolean;
  educationalContext?: EducationalContext;
  onMetricClick?: (metricId: string) => void;
  onQuickAction?: (actionId: string) => void;
  onNavigate?: (route: string) => void;
  onError?: (error: Error) => void;
}

// Supporting interfaces (simplified for brevity)
interface EducationalContext {
  schoolId: string;
  academicYear: string;
  currentTerm?: string;
  userRole?: UserRole;
  permissions?: string[];
}

interface ComplianceStatus {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  auditRequired: boolean;
}

interface AccessLevel {
  level: string;
  restrictions: string[];
}

interface DashboardThemeConfig {
  primaryColor: string;
  accentColor: string;
  backgroundType: string;
}

interface AccessibilitySettings {
  highContrast: boolean;
  largeText: boolean;
  screenReader: boolean;
  keyboardNavigation: boolean;
}

interface EducationalFeature {
  id: string;
  enabled: boolean;
  configuration: Record<string, any>;
}

interface DashboardMetric {
  id: string;
  value: number | string;
  trend: 'up' | 'down' | 'stable';
  category: string;
  priority: number;
}

interface QuickAction {
  id: string;
  title: string;
  icon: string;
  route?: string;
  action?: () => void;
  requiresPermission?: string;
}

// =============================================================================
// DASHBOARD LAYOUT COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Primary dashboard layout component providing specialized dashboard orchestration for the School
 * Management System PWA with role-based configuration, educational workflow optimization, offline-first
 * dashboard functionality, and comprehensive dashboard-specific features
 */
export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  className,
  role: propRole,
  showMetrics = true,
  showQuickActions = true,
  showRecentActivities = true,
  metricsRefreshInterval = DASHBOARD_METRIC_REFRESH_INTERVAL,
  enableOfflineMode = true,
  educationalContext,
  onMetricClick,
  onQuickAction,
  onNavigate,
  onError
}) => {
  // =============================================================================
  // STATE MANAGEMENT AND HOOKS
  // =============================================================================

  // Authentication state and user role for dashboard configuration
  const { state: authState, user, hasRole, hasPermission } = useAuth();
  
  // Offline context for PWA functionality and sync status
  const {
    isOffline,
    offlineDuration,
    offlineDurationHuman,
    emergencyMode,
    syncStatus,
    canOperate,
    canSync,
    triggerSync
  } = useOfflineContext();
  
  // Network status monitoring for adaptive dashboard behavior
  const { networkStatus, connectionQuality } = useNetworkStatus();
  
  // Navigation hooks for dashboard routing
  const navigate = useNavigate();
  const location = useLocation();

  // Dashboard state management
  const [dashboardState, setDashboardState] = useState({
    isLoading: true,
    error: null,
    metricsData: [],
    lastMetricsRefresh: null,
    quickActions: [],
    recentActivities: [],
    configuration: null
  });

  // Metrics refresh state
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [metricsError, setMetricsError] = useState<string | null>(null);

  // Dashboard configuration based on user role
  const [dashboardConfig, setDashboardConfig] = useState<DashboardConfiguration | null>(null);

  // =============================================================================
  // DERIVED VALUES AND MEMOIZED COMPUTATIONS
  // =============================================================================

  // Determine effective user role from props or auth state
  const userRole = useMemo(() => {
    return propRole || user?.role || null;
  }, [propRole, user?.role]);

  // Calculate dashboard accessibility and permissions
  const dashboardAccess = useMemo(() => {
    if (!userRole || !user) {
      return { hasAccess: false, restrictions: ['Authentication required'] };
    }

    return validateDashboardAccess(user, 'dashboard_access', educationalContext || null);
  }, [userRole, user, educationalContext]);

  // Configure dashboard panels based on role and permissions
  const visiblePanels = useMemo<DashboardPanel[]>(() => {
    if (!dashboardConfig) return [];

    const panels: DashboardPanel[] = [];
    
    if (showMetrics && hasPermission('dashboard', 'view_metrics')) {
      panels.push('metrics');
    }
    
    if (showQuickActions && hasPermission('dashboard', 'quick_actions')) {
      panels.push('quickActions');
    }
    
    if (showRecentActivities && hasPermission('dashboard', 'view_activities')) {
      panels.push('recentActivities');
    }

    if (isOffline || emergencyMode) {
      panels.push('status');
    }

    return panels;
  }, [dashboardConfig, showMetrics, showQuickActions, showRecentActivities, hasPermission, isOffline, emergencyMode]);

  // Format offline duration for display
  const formattedOfflineDuration = useMemo(() => {
    return formatDuration(offlineDuration);
  }, [offlineDuration]);

  // =============================================================================
  // EVENT HANDLERS AND CALLBACKS
  // =============================================================================

  /**
   * Handle dashboard navigation with role validation and educational context preservation
   */
  const handleDashboardNavigation = useCallback(async (
    route: string,
    options: DashboardNavigationOptions = {
      preserveDashboardState: true,
      validateRole: true,
      educationalContext: educationalContext || {} as EducationalContext,
      offlineAllowed: true,
      requiresPermission: ''
    }
  ): Promise<void> => {
    try {
      // Validate dashboard route access based on user role and educational permissions
      if (options.validateRole && userRole) {
        const accessResult = await validateDashboardAccess(user!, route, options.educationalContext);
        if (!accessResult.hasAccess) {
          throw new Error(`Access denied: ${accessResult.restrictions.join(', ')}`);
        }
      }

      // Check offline availability for target dashboard route
      if (isOffline && !options.offlineAllowed) {
        throw new Error('Route not available offline');
      }

      // Preserve current dashboard state for navigation continuity
      if (options.preserveDashboardState) {
        // Store current dashboard state in session storage or context
        sessionStorage.setItem('dashboardState', JSON.stringify(dashboardState));
      }

      // Update dashboard breadcrumbs and navigation state
      // Handle dashboard-specific route parameters and educational resource identifiers
      navigate(route);

      // Apply dashboard layout adaptation for target route
      // Log dashboard navigation event for educational analytics
      onNavigate?.(route);

    } catch (error) {
      await handleError(error as Error, {
        context: 'DashboardLayout.handleDashboardNavigation',
        severity: 'medium',
        component: 'DashboardLayout',
        additionalInfo: { route, options }
      });
      
      onError?.(error as Error);
    }
  }, [userRole, user, isOffline, dashboardState, navigate, onNavigate, onError, educationalContext]);

  /**
   * Handle dashboard metrics refresh with educational data prioritization
   */
  const handleMetricsRefresh = useCallback(async (force: boolean = false): Promise<DashboardMetricsResult> => {
    try {
      // Check current refresh interval and force refresh conditions
      const now = Date.now();
      const lastRefresh = dashboardState.lastMetricsRefresh || 0;
      const shouldRefresh = force || (now - lastRefresh) > metricsRefreshInterval;

      if (!shouldRefresh && !force) {
        return {
          success: true,
          metrics: dashboardState.metricsData,
          lastUpdated: lastRefresh,
          source: 'cache',
          educationalContext: educationalContext || {} as EducationalContext,
          errors: []
        };
      }

      setMetricsLoading(true);
      setMetricsError(null);

      // Determine role-specific metrics to refresh based on educational responsibilities
      const priorityMetrics = ROLE_DASHBOARD_PRIORITIES[userRole?.toLowerCase() as keyof typeof ROLE_DASHBOARD_PRIORITIES] || [];

      // Handle offline metrics refresh using cached data and local calculations
      if (isOffline) {
        // Use cached metrics with offline calculations
        const cachedMetrics = JSON.parse(localStorage.getItem('cachedDashboardMetrics') || '[]');
        
        setDashboardState(prev => ({
          ...prev,
          metricsData: cachedMetrics,
          lastMetricsRefresh: now
        }));

        return {
          success: true,
          metrics: cachedMetrics,
          lastUpdated: now,
          source: 'offline',
          educationalContext: educationalContext || {} as EducationalContext,
          errors: []
        };
      }

      // Fetch fresh metrics data from appropriate educational services
      // This would integrate with actual metrics API
      const metricsData = await fetchEducationalMetrics(priorityMetrics, educationalContext);

      // Apply educational data validation and compliance checks
      const validatedMetrics = await validateEducationalMetrics(metricsData, userRole);

      // Update dashboard state with refreshed metrics
      setDashboardState(prev => ({
        ...prev,
        metricsData: validatedMetrics,
        lastMetricsRefresh: now
      }));

      // Cache metrics for offline use
      localStorage.setItem('cachedDashboardMetrics', JSON.stringify(validatedMetrics));

      return {
        success: true,
        metrics: validatedMetrics,
        lastUpdated: now,
        source: 'network',
        educationalContext: educationalContext || {} as EducationalContext,
        errors: []
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Metrics refresh failed';
      setMetricsError(errorMessage);

      await handleError(error as Error, {
        context: 'DashboardLayout.handleMetricsRefresh',
        severity: 'medium',
        component: 'DashboardLayout'
      });

      return {
        success: false,
        metrics: dashboardState.metricsData,
        lastUpdated: dashboardState.lastMetricsRefresh || 0,
        source: 'cache',
        educationalContext: educationalContext || {} as EducationalContext,
        errors: [errorMessage]
      };
    } finally {
      setMetricsLoading(false);
    }
  }, [dashboardState, metricsRefreshInterval, userRole, isOffline, educationalContext]);

  /**
   * Handle quick action execution with role validation and offline support
   */
  const handleQuickAction = useCallback(async (
    actionId: string,
    context: Record<string, any> = {}
  ): Promise<QuickActionResult> => {
    try {
      // Validate quick action permissions based on user role
      const hasActionPermission = hasPermission('quickActions', actionId);
      if (!hasActionPermission) {
        throw new Error(`Permission denied for action: ${actionId}`);
      }

      // Check action availability for offline operation
      const action = dashboardState.quickActions.find(a => a.id === actionId);
      if (!action) {
        throw new Error(`Quick action not found: ${actionId}`);
      }

      if (isOffline && action.requiresPermission && !canOperate) {
        throw new Error('Action not available offline');
      }

      // Execute action with appropriate educational service integration
      let result;
      if (action.route) {
        await handleDashboardNavigation(action.route);
        result = { navigated: true, route: action.route };
      } else if (action.action) {
        result = await action.action();
      }

      // Update dashboard state with action results
      // Log quick action execution for educational analytics
      onQuickAction?.(actionId);

      return {
        success: true,
        actionId,
        result,
        educationalWorkflow: context.workflow || 'general',
        nextActions: [],
        error: null
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Quick action failed';

      await handleError(error as Error, {
        context: 'DashboardLayout.handleQuickAction',
        severity: 'medium',
        component: 'DashboardLayout',
        additionalInfo: { actionId, context }
      });

      return {
        success: false,
        actionId,
        result: null,
        educationalWorkflow: context.workflow || 'general',
        nextActions: [],
        error: errorMessage
      };
    }
  }, [dashboardState, hasPermission, isOffline, canOperate, handleDashboardNavigation, onQuickAction]);

  /**
   * Configure dashboard layout based on user role and educational context
   */
  const configureRoleDashboard = useCallback((
    userRole: UserRole,
    user: any,
    preferences: Record<string, any> = {}
  ): DashboardConfiguration => {
    // Determine role-specific dashboard panels and component visibility
    const visiblePanels: DashboardPanel[] = [];
    const availableQuickActions: QuickAction[] = [];

    switch (userRole) {
      case UserRole.PRINCIPAL:
      case UserRole.DISTRICT_ADMIN:
        visiblePanels.push('metrics', 'analytics', 'quickActions', 'recentActivities');
        availableQuickActions.push(
          { id: 'view-enrollment', title: 'View Enrollment', icon: 'users', route: '/app/students' },
          { id: 'staff-overview', title: 'Staff Overview', icon: 'user-check', route: '/app/staff' },
          { id: 'supply-status', title: 'Supply Status', icon: 'package', route: '/app/supply' }
        );
        break;

      case UserRole.TEACHER:
        visiblePanels.push('metrics', 'quickActions', 'recentActivities');
        availableQuickActions.push(
          { id: 'take-attendance', title: 'Take Attendance', icon: 'check-circle', route: '/app/attendance' },
          { id: 'view-classes', title: 'My Classes', icon: 'book-open', route: '/app/classes' },
          { id: 'grade-entry', title: 'Enter Grades', icon: 'edit', route: '/app/grades' }
        );
        break;

      case UserRole.SUPPLY_OFFICER:
        visiblePanels.push('metrics', 'quickActions', 'recentActivities');
        availableQuickActions.push(
          { id: 'inventory-check', title: 'Check Inventory', icon: 'package', route: '/app/supply/inventory' },
          { id: 'allocate-supplies', title: 'Allocate Supplies', icon: 'arrow-right', route: '/app/supply/allocation' },
          { id: 'supply-requests', title: 'View Requests', icon: 'inbox', route: '/app/supply/requests' }
        );
        break;
    }

    return {
      role: userRole,
      visiblePanels,
      availableQuickActions,
      metricsConfiguration: {
        refreshInterval: metricsRefreshInterval,
        priorityMetrics: ROLE_DASHBOARD_PRIORITIES[userRole.toLowerCase() as keyof typeof ROLE_DASHBOARD_PRIORITIES] || [],
        educationalContext: true,
        offlineCalculations: true,
        complianceMetrics: true
      },
      navigationRestrictions: [],
      themeConfiguration: {
        primaryColor: preferences.primaryColor || '#1976D2',
        accentColor: preferences.accentColor || '#388E3C',
        backgroundType: preferences.backgroundType || 'light'
      },
      accessibilitySettings: {
        highContrast: preferences.highContrast || false,
        largeText: preferences.largeText || false,
        screenReader: preferences.screenReader || false,
        keyboardNavigation: true
      },
      educationalFeatures: []
    };
  }, [metricsRefreshInterval]);

  /**
   * Handle dashboard behavior during offline operation
   */
  const handleOfflineDashboard = useCallback((isOffline: boolean, offlineDuration: number) => {
    // Switch dashboard to offline mode with cached data display
    if (isOffline) {
      setDashboardState(prev => ({
        ...prev,
        metricsData: JSON.parse(localStorage.getItem('cachedDashboardMetrics') || '[]')
      }));
    }

    // Configure dashboard for emergency mode if extended offline operation
    if (offlineDuration > 3 * 24 * 60 * 60 * 1000) { // 3 days
      // Activate emergency mode dashboard configuration
    }

    // Update dashboard theming and visual indicators for offline operation
    document.body.classList.toggle('offline-mode', isOffline);

  }, []);

  /**
   * Validate user access to dashboard features
   */
  const validateDashboardAccess = useCallback(async (
    user: any,
    feature: string,
    educationalContext: EducationalContext | null
  ): Promise<DashboardAccessResult> => {
    // Validate user authentication status and session validity
    if (!user?.id) {
      return {
        hasAccess: false,
        permissions: [],
        restrictions: ['Authentication required'],
        educationalCompliance: { ferpaCompliant: false, coppaCompliant: false, auditRequired: false },
        accessLevel: { level: 'none', restrictions: [] },
        redirectRoute: '/auth/login'
      };
    }

    // Check role-based permissions for specific dashboard features
    const hasFeatureAccess = hasPermission('dashboard', feature);
    if (!hasFeatureAccess) {
      return {
        hasAccess: false,
        permissions: [],
        restrictions: ['Insufficient permissions'],
        educationalCompliance: { ferpaCompliant: true, coppaCompliant: true, auditRequired: true },
        accessLevel: { level: 'restricted', restrictions: ['permission'] },
        redirectRoute: '/unauthorized'
      };
    }

    return {
      hasAccess: true,
      permissions: [feature],
      restrictions: [],
      educationalCompliance: { ferpaCompliant: true, coppaCompliant: true, auditRequired: false },
      accessLevel: { level: 'full', restrictions: [] },
      redirectRoute: null
    };
  }, [hasPermission]);

  /**
   * Initialize dashboard layout with authentication and role configuration
   */
  const initializeDashboardLayout = useCallback(async (): Promise<void> => {
    try {
      setDashboardState(prev => ({ ...prev, isLoading: true }));

      // Validate user authentication and redirect if unauthorized
      if (!user?.id) {
        navigate('/auth/login');
        return;
      }

      // Load user role configuration and educational permissions
      const config = configureRoleDashboard(userRole!, user);
      setDashboardConfig(config);

      // Initialize dashboard state with role-specific defaults
      setDashboardState(prev => ({
        ...prev,
        quickActions: config.availableQuickActions,
        configuration: config
      }));

      // Setup educational context and academic year configuration
      // Initialize dashboard metrics refresh mechanism
      await handleMetricsRefresh(true);

      // Complete dashboard initialization
      setDashboardState(prev => ({ ...prev, isLoading: false }));

    } catch (error) {
      await handleError(error as Error, {
        context: 'DashboardLayout.initializeDashboardLayout',
        severity: 'high',
        component: 'DashboardLayout'
      });

      setDashboardState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Initialization failed'
      }));

      onError?.(error as Error);
    }
  }, [user, userRole, navigate, configureRoleDashboard, handleMetricsRefresh, onError]);

  // =============================================================================
  // EFFECT HOOKS FOR LIFECYCLE MANAGEMENT
  // =============================================================================

  // Initialize dashboard layout on component mount
  useEffect(() => {
    initializeDashboardLayout();
  }, [initializeDashboardLayout]);

  // Handle offline status changes
  useEffect(() => {
    handleOfflineDashboard(isOffline, offlineDuration);
  }, [isOffline, offlineDuration, handleOfflineDashboard]);

  // Setup metrics refresh interval
  useEffect(() => {
    if (!isOffline && canSync) {
      const interval = setInterval(() => {
        handleMetricsRefresh(false);
      }, metricsRefreshInterval);

      return () => clearInterval(interval);
    }
  }, [isOffline, canSync, handleMetricsRefresh, metricsRefreshInterval]);

  // =============================================================================
  // HELPER FUNCTIONS
  // =============================================================================

  // Mock function for fetching educational metrics (would be real API call)
  const fetchEducationalMetrics = async (priorityMetrics: string[], context?: EducationalContext): Promise<DashboardMetric[]> => {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return [
      { id: 'enrollment', value: 450, trend: 'up', category: 'students', priority: 1 },
      { id: 'attendance', value: '94.5%', trend: 'stable', category: 'attendance', priority: 2 },
      { id: 'supplies', value: 78, trend: 'down', category: 'inventory', priority: 3 }
    ];
  };

  // Mock function for validating educational metrics
  const validateEducationalMetrics = async (metrics: DashboardMetric[], role?: UserRole): Promise<DashboardMetric[]> => {
    // Apply role-based filtering and validation
    return metrics.filter(metric => {
      switch (role) {
        case UserRole.TEACHER:
          return ['attendance', 'grades', 'classes'].includes(metric.category);
        case UserRole.SUPPLY_OFFICER:
          return ['inventory', 'supplies', 'allocation'].includes(metric.category);
        default:
          return true;
      }
    });
  };

  // =============================================================================
  // RENDER METHODS
  // =============================================================================

  // Show loading state during initialization
  if (dashboardState.isLoading) {
    return (
      <Layout showSidebar showHeader showFooter>
        <div className="flex items-center justify-center min-h-screen bg-gray-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading dashboard...</p>
          </div>
        </div>
      </Layout>
    );
  }

  // Show error state if dashboard access is denied
  if (!dashboardAccess.hasAccess) {
    return (
      <Layout showSidebar showHeader showFooter>
        <div className="flex items-center justify-center min-h-screen bg-gray-50">
          <div className="text-center max-w-md mx-auto p-6">
            <div className="text-red-600 text-6xl mb-4">🚫</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Access Denied</h2>
            <p className="text-gray-600 mb-4">
              You don't have permission to access the dashboard.
            </p>
            <p className="text-sm text-gray-500">
              Restrictions: {dashboardAccess.restrictions.join(', ')}
            </p>
          </div>
        </div>
      </Layout>
    );
  }

  // Main dashboard layout render
  return (
    <ErrorBoundary
      fallbackComponent={({ error, resetErrorBoundary }) => (
        <div className="min-h-screen bg-red-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full text-center">
            <div className="text-red-600 text-4xl mb-4">⚠️</div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">Dashboard Error</h2>
            <p className="text-gray-600 mb-4">{error.message}</p>
            <button
              onClick={resetErrorBoundary}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      )}
      onError={onError}
    >
      <div 
        id={DASHBOARD_LAYOUT_ID}
        className={classNames(
          'min-h-screen bg-gray-50',
          {
            'offline-mode': isOffline,
            'emergency-mode': emergencyMode,
            'high-contrast': dashboardConfig?.accessibilitySettings.highContrast
          },
          className
        )}
        role="main"
        aria-label="School Management Dashboard"
      >
        {/* Layout wrapper with sidebar, header, and footer */}
        <Layout 
          showSidebar 
          showHeader 
          showFooter
          onNavigate={handleDashboardNavigation}
        >
          {/* Dashboard header with status indicators */}
          <div className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <h1 className="text-2xl font-bold text-gray-800">
                  Dashboard
                </h1>
                {userRole && (
                  <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded">
                    {userRole.replace('_', ' ').toLowerCase()}
                  </span>
                )}
              </div>
              
              <div className="flex items-center space-x-4">
                {/* Sync status indicator */}
                <SyncStatus 
                  syncState={syncStatus}
                  compact={true}
                  onSyncTrigger={triggerSync}
                />
                
                {/* Offline indicator */}
                {isOffline && (
                  <OfflineIndicator 
                    isOffline={isOffline}
                    offlineDuration={formattedOfflineDuration}
                    compact={true}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Main dashboard content area */}
          <div className="flex-1 p-6 space-y-6">
            {/* Key metrics section */}
            {visiblePanels.includes('metrics') && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <KeyMetrics 
                  metrics={dashboardState.metricsData}
                  layout="grid"
                  onMetricClick={onMetricClick}
                />
                {metricsLoading && (
                  <div className="text-center py-4">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                    <span className="ml-2 text-gray-600">Refreshing metrics...</span>
                  </div>
                )}
                {metricsError && (
                  <div className="text-center py-4 text-red-600">
                    Error: {metricsError}
                  </div>
                )}
              </div>
            )}

            {/* Executive dashboard for principal/admin roles */}
            {(userRole === UserRole.PRINCIPAL || userRole === UserRole.DISTRICT_ADMIN) && (
              <ExecutiveDashboard 
                educationalMetrics={dashboardState.metricsData}
                roleConfiguration={dashboardConfig}
                onMetricClick={onMetricClick}
              />
            )}

            {/* Dashboard content grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Quick actions panel */}
              {visiblePanels.includes('quickActions') && (
                <div className="lg:col-span-1">
                  <QuickActions 
                    actions={dashboardState.quickActions}
                    userRole={userRole}
                    onActionClick={handleQuickAction}
                  />
                </div>
              )}

              {/* Recent activities feed */}
              {visiblePanels.includes('recentActivities') && (
                <div className="lg:col-span-2">
                  <RecentActivities 
                    activities={dashboardState.recentActivities}
                    maxItems={10}
                    showTimestamps={true}
                  />
                </div>
              )}
            </div>

            {/* Nested route content */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 min-h-96">
              <Outlet />
            </div>
          </div>
        </Layout>
      </div>
    </ErrorBoundary>
  );
};

// Export component and supporting types
export default DashboardLayout;
export type {
  DashboardLayoutProps,
  DashboardConfiguration,
  DashboardNavigationOptions,
  DashboardMetricsResult,
  QuickActionResult,
  DashboardAccessResult,
  DashboardPanel,
  MetricsConfiguration
};