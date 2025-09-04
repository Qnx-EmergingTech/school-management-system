/**
 * Redux Toolkit Synchronization Slice for School Management System PWA
 * 
 * Provides comprehensive offline-first data synchronization state management with educational
 * workflow prioritization, intelligent conflict resolution, FERPA-compliant audit logging,
 * and seamless online/offline transitions. Orchestrates sync operations with educational
 * context awareness, background sync coordination, and real-time sync status tracking
 * for uninterrupted educational operations in resource-constrained environments.
 * 
 * Features:
 * - Offline-first synchronization with PWA service worker integration
 * - Educational workflow prioritization and compliance tracking
 * - Intelligent conflict resolution with manual intervention support
 * - FERPA/COPPA compliant audit logging and data protection
 * - Network-aware adaptive sync strategies with performance optimization
 * - Comprehensive error handling with educational context preservation
 * - Real-time sync statistics and educational metrics
 * 
 * @fileoverview Redux sync slice for educational PWA offline operations
 * @version 2.1.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// External imports - Redux Toolkit for state management
import { createSlice, createAsyncThunk, PayloadAction, createSelector } from '@reduxjs/toolkit'; // v1.9.5

// Internal type imports for comprehensive sync functionality
import type {
  SyncState,
  SyncOperation,
  SyncResult,
  SyncConfiguration,
  ConflictResolution,
  SyncStatistics,
  NetworkStatus,
  SyncStatus,
  SyncPriority,
  SyncEntityType,
  EducationalContext,
  SyncError,
  SyncBatch,
  EducationalSyncMetrics,
  SyncPerformanceMetrics,
  ComplianceStatus,
  EducationalValidationResult,
  SyncAuditEntry
} from '../../types/sync';

// Internal service imports for sync orchestration and error handling
import { SyncEngine } from '../../services/sync/syncEngine';
import { handleError } from '../../utils/errorHandling';

// Internal configuration imports for sync parameters and educational rules
import { SYNC_CONFIG } from '../../constants/config';

// Global constants for sync slice configuration
const SYNC_SLICE_NAME = 'sync';
const DEFAULT_SYNC_BATCH_SIZE = 50;
const MAX_CONCURRENT_OPERATIONS = 3;
const EDUCATIONAL_PRIORITY_WEIGHT = 2.0;
const SYNC_QUEUE_LIMIT = 1000;
const CONFLICT_RESOLUTION_TIMEOUT = 300000; // 5 minutes
const NETWORK_CHECK_INTERVAL = 30000; // 30 seconds
const SYNC_STATISTICS_UPDATE_INTERVAL = 60000; // 1 minute

// =============================================================================
// INITIAL STATE FACTORY
// =============================================================================

/**
 * Create initial synchronization state for Redux store with educational defaults,
 * offline capabilities, and comprehensive sync coordination settings for school
 * management operations.
 * 
 * @returns Initial sync state with educational defaults and offline-first configuration
 */
function createInitialSyncState(): SyncState {
  // Initialize sync status to 'idle' for clean initial state
  const status: SyncStatus = 'idle';
  
  // Set empty operations map for sync operation tracking
  const operations: Record<string, SyncOperation> = {};
  
  // Create empty sync queue array for educational priority-based queuing
  const queue: SyncOperation[] = [];
  
  // Initialize empty conflicts array for conflict resolution management
  const conflicts: ConflictResolution[] = [];
  
  // Set up default sync statistics with zero values for educational metrics
  const statistics: SyncStatistics = {
    totalOperations: 0,
    successfulOperations: 0,
    failedOperations: 0,
    conflictsDetected: 0,
    conflictsResolved: 0,
    averageExecutionTime: 0,
    averageBatchSize: 0,
    totalDataSynced: 0,
    networkEfficiency: 0,
    educationalMetrics: {
      studentsAffected: 0,
      classesAffected: 0,
      attendanceRecordsSynced: 0,
      enrollmentChangesSynced: 0,
      supplyAllocationsSynced: 0,
      emergencyUpdatesSynced: 0,
      complianceViolations: 0,
      parentNotificationsSent: 0,
      workflowCompletionRate: 0,
      userSatisfactionScore: null
    },
    complianceMetrics: {
      ferpaCompliantOperations: 0,
      ferpaViolations: 0,
      coppaCompliantOperations: 0,
      coppaViolations: 0,
      auditTrailCompleteness: 0,
      dataClassificationAccuracy: 0,
      consentValidationRate: 0,
      accessControlViolations: 0
    },
    performanceMetrics: {
      averageLatency: 0,
      throughputPerSecond: 0,
      networkUtilization: 0,
      memoryUsage: 0,
      cpuUsage: 0,
      storageEfficiency: 0,
      cacheHitRatio: 0,
      compressionRatio: 0
    },
    periodStart: Date.now(),
    periodEnd: Date.now(),
    lastUpdated: Date.now()
  };
  
  // Load default sync configuration with educational rules and compliance settings
  const configuration: SyncConfiguration = {
    syncFrequency: SYNC_CONFIG.educational.syncFrequency,
    batchSize: DEFAULT_SYNC_BATCH_SIZE,
    maxRetries: SYNC_CONFIG.maxRetries,
    retryDelay: SYNC_CONFIG.retryDelay,
    retryBackoffMultiplier: 2,
    maxRetryDelay: 30000,
    timeout: SYNC_CONFIG.timeout,
    conflictResolutionStrategy: SYNC_CONFIG.educational.conflictResolutionStrategy,
    networkAware: true,
    adaptiveBatching: true,
    priorityWeights: {
      emergency: 1000,
      critical: 800,
      high: 600,
      normal: 400,
      low: 200,
      background: 100
    },
    educationalRules: {
      attendancePriority: SyncPriority.HIGH,
      enrollmentPriority: SyncPriority.CRITICAL,
      emergencyDataPriority: SyncPriority.EMERGENCY,
      gradeSubmissionDeadlineAware: true,
      academicCalendarIntegration: true,
      parentNotificationRequired: true,
      bulkOperationLimits: {
        maxBatchSize: 100,
        maxConcurrentBatches: 3,
        maxDailyOperations: 10000,
        requireApprovalThreshold: 500,
        emergencyOverrideAllowed: true
      },
      conflictEscalationRules: {
        automaticResolutionTimeout: CONFLICT_RESOLUTION_TIMEOUT,
        manualReviewThreshold: 5,
        escalationHierarchy: ['teacher', 'principal', 'district_admin'],
        criticalDataEscalation: true,
        parentNotificationRequired: true
      },
      dataRetentionPolicies: {
        studentDataRetention: 7 * 365 * 24 * 60 * 60 * 1000, // 7 years
        attendanceDataRetention: 5 * 365 * 24 * 60 * 60 * 1000, // 5 years
        auditLogRetention: 10 * 365 * 24 * 60 * 60 * 1000, // 10 years
        syncHistoryRetention: 2 * 365 * 24 * 60 * 60 * 1000, // 2 years
        automaticPurgeEnabled: true,
        archiveBeforePurge: true
      }
    },
    complianceSettings: {
      ferpaAuditEnabled: true,
      coppaValidationEnabled: true,
      auditTrailRequired: true,
      dataClassificationRequired: true,
      consentValidationEnabled: true,
      accessLoggingEnabled: true,
      encryptionRequired: true,
      retentionPolicyEnforcement: true
    },
    performanceThresholds: {
      maxExecutionTime: 30000,
      maxBatchSize: DEFAULT_SYNC_BATCH_SIZE,
      maxConcurrentOperations: MAX_CONCURRENT_OPERATIONS,
      networkTimeoutThreshold: 10000,
      memoryUsageThreshold: 100 * 1024 * 1024, // 100MB
      errorRateThreshold: 0.05, // 5%
      conflictRateThreshold: 0.02 // 2%
    },
    offlineRetentionPeriod: 30 * 24 * 60 * 60 * 1000, // 30 days
    debugEnabled: false
  };
  
  // Initialize network status with offline state until network detection
  const networkStatus: NetworkStatus = {
    online: false,
    effectiveType: '4g',
    downlink: 0,
    rtt: 0,
    condition: 'offline',
    lastChecked: Date.now(),
    isStable: false,
    recommendedBatchSize: DEFAULT_SYNC_BATCH_SIZE,
    recommendedFrequency: 'every_fifteen_minutes'
  };
  
  // Set last sync timestamp to null for fresh initialization
  const lastSyncTimestamp: number | null = null;
  
  // Configure online status to false until network status is determined
  const isOnline: boolean = false;
  
  // Clear error state for clean sync initialization
  const error: string | null = null;
  
  // Return complete initial state for educational sync management
  return {
    status,
    operations,
    queue,
    conflicts,
    statistics,
    configuration,
    networkStatus,
    lastSyncTimestamp,
    isOnline,
    error
  };
}

// =============================================================================
// ASYNC THUNKS FOR SYNC OPERATIONS
// =============================================================================

/**
 * Comprehensive sync operation async thunk for educational data coordination,
 * conflict resolution, and FERPA-compliant audit logging with intelligent
 * error handling and recovery strategies.
 */
export const syncAsync = createAsyncThunk(
  `${SYNC_SLICE_NAME}/syncAsync`,
  async (
    payload: {
      entityType?: SyncEntityType;
      priority?: SyncPriority;
      educationalContext?: EducationalContext;
      forceSync?: boolean;
    } = {},
    { rejectWithValue, getState }
  ) => {
    try {
      const state = getState() as { sync: SyncState };
      const syncState = state.sync;
      
      // Initialize sync engine with current configuration
      const syncEngine = new SyncEngine(syncState.configuration);
      await syncEngine.start();
      
      // Execute comprehensive sync operation with educational context
      const syncResult = await syncEngine.sync({
        entityType: payload.entityType,
        priority: payload.priority || SyncPriority.NORMAL,
        educationalContext: payload.educationalContext,
        batchSize: syncState.configuration.batchSize,
        forceSync: payload.forceSync || false
      });
      
      return {
        success: syncResult.success,
        operationsProcessed: syncResult.operationsProcessed,
        conflicts: syncResult.conflicts || [],
        errors: syncResult.errors || [],
        statistics: await syncEngine.getStatistics(),
        timestamp: Date.now(),
        educationalValidation: syncResult.educationalValidation,
        complianceStatus: syncResult.complianceStatus
      };
    } catch (error) {
      // Handle sync errors with educational context preservation
      const errorResult = await handleError(error as Error, {
        educationalContext: payload.educationalContext,
        notifyUser: true,
        logError: true
      });
      
      return rejectWithValue({
        message: error instanceof Error ? error.message : 'Sync operation failed',
        errorId: errorResult.errorId,
        recoveryActions: errorResult.recoveryActions,
        timestamp: Date.now()
      });
    }
  }
);

/**
 * Educational sync operation queuing async thunk for priority handling
 * and offline capability with comprehensive error handling.
 */
export const enqueueOperationAsync = createAsyncThunk(
  `${SYNC_SLICE_NAME}/enqueueOperationAsync`,
  async (
    payload: {
      operation: Omit<SyncOperation, 'operationId' | 'timestamp' | 'retryCount' | 'status'>;
      educationalContext: EducationalContext;
    },
    { rejectWithValue, getState }
  ) => {
    try {
      const state = getState() as { sync: SyncState };
      const syncState = state.sync;
      
      // Initialize sync engine for operation queuing
      const syncEngine = new SyncEngine(syncState.configuration);
      
      // Create complete sync operation with educational metadata
      const completeOperation: SyncOperation = {
        ...payload.operation,
        operationId: `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: Date.now(),
        retryCount: 0,
        status: 'pending' as SyncStatus,
        educationalContext: payload.educationalContext
      };
      
      // Enqueue operation with educational priority handling
      const result = await syncEngine.enqueueOperation(completeOperation);
      
      return {
        operation: completeOperation,
        queuePosition: result.queuePosition,
        estimatedProcessingTime: result.estimatedProcessingTime,
        educationalPriorityApplied: result.educationalPriorityApplied,
        timestamp: Date.now()
      };
    } catch (error) {
      // Handle queuing errors with educational context
      const errorResult = await handleError(error as Error, {
        educationalContext: payload.educationalContext,
        notifyUser: false,
        logError: true
      });
      
      return rejectWithValue({
        message: error instanceof Error ? error.message : 'Operation queueing failed',
        errorId: errorResult.errorId,
        timestamp: Date.now()
      });
    }
  }
);

/**
 * Sync queue processing async thunk with educational priority sorting
 * and batch optimization for efficient sync operations.
 */
export const processQueueAsync = createAsyncThunk(
  `${SYNC_SLICE_NAME}/processQueueAsync`,
  async (
    payload: {
      batchSize?: number;
      educationalPriorityFirst?: boolean;
      maxConcurrent?: number;
    } = {},
    { rejectWithValue, getState }
  ) => {
    try {
      const state = getState() as { sync: SyncState };
      const syncState = state.sync;
      
      // Initialize sync engine for queue processing
      const syncEngine = new SyncEngine(syncState.configuration);
      
      // Process queue with educational priority and batch optimization
      const result = await syncEngine.processQueue({
        batchSize: payload.batchSize || syncState.configuration.batchSize,
        educationalPriorityFirst: payload.educationalPriorityFirst !== false,
        maxConcurrent: payload.maxConcurrent || MAX_CONCURRENT_OPERATIONS
      });
      
      return {
        processedCount: result.processedCount,
        successCount: result.successCount,
        failureCount: result.failureCount,
        conflictCount: result.conflictCount,
        remainingInQueue: result.remainingInQueue,
        educationalMetricsUpdate: result.educationalMetrics,
        processingTime: result.processingTime,
        timestamp: Date.now()
      };
    } catch (error) {
      // Handle queue processing errors with recovery guidance
      const errorResult = await handleError(error as Error, {
        notifyUser: true,
        logError: true,
        retryable: true
      });
      
      return rejectWithValue({
        message: error instanceof Error ? error.message : 'Queue processing failed',
        errorId: errorResult.errorId,
        recoveryActions: errorResult.recoveryActions,
        timestamp: Date.now()
      });
    }
  }
);

/**
 * Educational conflict resolution async thunk with FERPA compliance
 * and role-based resolution strategies for data integrity.
 */
export const resolveConflictsAsync = createAsyncThunk(
  `${SYNC_SLICE_NAME}/resolveConflictsAsync`,
  async (
    payload: {
      conflictIds: string[];
      resolutionStrategy?: string;
      educationalContext?: EducationalContext;
      userRole?: string;
    },
    { rejectWithValue, getState }
  ) => {
    try {
      const state = getState() as { sync: SyncState };
      const syncState = state.sync;
      
      // Initialize sync engine for conflict resolution
      const syncEngine = new SyncEngine(syncState.configuration);
      
      // Resolve conflicts with educational compliance and audit logging
      const result = await syncEngine.resolveConflicts({
        conflictIds: payload.conflictIds,
        strategy: payload.resolutionStrategy || syncState.configuration.conflictResolutionStrategy,
        educationalContext: payload.educationalContext,
        userRole: payload.userRole,
        auditRequired: syncState.configuration.complianceSettings.auditTrailRequired
      });
      
      return {
        resolvedConflicts: result.resolvedConflicts,
        remainingConflicts: result.remainingConflicts,
        manualReviewRequired: result.manualReviewRequired,
        educationalImpactAssessment: result.educationalImpact,
        complianceStatus: result.complianceStatus,
        auditEntries: result.auditEntries,
        timestamp: Date.now()
      };
    } catch (error) {
      // Handle conflict resolution errors with educational guidance
      const errorResult = await handleError(error as Error, {
        educationalContext: payload.educationalContext,
        notifyUser: true,
        logError: true
      });
      
      return rejectWithValue({
        message: error instanceof Error ? error.message : 'Conflict resolution failed',
        errorId: errorResult.errorId,
        recoveryActions: errorResult.recoveryActions,
        timestamp: Date.now()
      });
    }
  }
);

/**
 * Sync pause async thunk for graceful sync operation suspension
 * with educational entity type specificity.
 */
export const pauseSyncAsync = createAsyncThunk(
  `${SYNC_SLICE_NAME}/pauseSyncAsync`,
  async (
    payload: {
      entityType?: SyncEntityType;
      reason?: string;
      educationalContext?: EducationalContext;
    } = {},
    { rejectWithValue, getState }
  ) => {
    try {
      const state = getState() as { sync: SyncState };
      const syncState = state.sync;
      
      // Initialize sync engine for pause operation
      const syncEngine = new SyncEngine(syncState.configuration);
      
      // Pause sync operations with educational context preservation
      const result = await syncEngine.pauseSync({
        entityType: payload.entityType,
        reason: payload.reason || 'User requested pause',
        gracefulShutdown: true,
        preserveQueue: true
      });
      
      return {
        pausedOperations: result.pausedOperations,
        queuePreserved: result.queuePreserved,
        reason: payload.reason || 'User requested pause',
        timestamp: Date.now()
      };
    } catch (error) {
      // Handle pause errors with minimal user disruption
      const errorResult = await handleError(error as Error, {
        educationalContext: payload.educationalContext,
        notifyUser: false,
        logError: true
      });
      
      return rejectWithValue({
        message: error instanceof Error ? error.message : 'Sync pause failed',
        errorId: errorResult.errorId,
        timestamp: Date.now()
      });
    }
  }
);

/**
 * Sync resume async thunk for educational entity types with queue processing
 * and seamless operation continuation.
 */
export const resumeSyncAsync = createAsyncThunk(
  `${SYNC_SLICE_NAME}/resumeSyncAsync`,
  async (
    payload: {
      entityType?: SyncEntityType;
      processQueueImmediately?: boolean;
      educationalContext?: EducationalContext;
    } = {},
    { rejectWithValue, getState }
  ) => {
    try {
      const state = getState() as { sync: SyncState };
      const syncState = state.sync;
      
      // Initialize sync engine for resume operation
      const syncEngine = new SyncEngine(syncState.configuration);
      await syncEngine.start();
      
      // Resume sync operations with queue processing
      const result = await syncEngine.resumeSync({
        entityType: payload.entityType,
        processQueueImmediately: payload.processQueueImmediately !== false,
        educationalPriorityFirst: true
      });
      
      return {
        resumedOperations: result.resumedOperations,
        queueProcessingStarted: result.queueProcessingStarted,
        estimatedCatchupTime: result.estimatedCatchupTime,
        timestamp: Date.now()
      };
    } catch (error) {
      // Handle resume errors with user notification
      const errorResult = await handleError(error as Error, {
        educationalContext: payload.educationalContext,
        notifyUser: true,
        logError: true
      });
      
      return rejectWithValue({
        message: error instanceof Error ? error.message : 'Sync resume failed',
        errorId: errorResult.errorId,
        recoveryActions: errorResult.recoveryActions,
        timestamp: Date.now()
      });
    }
  }
);

/**
 * Sync statistics update async thunk for educational metrics
 * and performance insights with comprehensive analytics.
 */
export const updateSyncStatisticsAsync = createAsyncThunk(
  `${SYNC_SLICE_NAME}/updateSyncStatisticsAsync`,
  async (
    payload: {
      includeEducationalMetrics?: boolean;
      includePerformanceMetrics?: boolean;
      resetPeriod?: boolean;
    } = {},
    { rejectWithValue, getState }
  ) => {
    try {
      const state = getState() as { sync: SyncState };
      const syncState = state.sync;
      
      // Initialize sync engine for statistics collection
      const syncEngine = new SyncEngine(syncState.configuration);
      
      // Collect comprehensive sync statistics with educational insights
      const statistics = await syncEngine.getStatistics({
        includeEducationalMetrics: payload.includeEducationalMetrics !== false,
        includePerformanceMetrics: payload.includePerformanceMetrics !== false,
        resetPeriod: payload.resetPeriod || false
      });
      
      return {
        statistics,
        networkStatus: await syncEngine.getNetworkStatus(),
        timestamp: Date.now()
      };
    } catch (error) {
      // Handle statistics collection errors silently
      const errorResult = await handleError(error as Error, {
        notifyUser: false,
        logError: true
      });
      
      return rejectWithValue({
        message: error instanceof Error ? error.message : 'Statistics update failed',
        errorId: errorResult.errorId,
        timestamp: Date.now()
      });
    }
  }
);

// =============================================================================
// SYNC SLICE DEFINITION
// =============================================================================

/**
 * Redux Toolkit sync slice with comprehensive state management, educational
 * context awareness, and offline-first synchronization capabilities.
 */
export const syncSlice = createSlice({
  name: SYNC_SLICE_NAME,
  initialState: createInitialSyncState(),
  reducers: {
    /**
     * Update network status with adaptive sync behavior recommendations.
     */
    updateNetworkStatus: (state, action: PayloadAction<NetworkStatus>) => {
      state.networkStatus = action.payload;
      state.isOnline = action.payload.online;
      
      // Update configuration based on network conditions
      if (state.configuration.networkAware) {
        state.configuration.batchSize = action.payload.recommendedBatchSize;
        state.configuration.syncFrequency = action.payload.recommendedFrequency;
      }
    },

    /**
     * Add sync operation to tracking with educational context.
     */
    addOperation: (state, action: PayloadAction<SyncOperation>) => {
      const operation = action.payload;
      state.operations[operation.operationId] = operation;
      
      // Add to queue if not already synced
      if (operation.status === 'pending' || operation.status === 'failed') {
        const existingIndex = state.queue.findIndex(op => op.operationId === operation.operationId);
        if (existingIndex === -1) {
          state.queue.push(operation);
          
          // Sort queue by educational priority
          state.queue.sort((a, b) => {
            const priorityWeight = state.configuration.priorityWeights;
            const weightA = priorityWeight[a.priority] * (a.educationalContext ? EDUCATIONAL_PRIORITY_WEIGHT : 1);
            const weightB = priorityWeight[b.priority] * (b.educationalContext ? EDUCATIONAL_PRIORITY_WEIGHT : 1);
            return weightB - weightA;
          });
        }
      }
      
      // Limit queue size for performance
      if (state.queue.length > SYNC_QUEUE_LIMIT) {
        state.queue = state.queue.slice(0, SYNC_QUEUE_LIMIT);
      }
    },

    /**
     * Update sync operation status with timestamp tracking.
     */
    updateOperationStatus: (state, action: PayloadAction<{
      operationId: string;
      status: SyncStatus;
      error?: SyncError;
      result?: any;
    }>) => {
      const { operationId, status, error, result } = action.payload;
      const operation = state.operations[operationId];
      
      if (operation) {
        operation.status = status;
        
        if (error) {
          operation.error = error;
          operation.retryCount += 1;
        }
        
        if (status === 'synced' || status === 'failed') {
          operation.completedAt = Date.now();
          
          // Remove from queue when completed or failed permanently
          state.queue = state.queue.filter(op => op.operationId !== operationId);
        }
        
        // Update statistics
        if (status === 'synced') {
          state.statistics.successfulOperations += 1;
        } else if (status === 'failed') {
          state.statistics.failedOperations += 1;
        }
      }
    },

    /**
     * Remove completed sync operation from tracking.
     */
    removeOperation: (state, action: PayloadAction<string>) => {
      const operationId = action.payload;
      delete state.operations[operationId];
      state.queue = state.queue.filter(op => op.operationId !== operationId);
    },

    /**
     * Add conflict resolution entry with educational impact assessment.
     */
    addConflict: (state, action: PayloadAction<ConflictResolution>) => {
      const conflict = action.payload;
      const existingIndex = state.conflicts.findIndex(c => c.conflictId === conflict.conflictId);
      
      if (existingIndex === -1) {
        state.conflicts.push(conflict);
        state.statistics.conflictsDetected += 1;
      } else {
        state.conflicts[existingIndex] = conflict;
      }
      
      // Sort conflicts by educational impact
      state.conflicts.sort((a, b) => {
        const impactWeight = {
          critical: 4,
          high: 3,
          moderate: 2,
          low: 1,
          none: 0
        };
        return impactWeight[b.educationalImpact.operationalImpact] - impactWeight[a.educationalImpact.operationalImpact];
      });
    },

    /**
     * Remove resolved conflict from tracking.
     */
    removeConflict: (state, action: PayloadAction<string>) => {
      const conflictId = action.payload;
      const conflictIndex = state.conflicts.findIndex(c => c.conflictId === conflictId);
      
      if (conflictIndex !== -1) {
        state.conflicts.splice(conflictIndex, 1);
        state.statistics.conflictsResolved += 1;
      }
    },

    /**
     * Update sync configuration with educational rule validation.
     */
    updateConfiguration: (state, action: PayloadAction<Partial<SyncConfiguration>>) => {
      state.configuration = { ...state.configuration, ...action.payload };
      
      // Validate educational compliance settings
      if (action.payload.complianceSettings) {
        state.configuration.complianceSettings = {
          ...state.configuration.complianceSettings,
          ...action.payload.complianceSettings
        };
      }
    },

    /**
     * Clear sync error state.
     */
    clearError: (state) => {
      state.error = null;
    },

    /**
     * Reset sync state to initial values with statistics preservation.
     */
    resetSyncState: (state, action: PayloadAction<{ preserveStatistics?: boolean }>) => {
      const preserveStats = action.payload?.preserveStatistics || false;
      const statsToPreserve = preserveStats ? state.statistics : undefined;
      
      const newState = createInitialSyncState();
      Object.assign(state, newState);
      
      if (statsToPreserve) {
        state.statistics = statsToPreserve;
      }
    }
  },
  extraReducers: (builder) => {
    // Sync operation async thunk reducers
    builder
      .addCase(syncAsync.pending, (state) => {
        state.status = 'syncing';
        state.error = null;
      })
      .addCase(syncAsync.fulfilled, (state, action) => {
        state.status = 'synced';
        state.lastSyncTimestamp = action.payload.timestamp;
        state.statistics = action.payload.statistics;
        
        // Handle conflicts from sync result
        if (action.payload.conflicts.length > 0) {
          action.payload.conflicts.forEach(conflict => {
            const existingIndex = state.conflicts.findIndex(c => c.conflictId === conflict.conflictId);
            if (existingIndex === -1) {
              state.conflicts.push(conflict);
            }
          });
        }
      })
      .addCase(syncAsync.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message || 'Sync operation failed';
      })
      
      // Enqueue operation async thunk reducers
      .addCase(enqueueOperationAsync.fulfilled, (state, action) => {
        const operation = action.payload.operation;
        state.operations[operation.operationId] = operation;
        
        // Add to queue with priority sorting
        state.queue.push(operation);
        state.queue.sort((a, b) => {
          const priorityWeight = state.configuration.priorityWeights;
          const weightA = priorityWeight[a.priority] * (a.educationalContext ? EDUCATIONAL_PRIORITY_WEIGHT : 1);
          const weightB = priorityWeight[b.priority] * (b.educationalContext ? EDUCATIONAL_PRIORITY_WEIGHT : 1);
          return weightB - weightA;
        });
      })
      
      // Process queue async thunk reducers
      .addCase(processQueueAsync.fulfilled, (state, action) => {
        // Update statistics with processing results
        state.statistics.totalOperations += action.payload.processedCount;
        state.statistics.successfulOperations += action.payload.successCount;
        state.statistics.failedOperations += action.payload.failureCount;
        state.statistics.conflictsDetected += action.payload.conflictCount;
        
        // Update educational metrics if provided
        if (action.payload.educationalMetricsUpdate) {
          state.statistics.educationalMetrics = {
            ...state.statistics.educationalMetrics,
            ...action.payload.educationalMetricsUpdate
          };
        }
        
        state.statistics.lastUpdated = action.payload.timestamp;
      })
      
      // Conflict resolution async thunk reducers
      .addCase(resolveConflictsAsync.fulfilled, (state, action) => {
        // Remove resolved conflicts
        action.payload.resolvedConflicts.forEach(conflictId => {
          const index = state.conflicts.findIndex(c => c.conflictId === conflictId);
          if (index !== -1) {
            state.conflicts.splice(index, 1);
            state.statistics.conflictsResolved += 1;
          }
        });
        
        // Update remaining conflicts
        action.payload.remainingConflicts.forEach(conflict => {
          const index = state.conflicts.findIndex(c => c.conflictId === conflict.conflictId);
          if (index !== -1) {
            state.conflicts[index] = conflict;
          }
        });
      })
      
      // Pause/resume sync async thunk reducers
      .addCase(pauseSyncAsync.fulfilled, (state) => {
        state.status = 'paused';
      })
      .addCase(resumeSyncAsync.fulfilled, (state) => {
        state.status = 'idle';
      })
      
      // Statistics update async thunk reducers
      .addCase(updateSyncStatisticsAsync.fulfilled, (state, action) => {
        state.statistics = action.payload.statistics;
        state.networkStatus = action.payload.networkStatus;
      });
  }
});

// =============================================================================
// ACTION CREATORS EXPORT
// =============================================================================

export const syncActions = syncSlice.actions;

// =============================================================================
// MEMOIZED SELECTORS FOR EFFICIENT STATE ACCESS
// =============================================================================

/**
 * Memoized selectors for efficient educational sync state access with
 * performance optimization and educational filtering.
 */

// Root state type for selector typing
type RootState = { sync: SyncState };

// Basic sync state selectors
export const selectSyncStatus = (state: RootState) => state.sync.status;
export const selectSyncOperations = (state: RootState) => state.sync.operations;
export const selectSyncQueue = (state: RootState) => state.sync.queue;
export const selectSyncConflicts = (state: RootState) => state.sync.conflicts;
export const selectSyncStatistics = (state: RootState) => state.sync.statistics;
export const selectNetworkStatus = (state: RootState) => state.sync.networkStatus;
export const selectIsOnline = (state: RootState) => state.sync.isOnline;
export const selectLastSyncTimestamp = (state: RootState) => state.sync.lastSyncTimestamp;
export const selectSyncError = (state: RootState) => state.sync.error;
export const selectSyncConfiguration = (state: RootState) => state.sync.configuration;

// Advanced memoized selectors with educational context
export const selectPendingOperationsCount = createSelector(
  [selectSyncQueue],
  (queue) => queue.filter(op => op.status === 'pending').length
);

export const selectConflictsCount = createSelector(
  [selectSyncConflicts],
  (conflicts) => conflicts.length
);

export const selectEducationalSyncMetrics = createSelector(
  [selectSyncStatistics],
  (statistics) => statistics.educationalMetrics
);

export const selectOperationsByEntity = createSelector(
  [selectSyncOperations, (state: RootState, entityType: SyncEntityType) => entityType],
  (operations, entityType) =>
    Object.values(operations).filter(op => op.entityType === entityType)
);

export const selectOperationsByPriority = createSelector(
  [selectSyncQueue, (state: RootState, priority: SyncPriority) => priority],
  (queue, priority) => queue.filter(op => op.priority === priority)
);

// Comprehensive selector collections
export const syncSelectors = {
  selectSyncStatus,
  selectSyncOperations,
  selectSyncQueue,
  selectSyncConflicts,
  selectSyncStatistics,
  selectNetworkStatus,
  selectIsOnline,
  selectLastSyncTimestamp,
  selectSyncError,
  selectPendingOperationsCount,
  selectConflictsCount,
  selectEducationalSyncMetrics,
  selectSyncConfiguration,
  selectOperationsByEntity,
  selectOperationsByPriority
};

// Async thunks collection for external use
export const syncAsyncThunks = {
  syncAsync,
  enqueueOperationAsync,
  processQueueAsync,
  resolveConflictsAsync,
  pauseSyncAsync,
  resumeSyncAsync,
  updateSyncStatisticsAsync
};

// =============================================================================
// DEFAULT EXPORT
// =============================================================================

/**
 * Default export of synchronization slice reducer for Redux store integration
 * with educational state management.
 */
export default syncSlice.reducer;