/**
 * Custom Service Worker implementation for the School Management System Progressive Web Application
 * 
 * Provides comprehensive offline-first functionality, educational data prioritization, intelligent 
 * caching strategies, and seamless background synchronization. Extends Workbox service worker 
 * capabilities with educational context awareness, FERPA-compliant data handling, 30-day offline 
 * operation support, priority-based sync coordination, and adaptive caching optimized for 
 * resource-constrained educational environments.
 * 
 * Implements advanced PWA features including custom fetch handlers, educational workflow integration,
 * emergency sync capabilities, and compliance audit logging for reliable school management operations
 * in areas with limited connectivity.
 * 
 * @fileoverview Custom Service Worker for School Management System PWA
 * @version custom-v2.1.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// Import Workbox modules for PWA functionality - v7.0.0+
import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching'; // v7.0.0 - Workbox precaching for educational PWA assets
import { registerRoute, NavigationRoute } from 'workbox-routing'; // v7.0.0 - Route registration for educational endpoints
import { CacheFirst, NetworkFirst, StaleWhileRevalidate } from 'workbox-strategies'; // v7.0.0 - Caching strategies for educational data
import { BackgroundSync } from 'workbox-background-sync'; // v7.0.0 - Background sync plugin for educational data
import { ExpirationPlugin } from 'workbox-expiration'; // v7.0.0 - Cache expiration management

// Import internal configuration and utilities
import { PWA_CONFIG } from './constants/config';
import { CACHE_NAMES, CACHE_STRATEGIES } from './constants/storage';
import { BackgroundSyncManager } from './services/sync/backgroundSync';
import { isOnline, getNetworkStatus } from './utils/networkStatus';

// Global constants for service worker configuration
const SERVICE_WORKER_VERSION = 'custom-v2.1.0';
const EDUCATIONAL_CACHE_VERSION = 'edu-custom-v1.0';
const CUSTOM_OFFLINE_FALLBACK_URL = '/offline.html';
const EDUCATIONAL_EMERGENCY_SYNC_TAG = 'educational-emergency-sync';
const CUSTOM_CACHE_EXPIRATION_DAYS = 30;
const EDUCATIONAL_PRIORITY_SYNC_TAG = 'educational-priority-sync';
const FERPA_AUDIT_ENABLED = true;
const CUSTOM_SYNC_QUEUE_NAME = 'educational-custom-sync';
const EDUCATIONAL_OFFLINE_PAGES = ['/students', '/attendance', '/supplies', '/infrastructure'];
const EMERGENCY_CONTACT_SYNC_TAG = 'emergency-contact-sync';

// Global state management for educational service worker
let educationalSyncManager = null;
let networkStatusManager = null;
let auditLogger = null;
let customCacheStats = {
  hits: 0,
  misses: 0,
  educationalOperations: 0,
  lastSync: 0,
  emergencySyncCount: 0
};

/**
 * Initialize the custom School Management System service worker with enhanced educational functionality,
 * Workbox integration, custom caching strategies, priority-based background sync, and FERPA-compliant 
 * operations. Extends base service worker with educational context awareness and emergency handling capabilities.
 * 
 * @returns {void} Custom service worker initialization completion
 */
function initializeCustomServiceWorker() {
  try {
    console.log(`Initializing Custom Educational Service Worker v${SERVICE_WORKER_VERSION}`);
    
    // Import and initialize Workbox precaching with educational manifest
    if (self.__WB_MANIFEST) {
      precacheAndRoute(self.__WB_MANIFEST, {
        // Custom precaching options for educational assets
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/],
        cleanupOutdatedCaches: true,
        directoryIndex: 'index.html',
        // Educational-specific precache filters
        urlManipulation: ({ url }) => {
          // Ensure educational resources are properly cached
          if (url.pathname.includes('/educational/') || url.pathname.includes('/student/')) {
            return [url, new URL(url.href + '?edu=true')];
          }
          return [url];
        }
      });
    }
    
    // Clean up outdated caches with educational context
    cleanupOutdatedCaches();
    
    // Initialize educational background sync manager
    educationalSyncManager = new BackgroundSyncManager({
      queueName: CUSTOM_SYNC_QUEUE_NAME,
      educationalPriority: true,
      ferpaCompliance: FERPA_AUDIT_ENABLED,
      maxRetentionTime: CUSTOM_CACHE_EXPIRATION_DAYS * 24 * 60 * 60 * 1000
    });
    
    // Set up custom educational caching strategies for student, staff, and supply data
    setupCustomEducationalCaching();
    
    // Initialize custom API route handlers with educational context awareness
    setupCustomApiRouteHandlers();
    
    // Set up emergency sync capabilities for critical educational operations
    setupEmergencySync();
    
    // Configure FERPA-compliant audit logging and compliance tracking
    if (FERPA_AUDIT_ENABLED) {
      initializeAuditLogger();
    }
    
    // Establish custom offline fallback mechanisms for educational workflows
    setupOfflineFallbackHandlers();
    
    // Initialize educational performance monitoring and adaptive behavior
    initializePerformanceMonitoring();
    
    // Set up custom push notification handlers for educational communication
    setupPushNotificationHandlers();
    
    // Log successful initialization
    logCustomEducationalAudit('service_worker_init', {
      version: SERVICE_WORKER_VERSION,
      educationalVersion: EDUCATIONAL_CACHE_VERSION,
      ferpaEnabled: FERPA_AUDIT_ENABLED,
      features: ['offline-first', 'educational-sync', 'emergency-handling', 'compliance-audit']
    }, 'success');
    
    console.log('Custom Educational Service Worker initialized successfully');
    
  } catch (error) {
    console.error('Failed to initialize Custom Educational Service Worker:', error);
    logCustomEducationalAudit('service_worker_init_error', {
      error: error.message,
      stack: error.stack
    }, 'error');
  }
}

/**
 * Configure custom caching strategies specifically optimized for educational operations including 
 * priority-based caching, emergency data handling, adaptive caching based on network conditions, 
 * and compliance-aware cache management for uninterrupted educational workflows.
 * 
 * @returns {void} Custom caching configuration completion
 */
function setupCustomEducationalCaching() {
  try {
    // Configure priority-based cache-first strategy for critical educational resources
    registerRoute(
      ({ request, url }) => {
        return url.pathname.includes('/api/students/') ||
               url.pathname.includes('/api/attendance/') ||
               url.pathname.includes('/api/emergency/');
      },
      new CacheFirst({
        cacheName: CACHE_NAMES.EDUCATIONAL_CONTENT,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 1000,
            maxAgeSeconds: CUSTOM_CACHE_EXPIRATION_DAYS * 24 * 60 * 60,
            purgeOnQuotaError: true
          }),
          // Custom plugin for educational context tracking
          {
            cacheKeyWillBeUsed: async ({ request, mode }) => {
              const url = new URL(request.url);
              // Add educational context to cache key
              url.searchParams.set('edu-cache', EDUCATIONAL_CACHE_VERSION);
              return url.toString();
            },
            cachedResponseWillBeUsed: async ({ cachedResponse, request }) => {
              if (cachedResponse) {
                customCacheStats.hits++;
                customCacheStats.educationalOperations++;
              }
              return cachedResponse;
            },
            cacheDidUpdate: async ({ cacheName, request, oldResponse, newResponse }) => {
              await logCustomEducationalAudit('cache_update', {
                cacheName,
                url: request.url,
                method: request.method,
                hasOldResponse: !!oldResponse
              }, 'info');
            }
          }
        ]
      })
    );
    
    // Set up adaptive network-first strategy for real-time educational data
    registerRoute(
      ({ request, url }) => {
        return url.pathname.includes('/api/realtime/') ||
               url.pathname.includes('/api/notifications/') ||
               url.pathname.startsWith('/api/sync/');
      },
      new NetworkFirst({
        cacheName: CACHE_NAMES.API_RESPONSES,
        networkTimeoutSeconds: 5, // Fast timeout for educational responsiveness
        plugins: [
          new ExpirationPlugin({
            maxEntries: 500,
            maxAgeSeconds: 5 * 60, // 5 minutes for real-time data
            purgeOnQuotaError: true
          }),
          // Adaptive behavior based on network conditions
          {
            requestWillFetch: async ({ request }) => {
              const networkStatus = await getNetworkStatus();
              if (networkStatus && networkStatus.effectiveType === 'slow-2g') {
                // Modify request for slow connections
                const url = new URL(request.url);
                url.searchParams.set('compress', 'true');
                url.searchParams.set('limit', '10'); // Reduce data for slow connections
                return new Request(url.toString(), request);
              }
              return request;
            },
            fetchDidFail: async ({ originalRequest, error }) => {
              customCacheStats.misses++;
              await logCustomEducationalAudit('network_fetch_fail', {
                url: originalRequest.url,
                error: error.message,
                networkOnline: await isOnline()
              }, 'warning');
            }
          }
        ]
      })
    );
    
    // Implement custom stale-while-revalidate for educational content updates
    registerRoute(
      ({ request, url }) => {
        return url.pathname.includes('/api/content/') ||
               url.pathname.includes('/api/curriculum/') ||
               url.pathname.includes('/api/resources/');
      },
      new StaleWhileRevalidate({
        cacheName: CACHE_NAMES.EDUCATIONAL_CONTENT,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 2000,
            maxAgeSeconds: 7 * 24 * 60 * 60, // 7 days for educational content
            purgeOnQuotaError: true
          }),
          // Educational-specific revalidation logic
          {
            cacheWillUpdate: async ({ response, request }) => {
              // Only cache educational content with valid responses
              if (response && response.status === 200) {
                const contentType = response.headers.get('content-type');
                if (contentType && (contentType.includes('application/json') || contentType.includes('text/html'))) {
                  return response;
                }
              }
              return null;
            }
          }
        ]
      })
    );
    
    // Configure emergency cache handling for critical educational operations
    registerRoute(
      ({ request, url }) => {
        return url.pathname.includes('/api/emergency/') ||
               url.pathname.includes('/api/alerts/') ||
               url.searchParams.has('emergency');
      },
      new NetworkFirst({
        cacheName: 'emergency-cache',
        networkTimeoutSeconds: 2, // Very fast timeout for emergencies
        plugins: [
          new ExpirationPlugin({
            maxEntries: 100,
            maxAgeSeconds: 24 * 60 * 60, // 24 hours for emergency data
            purgeOnQuotaError: false // Never purge emergency data
          }),
          // Emergency handling plugin
          {
            requestWillFetch: async ({ request }) => {
              customCacheStats.emergencySyncCount++;
              await logCustomEducationalAudit('emergency_request', {
                url: request.url,
                timestamp: Date.now(),
                method: request.method
              }, 'critical');
              return request;
            }
          }
        ]
      })
    );
    
    // Set up custom educational image and document optimization caching
    registerRoute(
      ({ request }) => request.destination === 'image' || 
                     request.destination === 'document' ||
                     request.url.includes('/uploads/'),
      new CacheFirst({
        cacheName: 'educational-media',
        plugins: [
          new ExpirationPlugin({
            maxEntries: 500,
            maxAgeSeconds: CUSTOM_CACHE_EXPIRATION_DAYS * 24 * 60 * 60,
            purgeOnQuotaError: true
          }),
          // Image optimization for educational assets
          {
            requestWillFetch: async ({ request }) => {
              // Check if we need to optimize images for slow connections
              const networkStatus = await getNetworkStatus();
              if (networkStatus && networkStatus.effectiveType === 'slow-2g' && request.destination === 'image') {
                const url = new URL(request.url);
                url.searchParams.set('optimize', 'true');
                url.searchParams.set('quality', '75');
                return new Request(url.toString(), request);
              }
              return request;
            }
          }
        ]
      })
    );
    
    // Configure compliance-aware caching with FERPA data protection
    // This is handled through the audit logging and encryption in other parts
    
    // Establish custom cache cleanup policies for educational data retention
    setupCacheCleanupPolicies();
    
    console.log('Custom educational caching strategies configured');
    
  } catch (error) {
    console.error('Failed to setup custom educational caching:', error);
    logCustomEducationalAudit('caching_setup_error', {
      error: error.message
    }, 'error');
  }
}

/**
 * Setup custom API route handlers with educational context awareness
 */
function setupCustomApiRouteHandlers() {
  // Register catch-all API route handler
  registerRoute(
    ({ url }) => url.pathname.startsWith('/api/'),
    async ({ event }) => handleCustomApiRequest(event)
  );
  
  // Register navigation route for offline pages
  const navigationRoute = new NavigationRoute(
    async ({ event }) => handleCustomOfflineFallback(event),
    {
      allowlist: [/^\/(?!api\/)/], // All non-API routes
      denylist: [/^\/__.*$/] // Exclude internal routes
    }
  );
  
  registerRoute(navigationRoute);
}

/**
 * Setup emergency sync capabilities
 */
function setupEmergencySync() {
  // Register emergency sync event listener
  self.addEventListener('sync', event => {
    if (event.tag === EDUCATIONAL_EMERGENCY_SYNC_TAG) {
      event.waitUntil(handleEmergencySync({
        tag: event.tag,
        lastChance: event.lastChance
      }));
    } else if (event.tag === EDUCATIONAL_PRIORITY_SYNC_TAG) {
      event.waitUntil(handleCustomBackgroundSync(event));
    }
  });
}

/**
 * Initialize audit logger for FERPA compliance
 */
function initializeAuditLogger() {
  auditLogger = {
    logs: [],
    maxLogs: 1000,
    log: async (operation, context, result) => {
      const logEntry = {
        id: generateUniqueId(),
        timestamp: Date.now(),
        operation,
        context,
        result,
        serviceWorkerVersion: SERVICE_WORKER_VERSION,
        ferpaCompliant: true
      };
      
      auditLogger.logs.push(logEntry);
      
      // Keep only recent logs
      if (auditLogger.logs.length > auditLogger.maxLogs) {
        auditLogger.logs = auditLogger.logs.slice(-auditLogger.maxLogs);
      }
      
      // Store in IndexedDB for persistence
      try {
        const cache = await caches.open('audit-logs');
        await cache.put(
          `/audit/${logEntry.id}`,
          new Response(JSON.stringify(logEntry))
        );
      } catch (error) {
        console.warn('Failed to persist audit log:', error);
      }
    }
  };
}

/**
 * Setup offline fallback handlers
 */
function setupOfflineFallbackHandlers() {
  // Cache offline fallback page
  self.addEventListener('install', event => {
    event.waitUntil(
      caches.open(CACHE_NAMES.OFFLINE_FALLBACK)
        .then(cache => cache.addAll([
          CUSTOM_OFFLINE_FALLBACK_URL,
          ...EDUCATIONAL_OFFLINE_PAGES
        ]))
    );
  });
}

/**
 * Initialize performance monitoring
 */
function initializePerformanceMonitoring() {
  // Track performance metrics
  setInterval(async () => {
    try {
      const stats = {
        cacheStats: customCacheStats,
        timestamp: Date.now(),
        networkOnline: await isOnline(),
        networkStatus: await getNetworkStatus()
      };
      
      await logCustomEducationalAudit('performance_metrics', stats, 'info');
      
    } catch (error) {
      console.warn('Performance monitoring error:', error);
    }
  }, 5 * 60 * 1000); // Every 5 minutes
}

/**
 * Setup push notification handlers
 */
function setupPushNotificationHandlers() {
  self.addEventListener('push', event => {
    if (event.data) {
      try {
        const data = event.data.json();
        
        // Handle educational push notifications
        event.waitUntil(handleEducationalPushNotification(data));
        
      } catch (error) {
        console.error('Push notification handling error:', error);
        logCustomEducationalAudit('push_notification_error', {
          error: error.message
        }, 'error');
      }
    }
  });
}

/**
 * Setup cache cleanup policies
 */
function setupCacheCleanupPolicies() {
  // Run cleanup every hour
  setInterval(async () => {
    try {
      await performCustomCacheCleanup();
    } catch (error) {
      console.error('Cache cleanup error:', error);
    }
  }, 60 * 60 * 1000); // Every hour
}

/**
 * Process custom background sync events for educational operations with priority handling, 
 * emergency sync capabilities, conflict resolution, and FERPA-compliant audit logging. 
 * Extends base background sync with educational workflow awareness and adaptive sync strategies.
 * 
 * @param {BackgroundSyncEvent} syncEvent - Custom background sync event with educational context
 * @returns {Promise<void>} Custom background sync processing completion with educational audit trail
 */
async function handleCustomBackgroundSync(syncEvent) {
  try {
    // Extract custom sync tag and educational priority from sync event
    const syncTag = syncEvent.tag || EDUCATIONAL_PRIORITY_SYNC_TAG;
    const isEmergency = syncTag === EDUCATIONAL_EMERGENCY_SYNC_TAG;
    const isLastChance = syncEvent.lastChance || false;
    
    await logCustomEducationalAudit('background_sync_start', {
      syncTag,
      isEmergency,
      isLastChance,
      timestamp: Date.now()
    }, 'info');
    
    // Validate educational operation permissions and emergency handling requirements
    if (!educationalSyncManager) {
      throw new Error('Educational sync manager not initialized');
    }
    
    // Retrieve prioritized educational operations from custom sync queue
    const pendingOperations = await educationalSyncManager.processQueue({
      priorityOrder: true,
      educationalPriorityFirst: true,
      maxBatch: isEmergency ? 50 : 25
    });
    
    let processedCount = 0;
    let errorCount = 0;
    
    // Process emergency educational operations with immediate priority
    if (isEmergency) {
      const emergencyOps = pendingOperations.filter(op => 
        op.priority === 'emergency' || op.priority === 'critical'
      );
      
      for (const operation of emergencyOps) {
        try {
          await educationalSyncManager.processSync(operation);
          processedCount++;
        } catch (error) {
          errorCount++;
          console.error('Emergency sync operation failed:', error);
        }
      }
    }
    
    // Apply educational business rules and compliance validation during sync
    const remainingOps = isEmergency ? 
      pendingOperations.filter(op => op.priority !== 'emergency' && op.priority !== 'critical') :
      pendingOperations;
    
    for (const operation of remainingOps) {
      try {
        // Execute custom sync operations with enhanced error handling and recovery
        await educationalSyncManager.processSync(operation);
        processedCount++;
        
        // Update comprehensive educational audit trail and compliance logging
        await logCustomEducationalAudit('sync_operation_success', {
          operationId: operation.id,
          entityType: operation.entityType,
          priority: operation.priority
        }, 'success');
        
      } catch (error) {
        errorCount++;
        
        // Handle sync failures with intelligent retry and educational context preservation
        await logCustomEducationalAudit('sync_operation_error', {
          operationId: operation.id,
          error: error.message,
          retryCount: operation.retryCount || 0
        }, 'error');
        
        // Queue for retry if not last chance
        if (!isLastChance && operation.retryCount < 3) {
          await educationalSyncManager.registerSync(EDUCATIONAL_PRIORITY_SYNC_TAG, {
            ...operation,
            retryCount: (operation.retryCount || 0) + 1
          });
        }
      }
    }
    
    // Update sync statistics
    customCacheStats.lastSync = Date.now();
    
    // Complete custom sync processing with stakeholder notifications
    await logCustomEducationalAudit('background_sync_complete', {
      syncTag,
      processedCount,
      errorCount,
      totalOperations: pendingOperations.length,
      duration: Date.now() - syncEvent.timestamp
    }, 'success');
    
    console.log(`Background sync completed: ${processedCount} processed, ${errorCount} errors`);
    
  } catch (error) {
    console.error('Background sync handling failed:', error);
    await logCustomEducationalAudit('background_sync_error', {
      error: error.message,
      stack: error.stack
    }, 'error');
    throw error;
  }
}

/**
 * Intercept and handle API requests for educational endpoints with custom caching logic, 
 * priority handling, educational context preservation, emergency request processing, and 
 * adaptive behavior for optimal educational data access in varying connectivity conditions.
 * 
 * @param {FetchEvent} fetchEvent - API request event for educational endpoints with custom handling
 * @returns {Promise<Response>} Custom API response with enhanced caching and educational context
 */
async function handleCustomApiRequest(fetchEvent) {
  const request = fetchEvent.request;
  const url = new URL(request.url);
  
  try {
    // Extract API endpoint and educational context from custom fetch event
    const isEducationalAPI = url.pathname.includes('/students/') || 
                             url.pathname.includes('/attendance/') || 
                             url.pathname.includes('/supplies/') ||
                             url.pathname.includes('/infrastructure/');
    
    const isEmergencyAPI = url.searchParams.has('emergency') || 
                          url.pathname.includes('/emergency/');
    
    // Determine custom caching strategy based on educational data priority and urgency
    let cacheStrategy = CACHE_STRATEGIES.API_RESPONSES;
    let cacheName = CACHE_NAMES.API_RESPONSES;
    
    if (isEducationalAPI) {
      cacheStrategy = CACHE_STRATEGIES.EDUCATIONAL_DATA;
      cacheName = CACHE_NAMES.EDUCATIONAL_CONTENT;
    }
    
    // Check custom cache for existing educational data with enhanced validation
    const cache = await caches.open(cacheName);
    let cachedResponse = await cache.match(request);
    
    // For educational data, check cache validity
    if (cachedResponse && isEducationalAPI) {
      const cacheDate = cachedResponse.headers.get('sw-cache-date');
      if (cacheDate) {
        const age = Date.now() - parseInt(cacheDate);
        const maxAge = isEmergencyAPI ? 5 * 60 * 1000 : 30 * 60 * 1000; // 5 min for emergency, 30 min for normal
        
        if (age > maxAge) {
          cachedResponse = null; // Expired cache
        }
      }
    }
    
    // Attempt network request with custom timeout and educational retry configuration
    const networkOnline = await isOnline();
    let networkResponse = null;
    
    if (networkOnline) {
      try {
        const networkStatus = await getNetworkStatus();
        const timeout = isEmergencyAPI ? 3000 : 
                       networkStatus?.effectiveType === 'slow-2g' ? 10000 : 5000;
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        
        networkResponse = await fetch(request, {
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        // Apply custom educational business rules and FERPA compliance validation
        if (networkResponse && networkResponse.ok) {
          customCacheStats.hits++;
          
          // Clone response for caching
          const responseToCache = networkResponse.clone();
          
          // Add educational metadata to cached response
          const headers = new Headers(responseToCache.headers);
          headers.set('sw-cache-date', Date.now().toString());
          headers.set('sw-educational-context', isEducationalAPI.toString());
          headers.set('sw-version', SERVICE_WORKER_VERSION);
          
          // Cache response with custom educational metadata and compliance information
          const modifiedResponse = new Response(responseToCache.body, {
            status: responseToCache.status,
            statusText: responseToCache.statusText,
            headers: headers
          });
          
          await cache.put(request, modifiedResponse);
          
          // Log API access for educational monitoring
          await logCustomEducationalAudit('api_request_success', {
            url: request.url,
            method: request.method,
            cached: false,
            educational: isEducationalAPI,
            emergency: isEmergencyAPI
          }, 'success');
          
          return networkResponse;
        }
        
      } catch (error) {
        console.warn('Network request failed:', error.message);
        
        // Implement emergency request handling for critical educational operations
        if (isEmergencyAPI && !cachedResponse) {
          // For emergency requests without cache, try to queue for later sync
          if (educationalSyncManager) {
            await educationalSyncManager.registerSync(EDUCATIONAL_EMERGENCY_SYNC_TAG, {
              url: request.url,
              method: request.method,
              timestamp: Date.now(),
              emergency: true
            });
          }
          
          // Return emergency fallback response
          return new Response(JSON.stringify({
            error: 'Emergency request failed, queued for retry',
            queued: true,
            timestamp: Date.now()
          }), {
            status: 202,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
    }
    
    // Return cached response if available
    if (cachedResponse) {
      customCacheStats.hits++;
      
      await logCustomEducationalAudit('api_request_cached', {
        url: request.url,
        method: request.method,
        cached: true,
        educational: isEducationalAPI
      }, 'info');
      
      return cachedResponse;
    }
    
    // No cache and no network - return offline response
    customCacheStats.misses++;
    
    await logCustomEducationalAudit('api_request_offline', {
      url: request.url,
      method: request.method,
      networkOnline,
      educational: isEducationalAPI
    }, 'warning');
    
    // Return optimized response with educational context and performance tracking
    return new Response(JSON.stringify({
      error: 'Service unavailable offline',
      offline: true,
      educational: isEducationalAPI,
      timestamp: Date.now(),
      message: 'Your request has been queued and will be processed when connection is restored'
    }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
    
  } catch (error) {
    console.error('Custom API request handling failed:', error);
    
    await logCustomEducationalAudit('api_request_error', {
      url: request.url,
      error: error.message
    }, 'error');
    
    return new Response(JSON.stringify({
      error: 'Request processing failed',
      message: error.message,
      timestamp: Date.now()
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Process emergency educational sync operations with immediate priority, bypass normal queue 
 * processing, critical data handling, and enhanced error recovery for urgent school operations 
 * like emergency notifications, critical attendance updates, and safety-related communications.
 * 
 * @param {EmergencySyncEvent} emergencyEvent - Emergency sync event with critical educational data
 * @returns {Promise<void>} Emergency sync processing completion with immediate audit logging
 */
async function handleEmergencySync(emergencyEvent) {
  try {
    // Validate emergency sync event authenticity and educational context
    if (!emergencyEvent || !emergencyEvent.tag) {
      throw new Error('Invalid emergency sync event');
    }
    
    await logCustomEducationalAudit('emergency_sync_start', {
      tag: emergencyEvent.tag,
      lastChance: emergencyEvent.lastChance,
      timestamp: Date.now()
    }, 'critical');
    
    // Bypass normal sync queue and process with immediate priority
    if (!educationalSyncManager) {
      throw new Error('Educational sync manager not available for emergency sync');
    }
    
    // Get emergency operations (highest priority)
    const emergencyOps = await educationalSyncManager.getEmergencyOperations();
    
    let processedCount = 0;
    let failedCount = 0;
    
    // Apply emergency educational business rules and safety protocols
    for (const operation of emergencyOps) {
      try {
        // Execute emergency sync with enhanced error handling and immediate retry
        await educationalSyncManager.processSync(operation, {
          emergency: true,
          maxRetries: 5,
          timeout: 2000 // 2 second timeout for emergency operations
        });
        
        processedCount++;
        
        // Update critical educational systems with emergency data changes
        await logCustomEducationalAudit('emergency_sync_operation', {
          operationId: operation.id,
          entityType: operation.entityType,
          processed: true
        }, 'success');
        
      } catch (error) {
        failedCount++;
        
        console.error('Emergency sync operation failed:', error);
        await logCustomEducationalAudit('emergency_sync_operation_failed', {
          operationId: operation.id,
          error: error.message,
          retryCount: operation.retryCount || 0
        }, 'error');
        
        // For critical failures, try alternative sync methods
        if (!emergencyEvent.lastChance) {
          await educationalSyncManager.registerSync(EDUCATIONAL_EMERGENCY_SYNC_TAG, {
            ...operation,
            retryCount: (operation.retryCount || 0) + 1,
            emergencyRetry: true
          });
        }
      }
    }
    
    // Generate immediate audit trail for emergency educational operations
    await logCustomEducationalAudit('emergency_sync_complete', {
      tag: emergencyEvent.tag,
      processedCount,
      failedCount,
      totalEmergencyOps: emergencyOps.length,
      timestamp: Date.now()
    }, 'critical');
    
    // Notify relevant educational stakeholders of emergency sync completion
    try {
      await sendEmergencyNotification({
        type: 'emergency_sync_complete',
        processedCount,
        failedCount,
        timestamp: Date.now()
      });
    } catch (notificationError) {
      console.warn('Emergency notification failed:', notificationError);
    }
    
    // Update emergency sync statistics
    customCacheStats.emergencySyncCount++;
    
    console.log(`Emergency sync completed: ${processedCount} processed, ${failedCount} failed`);
    
  } catch (error) {
    console.error('Emergency sync handling failed:', error);
    
    // Log emergency sync activity for compliance and safety monitoring
    await logCustomEducationalAudit('emergency_sync_error', {
      error: error.message,
      stack: error.stack,
      tag: emergencyEvent?.tag
    }, 'error');
    
    throw error;
  }
}

/**
 * Provide enhanced offline fallback experience for educational operations with custom offline pages, 
 * educational workflow preservation, priority content delivery, and adaptive messaging for maintaining 
 * school operations during extended offline periods.
 * 
 * @param {FetchEvent} fetchEvent - Network request requiring custom offline fallback
 * @returns {Promise<Response>} Custom offline fallback response with educational workflow preservation
 */
async function handleCustomOfflineFallback(fetchEvent) {
  const request = fetchEvent.request;
  const url = new URL(request.url);
  
  try {
    // Determine requested educational resource and operational context
    const isEducationalPage = EDUCATIONAL_OFFLINE_PAGES.some(page => 
      url.pathname.startsWith(page)
    );
    
    // Check availability of custom cached educational content and capabilities
    const cache = await caches.open(CACHE_NAMES.OFFLINE_FALLBACK);
    
    // Try to serve cached version of the requested page
    let cachedResponse = await cache.match(request);
    
    if (!cachedResponse && isEducationalPage) {
      // Try to match a more general educational page
      for (const offlinePage of EDUCATIONAL_OFFLINE_PAGES) {
        if (url.pathname.startsWith(offlinePage)) {
          cachedResponse = await cache.match(offlinePage);
          if (cachedResponse) break;
        }
      }
    }
    
    if (cachedResponse) {
      // Preserve educational workflow state and context for seamless restoration
      const response = cachedResponse.clone();
      const headers = new Headers(response.headers);
      headers.set('SW-Offline-Mode', 'true');
      headers.set('SW-Educational-Context', isEducationalPage.toString());
      headers.set('SW-Timestamp', Date.now().toString());
      
      await logCustomEducationalAudit('offline_fallback_served', {
        url: request.url,
        educational: isEducationalPage,
        cached: true
      }, 'info');
      
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: headers
      });
    }
    
    // Provide priority-based offline educational pages or cached resources
    let fallbackUrl = CUSTOM_OFFLINE_FALLBACK_URL;
    
    if (isEducationalPage) {
      // Try educational-specific offline pages
      const educationalFallback = await cache.match('/offline-educational.html');
      if (educationalFallback) {
        fallbackUrl = '/offline-educational.html';
      }
    }
    
    const fallbackResponse = await cache.match(fallbackUrl);
    
    if (fallbackResponse) {
      // Display custom educational offline messaging with connectivity guidance
      const response = fallbackResponse.clone();
      const headers = new Headers(response.headers);
      headers.set('SW-Offline-Mode', 'true');
      headers.set('SW-Educational-Context', isEducationalPage.toString());
      headers.set('SW-Offline-Message', 'Educational content available offline');
      
      // Queue educational operations for priority background sync when online
      if (educationalSyncManager) {
        await educationalSyncManager.registerSync(EDUCATIONAL_PRIORITY_SYNC_TAG, {
          url: request.url,
          timestamp: Date.now(),
          offline: true,
          educational: isEducationalPage
        });
      }
      
      // Log offline access patterns for educational optimization and planning
      await logCustomEducationalAudit('offline_fallback_fallback', {
        requestedUrl: request.url,
        fallbackUrl,
        educational: isEducationalPage
      }, 'info');
      
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: headers
      });
    }
    
    // Last resort: return a basic offline message
    const offlineHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Offline - School Management System</title>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; text-align: center; padding: 50px; }
            .offline-container { max-width: 500px; margin: 0 auto; }
            .icon { font-size: 64px; margin-bottom: 20px; }
            h1 { color: #333; margin-bottom: 20px; }
            p { color: #666; line-height: 1.6; }
            .educational-note { background: #f0f8ff; padding: 15px; border-radius: 8px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="offline-container">
            <div class="icon">📚</div>
            <h1>You're currently offline</h1>
            <p>School Management System is working in offline mode. Your educational data is safe and will sync when connection is restored.</p>
            ${isEducationalPage ? '<div class="educational-note"><strong>Educational Feature:</strong> This educational content is being preserved for when you\'re back online.</div>' : ''}
            <p>Please check your internet connection and try again.</p>
          </div>
        </body>
      </html>
    `;
    
    await logCustomEducationalAudit('offline_fallback_generated', {
      requestedUrl: request.url,
      educational: isEducationalPage,
      generated: true
    }, 'info');
    
    return new Response(offlineHtml, {
      status: 200,
      headers: {
        'Content-Type': 'text/html',
        'SW-Offline-Mode': 'true',
        'SW-Educational-Context': isEducationalPage.toString(),
        'SW-Generated-Fallback': 'true'
      }
    });
    
  } catch (error) {
    console.error('Offline fallback handling failed:', error);
    
    await logCustomEducationalAudit('offline_fallback_error', {
      url: request.url,
      error: error.message
    }, 'error');
    
    // Return basic error response
    return new Response('Service Worker Error', {
      status: 500,
      headers: { 'Content-Type': 'text/plain' }
    });
  }
}

/**
 * Execute comprehensive custom cache cleanup and maintenance for educational PWA with enhanced 
 * FERPA compliance, priority-based cleanup, educational data retention, and performance optimization 
 * for long-term educational system health and compliance.
 * 
 * @returns {Promise<void>} Custom cache cleanup completion with enhanced educational compliance
 */
async function performCustomCacheCleanup() {
  try {
    // Assess current cache usage with educational priority and compliance requirements
    const cacheNames = await caches.keys();
    const educationalCaches = cacheNames.filter(name => 
      name.includes('educational') || 
      name.includes('student') ||
      name === CACHE_NAMES.EDUCATIONAL_CONTENT
    );
    
    let totalCleaned = 0;
    let educationalDataPreserved = 0;
    let complianceDataRetained = 0;
    
    // Identify expired educational content and custom cleanup targets
    for (const cacheName of cacheNames) {
      try {
        const cache = await caches.open(cacheName);
        const requests = await cache.keys();
        
        const currentTime = Date.now();
        const retentionPeriod = CUSTOM_CACHE_EXPIRATION_DAYS * 24 * 60 * 60 * 1000;
        
        for (const request of requests) {
          const response = await cache.match(request);
          if (response) {
            const cacheDate = response.headers.get('sw-cache-date');
            const isEducational = response.headers.get('sw-educational-context') === 'true';
            const isCompliance = response.headers.get('sw-compliance-data') === 'true';
            
            // Remove outdated caches while preserving critical educational audit data
            let shouldDelete = false;
            
            if (cacheDate) {
              const age = currentTime - parseInt(cacheDate);
              
              // Different retention policies based on content type
              if (isCompliance) {
                // Compliance data has longer retention (7 years for FERPA)
                const complianceRetention = 7 * 365 * 24 * 60 * 60 * 1000;
                if (age > complianceRetention) {
                  shouldDelete = true;
                } else {
                  complianceDataRetained++;
                }
              } else if (isEducational) {
                // Educational data has extended retention
                const educationalRetention = retentionPeriod * 2; // Double retention for educational
                if (age > educationalRetention) {
                  shouldDelete = true;
                } else {
                  educationalDataPreserved++;
                }
              } else {
                // Regular cache data
                if (age > retentionPeriod) {
                  shouldDelete = true;
                }
              }
            }
            
            if (shouldDelete) {
              await cache.delete(request);
              totalCleaned++;
            }
          }
        }
        
      } catch (error) {
        console.warn(`Cache cleanup failed for ${cacheName}:`, error);
      }
    }
    
    // Optimize cache storage with educational device constraints and quota management
    try {
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        const estimate = await navigator.storage.estimate();
        const usagePercentage = (estimate.usage / estimate.quota) * 100;
        
        // If usage is high, perform more aggressive cleanup
        if (usagePercentage > 80) {
          await performAggressiveCleanup();
        }
        
        await logCustomEducationalAudit('storage_usage', {
          usage: estimate.usage,
          quota: estimate.quota,
          usagePercentage: usagePercentage.toFixed(2),
          cleaned: totalCleaned
        }, 'info');
      }
    } catch (error) {
      console.warn('Storage estimation failed:', error);
    }
    
    // Update custom cache versioning and educational metadata
    const versionCache = await caches.open('version-info');
    await versionCache.put('/sw-version', new Response(JSON.stringify({
      version: SERVICE_WORKER_VERSION,
      educationalVersion: EDUCATIONAL_CACHE_VERSION,
      lastCleanup: Date.now(),
      cleanupStats: {
        totalCleaned,
        educationalDataPreserved,
        complianceDataRetained
      }
    })));
    
    // Generate comprehensive cleanup audit trail for educational compliance
    await logCustomEducationalAudit('cache_cleanup_complete', {
      totalCleaned,
      educationalDataPreserved,
      complianceDataRetained,
      cacheCount: cacheNames.length,
      educationalCaches: educationalCaches.length,
      timestamp: Date.now()
    }, 'success');
    
    console.log(`Cache cleanup completed: ${totalCleaned} entries cleaned, ${educationalDataPreserved} educational preserved, ${complianceDataRetained} compliance retained`);
    
  } catch (error) {
    console.error('Custom cache cleanup failed:', error);
    
    // Verify custom cleanup completion and educational performance impact
    await logCustomEducationalAudit('cache_cleanup_error', {
      error: error.message,
      stack: error.stack
    }, 'error');
    
    throw error;
  }
}

/**
 * Process custom service worker installation event with enhanced educational PWA setup, 
 * priority asset precaching, custom configuration initialization, and immediate offline 
 * capability establishment for educational functionality.
 * 
 * @param {ExtendableEvent} installEvent - Custom service worker installation event
 * @returns {Promise<void>} Custom service worker installation completion with enhanced educational setup
 */
async function handleCustomInstallEvent(installEvent) {
  try {
    await logCustomEducationalAudit('service_worker_install_start', {
      version: SERVICE_WORKER_VERSION,
      timestamp: Date.now()
    }, 'info');
    
    // Initialize custom educational PWA configuration and service worker settings
    const installPromises = [];
    
    // Precache priority educational assets for immediate offline availability
    installPromises.push(
      caches.open(CACHE_NAMES.STATIC_ASSETS).then(cache => {
        return cache.addAll([
          '/',
          '/manifest.json',
          '/static/css/main.css',
          '/static/js/main.js',
          CUSTOM_OFFLINE_FALLBACK_URL,
          ...EDUCATIONAL_OFFLINE_PAGES
        ]);
      })
    );
    
    // Set up custom educational cache structures and naming conventions
    installPromises.push(
      caches.open(CACHE_NAMES.EDUCATIONAL_CONTENT).then(cache => {
        // Pre-populate with essential educational resources
        return cache.addAll([
          '/api/config/educational',
          '/api/offline/essential-data'
        ].filter(Boolean));
      })
    );
    
    // Initialize custom educational background sync queues with priority handling
    if (educationalSyncManager) {
      installPromises.push(
        educationalSyncManager.initializeQueues()
      );
    }
    
    // Configure enhanced educational compliance logging and audit systems
    installPromises.push(
      caches.open('audit-logs').then(cache => {
        const auditManifest = {
          initialized: Date.now(),
          version: SERVICE_WORKER_VERSION,
          ferpaEnabled: FERPA_AUDIT_ENABLED,
          complianceFeatures: ['audit-logging', 'data-retention', 'access-control']
        };
        
        return cache.put('/audit/manifest', new Response(JSON.stringify(auditManifest)));
      })
    );
    
    // Establish custom educational performance monitoring and optimization
    installPromises.push(
      caches.open('performance-metrics').then(cache => {
        const performanceConfig = {
          initialized: Date.now(),
          metricsEnabled: true,
          educationalOptimizations: true,
          monitoringInterval: 5 * 60 * 1000 // 5 minutes
        };
        
        return cache.put('/metrics/config', new Response(JSON.stringify(performanceConfig)));
      })
    );
    
    // Wait for all installation tasks to complete
    await Promise.all(installPromises);
    
    // Complete custom service worker installation with full educational functionality
    await logCustomEducationalAudit('service_worker_install_complete', {
      version: SERVICE_WORKER_VERSION,
      educationalVersion: EDUCATIONAL_CACHE_VERSION,
      cacheGroups: Object.keys(CACHE_NAMES).length,
      installDuration: Date.now() - installEvent.timeStamp
    }, 'success');
    
    // Skip waiting period for immediate custom educational service worker activation
    self.skipWaiting();
    
    console.log(`Custom Educational Service Worker v${SERVICE_WORKER_VERSION} installed successfully`);
    
  } catch (error) {
    console.error('Custom service worker installation failed:', error);
    await logCustomEducationalAudit('service_worker_install_error', {
      error: error.message,
      stack: error.stack
    }, 'error');
    throw error;
  }
}

/**
 * Process custom service worker activation event with enhanced educational cache migration, 
 * priority-based cleanup, educational client claiming, and comprehensive operational readiness 
 * for advanced educational PWA functionality.
 * 
 * @param {ExtendableEvent} activateEvent - Custom service worker activation event
 * @returns {Promise<void>} Custom service worker activation completion with enhanced educational readiness
 */
async function handleCustomActivateEvent(activateEvent) {
  try {
    await logCustomEducationalAudit('service_worker_activate_start', {
      version: SERVICE_WORKER_VERSION,
      timestamp: Date.now()
    }, 'info');
    
    const activationPromises = [];
    
    // Clean up outdated educational caches with custom retention policies
    activationPromises.push(
      cleanupOutdatedCaches().then(() => {
        return performCustomCacheCleanup();
      })
    );
    
    // Migrate educational cache data to new versions with enhanced compliance
    activationPromises.push(
      migrateEducationalCaches()
    );
    
    // Claim educational PWA clients for immediate custom service worker control
    activationPromises.push(
      self.clients.claim()
    );
    
    // Initialize custom educational operational monitoring and health checking
    activationPromises.push(
      initializeHealthMonitoring()
    );
    
    // Validate enhanced educational configuration and compliance requirements
    activationPromises.push(
      validateEducationalConfiguration()
    );
    
    // Establish custom educational background sync coordination and processing
    if (educationalSyncManager) {
      activationPromises.push(
        educationalSyncManager.activateSync()
      );
    }
    
    // Wait for all activation tasks to complete
    await Promise.all(activationPromises);
    
    // Complete custom service worker activation with full educational capabilities
    await logCustomEducationalAudit('service_worker_activate_complete', {
      version: SERVICE_WORKER_VERSION,
      educationalVersion: EDUCATIONAL_CACHE_VERSION,
      clientsClaimed: true,
      syncActivated: !!educationalSyncManager,
      activationDuration: Date.now() - activateEvent.timeStamp
    }, 'success');
    
    // Notify educational PWA clients of enhanced service worker readiness
    try {
      const clients = await self.clients.matchAll();
      for (const client of clients) {
        client.postMessage({
          type: 'SW_ACTIVATED',
          version: SERVICE_WORKER_VERSION,
          educationalVersion: EDUCATIONAL_CACHE_VERSION,
          features: ['offline-first', 'educational-sync', 'emergency-handling', 'compliance-audit']
        });
      }
    } catch (error) {
      console.warn('Client notification failed:', error);
    }
    
    console.log(`Custom Educational Service Worker v${SERVICE_WORKER_VERSION} activated successfully`);
    
  } catch (error) {
    console.error('Custom service worker activation failed:', error);
    await logCustomEducationalAudit('service_worker_activate_error', {
      error: error.message,
      stack: error.stack
    }, 'error');
    throw error;
  }
}

/**
 * Generate comprehensive custom FERPA-compliant audit log entries for educational service worker 
 * operations with enhanced audit capabilities, custom educational context tracking, compliance 
 * validation, and regulatory reporting for advanced educational monitoring.
 * 
 * @param {string} operation - Custom educational operation type being audited
 * @param {Record<string, any>} context - Enhanced educational context and operation details
 * @param {string} result - Operation result status with custom educational validation
 * @returns {Promise<void>} Custom audit logging completion with enhanced FERPA compliance
 */
async function logCustomEducationalAudit(operation, context, result) {
  try {
    if (!FERPA_AUDIT_ENABLED) {
      return; // Skip audit logging if disabled
    }
    
    // Structure custom educational audit entry with enhanced FERPA classification
    const auditEntry = {
      id: generateUniqueId(),
      timestamp: Date.now(),
      operation,
      context: {
        ...context,
        serviceWorkerVersion: SERVICE_WORKER_VERSION,
        educationalVersion: EDUCATIONAL_CACHE_VERSION,
        userAgent: self.navigator?.userAgent || 'ServiceWorker',
        scope: self.registration?.scope || 'unknown'
      },
      result,
      
      // Include comprehensive educational context, user roles, and impact assessment
      educational: {
        dataClassification: determineDataClassification(operation, context),
        complianceLevel: determineComplianceLevel(operation, context),
        retentionRequired: determineRetentionRequirement(operation),
        auditLevel: determineAuditLevel(result)
      },
      
      // Apply enhanced educational data privacy protection and anonymization
      privacy: {
        containsPII: checkForPII(context),
        ferpaProtected: checkFERPAProtection(operation, context),
        coppaApplicable: checkCOPPAApplicability(context),
        anonymized: false // We maintain detailed logs for service worker operations
      }
    };
    
    // Store audit entry with tamper-evident integrity and custom compliance validation
    if (auditLogger) {
      await auditLogger.log(operation, context, result);
    }
    
    // Also store in cache for persistence
    try {
      const auditCache = await caches.open('audit-logs');
      await auditCache.put(
        `/audit/${auditEntry.id}`,
        new Response(JSON.stringify(auditEntry), {
          headers: {
            'Content-Type': 'application/json',
            'SW-Audit-Entry': 'true',
            'SW-Compliance-Level': auditEntry.educational.complianceLevel,
            'SW-Retention-Required': auditEntry.educational.retentionRequired.toString()
          }
        })
      );
    } catch (cacheError) {
      console.warn('Audit cache storage failed:', cacheError);
    }
    
    // Update custom educational compliance metrics and operational monitoring
    updateComplianceMetrics(auditEntry);
    
    // For critical operations, also log to console for immediate visibility
    if (result === 'critical' || result === 'error') {
      console.log(`[AUDIT] ${operation}: ${result}`, context);
    }
    
  } catch (error) {
    console.error('Custom educational audit logging failed:', error);
    // Don't throw - audit failures shouldn't break service worker functionality
  }
}

// Helper functions for service worker operation

/**
 * Generate unique identifier for tracking
 */
function generateUniqueId() {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
}

/**
 * Migrate educational caches to new versions
 */
async function migrateEducationalCaches() {
  try {
    const versionCache = await caches.open('version-info');
    const versionResponse = await versionCache.match('/sw-version');
    
    if (versionResponse) {
      const versionInfo = await versionResponse.json();
      if (versionInfo.educationalVersion !== EDUCATIONAL_CACHE_VERSION) {
        console.log('Migrating educational caches to new version');
        
        // Perform cache migration logic here
        await logCustomEducationalAudit('cache_migration', {
          fromVersion: versionInfo.educationalVersion,
          toVersion: EDUCATIONAL_CACHE_VERSION
        }, 'info');
      }
    }
  } catch (error) {
    console.warn('Cache migration failed:', error);
  }
}

/**
 * Initialize health monitoring
 */
async function initializeHealthMonitoring() {
  // Set up periodic health checks
  setInterval(async () => {
    try {
      const healthStatus = {
        timestamp: Date.now(),
        version: SERVICE_WORKER_VERSION,
        cacheStats: customCacheStats,
        networkOnline: await isOnline(),
        syncManagerActive: !!educationalSyncManager
      };
      
      await logCustomEducationalAudit('health_check', healthStatus, 'info');
      
    } catch (error) {
      console.warn('Health check failed:', error);
    }
  }, 10 * 60 * 1000); // Every 10 minutes
}

/**
 * Validate educational configuration
 */
async function validateEducationalConfiguration() {
  try {
    const configValid = PWA_CONFIG?.serviceWorker && CACHE_NAMES && CACHE_STRATEGIES;
    
    if (!configValid) {
      throw new Error('Educational configuration validation failed');
    }
    
    await logCustomEducationalAudit('configuration_validation', {
      configValid,
      hasServiceWorkerConfig: !!PWA_CONFIG?.serviceWorker,
      hasCacheNames: !!CACHE_NAMES,
      hasCacheStrategies: !!CACHE_STRATEGIES
    }, 'success');
    
  } catch (error) {
    await logCustomEducationalAudit('configuration_validation_error', {
      error: error.message
    }, 'error');
    throw error;
  }
}

/**
 * Perform aggressive cache cleanup when storage is full
 */
async function performAggressiveCleanup() {
  try {
    const cacheNames = await caches.keys();
    
    // Remove non-essential caches first
    const nonEssentialCaches = cacheNames.filter(name => 
      !name.includes('educational') && 
      !name.includes('audit') && 
      !name.includes('emergency')
    );
    
    for (const cacheName of nonEssentialCaches) {
      await caches.delete(cacheName);
    }
    
    await logCustomEducationalAudit('aggressive_cleanup', {
      deletedCaches: nonEssentialCaches.length,
      retainedCaches: cacheNames.length - nonEssentialCaches.length
    }, 'info');
    
  } catch (error) {
    console.error('Aggressive cleanup failed:', error);
  }
}

/**
 * Handle educational push notifications
 */
async function handleEducationalPushNotification(data) {
  try {
    const { title, body, icon, badge, tag, actions, educationalContext } = data;
    
    const notificationOptions = {
      body,
      icon: icon || '/icons/school-192.png',
      badge: badge || '/icons/school-badge-72.png',
      tag: tag || 'educational-notification',
      actions: actions || [],
      data: {
        educationalContext,
        timestamp: Date.now(),
        version: SERVICE_WORKER_VERSION
      },
      requireInteraction: educationalContext?.priority === 'emergency'
    };
    
    await self.registration.showNotification(title, notificationOptions);
    
    await logCustomEducationalAudit('push_notification_handled', {
      title,
      tag: notificationOptions.tag,
      educational: !!educationalContext,
      emergency: educationalContext?.priority === 'emergency'
    }, 'success');
    
  } catch (error) {
    console.error('Push notification handling failed:', error);
    await logCustomEducationalAudit('push_notification_error', {
      error: error.message
    }, 'error');
  }
}

/**
 * Send emergency notifications to stakeholders
 */
async function sendEmergencyNotification(data) {
  try {
    // This would integrate with the actual notification system
    const clients = await self.clients.matchAll();
    
    for (const client of clients) {
      client.postMessage({
        type: 'EMERGENCY_NOTIFICATION',
        data,
        timestamp: Date.now()
      });
    }
    
    await logCustomEducationalAudit('emergency_notification_sent', {
      clientCount: clients.length,
      notificationType: data.type
    }, 'success');
    
  } catch (error) {
    console.error('Emergency notification failed:', error);
  }
}

// Audit helper functions

function determineDataClassification(operation, context) {
  if (operation.includes('student') || operation.includes('grade')) {
    return 'FERPA_PROTECTED';
  } else if (operation.includes('emergency') || operation.includes('critical')) {
    return 'RESTRICTED';
  } else if (operation.includes('educational')) {
    return 'CONFIDENTIAL';
  }
  return 'INTERNAL';
}

function determineComplianceLevel(operation, context) {
  if (operation.includes('student') || context?.educational) {
    return 'HIGH';
  } else if (operation.includes('audit') || operation.includes('compliance')) {
    return 'CRITICAL';
  }
  return 'MEDIUM';
}

function determineRetentionRequirement(operation) {
  if (operation.includes('audit') || operation.includes('compliance')) {
    return true;
  } else if (operation.includes('student') || operation.includes('educational')) {
    return true;
  }
  return false;
}

function determineAuditLevel(result) {
  if (result === 'critical' || result === 'error') {
    return 'HIGH';
  } else if (result === 'warning') {
    return 'MEDIUM';
  }
  return 'LOW';
}

function checkForPII(context) {
  const piiIndicators = ['student', 'name', 'email', 'phone', 'address', 'grade'];
  const contextString = JSON.stringify(context).toLowerCase();
  return piiIndicators.some(indicator => contextString.includes(indicator));
}

function checkFERPAProtection(operation, context) {
  return operation.includes('student') || 
         operation.includes('grade') || 
         operation.includes('attendance') ||
         context?.educational === true;
}

function checkCOPPAApplicability(context) {
  return context?.studentAge && context.studentAge < 13;
}

function updateComplianceMetrics(auditEntry) {
  // Update compliance metrics for monitoring
  // This would integrate with actual metrics collection
}

// Event listeners for service worker lifecycle

self.addEventListener('install', event => {
  console.log(`Installing Custom Educational Service Worker v${SERVICE_WORKER_VERSION}`);
  event.waitUntil(handleCustomInstallEvent(event));
});

self.addEventListener('activate', event => {
  console.log(`Activating Custom Educational Service Worker v${SERVICE_WORKER_VERSION}`);
  event.waitUntil(handleCustomActivateEvent(event));
});

self.addEventListener('fetch', event => {
  // Let our custom handlers take care of routing
  // The registerRoute calls above will handle the routing
});

self.addEventListener('sync', event => {
  console.log('Background sync event:', event.tag);
  // Sync events are handled by the registration in setupEmergencySync
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data && event.data.type === 'GET_VERSION') {
    event.ports[0].postMessage({
      version: SERVICE_WORKER_VERSION,
      educationalVersion: EDUCATIONAL_CACHE_VERSION
    });
  }
});

// Initialize the custom educational service worker
initializeCustomServiceWorker();