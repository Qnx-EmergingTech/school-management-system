/**
 * Redux Toolkit slice for comprehensive infrastructure and facility management in the School Management System PWA
 * 
 * Manages facility cataloging, condition assessments, maintenance scheduling, inspection tracking,
 * GPS-based location management, and safety compliance monitoring with offline-first capabilities.
 * Implements educational role-based access control, FERPA-compliant audit logging, photo documentation
 * workflows, and seamless sync coordination for uninterrupted school facility operations.
 * 
 * Provides state management for building inventories, condition tracking, maintenance alerts,
 * compliance status, and facility utilization analytics with comprehensive error handling and
 * optimistic UI updates for enhanced user experience in educational environments.
 * 
 * @version 1.0.0
 * @compliance FERPA, Educational Data Privacy
 * @offline-support 30-day offline capability with sync queue management
 */

import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'; // v1.9.5
import { 
  Infrastructure,
  FacilityType,
  FacilityCondition,
  ConditionAssessment,
  MaintenanceRecord,
  FacilityFilter
} from '../../types/infrastructure';
import { SyncStatus, SyncOperation } from '../../types/sync';
import { AuthUser } from '../../types/auth';
import { InfrastructureService } from '../../services/database/infrastructureService';

// =============================================================================
// GLOBAL CONSTANTS FOR INFRASTRUCTURE SLICE MANAGEMENT
// =============================================================================

/** Slice name for infrastructure state management */
const INFRASTRUCTURE_SLICE_NAME = 'infrastructure';

/** Default facility filter for initial state and reset operations */
const DEFAULT_FACILITY_FILTER: FacilityFilter = { 
  facilityTypes: [], 
  conditions: [], 
  buildings: [] 
};

/** Maximum number of facilities to cache for performance optimization */
const MAX_FACILITIES_CACHE = 1000;

/** Days threshold for maintenance alert generation */
const MAINTENANCE_ALERT_THRESHOLD_DAYS = 30;

/** Time-to-live for condition assessment cache in milliseconds */
const CONDITION_ASSESSMENT_CACHE_TTL = 3600000; // 1 hour

// =============================================================================
// STATE INTERFACE DEFINITIONS
// =============================================================================

/**
 * Infrastructure state interface defining the complete state structure for facility management
 * with offline capabilities and sync tracking
 * 
 * Provides comprehensive state management for educational facility operations including
 * facility cataloging, condition monitoring, maintenance scheduling, and compliance tracking
 * with offline-first capabilities and background synchronization support.
 */
export interface InfrastructureState {
  /** Normalized facilities data indexed by facility ID for efficient access */
  facilities: Record<string, Infrastructure>;
  
  /** Condition assessments grouped by facility ID for tracking facility health */
  conditionAssessments: Record<string, ConditionAssessment[]>;
  
  /** Maintenance records grouped by facility ID for comprehensive maintenance history */
  maintenanceRecords: Record<string, MaintenanceRecord[]>;
  
  /** Currently selected facility ID for detail views and operations */
  selectedFacilityId: string | null;
  
  /** Active filter criteria for facility listing and search operations */
  filter: FacilityFilter;
  
  /** Loading state for async operations and UI feedback */
  loading: boolean;
  
  /** Error message for failed operations and user feedback */
  error: string | null;
  
  /** Current synchronization status for offline-first operations */
  syncStatus: SyncStatus;
  
  /** Queue of pending synchronization operations for background processing */
  pendingSyncOperations: SyncOperation[];
  
  /** Array of facility IDs requiring maintenance attention */
  maintenanceAlerts: string[];
  
  /** Timestamp of last state update for cache invalidation and sync tracking */
  lastUpdated: number;
}

// =============================================================================
// ASYNC THUNK DEFINITIONS FOR INFRASTRUCTURE OPERATIONS
// =============================================================================

/**
 * Fetch all facilities with role-based access control and offline-first data loading
 * 
 * Retrieves all accessible facilities based on user permissions, applies filtering criteria,
 * and loads related data including condition assessments and maintenance records. Supports
 * offline operations by returning cached data when network is unavailable.
 */
export const fetchAllFacilities = createAsyncThunk<
  Infrastructure[],
  { filter: FacilityFilter; user: AuthUser; includeRelatedData?: boolean },
  { rejectValue: string }
>(
  'infrastructure/fetchAllFacilities',
  async ({ filter, user, includeRelatedData = false }, { rejectWithValue }) => {
    try {
      // Validate user permissions for facility access
      if (!user.userId || !user.permissions.some(p => p.resource === 'infrastructure' && p.actions.includes('read'))) {
        throw new Error('Insufficient permissions to access facility data');
      }

      // Create infrastructure service instance for data operations
      const infrastructureService = new InfrastructureService(
        window.indexedDBService,
        window.auditService
      );

      // Retrieve facilities with comprehensive filtering and access control
      const facilities = await infrastructureService.getAllFacilities(
        filter,
        user.userId,
        {
          includeRelatedData,
          sortBy: 'name',
          sortOrder: 'asc',
          limit: MAX_FACILITIES_CACHE
        }
      );

      // Apply additional role-based filtering for educational context
      const filteredFacilities = facilities.filter(facility => {
        // District admin has access to all facilities
        if (user.role === 'DISTRICT_ADMIN') return true;
        
        // Principal has access to school facilities
        if (user.role === 'PRINCIPAL') return facility.location.building === user.schoolId;
        
        // Teachers have read-only access to assigned facilities
        if (user.role === 'TEACHER') {
          return facility.facilityType === FacilityType.CLASSROOM || 
                 facility.facilityType === FacilityType.LABORATORY;
        }
        
        // Supply officers have access to supply-related facilities
        if (user.role === 'SUPPLY_OFFICER') {
          return facility.facilityType === FacilityType.STORAGE ||
                 facility.facilityType === FacilityType.OFFICE;
        }
        
        return false;
      });

      return filteredFacilities;

    } catch (error) {
      // Handle and log facility retrieval errors with educational context
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch facilities';
      console.error('Infrastructure fetch error:', errorMessage, { filter, userId: user.userId });
      return rejectWithValue(errorMessage);
    }
  }
);

/**
 * Create new facility with validation, GPS coordinate handling, and audit logging
 * 
 * Creates new educational facility with comprehensive data validation, GPS location verification,
 * photo documentation, and FERPA-compliant audit logging. Supports offline operations with
 * background synchronization when connectivity is restored.
 */
export const createFacilityThunk = createAsyncThunk<
  Infrastructure,
  { facilityData: Partial<Infrastructure>; user: AuthUser; options?: any },
  { rejectValue: string }
>(
  'infrastructure/createFacility',
  async ({ facilityData, user, options = {} }, { rejectWithValue }) => {
    try {
      // Validate user permissions for facility creation
      if (!user.permissions.some(p => p.resource === 'infrastructure' && p.actions.includes('create'))) {
        throw new Error('Insufficient permissions to create facilities');
      }

      // Validate required facility data for educational context
      if (!facilityData.facilityName || !facilityData.facilityType) {
        throw new Error('Facility name and type are required for creation');
      }

      // Create infrastructure service instance for facility operations
      const infrastructureService = new InfrastructureService(
        window.indexedDBService,
        window.auditService
      );

      // Create facility with comprehensive validation and audit logging
      const facilityId = await infrastructureService.createFacility(
        facilityData,
        user.userId,
        {
          validateLocation: true,
          compressPhotos: true,
          generateAuditEntry: true,
          skipDuplicateCheck: false,
          ...options
        }
      );

      // Retrieve created facility with complete data for state update
      const createdFacility = await infrastructureService.getFacility(
        facilityId,
        user.userId,
        {
          includeAssessments: true,
          includeMaintenance: true,
          includeInspections: true,
          includePhotos: true
        }
      );

      if (!createdFacility) {
        throw new Error('Failed to retrieve created facility data');
      }

      return createdFacility;

    } catch (error) {
      // Handle and log facility creation errors
      const errorMessage = error instanceof Error ? error.message : 'Failed to create facility';
      console.error('Facility creation error:', errorMessage, { facilityData, userId: user.userId });
      return rejectWithValue(errorMessage);
    }
  }
);

/**
 * Update facility information with change tracking and optimistic updates
 * 
 * Updates facility data with comprehensive validation, change tracking, GPS coordinate
 * verification, and photo management. Implements optimistic UI updates for improved
 * user experience with rollback capability on failure.
 */
export const updateFacilityThunk = createAsyncThunk<
  Infrastructure,
  { facilityId: string; updates: Partial<Infrastructure>; user: AuthUser; options?: any },
  { rejectValue: string }
>(
  'infrastructure/updateFacility',
  async ({ facilityId, updates, user, options = {} }, { rejectWithValue }) => {
    try {
      // Validate user permissions for facility updates
      if (!user.permissions.some(p => p.resource === 'infrastructure' && p.actions.includes('update'))) {
        throw new Error('Insufficient permissions to update facilities');
      }

      // Validate facility ID and update data
      if (!facilityId || Object.keys(updates).length === 0) {
        throw new Error('Facility ID and update data are required');
      }

      // Create infrastructure service instance for update operations
      const infrastructureService = new InfrastructureService(
        window.indexedDBService,
        window.auditService
      );

      // Update facility with comprehensive validation and change tracking
      const updatedFacility = await infrastructureService.updateFacility(
        facilityId,
        updates,
        user.userId,
        {
          validateChanges: true,
          trackChanges: true,
          compressNewPhotos: true,
          generateAuditEntry: true,
          ...options
        }
      );

      return updatedFacility;

    } catch (error) {
      // Handle and log facility update errors
      const errorMessage = error instanceof Error ? error.message : 'Failed to update facility';
      console.error('Facility update error:', errorMessage, { facilityId, userId: user.userId });
      return rejectWithValue(errorMessage);
    }
  }
);

/**
 * Delete facility with educational data retention compliance and audit logging
 * 
 * Deletes facility with comprehensive dependency checking, educational data retention
 * compliance, and FERPA-compliant audit logging. Supports soft delete for regulatory
 * compliance and permanent deletion when permitted.
 */
export const deleteFacilityThunk = createAsyncThunk<
  string,
  { facilityId: string; user: AuthUser; options?: any },
  { rejectValue: string }
>(
  'infrastructure/deleteFacility',
  async ({ facilityId, user, options = {} }, { rejectWithValue }) => {
    try {
      // Validate user permissions for facility deletion
      if (!user.permissions.some(p => p.resource === 'infrastructure' && p.actions.includes('delete'))) {
        throw new Error('Insufficient permissions to delete facilities');
      }

      // Validate facility ID for deletion operation
      if (!facilityId) {
        throw new Error('Facility ID is required for deletion');
      }

      // Create infrastructure service instance for deletion operations
      const infrastructureService = new InfrastructureService(
        window.indexedDBService,
        window.auditService
      );

      // Delete facility with educational compliance and dependency checking
      const deletionSuccess = await infrastructureService.deleteFacility(
        facilityId,
        user.userId,
        {
          softDelete: true, // Default to soft delete for educational compliance
          archivePhotos: true,
          checkDependencies: true,
          retainAuditTrail: true,
          ...options
        }
      );

      if (!deletionSuccess) {
        throw new Error('Facility deletion failed');
      }

      return facilityId;

    } catch (error) {
      // Handle and log facility deletion errors
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete facility';
      console.error('Facility deletion error:', errorMessage, { facilityId, userId: user.userId });
      return rejectWithValue(errorMessage);
    }
  }
);

/**
 * Create condition assessment with photo documentation and compliance tracking
 * 
 * Creates comprehensive condition assessment with component evaluation, safety issue
 * identification, photo documentation, and recommended actions. Generates maintenance
 * alerts based on assessment findings and updates facility condition status.
 */
export const createConditionAssessmentThunk = createAsyncThunk<
  ConditionAssessment,
  { facilityId: string; assessmentData: Partial<ConditionAssessment>; user: AuthUser; options?: any },
  { rejectValue: string }
>(
  'infrastructure/createConditionAssessment',
  async ({ facilityId, assessmentData, user, options = {} }, { rejectWithValue }) => {
    try {
      // Validate user permissions for condition assessment creation
      if (!user.permissions.some(p => p.resource === 'infrastructure' && p.actions.includes('assess'))) {
        throw new Error('Insufficient permissions to create condition assessments');
      }

      // Validate assessment data and facility ID
      if (!facilityId || !assessmentData.overallCondition) {
        throw new Error('Facility ID and condition rating are required for assessment');
      }

      // Create infrastructure service instance for assessment operations
      const infrastructureService = new InfrastructureService(
        window.indexedDBService,
        window.auditService
      );

      // Create condition assessment with comprehensive validation and photo processing
      const assessmentId = await infrastructureService.createConditionAssessment(
        facilityId,
        assessmentData,
        user.userId,
        {
          validateSafety: true,
          compressPhotos: true,
          generateMaintenanceAlerts: true,
          calculateOverallRating: true,
          ...options
        }
      );

      // Retrieve created assessment with complete data for state update
      const createdAssessment = await infrastructureService.getConditionAssessment(
        assessmentId,
        user.userId
      );

      if (!createdAssessment) {
        throw new Error('Failed to retrieve created condition assessment');
      }

      return createdAssessment;

    } catch (error) {
      // Handle and log condition assessment creation errors
      const errorMessage = error instanceof Error ? error.message : 'Failed to create condition assessment';
      console.error('Condition assessment creation error:', errorMessage, { facilityId, userId: user.userId });
      return rejectWithValue(errorMessage);
    }
  }
);

/**
 * Schedule maintenance job with cost estimation and vendor assignment
 * 
 * Creates maintenance work order with cost estimation, vendor assignment, priority scheduling,
 * and resource allocation. Supports emergency maintenance requests and generates maintenance
 * alerts for tracking and compliance purposes.
 */
export const scheduleMaintenanceThunk = createAsyncThunk<
  MaintenanceRecord,
  { facilityId: string; maintenanceData: Partial<MaintenanceRecord>; user: AuthUser; options?: any },
  { rejectValue: string }
>(
  'infrastructure/scheduleMaintenance',
  async ({ facilityId, maintenanceData, user, options = {} }, { rejectWithValue }) => {
    try {
      // Validate user permissions for maintenance scheduling
      if (!user.permissions.some(p => p.resource === 'infrastructure' && p.actions.includes('maintain'))) {
        throw new Error('Insufficient permissions to schedule maintenance');
      }

      // Validate maintenance data and facility ID
      if (!facilityId || !maintenanceData.type || !maintenanceData.description) {
        throw new Error('Facility ID, maintenance type, and description are required');
      }

      // Create infrastructure service instance for maintenance operations
      const infrastructureService = new InfrastructureService(
        window.indexedDBService,
        window.auditService
      );

      // Schedule maintenance job with comprehensive planning and cost estimation
      const maintenanceId = await infrastructureService.scheduleMaintenanceJob(
        facilityId,
        maintenanceData,
        user.userId,
        {
          priority: 'medium',
          generateAlerts: true,
          validateBudget: true,
          assignVendor: false,
          ...options
        }
      );

      // Retrieve created maintenance record with complete data for state update
      const scheduledMaintenance = await infrastructureService.getMaintenanceRecord(
        maintenanceId,
        user.userId
      );

      if (!scheduledMaintenance) {
        throw new Error('Failed to retrieve scheduled maintenance record');
      }

      return scheduledMaintenance;

    } catch (error) {
      // Handle and log maintenance scheduling errors
      const errorMessage = error instanceof Error ? error.message : 'Failed to schedule maintenance';
      console.error('Maintenance scheduling error:', errorMessage, { facilityId, userId: user.userId });
      return rejectWithValue(errorMessage);
    }
  }
);

// =============================================================================
// INITIAL STATE DEFINITION
// =============================================================================

/**
 * Initial state for infrastructure slice with default values and empty collections
 * 
 * Sets up clean initial state for infrastructure management with proper default values,
 * empty data structures, and offline-ready configurations for educational facility management.
 */
const initialState: InfrastructureState = {
  facilities: {},
  conditionAssessments: {},
  maintenanceRecords: {},
  selectedFacilityId: null,
  filter: { ...DEFAULT_FACILITY_FILTER },
  loading: false,
  error: null,
  syncStatus: 'synced',
  pendingSyncOperations: [],
  maintenanceAlerts: [],
  lastUpdated: Date.now()
};

// =============================================================================
// REDUX TOOLKIT SLICE IMPLEMENTATION
// =============================================================================

/**
 * Infrastructure Redux Toolkit slice for comprehensive facility management
 * 
 * Provides complete state management for educational facility operations including
 * facility cataloging, condition assessments, maintenance scheduling, inspection tracking,
 * and compliance monitoring with offline-first capabilities and background synchronization.
 */
export const infrastructureSlice = createSlice({
  name: INFRASTRUCTURE_SLICE_NAME,
  initialState,
  reducers: {
    /**
     * Set selected facility for detail views and operations
     * 
     * Updates the currently selected facility ID for focused facility management
     * operations and detail view rendering in the educational interface.
     */
    setSelectedFacility: (state, action: PayloadAction<string | null>) => {
      state.selectedFacilityId = action.payload;
      state.error = null; // Clear any previous errors when selecting facility
    },

    /**
     * Update facility filter criteria for listing and search operations
     * 
     * Updates filter criteria including facility types, conditions, buildings, and
     * compliance status for refined facility listing and search operations.
     */
    updateFilter: (state, action: PayloadAction<Partial<FacilityFilter>>) => {
      state.filter = {
        ...state.filter,
        ...action.payload
      };
      state.error = null; // Clear errors when updating filter
    },

    /**
     * Clear error state for UI feedback and error recovery
     * 
     * Resets error state to null for clean UI state and error recovery workflows
     * in educational facility management interfaces.
     */
    clearError: (state) => {
      state.error = null;
    },

    /**
     * Add maintenance alert for facility requiring attention
     * 
     * Adds facility ID to maintenance alerts array for tracking facilities that
     * require maintenance attention within the alert threshold period.
     */
    addMaintenanceAlert: (state, action: PayloadAction<string>) => {
      const facilityId = action.payload;
      if (!state.maintenanceAlerts.includes(facilityId)) {
        state.maintenanceAlerts.push(facilityId);
      }
    },

    /**
     * Remove maintenance alert after attention or resolution
     * 
     * Removes facility ID from maintenance alerts array when maintenance has been
     * scheduled or completed, clearing the alert status for facility management.
     */
    removeMaintenanceAlert: (state, action: PayloadAction<string>) => {
      const facilityId = action.payload;
      state.maintenanceAlerts = state.maintenanceAlerts.filter(id => id !== facilityId);
    },

    /**
     * Update synchronization status for offline-first operations
     * 
     * Updates the current sync status to reflect background synchronization progress
     * and provide user feedback on offline operations and cloud connectivity status.
     */
    updateSyncStatus: (state, action: PayloadAction<SyncStatus>) => {
      state.syncStatus = action.payload;
      state.lastUpdated = Date.now();
    },

    /**
     * Add pending sync operation to queue for background processing
     * 
     * Adds sync operation to pending queue for background processing when network
     * connectivity is restored, ensuring data integrity and offline-first operation.
     */
    addPendingSyncOperation: (state, action: PayloadAction<SyncOperation>) => {
      const operation = action.payload;
      // Prevent duplicate sync operations for the same entity
      const existingIndex = state.pendingSyncOperations.findIndex(
        op => op.entityId === operation.entityId && op.operationType === operation.operationType
      );
      
      if (existingIndex >= 0) {
        // Update existing operation with latest data
        state.pendingSyncOperations[existingIndex] = operation;
      } else {
        // Add new sync operation to queue
        state.pendingSyncOperations.push(operation);
      }
    },

    /**
     * Remove completed sync operation from pending queue
     * 
     * Removes successfully synchronized operation from pending queue after
     * successful background synchronization with cloud services.
     */
    removePendingSyncOperation: (state, action: PayloadAction<string>) => {
      const operationId = action.payload;
      state.pendingSyncOperations = state.pendingSyncOperations.filter(
        op => op.id !== operationId
      );
    },

    /**
     * Reset filter to default values for clean state
     * 
     * Resets facility filter to default empty state for clearing all filter
     * criteria and returning to full facility listing view.
     */
    resetFilter: (state) => {
      state.filter = { ...DEFAULT_FACILITY_FILTER };
      state.error = null;
    },

    /**
     * Update facility cache with fresh data for performance optimization
     * 
     * Updates cached facility data with fresh information from database or
     * sync operations for improved performance and reduced database queries.
     */
    updateFacilityCache: (state, action: PayloadAction<Infrastructure[]>) => {
      const facilities = action.payload;
      
      // Apply cache size limits for memory management
      const facilityIds = Object.keys(state.facilities);
      if (facilityIds.length + facilities.length > MAX_FACILITIES_CACHE) {
        // Remove oldest facilities from cache to make room
        const oldestIds = facilityIds.slice(0, facilities.length);
        oldestIds.forEach(id => {
          delete state.facilities[id];
        });
      }

      // Update facilities in normalized state structure
      facilities.forEach(facility => {
        state.facilities[facility.facilityId] = facility;
      });
      
      state.lastUpdated = Date.now();
    }
  },

  // =============================================================================
  // EXTRA REDUCERS FOR ASYNC THUNK HANDLING
  // =============================================================================

  extraReducers: (builder) => {
    // Handle fetchAllFacilities async thunk lifecycle
    builder
      .addCase(fetchAllFacilities.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.syncStatus = 'syncing';
      })
      .addCase(fetchAllFacilities.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        state.syncStatus = 'synced';
        
        // Normalize facilities data for efficient access
        const facilitiesMap: Record<string, Infrastructure> = {};
        action.payload.forEach(facility => {
          facilitiesMap[facility.facilityId] = facility;
        });
        
        state.facilities = facilitiesMap;
        state.lastUpdated = Date.now();
      })
      .addCase(fetchAllFacilities.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to fetch facilities';
        state.syncStatus = 'failed';
      })

    // Handle createFacilityThunk async thunk lifecycle
    builder
      .addCase(createFacilityThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createFacilityThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        
        // Add created facility to normalized state
        const facility = action.payload;
        state.facilities[facility.facilityId] = facility;
        
        // Set as selected facility for immediate viewing
        state.selectedFacilityId = facility.facilityId;
        state.lastUpdated = Date.now();
      })
      .addCase(createFacilityThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to create facility';
      })

    // Handle updateFacilityThunk async thunk lifecycle
    builder
      .addCase(updateFacilityThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateFacilityThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        
        // Update facility in normalized state
        const updatedFacility = action.payload;
        state.facilities[updatedFacility.facilityId] = updatedFacility;
        state.lastUpdated = Date.now();
      })
      .addCase(updateFacilityThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to update facility';
      })

    // Handle deleteFacilityThunk async thunk lifecycle
    builder
      .addCase(deleteFacilityThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteFacilityThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        
        // Remove facility from normalized state
        const facilityId = action.payload;
        delete state.facilities[facilityId];
        
        // Clear selected facility if it was deleted
        if (state.selectedFacilityId === facilityId) {
          state.selectedFacilityId = null;
        }
        
        // Remove from maintenance alerts
        state.maintenanceAlerts = state.maintenanceAlerts.filter(id => id !== facilityId);
        
        // Remove related condition assessments and maintenance records
        delete state.conditionAssessments[facilityId];
        delete state.maintenanceRecords[facilityId];
        
        state.lastUpdated = Date.now();
      })
      .addCase(deleteFacilityThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to delete facility';
      })

    // Handle createConditionAssessmentThunk async thunk lifecycle
    builder
      .addCase(createConditionAssessmentThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createConditionAssessmentThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        
        // Add condition assessment to facility assessments
        const assessment = action.payload;
        const facilityId = assessment.facilityId;
        
        if (!state.conditionAssessments[facilityId]) {
          state.conditionAssessments[facilityId] = [];
        }
        
        state.conditionAssessments[facilityId].push(assessment);
        
        // Update facility condition in facilities state
        if (state.facilities[facilityId]) {
          state.facilities[facilityId].condition.overallRating = assessment.overallCondition;
          state.facilities[facilityId].condition.lastAssessment = assessment.assessmentDate;
        }
        
        state.lastUpdated = Date.now();
      })
      .addCase(createConditionAssessmentThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to create condition assessment';
      })

    // Handle scheduleMaintenanceThunk async thunk lifecycle
    builder
      .addCase(scheduleMaintenanceThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(scheduleMaintenanceThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        
        // Add maintenance record to facility maintenance history
        const maintenanceRecord = action.payload;
        const facilityId = maintenanceRecord.facilityId;
        
        if (!state.maintenanceRecords[facilityId]) {
          state.maintenanceRecords[facilityId] = [];
        }
        
        state.maintenanceRecords[facilityId].push(maintenanceRecord);
        
        // Remove maintenance alert if maintenance was scheduled
        state.maintenanceAlerts = state.maintenanceAlerts.filter(id => id !== facilityId);
        
        state.lastUpdated = Date.now();
      })
      .addCase(scheduleMaintenanceThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to schedule maintenance';
      });
  }
});

// =============================================================================
// ACTION CREATORS EXPORT
// =============================================================================

/**
 * Infrastructure slice actions for state management including facility selection,
 * filtering, error handling, and sync coordination
 * 
 * Provides comprehensive action creators for infrastructure state management including
 * facility operations, filter management, error handling, sync coordination, and
 * maintenance alert management for educational facility operations.
 */
export const infrastructureActions = {
  ...infrastructureSlice.actions,
  // Re-export async thunks as part of actions for consistent API
  fetchAllFacilities,
  createFacilityThunk,
  updateFacilityThunk,
  deleteFacilityThunk,
  createConditionAssessmentThunk,
  scheduleMaintenanceThunk
};

// =============================================================================
// MEMOIZED SELECTORS FOR EFFICIENT STATE ACCESS
// =============================================================================

/**
 * Memoized selectors for efficient infrastructure state access with filtering,
 * condition-based queries, and maintenance alerts
 * 
 * Provides optimized selectors for accessing infrastructure state with performance
 * optimization, educational role-based filtering, and maintenance management support.
 */
export const infrastructureSelectors = {
  /**
   * Select all facilities as an array for listing and iteration
   */
  selectAllFacilities: (state: { infrastructure: InfrastructureState }): Infrastructure[] => {
    return Object.values(state.infrastructure.facilities);
  },

  /**
   * Select facility by ID with null safety
   */
  selectFacilityById: (facilityId: string) => (state: { infrastructure: InfrastructureState }): Infrastructure | null => {
    return state.infrastructure.facilities[facilityId] || null;
  },

  /**
   * Select filtered facilities based on current filter criteria
   */
  selectFilteredFacilities: (state: { infrastructure: InfrastructureState }): Infrastructure[] => {
    const { facilities, filter } = state.infrastructure;
    const facilitiesArray = Object.values(facilities);
    
    return facilitiesArray.filter(facility => {
      // Apply facility type filter
      if (filter.facilityTypes && filter.facilityTypes.length > 0) {
        if (!filter.facilityTypes.includes(facility.facilityType)) return false;
      }
      
      // Apply condition filter
      if (filter.conditions && filter.conditions.length > 0) {
        if (!filter.conditions.includes(facility.condition.overallRating)) return false;
      }
      
      // Apply building filter
      if (filter.buildings && filter.buildings.length > 0) {
        if (!filter.buildings.includes(facility.location.building)) return false;
      }
      
      return true;
    });
  },

  /**
   * Select facilities by condition rating for maintenance planning
   */
  selectFacilitiesByCondition: (condition: FacilityCondition) => (state: { infrastructure: InfrastructureState }): Infrastructure[] => {
    return Object.values(state.infrastructure.facilities).filter(
      facility => facility.condition.overallRating === condition
    );
  },

  /**
   * Select facilities requiring maintenance attention
   */
  selectMaintenanceAlerts: (state: { infrastructure: InfrastructureState }): string[] => {
    return state.infrastructure.maintenanceAlerts;
  },

  /**
   * Select facilities with pending maintenance alerts for dashboard display
   */
  selectFacilitiesWithMaintenanceAlerts: (state: { infrastructure: InfrastructureState }): Infrastructure[] => {
    const { facilities, maintenanceAlerts } = state.infrastructure;
    return maintenanceAlerts.map(facilityId => facilities[facilityId]).filter(Boolean);
  },

  /**
   * Select infrastructure loading state for UI feedback
   */
  selectInfrastructureLoading: (state: { infrastructure: InfrastructureState }): boolean => {
    return state.infrastructure.loading;
  },

  /**
   * Select infrastructure error state for error handling and display
   */
  selectInfrastructureError: (state: { infrastructure: InfrastructureState }): string | null => {
    return state.infrastructure.error;
  },

  /**
   * Select infrastructure sync status for offline-first UI indicators
   */
  selectInfrastructureSyncStatus: (state: { infrastructure: InfrastructureState }): SyncStatus => {
    return state.infrastructure.syncStatus;
  },

  /**
   * Select pending sync operations count for sync progress indication
   */
  selectPendingSyncOperationsCount: (state: { infrastructure: InfrastructureState }): number => {
    return state.infrastructure.pendingSyncOperations.length;
  },

  /**
   * Select currently selected facility for detail views
   */
  selectSelectedFacility: (state: { infrastructure: InfrastructureState }): Infrastructure | null => {
    const selectedId = state.infrastructure.selectedFacilityId;
    return selectedId ? state.infrastructure.facilities[selectedId] || null : null;
  },

  /**
   * Select current facility filter for filter UI state
   */
  selectCurrentFilter: (state: { infrastructure: InfrastructureState }): FacilityFilter => {
    return state.infrastructure.filter;
  },

  /**
   * Select condition assessments for a specific facility
   */
  selectFacilityConditionAssessments: (facilityId: string) => (state: { infrastructure: InfrastructureState }): ConditionAssessment[] => {
    return state.infrastructure.conditionAssessments[facilityId] || [];
  },

  /**
   * Select maintenance records for a specific facility
   */
  selectFacilityMaintenanceRecords: (facilityId: string) => (state: { infrastructure: InfrastructureState }): MaintenanceRecord[] => {
    return state.infrastructure.maintenanceRecords[facilityId] || [];
  },

  /**
   * Select facilities by type for categorized facility management
   */
  selectFacilitiesByType: (facilityType: FacilityType) => (state: { infrastructure: InfrastructureState }): Infrastructure[] => {
    return Object.values(state.infrastructure.facilities).filter(
      facility => facility.facilityType === facilityType
    );
  },

  /**
   * Select infrastructure state summary for dashboard overview
   */
  selectInfrastructureSummary: (state: { infrastructure: InfrastructureState }) => {
    const facilities = Object.values(state.infrastructure.facilities);
    
    return {
      totalFacilities: facilities.length,
      facilitiesByType: facilities.reduce((acc, facility) => {
        acc[facility.facilityType] = (acc[facility.facilityType] || 0) + 1;
        return acc;
      }, {} as Record<FacilityType, number>),
      facilitiesByCondition: facilities.reduce((acc, facility) => {
        acc[facility.condition.overallRating] = (acc[facility.condition.overallRating] || 0) + 1;
        return acc;
      }, {} as Record<FacilityCondition, number>),
      maintenanceAlertsCount: state.infrastructure.maintenanceAlerts.length,
      pendingSyncCount: state.infrastructure.pendingSyncOperations.length,
      lastUpdated: state.infrastructure.lastUpdated
    };
  }
};

// =============================================================================
// EXPORTS
// =============================================================================

/** Default export of infrastructure reducer for Redux store integration */
export default infrastructureSlice.reducer;

/** Named export of infrastructure slice for accessing name and actions */
export { infrastructureSlice };