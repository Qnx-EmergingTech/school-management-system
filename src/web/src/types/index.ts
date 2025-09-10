/**
 * Central barrel file for the School Management System PWA type definitions.
 * Provides unified access to all TypeScript interfaces, types, and enums across authentication,
 * student management, class administration, attendance tracking, staff management, supply chain,
 * infrastructure, database operations, API communication, and data synchronization.
 * 
 * This index file serves as the single entry point for consuming all educational domain types
 * while maintaining clean module boundaries and supporting offline-first PWA architecture with
 * comprehensive FERPA/COPPA compliance.
 * 
 * @fileoverview Unified type system for educational domain with offline-first PWA support
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// Global constants for type system configuration and educational compliance
export const EDUCATIONAL_TYPES_VERSION = '1.0.0' as const;
export const PWA_TYPE_NAMESPACE = 'SchoolManagement' as const;
export const OFFLINE_FIRST_TYPES = true as const;
export const FERPA_COMPLIANT_TYPES = true as const;

// =============================================================================
// AUTHENTICATION & AUTHORIZATION TYPES
// =============================================================================

// Re-export all authentication and RBAC types for educational user management
export type {
  AuthUser,
  AuthToken,
  LoginCredentials,
  AuthSession,
  Permission,
  MfaRequest,
  MfaChallenge,
  AuthState,
  PasswordPolicy,
  AuditLog,
  SessionValidation,
  PermissionValidation,
  RoleHierarchy,
  AuthenticationResult,
  TokenRefresh,
  SecurityContext,
  ComplianceAuditEntry,
  AccessControlEntry,
  AuthConfiguration,
  SessionTimeout,
  SecurityPolicy,
  TwoFactorAuth,
  BiometricAuth,
  SingleSignOn,
  OAuth2Config,
  JWTConfig,
  EncryptionConfig,
  AuditConfiguration
} from './auth';

export {
  UserRole,
  PermissionAction,
  PermissionResource,
  MfaMethod,
  AuthStatus,
  SessionStatus,
  TokenType,
  AuditAction,
  AuditResult,
  SecurityLevel,
  ConstraintType,
  ComplianceLevel,
  AuthProvider,
  EncryptionAlgorithm,
  HashingAlgorithm,
  BiometricType,
  DeviceType,
  BrowserType,
  GeolocationAccuracy
} from './auth';

// =============================================================================
// API COMMUNICATION TYPES
// =============================================================================

// Re-export all API communication types for RESTful educational data exchange
export type {
  ApiRequest,
  ApiResponse,
  ApiError,
  AuthenticatedRequest,
  SyncApiRequest,
  PaginationInfo,
  FilterParams,
  SortParams,
  ResponseMetadata,
  ValidationError as ApiValidationError,
  ApiConfiguration,
  RetryConfiguration,
  RateLimitConfig,
  CacheConfiguration,
  CompressionConfig,
  RequestInterceptor,
  ResponseInterceptor,
  ErrorHandler,
  RequestLogger,
  ResponseLogger,
  ApiMetrics,
  EndpointConfig,
  ApiVersion,
  ContentNegotiation,
  BulkApiRequest,
  BulkApiResponse,
  BatchOperation
} from './api';

export {
  HttpMethod,
  HttpStatusCode,
  ContentType,
  CacheType,
  FilterOperator,
  SortDirection,
  ValidationErrorCode,
  EducationalOperationType,
  CompressionType as ApiCompressionType,
  EncryptionType as ApiEncryptionType,
  AuthenticationType,
  RequestMethod,
  ResponseFormat,
  ErrorCategory,
  LogLevel,
  MetricType,
  VersioningStrategy
} from './api';

// =============================================================================
// DATA SYNCHRONIZATION TYPES
// =============================================================================

// Re-export all sync types for offline-first PWA data synchronization
export type {
  SyncOperation,
  SyncBatch,
  SyncResult,
  ConflictResolution,
  SyncConfiguration,
  SyncStatistics,
  NetworkStatus,
  SyncError,
  SyncWarning,
  EducationalContext,
  ComplianceFlag,
  ComplianceImplication,
  EducationalImpactAssessment,
  EducationalSyncRules,
  SyncComplianceSettings,
  PerformanceThresholds,
  EducationalSyncMetrics,
  ComplianceMetrics,
  SyncPerformanceMetrics,
  EducationalValidationResult,
  ComplianceStatus as SyncComplianceStatus,
  SyncAuditEntry,
  ValidationViolation,
  ValidationWarning,
  BulkOperationLimits,
  ConflictEscalationRules,
  DataRetentionPolicies
} from './sync';

export {
  SyncStatus,
  SyncEntityType,
  SyncOperationType,
  SyncPriority,
  ConflictType,
  ConflictResolutionStrategy,
  SyncFrequency,
  NetworkCondition,
  SyncBatchStatus,
  EducationalWorkflowType,
  EducationalUrgencyLevel,
  SyncErrorCode,
  SyncWarningCode,
  ErrorSeverity,
  ComplianceLevel as SyncComplianceLevel,
  ComplianceImpactType,
  ComplianceImpactSeverity,
  OperationalImpactLevel,
  WorkflowDisruptionLevel,
  ComplianceRiskLevel,
  SyncAuditResult,
  ViolationType,
  ViolationSeverity
} from './sync';

// =============================================================================
// STUDENT MANAGEMENT TYPES
// =============================================================================

// Re-export all student types with FERPA/COPPA compliance
export type {
  Student,
  PersonalInfo,
  AcademicInfo,
  EnrollmentInfo,
  Guardian,
  MedicalInfo,
  SpecialNeedsInfo,
  AcademicHistory,
  StudentDocument,
  CoppaConsentInfo,
  FerpaRightsInfo,
  StudentFilter,
  StudentBulkOperation,
  StudentValidation,
  StudentConflictData,
  Address,
  StudentPhoto,
  TimeRange,
  AvailabilityHours,
  LockerInfo,
  TransportationInfo,
  LunchProgramInfo,
  PreviousSchoolInfo,
  GuardianContactInfo,
  GuardianAuthorization,
  MedicalCondition,
  Allergy,
  Medication,
  Immunization,
  PhysicianInfo,
  EmergencyMedicalInfo,
  HealthInsurance,
  Accommodation,
  Modification,
  RelatedService,
  BehaviorRecord,
  Achievement,
  DataUsageAgreement,
  ThirdPartySharing,
  FerpaStudentConsent,
  DisclosureAuthorization,
  AccessRequest,
  DateRange,
  ValidationError as StudentValidationError,
  ValidationWarning as StudentValidationWarning
} from './student';

export {
  StudentStatus,
  GradeLevel,
  Gender,
  Ethnicity,
  Semester,
  PromotionStatus,
  EnrollmentType,
  ResidencyStatus,
  TuitionStatus,
  GuardianRelationship,
  ContactMethod,
  AuthorizationType,
  SpecialNeedsCategory,
  DocumentType,
  DocumentAccessLevel,
  ConsentMethod,
  BulkOperationType,
  LunchEligibility,
  MedicalSeverity,
  AllergySeverity,
  AccommodationType,
  RelatedServiceType,
  BehaviorType,
  AchievementType,
  RequestStatus,
  StudentConflictType,
  ConflictResolutionStrategy as StudentConflictResolutionStrategy
} from './student';

// =============================================================================
// CLASS & ACADEMIC MANAGEMENT TYPES
// =============================================================================

// Re-export all class and academic types
export type {
  Class,
  ClassTeacher,
  StudentRosterEntry,
  Curriculum,
  CurriculumUnit,
  LessonPlan,
  Assignment,
  Grade,
  GradingPeriod,
  GradingScale,
  CourseSchedule,
  ClassFilter,
  ClassValidation,
  ClassConflictData,
  AcademicCalendar,
  SchoolEvent,
  Holiday,
  ClassroomResource,
  TeachingMaterial,
  EducationalStandard,
  LearningObjective,
  AssessmentMethod,
  StudentProgress,
  ParentConference,
  FieldTrip,
  ClassBehaviorPlan,
  DifferentiatedInstruction,
  InclusionPlan
} from './class';

export {
  ClassStatus,
  ClassType,
  Subject,
  ClassSize,
  GradeCategory,
  AssignmentType,
  SubmissionStatus,
  GradeStatus,
  AttendanceRequirement,
  ScheduleType,
  DayOfWeek,
  ClassPeriod,
  SeatingArrangement,
  InstructionalMethod,
  AssessmentType,
  GradingMethod,
  ProgressIndicator,
  BehaviorLevel,
  InterventionType,
  AccommodationLevel,
  ResourceType,
  MaterialType,
  StandardType,
  ObjectiveType,
  ConferenceType,
  TripType,
  PlanType,
  InstructionType
} from './class';

// =============================================================================
// ATTENDANCE TRACKING TYPES
// =============================================================================

// Re-export all attendance types for compliance and analytics
export type {
  AttendanceRecord,
  DailyAttendance,
  AttendanceReport,
  AttendanceSummary,
  AttendancePattern,
  TardyRecord,
  ExcusedAbsence,
  AttendanceAlert,
  AttendanceFilter,
  AttendanceValidation,
  AttendanceConflictData,
  AttendanceTrend,
  AttendanceMetrics,
  AttendanceNotification,
  EarlyDismissal,
  ParentNote,
  MedicalExcuse,
  AttendancePolicy,
  TruancyIntervention,
  AttendanceGoal,
  PerfectAttendance,
  AttendanceIncentive,
  CompulsoryAttendance,
  AttendanceWaiver,
  MakeupWork,
  AttendanceAppeal
} from './attendance';

export {
  AttendanceStatus,
  AbsenceType,
  ExcuseType,
  AttendanceCode,
  ReportingPeriod,
  AlertType,
  TrendDirection,
  AttendanceThreshold,
  InterventionLevel,
  NotificationFrequency,
  ComplianceLevel as AttendanceComplianceLevel,
  PolicyType,
  ActionType,
  IncentiveType,
  WaiverType,
  AppealStatus,
  AttendanceConflictType,
  ConflictResolutionStrategy as AttendanceConflictResolutionStrategy
} from './attendance';

// =============================================================================
// STAFF MANAGEMENT TYPES
// =============================================================================

// Re-export all staff management types for personnel tracking
export type {
  Staff,
  StaffRole,
  ProfessionalDevelopment,
  StaffSchedule,
  PerformanceEvaluation,
  Certification,
  EmergencyContact,
  StaffFilter,
  StaffValidation,
  StaffConflictData,
  ContractInfo,
  PayrollInfo,
  BenefitsInfo,
  LeaveRequest,
  SubstituteTeacher,
  ProfessionalGoal,
  MentorshipProgram,
  StaffCommittee,
  TeacherLicense,
  CredentialVerification,
  BackgroundCheck,
  StaffDirectory,
  WorkSchedule,
  TimeOffBalance,
  StaffMeeting,
  TrainingRecord
} from './staff';

export {
  StaffStatus,
  StaffRole as StaffRoleEnum,
  DepartmentType,
  EmploymentType,
  CertificationType,
  EvaluationRating,
  ContractType,
  LeaveType,
  SubstituteAvailability,
  GoalStatus,
  MentorshipStatus,
  CommitteeRole,
  LicenseStatus,
  CredentialStatus,
  BackgroundCheckStatus,
  ScheduleType as StaffScheduleType,
  MeetingType,
  TrainingType,
  StaffConflictType,
  ConflictResolutionStrategy as StaffConflictResolutionStrategy
} from './staff';

// =============================================================================
// SUPPLY CHAIN & INVENTORY TYPES
// =============================================================================

// Re-export all supply chain types for resource management
export type {
  Supply,
  SupplyAllocation,
  InventorySummary,
  SupplyRequest,
  Vendor,
  PurchaseOrder,
  SupplyFilter,
  SupplyValidation,
  SupplyConflictData,
  WarehouseLocation,
  StockAlert,
  DeliverySchedule,
  QualityControl,
  CostTracking,
  BudgetAllocation,
  Requisition,
  Approval,
  SupplyChain,
  AssetTag,
  MaintenanceSchedule,
  WarrantyInfo,
  DepreciationSchedule,
  DisposalRecord,
  AuditTrail,
  ComplianceCheck as SupplyComplianceCheck
} from './supply';

export {
  SupplyCategory,
  InventoryStatus,
  SupplyStatus,
  AllocationStatus,
  RequestStatus as SupplyRequestStatus,
  VendorStatus,
  OrderStatus,
  AlertType as SupplyAlertType,
  DeliveryStatus,
  QualityStatus,
  BudgetStatus,
  ApprovalStatus,
  AssetCondition,
  MaintenanceType,
  WarrantyStatus,
  DisposalMethod,
  AuditType as SupplyAuditType,
  ComplianceStatus as SupplyComplianceStatus,
  SupplyConflictType,
  ConflictResolutionStrategy as SupplyConflictResolutionStrategy
} from './supply';

// =============================================================================
// INFRASTRUCTURE & FACILITY TYPES
// =============================================================================

// Re-export all infrastructure types for facility management
export type {
  Infrastructure,
  ConditionAssessment,
  MaintenanceRecord,
  InfrastructureFilter,
  InfrastructureValidation,
  InfrastructureConflictData,
  FacilitySchedule,
  RoomAssignment,
  SafetyInspection,
  UtilityUsage,
  EnergyEfficiency,
  AccessibilityFeature,
  SecuritySystem,
  EmergencyProtocol,
  CapacityManagement,
  SpaceUtilization,
  RenovationProject,
  ComplianceInspection,
  EnvironmentalControl,
  TechnologyIntegration,
  FurnitureInventory,
  CleaningSchedule,
  WasteManagement,
  LandscapingPlan,
  ParkingManagement
} from './infrastructure';

export {
  FacilityType,
  ConditionRating,
  MaintenanceStatus,
  InfrastructureStatus,
  PriorityLevel,
  WorkOrderStatus,
  InspectionType,
  SafetyRating,
  UtilityType,
  EfficiencyRating,
  AccessibilityLevel,
  SecurityLevel,
  ProtocolType,
  UsageType,
  ProjectStatus,
  ComplianceLevel as InfrastructureComplianceLevel,
  ControlType,
  IntegrationType,
  FurnitureType,
  CleaningFrequency,
  WasteType,
  PlanType as InfrastructurePlanType,
  ParkingType,
  InfrastructureConflictType,
  ConflictResolutionStrategy as InfrastructureConflictResolutionStrategy
} from './infrastructure';

// =============================================================================
// DATABASE OPERATIONS TYPES
// =============================================================================

// Re-export all database types for IndexedDB and educational data persistence
export type {
  DatabaseConnection,
  DatabaseSchema,
  ObjectStoreDefinition,
  IndexDefinition,
  EntityRelationship,
  DatabaseTransaction,
  DatabaseQuery,
  QueryFilter,
  QuerySort,
  QueryPagination,
  DatabaseOperation,
  DatabaseResult,
  DatabaseError,
  DatabaseWarning,
  SchemaMigration,
  MigrationOperation,
  DataTransformation,
  DatabasePerformance,
  QueryPerformanceMetrics,
  StoragePerformanceMetrics,
  IndexPerformanceMetrics,
  TransactionPerformanceMetrics,
  EducationalPerformanceMetrics,
  DatabaseAuditEntry,
  DatabaseBackup,
  EducationalComplianceSettings,
  SchemaConstraint,
  EducationalConstraint,
  RoleBasedQueryFilter,
  EducationalTransactionContext,
  EducationalQueryContext,
  EducationalOperationContext,
  EducationalValidationResult as DatabaseEducationalValidationResult,
  EducationalAuditContext,
  EducationalDataIntegrityCheck,
  EducationalImpactAssessment as DatabaseEducationalImpactAssessment,
  EducationalFilterRule,
  EducationalMigrationImpact,
  EducationalFieldMapping,
  EducationalBusinessRule,
  SlowQueryInfo,
  EducationalQueryPattern,
  EducationalDataDistribution,
  IndexUsageInfo,
  MissingIndexRecommendation
} from './database';

export {
  DatabaseEntity,
  RelationshipType,
  TransactionMode,
  TransactionDurability,
  QueryOperation,
  FilterOperator as DatabaseFilterOperator,
  LogicalOperator,
  SortDirection as DatabaseSortDirection,
  OperationType,
  DatabaseErrorCode,
  DatabaseWarningCode,
  MigrationOperationType,
  TransformationType,
  BackupType,
  CompressionType as DatabaseCompressionType,
  EncryptionType as DatabaseEncryptionType,
  BackupStatus,
  ConstraintType as DatabaseConstraintType,
  EnforcementLevel,
  ComplianceCategory,
  AccessLevel,
  DataClassification,
  ComplianceLevel as DatabaseComplianceLevel,
  EducationalOperationType as DatabaseEducationalOperationType,
  EducationalBusinessProcess,
  EducationalAuditType,
  ComplianceImplication as DatabaseComplianceImplication,
  IntegrityCheckType,
  IntegrityCheckStatus,
  FindingSeverity,
  OperationalImpact,
  ComplianceRisk,
  FilterRuleType,
  EducationalSortPriority,
  DataLossRisk,
  ComplianceImpact,
  BusinessRuleCategory,
  QueryPatternType,
  OptimizationPotential,
  PerformanceImpact
} from './database';

// =============================================================================
// NOTIFICATION SYSTEM TYPES
// =============================================================================

// Re-export all notification types for educational communication
export type {
  Notification,
  NotificationTemplate,
  NotificationDelivery,
  NotificationPreference,
  NotificationFilter,
  NotificationValidation,
  NotificationConflictData,
  PushNotification,
  EmailNotification,
  SMSNotification,
  NotificationSchedule,
  NotificationRecipient,
  NotificationLog,
  DeliveryReport,
  NotificationAnalytics,
  TemplateVariable,
  NotificationGroup,
  EmergencyNotification,
  ParentNotification,
  StaffAnnouncement,
  StudentAlert,
  SystemNotification,
  MaintenanceNotice,
  EventReminder,
  AttendanceNotification,
  GradeNotification
} from './notification';

export {
  NotificationType,
  NotificationChannel,
  NotificationPriority,
  DeliveryStatus,
  NotificationStatus,
  TemplateType,
  RecipientType,
  ScheduleType as NotificationScheduleType,
  FrequencyType,
  DeliveryMethod,
  ContentType as NotificationContentType,
  LocalizationType,
  PersonalizationType,
  TrackingType,
  AnalyticsType,
  GroupType,
  EmergencyLevel,
  ParentChannel,
  AnnouncementType,
  AlertLevel,
  SystemEventType,
  MaintenanceType as NotificationMaintenanceType,
  EventType,
  NotificationConflictType,
  ConflictResolutionStrategy as NotificationConflictResolutionStrategy
} from './notification';

// =============================================================================
// REPORTING & ANALYTICS TYPES
// =============================================================================

// Re-export all report types for educational analytics and reporting
export type {
  Report,
  ReportTemplate,
  ReportData,
  ReportMetadata,
  ReportPermissions,
  ReportSchedule,
  ReportDistribution,
  ReportCompliance,
  ReportParameters,
  ReportLayout,
  ReportStyling,
  ReportSection,
  ReportAggregation,
  ReportChart,
  ReportSummary,
  ReportFilter,
  ReportSortOption,
  ReportValidation,
  ReportConflictData,
  DateRange as ReportDateRange,
  DataRestriction,
  PageMargins,
  ReportHeaderFooter,
  ReportLogo,
  ReportImage,
  ChartDataset,
  ChartData,
  ChartLegend,
  ChartTitle,
  ChartOptions,
  ChartPosition,
  SectionContent,
  KeyMetric,
  DeliveryPreferences,
  ValidationError as ReportValidationError,
  ValidationWarning as ReportValidationWarning,
  ComplianceCheck,
  ReportRecipient,
  EducationalReportContext,
  StudentProgressReport,
  StaffPerformanceReport,
  ComplianceAuditReport
} from './report';

export {
  ReportType,
  ReportFormat,
  ReportStatus,
  ReportFrequency,
  FilterOperator as ReportFilterOperator,
  FilterDataType,
  FilterCondition,
  SortDirection as ReportSortDirection,
  PageOrientation,
  PageSize,
  SectionType,
  ReportTheme,
  AggregationFunction,
  ChartType,
  DataClassification as ReportDataClassification,
  RestrictionType,
  Alignment,
  TrendDirection,
  ReportConflictType,
  ConflictResolutionStrategy as ReportConflictResolutionStrategy,
  ComplianceStatus as ReportComplianceStatus
} from './report';

// =============================================================================
// UTILITY TYPES & TYPE GUARDS
// =============================================================================

// Common utility types for educational domain
export type EntityId = string;
export type Timestamp = number;
export type AcademicYear = string; // Format: "YYYY-YYYY"
export type EmailAddress = string;
export type PhoneNumber = string;
export type Base64String = string;
export type UUID = string;
export type HttpUrl = string;
export type ISODateString = string;

// Generic educational entity types
export type EducationalEntity = Student | Staff | Class | AttendanceRecord | Supply | Infrastructure;
export type EntityStatus = StudentStatus | StaffStatus | ClassStatus | AttendanceStatus | SupplyStatus | InventoryStatus;
export type ValidationResult = StudentValidation | StaffValidation | ClassValidation | AttendanceValidation | SupplyValidation | InfrastructureValidation;
export type ConflictData = StudentConflictData | StaffConflictData | ClassConflictData | AttendanceConflictData | SupplyConflictData | InfrastructureConflictData;

// Educational workflow types
export type WorkflowStage = 'draft' | 'pending' | 'in_progress' | 'review' | 'approved' | 'rejected' | 'completed' | 'archived';
export type ApprovalLevel = 'none' | 'supervisor' | 'manager' | 'principal' | 'district';
export type DataSensitivity = 'public' | 'internal' | 'confidential' | 'restricted' | 'ferpa_protected';

// PWA and offline-first types
export type ServiceWorkerMessage = {
  type: 'SYNC_REQUEST' | 'CACHE_UPDATE' | 'OFFLINE_READY' | 'VERSION_UPDATE';
  payload?: any;
  timestamp: number;
};

export type IndexedDBSchema = {
  version: number;
  stores: Record<DatabaseEntity, ObjectStoreDefinition>;
};

// Educational compliance types
export type PrivacyLevel = 'public' | 'directory' | 'educational_interest' | 'parental_consent' | 'written_consent';
export type DataRetentionPeriod = '1_year' | '3_years' | '5_years' | '7_years' | 'permanent' | 'until_graduation';
export type ConsentType = 'ferpa_directory' | 'coppa_parental' | 'marketing' | 'research' | 'third_party_sharing';

// Role-based access control types
export type PermissionScope = 'own' | 'class' | 'school' | 'district' | 'system';
export type AccessControlRule = {
  resource: string;
  action: PermissionAction;
  scope: PermissionScope;
  conditions?: Record<string, any>;
};

// Educational calendar and time types
export type SchoolCalendarEvent = {
  id: string;
  title: string;
  type: 'holiday' | 'professional_development' | 'testing' | 'event' | 'break';
  startDate: Date;
  endDate: Date;
  allDay: boolean;
  recurring: boolean;
};

// Type guards for runtime validation
export function isEducationalEntity(entity: any): entity is EducationalEntity {
  return entity && typeof entity === 'object' && 'createdAt' in entity && 'updatedAt' in entity && 'syncStatus' in entity;
}

export function isValidAcademicYear(year: string): boolean {
  const regex = /^\d{4}-\d{4}$/;
  if (!regex.test(year)) return false;
  const [startYear, endYear] = year.split('-').map(Number);
  return endYear === startYear + 1;
}

export function isFerpaProtectedData(entity: EducationalEntity): boolean {
  return (entity as any).ferpaRights?.rightsTransferred === false || 
         (entity as any).isUnder13 === true;
}

export function requiresParentalConsent(entity: EducationalEntity): boolean {
  return (entity as any).isUnder13 === true && 
         (entity as any).coppaConsent?.hasConsent !== true;
}

// =============================================================================
// DEFAULT CONFIGURATIONS
// =============================================================================

// Default configurations for educational compliance
export const DEFAULT_FERPA_SETTINGS = {
  directoryInfoOptOut: false,
  auditTrailRequired: true,
  parentalAccessEnabled: true,
  disclosureLogging: true,
  retentionPeriod: 2555 * 24 * 60 * 60 * 1000 // 7 years
} as const;

export const DEFAULT_COPPA_SETTINGS = {
  parentalConsentRequired: true,
  dataMinimization: true,
  thirdPartySharing: false,
  marketingOptOut: true,
  verifiableConsent: true
} as const;

export const DEFAULT_PWA_CONFIG = {
  offlineFirst: true,
  backgroundSync: true,
  cacheFirst: ['images', 'css', 'js'],
  networkFirst: ['api', 'data'],
  maxCacheAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  syncRetryAttempts: 5
} as const;

// =============================================================================
// EDUCATIONAL DOMAIN CONSTANTS
// =============================================================================

export const GRADE_LEVELS = [
  'prekindergarten',
  'kindergarten',
  'grade_1',
  'grade_2',
  'grade_3',
  'grade_4',
  'grade_5',
  'grade_6',
  'grade_7',
  'grade_8',
  'grade_9',
  'grade_10',
  'grade_11',
  'grade_12'
] as const;

export const ACADEMIC_SUBJECTS = [
  'mathematics',
  'english_language_arts',
  'science',
  'social_studies',
  'physical_education',
  'art',
  'music',
  'foreign_language',
  'technology',
  'career_education'
] as const;

export const ATTENDANCE_CODES = {
  PRESENT: 'P',
  ABSENT: 'A',
  TARDY: 'T',
  EXCUSED_ABSENT: 'EA',
  EXCUSED_TARDY: 'ET',
  EARLY_DISMISSAL: 'ED'
} as const;

// =============================================================================
// TYPE SYSTEM METADATA
// =============================================================================

export const TYPE_SYSTEM_INFO = {
  version: EDUCATIONAL_TYPES_VERSION,
  namespace: PWA_TYPE_NAMESPACE,
  offlineFirst: OFFLINE_FIRST_TYPES,
  ferpaCompliant: FERPA_COMPLIANT_TYPES,
  supportedEntities: [
    'students',
    'staff',
    'classes',
    'attendance',
    'supplies',
    'infrastructure',
    'notifications',
    'reports'
  ] as const,
  complianceFrameworks: [
    'FERPA',
    'COPPA',
    'GDPR',
    'CCPA'
  ] as const,
  lastUpdated: new Date().toISOString()
} as const;

// Export type system for external consumption
export default {
  version: TYPE_SYSTEM_INFO.version,
  namespace: TYPE_SYSTEM_INFO.namespace,
  compliance: {
    ferpa: FERPA_COMPLIANT_TYPES,
    offlineFirst: OFFLINE_FIRST_TYPES
  },
  entities: TYPE_SYSTEM_INFO.supportedEntities,
  lastUpdated: TYPE_SYSTEM_INFO.lastUpdated
} as const;