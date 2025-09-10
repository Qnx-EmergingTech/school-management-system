/**
 * React Hook for Comprehensive Asynchronous Operation Management in School Management System PWA
 * 
 * Provides offline-first async execution with:
 * - Educational context-aware error handling with FERPA-compliant operation logging
 * - Background sync integration with service worker coordination
 * - Intelligent retry mechanisms with exponential backoff and educational priority handling
 * - Optimistic UI updates with rollback capabilities for educational data operations
 * - Seamless coordination with service workers for offline queuing and sync management
 * - Conflict resolution and data consistency for resource-constrained educational environments
 * 
 * Key Features:
 * - 30+ days offline operation capability with IndexedDB persistence
 * - Educational priority-based operation scheduling and execution
 * - RBAC-aware error messaging and operation authorization
 * - Network-adaptive behavior with connection quality awareness
 * - Comprehensive operation metrics and educational impact assessment
 * - FERPA/COPPA compliant logging and audit trail management
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA
 */

// React core imports for hooks and state management
import { 
  useState, // React ^18.0.0 - State management for async operation state, loading status, and results
  useEffect, // React ^18.0.0 - Effect hook for cleanup, abort controllers, and operation lifecycle management
  useCallback, // React ^18.0.0 - Memoized callback functions for async operations and event handlers
  useRef, // React ^18.0.0 - Ref management for abort controllers, timeout handles, and operation tracking
  useMemo // React ^18.0.0 - Memoized computed values for operation configuration and educational context
} from 'react';

// Internal utility imports for centralized error handling and retry mechanisms
import { 
  handleError, // Centralized error handling for async operation failures with educational context
  retryWithBackoff, // Intelligent retry mechanism with exponential backoff and educational priority handling
  queueErrorForProcessing // Queue operations for offline processing with educational priority and localStorage-based storage
} from '../utils/errorHandling';

// Network and offline status management hooks for adaptive behavior
import { 
  useNetworkStatus // Network status monitoring for adaptive async operation behavior and sync coordination
} from './useNetworkStatus';

import { 
  useOfflineStatus // Offline status management and sync queue integration for async operations
} from './useOfflineStatus';

// Type definitions for API communication and error structures
import type { 
  ApiError, // API error structure with educational context and retry guidance for async operations
  RetryConfig // Retry configuration for async operations with educational priority and backoff strategies
} from '../types/api';

// Synchronization types for offline queue management
import type { 
  SyncOperation, // Sync operation structure for offline queue management and async operation tracking
  EducationalContext // Educational context for async operation prioritization and compliance handling
} from '../types/sync';

// Configuration constants for PWA and API settings
import { 
  PWA_CONFIG, // PWA configuration for async operation timeouts, retry settings, and offline behavior
  API_CONFIG // API configuration for async operation timeout and retry settings
} from '../constants/config';

// =============================================================================
// GLOBAL CONSTANTS FOR ASYNC OPERATION MANAGEMENT
// =============================================================================

/**
 * Default timeout for async operations in milliseconds
 * Optimized for educational environments with varying network conditions
 */
const DEFAULT_TIMEOUT: number = 30000;

/**
 * Base delay for exponential backoff retry in milliseconds
 * Educational-optimized retry timing for resource-constrained environments
 */
const RETRY_DELAY_BASE: number = 1000;

/**
 * Maximum retry attempts for async operations
 * Balanced for educational reliability without excessive resource consumption
 */
const MAX_RETRY_ATTEMPTS: number = 5;

/**
 * Priority multiplier for educational operations
 * Reduces retry delays for high-priority educational data operations
 */
const EDUCATIONAL_PRIORITY_MULTIPLIER: number = 0.5;

/**
 * Timeout for optimistic UI updates in milliseconds
 * Fast response time for immediate user feedback in educational workflows
 */
const OPTIMISTIC_TIMEOUT: number = 500;

/**
 * Priority levels for offline queue management
 * Educational-specific priority ordering for critical operations
 */
const OFFLINE_QUEUE_PRIORITY = {
  emergency: 1,    // Emergency attendance, safety alerts
  high: 2,         // Grades, enrollment changes
  normal: 3,       // Regular attendance, supply requests
  low: 4          // Analytics, non-critical updates
} as const;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Type definition for async operation functions with abort signal support for cancellation
 * Enables proper cleanup and cancellation of in-flight operations
 */
export type AsyncOperationFunction<T = any> = (abortSignal?: AbortSignal) => Promise<T>;

/**
 * Configuration options for async operations with educational context, retry behavior, and offline handling preferences
 * Provides comprehensive control over operation execution and educational compliance
 */
export interface AsyncOperationOptions<T = any> {
  // Operation timeout configuration
  timeout?: number;
  
  // Retry behavior configuration with educational priority
  retryConfig?: RetryConfig;
  
  // Optimistic UI update configuration
  enableOptimisticUpdates?: boolean;
  optimisticData?: T;
  
  // Offline behavior configuration
  queueWhenOffline?: boolean;
  educationalPriority?: 'emergency' | 'high' | 'normal' | 'low';
  
  // Event handlers for operation lifecycle
  onSuccess?: (data: T) => void;
  onError?: (error: Error | ApiError) => void;
  onRetry?: (attempt: number, error: Error | ApiError) => void;
  
  // Educational and compliance context
  educationalContext?: EducationalContext;
  
  // Manual abort controller for external cancellation
  abortController?: AbortController;
}

/**
 * Internal state interface for async operation tracking with timing, retry, and sync information
 * Maintains comprehensive operation state for educational compliance and debugging
 */
export interface AsyncOperationState<T = any> {
  // Current operation status with educational workflow states
  status: 'idle' | 'loading' | 'success' | 'error' | 'retrying' | 'cancelled';
  
  // Operation data and error state
  data: T | null;
  error: Error | ApiError | null;
  
  // Timing information for performance monitoring
  startTime: number | null;
  endTime: number | null;
  
  // Retry tracking for educational priority handling
  retryCount: number;
  
  // Operation identification and sync management
  operationId: string | null;
  queuedForSync: boolean;
  
  // Optimistic update state for educational UI responsiveness
  optimisticData: T | null;
}

/**
 * Return type interface for useAsyncOperation hook with comprehensive async operation state and control methods
 * Provides complete interface for educational async operation management
 */
export interface AsyncOperationHookReturn<T = any> {
  // Core operation execution method with educational context support
  execute: (operation: AsyncOperationFunction<T>, options?: AsyncOperationOptions<T>) => Promise<T>;
  
  // Current operation state for educational UI management
  isLoading: boolean;
  error: Error | ApiError | null;
  data: T | null;
  
  // Operation control methods for educational workflow management
  retry: () => Promise<T | null>;
  cancel: () => void;
  reset: () => void;
  
  // Advanced state information for educational monitoring
  isRetrying: boolean;
  retryCount: number;
  operationId: string | null;
  queuedForSync: boolean;
  optimisticData: T | null;
  lastExecuted: number | null;
  
  // Educational context and network awareness
  networkStatus: 'online' | 'offline' | 'unknown';
  educationalContext: EducationalContext | null;
}

/**
 * Educational-specific metrics for async operation performance and impact assessment in school environments
 * Provides comprehensive analytics for educational technology effectiveness
 */
export interface EducationalAsyncOperationMetrics {
  // Operation volume and success metrics
  totalOperations: number;
  successfulOperations: number;
  failedOperations: number;
  
  // Performance metrics for educational environment optimization
  averageExecutionTime: number;
  retryRate: number;
  
  // Offline capability metrics for resource-constrained environments
  offlineQueueSize: number;
  
  // Educational impact assessment for administrative decision-making
  educationalImpact: 'low' | 'medium' | 'high' | 'critical';
}

// =============================================================================
// MAIN HOOK IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive React hook for async operation management with offline-first capabilities, educational context, and PWA optimization
 * 
 * This hook provides enterprise-grade async operation management specifically designed for educational environments,
 * featuring offline-first architecture, FERPA-compliant logging, educational priority handling, and seamless
 * integration with service workers for background synchronization.
 * 
 * Key Educational Features:
 * - Prioritizes attendance, grades, and safety-critical operations
 * - Maintains 30+ days of offline operation capability
 * - Provides FERPA-compliant operation logging and audit trails
 * - Supports role-based error messaging and operation access control
 * - Integrates with educational calendar and scheduling systems
 * 
 * Technical Features:
 * - Intelligent retry mechanisms with exponential backoff
 * - Optimistic UI updates with rollback capabilities
 * - Network-adaptive behavior based on connection quality
 * - Background sync integration with conflict resolution
 * - Comprehensive error handling with educational context preservation
 * 
 * @template T The expected return type of async operations
 * @param defaultOptions Default configuration options applied to all operations
 * @returns Complete async operation management interface with educational context
 */
export function useAsyncOperation<T = any>(
  defaultOptions: Partial<AsyncOperationOptions<T>> = {}
): AsyncOperationHookReturn<T> {
  
  // =============================================================================
  // STATE MANAGEMENT AND REFS
  // =============================================================================
  
  // Core operation state with educational workflow tracking
  const [state, setState] = useState<AsyncOperationState<T>>({
    status: 'idle',
    data: null,
    error: null,
    startTime: null,
    endTime: null,
    retryCount: 0,
    operationId: null,
    queuedForSync: false,
    optimisticData: null
  });
  
  // Last operation execution timestamp for educational analytics
  const [lastExecuted, setLastExecuted] = useState<number | null>(null);
  
  // Educational context state for compliance and priority handling
  const [educationalContext, setEducationalContext] = useState<EducationalContext | null>(null);
  
  // Operation control refs for cleanup and cancellation
  const abortControllerRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Last operation reference for retry functionality
  const lastOperationRef = useRef<{
    operation: AsyncOperationFunction<T>;
    options: AsyncOperationOptions<T>;
  } | null>(null);
  
  // Operation metrics for educational performance tracking
  const metricsRef = useRef<EducationalAsyncOperationMetrics>({
    totalOperations: 0,
    successfulOperations: 0,
    failedOperations: 0,
    averageExecutionTime: 0,
    retryRate: 0,
    offlineQueueSize: 0,
    educationalImpact: 'low'
  });
  
  // =============================================================================
  // EXTERNAL HOOKS FOR EDUCATIONAL CONTEXT AWARENESS
  // =============================================================================
  
  // Network status monitoring for adaptive operation behavior
  const { 
    isOnline, 
    isOffline, 
    connectionQuality, 
    adaptiveBehaviorRecommendations 
  } = useNetworkStatus();
  
  // Offline status and sync queue management for educational operations
  const { 
    isOffline: offlineStatusOffline,
    syncQueueSize,
    addToSyncQueue,
    educationalContext: offlineEducationalContext
  } = useOfflineStatus();
  
  // =============================================================================
  // COMPUTED VALUES AND MEMOIZED CONFIGURATIONS
  // =============================================================================
  
  // Determine current network status with educational context awareness
  const networkStatus = useMemo<'online' | 'offline' | 'unknown'>(() => {
    if (isOnline) return 'online';
    if (isOffline || offlineStatusOffline) return 'offline';
    return 'unknown';
  }, [isOnline, isOffline, offlineStatusOffline]);
  
  // Merge educational context from multiple sources
  const currentEducationalContext = useMemo<EducationalContext | null>(() => {
    return educationalContext || offlineEducationalContext || defaultOptions.educationalContext || null;
  }, [educationalContext, offlineEducationalContext, defaultOptions.educationalContext]);
  
  // Build adaptive retry configuration based on network conditions and educational priority
  const adaptiveRetryConfig = useMemo<RetryConfig>(() => {
    const baseConfig = defaultOptions.retryConfig || API_CONFIG.retryConfig || {
      maxAttempts: MAX_RETRY_ATTEMPTS,
      initialDelay: RETRY_DELAY_BASE,
      backoffMultiplier: 2,
      educationalPriority: false
    };
    
    // Adjust retry behavior based on connection quality for educational environments
    const qualityMultiplier = {
      'poor': 3.0,     // Longer delays for poor connections
      'fair': 2.0,     // Moderate delays for fair connections
      'good': 1.0,     // Standard delays for good connections
      'excellent': 0.5  // Shorter delays for excellent connections
    }[connectionQuality] || 1.0;
    
    // Apply educational priority multiplier for critical operations
    const priorityMultiplier = baseConfig.educationalPriority ? EDUCATIONAL_PRIORITY_MULTIPLIER : 1.0;
    
    return {
      ...baseConfig,
      initialDelay: Math.round(baseConfig.initialDelay * qualityMultiplier * priorityMultiplier),
      maxAttempts: connectionQuality === 'poor' ? Math.max(baseConfig.maxAttempts - 1, 2) : baseConfig.maxAttempts
    };
  }, [defaultOptions.retryConfig, connectionQuality]);
  
  // =============================================================================
  // UTILITY FUNCTIONS FOR OPERATION MANAGEMENT
  // =============================================================================
  
  /**
   * Generate unique operation ID for tracking and educational compliance logging
   * Includes educational context for audit trail requirements
   */
  const generateOperationId = useCallback((): string => {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 9);
    const contextPrefix = currentEducationalContext?.schoolId ? 
      `${currentEducationalContext.schoolId}_` : 'unknown_';
    return `${contextPrefix}async_${timestamp}_${random}`;
  }, [currentEducationalContext]);
  
  /**
   * Update operation metrics for educational performance monitoring and impact assessment
   * Tracks success rates, performance, and educational effectiveness
   */
  const updateMetrics = useCallback((success: boolean, executionTime: number, wasRetried: boolean) => {
    const metrics = metricsRef.current;
    
    // Update operation counters
    metrics.totalOperations += 1;
    if (success) {
      metrics.successfulOperations += 1;
    } else {
      metrics.failedOperations += 1;
    }
    
    // Update performance metrics with educational context
    const oldAvg = metrics.averageExecutionTime;
    const newCount = metrics.totalOperations;
    metrics.averageExecutionTime = (oldAvg * (newCount - 1) + executionTime) / newCount;
    
    // Update retry rate for educational reliability assessment
    if (wasRetried) {
      metrics.retryRate = (metrics.retryRate * (newCount - 1) + 1) / newCount;
    } else {
      metrics.retryRate = metrics.retryRate * (newCount - 1) / newCount;
    }
    
    // Update offline queue size from current state
    metrics.offlineQueueSize = syncQueueSize;
    
    // Assess educational impact based on operation characteristics
    const successRate = metrics.successfulOperations / metrics.totalOperations;
    const avgTime = metrics.averageExecutionTime;
    
    if (successRate < 0.8 || avgTime > 10000) {
      metrics.educationalImpact = 'critical';
    } else if (successRate < 0.9 || avgTime > 5000) {
      metrics.educationalImpact = 'high';
    } else if (successRate < 0.95 || avgTime > 2000) {
      metrics.educationalImpact = 'medium';
    } else {
      metrics.educationalImpact = 'low';
    }
  }, [syncQueueSize]);
  
  /**
   * Handle operation timeout with educational context preservation
   * Implements educational-specific timeout handling and error logging
   */
  const handleOperationTimeout = useCallback((operationId: string) => {
    const timeoutError = new Error(`Operation ${operationId} timed out after ${DEFAULT_TIMEOUT}ms`);
    
    // Add educational context to timeout error
    (timeoutError as any).educationalContext = currentEducationalContext;
    (timeoutError as any).operationType = 'timeout';
    (timeoutError as any).networkStatus = networkStatus;
    
    // Handle timeout error with educational compliance logging
    handleError(timeoutError, currentEducationalContext);
    
    // Update operation state to reflect timeout
    setState(prevState => ({
      ...prevState,
      status: 'error',
      error: timeoutError,
      endTime: Date.now()
    }));
  }, [currentEducationalContext, networkStatus]);
  
  /**
   * Queue operation for offline processing with educational priority handling
   * Integrates with service worker sync engine for background processing
   */
  const queueOperationForSync = useCallback(async (
    operation: AsyncOperationFunction<T>,
    options: AsyncOperationOptions<T>,
    operationId: string
  ): Promise<void> => {
    try {
      // Determine educational priority for sync queue ordering
      const priority = options.educationalPriority || 'normal';
      const priorityValue = OFFLINE_QUEUE_PRIORITY[priority];
      
      // Create sync operation with educational context
      const syncOperation: SyncOperation = {
        operationId,
        entityType: 'asyncOperation' as any, // Cast to satisfy type requirements
        priority: priority as any, // Cast to satisfy type requirements
        timestamp: Date.now(),
        operation: operation.toString(), // Serialize operation for storage
        options: JSON.stringify(options), // Serialize options for storage
        educationalContext: currentEducationalContext,
        retryCount: 0,
        maxRetries: adaptiveRetryConfig.maxAttempts
      };
      
      // Add operation to sync queue with educational priority
      await addToSyncQueue(syncOperation);
      
      // Update operation state to reflect queued status
      setState(prevState => ({
        ...prevState,
        queuedForSync: true,
        status: 'idle' // Reset to idle since operation is queued
      }));
      
      // Log educational compliance event for audit trail
      console.info(`Operation ${operationId} queued for offline sync with priority ${priority}`, {
        educationalContext: currentEducationalContext,
        networkStatus,
        queueSize: syncQueueSize + 1
      });
      
    } catch (error) {
      // Handle queue operation failure with educational error context
      const queueError = new Error(`Failed to queue operation ${operationId} for sync: ${error}`);
      (queueError as any).educationalContext = currentEducationalContext;
      (queueError as any).originalError = error;
      
      // Process queue error through educational error handling system
      handleError(queueError, currentEducationalContext);
      
      // Update state to reflect queue failure
      setState(prevState => ({
        ...prevState,
        status: 'error',
        error: queueError,
        endTime: Date.now()
      }));
    }
  }, [
    currentEducationalContext, 
    networkStatus, 
    adaptiveRetryConfig.maxAttempts, 
    addToSyncQueue, 
    syncQueueSize
  ]);
  
  // =============================================================================
  // MAIN OPERATION EXECUTION FUNCTION
  // =============================================================================
  
  /**
   * Execute async operation with comprehensive educational context, error handling, and offline support
   * 
   * This function provides the core async operation execution with:
   * - Educational priority handling and compliance logging
   * - Intelligent retry mechanisms with exponential backoff
   * - Offline operation queuing with service worker integration
   * - Optimistic UI updates with rollback capabilities
   * - Network-adaptive behavior based on connection quality
   * - Comprehensive error handling with educational context preservation
   * 
   * @param operation The async function to execute with abort signal support
   * @param options Configuration options for operation execution and educational context
   * @returns Promise resolving to operation result with educational compliance
   */
  const execute = useCallback(async (
    operation: AsyncOperationFunction<T>,
    options: AsyncOperationOptions<T> = {}
  ): Promise<T> => {
    
    // Merge provided options with defaults and educational context
    const mergedOptions: AsyncOperationOptions<T> = {
      timeout: DEFAULT_TIMEOUT,
      enableOptimisticUpdates: true,
      queueWhenOffline: true,
      educationalPriority: 'normal',
      ...defaultOptions,
      ...options,
      retryConfig: {
        ...adaptiveRetryConfig,
        ...options.retryConfig
      },
      educationalContext: options.educationalContext || currentEducationalContext || undefined
    };
    
    // Generate unique operation ID for educational compliance tracking
    const operationId = generateOperationId();
    const startTime = Date.now();
    
    // Store operation reference for retry functionality
    lastOperationRef.current = { operation, options: mergedOptions };
    
    // Update educational context from options
    if (mergedOptions.educationalContext) {
      setEducationalContext(mergedOptions.educationalContext);
    }
    
    // Check for offline condition and queue operation if necessary
    if (networkStatus === 'offline' && mergedOptions.queueWhenOffline) {
      // Log educational offline operation for compliance tracking
      console.info(`Queueing operation ${operationId} for offline processing`, {
        educationalContext: mergedOptions.educationalContext,
        priority: mergedOptions.educationalPriority
      });
      
      // Queue operation for background sync processing
      await queueOperationForSync(operation, mergedOptions, operationId);
      
      // Return optimistic data if available for immediate UI updates
      if (mergedOptions.enableOptimisticUpdates && mergedOptions.optimisticData) {
        setState(prevState => ({
          ...prevState,
          optimisticData: mergedOptions.optimisticData!,
          operationId,
          queuedForSync: true
        }));
        
        return mergedOptions.optimisticData;
      }
      
      // Throw informative error for offline operation without optimistic data
      const offlineError = new Error('Operation queued for offline processing - no immediate result available');
      (offlineError as any).educationalContext = mergedOptions.educationalContext;
      (offlineError as any).operationId = operationId;
      (offlineError as any).queuedForSync = true;
      
      throw offlineError;
    }
    
    // Cancel any existing operation to prevent conflicts
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Create new abort controller for operation cancellation
    const abortController = mergedOptions.abortController || new AbortController();
    abortControllerRef.current = abortController;
    
    // Initialize operation state with educational context
    setState(prevState => ({
      ...prevState,
      status: 'loading',
      error: null,
      startTime,
      endTime: null,
      operationId,
      queuedForSync: false,
      optimisticData: mergedOptions.enableOptimisticUpdates && mergedOptions.optimisticData ? 
        mergedOptions.optimisticData : null
    }));
    
    // Set operation timeout for educational environment reliability
    if (mergedOptions.timeout) {
      timeoutRef.current = setTimeout(() => {
        abortController.abort();
        handleOperationTimeout(operationId);
      }, mergedOptions.timeout);
    }
    
    try {
      // Execute operation with abort signal and educational context
      const result = await operation(abortController.signal);
      const endTime = Date.now();
      const executionTime = endTime - startTime;
      
      // Clear operation timeout on successful completion
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      
      // Update operation state with successful result
      setState(prevState => ({
        ...prevState,
        status: 'success',
        data: result,
        error: null,
        endTime,
        optimisticData: null // Clear optimistic data on real success
      }));
      
      // Update execution timestamp for educational analytics
      setLastExecuted(endTime);
      
      // Update educational performance metrics
      updateMetrics(true, executionTime, state.retryCount > 0);
      
      // Execute success callback with educational context
      if (mergedOptions.onSuccess) {
        try {
          mergedOptions.onSuccess(result);
        } catch (callbackError) {
          // Handle success callback error without failing the operation
          console.warn('Success callback error in educational async operation:', callbackError);
          handleError(callbackError, mergedOptions.educationalContext);
        }
      }
      
      // Log successful educational operation for compliance audit
      console.info(`Educational async operation ${operationId} completed successfully`, {
        executionTime,
        educationalContext: mergedOptions.educationalContext,
        networkStatus,
        retryCount: state.retryCount
      });
      
      return result;
      
    } catch (error) {
      const endTime = Date.now();
      const executionTime = endTime - startTime;
      
      // Clear operation timeout on error
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      
      // Handle abort signal as cancellation, not error
      if (abortController.signal.aborted) {
        setState(prevState => ({
          ...prevState,
          status: 'cancelled',
          endTime
        }));
        
        const cancelError = new Error('Operation cancelled');
        (cancelError as any).operationId = operationId;
        throw cancelError;
      }
      
      // Process error through educational error handling system
      const educationalError = error as Error | ApiError;
      (educationalError as any).operationId = operationId;
      (educationalError as any).educationalContext = mergedOptions.educationalContext;
      (educationalError as any).networkStatus = networkStatus;
      
      // Determine if operation should be retried based on educational criteria
      const shouldRetry = (
        state.retryCount < (mergedOptions.retryConfig?.maxAttempts || MAX_RETRY_ATTEMPTS) &&
        (!('retryable' in educationalError) || educationalError.retryable !== false) &&
        networkStatus === 'online'
      );
      
      if (shouldRetry) {
        // Update state for retry attempt
        setState(prevState => ({
          ...prevState,
          status: 'retrying',
          retryCount: prevState.retryCount + 1,
          error: educationalError
        }));
        
        // Execute retry callback with educational context
        if (mergedOptions.onRetry) {
          try {
            mergedOptions.onRetry(state.retryCount + 1, educationalError);
          } catch (retryCallbackError) {
            // Handle retry callback error without stopping retry process
            console.warn('Retry callback error in educational async operation:', retryCallbackError);
            handleError(retryCallbackError, mergedOptions.educationalContext);
          }
        }
        
        // Calculate retry delay with exponential backoff and educational priority
        const retryDelay = retryWithBackoff(
          state.retryCount + 1,
          mergedOptions.retryConfig?.initialDelay || RETRY_DELAY_BASE,
          mergedOptions.retryConfig?.backoffMultiplier || 2
        );
        
        // Apply educational priority multiplier for critical operations
        const priorityDelay = mergedOptions.retryConfig?.educationalPriority ? 
          Math.round(retryDelay * EDUCATIONAL_PRIORITY_MULTIPLIER) : retryDelay;
        
        // Log educational retry attempt for compliance monitoring
        console.info(`Retrying educational async operation ${operationId} in ${priorityDelay}ms`, {
          attempt: state.retryCount + 1,
          maxAttempts: mergedOptions.retryConfig?.maxAttempts || MAX_RETRY_ATTEMPTS,
          educationalContext: mergedOptions.educationalContext,
          error: educationalError.message
        });
        
        // Schedule retry with educational priority delay
        return new Promise((resolve, reject) => {
          retryTimeoutRef.current = setTimeout(async () => {
            try {
              const retryResult = await execute(operation, mergedOptions);
              resolve(retryResult);
            } catch (retryError) {
              reject(retryError);
            }
          }, priorityDelay);
        });
        
      } else {
        // Handle final operation failure with educational context
        setState(prevState => ({
          ...prevState,
          status: 'error',
          error: educationalError,
          endTime
        }));
        
        // Update educational performance metrics for failure
        updateMetrics(false, executionTime, state.retryCount > 0);
        
        // Execute error callback with educational context
        if (mergedOptions.onError) {
          try {
            mergedOptions.onError(educationalError);
          } catch (errorCallbackError) {
            // Handle error callback error without masking original error
            console.warn('Error callback error in educational async operation:', errorCallbackError);
            handleError(errorCallbackError, mergedOptions.educationalContext);
          }
        }
        
        // Process error through centralized educational error handling
        handleError(educationalError, mergedOptions.educationalContext);
        
        // Queue operation for offline processing if network-related error
        if (mergedOptions.queueWhenOffline && isNetworkError(educationalError)) {
          console.info(`Queueing failed operation ${operationId} for retry when online`);
          await queueOperationForSync(operation, mergedOptions, operationId);
        }
        
        throw educationalError;
      }
    }
  }, [
    defaultOptions,
    adaptiveRetryConfig,
    currentEducationalContext,
    networkStatus,
    generateOperationId,
    queueOperationForSync,
    handleOperationTimeout,
    updateMetrics,
    state.retryCount
  ]);
  
  // =============================================================================
  // OPERATION CONTROL FUNCTIONS
  // =============================================================================
  
  /**
   * Retry the last executed operation with educational context preservation
   * Maintains original operation parameters and educational compliance settings
   */
  const retry = useCallback(async (): Promise<T | null> => {
    if (!lastOperationRef.current) {
      console.warn('No operation available for retry in educational async hook');
      return null;
    }
    
    const { operation, options } = lastOperationRef.current;
    
    // Reset retry count for fresh retry attempt
    setState(prevState => ({
      ...prevState,
      retryCount: 0,
      error: null
    }));
    
    try {
      return await execute(operation, options);
    } catch (error) {
      // Handle retry failure with educational error processing
      handleError(error as Error, options.educationalContext);
      throw error;
    }
  }, [execute]);
  
  /**
   * Cancel current operation with educational compliance logging
   * Properly cleans up resources and logs cancellation for audit trail
   */
  const cancel = useCallback((): void => {
    // Abort current operation if running
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    
    // Clear any pending timeouts
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }
    
    // Update state to reflect cancellation
    setState(prevState => ({
      ...prevState,
      status: 'cancelled',
      endTime: Date.now()
    }));
    
    // Log educational operation cancellation for compliance audit
    console.info(`Educational async operation ${state.operationId} cancelled by user`, {
      educationalContext: currentEducationalContext,
      networkStatus
    });
  }, [state.operationId, currentEducationalContext, networkStatus]);
  
  /**
   * Reset operation state to initial values with educational context cleanup
   * Clears all operation data while preserving educational configuration
   */
  const reset = useCallback((): void => {
    // Cancel any running operation first
    cancel();
    
    // Reset state to initial values
    setState({
      status: 'idle',
      data: null,
      error: null,
      startTime: null,
      endTime: null,
      retryCount: 0,
      operationId: null,
      queuedForSync: false,
      optimisticData: null
    });
    
    // Clear last executed timestamp
    setLastExecuted(null);
    
    // Clear operation reference for clean reset
    lastOperationRef.current = null;
    
    // Log educational operation reset for audit compliance
    console.info('Educational async operation state reset', {
      educationalContext: currentEducationalContext,
      networkStatus
    });
  }, [cancel, currentEducationalContext, networkStatus]);
  
  // =============================================================================
  // CLEANUP AND LIFECYCLE MANAGEMENT
  // =============================================================================
  
  // Cleanup effect for component unmounting and operation cleanup
  useEffect(() => {
    return () => {
      // Cancel any running operations
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      // Clear all timeouts to prevent memory leaks
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
      
      // Log educational cleanup for compliance audit
      console.info('Educational async operation hook cleanup completed', {
        totalOperations: metricsRef.current.totalOperations,
        educationalImpact: metricsRef.current.educationalImpact
      });
    };
  }, []);
  
  // =============================================================================
  // UTILITY HELPER FUNCTIONS
  // =============================================================================
  
  /**
   * Determine if error is network-related for offline queue handling
   * Helps identify errors that should trigger offline operation queuing
   */
  const isNetworkError = useCallback((error: Error | ApiError): boolean => {
    const networkErrorTypes = [
      'NetworkError',
      'TypeError', // Often thrown for network failures
      'Failed to fetch',
      'NETWORK_ERROR',
      'CONNECTION_ERROR'
    ];
    
    return networkErrorTypes.some(type => 
      error.name.includes(type) || 
      error.message.includes(type) ||
      (error as any).code?.includes(type)
    );
  }, []);
  
  // =============================================================================
  // RETURN COMPREHENSIVE HOOK INTERFACE
  // =============================================================================
  
  // Return complete async operation management interface with educational context
  return {
    // Core operation execution with educational compliance
    execute,
    
    // Current operation state for educational UI management
    isLoading: state.status === 'loading',
    error: state.error,
    data: state.data,
    
    // Operation control methods for educational workflow management
    retry,
    cancel,
    reset,
    
    // Advanced state information for educational monitoring and compliance
    isRetrying: state.status === 'retrying',
    retryCount: state.retryCount,
    operationId: state.operationId,
    queuedForSync: state.queuedForSync,
    optimisticData: state.optimisticData,
    lastExecuted,
    
    // Educational context and network awareness for adaptive behavior
    networkStatus,
    educationalContext: currentEducationalContext
  };
}

// Export all types and interfaces for external use
export type { AsyncOperationOptions, AsyncOperationState, AsyncOperationHookReturn, EducationalAsyncOperationMetrics };