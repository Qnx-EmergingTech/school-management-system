/**
 * Educational skeleton loading component for the School Management System PWA
 * 
 * Provides contextual placeholder content during data loading for various educational entities
 * including student profiles, class rosters, staff directory, supply inventory, and infrastructure
 * assessments. Implements WCAG 2.1 AA accessibility compliance with screen reader announcements,
 * reduced motion support, and educational-specific loading patterns optimized for offline-first
 * operations and role-based theming.
 * 
 * Features:
 * - Educational-specific skeleton patterns for school management content
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * - Role-based theming with educational design system integration
 * - Offline-aware behavior with sync status integration
 * - Mobile-first responsive design with touch-friendly layouts
 * - Performance-optimized animations with reduced motion support
 * - Comprehensive educational content type support
 * - PWA-optimized with service worker integration
 * 
 * @fileoverview Educational skeleton loading component with accessibility and offline support
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { // v18.0.0
  forwardRef,
  useEffect,
  useState,
  useMemo,
  useCallback
} from 'react';
import clsx from 'clsx'; // v2.0.0

// Internal imports for educational PWA functionality
import { useTheme } from '../../../contexts/ThemeContext';
import { useAuth } from '../../../hooks/useAuth';
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';
import { UserRole } from '../../../types/auth';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Animation duration for skeleton shimmer effect in milliseconds */
const SKELETON_ANIMATION_DURATION = 1200;

/** Educational skeleton pattern configurations for different content types */
const EDUCATIONAL_SKELETON_PATTERNS = {
  STUDENT_PROFILE: 'student_profile',
  STUDENT_LIST: 'student_list',
  STAFF_DIRECTORY: 'staff_directory',
  ATTENDANCE_TABLE: 'attendance_table',
  SUPPLY_INVENTORY: 'supply_inventory',
  FACILITY_ASSESSMENT: 'facility_assessment',
  DASHBOARD_WIDGET: 'dashboard_widget',
  REPORT_CHART: 'report_chart'
} as const;

/** Skeleton shape variants for different UI elements */
const SKELETON_SHAPE_VARIANTS = {
  RECTANGULAR: 'rectangular',
  CIRCULAR: 'circular',
  TEXT_LINE: 'text',
  PARAGRAPH: 'paragraph',
  CARD: 'card',
  TABLE_ROW: 'table-row',
  BUTTON: 'button',
  IMAGE: 'image'
} as const;

/** Accessibility messages for screen readers */
const ACCESSIBILITY_SKELETON_MESSAGES = {
  LOADING_STUDENT_PROFILE: 'Loading student profile information',
  LOADING_CLASS_ROSTER: 'Loading class roster data',
  LOADING_SUPPLY_INVENTORY: 'Loading supply inventory',
  LOADING_DASHBOARD: 'Loading dashboard content',
  LOADING_STAFF_DIRECTORY: 'Loading staff directory',
  LOADING_ATTENDANCE: 'Loading attendance records',
  LOADING_FACILITY_ASSESSMENT: 'Loading facility assessment data',
  LOADING_REPORTS: 'Loading report data'
} as const;

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/** Skeleton shape type union for component styling */
export type SkeletonShape = typeof SKELETON_SHAPE_VARIANTS[keyof typeof SKELETON_SHAPE_VARIANTS];

/** Educational content type for contextual skeleton patterns */
export type EducationalContentType = typeof EDUCATIONAL_SKELETON_PATTERNS[keyof typeof EDUCATIONAL_SKELETON_PATTERNS];

/** Educational skeleton layout patterns */
export type EducationalSkeletonPattern = 
  | 'student_card_layout'
  | 'staff_profile_layout'
  | 'attendance_row_layout'
  | 'supply_item_layout'
  | 'facility_card_layout'
  | 'dashboard_metric_layout'
  | 'report_table_layout'
  | 'generic_list_layout';

/** Skeleton pattern configuration interface */
interface SkeletonPatternConfig {
  elements: SkeletonElementConfig[];
  containerClass: string;
  animationDelay: number;
  accessibility: {
    role: string;
    label: string;
    description: string;
  };
}

/** Individual skeleton element configuration */
interface SkeletonElementConfig {
  shape: SkeletonShape;
  width: string | number;
  height: string | number;
  className: string;
  animationDelay: number;
}

/** Comprehensive props interface for SkeletonLoader component */
export interface SkeletonLoaderProps {
  /** Shape variant for skeleton element */
  shape?: SkeletonShape;
  /** Educational content type for contextual patterns */
  contentType?: EducationalContentType;
  /** Specific educational skeleton pattern */
  educationalPattern?: EducationalSkeletonPattern;
  /** Number of skeleton elements to render */
  count?: number;
  /** Enable shimmer animation */
  enableAnimation?: boolean;
  /** Enable screen reader announcements */
  enableScreenReaderText?: boolean;
  /** Custom width for skeleton elements */
  width?: string | number;
  /** Custom height for skeleton elements */
  height?: string | number;
  /** Additional CSS class names */
  className?: string;
  /** Test ID for automated testing */
  testId?: string;
  /** User role for role-based theming */
  role?: UserRole;
  /** Enable sync-aware behavior */
  syncAware?: boolean;
  /** Disable animation on slow connections */
  disableAnimationOnSlowConnection?: boolean;
  /** Custom accessibility label */
  accessibilityLabel?: string;
  /** Estimated loading time in milliseconds */
  estimatedLoadTime?: number;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Determines the appropriate skeleton pattern based on educational content type and user role
 * 
 * @param contentType - Educational content type
 * @param userRole - User role for context-aware patterns
 * @returns Skeleton pattern configuration
 */
function getEducationalSkeletonPattern(
  contentType: EducationalContentType,
  userRole: UserRole
): SkeletonPatternConfig {
  const baseDelay = 0;
  
  // Define role-based complexity adjustments
  const getRoleComplexity = (role: UserRole): number => {
    switch (role) {
      case UserRole.DISTRICT_ADMIN:
      case UserRole.PRINCIPAL:
        return 1.2; // More detailed patterns for administrators
      case UserRole.TEACHER:
        return 1.0; // Standard patterns for teachers
      case UserRole.SUPPLY_OFFICER:
        return 0.8; // Simplified patterns for specialized roles
      default:
        return 1.0;
    }
  };
  
  const complexity = getRoleComplexity(userRole);
  
  switch (contentType) {
    case EDUCATIONAL_SKELETON_PATTERNS.STUDENT_PROFILE:
      return {
        elements: [
          {
            shape: SKELETON_SHAPE_VARIANTS.CIRCULAR,
            width: 64,
            height: 64,
            className: 'skeleton-avatar mb-4',
            animationDelay: baseDelay
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '60%',
            height: 24,
            className: 'skeleton-name mb-2',
            animationDelay: baseDelay + 100
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '40%',
            height: 16,
            className: 'skeleton-grade mb-4',
            animationDelay: baseDelay + 200
          },
          ...(complexity > 1.0 ? [
            {
              shape: SKELETON_SHAPE_VARIANTS.PARAGRAPH,
              width: '100%',
              height: 60,
              className: 'skeleton-details',
              animationDelay: baseDelay + 300
            }
          ] : [])
        ],
        containerClass: 'skeleton-student-profile p-4',
        animationDelay: baseDelay,
        accessibility: {
          role: 'img',
          label: ACCESSIBILITY_SKELETON_MESSAGES.LOADING_STUDENT_PROFILE,
          description: 'Student profile information is being loaded'
        }
      };
      
    case EDUCATIONAL_SKELETON_PATTERNS.STUDENT_LIST:
      return {
        elements: [
          {
            shape: SKELETON_SHAPE_VARIANTS.CIRCULAR,
            width: 40,
            height: 40,
            className: 'skeleton-list-avatar mr-3',
            animationDelay: baseDelay
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '45%',
            height: 16,
            className: 'skeleton-list-name',
            animationDelay: baseDelay + 50
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '25%',
            height: 14,
            className: 'skeleton-list-grade ml-auto',
            animationDelay: baseDelay + 100
          }
        ],
        containerClass: 'skeleton-student-list-item flex items-center p-3 border-b',
        animationDelay: baseDelay,
        accessibility: {
          role: 'listitem',
          label: ACCESSIBILITY_SKELETON_MESSAGES.LOADING_CLASS_ROSTER,
          description: 'Student list items are being loaded'
        }
      };
      
    case EDUCATIONAL_SKELETON_PATTERNS.STAFF_DIRECTORY:
      return {
        elements: [
          {
            shape: SKELETON_SHAPE_VARIANTS.CIRCULAR,
            width: 48,
            height: 48,
            className: 'skeleton-staff-avatar mr-3',
            animationDelay: baseDelay
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '50%',
            height: 18,
            className: 'skeleton-staff-name mb-1',
            animationDelay: baseDelay + 75
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '35%',
            height: 14,
            className: 'skeleton-staff-role',
            animationDelay: baseDelay + 150
          }
        ],
        containerClass: 'skeleton-staff-directory-item flex p-4 bg-white rounded-lg shadow-sm',
        animationDelay: baseDelay,
        accessibility: {
          role: 'listitem',
          label: ACCESSIBILITY_SKELETON_MESSAGES.LOADING_STAFF_DIRECTORY,
          description: 'Staff directory entries are being loaded'
        }
      };
      
    case EDUCATIONAL_SKELETON_PATTERNS.ATTENDANCE_TABLE:
      return {
        elements: [
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '30%',
            height: 16,
            className: 'skeleton-attendance-name',
            animationDelay: baseDelay
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.CIRCULAR,
            width: 24,
            height: 24,
            className: 'skeleton-attendance-status mx-4',
            animationDelay: baseDelay + 100
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '20%',
            height: 14,
            className: 'skeleton-attendance-time',
            animationDelay: baseDelay + 200
          }
        ],
        containerClass: 'skeleton-attendance-row flex items-center justify-between p-3 border-b',
        animationDelay: baseDelay,
        accessibility: {
          role: 'row',
          label: ACCESSIBILITY_SKELETON_MESSAGES.LOADING_ATTENDANCE,
          description: 'Attendance records are being loaded'
        }
      };
      
    case EDUCATIONAL_SKELETON_PATTERNS.SUPPLY_INVENTORY:
      return {
        elements: [
          {
            shape: SKELETON_SHAPE_VARIANTS.IMAGE,
            width: 60,
            height: 60,
            className: 'skeleton-supply-image mr-4',
            animationDelay: baseDelay
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '50%',
            height: 18,
            className: 'skeleton-supply-name mb-2',
            animationDelay: baseDelay + 100
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '30%',
            height: 14,
            className: 'skeleton-supply-quantity mb-1',
            animationDelay: baseDelay + 200
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '25%',
            height: 12,
            className: 'skeleton-supply-status',
            animationDelay: baseDelay + 300
          }
        ],
        containerClass: 'skeleton-supply-item flex p-4 bg-white rounded border',
        animationDelay: baseDelay,
        accessibility: {
          role: 'listitem',
          label: ACCESSIBILITY_SKELETON_MESSAGES.LOADING_SUPPLY_INVENTORY,
          description: 'Supply inventory items are being loaded'
        }
      };
      
    case EDUCATIONAL_SKELETON_PATTERNS.FACILITY_ASSESSMENT:
      return {
        elements: [
          {
            shape: SKELETON_SHAPE_VARIANTS.CARD,
            width: '100%',
            height: 120,
            className: 'skeleton-facility-header mb-4',
            animationDelay: baseDelay
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '70%',
            height: 20,
            className: 'skeleton-facility-title mb-2',
            animationDelay: baseDelay + 150
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.PARAGRAPH,
            width: '100%',
            height: 80,
            className: 'skeleton-facility-details',
            animationDelay: baseDelay + 300
          }
        ],
        containerClass: 'skeleton-facility-assessment p-6 bg-gray-50 rounded-lg',
        animationDelay: baseDelay,
        accessibility: {
          role: 'article',
          label: ACCESSIBILITY_SKELETON_MESSAGES.LOADING_FACILITY_ASSESSMENT,
          description: 'Facility assessment information is being loaded'
        }
      };
      
    case EDUCATIONAL_SKELETON_PATTERNS.DASHBOARD_WIDGET:
      return {
        elements: [
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '60%',
            height: 16,
            className: 'skeleton-widget-title mb-4',
            animationDelay: baseDelay
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.RECTANGULAR,
            width: '100%',
            height: 100,
            className: 'skeleton-widget-content mb-2',
            animationDelay: baseDelay + 100
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '40%',
            height: 12,
            className: 'skeleton-widget-footer',
            animationDelay: baseDelay + 200
          }
        ],
        containerClass: 'skeleton-dashboard-widget p-4 bg-white rounded-lg shadow',
        animationDelay: baseDelay,
        accessibility: {
          role: 'region',
          label: ACCESSIBILITY_SKELETON_MESSAGES.LOADING_DASHBOARD,
          description: 'Dashboard widget content is being loaded'
        }
      };
      
    case EDUCATIONAL_SKELETON_PATTERNS.REPORT_CHART:
      return {
        elements: [
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '50%',
            height: 18,
            className: 'skeleton-chart-title mb-4',
            animationDelay: baseDelay
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.RECTANGULAR,
            width: '100%',
            height: 200,
            className: 'skeleton-chart-area mb-2',
            animationDelay: baseDelay + 100
          },
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '35%',
            height: 12,
            className: 'skeleton-chart-legend',
            animationDelay: baseDelay + 200
          }
        ],
        containerClass: 'skeleton-report-chart p-4',
        animationDelay: baseDelay,
        accessibility: {
          role: 'img',
          label: ACCESSIBILITY_SKELETON_MESSAGES.LOADING_REPORTS,
          description: 'Report chart data is being loaded'
        }
      };
      
    default:
      return {
        elements: [
          {
            shape: SKELETON_SHAPE_VARIANTS.TEXT_LINE,
            width: '100%',
            height: 16,
            className: 'skeleton-generic-line mb-2',
            animationDelay: baseDelay
          }
        ],
        containerClass: 'skeleton-generic p-2',
        animationDelay: baseDelay,
        accessibility: {
          role: 'img',
          label: 'Loading content',
          description: 'Content is being loaded'
        }
      };
  }
}

/**
 * Creates skeleton element structure based on educational pattern configuration
 * 
 * @param pattern - Skeleton pattern configuration
 * @param count - Number of elements to generate
 * @returns Array of skeleton elements
 */
function generateSkeletonElements(pattern: SkeletonPatternConfig, count: number): SkeletonElementConfig[] {
  const elements: SkeletonElementConfig[] = [];
  
  for (let i = 0; i < count; i++) {
    pattern.elements.forEach((element, elementIndex) => {
      elements.push({
        ...element,
        className: `${element.className} skeleton-element-${i}-${elementIndex}`,
        animationDelay: element.animationDelay + (i * 100)
      });
    });
  }
  
  return elements;
}

/**
 * Generates appropriate screen reader announcement for educational skeleton loading
 * 
 * @param contentType - Educational content type
 * @param count - Number of items being loaded
 * @returns Screen reader accessible loading message
 */
function getAccessibilityMessage(contentType: EducationalContentType, count: number): string {
  const baseMessage = ACCESSIBILITY_SKELETON_MESSAGES.LOADING_DASHBOARD;
  
  switch (contentType) {
    case EDUCATIONAL_SKELETON_PATTERNS.STUDENT_PROFILE:
      return count > 1 
        ? `Loading ${count} student profiles` 
        : ACCESSIBILITY_SKELETON_MESSAGES.LOADING_STUDENT_PROFILE;
        
    case EDUCATIONAL_SKELETON_PATTERNS.STUDENT_LIST:
      return count > 1 
        ? `Loading ${count} students in class roster` 
        : ACCESSIBILITY_SKELETON_MESSAGES.LOADING_CLASS_ROSTER;
        
    case EDUCATIONAL_SKELETON_PATTERNS.STAFF_DIRECTORY:
      return count > 1 
        ? `Loading ${count} staff members` 
        : ACCESSIBILITY_SKELETON_MESSAGES.LOADING_STAFF_DIRECTORY;
        
    case EDUCATIONAL_SKELETON_PATTERNS.ATTENDANCE_TABLE:
      return count > 1 
        ? `Loading ${count} attendance records` 
        : ACCESSIBILITY_SKELETON_MESSAGES.LOADING_ATTENDANCE;
        
    case EDUCATIONAL_SKELETON_PATTERNS.SUPPLY_INVENTORY:
      return count > 1 
        ? `Loading ${count} supply items` 
        : ACCESSIBILITY_SKELETON_MESSAGES.LOADING_SUPPLY_INVENTORY;
        
    case EDUCATIONAL_SKELETON_PATTERNS.FACILITY_ASSESSMENT:
      return count > 1 
        ? `Loading ${count} facility assessments` 
        : ACCESSIBILITY_SKELETON_MESSAGES.LOADING_FACILITY_ASSESSMENT;
        
    case EDUCATIONAL_SKELETON_PATTERNS.REPORT_CHART:
      return count > 1 
        ? `Loading ${count} report charts` 
        : ACCESSIBILITY_SKELETON_MESSAGES.LOADING_REPORTS;
        
    default:
      return `Loading ${count > 1 ? count + ' items' : 'content'}`;
  }
}

// =============================================================================
// MAIN SKELETON LOADER COMPONENT
// =============================================================================

/**
 * Educational skeleton loader component with accessibility compliance, role-based theming,
 * and educational context awareness for the School Management System PWA
 */
export const SkeletonLoader = forwardRef<HTMLDivElement, SkeletonLoaderProps>(({
  shape = SKELETON_SHAPE_VARIANTS.RECTANGULAR,
  contentType = EDUCATIONAL_SKELETON_PATTERNS.DASHBOARD_WIDGET,
  educationalPattern,
  count = 1,
  enableAnimation = true,
  enableScreenReaderText = true,
  width,
  height,
  className,
  testId,
  role,
  syncAware = false,
  disableAnimationOnSlowConnection = true,
  accessibilityLabel,
  estimatedLoadTime
}, ref) => {
  // Context and hooks for educational PWA functionality
  const { currentTheme, systemPreferences } = useTheme();
  const { user } = useAuth();
  const { isOffline, networkQuality, lastSyncTime } = useOfflineStatus();
  
  // State management for dynamic behavior
  const [announcementMade, setAnnouncementMade] = useState(false);
  
  // Determine effective user role for theming
  const effectiveRole = role || user?.role || UserRole.TEACHER;
  
  // Determine if animations should be disabled
  const shouldDisableAnimation = useMemo(() => {
    // Respect user's reduced motion preference (WCAG compliance)
    if (systemPreferences.prefersReducedMotion || currentTheme.reducedMotion) {
      return true;
    }
    
    // Disable on slow connections if requested
    if (disableAnimationOnSlowConnection && networkQuality === 'poor') {
      return true;
    }
    
    return !enableAnimation;
  }, [systemPreferences.prefersReducedMotion, currentTheme.reducedMotion, disableAnimationOnSlowConnection, networkQuality, enableAnimation]);
  
  // Generate skeleton pattern configuration
  const skeletonPattern = useMemo(() => {
    if (educationalPattern) {
      // Use custom educational pattern if provided
      return getEducationalSkeletonPattern(contentType, effectiveRole);
    }
    
    // Generate single element pattern for simple shapes
    return {
      elements: [{
        shape,
        width: width || '100%',
        height: height || 16,
        className: 'skeleton-simple',
        animationDelay: 0
      }],
      containerClass: 'skeleton-simple-container',
      animationDelay: 0,
      accessibility: {
        role: 'img',
        label: accessibilityLabel || 'Loading content',
        description: 'Content is being loaded'
      }
    };
  }, [educationalPattern, contentType, effectiveRole, shape, width, height, accessibilityLabel]);
  
  // Generate skeleton elements
  const skeletonElements = useMemo(() => {
    return generateSkeletonElements(skeletonPattern, count);
  }, [skeletonPattern, count]);
  
  // Generate accessibility message
  const accessibilityMessage = useMemo(() => {
    if (accessibilityLabel) return accessibilityLabel;
    return getAccessibilityMessage(contentType, count);
  }, [accessibilityLabel, contentType, count]);
  
  // Screen reader announcement (only once)
  useEffect(() => {
    if (enableScreenReaderText && !announcementMade) {
      // Create live region for screen reader announcement
      const announcement = document.createElement('div');
      announcement.setAttribute('aria-live', 'polite');
      announcement.setAttribute('aria-atomic', 'true');
      announcement.className = 'sr-only';
      announcement.textContent = accessibilityMessage;
      
      document.body.appendChild(announcement);
      setAnnouncementMade(true);
      
      // Clean up after announcement
      setTimeout(() => {
        if (document.body.contains(announcement)) {
          document.body.removeChild(announcement);
        }
      }, 1000);
    }
  }, [enableScreenReaderText, announcementMade, accessibilityMessage]);
  
  // Generate CSS classes for theming and responsive behavior
  const skeletonClasses = useMemo(() => {
    return clsx(
      // Base skeleton classes
      'skeleton-loader',
      skeletonPattern.containerClass,
      
      // Animation classes
      {
        'skeleton-animated': !shouldDisableAnimation,
        'skeleton-static': shouldDisableAnimation,
        'skeleton-pulse': !shouldDisableAnimation && currentTheme.mode === 'light',
        'skeleton-shimmer': !shouldDisableAnimation && currentTheme.mode === 'dark'
      },
      
      // Role-based theming
      {
        'skeleton-district-admin': effectiveRole === UserRole.DISTRICT_ADMIN,
        'skeleton-principal': effectiveRole === UserRole.PRINCIPAL,
        'skeleton-teacher': effectiveRole === UserRole.TEACHER,
        'skeleton-supply-officer': effectiveRole === UserRole.SUPPLY_OFFICER
      },
      
      // Educational context classes
      {
        'skeleton-offline': isOffline && syncAware,
        'skeleton-sync-needed': syncAware && lastSyncTime && (Date.now() - lastSyncTime) > 3600000, // 1 hour
        'skeleton-high-contrast': currentTheme.highContrast
      },
      
      // Network-aware classes
      {
        'skeleton-slow-connection': networkQuality === 'poor',
        'skeleton-fast-connection': networkQuality === 'excellent'
      },
      
      // Custom className
      className
    );
  }, [
    skeletonPattern.containerClass,
    shouldDisableAnimation,
    currentTheme.mode,
    currentTheme.highContrast,
    effectiveRole,
    isOffline,
    syncAware,
    lastSyncTime,
    networkQuality,
    className
  ]);
  
  // Render individual skeleton element
  const renderSkeletonElement = useCallback((element: SkeletonElementConfig, index: number) => {
    const elementClasses = clsx(
      'skeleton-element',
      `skeleton-${element.shape}`,
      element.className,
      {
        'skeleton-delayed': element.animationDelay > 0
      }
    );
    
    const elementStyle: React.CSSProperties = {
      width: element.width,
      height: element.height,
      animationDelay: shouldDisableAnimation ? '0ms' : `${element.animationDelay}ms`,
      animationDuration: shouldDisableAnimation ? '0ms' : `${SKELETON_ANIMATION_DURATION}ms`
    };
    
    return (
      <div
        key={`skeleton-element-${index}`}
        className={elementClasses}
        style={elementStyle}
        aria-hidden="true"
      />
    );
  }, [shouldDisableAnimation]);
  
  return (
    <div
      ref={ref}
      className={skeletonClasses}
      role={skeletonPattern.accessibility.role}
      aria-label={skeletonPattern.accessibility.label}
      aria-describedby={enableScreenReaderText ? 'skeleton-description' : undefined}
      data-testid={testId}
      data-content-type={contentType}
      data-user-role={effectiveRole}
      data-offline={isOffline}
      data-estimated-time={estimatedLoadTime}
    >
      {/* Skeleton elements */}
      {skeletonElements.map((element, index) => renderSkeletonElement(element, index))}
      
      {/* Hidden description for screen readers */}
      {enableScreenReaderText && (
        <div id="skeleton-description" className="sr-only">
          {skeletonPattern.accessibility.description}
          {estimatedLoadTime && ` Estimated loading time: ${Math.ceil(estimatedLoadTime / 1000)} seconds`}
          {syncAware && isOffline && ' - Working offline, data will sync when connection is restored'}
        </div>
      )}
      
      {/* Offline status indicator */}
      {syncAware && isOffline && (
        <div className="skeleton-offline-indicator" aria-hidden="true">
          <span className="skeleton-offline-dot"></span>
          <span className="skeleton-offline-text">Offline</span>
        </div>
      )}
    </div>
  );
});

// Set display name for debugging
SkeletonLoader.displayName = 'SkeletonLoader';

// Export types and interfaces
export type {
  SkeletonLoaderProps,
  SkeletonShape,
  EducationalContentType,
  EducationalSkeletonPattern
};

// Export default component
export default SkeletonLoader;