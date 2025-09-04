// School Management System PWA - Sidebar Navigation Component
// Version: 1.0.0
// Role-based sidebar navigation with offline-first functionality and educational accessibility compliance

import React, { useState, useEffect, useCallback, useMemo } from 'react'; // ^18.2.0
import { useLocation } from 'react-router-dom'; // ^6.8.0
import clsx from 'clsx'; // ^2.0.0

// Internal component imports
import { MainNavigation } from '../Navigation/MainNavigation';
import { OfflineIndicator } from '../Notifications/OfflineIndicator';
import { SyncStatus } from '../Notifications/SyncStatus';

// Hook imports for PWA functionality
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';

// Type imports for educational role-based access control
import { UserRole } from '../../../types/auth';
import { 
  NAVIGATION_MENU_STRUCTURE, 
  buildNavigationMenuStructure,
  getActiveNavigationItem 
} from '../../../constants/routes';

// Global constants for sidebar dimensions and behavior
const SIDEBAR_WIDTH_COLLAPSED = 64; // Collapsed sidebar width in pixels for icon-only navigation
const SIDEBAR_WIDTH_EXPANDED = 256; // Expanded sidebar width in pixels for full navigation display
const MOBILE_BREAKPOINT = 768; // Pixel breakpoint for mobile sidebar behavior switching
const SIDEBAR_TRANSITION_DURATION = 300; // Animation duration in milliseconds for sidebar expand/collapse
const NAVIGATION_ITEM_HEIGHT = 48; // Height of navigation items in pixels for consistent spacing
const SIDEBAR_HEADER_HEIGHT = 64; // Height of sidebar header area in pixels

// ===============================================
// TYPE DEFINITIONS
// ===============================================

interface SidebarProps {
  isCollapsed?: boolean; // Whether sidebar should be in collapsed state showing only icons
  onToggle?: (collapsed: boolean) => void; // Callback function called when sidebar collapse state changes
  className?: string; // Optional CSS classes for sidebar customization and theming
  variant?: SidebarVariant; // Sidebar display variant for different responsive contexts
  showUserProfile?: boolean; // Whether to display user profile section in sidebar header
  showOfflineIndicator?: boolean; // Whether to display offline/sync status indicators
  onNavigationItemClick?: (itemId: string, item: NavigationItem, event: React.MouseEvent) => void; // Callback for navigation item click events with analytics
}

type SidebarVariant = 'default' | 'mobile' | 'compact';

interface NavigationState {
  isCollapsed: boolean; // Current collapsed state of the sidebar
  activeItemId: string | null; // Currently active navigation item identifier
  isMobile: boolean; // Whether current viewport is mobile size
  filteredNavigation: NavigationSection[]; // Navigation sections filtered by user role
  isKeyboardNavigating: boolean; // Whether user is navigating with keyboard
}

interface SidebarAccessibilityConfig {
  enableKeyboardNavigation: boolean; // Whether to enable keyboard navigation support
  announceNavigationChanges: boolean; // Whether to announce navigation changes to screen readers
  highContrastMode: boolean; // Whether to apply high contrast styling for accessibility
  reducedMotion: boolean; // Whether to reduce animations for motion sensitivity
  ariaLabel: string; // ARIA label for sidebar landmark identification
}

interface NavigationSection {
  id: string;
  title: string;
  routes: NavigationItem[];
  requiredRole?: UserRole;
  collapsed?: boolean;
}

interface NavigationItem {
  id: string;
  title: string;
  route: string;
  icon?: string;
  badge?: string;
  offlineSupported: boolean;
  requiredPermissions?: string[];
}

// ===============================================
// MAIN SIDEBAR COMPONENT
// ===============================================

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed: propIsCollapsed = false,
  onToggle,
  className,
  variant = 'default',
  showUserProfile = true,
  showOfflineIndicator = true,
  onNavigationItemClick
}) => {
  // ===============================================
  // HOOKS AND STATE MANAGEMENT
  // ===============================================

  // Authentication context for role-based navigation filtering
  const { user, isAuthenticated, hasRole, logout } = useAuth();
  
  // Theme context for educational design system application
  const { currentTheme, toggleDarkMode } = useTheme();
  
  // Offline status monitoring for PWA functionality
  const { isOffline, syncStatus, lastSyncTime } = useOfflineStatus();
  
  // Current route detection for active navigation highlighting
  const location = useLocation();

  // Internal navigation state management
  const [navigationState, setNavigationState] = useState<NavigationState>({
    isCollapsed: propIsCollapsed,
    activeItemId: null,
    isMobile: false,
    filteredNavigation: [],
    isKeyboardNavigating: false
  });

  // ===============================================
  // RESPONSIVE BREAKPOINT DETECTION
  // ===============================================

  useEffect(() => {
    const checkMobileBreakpoint = () => {
      const isMobile = window.innerWidth < MOBILE_BREAKPOINT;
      setNavigationState(prev => ({
        ...prev,
        isMobile,
        isCollapsed: isMobile ? true : propIsCollapsed
      }));
    };

    checkMobileBreakpoint();
    window.addEventListener('resize', checkMobileBreakpoint);
    
    return () => window.removeEventListener('resize', checkMobileBreakpoint);
  }, [propIsCollapsed]);

  // ===============================================
  // NAVIGATION FILTERING BY ROLE
  // ===============================================

  const filterNavigationByRole = useCallback((
    userRole: UserRole,
    userObject: any
  ): NavigationSection[] => {
    if (!userRole || !userObject) return [];

    // Extract user role and permissions from authentication context
    const userPermissions = userObject.permissions || [];
    const permissionSet = new Set(
      userPermissions.map((p: any) => `${p.resource}.${p.action}`)
    );

    // Build navigation structure using route constants
    const menuStructure = buildNavigationMenuStructure(userRole, userPermissions, {
      showOfflineIndicator: showOfflineIndicator && isOffline,
      enableQuickActions: true,
      compactMode: navigationState.isCollapsed,
      theme: currentTheme?.mode || 'light'
    });

    // Iterate through navigation menu structure sections
    const filteredSections: NavigationSection[] = [];

    // Process primary navigation sections
    menuStructure.primaryNavigation.forEach(section => {
      // Apply role-based filtering to each navigation section
      if (!section.requiredRole || hasRole(section.requiredRole)) {
        // Filter individual navigation items within accessible sections
        const filteredRoutes = section.routes.filter(route => {
          if (!route.requiredPermissions) return true;
          
          return route.requiredPermissions.every(permission =>
            permissionSet.has(permission)
          );
        });

        // Remove empty sections after item filtering
        if (filteredRoutes.length > 0) {
          filteredSections.push({
            ...section,
            routes: filteredRoutes
          });
        }
      }
    });

    // Add admin navigation for authorized users
    if (hasRole(UserRole.PRINCIPAL) || hasRole(UserRole.DISTRICT_ADMIN)) {
      menuStructure.adminNavigation.forEach(section => {
        if (!section.requiredRole || hasRole(section.requiredRole)) {
          const filteredRoutes = section.routes.filter(route => {
            if (!route.requiredPermissions) return true;
            return route.requiredPermissions.every(permission =>
              permissionSet.has(permission)
            );
          });

          if (filteredRoutes.length > 0) {
            filteredSections.push({
              ...section,
              routes: filteredRoutes
            });
          }
        }
      });
    }

    // Apply educational context constraints and limitations
    // Return filtered navigation structure for sidebar rendering
    return filteredSections;
  }, [hasRole, isOffline, showOfflineIndicator, navigationState.isCollapsed, currentTheme]);

  // Memoized navigation filtering based on user role and educational permissions
  const filteredNavigation = useMemo(() => {
    if (!user || !isAuthenticated) return [];
    
    return filterNavigationByRole(user.role, user);
  }, [user, isAuthenticated, filterNavigationByRole]);

  // ===============================================
  // ACTIVE NAVIGATION ITEM DETECTION
  // ===============================================

  const activeItemId = useMemo(() => {
    return getActiveNavigationItem(location.pathname, filteredNavigation);
  }, [location.pathname, filteredNavigation]);

  // Update navigation state when dependencies change
  useEffect(() => {
    setNavigationState(prev => ({
      ...prev,
      filteredNavigation,
      activeItemId
    }));
  }, [filteredNavigation, activeItemId]);

  // ===============================================
  // EVENT HANDLERS
  // ===============================================

  const handleSidebarToggle = useCallback(() => {
    // Toggle sidebar expanded/collapsed state
    const newCollapsedState = !navigationState.isCollapsed;
    
    setNavigationState(prev => ({
      ...prev,
      isCollapsed: newCollapsedState
    }));

    // Update ARIA attributes for screen reader accessibility
    const sidebarElement = document.getElementById('main-sidebar');
    if (sidebarElement) {
      sidebarElement.setAttribute('aria-expanded', (!newCollapsedState).toString());
    }

    // Announce state change to assistive technologies
    const announcement = newCollapsedState ? 'Sidebar collapsed' : 'Sidebar expanded';
    const ariaLiveRegion = document.getElementById('sidebar-announcements');
    if (ariaLiveRegion) {
      ariaLiveRegion.textContent = announcement;
    }

    // Save sidebar preference to localStorage for persistence
    try {
      localStorage.setItem('sidebar-collapsed', newCollapsedState.toString());
    } catch (error) {
      console.warn('Failed to save sidebar preference:', error);
    }

    // Trigger layout reflow for content area adjustment
    onToggle?.(newCollapsedState);
  }, [navigationState.isCollapsed, onToggle]);

  const handleNavigationItemClick = useCallback((
    itemId: string,
    item: NavigationItem,
    event: React.MouseEvent
  ) => {
    // Validate user permissions for selected navigation item
    if (item.requiredPermissions && user) {
      const userPermissions = new Set(
        (user.permissions || []).map((p: any) => `${p.resource}.${p.action}`)
      );
      
      const hasPermission = item.requiredPermissions.every(permission =>
        userPermissions.has(permission)
      );
      
      if (!hasPermission) {
        event.preventDefault();
        return;
      }
    }

    // Close mobile sidebar menu if on mobile device
    if (navigationState.isMobile) {
      setNavigationState(prev => ({ ...prev, isCollapsed: true }));
    }

    // Track navigation analytics for educational insights
    // This would integrate with analytics service in production
    console.log('Navigation:', { itemId, route: item.route, user: user?.role });

    // Update active navigation item state for highlighting
    setNavigationState(prev => ({ ...prev, activeItemId: itemId }));

    // Handle special navigation cases (logout, external links)
    if (itemId === 'logout') {
      event.preventDefault();
      logout();
      return;
    }

    // Trigger route navigation with React Router integration
    onNavigationItemClick?.(itemId, item, event);
  }, [user, navigationState.isMobile, onNavigationItemClick, logout]);

  const handleKeyboardNavigation = useCallback((event: React.KeyboardEvent) => {
    // Check for sidebar-specific keyboard shortcuts
    switch (event.key) {
      case 'Escape':
        // Handle Escape key for sidebar collapse/mobile menu close
        if (navigationState.isMobile || !navigationState.isCollapsed) {
          handleSidebarToggle();
        }
        break;
        
      case 'Tab':
        // Handle Tab and Shift+Tab focus movement
        setNavigationState(prev => ({ ...prev, isKeyboardNavigating: true }));
        break;
        
      default:
        break;
    }
  }, [navigationState.isMobile, navigationState.isCollapsed, handleSidebarToggle]);

  // ===============================================
  // RENDER HELPER FUNCTIONS
  // ===============================================

  const renderUserProfile = useCallback((isCollapsed: boolean): JSX.Element => {
    if (!showUserProfile || !user) return <></>;

    return (
      <div className={clsx(
        'p-4 border-b border-gray-200 dark:border-gray-700',
        'bg-white dark:bg-gray-800',
        isCollapsed && 'px-2'
      )}>
        {/* User avatar with educational role indicator */}
        <div className="flex items-center">
          <div className={clsx(
            'bg-blue-500 text-white rounded-full flex items-center justify-center',
            'font-semibold text-sm',
            isCollapsed ? 'w-8 h-8 text-xs' : 'w-10 h-10'
          )}>
            {user.username?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          
          {!isCollapsed && (
            <div className="ml-3 flex-1 min-w-0">
              {/* Show user name and educational role badge */}
              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {user.username || 'User'}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {user.role?.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase()) || 'User'}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }, [showUserProfile, user]);

  const renderNavigationSection = useCallback((
    section: NavigationSection,
    isCollapsed: boolean,
    activeItemId: string | null
  ): JSX.Element => {
    return (
      <div key={section.id} className="mb-6">
        {/* Render section header with educational context and iconography */}
        {!isCollapsed && (
          <h3 className="px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
            {section.title}
          </h3>
        )}
        
        {/* Iterate through section items and render each with proper styling */}
        <nav className="space-y-1">
          {section.routes.map((item) => (
            <div key={item.id} className="px-2">
              <button
                onClick={(e) => handleNavigationItemClick(item.id, item, e)}
                className={clsx(
                  'w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-150',
                  'hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500',
                  // Apply active state highlighting for current page/workflow
                  activeItemId === item.id
                    ? 'bg-blue-50 dark:bg-blue-900/50 text-blue-700 dark:text-blue-200 border-r-2 border-blue-500'
                    : 'text-gray-700 dark:text-gray-200',
                  isCollapsed ? 'justify-center' : 'justify-start'
                )}
                style={{ minHeight: `${NAVIGATION_ITEM_HEIGHT}px` }}
                aria-current={activeItemId === item.id ? 'page' : undefined}
                title={isCollapsed ? item.title : undefined}
              >
                {/* Icon for navigation item */}
                {item.icon && (
                  <span className={clsx(
                    'flex-shrink-0',
                    isCollapsed ? 'text-lg' : 'mr-3 text-base'
                  )}>
                    {/* Icon would be rendered here - using placeholder */}
                    📄
                  </span>
                )}
                
                {/* Navigation item title and badge */}
                {!isCollapsed && (
                  <>
                    <span className="flex-1 text-left truncate">{item.title}</span>
                    {/* Include badge indicators for notifications and status */}
                    {item.badge && (
                      <span className="ml-2 px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                        {item.badge}
                      </span>
                    )}
                    {/* Offline support indicator */}
                    {showOfflineIndicator && item.offlineSupported && isOffline && (
                      <span className="ml-2 text-green-500 text-xs" title="Available offline">
                        📱
                      </span>
                    )}
                  </>
                )}
              </button>
            </div>
          ))}
        </nav>
      </div>
    );
  }, [handleNavigationItemClick, showOfflineIndicator, isOffline]);

  // ===============================================
  // ACCESSIBILITY CONFIGURATION
  // ===============================================

  const accessibilityConfig: SidebarAccessibilityConfig = {
    enableKeyboardNavigation: true,
    announceNavigationChanges: true,
    highContrastMode: currentTheme?.accessibility?.highContrast || false,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    ariaLabel: 'Main navigation sidebar'
  };

  // ===============================================
  // MAIN COMPONENT RENDER
  // ===============================================

  if (!isAuthenticated) {
    return null;
  }

  return (
    <>
      {/* ARIA live region for announcements */}
      <div
        id="sidebar-announcements"
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
      />

      {/* Mobile overlay */}
      {navigationState.isMobile && !navigationState.isCollapsed && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={handleSidebarToggle}
          aria-hidden="true"
        />
      )}

      {/* Main sidebar container */}
      <aside
        id="main-sidebar"
        className={clsx(
          'fixed left-0 top-0 h-full bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700',
          'z-50 transition-all duration-300 ease-in-out',
          // Handle responsive behavior for mobile and collapsed states
          navigationState.isMobile
            ? navigationState.isCollapsed
              ? '-translate-x-full'
              : 'translate-x-0'
            : 'translate-x-0',
          // Dynamic width based on collapse state
          navigationState.isCollapsed
            ? `w-${SIDEBAR_WIDTH_COLLAPSED}px`
            : `w-${SIDEBAR_WIDTH_EXPANDED}px`,
          // Custom className override
          className
        )}
        style={{
          width: navigationState.isCollapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED,
          transitionDuration: accessibilityConfig.reducedMotion ? '0ms' : `${SIDEBAR_TRANSITION_DURATION}ms`
        }}
        aria-label={accessibilityConfig.ariaLabel}
        aria-expanded={!navigationState.isCollapsed}
        onKeyDown={accessibilityConfig.enableKeyboardNavigation ? handleKeyboardNavigation : undefined}
        role="navigation"
      >
        {/* Sidebar header with user profile and controls */}
        <div
          className="flex flex-col h-full"
          style={{ minHeight: `${SIDEBAR_HEADER_HEIGHT}px` }}
        >
          {/* Toggle button */}
          <div className="p-4 flex justify-between items-center border-b border-gray-200 dark:border-gray-700">
            <button
              onClick={handleSidebarToggle}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label={navigationState.isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <span className="text-gray-500 dark:text-gray-400">
                {navigationState.isCollapsed ? '→' : '←'}
              </span>
            </button>
            
            {!navigationState.isCollapsed && (
              <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
                SMS
              </h1>
            )}
          </div>

          {/* User profile section */}
          {renderUserProfile(navigationState.isCollapsed)}

          {/* Offline and sync status indicators */}
          {showOfflineIndicator && (
            <div className="p-2 border-b border-gray-200 dark:border-gray-700">
              <div className="space-y-2">
                <OfflineIndicator
                  variant={navigationState.isCollapsed ? "compact" : "standard"}
                  className="text-xs"
                />
                <SyncStatus
                  variant={navigationState.isCollapsed ? "compact" : "standard"}
                  className="text-xs"
                />
              </div>
            </div>
          )}

          {/* Main navigation content */}
          <div className="flex-1 overflow-y-auto py-4">
            {navigationState.filteredNavigation.map(section => 
              renderNavigationSection(section, navigationState.isCollapsed, navigationState.activeItemId)
            )}
          </div>

          {/* Footer with additional controls */}
          <div className="p-4 border-t border-gray-200 dark:border-gray-700">
            {!navigationState.isCollapsed && lastSyncTime && (
              <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                Last sync: {new Date(lastSyncTime).toLocaleTimeString()}
              </p>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

// Default export for the Sidebar component
export default Sidebar;

// Additional exports for testing and integration
export type { SidebarProps, SidebarVariant, NavigationState, SidebarAccessibilityConfig };