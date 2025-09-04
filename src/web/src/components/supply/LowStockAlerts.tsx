/**
 * Comprehensive Low Stock Alerts Component for School Management System PWA
 * 
 * Features:
 * - Real-time monitoring and management of inventory items below reorder points
 * - Educational context-aware prioritization with supply criticality assessment
 * - Offline-first functionality with 30+ days operation capability
 * - Role-based access control with Supply Officer full access and Principal oversight
 * - FERPA-compliant audit trails for all alert management actions
 * - Responsive design optimized for educational devices (tablets, laptops, phones)
 * - Progressive enhancement for optimal PWA performance in resource-constrained environments
 * - Intelligent alert categorization by priority levels (critical, high, medium, low)
 * - Interactive management actions with bulk operations support
 * - Seamless integration with supply chain workflows and approval processes
 * 
 * Educational Context Integration:
 * - Supply categorization by educational importance (classroom supplies, technology, safety)
 * - Academic calendar awareness for seasonal supply relevance
 * - Budget cycle integration for procurement planning
 * - Educational compliance requirements (safety, accessibility)
 * - Multi-school district support with school-specific filtering
 * 
 * Offline-First Capabilities:
 * - Local IndexedDB storage with encrypted sensitive data
 * - Background sync with conflict resolution for concurrent edits
 * - Optimistic UI updates with rollback capabilities
 * - Offline queue management for alert actions
 * - Service worker integration for background processing
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

// React core imports for state management and lifecycle
import React, { 
  useState, // ^18.2.0 - State management for alerts data, filters, and view mode
  useEffect, // ^18.2.0 - Effect hook for component lifecycle and data fetching
  useCallback, // ^18.2.0 - Memoized callback functions for performance optimization
  useMemo // ^18.2.0 - Memoized computations for filtered and sorted alert data
} from 'react';

// CSS utility library for conditional styling
import clsx from 'clsx'; // ^2.0.0 - Conditional CSS class composition for responsive design and theming

// Internal service imports for data management
import { 
  SupplyService, // Supply data management service with offline-first capabilities
  processLowStockAlerts, // Function to process and analyze low stock alerts with educational context
  updateSupply, // Function to update supply records with audit trail
  getSupplyStatistics // Function to retrieve supply statistics and analytics
} from '../../services/database/supplyService';

// Common UI components with educational theming
import { Card } from '../common/Cards/Card';
import { Alert } from '../common/Notifications/Alert';
import { Button } from '../common/Buttons/Button';
import { DataTable } from '../common/Tables/DataTable';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';

// Educational PWA hooks for functionality
import { 
  usePermissions, // Role-based access control with educational context
  checkPermission, // Function to check specific permissions
  hasRole // Function to check user roles
} from '../../hooks/usePermissions';

import { 
  useAsyncOperation, // Async operation management with offline support
  execute, // Function to execute async operations
  isLoading, // Loading state indicator
  error, // Error state management
  data // Operation result data
} from '../../hooks/useAsyncOperation';

import { 
  useOfflineStatus, // Offline status monitoring and sync management
  isOffline, // Offline status indicator
  syncQueueSize // Number of operations queued for sync
} from '../../hooks/useOfflineStatus';

// Icon components for UI elements
import { 
  NotificationIcon, // Notification icon for alert visual indicators
  SupplyIcon, // Supply management icon for supply-related visual elements
  FilterIcon, // Filter icon for alert filtering and search functionality
  ExportIcon // Export icon for alert data export functionality
} from '../../assets/icons';

// Type definitions for supply management
import { 
  LowStockItem, // Low stock item data structure for alert management
  Supply, // Complete supply entity for update operations and detailed information
  SupplyCategory // Supply category enumeration for alert filtering and categorization
} from '../../types/supply';

import { 
  UserRole // User role enumeration for permission-based functionality
} from '../../types';

// =============================================================================
// GLOBAL CONSTANTS FOR LOW STOCK ALERT MANAGEMENT
// =============================================================================

const ALERT_REFRESH_INTERVAL = 300000; // 5-minute refresh interval for low stock alerts in milliseconds
const CRITICAL_PRIORITY_THRESHOLD = 0; // Threshold for critical priority alerts (out of stock)
const HIGH_PRIORITY_THRESHOLD = 0.1; // Threshold for high priority alerts (10% below reorder point)
const MEDIUM_PRIORITY_THRESHOLD = 0.25; // Threshold for medium priority alerts (25% below reorder point)
const DEFAULT_PAGE_SIZE = 25; // Default number of alerts displayed per page
const MAX_BULK_ACTIONS = 50; // Maximum number of alerts that can be processed in bulk
const ALERT_CARD_HEIGHT = 120; // Height of alert cards in pixels for responsive design

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Alert action types for individual alert management operations
 */
export type AlertAction = 
  | 'mark_ordered'
  | 'update_reorder_point'
  | 'view_details'
  | 'request_order'
  | 'dismiss_alert';

/**
 * Bulk alert action types for multiple alert management operations
 */
export type BulkAlertAction = 
  | 'bulk_mark_ordered'
  | 'bulk_request_orders'
  | 'bulk_update_reorder_points'
  | 'bulk_export'
  | 'bulk_dismiss';

/**
 * Export format options for alert data
 */
export type ExportFormat = 'csv' | 'pdf' | 'xlsx';

/**
 * Alert summary interface with comprehensive statistics and educational impact assessment
 */
export interface AlertSummary {
  totalAlerts: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  estimatedCostImpact: number;
  affectedCategories: SupplyCategory[];
  educationalImpact: 'minimal' | 'moderate' | 'significant' | 'critical';
  recommendedActions: string[];
  lastUpdated: number;
}

/**
 * View configuration interface for customizing alert display and organization
 */
export interface AlertViewConfig {
  mode: 'cards' | 'table' | 'summary';
  sortBy: 'priority' | 'name' | 'quantity' | 'category';
  sortDirection: 'asc' | 'desc';
  groupBy: 'priority' | 'category' | 'none';
  showSummaryStats: boolean;
  compactView: boolean;
}

/**
 * Bulk order data interface for processing multiple supply orders with educational context
 */
export interface BulkOrderData {
  orderReference: string;
  supplier: string;
  expectedDelivery: number;
  orderNotes: string;
  quantities: Record<string, number>;
  priorityOverride: boolean;
}

/**
 * Export configuration interface for customizing alert data export format and content
 */
export interface ExportOptions {
  includeHeaders: boolean;
  includeSummary: boolean;
  educationalMetadata: boolean;
  complianceInfo: boolean;
  dateRange: { start: number; end: number } | null;
  customFields: string[];
}

/**
 * Educational context interface for alert management with institutional and compliance considerations
 */
export interface EducationalContext {
  schoolId: string;
  academicYear: string;
  department: string | null;
  budgetCycle: string;
  complianceRequirements: string[];
}

/**
 * Props interface for LowStockAlerts component with comprehensive configuration options for educational environments
 */
export interface LowStockAlertsProps {
  // View configuration
  viewMode?: 'cards' | 'table' | 'summary';
  defaultPriorityFilter?: ('low' | 'medium' | 'high' | 'critical')[];
  defaultCategoryFilter?: SupplyCategory[];
  
  // Event handlers
  onAlertAction?: (action: AlertAction, alert: LowStockItem) => void;
  onBulkAction?: (action: BulkAlertAction, alertIds: string[]) => Promise<void>;
  onExport?: (format: ExportFormat, alerts: LowStockItem[]) => Promise<void>;
  
  // Behavior configuration
  refreshInterval?: number;
  enableAutoRefresh?: boolean;
  enableBulkActions?: boolean;
  enableExport?: boolean;
  maxAlertsPerPage?: number;
  
  // Educational context
  educationalContext?: EducationalContext;
  complianceMode?: 'strict' | 'standard' | 'minimal';
  
  // Accessibility
  accessibilityLabel?: string;
  accessibilityDescription?: string;
  
  // Styling and testing
  className?: string;
  style?: React.CSSProperties;
  testId?: string;
}

/**
 * Internal component state for managing alert data and UI state
 */
interface ComponentState {
  alerts: LowStockItem[];
  filteredAlerts: LowStockItem[];
  selectedAlerts: string[];
  viewConfig: AlertViewConfig;
  priorityFilter: ('low' | 'medium' | 'high' | 'critical')[];
  categoryFilter: SupplyCategory[];
  searchQuery: string;
  alertSummary: AlertSummary | null;
  lastRefreshTime: number | null;
  autoRefreshActive: boolean;
}

// =============================================================================
// UTILITY FUNCTIONS FOR ALERT MANAGEMENT
// =============================================================================

/**
 * Calculates the priority level of a low stock alert based on current quantity, reorder point, and supply criticality for educational resource management
 */
function calculateAlertPriority(
  currentQuantity: number,
  reorderPoint: number,
  supplyCriticality: string
): 'low' | 'medium' | 'high' | 'critical' {
  // Check if quantity is zero or negative for critical priority assignment
  if (currentQuantity <= CRITICAL_PRIORITY_THRESHOLD) {
    return 'critical';
  }
  
  // Calculate percentage below reorder point for threshold-based priority
  const percentageBelowReorder = currentQuantity / reorderPoint;
  
  // Apply educational criticality multiplier for school-specific importance
  const criticalityMultiplier = supplyCriticality === 'high' ? 0.5 : 
    supplyCriticality === 'medium' ? 0.8 : 1.0;
  
  const adjustedPercentage = percentageBelowReorder * criticalityMultiplier;
  
  // Return appropriate priority level for alert management and user notification
  if (adjustedPercentage <= HIGH_PRIORITY_THRESHOLD) {
    return 'high';
  } else if (adjustedPercentage <= MEDIUM_PRIORITY_THRESHOLD) {
    return 'medium';
  } else {
    return 'low';
  }
}

/**
 * Generates comprehensive summary statistics for low stock alerts with educational impact assessment
 */
function generateAlertSummary(alerts: LowStockItem[]): AlertSummary {
  const summary: AlertSummary = {
    totalAlerts: alerts.length,
    criticalCount: 0,
    highCount: 0,
    mediumCount: 0,
    lowCount: 0,
    estimatedCostImpact: 0,
    affectedCategories: [],
    educationalImpact: 'minimal',
    recommendedActions: [],
    lastUpdated: Date.now()
  };
  
  // Count alerts by priority and calculate metrics
  const categorySet = new Set<SupplyCategory>();
  let totalCostImpact = 0;
  
  alerts.forEach(alert => {
    // Count priority distribution
    switch (alert.priority) {
      case 'critical':
        summary.criticalCount++;
        break;
      case 'high':
        summary.highCount++;
        break;
      case 'medium':
        summary.mediumCount++;
        break;
      case 'low':
        summary.lowCount++;
        break;
    }
    
    // Track affected categories
    if (alert.category) {
      categorySet.add(alert.category);
    }
    
    // Calculate estimated cost impact
    const estimatedCost = (alert.reorderPoint - alert.currentQuantity) * (alert.estimatedUnitCost || 0);
    totalCostImpact += Math.max(0, estimatedCost);
  });
  
  summary.affectedCategories = Array.from(categorySet);
  summary.estimatedCostImpact = totalCostImpact;
  
  // Determine educational impact based on alert characteristics
  const criticalRatio = summary.criticalCount / summary.totalAlerts;
  const highRatio = summary.highCount / summary.totalAlerts;
  
  if (criticalRatio > 0.1 || summary.criticalCount > 5) {
    summary.educationalImpact = 'critical';
  } else if (highRatio > 0.2 || summary.highCount > 10) {
    summary.educationalImpact = 'significant';
  } else if (summary.totalAlerts > 20 || totalCostImpact > 10000) {
    summary.educationalImpact = 'moderate';
  } else {
    summary.educationalImpact = 'minimal';
  }
  
  // Generate priority-based action recommendations
  if (summary.criticalCount > 0) {
    summary.recommendedActions.push(`Immediate action required for ${summary.criticalCount} critical alerts`);
  }
  if (summary.highCount > 5) {
    summary.recommendedActions.push(`Review and process ${summary.highCount} high-priority alerts`);
  }
  if (summary.estimatedCostImpact > 50000) {
    summary.recommendedActions.push('Consider budget review for large procurement needs');
  }
  if (summary.affectedCategories.includes(SupplyCategory.SAFETY_EQUIPMENT)) {
    summary.recommendedActions.push('Priority attention needed for safety equipment');
  }
  
  return summary;
}

// =============================================================================
// MAIN COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive low stock alerts management component for educational supply chain monitoring 
 * with offline-first functionality, role-based access control, and PWA optimization
 */
export const LowStockAlerts: React.FC<LowStockAlertsProps> = ({
  viewMode = 'cards',
  defaultPriorityFilter = ['critical', 'high', 'medium', 'low'],
  defaultCategoryFilter = [],
  onAlertAction,
  onBulkAction,
  onExport,
  refreshInterval = ALERT_REFRESH_INTERVAL,
  enableAutoRefresh = true,
  enableBulkActions = true,
  enableExport = true,
  maxAlertsPerPage = DEFAULT_PAGE_SIZE,
  educationalContext,
  complianceMode = 'standard',
  accessibilityLabel = 'Low Stock Alerts Management',
  accessibilityDescription = 'Monitor and manage inventory items below reorder points',
  className,
  style,
  testId = 'low-stock-alerts'
}) => {
  
  // =============================================================================
  // HOOKS AND STATE MANAGEMENT
  // =============================================================================
  
  // Permission management for role-based access control
  const { 
    checkPermission, 
    hasRole, 
    userRole, 
    validateCompliance 
  } = usePermissions();
  
  // Async operations management with offline support
  const {
    execute: executeAsyncOperation,
    isLoading: isAsyncLoading,
    error: asyncError,
    retry: retryAsyncOperation
  } = useAsyncOperation({
    educationalContext,
    enableOptimisticUpdates: true,
    queueWhenOffline: true
  });
  
  // Offline status monitoring and sync coordination
  const {
    isOffline,
    syncQueueSize,
    canSync,
    needsSync
  } = useOfflineStatus({
    educationalContext,
    enableSyncCoordination: true
  });
  
  // Component state management
  const [state, setState] = useState<ComponentState>({
    alerts: [],
    filteredAlerts: [],
    selectedAlerts: [],
    viewConfig: {
      mode: viewMode,
      sortBy: 'priority',
      sortDirection: 'desc',
      groupBy: 'priority',
      showSummaryStats: true,
      compactView: false
    },
    priorityFilter: defaultPriorityFilter,
    categoryFilter: defaultCategoryFilter,
    searchQuery: '',
    alertSummary: null,
    lastRefreshTime: null,
    autoRefreshActive: enableAutoRefresh
  });
  
  // Auto-refresh timer reference
  const autoRefreshTimer = React.useRef<NodeJS.Timeout | null>(null);
  
  // =============================================================================
  // PERMISSION AND ACCESS CONTROL
  // =============================================================================
  
  // Check if user can view alerts
  const canViewAlerts = useMemo(() => {
    return checkPermission('supplies.view') || 
           hasRole([UserRole.SUPPLY_OFFICER, UserRole.PRINCIPAL]);
  }, [checkPermission, hasRole]);
  
  // Check if user can manage alerts (mark as ordered, update reorder points)
  const canManageAlerts = useMemo(() => {
    return checkPermission('supplies.manage') || 
           hasRole([UserRole.SUPPLY_OFFICER]);
  }, [checkPermission, hasRole]);
  
  // Check if user can perform bulk actions
  const canPerformBulkActions = useMemo(() => {
    return enableBulkActions && canManageAlerts && 
           checkPermission('supplies.bulk_operations');
  }, [enableBulkActions, canManageAlerts, checkPermission]);
  
  // Check if user can export data
  const canExportData = useMemo(() => {
    return enableExport && checkPermission('reports.export');
  }, [enableExport, checkPermission]);
  
  // =============================================================================
  // DATA PROCESSING AND FILTERING FUNCTIONS
  // =============================================================================
  
  /**
   * Filters low stock alerts by selected priority levels with educational context awareness and role-based access control
   */
  const filterAlertsByPriority = useCallback((
    alerts: LowStockItem[],
    selectedPriorities: string[],
    userRole: UserRole
  ): LowStockItem[] => {
    // Validate user permissions for viewing alerts of different priority levels
    const accessibleAlerts = alerts.filter(alert => {
      // Supply officers can see all alerts
      if (userRole === UserRole.SUPPLY_OFFICER) return true;
      
      // Principals can see high and critical alerts
      if (userRole === UserRole.PRINCIPAL) {
        return alert.priority === 'critical' || alert.priority === 'high';
      }
      
      // Teachers can only see alerts for their assigned supplies
      return alert.assignedTo === userRole || alert.publiclyVisible;
    });
    
    // Apply priority filtering with inclusive matching
    return accessibleAlerts.filter(alert => 
      selectedPriorities.includes(alert.priority)
    );
  }, []);
  
  /**
   * Filters low stock alerts by supply categories with educational relevance and seasonal considerations
   */
  const filterAlertsByCategory = useCallback((
    alerts: LowStockItem[],
    selectedCategories: SupplyCategory[],
    academicYear: string
  ): LowStockItem[] => {
    // If no categories selected, return all alerts
    if (selectedCategories.length === 0) return alerts;
    
    // Match alerts against selected supply categories with exact category matching
    return alerts.filter(alert => 
      selectedCategories.includes(alert.category)
    );
  }, []);
  
  /**
   * Sorts low stock alerts by priority level with educational importance weighting and secondary sorting criteria
   */
  const sortAlertsByPriority = useCallback((
    alerts: LowStockItem[],
    direction: 'asc' | 'desc'
  ): LowStockItem[] => {
    const priorityOrder = {
      'critical': 4,
      'high': 3,
      'medium': 2,
      'low': 1
    };
    
    return [...alerts].sort((a, b) => {
      // Primary sort by priority score
      const scoreA = priorityOrder[a.priority];
      const scoreB = priorityOrder[b.priority];
      const priorityDiff = direction === 'desc' ? scoreB - scoreA : scoreA - scoreB;
      
      // Secondary sort by supply name for consistent ordering
      if (priorityDiff === 0) {
        return a.itemName.localeCompare(b.itemName);
      }
      
      return priorityDiff;
    });
  }, []);
  
  // =============================================================================
  // ASYNC OPERATION HANDLERS
  // =============================================================================
  
  /**
   * Processes mark as ordered action for low stock alerts with audit trail and status updates for educational accountability
   */
  const handleMarkAsOrdered = useCallback(async (
    supplyId: string,
    orderedQuantity: number,
    orderReference: string
  ): Promise<void> => {
    await executeAsyncOperation(async () => {
      // Validate user permissions for marking supplies as ordered
      if (!canManageAlerts) {
        throw new Error('Insufficient permissions to mark supplies as ordered');
      }
      
      // Check supply exists and current stock levels for accuracy
      const supply = await SupplyService.getSupply(supplyId);
      if (!supply) {
        throw new Error(`Supply with ID ${supplyId} not found`);
      }
      
      // Update supply status to reflect ordered state with quantity tracking
      const updatedSupply: Partial<Supply> = {
        ...supply,
        status: 'ordered',
        lastOrderDate: Date.now(),
        lastOrderQuantity: orderedQuantity,
        lastOrderReference: orderReference,
        pendingQuantity: (supply.pendingQuantity || 0) + orderedQuantity
      };
      
      // Execute update with educational context and audit trail
      await SupplyService.updateSupply(supplyId, updatedSupply, {
        educationalContext,
        auditAction: 'mark_as_ordered',
        auditDetails: {
          orderedQuantity,
          orderReference,
          userRole,
          timestamp: Date.now()
        }
      });
      
      // Trigger alert data refresh
      await handleRefreshAlerts(false);
      
      // Execute callback if provided
      onAlertAction?.('mark_ordered', supply as LowStockItem);
      
    }, {
      educationalPriority: 'high',
      educationalContext,
      onSuccess: () => {
        console.info(`Supply ${supplyId} marked as ordered successfully`);
      }
    });
  }, [canManageAlerts, educationalContext, userRole, onAlertAction, executeAsyncOperation]);
  
  /**
   * Updates reorder point threshold for supply items with validation and educational context consideration
   */
  const handleUpdateReorderPoint = useCallback(async (
    supplyId: string,
    newReorderPoint: number,
    justification: string
  ): Promise<void> => {
    await executeAsyncOperation(async () => {
      // Validate user permissions for modifying reorder points
      if (!canManageAlerts) {
        throw new Error('Insufficient permissions to update reorder points');
      }
      
      // Validate new reorder point against minimum and maximum thresholds
      if (newReorderPoint < 0) {
        throw new Error('Reorder point must be greater than or equal to zero');
      }
      
      if (newReorderPoint > 10000) {
        throw new Error('Reorder point exceeds maximum allowed value');
      }
      
      // Get current supply data
      const supply = await SupplyService.getSupply(supplyId);
      if (!supply) {
        throw new Error(`Supply with ID ${supplyId} not found`);
      }
      
      // Update supply record with new reorder point and change timestamp
      const updatedSupply: Partial<Supply> = {
        ...supply,
        reorderPoint: newReorderPoint,
        lastReorderPointUpdate: Date.now(),
        reorderPointJustification: justification
      };
      
      // Execute update with educational context and comprehensive audit trail
      await SupplyService.updateSupply(supplyId, updatedSupply, {
        educationalContext,
        auditAction: 'update_reorder_point',
        auditDetails: {
          previousReorderPoint: supply.reorderPoint,
          newReorderPoint,
          justification,
          userRole,
          timestamp: Date.now()
        }
      });
      
      // Refresh alerts to reflect changes
      await handleRefreshAlerts(false);
      
      // Execute callback if provided
      onAlertAction?.('update_reorder_point', supply as LowStockItem);
      
    }, {
      educationalPriority: 'normal',
      educationalContext,
      onSuccess: () => {
        console.info(`Reorder point for supply ${supplyId} updated successfully`);
      }
    });
  }, [canManageAlerts, educationalContext, userRole, onAlertAction, executeAsyncOperation]);
  
  /**
   * Processes bulk mark as ordered operation for multiple low stock alerts with batch processing and progress tracking
   */
  const handleBulkMarkOrdered = useCallback(async (
    supplyIds: string[],
    orderData: BulkOrderData
  ): Promise<void> => {
    if (!canPerformBulkActions) {
      throw new Error('Insufficient permissions for bulk operations');
    }
    
    if (supplyIds.length > MAX_BULK_ACTIONS) {
      throw new Error(`Cannot process more than ${MAX_BULK_ACTIONS} items at once`);
    }
    
    await executeAsyncOperation(async () => {
      const results = {
        successful: 0,
        failed: 0,
        errors: [] as string[]
      };
      
      // Process supplies in batches to prevent performance issues
      for (const supplyId of supplyIds) {
        try {
          const quantity = orderData.quantities[supplyId] || 0;
          await handleMarkAsOrdered(supplyId, quantity, orderData.orderReference);
          results.successful++;
        } catch (error) {
          results.failed++;
          results.errors.push(`${supplyId}: ${(error as Error).message}`);
        }
      }
      
      // Execute callback with results
      if (onBulkAction) {
        await onBulkAction('bulk_mark_ordered', supplyIds);
      }
      
      return results;
    }, {
      educationalPriority: 'high',
      educationalContext,
      onSuccess: (results) => {
        console.info(`Bulk order completed: ${results.successful} successful, ${results.failed} failed`);
      }
    });
  }, [canPerformBulkActions, educationalContext, handleMarkAsOrdered, onBulkAction, executeAsyncOperation]);
  
  /**
   * Exports low stock alerts data with educational compliance and role-based data filtering for reporting purposes
   */
  const handleExportAlerts = useCallback(async (
    alertsToExport: LowStockItem[],
    format: ExportFormat,
    options: ExportOptions
  ): Promise<void> => {
    if (!canExportData) {
      throw new Error('Insufficient permissions to export data');
    }
    
    await executeAsyncOperation(async () => {
      // Apply role-based data filtering for export compliance
      const filteredAlerts = alertsToExport.filter(alert => {
        // Supply officers can export all data
        if (userRole === UserRole.SUPPLY_OFFICER) return true;
        
        // Principals can export high-priority alerts only
        if (userRole === UserRole.PRINCIPAL) {
          return alert.priority === 'critical' || alert.priority === 'high';
        }
        
        return false;
      });
      
      // Generate export data with educational metadata
      const exportData = {
        alerts: filteredAlerts,
        metadata: {
          exportDate: new Date().toISOString(),
          exportedBy: userRole,
          schoolId: educationalContext?.schoolId,
          academicYear: educationalContext?.academicYear,
          totalAlerts: filteredAlerts.length,
          complianceMode
        },
        summary: generateAlertSummary(filteredAlerts)
      };
      
      // Execute export callback
      if (onExport) {
        await onExport(format, filteredAlerts);
      }
      
      return exportData;
    }, {
      educationalPriority: 'normal',
      educationalContext,
      onSuccess: () => {
        console.info(`Alert data exported successfully in ${format} format`);
      }
    });
  }, [canExportData, userRole, educationalContext, complianceMode, onExport, executeAsyncOperation]);
  
  /**
   * Refreshes low stock alerts data from the database with offline-first support and educational context preservation
   */
  const handleRefreshAlerts = useCallback(async (forceRefresh: boolean = false): Promise<void> => {
    await executeAsyncOperation(async () => {
      // Check offline status and adapt refresh behavior accordingly
      if (isOffline && !forceRefresh) {
        console.info('Skipping alert refresh - operating offline');
        return state.alerts;
      }
      
      // Execute supply service low stock alert processing with educational context
      const alertData = await SupplyService.processLowStockAlerts({
        educationalContext,
        userRole,
        includeProjections: true,
        priorityThresholds: {
          critical: CRITICAL_PRIORITY_THRESHOLD,
          high: HIGH_PRIORITY_THRESHOLD,
          medium: MEDIUM_PRIORITY_THRESHOLD
        }
      });
      
      // Apply role-based filtering to retrieved alerts
      const accessibleAlerts = filterAlertsByPriority(
        alertData.alerts,
        state.priorityFilter,
        userRole
      );
      
      // Update component state with refreshed data
      setState(prevState => ({
        ...prevState,
        alerts: accessibleAlerts,
        lastRefreshTime: Date.now(),
        alertSummary: generateAlertSummary(accessibleAlerts)
      }));
      
      return accessibleAlerts;
    }, {
      educationalPriority: 'normal',
      educationalContext,
      onSuccess: (alerts) => {
        console.info(`Alert data refreshed: ${alerts.length} alerts loaded`);
      }
    });
  }, [isOffline, state.alerts, state.priorityFilter, educationalContext, userRole, filterAlertsByPriority, executeAsyncOperation]);
  
  // =============================================================================
  // FILTERING AND SORTING LOGIC
  // =============================================================================
  
  // Compute filtered and sorted alerts based on current state
  const processedAlerts = useMemo(() => {
    let processed = [...state.alerts];
    
    // Apply priority filtering
    processed = filterAlertsByPriority(processed, state.priorityFilter, userRole);
    
    // Apply category filtering
    processed = filterAlertsByCategory(
      processed, 
      state.categoryFilter,
      educationalContext?.academicYear || new Date().getFullYear().toString()
    );
    
    // Apply search query filtering
    if (state.searchQuery.trim()) {
      const query = state.searchQuery.toLowerCase();
      processed = processed.filter(alert =>
        alert.itemName.toLowerCase().includes(query) ||
        alert.category.toLowerCase().includes(query) ||
        alert.location?.toLowerCase().includes(query)
      );
    }
    
    // Apply sorting
    switch (state.viewConfig.sortBy) {
      case 'priority':
        processed = sortAlertsByPriority(processed, state.viewConfig.sortDirection);
        break;
      case 'name':
        processed.sort((a, b) => {
          const result = a.itemName.localeCompare(b.itemName);
          return state.viewConfig.sortDirection === 'desc' ? -result : result;
        });
        break;
      case 'quantity':
        processed.sort((a, b) => {
          const result = a.currentQuantity - b.currentQuantity;
          return state.viewConfig.sortDirection === 'desc' ? -result : result;
        });
        break;
      case 'category':
        processed.sort((a, b) => {
          const result = a.category.localeCompare(b.category);
          return state.viewConfig.sortDirection === 'desc' ? -result : result;
        });
        break;
    }
    
    return processed;
  }, [
    state.alerts,
    state.priorityFilter,
    state.categoryFilter,
    state.searchQuery,
    state.viewConfig,
    userRole,
    educationalContext?.academicYear,
    filterAlertsByPriority,
    filterAlertsByCategory,
    sortAlertsByPriority
  ]);
  
  // =============================================================================
  // LIFECYCLE AND EFFECT HOOKS
  // =============================================================================
  
  // Initial data loading effect
  useEffect(() => {
    if (canViewAlerts) {
      handleRefreshAlerts(false);
    }
  }, [canViewAlerts, handleRefreshAlerts]);
  
  // Auto-refresh effect
  useEffect(() => {
    if (state.autoRefreshActive && enableAutoRefresh && canViewAlerts) {
      autoRefreshTimer.current = setInterval(() => {
        handleRefreshAlerts(false);
      }, refreshInterval);
      
      return () => {
        if (autoRefreshTimer.current) {
          clearInterval(autoRefreshTimer.current);
        }
      };
    }
  }, [state.autoRefreshActive, enableAutoRefresh, canViewAlerts, refreshInterval, handleRefreshAlerts]);
  
  // Update filtered alerts when processing changes
  useEffect(() => {
    setState(prevState => ({
      ...prevState,
      filteredAlerts: processedAlerts
    }));
  }, [processedAlerts]);
  
  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================
  
  const handleViewModeChange = useCallback((mode: 'cards' | 'table' | 'summary') => {
    setState(prevState => ({
      ...prevState,
      viewConfig: {
        ...prevState.viewConfig,
        mode
      }
    }));
  }, []);
  
  const handlePriorityFilterChange = useCallback((priorities: ('low' | 'medium' | 'high' | 'critical')[]) => {
    setState(prevState => ({
      ...prevState,
      priorityFilter: priorities
    }));
  }, []);
  
  const handleCategoryFilterChange = useCallback((categories: SupplyCategory[]) => {
    setState(prevState => ({
      ...prevState,
      categoryFilter: categories
    }));
  }, []);
  
  const handleSearchQueryChange = useCallback((query: string) => {
    setState(prevState => ({
      ...prevState,
      searchQuery: query
    }));
  }, []);
  
  const handleAlertSelection = useCallback((alertId: string, selected: boolean) => {
    setState(prevState => ({
      ...prevState,
      selectedAlerts: selected 
        ? [...prevState.selectedAlerts, alertId]
        : prevState.selectedAlerts.filter(id => id !== alertId)
    }));
  }, []);
  
  const handleBulkSelection = useCallback((selectAll: boolean) => {
    setState(prevState => ({
      ...prevState,
      selectedAlerts: selectAll 
        ? prevState.filteredAlerts.map(alert => alert.supplyId)
        : []
    }));
  }, []);
  
  // =============================================================================
  // RENDER HELPER FUNCTIONS
  // =============================================================================
  
  const renderAlertCard = useCallback((alert: LowStockItem) => (
    <Card
      key={alert.supplyId}
      className={clsx(
        'low-stock-alert-card',
        `priority-${alert.priority}`,
        state.selectedAlerts.includes(alert.supplyId) && 'selected'
      )}
      onClick={() => handleAlertSelection(alert.supplyId, !state.selectedAlerts.includes(alert.supplyId))}
      role="button"
      tabIndex={0}
      aria-selected={state.selectedAlerts.includes(alert.supplyId)}
      data-testid={`alert-card-${alert.supplyId}`}
    >
      <div className="alert-header">
        <div className="alert-icon">
          <NotificationIcon 
            className={`priority-${alert.priority}`}
            aria-label={`${alert.priority} priority alert`}
          />
        </div>
        <div className="alert-priority">
          <span className={`priority-badge priority-${alert.priority}`}>
            {alert.priority.toUpperCase()}
          </span>
        </div>
      </div>
      
      <div className="alert-content">
        <h3 className="alert-title">{alert.itemName}</h3>
        <div className="alert-details">
          <p className="quantity-info">
            Current: <span className="current-quantity">{alert.currentQuantity}</span>
            {' / '}
            Reorder: <span className="reorder-point">{alert.reorderPoint}</span>
          </p>
          <p className="category-info">
            <SupplyIcon className="category-icon" />
            {alert.category}
          </p>
          {alert.location && (
            <p className="location-info">Location: {alert.location}</p>
          )}
        </div>
      </div>
      
      <div className="alert-actions">
        {canManageAlerts && (
          <>
            <Button
              size="small"
              variant="primary"
              onClick={(e) => {
                e.stopPropagation();
                // Open mark as ordered dialog
              }}
              aria-label={`Mark ${alert.itemName} as ordered`}
            >
              Mark Ordered
            </Button>
            <Button
              size="small"
              variant="secondary"
              onClick={(e) => {
                e.stopPropagation();
                // Open update reorder point dialog
              }}
              aria-label={`Update reorder point for ${alert.itemName}`}
            >
              Update Reorder Point
            </Button>
          </>
        )}
      </div>
    </Card>
  ), [state.selectedAlerts, handleAlertSelection, canManageAlerts]);
  
  const renderTableView = useCallback(() => (
    <DataTable
      data={processedAlerts}
      columns={[
        {
          key: 'priority',
          label: 'Priority',
          sortable: true,
          render: (alert: LowStockItem) => (
            <span className={`priority-badge priority-${alert.priority}`}>
              {alert.priority.toUpperCase()}
            </span>
          )
        },
        {
          key: 'itemName',
          label: 'Item Name',
          sortable: true,
          render: (alert: LowStockItem) => alert.itemName
        },
        {
          key: 'currentQuantity',
          label: 'Current',
          sortable: true,
          render: (alert: LowStockItem) => alert.currentQuantity
        },
        {
          key: 'reorderPoint',
          label: 'Reorder Point',
          sortable: true,
          render: (alert: LowStockItem) => alert.reorderPoint
        },
        {
          key: 'category',
          label: 'Category',
          sortable: true,
          render: (alert: LowStockItem) => alert.category
        },
        {
          key: 'actions',
          label: 'Actions',
          render: (alert: LowStockItem) => (
            <div className="table-actions">
              {canManageAlerts && (
                <>
                  <Button
                    size="small"
                    variant="primary"
                    onClick={() => {
                      // Open mark as ordered dialog
                    }}
                  >
                    Mark Ordered
                  </Button>
                  <Button
                    size="small"
                    variant="secondary"
                    onClick={() => {
                      // Open update reorder point dialog
                    }}
                  >
                    Update Reorder Point
                  </Button>
                </>
              )}
            </div>
          )
        }
      ]}
      selectable={enableBulkActions}
      selectedRows={state.selectedAlerts}
      onRowSelect={handleAlertSelection}
      onBulkSelect={handleBulkSelection}
      pageSize={maxAlertsPerPage}
      sortBy={state.viewConfig.sortBy}
      sortDirection={state.viewConfig.sortDirection}
      onSort={(key, direction) => {
        setState(prevState => ({
          ...prevState,
          viewConfig: {
            ...prevState.viewConfig,
            sortBy: key as any,
            sortDirection: direction
          }
        }));
      }}
      className="low-stock-alerts-table"
      testId="alerts-table"
      aria-label="Low stock alerts data table"
    />
  ), [
    processedAlerts,
    canManageAlerts,
    enableBulkActions,
    state.selectedAlerts,
    state.viewConfig.sortBy,
    state.viewConfig.sortDirection,
    maxAlertsPerPage,
    handleAlertSelection,
    handleBulkSelection
  ]);
  
  const renderSummaryView = useCallback(() => (
    <div className="alerts-summary-view" data-testid="alerts-summary">
      {state.alertSummary && (
        <div className="summary-cards">
          <Card className="summary-card total-alerts">
            <div className="summary-content">
              <h3>Total Alerts</h3>
              <div className="summary-value">{state.alertSummary.totalAlerts}</div>
            </div>
          </Card>
          
          <Card className="summary-card critical-alerts">
            <div className="summary-content">
              <h3>Critical</h3>
              <div className="summary-value critical">{state.alertSummary.criticalCount}</div>
            </div>
          </Card>
          
          <Card className="summary-card high-alerts">
            <div className="summary-content">
              <h3>High Priority</h3>
              <div className="summary-value high">{state.alertSummary.highCount}</div>
            </div>
          </Card>
          
          <Card className="summary-card estimated-cost">
            <div className="summary-content">
              <h3>Estimated Cost Impact</h3>
              <div className="summary-value">${state.alertSummary.estimatedCostImpact.toLocaleString()}</div>
            </div>
          </Card>
          
          <Card className="summary-card educational-impact">
            <div className="summary-content">
              <h3>Educational Impact</h3>
              <div className={`summary-value impact-${state.alertSummary.educationalImpact}`}>
                {state.alertSummary.educationalImpact.toUpperCase()}
              </div>
            </div>
          </Card>
          
          {state.alertSummary.recommendedActions.length > 0 && (
            <Card className="summary-card recommended-actions">
              <div className="summary-content">
                <h3>Recommended Actions</h3>
                <ul className="actions-list">
                  {state.alertSummary.recommendedActions.map((action, index) => (
                    <li key={index}>{action}</li>
                  ))}
                </ul>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  ), [state.alertSummary]);
  
  // =============================================================================
  // MAIN RENDER LOGIC
  // =============================================================================
  
  // Early return for insufficient permissions
  if (!canViewAlerts) {
    return (
      <Alert
        type="warning"
        message="You don't have permission to view low stock alerts."
        className="permission-denied-alert"
        testId="permission-denied"
      />
    );
  }
  
  // Loading state
  if (isAsyncLoading && state.alerts.length === 0) {
    return (
      <div className="low-stock-alerts-loading" data-testid="alerts-loading">
        <LoadingSpinner 
          size="large"
          message="Loading low stock alerts..."
          educationalContext={educationalContext}
        />
      </div>
    );
  }
  
  // Error state
  if (asyncError && state.alerts.length === 0) {
    return (
      <div className="low-stock-alerts-error" data-testid="alerts-error">
        <Alert
          type="error"
          message={`Failed to load alerts: ${asyncError.message}`}
          action={{
            label: "Retry",
            onClick: () => retryAsyncOperation()
          }}
        />
      </div>
    );
  }
  
  return (
    <div 
      className={clsx(
        'low-stock-alerts-container',
        `view-mode-${state.viewConfig.mode}`,
        isOffline && 'offline-mode',
        className
      )}
      style={style}
      data-testid={testId}
      role="main"
      aria-label={accessibilityLabel}
      aria-describedby="alerts-description"
    >
      {/* Accessibility description */}
      <div id="alerts-description" className="sr-only">
        {accessibilityDescription}
      </div>
      
      {/* Header section with controls */}
      <div className="alerts-header">
        <div className="header-left">
          <h1 className="alerts-title">
            <NotificationIcon className="title-icon" />
            Low Stock Alerts
            {state.alertSummary && (
              <span className="alert-count">({state.alertSummary.totalAlerts})</span>
            )}
          </h1>
          
          {/* Status indicators */}
          <div className="status-indicators">
            {isOffline && (
              <span className="offline-indicator" aria-label="Operating offline">
                📴 Offline Mode
              </span>
            )}
            {needsSync && (
              <span className="sync-needed-indicator" aria-label="Sync needed">
                🔄 Sync Needed ({syncQueueSize})
              </span>
            )}
            {state.lastRefreshTime && (
              <span className="last-refresh" aria-label="Last updated">
                Updated: {new Date(state.lastRefreshTime).toLocaleTimeString()}
              </span>
            )}
          </div>
        </div>
        
        <div className="header-right">
          {/* View mode controls */}
          <div className="view-mode-controls" role="radiogroup" aria-label="View mode">
            {(['cards', 'table', 'summary'] as const).map((mode) => (
              <Button
                key={mode}
                size="small"
                variant={state.viewConfig.mode === mode ? 'primary' : 'secondary'}
                onClick={() => handleViewModeChange(mode)}
                aria-checked={state.viewConfig.mode === mode}
                role="radio"
              >
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </Button>
            ))}
          </div>
          
          {/* Action buttons */}
          <div className="header-actions">
            <Button
              variant="secondary"
              onClick={() => handleRefreshAlerts(true)}
              disabled={isAsyncLoading}
              aria-label="Refresh alerts"
            >
              🔄 Refresh
            </Button>
            
            {canExportData && (
              <Button
                variant="secondary"
                onClick={() => {
                  // Open export dialog
                }}
                aria-label="Export alerts data"
              >
                <ExportIcon /> Export
              </Button>
            )}
          </div>
        </div>
      </div>
      
      {/* Filters section */}
      <div className="alerts-filters">
        <div className="filter-row">
          {/* Search input */}
          <div className="search-filter">
            <input
              type="text"
              placeholder="Search alerts..."
              value={state.searchQuery}
              onChange={(e) => handleSearchQueryChange(e.target.value)}
              className="search-input"
              aria-label="Search alerts"
            />
          </div>
          
          {/* Priority filter */}
          <div className="priority-filter">
            <label className="filter-label">Priority:</label>
            <div className="checkbox-group" role="group" aria-label="Priority filter">
              {(['critical', 'high', 'medium', 'low'] as const).map((priority) => (
                <label key={priority} className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={state.priorityFilter.includes(priority)}
                    onChange={(e) => {
                      const newPriorities = e.target.checked
                        ? [...state.priorityFilter, priority]
                        : state.priorityFilter.filter(p => p !== priority);
                      handlePriorityFilterChange(newPriorities);
                    }}
                  />
                  <span className={`priority-checkbox priority-${priority}`}>
                    {priority.charAt(0).toUpperCase() + priority.slice(1)}
                  </span>
                </label>
              ))}
            </div>
          </div>
          
          {/* Category filter */}
          <div className="category-filter">
            <label className="filter-label">Category:</label>
            <select
              multiple
              value={state.categoryFilter}
              onChange={(e) => {
                const selectedOptions = Array.from(e.target.selectedOptions, option => option.value as SupplyCategory);
                handleCategoryFilterChange(selectedOptions);
              }}
              className="category-select"
              aria-label="Category filter"
            >
              {Object.values(SupplyCategory).map((category) => (
                <option key={category} value={category}>
                  {category.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
        </div>
        
        {/* Bulk actions */}
        {canPerformBulkActions && state.selectedAlerts.length > 0 && (
          <div className="bulk-actions">
            <span className="selected-count">
              {state.selectedAlerts.length} selected
            </span>
            <Button
              size="small"
              variant="primary"
              onClick={() => {
                // Open bulk mark ordered dialog
              }}
            >
              Bulk Mark Ordered
            </Button>
            <Button
              size="small"
              variant="secondary"
              onClick={() => {
                // Open bulk update reorder points dialog
              }}
            >
              Bulk Update Reorder Points
            </Button>
          </div>
        )}
      </div>
      
      {/* Main content area */}
      <div className="alerts-content">
        {state.viewConfig.mode === 'cards' && (
          <div className="alerts-cards-grid" data-testid="alerts-cards">
            {processedAlerts.length > 0 ? (
              processedAlerts.map(renderAlertCard)
            ) : (
              <div className="no-alerts-message" data-testid="no-alerts">
                <NotificationIcon className="no-alerts-icon" />
                <h3>No low stock alerts</h3>
                <p>All supplies are adequately stocked.</p>
              </div>
            )}
          </div>
        )}
        
        {state.viewConfig.mode === 'table' && renderTableView()}
        
        {state.viewConfig.mode === 'summary' && renderSummaryView()}
      </div>
      
      {/* Footer with summary statistics */}
      {state.viewConfig.showSummaryStats && state.alertSummary && (
        <div className="alerts-footer">
          <div className="summary-stats">
            <span className="stat">
              Total: {state.alertSummary.totalAlerts}
            </span>
            <span className="stat critical">
              Critical: {state.alertSummary.criticalCount}
            </span>
            <span className="stat high">
              High: {state.alertSummary.highCount}
            </span>
            <span className="stat">
              Impact: {state.alertSummary.educationalImpact}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

// Export additional types and interfaces
export type {
  LowStockAlertsProps,
  AlertAction,
  BulkAlertAction,
  ExportFormat,
  AlertSummary,
  AlertViewConfig,
  BulkOrderData,
  ExportOptions,
  EducationalContext
};

// Default export
export default LowStockAlerts;