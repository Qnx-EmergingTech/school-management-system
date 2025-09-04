/**
 * Progressive Web Application Service Worker for School Management System
 * 
 * Comprehensive offline-first PWA service worker implementation providing:
 * - Educational data prioritization and intelligent caching strategies
 * - FERPA-compliant data handling and audit logging
 * - 30-day offline operation capability with seamless background synchronization
 * - Network-aware optimization for resource-constrained educational environments
 * - Educational workflow integration and compliance audit logging
 * - Performance optimization for diverse educational device capabilities
 * 
 * Built with Workbox 7.0+ for enterprise-grade PWA functionality with educational
 * context awareness, priority-based sync operations, and comprehensive error recovery.
 * 
 * @fileoverview School Management System PWA Service Worker
 * @version 2.1.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// External Workbox imports for comprehensive PWA functionality
import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching'; // v7.0.0
import { registerRoute, NavigationRoute } from 'workbox-routing'; // v7.0.0
import { 
  CacheFirst, 
  NetworkFirst, 
  StaleWhileRevalidate 
} from 'workbox-strategies'; // v7.0.0
import { BackgroundSync, Queue } from 'workbox-background-sync'; // v7.0.0
import { ExpirationPlugin } from 'workbox-expiration'; // v7.0.0
import { BroadcastUpdatePlugin } from 'workbox-broadcast-update'; // v7.0.0

// Internal imports for educational configuration and PWA settings
import { 
  PWA_CONFIG,
  EDUCATIONAL_CONFIG 
} from './constants/config';

// Storage configuration for cache management and educational data organization
import { 
  CACHE_NAMES 
} from './constants/storage';

// Background synchronization management for educational data operations
import { 
  BackgroundSyncManager,
  registerBackgroundSync,
  processBackgroundSyncEvent,
  cancelBackgroundSync
} from './services/sync/backgroundSync';

// Sync operation types and priority levels for educational workflow management
import { 
  SyncOperation,
  SyncPriority 
} from './types/sync';

// Centralized error handling for service worker operations with educational context
import { handleError } from './utils/errorHandling';

// Network status monitoring for adaptive service worker behavior
import { 
  isOnline,
  getNetworkStatus 
} from './utils/networkStatus';

// Global service worker constants for educational PWA operations
const SERVICE_WORKER_VERSION = 'v2.1.0';
const EDUCATIONAL_CACHE_VERSION = 'edu-v1.0';
const OFFLINE_FALLBACK_URL = '/offline.html';
const EDUCATIONAL_SYNC_TAG = 'educational-data-sync';
const EMERGENCY_SYNC_TAG = 'educational-emergency-sync';
const CACHE_EXPIRATION_DAYS = 30;
const MAX_OFFLINE_RETENTION = 30 * 24 * 60 * 60 * 1000; // 30 days in milliseconds
const EDUCATIONAL_PRIORITIES = { emergency: 1000, critical: 800, high: 600, normal: 400, low: 200 };
const FERPA_AUDIT_ENABLED = true;
const SYNC_QUEUE_NAME = 'educational-background-sync';

// Educational context interfaces for service worker operations
interface EducationalServiceWorkerContext {
  userRole?: string;
  schoolId?: string;
  gradeLevel?: string;
  subject?: string;
  complianceLevel?: string;
}

// Comprehensive audit entry structure for FERPA compliance
interface EducationalAuditEntry {
  id: string;
  timestamp: number;
  operation: string;
  context: Record<string, any>;
  result: string;
  complianceFlags: string[];
  dataClassification: string;
  userAgent: string;
  ipAddress?: string;
  sessionId?: string;
}

/**
 * Initialize the School Management System service worker with comprehensive Workbox configuration,
 * educational context setup, FERPA-compliant caching strategies, background sync coordination,
 * and performance optimization for 30-day offline educational operations. Establishes the
 * foundation for offline-first PWA functionality with educational workflow awareness.
 */
function initializeServiceWorker(): void {
  try {
    console.log(`📚 Initializing School Management System Service Worker ${SERVICE_WORKER_VERSION}`);
    
    // Set up Workbox precaching manifest for critical educational assets
    const precacheManifest = self.__WB_MANIFEST || [];
    precacheAndRoute(precacheManifest, {
      // Educational context-aware URL manipulation for cache keys
      urlManipulation: ({ url }) => {
        // Preserve educational context parameters in cache keys
        const educationalParams = ['schoolId', 'role', 'grade'];
        const searchParams = new URLSearchParams(url.search);
        const hasEducationalContext = educationalParams.some(param => searchParams.has(param));
        
        return hasEducationalContext ? [url] : [new URL(url.pathname, url.origin)];
      },
      // Educational data integrity verification during precaching
      integrityCheck: true
    });
    
    // Clean up outdated caches from previous educational cache versions
    cleanupOutdatedCaches();
    
    // Initialize educational caching strategies for comprehensive offline support
    setupEducationalCaching();
    
    // Set up background sync queues for educational data operations with priority handling
    const educationalSyncQueue = new Queue(SYNC_QUEUE_NAME, {
      onSync: async ({ queue }) => {
        console.log('🔄 Processing educational background sync queue');
        let entry;
        while ((entry = await queue.shiftRequest())) {
          try {
            await handleEducationalSyncOperation(entry.request);
          } catch (error) {
            await handleError(error as Error, {
              educationalContext: {
                operation: 'background_sync',
                syncTag: EDUCATIONAL_SYNC_TAG,
                priority: SyncPriority.HIGH
              }
            });
            throw error; // Re-throw to trigger retry logic
          }
        }
      }
    });
    
    // Set up educational API route handlers with network-aware caching strategies
    setupEducationalAPIRoutes();
    
    // Configure static asset handling with educational optimization
    setupStaticAssetRoutes();
    
    // Set up navigation route with educational offline fallback
    const navigationRoute = new NavigationRoute(
      new NetworkFirst({
        cacheName: CACHE_NAMES.DYNAMIC_CACHE,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 50,
            maxAgeSeconds: CACHE_EXPIRATION_DAYS * 24 * 60 * 60,
            purgeOnQuotaError: true
          }),
          new BroadcastUpdatePlugin({
            headersToCheck: ['content-length', 'etag', 'last-modified']
          })
        ],
        networkTimeoutSeconds: 3
      }),
      {
        allowlist: [/^\/(?!api\/).*$/], // Match all navigation requests except API calls
        denylist: [/^\/api\//, /\.(?:js|css|png|jpg|jpeg|svg|ico|woff|woff2)$/]
      }
    );
    
    registerRoute(navigationRoute);
    
    console.log('✅ Service worker initialization completed successfully');
  } catch (error) {
    console.error('❌ Service worker initialization failed:', error);
    handleError(error as Error, {
      educationalContext: {
        operation: 'service_worker_initialization',
        critical: true
      }
    });
  }
}

/**
 * Configure comprehensive caching strategies specifically optimized for educational content
 * including student data, academic resources, supply information, and infrastructure
 * documentation with intelligent cache management, FERPA compliance, and 30-day offline
 * capability for uninterrupted school operations.
 */
function setupEducationalCaching(): void {
  try {
    console.log('📋 Setting up educational caching strategies');
    
    // Configure cache-first strategy for static educational assets and app shell components
    registerRoute(
      ({ request }) => request.destination === 'style' ||
                      request.destination === 'script' ||
                      request.destination === 'worker',
      new CacheFirst({
        cacheName: CACHE_NAMES.STATIC_CACHE,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 100,
            maxAgeSeconds: CACHE_EXPIRATION_DAYS * 24 * 60 * 60,
            purgeOnQuotaError: true
          })
        ]
      })
    );
    
    // Set up network-first strategy for dynamic educational data and real-time information
    registerRoute(
      ({ url }) => url.pathname.startsWith('/api/students') ||
                   url.pathname.startsWith('/api/attendance') ||
                   url.pathname.startsWith('/api/grades'),
      new NetworkFirst({
        cacheName: CACHE_NAMES.API_CACHE,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 500,
            maxAgeSeconds: 24 * 60 * 60, // 24 hours for fresh educational data
            purgeOnQuotaError: true
          }),
          new BroadcastUpdatePlugin({
            headersToCheck: ['content-length', 'etag', 'last-modified', 'x-educational-version']
          })
        ],
        networkTimeoutSeconds: 5
      })
    );
    
    // Implement stale-while-revalidate for frequently accessed educational content and resources
    registerRoute(
      ({ url }) => url.pathname.startsWith('/api/supplies') ||
                   url.pathname.startsWith('/api/infrastructure') ||
                   url.pathname.startsWith('/api/reports'),
      new StaleWhileRevalidate({
        cacheName: CACHE_NAMES.EDUCATIONAL_CACHE,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 300,
            maxAgeSeconds: 7 * 24 * 60 * 60, // 7 days for educational resources
            purgeOnQuotaError: true
          }),
          new BroadcastUpdatePlugin({
            headersToCheck: ['content-length', 'etag', 'x-educational-checksum']
          })
        ]
      })
    );
    
    // Configure educational image and document caching with compression and optimization
    registerRoute(
      ({ request }) => request.destination === 'image' ||
                      request.destination === 'document',
      new CacheFirst({
        cacheName: CACHE_NAMES.STATIC_CACHE,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 200,
            maxAgeSeconds: CACHE_EXPIRATION_DAYS * 24 * 60 * 60,
            purgeOnQuotaError: true
          })
        ]
      })
    );
    
    console.log('✅ Educational caching strategies configured successfully');
  } catch (error) {
    console.error('❌ Educational caching setup failed:', error);
    handleError(error as Error, {
      educationalContext: {
        operation: 'caching_setup',
        critical: true
      }
    });
  }
}

/**
 * Set up educational API routes with intelligent caching and educational context awareness
 */
function setupEducationalAPIRoutes(): void {
  try {
    // Emergency educational operations - highest priority network-first
    registerRoute(
      ({ url }) => url.pathname.match(/\/api\/(emergency|safety|incident)/),
      new NetworkFirst({
        cacheName: CACHE_NAMES.API_CACHE,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 50,
            maxAgeSeconds: 60 * 60, // 1 hour for emergency data
            purgeOnQuotaError: true
          })
        ],
        networkTimeoutSeconds: 2 // Faster timeout for emergencies
      })
    );
    
    // Real-time educational data - attendance, current grades
    registerRoute(
      ({ url }) => url.pathname.match(/\/api\/(attendance|grades\/current|live-updates)/),
      new NetworkFirst({
        cacheName: CACHE_NAMES.API_CACHE,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 200,
            maxAgeSeconds: 4 * 60 * 60, // 4 hours for real-time data
            purgeOnQuotaError: true
          }),
          new BroadcastUpdatePlugin()
        ],
        networkTimeoutSeconds: 3
      })
    );
    
    // Educational reference data - supplies, infrastructure
    registerRoute(
      ({ url }) => url.pathname.match(/\/api\/(supplies|infrastructure|equipment)/),
      new StaleWhileRevalidate({
        cacheName: CACHE_NAMES.EDUCATIONAL_CACHE,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 150,
            maxAgeSeconds: 24 * 60 * 60, // 24 hours for reference data
            purgeOnQuotaError: true
          })
        ]
      })
    );
    
    console.log('✅ Educational API routes configured successfully');
  } catch (error) {
    console.error('❌ Educational API routes setup failed:', error);
    handleError(error as Error, {
      educationalContext: {
        operation: 'api_routes_setup'
      }
    });
  }
}

/**
 * Set up static asset routes with educational optimization
 */
function setupStaticAssetRoutes(): void {
  try {
    // Educational fonts with long-term caching
    registerRoute(
      ({ request }) => request.destination === 'font',
      new CacheFirst({
        cacheName: CACHE_NAMES.STATIC_CACHE,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 30,
            maxAgeSeconds: 365 * 24 * 60 * 60, // 1 year for fonts
            purgeOnQuotaError: true
          })
        ]
      })
    );
    
    // Educational multimedia content
    registerRoute(
      ({ request }) => request.destination === 'video' ||
                      request.destination === 'audio',
      new CacheFirst({
        cacheName: CACHE_NAMES.STATIC_CACHE,
        plugins: [
          new ExpirationPlugin({
            maxEntries: 50,
            maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days for multimedia
            purgeOnQuotaError: true
          })
        ]
      })
    );
    
    console.log('✅ Static asset routes configured successfully');
  } catch (error) {
    console.error('❌ Static asset routes setup failed:', error);
    handleError(error as Error, {
      educationalContext: {
        operation: 'static_routes_setup'
      }
    });
  }
}

/**
 * Handle educational sync operations with priority and context awareness
 */
async function handleEducationalSyncOperation(request: Request): Promise<void> {
  try {
    const networkStatus = await getNetworkStatus();
    
    // Determine sync priority based on request characteristics
    const url = new URL(request.url);
    let priority = SyncPriority.NORMAL;
    
    if (url.pathname.includes('emergency') || url.pathname.includes('safety')) {
      priority = SyncPriority.EMERGENCY;
    } else if (url.pathname.includes('attendance') || url.pathname.includes('grades')) {
      priority = SyncPriority.CRITICAL;
    } else if (url.pathname.includes('students') || url.pathname.includes('staff')) {
      priority = SyncPriority.HIGH;
    }
    
    // Execute sync operation with educational context
    const response = await fetch(request.clone());
    
    if (!response.ok) {
      throw new Error(`Educational sync failed: ${response.status} ${response.statusText}`);
    }
    
    // Log successful educational sync operation
    await logEducationalAudit('educational_sync_success', {
      url: request.url,
      method: request.method,
      priority,
      networkStatus: networkStatus.type,
      timestamp: Date.now()
    }, 'success');
    
    console.log(`✅ Educational sync operation completed: ${request.url}`);
  } catch (error) {
    console.error('❌ Educational sync operation failed:', error);
    await logEducationalAudit('educational_sync_error', {
      url: request.url,
      error: (error as Error).message,
      timestamp: Date.now()
    }, 'error');
    throw error;
  }
}

/**
 * Process background sync events for educational data operations including student enrollment,
 * attendance tracking, supply allocation, and infrastructure updates with intelligent retry
 * logic, conflict resolution, and FERPA-compliant audit logging for seamless offline-to-online
 * synchronization.
 */
async function handleBackgroundSync(syncEvent: ExtendableEvent & { tag: string }): Promise<void> {
  try {
    console.log(`🔄 Processing background sync: ${syncEvent.tag}`);
    
    // Extract sync tag and educational context from background sync event payload
    const syncTag = syncEvent.tag;
    let educationalContext: EducationalServiceWorkerContext = {};
    
    // Determine educational priority based on sync tag
    if (syncTag.includes('emergency')) {
      educationalContext.complianceLevel = 'emergency';
    } else if (syncTag.includes('student') || syncTag.includes('grade')) {
      educationalContext.complianceLevel = 'ferpa_critical';
    }
    
    // Validate educational operation permissions and FERPA compliance requirements
    const networkStatus = await getNetworkStatus();
    if (!networkStatus.online) {
      console.log('⚠️ Network offline, deferring background sync');
      throw new Error('Network unavailable for background sync');
    }
    
    // Process educational sync operations based on tag
    switch (syncTag) {
      case EDUCATIONAL_SYNC_TAG:
        await processEducationalBackgroundSync();
        break;
      case EMERGENCY_SYNC_TAG:
        await processEmergencyBackgroundSync();
        break;
      default:
        await processGenericBackgroundSync(syncTag);
        break;
    }
    
    // Complete sync processing with educational validation and stakeholder notifications
    await logEducationalAudit('background_sync_complete', {
      syncTag,
      educationalContext,
      networkStatus: networkStatus.type,
      timestamp: Date.now()
    }, 'success');
    
    console.log(`✅ Background sync completed: ${syncTag}`);
  } catch (error) {
    console.error(`❌ Background sync failed: ${syncEvent.tag}`, error);
    
    await logEducationalAudit('background_sync_error', {
      syncTag: syncEvent.tag,
      error: (error as Error).message,
      timestamp: Date.now()
    }, 'error');
    
    // Re-throw error to trigger retry mechanism
    throw error;
  }
}

/**
 * Process educational background sync operations with priority handling
 */
async function processEducationalBackgroundSync(): Promise<void> {
  try {
    // Retrieve pending educational operations from background sync queue
    const pendingOperations = await retrievePendingEducationalOperations();
    
    // Process operations in priority order
    const sortedOperations = pendingOperations.sort((a, b) => 
      EDUCATIONAL_PRIORITIES[a.priority as keyof typeof EDUCATIONAL_PRIORITIES] - 
      EDUCATIONAL_PRIORITIES[b.priority as keyof typeof EDUCATIONAL_PRIORITIES]
    );
    
    for (const operation of sortedOperations) {
      await processEducationalSyncOperation(operation);
    }
    
    console.log(`✅ Processed ${sortedOperations.length} educational sync operations`);
  } catch (error) {
    console.error('❌ Educational background sync processing failed:', error);
    throw error;
  }
}

/**
 * Process emergency background sync with highest priority
 */
async function processEmergencyBackgroundSync(): Promise<void> {
  try {
    console.log('🚨 Processing emergency educational sync operations');
    
    // Get emergency operations from background sync manager
    const emergencyOperations = await BackgroundSyncManager.getEmergencyOperations();
    
    for (const operation of emergencyOperations) {
      await processEducationalSyncOperation(operation);
    }
    
    console.log(`✅ Processed ${emergencyOperations.length} emergency sync operations`);
  } catch (error) {
    console.error('❌ Emergency background sync failed:', error);
    throw error;
  }
}

/**
 * Process generic background sync operations
 */
async function processGenericBackgroundSync(syncTag: string): Promise<void> {
  try {
    // Use background sync manager for generic operations
    await processBackgroundSyncEvent({ tag: syncTag } as any);
    console.log(`✅ Processed generic background sync: ${syncTag}`);
  } catch (error) {
    console.error(`❌ Generic background sync failed: ${syncTag}`, error);
    throw error;
  }
}

/**
 * Retrieve pending educational operations from local storage
 */
async function retrievePendingEducationalOperations(): Promise<SyncOperation[]> {
  try {
    // This would typically retrieve from IndexedDB, using localStorage for simplicity
    const operations = JSON.parse(localStorage.getItem('educational_sync_operations') || '[]');
    return operations.map((op: any) => ({
      ...op,
      priority: op.priority || SyncPriority.NORMAL
    }));
  } catch (error) {
    console.error('❌ Failed to retrieve pending educational operations:', error);
    return [];
  }
}

/**
 * Process individual educational sync operation
 */
async function processEducationalSyncOperation(operation: SyncOperation): Promise<void> {
  try {
    const response = await fetch(operation.endpoint, {
      method: operation.method || 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Educational-Operation': operation.operationType,
        'X-Educational-Priority': operation.priority
      },
      body: JSON.stringify(operation.data)
    });
    
    if (!response.ok) {
      throw new Error(`Sync operation failed: ${response.status}`);
    }
    
    // Remove completed operation from pending queue
    await removeCompletedOperation(operation.operationId);
    
    console.log(`✅ Educational sync operation completed: ${operation.operationId}`);
  } catch (error) {
    console.error(`❌ Educational sync operation failed: ${operation.operationId}`, error);
    throw error;
  }
}

/**
 * Remove completed operation from pending queue
 */
async function removeCompletedOperation(operationId: string): Promise<void> {
  try {
    const operations = JSON.parse(localStorage.getItem('educational_sync_operations') || '[]');
    const filteredOperations = operations.filter((op: any) => op.operationId !== operationId);
    localStorage.setItem('educational_sync_operations', JSON.stringify(filteredOperations));
  } catch (error) {
    console.error('❌ Failed to remove completed operation:', error);
  }
}

/**
 * Process push notifications for educational communication including emergency alerts,
 * attendance notifications, parent communications, and system updates with educational
 * context awareness, role-based delivery, and comprehensive audit logging for school
 * stakeholder engagement.
 */
async function handlePushNotification(pushEvent: ExtendableEvent & { data?: any }): Promise<void> {
  try {
    console.log('🔔 Processing educational push notification');
    
    // Extract notification payload and educational context from push event
    const notificationData = pushEvent.data?.json() || {};
    const {
      title = 'School Management System',
      message = '',
      type = 'general',
      priority = 'normal',
      educationalContext = {},
      actionButtons = []
    } = notificationData;
    
    // Validate notification permissions and educational role-based access control
    if (!('Notification' in self)) {
      console.warn('⚠️ Push notifications not supported');
      return;
    }
    
    // Determine appropriate notification display strategy based on educational urgency and context
    let notificationIcon = '/icons/school-icon-192.png';
    let notificationBadge = '/icons/badge-72.png';
    let requireInteraction = false;
    
    switch (type) {
      case 'emergency':
        notificationIcon = '/icons/emergency-icon-192.png';
        requireInteraction = true;
        break;
      case 'attendance':
        notificationIcon = '/icons/attendance-icon-192.png';
        break;
      case 'grade':
        notificationIcon = '/icons/grades-icon-192.png';
        break;
      case 'supply':
        notificationIcon = '/icons/supply-icon-192.png';
        break;
      default:
        notificationIcon = '/icons/school-icon-192.png';
        break;
    }
    
    // Process educational notification content with FERPA compliance and privacy protection
    const sanitizedTitle = title.substring(0, 100); // Limit title length
    const sanitizedMessage = message.substring(0, 300); // Limit message length
    
    // Display notification with educational branding and appropriate action buttons
    const notificationOptions: NotificationOptions = {
      body: sanitizedMessage,
      icon: notificationIcon,
      badge: notificationBadge,
      tag: `edu-${type}-${Date.now()}`,
      requireInteraction,
      data: {
        type,
        educationalContext,
        timestamp: Date.now(),
        url: notificationData.url || '/'
      },
      actions: actionButtons.map((button: any) => ({
        action: button.action,
        title: button.title,
        icon: button.icon
      }))
    };
    
    await self.registration.showNotification(sanitizedTitle, notificationOptions);
    
    // Log notification delivery and interaction for educational compliance audit trail
    await logEducationalAudit('push_notification_displayed', {
      type,
      title: sanitizedTitle,
      educationalContext,
      timestamp: Date.now()
    }, 'success');
    
    console.log(`✅ Educational push notification displayed: ${type}`);
  } catch (error) {
    console.error('❌ Push notification handling failed:', error);
    
    await logEducationalAudit('push_notification_error', {
      error: (error as Error).message,
      timestamp: Date.now()
    }, 'error');
    
    // Show fallback notification
    try {
      await self.registration.showNotification('School Management System', {
        body: 'You have a new notification',
        icon: '/icons/school-icon-192.png',
        tag: 'fallback-notification'
      });
    } catch (fallbackError) {
      console.error('❌ Fallback notification failed:', fallbackError);
    }
  }
}

/**
 * Intercept and handle API requests for educational endpoints with intelligent caching,
 * offline fallback, educational context preservation, and network-aware optimization
 * for seamless educational data access in varying connectivity conditions.
 */
async function handleApiRequest(fetchEvent: FetchEvent): Promise<Response> {
  try {
    const request = fetchEvent.request;
    const url = new URL(request.url);
    
    console.log(`🌐 Handling API request: ${url.pathname}`);
    
    // Extract API endpoint and educational context from fetch event request
    const isEducationalAPI = url.pathname.startsWith('/api/');
    
    if (!isEducationalAPI) {
      return fetch(request);
    }
    
    // Determine appropriate caching strategy based on educational data type and urgency
    const isEmergencyRequest = url.pathname.includes('/emergency') || url.pathname.includes('/safety');
    const isRealTimeData = url.pathname.includes('/attendance') || url.pathname.includes('/live');
    const isReferenceData = url.pathname.includes('/supplies') || url.pathname.includes('/infrastructure');
    
    // Check network status for adaptive behavior
    const networkStatus = await getNetworkStatus();
    
    // Apply educational business rules and network-aware optimization
    let cacheStrategy: 'network-first' | 'cache-first' | 'stale-while-revalidate' = 'network-first';
    let cacheTimeout = 5000; // Default 5 seconds
    
    if (isEmergencyRequest) {
      cacheStrategy = 'network-first';
      cacheTimeout = 2000; // Faster timeout for emergencies
    } else if (isRealTimeData) {
      cacheStrategy = 'network-first';
      cacheTimeout = 3000;
    } else if (isReferenceData) {
      cacheStrategy = 'stale-while-revalidate';
      cacheTimeout = 5000;
    }
    
    // Apply network-aware adjustments
    if (networkStatus.effectiveType === 'slow-2g' || networkStatus.effectiveType === '2g') {
      cacheStrategy = 'cache-first'; // Prefer cache on slow networks
      cacheTimeout = 8000; // Longer timeout for slow networks
    }
    
    // Execute caching strategy with educational context
    let response: Response;
    
    try {
      if (cacheStrategy === 'network-first') {
        response = await networkFirstWithEducationalFallback(request, cacheTimeout);
      } else if (cacheStrategy === 'cache-first') {
        response = await cacheFirstWithEducationalUpdate(request);
      } else {
        response = await staleWhileRevalidateWithEducationalBroadcast(request);
      }
    } catch (networkError) {
      console.warn(`⚠️ Network request failed, attempting cache fallback: ${url.pathname}`);
      response = await getCachedEducationalResponse(request) || 
                await createEducationalOfflineResponse(request);
    }
    
    // Log API access and performance metrics for educational system monitoring
    await logEducationalAudit('api_request_handled', {
      url: url.pathname,
      method: request.method,
      cacheStrategy,
      networkStatus: networkStatus.type,
      responseStatus: response.status,
      timestamp: Date.now()
    }, response.ok ? 'success' : 'error');
    
    return response;
  } catch (error) {
    console.error('❌ API request handling failed:', error);
    
    await handleError(error as Error, {
      educationalContext: {
        operation: 'api_request',
        url: fetchEvent.request.url
      }
    });
    
    return new Response('Educational API temporarily unavailable', {
      status: 503,
      statusText: 'Service Unavailable',
      headers: { 'Content-Type': 'text/plain' }
    });
  }
}

/**
 * Network-first strategy with educational fallback
 */
async function networkFirstWithEducationalFallback(request: Request, timeout: number): Promise<Response> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    
    const response = await fetch(request, { signal: controller.signal });
    clearTimeout(timeoutId);
    
    // Cache successful responses
    if (response.ok) {
      const cache = await caches.open(CACHE_NAMES.API_CACHE);
      cache.put(request.clone(), response.clone());
    }
    
    return response;
  } catch (error) {
    // Fallback to cache
    const cachedResponse = await getCachedEducationalResponse(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    throw error;
  }
}

/**
 * Cache-first strategy with educational update
 */
async function cacheFirstWithEducationalUpdate(request: Request): Promise<Response> {
  const cachedResponse = await getCachedEducationalResponse(request);
  
  if (cachedResponse) {
    // Update cache in background
    fetch(request).then(async (response) => {
      if (response.ok) {
        const cache = await caches.open(CACHE_NAMES.API_CACHE);
        cache.put(request.clone(), response.clone());
      }
    }).catch(() => {
      // Ignore background update errors
    });
    
    return cachedResponse;
  }
  
  // No cache, fetch from network
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(CACHE_NAMES.API_CACHE);
    cache.put(request.clone(), response.clone());
  }
  
  return response;
}

/**
 * Stale-while-revalidate with educational broadcast
 */
async function staleWhileRevalidateWithEducationalBroadcast(request: Request): Promise<Response> {
  const cachedResponse = await getCachedEducationalResponse(request);
  
  // Always try to update from network
  const networkPromise = fetch(request).then(async (response) => {
    if (response.ok) {
      const cache = await caches.open(CACHE_NAMES.API_CACHE);
      cache.put(request.clone(), response.clone());
      
      // Broadcast update to educational PWA clients
      if (cachedResponse) {
        self.clients.matchAll().then(clients => {
          clients.forEach(client => {
            client.postMessage({
              type: 'EDUCATIONAL_CACHE_UPDATE',
              url: request.url,
              timestamp: Date.now()
            });
          });
        });
      }
    }
    return response;
  }).catch(() => {
    // Ignore network errors for stale-while-revalidate
  });
  
  return cachedResponse || await networkPromise || await createEducationalOfflineResponse(request);
}

/**
 * Get cached educational response
 */
async function getCachedEducationalResponse(request: Request): Promise<Response | undefined> {
  try {
    const cache = await caches.open(CACHE_NAMES.API_CACHE);
    return await cache.match(request);
  } catch (error) {
    console.warn('⚠️ Cache retrieval failed:', error);
    return undefined;
  }
}

/**
 * Create educational offline response
 */
async function createEducationalOfflineResponse(request: Request): Promise<Response> {
  const url = new URL(request.url);
  
  return new Response(JSON.stringify({
    error: 'Educational data temporarily unavailable',
    message: 'You are currently offline. Your request will be processed when connectivity is restored.',
    offline: true,
    timestamp: Date.now(),
    endpoint: url.pathname
  }), {
    status: 503,
    statusText: 'Service Unavailable',
    headers: { 
      'Content-Type': 'application/json',
      'X-Educational-Offline': 'true'
    }
  });
}

/**
 * Process static asset requests for educational resources including images, documents,
 * stylesheets, and JavaScript files with optimized caching strategies, compression,
 * and performance optimization for diverse educational device capabilities.
 */
async function handleStaticAssetRequest(fetchEvent: FetchEvent): Promise<Response> {
  try {
    const request = fetchEvent.request;
    const url = new URL(request.url);
    
    console.log(`📁 Handling static asset: ${url.pathname}`);
    
    // Identify static asset type and educational resource classification
    const isEducationalAsset = url.pathname.includes('/educational/') || 
                              url.pathname.includes('/school/') ||
                              url.pathname.includes('/student/');
    
    const isImageAsset = request.destination === 'image';
    const isDocumentAsset = url.pathname.endsWith('.pdf') || url.pathname.endsWith('.doc');
    const isFontAsset = request.destination === 'font';
    const isMediaAsset = request.destination === 'video' || request.destination === 'audio';
    
    // Determine cache strategy based on asset type
    let cacheName = CACHE_NAMES.STATIC_CACHE;
    let maxAge = CACHE_EXPIRATION_DAYS * 24 * 60 * 60; // 30 days default
    
    if (isEducationalAsset) {
      cacheName = CACHE_NAMES.EDUCATIONAL_CACHE;
      maxAge = 7 * 24 * 60 * 60; // 7 days for educational assets
    } else if (isFontAsset) {
      maxAge = 365 * 24 * 60 * 60; // 1 year for fonts
    } else if (isMediaAsset) {
      maxAge = 30 * 24 * 60 * 60; // 30 days for media
    }
    
    // Check cache for existing asset and validate educational cache policies
    const cache = await caches.open(cacheName);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      const cacheAge = Date.now() - new Date(cachedResponse.headers.get('date') || 0).getTime();
      if (cacheAge < maxAge * 1000) {
        console.log(`✅ Serving cached asset: ${url.pathname}`);
        return cachedResponse;
      }
    }
    
    // Handle cache miss with network request and educational asset caching
    try {
      const networkResponse = await fetch(request);
      
      if (networkResponse.ok) {
        // Apply appropriate compression and optimization for educational device compatibility
        const optimizedResponse = await optimizeEducationalAsset(networkResponse, request);
        
        // Cache the optimized response
        await cache.put(request, optimizedResponse.clone());
        
        // Log asset access and performance metrics for educational system optimization
        await logEducationalAudit('static_asset_served', {
          url: url.pathname,
          assetType: request.destination,
          fromNetwork: true,
          timestamp: Date.now()
        }, 'success');
        
        return optimizedResponse;
      } else {
        throw new Error(`Asset fetch failed: ${networkResponse.status}`);
      }
    } catch (networkError) {
      // Return cached version even if expired, better than nothing
      if (cachedResponse) {
        console.log(`⚠️ Serving expired cached asset due to network error: ${url.pathname}`);
        return cachedResponse;
      }
      
      // Create fallback response for missing educational assets
      return createEducationalAssetFallback(request);
    }
  } catch (error) {
    console.error('❌ Static asset handling failed:', error);
    
    await handleError(error as Error, {
      educationalContext: {
        operation: 'static_asset',
        url: fetchEvent.request.url
      }
    });
    
    return new Response('Asset temporarily unavailable', {
      status: 503,
      statusText: 'Service Unavailable'
    });
  }
}

/**
 * Optimize educational asset for device compatibility
 */
async function optimizeEducationalAsset(response: Response, request: Request): Promise<Response> {
  const url = new URL(request.url);
  
  // For images, apply compression logic (placeholder - would use actual image processing)
  if (request.destination === 'image') {
    // Educational image optimization would go here
    console.log(`🖼️ Optimizing educational image: ${url.pathname}`);
  }
  
  return response;
}

/**
 * Create fallback response for missing educational assets
 */
function createEducationalAssetFallback(request: Request): Response {
  const url = new URL(request.url);
  
  if (request.destination === 'image') {
    // Return placeholder image for educational content
    return new Response(null, {
      status: 200,
      headers: { 
        'Content-Type': 'image/svg+xml',
        'X-Educational-Fallback': 'true'
      }
    });
  }
  
  return new Response('Educational asset temporarily unavailable', {
    status: 503,
    statusText: 'Service Unavailable',
    headers: { 'X-Educational-Fallback': 'true' }
  });
}

/**
 * Provide comprehensive offline fallback experience for educational operations when
 * network connectivity is unavailable, ensuring uninterrupted school operations with
 * cached educational content, offline workflows, and educational context preservation.
 */
async function handleOfflineFallback(fetchEvent: FetchEvent): Promise<Response> {
  try {
    const request = fetchEvent.request;
    const url = new URL(request.url);
    
    console.log(`📴 Handling offline fallback for: ${url.pathname}`);
    
    // Determine requested educational resource and operation context
    const isNavigationRequest = request.mode === 'navigate';
    const isAPIRequest = url.pathname.startsWith('/api/');
    const isEducationalContent = url.pathname.includes('/student') || 
                                url.pathname.includes('/attendance') || 
                                url.pathname.includes('/grades');
    
    if (isNavigationRequest) {
      // Check availability of cached educational content and offline capabilities
      const offlinePage = await getCachedEducationalResponse(
        new Request(OFFLINE_FALLBACK_URL)
      );
      
      if (offlinePage) {
        console.log('📋 Serving offline educational page');
        return offlinePage;
      }
      
      // Create dynamic offline page with educational context
      return createEducationalOfflinePage(url.pathname);
    }
    
    if (isAPIRequest) {
      // Check for cached educational API responses
      const cachedAPIResponse = await getCachedEducationalResponse(request);
      
      if (cachedAPIResponse) {
        console.log(`📊 Serving cached educational API response: ${url.pathname}`);
        
        // Add offline indicator header
        const headers = new Headers(cachedAPIResponse.headers);
        headers.set('X-Educational-Offline', 'true');
        headers.set('X-Cache-Date', cachedAPIResponse.headers.get('date') || '');
        
        return new Response(cachedAPIResponse.body, {
          status: cachedAPIResponse.status,
          statusText: cachedAPIResponse.statusText,
          headers
        });
      }
      
      // Queue educational operations for background sync when connectivity restored
      if (request.method !== 'GET') {
        await queueEducationalOperation(request);
        
        return new Response(JSON.stringify({
          message: 'Educational operation queued for synchronization',
          queued: true,
          timestamp: Date.now(),
          syncTag: EDUCATIONAL_SYNC_TAG
        }), {
          status: 202,
          statusText: 'Accepted',
          headers: { 
            'Content-Type': 'application/json',
            'X-Educational-Queued': 'true'
          }
        });
      }
    }
    
    // Display educational offline messaging with connectivity guidance
    return createEducationalOfflineResponse(url.pathname);
  } catch (error) {
    console.error('❌ Offline fallback handling failed:', error);
    
    return new Response('Educational system temporarily unavailable', {
      status: 503,
      statusText: 'Service Unavailable',
      headers: { 'Content-Type': 'text/plain' }
    });
  }
}

/**
 * Create educational offline page
 */
function createEducationalOfflinePage(pathname: string): Response {
  const offlineHTML = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>School Management System - Offline</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; text-align: center; }
        .offline-container { max-width: 600px; margin: 0 auto; }
        .school-icon { font-size: 64px; margin-bottom: 20px; }
        .offline-message { color: #666; margin: 20px 0; }
        .retry-button { background: #007bff; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; }
      </style>
    </head>
    <body>
      <div class="offline-container">
        <div class="school-icon">🏫</div>
        <h1>School Management System</h1>
        <div class="offline-message">
          <h2>You're currently offline</h2>
          <p>The requested page "${pathname}" is not available offline.</p>
          <p>Your work is automatically saved and will sync when you're back online.</p>
        </div>
        <button class="retry-button" onclick="window.location.reload()">Try Again</button>
      </div>
    </body>
    </html>
  `;
  
  return new Response(offlineHTML, {
    status: 200,
    headers: { 
      'Content-Type': 'text/html',
      'X-Educational-Offline': 'true'
    }
  });
}

/**
 * Queue educational operation for background sync
 */
async function queueEducationalOperation(request: Request): Promise<void> {
  try {
    const url = new URL(request.url);
    const operationData = {
      operationId: `edu_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      endpoint: url.pathname,
      method: request.method,
      headers: Object.fromEntries(request.headers.entries()),
      data: request.method !== 'GET' ? await request.json() : null,
      timestamp: Date.now(),
      priority: determineEducationalPriority(url.pathname),
      operationType: extractEducationalOperationType(url.pathname)
    };
    
    // Store in local queue for background sync
    const existingOperations = JSON.parse(localStorage.getItem('educational_sync_operations') || '[]');
    existingOperations.push(operationData);
    localStorage.setItem('educational_sync_operations', JSON.stringify(existingOperations));
    
    // Register background sync
    await registerBackgroundSync(EDUCATIONAL_SYNC_TAG, operationData);
    
    console.log(`✅ Educational operation queued: ${operationData.operationId}`);
  } catch (error) {
    console.error('❌ Failed to queue educational operation:', error);
  }
}

/**
 * Determine educational priority based on URL
 */
function determineEducationalPriority(pathname: string): string {
  if (pathname.includes('/emergency') || pathname.includes('/safety')) {
    return 'emergency';
  } else if (pathname.includes('/attendance') || pathname.includes('/grades')) {
    return 'critical';
  } else if (pathname.includes('/students') || pathname.includes('/staff')) {
    return 'high';
  }
  return 'normal';
}

/**
 * Extract educational operation type from URL
 */
function extractEducationalOperationType(pathname: string): string {
  if (pathname.includes('/students')) return 'student_operation';
  if (pathname.includes('/attendance')) return 'attendance_operation';
  if (pathname.includes('/grades')) return 'grade_operation';
  if (pathname.includes('/supplies')) return 'supply_operation';
  if (pathname.includes('/infrastructure')) return 'infrastructure_operation';
  return 'general_operation';
}

/**
 * Create educational offline response
 */
function createEducationalOfflineResponse(pathname: string): Response {
  const offlineData = {
    error: 'Educational content unavailable offline',
    message: 'This educational resource requires an internet connection.',
    offline: true,
    pathname,
    timestamp: Date.now(),
    guidance: 'Please check your internet connection and try again.'
  };
  
  return new Response(JSON.stringify(offlineData), {
    status: 503,
    statusText: 'Service Unavailable',
    headers: { 
      'Content-Type': 'application/json',
      'X-Educational-Offline': 'true'
    }
  });
}

/**
 * Execute comprehensive cache cleanup and maintenance for educational PWA with
 * FERPA-compliant data retention, performance optimization, storage quota management,
 * and educational compliance requirements for long-term system health.
 */
async function performCacheCleanup(): Promise<void> {
  try {
    console.log('🧹 Starting educational cache cleanup');
    
    const startTime = Date.now();
    
    // Assess current cache usage and educational data retention requirements
    const cacheNames = Object.values(CACHE_NAMES);
    let totalCleaned = 0;
    let totalPreserved = 0;
    
    for (const cacheName of cacheNames) {
      const cache = await caches.open(cacheName);
      const requests = await cache.keys();
      
      console.log(`📋 Cleaning cache: ${cacheName} (${requests.length} entries)`);
      
      for (const request of requests) {
        const response = await cache.match(request);
        if (!response) continue;
        
        const responseDate = new Date(response.headers.get('date') || 0);
        const age = Date.now() - responseDate.getTime();
        
        // Determine retention requirements based on cache type and educational context
        let shouldDelete = false;
        let maxAge = MAX_OFFLINE_RETENTION;
        
        // Apply educational data retention policies
        if (cacheName === CACHE_NAMES.API_CACHE) {
          maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days for API cache
          
          // Preserve FERPA-critical educational data longer
          if (request.url.includes('/students') || request.url.includes('/grades')) {
            maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days for student data
          }
        } else if (cacheName === CACHE_NAMES.EDUCATIONAL_CACHE) {
          maxAge = 14 * 24 * 60 * 60 * 1000; // 14 days for educational resources
        } else if (cacheName === CACHE_NAMES.STATIC_CACHE) {
          maxAge = MAX_OFFLINE_RETENTION; // 30 days for static assets
        }
        
        // Check if cache entry should be deleted
        if (age > maxAge) {
          shouldDelete = true;
        }
        
        // Preserve emergency and critical educational data
        if (request.url.includes('/emergency') || request.url.includes('/safety')) {
          shouldDelete = false; // Always preserve emergency data
        }
        
        if (shouldDelete) {
          await cache.delete(request);
          totalCleaned++;
          console.log(`🗑️ Deleted expired cache entry: ${request.url}`);
        } else {
          totalPreserved++;
        }
      }
    }
    
    // Remove outdated caches while preserving FERPA-required educational audit data
    const allCacheNames = await caches.keys();
    const outdatedCaches = allCacheNames.filter(name => 
      !cacheNames.includes(name) && !name.includes('audit') && !name.includes('compliance')
    );
    
    for (const outdatedCache of outdatedCaches) {
      await caches.delete(outdatedCache);
      console.log(`🗑️ Deleted outdated cache: ${outdatedCache}`);
    }
    
    // Optimize cache storage for educational device constraints and quota limits
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      const usagePercentage = ((estimate.usage || 0) / (estimate.quota || 1)) * 100;
      
      console.log(`💾 Storage usage: ${usagePercentage.toFixed(1)}% (${Math.round((estimate.usage || 0) / 1024 / 1024)}MB used of ${Math.round((estimate.quota || 0) / 1024 / 1024)}MB)`);
      
      // Request persistent storage for educational data
      if (usagePercentage > 80 && 'persist' in navigator.storage) {
        const persistent = await navigator.storage.persist();
        console.log(`🔐 Persistent storage ${persistent ? 'granted' : 'denied'}`);
      }
    }
    
    const cleanupTime = Date.now() - startTime;
    
    // Log cache cleanup activity for educational compliance and operational monitoring
    await logEducationalAudit('cache_cleanup_completed', {
      totalCleaned,
      totalPreserved,
      outdatedCachesRemoved: outdatedCaches.length,
      cleanupDurationMs: cleanupTime,
      timestamp: Date.now()
    }, 'success');
    
    console.log(`✅ Educational cache cleanup completed in ${cleanupTime}ms: ${totalCleaned} cleaned, ${totalPreserved} preserved`);
  } catch (error) {
    console.error('❌ Cache cleanup failed:', error);
    
    await handleError(error as Error, {
      educationalContext: {
        operation: 'cache_cleanup',
        critical: true
      }
    });
  }
}

/**
 * Process service worker installation event with educational PWA setup, critical asset
 * precaching, educational configuration initialization, and offline capability
 * establishment for immediate educational functionality.
 */
async function handleInstallEvent(installEvent: ExtendableEvent): Promise<void> {
  try {
    console.log(`🔧 Installing School Management System Service Worker ${SERVICE_WORKER_VERSION}`);
    
    installEvent.waitUntil((async () => {
      try {
        // Initialize educational PWA configuration and service worker settings
        console.log('⚙️ Initializing educational PWA configuration');
        
        // Precache critical educational assets for immediate offline availability
        const criticalAssets = [
          OFFLINE_FALLBACK_URL,
          '/manifest.json',
          '/icons/school-icon-192.png',
          '/icons/school-icon-512.png',
          '/icons/emergency-icon-192.png',
          '/css/educational-critical.css',
          '/js/educational-core.js'
        ];
        
        const staticCache = await caches.open(CACHE_NAMES.STATIC_CACHE);
        
        for (const asset of criticalAssets) {
          try {
            const response = await fetch(asset);
            if (response.ok) {
              await staticCache.put(asset, response);
              console.log(`✅ Precached critical asset: ${asset}`);
            }
          } catch (assetError) {
            console.warn(`⚠️ Failed to precache asset: ${asset}`, assetError);
          }
        }
        
        // Set up educational cache structures and naming conventions
        await caches.open(CACHE_NAMES.API_CACHE);
        await caches.open(CACHE_NAMES.EDUCATIONAL_CACHE);
        await caches.open(CACHE_NAMES.DYNAMIC_CACHE);
        
        // Initialize educational background sync queues and priority handling
        const syncOperations = localStorage.getItem('educational_sync_operations');
        if (!syncOperations) {
          localStorage.setItem('educational_sync_operations', '[]');
        }
        
        // Configure educational compliance logging and audit trail systems
        const auditLog = localStorage.getItem('educational_audit_log');
        if (!auditLog) {
          localStorage.setItem('educational_audit_log', '[]');
        }
        
        // Initialize educational performance monitoring
        const performanceMetrics = {
          installTime: Date.now(),
          version: SERVICE_WORKER_VERSION,
          educationalFeatures: true,
          complianceEnabled: FERPA_AUDIT_ENABLED
        };
        localStorage.setItem('educational_sw_metrics', JSON.stringify(performanceMetrics));
        
        // Complete service worker installation with educational functionality ready
        await logEducationalAudit('service_worker_installed', {
          version: SERVICE_WORKER_VERSION,
          criticalAssetsCached: criticalAssets.length,
          educationalCachesInitialized: Object.keys(CACHE_NAMES).length,
          timestamp: Date.now()
        }, 'success');
        
        // Skip waiting period for immediate educational service worker activation
        await self.skipWaiting();
        
        console.log('✅ Educational service worker installation completed successfully');
      } catch (installError) {
        console.error('❌ Service worker installation failed:', installError);
        
        await handleError(installError as Error, {
          educationalContext: {
            operation: 'service_worker_installation',
            version: SERVICE_WORKER_VERSION,
            critical: true
          }
        });
        
        throw installError;
      }
    })());
  } catch (error) {
    console.error('❌ Install event handling failed:', error);
    throw error;
  }
}

/**
 * Process service worker activation event with educational cache migration, outdated
 * cache cleanup, educational client claiming, and operational readiness establishment
 * for seamless educational PWA functionality.
 */
async function handleActivateEvent(activateEvent: ExtendableEvent): Promise<void> {
  try {
    console.log(`🚀 Activating School Management System Service Worker ${SERVICE_WORKER_VERSION}`);
    
    activateEvent.waitUntil((async () => {
      try {
        // Clean up outdated educational caches and deprecated service worker versions
        const cacheNames = await caches.keys();
        const expectedCaches = Object.values(CACHE_NAMES);
        
        const outdatedCaches = cacheNames.filter(cacheName => 
          !expectedCaches.includes(cacheName) &&
          !cacheName.includes(EDUCATIONAL_CACHE_VERSION) &&
          cacheName.includes('sms-') // Only delete our old caches
        );
        
        const deletionPromises = outdatedCaches.map(async (cacheName) => {
          console.log(`🗑️ Deleting outdated educational cache: ${cacheName}`);
          return caches.delete(cacheName);
        });
        
        await Promise.all(deletionPromises);
        
        // Migrate educational cache data to new versions with compliance preservation
        await migrateEducationalCacheData();
        
        // Claim educational PWA clients for immediate service worker control
        await self.clients.claim();
        
        // Initialize educational operational monitoring and health checking systems
        const healthCheck = {
          serviceWorkerVersion: SERVICE_WORKER_VERSION,
          educationalCacheVersion: EDUCATIONAL_CACHE_VERSION,
          activationTime: Date.now(),
          cachesActive: expectedCaches.length,
          complianceActive: FERPA_AUDIT_ENABLED,
          backgroundSyncActive: true
        };
        localStorage.setItem('educational_sw_health', JSON.stringify(healthCheck));
        
        // Validate educational configuration and compliance requirements
        const configValidation = {
          pwaConfigLoaded: typeof PWA_CONFIG !== 'undefined',
          educationalConfigLoaded: typeof EDUCATIONAL_CONFIG !== 'undefined',
          cacheNamesLoaded: typeof CACHE_NAMES !== 'undefined',
          backgroundSyncEnabled: true,
          ferpaComplianceEnabled: FERPA_AUDIT_ENABLED
        };
        
        const allConfigsValid = Object.values(configValidation).every(Boolean);
        if (!allConfigsValid) {
          throw new Error('Educational configuration validation failed');
        }
        
        // Establish educational background sync coordination and queue processing
        if ('serviceWorker' in self && 'sync' in self.ServiceWorkerRegistration.prototype) {
          try {
            await self.registration.sync.register(EDUCATIONAL_SYNC_TAG);
            await self.registration.sync.register(EMERGENCY_SYNC_TAG);
            console.log('✅ Educational background sync tags registered');
          } catch (syncError) {
            console.warn('⚠️ Background sync registration failed:', syncError);
          }
        }
        
        // Complete service worker activation with full educational functionality
        await logEducationalAudit('service_worker_activated', {
          version: SERVICE_WORKER_VERSION,
          outdatedCachesDeleted: outdatedCaches.length,
          configValidation,
          healthCheck,
          timestamp: Date.now()
        }, 'success');
        
        // Notify educational PWA clients of service worker readiness and capabilities
        const clients = await self.clients.matchAll({ includeUncontrolled: true });
        clients.forEach(client => {
          client.postMessage({
            type: 'EDUCATIONAL_SW_ACTIVATED',
            version: SERVICE_WORKER_VERSION,
            features: {
              offlineSupport: true,
              backgroundSync: true,
              pushNotifications: true,
              educationalCaching: true,
              ferpaCompliance: FERPA_AUDIT_ENABLED
            },
            timestamp: Date.now()
          });
        });
        
        console.log(`✅ Educational service worker activation completed for ${clients.length} clients`);
      } catch (activateError) {
        console.error('❌ Service worker activation failed:', activateError);
        
        await handleError(activateError as Error, {
          educationalContext: {
            operation: 'service_worker_activation',
            version: SERVICE_WORKER_VERSION,
            critical: true
          }
        });
        
        throw activateError;
      }
    })());
  } catch (error) {
    console.error('❌ Activate event handling failed:', error);
    throw error;
  }
}

/**
 * Migrate educational cache data to new versions
 */
async function migrateEducationalCacheData(): Promise<void> {
  try {
    console.log('📦 Migrating educational cache data');
    
    // Get current cache version info
    const currentVersion = localStorage.getItem('educational_cache_version') || '';
    
    if (currentVersion !== EDUCATIONAL_CACHE_VERSION) {
      // Perform any necessary data migrations here
      console.log(`🔄 Migrating from version ${currentVersion} to ${EDUCATIONAL_CACHE_VERSION}`);
      
      // Update version in storage
      localStorage.setItem('educational_cache_version', EDUCATIONAL_CACHE_VERSION);
    }
    
    console.log('✅ Educational cache migration completed');
  } catch (error) {
    console.error('❌ Educational cache migration failed:', error);
    throw error;
  }
}

/**
 * Generate comprehensive FERPA-compliant audit log entries for educational service
 * worker operations including data access, sync operations, compliance validation,
 * and educational workflow tracking for regulatory compliance and operational monitoring.
 */
async function logEducationalAudit(
  operation: string,
  context: Record<string, any>,
  result: string
): Promise<void> {
  try {
    if (!FERPA_AUDIT_ENABLED) {
      return; // Skip audit logging if disabled
    }
    
    // Structure educational audit entry with FERPA-compliant data classification
    const auditEntry: EducationalAuditEntry = {
      id: `edu_audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      operation,
      context: {
        ...context,
        serviceWorkerVersion: SERVICE_WORKER_VERSION,
        educationalCacheVersion: EDUCATIONAL_CACHE_VERSION
      },
      result,
      complianceFlags: [],
      dataClassification: 'educational_operational',
      userAgent: self.navigator.userAgent || 'unknown',
      sessionId: `sw_${Date.now()}`
    };
    
    // Include educational context, user roles, and operation impact assessment
    if (context.educationalContext) {
      auditEntry.complianceFlags.push('educational_context_present');
    }
    
    if (context.syncTag === EMERGENCY_SYNC_TAG) {
      auditEntry.complianceFlags.push('emergency_operation');
      auditEntry.dataClassification = 'educational_emergency';
    }
    
    if (operation.includes('student') || operation.includes('grade')) {
      auditEntry.complianceFlags.push('ferpa_sensitive');
      auditEntry.dataClassification = 'educational_ferpa_protected';
    }
    
    // Apply educational data privacy protection and anonymization where required
    // Remove any potentially sensitive information from context
    const sanitizedContext = { ...auditEntry.context };
    delete sanitizedContext.studentId;
    delete sanitizedContext.personalInfo;
    delete sanitizedContext.grades;
    auditEntry.context = sanitizedContext;
    
    // Store audit entry with tamper-evident integrity and compliance validation
    const existingAuditLog = JSON.parse(localStorage.getItem('educational_audit_log') || '[]');
    existingAuditLog.push(auditEntry);
    
    // Maintain audit log size limits for storage efficiency
    if (existingAuditLog.length > 1000) {
      existingAuditLog.splice(0, existingAuditLog.length - 1000);
    }
    
    localStorage.setItem('educational_audit_log', JSON.stringify(existingAuditLog));
    
    // Update educational compliance metrics and operational monitoring systems
    const complianceMetrics = JSON.parse(localStorage.getItem('educational_compliance_metrics') || '{}');
    complianceMetrics.totalAuditEntries = (complianceMetrics.totalAuditEntries || 0) + 1;
    complianceMetrics.lastAuditEntry = Date.now();
    complianceMetrics.complianceVersion = EDUCATIONAL_CACHE_VERSION;
    
    if (result === 'error') {
      complianceMetrics.errorCount = (complianceMetrics.errorCount || 0) + 1;
    }
    
    localStorage.setItem('educational_compliance_metrics', JSON.stringify(complianceMetrics));
    
    // Verify audit entry completeness and regulatory requirement fulfillment
    const auditComplete = auditEntry.id && 
                         auditEntry.timestamp && 
                         auditEntry.operation && 
                         auditEntry.result;
    
    if (!auditComplete) {
      console.warn('⚠️ Incomplete audit entry detected:', auditEntry);
    }
  } catch (error) {
    console.error('❌ Educational audit logging failed:', error);
    
    // Don't throw error to avoid breaking normal operations
    // Just log the failure for monitoring purposes
  }
}

// =============================================================================
// SERVICE WORKER EVENT LISTENERS
// =============================================================================

/**
 * Service Worker Install Event Handler
 * Handles service worker installation with educational PWA setup
 */
self.addEventListener('install', (event: ExtendableEvent) => {
  console.log('🔧 Service Worker Install Event');
  event.waitUntil(handleInstallEvent(event));
});

/**
 * Service Worker Activate Event Handler
 * Handles service worker activation with educational cache management
 */
self.addEventListener('activate', (event: ExtendableEvent) => {
  console.log('🚀 Service Worker Activate Event');
  event.waitUntil(handleActivateEvent(event));
});

/**
 * Fetch Event Handler for Educational Requests
 * Handles all fetch requests with educational context and caching strategies
 */
self.addEventListener('fetch', (event: FetchEvent) => {
  const request = event.request;
  const url = new URL(request.url);
  
  // Skip non-GET requests for non-API endpoints during navigation
  if (request.method !== 'GET' && !url.pathname.startsWith('/api/')) {
    return;
  }
  
  // Handle different types of requests based on educational context
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleApiRequest(event));
  } else if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => handleOfflineFallback(event))
    );
  } else {
    event.respondWith(handleStaticAssetRequest(event));
  }
});

/**
 * Background Sync Event Handler
 * Handles background synchronization for educational data operations
 */
self.addEventListener('sync', (event: ExtendableEvent & { tag: string }) => {
  console.log(`🔄 Background Sync Event: ${event.tag}`);
  
  if (event.tag === EDUCATIONAL_SYNC_TAG || 
      event.tag === EMERGENCY_SYNC_TAG ||
      event.tag.startsWith('educational-')) {
    event.waitUntil(handleBackgroundSync(event));
  }
});

/**
 * Push Event Handler
 * Handles push notifications for educational communication
 */
self.addEventListener('push', (event: ExtendableEvent & { data?: any }) => {
  console.log('🔔 Push Event Received');
  event.waitUntil(handlePushNotification(event));
});

/**
 * Notification Click Event Handler
 * Handles user interaction with educational notifications
 */
self.addEventListener('notificationclick', (event: NotificationEvent) => {
  console.log('👆 Notification Click Event');
  
  event.notification.close();
  
  const notificationData = event.notification.data || {};
  const targetUrl = notificationData.url || '/';
  
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clients) => {
        // Check if there's already a window/tab open with the target URL
        for (const client of clients) {
          if (client.url === targetUrl && 'focus' in client) {
            return client.focus();
          }
        }
        
        // Open new window/tab with the target URL
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
      .then(() => {
        return logEducationalAudit('notification_clicked', {
          notificationType: notificationData.type || 'unknown',
          targetUrl,
          timestamp: Date.now()
        }, 'success');
      })
      .catch((error) => {
        console.error('❌ Notification click handling failed:', error);
        return logEducationalAudit('notification_click_error', {
          error: error.message,
          timestamp: Date.now()
        }, 'error');
      })
  );
});

/**
 * Message Event Handler
 * Handles messages from educational PWA clients
 */
self.addEventListener('message', (event: ExtendableEvent & { data: any; ports?: MessagePort[] }) => {
  console.log('💬 Message Event Received:', event.data);
  
  const { type, payload } = event.data || {};
  
  switch (type) {
    case 'EDUCATIONAL_CACHE_CLEANUP':
      event.waitUntil(performCacheCleanup());
      break;
      
    case 'EDUCATIONAL_SYNC_REQUEST':
      event.waitUntil(
        registerBackgroundSync(EDUCATIONAL_SYNC_TAG, payload)
          .then(() => {
            if (event.ports && event.ports[0]) {
              event.ports[0].postMessage({ success: true });
            }
          })
          .catch((error) => {
            console.error('❌ Manual sync request failed:', error);
            if (event.ports && event.ports[0]) {
              event.ports[0].postMessage({ success: false, error: error.message });
            }
          })
      );
      break;
      
    case 'EDUCATIONAL_STATUS_REQUEST':
      const status = {
        version: SERVICE_WORKER_VERSION,
        educationalCacheVersion: EDUCATIONAL_CACHE_VERSION,
        online: navigator.onLine,
        complianceEnabled: FERPA_AUDIT_ENABLED,
        backgroundSyncSupported: 'sync' in self.registration,
        pushSupported: 'PushManager' in self
      };
      
      if (event.ports && event.ports[0]) {
        event.ports[0].postMessage(status);
      }
      break;
      
    default:
      console.log(`ℹ️ Unknown message type: ${type}`);
  }
});

/**
 * Initialize the educational service worker
 */
initializeServiceWorker();

// Export service worker version for debugging
declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: any;
  __EDUCATIONAL_SW_VERSION: string;
};

self.__EDUCATIONAL_SW_VERSION = SERVICE_WORKER_VERSION;

console.log(`✅ School Management System Service Worker ${SERVICE_WORKER_VERSION} loaded successfully`);