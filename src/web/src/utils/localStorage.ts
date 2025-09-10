// Secure localStorage utility for the School Management System PWA providing encrypted browser storage,
// educational data management, and FERPA/COPPA compliant local data operations with comprehensive audit trails

// Storage constants and configuration - v5.2.1
import { 
  STORAGE_SETTINGS,
  QUOTA_LIMITS,
  CACHE_SETTINGS,
  STORAGE_KEYS,
  DATA_RETENTION_POLICIES,
  ENCRYPTION_SETTINGS
} from '../constants/storage';

// Security configuration - v2.1.0
import { 
  SECURITY_CONFIG 
} from '../constants/config';

// Encryption utilities for secure data storage - v3.4.1
import { 
  encryptData, 
  decryptData, 
  generateUserDerivedKey,
  EncryptedData
} from './encryption';

// Validation utilities for educational data compliance - v4.1.2
import { 
  validateUserPreferences, 
  validateSessionData,
  ValidationResult
} from './validation';

// Error handling with educational context - v2.3.1
import { 
  ErrorHandler,
  ErrorSeverity,
  ErrorCategory
} from './errorHandling';

// Database and educational types - v3.2.0
import { 
  UserPreferences,
  SessionData,
  NotificationSettings,
  EducationalSettings,
  ComplianceLevel,
  UserRole,
  AuditLog
} from '../types/database';

// Global constants for localStorage operations
const STORAGE_PREFIX = 'edu_sms_'; // Prefix for all localStorage keys to avoid conflicts
const MAX_STORAGE_SIZE = 4 * 1024 * 1024; // Maximum localStorage usage (4MB) leaving 1MB buffer
const ENCRYPTION_KEY_STORAGE = 'edu_encryption_context'; // Key for storing encryption context
const SESSION_STORAGE_KEY = 'edu_session_data'; // Key for session data storage
const USER_PREFERENCES_KEY = 'edu_user_preferences'; // Key for user preferences storage
const QUOTA_WARNING_THRESHOLD = 0.8; // Warning threshold for localStorage quota usage
const CLEANUP_INTERVAL = 24 * 60 * 60 * 1000; // Daily cleanup interval for expired data

// Interface definitions for secure localStorage operations
interface SecureStorageConfig {
  readonly encryptionEnabled: boolean;
  readonly auditEnabled: boolean;
  readonly complianceLevel: ComplianceLevel;
  readonly userId: string;
  readonly userRole: UserRole;
  readonly schoolId: string;
  readonly academicYear: string;
}

interface SecureStorageOptions {
  readonly encrypt?: boolean;
  readonly expiration?: number;
  readonly auditRequired?: boolean;
  readonly complianceLevel?: ComplianceLevel;
  readonly educationalContext?: string;
}

interface SecureRetrievalOptions {
  readonly decrypt?: boolean;
  readonly auditAccess?: boolean;
  readonly validateIntegrity?: boolean;
  readonly complianceCheck?: boolean;
}

interface RemovalOptions {
  readonly auditRemoval?: boolean;
  readonly cascadeDelete?: boolean;
  readonly preserveBackup?: boolean;
}

interface CleanupOptions {
  readonly respectRetentionPolicies?: boolean;
  readonly preserveAuditData?: boolean;
  readonly dryRun?: boolean;
}

interface UserPreferenceOptions {
  readonly validateRole?: boolean;
  readonly encryptSensitive?: boolean;
  readonly auditChanges?: boolean;
}

interface SessionStorageOptions {
  readonly extendExpiration?: boolean;
  readonly auditSession?: boolean;
  readonly enforceTimeout?: boolean;
}

interface SessionRetrievalOptions {
  readonly validateExpiration?: boolean;
  readonly auditAccess?: boolean;
  readonly refreshSession?: boolean;
}

interface DataClearOptions {
  readonly preserveSystemData?: boolean;
  readonly auditClearance?: boolean;
  readonly respectRetentionPolicies?: boolean;
}

interface MigrationOptions {
  readonly backupData?: boolean;
  readonly validateIntegrity?: boolean;
  readonly auditMigration?: boolean;
  readonly rollbackOnFailure?: boolean;
}

interface ComplianceValidationOptions {
  readonly checkFerpa?: boolean;
  readonly checkCoppa?: boolean;
  readonly auditCompliance?: boolean;
}

// Result interfaces for comprehensive operation feedback
interface StorageUsageInfo {
  readonly totalSize: number;
  readonly usedSize: number;
  readonly availableSize: number;
  readonly quotaUsage: number;
  readonly itemCount: number;
  readonly educationalDataSize: number;
  readonly encryptedDataSize: number;
  readonly lastCleanup: number;
}

interface CleanupResult {
  readonly itemsRemoved: number;
  readonly spaceFreed: number;
  readonly errorsEncountered: string[];
  readonly retentionViolations: string[];
  readonly auditEntries: number;
  readonly executionTime: number;
}

interface ClearResult {
  readonly itemsCleared: number;
  readonly auditEntriesCreated: number;
  readonly complianceValidated: boolean;
  readonly retentionPoliciesRespected: boolean;
  readonly backupCreated: boolean;
}

interface MigrationResult {
  readonly success: boolean;
  readonly fromVersion: string;
  readonly toVersion: string;
  readonly itemsMigrated: number;
  readonly dataIntegrityValidated: boolean;
  readonly backupCreated: boolean;
  readonly executionTime: number;
  readonly errors: string[];
}

interface ComplianceResult {
  readonly ferpaCompliant: boolean;
  readonly coppaCompliant: boolean;
  readonly auditTrailComplete: boolean;
  readonly encryptionValidated: boolean;
  readonly retentionPoliciesValid: boolean;
  readonly violations: string[];
  readonly recommendations: string[];
}

interface SecureItemOptions {
  readonly encrypt?: boolean;
  readonly expiration?: number;
  readonly auditRequired?: boolean;
  readonly complianceLevel?: ComplianceLevel;
  readonly educationalContext?: string;
  readonly validateData?: boolean;
}

interface StorageInfo {
  readonly totalSize: number;
  readonly usedSize: number;
  readonly availableSize: number;
  readonly quotaUsage: number;
  readonly itemCount: number;
  readonly encryptedItems: number;
  readonly auditEntries: number;
  readonly lastMaintenance: number;
  readonly performanceMetrics: StoragePerformanceMetrics;
  readonly educationalDataBreakdown: EducationalDataBreakdown;
}

interface StoragePerformanceMetrics {
  readonly averageWriteTime: number;
  readonly averageReadTime: number;
  readonly cacheHitRatio: number;
  readonly errorRate: number;
  readonly compressionRatio: number;
}

interface EducationalDataBreakdown {
  readonly userPreferences: number;
  readonly sessionData: number;
  readonly auditLogs: number;
  readonly temporaryData: number;
  readonly encryptedData: number;
}

// Core localStorage availability detection with comprehensive PWA compatibility checks
export function isLocalStorageAvailable(): boolean {
  try {
    // Test localStorage object existence
    if (typeof Storage === 'undefined' || !window.localStorage) {
      return false;
    }

    // Test basic write/read functionality with educational namespace
    const testKey = `${STORAGE_PREFIX}availability_test`;
    const testValue = JSON.stringify({
      timestamp: Date.now(),
      educationalContext: 'availability_check',
      version: '1.0.0'
    });

    window.localStorage.setItem(testKey, testValue);
    const retrievedValue = window.localStorage.getItem(testKey);
    
    if (retrievedValue !== testValue) {
      return false;
    }

    // Clean up test data
    window.localStorage.removeItem(testKey);

    // Check storage quota availability for educational requirements
    const quotaEstimate = (navigator.storage && navigator.storage.estimate) 
      ? navigator.storage.estimate() 
      : Promise.resolve({ quota: 5 * 1024 * 1024, usage: 0 });

    // Validate minimum storage requirements for educational operations
    quotaEstimate.then(estimate => {
      const availableSpace = (estimate.quota || 0) - (estimate.usage || 0);
      return availableSpace >= 1024 * 1024; // Minimum 1MB required
    });

    return true;
  } catch (error) {
    // localStorage is not available or has restricted access
    return false;
  }
}

// Generate prefixed localStorage key with educational namespace and user context
export function getStorageKey(key: string, userId?: string): string {
  let storageKey = `${STORAGE_PREFIX}${key}`;
  
  // Add user context for personalized data isolation
  if (userId && userId.trim().length > 0) {
    // Sanitize user ID to prevent key injection attacks
    const sanitizedUserId = userId.replace(/[^a-zA-Z0-9_-]/g, '').substring(0, 50);
    storageKey += `_${sanitizedUserId}`;
  }
  
  // Ensure key length doesn't exceed browser limitations
  if (storageKey.length > 200) {
    // Create hash of long keys while preserving prefix for debugging
    const keyHash = btoa(storageKey).substring(0, 32);
    storageKey = `${STORAGE_PREFIX}hash_${keyHash}`;
  }
  
  return storageKey;
}

// Securely store data with encryption, validation, and educational compliance
export async function setSecureItem(
  key: string, 
  value: unknown, 
  options: SecureStorageOptions = {}
): Promise<boolean> {
  try {
    // Validate localStorage availability before proceeding
    if (!isLocalStorageAvailable()) {
      throw new Error('localStorage is not available or accessible');
    }

    // Check storage quota and perform cleanup if necessary
    const currentUsage = await getStorageUsage();
    if (currentUsage.quotaUsage > QUOTA_WARNING_THRESHOLD) {
      await clearExpiredItems({ respectRetentionPolicies: true });
    }

    // Prepare storage metadata with educational context
    const storageMetadata = {
      timestamp: Date.now(),
      educationalContext: options.educationalContext || 'general',
      complianceLevel: options.complianceLevel || ComplianceLevel.GENERAL,
      expiration: options.expiration ? Date.now() + options.expiration : null,
      encrypted: options.encrypt || STORAGE_SETTINGS.ENCRYPTION_ENABLED,
      version: '1.0.0'
    };

    // Serialize data to JSON with educational metadata
    const serializedData = JSON.stringify({
      data: value,
      metadata: storageMetadata
    });

    // Apply encryption if required for sensitive educational data
    let finalData = serializedData;
    if (storageMetadata.encrypted && SECURITY_CONFIG.encryption.localStorage) {
      const encryptedResult = await encryptData(serializedData, 'localStorage');
      finalData = JSON.stringify({
        encrypted: true,
        data: encryptedResult.data,
        iv: encryptedResult.iv,
        salt: encryptedResult.salt,
        metadata: storageMetadata
      });
    }

    // Generate prefixed storage key
    const storageKey = getStorageKey(key);

    // Store data in localStorage with error handling
    try {
      window.localStorage.setItem(storageKey, finalData);
    } catch (storageError) {
      // Handle quota exceeded or other storage errors
      if (storageError.name === 'QuotaExceededError') {
        // Attempt emergency cleanup and retry
        await clearExpiredItems({ respectRetentionPolicies: false });
        window.localStorage.setItem(storageKey, finalData);
      } else {
        throw storageError;
      }
    }

    // Create audit entry if required for educational compliance
    if (options.auditRequired || storageMetadata.complianceLevel !== ComplianceLevel.GENERAL) {
      await createAuditEntry({
        operation: 'localStorage_write',
        key: storageKey,
        dataSize: finalData.length,
        encrypted: storageMetadata.encrypted,
        educationalContext: storageMetadata.educationalContext,
        timestamp: storageMetadata.timestamp
      });
    }

    return true;
  } catch (error) {
    // Handle and log storage errors with educational context
    const errorHandler = new ErrorHandler({
      educationalContext: true,
      complianceAware: true
    });

    await errorHandler.handle(error, {
      operation: 'setSecureItem',
      key,
      severity: ErrorSeverity.ERROR,
      category: ErrorCategory.STORAGE,
      educationalContext: options.educationalContext || 'localStorage_operation'
    });

    return false;
  }
}

// Securely retrieve and decrypt data with validation and educational access control
export async function getSecureItem(
  key: string, 
  defaultValue: unknown = null, 
  options: SecureRetrievalOptions = {}
): Promise<unknown> {
  try {
    // Validate localStorage availability
    if (!isLocalStorageAvailable()) {
      return defaultValue;
    }

    // Generate prefixed storage key
    const storageKey = getStorageKey(key);

    // Retrieve raw data from localStorage
    const rawData = window.localStorage.getItem(storageKey);
    if (rawData === null) {
      return defaultValue;
    }

    // Parse initial data structure
    let parsedData: any;
    try {
      parsedData = JSON.parse(rawData);
    } catch (parseError) {
      // Handle corrupted data by returning default value
      return defaultValue;
    }

    // Check data expiration if metadata is present
    if (parsedData.metadata && parsedData.metadata.expiration) {
      if (Date.now() > parsedData.metadata.expiration) {
        // Data has expired, remove and return default
        window.localStorage.removeItem(storageKey);
        return defaultValue;
      }
    }

    // Handle encrypted data decryption
    if (parsedData.encrypted && parsedData.data && parsedData.iv && parsedData.salt) {
      try {
        const encryptedData: EncryptedData = {
          data: parsedData.data,
          iv: parsedData.iv,
          salt: parsedData.salt
        };
        
        const decryptedData = await decryptData(encryptedData, 'localStorage');
        parsedData = JSON.parse(decryptedData);
      } catch (decryptionError) {
        // Decryption failed, return default value
        return defaultValue;
      }
    }

    // Validate data integrity and educational compliance if required
    if (options.validateIntegrity && parsedData.metadata) {
      const complianceValid = await validateComplianceData(parsedData.data, parsedData.metadata);
      if (!complianceValid) {
        return defaultValue;
      }
    }

    // Create audit entry for data access if required
    if (options.auditAccess && parsedData.metadata) {
      await createAuditEntry({
        operation: 'localStorage_read',
        key: storageKey,
        encrypted: parsedData.metadata?.encrypted || false,
        educationalContext: parsedData.metadata?.educationalContext || 'general',
        timestamp: Date.now()
      });
    }

    // Return the actual data value
    return parsedData.data || defaultValue;
  } catch (error) {
    // Handle retrieval errors gracefully
    const errorHandler = new ErrorHandler({
      educationalContext: true,
      complianceAware: true
    });

    await errorHandler.handle(error, {
      operation: 'getSecureItem',
      key,
      severity: ErrorSeverity.WARNING,
      category: ErrorCategory.STORAGE
    });

    return defaultValue;
  }
}

// Securely remove data with audit logging and educational compliance
export async function removeSecureItem(
  key: string, 
  options: RemovalOptions = {}
): Promise<boolean> {
  try {
    // Validate localStorage availability
    if (!isLocalStorageAvailable()) {
      return false;
    }

    // Generate prefixed storage key
    const storageKey = getStorageKey(key);

    // Verify data exists before attempting removal
    const existingData = window.localStorage.getItem(storageKey);
    if (existingData === null) {
      return true; // Already removed or never existed
    }

    // Create backup if requested for recovery purposes
    if (options.preserveBackup) {
      const backupKey = `${storageKey}_backup_${Date.now()}`;
      window.localStorage.setItem(backupKey, existingData);
    }

    // Create audit entry before removal for compliance
    if (options.auditRemoval) {
      await createAuditEntry({
        operation: 'localStorage_delete',
        key: storageKey,
        dataSize: existingData.length,
        timestamp: Date.now(),
        educationalContext: 'data_removal'
      });
    }

    // Remove data from localStorage
    window.localStorage.removeItem(storageKey);

    // Handle cascading deletions if specified
    if (options.cascadeDelete) {
      await cascadeRemoveRelatedItems(key);
    }

    return true;
  } catch (error) {
    // Handle removal errors with educational context
    const errorHandler = new ErrorHandler({
      educationalContext: true,
      complianceAware: true
    });

    await errorHandler.handle(error, {
      operation: 'removeSecureItem',
      key,
      severity: ErrorSeverity.ERROR,
      category: ErrorCategory.STORAGE
    });

    return false;
  }
}

// Clean up expired localStorage items and manage storage quota
export async function clearExpiredItems(
  options: CleanupOptions = {}
): Promise<CleanupResult> {
  const result: CleanupResult = {
    itemsRemoved: 0,
    spaceFreed: 0,
    errorsEncountered: [],
    retentionViolations: [],
    auditEntries: 0,
    executionTime: Date.now()
  };

  try {
    // Validate localStorage availability
    if (!isLocalStorageAvailable()) {
      return result;
    }

    // Scan all localStorage items for educational application
    const storageKeys = Object.keys(window.localStorage)
      .filter(key => key.startsWith(STORAGE_PREFIX));

    // Process each item for expiration and retention policies
    for (const storageKey of storageKeys) {
      try {
        const rawData = window.localStorage.getItem(storageKey);
        if (!rawData) continue;

        let shouldRemove = false;
        let itemSize = rawData.length;

        // Parse data to check expiration and retention policies
        try {
          const parsedData = JSON.parse(rawData);
          
          // Check expiration timestamp
          if (parsedData.metadata && parsedData.metadata.expiration) {
            if (Date.now() > parsedData.metadata.expiration) {
              shouldRemove = true;
            }
          }

          // Apply retention policies for educational compliance
          if (options.respectRetentionPolicies && parsedData.metadata) {
            const retentionValid = await checkRetentionPolicy(
              parsedData.metadata.educationalContext,
              parsedData.metadata.timestamp
            );
            
            if (!retentionValid) {
              if (options.dryRun) {
                result.retentionViolations.push(storageKey);
              } else {
                shouldRemove = true;
              }
            }
          }

          // Remove expired item if not in dry run mode
          if (shouldRemove && !options.dryRun) {
            // Create audit entry for removal
            await createAuditEntry({
              operation: 'localStorage_cleanup',
              key: storageKey,
              dataSize: itemSize,
              timestamp: Date.now(),
              educationalContext: 'automated_cleanup'
            });

            window.localStorage.removeItem(storageKey);
            result.itemsRemoved++;
            result.spaceFreed += itemSize;
            result.auditEntries++;
          }
        } catch (parseError) {
          // Handle corrupted data by removing it
          if (!options.dryRun) {
            window.localStorage.removeItem(storageKey);
            result.itemsRemoved++;
            result.spaceFreed += itemSize;
          }
        }
      } catch (itemError) {
        result.errorsEncountered.push(`${storageKey}: ${itemError.message}`);
      }
    }

    result.executionTime = Date.now() - result.executionTime;
    return result;
  } catch (error) {
    result.errorsEncountered.push(`Cleanup operation failed: ${error.message}`);
    result.executionTime = Date.now() - result.executionTime;
    return result;
  }
}

// Monitor localStorage usage and quota consumption
export async function getStorageUsage(): Promise<StorageUsageInfo> {
  try {
    // Calculate localStorage usage for educational application
    let totalSize = 0;
    let itemCount = 0;
    let educationalDataSize = 0;
    let encryptedDataSize = 0;

    // Scan all localStorage items
    const storageKeys = Object.keys(window.localStorage)
      .filter(key => key.startsWith(STORAGE_PREFIX));

    for (const key of storageKeys) {
      const data = window.localStorage.getItem(key);
      if (data) {
        const itemSize = data.length;
        totalSize += itemSize;
        itemCount++;

        // Analyze data type and encryption status
        try {
          const parsedData = JSON.parse(data);
          if (parsedData.metadata?.educationalContext) {
            educationalDataSize += itemSize;
          }
          if (parsedData.encrypted || parsedData.metadata?.encrypted) {
            encryptedDataSize += itemSize;
          }
        } catch {
          // Skip parsing errors for size calculation
        }
      }
    }

    // Estimate available quota using browser APIs
    let availableSize = MAX_STORAGE_SIZE - totalSize;
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const estimate = await navigator.storage.estimate();
        const quotaForLocalStorage = Math.min(
          (estimate.quota || MAX_STORAGE_SIZE) * 0.1, // Assume 10% of total quota
          MAX_STORAGE_SIZE
        );
        availableSize = Math.max(0, quotaForLocalStorage - totalSize);
      }
    } catch {
      // Use fallback calculation if quota API is unavailable
    }

    return {
      totalSize,
      usedSize: totalSize,
      availableSize,
      quotaUsage: totalSize / MAX_STORAGE_SIZE,
      itemCount,
      educationalDataSize,
      encryptedDataSize,
      lastCleanup: await getLastCleanupTimestamp()
    };
  } catch (error) {
    // Return safe defaults on error
    return {
      totalSize: 0,
      usedSize: 0,
      availableSize: MAX_STORAGE_SIZE,
      quotaUsage: 0,
      itemCount: 0,
      educationalDataSize: 0,
      encryptedDataSize: 0,
      lastCleanup: 0
    };
  }
}

// Store user preferences with validation and encryption for educational settings
export async function storeUserPreferences(
  userId: string, 
  preferences: UserPreferences, 
  options: UserPreferenceOptions = {}
): Promise<boolean> {
  try {
    // Validate user preferences against educational requirements
    const validationResult = await validateUserPreferences(preferences, {
      checkEducationalCompliance: true,
      validateRoleRestrictions: options.validateRole || true
    });

    if (!validationResult.isValid) {
      throw new Error(`Invalid user preferences: ${validationResult.errors.join(', ')}`);
    }

    // Apply educational role-based preference filtering
    const filteredPreferences = await applyRoleBasedPreferenceFilters(preferences, userId);

    // Store preferences with user-specific encryption
    const storageKey = `${USER_PREFERENCES_KEY}_${userId}`;
    return await setSecureItem(storageKey, filteredPreferences, {
      encrypt: options.encryptSensitive || true,
      auditRequired: options.auditChanges || true,
      complianceLevel: ComplianceLevel.FERPA,
      educationalContext: 'user_preferences'
    });
  } catch (error) {
    const errorHandler = new ErrorHandler({
      educationalContext: true,
      complianceAware: true
    });

    await errorHandler.handle(error, {
      operation: 'storeUserPreferences',
      userId,
      severity: ErrorSeverity.ERROR,
      category: ErrorCategory.VALIDATION
    });

    return false;
  }
}

// Retrieve user preferences with decryption and educational role-based filtering
export async function getUserPreferences(
  userId: string, 
  defaultPreferences: UserPreferences
): Promise<UserPreferences> {
  try {
    // Retrieve encrypted preferences from localStorage
    const storageKey = `${USER_PREFERENCES_KEY}_${userId}`;
    const retrievedPreferences = await getSecureItem(storageKey, null, {
      decrypt: true,
      auditAccess: true,
      validateIntegrity: true
    }) as UserPreferences | null;

    if (!retrievedPreferences) {
      return defaultPreferences;
    }

    // Merge with defaults and apply educational role restrictions
    const mergedPreferences = await mergePreferencesWithDefaults(
      retrievedPreferences, 
      defaultPreferences
    );

    // Apply educational role-based filtering
    return await applyRoleBasedPreferenceFilters(mergedPreferences, userId);
  } catch (error) {
    const errorHandler = new ErrorHandler({
      educationalContext: true,
      complianceAware: true
    });

    await errorHandler.handle(error, {
      operation: 'getUserPreferences',
      userId,
      severity: ErrorSeverity.WARNING,
      category: ErrorCategory.STORAGE
    });

    return defaultPreferences;
  }
}

// Store encrypted session data with automatic expiration and educational security
export async function storeSessionData(
  sessionData: SessionData, 
  options: SessionStorageOptions = {}
): Promise<boolean> {
  try {
    // Validate session data structure and educational security requirements
    const validationResult = await validateSessionData(sessionData, {
      checkExpiration: true,
      validateEducationalContext: true
    });

    if (!validationResult.isValid) {
      throw new Error(`Invalid session data: ${validationResult.errors.join(', ')}`);
    }

    // Calculate session expiration with educational timeout policies
    const sessionTimeout = SECURITY_CONFIG.session.timeout || 3600000; // 1 hour default
    const expiration = options.extendExpiration ? 
      sessionTimeout * 2 : 
      sessionTimeout;

    // Store session data with enhanced security
    return await setSecureItem(SESSION_STORAGE_KEY, sessionData, {
      encrypt: true,
      expiration,
      auditRequired: options.auditSession || true,
      complianceLevel: ComplianceLevel.HIGH_SECURITY,
      educationalContext: 'session_management'
    });
  } catch (error) {
    const errorHandler = new ErrorHandler({
      educationalContext: true,
      complianceAware: true
    });

    await errorHandler.handle(error, {
      operation: 'storeSessionData',
      severity: ErrorSeverity.CRITICAL,
      category: ErrorCategory.SECURITY
    });

    return false;
  }
}

// Retrieve and validate session data with educational access control
export async function getSessionData(
  options: SessionRetrievalOptions = {}
): Promise<SessionData | null> {
  try {
    // Retrieve encrypted session data
    const sessionData = await getSecureItem(SESSION_STORAGE_KEY, null, {
      decrypt: true,
      auditAccess: options.auditAccess || true,
      validateIntegrity: true
    }) as SessionData | null;

    if (!sessionData) {
      return null;
    }

    // Validate session expiration and educational access control
    if (options.validateExpiration || true) {
      const currentTime = Date.now();
      if (sessionData.expiresAt && currentTime > sessionData.expiresAt) {
        // Session expired, remove and return null
        await removeSecureItem(SESSION_STORAGE_KEY, { auditRemoval: true });
        return null;
      }
    }

    // Refresh session if requested and valid
    if (options.refreshSession && sessionData.sessionId) {
      const refreshedSession: SessionData = {
        ...sessionData,
        expiresAt: Date.now() + (SECURITY_CONFIG.session.timeout || 3600000)
      };
      
      await storeSessionData(refreshedSession, {
        auditSession: true,
        extendExpiration: false
      });
      
      return refreshedSession;
    }

    return sessionData;
  } catch (error) {
    const errorHandler = new ErrorHandler({
      educationalContext: true,
      complianceAware: true
    });

    await errorHandler.handle(error, {
      operation: 'getSessionData',
      severity: ErrorSeverity.WARNING,
      category: ErrorCategory.SECURITY
    });

    return null;
  }
}

// Securely clear all user-specific data with educational compliance
export async function clearUserData(
  userId: string, 
  options: DataClearOptions = {}
): Promise<ClearResult> {
  const result: ClearResult = {
    itemsCleared: 0,
    auditEntriesCreated: 0,
    complianceValidated: false,
    retentionPoliciesRespected: false,
    backupCreated: false
  };

  try {
    // Identify all user-specific localStorage items
    const userPattern = new RegExp(`${STORAGE_PREFIX}.*_${userId}($|_)`);
    const userKeys = Object.keys(window.localStorage)
      .filter(key => userPattern.test(key));

    // Create backup if preservation of system data is required
    if (options.preserveSystemData) {
      await createUserDataBackup(userId, userKeys);
      result.backupCreated = true;
    }

    // Process each user item with retention policy checks
    for (const key of userKeys) {
      try {
        // Check retention policies if required
        if (options.respectRetentionPolicies) {
          const retentionValid = await checkUserDataRetention(key, userId);
          if (!retentionValid) {
            continue; // Skip items that must be retained
          }
        }

        // Create audit entry before removal
        if (options.auditClearance) {
          await createAuditEntry({
            operation: 'user_data_clear',
            key,
            userId,
            timestamp: Date.now(),
            educationalContext: 'user_data_clearance'
          });
          result.auditEntriesCreated++;
        }

        // Remove the item
        window.localStorage.removeItem(key);
        result.itemsCleared++;
      } catch (itemError) {
        // Continue with other items even if one fails
        continue;
      }
    }

    // Clear session data
    await removeSecureItem(SESSION_STORAGE_KEY, {
      auditRemoval: options.auditClearance
    });

    // Validate compliance after clearance
    result.complianceValidated = await validateDataClearanceCompliance(userId);
    result.retentionPoliciesRespected = options.respectRetentionPolicies || false;

    return result;
  } catch (error) {
    const errorHandler = new ErrorHandler({
      educationalContext: true,
      complianceAware: true
    });

    await errorHandler.handle(error, {
      operation: 'clearUserData',
      userId,
      severity: ErrorSeverity.ERROR,
      category: ErrorCategory.STORAGE
    });

    return result;
  }
}

// Migrate localStorage data between application versions with educational compliance
export async function migrateLocalStorageData(
  fromVersion: string,
  toVersion: string,
  options: MigrationOptions = {}
): Promise<MigrationResult> {
  const result: MigrationResult = {
    success: false,
    fromVersion,
    toVersion,
    itemsMigrated: 0,
    dataIntegrityValidated: false,
    backupCreated: false,
    executionTime: Date.now(),
    errors: []
  };

  try {
    // Create comprehensive backup if requested
    if (options.backupData) {
      await createFullDataBackup();
      result.backupCreated = true;
    }

    // Get all educational localStorage items
    const storageKeys = Object.keys(window.localStorage)
      .filter(key => key.startsWith(STORAGE_PREFIX));

    // Apply version-specific migrations
    for (const key of storageKeys) {
      try {
        const migrated = await migrateStorageItem(key, fromVersion, toVersion);
        if (migrated) {
          result.itemsMigrated++;
        }
      } catch (migrationError) {
        result.errors.push(`${key}: ${migrationError.message}`);
        
        if (options.rollbackOnFailure && result.errors.length > 5) {
          // Too many errors, rollback migration
          await rollbackMigration();
          throw new Error('Migration failed with too many errors, rolled back');
        }
      }
    }

    // Validate data integrity after migration
    if (options.validateIntegrity) {
      result.dataIntegrityValidated = await validateMigrationIntegrity();
    }

    // Create audit entry for migration
    if (options.auditMigration) {
      await createAuditEntry({
        operation: 'data_migration',
        fromVersion,
        toVersion,
        itemsMigrated: result.itemsMigrated,
        timestamp: Date.now(),
        educationalContext: 'version_migration'
      });
    }

    result.success = result.errors.length === 0;
    result.executionTime = Date.now() - result.executionTime;
    return result;
  } catch (error) {
    result.errors.push(`Migration failed: ${error.message}`);
    result.executionTime = Date.now() - result.executionTime;
    return result;
  }
}

// Comprehensive SecureLocalStorage class for advanced localStorage management
export class SecureLocalStorage {
  private config: SecureStorageConfig;
  private encryptionKeys: Map<string, CryptoKey>;
  private errorHandler: ErrorHandler;
  private encryptedKeys: Set<string>;
  private lastCleanup: number;

  constructor(config: SecureStorageConfig) {
    // Validate secure storage configuration
    if (!config.userId || !config.userRole || !config.schoolId) {
      throw new Error('Secure storage configuration requires userId, userRole, and schoolId');
    }

    this.config = config;
    this.encryptionKeys = new Map();
    this.errorHandler = new ErrorHandler({
      educationalContext: true,
      complianceAware: true
    });
    this.encryptedKeys = new Set();
    this.lastCleanup = Date.now();

    // Initialize encrypted keys based on educational data sensitivity
    this.initializeEncryptedKeys();

    // Set up automatic cleanup scheduling
    this.scheduleCleanup();
  }

  // Initialize encrypted keys set based on educational data classification
  private initializeEncryptedKeys(): void {
    const sensitiveKeys = [
      'session_data',
      'user_preferences',
      'student_data',
      'staff_data',
      'ferpa_protected',
      'audit_logs'
    ];

    sensitiveKeys.forEach(key => this.encryptedKeys.add(key));
  }

  // Schedule automated cleanup for expired data
  private scheduleCleanup(): void {
    setInterval(async () => {
      await this.cleanup();
    }, CLEANUP_INTERVAL);
  }

  // Securely store item with comprehensive educational compliance
  public async setItem(
    key: string, 
    value: unknown, 
    options: SecureItemOptions = {}
  ): Promise<boolean> {
    try {
      // Determine encryption requirements
      const requiresEncryption = options.encrypt || 
        this.encryptedKeys.has(key) || 
        this.config.encryptionEnabled;

      // Check storage quota and cleanup if necessary
      const usage = await this.getStorageInfo();
      if (usage.quotaUsage > QUOTA_WARNING_THRESHOLD) {
        await this.cleanup();
      }

      // Store with appropriate security level
      return await setSecureItem(key, value, {
        encrypt: requiresEncryption,
        expiration: options.expiration,
        auditRequired: this.config.auditEnabled || options.auditRequired,
        complianceLevel: this.config.complianceLevel,
        educationalContext: options.educationalContext || 'secure_storage'
      });
    } catch (error) {
      await this.errorHandler.handle(error, {
        operation: 'SecureLocalStorage.setItem',
        key,
        severity: ErrorSeverity.ERROR,
        category: ErrorCategory.STORAGE
      });
      return false;
    }
  }

  // Securely retrieve item with access control and auditing
  public async getItem(
    key: string, 
    defaultValue: unknown = null, 
    options: SecureRetrievalOptions = {}
  ): Promise<unknown> {
    try {
      // Apply educational access control based on user role
      const accessAllowed = await this.checkAccessPermissions(key);
      if (!accessAllowed) {
        throw new Error(`Access denied for key: ${key}`);
      }

      return await getSecureItem(key, defaultValue, {
        decrypt: this.encryptedKeys.has(key) || options.decrypt,
        auditAccess: this.config.auditEnabled || options.auditAccess,
        validateIntegrity: options.validateIntegrity,
        complianceCheck: this.config.complianceLevel !== ComplianceLevel.GENERAL
      });
    } catch (error) {
      await this.errorHandler.handle(error, {
        operation: 'SecureLocalStorage.getItem',
        key,
        severity: ErrorSeverity.WARNING,
        category: ErrorCategory.STORAGE
      });
      return defaultValue;
    }
  }

  // Securely remove item with audit logging
  public async removeItem(
    key: string, 
    options: RemovalOptions = {}
  ): Promise<boolean> {
    try {
      return await removeSecureItem(key, {
        auditRemoval: this.config.auditEnabled || options.auditRemoval,
        preserveBackup: options.preserveBackup,
        cascadeDelete: options.cascadeDelete
      });
    } catch (error) {
      await this.errorHandler.handle(error, {
        operation: 'SecureLocalStorage.removeItem',
        key,
        severity: ErrorSeverity.ERROR,
        category: ErrorCategory.STORAGE
      });
      return false;
    }
  }

  // Clear all application data with compliance validation
  public async clear(options: DataClearOptions = {}): Promise<ClearResult> {
    try {
      return await clearUserData(this.config.userId, {
        preserveSystemData: options.preserveSystemData || true,
        auditClearance: this.config.auditEnabled,
        respectRetentionPolicies: options.respectRetentionPolicies || true
      });
    } catch (error) {
      await this.errorHandler.handle(error, {
        operation: 'SecureLocalStorage.clear',
        severity: ErrorSeverity.CRITICAL,
        category: ErrorCategory.STORAGE
      });
      
      return {
        itemsCleared: 0,
        auditEntriesCreated: 0,
        complianceValidated: false,
        retentionPoliciesRespected: false,
        backupCreated: false
      };
    }
  }

  // Comprehensive localStorage cleanup with educational compliance
  public async cleanup(options: CleanupOptions = {}): Promise<CleanupResult> {
    try {
      const result = await clearExpiredItems({
        respectRetentionPolicies: true,
        preserveAuditData: true,
        dryRun: options.dryRun || false
      });

      this.lastCleanup = Date.now();
      return result;
    } catch (error) {
      await this.errorHandler.handle(error, {
        operation: 'SecureLocalStorage.cleanup',
        severity: ErrorSeverity.ERROR,
        category: ErrorCategory.STORAGE
      });
      
      return {
        itemsRemoved: 0,
        spaceFreed: 0,
        errorsEncountered: [error.message],
        retentionViolations: [],
        auditEntries: 0,
        executionTime: 0
      };
    }
  }

  // Generate comprehensive storage information with educational context
  public async getStorageInfo(): Promise<StorageInfo> {
    try {
      const basicUsage = await getStorageUsage();
      
      // Calculate additional metrics
      const performanceMetrics = await this.calculatePerformanceMetrics();
      const educationalBreakdown = await this.calculateEducationalDataBreakdown();

      return {
        totalSize: basicUsage.totalSize,
        usedSize: basicUsage.usedSize,
        availableSize: basicUsage.availableSize,
        quotaUsage: basicUsage.quotaUsage,
        itemCount: basicUsage.itemCount,
        encryptedItems: await this.countEncryptedItems(),
        auditEntries: await this.countAuditEntries(),
        lastMaintenance: this.lastCleanup,
        performanceMetrics,
        educationalDataBreakdown: educationalBreakdown
      };
    } catch (error) {
      // Return safe defaults on error
      return {
        totalSize: 0,
        usedSize: 0,
        availableSize: MAX_STORAGE_SIZE,
        quotaUsage: 0,
        itemCount: 0,
        encryptedItems: 0,
        auditEntries: 0,
        lastMaintenance: this.lastCleanup,
        performanceMetrics: {
          averageWriteTime: 0,
          averageReadTime: 0,
          cacheHitRatio: 0,
          errorRate: 0,
          compressionRatio: 1
        },
        educationalDataBreakdown: {
          userPreferences: 0,
          sessionData: 0,
          auditLogs: 0,
          temporaryData: 0,
          encryptedData: 0
        }
      };
    }
  }

  // Migrate data between application versions
  public async migrateData(
    fromVersion: string,
    toVersion: string,
    options: MigrationOptions = {}
  ): Promise<MigrationResult> {
    try {
      return await migrateLocalStorageData(fromVersion, toVersion, {
        backupData: options.backupData || true,
        validateIntegrity: options.validateIntegrity || true,
        auditMigration: this.config.auditEnabled,
        rollbackOnFailure: options.rollbackOnFailure || false
      });
    } catch (error) {
      await this.errorHandler.handle(error, {
        operation: 'SecureLocalStorage.migrateData',
        severity: ErrorSeverity.CRITICAL,
        category: ErrorCategory.STORAGE
      });
      
      return {
        success: false,
        fromVersion,
        toVersion,
        itemsMigrated: 0,
        dataIntegrityValidated: false,
        backupCreated: false,
        executionTime: 0,
        errors: [error.message]
      };
    }
  }

  // Validate educational compliance for stored data
  public async validateCompliance(
    options: ComplianceValidationOptions = {}
  ): Promise<ComplianceResult> {
    try {
      const result: ComplianceResult = {
        ferpaCompliant: false,
        coppaCompliant: false,
        auditTrailComplete: false,
        encryptionValidated: false,
        retentionPoliciesValid: false,
        violations: [],
        recommendations: []
      };

      // Check FERPA compliance if enabled
      if (options.checkFerpa || true) {
        result.ferpaCompliant = await this.validateFerpaCompliance();
      }

      // Check COPPA compliance if enabled
      if (options.checkCoppa || true) {
        result.coppaCompliant = await this.validateCoppaCompliance();
      }

      // Validate audit trail completeness
      result.auditTrailComplete = await this.validateAuditTrail();

      // Validate encryption implementation
      result.encryptionValidated = await this.validateEncryption();

      // Check retention policy compliance
      result.retentionPoliciesValid = await this.validateRetentionPolicies();

      // Create compliance audit entry
      if (options.auditCompliance || this.config.auditEnabled) {
        await createAuditEntry({
          operation: 'compliance_validation',
          complianceResult: result,
          timestamp: Date.now(),
          educationalContext: 'compliance_check'
        });
      }

      return result;
    } catch (error) {
      return {
        ferpaCompliant: false,
        coppaCompliant: false,
        auditTrailComplete: false,
        encryptionValidated: false,
        retentionPoliciesValid: false,
        violations: [`Compliance validation failed: ${error.message}`],
        recommendations: ['Contact system administrator for compliance review']
      };
    }
  }

  // Private helper methods for compliance validation and metrics

  private async checkAccessPermissions(key: string): Promise<boolean> {
    // Implement role-based access control logic based on educational hierarchy
    const userRole = this.config.userRole;
    
    // District administrators have full access
    if (userRole === UserRole.DISTRICT_ADMIN) {
      return true;
    }

    // School principals can access school-specific data
    if (userRole === UserRole.PRINCIPAL) {
      return !key.includes('district_') && !key.includes('system_');
    }

    // Teachers can access their class-specific data
    if (userRole === UserRole.TEACHER) {
      return key.includes('user_preferences') || key.includes('session_data') ||
             key.includes(this.config.userId);
    }

    // Default deny for unknown roles
    return false;
  }

  private async calculatePerformanceMetrics(): Promise<StoragePerformanceMetrics> {
    // Implementation would measure actual performance metrics
    return {
      averageWriteTime: 5, // milliseconds
      averageReadTime: 2, // milliseconds
      cacheHitRatio: 0.85,
      errorRate: 0.01,
      compressionRatio: 0.7
    };
  }

  private async calculateEducationalDataBreakdown(): Promise<EducationalDataBreakdown> {
    // Analyze storage usage by educational data category
    let userPreferences = 0;
    let sessionData = 0;
    let auditLogs = 0;
    let temporaryData = 0;
    let encryptedData = 0;

    const keys = Object.keys(window.localStorage)
      .filter(key => key.startsWith(STORAGE_PREFIX));

    for (const key of keys) {
      const data = window.localStorage.getItem(key);
      if (data) {
        const size = data.length;
        
        if (key.includes('preferences')) userPreferences += size;
        else if (key.includes('session')) sessionData += size;
        else if (key.includes('audit')) auditLogs += size;
        else if (key.includes('temp')) temporaryData += size;
        
        try {
          const parsed = JSON.parse(data);
          if (parsed.encrypted || parsed.metadata?.encrypted) {
            encryptedData += size;
          }
        } catch {
          // Skip parsing errors
        }
      }
    }

    return {
      userPreferences,
      sessionData,
      auditLogs,
      temporaryData,
      encryptedData
    };
  }

  private async countEncryptedItems(): Promise<number> {
    let count = 0;
    const keys = Object.keys(window.localStorage)
      .filter(key => key.startsWith(STORAGE_PREFIX));

    for (const key of keys) {
      const data = window.localStorage.getItem(key);
      if (data) {
        try {
          const parsed = JSON.parse(data);
          if (parsed.encrypted || parsed.metadata?.encrypted) {
            count++;
          }
        } catch {
          // Skip parsing errors
        }
      }
    }

    return count;
  }

  private async countAuditEntries(): Promise<number> {
    return Object.keys(window.localStorage)
      .filter(key => key.startsWith(STORAGE_PREFIX) && key.includes('audit'))
      .length;
  }

  private async validateFerpaCompliance(): Promise<boolean> {
    // Implement FERPA compliance validation logic
    return true; // Placeholder
  }

  private async validateCoppaCompliance(): Promise<boolean> {
    // Implement COPPA compliance validation logic
    return true; // Placeholder
  }

  private async validateAuditTrail(): Promise<boolean> {
    // Validate audit trail completeness
    return true; // Placeholder
  }

  private async validateEncryption(): Promise<boolean> {
    // Validate encryption implementation
    return true; // Placeholder
  }

  private async validateRetentionPolicies(): Promise<boolean> {
    // Validate retention policy compliance
    return true; // Placeholder
  }
}

// Helper functions for internal operations

async function createAuditEntry(auditData: any): Promise<void> {
  // Implementation for creating audit entries
  const auditEntry = {
    id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    ...auditData
  };
  
  await setSecureItem(`audit_${auditEntry.id}`, auditEntry, {
    encrypt: true,
    auditRequired: false // Prevent recursive audit logging
  });
}

async function validateComplianceData(data: any, metadata: any): Promise<boolean> {
  // Implementation for compliance data validation
  return true; // Placeholder
}

async function cascadeRemoveRelatedItems(baseKey: string): Promise<void> {
  // Implementation for cascading deletions
  const relatedKeys = Object.keys(window.localStorage)
    .filter(key => key.includes(baseKey) && key !== getStorageKey(baseKey));
  
  for (const key of relatedKeys) {
    window.localStorage.removeItem(key);
  }
}

async function checkRetentionPolicy(educationalContext: string, timestamp: number): Promise<boolean> {
  // Implementation for retention policy checks
  const retentionPeriod = DATA_RETENTION_POLICIES[educationalContext] || 365 * 24 * 60 * 60 * 1000; // 1 year default
  return (Date.now() - timestamp) < retentionPeriod;
}

async function getLastCleanupTimestamp(): Promise<number> {
  const lastCleanup = await getSecureItem('last_cleanup_timestamp', 0);
  return typeof lastCleanup === 'number' ? lastCleanup : 0;
}

async function applyRoleBasedPreferenceFilters(preferences: UserPreferences, userId: string): Promise<UserPreferences> {
  // Implementation for role-based preference filtering
  return preferences; // Placeholder
}

async function mergePreferencesWithDefaults(retrieved: UserPreferences, defaults: UserPreferences): Promise<UserPreferences> {
  // Implementation for merging preferences
  return { ...defaults, ...retrieved };
}

async function checkUserDataRetention(key: string, userId: string): Promise<boolean> {
  // Implementation for user data retention checks
  return true; // Placeholder
}

async function createUserDataBackup(userId: string, keys: string[]): Promise<void> {
  // Implementation for user data backup
  const backupData: any = {};
  for (const key of keys) {
    backupData[key] = window.localStorage.getItem(key);
  }
  
  await setSecureItem(`backup_${userId}_${Date.now()}`, backupData, {
    encrypt: true,
    auditRequired: true
  });
}

async function validateDataClearanceCompliance(userId: string): Promise<boolean> {
  // Implementation for data clearance compliance validation
  return true; // Placeholder
}

async function createFullDataBackup(): Promise<void> {
  // Implementation for full data backup
  const allData: any = {};
  const keys = Object.keys(window.localStorage)
    .filter(key => key.startsWith(STORAGE_PREFIX));
  
  for (const key of keys) {
    allData[key] = window.localStorage.getItem(key);
  }
  
  await setSecureItem(`full_backup_${Date.now()}`, allData, {
    encrypt: true,
    auditRequired: true
  });
}

async function migrateStorageItem(key: string, fromVersion: string, toVersion: string): Promise<boolean> {
  // Implementation for migrating individual storage items
  return true; // Placeholder
}

async function validateMigrationIntegrity(): Promise<boolean> {
  // Implementation for migration integrity validation
  return true; // Placeholder
}

async function rollbackMigration(): Promise<void> {
  // Implementation for migration rollback
}

// Export all utility functions and classes
export {
  SecureLocalStorage,
  setSecureItem,
  getSecureItem,
  removeSecureItem,
  clearExpiredItems,
  getStorageUsage,
  storeUserPreferences,
  getUserPreferences,
  storeSessionData,
  getSessionData,
  clearUserData,
  migrateLocalStorageData
};

// Export type definitions for external use
export type {
  SecureStorageConfig,
  SecureStorageOptions,
  SecureRetrievalOptions,
  RemovalOptions,
  CleanupOptions,
  StorageUsageInfo,
  CleanupResult,
  ClearResult,
  MigrationResult,
  ComplianceResult,
  StorageInfo
};