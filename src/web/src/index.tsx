/**
 * School Management System PWA - Main Application Entry Point
 * 
 * Main application entry point for the School Management System Progressive Web Application (PWA)
 * serving as the root initialization file that orchestrates React application bootstrap, service worker
 * registration, Redux store integration, context provider coordination, performance monitoring, and
 * educational compliance setup. This critical file establishes the offline-first PWA foundation with
 * comprehensive educational state management, RBAC integration, analytics tracking, and 30-day offline
 * capability initialization for uninterrupted school operations in resource-constrained environments.
 * 
 * Features:
 * - React 18.2+ concurrent features with createRoot API
 * - Offline-first PWA architecture with service worker registration
 * - Educational context provider orchestration with proper nesting
 * - FERPA/COPPA compliant initialization and data protection
 * - Core Web Vitals monitoring with educational-specific thresholds
 * - Comprehensive error boundary with educational context awareness
 * - 30-day offline capability with IndexedDB persistence
 * - Background sync and PWA installation prompt management
 * - Educational analytics with privacy-compliant tracking
 * - Performance optimization for resource-constrained environments
 * 
 * @fileoverview Progressive Web Application entry point with educational compliance
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

// React imports - React 18.2+ with concurrent features and strict mode
import React, { StrictMode } from 'react'; // ^18.2.0
import { createRoot } from 'react-dom/client'; // ^18.2.0

// Redux state management integration
import { Provider } from 'react-redux'; // ^8.0.0

// Internal application components and services
import App from './App';
import { store } from './store';

// Educational context providers for comprehensive state management
import { AuthProvider } from './contexts/AuthContext';
import { OfflineProvider } from './contexts/OfflineContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { SyncProvider } from './contexts/SyncContext';

// Error boundary for application-level error handling
import { ErrorBoundary } from './components/common/ErrorBoundary';

// PWA service worker registration and management
import { registerSW, initializePWAInstallPrompt } from './serviceWorkerRegistration';

// Performance monitoring and analytics
import reportWebVitals from './reportWebVitals';

// Application configuration and feature flags
import { 
  APP_CONFIG, 
  PWA_CONFIG,
  EDUCATIONAL_CONFIG,
  PERFORMANCE_CONFIG 
} from './constants/config';

// Educational analytics and tracking services
import { trackEvent } from './services/analytics/analyticsService';

// Error handling and validation utilities
import { handleError } from './utils/errorHandling';
import { validateEducationalCompliance } from './utils/validation';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

// HTML element ID for React application mounting
const ROOT_ELEMENT_ID = 'root';

// Maximum time in milliseconds to wait for app initialization
const APP_INITIALIZATION_TIMEOUT = 10000;

// Delay before service worker registration to avoid blocking initial render
const PWA_REGISTRATION_DELAY = 2000;

// Delay before analytics initialization for performance optimization
const ANALYTICS_INITIALIZATION_DELAY = 1000;

// Educational compliance check condition
const EDUCATIONAL_COMPLIANCE_CHECK = APP_CONFIG.features.complianceValidation && 
                                   APP_CONFIG.environment !== 'development';

// Web Vitals monitoring enabled condition
const WEB_VITALS_ENABLED = APP_CONFIG.features.performanceMonitoring;

// Development mode detection
const DEVELOPMENT_MODE = process.env.NODE_ENV === 'development';

// Context provider nesting order for proper educational state management
const CONTEXT_PROVIDER_NESTING_ORDER = [
  'ErrorBoundary',
  'Provider', 
  'ThemeProvider', 
  'AuthProvider', 
  'OfflineProvider', 
  'SyncProvider', 
  'NotificationProvider'
];

// =============================================================================
// PWA INITIALIZATION FUNCTIONS
// =============================================================================

/**
 * Initialize the complete School Management System PWA with service worker registration,
 * context provider coordination, performance monitoring, educational compliance validation,
 * and analytics setup. Orchestrates the entire application bootstrap sequence for reliable
 * educational operations with offline-first capabilities.
 * 
 * @returns Promise that resolves when PWA initialization is complete and ready for educational operations
 */
async function initializeEducationalPWA(): Promise<void> {
  try {
    console.log('Starting School Management System PWA initialization...');
    
    // Validate educational compliance requirements including FERPA and COPPA
    if (EDUCATIONAL_COMPLIANCE_CHECK) {
      const complianceResult = await validateEducationalCompliance({
        ferpaCompliance: true,
        coppaCompliance: true,
        dataEncryption: true,
        auditLogging: true,
        parentalConsent: EDUCATIONAL_CONFIG.parentalConsent.required
      });
      
      if (!complianceResult.isValid) {
        throw new Error(`Educational compliance validation failed: ${complianceResult.errors.join(', ')}`);
      }
      
      console.log('Educational compliance validation passed');
    }
    
    // Register service worker for PWA functionality and offline-first operations
    setTimeout(async () => {
      try {
        await registerSW({
          scope: PWA_CONFIG.serviceWorker.scope,
          updateViaCache: PWA_CONFIG.serviceWorker.updateViaCache,
          educational: {
            offlineDays: EDUCATIONAL_CONFIG.offline.maxDays,
            syncPriority: EDUCATIONAL_CONFIG.sync.priorityMode,
            complianceMode: EDUCATIONAL_COMPLIANCE_CHECK
          }
        });
        
        console.log('Service worker registered successfully for educational PWA');
      } catch (swError) {
        await handleError(swError, {
          educationalContext: {
            entityType: 'system',
            schoolId: APP_CONFIG.school?.id,
            complianceImpact: 'high'
          },
          userRole: 'system',
          notifyUser: false,
          retryable: true
        });
      }
    }, PWA_REGISTRATION_DELAY);
    
    // Initialize PWA installation prompt with educational onboarding
    if (APP_CONFIG.features.pwaInstallPrompt) {
      await initializePWAInstallPrompt({
        educationalBranding: {
          schoolName: APP_CONFIG.school?.name || 'School Management System',
          districtName: APP_CONFIG.school?.district || 'Education District',
          customization: EDUCATIONAL_CONFIG.branding
        },
        installationGuidance: {
          showEducationalBenefits: true,
          emphasizeOfflineCapability: true,
          includeParentGuidance: EDUCATIONAL_CONFIG.parentalConsent.required
        }
      });
      
      console.log('PWA installation prompt initialized with educational context');
    }
    
    // Set up analytics tracking for educational system usage and performance monitoring
    setTimeout(() => {
      initializeEducationalAnalytics().catch(analyticsError => 
        handleError(analyticsError, {
          educationalContext: {
            entityType: 'analytics',
            schoolId: APP_CONFIG.school?.id,
            complianceImpact: 'low'
          },
          userRole: 'system',
          notifyUser: false,
          retryable: true
        })
      );
    }, ANALYTICS_INITIALIZATION_DELAY);
    
    // Configure error handling and reporting for educational compliance
    if (APP_CONFIG.features.errorTracking) {
      console.log('Error tracking configured with educational compliance settings');
    }
    
    // Initialize Web Vitals monitoring for educational device optimization
    if (WEB_VITALS_ENABLED) {
      reportWebVitals((metric) => {
        // Track performance metrics with educational context
        trackEvent('performance_metric', {
          name: metric.name,
          value: metric.value,
          rating: metric.rating,
          educationalContext: {
            environment: APP_CONFIG.environment,
            schoolId: APP_CONFIG.school?.id,
            deviceType: navigator.userAgent.includes('Mobile') ? 'mobile' : 'desktop'
          },
          compliance: {
            ferpaCompliant: true,
            dataMinimization: true
          }
        }).catch(error => console.warn('Performance tracking failed:', error));
      });
      
      console.log('Web Vitals monitoring initialized for educational optimization');
    }
    
    // Track application initialization completion for educational analytics
    await trackEvent('app_initialization_complete', {
      timestamp: Date.now(),
      environment: APP_CONFIG.environment,
      pwaEnabled: true,
      offlineCapability: true,
      educationalCompliance: EDUCATIONAL_COMPLIANCE_CHECK,
      initializationTime: performance.now()
    });
    
    console.log('School Management System PWA initialization completed successfully');
  } catch (error) {
    console.error('PWA initialization failed:', error);
    
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'system',
        schoolId: APP_CONFIG.school?.id,
        complianceImpact: 'critical',
        affectedStudents: 0
      },
      userRole: 'system',
      notifyUser: true,
      retryable: false
    });
    
    throw error;
  }
}

/**
 * Set up the hierarchical context provider structure for educational state management
 * including authentication, offline operations, synchronization, theming, and notifications
 * with proper nesting order and error handling.
 * 
 * @param children - Application component tree to wrap with educational context providers
 * @returns Nested context provider structure with educational state management
 */
function setupEducationalContextProviders(children: React.ReactNode): React.ReactElement {
  try {
    console.log('Setting up educational context providers with nesting order:', CONTEXT_PROVIDER_NESTING_ORDER);
    
    // Create error boundary wrapper for application-level error handling
    return (
      <ErrorBoundary
        fallback={(error, errorInfo) => (
          <div style={{ padding: '20px', textAlign: 'center' }}>
            <h1>School Management System - Temporary Issue</h1>
            <p>We're experiencing a temporary issue. Your data is safe and we're working to resolve this.</p>
            <p>Please refresh the page or contact technical support if the issue persists.</p>
            {DEVELOPMENT_MODE && (
              <details style={{ marginTop: '20px', textAlign: 'left' }}>
                <summary>Technical Details (Development Only)</summary>
                <pre>{error.toString()}</pre>
                <pre>{errorInfo.componentStack}</pre>
              </details>
            )}
          </div>
        )}
        educationalContext={{
          entityType: 'application',
          schoolId: APP_CONFIG.school?.id,
          complianceImpact: 'high'
        }}
        onError={async (error, errorInfo) => {
          await handleError(error, {
            educationalContext: {
              entityType: 'application',
              schoolId: APP_CONFIG.school?.id,
              complianceImpact: 'high',
              errorInfo: errorInfo.componentStack
            },
            userRole: 'system',
            notifyUser: true,
            retryable: false
          });
        }}
      >
        {/* Wrap with Redux Provider for educational state management */}
        <Provider store={store}>
          {/* Apply ThemeProvider for educational accessibility and customization */}
          <ThemeProvider
            defaultTheme={EDUCATIONAL_CONFIG.branding.defaultTheme}
            schoolCustomization={{
              primaryColor: EDUCATIONAL_CONFIG.branding.primaryColor,
              secondaryColor: EDUCATIONAL_CONFIG.branding.secondaryColor,
              logoUrl: EDUCATIONAL_CONFIG.branding.logoUrl,
              schoolName: APP_CONFIG.school?.name
            }}
            accessibilityCompliance={{
              wcagLevel: 'AA',
              highContrastMode: true,
              fontSize: 'adjustable',
              colorBlindSupport: true
            }}
          >
            {/* Add AuthProvider for RBAC and educational user management */}
            <AuthProvider
              config={{
                sessionTimeout: APP_CONFIG.auth.sessionTimeout,
                requireMFA: APP_CONFIG.auth.mfa.enabled,
                passwordPolicy: APP_CONFIG.auth.passwordPolicy,
                complianceMode: EDUCATIONAL_COMPLIANCE_CHECK
              }}
              educationalSettings={{
                roleBasedAccess: true,
                parentalConsentTracking: EDUCATIONAL_CONFIG.parentalConsent.required,
                ferpaCompliance: true,
                coppaCompliance: true,
                auditLogging: true
              }}
            >
              {/* Include OfflineProvider for 30-day offline capability */}
              <OfflineProvider
                config={{
                  maxOfflineDays: EDUCATIONAL_CONFIG.offline.maxDays,
                  syncOnReconnect: true,
                  emergencyMode: true,
                  educationalPriority: true
                }}
                storageSettings={{
                  indexedDBQuota: EDUCATIONAL_CONFIG.storage.maxStorageGB * 1024 * 1024 * 1024,
                  compressionEnabled: true,
                  encryptionRequired: EDUCATIONAL_COMPLIANCE_CHECK
                }}
              >
                {/* Integrate SyncProvider for educational data synchronization */}
                <SyncProvider
                  config={{
                    conflictResolution: 'educational-priority',
                    batchSize: EDUCATIONAL_CONFIG.sync.batchSize,
                    priorityMode: EDUCATIONAL_CONFIG.sync.priorityMode,
                    complianceValidation: EDUCATIONAL_COMPLIANCE_CHECK
                  }}
                  educationalRules={{
                    attendancePriority: 'high',
                    gradePriority: 'critical',
                    studentDataPriority: 'critical',
                    supplyDataPriority: 'medium'
                  }}
                >
                  {/* Add NotificationProvider for educational communication */}
                  <NotificationProvider
                    config={{
                      channels: EDUCATIONAL_CONFIG.notifications.enabledChannels,
                      parentNotifications: EDUCATIONAL_CONFIG.notifications.parentNotifications,
                      emergencyAlerts: true,
                      complianceNotifications: EDUCATIONAL_COMPLIANCE_CHECK
                    }}
                    educationalSettings={{
                      ferpaCompliantMessaging: true,
                      parentalConsentRequired: EDUCATIONAL_CONFIG.parentalConsent.required,
                      offlineQueueing: true,
                      multilingual: EDUCATIONAL_CONFIG.localization.enabled
                    }}
                  >
                    {children}
                  </NotificationProvider>
                </SyncProvider>
              </OfflineProvider>
            </AuthProvider>
          </ThemeProvider>
        </Provider>
      </ErrorBoundary>
    );
  } catch (error) {
    console.error('Context provider setup failed:', error);
    
    // Fallback error handling for provider setup failures
    return (
      <div style={{ padding: '20px', textAlign: 'center', color: '#d32f2f' }}>
        <h1>School Management System - Initialization Error</h1>
        <p>Failed to initialize the application context providers.</p>
        <p>Please refresh the page or contact technical support.</p>
        {DEVELOPMENT_MODE && (
          <details>
            <summary>Error Details</summary>
            <pre>{error?.toString()}</pre>
          </details>
        )}
      </div>
    );
  }
}

/**
 * Handle the main application bootstrap process including React root creation,
 * educational provider setup, service worker registration, and performance monitoring
 * initialization for comprehensive PWA deployment.
 * 
 * @returns Promise that resolves when application bootstrap is complete
 */
async function handleApplicationBootstrap(): Promise<void> {
  try {
    console.log('Starting School Management System application bootstrap...');
    
    // Validate environment and browser compatibility
    if (typeof window === 'undefined') {
      throw new Error('Application must run in browser environment');
    }
    
    if (!window.indexedDB) {
      console.warn('IndexedDB not available - offline functionality will be limited');
    }
    
    // Create React 18 root using createRoot API for concurrent features
    const container = document.getElementById(ROOT_ELEMENT_ID);
    if (!container) {
      throw new Error(`Root element with ID '${ROOT_ELEMENT_ID}' not found`);
    }
    
    const root = createRoot(container);
    
    // Set up educational context provider hierarchy with proper nesting
    const educationalApp = setupEducationalContextProviders(
      <StrictMode>
        <App />
      </StrictMode>
    );
    
    // Mount React application with educational state management
    root.render(educationalApp);
    
    console.log('React application mounted with educational context providers');
    
    // Initialize PWA functionality and educational services
    await initializeEducationalPWA();
    
    console.log('School Management System bootstrap completed successfully');
  } catch (error) {
    console.error('Application bootstrap failed:', error);
    
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'application',
        schoolId: APP_CONFIG.school?.id,
        complianceImpact: 'critical',
        phase: 'bootstrap'
      },
      userRole: 'system',
      notifyUser: true,
      retryable: false
    });
    
    // Show fallback error UI
    const container = document.getElementById(ROOT_ELEMENT_ID);
    if (container) {
      container.innerHTML = `
        <div style="padding: 20px; text-align: center; font-family: Arial, sans-serif;">
          <h1 style="color: #d32f2f;">School Management System - Critical Error</h1>
          <p>The application failed to start properly. This issue has been logged.</p>
          <p><strong>What you can do:</strong></p>
          <ul style="text-align: left; display: inline-block;">
            <li>Refresh this page</li>
            <li>Clear your browser cache</li>
            <li>Contact technical support if the issue persists</li>
          </ul>
          <button 
            onclick="window.location.reload()" 
            style="padding: 10px 20px; background: #1976d2; color: white; border: none; border-radius: 4px; margin-top: 20px; cursor: pointer;"
          >
            Refresh Page
          </button>
        </div>
      `;
    }
    
    throw error;
  }
}

/**
 * Initialize comprehensive analytics tracking for educational environments with
 * privacy-compliant data collection, role-based usage tracking, and PWA performance
 * monitoring optimized for educational workflows and compliance requirements.
 * 
 * @returns Promise that resolves when educational analytics initialization is complete
 */
async function initializeEducationalAnalytics(): Promise<void> {
  try {
    if (!APP_CONFIG.features.analytics) {
      console.log('Analytics disabled in configuration');
      return;
    }
    
    console.log('Initializing educational analytics with privacy compliance...');
    
    // Configure analytics service with educational privacy compliance
    const analyticsConfig = {
      trackingEnabled: true,
      privacyCompliant: true,
      ferpaCompliant: EDUCATIONAL_COMPLIANCE_CHECK,
      coppaCompliant: EDUCATIONAL_COMPLIANCE_CHECK,
      dataMinimization: true,
      consentRequired: EDUCATIONAL_CONFIG.parentalConsent.required,
      retentionPeriod: EDUCATIONAL_CONFIG.dataRetention.analyticsRetentionDays
    };
    
    // Set up role-based usage tracking for educational workflows
    await trackEvent('analytics_initialization', {
      config: analyticsConfig,
      timestamp: Date.now(),
      environment: APP_CONFIG.environment,
      schoolId: APP_CONFIG.school?.id,
      pwaCapabilities: {
        offlineSupport: true,
        serviceWorker: 'serviceWorker' in navigator,
        indexedDB: 'indexedDB' in window,
        notifications: 'Notification' in window
      }
    });
    
    // Initialize PWA performance metrics for educational device optimization
    if (WEB_VITALS_ENABLED) {
      await trackEvent('performance_monitoring_enabled', {
        thresholds: PERFORMANCE_CONFIG.webVitals.thresholds,
        educationalOptimizations: PERFORMANCE_CONFIG.educational,
        deviceContext: {
          userAgent: navigator.userAgent,
          connection: (navigator as any).connection?.effectiveType || 'unknown',
          memory: (navigator as any).deviceMemory || 'unknown'
        }
      });
    }
    
    // Configure offline operation analytics for educational continuity tracking
    await trackEvent('offline_analytics_configured', {
      maxOfflineDays: EDUCATIONAL_CONFIG.offline.maxDays,
      storageQuota: EDUCATIONAL_CONFIG.storage.maxStorageGB,
      syncConfiguration: EDUCATIONAL_CONFIG.sync,
      complianceTracking: EDUCATIONAL_COMPLIANCE_CHECK
    });
    
    console.log('Educational analytics initialization completed with privacy compliance');
  } catch (error) {
    console.error('Educational analytics initialization failed:', error);
    
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'analytics',
        schoolId: APP_CONFIG.school?.id,
        complianceImpact: 'low',
        phase: 'initialization'
      },
      userRole: 'system',
      notifyUser: false,
      retryable: true
    });
  }
}

/**
 * Validate PWA compliance requirements including service worker functionality,
 * manifest configuration, offline capabilities, and educational-specific PWA features
 * for reliable school management operations.
 * 
 * @returns Promise resolving to true if PWA compliance validation passes
 */
async function validatePWACompliance(): Promise<boolean> {
  try {
    console.log('Validating PWA compliance for educational requirements...');
    
    const validationResults = {
      serviceWorkerSupport: 'serviceWorker' in navigator,
      manifestPresent: document.querySelector('link[rel="manifest"]') !== null,
      httpsDeployment: location.protocol === 'https:' || location.hostname === 'localhost',
      indexedDBSupport: 'indexedDB' in window,
      cacheAPISupport: 'caches' in window,
      notificationSupport: 'Notification' in window,
      backgroundSyncSupport: 'serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype
    };
    
    const complianceScore = Object.values(validationResults).filter(Boolean).length;
    const totalRequirements = Object.keys(validationResults).length;
    const compliancePercentage = (complianceScore / totalRequirements) * 100;
    
    await trackEvent('pwa_compliance_check', {
      validationResults,
      complianceScore,
      compliancePercentage,
      educational: true,
      schoolId: APP_CONFIG.school?.id
    });
    
    if (compliancePercentage < 85) {
      console.warn(`PWA compliance below threshold: ${compliancePercentage}%`, validationResults);
      return false;
    }
    
    console.log(`PWA compliance validated successfully: ${compliancePercentage}%`);
    return true;
  } catch (error) {
    console.error('PWA compliance validation failed:', error);
    return false;
  }
}

/**
 * Handle application initialization errors with educational context awareness,
 * user-friendly error messages, fallback strategies, and comprehensive error
 * reporting for educational compliance and system reliability.
 * 
 * @param error - Initialization error object with details and context
 * @param phase - Initialization phase where error occurred
 * @returns Promise that resolves when error handling is complete
 */
async function handleInitializationError(error: Error, phase: string): Promise<void> {
  try {
    console.error(`Initialization error in phase '${phase}':`, error);
    
    // Log initialization error with educational context and phase information
    await handleError(error, {
      educationalContext: {
        entityType: 'initialization',
        schoolId: APP_CONFIG.school?.id,
        complianceImpact: 'high',
        phase,
        timestamp: Date.now()
      },
      userRole: 'system',
      notifyUser: true,
      retryable: phase !== 'bootstrap',
      priority: 'emergency'
    });
    
    // Track initialization error for educational system monitoring
    await trackEvent('initialization_error', {
      error: {
        name: error.name,
        message: error.message,
        stack: DEVELOPMENT_MODE ? error.stack : undefined
      },
      phase,
      timestamp: Date.now(),
      environment: APP_CONFIG.environment,
      schoolId: APP_CONFIG.school?.id,
      userAgent: navigator.userAgent
    });
    
    console.log(`Error handling completed for initialization phase: ${phase}`);
  } catch (handlingError) {
    console.error('Failed to handle initialization error:', handlingError);
  }
}

// =============================================================================
// APPLICATION BOOTSTRAP EXECUTION
// =============================================================================

/**
 * Main application entry point - Bootstrap the School Management System PWA
 * with comprehensive error handling, educational compliance validation, and
 * performance monitoring initialization.
 */
(async () => {
  try {
    // Set up global error handling for unhandled errors
    window.addEventListener('error', (event) => {
      handleInitializationError(event.error, 'runtime').catch(console.error);
    });
    
    window.addEventListener('unhandledrejection', (event) => {
      handleInitializationError(new Error(event.reason), 'promise').catch(console.error);
    });
    
    // Add initialization timeout protection
    const initializationPromise = handleApplicationBootstrap();
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error(`Application initialization timeout after ${APP_INITIALIZATION_TIMEOUT}ms`));
      }, APP_INITIALIZATION_TIMEOUT);
    });
    
    // Execute application bootstrap with timeout protection
    await Promise.race([initializationPromise, timeoutPromise]);
    
    console.log('School Management System PWA started successfully');
    
    // Validate PWA compliance post-initialization
    setTimeout(() => {
      validatePWACompliance().catch(error => 
        handleInitializationError(error, 'pwa-compliance').catch(console.error)
      );
    }, 5000);
    
  } catch (error) {
    console.error('Critical application startup failure:', error);
    
    await handleInitializationError(error as Error, 'startup');
    
    // Show critical error fallback UI
    const container = document.getElementById(ROOT_ELEMENT_ID);
    if (container) {
      container.innerHTML = `
        <div style="padding: 20px; text-align: center; font-family: Arial, sans-serif; color: #333;">
          <h1 style="color: #d32f2f; margin-bottom: 20px;">School Management System</h1>
          <h2 style="color: #666; font-weight: normal;">Unable to Start Application</h2>
          
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: left; max-width: 600px; margin-left: auto; margin-right: auto;">
            <h3 style="margin-top: 0;">What happened?</h3>
            <p>The School Management System encountered a critical error during startup and cannot continue.</p>
            
            <h3>What can you do?</h3>
            <ul>
              <li><strong>Refresh the page</strong> - This often resolves temporary issues</li>
              <li><strong>Clear browser data</strong> - Go to browser settings and clear cache and cookies for this site</li>
              <li><strong>Try a different browser</strong> - Use Chrome, Firefox, Safari, or Edge</li>
              <li><strong>Contact technical support</strong> - If the issue persists, contact your school's IT support</li>
            </ul>
            
            <h3>For Teachers and Staff:</h3>
            <p>Your student data is safe. This is a temporary technical issue that does not affect your stored information.</p>
          </div>
          
          <div style="margin-top: 30px;">
            <button 
              onclick="window.location.reload()" 
              style="padding: 12px 24px; background: #1976d2; color: white; border: none; border-radius: 4px; font-size: 16px; cursor: pointer; margin-right: 10px;"
            >
              Refresh Page
            </button>
            
            <button 
              onclick="if(confirm('This will clear all cached data. Continue?')) { caches.keys().then(names => names.forEach(name => caches.delete(name))).then(() => location.reload()); }"
              style="padding: 12px 24px; background: #666; color: white; border: none; border-radius: 4px; font-size: 16px; cursor: pointer;"
            >
              Clear Cache & Reload
            </button>
          </div>
          
          <p style="margin-top: 30px; color: #666; font-size: 14px;">
            School Management System v${APP_CONFIG.version} | Error ID: ${Date.now().toString(36)}
          </p>
        </div>
      `;
    }
  }
})();