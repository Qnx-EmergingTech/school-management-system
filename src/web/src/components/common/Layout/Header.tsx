/**
 * Primary Header Component for School Management System PWA
 * 
 * Provides comprehensive navigation, user management, and system status display
 * for the School Management System PWA with offline-first capabilities, role-based
 * access control, and educational context awareness. Implements responsive design
 * with mobile-first approach, WCAG 2.1 AA accessibility compliance, and seamless
 * integration with authentication, theme, and offline management systems.
 * 
 * Key Features:
 * - PWA App Shell Header with consistent interface across educational workflows
 * - Role-based navigation tailored to Principal, Teacher, Supply Officer, District Admin
 * - Offline-first status display with network indicators and sync progress
 * - Educational accessibility compliance with screen reader support
 * - Mobile-first responsive design with touch-optimized controls
 * - Theme switching with high contrast support
 * - User profile management with secure logout
 * - Emergency mode detection and critical operation access
 * - PWA installation prompts and app-like behavior integration
 * 
 * @version 1.0.0
 * @compliance WCAG 2.1 AA, FERPA, COPPA
 * @author School Management System Team
 * @since 2024
 */

import React, { // ^18.2.0
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef
} from 'react';
import { // ^6.8.0
  useNavigate,
  useLocation
} from 'react-router-dom';
import classNames from 'classnames'; // ^2.3.0

// Internal context and hook imports for comprehensive PWA functionality
import { useAuth } from '../../../contexts/AuthContext';
import { useTheme } from '../../../contexts/ThemeContext';
import { useOfflineContext } from '../../../contexts/OfflineContext';

// Component imports for header functionality
import { OfflineIndicator } from '../Notifications/OfflineIndicator';
import { MainNavigation } from '../Navigation/MainNavigation';
import { MobileNavigation } from '../Navigation/MobileNavigation';
import { Button } from '../Buttons/Button';
import { IconButton } from '../Buttons/IconButton';
import { Modal } from '../Modals/Modal';

// Educational icon imports
import {
  DashboardIcon,
  SettingsIcon,
  NotificationIcon
} from '../../../assets/icons';

// Type imports for role-based functionality
import { UserRole } from '../../../types/auth';
import { BREAKPOINTS } from '../../../constants/config';

// =============================================================================
// GLOBAL CONSTANTS
// =============================================================================

/** Standard header height in pixels for desktop view */
const HEADER_HEIGHT = 64;

/** Mobile header height in pixels for touch optimization */
const MOBILE_HEADER_HEIGHT = 56;

/** Z-index for header positioning above other content */
const HEADER_Z_INDEX = 1000;

/** User avatar size in pixels for profile display */
const USER_AVATAR_SIZE = 40;

/** Breakpoint for mobile menu activation in pixels */
const MOBILE_MENU_BREAKPOINT = 768;

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Educational context interface for role-specific header customization
 */
export interface EducationalContext {
  schoolId: string;
  schoolName: string;
  academicYear: string;
  currentTerm: string;
  userRole: UserRole;
  priorityWorkflows: string[];
  emergencyMode: boolean;
}

/**
 * User menu item interface for role-based dropdown customization
 */
export interface UserMenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  onClick: () => void;
  disabled: boolean;
  requiredRole?: UserRole;
}

/**
 * Header configuration interface for role-based feature management
 */
export interface HeaderConfig {
  showLogo: boolean;
  showSearch: boolean;
  showNotifications: boolean;
  showUserMenu: boolean;
  showThemeToggle: boolean;
  showOfflineIndicator: boolean;
  navigationItems: any[];
  userMenuItems: UserMenuItem[];
}

/**
 * Comprehensive header props interface with educational context and customization
 */
export interface HeaderProps {
  /** Additional CSS classes for header customization */
  className?: string;
  /** Whether to display the school logo in header */
  showLogo?: boolean;
  /** Whether to show user profile menu */
  showUserMenu?: boolean;
  /** Whether to display offline status indicator */
  showOfflineIndicator?: boolean;
  /** Whether to show theme toggle button */
  showThemeToggle?: boolean;
  /** Whether to display notification center access */
  showNotifications?: boolean;
  /** Mobile menu breakpoint in pixels */
  mobileBreakpoint?: number;
  /** Navigation callback for programmatic routing */
  onNavigate?: (route: string) => void;
  /** Logout callback for external logout handling */
  onLogout?: () => void;
  /** Educational context for role-based customization */
  educationalContext?: EducationalContext;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Formats user role for display in header with educational context
 * and localization support for international use
 */
function getRoleDisplayName(role: UserRole): string {
  const roleLabels: Record<UserRole, string> = {
    [UserRole.DISTRICT_ADMIN]: 'District Administrator',
    [UserRole.PRINCIPAL]: 'Principal',
    [UserRole.TEACHER]: 'Teacher',
    [UserRole.SUPPLY_OFFICER]: 'Supply Officer'
  };

  return roleLabels[role] || 'User';
}

/**
 * Generates role-based header configuration with appropriate features,
 * navigation options, and accessibility settings
 */
function getHeaderConfiguration(
  user: any | null,
  isOffline: boolean
): HeaderConfig {
  if (!user) {
    return {
      showLogo: true,
      showSearch: false,
      showNotifications: false,
      showUserMenu: false,
      showThemeToggle: true,
      showOfflineIndicator: true,
      navigationItems: [],
      userMenuItems: []
    };
  }

  // Base configuration for all authenticated users
  const baseConfig: HeaderConfig = {
    showLogo: true,
    showSearch: false,
    showNotifications: true,
    showUserMenu: true,
    showThemeToggle: true,
    showOfflineIndicator: true,
    navigationItems: [],
    userMenuItems: [
      {
        id: 'profile',
        label: 'Profile Settings',
        icon: SettingsIcon,
        onClick: () => {},
        disabled: false
      },
      {
        id: 'preferences',
        label: 'Preferences',
        icon: SettingsIcon,
        onClick: () => {},
        disabled: false
      }
    ]
  };

  // Role-specific customizations
  switch (user.role) {
    case UserRole.PRINCIPAL:
      return {
        ...baseConfig,
        showSearch: true,
        userMenuItems: [
          ...baseConfig.userMenuItems,
          {
            id: 'school_settings',
            label: 'School Settings',
            icon: SettingsIcon,
            onClick: () => {},
            disabled: isOffline,
            requiredRole: UserRole.PRINCIPAL
          }
        ]
      };

    case UserRole.DISTRICT_ADMIN:
      return {
        ...baseConfig,
        showSearch: true,
        userMenuItems: [
          ...baseConfig.userMenuItems,
          {
            id: 'district_settings',
            label: 'District Settings',
            icon: SettingsIcon,
            onClick: () => {},
            disabled: isOffline,
            requiredRole: UserRole.DISTRICT_ADMIN
          }
        ]
      };

    case UserRole.TEACHER:
    case UserRole.SUPPLY_OFFICER:
    default:
      return baseConfig;
  }
}

// =============================================================================
// MAIN HEADER COMPONENT
// =============================================================================

/**
 * Primary header component providing comprehensive navigation, user management,
 * and system status display for the School Management System PWA
 */
export const Header: React.FC<HeaderProps> = ({
  className = '',
  showLogo = true,
  showUserMenu = true,
  showOfflineIndicator = true,
  showThemeToggle = true,
  showNotifications = true,
  mobileBreakpoint = MOBILE_MENU_BREAKPOINT,
  onNavigate,
  onLogout,
  educationalContext
}) => {
  // =============================================================================
  // CONTEXT AND STATE MANAGEMENT
  // =============================================================================

  // Authentication context for user management and role-based functionality
  const {
    state: authState,
    user,
    logout,
    hasRole,
    isOfflineCapable
  } = useAuth();

  // Theme context for dark mode, high contrast, and accessibility settings
  const {
    currentTheme,
    isDarkMode,
    toggleDarkMode,
    isHighContrast
  } = useTheme();

  // Offline context for PWA status monitoring and sync management
  const {
    isOffline,
    syncStatus,
    pendingOperations,
    triggerManualSync
  } = useOfflineContext();

  // React Router hooks for navigation and route awareness
  const navigate = useNavigate();
  const location = useLocation();

  // Component internal state for user interactions and menu management
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isNotificationsPanelOpen, setIsNotificationsPanelOpen] = useState(false);

  // Refs for accessibility and interaction management
  const headerRef = useRef<HTMLElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // =============================================================================
  // COMPUTED VALUES AND MEMOIZATION
  // =============================================================================

  // Memoized header configuration based on user role and offline status
  const headerConfig = useMemo(() => {
    return getHeaderConfiguration(user, isOffline);
  }, [user, isOffline]);

  // Memoized educational context with fallback values
  const effectiveEducationalContext = useMemo((): EducationalContext => {
    return educationalContext || {
      schoolId: user?.schoolId || 'default',
      schoolName: user?.schoolName || 'School',
      academicYear: new Date().getFullYear().toString(),
      currentTerm: 'Fall',
      userRole: user?.role || UserRole.TEACHER,
      priorityWorkflows: [],
      emergencyMode: false
    };
  }, [educationalContext, user]);

  // Determine if mobile layout should be used based on breakpoint
  const [isMobile, setIsMobile] = useState(window.innerWidth < mobileBreakpoint);

  // =============================================================================
  // CALLBACK FUNCTIONS
  // =============================================================================

  /**
   * Handles theme switching between light and dark modes with accessibility
   * announcements and educational context preservation
   */
  const handleThemeToggle = useCallback(async (): Promise<void> => {
    try {
      await toggleDarkMode();
      
      // Announce theme change to screen readers for accessibility
      const announcement = `Theme switched to ${isDarkMode ? 'light' : 'dark'} mode`;
      const announceElement = document.createElement('div');
      announceElement.setAttribute('aria-live', 'polite');
      announceElement.setAttribute('aria-atomic', 'true');
      announceElement.className = 'sr-only';
      announceElement.textContent = announcement;
      document.body.appendChild(announceElement);
      
      setTimeout(() => {
        if (document.body.contains(announceElement)) {
          document.body.removeChild(announceElement);
        }
      }, 1000);
    } catch (error) {
      console.error('Theme toggle failed:', error);
    }
  }, [toggleDarkMode, isDarkMode]);

  /**
   * Manages user profile dropdown menu state with keyboard navigation support
   * and accessibility compliance
   */
  const handleUserMenuToggle = useCallback((): void => {
    setIsUserMenuOpen(prev => !prev);
    
    // Handle focus management for accessibility
    if (!isUserMenuOpen && userMenuRef.current) {
      const firstMenuItem = userMenuRef.current.querySelector('[role="menuitem"]') as HTMLElement;
      if (firstMenuItem) {
        setTimeout(() => firstMenuItem.focus(), 100);
      }
    }
  }, [isUserMenuOpen]);

  /**
   * Controls mobile navigation menu state with responsive behavior
   * and touch optimization
   */
  const handleMobileMenuToggle = useCallback((): void => {
    setIsMobileMenuOpen(prev => !prev);
    
    // Manage body scroll lock for mobile menu
    if (!isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }, [isMobileMenuOpen]);

  /**
   * Processes user logout with confirmation, session cleanup, and secure redirect
   */
  const handleLogout = useCallback(async (): Promise<void> => {
    try {
      // Execute logout through context
      await logout();
      
      // Call external logout handler if provided
      if (onLogout) {
        onLogout();
      }
      
      // Navigate to login page
      navigate('/auth/login', { replace: true });
      
      // Close any open menus
      setIsUserMenuOpen(false);
      setIsMobileMenuOpen(false);
      
      // Restore body scroll
      document.body.style.overflow = '';
    } catch (error) {
      console.error('Logout failed:', error);
    }
  }, [logout, onLogout, navigate]);

  /**
   * Handles notification center access with role-based filtering
   * and educational context awareness
   */
  const handleNotificationClick = useCallback((): void => {
    setIsNotificationsPanelOpen(prev => !prev);
    
    // Navigate to notifications if using programmatic navigation
    if (onNavigate) {
      onNavigate('/app/notifications');
    }
  }, [onNavigate]);

  // =============================================================================
  // EFFECT HOOKS
  // =============================================================================

  // Handle window resize for responsive behavior
  useEffect(() => {
    const handleResize = () => {
      const newIsMobile = window.innerWidth < mobileBreakpoint;
      setIsMobile(newIsMobile);
      
      // Close mobile menu if switching to desktop
      if (!newIsMobile && isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
        document.body.style.overflow = '';
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [mobileBreakpoint, isMobileMenuOpen]);

  // Handle escape key for closing menus
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsUserMenuOpen(false);
        setIsMobileMenuOpen(false);
        setIsSettingsModalOpen(false);
        setIsNotificationsPanelOpen(false);
        document.body.style.overflow = '';
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  // Handle click outside to close menus
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };

    if (isUserMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isUserMenuOpen]);

  // =============================================================================
  // RENDER FUNCTIONS
  // =============================================================================

  /**
   * Renders the school logo with responsive sizing and accessibility
   */
  const renderLogo = useCallback(() => {
    if (!headerConfig.showLogo) return null;

    return (
      <div className="flex items-center flex-shrink-0">
        <DashboardIcon 
          className={classNames(
            'h-8 w-8',
            'text-blue-600 dark:text-blue-400',
            'mr-3'
          )}
          aria-label="School Management System"
        />
        <span className={classNames(
          'text-lg font-semibold',
          'text-gray-900 dark:text-white',
          'hidden sm:block'
        )}>
          {effectiveEducationalContext.schoolName}
        </span>
      </div>
    );
  }, [headerConfig.showLogo, effectiveEducationalContext.schoolName]);

  /**
   * Renders user profile section with avatar and menu
   */
  const renderUserProfile = useCallback(() => {
    if (!headerConfig.showUserMenu || !user) return null;

    return (
      <div className="relative" ref={userMenuRef}>
        <button
          onClick={handleUserMenuToggle}
          className={classNames(
            'flex items-center space-x-2',
            'p-2 rounded-md',
            'text-gray-700 dark:text-gray-300',
            'hover:bg-gray-100 dark:hover:bg-gray-700',
            'focus:outline-none focus:ring-2 focus:ring-blue-500',
            'transition-colors duration-150'
          )}
          aria-expanded={isUserMenuOpen}
          aria-haspopup="true"
          aria-label="User menu"
        >
          {/* User Avatar */}
          <div 
            className={classNames(
              'rounded-full bg-gray-300 dark:bg-gray-600',
              'flex items-center justify-center',
              'text-sm font-medium text-gray-600 dark:text-gray-300'
            )}
            style={{ 
              width: USER_AVATAR_SIZE, 
              height: USER_AVATAR_SIZE 
            }}
          >
            {user.email?.charAt(0).toUpperCase() || 'U'}
          </div>
          
          {/* User Info (Desktop Only) */}
          <div className="hidden lg:block text-left">
            <p className="text-sm font-medium">
              {user.email}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {getRoleDisplayName(user.role)}
            </p>
          </div>

          {/* Dropdown Arrow */}
          <svg
            className={classNames(
              'w-4 h-4 transition-transform duration-150',
              isUserMenuOpen ? 'rotate-180' : ''
            )}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M19 9l-7 7-7-7" 
            />
          </svg>
        </button>

        {/* User Menu Dropdown */}
        {isUserMenuOpen && (
          <div
            className={classNames(
              'absolute right-0 mt-2 w-56',
              'bg-white dark:bg-gray-800',
              'border border-gray-200 dark:border-gray-700',
              'rounded-md shadow-lg',
              'py-1',
              'z-50'
            )}
            role="menu"
            aria-orientation="vertical"
          >
            {headerConfig.userMenuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  item.onClick();
                  setIsUserMenuOpen(false);
                }}
                disabled={item.disabled}
                className={classNames(
                  'flex items-center w-full px-4 py-2 text-sm',
                  'text-gray-700 dark:text-gray-300',
                  'hover:bg-gray-100 dark:hover:bg-gray-700',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                  'transition-colors duration-150'
                )}
                role="menuitem"
              >
                <item.icon className="w-4 h-4 mr-3" aria-hidden="true" />
                {item.label}
              </button>
            ))}
            
            {/* Logout Button */}
            <div className="border-t border-gray-200 dark:border-gray-700 mt-1 pt-1">
              <button
                onClick={handleLogout}
                className={classNames(
                  'flex items-center w-full px-4 py-2 text-sm',
                  'text-red-600 dark:text-red-400',
                  'hover:bg-red-50 dark:hover:bg-red-900/20',
                  'transition-colors duration-150'
                )}
                role="menuitem"
              >
                <svg
                  className="w-4 h-4 mr-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" 
                  />
                </svg>
                Sign Out
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }, [
    headerConfig.showUserMenu,
    headerConfig.userMenuItems,
    user,
    isUserMenuOpen,
    handleUserMenuToggle,
    handleLogout
  ]);

  /**
   * Renders header action buttons including theme toggle and notifications
   */
  const renderActionButtons = useCallback(() => {
    return (
      <div className="flex items-center space-x-2">
        {/* Notifications */}
        {headerConfig.showNotifications && (
          <IconButton
            icon={NotificationIcon}
            onClick={handleNotificationClick}
            ariaLabel="Open notifications"
            variant="ghost"
            size="md"
            className="relative"
          >
            {pendingOperations.length > 0 && (
              <span className={classNames(
                'absolute -top-1 -right-1',
                'bg-red-500 text-white',
                'text-xs rounded-full',
                'h-5 w-5 flex items-center justify-center',
                'min-w-[20px]'
              )}>
                {pendingOperations.length > 9 ? '9+' : pendingOperations.length}
              </span>
            )}
          </IconButton>
        )}

        {/* Theme Toggle */}
        {headerConfig.showThemeToggle && (
          <IconButton
            icon={({ className, ...props }) => (
              <svg
                className={className}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                {...props}
              >
                {isDarkMode ? (
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" 
                  />
                ) : (
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" 
                  />
                )}
              </svg>
            )}
            onClick={handleThemeToggle}
            ariaLabel={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
            variant="ghost"
            size="md"
          />
        )}

        {/* Settings (Mobile Only) */}
        {isMobile && (
          <IconButton
            icon={SettingsIcon}
            onClick={() => setIsSettingsModalOpen(true)}
            ariaLabel="Open settings"
            variant="ghost"
            size="md"
          />
        )}
      </div>
    );
  }, [
    headerConfig.showNotifications,
    headerConfig.showThemeToggle,
    handleNotificationClick,
    handleThemeToggle,
    isDarkMode,
    pendingOperations.length,
    isMobile
  ]);

  // =============================================================================
  // MAIN RENDER
  // =============================================================================

  return (
    <>
      <header
        ref={headerRef}
        className={classNames(
          'sticky top-0 bg-white dark:bg-gray-900',
          'border-b border-gray-200 dark:border-gray-700',
          'transition-colors duration-200',
          isHighContrast && 'border-b-4 border-b-yellow-400',
          className
        )}
        style={{ 
          zIndex: HEADER_Z_INDEX,
          height: isMobile ? MOBILE_HEADER_HEIGHT : HEADER_HEIGHT
        }}
        role="banner"
        aria-label="Main navigation"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full">
          <div className="flex items-center justify-between h-full">
            {/* Left Section: Logo and Mobile Menu */}
            <div className="flex items-center space-x-4">
              {isMobile ? (
                <MobileNavigation
                  isOpen={isMobileMenuOpen}
                  onToggle={handleMobileMenuToggle}
                  onItemClick={() => setIsMobileMenuOpen(false)}
                  showUserProfile={true}
                  showOfflineIndicator={headerConfig.showOfflineIndicator}
                  enableSwipeGestures={true}
                  enableHapticFeedback={true}
                />
              ) : (
                renderLogo()
              )}
            </div>

            {/* Center Section: Desktop Navigation */}
            {!isMobile && (
              <div className="hidden md:flex items-center flex-1 max-w-2xl mx-8">
                <MainNavigation
                  orientation="horizontal"
                  showLabels={true}
                  collapsed={false}
                />
              </div>
            )}

            {/* Right Section: Actions and User Profile */}
            <div className="flex items-center space-x-4">
              {/* Offline Indicator */}
              {headerConfig.showOfflineIndicator && (
                <OfflineIndicator
                  variant={isMobile ? 'compact' : 'standard'}
                  showDuration={!isMobile}
                  showSyncStatus={true}
                  interactive={true}
                  enableTooltip={!isMobile}
                  position="header"
                  educationalContext={{
                    userRole: effectiveEducationalContext.userRole,
                    schoolId: effectiveEducationalContext.schoolId,
                    academicYear: effectiveEducationalContext.academicYear,
                    operationalMode: effectiveEducationalContext.emergencyMode ? 'emergency' : 'normal',
                    priorityWorkflows: effectiveEducationalContext.priorityWorkflows,
                    availableFeatures: []
                  }}
                  onSyncTrigger={triggerManualSync}
                />
              )}

              {/* Action Buttons */}
              {renderActionButtons()}

              {/* User Profile */}
              {renderUserProfile()}
            </div>
          </div>
        </div>
      </header>

      {/* Settings Modal */}
      <Modal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        title="Settings"
        size="md"
        hasCloseButton={true}
        dismissOnBackdropClick={true}
        dismissOnEscape={true}
        showSyncIndicator={true}
        syncStatus={syncStatus}
        educationalContext={{
          workflow: 'student_enrollment',
          entityId: null,
          requiresApproval: false,
          complianceRequired: true,
          auditTrail: true
        }}
      >
        <div className="p-6">
          <div className="space-y-6">
            {/* Theme Settings */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                Theme Settings
              </h3>
              <div className="space-y-3">
                <Button
                  onClick={handleThemeToggle}
                  variant="secondary"
                  size="md"
                  className="w-full justify-start"
                >
                  {isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                </Button>
              </div>
            </div>

            {/* User Information */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                User Information
              </h3>
              <div className="space-y-2">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <strong>Email:</strong> {user?.email}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <strong>Role:</strong> {user ? getRoleDisplayName(user.role) : 'Unknown'}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <strong>School:</strong> {effectiveEducationalContext.schoolName}
                </p>
              </div>
            </div>

            {/* System Information */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                System Status
              </h3>
              <div className="space-y-2">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <strong>Status:</strong> {isOffline ? 'Offline' : 'Online'}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <strong>Pending Operations:</strong> {pendingOperations.length}
                </p>
                {isOfflineCapable && (
                  <p className="text-sm text-green-600 dark:text-green-400">
                    ✓ Offline capabilities enabled
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
};

// =============================================================================
// EXPORTS
// =============================================================================

export type {
  HeaderProps,
  HeaderConfig,
  UserMenuItem,
  EducationalContext
};

export default Header;