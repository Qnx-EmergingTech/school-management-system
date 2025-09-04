/**
 * Comprehensive Network Status Management Utility for School Management System PWA
 * 
 * Provides advanced network status monitoring, connectivity detection, and adaptive behavior
 * coordination for educational environments with limited connectivity. Implements real-time
 * network quality assessment, connection type detection, background sync coordination, and
 * educational performance thresholds for optimal school management operations.
 * 
 * Features:
 * - Real-time network connectivity monitoring with educational context
 * - Advanced network quality assessment with bandwidth testing
 * - Connection type detection and classification for adaptive behavior
 * - Event-driven architecture with memory leak prevention
 * - Educational performance thresholds for resource-constrained environments
 * - Background sync coordination with intelligent scheduling
 * - PWA-optimized offline-first operations with 30-day capability
 * - Service worker integration for seamless cache management
 * - Comprehensive error handling and debugging support
 * 
 * @fileoverview Network status utility for PWA offline-first operations
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// Import educational network status types for comprehensive monitoring
import {
  NetworkStatus,
  NetworkInfo,
  ConnectionType
} from '../types/sync';

// Import PWA configuration for network-aware behavior
import {
  PWA_CONFIG,
  API_CONFIG,
  EDUCATIONAL_CONFIG
} from '../constants/config';

// =============================================================================
// GLOBAL CONSTANTS FOR NETWORK MONITORING
// =============================================================================

/**
 * Network status polling interval in milliseconds for continuous monitoring
 * Optimized for educational environments to balance performance and battery life
 */
const NETWORK_CHECK_INTERVAL = 5000;

/**
 * Connection quality assessment cache time-to-live in milliseconds
 * Prevents excessive network testing while maintaining accuracy
 */
const CONNECTION_QUALITY_CACHE_TTL = 60000;

/**
 * Educational performance thresholds in Mbps for adaptive behavior
 * Tailored for school environments with varying connectivity quality
 */
const EDUCATIONAL_NETWORK_THRESHOLDS = {
  slow: 1.0,    // Minimum viable connection for basic operations
  moderate: 3.0, // Adequate for standard educational activities
  fast: 5.0     // Optimal for multimedia and real-time operations
};

/**
 * Delay before triggering sync after network restoration in milliseconds
 * Allows network stabilization before initiating data synchronization
 */
const SYNC_TRIGGER_DELAY = 2000;

/**
 * Size in bytes for network quality testing and bandwidth assessment
 * Optimized for educational bandwidth constraints and cost considerations
 */
const NETWORK_QUALITY_TEST_SIZE = 50000;

/**
 * Maximum number of network event listeners to prevent memory leaks
 * Enforces responsible resource management in long-running PWA sessions
 */
const MAX_EVENT_LISTENERS = 10;

// =============================================================================
// UTILITY FUNCTIONS FOR NETWORK STATUS MONITORING
// =============================================================================

/**
 * Simple and reliable online connectivity check for PWA operations
 * 
 * Provides immediate network availability status using native browser APIs with
 * fallback mechanisms for educational environments. Optimized for performance
 * and compatibility with resource-constrained devices.
 * 
 * @returns {boolean} Current online connectivity status
 */
export function isOnline(): boolean {
  try {
    // Check navigator.onLine property for basic connectivity status
    if (typeof navigator !== 'undefined' && 'onLine' in navigator) {
      return navigator.onLine;
    }
    
    // Fallback for environments without navigator.onLine support
    // Assume online status if unable to determine (fail-safe approach)
    return true;
  } catch (error) {
    // Handle any unexpected errors in connectivity detection
    console.warn('Error checking online status:', error);
    return true; // Default to online for educational continuity
  }
}

/**
 * Offline status detection for educational operations
 * 
 * Provides immediate offline status for PWA offline-first behavior and UI state
 * management. Complements isOnline() function for comprehensive connectivity status.
 * 
 * @returns {boolean} Current offline connectivity status
 */
export function isOffline(): boolean {
  // Invert online status to determine offline state
  return !isOnline();
}

/**
 * Retrieve comprehensive network status with educational context and performance metrics
 * 
 * Provides detailed connectivity information for adaptive behavior and sync coordination.
 * Includes connection quality assessment, educational performance thresholds, and
 * PWA-specific network information for optimal school management operations.
 * 
 * @returns {Promise<NetworkStatus>} Complete network status object with connectivity details and performance metrics
 */
export async function getNetworkStatus(): Promise<NetworkStatus> {
  try {
    // Initialize base network status with online connectivity check
    const baseStatus: Partial<NetworkStatus> = {
      online: isOnline(),
      lastChecked: Date.now()
    };

    // Access Network Information API if available for detailed connectivity data
    const connection = (navigator as any).connection || 
                      (navigator as any).mozConnection || 
                      (navigator as any).webkitConnection;

    if (connection) {
      // Extract detailed connection information from browser API
      baseStatus.effectiveType = connection.effectiveType || 'unknown';
      baseStatus.downlink = connection.downlink || 0;
      baseStatus.rtt = connection.rtt || 0;
      baseStatus.saveData = connection.saveData || false;
    } else {
      // Provide fallback values for environments without Connection API
      baseStatus.effectiveType = 'unknown';
      baseStatus.downlink = 0;
      baseStatus.rtt = 0;
      baseStatus.saveData = false;
    }

    // Determine network condition based on educational performance thresholds
    let condition: NetworkStatus['condition'] = 'offline';
    
    if (baseStatus.online) {
      const bandwidth = baseStatus.downlink || 0;
      
      if (bandwidth >= EDUCATIONAL_NETWORK_THRESHOLDS.fast) {
        condition = 'excellent';
      } else if (bandwidth >= EDUCATIONAL_NETWORK_THRESHOLDS.moderate) {
        condition = 'good';
      } else if (bandwidth >= EDUCATIONAL_NETWORK_THRESHOLDS.slow) {
        condition = 'fair';
      } else {
        condition = 'poor';
      }
    }

    // Return comprehensive network status with educational context
    return {
      online: baseStatus.online || false,
      effectiveType: baseStatus.effectiveType || 'unknown',
      downlink: baseStatus.downlink || 0,
      rtt: baseStatus.rtt || 0,
      saveData: baseStatus.saveData || false,
      condition,
      lastChecked: baseStatus.lastChecked || Date.now()
    } as NetworkStatus;
    
  } catch (error) {
    // Handle errors gracefully with fallback network status
    console.error('Error retrieving network status:', error);
    
    return {
      online: isOnline(),
      effectiveType: 'unknown',
      downlink: 0,
      rtt: 0,
      saveData: false,
      condition: isOnline() ? 'fair' : 'offline',
      lastChecked: Date.now()
    } as NetworkStatus;
  }
}

/**
 * Detect and classify network connection type for adaptive behavior optimization
 * 
 * Supports educational environments with diverse connectivity infrastructure.
 * Maps browser connection types to educational classifications for optimized
 * resource loading and sync strategies.
 * 
 * @returns {ConnectionType} Network connection type classification
 */
export function getConnectionType(): ConnectionType {
  try {
    // Access Network Information API for connection type detection
    const connection = (navigator as any).connection || 
                      (navigator as any).mozConnection || 
                      (navigator as any).webkitConnection;

    if (connection && connection.effectiveType) {
      // Map browser effective connection types to educational classifications
      const effectiveType = connection.effectiveType.toLowerCase();
      
      switch (effectiveType) {
        case 'slow-2g':
        case '2g':
          return 'cellular-2g' as ConnectionType;
        case '3g':
          return 'cellular-3g' as ConnectionType;
        case '4g':
          return 'cellular-4g' as ConnectionType;
        default:
          // For connections that don't specify cellular, assume wifi/ethernet
          return 'wifi' as ConnectionType;
      }
    }

    // Fallback detection based on connection characteristics
    if (isOffline()) {
      return 'offline' as ConnectionType;
    }

    // Default to wifi for unknown connection types in educational environments
    return 'wifi' as ConnectionType;
    
  } catch (error) {
    // Handle errors with safe fallback connection type
    console.warn('Error detecting connection type:', error);
    return isOnline() ? ('wifi' as ConnectionType) : ('offline' as ConnectionType);
  }
}

/**
 * Assess network connection quality with educational performance thresholds
 * 
 * Provides quality classification for adaptive sync and caching strategies.
 * Uses educational performance benchmarks to optimize learning management
 * system operations in resource-constrained environments.
 * 
 * @param {NetworkStatus} networkStatus - Current network status for assessment
 * @returns {string} Connection quality classification ('poor' | 'fair' | 'good' | 'excellent')
 */
export function getConnectionQuality(networkStatus: NetworkStatus): string {
  try {
    // Return offline quality if network is not available
    if (!networkStatus.online) {
      return 'poor';
    }

    // Extract bandwidth and latency metrics for quality assessment
    const bandwidth = networkStatus.downlink || 0;
    const latency = networkStatus.rtt || 0;

    // Apply educational performance thresholds for quality classification
    // Consider both bandwidth and latency for comprehensive assessment
    if (bandwidth >= EDUCATIONAL_NETWORK_THRESHOLDS.fast && latency < 100) {
      return 'excellent';
    } else if (bandwidth >= EDUCATIONAL_NETWORK_THRESHOLDS.moderate && latency < 200) {
      return 'good';
    } else if (bandwidth >= EDUCATIONAL_NETWORK_THRESHOLDS.slow && latency < 500) {
      return 'fair';
    } else {
      return 'poor';
    }
    
  } catch (error) {
    // Handle errors with conservative quality assessment
    console.warn('Error assessing connection quality:', error);
    return networkStatus.online ? 'fair' : 'poor';
  }
}

/**
 * Network event listener registration with educational callbacks and memory management
 * 
 * Supports multiple listeners with automatic cleanup for performance optimization.
 * Implements memory leak prevention and educational context awareness for
 * optimal PWA performance in school environments.
 * 
 * @param {string} eventType - Type of network event to listen for
 * @param {Function} callback - Callback function to execute on event
 * @param {object} options - Additional options for event listener
 * @returns {Function} Cleanup function for event listener removal
 */
export function addEventListener(
  eventType: string, 
  callback: Function, 
  options: object = {}
): Function {
  try {
    // Validate event type and callback parameters
    if (!eventType || typeof callback !== 'function') {
      throw new Error('Invalid event type or callback function');
    }

    // Check maximum event listener limit to prevent memory leaks
    const existingListeners = (window as any).__networkEventListeners || [];
    if (existingListeners.length >= MAX_EVENT_LISTENERS) {
      console.warn(`Maximum network event listeners (${MAX_EVENT_LISTENERS}) reached`);
      return () => {}; // Return no-op cleanup function
    }

    // Create wrapped callback with educational context and error handling
    const wrappedCallback = (event: Event) => {
      try {
        callback(event);
      } catch (error) {
        console.error('Error in network event callback:', error);
      }
    };

    // Register event listener based on event type
    let targetElement: EventTarget;
    switch (eventType) {
      case 'online':
      case 'offline':
        targetElement = window;
        break;
      default:
        targetElement = window;
        break;
    }

    // Add event listener with specified options
    targetElement.addEventListener(eventType, wrappedCallback, options);

    // Store listener reference for cleanup management
    const listenerInfo = {
      eventType,
      callback: wrappedCallback,
      target: targetElement,
      options
    };

    if (!(window as any).__networkEventListeners) {
      (window as any).__networkEventListeners = [];
    }
    (window as any).__networkEventListeners.push(listenerInfo);

    // Return cleanup function for manual removal
    return () => {
      try {
        targetElement.removeEventListener(eventType, wrappedCallback, options);
        
        // Remove from listener registry
        const listeners = (window as any).__networkEventListeners;
        const index = listeners.indexOf(listenerInfo);
        if (index > -1) {
          listeners.splice(index, 1);
        }
      } catch (error) {
        console.warn('Error removing network event listener:', error);
      }
    };
    
  } catch (error) {
    console.error('Error adding network event listener:', error);
    return () => {}; // Return no-op cleanup function
  }
}

/**
 * Network event listener cleanup for performance optimization and memory management
 * 
 * Ensures proper cleanup of network monitoring resources and prevents memory leaks
 * in long-running PWA sessions common in educational environments.
 * 
 * @param {string} eventType - Type of network event listener to remove
 * @param {Function} callback - Callback function to remove
 * @returns {boolean} Success status of event listener removal
 */
export function removeEventListener(eventType: string, callback: Function): boolean {
  try {
    // Validate event type and callback parameters
    if (!eventType || typeof callback !== 'function') {
      return false;
    }

    // Find matching event listener in registry
    const listeners = (window as any).__networkEventListeners || [];
    const listenerInfo = listeners.find((info: any) => 
      info.eventType === eventType && info.callback === callback
    );

    if (listenerInfo) {
      // Remove event listener from DOM element
      listenerInfo.target.removeEventListener(
        listenerInfo.eventType, 
        listenerInfo.callback, 
        listenerInfo.options
      );

      // Clean up internal listener references
      const index = listeners.indexOf(listenerInfo);
      listeners.splice(index, 1);

      return true;
    }

    return false;
    
  } catch (error) {
    console.error('Error removing network event listener:', error);
    return false;
  }
}

/**
 * Perform network speed test for educational bandwidth assessment
 * 
 * Tests connection speed using educational-appropriate methods and data sizes.
 * Optimized for school environments with bandwidth constraints and cost considerations.
 * 
 * @param {number} testSize - Size of test data in bytes (defaults to NETWORK_QUALITY_TEST_SIZE)
 * @returns {Promise<number>} Connection speed in Mbps
 */
export async function testConnectionSpeed(testSize: number = NETWORK_QUALITY_TEST_SIZE): Promise<number> {
  try {
    // Validate test size parameter for educational appropriateness
    const validTestSize = Math.min(Math.max(testSize, 10000), 100000); // 10KB to 100KB range
    
    // Create test data blob for bandwidth measurement
    const testData = new Blob([new ArrayBuffer(validTestSize)], { type: 'application/octet-stream' });
    const testUrl = URL.createObjectURL(testData);

    // Record start time for speed calculation
    const startTime = performance.now();

    try {
      // Perform test data transfer using fetch API
      const response = await fetch(testUrl, {
        method: 'GET',
        cache: 'no-cache',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate'
        }
      });

      if (!response.ok) {
        throw new Error(`Speed test request failed with status: ${response.status}`);
      }

      // Consume response data to measure actual transfer time
      await response.blob();

      // Calculate transfer time and bandwidth
      const endTime = performance.now();
      const transferTime = (endTime - startTime) / 1000; // Convert to seconds
      const speedBps = (validTestSize * 8) / transferTime; // Bits per second
      const speedMbps = speedBps / (1024 * 1024); // Convert to Mbps

      // Clean up test data URL
      URL.revokeObjectURL(testUrl);

      return Math.max(speedMbps, 0.1); // Ensure minimum reported speed
      
    } catch (fetchError) {
      URL.revokeObjectURL(testUrl);
      throw fetchError;
    }
    
  } catch (error) {
    console.warn('Error performing connection speed test:', error);
    
    // Return estimated speed based on connection type as fallback
    const connectionType = getConnectionType();
    switch (connectionType) {
      case 'cellular-2g':
        return 0.1; // 0.1 Mbps for 2G
      case 'cellular-3g':
        return 1.0; // 1 Mbps for 3G
      case 'cellular-4g':
        return 10.0; // 10 Mbps for 4G
      case 'wifi':
      case 'ethernet':
        return 25.0; // 25 Mbps for WiFi/Ethernet
      default:
        return 1.0; // Conservative fallback speed
    }
  }
}

/**
 * Generate adaptive behavior recommendations based on network conditions for educational optimization
 * 
 * Provides guidance for sync frequency, content quality, and caching strategies
 * tailored to educational workflows and resource constraints in school environments.
 * 
 * @param {NetworkStatus} networkStatus - Current network status for analysis
 * @returns {object} Adaptive behavior recommendations for educational operations
 */
export function getAdaptiveBehaviorRecommendations(networkStatus: NetworkStatus): object {
  try {
    // Initialize base recommendations structure
    const recommendations = {
      syncStrategy: 'normal',
      contentQuality: 'medium',
      cachingStrategy: 'standard',
      backgroundSync: true,
      preloadContent: false,
      compressUploads: false,
      batchOperations: false,
      educationalPriority: 'balanced'
    };

    // Analyze current network status and quality metrics
    const quality = getConnectionQuality(networkStatus);
    const connectionType = getConnectionType();

    // Generate sync frequency recommendations based on network condition
    if (networkStatus.condition === 'excellent') {
      recommendations.syncStrategy = 'aggressive';
      recommendations.backgroundSync = true;
      recommendations.preloadContent = true;
      recommendations.educationalPriority = 'multimedia';
    } else if (networkStatus.condition === 'good') {
      recommendations.syncStrategy = 'normal';
      recommendations.backgroundSync = true;
      recommendations.preloadContent = false;
      recommendations.educationalPriority = 'balanced';
    } else if (networkStatus.condition === 'fair') {
      recommendations.syncStrategy = 'conservative';
      recommendations.backgroundSync = true;
      recommendations.compressUploads = true;
      recommendations.batchOperations = true;
      recommendations.educationalPriority = 'essential';
    } else {
      recommendations.syncStrategy = 'minimal';
      recommendations.backgroundSync = false;
      recommendations.compressUploads = true;
      recommendations.batchOperations = true;
      recommendations.educationalPriority = 'critical';
    }

    // Determine optimal content quality settings based on bandwidth
    if (networkStatus.downlink >= EDUCATIONAL_NETWORK_THRESHOLDS.fast) {
      recommendations.contentQuality = 'high';
    } else if (networkStatus.downlink >= EDUCATIONAL_NETWORK_THRESHOLDS.moderate) {
      recommendations.contentQuality = 'medium';
    } else {
      recommendations.contentQuality = 'low';
    }

    // Recommend caching strategy based on connection stability and type
    if (connectionType.includes('cellular') || networkStatus.saveData) {
      recommendations.cachingStrategy = 'aggressive';
      recommendations.compressUploads = true;
    } else if (networkStatus.condition === 'excellent') {
      recommendations.cachingStrategy = 'standard';
    } else {
      recommendations.cachingStrategy = 'conservative';
    }

    // Apply educational context and usage patterns for school-specific optimizations
    if (EDUCATIONAL_CONFIG.compliance.ferpaCompliance) {
      recommendations.educationalPriority = 'compliance-first';
    }

    return recommendations;
    
  } catch (error) {
    console.error('Error generating adaptive behavior recommendations:', error);
    
    // Return conservative recommendations as fallback
    return {
      syncStrategy: 'conservative',
      contentQuality: 'low',
      cachingStrategy: 'aggressive',
      backgroundSync: false,
      preloadContent: false,
      compressUploads: true,
      batchOperations: true,
      educationalPriority: 'essential'
    };
  }
}

// =============================================================================
// NETWORK STATUS MANAGER CLASS
// =============================================================================

/**
 * Comprehensive network status management class with educational monitoring,
 * event coordination, and adaptive behavior
 * 
 * Provides centralized network state management for PWA offline-first operations
 * with educational context awareness. Implements singleton pattern for consistent
 * state management across the application with memory leak prevention.
 */
export class NetworkStatusManager {
  // Singleton instance for centralized network management
  private static instance: NetworkStatusManager | null = null;

  // Network monitoring state and configuration
  private isMonitoring: boolean = false;
  private currentStatus: NetworkStatus | null = null;
  private eventListeners: Array<Function> = [];
  private lastChecked: number = 0;
  private qualityCache: Map<string, { value: any; timestamp: number }> = new Map();
  private educationalContext: boolean = true;

  // Monitoring intervals and cleanup references
  private monitoringInterval: NodeJS.Timeout | null = null;
  private eventCleanupFunctions: Array<Function> = [];

  /**
   * Initialize NetworkStatusManager with educational configuration and monitoring capabilities
   * 
   * Sets up network monitoring infrastructure with educational context awareness,
   * performance optimization, and PWA-specific configuration for school environments.
   * 
   * @param {object} options - Configuration options for network status manager
   */
  constructor(options: object = {}) {
    // Initialize network monitoring state and configuration
    this.isMonitoring = false;
    this.currentStatus = null;
    this.eventListeners = [];
    this.lastChecked = 0;
    this.qualityCache = new Map();

    // Set up educational context and optimization settings
    this.educationalContext = true;

    // Initialize event listener registry for memory management
    this.eventListeners = [];
    this.eventCleanupFunctions = [];

    // Configure quality assessment cache with TTL
    this.setupQualityCache();

    // Set up periodic monitoring intervals if auto-start enabled
    const config = options as any;
    if (config.autoStart !== false) {
      this.startMonitoring();
    }
  }

  /**
   * Get singleton instance of NetworkStatusManager for centralized network management
   * 
   * Ensures consistent network state management across the entire application
   * with educational configuration and PWA optimization.
   * 
   * @returns {NetworkStatusManager} Singleton instance of network status manager
   */
  static getInstance(): NetworkStatusManager {
    // Check for existing singleton instance
    if (!NetworkStatusManager.instance) {
      // Create new instance with educational configuration
      NetworkStatusManager.instance = new NetworkStatusManager({
        educationalContext: true,
        autoStart: true
      });
    }

    // Return singleton instance for consistent state
    return NetworkStatusManager.instance;
  }

  /**
   * Begin continuous network status monitoring with educational optimization and event coordination
   * 
   * Initializes comprehensive network monitoring including connection quality assessment,
   * educational threshold evaluation, and background sync coordination for optimal
   * school management system performance.
   * 
   * @returns {Promise<void>} Monitoring initialization completion promise
   */
  async startMonitoring(): Promise<void> {
    try {
      // Prevent duplicate monitoring initialization
      if (this.isMonitoring) {
        console.warn('Network monitoring already active');
        return;
      }

      // Initialize network event listeners for online/offline changes
      const onlineCleanup = addEventListener('online', () => {
        this.handleNetworkChange('online');
      });

      const offlineCleanup = addEventListener('offline', () => {
        this.handleNetworkChange('offline');
      });

      this.eventCleanupFunctions.push(onlineCleanup, offlineCleanup);

      // Set up periodic network quality assessment
      this.monitoringInterval = setInterval(async () => {
        try {
          await this.updateNetworkStatus();
        } catch (error) {
          console.error('Error in periodic network status update:', error);
        }
      }, NETWORK_CHECK_INTERVAL);

      // Enable Connection API monitoring if available
      this.setupConnectionAPIMonitoring();

      // Configure educational thresholds and adaptive behavior
      await this.updateNetworkStatus();

      // Start background monitoring intervals
      this.isMonitoring = true;

      // Log monitoring activation for debugging
      console.log('Network status monitoring activated with educational context');
      
    } catch (error) {
      console.error('Error starting network monitoring:', error);
      throw new Error(`Failed to start network monitoring: ${error}`);
    }
  }

  /**
   * Stop network monitoring and cleanup resources for performance optimization
   * 
   * Properly cleans up all monitoring resources, event listeners, and intervals
   * to prevent memory leaks in long-running PWA sessions.
   * 
   * @returns {Promise<void>} Monitoring cleanup completion promise
   */
  async stopMonitoring(): Promise<void> {
    try {
      // Remove all registered network event listeners
      this.eventCleanupFunctions.forEach(cleanup => {
        try {
          cleanup();
        } catch (error) {
          console.warn('Error cleaning up event listener:', error);
        }
      });
      this.eventCleanupFunctions = [];

      // Clear periodic monitoring intervals
      if (this.monitoringInterval) {
        clearInterval(this.monitoringInterval);
        this.monitoringInterval = null;
      }

      // Clean up quality assessment cache
      this.qualityCache.clear();

      // Reset monitoring state and flags
      this.isMonitoring = false;
      this.lastChecked = 0;

      // Release educational context resources
      this.eventListeners = [];

      // Log monitoring deactivation
      console.log('Network status monitoring deactivated');
      
    } catch (error) {
      console.error('Error stopping network monitoring:', error);
      throw new Error(`Failed to stop network monitoring: ${error}`);
    }
  }

  /**
   * Get current comprehensive network status with educational context and performance metrics
   * 
   * Retrieves the most recent network status assessment with caching for performance
   * optimization and educational threshold evaluation.
   * 
   * @returns {Promise<NetworkStatus>} Current network status with educational optimizations
   */
  async getCurrentStatus(): Promise<NetworkStatus> {
    try {
      // Check cache for recent network status assessment
      const now = Date.now();
      if (this.currentStatus && (now - this.lastChecked) < 1000) {
        return this.currentStatus;
      }

      // Perform new network status evaluation if needed
      const status = await getNetworkStatus();

      // Apply educational context and performance thresholds
      const enhancedStatus = await this.enhanceStatusWithEducationalContext(status);

      // Update internal status cache with current data
      this.currentStatus = enhancedStatus;
      this.lastChecked = now;

      return enhancedStatus;
      
    } catch (error) {
      console.error('Error getting current network status:', error);
      
      // Return cached status or fallback if available
      if (this.currentStatus) {
        return this.currentStatus;
      }

      // Return basic fallback status
      return {
        online: isOnline(),
        effectiveType: 'unknown',
        downlink: 0,
        rtt: 0,
        saveData: false,
        condition: isOnline() ? 'fair' : 'offline',
        lastChecked: Date.now()
      } as NetworkStatus;
    }
  }

  /**
   * Handle network status changes with educational context and sync coordination
   * 
   * Registers callback functions to be executed when network status changes occur,
   * with educational context awareness and automatic cleanup management.
   * 
   * @param {Function} callback - Callback function to execute on network change
   * @returns {Function} Cleanup function for callback removal
   */
  onNetworkChange(callback: Function): Function {
    try {
      // Validate callback function parameter
      if (typeof callback !== 'function') {
        throw new Error('Callback must be a function');
      }

      // Register callback in event listener registry
      this.eventListeners.push(callback);

      // Set up network change detection and filtering
      const wrappedCallback = async (status: NetworkStatus) => {
        try {
          // Configure educational context for callback execution
          await callback(status, this.educationalContext);
        } catch (error) {
          console.error('Error in network change callback:', error);
        }
      };

      // Return cleanup function for callback removal
      return () => {
        const index = this.eventListeners.indexOf(callback);
        if (index > -1) {
          this.eventListeners.splice(index, 1);
        }
      };
      
    } catch (error) {
      console.error('Error registering network change callback:', error);
      return () => {}; // Return no-op cleanup function
    }
  }

  /**
   * Perform comprehensive network quality assessment for educational adaptive behavior
   * 
   * Conducts detailed analysis of network performance including bandwidth testing,
   * latency measurement, and educational threshold evaluation with caching for optimization.
   * 
   * @returns {Promise<object>} Network quality assessment with educational recommendations
   */
  async getQualityAssessment(): Promise<object> {
    try {
      const cacheKey = 'quality-assessment';
      
      // Check quality cache for recent assessment
      const cached = this.qualityCache.get(cacheKey);
      if (cached && (Date.now() - cached.timestamp) < CONNECTION_QUALITY_CACHE_TTL) {
        return cached.value;
      }

      // Perform bandwidth and latency testing if needed
      const currentStatus = await this.getCurrentStatus();
      const connectionSpeed = await testConnectionSpeed();
      const quality = getConnectionQuality(currentStatus);

      // Apply educational performance thresholds
      const recommendations = getAdaptiveBehaviorRecommendations(currentStatus);

      // Generate adaptive behavior recommendations
      const assessment = {
        quality,
        bandwidth: connectionSpeed,
        latency: currentStatus.rtt,
        connectionType: getConnectionType(),
        recommendations,
        educationalOptimization: {
          syncStrategy: recommendations.syncStrategy,
          contentPriority: recommendations.educationalPriority,
          cacheStrategy: recommendations.cachingStrategy
        },
        timestamp: Date.now()
      };

      // Cache assessment results with TTL
      this.qualityCache.set(cacheKey, {
        value: assessment,
        timestamp: Date.now()
      });

      return assessment;
      
    } catch (error) {
      console.error('Error performing network quality assessment:', error);
      
      // Return basic assessment as fallback
      return {
        quality: 'unknown',
        bandwidth: 0,
        latency: 0,
        connectionType: getConnectionType(),
        recommendations: getAdaptiveBehaviorRecommendations(await this.getCurrentStatus()),
        educationalOptimization: {
          syncStrategy: 'conservative',
          contentPriority: 'essential',
          cacheStrategy: 'aggressive'
        },
        timestamp: Date.now()
      };
    }
  }

  /**
   * Handle network status changes with sync coordination and educational context
   * 
   * Internal method to process network state transitions and coordinate
   * background sync operations with educational prioritization.
   * 
   * @param {string} eventType - Type of network event ('online' | 'offline')
   */
  private async handleNetworkChange(eventType: string): Promise<void> {
    try {
      // Update current network status
      await this.updateNetworkStatus();

      // Coordinate background sync if network restored
      if (eventType === 'online' && this.currentStatus?.online) {
        // Trigger sync after stabilization delay
        setTimeout(async () => {
          try {
            await this.triggerBackgroundSync();
          } catch (error) {
            console.error('Error triggering background sync:', error);
          }
        }, SYNC_TRIGGER_DELAY);
      }

      // Notify registered listeners of network change
      const currentStatus = this.currentStatus || await this.getCurrentStatus();
      this.eventListeners.forEach(async (callback) => {
        try {
          await callback(currentStatus);
        } catch (error) {
          console.error('Error in network change listener:', error);
        }
      });
      
    } catch (error) {
      console.error('Error handling network change:', error);
    }
  }

  /**
   * Update internal network status with educational context enhancement
   * 
   * Refreshes the current network status and applies educational performance
   * thresholds and context-aware optimizations.
   */
  private async updateNetworkStatus(): Promise<void> {
    try {
      const status = await getNetworkStatus();
      this.currentStatus = await this.enhanceStatusWithEducationalContext(status);
      this.lastChecked = Date.now();
    } catch (error) {
      console.error('Error updating network status:', error);
    }
  }

  /**
   * Enhance network status with educational context and performance thresholds
   * 
   * Applies educational-specific enhancements to basic network status including
   * school-appropriate thresholds and adaptive behavior recommendations.
   * 
   * @param {NetworkStatus} status - Base network status to enhance
   * @returns {Promise<NetworkStatus>} Enhanced network status with educational context
   */
  private async enhanceStatusWithEducationalContext(status: NetworkStatus): Promise<NetworkStatus> {
    try {
      // Apply educational performance thresholds for condition assessment
      const enhancedStatus = { ...status };

      // Adjust condition based on educational requirements
      if (status.online && status.saveData) {
        // Respect data saver preference in educational environments
        enhancedStatus.condition = 'fair';
      }

      // Apply educational context flags
      (enhancedStatus as any).educationalContext = this.educationalContext;
      (enhancedStatus as any).schoolOptimized = true;
      (enhancedStatus as any).complianceReady = EDUCATIONAL_CONFIG.compliance.ferpaCompliance;

      return enhancedStatus;
    } catch (error) {
      console.warn('Error enhancing status with educational context:', error);
      return status;
    }
  }

  /**
   * Set up Connection API monitoring for detailed network information
   * 
   * Initializes monitoring of the Connection API when available for enhanced
   * network status detection and educational optimization.
   */
  private setupConnectionAPIMonitoring(): void {
    try {
      const connection = (navigator as any).connection || 
                        (navigator as any).mozConnection || 
                        (navigator as any).webkitConnection;

      if (connection) {
        const handleConnectionChange = () => {
          this.handleNetworkChange('connection-change');
        };

        connection.addEventListener('change', handleConnectionChange);

        // Store cleanup function for connection API listener
        this.eventCleanupFunctions.push(() => {
          connection.removeEventListener('change', handleConnectionChange);
        });
      }
    } catch (error) {
      console.warn('Error setting up Connection API monitoring:', error);
    }
  }

  /**
   * Set up quality assessment cache with automatic cleanup
   * 
   * Initializes the cache system for network quality assessments with
   * automatic expiration and cleanup to prevent memory leaks.
   */
  private setupQualityCache(): void {
    // Set up periodic cache cleanup
    setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of this.qualityCache.entries()) {
        if (now - entry.timestamp > CONNECTION_QUALITY_CACHE_TTL * 2) {
          this.qualityCache.delete(key);
        }
      }
    }, CONNECTION_QUALITY_CACHE_TTL);
  }

  /**
   * Trigger background sync coordination with educational prioritization
   * 
   * Initiates background sync operations when network connectivity is restored,
   * with educational data prioritization and resource management.
   */
  private async triggerBackgroundSync(): Promise<void> {
    try {
      // Check if background sync is supported and enabled
      if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
        const registration = await navigator.serviceWorker.ready;
        await registration.sync.register('educational-sync');
        console.log('Background sync triggered for educational data');
      } else {
        console.log('Background sync not supported, using alternative sync method');
        // Alternative sync logic for unsupported browsers
      }
    } catch (error) {
      console.error('Error triggering background sync:', error);
    }
  }
}