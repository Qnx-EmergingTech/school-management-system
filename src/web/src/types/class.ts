/**
 * Comprehensive TypeScript type definitions for class and academic management in the offline-first School Management System PWA.
 * Defines class structures, student rosters, teacher assignments, academic scheduling, and educational workflows with support for
 * offline operations, role-based access control, and FERPA compliance. Includes types for class lifecycle management, curriculum
 * tracking, performance analytics, and educational data synchronization with conflict resolution for collaborative academic environments.
 *
 * @fileoverview Class and academic management type definitions for educational PWA with comprehensive offline-first support
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// Import student entity types for class roster management and academic tracking
import { Student, GradeLevel } from './student';

// Import staff entity types for teacher assignments and class management roles
import { Staff, StaffRole } from './staff';

// Import synchronization status tracking for offline-first class operations
import { SyncStatus } from './sync';

// Import conflict resolution types for class data synchronization
import { ConflictResolution } from './sync';

// Global configuration constants for class management and educational compliance
export const MAX_CLASS_CAPACITY = 35;
export const MIN_CLASS_CAPACITY = 1;
export const ACADEMIC_YEAR_FORMAT = "YYYY-YYYY";
export const CLASS_ID_PREFIX = "CLS";
export const DEFAULT_CLASS_PERIOD_MINUTES = 45;

/**
 * Base entity interface with common properties for database operations, sync tracking, and audit trails
 * in educational class management. Provides foundational properties for all class-related entities
 * with offline-first PWA support and comprehensive sync status tracking.
 */
export interface BaseEntity {
  // Audit trail timestamps using Unix timestamps for cross-platform compatibility
  createdAt: number;
  updatedAt: number;
  // Synchronization status for offline-first PWA operations with conflict resolution
  syncStatus: SyncStatus;
}

/**
 * Class status enumeration for lifecycle management and administrative tracking of academic classes
 * with comprehensive status coverage for educational scenarios and academic year transitions.
 */
export enum ClassStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
  ARCHIVED = 'archived',
  PLANNING = 'planning',
  COMPLETED = 'completed'
}

/**
 * Class type enumeration for specialized educational programs and academic levels
 * supporting diverse educational delivery models and student needs.
 */
export enum ClassType {
  REGULAR = 'regular',
  HONORS = 'honors',
  ADVANCED_PLACEMENT = 'advanced_placement',
  REMEDIAL = 'remedial',
  SPECIAL_EDUCATION = 'special_education',
  BILINGUAL = 'bilingual',
  GIFTED_AND_TALENTED = 'gifted_and_talented',
  MIXED_GRADE = 'mixed_grade'
}

/**
 * Academic semester enumeration for school calendar and scheduling management
 * with support for different educational calendar systems and year-round programs.
 */
export enum Semester {
  FALL = 'fall',
  SPRING = 'spring',
  SUMMER = 'summer',
  YEAR_ROUND = 'year_round'
}

/**
 * Teacher role enumeration for class assignments and responsibility management
 * with comprehensive teaching role classification and support staff integration.
 */
export enum ClassTeacherRole {
  PRIMARY_TEACHER = 'primary_teacher',
  CO_TEACHER = 'co_teacher',
  ASSISTANT_TEACHER = 'assistant_teacher',
  SUBSTITUTE_TEACHER = 'substitute_teacher',
  STUDENT_TEACHER = 'student_teacher',
  SPECIALIST = 'specialist',
  PARAPROFESSIONAL = 'paraprofessional'
}

/**
 * Student roster status enumeration for enrollment lifecycle management in classes
 * with comprehensive status tracking for student academic transitions.
 */
export enum RosterStatus {
  ENROLLED = 'enrolled',
  PENDING_ENROLLMENT = 'pending_enrollment',
  WITHDRAWN = 'withdrawn',
  TRANSFERRED = 'transferred',
  SUSPENDED = 'suspended',
  TEMPORARY_ABSENCE = 'temporary_absence'
}

/**
 * Waiting list status enumeration for class enrollment queue management
 * with comprehensive status tracking for enrollment workflow management.
 */
export enum WaitingListStatus {
  ACTIVE = 'active',
  OFFERED = 'offered',
  ACCEPTED = 'accepted',
  DECLINED = 'declined',
  EXPIRED = 'expired',
  CANCELLED = 'cancelled'
}

/**
 * Room type enumeration for facility classification and specialized classroom requirements
 * supporting diverse educational spaces and specialized learning environments.
 */
export enum RoomType {
  CLASSROOM = 'classroom',
  LABORATORY = 'laboratory',
  LIBRARY = 'library',
  GYMNASIUM = 'gymnasium',
  AUDITORIUM = 'auditorium',
  COMPUTER_LAB = 'computer_lab',
  ART_ROOM = 'art_room',
  MUSIC_ROOM = 'music_room',
  CAFETERIA = 'cafeteria',
  OUTDOOR_SPACE = 'outdoor_space'
}

/**
 * Day of week enumeration for class scheduling and academic calendar management
 * with comprehensive weekly schedule support for educational planning.
 */
export enum DayOfWeek {
  MONDAY = 'monday',
  TUESDAY = 'tuesday',
  WEDNESDAY = 'wednesday',
  THURSDAY = 'thursday',
  FRIDAY = 'friday',
  SATURDAY = 'saturday',
  SUNDAY = 'sunday'
}

/**
 * Period type enumeration for different class session types and scheduling purposes
 * supporting diverse educational scheduling models and special activities.
 */
export enum PeriodType {
  REGULAR = 'regular',
  EXTENDED = 'extended',
  ADVISORY = 'advisory',
  LUNCH = 'lunch',
  STUDY_HALL = 'study_hall',
  ASSEMBLY = 'assembly',
  TESTING = 'testing'
}

/**
 * Meeting pattern enumeration for class scheduling and frequency management
 * supporting flexible educational scheduling and curriculum delivery models.
 */
export enum MeetingPattern {
  DAILY = 'daily',
  MONDAY_WEDNESDAY_FRIDAY = 'monday_wednesday_friday',
  TUESDAY_THURSDAY = 'tuesday_thursday',
  WEEKLY = 'weekly',
  BI_WEEKLY = 'bi_weekly',
  CUSTOM = 'custom'
}

/**
 * Special program type enumeration for specialized educational services and enrichment programs
 * supporting comprehensive educational program classification and service delivery.
 */
export enum SpecialProgramType {
  SPECIAL_EDUCATION = 'special_education',
  GIFTED_AND_TALENTED = 'gifted_and_talented',
  ENGLISH_LANGUAGE_LEARNER = 'english_language_learner',
  TITLE_I = 'title_i',
  STEM = 'stem',
  ARTS = 'arts',
  CAREER_TECHNICAL = 'career_technical',
  DUAL_ENROLLMENT = 'dual_enrollment'
}

/**
 * Resource type enumeration for class material and equipment management
 * supporting comprehensive educational resource classification and inventory tracking.
 */
export enum ResourceType {
  TEXTBOOK = 'textbook',
  TECHNOLOGY = 'technology',
  SUPPLIES = 'supplies',
  EQUIPMENT = 'equipment',
  FURNITURE = 'furniture',
  DIGITAL_RESOURCE = 'digital_resource',
  LABORATORY_EQUIPMENT = 'laboratory_equipment',
  OTHER = 'other'
}

/**
 * Resource condition enumeration for equipment and material maintenance tracking
 * supporting comprehensive resource lifecycle management and maintenance planning.
 */
export enum ResourceCondition {
  EXCELLENT = 'excellent',
  GOOD = 'good',
  FAIR = 'fair',
  POOR = 'poor',
  NEEDS_REPAIR = 'needs_repair',
  OUT_OF_SERVICE = 'out_of_service'
}

/**
 * Bulk operation types for efficient batch processing of class records with administrative workflows
 * supporting comprehensive class management automation and bulk operations.
 */
export enum ClassBulkOperationType {
  UPDATE_STATUS = 'update_status',
  UPDATE_TEACHER_ASSIGNMENT = 'update_teacher_assignment',
  UPDATE_SCHEDULE = 'update_schedule',
  UPDATE_CAPACITY = 'update_capacity',
  BULK_ENROLLMENT = 'bulk_enrollment',
  ARCHIVE_CLASSES = 'archive_classes',
  EXPORT_DATA = 'export_data'
}

/**
 * Types of conflicts that can occur during class data synchronization with academic context
 * supporting comprehensive conflict detection and resolution for educational data integrity.
 */
export enum ClassConflictType {
  SCHEDULE_CONFLICT = 'schedule_conflict',
  TEACHER_ASSIGNMENT = 'teacher_assignment',
  STUDENT_ROSTER = 'student_roster',
  CAPACITY_LIMIT = 'capacity_limit',
  ROOM_ASSIGNMENT = 'room_assignment',
  CURRICULUM_CHANGE = 'curriculum_change',
  RESOURCE_ALLOCATION = 'resource_allocation'
}

/**
 * Conflict resolution strategies for class data synchronization with educational priority rules
 * supporting intelligent conflict resolution based on educational context and stakeholder needs.
 */
export enum ClassConflictResolutionStrategy {
  PRINCIPAL_REVIEW = 'principal_review',
  TEACHER_PRIORITY = 'teacher_priority',
  CAPACITY_BASED = 'capacity_based',
  SCHEDULE_BASED = 'schedule_based',
  MANUAL_REVIEW = 'manual_review',
  LATEST_WINS = 'latest_wins'
}

/**
 * Class-specific permission enumeration for role-based access control in academic management
 * supporting granular permission management for educational stakeholders and compliance.
 */
export enum ClassPermission {
  VIEW_ROSTER = 'view_roster',
  EDIT_ROSTER = 'edit_roster',
  TAKE_ATTENDANCE = 'take_attendance',
  ENTER_GRADES = 'enter_grades',
  MANAGE_ASSIGNMENTS = 'manage_assignments',
  CONTACT_PARENTS = 'contact_parents',
  VIEW_REPORTS = 'view_reports',
  MANAGE_RESOURCES = 'manage_resources'
}

/**
 * Accessibility feature enumeration for inclusive classroom design and special needs accommodation
 * supporting comprehensive accessibility compliance and inclusive educational environments.
 */
export enum AccessibilityFeature {
  WHEELCHAIR_ACCESSIBLE = 'wheelchair_accessible',
  HEARING_ASSISTANCE = 'hearing_assistance',
  VISUAL_ASSISTANCE = 'visual_assistance',
  ADJUSTABLE_FURNITURE = 'adjustable_furniture',
  SENSORY_ACCOMMODATION = 'sensory_accommodation',
  ASSISTIVE_TECHNOLOGY = 'assistive_technology'
}

/**
 * Accommodation level enumeration for special education service intensity classification
 * supporting comprehensive special education service planning and IEP compliance.
 */
export enum AccommodationLevel {
  MINIMAL = 'minimal',
  MODERATE = 'moderate',
  SUBSTANTIAL = 'substantial',
  EXTENSIVE = 'extensive'
}

/**
 * Break type enumeration for different types of academic calendar breaks and holidays
 * supporting comprehensive academic calendar management and educational planning.
 */
export enum BreakType {
  SPRING_BREAK = 'spring_break',
  WINTER_BREAK = 'winter_break',
  SUMMER_BREAK = 'summer_break',
  FALL_BREAK = 'fall_break',
  THANKSGIVING_BREAK = 'thanksgiving_break',
  TEACHER_WORKDAY = 'teacher_workday'
}

/**
 * Holiday type enumeration for categorizing different types of holidays affecting school calendar
 * supporting comprehensive holiday management and academic calendar coordination.
 */
export enum HolidayType {
  FEDERAL = 'federal',
  STATE = 'state',
  LOCAL = 'local',
  RELIGIOUS = 'religious',
  CULTURAL = 'cultural',
  SCHOOL_SPECIFIC = 'school_specific'
}

/**
 * Academic standard type enumeration for educational compliance and curriculum alignment
 * supporting comprehensive standards-based education and curriculum management.
 */
export enum StandardType {
  COMMON_CORE = 'common_core',
  STATE_STANDARD = 'state_standard',
  DISTRICT_STANDARD = 'district_standard',
  NATIONAL_STANDARD = 'national_standard',
  INTERNATIONAL_STANDARD = 'international_standard'
}

/**
 * Mastery level enumeration for academic achievement and standards progress tracking
 * supporting comprehensive competency-based education and student progress monitoring.
 */
export enum MasteryLevel {
  NOT_STARTED = 'not_started',
  BEGINNING = 'beginning',
  DEVELOPING = 'developing',
  PROFICIENT = 'proficient',
  ADVANCED = 'advanced'
}

/**
 * Assessment type enumeration for curriculum evaluation and student progress monitoring
 * supporting comprehensive assessment strategies and educational evaluation methods.
 */
export enum AssessmentType {
  FORMATIVE = 'formative',
  SUMMATIVE = 'summative',
  DIAGNOSTIC = 'diagnostic',
  BENCHMARK = 'benchmark',
  PERFORMANCE = 'performance',
  PORTFOLIO = 'portfolio'
}

/**
 * Curriculum resource type enumeration for instructional material classification and management
 * supporting comprehensive educational resource management and curriculum delivery.
 */
export enum CurriculumResourceType {
  TEXTBOOK = 'textbook',
  DIGITAL_CONTENT = 'digital_content',
  VIDEO = 'video',
  INTERACTIVE_SOFTWARE = 'interactive_software',
  WORKSHEET = 'worksheet',
  REFERENCE_MATERIAL = 'reference_material'
}

/**
 * Assessment frequency enumeration for curriculum pacing and evaluation scheduling
 * supporting comprehensive assessment planning and educational measurement strategies.
 */
export enum AssessmentFrequency {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  BI_WEEKLY = 'bi_weekly',
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  SEMESTER = 'semester'
}

/**
 * Performance trend direction enumeration for academic progress analysis
 * supporting comprehensive performance monitoring and intervention planning.
 */
export enum TrendDirection {
  IMPROVING = 'improving',
  DECLINING = 'declining',
  STABLE = 'stable',
  FLUCTUATING = 'fluctuating'
}

/**
 * Trend significance enumeration for performance change impact assessment
 * supporting comprehensive trend analysis and educational decision making.
 */
export enum TrendSignificance {
  HIGHLY_SIGNIFICANT = 'highly_significant',
  SIGNIFICANT = 'significant',
  MODERATE = 'moderate',
  MINOR = 'minor',
  NOT_SIGNIFICANT = 'not_significant'
}

/**
 * Schedule conflict type enumeration for academic scheduling validation and resolution
 * supporting comprehensive schedule management and conflict prevention.
 */
export enum ScheduleConflictType {
  TEACHER_DOUBLE_BOOKING = 'teacher_double_booking',
  ROOM_DOUBLE_BOOKING = 'room_double_booking',
  STUDENT_CONFLICT = 'student_conflict',
  RESOURCE_UNAVAILABLE = 'resource_unavailable',
  TIME_OVERLAP = 'time_overlap'
}

/**
 * Conflict severity enumeration for scheduling conflict prioritization and resolution
 * supporting comprehensive conflict management and educational operation continuity.
 */
export enum ConflictSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

/**
 * Disruption level enumeration for conflict impact assessment on class operations
 * supporting comprehensive operational impact analysis and recovery planning.
 */
export enum DisruptionLevel {
  MINIMAL = 'minimal',
  MODERATE = 'moderate',
  SIGNIFICANT = 'significant',
  SEVERE = 'severe'
}

/**
 * Academic impact level enumeration for educational disruption assessment
 * supporting comprehensive educational continuity planning and intervention strategies.
 */
export enum AcademicImpactLevel {
  NO_IMPACT = 'no_impact',
  LOW_IMPACT = 'low_impact',
  MODERATE_IMPACT = 'moderate_impact',
  HIGH_IMPACT = 'high_impact',
  CRITICAL_IMPACT = 'critical_impact'
}

/**
 * Resolution priority enumeration for conflict resolution scheduling and resource allocation
 * supporting comprehensive conflict resolution workflow and stakeholder coordination.
 */
export enum ResolutionPriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  URGENT = 'urgent',
  EMERGENCY = 'emergency'
}

/**
 * Validation severity enumeration for class data validation error classification
 * supporting comprehensive data quality management and error handling workflows.
 */
export enum ValidationSeverity {
  INFO = 'info',
  WARNING = 'warning',
  ERROR = 'error',
  CRITICAL = 'critical'
}

/**
 * Warning impact enumeration for validation warning severity assessment
 * supporting comprehensive data quality monitoring and improvement recommendations.
 */
export enum WarningImpact {
  COSMETIC = 'cosmetic',
  MINOR = 'minor',
  MODERATE = 'moderate',
  SIGNIFICANT = 'significant'
}

/**
 * GPS coordinates interface for classroom location tracking and facility management
 * supporting comprehensive spatial data management and location-based services.
 */
export interface GPSCoordinates {
  latitude: number;
  longitude: number;
  accuracy: number;
}

/**
 * Number range interface for filtering and validation of numeric values like enrollment capacity
 * supporting comprehensive data validation and filtering capabilities.
 */
export interface NumberRange {
  min: number;
  max: number;
}

/**
 * Special needs information for students in class roster including IEP, 504 plans, and accommodation requirements
 * supporting comprehensive special education compliance and inclusive classroom management.
 */
export interface ClassSpecialNeeds {
  hasIEP: boolean;
  has504Plan: boolean;
  accommodationLevel: AccommodationLevel;
  specialServices: string[];
  assistiveTechnology: string[];
}

/**
 * Individual accommodation details for students with special needs in classroom settings
 * supporting comprehensive accommodation implementation and compliance tracking.
 */
export interface ClassAccommodation {
  accommodationType: string;
  description: string;
  frequency: string;
  implementationNotes: string;
  effectiveDate: Date;
  expirationDate?: Date;
}

/**
 * Class break information for academic calendar management including holidays and recess periods
 * supporting comprehensive academic calendar coordination and educational planning.
 */
export interface ClassBreak {
  breakName: string;
  startDate: Date;
  endDate: Date;
  breakType: BreakType;
}

/**
 * Holiday information for academic calendar and schedule management
 * supporting comprehensive holiday coordination and educational calendar planning.
 */
export interface Holiday {
  holidayName: string;
  date: Date;
  holidayType: HolidayType;
  affectsSchedule: boolean;
}

/**
 * Special schedule modifications for assembly days, testing, and other non-standard schedules
 * supporting flexible educational scheduling and special event coordination.
 */
export interface SpecialSchedule {
  scheduleName: string;
  date: Date;
  modifiedPeriods: ClassPeriod[];
  reason: string;
}

/**
 * Academic standard information for curriculum alignment and educational compliance tracking
 * supporting comprehensive standards-based education and curriculum management.
 */
export interface AcademicStandard {
  standardId: string;
  standardCode: string;
  title: string;
  description: string;
  subject: string;
  gradeLevel: GradeLevel;
  standardType: StandardType;
  masteryLevel: MasteryLevel;
}

/**
 * Curriculum unit information for instructional planning and academic progression tracking
 * supporting comprehensive curriculum management and educational delivery planning.
 */
export interface CurriculumUnit {
  unitId: string;
  unitTitle: string;
  unitDescription: string;
  sequence: number;
  estimatedDuration: number; // in days
  learningObjectives: string[];
  standards: string[]; // standard IDs
  prerequisites: string[]; // prerequisite unit IDs
}

/**
 * Curriculum assessment information for academic evaluation and standards mastery tracking
 * supporting comprehensive assessment planning and educational measurement strategies.
 */
export interface CurriculumAssessment {
  assessmentId: string;
  assessmentName: string;
  assessmentType: AssessmentType;
  unitId: string;
  weight: number;
  masteryThreshold: number;
  standardsAssessed: string[]; // standard IDs
}

/**
 * Curriculum resource information for instructional materials and educational content management
 * supporting comprehensive resource management and curriculum delivery support.
 */
export interface CurriculumResource {
  resourceId: string;
  resourceName: string;
  resourceType: CurriculumResourceType;
  unitId: string;
  url?: string;
  description: string;
  isRequired: boolean;
}

/**
 * Curriculum pacing information for instructional timing and academic calendar alignment
 * supporting comprehensive pacing guide management and educational planning coordination.
 */
export interface CurriculumPacing {
  totalWeeks: number;
  unitsPerSemester: number;
  assessmentFrequency: AssessmentFrequency;
  reviewPeriods: number;
  flexibilityDays: number;
}

/**
 * Standards progress tracking for academic achievement and curriculum effectiveness monitoring
 * supporting comprehensive competency-based education and student progress analysis.
 */
export interface StandardsProgress {
  standardId: string;
  studentsMastered: number;
  studentsInProgress: number;
  studentsNotStarted: number;
  averageScore: number;
  lastAssessment: Date;
}

/**
 * Performance trend analysis for class-level academic and behavioral monitoring
 * supporting comprehensive performance analysis and educational intervention planning.
 */
export interface PerformanceTrend {
  metric: string;
  direction: TrendDirection;
  magnitude: number;
  timeFrame: string;
  significance: TrendSignificance;
}

/**
 * Attendance policy configuration for class-specific attendance requirements and enforcement
 * supporting comprehensive attendance management and compliance tracking.
 */
export interface AttendancePolicy {
  policyName: string;
  requiredAttendanceRate: number;
  maxUnexcusedAbsences: number;
  tardyPolicy: string;
  makeupWorkPolicy: string;
  parentNotificationRequired: boolean;
}

/**
 * Schedule conflict information for academic scheduling validation and resolution
 * supporting comprehensive conflict detection and educational operation continuity.
 */
export interface ScheduleConflict {
  conflictType: ScheduleConflictType;
  conflictingResource: string;
  timeSlot: string;
  severity: ConflictSeverity;
  resolution?: string;
}

/**
 * Impact assessment for class-related conflicts affecting educational operations
 * supporting comprehensive impact analysis and stakeholder coordination.
 */
export interface ClassConflictImpact {
  studentsAffected: number;
  teachersAffected: number;
  scheduleDisruption: DisruptionLevel;
  academicImpact: AcademicImpactLevel;
  resourceConflicts: string[];
  resolutionPriority: ResolutionPriority;
}

/**
 * Validation error information for class data validation with field-specific error details
 * supporting comprehensive data quality management and user feedback systems.
 */
export interface ClassValidationError {
  field: string;
  message: string;
  code: string;
  severity: ValidationSeverity;
  suggestion?: string;
}

/**
 * Validation warning information for non-critical class issues and improvement suggestions
 * supporting comprehensive data quality monitoring and best practice recommendations.
 */
export interface ClassValidationWarning {
  field: string;
  message: string;
  suggestion?: string;
  impact: WarningImpact;
}

/**
 * Teacher assignment information including role, permissions, subjects, and contact hours
 * for class management and RBAC supporting comprehensive staffing management and compliance.
 */
export interface ClassTeacher {
  staffId: string;
  role: ClassTeacherRole;
  assignmentDate: Date;
  assignmentEndDate?: Date;
  subjects: string[];
  permissions: ClassPermission[];
  contactHours: number;
  isActive: boolean;
}

/**
 * Student roster entry with enrollment details, special needs, accommodations, and emergency contact information
 * for comprehensive class management supporting inclusive education and student safety.
 */
export interface StudentRosterEntry {
  studentId: string;
  enrollmentDate: Date;
  status: RosterStatus;
  seatNumber?: string;
  specialNeeds?: ClassSpecialNeeds;
  accommodations: ClassAccommodation[];
  parentContacts: string[];
  emergencyContacts: string[];
  withdrawalDate?: Date;
  withdrawalReason?: string;
  notes?: string;
}

/**
 * Waiting list management for class enrollment with priority and status tracking
 * for capacity management supporting comprehensive enrollment workflow coordination.
 */
export interface WaitingListEntry {
  studentId: string;
  requestDate: Date;
  priority: number;
  reason?: string;
  requestedBy: string;
  status: WaitingListStatus;
  notes?: string;
}

/**
 * Classroom location information including building details, capacity, accessibility features, and equipment
 * for facility management supporting comprehensive spatial resource management.
 */
export interface ClassroomLocation {
  building: string;
  floor: string;
  room: string;
  roomType: RoomType;
  capacity: number;
  accessibility: AccessibilityFeature[];
  equipment: string[];
  gpsCoordinates?: GPSCoordinates;
}

/**
 * Individual class period information with timing, subject, teacher, and location
 * for detailed scheduling supporting comprehensive academic calendar management.
 */
export interface ClassPeriod {
  dayOfWeek: DayOfWeek;
  startTime: string; // HH:MM format
  endTime: string;   // HH:MM format
  subject?: string;
  teacher?: string;
  location?: string;
  periodType: PeriodType;
}

/**
 * Comprehensive class scheduling including periods, meeting patterns, breaks, and special schedules
 * for academic calendar management supporting flexible educational delivery models.
 */
export interface ClassSchedule {
  periods: ClassPeriod[];
  meetingPattern: MeetingPattern;
  totalMinutesPerWeek: number;
  breaks: ClassBreak[];
  holidays: Holiday[];
  specialSchedules: SpecialSchedule[];
}

/**
 * Subject information including standards, objectives, and academic requirements
 * for curriculum management and educational tracking supporting comprehensive subject management.
 */
export interface SubjectInfo {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  department: string;
  credits: number;
  hoursPerWeek: number;
  primaryTeacher?: string;
  prerequisites: string[];
  standards: AcademicStandard[];
  learningObjectives: string[];
}

/**
 * Comprehensive curriculum information including standards, units, assessments, and pacing
 * for educational planning and compliance supporting comprehensive curriculum management.
 */
export interface CurriculumInfo {
  curriculumId: string;
  name: string;
  version: string;
  adoptionDate: Date;
  standards: AcademicStandard[];
  units: CurriculumUnit[];
  assessments: CurriculumAssessment[];
  resources: CurriculumResource[];
  pacing: CurriculumPacing;
}

/**
 * Class performance analytics including attendance, academic achievement, behavior, and standards progress
 * for educational assessment supporting comprehensive performance monitoring and intervention planning.
 */
export interface ClassPerformanceMetrics {
  averageAttendanceRate: number;
  averageGPA: number;
  passRate: number;
  behaviorIncidents: number;
  parentEngagement: number;
  standardsProgress: StandardsProgress[];
  lastUpdated: Date;
  trends: PerformanceTrend[];
}

/**
 * Attendance tracking configuration including policies, notifications, and requirements
 * for class management supporting comprehensive attendance monitoring and compliance.
 */
export interface AttendanceSettings {
  trackingEnabled: boolean;
  attendancePolicy: AttendancePolicy;
  tardyGracePeriod: number; // minutes
  autoNotifyParents: boolean;
  requiredAttendanceRate: number;
  excusedAbsenceTypes: string[];
}

/**
 * Special educational programs including gifted education, special education, and enrichment programs
 * for specialized learning needs supporting comprehensive program management and compliance.
 */
export interface SpecialProgram {
  programId: string;
  programName: string;
  programType: SpecialProgramType;
  eligibilityRequirements: string[];
  participatingStudents: string[];
  coordinator?: string;
  startDate: Date;
  endDate?: Date;
}

/**
 * Class resource management including equipment, supplies, and materials with inventory tracking
 * and condition monitoring supporting comprehensive educational resource management.
 */
export interface ClassResource {
  resourceId: string;
  resourceType: ResourceType;
  name: string;
  description: string;
  quantity: number;
  condition: ResourceCondition;
  location?: string;
  assignedTo?: string;
  lastInventoryDate?: Date;
}

/**
 * Filter interface for class search and querying with educational context and administrative criteria
 * supporting comprehensive class discovery and management workflows.
 */
export interface ClassFilter {
  gradeLevel?: GradeLevel[];
  academicYear?: string;
  semester?: Semester[];
  status?: ClassStatus[];
  classType?: ClassType[];
  teacherId?: string;
  building?: string;
  hasSpecialPrograms?: boolean;
  enrollmentRange?: NumberRange;
  searchText?: string;
}

/**
 * Bulk operations interface for efficient batch processing of class records with validation
 * and stakeholder notification supporting comprehensive administrative workflow automation.
 */
export interface ClassBulkOperation {
  operationType: ClassBulkOperationType;
  classIds: string[];
  data: Partial<Class>;
  performedBy: string;
  performedAt: Date;
  reason?: string;
  validateFirst: boolean;
  notifyStakeholders: boolean;
}

/**
 * Validation result interface for class data validation including capacity, schedule conflicts,
 * and resource availability supporting comprehensive data quality assurance.
 */
export interface ClassValidation {
  isValid: boolean;
  errors: ClassValidationError[];
  warnings: ClassValidationWarning[];
  capacityCheck: boolean;
  scheduleConflicts: ScheduleConflict[];
  teacherAvailability: boolean;
  roomAvailability: boolean;
  validationTimestamp: Date;
}

/**
 * Conflict resolution interface for handling sync conflicts in class data with educational context
 * and impact assessment supporting comprehensive conflict resolution and data integrity.
 */
export interface ClassConflictData {
  conflictId: string;
  localClass: Class;
  remoteClass: Class;
  conflictType: ClassConflictType;
  conflictingFields: string[];
  resolutionStrategy: ClassConflictResolutionStrategy;
  detectedAt: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
  requiresManualReview: boolean;
  impactAssessment: ClassConflictImpact;
}

/**
 * Main class entity interface extending BaseEntity with comprehensive educational class management
 * including student rosters, teacher assignments, scheduling, curriculum tracking, and performance analytics
 * for academic organization supporting comprehensive educational management and compliance.
 */
export interface Class extends BaseEntity {
  // Unique class identifier
  classId: string;
  
  // Basic class information
  className: string;
  gradeLevel: GradeLevel;
  academicYear: string; // Format: "YYYY-YYYY"
  semester: Semester;
  classType: ClassType;
  status: ClassStatus;
  
  // Teacher assignments
  primaryTeacher: ClassTeacher;
  assistantTeachers: ClassTeacher[];
  substituteTeachers: ClassTeacher[];
  
  // Student enrollment management
  studentRoster: StudentRosterEntry[];
  maxCapacity: number;
  currentEnrollment: number;
  waitingList: WaitingListEntry[];
  
  // Location and scheduling
  classroomLocation?: ClassroomLocation;
  schedule: ClassSchedule;
  
  // Academic content
  subjects: SubjectInfo[];
  curriculum: CurriculumInfo;
  
  // Performance and monitoring
  performanceMetrics: ClassPerformanceMetrics;
  attendanceSettings: AttendanceSettings;
  
  // Special programs and resources
  specialPrograms: SpecialProgram[];
  resources: ClassResource[];
  
  // Additional information
  notes?: string;
  description?: string;
  startDate: Date;
  endDate?: Date;
}