/**
 * Comprehensive storage configuration constants for the School Management System PWA
 * Provides IndexedDB configuration, cache management, storage quotas, encryption settings,
 * and educational data retention policies. Implements offline-first storage architecture
 * with FERPA/COPPA compliance, 30-day offline capability, and optimized performance
 * settings for educational environments with structured object store definitions
 * and educational context-aware caching strategies.
 * 
 * @fileoverview Storage constants for offline-first educational PWA
 * @version 3.1.0
 * @author School Management System Team
 * @since 2024
 */

import { DatabaseEntity } from '../types/database';
import { SyncPriority } from '../types/sync';

// =============================================================================
// GLOBAL DATABASE CONFIGURATION CONSTANTS
// =============================================================================

/** Primary IndexedDB database name for the School Management System PWA */
export const DATABASE_NAME = "SchoolManagementDB";

/** Current database schema version for educational data migration management */
export const DATABASE_VERSION = 3;

/** Maximum storage quota in bytes (60GB) for educational data and offline operations */
export const MAX_STORAGE_QUOTA_BYTES = 60 * 1024 * 1024 * 1024;

/** Default page size for query pagination and performance optimization */
export const DEFAULT_PAGE_SIZE = 50;

/** Maximum batch size for bulk operations and sync optimization */
export const MAX_BATCH_SIZE = 1000;

/** Current cache version for PWA asset management and invalidation */
export const CACHE_VERSION = "v1.0.0";

/** Educational data retention period in years for compliance requirements */
export const EDUCATIONAL_DATA_RETENTION_YEARS = 7;

/** Audit log retention period in years for FERPA compliance */
export const AUDIT_LOG_RETENTION_YEARS = 10;

/** Default cache TTL in milliseconds (24 hours) for educational content */
export const DEFAULT_CACHE_TTL_MS = 86400000;

/** Sync batch size for background synchronization operations */
export const SYNC_BATCH_SIZE = 100;

/** Encryption key length in bits for AES-256-GCM compliance */
export const ENCRYPTION_KEY_LENGTH = 256;

/** Performance monitoring interval in milliseconds (5 minutes) */
export const PERFORMANCE_MONITORING_INTERVAL_MS = 300000;

// =============================================================================
// OBJECT STORE CONFIGURATION DEFINITIONS
// =============================================================================

/**
 * Object store configuration interface for IndexedDB entity management
 */
export interface ObjectStoreConfig {
  readonly name: DatabaseEntity;
  readonly keyPath: string | string[];
  readonly autoIncrement: boolean;
  readonly indexes: IndexConfig[];
  readonly encryptedFields: string[];
  readonly auditRequired: boolean;
  readonly ferpaProtected: boolean;
  readonly coppaRelevant: boolean;
  readonly syncEnabled: boolean;
  readonly retentionPeriodDays: number;
  readonly compressionEnabled: boolean;
}

/**
 * Index configuration for optimized querying and educational context searching
 */
export interface IndexConfig {
  readonly name: string;
  readonly keyPath: string | string[];
  readonly unique: boolean;
  readonly multiEntry: boolean;
  readonly educationalContext: boolean;
}

/**
 * Comprehensive IndexedDB object store configuration for all educational entities
 * with indexes, key paths, and FERPA compliance settings
 */
export const OBJECT_STORE_CONFIG: Record<DatabaseEntity, ObjectStoreConfig> = {
  students: {
    name: 'students',
    keyPath: 'studentId',
    autoIncrement: false,
    indexes: [
      { name: 'by-grade-level', keyPath: 'gradeLevel', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-class-id', keyPath: 'classIds', unique: false, multiEntry: true, educationalContext: true },
      { name: 'by-enrollment-date', keyPath: 'enrollmentDate', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-status', keyPath: 'status', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-last-name', keyPath: 'personalInfo.lastName', unique: false, multiEntry: false, educationalContext: false }
    ],
    encryptedFields: ['personalInfo.ssn', 'personalInfo.medicalInfo', 'emergencyContacts'],
    auditRequired: true,
    ferpaProtected: true,
    coppaRelevant: true,
    syncEnabled: true,
    retentionPeriodDays: 2555, // 7 years
    compressionEnabled: true
  },
  staff: {
    name: 'staff',
    keyPath: 'staffId',
    autoIncrement: false,
    indexes: [
      { name: 'by-role', keyPath: 'role', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-department', keyPath: 'department', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-employment-status', keyPath: 'employmentStatus', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-hire-date', keyPath: 'hireDate', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-email', keyPath: 'contactInfo.email', unique: true, multiEntry: false, educationalContext: false }
    ],
    encryptedFields: ['personalInfo.ssn', 'bankingInfo', 'emergencyContacts'],
    auditRequired: true,
    ferpaProtected: true,
    coppaRelevant: false,
    syncEnabled: true,
    retentionPeriodDays: 2190, // 6 years post-employment
    compressionEnabled: true
  },
  classes: {
    name: 'classes',
    keyPath: 'classId',
    autoIncrement: false,
    indexes: [
      { name: 'by-teacher-id', keyPath: 'teacherId', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-grade-level', keyPath: 'gradeLevel', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-academic-year', keyPath: 'academicYear', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-subject', keyPath: 'subject', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-status', keyPath: 'status', unique: false, multiEntry: false, educationalContext: false }
    ],
    encryptedFields: [],
    auditRequired: true,
    ferpaProtected: false,
    coppaRelevant: false,
    syncEnabled: true,
    retentionPeriodDays: 1825, // 5 years
    compressionEnabled: false
  },
  attendance: {
    name: 'attendance',
    keyPath: ['studentId', 'date'],
    autoIncrement: false,
    indexes: [
      { name: 'by-student-id', keyPath: 'studentId', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-date', keyPath: 'date', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-class-id', keyPath: 'classId', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-status', keyPath: 'status', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-recorded-by', keyPath: 'recordedBy', unique: false, multiEntry: false, educationalContext: false }
    ],
    encryptedFields: ['notes'],
    auditRequired: true,
    ferpaProtected: true,
    coppaRelevant: false,
    syncEnabled: true,
    retentionPeriodDays: 1825, // 5 years
    compressionEnabled: true
  },
  supplies: {
    name: 'supplies',
    keyPath: 'supplyId',
    autoIncrement: false,
    indexes: [
      { name: 'by-category', keyPath: 'category', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-status', keyPath: 'status', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-location', keyPath: 'location', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-assigned-class', keyPath: 'assignedClassId', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-cost-center', keyPath: 'costCenter', unique: false, multiEntry: false, educationalContext: false }
    ],
    encryptedFields: ['purchaseDetails.vendorInfo'],
    auditRequired: true,
    ferpaProtected: false,
    coppaRelevant: false,
    syncEnabled: true,
    retentionPeriodDays: 1095, // 3 years post-disposal
    compressionEnabled: false
  },
  infrastructure: {
    name: 'infrastructure',
    keyPath: 'facilityId',
    autoIncrement: false,
    indexes: [
      { name: 'by-type', keyPath: 'type', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-status', keyPath: 'status', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-location', keyPath: 'location', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-capacity', keyPath: 'capacity', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-maintenance-date', keyPath: 'lastMaintenanceDate', unique: false, multiEntry: false, educationalContext: false }
    ],
    encryptedFields: ['securityInfo'],
    auditRequired: true,
    ferpaProtected: false,
    coppaRelevant: false,
    syncEnabled: true,
    retentionPeriodDays: 3650, // 10 years for facility records
    compressionEnabled: false
  },
  audit_logs: {
    name: 'audit_logs',
    keyPath: 'auditId',
    autoIncrement: false,
    indexes: [
      { name: 'by-user-id', keyPath: 'userId', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-entity-type', keyPath: 'entityType', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-operation', keyPath: 'operation', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-timestamp', keyPath: 'timestamp', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-compliance-flags', keyPath: 'complianceFlags', unique: false, multiEntry: true, educationalContext: true }
    ],
    encryptedFields: ['oldValues', 'newValues'],
    auditRequired: false,
    ferpaProtected: true,
    coppaRelevant: false,
    syncEnabled: true,
    retentionPeriodDays: 3650, // 10 years for audit compliance
    compressionEnabled: true
  },
  sync_queue: {
    name: 'sync_queue',
    keyPath: 'operationId',
    autoIncrement: false,
    indexes: [
      { name: 'by-priority', keyPath: 'priority', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-status', keyPath: 'status', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-entity-type', keyPath: 'entityType', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-timestamp', keyPath: 'timestamp', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-educational-context', keyPath: 'educationalContext.workflowType', unique: false, multiEntry: false, educationalContext: true }
    ],
    encryptedFields: ['data'],
    auditRequired: false,
    ferpaProtected: false,
    coppaRelevant: false,
    syncEnabled: false,
    retentionPeriodDays: 30, // Temporary sync operations
    compressionEnabled: true
  },
  user_sessions: {
    name: 'user_sessions',
    keyPath: 'sessionId',
    autoIncrement: false,
    indexes: [
      { name: 'by-user-id', keyPath: 'userId', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-role', keyPath: 'role', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-created-at', keyPath: 'createdAt', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-expires-at', keyPath: 'expiresAt', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-active', keyPath: 'active', unique: false, multiEntry: false, educationalContext: false }
    ],
    encryptedFields: ['sessionData', 'authToken'],
    auditRequired: true,
    ferpaProtected: false,
    coppaRelevant: false,
    syncEnabled: false,
    retentionPeriodDays: 1, // Daily cleanup of sessions
    compressionEnabled: false
  },
  notifications: {
    name: 'notifications',
    keyPath: 'notificationId',
    autoIncrement: false,
    indexes: [
      { name: 'by-user-id', keyPath: 'userId', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-type', keyPath: 'type', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-priority', keyPath: 'priority', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-read-status', keyPath: 'read', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-created-at', keyPath: 'createdAt', unique: false, multiEntry: false, educationalContext: false }
    ],
    encryptedFields: ['personalizedContent'],
    auditRequired: false,
    ferpaProtected: false,
    coppaRelevant: false,
    syncEnabled: true,
    retentionPeriodDays: 90, // 3 months notification history
    compressionEnabled: false
  },
  reports: {
    name: 'reports',
    keyPath: 'reportId',
    autoIncrement: false,
    indexes: [
      { name: 'by-type', keyPath: 'type', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-generated-by', keyPath: 'generatedBy', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-academic-year', keyPath: 'academicYear', unique: false, multiEntry: false, educationalContext: true },
      { name: 'by-created-at', keyPath: 'createdAt', unique: false, multiEntry: false, educationalContext: false },
      { name: 'by-status', keyPath: 'status', unique: false, multiEntry: false, educationalContext: false }
    ],
    encryptedFields: ['sensitiveData'],
    auditRequired: true,
    ferpaProtected: true,
    coppaRelevant: false,
    syncEnabled: true,
    retentionPeriodDays: 2555, // 7 years for educational reports
    compressionEnabled: true
  }
};

// =============================================================================
// CACHE MANAGEMENT CONFIGURATION
// =============================================================================

/**
 * Cache names configuration interface for PWA service worker management
 */
export interface CacheNamesConfig {
  readonly STATIC_ASSETS: string;
  readonly API_RESPONSES: string;
  readonly IMAGES: string;
  readonly DOCUMENTS: string;
  readonly EDUCATIONAL_CONTENT: string;
  readonly OFFLINE_FALLBACK: string;
}

/**
 * Service Worker cache names configuration for PWA offline functionality
 * with educational content categorization
 */
export const CACHE_NAMES: CacheNamesConfig = {
  STATIC_ASSETS: `${CACHE_VERSION}-static-assets`,
  API_RESPONSES: `${CACHE_VERSION}-api-responses`,
  IMAGES: `${CACHE_VERSION}-images`,
  DOCUMENTS: `${CACHE_VERSION}-documents`,
  EDUCATIONAL_CONTENT: `${CACHE_VERSION}-educational-content`,
  OFFLINE_FALLBACK: `${CACHE_VERSION}-offline-fallback`
};

/**
 * Cache strategy configuration interface for resource type optimization
 */
export interface CacheStrategy {
  readonly strategy: 'cache-first' | 'network-first' | 'cache-only' | 'network-only' | 'stale-while-revalidate';
  readonly maxAge: number;
  readonly maxEntries: number;
  readonly networkTimeoutSeconds: number;
}

/**
 * Cache strategies configuration interface for different resource types
 */
export interface CacheStrategiesConfig {
  readonly STATIC_RESOURCES: CacheStrategy;
  readonly API_RESPONSES: CacheStrategy;
  readonly IMAGES: CacheStrategy;
  readonly DOCUMENTS: CacheStrategy;
  readonly EDUCATIONAL_DATA: CacheStrategy;
  readonly USER_CONTENT: CacheStrategy;
}

/**
 * Comprehensive caching strategies for different resource types
 * in educational PWA offline-first architecture
 */
export const CACHE_STRATEGIES: CacheStrategiesConfig = {
  STATIC_RESOURCES: {
    strategy: 'cache-first',
    maxAge: 86400000, // 24 hours
    maxEntries: 100,
    networkTimeoutSeconds: 5
  },
  API_RESPONSES: {
    strategy: 'network-first',
    maxAge: 300000, // 5 minutes
    maxEntries: 500,
    networkTimeoutSeconds: 10
  },
  IMAGES: {
    strategy: 'cache-first',
    maxAge: 604800000, // 7 days
    maxEntries: 200,
    networkTimeoutSeconds: 15
  },
  DOCUMENTS: {
    strategy: 'stale-while-revalidate',
    maxAge: 3600000, // 1 hour
    maxEntries: 150,
    networkTimeoutSeconds: 30
  },
  EDUCATIONAL_DATA: {
    strategy: 'network-first',
    maxAge: 1800000, // 30 minutes
    maxEntries: 1000,
    networkTimeoutSeconds: 5
  },
  USER_CONTENT: {
    strategy: 'network-first',
    maxAge: 600000, // 10 minutes
    maxEntries: 300,
    networkTimeoutSeconds: 8
  }
};

// =============================================================================
// STORAGE QUOTA MANAGEMENT
// =============================================================================

/**
 * Storage quotas configuration interface for capacity management
 */
export interface StorageQuotasConfig {
  readonly TOTAL_QUOTA_BYTES: number;
  readonly STUDENT_DATA_QUOTA_BYTES: number;
  readonly STAFF_DATA_QUOTA_BYTES: number;
  readonly SUPPLY_DATA_QUOTA_BYTES: number;
  readonly INFRASTRUCTURE_DATA_QUOTA_BYTES: number;
  readonly CACHE_QUOTA_BYTES: number;
  readonly AUDIT_LOG_QUOTA_BYTES: number;
  readonly WARNING_THRESHOLD_PERCENTAGE: number;
  readonly CRITICAL_THRESHOLD_PERCENTAGE: number;
}

/**
 * Storage quota management for educational data with capacity planning
 * and threshold monitoring for 10,000+ student records
 */
export const STORAGE_QUOTAS: StorageQuotasConfig = {
  TOTAL_QUOTA_BYTES: MAX_STORAGE_QUOTA_BYTES,
  STUDENT_DATA_QUOTA_BYTES: 25 * 1024 * 1024 * 1024, // 25GB for student records
  STAFF_DATA_QUOTA_BYTES: 5 * 1024 * 1024 * 1024, // 5GB for staff records
  SUPPLY_DATA_QUOTA_BYTES: 3 * 1024 * 1024 * 1024, // 3GB for supply management
  INFRASTRUCTURE_DATA_QUOTA_BYTES: 2 * 1024 * 1024 * 1024, // 2GB for facility data
  CACHE_QUOTA_BYTES: 15 * 1024 * 1024 * 1024, // 15GB for PWA caching
  AUDIT_LOG_QUOTA_BYTES: 10 * 1024 * 1024 * 1024, // 10GB for audit trails
  WARNING_THRESHOLD_PERCENTAGE: 75,
  CRITICAL_THRESHOLD_PERCENTAGE: 90
};

// =============================================================================
// CLEANUP POLICIES CONFIGURATION
// =============================================================================

/**
 * Educational retention configuration interface for compliance management
 */
export interface EducationalRetentionConfig {
  readonly STUDENT_RECORDS_YEARS: number;
  readonly ATTENDANCE_RECORDS_YEARS: number;
  readonly ACADEMIC_RECORDS_YEARS: number;
  readonly DISCIPLINARY_RECORDS_YEARS: number;
  readonly SPECIAL_EDUCATION_RECORDS_YEARS: number;
  readonly HEALTH_RECORDS_YEARS: number;
}

/**
 * FERPA cleanup configuration interface for compliance enforcement
 */
export interface FERPACleanupConfig {
  readonly AUTO_PURGE_ENABLED: boolean;
  readonly DIRECTORY_INFO_RETENTION_DAYS: number;
  readonly CONSENT_RECORD_RETENTION_DAYS: number;
  readonly ACCESS_LOG_RETENTION_DAYS: number;
  readonly DISCLOSURE_RECORD_RETENTION_DAYS: number;
}

/**
 * Audit archival configuration interface for long-term compliance
 */
export interface AuditArchivalConfig {
  readonly ARCHIVE_THRESHOLD_DAYS: number;
  readonly COMPRESSION_ENABLED: boolean;
  readonly ENCRYPTION_REQUIRED: boolean;
  readonly CLOUD_BACKUP_ENABLED: boolean;
  readonly RETENTION_VERIFICATION_REQUIRED: boolean;
}

/**
 * Cleanup policies configuration interface for automated maintenance
 */
export interface CleanupPoliciesConfig {
  readonly AUTO_CLEANUP_ENABLED: boolean;
  readonly CLEANUP_INTERVAL_MS: number;
  readonly CACHE_EXPIRY_DAYS: number;
  readonly OLD_DATA_CLEANUP_DAYS: number;
  readonly EDUCATIONAL_RETENTION_POLICIES: EducationalRetentionConfig;
  readonly FERPA_COMPLIANCE_CLEANUP: FERPACleanupConfig;
  readonly AUDIT_LOG_ARCHIVAL: AuditArchivalConfig;
}

/**
 * Automated cleanup policies for educational data retention compliance
 * with FERPA requirements and storage optimization
 */
export const CLEANUP_POLICIES: CleanupPoliciesConfig = {
  AUTO_CLEANUP_ENABLED: true,
  CLEANUP_INTERVAL_MS: 86400000, // Daily cleanup
  CACHE_EXPIRY_DAYS: 30,
  OLD_DATA_CLEANUP_DAYS: 90,
  EDUCATIONAL_RETENTION_POLICIES: {
    STUDENT_RECORDS_YEARS: EDUCATIONAL_DATA_RETENTION_YEARS,
    ATTENDANCE_RECORDS_YEARS: 5,
    ACADEMIC_RECORDS_YEARS: EDUCATIONAL_DATA_RETENTION_YEARS,
    DISCIPLINARY_RECORDS_YEARS: 7,
    SPECIAL_EDUCATION_RECORDS_YEARS: 10,
    HEALTH_RECORDS_YEARS: 7
  },
  FERPA_COMPLIANCE_CLEANUP: {
    AUTO_PURGE_ENABLED: true,
    DIRECTORY_INFO_RETENTION_DAYS: 1095, // 3 years
    CONSENT_RECORD_RETENTION_DAYS: 2555, // 7 years
    ACCESS_LOG_RETENTION_DAYS: 3650, // 10 years
    DISCLOSURE_RECORD_RETENTION_DAYS: 3650 // 10 years
  },
  AUDIT_LOG_ARCHIVAL: {
    ARCHIVE_THRESHOLD_DAYS: 365, // Archive after 1 year
    COMPRESSION_ENABLED: true,
    ENCRYPTION_REQUIRED: true,
    CLOUD_BACKUP_ENABLED: true,
    RETENTION_VERIFICATION_REQUIRED: true
  }
};

// =============================================================================
// LOCAL STORAGE CONFIGURATION
// =============================================================================

/**
 * Local storage keys configuration interface for persistent settings
 */
export interface LocalStorageKeysConfig {
  readonly USER_PREFERENCES: string;
  readonly THEME_SETTINGS: string;
  readonly LANGUAGE_PREFERENCE: string;
  readonly ACCESSIBILITY_SETTINGS: string;
  readonly OFFLINE_MODE_SETTINGS: string;
  readonly EDUCATIONAL_CONTEXT: string;
  readonly NOTIFICATION_PREFERENCES: string;
  readonly DASHBOARD_LAYOUT: string;
}

/**
 * Local storage key constants for user preferences, settings, and educational
 * context persistence across browser sessions
 */
export const LOCAL_STORAGE_KEYS: LocalStorageKeysConfig = {
  USER_PREFERENCES: 'sms-user-preferences',
  THEME_SETTINGS: 'sms-theme-settings',
  LANGUAGE_PREFERENCE: 'sms-language-preference',
  ACCESSIBILITY_SETTINGS: 'sms-accessibility-settings',
  OFFLINE_MODE_SETTINGS: 'sms-offline-mode-settings',
  EDUCATIONAL_CONTEXT: 'sms-educational-context',
  NOTIFICATION_PREFERENCES: 'sms-notification-preferences',
  DASHBOARD_LAYOUT: 'sms-dashboard-layout'
};

// =============================================================================
// SESSION STORAGE CONFIGURATION
// =============================================================================

/**
 * Session storage keys configuration interface for temporary data
 */
export interface SessionStorageKeysConfig {
  readonly AUTHENTICATION_TOKEN: string;
  readonly USER_SESSION: string;
  readonly CURRENT_SCHOOL_CONTEXT: string;
  readonly ACADEMIC_YEAR_CONTEXT: string;
  readonly ROLE_PERMISSIONS: string;
  readonly TEMPORARY_FORM_DATA: string;
  readonly NAVIGATION_STATE: string;
  readonly SEARCH_FILTERS: string;
}

/**
 * Session storage key constants for temporary authentication, session data,
 * and educational workflow state management
 */
export const SESSION_STORAGE_KEYS: SessionStorageKeysConfig = {
  AUTHENTICATION_TOKEN: 'sms-auth-token',
  USER_SESSION: 'sms-user-session',
  CURRENT_SCHOOL_CONTEXT: 'sms-current-school-context',
  ACADEMIC_YEAR_CONTEXT: 'sms-academic-year-context',
  ROLE_PERMISSIONS: 'sms-role-permissions',
  TEMPORARY_FORM_DATA: 'sms-temp-form-data',
  NAVIGATION_STATE: 'sms-navigation-state',
  SEARCH_FILTERS: 'sms-search-filters'
};

// =============================================================================
// ENCRYPTION SETTINGS
// =============================================================================

/**
 * Sensitive fields configuration interface for FERPA compliance
 */
export interface SensitiveFieldsConfig {
  readonly STUDENT_PII: string[];
  readonly STAFF_SENSITIVE: string[];
  readonly FINANCIAL_DATA: string[];
  readonly MEDICAL_RECORDS: string[];
  readonly CONTACT_INFORMATION: string[];
}

/**
 * Encryption settings configuration interface for data protection
 */
export interface EncryptionSettingsConfig {
  readonly ALGORITHM: string;
  readonly KEY_LENGTH: number;
  readonly IV_LENGTH: number;
  readonly TAG_LENGTH: number;
  readonly PBKDF2_ITERATIONS: number;
  readonly SALT_LENGTH: number;
  readonly SENSITIVE_FIELDS: SensitiveFieldsConfig;
  readonly FERPA_ENCRYPTION_REQUIRED: boolean;
  readonly COPPA_ENCRYPTION_REQUIRED: boolean;
}

/**
 * AES-256-GCM encryption configuration for FERPA and COPPA compliant
 * educational data protection with sensitive field identification
 */
export const ENCRYPTION_SETTINGS: EncryptionSettingsConfig = {
  ALGORITHM: 'AES-GCM',
  KEY_LENGTH: ENCRYPTION_KEY_LENGTH,
  IV_LENGTH: 96, // 12 bytes for GCM
  TAG_LENGTH: 128, // 16 bytes authentication tag
  PBKDF2_ITERATIONS: 100000,
  SALT_LENGTH: 256, // 32 bytes
  SENSITIVE_FIELDS: {
    STUDENT_PII: [
      'personalInfo.ssn',
      'personalInfo.birthDate',
      'personalInfo.address',
      'personalInfo.medicalInfo',
      'emergencyContacts',
      'parentalInfo'
    ],
    STAFF_SENSITIVE: [
      'personalInfo.ssn',
      'bankingInfo',
      'salaryInfo',
      'performanceReviews',
      'disciplinaryRecords'
    ],
    FINANCIAL_DATA: [
      'tuitionInfo',
      'paymentHistory',
      'scholarshipDetails',
      'budgetAllocations'
    ],
    MEDICAL_RECORDS: [
      'medicalHistory',
      'allergies',
      'medications',
      'healthScreenings',
      'iepDocuments'
    ],
    CONTACT_INFORMATION: [
      'phoneNumbers',
      'emailAddresses',
      'emergencyContacts',
      'parentContactInfo'
    ]
  },
  FERPA_ENCRYPTION_REQUIRED: true,
  COPPA_ENCRYPTION_REQUIRED: true
};

// =============================================================================
// SYNC STORAGE CONFIGURATION
// =============================================================================

/**
 * Educational sync rules configuration interface for workflow prioritization
 */
export interface EducationalSyncRulesConfig {
  readonly ATTENDANCE_PRIORITY: SyncPriority;
  readonly ENROLLMENT_PRIORITY: SyncPriority;
  readonly EMERGENCY_PRIORITY: SyncPriority;
  readonly SUPPLY_ALLOCATION_PRIORITY: SyncPriority;
  readonly STAFF_UPDATES_PRIORITY: SyncPriority;
  readonly GRADE_SUBMISSION_PRIORITY: SyncPriority;
}

/**
 * Conflict resolution configuration interface for data integrity
 */
export interface ConflictResolutionConfig {
  readonly DEFAULT_STRATEGY: string;
  readonly EDUCATIONAL_PRIORITY_RULES: boolean;
  readonly MANUAL_REVIEW_THRESHOLD: number;
  readonly AUTO_RESOLUTION_TIMEOUT_MS: number;
  readonly ESCALATION_ENABLED: boolean;
}

/**
 * Sync storage configuration interface for background operations
 */
export interface SyncStorageConfig {
  readonly QUEUE_OBJECT_STORE: string;
  readonly MAX_QUEUE_SIZE: number;
  readonly BATCH_SIZE: number;
  readonly RETRY_ATTEMPTS: number;
  readonly RETRY_DELAY_MS: number;
  readonly PRIORITY_LEVELS: Record<SyncPriority, number>;
  readonly EDUCATIONAL_SYNC_RULES: EducationalSyncRulesConfig;
  readonly CONFLICT_RESOLUTION_STRATEGY: ConflictResolutionConfig;
}

/**
 * Background synchronization storage configuration for offline-to-online
 * educational data sync with priority management and conflict resolution
 */
export const SYNC_STORAGE_CONFIG: SyncStorageConfig = {
  QUEUE_OBJECT_STORE: 'sync_queue',
  MAX_QUEUE_SIZE: 10000,
  BATCH_SIZE: SYNC_BATCH_SIZE,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY_MS: 5000,
  PRIORITY_LEVELS: {
    [SyncPriority.EMERGENCY]: 1000,
    [SyncPriority.CRITICAL]: 800,
    [SyncPriority.HIGH]: 600,
    [SyncPriority.NORMAL]: 400,
    [SyncPriority.LOW]: 200,
    [SyncPriority.BACKGROUND]: 100
  },
  EDUCATIONAL_SYNC_RULES: {
    ATTENDANCE_PRIORITY: SyncPriority.HIGH,
    ENROLLMENT_PRIORITY: SyncPriority.CRITICAL,
    EMERGENCY_PRIORITY: SyncPriority.EMERGENCY,
    SUPPLY_ALLOCATION_PRIORITY: SyncPriority.NORMAL,
    STAFF_UPDATES_PRIORITY: SyncPriority.HIGH,
    GRADE_SUBMISSION_PRIORITY: SyncPriority.CRITICAL
  },
  CONFLICT_RESOLUTION_STRATEGY: {
    DEFAULT_STRATEGY: 'educational_priority',
    EDUCATIONAL_PRIORITY_RULES: true,
    MANUAL_REVIEW_THRESHOLD: 5,
    AUTO_RESOLUTION_TIMEOUT_MS: 300000, // 5 minutes
    ESCALATION_ENABLED: true
  }
};

// =============================================================================
// EDUCATIONAL DATA SETTINGS
// =============================================================================

/**
 * Retention periods configuration interface for data lifecycle management
 */
export interface RetentionPeriodsConfig {
  readonly STUDENT_RECORDS_DAYS: number;
  readonly ACADEMIC_RECORDS_DAYS: number;
  readonly ATTENDANCE_RECORDS_DAYS: number;
  readonly DISCIPLINARY_RECORDS_DAYS: number;
  readonly AUDIT_LOGS_DAYS: number;
  readonly TEMP_FILES_DAYS: number;
}

/**
 * Data classification configuration interface for security levels
 */
export interface DataClassificationConfig {
  readonly PUBLIC: string[];
  readonly INTERNAL: string[];
  readonly CONFIDENTIAL: string[];
  readonly RESTRICTED: string[];
  readonly FERPA_PROTECTED: string[];
}

/**
 * Compliance requirements configuration interface for regulatory adherence
 */
export interface ComplianceRequirementsConfig {
  readonly FERPA_ENABLED: boolean;
  readonly COPPA_ENABLED: boolean;
  readonly AUDIT_TRAIL_REQUIRED: boolean;
  readonly PARENTAL_CONSENT_REQUIRED: boolean;
  readonly ACCESS_LOGGING_REQUIRED: boolean;
  readonly DATA_MINIMIZATION_REQUIRED: boolean;
}

/**
 * Educational data settings configuration interface for comprehensive management
 */
export interface EducationalDataSettingsConfig {
  readonly STUDENT_PII_FIELDS: string[];
  readonly STAFF_SENSITIVE_FIELDS: string[];
  readonly FERPA_PROTECTED_FIELDS: string[];
  readonly COPPA_PROTECTED_FIELDS: string[];
  readonly AUDIT_REQUIRED_OPERATIONS: string[];
  readonly RETENTION_PERIODS: RetentionPeriodsConfig;
  readonly DATA_CLASSIFICATION: DataClassificationConfig;
  readonly COMPLIANCE_REQUIREMENTS: ComplianceRequirementsConfig;
}

/**
 * Educational-specific data settings including FERPA and COPPA compliance
 * requirements, sensitive field identification, and data retention policies
 */
export const EDUCATIONAL_DATA_SETTINGS: EducationalDataSettingsConfig = {
  STUDENT_PII_FIELDS: [
    'personalInfo.firstName',
    'personalInfo.lastName',
    'personalInfo.ssn',
    'personalInfo.birthDate',
    'personalInfo.address',
    'personalInfo.phoneNumber',
    'personalInfo.email',
    'emergencyContacts',
    'parentalInfo',
    'medicalInfo'
  ],
  STAFF_SENSITIVE_FIELDS: [
    'personalInfo.ssn',
    'bankingInfo',
    'salaryInfo',
    'performanceReviews',
    'disciplinaryRecords',
    'emergencyContacts'
  ],
  FERPA_PROTECTED_FIELDS: [
    'academicRecords',
    'grades',
    'disciplinaryRecords',
    'specialEducationInfo',
    'counselingRecords',
    'healthRecords'
  ],
  COPPA_PROTECTED_FIELDS: [
    'personalInfo',
    'behaviorTracking',
    'academicProgress',
    'socialInteractions',
    'locationData'
  ],
  AUDIT_REQUIRED_OPERATIONS: [
    'create',
    'update',
    'delete',
    'bulk_update',
    'bulk_delete',
    'data_export',
    'permission_change',
    'access_grant'
  ],
  RETENTION_PERIODS: {
    STUDENT_RECORDS_DAYS: EDUCATIONAL_DATA_RETENTION_YEARS * 365,
    ACADEMIC_RECORDS_DAYS: EDUCATIONAL_DATA_RETENTION_YEARS * 365,
    ATTENDANCE_RECORDS_DAYS: 5 * 365,
    DISCIPLINARY_RECORDS_DAYS: 7 * 365,
    AUDIT_LOGS_DAYS: AUDIT_LOG_RETENTION_YEARS * 365,
    TEMP_FILES_DAYS: 30
  },
  DATA_CLASSIFICATION: {
    PUBLIC: ['schoolInfo', 'publicEvents', 'generalAnnouncements'],
    INTERNAL: ['classSchedules', 'teacherAssignments', 'generalReports'],
    CONFIDENTIAL: ['studentGrades', 'attendanceRecords', 'staffPerformance'],
    RESTRICTED: ['disciplinaryRecords', 'specialEducation', 'financialInfo'],
    FERPA_PROTECTED: ['studentRecords', 'academicHistory', 'healthInfo', 'parentalInfo']
  },
  COMPLIANCE_REQUIREMENTS: {
    FERPA_ENABLED: true,
    COPPA_ENABLED: true,
    AUDIT_TRAIL_REQUIRED: true,
    PARENTAL_CONSENT_REQUIRED: true,
    ACCESS_LOGGING_REQUIRED: true,
    DATA_MINIMIZATION_REQUIRED: true
  }
};

// =============================================================================
// PERFORMANCE SETTINGS
// =============================================================================

/**
 * Index optimization configuration interface for query performance
 */
export interface IndexOptimizationConfig {
  readonly AUTO_INDEX_CREATION: boolean;
  readonly INDEX_REBUILD_THRESHOLD: number;
  readonly COMPOSITE_INDEX_PREFERRED: boolean;
  readonly INDEX_USAGE_MONITORING: boolean;
}

/**
 * Query performance configuration interface for optimization
 */
export interface QueryPerformanceConfig {
  readonly MAX_QUERY_TIME_MS: number;
  readonly RESULT_CACHE_ENABLED: boolean;
  readonly PAGINATION_ENABLED: boolean;
  readonly LAZY_LOADING_ENABLED: boolean;
}

/**
 * Transaction limits configuration interface for resource management
 */
export interface TransactionLimitsConfig {
  readonly MAX_CONCURRENT_TRANSACTIONS: number;
  readonly TRANSACTION_TIMEOUT_MS: number;
  readonly DEADLOCK_DETECTION_ENABLED: boolean;
  readonly AUTO_RETRY_ENABLED: boolean;
}

/**
 * Memory management configuration interface for resource optimization
 */
export interface MemoryManagementConfig {
  readonly MAX_MEMORY_USAGE_MB: number;
  readonly GARBAGE_COLLECTION_INTERVAL_MS: number;
  readonly CACHE_SIZE_LIMIT_MB: number;
  readonly MEMORY_LEAK_DETECTION: boolean;
}

/**
 * Educational optimization configuration interface for workflow enhancement
 */
export interface EducationalOptimizationConfig {
  readonly STUDENT_LOOKUP_CACHE_SIZE: number;
  readonly ATTENDANCE_BATCH_SIZE: number;
  readonly GRADE_CALCULATION_ASYNC: boolean;
  readonly REPORT_GENERATION_QUEUE_SIZE: number;
}

/**
 * Monitoring intervals configuration interface for system health tracking
 */
export interface MonitoringIntervalsConfig {
  readonly PERFORMANCE_CHECK_MS: number;
  readonly STORAGE_USAGE_CHECK_MS: number;
  readonly SYNC_STATUS_CHECK_MS: number;
  readonly ERROR_RATE_CHECK_MS: number;
}

/**
 * Batch processing configuration interface for bulk operations
 */
export interface BatchProcessingConfig {
  readonly DEFAULT_BATCH_SIZE: number;
  readonly MAX_BATCH_SIZE: number;
  readonly BATCH_TIMEOUT_MS: number;
  readonly PARALLEL_BATCHES_ENABLED: boolean;
}

/**
 * Performance settings configuration interface for comprehensive optimization
 */
export interface PerformanceSettingsConfig {
  readonly INDEX_OPTIMIZATION: IndexOptimizationConfig;
  readonly QUERY_PERFORMANCE: QueryPerformanceConfig;
  readonly TRANSACTION_LIMITS: TransactionLimitsConfig;
  readonly MEMORY_MANAGEMENT: MemoryManagementConfig;
  readonly EDUCATIONAL_OPTIMIZATION: EducationalOptimizationConfig;
  readonly MONITORING_INTERVALS: MonitoringIntervalsConfig;
  readonly BATCH_PROCESSING: BatchProcessingConfig;
}

/**
 * Performance optimization settings for educational database operations
 * with query optimization, transaction management, and monitoring configuration
 */
export const PERFORMANCE_SETTINGS: PerformanceSettingsConfig = {
  INDEX_OPTIMIZATION: {
    AUTO_INDEX_CREATION: true,
    INDEX_REBUILD_THRESHOLD: 10000,
    COMPOSITE_INDEX_PREFERRED: true,
    INDEX_USAGE_MONITORING: true
  },
  QUERY_PERFORMANCE: {
    MAX_QUERY_TIME_MS: 5000,
    RESULT_CACHE_ENABLED: true,
    PAGINATION_ENABLED: true,
    LAZY_LOADING_ENABLED: true
  },
  TRANSACTION_LIMITS: {
    MAX_CONCURRENT_TRANSACTIONS: 10,
    TRANSACTION_TIMEOUT_MS: 30000,
    DEADLOCK_DETECTION_ENABLED: true,
    AUTO_RETRY_ENABLED: true
  },
  MEMORY_MANAGEMENT: {
    MAX_MEMORY_USAGE_MB: 1024, // 1GB
    GARBAGE_COLLECTION_INTERVAL_MS: 300000, // 5 minutes
    CACHE_SIZE_LIMIT_MB: 512, // 512MB
    MEMORY_LEAK_DETECTION: true
  },
  EDUCATIONAL_OPTIMIZATION: {
    STUDENT_LOOKUP_CACHE_SIZE: 1000,
    ATTENDANCE_BATCH_SIZE: 100,
    GRADE_CALCULATION_ASYNC: true,
    REPORT_GENERATION_QUEUE_SIZE: 50
  },
  MONITORING_INTERVALS: {
    PERFORMANCE_CHECK_MS: PERFORMANCE_MONITORING_INTERVAL_MS,
    STORAGE_USAGE_CHECK_MS: 600000, // 10 minutes
    SYNC_STATUS_CHECK_MS: 60000, // 1 minute
    ERROR_RATE_CHECK_MS: 120000 // 2 minutes
  },
  BATCH_PROCESSING: {
    DEFAULT_BATCH_SIZE: DEFAULT_PAGE_SIZE,
    MAX_BATCH_SIZE: MAX_BATCH_SIZE,
    BATCH_TIMEOUT_MS: 60000, // 1 minute
    PARALLEL_BATCHES_ENABLED: true
  }
};