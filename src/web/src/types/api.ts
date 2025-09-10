/**
 * Comprehensive TypeScript type definitions for RESTful API communication in the School Management System PWA.
 * Implements offline-first API patterns, educational data compliance (FERPA/COPPA), role-based authentication,
 * synchronization support, and comprehensive error handling for reliable educational data exchange in varying
 * network conditions. Provides complete type safety for PWA service workers, IndexedDB integration, background
 * sync operations, and cloud synchronization with educational context awareness and regulatory compliance.
 *
 * @fileoverview API communication types for educational management system PWA
 * @version 3.0.0
 * @author School Management System Team
 * @since 2024
 */

// Import educational role definitions and authentication types
import { UserRole, AuthToken } from './auth';
import { SyncStatus, ConflictResolution } from './sync';
import { BaseEntity } from './database';

// Global API configuration constants for educational system
export const DEFAULT_PAGE_SIZE = 20; // Standard pagination size for educational data
export const MAX_PAGE_SIZE = 100; // Maximum pagination size to prevent performance issues
export const API_VERSION = 'v1'; // Current API version for educational management system
export const REQUEST_TIMEOUT = 30000; // 30-second timeout for API requests in educational environments
export const MAX_RETRY_ATTEMPTS = 3; // Maximum retry attempts for failed API requests

/**
 * HTTP methods enumeration for RESTful API operations with full CRUD support
 * for educational data management and compliance requirements.
 */
export enum HttpMethod {
  GET = 'GET', // Retrieve data operations
  POST = 'POST', // Create new data operations
  PUT = 'PUT', // Full resource replacement operations
  PATCH = 'PATCH', // Partial resource update operations
  DELETE = 'DELETE', // Resource deletion operations
  HEAD = 'HEAD', // Header-only requests for resource existence checking
  OPTIONS = 'OPTIONS' // CORS preflight and API capability discovery
}

/**
 * Generic API request structure with comprehensive configuration for educational data operations
 * and offline support. Provides complete request configuration for PWA environments with
 * educational context awareness and compliance requirements.
 */
export interface ApiRequest {
  method: HttpMethod; // HTTP method for the API request
  endpoint: string; // API endpoint URL path
  data?: unknown; // Request payload data (for POST, PUT, PATCH operations)
  params?: Record<string, unknown>; // URL query parameters for filtering and configuration
  headers?: Record<string, string>; // HTTP headers for authentication and content negotiation
  timeout?: number; // Request timeout in milliseconds (defaults to REQUEST_TIMEOUT)
  retryConfig?: RetryConfig; // Retry configuration for failed requests
  cacheStrategy?: CacheStrategy; // Caching strategy for offline-first operations
}

/**
 * Standardized API response wrapper with educational data validation, pagination,
 * and conflict resolution support. Provides comprehensive response structure for
 * all API operations with educational compliance and error handling.
 */
export interface ApiResponse<T = unknown> {
  success: boolean; // Indicates whether the API operation was successful
  data?: T; // Response data payload (null/undefined for failed requests)
  error?: ApiError; // Error information for failed requests
  metadata?: ResponseMetadata; // Response metadata including performance and compliance info
  pagination?: PaginationInfo; // Pagination information for list responses
  validationErrors?: ValidationError[]; // Field-specific validation errors
  conflicts?: ConflictResolution[]; // Data conflicts requiring resolution
}

/**
 * Comprehensive API error structure with educational context, field-specific errors,
 * and retry guidance. Provides detailed error information for effective debugging
 * and user feedback in educational environments.
 */
export interface ApiError {
  code: string; // Standardized error code for programmatic handling
  message: string; // Human-readable error message
  statusCode: number; // HTTP status code from the server response
  field?: string; // Specific field that caused the error (for validation errors)
  details?: Record<string, unknown>; // Additional error context and technical details
  educationalContext?: EducationalErrorContext; // Educational-specific error context
  retryable: boolean; // Whether the request can be retried
  timestamp: number; // Error occurrence timestamp (Unix timestamp)
}

/**
 * Authenticated API request with educational role context, permissions, and school association
 * for RBAC enforcement. Extends base API request with authentication and authorization
 * information required for educational data operations.
 */
export interface AuthenticatedRequest extends ApiRequest {
  userId: string; // Authenticated user identifier
  userRole: UserRole; // User's role in the educational hierarchy
  schoolId: string; // Associated school identifier for data scoping
  token: AuthToken; // JWT authentication token with educational claims
  permissions: string[]; // Array of granted permissions for the operation
  sessionId: string; // Current session identifier for audit trails
}

/**
 * Specialized API request for background synchronization with educational data operations
 * and conflict resolution. Designed for PWA service worker operations and offline-first
 * data synchronization with educational workflow prioritization.
 */
export interface SyncApiRequest extends ApiRequest {
  operations: SyncOperation[]; // Array of sync operations to be processed
  batchId: string; // Unique identifier for the sync batch
  priority: SyncPriority; // Sync operation priority level
  clientTimestamp: number; // Client-side timestamp for conflict resolution
  conflictResolution: ConflictResolutionStrategy; // Strategy for handling data conflicts
  educationalContext: EducationalSyncContext; // Educational context for sync operations
}

/**
 * Comprehensive pagination information for large educational datasets with navigation support
 * and performance optimization. Provides complete pagination metadata for UI components
 * and efficient data loading strategies.
 */
export interface PaginationInfo {
  page: number; // Current page number (1-based)
  pageSize: number; // Number of items per page
  totalItems: number; // Total number of items across all pages
  totalPages: number; // Total number of pages available
  hasNextPage: boolean; // Whether there are more pages after current
  hasPreviousPage: boolean; // Whether there are pages before current
  nextPageUrl?: string; // Pre-constructed URL for next page request
  previousPageUrl?: string; // Pre-constructed URL for previous page request
}

/**
 * Flexible filtering parameters for educational data queries with logical operators
 * and educational scope context. Supports complex query construction for educational
 * data with role-based access control and compliance requirements.
 */
export interface FilterParams {
  field: string; // Field name to filter on
  operator: FilterOperator; // Comparison operator for the filter
  value: unknown; // Filter value (type depends on field and operator)
  logicalOperator?: LogicalOperator; // Logical operator to combine with other filters
  educationalScope?: EducationalScope; // Educational context scope for the filter
}

/**
 * Multi-field sorting parameters for educational data with priority ordering
 * and null handling. Enables complex sorting scenarios for educational datasets
 * with hierarchical and contextual ordering requirements.
 */
export interface SortParams {
  field: string; // Field name to sort by
  direction: SortDirection; // Sort direction (ascending or descending)
  priority?: number; // Sort priority for multi-field sorting (lower values first)
  nullsLast?: boolean; // Whether null values should be sorted last
}

/**
 * Response metadata with performance metrics, cache information, sync status,
 * and educational compliance details. Provides comprehensive response context
 * for monitoring, debugging, and compliance reporting.
 */
export interface ResponseMetadata {
  requestId: string; // Unique identifier for request tracking
  timestamp: number; // Response generation timestamp
  version: string; // API version used for the response
  processingTime: number; // Server-side processing time in milliseconds
  cache?: CacheInfo; // Cache hit information and metadata
  sync?: SyncInfo; // Synchronization status and information
  compliance?: ComplianceInfo; // Educational compliance status and details
}

/**
 * Field-specific validation errors with educational rule context and constraint information.
 * Provides detailed validation feedback for form inputs and data submission
 * with educational policy and compliance validation.
 */
export interface ValidationError {
  field: string; // Field name that failed validation
  code: ValidationErrorCode; // Standardized validation error code
  message: string; // Human-readable validation error message
  value?: unknown; // The value that failed validation
  constraint?: string; // Specific constraint that was violated
  educationalRule?: EducationalValidationRule; // Educational-specific validation rule
}

/**
 * Retry configuration for API requests with educational priority handling
 * and intelligent backoff strategies. Optimizes retry behavior for educational
 * environments with varying network conditions and system loads.
 */
export interface RetryConfig {
  maxAttempts: number; // Maximum number of retry attempts
  initialDelay: number; // Initial delay before first retry in milliseconds
  backoffMultiplier: number; // Multiplier for exponential backoff delay
  maxDelay: number; // Maximum delay between retry attempts
  retryableStatusCodes?: number[]; // HTTP status codes that should trigger retries
  educationalPriority?: boolean; // Whether to use educational priority in retry logic
}

/**
 * Caching strategy configuration for API responses with educational scope
 * and invalidation triggers. Optimizes PWA caching behavior for educational
 * data with appropriate cache lifetimes and invalidation patterns.
 */
export interface CacheStrategy {
  type: CacheType; // Type of caching mechanism to use
  ttl?: number; // Time-to-live for cached data in milliseconds
  keyGenerator?: string; // Custom cache key generation strategy
  invalidationTriggers?: string[]; // Events that should invalidate the cache
  educationalScope?: EducationalScope; // Educational context for cache scoping
}

/**
 * Cache hit information for API responses with age and TTL details
 * for performance optimization. Provides cache debugging information
 * and cache efficiency metrics for PWA performance monitoring.
 */
export interface CacheInfo {
  hit: boolean; // Whether the response was served from cache
  key: string; // Cache key used for storing/retrieving the data
  age?: number; // Age of cached data in milliseconds
  ttl?: number; // Time-to-live remaining for cached data
  source: CacheSource; // Source of the cached data
}

/**
 * Synchronization status information for offline-first operations with conflict tracking.
 * Provides comprehensive sync state information for PWA offline-first architecture
 * and educational data synchronization monitoring.
 */
export interface SyncInfo {
  status: SyncStatus; // Current synchronization status
  lastSync?: number; // Timestamp of last successful synchronization
  pendingOperations?: number; // Number of operations pending synchronization
  conflictsDetected?: number; // Number of conflicts detected during sync
  syncId?: string; // Unique identifier for the current sync operation
}

/**
 * Educational compliance information for API responses with FERPA/COPPA status
 * and data classification. Ensures educational data protection compliance
 * and provides audit trail information for regulatory requirements.
 */
export interface ComplianceInfo {
  ferpaCompliant: boolean; // Whether the response complies with FERPA requirements
  coppaCompliant: boolean; // Whether the response complies with COPPA requirements
  auditTrail?: string; // Audit trail identifier for compliance tracking
  dataClassification: DataClassification; // Classification of data in the response
  encryptionStatus: EncryptionStatus; // Encryption status of the data
}

/**
 * Educational context for API errors with impact assessment and compliance implications.
 * Provides educational-specific error context for better error handling and
 * impact assessment in educational environments.
 */
export interface EducationalErrorContext {
  entityType?: string; // Type of educational entity affected by the error
  schoolId?: string; // School identifier for error context
  academicYear?: string; // Academic year context for the error
  userRole?: UserRole; // User role associated with the error
  affectedStudents?: number; // Number of students potentially affected
  complianceImpact?: ComplianceImpact; // Assessment of compliance impact
}

/**
 * Educational context for sync operations with priority and compliance requirements.
 * Provides educational workflow context for synchronization operations and
 * priority determination in offline-first PWA architecture.
 */
export interface EducationalSyncContext {
  schoolId: string; // School identifier for sync context
  academicYear: string; // Academic year for data scoping
  operationType: EducationalOperationType; // Type of educational operation being synced
  priority: EducationalPriority; // Educational priority level for the sync operation
  affectedEntities?: string[]; // List of entity identifiers affected by the sync
  complianceRequired: boolean; // Whether the sync operation requires compliance validation
}

/**
 * Educational validation rules for API data with compliance type and severity classification.
 * Defines educational-specific validation logic and compliance requirements
 * for data submission and processing in educational environments.
 */
export interface EducationalValidationRule {
  ruleId: string; // Unique identifier for the validation rule
  category: ValidationCategory; // Category of validation rule
  description: string; // Human-readable description of the validation rule
  severity: ValidationSeverity; // Severity level of validation rule violations
  complianceType?: ComplianceType; // Type of compliance requirement (FERPA, COPPA, etc.)
}

/**
 * Filter operators for educational data queries with comprehensive comparison
 * and membership operations. Supports complex query construction for educational
 * datasets with flexible comparison logic.
 */
export enum FilterOperator {
  EQUALS = 'eq', // Exact equality comparison
  NOT_EQUALS = 'ne', // Inequality comparison
  CONTAINS = 'contains', // Substring containment
  STARTS_WITH = 'startsWith', // Prefix matching
  ENDS_WITH = 'endsWith', // Suffix matching
  GREATER_THAN = 'gt', // Numeric/date greater than comparison
  LESS_THAN = 'lt', // Numeric/date less than comparison
  IN = 'in', // Set membership check
  NOT_IN = 'notIn' // Set exclusion check
}

/**
 * Logical operators for combining filter conditions in complex educational data queries.
 * Enables sophisticated query logic construction for educational data retrieval
 * with proper boolean algebra support.
 */
export enum LogicalOperator {
  AND = 'and', // Logical AND operation
  OR = 'or', // Logical OR operation
  NOT = 'not' // Logical NOT operation
}

/**
 * Sort direction enumeration for ordering educational data in API responses.
 * Provides standardized sorting direction options for consistent data ordering
 * across educational datasets and user interfaces.
 */
export enum SortDirection {
  ASC = 'asc', // Ascending sort order
  DESC = 'desc' // Descending sort order
}

/**
 * Cache types for PWA API responses with different storage mechanisms
 * for offline-first operations. Supports various caching strategies
 * optimized for educational PWA performance and offline capabilities.
 */
export enum CacheType {
  NONE = 'none', // No caching
  BROWSER = 'browser', // Browser HTTP cache
  SERVICE_WORKER = 'serviceWorker', // Service worker cache
  INDEXED_DB = 'indexedDB', // IndexedDB persistent storage
  MEMORY = 'memory' // In-memory cache for session data
}

/**
 * Cache source identification for API response tracking and debugging
 * in offline-first architecture. Enables cache debugging and performance
 * monitoring for PWA caching strategies.
 */
export enum CacheSource {
  NETWORK = 'network', // Response served from network
  CACHE = 'cache', // Response served from HTTP cache
  SERVICE_WORKER = 'serviceWorker', // Response served from service worker cache
  INDEXED_DB = 'indexedDB' // Response served from IndexedDB storage
}

/**
 * Educational scope enumeration for data filtering and access control
 * in role-based API operations. Provides hierarchical data scoping
 * for educational environments with proper access control.
 */
export enum EducationalScope {
  SCHOOL = 'school', // School-level data scope
  DISTRICT = 'district', // District-level data scope
  CLASS = 'class', // Class-level data scope
  STUDENT = 'student', // Individual student data scope
  TEACHER = 'teacher' // Teacher-specific data scope
}

/**
 * Educational operation types for sync context and priority determination
 * in API operations. Categorizes educational workflows for appropriate
 * handling and prioritization in sync operations.
 */
export enum EducationalOperationType {
  ENROLLMENT = 'enrollment', // Student enrollment operations
  ATTENDANCE = 'attendance', // Attendance tracking operations
  GRADING = 'grading', // Grade management operations
  SUPPLY_ALLOCATION = 'supplyAllocation', // Supply and resource allocation
  INFRASTRUCTURE_UPDATE = 'infrastructureUpdate', // Facility and infrastructure updates
  STAFF_MANAGEMENT = 'staffManagement' // Staff and personnel management
}

/**
 * Educational priority levels for API operations and sync queue management.
 * Provides priority-based operation scheduling for educational workflows
 * with appropriate resource allocation and processing order.
 */
export enum EducationalPriority {
  EMERGENCY = 'emergency', // Emergency operations requiring immediate processing
  CRITICAL = 'critical', // Critical operations with high business impact
  HIGH = 'high', // High priority operations
  NORMAL = 'normal', // Standard priority operations
  LOW = 'low' // Low priority background operations
}

/**
 * Validation error codes for educational data with compliance and rule violation identification.
 * Standardizes validation error classification for educational environments
 * with specific compliance and policy violation detection.
 */
export enum ValidationErrorCode {
  REQUIRED_FIELD = 'required_field', // Missing required field
  INVALID_FORMAT = 'invalid_format', // Invalid data format
  OUT_OF_RANGE = 'out_of_range', // Value outside acceptable range
  DUPLICATE_VALUE = 'duplicate_value', // Duplicate value where uniqueness required
  EDUCATIONAL_RULE_VIOLATION = 'educational_rule_violation', // Educational policy violation
  FERPA_VIOLATION = 'ferpa_violation', // FERPA compliance violation
  COPPA_VIOLATION = 'coppa_violation' // COPPA compliance violation
}

/**
 * Validation rule categories for educational data quality and compliance enforcement.
 * Categorizes validation rules for systematic validation processing and
 * appropriate error handling in educational environments.
 */
export enum ValidationCategory {
  DATA_INTEGRITY = 'data_integrity', // Data consistency and integrity rules
  BUSINESS_RULES = 'business_rules', // Educational business logic rules
  COMPLIANCE = 'compliance', // Regulatory compliance rules
  SECURITY = 'security', // Data security and privacy rules
  EDUCATIONAL_STANDARDS = 'educational_standards' // Educational policy and standards
}

/**
 * Validation severity levels for educational data processing and user feedback.
 * Provides severity classification for validation errors to enable appropriate
 * user interface responses and system behavior.
 */
export enum ValidationSeverity {
  INFO = 'info', // Informational validation message
  WARNING = 'warning', // Warning that doesn't prevent operation
  ERROR = 'error', // Error that prevents operation completion
  CRITICAL = 'critical', // Critical error requiring immediate attention
  BLOCKING = 'blocking' // Blocking error that prevents system operation
}

/**
 * Compliance types for educational data protection and regulatory adherence.
 * Identifies specific regulatory frameworks and compliance requirements
 * for educational data handling and API operations.
 */
export enum ComplianceType {
  FERPA = 'ferpa', // Family Educational Rights and Privacy Act
  COPPA = 'coppa', // Children's Online Privacy Protection Act
  GDPR = 'gdpr', // General Data Protection Regulation
  CCPA = 'ccpa', // California Consumer Privacy Act
  LOCAL_REGULATION = 'local_regulation' // Local or state-specific regulations
}

/**
 * Compliance impact levels for educational data operations and error assessment.
 * Assesses the potential impact of operations or errors on regulatory
 * compliance requirements in educational environments.
 */
export enum ComplianceImpact {
  NONE = 'none', // No compliance impact
  LOW = 'low', // Minor compliance considerations
  MEDIUM = 'medium', // Moderate compliance impact
  HIGH = 'high', // Significant compliance implications
  CRITICAL = 'critical' // Critical compliance violation risk
}

/**
 * Educational data classification levels for access control and compliance enforcement.
 * Classifies educational data based on sensitivity and regulatory requirements
 * for appropriate access control and handling procedures.
 */
export enum DataClassification {
  PUBLIC = 'public', // Publicly accessible information
  INTERNAL = 'internal', // Internal school information
  CONFIDENTIAL = 'confidential', // Confidential educational data
  RESTRICTED = 'restricted', // Restricted access data
  FERPA_PROTECTED = 'ferpa_protected' // FERPA-protected student records
}

/**
 * Encryption status enumeration for educational data security tracking
 * and compliance reporting. Tracks encryption status of educational data
 * for security auditing and compliance verification.
 */
export enum EncryptionStatus {
  NOT_ENCRYPTED = 'not_encrypted', // Data is not encrypted
  IN_TRANSIT = 'in_transit', // Data encrypted only during transmission
  AT_REST = 'at_rest', // Data encrypted only when stored
  END_TO_END = 'end_to_end' // Data encrypted end-to-end throughout processing
}

// Type aliases for sync operation types to avoid circular dependencies
export type SyncOperation = {
  operationId: string;
  entityType: string;
  entityId: string;
  operation: string;
  data: Record<string, unknown>;
  priority: string;
  timestamp: number;
  userId: string;
  userRole: UserRole;
};

export type SyncPriority = 'emergency' | 'critical' | 'high' | 'normal' | 'low' | 'background';

export type ConflictResolutionStrategy = 'last_write_wins' | 'first_write_wins' | 'merge_changes' | 'manual_resolution' | 'educational_priority' | 'role_based_resolution' | 'compliance_enforced';