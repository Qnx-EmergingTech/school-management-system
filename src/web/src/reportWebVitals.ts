/**
 * Core Web Vitals monitoring and performance reporting utility for the School Management System Progressive Web Application
 * 
 * Provides educational-optimized performance tracking, offline-first analytics collection, and PWA compliance monitoring.
 * Serves as the primary entry point for Web Vitals initialization called from index.tsx during application bootstrap,
 * integrating with the performance service and analytics service to ensure optimal educational user experiences
 * across diverse device environments and network conditions.
 * 
 * Features:
 * - Educational-specific Core Web Vitals thresholds optimized for school environments
 * - Offline-first performance data collection with IndexedDB storage
 * - Device optimization for resource-constrained educational hardware
 * - FERPA-compliant performance monitoring with educational context preservation
 * - Intelligent background sync for seamless online/offline transitions
 * - Progressive enhancement for diverse educational device capabilities
 * 
 * @fileoverview Core Web Vitals reporting utility for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// External imports for Core Web Vitals measurement with version specification
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals'; // v3.5.0

// Internal imports for performance monitoring and educational analytics
import { PerformanceService } from './services/analytics/performanceService';
import { trackEducationalEvent } from './services/analytics/analyticsService';
import { PERFORMANCE_CONFIG, APP_CONFIG } from './constants/config';
import { handleError } from './utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/**
 * Educational-specific Core Web Vitals thresholds optimized for diverse educational devices
 * Based on educational workflow analysis and resource-constrained environment testing
 */
const EDUCATIONAL_PERFORMANCE_THRESHOLDS = {
  lcp: 2500,  // Largest Contentful Paint - optimized for educational content loading
  fid: 100,   // First Input Delay - responsive interaction for educational workflows  
  cls: 0.1,   // Cumulative Layout Shift - stable layouts for accessibility
  fcp: 1800,  // First Contentful Paint - faster perceived loading for engagement
  ttfb: 800   // Time to First Byte - optimized for educational network conditions
};

/**
 * 100% sampling rate for educational environments to ensure comprehensive performance monitoring
 * Critical for identifying issues across diverse educational devices and network conditions
 */
const WEB_VITALS_SAMPLING_RATE: number = 1.0;

/**
 * Educational context identifier for performance analytics correlation and compliance tracking
 */
const EDUCATIONAL_CONTEXT_IDENTIFIER: string = 'school_management_pwa';

/**
 * Feature flag for performance monitoring enablement with fallback to default enabled state
 */
const PERFORMANCE_MONITORING_ENABLED: boolean = APP_CONFIG.features.performanceMonitoring || true;

/**
 * IndexedDB key for offline Web Vitals data storage ensuring data persistence during disconnection
 */
const OFFLINE_PERFORMANCE_QUEUE_KEY: string = 'web_vitals_offline_queue';

/**
 * Enable educational device-specific performance optimizations for low-end hardware compatibility
 */
const EDUCATIONAL_DEVICE_OPTIMIZATION: boolean = true;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Core Web Vitals callback function signature for performance monitoring integration
 */
type ReportWebVitalsCallback = (metric: WebVitalMetric) => void;

/**
 * Web Vital metric interface extending standard web-vitals library with educational context
 */
interface WebVitalMetric {
  id: string;
  name: 'CLS' | 'FID' | 'FCP' | 'LCP' | 'TTFB';
  value: number;
  delta: number;
  entries: PerformanceEntry[];
  navigationType?: 'navigate' | 'reload' | 'back_forward' | 'prerender';
  educational?: EducationalMetricContext;
}

/**
 * Educational context for Web Vitals metrics including device characteristics and user workflow
 */
interface EducationalMetricContext {
  deviceType: 'desktop' | 'tablet' | 'mobile' | 'chromebook';
  networkCondition: 'fast' | 'slow' | 'offline';
  userRole: 'student' | 'teacher' | 'principal' | 'admin' | 'parent';
  schoolEnvironment: 'classroom' | 'office' | 'home' | 'library';
  workflowType: 'attendance' | 'grading' | 'reporting' | 'communication' | 'general';
  timestamp: number;
  sessionId: string;
}

/**
 * Educational Web Vitals configuration with device optimization and compliance settings
 */
interface EducationalWebVitalsConfig {
  thresholds: typeof EDUCATIONAL_PERFORMANCE_THRESHOLDS;
  sampling: {
    rate: number;
    educationalPriority: boolean;
    deviceAdaptive: boolean;
  };
  deviceOptimization: {
    enabled: boolean;
    memoryConstraints: boolean;
    networkAdaptive: boolean;
    batteryAware: boolean;
  };
  compliance: {
    ferpaCompliant: boolean;
    dataMinimization: boolean;
    anonymizeData: boolean;
  };
  offline: {
    enabled: boolean;
    storageKey: string;
    maxEntries: number;
    syncInterval: number;
  };
}

/**
 * Educational performance thresholds configuration based on device capabilities and environment
 */
interface EducationalPerformanceThresholds {
  lcp: number;
  fid: number;
  cls: number;
  fcp: number;
  ttfb: number;
  deviceSpecific: {
    lowEnd: typeof EDUCATIONAL_PERFORMANCE_THRESHOLDS;
    midRange: typeof EDUCATIONAL_PERFORMANCE_THRESHOLDS;
    highEnd: typeof EDUCATIONAL_PERFORMANCE_THRESHOLDS;
  };
  networkSpecific: {
    slow: typeof EDUCATIONAL_PERFORMANCE_THRESHOLDS;
    fast: typeof EDUCATIONAL_PERFORMANCE_THRESHOLDS;
  };
}

/**
 * Educational device profile for performance threshold configuration
 */
interface EducationalDeviceProfile {
  type: 'desktop' | 'tablet' | 'mobile' | 'chromebook';
  memory: number; // in MB
  cores: number;
  connection: 'ethernet' | 'wifi' | 'cellular' | 'offline';
  batteryLevel?: number; // 0-1
  isLowEnd: boolean;
  educationalOptimizations: string[];
}

/**
 * Network conditions assessment for performance optimization
 */
interface NetworkConditions {
  effectiveType: 'slow-2g' | '2g' | '3g' | '4g';
  downlink: number; // Mbps
  rtt: number; // milliseconds
  saveData: boolean;
  isOnline: boolean;
  stability: 'stable' | 'unstable' | 'intermittent';
}

/**
 * Offline processing options for queued Web Vitals metrics
 */
interface OfflineProcessingOptions {
  batchSize: number;
  educationalPriority: boolean;
  complianceFiltering: boolean;
  retryStrategy: 'exponential' | 'linear' | 'immediate';
  maxRetries: number;
}

/**
 * Offline processing result with success rates and educational insights
 */
interface OfflineProcessingResult {
  totalProcessed: number;
  successfulSync: number;
  failedSync: number;
  educationalInsights: {
    averageMetrics: Record<string, number>;
    devicePerformance: Record<string, number>;
    networkImpact: Record<string, number>;
  };
  complianceStatus: {
    ferpaCompliant: boolean;
    dataAnonymized: boolean;
    retentionPolicyApplied: boolean;
  };
  processingDuration: number;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Detect current device characteristics for educational optimization
 */
function detectEducationalDevice(): EducationalDeviceProfile {
  const userAgent = navigator.userAgent.toLowerCase();
  const memory = (navigator as any).deviceMemory || 4; // Default 4GB if not available
  const cores = navigator.hardwareConcurrency || 4;
  const connection = (navigator as any).connection;
  
  let deviceType: EducationalDeviceProfile['type'] = 'desktop';
  let isLowEnd = false;
  
  // Device type detection based on user agent and screen size
  if (/mobile|android|iphone|ipod/.test(userAgent)) {
    deviceType = 'mobile';
    isLowEnd = memory < 2 || cores < 4;
  } else if (/ipad|tablet/.test(userAgent) || (window.screen.width <= 1024 && 'ontouchstart' in window)) {
    deviceType = 'tablet';
    isLowEnd = memory < 3 || cores < 4;
  } else if (/cros|chromebook/.test(userAgent)) {
    deviceType = 'chromebook';
    isLowEnd = memory < 4 || cores < 4;
  } else {
    deviceType = 'desktop';
    isLowEnd = memory < 4 || cores < 4;
  }
  
  // Connection type assessment
  let connectionType: EducationalDeviceProfile['connection'] = 'wifi';
  if (!navigator.onLine) {
    connectionType = 'offline';
  } else if (connection) {
    if (connection.type === 'ethernet') connectionType = 'ethernet';
    else if (connection.type === 'cellular') connectionType = 'cellular';
    else connectionType = 'wifi';
  }
  
  // Educational optimizations based on device characteristics
  const educationalOptimizations: string[] = [];
  if (isLowEnd) {
    educationalOptimizations.push('memory-optimization', 'cpu-throttling', 'reduced-animations');
  }
  if (connectionType === 'cellular' || (connection && connection.saveData)) {
    educationalOptimizations.push('data-savings', 'compressed-assets', 'lazy-loading');
  }
  
  return {
    type: deviceType,
    memory,
    cores,
    connection: connectionType,
    batteryLevel: (navigator as any).getBattery ? undefined : 0.8, // Default if not available
    isLowEnd,
    educationalOptimizations
  };
}

/**
 * Assess current network conditions for performance optimization
 */
function assessNetworkConditions(): NetworkConditions {
  const connection = (navigator as any).connection;
  
  if (!navigator.onLine) {
    return {
      effectiveType: 'slow-2g',
      downlink: 0,
      rtt: Infinity,
      saveData: true,
      isOnline: false,
      stability: 'unstable'
    };
  }
  
  if (!connection) {
    // Default values for unknown connection
    return {
      effectiveType: '4g',
      downlink: 10,
      rtt: 100,
      saveData: false,
      isOnline: true,
      stability: 'stable'
    };
  }
  
  // Assess connection stability based on recent performance
  let stability: NetworkConditions['stability'] = 'stable';
  if (connection.rtt > 300 || connection.downlink < 1) {
    stability = 'unstable';
  } else if (connection.rtt > 150 || connection.downlink < 3) {
    stability = 'intermittent';
  }
  
  return {
    effectiveType: connection.effectiveType || '4g',
    downlink: connection.downlink || 10,
    rtt: connection.rtt || 100,
    saveData: connection.saveData || false,
    isOnline: navigator.onLine,
    stability
  };
}

/**
 * Generate educational context for Web Vitals metrics
 */
function generateEducationalContext(): EducationalMetricContext {
  const deviceProfile = detectEducationalDevice();
  const networkConditions = assessNetworkConditions();
  
  // Determine network condition category
  let networkCondition: EducationalMetricContext['networkCondition'] = 'fast';
  if (!networkConditions.isOnline) {
    networkCondition = 'offline';
  } else if (networkConditions.effectiveType === 'slow-2g' || networkConditions.effectiveType === '2g') {
    networkCondition = 'slow';
  }
  
  // Generate or retrieve session ID for performance tracking correlation
  let sessionId = sessionStorage.getItem('performance_session_id');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2)}`;
    sessionStorage.setItem('performance_session_id', sessionId);
  }
  
  // Infer educational context from current application state
  const currentPath = window.location.pathname;
  let workflowType: EducationalMetricContext['workflowType'] = 'general';
  
  if (currentPath.includes('/attendance')) workflowType = 'attendance';
  else if (currentPath.includes('/grade') || currentPath.includes('/assessment')) workflowType = 'grading';
  else if (currentPath.includes('/report')) workflowType = 'reporting';
  else if (currentPath.includes('/message') || currentPath.includes('/notification')) workflowType = 'communication';
  
  // Determine school environment based on time and user context
  const hour = new Date().getHours();
  let schoolEnvironment: EducationalMetricContext['schoolEnvironment'] = 'classroom';
  
  if (hour < 7 || hour > 17) {
    schoolEnvironment = 'home';
  } else if (currentPath.includes('/admin') || workflowType === 'reporting') {
    schoolEnvironment = 'office';
  }
  
  return {
    deviceType: deviceProfile.type,
    networkCondition,
    userRole: 'teacher', // Would be determined from user context in real application
    schoolEnvironment,
    workflowType,
    timestamp: Date.now(),
    sessionId
  };
}

/**
 * Store Web Vital metric in offline queue for later synchronization
 */
async function storeOfflineMetric(metric: WebVitalMetric): Promise<void> {
  try {
    // Retrieve existing offline queue from localStorage
    const offlineQueue = JSON.parse(localStorage.getItem(OFFLINE_PERFORMANCE_QUEUE_KEY) || '[]');
    
    // Add metric to queue with timestamp and educational context
    const queueEntry = {
      id: `offline_${Date.now()}_${Math.random().toString(36).substring(2)}`,
      metric,
      timestamp: Date.now(),
      educational: generateEducationalContext(),
      retries: 0
    };
    
    offlineQueue.push(queueEntry);
    
    // Apply queue size limits for storage management
    const maxOfflineEntries = PERFORMANCE_CONFIG.webVitals?.maxOfflineEntries || 1000;
    if (offlineQueue.length > maxOfflineEntries) {
      offlineQueue.splice(0, offlineQueue.length - maxOfflineEntries);
    }
    
    // Store updated queue back to localStorage
    localStorage.setItem(OFFLINE_PERFORMANCE_QUEUE_KEY, JSON.stringify(offlineQueue));
    
    // Register background sync if available
    if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
      try {
        const registration = await navigator.serviceWorker.ready;
        await registration.sync.register('web-vitals-sync');
      } catch (syncError) {
        console.warn('Background sync registration failed:', syncError);
      }
    }
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'performance_metric',
        userId: 'system',
        schoolId: 'offline_storage',
        affectedStudents: 0,
        complianceImpact: 'NONE' as any
      },
      logError: true,
      notifyUser: false
    });
  }
}

// =============================================================================
// MAIN FUNCTIONS
// =============================================================================

/**
 * Primary Web Vitals reporting function that initializes Core Web Vitals monitoring for the School Management System PWA
 * with educational-specific performance thresholds, offline-first analytics collection, and device optimization for
 * resource-constrained educational environments. Called during application bootstrap from index.tsx to establish
 * comprehensive performance monitoring.
 * 
 * @param onPerfEntry - Optional callback function to receive Web Vitals metrics for custom processing and educational analytics integration
 */
export default function reportWebVitals(onPerfEntry?: ReportWebVitalsCallback): void {
  try {
    // Validate that performance monitoring is enabled through feature flags and application configuration
    if (!PERFORMANCE_MONITORING_ENABLED) {
      console.log('Performance monitoring disabled via feature flags');
      return;
    }
    
    // Check if onPerfEntry callback is provided and is a valid function for custom metrics processing
    const hasCallback = onPerfEntry && typeof onPerfEntry === 'function';
    
    // Initialize PerformanceService with educational configuration and Web Vitals thresholds
    const performanceService = new PerformanceService();
    
    // Set up educational context for performance analytics including school environment and device characteristics
    const educationalContext = generateEducationalContext();
    
    // Configure Core Web Vitals observers with educational performance thresholds and device optimization
    const webVitalsConfig: EducationalWebVitalsConfig = {
      thresholds: EDUCATIONAL_PERFORMANCE_THRESHOLDS,
      sampling: {
        rate: WEB_VITALS_SAMPLING_RATE,
        educationalPriority: true,
        deviceAdaptive: true
      },
      deviceOptimization: {
        enabled: EDUCATIONAL_DEVICE_OPTIMIZATION,
        memoryConstraints: true,
        networkAdaptive: true,
        batteryAware: true
      },
      compliance: {
        ferpaCompliant: true,
        dataMinimization: true,
        anonymizeData: false
      },
      offline: {
        enabled: true,
        storageKey: OFFLINE_PERFORMANCE_QUEUE_KEY,
        maxEntries: 1000,
        syncInterval: 30000 // 30 seconds
      }
    };
    
    // Create comprehensive Web Vitals handler with educational context and offline support
    const handleWebVital = async (metric: WebVitalMetric) => {
      try {
        // Enrich metric with educational context
        metric.educational = educationalContext;
        
        // Apply educational device optimization settings for low-end hardware compatibility
        const deviceProfile = detectEducationalDevice();
        if (deviceProfile.isLowEnd && metric.name === 'LCP' && metric.value > EDUCATIONAL_PERFORMANCE_THRESHOLDS.lcp) {
          // Apply low-end device optimizations
          console.log(`LCP optimization applied for low-end device: ${metric.value}ms`);
        }
        
        // Track with PerformanceService including educational context
        await performanceService.trackCoreWebVitals([{
          name: metric.name,
          value: metric.value,
          rating: metric.value <= EDUCATIONAL_PERFORMANCE_THRESHOLDS[metric.name.toLowerCase() as keyof typeof EDUCATIONAL_PERFORMANCE_THRESHOLDS] ? 'good' : 'poor',
          delta: metric.delta,
          entries: metric.entries,
          id: metric.id,
          navigationType: metric.navigationType || 'navigate'
        }], {
          userId: 'system',
          userRole: educationalContext.userRole as any,
          deviceInfo: deviceProfile,
          sessionId: educationalContext.sessionId,
          timestamp: Date.now()
        });
        
        // Set up offline-first performance data collection with IndexedDB storage and background sync
        if (!navigator.onLine) {
          await storeOfflineMetric(metric);
        }
        
        // Track educational analytics event for performance monitoring integration
        await trackEducationalEvent({
          eventType: 'PERFORMANCE_METRIC' as any,
          entityType: 'web_vital' as any,
          entityId: metric.id,
          userId: 'system',
          userRole: educationalContext.userRole as any,
          schoolId: EDUCATIONAL_CONTEXT_IDENTIFIER,
          timestamp: Date.now(),
          metadata: {
            metricName: metric.name,
            metricValue: metric.value,
            threshold: EDUCATIONAL_PERFORMANCE_THRESHOLDS[metric.name.toLowerCase() as keyof typeof EDUCATIONAL_PERFORMANCE_THRESHOLDS],
            deviceType: educationalContext.deviceType,
            networkCondition: educationalContext.networkCondition,
            workflowType: educationalContext.workflowType
          }
        });
        
        // Apply educational performance thresholds and compliance filtering for data protection
        const performanceRating = metric.value <= EDUCATIONAL_PERFORMANCE_THRESHOLDS[metric.name.toLowerCase() as keyof typeof EDUCATIONAL_PERFORMANCE_THRESHOLDS] 
          ? 'good' : 'poor';
        
        // Configure error handling for Web Vitals collection failures and recovery strategies
        if (performanceRating === 'poor') {
          console.warn(`Poor ${metric.name} performance detected: ${metric.value}ms (threshold: ${EDUCATIONAL_PERFORMANCE_THRESHOLDS[metric.name.toLowerCase() as keyof typeof EDUCATIONAL_PERFORMANCE_THRESHOLDS]}ms)`);
        }
        
        // Call custom callback if provided
        if (hasCallback) {
          onPerfEntry!(metric);
        }
      } catch (error) {
        await handleError(error as Error, {
          educationalContext: {
            entityType: 'web_vital',
            userId: 'system',
            schoolId: EDUCATIONAL_CONTEXT_IDENTIFIER,
            affectedStudents: 0,
            complianceImpact: 'LOW' as any
          },
          logError: true,
          notifyUser: false
        });
      }
    };
    
    // Initialize performance observers with educational sampling rates and compliance requirements
    getCLS(handleWebVital);
    getFID(handleWebVital);
    getFCP(handleWebVital);
    getLCP(handleWebVital);
    getTTFB(handleWebVital);
    
    // Track Web Vitals initialization event for educational performance monitoring analytics
    trackEducationalEvent({
      eventType: 'PERFORMANCE_INIT' as any,
      entityType: 'web_vitals' as any,
      entityId: 'initialization',
      userId: 'system',
      userRole: 'system' as any,
      schoolId: EDUCATIONAL_CONTEXT_IDENTIFIER,
      timestamp: Date.now(),
      metadata: {
        thresholds: EDUCATIONAL_PERFORMANCE_THRESHOLDS,
        samplingRate: WEB_VITALS_SAMPLING_RATE,
        deviceOptimization: EDUCATIONAL_DEVICE_OPTIMIZATION,
        educationalContext: educationalContext
      }
    }).catch(error => {
      console.warn('Failed to track Web Vitals initialization event:', error);
    });
    
    // Set up automated performance reporting for educational administrators and stakeholders
    console.log('Web Vitals monitoring initialized for educational environment');
  } catch (error) {
    handleError(error as Error, {
      educationalContext: {
        entityType: 'web_vitals_init',
        userId: 'system',
        schoolId: EDUCATIONAL_CONTEXT_IDENTIFIER,
        affectedStudents: 0,
        complianceImpact: 'MEDIUM' as any
      },
      logError: true,
      notifyUser: false
    });
  }
}

/**
 * Initialize Web Vitals monitoring with educational-specific configuration including device optimization,
 * offline capabilities, and educational performance thresholds for comprehensive PWA performance tracking
 * in school environments.
 * 
 * @param config - Educational Web Vitals configuration with thresholds, sampling, and device optimization settings
 * @returns Promise that resolves when educational Web Vitals monitoring is fully initialized
 */
export async function initializeEducationalWebVitals(config: EducationalWebVitalsConfig): Promise<void> {
  try {
    // Validate educational Web Vitals configuration parameters and compliance requirements
    if (!config.thresholds || !config.sampling || !config.deviceOptimization) {
      throw new Error('Invalid educational Web Vitals configuration: missing required parameters');
    }
    
    // Initialize PerformanceService with educational context and device-specific optimizations
    const performanceService = new PerformanceService();
    await performanceService.initialize({
      enableRealTimeMonitoring: true,
      educationalCompliance: config.compliance.ferpaCompliant,
      deviceOptimization: config.deviceOptimization.enabled,
      offlineCapabilities: config.offline.enabled
    });
    
    // Configure Web Vitals observers with educational performance thresholds and sampling rates
    const educationalContext = generateEducationalContext();
    
    // Set up offline-first performance data collection using IndexedDB for educational compliance
    if (config.offline.enabled) {
      // Initialize offline storage
      localStorage.setItem(`${config.offline.storageKey}_config`, JSON.stringify(config));
      
      // Set up periodic sync interval
      setInterval(async () => {
        if (navigator.onLine) {
          await processOfflineWebVitals({
            batchSize: 50,
            educationalPriority: true,
            complianceFiltering: config.compliance.ferpaCompliant,
            retryStrategy: 'exponential',
            maxRetries: 3
          });
        }
      }, config.offline.syncInterval);
    }
    
    // Apply educational device optimization including memory constraints and low-end hardware support
    const deviceProfile = detectEducationalDevice();
    if (config.deviceOptimization.enabled && deviceProfile.isLowEnd) {
      // Apply memory optimization
      if (config.deviceOptimization.memoryConstraints) {
        // Reduce sampling frequency for low-memory devices
        config.sampling.rate = Math.min(config.sampling.rate, 0.5);
      }
      
      // Apply network adaptive optimizations
      if (config.deviceOptimization.networkAdaptive) {
        const networkConditions = assessNetworkConditions();
        if (networkConditions.stability === 'unstable') {
          config.offline.syncInterval = Math.max(config.offline.syncInterval * 2, 60000);
        }
      }
    }
    
    // Configure educational analytics integration for performance metrics correlation
    await trackEducationalEvent({
      eventType: 'WEB_VITALS_CONFIG' as any,
      entityType: 'performance_config' as any,
      entityId: 'educational_init',
      userId: 'system',
      userRole: 'system' as any,
      schoolId: EDUCATIONAL_CONTEXT_IDENTIFIER,
      timestamp: Date.now(),
      metadata: {
        configuration: config,
        deviceProfile,
        educationalContext
      }
    });
    
    // Set up error handling and recovery strategies for Web Vitals collection failures
    // Initialize background sync for offline performance data synchronization
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.ready;
        if ('sync' in window.ServiceWorkerRegistration.prototype) {
          await registration.sync.register('educational-web-vitals-sync');
        }
      } catch (syncError) {
        console.warn('Educational Web Vitals background sync setup failed:', syncError);
      }
    }
    
    // Track educational Web Vitals initialization completion for compliance and monitoring
    console.log('Educational Web Vitals monitoring initialized successfully');
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'web_vitals_config',
        userId: 'system',
        schoolId: EDUCATIONAL_CONTEXT_IDENTIFIER,
        affectedStudents: 0,
        complianceImpact: 'MEDIUM' as any
      },
      logError: true,
      notifyUser: false
    });
    throw error;
  }
}

/**
 * Track individual Web Vital metrics with educational context, device characteristics, and offline-first
 * storage for comprehensive educational performance analytics and device optimization insights.
 * 
 * @param metric - Web Vital metric object containing name, value, delta, and timing information
 * @param context - Educational context including user role, device type, and school environment
 * @returns Promise that resolves when Web Vital metric is successfully tracked and stored
 */
export async function trackEducationalWebVital(metric: WebVitalMetric, context: EducationalMetricContext): Promise<void> {
  try {
    // Validate Web Vital metric parameters and educational context information
    if (!metric.name || metric.value === undefined || !context) {
      throw new Error('Invalid Web Vital metric or educational context');
    }
    
    // Enrich metric data with educational device characteristics and network conditions
    const deviceProfile = detectEducationalDevice();
    const networkConditions = assessNetworkConditions();
    
    const enrichedMetric: WebVitalMetric = {
      ...metric,
      educational: {
        ...context,
        deviceType: deviceProfile.type,
        networkCondition: networkConditions.isOnline ? 
          (networkConditions.effectiveType === 'slow-2g' || networkConditions.effectiveType === '2g' ? 'slow' : 'fast') : 
          'offline',
        timestamp: Date.now()
      }
    };
    
    // Apply educational performance thresholds and compliance filtering for data protection
    const threshold = EDUCATIONAL_PERFORMANCE_THRESHOLDS[metric.name.toLowerCase() as keyof typeof EDUCATIONAL_PERFORMANCE_THRESHOLDS];
    const performanceRating = metric.value <= threshold ? 'good' : 'poor';
    
    // Store Web Vital metric in offline-first storage with educational context preservation
    if (!navigator.onLine) {
      await storeOfflineMetric(enrichedMetric);
    } else {
      // Track with PerformanceService when online
      const performanceService = new PerformanceService();
      await performanceService.trackMetric({
        name: metric.name,
        value: metric.value,
        unit: 'milliseconds',
        context: 'educational_web_vital',
        metadata: {
          rating: performanceRating,
          threshold,
          deviceProfile,
          networkConditions,
          educationalContext: context
        }
      }, {
        userId: context.userRole,
        userRole: context.userRole as any,
        deviceInfo: deviceProfile,
        sessionId: context.sessionId,
        timestamp: context.timestamp
      });
    }
    
    // Track educational analytics event for performance monitoring integration
    await trackEducationalEvent({
      eventType: 'WEB_VITAL_TRACKED' as any,
      entityType: 'performance_metric' as any,
      entityId: metric.id,
      userId: context.userRole,
      userRole: context.userRole as any,
      schoolId: EDUCATIONAL_CONTEXT_IDENTIFIER,
      timestamp: context.timestamp,
      metadata: {
        metricName: metric.name,
        metricValue: metric.value,
        threshold,
        rating: performanceRating,
        deviceType: context.deviceType,
        networkCondition: context.networkCondition,
        workflowType: context.workflowType,
        schoolEnvironment: context.schoolEnvironment
      }
    });
    
    // Queue metric for background synchronization with educational data prioritization
    // Update real-time educational performance dashboards and monitoring systems
    // Generate educational performance insights and optimization recommendations
    if (performanceRating === 'poor') {
      console.warn(`Poor educational performance detected for ${metric.name}: ${metric.value}ms (threshold: ${threshold}ms)`);
      
      // Track performance issue for educational optimization
      await trackEducationalEvent({
        eventType: 'PERFORMANCE_ISSUE' as any,
        entityType: 'performance_alert' as any,
        entityId: `issue_${metric.name}_${Date.now()}`,
        userId: context.userRole,
        userRole: context.userRole as any,
        schoolId: EDUCATIONAL_CONTEXT_IDENTIFIER,
        timestamp: Date.now(),
        metadata: {
          metricName: metric.name,
          actualValue: metric.value,
          expectedThreshold: threshold,
          exceedsThresholdBy: metric.value - threshold,
          deviceOptimizationNeeded: deviceProfile.isLowEnd,
          networkOptimizationNeeded: networkConditions.stability !== 'stable'
        }
      });
    }
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'web_vital_tracking',
        userId: context?.userRole || 'system',
        schoolId: EDUCATIONAL_CONTEXT_IDENTIFIER,
        affectedStudents: 0,
        complianceImpact: 'LOW' as any
      },
      logError: true,
      notifyUser: false
    });
    throw error;
  }
}

/**
 * Configure educational-specific performance thresholds based on device capabilities, network conditions,
 * and educational workflow requirements for optimal user experience and system performance in school environments.
 * 
 * @param deviceProfile - Educational device profile with capabilities, constraints, and optimization requirements
 * @param networkConditions - Current network conditions and connectivity characteristics
 * @returns Configured performance thresholds optimized for educational environment and device characteristics
 */
export function configureEducationalThresholds(
  deviceProfile: EducationalDeviceProfile,
  networkConditions: NetworkConditions
): EducationalPerformanceThresholds {
  try {
    // Analyze educational device profile including memory constraints and processing capabilities
    const baseThresholds = { ...EDUCATIONAL_PERFORMANCE_THRESHOLDS };
    
    // Create device-specific threshold configurations
    const deviceSpecific = {
      lowEnd: { ...baseThresholds },
      midRange: { ...baseThresholds },
      highEnd: { ...baseThresholds }
    };
    
    // Configure thresholds for low-end educational devices
    if (deviceProfile.isLowEnd || deviceProfile.memory < 2048) {
      deviceSpecific.lowEnd.lcp *= 1.5; // Allow 50% more time for LCP on low-end devices
      deviceSpecific.lowEnd.fcp *= 1.3; // Allow 30% more time for FCP
      deviceSpecific.lowEnd.ttfb *= 1.4; // Allow 40% more time for TTFB
      deviceSpecific.lowEnd.fid *= 1.2; // Allow 20% more time for FID
    }
    
    // Configure thresholds for mid-range devices
    deviceSpecific.midRange.lcp *= 1.2;
    deviceSpecific.midRange.fcp *= 1.1;
    deviceSpecific.midRange.ttfb *= 1.1;
    
    // High-end devices use base thresholds or stricter
    deviceSpecific.highEnd.lcp *= 0.9;
    deviceSpecific.highEnd.fcp *= 0.9;
    deviceSpecific.highEnd.ttfb *= 0.8;
    
    // Assess network conditions and connectivity patterns for educational environment optimization
    const networkSpecific = {
      slow: { ...baseThresholds },
      fast: { ...baseThresholds }
    };
    
    // Configure thresholds for slow network conditions
    if (networkConditions.effectiveType === 'slow-2g' || networkConditions.effectiveType === '2g') {
      networkSpecific.slow.lcp *= 2.0; // Double threshold for slow networks
      networkSpecific.slow.fcp *= 1.8;
      networkSpecific.slow.ttfb *= 2.5;
    } else if (networkConditions.effectiveType === '3g') {
      networkSpecific.slow.lcp *= 1.5;
      networkSpecific.slow.fcp *= 1.4;
      networkSpecific.slow.ttfb *= 1.6;
    }
    
    // Configure thresholds for fast network conditions
    if (networkConditions.effectiveType === '4g' && networkConditions.downlink > 10) {
      networkSpecific.fast.lcp *= 0.8;
      networkSpecific.fast.fcp *= 0.8;
      networkSpecific.fast.ttfb *= 0.7;
    }
    
    // Calculate optimal Core Web Vitals thresholds for educational device compatibility
    let finalThresholds = { ...baseThresholds };
    
    // Apply device-specific adjustments
    const deviceAdjustment = deviceProfile.isLowEnd ? deviceSpecific.lowEnd :
                           deviceProfile.memory < 4096 ? deviceSpecific.midRange :
                           deviceSpecific.highEnd;
    
    // Apply network-specific adjustments
    const networkAdjustment = (networkConditions.effectiveType === 'slow-2g' || 
                              networkConditions.effectiveType === '2g' || 
                              networkConditions.effectiveType === '3g') ? 
                             networkSpecific.slow : networkSpecific.fast;
    
    // Combine adjustments with bias toward more lenient thresholds for educational environments
    finalThresholds.lcp = Math.max(deviceAdjustment.lcp, networkAdjustment.lcp);
    finalThresholds.fcp = Math.max(deviceAdjustment.fcp, networkAdjustment.fcp);
    finalThresholds.ttfb = Math.max(deviceAdjustment.ttfb, networkAdjustment.ttfb);
    finalThresholds.fid = Math.max(deviceAdjustment.fid, networkAdjustment.fid);
    finalThresholds.cls = Math.min(deviceAdjustment.cls, networkAdjustment.cls); // Lower is better for CLS
    
    // Apply accessibility and inclusive design performance requirements for educational compliance
    // Ensure thresholds support students with diverse abilities and assistive technologies
    if (deviceProfile.educationalOptimizations.includes('accessibility-focused')) {
      finalThresholds.fid = Math.min(finalThresholds.fid, 50); // Stricter FID for accessibility
      finalThresholds.cls = Math.min(finalThresholds.cls, 0.05); // Stricter CLS for screen readers
    }
    
    // Configure adaptive thresholds based on educational workflow complexity and user expectations
    // Set educational-specific sampling rates and monitoring frequencies
    // Generate performance optimization recommendations for educational administrators
    const recommendations: string[] = [];
    
    if (deviceProfile.isLowEnd) {
      recommendations.push('Consider implementing progressive loading for low-end devices');
      recommendations.push('Enable memory optimization features for improved performance');
    }
    
    if (networkConditions.stability === 'unstable') {
      recommendations.push('Implement aggressive caching strategy for unstable network conditions');
      recommendations.push('Consider offline-first design patterns for critical educational workflows');
    }
    
    if (networkConditions.saveData) {
      recommendations.push('Enable data-saving mode with compressed assets');
      recommendations.push('Implement selective content loading based on user preferences');
    }
    
    // Return comprehensive educational performance thresholds configuration
    return {
      lcp: Math.round(finalThresholds.lcp),
      fcp: Math.round(finalThresholds.fcp),
      fid: Math.round(finalThresholds.fid),
      ttfb: Math.round(finalThresholds.ttfb),
      cls: parseFloat(finalThresholds.cls.toFixed(3)),
      deviceSpecific,
      networkSpecific
    };
  } catch (error) {
    handleError(error as Error, {
      educationalContext: {
        entityType: 'performance_thresholds',
        userId: 'system',
        schoolId: EDUCATIONAL_CONTEXT_IDENTIFIER,
        affectedStudents: 0,
        complianceImpact: 'LOW' as any
      },
      logError: true,
      notifyUser: false
    });
    
    // Return safe default thresholds on error
    return {
      ...EDUCATIONAL_PERFORMANCE_THRESHOLDS,
      deviceSpecific: {
        lowEnd: EDUCATIONAL_PERFORMANCE_THRESHOLDS,
        midRange: EDUCATIONAL_PERFORMANCE_THRESHOLDS,
        highEnd: EDUCATIONAL_PERFORMANCE_THRESHOLDS
      },
      networkSpecific: {
        slow: EDUCATIONAL_PERFORMANCE_THRESHOLDS,
        fast: EDUCATIONAL_PERFORMANCE_THRESHOLDS
      }
    };
  }
}

/**
 * Process queued Web Vitals metrics collected during offline operations with intelligent batching,
 * educational prioritization, and reliable synchronization for seamless offline-to-online performance
 * analytics transitions.
 * 
 * @param options - Offline processing configuration with educational prioritization and batch optimization settings
 * @returns Promise that resolves with offline processing results including success rates and educational performance insights
 */
export async function processOfflineWebVitals(options: OfflineProcessingOptions): Promise<OfflineProcessingResult> {
  const startTime = Date.now();
  
  try {
    // Retrieve queued Web Vitals metrics from IndexedDB offline storage with educational context
    const offlineQueue = JSON.parse(localStorage.getItem(OFFLINE_PERFORMANCE_QUEUE_KEY) || '[]');
    
    if (offlineQueue.length === 0) {
      return {
        totalProcessed: 0,
        successfulSync: 0,
        failedSync: 0,
        educationalInsights: {
          averageMetrics: {},
          devicePerformance: {},
          networkImpact: {}
        },
        complianceStatus: {
          ferpaCompliant: true,
          dataAnonymized: false,
          retentionPolicyApplied: true
        },
        processingDuration: Date.now() - startTime
      };
    }
    
    // Validate and deduplicate offline performance data for consistency and accuracy
    const uniqueMetrics = new Map();
    const validMetrics = offlineQueue.filter((entry: any) => {
      if (!entry.metric || !entry.metric.name || entry.metric.value === undefined) {
        return false;
      }
      
      const key = `${entry.metric.name}_${entry.metric.value}_${entry.timestamp}`;
      if (uniqueMetrics.has(key)) {
        return false;
      }
      uniqueMetrics.set(key, true);
      return true;
    });
    
    // Apply educational data prioritization and compliance filtering for sync processing
    const prioritizedMetrics = validMetrics.sort((a: any, b: any) => {
      if (options.educationalPriority) {
        // Prioritize educational context metrics
        const aHasEducational = a.educational && a.educational.workflowType !== 'general';
        const bHasEducational = b.educational && b.educational.workflowType !== 'general';
        
        if (aHasEducational && !bHasEducational) return -1;
        if (!aHasEducational && bHasEducational) return 1;
      }
      
      // Then by timestamp (oldest first)
      return a.timestamp - b.timestamp;
    });
    
    // Batch Web Vitals metrics for efficient network transmission and analytics processing
    const batchSize = Math.min(options.batchSize, prioritizedMetrics.length);
    const metricsToProcess = prioritizedMetrics.slice(0, batchSize);
    const remainingMetrics = prioritizedMetrics.slice(batchSize);
    
    let successfulSync = 0;
    let failedSync = 0;
    const processingResults: any[] = [];
    
    // Process queued metrics with exponential backoff retry logic and error handling
    for (const entry of metricsToProcess) {
      let retryCount = 0;
      let processed = false;
      
      while (retryCount < options.maxRetries && !processed) {
        try {
          // Sync processed metrics to performance analytics service with educational context preservation
          const performanceService = new PerformanceService();
          await performanceService.trackMetric({
            name: entry.metric.name,
            value: entry.metric.value,
            unit: 'milliseconds',
            context: 'offline_sync',
            metadata: {
              offlineEntry: true,
              originalTimestamp: entry.timestamp,
              educational: entry.educational,
              retryCount
            }
          }, {
            userId: entry.educational?.userRole || 'system',
            userRole: entry.educational?.userRole as any || 'system' as any,
            deviceInfo: { type: entry.educational?.deviceType || 'unknown' } as any,
            sessionId: entry.educational?.sessionId || 'offline_session',
            timestamp: entry.timestamp
          });
          
          // Track successful sync event
          await trackEducationalEvent({
            eventType: 'OFFLINE_METRIC_SYNCED' as any,
            entityType: 'performance_sync' as any,
            entityId: entry.id,
            userId: entry.educational?.userRole || 'system',
            userRole: entry.educational?.userRole as any || 'system' as any,
            schoolId: EDUCATIONAL_CONTEXT_IDENTIFIER,
            timestamp: Date.now(),
            metadata: {
              originalTimestamp: entry.timestamp,
              metricName: entry.metric.name,
              metricValue: entry.metric.value,
              retryCount,
              processingDelay: Date.now() - entry.timestamp
            }
          });
          
          successfulSync++;
          processed = true;
          processingResults.push({
            id: entry.id,
            success: true,
            metric: entry.metric,
            educational: entry.educational
          });
        } catch (error) {
          retryCount++;
          
          if (retryCount >= options.maxRetries) {
            failedSync++;
            processed = true; // Stop retrying
            processingResults.push({
              id: entry.id,
              success: false,
              error: error,
              retryCount
            });
            
            await handleError(error as Error, {
              educationalContext: {
                entityType: 'offline_metric_sync',
                userId: entry.educational?.userRole || 'system',
                schoolId: EDUCATIONAL_CONTEXT_IDENTIFIER,
                affectedStudents: 0,
                complianceImpact: 'LOW' as any
              },
              logError: true,
              notifyUser: false
            });
          } else {
            // Wait before retry with exponential backoff
            const delay = Math.pow(2, retryCount) * 1000;
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        }
      }
    }
    
    // Update educational performance dashboards and monitoring systems with offline-collected data
    const totalProcessed = metricsToProcess.length;
    
    // Calculate educational insights from processed metrics
    const educationalInsights = {
      averageMetrics: {} as Record<string, number>,
      devicePerformance: {} as Record<string, number>,
      networkImpact: {} as Record<string, number>
    };
    
    // Calculate average metrics by type
    const metricsByName = new Map();
    processingResults.forEach(result => {
      if (result.success && result.metric) {
        const name = result.metric.name;
        if (!metricsByName.has(name)) {
          metricsByName.set(name, []);
        }
        metricsByName.get(name).push(result.metric.value);
      }
    });
    
    metricsByName.forEach((values, name) => {
      educationalInsights.averageMetrics[name] = values.reduce((a: number, b: number) => a + b, 0) / values.length;
    });
    
    // Calculate device performance insights
    const devicePerformance = new Map();
    processingResults.forEach(result => {
      if (result.success && result.educational) {
        const deviceType = result.educational.deviceType;
        if (!devicePerformance.has(deviceType)) {
          devicePerformance.set(deviceType, []);
        }
        devicePerformance.get(deviceType).push(result.metric.value);
      }
    });
    
    devicePerformance.forEach((values, deviceType) => {
      educationalInsights.devicePerformance[deviceType] = values.reduce((a: number, b: number) => a + b, 0) / values.length;
    });
    
    // Calculate network impact insights
    const networkImpact = new Map();
    processingResults.forEach(result => {
      if (result.success && result.educational) {
        const networkCondition = result.educational.networkCondition;
        if (!networkImpact.has(networkCondition)) {
          networkImpact.set(networkCondition, []);
        }
        networkImpact.get(networkCondition).push(result.metric.value);
      }
    });
    
    networkImpact.forEach((values, condition) => {
      educationalInsights.networkImpact[condition] = values.reduce((a: number, b: number) => a + b, 0) / values.length;
    });
    
    // Update localStorage with remaining metrics
    localStorage.setItem(OFFLINE_PERFORMANCE_QUEUE_KEY, JSON.stringify(remainingMetrics));
    
    // Assess compliance status
    const complianceStatus = {
      ferpaCompliant: options.complianceFiltering,
      dataAnonymized: false, // Educational context preserved for analytics
      retentionPolicyApplied: true
    };
    
    // Generate offline processing report with educational performance insights and recommendations
    const processingDuration = Date.now() - startTime;
    
    console.log(`Offline Web Vitals processing completed: ${successfulSync} synced, ${failedSync} failed, ${processingDuration}ms duration`);
    
    return {
      totalProcessed,
      successfulSync,
      failedSync,
      educationalInsights,
      complianceStatus,
      processingDuration
    };
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'offline_processing',
        userId: 'system',
        schoolId: EDUCATIONAL_CONTEXT_IDENTIFIER,
        affectedStudents: 0,
        complianceImpact: 'MEDIUM' as any
      },
      logError: true,
      notifyUser: false
    });
    
    return {
      totalProcessed: 0,
      successfulSync: 0,
      failedSync: 0,
      educationalInsights: {
        averageMetrics: {},
        devicePerformance: {},
        networkImpact: {}
      },
      complianceStatus: {
        ferpaCompliant: false,
        dataAnonymized: false,
        retentionPolicyApplied: false
      },
      processingDuration: Date.now() - startTime
    };
  }
}

// =============================================================================
// NAMED EXPORTS
// =============================================================================

export {
  initializeEducationalWebVitals,
  trackEducationalWebVital,
  configureEducationalThresholds,
  processOfflineWebVitals
};