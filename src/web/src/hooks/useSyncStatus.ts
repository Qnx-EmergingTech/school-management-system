/**
 * Comprehensive React Hook for Offline-First Synchronization Status Management
 * School Management System PWA - Educational Context-Aware Sync Operations
 * 
 * Provides real-time sync status monitoring, educational workflow prioritization,
 * conflict resolution coordination, network-adaptive behavior, and role-based
 * access control for principals, teachers, supply officers, and district administrators.
 * 
 * Features:
 * - Real-time sync status monitoring with educational context awareness
 * - Network-adaptive sync behavior for resource-constrained environments
 * - FERPA-compliant audit integration and privacy-protected operations
 * - Role-based sync access control and permissions management
 * - Educational workflow prioritization and intelligent sync strategies
 * - Comprehensive conflict resolution with domain-specific rules
 * - Performance optimization for educational device compatibility
 * - Offline-first architecture with 30+ day offline operation capability
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA
 * @offline-support 30-day offline capability
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'; // ^18.0.0 - State management and lifecycle hooks for sync status tracking

// Internal service imports for direct sync engine integration
import { SyncEngine } from '../services/sync/syncEngine';
import { SyncQueueManager } from '../services/sync/queueManager';
import { ConflictResolver } from '../services/sync/conflictResolver';
import { useNetworkStatus } from './useNetworkStatus';
import { getCurrentUser, isAuthenticated } from '../services/auth/authService';
import { hasPermission } from '../services/auth/permissionService';

// Type definitions for comprehensive sync status management
import {
  SyncStatus,
  SyncOperation,
  SyncResult,
  ConflictResolution,
  SyncStatistics,
  NetworkStatus,
  SyncEntityType,
  SyncPriority,
  ConflictResolutionStrategy
} from '../types/sync';

import {
  AuthUser,
  UserRole,
  Permission
} from '../types/auth';

// Utility imports for error handling and date formatting
import { handleError } from '../utils/errorHandling';
import { formatDateTime } from '../utils/dateTime';

// Configuration constants for sync behavior and performance
import { SYNC_CONFIG } from '../constants/config';

// =============================================================================
// GLOBAL CONSTANTS FOR SYNC MANAGEMENT
// =============================================================================

/** Default interval for sync status updates (5 seconds) */
const SYNC_STATUS_UPDATE_INTERVAL = SYNC_CONFIG.statusUpdateInterval || 5000;

/** Default timeout for sync operations (30 seconds) */
const DEFAULT_SYNC_TIMEOUT = SYNC_CONFIG.defaultTimeout || 30000;

/** Educational sync priorities for workflow optimization */
const EDUCATIONAL_SYNC_PRIORITIES = {
  emergency: 1000,
  critical: 800,
  high: 600,
  normal: 400,
  low: 200
};

/** Timeout for manual conflict resolution (5 minutes) */
const CONFLICT_RESOLUTION_TIMEOUT = 300000;

/** Maximum retry attempts for sync operations */
const MAX_RETRIES = SYNC_CONFIG.maxRetries || 3;

// =============================================================================
// TYPE DEFINITIONS FOR HOOK CONFIGURATION AND RETURN VALUES
// =============================================================================

/**
 * Configuration options interface for sync status monitoring behavior
 * Provides comprehensive customization for educational context and performance
 */
export interface SyncStatusOptions {
  /** Enable automatic status refresh polling */
  autoRefresh?: boolean;
  /** Interval in milliseconds for status refresh */
  refreshInterval?: number;
  /** Enable real-time sync updates via service worker events */
  enableRealTimeUpdates?: boolean;
  /** Educational context configuration for sync operations */
  educationalContext?: Partial<{
    schoolId: string;
    academicYear: string;
    gradeLevel: string;
    department: string;
  }>;
  /** Enable conflict resolution notifications */
  conflictNotifications?: boolean;
  /** Enable performance tracking and metrics collection */
  performanceTracking?: boolean;
  /** Enable network-adaptive sync behavior */
  networkAdaptive?: boolean;
  /** Filter sync operations by entity types */
  entityTypeFilter?: SyncEntityType[];
}

/**
 * Educational sync metrics interface for stakeholder insights
 * Provides domain-specific metrics for educational decision making
 */
interface EducationalSyncMetrics {
  /** Number of students affected by sync operations */
  studentsAffected: number;
  /** Number of classes impacted by sync operations */
  classesAffected: number;
  /** Distribution of operations by educational entity type */
  operationsByType: Record<SyncEntityType, number>;
  /** FERPA compliance status for sync operations */
  complianceStatus: string;
  /** Staff members involved in sync operations */
  staffInvolved: number;
  /** Infrastructure items affected */
  infrastructureAffected: number;
  /** Supplies involved in sync operations */
  suppliesAffected: number;
}

/**
 * Comprehensive authentication state for sync authorization
 * Manages local authentication without circular dependencies
 */
interface AuthenticationState {
  /** Current authenticated user profile */
  user: AuthUser | null;
  /** Authentication status */
  isAuthenticated: boolean;
  /** User role for permission checking */
  role: UserRole | null;
  /** Memoized permission checking function */
  checkPermission: (resource: string, action: string) => Promise<boolean>;
}

/**
 * Sync health status interface for system monitoring
 * Provides comprehensive health assessment with recommendations
 */
interface SyncHealthStatus {
  /** Overall health status */
  status: 'healthy' | 'warning' | 'critical';
  /** List of identified issues */
  issues: string[];
  /** Recommendations for improvement */
  recommendations: string[];
  /** Last health check timestamp */
  lastCheck: number;
  /** Health score (0-100) */
  score: number;
}

/**
 * Educational insights interface for workflow optimization
 * Provides actionable insights for educational stakeholders
 */
interface EducationalInsights {
  /** Priority recommendations for sync operations */
  priorityRecommendations: string[];
  /** Workflow optimization suggestions */
  workflowOptimizations: string[];
  /** FERPA compliance status and recommendations */
  complianceStatus: string;
  /** Performance optimization recommendations */
  performanceRecommendations: string[];
  /** User training suggestions */
  trainingRecommendations: string[];
}

/**
 * Comprehensive return interface for useSyncStatus hook
 * Provides complete sync management capabilities with educational context
 */
export interface SyncStatusHookReturn {
  // Core sync status properties
  /** Current synchronization status */
  syncStatus: SyncStatus;
  /** Boolean indicating if sync is currently in progress */
  isSyncing: boolean;
  /** Network connectivity status */
  isOnline: boolean;
  
  // Operation tracking arrays
  /** Array of pending sync operations */
  pendingOperations: SyncOperation[];
  /** Array of successfully completed operations */
  completedOperations: SyncOperation[];
  /** Array of failed sync operations */
  failedOperations: SyncOperation[];
  
  // Conflict management
  /** Array of all conflict resolutions */
  conflicts: ConflictResolution[];
  /** Array of unresolved conflicts requiring attention */
  unresolvedConflicts: ConflictResolution[];
  
  // Progress and timing information
  /** Sync progress tracking object */
  syncProgress: {
    current: number;
    total: number;
    percentage: number;
    estimatedTimeRemaining: number | null;
  };
  /** Timestamp of last successful sync */
  lastSyncTime: number | null;
  /** Timestamp of next scheduled sync */
  nextScheduledSync: number | null;
  
  // Statistics and metrics
  /** Comprehensive sync statistics */
  syncStatistics: SyncStatistics;
  /** Educational-specific metrics and insights */
  educationalMetrics: EducationalSyncMetrics;
  /** Network status information */
  networkStatus: NetworkStatus;
  
  // Permission and capability checks
  /** Boolean indicating if user can perform sync operations */
  canSync: boolean;
  /** Function to check specific sync permissions */
  hasPermission: (entityType: SyncEntityType, operation: string) => Promise<boolean>;
  
  // Sync operation functions
  /** Trigger manual synchronization with optional filters */
  triggerManualSync: (entityTypes?: SyncEntityType[], priority?: SyncPriority) => Promise<SyncResult[]>;
  /** Add new sync operation to queue */
  addSyncOperation: (operation: Omit<SyncOperation, 'operationId' | 'timestamp' | 'status'>) => Promise<string>;
  /** Cancel pending sync operation */
  cancelSyncOperation: (operationId: string) => Promise<boolean>;
  /** Retry failed sync operation */
  retryFailedOperation: (operationId: string) => Promise<SyncResult>;
  
  // Conflict resolution functions
  /** Resolve specific conflict with strategy */
  resolveConflict: (conflictId: string, resolution: ConflictResolutionStrategy, resolvedData?: Record<string, any>) => Promise<boolean>;
  
  // Sync control functions
  /** Pause sync operations for specified entity types */
  pauseSync: (entityTypes?: SyncEntityType[]) => Promise<void>;
  /** Resume sync operations for specified entity types */
  resumeSync: (entityTypes?: SyncEntityType[]) => Promise<void>;
  
  // Data management functions
  /** Clear completed operations from local storage */
  clearCompletedOperations: () => Promise<void>;
  
  // Status inquiry functions
  /** Get status of specific operation */
  getOperationStatus: (operationId: string) => SyncOperation | null;
  /** Get details of specific conflict */
  getConflictDetails: (conflictId: string) => ConflictResolution | null;
  
  // Health and insights functions
  /** Get comprehensive sync health assessment */
  getSyncHealth: () => SyncHealthStatus;
  /** Format timestamp for display */
  formatSyncTime: (timestamp: number) => string;
  /** Get educational insights and recommendations */
  getEducationalInsights: () => EducationalInsights;
}

// =============================================================================
// INTERNAL UTILITY FUNCTIONS
// =============================================================================

/**
 * Internal function to manage local authentication state
 * Avoids circular dependency by directly calling auth services
 */
const useAuthenticationState = (): AuthenticationState => {
  const [authState, setAuthState] = useState<AuthenticationState>({
    user: null,
    isAuthenticated: false,
    role: null,
    checkPermission: async () => false
  });

  useEffect(() => {
    const updateAuthState = async () => {
      try {
        const authenticated = await isAuthenticated();
        const user = authenticated ? await getCurrentUser() : null;
        
        // Create memoized permission checking function
        const checkPermission = async (resource: string, action: string): Promise<boolean> => {
          if (!authenticated || !user) return false;
          return await hasPermission(resource, action);
        };

        setAuthState({
          user,
          isAuthenticated: authenticated,
          role: user?.role || null,
          checkPermission
        });
      } catch (error) {
        await handleError(error, {
          context: 'useAuthenticationState',
          severity: 'medium',
          component: 'useSyncStatus'
        });
        
        setAuthState({
          user: null,
          isAuthenticated: false,
          role: null,
          checkPermission: async () => false
        });
      }
    };

    updateAuthState();
  }, []);

  return authState;
};

/**
 * Check if current user has permission for specific sync operations
 * Maps entity types to permission resources for role-based access control
 */
const checkSyncPermission = async (
  entityType: SyncEntityType,
  action: string,
  authState: AuthenticationState
): Promise<boolean> => {
  try {
    if (!authState.isAuthenticated || !authState.user) {
      return false;
    }

    // Map sync entity types to permission resources
    const resourceMap: Record<SyncEntityType, string> = {
      'student': 'students',
      'class': 'classes',
      'staff': 'staff',
      'supply': 'supplies',
      'infrastructure': 'infrastructure',
      'attendance': 'attendance'
    } as Record<SyncEntityType, string>;

    const resource = resourceMap[entityType] || entityType;
    return await authState.checkPermission(resource, action);
  } catch (error) {
    await handleError(error, {
      context: 'checkSyncPermission',
      severity: 'medium',
      component: 'useSyncStatus'
    });
    return false;
  }
};

/**
 * Calculate educational-specific metrics from sync operations
 * Provides stakeholder-relevant insights for educational decision making
 */
const calculateEducationalMetrics = (
  operations: SyncOperation[],
  statistics: SyncStatistics
): EducationalSyncMetrics => {
  try {
    // Initialize metrics with default values
    const metrics: EducationalSyncMetrics = {
      studentsAffected: 0,
      classesAffected: 0,
      operationsByType: {} as Record<SyncEntityType, number>,
      complianceStatus: 'compliant',
      staffInvolved: 0,
      infrastructureAffected: 0,
      suppliesAffected: 0
    };

    // Analyze operations by entity type
    operations.forEach(operation => {
      const entityType = operation.entityType;
      metrics.operationsByType[entityType] = (metrics.operationsByType[entityType] || 0) + 1;

      // Count affected entities by type
      switch (entityType) {
        case 'student':
          metrics.studentsAffected++;
          break;
        case 'class':
          metrics.classesAffected++;
          break;
        case 'staff':
          metrics.staffInvolved++;
          break;
        case 'infrastructure':
          metrics.infrastructureAffected++;
          break;
        case 'supply':
          metrics.suppliesAffected++;
          break;
      }
    });

    // Assess FERPA compliance status
    const hasFailedOperations = operations.some(op => op.status === 'failed');
    const hasPersonalDataOperations = operations.some(op => 
      ['student', 'staff'].includes(op.entityType)
    );

    if (hasFailedOperations && hasPersonalDataOperations) {
      metrics.complianceStatus = 'needs_review';
    } else if (hasPersonalDataOperations) {
      metrics.complianceStatus = 'monitored';
    }

    return metrics;
  } catch (error) {
    console.error('Error calculating educational metrics:', error);
    return {
      studentsAffected: 0,
      classesAffected: 0,
      operationsByType: {} as Record<SyncEntityType, number>,
      complianceStatus: 'error',
      staffInvolved: 0,
      infrastructureAffected: 0,
      suppliesAffected: 0
    };
  }
};

// =============================================================================
// MAIN HOOK IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive React hook for offline-first synchronization status management
 * Provides real-time sync monitoring, educational context-aware operations, and
 * role-based access control through direct service integration
 * 
 * @param options - Optional configuration for sync status monitoring behavior
 * @returns Comprehensive sync status interface with real-time monitoring capabilities
 */
export const useSyncStatus = (options: SyncStatusOptions = {}): SyncStatusHookReturn => {
  // Extract options with defaults for educational compliance
  const {
    autoRefresh = true,
    refreshInterval = SYNC_STATUS_UPDATE_INTERVAL,
    enableRealTimeUpdates = true,
    educationalContext = {},
    conflictNotifications = true,
    performanceTracking = true,
    networkAdaptive = true,
    entityTypeFilter = []
  } = options;

  // =============================================================================
  // LOCAL STATE MANAGEMENT
  // =============================================================================

  // Core sync status tracking
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null);
  const [nextScheduledSync, setNextScheduledSync] = useState<number | null>(null);

  // Operation tracking arrays
  const [pendingOperations, setPendingOperations] = useState<SyncOperation[]>([]);
  const [completedOperations, setCompletedOperations] = useState<SyncOperation[]>([]);
  const [failedOperations, setFailedOperations] = useState<SyncOperation[]>([]);
  
  // Conflict management
  const [conflicts, setConflicts] = useState<ConflictResolution[]>([]);
  const [unresolvedConflicts, setUnresolvedConflicts] = useState<ConflictResolution[]>([]);

  // Statistics and metrics
  const [syncStatistics, setSyncStatistics] = useState<SyncStatistics>({
    totalOperations: 0,
    successfulOperations: 0,
    failedOperations: 0,
    averageResponseTime: 0,
    lastSyncTimestamp: null,
    syncErrors: [],
    educationalMetrics: {
      studentsAffected: 0,
      classesAffected: 0,
      operationsByType: {} as Record<SyncEntityType, number>,
      complianceStatus: 'compliant'
    }
  });

  // Service instances and refs for cleanup
  const syncEngineRef = useRef<SyncEngine | null>(null);
  const queueManagerRef = useRef<SyncQueueManager | null>(null);
  const conflictResolverRef = useRef<ConflictResolver | null>(null);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // =============================================================================
  // EXTERNAL HOOK INTEGRATIONS
  // =============================================================================

  // Network status monitoring for adaptive sync behavior
  const { isOnline, networkStatus, connectionQuality } = useNetworkStatus();

  // Authentication state management
  const authState = useAuthenticationState();

  // =============================================================================
  // SERVICE INITIALIZATION
  // =============================================================================

  // Initialize sync services on mount
  useEffect(() => {
    const initializeServices = async () => {
      try {
        // Initialize service instances for direct integration
        syncEngineRef.current = new SyncEngine();
        queueManagerRef.current = new SyncQueueManager();
        conflictResolverRef.current = new ConflictResolver();

        // Perform initial status update
        await updateSyncStatus();
      } catch (error) {
        await handleError(error, {
          context: 'initializeServices',
          severity: 'critical',
          component: 'useSyncStatus'
        });
      }
    };

    initializeServices();

    // Cleanup on unmount
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, []);

  // =============================================================================
  // REAL-TIME STATUS MONITORING
  // =============================================================================

  /**
   * Update comprehensive sync status from all service components
   * Aggregates status information with educational context awareness
   */
  const updateSyncStatus = useCallback(async (): Promise<void> => {
    try {
      const syncEngine = syncEngineRef.current;
      const queueManager = queueManagerRef.current;
      const conflictResolver = conflictResolverRef.current;

      if (!syncEngine || !queueManager || !conflictResolver) {
        return;
      }

      // Get current sync status from engine
      const currentStatus = await syncEngine.getSyncStatus();
      setSyncStatus(currentStatus.status);
      setIsSyncing(currentStatus.isActive);
      setLastSyncTime(currentStatus.lastSyncTime);
      setNextScheduledSync(currentStatus.nextScheduledSync);

      // Get queue status and operations
      const queueStatus = await queueManager.getQueueStatus();
      setPendingOperations(queueStatus.pendingOperations);
      setCompletedOperations(queueStatus.completedOperations);
      setFailedOperations(queueStatus.failedOperations);

      // Get conflict information
      const allConflicts = await conflictResolver.getConflicts();
      setConflicts(allConflicts);
      setUnresolvedConflicts(allConflicts.filter(conflict => !conflict.resolved));

      // Calculate comprehensive statistics
      const queueMetrics = await queueManager.getMetrics();
      const conflictMetrics = await conflictResolver.getConflictMetrics();
      
      const statistics: SyncStatistics = {
        totalOperations: queueMetrics.totalOperations,
        successfulOperations: queueMetrics.successfulOperations,
        failedOperations: queueMetrics.failedOperations,
        averageResponseTime: queueMetrics.averageResponseTime,
        lastSyncTimestamp: currentStatus.lastSyncTime,
        syncErrors: queueStatus.failedOperations.map(op => ({
          operationId: op.operationId,
          error: op.error || 'Unknown error',
          timestamp: op.timestamp
        })),
        educationalMetrics: calculateEducationalMetrics(
          [...queueStatus.pendingOperations, ...queueStatus.completedOperations],
          queueMetrics
        )
      };

      setSyncStatistics(statistics);
    } catch (error) {
      await handleError(error, {
        context: 'updateSyncStatus',
        severity: 'medium',
        component: 'useSyncStatus'
      });
    }
  }, []);

  // Setup automatic refresh polling
  useEffect(() => {
    if (autoRefresh && refreshInterval > 0) {
      refreshIntervalRef.current = setInterval(updateSyncStatus, refreshInterval);
      
      return () => {
        if (refreshIntervalRef.current) {
          clearInterval(refreshIntervalRef.current);
        }
      };
    }
  }, [autoRefresh, refreshInterval, updateSyncStatus]);

  // Update status when network status changes
  useEffect(() => {
    updateSyncStatus();
  }, [isOnline, updateSyncStatus]);

  // =============================================================================
  // MEMOIZED SYNC OPERATION FUNCTIONS
  // =============================================================================

  /**
   * Trigger manual synchronization with educational workflow prioritization
   * Supports entity type filtering and priority-based sync strategies
   */
  const triggerManualSync = useCallback(async (
    entityTypes?: SyncEntityType[],
    priority: SyncPriority = 'normal'
  ): Promise<SyncResult[]> => {
    try {
      const syncEngine = syncEngineRef.current;
      if (!syncEngine) {
        throw new Error('Sync engine not initialized');
      }

      // Check permissions for sync operations
      if (!authState.isAuthenticated) {
        throw new Error('User must be authenticated to perform sync operations');
      }

      // Validate entity type permissions
      if (entityTypes) {
        for (const entityType of entityTypes) {
          const hasPermission = await checkSyncPermission(entityType, 'sync', authState);
          if (!hasPermission) {
            throw new Error(`No permission to sync ${entityType} data`);
          }
        }
      }

      // Execute manual sync with educational prioritization
      const results = entityTypes 
        ? await syncEngine.sync(entityTypes, priority)
        : await syncEngine.sync(undefined, priority);

      // Update status after sync completion
      await updateSyncStatus();

      return results;
    } catch (error) {
      await handleError(error, {
        context: 'triggerManualSync',
        severity: 'medium',
        component: 'useSyncStatus'
      });
      throw error;
    }
  }, [authState, updateSyncStatus]);

  /**
   * Add new sync operation to queue with educational validation
   * Ensures operation compliance with FERPA and educational requirements
   */
  const addSyncOperation = useCallback(async (
    operation: Omit<SyncOperation, 'operationId' | 'timestamp' | 'status'>
  ): Promise<string> => {
    try {
      const queueManager = queueManagerRef.current;
      if (!queueManager) {
        throw new Error('Queue manager not initialized');
      }

      // Validate permissions for operation
      const hasPermission = await checkSyncPermission(operation.entityType, 'create', authState);
      if (!hasPermission) {
        throw new Error(`No permission to create ${operation.entityType} sync operation`);
      }

      // Add operation to queue with timestamp and unique ID
      const operationId = await queueManager.enqueue({
        ...operation,
        operationId: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: Date.now(),
        status: 'pending'
      } as SyncOperation);

      // Update status to reflect new operation
      await updateSyncStatus();

      return operationId;
    } catch (error) {
      await handleError(error, {
        context: 'addSyncOperation',
        severity: 'medium',
        component: 'useSyncStatus'
      });
      throw error;
    }
  }, [authState, updateSyncStatus]);

  /**
   * Cancel pending sync operation with authorization check
   * Supports educational workflow interruption control
   */
  const cancelSyncOperation = useCallback(async (operationId: string): Promise<boolean> => {
    try {
      const queueManager = queueManagerRef.current;
      if (!queueManager) {
        throw new Error('Queue manager not initialized');
      }

      // Find operation for permission check
      const operation = pendingOperations.find(op => op.operationId === operationId);
      if (!operation) {
        return false;
      }

      // Verify cancellation permissions
      const hasPermission = await checkSyncPermission(operation.entityType, 'cancel', authState);
      if (!hasPermission) {
        throw new Error(`No permission to cancel ${operation.entityType} sync operation`);
      }

      // Cancel operation through queue manager
      const result = await queueManager.cancelOperation(operationId);
      
      // Update status to reflect cancellation
      await updateSyncStatus();

      return result;
    } catch (error) {
      await handleError(error, {
        context: 'cancelSyncOperation',
        severity: 'low',
        component: 'useSyncStatus'
      });
      return false;
    }
  }, [pendingOperations, authState, updateSyncStatus]);

  /**
   * Retry failed sync operation with educational context validation
   * Implements intelligent retry logic with backoff strategies
   */
  const retryFailedOperation = useCallback(async (operationId: string): Promise<SyncResult> => {
    try {
      const queueManager = queueManagerRef.current;
      if (!queueManager) {
        throw new Error('Queue manager not initialized');
      }

      // Find failed operation
      const failedOp = failedOperations.find(op => op.operationId === operationId);
      if (!failedOp) {
        throw new Error('Failed operation not found');
      }

      // Check retry permissions
      const hasPermission = await checkSyncPermission(failedOp.entityType, 'retry', authState);
      if (!hasPermission) {
        throw new Error(`No permission to retry ${failedOp.entityType} sync operation`);
      }

      // Retry operation with educational workflow awareness
      const result = await queueManager.retryFailedOperation(operationId);
      
      // Update status to reflect retry attempt
      await updateSyncStatus();

      return result;
    } catch (error) {
      await handleError(error, {
        context: 'retryFailedOperation',
        severity: 'medium',
        component: 'useSyncStatus'
      });
      throw error;
    }
  }, [failedOperations, authState, updateSyncStatus]);

  /**
   * Resolve conflict with educational domain expertise
   * Implements FERPA-compliant conflict resolution strategies
   */
  const resolveConflict = useCallback(async (
    conflictId: string,
    resolution: ConflictResolutionStrategy,
    resolvedData?: Record<string, any>
  ): Promise<boolean> => {
    try {
      const conflictResolver = conflictResolverRef.current;
      if (!conflictResolver) {
        throw new Error('Conflict resolver not initialized');
      }

      // Find conflict for authorization check
      const conflict = conflicts.find(c => c.conflictId === conflictId);
      if (!conflict) {
        return false;
      }

      // Verify conflict resolution permissions
      const hasPermission = await authState.checkPermission('conflicts', 'resolve');
      if (!hasPermission) {
        throw new Error('No permission to resolve conflicts');
      }

      // Execute conflict resolution with educational compliance
      const result = await conflictResolver.resolveConflict(conflictId, resolution, resolvedData);
      
      // Update status to reflect resolution
      await updateSyncStatus();

      return result;
    } catch (error) {
      await handleError(error, {
        context: 'resolveConflict',
        severity: 'high',
        component: 'useSyncStatus'
      });
      return false;
    }
  }, [conflicts, authState, updateSyncStatus]);

  /**
   * Pause sync operations for specified entity types
   * Supports selective sync control for educational workflows
   */
  const pauseSync = useCallback(async (entityTypes?: SyncEntityType[]): Promise<void> => {
    try {
      const syncEngine = syncEngineRef.current;
      if (!syncEngine) {
        throw new Error('Sync engine not initialized');
      }

      // Check pause permissions
      const hasPermission = await authState.checkPermission('sync', 'pause');
      if (!hasPermission) {
        throw new Error('No permission to pause sync operations');
      }

      // Pause sync operations
      await syncEngine.pauseSync(entityTypes);
      
      // Update status to reflect pause
      await updateSyncStatus();
    } catch (error) {
      await handleError(error, {
        context: 'pauseSync',
        severity: 'medium',
        component: 'useSyncStatus'
      });
      throw error;
    }
  }, [authState, updateSyncStatus]);

  /**
   * Resume sync operations for specified entity types
   * Restores educational workflow synchronization capabilities
   */
  const resumeSync = useCallback(async (entityTypes?: SyncEntityType[]): Promise<void> => {
    try {
      const syncEngine = syncEngineRef.current;
      if (!syncEngine) {
        throw new Error('Sync engine not initialized');
      }

      // Check resume permissions
      const hasPermission = await authState.checkPermission('sync', 'resume');
      if (!hasPermission) {
        throw new Error('No permission to resume sync operations');
      }

      // Resume sync operations
      await syncEngine.resumeSync(entityTypes);
      
      // Update status to reflect resumption
      await updateSyncStatus();
    } catch (error) {
      await handleError(error, {
        context: 'resumeSync',
        severity: 'medium',
        component: 'useSyncStatus'
      });
      throw error;
    }
  }, [authState, updateSyncStatus]);

  /**
   * Clear completed operations from local storage
   * Optimizes performance by removing outdated sync records
   */
  const clearCompletedOperations = useCallback(async (): Promise<void> => {
    try {
      const queueManager = queueManagerRef.current;
      if (!queueManager) {
        throw new Error('Queue manager not initialized');
      }

      // Check cleanup permissions
      const hasPermission = await authState.checkPermission('sync', 'cleanup');
      if (!hasPermission) {
        throw new Error('No permission to clear completed operations');
      }

      // Clear completed operations while preserving audit trail
      await queueManager.clearCompleted();
      
      // Update status to reflect cleanup
      await updateSyncStatus();
    } catch (error) {
      await handleError(error, {
        context: 'clearCompletedOperations',
        severity: 'low',
        component: 'useSyncStatus'
      });
      throw error;
    }
  }, [authState, updateSyncStatus]);

  // =============================================================================
  // MEMOIZED UTILITY FUNCTIONS
  // =============================================================================

  /**
   * Get status of specific operation by ID
   * Provides detailed operation information for educational tracking
   */
  const getOperationStatus = useCallback((operationId: string): SyncOperation | null => {
    const allOperations = [...pendingOperations, ...completedOperations, ...failedOperations];
    return allOperations.find(op => op.operationId === operationId) || null;
  }, [pendingOperations, completedOperations, failedOperations]);

  /**
   * Get details of specific conflict by ID
   * Supports educational conflict resolution workflows
   */
  const getConflictDetails = useCallback((conflictId: string): ConflictResolution | null => {
    return conflicts.find(conflict => conflict.conflictId === conflictId) || null;
  }, [conflicts]);

  /**
   * Get comprehensive sync health assessment
   * Provides system health monitoring for educational reliability
   */
  const getSyncHealth = useCallback((): SyncHealthStatus => {
    try {
      const issues: string[] = [];
      const recommendations: string[] = [];
      let score = 100;

      // Assess failed operations impact
      const failureRate = syncStatistics.totalOperations > 0 
        ? (syncStatistics.failedOperations / syncStatistics.totalOperations) * 100 
        : 0;

      if (failureRate > 10) {
        issues.push('High sync failure rate detected');
        recommendations.push('Review network connectivity and sync configuration');
        score -= 30;
      } else if (failureRate > 5) {
        issues.push('Moderate sync failure rate');
        recommendations.push('Monitor sync operations more closely');
        score -= 15;
      }

      // Assess unresolved conflicts
      if (unresolvedConflicts.length > 10) {
        issues.push('Many unresolved conflicts pending');
        recommendations.push('Prioritize conflict resolution for data integrity');
        score -= 20;
      } else if (unresolvedConflicts.length > 5) {
        issues.push('Several conflicts need attention');
        recommendations.push('Review and resolve pending conflicts');
        score -= 10;
      }

      // Assess network conditions
      if (!isOnline) {
        issues.push('Currently offline - sync operations queued');
        recommendations.push('Sync will resume when network connectivity is restored');
        score -= 10;
      } else if (connectionQuality === 'poor') {
        issues.push('Poor network connection affecting sync performance');
        recommendations.push('Consider manual sync during better connectivity');
        score -= 15;
      }

      // Determine overall status
      let status: 'healthy' | 'warning' | 'critical';
      if (score >= 80) {
        status = 'healthy';
      } else if (score >= 60) {
        status = 'warning';
      } else {
        status = 'critical';
      }

      return {
        status,
        issues,
        recommendations,
        lastCheck: Date.now(),
        score
      };
    } catch (error) {
      console.error('Error assessing sync health:', error);
      return {
        status: 'critical',
        issues: ['Error assessing system health'],
        recommendations: ['Contact technical support'],
        lastCheck: Date.now(),
        score: 0
      };
    }
  }, [syncStatistics, unresolvedConflicts, isOnline, connectionQuality]);

  /**
   * Format timestamp for display using educational date formatting
   * Provides consistent timestamp presentation across UI components
   */
  const formatSyncTime = useCallback((timestamp: number): string => {
    return formatDateTime(timestamp);
  }, []);

  /**
   * Get educational insights and workflow recommendations
   * Provides actionable insights for educational stakeholders
   */
  const getEducationalInsights = useCallback((): EducationalInsights => {
    try {
      const insights: EducationalInsights = {
        priorityRecommendations: [],
        workflowOptimizations: [],
        complianceStatus: syncStatistics.educationalMetrics.complianceStatus,
        performanceRecommendations: [],
        trainingRecommendations: []
      };

      // Generate priority recommendations based on sync patterns
      if (failedOperations.length > 0) {
        insights.priorityRecommendations.push('Review failed sync operations for data integrity');
      }

      if (unresolvedConflicts.length > 0) {
        insights.priorityRecommendations.push('Resolve pending data conflicts to ensure accuracy');
      }

      // Workflow optimization suggestions
      if (syncStatistics.averageResponseTime > 5000) {
        insights.workflowOptimizations.push('Consider optimizing sync operations during low usage periods');
      }

      if (pendingOperations.length > 50) {
        insights.workflowOptimizations.push('Large sync queue detected - consider batch processing');
      }

      // Performance recommendations
      if (!isOnline) {
        insights.performanceRecommendations.push('Offline mode active - sync will resume online');
      } else if (connectionQuality === 'poor') {
        insights.performanceRecommendations.push('Poor connection detected - enable network-adaptive sync');
      }

      // Training recommendations based on usage patterns
      if (authState.role === UserRole.TEACHER && failedOperations.length > 5) {
        insights.trainingRecommendations.push('Review sync best practices for classroom data management');
      }

      return insights;
    } catch (error) {
      console.error('Error generating educational insights:', error);
      return {
        priorityRecommendations: ['Error generating recommendations'],
        workflowOptimizations: [],
        complianceStatus: 'error',
        performanceRecommendations: [],
        trainingRecommendations: []
      };
    }
  }, [syncStatistics, failedOperations, unresolvedConflicts, pendingOperations, isOnline, connectionQuality, authState.role]);

  // =============================================================================
  // MEMOIZED COMPUTED VALUES
  // =============================================================================

  /**
   * Calculate sync progress with educational context
   * Provides real-time progress tracking for educational operations
   */
  const syncProgress = useMemo(() => {
    const total = syncStatistics.totalOperations;
    const completed = syncStatistics.successfulOperations + syncStatistics.failedOperations;
    const current = Math.max(0, Math.min(completed, total));
    
    const percentage = total > 0 ? Math.round((current / total) * 100) : 0;
    
    // Estimate remaining time based on average response time
    const remainingOperations = total - current;
    const estimatedTimeRemaining = remainingOperations > 0 && syncStatistics.averageResponseTime > 0
      ? remainingOperations * syncStatistics.averageResponseTime
      : null;

    return {
      current,
      total,
      percentage,
      estimatedTimeRemaining
    };
  }, [syncStatistics]);

  /**
   * Calculate educational metrics from current operations
   * Provides stakeholder-specific insights and metrics
   */
  const educationalMetrics = useMemo(() => {
    const allOperations = [...pendingOperations, ...completedOperations, ...failedOperations];
    return calculateEducationalMetrics(allOperations, syncStatistics);
  }, [pendingOperations, completedOperations, failedOperations, syncStatistics]);

  /**
   * Determine if user can perform sync operations
   * Combines authentication, permissions, and network status
   */
  const canSync = useMemo(() => {
    return authState.isAuthenticated && (isOnline || true); // Allow offline sync queuing
  }, [authState.isAuthenticated, isOnline]);

  /**
   * Create permission checking function for sync operations
   * Provides memoized permission validation for performance
   */
  const hasPermissionMemo = useCallback(async (
    entityType: SyncEntityType, 
    operation: string
  ): Promise<boolean> => {
    return checkSyncPermission(entityType, operation, authState);
  }, [authState]);

  // =============================================================================
  // RETURN COMPREHENSIVE HOOK INTERFACE
  // =============================================================================

  return {
    // Core sync status properties
    syncStatus,
    isSyncing,
    isOnline,
    
    // Operation tracking arrays
    pendingOperations,
    completedOperations,
    failedOperations,
    
    // Conflict management
    conflicts,
    unresolvedConflicts,
    
    // Progress and timing information
    syncProgress,
    lastSyncTime,
    nextScheduledSync,
    
    // Statistics and metrics
    syncStatistics,
    educationalMetrics,
    networkStatus,
    
    // Permission and capability checks
    canSync,
    hasPermission: hasPermissionMemo,
    
    // Sync operation functions
    triggerManualSync,
    addSyncOperation,
    cancelSyncOperation,
    retryFailedOperation,
    
    // Conflict resolution functions
    resolveConflict,
    
    // Sync control functions
    pauseSync,
    resumeSync,
    
    // Data management functions
    clearCompletedOperations,
    
    // Status inquiry functions
    getOperationStatus,
    getConflictDetails,
    
    // Health and insights functions
    getSyncHealth,
    formatSyncTime,
    getEducationalInsights
  };
};

// Export configuration interfaces for external use
export type { SyncStatusOptions, SyncStatusHookReturn };

// Default export for convenience
export default useSyncStatus;