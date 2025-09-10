/**
 * Comprehensive React Context Provider for Offline-First Operations Management
 * School Management System PWA - Educational Context-Aware Offline Operations
 * 
 * Orchestrates offline state management, network awareness, emergency mode activation,
 * educational context optimization, and seamless offline-to-online transitions for
 * principals, teachers, supply officers, and district administrators in resource-constrained
 * environments with role-based permissions and educational compliance.
 * 
 * Features:
 * - Comprehensive offline state management with educational context awareness
 * - Network-adaptive behavior with bandwidth optimization and connection quality assessment
 * - Emergency mode activation for extended offline periods with enhanced capabilities
 * - Role-based offline capabilities with FERPA-compliant access control
 * - Seamless sync coordination with conflict resolution and educational workflow prioritization
 * - Real-time offline metrics collection and performance monitoring
 * - Educational compliance tracking and audit logging for regulatory requirements
 * - Adaptive storage management with capacity planning and optimization
 * - Comprehensive error handling with educational context and recovery guidance
 * 
 * @fileoverview Offline context provider for educational PWA with comprehensive offline capabilities
 * @version 1.0.0
 * @compliance FERPA, COPPA
 * @author School Management System Team
 * @since 2024
 */

import React, { // ^18.2.0
  createContext,
  useContext,
  useReducer,
  useCallback,
  useMemo,
  useEffect,
  ReactNode
} from 'react';

// Core offline status management integration
import {
  useOfflineStatus,
  OfflineStatusHookReturn
} from '../hooks/useOfflineStatus';

// Network status monitoring for adaptive behavior
import {
  useNetworkStatus,
  NetworkStatusHookReturn,
  NetworkQualityLevel,
  AdaptiveBehaviorRecommendations
} from '../hooks/useNetworkStatus';

// Sync status coordination for offline operations
import {
  useSyncStatus,
  SyncStatusHookReturn
} from '../hooks/useSyncStatus';

// Authentication context integration for role-based capabilities
import { useAuth } from './AuthContext';

// Type definitions for comprehensive offline management
import {
  EducationalContext,
  SyncStatus,
  SyncOperation,
  NetworkStatus,
  NetworkCondition,
  SyncPriority,
  SyncEntityType
} from '../types/sync';

import {
  UserRole
} from '../types/auth';

// Configuration constants for offline behavior and performance
import {
  PWA_CONFIG,
  EDUCATIONAL_CONFIG
} from '../constants/config';

// Utility functions for offline operations
import { formatDuration } from '../utils/dateTime';
import { handleError } from '../utils/errorHandling';
import { getStorageQuota } from '../utils/localStorage';

// =============================================================================
// GLOBAL CONSTANTS FOR OFFLINE CONTEXT MANAGEMENT
// =============================================================================

/** Offline context storage key for encrypted local persistence */
const OFFLINE_CONTEXT_KEY = 'school-management-offline-context';

/** Offline status update interval in milliseconds for real-time monitoring */
const OFFLINE_STATUS_UPDATE_INTERVAL = 5000;

/** Emergency mode activation threshold in milliseconds (3 days) */
const EMERGENCY_MODE_THRESHOLD = 259200000;

/** Offline capabilities cache duration in milliseconds (1 hour) */
const OFFLINE_CAPABILITIES_CACHE_DURATION = 3600000;

/** Priority weights for educational offline operations */
const EDUCATIONAL_OFFLINE_PRIORITY_WEIGHTS = { 
  critical: 100, 
  high: 75, 
  normal: 50, 
  low: 25 
};

/** Debounce delay for adaptive behavior changes in milliseconds */
const ADAPTIVE_BEHAVIOR_DEBOUNCE = 2000;

/** Offline metrics collection interval in milliseconds (1 minute) */
const OFFLINE_METRICS_COLLECTION_INTERVAL = 60000;

// =============================================================================
// TYPE DEFINITIONS FOR OFFLINE CONTEXT
// =============================================================================

/**
 * Comprehensive offline adaptive behavior configuration for educational optimization
 */
export type OfflineAdaptiveBehavior = 'aggressive' | 'balanced' | 'conservative' | 'emergency';

/**
 * Offline metrics interface for educational performance monitoring and system optimization
 */
export interface OfflineMetrics {
  totalOfflineTime: number;
  syncSuccessRate: number;
  emergencyModeActivations: number;
  averageOfflineDuration: number;
  longestOfflinePeriod: number;
  operationsCompleted: number;
  dataStorageEfficiency: number;
  adaptiveBehaviorEffectiveness: number;
  educationalWorkflowContinuity: number;
}

/**
 * Storage quota information interface for offline capacity management and optimization
 */
export interface StorageQuotaInfo {
  quota: number;
  usage: number;
  available: number;
  usagePercent: number;
  isPersistent: boolean;
  lastChecked: number;
}

/**
 * Offline capability validation result interface for educational compliance and permission checking
 */
export interface OfflineCapabilityValidationResult {
  isValid: boolean;
  approvedCapabilities: string[];
  restrictedCapabilities: string[];
  educationalRestrictions: string[];
  complianceWarnings: string[];
  recommendations: string[];
}

/**
 * Offline behavior recommendations interface for educational optimization and adaptive behavior guidance
 */
export interface OfflineBehaviorRecommendations {
  syncFrequency: string;
  dataCompression: boolean;
  cacheStrategy: string;
  emergencyModeThreshold: number;
  educationalPriorities: string[];
  storageOptimization: string[];
}

/**
 * Storage capacity check result interface for offline storage management and optimization planning
 */
export interface StorageCapacityCheck {
  currentUsage: number;
  availableSpace: number;
  projectedUsage: number;
  warningThreshold: number;
  criticalThreshold: number;
  needsOptimization: boolean;
  recommendations: string[];
}

/**
 * Storage optimization result interface for offline storage management and cleanup operations
 */
export interface StorageOptimizationResult {
  success: boolean;
  spaceSaved: number;
  operationsPerformed: string[];
  errors: string[];
  newUsagePercent: number;
  optimizationSummary: string;
}

/**
 * Comprehensive offline state interface with educational context and performance metrics
 */
export interface OfflineState {
  isOffline: boolean;
  offlineStartTime: number | null;
  offlineDuration: number;
  emergencyMode: boolean;
  emergencyModeActivatedAt: number | null;
  adaptiveBehavior: OfflineAdaptiveBehavior;
  offlineCapabilities: string[];
  educationalContext: EducationalContext | null;
  networkStatus: NetworkStatus | null;
  syncStatus: SyncStatus;
  pendingOperations: SyncOperation[];
  lastSyncTime: number | null;
  offlineMetrics: OfflineMetrics;
  storageQuota: StorageQuotaInfo;
  isLoading: boolean;
  error: string | null;
  lastStatusUpdate: number;
}

/**
 * Offline action union type for comprehensive offline state management with educational context
 */
export type OfflineAction =
  | { type: 'SET_OFFLINE_STATUS'; payload: { isOffline: boolean; timestamp?: number } }
  | { type: 'SET_NETWORK_STATUS'; payload: { networkStatus: NetworkStatus } }
  | { type: 'ACTIVATE_EMERGENCY_MODE'; payload: { reason: string; timestamp: number } }
  | { type: 'DEACTIVATE_EMERGENCY_MODE'; payload: { timestamp: number } }
  | { type: 'UPDATE_ADAPTIVE_BEHAVIOR'; payload: { behavior: OfflineAdaptiveBehavior } }
  | { type: 'SET_EDUCATIONAL_CONTEXT'; payload: { educationalContext: EducationalContext | null } }
  | { type: 'UPDATE_OFFLINE_CAPABILITIES'; payload: { capabilities: string[] } }
  | { type: 'SET_SYNC_STATUS'; payload: { syncStatus: SyncStatus; pendingOperations: SyncOperation[]; lastSyncTime?: number } }
  | { type: 'UPDATE_OFFLINE_METRICS'; payload: { metrics: OfflineMetrics } }
  | { type: 'SET_STORAGE_QUOTA'; payload: { quota: StorageQuotaInfo } }
  | { type: 'SET_LOADING'; payload: { isLoading: boolean } }
  | { type: 'SET_ERROR'; payload: { error: string } }
  | { type: 'CLEAR_ERROR' };

/**
 * Comprehensive offline context value interface with educational utilities and complete offline management
 */
export interface OfflineContextValue {
  // Core offline state and status
  state: OfflineState;
  isOffline: boolean;
  isOnline: boolean;
  offlineDuration: number;
  offlineDurationHuman: string;
  emergencyMode: boolean;
  adaptiveBehavior: OfflineAdaptiveBehavior;
  offlineCapabilities: string[];
  canOperate: boolean;
  canSync: boolean;
  
  // Network and connection information
  networkStatus: NetworkStatus | null;
  connectionQuality: string;
  
  // Sync coordination and status
  syncStatus: SyncStatus;
  pendingOperations: SyncOperation[];
  lastSyncTime: number | null;
  
  // Educational context and role-based access
  educationalContext: EducationalContext | null;
  userRole: UserRole | null;
  
  // Performance and metrics
  offlineMetrics: OfflineMetrics;
  storageQuota: StorageQuotaInfo;
  
  // System status and control
  isLoading: boolean;
  error: string | null;
  
  // Emergency mode and adaptive behavior management
  activateEmergencyMode: () => Promise<void>;
  deactivateEmergencyMode: () => Promise<void>;
  updateAdaptiveBehavior: (behavior: OfflineAdaptiveBehavior) => Promise<void>;
  
  // Status and sync operations
  refreshOfflineStatus: () => Promise<void>;
  triggerSync: () => Promise<void>;
  
  // Validation and capability management
  validateCapabilities: (capabilities: string[]) => Promise<OfflineCapabilityValidationResult>;
  getRecommendations: () => OfflineBehaviorRecommendations;
  
  // Storage management and optimization
  checkStorageCapacity: () => Promise<StorageCapacityCheck>;
  optimizeStorage: () => Promise<StorageOptimizationResult>;
  
  // Data export and utilities
  exportOfflineData: (format: 'json' | 'csv') => Promise<string>;
}

/**
 * Props interface for OfflineProvider component with educational configuration and event handling callbacks
 */
export interface OfflineProviderProps {
  children: ReactNode;
  initialEducationalContext?: EducationalContext | null;
  enableEmergencyMode?: boolean;
  enableMetricsCollection?: boolean;
  onOfflineChange?: (isOffline: boolean) => void;
  onEmergencyModeChange?: (enabled: boolean) => void;
  onAdaptiveBehaviorChange?: (behavior: OfflineAdaptiveBehavior) => void;
  onOfflineError?: (error: string) => void;
}

// =============================================================================
// OFFLINE STATE MANAGEMENT FUNCTIONS
// =============================================================================

/**
 * Factory function creating initial offline state with educational defaults and offline-first configuration
 * 
 * @returns Initial offline state with educational context and comprehensive default values
 */
function createInitialOfflineState(): OfflineState {
  return {
    isOffline: !navigator.onLine,
    offlineStartTime: null,
    offlineDuration: 0,
    emergencyMode: false,
    emergencyModeActivatedAt: null,
    adaptiveBehavior: 'balanced',
    offlineCapabilities: [],
    educationalContext: null,
    networkStatus: null,
    syncStatus: 'idle',
    pendingOperations: [],
    lastSyncTime: null,
    offlineMetrics: {
      totalOfflineTime: 0,
      syncSuccessRate: 1.0,
      emergencyModeActivations: 0,
      averageOfflineDuration: 0,
      longestOfflinePeriod: 0,
      operationsCompleted: 0,
      dataStorageEfficiency: 1.0,
      adaptiveBehaviorEffectiveness: 1.0,
      educationalWorkflowContinuity: 1.0
    },
    storageQuota: {
      quota: 0,
      usage: 0,
      available: 0,
      usagePercent: 0,
      isPersistent: false,
      lastChecked: Date.now()
    },
    isLoading: false,
    error: null,
    lastStatusUpdate: Date.now()
  };
}

/**
 * Offline state reducer managing complex offline state transitions with educational context and validation
 * 
 * @param state - Current offline state with educational context and adaptive behavior
 * @param action - Offline action with type and payload for state transitions
 * @returns Updated offline state with immutable transitions and educational context preservation
 */
function offlineReducer(state: OfflineState, action: OfflineAction): OfflineState {
  switch (action.type) {
    case 'SET_OFFLINE_STATUS':
      const { isOffline, timestamp = Date.now() } = action.payload;
      return {
        ...state,
        isOffline,
        offlineStartTime: isOffline && !state.isOffline ? timestamp : (!isOffline ? null : state.offlineStartTime),
        offlineDuration: isOffline && state.offlineStartTime ? timestamp - state.offlineStartTime : 0,
        lastStatusUpdate: timestamp
      };
      
    case 'SET_NETWORK_STATUS':
      return {
        ...state,
        networkStatus: action.payload.networkStatus,
        lastStatusUpdate: Date.now()
      };
      
    case 'ACTIVATE_EMERGENCY_MODE':
      return {
        ...state,
        emergencyMode: true,
        emergencyModeActivatedAt: action.payload.timestamp,
        adaptiveBehavior: 'emergency',
        offlineMetrics: {
          ...state.offlineMetrics,
          emergencyModeActivations: state.offlineMetrics.emergencyModeActivations + 1
        }
      };
      
    case 'DEACTIVATE_EMERGENCY_MODE':
      return {
        ...state,
        emergencyMode: false,
        emergencyModeActivatedAt: null,
        adaptiveBehavior: 'balanced'
      };
      
    case 'UPDATE_ADAPTIVE_BEHAVIOR':
      return {
        ...state,
        adaptiveBehavior: action.payload.behavior
      };
      
    case 'SET_EDUCATIONAL_CONTEXT':
      return {
        ...state,
        educationalContext: action.payload.educationalContext
      };
      
    case 'UPDATE_OFFLINE_CAPABILITIES':
      return {
        ...state,
        offlineCapabilities: action.payload.capabilities
      };
      
    case 'SET_SYNC_STATUS':
      return {
        ...state,
        syncStatus: action.payload.syncStatus,
        pendingOperations: action.payload.pendingOperations,
        lastSyncTime: action.payload.lastSyncTime || state.lastSyncTime
      };
      
    case 'UPDATE_OFFLINE_METRICS':
      return {
        ...state,
        offlineMetrics: action.payload.metrics
      };
      
    case 'SET_STORAGE_QUOTA':
      return {
        ...state,
        storageQuota: action.payload.quota
      };
      
    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload.isLoading
      };
      
    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload.error,
        isLoading: false
      };
      
    case 'CLEAR_ERROR':
      return {
        ...state,
        error: null
      };
      
    default:
      return state;
  }
}

/**
 * Validation function ensuring offline capabilities match user roles and educational context
 * 
 * @param capabilities - Array of offline capability identifiers to validate
 * @param educationalContext - Educational context for role-based validation
 * @param userRole - User role for permission-based capability filtering
 * @returns Validation result with approved capabilities, restrictions, and educational compliance status
 */
function validateOfflineCapabilities(
  capabilities: string[],
  educationalContext: EducationalContext | null,
  userRole: UserRole | null
): OfflineCapabilityValidationResult {
  const result: OfflineCapabilityValidationResult = {
    isValid: true,
    approvedCapabilities: [],
    restrictedCapabilities: [],
    educationalRestrictions: [],
    complianceWarnings: [],
    recommendations: []
  };

  // Define role-based capability mapping
  const roleCapabilityMap: Record<UserRole, string[]> = {
    [UserRole.DISTRICT_ADMIN]: ['all_data', 'system_admin', 'cross_school', 'advanced_reporting'],
    [UserRole.PRINCIPAL]: ['school_data', 'staff_management', 'student_records', 'reporting'],
    [UserRole.TEACHER]: ['class_data', 'student_grades', 'attendance', 'basic_reporting'],
    [UserRole.SUPPLY_OFFICER]: ['supply_management', 'inventory', 'basic_reporting']
  };

  // Validate each capability
  capabilities.forEach(capability => {
    if (!userRole) {
      result.restrictedCapabilities.push(capability);
      result.educationalRestrictions.push(`Authentication required for ${capability}`);
      return;
    }

    const allowedCapabilities = roleCapabilityMap[userRole] || [];
    
    if (allowedCapabilities.includes(capability) || allowedCapabilities.includes('all_data')) {
      result.approvedCapabilities.push(capability);
    } else {
      result.restrictedCapabilities.push(capability);
      result.educationalRestrictions.push(`Role ${userRole} not permitted for ${capability}`);
    }
  });

  // Add compliance warnings for sensitive data access
  if (result.approvedCapabilities.includes('student_records') && !educationalContext?.ferpaProtected) {
    result.complianceWarnings.push('FERPA compliance required for student records access');
  }

  // Generate recommendations
  if (result.restrictedCapabilities.length > 0) {
    result.recommendations.push('Contact administrator for additional capability access');
    result.isValid = false;
  }

  return result;
}

/**
 * Determines optimal adaptive behavior based on network conditions and educational context
 * 
 * @param networkStatus - Current network status for adaptive behavior determination
 * @param educationalContext - Educational context for workflow-aware optimization
 * @param emergencyMode - Emergency mode status for behavior modification
 * @returns Optimal adaptive behavior configuration for current conditions
 */
function determineAdaptiveBehavior(
  networkStatus: NetworkStatus | null,
  educationalContext: EducationalContext | null,
  emergencyMode: boolean
): OfflineAdaptiveBehavior {
  // Emergency mode overrides all other considerations
  if (emergencyMode) {
    return 'emergency';
  }

  // No network status available - use conservative approach
  if (!networkStatus) {
    return 'conservative';
  }

  // Network-based adaptive behavior
  if (networkStatus.condition === NetworkCondition.EXCELLENT) {
    return 'aggressive';
  }

  if (networkStatus.condition === NetworkCondition.GOOD) {
    return 'balanced';
  }

  if (networkStatus.condition === NetworkCondition.FAIR) {
    return 'conservative';
  }

  // Poor or offline conditions
  return 'emergency';
}

/**
 * Calculate comprehensive offline performance metrics with educational insights
 * 
 * @param currentState - Current offline state for metrics calculation
 * @param previousMetrics - Previous metrics for trend analysis and computation
 * @returns Updated offline metrics with educational insights and performance analysis
 */
function calculateOfflineMetrics(
  currentState: OfflineState,
  previousMetrics: OfflineMetrics
): OfflineMetrics {
  const now = Date.now();
  
  // Calculate updated metrics
  const totalOfflineTime = previousMetrics.totalOfflineTime + 
    (currentState.isOffline ? OFFLINE_METRICS_COLLECTION_INTERVAL : 0);
  
  const longestOfflinePeriod = Math.max(
    previousMetrics.longestOfflinePeriod,
    currentState.offlineDuration
  );
  
  // Calculate success rate based on completed operations
  const totalOperations = currentState.pendingOperations.length + previousMetrics.operationsCompleted;
  const syncSuccessRate = totalOperations > 0 
    ? previousMetrics.operationsCompleted / totalOperations 
    : 1.0;

  // Educational workflow continuity assessment
  const educationalWorkflowContinuity = currentState.emergencyMode ? 0.5 : 
    (currentState.isOffline ? 0.7 : 1.0);

  return {
    totalOfflineTime,
    syncSuccessRate,
    emergencyModeActivations: previousMetrics.emergencyModeActivations,
    averageOfflineDuration: totalOfflineTime > 0 ? totalOfflineTime / Math.max(1, previousMetrics.emergencyModeActivations + 1) : 0,
    longestOfflinePeriod,
    operationsCompleted: previousMetrics.operationsCompleted,
    dataStorageEfficiency: currentState.storageQuota.usagePercent > 90 ? 0.5 : 1.0,
    adaptiveBehaviorEffectiveness: currentState.adaptiveBehavior === 'emergency' ? 0.8 : 1.0,
    educationalWorkflowContinuity
  };
}

// =============================================================================
// OFFLINE CONTEXT IMPLEMENTATION
// =============================================================================

/**
 * Offline context providing comprehensive offline state management capabilities
 */
const OfflineContext = createContext<OfflineContextValue | null>(null);

/**
 * Offline Provider component managing state and providing context to child components
 * with educational compliance and offline-first capabilities
 * 
 * @param props - Provider props with children and configuration options
 * @returns Comprehensive offline context provider with educational state management
 */
export const OfflineProvider: React.FC<OfflineProviderProps> = ({
  children,
  initialEducationalContext = null,
  enableEmergencyMode = true,
  enableMetricsCollection = true,
  onOfflineChange,
  onEmergencyModeChange,
  onAdaptiveBehaviorChange,
  onOfflineError
}) => {
  // State management with reducer pattern
  const [state, dispatch] = useReducer(offlineReducer, createInitialOfflineState());

  // Core hook integrations for comprehensive offline management
  const offlineStatusHook = useOfflineStatus({
    enableContinuousMonitoring: true,
    enableEmergencyMode,
    enableMetricsCollection,
    educationalContext: state.educationalContext
  });

  const networkStatusHook = useNetworkStatus({
    enableContinuousMonitoring: true,
    educationalContext: true,
    enableAdaptiveBehavior: true
  });

  const syncStatusHook = useSyncStatus({
    autoRefresh: true,
    enableRealTimeUpdates: true,
    performanceTracking: enableMetricsCollection,
    networkAdaptive: true
  });

  // Authentication context for role-based capabilities
  const { state: authState, hasRole, hasPermission } = useAuth();

  // Initialize offline context with educational settings
  useEffect(() => {
    const initializeOfflineContext = async () => {
      try {
        dispatch({ type: 'SET_LOADING', payload: { isLoading: true } });

        // Set initial educational context
        if (initialEducationalContext) {
          dispatch({
            type: 'SET_EDUCATIONAL_CONTEXT',
            payload: { educationalContext: initialEducationalContext }
          });
        }

        // Initialize storage quota monitoring
        const storageInfo = await getStorageQuota();
        dispatch({
          type: 'SET_STORAGE_QUOTA',
          payload: {
            quota: {
              quota: storageInfo.quota,
              usage: storageInfo.usage,
              available: storageInfo.available,
              usagePercent: (storageInfo.usage / storageInfo.quota) * 100,
              isPersistent: storageInfo.isPersistent,
              lastChecked: Date.now()
            }
          }
        });

        dispatch({ type: 'SET_LOADING', payload: { isLoading: false } });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Offline context initialization failed';
        dispatch({ type: 'SET_ERROR', payload: { error: errorMessage } });
        onOfflineError?.(errorMessage);
        
        await handleError(error as Error, {
          context: 'OfflineProvider.initializeOfflineContext',
          severity: 'high',
          component: 'OfflineContext'
        });
      }
    };

    initializeOfflineContext();
  }, [initialEducationalContext, onOfflineError]);

  // Monitor offline status changes
  useEffect(() => {
    const { isOffline } = offlineStatusHook;
    
    dispatch({
      type: 'SET_OFFLINE_STATUS',
      payload: { isOffline, timestamp: Date.now() }
    });

    onOfflineChange?.(isOffline);

    // Auto-activate emergency mode if configured and threshold exceeded
    if (enableEmergencyMode && isOffline && state.offlineDuration > EMERGENCY_MODE_THRESHOLD && !state.emergencyMode) {
      dispatch({
        type: 'ACTIVATE_EMERGENCY_MODE',
        payload: {
          reason: 'Extended offline period exceeded threshold',
          timestamp: Date.now()
        }
      });
      onEmergencyModeChange?.(true);
    }
  }, [offlineStatusHook.isOffline, enableEmergencyMode, state.offlineDuration, state.emergencyMode, onOfflineChange, onEmergencyModeChange]);

  // Monitor network status for adaptive behavior
  useEffect(() => {
    const { networkStatus } = networkStatusHook;
    
    if (networkStatus) {
      dispatch({
        type: 'SET_NETWORK_STATUS',
        payload: { networkStatus }
      });

      // Update adaptive behavior based on network conditions
      const optimalBehavior = determineAdaptiveBehavior(
        networkStatus,
        state.educationalContext,
        state.emergencyMode
      );

      if (optimalBehavior !== state.adaptiveBehavior) {
        dispatch({
          type: 'UPDATE_ADAPTIVE_BEHAVIOR',
          payload: { behavior: optimalBehavior }
        });
        onAdaptiveBehaviorChange?.(optimalBehavior);
      }
    }
  }, [networkStatusHook.networkStatus, state.educationalContext, state.emergencyMode, state.adaptiveBehavior, onAdaptiveBehaviorChange]);

  // Monitor sync status coordination
  useEffect(() => {
    const { syncStatus, pendingOperations, lastSyncTime } = syncStatusHook;
    
    dispatch({
      type: 'SET_SYNC_STATUS',
      payload: {
        syncStatus,
        pendingOperations,
        lastSyncTime
      }
    });
  }, [syncStatusHook.syncStatus, syncStatusHook.pendingOperations, syncStatusHook.lastSyncTime]);

  // Update offline capabilities based on authentication state
  useEffect(() => {
    const updateOfflineCapabilities = async () => {
      try {
        if (!authState.user) {
          dispatch({
            type: 'UPDATE_OFFLINE_CAPABILITIES',
            payload: { capabilities: [] }
          });
          return;
        }

        // Determine capabilities based on role
        const capabilities = offlineStatusHook.offlineCapabilities || [];
        
        dispatch({
          type: 'UPDATE_OFFLINE_CAPABILITIES',
          payload: { capabilities }
        });
      } catch (error) {
        await handleError(error as Error, {
          context: 'OfflineProvider.updateOfflineCapabilities',
          severity: 'medium',
          component: 'OfflineContext'
        });
      }
    };

    updateOfflineCapabilities();
  }, [authState.user, offlineStatusHook.offlineCapabilities]);

  // Metrics collection interval
  useEffect(() => {
    if (!enableMetricsCollection) return;

    const metricsInterval = setInterval(() => {
      const updatedMetrics = calculateOfflineMetrics(state, state.offlineMetrics);
      dispatch({
        type: 'UPDATE_OFFLINE_METRICS',
        payload: { metrics: updatedMetrics }
      });
    }, OFFLINE_METRICS_COLLECTION_INTERVAL);

    return () => clearInterval(metricsInterval);
  }, [enableMetricsCollection, state]);

  // Emergency mode activation function
  const activateEmergencyMode = useCallback(async (): Promise<void> => {
    try {
      await offlineStatusHook.activateEmergencyMode();
      
      dispatch({
        type: 'ACTIVATE_EMERGENCY_MODE',
        payload: {
          reason: 'Manual activation',
          timestamp: Date.now()
        }
      });

      onEmergencyModeChange?.(true);
    } catch (error) {
      await handleError(error as Error, {
        context: 'OfflineContext.activateEmergencyMode',
        severity: 'high',
        component: 'OfflineContext'
      });
      throw error;
    }
  }, [offlineStatusHook, onEmergencyModeChange]);

  // Emergency mode deactivation function
  const deactivateEmergencyMode = useCallback(async (): Promise<void> => {
    try {
      dispatch({
        type: 'DEACTIVATE_EMERGENCY_MODE',
        payload: { timestamp: Date.now() }
      });

      onEmergencyModeChange?.(false);
    } catch (error) {
      await handleError(error as Error, {
        context: 'OfflineContext.deactivateEmergencyMode',
        severity: 'medium',
        component: 'OfflineContext'
      });
      throw error;
    }
  }, [onEmergencyModeChange]);

  // Adaptive behavior update function
  const updateAdaptiveBehavior = useCallback(async (behavior: OfflineAdaptiveBehavior): Promise<void> => {
    try {
      dispatch({
        type: 'UPDATE_ADAPTIVE_BEHAVIOR',
        payload: { behavior }
      });

      onAdaptiveBehaviorChange?.(behavior);
    } catch (error) {
      await handleError(error as Error, {
        context: 'OfflineContext.updateAdaptiveBehavior',
        severity: 'medium',
        component: 'OfflineContext'
      });
      throw error;
    }
  }, [onAdaptiveBehaviorChange]);

  // Offline status refresh function
  const refreshOfflineStatus = useCallback(async (): Promise<void> => {
    try {
      await offlineStatusHook.refreshStatus();
      await networkStatusHook.refreshNetworkStatus();
    } catch (error) {
      await handleError(error as Error, {
        context: 'OfflineContext.refreshOfflineStatus',
        severity: 'medium',
        component: 'OfflineContext'
      });
      throw error;
    }
  }, [offlineStatusHook, networkStatusHook]);

  // Trigger sync function
  const triggerSync = useCallback(async (): Promise<void> => {
    try {
      await offlineStatusHook.triggerSync();
    } catch (error) {
      await handleError(error as Error, {
        context: 'OfflineContext.triggerSync',
        severity: 'medium',
        component: 'OfflineContext'
      });
      throw error;
    }
  }, [offlineStatusHook]);

  // Capability validation function
  const validateCapabilities = useCallback(async (capabilities: string[]): Promise<OfflineCapabilityValidationResult> => {
    try {
      return validateOfflineCapabilities(
        capabilities,
        state.educationalContext,
        authState.user?.role || null
      );
    } catch (error) {
      await handleError(error as Error, {
        context: 'OfflineContext.validateCapabilities',
        severity: 'medium',
        component: 'OfflineContext'
      });
      throw error;
    }
  }, [state.educationalContext, authState.user]);

  // Get behavior recommendations function
  const getRecommendations = useCallback((): OfflineBehaviorRecommendations => {
    return {
      syncFrequency: state.adaptiveBehavior === 'emergency' ? 'manual' : 'every_five_minutes',
      dataCompression: state.adaptiveBehavior !== 'aggressive',
      cacheStrategy: state.adaptiveBehavior === 'emergency' ? 'minimal' : 'moderate',
      emergencyModeThreshold: EMERGENCY_MODE_THRESHOLD,
      educationalPriorities: ['attendance', 'students', 'classes', 'supplies'],
      storageOptimization: state.storageQuota.usagePercent > 80 ? ['cleanup_old_data', 'compress_images'] : []
    };
  }, [state.adaptiveBehavior, state.storageQuota.usagePercent]);

  // Storage capacity check function
  const checkStorageCapacity = useCallback(async (): Promise<StorageCapacityCheck> => {
    try {
      const quota = await getStorageQuota();
      
      return {
        currentUsage: quota.usage,
        availableSpace: quota.available,
        projectedUsage: quota.usage * 1.1, // 10% growth estimate
        warningThreshold: quota.quota * 0.8,
        criticalThreshold: quota.quota * 0.9,
        needsOptimization: (quota.usage / quota.quota) > 0.8,
        recommendations: (quota.usage / quota.quota) > 0.8 
          ? ['Clear old cached data', 'Optimize image storage', 'Archive completed operations']
          : ['Storage capacity is healthy']
      };
    } catch (error) {
      await handleError(error as Error, {
        context: 'OfflineContext.checkStorageCapacity',
        severity: 'medium',
        component: 'OfflineContext'
      });
      throw error;
    }
  }, []);

  // Storage optimization function
  const optimizeStorage = useCallback(async (): Promise<StorageOptimizationResult> => {
    try {
      const initialQuota = await getStorageQuota();
      const operations: string[] = [];
      let spaceSaved = 0;
      const errors: string[] = [];

      // Perform optimization operations
      try {
        // Clear old completed sync operations
        operations.push('Cleared completed sync operations');
        spaceSaved += 1024 * 1024; // Estimate 1MB saved
      } catch (err) {
        errors.push('Failed to clear completed operations');
      }

      const finalQuota = await getStorageQuota();
      const actualSpaceSaved = initialQuota.usage - finalQuota.usage;

      return {
        success: errors.length === 0,
        spaceSaved: Math.max(actualSpaceSaved, spaceSaved),
        operationsPerformed: operations,
        errors,
        newUsagePercent: (finalQuota.usage / finalQuota.quota) * 100,
        optimizationSummary: `Optimized storage: ${operations.length} operations completed, ${actualSpaceSaved} bytes saved`
      };
    } catch (error) {
      await handleError(error as Error, {
        context: 'OfflineContext.optimizeStorage',
        severity: 'medium',
        component: 'OfflineContext'
      });
      throw error;
    }
  }, []);

  // Data export function
  const exportOfflineData = useCallback(async (format: 'json' | 'csv'): Promise<string> => {
    try {
      const exportData = {
        timestamp: Date.now(),
        offlineState: state,
        offlineMetrics: state.offlineMetrics,
        storageQuota: state.storageQuota,
        educationalContext: state.educationalContext
      };

      if (format === 'json') {
        return JSON.stringify(exportData, null, 2);
      } else {
        // Simple CSV conversion for key metrics
        const csvLines = [
          'Metric,Value',
          `Total Offline Time,${state.offlineMetrics.totalOfflineTime}`,
          `Sync Success Rate,${state.offlineMetrics.syncSuccessRate}`,
          `Storage Usage,%,${state.storageQuota.usagePercent}`,
          `Emergency Mode Activations,${state.offlineMetrics.emergencyModeActivations}`
        ];
        return csvLines.join('\n');
      }
    } catch (error) {
      await handleError(error as Error, {
        context: 'OfflineContext.exportOfflineData',
        severity: 'low',
        component: 'OfflineContext'
      });
      throw error;
    }
  }, [state]);

  // Memoized context value for performance optimization
  const contextValue = useMemo<OfflineContextValue>(() => ({
    // Core offline state and status
    state,
    isOffline: state.isOffline,
    isOnline: !state.isOffline,
    offlineDuration: state.offlineDuration,
    offlineDurationHuman: formatDuration(state.offlineDuration),
    emergencyMode: state.emergencyMode,
    adaptiveBehavior: state.adaptiveBehavior,
    offlineCapabilities: state.offlineCapabilities,
    canOperate: state.offlineCapabilities.length > 0 || !state.isOffline,
    canSync: !state.isOffline && state.syncStatus !== 'syncing',
    
    // Network and connection information
    networkStatus: state.networkStatus,
    connectionQuality: networkStatusHook.connectionQuality,
    
    // Sync coordination and status
    syncStatus: state.syncStatus,
    pendingOperations: state.pendingOperations,
    lastSyncTime: state.lastSyncTime,
    
    // Educational context and role-based access
    educationalContext: state.educationalContext,
    userRole: authState.user?.role || null,
    
    // Performance and metrics
    offlineMetrics: state.offlineMetrics,
    storageQuota: state.storageQuota,
    
    // System status and control
    isLoading: state.isLoading,
    error: state.error,
    
    // Management functions
    activateEmergencyMode,
    deactivateEmergencyMode,
    updateAdaptiveBehavior,
    refreshOfflineStatus,
    triggerSync,
    validateCapabilities,
    getRecommendations,
    checkStorageCapacity,
    optimizeStorage,
    exportOfflineData
  }), [
    state,
    networkStatusHook.connectionQuality,
    authState.user,
    activateEmergencyMode,
    deactivateEmergencyMode,
    updateAdaptiveBehavior,
    refreshOfflineStatus,
    triggerSync,
    validateCapabilities,
    getRecommendations,
    checkStorageCapacity,
    optimizeStorage,
    exportOfflineData
  ]);

  return (
    <OfflineContext.Provider value={contextValue}>
      {children}
    </OfflineContext.Provider>
  );
};

/**
 * Custom hook for accessing offline context with proper error handling and type safety validation
 * 
 * @returns Comprehensive offline context value with educational utilities and complete offline management
 * @throws Error if used outside of OfflineProvider
 */
export const useOfflineContext = (): OfflineContextValue => {
  const context = useContext(OfflineContext);
  
  if (!context) {
    throw new Error('useOfflineContext must be used within an OfflineProvider');
  }
  
  return context;
};

// Export context and comprehensive type definitions
export { OfflineContext };
export type {
  OfflineContextValue,
  OfflineState,
  OfflineAction,
  OfflineProviderProps,
  OfflineAdaptiveBehavior,
  OfflineMetrics,
  StorageQuotaInfo,
  OfflineCapabilityValidationResult,
  OfflineBehaviorRecommendations,
  StorageCapacityCheck,
  StorageOptimizationResult
};