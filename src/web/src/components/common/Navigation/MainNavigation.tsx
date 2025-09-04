/**
 * Comprehensive main navigation component for the School Management System PWA implementing 
 * role-based navigation, offline-first functionality, and educational workflow optimization. 
 * Features responsive design, accessibility compliance (WCAG 2.1 AA), touch-friendly interactions, 
 * and seamless integration with authentication, permissions, and sync status. Supports hierarchical 
 * navigation structure for District Admin, Principal, Teacher, and Supply Officer roles with 
 * educational iconography and progressive enhancement.
 * 
 * @fileoverview Main navigation component with educational context and PWA optimization
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// =============================================================================
// IMPORTS AND DEPENDENCIES
// =============================================================================

// React core imports for component development and JSX - v18.2.0
import React, { useState, useEffect, useCallback, useMemo } from 'react';

// React Router for client-side navigation without page refresh - v6.8.0
import { Link, useLocation, useNavigate } from 'react-router-dom';

// Conditional CSS class concatenation for responsive styling - v2.0.0
import clsx from 'clsx';

// Authentication hook for role-based navigation filtering and permission validation
import { useAuth } from '../../../hooks/useAuth';

// Offline status hook for PWA sync indicators and network state awareness
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';

// Notification hook for displaying unread count badges in navigation items
import { useNotifications } from '../../../hooks/useNotifications';

// Navigation structure configuration for hierarchical educational workflow organization
import { 
  NAVIGATION_MENU_STRUCTURE,
  ROLE_ROUTE_MAP,
  buildNavigationMenuStructure,
  getDefaultRouteForRole,
  isRouteAccessible
} from '../../../constants/routes';

// Educational role enumeration for role-based navigation access control
import { UserRole } from '../../../types/auth';

// Educational icon components with accessibility support and 24px standard sizing
import {
  DashboardIcon,
  StudentIcon,
  StaffIcon,
  SupplyIcon,
  InfrastructureIcon,
  AttendanceIcon,
  ReportsIcon,
  SettingsIcon,
  OfflineIcon,
  SyncIcon,
  NotificationIcon,
  IconLibrary
} from '../../../assets/icons';

// =============================================================================
// GLOBAL CONSTANTS FOR NAVIGATION COMPONENT
// =============================================================================

/** Pixel breakpoint for mobile/desktop navigation layout switching */
const MOBILE_BREAKPOINT = 768;

/** Pixel breakpoint for tablet/desktop navigation optimization */
const TABLET_BREAKPOINT = 1024;

/** Animation duration in milliseconds for navigation transitions */
const NAVIGATION_ANIMATION_DURATION = 300;

/** Minimum touch target size in pixels for accessibility compliance */
const TOUCH_TARGET_SIZE = 44;

/** Maximum notification count to display before showing 99+ indicator */
const BADGE_MAX_COUNT = 99;

// =============================================================================
// TYPE DEFINITIONS FOR NAVIGATION COMPONENT
// =============================================================================

/**
 * Navigation item interface for individual navigation elements with educational context
 * and comprehensive accessibility and permission support
 */
export interface NavigationItem {
  /** Unique identifier for navigation item */
  id: string;
  /** Display label for navigation item with educational context */
  label: string;
  /** Route path for client-side navigation */
  route: string;
  /** Icon component for visual navigation enhancement */
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  /** Required roles for access control and RBAC enforcement */
  requiredRoles: UserRole[];
  /** Required permissions for granular access control */
  requiredPermissions: string[];
  /** Optional notification badge count for real-time updates */
  badgeCount?: number;
  /** Whether this is an external link requiring special handling */
  isExternal?: boolean;
  /** Whether this navigation item supports offline functionality */
  offlineSupported?: boolean;
  /** ARIA label for screen reader accessibility */
  ariaLabel?: string;
  /** Additional metadata for educational workflow optimization */
  metadata?: {
    /** Educational context for workflow optimization */
    educationalContext?: string;
    /** Priority level for navigation ordering */
    priority?: number;
    /** Whether this item requires special attention */
    highlighted?: boolean;
  };
}

/**
 * Navigation section interface for hierarchical educational navigation organization
 * with role-based access control and collapsible functionality
 */
export interface NavigationSection {
  /** Unique identifier for navigation section */
  id: string;
  /** Section title for educational workflow organization */
  title: string;
  /** Array of navigation items within this section */
  items: NavigationItem[];
  /** Required roles for section access control */
  requiredRoles: UserRole[];
  /** Whether section can be collapsed for space optimization */
  collapsible?: boolean;
  /** Display priority for section ordering */
  priority?: number;
  /** Icon for section header visual enhancement */
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  /** Educational context for section grouping */
  educationalContext?: string;
}

/**
 * Badge information interface for notification display with educational priority levels
 * and comprehensive styling and accessibility support
 */
export interface BadgeInfo {
  /** Numeric count for badge display */
  count: number;
  /** Formatted display text for accessibility */
  displayText: string;
  /** Color scheme for priority-based styling */
  color: string;
  /** Priority level for educational context */
  priority: 'low' | 'medium' | 'high' | 'urgent';
  /** ARIA attributes for screen reader support */
  ariaAttributes?: {
    label: string;
    role: string;
  };
}

/**
 * Main navigation component props interface for configuration and customization
 * with comprehensive options for educational environments
 */
export interface MainNavigationProps {
  /** Layout variant for different display contexts */
  variant?: 'sidebar' | 'header' | 'mobile';
  /** Whether navigation is collapsed for space optimization */
  isCollapsed?: boolean;
  /** Callback for navigation item click events with educational context */
  onItemClick?: (item: NavigationItem) => void;
  /** Whether to show offline status indicator for PWA functionality */
  showOfflineIndicator?: boolean;
  /** Whether to show user profile section in navigation */
  showUserProfile?: boolean;
  /** Additional CSS classes for styling customization */
  className?: string;
  /** ARIA attributes for accessibility compliance */
  'aria-label'?: string;
  /** Whether to enable keyboard navigation shortcuts */
  enableKeyboardNavigation?: boolean;
  /** Custom theme for educational branding */
  theme?: 'light' | 'dark' | 'educational';
}

// =============================================================================
// UTILITY FUNCTIONS FOR NAVIGATION LOGIC
// =============================================================================

/**
 * Filters navigation items based on user role and permissions for educational RBAC implementation
 * with comprehensive permission checking and educational context constraints
 * 
 * @param sections - Array of navigation sections to filter
 * @param userRole - Current user's educational role
 * @param hasPermission - Permission checking function from auth context
 * @returns Filtered navigation sections accessible to the current user role
 */
const filterNavigationByRole = (
  sections: NavigationSection[],
  userRole: UserRole,
  hasPermission: (resource: string, action: string) => boolean
): NavigationSection[] => {
  return sections
    .filter(section => {
      // Check section access requirements against user role
      if (section.requiredRoles.length === 0) return true;
      return section.requiredRoles.includes(userRole);
    })
    .map(section => ({
      ...section,
      items: section.items.filter(item => {
        // Check individual navigation item permissions
        if (item.requiredRoles.length > 0 && !item.requiredRoles.includes(userRole)) {
          return false;
        }

        // Validate specific permissions for each navigation item
        for (const permission of item.requiredPermissions) {
          const [resource, action] = permission.split('.');
          if (!hasPermission(resource, action)) {
            return false;
          }
        }

        return true;
      })
    }))
    .filter(section => section.items.length > 0); // Remove empty sections after filtering items
};

/**
 * Determines the currently active navigation item based on current route and educational context
 * with comprehensive route matching and nested route support
 * 
 * @param pathname - Current route pathname from React Router
 * @param navigationSections - Available navigation sections
 * @returns ID of active navigation item or null if no match found
 */
const getActiveNavigationItem = (
  pathname: string,
  navigationSections: NavigationSection[]
): string | null => {
  // Iterate through navigation sections and items
  for (const section of navigationSections) {
    for (const item of section.items) {
      // Handle exact route matching
      if (item.route === pathname) {
        return item.id;
      }

      // Handle nested route matching for sub-pages
      if (pathname.startsWith(item.route + '/') && item.route !== '/') {
        return item.id;
      }

      // Apply educational workflow context matching for dashboard variations
      if (item.id === 'dashboard' && pathname === '/') {
        return item.id;
      }
    }
  }

  return null;
};

/**
 * Formats notification count for display in navigation badges with educational context
 * and priority-based styling for different types of educational notifications
 * 
 * @param count - Unread notification count
 * @param type - Type of notification (attendance, parent-communication, system)
 * @returns Formatted badge information with display text and styling
 */
const formatNotificationBadge = (
  count: number,
  type: string = 'general'
): BadgeInfo => {
  // Apply maximum count threshold (99+)
  const displayCount = count > BADGE_MAX_COUNT ? BADGE_MAX_COUNT : count;
  const displayText = count > BADGE_MAX_COUNT ? '99+' : count.toString();

  // Determine badge color based on notification priority and educational context
  let color = 'bg-blue-500'; // Default color
  let priority: BadgeInfo['priority'] = 'medium';

  switch (type) {
    case 'emergency':
      color = 'bg-red-500';
      priority = 'urgent';
      break;
    case 'attendance':
      color = 'bg-orange-500';
      priority = 'high';
      break;
    case 'parent-communication':
      color = 'bg-purple-500';
      priority = 'medium';
      break;
    case 'system':
      color = 'bg-gray-500';
      priority = 'low';
      break;
    default:
      color = 'bg-blue-500';
      priority = 'medium';
  }

  return {
    count: displayCount,
    displayText,
    color,
    priority,
    ariaAttributes: {
      label: `${count} unread ${type} notifications`,
      role: 'status'
    }
  };
};

// =============================================================================
// MAIN NAVIGATION COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Primary navigation component for School Management System PWA with role-based access,
 * offline support, and educational workflow optimization providing comprehensive navigation
 * management with accessibility compliance and progressive enhancement
 */
export const MainNavigation = React.memo<MainNavigationProps>(({
  variant = 'sidebar',
  isCollapsed = false,
  onItemClick,
  showOfflineIndicator = true,
  showUserProfile = true,
  className,
  'aria-label': ariaLabel = 'Main navigation',
  enableKeyboardNavigation = true,
  theme = 'educational'
}) => {
  // =============================================================================
  // HOOK INITIALIZATION AND STATE MANAGEMENT
  // =============================================================================

  // Authentication context for role-based navigation and permissions
  const { user, isAuthenticated, hasRole, checkPermission, logout } = useAuth();

  // Offline status for PWA sync indicators and network awareness
  const { isOffline, syncStatus, lastSyncTime } = useOfflineStatus();

  // Notification management for unread count badges
  const { unreadCount, hasUnreadNotifications } = useNotifications();

  // React Router hooks for navigation state and programmatic navigation
  const location = useLocation();
  const navigate = useNavigate();

  // Local state management for responsive design and interaction
  const [isMobile, setIsMobile] = useState<boolean>(window.innerWidth < MOBILE_BREAKPOINT);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());

  // =============================================================================
  // MEMOIZED COMPUTED VALUES FOR PERFORMANCE OPTIMIZATION
  // =============================================================================

  // Filter navigation sections based on current user role and permissions
  const filteredNavigation = useMemo(() => {
    if (!isAuthenticated || !user) return [];

    // Build navigation structure based on user role and permissions
    const navigationStructure = buildNavigationMenuStructure(user.role, checkPermission);
    
    // Apply role-based filtering with permission validation
    return filterNavigationByRole(
      navigationStructure.primaryNavigation,
      user.role,
      checkPermission
    );
  }, [user, isAuthenticated, checkPermission]);

  // Determine currently active navigation item for highlighting
  const activeItem = useMemo(() => {
    return getActiveNavigationItem(location.pathname, filteredNavigation);
  }, [location.pathname, filteredNavigation]);

  // Format notification badge with educational context
  const notificationBadge = useMemo(() => {
    if (!hasUnreadNotifications) return null;
    return formatNotificationBadge(unreadCount, 'general');
  }, [unreadCount, hasUnreadNotifications]);

  // =============================================================================
  // EVENT HANDLERS AND CALLBACK FUNCTIONS
  // =============================================================================

  // Handle navigation item clicks with analytics tracking and accessibility
  const handleNavigationClick = useCallback((
    item: NavigationItem,
    event: React.MouseEvent<HTMLAnchorElement>
  ) => {
    // Check user permissions before navigation
    const hasRequiredRole = item.requiredRoles.length === 0 || 
                           (user && item.requiredRoles.includes(user.role));
    
    if (!hasRequiredRole) {
      event.preventDefault();
      console.warn(`Access denied: User lacks required role for ${item.label}`);
      return;
    }

    // Validate specific permissions
    for (const permission of item.requiredPermissions) {
      const [resource, action] = permission.split('.');
      if (!checkPermission(resource, action)) {
        event.preventDefault();
        console.warn(`Access denied: User lacks permission ${permission} for ${item.label}`);
        return;
      }
    }

    // Close mobile menu if on mobile device
    if (isMobile && isMobileMenuOpen) {
      setIsMobileMenuOpen(false);
    }

    // Handle external links with special processing
    if (item.isExternal) {
      // External links would open in new window/tab
      window.open(item.route, '_blank', 'noopener,noreferrer');
      event.preventDefault();
      return;
    }

    // Trigger custom navigation callback if provided
    onItemClick?.(item);

    // For programmatic navigation, let React Router handle the routing naturally
  }, [user, checkPermission, isMobile, isMobileMenuOpen, onItemClick]);

  // Handle keyboard navigation for accessibility compliance
  const handleKeyboardNavigation = useCallback((
    event: React.KeyboardEvent<HTMLElement>,
    items: NavigationItem[]
  ) => {
    const currentIndex = items.findIndex(item => item.id === activeItem);
    let nextIndex = currentIndex;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
        break;
      case 'ArrowUp':
        event.preventDefault();
        nextIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
        break;
      case 'Home':
        event.preventDefault();
        nextIndex = 0;
        break;
      case 'End':
        event.preventDefault();
        nextIndex = items.length - 1;
        break;
      case 'Escape':
        if (isMobileMenuOpen) {
          setIsMobileMenuOpen(false);
        }
        return;
      default:
        return;
    }

    // Focus the next navigation item
    const nextItem = items[nextIndex];
    if (nextItem) {
      const element = document.getElementById(`nav-item-${nextItem.id}`);
      element?.focus();
    }
  }, [activeItem, isMobileMenuOpen]);

  // Handle logout with confirmation and cleanup
  const handleLogout = useCallback(async () => {
    try {
      const confirmLogout = window.confirm('Are you sure you want to logout?');
      if (confirmLogout) {
        await logout();
        navigate('/login');
      }
    } catch (error) {
      console.error('Logout failed:', error);
    }
  }, [logout, navigate]);

  // Toggle section collapse state
  const toggleSectionCollapse = useCallback((sectionId: string) => {
    setCollapsedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  }, []);

  // =============================================================================
  // RESPONSIVE DESIGN EFFECT HOOKS
  // =============================================================================

  // Handle responsive breakpoint detection and cleanup
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
      
      // Close mobile menu when switching to desktop
      if (window.innerWidth >= MOBILE_BREAKPOINT && isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isMobileMenuOpen]);

  // =============================================================================
  // RENDER HELPER FUNCTIONS FOR COMPONENT COMPOSITION
  // =============================================================================

  // Render individual navigation item with icon, label, badge, and accessibility features
  const renderNavigationItem = useCallback((item: NavigationItem, isActive: boolean) => {
    const IconComponent = item.icon;
    const badgeInfo = item.badgeCount ? formatNotificationBadge(item.badgeCount, 'general') : null;

    return (
      <Link
        key={item.id}
        id={`nav-item-${item.id}`}
        to={item.route}
        onClick={(event) => handleNavigationClick(item, event)}
        className={clsx(
          // Base styling for navigation items
          'group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-all duration-200',
          'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500',
          // Touch-friendly sizing for mobile accessibility
          `min-h-[${TOUCH_TARGET_SIZE}px]`,
          // Active state styling with educational theme
          isActive
            ? 'bg-blue-100 text-blue-900 border-r-2 border-blue-500'
            : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900',
          // Collapsed sidebar considerations
          isCollapsed && variant === 'sidebar' ? 'justify-center px-2' : '',
          // Mobile-specific styling adjustments
          isMobile ? 'py-3' : '',
          className
        )}
        aria-current={isActive ? 'page' : undefined}
        aria-label={item.ariaLabel || `Navigate to ${item.label}`}
        tabIndex={0}
      >
        {/* Navigation item icon with accessibility attributes */}
        <IconComponent
          className={clsx(
            'w-5 h-5 flex-shrink-0',
            isActive ? 'text-blue-600' : 'text-gray-400 group-hover:text-gray-500',
            isCollapsed && variant === 'sidebar' ? '' : 'mr-3'
          )}
          aria-hidden="true"
        />
        
        {/* Navigation item label with conditional display for collapsed sidebar */}
        {(!isCollapsed || variant !== 'sidebar') && (
          <span className="flex-1 truncate">
            {item.label}
          </span>
        )}

        {/* Notification badge with educational priority styling */}
        {badgeInfo && (!isCollapsed || variant !== 'sidebar') && (
          <span
            className={clsx(
              'ml-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold rounded-full',
              badgeInfo.color,
              'text-white min-w-[18px] h-[18px]'
            )}
            aria-label={badgeInfo.ariaAttributes?.label}
            role={badgeInfo.ariaAttributes?.role}
          >
            {badgeInfo.displayText}
          </span>
        )}

        {/* Offline support indicator for PWA functionality */}
        {item.offlineSupported && isOffline && (
          <OfflineIcon
            className="w-3 h-3 ml-1 text-green-500"
            aria-label="Available offline"
          />
        )}
      </Link>
    );
  }, [handleNavigationClick, isCollapsed, variant, isMobile, className, isOffline]);

  // Render navigation section with educational context and accessibility features
  const renderNavigationSection = useCallback((section: NavigationSection, index: number) => {
    const isCollapsed = collapsedSections.has(section.id);
    const SectionIcon = section.icon;

    return (
      <div key={section.id} className="mb-6">
        {/* Section header with educational context */}
        <div className="flex items-center justify-between mb-3">
          <h3
            className={clsx(
              'text-xs font-semibold text-gray-500 uppercase tracking-wider',
              'flex items-center'
            )}
            id={`section-${section.id}`}
          >
            {SectionIcon && (
              <SectionIcon className="w-4 h-4 mr-2" aria-hidden="true" />
            )}
            {variant !== 'sidebar' || !isCollapsed ? section.title : ''}
          </h3>
          
          {/* Collapsible section toggle button */}
          {section.collapsible && (
            <button
              type="button"
              onClick={() => toggleSectionCollapse(section.id)}
              className="p-1 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
              aria-expanded={!isCollapsed}
              aria-controls={`section-items-${section.id}`}
              aria-label={`${isCollapsed ? 'Expand' : 'Collapse'} ${section.title} section`}
            >
              <svg
                className={clsx('w-4 h-4 transition-transform', isCollapsed ? 'rotate-180' : '')}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          )}
        </div>

        {/* Section navigation items with accessibility grouping */}
        <nav
          id={`section-items-${section.id}`}
          role="group"
          aria-labelledby={`section-${section.id}`}
          className={clsx(
            'space-y-1',
            isCollapsed && section.collapsible ? 'hidden' : ''
          )}
          onKeyDown={enableKeyboardNavigation ? (e) => handleKeyboardNavigation(e, section.items) : undefined}
        >
          {section.items.map(item => 
            renderNavigationItem(item, activeItem === item.id)
          )}
        </nav>
      </div>
    );
  }, [collapsedSections, variant, isCollapsed, toggleSectionCollapse, renderNavigationItem, activeItem, enableKeyboardNavigation, handleKeyboardNavigation]);

  // Render PWA offline status indicator with sync information
  const renderOfflineIndicator = useCallback(() => {
    if (!showOfflineIndicator || !isOffline) return null;

    return (
      <div
        className="flex items-center px-3 py-2 mb-4 bg-yellow-50 border border-yellow-200 rounded-md"
        role="status"
        aria-live="polite"
      >
        <OfflineIcon className="w-4 h-4 mr-2 text-yellow-600" aria-hidden="true" />
        <div className="flex-1">
          <p className="text-xs font-medium text-yellow-800">
            Working Offline
          </p>
          {syncStatus === 'syncing' && (
            <p className="text-xs text-yellow-600">
              <SyncIcon className="w-3 h-3 inline mr-1 animate-spin" aria-hidden="true" />
              Syncing...
            </p>
          )}
          {lastSyncTime && (
            <p className="text-xs text-yellow-600">
              Last sync: {lastSyncTime.toLocaleTimeString()}
            </p>
          )}
        </div>
      </div>
    );
  }, [showOfflineIndicator, isOffline, syncStatus, lastSyncTime]);

  // Render user profile section with educational role information
  const renderUserProfile = useCallback(() => {
    if (!showUserProfile || !user) return null;

    return (
      <div className="mt-auto pt-4 border-t border-gray-200">
        <div className="flex items-center px-3 py-2">
          {/* User avatar with educational role indicator */}
          <div className="flex-shrink-0">
            <div
              className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center"
              role="img"
              aria-label={`User avatar for ${user.name}`}
            >
              <span className="text-sm font-medium text-blue-600">
                {user.name?.charAt(0)?.toUpperCase() || 'U'}
              </span>
            </div>
          </div>

          {/* User information with role badge */}
          {(!isCollapsed || variant !== 'sidebar') && (
            <div className="ml-3 flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-700 truncate">
                {user.name}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {user.role.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}
              </p>
            </div>
          )}

          {/* Logout button */}
          {(!isCollapsed || variant !== 'sidebar') && (
            <button
              type="button"
              onClick={handleLogout}
              className="ml-2 p-1 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
              aria-label="Logout"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          )}
        </div>
      </div>
    );
  }, [showUserProfile, user, isCollapsed, variant, handleLogout]);

  // Render mobile menu overlay with educational styling
  const renderMobileMenu = useCallback((isOpen: boolean) => {
    if (!isMobile || !isOpen) return null;

    return (
      <>
        {/* Mobile menu backdrop */}
        <div
          className="fixed inset-0 bg-gray-600 bg-opacity-75 z-20"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />

        {/* Mobile menu panel */}
        <div
          className={clsx(
            'fixed inset-y-0 left-0 flex flex-col w-64 bg-white shadow-xl z-30',
            'transform transition-transform duration-300 ease-in-out',
            isOpen ? 'translate-x-0' : '-translate-x-full'
          )}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          {/* Mobile menu header */}
          <div className="flex items-center justify-between h-16 px-4 bg-blue-600">
            <h2 className="text-lg font-semibold text-white">
              School Management
            </h2>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-2 text-blue-200 hover:text-white focus:outline-none focus:ring-2 focus:ring-white rounded"
              aria-label="Close mobile menu"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Mobile menu content */}
          <div className="flex-1 overflow-y-auto p-4">
            {renderOfflineIndicator()}
            {filteredNavigation.map((section, index) => renderNavigationSection(section, index))}
          </div>

          {/* Mobile menu footer */}
          {renderUserProfile()}
        </div>
      </>
    );
  }, [isMobile, filteredNavigation, renderOfflineIndicator, renderNavigationSection, renderUserProfile]);

  // =============================================================================
  // MAIN COMPONENT RENDER
  // =============================================================================

  // Return early if user is not authenticated
  if (!isAuthenticated || !user) {
    return null;
  }

  // Mobile navigation toggle button
  if (isMobile && variant === 'sidebar') {
    return (
      <>
        {/* Mobile navigation toggle button */}
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(true)}
          className={clsx(
            'fixed top-4 left-4 z-40 p-2 bg-blue-600 text-white rounded-md shadow-lg',
            'hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500',
            `min-w-[${TOUCH_TARGET_SIZE}px] min-h-[${TOUCH_TARGET_SIZE}px]`,
            'flex items-center justify-center'
          )}
          aria-label="Open navigation menu"
          aria-expanded={isMobileMenuOpen}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          
          {/* Notification badge on mobile toggle */}
          {notificationBadge && (
            <span
              className={clsx(
                'absolute -top-1 -right-1 inline-flex items-center justify-center',
                'px-1.5 py-0.5 text-xs font-bold rounded-full',
                notificationBadge.color,
                'text-white min-w-[16px] h-[16px]'
              )}
              aria-label={notificationBadge.ariaAttributes?.label}
            >
              {notificationBadge.displayText}
            </span>
          )}
        </button>

        {/* Mobile menu overlay */}
        {renderMobileMenu(isMobileMenuOpen)}
      </>
    );
  }

  // Main navigation component render
  return (
    <nav
      className={clsx(
        'bg-white shadow-sm border-r border-gray-200',
        // Sidebar variant styling
        variant === 'sidebar' && !isMobile && [
          'fixed inset-y-0 left-0 z-10 flex flex-col',
          isCollapsed ? 'w-16' : 'w-64',
          'transition-all duration-300 ease-in-out'
        ],
        // Header variant styling
        variant === 'header' && [
          'flex items-center justify-between px-4 py-2',
          'border-b border-gray-200'
        ],
        // Theme-based styling
        theme === 'educational' && 'bg-gradient-to-b from-blue-50 to-white',
        className
      )}
      role="navigation"
      aria-label={ariaLabel}
    >
      {/* Navigation header for sidebar variant */}
      {variant === 'sidebar' && !isMobile && (
        <div className="flex items-center h-16 px-4 bg-blue-600">
          {!isCollapsed && (
            <>
              <h1 className="text-lg font-semibold text-white truncate">
                School Management
              </h1>
              {notificationBadge && (
                <span
                  className={clsx(
                    'ml-2 inline-flex items-center justify-center px-2 py-1',
                    'text-xs font-bold rounded-full',
                    notificationBadge.color.replace('bg-', 'bg-opacity-80 bg-'),
                    'text-white min-w-[18px] h-[18px]'
                  )}
                  aria-label={notificationBadge.ariaAttributes?.label}
                >
                  {notificationBadge.displayText}
                </span>
              )}
            </>
          )}
          
          {/* Collapse toggle button for sidebar */}
          <button
            type="button"
            onClick={() => {/* Toggle collapse state - would be managed by parent */}}
            className={clsx(
              'p-2 text-blue-200 hover:text-white rounded',
              'focus:outline-none focus:ring-2 focus:ring-white',
              isCollapsed ? 'mx-auto' : 'ml-auto'
            )}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <svg
              className={clsx('w-4 h-4 transition-transform', isCollapsed ? 'rotate-180' : '')}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        </div>
      )}

      {/* Main navigation content */}
      <div
        className={clsx(
          'flex-1 overflow-y-auto',
          variant === 'sidebar' ? 'p-4' : 'flex items-center space-x-4'
        )}
      >
        {/* Offline indicator for PWA functionality */}
        {variant === 'sidebar' && renderOfflineIndicator()}

        {/* Navigation sections */}
        {variant === 'sidebar' ? (
          filteredNavigation.map((section, index) => renderNavigationSection(section, index))
        ) : (
          <div className="flex items-center space-x-4">
            {filteredNavigation.flatMap(section => section.items).map(item =>
              renderNavigationItem(item, activeItem === item.id)
            )}
          </div>
        )}
      </div>

      {/* User profile section for sidebar variant */}
      {variant === 'sidebar' && !isMobile && renderUserProfile()}
    </nav>
  );
});

// Set display name for debugging and development tools
MainNavigation.displayName = 'MainNavigation';

// =============================================================================
// EXPORT STATEMENTS
// =============================================================================

export default MainNavigation;
export type {
  MainNavigationProps,
  NavigationItem,
  NavigationSection,
  BadgeInfo
};