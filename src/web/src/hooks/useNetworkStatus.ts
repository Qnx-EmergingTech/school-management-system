/**
 * Comprehensive React hook for network status monitoring and adaptive behavior management
 * in the School Management System PWA. Provides real-time network connectivity detection,
 * connection quality assessment, educational context-aware optimization, and seamless
 * integration with offline-first operations.
 * 
 * Implements intelligent network monitoring with adaptive sync triggers, bandwidth assessment,
 * connection type detection, and educational performance thresholds for optimal school
 * management in resource-constrained environments with limited connectivity.
 * 
 * @fileoverview Network status monitoring hook for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'; // ^18.2.0

// Internal imports for network utilities and management
import {
  getNetworkStatus,
  getConnectionType,
  getConnectionQuality,
  NetworkStatusManager,
  getAdaptiveBehaviorRecommendations,
  testConnectionSpeed,
  isOnline,
  isOffline
} from '../utils/networkStatus';

// Type definitions for network monitoring and sync operations
import {
  NetworkStatus,
  NetworkCondition,
  SyncFrequency,
  ConnectionType
} from '../types/sync';

// Configuration constants for PWA and educational optimization
import { PWA_CONFIG, EDUCATIONAL_CONFIG } from '../constants/config';

// Centralized error handling for network operations
import { handleError } from '../utils/errorHandling';

// Global configuration constants for network status monitoring
const NETWORK_STATUS_CHECK_INTERVAL = 5000; // Network status polling interval in milliseconds for continuous monitoring
const CONNECTION_QUALITY_CACHE_TTL = 60000; // Connection quality assessment cache time-to-live in milliseconds
const EDUCATIONAL_NETWORK_THRESHOLDS = { slow: 1.0, moderate: 3.0, fast: 5.0 }; // Educational performance thresholds in Mbps for adaptive behavior
const NETWORK_CHANGE_DEBOUNCE = 1000; // Debounce delay for network change events in milliseconds to prevent excessive updates
const SPEED_TEST_INTERVAL = 300000; // Speed test interval in milliseconds (5 minutes) for connection quality assessment
const MAX_RETRY_ATTEMPTS = 3; // Maximum retry attempts for network status detection failures
const ADAPTIVE_BEHAVIOR_UPDATE_INTERVAL = 30000; // Adaptive behavior recommendation update interval in milliseconds

/**
 * Network quality level enumeration for educational adaptive behavior and UI optimization
 */
export type NetworkQualityLevel = 'poor' | 'fair' | 'good' | 'excellent';

/**
 * Cache strategy enumeration for adaptive behavior based on network conditions and educational requirements
 */
export type CacheStrategy = 'aggressive' | 'moderate' | 'conservative' | 'minimal';

/**
 * Content quality enumeration for adaptive behavior based on network bandwidth and educational context
 */
export type ContentQuality = 'high' | 'medium' | 'low' | 'minimal';

/**
 * Educational-specific network optimizations for resource-constrained environments and educational workflow prioritization
 */
export interface EducationalNetworkOptimizations {
  prioritizeAttendance: boolean; // Prioritize attendance data in sync operations
  enableEmergencyMode: boolean; // Enable emergency-only functionality for very poor connections
  compressPhotos: boolean; // Compress photo uploads based on bandwidth
  batchOperations: boolean; // Batch operations to optimize network usage
  educationalSyncOrder: string[]; // Priority order for syncing educational data types
  dataConservationMode: boolean; // Enable data conservation for limited connectivity
  adaptiveContentLoading: boolean; // Adapt content loading based on connection quality
}

/**
 * Comprehensive network quality assessment with educational context and optimization recommendations
 */
export interface NetworkQualityAssessment {
  overall: NetworkQualityLevel; // Overall network quality rating
  bandwidth: number; // Measured bandwidth in Mbps
  latency: number; // Network latency in milliseconds
  stability: number; // Connection stability score (0-1)
  reliability: number; // Connection reliability score (0-1)
  educationalOptimizations: EducationalNetworkOptimizations; // Educational-specific optimizations
  recommendations: string[]; // Human-readable recommendations for optimization
  timestamp: number; // Assessment timestamp
}

/**
 * Adaptive behavior recommendations based on network conditions for educational optimization and resource conservation
 */
export interface AdaptiveBehaviorRecommendations {
  syncFrequency: SyncFrequency; // Recommended sync frequency based on connection
  batchSize: number; // Recommended batch size for sync operations
  cacheStrategy: CacheStrategy; // Recommended caching strategy
  contentQuality: ContentQuality; // Recommended content quality level
  enableBackgroundSync: boolean; // Whether to enable background sync
  enableDataCompression: boolean; // Whether to enable data compression
  enableImageOptimization: boolean; // Whether to optimize images
  educationalPriorities: string[]; // Priority list for educational data types
  recommendations: string[]; // Human-readable recommendations
  timestamp: number; // Recommendation timestamp
}

/**
 * Configuration options for useNetworkStatus hook with educational customization and network monitoring preferences
 */
export interface NetworkStatusHookOptions {
  enableContinuousMonitoring?: boolean; // Enable continuous network monitoring
  checkInterval?: number; // Network status check interval in milliseconds
  enableSpeedTesting?: boolean; // Enable periodic speed testing
  speedTestInterval?: number; // Speed test interval in milliseconds
  enableAdaptiveBehavior?: boolean; // Enable adaptive behavior recommendations
  educationalContext?: boolean; // Enable educational-specific optimizations
  onNetworkChange?: (status: NetworkStatus) => void; // Callback for network changes
  onConnectionQualityChange?: (quality: NetworkQualityLevel) => void; // Callback for quality changes
  onAdaptiveBehaviorUpdate?: (recommendations: AdaptiveBehaviorRecommendations) => void; // Callback for behavior updates
  networkChangeDebounce?: number; // Debounce delay for network change events
  maxRetryAttempts?: number; // Maximum retry attempts for network operations
}

/**
 * Return type interface for useNetworkStatus hook with comprehensive network monitoring capabilities and educational optimization
 */
export interface NetworkStatusHookReturn {
  // Core network status information
  networkStatus: NetworkStatus | null; // Current network status object
  isOnline: boolean; // Simple online/offline status
  isOffline: boolean; // Inverse of isOnline for convenience
  connectionType: ConnectionType | null; // Detected connection type
  connectionQuality: NetworkQualityLevel; // Assessed connection quality
  networkCondition: NetworkCondition; // Current network condition enum
  bandwidth: number | null; // Measured bandwidth in Mbps
  latency: number | null; // Network latency in milliseconds
  isStable: boolean; // Connection stability indicator
  lastChecked: number | null; // Last status check timestamp
  
  // Educational and adaptive behavior features
  adaptiveBehaviorRecommendations: AdaptiveBehaviorRecommendations | null; // Current adaptive recommendations
  recommendedSyncFrequency: SyncFrequency; // Recommended sync frequency
  recommendedBatchSize: number; // Recommended batch size for operations
  
  // Hook state and control
  isMonitoring: boolean; // Whether continuous monitoring is active
  error: Error | null; // Current error state
  
  // Control functions
  refreshNetworkStatus: () => Promise<void>; // Manually refresh network status
  startMonitoring: () => Promise<void>; // Start continuous monitoring
  stopMonitoring: () => Promise<void>; // Stop continuous monitoring
  testConnectionSpeed: () => Promise<number>; // Perform speed test
  getQualityAssessment: () => Promise<NetworkQualityAssessment>; // Get detailed quality assessment
  updateAdaptiveBehavior: () => Promise<void>; // Update adaptive behavior recommendations
}

/**
 * Comprehensive React hook for network status monitoring with educational context, adaptive behavior management,
 * and PWA optimization for offline-first school management operations.
 * 
 * Features:
 * - Real-time network connectivity detection
 * - Connection quality assessment with educational thresholds
 * - Adaptive behavior recommendations for resource-constrained environments
 * - Integration with service worker for background sync coordination
 * - Educational context-aware optimization
 * - Comprehensive error handling with offline queue support
 * - Performance monitoring and bandwidth assessment
 * 
 * @param options Configuration options for network monitoring behavior
 * @returns Comprehensive network status information and control functions
 */
export const useNetworkStatus = (options: NetworkStatusHookOptions = {}): NetworkStatusHookReturn => {
  // Extract options with defaults from configuration
  const {
    enableContinuousMonitoring = true,
    checkInterval = NETWORK_STATUS_CHECK_INTERVAL,
    enableSpeedTesting = EDUCATIONAL_CONFIG.networkOptimization.enableBandwidthTesting,
    speedTestInterval = SPEED_TEST_INTERVAL,
    enableAdaptiveBehavior = EDUCATIONAL_CONFIG.adaptiveBehavior.enabled,
    educationalContext = true,
    onNetworkChange,
    onConnectionQualityChange,
    onAdaptiveBehaviorUpdate,
    networkChangeDebounce = NETWORK_CHANGE_DEBOUNCE,
    maxRetryAttempts = MAX_RETRY_ATTEMPTS
  } = options;

  // Core state management for network status
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus | null>(null);
  const [connectionQuality, setConnectionQuality] = useState<NetworkQualityLevel>('poor');
  const [bandwidth, setBandwidth] = useState<number | null>(null);
  const [latency, setLatency] = useState<number | null>(null);
  const [adaptiveBehaviorRecommendations, setAdaptiveBehaviorRecommendations] = useState<AdaptiveBehaviorRecommendations | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [lastChecked, setLastChecked] = useState<number | null>(null);

  // Refs for managing timers and preventing memory leaks
  const monitoringIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const speedTestIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const adaptiveBehaviorIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const networkChangeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const networkStatusManagerRef = useRef<NetworkStatusManager | null>(null);

  // Memoized derived values for performance optimization
  const isOnline = useMemo(() => networkStatus?.online ?? navigator.onLine, [networkStatus]);
  const isOffline = useMemo(() => !isOnline, [isOnline]);
  const connectionType = useMemo(() => networkStatus?.effectiveType as ConnectionType || null, [networkStatus]);
  const networkCondition = useMemo(() => networkStatus?.condition ?? NetworkCondition.UNKNOWN, [networkStatus]);
  const isStable = useMemo(() => networkStatus?.isStable ?? false, [networkStatus]);

  // Memoized adaptive behavior values
  const recommendedSyncFrequency = useMemo(() => 
    adaptiveBehaviorRecommendations?.syncFrequency ?? SyncFrequency.LOW, 
    [adaptiveBehaviorRecommendations]
  );
  
  const recommendedBatchSize = useMemo(() => 
    adaptiveBehaviorRecommendations?.batchSize ?? PWA_CONFIG.sync.defaultBatchSize, 
    [adaptiveBehaviorRecommendations]
  );

  /**
   * Debounced network change handler to prevent excessive updates during network transitions
   */
  const handleNetworkChangeDebounced = useCallback((newStatus: NetworkStatus) => {
    if (networkChangeTimeoutRef.current) {
      clearTimeout(networkChangeTimeoutRef.current);
    }

    networkChangeTimeoutRef.current = setTimeout(() => {
      setNetworkStatus(newStatus);
      setLastChecked(Date.now());
      onNetworkChange?.(newStatus);
    }, networkChangeDebounce);
  }, [networkChangeDebounce, onNetworkChange]);

  /**
   * Assess connection quality based on network metrics and educational thresholds
   */
  const assessConnectionQuality = useCallback((status: NetworkStatus): NetworkQualityLevel => {
    try {
      if (!status.online) return 'poor';

      const effectiveBandwidth = status.downlink || 0;
      const roundTripTime = status.rtt || 1000;

      // Educational-specific quality assessment
      if (effectiveBandwidth >= EDUCATIONAL_NETWORK_THRESHOLDS.fast && roundTripTime < 100) {
        return 'excellent';
      } else if (effectiveBandwidth >= EDUCATIONAL_NETWORK_THRESHOLDS.moderate && roundTripTime < 300) {
        return 'good';
      } else if (effectiveBandwidth >= EDUCATIONAL_NETWORK_THRESHOLDS.slow && roundTripTime < 1000) {
        return 'fair';
      } else {
        return 'poor';
      }
    } catch (err) {
      handleError(err as Error, {
        context: 'useNetworkStatus.assessConnectionQuality',
        additionalInfo: { status }
      });
      return 'poor';
    }
  }, []);

  /**
   * Update connection quality with educational context and notify callbacks
   */
  const updateConnectionQuality = useCallback((status: NetworkStatus) => {
    try {
      const quality = assessConnectionQuality(status);
      setConnectionQuality(quality);
      setBandwidth(status.downlink || null);
      setLatency(status.rtt || null);
      onConnectionQualityChange?.(quality);
    } catch (err) {
      handleError(err as Error, {
        context: 'useNetworkStatus.updateConnectionQuality',
        additionalInfo: { status }
      });
    }
  }, [assessConnectionQuality, onConnectionQualityChange]);

  /**
   * Refresh network status with retry logic and error handling
   */
  const refreshNetworkStatus = useCallback(async (): Promise<void> => {
    let retryCount = 0;
    
    while (retryCount < maxRetryAttempts) {
      try {
        setError(null);
        const status = await getNetworkStatus();
        
        handleNetworkChangeDebounced(status);
        updateConnectionQuality(status);
        
        return;
      } catch (err) {
        retryCount++;
        const error = err as Error;
        
        if (retryCount === maxRetryAttempts) {
          setError(error);
          handleError(error, {
            context: 'useNetworkStatus.refreshNetworkStatus',
            additionalInfo: { retryCount, maxRetryAttempts }
          });
        } else {
          // Brief delay before retry
          await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
        }
      }
    }
  }, [maxRetryAttempts, handleNetworkChangeDebounced, updateConnectionQuality]);

  /**
   * Perform connection speed test with educational context
   */
  const performSpeedTest = useCallback(async (): Promise<number> => {
    try {
      const speed = await testConnectionSpeed();
      setBandwidth(speed);
      return speed;
    } catch (err) {
      handleError(err as Error, {
        context: 'useNetworkStatus.performSpeedTest'
      });
      return 0;
    }
  }, []);

  /**
   * Update adaptive behavior recommendations based on current network conditions
   */
  const updateAdaptiveBehavior = useCallback(async (): Promise<void> => {
    try {
      if (!enableAdaptiveBehavior || !networkStatus) return;

      const recommendations = await getAdaptiveBehaviorRecommendations(networkStatus, {
        educationalContext,
        previousRecommendations: adaptiveBehaviorRecommendations
      });

      setAdaptiveBehaviorRecommendations(recommendations);
      onAdaptiveBehaviorUpdate?.(recommendations);
    } catch (err) {
      handleError(err as Error, {
        context: 'useNetworkStatus.updateAdaptiveBehavior',
        additionalInfo: { networkStatus }
      });
    }
  }, [enableAdaptiveBehavior, networkStatus, educationalContext, adaptiveBehaviorRecommendations, onAdaptiveBehaviorUpdate]);

  /**
   * Get comprehensive network quality assessment with educational context
   */
  const getQualityAssessment = useCallback(async (): Promise<NetworkQualityAssessment> => {
    try {
      const status = networkStatus || await getNetworkStatus();
      const quality = assessConnectionQuality(status);
      const currentBandwidth = bandwidth || status.downlink || 0;
      const currentLatency = latency || status.rtt || 1000;

      // Educational-specific optimizations based on network conditions
      const educationalOptimizations: EducationalNetworkOptimizations = {
        prioritizeAttendance: quality === 'poor', // Prioritize attendance in poor conditions
        enableEmergencyMode: quality === 'poor' && currentBandwidth < 0.5,
        compressPhotos: quality !== 'excellent',
        batchOperations: quality === 'poor' || quality === 'fair',
        educationalSyncOrder: quality === 'poor' 
          ? ['attendance', 'students', 'classes', 'supplies', 'infrastructure']
          : ['students', 'attendance', 'classes', 'supplies', 'infrastructure'],
        dataConservationMode: quality === 'poor',
        adaptiveContentLoading: true
      };

      const recommendations = [
        quality === 'poor' ? 'Enable data conservation mode for optimal performance' : '',
        currentBandwidth < 1.0 ? 'Consider batch operations to optimize network usage' : '',
        currentLatency > 500 ? 'High latency detected - enable aggressive caching' : '',
        quality === 'excellent' ? 'Network conditions are optimal for real-time sync' : ''
      ].filter(Boolean);

      return {
        overall: quality,
        bandwidth: currentBandwidth,
        latency: currentLatency,
        stability: status.isStable ? 0.9 : 0.3,
        reliability: isOnline ? 0.8 : 0.0,
        educationalOptimizations,
        recommendations,
        timestamp: Date.now()
      };
    } catch (err) {
      handleError(err as Error, {
        context: 'useNetworkStatus.getQualityAssessment'
      });
      
      // Return fallback assessment
      return {
        overall: 'poor',
        bandwidth: 0,
        latency: 1000,
        stability: 0,
        reliability: 0,
        educationalOptimizations: {
          prioritizeAttendance: true,
          enableEmergencyMode: true,
          compressPhotos: true,
          batchOperations: true,
          educationalSyncOrder: ['attendance'],
          dataConservationMode: true,
          adaptiveContentLoading: true
        },
        recommendations: ['Network assessment failed - operating in offline mode'],
        timestamp: Date.now()
      };
    }
  }, [networkStatus, assessConnectionQuality, bandwidth, latency, isOnline]);

  /**
   * Start continuous network monitoring with educational context
   */
  const startMonitoring = useCallback(async (): Promise<void> => {
    try {
      if (isMonitoring) return;

      // Initialize network status manager
      if (!networkStatusManagerRef.current) {
        networkStatusManagerRef.current = NetworkStatusManager.getInstance();
      }

      const manager = networkStatusManagerRef.current;

      // Setup network change listener
      await manager.startMonitoring();
      manager.onNetworkChange((status) => {
        handleNetworkChangeDebounced(status);
        updateConnectionQuality(status);
      });

      // Initial status check
      await refreshNetworkStatus();

      // Start monitoring intervals
      monitoringIntervalRef.current = setInterval(refreshNetworkStatus, checkInterval);

      if (enableSpeedTesting) {
        speedTestIntervalRef.current = setInterval(performSpeedTest, speedTestInterval);
      }

      if (enableAdaptiveBehavior) {
        adaptiveBehaviorIntervalRef.current = setInterval(updateAdaptiveBehavior, ADAPTIVE_BEHAVIOR_UPDATE_INTERVAL);
        await updateAdaptiveBehavior();
      }

      setIsMonitoring(true);
    } catch (err) {
      handleError(err as Error, {
        context: 'useNetworkStatus.startMonitoring'
      });
      throw err;
    }
  }, [
    isMonitoring,
    refreshNetworkStatus,
    checkInterval,
    enableSpeedTesting,
    speedTestInterval,
    enableAdaptiveBehavior,
    performSpeedTest,
    updateAdaptiveBehavior,
    handleNetworkChangeDebounced,
    updateConnectionQuality
  ]);

  /**
   * Stop continuous network monitoring and cleanup resources
   */
  const stopMonitoring = useCallback(async (): Promise<void> => {
    try {
      // Clear all intervals
      if (monitoringIntervalRef.current) {
        clearInterval(monitoringIntervalRef.current);
        monitoringIntervalRef.current = null;
      }

      if (speedTestIntervalRef.current) {
        clearInterval(speedTestIntervalRef.current);
        speedTestIntervalRef.current = null;
      }

      if (adaptiveBehaviorIntervalRef.current) {
        clearInterval(adaptiveBehaviorIntervalRef.current);
        adaptiveBehaviorIntervalRef.current = null;
      }

      if (networkChangeTimeoutRef.current) {
        clearTimeout(networkChangeTimeoutRef.current);
        networkChangeTimeoutRef.current = null;
      }

      // Stop network status manager
      if (networkStatusManagerRef.current) {
        await networkStatusManagerRef.current.stopMonitoring();
      }

      setIsMonitoring(false);
    } catch (err) {
      handleError(err as Error, {
        context: 'useNetworkStatus.stopMonitoring'
      });
      throw err;
    }
  }, []);

  // Initialize monitoring on mount if enabled
  useEffect(() => {
    if (enableContinuousMonitoring) {
      startMonitoring().catch(err => {
        handleError(err, {
          context: 'useNetworkStatus.useEffect.initialization'
        });
      });
    }

    // Cleanup on unmount
    return () => {
      stopMonitoring().catch(err => {
        handleError(err, {
          context: 'useNetworkStatus.useEffect.cleanup'
        });
      });
    };
  }, [enableContinuousMonitoring, startMonitoring, stopMonitoring]);

  // Handle browser online/offline events for immediate response
  useEffect(() => {
    const handleOnline = () => {
      refreshNetworkStatus().catch(err => {
        handleError(err, {
          context: 'useNetworkStatus.handleOnline'
        });
      });
    };

    const handleOffline = () => {
      refreshNetworkStatus().catch(err => {
        handleError(err, {
          context: 'useNetworkStatus.handleOffline'
        });
      });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refreshNetworkStatus]);

  // Return comprehensive network status interface
  return {
    // Core network status information
    networkStatus,
    isOnline,
    isOffline,
    connectionType,
    connectionQuality,
    networkCondition,
    bandwidth,
    latency,
    isStable,
    lastChecked,
    
    // Educational and adaptive behavior features
    adaptiveBehaviorRecommendations,
    recommendedSyncFrequency,
    recommendedBatchSize,
    
    // Hook state and control
    isMonitoring,
    error,
    
    // Control functions
    refreshNetworkStatus,
    startMonitoring,
    stopMonitoring,
    testConnectionSpeed: performSpeedTest,
    getQualityAssessment,
    updateAdaptiveBehavior
  };
};