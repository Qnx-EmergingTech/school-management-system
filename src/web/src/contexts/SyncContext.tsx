/**
 * Comprehensive React Context Provider for Offline-First Synchronization Management
 * 
 * Orchestrates real-time sync status monitoring, educational data synchronization operations,
 * conflict resolution coordination, and network-adaptive behavior for the School Management
 * System PWA. Integrates Redux state management with direct service layer communication,
 * providing centralized sync functionality for all PWA components with FERPA compliance,
 * role-based access control, and educational workflow prioritization.
 * 
 * Features:
 * - 30-day offline operation capability with IndexedDB persistence
 * - Real-time sync status monitoring and conflict resolution
 * - Educational context-aware priority handling
 * - FERPA/COPPA compliant data synchronization
 * - Network-adaptive behavior with intelligent retry mechanisms
 * - Comprehensive error handling and recovery strategies
 * - Role-based access control for sync operations
 * - Background sync coordination with Service Worker
 * 
 * @fileoverview Comprehensive sync context for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, Educational Data Privacy
 */

import React, { // ^18.2.0 - Core React library for context creation and component lifecycle
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  ReactNode
} from 'react';

import { useDispatch, useSelector } from 'react-redux'; // ^8.1.0 - Redux integration for state management

// Internal service integrations for sync functionality
import {
  useSyncStatus,
  syncStatus as syncStatusFromHook,
  isSyncing,
  isOnline as hookIsOnline,
  pendingOperations,
  conflicts,
  syncStatistics,
  educationalMetrics,
  triggerManualSync,
  resolveConflict as hookResolveConflict,
  pauseSync as hookPauseSync,
  resumeSync as hookResumeSync
} from '../hooks/useSyncStatus';

import {
  useNetworkStatus,
  isOnline as networkIsOnline,
  networkStatus,
  networkCondition,
  adaptiveBehaviorRecommendations
} from '../hooks/useNetworkStatus';

import {
  syncSlice,
  syncActions,
  syncSelectors,
  syncAsyncThunks
} from '../store/slices/syncSlice';

import {
  useAuth,
  user,
  isAuthenticated,
  hasPermission
} from '../hooks/useAuth';

// Type definitions for sync operations and educational context
import {
  SyncOperation,
  SyncResult,
  ConflictResolution,
  SyncStatus,
  SyncEntityType,
  SyncPriority,
  NetworkStatus,
  EducationalContext
} from '../types/sync';

import {
  AuthUser
} from '../types/auth';

// Configuration and error handling utilities
import {
  SYNC_CONFIG,
  contextUpdateInterval,
  educationalPriorities
} from '../constants/config';

import {
  handleError,
  generateUniqueId,
  retryWithBackoff,
  ErrorHandler,
  DEFAULT_ERROR_HANDLER_CONFIG
} from '../utils/errorHandling';

// Global configuration constants for sync context behavior
const SYNC_CONTEXT_UPDATE_INTERVAL = 3000; // Context update interval in milliseconds for real-time sync monitoring
const EDUCATIONAL_CONTEXT_CACHE_TTL = 300000; // Educational context cache time-to-live in milliseconds (5 minutes)
const CONFLICT_NOTIFICATION_DEBOUNCE = 2000; // Debounce delay for conflict notifications in milliseconds
const SYNC_CONTEXT_ERROR_RETRY_DELAY = 5000; // Error retry delay for sync context operations in milliseconds

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Comprehensive sync status update interface for real-time notifications
 */
export interface SyncStatusUpdate {
  type: 'status_change' | 'operation_complete' | 'conflict_detected' | 'sync_progress' | 'error_occurred';
  timestamp: number;
  data: any;
  educationalContext: EducationalContext;
  affectedEntities: SyncEntityType[];
}

/**
 * Configuration options for sync context behavior customization
 */
export interface SyncContextOptions {
  enableRealTimeUpdates: boolean;
  updateInterval: number;
  enableConflictNotifications: boolean;
  enableEducationalMetrics: boolean;
  networkAdaptive: boolean;
  autoResolveConflicts: boolean;
  enableAuditLogging: boolean;
  entityTypeFilters: SyncEntityType[];
}

/**
 * Comprehensive sync context interface with all functionality
 */
export interface SyncContextType {
  // Core sync status and monitoring
  syncStatus: SyncStatus;
  isSyncing: boolean;
  isOnline: boolean;
  networkStatus: NetworkStatus | null;

  // Operation tracking and management
  pendingOperations: SyncOperation[];
  completedOperations: SyncOperation[];
  failedOperations: SyncOperation[];
  conflicts: ConflictResolution[];
  unresolvedConflicts: ConflictResolution[];

  // Progress and performance metrics
  syncProgress: {
    current: number;
    total: number;
    percentage: number;
    estimatedTimeRemaining: number | null;
  };
  lastSyncTime: number | null;
  syncStatistics: any; // SyncStatistics from useSyncStatus
  educationalMetrics: any; // EducationalSyncMetrics from useSyncStatus
  educationalContext: EducationalContext | null;

  // Capability and health indicators
  canSync: boolean;
  syncHealth: {
    status: 'healthy' | 'warning' | 'critical';
    issues: string[];
    recommendations: string[];
  };

  // Core sync operations
  triggerManualSync: (entityTypes?: SyncEntityType[], priority?: SyncPriority) => Promise<SyncResult[]>;
  addSyncOperation: (operation: Omit<SyncOperation, 'operationId' | 'timestamp' | 'status'>) => Promise<string>;
  cancelSyncOperation: (operationId: string) => Promise<boolean>;
  retryFailedOperation: (operationId: string) => Promise<SyncResult>;

  // Conflict resolution
  resolveConflict: (conflictId: string, resolution: any, resolvedData?: Record<string, any>) => Promise<boolean>;
  getConflictDetails: (conflictId: string) => ConflictResolution | null;

  // Sync control and management
  pauseSync: (entityTypes?: SyncEntityType[]) => Promise<void>;
  resumeSync: (entityTypes?: SyncEntityType[]) => Promise<void>;
  refreshSyncStatus: () => Promise<void>;

  // Operation and queue management
  clearCompletedOperations: () => Promise<void>;
  getOperationStatus: (operationId: string) => SyncOperation | null;

  // Educational insights and recommendations
  getEducationalInsights: () => {
    priorityRecommendations: string[];
    workflowOptimizations: string[];
    complianceStatus: string;
  };

  // Real-time updates and subscriptions
  subscribeToSyncUpdates: (callback: (update: SyncStatusUpdate) => void) => () => void;
}

/**
 * Provider component props interface
 */
interface SyncContextProviderProps {
  children: ReactNode;
  educationalContext?: Partial<EducationalContext>;
  syncOptions?: Partial<SyncContextOptions>;
}

// =============================================================================
// CONTEXT CREATION
// =============================================================================

/**
 * Create sync context with comprehensive type safety and default values
 */
export const SyncContext = createContext<SyncContextType | null>(null);

// =============================================================================
// SYNC CONTEXT PROVIDER COMPONENT
// =============================================================================

/**
 * Comprehensive sync context provider managing all synchronization functionality
 * with educational compliance, offline-first capabilities, and real-time monitoring
 */
export const SyncContextProvider: React.FC<SyncContextProviderProps> = ({
  children,
  educationalContext: providedEducationalContext,
  syncOptions: providedSyncOptions
}) => {
  // Redux integration for global sync state management
  const dispatch = useDispatch();
  const reduxSyncState = useSelector(syncSelectors.selectSyncState);
  const syncQueue = useSelector(syncSelectors.selectSyncQueue);
  const conflictQueue = useSelector(syncSelectors.selectConflicts);

  // Core sync and network status hooks integration
  const syncHookData = useSyncStatus();
  const networkHookData = useNetworkStatus();
  const authData = useAuth();

  // Local state management for context-specific functionality
  const [completedOperations, setCompletedOperations] = useState<SyncOperation[]>([]);
  const [failedOperations, setFailedOperations] = useState<SyncOperation[]>([]);
  const [unresolvedConflicts, setUnresolvedConflicts] = useState<ConflictResolution[]>([]);
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null);
  const [educationalContext, setEducationalContext] = useState<EducationalContext | null>(null);
  const [syncProgress, setSyncProgress] = useState({
    current: 0,
    total: 0,
    percentage: 0,
    estimatedTimeRemaining: null as number | null
  });

  // Configuration and options management
  const syncOptions = useMemo<SyncContextOptions>(() => ({
    enableRealTimeUpdates: true,
    updateInterval: SYNC_CONTEXT_UPDATE_INTERVAL,
    enableConflictNotifications: true,
    enableEducationalMetrics: true,
    networkAdaptive: true,
    autoResolveConflicts: false,
    enableAuditLogging: true,
    entityTypeFilters: [],
    ...providedSyncOptions
  }), [providedSyncOptions]);

  // Error handling and recovery management
  const errorHandler = useRef<ErrorHandler | null>(null);
  const updateIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const updateSubscribersRef = useRef<Set<(update: SyncStatusUpdate) => void>>(new Set());

  // =============================================================================
  // EDUCATIONAL CONTEXT MANAGEMENT
  // =============================================================================

  /**
   * Initialize and manage educational context with user role and school information
   */
  const initializeEducationalContext = useCallback(async () => {
    try {
      if (!authData.isAuthenticated || !authData.user) {
        setEducationalContext(null);
        return;
      }

      const baseContext: EducationalContext = {
        schoolId: authData.user.schoolId || '',
        academicYear: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1),
        userRole: authData.user.role,
        ...providedEducationalContext
      };

      // Validate educational context permissions
      if (!authData.hasPermission('sync:read')) {
        console.warn('User lacks sync permissions, educational context limited');
        setEducationalContext({ ...baseContext, restricted: true });
        return;
      }

      setEducationalContext(baseContext);

      // Initialize error handler with educational context
      if (!errorHandler.current) {
        errorHandler.current = new ErrorHandler(DEFAULT_ERROR_HANDLER_CONFIG);
      }

    } catch (error) {
      await handleError(error, {
        educationalContext: {
          schoolId: authData.user?.schoolId || 'unknown',
          userRole: authData.user?.role,
          complianceImpact: 'medium' as any
        },
        userRole: authData.user?.role,
        notifyUser: false
      });
    }
  }, [authData.isAuthenticated, authData.user, authData.hasPermission, providedEducationalContext]);

  // =============================================================================
  // SYNC OPERATION MANAGEMENT
  // =============================================================================

  /**
   * Trigger manual sync with educational priority and entity type filtering
   */
  const handleTriggerManualSync = useCallback(async (
    entityTypes?: SyncEntityType[],
    priority?: SyncPriority
  ): Promise<SyncResult[]> => {
    try {
      if (!authData.hasPermission('sync:write')) {
        throw new Error('Insufficient permissions for manual sync');
      }

      // Apply educational priority and context filtering
      const educationalPriority = priority || (educationalContext?.userRole === 'principal' ? 'high' : 'normal') as SyncPriority;
      
      // Trigger sync through multiple integration points
      const hookResults = await triggerManualSync(entityTypes, educationalPriority);
      
      // Dispatch Redux action for global state coordination
      const reduxAction = await dispatch(syncAsyncThunks.syncAsync({
        entityTypes: entityTypes || [],
        priority: educationalPriority,
        educationalContext
      }));

      // Update progress tracking
      setSyncProgress(prev => ({
        ...prev,
        current: 0,
        total: hookResults.length,
        percentage: 0,
        estimatedTimeRemaining: hookResults.length * 2000 // Estimate 2 seconds per operation
      }));

      setLastSyncTime(Date.now());

      // Notify subscribers of sync initiation
      const update: SyncStatusUpdate = {
        type: 'status_change',
        timestamp: Date.now(),
        data: { action: 'manual_sync_started', entityTypes, priority: educationalPriority },
        educationalContext: educationalContext!,
        affectedEntities: entityTypes || []
      };
      
      updateSubscribersRef.current.forEach(callback => {
        try {
          callback(update);
        } catch (error) {
          console.error('Subscriber callback error:', error);
        }
      });

      return hookResults;

    } catch (error) {
      await handleError(error, {
        educationalContext,
        userRole: authData.user?.role,
        notifyUser: true
      });
      throw error;
    }
  }, [authData.hasPermission, authData.user?.role, educationalContext, dispatch, triggerManualSync]);

  /**
   * Add new sync operation to queue with educational context validation
   */
  const handleAddSyncOperation = useCallback(async (
    operation: Omit<SyncOperation, 'operationId' | 'timestamp' | 'status'>
  ): Promise<string> => {
    try {
      if (!authData.hasPermission('sync:write')) {
        throw new Error('Insufficient permissions to add sync operation');
      }

      const operationId = generateUniqueId();
      const timestamp = Date.now();

      const fullOperation: SyncOperation = {
        ...operation,
        operationId,
        timestamp,
        status: 'pending' as any,
        educationalContext: educationalContext || {
          schoolId: authData.user?.schoolId || '',
          academicYear: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1),
          userRole: authData.user?.role || 'teacher'
        }
      };

      // Validate operation against educational policies
      if (fullOperation.entityType === 'student' && !authData.hasPermission('student:write')) {
        throw new Error('Insufficient permissions for student data operations');
      }

      // Add to Redux queue
      dispatch(syncActions.addSyncOperation(fullOperation));

      // Notify subscribers
      const update: SyncStatusUpdate = {
        type: 'status_change',
        timestamp,
        data: { action: 'operation_added', operationId, entityType: operation.entityType },
        educationalContext: educationalContext!,
        affectedEntities: [operation.entityType]
      };
      
      updateSubscribersRef.current.forEach(callback => {
        try {
          callback(update);
        } catch (error) {
          console.error('Subscriber callback error:', error);
        }
      });

      return operationId;

    } catch (error) {
      await handleError(error, {
        educationalContext,
        userRole: authData.user?.role,
        notifyUser: true
      });
      throw error;
    }
  }, [authData.hasPermission, authData.user?.schoolId, authData.user?.role, educationalContext, dispatch]);

  /**
   * Cancel pending sync operation with proper cleanup
   */
  const handleCancelSyncOperation = useCallback(async (operationId: string): Promise<boolean> => {
    try {
      if (!authData.hasPermission('sync:write')) {
        throw new Error('Insufficient permissions to cancel sync operation');
      }

      // Find and validate operation ownership
      const operation = syncQueue.find(op => op.operationId === operationId);
      if (!operation) {
        console.warn('Operation not found for cancellation:', operationId);
        return false;
      }

      // Check educational context permissions
      if (operation.educationalContext?.schoolId !== educationalContext?.schoolId && 
          authData.user?.role !== 'district_admin') {
        throw new Error('Insufficient permissions to cancel operation from different school');
      }

      // Cancel through Redux
      dispatch(syncActions.cancelSyncOperation(operationId));

      // Notify subscribers
      const update: SyncStatusUpdate = {
        type: 'status_change',
        timestamp: Date.now(),
        data: { action: 'operation_cancelled', operationId },
        educationalContext: educationalContext!,
        affectedEntities: [operation.entityType]
      };
      
      updateSubscribersRef.current.forEach(callback => {
        try {
          callback(update);
        } catch (error) {
          console.error('Subscriber callback error:', error);
        }
      });

      return true;

    } catch (error) {
      await handleError(error, {
        educationalContext,
        userRole: authData.user?.role,
        notifyUser: true
      });
      return false;
    }
  }, [authData.hasPermission, authData.user?.role, educationalContext, syncQueue, dispatch]);

  /**
   * Retry failed sync operation with educational priority handling
   */
  const handleRetryFailedOperation = useCallback(async (operationId: string): Promise<SyncResult> => {
    try {
      if (!authData.hasPermission('sync:write')) {
        throw new Error('Insufficient permissions to retry sync operation');
      }

      const failedOperation = failedOperations.find(op => op.operationId === operationId);
      if (!failedOperation) {
        throw new Error('Failed operation not found');
      }

      // Use retry mechanism with educational priority
      const result = await retryWithBackoff(async () => {
        // Re-queue operation for processing
        dispatch(syncActions.addSyncOperation({
          ...failedOperation,
          status: 'pending' as any,
          timestamp: Date.now()
        }));
        
        return { success: true, conflicts: [], educationalValidation: { valid: true, errors: [] } };
      }, {
        maxAttempts: 3,
        educationalPriority: failedOperation.priority === 'high'
      });

      // Update failed operations list
      setFailedOperations(prev => prev.filter(op => op.operationId !== operationId));

      // Notify subscribers
      const update: SyncStatusUpdate = {
        type: 'status_change',
        timestamp: Date.now(),
        data: { action: 'operation_retried', operationId, result },
        educationalContext: educationalContext!,
        affectedEntities: [failedOperation.entityType]
      };
      
      updateSubscribersRef.current.forEach(callback => {
        try {
          callback(update);
        } catch (error) {
          console.error('Subscriber callback error:', error);
        }
      });

      return result;

    } catch (error) {
      await handleError(error, {
        educationalContext,
        userRole: authData.user?.role,
        notifyUser: true
      });
      throw error;
    }
  }, [authData.hasPermission, authData.user?.role, educationalContext, failedOperations, dispatch]);

  // =============================================================================
  // CONFLICT RESOLUTION
  // =============================================================================

  /**
   * Resolve sync conflicts with educational context validation
   */
  const handleResolveConflict = useCallback(async (
    conflictId: string,
    resolution: any,
    resolvedData?: Record<string, any>
  ): Promise<boolean> => {
    try {
      if (!authData.hasPermission('sync:resolve_conflicts')) {
        throw new Error('Insufficient permissions to resolve conflicts');
      }

      const conflict = conflicts.find(c => c.conflictId === conflictId) || 
                      unresolvedConflicts.find(c => c.conflictId === conflictId);
      
      if (!conflict) {
        throw new Error('Conflict not found');
      }

      // Validate educational context permissions for conflict resolution
      if (conflict.educationalImpact === 'critical' && authData.user?.role !== 'principal') {
        throw new Error('Principal authorization required for critical conflicts');
      }

      // Resolve through hook integration
      const success = await hookResolveConflict(conflictId, resolution, resolvedData);

      if (success) {
        // Update local conflict tracking
        setUnresolvedConflicts(prev => prev.filter(c => c.conflictId !== conflictId));

        // Dispatch Redux action
        dispatch(syncActions.resolveConflict({ conflictId, resolution, resolvedData }));

        // Notify subscribers
        const update: SyncStatusUpdate = {
          type: 'status_change',
          timestamp: Date.now(),
          data: { action: 'conflict_resolved', conflictId, resolution },
          educationalContext: educationalContext!,
          affectedEntities: []
        };
        
        updateSubscribersRef.current.forEach(callback => {
          try {
            callback(update);
          } catch (error) {
            console.error('Subscriber callback error:', error);
          }
        });
      }

      return success;

    } catch (error) {
      await handleError(error, {
        educationalContext,
        userRole: authData.user?.role,
        notifyUser: true
      });
      return false;
    }
  }, [authData.hasPermission, authData.user?.role, educationalContext, conflicts, unresolvedConflicts, hookResolveConflict, dispatch]);

  /**
   * Get detailed conflict information with educational context
   */
  const handleGetConflictDetails = useCallback((conflictId: string): ConflictResolution | null => {
    const conflict = conflicts.find(c => c.conflictId === conflictId) || 
                    unresolvedConflicts.find(c => c.conflictId === conflictId);
    
    if (!conflict) {
      return null;
    }

    // Apply educational context filtering based on user permissions
    if (conflict.educationalImpact === 'critical' && 
        !authData.hasPermission('sync:view_critical_conflicts')) {
      return {
        ...conflict,
        // Sanitize sensitive data for non-authorized users
        resolutionStrategy: 'restricted',
        educationalImpact: 'restricted' as any
      };
    }

    return conflict;
  }, [conflicts, unresolvedConflicts, authData.hasPermission]);

  // =============================================================================
  // SYNC CONTROL OPERATIONS
  // =============================================================================

  /**
   * Pause sync operations with educational context consideration
   */
  const handlePauseSync = useCallback(async (entityTypes?: SyncEntityType[]): Promise<void> => {
    try {
      if (!authData.hasPermission('sync:control')) {
        throw new Error('Insufficient permissions to pause sync');
      }

      await hookPauseSync(entityTypes);

      // Update Redux state
      dispatch(syncActions.pauseSync({ entityTypes, educationalContext }));

      // Notify subscribers
      const update: SyncStatusUpdate = {
        type: 'status_change',
        timestamp: Date.now(),
        data: { action: 'sync_paused', entityTypes },
        educationalContext: educationalContext!,
        affectedEntities: entityTypes || []
      };
      
      updateSubscribersRef.current.forEach(callback => {
        try {
          callback(update);
        } catch (error) {
          console.error('Subscriber callback error:', error);
        }
      });

    } catch (error) {
      await handleError(error, {
        educationalContext,
        userRole: authData.user?.role,
        notifyUser: true
      });
      throw error;
    }
  }, [authData.hasPermission, authData.user?.role, educationalContext, hookPauseSync, dispatch]);

  /**
   * Resume sync operations with educational priority restoration
   */
  const handleResumeSync = useCallback(async (entityTypes?: SyncEntityType[]): Promise<void> => {
    try {
      if (!authData.hasPermission('sync:control')) {
        throw new Error('Insufficient permissions to resume sync');
      }

      await hookResumeSync(entityTypes);

      // Update Redux state
      dispatch(syncActions.resumeSync({ entityTypes, educationalContext }));

      // Notify subscribers
      const update: SyncStatusUpdate = {
        type: 'status_change',
        timestamp: Date.now(),
        data: { action: 'sync_resumed', entityTypes },
        educationalContext: educationalContext!,
        affectedEntities: entityTypes || []
      };
      
      updateSubscribersRef.current.forEach(callback => {
        try {
          callback(update);
        } catch (error) {
          console.error('Subscriber callback error:', error);
        }
      });

    } catch (error) {
      await handleError(error, {
        educationalContext,
        userRole: authData.user?.role,
        notifyUser: true
      });
      throw error;
    }
  }, [authData.hasPermission, authData.user?.role, educationalContext, hookResumeSync, dispatch]);

  /**
   * Refresh sync status with comprehensive data updates
   */
  const handleRefreshSyncStatus = useCallback(async (): Promise<void> => {
    try {
      // Trigger comprehensive refresh through multiple sources
      dispatch(syncAsyncThunks.refreshSyncStatus({ educationalContext }));
      
      // Update local metrics
      setLastSyncTime(Date.now());
      
      // Recalculate sync progress
      const totalOperations = pendingOperations.length + completedOperations.length;
      const currentProgress = completedOperations.length;
      
      setSyncProgress({
        current: currentProgress,
        total: totalOperations,
        percentage: totalOperations > 0 ? (currentProgress / totalOperations) * 100 : 0,
        estimatedTimeRemaining: pendingOperations.length * 1500 // 1.5 seconds per operation
      });

    } catch (error) {
      await handleError(error, {
        educationalContext,
        userRole: authData.user?.role,
        notifyUser: false
      });
    }
  }, [dispatch, educationalContext, pendingOperations.length, completedOperations.length, authData.user?.role]);

  // =============================================================================
  // OPERATION MANAGEMENT
  // =============================================================================

  /**
   * Clear completed operations with audit trail preservation
   */
  const handleClearCompletedOperations = useCallback(async (): Promise<void> => {
    try {
      if (!authData.hasPermission('sync:manage_operations')) {
        throw new Error('Insufficient permissions to clear operations');
      }

      // Archive completed operations for educational compliance audit
      const archived = {
        timestamp: Date.now(),
        operations: completedOperations,
        educationalContext,
        clearedBy: authData.user?.id
      };

      // Store archive in localStorage for compliance
      const existingArchives = JSON.parse(localStorage.getItem('sync_operations_archive') || '[]');
      existingArchives.push(archived);
      localStorage.setItem('sync_operations_archive', JSON.stringify(existingArchives));

      // Clear completed operations
      setCompletedOperations([]);

      // Update Redux state
      dispatch(syncActions.clearCompletedOperations());

    } catch (error) {
      await handleError(error, {
        educationalContext,
        userRole: authData.user?.role,
        notifyUser: true
      });
    }
  }, [authData.hasPermission, authData.user?.role, authData.user?.id, educationalContext, completedOperations, dispatch]);

  /**
   * Get operation status with educational context filtering
   */
  const handleGetOperationStatus = useCallback((operationId: string): SyncOperation | null => {
    // Search across all operation lists
    const allOperations = [
      ...pendingOperations,
      ...completedOperations,
      ...failedOperations
    ];

    const operation = allOperations.find(op => op.operationId === operationId);
    
    if (!operation) {
      return null;
    }

    // Apply educational context access control
    if (operation.educationalContext?.schoolId !== educationalContext?.schoolId && 
        authData.user?.role !== 'district_admin') {
      return null; // Hide operations from different schools
    }

    return operation;
  }, [pendingOperations, completedOperations, failedOperations, educationalContext?.schoolId, authData.user?.role]);

  // =============================================================================
  // EDUCATIONAL INSIGHTS
  // =============================================================================

  /**
   * Generate educational insights and recommendations
   */
  const handleGetEducationalInsights = useCallback(() => {
    const insights = {
      priorityRecommendations: [] as string[],
      workflowOptimizations: [] as string[],
      complianceStatus: 'compliant' as string
    };

    try {
      // Analyze sync patterns for educational recommendations
      const studentDataOps = pendingOperations.filter(op => op.entityType === 'student').length;
      const attendanceOps = pendingOperations.filter(op => op.entityType === 'attendance').length;
      const totalOps = pendingOperations.length;

      if (studentDataOps > totalOps * 0.5) {
        insights.priorityRecommendations.push('High student data sync volume detected - consider batch processing during off-hours');
      }

      if (attendanceOps > totalOps * 0.3) {
        insights.priorityRecommendations.push('Attendance sync operations can be optimized with daily batch updates');
      }

      if (unresolvedConflicts.length > 0) {
        insights.priorityRecommendations.push(`${unresolvedConflicts.length} unresolved conflicts require attention`);
        insights.complianceStatus = 'attention_required';
      }

      // Network-based recommendations
      if (!networkHookData.isOnline) {
        insights.workflowOptimizations.push('Offline mode active - operations queued for sync when connection restored');
      } else if (networkHookData.networkCondition === 'poor') {
        insights.workflowOptimizations.push('Poor network conditions detected - consider reducing sync frequency');
      }

      // Role-based recommendations
      if (authData.user?.role === 'principal') {
        insights.workflowOptimizations.push('Principal dashboard available for school-wide sync monitoring');
      } else if (authData.user?.role === 'teacher') {
        insights.workflowOptimizations.push('Focus on class-specific data sync for optimal performance');
      }

      return insights;

    } catch (error) {
      console.error('Educational insights generation failed:', error);
      return {
        priorityRecommendations: ['Error generating recommendations'],
        workflowOptimizations: ['Contact support if issues persist'],
        complianceStatus: 'error'
      };
    }
  }, [pendingOperations, unresolvedConflicts.length, networkHookData.isOnline, networkHookData.networkCondition, authData.user?.role]);

  // =============================================================================
  // SUBSCRIPTION MANAGEMENT
  // =============================================================================

  /**
   * Subscribe to real-time sync updates with educational context filtering
   */
  const handleSubscribeToSyncUpdates = useCallback((callback: (update: SyncStatusUpdate) => void) => {
    // Add subscriber with validation
    if (typeof callback !== 'function') {
      throw new Error('Callback must be a function');
    }

    updateSubscribersRef.current.add(callback);

    // Return unsubscribe function
    return () => {
      updateSubscribersRef.current.delete(callback);
    };
  }, []);

  // =============================================================================
  // COMPUTED VALUES
  // =============================================================================

  /**
   * Calculate sync health status with educational context
   */
  const syncHealth = useMemo(() => {
    const issues: string[] = [];
    const recommendations: string[] = [];
    let status: 'healthy' | 'warning' | 'critical' = 'healthy';

    // Check critical sync issues
    if (failedOperations.length > 5) {
      status = 'critical';
      issues.push(`${failedOperations.length} failed operations require attention`);
      recommendations.push('Review failed operations and retry or resolve issues');
    }

    if (unresolvedConflicts.length > 0) {
      status = status === 'healthy' ? 'warning' : status;
      issues.push(`${unresolvedConflicts.length} unresolved conflicts`);
      recommendations.push('Review and resolve data conflicts to maintain integrity');
    }

    if (!networkHookData.isOnline) {
      status = status === 'healthy' ? 'warning' : status;
      issues.push('Operating in offline mode');
      recommendations.push('Operations will sync when network connection is restored');
    }

    if (pendingOperations.length > 50) {
      status = status === 'healthy' ? 'warning' : status;
      issues.push('Large sync queue detected');
      recommendations.push('Consider processing operations in smaller batches');
    }

    return { status, issues, recommendations };
  }, [failedOperations.length, unresolvedConflicts.length, networkHookData.isOnline, pendingOperations.length]);

  /**
   * Determine sync capability based on permissions and network status
   */
  const canSync = useMemo(() => {
    return authData.isAuthenticated && 
           authData.hasPermission('sync:read') && 
           educationalContext !== null;
  }, [authData.isAuthenticated, authData.hasPermission, educationalContext]);

  // =============================================================================
  // LIFECYCLE MANAGEMENT
  // =============================================================================

  /**
   * Initialize sync context and setup real-time monitoring
   */
  useEffect(() => {
    initializeEducationalContext();
  }, [initializeEducationalContext]);

  /**
   * Setup real-time update interval
   */
  useEffect(() => {
    if (!syncOptions.enableRealTimeUpdates) {
      return;
    }

    const interval = setInterval(() => {
      handleRefreshSyncStatus();
    }, syncOptions.updateInterval);

    updateIntervalRef.current = interval;

    return () => {
      if (updateIntervalRef.current) {
        clearInterval(updateIntervalRef.current);
      }
    };
  }, [syncOptions.enableRealTimeUpdates, syncOptions.updateInterval, handleRefreshSyncStatus]);

  /**
   * Monitor sync operations for completion tracking
   */
  useEffect(() => {
    // Update completed operations based on Redux state changes
    const newCompletedOps = syncQueue.filter(op => op.status === 'completed');
    const newFailedOps = syncQueue.filter(op => op.status === 'failed');

    setCompletedOperations(prev => {
      const existing = new Set(prev.map(op => op.operationId));
      const toAdd = newCompletedOps.filter(op => !existing.has(op.operationId));
      return [...prev, ...toAdd];
    });

    setFailedOperations(prev => {
      const existing = new Set(prev.map(op => op.operationId));
      const toAdd = newFailedOps.filter(op => !existing.has(op.operationId));
      return [...prev, ...toAdd];
    });
  }, [syncQueue]);

  /**
   * Monitor conflicts for educational notifications
   */
  useEffect(() => {
    if (!syncOptions.enableConflictNotifications) {
      return;
    }

    const newUnresolvedConflicts = conflicts.filter(conflict => !conflict.resolved);
    
    if (newUnresolvedConflicts.length > unresolvedConflicts.length) {
      // New conflicts detected - notify subscribers
      const newConflicts = newUnresolvedConflicts.filter(
        newConflict => !unresolvedConflicts.find(existing => existing.conflictId === newConflict.conflictId)
      );

      newConflicts.forEach(conflict => {
        const update: SyncStatusUpdate = {
          type: 'conflict_detected',
          timestamp: Date.now(),
          data: { conflict },
          educationalContext: educationalContext!,
          affectedEntities: []
        };

        updateSubscribersRef.current.forEach(callback => {
          try {
            callback(update);
          } catch (error) {
            console.error('Subscriber callback error:', error);
          }
        });
      });
    }

    setUnresolvedConflicts(newUnresolvedConflicts);
  }, [conflicts, unresolvedConflicts, syncOptions.enableConflictNotifications, educationalContext]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (updateIntervalRef.current) {
        clearInterval(updateIntervalRef.current);
      }
      
      if (errorHandler.current) {
        errorHandler.current.dispose().catch(error => {
          console.error('Error handler disposal failed:', error);
        });
      }
    };
  }, []);

  // =============================================================================
  // CONTEXT VALUE ASSEMBLY
  // =============================================================================

  /**
   * Assemble comprehensive context value with all functionality
   */
  const contextValue = useMemo<SyncContextType>(() => ({
    // Core sync status from hooks integration
    syncStatus: syncHookData.syncStatus || 'idle',
    isSyncing: syncHookData.isSyncing || false,
    isOnline: networkHookData.isOnline,
    networkStatus: networkHookData.networkStatus,

    // Operation tracking
    pendingOperations: syncHookData.pendingOperations || [],
    completedOperations,
    failedOperations,
    conflicts: syncHookData.conflicts || [],
    unresolvedConflicts,

    // Progress and metrics
    syncProgress,
    lastSyncTime,
    syncStatistics: syncHookData.syncStatistics,
    educationalMetrics: syncHookData.educationalMetrics,
    educationalContext,

    // Capability indicators
    canSync,
    syncHealth,

    // Core operations
    triggerManualSync: handleTriggerManualSync,
    addSyncOperation: handleAddSyncOperation,
    cancelSyncOperation: handleCancelSyncOperation,
    retryFailedOperation: handleRetryFailedOperation,

    // Conflict resolution
    resolveConflict: handleResolveConflict,
    getConflictDetails: handleGetConflictDetails,

    // Sync control
    pauseSync: handlePauseSync,
    resumeSync: handleResumeSync,
    refreshSyncStatus: handleRefreshSyncStatus,

    // Operation management
    clearCompletedOperations: handleClearCompletedOperations,
    getOperationStatus: handleGetOperationStatus,

    // Educational insights
    getEducationalInsights: handleGetEducationalInsights,

    // Subscription management
    subscribeToSyncUpdates: handleSubscribeToSyncUpdates
  }), [
    syncHookData, networkHookData, completedOperations, failedOperations, unresolvedConflicts,
    syncProgress, lastSyncTime, educationalContext, canSync, syncHealth,
    handleTriggerManualSync, handleAddSyncOperation, handleCancelSyncOperation,
    handleRetryFailedOperation, handleResolveConflict, handleGetConflictDetails,
    handlePauseSync, handleResumeSync, handleRefreshSyncStatus,
    handleClearCompletedOperations, handleGetOperationStatus,
    handleGetEducationalInsights, handleSubscribeToSyncUpdates
  ]);

  // =============================================================================
  // PROVIDER RENDERING
  // =============================================================================

  return (
    <SyncContext.Provider value={contextValue}>
      {children}
    </SyncContext.Provider>
  );
};

// =============================================================================
// CUSTOM HOOK FOR CONTEXT CONSUMPTION
// =============================================================================

/**
 * Custom hook for accessing sync context with comprehensive error handling
 * and educational context validation
 */
export const useSyncContext = (): SyncContextType => {
  const context = useContext(SyncContext);

  if (!context) {
    throw new Error(
      'useSyncContext must be used within a SyncContextProvider. ' +
      'Ensure your component is wrapped with the SyncContextProvider component.'
    );
  }

  return context;
};

// =============================================================================
// EXPORTS
// =============================================================================

export default SyncContextProvider;
export type {
  SyncContextType,
  SyncContextOptions,
  SyncStatusUpdate
};