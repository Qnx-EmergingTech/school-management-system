/**
 * Comprehensive TypeScript type definitions for attendance management in the offline-first School Management System PWA.
 * Implements daily attendance tracking, bulk operations, real-time reporting, and educational compliance with FERPA audit trails.
 * Designed for mobile-first teacher interfaces with offline capability, parent notifications, and comprehensive attendance analytics
 * for educational decision-making. Provides complete type safety for attendance workflows, conflict resolution, import/export operations,
 * and educational data synchronization with comprehensive compliance and audit trail support.
 *
 * @fileoverview Attendance management types for educational PWA with offline-first support and FERPA compliance
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// Import student entity types for attendance tracking and student status validation
import { Student, StudentStatus } from './student';

// Import class entity types for attendance context and class roster management
import { Class, ClassStatus } from './class';

// Import staff entity types for identifying attendance recorders and role-based access validation
import { Staff, ClassRole } from './staff';

// Import synchronization status tracking for offline-first attendance operations
import { SyncStatus, ConflictResolutionStrategy, EducationalConflictRules } from './sync';

// Import user roles and audit actions for attendance access control and FERPA-compliant audit logging
import { UserRole, AuditAction } from './auth';

// Global configuration constants for attendance management system constraints and operational parameters
export const ATTENDANCE_SYNC_PRIORITY = 'high'; // High priority for attendance data synchronization
export const DEFAULT_ATTENDANCE_STATUS = 'present'; // Default status for new attendance records
export const MAX_BULK_ATTENDANCE_SIZE = 200; // Maximum number of records in bulk attendance operations
export const ATTENDANCE_CUTOFF_TIME = '10:00:00'; // Daily cutoff time for attendance recording (HH:MM:SS format)
export const TARDINESS_GRACE_PERIOD_MINUTES = 5; // Grace period in minutes before marking student as tardy

/**
 * Base entity interface with common properties for attendance database operations, sync tracking, and audit trails
 * in educational attendance management. Provides foundational properties for all attendance-related entities
 * with offline-first PWA support and comprehensive sync status tracking for educational compliance.
 */
export interface BaseEntity {
  // Audit trail timestamps using Unix timestamps for cross-platform compatibility and offline operations
  createdAt: number;
  updatedAt: number;
  // Synchronization status for offline-first PWA operations with conflict resolution support
  syncStatus: SyncStatus;
}

/**
 * Comprehensive attendance status enumeration for daily attendance tracking with all educational scenarios
 * covering standard attendance states, excused absences, and special educational circumstances for accurate
 * educational tracking and reporting compliance with state and district attendance requirements.
 */
export enum AttendanceStatus {
  PRESENT = 'present', // Student is present and accounted for
  ABSENT = 'absent', // Student is absent without excuse
  TARDY = 'tardy', // Student arrived late but is present
  EXCUSED_ABSENT = 'excused_absent', // Student absence is excused with valid reason
  EXCUSED_TARDY = 'excused_tardy', // Student tardiness is excused with valid reason
  PARTIAL_DAY = 'partial_day', // Student present for part of the day
  EARLY_DISMISSAL = 'early_dismissal', // Student dismissed early with permission
  SUSPENDED = 'suspended', // Student is suspended and not permitted on campus
  OUT_OF_SCHOOL = 'out_of_school', // Student is out of school for official reasons
  FIELD_TRIP = 'field_trip' // Student is on approved educational field trip
}

/**
 * Standardized excuse type enumeration for educational absence classification and compliance reporting
 * providing comprehensive categorization of valid absence reasons for educational record keeping
 * and state reporting requirements with clear excuse documentation standards.
 */
export enum ExcuseType {
  ILLNESS = 'illness', // Student illness requiring absence
  MEDICAL_APPOINTMENT = 'medical_appointment', // Scheduled medical or dental appointment
  FAMILY_EMERGENCY = 'family_emergency', // Family emergency requiring student absence
  RELIGIOUS_OBSERVANCE = 'religious_observance', // Religious holiday or observance
  COURT_APPEARANCE = 'court_appearance', // Legal court appearance or obligation
  TRANSPORTATION_ISSUE = 'transportation_issue', // Transportation failure or delay
  WEATHER_EMERGENCY = 'weather_emergency', // Severe weather preventing attendance
  SCHOOL_APPROVED = 'school_approved', // School-approved educational activity
  OTHER = 'other' // Other valid excuse with documentation
}

/**
 * Main attendance record interface extending BaseEntity with comprehensive daily attendance tracking,
 * timing information, excuse management, notifications, and audit trail for educational compliance.
 * Supports offline-first operations with complete metadata for FERPA-compliant record keeping
 * and seamless synchronization across devices and platforms.
 */
export interface AttendanceRecord extends BaseEntity {
  // Primary attendance record identification
  attendanceId: string; // Unique attendance record identifier
  studentId: string; // Reference to student entity for attendance tracking
  classId: string; // Reference to class entity for attendance context

  // Temporal attendance information
  attendanceDate: Date; // Date of attendance record for daily tracking
  
  // Attendance status and timing
  status: AttendanceStatus; // Current attendance status from comprehensive enumeration
  timeIn: Date | null; // Actual arrival time for precise attendance tracking
  timeOut: Date | null; // Actual departure time for comprehensive daily tracking
  minutesLate: number; // Number of minutes late for tardiness calculation
  
  // Excuse and justification management
  excuseType: ExcuseType | null; // Type of excuse if attendance is excused
  excuseNote: string | null; // Detailed excuse explanation and justification
  excuseDocumentId: string | null; // Reference to supporting excuse documentation
  notes: string | null; // Additional notes or comments about attendance
  
  // Record management and audit trail
  recordedBy: string; // Staff ID of person who recorded attendance
  recordedAt: Date; // Timestamp when attendance was recorded
  modifiedBy: string | null; // Staff ID of person who last modified record
  modifiedAt: Date | null; // Timestamp of last modification for audit trail
  
  // Educational context and classification
  academicYear: string; // Academic year for temporal attendance organization
  semester: string | null; // Semester classification for academic calendar alignment
  
  // Administrative controls and notifications
  isLocked: boolean; // Whether attendance record is locked from further changes
  parentNotified: boolean; // Whether parent/guardian has been notified of absence
  notificationSentAt: Date | null; // Timestamp when parent notification was sent
}

/**
 * Daily attendance summary interface aggregating all student attendance records for a class
 * with comprehensive counts, rates, and completion status for educational administration
 * and real-time classroom management with submission tracking and administrative controls.
 */
export interface DailyAttendance {
  // Daily attendance identification and context
  date: Date; // Date for this daily attendance summary
  classId: string; // Class identifier for attendance context
  
  // Attendance record collection and aggregation
  attendanceRecords: AttendanceRecord[]; // Complete array of individual attendance records
  
  // Statistical summary and counts
  totalStudents: number; // Total number of students enrolled in class
  presentCount: number; // Number of students marked as present
  absentCount: number; // Number of students marked as absent
  tardyCount: number; // Number of students marked as tardy
  excusedCount: number; // Number of students with excused absences
  attendanceRate: number; // Calculated attendance rate as percentage (0-100)
  
  // Administrative status and workflow
  isComplete: boolean; // Whether attendance has been completed for all students
  submittedBy: string | null; // Staff ID of person who submitted daily attendance
  submittedAt: Date | null; // Timestamp when daily attendance was submitted
  isLocked: boolean; // Whether daily attendance is locked from further changes
  lockReason: string | null; // Reason for locking daily attendance record
}

/**
 * Bulk attendance operation types enumeration for efficient classroom attendance management workflows
 * providing comprehensive batch processing options for common attendance scenarios and administrative
 * efficiency with support for various classroom management strategies and data import workflows.
 */
export enum BulkAttendanceOperationType {
  MARK_ALL_PRESENT = 'mark_all_present', // Mark entire class as present efficiently
  MARK_ALL_ABSENT = 'mark_all_absent', // Mark entire class as absent for emergency situations
  UPDATE_MULTIPLE = 'update_multiple', // Update multiple specific attendance records
  COPY_FROM_PREVIOUS_DAY = 'copy_from_previous_day', // Copy attendance pattern from previous day
  IMPORT_FROM_FILE = 'import_from_file' // Import attendance data from external file
}

/**
 * Bulk attendance operations interface for efficient batch processing of attendance records
 * with comprehensive validation, notification management, and error tracking for large-scale
 * attendance management operations with educational workflow coordination and audit compliance.
 */
export interface BulkAttendanceOperation {
  // Bulk operation identification and metadata
  operationId: string; // Unique identifier for this bulk operation
  classId: string; // Class context for bulk attendance operation
  date: Date; // Date for bulk attendance processing
  
  // Operation configuration and data
  operation: BulkAttendanceOperationType; // Type of bulk operation to perform
  attendanceRecords: Partial<AttendanceRecord>[]; // Attendance records to process in bulk
  defaultStatus: AttendanceStatus; // Default attendance status for bulk operations
  
  // Operation execution tracking
  performedBy: string; // Staff ID of person performing bulk operation
  performedAt: Date; // Timestamp when bulk operation was performed
  reason: string | null; // Reason or justification for bulk operation
  
  // Operation configuration and controls
  validateFirst: boolean; // Whether to validate records before processing
  notifyParents: boolean; // Whether to send parent notifications for changes
  
  // Operation results and error tracking
  successCount: number; // Number of successfully processed records
  failureCount: number; // Number of failed processing attempts
  errors: AttendanceValidationError[]; // Collection of validation errors encountered
}

/**
 * Comprehensive filter interface for attendance queries with educational context, date ranges,
 * and administrative controls for flexible attendance data retrieval and reporting with support
 * for complex educational filtering scenarios and compliance reporting requirements.
 */
export interface AttendanceFilter {
  // Student and class filtering
  studentIds?: string[]; // Filter by specific student identifiers
  classIds?: string[]; // Filter by specific class identifiers
  
  // Attendance status and type filtering
  status?: AttendanceStatus[]; // Filter by attendance status values
  excuseType?: ExcuseType[]; // Filter by excuse type categories
  
  // Temporal filtering and academic context
  dateRange?: DateRange; // Filter by specific date range
  academicYear?: string; // Filter by academic year
  semester?: string; // Filter by semester or term
  
  // Administrative and workflow filtering
  includeLocked?: boolean; // Whether to include locked attendance records
  recordedBy?: string; // Filter by staff member who recorded attendance
  parentNotified?: boolean | null; // Filter by parent notification status
}

/**
 * Attendance report type enumeration covering daily operations, analytics, interventions,
 * and compliance for comprehensive educational monitoring with specialized report types
 * for different stakeholder needs and educational administrative requirements.
 */
export enum AttendanceReportType {
  DAILY_SUMMARY = 'daily_summary', // Daily attendance summary for operational management
  WEEKLY_SUMMARY = 'weekly_summary', // Weekly attendance summary for trend analysis
  MONTHLY_SUMMARY = 'monthly_summary', // Monthly attendance summary for administrative review
  STUDENT_DETAIL = 'student_detail', // Individual student attendance detail report
  CLASS_DETAIL = 'class_detail', // Class-level attendance detail and analysis
  CHRONIC_ABSENTEEISM = 'chronic_absenteeism', // Chronic absenteeism identification report
  PERFECT_ATTENDANCE = 'perfect_attendance', // Perfect attendance recognition report
  TARDINESS_REPORT = 'tardiness_report', // Tardiness analysis and intervention report
  PARENT_NOTIFICATION = 'parent_notification', // Parent notification summary report
  COMPLIANCE_AUDIT = 'compliance_audit' // Educational compliance audit report
}

/**
 * Structured attendance report data containing records, summaries, trends, and alerts
 * for comprehensive educational analysis with multi-dimensional data organization
 * supporting various analytical perspectives and educational decision-making requirements.
 */
export interface AttendanceReportData {
  // Raw attendance data and records
  records: AttendanceRecord[]; // Complete collection of attendance records
  
  // Summary data and aggregations
  dailySummaries: DailyAttendance[]; // Daily attendance summaries for temporal analysis
  studentSummaries: StudentAttendanceSummary[]; // Per-student attendance summaries
  classSummaries: ClassAttendanceSummary[]; // Per-class attendance summaries
  
  // Analytical data and insights
  trends: AttendanceTrend[]; // Attendance trend analysis and patterns
  alerts: AttendanceAlert[]; // Active attendance alerts and notifications
}

/**
 * Comprehensive attendance report interface with multiple report types, filters, summaries,
 * and automated scheduling for educational administration with flexible report generation
 * and distribution supporting various stakeholder communication and compliance needs.
 */
export interface AttendanceReport {
  // Report identification and metadata
  reportId: string; // Unique report identifier for tracking and reference
  reportType: AttendanceReportType; // Type of attendance report being generated
  title: string; // Human-readable report title for display
  description: string; // Detailed report description and purpose
  
  // Report configuration and parameters
  filters: AttendanceFilter; // Applied filters for report data selection
  dateRange: DateRange; // Date range covered by this report
  
  // Report generation tracking
  generatedBy: string; // Staff ID of person who generated the report
  generatedAt: Date; // Timestamp when report was generated
  
  // Report content and results
  data: AttendanceReportData; // Complete structured report data
  summary: AttendanceSummary; // Executive summary statistics
  
  // Report distribution and formats
  exportFormats: ReportExportFormat[]; // Available export formats for report
  
  // Automated reporting configuration
  isScheduled: boolean; // Whether report is part of scheduled reporting
  scheduleFrequency: ReportFrequency | null; // Frequency for automated report generation
}

/**
 * Comprehensive attendance summary statistics for educational reporting and performance analysis
 * with comprehensive metrics covering all aspects of attendance monitoring and educational
 * accountability with support for various educational performance indicators and benchmarks.
 */
export interface AttendanceSummary {
  // Temporal and enrollment context
  totalDays: number; // Total number of school days in reporting period
  totalStudents: number; // Total number of students included in summary
  totalRecords: number; // Total number of attendance records processed
  
  // Attendance counts and statistics
  presentCount: number; // Total number of present attendance records
  absentCount: number; // Total number of absent attendance records
  tardyCount: number; // Total number of tardy attendance records
  excusedCount: number; // Total number of excused attendance records
  
  // Calculated performance metrics
  overallAttendanceRate: number; // Overall attendance rate as percentage
  averageDailyAttendance: number; // Average daily attendance rate
  
  // Special population indicators
  chronicallyAbsentStudents: number; // Number of chronically absent students
  perfectAttendanceStudents: number; // Number of students with perfect attendance
  
  // Detailed status breakdown
  statusBreakdown: Record<AttendanceStatus, number>; // Count by attendance status
}

/**
 * Individual student attendance summary with performance indicators, patterns, and intervention flags
 * for educational support with comprehensive student-level analysis supporting personalized intervention
 * strategies and parent communication with educational context and performance tracking.
 */
export interface StudentAttendanceSummary {
  // Student identification and context
  studentId: string; // Student identifier for attendance tracking
  studentName: string; // Student name for display and reporting
  classId: string; // Class context for attendance summary
  
  // Attendance statistics and performance
  totalDays: number; // Total possible attendance days for student
  presentDays: number; // Number of days student was present
  absentDays: number; // Number of days student was absent
  tardyDays: number; // Number of days student was tardy
  excusedDays: number; // Number of days with excused absences
  attendanceRate: number; // Student's overall attendance rate percentage
  
  // Pattern analysis and intervention indicators
  consecutiveAbsences: number; // Number of consecutive absent days
  isChronicallyAbsent: boolean; // Whether student meets chronic absenteeism criteria
  hasPerfectAttendance: boolean; // Whether student has perfect attendance record
  lastAbsenceDate: Date | null; // Date of most recent absence
  averageMinutesLate: number; // Average minutes late when tardy
}

/**
 * Class-level attendance summary with teacher context, performance indicators, and class management insights
 * for educational administration with comprehensive class-level analysis supporting classroom management
 * strategies and instructional planning with performance benchmarking and comparative analysis.
 */
export interface ClassAttendanceSummary {
  // Class identification and context
  classId: string; // Class identifier for attendance tracking
  className: string; // Class name for display and reporting
  teacherId: string; // Primary teacher identifier for class context
  gradeLevel: string; // Grade level for educational context
  
  // Class enrollment and capacity
  enrolledStudents: number; // Total number of enrolled students
  
  // Class performance metrics
  averageAttendanceRate: number; // Average attendance rate for the class
  averageDailyAttendance: number; // Average daily attendance count
  
  // Special population indicators
  chronicallyAbsentCount: number; // Number of chronically absent students in class
  perfectAttendanceCount: number; // Number of students with perfect attendance
  
  // Administrative and operational metrics
  totalDaysRecorded: number; // Total number of days with attendance records
  daysWithCompleteAttendance: number; // Days with 100% attendance recording
  highestAttendanceDay: Date | null; // Day with highest attendance rate
  lowestAttendanceDay: Date | null; // Day with lowest attendance rate
}

/**
 * Trend direction enumeration for statistical analysis of attendance patterns over time
 * with comprehensive directional indicators supporting educational trend analysis
 * and performance monitoring for intervention planning and educational improvement strategies.
 */
export enum TrendDirection {
  UPWARD = 'upward', // Positive trend indicating improvement
  DOWNWARD = 'downward', // Negative trend indicating decline
  STABLE = 'stable', // Consistent trend with minimal variation
  VOLATILE = 'volatile' // Highly variable trend with significant fluctuation
}

/**
 * Attendance trend classification for educational pattern analysis and intervention planning
 * with comprehensive trend categorization supporting different analytical perspectives
 * and educational decision-making for both individual and population-level interventions.
 */
export enum AttendanceTrendType {
  IMPROVING = 'improving', // Attendance rates are improving over time
  DECLINING = 'declining', // Attendance rates are declining and need attention
  STABLE = 'stable', // Attendance rates are consistent and stable
  SEASONAL = 'seasonal', // Attendance follows predictable seasonal patterns
  IRREGULAR = 'irregular' // Attendance shows irregular patterns requiring analysis
}

/**
 * Attendance metrics enumeration for standardized educational performance measurement and reporting
 * with comprehensive metric definitions supporting various analytical perspectives and educational
 * accountability requirements with alignment to educational performance standards.
 */
export enum AttendanceMetric {
  ATTENDANCE_RATE = 'attendance_rate', // Overall attendance rate percentage
  ABSENCE_RATE = 'absence_rate', // Overall absence rate percentage  
  TARDINESS_RATE = 'tardiness_rate', // Tardiness rate percentage
  EARLY_DISMISSAL_RATE = 'early_dismissal_rate', // Early dismissal rate percentage
  CHRONIC_ABSENTEEISM_RATE = 'chronic_absenteeism_rate' // Chronic absenteeism rate percentage
}

/**
 * Individual data point for attendance trend analysis with flexible metadata
 * for educational context supporting comprehensive analytical capabilities
 * and educational data visualization with contextual information preservation.
 */
export interface AttendanceDataPoint {
  // Temporal context for data point
  date: Date; // Date for this attendance data point
  
  // Quantitative measurement
  value: number; // Numerical value for the attendance metric
  metric: AttendanceMetric; // Type of attendance metric being measured
  
  // Additional context and metadata
  metadata: Record<string, any>; // Flexible metadata for educational context
}

/**
 * Attendance trend analysis interface for identifying patterns, performance changes,
 * and intervention opportunities in educational contexts with comprehensive trend
 * analysis supporting data-driven educational decision making and intervention planning.
 */
export interface AttendanceTrend {
  // Trend identification and classification
  trendId: string; // Unique identifier for this trend analysis
  trendType: AttendanceTrendType; // Classification of trend pattern
  
  // Trend scope and context
  entityType: 'student' | 'class' | 'school'; // Scope of trend analysis
  entityId: string; // Identifier for the entity being analyzed
  dateRange: DateRange; // Time period covered by trend analysis
  
  // Trend data and analysis
  dataPoints: AttendanceDataPoint[]; // Collection of data points forming the trend
  trendDirection: TrendDirection; // Overall direction of the trend
  significanceLevel: number; // Statistical significance of trend (0-1)
  
  // Educational insights and recommendations
  description: string; // Human-readable description of the trend
  recommendations: string[]; // Educational recommendations based on trend analysis
}

/**
 * Alert severity levels for prioritizing attendance interventions and resource allocation
 * in educational environments with comprehensive severity classification supporting
 * appropriate response strategies and escalation procedures for educational stakeholders.
 */
export enum AlertSeverity {
  LOW = 'low', // Low severity requiring routine attention
  MEDIUM = 'medium', // Medium severity requiring prompt attention
  HIGH = 'high', // High severity requiring immediate attention
  CRITICAL = 'critical' // Critical severity requiring urgent intervention
}

/**
 * Alert types for attendance monitoring covering both concerning patterns and positive achievements
 * for comprehensive educational support with proactive identification of both challenges
 * and successes supporting balanced educational intervention and recognition strategies.
 */
export enum AttendanceAlertType {
  CHRONIC_ABSENTEEISM = 'chronic_absenteeism', // Student meets chronic absenteeism criteria
  CONSECUTIVE_ABSENCES = 'consecutive_absences', // Student has consecutive absences
  ATTENDANCE_DECLINE = 'attendance_decline', // Student's attendance rate is declining
  EXCESSIVE_TARDINESS = 'excessive_tardiness', // Student has excessive tardiness pattern
  IRREGULAR_PATTERN = 'irregular_pattern', // Student shows irregular attendance pattern
  ATTENDANCE_IMPROVEMENT = 'attendance_improvement', // Student's attendance is improving
  PERFECT_ATTENDANCE = 'perfect_attendance' // Student has achieved perfect attendance
}

/**
 * Attendance alert system for proactive identification of attendance issues and intervention opportunities
 * in educational settings with comprehensive alert management supporting early intervention strategies
 * and positive recognition programs with stakeholder communication and follow-up tracking.
 */
export interface AttendanceAlert {
  // Alert identification and classification
  alertId: string; // Unique identifier for this attendance alert
  alertType: AttendanceAlertType; // Type of attendance alert being raised
  severity: AlertSeverity; // Severity level for response prioritization
  
  // Alert scope and context
  entityType: 'student' | 'class' | 'school'; // Scope of alert (individual or group)
  entityId: string; // Identifier for entity associated with alert
  
  // Alert content and information
  title: string; // Brief alert title for display
  description: string; // Detailed alert description and context
  
  // Alert triggers and thresholds
  triggerValue: number; // Value that triggered the alert
  threshold: number; // Threshold value that was exceeded
  
  // Alert management and workflow
  detectedAt: Date; // Timestamp when alert was detected
  isActive: boolean; // Whether alert is currently active
  acknowledgedBy: string | null; // Staff ID of person who acknowledged alert
  acknowledgedAt: Date | null; // Timestamp when alert was acknowledged
  
  // Alert response and recommendations
  recommendedActions: string[]; // Recommended actions to address alert
  relatedAlerts: string[]; // Related or similar alerts for context
}

/**
 * Validation severity levels for prioritizing attendance data quality issues
 * and user attention in educational systems with comprehensive severity classification
 * supporting appropriate response strategies and data quality management workflows.
 */
export enum ValidationSeverity {
  INFO = 'info', // Informational message for user awareness
  WARNING = 'warning', // Warning that should be addressed but not blocking
  ERROR = 'error', // Error that prevents operation completion
  CRITICAL = 'critical' // Critical error requiring immediate attention
}

/**
 * Comprehensive attendance validation result interface for data quality
 * and educational compliance verification with detailed validation feedback
 * supporting data integrity and educational compliance requirements.
 */
export interface AttendanceValidation {
  // Overall validation status
  isValid: boolean; // Whether attendance data passes all validations
  
  // Validation results and feedback
  errors: AttendanceValidationError[]; // Collection of validation errors
  warnings: AttendanceValidationWarning[]; // Collection of validation warnings
  
  // Specialized validation categories
  businessRulesValid: boolean; // Whether business rules are satisfied
  educationalRulesValid: boolean; // Whether educational rules are satisfied
  
  // Validation metadata
  validationTimestamp: Date; // When validation was performed
}

/**
 * Detailed attendance validation error information for data quality control
 * and user guidance in educational record management with comprehensive error
 * details supporting effective error resolution and data quality improvement.
 */
export interface AttendanceValidationError {
  // Error identification and context
  errorId: string; // Unique identifier for this validation error
  field: string; // Field name where validation error occurred
  message: string; // Human-readable error message for user display
  code: string; // Error code for programmatic handling
  severity: ValidationSeverity; // Severity level of validation error
  
  // Educational context for error
  studentId: string | null; // Student ID associated with error if applicable
  attendanceDate: Date | null; // Date associated with error if applicable
  
  // Error resolution assistance
  suggestedFix: string | null; // Suggested fix or correction for error
}

/**
 * Attendance validation warning information for non-critical issues and improvement suggestions
 * in educational data management with proactive guidance supporting data quality improvement
 * and educational best practices adherence with constructive feedback.
 */
export interface AttendanceValidationWarning {
  // Warning identification and context
  warningId: string; // Unique identifier for this validation warning
  field: string; // Field name where validation warning applies
  message: string; // Human-readable warning message for user display
  suggestion: string | null; // Suggested improvement or best practice
  
  // Educational context for warning
  studentId: string | null; // Student ID associated with warning if applicable
  attendanceDate: Date | null; // Date associated with warning if applicable
}

/**
 * Attendance-specific conflict types for targeted conflict resolution in educational
 * attendance data synchronization with domain-specific conflict categorization
 * supporting intelligent conflict resolution based on educational context and priorities.
 */
export enum AttendanceConflictType {
  STATUS_MISMATCH = 'status_mismatch', // Conflicting attendance status values
  TIME_DISCREPANCY = 'time_discrepancy', // Conflicting time information
  EXCUSE_CONFLICT = 'excuse_conflict', // Conflicting excuse information
  NOTES_DIVERGENCE = 'notes_divergence', // Divergent notes or comments
  RECORDER_MISMATCH = 'recorder_mismatch', // Different staff members recorded attendance
  DUPLICATE_RECORD = 'duplicate_record', // Duplicate attendance records detected
  TIMESTAMP_SKEW = 'timestamp_skew' // Timestamp synchronization issues
}

/**
 * Attendance data priority levels for educational conflict resolution based on source authority
 * and context with hierarchical priority system supporting intelligent automated conflict
 * resolution based on educational administrative hierarchy and data source reliability.
 */
export enum AttendanceDataPriority {
  TEACHER_RECORD = 'teacher_record', // Teacher-recorded attendance has high priority
  OFFICE_RECORD = 'office_record', // Main office recorded attendance
  AUTOMATED_SYSTEM = 'automated_system', // Automated system-generated attendance
  PARENT_NOTIFICATION = 'parent_notification', // Parent notification system data
  MANUAL_OVERRIDE = 'manual_override' // Manual administrative override
}

/**
 * Attendance-specific conflict resolution data for handling sync conflicts in educational
 * attendance records with domain-specific priorities and comprehensive conflict management
 * supporting educational workflow integration and stakeholder coordination.
 */
export interface AttendanceConflictData {
  // Conflict identification and metadata
  conflictId: string; // Unique identifier for this attendance conflict
  attendanceId: string; // Attendance record identifier in conflict
  studentId: string; // Student associated with conflicted attendance
  attendanceDate: Date; // Date of attendance record in conflict
  
  // Conflict data comparison
  localRecord: AttendanceRecord; // Local version of attendance record
  remoteRecord: AttendanceRecord; // Remote version of attendance record
  
  // Conflict analysis and classification
  conflictType: AttendanceConflictType; // Type of attendance conflict detected
  conflictingFields: string[]; // Specific fields with conflicting values
  
  // Conflict resolution strategy and priority
  resolutionStrategy: ConflictResolutionStrategy; // Strategy for conflict resolution
  educationalPriority: AttendanceDataPriority; // Educational priority for resolution
  
  // Conflict management workflow
  detectedAt: Date; // When conflict was detected
  resolvedAt: Date | null; // When conflict was resolved
  resolvedBy: string | null; // Staff ID who resolved the conflict
  requiresManualReview: boolean; // Whether manual review is required
  resolutionNotes: string | null; // Notes about conflict resolution
}

/**
 * Notification types for attendance communication covering alerts, summaries, and positive recognition
 * for comprehensive parent engagement with balanced communication strategy including both
 * concerns and achievements supporting positive school-home relationships.
 */
export enum AttendanceNotificationType {
  ABSENCE_ALERT = 'absence_alert', // Alert for student absence
  TARDINESS_ALERT = 'tardiness_alert', // Alert for student tardiness
  EARLY_DISMISSAL = 'early_dismissal', // Notification for early dismissal
  CHRONIC_ABSENTEEISM = 'chronic_absenteeism', // Alert for chronic absenteeism pattern
  ATTENDANCE_IMPROVEMENT = 'attendance_improvement', // Recognition for improved attendance
  PERFECT_ATTENDANCE = 'perfect_attendance', // Recognition for perfect attendance
  WEEKLY_SUMMARY = 'weekly_summary', // Weekly attendance summary
  MONTHLY_SUMMARY = 'monthly_summary' // Monthly attendance summary
}

/**
 * Recipient types for attendance notifications covering family members and school staff
 * for comprehensive communication with appropriate stakeholder engagement supporting
 * collaborative educational support and comprehensive communication strategies.
 */
export enum NotificationRecipientType {
  PARENT = 'parent', // Student's parent or legal guardian
  GUARDIAN = 'guardian', // Student's legal guardian
  EMERGENCY_CONTACT = 'emergency_contact', // Student's emergency contact
  TEACHER = 'teacher', // Student's teacher or primary instructor
  PRINCIPAL = 'principal', // School principal or administrator
  COUNSELOR = 'counselor' // School counselor or support staff
}

/**
 * Delivery methods for attendance notifications with multiple communication channels
 * for reliable parent/guardian contact supporting flexible communication preferences
 * and ensuring effective stakeholder communication through preferred channels.
 */
export enum NotificationDeliveryMethod {
  EMAIL = 'email', // Email delivery for detailed notifications
  SMS = 'sms', // SMS text message for immediate alerts
  PHONE_CALL = 'phone_call', // Voice call for urgent communications
  IN_APP = 'in_app', // In-application notification for app users
  PUSH_NOTIFICATION = 'push_notification' // Push notification for mobile app users
}

/**
 * Notification delivery status tracking for attendance communication monitoring
 * and reliability assurance with comprehensive status tracking supporting
 * communication effectiveness analysis and delivery confirmation.
 */
export enum NotificationStatus {
  PENDING = 'pending', // Notification queued for delivery
  SENT = 'sent', // Notification successfully sent
  DELIVERED = 'delivered', // Notification confirmed delivered
  FAILED = 'failed', // Notification delivery failed
  ACKNOWLEDGED = 'acknowledged', // Notification acknowledged by recipient
  EXPIRED = 'expired' // Notification expired without delivery
}

/**
 * Attendance notification management for automated parent/guardian communication
 * with delivery tracking and retry mechanisms supporting reliable stakeholder
 * communication and comprehensive notification management workflows.
 */
export interface AttendanceNotification {
  // Notification identification and context
  notificationId: string; // Unique notification identifier
  attendanceId: string; // Associated attendance record identifier
  studentId: string; // Student associated with notification
  
  // Notification classification and targeting
  notificationType: AttendanceNotificationType; // Type of attendance notification
  recipientType: NotificationRecipientType; // Type of notification recipient
  recipientId: string; // Identifier for notification recipient
  
  // Notification content and delivery
  deliveryMethod: NotificationDeliveryMethod; // Method for notification delivery
  message: string; // Notification message content
  subject: string | null; // Notification subject line if applicable
  
  // Notification scheduling and timing
  scheduledAt: Date | null; // When notification is scheduled for delivery
  sentAt: Date | null; // When notification was actually sent
  deliveredAt: Date | null; // When notification was confirmed delivered
  
  // Notification status and reliability
  status: NotificationStatus; // Current delivery status
  retryCount: number; // Number of delivery retry attempts
  errorMessage: string | null; // Error message if delivery failed
  acknowledgedAt: Date | null; // When notification was acknowledged
}

/**
 * Export types for attendance data covering detailed records, summaries, compliance,
 * and analytics for various educational needs supporting comprehensive data export
 * capabilities for different stakeholders and use cases.
 */
export enum AttendanceExportType {
  DETAILED_RECORDS = 'detailed_records', // Complete detailed attendance records
  SUMMARY_REPORT = 'summary_report', // Summary attendance report
  COMPLIANCE_REPORT = 'compliance_report', // Educational compliance report
  STUDENT_TRANSCRIPT = 'student_transcript', // Individual student attendance transcript
  ANALYTICS_DATA = 'analytics_data' // Attendance analytics and trend data
}

/**
 * Export format options for attendance data supporting various use cases
 * and system integrations with comprehensive format support for different
 * stakeholder needs and technical integration requirements.
 */
export enum ExportFormat {
  CSV = 'csv', // Comma-separated values format
  EXCEL = 'excel', // Microsoft Excel format
  PDF = 'pdf', // Portable Document Format
  JSON = 'json' // JavaScript Object Notation format
}

/**
 * Export status tracking for attendance data export operations and user notification
 * with comprehensive status monitoring supporting user feedback and export
 * operation management with progress tracking and error handling.
 */
export enum ExportStatus {
  PENDING = 'pending', // Export operation queued
  PROCESSING = 'processing', // Export operation in progress
  COMPLETED = 'completed', // Export operation completed successfully
  FAILED = 'failed', // Export operation failed
  EXPIRED = 'expired' // Export file expired and removed
}

/**
 * Export column configuration for customizable attendance data exports with formatting options
 * and requirements supporting flexible export customization and stakeholder-specific
 * data presentation needs with comprehensive configuration capabilities.
 */
export interface AttendanceExportColumn {
  // Column identification and metadata
  fieldName: string; // Internal field name for data mapping
  displayName: string; // Human-readable column name for display
  dataType: string; // Data type for proper formatting
  
  // Column configuration and requirements
  isRequired: boolean; // Whether column is required in export
  formatOptions: Record<string, any>; // Formatting options and parameters
}

/**
 * Attendance data export interface for generating reports, compliance documents,
 * and data transfers with customizable formats and columns supporting comprehensive
 * export capabilities for various educational stakeholder needs and use cases.
 */
export interface AttendanceExport {
  // Export identification and metadata
  exportId: string; // Unique export operation identifier
  exportType: AttendanceExportType; // Type of attendance export
  format: ExportFormat; // Export file format
  
  // Export configuration and parameters
  filters: AttendanceFilter; // Filters applied to export data
  columns: AttendanceExportColumn[]; // Columns included in export
  includeSummary: boolean; // Whether to include summary statistics
  includeCharts: boolean; // Whether to include visual charts
  
  // Export request and generation tracking
  requestedBy: string; // Staff ID who requested export
  requestedAt: Date; // When export was requested
  generatedAt: Date | null; // When export file was generated
  
  // Export file information and access
  fileUrl: string | null; // URL for downloading export file
  fileName: string | null; // Generated export file name
  fileSize: number | null; // Export file size in bytes
  
  // Export status and results
  status: ExportStatus; // Current export operation status
  recordCount: number; // Number of records included in export
}

/**
 * Import format options for attendance data bulk loading and system migrations
 * supporting various data sources and import scenarios with comprehensive
 * format support for educational data integration requirements.
 */
export enum ImportFormat {
  CSV = 'csv', // Comma-separated values format
  EXCEL = 'excel', // Microsoft Excel format
  JSON = 'json' // JavaScript Object Notation format
}

/**
 * Import status tracking for attendance data import operations with detailed progress indication
 * supporting comprehensive import workflow management and user feedback with
 * granular status reporting for import operation monitoring.
 */
export enum ImportStatus {
  UPLOADED = 'uploaded', // File uploaded successfully
  VALIDATING = 'validating', // File validation in progress
  PROCESSING = 'processing', // Import processing in progress
  COMPLETED = 'completed', // Import completed successfully
  COMPLETED_WITH_ERRORS = 'completed_with_errors', // Import completed with some errors
  FAILED = 'failed' // Import operation failed
}

/**
 * Import error information for attendance data validation and user feedback
 * during bulk data operations with detailed error reporting supporting
 * effective error resolution and data quality improvement.
 */
export interface AttendanceImportError {
  // Error location and identification
  row: number; // Row number where error occurred
  column: string; // Column name where error occurred
  value: any; // Value that caused the error
  
  // Error classification and details
  errorCode: string; // Error code for programmatic handling
  message: string; // Human-readable error message
  severity: ValidationSeverity; // Severity level of import error
}

/**
 * Import warning information for attendance data quality feedback and improvement suggestions
 * with constructive guidance supporting data quality enhancement and best practices
 * adherence during bulk import operations.
 */
export interface AttendanceImportWarning {
  // Warning location and identification
  row: number; // Row number where warning applies
  column: string; // Column name where warning applies
  value: any; // Value that triggered the warning
  
  // Warning classification and guidance
  warningCode: string; // Warning code for categorization
  message: string; // Human-readable warning message
  suggestion: string | null; // Suggested improvement or correction
}

/**
 * Attendance data import interface for bulk data loading with validation, error handling,
 * and progress tracking supporting comprehensive import workflows for educational
 * data migration and bulk attendance record management.
 */
export interface AttendanceImport {
  // Import identification and metadata
  importId: string; // Unique import operation identifier
  fileName: string; // Original uploaded file name
  fileSize: number; // Upload file size in bytes
  format: ImportFormat; // Import file format
  
  // Import request tracking
  uploadedBy: string; // Staff ID who uploaded the file
  uploadedAt: Date; // When file was uploaded
  processedAt: Date | null; // When import processing completed
  
  // Import status and results
  status: ImportStatus; // Current import operation status
  totalRecords: number; // Total number of records in import file
  successfulRecords: number; // Number of successfully imported records
  failedRecords: number; // Number of failed record imports
  
  // Import validation and error tracking
  errors: AttendanceImportError[]; // Collection of import errors
  warnings: AttendanceImportWarning[]; // Collection of import warnings
  
  // Import preview and mapping
  previewData: any[]; // Sample data for preview and validation
  columnMapping: Record<string, string>; // Mapping of file columns to system fields
}

/**
 * Date range interface for attendance filtering and reporting operations with temporal constraints
 * supporting comprehensive date-based filtering and analysis for educational
 * attendance management with flexible temporal scope definition.
 */
export interface DateRange {
  // Temporal boundaries for date range
  startDate: Date; // Starting date of the range (inclusive)
  endDate: Date; // Ending date of the range (inclusive)
}

/**
 * Report export format options for attendance reports supporting various presentation
 * and integration needs with comprehensive format support for different stakeholder
 * requirements and distribution channels.
 */
export enum ReportExportFormat {
  PDF = 'pdf', // Portable Document Format for formal reports
  EXCEL = 'excel', // Microsoft Excel for data analysis
  CSV = 'csv', // Comma-separated values for data processing
  JSON = 'json' // JavaScript Object Notation for API integration
}

/**
 * Report scheduling frequency options for automated attendance reporting and administrative workflows
 * with flexible scheduling supporting various administrative needs and reporting
 * requirements with comprehensive frequency options.
 */
export enum ReportFrequency {
  DAILY = 'daily', // Daily automated report generation
  WEEKLY = 'weekly', // Weekly automated report generation
  MONTHLY = 'monthly', // Monthly automated report generation
  QUARTERLY = 'quarterly', // Quarterly automated report generation
  ANNUALLY = 'annually' // Annual automated report generation
}