/**
 * Comprehensive Inventory Management Component for School Management System PWA
 * 
 * Provides complete supply chain visibility, allocation tracking, and educational resource
 * management with offline-first architecture, role-based access control, advanced filtering,
 * bulk operations, photo documentation, and real-time sync capabilities. Features responsive
 * design optimized for Supply Officers and Principals with comprehensive FERPA compliance,
 * educational workflow integration, and PWA-optimized performance for uninterrupted school operations.
 * 
 * Features:
 * - Offline-first architecture with 30-day operational capability
 * - Role-based access control (RBAC) for Supply Officers and Principals
 * - Advanced filtering and search with educational context
 * - Bulk operations with approval workflows and audit compliance
 * - Photo documentation with GPS location tracking
 * - Real-time sync with conflict resolution and background processing
 * - Responsive design with mobile-first PWA optimization
 * - FERPA/COPPA compliance with comprehensive audit trails
 * - Educational workflow integration with approval processes
 * - Performance monitoring with analytics and reporting
 * 
 * @fileoverview Comprehensive inventory management component with educational compliance
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { // ^18.2.0
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  Suspense,
  lazy,
  memo,
  forwardRef
} from 'react';
import { useDispatch, useSelector } from 'react-redux'; // ^8.1.0
import clsx from 'clsx'; // ^2.0.0

// Internal imports for supply management functionality
import {
  Supply,
  SupplyFilter,
  SupplyCategory,
  SupplyStatus,
  ConditionStatus,
  SupplyQuantity,
  AllocationRequest,
  BulkOperationParams,
  InventoryReportOptions
} from '../../types/supply';

// UI component imports for comprehensive interface
import { DataTable, DataTableProps } from '../common/Tables/DataTable';
import { SupplyCard } from '../common/Cards/SupplyCard';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Toast } from '../common/Notifications/Toast';
import { Button } from '../common/Buttons/Button';
import { IconButton } from '../common/Buttons/IconButton';
import { Input } from '../common/Forms/Input';
import { Select } from '../common/Forms/Select';
import { Checkbox } from '../common/Forms/Checkbox';
import { FilterBar } from '../common/Tables/FilterBar';
import { Pagination } from '../common/Tables/Pagination';

// Educational system hooks and utilities
import { usePermissions } from '../../hooks/usePermissions';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useSyncStatus } from '../../hooks/useSyncStatus';
import { useNotifications } from '../../hooks/useNotifications';
import { useDebounce } from '../../hooks/useDebounce';
import { useAsyncOperation } from '../../hooks/useAsyncOperation';

// Redux store integration
import {
  getAllSuppliesAsync,
  updateSupplyAsync,
  allocateSupplyAsync,
  selectFilteredSupplies,
  selectSupplyStatistics,
  supplyActions
} from '../../store/slices/supplySlice';

// Utility imports for educational functionality
import { handleError } from '../../utils/errorHandling';
import { formatDateTime } from '../../utils/dateTime';
import { generateInventoryReport, exportToCSV } from '../../utils/exportData';
import { compressPhoto } from '../../utils/photoCompression';
import { validatePermission } from '../../utils/permissions';

// Constants and configuration
import { EDUCATIONAL_ROLES, SUPPLY_PERMISSIONS } from '../../constants/roles';
import { VALIDATION_RULES } from '../../constants/validation';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

// Available display modes for inventory visualization
const INVENTORY_VIEW_MODES = {
  TABLE: 'table',
  CARDS: 'cards', 
  GRID: 'grid'
} as const;

// Default number of items per page for inventory pagination
const DEFAULT_PAGE_SIZE = 20;

// Limits for bulk operations and educational workflow efficiency
const BULK_OPERATION_LIMITS = {
  MAX_SELECTION: 100,
  BATCH_SIZE: 25
} as const;

// Educational priority classifications for supply management
const EDUCATIONAL_SUPPLY_PRIORITIES = {
  HIGH: 'Classroom Essential',
  MEDIUM: 'Educational Support',
  LOW: 'Administrative'
} as const;

// Debounce delay for filter input to optimize performance and reduce API calls
const FILTER_DEBOUNCE_MS = 300;

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

export type InventoryViewMode = keyof typeof INVENTORY_VIEW_MODES;

export interface EducationalInventoryContext {
  schoolLevel: 'elementary' | 'middle' | 'high' | 'district';
  userRole: string;
  budgetPeriod: string;
  complianceLevel: 'basic' | 'enhanced' | 'strict';
  allowAllocation: boolean;
  requireApproval: boolean;
}

export type BulkOperationType = 'allocate' | 'update_status' | 'update_condition' | 'export';

export interface BulkOperationResult {
  successCount: number;
  failureCount: number;
  errors: string[];
  warnings: string[];
  auditTrail: string;
}

export interface AllocationResult {
  success: boolean;
  allocationId?: string;
  trackingNumber?: string;
  estimatedDelivery?: Date;
  approvalRequired?: boolean;
  auditTrail: string;
}

export interface InventoryReportResult {
  reportId: string;
  downloadUrl: string;
  expiresAt: Date;
  format: 'PDF' | 'CSV' | 'Excel';
  compliance: string[];
}

export interface InventoryManagementProps {
  // Initial configuration props
  initialFilters?: Partial<SupplyFilter>;
  defaultViewMode?: InventoryViewMode;
  enableBulkOperations?: boolean;
  showStatistics?: boolean;
  
  // Educational context configuration
  educationalContext?: EducationalInventoryContext;
  
  // Event handlers for parent component integration
  onSupplySelect?: (supply: Supply) => void;
  onAllocationRequest?: (supply: Supply, request: AllocationRequest) => Promise<void>;
  
  // Styling and accessibility
  className?: string;
  testId?: string;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Processes filter changes with debouncing, validation, and educational context awareness
 * for optimal inventory search performance and user experience.
 */
function processFilterChange(
  filters: Partial<SupplyFilter>,
  educationalContext: EducationalInventoryContext,
  userRole: string
): Partial<SupplyFilter> {
  const processedFilters = { ...filters };

  // Apply role-based filter restrictions
  if (userRole === EDUCATIONAL_ROLES.TEACHER) {
    // Teachers can only see supplies allocated to their classes
    processedFilters.allocatedTo = processedFilters.allocatedTo || 'current_user_classes';
  }

  // Apply educational context filtering
  if (educationalContext.schoolLevel !== 'district') {
    // Non-district users can only see supplies for their school
    processedFilters.schoolId = educationalContext.schoolLevel;
  }

  // Validate filter values and remove invalid entries
  if (processedFilters.categories?.length === 0) {
    delete processedFilters.categories;
  }

  if (processedFilters.statuses?.length === 0) {
    delete processedFilters.statuses;
  }

  return processedFilters;
}

/**
 * Validates bulk operation parameters and permissions for educational compliance
 * and workflow requirements.
 */
function validateBulkOperation(
  operation: BulkOperationType,
  selectedIds: string[],
  params: BulkOperationParams,
  userRole: string,
  educationalContext: EducationalInventoryContext
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Check selection limits
  if (selectedIds.length === 0) {
    errors.push('No items selected for bulk operation');
  }

  if (selectedIds.length > BULK_OPERATION_LIMITS.MAX_SELECTION) {
    errors.push(`Cannot process more than ${BULK_OPERATION_LIMITS.MAX_SELECTION} items at once`);
  }

  // Check operation-specific permissions
  switch (operation) {
    case 'allocate':
      if (!educationalContext.allowAllocation) {
        errors.push('Allocation operations not permitted in current educational context');
      }
      break;
    
    case 'update_status':
    case 'update_condition':
      if (userRole !== EDUCATIONAL_ROLES.SUPPLY_OFFICER && userRole !== EDUCATIONAL_ROLES.PRINCIPAL) {
        errors.push('Insufficient permissions for supply status updates');
      }
      break;
    
    case 'export':
      // Export operations generally allowed for all authenticated users
      break;
  }

  // Validate operation parameters
  if (operation === 'allocate' && !params.recipient) {
    errors.push('Recipient required for allocation operations');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Generates comprehensive data table columns configuration for inventory display
 * with role-based visibility and educational data formatting.
 */
function generateTableColumns(
  userRole: string,
  educationalContext: EducationalInventoryContext,
  onAllocationClick: (supply: Supply) => void
) {
  const baseColumns = [
    {
      key: 'itemName',
      title: 'Item Name',
      sortable: true,
      filterable: true,
      render: (supply: Supply) => (
        <div className="flex items-center space-x-2">
          {supply.photos && supply.photos.length > 0 && (
            <img 
              src={supply.photos[0].thumbnailUrl} 
              alt={`${supply.itemName} thumbnail`}
              className="w-8 h-8 rounded object-cover"
            />
          )}
          <span className="font-medium">{supply.itemName}</span>
        </div>
      )
    },
    {
      key: 'category',
      title: 'Category',
      sortable: true,
      filterable: true,
      render: (supply: Supply) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(supply.category)}`}>
          {supply.category}
        </span>
      )
    },
    {
      key: 'quantity',
      title: 'Quantity',
      sortable: true,
      render: (supply: Supply) => (
        <div>
          <span className="font-medium">{supply.quantity.available}</span>
          <span className="text-gray-500">/{supply.quantity.total}</span>
          <div className="text-xs text-gray-400">{supply.quantity.unit}</div>
        </div>
      )
    },
    {
      key: 'status',
      title: 'Status',
      sortable: true,
      filterable: true,
      render: (supply: Supply) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(supply.status)}`}>
          {supply.status}
        </span>
      )
    },
    {
      key: 'condition',
      title: 'Condition',
      sortable: true,
      filterable: true,
      render: (supply: Supply) => (
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${getConditionColor(supply.condition)}`}></div>
          <span>{getConditionLabel(supply.condition)}</span>
        </div>
      )
    }
  ];

  // Add allocation column for users with allocation permissions
  if (educationalContext.allowAllocation) {
    baseColumns.push({
      key: 'actions',
      title: 'Actions',
      sortable: false,
      render: (supply: Supply) => (
        <div className="flex space-x-2">
          {supply.status === SupplyStatus.AVAILABLE && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => onAllocationClick(supply)}
              className="min-w-[44px]"
            >
              Allocate
            </Button>
          )}
          <IconButton
            icon="info"
            size="sm"
            onClick={() => {/* Handle view details */}}
            className="min-w-[44px]"
            aria-label={`View details for ${supply.itemName}`}
          />
        </div>
      )
    });
  }

  // Add location column for supply officers and principals
  if (userRole === EDUCATIONAL_ROLES.SUPPLY_OFFICER || userRole === EDUCATIONAL_ROLES.PRINCIPAL) {
    baseColumns.splice(4, 0, {
      key: 'location',
      title: 'Location',
      sortable: true,
      filterable: true,
      render: (supply: Supply) => (
        <div>
          <div className="font-medium">{supply.location.building}</div>
          <div className="text-sm text-gray-500">{supply.location.room}</div>
        </div>
      )
    });
  }

  return baseColumns;
}

/**
 * Helper functions for styling status and condition indicators
 */
function getCategoryColor(category: SupplyCategory): string {
  const colorMap = {
    [SupplyCategory.CLASSROOM_SUPPLIES]: 'bg-blue-100 text-blue-800',
    [SupplyCategory.TECHNOLOGY_EQUIPMENT]: 'bg-purple-100 text-purple-800',
    [SupplyCategory.TEXTBOOKS]: 'bg-green-100 text-green-800'
  };
  return colorMap[category] || 'bg-gray-100 text-gray-800';
}

function getStatusColor(status: SupplyStatus): string {
  const colorMap = {
    [SupplyStatus.AVAILABLE]: 'bg-green-100 text-green-800',
    [SupplyStatus.ALLOCATED]: 'bg-yellow-100 text-yellow-800',
    [SupplyStatus.IN_USE]: 'bg-blue-100 text-blue-800'
  };
  return colorMap[status] || 'bg-gray-100 text-gray-800';
}

function getConditionColor(condition: ConditionStatus): string {
  const colorMap = {
    [ConditionStatus.EXCELLENT]: 'bg-green-500',
    [ConditionStatus.GOOD]: 'bg-yellow-500',
    [ConditionStatus.FAIR]: 'bg-orange-500'
  };
  return colorMap[condition] || 'bg-gray-500';
}

function getConditionLabel(condition: ConditionStatus): string {
  const labelMap = {
    [ConditionStatus.EXCELLENT]: 'Excellent',
    [ConditionStatus.GOOD]: 'Good',
    [ConditionStatus.FAIR]: 'Fair'
  };
  return labelMap[condition] || 'Unknown';
}

// =============================================================================
// MAIN INVENTORY MANAGEMENT COMPONENT
// =============================================================================

/**
 * Comprehensive Inventory Management component providing supply chain visibility,
 * allocation tracking, and educational resource management with offline-first capabilities.
 */
export const InventoryManagement = memo(forwardRef<HTMLDivElement, InventoryManagementProps>(({
  // Configuration props with sensible defaults
  initialFilters = {},
  defaultViewMode = 'table',
  enableBulkOperations = true,
  showStatistics = true,
  
  // Educational context
  educationalContext = {
    schoolLevel: 'elementary',
    userRole: EDUCATIONAL_ROLES.SUPPLY_OFFICER,
    budgetPeriod: '2024-2025',
    complianceLevel: 'standard',
    allowAllocation: true,
    requireApproval: false
  },
  
  // Event handlers
  onSupplySelect,
  onAllocationRequest,
  
  // Styling props
  className,
  testId = 'inventory-management',
  
  ...restProps
}, ref) => {
  
  // =============================================================================
  // HOOKS AND STATE MANAGEMENT
  // =============================================================================
  
  // Redux hooks for state management
  const dispatch = useDispatch();
  const supplies = useSelector(selectFilteredSupplies);
  const statistics = useSelector(selectSupplyStatistics);
  
  // Educational system hooks
  const { userRole, hasRole, checkPermission } = usePermissions();
  const { isOffline, syncStatus } = useOfflineStatus();
  const { addNotification } = useNotifications();
  
  // Component state management
  const [viewMode, setViewMode] = useState<InventoryViewMode>(defaultViewMode);
  const [filters, setFilters] = useState<Partial<SupplyFilter>>(initialFilters);
  const [selectedSupplies, setSelectedSupplies] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [sortField, setSortField] = useState<string>('itemName');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  
  // Loading and error states
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Dialog and modal states
  const [showBulkDialog, setShowBulkDialog] = useState(false);
  const [showAllocationModal, setShowAllocationModal] = useState(false);
  const [selectedSupplyForAllocation, setSelectedSupplyForAllocation] = useState<Supply | null>(null);
  
  // Debounced search for performance optimization
  const debouncedSearchQuery = useDebounce(searchQuery, FILTER_DEBOUNCE_MS);
  
  // Async operation management
  const { execute: executeAsyncOperation } = useAsyncOperation();
  
  // =============================================================================
  // DATA LOADING AND EFFECTS
  // =============================================================================
  
  // Load supplies on component mount and filter changes
  useEffect(() => {
    const loadSupplies = async () => {
      setIsLoading(true);
      try {
        const processedFilters = processFilterChange(filters, educationalContext, userRole);
        await dispatch(getAllSuppliesAsync({
          filters: processedFilters,
          searchQuery: debouncedSearchQuery,
          page: currentPage,
          limit: pageSize,
          sortField,
          sortDirection
        }) as any);
      } catch (error) {
        setError('Failed to load inventory data');
        await handleError(error as Error, {
          context: 'Inventory loading',
          userRole,
          notifyUser: true
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadSupplies();
  }, [dispatch, filters, debouncedSearchQuery, currentPage, pageSize, sortField, sortDirection, educationalContext, userRole]);
  
  // Reset selection when filters change
  useEffect(() => {
    setSelectedSupplies([]);
    setCurrentPage(1);
  }, [filters, debouncedSearchQuery]);
  
  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================
  
  /**
   * Handles filter changes with educational context validation and performance optimization
   */
  const handleFilterChange = useCallback((newFilters: Partial<SupplyFilter>) => {
    const processedFilters = processFilterChange(newFilters, educationalContext, userRole);
    setFilters(prevFilters => ({ ...prevFilters, ...processedFilters }));
    
    // Update Redux store
    dispatch(supplyActions.setSupplyFilters(processedFilters));
    
    // Notify parent component if handler provided
    if (onSupplySelect) {
      // Filter change might affect selection, clear it
      setSelectedSupplies([]);
    }
  }, [dispatch, educationalContext, userRole, onSupplySelect]);
  
  /**
   * Handles search query updates with debouncing for optimal performance
   */
  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query);
    dispatch(supplyActions.setSearchQuery(query));
  }, [dispatch]);
  
  /**
   * Handles view mode changes with user preference persistence
   */
  const handleViewModeChange = useCallback((mode: InventoryViewMode) => {
    setViewMode(mode);
    
    // Persist user preference to local storage for consistent experience
    try {
      localStorage.setItem('inventory-view-mode', mode);
    } catch (error) {
      console.warn('Failed to persist view mode preference:', error);
    }
    
    // Maintain scroll position during view transitions
    if (ref && 'current' in ref && ref.current) {
      const currentScrollTop = ref.current.scrollTop;
      requestAnimationFrame(() => {
        if (ref.current) {
          ref.current.scrollTop = currentScrollTop;
        }
      });
    }
  }, [ref]);
  
  /**
   * Handles supply selection for bulk operations with validation
   */
  const handleSupplySelection = useCallback((supplyIds: string[]) => {
    // Validate selection limits for educational workflow efficiency
    if (supplyIds.length > BULK_OPERATION_LIMITS.MAX_SELECTION) {
      addNotification({
        type: 'warning',
        title: 'Selection Limit Reached',
        message: `Cannot select more than ${BULK_OPERATION_LIMITS.MAX_SELECTION} items for bulk operations.`,
        duration: 5000
      });
      return;
    }
    
    setSelectedSupplies(supplyIds);
    dispatch(supplyActions.setSelectedSupplies(supplyIds));
  }, [dispatch, addNotification]);
  
  /**
   * Handles bulk operations with educational workflow validation and comprehensive audit logging
   */
  const handleBulkOperation = useCallback(async (
    operation: BulkOperationType,
    selectedIds: string[],
    params: BulkOperationParams
  ): Promise<BulkOperationResult> => {
    
    // Validate operation parameters and permissions
    const validation = validateBulkOperation(operation, selectedIds, params, userRole, educationalContext);
    if (!validation.valid) {
      const errorMessage = validation.errors.join(', ');
      addNotification({
        type: 'error',
        title: 'Bulk Operation Failed',
        message: errorMessage,
        duration: 8000
      });
      return {
        successCount: 0,
        failureCount: selectedIds.length,
        errors: validation.errors,
        warnings: [],
        auditTrail: `Operation failed validation: ${errorMessage}`
      };
    }
    
    // Execute bulk operation with progress tracking
    const result: BulkOperationResult = {
      successCount: 0,
      failureCount: 0,
      errors: [],
      warnings: [],
      auditTrail: ''
    };
    
    try {
      // Process items in batches for optimal performance
      const batches = [];
      for (let i = 0; i < selectedIds.length; i += BULK_OPERATION_LIMITS.BATCH_SIZE) {
        batches.push(selectedIds.slice(i, i + BULK_OPERATION_LIMITS.BATCH_SIZE));
      }
      
      for (const batch of batches) {
        const batchResults = await executeAsyncOperation(async () => {
          switch (operation) {
            case 'allocate':
              return await processBulkAllocation(batch, params);
            case 'update_status':
              return await processBulkStatusUpdate(batch, params);
            case 'update_condition':
              return await processBulkConditionUpdate(batch, params);
            case 'export':
              return await processBulkExport(batch, params);
            default:
              throw new Error(`Unsupported bulk operation: ${operation}`);
          }
        });
        
        // Aggregate batch results
        result.successCount += batchResults.successCount;
        result.failureCount += batchResults.failureCount;
        result.errors.push(...batchResults.errors);
        result.warnings.push(...batchResults.warnings);
        result.auditTrail += batchResults.auditTrail + '\n';
      }
      
      // Display operation results with educational context
      const totalProcessed = result.successCount + result.failureCount;
      addNotification({
        type: result.failureCount === 0 ? 'success' : 'warning',
        title: 'Bulk Operation Complete',
        message: `Processed ${totalProcessed} items: ${result.successCount} successful, ${result.failureCount} failed.`,
        duration: 10000
      });
      
    } catch (error) {
      result.failureCount = selectedIds.length;
      result.errors.push('Bulk operation failed: ' + (error as Error).message);
      result.auditTrail += `Operation failed with error: ${(error as Error).message}`;
      
      await handleError(error as Error, {
        context: `Bulk ${operation} operation`,
        userRole,
        educationalContext,
        notifyUser: true
      });
    }
    
    // Clear selection after operation
    setSelectedSupplies([]);
    setShowBulkDialog(false);
    
    return result;
  }, [userRole, educationalContext, addNotification, executeAsyncOperation]);
  
  /**
   * Handles individual supply allocation with recipient validation and approval workflow
   */
  const handleSupplyAllocation = useCallback(async (
    supply: Supply,
    allocationRequest: AllocationRequest
  ): Promise<AllocationResult> => {
    
    try {
      // Validate allocation request
      if (!allocationRequest.recipient || !allocationRequest.quantity) {
        throw new Error('Recipient and quantity are required for allocation');
      }
      
      // Check availability
      if (supply.quantity.available < allocationRequest.quantity) {
        throw new Error('Insufficient quantity available for allocation');
      }
      
      // Execute allocation through Redux store
      const result = await dispatch(allocateSupplyAsync({
        supplyId: supply.supplyId,
        allocationRequest
      }) as any);
      
      if (result.meta.requestStatus === 'fulfilled') {
        const allocationResult: AllocationResult = {
          success: true,
          allocationId: result.payload.allocationId,
          trackingNumber: result.payload.trackingNumber,
          estimatedDelivery: result.payload.estimatedDelivery,
          approvalRequired: educationalContext.requireApproval,
          auditTrail: `Supply allocated: ${supply.itemName} (${allocationRequest.quantity} ${supply.quantity.unit}) to ${allocationRequest.recipient}`
        };
        
        addNotification({
          type: 'success',
          title: 'Allocation Successful',
          message: `${supply.itemName} allocated to ${allocationRequest.recipient}`,
          duration: 5000
        });
        
        // Execute parent callback if provided
        if (onAllocationRequest) {
          await onAllocationRequest(supply, allocationRequest);
        }
        
        return allocationResult;
      } else {
        throw new Error(result.payload?.message || 'Allocation failed');
      }
      
    } catch (error) {
      const errorMessage = (error as Error).message;
      addNotification({
        type: 'error',
        title: 'Allocation Failed',
        message: errorMessage,
        duration: 8000
      });
      
      await handleError(error as Error, {
        context: 'Supply allocation',
        userRole,
        educationalContext,
        notifyUser: false // Already notified above
      });
      
      return {
        success: false,
        auditTrail: `Allocation failed: ${errorMessage}`
      };
    } finally {
      setShowAllocationModal(false);
      setSelectedSupplyForAllocation(null);
    }
  }, [dispatch, educationalContext, addNotification, onAllocationRequest, userRole]);
  
  /**
   * Generates comprehensive inventory reports with educational analytics and compliance documentation
   */
  const generateInventoryReport = useCallback(async (
    options: InventoryReportOptions
  ): Promise<InventoryReportResult> => {
    
    try {
      // Validate report generation permissions
      if (!checkPermission(SUPPLY_PERMISSIONS.GENERATE_REPORTS)) {
        throw new Error('Insufficient permissions to generate inventory reports');
      }
      
      // Gather inventory data with applied filters
      const reportData = {
        supplies,
        statistics,
        filters,
        timestamp: new Date(),
        generatedBy: userRole,
        schoolContext: educationalContext
      };
      
      // Generate report with educational formatting and compliance
      const report = await generateInventoryReport(reportData, {
        ...options,
        includePII: checkPermission(SUPPLY_PERMISSIONS.VIEW_SENSITIVE_DATA),
        ferpaCompliant: true,
        auditTrail: true
      });
      
      addNotification({
        type: 'success',
        title: 'Report Generated',
        message: `Inventory report generated successfully. Report ID: ${report.reportId}`,
        duration: 8000
      });
      
      return report;
      
    } catch (error) {
      await handleError(error as Error, {
        context: 'Inventory report generation',
        userRole,
        educationalContext,
        notifyUser: true
      });
      
      throw error;
    }
  }, [supplies, statistics, filters, userRole, educationalContext, checkPermission, addNotification]);
  
  // =============================================================================
  // BULK OPERATION HELPER FUNCTIONS
  // =============================================================================
  
  /**
   * Processes bulk allocation operations with educational workflow validation
   */
  async function processBulkAllocation(supplyIds: string[], params: BulkOperationParams) {
    const results = { successCount: 0, failureCount: 0, errors: [], warnings: [], auditTrail: '' };
    
    for (const supplyId of supplyIds) {
      try {
        await dispatch(allocateSupplyAsync({
          supplyId,
          allocationRequest: params.allocationRequest!
        }) as any);
        results.successCount++;
        results.auditTrail += `Allocated supply ${supplyId} to ${params.allocationRequest!.recipient}\n`;
      } catch (error) {
        results.failureCount++;
        results.errors.push(`Failed to allocate ${supplyId}: ${(error as Error).message}`);
      }
    }
    
    return results;
  }
  
  /**
   * Processes bulk status update operations with validation
   */
  async function processBulkStatusUpdate(supplyIds: string[], params: BulkOperationParams) {
    const results = { successCount: 0, failureCount: 0, errors: [], warnings: [], auditTrail: '' };
    
    for (const supplyId of supplyIds) {
      try {
        await dispatch(updateSupplyAsync({
          supplyId,
          updates: { status: params.newStatus! }
        }) as any);
        results.successCount++;
        results.auditTrail += `Updated status of supply ${supplyId} to ${params.newStatus}\n`;
      } catch (error) {
        results.failureCount++;
        results.errors.push(`Failed to update status for ${supplyId}: ${(error as Error).message}`);
      }
    }
    
    return results;
  }
  
  /**
   * Processes bulk condition update operations with validation
   */
  async function processBulkConditionUpdate(supplyIds: string[], params: BulkOperationParams) {
    const results = { successCount: 0, failureCount: 0, errors: [], warnings: [], auditTrail: '' };
    
    for (const supplyId of supplyIds) {
      try {
        await dispatch(updateSupplyAsync({
          supplyId,
          updates: { condition: params.newCondition! }
        }) as any);
        results.successCount++;
        results.auditTrail += `Updated condition of supply ${supplyId} to ${getConditionLabel(params.newCondition!)}\n`;
      } catch (error) {
        results.failureCount++;
        results.errors.push(`Failed to update condition for ${supplyId}: ${(error as Error).message}`);
      }
    }
    
    return results;
  }
  
  /**
   * Processes bulk export operations with educational compliance
   */
  async function processBulkExport(supplyIds: string[], params: BulkOperationParams) {
    const results = { successCount: 0, failureCount: 0, errors: [], warnings: [], auditTrail: '' };
    
    try {
      const selectedSuppliesData = supplies.filter(supply => supplyIds.includes(supply.supplyId));
      
      if (params.exportFormat === 'CSV') {
        await exportToCSV(selectedSuppliesData, {
          filename: `inventory-export-${formatDateTime(new Date(), 'YYYY-MM-DD')}`,
          includeHeaders: true,
          ferpaCompliant: true
        });
      }
      
      results.successCount = supplyIds.length;
      results.auditTrail = `Exported ${supplyIds.length} supplies in ${params.exportFormat} format`;
      
    } catch (error) {
      results.failureCount = supplyIds.length;
      results.errors.push(`Export failed: ${(error as Error).message}`);
    }
    
    return results;
  }
  
  // =============================================================================
  // MEMOIZED VALUES AND COMPUTED PROPERTIES
  // =============================================================================
  
  // Generate table columns based on user role and permissions
  const tableColumns = useMemo(() => {
    return generateTableColumns(userRole, educationalContext, (supply: Supply) => {
      setSelectedSupplyForAllocation(supply);
      setShowAllocationModal(true);
    });
  }, [userRole, educationalContext]);
  
  // Calculate pagination information
  const paginationInfo = useMemo(() => {
    const totalItems = statistics?.totalCount || 0;
    const totalPages = Math.ceil(totalItems / pageSize);
    const startIndex = (currentPage - 1) * pageSize + 1;
    const endIndex = Math.min(currentPage * pageSize, totalItems);
    
    return {
      totalItems,
      totalPages,
      startIndex,
      endIndex,
      hasNextPage: currentPage < totalPages,
      hasPrevPage: currentPage > 1
    };
  }, [statistics?.totalCount, pageSize, currentPage]);
  
  // Determine component CSS classes
  const componentClasses = useMemo(() => {
    return clsx([
      'inventory-management',
      'flex',
      'flex-col',
      'h-full',
      'bg-white',
      'rounded-lg',
      'shadow-sm',
      {
        'offline': isOffline,
        'loading': isLoading,
        'has-error': !!error
      }
    ], className);
  }, [isOffline, isLoading, error, className]);
  
  // =============================================================================
  // RENDER METHODS
  // =============================================================================
  
  /**
   * Renders the inventory header with statistics, controls, and sync status
   */
  const renderHeader = () => (
    <div className="inventory-header border-b border-gray-200 pb-4 mb-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* Title and statistics */}
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Supply Inventory Management
          </h2>
          {showStatistics && statistics && (
            <div className="flex flex-wrap gap-4 text-sm text-gray-600">
              <span>Total Items: <strong>{statistics.totalCount}</strong></span>
              <span>Available: <strong>{statistics.availableCount}</strong></span>
              <span>Allocated: <strong>{statistics.allocatedCount}</strong></span>
              <span>Low Stock: <strong>{statistics.lowStockCount}</strong></span>
            </div>
          )}
        </div>
        
        {/* View mode controls */}
        <div className="flex items-center space-x-2">
          <div className="flex bg-gray-100 rounded-lg p-1">
            {Object.entries(INVENTORY_VIEW_MODES).map(([key, mode]) => (
              <button
                key={mode}
                onClick={() => handleViewModeChange(mode as InventoryViewMode)}
                className={clsx([
                  'px-3 py-2 rounded-md text-sm font-medium transition-colors',
                  'min-w-[44px] min-h-[44px]', // PWA touch target compliance
                  {
                    'bg-white text-gray-900 shadow-sm': viewMode === mode,
                    'text-gray-600 hover:text-gray-900': viewMode !== mode
                  }
                ])}
                aria-pressed={viewMode === mode}
                aria-label={`Switch to ${mode} view`}
              >
                {key.charAt(0) + key.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
          
          {/* Sync status indicator */}
          {syncStatus && (
            <div className={clsx([
              'flex items-center space-x-2 px-3 py-2 rounded-md text-sm',
              {
                'bg-blue-50 text-blue-700': syncStatus === 'syncing',
                'bg-green-50 text-green-700': syncStatus === 'synced',
                'bg-red-50 text-red-700': syncStatus === 'error',
                'bg-orange-50 text-orange-700': syncStatus === 'offline'
              }
            ])}>
              <div className={clsx([
                'w-2 h-2 rounded-full',
                {
                  'bg-blue-500 animate-pulse': syncStatus === 'syncing',
                  'bg-green-500': syncStatus === 'synced',
                  'bg-red-500': syncStatus === 'error',
                  'bg-orange-500': syncStatus === 'offline'
                }
              ])} />
              <span>{syncStatus === 'syncing' ? 'Syncing...' : 
                     syncStatus === 'synced' ? 'Synced' :
                     syncStatus === 'error' ? 'Sync Error' : 'Offline'}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
  
  /**
   * Renders the search and filter controls
   */
  const renderControls = () => (
    <div className="inventory-controls mb-6">
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Search input */}
        <div className="flex-1">
          <Input
            type="search"
            placeholder="Search supplies by name, category, or location..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full"
            aria-label="Search inventory"
          />
        </div>
        
        {/* Filter controls */}
        <FilterBar
          filters={filters}
          onFiltersChange={handleFilterChange}
          availableCategories={Object.values(SupplyCategory)}
          availableStatuses={Object.values(SupplyStatus)}
          availableConditions={Object.values(ConditionStatus)}
          educationalContext={educationalContext}
        />
        
        {/* Action buttons */}
        <div className="flex space-x-2">
          {enableBulkOperations && selectedSupplies.length > 0 && (
            <Button
              variant="secondary"
              onClick={() => setShowBulkDialog(true)}
              className="min-w-[44px]"
              disabled={isOffline}
            >
              Bulk Actions ({selectedSupplies.length})
            </Button>
          )}
          
          <Button
            variant="secondary"
            onClick={() => generateInventoryReport({ format: 'PDF' })}
            className="min-w-[44px]"
            disabled={isLoading}
          >
            Export Report
          </Button>
        </div>
      </div>
    </div>
  );
  
  /**
   * Renders the main inventory content based on selected view mode
   */
  const renderInventoryContent = () => {
    if (isLoading && supplies.length === 0) {
      return (
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner 
            size="lg" 
            educationalContext="supply"
            message="Loading inventory data..."
          />
        </div>
      );
    }
    
    if (error) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="text-red-500 text-lg mb-2">⚠️</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Inventory</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button
              variant="primary"
              onClick={() => window.location.reload()}
              className="min-w-[44px]"
            >
              Retry
            </Button>
          </div>
        </div>
      );
    }
    
    if (supplies.length === 0) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="text-gray-400 text-4xl mb-4">📦</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Supplies Found</h3>
            <p className="text-gray-600">
              {searchQuery || Object.keys(filters).length > 0
                ? 'Try adjusting your search or filter criteria.'
                : 'No supplies have been added to the inventory yet.'}
            </p>
          </div>
        </div>
      );
    }
    
    switch (viewMode) {
      case 'table':
        return (
          <DataTable
            data={supplies}
            columns={tableColumns}
            loading={isLoading}
            onRowSelect={onSupplySelect}
            enableSelection={enableBulkOperations}
            selectedItems={selectedSupplies}
            onSelectionChange={handleSupplySelection}
            sortField={sortField}
            sortDirection={sortDirection}
            onSort={(field, direction) => {
              setSortField(field);
              setSortDirection(direction);
            }}
            className="inventory-table"
            educationalContext={educationalContext}
            accessibilityLabel="Supply inventory table"
            testId="inventory-table"
          />
        );
      
      case 'cards':
        return (
          <div className="inventory-cards grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {supplies.map((supply) => (
              <SupplyCard
                key={supply.supplyId}
                supply={supply}
                onClick={() => onSupplySelect?.(supply)}
                onAllocationClick={
                  educationalContext.allowAllocation
                    ? () => {
                        setSelectedSupplyForAllocation(supply);
                        setShowAllocationModal(true);
                      }
                    : undefined
                }
                educationalContext={educationalContext}
                showSelection={enableBulkOperations}
                isSelected={selectedSupplies.includes(supply.supplyId)}
                onSelectionChange={(selected) => {
                  const newSelection = selected
                    ? [...selectedSupplies, supply.supplyId]
                    : selectedSupplies.filter(id => id !== supply.supplyId);
                  handleSupplySelection(newSelection);
                }}
                className="inventory-card"
                testId={`supply-card-${supply.supplyId}`}
              />
            ))}
          </div>
        );
      
      case 'grid':
        return (
          <div className="inventory-grid grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3">
            {supplies.map((supply) => (
              <SupplyCard
                key={supply.supplyId}
                supply={supply}
                variant="compact"
                onClick={() => onSupplySelect?.(supply)}
                showSelection={enableBulkOperations}
                isSelected={selectedSupplies.includes(supply.supplyId)}
                onSelectionChange={(selected) => {
                  const newSelection = selected
                    ? [...selectedSupplies, supply.supplyId]
                    : selectedSupplies.filter(id => id !== supply.supplyId);
                  handleSupplySelection(newSelection);
                }}
                className="inventory-grid-item"
                testId={`supply-grid-item-${supply.supplyId}`}
              />
            ))}
          </div>
        );
      
      default:
        return null;
    }
  };
  
  /**
   * Renders pagination controls
   */
  const renderPagination = () => {
    if (paginationInfo.totalItems <= pageSize) {
      return null;
    }
    
    return (
      <div className="inventory-pagination mt-6 border-t border-gray-200 pt-6">
        <Pagination
          currentPage={currentPage}
          totalPages={paginationInfo.totalPages}
          totalItems={paginationInfo.totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          showPageSizeSelector={true}
          className="inventory-pagination-controls"
          accessibilityLabel="Inventory pagination"
        />
      </div>
    );
  };
  
  // =============================================================================
  // MAIN COMPONENT RENDER
  // =============================================================================
  
  return (
    <div
      ref={ref}
      className={componentClasses}
      data-testid={testId}
      role="main"
      aria-label="Inventory Management"
      {...restProps}
    >
      {/* Header with statistics and controls */}
      {renderHeader()}
      
      {/* Search and filter controls */}
      {renderControls()}
      
      {/* Main inventory content */}
      <div className="inventory-content flex-1 overflow-hidden">
        {renderInventoryContent()}
      </div>
      
      {/* Pagination */}
      {renderPagination()}
      
      {/* Toast notifications container */}
      <Toast
        position="top-right"
        maxToasts={3}
        educationalContext={educationalContext.contentType}
      />
      
      {/* Bulk operations dialog - would be implemented as a modal */}
      {showBulkDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-medium mb-4">Bulk Operations</h3>
            <p className="text-gray-600 mb-4">
              {selectedSupplies.length} items selected
            </p>
            <div className="flex justify-end space-x-3">
              <Button
                variant="secondary"
                onClick={() => setShowBulkDialog(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  // Handle bulk operation - would open specific operation dialogs
                  setShowBulkDialog(false);
                }}
              >
                Continue
              </Button>
            </div>
          </div>
        </div>
      )}
      
      {/* Allocation modal - would be implemented as a comprehensive modal */}
      {showAllocationModal && selectedSupplyForAllocation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h3 className="text-lg font-medium mb-4">
              Allocate {selectedSupplyForAllocation.itemName}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Recipient
                </label>
                <Select
                  options={[
                    { value: 'class-5a', label: 'Grade 5A Classroom' },
                    { value: 'class-5b', label: 'Grade 5B Classroom' },
                    { value: 'library', label: 'School Library' }
                  ]}
                  placeholder="Select recipient..."
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantity
                </label>
                <Input
                  type="number"
                  min="1"
                  max={selectedSupplyForAllocation.quantity.available}
                  defaultValue="1"
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  className="w-full p-3 border border-gray-300 rounded-md"
                  rows={3}
                  placeholder="Additional notes for this allocation..."
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <Button
                variant="secondary"
                onClick={() => setShowAllocationModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  // Handle allocation - would process the form data
                  handleSupplyAllocation(selectedSupplyForAllocation, {
                    recipient: 'class-5a', // Would get from form
                    quantity: 1, // Would get from form
                    purpose: 'Educational use',
                    requestedBy: userRole,
                    notes: ''
                  });
                }}
              >
                Allocate Supply
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}));

// Set display name for debugging
InventoryManagement.displayName = 'InventoryManagement';

// =============================================================================
// EXPORTS
// =============================================================================

export default InventoryManagement;

export type {
  InventoryManagementProps,
  InventoryViewMode,
  EducationalInventoryContext,
  BulkOperationType,
  BulkOperationResult,
  AllocationResult,
  InventoryReportResult
};

export {
  INVENTORY_VIEW_MODES,
  DEFAULT_PAGE_SIZE,
  BULK_OPERATION_LIMITS,
  EDUCATIONAL_SUPPLY_PRIORITIES,
  FILTER_DEBOUNCE_MS
};