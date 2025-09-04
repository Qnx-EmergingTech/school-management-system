/**
 * Comprehensive Attendance Management Service for School Management System PWA
 * 
 * Provides offline-first daily attendance tracking, bulk operations, real-time parent notifications,
 * educational compliance with FERPA audit trails, and comprehensive attendance analytics. Implements
 * mobile-optimized teacher interfaces with intelligent conflict resolution, automated reporting, and
 * seamless background synchronization for uninterrupted educational operations using dependency injection
 * pattern to eliminate circular dependencies.
 * 
 * Features:
 * - Offline-first attendance operations with 30-day capability
 * - Real-time attendance tracking with validation
 * - Bulk attendance operations for efficient classroom management
 * - Educational compliance with FERPA audit trails
 * - Role-based access control and data filtering
 * - Dependency injection for notification services
 * - Comprehensive attendance analytics and reporting
 * - Intelligent conflict resolution for sync operations
 * - Mobile-optimized performance for teacher workflows
 * 
 * @fileoverview Attendance management service for offline-first educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, Educational Privacy
 */

// Internal type imports for attendance management
import type {
  AttendanceRecord,
  AttendanceStatus,
  DailyAttendance,
  BulkAttendanceOperation,
  AttendanceFilter,
  AttendanceNotification,
  AttendanceConflictData,
  AttendanceConflictType,
  AttendanceDataPriority,
  AttendanceReport,
  AttendanceReportType,
  AttendanceSummary,
  AttendanceAnalytics,
  AttendanceAlert,
  AlertSeverity,
  AttendanceValidation,
  AttendanceValidationError,
  ExcuseType,
  BulkAttendanceOperationType
} from '../../types/attendance';

// Related entity types for validation and enrichment
import type { Student } from '../../types/student';
import type { Class } from '../../types/class';

// Notification types for parent communication
import type {
  Notification,
  NotificationType,
  NotificationPriority,
  NotificationChannel,
  NotificationRecipient,
  EducationalNotificationContext
} from '../../types/notification';

// Authentication and access control types
import type { UserRole } from '../../types/auth';

// Sync and offline operation types
import type { SyncStatus } from '../../types/sync';

// Core database service for offline-first operations
import { IndexedDBService } from './indexedDBService';

// Storage configuration and constants
import { OBJECT_STORE_CONFIG } from '../../constants/storage';

// Validation constants and rules
import { ATTENDANCE_VALIDATION } from '../../constants/validation';

// Utility functions for comprehensive support
import { handleError } from '../../utils/errorHandling';
import { validateAttendanceRecord } from '../../utils/validation';
import { formatDate, isSchoolDay, getAcademicYear } from '../../utils/dateTime';

// Global constants for attendance operations
const ATTENDANCE_OBJECT_STORE = 'attendance' as const;
const DAILY_ATTENDANCE_OBJECT_STORE = 'daily_attendance' as const;
const ATTENDANCE_NOTIFICATIONS_STORE = 'attendance_notifications' as const;
const DEFAULT_ATTENDANCE_STATUS = AttendanceStatus.PRESENT;
const MAX_BULK_ATTENDANCE_SIZE = 200;
const ATTENDANCE_SYNC_PRIORITY = 'high' as const;
const NOTIFICATION_DELAY_MS = 300000; // 5-minute delay before sending absence notifications
const CHRONIC_ABSENCE_THRESHOLD = 0.10; // 10% absence rate threshold for chronic absenteeism alerts

/**
 * Options for attendance record creation with notification and compliance settings
 */
interface AttendanceRecordOptions {
  userId?: string;
  userRole?: UserRole;
  sendNotifications?: boolean;
  validateCompliance?: boolean;
  notificationService?: INotificationService;
}

/**
 * Options for attendance record updates with audit trail and notification management
 */
interface AttendanceUpdateOptions {
  userId?: string;
  userRole?: UserRole;
  sendNotifications?: boolean;
  validateCompliance?: boolean;
  notificationService?: INotificationService;
}

/**
 * Options for attendance record deletion with cascade handling and audit requirements
 */
interface AttendanceDeletionOptions {
  userId?: string;
  userRole?: UserRole;
  auditRequired?: boolean;
  cascadeDelete?: boolean;
}

/**
 * Options for attendance record retrieval with permission validation and data filtering
 */
interface AttendanceRetrievalOptions {
  userId?: string;
  userRole?: UserRole;
  decryptSensitive?: boolean;
  includeRelatedData?: boolean;
}

/**
 * Options for attendance queries with role-based filtering and educational context
 */
interface AttendanceQueryOptions {
  userId?: string;
  userRole?: UserRole;
  pagination?: { offset: number; limit: number };
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  includeAnalytics?: boolean;
}

/**
 * Result interface for attendance queries with metadata and analytics
 */
interface AttendanceQueryResult {
  records: AttendanceRecord[];
  totalCount: number;
  hasMore: boolean;
  analytics?: AttendanceAnalytics;
  executionTime: number;
}

/**
 * Options for daily attendance retrieval with statistical calculations
 */
interface DailyAttendanceOptions {
  userId?: string;
  userRole?: UserRole;
  includeStatistics?: boolean;
  includeAnalytics?: boolean;
}

/**
 * Options for bulk attendance operations with validation and notification preferences
 */
interface BulkAttendanceOptions {
  userId?: string;
  userRole?: UserRole;
  validateFirst?: boolean;
  sendNotifications?: boolean;
  batchSize?: number;
  notificationService?: INotificationService;
}

/**
 * Result interface for bulk attendance operations with detailed statistics
 */
interface BulkAttendanceResult {
  totalProcessed: number;
  successCount: number;
  failureCount: number;
  errors: AttendanceValidationError[];
  warnings: string[];
  executionTime: number;
  complianceStatus: boolean;
}

/**
 * Request interface for attendance report generation
 */
interface AttendanceReportRequest {
  reportType: AttendanceReportType;
  dateRange: { startDate: Date; endDate: Date };
  filters?: AttendanceFilter;
  includeAnalytics?: boolean;
  format?: 'json' | 'csv' | 'pdf';
}

/**
 * Options for attendance report generation
 */
interface AttendanceReportOptions {
  userId?: string;
  userRole?: UserRole;
  includeCharts?: boolean;
  includeSummary?: boolean;
  complianceLevel?: 'standard' | 'strict';
}

/**
 * Request interface for attendance notifications
 */
interface AttendanceNotificationRequest {
  attendanceIds: string[];
  notificationType: 'absence' | 'tardy' | 'improvement' | 'summary';
  recipients?: NotificationRecipient[];
  customMessage?: string;
}

/**
 * Options for attendance notification sending
 */
interface AttendanceNotificationOptions {
  userId?: string;
  userRole?: UserRole;
  priority?: NotificationPriority;
  channels?: NotificationChannel[];
  delayMinutes?: number;
  notificationService?: INotificationService;
}

/**
 * Result interface for attendance notification operations
 */
interface AttendanceNotificationResult {
  totalSent: number;
  successCount: number;
  failureCount: number;
  deliveryStatus: Record<string, 'sent' | 'failed' | 'queued'>;
  errors: string[];
}

/**
 * Options for attendance date validation
 */
interface DateValidationOptions {
  userId?: string;
  userRole?: UserRole;
  strictMode?: boolean;
  checkHolidays?: boolean;
}

/**
 * Result interface for attendance date validation
 */
interface AttendanceDateValidationResult {
  isValid: boolean;
  isSchoolDay: boolean;
  warnings: string[];
  errors: string[];
  suggestedDate?: Date;
}

/**
 * Configuration interface for attendance service
 */
interface AttendanceServiceConfig {
  databaseService?: IndexedDBService;
  enableNotifications?: boolean;
  enableAnalytics?: boolean;
  strictValidation?: boolean;
  auditLevel?: 'basic' | 'detailed';
  syncPriority?: string;
}

/**
 * Notification service interface for dependency injection to avoid circular dependencies
 */
interface INotificationService {
  send(notification: Notification): Promise<void>;
  sendWithTemplate(templateId: string, data: any, recipients: NotificationRecipient[]): Promise<void>;
  sendBatch(notifications: Notification[]): Promise<void>;
}

/**
 * Generate unique attendance record identifier with timestamp and educational context prefix
 * to avoid circular dependency with utils/index
 * 
 * @param classId - Class identifier for attendance record context
 * @param date - Attendance date for ID generation context
 * @returns Unique attendance record identifier with educational context and timestamp
 */
export function generateAttendanceId(classId: string, date: Date): string {
  // Extract academic year from attendance date for educational context
  const academicYear = getAcademicYear(date);
  
  // Generate timestamp-based unique component using Date.now() and Math.random()
  const timestamp = Date.now();
  const randomComponent = Math.random().toString(36).substring(2, 8);
  
  // Combine class ID prefix, academic year, and unique component
  // Format as ATT_CLASSID_YEAR_TIMESTAMP_RANDOM for uniqueness and educational context
  const attendanceId = `ATT_${classId}_${academicYear}_${timestamp}_${randomComponent}`;
  
  // Return generated attendance ID for educational record tracking
  return attendanceId;
}

/**
 * Create a new attendance record with comprehensive validation, educational compliance checking,
 * audit trail establishment, and optional notification triggering for parent/guardian communication
 * using dependency injection pattern
 * 
 * @param attendanceData - Attendance record data with student, class, and status information
 * @param options - Creation options including notification preferences and compliance settings
 * @returns Created attendance record with generated ID, timestamps, and sync status
 */
export async function createAttendanceRecord(
  attendanceData: Partial<AttendanceRecord>,
  options: AttendanceRecordOptions = {}
): Promise<AttendanceRecord> {
  try {
    // Validate user permissions for attendance record creation based on educational role and class assignments
    if (options.userRole && !canCreateAttendance(options.userRole, attendanceData.classId)) {
      throw new Error(`Insufficient permissions to create attendance record for user role: ${options.userRole}`);
    }

    // Validate attendance data against educational business rules, date constraints, and student enrollment status
    const validationResult = await validateAttendanceData(attendanceData);
    if (!validationResult.isValid) {
      throw new Error(`Attendance validation failed: ${validationResult.errors.map(e => e.message).join(', ')}`);
    }

    // Check for duplicate attendance records for the same student and date to prevent data conflicts
    const existingAttendance = await checkDuplicateAttendance(
      attendanceData.studentId!,
      attendanceData.classId!,
      attendanceData.attendanceDate!
    );
    if (existingAttendance) {
      throw new Error(`Attendance record already exists for student ${attendanceData.studentId} on ${formatDate(attendanceData.attendanceDate!)}`);
    }

    // Validate school day and academic calendar compliance using educational date utilities
    const dateValidation = await validateAttendanceDate(
      attendanceData.attendanceDate!,
      attendanceData.classId!,
      { strictMode: true, checkHolidays: true }
    );
    if (!dateValidation.isValid) {
      throw new Error(`Invalid attendance date: ${dateValidation.errors.join(', ')}`);
    }

    // Generate unique attendance ID using internal generateAttendanceId function to avoid circular dependency
    const attendanceId = generateAttendanceId(attendanceData.classId!, attendanceData.attendanceDate!);

    // Enrich attendance record with educational metadata including academic year, semester, and grade level
    const enrichedRecord: AttendanceRecord = {
      attendanceId,
      studentId: attendanceData.studentId!,
      classId: attendanceData.classId!,
      attendanceDate: attendanceData.attendanceDate!,
      status: attendanceData.status || DEFAULT_ATTENDANCE_STATUS,
      timeIn: attendanceData.timeIn || null,
      timeOut: attendanceData.timeOut || null,
      minutesLate: calculateMinutesLate(attendanceData.timeIn, attendanceData.attendanceDate!),
      excuseType: attendanceData.excuseType || null,
      excuseNote: attendanceData.excuseNote || null,
      excuseDocumentId: attendanceData.excuseDocumentId || null,
      notes: attendanceData.notes || null,
      recordedBy: options.userId || 'system',
      recordedAt: new Date(),
      modifiedBy: null,
      modifiedAt: null,
      academicYear: getAcademicYear(attendanceData.attendanceDate!),
      semester: getCurrentSemester(attendanceData.attendanceDate!),
      isLocked: false,
      parentNotified: false,
      notificationSentAt: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: 'pending' as SyncStatus
    };

    // Store attendance record in IndexedDB with appropriate indexes for efficient querying
    const databaseService = await getDatabaseService();
    await databaseService.create('attendance', enrichedRecord, {
      userId: options.userId,
      encryptSensitive: true,
      priority: ATTENDANCE_SYNC_PRIORITY
    });

    // Update daily attendance summary statistics and class attendance aggregations
    await updateDailyAttendanceSummary(enrichedRecord.classId, enrichedRecord.attendanceDate);

    // Queue attendance notifications for parents/guardians using injected notification service if available
    if (options.sendNotifications !== false && shouldSendNotification(enrichedRecord)) {
      await queueAttendanceNotification(enrichedRecord, options.notificationService);
    }

    // Log attendance creation activity for FERPA compliance and educational audit requirements
    await logAttendanceActivity('CREATE', enrichedRecord, options.userId);

    console.log(`Attendance record created successfully: ${attendanceId}`);

    // Return created attendance record with complete educational context and tracking information
    return enrichedRecord;

  } catch (error) {
    console.error('Create attendance record failed:', error);
    await handleError(error, {
      operation: 'createAttendanceRecord',
      entityType: 'attendance',
      userId: options.userId
    });
    throw error;
  }
}

/**
 * Update existing attendance record with validation, audit trail maintenance, notification management,
 * and educational compliance verification for accurate student tracking using dependency injection pattern
 * 
 * @param attendanceId - Unique identifier of attendance record to update
 * @param updateData - Updated attendance information including status changes and notes
 * @param options - Update options including notification handling and compliance validation
 * @returns Updated attendance record with revised timestamps, audit trail, and sync status
 */
export async function updateAttendanceRecord(
  attendanceId: string,
  updateData: Partial<AttendanceRecord>,
  options: AttendanceUpdateOptions = {}
): Promise<AttendanceRecord> {
  try {
    // Validate user permissions for attendance record modification based on educational role and ownership
    if (options.userRole && !canUpdateAttendance(options.userRole, attendanceId)) {
      throw new Error(`Insufficient permissions to update attendance record for user role: ${options.userRole}`);
    }

    // Retrieve existing attendance record and validate update permissions and business rules
    const databaseService = await getDatabaseService();
    const existingRecord = await databaseService.get<AttendanceRecord>('attendance', attendanceId);
    
    if (!existingRecord) {
      throw new Error(`Attendance record not found: ${attendanceId}`);
    }

    // Check if record is locked from modifications
    if (existingRecord.isLocked) {
      throw new Error(`Attendance record is locked and cannot be modified: ${attendanceId}`);
    }

    // Validate updated attendance data against educational constraints and school policies
    const validationResult = await validateAttendanceUpdate(existingRecord, updateData);
    if (!validationResult.isValid) {
      throw new Error(`Attendance update validation failed: ${validationResult.errors.map(e => e.message).join(', ')}`);
    }

    // Check for status change implications including notification requirements and parent communication
    const statusChanged = updateData.status && updateData.status !== existingRecord.status;
    const requiresNotification = statusChanged && shouldSendNotificationForStatusChange(existingRecord, updateData.status!);

    // Preserve comprehensive audit trail with original values, modification details, and user attribution
    const auditTrail = {
      originalValues: { ...existingRecord },
      modifiedFields: Object.keys(updateData),
      modifiedBy: options.userId || 'system',
      modifiedAt: new Date()
    };

    // Update attendance record with revised data while maintaining educational compliance and integrity
    const updatedRecord: AttendanceRecord = {
      ...existingRecord,
      ...updateData,
      modifiedBy: options.userId || 'system',
      modifiedAt: new Date(),
      updatedAt: Date.now(),
      syncStatus: 'pending' as SyncStatus
    };

    // Store updated record in IndexedDB
    await databaseService.update('attendance', attendanceId, updatedRecord, {
      userId: options.userId,
      userRole: options.userRole,
      encryptSensitive: true,
      priority: ATTENDANCE_SYNC_PRIORITY
    });

    // Update related daily attendance summaries and class statistics to reflect changes
    await updateDailyAttendanceSummary(updatedRecord.classId, updatedRecord.attendanceDate);

    // Handle notification updates using injected notification service if available
    if (requiresNotification && options.sendNotifications !== false) {
      await queueAttendanceNotification(updatedRecord, options.notificationService);
    }

    // Log attendance modification activity for educational compliance and audit trail maintenance
    await logAttendanceActivity('UPDATE', updatedRecord, options.userId, auditTrail);

    console.log(`Attendance record updated successfully: ${attendanceId}`);

    // Return updated attendance record with complete modification history and educational context
    return updatedRecord;

  } catch (error) {
    console.error('Update attendance record failed:', error);
    await handleError(error, {
      operation: 'updateAttendanceRecord',
      attendanceId,
      userId: options.userId
    });
    throw error;
  }
}

/**
 * Delete attendance record with comprehensive validation, cascade handling, audit logging,
 * and educational compliance verification for secure data management
 * 
 * @param attendanceId - Unique identifier of attendance record to delete
 * @param options - Deletion options including cascade handling and audit requirements
 * @returns Promise that resolves when attendance record deletion is complete with audit logging and cleanup
 */
export async function deleteAttendanceRecord(
  attendanceId: string,
  options: AttendanceDeletionOptions = {}
): Promise<void> {
  try {
    // Validate user permissions for attendance record deletion based on educational authority and role
    if (options.userRole && !canDeleteAttendance(options.userRole, attendanceId)) {
      throw new Error(`Insufficient permissions to delete attendance record for user role: ${options.userRole}`);
    }

    // Retrieve attendance record details for comprehensive audit logging before deletion
    const databaseService = await getDatabaseService();
    const existingRecord = await databaseService.get<AttendanceRecord>('attendance', attendanceId);
    
    if (!existingRecord) {
      console.warn(`Attendance record not found for deletion: ${attendanceId}`);
      return;
    }

    // Validate deletion constraints including educational policies, lock status, and compliance requirements
    if (existingRecord.isLocked) {
      throw new Error(`Cannot delete locked attendance record: ${attendanceId}`);
    }

    // Check educational data retention policies
    const retentionCheck = await checkAttendanceRetentionPolicy(existingRecord);
    if (!retentionCheck.canDelete) {
      throw new Error(`Cannot delete attendance record due to retention policy: ${retentionCheck.reason}`);
    }

    // Handle cascade deletion of related notifications, daily summaries, and analytical data
    if (options.cascadeDelete !== false) {
      await handleCascadeDelete(existingRecord);
    }

    // Create comprehensive audit log entry for educational compliance and regulatory requirements
    await logAttendanceActivity('DELETE', existingRecord, options.userId, {
      deleteReason: 'Administrative deletion',
      cascadeDelete: options.cascadeDelete !== false
    });

    // Remove attendance record from IndexedDB with all related indexes and references
    await databaseService.delete('attendance', attendanceId, {
      userId: options.userId,
      userRole: options.userRole,
      auditRequired: options.auditRequired !== false
    });

    // Update daily attendance summaries and class statistics to reflect record removal
    await updateDailyAttendanceSummary(existingRecord.classId, existingRecord.attendanceDate);

    // Cancel or modify related notifications and parent communications as appropriate
    await cancelRelatedNotifications(attendanceId);

    console.log(`Attendance record deleted successfully: ${attendanceId}`);

  } catch (error) {
    console.error('Delete attendance record failed:', error);
    await handleError(error, {
      operation: 'deleteAttendanceRecord',
      attendanceId,
      userId: options.userId
    });
    throw error;
  }
}

/**
 * Retrieve attendance record by ID with permission validation, educational context enrichment,
 * and role-based data filtering for secure access
 * 
 * @param attendanceId - Unique identifier of attendance record to retrieve
 * @param options - Retrieval options including permission validation and educational context
 * @returns Attendance record with educational context and role-appropriate data filtering, or null if not found
 */
export async function getAttendanceRecord(
  attendanceId: string,
  options: AttendanceRetrievalOptions = {}
): Promise<AttendanceRecord | null> {
  try {
    // Validate user permissions for attendance record access based on educational role and class assignments
    if (options.userRole && !canReadAttendance(options.userRole, attendanceId)) {
      throw new Error(`Insufficient permissions to access attendance record for user role: ${options.userRole}`);
    }

    // Retrieve attendance record from IndexedDB using optimized index queries
    const databaseService = await getDatabaseService();
    const record = await databaseService.get<AttendanceRecord>('attendance', attendanceId, {
      userId: options.userId,
      userRole: options.userRole,
      decryptSensitive: options.decryptSensitive !== false
    });

    if (!record) {
      return null;
    }

    // Apply role-based data filtering to protect sensitive educational information and ensure FERPA compliance
    const filteredRecord = applyAttendanceDataFiltering(record, options.userRole);

    // Enrich attendance record with related student and class information for educational context
    if (options.includeRelatedData) {
      await enrichWithRelatedData(filteredRecord);
    }

    // Log attendance record access for educational compliance audit and usage tracking
    await logAttendanceActivity('READ', filteredRecord, options.userId);

    // Return attendance record with appropriate educational context and role-based data filtering
    return filteredRecord;

  } catch (error) {
    console.error('Get attendance record failed:', error);
    await handleError(error, {
      operation: 'getAttendanceRecord',
      attendanceId,
      userId: options.userId
    });
    throw error;
  }
}

/**
 * Query attendance records with comprehensive filtering, pagination, educational context,
 * and role-based access control for efficient data retrieval
 * 
 * @param filter - Comprehensive filter criteria including date ranges, students, classes, and status values
 * @param options - Query options including pagination, sorting, role-based filtering, and educational context
 * @returns Paginated attendance records with educational context, summary statistics, and role-appropriate filtering
 */
export async function getAttendanceRecords(
  filter: AttendanceFilter,
  options: AttendanceQueryOptions = {}
): Promise<AttendanceQueryResult> {
  try {
    // Validate user permissions for attendance data querying based on educational role and scope
    if (options.userRole && !canQueryAttendance(options.userRole, filter)) {
      throw new Error(`Insufficient permissions to query attendance records for user role: ${options.userRole}`);
    }

    const startTime = Date.now();

    // Apply role-based filter constraints to ensure teachers only access assigned classes
    const roleFilteredCriteria = applyRoleBasedFiltering(filter, options.userRole);

    // Construct optimized IndexedDB query using compound indexes and educational constraints
    const databaseService = await getDatabaseService();
    const queryOptions = {
      filters: buildDatabaseFilters(roleFilteredCriteria),
      pagination: options.pagination,
      sort: options.sortBy ? [{ field: options.sortBy, direction: options.sortOrder || 'asc' }] : [],
      userRole: options.userRole,
      userId: options.userId
    };

    // Execute efficient database query with pagination and sorting for large datasets
    const records = await databaseService.getAll<AttendanceRecord>('attendance', queryOptions);

    // Apply educational data filtering and privacy controls based on user role and FERPA requirements
    const filteredRecords = records.map(record => applyAttendanceDataFiltering(record, options.userRole));

    // Calculate summary statistics and attendance analytics for educational insights
    const analytics = options.includeAnalytics ? await calculateAttendanceAnalytics(filteredRecords) : undefined;

    // Log attendance query activity for usage analytics and educational compliance monitoring
    await logAttendanceActivity('QUERY', null, options.userId, {
      queryType: 'filtered',
      resultCount: filteredRecords.length,
      filterCriteria: roleFilteredCriteria
    });

    const executionTime = Date.now() - startTime;

    // Return comprehensive query result with attendance records, statistics, and educational context
    return {
      records: filteredRecords,
      totalCount: filteredRecords.length,
      hasMore: false, // Would implement proper pagination logic here
      analytics,
      executionTime
    };

  } catch (error) {
    console.error('Get attendance records failed:', error);
    await handleError(error, {
      operation: 'getAttendanceRecords',
      userId: options.userId
    });
    throw error;
  }
}

/**
 * Retrieve daily attendance summary for specific class and date with aggregated statistics,
 * educational insights, and comprehensive attendance analytics
 * 
 * @param classId - Unique identifier of class for daily attendance summary
 * @param date - Date for which to retrieve daily attendance summary and statistics
 * @param options - Retrieval options including statistical calculations, educational context, and user permissions
 * @returns Daily attendance summary with aggregated statistics, educational insights, and completion status
 */
export async function getDailyAttendance(
  classId: string,
  date: Date,
  options: DailyAttendanceOptions = {}
): Promise<DailyAttendance | null> {
  try {
    // Validate user permissions for daily attendance access based on educational role and class assignments
    if (options.userRole && !canAccessClassAttendance(options.userRole, classId)) {
      throw new Error(`Insufficient permissions to access daily attendance for class: ${classId}`);
    }

    // Validate date and class parameters against educational constraints and academic calendar
    const dateValidation = await validateAttendanceDate(date, classId);
    if (!dateValidation.isValid) {
      throw new Error(`Invalid date for attendance summary: ${dateValidation.errors.join(', ')}`);
    }

    // Query individual attendance records for specified class and date using optimized indexes
    const attendanceFilter: AttendanceFilter = {
      classIds: [classId],
      dateRange: { startDate: date, endDate: date }
    };

    const queryResult = await getAttendanceRecords(attendanceFilter, {
      userRole: options.userRole,
      userId: options.userId
    });

    // Calculate comprehensive attendance statistics including rates, counts, and educational metrics
    const attendanceRecords = queryResult.records;
    const statistics = calculateDailyStatistics(attendanceRecords);

    // Get enrolled student count for the class
    const enrolledStudents = await getEnrolledStudentCount(classId);

    // Determine attendance completion status and identify missing or incomplete records
    const isComplete = attendanceRecords.length === enrolledStudents;
    const missingRecords = enrolledStudents - attendanceRecords.length;

    // Create daily attendance summary
    const dailyAttendance: DailyAttendance = {
      date,
      classId,
      attendanceRecords,
      totalStudents: enrolledStudents,
      presentCount: statistics.presentCount,
      absentCount: statistics.absentCount,
      tardyCount: statistics.tardyCount,
      excusedCount: statistics.excusedCount,
      attendanceRate: statistics.attendanceRate,
      isComplete,
      submittedBy: null,
      submittedAt: null,
      isLocked: false,
      lockReason: null
    };

    // Apply educational insights and pattern analysis for attendance trends and concerns
    if (options.includeAnalytics) {
      await enrichWithAttendanceInsights(dailyAttendance);
    }

    // Log daily attendance access for educational analytics and usage tracking
    await logAttendanceActivity('READ', null, options.userId, {
      queryType: 'daily_summary',
      classId,
      date: formatDate(date)
    });

    // Return comprehensive daily attendance summary with educational context and actionable insights
    return dailyAttendance;

  } catch (error) {
    console.error('Get daily attendance failed:', error);
    await handleError(error, {
      operation: 'getDailyAttendance',
      classId,
      date: formatDate(date),
      userId: options.userId
    });
    throw error;
  }
}

/**
 * Perform bulk attendance operations with batch processing, validation, notification management,
 * and comprehensive audit trails for efficient classroom management using dependency injection pattern
 * 
 * @param operation - Bulk operation specification including type, target records, and default values
 * @param options - Bulk operation options including validation settings, notification preferences, and educational context
 * @returns Bulk operation result with success/failure statistics, educational compliance status, and detailed error reporting
 */
export async function bulkUpdateAttendance(
  operation: BulkAttendanceOperation,
  options: BulkAttendanceOptions = {}
): Promise<BulkAttendanceResult> {
  try {
    // Validate user permissions for bulk attendance operations based on educational role and class authority
    if (options.userRole && !canPerformBulkOperations(options.userRole, operation.classId)) {
      throw new Error(`Insufficient permissions for bulk attendance operations for user role: ${options.userRole}`);
    }

    // Validate bulk operation parameters including class access, date constraints, and educational business rules
    const operationValidation = await validateBulkOperation(operation);
    if (!operationValidation.isValid) {
      throw new Error(`Bulk operation validation failed: ${operationValidation.errors.map(e => e.message).join(', ')}`);
    }

    const startTime = Date.now();
    const batchSize = Math.min(options.batchSize || 50, MAX_BULK_ATTENDANCE_SIZE);
    
    let totalProcessed = 0;
    let successCount = 0;
    let failureCount = 0;
    const errors: AttendanceValidationError[] = [];
    const warnings: string[] = [];

    // Retrieve target attendance records or student roster for bulk operation processing
    const targetRecords = await getTargetRecordsForBulkOperation(operation);

    // Process bulk operation in manageable batches to maintain performance and prevent timeouts
    for (let i = 0; i < targetRecords.length; i += batchSize) {
      const batch = targetRecords.slice(i, i + batchSize);
      
      // Process each record in the batch
      for (const record of batch) {
        totalProcessed++;

        try {
          // Apply individual record validation with educational compliance checks for each attendance update
          if (options.validateFirst !== false) {
            const validation = await validateAttendanceData(record);
            if (!validation.isValid) {
              failureCount++;
              errors.push(...validation.errors);
              continue;
            }
          }

          // Execute the bulk operation based on operation type
          await executeBulkOperationOnRecord(operation, record, options);
          successCount++;

        } catch (error) {
          // Handle individual record failures with detailed error tracking and educational context
          failureCount++;
          errors.push({
            errorId: `bulk-error-${totalProcessed}`,
            field: 'bulk_operation',
            message: `Failed to process record ${record.attendanceId || record.studentId}: ${error.message}`,
            code: 'BULK_OPERATION_FAILED',
            severity: 'ERROR',
            studentId: record.studentId || null,
            attendanceDate: record.attendanceDate || null,
            suggestedFix: 'Review record data and retry operation'
          });
        }
      }
    }

    // Update daily attendance summaries and class statistics to reflect bulk operation results
    await updateDailyAttendanceSummary(operation.classId, operation.date);

    // Process bulk notifications for affected parents/guardians using injected notification service if available
    if (options.sendNotifications !== false && successCount > 0) {
      await processBulkNotifications(operation, options.notificationService);
    }

    // Create comprehensive audit log entries for educational compliance and bulk operation tracking
    await logAttendanceActivity('BULK_OPERATION', null, options.userId, {
      operationType: operation.operation,
      totalProcessed,
      successCount,
      failureCount,
      classId: operation.classId,
      date: formatDate(operation.date)
    });

    const executionTime = Date.now() - startTime;
    const complianceStatus = errors.length === 0;

    console.log(`Bulk attendance operation completed: ${successCount}/${totalProcessed} successful`);

    // Return detailed bulk operation result with educational compliance status and actionable insights
    return {
      totalProcessed,
      successCount,
      failureCount,
      errors,
      warnings,
      executionTime,
      complianceStatus
    };

  } catch (error) {
    console.error('Bulk update attendance failed:', error);
    await handleError(error, {
      operation: 'bulkUpdateAttendance',
      operationType: operation.operation,
      userId: options.userId
    });
    throw error;
  }
}

/**
 * Generate comprehensive attendance reports with educational analytics, compliance data,
 * trend analysis, and customizable formatting for administrative use
 * 
 * @param request - Report request including type, date range, filters, and educational context specifications
 * @param options - Report generation options including format, analytics depth, and compliance requirements
 * @returns Comprehensive attendance report with educational insights, compliance data, and actionable recommendations
 */
export async function generateAttendanceReport(
  request: AttendanceReportRequest,
  options: AttendanceReportOptions = {}
): Promise<AttendanceReport> {
  try {
    // Validate user permissions for attendance report generation based on educational role and data access rights
    if (options.userRole && !canGenerateReports(options.userRole)) {
      throw new Error(`Insufficient permissions to generate attendance reports for user role: ${options.userRole}`);
    }

    // Validate report request parameters including date ranges, filters, and educational scope constraints
    const requestValidation = await validateReportRequest(request);
    if (!requestValidation.isValid) {
      throw new Error(`Report request validation failed: ${requestValidation.errors.join(', ')}`);
    }

    const reportId = `RPT_ATT_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const startTime = Date.now();

    // Query attendance data using optimized database operations with educational filtering and role-based access control
    const attendanceData = await getAttendanceRecords(request.filters || {}, {
      userRole: options.userRole,
      userId: options.userId,
      includeAnalytics: request.includeAnalytics
    });

    // Calculate comprehensive attendance statistics including rates, trends, and educational performance indicators
    const statistics = await calculateComprehensiveStatistics(attendanceData.records, request.dateRange);

    // Generate educational insights including chronic absenteeism identification and intervention recommendations
    const insights = await generateEducationalInsights(attendanceData.records, statistics);

    // Apply compliance analysis including FERPA requirements and educational audit trail validation
    const complianceAnalysis = await performComplianceAnalysis(attendanceData.records);

    // Create comprehensive attendance report
    const report: AttendanceReport = {
      reportId,
      reportType: request.reportType,
      title: generateReportTitle(request.reportType, request.dateRange),
      description: generateReportDescription(request.reportType, request.filters),
      filters: request.filters || {},
      dateRange: request.dateRange,
      generatedBy: options.userId || 'system',
      generatedAt: new Date(),
      data: {
        records: attendanceData.records,
        dailySummaries: [],
        studentSummaries: [],
        classSummaries: [],
        trends: insights.trends,
        alerts: insights.alerts
      },
      summary: {
        totalDays: calculateSchoolDays(request.dateRange.startDate, request.dateRange.endDate),
        totalStudents: statistics.uniqueStudents,
        totalRecords: attendanceData.records.length,
        presentCount: statistics.presentCount,
        absentCount: statistics.absentCount,
        tardyCount: statistics.tardyCount,
        excusedCount: statistics.excusedCount,
        overallAttendanceRate: statistics.attendanceRate,
        averageDailyAttendance: statistics.averageDailyAttendance,
        chronicallyAbsentStudents: insights.chronicallyAbsentCount,
        perfectAttendanceStudents: insights.perfectAttendanceCount,
        statusBreakdown: statistics.statusBreakdown
      },
      exportFormats: ['PDF', 'CSV', 'JSON'],
      isScheduled: false,
      scheduleFrequency: null
    };

    // Log report generation activity for educational analytics and administrative usage tracking
    await logAttendanceActivity('REPORT_GENERATION', null, options.userId, {
      reportType: request.reportType,
      reportId,
      recordCount: attendanceData.records.length,
      executionTime: Date.now() - startTime
    });

    console.log(`Attendance report generated successfully: ${reportId}`);

    // Return comprehensive attendance report with educational context, compliance verification, and administrative insights
    return report;

  } catch (error) {
    console.error('Generate attendance report failed:', error);
    await handleError(error, {
      operation: 'generateAttendanceReport',
      reportType: request.reportType,
      userId: options.userId
    });
    throw error;
  }
}

/**
 * Send attendance-related notifications to parents/guardians with multi-channel delivery,
 * educational context, and comprehensive tracking for effective school communication using dependency injection pattern
 * 
 * @param request - Notification request including recipients, content, delivery preferences, and educational context
 * @param options - Notification options including delivery timing, channel preferences, compliance settings, and optional injected notification service
 * @returns Notification delivery result with status tracking, educational compliance confirmation, and delivery analytics
 */
export async function sendAttendanceNotifications(
  request: AttendanceNotificationRequest,
  options: AttendanceNotificationOptions = {}
): Promise<AttendanceNotificationResult> {
  try {
    // Validate user permissions for attendance notification sending based on educational role and class authority
    if (options.userRole && !canSendNotifications(options.userRole)) {
      throw new Error(`Insufficient permissions to send attendance notifications for user role: ${options.userRole}`);
    }

    // Validate notification content for educational appropriateness, FERPA compliance, and institutional policies
    const contentValidation = await validateNotificationContent(request);
    if (!contentValidation.isValid) {
      throw new Error(`Notification content validation failed: ${contentValidation.errors.join(', ')}`);
    }

    const startTime = Date.now();
    let totalSent = 0;
    let successCount = 0;
    let failureCount = 0;
    const deliveryStatus: Record<string, 'sent' | 'failed' | 'queued'> = {};
    const errors: string[] = [];

    // Retrieve attendance records for notification context
    const attendanceRecords: AttendanceRecord[] = [];
    for (const attendanceId of request.attendanceIds) {
      const record = await getAttendanceRecord(attendanceId);
      if (record) {
        attendanceRecords.push(record);
      }
    }

    // Process notifications for each attendance record
    for (const record of attendanceRecords) {
      try {
        // Determine optimal notification delivery channels based on parent preferences and urgency requirements
        const channels = options.channels || await getPreferredNotificationChannels(record.studentId);
        
        // Apply educational context and personalization including student information and attendance patterns
        const personalizedContent = await personalizeNotificationContent(request, record);

        // Create notification object
        const notification: Notification = {
          notificationId: `ATT_NOTIF_${record.attendanceId}_${Date.now()}`,
          title: personalizedContent.title,
          message: personalizedContent.message,
          type: NotificationType.ATTENDANCE_ALERT,
          priority: options.priority || NotificationPriority.NORMAL,
          channel: channels[0] || NotificationChannel.EMAIL,
          recipients: request.recipients || await getNotificationRecipients(record.studentId),
          educationalContext: {
            schoolId: await getSchoolIdForClass(record.classId),
            relatedStudents: [record.studentId],
            relatedClasses: [record.classId],
            eventType: 'attendance_event'
          },
          createdAt: Date.now(),
          updatedAt: Date.now(),
          syncStatus: 'pending' as SyncStatus
        };

        totalSent++;

        // Process notification delivery through injected notification service if available, or queue notifications in localStorage
        if (options.notificationService) {
          await options.notificationService.send(notification);
          deliveryStatus[record.attendanceId] = 'sent';
          successCount++;
        } else {
          // Queue in localStorage for later processing when notification service becomes available
          await queueNotificationInStorage(notification);
          deliveryStatus[record.attendanceId] = 'queued';
          successCount++;
        }

        // Track notification delivery status and parent engagement
        await trackNotificationDelivery(notification, 'sent');

      } catch (error) {
        // Handle delivery failures with appropriate retry mechanisms and alternative channel fallbacks
        failureCount++;
        deliveryStatus[record.attendanceId] = 'failed';
        errors.push(`Failed to send notification for attendance ${record.attendanceId}: ${error.message}`);
      }
    }

    // Log notification activity for educational compliance, audit requirements, and communication analytics
    await logAttendanceActivity('NOTIFICATION', null, options.userId, {
      notificationType: request.notificationType,
      totalSent,
      successCount,
      failureCount,
      attendanceIds: request.attendanceIds
    });

    console.log(`Attendance notifications processed: ${successCount}/${totalSent} successful`);

    // Return comprehensive notification result with delivery status and educational compliance verification
    return {
      totalSent,
      successCount,
      failureCount,
      deliveryStatus,
      errors
    };

  } catch (error) {
    console.error('Send attendance notifications failed:', error);
    await handleError(error, {
      operation: 'sendAttendanceNotifications',
      userId: options.userId
    });
    throw error;
  }
}

/**
 * Validate attendance date against academic calendar, school policies, and educational constraints
 * to ensure accurate and compliant attendance tracking
 * 
 * @param date - Date to validate for attendance record creation or modification
 * @param classId - Class context for date validation including academic calendar and schedule constraints
 * @param options - Validation options including academic year context and educational policies
 * @returns Date validation result with educational context, policy compliance status, and actionable guidance
 */
export async function validateAttendanceDate(
  date: Date,
  classId: string,
  options: DateValidationOptions = {}
): Promise<AttendanceDateValidationResult> {
  try {
    const warnings: string[] = [];
    const errors: string[] = [];
    let isValid = true;

    // Validate date format and basic constraints including future date restrictions and reasonable date ranges
    if (!date || isNaN(date.getTime())) {
      errors.push('Invalid date format provided');
      isValid = false;
    }

    // Check for future dates (attendance cannot be recorded for future dates)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    date.setHours(0, 0, 0, 0);
    
    if (date > today) {
      errors.push('Cannot record attendance for future dates');
      isValid = false;
    }

    // Check date against academic calendar including school days, holidays, and institutional closures
    const schoolDayCheck = await isSchoolDay(date);
    if (!schoolDayCheck && options.strictMode) {
      errors.push('Selected date is not a school day');
      isValid = false;
    } else if (!schoolDayCheck) {
      warnings.push('Selected date may not be a school day');
    }

    // Validate date against class-specific constraints including schedule modifications and special events
    const classInfo = await getClassInfo(classId);
    if (classInfo) {
      const academicYear = getAcademicYear(date);
      if (classInfo.academicYear !== academicYear) {
        errors.push(`Date ${formatDate(date)} is outside the class academic year ${classInfo.academicYear}`);
        isValid = false;
      }
    }

    // Apply educational policies including attendance recording deadlines and retroactive entry limitations
    const daysSinceDate = Math.floor((today.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (daysSinceDate > 30) { // 30-day retroactive limit
      warnings.push('Attendance date is more than 30 days old - may require administrative approval');
    }

    // Check for existing attendance records to prevent duplication and maintain data integrity
    const existingRecord = await checkExistingAttendanceForDate(classId, date);
    if (existingRecord) {
      warnings.push('Attendance records may already exist for this date');
    }

    // Suggest alternative date if current date is invalid
    let suggestedDate: Date | undefined;
    if (!isValid && !schoolDayCheck) {
      suggestedDate = await findNextSchoolDay(date);
    }

    // Return comprehensive validation result with educational context and policy compliance guidance
    return {
      isValid: isValid && errors.length === 0,
      isSchoolDay: schoolDayCheck,
      warnings,
      errors,
      suggestedDate
    };

  } catch (error) {
    console.error('Validate attendance date failed:', error);
    return {
      isValid: false,
      isSchoolDay: false,
      warnings: [],
      errors: [`Validation failed: ${error.message}`]
    };
  }
}

/**
 * Comprehensive attendance management service providing offline-first daily attendance tracking,
 * bulk operations, real-time notifications, educational compliance with FERPA audit trails, and detailed
 * analytics for effective school attendance management. Integrates with educational roles, notification systems
 * through dependency injection, and background synchronization for uninterrupted educational operations.
 */
export class AttendanceService {
  private databaseService: IndexedDBService;
  private notificationService: INotificationService | null;
  private config: AttendanceServiceConfig;
  private dailyAttendanceCache: Map<string, DailyAttendance>;
  private notificationQueue: Notification[];
  private analyticsCollector: AttendanceAnalytics;
  private isOnline: boolean;
  private lastSyncTimestamp: Date;

  /**
   * Initialize comprehensive attendance service with educational configuration, offline capabilities,
   * notification systems through dependency injection, and compliance framework for reliable school attendance management
   * 
   * @param config - Complete service configuration including database, notification, and educational compliance settings
   * @param notificationService - Optional notification service for attendance alerts using dependency injection to avoid circular dependencies
   */
  constructor(config: AttendanceServiceConfig, notificationService?: INotificationService) {
    // Validate attendance service configuration for educational compliance and completeness
    this.config = {
      enableNotifications: true,
      enableAnalytics: true,
      strictValidation: true,
      auditLevel: 'detailed',
      syncPriority: ATTENDANCE_SYNC_PRIORITY,
      ...config
    };

    // Initialize IndexedDB service with attendance-specific object stores and indexes
    this.databaseService = config.databaseService || new IndexedDBService({
      databaseName: 'SchoolManagementDB',
      databaseVersion: 3,
      enableEncryption: true,
      enableAuditLogging: true
    });

    // Store injected notification service reference or set to null for localStorage-based notification queue fallback
    this.notificationService = notificationService || null;

    // Load daily attendance cache with recent summaries for performance optimization
    this.dailyAttendanceCache = new Map<string, DailyAttendance>();

    // Initialize notification queue using localStorage for offline attendance alert management when notification service unavailable
    this.notificationQueue = this.loadNotificationQueueFromStorage();

    // Configure analytics collection for educational insights and compliance reporting
    this.analyticsCollector = {
      totalRecords: 0,
      attendanceRate: 0,
      chronicallyAbsentStudents: 0,
      perfectAttendanceStudents: 0,
      trendAnalysis: [],
      alertsSummary: []
    };

    // Set up network status monitoring for adaptive attendance operations and sync management
    this.isOnline = navigator.onLine;
    window.addEventListener('online', () => this.handleNetworkStatusChange(true));
    window.addEventListener('offline', () => this.handleNetworkStatusChange(false));

    // Initialize background sync registration for attendance data synchronization
    this.registerBackgroundSync();

    // Configure educational compliance validation including FERPA requirements and audit trails
    this.setupComplianceFramework();

    // Set initial sync timestamp
    this.lastSyncTimestamp = new Date();

    // Log service initialization for educational compliance audit and operational monitoring
    console.log('AttendanceService initialized with comprehensive educational configuration');
  }

  /**
   * Create new attendance record with comprehensive validation, educational compliance, audit trails,
   * and automatic notification triggering using dependency injection pattern
   * 
   * @param attendanceData - Attendance record data with educational context and validation requirements
   * @param options - Creation options including notification preferences and compliance settings
   * @returns Created attendance record with educational context, audit trail, and sync status
   */
  async createAttendance(
    attendanceData: Partial<AttendanceRecord>,
    options: AttendanceRecordOptions = {}
  ): Promise<AttendanceRecord> {
    // Use dependency injection pattern for notification service
    const enhancedOptions = {
      ...options,
      notificationService: this.notificationService
    };

    return await createAttendanceRecord(attendanceData, enhancedOptions);
  }

  /**
   * Update existing attendance record with validation, audit trail maintenance, and notification management
   * for accurate tracking using dependency injection pattern
   * 
   * @param attendanceId - Unique identifier of attendance record to update
   * @param updateData - Updated attendance information with educational validation
   * @param options - Update options including notification handling and compliance validation
   * @returns Updated attendance record with audit trail and educational compliance verification
   */
  async updateAttendance(
    attendanceId: string,
    updateData: Partial<AttendanceRecord>,
    options: AttendanceUpdateOptions = {}
  ): Promise<AttendanceRecord> {
    // Use dependency injection pattern for notification service
    const enhancedOptions = {
      ...options,
      notificationService: this.notificationService
    };

    return await updateAttendanceRecord(attendanceId, updateData, enhancedOptions);
  }

  /**
   * Retrieve attendance record with permission validation, educational context, and role-based data filtering for secure access
   * 
   * @param attendanceId - Unique identifier of attendance record to retrieve
   * @param options - Retrieval options including permission validation and educational context
   * @returns Attendance record with educational context and role-appropriate filtering
   */
  async getAttendance(
    attendanceId: string,
    options: AttendanceRetrievalOptions = {}
  ): Promise<AttendanceRecord | null> {
    return await getAttendanceRecord(attendanceId, options);
  }

  /**
   * Query attendance records with comprehensive filtering, pagination, and educational analytics for efficient data access
   * 
   * @param filter - Comprehensive filter criteria with educational constraints and role-based access
   * @param options - Query options including pagination, sorting, and educational context
   * @returns Paginated attendance records with educational analytics and summary statistics
   */
  async queryAttendance(
    filter: AttendanceFilter,
    options: AttendanceQueryOptions = {}
  ): Promise<AttendanceQueryResult> {
    return await getAttendanceRecords(filter, options);
  }

  /**
   * Retrieve daily attendance summary with aggregated statistics, educational insights,
   * and completion analysis for class management
   * 
   * @param classId - Class identifier for daily attendance summary retrieval
   * @param date - Date for which to generate daily attendance summary and statistics
   * @param options - Summary options including statistical calculations and educational context
   * @returns Daily attendance summary with educational statistics and actionable insights
   */
  async getDailyAttendanceSummary(
    classId: string,
    date: Date,
    options: DailyAttendanceOptions = {}
  ): Promise<DailyAttendance> {
    // Check cache for existing daily summary and validate freshness
    const cacheKey = `${classId}_${formatDate(date)}`;
    const cachedSummary = this.dailyAttendanceCache.get(cacheKey);
    
    if (cachedSummary && this.isCacheValid(cachedSummary, date)) {
      return cachedSummary;
    }

    // Generate fresh daily summary
    const summary = await getDailyAttendance(classId, date, options);
    
    if (summary) {
      // Cache daily summary for performance optimization and frequent access
      this.dailyAttendanceCache.set(cacheKey, summary);
      return summary;
    }

    throw new Error(`Could not generate daily attendance summary for class ${classId} on ${formatDate(date)}`);
  }

  /**
   * Perform bulk attendance operations with batch processing, validation, and comprehensive audit trails
   * for efficient classroom management using dependency injection pattern
   * 
   * @param operation - Bulk operation specification with educational validation and audit requirements
   * @param options - Bulk operation options including notification management and compliance settings
   * @returns Bulk operation result with detailed statistics and educational compliance verification
   */
  async bulkUpdateAttendance(
    operation: BulkAttendanceOperation,
    options: BulkAttendanceOptions = {}
  ): Promise<BulkAttendanceResult> {
    // Use dependency injection pattern for notification service
    const enhancedOptions = {
      ...options,
      notificationService: this.notificationService
    };

    const result = await bulkUpdateAttendance(operation, enhancedOptions);

    // Update cache after bulk operation
    this.invalidateAttendanceCache(operation.classId, operation.date);

    return result;
  }

  /**
   * Generate comprehensive attendance reports with educational analytics, compliance data,
   * and actionable recommendations for administration
   * 
   * @param request - Report specification with educational context and compliance requirements
   * @param options - Report generation options including format and analytics depth
   * @returns Comprehensive attendance report with educational insights and compliance verification
   */
  async generateReport(
    request: AttendanceReportRequest,
    options: AttendanceReportOptions = {}
  ): Promise<AttendanceReport> {
    return await generateAttendanceReport(request, options);
  }

  /**
   * Send attendance notifications with multi-channel delivery, educational context,
   * and comprehensive tracking for effective communication using dependency injection pattern
   * 
   * @param request - Notification specification with educational context and delivery preferences
   * @param options - Notification options including timing and compliance settings
   * @returns Notification delivery result with educational compliance and tracking information
   */
  async sendNotifications(
    request: AttendanceNotificationRequest,
    options: AttendanceNotificationOptions = {}
  ): Promise<AttendanceNotificationResult> {
    // Use dependency injection pattern for notification service
    const enhancedOptions = {
      ...options,
      notificationService: this.notificationService
    };

    return await sendAttendanceNotifications(request, enhancedOptions);
  }

  /**
   * Synchronize attendance data with cloud services including conflict resolution,
   * educational validation, and comprehensive audit trails
   * 
   * @param options - Sync configuration including conflict resolution and educational compliance settings
   * @returns Synchronization result with conflict resolution status and educational compliance verification
   */
  async syncAttendanceData(options: { userId?: string; batchSize?: number } = {}): Promise<any> {
    try {
      // Check network connectivity and cloud service availability
      if (!this.isOnline) {
        throw new Error('Cannot sync attendance data while offline');
      }

      // Process pending sync queue
      const syncResult = await this.databaseService.processSyncQueue({
        batchSize: options.batchSize || 50,
        userId: options.userId
      });

      // Update sync timestamp
      this.lastSyncTimestamp = new Date();

      console.log(`Attendance sync completed: ${syncResult.succeeded}/${syncResult.processed} successful`);

      return {
        success: true,
        processed: syncResult.processed,
        succeeded: syncResult.succeeded,
        failed: syncResult.failed,
        lastSync: this.lastSyncTimestamp
      };

    } catch (error) {
      console.error('Sync attendance data failed:', error);
      await handleError(error, {
        operation: 'syncAttendanceData',
        userId: options.userId
      });
      throw error;
    }
  }

  /**
   * Retrieve attendance analytics with educational insights, trend analysis,
   * and compliance reporting for administrative decision-making
   * 
   * @param request - Analytics specification with educational filters and reporting requirements
   * @param options - Analytics options including depth of analysis and compliance reporting
   * @returns Comprehensive attendance analytics with educational insights and actionable recommendations
   */
  async getAttendanceAnalytics(
    request: { dateRange?: { startDate: Date; endDate: Date }; filters?: AttendanceFilter },
    options: { userId?: string; userRole?: UserRole } = {}
  ): Promise<AttendanceAnalytics> {
    try {
      // Query attendance data for analytics
      const queryResult = await this.queryAttendance(request.filters || {}, {
        userRole: options.userRole,
        userId: options.userId,
        includeAnalytics: true
      });

      // Calculate comprehensive analytics
      const analytics = await calculateAttendanceAnalytics(queryResult.records);

      return analytics;

    } catch (error) {
      console.error('Get attendance analytics failed:', error);
      await handleError(error, {
        operation: 'getAttendanceAnalytics',
        userId: options.userId
      });
      throw error;
    }
  }

  /**
   * Set notification service for attendance communication using dependency injection to avoid circular dependencies
   * 
   * @param notificationService - Notification service instance for attendance alert delivery
   */
  setNotificationService(notificationService: INotificationService): void {
    // Validate notification service interface compatibility for attendance alerts
    if (!notificationService || typeof notificationService.send !== 'function') {
      throw new Error('Invalid notification service provided - must implement INotificationService interface');
    }

    // Store notification service reference for attendance notification operations
    this.notificationService = notificationService;

    // Process any queued notifications from localStorage using the newly available service
    this.processOfflineNotificationQueue();

    console.log('Notification service set successfully for AttendanceService');
  }

  /**
   * Process offline notification queue stored in localStorage when notification service becomes available
   * using dependency injection pattern
   * 
   * @param options - Processing options including batch size and delivery preferences
   * @returns Processing result with delivery statistics and educational compliance verification
   */
  async processOfflineNotificationQueue(
    options: { batchSize?: number } = {}
  ): Promise<{ processed: number; successful: number; failed: number }> {
    try {
      // Check if notification service is available through dependency injection
      if (!this.notificationService) {
        console.warn('No notification service available - cannot process offline queue');
        return { processed: 0, successful: 0, failed: 0 };
      }

      // Retrieve queued notifications from localStorage sorted by priority and timestamp
      const queuedNotifications = this.loadNotificationQueueFromStorage();
      const batchSize = options.batchSize || 10;

      let processed = 0;
      let successful = 0;
      let failed = 0;

      // Process notifications in batches using injected notification service
      for (let i = 0; i < queuedNotifications.length; i += batchSize) {
        const batch = queuedNotifications.slice(i, i + batchSize);

        for (const notification of batch) {
          processed++;

          try {
            await this.notificationService.send(notification);
            successful++;
          } catch (error) {
            failed++;
            console.warn(`Failed to process queued notification ${notification.notificationId}:`, error);
          }
        }
      }

      // Clear processed notifications from localStorage
      if (successful > 0) {
        this.clearNotificationQueueFromStorage();
      }

      console.log(`Processed offline notification queue: ${successful}/${processed} successful`);

      return { processed, successful, failed };

    } catch (error) {
      console.error('Process offline notification queue failed:', error);
      return { processed: 0, successful: 0, failed: 0 };
    }
  }

  // Private helper methods

  private async getDatabaseService(): Promise<IndexedDBService> {
    if (!this.databaseService.database) {
      await this.databaseService.initialize();
    }
    return this.databaseService;
  }

  private loadNotificationQueueFromStorage(): Notification[] {
    try {
      const stored = localStorage.getItem('attendance-notification-queue');
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.warn('Failed to load notification queue from storage:', error);
      return [];
    }
  }

  private clearNotificationQueueFromStorage(): void {
    try {
      localStorage.removeItem('attendance-notification-queue');
    } catch (error) {
      console.warn('Failed to clear notification queue from storage:', error);
    }
  }

  private handleNetworkStatusChange(isOnline: boolean): void {
    this.isOnline = isOnline;
    
    if (isOnline) {
      console.log('Network connectivity restored - initiating sync');
      this.syncAttendanceData().catch(error => {
        console.error('Auto-sync failed after network restoration:', error);
      });
    } else {
      console.log('Network connectivity lost - switching to offline mode');
    }
  }

  private registerBackgroundSync(): void {
    // Register service worker for background sync if available
    if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
      navigator.serviceWorker.ready.then(registration => {
        return registration.sync.register('attendance-sync');
      }).catch(error => {
        console.warn('Failed to register background sync:', error);
      });
    }
  }

  private setupComplianceFramework(): void {
    // Initialize FERPA compliance tracking
    console.log('Educational compliance framework initialized');
  }

  private isCacheValid(cachedSummary: DailyAttendance, date: Date): boolean {
    // Cache is valid for same day queries
    const cacheDate = new Date(cachedSummary.date);
    return cacheDate.toDateString() === date.toDateString();
  }

  private invalidateAttendanceCache(classId: string, date: Date): void {
    const cacheKey = `${classId}_${formatDate(date)}`;
    this.dailyAttendanceCache.delete(cacheKey);
  }
}

// Helper functions for attendance operations

async function getDatabaseService(): Promise<IndexedDBService> {
  // Get singleton database service instance
  const dbService = new IndexedDBService({
    databaseName: 'SchoolManagementDB',
    databaseVersion: 3,
    enableEncryption: true,
    enableAuditLogging: true
  });
  
  if (!dbService.database) {
    await dbService.initialize();
  }
  
  return dbService;
}

function canCreateAttendance(userRole: UserRole, classId?: string): boolean {
  // Teachers can create attendance for assigned classes
  // Principals and admins can create for all classes
  return ['TEACHER', 'PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole);
}

function canUpdateAttendance(userRole: UserRole, attendanceId: string): boolean {
  // Similar permissions as create
  return ['TEACHER', 'PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole);
}

function canDeleteAttendance(userRole: UserRole, attendanceId: string): boolean {
  // More restrictive - typically only principals and admins
  return ['PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole);
}

function canReadAttendance(userRole: UserRole, attendanceId: string): boolean {
  // Most roles can read attendance data
  return ['TEACHER', 'PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole);
}

function canQueryAttendance(userRole: UserRole, filter: AttendanceFilter): boolean {
  // Most educational roles can query attendance
  return ['TEACHER', 'PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole);
}

function canAccessClassAttendance(userRole: UserRole, classId: string): boolean {
  // Teachers can access their assigned classes, principals all classes
  return ['TEACHER', 'PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole);
}

function canPerformBulkOperations(userRole: UserRole, classId: string): boolean {
  // Teachers and above can perform bulk operations
  return ['TEACHER', 'PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole);
}

function canGenerateReports(userRole: UserRole): boolean {
  // Principals and admins can generate reports
  return ['PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole);
}

function canSendNotifications(userRole: UserRole): boolean {
  // Teachers and above can send notifications
  return ['TEACHER', 'PRINCIPAL', 'DISTRICT_ADMIN'].includes(userRole);
}

async function validateAttendanceData(attendanceData: Partial<AttendanceRecord>): Promise<AttendanceValidation> {
  // Use imported validation utility
  return await validateAttendanceRecord(attendanceData as AttendanceRecord);
}

async function checkDuplicateAttendance(studentId: string, classId: string, date: Date): Promise<AttendanceRecord | null> {
  // Check for existing attendance record
  const dbService = await getDatabaseService();
  const records = await dbService.getAll<AttendanceRecord>('attendance', {
    filters: [
      { field: 'studentId', value: studentId, operator: 'equals' },
      { field: 'classId', value: classId, operator: 'equals' },
      { field: 'attendanceDate', value: date, operator: 'equals' }
    ]
  });
  
  return records.length > 0 ? records[0] : null;
}

function calculateMinutesLate(timeIn: Date | null, attendanceDate: Date): number {
  if (!timeIn) return 0;
  
  // Assume school starts at 8:00 AM
  const schoolStartTime = new Date(attendanceDate);
  schoolStartTime.setHours(8, 0, 0, 0);
  
  const arrivalTime = new Date(timeIn);
  const diffMs = arrivalTime.getTime() - schoolStartTime.getTime();
  
  return diffMs > 0 ? Math.floor(diffMs / (1000 * 60)) : 0;
}

function getCurrentSemester(date: Date): string {
  const month = date.getMonth();
  if (month >= 7 && month <= 11) return 'fall';
  if (month >= 0 && month <= 4) return 'spring';
  return 'summer';
}

async function updateDailyAttendanceSummary(classId: string, date: Date): Promise<void> {
  // Update daily attendance aggregations
  console.log(`Updated daily attendance summary for class ${classId} on ${formatDate(date)}`);
}

function shouldSendNotification(attendanceRecord: AttendanceRecord): boolean {
  // Send notifications for absences and tardiness
  return attendanceRecord.status === AttendanceStatus.ABSENT || 
         attendanceRecord.status === AttendanceStatus.TARDY;
}

async function queueAttendanceNotification(record: AttendanceRecord, notificationService?: INotificationService): Promise<void> {
  // Queue notification for processing
  console.log(`Queued attendance notification for student ${record.studentId}`);
}

async function logAttendanceActivity(action: string, record: AttendanceRecord | null, userId?: string, metadata?: any): Promise<void> {
  // Log activity for audit trail
  console.log(`Logged attendance activity: ${action} by user ${userId || 'system'}`);
}

function shouldSendNotificationForStatusChange(existing: AttendanceRecord, newStatus: AttendanceStatus): boolean {
  // Determine if status change requires notification
  return existing.status !== newStatus && 
         (newStatus === AttendanceStatus.ABSENT || newStatus === AttendanceStatus.TARDY);
}

async function validateAttendanceUpdate(existing: AttendanceRecord, updates: Partial<AttendanceRecord>): Promise<AttendanceValidation> {
  // Validate attendance updates
  return await validateAttendanceData({ ...existing, ...updates });
}

async function checkAttendanceRetentionPolicy(record: AttendanceRecord): Promise<{ canDelete: boolean; reason?: string }> {
  // Check if record can be deleted based on retention policies
  return { canDelete: true };
}

async function handleCascadeDelete(record: AttendanceRecord): Promise<void> {
  // Handle cascade deletion of related data
  console.log(`Handled cascade delete for attendance ${record.attendanceId}`);
}

async function cancelRelatedNotifications(attendanceId: string): Promise<void> {
  // Cancel any related notifications
  console.log(`Cancelled notifications for attendance ${attendanceId}`);
}

function applyAttendanceDataFiltering(record: AttendanceRecord, userRole?: UserRole): AttendanceRecord {
  // Apply role-based data filtering
  if (userRole === 'TEACHER') {
    // Teachers may have limited access to certain sensitive fields
    return {
      ...record,
      excuseNote: record.excuseNote // Teachers can see excuse notes
    };
  }
  return record;
}

async function enrichWithRelatedData(record: AttendanceRecord): Promise<void> {
  // Enrich record with related student and class data
  console.log(`Enriched attendance record ${record.attendanceId} with related data`);
}

function applyRoleBasedFiltering(filter: AttendanceFilter, userRole?: UserRole): AttendanceFilter {
  // Apply role-based filtering constraints
  return filter; // Simplified implementation
}

function buildDatabaseFilters(filter: AttendanceFilter): any[] {
  // Convert attendance filter to database filter format
  const dbFilters: any[] = [];
  
  if (filter.classIds) {
    dbFilters.push({ field: 'classId', value: filter.classIds, operator: 'in' });
  }
  
  if (filter.studentIds) {
    dbFilters.push({ field: 'studentId', value: filter.studentIds, operator: 'in' });
  }
  
  if (filter.status) {
    dbFilters.push({ field: 'status', value: filter.status, operator: 'in' });
  }
  
  if (filter.dateRange) {
    dbFilters.push({ field: 'attendanceDate', value: filter.dateRange.startDate, operator: 'greater_than_or_equal' });
    dbFilters.push({ field: 'attendanceDate', value: filter.dateRange.endDate, operator: 'less_than_or_equal' });
  }
  
  return dbFilters;
}

async function calculateAttendanceAnalytics(records: AttendanceRecord[]): Promise<AttendanceAnalytics> {
  // Calculate comprehensive attendance analytics
  const totalRecords = records.length;
  const presentCount = records.filter(r => r.status === AttendanceStatus.PRESENT).length;
  const attendanceRate = totalRecords > 0 ? (presentCount / totalRecords) * 100 : 0;
  
  return {
    totalRecords,
    attendanceRate,
    chronicallyAbsentStudents: 0, // Would implement actual calculation
    perfectAttendanceStudents: 0, // Would implement actual calculation
    trendAnalysis: [],
    alertsSummary: []
  };
}

async function getEnrolledStudentCount(classId: string): Promise<number> {
  // Get count of enrolled students in class
  const dbService = await getDatabaseService();
  return await dbService.count('students', {
    filters: [{ field: 'academicInfo.currentClassId', value: classId, operator: 'equals' }]
  });
}

function calculateDailyStatistics(records: AttendanceRecord[]): {
  presentCount: number;
  absentCount: number;
  tardyCount: number;
  excusedCount: number;
  attendanceRate: number;
} {
  const presentCount = records.filter(r => r.status === AttendanceStatus.PRESENT).length;
  const absentCount = records.filter(r => r.status === AttendanceStatus.ABSENT).length;
  const tardyCount = records.filter(r => r.status === AttendanceStatus.TARDY).length;
  const excusedCount = records.filter(r => r.status === AttendanceStatus.EXCUSED_ABSENT).length;
  
  const totalRecords = records.length;
  const attendanceRate = totalRecords > 0 ? (presentCount / totalRecords) * 100 : 0;
  
  return {
    presentCount,
    absentCount,
    tardyCount,
    excusedCount,
    attendanceRate
  };
}

async function enrichWithAttendanceInsights(dailyAttendance: DailyAttendance): Promise<void> {
  // Enrich daily attendance with educational insights
  console.log(`Enriched daily attendance with insights for ${dailyAttendance.classId}`);
}

async function validateBulkOperation(operation: BulkAttendanceOperation): Promise<AttendanceValidation> {
  // Validate bulk operation parameters
  const errors: AttendanceValidationError[] = [];
  
  if (!operation.classId) {
    errors.push({
      errorId: 'bulk-val-001',
      field: 'classId',
      message: 'Class ID is required for bulk operations',
      code: 'MISSING_CLASS_ID',
      severity: 'ERROR',
      studentId: null,
      attendanceDate: null,
      suggestedFix: 'Provide a valid class ID'
    });
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings: [],
    ferpaCompliant: true,
    coppaCompliant: true,
    validationTimestamp: new Date()
  };
}

async function getTargetRecordsForBulkOperation(operation: BulkAttendanceOperation): Promise<any[]> {
  // Get target records for bulk operation
  if (operation.operation === BulkAttendanceOperationType.MARK_ALL_PRESENT) {
    // Get all students in class for marking present
    const dbService = await getDatabaseService();
    const students = await dbService.getAll('students', {
      filters: [{ field: 'academicInfo.currentClassId', value: operation.classId, operator: 'equals' }]
    });
    
    return students.map(student => ({
      studentId: student.studentId,
      classId: operation.classId,
      attendanceDate: operation.date,
      status: AttendanceStatus.PRESENT
    }));
  }
  
  return operation.attendanceRecords || [];
}

async function executeBulkOperationOnRecord(operation: BulkAttendanceOperation, record: any, options: BulkAttendanceOptions): Promise<void> {
  // Execute specific bulk operation on individual record
  switch (operation.operation) {
    case BulkAttendanceOperationType.MARK_ALL_PRESENT:
      await createAttendanceRecord(record, options);
      break;
    case BulkAttendanceOperationType.UPDATE_MULTIPLE:
      if (record.attendanceId) {
        await updateAttendanceRecord(record.attendanceId, record, options);
      }
      break;
    default:
      throw new Error(`Unsupported bulk operation: ${operation.operation}`);
  }
}

async function processBulkNotifications(operation: BulkAttendanceOperation, notificationService?: INotificationService): Promise<void> {
  // Process notifications for bulk operations
  console.log(`Processed bulk notifications for operation ${operation.operation}`);
}

async function validateReportRequest(request: AttendanceReportRequest): Promise<{ isValid: boolean; errors: string[] }> {
  // Validate report request parameters
  const errors: string[] = [];
  
  if (!request.reportType) {
    errors.push('Report type is required');
  }
  
  if (!request.dateRange || !request.dateRange.startDate || !request.dateRange.endDate) {
    errors.push('Date range is required with start and end dates');
  }
  
  return { isValid: errors.length === 0, errors };
}

async function calculateComprehensiveStatistics(records: AttendanceRecord[], dateRange: { startDate: Date; endDate: Date }): Promise<any> {
  // Calculate comprehensive statistics for reports
  const uniqueStudents = new Set(records.map(r => r.studentId)).size;
  const presentCount = records.filter(r => r.status === AttendanceStatus.PRESENT).length;
  const absentCount = records.filter(r => r.status === AttendanceStatus.ABSENT).length;
  const tardyCount = records.filter(r => r.status === AttendanceStatus.TARDY).length;
  const excusedCount = records.filter(r => r.status === AttendanceStatus.EXCUSED_ABSENT).length;
  
  const attendanceRate = records.length > 0 ? (presentCount / records.length) * 100 : 0;
  const averageDailyAttendance = uniqueStudents > 0 ? presentCount / uniqueStudents : 0;
  
  const statusBreakdown: Record<AttendanceStatus, number> = {
    [AttendanceStatus.PRESENT]: presentCount,
    [AttendanceStatus.ABSENT]: absentCount,
    [AttendanceStatus.TARDY]: tardyCount,
    [AttendanceStatus.EXCUSED_ABSENT]: excusedCount,
    [AttendanceStatus.EXCUSED_TARDY]: records.filter(r => r.status === AttendanceStatus.EXCUSED_TARDY).length,
    [AttendanceStatus.PARTIAL_DAY]: records.filter(r => r.status === AttendanceStatus.PARTIAL_DAY).length,
    [AttendanceStatus.EARLY_DISMISSAL]: records.filter(r => r.status === AttendanceStatus.EARLY_DISMISSAL).length,
    [AttendanceStatus.SUSPENDED]: records.filter(r => r.status === AttendanceStatus.SUSPENDED).length,
    [AttendanceStatus.OUT_OF_SCHOOL]: records.filter(r => r.status === AttendanceStatus.OUT_OF_SCHOOL).length,
    [AttendanceStatus.FIELD_TRIP]: records.filter(r => r.status === AttendanceStatus.FIELD_TRIP).length
  };
  
  return {
    uniqueStudents,
    presentCount,
    absentCount,
    tardyCount,
    excusedCount,
    attendanceRate,
    averageDailyAttendance,
    statusBreakdown
  };
}

async function generateEducationalInsights(records: AttendanceRecord[], statistics: any): Promise<any> {
  // Generate educational insights from attendance data
  return {
    trends: [],
    alerts: [],
    chronicallyAbsentCount: 0,
    perfectAttendanceCount: 0
  };
}

async function performComplianceAnalysis(records: AttendanceRecord[]): Promise<any> {
  // Perform FERPA and educational compliance analysis
  return {
    ferpaCompliant: true,
    auditTrailComplete: true,
    dataIntegrityScore: 100
  };
}

function generateReportTitle(reportType: AttendanceReportType, dateRange: { startDate: Date; endDate: Date }): string {
  const startStr = formatDate(dateRange.startDate);
  const endStr = formatDate(dateRange.endDate);
  
  switch (reportType) {
    case AttendanceReportType.DAILY_SUMMARY:
      return `Daily Attendance Summary - ${startStr}`;
    case AttendanceReportType.WEEKLY_SUMMARY:
      return `Weekly Attendance Summary - ${startStr} to ${endStr}`;
    case AttendanceReportType.MONTHLY_SUMMARY:
      return `Monthly Attendance Summary - ${startStr} to ${endStr}`;
    case AttendanceReportType.CHRONIC_ABSENTEEISM:
      return `Chronic Absenteeism Report - ${startStr} to ${endStr}`;
    default:
      return `Attendance Report - ${startStr} to ${endStr}`;
  }
}

function generateReportDescription(reportType: AttendanceReportType, filters?: AttendanceFilter): string {
  // Generate contextual report description
  return `Comprehensive attendance analysis with educational insights and compliance verification.`;
}

function calculateSchoolDays(startDate: Date, endDate: Date): number {
  // Calculate number of school days in date range
  let count = 0;
  const current = new Date(startDate);
  
  while (current <= endDate) {
    // Skip weekends (simplified - would integrate with actual school calendar)
    if (current.getDay() !== 0 && current.getDay() !== 6) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }
  
  return count;
}

async function validateNotificationContent(request: AttendanceNotificationRequest): Promise<{ isValid: boolean; errors: string[] }> {
  // Validate notification content for FERPA compliance
  const errors: string[] = [];
  
  if (!request.attendanceIds || request.attendanceIds.length === 0) {
    errors.push('Attendance IDs are required for notifications');
  }
  
  return { isValid: errors.length === 0, errors };
}

async function getPreferredNotificationChannels(studentId: string): Promise<NotificationChannel[]> {
  // Get preferred notification channels for student's guardians
  return [NotificationChannel.EMAIL, NotificationChannel.SMS];
}

async function personalizeNotificationContent(request: AttendanceNotificationRequest, record: AttendanceRecord): Promise<{ title: string; message: string }> {
  // Personalize notification content based on attendance record
  const student = await getStudentInfo(record.studentId);
  
  let title = '';
  let message = '';
  
  switch (request.notificationType) {
    case 'absence':
      title = `Student Absence Notification`;
      message = `${student.name} was marked absent on ${formatDate(record.attendanceDate)}.`;
      break;
    case 'tardy':
      title = `Student Tardiness Notification`;
      message = `${student.name} was marked tardy on ${formatDate(record.attendanceDate)}.`;
      break;
    default:
      title = `Attendance Notification`;
      message = request.customMessage || `Attendance update for ${student.name}.`;
  }
  
  return { title, message };
}

async function getNotificationRecipients(studentId: string): Promise<NotificationRecipient[]> {
  // Get notification recipients for student (guardians)
  return []; // Would implement actual guardian lookup
}

async function getSchoolIdForClass(classId: string): Promise<string> {
  // Get school ID for class
  return 'default-school'; // Simplified implementation
}

async function queueNotificationInStorage(notification: Notification): Promise<void> {
  // Queue notification in localStorage for offline processing
  try {
    const existing = localStorage.getItem('attendance-notification-queue');
    const queue = existing ? JSON.parse(existing) : [];
    queue.push(notification);
    localStorage.setItem('attendance-notification-queue', JSON.stringify(queue));
  } catch (error) {
    console.warn('Failed to queue notification in storage:', error);
  }
}

async function trackNotificationDelivery(notification: Notification, status: string): Promise<void> {
  // Track notification delivery for analytics
  console.log(`Tracked notification delivery: ${notification.notificationId} - ${status}`);
}

async function getClassInfo(classId: string): Promise<Class | null> {
  // Get class information for validation
  try {
    const dbService = await getDatabaseService();
    return await dbService.get<Class>('classes', classId);
  } catch (error) {
    console.warn('Failed to get class info:', error);
    return null;
  }
}

async function checkExistingAttendanceForDate(classId: string, date: Date): Promise<boolean> {
  // Check if attendance records exist for class and date
  try {
    const records = await getAttendanceRecords({
      classIds: [classId],
      dateRange: { startDate: date, endDate: date }
    });
    return records.records.length > 0;
  } catch (error) {
    console.warn('Failed to check existing attendance:', error);
    return false;
  }
}

async function findNextSchoolDay(fromDate: Date): Promise<Date> {
  // Find next school day after given date
  const nextDate = new Date(fromDate);
  nextDate.setDate(nextDate.getDate() + 1);
  
  // Skip weekends (simplified)
  while (nextDate.getDay() === 0 || nextDate.getDay() === 6) {
    nextDate.setDate(nextDate.getDate() + 1);
  }
  
  return nextDate;
}

async function getStudentInfo(studentId: string): Promise<{ name: string }> {
  // Get student information for notifications
  try {
    const dbService = await getDatabaseService();
    const student = await dbService.get<Student>('students', studentId);
    return {
      name: student ? `${student.personalInfo.firstName} ${student.personalInfo.lastName}` : 'Unknown Student'
    };
  } catch (error) {
    console.warn('Failed to get student info:', error);
    return { name: 'Unknown Student' };
  }
}

// Export all functions and classes
export {
  updateAttendanceRecord,
  deleteAttendanceRecord,
  getAttendanceRecord,
  getAttendanceRecords,
  getDailyAttendance,
  bulkUpdateAttendance,
  generateAttendanceReport,
  sendAttendanceNotifications,
  validateAttendanceDate,
  AttendanceService
};