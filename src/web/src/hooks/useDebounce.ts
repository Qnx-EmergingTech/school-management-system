/**
 * Educational-Context-Aware Debounce Hook for School Management System PWA
 * 
 * Advanced React hook providing intelligent debouncing operations optimized for educational environments.
 * Features network-aware delay adjustment, role-based debounce intervals, offline-first optimization,
 * and seamless integration with real-time form validation, search functionality, and API optimization.
 * 
 * Implements adaptive debouncing strategies for resource-constrained educational environments with
 * progressive enhancement, performance monitoring, and comprehensive educational workflow support
 * including attendance tracking, student lookup operations, and supply management.
 * 
 * @fileoverview Comprehensive debounce hook with educational context awareness
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 * @offline-first Supports 30-day offline operation with intelligent caching
 * @performance Optimized for low-end devices and limited processing power
 */

// External React imports with version annotations
import { 
  useState,      // ^18.0.0 - React state management for debounced values and internal state tracking
  useEffect,     // ^18.0.0 - React effect hook for debounce timer management, cleanup, and value change detection
  useCallback,   // ^18.0.0 - Memoized callback functions for debounce operations and educational workflow optimization
  useRef,        // ^18.0.0 - Ref management for timeout handles, performance tracking, and educational context preservation
  useMemo        // ^18.0.0 - Memoized computed values for adaptive debounce intervals and educational performance optimization
} from 'react';

// Internal imports for network status monitoring and adaptive debounce behavior
import { useNetworkStatus } from './useNetworkStatus';
import { useAuth } from './useAuth';

// Type imports for educational context and role-based configuration
import type { EducationalContext } from '../types/sync';
import type { UserRole } from '../types/auth';

// Configuration imports for performance optimization and educational settings
import { PERFORMANCE_CONFIG, PWA_CONFIG } from '../constants/config';

// Utility imports for error handling and validation
import { handleError } from '../utils/errorHandling';
import { validateDebounceOptions } from '../utils/validation';

// Global constants for educational debounce optimization
const DEFAULT_DEBOUNCE_DELAY = 300; // Default debounce delay in milliseconds for standard educational workflows
const SEARCH_DEBOUNCE_DELAY = 500; // Debounce delay for search operations in milliseconds
const VALIDATION_DEBOUNCE_DELAY = 200; // Fast debounce for real-time form validation in milliseconds
const SLOW_CONNECTION_MULTIPLIER = 1.5; // Multiplier for debounce delays on slow connections
const FAST_CONNECTION_MULTIPLIER = 0.7; // Multiplier for debounce delays on fast connections
const ROLE_BASED_DELAYS = { 
  PRINCIPAL: 200, 
  TEACHER: 300, 
  SUPPLY_OFFICER: 400, 
  DISTRICT_ADMIN: 250 
}; // Role-specific debounce delays in milliseconds
const MAX_DEBOUNCE_DELAY = 2000; // Maximum debounce delay for resource-constrained environments
const MIN_DEBOUNCE_DELAY = 50; // Minimum debounce delay for responsive user experience
const EDUCATIONAL_PRIORITY_DELAY_REDUCTION = 0.8; // Delay reduction factor for educational priority operations

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Educational debounce type enumeration for context-specific optimization
 * in school management workflows and educational operations
 */
export enum EducationalDebounceType {
  SEARCH = 'search',
  VALIDATION = 'validation', 
  API_CALL = 'api_call',
  ATTENDANCE_TRACKING = 'attendance_tracking',
  SUPPLY_MANAGEMENT = 'supply_management',
  INFRASTRUCTURE_MONITORING = 'infrastructure_monitoring'
}

/**
 * Performance metrics interface for debounce operations with educational 
 * impact assessment and optimization insights
 */
export interface DebouncePerformanceMetrics {
  /** Total number of debounce triggers tracked for performance analysis */
  totalTriggers: number;
  /** Number of successful debounce completions without cancellation */
  successfulDebounces: number;
  /** Number of debounces cancelled due to rapid input changes */
  cancelledDebounces: number;
  /** Average delay used across all debounce operations */
  averageDelay: number;
  /** Number of adaptive delay adjustments made for network optimization */
  adaptiveAdjustments: number;
  /** Impact score of network quality on debounce performance (0-1 scale) */
  networkQualityImpact: number;
  /** Educational efficiency assessment based on user workflow patterns */
  educationalEfficiency: 'poor' | 'fair' | 'good' | 'excellent';
}

/**
 * Network-adaptive debounce configuration for resource-constrained
 * educational environments with connection quality optimization
 */
export interface NetworkAdaptiveDebounce {
  /** Debounce delay for slow network connections in milliseconds */
  slowConnectionDelay: number;
  /** Debounce delay for fast network connections in milliseconds */
  fastConnectionDelay: number;
  /** Multiplier applied to base delay based on connection quality */
  adaptiveMultiplier: number;
  /** Connection quality threshold for triggering adaptive behavior */
  connectionQualityThreshold: string;
}

/**
 * Role-based debounce configuration for educational user role optimization
 * and workflow efficiency in school management operations
 */
export interface RoleBasedDebounceConfig {
  /** Debounce delay for Principal role operations in milliseconds */
  principalDelay: number;
  /** Debounce delay for Teacher role operations in milliseconds */
  teacherDelay: number;
  /** Debounce delay for Supply Officer role operations in milliseconds */
  supplyOfficerDelay: number;
  /** Debounce delay for District Admin role operations in milliseconds */
  districtAdminDelay: number;
  /** Default debounce delay for unspecified roles in milliseconds */
  defaultDelay: number;
}

/**
 * Comprehensive debounce options interface for educational optimization
 * and network awareness settings with role-based customization
 */
export interface DebounceOptions {
  /** Base debounce delay in milliseconds before triggering debounced function */
  delay?: number;
  /** Execute debounced function immediately on first trigger */
  immediate?: boolean;
  /** Maximum wait time before forcing function execution regardless of new triggers */
  maxWait?: number;
  /** Enable network-aware delay adjustment based on connection quality */
  networkAware?: boolean;
  /** Enable role-based delay optimization for educational user workflows */
  roleBasedOptimization?: boolean;
  /** Educational priority level for operation importance and delay adjustment */
  educationalPriority?: 'high' | 'medium' | 'low';
  /** Enable performance tracking and metrics collection for optimization analysis */
  performanceTracking?: boolean;
  /** Enable adaptive delay adjustment based on usage patterns and network conditions */
  adaptiveDelay?: boolean;
  /** Educational context for workflow-specific optimization and compliance tracking */
  educationalContext?: EducationalContext;
}

/**
 * Comprehensive return interface for useDebounce hook with educational
 * context awareness and performance monitoring capabilities
 */
export interface DebounceHookReturn<T> {
  /** Current debounced value after delay period completion */
  debouncedValue: T;
  /** Boolean indicating if debounce timer is currently active */
  isDebouncing: boolean;
  /** Function to cancel current debounce operation and clear pending timers */
  cancel: () => void;
  /** Function to flush debounce immediately and execute pending operation */
  flush: () => void;
  /** Function to reset debounce state and clear all timers and metrics */
  reset: () => void;
  /** Current debounce delay being used in milliseconds */
  currentDelay: number;
  /** Adaptive delay calculated based on network and educational context */
  adaptiveDelay: number;
  /** Educational context associated with current debounce operation */
  educationalContext: EducationalContext | null;
  /** Performance metrics for debounce operations and educational efficiency */
  performanceMetrics: DebouncePerformanceMetrics;
  /** Boolean indicating if network-aware optimization is active */
  networkAware: boolean;
  /** Timestamp of last debounce trigger for performance analysis */
  lastTriggerTime: number | null;
}

// =============================================================================
// INTERNAL INTERFACES FOR HOOK IMPLEMENTATION
// =============================================================================

/**
 * Internal state interface for debounce hook implementation
 * with comprehensive tracking and educational context management
 */
interface DebounceState<T> {
  /** Current debounced value stored in component state */
  debouncedValue: T;
  /** Boolean flag indicating active debounce timer */
  isDebouncing: boolean;
  /** Performance metrics tracking object for educational analysis */
  performanceMetrics: DebouncePerformanceMetrics;
  /** Timestamp of last trigger for performance measurement */
  lastTriggerTime: number | null;
  /** Current adaptive delay calculated from network and role factors */
  adaptiveDelay: number;
}

/**
 * Internal configuration interface for debounce calculation
 * with educational and network optimization parameters
 */
interface DebounceConfig {
  /** Base delay from options or default configuration */
  baseDelay: number;
  /** Network connection quality multiplier */
  networkMultiplier: number;
  /** Role-based delay adjustment factor */
  roleMultiplier: number;
  /** Educational priority adjustment factor */
  priorityMultiplier: number;
  /** Maximum allowed delay for user experience optimization */
  maxDelay: number;
  /** Minimum allowed delay for responsiveness requirements */
  minDelay: number;
}

// =============================================================================
// UTILITY FUNCTIONS FOR DEBOUNCE CALCULATION
// =============================================================================

/**
 * Calculate network-aware delay multiplier based on connection quality
 * and bandwidth assessment for educational environment optimization
 * 
 * @param connectionQuality - Network connection quality assessment
 * @param isSlowConnection - Boolean indicating slow connection status
 * @returns Network delay multiplier for adaptive debounce adjustment
 */
function calculateNetworkMultiplier(
  connectionQuality: string,
  isSlowConnection: boolean
): number {
  // Apply connection quality-based multipliers for educational environments
  if (isSlowConnection) {
    return SLOW_CONNECTION_MULTIPLIER;
  }
  
  // Connection quality-specific multipliers for optimal user experience
  switch (connectionQuality) {
    case 'poor':
      return 1.8; // Significant delay increase for poor connections
    case 'fair':
      return 1.4; // Moderate delay increase for fair connections
    case 'good':
      return 1.0; // Standard delay for good connections
    case 'excellent':
      return FAST_CONNECTION_MULTIPLIER; // Reduced delay for excellent connections
    default:
      return 1.0; // Default multiplier for unknown connection quality
  }
}

/**
 * Calculate role-based delay multiplier for educational user workflow optimization
 * with consideration for administrative priority and operational efficiency
 * 
 * @param userRole - Current user role in educational system
 * @param roleBasedOptimization - Boolean flag to enable role-based optimization
 * @returns Role-based delay multiplier for workflow-specific optimization
 */
function calculateRoleMultiplier(
  userRole: UserRole | undefined,
  roleBasedOptimization: boolean
): number {
  // Return default multiplier if role-based optimization is disabled
  if (!roleBasedOptimization || !userRole) {
    return 1.0;
  }
  
  // Apply role-specific delay multipliers for educational workflow optimization
  const roleDelays = {
    [UserRole.PRINCIPAL]: 0.7,        // Reduced delay for principal operations (high priority)
    [UserRole.DISTRICT_ADMIN]: 0.8,   // Slightly reduced delay for district admin operations
    [UserRole.TEACHER]: 1.0,          // Standard delay for teacher operations
    [UserRole.SUPPLY_OFFICER]: 1.2    // Slightly increased delay for supply operations (lower urgency)
  };
  
  return roleDelays[userRole] || 1.0;
}

/**
 * Calculate educational priority multiplier based on operation importance
 * and educational context for workflow-specific optimization
 * 
 * @param priority - Educational priority level of the operation
 * @returns Priority-based delay multiplier for educational workflow optimization
 */
function calculatePriorityMultiplier(
  priority: 'high' | 'medium' | 'low' | undefined
): number {
  // Apply priority-based delay adjustments for educational operations
  switch (priority) {
    case 'high':
      return EDUCATIONAL_PRIORITY_DELAY_REDUCTION; // Significant delay reduction for high priority
    case 'medium':
      return 0.9; // Slight delay reduction for medium priority
    case 'low':
      return 1.1; // Slight delay increase for low priority operations
    default:
      return 1.0; // Default multiplier for unspecified priority
  }
}

/**
 * Calculate educational efficiency rating based on debounce performance metrics
 * and user interaction patterns for optimization insights
 * 
 * @param metrics - Current performance metrics for analysis
 * @returns Educational efficiency rating for user experience assessment
 */
function calculateEducationalEfficiency(
  metrics: DebouncePerformanceMetrics
): 'poor' | 'fair' | 'good' | 'excellent' {
  // Calculate success rate for efficiency assessment
  const successRate = metrics.totalTriggers > 0 
    ? metrics.successfulDebounces / metrics.totalTriggers 
    : 0;
  
  // Calculate network impact factor for educational workflow efficiency
  const networkEfficiency = 1 - metrics.networkQualityImpact;
  
  // Calculate composite efficiency score
  const compositeScore = (successRate * 0.6) + (networkEfficiency * 0.4);
  
  // Return efficiency rating based on composite score
  if (compositeScore >= 0.9) return 'excellent';
  if (compositeScore >= 0.7) return 'good';
  if (compositeScore >= 0.5) return 'fair';
  return 'poor';
}

/**
 * Get default debounce delay for educational debounce type
 * with context-specific optimization for school management workflows
 * 
 * @param debounceType - Type of educational debounce operation
 * @returns Default delay in milliseconds for educational operation type
 */
function getDefaultDelayForType(debounceType?: EducationalDebounceType): number {
  // Return type-specific default delays for educational workflows
  switch (debounceType) {
    case EducationalDebounceType.SEARCH:
      return SEARCH_DEBOUNCE_DELAY;
    case EducationalDebounceType.VALIDATION:
      return VALIDATION_DEBOUNCE_DELAY;
    case EducationalDebounceType.API_CALL:
      return DEFAULT_DEBOUNCE_DELAY;
    case EducationalDebounceType.ATTENDANCE_TRACKING:
      return 250; // Optimized for attendance entry workflows
    case EducationalDebounceType.SUPPLY_MANAGEMENT:
      return 400; // Longer delay for inventory operations
    case EducationalDebounceType.INFRASTRUCTURE_MONITORING:
      return 600; // Extended delay for infrastructure assessments
    default:
      return DEFAULT_DEBOUNCE_DELAY;
  }
}

// =============================================================================
// MAIN DEBOUNCE HOOK IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive React hook for intelligent debouncing with educational context awareness,
 * network adaptation, and PWA optimization for School Management System operations.
 * 
 * Provides advanced debouncing capabilities including:
 * - Network-aware delay adjustment based on connection quality
 * - Role-based debounce intervals for educational user workflows  
 * - Offline-first optimization with intelligent caching
 * - Performance monitoring and educational efficiency analysis
 * - Progressive enhancement for resource-constrained environments
 * - Real-time form validation and search functionality optimization
 * - Attendance tracking and supply management workflow support
 * 
 * @template T - Type of value being debounced
 * @param value - Value to debounce with educational context awareness
 * @param options - Debounce configuration with educational optimization settings
 * @returns Comprehensive debounce hook result with educational context and performance metrics
 */
export function useDebounce<T>(
  value: T,
  options: DebounceOptions = {}
): DebounceHookReturn<T> {
  // Extract and validate debounce options with educational defaults
  const {
    delay: baseDelay,
    immediate = false,
    maxWait,
    networkAware = true,
    roleBasedOptimization = true,
    educationalPriority = 'medium',
    performanceTracking = true,
    adaptiveDelay = true,
    educationalContext
  } = options;

  // Validate debounce options for educational compliance and correctness
  const validationResult = useMemo(() => {
    try {
      return validateDebounceOptions(options);
    } catch (error) {
      handleError(error as Error, {
        educationalContext: educationalContext || undefined,
        userRole: UserRole.TEACHER,
        notifyUser: false,
        logError: true
      });
      return { isValid: true }; // Fallback to allow operation to continue
    }
  }, [options, educationalContext]);

  // Get network status for adaptive debounce behavior
  const { connectionQuality, isSlowConnection, adaptiveBehaviorRecommendations } = useNetworkStatus();
  
  // Get user authentication context for role-based optimization
  const { user, userRole } = useAuth();

  // Initialize debounce state with educational context and performance tracking
  const [state, setState] = useState<DebounceState<T>>(() => ({
    debouncedValue: value,
    isDebouncing: false,
    performanceMetrics: {
      totalTriggers: 0,
      successfulDebounces: 0,
      cancelledDebounces: 0,
      averageDelay: baseDelay || DEFAULT_DEBOUNCE_DELAY,
      adaptiveAdjustments: 0,
      networkQualityImpact: 0,
      educationalEfficiency: 'good'
    },
    lastTriggerTime: null,
    adaptiveDelay: baseDelay || DEFAULT_DEBOUNCE_DELAY
  }));

  // Refs for timer management and performance tracking
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const maxWaitTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastCallTimeRef = useRef<number>(0);
  const performanceStartRef = useRef<number>(0);

  // Calculate optimal debounce configuration with educational and network factors
  const debounceConfig = useMemo<DebounceConfig>(() => {
    // Determine base delay from options, educational context, or defaults
    const configBaseDelay = baseDelay || 
      (educationalContext?.workflowType ? 
        getDefaultDelayForType(educationalContext.workflowType as EducationalDebounceType) : 
        DEFAULT_DEBOUNCE_DELAY);

    // Calculate network-aware delay multiplier
    const networkMultiplier = networkAware ? 
      calculateNetworkMultiplier(connectionQuality, isSlowConnection) : 1.0;

    // Calculate role-based delay multiplier  
    const roleMultiplier = calculateRoleMultiplier(userRole, roleBasedOptimization);

    // Calculate educational priority multiplier
    const priorityMultiplier = calculatePriorityMultiplier(educationalPriority);

    return {
      baseDelay: configBaseDelay,
      networkMultiplier,
      roleMultiplier,
      priorityMultiplier,
      maxDelay: MAX_DEBOUNCE_DELAY,
      minDelay: MIN_DEBOUNCE_DELAY
    };
  }, [
    baseDelay,
    connectionQuality,
    isSlowConnection,
    userRole,
    educationalPriority,
    networkAware,
    roleBasedOptimization,
    educationalContext?.workflowType
  ]);

  // Calculate final adaptive delay with all optimization factors
  const finalDelay = useMemo(() => {
    let calculatedDelay = debounceConfig.baseDelay * 
      debounceConfig.networkMultiplier * 
      debounceConfig.roleMultiplier * 
      debounceConfig.priorityMultiplier;

    // Apply educational configuration overrides if available
    if (PERFORMANCE_CONFIG?.debounce?.adaptiveDelayEnabled) {
      calculatedDelay *= PERFORMANCE_CONFIG.debounce.adaptiveMultiplier || 1.0;
    }

    // Clamp delay within acceptable bounds for educational user experience
    calculatedDelay = Math.max(debounceConfig.minDelay, 
      Math.min(debounceConfig.maxDelay, calculatedDelay));

    return Math.round(calculatedDelay);
  }, [debounceConfig]);

  // Update adaptive delay in state when calculation changes
  useEffect(() => {
    setState(prevState => ({
      ...prevState,
      adaptiveDelay: finalDelay
    }));
  }, [finalDelay]);

  // Clear timeout function with performance tracking
  const clearTimeouts = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (maxWaitTimeoutRef.current) {
      clearTimeout(maxWaitTimeoutRef.current);
      maxWaitTimeoutRef.current = null;
    }
  }, []);

  // Execute debounced function with performance metrics update
  const executeDebouncedFunction = useCallback((newValue: T, wasTriggeredByMaxWait = false) => {
    const executionTime = Date.now();
    const processingTime = performanceStartRef.current > 0 ? 
      executionTime - performanceStartRef.current : 0;

    setState(prevState => {
      const updatedMetrics: DebouncePerformanceMetrics = {
        ...prevState.performanceMetrics,
        successfulDebounces: prevState.performanceMetrics.successfulDebounces + 1,
        averageDelay: (prevState.performanceMetrics.averageDelay * prevState.performanceMetrics.successfulDebounces + finalDelay) / 
          (prevState.performanceMetrics.successfulDebounces + 1),
        educationalEfficiency: calculateEducationalEfficiency({
          ...prevState.performanceMetrics,
          successfulDebounces: prevState.performanceMetrics.successfulDebounces + 1
        })
      };

      return {
        ...prevState,
        debouncedValue: newValue,
        isDebouncing: false,
        performanceMetrics: updatedMetrics,
        lastTriggerTime: executionTime
      };
    });

    clearTimeouts();
    performanceStartRef.current = 0;
  }, [finalDelay, clearTimeouts]);

  // Cancel function with performance tracking for cancelled operations
  const cancel = useCallback(() => {
    clearTimeouts();
    
    if (performanceTracking) {
      setState(prevState => ({
        ...prevState,
        isDebouncing: false,
        performanceMetrics: {
          ...prevState.performanceMetrics,
          cancelledDebounces: prevState.performanceMetrics.cancelledDebounces + 1,
          educationalEfficiency: calculateEducationalEfficiency({
            ...prevState.performanceMetrics,
            cancelledDebounces: prevState.performanceMetrics.cancelledDebounces + 1
          })
        }
      }));
    }
    
    performanceStartRef.current = 0;
  }, [performanceTracking]);

  // Flush function to immediately execute debounced operation
  const flush = useCallback(() => {
    if (timeoutRef.current || maxWaitTimeoutRef.current) {
      executeDebouncedFunction(value);
    }
  }, [value, executeDebouncedFunction]);

  // Reset function to clear all debounce state and metrics
  const reset = useCallback(() => {
    clearTimeouts();
    
    setState(prevState => ({
      ...prevState,
      debouncedValue: value,
      isDebouncing: false,
      performanceMetrics: {
        totalTriggers: 0,
        successfulDebounces: 0,
        cancelledDebounces: 0,
        averageDelay: finalDelay,
        adaptiveAdjustments: 0,
        networkQualityImpact: 0,
        educationalEfficiency: 'good'
      },
      lastTriggerTime: null
    }));
    
    performanceStartRef.current = 0;
    lastCallTimeRef.current = 0;
  }, [value, finalDelay, clearTimeouts]);

  // Main debounce effect with educational context awareness and performance optimization
  useEffect(() => {
    // Track performance metrics if enabled
    if (performanceTracking) {
      const currentTime = Date.now();
      performanceStartRef.current = currentTime;
      
      setState(prevState => {
        const networkImpact = isSlowConnection ? 0.3 : 
          (connectionQuality === 'poor' ? 0.4 : 
           connectionQuality === 'fair' ? 0.2 : 0.1);
        
        return {
          ...prevState,
          isDebouncing: true,
          performanceMetrics: {
            ...prevState.performanceMetrics,
            totalTriggers: prevState.performanceMetrics.totalTriggers + 1,
            networkQualityImpact: (prevState.performanceMetrics.networkQualityImpact + networkImpact) / 2,
            adaptiveAdjustments: adaptiveDelay ? 
              prevState.performanceMetrics.adaptiveAdjustments + 1 : 
              prevState.performanceMetrics.adaptiveAdjustments
          }
        };
      });
    }

    // Handle immediate execution for educational priority operations
    if (immediate && lastCallTimeRef.current === 0) {
      executeDebouncedFunction(value);
      lastCallTimeRef.current = Date.now();
      return;
    }

    // Clear existing timeouts before setting new ones
    clearTimeouts();

    // Set main debounce timeout with calculated delay
    timeoutRef.current = setTimeout(() => {
      executeDebouncedFunction(value);
    }, finalDelay);

    // Set maximum wait timeout if specified for educational workflow requirements
    if (maxWait && maxWait > 0) {
      const timeSinceLastCall = Date.now() - lastCallTimeRef.current;
      const remainingMaxWait = Math.max(0, maxWait - timeSinceLastCall);
      
      if (remainingMaxWait > 0) {
        maxWaitTimeoutRef.current = setTimeout(() => {
          executeDebouncedFunction(value, true);
        }, remainingMaxWait);
      }
    }

    lastCallTimeRef.current = Date.now();

    // Cleanup function to clear timeouts on unmount or value change
    return () => {
      clearTimeouts();
    };
  }, [
    value,
    finalDelay,
    maxWait,
    immediate,
    executeDebouncedFunction,
    clearTimeouts,
    performanceTracking,
    isSlowConnection,
    connectionQuality,
    adaptiveDelay
  ]);

  // Cleanup effect for component unmount
  useEffect(() => {
    return () => {
      clearTimeouts();
      performanceStartRef.current = 0;
    };
  }, [clearTimeouts]);

  // Return comprehensive debounce hook result with educational context and performance metrics
  return useMemo<DebounceHookReturn<T>>(() => ({
    debouncedValue: state.debouncedValue,
    isDebouncing: state.isDebouncing,
    cancel,
    flush,
    reset,
    currentDelay: finalDelay,
    adaptiveDelay: state.adaptiveDelay,
    educationalContext: educationalContext || null,
    performanceMetrics: state.performanceMetrics,
    networkAware,
    lastTriggerTime: state.lastTriggerTime
  }), [
    state.debouncedValue,
    state.isDebouncing,
    state.performanceMetrics,
    state.lastTriggerTime,
    state.adaptiveDelay,
    cancel,
    flush,
    reset,
    finalDelay,
    educationalContext,
    networkAware
  ]);
}

// Export hook as default for convenient importing
export default useDebounce;