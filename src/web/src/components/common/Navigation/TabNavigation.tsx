/**
 * Comprehensive tab navigation component for the School Management System PWA providing
 * educational workflow-optimized tabbed interfaces with offline-first functionality,
 * role-based access control, and WCAG 2.1 AA accessibility compliance.
 * 
 * Features:
 * - Progressive Web Application tab components with offline-first functionality
 * - Educational workflow navigation for student management, supply allocation, and infrastructure
 * - WCAG 2.1 AA accessibility compliant tab navigation with keyboard support
 * - Educational design system integration with Trust Blue #1976D2 and Achievement Green #388E3C
 * - Role-based tab access control for District Admins, Principals, Teachers, and Supply Officers
 * - Mobile-first responsive design with touch-friendly 44px minimum targets
 * - Comprehensive educational iconography and visual indicators
 * - Offline sync status indicators and PWA integration
 * 
 * @fileoverview Educational tab navigation with offline-first PWA optimization
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { // ^18.2.0
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from 'react';
import clsx from 'clsx'; // ^2.0.0

// Internal imports for educational system integration
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';
import { Button } from '../Buttons/Button';
import { UserRole } from '../../../types/auth';
import {
  DashboardIcon,
  StudentIcon,
  StaffIcon,
  AttendanceIcon,
  ReportsIcon,
  SettingsIcon
} from '../../../assets/icons';
import { formatText } from '../../../utils/formatting';

// =============================================================================
// CONSTANTS AND CONFIGURATION
// =============================================================================

/** Available tab layout variants for educational interfaces */
export type TabLayout = 'horizontal' | 'vertical' | 'pills' | 'underline' | 'cards';

/** Tab sizing options with PWA touch target compliance */
export type TabSize = 'sm' | 'md' | 'lg';

/** Tab visual variants with educational design system integration */
export type TabVariant = 'default' | 'enclosed' | 'soft-rounded' | 'solid-rounded';

/** Pixel breakpoint for mobile tab layout switching */
const MOBILE_BREAKPOINT = 768;

/** Number of tabs before enabling horizontal scroll on mobile */
const TAB_SCROLL_THRESHOLD = 5;

/** Tab transition animation duration in milliseconds */
const TAB_ANIMATION_DURATION = 200;

/** Configuration for WCAG 2.1 AA tab navigation compliance */
const ACCESSIBILITY_TAB_CONFIG = {
  minTouchTarget: 44, // 44px minimum for accessibility
  focusRingWidth: 2,
  contrastRatio: 4.5,
  animationDuration: TAB_ANIMATION_DURATION
};

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Educational context metadata used in tab configuration with compliance and privacy controls
 */
export interface TabEducationalContext {
  /** Educational workflow area this tab represents */
  workflowArea: 'students' | 'staff' | 'supplies' | 'infrastructure' | 'reports' | 'settings';
  /** Data classification level for educational privacy compliance */
  dataClassification: 'public' | 'internal' | 'confidential' | 'restricted';
  /** Whether FERPA/COPPA compliance is required for this tab */
  complianceRequired: boolean;
  /** Whether audit logging is required for tab access */
  auditLogging: boolean;
  /** Whether parental consent is required for data access */
  parentalConsentRequired: boolean;
}

/**
 * Broader educational context information used throughout tab navigation
 */
export interface EducationalContext {
  /** Current school identifier */
  schoolId: string;
  /** Current academic year */
  academicYear: string;
  /** User's role in educational hierarchy */
  userRole: UserRole;
  /** Current workflow stage */
  workflowStage: string;
}

/**
 * Individual tab item structure with educational context, role-based access control, and PWA functionality
 */
export interface TabItem {
  /** Unique tab identifier */
  id: string;
  /** Display label for the tab */
  label: string;
  /** Icon component for the tab */
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  /** Tab content - can be component or lazy-loaded function */
  content: React.ReactNode | (() => React.ReactNode);
  /** Required roles to access this tab */
  requiredRoles: UserRole[];
  /** Required permissions for tab access */
  requiredPermissions: string[];
  /** Whether tab is disabled */
  disabled?: boolean;
  /** Whether tab is hidden */
  hidden?: boolean;
  /** Badge count for notifications */
  badgeCount?: number;
  /** Badge variant for different notification types */
  badgeVariant?: 'info' | 'warning' | 'error' | 'success';
  /** Whether tab supports offline functionality */
  offlineSupported?: boolean;
  /** Whether tab content should be lazy-loaded */
  lazy?: boolean;
  /** Accessibility label override */
  ariaLabel?: string;
  /** Educational context for the tab */
  educationalContext?: TabEducationalContext;
}

/**
 * Props interface for TabNavigation component configuration with educational workflow customization
 */
export interface TabNavigationProps {
  /** Array of tab items to display */
  tabs: TabItem[];
  /** Currently active tab ID */
  activeTabId: string;
  /** Callback when tab changes */
  onTabChange: (tabId: string, tabItem: TabItem) => void;
  /** Tab layout variant */
  layout?: TabLayout;
  /** Tab size */
  size?: TabSize;
  /** Tab visual variant */
  variant?: TabVariant;
  /** Whether to show offline status indicator */
  showOfflineIndicator?: boolean;
  /** Whether to allow keyboard navigation */
  allowKeyboardNavigation?: boolean;
  /** Whether to enable lazy loading for tab content */
  enableLazyLoading?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Accessibility label for the tab navigation */
  ariaLabel?: string;
  /** Educational context for the entire navigation */
  educationalContext?: EducationalContext;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Filters tab items based on user role and permissions for educational RBAC implementation
 */
function filterTabsByRole(
  tabs: TabItem[],
  userRole: UserRole,
  hasPermission: (resource: string, action: string) => boolean
): TabItem[] {
  return tabs.filter(tab => {
    // Check if tab is hidden
    if (tab.hidden) return false;

    // Check role requirements
    if (tab.requiredRoles.length > 0 && !tab.requiredRoles.includes(userRole)) {
      return false;
    }

    // Check permission requirements
    if (tab.requiredPermissions.length > 0) {
      const hasAllPermissions = tab.requiredPermissions.every(permission => {
        const [resource, action] = permission.split(':');
        return hasPermission(resource || 'general', action || 'read');
      });
      if (!hasAllPermissions) return false;
    }

    // Check educational context constraints
    if (tab.educationalContext?.complianceRequired) {
      // Additional FERPA/COPPA compliance checks would go here
      // For now, allow access if user has appropriate role
      return [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL].includes(userRole);
    }

    return true;
  });
}

/**
 * Generates CSS classes for tab layout styling with educational design system compliance
 */
function getTabLayoutClasses(
  layout: TabLayout,
  size: TabSize,
  isMobile: boolean,
  theme: any
): string {
  const baseClasses = [
    'tab-navigation',
    'flex',
    'relative',
    'overflow-hidden',
    'bg-white',
    'dark:bg-gray-800'
  ];

  // Layout-specific classes
  const layoutClasses: Record<TabLayout, string[]> = {
    horizontal: isMobile ? ['flex-col'] : ['flex-row'],
    vertical: ['flex-col', 'h-full'],
    pills: ['flex-row', 'flex-wrap', 'gap-2', 'p-2'],
    underline: ['flex-row', 'border-b', 'border-gray-200', 'dark:border-gray-600'],
    cards: ['flex-row', 'flex-wrap', 'gap-4', 'p-4']
  };

  // Size-specific classes
  const sizeClasses: Record<TabSize, string[]> = {
    sm: ['text-sm', 'gap-1'],
    md: ['text-base', 'gap-2'],
    lg: ['text-lg', 'gap-3']
  };

  // Educational theme classes
  const educationalClasses = [
    'educational-tabs',
    'font-medium',
    'transition-all',
    `duration-${TAB_ANIMATION_DURATION}`
  ];

  // Accessibility classes
  const accessibilityClasses = [
    'focus-within:ring-2',
    'focus-within:ring-primary-500',
    'focus-within:ring-offset-2'
  ];

  return clsx(
    baseClasses,
    layoutClasses[layout],
    sizeClasses[size],
    educationalClasses,
    accessibilityClasses
  );
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Comprehensive tab navigation component for School Management System PWA
 * with educational workflow optimization, role-based access control, and offline-first functionality
 */
export const TabNavigation: React.FC<TabNavigationProps> = React.memo(({
  tabs,
  activeTabId,
  onTabChange,
  layout = 'horizontal',
  size = 'md',
  variant = 'default',
  showOfflineIndicator = true,
  allowKeyboardNavigation = true,
  enableLazyLoading = true,
  className = '',
  ariaLabel = 'Navigation tabs',
  educationalContext
}) => {
  // Access authentication and theme contexts
  const { user, hasRole, hasPermission } = useAuth();
  const { currentTheme, isDarkMode, isHighContrast } = useTheme();
  const { isOffline, syncStatus } = useOfflineStatus();

  // Component state
  const [isMobile, setIsMobile] = useState(false);
  const [isOverflow, setIsOverflow] = useState(false);
  const tabContainerRef = useRef<HTMLDivElement>(null);

  // Responsive breakpoint detection
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Tab overflow detection
  useEffect(() => {
    const checkOverflow = () => {
      if (tabContainerRef.current && layout === 'horizontal') {
        const container = tabContainerRef.current;
        setIsOverflow(container.scrollWidth > container.clientWidth);
      }
    };

    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [tabs, layout]);

  // Filter tabs based on user role and permissions
  const filteredTabs = useMemo(() => {
    if (!user) return [];
    
    return filterTabsByRole(tabs, user.role, hasPermission);
  }, [tabs, user, hasPermission]);

  // Determine effective layout based on responsive state
  const effectiveLayout = useMemo((): TabLayout => {
    if (isMobile && layout === 'horizontal' && filteredTabs.length > TAB_SCROLL_THRESHOLD) {
      return 'vertical';
    }
    return layout;
  }, [layout, isMobile, filteredTabs.length]);

  // Generate container classes
  const containerClasses = useMemo(() => {
    return clsx(
      getTabLayoutClasses(effectiveLayout, size, isMobile, currentTheme),
      className
    );
  }, [effectiveLayout, size, isMobile, currentTheme, className]);

  // Handle tab selection with validation and analytics
  const handleTabChange = useCallback((tabId: string, tabItem: TabItem, event: React.MouseEvent | React.KeyboardEvent) => {
    // Prevent action if tab is disabled
    if (tabItem.disabled) {
      event.preventDefault();
      return;
    }

    // Check offline support if currently offline
    if (isOffline && !tabItem.offlineSupported) {
      // Could show a toast notification here
      console.warn(`Tab ${tabId} requires online connectivity`);
      return;
    }

    // Audit logging for educational compliance
    if (tabItem.educationalContext?.auditLogging) {
      console.info('[TabNavigation] Educational tab access logged:', {
        tabId,
        workflowArea: tabItem.educationalContext.workflowArea,
        user: user?.id,
        timestamp: new Date().toISOString(),
        compliance: tabItem.educationalContext.complianceRequired
      });
    }

    // Call the provided change handler
    onTabChange(tabId, tabItem);
  }, [isOffline, onTabChange, user]);

  // Handle keyboard navigation
  const handleKeyboardNavigation = useCallback((event: React.KeyboardEvent, currentIndex: number) => {
    if (!allowKeyboardNavigation) return;

    let targetIndex = currentIndex;
    
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowUp':
        event.preventDefault();
        targetIndex = currentIndex > 0 ? currentIndex - 1 : filteredTabs.length - 1;
        break;
      case 'ArrowRight':
      case 'ArrowDown':
        event.preventDefault();
        targetIndex = currentIndex < filteredTabs.length - 1 ? currentIndex + 1 : 0;
        break;
      case 'Home':
        event.preventDefault();
        targetIndex = 0;
        break;
      case 'End':
        event.preventDefault();
        targetIndex = filteredTabs.length - 1;
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        handleTabChange(filteredTabs[currentIndex].id, filteredTabs[currentIndex], event);
        return;
      default:
        return;
    }

    // Focus the target tab
    const tabElements = tabContainerRef.current?.querySelectorAll('[role="tab"]');
    if (tabElements && tabElements[targetIndex]) {
      (tabElements[targetIndex] as HTMLElement).focus();
    }
  }, [allowKeyboardNavigation, filteredTabs, handleTabChange]);

  // Render individual tab item
  const renderTabItem = useCallback((tab: TabItem, index: number, isActive: boolean) => {
    const Icon = tab.icon;
    const isDisabled = tab.disabled || (isOffline && !tab.offlineSupported);

    return (
      <Button
        key={tab.id}
        variant={isActive ? 'primary' : 'ghost'}
        size={size}
        disabled={isDisabled}
        className={clsx(
          'tab-item',
          'relative',
          'flex',
          'items-center',
          'gap-2',
          'whitespace-nowrap',
          'px-4',
          'py-2',
          `min-h-[${ACCESSIBILITY_TAB_CONFIG.minTouchTarget}px]`,
          {
            'bg-primary-50 dark:bg-primary-900 text-primary-700 dark:text-primary-200 border-primary-200 dark:border-primary-700': isActive,
            'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white': !isActive,
            'opacity-50 cursor-not-allowed': isDisabled,
            'border-b-2 border-transparent hover:border-primary-300': effectiveLayout === 'underline',
            'border-b-2 border-primary-500': effectiveLayout === 'underline' && isActive,
            'rounded-full bg-gray-100 dark:bg-gray-700': effectiveLayout === 'pills',
            'bg-primary-500 text-white': effectiveLayout === 'pills' && isActive,
            'rounded-lg shadow-sm border border-gray-200 dark:border-gray-600': effectiveLayout === 'cards',
            'shadow-md border-primary-200 dark:border-primary-700': effectiveLayout === 'cards' && isActive
          }
        )}
        onClick={(event) => handleTabChange(tab.id, tab, event)}
        onKeyDown={(event) => handleKeyboardNavigation(event, index)}
        role="tab"
        tabIndex={isActive ? 0 : -1}
        aria-selected={isActive}
        aria-controls={`tabpanel-${tab.id}`}
        aria-label={tab.ariaLabel || `${tab.label} tab`}
        id={`tab-${tab.id}`}
      >
        {/* Tab Icon */}
        <Icon 
          className={clsx(
            'flex-shrink-0',
            'w-5 h-5',
            {
              'text-primary-600': isActive,
              'text-gray-500 dark:text-gray-400': !isActive
            }
          )}
          aria-hidden="true"
        />

        {/* Tab Label */}
        <span className="flex-1 truncate">
          {formatText ? formatText(tab.label) : tab.label}
        </span>

        {/* Notification Badge */}
        {tab.badgeCount && tab.badgeCount > 0 && (
          <span
            className={clsx(
              'inline-flex',
              'items-center',
              'justify-center',
              'w-5 h-5',
              'text-xs',
              'font-medium',
              'rounded-full',
              'leading-none',
              {
                'bg-blue-500 text-white': tab.badgeVariant === 'info',
                'bg-yellow-500 text-white': tab.badgeVariant === 'warning',
                'bg-red-500 text-white': tab.badgeVariant === 'error',
                'bg-green-500 text-white': tab.badgeVariant === 'success',
                'bg-primary-500 text-white': !tab.badgeVariant
              }
            )}
            aria-label={`${tab.badgeCount} notifications`}
          >
            {tab.badgeCount > 99 ? '99+' : tab.badgeCount}
          </span>
        )}

        {/* Offline Indicator */}
        {isOffline && !tab.offlineSupported && (
          <span
            className="w-2 h-2 bg-orange-500 rounded-full"
            title="Requires online connection"
            aria-label="Requires online connection"
          />
        )}
      </Button>
    );
  }, [size, isOffline, effectiveLayout, handleTabChange, handleKeyboardNavigation, formatText]);

  // Render tab list container
  const renderTabList = useCallback(() => {
    return (
      <div
        ref={tabContainerRef}
        className={clsx(
          'tab-list',
          'flex',
          {
            'flex-col': effectiveLayout === 'vertical',
            'flex-row': effectiveLayout === 'horizontal',
            'flex-row flex-wrap': effectiveLayout === 'pills' || effectiveLayout === 'cards',
            'overflow-x-auto scrollbar-hide': isOverflow && effectiveLayout === 'horizontal',
            'border-b border-gray-200 dark:border-gray-600': effectiveLayout === 'underline'
          }
        )}
        role="tablist"
        aria-label={ariaLabel}
        aria-orientation={effectiveLayout === 'vertical' ? 'vertical' : 'horizontal'}
      >
        {filteredTabs.map((tab, index) => 
          renderTabItem(tab, index, tab.id === activeTabId)
        )}
      </div>
    );
  }, [filteredTabs, activeTabId, effectiveLayout, isOverflow, ariaLabel, renderTabItem]);

  // Render active tab content panel
  const renderTabPanel = useCallback(() => {
    const activeTab = filteredTabs.find(tab => tab.id === activeTabId);
    
    if (!activeTab) return null;

    const content = typeof activeTab.content === 'function' && enableLazyLoading
      ? activeTab.content()
      : activeTab.content;

    return (
      <div
        className={clsx(
          'tab-panel',
          'flex-1',
          'p-4',
          'bg-white dark:bg-gray-800',
          'transition-opacity',
          `duration-${TAB_ANIMATION_DURATION}`
        )}
        role="tabpanel"
        id={`tabpanel-${activeTab.id}`}
        aria-labelledby={`tab-${activeTab.id}`}
        tabIndex={0}
      >
        {content}
      </div>
    );
  }, [filteredTabs, activeTabId, enableLazyLoading]);

  // Render offline indicator if enabled
  const renderOfflineIndicator = useCallback(() => {
    if (!showOfflineIndicator || !isOffline) return null;

    return (
      <div className={clsx(
        'offline-indicator',
        'flex',
        'items-center',
        'gap-2',
        'px-3',
        'py-2',
        'text-sm',
        'bg-orange-100 dark:bg-orange-900',
        'text-orange-800 dark:text-orange-200',
        'border-l-4',
        'border-orange-500'
      )}>
        <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
        <span>Working offline - {syncStatus === 'pending' ? 'changes will sync when online' : 'all data synced'}</span>
      </div>
    );
  }, [showOfflineIndicator, isOffline, syncStatus]);

  // Don't render if no tabs are available after filtering
  if (filteredTabs.length === 0) {
    return null;
  }

  return (
    <div className={containerClasses}>
      {/* Offline Status Indicator */}
      {renderOfflineIndicator()}

      {/* Tab List */}
      {renderTabList()}

      {/* Tab Content Panel */}
      {renderTabPanel()}

      {/* Screen Reader Status Announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {isOffline ? 'Working in offline mode' : 'Online mode active'}
      </div>
    </div>
  );
});

// Set display name for debugging
TabNavigation.displayName = 'TabNavigation';

// =============================================================================
// EXPORTS
// =============================================================================

export default TabNavigation;

// Export all types and interfaces
export type {
  TabNavigationProps,
  TabItem,
  TabLayout,
  TabSize,
  TabVariant,
  TabEducationalContext,
  EducationalContext
};