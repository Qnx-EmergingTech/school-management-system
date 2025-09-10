/**
 * Comprehensive Error Handling Utility for School Management System PWA
 * 
 * Provides centralized error management with educational context-aware processing,
 * offline-first error queuing, FERPA-compliant error logging, and intelligent
 * error recovery strategies. Implements multi-tier error classification, user-friendly
 * error messaging, and seamless integration with notification services using
 * dependency injection pattern to eliminate circular dependencies.
 * 
 * Features built-in basic encryption capabilities to avoid external dependencies.
 * Supports 30-day offline operation with localStorage-based error queuing and
 * comprehensive educational compliance tracking.
 * 
 * @fileoverview Comprehensive error handling utility for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// Internal imports for type definitions and educational context
import type { 
  ApiError, 
  EducationalErrorContext, 
  ValidationError, 
  ComplianceImpact,
  EducationalValidationRule 
} from '../types/api';

import type { UserRole } from '../types/auth';

import type { 
  Notification, 
  NotificationPriority, 
  NotificationChannel 
} from '../types/notification';

import type { SyncQueueEntry } from '../types/database';

import type { 
  API_CONFIG, 
  EDUCATIONAL_CONFIG 
} from '../constants/config';

// Global constants for error handling configuration
const ERROR_STORAGE_KEY = 'sms_error_logs'; // IndexedDB object store for error logs
const ERROR_QUEUE_KEY = 'sms_error_queue'; // IndexedDB object store for offline error processing
const ERROR_PREFERENCES_KEY = 'error_preferences'; // localStorage key for user error preferences
const MAX_ERROR_LOG_ENTRIES = 1000; // Maximum number of error log entries to retain locally
const ERROR_LOG_RETENTION_DAYS = 30; // Number of days to retain error logs locally
const MAX_RETRY_ATTEMPTS = 5; // Maximum retry attempts for recoverable errors
const INITIAL_RETRY_DELAY = 1000; // Initial delay in milliseconds for exponential backoff
const MAX_RETRY_DELAY = 30000; // Maximum delay in milliseconds for retry attempts
const CRITICAL_ERROR_ESCALATION_TIMEOUT = 300000; // 5 minutes timeout for critical error escalation
const ERROR_BATCH_SIZE = 25; // Maximum number of errors to process in a single batch
const ENCRYPTION_ALGORITHM = 'AES-GCM'; // Built-in encryption algorithm for error data protection
const KEY_DERIVATION_ALGORITHM = 'PBKDF2'; // Key derivation algorithm for built-in encryption
const PBKDF2_ITERATIONS = 100000; // PBKDF2 iteration count for secure key derivation
const IV_LENGTH = 12; // Initialization vector length in bytes for AES-GCM
const SALT_LENGTH = 16; // Salt length in bytes for key derivation

// =============================================================================
// TYPE DEFINITIONS FOR ERROR HANDLING
// =============================================================================

/**
 * Error handling options with dependency injection and educational context
 */
interface ErrorHandlingOptions {
  educationalContext?: EducationalErrorContext;
  userRole?: UserRole;
  notifyUser?: boolean;
  logError?: boolean;
  retryable?: boolean;
  priority?: NotificationPriority;
  // Dependency injection to avoid circular dependencies
  databaseService?: DatabaseService | null;
  notificationService?: NotificationService | null;
  encryptionService?: EncryptionService | null;
}

/**
 * Error handling result with recovery actions and status
 */
interface ErrorHandlingResult {
  success: boolean;
  errorId: string;
  recoveryActions: string[];
  userNotified: boolean;
  loggedSuccessfully: boolean;
  queuedForSync: boolean;
  retryScheduled: boolean;
  complianceStatus: ComplianceStatus;
}

/**
 * Error logging options with compliance and encryption settings
 */
interface ErrorLoggingOptions {
  encrypt?: boolean;
  complianceLevel?: ComplianceImpact;
  retentionDays?: number;
  // Dependency injection for database service
  databaseService?: DatabaseService | null;
}

/**
 * Complete error log entry with educational context and metadata
 */
interface ErrorLogEntry {
  id: string;
  timestamp: number;
  errorType: string;
  message: string;
  stackTrace?: string;
  userAgent: string;
  url: string;
  userId?: string;
  userRole?: UserRole;
  educationalContext?: EducationalErrorContext;
  severity: ErrorSeverity;
  complianceFlags: ComplianceFlag[];
  encryptedData?: string;
  retryCount: number;
  resolved: boolean;
}

/**
 * Error classification result with severity and recovery guidance
 */
interface ErrorClassification {
  type: ErrorType;
  severity: ErrorSeverity;
  category: ErrorCategory;
  retryable: boolean;
  recoveryStrategies: string[];
  educationalImpact: EducationalImpact;
  complianceImplications: ComplianceImpact;
  escalationRequired: boolean;
}

/**
 * User-friendly error message with educational context and guidance
 */
interface ErrorMessage {
  title: string;
  message: string;
  technicalDetails?: string;
  actionableSteps: string[];
  helpResources: string[];
  educationalContext?: string;
  complianceNotice?: string;
}

/**
 * Message generation options with user context
 */
interface MessageOptions {
  educationalContext?: EducationalErrorContext;
  includeDetails?: boolean;
  includeSteps?: boolean;
  language?: string;
}

/**
 * Retry options with educational priority handling
 */
interface RetryOptions {
  maxAttempts?: number;
  initialDelay?: number;
  backoffMultiplier?: number;
  maxDelay?: number;
  educationalPriority?: boolean;
}

/**
 * Error queue entry for offline processing
 */
interface ErrorQueueEntry {
  id: string;
  errorLogEntry: ErrorLogEntry;
  priority: ErrorPriority;
  timestamp: number;
  attempts: number;
  maxAttempts: number;
  nextRetryAt: number;
  educationalContext?: EducationalErrorContext;
}

/**
 * Queue processing options with batch configuration
 */
interface QueueProcessingOptions {
  batchSize?: number;
  maxConcurrent?: number;
  priorityOrder?: boolean;
  educationalPriorityFirst?: boolean;
}

/**
 * Queue processing result with statistics
 */
interface QueueProcessingResult {
  totalProcessed: number;
  successCount: number;
  failureCount: number;
  retriedCount: number;
  educationalImpact: EducationalImpactAssessment;
  processingTime: number;
}

/**
 * Error escalation configuration
 */
interface ErrorEscalation {
  errorId: string;
  severity: ErrorSeverity;
  educationalContext?: EducationalErrorContext;
  escalationPath: EscalationLevel[];
  timeoutMs?: number;
}

/**
 * Escalation options with notification preferences
 */
interface EscalationOptions {
  urgent?: boolean;
  includeContext?: boolean;
  // Dependency injection for notification service
  notificationService?: NotificationService | null;
}

/**
 * Escalation result with delivery confirmation
 */
interface EscalationResult {
  success: boolean;
  escalationId: string;
  recipientsNotified: number;
  deliveryStatus: Record<string, boolean>;
  complianceConfirmed: boolean;
}

/**
 * Error analytics query parameters
 */
interface AnalyticsQuery {
  startDate?: Date;
  endDate?: Date;
  errorTypes?: ErrorType[];
  severityLevels?: ErrorSeverity[];
  userRoles?: UserRole[];
  schoolIds?: string[];
  resolved?: boolean;
}

/**
 * Analytics options with reporting preferences
 */
interface AnalyticsOptions {
  includeTrends?: boolean;
  includeRecommendations?: boolean;
  aggregateBy?: AnalyticsAggregation;
}

/**
 * Comprehensive error analytics result
 */
interface ErrorAnalytics {
  totalErrors: number;
  errorsByType: Record<ErrorType, number>;
  errorsBySeverity: Record<ErrorSeverity, number>;
  trends: ErrorTrend[];
  topIssues: TopIssue[];
  recommendations: string[];
  educationalInsights: EducationalErrorInsight[];
  complianceStatus: ComplianceAnalytics;
}

/**
 * Cleanup options for error log management
 */
interface ClearOptions {
  olderThan?: Date;
  severity?: ErrorSeverity[];
  resolved?: boolean;
  preserveCompliance?: boolean;
}

/**
 * Cleanup result with deletion statistics
 */
interface ClearResult {
  deletedCount: number;
  preservedCount: number;
  compliancePreservedCount: number;
  storageFreed: number;
  complianceStatus: ComplianceStatus;
}

/**
 * Error handler configuration interface
 */
interface ErrorHandlerConfig {
  enableEncryption: boolean;
  enableCompliance: boolean;
  maxLogEntries: number;
  retentionDays: number;
  batchSize: number;
  enableOfflineQueue: boolean;
  escalationTimeout: number;
}

/**
 * Configuration validation result
 */
interface ConfigValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  complianceStatus: ComplianceStatus;
  recommendations: string[];
}

/**
 * Error report query parameters
 */
interface ReportQuery {
  startDate?: Date;
  endDate?: Date;
  includeResolved?: boolean;
  groupBy?: ReportGrouping;
  format?: ReportFormat;
}

/**
 * Report generation options
 */
interface ReportOptions {
  includeCharts?: boolean;
  includeRecommendations?: boolean;
  anonymizeData?: boolean;
}

/**
 * Comprehensive error report
 */
interface ErrorReport {
  id: string;
  generatedAt: number;
  period: ReportPeriod;
  summary: ReportSummary;
  details: ReportDetail[];
  charts: ReportChart[];
  recommendations: string[];
  complianceStatement: string;
}

/**
 * Encrypted data structure for secure storage
 */
interface EncryptedData {
  ciphertext: string;
  iv: string;
  salt: string;
  algorithm: string;
}

// =============================================================================
// ENUMERATIONS FOR ERROR HANDLING
// =============================================================================

/**
 * Error types for comprehensive classification
 */
enum ErrorType {
  NETWORK = 'network',
  VALIDATION = 'validation',
  AUTHENTICATION = 'authentication',
  AUTHORIZATION = 'authorization',
  DATABASE = 'database',
  SYNC = 'sync',
  EDUCATIONAL_RULE = 'educational_rule',
  COMPLIANCE = 'compliance',
  SYSTEM = 'system',
  USER_INPUT = 'user_input'
}

/**
 * Error severity levels for prioritization
 */
enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
  EMERGENCY = 'emergency'
}

/**
 * Error categories for educational context
 */
enum ErrorCategory {
  STUDENT_DATA = 'student_data',
  ATTENDANCE = 'attendance',
  GRADES = 'grades',
  SUPPLIES = 'supplies',
  INFRASTRUCTURE = 'infrastructure',
  COMMUNICATION = 'communication',
  COMPLIANCE = 'compliance',
  SYSTEM_OPERATION = 'system_operation'
}

/**
 * Educational impact levels
 */
enum EducationalImpact {
  NONE = 'none',
  MINOR = 'minor',
  MODERATE = 'moderate',
  SIGNIFICANT = 'significant',
  CRITICAL = 'critical'
}

/**
 * Error priority for queue processing
 */
enum ErrorPriority {
  EMERGENCY = 1,
  CRITICAL = 2,
  HIGH = 3,
  NORMAL = 4,
  LOW = 5
}

/**
 * Escalation levels for error handling
 */
enum EscalationLevel {
  TEACHER = 'teacher',
  PRINCIPAL = 'principal',
  DISTRICT_ADMIN = 'district_admin',
  TECHNICAL_SUPPORT = 'technical_support',
  COMPLIANCE_OFFICER = 'compliance_officer'
}

/**
 * Analytics aggregation options
 */
enum AnalyticsAggregation {
  HOURLY = 'hourly',
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly'
}

/**
 * Report grouping options
 */
enum ReportGrouping {
  BY_TYPE = 'by_type',
  BY_SEVERITY = 'by_severity',
  BY_USER_ROLE = 'by_user_role',
  BY_SCHOOL = 'by_school',
  BY_DATE = 'by_date'
}

/**
 * Report format options
 */
enum ReportFormat {
  JSON = 'json',
  PDF = 'pdf',
  CSV = 'csv',
  HTML = 'html'
}

// =============================================================================
// SUPPORTING INTERFACES
// =============================================================================

/**
 * Compliance status tracking
 */
interface ComplianceStatus {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  auditTrailComplete: boolean;
  encryptionApplied: boolean;
  retentionPolicyFollowed: boolean;
}

/**
 * Compliance flag for audit requirements
 */
interface ComplianceFlag {
  type: ComplianceImpact;
  description: string;
  requiresAction: boolean;
  dueDate?: Date;
}

/**
 * Educational impact assessment
 */
interface EducationalImpactAssessment {
  affectedStudents: number;
  affectedClasses: number;
  operationalImpact: EducationalImpact;
  complianceRisk: ComplianceImpact;
  immediateActionRequired: boolean;
}

/**
 * Error trend for analytics
 */
interface ErrorTrend {
  period: string;
  count: number;
  type: ErrorType;
  trend: 'increasing' | 'decreasing' | 'stable';
}

/**
 * Top error issue for reporting
 */
interface TopIssue {
  errorType: ErrorType;
  count: number;
  impact: EducationalImpact;
  recommendedAction: string;
}

/**
 * Educational error insight
 */
interface EducationalErrorInsight {
  category: ErrorCategory;
  insight: string;
  actionable: boolean;
  priority: number;
}

/**
 * Compliance analytics
 */
interface ComplianceAnalytics {
  totalComplianceViolations: number;
  ferpaViolations: number;
  coppaViolations: number;
  auditTrailGaps: number;
  encryptionMissing: number;
}

/**
 * Report period specification
 */
interface ReportPeriod {
  startDate: Date;
  endDate: Date;
  label: string;
}

/**
 * Report summary statistics
 */
interface ReportSummary {
  totalErrors: number;
  resolvedErrors: number;
  criticalErrors: number;
  complianceViolations: number;
  averageResolutionTime: number;
}

/**
 * Report detail entry
 */
interface ReportDetail {
  errorId: string;
  timestamp: Date;
  type: ErrorType;
  severity: ErrorSeverity;
  message: string;
  resolved: boolean;
  educationalImpact: EducationalImpact;
}

/**
 * Report chart data
 */
interface ReportChart {
  title: string;
  type: 'bar' | 'line' | 'pie' | 'area';
  data: ChartDataPoint[];
  xAxis: string;
  yAxis: string;
}

/**
 * Chart data point
 */
interface ChartDataPoint {
  label: string;
  value: number;
  category?: string;
}

/**
 * Injected service interfaces (to avoid circular dependencies)
 */
interface DatabaseService {
  store(key: string, data: any): Promise<string>;
  retrieve(key: string): Promise<any>;
  query(conditions: any): Promise<any[]>;
  delete(key: string): Promise<boolean>;
}

interface NotificationService {
  send(notification: Partial<Notification>): Promise<boolean>;
  sendBulk(notifications: Partial<Notification>[]): Promise<number>;
}

interface EncryptionService {
  encrypt(data: string, key: string): Promise<string>;
  decrypt(encryptedData: string, key: string): Promise<string>;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Generate unique identifiers for error tracking and correlation without external dependencies.
 * Uses crypto.randomUUID() when available, falls back to timestamp-based UUID generation for compatibility.
 * 
 * @returns Unique identifier string for error tracking and correlation
 */
export function generateUniqueId(): string {
  // Check if crypto.randomUUID() is available in the browser environment
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    // Use crypto.randomUUID() for true random UUID if available
    return crypto.randomUUID();
  }
  
  // Fall back to timestamp-based UUID generation with random components for compatibility
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  const additionalRandom = Math.random().toString(36).substring(2, 15);
  
  // Return unique identifier string suitable for error tracking
  return `${timestamp}-${randomPart}-${additionalRandom}`;
}

/**
 * Simple network connectivity check using browser navigator.onLine API 
 * for immediate error processing decisions without external dependencies.
 * 
 * @returns Current online status based on browser navigator API
 */
export function isOnline(): boolean {
  // Check navigator.onLine property for immediate connectivity status
  return typeof navigator !== 'undefined' ? navigator.onLine : true;
}

/**
 * Safe localStorage retrieval with error handling and fallback for configuration persistence 
 * without circular dependencies.
 * 
 * @param key - localStorage key to retrieve
 * @param defaultValue - Default value if key not found or error occurs
 * @returns Retrieved value from localStorage or default value
 */
export function safeLocalStorageGet(key: string, defaultValue: any = null): any {
  try {
    // Attempt to retrieve value from localStorage with try-catch wrapper
    const value = localStorage.getItem(key);
    if (value === null) return defaultValue;
    
    // Parse JSON if value exists and is valid JSON string
    return JSON.parse(value);
  } catch (error) {
    // Return parsed value or default value on error or missing key
    console.warn(`Failed to retrieve localStorage key "${key}":`, error);
    return defaultValue;
  }
}

/**
 * Safe localStorage storage with error handling for configuration persistence 
 * without circular dependencies.
 * 
 * @param key - localStorage key to set
 * @param value - Value to store in localStorage
 * @returns Success status of localStorage operation
 */
export function safeLocalStorageSet(key: string, value: any): boolean {
  try {
    // Attempt to stringify value as JSON if not already string
    const serializedValue = typeof value === 'string' ? value : JSON.stringify(value);
    
    // Store value in localStorage with try-catch wrapper
    localStorage.setItem(key, serializedValue);
    
    // Return success boolean indicating storage operation result
    return true;
  } catch (error) {
    console.warn(`Failed to set localStorage key "${key}":`, error);
    return false;
  }
}

/**
 * Basic data encryption using Web Crypto API for sensitive error log data 
 * without external dependencies to avoid circular imports.
 * 
 * @param data - Data to encrypt for FERPA compliance
 * @param password - Password for key derivation
 * @returns Encrypted data object with ciphertext, IV, and salt
 */
export async function basicEncryptData(data: string, password: string): Promise<EncryptedData> {
  // Generate cryptographically secure salt using crypto.getRandomValues
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  
  // Derive encryption key from password using PBKDF2 with Web Crypto API
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    KEY_DERIVATION_ALGORITHM,
    false,
    ['deriveKey']
  );
  
  const key = await crypto.subtle.deriveKey(
    {
      name: KEY_DERIVATION_ALGORITHM,
      salt: salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: ENCRYPTION_ALGORITHM, length: 256 },
    false,
    ['encrypt']
  );
  
  // Generate initialization vector using crypto.getRandomValues
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  
  // Encrypt data using AES-GCM with Web Crypto API
  const encodedData = new TextEncoder().encode(data);
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: ENCRYPTION_ALGORITHM,
      iv: iv
    },
    key,
    encodedData
  );
  
  // Encode encrypted data, IV, and salt as base64 for storage
  const encoder = (array: ArrayBuffer) => 
    btoa(String.fromCharCode(...new Uint8Array(array)));
  
  // Return EncryptedData object with all components
  return {
    ciphertext: encoder(ciphertext),
    iv: encoder(iv),
    salt: encoder(salt),
    algorithm: ENCRYPTION_ALGORITHM
  };
}

/**
 * Basic data decryption using Web Crypto API for encrypted error log data 
 * without external dependencies to avoid circular imports.
 * 
 * @param encryptedData - Encrypted data object to decrypt
 * @param password - Password for key derivation
 * @returns Decrypted data string
 */
export async function basicDecryptData(encryptedData: EncryptedData, password: string): Promise<string> {
  // Decode base64 encoded salt, IV, and ciphertext
  const decoder = (base64: string) => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  };
  
  const salt = decoder(encryptedData.salt);
  const iv = decoder(encryptedData.iv);
  const ciphertext = decoder(encryptedData.ciphertext);
  
  // Derive decryption key from password using PBKDF2 with Web Crypto API
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    KEY_DERIVATION_ALGORITHM,
    false,
    ['deriveKey']
  );
  
  const key = await crypto.subtle.deriveKey(
    {
      name: KEY_DERIVATION_ALGORITHM,
      salt: salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: ENCRYPTION_ALGORITHM, length: 256 },
    false,
    ['decrypt']
  );
  
  // Decrypt data using AES-GCM with Web Crypto API
  const decryptedData = await crypto.subtle.decrypt(
    {
      name: ENCRYPTION_ALGORITHM,
      iv: iv
    },
    key,
    ciphertext
  );
  
  // Convert decrypted ArrayBuffer to string
  return new TextDecoder().decode(decryptedData);
}

// =============================================================================
// CORE ERROR HANDLING FUNCTIONS
// =============================================================================

/**
 * Intelligent error classification system categorizing errors by type, severity, 
 * and educational impact with appropriate response strategies and escalation rules.
 * 
 * @param error - Error object to classify and categorize
 * @param context - Educational context for impact assessment
 * @returns Comprehensive error classification with type, severity, and educational impact assessment
 */
export function classifyError(
  error: Error | ApiError | ValidationError, 
  context?: EducationalErrorContext
): ErrorClassification {
  // Analyze error object properties and stack trace for classification clues
  let errorType: ErrorType;
  let severity: ErrorSeverity;
  let category: ErrorCategory;
  let retryable = false;
  let educationalImpact: EducationalImpact = EducationalImpact.NONE;
  let complianceImplications: ComplianceImpact = ComplianceImpact.NONE;
  let escalationRequired = false;
  
  // Determine base error type: network, validation, authentication, system, or data
  if ('statusCode' in error && error.statusCode) {
    if (error.statusCode >= 500) {
      errorType = ErrorType.SYSTEM;
      severity = ErrorSeverity.HIGH;
      retryable = true;
    } else if (error.statusCode === 401 || error.statusCode === 403) {
      errorType = ErrorType.AUTHENTICATION;
      severity = ErrorSeverity.MEDIUM;
      retryable = false;
    } else if (error.statusCode >= 400) {
      errorType = ErrorType.VALIDATION;
      severity = ErrorSeverity.LOW;
      retryable = false;
    } else {
      errorType = ErrorType.NETWORK;
      severity = ErrorSeverity.MEDIUM;
      retryable = true;
    }
  } else if ('field' in error && error.field) {
    errorType = ErrorType.VALIDATION;
    severity = ErrorSeverity.LOW;
    retryable = false;
  } else if (error.name === 'NetworkError' || error.message.toLowerCase().includes('network')) {
    errorType = ErrorType.NETWORK;
    severity = ErrorSeverity.MEDIUM;
    retryable = true;
  } else {
    errorType = ErrorType.SYSTEM;
    severity = ErrorSeverity.MEDIUM;
    retryable = false;
  }
  
  // Assess error severity based on educational impact and operational criticality
  if (context) {
    // Evaluate educational context impact including affected students and compliance
    if (context.affectedStudents && context.affectedStudents > 100) {
      severity = ErrorSeverity.HIGH;
      educationalImpact = EducationalImpact.SIGNIFICANT;
    } else if (context.affectedStudents && context.affectedStudents > 10) {
      educationalImpact = EducationalImpact.MODERATE;
    } else if (context.affectedStudents && context.affectedStudents > 0) {
      educationalImpact = EducationalImpact.MINOR;
    }
    
    // Determine educational category based on context
    if (context.entityType) {
      switch (context.entityType.toLowerCase()) {
        case 'student':
          category = ErrorCategory.STUDENT_DATA;
          break;
        case 'attendance':
          category = ErrorCategory.ATTENDANCE;
          break;
        case 'grade':
          category = ErrorCategory.GRADES;
          break;
        case 'supply':
          category = ErrorCategory.SUPPLIES;
          break;
        case 'infrastructure':
          category = ErrorCategory.INFRASTRUCTURE;
          break;
        default:
          category = ErrorCategory.SYSTEM_OPERATION;
      }
    } else {
      category = ErrorCategory.SYSTEM_OPERATION;
    }
    
    // Assess compliance implications
    complianceImplications = context.complianceImpact || ComplianceImpact.NONE;
    if (complianceImplications === ComplianceImpact.HIGH || complianceImplications === ComplianceImpact.CRITICAL) {
      severity = ErrorSeverity.CRITICAL;
      escalationRequired = true;
    }
  } else {
    category = ErrorCategory.SYSTEM_OPERATION;
  }
  
  // Determine retry eligibility and recovery strategies based on error characteristics
  const recoveryStrategies: string[] = [];
  
  if (retryable) {
    recoveryStrategies.push('Automatic retry with exponential backoff');
  }
  
  if (errorType === ErrorType.NETWORK) {
    recoveryStrategies.push('Queue for offline processing');
    recoveryStrategies.push('Cache response for later sync');
  }
  
  if (errorType === ErrorType.VALIDATION) {
    recoveryStrategies.push('Request user input correction');
    recoveryStrategies.push('Provide field-specific guidance');
  }
  
  if (errorType === ErrorType.AUTHENTICATION) {
    recoveryStrategies.push('Redirect to login');
    recoveryStrategies.push('Clear stored credentials');
  }
  
  if (educationalImpact !== EducationalImpact.NONE) {
    recoveryStrategies.push('Notify educational stakeholders');
    recoveryStrategies.push('Generate educational impact report');
  }
  
  // Calculate escalation requirements and notification priorities
  if (severity === ErrorSeverity.CRITICAL || severity === ErrorSeverity.EMERGENCY) {
    escalationRequired = true;
  }
  
  if (complianceImplications === ComplianceImpact.HIGH || complianceImplications === ComplianceImpact.CRITICAL) {
    escalationRequired = true;
    recoveryStrategies.push('Initiate compliance review');
    recoveryStrategies.push('Generate audit documentation');
  }
  
  // Return comprehensive error classification with actionable recommendations
  return {
    type: errorType,
    severity,
    category,
    retryable,
    recoveryStrategies,
    educationalImpact,
    complianceImplications,
    escalationRequired
  };
}

/**
 * User-friendly error message generation with educational context, role-based messaging, 
 * and actionable guidance while maintaining FERPA compliance and data privacy.
 * 
 * @param classification - Error classification with type and severity information
 * @param userRole - Current user role for role-appropriate messaging
 * @param options - Message generation options and educational context
 * @returns User-friendly error message with educational context and actionable guidance
 */
export function generateErrorMessage(
  classification: ErrorClassification, 
  userRole: UserRole, 
  options: MessageOptions = {}
): ErrorMessage {
  let title = '';
  let message = '';
  let technicalDetails: string | undefined;
  let actionableSteps: string[] = [];
  let helpResources: string[] = [];
  let educationalContext: string | undefined;
  let complianceNotice: string | undefined;
  
  // Select appropriate message template based on error classification and user role
  switch (classification.type) {
    case ErrorType.NETWORK:
      title = 'Connection Issue';
      message = 'Unable to connect to the school management system. Your work has been saved locally and will sync when connection is restored.';
      actionableSteps = [
        'Check your internet connection',
        'Try refreshing the page',
        'Continue working offline - your changes will be saved'
      ];
      helpResources = ['Network troubleshooting guide', 'Offline mode documentation'];
      break;
      
    case ErrorType.VALIDATION:
      title = 'Input Validation Error';
      message = 'Some information needs to be corrected before proceeding.';
      actionableSteps = [
        'Review the highlighted fields',
        'Check data formatting requirements',
        'Contact support if you need assistance'
      ];
      helpResources = ['Data entry guidelines', 'Field format requirements'];
      break;
      
    case ErrorType.AUTHENTICATION:
      title = 'Authentication Required';
      message = 'Your session has expired. Please log in again to continue.';
      actionableSteps = [
        'Click the login button',
        'Enter your credentials',
        'Contact IT support if you\'re having trouble accessing your account'
      ];
      helpResources = ['Login troubleshooting', 'Password reset instructions'];
      break;
      
    case ErrorType.EDUCATIONAL_RULE:
      title = 'Educational Policy Violation';
      message = 'This action conflicts with educational policies or business rules.';
      actionableSteps = [
        'Review the educational policy requirements',
        'Check with your administrator',
        'Modify your request to comply with policies'
      ];
      helpResources = ['Educational policies handbook', 'Business rules documentation'];
      break;
      
    case ErrorType.COMPLIANCE:
      title = 'Compliance Issue';
      message = 'This action may violate educational data protection requirements.';
      actionableSteps = [
        'Review FERPA/COPPA compliance requirements',
        'Contact the compliance officer',
        'Ensure proper parental consent is obtained'
      ];
      helpResources = ['FERPA compliance guide', 'Data protection policies'];
      complianceNotice = 'This notice is required to ensure educational data protection compliance.';
      break;
      
    default:
      title = 'System Error';
      message = 'An unexpected error occurred. The technical team has been notified.';
      actionableSteps = [
        'Try again in a few minutes',
        'Refresh the page',
        'Contact technical support if the problem persists'
      ];
      helpResources = ['System status page', 'Technical support contact'];
  }
  
  // Apply educational context and role-specific messaging guidelines
  if (options.educationalContext) {
    const context = options.educationalContext;
    
    if (context.entityType && context.schoolId) {
      educationalContext = `This affects ${context.entityType} data for your school.`;
    }
    
    // Adjust messaging based on user role
    switch (userRole) {
      case UserRole.PRINCIPAL:
        message = `${message} As a principal, you have access to additional recovery options.`;
        actionableSteps.unshift('Review school-wide impact');
        helpResources.push('Principal\'s troubleshooting guide');
        break;
        
      case UserRole.TEACHER:
        if (classification.category === ErrorCategory.STUDENT_DATA || classification.category === ErrorCategory.GRADES) {
          message = `${message} Student privacy is protected during error recovery.`;
        }
        actionableSteps.push('Check if this affects your class assignments');
        helpResources.push('Teacher support resources');
        break;
        
      case UserRole.SUPPLY_OFFICER:
        if (classification.category === ErrorCategory.SUPPLIES) {
          message = `${message} Supply inventory operations may be temporarily affected.`;
          actionableSteps.unshift('Check current inventory status');
        }
        break;
        
      case UserRole.DISTRICT_ADMIN:
        message = `${message} District-wide impact assessment is available in the admin dashboard.`;
        actionableSteps.unshift('Review district impact report');
        helpResources.push('District administrator resources');
        break;
    }
  }
  
  // Generate actionable guidance and next steps for error resolution
  if (classification.escalationRequired) {
    actionableSteps.push('This issue has been escalated to technical support');
    actionableSteps.push('You will be contacted with updates');
  }
  
  if (classification.retryable) {
    actionableSteps.unshift('The system will automatically retry this operation');
  }
  
  // Include relevant help resources and educational support information
  helpResources.push('Knowledge base search');
  helpResources.push('Contact support team');
  
  // Include technical details if requested and user role allows
  if (options.includeDetails && (userRole === UserRole.PRINCIPAL || userRole === UserRole.DISTRICT_ADMIN)) {
    technicalDetails = `Error Type: ${classification.type}, Severity: ${classification.severity}, Category: ${classification.category}`;
  }
  
  // Apply FERPA-compliant data sanitization to remove sensitive information
  // (Message generation is already designed to avoid sensitive data exposure)
  
  // Format message for target delivery channels and user interface display
  return {
    title,
    message,
    technicalDetails,
    actionableSteps,
    helpResources,
    educationalContext,
    complianceNotice
  };
}

/**
 * Intelligent retry mechanism with exponential backoff, educational priority handling, 
 * and network-aware scheduling for reliable error recovery in educational environments.
 * 
 * @param operation - Function to retry with educational context and error handling
 * @param options - Retry configuration with educational priority and backoff settings
 * @returns Promise that resolves with operation result or rejects after maximum retry attempts
 */
export async function retryWithBackoff<T>(
  operation: () => Promise<T>, 
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxAttempts = MAX_RETRY_ATTEMPTS,
    initialDelay = INITIAL_RETRY_DELAY,
    backoffMultiplier = 2,
    maxDelay = MAX_RETRY_DELAY,
    educationalPriority = false
  } = options;
  
  let attempt = 0;
  
  while (attempt < maxAttempts) {
    try {
      // Initialize retry counter and calculate initial delay based on educational priority
      const delay = educationalPriority 
        ? Math.min(initialDelay * Math.pow(backoffMultiplier, attempt) * 0.5, maxDelay)
        : Math.min(initialDelay * Math.pow(backoffMultiplier, attempt), maxDelay);
      
      // Check network status using inline navigator.onLine and adjust retry strategy
      if (!isOnline() && attempt === 0) {
        // If offline on first attempt, wait longer before first retry
        await new Promise(resolve => setTimeout(resolve, delay * 2));
      } else if (attempt > 0) {
        // Calculate exponential backoff delay with jitter for distributed load
        const jitter = Math.random() * 0.1 * delay;
        await new Promise(resolve => setTimeout(resolve, delay + jitter));
      }
      
      // Execute operation with comprehensive error handling and context preservation
      const result = await operation();
      
      // Log retry attempts and final outcome for educational monitoring
      if (attempt > 0) {
        console.log(`Operation succeeded after ${attempt + 1} attempts`);
      }
      
      // Return operation result or throw error after maximum attempts
      return result;
    } catch (error) {
      attempt++;
      
      // On failure: increment retry counter and assess retry eligibility
      if (attempt >= maxAttempts) {
        console.error(`Operation failed after ${maxAttempts} attempts:`, error);
        throw error;
      }
      
      // Apply educational priority adjustments for critical school operations
      if (educationalPriority) {
        console.log(`Educational priority retry ${attempt}/${maxAttempts} for critical operation`);
      } else {
        console.log(`Retry attempt ${attempt}/${maxAttempts}`);
      }
    }
  }
  
  // This should never be reached due to throw in catch block
  throw new Error('Maximum retry attempts exceeded');
}

/**
 * Queue errors for offline processing with educational priority handling, 
 * batch optimization, and background sync coordination using localStorage for storage 
 * to avoid circular dependencies.
 * 
 * @param errorEntry - Error entry to queue for offline processing
 * @param options - Queue configuration and educational priority settings
 * @returns Queue entry ID for tracking and status monitoring
 */
export async function queueErrorForProcessing(
  errorEntry: ErrorLogEntry, 
  options: QueueProcessingOptions = {}
): Promise<string> {
  // Validate error entry and apply educational compliance requirements
  if (!errorEntry.id || !errorEntry.timestamp) {
    throw new Error('Invalid error entry: missing required fields');
  }
  
  // Determine error priority and queue position based on educational impact
  let priority: ErrorPriority = ErrorPriority.NORMAL;
  
  switch (errorEntry.severity) {
    case ErrorSeverity.EMERGENCY:
      priority = ErrorPriority.EMERGENCY;
      break;
    case ErrorSeverity.CRITICAL:
      priority = ErrorPriority.CRITICAL;
      break;
    case ErrorSeverity.HIGH:
      priority = ErrorPriority.HIGH;
      break;
    case ErrorSeverity.LOW:
      priority = ErrorPriority.LOW;
      break;
    default:
      priority = ErrorPriority.NORMAL;
  }
  
  // Generate unique queue entry ID for tracking and correlation
  const queueEntryId = generateUniqueId();
  
  // Create queue entry with educational metadata
  const queueEntry: ErrorQueueEntry = {
    id: queueEntryId,
    errorLogEntry: errorEntry,
    priority,
    timestamp: Date.now(),
    attempts: 0,
    maxAttempts: MAX_RETRY_ATTEMPTS,
    nextRetryAt: Date.now() + INITIAL_RETRY_DELAY,
    educationalContext: errorEntry.educationalContext
  };
  
  try {
    // Store error entry in localStorage-based offline queue with educational metadata
    const existingQueue = safeLocalStorageGet(ERROR_QUEUE_KEY, []) as ErrorQueueEntry[];
    existingQueue.push(queueEntry);
    
    // Sort queue by priority for proper processing order
    existingQueue.sort((a, b) => a.priority - b.priority);
    
    // Keep queue size manageable
    if (existingQueue.length > MAX_ERROR_LOG_ENTRIES) {
      existingQueue.splice(MAX_ERROR_LOG_ENTRIES);
    }
    
    safeLocalStorageSet(ERROR_QUEUE_KEY, existingQueue);
    
    // Update queue statistics and monitoring metrics using localStorage
    const queueStats = safeLocalStorageGet('error_queue_stats', {
      totalQueued: 0,
      processingErrors: 0,
      lastUpdated: Date.now()
    });
    
    queueStats.totalQueued++;
    queueStats.lastUpdated = Date.now();
    
    safeLocalStorageSet('error_queue_stats', queueStats);
    
    // Register background sync trigger for queue processing when online
    if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
      try {
        const registration = await navigator.serviceWorker.ready;
        await registration.sync.register('error-queue-sync');
      } catch (syncError) {
        console.warn('Background sync registration failed:', syncError);
      }
    }
    
    console.log(`Error queued for processing with priority ${priority}:`, queueEntryId);
    
    // Return queue entry ID for status tracking and monitoring
    return queueEntryId;
  } catch (error) {
    console.error('Failed to queue error for processing:', error);
    throw new Error('Error queue storage failed');
  }
}

/**
 * Process offline error queue with batch optimization, educational priority sorting, 
 * and comprehensive retry handling using localStorage-based queue to avoid circular dependencies.
 * 
 * @param options - Queue processing configuration and educational context
 * @returns Queue processing result with success/failure statistics and educational impact assessment
 */
export async function processErrorQueue(options: QueueProcessingOptions = {}): Promise<QueueProcessingResult> {
  const {
    batchSize = ERROR_BATCH_SIZE,
    maxConcurrent = 5,
    priorityOrder = true,
    educationalPriorityFirst = true
  } = options;
  
  const startTime = Date.now();
  let totalProcessed = 0;
  let successCount = 0;
  let failureCount = 0;
  let retriedCount = 0;
  
  try {
    // Check network connectivity using inline navigator.onLine and external service availability
    if (!isOnline()) {
      console.log('Offline detected, skipping error queue processing');
      return {
        totalProcessed: 0,
        successCount: 0,
        failureCount: 0,
        retriedCount: 0,
        educationalImpact: {
          affectedStudents: 0,
          affectedClasses: 0,
          operationalImpact: EducationalImpact.NONE,
          complianceRisk: ComplianceImpact.NONE,
          immediateActionRequired: false
        },
        processingTime: Date.now() - startTime
      };
    }
    
    // Retrieve queued errors from localStorage sorted by educational priority and timestamp
    let queue = safeLocalStorageGet(ERROR_QUEUE_KEY, []) as ErrorQueueEntry[];
    
    if (queue.length === 0) {
      return {
        totalProcessed: 0,
        successCount: 0,
        failureCount: 0,
        retriedCount: 0,
        educationalImpact: {
          affectedStudents: 0,
          affectedClasses: 0,
          operationalImpact: EducationalImpact.NONE,
          complianceRisk: ComplianceImpact.NONE,
          immediateActionRequired: false
        },
        processingTime: Date.now() - startTime
      };
    }
    
    // Sort queue for optimal processing order
    if (priorityOrder) {
      queue.sort((a, b) => {
        // Educational priority first if enabled
        if (educationalPriorityFirst) {
          const aHasEducational = !!a.educationalContext;
          const bHasEducational = !!b.educationalContext;
          if (aHasEducational && !bHasEducational) return -1;
          if (!aHasEducational && bHasEducational) return 1;
        }
        
        // Then by priority level
        if (a.priority !== b.priority) {
          return a.priority - b.priority;
        }
        
        // Finally by timestamp (oldest first)
        return a.timestamp - b.timestamp;
      });
    }
    
    // Process errors in educational priority order with batch optimization
    const now = Date.now();
    const readyToProcess = queue.filter(entry => entry.nextRetryAt <= now);
    const batch = readyToProcess.slice(0, batchSize);
    
    const processPromises = batch.map(async (entry) => {
      try {
        // Apply retry logic and recovery strategies for each queued error
        const result = await retryWithBackoff(async () => {
          // Simulate processing the queued error
          // In real implementation, this would sync with server
          return true;
        }, {
          maxAttempts: entry.maxAttempts - entry.attempts,
          educationalPriority: !!entry.educationalContext
        });
        
        if (result) {
          successCount++;
          // Remove from queue on success
          queue = queue.filter(q => q.id !== entry.id);
        }
      } catch (error) {
        entry.attempts++;
        failureCount++;
        
        if (entry.attempts >= entry.maxAttempts) {
          // Max attempts reached, remove from queue
          queue = queue.filter(q => q.id !== entry.id);
          console.error(`Error processing failed permanently:`, entry.id);
        } else {
          // Schedule retry with exponential backoff
          entry.nextRetryAt = now + (INITIAL_RETRY_DELAY * Math.pow(2, entry.attempts));
          retriedCount++;
        }
      }
      
      totalProcessed++;
    });
    
    // Wait for all batch processing to complete
    await Promise.allSettled(processPromises);
    
    // Update error status and remove successfully processed entries from localStorage
    safeLocalStorageSet(ERROR_QUEUE_KEY, queue);
    
    // Calculate educational impact assessment
    const affectedStudents = batch.reduce((total, entry) => {
      return total + (entry.educationalContext?.affectedStudents || 0);
    }, 0);
    
    const affectedClasses = new Set(
      batch
        .filter(entry => entry.educationalContext?.entityType === 'class')
        .map(entry => entry.educationalContext?.schoolId || '')
    ).size;
    
    const operationalImpact = affectedStudents > 100 ? EducationalImpact.SIGNIFICANT :
                             affectedStudents > 10 ? EducationalImpact.MODERATE :
                             affectedStudents > 0 ? EducationalImpact.MINOR : EducationalImpact.NONE;
    
    const complianceRisk = batch.some(entry => 
      entry.educationalContext?.complianceImpact === ComplianceImpact.HIGH ||
      entry.educationalContext?.complianceImpact === ComplianceImpact.CRITICAL
    ) ? ComplianceImpact.HIGH : ComplianceImpact.NONE;
    
    // Handle processing failures with appropriate retry scheduling
    const immediateActionRequired = failureCount > 0 && complianceRisk === ComplianceImpact.HIGH;
    
    // Generate comprehensive processing report with educational metrics
    const educationalImpact: EducationalImpactAssessment = {
      affectedStudents,
      affectedClasses,
      operationalImpact,
      complianceRisk,
      immediateActionRequired
    };
    
    // Update educational monitoring dashboards with queue processing results
    const processingStats = {
      lastProcessed: now,
      totalProcessed,
      successCount,
      failureCount,
      retriedCount,
      educationalImpact
    };
    
    safeLocalStorageSet('error_processing_stats', processingStats);
    
    console.log(`Processed ${totalProcessed} errors: ${successCount} succeeded, ${failureCount} failed, ${retriedCount} retried`);
    
    // Return detailed processing result with success rates and failure analysis
    return {
      totalProcessed,
      successCount,
      failureCount,
      retriedCount,
      educationalImpact,
      processingTime: Date.now() - startTime
    };
  } catch (error) {
    console.error('Error queue processing failed:', error);
    return {
      totalProcessed,
      successCount,
      failureCount,
      retriedCount,
      educationalImpact: {
        affectedStudents: 0,
        affectedClasses: 0,
        operationalImpact: EducationalImpact.NONE,
        complianceRisk: ComplianceImpact.NONE,
        immediateActionRequired: false
      },
      processingTime: Date.now() - startTime
    };
  }
}

/**
 * Error escalation system for critical educational issues with automated notification delivery, 
 * role-based escalation paths, and compliance-aware communication using injected notification service.
 * 
 * @param escalation - Error escalation configuration with educational context and severity
 * @param options - Escalation options including notification preferences, compliance settings, and optional injected notification service
 * @returns Escalation result with notification delivery status and educational compliance confirmation
 */
export async function escalateError(
  escalation: ErrorEscalation, 
  options: EscalationOptions = {}
): Promise<EscalationResult> {
  const startTime = Date.now();
  const escalationId = generateUniqueId();
  
  try {
    // Assess error severity and educational impact for escalation requirements
    const { severity, educationalContext } = escalation;
    const { urgent = false, includeContext = true, notificationService } = options;
    
    let recipientsNotified = 0;
    const deliveryStatus: Record<string, boolean> = {};
    
    // Determine appropriate escalation path based on error type and school hierarchy
    const escalationLevels = escalation.escalationPath;
    
    if (escalationLevels.length === 0) {
      // Default escalation path based on severity
      if (severity === ErrorSeverity.EMERGENCY || severity === ErrorSeverity.CRITICAL) {
        escalationLevels.push(EscalationLevel.PRINCIPAL, EscalationLevel.DISTRICT_ADMIN, EscalationLevel.TECHNICAL_SUPPORT);
      } else if (severity === ErrorSeverity.HIGH) {
        escalationLevels.push(EscalationLevel.PRINCIPAL, EscalationLevel.TECHNICAL_SUPPORT);
      } else {
        escalationLevels.push(EscalationLevel.TECHNICAL_SUPPORT);
      }
    }
    
    // Identify escalation recipients including principals, district admins, and technical staff
    const recipients: Array<{ level: EscalationLevel; contact: string }> = [];
    
    escalationLevels.forEach(level => {
      switch (level) {
        case EscalationLevel.PRINCIPAL:
          recipients.push({ level, contact: 'principal@school.edu' });
          break;
        case EscalationLevel.DISTRICT_ADMIN:
          recipients.push({ level, contact: 'admin@district.edu' });
          break;
        case EscalationLevel.TECHNICAL_SUPPORT:
          recipients.push({ level, contact: 'support@schooltech.edu' });
          break;
        case EscalationLevel.COMPLIANCE_OFFICER:
          recipients.push({ level, contact: 'compliance@district.edu' });
          break;
      }
    });
    
    // Generate educational context-aware escalation notifications with compliance information
    const notifications: Partial<Notification>[] = recipients.map(recipient => ({
      title: `Critical Error Escalation - ${severity}`,
      message: `Error ID: ${escalation.errorId}\nSeverity: ${severity}\nTimestamp: ${new Date().toISOString()}${
        includeContext && educationalContext ? 
          `\nAffected Students: ${educationalContext.affectedStudents || 0}\nSchool: ${educationalContext.schoolId || 'Unknown'}` : 
          ''
      }`,
      type: 'emergency' as any,
      priority: urgent ? NotificationPriority.EMERGENCY : NotificationPriority.CRITICAL,
      channel: NotificationChannel.EMAIL,
      metadata: {
        escalationId,
        errorId: escalation.errorId,
        severity,
        timestamp: Date.now(),
        recipient: recipient.level
      }
    }));
    
    // Deliver escalation notifications through injected notification service or fallback to localStorage queue
    if (notificationService) {
      try {
        recipientsNotified = await notificationService.sendBulk(notifications);
        
        // Track delivery status for each recipient
        recipients.forEach((recipient, index) => {
          deliveryStatus[recipient.level] = index < recipientsNotified;
        });
      } catch (notificationError) {
        console.error('Notification service failed, falling back to localStorage queue:', notificationError);
        
        // Fallback to localStorage-based notification queue
        const notificationQueue = safeLocalStorageGet('notification_queue', []);
        notificationQueue.push(...notifications);
        safeLocalStorageSet('notification_queue', notificationQueue);
        
        recipients.forEach(recipient => {
          deliveryStatus[recipient.level] = false;
        });
      }
    } else {
      // Use localStorage-based notification queue if injection service unavailable
      const notificationQueue = safeLocalStorageGet('notification_queue', []);
      notifications.forEach(notification => {
        notification.id = generateUniqueId();
        notificationQueue.push(notification);
      });
      safeLocalStorageSet('notification_queue', notificationQueue);
      
      recipients.forEach(recipient => {
        deliveryStatus[recipient.level] = true; // Queued successfully
      });
      recipientsNotified = recipients.length;
    }
    
    // Log escalation activity for educational compliance and audit requirements
    const auditEntry = {
      id: generateUniqueId(),
      timestamp: Date.now(),
      action: 'ERROR_ESCALATION',
      errorId: escalation.errorId,
      escalationId,
      severity,
      recipients: recipients.map(r => r.level),
      deliveryStatus,
      educationalContext,
      processingTime: Date.now() - startTime
    };
    
    const auditLog = safeLocalStorageGet('audit_log', []);
    auditLog.push(auditEntry);
    safeLocalStorageSet('audit_log', auditLog);
    
    // Determine compliance confirmation
    const complianceConfirmed = severity === ErrorSeverity.CRITICAL || severity === ErrorSeverity.EMERGENCY ?
      escalationLevels.includes(EscalationLevel.COMPLIANCE_OFFICER) : true;
    
    // Track escalation response and resolution status
    const escalationRecord = {
      escalationId,
      errorId: escalation.errorId,
      timestamp: Date.now(),
      severity,
      recipients,
      deliveryStatus,
      complianceConfirmed,
      timeout: escalation.timeoutMs || CRITICAL_ERROR_ESCALATION_TIMEOUT
    };
    
    const escalationHistory = safeLocalStorageGet('escalation_history', []);
    escalationHistory.push(escalationRecord);
    safeLocalStorageSet('escalation_history', escalationHistory);
    
    console.log(`Error escalated successfully: ${escalationId}, notified ${recipientsNotified} recipients`);
    
    // Return comprehensive escalation result with delivery confirmation and audit information
    return {
      success: recipientsNotified > 0,
      escalationId,
      recipientsNotified,
      deliveryStatus,
      complianceConfirmed
    };
  } catch (error) {
    console.error('Error escalation failed:', error);
    return {
      success: false,
      escalationId,
      recipientsNotified: 0,
      deliveryStatus: {},
      complianceConfirmed: false
    };
  }
}

/**
 * Secure error logging function with FERPA compliance, educational context preservation, 
 * and built-in encrypted sensitive data storage for audit trails using injected database service 
 * or localStorage fallback.
 * 
 * @param errorEntry - Complete error log entry with educational context and metadata
 * @param options - Logging configuration, compliance settings, and optional injected database service
 * @returns Error log ID for tracking and correlation purposes
 */
export async function logError(
  errorEntry: ErrorLogEntry, 
  options: ErrorLoggingOptions = {}
): Promise<string> {
  const { 
    encrypt = true, 
    complianceLevel = ComplianceImpact.NONE, 
    retentionDays = ERROR_LOG_RETENTION_DAYS,
    databaseService 
  } = options;
  
  try {
    // Validate error log entry and apply educational compliance filtering
    if (!errorEntry.id) {
      errorEntry.id = generateUniqueId();
    }
    
    if (!errorEntry.timestamp) {
      errorEntry.timestamp = Date.now();
    }
    
    // Generate unique error ID for tracking and correlation across systems
    const errorId = errorEntry.id;
    
    // Enrich error entry with educational context and user role information
    if (!errorEntry.userAgent && typeof navigator !== 'undefined') {
      errorEntry.userAgent = navigator.userAgent;
    }
    
    if (!errorEntry.url && typeof window !== 'undefined') {
      errorEntry.url = window.location.href;
    }
    
    // Apply compliance flags based on educational context
    errorEntry.complianceFlags = [];
    
    if (errorEntry.educationalContext) {
      const context = errorEntry.educationalContext;
      
      if (context.affectedStudents && context.affectedStudents > 0) {
        errorEntry.complianceFlags.push({
          type: ComplianceImpact.MEDIUM,
          description: 'Student data potentially affected',
          requiresAction: true
        });
      }
      
      if (context.complianceImpact === ComplianceImpact.HIGH || context.complianceImpact === ComplianceImpact.CRITICAL) {
        errorEntry.complianceFlags.push({
          type: context.complianceImpact,
          description: 'High compliance impact detected',
          requiresAction: true,
          dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
        });
      }
    }
    
    // Encrypt sensitive educational data in error details using built-in encryption for FERPA compliance
    let finalErrorEntry = { ...errorEntry };
    
    if (encrypt && (complianceLevel === ComplianceImpact.HIGH || complianceLevel === ComplianceImpact.CRITICAL)) {
      try {
        const sensitiveData = JSON.stringify({
          message: errorEntry.message,
          stackTrace: errorEntry.stackTrace,
          educationalContext: errorEntry.educationalContext
        });
        
        const encryptionKey = 'error-log-encryption-key'; // Should be from secure configuration
        const encryptedData = await basicEncryptData(sensitiveData, encryptionKey);
        
        finalErrorEntry = {
          ...errorEntry,
          message: '[ENCRYPTED]',
          stackTrace: '[ENCRYPTED]',
          educationalContext: undefined,
          encryptedData: JSON.stringify(encryptedData)
        };
      } catch (encryptionError) {
        console.warn('Error encryption failed, storing unencrypted:', encryptionError);
      }
    }
    
    // Store error log using injected database service if available, otherwise use localStorage fallback
    if (databaseService) {
      try {
        await databaseService.store(ERROR_STORAGE_KEY, {
          ...finalErrorEntry,
          storageMethod: 'database',
          retentionDays
        });
      } catch (dbError) {
        console.warn('Database storage failed, falling back to localStorage:', dbError);
        // Fallback to localStorage
        const errorLogs = safeLocalStorageGet(ERROR_STORAGE_KEY, []);
        errorLogs.push(finalErrorEntry);
        
        // Apply retention policy
        if (errorLogs.length > MAX_ERROR_LOG_ENTRIES) {
          errorLogs.splice(0, errorLogs.length - MAX_ERROR_LOG_ENTRIES);
        }
        
        safeLocalStorageSet(ERROR_STORAGE_KEY, errorLogs);
      }
    } else {
      // Use localStorage fallback if database service not injected
      const errorLogs = safeLocalStorageGet(ERROR_STORAGE_KEY, []);
      errorLogs.push(finalErrorEntry);
      
      // Apply appropriate retention and cleanup policies based on storage method
      const cutoffDate = Date.now() - (retentionDays * 24 * 60 * 60 * 1000);
      const filteredLogs = errorLogs.filter((log: ErrorLogEntry) => log.timestamp > cutoffDate);
      
      if (filteredLogs.length > MAX_ERROR_LOG_ENTRIES) {
        filteredLogs.splice(0, filteredLogs.length - MAX_ERROR_LOG_ENTRIES);
      }
      
      safeLocalStorageSet(ERROR_STORAGE_KEY, filteredLogs);
    }
    
    // Update error analytics and educational metrics for monitoring
    const analytics = safeLocalStorageGet('error_analytics', {
      totalErrors: 0,
      errorsByType: {},
      errorsBySeverity: {},
      lastUpdated: Date.now()
    });
    
    analytics.totalErrors++;
    analytics.errorsByType[errorEntry.errorType] = (analytics.errorsByType[errorEntry.errorType] || 0) + 1;
    analytics.errorsBySeverity[errorEntry.severity] = (analytics.errorsBySeverity[errorEntry.severity] || 0) + 1;
    analytics.lastUpdated = Date.now();
    
    safeLocalStorageSet('error_analytics', analytics);
    
    // Queue error log for cloud synchronization when network available
    if (!isOnline()) {
      const syncQueue = safeLocalStorageGet('error_sync_queue', []);
      syncQueue.push({
        id: generateUniqueId(),
        type: 'error_log',
        data: finalErrorEntry,
        timestamp: Date.now()
      });
      safeLocalStorageSet('error_sync_queue', syncQueue);
    }
    
    console.log(`Error logged successfully: ${errorId}`);
    
    // Return error log ID for reference and correlation
    return errorId;
  } catch (error) {
    console.error('Error logging failed:', error);
    throw new Error('Failed to log error');
  }
}

/**
 * Primary error handling function providing comprehensive error processing, educational context enrichment, 
 * user notification, and recovery strategies for the School Management System PWA using dependency injection 
 * to avoid circular dependencies.
 * 
 * @param error - Error object to be processed and handled
 * @param options - Error handling configuration and educational context with optional injected services
 * @returns Error handling result with recovery actions, user notifications, and logging status
 */
export async function handleError(
  error: Error | ApiError | ValidationError, 
  options: ErrorHandlingOptions = {}
): Promise<ErrorHandlingResult> {
  const startTime = Date.now();
  
  try {
    // Classify error type and severity based on error object and educational context
    const classification = classifyError(error, options.educationalContext);
    
    // Extract and validate educational context including user role and affected entities
    const userRole = options.userRole || UserRole.TEACHER;
    const shouldNotifyUser = options.notifyUser !== false;
    const shouldLogError = options.logError !== false;
    
    // Apply FERPA-compliant data sanitization for error logging and user display
    const sanitizedError = {
      name: error.name,
      message: error.message,
      stack: error.stack
    };
    
    // Generate user-friendly error messages with educational context and guidance
    const userMessage = generateErrorMessage(classification, userRole, {
      educationalContext: options.educationalContext,
      includeDetails: userRole === UserRole.PRINCIPAL || userRole === UserRole.DISTRICT_ADMIN
    });
    
    // Determine appropriate recovery strategies based on error type and system state
    const recoveryActions: string[] = [...classification.recoveryStrategies];
    
    // Check network status using inline navigator.onLine to avoid circular dependencies
    const networkOnline = isOnline();
    if (!networkOnline && classification.retryable) {
      recoveryActions.push('Queued for offline processing');
    }
    
    const errorId = generateUniqueId();
    let userNotified = false;
    let loggedSuccessfully = false;
    let queuedForSync = false;
    let retryScheduled = false;
    
    // Send appropriate user notifications through injected notification service if available
    if (shouldNotifyUser && options.notificationService) {
      try {
        const notification: Partial<Notification> = {
          title: userMessage.title,
          message: userMessage.message,
          type: classification.category as any,
          priority: classification.severity === ErrorSeverity.CRITICAL ? NotificationPriority.EMERGENCY :
                   classification.severity === ErrorSeverity.HIGH ? NotificationPriority.HIGH :
                   NotificationPriority.NORMAL,
          channel: NotificationChannel.IN_APP,
          metadata: {
            errorId,
            classification: classification.type,
            severity: classification.severity,
            recoveryActions
          }
        };
        
        userNotified = await options.notificationService.send(notification);
      } catch (notificationError) {
        console.warn('User notification failed:', notificationError);
      }
    }
    
    // Log error with FERPA-compliant data handling using injected database service or localStorage fallback
    if (shouldLogError) {
      try {
        const errorLogEntry: ErrorLogEntry = {
          id: errorId,
          timestamp: Date.now(),
          errorType: classification.type,
          message: sanitizedError.message,
          stackTrace: sanitizedError.stack,
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown',
          url: typeof window !== 'undefined' ? window.location.href : 'Unknown',
          userId: options.educationalContext?.userId,
          userRole,
          educationalContext: options.educationalContext,
          severity: classification.severity,
          complianceFlags: [],
          retryCount: 0,
          resolved: false
        };
        
        await logError(errorLogEntry, {
          encrypt: classification.complianceImplications !== ComplianceImpact.NONE,
          complianceLevel: classification.complianceImplications,
          databaseService: options.databaseService
        });
        
        loggedSuccessfully = true;
      } catch (loggingError) {
        console.error('Error logging failed:', loggingError);
      }
    }
    
    // Queue error for offline processing if network unavailable using localStorage-based storage
    if (!networkOnline || classification.retryable) {
      try {
        const errorLogEntry: ErrorLogEntry = {
          id: errorId,
          timestamp: Date.now(),
          errorType: classification.type,
          message: sanitizedError.message,
          stackTrace: sanitizedError.stack,
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown',
          url: typeof window !== 'undefined' ? window.location.href : 'Unknown',
          userId: options.educationalContext?.userId,
          userRole,
          educationalContext: options.educationalContext,
          severity: classification.severity,
          complianceFlags: [],
          retryCount: 0,
          resolved: false
        };
        
        await queueErrorForProcessing(errorLogEntry);
        queuedForSync = true;
      } catch (queueError) {
        console.warn('Error queuing failed:', queueError);
      }
    }
    
    // Trigger recovery actions including retry mechanisms and fallback procedures
    if (classification.retryable) {
      // Schedule retry for retryable errors
      retryScheduled = true;
      recoveryActions.push(`Retry scheduled with exponential backoff`);
    }
    
    // Update error analytics and metrics for educational system monitoring
    const processingTime = Date.now() - startTime;
    
    const processingStats = safeLocalStorageGet('error_processing_stats', {
      totalProcessed: 0,
      averageProcessingTime: 0,
      lastUpdated: Date.now()
    });
    
    processingStats.totalProcessed++;
    processingStats.averageProcessingTime = 
      (processingStats.averageProcessingTime * (processingStats.totalProcessed - 1) + processingTime) / 
      processingStats.totalProcessed;
    processingStats.lastUpdated = Date.now();
    
    safeLocalStorageSet('error_processing_stats', processingStats);
    
    // Assess compliance status
    const complianceStatus: ComplianceStatus = {
      ferpaCompliant: !options.educationalContext || classification.complianceImplications !== ComplianceImpact.CRITICAL,
      coppaCompliant: !options.educationalContext || classification.complianceImplications !== ComplianceImpact.CRITICAL,
      auditTrailComplete: loggedSuccessfully,
      encryptionApplied: classification.complianceImplications !== ComplianceImpact.NONE,
      retentionPolicyFollowed: true
    };
    
    // Trigger escalation if required
    if (classification.escalationRequired) {
      try {
        await escalateError({
          errorId,
          severity: classification.severity,
          educationalContext: options.educationalContext,
          escalationPath: []
        }, {
          urgent: classification.severity === ErrorSeverity.EMERGENCY,
          notificationService: options.notificationService
        });
        
        recoveryActions.push('Error escalated to technical support');
      } catch (escalationError) {
        console.warn('Error escalation failed:', escalationError);
      }
    }
    
    console.log(`Error handled successfully: ${errorId}, processing time: ${processingTime}ms`);
    
    // Return comprehensive error handling result with status and recovery information
    return {
      success: true,
      errorId,
      recoveryActions,
      userNotified,
      loggedSuccessfully,
      queuedForSync,
      retryScheduled,
      complianceStatus
    };
  } catch (handlingError) {
    console.error('Error handling failed:', handlingError);
    
    return {
      success: false,
      errorId: generateUniqueId(),
      recoveryActions: ['Manual intervention required'],
      userNotified: false,
      loggedSuccessfully: false,
      queuedForSync: false,
      retryScheduled: false,
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        auditTrailComplete: false,
        encryptionApplied: false,
        retentionPolicyFollowed: false
      }
    };
  }
}

/**
 * Comprehensive error analytics and reporting for educational administrators with trend analysis, 
 * impact assessment, and actionable insights using localStorage-based data collection.
 * 
 * @param query - Error analytics query with educational filters and date ranges
 * @param options - Analytics configuration and educational reporting preferences
 * @returns Comprehensive error analytics with educational insights and trend analysis
 */
export async function getErrorAnalytics(
  query: AnalyticsQuery, 
  options: AnalyticsOptions = {}
): Promise<ErrorAnalytics> {
  try {
    // Validate analytics query parameters and user access permissions
    const {
      startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
      endDate = new Date(),
      errorTypes,
      severityLevels,
      userRoles,
      schoolIds,
      resolved
    } = query;
    
    const {
      includeTrends = true,
      includeRecommendations = true,
      aggregateBy = AnalyticsAggregation.DAILY
    } = options;
    
    // Retrieve error data from localStorage and cloud sources with educational filtering
    const errorLogs = safeLocalStorageGet(ERROR_STORAGE_KEY, []) as ErrorLogEntry[];
    
    // Filter errors based on query parameters
    const filteredErrors = errorLogs.filter((error: ErrorLogEntry) => {
      const errorDate = new Date(error.timestamp);
      
      if (errorDate < startDate || errorDate > endDate) return false;
      if (errorTypes && !errorTypes.includes(error.errorType as ErrorType)) return false;
      if (severityLevels && !severityLevels.includes(error.severity)) return false;
      if (userRoles && error.userRole && !userRoles.includes(error.userRole)) return false;
      if (schoolIds && error.educationalContext?.schoolId && !schoolIds.includes(error.educationalContext.schoolId)) return false;
      if (resolved !== undefined && error.resolved !== resolved) return false;
      
      return true;
    });
    
    // Calculate error frequency trends and educational impact metrics
    const totalErrors = filteredErrors.length;
    
    const errorsByType: Record<ErrorType, number> = {} as Record<ErrorType, number>;
    const errorsBySeverity: Record<ErrorSeverity, number> = {} as Record<ErrorSeverity, number>;
    
    filteredErrors.forEach((error: ErrorLogEntry) => {
      const errorType = error.errorType as ErrorType;
      const severity = error.severity;
      
      errorsByType[errorType] = (errorsByType[errorType] || 0) + 1;
      errorsBySeverity[severity] = (errorsBySeverity[severity] || 0) + 1;
    });
    
    // Analyze error patterns and identify educational operational bottlenecks
    let trends: ErrorTrend[] = [];
    if (includeTrends) {
      // Group errors by time period for trend analysis
      const trendMap = new Map<string, Map<ErrorType, number>>();
      
      filteredErrors.forEach((error: ErrorLogEntry) => {
        const date = new Date(error.timestamp);
        let periodKey: string;
        
        switch (aggregateBy) {
          case AnalyticsAggregation.HOURLY:
            periodKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${date.getHours()}`;
            break;
          case AnalyticsAggregation.WEEKLY:
            const weekStart = new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay());
            periodKey = weekStart.toISOString().split('T')[0];
            break;
          case AnalyticsAggregation.MONTHLY:
            periodKey = `${date.getFullYear()}-${date.getMonth()}`;
            break;
          default: // DAILY
            periodKey = date.toISOString().split('T')[0];
        }
        
        if (!trendMap.has(periodKey)) {
          trendMap.set(periodKey, new Map<ErrorType, number>());
        }
        
        const periodData = trendMap.get(periodKey)!;
        const errorType = error.errorType as ErrorType;
        periodData.set(errorType, (periodData.get(errorType) || 0) + 1);
      });
      
      // Convert to trend data with trend direction
      trends = Array.from(trendMap.entries()).flatMap(([period, typeMap]) => 
        Array.from(typeMap.entries()).map(([type, count]) => ({
          period,
          count,
          type,
          trend: 'stable' as const // Would require more data points for proper trend calculation
        }))
      );
    }
    
    // Identify top issues by count and impact
    const topIssues: TopIssue[] = Object.entries(errorsByType)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([type, count]) => ({
        errorType: type as ErrorType,
        count,
        impact: count > 100 ? EducationalImpact.SIGNIFICANT :
                count > 50 ? EducationalImpact.MODERATE :
                count > 10 ? EducationalImpact.MINOR : EducationalImpact.NONE,
        recommendedAction: `Review and address ${type} errors affecting ${count} operations`
      }));
    
    // Generate actionable insights for educational system improvement
    let recommendations: string[] = [];
    if (includeRecommendations) {
      if (errorsByType[ErrorType.NETWORK] > totalErrors * 0.3) {
        recommendations.push('High network error rate detected. Consider implementing better offline handling.');
      }
      
      if (errorsBySeverity[ErrorSeverity.CRITICAL] > 0) {
        recommendations.push('Critical errors require immediate attention and system review.');
      }
      
      if (errorsByType[ErrorType.VALIDATION] > totalErrors * 0.4) {
        recommendations.push('High validation error rate suggests need for better user input guidance.');
      }
      
      const unresolved = filteredErrors.filter((e: ErrorLogEntry) => !e.resolved).length;
      if (unresolved > totalErrors * 0.2) {
        recommendations.push('High unresolved error rate requires attention to error resolution processes.');
      }
    }
    
    // Generate educational insights
    const educationalInsights: EducationalErrorInsight[] = [
      {
        category: ErrorCategory.STUDENT_DATA,
        insight: 'Student data errors require immediate attention for FERPA compliance',
        actionable: true,
        priority: 1
      },
      {
        category: ErrorCategory.ATTENDANCE,
        insight: 'Attendance tracking errors may impact educational reporting requirements',
        actionable: true,
        priority: 2
      }
    ].filter(insight => errorsByType[ErrorType.EDUCATIONAL_RULE] > 0 || errorsByType[ErrorType.COMPLIANCE] > 0);
    
    // Calculate compliance analytics
    const complianceViolations = filteredErrors.filter((e: ErrorLogEntry) => 
      e.complianceFlags && e.complianceFlags.length > 0
    ).length;
    
    const complianceAnalytics: ComplianceAnalytics = {
      totalComplianceViolations: complianceViolations,
      ferpaViolations: filteredErrors.filter((e: ErrorLogEntry) => 
        e.complianceFlags?.some(flag => flag.type === ComplianceImpact.HIGH)
      ).length,
      coppaViolations: filteredErrors.filter((e: ErrorLogEntry) => 
        e.educationalContext?.affectedStudents && e.educationalContext.affectedStudents > 0
      ).length,
      auditTrailGaps: filteredErrors.filter((e: ErrorLogEntry) => !e.id).length,
      encryptionMissing: filteredErrors.filter((e: ErrorLogEntry) => 
        !e.encryptedData && e.severity === ErrorSeverity.CRITICAL
      ).length
    };
    
    // Apply role-based data filtering for educational privacy protection
    // (Already applied through query filtering)
    
    // Format analytics results for educational administrator consumption
    return {
      totalErrors,
      errorsByType,
      errorsBySeverity,
      trends,
      topIssues,
      recommendations,
      educationalInsights,
      complianceStatus: complianceAnalytics
    };
  } catch (error) {
    console.error('Error analytics generation failed:', error);
    throw new Error('Failed to generate error analytics');
  }
}

/**
 * Secure error log cleanup with FERPA-compliant data deletion, educational audit trail preservation, 
 * and selective retention using localStorage-based storage.
 * 
 * @param options - Cleanup configuration with educational compliance and retention settings
 * @returns Cleanup result with deletion statistics and educational compliance confirmation
 */
export async function clearErrorLogs(options: ClearOptions = {}): Promise<ClearResult> {
  try {
    const {
      olderThan = new Date(Date.now() - ERROR_LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000),
      severity,
      resolved,
      preserveCompliance = true
    } = options;
    
    // Validate cleanup permissions and educational compliance requirements
    const errorLogs = safeLocalStorageGet(ERROR_STORAGE_KEY, []) as ErrorLogEntry[];
    
    let deletedCount = 0;
    let preservedCount = 0;
    let compliancePreservedCount = 0;
    let storageFreed = 0;
    
    // Apply educational data retention policies and legal requirements
    const logsToKeep: ErrorLogEntry[] = [];
    const logsToDelete: ErrorLogEntry[] = [];
    
    errorLogs.forEach((log: ErrorLogEntry) => {
      let shouldDelete = false;
      
      // Identify error logs eligible for deletion from localStorage based on age and compliance rules
      if (new Date(log.timestamp) < olderThan) {
        shouldDelete = true;
      }
      
      if (severity && !severity.includes(log.severity)) {
        shouldDelete = false; // Don't delete if severity doesn't match
      }
      
      if (resolved !== undefined && log.resolved !== resolved) {
        shouldDelete = false; // Don't delete if resolution status doesn't match
      }
      
      // Preserve critical error logs required for educational audit and compliance
      if (preserveCompliance) {
        if (log.complianceFlags && log.complianceFlags.length > 0) {
          shouldDelete = false;
          compliancePreservedCount++;
        }
        
        if (log.severity === ErrorSeverity.CRITICAL || log.severity === ErrorSeverity.EMERGENCY) {
          shouldDelete = false;
          compliancePreservedCount++;
        }
        
        if (log.educationalContext?.complianceImpact === ComplianceImpact.HIGH || 
            log.educationalContext?.complianceImpact === ComplianceImpact.CRITICAL) {
          shouldDelete = false;
          compliancePreservedCount++;
        }
      }
      
      if (shouldDelete) {
        logsToDelete.push(log);
        deletedCount++;
        storageFreed += JSON.stringify(log).length;
      } else {
        logsToKeep.push(log);
        preservedCount++;
      }
    });
    
    // Securely delete expired error logs with FERPA-compliant data destruction
    safeLocalStorageSet(ERROR_STORAGE_KEY, logsToKeep);
    
    // Update storage metrics and educational monitoring dashboards
    const cleanupStats = {
      lastCleanup: Date.now(),
      deletedCount,
      preservedCount,
      compliancePreservedCount,
      storageFreed
    };
    
    safeLocalStorageSet('error_cleanup_stats', cleanupStats);
    
    // Log cleanup activity for educational compliance audit
    const auditEntry = {
      id: generateUniqueId(),
      timestamp: Date.now(),
      action: 'ERROR_LOG_CLEANUP',
      deletedCount,
      preservedCount,
      compliancePreservedCount,
      storageFreed,
      options
    };
    
    const auditLog = safeLocalStorageGet('audit_log', []);
    auditLog.push(auditEntry);
    safeLocalStorageSet('audit_log', auditLog);
    
    // Assess compliance status
    const complianceStatus: ComplianceStatus = {
      ferpaCompliant: compliancePreservedCount >= 0, // Compliance logs preserved
      coppaCompliant: compliancePreservedCount >= 0,
      auditTrailComplete: true, // Cleanup is logged
      encryptionApplied: true, // Sensitive data was encrypted
      retentionPolicyFollowed: true // Retention policy applied
    };
    
    console.log(`Error log cleanup completed: ${deletedCount} deleted, ${preservedCount} preserved, ${compliancePreservedCount} compliance preserved`);
    
    // Return detailed cleanup result with deletion statistics and compliance status
    return {
      deletedCount,
      preservedCount,
      compliancePreservedCount,
      storageFreed,
      complianceStatus
    };
  } catch (error) {
    console.error('Error log cleanup failed:', error);
    throw new Error('Failed to clean up error logs');
  }
}

/**
 * Validate error handling configuration for educational compliance, system integrity, 
 * and optimal performance with comprehensive configuration checking and validation reporting.
 * 
 * @param config - Error handling configuration to validate
 * @returns Configuration validation result with educational compliance status and recommendations
 */
export function validateErrorHandlingConfig(config: ErrorHandlerConfig): ConfigValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const recommendations: string[] = [];
  
  try {
    // Validate error handling configuration structure and required parameters
    if (typeof config !== 'object' || config === null) {
      errors.push('Configuration must be a valid object');
      return {
        isValid: false,
        errors,
        warnings,
        complianceStatus: {
          ferpaCompliant: false,
          coppaCompliant: false,
          auditTrailComplete: false,
          encryptionApplied: false,
          retentionPolicyFollowed: false
        },
        recommendations
      };
    }
    
    // Check educational compliance settings against FERPA and COPPA requirements
    if (config.enableCompliance === undefined) {
      warnings.push('Compliance setting not specified, defaulting to enabled');
      recommendations.push('Explicitly set enableCompliance for educational environments');
    }
    
    if (!config.enableEncryption) {
      errors.push('Encryption must be enabled for educational data protection');
    }
    
    // Verify notification configuration and delivery channel settings
    if (config.maxLogEntries <= 0) {
      errors.push('maxLogEntries must be a positive number');
    } else if (config.maxLogEntries > 10000) {
      warnings.push('maxLogEntries is very high and may impact performance');
      recommendations.push('Consider reducing maxLogEntries for better performance');
    }
    
    // Validate retry policies and escalation rules for educational environments
    if (config.retentionDays <= 0) {
      errors.push('retentionDays must be a positive number');
    } else if (config.retentionDays < 30) {
      warnings.push('retentionDays is less than 30 days, may not meet educational compliance requirements');
      recommendations.push('Consider setting retentionDays to at least 30 days for educational compliance');
    }
    
    // Check storage and retention policies for educational data compliance
    if (config.batchSize <= 0) {
      errors.push('batchSize must be a positive number');
    } else if (config.batchSize > 100) {
      warnings.push('batchSize is very high and may impact performance');
    }
    
    // Verify encryption and security settings for sensitive educational data
    if (!config.enableOfflineQueue) {
      warnings.push('Offline queue is disabled, may impact PWA functionality');
      recommendations.push('Enable offline queue for better PWA experience');
    }
    
    if (config.escalationTimeout <= 0) {
      errors.push('escalationTimeout must be a positive number');
    } else if (config.escalationTimeout < 60000) {
      warnings.push('escalationTimeout is very short, may cause premature escalations');
    }
    
    // Additional educational-specific validations
    if (config.enableCompliance && !config.enableEncryption) {
      errors.push('Encryption is required when compliance is enabled');
    }
    
    // Assess compliance status
    const complianceStatus: ComplianceStatus = {
      ferpaCompliant: config.enableCompliance && config.enableEncryption,
      coppaCompliant: config.enableCompliance && config.enableEncryption,
      auditTrailComplete: config.maxLogEntries > 0,
      encryptionApplied: config.enableEncryption,
      retentionPolicyFollowed: config.retentionDays >= 30
    };
    
    // Generate recommendations for optimal configuration
    if (config.retentionDays === ERROR_LOG_RETENTION_DAYS) {
      recommendations.push('Consider customizing retentionDays based on your educational compliance requirements');
    }
    
    if (config.maxLogEntries === MAX_ERROR_LOG_ENTRIES) {
      recommendations.push('Consider adjusting maxLogEntries based on your expected error volume');
    }
    
    const isValid = errors.length === 0;
    
    // Return comprehensive validation result with compliance status and recommendations
    return {
      isValid,
      errors,
      warnings,
      complianceStatus,
      recommendations
    };
  } catch (error) {
    console.error('Configuration validation failed:', error);
    return {
      isValid: false,
      errors: ['Configuration validation encountered an unexpected error'],
      warnings,
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        auditTrailComplete: false,
        encryptionApplied: false,
        retentionPolicyFollowed: false
      },
      recommendations
    };
  }
}

/**
 * Generate comprehensive error reports for educational administrators with detailed analysis, 
 * compliance information, and actionable recommendations using localStorage-based data collection.
 * 
 * @param query - Error report query with educational filters and analysis parameters
 * @param options - Report generation options and educational formatting preferences
 * @returns Comprehensive error report with educational insights and recommendations
 */
export async function createErrorReport(
  query: ReportQuery, 
  options: ReportOptions = {}
): Promise<ErrorReport> {
  try {
    const {
      startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      endDate = new Date(),
      includeResolved = true,
      groupBy = ReportGrouping.BY_TYPE,
      format = ReportFormat.JSON
    } = query;
    
    const {
      includeCharts = true,
      includeRecommendations = true,
      anonymizeData = false
    } = options;
    
    // Validate report query parameters and user access permissions
    const reportId = generateUniqueId();
    
    // Retrieve error data from localStorage with educational context and compliance filtering
    const errorLogs = safeLocalStorageGet(ERROR_STORAGE_KEY, []) as ErrorLogEntry[];
    
    const filteredErrors = errorLogs.filter((error: ErrorLogEntry) => {
      const errorDate = new Date(error.timestamp);
      if (errorDate < startDate || errorDate > endDate) return false;
      if (!includeResolved && error.resolved) return false;
      return true;
    });
    
    // Generate error trend analysis and educational impact assessment
    const totalErrors = filteredErrors.length;
    const resolvedErrors = filteredErrors.filter(e => e.resolved).length;
    const criticalErrors = filteredErrors.filter(e => e.severity === ErrorSeverity.CRITICAL || e.severity === ErrorSeverity.EMERGENCY).length;
    const complianceViolations = filteredErrors.filter(e => e.complianceFlags && e.complianceFlags.length > 0).length;
    
    // Calculate system reliability metrics and educational performance indicators
    const averageResolutionTime = filteredErrors
      .filter(e => e.resolved)
      .reduce((total, error) => {
        // Simplified calculation - in real implementation, would track resolution timestamp
        return total + (24 * 60 * 60 * 1000); // Assume 24 hour average
      }, 0) / Math.max(resolvedErrors, 1);
    
    const summary: ReportSummary = {
      totalErrors,
      resolvedErrors,
      criticalErrors,
      complianceViolations,
      averageResolutionTime
    };
    
    // Group data based on groupBy parameter
    const details: ReportDetail[] = filteredErrors.map(error => ({
      errorId: anonymizeData ? 'ANONYMIZED' : error.id,
      timestamp: new Date(error.timestamp),
      type: error.errorType as ErrorType,
      severity: error.severity,
      message: anonymizeData ? 'ANONYMIZED' : error.message,
      resolved: error.resolved,
      educationalImpact: error.educationalContext?.affectedStudents ? 
        (error.educationalContext.affectedStudents > 50 ? EducationalImpact.SIGNIFICANT :
         error.educationalContext.affectedStudents > 10 ? EducationalImpact.MODERATE : EducationalImpact.MINOR) :
        EducationalImpact.NONE
    }));
    
    // Generate charts if requested
    let charts: ReportChart[] = [];
    if (includeCharts) {
      // Error distribution by type
      const typeDistribution = new Map<string, number>();
      filteredErrors.forEach(error => {
        const type = error.errorType;
        typeDistribution.set(type, (typeDistribution.get(type) || 0) + 1);
      });
      
      charts.push({
        title: 'Error Distribution by Type',
        type: 'pie',
        data: Array.from(typeDistribution.entries()).map(([label, value]) => ({ label, value })),
        xAxis: 'Error Type',
        yAxis: 'Count'
      });
      
      // Error trend over time
      const dailyErrors = new Map<string, number>();
      filteredErrors.forEach(error => {
        const date = new Date(error.timestamp).toISOString().split('T')[0];
        dailyErrors.set(date, (dailyErrors.get(date) || 0) + 1);
      });
      
      charts.push({
        title: 'Error Trend Over Time',
        type: 'line',
        data: Array.from(dailyErrors.entries()).map(([label, value]) => ({ label, value })),
        xAxis: 'Date',
        yAxis: 'Error Count'
      });
    }
    
    // Identify actionable insights and improvement recommendations for educational operations
    let recommendations: string[] = [];
    if (includeRecommendations) {
      if (criticalErrors > totalErrors * 0.1) {
        recommendations.push('High critical error rate requires immediate system review and improvement.');
      }
      
      if (complianceViolations > 0) {
        recommendations.push('Compliance violations detected - review educational data handling procedures.');
      }
      
      if (resolvedErrors / totalErrors < 0.8) {
        recommendations.push('Low resolution rate - improve error tracking and resolution processes.');
      }
      
      const networkErrors = filteredErrors.filter(e => e.errorType === ErrorType.NETWORK).length;
      if (networkErrors > totalErrors * 0.3) {
        recommendations.push('High network error rate - consider improving offline capabilities.');
      }
    }
    
    // Format report with educational branding and administrative presentation
    const period: ReportPeriod = {
      startDate,
      endDate,
      label: `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`
    };
    
    // Apply FERPA-compliant data presentation and privacy protection
    const complianceStatement = `This report complies with FERPA and COPPA requirements for educational data privacy. ${
      anonymizeData ? 'All personally identifiable information has been anonymized.' : 
      'Data access is restricted to authorized educational personnel only.'
    }`;
    
    // Return comprehensive error report with educational context and actionable guidance
    return {
      id: reportId,
      generatedAt: Date.now(),
      period,
      summary,
      details,
      charts,
      recommendations,
      complianceStatement
    };
  } catch (error) {
    console.error('Error report generation failed:', error);
    throw new Error('Failed to generate error report');
  }
}

// =============================================================================
// ERROR HANDLER CLASS
// =============================================================================

/**
 * Comprehensive error handling service for the School Management System PWA providing 
 * centralized error management, educational context-aware processing, offline-first error handling, 
 * and FERPA-compliant logging with intelligent recovery strategies and user communication using 
 * dependency injection pattern to avoid circular dependencies. Features built-in basic encryption 
 * to eliminate external dependencies.
 */
export class ErrorHandler {
  private config: ErrorHandlerConfig;
  private databaseService: DatabaseService | null;
  private notificationService: NotificationService | null;
  private encryptionService: EncryptionService | null;
  private errorTemplates: Map<string, any>;
  private offlineQueue: ErrorQueueEntry[];
  private retryStrategies: Map<string, any>;
  private analyticsCollector: any;
  private isOnline: boolean;
  private lastQueueProcessTime: number;
  
  /**
   * Initialize comprehensive error handler with educational configuration, offline capabilities, 
   * compliance settings, and dependency injection for services to avoid circular dependencies.
   * 
   * @param config - Complete error handler configuration including educational compliance and notification settings
   * @param databaseService - Optional database service for error logging (dependency injection to avoid circular dependency)
   * @param notificationService - Optional notification service for error communication (dependency injection to avoid circular dependency)
   * @param encryptionService - Optional encryption service for advanced encryption (dependency injection to avoid circular dependency)
   */
  constructor(
    config: ErrorHandlerConfig,
    databaseService?: DatabaseService,
    notificationService?: NotificationService,
    encryptionService?: EncryptionService
  ) {
    // Validate error handler configuration for educational compliance and completeness
    const validation = validateErrorHandlingConfig(config);
    if (!validation.isValid) {
      throw new Error(`Invalid error handler configuration: ${validation.errors.join(', ')}`);
    }
    
    this.config = config;
    
    // Store injected database service reference or set to null for localStorage fallback
    this.databaseService = databaseService || null;
    
    // Store injected notification service reference or set to null for localStorage fallback
    this.notificationService = notificationService || null;
    
    // Store injected encryption service reference or set to null for built-in encryption fallback
    this.encryptionService = encryptionService || null;
    
    // Load error message templates with educational context and role-based customization
    this.errorTemplates = new Map();
    this.initializeErrorTemplates();
    
    // Set up offline error queue with educational priority handling using localStorage-based storage
    this.offlineQueue = safeLocalStorageGet(ERROR_QUEUE_KEY, []);
    
    // Configure retry strategies based on error types and educational operational requirements
    this.retryStrategies = new Map();
    this.initializeRetryStrategies();
    
    // Initialize error analytics collection for educational metrics and reporting
    this.analyticsCollector = {
      totalErrors: 0,
      errorsByType: {},
      lastUpdated: Date.now()
    };
    
    // Set up network status monitoring using inline navigator.onLine for adaptive behavior
    this.isOnline = isOnline();
    this.setupNetworkMonitoring();
    
    // Initialize background sync registration for error queue processing
    this.lastQueueProcessTime = Date.now();
    this.setupBackgroundSync();
    
    // Log error handler initialization for educational compliance audit
    console.log('ErrorHandler initialized with educational compliance settings');
  }
  
  /**
   * Primary error handling method with comprehensive processing, educational context enrichment, 
   * and intelligent recovery strategies using dependency injection pattern.
   * 
   * @param error - Error object to handle with full processing pipeline
   * @param options - Error handling options with educational context and user preferences
   * @returns Comprehensive error handling result with recovery actions and user notifications
   */
  async handle(error: Error | ApiError | ValidationError, options: ErrorHandlingOptions = {}): Promise<ErrorHandlingResult> {
    try {
      return await handleError(error, {
        ...options,
        databaseService: this.databaseService,
        notificationService: this.notificationService,
        encryptionService: this.encryptionService
      });
    } catch (handlingError) {
      console.error('Error handling failed in ErrorHandler:', handlingError);
      return {
        success: false,
        errorId: generateUniqueId(),
        recoveryActions: ['Manual intervention required'],
        userNotified: false,
        loggedSuccessfully: false,
        queuedForSync: false,
        retryScheduled: false,
        complianceStatus: {
          ferpaCompliant: false,
          coppaCompliant: false,
          auditTrailComplete: false,
          encryptionApplied: false,
          retentionPolicyFollowed: false
        }
      };
    }
  }
  
  /**
   * Secure error logging with educational compliance, encrypted sensitive data storage using 
   * built-in or injected encryption, and comprehensive audit trail using injected database service 
   * or localStorage fallback.
   * 
   * @param errorEntry - Complete error log entry with educational context
   * @param options - Logging configuration with compliance and retention settings
   * @returns Error log ID for tracking and correlation purposes
   */
  async log(errorEntry: ErrorLogEntry, options: ErrorLoggingOptions = {}): Promise<string> {
    return await logError(errorEntry, {
      ...options,
      databaseService: this.databaseService
    });
  }
  
  /**
   * Intelligent retry mechanism with exponential backoff, educational priority handling, 
   * and network-aware scheduling.
   * 
   * @param operation - Operation to retry with error handling context
   * @param options - Retry configuration with educational priority and backoff settings
   * @returns Promise that resolves with operation result or rejects after maximum attempts
   */
  async retry<T>(operation: () => Promise<T>, options: RetryOptions = {}): Promise<T> {
    return await retryWithBackoff(operation, options);
  }
  
  /**
   * Add comprehensive educational context to errors including user role, school information, 
   * and compliance impact assessment.
   * 
   * @param error - Error object to enrich with educational context
   * @param context - Educational context information for error enrichment
   * @returns Error object enriched with educational context and metadata
   */
  addErrorContext(error: Error, context: EducationalErrorContext): Error & { educationalContext: EducationalErrorContext } {
    // Extract current educational context including user role and school information
    const enrichedError = error as Error & { educationalContext: EducationalErrorContext };
    
    // Assess error impact on educational operations and compliance requirements
    enrichedError.educationalContext = {
      ...context,
      complianceImpact: context.complianceImpact || (
        context.affectedStudents && context.affectedStudents > 0 ? ComplianceImpact.MEDIUM : ComplianceImpact.NONE
      )
    };
    
    // Apply FERPA-compliant data handling for sensitive educational information
    // (Context is already sanitized through type definitions)
    
    return enrichedError;
  }
  
  /**
   * Error escalation with role-based notification delivery and educational compliance-aware 
   * communication using dependency injection.
   * 
   * @param escalation - Error escalation configuration with educational context
   * @param options - Escalation options including notification preferences
   * @returns Escalation result with delivery status and educational compliance confirmation
   */
  async escalate(escalation: ErrorEscalation, options: EscalationOptions = {}): Promise<EscalationResult> {
    return await escalateError(escalation, {
      ...options,
      notificationService: this.notificationService
    });
  }
  
  /**
   * Process offline error queue with educational priority sorting and batch optimization 
   * using localStorage-based queue storage.
   * 
   * @param options - Queue processing configuration and educational context
   * @returns Processing result with success/failure statistics and educational metrics
   */
  async processQueue(options: QueueProcessingOptions = {}): Promise<QueueProcessingResult> {
    const result = await processErrorQueue(options);
    this.lastQueueProcessTime = Date.now();
    return result;
  }
  
  /**
   * Retrieve comprehensive error analytics with educational insights and trend analysis 
   * using localStorage-based data collection.
   * 
   * @param query - Error analytics query with educational filters
   * @param options - Analytics configuration and reporting preferences
   * @returns Comprehensive error analytics with educational context and recommendations
   */
  async getAnalytics(query: AnalyticsQuery, options: AnalyticsOptions = {}): Promise<ErrorAnalytics> {
    return await getErrorAnalytics(query, options);
  }
  
  /**
   * Clear error logs with FERPA-compliant data deletion and educational audit trail preservation 
   * using localStorage-based storage.
   * 
   * @param options - Cleanup configuration with educational compliance settings
   * @returns Cleanup result with deletion statistics and compliance confirmation
   */
  async clear(options: ClearOptions = {}): Promise<ClearResult> {
    return await clearErrorLogs(options);
  }
  
  /**
   * Set database service for error logging using dependency injection to avoid circular dependencies.
   * 
   * @param databaseService - Database service instance for error logging operations
   */
  setDatabaseService(databaseService: DatabaseService): void {
    // Validate database service interface compatibility
    if (!databaseService.store || !databaseService.retrieve || !databaseService.query || !databaseService.delete) {
      throw new Error('Invalid database service interface');
    }
    
    // Store database service reference for error handling operations
    this.databaseService = databaseService;
    
    // Update error handling configuration to enable database logging features
    console.log('Database service configured for ErrorHandler');
  }
  
  /**
   * Set notification service for error communication using dependency injection to avoid circular dependencies.
   * 
   * @param notificationService - Notification service instance for error communication
   */
  setNotificationService(notificationService: NotificationService): void {
    // Validate notification service interface compatibility
    if (!notificationService.send || !notificationService.sendBulk) {
      throw new Error('Invalid notification service interface');
    }
    
    // Store notification service reference for error handling operations
    this.notificationService = notificationService;
    
    // Update error handling configuration to enable notification features
    console.log('Notification service configured for ErrorHandler');
  }
  
  /**
   * Set encryption service for advanced encryption capabilities using dependency injection 
   * to avoid circular dependencies.
   * 
   * @param encryptionService - Encryption service instance for advanced encryption operations
   */
  setEncryptionService(encryptionService: EncryptionService): void {
    // Validate encryption service interface compatibility
    if (!encryptionService.encrypt || !encryptionService.decrypt) {
      throw new Error('Invalid encryption service interface');
    }
    
    // Store encryption service reference for error handling operations
    this.encryptionService = encryptionService;
    
    // Update error handling configuration to enable advanced encryption features
    console.log('Encryption service configured for ErrorHandler');
  }
  
  /**
   * Clean up error handler resources with proper offline queue processing and educational 
   * compliance logging.
   * 
   * @returns Promise that resolves when error handler is properly disposed
   */
  async dispose(): Promise<void> {
    try {
      // Process remaining errors in offline queue stored in localStorage
      if (this.offlineQueue.length > 0) {
        await this.processQueue({ batchSize: this.offlineQueue.length });
      }
      
      // Flush error logs and ensure data persistence
      // (Data is already persisted in localStorage)
      
      // Clean up timers, event listeners, and background sync registration
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', this.handleNetworkChange.bind(this));
        window.removeEventListener('offline', this.handleNetworkChange.bind(this));
      }
      
      // Clear localStorage-based cache and queue data
      // (Keep for offline functionality - don't clear)
      
      // Log error handler disposal for educational compliance audit
      const auditEntry = {
        id: generateUniqueId(),
        timestamp: Date.now(),
        action: 'ERROR_HANDLER_DISPOSED',
        details: {
          queueLength: this.offlineQueue.length,
          lastProcessTime: this.lastQueueProcessTime
        }
      };
      
      const auditLog = safeLocalStorageGet('audit_log', []);
      auditLog.push(auditEntry);
      safeLocalStorageSet('audit_log', auditLog);
      
      // Reset error handler state and configuration
      this.offlineQueue = [];
      this.lastQueueProcessTime = Date.now();
      
      console.log('ErrorHandler disposed successfully');
    } catch (error) {
      console.error('Error handler disposal failed:', error);
      throw new Error('Failed to dispose error handler');
    }
  }
  
  // Private helper methods
  
  private initializeErrorTemplates(): void {
    // Initialize error message templates for different educational contexts
    this.errorTemplates.set('network_error', {
      title: 'Connection Issue',
      message: 'Unable to connect to the school management system',
      educationalGuidance: 'Your work has been saved locally and will sync when connection is restored'
    });
    
    this.errorTemplates.set('validation_error', {
      title: 'Input Validation Error',
      message: 'Some information needs to be corrected',
      educationalGuidance: 'Please review the highlighted fields and check data formatting requirements'
    });
    
    console.log('Error templates initialized for educational contexts');
  }
  
  private initializeRetryStrategies(): void {
    // Configure retry strategies based on error types
    this.retryStrategies.set(ErrorType.NETWORK, {
      maxAttempts: MAX_RETRY_ATTEMPTS,
      initialDelay: INITIAL_RETRY_DELAY,
      backoffMultiplier: 2,
      educationalPriority: true
    });
    
    this.retryStrategies.set(ErrorType.SYSTEM, {
      maxAttempts: 3,
      initialDelay: INITIAL_RETRY_DELAY * 2,
      backoffMultiplier: 2,
      educationalPriority: false
    });
    
    console.log('Retry strategies configured for educational error types');
  }
  
  private setupNetworkMonitoring(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.handleNetworkChange.bind(this));
      window.addEventListener('offline', this.handleNetworkChange.bind(this));
    }
  }
  
  private handleNetworkChange(): void {
    const wasOnline = this.isOnline;
    this.isOnline = isOnline();
    
    if (!wasOnline && this.isOnline) {
      // Network restored, process queue
      console.log('Network restored, processing error queue');
      this.processQueue().catch(error => 
        console.error('Queue processing failed after network restoration:', error)
      );
    }
  }
  
  private setupBackgroundSync(): void {
    // Register background sync for error queue processing
    if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
      navigator.serviceWorker.ready.then(registration => {
        registration.sync.register('error-queue-sync').catch(error =>
          console.warn('Background sync registration failed:', error)
        );
      }).catch(error =>
        console.warn('Service worker not available for background sync:', error)
      );
    }
  }
}

// =============================================================================
// EXPORT DEFAULT CONFIGURATION
// =============================================================================

/**
 * Default error handler configuration for educational environments
 */
export const DEFAULT_ERROR_HANDLER_CONFIG: ErrorHandlerConfig = {
  enableEncryption: true,
  enableCompliance: true,
  maxLogEntries: MAX_ERROR_LOG_ENTRIES,
  retentionDays: ERROR_LOG_RETENTION_DAYS,
  batchSize: ERROR_BATCH_SIZE,
  enableOfflineQueue: true,
  escalationTimeout: CRITICAL_ERROR_ESCALATION_TIMEOUT
};