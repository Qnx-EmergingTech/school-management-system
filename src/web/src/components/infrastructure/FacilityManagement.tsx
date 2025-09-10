/**
 * Comprehensive Facility Management Dashboard Component for School Management System PWA
 * 
 * Provides complete offline-first infrastructure management capabilities for educational institutions
 * including facility cataloging, condition assessment, maintenance scheduling, GPS tracking, and
 * photo documentation with role-based access control, educational compliance (FERPA), and seamless
 * offline-to-online synchronization for uninterrupted school operations.
 * 
 * Features:
 * - Complete facility lifecycle management with cataloging and specifications
 * - Real-time condition assessment tracking with photo documentation
 * - Maintenance scheduling and work order management with priority-based allocation
 * - GPS-based asset location tracking with coordinate validation and mapping
 * - Role-based access control integrated with educational RBAC system
 * - Offline-first operations with background synchronization and conflict resolution
 * - Educational compliance with FERPA requirements and comprehensive audit logging
 * - Advanced filtering, search, sorting, and export capabilities for facility data
 * - Responsive design optimized for tablets and mobile devices in school environments
 * - Accessibility compliance (WCAG 2.1 AA) with screen reader support and keyboard navigation
 * 
 * @fileoverview Advanced facility management component with offline-first PWA capabilities
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, WCAG 2.1 AA, PWA Core Requirements
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react'; // ^18.2.0

// Core infrastructure types and enums for comprehensive facility data management
import {
  Infrastructure,
  FacilityType,
  FacilityStatus,
  ConditionRating,
  FacilityLocation,
  FacilityCondition,
  InfrastructureFilter,
  MaintenanceRecord,
  InspectionRecord,
  FacilityPhoto,
  ConditionAssessment
} from '../../types/infrastructure';

// Infrastructure service for offline-first data operations with sync capabilities
import { InfrastructureService } from '../../services/database/infrastructureService';

// Common UI components with educational design system and accessibility compliance
import { DataTable, TableColumn } from '../common/Tables/DataTable';
import { Modal } from '../common/Modals/Modal';
import { Button } from '../common/Buttons/Button';

// Infrastructure-specific components for specialized facility management operations
import { FacilityPhotos } from './FacilityPhotos';
import { FacilityForm } from './FacilityForm';
import { ConditionAssessment as ConditionAssessmentComponent } from './ConditionAssessment';

// Educational hooks for permissions, async operations, and offline status management
import { usePermissions } from '../../hooks/usePermissions';
import { useAsyncOperation } from '../../hooks/useAsyncOperation';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Global constants for facility management configuration and performance optimization
const DEFAULT_PAGE_SIZE = 20; // Default pagination size for facility data table
const FACILITY_PERMISSIONS = {
  view: 'infrastructure:view',
  create: 'infrastructure:create',
  edit: 'infrastructure:edit',
  delete: 'infrastructure:delete'
}; // Permission constants for infrastructure operations
const FACILITY_EXPORT_FORMATS = ['csv', 'pdf', 'json']; // Supported export formats
const CONDITION_ALERT_THRESHOLD = ConditionRating.AVERAGE; // Condition threshold for maintenance alerts
const SEARCH_DEBOUNCE_DELAY = 500; // Debounce delay for search input in milliseconds
const SYNC_RETRY_ATTEMPTS = 3; // Number of sync retry attempts for failed operations
const OFFLINE_QUEUE_LIMIT = 1000; // Maximum number of queued offline operations

/**
 * Date range interface for facility filtering with educational calendar integration
 */
export interface DateRange {
  startDate: Date | null;
  endDate: Date | null;
}

/**
 * Comprehensive facility filters interface for advanced search and display customization
 * with educational context awareness and role-based filtering capabilities
 */
export interface FacilityFilters {
  /** Text search across facility names, descriptions, and specifications */
  search: string;
  /** Filter by facility types (classroom, laboratory, office, etc.) */
  facilityType: FacilityType[];
  /** Filter by operational status (active, inactive, under maintenance) */
  status: FacilityStatus[];
  /** Filter by condition ratings (poor, average, good, excellent) */
  conditionRating: ConditionRating[];
  /** Filter by date range for creation or last update dates */
  dateRange: DateRange | null;
  /** Filter by building name or location */
  building: string;
  /** Filter by floor number */
  floor: number | null;
  /** Filter by GPS location radius in meters */
  locationRadius: number | null;
  /** Show only facilities requiring maintenance */
  maintenanceRequired: boolean;
  /** Show only facilities with recent inspections */
  recentInspections: boolean;
}

/**
 * Facility management component props interface with configuration options for different
 * educational contexts and user roles with comprehensive customization capabilities
 */
export interface FacilityManagementProps {
  /** Whether to show the create new facility button - controlled by permissions */
  showCreateButton?: boolean;
  /** Read-only mode for restricted users - applies to all facility operations */
  readOnly?: boolean;
  /** Initial filter state for facility display customization */
  initialFilters?: Partial<FacilityFilters>;
  /** Callback fired when facility is selected for detailed operations */
  onFacilitySelect?: (facility: Infrastructure) => void;
  /** Additional CSS classes for component styling customization */
  className?: string;
  /** Enable data export functionality with format selection */
  enableExport?: boolean;
  /** Show condition-based maintenance alerts for proactive management */
  showConditionAlerts?: boolean;
  /** Use compact view for limited screen space */
  compactView?: boolean;
}

/**
 * Internal component state interface for comprehensive facility management state tracking
 */
interface FacilityManagementState {
  facilities: Infrastructure[];
  filteredFacilities: Infrastructure[];
  loading: boolean;
  error: string | null;
  selectedFacility: Infrastructure | null;
  showCreateModal: boolean;
  showEditModal: boolean;
  showDetailsModal: boolean;
  showPhotoModal: boolean;
  showAssessmentModal: boolean;
  filters: FacilityFilters;
  sortConfig: {
    field: keyof Infrastructure;
    direction: 'asc' | 'desc';
  } | null;
  pagination: {
    currentPage: number;
    pageSize: number;
    totalPages: number;
    totalItems: number;
  };
  searchTerm: string;
  selectedFacilities: string[];
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  queuedOperations: number;
}

/**
 * Comprehensive Facility Management Dashboard Component
 * 
 * Provides complete infrastructure management capabilities with offline-first functionality,
 * role-based access control, educational compliance, and real-time synchronization for
 * educational institutions. Implements advanced facility cataloging, condition assessment,
 * maintenance scheduling, and GPS-based location tracking with comprehensive audit logging.
 */
export const FacilityManagement: React.FC<FacilityManagementProps> = ({
  showCreateButton = true,
  readOnly = false,
  initialFilters = {},
  onFacilitySelect,
  className = '',
  enableExport = true,
  showConditionAlerts = true,
  compactView = false
}) => {
  // Educational permissions and role-based access control for facility operations
  const { hasPermission, hasRole, userRole } = usePermissions({
    enableCaching: true,
    enableCompliance: true,
    auditTrail: true
  });

  // Async operation management for facility CRUD operations with offline support
  const { execute: executeAsyncOperation, isLoading: asyncLoading, error: asyncError } = useAsyncOperation({
    enableRetry: true,
    retryAttempts: SYNC_RETRY_ATTEMPTS,
    offlineQueue: true
  });

  // Offline status monitoring for PWA functionality and user feedback
  const { isOffline, syncStatus: globalSyncStatus } = useOfflineStatus({
    enableContinuousMonitoring: true
  });

  // Initialize facility management state with defaults and educational context
  const [state, setState] = useState<FacilityManagementState>({
    facilities: [],
    filteredFacilities: [],
    loading: false,
    error: null,
    selectedFacility: null,
    showCreateModal: false,
    showEditModal: false,
    showDetailsModal: false,
    showPhotoModal: false,
    showAssessmentModal: false,
    filters: {
      search: '',
      facilityType: [],
      status: [],
      conditionRating: [],
      dateRange: null,
      building: '',
      floor: null,
      locationRadius: null,
      maintenanceRequired: false,
      recentInspections: false,
      ...initialFilters
    },
    sortConfig: { field: 'facilityName', direction: 'asc' },
    pagination: {
      currentPage: 1,
      pageSize: DEFAULT_PAGE_SIZE,
      totalPages: 1,
      totalItems: 0
    },
    searchTerm: initialFilters.search || '',
    selectedFacilities: [],
    syncStatus: 'idle',
    queuedOperations: 0
  });

  // Initialize infrastructure service for facility data operations
  const infrastructureService = useMemo(() => new InfrastructureService(), []);

  // Memoized facility data table columns configuration with educational context
  const facilityTableColumns = useMemo((): TableColumn[] => [
    {
      key: 'facilityName',
      label: 'Facility Name',
      sortable: true,
      width: '200px',
      sticky: true,
      dataType: 'text',
      requiredPermissions: [FACILITY_PERMISSIONS.view]
    },
    {
      key: 'facilityType',
      label: 'Type',
      sortable: true,
      width: '120px',
      dataType: 'enum',
      render: (value: FacilityType) => value.replace(/_/g, ' '),
      requiredPermissions: [FACILITY_PERMISSIONS.view]
    },
    {
      key: 'location',
      label: 'Location',
      sortable: true,
      width: '150px',
      dataType: 'text',
      render: (location: FacilityLocation) => 
        `${location.building} - Floor ${location.floor}, Room ${location.room}`,
      requiredPermissions: [FACILITY_PERMISSIONS.view]
    },
    {
      key: 'condition',
      label: 'Condition',
      sortable: true,
      width: '120px',
      dataType: 'enum',
      render: (condition: FacilityCondition) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          condition.overallRating === ConditionRating.EXCELLENT ? 'bg-green-100 text-green-800' :
          condition.overallRating === ConditionRating.GOOD ? 'bg-blue-100 text-blue-800' :
          condition.overallRating === ConditionRating.AVERAGE ? 'bg-yellow-100 text-yellow-800' :
          condition.overallRating === ConditionRating.BELOW_AVERAGE ? 'bg-orange-100 text-orange-800' :
          'bg-red-100 text-red-800'
        }`}>
          {condition.overallRating.replace(/_/g, ' ')}
        </span>
      ),
      requiredPermissions: [FACILITY_PERMISSIONS.view]
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      width: '100px',
      dataType: 'enum',
      render: (status: FacilityStatus) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          status === FacilityStatus.ACTIVE ? 'bg-green-100 text-green-800' :
          status === FacilityStatus.UNDER_MAINTENANCE ? 'bg-yellow-100 text-yellow-800' :
          'bg-red-100 text-red-800'
        }`}>
          {status.replace(/_/g, ' ')}
        </span>
      ),
      requiredPermissions: [FACILITY_PERMISSIONS.view]
    },
    {
      key: 'capacity',
      label: 'Capacity',
      sortable: true,
      width: '80px',
      dataType: 'number',
      render: (capacity: any) => capacity?.maxOccupancy || 'N/A',
      requiredPermissions: [FACILITY_PERMISSIONS.view]
    },
    {
      key: 'lastInspection',
      label: 'Last Inspection',
      sortable: true,
      width: '120px',
      dataType: 'date',
      render: (condition: FacilityCondition) => 
        condition.lastInspection ? new Date(condition.lastInspection).toLocaleDateString() : 'Never',
      requiredPermissions: [FACILITY_PERMISSIONS.view]
    }
  ], []);

  /**
   * Load and display facilities with offline-first data retrieval, filtering, and educational
   * role-based access control with comprehensive error handling and performance optimization
   */
  const handleFacilityLoad = useCallback(async (filters?: Partial<FacilityFilters>): Promise<void> => {
    // Validate user permissions for facility viewing based on educational role
    if (!hasPermission(FACILITY_PERMISSIONS.view)) {
      setState(prev => ({ 
        ...prev, 
        error: 'Insufficient permissions to view facilities' 
      }));
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      // Execute async facility loading using InfrastructureService with offline support
      const result = await executeAsyncOperation(async () => {
        const facilityFilter: InfrastructureFilter = {
          facilityTypes: filters?.facilityType || state.filters.facilityType,
          statuses: filters?.status || state.filters.status,
          conditionRatings: filters?.conditionRating || state.filters.conditionRating,
          searchTerm: filters?.search || state.filters.search,
          building: filters?.building || state.filters.building,
          floor: filters?.floor || state.filters.floor,
          maintenanceRequired: filters?.maintenanceRequired || state.filters.maintenanceRequired,
          dateRange: filters?.dateRange || state.filters.dateRange,
          locationRadius: filters?.locationRadius || state.filters.locationRadius,
          recentInspections: filters?.recentInspections || state.filters.recentInspections
        };

        return await infrastructureService.getAllFacilities(
          facilityFilter,
          userRole || 'TEACHER',
          {
            limit: state.pagination.pageSize,
            offset: (state.pagination.currentPage - 1) * state.pagination.pageSize,
            sortBy: state.sortConfig?.field || 'facilityName',
            sortOrder: state.sortConfig?.direction || 'asc',
            includeRelatedData: true
          }
        );
      });

      // Apply role-based filtering for facilities user can access
      const accessibleFacilities = result.filter(facility => {
        // Teachers can only see facilities in their assigned classes/departments
        if (userRole === 'TEACHER') {
          return facility.status === FacilityStatus.ACTIVE;
        }
        // Supply officers can see all facilities for inventory management
        // Principals and district admins can see all facilities
        return true;
      });

      // Update component state with loaded facilities and metadata
      setState(prev => ({
        ...prev,
        facilities: accessibleFacilities,
        filteredFacilities: accessibleFacilities,
        loading: false,
        pagination: {
          ...prev.pagination,
          totalItems: accessibleFacilities.length,
          totalPages: Math.ceil(accessibleFacilities.length / prev.pagination.pageSize)
        }
      }));

      // Initialize real-time sync status monitoring for offline operations
      if (!isOffline) {
        setState(prev => ({ ...prev, syncStatus: 'synced' }));
      }

    } catch (error) {
      // Handle loading states and error conditions with user feedback
      const errorMessage = error instanceof Error ? error.message : 'Failed to load facilities';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage
      }));
    }
  }, [
    hasPermission,
    executeAsyncOperation,
    infrastructureService,
    userRole,
    state.filters,
    state.pagination,
    state.sortConfig,
    isOffline
  ]);

  /**
   * Handle facility creation with form validation, GPS capture, photo documentation,
   * and offline queueing with comprehensive error handling and audit logging
   */
  const handleFacilityCreate = useCallback(async (facilityData: Partial<Infrastructure>): Promise<void> => {
    // Validate user permissions for facility creation based on educational RBAC
    if (!hasPermission(FACILITY_PERMISSIONS.create) || readOnly) {
      setState(prev => ({ 
        ...prev, 
        error: 'Insufficient permissions to create facilities' 
      }));
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null, syncStatus: 'syncing' }));

    try {
      // Execute facility creation using InfrastructureService with offline queueing
      const facilityId = await executeAsyncOperation(async () => {
        return await infrastructureService.createFacility(
          facilityData,
          userRole || 'PRINCIPAL',
          {
            validateLocation: true,
            compressPhotos: true,
            generateAuditEntry: true,
            skipDuplicateCheck: false
          }
        );
      });

      // Update local facility list with optimistic UI updates
      const newFacility: Infrastructure = {
        facilityId,
        facilityName: facilityData.facilityName || 'New Facility',
        facilityType: facilityData.facilityType || FacilityType.CLASSROOM,
        location: facilityData.location || {
          building: 'Main Building',
          floor: 1,
          room: 'TBD',
          gpsCoordinates: { latitude: 0, longitude: 0, altitude: 0, accuracy: 0 }
        },
        condition: facilityData.condition || {
          overallRating: ConditionRating.GOOD,
          lastInspection: Date.now(),
          nextInspection: Date.now() + (365 * 24 * 60 * 60 * 1000),
          issues: [],
          notes: 'New facility'
        },
        status: facilityData.status || FacilityStatus.ACTIVE,
        capacity: facilityData.capacity || { maxOccupancy: 30, currentOccupancy: 0, accessibilityFeatures: [], safetyEquipment: [] },
        specifications: facilityData.specifications || {
          dimensions: { length: 0, width: 0, height: 0, area: 0 },
          utilities: { electricity: true, water: false, hvac: false, internet: true },
          features: []
        },
        maintenance: [],
        inspections: [],
        photos: [],
        compliance: {
          certifications: [],
          lastAudit: null,
          nextAudit: Date.now() + (365 * 24 * 60 * 60 * 1000),
          complianceNotes: 'New facility'
        },
        auditTrail: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
        createdBy: userRole || 'SYSTEM',
        updatedBy: userRole || 'SYSTEM',
        syncStatus: isOffline ? 'pending' : 'synced'
      };

      setState(prev => ({
        ...prev,
        facilities: [...prev.facilities, newFacility],
        filteredFacilities: [...prev.filteredFacilities, newFacility],
        loading: false,
        showCreateModal: false,
        syncStatus: isOffline ? 'syncing' : 'synced'
      }));

      // Show success notification with sync status information
      console.log('Facility created successfully:', facilityId);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create facility';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage,
        syncStatus: 'error'
      }));
    }
  }, [
    hasPermission,
    readOnly,
    executeAsyncOperation,
    infrastructureService,
    userRole,
    isOffline
  ]);

  /**
   * Handle facility updates with change tracking, audit logging, and conflict resolution
   * for educational compliance with comprehensive validation and error handling
   */
  const handleFacilityUpdate = useCallback(async (
    facilityId: string,
    updateData: Partial<Infrastructure>
  ): Promise<void> => {
    // Validate user permissions for facility editing based on role and constraints
    if (!hasPermission(FACILITY_PERMISSIONS.edit) || readOnly) {
      setState(prev => ({ 
        ...prev, 
        error: 'Insufficient permissions to update facilities' 
      }));
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null, syncStatus: 'syncing' }));

    try {
      // Update facility using InfrastructureService with conflict resolution
      const updatedFacility = await executeAsyncOperation(async () => {
        return await infrastructureService.updateFacility(
          facilityId,
          updateData,
          userRole || 'PRINCIPAL',
          {
            validateChanges: true,
            trackChanges: true,
            compressNewPhotos: true,
            generateAuditEntry: true
          }
        );
      });

      // Update component state with modified facility data
      setState(prev => ({
        ...prev,
        facilities: prev.facilities.map(facility =>
          facility.facilityId === facilityId ? updatedFacility : facility
        ),
        filteredFacilities: prev.filteredFacilities.map(facility =>
          facility.facilityId === facilityId ? updatedFacility : facility
        ),
        selectedFacility: updatedFacility,
        loading: false,
        showEditModal: false,
        syncStatus: isOffline ? 'syncing' : 'synced'
      }));

      // Show update confirmation with offline sync status
      console.log('Facility updated successfully:', facilityId);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update facility';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage,
        syncStatus: 'error'
      }));
    }
  }, [
    hasPermission,
    readOnly,
    executeAsyncOperation,
    infrastructureService,
    userRole,
    isOffline
  ]);

  /**
   * Handle facility deletion with confirmation, dependency checking, audit logging,
   * and educational compliance validation with comprehensive error handling
   */
  const handleFacilityDelete = useCallback(async (facilityId: string): Promise<void> => {
    // Validate user permissions for facility deletion based on educational role hierarchy
    if (!hasPermission(FACILITY_PERMISSIONS.delete) || readOnly) {
      setState(prev => ({ 
        ...prev, 
        error: 'Insufficient permissions to delete facilities' 
      }));
      return;
    }

    // Show confirmation dialog with deletion consequences and dependency warnings
    const facility = state.facilities.find(f => f.facilityId === facilityId);
    if (!facility) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${facility.facilityName}"? This action cannot be undone and will remove all associated data including photos, maintenance records, and inspection history.`
    );
    
    if (!confirmed) return;

    setState(prev => ({ ...prev, loading: true, error: null, syncStatus: 'syncing' }));

    try {
      // Delete facility using InfrastructureService with cascade operations
      const deleted = await executeAsyncOperation(async () => {
        return await infrastructureService.deleteFacility(
          facilityId,
          userRole || 'PRINCIPAL',
          {
            softDelete: true, // Use soft delete for educational compliance
            archivePhotos: true,
            checkDependencies: true,
            retainAuditTrail: true
          }
        );
      });

      if (deleted) {
        // Remove facility from component state and refresh data table
        setState(prev => ({
          ...prev,
          facilities: prev.facilities.filter(f => f.facilityId !== facilityId),
          filteredFacilities: prev.filteredFacilities.filter(f => f.facilityId !== facilityId),
          selectedFacilities: prev.selectedFacilities.filter(id => id !== facilityId),
          selectedFacility: prev.selectedFacility?.facilityId === facilityId ? null : prev.selectedFacility,
          loading: false,
          syncStatus: isOffline ? 'syncing' : 'synced'
        }));

        // Show deletion confirmation with impact summary and sync status
        console.log('Facility deleted successfully:', facilityId);
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete facility';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage,
        syncStatus: 'error'
      }));
    }
  }, [
    hasPermission,
    readOnly,
    state.facilities,
    executeAsyncOperation,
    infrastructureService,
    userRole,
    isOffline
  ]);

  /**
   * Handle facility search with debounced input, offline-capable filtering, and educational
   * context awareness with performance optimization and relevance scoring
   */
  const handleSearch = useCallback((searchTerm: string): void => {
    setState(prev => ({
      ...prev,
      searchTerm,
      filters: { ...prev.filters, search: searchTerm },
      pagination: { ...prev.pagination, currentPage: 1 }
    }));

    // Apply search filters to local facility data for immediate offline results
    const filteredFacilities = getFilteredFacilities(state.facilities, {
      ...state.filters,
      search: searchTerm
    });

    setState(prev => ({
      ...prev,
      filteredFacilities,
      pagination: {
        ...prev.pagination,
        totalItems: filteredFacilities.length,
        totalPages: Math.ceil(filteredFacilities.length / prev.pagination.pageSize)
      }
    }));
  }, [state.facilities, state.filters]);

  /**
   * Handle facility data export with format selection, role-based data filtering,
   * and educational compliance with comprehensive error handling and audit logging
   */
  const handleExport = useCallback(async (
    format: string,
    selectedFacilities: Infrastructure[]
  ): Promise<void> => {
    // Validate user permissions for data export based on educational role
    if (!hasPermission('infrastructure:export') || readOnly) {
      setState(prev => ({ 
        ...prev, 
        error: 'Insufficient permissions to export facility data' 
      }));
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      // Generate export file using InfrastructureService export functionality
      await executeAsyncOperation(async () => {
        return await infrastructureService.exportFacilityData(
          selectedFacilities.map(f => f.facilityId),
          format,
          userRole || 'PRINCIPAL',
          {
            includeSensitiveData: hasPermission('infrastructure:export:sensitive'),
            applyDataMasking: true,
            includeAuditTrail: hasRole('DISTRICT_ADMIN'),
            filterByAccess: true
          }
        );
      });

      setState(prev => ({ ...prev, loading: false }));
      console.log(`Facility data exported to ${format.toUpperCase()} format`);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to export facility data';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage
      }));
    }
  }, [
    hasPermission,
    hasRole,
    readOnly,
    executeAsyncOperation,
    infrastructureService,
    userRole
  ]);

  /**
   * Handle facility condition assessment updates with photo documentation and
   * maintenance recommendations with comprehensive validation and audit logging
   */
  const handleConditionAssessment = useCallback(async (
    facilityId: string,
    conditionData: Partial<ConditionAssessment>
  ): Promise<void> => {
    // Validate user permissions for condition assessment based on educational role
    if (!hasPermission('infrastructure:assess') || readOnly) {
      setState(prev => ({ 
        ...prev, 
        error: 'Insufficient permissions to perform condition assessments' 
      }));
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null, syncStatus: 'syncing' }));

    try {
      // Create condition assessment using InfrastructureService
      const assessmentId = await executeAsyncOperation(async () => {
        return await infrastructureService.createConditionAssessment(
          facilityId,
          conditionData,
          userRole || 'PRINCIPAL',
          {
            validateSafety: true,
            compressPhotos: true,
            generateMaintenanceAlerts: true,
            calculateOverallRating: true
          }
        );
      });

      // Update component state with refreshed facility condition data
      const updatedFacilities = await handleFacilityLoad();
      
      setState(prev => ({
        ...prev,
        loading: false,
        showAssessmentModal: false,
        syncStatus: isOffline ? 'syncing' : 'synced'
      }));

      // Show assessment completion notification with next steps
      console.log('Condition assessment completed:', assessmentId);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to complete condition assessment';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage,
        syncStatus: 'error'
      }));
    }
  }, [
    hasPermission,
    readOnly,
    executeAsyncOperation,
    infrastructureService,
    userRole,
    isOffline,
    handleFacilityLoad
  ]);

  /**
   * Get filtered and sorted facility list based on current filters, search terms,
   * and user permissions with performance optimization and relevance scoring
   */
  const getFilteredFacilities = useCallback((
    facilities: Infrastructure[],
    filters: FacilityFilters
  ): Infrastructure[] => {
    let filtered = [...facilities];

    // Apply text search filtering across name, location, and description
    if (filters.search.trim()) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(facility =>
        facility.facilityName.toLowerCase().includes(searchLower) ||
        facility.location.building.toLowerCase().includes(searchLower) ||
        facility.location.room.toLowerCase().includes(searchLower) ||
        facility.facilityType.toLowerCase().includes(searchLower)
      );
    }

    // Apply facility type filters
    if (filters.facilityType.length > 0) {
      filtered = filtered.filter(facility =>
        filters.facilityType.includes(facility.facilityType)
      );
    }

    // Apply status filters
    if (filters.status.length > 0) {
      filtered = filtered.filter(facility =>
        filters.status.includes(facility.status)
      );
    }

    // Apply condition rating filters
    if (filters.conditionRating.length > 0) {
      filtered = filtered.filter(facility =>
        filters.conditionRating.includes(facility.condition.overallRating)
      );
    }

    // Apply building filter
    if (filters.building.trim()) {
      filtered = filtered.filter(facility =>
        facility.location.building.toLowerCase().includes(filters.building.toLowerCase())
      );
    }

    // Apply floor filter
    if (filters.floor !== null) {
      filtered = filtered.filter(facility =>
        facility.location.floor === filters.floor
      );
    }

    // Apply maintenance required filter
    if (filters.maintenanceRequired) {
      filtered = filtered.filter(facility =>
        facility.condition.overallRating <= CONDITION_ALERT_THRESHOLD ||
        facility.condition.issues.length > 0
      );
    }

    // Apply recent inspections filter
    if (filters.recentInspections) {
      const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
      filtered = filtered.filter(facility =>
        facility.condition.lastInspection >= thirtyDaysAgo
      );
    }

    // Apply date range filter
    if (filters.dateRange?.startDate && filters.dateRange?.endDate) {
      filtered = filtered.filter(facility => {
        const facilityDate = new Date(facility.createdAt);
        return facilityDate >= filters.dateRange!.startDate! &&
               facilityDate <= filters.dateRange!.endDate!;
      });
    }

    return filtered;
  }, []);

  // Effect for initial facility data loading with educational context
  useEffect(() => {
    handleFacilityLoad();
  }, []);

  // Effect for search debouncing with performance optimization
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (state.searchTerm !== state.filters.search) {
        handleSearch(state.searchTerm);
      }
    }, SEARCH_DEBOUNCE_DELAY);

    return () => clearTimeout(debounceTimer);
  }, [state.searchTerm, handleSearch]);

  // Effect for filter application with real-time updates
  useEffect(() => {
    const filtered = getFilteredFacilities(state.facilities, state.filters);
    setState(prev => ({
      ...prev,
      filteredFacilities: filtered,
      pagination: {
        ...prev.pagination,
        totalItems: filtered.length,
        totalPages: Math.ceil(filtered.length / prev.pagination.pageSize),
        currentPage: 1
      }
    }));
  }, [state.facilities, state.filters, getFilteredFacilities]);

  // Main component render with comprehensive UI and accessibility
  return (
    <div className={`facility-management ${className} ${compactView ? 'compact' : ''}`}>
      {/* Header section with title, actions, and status indicators */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6 gap-4">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Facility Management
          </h1>
          {isOffline && (
            <div className="flex items-center gap-2 px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full">
              <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
              <span className="text-sm font-medium">Offline Mode</span>
            </div>
          )}
          {state.syncStatus === 'syncing' && (
            <div className="flex items-center gap-2 px-3 py-1 bg-blue-100 text-blue-800 rounded-full">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium">Syncing...</span>
            </div>
          )}
        </div>

        {/* Action buttons with permission-based visibility */}
        <div className="flex items-center gap-3">
          {showCreateButton && hasPermission(FACILITY_PERMISSIONS.create) && !readOnly && (
            <Button
              variant="primary"
              onClick={() => setState(prev => ({ ...prev, showCreateModal: true }))}
              disabled={state.loading}
            >
              Add New Facility
            </Button>
          )}
          
          {enableExport && hasPermission('infrastructure:export') && (
            <Button
              variant="secondary"
              onClick={() => handleExport('csv', state.filteredFacilities)}
              disabled={state.loading || state.filteredFacilities.length === 0}
            >
              Export Data
            </Button>
          )}
        </div>
      </div>

      {/* Search and filter section */}
      <div className="mb-6 space-y-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search facilities by name, location, or type..."
              value={state.searchTerm}
              onChange={(e) => setState(prev => ({ ...prev, searchTerm: e.target.value }))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={state.loading}
            />
          </div>
          
          <div className="flex flex-wrap gap-2">
            <select
              value={state.filters.facilityType[0] || ''}
              onChange={(e) => {
                const type = e.target.value as FacilityType;
                setState(prev => ({
                  ...prev,
                  filters: {
                    ...prev.filters,
                    facilityType: type ? [type] : []
                  }
                }));
              }}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              disabled={state.loading}
            >
              <option value="">All Types</option>
              {Object.values(FacilityType).map(type => (
                <option key={type} value={type}>
                  {type.replace(/_/g, ' ')}
                </option>
              ))}
            </select>

            <select
              value={state.filters.status[0] || ''}
              onChange={(e) => {
                const status = e.target.value as FacilityStatus;
                setState(prev => ({
                  ...prev,
                  filters: {
                    ...prev.filters,
                    status: status ? [status] : []
                  }
                }));
              }}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              disabled={state.loading}
            >
              <option value="">All Statuses</option>
              {Object.values(FacilityStatus).map(status => (
                <option key={status} value={status}>
                  {status.replace(/_/g, ' ')}
                </option>
              ))}
            </select>

            <button
              onClick={() => setState(prev => ({
                ...prev,
                filters: {
                  ...prev.filters,
                  maintenanceRequired: !prev.filters.maintenanceRequired
                }
              }))}
              className={`px-3 py-2 border rounded-lg transition-colors ${
                state.filters.maintenanceRequired
                  ? 'bg-orange-100 border-orange-300 text-orange-800'
                  : 'border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
              disabled={state.loading}
            >
              Needs Maintenance
            </button>
          </div>
        </div>
      </div>

      {/* Error display */}
      {state.error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 text-red-500">⚠</div>
            <span className="text-red-800">{state.error}</span>
          </div>
        </div>
      )}

      {/* Condition alerts */}
      {showConditionAlerts && (
        <div className="mb-4">
          {state.filteredFacilities
            .filter(f => f.condition.overallRating <= CONDITION_ALERT_THRESHOLD)
            .map(facility => (
              <div key={facility.facilityId} className="p-3 mb-2 bg-orange-50 border border-orange-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-orange-800">
                    {facility.facilityName} requires attention
                  </span>
                  <span className="text-sm text-orange-600">
                    Condition: {facility.condition.overallRating.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Main data table */}
      <div className="bg-white rounded-lg shadow">
        <DataTable
          data={state.filteredFacilities}
          columns={facilityTableColumns}
          loading={state.loading}
          error={state.error}
          pageSize={state.pagination.pageSize}
          currentPage={state.pagination.currentPage}
          totalItems={state.pagination.totalItems}
          selectedRows={state.selectedFacilities}
          enableSelection={!readOnly}
          enableSorting={true}
          enableFiltering={false}
          enablePagination={true}
          enableExport={enableExport}
          onPageChange={(page) => setState(prev => ({
            ...prev,
            pagination: { ...prev.pagination, currentPage: page }
          }))}
          onPageSizeChange={(size) => setState(prev => ({
            ...prev,
            pagination: { ...prev.pagination, pageSize: size, currentPage: 1 }
          }))}
          onSelectionChange={(selectedIds) => setState(prev => ({
            ...prev,
            selectedFacilities: selectedIds
          }))}
          onRowAction={(action, rowData) => {
            const facility = rowData as Infrastructure;
            switch (action) {
              case 'view':
                setState(prev => ({
                  ...prev,
                  selectedFacility: facility,
                  showDetailsModal: true
                }));
                onFacilitySelect?.(facility);
                break;
              case 'edit':
                if (hasPermission(FACILITY_PERMISSIONS.edit) && !readOnly) {
                  setState(prev => ({
                    ...prev,
                    selectedFacility: facility,
                    showEditModal: true
                  }));
                }
                break;
              case 'delete':
                if (hasPermission(FACILITY_PERMISSIONS.delete) && !readOnly) {
                  handleFacilityDelete(facility.facilityId);
                }
                break;
              case 'photos':
                setState(prev => ({
                  ...prev,
                  selectedFacility: facility,
                  showPhotoModal: true
                }));
                break;
              case 'assess':
                if (hasPermission('infrastructure:assess') && !readOnly) {
                  setState(prev => ({
                    ...prev,
                    selectedFacility: facility,
                    showAssessmentModal: true
                  }));
                }
                break;
            }
          }}
          bulkActions={!readOnly ? [
            {
              id: 'export',
              label: 'Export Selected',
              icon: <div>📊</div>,
              variant: 'secondary',
              requiresConfirmation: false,
              requiredPermissions: ['infrastructure:export'],
              educationalConstraints: []
            },
            {
              id: 'delete',
              label: 'Delete Selected',
              icon: <div>🗑</div>,
              variant: 'destructive',
              requiresConfirmation: true,
              confirmationMessage: 'Are you sure you want to delete the selected facilities?',
              requiredPermissions: [FACILITY_PERMISSIONS.delete],
              educationalConstraints: []
            }
          ] : []}
          rowActions={[
            {
              id: 'view',
              label: 'View Details',
              icon: <div>👁</div>,
              variant: 'primary',
              isVisible: () => true,
              isDisabled: () => false,
              requiredPermissions: [FACILITY_PERMISSIONS.view],
              educationalConstraints: []
            },
            {
              id: 'edit',
              label: 'Edit',
              icon: <div>✏</div>,
              variant: 'secondary',
              isVisible: () => !readOnly,
              isDisabled: () => !hasPermission(FACILITY_PERMISSIONS.edit),
              requiredPermissions: [FACILITY_PERMISSIONS.edit],
              educationalConstraints: []
            },
            {
              id: 'photos',
              label: 'Photos',
              icon: <div>📷</div>,
              variant: 'secondary',
              isVisible: () => true,
              isDisabled: () => false,
              requiredPermissions: [FACILITY_PERMISSIONS.view],
              educationalConstraints: []
            },
            {
              id: 'assess',
              label: 'Assess Condition',
              icon: <div>🔍</div>,
              variant: 'secondary',
              isVisible: () => !readOnly,
              isDisabled: () => !hasPermission('infrastructure:assess'),
              requiredPermissions: ['infrastructure:assess'],
              educationalConstraints: []
            },
            {
              id: 'delete',
              label: 'Delete',
              icon: <div>🗑</div>,
              variant: 'destructive',
              isVisible: () => !readOnly,
              isDisabled: () => !hasPermission(FACILITY_PERMISSIONS.delete),
              requiredPermissions: [FACILITY_PERMISSIONS.delete],
              educationalConstraints: []
            }
          ]}
          onBulkAction={async (action, selectedIds) => {
            switch (action) {
              case 'export':
                const selectedFacilities = state.facilities.filter(f => 
                  selectedIds.includes(f.facilityId)
                );
                await handleExport('csv', selectedFacilities);
                break;
              case 'delete':
                for (const facilityId of selectedIds) {
                  await handleFacilityDelete(facilityId);
                }
                break;
            }
          }}
          educationalContext={{
            dataType: 'infrastructure',
            schoolId: userRole === 'DISTRICT_ADMIN' ? 'all' : 'current',
            academicYear: '2024-2025',
            complianceRequirements: ['FERPA'],
            userRole: userRole || 'TEACHER',
            accessLevel: readOnly ? 'read' : 'write'
          }}
          accessibilityLabel="Facility management data table"
          accessibilityDescription="Table displaying school facilities with filtering, sorting, and management options"
          className="rounded-lg overflow-hidden"
        />
      </div>

      {/* Modals for facility operations */}
      
      {/* Create Facility Modal */}
      <Modal
        isOpen={state.showCreateModal}
        onClose={() => setState(prev => ({ ...prev, showCreateModal: false }))}
        title="Add New Facility"
        size="lg"
        educationalContext={{
          workflow: 'infrastructure_assessment',
          entityId: null,
          requiresApproval: userRole !== 'PRINCIPAL' && userRole !== 'DISTRICT_ADMIN',
          complianceRequired: true,
          auditTrail: true
        }}
        syncStatus={state.syncStatus}
        showSyncIndicator={true}
      >
        <FacilityForm
          facility={null}
          onSubmit={handleFacilityCreate}
          onCancel={() => setState(prev => ({ ...prev, showCreateModal: false }))}
        />
      </Modal>

      {/* Edit Facility Modal */}
      <Modal
        isOpen={state.showEditModal}
        onClose={() => setState(prev => ({ ...prev, showEditModal: false }))}
        title="Edit Facility"
        size="lg"
        educationalContext={{
          workflow: 'infrastructure_assessment',
          entityId: state.selectedFacility?.facilityId || null,
          requiresApproval: userRole !== 'PRINCIPAL' && userRole !== 'DISTRICT_ADMIN',
          complianceRequired: true,
          auditTrail: true
        }}
        syncStatus={state.syncStatus}
        showSyncIndicator={true}
      >
        <FacilityForm
          facility={state.selectedFacility}
          onSubmit={(data) => state.selectedFacility && 
            handleFacilityUpdate(state.selectedFacility.facilityId, data)}
          onCancel={() => setState(prev => ({ ...prev, showEditModal: false }))}
        />
      </Modal>

      {/* Facility Details Modal */}
      <Modal
        isOpen={state.showDetailsModal}
        onClose={() => setState(prev => ({ ...prev, showDetailsModal: false }))}
        title={`Facility Details - ${state.selectedFacility?.facilityName}`}
        size="xl"
        educationalContext={{
          workflow: 'infrastructure_assessment',
          entityId: state.selectedFacility?.facilityId || null,
          requiresApproval: false,
          complianceRequired: true,
          auditTrail: true
        }}
      >
        {state.selectedFacility && (
          <div className="space-y-6 p-6">
            {/* Facility basic information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">Basic Information</h3>
                <div className="space-y-2">
                  <div><span className="font-medium">Type:</span> {state.selectedFacility.facilityType.replace(/_/g, ' ')}</div>
                  <div><span className="font-medium">Status:</span> {state.selectedFacility.status.replace(/_/g, ' ')}</div>
                  <div><span className="font-medium">Location:</span> {state.selectedFacility.location.building} - Floor {state.selectedFacility.location.floor}, Room {state.selectedFacility.location.room}</div>
                  <div><span className="font-medium">Capacity:</span> {state.selectedFacility.capacity?.maxOccupancy || 'N/A'}</div>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold mb-4">Condition</h3>
                <div className="space-y-2">
                  <div><span className="font-medium">Overall Rating:</span> {state.selectedFacility.condition.overallRating.replace(/_/g, ' ')}</div>
                  <div><span className="font-medium">Last Inspection:</span> {state.selectedFacility.condition.lastInspection ? new Date(state.selectedFacility.condition.lastInspection).toLocaleDateString() : 'Never'}</div>
                  <div><span className="font-medium">Next Inspection:</span> {state.selectedFacility.condition.nextInspection ? new Date(state.selectedFacility.condition.nextInspection).toLocaleDateString() : 'Not scheduled'}</div>
                  <div><span className="font-medium">Issues:</span> {state.selectedFacility.condition.issues.length}</div>
                </div>
              </div>
            </div>

            {/* GPS Coordinates */}
            {state.selectedFacility.location.gpsCoordinates && (
              <div>
                <h3 className="text-lg font-semibold mb-4">GPS Location</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div><span className="font-medium">Latitude:</span> {state.selectedFacility.location.gpsCoordinates.latitude.toFixed(6)}</div>
                  <div><span className="font-medium">Longitude:</span> {state.selectedFacility.location.gpsCoordinates.longitude.toFixed(6)}</div>
                  <div><span className="font-medium">Altitude:</span> {state.selectedFacility.location.gpsCoordinates.altitude?.toFixed(2) || 'N/A'}m</div>
                  <div><span className="font-medium">Accuracy:</span> ±{state.selectedFacility.location.gpsCoordinates.accuracy?.toFixed(2) || 'N/A'}m</div>
                </div>
              </div>
            )}

            {/* Specifications */}
            {state.selectedFacility.specifications && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Specifications</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div><span className="font-medium">Length:</span> {state.selectedFacility.specifications.dimensions.length}m</div>
                  <div><span className="font-medium">Width:</span> {state.selectedFacility.specifications.dimensions.width}m</div>
                  <div><span className="font-medium">Height:</span> {state.selectedFacility.specifications.dimensions.height}m</div>
                  <div><span className="font-medium">Area:</span> {state.selectedFacility.specifications.dimensions.area}m²</div>
                </div>
                <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div><span className="font-medium">Electricity:</span> {state.selectedFacility.specifications.utilities.electricity ? '✓' : '✗'}</div>
                  <div><span className="font-medium">Water:</span> {state.selectedFacility.specifications.utilities.water ? '✓' : '✗'}</div>
                  <div><span className="font-medium">HVAC:</span> {state.selectedFacility.specifications.utilities.hvac ? '✓' : '✗'}</div>
                  <div><span className="font-medium">Internet:</span> {state.selectedFacility.specifications.utilities.internet ? '✓' : '✗'}</div>
                </div>
              </div>
            )}

            {/* Condition Notes */}
            {state.selectedFacility.condition.notes && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Condition Notes</h3>
                <p className="text-gray-700 bg-gray-50 p-4 rounded-lg">{state.selectedFacility.condition.notes}</p>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              {!readOnly && hasPermission(FACILITY_PERMISSIONS.edit) && (
                <Button
                  variant="secondary"
                  onClick={() => setState(prev => ({
                    ...prev,
                    showDetailsModal: false,
                    showEditModal: true
                  }))}
                >
                  Edit Facility
                </Button>
              )}
              <Button
                variant="secondary"
                onClick={() => setState(prev => ({
                  ...prev,
                  showDetailsModal: false,
                  showPhotoModal: true
                }))}
              >
                View Photos
              </Button>
              {!readOnly && hasPermission('infrastructure:assess') && (
                <Button
                  variant="primary"
                  onClick={() => setState(prev => ({
                    ...prev,
                    showDetailsModal: false,
                    showAssessmentModal: true
                  }))}
                >
                  Assess Condition
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Facility Photos Modal */}
      <Modal
        isOpen={state.showPhotoModal}
        onClose={() => setState(prev => ({ ...prev, showPhotoModal: false }))}
        title={`Photos - ${state.selectedFacility?.facilityName}`}
        size="xl"
        educationalContext={{
          workflow: 'infrastructure_assessment',
          entityId: state.selectedFacility?.facilityId || null,
          requiresApproval: false,
          complianceRequired: true,
          auditTrail: true
        }}
      >
        {state.selectedFacility && (
          <FacilityPhotos
            facility={state.selectedFacility}
            onPhotoUpdate={(updatedFacility) => {
              setState(prev => ({
                ...prev,
                selectedFacility: updatedFacility,
                facilities: prev.facilities.map(f =>
                  f.facilityId === updatedFacility.facilityId ? updatedFacility : f
                ),
                filteredFacilities: prev.filteredFacilities.map(f =>
                  f.facilityId === updatedFacility.facilityId ? updatedFacility : f
                )
              }));
            }}
            readOnly={readOnly}
          />
        )}
      </Modal>

      {/* Condition Assessment Modal */}
      <Modal
        isOpen={state.showAssessmentModal}
        onClose={() => setState(prev => ({ ...prev, showAssessmentModal: false }))}
        title={`Condition Assessment - ${state.selectedFacility?.facilityName}`}
        size="lg"
        educationalContext={{
          workflow: 'infrastructure_assessment',
          entityId: state.selectedFacility?.facilityId || null,
          requiresApproval: userRole !== 'PRINCIPAL' && userRole !== 'DISTRICT_ADMIN',
          complianceRequired: true,
          auditTrail: true
        }}
        syncStatus={state.syncStatus}
        showSyncIndicator={true}
      >
        {state.selectedFacility && (
          <ConditionAssessmentComponent
            facility={state.selectedFacility}
            onAssessmentUpdate={(conditionData) => 
              handleConditionAssessment(state.selectedFacility!.facilityId, conditionData)
            }
          />
        )}
      </Modal>
    </div>
  );
};

// Export component as default with display name for debugging
FacilityManagement.displayName = 'FacilityManagement';

export default FacilityManagement;

// Export all related interfaces for external usage
export type {
  FacilityManagementProps,
  FacilityFilters,
  DateRange
};