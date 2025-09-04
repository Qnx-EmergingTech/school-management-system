/**
 * Main Application Component for School Management System Progressive Web Application (PWA)
 * 
 * Serves as the root component orchestrating the entire offline-first educational management platform.
 * Provides comprehensive PWA initialization, service worker registration, context provider coordination,
 * error boundary integration, and role-based access control foundation for uninterrupted educational
 * operations in resource-constrained environments with up to 30-day offline capability.
 * 
 * Features:
 * - PWA service worker registration and lifecycle management
 * - Educational context provider orchestration in optimal order
 * - FERPA/COPPA compliant initialization and error handling
 * - Offline-first architecture with 30-day operation capability
 * - Role-based access control foundation for educational hierarchies
 * - Comprehensive error boundary with educational context
 * - Analytics tracking for educational system usage and performance
 * - Educational compliance validation and enforcement
 * 
 * @fileoverview Main PWA application component for educational management
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { useEffect, useState, Suspense, StrictMode } from 'react'; // ^18.2.0 - Core React library for PWA architecture
import { ErrorBoundary } from './components/common/ErrorBoundary/ErrorBoundary';
import { Layout } from './components/common/Layout/Layout';
import { AppRouter } from './routing/AppRouter';
import { AuthProvider } from './contexts/AuthContext';
import { OfflineProvider } from './contexts/OfflineContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { SyncProvider } from './contexts/SyncContext';
import { registerSW, initializePWAInstallPrompt } from './serviceWorkerRegistration';
import { APP_CONFIG, PWA_CONFIG } from './constants/config';
import { trackEvent } from './services/analytics/analyticsService';
import { handleError } from './utils/errorHandling';

// Global constants for application initialization
const APP_INITIALIZATION_TIMEOUT = 10000; // Maximum time in milliseconds to wait for app initialization
const PWA_INSTALLATION_DELAY = 3000; // Delay before showing PWA installation prompt
const SERVICE_WORKER_READY_TIMEOUT = 5000; // Timeout for service worker registration completion
const EDUCATIONAL_ANALYTICS_ENABLED = APP_CONFIG.features.analytics && APP_CONFIG.environment !== 'development';
const ERROR_BOUNDARY_FALLBACK = 'Something went wrong. Please refresh the page and try again.';
const CONTEXT_PROVIDER_ORDER = ['Theme', 'Auth', 'Offline', 'Sync', 'Notification']; // Order of context provider initialization

/**
 * Application initialization and loading states
 */
interface AppState {
  isInitialized: boolean;
  isLoading: boolean;
  hasError: boolean;
  initializationProgress: number;
  errorMessage: string | null;
  serviceWorkerReady: boolean;
  pwaInstallPromptReady: boolean;
  complianceValidated: boolean;
  analyticsInitialized: boolean;
}

/**
 * Initialize the School Management System PWA with comprehensive setup including service worker
 * registration, context providers, analytics tracking, and educational compliance validation.
 * Orchestrates the complete application startup sequence for reliable educational operations.
 * 
 * @returns Promise that resolves when application initialization is complete
 */
async function initializeApplication(): Promise<void> {
  const initStartTime = Date.now();
  
  try {
    // Register service worker for PWA functionality and offline capabilities
    console.log('Initializing School Management System PWA...');
    
    // Step 1: Register service worker with educational context and configuration
    if (PWA_CONFIG.serviceWorker.enabled) {
      await registerSW({
        onReady: () => {
          console.log('Service worker ready for educational operations');
        },
        onCached: () => {
          console.log('Educational content cached for offline access');
        },
        onUpdateFound: () => {
          console.log('Educational system update available');
        },
        onUpdated: () => {
          console.log('Educational system updated successfully');
          // Notify users about system update
          if (EDUCATIONAL_ANALYTICS_ENABLED) {
            trackEvent('system_update_completed', {
              category: 'system',
              label: 'pwa_update',
              value: 1
            });
          }
        },
        onOfflineReady: () => {
          console.log('Educational system ready for offline operation');
          if (EDUCATIONAL_ANALYTICS_ENABLED) {
            trackEvent('offline_ready', {
              category: 'pwa',
              label: 'offline_capability',
              value: 1
            });
          }
        }
      });
    }
    
    // Step 2: Initialize PWA installation prompt management for educational environments
    if (PWA_CONFIG.installation.enabled) {
      setTimeout(async () => {
        await initializePWAInstallPrompt({
          educationalContext: true,
          deferredPromptDelay: PWA_INSTALLATION_DELAY,
          trackInstallation: EDUCATIONAL_ANALYTICS_ENABLED
        });
      }, PWA_INSTALLATION_DELAY);
    }
    
    // Step 3: Set up analytics tracking for educational system usage and performance
    if (EDUCATIONAL_ANALYTICS_ENABLED) {
      await initializeEducationalAnalytics();
    }
    
    // Step 4: Configure error handling and reporting for educational compliance
    // Error handling is configured globally through the ErrorBoundary and utils
    
    // Step 5: Initialize offline-first capabilities and emergency mode configuration
    // Handled by OfflineProvider context
    
    // Step 6: Set up educational data encryption and privacy protection measures
    // Handled by individual context providers and services
    
    // Step 7: Configure role-based access control foundation for educational roles
    // Handled by AuthProvider context
    
    // Step 8: Initialize theme system with accessibility compliance for educational environments
    // Handled by ThemeProvider context
    
    // Step 9: Track application initialization completion for educational analytics
    const initializationTime = Date.now() - initStartTime;
    console.log(`Application initialized successfully in ${initializationTime}ms`);
    
    if (EDUCATIONAL_ANALYTICS_ENABLED) {
      trackEvent('app_initialization_completed', {
        category: 'system',
        label: 'startup_performance',
        value: initializationTime
      });
    }
  } catch (error) {
    console.error('Application initialization failed:', error);
    
    // Handle initialization errors with educational context
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'system',
        action: 'initialization',
        complianceImpact: 'HIGH' as any
      },
      notifyUser: true,
      logError: true,
      retryable: false
    });
    
    throw error;
  }
}

/**
 * Handle application-level errors with educational context, user role consideration, and 
 * appropriate recovery strategies. Provides comprehensive error management for uninterrupted
 * educational operations and FERPA-compliant error logging.
 * 
 * @param error - Application error object with details and context
 * @param errorSource - Source component or service where error occurred
 */
async function handleApplicationError(error: Error, errorSource: string): Promise<void> {
  try {
    // Log error details with educational context and user role information
    console.error(`Application error in ${errorSource}:`, error);
    
    // Classify error severity and impact on educational operations
    const errorSeverity = error.name === 'ChunkLoadError' ? 'HIGH' : 'MEDIUM';
    
    // Apply FERPA-compliant error logging without exposing sensitive student data
    await handleError(error, {
      educationalContext: {
        entityType: 'application',
        action: errorSource,
        complianceImpact: errorSeverity as any
      },
      notifyUser: true,
      logError: true,
      retryable: errorSource.includes('network') || errorSource.includes('chunk')
    });
    
    // Track error event for educational system monitoring and improvement
    if (EDUCATIONAL_ANALYTICS_ENABLED) {
      trackEvent('application_error', {
        category: 'error',
        label: errorSource,
        value: 1,
        custom_parameters: {
          error_name: error.name,
          error_severity: errorSeverity
        }
      });
    }
  } catch (handlingError) {
    console.error('Error handling failed:', handlingError);
  }
}

/**
 * Validate that the application meets educational compliance requirements including FERPA,
 * COPPA, and accessibility standards. Ensures proper configuration for educational data
 * protection and student privacy.
 * 
 * @returns Promise resolving to true if all compliance checks pass
 */
async function validateEducationalCompliance(): Promise<boolean> {
  try {
    // Validate FERPA compliance for student data protection and privacy
    const ferpaCompliant = APP_CONFIG.features.dataProtection && 
                          APP_CONFIG.encryption.enabled &&
                          APP_CONFIG.audit.enabled;
    
    // Check COPPA compliance for children under 13 data handling
    const coppaCompliant = APP_CONFIG.features.parentalConsent &&
                          APP_CONFIG.privacy.coppaCompliant;
    
    // Verify WCAG 2.1 AA accessibility compliance for educational inclusivity
    const accessibilityCompliant = APP_CONFIG.features.accessibility &&
                                   APP_CONFIG.theme.highContrast;
    
    // Validate encryption implementation for sensitive educational data
    const encryptionValid = APP_CONFIG.encryption.enabled &&
                           APP_CONFIG.encryption.algorithm === 'AES-256-GCM';
    
    // Check role-based access control configuration for educational hierarchy
    const rbacConfigured = APP_CONFIG.auth.rbac.enabled &&
                          APP_CONFIG.auth.rbac.hierarchical;
    
    // Verify audit logging capability for educational compliance tracking
    const auditLoggingEnabled = APP_CONFIG.audit.enabled &&
                               APP_CONFIG.audit.retention >= 365; // 1 year minimum
    
    // Validate offline data protection and sync security measures
    const offlineSecurityValid = PWA_CONFIG.offline.encryptionEnabled &&
                                PWA_CONFIG.offline.auditTrail;
    
    // Return comprehensive compliance validation results
    const allCompliant = ferpaCompliant && coppaCompliant && accessibilityCompliant &&
                        encryptionValid && rbacConfigured && auditLoggingEnabled &&
                        offlineSecurityValid;
    
    if (allCompliant) {
      console.log('Educational compliance validation passed');
    } else {
      console.warn('Educational compliance validation failed:', {
        ferpaCompliant,
        coppaCompliant,
        accessibilityCompliant,
        encryptionValid,
        rbacConfigured,
        auditLoggingEnabled,
        offlineSecurityValid
      });
    }
    
    return allCompliant;
  } catch (error) {
    console.error('Compliance validation failed:', error);
    return false;
  }
}

/**
 * Set up PWA lifecycle management including installation prompts, update handling, and
 * offline capability establishment for educational environments. Coordinates service
 * worker events and user experience optimization.
 * 
 * @returns Promise that resolves when PWA lifecycle setup is complete
 */
async function setupPWALifecycle(): Promise<void> {
  try {
    // Register service worker with educational context and configuration
    if ('serviceWorker' in navigator && PWA_CONFIG.serviceWorker.enabled) {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: PWA_CONFIG.serviceWorker.scope,
        updateViaCache: 'none'
      });
      
      console.log('Service worker registered for educational PWA');
      
      // Set up service worker update detection and management
      registration.addEventListener('updatefound', () => {
        console.log('Educational system update detected');
        
        const newWorker = registration.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              console.log('Educational system update ready');
              
              if (EDUCATIONAL_ANALYTICS_ENABLED) {
                trackEvent('sw_update_ready', {
                  category: 'pwa',
                  label: 'service_worker',
                  value: 1
                });
              }
            }
          });
        }
      });
      
      // Configure push notification handling for educational communication
      if (PWA_CONFIG.notifications.pushEnabled && 'PushManager' in window) {
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: PWA_CONFIG.notifications.vapidKey
        });
        
        console.log('Push notifications configured for educational alerts');
      }
    }
    
    // Set up PWA installation prompt with educational onboarding
    let deferredPrompt: any = null;
    
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      
      console.log('PWA installation prompt available for educational environment');
      
      if (EDUCATIONAL_ANALYTICS_ENABLED) {
        trackEvent('pwa_install_prompt_shown', {
          category: 'pwa',
          label: 'installation',
          value: 1
        });
      }
    });
    
    // Initialize offline capability monitoring and status reporting
    window.addEventListener('online', () => {
      console.log('Educational system back online');
      
      if (EDUCATIONAL_ANALYTICS_ENABLED) {
        trackEvent('network_online', {
          category: 'connectivity',
          label: 'status_change',
          value: 1
        });
      }
    });
    
    window.addEventListener('offline', () => {
      console.log('Educational system operating offline');
      
      if (EDUCATIONAL_ANALYTICS_ENABLED) {
        trackEvent('network_offline', {
          category: 'connectivity',
          label: 'status_change',
          value: 1
        });
      }
    });
    
    // Establish PWA performance monitoring for educational requirements
    if (EDUCATIONAL_ANALYTICS_ENABLED && 'performance' in window) {
      const performanceObserver = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          if (entry.entryType === 'navigation') {
            const navigationEntry = entry as PerformanceNavigationTiming;
            
            trackEvent('pwa_performance', {
              category: 'performance',
              label: 'page_load',
              value: Math.round(navigationEntry.loadEventEnd - navigationEntry.loadEventStart)
            });
          }
        });
      });
      
      performanceObserver.observe({ entryTypes: ['navigation'] });
    }
    
    console.log('PWA lifecycle setup completed for educational environment');
  } catch (error) {
    console.error('PWA lifecycle setup failed:', error);
    throw error;
  }
}

/**
 * Initialize analytics tracking specifically for educational environments with privacy-compliant
 * data collection, role-based usage tracking, and educational workflow optimization metrics.
 */
async function initializeEducationalAnalytics(): Promise<void> {
  try {
    // Configure analytics service with educational privacy compliance
    console.log('Initializing educational analytics with privacy compliance');
    
    // Set up role-based usage tracking for educational workflows
    await trackEvent('app_start', {
      category: 'system',
      label: 'application_launch',
      value: 1,
      custom_parameters: {
        environment: APP_CONFIG.environment,
        version: APP_CONFIG.app.version,
        offline_capable: PWA_CONFIG.offline.enabled
      }
    });
    
    // Initialize PWA performance metrics for educational device optimization
    if ('performance' in window) {
      const performanceData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      
      if (performanceData) {
        await trackEvent('performance_metrics', {
          category: 'performance',
          label: 'initial_load',
          value: Math.round(performanceData.loadEventEnd - performanceData.loadEventStart),
          custom_parameters: {
            dom_content_loaded: Math.round(performanceData.domContentLoadedEventEnd - performanceData.domContentLoadedEventStart),
            first_paint: Math.round(performanceData.loadEventStart - performanceData.navigationStart)
          }
        });
      }
    }
    
    // Configure offline operation analytics for educational continuity tracking
    if (!navigator.onLine) {
      await trackEvent('offline_app_start', {
        category: 'offline',
        label: 'offline_launch',
        value: 1
      });
    }
    
    // Set up educational feature adoption and usage pattern tracking
    // This is handled by individual components and contexts
    
    // Initialize accessibility usage analytics for educational compliance
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await trackEvent('accessibility_preference', {
        category: 'accessibility',
        label: 'reduced_motion',
        value: 1
      });
    }
    
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      await trackEvent('accessibility_preference', {
        category: 'accessibility',
        label: 'dark_mode',
        value: 1
      });
    }
    
    console.log('Educational analytics initialized successfully');
  } catch (error) {
    console.error('Educational analytics initialization failed:', error);
    // Don't fail app initialization if analytics fails
  }
}

/**
 * Main Application component serving as the root of the School Management System PWA
 * with comprehensive context provider coordination, service worker integration, and
 * educational compliance foundation.
 */
const App: React.FC = () => {
  // Application initialization and loading state management
  const [appState, setAppState] = useState<AppState>({
    isInitialized: false,
    isLoading: true,
    hasError: false,
    initializationProgress: 0,
    errorMessage: null,
    serviceWorkerReady: false,
    pwaInstallPromptReady: false,
    complianceValidated: false,
    analyticsInitialized: false
  });

  // PWA initialization and service worker registration effect
  useEffect(() => {
    let initializationTimeout: NodeJS.Timeout;
    let isMounted = true;

    const performInitialization = async () => {
      try {
        setAppState(prev => ({ ...prev, initializationProgress: 10 }));

        // Step 1: Validate educational compliance requirements
        console.log('Validating educational compliance...');
        const complianceValid = await validateEducationalCompliance();
        
        if (!isMounted) return;
        setAppState(prev => ({ 
          ...prev, 
          complianceValidated: complianceValid,
          initializationProgress: 25 
        }));

        // Step 2: Set up PWA lifecycle management
        console.log('Setting up PWA lifecycle...');
        await setupPWALifecycle();
        
        if (!isMounted) return;
        setAppState(prev => ({ 
          ...prev, 
          serviceWorkerReady: true,
          initializationProgress: 50 
        }));

        // Step 3: Initialize application core
        console.log('Initializing application core...');
        await initializeApplication();
        
        if (!isMounted) return;
        setAppState(prev => ({ 
          ...prev, 
          initializationProgress: 75 
        }));

        // Step 4: Complete initialization
        console.log('Completing initialization...');
        
        if (!isMounted) return;
        setAppState(prev => ({
          ...prev,
          isInitialized: true,
          isLoading: false,
          initializationProgress: 100,
          analyticsInitialized: EDUCATIONAL_ANALYTICS_ENABLED
        }));

        console.log('School Management System PWA initialized successfully');

      } catch (error) {
        console.error('Application initialization failed:', error);
        
        if (!isMounted) return;
        
        setAppState(prev => ({
          ...prev,
          hasError: true,
          isLoading: false,
          errorMessage: error instanceof Error ? error.message : ERROR_BOUNDARY_FALLBACK
        }));

        // Handle initialization error with educational context
        await handleApplicationError(
          error instanceof Error ? error : new Error('Unknown initialization error'),
          'app_initialization'
        );
      }
    };

    // Set initialization timeout to prevent hanging
    initializationTimeout = setTimeout(() => {
      if (!appState.isInitialized && isMounted) {
        console.warn('Application initialization timeout');
        setAppState(prev => ({
          ...prev,
          hasError: true,
          isLoading: false,
          errorMessage: 'Application initialization timed out. Please refresh the page.'
        }));
      }
    }, APP_INITIALIZATION_TIMEOUT);

    // Start initialization
    performInitialization();

    // Cleanup function
    return () => {
      isMounted = false;
      if (initializationTimeout) {
        clearTimeout(initializationTimeout);
      }
    };
  }, []);

  // Handle initialization errors
  const handleInitializationError = (error: Error, errorInfo: any) => {
    console.error('App initialization error:', error, errorInfo);
    
    setAppState(prev => ({
      ...prev,
      hasError: true,
      isLoading: false,
      errorMessage: error.message || ERROR_BOUNDARY_FALLBACK
    }));

    // Log error for educational compliance
    handleApplicationError(error, 'initialization_error_boundary');
  };

  // Show loading state during initialization
  if (appState.isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]">
            <span className="sr-only">Loading...</span>
          </div>
          <div className="mt-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Initializing School Management System
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Setting up educational environment...
            </p>
            <div className="mt-2 w-64 bg-gray-200 rounded-full h-2.5 dark:bg-gray-700 mx-auto">
              <div 
                className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                style={{ width: `${appState.initializationProgress}%` }}
              ></div>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {appState.initializationProgress}% Complete
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Show error state if initialization failed
  if (appState.hasError) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
            <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
            Initialization Error
          </h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
            {appState.errorMessage}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Refresh Page
          </button>
        </div>
      </div>
    );
  }

  // Render main application with context providers in optimal order
  return (
    <StrictMode>
      <ErrorBoundary
        onError={handleInitializationError}
        fallback={
          <div className="flex items-center justify-center min-h-screen bg-gray-50">
            <div className="text-center">
              <h1 className="text-xl font-semibold text-gray-900 mb-2">
                Something went wrong
              </h1>
              <p className="text-gray-600 mb-4">
                Please refresh the page and try again.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Refresh Page
              </button>
            </div>
          </div>
        }
      >
        {/* Context providers in optimal order for educational operations */}
        <ThemeProvider>
          <AuthProvider>
            <OfflineProvider>
              <SyncProvider>
                <NotificationProvider>
                  <Layout>
                    <Suspense
                      fallback={
                        <div className="flex items-center justify-center h-64">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                          <span className="ml-2 text-sm text-gray-600">Loading...</span>
                        </div>
                      }
                    >
                      <AppRouter />
                    </Suspense>
                  </Layout>
                </NotificationProvider>
              </SyncProvider>
            </OfflineProvider>
          </AuthProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </StrictMode>
  );
};

export default App;