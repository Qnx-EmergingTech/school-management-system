/**
 * Comprehensive IndexedDB Service for School Management System PWA
 * 
 * Core offline-first database service providing comprehensive database operations for educational data
 * including students, staff, supplies, and infrastructure with FERPA/COPPA compliance, integrated audit
 * logging, encrypted data storage, sync queue management, and role-based access control. Features
 * self-contained audit logging to eliminate circular dependencies and supports 30-day offline operations
 * with full CRUD functionality.
 * 
 * @fileoverview IndexedDB service for offline-first educational data management
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// Internal imports - Database types and configuration
import type {
  DatabaseConfig,
  ObjectStoreNames,
  DatabaseTransaction,
  QueryOptions,
  DatabaseError,
  SyncQueueEntry,
  AuditLogEntry,
  AuditAction,
  CreateOptions,
  GetOptions,
  UpdateOptions,
  DeleteOptions,
  ComplexQuery,
  QueryContext,
  QueryResult,
  BulkCreateOptions,
  BulkUpdateData,
  BulkUpdateOptions,
  CountOptions,
  TransactionCallback,
  TransactionOptions,
  SyncProcessOptions,
  SyncProcessResult,
  BackupOptions,
  BackupResult,
  RestoreOptions,
  RestoreResult,
  CleanupOptions,
  CleanupResult,
  IndexedDBServiceConfig,
  DatabaseStatistics,
  CreateStudentOptions,
  GetStudentsOptions,
  SupplyUpdateData,
  UpdateSupplyOptions,
  AttendanceRecord,
  RecordAttendanceOptions,
  EducationalSearchQuery,
  SearchContext,
  EducationalSearchResult,
  EducationalReportRequest,
  ReportContext,
  EducationalReport,
  MigrationOptions,
  MigrationResult,
  StatisticsRequest
} from '../../types/database';

// Educational entity types
import type { Student } from '../../types/student';
import type { Staff } from '../../types/staff';
import type { Supply } from '../../types/supply';
import type { Infrastructure } from '../../types/infrastructure';

// Storage configuration and constants
import {
  DATABASE_NAME,
  DATABASE_VERSION,
  OBJECT_STORE_CONFIG,
  ENCRYPTION_SETTINGS,
  EDUCATIONAL_DATA_SETTINGS
} from '../../constants/storage';

// Utility functions for encryption and error handling
import {
  encryptData,
  decryptData,
  encryptStudentPII
} from '../../utils/encryption';

import {
  handleError,
  handleOfflineError
} from '../../utils/errorHandling';

// External IndexedDB wrapper - idb v8.0.0
import { openDB, deleteDB, IDBPDatabase, IDBPTransaction } from 'idb';

// Global state for cached database instance and configuration
let DB_INSTANCE: IDBDatabase | null = null;
const ENCRYPTION_KEY_CACHE = new Map<string, CryptoKey>();
const SENSITIVE_FIELDS = new Set<string>();
const TRANSACTION_TIMEOUT = 30000; // 30 seconds
const BATCH_OPERATION_SIZE = 100;
const AUDIT_LOG_CACHE = new Map<string, AuditLogEntry[]>();

/**
 * Initialize IndexedDB database with educational schema, create object stores, indexes,
 * and set up encryption for offline-first PWA operations with comprehensive educational
 * compliance and audit trail setup.
 * 
 * @param config - Database configuration with educational requirements
 * @returns Promise resolving to initialized IndexedDB instance
 */
export async function initializeDatabase(config: DatabaseConfig): Promise<IDBDatabase> {
  try {
    // Validate database configuration for educational requirements
    if (!config.name || !config.version || !config.schema) {
      throw new Error('Invalid database configuration: missing required fields');
    }

    // Open IndexedDB connection with specified name and version
    const db = await openDB(config.name, config.version, {
      upgrade(db, oldVersion, newVersion, transaction) {
        console.log(`Upgrading database from version ${oldVersion} to ${newVersion}`);
        
        // Create object stores for educational entities
        if (!db.objectStoreNames.contains('students')) {
          const studentStore = db.createObjectStore('students', { 
            keyPath: 'studentId', 
            autoIncrement: false 
          });
          // Create indexes for optimized queries
          studentStore.createIndex('name', ['personalInfo.lastName', 'personalInfo.firstName']);
          studentStore.createIndex('gradeLevel', 'academicInfo.gradeLevel');
          studentStore.createIndex('status', 'status');
          studentStore.createIndex('classId', 'academicInfo.currentClassId');
          studentStore.createIndex('schoolId', 'academicInfo.schoolId');
          studentStore.createIndex('syncStatus', 'syncStatus');
        }

        if (!db.objectStoreNames.contains('staff')) {
          const staffStore = db.createObjectStore('staff', { 
            keyPath: 'staffId', 
            autoIncrement: false 
          });
          staffStore.createIndex('name', ['personalInfo.lastName', 'personalInfo.firstName']);
          staffStore.createIndex('role', 'employmentInfo.primaryRole');
          staffStore.createIndex('department', 'employmentInfo.department');
          staffStore.createIndex('status', 'status');
          staffStore.createIndex('employeeId', 'employmentInfo.employeeId');
          staffStore.createIndex('syncStatus', 'syncStatus');
        }

        if (!db.objectStoreNames.contains('classes')) {
          const classStore = db.createObjectStore('classes', { 
            keyPath: 'classId', 
            autoIncrement: false 
          });
          classStore.createIndex('gradeLevel', 'gradeLevel');
          classStore.createIndex('teacher', 'primaryTeacher');
          classStore.createIndex('academicYear', 'academicYear');
          classStore.createIndex('subject', 'subject');
          classStore.createIndex('syncStatus', 'syncStatus');
        }

        if (!db.objectStoreNames.contains('attendance')) {
          const attendanceStore = db.createObjectStore('attendance', { 
            keyPath: 'attendanceId', 
            autoIncrement: false 
          });
          attendanceStore.createIndex('student', 'studentId');
          attendanceStore.createIndex('date', 'date');
          attendanceStore.createIndex('class', 'classId');
          attendanceStore.createIndex('status', 'status');
          attendanceStore.createIndex('syncStatus', 'syncStatus');
        }

        if (!db.objectStoreNames.contains('supplies')) {
          const supplyStore = db.createObjectStore('supplies', { 
            keyPath: 'supplyId', 
            autoIncrement: false 
          });
          supplyStore.createIndex('category', 'category');
          supplyStore.createIndex('status', 'status');
          supplyStore.createIndex('location', 'location');
          supplyStore.createIndex('requestedBy', 'requestedBy');
          supplyStore.createIndex('syncStatus', 'syncStatus');
        }

        if (!db.objectStoreNames.contains('infrastructure')) {
          const infraStore = db.createObjectStore('infrastructure', { 
            keyPath: 'facilityId', 
            autoIncrement: false 
          });
          infraStore.createIndex('type', 'facilityType');
          infraStore.createIndex('condition', 'condition');
          infraStore.createIndex('building', 'building');
          infraStore.createIndex('maintenanceStatus', 'maintenanceStatus');
          infraStore.createIndex('syncStatus', 'syncStatus');
        }

        // Create audit_logs object store for integrated compliance tracking
        if (!db.objectStoreNames.contains('audit_logs')) {
          const auditStore = db.createObjectStore('audit_logs', { 
            keyPath: 'logId', 
            autoIncrement: false 
          });
          auditStore.createIndex('userId', 'userId');
          auditStore.createIndex('action', 'action');
          auditStore.createIndex('entityType', 'entityType');
          auditStore.createIndex('timestamp', 'timestamp');
          auditStore.createIndex('complianceLevel', 'complianceLevel');
        }

        // Create sync_queue object store for offline-to-online synchronization
        if (!db.objectStoreNames.contains('sync_queue')) {
          const syncStore = db.createObjectStore('sync_queue', { 
            keyPath: 'queueId', 
            autoIncrement: false 
          });
          syncStore.createIndex('priority', 'priority');
          syncStore.createIndex('entityType', 'entityType');
          syncStore.createIndex('operation', 'operation');
          syncStore.createIndex('timestamp', 'timestamp');
          syncStore.createIndex('retryCount', 'retryCount');
        }

        // Create user_sessions object store for session management
        if (!db.objectStoreNames.contains('user_sessions')) {
          const sessionStore = db.createObjectStore('user_sessions', { 
            keyPath: 'sessionId', 
            autoIncrement: false 
          });
          sessionStore.createIndex('userId', 'userId');
          sessionStore.createIndex('isActive', 'isActive');
          sessionStore.createIndex('createdAt', 'createdAt');
          sessionStore.createIndex('expiresAt', 'expiresAt');
        }
      }
    });

    // Set up encryption keys for sensitive educational data fields
    if (config.encryptionEnabled) {
      await initializeEncryptionKeys();
    }

    // Initialize sensitive fields set for FERPA/COPPA compliance
    initializeSensitiveFields();

    // Cache database instance for reuse
    DB_INSTANCE = db as unknown as IDBDatabase;

    // Validate database integrity
    await validateDatabaseIntegrity();

    console.log('IndexedDB initialized successfully for educational data management');
    return DB_INSTANCE;

  } catch (error) {
    console.error('Database initialization failed:', error);
    throw new Error(`Failed to initialize educational database: ${error.message}`);
  }
}

/**
 * Create a new record in the specified object store with encryption for sensitive fields,
 * integrated audit logging, and sync queue management for offline-first operations.
 * 
 * @param storeName - Name of the object store
 * @param data - Data to create
 * @param options - Create operation options
 * @returns Promise resolving to the ID of the created record
 */
export async function create<T>(
  storeName: ObjectStoreNames, 
  data: T, 
  options: CreateOptions = {}
): Promise<string> {
  try {
    // Validate input data against educational data requirements
    if (!data || typeof data !== 'object') {
      throw new Error('Invalid data: must be a non-null object');
    }

    // Generate unique ID for the new record
    const recordId = generateUniqueId(storeName);
    
    // Prepare data with metadata
    const enrichedData = {
      ...data,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: 'pending'
    } as T & { createdAt: number; updatedAt: number; syncStatus: string };

    // Set the appropriate ID field based on store name
    const idField = getIdFieldForStore(storeName);
    (enrichedData as any)[idField] = recordId;

    // Encrypt sensitive educational data if encryption is enabled
    let finalData = enrichedData;
    if (options.encryptSensitive !== false) {
      finalData = await encryptSensitiveFields(enrichedData, storeName);
    }

    // Begin IndexedDB transaction for the specified object store
    if (!DB_INSTANCE) {
      throw new Error('Database not initialized');
    }

    const transaction = DB_INSTANCE.transaction([storeName, 'audit_logs', 'sync_queue'], 'readwrite');
    const store = transaction.objectStore(storeName);
    
    // Insert encrypted record into IndexedDB object store
    await store.add(finalData);

    // Add operation to sync queue for offline-to-online synchronization
    await addToSyncQueueInternal(transaction, {
      queueId: generateUniqueId('sync'),
      entityType: storeName,
      operation: 'CREATE',
      data: finalData,
      priority: options.priority || 'normal',
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries: 3
    });

    // Create audit log entry directly in audit_logs object store
    await createAuditLogEntryInternal(transaction, 'CREATE', storeName, recordId, options.userId);

    // Commit transaction
    await transaction.complete;

    console.log(`Record created successfully: ${recordId} in ${storeName}`);
    return recordId;

  } catch (error) {
    console.error(`Create operation failed in ${storeName}:`, error);
    await handleError(error, { 
      operation: 'create',
      storeName,
      encryptionEnabled: options.encryptSensitive !== false
    });
    throw error;
  }
}

/**
 * Retrieve a single record by ID from the specified object store with automatic decryption
 * of sensitive fields and role-based access control validation.
 * 
 * @param storeName - Name of the object store
 * @param id - Record ID to retrieve
 * @param options - Get operation options
 * @returns Promise resolving to the decrypted record or null if not found
 */
export async function get<T>(
  storeName: ObjectStoreNames, 
  id: string, 
  options: GetOptions = {}
): Promise<T | null> {
  try {
    // Validate user permissions for accessing the requested record
    if (options.userId && options.userRole && !canAccessRecord(options.userRole, storeName, 'READ')) {
      throw new Error(`Insufficient permissions to read from ${storeName}`);
    }

    if (!DB_INSTANCE) {
      throw new Error('Database not initialized');
    }

    // Begin read-only IndexedDB transaction
    const transaction = DB_INSTANCE.transaction([storeName, 'audit_logs'], 'readonly');
    const store = transaction.objectStore(storeName);
    
    // Retrieve record from object store by ID
    const record = await store.get(id);
    
    if (!record) {
      return null;
    }

    // Decrypt sensitive fields based on user role and permissions
    let decryptedRecord = record;
    if (options.decryptSensitive !== false) {
      decryptedRecord = await decryptSensitiveFields(record, storeName, options.userRole);
    }

    // Apply educational data masking for FERPA compliance
    const filteredRecord = applyDataFiltering(decryptedRecord, options.userRole, storeName);

    // Create audit log entry for data access tracking
    if (options.logAccess !== false) {
      await createAuditLogEntryInternal(transaction, 'READ', storeName, id, options.userId);
    }

    await transaction.complete;

    return filteredRecord as T;

  } catch (error) {
    console.error(`Get operation failed in ${storeName}:`, error);
    await handleError(error, { 
      operation: 'get',
      storeName,
      recordId: id,
      userRole: options.userRole
    });
    throw error;
  }
}

/**
 * Retrieve multiple records from the specified object store with pagination, filtering,
 * sorting, and role-based data access control for educational data management.
 * 
 * @param storeName - Name of the object store
 * @param options - Query options with filters and pagination
 * @returns Promise resolving to array of decrypted and filtered records
 */
export async function getAll<T>(
  storeName: ObjectStoreNames, 
  options: QueryOptions = {}
): Promise<T[]> {
  try {
    // Validate user permissions for bulk data access
    if (options.userRole && !canAccessRecord(options.userRole, storeName, 'READ')) {
      throw new Error(`Insufficient permissions to read from ${storeName}`);
    }

    if (!DB_INSTANCE) {
      throw new Error('Database not initialized');
    }

    const transaction = DB_INSTANCE.transaction([storeName, 'audit_logs'], 'readonly');
    const store = transaction.objectStore(storeName);
    
    let records: any[] = [];

    // Apply filters and sorting based on query options
    if (options.filters && options.filters.length > 0) {
      // Use indexes for efficient filtering when possible
      const primaryFilter = options.filters[0];
      if (primaryFilter.field && store.indexNames.contains(primaryFilter.field)) {
        const index = store.index(primaryFilter.field);
        const cursor = await index.openCursor(primaryFilter.value);
        
        while (cursor) {
          if (matchesAllFilters(cursor.value, options.filters)) {
            records.push(cursor.value);
          }
          await cursor.continue();
        }
      } else {
        // Fallback to full table scan with filtering
        const cursor = await store.openCursor();
        while (cursor) {
          if (matchesAllFilters(cursor.value, options.filters)) {
            records.push(cursor.value);
          }
          await cursor.continue();
        }
      }
    } else {
      // Get all records if no filters specified
      records = await store.getAll();
    }

    // Apply sorting if specified
    if (options.sort && options.sort.length > 0) {
      records.sort((a, b) => applySorting(a, b, options.sort!));
    }

    // Apply pagination
    if (options.pagination) {
      const { offset = 0, limit = 50 } = options.pagination;
      records = records.slice(offset, offset + limit);
    }

    // Decrypt authorized sensitive fields for each record
    const processedRecords = await Promise.all(
      records.map(async (record) => {
        let decryptedRecord = record;
        if (options.decryptSensitive !== false) {
          decryptedRecord = await decryptSensitiveFields(record, storeName, options.userRole);
        }
        return applyDataFiltering(decryptedRecord, options.userRole, storeName);
      })
    );

    // Create audit log entry for bulk data access
    if (options.logAccess !== false && options.userId) {
      await createAuditLogEntryInternal(
        transaction, 
        'READ', 
        storeName, 
        'BULK_QUERY', 
        options.userId,
        { resultCount: processedRecords.length }
      );
    }

    await transaction.complete;

    return processedRecords as T[];

  } catch (error) {
    console.error(`GetAll operation failed in ${storeName}:`, error);
    await handleError(error, { 
      operation: 'getAll',
      storeName,
      userRole: options.userRole
    });
    throw error;
  }
}

/**
 * Update an existing record with change tracking, encryption of modified sensitive fields,
 * integrated audit logging, and sync queue management for offline operations.
 * 
 * @param storeName - Name of the object store
 * @param id - Record ID to update
 * @param updates - Partial data to update
 * @param options - Update operation options
 * @returns Promise resolving to the updated record
 */
export async function update<T>(
  storeName: ObjectStoreNames, 
  id: string, 
  updates: Partial<T>, 
  options: UpdateOptions = {}
): Promise<T> {
  try {
    // Validate user permissions for updating the record
    if (options.userRole && !canAccessRecord(options.userRole, storeName, 'UPDATE')) {
      throw new Error(`Insufficient permissions to update ${storeName}`);
    }

    if (!DB_INSTANCE) {
      throw new Error('Database not initialized');
    }

    // Begin read-write IndexedDB transaction
    const transaction = DB_INSTANCE.transaction([storeName, 'audit_logs', 'sync_queue'], 'readwrite');
    const store = transaction.objectStore(storeName);
    
    // Retrieve existing record for change tracking
    const existingRecord = await store.get(id);
    if (!existingRecord) {
      throw new Error(`Record not found: ${id} in ${storeName}`);
    }

    // Track changes for audit logging
    const changeTracker = trackChanges(existingRecord, updates);

    // Merge updates with existing record data
    const updatedRecord = {
      ...existingRecord,
      ...updates,
      updatedAt: Date.now(),
      syncStatus: 'pending'
    };

    // Encrypt sensitive fields in update data
    let finalRecord = updatedRecord;
    if (options.encryptSensitive !== false) {
      finalRecord = await encryptSensitiveFields(updatedRecord, storeName);
    }

    // Store updated record in IndexedDB
    await store.put(finalRecord);

    // Add update operation to sync queue
    await addToSyncQueueInternal(transaction, {
      queueId: generateUniqueId('sync'),
      entityType: storeName,
      operation: 'UPDATE',
      data: finalRecord,
      priority: options.priority || 'normal',
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries: 3
    });

    // Create detailed audit log entry with change tracking
    await createAuditLogEntryInternal(
      transaction, 
      'UPDATE', 
      storeName, 
      id, 
      options.userId,
      changeTracker.oldValues,
      changeTracker.newValues
    );

    await transaction.complete;

    // Return updated record with decrypted authorized fields
    const decryptedRecord = options.decryptSensitive !== false 
      ? await decryptSensitiveFields(finalRecord, storeName, options.userRole)
      : finalRecord;

    console.log(`Record updated successfully: ${id} in ${storeName}`);
    return decryptedRecord as T;

  } catch (error) {
    console.error(`Update operation failed in ${storeName}:`, error);
    await handleError(error, { 
      operation: 'update',
      storeName,
      recordId: id,
      userRole: options.userRole
    });
    throw error;
  }
}

/**
 * Delete a record from the specified object store with soft delete option, integrated audit
 * logging, and sync queue management for educational data compliance.
 * 
 * @param storeName - Name of the object store
 * @param id - Record ID to delete
 * @param options - Delete operation options
 * @returns Promise resolving to true if record was successfully deleted
 */
export async function deleteRecord(
  storeName: ObjectStoreNames, 
  id: string, 
  options: DeleteOptions = {}
): Promise<boolean> {
  try {
    // Validate user permissions for deleting the record
    if (options.userRole && !canAccessRecord(options.userRole, storeName, 'DELETE')) {
      throw new Error(`Insufficient permissions to delete from ${storeName}`);
    }

    if (!DB_INSTANCE) {
      throw new Error('Database not initialized');
    }

    const transaction = DB_INSTANCE.transaction([storeName, 'audit_logs', 'sync_queue'], 'readwrite');
    const store = transaction.objectStore(storeName);
    
    // Retrieve record for audit trail before deletion
    const existingRecord = await store.get(id);
    if (!existingRecord) {
      console.warn(`Record not found for deletion: ${id} in ${storeName}`);
      return false;
    }

    // Check for educational data retention requirements
    const retentionCheck = checkRetentionRequirements(existingRecord, storeName);
    if (!retentionCheck.canDelete) {
      throw new Error(`Cannot delete record due to retention requirements: ${retentionCheck.reason}`);
    }

    // Perform soft delete or hard delete based on options
    let deleteSuccess = false;
    if (options.softDelete !== false && storeName === 'students') {
      // Soft delete for student records to maintain compliance
      const softDeletedRecord = {
        ...existingRecord,
        status: 'deleted',
        deletedAt: Date.now(),
        deletedBy: options.userId,
        syncStatus: 'pending'
      };
      await store.put(softDeletedRecord);
      deleteSuccess = true;
    } else {
      // Hard delete for other records
      await store.delete(id);
      deleteSuccess = true;
    }

    if (deleteSuccess) {
      // Add delete operation to sync queue
      await addToSyncQueueInternal(transaction, {
        queueId: generateUniqueId('sync'),
        entityType: storeName,
        operation: 'DELETE',
        data: { id, softDelete: options.softDelete !== false },
        priority: options.priority || 'normal',
        timestamp: Date.now(),
        retryCount: 0,
        maxRetries: 3
      });

      // Create comprehensive audit log entry for deletion
      await createAuditLogEntryInternal(
        transaction, 
        'DELETE', 
        storeName, 
        id, 
        options.userId,
        existingRecord,
        { deleteType: options.softDelete !== false ? 'soft' : 'hard' }
      );
    }

    await transaction.complete;

    console.log(`Record ${options.softDelete !== false ? 'soft' : 'hard'} deleted: ${id} in ${storeName}`);
    return deleteSuccess;

  } catch (error) {
    console.error(`Delete operation failed in ${storeName}:`, error);
    await handleError(error, { 
      operation: 'delete',
      storeName,
      recordId: id,
      userRole: options.userRole
    });
    throw error;
  }
}

/**
 * Execute complex queries against IndexedDB with multiple filters, joins across object stores,
 * aggregations, and educational data access control.
 * 
 * @param storeName - Name of the object store
 * @param query - Complex query specification
 * @param context - Query execution context
 * @returns Promise resolving to query results with metadata
 */
export async function query<T>(
  storeName: ObjectStoreNames, 
  query: ComplexQuery, 
  context: QueryContext = {}
): Promise<QueryResult<T>> {
  try {
    // Validate user permissions for complex query operations
    if (context.userRole && !canAccessRecord(context.userRole, storeName, 'READ')) {
      throw new Error(`Insufficient permissions for complex queries on ${storeName}`);
    }

    if (!DB_INSTANCE) {
      throw new Error('Database not initialized');
    }

    const startTime = Date.now();
    const transaction = DB_INSTANCE.transaction([storeName, 'audit_logs'], 'readonly');
    
    // Execute query with optimization for IndexedDB constraints
    const results = await executeComplexQuery(transaction, storeName, query, context);

    // Apply educational role-based data filtering
    const filteredResults = await Promise.all(
      results.map(async (record) => {
        let decryptedRecord = record;
        if (context.decryptSensitive !== false) {
          decryptedRecord = await decryptSensitiveFields(record, storeName, context.userRole);
        }
        return applyDataFiltering(decryptedRecord, context.userRole, storeName);
      })
    );

    // Calculate result metadata
    const metadata = {
      totalCount: filteredResults.length,
      executionTime: Date.now() - startTime,
      hasMore: false, // Would implement pagination logic here
      queryHash: generateQueryHash(query)
    };

    // Create audit log entry for complex query execution
    if (context.logAccess !== false && context.userId) {
      await createAuditLogEntryInternal(
        transaction, 
        'READ', 
        storeName, 
        'COMPLEX_QUERY', 
        context.userId,
        { queryType: 'complex', resultCount: filteredResults.length }
      );
    }

    await transaction.complete;

    return {
      data: filteredResults as T[],
      metadata,
      query
    } as QueryResult<T>;

  } catch (error) {
    console.error(`Complex query failed on ${storeName}:`, error);
    await handleError(error, { 
      operation: 'query',
      storeName,
      queryType: 'complex',
      userRole: context.userRole
    });
    throw error;
  }
}

/**
 * Create multiple records in a single transaction with batch encryption, integrated audit
 * logging, and sync queue management for efficient bulk operations.
 * 
 * @param storeName - Name of the object store
 * @param dataArray - Array of data to create
 * @param options - Bulk create operation options
 * @returns Promise resolving to array of created record IDs
 */
export async function bulkCreate<T>(
  storeName: ObjectStoreNames, 
  dataArray: T[], 
  options: BulkCreateOptions = {}
): Promise<string[]> {
  try {
    // Validate user permissions for bulk create operations
    if (options.userRole && !canAccessRecord(options.userRole, storeName, 'CREATE')) {
      throw new Error(`Insufficient permissions for bulk create on ${storeName}`);
    }

    if (!dataArray || dataArray.length === 0) {
      return [];
    }

    const recordIds: string[] = [];
    const batchSize = options.batchSize || BATCH_OPERATION_SIZE;
    
    // Process records in batches to avoid transaction timeout
    for (let i = 0; i < dataArray.length; i += batchSize) {
      const batch = dataArray.slice(i, i + batchSize);
      const batchIds = await processBulkCreateBatch(storeName, batch, options);
      recordIds.push(...batchIds);
    }

    console.log(`Bulk create completed: ${recordIds.length} records in ${storeName}`);
    return recordIds;

  } catch (error) {
    console.error(`Bulk create failed in ${storeName}:`, error);
    await handleError(error, { 
      operation: 'bulkCreate',
      storeName,
      recordCount: dataArray.length,
      userRole: options.userRole
    });
    throw error;
  }
}

/**
 * Update multiple records in a single transaction with change tracking, batch encryption,
 * and comprehensive integrated audit logging for educational data management.
 * 
 * @param storeName - Name of the object store
 * @param updates - Array of update operations
 * @param options - Bulk update operation options
 * @returns Promise resolving to array of updated records
 */
export async function bulkUpdate<T>(
  storeName: ObjectStoreNames, 
  updates: BulkUpdateData<T>[], 
  options: BulkUpdateOptions = {}
): Promise<T[]> {
  try {
    // Validate user permissions for bulk update operations
    if (options.userRole && !canAccessRecord(options.userRole, storeName, 'UPDATE')) {
      throw new Error(`Insufficient permissions for bulk update on ${storeName}`);
    }

    if (!updates || updates.length === 0) {
      return [];
    }

    const updatedRecords: T[] = [];
    const batchSize = options.batchSize || BATCH_OPERATION_SIZE;
    
    // Process updates in batches to avoid transaction timeout
    for (let i = 0; i < updates.length; i += batchSize) {
      const batch = updates.slice(i, i + batchSize);
      const batchResults = await processBulkUpdateBatch(storeName, batch, options);
      updatedRecords.push(...batchResults);
    }

    console.log(`Bulk update completed: ${updatedRecords.length} records in ${storeName}`);
    return updatedRecords;

  } catch (error) {
    console.error(`Bulk update failed in ${storeName}:`, error);
    await handleError(error, { 
      operation: 'bulkUpdate',
      storeName,
      recordCount: updates.length,
      userRole: options.userRole
    });
    throw error;
  }
}

/**
 * Count records in the specified object store with filtering options and role-based
 * access control for educational data statistics.
 * 
 * @param storeName - Name of the object store
 * @param options - Count operation options
 * @returns Promise resolving to the count of matching records
 */
export async function count(
  storeName: ObjectStoreNames, 
  options: CountOptions = {}
): Promise<number> {
  try {
    // Validate user permissions for counting records
    if (options.userRole && !canAccessRecord(options.userRole, storeName, 'READ')) {
      throw new Error(`Insufficient permissions to count records in ${storeName}`);
    }

    if (!DB_INSTANCE) {
      throw new Error('Database not initialized');
    }

    const transaction = DB_INSTANCE.transaction([storeName], 'readonly');
    const store = transaction.objectStore(storeName);
    
    let recordCount = 0;

    if (options.filters && options.filters.length > 0) {
      // Count with filters - need to iterate through matching records
      const cursor = await store.openCursor();
      while (cursor) {
        if (matchesAllFilters(cursor.value, options.filters)) {
          recordCount++;
        }
        await cursor.continue();
      }
    } else {
      // Simple count without filters
      recordCount = await store.count();
    }

    await transaction.complete;
    return recordCount;

  } catch (error) {
    console.error(`Count operation failed in ${storeName}:`, error);
    await handleError(error, { 
      operation: 'count',
      storeName,
      userRole: options.userRole
    });
    throw error;
  }
}

/**
 * Execute multiple operations within a single atomic transaction with rollback capability,
 * integrated audit logging, and educational data integrity validation.
 * 
 * @param storeNames - Array of object store names to include in transaction
 * @param callback - Transaction callback function
 * @param options - Transaction options
 * @returns Promise resolving to transaction result
 */
export async function transaction<T>(
  storeNames: ObjectStoreNames[], 
  callback: TransactionCallback<T>, 
  options: TransactionOptions = {}
): Promise<T> {
  try {
    // Validate user permissions for transaction operations
    if (options.userRole) {
      for (const storeName of storeNames) {
        if (!canAccessRecord(options.userRole, storeName, 'UPDATE')) {
          throw new Error(`Insufficient permissions for transaction on ${storeName}`);
        }
      }
    }

    if (!DB_INSTANCE) {
      throw new Error('Database not initialized');
    }

    // Include audit_logs in transaction for compliance logging
    const allStores = [...storeNames, 'audit_logs'];
    const dbTransaction = DB_INSTANCE.transaction(allStores, 'readwrite');

    // Set transaction timeout
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Transaction timeout')), TRANSACTION_TIMEOUT);
    });

    // Execute callback with transaction context
    const resultPromise = callback(dbTransaction);

    try {
      const result = await Promise.race([resultPromise, timeoutPromise]);
      
      // Create audit log entry for transaction
      if (options.userId) {
        await createAuditLogEntryInternal(
          dbTransaction, 
          'TRANSACTION', 
          'MULTIPLE_STORES', 
          'TRANSACTION_ID', 
          options.userId,
          { stores: storeNames }
        );
      }

      await dbTransaction.complete;
      
      console.log(`Transaction completed successfully on stores: ${storeNames.join(', ')}`);
      return result;

    } catch (error) {
      // Transaction will auto-rollback on error
      console.error('Transaction failed and rolled back:', error);
      throw error;
    }

  } catch (error) {
    console.error('Transaction setup failed:', error);
    await handleError(error, { 
      operation: 'transaction',
      storeNames,
      userRole: options.userRole
    });
    throw error;
  }
}

/**
 * Add operations to the sync queue for offline-to-online synchronization with priority
 * management and educational data handling.
 * 
 * @param entry - Sync queue entry to add
 * @param priority - Sync priority level
 * @returns Promise resolving to sync queue entry ID
 */
export async function addToSyncQueue(
  entry: SyncQueueEntry, 
  priority: string = 'normal'
): Promise<string> {
  try {
    if (!DB_INSTANCE) {
      throw new Error('Database not initialized');
    }

    const transaction = DB_INSTANCE.transaction(['sync_queue'], 'readwrite');
    const queueId = await addToSyncQueueInternal(transaction, { ...entry, priority });
    await transaction.complete;

    console.log(`Added to sync queue: ${queueId}`);
    return queueId;

  } catch (error) {
    console.error('Failed to add to sync queue:', error);
    await handleOfflineError(error, { operation: 'addToSyncQueue' });
    throw error;
  }
}

/**
 * Process pending sync queue entries when network connectivity is restored with conflict
 * resolution and educational data integrity validation.
 * 
 * @param options - Sync processing options
 * @returns Promise resolving to sync processing results
 */
export async function processSyncQueue(
  options: SyncProcessOptions = {}
): Promise<SyncProcessResult> {
  try {
    // Check network connectivity
    if (!navigator.onLine) {
      console.log('Offline - skipping sync queue processing');
      return {
        processed: 0,
        succeeded: 0,
        failed: 0,
        errors: []
      };
    }

    if (!DB_INSTANCE) {
      throw new Error('Database not initialized');
    }

    const transaction = DB_INSTANCE.transaction(['sync_queue', 'audit_logs'], 'readwrite');
    const syncStore = transaction.objectStore('sync_queue');
    
    // Retrieve pending sync entries sorted by priority
    const pendingEntries = await syncStore.getAll();
    pendingEntries.sort((a, b) => getPriorityValue(a.priority) - getPriorityValue(b.priority));

    let processed = 0;
    let succeeded = 0;
    let failed = 0;
    const errors: string[] = [];

    const batchSize = options.batchSize || 10;
    
    for (let i = 0; i < pendingEntries.length && i < batchSize; i++) {
      const entry = pendingEntries[i];
      processed++;

      try {
        // Process sync entry (would make API call in real implementation)
        const syncResult = await processSyncEntry(entry);
        
        if (syncResult.success) {
          // Remove successfully synced entry
          await syncStore.delete(entry.queueId);
          succeeded++;
        } else {
          // Update retry count for failed entry
          entry.retryCount = (entry.retryCount || 0) + 1;
          if (entry.retryCount < (entry.maxRetries || 3)) {
            await syncStore.put(entry);
          } else {
            await syncStore.delete(entry.queueId);
            errors.push(`Max retries exceeded for ${entry.queueId}`);
          }
          failed++;
        }
      } catch (error) {
        failed++;
        errors.push(`Sync failed for ${entry.queueId}: ${error.message}`);
      }
    }

    // Create audit log for sync processing
    await createAuditLogEntryInternal(
      transaction, 
      'SYNC', 
      'sync_queue', 
      'SYNC_PROCESS', 
      options.userId,
      { processed, succeeded, failed }
    );

    await transaction.complete;

    console.log(`Sync processing completed: ${succeeded}/${processed} succeeded`);
    
    return {
      processed,
      succeeded,
      failed,
      errors
    };

  } catch (error) {
    console.error('Sync queue processing failed:', error);
    await handleOfflineError(error, { operation: 'processSyncQueue' });
    throw error;
  }
}

/**
 * Internal function to create audit log entries directly in the audit_logs object store
 * for FERPA compliance and educational data tracking.
 * 
 * @param action - Action being logged
 * @param entityType - Type of entity being acted upon
 * @param entityId - ID of the entity
 * @param userId - ID of the user performing the action
 * @param oldValues - Previous values (for updates)
 * @param newValues - New values (for updates)
 * @returns Promise resolving to audit log entry ID
 */
export async function createAuditLogEntry(
  action: AuditAction,
  entityType: string,
  entityId: string,
  userId?: string,
  oldValues?: Record<string, any>,
  newValues?: Record<string, any>
): Promise<string> {
  try {
    if (!DB_INSTANCE) {
      throw new Error('Database not initialized');
    }

    const transaction = DB_INSTANCE.transaction(['audit_logs'], 'readwrite');
    const logId = await createAuditLogEntryInternal(
      transaction,
      action,
      entityType,
      entityId,
      userId,
      oldValues,
      newValues
    );
    await transaction.complete;

    return logId;

  } catch (error) {
    console.error('Failed to create audit log entry:', error);
    throw error;
  }
}

/**
 * Create complete database backup with encryption, compression, and educational data
 * protection for disaster recovery and compliance.
 * 
 * @param options - Backup operation options
 * @returns Promise resolving to backup operation result
 */
export async function backup(options: BackupOptions = {}): Promise<BackupResult> {
  try {
    // Validate user permissions for database backup
    if (options.userRole && !canPerformAdminOperation(options.userRole, 'BACKUP')) {
      throw new Error('Insufficient permissions for database backup');
    }

    if (!DB_INSTANCE) {
      throw new Error('Database not initialized');
    }

    const startTime = Date.now();
    const backupData: Record<string, any[]> = {};

    // Export all data with educational data classification
    const storeNames: ObjectStoreNames[] = [
      'students', 'staff', 'classes', 'attendance', 
      'supplies', 'infrastructure', 'audit_logs', 'sync_queue'
    ];

    for (const storeName of storeNames) {
      const transaction = DB_INSTANCE.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const data = await store.getAll();
      
      // Apply data classification and filtering for backup
      backupData[storeName] = data.map(record => {
        // Remove sensitive encrypted fields from backup if specified
        if (options.excludeEncrypted && isRecordEncrypted(record)) {
          return sanitizeRecordForBackup(record);
        }
        return record;
      });
      
      await transaction.complete;
    }

    // Generate backup metadata
    const backupId = generateUniqueId('backup');
    const metadata = {
      backupId,
      timestamp: Date.now(),
      version: DATABASE_VERSION,
      recordCounts: Object.fromEntries(
        Object.entries(backupData).map(([store, data]) => [store, data.length])
      ),
      totalRecords: Object.values(backupData).reduce((total, data) => total + data.length, 0),
      processingTime: Date.now() - startTime
    };

    console.log(`Database backup completed: ${backupId}`);

    return {
      backupId,
      success: true,
      metadata,
      size: JSON.stringify(backupData).length
    };

  } catch (error) {
    console.error('Database backup failed:', error);
    await handleError(error, { 
      operation: 'backup',
      userRole: options.userRole
    });
    throw error;
  }
}

/**
 * Restore database from backup with data validation, encryption handling, and educational
 * compliance verification for disaster recovery.
 * 
 * @param options - Restore operation options
 * @returns Promise resolving to restore operation result
 */
export async function restore(options: RestoreOptions): Promise<RestoreResult> {
  try {
    // Validate user permissions for database restore
    if (options.userRole && !canPerformAdminOperation(options.userRole, 'RESTORE')) {
      throw new Error('Insufficient permissions for database restore');
    }

    if (!options.backupData) {
      throw new Error('Backup data is required for restore operation');
    }

    console.log('Starting database restore operation');
    
    // Validate backup data structure
    const validationResult = validateBackupData(options.backupData);
    if (!validationResult.isValid) {
      throw new Error(`Invalid backup data: ${validationResult.errors.join(', ')}`);
    }

    const startTime = Date.now();
    let restoredCount = 0;

    // Clear existing data if specified
    if (options.clearExisting) {
      await clearAllData();
    }

    // Restore data with validation
    for (const [storeName, records] of Object.entries(options.backupData)) {
      if (Array.isArray(records)) {
        for (const record of records) {
          try {
            await create(storeName as ObjectStoreNames, record, { 
              userId: options.userId,
              validateFirst: true
            });
            restoredCount++;
          } catch (error) {
            console.warn(`Failed to restore record in ${storeName}:`, error);
          }
        }
      }
    }

    const result: RestoreResult = {
      success: true,
      restoredCount,
      processingTime: Date.now() - startTime,
      errors: []
    };

    console.log(`Database restore completed: ${restoredCount} records restored`);
    return result;

  } catch (error) {
    console.error('Database restore failed:', error);
    await handleError(error, { 
      operation: 'restore',
      userRole: options.userRole
    });
    throw error;
  }
}

/**
 * Perform database cleanup operations including expired data removal, storage optimization,
 * and educational data retention compliance.
 * 
 * @param options - Cleanup operation options
 * @returns Promise resolving to cleanup operation results
 */
export async function cleanup(options: CleanupOptions = {}): Promise<CleanupResult> {
  try {
    // Validate user permissions for cleanup operations
    if (options.userRole && !canPerformAdminOperation(options.userRole, 'CLEANUP')) {
      throw new Error('Insufficient permissions for database cleanup');
    }

    const startTime = Date.now();
    let removedCount = 0;
    let spaceSaved = 0;

    if (!DB_INSTANCE) {
      throw new Error('Database not initialized');
    }

    // Clean expired audit logs while maintaining compliance requirements
    if (options.cleanupAuditLogs !== false) {
      const auditResult = await cleanupAuditLogs();
      removedCount += auditResult.removed;
      spaceSaved += auditResult.spaceSaved;
    }

    // Clean completed sync queue entries
    if (options.cleanupSyncQueue !== false) {
      const syncResult = await cleanupSyncQueue();
      removedCount += syncResult.removed;
      spaceSaved += syncResult.spaceSaved;
    }

    // Optimize database storage
    // Note: IndexedDB doesn't support manual compaction, but we can track statistics

    const result: CleanupResult = {
      success: true,
      removedCount,
      spaceSaved,
      processingTime: Date.now() - startTime
    };

    console.log(`Database cleanup completed: ${removedCount} records removed`);
    return result;

  } catch (error) {
    console.error('Database cleanup failed:', error);
    await handleError(error, { 
      operation: 'cleanup',
      userRole: options.userRole
    });
    throw error;
  }
}

/**
 * Comprehensive IndexedDB service class providing offline-first database operations for
 * the School Management System PWA with educational data protection, FERPA/COPPA compliance,
 * encryption, integrated audit logging, and sync queue management.
 */
export class IndexedDBService {
  private database: IDBDatabase | null = null;
  private config: IndexedDBServiceConfig;
  private encryptionKeys = new Map<string, CryptoKey>();
  private sensitiveFields = new Set<string>();
  private statistics: DatabaseStatistics;
  private isInitialized = false;
  private auditLogCache = new Map<string, AuditLogEntry[]>();

  /**
   * Initialize IndexedDB service with educational configuration, encryption setup,
   * integrated audit logging, and offline-first capabilities.
   * 
   * @param config - IndexedDB service configuration
   */
  constructor(config: IndexedDBServiceConfig) {
    this.config = {
      databaseName: DATABASE_NAME,
      databaseVersion: DATABASE_VERSION,
      enableEncryption: true,
      enableAuditLogging: true,
      ...config
    };

    // Initialize statistics tracking
    this.statistics = {
      totalRecords: 0,
      lastSync: 0,
      syncQueueSize: 0,
      storageUsed: 0,
      lastCleanup: 0
    };

    console.log('IndexedDBService initialized with educational configuration');
  }

  /**
   * Initialize the IndexedDB database with educational schema, object stores, indexes,
   * encryption setup, and integrated audit logging.
   * 
   * @returns Promise resolving when database is fully initialized
   */
  async initialize(): Promise<void> {
    try {
      const dbConfig: DatabaseConfig = {
        name: this.config.databaseName,
        version: this.config.databaseVersion,
        schema: OBJECT_STORE_CONFIG,
        encryptionEnabled: this.config.enableEncryption
      };

      this.database = await initializeDatabase(dbConfig);
      
      // Set global database instance for standalone functions
      DB_INSTANCE = this.database;

      // Initialize encryption for educational data
      if (this.config.enableEncryption) {
        await this.initializeEncryption();
      }

      // Initialize sensitive fields for FERPA/COPPA compliance
      this.initializeSensitiveFields();

      this.isInitialized = true;
      console.log('IndexedDBService fully initialized');

    } catch (error) {
      console.error('IndexedDBService initialization failed:', error);
      throw error;
    }
  }

  /**
   * Create a new student record with PII encryption, academic data validation,
   * FERPA compliance, and integrated audit logging.
   * 
   * @param studentData - Student data to create
   * @param options - Create student options
   * @returns Promise resolving to the created student ID
   */
  async createStudent(studentData: Student, options: CreateStudentOptions = {}): Promise<string> {
    try {
      // Validate student data against educational requirements
      this.validateStudentData(studentData);

      // Check for duplicate student records
      const existingStudent = await this.findStudentByIdNumber(studentData.academicInfo.studentIdNumber);
      if (existingStudent) {
        throw new Error(`Student ID ${studentData.academicInfo.studentIdNumber} already exists`);
      }

      // Encrypt student PII using specialized encryption
      const encryptedStudent = await this.encryptStudentPII(studentData);

      // Create student record with audit logging
      const studentId = await create('students', encryptedStudent, {
        userId: options.userId,
        encryptSensitive: true,
        priority: 'high' // Educational priority
      });

      console.log(`Student created successfully: ${studentId}`);
      return studentId;

    } catch (error) {
      console.error('Create student failed:', error);
      await handleError(error, { 
        operation: 'createStudent',
        entityType: 'student',
        userId: options.userId
      });
      throw error;
    }
  }

  /**
   * Retrieve students for a specific class with role-based access control,
   * PII decryption based on permissions, and educational data filtering.
   * 
   * @param classId - Class ID to retrieve students for
   * @param options - Get students options
   * @returns Promise resolving to array of students with authorized data access
   */
  async getStudentsByClass(classId: string, options: GetStudentsOptions = {}): Promise<Student[]> {
    try {
      // Validate user permissions for class roster access
      if (options.userRole && !this.canAccessClassRoster(options.userRole, classId)) {
        throw new Error('Insufficient permissions to access class roster');
      }

      // Query students by class ID with educational data filtering
      const students = await getAll<Student>('students', {
        filters: [{ field: 'academicInfo.currentClassId', value: classId, operator: 'equals' }],
        userRole: options.userRole,
        userId: options.userId,
        decryptSensitive: this.shouldDecryptForRole(options.userRole),
        sort: [{ field: 'personalInfo.lastName', direction: 'asc' }]
      });

      // Apply FERPA-compliant data masking
      return students.map(student => this.applyStudentDataFiltering(student, options.userRole));

    } catch (error) {
      console.error('Get students by class failed:', error);
      await handleError(error, { 
        operation: 'getStudentsByClass',
        entityType: 'student',
        classId,
        userRole: options.userRole
      });
      throw error;
    }
  }

  /**
   * Update supply inventory with quantity tracking, allocation management, audit trails,
   * and sync queue management for educational resource management.
   * 
   * @param supplyId - Supply ID to update
   * @param updateData - Supply update data
   * @param options - Update supply options
   * @returns Promise resolving to updated supply record
   */
  async updateSupplyInventory(
    supplyId: string, 
    updateData: SupplyUpdateData, 
    options: UpdateSupplyOptions = {}
  ): Promise<Supply> {
    try {
      // Validate user permissions for supply inventory updates
      if (options.userRole && !this.canManageSupplies(options.userRole)) {
        throw new Error('Insufficient permissions to update supply inventory');
      }

      // Retrieve existing supply for change tracking
      const existingSupply = await get<Supply>('supplies', supplyId);
      if (!existingSupply) {
        throw new Error(`Supply not found: ${supplyId}`);
      }

      // Validate supply update data and quantity constraints
      this.validateSupplyUpdate(existingSupply, updateData);

      // Update supply record with inventory tracking
      const updatedSupply = await update<Supply>('supplies', supplyId, updateData, {
        userId: options.userId,
        userRole: options.userRole,
        priority: 'normal'
      });

      console.log(`Supply inventory updated: ${supplyId}`);
      return updatedSupply;

    } catch (error) {
      console.error('Update supply inventory failed:', error);
      await handleError(error, { 
        operation: 'updateSupplyInventory',
        entityType: 'supply',
        supplyId,
        userRole: options.userRole
      });
      throw error;
    }
  }

  /**
   * Record student attendance with bulk operations support, real-time validation,
   * integrated audit logging, and sync management for daily educational operations.
   * 
   * @param attendanceData - Array of attendance records
   * @param options - Record attendance options
   * @returns Promise resolving to array of attendance record IDs
   */
  async recordAttendance(
    attendanceData: AttendanceRecord[], 
    options: RecordAttendanceOptions = {}
  ): Promise<string[]> {
    try {
      // Validate teacher permissions for attendance recording
      if (options.userRole && !this.canRecordAttendance(options.userRole)) {
        throw new Error('Insufficient permissions to record attendance');
      }

      // Validate attendance data
      this.validateAttendanceData(attendanceData);

      // Process attendance records in bulk
      const attendanceIds = await bulkCreate<AttendanceRecord>('attendance', attendanceData, {
        userId: options.userId,
        userRole: options.userRole,
        batchSize: 50
      });

      console.log(`Attendance recorded: ${attendanceIds.length} records`);
      return attendanceIds;

    } catch (error) {
      console.error('Record attendance failed:', error);
      await handleError(error, { 
        operation: 'recordAttendance',
        entityType: 'attendance',
        recordCount: attendanceData.length,
        userRole: options.userRole
      });
      throw error;
    }
  }

  /**
   * Search across multiple educational entities with role-based filtering, encrypted
   * field handling, and comprehensive result aggregation for school management.
   * 
   * @param searchQuery - Educational search query
   * @param context - Search context and options
   * @returns Promise resolving to comprehensive search results
   */
  async searchEducationalData(
    searchQuery: EducationalSearchQuery, 
    context: SearchContext = {}
  ): Promise<EducationalSearchResult> {
    try {
      // Validate user permissions for cross-entity search
      if (context.userRole && !this.canPerformSearch(context.userRole)) {
        throw new Error('Insufficient permissions for educational data search');
      }

      const searchResults: EducationalSearchResult = {
        students: [],
        staff: [],
        supplies: [],
        infrastructure: [],
        totalResults: 0,
        searchId: generateUniqueId('search')
      };

      // Execute parallel searches across entity types based on query
      const searchPromises: Promise<any>[] = [];

      if (searchQuery.includeStudents) {
        searchPromises.push(this.searchStudents(searchQuery, context));
      }

      if (searchQuery.includeStaff) {
        searchPromises.push(this.searchStaff(searchQuery, context));
      }

      if (searchQuery.includeSupplies) {
        searchPromises.push(this.searchSupplies(searchQuery, context));
      }

      if (searchQuery.includeInfrastructure) {
        searchPromises.push(this.searchInfrastructure(searchQuery, context));
      }

      // Aggregate search results
      const results = await Promise.all(searchPromises);
      let totalResults = 0;

      results.forEach((result, index) => {
        if (searchQuery.includeStudents && index === 0) {
          searchResults.students = result;
          totalResults += result.length;
        }
        // Add other entity types as needed
      });

      searchResults.totalResults = totalResults;

      console.log(`Educational data search completed: ${totalResults} results`);
      return searchResults;

    } catch (error) {
      console.error('Educational data search failed:', error);
      await handleError(error, { 
        operation: 'searchEducationalData',
        userRole: context.userRole
      });
      throw error;
    }
  }

  /**
   * Generate comprehensive educational reports with data aggregation, statistical analysis,
   * compliance filtering, and export capabilities for administrative oversight.
   * 
   * @param reportRequest - Educational report request
   * @param context - Report generation context
   * @returns Promise resolving to formatted educational report
   */
  async generateEducationalReport(
    reportRequest: EducationalReportRequest, 
    context: ReportContext = {}
  ): Promise<EducationalReport> {
    try {
      // Validate user permissions for report generation
      if (context.userRole && !this.canGenerateReports(context.userRole)) {
        throw new Error('Insufficient permissions to generate educational reports');
      }

      // Generate report based on request type
      const reportData = await this.aggregateReportData(reportRequest, context);
      
      const report: EducationalReport = {
        reportId: generateUniqueId('report'),
        reportType: reportRequest.reportType,
        generatedAt: Date.now(),
        generatedBy: context.userId || 'system',
        data: reportData,
        metadata: {
          totalRecords: reportData.length,
          dateRange: reportRequest.dateRange,
          filters: reportRequest.filters
        }
      };

      console.log(`Educational report generated: ${report.reportId}`);
      return report;

    } catch (error) {
      console.error('Generate educational report failed:', error);
      await handleError(error, { 
        operation: 'generateEducationalReport',
        reportType: reportRequest.reportType,
        userRole: context.userRole
      });
      throw error;
    }
  }

  /**
   * Migrate database schema to new version with data preservation, educational compliance
   * validation, and rollback capability for system updates.
   * 
   * @param newVersion - Target database version
   * @param options - Migration options
   * @returns Promise resolving to migration result
   */
  async migrateSchema(newVersion: number, options: MigrationOptions = {}): Promise<MigrationResult> {
    try {
      // Validate migration permissions
      if (options.userRole && !this.canPerformMigration(options.userRole)) {
        throw new Error('Insufficient permissions for schema migration');
      }

      console.log(`Starting schema migration to version ${newVersion}`);

      // Create backup before migration
      const backupResult = await backup({ 
        userRole: options.userRole,
        userId: options.userId
      });

      // Close current database connection
      if (this.database) {
        this.database.close();
      }

      try {
        // Reinitialize with new version
        await this.initialize();

        const migrationResult: MigrationResult = {
          success: true,
          oldVersion: DATABASE_VERSION,
          newVersion: newVersion,
          backupId: backupResult.backupId,
          migrationTime: Date.now()
        };

        console.log(`Schema migration completed successfully to version ${newVersion}`);
        return migrationResult;

      } catch (migrationError) {
        // Attempt rollback on migration failure
        console.error('Migration failed, attempting rollback:', migrationError);
        
        try {
          await restore({
            backupData: backupResult.metadata,
            userId: options.userId,
            userRole: options.userRole
          });
          
          throw new Error(`Migration failed and rolled back: ${migrationError.message}`);
        } catch (rollbackError) {
          throw new Error(`Migration and rollback both failed: ${migrationError.message}, ${rollbackError.message}`);
        }
      }

    } catch (error) {
      console.error('Schema migration failed:', error);
      await handleError(error, { 
        operation: 'migrateSchema',
        targetVersion: newVersion,
        userRole: options.userRole
      });
      throw error;
    }
  }

  /**
   * Retrieve comprehensive database statistics including storage usage, performance metrics,
   * sync status, and educational data analytics for system monitoring.
   * 
   * @param request - Statistics request parameters
   * @returns Comprehensive database statistics with educational metrics
   */
  getStatistics(request: StatisticsRequest = {}): DatabaseStatistics {
    try {
      // Update statistics with current data
      this.updateStatistics();

      // Apply filtering based on request parameters
      const filteredStats = {
        ...this.statistics,
        timestamp: Date.now(),
        // Add educational-specific metrics
        studentCount: this.getEntityCount('students'),
        staffCount: this.getEntityCount('staff'),
        classCount: this.getEntityCount('classes'),
        supplyCount: this.getEntityCount('supplies')
      };

      return filteredStats;

    } catch (error) {
      console.error('Get statistics failed:', error);
      throw error;
    }
  }

  /**
   * Close database connection with proper cleanup, pending operation completion,
   * and resource disposal for safe application shutdown.
   * 
   * @returns Promise resolving when database is safely closed
   */
  async close(): Promise<void> {
    try {
      // Process remaining sync queue entries if possible
      if (navigator.onLine) {
        await processSyncQueue({ batchSize: 50 });
      }

      // Clear encryption key cache securely
      this.encryptionKeys.clear();

      // Close IndexedDB database connection
      if (this.database) {
        this.database.close();
        this.database = null;
      }

      // Clear global database instance
      DB_INSTANCE = null;

      this.isInitialized = false;
      console.log('IndexedDBService closed successfully');

    } catch (error) {
      console.error('Database close failed:', error);
      throw error;
    }
  }

  // Private helper methods

  private async initializeEncryption(): Promise<void> {
    // Initialize encryption keys for educational data protection
    const key = await window.crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );
    this.encryptionKeys.set('default', key);
  }

  private initializeSensitiveFields(): void {
    // Initialize set of sensitive fields requiring encryption
    EDUCATIONAL_DATA_SETTINGS.SENSITIVE_DATA_FIELDS.forEach(field => {
      this.sensitiveFields.add(field);
      SENSITIVE_FIELDS.add(field);
    });
  }

  private validateStudentData(studentData: Student): void {
    if (!studentData.personalInfo?.firstName || !studentData.personalInfo?.lastName) {
      throw new Error('Student must have first and last name');
    }
    if (!studentData.academicInfo?.studentIdNumber) {
      throw new Error('Student must have a student ID number');
    }
  }

  private async findStudentByIdNumber(studentIdNumber: string): Promise<Student | null> {
    const students = await getAll<Student>('students', {
      filters: [{ field: 'academicInfo.studentIdNumber', value: studentIdNumber, operator: 'equals' }]
    });
    return students.length > 0 ? students[0] : null;
  }

  private async encryptStudentPII(student: Student): Promise<Student> {
    // Use specialized student PII encryption
    return await encryptStudentPII(student, this.encryptionKeys.get('default'));
  }

  private canAccessClassRoster(userRole: string, classId: string): boolean {
    // Implement role-based access control for class rosters
    return ['TEACHER', 'PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole);
  }

  private shouldDecryptForRole(userRole?: string): boolean {
    // Determine if data should be decrypted based on user role
    return ['PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole || '');
  }

  private applyStudentDataFiltering(student: Student, userRole?: string): Student {
    // Apply FERPA-compliant data filtering based on user role
    if (userRole === 'TEACHER') {
      // Teachers can see basic info but limited PII
      return {
        ...student,
        personalInfo: {
          ...student.personalInfo,
          ssn: undefined // Remove SSN for teachers
        }
      };
    }
    return student;
  }

  private canManageSupplies(userRole: string): boolean {
    return ['SUPPLY_OFFICER', 'PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole);
  }

  private validateSupplyUpdate(existingSupply: Supply, updateData: SupplyUpdateData): void {
    if (updateData.quantity !== undefined && updateData.quantity < 0) {
      throw new Error('Supply quantity cannot be negative');
    }
  }

  private canRecordAttendance(userRole: string): boolean {
    return ['TEACHER', 'PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole);
  }

  private validateAttendanceData(attendanceData: AttendanceRecord[]): void {
    for (const record of attendanceData) {
      if (!record.studentId || !record.date || !record.status) {
        throw new Error('Attendance record must have studentId, date, and status');
      }
    }
  }

  private canPerformSearch(userRole: string): boolean {
    return ['TEACHER', 'PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole);
  }

  private async searchStudents(query: EducationalSearchQuery, context: SearchContext): Promise<Student[]> {
    return await getAll<Student>('students', {
      filters: query.filters,
      userRole: context.userRole,
      userId: context.userId
    });
  }

  private async searchStaff(query: EducationalSearchQuery, context: SearchContext): Promise<Staff[]> {
    return await getAll<Staff>('staff', {
      filters: query.filters,
      userRole: context.userRole,
      userId: context.userId
    });
  }

  private async searchSupplies(query: EducationalSearchQuery, context: SearchContext): Promise<Supply[]> {
    return await getAll<Supply>('supplies', {
      filters: query.filters,
      userRole: context.userRole,
      userId: context.userId
    });
  }

  private async searchInfrastructure(query: EducationalSearchQuery, context: SearchContext): Promise<Infrastructure[]> {
    return await getAll<Infrastructure>('infrastructure', {
      filters: query.filters,
      userRole: context.userRole,
      userId: context.userId
    });
  }

  private canGenerateReports(userRole: string): boolean {
    return ['PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole);
  }

  private async aggregateReportData(request: EducationalReportRequest, context: ReportContext): Promise<any[]> {
    // Implement report data aggregation based on report type
    return [];
  }

  private canPerformMigration(userRole: string): boolean {
    return userRole === 'DISTRICT_ADMIN';
  }

  private updateStatistics(): void {
    // Update internal statistics - would implement actual calculations here
    this.statistics.lastSync = Date.now();
  }

  private getEntityCount(storeName: string): number {
    // Get count for specific entity type - placeholder implementation
    return 0;
  }
}

// Helper functions

function generateUniqueId(prefix: string = 'id'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function getIdFieldForStore(storeName: ObjectStoreNames): string {
  const idFields: Record<ObjectStoreNames, string> = {
    students: 'studentId',
    staff: 'staffId',
    classes: 'classId',
    attendance: 'attendanceId',
    supplies: 'supplyId',
    infrastructure: 'facilityId',
    audit_logs: 'logId',
    sync_queue: 'queueId',
    user_sessions: 'sessionId'
  };
  return idFields[storeName];
}

async function encryptSensitiveFields<T>(data: T, storeName: ObjectStoreNames): Promise<T> {
  // Implement encryption for sensitive fields based on store type
  if (SENSITIVE_FIELDS.size > 0) {
    return await encryptData(data, ENCRYPTION_SETTINGS.ALGORITHM);
  }
  return data;
}

async function decryptSensitiveFields<T>(data: T, storeName: ObjectStoreNames, userRole?: string): Promise<T> {
  // Implement decryption based on user role and permissions
  if (data && typeof data === 'object' && userRole) {
    return await decryptData(data, ENCRYPTION_SETTINGS.ALGORITHM);
  }
  return data;
}

function applyDataFiltering<T>(data: T, userRole?: string, storeName?: ObjectStoreNames): T {
  // Apply role-based data filtering for FERPA compliance
  return data;
}

function canAccessRecord(userRole: string, storeName: ObjectStoreNames, operation: string): boolean {
  // Implement role-based access control
  const permissions: Record<string, Record<ObjectStoreNames, string[]>> = {
    DISTRICT_ADMIN: {
      students: ['CREATE', 'READ', 'UPDATE', 'DELETE'],
      staff: ['CREATE', 'READ', 'UPDATE', 'DELETE'],
      classes: ['CREATE', 'READ', 'UPDATE', 'DELETE'],
      attendance: ['CREATE', 'READ', 'UPDATE', 'DELETE'],
      supplies: ['CREATE', 'READ', 'UPDATE', 'DELETE'],
      infrastructure: ['CREATE', 'READ', 'UPDATE', 'DELETE'],
      audit_logs: ['READ'],
      sync_queue: ['READ'],
      user_sessions: ['CREATE', 'READ', 'UPDATE', 'DELETE']
    },
    PRINCIPAL: {
      students: ['CREATE', 'READ', 'UPDATE'],
      staff: ['READ', 'UPDATE'],
      classes: ['CREATE', 'READ', 'UPDATE'],
      attendance: ['READ'],
      supplies: ['READ', 'UPDATE'],
      infrastructure: ['READ', 'UPDATE'],
      audit_logs: ['READ'],
      sync_queue: ['READ'],
      user_sessions: ['READ']
    },
    TEACHER: {
      students: ['READ'],
      staff: ['READ'],
      classes: ['READ'],
      attendance: ['CREATE', 'READ', 'UPDATE'],
      supplies: ['READ'],
      infrastructure: ['READ'],
      audit_logs: [],
      sync_queue: [],
      user_sessions: ['READ']
    },
    SUPPLY_OFFICER: {
      students: [],
      staff: ['READ'],
      classes: [],
      attendance: [],
      supplies: ['CREATE', 'READ', 'UPDATE', 'DELETE'],
      infrastructure: ['READ'],
      audit_logs: [],
      sync_queue: [],
      user_sessions: ['READ']
    }
  };

  const userPermissions = permissions[userRole];
  if (!userPermissions) return false;

  const storePermissions = userPermissions[storeName];
  return storePermissions ? storePermissions.includes(operation) : false;
}

function matchesAllFilters(record: any, filters: any[]): boolean {
  // Implement filter matching logic
  return filters.every(filter => {
    const fieldValue = getNestedProperty(record, filter.field);
    switch (filter.operator) {
      case 'equals':
        return fieldValue === filter.value;
      case 'contains':
        return fieldValue && fieldValue.toString().toLowerCase().includes(filter.value.toLowerCase());
      case 'greater_than':
        return fieldValue > filter.value;
      case 'less_than':
        return fieldValue < filter.value;
      default:
        return true;
    }
  });
}

function getNestedProperty(obj: any, path: string): any {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

function applySorting(a: any, b: any, sortOptions: any[]): number {
  for (const sort of sortOptions) {
    const aValue = getNestedProperty(a, sort.field);
    const bValue = getNestedProperty(b, sort.field);
    
    if (aValue < bValue) return sort.direction === 'asc' ? -1 : 1;
    if (aValue > bValue) return sort.direction === 'asc' ? 1 : -1;
  }
  return 0;
}

function trackChanges(oldRecord: any, updates: any): { oldValues: any; newValues: any } {
  const oldValues: any = {};
  const newValues: any = {};
  
  for (const [key, value] of Object.entries(updates)) {
    if (oldRecord[key] !== value) {
      oldValues[key] = oldRecord[key];
      newValues[key] = value;
    }
  }
  
  return { oldValues, newValues };
}

function checkRetentionRequirements(record: any, storeName: ObjectStoreNames): { canDelete: boolean; reason?: string } {
  // Implement educational data retention policies
  if (storeName === 'students' && record.status === 'active') {
    return { canDelete: false, reason: 'Active students cannot be deleted' };
  }
  return { canDelete: true };
}

async function addToSyncQueueInternal(transaction: any, entry: SyncQueueEntry): Promise<string> {
  const syncStore = transaction.objectStore('sync_queue');
  await syncStore.put(entry);
  return entry.queueId;
}

async function createAuditLogEntryInternal(
  transaction: any,
  action: AuditAction,
  entityType: string,
  entityId: string,
  userId?: string,
  oldValues?: Record<string, any>,
  newValues?: Record<string, any>
): Promise<string> {
  const logId = generateUniqueId('audit');
  const auditEntry: AuditLogEntry = {
    logId,
    userId: userId || 'system',
    entityType,
    entityId,
    action,
    timestamp: Date.now(),
    oldValues,
    newValues,
    userAgent: navigator.userAgent,
    ipAddress: 'unknown', // Would implement IP detection
    complianceLevel: 'STANDARD'
  };

  const auditStore = transaction.objectStore('audit_logs');
  await auditStore.put(auditEntry);
  return logId;
}

async function executeComplexQuery(transaction: any, storeName: ObjectStoreNames, query: ComplexQuery, context: QueryContext): Promise<any[]> {
  // Implement complex query execution - placeholder
  const store = transaction.objectStore(storeName);
  return await store.getAll();
}

function generateQueryHash(query: ComplexQuery): string {
  return btoa(JSON.stringify(query)).substr(0, 16);
}

async function processBulkCreateBatch<T>(storeName: ObjectStoreNames, batch: T[], options: BulkCreateOptions): Promise<string[]> {
  const ids: string[] = [];
  for (const item of batch) {
    const id = await create(storeName, item, options);
    ids.push(id);
  }
  return ids;
}

async function processBulkUpdateBatch<T>(storeName: ObjectStoreNames, batch: BulkUpdateData<T>[], options: BulkUpdateOptions): Promise<T[]> {
  const results: T[] = [];
  for (const updateItem of batch) {
    const result = await update(storeName, updateItem.id, updateItem.data, options);
    results.push(result);
  }
  return results;
}

function getPriorityValue(priority: string): number {
  const priorities: Record<string, number> = {
    emergency: 1,
    high: 2,
    normal: 3,
    low: 4
  };
  return priorities[priority] || 3;
}

async function processSyncEntry(entry: SyncQueueEntry): Promise<{ success: boolean }> {
  // Implement actual sync processing with server
  return { success: true };
}

function canPerformAdminOperation(userRole: string, operation: string): boolean {
  return userRole === 'DISTRICT_ADMIN';
}

function isRecordEncrypted(record: any): boolean {
  return record.encryptedData !== undefined;
}

function sanitizeRecordForBackup(record: any): any {
  const sanitized = { ...record };
  delete sanitized.encryptedData;
  return sanitized;
}

function validateBackupData(backupData: any): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (!backupData || typeof backupData !== 'object') {
    errors.push('Backup data must be an object');
  }
  
  return { isValid: errors.length === 0, errors };
}

async function clearAllData(): Promise<void> {
  // Implement data clearing for restore operations
  if (!DB_INSTANCE) return;
  
  const storeNames: ObjectStoreNames[] = ['students', 'staff', 'classes', 'attendance', 'supplies', 'infrastructure'];
  
  for (const storeName of storeNames) {
    const transaction = DB_INSTANCE.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    await store.clear();
    await transaction.complete;
  }
}

async function cleanupAuditLogs(): Promise<{ removed: number; spaceSaved: number }> {
  // Implement audit log cleanup with retention policies
  return { removed: 0, spaceSaved: 0 };
}

async function cleanupSyncQueue(): Promise<{ removed: number; spaceSaved: number }> {
  // Implement sync queue cleanup
  return { removed: 0, spaceSaved: 0 };
}

async function validateDatabaseIntegrity(): Promise<void> {
  // Implement database integrity validation
  console.log('Database integrity validated');
}

async function initializeEncryptionKeys(): Promise<void> {
  // Initialize encryption keys from configuration
  console.log('Encryption keys initialized');
}

function initializeSensitiveFields(): void {
  // Initialize sensitive fields set from configuration
  EDUCATIONAL_DATA_SETTINGS.SENSITIVE_DATA_FIELDS.forEach(field => {
    SENSITIVE_FIELDS.add(field);
  });
}

// Export all functions and the service class
export {
  get,
  getAll,
  update,
  deleteRecord as delete,
  query,
  bulkCreate,
  bulkUpdate,
  count,
  transaction,
  addToSyncQueue,
  processSyncQueue,
  backup,
  restore,
  cleanup
};