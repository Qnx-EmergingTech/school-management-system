// Database abstraction layer for offline-first School Management System PWA
// Provides comprehensive IndexedDB operations with educational compliance and synchronization

import {
  Student,
  StudentStatus,
  StudentFilter,
  StudentValidation,
  StudentConflictData,
  GradeLevel
} from './student';

import {
  Staff,
  StaffStatus,
  UserRole,
  StaffFilter,
  StaffValidation
} from './staff';

import {
  Class,
  ClassStatus,
  ClassFilter,
  ClassValidation
} from './class';

import {
  AttendanceRecord,
  AttendanceStatus,
  AttendanceFilter,
  AttendanceValidation
} from './attendance';

import {
  Supply,
  SupplyStatus,
  SupplyFilter,
  SupplyValidation
} from './supply';

import {
  Infrastructure,
  FacilityStatus,
  InfrastructureFilter,
  InfrastructureValidation
} from './infrastructure';

import {
  SyncStatus,
  SyncOperation,
  ConflictResolution,
  SyncBatch,
  SyncResult
} from './sync';

import {
  UserRole as AuthUserRole,
  Permission,
  AuditLog,
  AuthUser
} from './auth';

// Global database configuration constants
export const DATABASE_NAME = "SchoolManagementDB";
export const DATABASE_VERSION = 3;
export const MAX_STORAGE_QUOTA_BYTES = 60 * 1024 * 1024 * 1024; // 60GB
export const DEFAULT_PAGE_SIZE = 50;
export const MAX_BATCH_SIZE = 1000;
export const INDEX_REBUILD_THRESHOLD = 10000;
export const TRANSACTION_TIMEOUT_MS = 30000;

// Core Database Connection Interface
export interface DatabaseConnection {
  readonly dbName: string;
  readonly version: number;
  readonly db: IDBDatabase | null;
  readonly isOpen: boolean;
  readonly lastError: string | null;
  readonly connectionId: string;
  readonly openedAt: number;
  readonly lastActivity: number;
}

// Database Schema Definition
export interface DatabaseSchema {
  readonly version: number;
  readonly objectStores: ObjectStoreDefinition[];
  readonly relationships: EntityRelationship[];
  readonly migrations: SchemaMigration[];
  readonly constraints: SchemaConstraint[];
  readonly educationalCompliance: EducationalComplianceSettings;
}

// Object Store Configuration
export interface ObjectStoreDefinition {
  readonly name: DatabaseEntity;
  readonly keyPath: string | string[];
  readonly autoIncrement: boolean;
  readonly indexes: IndexDefinition[];
  readonly encryptedFields: string[];
  readonly auditRequired: boolean;
  readonly ferpaProtected: boolean;
  readonly syncEnabled: boolean;
}

// Index Definition for Optimized Querying
export interface IndexDefinition {
  readonly name: string;
  readonly keyPath: string | string[];
  readonly unique: boolean;
  readonly multiEntry: boolean;
  readonly sparse: boolean;
  readonly educationalContext: boolean;
}

// Database Entity Types
export type DatabaseEntity = 
  | 'students'
  | 'staff'
  | 'classes'
  | 'attendance'
  | 'supplies'
  | 'infrastructure'
  | 'audit_logs'
  | 'sync_queue'
  | 'user_sessions'
  | 'notifications'
  | 'reports';

// Entity Relationship Management
export interface EntityRelationship {
  readonly parentEntity: DatabaseEntity;
  readonly childEntity: DatabaseEntity;
  readonly relationshipType: RelationshipType;
  readonly foreignKey: string;
  readonly cascadeDelete: boolean;
  readonly educationalConstraints: EducationalConstraint[];
}

// Relationship Types for Educational Data Model
export enum RelationshipType {
  ONE_TO_ONE = 'one_to_one',
  ONE_TO_MANY = 'one_to_many',
  MANY_TO_MANY = 'many_to_many',
  HIERARCHICAL = 'hierarchical'
}

// Database Transaction Management
export interface DatabaseTransaction {
  readonly transactionId: string;
  readonly objectStores: DatabaseEntity[];
  readonly mode: TransactionMode;
  readonly durability: TransactionDurability;
  readonly startTime: number;
  readonly timeout: number;
  readonly userId: string;
  readonly educationalContext: EducationalTransactionContext;
  readonly auditRequired: boolean;
}

// Transaction Mode Enumeration
export enum TransactionMode {
  READONLY = 'readonly',
  READWRITE = 'readwrite',
  VERSIONCHANGE = 'versionchange'
}

// Transaction Durability Levels
export enum TransactionDurability {
  DEFAULT = 'default',
  STRICT = 'strict',
  RELAXED = 'relaxed'
}

// Comprehensive Query Interface
export interface DatabaseQuery {
  readonly entity: DatabaseEntity;
  readonly operation: QueryOperation;
  readonly filters: QueryFilter[];
  readonly sorting: QuerySort[];
  readonly pagination: QueryPagination;
  readonly includeRelated: string[];
  readonly roleBasedFilter: RoleBasedQueryFilter;
  readonly educationalContext: EducationalQueryContext;
}

// Query Operation Types
export enum QueryOperation {
  SELECT = 'select',
  COUNT = 'count',
  AGGREGATE = 'aggregate',
  SEARCH = 'search',
  DISTINCT = 'distinct'
}

// Query Filter Configuration
export interface QueryFilter {
  readonly field: string;
  readonly operator: FilterOperator;
  readonly value: any;
  readonly logicalOperator: LogicalOperator;
  readonly educationalRule: EducationalFilterRule;
}

// Filter Operator Enumeration
export enum FilterOperator {
  EQUALS = 'equals',
  NOT_EQUALS = 'not_equals',
  GREATER_THAN = 'greater_than',
  LESS_THAN = 'less_than',
  CONTAINS = 'contains',
  STARTS_WITH = 'starts_with',
  IN = 'in',
  BETWEEN = 'between',
  IS_NULL = 'is_null',
  IS_NOT_NULL = 'is_not_null'
}

// Logical Operator Enumeration
export enum LogicalOperator {
  AND = 'and',
  OR = 'or',
  NOT = 'not'
}

// Query Sorting Configuration
export interface QuerySort {
  readonly field: string;
  readonly direction: SortDirection;
  readonly priority: number;
  readonly educationalPriority: EducationalSortPriority;
}

// Sort Direction Enumeration
export enum SortDirection {
  ASC = 'asc',
  DESC = 'desc'
}

// Query Pagination Configuration
export interface QueryPagination {
  readonly page: number;
  readonly pageSize: number;
  readonly offset: number;
  readonly limit: number;
  readonly totalCount: number;
  readonly hasNextPage: boolean;
  readonly hasPreviousPage: boolean;
}

// Database Operation Interface
export interface DatabaseOperation {
  readonly operationId: string;
  readonly entity: DatabaseEntity;
  readonly operation: OperationType;
  readonly data: any;
  readonly conditions: QueryFilter[];
  readonly userId: string;
  readonly timestamp: number;
  readonly educationalContext: EducationalOperationContext;
  readonly auditRequired: boolean;
  readonly syncPriority: SyncPriority;
}

// Operation Type Enumeration
export enum OperationType {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  BULK_CREATE = 'bulk_create',
  BULK_UPDATE = 'bulk_update',
  BULK_DELETE = 'bulk_delete',
  UPSERT = 'upsert'
}

// Database Operation Result
export interface DatabaseResult {
  readonly success: boolean;
  readonly data: any;
  readonly count: number;
  readonly errors: DatabaseError[];
  readonly warnings: DatabaseWarning[];
  readonly executionTime: number;
  readonly operationId: string;
  readonly educationalValidation: EducationalValidationResult;
  readonly auditTrail: DatabaseAuditEntry[];
}

// Database Error Management
export interface DatabaseError {
  readonly errorId: string;
  readonly code: DatabaseErrorCode;
  readonly message: string;
  readonly field: string;
  readonly severity: ErrorSeverity;
  readonly entity: DatabaseEntity;
  readonly operation: OperationType;
  readonly timestamp: number;
  readonly educationalContext: string;
  readonly stackTrace: string;
}

// Database Error Codes
export enum DatabaseErrorCode {
  CONSTRAINT_VIOLATION = 'constraint_violation',
  UNIQUE_CONSTRAINT = 'unique_constraint',
  FOREIGN_KEY_VIOLATION = 'foreign_key_violation',
  TRANSACTION_FAILED = 'transaction_failed',
  QUOTA_EXCEEDED = 'quota_exceeded',
  VALIDATION_ERROR = 'validation_error',
  PERMISSION_DENIED = 'permission_denied',
  EDUCATIONAL_RULE_VIOLATION = 'educational_rule_violation',
  FERPA_VIOLATION = 'ferpa_violation',
  SYNC_CONFLICT = 'sync_conflict'
}

// Database Warning Management
export interface DatabaseWarning {
  readonly warningId: string;
  readonly code: DatabaseWarningCode;
  readonly message: string;
  readonly suggestion: string;
  readonly entity: DatabaseEntity;
  readonly field: string;
  readonly timestamp: number;
}

// Database Warning Codes
export enum DatabaseWarningCode {
  PERFORMANCE_DEGRADED = 'performance_degraded',
  STORAGE_LIMIT_APPROACHING = 'storage_limit_approaching',
  INDEX_RECOMMENDATION = 'index_recommendation',
  DEPRECATED_FIELD = 'deprecated_field',
  EDUCATIONAL_BEST_PRACTICE = 'educational_best_practice',
  SYNC_RECOMMENDATION = 'sync_recommendation'
}

// Schema Migration Management
export interface SchemaMigration {
  readonly migrationId: string;
  readonly fromVersion: number;
  readonly toVersion: number;
  readonly description: string;
  readonly operations: MigrationOperation[];
  readonly rollbackOperations: MigrationOperation[];
  readonly dataPreservation: boolean;
  readonly educationalImpact: EducationalMigrationImpact;
  readonly executedAt: number;
}

// Migration Operation Configuration
export interface MigrationOperation {
  readonly operationType: MigrationOperationType;
  readonly entity: DatabaseEntity;
  readonly details: Record<string, any>;
  readonly order: number;
  readonly dataTransformation: DataTransformation;
}

// Migration Operation Types
export enum MigrationOperationType {
  CREATE_OBJECT_STORE = 'create_object_store',
  DELETE_OBJECT_STORE = 'delete_object_store',
  CREATE_INDEX = 'create_index',
  DELETE_INDEX = 'delete_index',
  MODIFY_SCHEMA = 'modify_schema',
  TRANSFORM_DATA = 'transform_data',
  ADD_ENCRYPTION = 'add_encryption',
  UPDATE_CONSTRAINTS = 'update_constraints'
}

// Data Transformation Interface
export interface DataTransformation {
  readonly transformationType: TransformationType;
  readonly sourceField: string;
  readonly targetField: string;
  readonly transformationFunction: string;
  readonly preserveOriginal: boolean;
  readonly educationalMapping: EducationalFieldMapping;
}

// Transformation Type Enumeration
export enum TransformationType {
  RENAME_FIELD = 'rename_field',
  CHANGE_TYPE = 'change_type',
  SPLIT_FIELD = 'split_field',
  MERGE_FIELDS = 'merge_fields',
  NORMALIZE_VALUE = 'normalize_value',
  ENCRYPT_FIELD = 'encrypt_field',
  EDUCATIONAL_FORMAT = 'educational_format'
}

// Database Performance Monitoring
export interface DatabasePerformance {
  readonly queryMetrics: QueryPerformanceMetrics;
  readonly storageMetrics: StoragePerformanceMetrics;
  readonly indexMetrics: IndexPerformanceMetrics;
  readonly transactionMetrics: TransactionPerformanceMetrics;
  readonly educationalMetrics: EducationalPerformanceMetrics;
  readonly timestamp: number;
}

// Query Performance Metrics
export interface QueryPerformanceMetrics {
  readonly averageQueryTime: number;
  readonly slowestQueries: SlowQueryInfo[];
  readonly queryCount: number;
  readonly cacheHitRatio: number;
  readonly indexUsageRatio: number;
  readonly educationalQueryPatterns: EducationalQueryPattern[];
}

// Storage Performance Metrics
export interface StoragePerformanceMetrics {
  readonly totalSize: number;
  readonly usedSize: number;
  readonly availableSize: number;
  readonly entitySizes: Record<DatabaseEntity, number>;
  readonly growthRate: number;
  readonly compressionRatio: number;
  readonly educationalDataDistribution: EducationalDataDistribution;
}

// Database Audit Entry
export interface DatabaseAuditEntry {
  readonly auditId: string;
  readonly operationId: string;
  readonly entity: DatabaseEntity;
  readonly entityId: string;
  readonly operation: OperationType;
  readonly userId: string;
  readonly userRole: UserRole;
  readonly timestamp: number;
  readonly oldValues: Record<string, any>;
  readonly newValues: Record<string, any>;
  readonly educationalContext: EducationalAuditContext;
  readonly complianceFlags: ComplianceFlag[];
  readonly ipAddress: string;
  readonly userAgent: string;
}

// Database Backup Management
export interface DatabaseBackup {
  readonly backupId: string;
  readonly backupType: BackupType;
  readonly entities: DatabaseEntity[];
  readonly timestamp: number;
  readonly size: number;
  readonly compression: CompressionType;
  readonly encryption: EncryptionType;
  readonly educationalDataIntegrity: EducationalDataIntegrityCheck;
  readonly retentionPeriod: number;
  readonly status: BackupStatus;
}

// Backup Type Enumeration
export enum BackupType {
  FULL = 'full',
  INCREMENTAL = 'incremental',
  DIFFERENTIAL = 'differential',
  EDUCATIONAL_SNAPSHOT = 'educational_snapshot'
}

// Compression Type Enumeration
export enum CompressionType {
  NONE = 'none',
  GZIP = 'gzip',
  BROTLI = 'brotli',
  LZMA = 'lzma'
}

// Encryption Type Enumeration
export enum EncryptionType {
  NONE = 'none',
  AES_256_GCM = 'aes_256_gcm',
  AES_256_CBC = 'aes_256_cbc',
  FERPA_COMPLIANT = 'ferpa_compliant'
}

// Backup Status Enumeration
export enum BackupStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CORRUPTED = 'corrupted',
  EXPIRED = 'expired'
}

// Educational Compliance Settings
export interface EducationalComplianceSettings {
  readonly ferpaEnabled: boolean;
  readonly coppaEnabled: boolean;
  readonly auditTrailRequired: boolean;
  readonly dataRetentionPeriod: number;
  readonly encryptionRequired: boolean;
  readonly accessLogRequired: boolean;
  readonly parentalConsentRequired: boolean;
  readonly dataMinimization: boolean;
}

// Schema Constraint Management
export interface SchemaConstraint {
  readonly constraintId: string;
  readonly entity: DatabaseEntity;
  readonly constraintType: ConstraintType;
  readonly fields: string[];
  readonly expression: string;
  readonly educationalRule: EducationalBusinessRule;
  readonly errorMessage: string;
}

// Constraint Type Enumeration
export enum ConstraintType {
  UNIQUE = 'unique',
  NOT_NULL = 'not_null',
  CHECK = 'check',
  FOREIGN_KEY = 'foreign_key',
  EDUCATIONAL_RULE = 'educational_rule',
  FERPA_PROTECTION = 'ferpa_protection'
}

// Educational Constraint Management
export interface EducationalConstraint {
  readonly constraintName: string;
  readonly description: string;
  readonly enforcementLevel: EnforcementLevel;
  readonly complianceCategory: ComplianceCategory;
}

// Enforcement Level Enumeration
export enum EnforcementLevel {
  WARNING = 'warning',
  ERROR = 'error',
  BLOCKING = 'blocking'
}

// Compliance Category Enumeration
export enum ComplianceCategory {
  FERPA = 'ferpa',
  COPPA = 'coppa',
  EDUCATIONAL_POLICY = 'educational_policy',
  DATA_INTEGRITY = 'data_integrity',
  BUSINESS_RULE = 'business_rule'
}

// Role-Based Query Filter
export interface RoleBasedQueryFilter {
  readonly userRole: UserRole;
  readonly userId: string;
  readonly schoolId: string;
  readonly classIds: string[];
  readonly accessLevel: AccessLevel;
  readonly dataClassification: DataClassification;
}

// Access Level Enumeration
export enum AccessLevel {
  PUBLIC = 'public',
  INTERNAL = 'internal',
  CONFIDENTIAL = 'confidential',
  RESTRICTED = 'restricted',
  FERPA_PROTECTED = 'ferpa_protected'
}

// Data Classification Enumeration
export enum DataClassification {
  PUBLIC = 'public',
  INTERNAL = 'internal',
  CONFIDENTIAL = 'confidential',
  RESTRICTED = 'restricted',
  FERPA_PROTECTED = 'ferpa_protected'
}

// Educational Transaction Context
export interface EducationalTransactionContext {
  readonly schoolId: string;
  readonly academicYear: string;
  readonly semester: string;
  readonly userRole: UserRole;
  readonly classIds: string[];
  readonly complianceLevel: ComplianceLevel;
}

// Compliance Level Enumeration
export enum ComplianceLevel {
  GENERAL = 'general',
  FERPA = 'ferpa',
  COPPA = 'coppa',
  ADMINISTRATIVE = 'administrative',
  HIGH_SECURITY = 'high_security'
}

// Educational Query Context
export interface EducationalQueryContext {
  readonly academicYear: string;
  readonly semester: string;
  readonly gradeLevel: GradeLevel;
  readonly includeInactive: boolean;
  readonly respectPrivacySettings: boolean;
}

// Educational Operation Context
export interface EducationalOperationContext {
  readonly operationType: EducationalOperationType;
  readonly businessProcess: EducationalBusinessProcess;
  readonly complianceRequired: boolean;
  readonly parentalConsentRequired: boolean;
}

// Educational Operation Type Enumeration
export enum EducationalOperationType {
  ENROLLMENT = 'enrollment',
  ATTENDANCE = 'attendance',
  GRADING = 'grading',
  RESOURCE_ALLOCATION = 'resource_allocation',
  FACILITY_MANAGEMENT = 'facility_management',
  STAFF_MANAGEMENT = 'staff_management'
}

// Educational Business Process Enumeration
export enum EducationalBusinessProcess {
  STUDENT_LIFECYCLE = 'student_lifecycle',
  ACADEMIC_MANAGEMENT = 'academic_management',
  RESOURCE_MANAGEMENT = 'resource_management',
  COMPLIANCE_MONITORING = 'compliance_monitoring',
  OPERATIONAL_SUPPORT = 'operational_support'
}

// Educational Validation Result
export interface EducationalValidationResult {
  readonly isValid: boolean;
  readonly ferpaCompliant: boolean;
  readonly coppaCompliant: boolean;
  readonly academicRulesValid: boolean;
  readonly violations: ValidationViolation[];
  readonly recommendations: string[];
}

// Validation Violation Interface
export interface ValidationViolation {
  readonly violationId: string;
  readonly type: ViolationType;
  readonly field: string;
  readonly rule: string;
  readonly description: string;
  readonly severity: ViolationSeverity;
}

// Violation Type Enumeration
export enum ViolationType {
  FERPA = 'ferpa',
  COPPA = 'coppa',
  ACADEMIC_RULE = 'academic_rule',
  DATA_QUALITY = 'data_quality',
  BUSINESS_RULE = 'business_rule',
  REFERENTIAL_INTEGRITY = 'referential_integrity'
}

// Violation Severity Enumeration
export enum ViolationSeverity {
  MINOR = 'minor',
  MODERATE = 'moderate',
  MAJOR = 'major',
  CRITICAL = 'critical',
  BLOCKING = 'blocking'
}

// Educational Audit Context
export interface EducationalAuditContext {
  readonly auditType: EducationalAuditType;
  readonly dataClassification: DataClassification;
  readonly affectedStudents: string[];
  readonly parentalConsentImpact: boolean;
  readonly complianceImplication: ComplianceImplication;
}

// Educational Audit Type Enumeration
export enum EducationalAuditType {
  DATA_ACCESS = 'data_access',
  DATA_MODIFICATION = 'data_modification',
  PRIVILEGE_ESCALATION = 'privilege_escalation',
  COMPLIANCE_CHECK = 'compliance_check',
  SECURITY_EVENT = 'security_event'
}

// Compliance Implication Enumeration
export enum ComplianceImplication {
  NONE = 'none',
  FERPA_DISCLOSURE = 'ferpa_disclosure',
  COPPA_VIOLATION = 'coppa_violation',
  POLICY_BREACH = 'policy_breach',
  AUDIT_REQUIRED = 'audit_required'
}

// Educational Data Integrity Check
export interface EducationalDataIntegrityCheck {
  readonly checkId: string;
  readonly checkType: IntegrityCheckType;
  readonly timestamp: number;
  readonly status: IntegrityCheckStatus;
  readonly findings: IntegrityFinding[];
  readonly educationalImpact: EducationalImpactAssessment;
}

// Integrity Check Type Enumeration
export enum IntegrityCheckType {
  REFERENTIAL_INTEGRITY = 'referential_integrity',
  DATA_CONSISTENCY = 'data_consistency',
  EDUCATIONAL_RULES = 'educational_rules',
  COMPLIANCE_VALIDATION = 'compliance_validation',
  BACKUP_VERIFICATION = 'backup_verification'
}

// Integrity Check Status Enumeration
export enum IntegrityCheckStatus {
  PASSED = 'passed',
  FAILED = 'failed',
  WARNING = 'warning',
  IN_PROGRESS = 'in_progress',
  SKIPPED = 'skipped'
}

// Integrity Finding Interface
export interface IntegrityFinding {
  readonly findingId: string;
  readonly severity: FindingSeverity;
  readonly description: string;
  readonly affectedEntity: DatabaseEntity;
  readonly affectedRecords: string[];
  readonly recommendedAction: string;
}

// Finding Severity Enumeration
export enum FindingSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

// Educational Impact Assessment
export interface EducationalImpactAssessment {
  readonly affectedStudentCount: number;
  readonly affectedClassCount: number;
  readonly operationalImpact: OperationalImpact;
  readonly complianceRisk: ComplianceRisk;
  readonly immediateActionRequired: boolean;
}

// Operational Impact Enumeration
export enum OperationalImpact {
  MINIMAL = 'minimal',
  LOW = 'low',
  MODERATE = 'moderate',
  HIGH = 'high',
  SEVERE = 'severe'
}

// Compliance Risk Enumeration
export enum ComplianceRisk {
  NONE = 'none',
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  FERPA_VIOLATION = 'ferpa_violation',
  AUDIT_REQUIRED = 'audit_required'
}

// Educational Filter Rule Interface
export interface EducationalFilterRule {
  readonly ruleName: string;
  readonly ruleType: FilterRuleType;
  readonly expression: string;
  readonly priority: number;
}

// Filter Rule Type Enumeration
export enum FilterRuleType {
  ACADEMIC_YEAR = 'academic_year',
  GRADE_LEVEL = 'grade_level',
  CLASS_ASSIGNMENT = 'class_assignment',
  PRIVACY_LEVEL = 'privacy_level',
  PARENTAL_CONSENT = 'parental_consent'
}

// Educational Sort Priority Enumeration
export enum EducationalSortPriority {
  ALPHABETICAL = 'alphabetical',
  GRADE_LEVEL = 'grade_level',
  ENROLLMENT_DATE = 'enrollment_date',
  ACADEMIC_PERFORMANCE = 'academic_performance',
  ATTENDANCE_RATE = 'attendance_rate'
}

// Educational Migration Impact
export interface EducationalMigrationImpact {
  readonly affectedEntities: DatabaseEntity[];
  readonly dataLossRisk: DataLossRisk;
  readonly downtime: number;
  readonly complianceImpact: ComplianceImpact;
  readonly backupRequired: boolean;
}

// Data Loss Risk Enumeration
export enum DataLossRisk {
  NONE = 'none',
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

// Compliance Impact Enumeration
export enum ComplianceImpact {
  NONE = 'none',
  MINIMAL = 'minimal',
  MODERATE = 'moderate',
  SIGNIFICANT = 'significant',
  CRITICAL = 'critical'
}

// Educational Field Mapping
export interface EducationalFieldMapping {
  readonly sourceField: string;
  readonly targetField: string;
  readonly educationalContext: string;
  readonly dataType: string;
  readonly required: boolean;
}

// Educational Business Rule
export interface EducationalBusinessRule {
  readonly ruleId: string;
  readonly ruleName: string;
  readonly description: string;
  readonly ruleExpression: string;
  readonly category: BusinessRuleCategory;
  readonly enforcementLevel: EnforcementLevel;
}

// Business Rule Category Enumeration
export enum BusinessRuleCategory {
  ENROLLMENT = 'enrollment',
  ATTENDANCE = 'attendance',
  GRADING = 'grading',
  RESOURCE_ALLOCATION = 'resource_allocation',
  COMPLIANCE = 'compliance',
  DATA_INTEGRITY = 'data_integrity'
}

// Slow Query Information
export interface SlowQueryInfo {
  readonly queryId: string;
  readonly entity: DatabaseEntity;
  readonly operation: QueryOperation;
  readonly executionTime: number;
  readonly filters: QueryFilter[];
  readonly resultCount: number;
  readonly optimizationRecommendation: string;
}

// Educational Query Pattern
export interface EducationalQueryPattern {
  readonly patternId: string;
  readonly patternType: QueryPatternType;
  readonly frequency: number;
  readonly averageExecutionTime: number;
  readonly educationalContext: string;
  readonly optimizationPotential: OptimizationPotential;
}

// Query Pattern Type Enumeration
export enum QueryPatternType {
  STUDENT_LOOKUP = 'student_lookup',
  CLASS_ROSTER = 'class_roster',
  ATTENDANCE_REPORTS = 'attendance_reports',
  SUPPLY_INVENTORY = 'supply_inventory',
  FACILITY_MANAGEMENT = 'facility_management'
}

// Optimization Potential Enumeration
export enum OptimizationPotential {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

// Educational Data Distribution
export interface EducationalDataDistribution {
  readonly studentDataPercentage: number;
  readonly staffDataPercentage: number;
  readonly attendanceDataPercentage: number;
  readonly supplyDataPercentage: number;
  readonly infrastructureDataPercentage: number;
  readonly auditDataPercentage: number;
}

// Index Performance Metrics
export interface IndexPerformanceMetrics {
  readonly indexUsageStats: Record<string, IndexUsageInfo>;
  readonly missingIndexRecommendations: MissingIndexRecommendation[];
  readonly unusedIndexes: string[];
  readonly indexMaintenanceRequired: boolean;
}

// Index Usage Information
export interface IndexUsageInfo {
  readonly indexName: string;
  readonly usageCount: number;
  readonly averageSelectivity: number;
  readonly maintenanceCost: number;
}

// Missing Index Recommendation
export interface MissingIndexRecommendation {
  readonly entity: DatabaseEntity;
  readonly recommendedFields: string[];
  readonly queryPattern: QueryPatternType;
  readonly estimatedImpact: PerformanceImpact;
}

// Performance Impact Enumeration
export enum PerformanceImpact {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

// Transaction Performance Metrics
export interface TransactionPerformanceMetrics {
  readonly averageTransactionTime: number;
  readonly transactionCount: number;
  readonly rollbackRate: number;
  readonly deadlockCount: number;
  readonly longRunningTransactions: number;
}

// Educational Performance Metrics
export interface EducationalPerformanceMetrics {
  readonly averageStudentLookupTime: number;
  readonly attendanceProcessingTime: number;
  readonly reportGenerationTime: number;
  readonly supplyAllocationTime: number;
  readonly userSatisfactionScore: number;
}

// Compliance Flag Interface
export interface ComplianceFlag {
  readonly type: ComplianceLevel;
  readonly description: string;
  readonly severity: string;
  readonly requiresAction: boolean;
}

// Error Severity Enumeration
export enum ErrorSeverity {
  INFO = 'info',
  WARNING = 'warning',
  ERROR = 'error',
  CRITICAL = 'critical',
  FATAL = 'fatal'
}

// Sync Priority Enumeration
export enum SyncPriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  CRITICAL = 'critical',
  EMERGENCY = 'emergency'
}