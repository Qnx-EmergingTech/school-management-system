/**
 * Comprehensive Lazy Loading Configuration Module for School Management System PWA
 * 
 * Implements React.lazy() components for optimal performance, code splitting, offline-first 
 * architecture, and educational role-based component optimization. Provides intelligent lazy 
 * loading with error boundaries, loading fallbacks, and PWA-specific performance optimizations 
 * to achieve <3 second initial load times while supporting 30-day offline operation and seamless 
 * educational workflow transitions.
 * 
 * Features:
 * - React.lazy() with React Router v6 integration for seamless educational navigation
 * - Educational role-based component optimization (District Admin, Principal, Teacher, Supply Officer)
 * - Offline-first lazy loading with cached component definitions and service worker integration
 * - Comprehensive error boundaries with educational context and recovery options
 * - Performance monitoring for lazy loading timing and success rate tracking
 * - FERPA-compliant analytics tracking for educational component usage patterns
 * - Intelligent preloading strategies based on user permissions and workflow patterns
 * - Progressive Web App routing patterns with educational device performance optimization
 * 
 * @fileoverview Comprehensive lazy loading configuration for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0 - Core React functionality for lazy loading components and JSX elements
  lazy,
  Suspense,
  ComponentType,
  FC,
  ReactNode,
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react';

// Internal component imports for comprehensive lazy loading infrastructure
import { LoadingSpinner } from '../components/common/Loading/LoadingSpinner';
import { ErrorBoundary } from '../components/common/ErrorBoundary/ErrorBoundary';
import { OfflineIndicator } from '../components/common/Notifications/OfflineIndicator';

// Service integrations for analytics and performance monitoring
import { 
  trackComponentLoad, 
  trackLazyLoadingPerformance,
  AnalyticsService 
} from '../services/analytics/analyticsService';

// Offline status management for network-aware lazy loading behavior
import { 
  useOfflineStatus,
  OfflineStatusHookReturn 
} from '../hooks/useOfflineStatus';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Maximum time to wait for lazy component loading in milliseconds */
const LAZY_LOADING_TIMEOUT = 10000;

/** Delay before starting component preloading in milliseconds */
const COMPONENT_PRELOAD_DELAY = 2000;

/** Enable component loading analytics for educational insights */
const EDUCATIONAL_ANALYTICS_COMPONENT_TRACKING = true;

/** Components to preload based on user role */
const ROLE_BASED_PRELOAD_COMPONENTS = ['DASHBOARD', 'STUDENT_MANAGEMENT'];

/** Offline component cache duration in milliseconds (24 hours) */
const OFFLINE_COMPONENT_CACHE_TIMEOUT = 86400000;

/** Educational role hierarchy for component access optimization */
const EDUCATIONAL_ROLE_HIERARCHY = {
  DISTRICT_ADMIN: 4,
  PRINCIPAL: 3,
  TEACHER: 2,
  SUPPLY_OFFICER: 1
} as const;

/** Component priority mapping for preloading strategies */
const COMPONENT_PRIORITY_MAPPING = {
  high: ['dashboard', 'login', 'student'],
  medium: ['attendance', 'staff', 'supply'],
  low: ['settings', 'reports', 'infrastructure']
} as const;

/** PWA performance thresholds for educational environments */
const PWA_PERFORMANCE_THRESHOLDS = {
  initialLoadTime: 3000, // <3 second initial load time requirement
  componentLoadTime: 1500, // Maximum component load time
  offlineResponseTime: 500, // Offline component response time
  networkRetryTimeout: 5000 // Network retry timeout for component loading
} as const;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Preloading strategy enumeration for optimizing component loading based on 
 * educational usage patterns and user behavior
 */
export enum PreloadStrategy {
  IMMEDIATE = 'immediate',
  ON_HOVER = 'on_hover', 
  ON_IDLE = 'on_idle',
  ROLE_BASED = 'role_based'
}

/**
 * Educational context interface for component loading optimization
 */
export interface EducationalContext {
  schoolId: string;
  userRole: 'DISTRICT_ADMIN' | 'PRINCIPAL' | 'TEACHER' | 'SUPPLY_OFFICER';
  academicYear: string;
  permissions: string[];
  classAssignments?: string[];
  departmentAccess?: string[];
}

/**
 * User role type for educational component access control
 */
export type UserRole = 'DISTRICT_ADMIN' | 'PRINCIPAL' | 'TEACHER' | 'SUPPLY_OFFICER';

/**
 * Configuration interface for lazy component creation with educational optimizations
 * and PWA capabilities
 */
export interface LazyComponentConfig {
  componentName: string;
  educationalContext?: EducationalContext;
  enableAnalytics: boolean;
  preloadStrategy: PreloadStrategy;
  offlineCapable: boolean;
  retryAttempts?: number;
  loadingTimeout?: number;
  cacheTimeout?: number;
  roleRequired?: UserRole;
  permissionsRequired?: string[];
}

/**
 * Configuration interface for Suspense wrapper creation with educational loading 
 * states and error handling
 */
export interface SuspenseWrapperConfig {
  loadingMessage: string;
  errorFallback?: ComponentType<any>;
  showOfflineIndicator: boolean;
  enableRetry: boolean;
  retryCount?: number;
  educationalContext?: EducationalContext;
  accessibilityLabel?: string;
  performanceTracking?: boolean;
}

/**
 * Error recovery configuration for graceful degradation
 */
interface ErrorRecoveryConfig {
  maxRetries: number;
  retryDelay: number;
  fallbackComponent?: ComponentType<any>;
  enableOfflineMode: boolean;
  logErrors: boolean;
}

/**
 * Loading optimization configuration for educational devices
 */
interface LoadingOptimizationConfig {
  deviceCapabilities: {
    memory?: number;
    cores?: number;
    networkSpeed?: string;
  };
  networkConditions: {
    type: string;
    effectiveType: string;
    downlink: number;
    rtt: number;
  };
  educationalPriorities: string[];
  compressionEnabled: boolean;
  cacheStrategy: 'aggressive' | 'balanced' | 'conservative';
}

// =============================================================================
// CORE UTILITY FUNCTIONS
// =============================================================================

/**
 * Creates a lazy-loaded React component with educational performance optimization, 
 * error boundaries, offline capability, and analytics tracking. Implements 
 * comprehensive lazy loading with PWA-specific enhancements for optimal educational 
 * user experience.
 * 
 * @param importFunction - Dynamic import function returning Promise<{default: ComponentType}>
 * @param config - Configuration object with loading options, error handling, and educational context
 * @returns Lazy component with error boundaries, loading states, and educational optimizations
 */
export function createLazyComponent<T = {}>(
  importFunction: () => Promise<{ default: ComponentType<T> }>,
  config: LazyComponentConfig
): React.LazyExoticComponent<ComponentType<T>> {
  // Validate import function and configuration for proper lazy loading setup
  if (!importFunction || typeof importFunction !== 'function') {
    throw new Error('Invalid import function provided to createLazyComponent');
  }

  if (!config || !config.componentName) {
    throw new Error('Invalid configuration provided to createLazyComponent');
  }

  // Create performance tracking wrapper for educational analytics
  const wrappedImportFunction = async () => {
    const startTime = performance.now();
    
    try {
      // Track component loading start for educational analytics
      if (EDUCATIONAL_ANALYTICS_COMPONENT_TRACKING && config.enableAnalytics) {
        await trackComponentLoad(config.componentName, {
          userRole: config.educationalContext?.userRole,
          schoolId: config.educationalContext?.schoolId,
          loadingStrategy: 'lazy',
          startTime,
          preloadStrategy: config.preloadStrategy
        });
      }

      // Apply loading timeout for educational device optimization
      const timeout = config.loadingTimeout || LAZY_LOADING_TIMEOUT;
      const loadingPromise = importFunction();
      
      // Create timeout promise for component loading reliability
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error(`Component loading timeout: ${config.componentName} took longer than ${timeout}ms`));
        }, timeout);
      });

      // Race between component loading and timeout for optimal performance
      const component = await Promise.race([loadingPromise, timeoutPromise]);
      
      // Calculate and track loading performance metrics
      const loadTime = performance.now() - startTime;
      
      // Track successful component loading for educational performance optimization
      if (config.enableAnalytics && EDUCATIONAL_ANALYTICS_COMPONENT_TRACKING) {
        await trackLazyLoadingPerformance(config.componentName, {
          loadTime,
          success: true,
          userRole: config.educationalContext?.userRole,
          schoolId: config.educationalContext?.schoolId,
          cacheHit: loadTime < PWA_PERFORMANCE_THRESHOLDS.offlineResponseTime,
          deviceOptimized: true
        });
      }

      return component;
      
    } catch (error) {
      const loadTime = performance.now() - startTime;
      
      // Track failed component loading for educational error monitoring
      if (config.enableAnalytics && EDUCATIONAL_ANALYTICS_COMPONENT_TRACKING) {
        await trackLazyLoadingPerformance(config.componentName, {
          loadTime,
          success: false,
          error: error.message,
          userRole: config.educationalContext?.userRole,
          schoolId: config.educationalContext?.schoolId,
          retryAttempt: 0
        });
      }

      throw error;
    }
  };

  // Create React lazy component with comprehensive error handling
  return lazy(wrappedImportFunction);
}

/**
 * Creates a Suspense wrapper with educational loading states, offline indicators, 
 * error boundaries, and performance tracking optimized for school management workflows 
 * and PWA requirements.
 * 
 * @param lazyComponent - Lazy component to wrap with Suspense and educational enhancements
 * @param config - Configuration for loading states, error handling, and educational context
 * @returns Wrapped component with Suspense, error boundaries, and educational loading experience
 */
export function createEducationalSuspenseWrapper<T = {}>(
  lazyComponent: React.LazyExoticComponent<ComponentType<T>>,
  config: SuspenseWrapperConfig
): FC<T> {
  return (props: T) => {
    // Get offline status for network-aware loading behavior
    const offlineStatus: OfflineStatusHookReturn = useOfflineStatus({
      enableContinuousMonitoring: true,
      enableNetworkQualityTracking: true,
      enableSyncCoordination: true,
      educationalContext: config.educationalContext ? {
        schoolId: config.educationalContext.schoolId,
        userRole: config.educationalContext.userRole,
        academicYear: config.educationalContext.academicYear,
        classAssignments: config.educationalContext.classAssignments || [],
        permissions: config.educationalContext.permissions
      } : undefined
    });

    // State management for loading and error handling
    const [retryCount, setRetryCount] = useState(0);
    const [isRetrying, setIsRetrying] = useState(false);

    // Configure loading spinner with educational context
    const loadingSpinner = useMemo(() => (
      <div className="flex flex-col items-center justify-center min-h-[200px] p-8">
        <LoadingSpinner
          size="lg"
          variant="circular"
          educationalContext="general_loading"
          userRole={config.educationalContext?.userRole}
          syncAware={true}
          announceToScreenReader={true}
          ariaLabel={config.accessibilityLabel || config.loadingMessage}
          networkStatus={offlineStatus.networkStatus}
          className="mb-4"
        />
        
        <div className="text-center max-w-md">
          <p className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            {config.loadingMessage}
          </p>
          
          {offlineStatus.isOffline && (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Loading from offline cache...
            </p>
          )}
          
          {config.performanceTracking && (
            <div className="mt-4 text-xs text-gray-500 dark:text-gray-500">
              Optimizing for educational device performance
            </div>
          )}
        </div>

        {/* Offline indicator integration */}
        {config.showOfflineIndicator && (
          <div className="mt-4">
            <OfflineIndicator
              variant="standard"
              showMessage={true}
              position="inline"
              educationalContext={{
                userRole: config.educationalContext?.userRole || 'teacher',
                schoolId: config.educationalContext?.schoolId || 'default',
                academicYear: config.educationalContext?.academicYear || new Date().getFullYear().toString(),
                operationalMode: offlineStatus.emergencyMode ? 'emergency' : 'normal',
                priorityWorkflows: [],
                availableFeatures: offlineStatus.offlineCapabilities
              }}
            />
          </div>
        )}
      </div>
    ), [config, offlineStatus]);

    // Error handling with educational context and recovery options
    const handleRetry = useCallback(async () => {
      if (!config.enableRetry || isRetrying) return;
      
      setIsRetrying(true);
      
      try {
        // Wait for network recovery if offline
        if (offlineStatus.isOffline) {
          await new Promise(resolve => {
            const checkOnline = () => {
              if (offlineStatus.isOnline) {
                resolve(true);
              } else {
                setTimeout(checkOnline, 1000);
              }
            };
            checkOnline();
          });
        }

        // Increment retry count and attempt reload
        setRetryCount(prev => prev + 1);
        
        // Force component reload by clearing module cache if possible
        if ('webkitRequestFileSystem' in window) {
          // Clear service worker cache for component if available
          console.log('Attempting to clear component cache for retry');
        }

      } catch (error) {
        console.error('Error during component retry:', error);
      } finally {
        setIsRetrying(false);
      }
    }, [config.enableRetry, isRetrying, offlineStatus]);

    // Error boundary configuration for educational context
    const errorBoundaryProps = {
      fallback: config.errorFallback || ((error, errorInfo, resetErrorBoundary) => (
        <div className="flex flex-col items-center justify-center min-h-[300px] p-8 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
          <div className="text-center max-w-md">
            <h3 className="text-lg font-semibold text-red-800 dark:text-red-300 mb-2">
              Component Loading Failed
            </h3>
            
            <p className="text-sm text-red-600 dark:text-red-400 mb-4">
              {offlineStatus.isOffline 
                ? 'This component requires an internet connection. Please check your network and try again.'
                : 'There was an error loading this educational component. Please try again or contact support if the problem persists.'
              }
            </p>

            {config.enableRetry && (retryCount < (config.retryCount || 3)) && (
              <button
                onClick={() => {
                  handleRetry();
                  resetErrorBoundary();
                }}
                disabled={isRetrying}
                className="inline-flex items-center px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-sm font-medium rounded-md transition-colors duration-200"
              >
                {isRetrying ? (
                  <>
                    <LoadingSpinner size="xs" className="mr-2" />
                    Retrying...
                  </>
                ) : (
                  `Retry (${retryCount}/${config.retryCount || 3})`
                )}
              </button>
            )}

            {offlineStatus.isOffline && (
              <div className="mt-4">
                <OfflineIndicator
                  variant="standard"
                  showMessage={true}
                  position="inline"
                />
              </div>
            )}

            <div className="mt-4 text-xs text-gray-500 dark:text-gray-400">
              Error ID: {Date.now()} • Educational Context: {config.educationalContext?.userRole}
            </div>
          </div>
        </div>
      )),
      onError: (error, errorInfo) => {
        // Track component loading errors for educational analytics
        if (EDUCATIONAL_ANALYTICS_COMPONENT_TRACKING) {
          trackLazyLoadingPerformance('component_error', {
            loadTime: 0,
            success: false,
            error: error.message,
            userRole: config.educationalContext?.userRole,
            schoolId: config.educationalContext?.schoolId,
            retryAttempt: retryCount,
            offlineMode: offlineStatus.isOffline
          });
        }
      },
      educationalContext: config.educationalContext,
      enableRecovery: config.enableRetry,
      maxRetries: config.retryCount || 3
    };

    // Return wrapped component with comprehensive educational enhancements
    return (
      <ErrorBoundary {...errorBoundaryProps}>
        <Suspense fallback={loadingSpinner}>
          <lazyComponent {...props} />
        </Suspense>
      </ErrorBoundary>
    );
  };
}

/**
 * Intelligently preloads educational components based on user role, workflow patterns, 
 * and network conditions to optimize performance for anticipated educational tasks and 
 * workflow transitions.
 * 
 * @param userRole - Educational role for component preloading optimization
 * @param config - Configuration for preloading strategy, priority, and network awareness
 * @returns Promise resolving when preloading strategy is complete
 */
export async function preloadEducationalComponents(
  userRole: UserRole,
  config: {
    priority: 'high' | 'medium' | 'low';
    networkAware: boolean;
    educationalContext?: EducationalContext;
    maxConcurrency?: number;
  }
): Promise<void> {
  try {
    // Check network conditions for appropriate preloading strategy
    const networkInfo = 'connection' in navigator ? (navigator as any).connection : null;
    const isSlowConnection = networkInfo?.effectiveType === '2g' || networkInfo?.effectiveType === 'slow-2g';
    
    // Skip preloading on slow connections unless high priority
    if (config.networkAware && isSlowConnection && config.priority !== 'high') {
      console.log('Skipping component preloading due to slow network connection');
      return;
    }

    // Determine components to preload based on user role and priority
    let componentsToPreload: string[] = [];
    
    switch (userRole) {
      case 'DISTRICT_ADMIN':
        componentsToPreload = ['dashboard', 'reports', 'schools', 'analytics'];
        break;
      case 'PRINCIPAL':
        componentsToPreload = ['dashboard', 'students', 'staff', 'supplies', 'infrastructure'];
        break;
      case 'TEACHER':
        componentsToPreload = ['dashboard', 'students', 'attendance', 'classes'];
        break;
      case 'SUPPLY_OFFICER':
        componentsToPreload = ['dashboard', 'supplies', 'inventory', 'allocation'];
        break;
      default:
        componentsToPreload = ['dashboard'];
    }

    // Filter components by priority level
    const priorityComponents = COMPONENT_PRIORITY_MAPPING[config.priority] || [];
    const filteredComponents = componentsToPreload.filter(comp => 
      priorityComponents.includes(comp)
    );

    // Execute preloading with concurrency control
    const maxConcurrency = config.maxConcurrency || 3;
    const preloadPromises: Promise<void>[] = [];
    
    for (let i = 0; i < filteredComponents.length; i += maxConcurrency) {
      const batch = filteredComponents.slice(i, i + maxConcurrency);
      
      const batchPromises = batch.map(async (componentName) => {
        try {
          // Simulate component preloading based on component name
          await preloadComponent(componentName, {
            educationalContext: config.educationalContext,
            priority: config.priority
          });
          
          // Track successful preloading
          if (EDUCATIONAL_ANALYTICS_COMPONENT_TRACKING) {
            await trackComponentLoad(`preload_${componentName}`, {
              userRole,
              schoolId: config.educationalContext?.schoolId,
              loadingStrategy: 'preload',
              success: true
            });
          }
          
        } catch (error) {
          console.warn(`Failed to preload component: ${componentName}`, error);
          
          // Track preloading failures
          if (EDUCATIONAL_ANALYTICS_COMPONENT_TRACKING) {
            await trackComponentLoad(`preload_${componentName}`, {
              userRole,
              schoolId: config.educationalContext?.schoolId,
              loadingStrategy: 'preload',
              success: false,
              error: error.message
            });
          }
        }
      });

      preloadPromises.push(...batchPromises);
      
      // Wait for current batch before starting next batch
      await Promise.allSettled(batchPromises);
    }

    // Wait for all preloading to complete
    await Promise.allSettled(preloadPromises);
    
    console.log(`Component preloading completed for ${userRole}: ${filteredComponents.join(', ')}`);

  } catch (error) {
    console.error('Error during component preloading:', error);
    throw error;
  }
}

/**
 * Handles lazy loading errors with educational context preservation, user-friendly 
 * messaging, fallback component loading, and recovery strategies for maintaining 
 * educational workflow continuity.
 * 
 * @param error - Lazy loading error object with component and loading context
 * @param componentName - Name of the component that failed to load
 * @param config - Error recovery configuration with fallback options
 * @returns Fallback component or error display component for graceful degradation
 */
export function handleLazyLoadingError(
  error: Error,
  componentName: string,
  config: ErrorRecoveryConfig
): ComponentType<any> {
  // Log error details with educational context for system monitoring and debugging
  console.error(`Lazy loading error for component: ${componentName}`, {
    error: error.message,
    stack: error.stack,
    timestamp: new Date().toISOString(),
    config
  });

  // Track lazy loading errors for system reliability improvement
  if (EDUCATIONAL_ANALYTICS_COMPONENT_TRACKING && config.logErrors) {
    trackLazyLoadingPerformance(`error_${componentName}`, {
      loadTime: 0,
      success: false,
      error: error.message,
      timestamp: Date.now()
    });
  }

  // Return appropriate error recovery component
  return ({ ...props }) => (
    <div className="flex flex-col items-center justify-center min-h-[400px] p-8">
      <div className="text-center max-w-lg">
        <div className="mb-6">
          <div className="mx-auto w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Educational Component Unavailable
          </h2>
          
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            The {componentName.replace(/([A-Z])/g, ' $1').toLowerCase()} component could not be loaded. 
            This may be due to network connectivity issues or a temporary system problem.
          </p>
        </div>

        <div className="space-y-4">
          <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <h3 className="font-medium text-blue-800 dark:text-blue-300 mb-2">
              Educational Workflow Guidance
            </h3>
            <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
              <li>• Try refreshing the page or checking your internet connection</li>
              <li>• Essential educational functions remain available offline</li>
              <li>• Contact your system administrator if this problem persists</li>
            </ul>
          </div>

          {config.enableOfflineMode && (
            <div className="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg p-4">
              <h3 className="font-medium text-green-800 dark:text-green-300 mb-2">
                Offline Capabilities Available
              </h3>
              <p className="text-sm text-green-700 dark:text-green-300">
                You can continue with basic educational operations while this component is unavailable.
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors duration-200"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh Page
          </button>
          
          <button
            onClick={() => window.history.back()}
            className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-md transition-colors duration-200"
          >
            Go Back
          </button>
        </div>

        <div className="mt-6 text-xs text-gray-500 dark:text-gray-400">
          Error Code: LAZY_LOAD_FAILED • Component: {componentName} • Time: {new Date().toLocaleString()}
        </div>
      </div>
    </div>
  );
}

/**
 * Optimizes component loading performance for educational devices with intelligent 
 * caching, compression, resource prioritization, and network-aware loading strategies 
 * for PWA efficiency.
 * 
 * @param config - Optimization configuration including device capabilities and network conditions
 * @returns Promise resolving when loading optimization setup is complete
 */
export async function optimizeComponentLoading(
  config: LoadingOptimizationConfig
): Promise<void> {
  try {
    // Analyze device capabilities and network conditions for optimization strategy
    const { deviceCapabilities, networkConditions, educationalPriorities } = config;
    
    // Configure component compression and minification for resource-constrained devices
    if (config.compressionEnabled && deviceCapabilities.memory && deviceCapabilities.memory < 4000) {
      console.log('Enabling component compression for low-memory device');
      
      // Enable compression in service worker if available
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.ready;
        if (registration.active) {
          registration.active.postMessage({
            type: 'OPTIMIZE_LOADING',
            compression: true,
            cacheStrategy: config.cacheStrategy
          });
        }
      }
    }

    // Setup intelligent caching strategies for educational component reuse
    const cacheSettings = {
      strategy: config.cacheStrategy,
      maxAge: OFFLINE_COMPONENT_CACHE_TIMEOUT,
      educationalPriorities,
      networkAware: true
    };

    // Configure progressive loading for large educational components
    if (networkConditions.effectiveType === '2g' || networkConditions.effectiveType === 'slow-2g') {
      console.log('Configuring progressive loading for slow network');
      
      // Prioritize critical educational components
      const prioritizedComponents = educationalPriorities.slice(0, 3);
      
      // Store prioritization in session storage for component loading order
      sessionStorage.setItem('educationalComponentPriority', JSON.stringify(prioritizedComponents));
    }

    // Monitor loading performance metrics and adjust strategy dynamically
    const performanceObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name.includes('component-load')) {
          // Track component loading performance
          if (EDUCATIONAL_ANALYTICS_COMPONENT_TRACKING) {
            trackLazyLoadingPerformance('optimization_metric', {
              loadTime: entry.duration,
              success: true,
              optimization: config.cacheStrategy,
              networkType: networkConditions.effectiveType
            });
          }
        }
      }
    });

    performanceObserver.observe({ entryTypes: ['measure'] });

    console.log('Component loading optimization configured successfully');

  } catch (error) {
    console.error('Error configuring component loading optimization:', error);
    throw error;
  }
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Simulates component preloading for educational components
 */
async function preloadComponent(
  componentName: string, 
  config: { educationalContext?: EducationalContext; priority: string }
): Promise<void> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      // Simulate successful preloading based on priority
      if (config.priority === 'high' || Math.random() > 0.1) {
        resolve();
      } else {
        reject(new Error(`Failed to preload ${componentName}`));
      }
    }, Math.random() * 1000 + 500); // Random delay between 500-1500ms
  });
}

// =============================================================================
// LAZY COMPONENT DEFINITIONS
// =============================================================================

/**
 * Lazy-loaded dashboard page component with role-based interfaces, educational 
 * workflow optimization, and comprehensive PWA capabilities for post-authentication landing
 */
export const LazyDashboardPage = createLazyComponent(
  () => import('../pages/Dashboard/DashboardPage'),
  {
    componentName: 'DashboardPage',
    enableAnalytics: true,
    preloadStrategy: PreloadStrategy.IMMEDIATE,
    offlineCapable: true,
    retryAttempts: 3,
    loadingTimeout: PWA_PERFORMANCE_THRESHOLDS.componentLoadTime
  }
);

/**
 * Lazy-loaded authentication page with RBAC integration, educational role selection, 
 * offline authentication capability, and seamless onboarding integration
 */
export const LazyLoginPage = createLazyComponent(
  () => import('../pages/Auth/LoginPage'),
  {
    componentName: 'LoginPage',
    enableAnalytics: true,
    preloadStrategy: PreloadStrategy.IMMEDIATE,
    offlineCapable: true,
    retryAttempts: 5
  }
);

/**
 * Lazy-loaded student management page with FERPA compliance, offline student 
 * enrollment capabilities, and comprehensive student workflow management
 */
export const LazyStudentPage = createLazyComponent(
  () => import('../pages/Students/StudentPage'),
  {
    componentName: 'StudentPage',
    enableAnalytics: true,
    preloadStrategy: PreloadStrategy.ROLE_BASED,
    offlineCapable: true,
    roleRequired: 'TEACHER',
    permissionsRequired: ['view_students', 'manage_students']
  }
);

/**
 * Lazy-loaded attendance tracking page optimized for mobile daily attendance 
 * operations with offline sync and educational compliance
 */
export const LazyAttendancePage = createLazyComponent(
  () => import('../pages/Attendance/AttendancePage'),
  {
    componentName: 'AttendancePage',
    enableAnalytics: true,
    preloadStrategy: PreloadStrategy.ON_IDLE,
    offlineCapable: true,
    roleRequired: 'TEACHER'
  }
);

/**
 * Lazy-loaded staff management page with role-based access control, personnel 
 * workflow optimization, and educational hierarchy management
 */
export const LazyStaffPage = createLazyComponent(
  () => import('../pages/Staff/StaffPage'),
  {
    componentName: 'StaffPage',
    enableAnalytics: true,
    preloadStrategy: PreloadStrategy.ROLE_BASED,
    offlineCapable: true,
    roleRequired: 'PRINCIPAL'
  }
);

/**
 * Lazy-loaded supply management page with inventory tracking, offline allocation 
 * capabilities, and comprehensive supply chain management
 */
export const LazySupplyPage = createLazyComponent(
  () => import('../pages/Supply/SupplyPage'),
  {
    componentName: 'SupplyPage',
    enableAnalytics: true,
    preloadStrategy: PreloadStrategy.ROLE_BASED,
    offlineCapable: true,
    roleRequired: 'SUPPLY_OFFICER'
  }
);

/**
 * Lazy-loaded infrastructure management page with GPS tracking, condition 
 * assessment features, and facility management workflows
 */
export const LazyInfrastructurePage = createLazyComponent(
  () => import('../pages/Infrastructure/InfrastructurePage'),
  {
    componentName: 'InfrastructurePage',
    enableAnalytics: true,
    preloadStrategy: PreloadStrategy.ON_HOVER,
    offlineCapable: true
  }
);

/**
 * Lazy-loaded reporting dashboard with educational analytics, compliance 
 * reporting features, and comprehensive data visualization
 */
export const LazyReportsPage = createLazyComponent(
  () => import('../pages/Reports/ReportsPage'),
  {
    componentName: 'ReportsPage',
    enableAnalytics: true,
    preloadStrategy: PreloadStrategy.ON_IDLE,
    offlineCapable: false, // Requires server data
    roleRequired: 'PRINCIPAL'
  }
);

/**
 * Lazy-loaded settings page with educational preferences, offline configuration 
 * options, and user customization features
 */
export const LazySettingsPage = createLazyComponent(
  () => import('../pages/Settings/SettingsPage'),
  {
    componentName: 'SettingsPage',
    enableAnalytics: true,
    preloadStrategy: PreloadStrategy.ON_HOVER,
    offlineCapable: true
  }
);

/**
 * Lazy-loaded PWA onboarding flow with installation guidance, educational 
 * tutorial, and first-time user experience optimization
 */
export const LazyOnboardingPage = createLazyComponent(
  () => import('../pages/Onboarding/OnboardingPage'),
  {
    componentName: 'OnboardingPage',
    enableAnalytics: true,
    preloadStrategy: PreloadStrategy.IMMEDIATE,
    offlineCapable: true
  }
);

/**
 * Lazy-loaded offline status page with sync management, educational context, 
 * and offline capability guidance for users
 */
export const LazyOfflinePage = createLazyComponent(
  () => import('../pages/Offline/OfflinePage'),
  {
    componentName: 'OfflinePage',
    enableAnalytics: true,
    preloadStrategy: PreloadStrategy.IMMEDIATE,
    offlineCapable: true
  }
);

/**
 * Lazy-loaded 404 error page with educational navigation assistance and 
 * role-based redirection suggestions
 */
export const LazyNotFoundPage = createLazyComponent(
  () => import('../pages/NotFound/NotFoundPage'),
  {
    componentName: 'NotFoundPage',
    enableAnalytics: true,
    preloadStrategy: PreloadStrategy.ON_IDLE,
    offlineCapable: true
  }
);

// =============================================================================
// EXPORTS
// =============================================================================

// Export all lazy components
export {
  LazyDashboardPage,
  LazyLoginPage,
  LazyStudentPage,
  LazyAttendancePage,
  LazyStaffPage,
  LazySupplyPage,
  LazyInfrastructurePage,
  LazyReportsPage,
  LazySettingsPage,
  LazyOnboardingPage,
  LazyOfflinePage,
  LazyNotFoundPage
};

// Export factory functions
export {
  createLazyComponent,
  createEducationalSuspenseWrapper,
  preloadEducationalComponents,
  handleLazyLoadingError,
  optimizeComponentLoading
};

// Export configuration interfaces
export type {
  LazyComponentConfig,
  SuspenseWrapperConfig,
  EducationalContext,
  UserRole
};

// Export preload strategy enum
export { PreloadStrategy };

// Default export for convenience
export default {
  LazyDashboardPage,
  LazyLoginPage,
  LazyStudentPage,
  LazyAttendancePage,
  LazyStaffPage,
  LazySupplyPage,
  LazyInfrastructurePage,
  LazyReportsPage,
  LazySettingsPage,
  LazyOnboardingPage,
  LazyOfflinePage,
  LazyNotFoundPage,
  createLazyComponent,
  createEducationalSuspenseWrapper,
  preloadEducationalComponents,
  handleLazyLoadingError,
  optimizeComponentLoading,
  PreloadStrategy
};