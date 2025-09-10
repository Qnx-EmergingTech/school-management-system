/**
 * Comprehensive Facility Listing and Management Component for School Management System PWA
 * 
 * Advanced React component providing tabular and card-based views of educational infrastructure
 * with filtering, sorting, search capabilities, and offline-first operations. Implements 
 * role-based access control, FERPA compliance, photo documentation integration, condition 
 * assessment tracking, and maintenance scheduling with responsive design optimized for tablets 
 * and mobile devices used in educational environments.
 * 
 * Features:
 * - Multiple view modes (table, cards, compact) with responsive design
 * - Advanced filtering and search with educational context awareness
 * - Role-based access control with FERPA compliance validation
 * - Offline-first operations with background synchronization
 * - Bulk operations with permission validation and audit logging
 * - Export functionality (CSV, PDF) with educational data formatting
 * - Real-time condition assessment tracking with photo documentation
 * - Mobile-optimized interface for on-site facility inspections
 * - Comprehensive audit trail for educational compliance
 * 
 * @fileoverview Comprehensive facility listing component for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, Educational Data Privacy Standards
 * @offline-first Supports 30-day offline operation with sync coordination
 * @responsive Mobile-first design for educational staff workflows
 */

// External React imports for component functionality and hooks
import React, { 
  useState,        // ^18.0.0 - Component state management for facility data and UI state
  useEffect,       // ^18.0.0 - Lifecycle management for data loading and cleanup
  useCallback,     // ^18.0.0 - Memoized callbacks for performance optimization
  useMemo,         // ^18.0.0 - Memoized values for expensive calculations
  useRef           // ^18.0.0 - References for DOM elements and values
} from 'react';

// External utility for conditional CSS class composition
import clsx from 'clsx'; // ^2.0.0 - Conditional CSS class composition for responsive facility list styling

// Internal component imports for advanced UI functionality
import { DataTable, Column, TableAction } from '../common/Tables/DataTable';
import { FilterBar, FilterBarProps } from '../common/Tables/FilterBar';
import { Card } from '../common/Cards/Card';
import { FloatingActionButton } from '../common/Buttons/FloatingActionButton';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Alert } from '../common/Notifications/Alert';

// Internal service imports for data management and offline operations
import { 
  getAllFacilities,
  searchFacilities,
  updateFacility,
  deleteFacility,
  getFacilitySummary
} from '../../services/database/infrastructureService';

// Internal hook imports for PWA functionality and educational context
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { usePermissions } from '../../hooks/usePermissions';
import { useDebounce } from '../../hooks/useDebounce';

// Internal type imports for facility data management
import {
  Infrastructure,
  FacilityType,
  FacilityCondition,
  FacilityStatus,
  FacilityFilter,
  FacilitySummary
} from '../../types/infrastructure';

// Internal utility imports for date formatting and data export
import { formatDate, getRelativeTime } from '../../utils/dateTime';
import { exportToCSV, exportToPDF } from '../../utils/exportData';

// =============================================================================
// GLOBAL CONSTANTS FOR FACILITY LIST CONFIGURATION
// =============================================================================

/** Default number of facilities per page for optimal performance */
const FACILITY_LIST_PAGE_SIZE = 25;

/** Debounce delay for facility search input optimization */
const FACILITY_SEARCH_DEBOUNCE_MS = 300;

/** Minimum card width in pixels for responsive grid layout */
const FACILITY_CARD_MIN_WIDTH = 280;

/** Batch size for facility data export operations */
const FACILITY_EXPORT_BATCH_SIZE = 100;

/** Color mapping for facility conditions in hex format */
const FACILITY_CONDITION_COLORS = {
  [FacilityCondition.POOR]: '#f44336',
  [FacilityCondition.FAIR]: '#ff9800', 
  [FacilityCondition.GOOD]: '#4caf50',
  [FacilityCondition.VERY_GOOD]: '#2196f3',
  [FacilityCondition.EXCELLENT]: '#9c27b0'
};

// =============================================================================
// TYPE DEFINITIONS FOR COMPONENT INTERFACE
// =============================================================================

/**
 * View mode options for facility list display customization
 */
export type ViewMode = 'table' | 'cards' | 'compact';

/**
 * Export format options for facility data export
 */
export type ExportFormat = 'csv' | 'pdf' | 'excel';

/**
 * Bulk operation result interface for tracking success/failure counts
 */
export interface BulkOperationResult {
  /** Overall operation success status */
  success: boolean;
  /** Number of successful operations */
  successCount: number;
  /** Number of failed operations */
  failureCount: number;
  /** Array of error messages encountered */
  errors: string[];
  /** Array of processed facility IDs */
  processedIds: string[];
}

/**
 * Facility metrics interface for dashboard and summary displays
 */
export interface FacilityMetrics {
  /** Total number of facilities */
  totalFacilities: number;
  /** Facilities grouped by type with counts */
  facilitiesByType: Record<FacilityType, number>;
  /** Condition distribution across all facilities */
  conditionDistribution: Record<FacilityCondition, number>;
  /** Number of facilities with overdue maintenance */
  maintenanceOverdue: number;
  /** Number of facilities with overdue inspections */
  inspectionsDue: number;
  /** Overall facility utilization rate percentage */
  utilizationRate: number;
  /** Average condition score across all facilities */
  averageCondition: number;
}

/**
 * Comprehensive props interface for FacilityList component
 */
export interface FacilityListProps {
  /** Display mode for facility list (table, cards, compact) */
  viewMode?: ViewMode;
  /** Whether to show the filter bar interface */
  showFilters?: boolean;
  /** Whether to show the search functionality */
  showSearch?: boolean;
  /** Whether to show export functionality */
  showExport?: boolean;
  /** Initial filter configuration for facility display */
  initialFilters?: FacilityFilter;
  /** Callback function when a facility is selected */
  onFacilitySelect?: (facility: Infrastructure) => void;
  /** Callback function for bulk operations on facilities */
  onBulkAction?: (action: string, facilities: Infrastructure[]) => void;
  /** Additional CSS class names for styling customization */
  className?: string;
  /** Maximum height for the facility list container */
  maxHeight?: string;
  /** Enable offline mode functionality for PWA */
  enableOfflineMode?: boolean;
  /** Whether to show the add facility floating action button */
  showAddButton?: boolean;
  /** Enable FERPA compliance mode for educational data protection */
  complianceMode?: boolean;
}

// =============================================================================
// MAIN FACILITY LIST COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive facility listing component with educational context, offline support,
 * role-based access control, and advanced facility management capabilities
 */
export const FacilityList: React.FC<FacilityListProps> = ({
  viewMode = 'table',
  showFilters = true,
  showSearch = true,
  showExport = true,
  initialFilters,
  onFacilitySelect,
  onBulkAction,
  className,
  maxHeight = '600px',
  enableOfflineMode = true,
  showAddButton = true,
  complianceMode = true
}) => {
  // =============================================================================
  // HOOK USAGE AND STATE MANAGEMENT
  // =============================================================================

  // PWA offline status management for facility operations
  const { isOffline, isSyncing, lastSyncTime, canOperate } = useOfflineStatus();
  
  // Educational RBAC system for facility access control
  const { checkPermission, hasRole, validateCompliance } = usePermissions();
  
  // Component state management for facility data and UI state
  const [facilities, setFacilities] = useState<Infrastructure[]>([]);
  const [filteredFacilities, setFilteredFacilities] = useState<Infrastructure[]>([]);
  const [selectedFacilities, setSelectedFacilities] = useState<Infrastructure[]>([]);
  const [currentFilters, setCurrentFilters] = useState<FacilityFilter>(initialFilters || {} as FacilityFilter);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [facilityMetrics, setFacilityMetrics] = useState<FacilityMetrics | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);

  // Refs for performance tracking and DOM management
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listContainerRef = useRef<HTMLDivElement>(null);

  // Debounced search functionality for optimized performance
  const debouncedSearchTerm = useDebounce(searchTerm, {
    delay: FACILITY_SEARCH_DEBOUNCE_MS,
    educationalPriority: 'medium',
    performanceTracking: true
  }).debouncedValue;

  // =============================================================================
  // PERMISSION VALIDATION AND ROLE-BASED UI LOGIC
  // =============================================================================

  // Check user permissions for facility management operations
  const canCreateFacility = useMemo(() => 
    checkPermission('infrastructure', 'CREATE'), [checkPermission]
  );
  const canEditFacility = useMemo(() => 
    checkPermission('infrastructure', 'UPDATE'), [checkPermission]
  );
  const canDeleteFacility = useMemo(() => 
    checkPermission('infrastructure', 'DELETE'), [checkPermission]
  );
  const canExportFacilities = useMemo(() => 
    checkPermission('infrastructure', 'EXPORT'), [checkPermission]
  );

  // Role-based feature availability
  const isAdministrator = useMemo(() => 
    hasRole('PRINCIPAL') || hasRole('DISTRICT_ADMIN'), [hasRole]
  );
  const isSupplyOfficer = useMemo(() => 
    hasRole('SUPPLY_OFFICER'), [hasRole]
  );

  // =============================================================================
  // FACILITY DATA MANAGEMENT FUNCTIONS
  // =============================================================================

  /**
   * Load facility data with pagination, caching, offline support, and educational context filtering
   */
  const loadFacilities = useCallback(async (page: number = 1, refresh: boolean = false): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      // Check offline status and determine data loading strategy
      if (!canOperate && !enableOfflineMode) {
        throw new Error('Cannot load facilities while offline. Please check your connection.');
      }

      // Load facilities using service with pagination and role-based filtering
      const facilitiesResult = await getAllFacilities({
        page,
        limit: FACILITY_LIST_PAGE_SIZE,
        includePhotos: true,
        includeConditionAssessments: true,
        enableOfflineMode,
        complianceMode,
        userRole: isAdministrator ? 'ADMIN' : isSupplyOfficer ? 'SUPPLY_OFFICER' : 'READ_ONLY'
      });

      if (facilitiesResult.success && facilitiesResult.data) {
        // Update facility list state with loaded data
        setFacilities(facilitiesResult.data);
        setFilteredFacilities(facilitiesResult.data);

        // Load facility summary metrics for dashboard display
        const summaryResult = await getFacilitySummary({
          includeMetrics: true,
          userRole: isAdministrator ? 'ADMIN' : 'READ_ONLY'
        });

        if (summaryResult.success && summaryResult.data) {
          setFacilityMetrics(calculateFacilityMetrics(facilitiesResult.data));
        }
      } else {
        throw new Error(facilitiesResult.message || 'Failed to load facilities');
      }
    } catch (loadError) {
      const errorMessage = `Failed to load facilities: ${loadError instanceof Error ? loadError.message : 'Unknown error'}`;
      setError(errorMessage);
      console.error('Facility loading error:', loadError);
    } finally {
      setIsLoading(false);
    }
  }, [canOperate, enableOfflineMode, complianceMode, isAdministrator, isSupplyOfficer]);

  /**
   * Handle facility search with debouncing, offline support, and educational context validation
   */
  const handleFacilitySearch = useCallback(async (searchTerm: string): Promise<void> => {
    if (!searchTerm.trim()) {
      setFilteredFacilities(facilities);
      return;
    }

    try {
      setIsLoading(true);

      // Execute search using service with role-based filtering
      const searchResult = await searchFacilities(searchTerm, {
        enableOfflineMode,
        complianceMode,
        includePhotos: false,
        limit: FACILITY_LIST_PAGE_SIZE,
        userRole: isAdministrator ? 'ADMIN' : 'READ_ONLY'
      });

      if (searchResult.success && searchResult.data) {
        setFilteredFacilities(searchResult.data);
        setCurrentPage(1); // Reset to first page on search
      } else {
        throw new Error('Search operation failed');
      }
    } catch (searchError) {
      console.error('Facility search error:', searchError);
      setError(`Search failed: ${searchError instanceof Error ? searchError.message : 'Unknown error'}`);
    } finally {
      setIsLoading(false);
    }
  }, [facilities, enableOfflineMode, complianceMode, isAdministrator]);

  /**
   * Handle filter changes with role-based validation and educational constraints
   */
  const handleFilterChange = useCallback(async (filters: FacilityFilter): Promise<void> => {
    setCurrentFilters(filters);
    setIsLoading(true);

    try {
      // Apply filters to facility data with educational compliance
      let filtered = [...facilities];

      // Filter by facility types
      if (filters.facilityTypes?.length > 0) {
        filtered = filtered.filter(facility => 
          filters.facilityTypes.includes(facility.facilityType)
        );
      }

      // Filter by condition ratings
      if (filters.conditions?.length > 0) {
        filtered = filtered.filter(facility => 
          filters.conditions.includes(facility.condition)
        );
      }

      // Filter by operational status
      if (filters.statuses?.length > 0) {
        filtered = filtered.filter(facility => 
          filters.statuses.includes(facility.status)
        );
      }

      // Filter by building names
      if (filters.buildings?.length > 0) {
        filtered = filtered.filter(facility => 
          filters.buildings.includes(facility.location.building)
        );
      }

      // Filter by capacity range
      if (filters.capacityRange) {
        filtered = filtered.filter(facility => {
          const capacity = facility.capacity?.maxOccupancy || 0;
          return capacity >= (filters.capacityRange?.min || 0) && 
                 capacity <= (filters.capacityRange?.max || Infinity);
        });
      }

      // Filter facilities with overdue maintenance
      if (filters.maintenanceOverdue) {
        const currentTime = Date.now();
        filtered = filtered.filter(facility => {
          const lastMaintenance = facility.maintenanceHistory?.slice(-1)[0]?.completedDate;
          const maintenanceInterval = 365 * 24 * 60 * 60 * 1000; // 1 year in milliseconds
          return !lastMaintenance || (currentTime - lastMaintenance) > maintenanceInterval;
        });
      }

      setFilteredFacilities(filtered);
      setCurrentPage(1); // Reset pagination on filter change
    } catch (filterError) {
      console.error('Filter application error:', filterError);
      setError('Failed to apply filters');
    } finally {
      setIsLoading(false);
    }
  }, [facilities]);

  /**
   * Handle facility selection with permission validation and navigation routing
   */
  const handleFacilitySelect = useCallback(async (
    facility: Infrastructure, 
    event: React.MouseEvent
  ): Promise<void> => {
    try {
      // Validate user permissions for facility access
      const hasAccess = checkPermission('infrastructure', 'READ', {
        schoolId: facility.location.address.city, // Use city as school context
        facilityId: facility.facilityId
      });

      if (!hasAccess) {
        setError('Insufficient permissions to access this facility');
        return;
      }

      // Log facility access for FERPA compliance
      if (complianceMode) {
        const complianceResult = validateCompliance({
          dataType: 'infrastructure',
          accessPurpose: 'facility_management',
          studentAge: null,
          requiresFERPA: false,
          requiresCOPPA: false
        });

        if (!complianceResult.isCompliant) {
          setError('Access denied due to compliance restrictions');
          return;
        }
      }

      // Execute callback or default navigation
      if (onFacilitySelect) {
        onFacilitySelect(facility);
      } else {
        // Default behavior - could navigate to facility detail view
        console.log('Selected facility:', facility.facilityName);
      }
    } catch (error) {
      console.error('Facility selection error:', error);
      setError('Failed to access facility details');
    }
  }, [checkPermission, complianceMode, validateCompliance, onFacilitySelect]);

  /**
   * Execute bulk operations with permission validation and transaction management
   */
  const handleBulkActions = useCallback(async (
    action: string, 
    selectedIds: string[], 
    actionData?: any
  ): Promise<BulkOperationResult> => {
    try {
      // Validate user permissions for bulk operations
      const hasBulkPermission = checkPermission('infrastructure', action.toUpperCase() as any);
      if (!hasBulkPermission) {
        throw new Error('Insufficient permissions for bulk operations');
      }

      let successCount = 0;
      let failureCount = 0;
      const errors: string[] = [];
      const processedIds: string[] = [];

      // Process each selected facility
      for (const facilityId of selectedIds) {
        try {
          const facility = facilities.find(f => f.facilityId === facilityId);
          if (!facility) {
            errors.push(`Facility not found: ${facilityId}`);
            failureCount++;
            continue;
          }

          switch (action) {
            case 'update':
              const updateResult = await updateFacility(facilityId, actionData, {
                enableOfflineMode,
                validatePermissions: true,
                auditChanges: true
              });
              if (updateResult.success) {
                successCount++;
                processedIds.push(facilityId);
              } else {
                errors.push(`Update failed for ${facility.facilityName}`);
                failureCount++;
              }
              break;

            case 'delete':
              if (!canDeleteFacility) {
                errors.push(`Delete permission denied for ${facility.facilityName}`);
                failureCount++;
                continue;
              }
              const deleteResult = await deleteFacility(facilityId, {
                enableOfflineMode,
                validatePermissions: true,
                auditDeletion: true
              });
              if (deleteResult.success) {
                successCount++;
                processedIds.push(facilityId);
              } else {
                errors.push(`Delete failed for ${facility.facilityName}`);
                failureCount++;
              }
              break;

            case 'export':
              // Export handled separately
              successCount++;
              processedIds.push(facilityId);
              break;

            default:
              errors.push(`Unknown action: ${action}`);
              failureCount++;
          }
        } catch (actionError) {
          errors.push(`Action failed: ${actionError instanceof Error ? actionError.message : 'Unknown error'}`);
          failureCount++;
        }
      }

      // Refresh facility list after bulk operations
      if (successCount > 0) {
        await loadFacilities(currentPage, true);
      }

      const result: BulkOperationResult = {
        success: successCount > 0,
        successCount,
        failureCount,
        errors,
        processedIds
      };

      // Execute callback if provided
      if (onBulkAction) {
        onBulkAction(action, selectedFacilities);
      }

      return result;
    } catch (error) {
      return {
        success: false,
        successCount: 0,
        failureCount: selectedIds.length,
        errors: [`Bulk operation failed: ${error instanceof Error ? error.message : 'Unknown error'}`],
        processedIds: []
      };
    }
  }, [
    checkPermission,
    facilities,
    canDeleteFacility,
    enableOfflineMode,
    loadFacilities,
    currentPage,
    selectedFacilities,
    onBulkAction
  ]);

  /**
   * Export facility data with role-based filtering and educational compliance
   */
  const handleExportFacilities = useCallback(async (
    format: ExportFormat, 
    facilities: Infrastructure[]
  ): Promise<void> => {
    try {
      // Validate export permissions
      if (!canExportFacilities) {
        throw new Error('Insufficient permissions to export facility data');
      }

      setIsLoading(true);

      // Apply role-based data filtering
      const exportData = facilities.map(facility => ({
        ...facility,
        // Remove sensitive data for non-administrators
        auditTrail: isAdministrator ? facility.auditTrail : [],
        metadata: isAdministrator ? facility.metadata : { ...facility.metadata, customFields: {} }
      }));

      // Generate export file
      let exportBlob: Blob;
      let filename: string;

      switch (format) {
        case 'csv':
          const csvData = await exportToCSV(exportData, {
            includePhotos: false,
            includeAuditTrail: isAdministrator,
            complianceMode
          });
          exportBlob = new Blob([csvData], { type: 'text/csv' });
          filename = `facilities_export_${formatDate(new Date(), 'en-US', { 
            year: 'numeric', 
            month: '2-digit', 
            day: '2-digit' 
          }).replace(/\//g, '-')}.csv`;
          break;

        case 'pdf':
          const pdfData = await exportToPDF(exportData, {
            title: 'Facility Report',
            includePhotos: true,
            includeMetrics: true,
            complianceMode
          });
          exportBlob = new Blob([pdfData], { type: 'application/pdf' });
          filename = `facilities_report_${formatDate(new Date(), 'en-US', { 
            year: 'numeric', 
            month: '2-digit', 
            day: '2-digit' 
          }).replace(/\//g, '-')}.pdf`;
          break;

        default:
          throw new Error(`Unsupported export format: ${format}`);
      }

      // Trigger download
      const url = URL.createObjectURL(exportBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);

    } catch (exportError) {
      console.error('Export error:', exportError);
      setError(`Export failed: ${exportError instanceof Error ? exportError.message : 'Unknown error'}`);
    } finally {
      setIsLoading(false);
    }
  }, [canExportFacilities, isAdministrator, complianceMode]);

  // =============================================================================
  // UTILITY FUNCTIONS FOR DATA PROCESSING
  // =============================================================================

  /**
   * Generate dynamic table columns based on user role and view mode
   */
  const generateFacilityColumns = useMemo((): Column[] => {
    const baseColumns: Column[] = [
      {
        id: 'facilityName',
        label: 'Facility Name',
        sortable: true,
        render: (facility: Infrastructure) => (
          <div className="flex items-center space-x-2">
            <span className="font-medium text-gray-900">{facility.facilityName}</span>
            {facility.facilityCode && (
              <span className="text-sm text-gray-500">({facility.facilityCode})</span>
            )}
          </div>
        )
      },
      {
        id: 'facilityType',
        label: 'Type',
        sortable: true,
        render: (facility: Infrastructure) => (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            {facility.facilityType.replace('_', ' ')}
          </span>
        )
      },
      {
        id: 'condition',
        label: 'Condition',
        sortable: true,
        render: (facility: Infrastructure) => (
          <div className="flex items-center">
            <div 
              className="w-3 h-3 rounded-full mr-2"
              style={{ backgroundColor: FACILITY_CONDITION_COLORS[facility.condition] }}
            />
            <span className="text-sm">{FacilityCondition[facility.condition]}</span>
          </div>
        )
      },
      {
        id: 'location',
        label: 'Location',
        sortable: true,
        render: (facility: Infrastructure) => (
          <div className="text-sm">
            <div className="font-medium">{facility.location.building}</div>
            {facility.location.floor && (
              <div className="text-gray-500">Floor {facility.location.floor}</div>
            )}
          </div>
        )
      }
    ];

    // Add capacity column if user has appropriate permissions
    if (isAdministrator || isSupplyOfficer) {
      baseColumns.push({
        id: 'capacity',
        label: 'Capacity',
        sortable: true,
        render: (facility: Infrastructure) => (
          <span className="text-sm">
            {facility.capacity?.maxOccupancy || 'N/A'}
          </span>
        )
      });
    }

    // Add status column for administrators
    if (isAdministrator) {
      baseColumns.push({
        id: 'status',
        label: 'Status',
        sortable: true,
        render: (facility: Infrastructure) => (
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
            facility.status === FacilityStatus.ACTIVE ? 'bg-green-100 text-green-800' :
            facility.status === FacilityStatus.UNDER_MAINTENANCE ? 'bg-yellow-100 text-yellow-800' :
            'bg-red-100 text-red-800'
          }`}>
            {facility.status.replace('_', ' ')}
          </span>
        )
      });
    }

    // Add last updated column
    baseColumns.push({
      id: 'updatedAt',
      label: 'Last Updated',
      sortable: true,
      render: (facility: Infrastructure) => (
        <span className="text-sm text-gray-500">
          {getRelativeTime(facility.updatedAt)}
        </span>
      )
    });

    return baseColumns;
  }, [isAdministrator, isSupplyOfficer]);

  /**
   * Calculate facility metrics for dashboard display
   */
  const calculateFacilityMetrics = useMemo(() => (facilities: Infrastructure[]): FacilityMetrics => {
    const totalFacilities = facilities.length;
    
    // Calculate facilities by type
    const facilitiesByType = facilities.reduce((acc, facility) => {
      acc[facility.facilityType] = (acc[facility.facilityType] || 0) + 1;
      return acc;
    }, {} as Record<FacilityType, number>);

    // Calculate condition distribution
    const conditionDistribution = facilities.reduce((acc, facility) => {
      acc[facility.condition] = (acc[facility.condition] || 0) + 1;
      return acc;
    }, {} as Record<FacilityCondition, number>);

    // Calculate maintenance overdue count
    const currentTime = Date.now();
    const maintenanceInterval = 365 * 24 * 60 * 60 * 1000; // 1 year
    const maintenanceOverdue = facilities.filter(facility => {
      const lastMaintenance = facility.maintenanceHistory?.slice(-1)[0]?.completedDate;
      return !lastMaintenance || (currentTime - lastMaintenance) > maintenanceInterval;
    }).length;

    // Calculate inspections due count
    const inspectionsDue = facilities.filter(facility => {
      const lastInspection = facility.inspectionHistory?.slice(-1)[0]?.inspectionDate;
      return !lastInspection || (currentTime - lastInspection) > maintenanceInterval;
    }).length;

    // Calculate utilization rate
    const totalCapacity = facilities.reduce((sum, facility) => 
      sum + (facility.capacity?.maxOccupancy || 0), 0
    );
    const totalOccupancy = facilities.reduce((sum, facility) => 
      sum + (facility.capacity?.currentOccupancy || 0), 0
    );
    const utilizationRate = totalCapacity > 0 ? (totalOccupancy / totalCapacity) * 100 : 0;

    // Calculate average condition
    const totalConditionScore = facilities.reduce((sum, facility) => sum + facility.condition, 0);
    const averageCondition = totalFacilities > 0 ? totalConditionScore / totalFacilities : 0;

    return {
      totalFacilities,
      facilitiesByType,
      conditionDistribution,
      maintenanceOverdue,
      inspectionsDue,
      utilizationRate,
      averageCondition
    };
  }, []);

  // =============================================================================
  // EFFECT HOOKS FOR COMPONENT LIFECYCLE
  // =============================================================================

  // Initial data loading
  useEffect(() => {
    loadFacilities(1, false);
  }, [loadFacilities]);

  // Handle debounced search
  useEffect(() => {
    if (debouncedSearchTerm) {
      handleFacilitySearch(debouncedSearchTerm);
    } else {
      setFilteredFacilities(facilities);
    }
  }, [debouncedSearchTerm, handleFacilitySearch, facilities]);

  // =============================================================================
  // TABLE ACTIONS CONFIGURATION
  // =============================================================================

  const tableActions: TableAction[] = useMemo(() => {
    const actions: TableAction[] = [];

    if (canEditFacility) {
      actions.push({
        id: 'edit',
        label: 'Edit',
        icon: 'edit',
        onClick: (facility: Infrastructure) => handleFacilitySelect(facility, {} as React.MouseEvent)
      });
    }

    if (canDeleteFacility) {
      actions.push({
        id: 'delete',
        label: 'Delete',
        icon: 'delete',
        variant: 'danger',
        onClick: (facility: Infrastructure) => {
          if (confirm(`Are you sure you want to delete ${facility.facilityName}?`)) {
            handleBulkActions('delete', [facility.facilityId]);
          }
        }
      });
    }

    actions.push({
      id: 'view',
      label: 'View Details',
      icon: 'eye',
      onClick: (facility: Infrastructure) => handleFacilitySelect(facility, {} as React.MouseEvent)
    });

    return actions;
  }, [canEditFacility, canDeleteFacility, handleFacilitySelect, handleBulkActions]);

  // =============================================================================
  // RENDER FUNCTIONS FOR DIFFERENT VIEW MODES
  // =============================================================================

  /**
   * Render facility card view for mobile-optimized display
   */
  const renderCardView = () => (
    <div 
      className="grid gap-4"
      style={{
        gridTemplateColumns: `repeat(auto-fill, minmax(${FACILITY_CARD_MIN_WIDTH}px, 1fr))`
      }}
    >
      {filteredFacilities.map((facility) => (
        <Card
          key={facility.facilityId}
          className="cursor-pointer hover:shadow-lg transition-shadow duration-200"
          onClick={() => handleFacilitySelect(facility, {} as React.MouseEvent)}
        >
          <div className="p-4">
            <div className="flex items-start justify-between mb-2">
              <h3 className="text-lg font-semibold text-gray-900 truncate">
                {facility.facilityName}
              </h3>
              <div 
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: FACILITY_CONDITION_COLORS[facility.condition] }}
              />
            </div>
            
            <p className="text-sm text-gray-600 mb-2">
              {facility.facilityType.replace('_', ' ')}
            </p>
            
            <div className="flex items-center text-sm text-gray-500 mb-2">
              <span>{facility.location.building}</span>
              {facility.location.floor && (
                <span className="ml-2">• Floor {facility.location.floor}</span>
              )}
            </div>
            
            {facility.capacity && (
              <div className="text-sm text-gray-500">
                Capacity: {facility.capacity.maxOccupancy}
              </div>
            )}
            
            <div className="mt-3 flex justify-between items-center">
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                facility.status === FacilityStatus.ACTIVE ? 'bg-green-100 text-green-800' :
                facility.status === FacilityStatus.UNDER_MAINTENANCE ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }`}>
                {facility.status.replace('_', ' ')}
              </span>
              
              <span className="text-xs text-gray-400">
                {getRelativeTime(facility.updatedAt)}
              </span>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );

  /**
   * Render compact list view for quick scanning
   */
  const renderCompactView = () => (
    <div className="bg-white shadow overflow-hidden sm:rounded-md">
      <ul className="divide-y divide-gray-200">
        {filteredFacilities.map((facility) => (
          <li key={facility.facilityId}>
            <div 
              className="px-4 py-4 flex items-center justify-between hover:bg-gray-50 cursor-pointer"
              onClick={() => handleFacilitySelect(facility, {} as React.MouseEvent)}
            >
              <div className="flex items-center min-w-0 flex-1">
                <div 
                  className="w-2 h-2 rounded-full mr-3 flex-shrink-0"
                  style={{ backgroundColor: FACILITY_CONDITION_COLORS[facility.condition] }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {facility.facilityName}
                  </p>
                  <p className="text-sm text-gray-500 truncate">
                    {facility.location.building} • {facility.facilityType.replace('_', ' ')}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                {facility.capacity && (
                  <span className="text-sm text-gray-500">
                    {facility.capacity.maxOccupancy}
                  </span>
                )}
                <span className="text-sm text-gray-400">
                  {getRelativeTime(facility.updatedAt)}
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );

  // =============================================================================
  // MAIN COMPONENT RENDER
  // =============================================================================

  return (
    <div className={clsx('facility-list-container', className)}>
      {/* Offline Status Indicator */}
      {isOffline && enableOfflineMode && (
        <Alert 
          type="warning" 
          className="mb-4"
          message={`Operating offline. ${isSyncing ? 'Syncing...' : `Last sync: ${lastSyncTime ? getRelativeTime(lastSyncTime) : 'Never'}`}`}
        />
      )}

      {/* Error Display */}
      {error && (
        <Alert 
          type="error" 
          className="mb-4"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      {/* Filter Bar */}
      {showFilters && (
        <div className="mb-4">
          <FilterBar
            filters={currentFilters}
            onFilterChange={handleFilterChange}
            searchValue={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Search facilities..."
            showSearch={showSearch}
            educationalContext={{
              entityType: 'infrastructure',
              schoolId: 'current_school',
              complianceRequired: complianceMode,
              workflowType: 'infrastructure_monitoring'
            }}
          />
        </div>
      )}

      {/* Facility Metrics Summary */}
      {facilityMetrics && isAdministrator && (
        <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-gray-900">{facilityMetrics.totalFacilities}</div>
            <div className="text-sm text-gray-500">Total Facilities</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-yellow-600">{facilityMetrics.maintenanceOverdue}</div>
            <div className="text-sm text-gray-500">Maintenance Overdue</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-red-600">{facilityMetrics.inspectionsDue}</div>
            <div className="text-sm text-gray-500">Inspections Due</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="text-2xl font-bold text-blue-600">
              {Math.round(facilityMetrics.utilizationRate)}%
            </div>
            <div className="text-sm text-gray-500">Utilization Rate</div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div 
        ref={listContainerRef}
        className="relative"
        style={{ maxHeight }}
      >
        {isLoading && (
          <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
            <LoadingSpinner size="large" message="Loading facilities..." />
          </div>
        )}

        {/* Facility List Content */}
        {viewMode === 'table' && (
          <DataTable
            data={filteredFacilities}
            columns={generateFacilityColumns}
            actions={tableActions}
            selectable={canEditFacility || canDeleteFacility}
            selectedRows={selectedFacilities}
            onSelectionChange={setSelectedFacilities}
            onRowClick={handleFacilitySelect}
            pageSize={FACILITY_LIST_PAGE_SIZE}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            sortable={true}
            sortConfig={sortConfig}
            onSortChange={setSortConfig}
            loading={isLoading}
            educationalContext={{
              entityType: 'infrastructure',
              schoolId: 'current_school',
              complianceRequired: complianceMode,
              workflowType: 'infrastructure_monitoring'
            }}
          />
        )}

        {viewMode === 'cards' && renderCardView()}
        {viewMode === 'compact' && renderCompactView()}

        {/* Empty State */}
        {!isLoading && filteredFacilities.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-500 text-lg mb-2">No facilities found</div>
            <div className="text-gray-400">
              {searchTerm || Object.keys(currentFilters).length > 0 
                ? 'Try adjusting your search or filters' 
                : 'No facilities have been added yet'
              }
            </div>
          </div>
        )}
      </div>

      {/* Export Actions */}
      {showExport && canExportFacilities && filteredFacilities.length > 0 && (
        <div className="mt-4 flex justify-end space-x-2">
          <button
            onClick={() => handleExportFacilities('csv', filteredFacilities)}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isLoading}
          >
            Export CSV
          </button>
          <button
            onClick={() => handleExportFacilities('pdf', filteredFacilities)}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isLoading}
          >
            Export PDF
          </button>
        </div>
      )}

      {/* Add Facility FAB */}
      {showAddButton && canCreateFacility && (
        <FloatingActionButton
          onClick={() => {
            // Handle add facility action
            console.log('Add new facility');
          }}
          icon="plus"
          tooltip="Add Facility"
          className="fixed bottom-6 right-6"
          disabled={isLoading}
        />
      )}
    </div>
  );
};

// Export component as default
export default FacilityList;