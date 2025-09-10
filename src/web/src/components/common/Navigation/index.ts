/**
 * Central barrel export file for the School Management System PWA navigation components.
 * 
 * This TypeScript module serves as the unified access point for all navigation-related components,
 * types, and utilities, providing a clean API for importing navigation functionality throughout
 * the educational application. Implements barrel pattern for optimal tree-shaking, consistent
 * import patterns, and centralized navigation component management with role-based access control
 * and offline-first PWA functionality.
 * 
 * Features:
 * - Progressive Web Application Navigation Architecture with offline-first functionality
 * - Role-Based Navigation Interface Workflows for District Admin, Principal, Teacher, and Supply Officer
 * - Educational Navigation Component Organization with hierarchical structure
 * - Offline-First Navigation UI Patterns with sync status indicators
 * - Accessibility-First Navigation Design with WCAG 2.1 AA compliance
 * - Mobile-First Responsive Navigation with touch-friendly interactions
 * 
 * @fileoverview Navigation components barrel export with educational context and PWA optimization
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// =============================================================================
// GLOBAL CONSTANTS AND VERSION INFORMATION
// =============================================================================

/** Version identifier for navigation component exports */
export const NAVIGATION_EXPORT_VERSION = '1.0.0';

/** Module identifier for barrel export pattern */
export const BARREL_EXPORT_MODULE = '@/components/common/Navigation';

// =============================================================================
// MAIN NAVIGATION COMPONENT EXPORTS
// =============================================================================

// Import and re-export MainNavigation component with all related types
export { 
  MainNavigation,
  type MainNavigationProps,
  type NavigationItem,
  type NavigationSection,
  type BadgeInfo
} from './MainNavigation';

// =============================================================================
// MOBILE NAVIGATION COMPONENT EXPORTS
// =============================================================================

// Import and re-export MobileNavigation component with mobile-specific types
export {
  MobileNavigation,
  type MobileNavigationProps,
  type MobileNavigationItem,
  type TouchGestureState,
  type MobileBadgeInfo,
  BadgeType,
  SwipeDirection
} from './MobileNavigation';

// =============================================================================
// BREADCRUMB NAVIGATION COMPONENT EXPORTS
// =============================================================================

// Import and re-export BreadcrumbNavigation component with educational context types
export {
  BreadcrumbNavigation,
  type BreadcrumbNavigationProps,
  type BreadcrumbItem,
  type EducationalContext,
  PrivacyLevel
} from './BreadcrumbNavigation';

// =============================================================================
// TAB NAVIGATION COMPONENT EXPORTS
// =============================================================================

// Import and re-export TabNavigation component with comprehensive tab management types
export {
  TabNavigation,
  type TabNavigationProps,
  type TabItem,
  type TabLayout,
  type TabSize,
  type TabVariant,
  type TabEducationalContext
} from './TabNavigation';

// =============================================================================
// ENHANCED TYPE DEFINITIONS FOR BARREL EXPORT
// =============================================================================

/**
 * Enhanced TouchGestureAction interface for mobile navigation with educational-specific
 * interaction patterns and accessibility feedback options
 */
export interface TouchGestureAction {
  /** Type of gesture that triggers this action */
  gesture: 'swipe-left' | 'swipe-right' | 'long-press' | 'double-tap';
  /** Action callback function to execute */
  action: () => void;
  /** Whether this gesture action is currently enabled */
  isEnabled: boolean;
  /** Type of feedback to provide when gesture is performed */
  feedback: 'haptic' | 'visual' | 'audio' | 'none';
}

/**
 * Comprehensive NavigationItem interface for educational context with enhanced features
 * including hierarchical organization, offline support, and accessibility compliance
 */
export interface NavigationItem {
  /** Unique identifier for navigation item */
  id: string;
  /** Display label for navigation item with educational context */
  label: string;
  /** Icon component for visual navigation enhancement */
  icon: React.FC<React.SVGProps<SVGSVGElement>>;
  /** Route path for client-side navigation */
  route: string;
  /** Required roles for access control and RBAC enforcement */
  requiredRoles: import('../../../types/auth').UserRole[];
  /** Required permissions for granular access control */
  requiredPermissions: string[];
  /** Whether this navigation item supports offline functionality */
  isOfflineSupported: boolean;
  /** Optional notification badge count for real-time updates */
  badgeCount?: number;
  /** Whether this is a new feature requiring user attention */
  isNew?: boolean;
  /** Child navigation items for hierarchical structure */
  children?: NavigationItem[];
}

/**
 * Enhanced NavigationSection interface for educational workflow organization
 * with role-based access control, collapsible functionality, and priority ordering
 */
export interface NavigationSection {
  /** Unique identifier for navigation section */
  id: string;
  /** Section title for educational workflow organization */
  title: string;
  /** Optional section description for additional context */
  description?: string;
  /** Array of navigation items within this section */
  items: NavigationItem[];
  /** Whether section can be collapsed for space optimization */
  isCollapsible: boolean;
  /** Whether section is expanded by default */
  isDefaultOpen: boolean;
  /** Required roles for section access control */
  requiredRoles: import('../../../types/auth').UserRole[];
  /** Priority level for section ordering (lower numbers = higher priority) */
  priority: number;
}

/**
 * Enhanced MobileNavigationItem interface optimized for touch interactions,
 * gesture controls, and mobile educational workflow patterns
 */
export interface MobileNavigationItem {
  /** Unique identifier for mobile navigation item */
  id: string;
  /** Display label for the mobile navigation item */
  label: string;
  /** Icon component for visual navigation enhancement */
  icon: React.FC<React.SVGProps<SVGSVGElement>>;
  /** Route path for mobile navigation */
  route: string;
  /** Whether item is optimized for touch interactions */
  isTouchOptimized: boolean;
  /** Available gesture actions for this item */
  gestureActions: TouchGestureAction[];
  /** Whether item should appear in quick access area */
  quickAccess: boolean;
}

/**
 * Enhanced BreadcrumbItem interface with educational context, privacy controls,
 * and FERPA/COPPA compliance for hierarchical navigation
 */
export interface BreadcrumbItem {
  /** Unique identifier for breadcrumb item */
  id: string;
  /** Display label for breadcrumb item */
  label: string;
  /** Route path for breadcrumb navigation */
  route: string;
  /** Whether this is the currently active breadcrumb item */
  isActive: boolean;
  /** Whether breadcrumb item can be clicked for navigation */
  isClickable: boolean;
  /** Educational context information for workflow awareness */
  educationalContext?: EducationalContext;
  /** Required role for accessing this breadcrumb level */
  requiredRole?: import('../../../types/auth').UserRole;
  /** Whether breadcrumb item is available offline */
  offlineSupported: boolean;
  /** Privacy level for educational data classification */
  privacyLevel: PrivacyLevel;
}

/**
 * Enhanced TabItem interface with comprehensive educational workflow support,
 * role-based visibility control, and notification badge system
 */
export interface TabItem {
  /** Unique tab identifier */
  id: string;
  /** Display label for the tab */
  label: string;
  /** Icon component for the tab */
  icon: React.FC<React.SVGProps<SVGSVGElement>>;
  /** Tab content - can be component or React node */
  content: React.ReactNode;
  /** Whether tab is currently visible to user */
  isVisible: boolean;
  /** Whether tab is disabled */
  isDisabled: boolean;
  /** Required role to access this tab */
  requiredRole?: import('../../../types/auth').UserRole;
  /** Badge count for notifications */
  badgeCount?: number;
  /** Educational context for tab workflow integration */
  educationalContext?: EducationalContext;
}

/**
 * Enhanced EducationalContext interface for comprehensive educational workflow
 * support including school-specific information and workflow stages
 */
export interface EducationalContext {
  /** Current school identifier */
  schoolId: string;
  /** Current school name for display purposes */
  schoolName: string;
  /** Current academic year */
  academicYear: string;
  /** Type of educational entity this context represents */
  entityType: 'student' | 'class' | 'staff' | 'supply' | 'infrastructure';
  /** Unique identifier for the educational entity */
  entityId: string;
  /** Display name for the educational entity */
  entityName: string;
  /** Current workflow stage for process tracking */
  workflowStage: string;
}

/**
 * Enhanced TouchGestureState interface for comprehensive gesture tracking
 * and educational touch optimization with velocity and direction support
 */
export interface TouchGestureState {
  /** Starting X coordinate of the touch gesture */
  startX: number;
  /** Starting Y coordinate of the touch gesture */
  startY: number;
  /** Current X coordinate of the touch gesture */
  currentX: number;
  /** Current Y coordinate of the touch gesture */
  currentY: number;
  /** Whether swipe gesture is currently active */
  isSwipeActive: boolean;
  /** Detected swipe direction */
  swipeDirection: 'left' | 'right' | 'up' | 'down' | null;
  /** Gesture velocity for interaction optimization */
  velocity: number;
}

/**
 * Enhanced TabLayout enumeration with additional layout options
 * for educational interface customization and responsive design
 */
export enum TabLayout {
  /** Horizontal tab layout */
  HORIZONTAL = 'horizontal',
  /** Vertical tab layout */
  VERTICAL = 'vertical',
  /** Pill-style tab layout */
  PILLS = 'pills',
  /** Underlined tab layout */
  UNDERLINED = 'underlined'
}

/**
 * Privacy level enumeration for FERPA/COPPA compliant navigation data
 * classification and role-based display masking in educational environments
 */
export enum PrivacyLevel {
  /** Public information accessible to all users */
  PUBLIC = 'public',
  /** Restricted information with role-based access */
  RESTRICTED = 'restricted',
  /** Confidential information requiring higher permissions */
  CONFIDENTIAL = 'confidential',
  /** COPPA protected information requiring special handling */
  COPPA_PROTECTED = 'coppa_protected'
}

// =============================================================================
// COMPONENT PROP INTERFACE EXPORTS WITH ENHANCED FEATURES
// =============================================================================

/**
 * Enhanced MainNavigationProps interface with comprehensive configuration options
 * for educational customization and event handling
 */
export interface MainNavigationProps {
  /** Additional CSS classes for styling customization */
  className?: string;
  /** Whether navigation is collapsed for space optimization */
  isCollapsed: boolean;
  /** Callback for navigation toggle collapse state */
  onToggleCollapse: () => void;
  /** Custom menu structure override for educational workflows */
  customMenuStructure?: NavigationSection[];
  /** Whether to show offline status indicator for PWA functionality */
  showOfflineIndicator: boolean;
  /** Callback for navigation item click events with educational context */
  onNavigationClick?: (item: NavigationItem) => void;
}

/**
 * Enhanced MobileNavigationProps interface with mobile-specific features
 * including gesture controls and educational customization options
 */
export interface MobileNavigationProps {
  /** Whether the mobile menu is currently open */
  isOpen: boolean;
  /** Callback when menu open/close state changes */
  onToggle: () => void;
  /** Callback when navigation menu should be closed */
  onClose: () => void;
  /** Whether to enable swipe gesture controls */
  enableSwipeGestures: boolean;
  /** Whether clicking overlay closes the menu */
  overlayCloseEnabled: boolean;
}

/**
 * Enhanced BreadcrumbNavigationProps interface with educational context
 * configuration and privacy-compliant breadcrumb customization
 */
export interface BreadcrumbNavigationProps {
  /** Additional CSS classes for styling customization */
  className?: string;
  /** Maximum breadcrumb items to display on desktop */
  maxItems: number;
  /** Maximum breadcrumb items to display on mobile */
  maxItemsMobile: number;
  /** Whether to show offline status indicator */
  showOfflineIndicator: boolean;
  /** Whether to show educational context information */
  showEducationalContext: boolean;
  /** Whether to truncate long breadcrumb labels */
  truncateLabels: boolean;
  /** Callback for breadcrumb item click events */
  onBreadcrumbClick?: (item: BreadcrumbItem) => void;
}

/**
 * Enhanced TabNavigationProps interface with comprehensive tab management
 * and educational workflow customization options
 */
export interface TabNavigationProps {
  /** Array of tab items to display */
  tabs: TabItem[];
  /** Currently active tab ID */
  activeTab: string;
  /** Callback when tab selection changes */
  onTabChange: (tabId: string) => void;
  /** Tab layout variant for different display contexts */
  layout: TabLayout;
  /** Tab size for responsive design */
  size: 'small' | 'medium' | 'large';
  /** Tab visual variant for educational interface customization */
  variant: 'default' | 'educational' | 'minimal';
}

// =============================================================================
// DEFAULT EXPORTS
// =============================================================================

// Export MainNavigation as the default component for common usage patterns
export { MainNavigation as default } from './MainNavigation';

// =============================================================================
// TYPE UTILITY EXPORTS
// =============================================================================

/**
 * Utility type for extracting navigation component props
 */
export type NavigationComponentProps = 
  | MainNavigationProps 
  | MobileNavigationProps 
  | BreadcrumbNavigationProps 
  | TabNavigationProps;

/**
 * Utility type for all navigation item types
 */
export type AllNavigationItems = 
  | NavigationItem 
  | MobileNavigationItem 
  | BreadcrumbItem 
  | TabItem;

/**
 * Utility type for educational context interfaces
 */
export type EducationalContextTypes = 
  | EducationalContext 
  | TabEducationalContext;