/**
 * Comprehensive QuickActions Dashboard Component for School Management System PWA
 * 
 * Provides role-based quick access to essential educational workflows with offline-first
 * design patterns, intelligent permission checking, network-aware operations, and
 * educational context optimization. Implements WCAG 2.1 AA accessibility compliance,
 * PWA-optimized touch interactions, and seamless integration with the educational
 * design system for efficient school operations management.
 * 
 * Features:
 * - Role-based quick action filtering for Principal, Teacher, Supply Officer, District Admin
 * - Offline-first PWA design with 30-day offline operation capability
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * - Touch-friendly interface with 44px minimum touch targets
 * - Educational context-aware permission checking and audit logging
 * - Network-adaptive behavior with sync status indicators
 * - Card-based information architecture with educational theming
 * - Comprehensive error handling with user-friendly feedback
 * - Performance-optimized with memoization and lazy loading
 * 
 * @fileoverview QuickActions component with educational design system and PWA features
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { useCallback, useMemo, useState, useEffect } from 'react'; // ^18.2.0
import { useNavigate } from 'react-router-dom'; // ^6.8.0
import clsx from 'clsx'; // ^2.0.0

// Internal component imports with educational context
import { Button } from '../common/Buttons/Button';
import { Card } from '../common/Cards/Card';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';

// Educational system hooks for authentication and offline capabilities
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Route constants for educational workflows
import {
  STUDENT_ROUTES,
  ATTENDANCE_ROUTES,
  SUPPLY_ROUTES,
  REPORT_ROUTES,
  STAFF_ROUTES,
  CLASS_ROUTES,
  INFRASTRUCTURE_ROUTES
} from '../../constants/routes';

// Educational iconography and types
import {
  StudentIcon,
  AttendanceIcon,
  SupplyIcon,
  ReportsIcon,
  StaffIcon,
  CameraIcon,
  DashboardIcon,
  CalendarIcon,
  SearchIcon
} from '../../assets/icons';
import { UserRole } from '../../types';

// Utility functions for error handling and educational compliance
import { handleError } from '../../utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Maximum number of quick actions displayed per role for optimal UI */
const QUICK_ACTIONS_MAX_ITEMS = 8;

/** 5-minute cache for action availability checks to optimize performance */
const QUICK_ACTION_CACHE_DURATION = 300000;

/** Number of educational workflow categories (Student, Staff, Supply, Infrastructure) */
const EDUCATIONAL_QUICK_ACTION_CATEGORIES = 4;

/** Stagger animation delay in milliseconds for sequential loading */
const QUICK_ACTION_ANIMATION_DELAY = 50;

/** PWA touch target minimum size for accessibility compliance */
const PWA_TOUCH_TARGET_SIZE = 44;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Educational action context for compliance and audit requirements
 */
export interface EducationalActionContext {
  /** Data classification level for educational compliance */
  dataClassification: 'public' | 'internal' | 'confidential' | 'restricted';
  /** Whether FERPA/COPPA compliance is required */
  complianceRequired: boolean;
  /** Whether audit trail logging is required */
  auditTrail: boolean;
  /** Whether action involves FERPA-protected student data */
  ferpaProtected: boolean;
  /** Whether action involves COPPA-restricted child data */
  coppaRestricted: boolean;
  /** Whether emergency access is permitted */
  emergencyAccess: boolean;
}

/**
 * Quick action configuration with educational context and permissions
 */
export interface QuickAction {
  /** Unique identifier for the quick action */
  id: string;
  /** Human-readable label for the action */
  label: string;
  /** Detailed description for accessibility */
  description: string;
  /** React icon component for visual representation */
  icon: React.ReactNode;
  /** Route path for navigation */
  route: string;
  /** Permission required to access this action */
  permission: string;
  /** Educational roles authorized for this action */
  roles: UserRole[];
  /** Whether action supports offline operation */
  offlineSupported: boolean;
  /** Educational workflow category */
  category: 'student' | 'staff' | 'supply' | 'infrastructure' | 'report';
  /** Priority for action ordering (1-10, higher = more important) */
  priority: number;
  /** Educational context for compliance and audit */
  educationalContext: EducationalActionContext;
  /** Custom click handler if different from navigation */
  onClick?: () => void;
}

/**
 * Layout variant types for quick actions display optimization
 */
export type QuickActionLayout = 'grid' | 'list' | 'carousel';

/**
 * Educational workflow category types for quick action organization
 */
export type QuickActionCategory = 'student' | 'staff' | 'supply' | 'infrastructure' | 'report';

/**
 * Props interface for QuickActions component with educational customization
 */
export interface QuickActionsProps {
  /** Maximum number of actions to display */
  maxActions?: number;
  /** Layout style for action display */
  layout?: QuickActionLayout;
  /** Whether to show action labels */
  showActionLabels?: boolean;
  /** Compact display mode */
  compactMode?: boolean;
  /** Custom action click handler */
  onActionClick?: (action: QuickAction) => void;
  /** Custom actions to display instead of role-based defaults */
  customActions?: QuickAction[];
  /** Additional CSS classes */
  className?: string;
  /** Test ID for automated testing */
  testId?: string;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Determines appropriate quick actions based on educational user role, permissions,
 * and current context. Implements role-based filtering with offline capability
 * assessment and permission validation for optimal educational workflow access.
 */
function getQuickActionsForRole(
  userRole: UserRole,
  user: any,
  isOffline: boolean
): QuickAction[] {
  // Define base quick actions for all educational workflows
  const baseActions: QuickAction[] = [
    // Student Management Actions
    {
      id: 'student_list',
      label: 'Student Directory',
      description: 'View and manage student information with FERPA compliance',
      icon: <StudentIcon className="w-6 h-6" aria-hidden="true" />,
      route: STUDENT_ROUTES.STUDENT_LIST,
      permission: 'student.view',
      roles: [UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.DISTRICT_ADMIN],
      offlineSupported: true,
      category: 'student',
      priority: 9,
      educationalContext: {
        dataClassification: 'confidential',
        complianceRequired: true,
        auditTrail: true,
        ferpaProtected: true,
        coppaRestricted: false,
        emergencyAccess: false
      }
    },
    {
      id: 'student_enrollment',
      label: 'Student Enrollment',
      description: 'Enroll new students with comprehensive data collection',
      icon: <StudentIcon className="w-6 h-6" aria-hidden="true" />,
      route: STUDENT_ROUTES.STUDENT_ENROLLMENT,
      permission: 'student.create',
      roles: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN],
      offlineSupported: true,
      category: 'student',
      priority: 7,
      educationalContext: {
        dataClassification: 'restricted',
        complianceRequired: true,
        auditTrail: true,
        ferpaProtected: true,
        coppaRestricted: true,
        emergencyAccess: false
      }
    },

    // Attendance Management Actions
    {
      id: 'attendance_tracking',
      label: 'Take Attendance',
      description: 'Daily attendance tracking with real-time sync capability',
      icon: <AttendanceIcon className="w-6 h-6" aria-hidden="true" />,
      route: ATTENDANCE_ROUTES.ATTENDANCE_TRACKING,
      permission: 'attendance.manage',
      roles: [UserRole.TEACHER, UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN],
      offlineSupported: true,
      category: 'student',
      priority: 10,
      educationalContext: {
        dataClassification: 'internal',
        complianceRequired: true,
        auditTrail: true,
        ferpaProtected: true,
        coppaRestricted: false,
        emergencyAccess: false
      }
    },

    // Class Management Actions
    {
      id: 'class_roster',
      label: 'Class Roster',
      description: 'Manage class assignments and student rosters',
      icon: <CalendarIcon className="w-6 h-6" aria-hidden="true" />,
      route: CLASS_ROUTES.CLASS_LIST,
      permission: 'class.view',
      roles: [UserRole.TEACHER, UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN],
      offlineSupported: true,
      category: 'student',
      priority: 8,
      educationalContext: {
        dataClassification: 'internal',
        complianceRequired: true,
        auditTrail: false,
        ferpaProtected: true,
        coppaRestricted: false,
        emergencyAccess: false
      }
    },

    // Staff Management Actions
    {
      id: 'staff_directory',
      label: 'Staff Directory',
      description: 'View staff information and contact details',
      icon: <StaffIcon className="w-6 h-6" aria-hidden="true" />,
      route: STAFF_ROUTES.STAFF_DIRECTORY,
      permission: 'staff.view',
      roles: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN, UserRole.TEACHER],
      offlineSupported: true,
      category: 'staff',
      priority: 6,
      educationalContext: {
        dataClassification: 'internal',
        complianceRequired: false,
        auditTrail: false,
        ferpaProtected: false,
        coppaRestricted: false,
        emergencyAccess: true
      }
    },

    // Supply Management Actions
    {
      id: 'inventory_overview',
      label: 'Supply Inventory',
      description: 'Monitor supply levels and inventory status',
      icon: <SupplyIcon className="w-6 h-6" aria-hidden="true" />,
      route: SUPPLY_ROUTES.INVENTORY_OVERVIEW,
      permission: 'supply.view',
      roles: [UserRole.SUPPLY_OFFICER, UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN, UserRole.TEACHER],
      offlineSupported: true,
      category: 'supply',
      priority: 7,
      educationalContext: {
        dataClassification: 'internal',
        complianceRequired: false,
        auditTrail: true,
        ferpaProtected: false,
        coppaRestricted: false,
        emergencyAccess: false
      }
    },
    {
      id: 'supply_allocation',
      label: 'Supply Allocation',
      description: 'Allocate supplies to students and classrooms',
      icon: <SupplyIcon className="w-6 h-6" aria-hidden="true" />,
      route: SUPPLY_ROUTES.SUPPLY_ALLOCATION,
      permission: 'supply.allocate',
      roles: [UserRole.SUPPLY_OFFICER, UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN],
      offlineSupported: true,
      category: 'supply',
      priority: 8,
      educationalContext: {
        dataClassification: 'internal',
        complianceRequired: false,
        auditTrail: true,
        ferpaProtected: false,
        coppaRestricted: false,
        emergencyAccess: false
      }
    },

    // Infrastructure Management Actions
    {
      id: 'infrastructure_assessment',
      label: 'Facility Assessment',
      description: 'Document infrastructure conditions with photo capture',
      icon: <CameraIcon className="w-6 h-6" aria-hidden="true" />,
      route: INFRASTRUCTURE_ROUTES.CONDITION_ASSESSMENT,
      permission: 'infrastructure.assess',
      roles: [UserRole.SUPPLY_OFFICER, UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN],
      offlineSupported: true,
      category: 'infrastructure',
      priority: 5,
      educationalContext: {
        dataClassification: 'internal',
        complianceRequired: false,
        auditTrail: true,
        ferpaProtected: false,
        coppaRestricted: false,
        emergencyAccess: false
      }
    },

    // Reporting and Analytics Actions
    {
      id: 'report_dashboard',
      label: 'Reports Dashboard',
      description: 'Access educational reports and analytics',
      icon: <ReportsIcon className="w-6 h-6" aria-hidden="true" />,
      route: REPORT_ROUTES.REPORT_DASHBOARD,
      permission: 'report.view',
      roles: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN],
      offlineSupported: false,
      category: 'report',
      priority: 6,
      educationalContext: {
        dataClassification: 'internal',
        complianceRequired: true,
        auditTrail: false,
        ferpaProtected: true,
        coppaRestricted: false,
        emergencyAccess: false
      }
    },

    // Search and Discovery Actions
    {
      id: 'global_search',
      label: 'Search',
      description: 'Search across all educational data with permissions',
      icon: <SearchIcon className="w-6 h-6" aria-hidden="true" />,
      route: STUDENT_ROUTES.STUDENT_SEARCH,
      permission: 'search.global',
      roles: [UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER, UserRole.DISTRICT_ADMIN],
      offlineSupported: true,
      category: 'student',
      priority: 4,
      educationalContext: {
        dataClassification: 'internal',
        complianceRequired: true,
        auditTrail: false,
        ferpaProtected: true,
        coppaRestricted: false,
        emergencyAccess: false
      }
    }
  ];

  // Filter actions based on user role and permissions
  let roleFilteredActions = baseActions.filter(action => {
    // Check role authorization
    if (!action.roles.includes(userRole)) {
      return false;
    }

    // Apply offline capability filtering for PWA functionality
    if (isOffline && !action.offlineSupported) {
      return false;
    }

    return true;
  });

  // Prioritize actions based on educational workflow frequency and importance
  roleFilteredActions = roleFilteredActions.sort((a, b) => b.priority - a.priority);

  // Add educational context metadata for enhanced user experience
  roleFilteredActions = roleFilteredActions.map(action => ({
    ...action,
    educationalContext: {
      ...action.educationalContext,
      // Add user-specific context
      userRole: userRole,
      schoolId: user?.schoolId || null,
      classIds: user?.classIds || []
    }
  }));

  // Return filtered and prioritized quick action array
  return roleFilteredActions.slice(0, QUICK_ACTIONS_MAX_ITEMS);
}

/**
 * Determines educational context metadata for quick actions including compliance
 * requirements, audit needs, and data classification for proper handling.
 */
function getEducationalContextForAction(
  action: QuickAction,
  userRole: UserRole
): EducationalActionContext {
  // Analyze action target (student data, staff information, supply records, infrastructure)
  let dataClassification: EducationalActionContext['dataClassification'] = 'internal';
  let complianceRequired = false;
  let ferpaProtected = false;
  let coppaRestricted = false;

  // Determine FERPA/COPPA compliance requirements based on data access
  switch (action.category) {
    case 'student':
      dataClassification = 'confidential';
      complianceRequired = true;
      ferpaProtected = true;
      coppaRestricted = action.id === 'student_enrollment';
      break;
    case 'staff':
      dataClassification = userRole === UserRole.DISTRICT_ADMIN ? 'restricted' : 'internal';
      complianceRequired = false;
      ferpaProtected = false;
      coppaRestricted = false;
      break;
    case 'supply':
      dataClassification = 'internal';
      complianceRequired = false;
      ferpaProtected = false;
      coppaRestricted = false;
      break;
    case 'infrastructure':
      dataClassification = 'internal';
      complianceRequired = false;
      ferpaProtected = false;
      coppaRestricted = false;
      break;
    case 'report':
      dataClassification = 'confidential';
      complianceRequired = true;
      ferpaProtected = true;
      coppaRestricted = false;
      break;
  }

  // Set audit trail requirements for educational accountability
  const auditTrail = ['student_enrollment', 'supply_allocation', 'attendance_tracking'].includes(action.id);

  // Apply data classification levels and access restrictions
  const emergencyAccess = action.category === 'staff' || action.id === 'attendance_tracking';

  // Return comprehensive educational context for action handling
  return {
    dataClassification,
    complianceRequired,
    auditTrail,
    ferpaProtected,
    coppaRestricted,
    emergencyAccess
  };
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Comprehensive QuickActions Component with role-based filtering, offline-first
 * capabilities, educational design system integration, and accessibility compliance
 */
export const QuickActions: React.FC<QuickActionsProps> = ({
  maxActions = QUICK_ACTIONS_MAX_ITEMS,
  layout = 'grid',
  showActionLabels = true,
  compactMode = false,
  onActionClick,
  customActions,
  className,
  testId = 'quick-actions'
}) => {
  // Educational system hooks for role-based access and offline capabilities
  const {
    user,
    isAuthenticated,
    hasPermission,
    hasRole,
    canAccessStudent,
    canAllocateSupply,
    canAssessInfrastructure
  } = useAuth();

  const {
    isOffline,
    isOnline,
    syncStatus,
    isSyncing,
    needsSync,
    networkQuality
  } = useOfflineStatus({
    enableContinuousMonitoring: true,
    enableSyncCoordination: true,
    educationalContext: user ? {
      schoolId: user.schoolId || 'unknown',
      userRole: user.role,
      academicYear: new Date().getFullYear().toString(),
      classAssignments: user.classIds || [],
      permissions: user.permissions?.map(p => `${p.resource}.${p.action}`) || []
    } : undefined
  });

  // React Router navigation
  const navigate = useNavigate();

  // Component state for loading and interaction management
  const [isLoading, setIsLoading] = useState(false);
  const [actionStates, setActionStates] = useState<Record<string, boolean>>({});

  // Memoized quick actions based on user role and permissions
  const availableActions = useMemo(() => {
    if (!isAuthenticated || !user) {
      return [];
    }

    // Use custom actions if provided, otherwise determine role-based actions
    const actions = customActions || getQuickActionsForRole(user.role, user, isOffline);

    // Filter actions based on permissions and educational compliance
    return actions.filter(action => {
      // Check permission requirements
      if (action.permission && !hasPermission(action.permission.split('.')[0], action.permission.split('.')[1])) {
        return false;
      }

      // Check role requirements
      if (!hasRole(user.role)) {
        return false;
      }

      // Additional educational permission checks
      if (action.id === 'student_list' && !canAccessStudent('')) {
        return false;
      }

      if (action.id === 'supply_allocation' && !canAllocateSupply()) {
        return false;
      }

      if (action.id === 'infrastructure_assessment' && !canAssessInfrastructure()) {
        return false;
      }

      return true;
    }).slice(0, maxActions);
  }, [
    isAuthenticated,
    user,
    customActions,
    isOffline,
    maxActions,
    hasPermission,
    hasRole,
    canAccessStudent,
    canAllocateSupply,
    canAssessInfrastructure
  ]);

  // Handle quick action interactions with comprehensive validation
  const handleQuickActionClick = useCallback(async (
    action: QuickAction,
    event: React.MouseEvent<HTMLDivElement>
  ) => {
    if (!isAuthenticated || !user) {
      return;
    }

    try {
      // Validate user permissions for the requested quick action
      if (action.permission) {
        const [resource, actionType] = action.permission.split('.');
        if (!hasPermission(resource, actionType)) {
          throw new Error('Insufficient permissions for this action');
        }
      }

      // Check action availability in current offline/online state
      if (!isOnline && !action.offlineSupported) {
        throw new Error('This action requires an internet connection');
      }

      // Set loading state for visual feedback
      setActionStates(prev => ({ ...prev, [action.id]: true }));
      setIsLoading(true);

      // Apply educational compliance constraints and audit requirements
      const educationalContext = getEducationalContextForAction(action, user.role);

      // Execute action-specific logic (navigation, modal opening, data operations)
      if (action.onClick) {
        await action.onClick();
      } else {
        // Default navigation behavior
        navigate(action.route);
      }

      // Log action execution for audit trail and analytics
      if (educationalContext.auditTrail) {
        console.info('[QuickActions] Educational action executed:', {
          actionId: action.id,
          userId: user.id,
          userRole: user.role,
          schoolId: user.schoolId,
          timestamp: new Date().toISOString(),
          compliance: educationalContext.complianceRequired,
          ferpaProtected: educationalContext.ferpaProtected,
          offline: isOffline
        });
      }

      // Handle custom action click callback
      if (onActionClick) {
        onActionClick(action);
      }

    } catch (error) {
      // Manage error states with educational context-appropriate messaging
      await handleError(error as Error, {
        context: 'QuickActions.handleQuickActionClick',
        additionalInfo: {
          actionId: action.id,
          userId: user.id,
          userRole: user.role,
          isOffline,
          networkQuality
        },
        notifyUser: true,
        logError: true
      });
    } finally {
      // Update UI state based on action results and sync requirements
      setActionStates(prev => ({ ...prev, [action.id]: false }));
      setIsLoading(false);
    }
  }, [
    isAuthenticated,
    user,
    hasPermission,
    isOnline,
    navigate,
    onActionClick,
    isOffline,
    networkQuality
  ]);

  // Generate CSS classes for layout and accessibility
  const containerClasses = useMemo(() => {
    return clsx(
      'quick-actions',
      'w-full',
      {
        // Layout variants
        'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4': layout === 'grid',
        'flex flex-col space-y-2': layout === 'list',
        'flex overflow-x-auto space-x-4 pb-4': layout === 'carousel',
        
        // Compact mode adjustments
        'gap-2': compactMode && layout === 'grid',
        'space-y-1': compactMode && layout === 'list',
        'space-x-2': compactMode && layout === 'carousel',
        
        // Accessibility and focus management
        'focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-2': true,
        
        // Offline visual feedback
        'opacity-75': isOffline && needsSync,
        
        // Loading state
        'pointer-events-none': isLoading
      },
      className
    );
  }, [layout, compactMode, isOffline, needsSync, isLoading, className]);

  // Render individual quick action card
  const renderQuickActionCard = useCallback((action: QuickAction, index: number) => {
    const isActionLoading = actionStates[action.id] || false;
    const educationalContext = getEducationalContextForAction(action, user?.role || UserRole.TEACHER);

    return (
      <Card
        key={action.id}
        variant="interactive"
        size={compactMode ? "sm" : "md"}
        className={clsx(
          'quick-action-card',
          'transition-all duration-200',
          'hover:scale-105 active:scale-95',
          'cursor-pointer',
          `min-h-[${PWA_TOUCH_TARGET_SIZE}px]`,
          {
            'animate-pulse': isActionLoading,
            'opacity-50': !action.offlineSupported && isOffline,
          }
        )}
        style={{
          animationDelay: `${index * QUICK_ACTION_ANIMATION_DELAY}ms`
        }}
        onClick={(e) => handleQuickActionClick(action, e)}
        isLoading={isActionLoading}
        educationalContext={{
          contentType: action.category,
          userRole: user?.role || UserRole.TEACHER,
          dataClassification: educationalContext.dataClassification,
          complianceRequirements: educationalContext.complianceRequired ? ['FERPA'] : [],
          schoolLevel: 'elementary'
        }}
        syncStatus={syncStatus}
        showSyncIndicator={true}
        accessibilityLabel={`${action.label}: ${action.description}`}
        testId={`${testId}-${action.id}`}
      >
        <div className="flex flex-col items-center justify-center h-full p-4 space-y-3">
          {/* Icon with accessibility support */}
          <div 
            className="flex-shrink-0 p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20"
            aria-hidden="true"
          >
            {action.icon}
          </div>

          {/* Action label with conditional display */}
          {showActionLabels && (
            <div className="text-center">
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 line-clamp-1">
                {action.label}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mt-1">
                {action.description}
              </p>
            </div>
          )}

          {/* Status indicators */}
          <div className="flex items-center space-x-2">
            {/* Offline support indicator */}
            {isOffline && action.offlineSupported && (
              <span 
                className="inline-block w-2 h-2 bg-green-500 rounded-full"
                title="Available offline"
                aria-label="Available offline"
              />
            )}

            {/* Compliance indicator */}
            {educationalContext.ferpaProtected && (
              <span 
                className="inline-block w-2 h-2 bg-blue-500 rounded-full"
                title="FERPA protected data"
                aria-label="FERPA protected data"
              />
            )}

            {/* Loading spinner for individual actions */}
            {isActionLoading && (
              <LoadingSpinner
                size="xs"
                color="current"
                variant="spinning"
                aria-label={`Loading ${action.label}`}
              />
            )}
          </div>
        </div>
      </Card>
    );
  }, [
    actionStates,
    user?.role,
    compactMode,
    isOffline,
    syncStatus,
    showActionLabels,
    testId,
    handleQuickActionClick
  ]);

  // Show loading state during initialization
  if (!isAuthenticated || isLoading) {
    return (
      <div 
        className="flex items-center justify-center min-h-[200px]"
        data-testid={`${testId}-loading`}
      >
        <LoadingSpinner
          size="lg"
          color="primary"
          variant="spinning"
          educationalContext="dashboard"
          userRole={user?.role}
          syncAware={true}
        />
      </div>
    );
  }

  // Show empty state if no actions available
  if (availableActions.length === 0) {
    return (
      <div 
        className="text-center py-8"
        data-testid={`${testId}-empty`}
      >
        <DashboardIcon className="w-12 h-12 mx-auto text-gray-400 mb-4" aria-hidden="true" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
          No Quick Actions Available
        </h3>
        <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
          {isOffline 
            ? 'Some actions are not available offline. Connect to the internet to access all features.'
            : 'Contact your administrator to configure quick actions for your role.'
          }
        </p>
      </div>
    );
  }

  // Main component render
  return (
    <div 
      className={containerClasses}
      data-testid={testId}
      role="region"
      aria-label="Quick Actions"
      aria-describedby={`${testId}-description`}
    >
      {/* Screen reader description */}
      <div 
        id={`${testId}-description`} 
        className="sr-only"
      >
        Educational quick actions for {user?.role}. 
        {availableActions.length} actions available. 
        {isOffline ? 'Currently working offline.' : 'Connected to network.'}
      </div>

      {/* Render quick action cards */}
      {availableActions.map((action, index) => 
        renderQuickActionCard(action, index)
      )}

      {/* Network status indicator */}
      {(isOffline || isSyncing) && (
        <div className="col-span-full mt-4 p-3 rounded-lg bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800">
          <div className="flex items-center space-x-2">
            {isSyncing ? (
              <>
                <LoadingSpinner size="xs" color="orange" />
                <span className="text-sm text-orange-700 dark:text-orange-300">
                  Syncing educational data...
                </span>
              </>
            ) : (
              <span className="text-sm text-orange-700 dark:text-orange-300">
                Working offline • {availableActions.filter(a => a.offlineSupported).length} actions available
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Set display name for debugging
QuickActions.displayName = 'QuickActions';

// =============================================================================
// EXPORTS
// =============================================================================

export type {
  QuickActionsProps,
  QuickAction,
  EducationalActionContext,
  QuickActionLayout,
  QuickActionCategory
};

export default QuickActions;