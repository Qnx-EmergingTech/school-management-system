/**
 * Comprehensive breadcrumb navigation component for the School Management System PWA providing
 * hierarchical navigation context with educational workflow awareness, role-based access control,
 * and offline-first functionality. Features WCAG 2.1 AA accessibility compliance, FERPA/COPPA
 * compliant data masking, responsive design with touch-friendly interactions, and seamless
 * integration with educational routing patterns for District Admin, Principal, Teacher, and
 * Supply Officer workflows.
 *
 * @fileoverview BreadcrumbNavigation component for educational PWA with comprehensive accessibility and compliance
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// =============================================================================
// EXTERNAL IMPORTS
// =============================================================================

// React library imports for component development and TypeScript JSX support (v18.2.0)
import React, { useMemo, useCallback, useEffect, useState } from 'react';

// React Router imports for client-side navigation and PWA routing (v6.8.0)
import { Link, useLocation, useParams } from 'react-router-dom';

// Utility library for conditional CSS class concatenation (v2.0.0)
import clsx from 'clsx';

// =============================================================================
// INTERNAL IMPORTS
// =============================================================================

// Authentication hook for role-based breadcrumb filtering and educational data access control
import { useAuth } from '../../../hooks/useAuth';

// Offline status hook for PWA sync indicators and network-aware breadcrumb behavior
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';

// Route utility functions for generating hierarchical breadcrumb paths with educational context
import { generateBreadcrumbPath, ROUTE_METADATA } from '../../../constants/routes';

// Educational role enumeration for role-based breadcrumb access control and data masking
import { UserRole } from '../../../types/auth';

// Student interface for educational context breadcrumb display with COPPA compliance
import type { Student } from '../../../types/student';

// Class interface for academic context breadcrumb display in educational workflows
import type { Class } from '../../../types/class';

// Formatting utilities for student name formatting and sensitive data masking
import { 
  formatStudentName, 
  maskSensitiveData, 
  truncateText 
} from '../../../utils/formatting';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

// Maximum breadcrumb items to display before truncation
const BREADCRUMB_MAX_ITEMS = 5;

// Maximum breadcrumb items on mobile devices
const BREADCRUMB_MOBILE_MAX = 3;

// Visual separator character between breadcrumb items
const BREADCRUMB_SEPARATOR = '›';

// Default label for root breadcrumb item
const BREADCRUMB_HOME_LABEL = 'Dashboard';

// Maximum character length for mobile breadcrumb items
const TRUNCATE_LENGTH_MOBILE = 20;

// Maximum character length for desktop breadcrumb items
const TRUNCATE_LENGTH_DESKTOP = 40;

// Mobile breakpoint for responsive design
const MOBILE_BREAKPOINT = 768;

// =============================================================================
// TYPE DEFINITIONS AND ENUMERATIONS
// =============================================================================

/**
 * Privacy level enumeration for FERPA/COPPA compliant breadcrumb data classification and display masking
 */
export enum PrivacyLevel {
  PUBLIC = 'public',
  RESTRICTED = 'restricted',
  CONFIDENTIAL = 'confidential',
  COPPA_PROTECTED = 'coppa_protected'
}

/**
 * Interface for educational context information used in breadcrumb generation and display
 */
export interface EducationalContext {
  schoolId: string;
  schoolName: string;
  academicYear: string;
  entityType: 'student' | 'class' | 'staff' | 'supply' | 'infrastructure';
  entityId: string;
  entityName: string;
  workflowStage: string;
}

/**
 * Interface defining individual breadcrumb item structure with educational context and privacy controls
 */
export interface BreadcrumbItem {
  id: string;
  label: string;
  route: string;
  isActive: boolean;
  isClickable: boolean;
  educationalContext?: EducationalContext;
  requiredRole?: UserRole;
  offlineSupported: boolean;
  privacyLevel: PrivacyLevel;
}

/**
 * Props interface for BreadcrumbNavigation component configuration and educational customization
 */
export interface BreadcrumbNavigationProps {
  className?: string;
  maxItems?: number;
  maxItemsMobile?: number;
  showOfflineIndicator?: boolean;
  showEducationalContext?: boolean;
  truncateLabels?: boolean;
  onBreadcrumbClick?: (item: BreadcrumbItem) => void;
  ariaLabel?: string;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Determines whether breadcrumb should be displayed based on route type, user permissions, and educational workflow context
 * 
 * @param pathname - Current route pathname to evaluate
 * @param userRole - Current user's educational role
 * @param isOffline - PWA offline status for navigation availability
 * @returns Whether breadcrumb navigation should be displayed for current context
 */
function shouldShowBreadcrumb(
  pathname: string,
  userRole: UserRole,
  isOffline: boolean
): boolean {
  try {
    // Check route type against breadcrumb display rules
    const excludedRoutes = ['/login', '/logout', '/error', '/404'];
    if (excludedRoutes.some(route => pathname.startsWith(route))) {
      return false;
    }

    // Validate user permissions for breadcrumb navigation access
    if (!userRole) {
      return false;
    }

    // Consider offline status for breadcrumb availability
    const routeMetadata = ROUTE_METADATA[pathname];
    if (isOffline && routeMetadata && !routeMetadata.offlineSupported) {
      return false;
    }

    // Apply educational workflow context requirements
    if (pathname === '/' || pathname === '') {
      return false; // No breadcrumb needed for root dashboard
    }

    // Return boolean decision for breadcrumb display
    return true;
  } catch (error) {
    console.error('Error determining breadcrumb display:', error);
    return false;
  }
}

/**
 * Retrieves educational context information for breadcrumb generation including school scope, academic year, and workflow state
 * 
 * @param routeParams - Route parameters containing educational identifiers
 * @param userRole - Current user's educational role for context filtering
 * @returns Educational context object with school, academic year, and workflow information
 */
function getEducationalContext(
  routeParams: Record<string, string>,
  userRole: UserRole
): EducationalContext | null {
  try {
    // Extract educational identifiers from route parameters
    const { studentId, classId, facilityId, staffId, supplyId } = routeParams;

    // Default context based on current academic year
    const currentYear = new Date().getFullYear();
    const academicYear = `${currentYear}-${currentYear + 1}`;

    // Determine entity type and context from route parameters
    if (studentId) {
      return {
        schoolId: 'current-school', // Would be resolved from user context
        schoolName: 'Current School', // Would be resolved from user context
        academicYear,
        entityType: 'student',
        entityId: studentId,
        entityName: 'Student', // Would be resolved from student data
        workflowStage: 'management'
      };
    }

    if (classId) {
      return {
        schoolId: 'current-school',
        schoolName: 'Current School',
        academicYear,
        entityType: 'class',
        entityId: classId,
        entityName: 'Class', // Would be resolved from class data
        workflowStage: 'instruction'
      };
    }

    if (facilityId) {
      return {
        schoolId: 'current-school',
        schoolName: 'Current School',
        academicYear,
        entityType: 'infrastructure',
        entityId: facilityId,
        entityName: 'Facility', // Would be resolved from facility data
        workflowStage: 'maintenance'
      };
    }

    if (staffId) {
      return {
        schoolId: 'current-school',
        schoolName: 'Current School',
        academicYear,
        entityType: 'staff',
        entityId: staffId,
        entityName: 'Staff Member', // Would be resolved from staff data
        workflowStage: 'administration'
      };
    }

    if (supplyId) {
      return {
        schoolId: 'current-school',
        schoolName: 'Current School',
        academicYear,
        entityType: 'supply',
        entityId: supplyId,
        entityName: 'Supply Item', // Would be resolved from supply data
        workflowStage: 'inventory'
      };
    }

    // Return null if no educational context identifiers found
    return null;
  } catch (error) {
    console.error('Error getting educational context:', error);
    return null;
  }
}

/**
 * Formats breadcrumb labels with educational context, privacy protection, and responsive truncation for optimal display
 * 
 * @param rawLabel - Raw label text from route or entity name
 * @param viewerRole - Current user's role for privacy-aware formatting
 * @param isMobile - Whether current viewport is mobile for responsive formatting
 * @param entity - Educational entity context for specialized formatting
 * @returns Formatted breadcrumb label with appropriate privacy masking and truncation
 */
function formatBreadcrumbLabel(
  rawLabel: string,
  viewerRole: UserRole,
  isMobile: boolean,
  entity?: any
): string {
  try {
    // Check COPPA compliance requirements for student-related breadcrumbs
    if (entity && entity.entityType === 'student' && entity.isUnder13) {
      const hasFullAccess = viewerRole === UserRole.PRINCIPAL || viewerRole === UserRole.DISTRICT_ADMIN;
      if (!hasFullAccess) {
        return maskSensitiveData(rawLabel, viewerRole, 'coppaProtected');
      }
    }

    // Apply role-based privacy masking for sensitive educational information
    if (entity && entity.privacyLevel === PrivacyLevel.CONFIDENTIAL) {
      const hasConfidentialAccess = viewerRole === UserRole.PRINCIPAL || viewerRole === UserRole.DISTRICT_ADMIN;
      if (!hasConfidentialAccess) {
        return maskSensitiveData(rawLabel, viewerRole, 'confidential');
      }
    }

    // Apply responsive truncation based on viewport size and content length
    const maxLength = isMobile ? TRUNCATE_LENGTH_MOBILE : TRUNCATE_LENGTH_DESKTOP;
    let formattedLabel = rawLabel;

    // Format educational entity names with institutional standards
    if (entity) {
      switch (entity.entityType) {
        case 'student':
          if (entity.student) {
            formattedLabel = formatStudentName(entity.student, viewerRole, false);
          }
          break;
        case 'class':
          formattedLabel = entity.className || rawLabel;
          break;
        default:
          formattedLabel = rawLabel;
      }
    }

    // Preserve essential educational context while protecting privacy
    const truncatedLabel = truncateText(formattedLabel, maxLength, true, '...');

    // Return formatted label optimized for breadcrumb display
    return truncatedLabel || 'Unknown';
  } catch (error) {
    console.error('Error formatting breadcrumb label:', error);
    return rawLabel || 'Error';
  }
}

/**
 * Generates breadcrumb items from current route path with educational context, role-based access control, and FERPA/COPPA compliant data display
 * 
 * @param pathname - Current route pathname from React Router
 * @param params - Route parameters containing educational resource identifiers
 * @param userRole - Current user's educational role for access control
 * @param context - Additional educational context including school and academic year
 * @returns Array of breadcrumb items with educational context and navigation links
 */
function generateBreadcrumbItems(
  pathname: string,
  params: Record<string, string>,
  userRole: UserRole,
  context?: EducationalContext
): BreadcrumbItem[] {
  try {
    // Parse current pathname and extract route segments for hierarchical navigation
    const segments = pathname.split('/').filter(segment => segment.length > 0);
    const breadcrumbItems: BreadcrumbItem[] = [];

    // Add home/dashboard breadcrumb item
    breadcrumbItems.push({
      id: 'home',
      label: BREADCRUMB_HOME_LABEL,
      route: '/',
      isActive: false,
      isClickable: true,
      offlineSupported: true,
      privacyLevel: PrivacyLevel.PUBLIC
    });

    // Generate hierarchical breadcrumb structure with educational workflow awareness
    let currentPath = '';
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      currentPath += `/${segment}`;
      
      // Check if this is the current active page
      const isActive = currentPath === pathname;

      // Resolve dynamic route parameters with educational entity lookups
      let label = segment;
      let privacyLevel = PrivacyLevel.PUBLIC;
      let requiredRole: UserRole | undefined;
      let educationalContext: EducationalContext | undefined;

      // Handle dynamic educational entity parameters
      if (params[segment] || segment === params.studentId || segment === params.classId) {
        const paramValue = params[segment] || segment;
        
        // Student entity breadcrumb
        if (segment === 'student' || params.studentId === segment) {
          label = 'Student Details';
          privacyLevel = PrivacyLevel.COPPA_PROTECTED;
          requiredRole = UserRole.TEACHER;
          educationalContext = context;
        }
        // Class entity breadcrumb
        else if (segment === 'class' || params.classId === segment) {
          label = 'Class Details';
          privacyLevel = PrivacyLevel.RESTRICTED;
          requiredRole = UserRole.TEACHER;
          educationalContext = context;
        }
        // Other entity types
        else if (params.facilityId === segment) {
          label = 'Facility Details';
          privacyLevel = PrivacyLevel.RESTRICTED;
          requiredRole = UserRole.SUPPLY_OFFICER;
        }
      } else {
        // Static route breadcrumbs
        const routeMetadata = ROUTE_METADATA[currentPath];
        if (routeMetadata) {
          label = routeMetadata.title || segment;
          requiredRole = routeMetadata.requiredRole;
          privacyLevel = routeMetadata.isPublic ? PrivacyLevel.PUBLIC : PrivacyLevel.RESTRICTED;
        } else {
          // Fallback label formatting
          label = segment.replace(/[-_]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        }
      }

      // Apply role-based access control to filter accessible breadcrumb items
      const hasAccess = !requiredRole || 
        userRole === requiredRole || 
        userRole === UserRole.PRINCIPAL || 
        userRole === UserRole.DISTRICT_ADMIN;

      if (hasAccess) {
        breadcrumbItems.push({
          id: `breadcrumb-${i}`,
          label,
          route: currentPath,
          isActive,
          isClickable: !isActive,
          educationalContext,
          requiredRole,
          offlineSupported: !ROUTE_METADATA[currentPath] || ROUTE_METADATA[currentPath].offlineSupported !== false,
          privacyLevel
        });
      }
    }

    // Return complete breadcrumb array with educational context and navigation functionality
    return breadcrumbItems;
  } catch (error) {
    console.error('Error generating breadcrumb items:', error);
    return [
      {
        id: 'error',
        label: 'Navigation Error',
        route: '/',
        isActive: false,
        isClickable: true,
        offlineSupported: true,
        privacyLevel: PrivacyLevel.PUBLIC
      }
    ];
  }
}

/**
 * Handles breadcrumb navigation clicks with analytics tracking, accessibility support, and educational workflow optimization
 * 
 * @param item - Breadcrumb item being clicked for navigation
 * @param event - Mouse event object for navigation handling
 */
function handleBreadcrumbClick(
  item: BreadcrumbItem,
  event: React.MouseEvent,
  onBreadcrumbClick?: (item: BreadcrumbItem) => void
): void {
  try {
    // Validate user permissions for target route access
    if (!item.isClickable || item.isActive) {
      event.preventDefault();
      return;
    }

    // Handle special navigation cases including offline and restricted access
    if (!item.offlineSupported && navigator.onLine === false) {
      event.preventDefault();
      console.warn('Route not available offline:', item.route);
      return;
    }

    // Announce navigation change to screen readers for accessibility
    const announcement = `Navigating to ${item.label}`;
    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.setAttribute('aria-atomic', 'true');
    announcer.className = 'sr-only';
    announcer.textContent = announcement;
    document.body.appendChild(announcer);
    setTimeout(() => document.body.removeChild(announcer), 1000);

    // Track breadcrumb navigation analytics for educational insights
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', 'breadcrumb_navigation', {
        'route': item.route,
        'label': item.label,
        'user_role': item.requiredRole,
        'educational_context': item.educationalContext?.entityType
      });
    }

    // Trigger custom click handler if provided
    if (onBreadcrumbClick) {
      onBreadcrumbClick(item);
    }

    // Route navigation is handled by React Router Link component
  } catch (error) {
    console.error('Error handling breadcrumb click:', error);
    event.preventDefault();
  }
}

// =============================================================================
// BREADCRUMB NAVIGATION COMPONENT
// =============================================================================

/**
 * Comprehensive breadcrumb navigation component for School Management System PWA with educational workflow awareness,
 * role-based access control, offline-first functionality, and WCAG 2.1 AA accessibility compliance
 */
export const BreadcrumbNavigation: React.FC<BreadcrumbNavigationProps> = React.memo(({
  className,
  maxItems = BREADCRUMB_MAX_ITEMS,
  maxItemsMobile = BREADCRUMB_MOBILE_MAX,
  showOfflineIndicator = true,
  showEducationalContext = true,
  truncateLabels = true,
  onBreadcrumbClick,
  ariaLabel = 'Breadcrumb navigation'
}) => {
  // =============================================================================
  // HOOKS AND STATE MANAGEMENT
  // =============================================================================

  // Authentication hook for role-based access control and user context
  const { user, hasRole, hasPermission } = useAuth();

  // Offline status hook for PWA network awareness
  const { isOffline, syncStatus } = useOfflineStatus();

  // React Router hooks for current location and route parameters
  const location = useLocation();
  const params = useParams();

  // State for responsive breakpoint detection
  const [isMobile, setIsMobile] = useState(false);

  // =============================================================================
  // RESPONSIVE BREAKPOINT DETECTION
  // =============================================================================

  // Initialize responsive breakpoint detection for mobile/desktop layout
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= MOBILE_BREAKPOINT);
    };

    // Initial check
    checkMobile();

    // Listen for window resize events
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // =============================================================================
  // MEMOIZED COMPUTATIONS
  // =============================================================================

  // Memoized educational context resolution from current route parameters
  const educationalContext = useMemo(() => {
    if (!user?.role) return null;
    return getEducationalContext(params, user.role);
  }, [params, user?.role]);

  // Memoized breadcrumb generation with educational workflow awareness
  const breadcrumbItems = useMemo(() => {
    if (!user?.role) return [];
    
    // Check if breadcrumb should be displayed for current context
    if (!shouldShowBreadcrumb(location.pathname, user.role, isOffline)) {
      return [];
    }

    // Generate breadcrumb items with educational context
    return generateBreadcrumbItems(
      location.pathname,
      params,
      user.role,
      educationalContext || undefined
    );
  }, [location.pathname, params, user?.role, isOffline, educationalContext]);

  // Memoized breadcrumb truncation for mobile display
  const visibleBreadcrumbs = useMemo(() => {
    const maxVisible = isMobile ? maxItemsMobile : maxItems;
    
    if (breadcrumbItems.length <= maxVisible) {
      return breadcrumbItems;
    }

    // Keep first item (home) and last items for navigation clarity
    const firstItem = breadcrumbItems[0];
    const lastItems = breadcrumbItems.slice(-Math.max(1, maxVisible - 2));
    
    return [firstItem, ...lastItems];
  }, [breadcrumbItems, maxItems, maxItemsMobile, isMobile]);

  // Determine if truncation is needed
  const hasMoreItems = breadcrumbItems.length > visibleBreadcrumbs.length;

  // =============================================================================
  // MEMOIZED EVENT HANDLERS
  // =============================================================================

  // Memoized click handler for breadcrumb interactions
  const handleClick = useCallback((item: BreadcrumbItem) => {
    return (event: React.MouseEvent) => {
      handleBreadcrumbClick(item, event, onBreadcrumbClick);
    };
  }, [onBreadcrumbClick]);

  // =============================================================================
  // RENDER HELPER FUNCTIONS
  // =============================================================================

  /**
   * Renders individual breadcrumb item with educational context, accessibility features, and role-based privacy protection
   */
  const renderBreadcrumbItem = useCallback((
    item: BreadcrumbItem,
    index: number,
    isLast: boolean
  ): JSX.Element => {
    // Format label with educational context and privacy protection
    const formattedLabel = truncateLabels 
      ? formatBreadcrumbLabel(item.label, user?.role || UserRole.TEACHER, isMobile, item.educationalContext)
      : item.label;

    // Create appropriate element (Link or span) based on navigation capability
    const Element = item.isClickable ? Link : 'span';
    const elementProps = item.isClickable 
      ? { 
          to: item.route, 
          onClick: handleClick(item),
          'aria-current': item.isActive ? 'page' : undefined
        }
      : { 'aria-current': item.isActive ? 'page' : undefined };

    return (
      <React.Fragment key={item.id}>
        <Element
          {...elementProps}
          className={clsx(
            // Base breadcrumb item styles
            'inline-flex items-center text-sm font-medium transition-colors duration-200',
            // Educational styling and responsive design classes
            {
              'text-blue-600 hover:text-blue-800 focus:text-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2': 
                item.isClickable && !item.isActive,
              'text-gray-500 cursor-default': 
                item.isActive,
              'text-gray-400 cursor-not-allowed': 
                !item.isClickable && !item.isActive,
              // Offline state styling if item is not accessible offline
              'opacity-50': 
                isOffline && !item.offlineSupported,
              // Touch-friendly sizing for mobile educational device usage
              'px-2 py-1 min-h-[44px] flex items-center': 
                isMobile,
              'px-1 py-0.5 min-h-[32px] flex items-center': 
                !isMobile
            }
          )}
          // Add accessibility attributes including ARIA labels and roles
          aria-label={item.isActive ? `Current page: ${formattedLabel}` : `Navigate to ${formattedLabel}`}
          role={item.isClickable ? 'link' : 'text'}
          // Add keyboard navigation support for inclusive access
          tabIndex={item.isClickable ? 0 : -1}
        >
          {/* Display formatted label with educational context */}
          <span className="truncate">{formattedLabel}</span>
          
          {/* Include educational context indicators if enabled */}
          {showEducationalContext && item.educationalContext && (
            <span className="ml-1 text-xs text-gray-400">
              ({item.educationalContext.entityType})
            </span>
          )}
        </Element>
        
        {/* Render separator if not the last item */}
        {!isLast && renderSeparator(index)}
      </React.Fragment>
    );
  }, [user?.role, isMobile, truncateLabels, showEducationalContext, isOffline, handleClick]);

  /**
   * Renders breadcrumb separator with accessibility compliance and educational theme integration
   */
  const renderSeparator = useCallback((index: number): JSX.Element => {
    return (
      <span
        key={`separator-${index}`}
        className={clsx(
          'mx-2 text-gray-400 select-none',
          // Responsive sizing for mobile and desktop viewports
          {
            'text-lg': isMobile,
            'text-base': !isMobile
          }
        )}
        // Add ARIA hidden attribute for screen reader accessibility
        aria-hidden="true"
      >
        {BREADCRUMB_SEPARATOR}
      </span>
    );
  }, [isMobile]);

  /**
   * Renders truncated breadcrumb display for mobile devices with educational context preservation
   */
  const renderTruncatedBreadcrumbs = useCallback((
    items: BreadcrumbItem[],
    maxItemsToShow: number
  ): JSX.Element => {
    const firstItem = items[0];
    const lastItems = items.slice(-Math.max(1, maxItemsToShow - 2));
    
    return (
      <>
        {/* Render first item (home) */}
        {renderBreadcrumbItem(firstItem, 0, false)}
        
        {/* Render ellipsis indicator with educational styling */}
        {hasMoreItems && (
          <>
            {renderSeparator(0)}
            <span 
              className={clsx(
                'inline-flex items-center text-sm text-gray-500 px-2 py-1',
                // Touch-friendly sizing for mobile devices
                {
                  'min-h-[44px]': isMobile,
                  'min-h-[32px]': !isMobile
                }
              )}
              // Include accessibility support for truncated navigation
              aria-label={`${breadcrumbItems.length - visibleBreadcrumbs.length} more navigation levels`}
              title="More navigation levels available"
            >
              ...
            </span>
          </>
        )}
        
        {/* Render last items with preserved educational context */}
        {lastItems.map((item, index) => {
          const isLast = index === lastItems.length - 1;
          const actualIndex = breadcrumbItems.length - lastItems.length + index;
          return (
            <React.Fragment key={item.id}>
              {renderSeparator(actualIndex)}
              {renderBreadcrumbItem(item, actualIndex, isLast)}
            </React.Fragment>
          );
        })}
      </>
    );
  }, [breadcrumbItems, visibleBreadcrumbs, hasMoreItems, renderBreadcrumbItem, renderSeparator, isMobile]);

  /**
   * Renders offline status indicator within breadcrumb for PWA network awareness
   */
  const renderOfflineIndicator = useCallback((): JSX.Element | null => {
    // Check current PWA offline status
    if (!showOfflineIndicator || !isOffline) {
      return null;
    }

    return (
      <div 
        className={clsx(
          'inline-flex items-center ml-4 px-2 py-1 text-xs font-medium rounded-md',
          'bg-orange-100 text-orange-800 border border-orange-200',
          // Touch-friendly sizing for mobile devices
          {
            'min-h-[32px]': isMobile,
            'min-h-[24px]': !isMobile
          }
        )}
        // Add accessibility attributes for screen readers
        aria-label="Application is currently offline"
        role="status"
      >
        {/* Display offline icon with educational messaging */}
        <svg 
          className="w-3 h-3 mr-1" 
          fill="currentColor" 
          viewBox="0 0 20 20"
          aria-hidden="true"
        >
          <path 
            fillRule="evenodd" 
            d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.109a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z" 
            clipRule="evenodd" 
          />
        </svg>
        <span>Offline</span>
        
        {/* Include tooltip with offline capability information */}
        <div className="sr-only">
          Working offline. Changes will sync when connection is restored.
        </div>
      </div>
    );
  }, [showOfflineIndicator, isOffline, isMobile]);

  // =============================================================================
  // COMPONENT RENDER
  // =============================================================================

  // Early return if no breadcrumb items to display
  if (breadcrumbItems.length === 0) {
    return null;
  }

  return (
    <nav
      className={clsx(
        // Base navigation styles with educational theme
        'flex items-center justify-between w-full px-4 py-2 bg-white border-b border-gray-200',
        // Responsive design adaptations
        {
          'px-2 py-1': isMobile,
          'px-4 py-2': !isMobile
        },
        // Custom className override
        className
      )}
      // ARIA landmark and accessibility attributes
      aria-label={ariaLabel}
      role="navigation"
    >
      {/* Main breadcrumb container */}
      <div className="flex items-center flex-1 min-w-0">
        <ol 
          className="flex items-center space-x-0"
          // Add ARIA breadcrumb semantics
          role="list"
          aria-label="Navigation breadcrumb"
        >
          {/* Render breadcrumb items with truncation handling */}
          {hasMoreItems ? (
            <li role="listitem">
              {renderTruncatedBreadcrumbs(visibleBreadcrumbs, isMobile ? maxItemsMobile : maxItems)}
            </li>
          ) : (
            visibleBreadcrumbs.map((item, index) => {
              const isLast = index === visibleBreadcrumbs.length - 1;
              return (
                <li key={item.id} role="listitem">
                  {index > 0 && renderSeparator(index - 1)}
                  {renderBreadcrumbItem(item, index, isLast)}
                </li>
              );
            })
          )}
        </ol>
      </div>

      {/* Offline status indicator */}
      {renderOfflineIndicator()}
    </nav>
  );
});

// Set display name for React DevTools
BreadcrumbNavigation.displayName = 'BreadcrumbNavigation';

// =============================================================================
// EXPORTS
// =============================================================================

// Export component and related types
export default BreadcrumbNavigation;
export type { BreadcrumbNavigationProps, BreadcrumbItem, EducationalContext };
export { PrivacyLevel };