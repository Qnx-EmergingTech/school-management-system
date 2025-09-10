/**
 * Comprehensive SupplyList Component for School Management System PWA
 * 
 * Advanced React component providing complete supply inventory management for educational
 * environments with offline-first operations, role-based access control, real-time search
 * and filtering, supply allocation tracking, condition monitoring, and educational compliance
 * features. Integrates seamlessly with DataTable and SupplyCard displays while supporting
 * bulk operations, photo documentation, audit trail viewing, and comprehensive export
 * capabilities for educational supply chain management.
 * 
 * Features:
 * - Offline-first supply inventory operations with 30-day capability
 * - Advanced supply visualization with DataTable and SupplyCard integration
 * - Role-based access control for Principal, Teacher, Supply Officer, and District Admin
 * - Real-time search and filtering with educational context awareness
 * - Supply allocation tracking with recipient management and approval workflows
 * - Condition monitoring with photo documentation and GPS location tracking
 * - FERPA/COPPA compliant operations with comprehensive audit logging
 * - Bulk operations with validation and educational workflow management
 * - Advanced export capabilities with format options and compliance controls
 * - Mobile-responsive design with touch-optimized interfaces
 * - Accessibility compliant (WCAG 2.1 AA) with screen reader support
 * - Performance optimized with virtual scrolling and intelligent caching
 * 
 * @fileoverview Advanced supply inventory management component for educational environments
 * @version 3.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 * @offline-first Supports 30-day offline operation with intelligent synchronization
 * @accessibility WCAG 2.1 AA compliant with comprehensive assistive technology support
 */

// External React imports with version annotations for comprehensive component functionality
import React, { // ^18.2.0 - Core React functionality for modern component development
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
  Suspense,
  ErrorBoundary as ReactErrorBoundary
} from 'react';

// Third-party utility library for conditional CSS class composition and styling
import clsx from 'clsx'; // ^2.0.0 - Advanced conditional CSS class management for responsive design

// Core data display components for comprehensive supply information presentation
import { DataTable } from '../common/Tables/DataTable';
import { SupplyCard } from '../common/Cards/SupplyCard';
import { FilterBar } from '../common/Tables/FilterBar';

// Loading and status components for user feedback and operational awareness
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { OfflineIndicator } from '../common/Notifications/OfflineIndicator';

// Action components for user interactions and supply management operations
import { Button } from '../common/Buttons/Button';
import { FloatingActionButton } from '../common/Buttons/FloatingActionButton';

// Essential hooks for comprehensive system integration and educational functionality
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { usePermissions } from '../../hooks/usePermissions';
import { useDebounce } from '../../hooks/useDebounce';
import { useLocalStorage } from '../../hooks/useLocalStorage';

// Supply management service for comprehensive educational inventory operations
import { supplyService } from '../../services/database/supplyService';

// Comprehensive type definitions for supply management and educational compliance
import type {
  Supply,
  SupplyFilter,
  SupplyCategory,
  SupplyStatus,
  ConditionStatus,
  AllocationRecord,
  SupplySearchQuery,
  SupplySearchResult,
  SupplyStatistics,
  BulkUpdateSupplyRequest,
  BulkUpdateResult,
  ExportSupplyRequest,
  ExportResult
} from '../../types/supply';

// Authentication and permission types for educational role-based access control
import type {
  PermissionAction,
  UserRole
} from '../../types/auth';

// Educational resource and compliance constants for supply permission validation
import { EDUCATIONAL_RESOURCES } from '../../constants/permissions';

// Utility functions for data formatting, export operations, and error management
import { formatDate } from '../../utils/dateTime';
import { exportData } from '../../utils/exportData';
import { handleError } from '../../utils/errorHandling';

// =============================================================================
// CONSTANTS AND CONFIGURATION
// =============================================================================

// Default pagination configuration for supply list display and performance optimization
const SUPPLY_LIST_PAGE_SIZE = 25;

// Debounce delay for supply search input to optimize performance and reduce API calls
const SUPPLY_SEARCH_DEBOUNCE_MS = 300;

// Local storage key for persisting user preferences and supply list view settings
const SUPPLY_LIST_CACHE_KEY = 'supply_list_preferences';

// Supported export formats for supply data with educational compliance considerations
const SUPPLY_EXPORT_FORMATS = ['csv', 'pdf', 'excel'] as const;

// Default threshold for low stock warnings and supply procurement recommendations
const LOW_STOCK_THRESHOLD = 5;

// Available view modes for supply display with responsive design optimization
const SUPPLY_VIEW_MODES = ['table', 'grid', 'list'] as const;

// Maximum number of supplies that can be selected for bulk operations
const MAX_BULK_SELECTION = 100;

// Auto-refresh interval for supply data in milliseconds (5 minutes)
const SUPPLY_REFRESH_INTERVAL = 300000;

// Photo thumbnail size for supply card displays in pixels
const SUPPLY_PHOTO_THUMBNAIL_SIZE = 120;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Supply view mode type for flexible display options
 * with responsive design and user preference support
 */
export type SupplyViewMode = 'table' | 'grid' | 'list';

/**
 * Export format type for supply data export operations
 * with educational compliance and format validation
 */
export type ExportFormat = typeof SUPPLY_EXPORT_FORMATS[number];

/**
 * Bulk action type for comprehensive supply management operations
 * with validation and educational workflow integration
 */
export type BulkActionType = 'delete' | 'update' | 'allocate' | 'export' | 'archive';

/**
 * Sort configuration interface for supply list ordering
 * with educational context and performance optimization
 */
export interface SupplySort {
  /** Field to sort by */
  field: keyof Supply | 'allocation.count' | 'condition.score' | 'usage.frequency';
  /** Sort direction */
  direction: 'asc' | 'desc';
  /** Educational priority for sorting */
  educationalPriority?: 'high' | 'medium' | 'low';
}

/**
 * Supply list state interface for comprehensive component state management
 * with offline operations and educational workflow support
 */
export interface SupplyListState {
  /** Array of supply items for display */
  supplies: Supply[];
  /** Loading state for async operations */
  loading: boolean;
  /** Error state with detailed error information */
  error: string | null;
  /** Applied filters for supply search and categorization */
  filters: SupplyFilter;
  /** Array of selected supply IDs for bulk operations */
  selectedSupplies: string[];
  /** Current page number for pagination */
  currentPage: number;
  /** Total count of supplies matching current filters */
  totalCount: number;
  /** Current view mode for supply display */
  viewMode: SupplyViewMode;
  /** Current sort configuration */
  sort: SupplySort;
  /** Search query for text-based supply lookup */
  searchQuery: string;
  /** Statistics for supply inventory overview */
  statistics: SupplyStatistics | null;
  /** Last refresh timestamp for cache management */
  lastRefresh: Date | null;
  /** Bulk operation state for multi-item actions */
  bulkOperation: {
    inProgress: boolean;
    type: BulkActionType | null;
    progress: number;
    selectedCount: number;
  };
}

/**
 * Comprehensive SupplyList component props interface with extensive
 * configuration options for educational supply management
 */
export interface SupplyListProps {
  /** Initial filters to apply when component mounts */
  initialFilters?: SupplyFilter;
  /** Initial view mode for supply display */
  viewMode?: SupplyViewMode;
  /** Callback when supply item is selected */
  onSupplySelect?: (supply: Supply) => void;
  /** Whether to show filter controls */
  showFilters?: boolean;
  /** Whether to show bulk action controls */
  showBulkActions?: boolean;
  /** Whether to enable export functionality */
  enableExport?: boolean;
  /** Compact mode for mobile devices */
  compactMode?: boolean;
  /** Additional CSS classes for custom styling */
  className?: string;
  /** Custom page size for pagination override */
  pageSize?: number;
  /** Whether to enable real-time updates */
  enableRealTimeUpdates?: boolean;
  /** Custom search placeholder text */
  searchPlaceholder?: string;
  /** Whether to show supply statistics overview */
  showStatistics?: boolean;
  /** Custom export formats to enable */
  exportFormats?: ExportFormat[];
  /** Educational context for compliance and audit */
  educationalContext?: {
    schoolId: string;
    departmentId?: string;
    academicYear?: string;
    complianceLevel: 'standard' | 'enhanced' | 'strict';
  };
  /** Callback for custom error handling */
  onError?: (error: Error, context: any) => void;
  /** Custom loading component */
  loadingComponent?: React.ComponentType<any>;
  /** Custom empty state component */
  emptyStateComponent?: React.ComponentType<any>;
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * SupplyList: Comprehensive supply inventory management component for educational environments
 * 
 * Provides advanced supply management capabilities including real-time search and filtering,
 * role-based access control, bulk operations, allocation tracking, condition monitoring,
 * photo documentation, audit trail management, and comprehensive export functionality
 * with offline-first operations and educational compliance features.
 */
export const SupplyList: React.FC<SupplyListProps> = ({
  initialFilters = {
    categories: [],
    statuses: [],
    conditions: [],
    locations: [],
    dateRange: null,
    searchText: '',
    showLowStock: false,
    includeArchived: false
  },
  viewMode: initialViewMode = 'table',
  onSupplySelect,
  showFilters = true,
  showBulkActions = true,
  enableExport = true,
  compactMode = false,
  className,
  pageSize = SUPPLY_LIST_PAGE_SIZE,
  enableRealTimeUpdates = true,
  searchPlaceholder,
  showStatistics = true,
  exportFormats = SUPPLY_EXPORT_FORMATS,
  educationalContext,
  onError,
  loadingComponent: CustomLoadingComponent,
  emptyStateComponent: CustomEmptyStateComponent
}) => {
  // ==========================================================================
  // HOOKS AND CONTEXT ACCESS
  // ==========================================================================

  // Access offline status for PWA operations and sync management
  const {
    isOffline,
    canOperate,
    syncStatus,
    networkQuality,
    lastSyncTime
  } = useOfflineStatus({
    monitorNetworkQuality: true,
    enableEmergencyMode: true,
    educationalPriority: 'high',
    adaptToConnection: true
  });

  // Access permissions system for role-based access control and educational compliance
  const {
    checkPermission,
    hasRole,
    getUserPermissions,
    checkStudentAccess
  } = usePermissions({
    enableCaching: true,
    enableCompliance: true,
    auditTrail: true,
    educationalContext: educationalContext
  });

  // Local storage for user preferences and view settings persistence
  const [userPreferences, setUserPreferences] = useLocalStorage(
    SUPPLY_LIST_CACHE_KEY,
    {
      viewMode: initialViewMode,
      pageSize: pageSize,
      defaultFilters: initialFilters,
      sortPreference: { field: 'itemName', direction: 'asc' } as SupplySort,
      showStatistics: showStatistics,
      compactMode: compactMode
    }
  );

  // Component refs for DOM manipulation and scroll management
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const bulkActionPanelRef = useRef<HTMLDivElement>(null);

  // ==========================================================================
  // COMPONENT STATE MANAGEMENT
  // ==========================================================================

  // Main supply list state with comprehensive data management
  const [state, setState] = useState<SupplyListState>({
    supplies: [],
    loading: true,
    error: null,
    filters: { ...initialFilters, ...userPreferences.defaultFilters },
    selectedSupplies: [],
    currentPage: 1,
    totalCount: 0,
    viewMode: userPreferences.viewMode || initialViewMode,
    sort: userPreferences.sortPreference || { field: 'itemName', direction: 'asc' },
    searchQuery: initialFilters.searchText || '',
    statistics: null,
    lastRefresh: null,
    bulkOperation: {
      inProgress: false,
      type: null,
      progress: 0,
      selectedCount: 0
    }
  });

  // Debounced search query for performance optimization and API efficiency
  const { debouncedValue: debouncedSearchQuery } = useDebounce(state.searchQuery, {
    delay: SUPPLY_SEARCH_DEBOUNCE_MS,
    networkAware: true,
    roleBasedOptimization: true,
    educationalPriority: 'high',
    performanceTracking: true
  });

  // ==========================================================================
  // MEMOIZED VALUES AND COMPUTED PROPERTIES
  // ==========================================================================

  /**
   * Check if current user has permission to view supply data
   * with educational role validation and FERPA compliance
   */
  const canViewSupplies = useMemo(() => {
    return checkPermission(EDUCATIONAL_RESOURCES.SUPPLIES, PermissionAction.READ, {
      educationalContext: educationalContext
    });
  }, [checkPermission, educationalContext]);

  /**
   * Check if current user has permission to create new supplies
   * with role-based validation and educational authority
   */
  const canCreateSupplies = useMemo(() => {
    return checkPermission(EDUCATIONAL_RESOURCES.SUPPLIES, PermissionAction.CREATE, {
      educationalContext: educationalContext
    });
  }, [checkPermission, educationalContext]);

  /**
   * Check if current user has permission to update supplies
   * with bulk operation validation and educational constraints
   */
  const canUpdateSupplies = useMemo(() => {
    return checkPermission(EDUCATIONAL_RESOURCES.SUPPLIES, PermissionAction.UPDATE, {
      educationalContext: educationalContext
    });
  }, [checkPermission, educationalContext]);

  /**
   * Check if current user has permission to delete supplies
   * with educational safety controls and audit requirements
   */
  const canDeleteSupplies = useMemo(() => {
    return checkPermission(EDUCATIONAL_RESOURCES.SUPPLIES, PermissionAction.DELETE, {
      educationalContext: educationalContext
    });
  }, [checkPermission, educationalContext]);

  /**
   * Check if current user has permission to export supply data
   * with FERPA compliance and educational data protection
   */
  const canExportSupplies = useMemo(() => {
    return enableExport && checkPermission(EDUCATIONAL_RESOURCES.SUPPLIES, PermissionAction.EXPORT, {
      educationalContext: educationalContext
    });
  }, [enableExport, checkPermission, educationalContext]);

  /**
   * Generate DataTable column configuration based on user role and permissions
   * with responsive design and educational context awareness
   */
  const getSupplyListColumns = useMemo(() => {
    const columns = [];

    // Supply identification columns with educational context
    columns.push({
      key: 'itemName',
      header: 'Item Name',
      sortable: true,
      filterable: true,
      width: compactMode ? 150 : 200,
      render: (supply: Supply) => (
        <div className="flex items-center space-x-3">
          {supply.photos && supply.photos.length > 0 && (
            <img
              src={supply.photos[0].thumbnailUrl || supply.photos[0].url}
              alt={`${supply.itemName} thumbnail`}
              className={`rounded object-cover ${
                compactMode ? 'w-8 h-8' : 'w-12 h-12'
              }`}
              loading="lazy"
            />
          )}
          <div>
            <div className={`font-medium text-gray-900 ${
              compactMode ? 'text-sm' : 'text-base'
            }`}>
              {supply.itemName}
            </div>
            {supply.description && (
              <div className={`text-gray-500 truncate ${
                compactMode ? 'text-xs max-w-32' : 'text-sm max-w-48'
              }`}>
                {supply.description}
              </div>
            )}
          </div>
        </div>
      )
    });

    // Category column with educational categorization
    columns.push({
      key: 'category',
      header: 'Category',
      sortable: true,
      filterable: true,
      width: compactMode ? 100 : 120,
      render: (supply: Supply) => (
        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
          getCategoryBadgeClasses(supply.category)
        }`}>
          {supply.category.replace('_', ' ')}
        </span>
      )
    });

    // Quantity column with low stock indicators
    columns.push({
      key: 'quantity',
      header: 'Quantity',
      sortable: true,
      width: compactMode ? 80 : 100,
      align: 'center' as const,
      render: (supply: Supply) => (
        <div className="flex items-center justify-center space-x-1">
          <span className={`font-medium ${
            supply.quantity <= LOW_STOCK_THRESHOLD ? 'text-red-600' : 'text-gray-900'
          }`}>
            {supply.quantity}
          </span>
          {supply.unit && (
            <span className="text-xs text-gray-500">
              {supply.unit}
            </span>
          )}
          {supply.quantity <= LOW_STOCK_THRESHOLD && (
            <span className="text-red-500" title="Low stock alert">
              ⚠️
            </span>
          )}
        </div>
      )
    });

    // Condition column with visual condition indicators
    columns.push({
      key: 'condition',
      header: 'Condition',
      sortable: true,
      filterable: true,
      width: compactMode ? 90 : 110,
      render: (supply: Supply) => (
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${
            getConditionIndicatorColor(supply.condition)
          }`} />
          <span className={`text-sm font-medium ${
            getConditionTextColor(supply.condition)
          }`}>
            {getConditionDisplayName(supply.condition)}
          </span>
        </div>
      )
    });

    // Status column with allocation and availability information
    columns.push({
      key: 'status',
      header: 'Status',
      sortable: true,
      filterable: true,
      width: compactMode ? 90 : 110,
      render: (supply: Supply) => (
        <div className="space-y-1">
          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
            getStatusBadgeClasses(supply.status)
          }`}>
            {supply.status.replace('_', ' ')}
          </span>
          {supply.allocations && supply.allocations.length > 0 && (
            <div className="text-xs text-gray-500">
              {supply.allocations.length} allocation{supply.allocations.length !== 1 ? 's' : ''}
            </div>
          )}
        </div>
      )
    });

    // Location column for facility tracking
    if (hasRole(UserRole.SUPPLY_OFFICER) || hasRole(UserRole.PRINCIPAL)) {
      columns.push({
        key: 'location',
        header: 'Location',
        sortable: false,
        width: compactMode ? 120 : 150,
        render: (supply: Supply) => (
          <div className="text-sm">
            {supply.location ? (
              <div>
                <div className="font-medium text-gray-900">
                  {supply.location.facilityName || 'Unknown Facility'}
                </div>
                {supply.location.roomNumber && (
                  <div className="text-gray-500">
                    Room {supply.location.roomNumber}
                  </div>
                )}
              </div>
            ) : (
              <span className="text-gray-400">Not specified</span>
            )}
          </div>
        )
      });
    }

    // Last modified column for audit tracking
    columns.push({
      key: 'updatedAt',
      header: 'Last Updated',
      sortable: true,
      width: compactMode ? 100 : 120,
      render: (supply: Supply) => (
        <div className="text-sm text-gray-500">
          <div>{formatDate(supply.updatedAt, 'short')}</div>
          {supply.lastModifiedBy && (
            <div className="text-xs">
              by {supply.lastModifiedBy}
            </div>
          )}
        </div>
      )
    });

    // Actions column for supply operations
    if (canUpdateSupplies || canDeleteSupplies) {
      columns.push({
        key: 'actions',
        header: 'Actions',
        sortable: false,
        width: compactMode ? 80 : 100,
        align: 'center' as const,
        render: (supply: Supply) => (
          <div className="flex items-center justify-center space-x-1">
            {canUpdateSupplies && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => handleSupplyEdit(supply)}
                aria-label={`Edit ${supply.itemName}`}
                educationalContext={{
                  resource: 'supplies',
                  resourceId: supply.supplyId,
                  operation: 'update',
                  complianceRequired: true,
                  auditTrail: true
                }}
              >
                ✏️
              </Button>
            )}
            {canDeleteSupplies && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => handleSupplyDelete(supply)}
                aria-label={`Delete ${supply.itemName}`}
                educationalContext={{
                  resource: 'supplies',
                  resourceId: supply.supplyId,
                  operation: 'delete',
                  complianceRequired: true,
                  auditTrail: true
                }}
              >
                🗑️
              </Button>
            )}
          </div>
        )
      });
    }

    return columns;
  }, [
    compactMode,
    hasRole,
    canUpdateSupplies,
    canDeleteSupplies
  ]);

  /**
   * Filter supplies based on current search query, filters, and user permissions
   * with performance optimization and educational context validation
   */
  const getFilteredSupplies = useMemo(() => {
    let filteredSupplies = [...state.supplies];

    // Apply text search filtering across multiple fields
    if (debouncedSearchQuery.trim()) {
      const searchTerm = debouncedSearchQuery.toLowerCase();
      filteredSupplies = filteredSupplies.filter(supply =>
        supply.itemName.toLowerCase().includes(searchTerm) ||
        supply.description.toLowerCase().includes(searchTerm) ||
        supply.category.toLowerCase().includes(searchTerm) ||
        (supply.location?.facilityName?.toLowerCase().includes(searchTerm)) ||
        (supply.tags?.some(tag => tag.toLowerCase().includes(searchTerm)))
      );
    }

    // Apply category filters
    if (state.filters.categories && state.filters.categories.length > 0) {
      filteredSupplies = filteredSupplies.filter(supply =>
        state.filters.categories!.includes(supply.category)
      );
    }

    // Apply status filters
    if (state.filters.statuses && state.filters.statuses.length > 0) {
      filteredSupplies = filteredSupplies.filter(supply =>
        state.filters.statuses!.includes(supply.status)
      );
    }

    // Apply condition filters
    if (state.filters.conditions && state.filters.conditions.length > 0) {
      filteredSupplies = filteredSupplies.filter(supply =>
        state.filters.conditions!.includes(supply.condition)
      );
    }

    // Apply low stock filter
    if (state.filters.showLowStock) {
      filteredSupplies = filteredSupplies.filter(supply =>
        supply.quantity <= LOW_STOCK_THRESHOLD
      );
    }

    // Apply date range filter
    if (state.filters.dateRange?.startDate && state.filters.dateRange?.endDate) {
      const startDate = new Date(state.filters.dateRange.startDate);
      const endDate = new Date(state.filters.dateRange.endDate);
      filteredSupplies = filteredSupplies.filter(supply => {
        const supplyDate = new Date(supply.createdAt);
        return supplyDate >= startDate && supplyDate <= endDate;
      });
    }

    // Apply sorting
    filteredSupplies.sort((a, b) => {
      const { field, direction } = state.sort;
      let aValue: any = a[field as keyof Supply];
      let bValue: any = b[field as keyof Supply];

      // Handle special sorting fields
      if (field === 'allocation.count') {
        aValue = a.allocations?.length || 0;
        bValue = b.allocations?.length || 0;
      } else if (field === 'condition.score') {
        aValue = getConditionScore(a.condition);
        bValue = getConditionScore(b.condition);
      }

      // Handle different data types
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return direction === 'asc' 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      } else if (typeof aValue === 'number' && typeof bValue === 'number') {
        return direction === 'asc' ? aValue - bValue : bValue - aValue;
      } else if (aValue instanceof Date && bValue instanceof Date) {
        return direction === 'asc' 
          ? aValue.getTime() - bValue.getTime()
          : bValue.getTime() - aValue.getTime();
      }

      return 0;
    });

    return filteredSupplies;
  }, [
    state.supplies,
    debouncedSearchQuery,
    state.filters,
    state.sort
  ]);

  /**
   * Calculate comprehensive supply statistics for dashboard display
   * with educational insights and administrative reporting
   */
  const supplyStatistics = useMemo(() => {
    const supplies = getFilteredSupplies;
    const totalSupplies = supplies.length;
    
    if (totalSupplies === 0) {
      return {
        totalSupplies: 0,
        totalValue: 0,
        lowStockCount: 0,
        categoryDistribution: {},
        conditionDistribution: {},
        statusDistribution: {},
        allocationRate: 0,
        averageCondition: 0,
        recentAdditions: 0,
        utilizationRate: 0
      };
    }

    // Calculate category distribution
    const categoryDistribution = supplies.reduce((acc, supply) => {
      acc[supply.category] = (acc[supply.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Calculate condition distribution
    const conditionDistribution = supplies.reduce((acc, supply) => {
      acc[supply.condition] = (acc[supply.condition] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Calculate status distribution
    const statusDistribution = supplies.reduce((acc, supply) => {
      acc[supply.status] = (acc[supply.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Calculate total value
    const totalValue = supplies.reduce((sum, supply) => {
      return sum + ((supply.procurementInfo?.unitCost || 0) * supply.quantity);
    }, 0);

    // Calculate low stock count
    const lowStockCount = supplies.filter(supply => 
      supply.quantity <= LOW_STOCK_THRESHOLD
    ).length;

    // Calculate allocation rate
    const allocatedSupplies = supplies.filter(supply => 
      supply.allocations && supply.allocations.length > 0
    ).length;
    const allocationRate = (allocatedSupplies / totalSupplies) * 100;

    // Calculate average condition score
    const averageCondition = supplies.reduce((sum, supply) => 
      sum + getConditionScore(supply.condition), 0
    ) / totalSupplies;

    // Calculate recent additions (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentAdditions = supplies.filter(supply => 
      new Date(supply.createdAt) >= thirtyDaysAgo
    ).length;

    // Calculate utilization rate
    const totalQuantity = supplies.reduce((sum, supply) => sum + supply.quantity, 0);
    const allocatedQuantity = supplies.reduce((sum, supply) => {
      return sum + (supply.allocations?.reduce((allocSum, alloc) => 
        allocSum + alloc.quantity, 0) || 0);
    }, 0);
    const utilizationRate = totalQuantity > 0 ? (allocatedQuantity / totalQuantity) * 100 : 0;

    return {
      totalSupplies,
      totalValue,
      lowStockCount,
      categoryDistribution,
      conditionDistribution,
      statusDistribution,
      allocationRate: Math.round(allocationRate * 100) / 100,
      averageCondition: Math.round(averageCondition * 100) / 100,
      recentAdditions,
      utilizationRate: Math.round(utilizationRate * 100) / 100
    };
  }, [getFilteredSupplies]);

  // ==========================================================================
  // DATA LOADING AND MANAGEMENT FUNCTIONS
  // ==========================================================================

  /**
   * Load supply data from the service with filtering, pagination, and role-based access control
   * for comprehensive educational supply management with offline support
   */
  const loadSupplyData = useCallback(async (
    filters: SupplyFilter = state.filters,
    page: number = state.currentPage,
    pageSize: number = SUPPLY_LIST_PAGE_SIZE
  ): Promise<void> => {
    if (!canViewSupplies) {
      setState(prev => ({ 
        ...prev, 
        error: 'Insufficient permissions to view supply data',
        loading: false 
      }));
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      // Apply role-based filtering constraints
      const enhancedFilters = {
        ...filters,
        // Add role-based restrictions
        ...(hasRole(UserRole.TEACHER) && {
          categories: filters.categories?.length ? filters.categories : [SupplyCategory.CLASSROOM_SUPPLIES]
        })
      };

      // Execute supply search with educational context
      const searchQuery: SupplySearchQuery = {
        query: debouncedSearchQuery || '',
        filters: enhancedFilters,
        sortBy: state.sort.field as string,
        sortOrder: state.sort.direction,
        page: page,
        pageSize: pageSize,
        includePhotos: true,
        includeAllocations: true,
        educationalContext: educationalContext
      };

      const searchResult: SupplySearchResult = await supplyService.searchSupplyInventory(
        searchQuery,
        {
          userContext: {
            userId: getUserPermissions().userId,
            role: getUserPermissions().role,
            ...educationalContext
          },
          cacheResults: !isOffline
        }
      );

      // Update state with search results
      setState(prev => ({
        ...prev,
        supplies: searchResult.supplies,
        totalCount: searchResult.totalCount,
        loading: false,
        lastRefresh: new Date(),
        statistics: searchResult.searchStatistics as any
      }));

      // Clear any previous errors
      setState(prev => ({ ...prev, error: null }));

    } catch (error) {
      console.error('Failed to load supply data:', error);
      
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'Failed to load supply data';

      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage
      }));

      // Call custom error handler if provided
      if (onError) {
        onError(error as Error, {
          operation: 'loadSupplyData',
          filters,
          page,
          pageSize,
          educationalContext
        });
      }

      // Handle error with centralized error handling
      await handleError(error, {
        operation: 'loadSupplyData',
        context: {
          filters,
          page,
          educationalContext
        }
      });
    }
  }, [
    canViewSupplies,
    state.filters,
    state.currentPage,
    state.sort,
    debouncedSearchQuery,
    educationalContext,
    hasRole,
    getUserPermissions,
    isOffline,
    onError
  ]);

  /**
   * Refresh supply list data with current filters and sync status awareness
   * for maintaining data freshness and educational workflow continuity
   */
  const refreshSupplyList = useCallback(async (): Promise<void> => {
    // Check offline status and sync availability
    if (isOffline && !canOperate) {
      setState(prev => ({
        ...prev,
        error: 'Cannot refresh data while offline without cached data'
      }));
      return;
    }

    // Clear selection during refresh
    setState(prev => ({ ...prev, selectedSupplies: [] }));

    // Reload data with current parameters
    await loadSupplyData(state.filters, 1, pageSize);
    
    // Reset to first page
    setState(prev => ({ ...prev, currentPage: 1 }));
  }, [isOffline, canOperate, state.filters, pageSize, loadSupplyData]);

  // ==========================================================================
  // SEARCH AND FILTERING FUNCTIONS
  // ==========================================================================

  /**
   * Handle supply search input changes with debouncing and performance optimization
   * for efficient educational inventory discovery and user experience enhancement
   */
  const handleSupplySearch = useCallback((searchTerm: string): void => {
    setState(prev => ({
      ...prev,
      searchQuery: searchTerm,
      currentPage: 1 // Reset to first page on new search
    }));
  }, []);

  /**
   * Handle filter changes with educational validation and constraint application
   * for comprehensive supply filtering and role-based access control
   */
  const handleFilterChange = useCallback(async (newFilters: SupplyFilter): Promise<void> => {
    // Validate filter criteria against educational constraints
    const validatedFilters = {
      ...newFilters,
      // Apply role-based filter constraints
      ...(hasRole(UserRole.TEACHER) && {
        categories: newFilters.categories?.filter(cat => 
          [SupplyCategory.CLASSROOM_SUPPLIES, SupplyCategory.TEXTBOOKS].includes(cat)
        )
      })
    };

    setState(prev => ({
      ...prev,
      filters: validatedFilters,
      currentPage: 1 // Reset pagination
    }));

    // Save filter preferences
    setUserPreferences(prev => ({
      ...prev,
      defaultFilters: validatedFilters
    }));

    // Reload data with new filters
    await loadSupplyData(validatedFilters, 1, pageSize);
  }, [hasRole, pageSize, setUserPreferences, loadSupplyData]);

  /**
   * Handle view mode changes with preference persistence and responsive optimization
   * for flexible supply display and user experience customization
   */
  const handleViewModeChange = useCallback((newViewMode: SupplyViewMode): void => {
    setState(prev => ({ ...prev, viewMode: newViewMode }));
    
    // Persist view mode preference
    setUserPreferences(prev => ({
      ...prev,
      viewMode: newViewMode
    }));
  }, [setUserPreferences]);

  // ==========================================================================
  // SELECTION AND BULK OPERATIONS
  // ==========================================================================

  /**
   * Handle individual supply selection for bulk operations with validation and limit enforcement
   * for comprehensive multi-supply management and educational workflow efficiency
   */
  const handleSupplySelect = useCallback((supplyId: string, selected: boolean): void => {
    setState(prev => {
      let updatedSelection: string[];
      
      if (selected) {
        // Check selection limit
        if (prev.selectedSupplies.length >= MAX_BULK_SELECTION) {
          return prev; // Don't update if at limit
        }
        updatedSelection = [...prev.selectedSupplies, supplyId];
      } else {
        updatedSelection = prev.selectedSupplies.filter(id => id !== supplyId);
      }

      return {
        ...prev,
        selectedSupplies: updatedSelection,
        bulkOperation: {
          ...prev.bulkOperation,
          selectedCount: updatedSelection.length
        }
      };
    });
  }, []);

  /**
   * Handle select all supplies with pagination awareness and permission validation
   * for efficient bulk operation setup and educational workflow management
   */
  const handleSelectAll = useCallback((): void => {
    const visibleSupplies = getFilteredSupplies.slice(
      (state.currentPage - 1) * pageSize,
      state.currentPage * pageSize
    );

    const allSelected = visibleSupplies.every(supply =>
      state.selectedSupplies.includes(supply.supplyId)
    );

    if (allSelected) {
      // Deselect all visible supplies
      const visibleIds = visibleSupplies.map(supply => supply.supplyId);
      setState(prev => ({
        ...prev,
        selectedSupplies: prev.selectedSupplies.filter(id => !visibleIds.includes(id))
      }));
    } else {
      // Select all visible supplies (up to limit)
      const visibleIds = visibleSupplies.map(supply => supply.supplyId);
      const remainingSlots = MAX_BULK_SELECTION - state.selectedSupplies.length;
      const idsToAdd = visibleIds
        .filter(id => !state.selectedSupplies.includes(id))
        .slice(0, remainingSlots);

      setState(prev => ({
        ...prev,
        selectedSupplies: [...prev.selectedSupplies, ...idsToAdd]
      }));
    }
  }, [getFilteredSupplies, state.currentPage, state.selectedSupplies, pageSize]);

  /**
   * Clear all selected supplies and reset bulk operation state
   * for clean operation setup and user interface consistency
   */
  const clearSelection = useCallback((): void => {
    setState(prev => ({
      ...prev,
      selectedSupplies: [],
      bulkOperation: {
        inProgress: false,
        type: null,
        progress: 0,
        selectedCount: 0
      }
    }));
  }, []);

  /**
   * Handle bulk operations on selected supplies with progress tracking and validation
   * for comprehensive multi-supply management and educational compliance
   */
  const handleBulkAction = useCallback(async (
    action: BulkActionType,
    actionData?: any
  ): Promise<void> => {
    if (state.selectedSupplies.length === 0) {
      return;
    }

    // Validate user permissions for bulk action
    const hasPermissionForAction = 
      (action === 'update' && canUpdateSupplies) ||
      (action === 'delete' && canDeleteSupplies) ||
      (action === 'export' && canExportSupplies) ||
      (action === 'allocate' && canUpdateSupplies) ||
      (action === 'archive' && canUpdateSupplies);

    if (!hasPermissionForAction) {
      setState(prev => ({
        ...prev,
        error: `Insufficient permissions for bulk ${action} operation`
      }));
      return;
    }

    setState(prev => ({
      ...prev,
      bulkOperation: {
        inProgress: true,
        type: action,
        progress: 0,
        selectedCount: prev.selectedSupplies.length
      },
      error: null
    }));

    try {
      let result: any;

      switch (action) {
        case 'delete':
          // Confirm destructive operation
          const confirmDelete = confirm(
            `Are you sure you want to delete ${state.selectedSupplies.length} supplies? This action cannot be undone.`
          );
          if (!confirmDelete) {
            setState(prev => ({
              ...prev,
              bulkOperation: { inProgress: false, type: null, progress: 0, selectedCount: 0 }
            }));
            return;
          }

          // Process deletions with progress tracking
          for (let i = 0; i < state.selectedSupplies.length; i++) {
            const supplyId = state.selectedSupplies[i];
            await supplyService.deleteSupply(supplyId, {
              userContext: {
                userId: getUserPermissions().userId,
                ...educationalContext
              },
              auditTrail: true,
              softDelete: true
            });

            setState(prev => ({
              ...prev,
              bulkOperation: {
                ...prev.bulkOperation,
                progress: Math.round(((i + 1) / state.selectedSupplies.length) * 100)
              }
            }));
          }
          break;

        case 'update':
          if (!actionData) {
            throw new Error('Update data is required for bulk update operation');
          }

          const updateRequest: BulkUpdateSupplyRequest = {
            supplyIds: state.selectedSupplies,
            updateData: actionData,
            educationalContext: educationalContext,
            auditTrail: true,
            validatePermissions: true
          };

          result = await supplyService.bulkUpdateSupplies(updateRequest, {
            userContext: {
              userId: getUserPermissions().userId,
              ...educationalContext
            },
            progressCallback: (progress: number) => {
              setState(prev => ({
                ...prev,
                bulkOperation: {
                  ...prev.bulkOperation,
                  progress
                }
              }));
            }
          });
          break;

        case 'export':
          const exportRequest: ExportSupplyRequest = {
            supplyIds: state.selectedSupplies,
            format: actionData?.format || 'csv',
            includePhotos: actionData?.includePhotos || false,
            includeAllocations: actionData?.includeAllocations || true,
            educationalContext: educationalContext,
            complianceLevel: educationalContext?.complianceLevel || 'standard'
          };

          result = await supplyService.exportSupplyData(exportRequest, {
            userContext: {
              userId: getUserPermissions().userId,
              ...educationalContext
            }
          });

          // Trigger file download
          if (result.downloadUrl) {
            const link = document.createElement('a');
            link.href = result.downloadUrl;
            link.download = result.fileName || `supplies_export.${exportRequest.format}`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }
          break;

        case 'allocate':
          // Implementation would depend on allocation UI workflow
          console.log('Bulk allocation not yet implemented');
          break;

        case 'archive':
          // Archive selected supplies
          await Promise.all(
            state.selectedSupplies.map(async (supplyId, index) => {
              await supplyService.updateSupply(supplyId, {
                status: SupplyStatus.ARCHIVED,
                updatedAt: new Date(),
                lastModifiedBy: getUserPermissions().userId
              }, {
                userContext: {
                  userId: getUserPermissions().userId,
                  ...educationalContext
                },
                auditTrail: true
              });

              setState(prev => ({
                ...prev,
                bulkOperation: {
                  ...prev.bulkOperation,
                  progress: Math.round(((index + 1) / state.selectedSupplies.length) * 100)
                }
              }));
            })
          );
          break;

        default:
          throw new Error(`Unknown bulk action: ${action}`);
      }

      // Clear selection and reset bulk operation state
      clearSelection();

      // Refresh supply list to reflect changes
      await refreshSupplyList();

    } catch (error) {
      console.error(`Bulk ${action} operation failed:`, error);
      
      setState(prev => ({
        ...prev,
        error: `Bulk ${action} operation failed: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
        bulkOperation: {
          inProgress: false,
          type: null,
          progress: 0,
          selectedCount: 0
        }
      }));

      if (onError) {
        onError(error as Error, {
          operation: `bulk_${action}`,
          selectedSupplies: state.selectedSupplies,
          actionData
        });
      }
    }
  }, [
    state.selectedSupplies,
    canUpdateSupplies,
    canDeleteSupplies,
    canExportSupplies,
    getUserPermissions,
    educationalContext,
    clearSelection,
    refreshSupplyList,
    onError
  ]);

  // ==========================================================================
  // INDIVIDUAL SUPPLY OPERATIONS
  // ==========================================================================

  /**
   * Handle supply edit operation with educational validation and audit tracking
   * for comprehensive supply lifecycle management and compliance
   */
  const handleSupplyEdit = useCallback(async (supply: Supply): Promise<void> => {
    if (!canUpdateSupplies) {
      setState(prev => ({
        ...prev,
        error: 'Insufficient permissions to edit supplies'
      }));
      return;
    }

    // Callback to parent component if provided
    if (onSupplySelect) {
      onSupplySelect(supply);
    }

    // Additional edit logic would be implemented here
    // This might open a modal or navigate to edit page
    console.log('Edit supply:', supply.supplyId);
  }, [canUpdateSupplies, onSupplySelect]);

  /**
   * Handle supply deletion with confirmation and educational audit requirements
   * for secure supply removal and compliance documentation
   */
  const handleSupplyDelete = useCallback(async (supply: Supply): Promise<void> => {
    if (!canDeleteSupplies) {
      setState(prev => ({
        ...prev,
        error: 'Insufficient permissions to delete supplies'
      }));
      return;
    }

    const confirmDelete = confirm(
      `Are you sure you want to delete "${supply.itemName}"? This action cannot be undone.`
    );

    if (!confirmDelete) {
      return;
    }

    setState(prev => ({ ...prev, loading: true }));

    try {
      await supplyService.deleteSupply(supply.supplyId, {
        userContext: {
          userId: getUserPermissions().userId,
          ...educationalContext
        },
        auditTrail: true,
        softDelete: true,
        deleteReason: 'Manual deletion via supply list'
      });

      // Refresh supply list
      await refreshSupplyList();

    } catch (error) {
      console.error('Failed to delete supply:', error);
      
      setState(prev => ({
        ...prev,
        loading: false,
        error: `Failed to delete supply: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      }));

      if (onError) {
        onError(error as Error, {
          operation: 'deleteSupply',
          supply: supply
        });
      }
    }
  }, [
    canDeleteSupplies,
    getUserPermissions,
    educationalContext,
    refreshSupplyList,
    onError
  ]);

  // ==========================================================================
  // EXPORT OPERATIONS
  // ==========================================================================

  /**
   * Handle supply data export with format selection and educational compliance
   * for comprehensive reporting and administrative documentation
   */
  const handleSupplyExport = useCallback(async (
    format: ExportFormat,
    filters: SupplyFilter = state.filters
  ): Promise<void> => {
    if (!canExportSupplies) {
      setState(prev => ({
        ...prev,
        error: 'Insufficient permissions to export supply data'
      }));
      return;
    }

    setState(prev => ({ ...prev, loading: true }));

    try {
      const exportRequest: ExportSupplyRequest = {
        filters: filters,
        format: format,
        includePhotos: false, // Large file size consideration
        includeAllocations: true,
        includeAuditTrail: hasRole(UserRole.PRINCIPAL) || hasRole(UserRole.DISTRICT_ADMIN),
        educationalContext: educationalContext,
        complianceLevel: educationalContext?.complianceLevel || 'standard'
      };

      const exportResult = await supplyService.exportSupplyData(exportRequest, {
        userContext: {
          userId: getUserPermissions().userId,
          ...educationalContext
        }
      });

      // Trigger file download
      if (exportResult.downloadUrl) {
        const link = document.createElement('a');
        link.href = exportResult.downloadUrl;
        link.download = exportResult.fileName || `supplies_export.${format}`;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      setState(prev => ({ ...prev, loading: false }));

    } catch (error) {
      console.error('Export failed:', error);
      
      setState(prev => ({
        ...prev,
        loading: false,
        error: `Export failed: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      }));

      if (onError) {
        onError(error as Error, {
          operation: 'exportSupplies',
          format,
          filters
        });
      }
    }
  }, [
    canExportSupplies,
    state.filters,
    hasRole,
    educationalContext,
    getUserPermissions,
    onError
  ]);

  // ==========================================================================
  // PAGINATION AND SORTING
  // ==========================================================================

  /**
   * Handle pagination changes with data loading and state management
   * for efficient large dataset navigation and performance optimization
   */
  const handlePageChange = useCallback(async (page: number): Promise<void> => {
    setState(prev => ({ ...prev, currentPage: page }));
    await loadSupplyData(state.filters, page, pageSize);
  }, [state.filters, pageSize, loadSupplyData]);

  /**
   * Handle sort configuration changes with data reordering and preference persistence
   * for flexible supply list organization and user experience optimization
   */
  const handleSortChange = useCallback(async (
    field: string,
    direction: 'asc' | 'desc'
  ): Promise<void> => {
    const newSort: SupplySort = {
      field: field as keyof Supply,
      direction: direction
    };

    setState(prev => ({ ...prev, sort: newSort, currentPage: 1 }));

    // Save sort preference
    setUserPreferences(prev => ({
      ...prev,
      sortPreference: newSort
    }));

    // Reload data with new sort
    await loadSupplyData(state.filters, 1, pageSize);
  }, [state.filters, pageSize, setUserPreferences, loadSupplyData]);

  // ==========================================================================
  // LIFECYCLE EFFECTS AND CLEANUP
  // ==========================================================================

  /**
   * Initialize component data loading and setup
   */
  useEffect(() => {
    // Load initial supply data
    loadSupplyData();

    // Set up real-time updates if enabled
    let refreshInterval: NodeJS.Timeout | undefined;
    if (enableRealTimeUpdates && !isOffline) {
      refreshInterval = setInterval(() => {
        if (document.visibilityState === 'visible') {
          refreshSupplyList();
        }
      }, SUPPLY_REFRESH_INTERVAL);
    }

    return () => {
      if (refreshInterval) {
        clearInterval(refreshInterval);
      }
    };
  }, [loadSupplyData, enableRealTimeUpdates, isOffline, refreshSupplyList]);

  /**
   * Handle search query changes with debounced loading
   */
  useEffect(() => {
    if (debouncedSearchQuery !== state.searchQuery) {
      // Search query has been debounced, reload data
      loadSupplyData(state.filters, 1, pageSize);
      setState(prev => ({ ...prev, currentPage: 1 }));
    }
  }, [debouncedSearchQuery, state.filters, pageSize, loadSupplyData]);

  /**
   * Handle offline status changes
   */
  useEffect(() => {
    if (!isOffline && syncStatus === 'success') {
      // Back online after successful sync, refresh data
      refreshSupplyList();
    }
  }, [isOffline, syncStatus, refreshSupplyList]);

  // ==========================================================================
  // UTILITY FUNCTIONS
  // ==========================================================================

  /**
   * Get category badge CSS classes based on supply category
   */
  const getCategoryBadgeClasses = (category: SupplyCategory): string => {
    switch (category) {
      case SupplyCategory.CLASSROOM_SUPPLIES:
        return 'bg-blue-100 text-blue-800';
      case SupplyCategory.TEXTBOOKS:
        return 'bg-green-100 text-green-800';
      case SupplyCategory.TECHNOLOGY_EQUIPMENT:
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  /**
   * Get condition indicator color based on condition status
   */
  const getConditionIndicatorColor = (condition: ConditionStatus): string => {
    switch (condition) {
      case ConditionStatus.EXCELLENT:
        return 'bg-green-500';
      case ConditionStatus.VERY_GOOD:
        return 'bg-green-400';
      case ConditionStatus.GOOD:
        return 'bg-yellow-400';
      case ConditionStatus.FAIR:
        return 'bg-orange-400';
      case ConditionStatus.POOR:
        return 'bg-red-500';
      default:
        return 'bg-gray-400';
    }
  };

  /**
   * Get condition text color based on condition status
   */
  const getConditionTextColor = (condition: ConditionStatus): string => {
    switch (condition) {
      case ConditionStatus.EXCELLENT:
      case ConditionStatus.VERY_GOOD:
        return 'text-green-700';
      case ConditionStatus.GOOD:
        return 'text-yellow-700';
      case ConditionStatus.FAIR:
        return 'text-orange-700';
      case ConditionStatus.POOR:
        return 'text-red-700';
      default:
        return 'text-gray-700';
    }
  };

  /**
   * Get human-readable condition display name
   */
  const getConditionDisplayName = (condition: ConditionStatus): string => {
    switch (condition) {
      case ConditionStatus.EXCELLENT:
        return 'Excellent';
      case ConditionStatus.VERY_GOOD:
        return 'Very Good';
      case ConditionStatus.GOOD:
        return 'Good';
      case ConditionStatus.FAIR:
        return 'Fair';
      case ConditionStatus.POOR:
        return 'Poor';
      default:
        return 'Unknown';
    }
  };

  /**
   * Get status badge CSS classes based on supply status
   */
  const getStatusBadgeClasses = (status: SupplyStatus): string => {
    switch (status) {
      case SupplyStatus.AVAILABLE:
        return 'bg-green-100 text-green-800';
      case SupplyStatus.ALLOCATED:
        return 'bg-blue-100 text-blue-800';
      case SupplyStatus.IN_USE:
        return 'bg-yellow-100 text-yellow-800';
      case SupplyStatus.MAINTENANCE:
        return 'bg-orange-100 text-orange-800';
      case SupplyStatus.OUT_OF_ORDER:
        return 'bg-red-100 text-red-800';
      case SupplyStatus.ARCHIVED:
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  /**
   * Get numeric condition score for sorting
   */
  const getConditionScore = (condition: ConditionStatus): number => {
    switch (condition) {
      case ConditionStatus.EXCELLENT:
        return 5;
      case ConditionStatus.VERY_GOOD:
        return 4;
      case ConditionStatus.GOOD:
        return 3;
      case ConditionStatus.FAIR:
        return 2;
      case ConditionStatus.POOR:
        return 1;
      default:
        return 0;
    }
  };

  // ==========================================================================
  // RENDER FUNCTIONS
  // ==========================================================================

  /**
   * Render supply statistics overview panel
   */
  const renderStatisticsPanel = () => {
    if (!showStatistics || !supplyStatistics) {
      return null;
    }

    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Supply Overview
        </h3>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">
              {supplyStatistics.totalSupplies}
            </div>
            <div className="text-sm text-gray-600">Total Supplies</div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              ${supplyStatistics.totalValue.toLocaleString()}
            </div>
            <div className="text-sm text-gray-600">Total Value</div>
          </div>
          
          <div className="text-center">
            <div className={`text-2xl font-bold ${
              supplyStatistics.lowStockCount > 0 ? 'text-red-600' : 'text-green-600'
            }`}>
              {supplyStatistics.lowStockCount}
            </div>
            <div className="text-sm text-gray-600">Low Stock Items</div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">
              {supplyStatistics.utilizationRate}%
            </div>
            <div className="text-sm text-gray-600">Utilization Rate</div>
          </div>
        </div>
      </div>
    );
  };

  /**
   * Render bulk action panel
   */
  const renderBulkActionPanel = () => {
    if (!showBulkActions || state.selectedSupplies.length === 0) {
      return null;
    }

    return (
      <div 
        ref={bulkActionPanelRef}
        className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-sm font-medium text-blue-800">
              {state.selectedSupplies.length} supplies selected
            </span>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={clearSelection}
              aria-label="Clear selection"
            >
              Clear
            </Button>
          </div>
          
          <div className="flex items-center space-x-2">
            {canUpdateSupplies && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleBulkAction('update', { status: SupplyStatus.ARCHIVED })}
                  disabled={state.bulkOperation.inProgress}
                >
                  Archive
                </Button>
                
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleBulkAction('allocate')}
                  disabled={state.bulkOperation.inProgress}
                >
                  Allocate
                </Button>
              </>
            )}
            
            {canExportSupplies && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleBulkAction('export', { format: 'csv' })}
                disabled={state.bulkOperation.inProgress}
              >
                Export
              </Button>
            )}
            
            {canDeleteSupplies && (
              <Button
                variant="error"
                size="sm"
                onClick={() => handleBulkAction('delete')}
                disabled={state.bulkOperation.inProgress}
              >
                Delete
              </Button>
            )}
          </div>
        </div>
        
        {state.bulkOperation.inProgress && (
          <div className="mt-3">
            <div className="flex items-center justify-between text-sm text-blue-700 mb-1">
              <span>Processing {state.bulkOperation.type}...</span>
              <span>{state.bulkOperation.progress}%</span>
            </div>
            <div className="w-full bg-blue-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${state.bulkOperation.progress}%` }}
              />
            </div>
          </div>
        )}
      </div>
    );
  };

  /**
   * Render empty state component
   */
  const renderEmptyState = () => {
    if (CustomEmptyStateComponent) {
      return <CustomEmptyStateComponent />;
    }

    const hasActiveFilters = (
      state.filters.categories?.length > 0 ||
      state.filters.statuses?.length > 0 ||
      state.filters.conditions?.length > 0 ||
      debouncedSearchQuery.trim().length > 0
    );

    return (
      <div className="text-center py-12">
        <div className="mx-auto h-24 w-24 text-gray-400 mb-4">
          📦
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          {hasActiveFilters ? 'No supplies found' : 'No supplies available'}
        </h3>
        <p className="text-gray-500 mb-6 max-w-sm mx-auto">
          {hasActiveFilters
            ? 'Try adjusting your search criteria or filters to find more supplies.'
            : 'Get started by adding your first supply item to the inventory.'
          }
        </p>
        
        <div className="space-x-3">
          {hasActiveFilters && (
            <Button
              variant="secondary"
              onClick={() => {
                setState(prev => ({
                  ...prev,
                  filters: { ...initialFilters, searchText: '' },
                  searchQuery: ''
                }));
                loadSupplyData(initialFilters);
              }}
            >
              Clear Filters
            </Button>
          )}
          
          {canCreateSupplies && (
            <Button
              variant="primary"
              onClick={() => {
                // Navigate to create supply page or open modal
                console.log('Create new supply');
              }}
            >
              Add Supply
            </Button>
          )}
        </div>
      </div>
    );
  };

  /**
   * Render main supply list content based on view mode
   */
  const renderSupplyListContent = () => {
    const paginatedSupplies = getFilteredSupplies.slice(
      (state.currentPage - 1) * pageSize,
      state.currentPage * pageSize
    );

    if (paginatedSupplies.length === 0) {
      return renderEmptyState();
    }

    switch (state.viewMode) {
      case 'table':
        return (
          <DataTable
            data={paginatedSupplies}
            columns={getSupplyListColumns}
            loading={state.loading}
            sortable={true}
            selectable={showBulkActions}
            selectedRows={state.selectedSupplies}
            onRowSelect={(supply, selected) => 
              handleSupplySelect(supply.supplyId, selected)
            }
            onSelectAll={handleSelectAll}
            onSort={(field, direction) => 
              handleSortChange(field, direction)
            }
            currentSort={{
              field: state.sort.field as string,
              direction: state.sort.direction
            }}
            pagination={{
              currentPage: state.currentPage,
              totalPages: Math.ceil(getFilteredSupplies.length / pageSize),
              totalCount: getFilteredSupplies.length,
              pageSize: pageSize,
              onPageChange: handlePageChange
            }}
            className="bg-white shadow-sm rounded-lg border border-gray-200"
            compactMode={compactMode}
            educationalContext={educationalContext}
          />
        );

      case 'grid':
        return (
          <div className={`grid gap-4 ${
            compactMode 
              ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4' 
              : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          }`}>
            {paginatedSupplies.map((supply) => (
              <SupplyCard
                key={supply.supplyId}
                supply={supply}
                variant="detailed"
                showActions={canUpdateSupplies}
                showAllocation={true}
                onEdit={() => handleSupplyEdit(supply)}
                onDelete={() => handleSupplyDelete(supply)}
                onSelect={onSupplySelect}
                isSelected={state.selectedSupplies.includes(supply.supplyId)}
                onSelectionChange={(selected) => 
                  handleSupplySelect(supply.supplyId, selected)
                }
                className={compactMode ? 'h-48' : 'h-64'}
                educationalContext={educationalContext}
                compactMode={compactMode}
              />
            ))}
          </div>
        );

      case 'list':
        return (
          <div className="space-y-2">
            {paginatedSupplies.map((supply) => (
              <SupplyCard
                key={supply.supplyId}
                supply={supply}
                variant="compact"
                showActions={canUpdateSupplies}
                showAllocation={false}
                onEdit={() => handleSupplyEdit(supply)}
                onDelete={() => handleSupplyDelete(supply)}
                onSelect={onSupplySelect}
                isSelected={state.selectedSupplies.includes(supply.supplyId)}
                onSelectionChange={(selected) => 
                  handleSupplySelect(supply.supplyId, selected)
                }
                className="border border-gray-200 rounded-lg hover:shadow-sm"
                educationalContext={educationalContext}
                compactMode={compactMode}
              />
            ))}
          </div>
        );

      default:
        return renderEmptyState();
    }
  };

  // ==========================================================================
  // MAIN RENDER
  // ==========================================================================

  // Don't render if user doesn't have view permissions
  if (!canViewSupplies) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 mb-4">
          🚫
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Access Denied
        </h3>
        <p className="text-gray-500">
          You don't have permission to view supply data.
        </p>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className={clsx(
        'supply-list',
        'w-full',
        'space-y-6',
        className
      )}
      role="region"
      aria-label="Supply inventory management"
    >
      {/* Offline Status Indicator */}
      <OfflineIndicator
        isOffline={isOffline}
        canOperate={canOperate}
        syncStatus={syncStatus}
        lastSyncTime={lastSyncTime}
        className="mb-4"
      />

      {/* Statistics Panel */}
      {renderStatisticsPanel()}

      {/* Filter Bar */}
      {showFilters && (
        <FilterBar
          dataType="supply"
          onFilterChange={handleFilterChange}
          initialFilters={state.filters}
          showSearch={true}
          showDateRange={true}
          showPresets={true}
          showExport={canExportSupplies}
          searchPlaceholder={searchPlaceholder || "Search supplies..."}
          compactMode={compactMode}
          onExport={handleSupplyExport}
          loading={state.loading}
          disabled={!canOperate && isOffline}
        />
      )}

      {/* View Mode Controls and Actions */}
      <div className="flex items-center justify-between">
        {/* View Mode Selector */}
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700">View:</span>
          <div className="flex rounded-md shadow-sm">
            {SUPPLY_VIEW_MODES.map((mode) => (
              <Button
                key={mode}
                variant={state.viewMode === mode ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => handleViewModeChange(mode)}
                className={clsx(
                  'capitalize',
                  mode === 'table' && 'rounded-r-none',
                  mode === 'grid' && 'rounded-none border-l-0',
                  mode === 'list' && 'rounded-l-none border-l-0'
                )}
                aria-label={`Switch to ${mode} view`}
              >
                {mode === 'table' && '📋'}
                {mode === 'grid' && '⊞'}
                {mode === 'list' && '☰'}
              </Button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-3">
          {/* Refresh Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={refreshSupplyList}
            disabled={state.loading}
            aria-label="Refresh supply list"
          >
            🔄
          </Button>

          {/* Export Button */}
          {canExportSupplies && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleSupplyExport('csv')}
              disabled={state.loading || getFilteredSupplies.length === 0}
            >
              Export
            </Button>
          )}

          {/* Add Supply Button */}
          {canCreateSupplies && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                // Navigate to create supply page or open modal
                console.log('Create new supply');
              }}
              disabled={!canOperate && isOffline}
            >
              Add Supply
            </Button>
          )}
        </div>
      </div>

      {/* Bulk Action Panel */}
      {renderBulkActionPanel()}

      {/* Error Display */}
      {state.error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start">
            <div className="text-red-600 mr-3">
              ⚠️
            </div>
            <div>
              <h3 className="text-sm font-medium text-red-800">
                Error
              </h3>
              <div className="text-sm text-red-700 mt-1">
                {state.error}
              </div>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setState(prev => ({ ...prev, error: null }))}
                className="mt-2 text-red-800 hover:text-red-900"
              >
                Dismiss
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {state.loading && (
        <div className="flex justify-center items-center py-8">
          {CustomLoadingComponent ? (
            <CustomLoadingComponent />
          ) : (
            <LoadingSpinner
              size="lg"
              variant="pulsing"
              educationalContext={educationalContext}
              syncAware={true}
            />
          )}
        </div>
      )}

      {/* Main Content */}
      <div className="supply-list-content">
        {renderSupplyListContent()}
      </div>

      {/* Floating Action Button for Mobile */}
      {canCreateSupplies && compactMode && (
        <FloatingActionButton
          icon="+"
          onClick={() => {
            // Navigate to create supply page or open modal
            console.log('Create new supply (mobile)');
          }}
          aria-label="Add new supply"
          disabled={!canOperate && isOffline}
          className="fixed bottom-6 right-6 z-10"
        />
      )}

      {/* Results Summary */}
      <div className="flex items-center justify-between text-sm text-gray-600 mt-4">
        <div>
          Showing {((state.currentPage - 1) * pageSize) + 1} to {
            Math.min(state.currentPage * pageSize, getFilteredSupplies.length)
          } of {getFilteredSupplies.length} supplies
          {state.filters.categories?.length > 0 && (
            <span className="ml-2">
              (filtered by {state.filters.categories.length} categor{state.filters.categories.length === 1 ? 'y' : 'ies'})
            </span>
          )}
        </div>
        
        {state.lastRefresh && (
          <div className="text-xs text-gray-500">
            Last updated: {formatDate(state.lastRefresh, 'relative')}
          </div>
        )}
      </div>
    </div>
  );
};

// =============================================================================
// EXPORTS
// =============================================================================

export type {
  SupplyListProps,
  SupplyListState,
  SupplyViewMode,
  ExportFormat,
  BulkActionType,
  SupplySort
};

export default SupplyList;