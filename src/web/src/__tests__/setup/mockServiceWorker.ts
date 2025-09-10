/**
 * Comprehensive Service Worker Mocking Infrastructure for School Management System PWA Testing
 * 
 * Provides realistic Service Worker simulation including registration, lifecycle management,
 * background sync, caching strategies, push notifications, and offline-first functionality testing.
 * Implements educational-specific Service Worker mocking for testing PWA compliance, offline
 * educational workflows, background synchronization, FERPA/COPPA compliance scenarios, and
 * comprehensive educational service worker behavior with realistic messaging, event handling,
 * and cache management for thorough PWA testing coverage.
 * 
 * Features:
 * - Complete Service Worker lifecycle simulation (install, activate, fetch, sync, push)
 * - Educational workflow testing with 30-day offline capability
 * - FERPA/COPPA compliant notification handling and data protection
 * - Background sync with educational priority queue management
 * - Multi-layer caching strategies for educational assets
 * - Role-based service worker functionality testing
 * - Network condition simulation for adaptive behavior
 * - Comprehensive audit trails and compliance validation
 * - Educational context-aware conflict resolution
 * - Performance monitoring and optimization testing
 * 
 * @fileoverview Service Worker mocking infrastructure for educational PWA testing
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 * @offline-support 30-day capability testing
 */

// Import comprehensive type definitions for sync operations and educational workflows
import {
  SyncOperation,
  SyncStatus,
  SyncEntityType,
  SyncOperationType,
  SyncPriority,
  NetworkStatus,
  NetworkCondition,
  ConflictType,
  ConflictResolutionStrategy,
  EducationalContext,
  SyncResult,
  SyncBatch,
  SyncError
} from '../../types/sync';

// Import notification system types for educational communication testing
import {
  NotificationPermission,
  NotificationType,
  NotificationPriority,
  NotificationChannel,
  NotificationStatus,
  Notification,
  NotificationSender,
  NotificationRecipient,
  EducationalNotificationContext,
  NotificationCompliance,
  PushSubscription
} from '../../types/notification';

// Import authentication and role-based access control types
import {
  UserRole,
  AuthUser,
  Permission,
  ComplianceLevel,
  AuditLog,
  AuditAction,
  AuditResult
} from '../../types/auth';

// Import storage and configuration constants for PWA functionality
import {
  CACHE_NAMES,
  CACHE_STRATEGIES,
  DATABASE_NAME,
  SYNC_STORAGE_CONFIG,
  EDUCATIONAL_DATA_SETTINGS,
  PERFORMANCE_SETTINGS
} from '../../constants/storage';

// Import PWA and educational configuration constants
import {
  PWA_CONFIG,
  EDUCATIONAL_CONFIG,
  SECURITY_CONFIG,
  FEATURE_FLAGS
} from '../../constants/config';

// Import test fixture data for realistic educational scenarios
import {
  mockStudentData,
  generateStudentDataSet,
  mockGuardianPrimary,
  mockStudentElementary,
  mockStudentSpecialNeeds
} from '../fixtures/studentData';

// Import Jest testing framework for comprehensive mocking capabilities
import * as jest from 'jest'; // ^29.7.0

// =============================================================================
// GLOBAL MOCK CONFIGURATION CONSTANTS
// =============================================================================

/** Service Worker scope for educational PWA testing */
export const MOCK_SW_SCOPE = '/';

/** Service Worker URL for testing scenarios */
export const MOCK_SW_URL = '/mock-sw.js';

/** Cache version for PWA asset management testing */
export const MOCK_CACHE_VERSION = 'v1.0.0-test';

/** Background sync tag for educational workflow testing */
export const MOCK_SYNC_TAG = 'background-sync-test';

/** Notification tag for educational communication testing */
export const MOCK_NOTIFICATION_TAG = 'educational-notification-test';

/** Educational Service Worker configuration for testing scenarios */
export const EDUCATIONAL_SW_CONFIG = {
  schoolId: 'TEST_SCHOOL_001',
  academicYear: '2024-2025',
  offlineCapable: true,
  syncEnabled: true,
  complianceMode: true,
  maxOfflineDays: 30,
  educationalPriority: true,
  auditingEnabled: true,
  encryptionRequired: true
};

// =============================================================================
// SERVICE WORKER MOCK INTERFACES AND TYPES
// =============================================================================

/**
 * Service Worker mock configuration interface for educational testing scenarios
 */
interface ServiceWorkerMockConfig {
  scope: string;
  url: string;
  educationalContext: EducationalContext;
  offlineCapable: boolean;
  complianceMode: boolean;
  auditingEnabled: boolean;
  encryptionRequired: boolean;
  maxOfflineDays: number;
  cacheStrategies: typeof CACHE_STRATEGIES;
  syncConfig: typeof SYNC_STORAGE_CONFIG;
}

/**
 * Mock Service Worker registration interface with comprehensive PWA functionality
 */
interface MockServiceWorkerRegistration extends ServiceWorkerRegistration {
  mockInstalling: MockServiceWorker | null;
  mockWaiting: MockServiceWorker | null;
  mockActive: MockServiceWorker | null;
  mockScope: string;
  mockUpdatefound: boolean;
  mockPushManager: MockPushManager;
  mockSync: MockSyncManager;
  mockNotifications: MockNotificationManager;
}

/**
 * Mock Service Worker interface with educational functionality
 */
interface MockServiceWorker extends ServiceWorker {
  mockState: ServiceWorkerState;
  mockScriptURL: string;
  mockEducationalContext: EducationalContext;
  mockMessageHandlers: Map<string, Function>;
  mockEventHandlers: Map<string, Function>;
  mockCacheManager: MockCacheManager;
  mockSyncQueue: SyncOperation[];
  mockMetrics: ServiceWorkerMockMetrics;
}

/**
 * Mock Background Sync interface for educational workflow testing
 */
interface MockBackgroundSync {
  register: jest.Mock;
  getTags: jest.Mock;
  mockSyncQueue: SyncOperation[];
  mockEducationalRules: any;
  mockConflictResolver: any;
}

/**
 * Mock Cache Manager interface for PWA caching strategy testing
 */
interface MockCacheManager {
  open: jest.Mock;
  match: jest.Mock;
  add: jest.Mock;
  addAll: jest.Mock;
  put: jest.Mock;
  delete: jest.Mock;
  keys: jest.Mock;
  mockCaches: Map<string, Map<string, Response>>;
  mockHitRates: Map<string, number>;
  mockEducationalAssets: Map<string, any>;
}

/**
 * Mock Push Manager interface for educational notification testing
 */
interface MockPushManager extends PushManager {
  mockSubscription: PushSubscription | null;
  mockPermissionState: NotificationPermission;
  mockEducationalNotifications: Notification[];
  mockComplianceValidator: any;
}

/**
 * Mock Sync Manager interface for background synchronization testing
 */
interface MockSyncManager {
  register: jest.Mock;
  getTags: jest.Mock;
  mockTags: string[];
  mockEducationalSync: boolean;
}

/**
 * Mock Notification Manager interface for educational communication testing
 */
interface MockNotificationManager {
  permission: NotificationPermission;
  requestPermission: jest.Mock;
  showNotification: jest.Mock;
  getNotifications: jest.Mock;
  mockNotifications: Notification[];
  mockEducationalCompliance: boolean;
}

/**
 * Service Worker performance and usage metrics for educational testing
 */
interface ServiceWorkerMockMetrics {
  installEvents: number;
  activateEvents: number;
  fetchEvents: number;
  syncEvents: number;
  pushEvents: number;
  cacheHits: number;
  cacheMisses: number;
  syncOperations: number;
  educationalWorkflows: number;
  complianceChecks: number;
  offlineOperations: number;
}

/**
 * Offline workflow simulation configuration for educational testing
 */
interface OfflineWorkflowConfig {
  workflowType: 'enrollment' | 'attendance' | 'supply_management' | 'infrastructure_assessment';
  duration: number;
  operationsCount: number;
  networkQuality: NetworkCondition;
  educationalContext: EducationalContext;
  complianceRequired: boolean;
}

/**
 * Network simulation options for adaptive behavior testing
 */
interface NetworkSimulationOptions {
  transitionDuration: number;
  qualityCharacteristics: {
    bandwidth: number;
    latency: number;
    reliability: number;
  };
  educationalPriority: boolean;
}

/**
 * Educational compliance validation report interface
 */
interface EducationalComplianceReport {
  isCompliant: boolean;
  ferpaViolations: any[];
  coppaViolations: any[];
  auditTrailComplete: boolean;
  encryptionCompliant: boolean;
  accessControlValid: boolean;
  dataMinimizationCompliant: boolean;
  recommendations: string[];
  timestamp: number;
}

// =============================================================================
// GLOBAL MOCK STATE MANAGEMENT
// =============================================================================

/** Global Service Worker mock state for test isolation */
let globalMockState: {
  isInitialized: boolean;
  registrations: Map<string, MockServiceWorkerRegistration>;
  activeServiceWorker: MockServiceWorker | null;
  networkStatus: NetworkStatus;
  cacheStorage: Map<string, any>;
  syncQueue: SyncOperation[];
  notificationQueue: Notification[];
  metrics: ServiceWorkerMockMetrics;
  educationalContext: EducationalContext;
} = {
  isInitialized: false,
  registrations: new Map(),
  activeServiceWorker: null,
  networkStatus: { online: true, condition: NetworkCondition.EXCELLENT },
  cacheStorage: new Map(),
  syncQueue: [],
  notificationQueue: [],
  metrics: {
    installEvents: 0,
    activateEvents: 0,
    fetchEvents: 0,
    syncEvents: 0,
    pushEvents: 0,
    cacheHits: 0,
    cacheMisses: 0,
    syncOperations: 0,
    educationalWorkflows: 0,
    complianceChecks: 0,
    offlineOperations: 0
  },
  educationalContext: {
    schoolId: EDUCATIONAL_SW_CONFIG.schoolId,
    academicYear: EDUCATIONAL_SW_CONFIG.academicYear,
    workflowType: 'enrollment',
    userRole: UserRole.TEACHER,
    complianceLevel: ComplianceLevel.FERPA,
    auditRequired: true
  }
};

// =============================================================================
// CORE SERVICE WORKER MOCKING FUNCTIONS
// =============================================================================

/**
 * Initialize comprehensive Service Worker mocking infrastructure for School Management System PWA testing
 * including registration, lifecycle events, background sync, caching strategies, push notifications, and
 * educational workflow simulation with FERPA/COPPA compliance testing support and realistic service worker
 * behavior for thorough PWA testing coverage.
 * 
 * @param config - Configuration options for service worker mocking including educational settings
 * @returns Promise that resolves when complete service worker mocking infrastructure is initialized
 */
export async function setupServiceWorkerMocks(config: Partial<ServiceWorkerMockConfig> = {}): Promise<void> {
  // Prevent duplicate initialization and ensure clean state
  if (globalMockState.isInitialized) {
    console.warn('Service Worker mocks already initialized. Call teardownServiceWorkerMocks() first.');
    return;
  }

  try {
    // Configure comprehensive mock settings with educational defaults
    const mockConfig: ServiceWorkerMockConfig = {
      scope: MOCK_SW_SCOPE,
      url: MOCK_SW_URL,
      educationalContext: {
        schoolId: EDUCATIONAL_SW_CONFIG.schoolId,
        academicYear: EDUCATIONAL_SW_CONFIG.academicYear,
        workflowType: 'enrollment',
        userRole: UserRole.TEACHER,
        complianceLevel: ComplianceLevel.FERPA,
        auditRequired: true,
        ...config.educationalContext
      },
      offlineCapable: true,
      complianceMode: true,
      auditingEnabled: true,
      encryptionRequired: true,
      maxOfflineDays: 30,
      cacheStrategies: CACHE_STRATEGIES,
      syncConfig: SYNC_STORAGE_CONFIG,
      ...config
    };

    // Initialize global ServiceWorker and ServiceWorkerContainer mock objects
    setupServiceWorkerGlobals();

    // Set up service worker registration mock with educational scope and lifecycle management
    const mockRegistration = await createMockServiceWorkerRegistration({
      scope: mockConfig.scope,
      url: mockConfig.url,
      educationalContext: mockConfig.educationalContext
    });
    globalMockState.registrations.set(mockConfig.scope, mockRegistration);

    // Configure service worker messaging mock for communication testing
    setupServiceWorkerMessaging(mockRegistration);

    // Initialize background sync API mock for offline-first educational workflows
    const backgroundSync = await mockBackgroundSync({
      educationalRules: SYNC_STORAGE_CONFIG.EDUCATIONAL_SYNC_RULES,
      conflictResolution: SYNC_STORAGE_CONFIG.CONFLICT_RESOLUTION_STRATEGY,
      maxQueueSize: SYNC_STORAGE_CONFIG.MAX_QUEUE_SIZE
    });

    // Set up Cache API mock for PWA caching strategies and educational asset management
    const cacheManager = await mockCacheManagement({
      cacheNames: CACHE_NAMES,
      strategies: CACHE_STRATEGIES,
      educationalAssets: true,
      compressionEnabled: true
    });

    // Configure push notification API mock for educational alerts and communication
    const pushNotifications = await mockPushNotifications({
      educationalTypes: true,
      complianceValidation: true,
      ferpaProtection: true,
      coppaCompliance: true
    });

    // Initialize service worker lifecycle event mocks
    setupServiceWorkerLifecycleEvents(mockRegistration);

    // Set up educational sync operation queue mock for background synchronization
    initializeEducationalSyncQueue(mockConfig.educationalContext);

    // Configure network status simulation for adaptive behavior testing
    setupNetworkStatusSimulation();

    // Initialize FERPA/COPPA compliance mocking for educational data protection
    setupEducationalCompliance(mockConfig.complianceMode);

    // Set up performance monitoring mocks for service worker optimization
    initializePerformanceMonitoring();

    // Configure educational workflow mocking for realistic testing scenarios
    setupEducationalWorkflowMocking(mockConfig.educationalContext);

    // Initialize error handling and recovery mocks for service worker resilience
    setupErrorHandlingMocks();

    // Mark service worker mocks as initialized and ready for testing
    globalMockState.isInitialized = true;
    globalMockState.educationalContext = mockConfig.educationalContext;

    console.log('Service Worker mocks initialized successfully with educational compliance');
  } catch (error) {
    console.error('Failed to initialize Service Worker mocks:', error);
    throw new Error(`Service Worker mock initialization failed: ${error.message}`);
  }
}

/**
 * Clean up and restore all Service Worker mocks after testing completion including registration
 * cleanup, event listener removal, cache cleanup, and restoration of original Service Worker APIs
 * for isolated test execution with complete educational testing environment reset.
 * 
 * @returns Promise that resolves when complete service worker mock cleanup is finished
 */
export async function teardownServiceWorkerMocks(): Promise<void> {
  try {
    // Clear all active service worker registrations and mock implementations
    globalMockState.registrations.clear();
    globalMockState.activeServiceWorker = null;

    // Remove all service worker event listeners and message handlers
    cleanupEventListeners();

    // Clean up background sync registration mocks and queue simulations
    globalMockState.syncQueue = [];

    // Clear Cache API mocks and restore original caches global object
    globalMockState.cacheStorage.clear();
    if ('caches' in globalThis) {
      delete (globalThis as any).caches;
    }

    // Reset push notification mocks and restore original Notification API
    globalMockState.notificationQueue = [];
    if ('Notification' in globalThis && (globalThis as any).mockNotification) {
      (globalThis as any).Notification = (globalThis as any).originalNotification;
      delete (globalThis as any).mockNotification;
      delete (globalThis as any).originalNotification;
    }

    // Clean up educational sync operation mocks and test data
    cleanupEducationalMocks();

    // Clear network status simulation and restore navigator.onLine behavior
    resetNetworkStatusSimulation();

    // Reset FERPA/COPPA compliance mocks and educational testing state
    cleanupComplianceMocks();

    // Clean up performance monitoring mocks and metrics collection
    resetPerformanceMetrics();

    // Clear educational workflow mocks and realistic testing scenarios
    cleanupEducationalWorkflows();

    // Restore original ServiceWorker and ServiceWorkerContainer globals
    restoreServiceWorkerGlobals();

    // Clear global mock configuration and educational service worker state
    globalMockState = {
      isInitialized: false,
      registrations: new Map(),
      activeServiceWorker: null,
      networkStatus: { online: true, condition: NetworkCondition.EXCELLENT },
      cacheStorage: new Map(),
      syncQueue: [],
      notificationQueue: [],
      metrics: {
        installEvents: 0,
        activateEvents: 0,
        fetchEvents: 0,
        syncEvents: 0,
        pushEvents: 0,
        cacheHits: 0,
        cacheMisses: 0,
        syncOperations: 0,
        educationalWorkflows: 0,
        complianceChecks: 0,
        offlineOperations: 0
      },
      educationalContext: {
        schoolId: EDUCATIONAL_SW_CONFIG.schoolId,
        academicYear: EDUCATIONAL_SW_CONFIG.academicYear,
        workflowType: 'enrollment',
        userRole: UserRole.TEACHER,
        complianceLevel: ComplianceLevel.FERPA,
        auditRequired: true
      }
    };

    console.log('Service Worker mocks cleaned up successfully');
  } catch (error) {
    console.error('Failed to cleanup Service Worker mocks:', error);
    throw new Error(`Service Worker mock cleanup failed: ${error.message}`);
  }
}

/**
 * Create mock ServiceWorkerRegistration object with comprehensive PWA functionality including
 * lifecycle management, background sync, push notifications, and educational context for testing
 * service worker registration and management scenarios.
 * 
 * @param config - Configuration for service worker registration mock
 * @returns Mock service worker registration object with comprehensive PWA functionality
 */
export function createMockServiceWorkerRegistration(config: {
  scope: string;
  url: string;
  educationalContext: EducationalContext;
}): MockServiceWorkerRegistration {
  // Create mock ServiceWorker instance with educational context
  const mockServiceWorker = createMockServiceWorker({
    scriptURL: config.url,
    educationalContext: config.educationalContext,
    state: 'activated' as ServiceWorkerState
  });

  // Create mock push manager with educational notification support
  const mockPushManager: MockPushManager = {
    subscribe: jest.fn().mockResolvedValue({
      endpoint: 'https://fcm.googleapis.com/fcm/send/educational-test-endpoint',
      keys: {
        p256dh: 'test-p256dh-key',
        auth: 'test-auth-key'
      }
    }),
    getSubscription: jest.fn().mockResolvedValue(null),
    permissionState: jest.fn().mockResolvedValue('granted' as PermissionState),
    mockSubscription: null,
    mockPermissionState: NotificationPermission.GRANTED,
    mockEducationalNotifications: [],
    mockComplianceValidator: jest.fn()
  } as any;

  // Create mock sync manager for background sync testing
  const mockSync: MockSyncManager = {
    register: jest.fn().mockImplementation((tag: string) => {
      globalMockState.metrics.syncOperations++;
      return Promise.resolve();
    }),
    getTags: jest.fn().mockResolvedValue([MOCK_SYNC_TAG]),
    mockTags: [MOCK_SYNC_TAG],
    mockEducationalSync: true
  };

  // Create mock notification manager for educational communication
  const mockNotifications: MockNotificationManager = {
    permission: NotificationPermission.GRANTED,
    requestPermission: jest.fn().mockResolvedValue(NotificationPermission.GRANTED),
    showNotification: jest.fn().mockImplementation((title: string, options?: NotificationOptions) => {
      const notification: Partial<Notification> = {
        notificationId: `NOTIF_${Date.now()}`,
        title,
        message: options?.body || '',
        type: NotificationType.ADMINISTRATIVE_NOTICE,
        priority: NotificationPriority.NORMAL,
        channel: NotificationChannel.PUSH
      };
      globalMockState.notificationQueue.push(notification as Notification);
      return Promise.resolve();
    }),
    getNotifications: jest.fn().mockResolvedValue(globalMockState.notificationQueue),
    mockNotifications: [],
    mockEducationalCompliance: true
  };

  // Create comprehensive mock service worker registration
  const mockRegistration: MockServiceWorkerRegistration = {
    installing: null,
    waiting: null,
    active: mockServiceWorker,
    scope: config.scope,
    navigationPreload: {
      enable: jest.fn().mockResolvedValue(undefined),
      disable: jest.fn().mockResolvedValue(undefined),
      setHeaderValue: jest.fn().mockResolvedValue(undefined),
      getState: jest.fn().mockResolvedValue({ enabled: false, headerValue: 'true' })
    },
    pushManager: mockPushManager,
    sync: mockSync,
    update: jest.fn().mockImplementation(() => {
      globalMockState.metrics.activateEvents++;
      return Promise.resolve();
    }),
    unregister: jest.fn().mockResolvedValue(true),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn().mockReturnValue(true),
    onupdatefound: null,

    // Educational mock extensions
    mockInstalling: null,
    mockWaiting: null,
    mockActive: mockServiceWorker,
    mockScope: config.scope,
    mockUpdatefound: false,
    mockPushManager: mockPushManager,
    mockSync: mockSync,
    mockNotifications: mockNotifications
  } as any;

  return mockRegistration;
}

/**
 * Create mock ServiceWorker object with comprehensive PWA functionality including fetch interception,
 * message handling, lifecycle events, and educational context for testing service worker behavior
 * and educational workflow coordination.
 * 
 * @param config - Configuration for service worker mock
 * @returns Mock service worker object with comprehensive educational PWA functionality
 */
export function createMockServiceWorker(config: {
  scriptURL: string;
  educationalContext: EducationalContext;
  state: ServiceWorkerState;
}): MockServiceWorker {
  // Create mock cache manager for educational asset management
  const mockCacheManager: MockCacheManager = {
    open: jest.fn().mockImplementation((cacheName: string) => {
      if (!globalMockState.cacheStorage.has(cacheName)) {
        globalMockState.cacheStorage.set(cacheName, new Map());
      }
      return Promise.resolve({
        match: jest.fn(),
        add: jest.fn(),
        addAll: jest.fn(),
        put: jest.fn(),
        delete: jest.fn(),
        keys: jest.fn()
      });
    }),
    match: jest.fn().mockImplementation((request: RequestInfo) => {
      const url = typeof request === 'string' ? request : request.url;
      for (const [cacheName, cache] of globalMockState.cacheStorage.entries()) {
        if (cache.has(url)) {
          globalMockState.metrics.cacheHits++;
          return Promise.resolve(new Response('Cached content'));
        }
      }
      globalMockState.metrics.cacheMisses++;
      return Promise.resolve(undefined);
    }),
    add: jest.fn().mockResolvedValue(undefined),
    addAll: jest.fn().mockResolvedValue(undefined),
    put: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn().mockResolvedValue(true),
    keys: jest.fn().mockResolvedValue([]),
    mockCaches: globalMockState.cacheStorage,
    mockHitRates: new Map(),
    mockEducationalAssets: new Map()
  };

  // Create comprehensive mock service worker
  const mockServiceWorker: MockServiceWorker = {
    scriptURL: config.scriptURL,
    state: config.state,
    onstatechange: null,
    onerror: null,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn().mockReturnValue(true),
    postMessage: jest.fn().mockImplementation((message: any) => {
      // Handle educational service worker messaging
      if (message.type === 'EDUCATIONAL_SYNC') {
        globalMockState.metrics.educationalWorkflows++;
      }
      return Promise.resolve();
    }),

    // Educational mock extensions
    mockState: config.state,
    mockScriptURL: config.scriptURL,
    mockEducationalContext: config.educationalContext,
    mockMessageHandlers: new Map(),
    mockEventHandlers: new Map(),
    mockCacheManager: mockCacheManager,
    mockSyncQueue: [],
    mockMetrics: globalMockState.metrics
  } as any;

  // Set up educational event handling
  setupEducationalEventHandling(mockServiceWorker);

  return mockServiceWorker;
}

/**
 * Set up comprehensive background sync mocking for testing offline-first educational workflows
 * including sync registration, queue management, conflict resolution, and educational data
 * synchronization with realistic background sync behavior simulation.
 * 
 * @param config - Configuration for background sync mocking
 * @returns Mock background sync interface with comprehensive educational sync functionality
 */
export async function mockBackgroundSync(config: {
  educationalRules: any;
  conflictResolution: any;
  maxQueueSize: number;
}): Promise<MockBackgroundSync> {
  const mockBackgroundSync: MockBackgroundSync = {
    register: jest.fn().mockImplementation(async (tag: string) => {
      // Simulate educational sync registration
      if (!globalMockState.syncQueue.find(op => op.operationId === tag)) {
        const syncOperation = createEducationalSyncOperation(
          SyncEntityType.STUDENTS,
          {
            priority: SyncPriority.HIGH,
            educationalContext: globalMockState.educationalContext,
            complianceRequired: true
          }
        );
        globalMockState.syncQueue.push(syncOperation);
        globalMockState.metrics.syncOperations++;
      }
      return Promise.resolve();
    }),
    getTags: jest.fn().mockImplementation(() => {
      return Promise.resolve(globalMockState.syncQueue.map(op => op.operationId));
    }),
    mockSyncQueue: globalMockState.syncQueue,
    mockEducationalRules: config.educationalRules,
    mockConflictResolver: jest.fn().mockImplementation((conflicts: any[]) => {
      // Simulate educational priority conflict resolution
      return conflicts.map(conflict => ({
        ...conflict,
        resolution: ConflictResolutionStrategy.EDUCATIONAL_PRIORITY,
        resolved: true,
        timestamp: Date.now()
      }));
    })
  };

  return mockBackgroundSync;
}

/**
 * Set up comprehensive cache management mocking for testing PWA caching strategies including
 * cache-first, network-first, stale-while-revalidate patterns, and educational asset management
 * with realistic cache behavior simulation and storage management.
 * 
 * @param config - Configuration for cache management mocking
 * @returns Mock cache management interface with comprehensive PWA caching functionality
 */
export async function mockCacheManagement(config: {
  cacheNames: typeof CACHE_NAMES;
  strategies: typeof CACHE_STRATEGIES;
  educationalAssets: boolean;
  compressionEnabled: boolean;
}): Promise<MockCacheManager> {
  // Initialize cache storage with educational cache names
  Object.values(config.cacheNames).forEach(cacheName => {
    if (!globalMockState.cacheStorage.has(cacheName)) {
      globalMockState.cacheStorage.set(cacheName, new Map());
    }
  });

  // Set up global caches API mock
  (globalThis as any).caches = {
    open: jest.fn().mockImplementation((cacheName: string) => {
      if (!globalMockState.cacheStorage.has(cacheName)) {
        globalMockState.cacheStorage.set(cacheName, new Map());
      }
      return Promise.resolve({
        match: jest.fn().mockImplementation((request: RequestInfo) => {
          const cache = globalMockState.cacheStorage.get(cacheName);
          const url = typeof request === 'string' ? request : request.url;
          if (cache?.has(url)) {
            globalMockState.metrics.cacheHits++;
            return Promise.resolve(new Response('Cached educational content'));
          }
          globalMockState.metrics.cacheMisses++;
          return Promise.resolve(undefined);
        }),
        put: jest.fn().mockImplementation((request: RequestInfo, response: Response) => {
          const cache = globalMockState.cacheStorage.get(cacheName);
          const url = typeof request === 'string' ? request : request.url;
          cache?.set(url, response);
          return Promise.resolve();
        }),
        add: jest.fn().mockResolvedValue(undefined),
        addAll: jest.fn().mockResolvedValue(undefined),
        delete: jest.fn().mockResolvedValue(true),
        keys: jest.fn().mockImplementation(() => {
          const cache = globalMockState.cacheStorage.get(cacheName);
          return Promise.resolve(Array.from(cache?.keys() || []));
        })
      });
    }),
    match: jest.fn().mockImplementation((request: RequestInfo) => {
      const url = typeof request === 'string' ? request : request.url;
      for (const cache of globalMockState.cacheStorage.values()) {
        if (cache.has(url)) {
          globalMockState.metrics.cacheHits++;
          return Promise.resolve(new Response('Cached content'));
        }
      }
      globalMockState.metrics.cacheMisses++;
      return Promise.resolve(undefined);
    }),
    has: jest.fn().mockImplementation((cacheName: string) => {
      return Promise.resolve(globalMockState.cacheStorage.has(cacheName));
    }),
    delete: jest.fn().mockImplementation((cacheName: string) => {
      return Promise.resolve(globalMockState.cacheStorage.delete(cacheName));
    }),
    keys: jest.fn().mockImplementation(() => {
      return Promise.resolve(Array.from(globalMockState.cacheStorage.keys()));
    })
  };

  const mockCacheManager: MockCacheManager = {
    open: (globalThis as any).caches.open,
    match: (globalThis as any).caches.match,
    add: jest.fn().mockResolvedValue(undefined),
    addAll: jest.fn().mockResolvedValue(undefined),
    put: jest.fn().mockResolvedValue(undefined),
    delete: (globalThis as any).caches.delete,
    keys: (globalThis as any).caches.keys,
    mockCaches: globalMockState.cacheStorage,
    mockHitRates: new Map(),
    mockEducationalAssets: new Map()
  };

  return mockCacheManager;
}

/**
 * Set up comprehensive push notification mocking for testing educational communication including
 * attendance alerts, emergency notifications, administrative messages, and parent communication
 * with FERPA-compliant notification handling and realistic push behavior.
 * 
 * @param config - Configuration for push notification mocking
 * @returns Mock push notification manager with comprehensive educational communication functionality
 */
export async function mockPushNotifications(config: {
  educationalTypes: boolean;
  complianceValidation: boolean;
  ferpaProtection: boolean;
  coppaCompliance: boolean;
}): Promise<MockPushNotificationManager> {
  // Store original Notification constructor if it exists
  if ('Notification' in globalThis && !(globalThis as any).originalNotification) {
    (globalThis as any).originalNotification = (globalThis as any).Notification;
  }

  // Create mock Notification constructor
  const MockNotificationConstructor = jest.fn().mockImplementation((title: string, options: NotificationOptions = {}) => {
    const notification: Partial<Notification> = {
      notificationId: `NOTIF_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title,
      message: options.body || '',
      type: NotificationType.ADMINISTRATIVE_NOTICE,
      priority: NotificationPriority.NORMAL,
      channel: NotificationChannel.PUSH,
      status: NotificationStatus.SENT
    };

    // Add to notification queue for testing
    globalMockState.notificationQueue.push(notification as Notification);

    return {
      title,
      body: options.body,
      icon: options.icon,
      badge: options.badge,
      tag: options.tag,
      data: options.data,
      close: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn()
    };
  });

  // Set up notification permission management
  MockNotificationConstructor.permission = NotificationPermission.GRANTED;
  MockNotificationConstructor.requestPermission = jest.fn().mockResolvedValue(NotificationPermission.GRANTED);
  MockNotificationConstructor.maxActions = 2;

  // Replace global Notification
  (globalThis as any).Notification = MockNotificationConstructor;
  (globalThis as any).mockNotification = MockNotificationConstructor;

  const mockPushNotificationManager: MockPushNotificationManager = {
    subscribe: jest.fn().mockResolvedValue({
      endpoint: 'https://fcm.googleapis.com/fcm/send/educational-endpoint',
      keys: {
        p256dh: 'mock-p256dh-key',
        auth: 'mock-auth-key'
      }
    }),
    getSubscription: jest.fn().mockResolvedValue(null),
    permissionState: jest.fn().mockResolvedValue('granted' as PermissionState),
    mockSubscription: null,
    mockPermissionState: NotificationPermission.GRANTED,
    mockEducationalNotifications: globalMockState.notificationQueue,
    mockComplianceValidator: jest.fn().mockImplementation((notification: Notification) => {
      globalMockState.metrics.complianceChecks++;
      return {
        ferpaCompliant: config.ferpaProtection,
        coppaCompliant: config.coppaCompliance,
        auditTrailComplete: true
      };
    })
  } as any;

  return mockPushNotificationManager;
}

/**
 * Simulate comprehensive offline educational workflows including student enrollment, attendance
 * tracking, supply management, and infrastructure assessment with realistic offline behavior,
 * background sync queuing, and conflict resolution for testing 30-day offline capability.
 * 
 * @param workflowType - Type of offline workflow to simulate
 * @param config - Configuration for offline simulation
 * @returns Results of offline workflow simulation including operations performed and sync outcomes
 */
export async function simulateOfflineWorkflow(
  workflowType: 'enrollment' | 'attendance' | 'supply_management' | 'infrastructure_assessment',
  config: OfflineWorkflowConfig
): Promise<any> {
  // Set network to offline mode
  globalMockState.networkStatus = { online: false, condition: NetworkCondition.OFFLINE };
  globalMockState.metrics.offlineOperations++;

  const workflowResults = {
    workflowType,
    startTime: Date.now(),
    operationsPerformed: 0,
    conflictsGenerated: 0,
    syncOperationsQueued: 0,
    complianceValidated: config.complianceRequired,
    endTime: 0,
    success: true
  };

  try {
    // Generate realistic educational data for offline operations
    const testDataSet = generateStudentDataSet(config.operationsCount, config.educationalContext.academicYear);

    // Simulate workflow-specific operations
    switch (workflowType) {
      case 'enrollment':
        // Simulate student enrollment workflow
        for (const student of testDataSet.students.slice(0, config.operationsCount)) {
          const syncOperation = createEducationalSyncOperation(SyncEntityType.STUDENTS, {
            priority: SyncPriority.CRITICAL,
            educationalContext: config.educationalContext,
            complianceRequired: true,
            data: student,
            operation: SyncOperationType.CREATE
          });
          globalMockState.syncQueue.push(syncOperation);
          workflowResults.operationsPerformed++;
          workflowResults.syncOperationsQueued++;
        }
        break;

      case 'attendance':
        // Simulate attendance tracking workflow
        for (let i = 0; i < config.operationsCount; i++) {
          const syncOperation = createEducationalSyncOperation(SyncEntityType.ATTENDANCE, {
            priority: SyncPriority.HIGH,
            educationalContext: config.educationalContext,
            complianceRequired: false,
            operation: SyncOperationType.UPDATE
          });
          globalMockState.syncQueue.push(syncOperation);
          workflowResults.operationsPerformed++;
          workflowResults.syncOperationsQueued++;
        }
        break;

      case 'supply_management':
        // Simulate supply allocation workflow
        for (let i = 0; i < config.operationsCount; i++) {
          const syncOperation = createEducationalSyncOperation(SyncEntityType.SUPPLIES, {
            priority: SyncPriority.NORMAL,
            educationalContext: config.educationalContext,
            complianceRequired: false,
            operation: SyncOperationType.UPDATE
          });
          globalMockState.syncQueue.push(syncOperation);
          workflowResults.operationsPerformed++;
          workflowResults.syncOperationsQueued++;
        }
        break;

      case 'infrastructure_assessment':
        // Simulate infrastructure assessment workflow
        for (let i = 0; i < config.operationsCount; i++) {
          const syncOperation = createEducationalSyncOperation(SyncEntityType.INFRASTRUCTURE, {
            priority: SyncPriority.NORMAL,
            educationalContext: config.educationalContext,
            complianceRequired: false,
            operation: SyncOperationType.UPDATE
          });
          globalMockState.syncQueue.push(syncOperation);
          workflowResults.operationsPerformed++;
          workflowResults.syncOperationsQueued++;
        }
        break;
    }

    // Simulate conflict generation in offline scenarios
    if (Math.random() < 0.2) { // 20% chance of conflicts
      workflowResults.conflictsGenerated = Math.floor(config.operationsCount * 0.1);
    }

    // Simulate network restoration and sync processing
    setTimeout(async () => {
      globalMockState.networkStatus = { online: true, condition: NetworkCondition.GOOD };
      
      // Process sync queue
      while (globalMockState.syncQueue.length > 0) {
        const syncOperation = globalMockState.syncQueue.shift();
        if (syncOperation) {
          // Simulate sync processing
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
    }, config.duration);

    workflowResults.endTime = Date.now();
    globalMockState.metrics.educationalWorkflows++;

    return workflowResults;
  } catch (error) {
    workflowResults.success = false;
    workflowResults.endTime = Date.now();
    throw error;
  }
}

/**
 * Simulate various network conditions including online/offline transitions, slow connections,
 * intermittent connectivity, and network quality changes for testing adaptive service worker
 * behavior and educational workflow resilience in diverse connectivity scenarios.
 * 
 * @param condition - Target network condition for simulation
 * @param options - Options for network simulation including transition timing and characteristics
 * @returns Promise that resolves when network condition simulation is configured
 */
export async function simulateNetworkConditions(
  condition: NetworkCondition,
  options: NetworkSimulationOptions = {
    transitionDuration: 1000,
    qualityCharacteristics: { bandwidth: 1000, latency: 100, reliability: 0.95 },
    educationalPriority: true
  }
): Promise<void> {
  // Update global network status
  const wasOnline = globalMockState.networkStatus.online;
  const newStatus: NetworkStatus = {
    online: condition !== NetworkCondition.OFFLINE,
    condition
  };

  // Simulate gradual network transition
  return new Promise((resolve) => {
    setTimeout(() => {
      globalMockState.networkStatus = newStatus;

      // Adjust service worker behavior based on network condition
      if (condition === NetworkCondition.OFFLINE && wasOnline) {
        // Transition to offline mode - queue operations
        console.log('Service Worker: Transitioning to offline mode');
      } else if (condition !== NetworkCondition.OFFLINE && !wasOnline) {
        // Transition to online mode - process queue
        console.log('Service Worker: Network restored, processing sync queue');
        if (options.educationalPriority) {
          // Process educational operations first
          globalMockState.syncQueue.sort((a, b) => {
            const priorityOrder = [
              SyncPriority.EMERGENCY,
              SyncPriority.CRITICAL,
              SyncPriority.HIGH,
              SyncPriority.NORMAL,
              SyncPriority.LOW,
              SyncPriority.BACKGROUND
            ];
            return priorityOrder.indexOf(a.priority) - priorityOrder.indexOf(b.priority);
          });
        }
      }

      resolve();
    }, options.transitionDuration);
  });
}

/**
 * Create realistic educational sync operations for testing background synchronization including
 * student data, attendance records, supply allocations, and infrastructure assessments with
 * proper educational context, compliance flags, and priority assignment.
 * 
 * @param entityType - Type of educational entity for sync operation
 * @param config - Configuration for educational sync operation
 * @returns Educational sync operation with proper context and compliance flags
 */
export function createEducationalSyncOperation(
  entityType: SyncEntityType,
  config: {
    priority?: SyncPriority;
    educationalContext?: EducationalContext;
    complianceRequired?: boolean;
    data?: any;
    operation?: SyncOperationType;
  }
): SyncOperation {
  const operationId = `SYNC_${entityType}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const syncOperation: SyncOperation = {
    operationId,
    entityType,
    operation: config.operation || SyncOperationType.UPDATE,
    priority: config.priority || SyncPriority.NORMAL,
    data: config.data || {},
    timestamp: Date.now(),
    retryCount: 0,
    maxRetries: 3,
    educationalContext: config.educationalContext || globalMockState.educationalContext,
    complianceRequired: config.complianceRequired || false,
    auditTrail: {
      createdBy: config.educationalContext?.userRole || UserRole.TEACHER,
      createdAt: Date.now(),
      reason: `Educational ${entityType} sync operation`
    }
  };

  return syncOperation;
}

/**
 * Validate educational compliance requirements for service worker operations including FERPA
 * audit trails, COPPA consent management, role-based access control, and educational data
 * protection across all service worker functionality and testing scenarios.
 * 
 * @param validationType - Type of compliance validation for educational testing
 * @param operation - Service worker operation to validate for educational compliance
 * @returns Comprehensive educational compliance validation report with detailed findings
 */
export async function validateEducationalCompliance(
  validationType: 'ferpa_only' | 'coppa_only' | 'rbac_only' | 'comprehensive',
  operation: any
): Promise<EducationalComplianceReport> {
  globalMockState.metrics.complianceChecks++;

  const report: EducationalComplianceReport = {
    isCompliant: true,
    ferpaViolations: [],
    coppaViolations: [],
    auditTrailComplete: true,
    encryptionCompliant: true,
    accessControlValid: true,
    dataMinimizationCompliant: true,
    recommendations: [],
    timestamp: Date.now()
  };

  // FERPA compliance validation
  if (validationType === 'ferpa_only' || validationType === 'comprehensive') {
    if (!operation.auditTrail) {
      report.ferpaViolations.push({
        violation: 'Missing audit trail for educational record access',
        severity: 'HIGH',
        recommendation: 'Implement comprehensive audit logging for all educational record operations'
      });
      report.auditTrailComplete = false;
    }
  }

  // COPPA compliance validation
  if (validationType === 'coppa_only' || validationType === 'comprehensive') {
    if (operation.involvesBelowThreshold && !operation.parentalConsent) {
      report.coppaViolations.push({
        violation: 'Missing parental consent for student under 13',
        severity: 'CRITICAL',
        recommendation: 'Ensure parental consent is obtained and validated before processing data for students under 13'
      });
    }
  }

  // Role-based access control validation
  if (validationType === 'rbac_only' || validationType === 'comprehensive') {
    if (!operation.userRole || !isValidEducationalRole(operation.userRole)) {
      report.accessControlValid = false;
      report.recommendations.push('Validate user role and permissions before allowing educational operations');
    }
  }

  // Data minimization compliance
  if (operation.data && typeof operation.data === 'object') {
    const sensitiveFields = ['ssn', 'medicalInfo', 'disciplinaryRecords'];
    const hasSensitiveData = sensitiveFields.some(field => 
      JSON.stringify(operation.data).includes(field)
    );
    
    if (hasSensitiveData && !operation.justification) {
      report.dataMinimizationCompliant = false;
      report.recommendations.push('Provide justification for accessing sensitive educational data');
    }
  }

  // Overall compliance determination
  report.isCompliant = report.ferpaViolations.length === 0 && 
                      report.coppaViolations.length === 0 && 
                      report.auditTrailComplete && 
                      report.accessControlValid && 
                      report.dataMinimizationCompliant;

  return report;
}

// =============================================================================
// SERVICE WORKER MOCK MANAGER CLASS
// =============================================================================

/**
 * Comprehensive Service Worker mock manager for orchestrating all service worker mocking
 * functionality, managing mock lifecycle, and providing centralized control for PWA testing
 * environment with educational-specific configurations, compliance validation, and realistic
 * service worker behavior simulation for thorough educational PWA testing scenarios.
 */
export class ServiceWorkerMockManager {
  private config: ServiceWorkerMockConfig;
  private registrations: Map<string, MockServiceWorkerRegistration>;
  private isInitialized: boolean;
  private currentNetworkStatus: NetworkStatus;
  private eventTarget: EventTarget;
  private syncQueue: SyncOperation[];
  private cacheStorage: Map<string, any>;
  private metrics: ServiceWorkerMockMetrics;

  constructor(config: Partial<ServiceWorkerMockConfig> = {}) {
    this.config = {
      scope: MOCK_SW_SCOPE,
      url: MOCK_SW_URL,
      educationalContext: {
        schoolId: EDUCATIONAL_SW_CONFIG.schoolId,
        academicYear: EDUCATIONAL_SW_CONFIG.academicYear,
        workflowType: 'enrollment',
        userRole: UserRole.TEACHER,
        complianceLevel: ComplianceLevel.FERPA,
        auditRequired: true
      },
      offlineCapable: true,
      complianceMode: true,
      auditingEnabled: true,
      encryptionRequired: true,
      maxOfflineDays: 30,
      cacheStrategies: CACHE_STRATEGIES,
      syncConfig: SYNC_STORAGE_CONFIG,
      ...config
    };

    this.registrations = new Map();
    this.isInitialized = false;
    this.currentNetworkStatus = { online: true, condition: NetworkCondition.EXCELLENT };
    this.eventTarget = new EventTarget();
    this.syncQueue = [];
    this.cacheStorage = new Map();
    this.metrics = {
      installEvents: 0,
      activateEvents: 0,
      fetchEvents: 0,
      syncEvents: 0,
      pushEvents: 0,
      cacheHits: 0,
      cacheMisses: 0,
      syncOperations: 0,
      educationalWorkflows: 0,
      complianceChecks: 0,
      offlineOperations: 0
    };
  }

  /**
   * Initialize comprehensive service worker mocking infrastructure with educational testing
   * configuration, compliance validation, and realistic PWA behavior simulation.
   * 
   * @param resetExisting - Whether to reset existing service worker mocks
   * @returns Promise that resolves when complete service worker mocking infrastructure is initialized
   */
  async initialize(resetExisting: boolean = false): Promise<void> {
    if (this.isInitialized && !resetExisting) {
      console.warn('ServiceWorkerMockManager already initialized');
      return;
    }

    if (resetExisting) {
      await this.cleanup();
    }

    try {
      // Initialize comprehensive service worker mocks
      await setupServiceWorkerMocks(this.config);
      this.isInitialized = true;
      
      // Sync with global state
      this.registrations = globalMockState.registrations;
      this.syncQueue = globalMockState.syncQueue;
      this.cacheStorage = globalMockState.cacheStorage;
      this.metrics = globalMockState.metrics;
      this.currentNetworkStatus = globalMockState.networkStatus;

      console.log('ServiceWorkerMockManager initialized successfully');
    } catch (error) {
      console.error('Failed to initialize ServiceWorkerMockManager:', error);
      throw error;
    }
  }

  /**
   * Simulate specific educational workflow with coordinated service worker behavior,
   * realistic data operations, and compliance-aware functionality.
   * 
   * @param workflowType - Type of educational workflow for simulation
   * @param config - Configuration for educational workflow simulation
   * @returns Result of educational workflow simulation with service worker analysis
   */
  async simulateEducationalWorkflow(
    workflowType: 'enrollment' | 'attendance' | 'supply_management' | 'infrastructure_assessment',
    config: OfflineWorkflowConfig
  ): Promise<any> {
    if (!this.isInitialized) {
      throw new Error('ServiceWorkerMockManager not initialized');
    }

    return simulateOfflineWorkflow(workflowType, {
      ...config,
      educationalContext: this.config.educationalContext
    });
  }

  /**
   * Configure comprehensive offline mode simulation with coordinated service worker behavior
   * for testing 30-day offline capability and educational workflow resilience.
   * 
   * @param config - Configuration for offline mode simulation
   * @returns Promise that resolves when offline mode configuration is complete
   */
  async configureOfflineMode(config: { duration: number; operations: number }): Promise<void> {
    await simulateNetworkConditions(NetworkCondition.OFFLINE, {
      transitionDuration: 1000,
      qualityCharacteristics: { bandwidth: 0, latency: 0, reliability: 0 },
      educationalPriority: true
    });

    this.currentNetworkStatus = { online: false, condition: NetworkCondition.OFFLINE };
    this.metrics.offlineOperations++;
  }

  /**
   * Restore online mode with coordinated service worker behavior for testing sync recovery,
   * conflict resolution, and educational data consistency after extended offline operation periods.
   * 
   * @param config - Configuration for online mode restoration
   * @returns Result of online mode restoration with sync status
   */
  async restoreOnlineMode(config: { syncPriority: boolean }): Promise<any> {
    await simulateNetworkConditions(NetworkCondition.EXCELLENT, {
      transitionDuration: 2000,
      qualityCharacteristics: { bandwidth: 10000, latency: 20, reliability: 0.99 },
      educationalPriority: config.syncPriority
    });

    // Process educational sync queue
    const syncResults = [];
    while (this.syncQueue.length > 0) {
      const syncOperation = this.syncQueue.shift();
      if (syncOperation) {
        syncResults.push({
          operationId: syncOperation.operationId,
          status: SyncStatus.SYNCED,
          timestamp: Date.now()
        });
      }
    }

    return {
      restored: true,
      syncOperationsProcessed: syncResults.length,
      syncResults,
      timestamp: Date.now()
    };
  }

  /**
   * Monitor service worker performance patterns, educational workflow efficiency, and PWA
   * optimization during testing scenarios for performance insights and testing validation.
   * 
   * @param config - Configuration for service worker performance monitoring
   * @returns Comprehensive service worker performance report with educational workflow analysis
   */
  async monitorServiceWorkerPerformance(config: { duration: number }): Promise<any> {
    const startMetrics = { ...this.metrics };
    const startTime = Date.now();

    return new Promise((resolve) => {
      setTimeout(() => {
        const endTime = Date.now();
        const performanceReport = {
          duration: endTime - startTime,
          startMetrics,
          endMetrics: { ...this.metrics },
          cacheEfficiency: this.metrics.cacheHits / (this.metrics.cacheHits + this.metrics.cacheMisses) * 100,
          educationalWorkflowRate: this.metrics.educationalWorkflows / config.duration * 1000, // per second
          complianceCheckRate: this.metrics.complianceChecks / config.duration * 1000,
          syncOperationRate: this.metrics.syncOperations / config.duration * 1000,
          recommendations: this.generatePerformanceRecommendations()
        };

        resolve(performanceReport);
      }, config.duration);
    });
  }

  /**
   * Perform comprehensive cleanup of service worker mocks, restore original APIs, and reset
   * testing environment for isolated educational test execution.
   * 
   * @returns Promise that resolves when complete service worker mock cleanup is finished
   */
  async cleanup(): Promise<void> {
    try {
      await teardownServiceWorkerMocks();
      
      this.registrations.clear();
      this.syncQueue = [];
      this.cacheStorage.clear();
      this.currentNetworkStatus = { online: true, condition: NetworkCondition.EXCELLENT };
      this.metrics = {
        installEvents: 0,
        activateEvents: 0,
        fetchEvents: 0,
        syncEvents: 0,
        pushEvents: 0,
        cacheHits: 0,
        cacheMisses: 0,
        syncOperations: 0,
        educationalWorkflows: 0,
        complianceChecks: 0,
        offlineOperations: 0
      };
      this.isInitialized = false;

      console.log('ServiceWorkerMockManager cleanup completed');
    } catch (error) {
      console.error('Failed to cleanup ServiceWorkerMockManager:', error);
      throw error;
    }
  }

  /**
   * Generate performance recommendations based on collected metrics
   */
  private generatePerformanceRecommendations(): string[] {
    const recommendations = [];
    
    const cacheHitRate = this.metrics.cacheHits / (this.metrics.cacheHits + this.metrics.cacheMisses);
    if (cacheHitRate < 0.7) {
      recommendations.push('Consider improving cache strategies for better performance');
    }

    if (this.metrics.educationalWorkflows > 100) {
      recommendations.push('High educational workflow activity detected - ensure adequate offline storage');
    }

    if (this.metrics.complianceChecks > this.metrics.educationalWorkflows * 2) {
      recommendations.push('Consider optimizing compliance validation for better performance');
    }

    return recommendations;
  }
}

// =============================================================================
// HELPER FUNCTIONS FOR MOCK SETUP AND CLEANUP
// =============================================================================

/**
 * Set up global ServiceWorker and ServiceWorkerContainer objects for testing
 */
function setupServiceWorkerGlobals(): void {
  // Store original objects if they exist
  if ('serviceWorker' in navigator && !(navigator as any).originalServiceWorker) {
    (navigator as any).originalServiceWorker = navigator.serviceWorker;
  }

  // Create mock ServiceWorkerContainer
  const mockServiceWorkerContainer = {
    register: jest.fn().mockImplementation(async (scriptURL: string, options?: RegistrationOptions) => {
      const config = {
        scope: options?.scope || '/',
        url: scriptURL,
        educationalContext: globalMockState.educationalContext
      };
      const registration = createMockServiceWorkerRegistration(config);
      globalMockState.registrations.set(config.scope, registration);
      return registration;
    }),
    getRegistration: jest.fn().mockImplementation(async (scope?: string) => {
      return globalMockState.registrations.get(scope || '/') || null;
    }),
    getRegistrations: jest.fn().mockImplementation(async () => {
      return Array.from(globalMockState.registrations.values());
    }),
    ready: Promise.resolve(globalMockState.registrations.get('/') || null),
    controller: globalMockState.activeServiceWorker,
    oncontrollerchange: null,
    onmessage: null,
    onmessageerror: null,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn().mockReturnValue(true),
    startMessages: jest.fn()
  };

  // Replace navigator.serviceWorker
  Object.defineProperty(navigator, 'serviceWorker', {
    value: mockServiceWorkerContainer,
    writable: true,
    configurable: true
  });
}

/**
 * Set up service worker messaging for communication testing
 */
function setupServiceWorkerMessaging(registration: MockServiceWorkerRegistration): void {
  if (registration.mockActive) {
    registration.mockActive.mockMessageHandlers.set('educational-sync', (data: any) => {
      globalMockState.metrics.educationalWorkflows++;
      return Promise.resolve({ success: true, timestamp: Date.now() });
    });

    registration.mockActive.mockMessageHandlers.set('compliance-check', (data: any) => {
      globalMockState.metrics.complianceChecks++;
      return validateEducationalCompliance('comprehensive', data);
    });
  }
}

/**
 * Set up service worker lifecycle event mocks
 */
function setupServiceWorkerLifecycleEvents(registration: MockServiceWorkerRegistration): void {
  if (registration.mockActive) {
    registration.mockActive.mockEventHandlers.set('install', () => {
      globalMockState.metrics.installEvents++;
    });

    registration.mockActive.mockEventHandlers.set('activate', () => {
      globalMockState.metrics.activateEvents++;
    });

    registration.mockActive.mockEventHandlers.set('fetch', (event: any) => {
      globalMockState.metrics.fetchEvents++;
      // Simulate educational resource caching
      if (event.request?.url?.includes('educational')) {
        return new Response('Educational content', { status: 200 });
      }
    });
  }
}

/**
 * Initialize educational sync queue with realistic operations
 */
function initializeEducationalSyncQueue(educationalContext: EducationalContext): void {
  // Add some initial sync operations for testing
  const initialOperations = [
    createEducationalSyncOperation(SyncEntityType.STUDENTS, {
      priority: SyncPriority.HIGH,
      educationalContext,
      complianceRequired: true
    }),
    createEducationalSyncOperation(SyncEntityType.ATTENDANCE, {
      priority: SyncPriority.HIGH,
      educationalContext,
      complianceRequired: false
    })
  ];

  globalMockState.syncQueue.push(...initialOperations);
}

/**
 * Set up network status simulation
 */
function setupNetworkStatusSimulation(): void {
  // Mock navigator.onLine
  Object.defineProperty(navigator, 'onLine', {
    get: () => globalMockState.networkStatus.online,
    configurable: true
  });

  // Mock connection API if available
  if ('connection' in navigator) {
    Object.defineProperty(navigator, 'connection', {
      value: {
        effectiveType: '4g',
        downlink: 10,
        rtt: 100,
        saveData: false
      },
      configurable: true
    });
  }
}

/**
 * Set up educational compliance mocking
 */
function setupEducationalCompliance(complianceMode: boolean): void {
  if (complianceMode) {
    // Initialize compliance tracking
    globalMockState.educationalContext.complianceLevel = ComplianceLevel.FERPA;
    globalMockState.educationalContext.auditRequired = true;
  }
}

/**
 * Initialize performance monitoring
 */
function initializePerformanceMonitoring(): void {
  // Set up performance observation
  setInterval(() => {
    // Simulate performance metrics collection
    if (globalMockState.metrics.fetchEvents > 0) {
      // Calculate and update cache hit rates
      const hitRate = globalMockState.metrics.cacheHits / 
                     (globalMockState.metrics.cacheHits + globalMockState.metrics.cacheMisses);
      
      if (hitRate < 0.5) {
        console.warn('Low cache hit rate detected:', hitRate);
      }
    }
  }, PERFORMANCE_SETTINGS.MONITORING_INTERVALS.PERFORMANCE_CHECK_MS);
}

/**
 * Set up educational workflow mocking
 */
function setupEducationalWorkflowMocking(educationalContext: EducationalContext): void {
  // Configure educational workflow priorities
  const workflowPriorities = {
    enrollment: SyncPriority.CRITICAL,
    attendance: SyncPriority.HIGH,
    supply_management: SyncPriority.NORMAL,
    infrastructure_assessment: SyncPriority.NORMAL
  };

  // Store workflow configuration
  globalMockState.educationalContext = {
    ...educationalContext,
    workflowPriorities
  } as any;
}

/**
 * Set up educational event handling for mock service worker
 */
function setupEducationalEventHandling(mockServiceWorker: MockServiceWorker): void {
  mockServiceWorker.mockEventHandlers.set('sync', (event: any) => {
    globalMockState.metrics.syncEvents++;
    if (event.tag?.includes('educational')) {
      globalMockState.metrics.educationalWorkflows++;
    }
  });

  mockServiceWorker.mockEventHandlers.set('push', (event: any) => {
    globalMockState.metrics.pushEvents++;
    if (event.data?.educational) {
      globalMockState.metrics.educationalWorkflows++;
    }
  });
}

/**
 * Set up error handling mocks for service worker resilience testing
 */
function setupErrorHandlingMocks(): void {
  // Mock error handling scenarios
  globalMockState.educationalContext.errorSimulation = {
    syncFailures: 0,
    cacheErrors: 0,
    networkTimeouts: 0,
    complianceViolations: 0
  } as any;
}

/**
 * Clean up event listeners
 */
function cleanupEventListeners(): void {
  // Remove all mock event listeners
  globalMockState.registrations.forEach(registration => {
    if (registration.mockActive) {
      registration.mockActive.mockEventHandlers.clear();
      registration.mockActive.mockMessageHandlers.clear();
    }
  });
}

/**
 * Clean up educational mocks
 */
function cleanupEducationalMocks(): void {
  // Reset educational context
  globalMockState.educationalContext = {
    schoolId: EDUCATIONAL_SW_CONFIG.schoolId,
    academicYear: EDUCATIONAL_SW_CONFIG.academicYear,
    workflowType: 'enrollment',
    userRole: UserRole.TEACHER,
    complianceLevel: ComplianceLevel.FERPA,
    auditRequired: true
  };
}

/**
 * Reset network status simulation
 */
function resetNetworkStatusSimulation(): void {
  globalMockState.networkStatus = { online: true, condition: NetworkCondition.EXCELLENT };
}

/**
 * Clean up compliance mocks
 */
function cleanupComplianceMocks(): void {
  // Reset compliance tracking
  globalMockState.metrics.complianceChecks = 0;
}

/**
 * Reset performance metrics
 */
function resetPerformanceMetrics(): void {
  globalMockState.metrics = {
    installEvents: 0,
    activateEvents: 0,
    fetchEvents: 0,
    syncEvents: 0,
    pushEvents: 0,
    cacheHits: 0,
    cacheMisses: 0,
    syncOperations: 0,
    educationalWorkflows: 0,
    complianceChecks: 0,
    offlineOperations: 0
  };
}

/**
 * Clean up educational workflows
 */
function cleanupEducationalWorkflows(): void {
  // Reset workflow metrics
  globalMockState.metrics.educationalWorkflows = 0;
}

/**
 * Restore original ServiceWorker globals
 */
function restoreServiceWorkerGlobals(): void {
  if ((navigator as any).originalServiceWorker) {
    Object.defineProperty(navigator, 'serviceWorker', {
      value: (navigator as any).originalServiceWorker,
      writable: true,
      configurable: true
    });
    delete (navigator as any).originalServiceWorker;
  } else {
    delete (navigator as any).serviceWorker;
  }
}

/**
 * Validate educational role for RBAC testing
 */
function isValidEducationalRole(role: string): boolean {
  return Object.values(UserRole).includes(role as UserRole);
}

// =============================================================================
// TYPE DECLARATIONS FOR MOCK INTERFACES
// =============================================================================

interface MockPushNotificationManager extends PushManager {
  mockSubscription: PushSubscription | null;
  mockPermissionState: NotificationPermission;
  mockEducationalNotifications: Notification[];
  mockComplianceValidator: any;
}

// Export all main functions and the ServiceWorkerMockManager class for testing
export {
  ServiceWorkerMockManager,
  createMockServiceWorkerRegistration,
  createMockServiceWorker,
  mockBackgroundSync,
  mockCacheManagement,
  mockPushNotifications,
  simulateOfflineWorkflow,
  simulateNetworkConditions,
  createEducationalSyncOperation,
  validateEducationalCompliance
};