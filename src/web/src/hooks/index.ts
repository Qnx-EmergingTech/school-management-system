/**
 * Centralized barrel export file for all React hooks in the School Management System PWA
 * 
 * Provides a single import point for authentication, offline status, database operations, 
 * caching, synchronization, network monitoring, notifications, permissions management, 
 * and educational-specific utilities. Implements comprehensive PWA hook ecosystem with 
 * offline-first capabilities, FERPA compliance, role-based access control, and 
 * educational context awareness for streamlined development and consistent hook 
 * usage patterns throughout the application.
 *
 * Features:
 * - Complete authentication suite with educational role-based access control
 * - Comprehensive offline-first database operations with IndexedDB persistence
 * - Network-aware synchronization with educational data prioritization  
 * - Educational compliance (FERPA/COPPA) with audit logging and data protection
 * - Performance-optimized caching and debouncing for resource-constrained environments
 * - Real-time sync status monitoring with conflict resolution
 * - Push notification management for educational alerts and communication
 * - Role-based permission management with hierarchical access control
 * - 30-day offline operation capability with emergency mode support
 * - Service worker integration for background operations and PWA functionality
 * 
 * @fileoverview Centralized hook exports for School Management System PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// =============================================================================
// ASYNC OPERATION MANAGEMENT HOOKS
// =============================================================================

/**
 * Async operation management hook for educational operations with retry logic and error handling
 * Provides comprehensive async operation state management with educational context awareness,
 * network-adaptive behavior, optimistic updates, and performance monitoring
 */
export {
  useAsyncOperation,
  type AsyncOperationHookReturn,
  type AsyncOperationOptions,
  type OperationResult,
  type RetryConfig,
  type OptimisticUpdateConfig,
  type NetworkAdaptiveConfig,
  type EducationalPriorityLevel,
  type PerformanceMetrics as AsyncPerformanceMetrics
} from './useAsyncOperation';

// =============================================================================
// AUTHENTICATION AND AUTHORIZATION HOOKS
// =============================================================================

/**
 * Primary authentication hook with educational role-based access control and offline session management
 * Comprehensive authentication interface with state management, educational utilities, 
 * and network-aware operations for seamless online/offline transitions
 */
export {
  useAuth,
  useAuth as default,
  type UseAuthReturn,
  type AuthPermissionCheck,
  type AuthPermissionHelpers,
  type AuthRoleHelpers,
  type EducationalAuthHelpers,
  type NetworkAuthStatus,
  type MfaActions
} from './useAuth';

/**
 * Specialized authentication hook for educational permission checking with performance optimization
 * Granular permission management with caching, debouncing, and educational compliance validation
 */
export {
  useAuthPermissions,
  type AuthPermissionsResult,
  type PermissionCheckConfig,
  type PermissionCache,
  type ComplianceValidationResult
} from './useAuth';

/**
 * Educational role checking hook with hierarchy validation for school management roles
 * Role-based access control with educational hierarchy support and assignment capabilities
 */
export {
  useAuthRole,
  type AuthRoleResult,
  type RoleHierarchyConfig,
  type RoleAssignmentCapabilities,
  type EducationalRoleContext
} from './useAuth';

/**
 * Authentication action functions with error handling and loading states for educational login workflows
 * Memoized authentication operations with comprehensive error handling and network awareness
 */
export {
  useAuthActions,
  type AuthActionsResult,
  type LoginOptions,
  type LogoutOptions,
  type PasswordChangeOptions,
  type MfaOptions,
  type OfflineModeConfig
} from './useAuth';

// =============================================================================
// CACHING AND PERFORMANCE HOOKS
// =============================================================================

/**
 * Cache management hook for educational data with TTL and educational context-aware caching strategies
 * High-performance caching with educational data prioritization, automatic cleanup, 
 * and compliance-aware cache management
 */
export {
  useCache,
  type CacheHookReturn,
  type CacheConfig,
  type CacheTTLConfig,
  type EducationalCacheStrategy,
  type CacheMetrics,
  type CacheCleanupPolicy
} from './useCache';

/**
 * Debouncing hook for educational search operations and performance optimization in forms
 * Performance-optimized debouncing with educational context awareness and cancellation support
 */
export {
  useDebounce,
  type DebounceHookReturn,
  type DebounceConfig,
  type EducationalSearchContext,
  type DebounceMetrics
} from './useDebounce';

// =============================================================================
// DATABASE AND PERSISTENCE HOOKS
// =============================================================================

/**
 * Comprehensive IndexedDB operations hook with FERPA compliance, encryption, and educational context awareness
 * Complete offline-first database interface with educational data management, compliance logging,
 * role-based access control, and intelligent synchronization capabilities
 */
export {
  useIndexedDB,
  useIndexedDB as default as IndexedDBHook,
  type UseIndexedDBHookReturn,
  type UseIndexedDBOptions,
  type CreateRecordOptions,
  type GetRecordOptions,
  type UpdateRecordOptions,
  type DeleteRecordOptions,
  type ComplexQuery,
  type QueryContext,
  type QueryResult,
  type BulkCreateOptions,
  type BulkUpdateData,
  type BulkUpdateOptions,
  type TransactionDefinition,
  type TransactionOptions,
  type SyncOptions as IndexedDBSyncOptions,
  type ClearCacheOptions,
  type EducationalValidationResult,
  type ComplianceMetadata,
  type AuditLogEntry,
  type PerformanceMetrics as DatabasePerformanceMetrics
} from './useIndexedDB';

/**
 * Local storage management hook with educational user preferences and settings persistence
 * Secure local storage operations with educational context, encryption for sensitive data,
 * and automatic cleanup policies
 */
export {
  useLocalStorage,
  type LocalStorageHookReturn,
  type LocalStorageOptions,
  type EducationalPreferences,
  type LocalStorageEncryption,
  type StorageQuotaManagement
} from './useLocalStorage';

// =============================================================================
// NETWORK AND CONNECTIVITY HOOKS
// =============================================================================

/**
 * Network status monitoring hook for adaptive behavior and educational optimization in resource-constrained environments
 * Comprehensive network monitoring with educational context awareness, quality assessment,
 * and adaptive behavior recommendations for optimal performance
 */
export {
  useNetworkStatus,
  type NetworkStatusHookReturn,
  type NetworkStatusHookOptions,
  type NetworkQualityLevel,
  type NetworkQualityAssessment,
  type AdaptiveBehaviorRecommendations,
  type EducationalNetworkOptimizations,
  type CacheStrategy,
  type ContentQuality
} from './useNetworkStatus';

/**
 * Comprehensive offline status management hook with educational context, network monitoring, sync coordination, and adaptive behavior
 * Complete offline-first status management with educational workflow continuity, emergency mode support,
 * and intelligent sync coordination for 30-day offline operation capability
 */
export {
  useOfflineStatus,
  useOfflineStatus as default as OfflineStatusHook,
  type OfflineStatusHookReturn,
  type OfflineStatusHookOptions,
  type EducationalContext,
  type OfflineMetrics,
  type NetworkQuality,
  type OfflineAdaptiveBehavior,
  type OfflineCapabilities,
  type EmergencyModeConfig
} from './useOfflineStatus';

// =============================================================================
// NOTIFICATION AND COMMUNICATION HOOKS
// =============================================================================

/**
 * Push notification management hook for educational alerts, attendance notifications, and parent-teacher communication
 * Comprehensive notification system with educational context awareness, role-based targeting,
 * and compliance-aware message delivery
 */
export {
  useNotifications,
  type NotificationHookReturn,
  type NotificationOptions,
  type EducationalNotificationConfig,
  type NotificationTargeting,
  type NotificationCompliance,
  type NotificationMetrics,
  type PushNotificationConfig,
  type EmailNotificationConfig,
  type SMSNotificationConfig
} from './useNotifications';

// =============================================================================
// PERMISSION AND AUTHORIZATION HOOKS
// =============================================================================

/**
 * Educational permission management hook with role-based access control and hierarchical permission checking
 * Comprehensive permission system with educational hierarchy support, compliance validation,
 * and performance-optimized permission resolution
 */
export {
  usePermissions,
  type PermissionHookReturn,
  type PermissionCheckResult,
  type EducationalPermissionContext,
  type PermissionHierarchy,
  type PermissionCache as PermissionCacheConfig,
  type CompliancePermissionCheck,
  type RoleBasedPermissionMatrix
} from './usePermissions';

// =============================================================================
// SYNCHRONIZATION AND DATA COORDINATION HOOKS
// =============================================================================

/**
 * Background synchronization status hook with educational data prioritization and conflict resolution monitoring
 * Comprehensive sync status management with educational context awareness, conflict resolution,
 * and performance monitoring for reliable offline-to-online data synchronization
 */
export {
  useSyncStatus,
  type SyncStatusHookReturn,
  type SyncStatusOptions,
  type SyncOperation,
  type SyncStatus,
  type ConflictResolution,
  type EducationalSyncContext,
  type SyncPriorityConfig,
  type SyncMetrics,
  type ConflictResolutionStrategy,
  type SyncQueueManagement,
  type BackgroundSyncConfig
} from './useSyncStatus';

// =============================================================================
// TYPE RE-EXPORTS FOR COMPREHENSIVE EDUCATIONAL CONTEXT
// =============================================================================

/**
 * Core educational types for comprehensive hook integration and context awareness
 */
export type {
  // Authentication and user management types
  AuthState,
  AuthUser,
  UserRole,
  Permission,
  LoginCredentials,
  MfaMethod,
  MfaChallenge,
  AuthToken,
  PasswordChangeRequest,
  PasswordChangeResult,
  AuthResult
} from '../types/auth';

/**
 * Educational entity types for comprehensive data management
 */
export type {
  // Student data management with FERPA compliance
  Student,
  StudentPersonalInfo,
  StudentAcademicInfo,
  StudentContactInfo,
  StudentEmergencyContact,
  StudentEnrollment,
  StudentAttendance
} from '../types/student';

/**
 * Staff and administration types for educational hierarchy management
 */
export type {
  // Staff data management with role-based access
  Staff,
  StaffPersonalInfo,
  StaffProfessionalInfo,
  StaffContactInfo,
  StaffEmergencyContact,
  StaffAssignment,
  StaffQualification
} from '../types/staff';

/**
 * Educational resource and facility management types
 */
export type {
  // Supply management for educational resources
  Supply,
  SupplyCategory,
  SupplyAllocation,
  SupplyRequest,
  SupplyInventory,
  SupplyTransaction
} from '../types/supply';

/**
 * Infrastructure and facility management types
 */
export type {
  // Infrastructure management for educational facilities
  Infrastructure,
  Facility,
  FacilityAssessment,
  MaintenanceRecord,
  SafetyInspection,
  ResourceAllocation
} from '../types/infrastructure';

/**
 * Database and synchronization types for comprehensive data operations
 */
export type {
  // Database operation types with educational context
  DatabaseConfig,
  DatabaseOperation,
  DatabaseError,
  QueryOptions,
  TransactionResult,
  ValidationResult,
  RetentionPolicy,
  EncryptionConfig,
  BackupConfig,
  MigrationConfig
} from '../types/database';

/**
 * Network and synchronization types for offline-first operations
 */
export type {
  // Network and sync operation types
  NetworkStatus,
  NetworkCondition,
  ConnectionType,
  SyncFrequency,
  SyncConflict,
  SyncResolution,
  NetworkAdaptiveConfig,
  OfflineCapability
} from '../types/sync';

/**
 * Notification and communication types for educational messaging
 */
export type {
  // Notification system types with educational context
  NotificationType,
  NotificationPriority,
  NotificationChannel,
  NotificationTemplate,
  NotificationDeliveryStatus,
  EducationalNotification,
  ParentCommunication,
  StaffAlert,
  SystemNotification
} from '../types/notification';

// =============================================================================
// EDUCATIONAL CONFIGURATION AND CONSTANTS
// =============================================================================

/**
 * Educational configuration constants for PWA and database settings
 */
export {
  PWA_CONFIG,
  EDUCATIONAL_CONFIG,
  DATABASE_CONFIG
} from '../constants/config';

/**
 * Educational permission constants and matrices
 */
export {
  PERMISSIONS,
  ROLE_PERMISSION_MATRIX,
  EDUCATIONAL_PERMISSIONS,
  COMPLIANCE_PERMISSIONS
} from '../constants/permissions';

/**
 * Educational role constants and hierarchy definitions
 */
export {
  ROLES,
  ROLE_HIERARCHY,
  EDUCATIONAL_ROLES,
  ADMINISTRATIVE_ROLES
} from '../constants/roles';

// =============================================================================
// UTILITY FUNCTIONS FOR EDUCATIONAL CONTEXT
// =============================================================================

/**
 * Educational utility functions for data validation and compliance
 */
export {
  validateFERPACompliance,
  validateCOPPACompliance,
  validateEducationalData,
  formatEducationalId,
  generateAuditLog,
  encryptSensitiveData,
  decryptSensitiveData
} from '../utils/validation';

/**
 * Educational formatting and display utilities
 */
export {
  formatStudentName,
  formatStaffName,
  formatEducationalDate,
  formatGrade,
  formatAttendanceRate,
  formatSupplyQuantity,
  formatInfrastructureStatus
} from '../utils/formatting';

/**
 * Educational data export and reporting utilities
 */
export {
  exportStudentData,
  exportAttendanceReport,
  exportSupplyReport,
  exportInfrastructureReport,
  generatePDFReport,
  generateCSVExport,
  generateComplianceReport
} from '../utils/exportData';

// =============================================================================
// ERROR HANDLING AND PERFORMANCE UTILITIES
// =============================================================================

/**
 * Comprehensive error handling with educational context
 */
export {
  handleError,
  EducationalError,
  ComplianceError,
  NetworkError,
  DatabaseError,
  SyncError,
  AuthenticationError,
  PermissionError
} from '../utils/errorHandling';

/**
 * Performance monitoring and optimization utilities
 */
export {
  measurePerformance,
  optimizeQuery,
  optimizeNetworkUsage,
  optimizeCache,
  monitorMemoryUsage,
  generatePerformanceReport
} from '../utils/performance';

// =============================================================================
// SERVICE INTEGRATIONS FOR COMPREHENSIVE FUNCTIONALITY
// =============================================================================

/**
 * Database service integrations for comprehensive data management
 */
export {
  IndexedDBService,
  StudentService,
  StaffService,
  SupplyService,
  InfrastructureService,
  AttendanceService,
  ReportService,
  AuditService,
  MigrationService
} from '../services/database';

/**
 * Synchronization service integrations for offline-first operations
 */
export {
  SyncEngine,
  ConflictResolver,
  QueueManager,
  BackgroundSync,
  DeltaSync,
  SyncCoordinator
} from '../services/sync';

/**
 * Authentication service integrations for comprehensive security
 */
export {
  AuthService,
  SessionService,
  PermissionService,
  MfaService,
  AuditService as AuthAuditService
} from '../services/auth';

/**
 * Notification service integrations for educational communication
 */
export {
  NotificationService,
  EmailService,
  SMSService,
  PushNotificationService,
  NotificationQueue,
  NotificationTemplate as NotificationTemplateService
} from '../services/notification';

// =============================================================================
// HOOK COMPOSITION AND ADVANCED PATTERNS
// =============================================================================

/**
 * Advanced hook composition patterns for educational workflows
 * These combinations provide streamlined interfaces for common educational operations
 */

/**
 * Combined authentication and permissions hook for educational access control
 */
export const useEducationalAuth = () => {
  const auth = useAuth();
  const permissions = usePermissions(auth.user?.permissions || []);
  
  return {
    ...auth,
    permissions,
    hasEducationalAccess: (resource: string, action: string) => 
      auth.hasPermission(resource, action) && permissions.hasPermission(resource, action)
  };
};

/**
 * Combined offline and sync status hook for comprehensive offline-first management
 */
export const useEducationalOffline = () => {
  const offlineStatus = useOfflineStatus();
  const syncStatus = useSyncStatus();
  const networkStatus = useNetworkStatus();
  
  return {
    ...offlineStatus,
    sync: syncStatus,
    network: networkStatus,
    canOperateEducationally: offlineStatus.canOperate && offlineStatus.offlineCapabilities.length > 0
  };
};

/**
 * Combined database and cache hook for optimized educational data operations
 */
export const useEducationalData = <T = any>(storeName: string) => {
  const database = useIndexedDB<T>({ 
    performance: { enableQueryCache: true, enableOptimisticUpdates: true }
  });
  const cache = useCache({ 
    namespace: `educational_${storeName}`,
    ttl: 300000 // 5 minutes
  });
  
  return {
    ...database,
    cache,
    createWithCache: async (data: T) => {
      const id = await database.createRecord(data);
      await cache.set(id, data);
      return id;
    },
    getWithCache: async (id: string) => {
      const cached = await cache.get(id);
      if (cached) return cached;
      
      const record = await database.getRecord(id);
      if (record) await cache.set(id, record);
      return record;
    }
  };
};

// =============================================================================
// EDUCATIONAL HOOK PRESETS AND CONFIGURATIONS
// =============================================================================

/**
 * Pre-configured hook settings for different educational roles and contexts
 */
export const EducationalHookPresets = {
  /**
   * Principal preset with full administrative capabilities
   */
  PRINCIPAL: {
    auth: {
      requiredRole: UserRole.PRINCIPAL,
      enableMFA: true,
      sessionTimeout: 8 * 60 * 60 * 1000 // 8 hours
    },
    permissions: {
      enableHierarchicalCheck: true,
      enableComplianceValidation: true,
      enableAuditLogging: true
    },
    database: {
      enableEncryption: true,
      enableAuditLogging: true,
      enableComplianceCheck: true,
      syncPriority: 'HIGH'
    }
  },
  
  /**
   * Teacher preset with classroom-focused capabilities
   */
  TEACHER: {
    auth: {
      requiredRole: UserRole.TEACHER,
      enableMFA: false,
      sessionTimeout: 4 * 60 * 60 * 1000 // 4 hours
    },
    permissions: {
      enableClassroomFilter: true,
      enableStudentDataAccess: true,
      enableComplianceValidation: true
    },
    database: {
      enableEncryption: false,
      enableAuditLogging: true,
      enableComplianceCheck: true,
      syncPriority: 'NORMAL'
    }
  },
  
  /**
   * Supply Officer preset with inventory management focus
   */
  SUPPLY_OFFICER: {
    auth: {
      requiredRole: UserRole.SUPPLY_OFFICER,
      enableMFA: false,
      sessionTimeout: 6 * 60 * 60 * 1000 // 6 hours
    },
    permissions: {
      enableInventoryAccess: true,
      enableSupplyManagement: true,
      enableBasicStudentAccess: true
    },
    database: {
      enableEncryption: false,
      enableAuditLogging: true,
      enableComplianceCheck: false,
      syncPriority: 'LOW'
    }
  }
} as const;

/**
 * Educational context providers for comprehensive hook integration
 */
export const EducationalHookProviders = {
  /**
   * Provides comprehensive educational context to all child hooks
   */
  withEducationalContext: <T extends Record<string, any>>(
    hookConfig: T,
    educationalContext: EducationalContext
  ): T & { educationalContext: EducationalContext } => ({
    ...hookConfig,
    educationalContext
  }),
  
  /**
   * Provides compliance context for FERPA/COPPA requirements
   */
  withComplianceContext: <T extends Record<string, any>>(
    hookConfig: T,
    complianceConfig: ComplianceMetadata
  ): T & { complianceConfig: ComplianceMetadata } => ({
    ...hookConfig,
    complianceConfig
  }),
  
  /**
   * Provides performance optimization context for resource-constrained environments
   */
  withPerformanceContext: <T extends Record<string, any>>(
    hookConfig: T,
    performanceConfig: { enableOptimization: boolean; resourceConstraints: 'low' | 'medium' | 'high' }
  ): T & { performanceConfig: typeof performanceConfig } => ({
    ...hookConfig,
    performanceConfig
  })
} as const;

// =============================================================================
// VERSION AND METADATA INFORMATION
// =============================================================================

/**
 * Hook library version and metadata information
 */
export const EDUCATIONAL_HOOKS_METADATA = {
  version: '1.0.0',
  buildDate: new Date().toISOString(),
  compliance: ['FERPA', 'COPPA'],
  features: [
    'Offline-First Operations',
    'Educational Context Awareness',
    'Role-Based Access Control',
    'FERPA/COPPA Compliance',
    'Network-Adaptive Behavior',
    '30-Day Offline Capability',
    'Service Worker Integration',
    'Comprehensive Error Handling',
    'Performance Optimization',
    'Real-Time Synchronization'
  ],
  supportedEnvironments: ['Chrome', 'Firefox', 'Safari', 'Edge'],
  minimumRequirements: {
    indexedDBVersion: 3,
    serviceWorkerSupport: true,
    es2020Support: true,
    webCryptoSupport: true
  }
} as const;

/**
 * Default export provides the most commonly used authentication hook
 * for convenient importing in educational applications
 */
export { useAuth as default } from './useAuth';