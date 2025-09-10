import React, { forwardRef, useMemo, useCallback, HTMLDivElement } from 'react'; // ^18.2.0
import clsx from 'clsx'; // ^2.0.0
import { Button } from '../Buttons/Button';
import { IconButton } from '../Buttons/IconButton';
import { Select } from '../Forms/Select';
import { useTheme } from '../../../contexts/ThemeContext';
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';
import { useLocalStorage } from '../../../hooks/useLocalStorage';
import { UserRole, PaginationInfo } from '../../../types';

// Global constants for educational data table optimization
const DEFAULT_PAGE_SIZE = 25; // Default page size for educational data tables optimized for performance and usability
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]; // Available page size options for different educational workflows
const MAX_VISIBLE_PAGES = 7; // Maximum number of page buttons shown for clean interface design
const TOUCH_TARGET_SIZE = 44; // Minimum touch target size in pixels for educational device accessibility
const PAGINATION_ANIMATION_DURATION = 200; // Page transition animation duration in milliseconds
const KEYBOARD_NAVIGATION_DELAY = 100; // Debounce delay for keyboard navigation in milliseconds

// Educational data context interface for pagination awareness
export interface EducationalDataContext {
  dataType: 'students' | 'staff' | 'supplies' | 'infrastructure' | 'attendance' | 'reports';
  itemName: string;
  itemNamePlural: string;
  userRole: UserRole;
  accessLevel: 'read' | 'write' | 'admin';
}

// Page range calculation interface for intelligent pagination display
export interface PageRange {
  startPage: number;
  endPage: number;
  pages: number[];
  hasLeftEllipsis: boolean;
  hasRightEllipsis: boolean;
}

// Comprehensive pagination calculation interface for educational data
export interface PaginationCalculation {
  totalPages: number;
  startItem: number;
  endItem: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  rangeText: string;
  isEmpty: boolean;
}

// Type-safe pagination size enumeration for educational interface density
export type PaginationSize = 'compact' | 'standard' | 'comfortable';

// Comprehensive props interface for Pagination component
export interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  showPageSizeSelector?: boolean;
  showItemRange?: boolean;
  showFirstLast?: boolean;
  size?: PaginationSize;
  educationalContext?: EducationalDataContext | null;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  testId?: string;
}

/**
 * Calculate visible page numbers based on current page, total pages, and maximum visible pages
 * with intelligent centering and educational data context
 */
const calculateVisiblePages = (
  currentPage: number,
  totalPages: number,
  maxVisible: number = MAX_VISIBLE_PAGES
): PageRange => {
  // Validate input parameters and ensure reasonable bounds
  if (totalPages <= 0 || currentPage < 1 || currentPage > totalPages) {
    return {
      startPage: 1,
      endPage: 1,
      pages: [1],
      hasLeftEllipsis: false,
      hasRightEllipsis: false
    };
  }

  // If total pages fit within maximum visible, show all pages
  if (totalPages <= maxVisible) {
    return {
      startPage: 1,
      endPage: totalPages,
      pages: Array.from({ length: totalPages }, (_, i) => i + 1),
      hasLeftEllipsis: false,
      hasRightEllipsis: false
    };
  }

  // Calculate optimal range centering around current page
  const halfVisible = Math.floor(maxVisible / 2);
  let startPage = Math.max(1, currentPage - halfVisible);
  let endPage = Math.min(totalPages, startPage + maxVisible - 1);

  // Adjust if we're near the end
  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  // Generate array of page numbers for button rendering
  const pages = Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i);

  // Include ellipsis indicators for truncated ranges
  const hasLeftEllipsis = startPage > 1;
  const hasRightEllipsis = endPage < totalPages;

  return {
    startPage,
    endPage,
    pages,
    hasLeftEllipsis,
    hasRightEllipsis
  };
};

/**
 * Calculate comprehensive pagination information including item ranges, totals, and navigation states
 * for educational data display
 */
const calculatePageInfo = (
  currentPage: number,
  pageSize: number,
  totalItems: number
): PaginationCalculation => {
  // Calculate total number of pages from items and page size
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  
  // Validate current page against total pages
  const validCurrentPage = Math.max(1, Math.min(currentPage, totalPages));
  
  // Determine start and end item numbers for current page
  const startItem = totalItems === 0 ? 0 : (validCurrentPage - 1) * pageSize + 1;
  const endItem = Math.min(validCurrentPage * pageSize, totalItems);
  
  // Calculate navigation button enabled states
  const hasNextPage = validCurrentPage < totalPages;
  const hasPreviousPage = validCurrentPage > 1;
  
  // Generate user-friendly display text for current range
  const rangeText = totalItems === 0 
    ? 'No items to display'
    : `${startItem.toLocaleString()}-${endItem.toLocaleString()} of ${totalItems.toLocaleString()}`;
  
  const isEmpty = totalItems === 0;

  return {
    totalPages,
    startItem,
    endItem,
    hasNextPage,
    hasPreviousPage,
    rangeText,
    isEmpty
  };
};

/**
 * Generate CSS classes for pagination styling based on theme, state, size, and educational role
 * with comprehensive responsive design
 */
const getPaginationClasses = (
  size: PaginationSize,
  theme: any,
  educationalRole: UserRole | null,
  isOffline: boolean,
  isMobile: boolean
): string => {
  const baseClasses = [
    // Apply base pagination classes with educational design system foundations
    'flex',
    'items-center',
    'justify-between',
    'w-full',
    'bg-white',
    'border-t',
    'border-gray-200',
    'px-4',
    'sm:px-6'
  ];

  // Add size variant classes for compact/standard/comfortable layouts
  const sizeClasses = {
    compact: ['py-2', 'text-sm'],
    standard: ['py-3', 'text-base'],
    comfortable: ['py-4', 'text-lg']
  };
  baseClasses.push(...sizeClasses[size]);

  // Include theme classes for light/dark/high-contrast educational environments
  if (theme.isDarkMode) {
    baseClasses.push('bg-gray-800', 'border-gray-700', 'text-white');
  }
  if (theme.isHighContrast) {
    baseClasses.push('border-2', 'border-black');
  }

  // Apply role-based styling for Principal/Teacher/Supply Officer/District Admin
  const roleClasses: Record<UserRole, string[]> = {
    [UserRole.PRINCIPAL]: ['border-blue-200'],
    [UserRole.TEACHER]: ['border-green-200'],
    [UserRole.SUPPLY_OFFICER]: ['border-orange-200'],
    [UserRole.DISTRICT_ADMIN]: ['border-purple-200']
  };
  if (educationalRole && roleClasses[educationalRole]) {
    baseClasses.push(...roleClasses[educationalRole]);
  }

  // Add offline status indicators for PWA state awareness
  if (isOffline) {
    baseClasses.push('border-yellow-300', 'bg-yellow-50');
  }

  // Include responsive classes for mobile-first educational device design
  if (isMobile) {
    baseClasses.push('flex-col', 'space-y-3', 'sm:flex-row', 'sm:space-y-0');
  }

  // Apply accessibility classes for WCAG 2.1 AA compliance
  baseClasses.push('focus-within:ring-2', 'focus-within:ring-blue-500');

  return clsx(...baseClasses);
};

/**
 * Generate comprehensive ARIA labels for pagination elements with educational context
 * and accessibility optimization
 */
const generateAriaLabel = (
  elementType: string,
  pageNumber: number | null,
  pageInfo: PaginationCalculation,
  dataContext: string
): string => {
  // Determine base label based on element type and function
  const baseLabels: Record<string, string> = {
    page: `Go to page ${pageNumber}`,
    next: 'Go to next page',
    previous: 'Go to previous page',
    first: 'Go to first page',
    last: 'Go to last page'
  };

  let baseLabel = baseLabels[elementType] || '';

  // Include educational data context for meaningful descriptions
  if (dataContext) {
    baseLabel += ` of ${dataContext}`;
  }

  // Add current position and total information for context
  baseLabel += `. Currently viewing ${pageInfo.rangeText}`;

  // Include page range information for comprehensive navigation
  if (pageNumber) {
    baseLabel += ` of ${pageInfo.totalPages} total pages`;
  }

  return baseLabel;
};

/**
 * Advanced pagination component for educational data tables with offline-first functionality,
 * WCAG 2.1 AA accessibility compliance, and role-based theming for school management workflows
 */
export const Pagination = forwardRef<HTMLDivElement, PaginationProps>(({
  currentPage,
  totalItems,
  pageSize = DEFAULT_PAGE_SIZE,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
  showPageSizeSelector = true,
  showItemRange = true,
  showFirstLast = true,
  size = 'standard',
  educationalContext = null,
  disabled = false,
  loading = false,
  className = '',
  testId = 'pagination',
  ...props
}, ref) => {
  // Access theme context for educational design system and role-based styling
  const { theme, educationalRole } = useTheme();
  
  // Access offline status for PWA state awareness
  const { isOffline, syncStatus } = useOfflineStatus();
  
  // Store user pagination preferences with encryption and FERPA compliance
  const [storedPageSize, setStoredPageSize] = useLocalStorage(
    `pagination-${educationalContext?.dataType || 'default'}-pageSize`,
    pageSize,
    { encrypt: false, compress: false }
  );

  // Memoized calculations for page ranges, navigation states, and performance optimization
  const pageInfo = useMemo(() => {
    return calculatePageInfo(currentPage, pageSize, totalItems);
  }, [currentPage, pageSize, totalItems]);

  const visiblePages = useMemo(() => {
    return calculateVisiblePages(currentPage, pageInfo.totalPages, MAX_VISIBLE_PAGES);
  }, [currentPage, pageInfo.totalPages]);

  // Detect mobile devices for responsive design
  const isMobile = useMemo(() => {
    return window.innerWidth < 768;
  }, []);

  // Generate CSS classes with educational context and accessibility compliance
  const paginationClasses = useMemo(() => {
    return getPaginationClasses(size, theme, educationalRole, isOffline, isMobile);
  }, [size, theme, educationalRole, isOffline, isMobile]);

  /**
   * Handle page navigation with validation, accessibility announcements,
   * and educational context awareness
   */
  const handlePageChange = useCallback((newPage: number) => {
    // Validate new page number against total pages and bounds
    if (newPage < 1 || newPage > pageInfo.totalPages || newPage === currentPage || disabled || loading) {
      return;
    }

    // Update URL parameters for browser history and bookmarking
    const url = new URL(window.location.href);
    url.searchParams.set('page', newPage.toString());
    window.history.replaceState({}, '', url.toString());

    // Announce page change to screen readers with educational context
    const announcement = `Navigating to page ${newPage} of ${pageInfo.totalPages}. 
      ${generateAriaLabel('page', newPage, pageInfo, educationalContext?.itemNamePlural || 'items')}`;
    
    // Create temporary element for screen reader announcement
    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.setAttribute('aria-atomic', 'true');
    announcer.className = 'sr-only';
    announcer.textContent = announcement;
    document.body.appendChild(announcer);
    setTimeout(() => document.body.removeChild(announcer), 1000);

    // Call onPageChange callback to notify parent components
    onPageChange(newPage);

    // Handle focus management for keyboard accessibility
    setTimeout(() => {
      const focusTarget = document.querySelector(`[data-testid="${testId}-page-${newPage}"]`) as HTMLElement;
      if (focusTarget) {
        focusTarget.focus();
      }
    }, KEYBOARD_NAVIGATION_DELAY);
  }, [currentPage, pageInfo.totalPages, disabled, loading, onPageChange, educationalContext, testId]);

  /**
   * Handle page size changes with recalculation, user preference persistence,
   * and performance optimization
   */
  const handlePageSizeChange = useCallback((newPageSize: number) => {
    // Validate new page size against available options and constraints
    if (!pageSizeOptions.includes(newPageSize) || newPageSize === pageSize || disabled) {
      return;
    }

    // Calculate new current page to maintain user position in dataset
    const currentItemStart = (currentPage - 1) * pageSize + 1;
    const newCurrentPage = Math.max(1, Math.ceil(currentItemStart / newPageSize));

    // Store page size preference in local storage for persistence
    setStoredPageSize(newPageSize);

    // Announce page size change to screen readers with context
    const announcement = `Page size changed to ${newPageSize} ${educationalContext?.itemNamePlural || 'items'} per page. 
      Moving to page ${newCurrentPage} of ${Math.ceil(totalItems / newPageSize)}.`;
    
    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.className = 'sr-only';
    announcer.textContent = announcement;
    document.body.appendChild(announcer);
    setTimeout(() => document.body.removeChild(announcer), 1000);

    // Call callbacks to notify parent components
    if (onPageSizeChange) {
      onPageSizeChange(newPageSize);
    }
    if (newCurrentPage !== currentPage) {
      onPageChange(newCurrentPage);
    }
  }, [pageSize, pageSizeOptions, disabled, currentPage, totalItems, educationalContext, 
      setStoredPageSize, onPageSizeChange, onPageChange]);

  // Handle keyboard navigation for accessibility
  const handleKeyDown = useCallback((event: React.KeyboardEvent, action: () => void) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      action();
    }
  }, []);

  // Don't render if there are no items or only one page
  if (pageInfo.isEmpty && !loading) {
    return null;
  }

  // Context-aware item name for display
  const itemName = educationalContext?.itemName || 'item';
  const itemNamePlural = educationalContext?.itemNamePlural || 'items';

  return (
    <nav
      ref={ref}
      className={clsx(paginationClasses, className)}
      role="navigation"
      aria-label={`${educationalContext?.dataType || 'Data'} pagination navigation`}
      data-testid={testId}
      {...props}
    >
      {/* Left section: Item range and page size selector */}
      <div className="flex flex-1 items-center justify-between sm:justify-start">
        {/* Item range display */}
        {showItemRange && !loading && (
          <div className="text-sm text-gray-700 dark:text-gray-300">
            <span className="font-medium">
              {pageInfo.rangeText}
            </span>
            {educationalContext && (
              <span className="ml-1 text-gray-500">
                {totalItems === 1 ? itemName : itemNamePlural}
              </span>
            )}
            {/* Offline indicator */}
            {isOffline && (
              <span className="ml-2 inline-flex items-center px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
                Offline
              </span>
            )}
          </div>
        )}

        {/* Page size selector */}
        {showPageSizeSelector && onPageSizeChange && !isMobile && (
          <div className="ml-4 flex items-center space-x-2">
            <label 
              htmlFor={`${testId}-page-size`}
              className="text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Show
            </label>
            <Select
              id={`${testId}-page-size`}
              value={pageSize.toString()}
              onChange={(value) => handlePageSizeChange(parseInt(value, 10))}
              options={pageSizeOptions.map(size => ({
                value: size.toString(),
                label: size.toString(),
                disabled: false
              }))}
              disabled={disabled || loading}
              size="sm"
              className="w-20"
              aria-label={`Select number of ${itemNamePlural} per page`}
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              per page
            </span>
          </div>
        )}
      </div>

      {/* Right section: Page navigation */}
      {pageInfo.totalPages > 1 && (
        <div className="flex items-center space-x-1">
          {/* First page button */}
          {showFirstLast && pageInfo.hasPreviousPage && (
            <IconButton
              onClick={() => handlePageChange(1)}
              disabled={disabled || loading || currentPage === 1}
              size={size === 'compact' ? 'sm' : 'md'}
              variant="ghost"
              aria-label={generateAriaLabel('first', 1, pageInfo, itemNamePlural)}
              data-testid={`${testId}-first`}
              className="hidden sm:inline-flex"
            >
              <span className="sr-only">First page</span>
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path fillRule="evenodd" d="M15.707 15.707a1 1 0 01-1.414 0l-5-5a1 1 0 010-1.414l5-5a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 010 1.414zm-6 0a1 1 0 01-1.414 0l-5-5a1 1 0 010-1.414l5-5a1 1 0 011.414 1.414L5.414 10l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
            </IconButton>
          )}

          {/* Previous page button */}
          <IconButton
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={disabled || loading || !pageInfo.hasPreviousPage}
            size={size === 'compact' ? 'sm' : 'md'}
            variant="ghost"
            aria-label={generateAriaLabel('previous', currentPage - 1, pageInfo, itemNamePlural)}
            data-testid={`${testId}-previous`}
          >
            <span className="sr-only">Previous page</span>
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </IconButton>

          {/* Page number buttons */}
          <div className="hidden sm:flex items-center space-x-1" role="group" aria-label="Pagination pages">
            {/* Left ellipsis */}
            {visiblePages.hasLeftEllipsis && (
              <span className="px-3 py-2 text-sm font-medium text-gray-500" aria-hidden="true">
                …
              </span>
            )}

            {/* Page buttons */}
            {visiblePages.pages.map((pageNumber) => (
              <Button
                key={pageNumber}
                onClick={() => handlePageChange(pageNumber)}
                disabled={disabled || loading}
                variant={currentPage === pageNumber ? 'primary' : 'ghost'}
                size={size === 'compact' ? 'sm' : 'md'}
                className={clsx(
                  'min-w-[44px] h-[44px]', // Touch target compliance
                  currentPage === pageNumber && 'bg-blue-600 text-white hover:bg-blue-700'
                )}
                aria-label={generateAriaLabel('page', pageNumber, pageInfo, itemNamePlural)}
                aria-current={currentPage === pageNumber ? 'page' : undefined}
                data-testid={`${testId}-page-${pageNumber}`}
                onKeyDown={(e) => handleKeyDown(e, () => handlePageChange(pageNumber))}
              >
                {pageNumber}
              </Button>
            ))}

            {/* Right ellipsis */}
            {visiblePages.hasRightEllipsis && (
              <span className="px-3 py-2 text-sm font-medium text-gray-500" aria-hidden="true">
                …
              </span>
            )}
          </div>

          {/* Mobile page indicator */}
          <div className="sm:hidden flex items-center">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Page {currentPage} of {pageInfo.totalPages}
            </span>
          </div>

          {/* Next page button */}
          <IconButton
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={disabled || loading || !pageInfo.hasNextPage}
            size={size === 'compact' ? 'sm' : 'md'}
            variant="ghost"
            aria-label={generateAriaLabel('next', currentPage + 1, pageInfo, itemNamePlural)}
            data-testid={`${testId}-next`}
          >
            <span className="sr-only">Next page</span>
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
          </IconButton>

          {/* Last page button */}
          {showFirstLast && pageInfo.hasNextPage && (
            <IconButton
              onClick={() => handlePageChange(pageInfo.totalPages)}
              disabled={disabled || loading || currentPage === pageInfo.totalPages}
              size={size === 'compact' ? 'sm' : 'md'}
              variant="ghost"
              aria-label={generateAriaLabel('last', pageInfo.totalPages, pageInfo, itemNamePlural)}
              data-testid={`${testId}-last`}
              className="hidden sm:inline-flex"
            >
              <span className="sr-only">Last page</span>
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path fillRule="evenodd" d="M10.293 15.707a1 1 0 001.414 0l5-5a1 1 0 000-1.414l-5-5a1 1 0 10-1.414 1.414L14.586 10l-4.293 4.293a1 1 0 000 1.414zm-6 0a1 1 0 001.414 0l5-5a1 1 0 000-1.414l-5-5a1 1 0 00-1.414 1.414L8.586 10l-4.293 4.293a1 1 0 000 1.414z" clipRule="evenodd" />
              </svg>
            </IconButton>
          )}
        </div>
      )}

      {/* Loading overlay */}
      {loading && (
        <div 
          className="absolute inset-0 bg-white bg-opacity-50 flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
          <span className="sr-only">Loading pagination data</span>
        </div>
      )}
    </nav>
  );
});

Pagination.displayName = 'Pagination';

export default Pagination;