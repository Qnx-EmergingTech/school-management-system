/**
 * Comprehensive test fixture data for attendance management testing in the School Management System PWA.
 * Provides realistic mock attendance records, daily summaries, bulk operations, conflict scenarios, and 
 * educational compliance test cases. Supports offline-first testing, FERPA audit trails, parent notification 
 * workflows, and comprehensive attendance analytics with diverse educational scenarios including chronic 
 * absenteeism, perfect attendance, and intervention triggers.
 * 
 * @fileoverview Attendance management test fixtures with educational compliance and offline-first support
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// Import attendance-specific types for comprehensive test data generation
import {
  AttendanceRecord,
  AttendanceStatus,
  ExcuseType,
  DailyAttendance,
  BulkAttendanceOperation,
  BulkAttendanceOperationType,
  AttendanceReport,
  AttendanceReportType,
  AttendanceConflictData,
  AttendanceConflictType,
  AttendanceAlert,
  AttendanceAlertType,
  AttendanceFilter,
  AttendanceSummary,
  AttendanceValidationResult,
  AlertSeverity
} from '../../types/attendance';

// Import student and class types for contextual attendance data
import { Student, PersonalInfo } from '../../types/student';
import { Class } from '../../types/class';

// Import synchronization types for offline-first testing scenarios
import { SyncStatus } from '../../types/sync';

// Import authentication types for user context and RBAC testing
import { UserRole } from '../../types/auth';

// Import staff types for teacher assignment context
import { Staff } from '../../types/staff';

// Import validation constants for realistic data constraints
import { ATTENDANCE_VALIDATION } from '../../constants/validation';

// Global mock constants for consistent test data across attendance scenarios
export const MOCK_ACADEMIC_YEAR = '2024-2025';
export const MOCK_SEMESTER = 'Fall 2024';
export const MOCK_TEACHER_ID = 'TCH001';
export const MOCK_STUDENT_IDS = ['STU001', 'STU002', 'STU003', 'STU004', 'STU005'];
export const MOCK_CLASS_IDS = ['CLS001', 'CLS002', 'CLS003'];
export const CURRENT_DATE = new Date('2024-11-15');
export const SCHOOL_START_TIME = '08:00:00';
export const TARDINESS_THRESHOLD_MINUTES = 10;

/**
 * Factory function to create a mock AttendanceRecord object with realistic educational data 
 * for testing attendance tracking functionality with FERPA compliance and audit trail support.
 * 
 * @param overrides - Partial AttendanceRecord to override default values
 * @returns Complete AttendanceRecord object with realistic test data and educational compliance
 */
export const createMockAttendanceRecord = (overrides: Partial<AttendanceRecord> = {}): AttendanceRecord => {
  const baseTimestamp = Date.now();
  const attendanceDate = overrides.attendanceDate || CURRENT_DATE;
  
  return {
    // Core attendance identification and tracking
    attendanceId: `ATT${Date.now().toString().slice(-6)}`,
    studentId: overrides.studentId || MOCK_STUDENT_IDS[0],
    classId: overrides.classId || MOCK_CLASS_IDS[0],
    
    // Attendance status and timing information
    status: overrides.status || AttendanceStatus.PRESENT,
    attendanceDate: attendanceDate,
    timeIn: overrides.timeIn || new Date(`${attendanceDate.toISOString().split('T')[0]}T${SCHOOL_START_TIME}`),
    timeOut: overrides.timeOut || null,
    minutesLate: overrides.minutesLate || 0,
    
    // Educational context and compliance tracking
    academicYear: overrides.academicYear || MOCK_ACADEMIC_YEAR,
    semester: overrides.semester || MOCK_SEMESTER,
    period: overrides.period || '1st Period',
    subject: overrides.subject || 'Mathematics',
    
    // Excuse and documentation information
    excuse: overrides.excuse || null,
    excuseType: overrides.excuseType || null,
    excuseDocumentation: overrides.excuseDocumentation || null,
    excuseVerified: overrides.excuseVerified || false,
    excuseApprovedBy: overrides.excuseApprovedBy || null,
    
    // Administrative and audit information
    recordedBy: overrides.recordedBy || MOCK_TEACHER_ID,
    recordedAt: overrides.recordedAt || new Date(baseTimestamp),
    modifiedBy: overrides.modifiedBy || null,
    modifiedAt: overrides.modifiedAt || null,
    
    // Parent notification and communication tracking
    parentNotificationSent: overrides.parentNotificationSent || false,
    parentNotificationDate: overrides.parentNotificationDate || null,
    parentNotificationMethod: overrides.parentNotificationMethod || null,
    parentResponse: overrides.parentResponse || null,
    parentResponseDate: overrides.parentResponseDate || null,
    
    // Educational impact and intervention tracking
    impactsAcademicStanding: overrides.impactsAcademicStanding || false,
    requiresIntervention: overrides.requiresIntervention || false,
    interventionNotes: overrides.interventionNotes || null,
    followUpRequired: overrides.followUpRequired || false,
    followUpDate: overrides.followUpDate || null,
    
    // Additional notes and context
    notes: overrides.notes || null,
    isLocked: overrides.isLocked || false,
    lockReason: overrides.lockReason || null,
    lockedBy: overrides.lockedBy || null,
    lockedAt: overrides.lockedAt || null,
    
    // BaseEntity properties for sync and audit tracking
    createdAt: baseTimestamp,
    updatedAt: baseTimestamp,
    syncStatus: overrides.syncStatus || SyncStatus.SYNCED,
    
    ...overrides
  };
};

/**
 * Factory function to create a mock DailyAttendance object with aggregated class attendance 
 * for testing daily attendance workflows with comprehensive metrics and compliance tracking.
 * 
 * @param classId - Class identifier for attendance summary
 * @param date - Date for attendance summary
 * @param overrides - Partial DailyAttendance to override default values
 * @returns Complete DailyAttendance object with realistic class attendance summary and metrics
 */
export const createMockDailyAttendance = (
  classId: string,
  date: Date,
  overrides: Partial<DailyAttendance> = {}
): DailyAttendance => {
  const baseTimestamp = Date.now();
  const studentCount = 25; // Typical class size
  const presentCount = overrides.presentCount || Math.floor(studentCount * 0.85); // 85% attendance rate
  const absentCount = overrides.absentCount || Math.floor(studentCount * 0.10); // 10% absent
  const tardyCount = overrides.tardyCount || Math.floor(studentCount * 0.05); // 5% tardy
  
  // Generate mock attendance records for the class
  const mockRecords: AttendanceRecord[] = [];
  for (let i = 0; i < studentCount; i++) {
    let status = AttendanceStatus.PRESENT;
    if (i < absentCount) status = AttendanceStatus.ABSENT;
    else if (i < absentCount + tardyCount) status = AttendanceStatus.TARDY;
    
    mockRecords.push(createMockAttendanceRecord({
      studentId: `STU${(i + 1).toString().padStart(3, '0')}`,
      classId,
      attendanceDate: date,
      status,
      minutesLate: status === AttendanceStatus.TARDY ? Math.floor(Math.random() * 20) + 5 : 0
    }));
  }
  
  return {
    // Core daily attendance identification
    date,
    classId,
    className: overrides.className || 'Mathematics - Grade 5',
    teacherId: overrides.teacherId || MOCK_TEACHER_ID,
    
    // Attendance records and metrics
    attendanceRecords: mockRecords,
    totalStudents: studentCount,
    presentCount,
    absentCount,
    tardyCount,
    excusedAbsentCount: overrides.excusedAbsentCount || Math.floor(absentCount * 0.6),
    unexcusedAbsentCount: overrides.unexcusedAbsentCount || Math.ceil(absentCount * 0.4),
    
    // Calculated attendance metrics
    attendanceRate: parseFloat(((presentCount + tardyCount) / studentCount * 100).toFixed(2)),
    chronicAbsenteeCount: overrides.chronicAbsenteeCount || 0,
    perfectAttendanceCount: overrides.perfectAttendanceCount || 0,
    
    // Completion and submission status
    isComplete: overrides.isComplete !== undefined ? overrides.isComplete : true,
    submittedAt: overrides.submittedAt || new Date(baseTimestamp),
    submittedBy: overrides.submittedBy || MOCK_TEACHER_ID,
    isLocked: overrides.isLocked || false,
    
    // Educational context
    academicYear: overrides.academicYear || MOCK_ACADEMIC_YEAR,
    semester: overrides.semester || MOCK_SEMESTER,
    gradingPeriod: overrides.gradingPeriod || 'Quarter 1',
    
    // Parent notification tracking
    parentNotificationsGenerated: overrides.parentNotificationsGenerated || absentCount + tardyCount,
    interventionAlertsTriggered: overrides.interventionAlertsTriggered || Math.floor(absentCount * 0.3),
    
    // Additional notes and compliance
    notes: overrides.notes || null,
    
    // BaseEntity properties for sync and audit tracking
    createdAt: baseTimestamp,
    updatedAt: baseTimestamp,
    syncStatus: overrides.syncStatus || SyncStatus.SYNCED,
    
    ...overrides
  };
};

/**
 * Factory function to create a mock BulkAttendanceOperation for testing batch attendance 
 * processing functionality with validation results, error tracking, and educational compliance.
 * 
 * @param operationType - Type of bulk operation to perform
 * @param classId - Target class for bulk operation
 * @param overrides - Partial BulkAttendanceOperation to override default values
 * @returns Complete BulkAttendanceOperation object with validation results and error tracking
 */
export const createMockBulkAttendanceOperation = (
  operationType: BulkAttendanceOperationType,
  classId: string,
  overrides: Partial<BulkAttendanceOperation> = {}
): BulkAttendanceOperation => {
  const baseTimestamp = Date.now();
  const operationId = `BULK_ATT_${Date.now().toString().slice(-8)}`;
  const recordCount = 25; // Typical class size
  
  // Generate attendance records based on operation type
  const attendanceRecords: Partial<AttendanceRecord>[] = [];
  for (let i = 0; i < recordCount; i++) {
    const studentId = `STU${(i + 1).toString().padStart(3, '0')}`;
    let status = AttendanceStatus.PRESENT;
    
    switch (operationType) {
      case BulkAttendanceOperationType.MARK_ALL_PRESENT:
        status = AttendanceStatus.PRESENT;
        break;
      case BulkAttendanceOperationType.MARK_ALL_ABSENT:
        status = AttendanceStatus.ABSENT;
        break;
      case BulkAttendanceOperationType.UPDATE_MULTIPLE:
        // Simulate mixed updates
        status = i % 3 === 0 ? AttendanceStatus.TARDY : AttendanceStatus.PRESENT;
        break;
    }
    
    attendanceRecords.push({
      studentId,
      classId,
      status,
      attendanceDate: CURRENT_DATE
    });
  }
  
  return {
    // Core operation identification and tracking
    operationId,
    operation: operationType,
    classId,
    operationDate: overrides.operationDate || CURRENT_DATE,
    
    // Attendance data for bulk processing
    attendanceRecords,
    totalRecords: recordCount,
    
    // Processing results and validation
    processedRecords: overrides.processedRecords || recordCount - 2, // Simulate some processing issues
    successfulRecords: overrides.successfulRecords || recordCount - 3,
    failedRecords: overrides.failedRecords || 3,
    validationErrors: overrides.validationErrors || [
      {
        studentId: 'STU015',
        field: 'attendanceDate',
        message: 'Attendance already recorded for this date',
        errorCode: 'DUPLICATE_ATTENDANCE'
      },
      {
        studentId: 'STU022',
        field: 'studentId',
        message: 'Student not enrolled in specified class',
        errorCode: 'INVALID_STUDENT_CLASS'
      }
    ],
    
    // Operation metadata and tracking
    performedBy: overrides.performedBy || MOCK_TEACHER_ID,
    performedAt: overrides.performedAt || new Date(baseTimestamp),
    reason: overrides.reason || 'Weekly attendance update',
    requiresApproval: overrides.requiresApproval || false,
    approvedBy: overrides.approvedBy || null,
    approvedAt: overrides.approvedAt || null,
    
    // Educational context and compliance
    academicYear: overrides.academicYear || MOCK_ACADEMIC_YEAR,
    semester: overrides.semester || MOCK_SEMESTER,
    
    // Parent notification flags
    triggerParentNotifications: overrides.triggerParentNotifications !== undefined ? overrides.triggerParentNotifications : true,
    parentNotificationsSent: overrides.parentNotificationsSent || 8,
    
    // Processing status and completion
    status: overrides.status || 'completed',
    completedAt: overrides.completedAt || new Date(baseTimestamp + 5000),
    processingTimeMs: overrides.processingTimeMs || 3500,
    
    // BaseEntity properties for sync and audit tracking
    createdAt: baseTimestamp,
    updatedAt: baseTimestamp + 5000,
    syncStatus: overrides.syncStatus || SyncStatus.SYNCED,
    
    ...overrides
  };
};

/**
 * Factory function to create a mock AttendanceAlert for testing proactive attendance monitoring 
 * and intervention workflows with educational context and stakeholder notification tracking.
 * 
 * @param alertType - Type of attendance alert to generate
 * @param entityId - ID of entity (student, class, school) triggering the alert
 * @param overrides - Partial AttendanceAlert to override default values
 * @returns Complete AttendanceAlert object with intervention recommendations and acknowledgment tracking
 */
export const createMockAttendanceAlert = (
  alertType: AttendanceAlertType,
  entityId: string,
  overrides: Partial<AttendanceAlert> = {}
): AttendanceAlert => {
  const baseTimestamp = Date.now();
  const alertId = `ALERT_${Date.now().toString().slice(-8)}`;
  
  // Determine alert severity based on type
  let severity: AlertSeverity;
  let title: string;
  let description: string;
  let recommendedActions: string[];
  
  switch (alertType) {
    case AttendanceAlertType.CHRONIC_ABSENTEEISM:
      severity = AlertSeverity.HIGH;
      title = 'Chronic Absenteeism Detected';
      description = 'Student has missed more than 10% of school days, triggering chronic absenteeism intervention protocol.';
      recommendedActions = [
        'Schedule parent-teacher conference',
        'Develop attendance improvement plan',
        'Refer to school counselor',
        'Contact social services if necessary'
      ];
      break;
    case AttendanceAlertType.CONSECUTIVE_ABSENCES:
      severity = AlertSeverity.MEDIUM;
      title = 'Consecutive Absences Alert';
      description = 'Student has been absent for 3 consecutive days without excused documentation.';
      recommendedActions = [
        'Contact parent/guardian immediately',
        'Request medical documentation if applicable',
        'Schedule wellness check',
        'Update attendance improvement plan'
      ];
      break;
    case AttendanceAlertType.PERFECT_ATTENDANCE:
      severity = AlertSeverity.LOW;
      title = 'Perfect Attendance Recognition';
      description = 'Student has maintained perfect attendance for the current marking period.';
      recommendedActions = [
        'Send congratulatory letter to parents',
        'Recognize student in school newsletter',
        'Award perfect attendance certificate',
        'Consider for student recognition program'
      ];
      break;
    default:
      severity = AlertSeverity.MEDIUM;
      title = 'Attendance Alert';
      description = 'Attendance pattern requires review and potential intervention.';
      recommendedActions = ['Review attendance pattern', 'Contact parent/guardian'];
  }
  
  return {
    // Core alert identification and tracking
    alertId,
    alertType,
    entityId,
    entityType: overrides.entityType || 'student',
    
    // Alert severity and priority
    severity,
    priority: overrides.priority || (severity === AlertSeverity.HIGH ? 'urgent' : 'normal'),
    
    // Alert content and messaging
    title: overrides.title || title,
    description: overrides.description || description,
    
    // Trigger conditions and thresholds
    triggerValue: overrides.triggerValue || (alertType === AttendanceAlertType.CHRONIC_ABSENTEEISM ? 15.5 : 3),
    thresholdValue: overrides.thresholdValue || (alertType === AttendanceAlertType.CHRONIC_ABSENTEEISM ? 10.0 : 3),
    timeframe: overrides.timeframe || (alertType === AttendanceAlertType.PERFECT_ATTENDANCE ? 'marking_period' : 'current_semester'),
    
    // Educational context and compliance
    academicYear: overrides.academicYear || MOCK_ACADEMIC_YEAR,
    semester: overrides.semester || MOCK_SEMESTER,
    classId: overrides.classId || MOCK_CLASS_IDS[0],
    gradingPeriod: overrides.gradingPeriod || 'Quarter 1',
    
    // Intervention and action tracking
    recommendedActions: overrides.recommendedActions || recommendedActions,
    actionsRequired: overrides.actionsRequired !== undefined ? overrides.actionsRequired : true,
    interventionLevel: overrides.interventionLevel || (severity === AlertSeverity.HIGH ? 'tier_3' : 'tier_1'),
    
    // Status and workflow management
    status: overrides.status || 'active',
    isActive: overrides.isActive !== undefined ? overrides.isActive : true,
    detectedAt: overrides.detectedAt || new Date(baseTimestamp),
    acknowledgedAt: overrides.acknowledgedAt || null,
    acknowledgedBy: overrides.acknowledgedBy || null,
    resolvedAt: overrides.resolvedAt || null,
    resolvedBy: overrides.resolvedBy || null,
    
    // Stakeholder notification tracking
    parentNotificationRequired: overrides.parentNotificationRequired !== undefined ? overrides.parentNotificationRequired : true,
    parentNotificationSent: overrides.parentNotificationSent || false,
    parentNotificationDate: overrides.parentNotificationDate || null,
    staffNotificationSent: overrides.staffNotificationSent || true,
    adminNotificationSent: overrides.adminNotificationSent || (severity === AlertSeverity.HIGH),
    
    // Follow-up and escalation
    followUpRequired: overrides.followUpRequired !== undefined ? overrides.followUpRequired : true,
    followUpDate: overrides.followUpDate || new Date(baseTimestamp + 7 * 24 * 60 * 60 * 1000), // 1 week from now
    escalationLevel: overrides.escalationLevel || 0,
    maxEscalationLevel: overrides.maxEscalationLevel || 3,
    
    // Additional context and notes
    notes: overrides.notes || null,
    
    // BaseEntity properties for sync and audit tracking
    createdAt: baseTimestamp,
    updatedAt: baseTimestamp,
    syncStatus: overrides.syncStatus || SyncStatus.SYNCED,
    
    ...overrides
  };
};

/**
 * Factory function to create AttendanceConflictData for testing sync conflict resolution 
 * in offline-first attendance scenarios with educational context and resolution tracking.
 * 
 * @param localRecord - Local attendance record version
 * @param remoteRecord - Remote/server attendance record version
 * @param conflictType - Type of conflict detected
 * @returns Complete conflict scenario for testing attendance sync resolution mechanisms
 */
export const createAttendanceConflictScenario = (
  localRecord: AttendanceRecord,
  remoteRecord: AttendanceRecord,
  conflictType: AttendanceConflictType
): AttendanceConflictData => {
  const baseTimestamp = Date.now();
  const conflictId = `CONFLICT_${Date.now().toString().slice(-8)}`;
  
  // Determine conflicting fields based on conflict type
  let conflictingFields: string[];
  let resolutionNotes: string;
  
  switch (conflictType) {
    case AttendanceConflictType.STATUS_MISMATCH:
      conflictingFields = ['status'];
      resolutionNotes = 'Attendance status differs between local and remote records. Educational priority rules favor most restrictive status.';
      break;
    case AttendanceConflictType.TIME_DISCREPANCY:
      conflictingFields = ['timeIn', 'timeOut', 'minutesLate'];
      resolutionNotes = 'Time recording discrepancy detected. Server timestamp typically takes precedence for accuracy.';
      break;
    case AttendanceConflictType.EXCUSE_CONFLICT:
      conflictingFields = ['excuse', 'excuseType', 'excuseVerified'];
      resolutionNotes = 'Excuse information conflicts. Manual review required to verify documentation authenticity.';
      break;
    default:
      conflictingFields = ['status', 'timeIn'];
      resolutionNotes = 'General attendance data conflict requiring manual resolution.';
  }
  
  return {
    // Core conflict identification and tracking
    conflictId,
    localRecord,
    remoteRecord,
    conflictType,
    conflictingFields,
    
    // Conflict detection and analysis
    detectedAt: new Date(baseTimestamp),
    conflictHash: `${conflictType}_${localRecord.attendanceId}_${Date.now()}`,
    severity: conflictType === AttendanceConflictType.STATUS_MISMATCH ? 'high' : 'medium',
    
    // Educational context and compliance impact
    academicYear: localRecord.academicYear,
    semester: localRecord.semester,
    affectsGrading: conflictType === AttendanceConflictType.STATUS_MISMATCH,
    requiresParentNotification: conflictType !== AttendanceConflictType.TIME_DISCREPANCY,
    
    // Resolution strategy and tracking
    resolutionStrategy: conflictType === AttendanceConflictType.EXCUSE_CONFLICT ? 'manual_review' : 'educational_priority',
    autoResolvable: conflictType === AttendanceConflictType.TIME_DISCREPANCY,
    manualReviewRequired: conflictType === AttendanceConflictType.EXCUSE_CONFLICT,
    resolvedAt: null,
    resolvedBy: null,
    resolutionNotes,
    
    // Stakeholder impact and notification
    impactedStakeholders: ['teacher', 'parent', 'student'],
    teacherReviewRequired: true,
    parentNotificationRequired: conflictType === AttendanceConflictType.STATUS_MISMATCH,
    adminEscalationRequired: false,
    
    // Conflict expiration and urgency
    expiresAt: new Date(baseTimestamp + 24 * 60 * 60 * 1000), // 24 hours to resolve
    urgencyLevel: conflictType === AttendanceConflictType.STATUS_MISMATCH ? 'high' : 'medium',
    
    // User context for resolution decision tracking
    userContext: {
      userId: MOCK_TEACHER_ID,
      userRole: UserRole.TEACHER,
      deviceType: 'tablet',
      networkStatus: 'offline_sync',
      timestamp: baseTimestamp
    },
    
    // Additional metadata
    metadata: {
      syncBatchId: `SYNC_${Date.now().toString().slice(-6)}`,
      attemptCount: 1,
      lastSyncAttempt: new Date(baseTimestamp - 1000),
      conflictSource: 'offline_sync'
    }
  };
};

/**
 * Generate a comprehensive set of related attendance data including records, summaries, 
 * alerts, and reports for testing complex attendance management scenarios and analytics.
 * 
 * @param dayCount - Number of days to generate data for
 * @param classIds - Array of class IDs to generate data for
 * @param options - Additional options for data generation
 * @returns Object containing arrays of attendance records, daily summaries, alerts, and metrics
 */
export const generateAttendanceDataSet = (
  dayCount: number,
  classIds: string[],
  options: {
    includeWeekends?: boolean;
    chronicAbsenteeismRate?: number;
    perfectAttendanceRate?: number;
    averageAttendanceRate?: number;
    includeConflicts?: boolean;
    includeBulkOperations?: boolean;
  } = {}
): {
  attendanceRecords: AttendanceRecord[];
  dailyAttendance: DailyAttendance[];
  attendanceAlerts: AttendanceAlert[];
  bulkOperations: BulkAttendanceOperation[];
  attendanceConflicts: AttendanceConflictData[];
  performanceMetrics: any;
} => {
  const {
    includeWeekends = false,
    chronicAbsenteeismRate = 0.05, // 5% of students
    perfectAttendanceRate = 0.15, // 15% of students
    averageAttendanceRate = 0.85, // 85% average attendance
    includeConflicts = true,
    includeBulkOperations = true
  } = options;
  
  const attendanceRecords: AttendanceRecord[] = [];
  const dailyAttendance: DailyAttendance[] = [];
  const attendanceAlerts: AttendanceAlert[] = [];
  const bulkOperations: BulkAttendanceOperation[] = [];
  const attendanceConflicts: AttendanceConflictData[] = [];
  
  const baseDate = new Date(CURRENT_DATE);
  const studentsPerClass = 25;
  
  // Generate attendance data for each day and class combination
  for (let day = 0; day < dayCount; day++) {
    const currentDate = new Date(baseDate);
    currentDate.setDate(baseDate.getDate() - day);
    
    // Skip weekends unless explicitly requested
    if (!includeWeekends && (currentDate.getDay() === 0 || currentDate.getDay() === 6)) {
      continue;
    }
    
    classIds.forEach((classId) => {
      // Generate daily attendance summary
      const dailySummary = createMockDailyAttendance(classId, currentDate, {
        attendanceRate: averageAttendanceRate * 100 + (Math.random() - 0.5) * 20 // Add some variance
      });
      dailyAttendance.push(dailySummary);
      
      // Add individual attendance records
      attendanceRecords.push(...dailySummary.attendanceRecords);
      
      // Generate occasional bulk operations
      if (includeBulkOperations && Math.random() < 0.1) { // 10% chance per day/class
        const bulkOp = createMockBulkAttendanceOperation(
          BulkAttendanceOperationType.MARK_ALL_PRESENT,
          classId,
          { operationDate: currentDate }
        );
        bulkOperations.push(bulkOp);
      }
      
      // Generate alerts based on patterns
      if (Math.random() < chronicAbsenteeismRate) {
        const chronicallyAbsentStudent = `STU${Math.floor(Math.random() * studentsPerClass + 1).toString().padStart(3, '0')}`;
        const alert = createMockAttendanceAlert(
          AttendanceAlertType.CHRONIC_ABSENTEEISM,
          chronicallyAbsentStudent,
          { classId, detectedAt: currentDate }
        );
        attendanceAlerts.push(alert);
      }
      
      if (Math.random() < perfectAttendanceRate / 30) { // Lower daily probability
        const perfectAttendanceStudent = `STU${Math.floor(Math.random() * studentsPerClass + 1).toString().padStart(3, '0')}`;
        const alert = createMockAttendanceAlert(
          AttendanceAlertType.PERFECT_ATTENDANCE,
          perfectAttendanceStudent,
          { classId, detectedAt: currentDate }
        );
        attendanceAlerts.push(alert);
      }
    });
  }
  
  // Generate sync conflicts if requested
  if (includeConflicts && attendanceRecords.length > 0) {
    for (let i = 0; i < Math.min(5, attendanceRecords.length); i++) {
      const record = attendanceRecords[i];
      const conflictRecord = { ...record, status: AttendanceStatus.ABSENT }; // Create conflict
      const conflict = createAttendanceConflictScenario(
        record,
        conflictRecord,
        AttendanceConflictType.STATUS_MISMATCH
      );
      attendanceConflicts.push(conflict);
    }
  }
  
  // Calculate performance metrics
  const totalRecords = attendanceRecords.length;
  const presentRecords = attendanceRecords.filter(r => r.status === AttendanceStatus.PRESENT).length;
  const absentRecords = attendanceRecords.filter(r => r.status === AttendanceStatus.ABSENT).length;
  const tardyRecords = attendanceRecords.filter(r => r.status === AttendanceStatus.TARDY).length;
  
  const performanceMetrics = {
    totalRecords,
    overallAttendanceRate: parseFloat(((presentRecords + tardyRecords) / totalRecords * 100).toFixed(2)),
    absenteeismRate: parseFloat((absentRecords / totalRecords * 100).toFixed(2)),
    tardyRate: parseFloat((tardyRecords / totalRecords * 100).toFixed(2)),
    alertsGenerated: attendanceAlerts.length,
    conflictsDetected: attendanceConflicts.length,
    bulkOperationsPerformed: bulkOperations.length,
    dataGenerationCompleted: new Date()
  };
  
  return {
    attendanceRecords,
    dailyAttendance,
    attendanceAlerts,
    bulkOperations,
    attendanceConflicts,
    performanceMetrics
  };
};

// =====================================
// PREDEFINED MOCK DATA EXPORTS
// =====================================

/**
 * Mock attendance record for present student testing standard daily attendance scenarios
 */
export const mockAttendanceRecordPresent: AttendanceRecord = createMockAttendanceRecord({
  status: AttendanceStatus.PRESENT,
  timeIn: new Date(`${CURRENT_DATE.toISOString().split('T')[0]}T${SCHOOL_START_TIME}`),
  minutesLate: 0,
  notes: 'On time arrival, active participation in class'
});

/**
 * Mock attendance record for absent student testing absence tracking and parent notification workflows
 */
export const mockAttendanceRecordAbsent: AttendanceRecord = createMockAttendanceRecord({
  status: AttendanceStatus.ABSENT,
  timeIn: null,
  timeOut: null,
  excuse: null,
  parentNotificationSent: true,
  parentNotificationDate: new Date(),
  parentNotificationMethod: 'email',
  requiresIntervention: true,
  notes: 'Unexcused absence, parent contacted via email'
});

/**
 * Mock attendance record for tardy student testing tardiness tracking and timing calculations
 */
export const mockAttendanceRecordTardy: AttendanceRecord = createMockAttendanceRecord({
  status: AttendanceStatus.TARDY,
  timeIn: new Date(`${CURRENT_DATE.toISOString().split('T')[0]}T08:15:00`), // 15 minutes late
  minutesLate: 15,
  excuse: 'Bus delay due to weather conditions',
  excuseType: ExcuseType.SCHOOL_APPROVED,
  excuseVerified: true,
  notes: 'Verified bus delay, excused tardiness'
});

/**
 * Mock attendance record for excused absence testing excuse validation and documentation workflows
 */
export const mockAttendanceRecordExcused: AttendanceRecord = createMockAttendanceRecord({
  status: AttendanceStatus.EXCUSED_ABSENT,
  timeIn: null,
  timeOut: null,
  excuse: 'Medical appointment with pediatrician',
  excuseType: ExcuseType.MEDICAL_APPOINTMENT,
  excuseDocumentation: 'doctor_note_20241115.pdf',
  excuseVerified: true,
  excuseApprovedBy: 'NURSE001',
  parentNotificationSent: false, // No notification needed for excused absence
  impactsAcademicStanding: false,
  notes: 'Excused medical absence with doctor verification'
});

/**
 * Mock daily attendance with complete class attendance for testing daily summary and reporting
 */
export const mockDailyAttendanceComplete: DailyAttendance = createMockDailyAttendance(
  MOCK_CLASS_IDS[0],
  CURRENT_DATE,
  {
    isComplete: true,
    presentCount: 22,
    absentCount: 2,
    tardyCount: 1,
    attendanceRate: 92.0,
    parentNotificationsGenerated: 3
  }
);

/**
 * Mock daily attendance with incomplete class attendance for testing workflow validation and reminders
 */
export const mockDailyAttendancePartial: DailyAttendance = createMockDailyAttendance(
  MOCK_CLASS_IDS[1],
  CURRENT_DATE,
  {
    isComplete: false,
    presentCount: 15,
    absentCount: 0,
    tardyCount: 0,
    attendanceRate: 60.0, // Only partial class recorded
    submittedAt: null,
    parentNotificationsGenerated: 0
  }
);

/**
 * Mock bulk operation marking entire class present for testing batch attendance processing
 */
export const mockBulkAttendanceMarkAllPresent: BulkAttendanceOperation = createMockBulkAttendanceOperation(
  BulkAttendanceOperationType.MARK_ALL_PRESENT,
  MOCK_CLASS_IDS[0],
  {
    reason: 'Field trip day - all students confirmed present at departure',
    successfulRecords: 25,
    failedRecords: 0,
    validationErrors: [],
    triggerParentNotifications: false
  }
);

/**
 * Mock bulk operation with validation errors for testing error handling and user feedback
 */
export const mockBulkAttendanceWithErrors: BulkAttendanceOperation = createMockBulkAttendanceOperation(
  BulkAttendanceOperationType.UPDATE_MULTIPLE,
  MOCK_CLASS_IDS[2],
  {
    successfulRecords: 20,
    failedRecords: 5,
    validationErrors: [
      {
        studentId: 'STU003',
        field: 'status',
        message: 'Cannot change attendance status after grading period lock',
        errorCode: 'GRADING_PERIOD_LOCKED'
      },
      {
        studentId: 'STU007',
        field: 'attendanceDate',
        message: 'Attendance date is outside current academic year',
        errorCode: 'INVALID_ACADEMIC_YEAR'
      }
    ]
  }
);

/**
 * Mock daily attendance report for testing standard reporting workflows and export functionality
 */
export const mockAttendanceReportDaily: AttendanceReport = {
  reportId: `RPT_DAILY_${Date.now().toString().slice(-6)}`,
  reportType: AttendanceReportType.DAILY_SUMMARY,
  generatedAt: new Date(),
  generatedBy: MOCK_TEACHER_ID,
  reportPeriod: {
    startDate: CURRENT_DATE,
    endDate: CURRENT_DATE
  },
  filters: {
    classIds: [MOCK_CLASS_IDS[0]],
    includeExcusedAbsences: true,
    includeTardiness: true,
    dateRange: {
      startDate: CURRENT_DATE,
      endDate: CURRENT_DATE
    }
  } as AttendanceFilter,
  summary: {
    totalStudents: 25,
    averageAttendanceRate: 88.5,
    totalAbsences: 15,
    excusedAbsences: 9,
    unexcusedAbsences: 6,
    tardyInstances: 8,
    perfectAttendanceStudents: 4,
    chronicAbsenteeStudents: 1,
    parentNotificationsSent: 11,
    interventionAlertsTriggered: 3
  } as AttendanceSummary,
  data: [],
  format: 'pdf',
  isScheduled: false,
  status: 'completed'
};

/**
 * Mock chronic absenteeism report for testing intervention identification and support workflows
 */
export const mockAttendanceReportChronicAbsenteeism: AttendanceReport = {
  reportId: `RPT_CHRONIC_${Date.now().toString().slice(-6)}`,
  reportType: AttendanceReportType.CHRONIC_ABSENTEEISM,
  generatedAt: new Date(),
  generatedBy: 'COUNSELOR001',
  reportPeriod: {
    startDate: new Date(CURRENT_DATE.getTime() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
    endDate: CURRENT_DATE
  },
  filters: {
    classIds: MOCK_CLASS_IDS,
    chronicAbsenteeismThreshold: 10.0, // 10% threshold
    includeInterventionHistory: true
  } as AttendanceFilter,
  summary: {
    totalStudents: 75, // Across 3 classes
    chronicAbsenteeStudents: 8,
    averageAbsenceRate: 15.2,
    studentsRequiringTier1: 5,
    studentsRequiringTier2: 2,
    studentsRequiringTier3: 1,
    interventionPlansActive: 6,
    parentConferencesPending: 3
  } as AttendanceSummary,
  data: [],
  format: 'excel',
  isScheduled: true,
  status: 'completed',
  scheduledFrequency: 'weekly'
};

/**
 * Mock chronic absenteeism alert for testing proactive intervention and parent engagement workflows
 */
export const mockAttendanceAlertChronicAbsence: AttendanceAlert = createMockAttendanceAlert(
  AttendanceAlertType.CHRONIC_ABSENTEEISM,
  'STU012',
  {
    severity: AlertSeverity.HIGH,
    triggerValue: 18.5, // 18.5% absence rate
    thresholdValue: 10.0, // 10% threshold
    recommendedActions: [
      'Schedule immediate parent conference',
      'Develop individualized attendance improvement plan',
      'Refer to school social worker',
      'Consider transportation assistance evaluation',
      'Implement daily check-in protocol'
    ],
    interventionLevel: 'tier_2',
    parentNotificationRequired: true,
    followUpRequired: true
  }
);

/**
 * Mock perfect attendance alert for testing positive recognition and celebration workflows
 */
export const mockAttendanceAlertPerfectAttendance: AttendanceAlert = createMockAttendanceAlert(
  AttendanceAlertType.PERFECT_ATTENDANCE,
  'STU018',
  {
    severity: AlertSeverity.LOW,
    triggerValue: 100.0, // 100% attendance rate
    timeframe: 'semester',
    recommendedActions: [
      'Send congratulatory certificate home',
      'Feature student in school newsletter',
      'Award perfect attendance medal',
      'Invite to principal recognition breakfast',
      'Add to honor roll announcement'
    ],
    interventionLevel: 'recognition',
    parentNotificationRequired: true,
    actionsRequired: false,
    followUpRequired: false
  }
);

/**
 * Mock attendance status conflict for testing sync conflict resolution in offline-first scenarios
 */
export const mockAttendanceConflictStatus: AttendanceConflictData = createAttendanceConflictScenario(
  createMockAttendanceRecord({ status: AttendanceStatus.PRESENT, recordedBy: MOCK_TEACHER_ID }),
  createMockAttendanceRecord({ status: AttendanceStatus.ABSENT, recordedBy: 'SUBSTITUTE001' }),
  AttendanceConflictType.STATUS_MISMATCH
);

/**
 * Mock attendance time conflict for testing timestamp resolution and accuracy validation
 */
export const mockAttendanceConflictTime: AttendanceConflictData = createAttendanceConflictScenario(
  createMockAttendanceRecord({ 
    timeIn: new Date(`${CURRENT_DATE.toISOString().split('T')[0]}T08:05:00`),
    minutesLate: 5 
  }),
  createMockAttendanceRecord({ 
    timeIn: new Date(`${CURRENT_DATE.toISOString().split('T')[0]}T08:10:00`),
    minutesLate: 10 
  }),
  AttendanceConflictType.TIME_DISCREPANCY
);

/**
 * Mock attendance excuse conflict for testing excuse validation and documentation conflict resolution
 */
export const mockAttendanceConflictExcuse: AttendanceConflictData = createAttendanceConflictScenario(
  createMockAttendanceRecord({
    excuse: 'Doctor appointment',
    excuseType: ExcuseType.MEDICAL_APPOINTMENT,
    excuseVerified: false
  }),
  createMockAttendanceRecord({
    excuse: 'Family emergency',
    excuseType: ExcuseType.FAMILY_EMERGENCY,
    excuseVerified: true,
    excuseApprovedBy: 'PRINCIPAL001'
  }),
  AttendanceConflictType.EXCUSE_CONFLICT
);

/**
 * Mock weekly attendance dataset for testing week-level analytics and pattern recognition
 */
export const mockWeeklyAttendanceData: AttendanceRecord[] = generateAttendanceDataSet(
  7, // 7 days
  [MOCK_CLASS_IDS[0]],
  { includeWeekends: false, averageAttendanceRate: 0.87 }
).attendanceRecords;

/**
 * Mock monthly attendance dataset for testing month-level reporting and trend analysis
 */
export const mockMonthlyAttendanceData: AttendanceRecord[] = generateAttendanceDataSet(
  30, // 30 days
  MOCK_CLASS_IDS,
  { 
    includeWeekends: false, 
    chronicAbsenteeismRate: 0.08,
    perfectAttendanceRate: 0.12,
    averageAttendanceRate: 0.85 
  }
).attendanceRecords;

/**
 * Mock attendance data with recognizable patterns for testing pattern detection and analytics
 */
export const mockAttendanceDataWithPatterns: AttendanceRecord[] = [
  // Perfect attendance pattern
  ...Array.from({ length: 20 }, (_, i) => createMockAttendanceRecord({
    studentId: 'STU001',
    status: AttendanceStatus.PRESENT,
    attendanceDate: new Date(CURRENT_DATE.getTime() - i * 24 * 60 * 60 * 1000)
  })),
  // Chronic absenteeism pattern
  ...Array.from({ length: 20 }, (_, i) => createMockAttendanceRecord({
    studentId: 'STU002',
    status: i % 3 === 0 ? AttendanceStatus.ABSENT : AttendanceStatus.PRESENT, // 33% absence rate
    attendanceDate: new Date(CURRENT_DATE.getTime() - i * 24 * 60 * 60 * 1000)
  })),
  // Improving attendance pattern
  ...Array.from({ length: 20 }, (_, i) => createMockAttendanceRecord({
    studentId: 'STU003',
    status: i < 10 && i % 2 === 0 ? AttendanceStatus.ABSENT : AttendanceStatus.PRESENT,
    attendanceDate: new Date(CURRENT_DATE.getTime() - i * 24 * 60 * 60 * 1000)
  }))
];

/**
 * Array of invalid attendance data for testing validation rules and error handling scenarios
 */
export const mockInvalidAttendanceData: Partial<AttendanceRecord>[] = [
  // Missing required fields
  {
    attendanceId: 'INVALID001',
    // Missing studentId, classId, status, attendanceDate
  },
  // Invalid date (future date beyond threshold)
  {
    attendanceId: 'INVALID002',
    studentId: 'STU001',
    classId: 'CLS001',
    status: AttendanceStatus.PRESENT,
    attendanceDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year in future
  },
  // Invalid time relationships
  {
    attendanceId: 'INVALID003',
    studentId: 'STU002',
    classId: 'CLS001',
    status: AttendanceStatus.PRESENT,
    attendanceDate: CURRENT_DATE,
    timeIn: new Date(`${CURRENT_DATE.toISOString().split('T')[0]}T10:00:00`),
    timeOut: new Date(`${CURRENT_DATE.toISOString().split('T')[0]}T08:00:00`) // Time out before time in
  },
  // Invalid excuse type for status
  {
    attendanceId: 'INVALID004',
    studentId: 'STU003',
    classId: 'CLS001',
    status: AttendanceStatus.PRESENT, // Present status with excuse
    attendanceDate: CURRENT_DATE,
    excuse: 'Was sick but came anyway',
    excuseType: ExcuseType.ILLNESS
  }
];