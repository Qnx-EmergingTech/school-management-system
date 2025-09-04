/**
 * Comprehensive PWA Layout Component for School Management System
 * Offline-First Educational Interface with Role-Based Access Control
 * 
 * Provides structural foundation for educational PWA with comprehensive offline capabilities,
 * role-based interface orchestration, educational context awareness, and FERPA/COPPA compliant
 * accessibility features. Implements app shell pattern with Header, Sidebar, Footer components,
 * error boundaries, responsive design, and seamless offline-to-online transitions.
 * 
 * Features:
 * - PWA app shell architecture with offline-first design
 * - Role-based layout orchestration for Principal, Teacher, Supply Officer, District Admin
 * - Mobile-first responsive design with adaptive breakpoints 
 * - WCAG 2.1 AA accessibility compliance with educational focus
 * - Comprehensive error boundaries with educational context and recovery options
 * - Real-time offline status monitoring with sync indicators
 * - Educational workflow optimization with priority-based layout adaptation
 * - FERPA/COPPA compliant audit logging and privacy protection
 * - Touch-optimized interactions for educational devices
 * - Progressive enhancement with graceful degradation
 * 
 * @fileoverview Main layout component providing PWA foundation for educational management
 * @version 1.0.0
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @author School Management System Team
 * @since 2024
 */

import React, { // ^18.2.0
  useState,
  useEffect,
  useCallback,
  useMemo,
  useLayoutEffect
} from 'react';

// React Router integration for content area rendering
import { Outlet, useLocation } from 'react-router-dom'; // ^6.8.0

// Conditional CSS class utility for responsive styling
import classNames from 'classnames'; // ^2.3.0

// Core layout components for app shell architecture
import { Header } from './Header';
import { Sidebar } from './Sidebar';  
import { Footer } from './Footer';
import { ErrorBoundary } from '../ErrorBoundary/ErrorBoundary';
import { LoadingSpinner } from '../Loading/LoadingSpinner';

// Context providers for state management and feature integration
import { useAuth } from '../../../contexts/AuthContext';
import { useTheme } from '../../../contexts/ThemeContext';
import { useOfflineContext } from '../../../contexts/OfflineContext';

// Type definitions for authentication and role-based access
import { UserRole } from '../../../types/auth';

// Configuration constants for layout behavior and responsive design
import { 
  PWA_CONFIG,
  EDUCATIONAL_CONFIG 
} from '../../../constants/config';

// =============================================================================
// GLOBAL CONSTANTS FOR LAYOUT MANAGEMENT
// =============================================================================

/** Layout container identifier for accessibility and testing */
const LAYOUT_CONTAINER_ID = 'school-management-layout';

/** Pixel width below which sidebar auto-collapses for mobile/tablet */
const SIDEBAR_COLLAPSE_BREAKPOINT = 1024;

/** Desktop header height in pixels for layout calculations */
const HEADER_HEIGHT_DESKTOP = 64;

/** Mobile header height in pixels for responsive layout */
const HEADER_HEIGHT_MOBILE = 56;

/** Footer height in pixels for layout content area calculations */
const FOOTER_HEIGHT = 48;

/** Expanded sidebar width in pixels for desktop layout */
const SIDEBAR_WIDTH_EXPANDED = 256;

/** Collapsed sidebar width in pixels for minimal navigation */
const SIDEBAR_WIDTH_COLLAPSED = 64;

/** Layout transition animation duration in milliseconds */
const LAYOUT_ANIMATION_DURATION = 200;

/** Priority order for educational workflow layout optimization */
const EDUCATIONAL_LAYOUT_PRIORITY = { 
  attendance: 1, 
  enrollment: 2, 
  supply: 3, 
  infrastructure: 4, 
  reports: 5 
};

/** Responsive design breakpoints for mobile-first layout adaptation */
const BREAKPOINTS = {
  mobile: 768,    // 320-768px
  tablet: 1024,   // 768-1024px  
  desktop: 1440   // 1024-1440px
};

/** Layout configuration constants for consistent spacing and dimensions */
const LAYOUT_CONFIG = {
  defaultSidebarCollapsed: false,
  headerHeight: HEADER_HEIGHT_DESKTOP,
  footerHeight: FOOTER_HEIGHT,
  sidebarWidth: SIDEBAR_WIDTH_EXPANDED
};

// =============================================================================
// TYPE DEFINITIONS FOR LAYOUT COMPONENT
// =============================================================================

/**
 * Props interface for Layout component configuration and customization
 */
export interface LayoutProps {
  /** Child components to render in main content area */
  children?: React.ReactNode;
  /** Additional CSS class names for layout container */
  className?: string;
  /** Whether to show sidebar navigation (default: true) */
  showSidebar?: boolean;
  /** Whether to show header navigation (default: true) */
  showHeader?: boolean;
  /** Whether to show footer status bar (default: true) */
  showFooter?: boolean;
  /** Force sidebar collapsed state (overrides responsive behavior) */
  sidebarCollapsed?: boolean;
  /** Enable error boundary wrapper (default: true) */
  enableErrorBoundary?: boolean;
  /** Educational context for layout customization */
  educationalContext?: EducationalContext | null;
  /** Navigation event handler */
  onNavigate?: (route: string) => void;
  /** Sidebar toggle event handler */
  onSidebarToggle?: () => void;
  /** Error event handler */
  onError?: (error: Error) => void;
}

/**
 * Interface for comprehensive layout configuration with role-specific settings
 */
export interface LayoutConfiguration {
  /** Show header navigation bar */
  showHeader: boolean;
  /** Show sidebar navigation panel */
  showSidebar: boolean;
  /** Show footer status bar */
  showFooter: boolean;
  /** Sidebar collapsed state */
  sidebarCollapsed: boolean;
  /** Header configuration settings */
  headerConfiguration: HeaderConfig;
  /** Sidebar configuration settings */
  sidebarConfiguration: SidebarConfig;
  /** Footer configuration settings */
  footerConfiguration: FooterConfig;
  /** Current responsive breakpoint */
  responsiveBreakpoint: ResponsiveBreakpoint;
  /** Accessibility mode settings */
  accessibilityMode: AccessibilityMode;
  /** Educational features enabled */
  educationalFeatures: EducationalFeature[];
}

/**
 * Interface for responsive design state tracking and breakpoint management
 */
export interface ResponsiveState {
  /** Current responsive breakpoint category */
  breakpoint: ResponsiveBreakpoint;
  /** Current viewport width in pixels */
  viewportWidth: number;
  /** Current viewport height in pixels */
  viewportHeight: number;
  /** Whether current viewport is mobile size */
  isMobile: boolean;
  /** Whether current viewport is tablet size */
  isTablet: boolean;
  /** Whether current viewport is desktop size */
  isDesktop: boolean;
  /** Current device orientation */
  orientation: 'portrait' | 'landscape';
}

/**
 * Interface for calculated content area dimensions and positioning
 */
export interface ContentDimensions {
  /** Available content width in pixels */
  width: number;
  /** Available content height in pixels */
  height: number;
  /** Top offset from viewport top */
  top: number;
  /** Left offset from viewport left */
  left: number;
  /** Top padding for content */
  paddingTop: number;
  /** Bottom padding for content */
  paddingBottom: number;
  /** Left padding for content */
  paddingLeft: number;
  /** Right padding for content */
  paddingRight: number;
}

/**
 * Interface for navigation configuration options with educational context
 */
export interface NavigationOptions {
  /** Preserve scroll position on navigation */
  preserveScroll: boolean;
  /** Replace current history entry */
  replaceHistory: boolean;
  /** Educational context for navigation */
  educationalContext?: EducationalContext;
  /** Require authentication for route */
  requiresAuth: boolean;
  /** Route available offline */
  offlineAvailable: boolean;
}

/**
 * Educational context interface for layout customization
 */
interface EducationalContext {
  schoolId: string;
  schoolName: string;
  academicYear: string;
  userRole: UserRole;
  ferpaProtected: boolean;
}

/**
 * Responsive breakpoint enumeration
 */
type ResponsiveBreakpoint = 'mobile' | 'tablet' | 'desktop' | 'large-desktop';

/**
 * Accessibility mode configuration
 */
type AccessibilityMode = 'standard' | 'high-contrast' | 'large-text' | 'screen-reader';

/**
 * Educational feature enablement flags
 */
type EducationalFeature = 'attendance' | 'grades' | 'supplies' | 'infrastructure' | 'reports';

/**
 * Header configuration interface
 */
interface HeaderConfig {
  showLogo: boolean;
  showUserMenu: boolean;
  showOfflineIndicator: boolean;
}

/**
 * Sidebar configuration interface
 */
interface SidebarConfig {
  variant: 'full' | 'compact' | 'minimal';
  showIcons: boolean;
  collapsible: boolean;
}

/**
 * Footer configuration interface
 */
interface FooterConfig {
  showSyncStatus: boolean;
  showCompliance: boolean;
  compactMode: boolean;
}

// =============================================================================
// LAYOUT UTILITY FUNCTIONS
// =============================================================================

/**
 * Determines current responsive breakpoint based on viewport width
 * 
 * @param width - Current viewport width in pixels
 * @returns ResponsiveBreakpoint category for current screen size
 */
function getResponsiveBreakpoint(width: number): ResponsiveBreakpoint {
  if (width < BREAKPOINTS.mobile) return 'mobile';
  if (width < BREAKPOINTS.tablet) return 'tablet';
  if (width < BREAKPOINTS.desktop) return 'desktop';
  return 'large-desktop';
}

/**
 * Generates comprehensive layout configuration based on user role and context
 * 
 * @param user - Authenticated user with role and preferences
 * @param responsive - Current responsive design state
 * @param educationalContext - Current educational workflow context
 * @returns Complete layout configuration object
 */
function getLayoutConfiguration(
  user: any,
  responsive: ResponsiveState,
  educationalContext: EducationalContext | null
): LayoutConfiguration {
  const isMobile = responsive.isMobile;
  const role = user?.role;

  // Base configuration with responsive adaptations
  const baseConfig: LayoutConfiguration = {
    showHeader: true,
    showSidebar: !isMobile, // Hide sidebar on mobile by default
    showFooter: true,
    sidebarCollapsed: isMobile || responsive.viewportWidth < SIDEBAR_COLLAPSE_BREAKPOINT,
    headerConfiguration: {
      showLogo: true,
      showUserMenu: true,
      showOfflineIndicator: true
    },
    sidebarConfiguration: {
      variant: isMobile ? 'minimal' : 'full',
      showIcons: true,
      collapsible: true
    },
    footerConfiguration: {
      showSyncStatus: true,
      showCompliance: true,
      compactMode: isMobile
    },
    responsiveBreakpoint: responsive.breakpoint,
    accessibilityMode: 'standard',
    educationalFeatures: ['attendance', 'grades', 'supplies', 'infrastructure', 'reports']
  };

  // Role-specific customizations
  switch (role) {
    case UserRole.PRINCIPAL:
      return {
        ...baseConfig,
        educationalFeatures: ['attendance', 'grades', 'supplies', 'infrastructure', 'reports'],
        sidebarConfiguration: {
          ...baseConfig.sidebarConfiguration,
          variant: 'full'
        }
      };

    case UserRole.TEACHER:
      return {
        ...baseConfig,
        educationalFeatures: ['attendance', 'grades'],
        sidebarConfiguration: {
          ...baseConfig.sidebarConfiguration,
          variant: isMobile ? 'minimal' : 'compact'
        }
      };

    case UserRole.SUPPLY_OFFICER:
      return {
        ...baseConfig,
        educationalFeatures: ['supplies', 'infrastructure'],
        sidebarConfiguration: {
          ...baseConfig.sidebarConfiguration,
          variant: 'compact'
        }
      };

    case UserRole.DISTRICT_ADMIN:
      return {
        ...baseConfig,
        educationalFeatures: ['attendance', 'grades', 'supplies', 'infrastructure', 'reports'],
        sidebarConfiguration: {
          ...baseConfig.sidebarConfiguration,
          variant: 'full'
        }
      };

    default:
      return baseConfig;
  }
}

/**
 * Calculates main content area dimensions based on layout components
 * 
 * @param sidebarCollapsed - Current sidebar collapse state
 * @param breakpoint - Current responsive breakpoint
 * @returns ContentDimensions with calculated measurements
 */
function calculateContentDimensions(
  sidebarCollapsed: boolean, 
  breakpoint: ResponsiveBreakpoint
): ContentDimensions {
  const headerHeight = breakpoint === 'mobile' ? HEADER_HEIGHT_MOBILE : HEADER_HEIGHT_DESKTOP;
  const sidebarWidth = sidebarCollapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED;
  const showSidebar = breakpoint !== 'mobile';

  return {
    width: showSidebar ? window.innerWidth - sidebarWidth : window.innerWidth,
    height: window.innerHeight - headerHeight - FOOTER_HEIGHT,
    top: headerHeight,
    left: showSidebar ? sidebarWidth : 0,
    paddingTop: 16,
    paddingBottom: 16,
    paddingLeft: 16,
    paddingRight: 16
  };
}

// =============================================================================
// MAIN LAYOUT COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Main layout component providing comprehensive PWA structural foundation
 * with offline-first architecture and educational context awareness
 */
export const Layout: React.FC<LayoutProps> = ({
  children,
  className,
  showSidebar = true,
  showHeader = true,
  showFooter = true,
  sidebarCollapsed: forcedSidebarCollapsed,
  enableErrorBoundary = true,
  educationalContext = null,
  onNavigate,
  onSidebarToggle,
  onError
}) => {
  // =============================================================================
  // CONTEXT AND STATE MANAGEMENT
  // =============================================================================

  // Authentication context for role-based layout
  const { 
    state: authState, 
    user, 
    isAuthenticated, 
    hasRole 
  } = useAuth();

  // Theme context for styling and accessibility
  const { 
    currentTheme, 
    isDarkMode, 
    isHighContrast, 
    isLoading: themeLoading 
  } = useTheme();

  // Offline context for PWA capabilities
  const {
    isOffline,
    isOnline,
    emergencyMode,
    syncStatus,
    educationalContext: offlineEducationalContext,
    isLoading: offlineLoading
  } = useOfflineContext();

  // Current route location for navigation context
  const location = useLocation();

  // =============================================================================
  // LOCAL STATE MANAGEMENT
  // =============================================================================

  // Responsive design state
  const [responsiveState, setResponsiveState] = useState<ResponsiveState>(() => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const height = typeof window !== 'undefined' ? window.innerHeight : 768;
    return {
      breakpoint: getResponsiveBreakpoint(width),
      viewportWidth: width,
      viewportHeight: height,
      isMobile: width < BREAKPOINTS.mobile,
      isTablet: width >= BREAKPOINTS.mobile && width < BREAKPOINTS.tablet,
      isDesktop: width >= BREAKPOINTS.tablet,
      orientation: width > height ? 'landscape' : 'portrait'
    };
  });

  // Sidebar collapse state management
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    // Use forced state if provided, otherwise determine from responsive state
    if (forcedSidebarCollapsed !== undefined) return forcedSidebarCollapsed;
    return responsiveState.isMobile || responsiveState.viewportWidth < SIDEBAR_COLLAPSE_BREAKPOINT;
  });

  // Loading state for layout initialization
  const [isLayoutLoading, setIsLayoutLoading] = useState<boolean>(true);

  // Error state for layout-level errors
  const [layoutError, setLayoutError] = useState<string | null>(null);

  // =============================================================================
  // COMPUTED VALUES AND MEMOIZATION
  // =============================================================================

  // Calculate layout configuration based on current context
  const layoutConfiguration = useMemo<LayoutConfiguration>(() => {
    return getLayoutConfiguration(user, responsiveState, educationalContext || offlineEducationalContext);
  }, [user, responsiveState, educationalContext, offlineEducationalContext]);

  // Calculate content area dimensions
  const contentDimensions = useMemo<ContentDimensions>(() => {
    return calculateContentDimensions(sidebarCollapsed, responsiveState.breakpoint);
  }, [sidebarCollapsed, responsiveState.breakpoint]);

  // Determine if layout components should be displayed
  const shouldShowHeader = showHeader && layoutConfiguration.showHeader;
  const shouldShowSidebar = showSidebar && layoutConfiguration.showSidebar;
  const shouldShowFooter = showFooter && layoutConfiguration.showFooter;

  // Check if system is ready for user interaction
  const isSystemReady = isAuthenticated && !authState.isLoading && !themeLoading && !offlineLoading && !isLayoutLoading;

  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================

  /**
   * Handles sidebar collapse/expand toggle with accessibility and persistence
   */
  const handleSidebarToggle = useCallback((): void => {
    try {
      const newCollapsedState = !sidebarCollapsed;
      setSidebarCollapsed(newCollapsedState);

      // Persist user preference
      if (typeof window !== 'undefined') {
        localStorage.setItem('sms-sidebar-collapsed', JSON.stringify(newCollapsedState));
      }

      // Announce state change to screen readers
      const announcement = newCollapsedState ? 'Sidebar collapsed' : 'Sidebar expanded';
      const ariaLive = document.getElementById('aria-live-region');
      if (ariaLive) {
        ariaLive.textContent = announcement;
      }

      // Call external handler if provided
      onSidebarToggle?.();
    } catch (error) {
      console.error('Sidebar toggle failed:', error);
      setLayoutError('Failed to toggle sidebar');
    }
  }, [sidebarCollapsed, onSidebarToggle]);

  /**
   * Handles navigation with educational context and accessibility
   */
  const handleNavigationChange = useCallback(async (
    route: string, 
    options: NavigationOptions = {
      preserveScroll: false,
      replaceHistory: false,
      requiresAuth: true,
      offlineAvailable: false
    }
  ): Promise<void> => {
    try {
      // Validate route access permissions
      if (options.requiresAuth && !isAuthenticated) {
        throw new Error('Authentication required for navigation');
      }

      // Check offline availability
      if (isOffline && !options.offlineAvailable) {
        throw new Error('Route not available offline');
      }

      // Auto-collapse sidebar on mobile navigation
      if (responsiveState.isMobile && !sidebarCollapsed) {
        setSidebarCollapsed(true);
      }

      // Update document title for accessibility
      const routeTitle = `School Management System - ${route}`;
      document.title = routeTitle;

      // Call external navigation handler
      onNavigate?.(route);
    } catch (error) {
      console.error('Navigation failed:', error);
      setLayoutError(`Navigation to ${route} failed`);
      onError?.(error as Error);
    }
  }, [isAuthenticated, isOffline, responsiveState.isMobile, sidebarCollapsed, onNavigate, onError]);

  /**
   * Handles responsive breakpoint changes with layout adaptation
   */
  const handleResponsiveBreakpoint = useCallback((width: number, height: number): void => {
    try {
      const newBreakpoint = getResponsiveBreakpoint(width);
      const newResponsiveState: ResponsiveState = {
        breakpoint: newBreakpoint,
        viewportWidth: width,
        viewportHeight: height,
        isMobile: width < BREAKPOINTS.mobile,
        isTablet: width >= BREAKPOINTS.mobile && width < BREAKPOINTS.tablet,
        isDesktop: width >= BREAKPOINTS.tablet,
        orientation: width > height ? 'landscape' : 'portrait'
      };

      setResponsiveState(newResponsiveState);

      // Auto-collapse sidebar on mobile
      if (newResponsiveState.isMobile && !sidebarCollapsed) {
        setSidebarCollapsed(true);
      } else if (newResponsiveState.isDesktop && forcedSidebarCollapsed === undefined) {
        // Auto-expand sidebar on desktop if not forced
        setSidebarCollapsed(false);
      }
    } catch (error) {
      console.error('Responsive breakpoint handling failed:', error);
      setLayoutError('Failed to update responsive layout');
    }
  }, [sidebarCollapsed, forcedSidebarCollapsed]);

  /**
   * Handles layout-level errors with educational context
   */
  const handleLayoutError = useCallback((error: Error, errorInfo?: any): void => {
    try {
      console.error('Layout error:', error, errorInfo);
      setLayoutError(error.message);

      // Log error for educational compliance and debugging
      const errorData = {
        error: error.message,
        stack: error.stack,
        context: 'Layout',
        user: user?.id,
        route: location.pathname,
        timestamp: new Date().toISOString()
      };

      // Store error locally for offline analysis
      if (typeof window !== 'undefined') {
        const errors = JSON.parse(localStorage.getItem('sms-layout-errors') || '[]');
        errors.push(errorData);
        localStorage.setItem('sms-layout-errors', JSON.stringify(errors.slice(-50))); // Keep last 50 errors
      }

      onError?.(error);
    } catch (handlerError) {
      console.error('Error handler failed:', handlerError);
    }
  }, [user, location.pathname, onError]);

  // =============================================================================
  // LIFECYCLE AND EFFECTS
  // =============================================================================

  /**
   * Initialize layout state and setup event listeners
   */
  useLayoutEffect(() => {
    const initializeLayout = async (): Promise<void> => {
      try {
        setIsLayoutLoading(true);

        // Load saved sidebar preference
        if (typeof window !== 'undefined' && forcedSidebarCollapsed === undefined) {
          const savedCollapsed = localStorage.getItem('sms-sidebar-collapsed');
          if (savedCollapsed !== null) {
            setSidebarCollapsed(JSON.parse(savedCollapsed));
          }
        }

        // Setup resize listener for responsive behavior
        const handleResize = (): void => {
          handleResponsiveBreakpoint(window.innerWidth, window.innerHeight);
        };

        window.addEventListener('resize', handleResize);
        
        // Setup orientation change listener
        const handleOrientationChange = (): void => {
          setTimeout(() => {
            handleResponsiveBreakpoint(window.innerWidth, window.innerHeight);
          }, 100); // Delay to allow for orientation change completion
        };

        window.addEventListener('orientationchange', handleOrientationChange);

        setIsLayoutLoading(false);

        // Cleanup function
        return () => {
          window.removeEventListener('resize', handleResize);
          window.removeEventListener('orientationchange', handleOrientationChange);
        };
      } catch (error) {
        console.error('Layout initialization failed:', error);
        setLayoutError('Failed to initialize layout');
        setIsLayoutLoading(false);
      }
    };

    initializeLayout();
  }, [forcedSidebarCollapsed, handleResponsiveBreakpoint]);

  /**
   * Update sidebar state based on forced prop changes
   */
  useEffect(() => {
    if (forcedSidebarCollapsed !== undefined) {
      setSidebarCollapsed(forcedSidebarCollapsed);
    }
  }, [forcedSidebarCollapsed]);

  /**
   * Clear layout errors after successful navigation
   */
  useEffect(() => {
    if (layoutError) {
      const timer = setTimeout(() => {
        setLayoutError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [layoutError, location.pathname]);

  // =============================================================================
  // RENDER LOGIC
  // =============================================================================

  // Show loading spinner during initialization
  if (!isSystemReady) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <LoadingSpinner 
          size="large"
          educationalContext={educationalContext || offlineEducationalContext}
          syncAware={true}
        />
      </div>
    );
  }

  // Layout container classes with responsive and theme support
  const layoutClasses = classNames(
    'layout-container',
    'flex',
    'min-h-screen',
    'bg-gray-50',
    'dark:bg-gray-900',
    'transition-colors',
    'duration-200',
    {
      'layout-mobile': responsiveState.isMobile,
      'layout-tablet': responsiveState.isTablet,
      'layout-desktop': responsiveState.isDesktop,
      'layout-offline': isOffline,
      'layout-emergency': emergencyMode,
      'layout-high-contrast': isHighContrast,
      'layout-sidebar-collapsed': sidebarCollapsed,
      'layout-sidebar-expanded': !sidebarCollapsed,
    },
    className
  );

  // Main content area classes
  const contentAreaClasses = classNames(
    'main-content-area',
    'flex',
    'flex-col',
    'flex-1',
    'transition-all',
    `duration-${LAYOUT_ANIMATION_DURATION}`,
    {
      'ml-0': !shouldShowSidebar || responsiveState.isMobile,
      'ml-16': shouldShowSidebar && sidebarCollapsed && !responsiveState.isMobile,
      'ml-64': shouldShowSidebar && !sidebarCollapsed && !responsiveState.isMobile,
    }
  );

  // Content wrapper with proper padding and constraints
  const contentWrapperClasses = classNames(
    'content-wrapper',
    'flex-1',
    'flex',
    'flex-col',
    'min-h-0', // Allows flex shrinking
    {
      'pt-14': responsiveState.isMobile, // Mobile header height
      'pt-16': !responsiveState.isMobile, // Desktop header height
    }
  );

  // Inner content classes for Outlet
  const innerContentClasses = classNames(
    'inner-content',
    'flex-1',
    'p-4',
    'md:p-6',
    'lg:p-8',
    'overflow-auto',
    'focus:outline-none'
  );

  // Error display component
  const ErrorDisplay = () => layoutError ? (
    <div 
      className="bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-200 px-4 py-3 rounded mb-4"
      role="alert"
      aria-live="assertive"
    >
      <div className="flex items-center">
        <svg 
          className="w-5 h-5 mr-2" 
          fill="currentColor" 
          viewBox="0 0 20 20"
          aria-hidden="true"
        >
          <path 
            fillRule="evenodd" 
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" 
            clipRule="evenodd" 
          />
        </svg>
        <span>{layoutError}</span>
        <button
          className="ml-auto px-2 py-1 text-sm underline hover:no-underline focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
          onClick={() => setLayoutError(null)}
          aria-label="Dismiss error message"
        >
          Dismiss
        </button>
      </div>
    </div>
  ) : null;

  // Render layout with or without error boundary
  const layoutContent = (
    <div 
      id={LAYOUT_CONTAINER_ID}
      className={layoutClasses}
      role="application"
      aria-label="School Management System Application"
    >
      {/* ARIA live region for announcements */}
      <div 
        id="aria-live-region"
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
      />

      {/* Skip to main content link for accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-md focus:top-4 focus:left-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        Skip to main content
      </a>

      {/* Header Navigation */}
      {shouldShowHeader && (
        <Header
          showLogo={layoutConfiguration.headerConfiguration.showLogo}
          showUserMenu={layoutConfiguration.headerConfiguration.showUserMenu}
          showOfflineIndicator={layoutConfiguration.headerConfiguration.showOfflineIndicator}
          onNavigate={handleNavigationChange}
        />
      )}

      <div className="flex flex-1">
        {/* Sidebar Navigation */}
        {shouldShowSidebar && (
          <Sidebar
            collapsed={sidebarCollapsed}
            showIcons={layoutConfiguration.sidebarConfiguration.showIcons}
            onNavigate={handleNavigationChange}
            onToggle={handleSidebarToggle}
          />
        )}

        {/* Main Content Area */}
        <div className={contentAreaClasses}>
          <div className={contentWrapperClasses}>
            {/* Error Display */}
            <ErrorDisplay />

            {/* Main Content */}
            <main 
              id="main-content"
              className={innerContentClasses}
              role="main"
              aria-label="Main content area"
              tabIndex={-1}
            >
              {children || <Outlet />}
            </main>
          </div>

          {/* Footer Status Bar */}
          {shouldShowFooter && (
            <Footer
              showSyncStatus={layoutConfiguration.footerConfiguration.showSyncStatus}
              showCompliance={layoutConfiguration.footerConfiguration.showCompliance}
              compactMode={layoutConfiguration.footerConfiguration.compactMode}
            />
          )}
        </div>
      </div>
    </div>
  );

  // Return layout with optional error boundary
  if (enableErrorBoundary) {
    return (
      <ErrorBoundary
        fallbackComponent={({ error, resetError }) => (
          <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
            <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
              <div className="flex items-center mb-4">
                <svg 
                  className="w-8 h-8 text-red-500 mr-3" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" 
                  />
                </svg>
                <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                  Application Error
                </h1>
              </div>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                The school management system encountered an error. This has been logged for analysis.
              </p>
              <div className="space-y-3">
                <button
                  onClick={resetError}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
                >
                  Try Again
                </button>
                <button
                  onClick={() => window.location.reload()}
                  className="w-full px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-gray-100 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
                >
                  Reload Application
                </button>
              </div>
            </div>
          </div>
        )}
        enableAnalytics={true}
        onError={handleLayoutError}
      >
        {layoutContent}
      </ErrorBoundary>
    );
  }

  return layoutContent;
};

// =============================================================================
// COMPONENT EXPORTS
// =============================================================================

export default Layout;
export type {
  LayoutProps,
  LayoutConfiguration,
  ResponsiveState,
  ContentDimensions,
  NavigationOptions
};