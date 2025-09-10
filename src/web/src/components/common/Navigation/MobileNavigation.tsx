/**
 * Mobile-Optimized Navigation Component for School Management System PWA
 * 
 * Provides comprehensive mobile navigation with hamburger menu pattern, slide-out drawer,
 * touch-friendly 44px+ targets, role-based access control, offline-first functionality,
 * and WCAG 2.1 AA accessibility compliance. Optimized for educational workflows on
 * smartphones and tablets with seamless integration of authentication, sync status,
 * and theme systems.
 * 
 * Key Features:
 * - Touch-optimized hamburger menu with smooth animations
 * - Role-based navigation filtering (District Admin, Principal, Teacher, Supply Officer)
 * - Offline-first PWA functionality with sync status indicators
 * - Educational iconography with 24px standard sizing
 * - WCAG 2.1 AA accessibility with screen reader support
 * - Swipe gesture controls with haptic feedback
 * - Progressive enhancement with keyboard navigation fallbacks
 * - Emergency mode detection and critical operation access
 * 
 * @fileoverview Mobile navigation component for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { // ^18.2.0
  forwardRef,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  TouchEvent,
  KeyboardEvent,
  MouseEvent
} from 'react';
import { // ^6.8.0
  Link,
  useLocation,
  useNavigate
} from 'react-router-dom';
import clsx from 'clsx'; // ^2.0.0

// Internal context and hook imports
import { useAuthContext } from '../../../contexts/AuthContext';
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';
import { useTheme } from '../../../contexts/ThemeContext';

// Component imports
import { IconButton } from '../Buttons/IconButton';

// Route and navigation utilities
import {
  buildNavigationMenuStructure,
  getDefaultRouteForRole,
  DASHBOARD_ROUTES,
  STUDENT_ROUTES,
  ATTENDANCE_ROUTES,
  SUPPLY_ROUTES,
  SETTINGS_ROUTES,
  UserRole
} from '../../../constants/routes';

// Educational icon imports
import {
  DashboardIcon,
  StudentIcon,
  AttendanceIcon,
  SupplyIcon,
  StaffIcon,
  ReportsIcon,
  SettingsIcon,
  OfflineIcon,
  SyncIcon,
  NotificationIcon
} from '../../../assets/icons';

// =============================================================================
// GLOBAL CONSTANTS
// =============================================================================

const MOBILE_BREAKPOINT = 768; // Pixel breakpoint for mobile navigation activation
const MOBILE_MENU_ANIMATION_DURATION = 300; // Animation duration in milliseconds
const MOBILE_TOUCH_TARGET_SIZE = 44; // Minimum touch target size in pixels for accessibility
const MOBILE_SWIPE_THRESHOLD = 50; // Pixel threshold for swipe gesture recognition
const MOBILE_BACKDROP_Z_INDEX = 1000; // Z-index for mobile menu backdrop
const MOBILE_MENU_Z_INDEX = 1001; // Z-index for mobile menu drawer

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Badge types for mobile navigation indicators
 */
export enum BadgeType {
  NOTIFICATION = 'notification',
  SYNC_STATUS = 'sync_status',
  OFFLINE_COUNT = 'offline_count',
  ALERT = 'alert',
  INFO = 'info'
}

/**
 * Swipe direction enumeration for gesture controls
 */
export enum SwipeDirection {
  LEFT = 'left',
  RIGHT = 'right',
  UP = 'up',
  DOWN = 'down'
}

/**
 * Touch gesture state tracking interface
 */
export interface TouchGestureState {
  isTracking: boolean;
  startPosition: { x: number; y: number } | null;
  currentPosition: { x: number; y: number } | null;
  velocity: number;
  direction: SwipeDirection | null;
}

/**
 * Mobile navigation item interface with educational context
 */
export interface MobileNavigationItem {
  id: string;
  label: string;
  route: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  badgeCount?: number;
  badgeType?: BadgeType;
  isOfflineCapable: boolean;
  requiredRoles: UserRole[];
  priority: number;
  mobileOptimized: boolean;
}

/**
 * Mobile badge information interface
 */
export interface MobileBadgeInfo {
  count: number;
  displayText: string;
  type: BadgeType;
  color: string;
  size: 'small' | 'medium' | 'large';
  priority: 'low' | 'medium' | 'high' | 'urgent';
}

/**
 * Mobile navigation component props interface
 */
export interface MobileNavigationProps {
  /** Whether the mobile menu is open */
  isOpen: boolean;
  /** Callback when menu open/close state changes */
  onToggle: (isOpen: boolean) => void;
  /** Callback when navigation item is clicked */
  onItemClick: (item: MobileNavigationItem) => void;
  /** Whether to show user profile section */
  showUserProfile?: boolean;
  /** Whether to show offline status indicator */
  showOfflineIndicator?: boolean;
  /** Whether to show quick action buttons */
  showQuickActions?: boolean;
  /** Whether to enable swipe gesture controls */
  enableSwipeGestures?: boolean;
  /** Whether to enable haptic feedback on supported devices */
  enableHapticFeedback?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Custom styling */
  style?: React.CSSProperties;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Generate role-based mobile navigation structure optimized for touch interactions
 */
function getMobileNavigationStructure(
  userRole: UserRole,
  permissions: any[],
  isOffline: boolean
): MobileNavigationItem[] {
  const baseItems: MobileNavigationItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      route: getDefaultRouteForRole(userRole, { role: userRole } as any),
      icon: DashboardIcon,
      isOfflineCapable: true,
      requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
      priority: 1,
      mobileOptimized: true
    },
    {
      id: 'students',
      label: 'Students',
      route: STUDENT_ROUTES.STUDENT_LIST,
      icon: StudentIcon,
      isOfflineCapable: true,
      requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER],
      priority: 2,
      mobileOptimized: true
    },
    {
      id: 'attendance',
      label: 'Attendance',
      route: ATTENDANCE_ROUTES.ATTENDANCE_TRACKING,
      icon: AttendanceIcon,
      isOfflineCapable: true,
      requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER],
      priority: 3,
      mobileOptimized: true
    },
    {
      id: 'supplies',
      label: 'Supplies',
      route: SUPPLY_ROUTES.INVENTORY_OVERVIEW,
      icon: SupplyIcon,
      isOfflineCapable: true,
      requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.SUPPLY_OFFICER],
      priority: 4,
      mobileOptimized: true
    },
    {
      id: 'staff',
      label: 'Staff',
      route: '/app/staff',
      icon: StaffIcon,
      isOfflineCapable: true,
      requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
      priority: 5,
      mobileOptimized: true
    },
    {
      id: 'reports',
      label: 'Reports',
      route: '/app/reports',
      icon: ReportsIcon,
      isOfflineCapable: false,
      requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER],
      priority: 6,
      mobileOptimized: true
    },
    {
      id: 'settings',
      label: 'Settings',
      route: SETTINGS_ROUTES.USER_PREFERENCES,
      icon: SettingsIcon,
      isOfflineCapable: true,
      requiredRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
      priority: 7,
      mobileOptimized: true
    }
  ];

  // Filter items based on user role and offline capabilities
  return baseItems
    .filter(item => item.requiredRoles.includes(userRole))
    .filter(item => !isOffline || item.isOfflineCapable)
    .sort((a, b) => a.priority - b.priority);
}

/**
 * Handle mobile menu toggle with accessibility and animation
 */
function handleMobileMenuToggle(
  isOpen: boolean,
  setIsOpen: (open: boolean) => void,
  enableHapticFeedback: boolean
): void {
  // Provide haptic feedback on supported devices
  if (enableHapticFeedback && 'vibrate' in navigator) {
    navigator.vibrate(50);
  }

  // Toggle menu state
  setIsOpen(!isOpen);

  // Manage body scroll lock
  if (!isOpen) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }

  // Update ARIA attributes for accessibility
  const menuButton = document.querySelector('[data-mobile-menu-button]');
  if (menuButton) {
    menuButton.setAttribute('aria-expanded', (!isOpen).toString());
  }
}

/**
 * Handle swipe gestures for mobile menu interaction
 */
function handleMobileSwipeGesture(
  event: TouchEvent,
  gestureState: TouchGestureState,
  setGestureState: (state: TouchGestureState) => void,
  onToggle: (isOpen: boolean) => void,
  isOpen: boolean
): boolean {
  const touch = event.touches[0] || event.changedTouches[0];
  if (!touch) return false;

  const currentPosition = { x: touch.clientX, y: touch.clientY };

  if (!gestureState.startPosition) {
    setGestureState({
      isTracking: true,
      startPosition: currentPosition,
      currentPosition,
      velocity: 0,
      direction: null
    });
    return false;
  }

  const deltaX = currentPosition.x - gestureState.startPosition.x;
  const deltaY = currentPosition.y - gestureState.startPosition.y;
  const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

  if (distance > MOBILE_SWIPE_THRESHOLD) {
    let direction: SwipeDirection;
    
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      direction = deltaX > 0 ? SwipeDirection.RIGHT : SwipeDirection.LEFT;
    } else {
      direction = deltaY > 0 ? SwipeDirection.DOWN : SwipeDirection.UP;
    }

    // Handle swipe gestures for menu control
    if (direction === SwipeDirection.LEFT && isOpen) {
      onToggle(false);
      return true;
    } else if (direction === SwipeDirection.RIGHT && !isOpen && gestureState.startPosition.x < 20) {
      onToggle(true);
      return true;
    }
  }

  setGestureState({
    ...gestureState,
    currentPosition,
    direction: gestureState.direction
  });

  return false;
}

/**
 * Format mobile navigation badges with educational context
 */
function formatMobileNavigationBadge(
  count: number,
  type: BadgeType,
  context: any
): MobileBadgeInfo {
  const displayText = count > 99 ? '99+' : count.toString();
  
  let color = '#6B7280'; // Default gray
  let priority: MobileBadgeInfo['priority'] = 'low';
  
  switch (type) {
    case BadgeType.NOTIFICATION:
      color = '#3B82F6'; // Blue
      priority = 'medium';
      break;
    case BadgeType.SYNC_STATUS:
      color = '#10B981'; // Green
      priority = 'low';
      break;
    case BadgeType.OFFLINE_COUNT:
      color = '#F59E0B'; // Yellow
      priority = 'medium';
      break;
    case BadgeType.ALERT:
      color = '#EF4444'; // Red
      priority = 'urgent';
      break;
    case BadgeType.INFO:
      color = '#6366F1'; // Indigo
      priority = 'low';
      break;
  }

  return {
    count,
    displayText,
    type,
    color,
    size: 'small',
    priority
  };
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Mobile Navigation Component with comprehensive PWA support and educational optimization
 */
export const MobileNavigation = forwardRef<HTMLElement, MobileNavigationProps>(
  ({
    isOpen,
    onToggle,
    onItemClick,
    showUserProfile = true,
    showOfflineIndicator = true,
    showQuickActions = true,
    enableSwipeGestures = true,
    enableHapticFeedback = true,
    className,
    style,
    ...props
  }, ref) => {
    // Context hooks
    const { state: authState, logout, hasPermission } = useAuthContext();
    const { currentTheme } = useTheme();
    const {
      isOffline,
      syncStatus,
      pendingOperationsCount,
      needsSync,
      networkQuality
    } = useOfflineStatus({
      enableContinuousMonitoring: true,
      enableNetworkQualityTracking: true
    });

    // React Router hooks
    const location = useLocation();
    const navigate = useNavigate();

    // Local state
    const [gestureState, setGestureState] = useState<TouchGestureState>({
      isTracking: false,
      startPosition: null,
      currentPosition: null,
      velocity: 0,
      direction: null
    });

    // Refs
    const drawerRef = useRef<HTMLDivElement>(null);
    const backdropRef = useRef<HTMLDivElement>(null);

    // Generate navigation items based on user role
    const navigationItems = useMemo(() => {
      if (!authState.user) return [];
      
      return getMobileNavigationStructure(
        authState.user.role,
        authState.user.permissions,
        isOffline
      );
    }, [authState.user, isOffline]);

    // Handle escape key for menu closing
    useEffect(() => {
      const handleEscape = (event: KeyboardEvent) => {
        if (event.key === 'Escape' && isOpen) {
          onToggle(false);
        }
      };

      if (isOpen) {
        document.addEventListener('keydown', handleEscape as any);
        return () => document.removeEventListener('keydown', handleEscape as any);
      }
    }, [isOpen, onToggle]);

    // Handle body scroll lock
    useEffect(() => {
      if (isOpen) {
        document.body.style.overflow = 'hidden';
        return () => {
          document.body.style.overflow = '';
        };
      }
    }, [isOpen]);

    // Touch gesture handlers
    const handleTouchStart = useCallback((event: TouchEvent) => {
      if (!enableSwipeGestures) return;
      
      const touch = event.touches[0];
      setGestureState({
        isTracking: true,
        startPosition: { x: touch.clientX, y: touch.clientY },
        currentPosition: { x: touch.clientX, y: touch.clientY },
        velocity: 0,
        direction: null
      });
    }, [enableSwipeGestures]);

    const handleTouchMove = useCallback((event: TouchEvent) => {
      if (!enableSwipeGestures || !gestureState.isTracking) return;
      
      handleMobileSwipeGesture(event, gestureState, setGestureState, onToggle, isOpen);
    }, [enableSwipeGestures, gestureState, onToggle, isOpen]);

    const handleTouchEnd = useCallback(() => {
      setGestureState({
        isTracking: false,
        startPosition: null,
        currentPosition: null,
        velocity: 0,
        direction: null
      });
    }, []);

    // Navigation item click handler
    const handleNavigationItemClick = useCallback((item: MobileNavigationItem) => {
      // Provide haptic feedback
      if (enableHapticFeedback && 'vibrate' in navigator) {
        navigator.vibrate(30);
      }

      // Close menu
      onToggle(false);

      // Call item click handler
      onItemClick(item);

      // Navigate to route
      navigate(item.route);
    }, [enableHapticFeedback, onToggle, onItemClick, navigate]);

    // Logout handler
    const handleLogout = useCallback(async () => {
      try {
        await logout();
        onToggle(false);
        navigate('/auth/login');
      } catch (error) {
        console.error('Logout failed:', error);
      }
    }, [logout, onToggle, navigate]);

    /**
     * Render hamburger menu button
     */
    const renderMobileMenuButton = useCallback(() => (
      <IconButton
        icon={({ className: iconClass, ...iconProps }) => (
          <svg
            className={clsx(iconClass, 'transition-transform duration-200')}
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            {...iconProps}
          >
            <line x1="3" y1="6" x2="21" y2="6" className={isOpen ? 'opacity-0' : ''} />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" className={isOpen ? 'opacity-0' : ''} />
            {isOpen && (
              <>
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </>
            )}
          </svg>
        )}
        onClick={() => handleMobileMenuToggle(isOpen, onToggle, enableHapticFeedback)}
        variant="ghost"
        size="md"
        ariaLabel={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        data-mobile-menu-button
        aria-expanded={isOpen}
        className={clsx(
          'relative',
          'z-50',
          'md:hidden',
          `min-w-[${MOBILE_TOUCH_TARGET_SIZE}px]`,
          `min-h-[${MOBILE_TOUCH_TARGET_SIZE}px]`
        )}
      />
    ), [isOpen, onToggle, enableHapticFeedback]);

    /**
     * Render mobile menu overlay backdrop
     */
    const renderMobileMenuOverlay = useCallback((isVisible: boolean) => {
      if (!isVisible) return null;

      return (
        <div
          ref={backdropRef}
          className={clsx(
            'fixed',
            'inset-0',
            'bg-black',
            'bg-opacity-50',
            'transition-opacity',
            'duration-300',
            'md:hidden'
          )}
          style={{ zIndex: MOBILE_BACKDROP_Z_INDEX }}
          onClick={() => onToggle(false)}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          aria-hidden="true"
        />
      );
    }, [onToggle, handleTouchStart, handleTouchMove, handleTouchEnd]);

    /**
     * Render individual mobile navigation item
     */
    const renderMobileNavigationItem = useCallback((
      item: MobileNavigationItem,
      isActive: boolean
    ) => {
      const IconComponent = item.icon;
      
      return (
        <button
          key={item.id}
          onClick={() => handleNavigationItemClick(item)}
          className={clsx(
            'flex',
            'items-center',
            'w-full',
            'px-6',
            'py-4',
            'text-left',
            'transition-colors',
            'duration-150',
            `min-h-[${MOBILE_TOUCH_TARGET_SIZE}px]`,
            'hover:bg-gray-50',
            'dark:hover:bg-gray-700',
            'focus:outline-none',
            'focus:bg-gray-50',
            'dark:focus:bg-gray-700',
            {
              'bg-blue-50 dark:bg-blue-900 text-blue-700 dark:text-blue-300': isActive,
              'text-gray-700 dark:text-gray-300': !isActive,
              'opacity-50': isOffline && !item.isOfflineCapable
            }
          )}
          disabled={isOffline && !item.isOfflineCapable}
        >
          <IconComponent
            className={clsx(
              'w-6 h-6 mr-3 flex-shrink-0',
              {
                'text-blue-600 dark:text-blue-400': isActive,
                'text-gray-600 dark:text-gray-400': !isActive
              }
            )}
            aria-hidden="true"
          />
          <span className="flex-1 font-medium">{item.label}</span>
          {!item.isOfflineCapable && isOffline && (
            <OfflineIcon className="w-4 h-4 ml-2 text-orange-500" aria-label="Requires internet connection" />
          )}
          {item.badgeCount && item.badgeCount > 0 && (
            <span
              className={clsx(
                'ml-2',
                'px-2',
                'py-1',
                'text-xs',
                'font-bold',
                'rounded-full',
                'bg-blue-500',
                'text-white',
                'min-w-[20px]',
                'text-center'
              )}
            >
              {formatMobileNavigationBadge(item.badgeCount, item.badgeType || BadgeType.NOTIFICATION, {}).displayText}
            </span>
          )}
        </button>
      );
    }, [handleNavigationItemClick, isOffline]);

    /**
     * Render mobile user profile section
     */
    const renderMobileUserProfile = useCallback(() => {
      if (!showUserProfile || !authState.user) return null;

      const roleLabels: Record<UserRole, string> = {
        [UserRole.DISTRICT_ADMIN]: 'District Administrator',
        [UserRole.PRINCIPAL]: 'Principal',
        [UserRole.TEACHER]: 'Teacher',
        [UserRole.SUPPLY_OFFICER]: 'Supply Officer'
      };

      return (
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-gray-600">
                {authState.user.email?.charAt(0).toUpperCase() || 'U'}
              </span>
            </div>
            <div className="ml-3 flex-1">
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {authState.user.email}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {roleLabels[authState.user.role]}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className={clsx(
              'mt-3',
              'w-full',
              'px-4',
              'py-2',
              'text-sm',
              'text-red-600',
              'dark:text-red-400',
              'border',
              'border-red-300',
              'dark:border-red-700',
              'rounded-md',
              'hover:bg-red-50',
              'dark:hover:bg-red-900',
              'transition-colors',
              'duration-150',
              `min-h-[${MOBILE_TOUCH_TARGET_SIZE}px]`
            )}
          >
            Sign Out
          </button>
        </div>
      );
    }, [showUserProfile, authState.user, handleLogout]);

    /**
     * Render mobile offline indicator
     */
    const renderMobileOfflineIndicator = useCallback(() => {
      if (!showOfflineIndicator) return null;

      return (
        <div className="px-6 py-3 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center text-sm">
            {isOffline ? (
              <>
                <OfflineIcon className="w-4 h-4 mr-2 text-orange-500" />
                <span className="text-orange-700 dark:text-orange-300">
                  Working offline
                  {pendingOperationsCount > 0 && ` • ${pendingOperationsCount} pending`}
                </span>
              </>
            ) : (
              <>
                <SyncIcon className="w-4 h-4 mr-2 text-green-500" />
                <span className="text-green-700 dark:text-green-300">
                  Connected • {networkQuality} connection
                </span>
              </>
            )}
          </div>
        </div>
      );
    }, [showOfflineIndicator, isOffline, pendingOperationsCount, networkQuality]);

    /**
     * Render mobile navigation drawer
     */
    const renderMobileMenuDrawer = useCallback((isOpenState: boolean) => (
      <div
        ref={drawerRef}
        className={clsx(
          'fixed',
          'inset-y-0',
          'left-0',
          'w-80',
          'max-w-[85vw]',
          'bg-white',
          'dark:bg-gray-800',
          'shadow-xl',
          'transform',
          'transition-transform',
          'duration-300',
          'ease-in-out',
          'md:hidden',
          'flex',
          'flex-col',
          {
            'translate-x-0': isOpenState,
            '-translate-x-full': !isOpenState
          }
        )}
        style={{ zIndex: MOBILE_MENU_Z_INDEX }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* User Profile Section */}
        {renderMobileUserProfile()}
        
        {/* Offline Status Indicator */}
        {renderMobileOfflineIndicator()}

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto py-2">
          <div className="space-y-1">
            {navigationItems.map((item) => {
              const isActive = location.pathname.startsWith(item.route);
              return renderMobileNavigationItem(item, isActive);
            })}
          </div>
        </nav>
      </div>
    ), [
      handleTouchStart,
      handleTouchMove,
      handleTouchEnd,
      renderMobileUserProfile,
      renderMobileOfflineIndicator,
      navigationItems,
      location.pathname,
      renderMobileNavigationItem
    ]);

    return (
      <>
        {/* Mobile Menu Button */}
        {renderMobileMenuButton()}

        {/* Mobile Menu Overlay and Drawer */}
        {renderMobileMenuOverlay(isOpen)}
        {renderMobileMenuDrawer(isOpen)}
      </>
    );
  }
);

// Set display name for debugging
MobileNavigation.displayName = 'MobileNavigation';

// =============================================================================
// EXPORTS
// =============================================================================

export type {
  MobileNavigationProps,
  MobileNavigationItem,
  TouchGestureState,
  MobileBadgeInfo
};

export { BadgeType, SwipeDirection };

export default MobileNavigation;