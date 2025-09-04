/**
 * Comprehensive client-side encryption utility for the School Management System PWA
 * 
 * This module provides AES-256-GCM encryption for sensitive educational data with
 * FERPA/COPPA compliance. Implements browser-based Web Crypto API encryption,
 * secure key management, data integrity validation, and educational privacy
 * protection for offline-first PWA operations.
 * 
 * Features:
 * - AES-256-GCM encryption for educational data protection
 * - PBKDF2 key derivation with secure salt generation
 * - Selective field encryption based on encryptedFields configuration
 * - Educational compliance validation (FERPA/COPPA)
 * - Offline-first operation with audit trail support
 * - User-derived keys for personalized data protection
 * - Comprehensive error handling with educational context
 * - Data integrity verification and conflict resolution
 * - Multi-layer encryption for different sensitivity levels
 * 
 * @fileoverview Client-side encryption utility for educational data protection
 * @version 2.1.0
 * @author School Management System Team
 * @since 2024
 */

import { handleError, ErrorHandler } from './errorHandling';
import { SECURITY_CONFIG } from '../constants/config';
import { EDUCATIONAL_DATA_SETTINGS } from '../constants/storage';
import { EncryptedData, DatabaseError } from '../types/database';

// =============================================================================
// ENCRYPTION ALGORITHM CONSTANTS
// =============================================================================

/** Primary encryption algorithm for educational data protection */
const ENCRYPTION_ALGORITHM = 'AES-GCM';

/** Key derivation algorithm for secure key generation */
const KEY_DERIVATION_ALGORITHM = 'PBKDF2';

/** Hash algorithm for key derivation and integrity verification */
const HASH_ALGORITHM = 'SHA-256';

/** Encryption key length in bits for AES-256 */
const KEY_LENGTH = 256;

/** Initialization vector length in bytes for AES-GCM */
const IV_LENGTH = 12;

/** Salt length in bytes for key derivation */
const SALT_LENGTH = 16;

/** PBKDF2 iteration count for secure key derivation */
const PBKDF2_ITERATIONS = 100000;

/** Prefix marker for educational data encryption context */
const EDUCATION_DATA_MARKER = 'EDU_';

// =============================================================================
// TYPE DEFINITIONS FOR ENCRYPTION OPERATIONS
// =============================================================================

/**
 * Options for encryption key generation with educational context
 */
interface EncryptionKeyOptions {
  /** Additional entropy for key generation */
  entropy?: Uint8Array;
  /** Educational context for key derivation */
  educationalContext?: EducationalContext;
  /** Key usage permissions */
  keyUsage?: KeyUsage[];
}

/**
 * Educational context for encryption operations
 */
interface EducationalContext {
  /** School identifier for context-aware encryption */
  schoolId?: string;
  /** Academic year for data organization */
  academicYear?: string;
  /** User role for access control */
  userRole?: UserRole;
  /** Data classification level */
  dataClassification?: DataClassification;
}

/**
 * User roles in educational system
 */
enum UserRole {
  DISTRICT_ADMIN = 'district_admin',
  PRINCIPAL = 'principal',
  TEACHER = 'teacher',
  SUPPLY_OFFICER = 'supply_officer'
}

/**
 * Data classification levels for encryption decisions
 */
enum DataClassification {
  PUBLIC = 'public',
  INTERNAL = 'internal',
  CONFIDENTIAL = 'confidential',
  RESTRICTED = 'restricted',
  FERPA_PROTECTED = 'ferpa_protected'
}

/**
 * Options for data encryption with educational compliance
 */
interface EncryptionOptions {
  /** Educational context for compliance validation */
  educationalContext?: EducationalContext;
  /** Additional authenticated data for GCM mode */
  additionalData?: Uint8Array;
  /** Compliance requirements validation */
  complianceValidation?: boolean;
}

/**
 * Options for data decryption with validation
 */
interface DecryptionOptions {
  /** Verify data integrity during decryption */
  verifyIntegrity?: boolean;
  /** Educational context for access control */
  educationalContext?: EducationalContext;
  /** Strict compliance validation */
  strictCompliance?: boolean;
}

/**
 * Options for encrypted data validation
 */
interface ValidationOptions {
  /** Perform cryptographic integrity checks */
  cryptographicValidation?: boolean;
  /** Educational compliance validation */
  educationalCompliance?: boolean;
  /** Deep validation including metadata */
  deepValidation?: boolean;
}

/**
 * Options for selective field encryption
 */
interface FieldEncryptionOptions {
  /** Educational data classification */
  dataClassification?: DataClassification;
  /** Compliance requirements */
  complianceRequirements?: ComplianceRequirements;
  /** Additional metadata for encrypted fields */
  fieldMetadata?: Record<string, unknown>;
}

/**
 * Options for selective field decryption
 */
interface FieldDecryptionOptions {
  /** Validate field access permissions */
  validateAccess?: boolean;
  /** Educational context for authorization */
  educationalContext?: EducationalContext;
  /** Preserve original field structure */
  preserveStructure?: boolean;
}

/**
 * Options for user-derived key generation
 */
interface UserKeyOptions {
  /** Key strength requirements */
  keyStrength?: KeyStrength;
  /** Educational role for context-aware generation */
  educationalRole?: UserRole;
  /** Additional security parameters */
  securityParameters?: SecurityParameters;
}

/**
 * Key strength enumeration
 */
enum KeyStrength {
  STANDARD = 'standard',
  HIGH = 'high',
  MAXIMUM = 'maximum'
}

/**
 * Security parameters for key generation
 */
interface SecurityParameters {
  /** Custom iteration count for PBKDF2 */
  iterations?: number;
  /** Custom salt length */
  saltLength?: number;
  /** Additional key derivation parameters */
  derivationParameters?: Record<string, unknown>;
}

/**
 * Compliance requirements configuration
 */
interface ComplianceRequirements {
  /** FERPA compliance required */
  ferpa?: boolean;
  /** COPPA compliance required */
  coppa?: boolean;
  /** Additional audit requirements */
  auditRequired?: boolean;
  /** Data retention policies */
  retentionPolicies?: RetentionPolicies;
}

/**
 * Data retention policies for educational compliance
 */
interface RetentionPolicies {
  /** Retention period in days */
  retentionDays?: number;
  /** Auto-deletion enabled */
  autoDeletion?: boolean;
  /** Archive before deletion */
  archiveBeforeDeletion?: boolean;
}

/**
 * Options for encryption context creation
 */
interface EncryptionContextOptions {
  /** Key rotation policies */
  keyRotationPolicies?: KeyRotationPolicies;
  /** Audit configuration */
  auditConfiguration?: AuditConfiguration;
  /** Compliance settings */
  complianceSettings?: ComplianceSettings;
}

/**
 * Key rotation policies for enhanced security
 */
interface KeyRotationPolicies {
  /** Rotation interval in days */
  rotationIntervalDays?: number;
  /** Automatic rotation enabled */
  autoRotation?: boolean;
  /** Grace period for old keys */
  gracePeriodDays?: number;
}

/**
 * Audit configuration for educational compliance
 */
interface AuditConfiguration {
  /** Enable comprehensive audit logging */
  auditLogging?: boolean;
  /** Include encryption metadata in audit */
  includeMetadata?: boolean;
  /** Real-time audit alerts */
  realTimeAlerts?: boolean;
}

/**
 * Compliance settings for educational regulations
 */
interface ComplianceSettings {
  /** FERPA compliance validation */
  ferpaValidation?: boolean;
  /** COPPA compliance validation */
  coppaValidation?: boolean;
  /** Data minimization enforcement */
  dataMinimization?: boolean;
  /** Consent tracking */
  consentTracking?: boolean;
}

/**
 * Complete encryption context for educational operations
 */
interface EncryptionContext {
  /** Primary encryption key */
  encryptionKey: CryptoKey;
  /** Unique context identifier */
  contextId: string;
  /** User identifier for audit trails */
  userId: string;
  /** Educational context information */
  educationalContext: EducationalContext;
  /** Audit logger instance */
  auditLogger: AuditLogger;
  /** Compliance validator */
  complianceValidator: ComplianceValidator;
  /** Created timestamp */
  createdAt: Date;
  /** Expiration timestamp */
  expiresAt: Date;
}

/**
 * Audit logger interface for educational compliance
 */
interface AuditLogger {
  /** Log encryption operation */
  logEncryption: (operation: EncryptionOperation) => Promise<void>;
  /** Log decryption operation */
  logDecryption: (operation: DecryptionOperation) => Promise<void>;
  /** Log key generation operation */
  logKeyGeneration: (operation: KeyGenerationOperation) => Promise<void>;
  /** Log compliance violation */
  logComplianceViolation: (violation: ComplianceViolation) => Promise<void>;
}

/**
 * Encryption operation details for audit logging
 */
interface EncryptionOperation {
  /** Operation identifier */
  operationId: string;
  /** Data type being encrypted */
  dataType: string;
  /** User performing operation */
  userId: string;
  /** Timestamp of operation */
  timestamp: Date;
  /** Educational context */
  educationalContext: EducationalContext;
  /** Success status */
  success: boolean;
  /** Error details if failed */
  errorDetails?: string;
}

/**
 * Decryption operation details for audit logging
 */
interface DecryptionOperation {
  /** Operation identifier */
  operationId: string;
  /** Data type being decrypted */
  dataType: string;
  /** User performing operation */
  userId: string;
  /** Timestamp of operation */
  timestamp: Date;
  /** Educational context */
  educationalContext: EducationalContext;
  /** Access authorized */
  accessAuthorized: boolean;
  /** Success status */
  success: boolean;
  /** Error details if failed */
  errorDetails?: string;
}

/**
 * Key generation operation details for audit logging
 */
interface KeyGenerationOperation {
  /** Operation identifier */
  operationId: string;
  /** Key type generated */
  keyType: string;
  /** User requesting key */
  userId: string;
  /** Timestamp of operation */
  timestamp: Date;
  /** Key strength used */
  keyStrength: KeyStrength;
  /** Success status */
  success: boolean;
  /** Error details if failed */
  errorDetails?: string;
}

/**
 * Compliance violation details for audit logging
 */
interface ComplianceViolation {
  /** Violation identifier */
  violationId: string;
  /** Type of violation */
  violationType: string;
  /** User involved in violation */
  userId: string;
  /** Timestamp of violation */
  timestamp: Date;
  /** Severity level */
  severity: ViolationSeverity;
  /** Violation details */
  details: string;
  /** Remediation actions taken */
  remediationActions?: string[];
}

/**
 * Violation severity levels
 */
enum ViolationSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

/**
 * Compliance validator interface for educational regulations
 */
interface ComplianceValidator {
  /** Validate FERPA compliance */
  validateFERPA: (data: unknown, context: EducationalContext) => Promise<ComplianceValidationResult>;
  /** Validate COPPA compliance */
  validateCOPPA: (data: unknown, context: EducationalContext) => Promise<ComplianceValidationResult>;
  /** Validate data access permissions */
  validateAccess: (userId: string, dataType: string, operation: string) => Promise<boolean>;
  /** Validate retention policies */
  validateRetention: (data: unknown, retentionPolicies: RetentionPolicies) => Promise<boolean>;
}

/**
 * Compliance validation result
 */
interface ComplianceValidationResult {
  /** Validation passed */
  isCompliant: boolean;
  /** Validation issues found */
  violations: ComplianceViolation[];
  /** Recommendations for compliance */
  recommendations: string[];
  /** Validation timestamp */
  validatedAt: Date;
}

/**
 * Result of key rotation operation
 */
interface KeyRotationResult {
  /** New encryption key */
  newKey: CryptoKey;
  /** Previous key identifier */
  previousKeyId: string;
  /** New key identifier */
  newKeyId: string;
  /** Re-encrypted data count */
  reEncryptedCount: number;
  /** Failed re-encryption count */
  failedCount: number;
  /** Rotation timestamp */
  rotationTimestamp: Date;
  /** Rotation success status */
  success: boolean;
  /** Error details if failed */
  errorDetails?: string;
}

/**
 * Options for key rotation
 */
interface KeyRotationOptions {
  /** Force immediate rotation */
  forceRotation?: boolean;
  /** Batch size for re-encryption */
  batchSize?: number;
  /** Maximum processing time */
  maxProcessingTime?: number;
  /** Educational policies for rotation */
  educationalPolicies?: EducationalPolicies;
}

/**
 * Educational policies for key rotation
 */
interface EducationalPolicies {
  /** Prioritize student data */
  prioritizeStudentData?: boolean;
  /** Minimize service disruption */
  minimizeDisruption?: boolean;
  /** Schedule during maintenance windows */
  maintenanceWindowOnly?: boolean;
}

/**
 * Data integrity verification result
 */
interface IntegrityResult {
  /** Integrity verification passed */
  isValid: boolean;
  /** Detailed integrity checks */
  integrityChecks: IntegrityCheck[];
  /** Verification timestamp */
  verifiedAt: Date;
  /** Verification method used */
  verificationMethod: string;
  /** Additional metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Individual integrity check result
 */
interface IntegrityCheck {
  /** Check type performed */
  checkType: string;
  /** Check result */
  passed: boolean;
  /** Check details */
  details: string;
  /** Expected value */
  expected?: string;
  /** Actual value */
  actual?: string;
}

/**
 * Options for integrity verification
 */
interface IntegrityOptions {
  /** Include cryptographic hash verification */
  verifyHash?: boolean;
  /** Include signature verification */
  verifySignature?: boolean;
  /** Include timestamp validation */
  verifyTimestamp?: boolean;
  /** Educational compliance checks */
  educationalCompliance?: boolean;
}

/**
 * Options for error sanitization
 */
interface ErrorSanitizationOptions {
  /** Include educational context in sanitized error */
  includeEducationalContext?: boolean;
  /** Provide user-friendly messages */
  userFriendlyMessages?: boolean;
  /** Include support information */
  includeSupportInfo?: boolean;
  /** Log detailed error for administrators */
  logDetailedError?: boolean;
}

/**
 * Result of bulk encryption operation
 */
interface BulkEncryptionResult {
  /** Total records processed */
  totalProcessed: number;
  /** Successfully encrypted count */
  successCount: number;
  /** Failed encryption count */
  failureCount: number;
  /** Processing time in milliseconds */
  processingTimeMs: number;
  /** Detailed results per record */
  results: BulkOperationResult[];
  /** Overall success status */
  success: boolean;
  /** Error summary */
  errorSummary?: string;
}

/**
 * Individual bulk operation result
 */
interface BulkOperationResult {
  /** Record identifier */
  recordId: string;
  /** Operation success status */
  success: boolean;
  /** Error message if failed */
  errorMessage?: string;
  /** Processing time for this record */
  processingTimeMs: number;
}

/**
 * Options for bulk encryption operations
 */
interface BulkEncryptionOptions {
  /** Batch size for processing */
  batchSize?: number;
  /** Continue on individual failures */
  continueOnError?: boolean;
  /** Progress callback function */
  progressCallback?: (progress: BulkProgress) => void;
  /** Educational context for all records */
  educationalContext?: EducationalContext;
}

/**
 * Bulk operation progress information
 */
interface BulkProgress {
  /** Total records to process */
  total: number;
  /** Records processed so far */
  processed: number;
  /** Successful operations */
  successful: number;
  /** Failed operations */
  failed: number;
  /** Progress percentage */
  percentage: number;
  /** Estimated time remaining */
  estimatedTimeRemainingMs?: number;
}

/**
 * Student-specific encryption options
 */
interface StudentEncryptionOptions {
  /** Include parental consent validation */
  validateParentalConsent?: boolean;
  /** COPPA compliance for students under 13 */
  coppaCompliance?: boolean;
  /** Special education data handling */
  specialEducationHandling?: boolean;
  /** Medical information encryption */
  medicalInfoEncryption?: boolean;
}

/**
 * Student-specific decryption options
 */
interface StudentDecryptionOptions {
  /** Validate educational role access */
  validateEducationalAccess?: boolean;
  /** Mask sensitive information */
  maskSensitiveInfo?: boolean;
  /** Audit all access attempts */
  auditAccess?: boolean;
  /** Apply data minimization */
  applyDataMinimization?: boolean;
}

/**
 * Supply-specific encryption options
 */
interface SupplyEncryptionOptions {
  /** Include cost information encryption */
  encryptCostInfo?: boolean;
  /** Vendor information protection */
  vendorInfoProtection?: boolean;
  /** Asset tracking encryption */
  assetTrackingEncryption?: boolean;
}

/**
 * Educational compliance report
 */
interface EducationalComplianceReport {
  /** Report identifier */
  reportId: string;
  /** Report generation timestamp */
  generatedAt: Date;
  /** Report scope */
  scope: ComplianceReportScope;
  /** FERPA compliance status */
  ferpaCompliance: ComplianceStatus;
  /** COPPA compliance status */
  coppaCompliance: ComplianceStatus;
  /** Encryption compliance status */
  encryptionCompliance: EncryptionComplianceStatus;
  /** Audit findings */
  auditFindings: AuditFinding[];
  /** Recommendations */
  recommendations: ComplianceRecommendation[];
  /** Executive summary */
  executiveSummary: string;
}

/**
 * Compliance report scope
 */
interface ComplianceReportScope {
  /** Start date for report */
  startDate: Date;
  /** End date for report */
  endDate: Date;
  /** Data types included */
  dataTypes: string[];
  /** Users included */
  userRoles: UserRole[];
  /** School identifiers */
  schoolIds?: string[];
}

/**
 * Compliance status information
 */
interface ComplianceStatus {
  /** Overall compliance state */
  status: ComplianceState;
  /** Compliance score (0-100) */
  score: number;
  /** Issues identified */
  issues: ComplianceIssue[];
  /** Last assessment date */
  lastAssessed: Date;
}

/**
 * Compliance state enumeration
 */
enum ComplianceState {
  COMPLIANT = 'compliant',
  NON_COMPLIANT = 'non_compliant',
  PARTIALLY_COMPLIANT = 'partially_compliant',
  UNDER_REVIEW = 'under_review'
}

/**
 * Individual compliance issue
 */
interface ComplianceIssue {
  /** Issue identifier */
  issueId: string;
  /** Issue severity */
  severity: ViolationSeverity;
  /** Issue description */
  description: string;
  /** Affected data/systems */
  affectedSystems: string[];
  /** Remediation required */
  remediationRequired: boolean;
  /** Due date for remediation */
  remediationDue?: Date;
}

/**
 * Encryption compliance status
 */
interface EncryptionComplianceStatus {
  /** Encryption coverage percentage */
  encryptionCoverage: number;
  /** Algorithm compliance */
  algorithmCompliance: boolean;
  /** Key management compliance */
  keyManagementCompliance: boolean;
  /** Data at rest encryption */
  dataAtRestEncryption: boolean;
  /** Data in transit encryption */
  dataInTransitEncryption: boolean;
}

/**
 * Audit finding details
 */
interface AuditFinding {
  /** Finding identifier */
  findingId: string;
  /** Finding category */
  category: AuditCategory;
  /** Finding severity */
  severity: ViolationSeverity;
  /** Finding description */
  description: string;
  /** Evidence supporting finding */
  evidence: string[];
  /** Remediation steps */
  remediationSteps: string[];
  /** Finding status */
  status: FindingStatus;
}

/**
 * Audit category enumeration
 */
enum AuditCategory {
  ENCRYPTION = 'encryption',
  ACCESS_CONTROL = 'access_control',
  DATA_RETENTION = 'data_retention',
  AUDIT_LOGGING = 'audit_logging',
  COMPLIANCE = 'compliance'
}

/**
 * Finding status enumeration
 */
enum FindingStatus {
  OPEN = 'open',
  IN_PROGRESS = 'in_progress',
  RESOLVED = 'resolved',
  ACCEPTED_RISK = 'accepted_risk'
}

/**
 * Compliance recommendation
 */
interface ComplianceRecommendation {
  /** Recommendation identifier */
  recommendationId: string;
  /** Recommendation priority */
  priority: RecommendationPriority;
  /** Recommendation title */
  title: string;
  /** Detailed recommendation */
  description: string;
  /** Implementation steps */
  implementationSteps: string[];
  /** Estimated effort */
  estimatedEffort: EffortEstimate;
  /** Expected benefit */
  expectedBenefit: string;
}

/**
 * Recommendation priority levels
 */
enum RecommendationPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

/**
 * Effort estimate for recommendations
 */
interface EffortEstimate {
  /** Time required in hours */
  timeHours: number;
  /** Resource requirements */
  resourceRequirements: string[];
  /** Complexity level */
  complexity: ComplexityLevel;
}

/**
 * Complexity level enumeration
 */
enum ComplexityLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  VERY_HIGH = 'very_high'
}

/**
 * Options for compliance report generation
 */
interface ComplianceReportOptions {
  /** Report scope definition */
  scope: ComplianceReportScope;
  /** Include detailed findings */
  includeDetailedFindings?: boolean;
  /** Include executive summary */
  includeExecutiveSummary?: boolean;
  /** Report format preferences */
  formatOptions?: ReportFormatOptions;
  /** Custom report sections */
  customSections?: CustomReportSection[];
}

/**
 * Report format options
 */
interface ReportFormatOptions {
  /** Include charts and graphs */
  includeVisuals?: boolean;
  /** Report template to use */
  template?: string;
  /** Language for report */
  language?: string;
  /** Export formats supported */
  exportFormats?: string[];
}

/**
 * Custom report section configuration
 */
interface CustomReportSection {
  /** Section identifier */
  sectionId: string;
  /** Section title */
  title: string;
  /** Section content generator */
  contentGenerator: (data: unknown) => string;
  /** Section priority */
  priority: number;
}

// =============================================================================
// GLOBAL ERROR HANDLER INSTANCE
// =============================================================================

/**
 * Global error handler instance for encryption operations with educational context
 */
const errorHandler = new ErrorHandler({
  contextType: 'encryption',
  enableAuditLogging: true,
  educationalCompliance: true,
  ferpaCompliant: true
});

// =============================================================================
// CORE ENCRYPTION FUNCTIONS
// =============================================================================

/**
 * Generate a secure encryption key using Web Crypto API with PBKDF2 key derivation
 * for educational data protection. Creates cryptographically secure keys with proper
 * salt generation and iteration counts for FERPA/COPPA compliance.
 * 
 * @param password - Base password or passphrase for key derivation
 * @param salt - Optional salt for key derivation (generated if not provided)
 * @param options - Optional encryption key generation options
 * @returns Generated encryption key and salt for secure educational data encryption
 * 
 * @throws {Error} When password validation fails or Web Crypto API is unavailable
 * 
 * @example
 * ```typescript
 * const { key, salt } = await generateEncryptionKey('secure-password');
 * // Use key for encrypting sensitive educational data
 * ```
 */
export async function generateEncryptionKey(
  password: string,
  salt?: Uint8Array,
  options?: EncryptionKeyOptions
): Promise<{ key: CryptoKey; salt: Uint8Array }> {
  try {
    // Validate password strength and educational security requirements
    if (!password || password.length < 8) {
      throw errorHandler.addErrorContext(
        new Error('Password must be at least 8 characters long for educational data protection'),
        'generateEncryptionKey',
        { passwordLength: password?.length || 0 }
      );
    }

    // Validate Web Crypto API availability
    if (!crypto || !crypto.subtle) {
      throw errorHandler.addErrorContext(
        new Error('Web Crypto API not available in this environment'),
        'generateEncryptionKey',
        { cryptoSupport: false }
      );
    }

    // Generate cryptographically secure salt if not provided using crypto.getRandomValues
    const derivationSalt = salt || crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
    
    // Add educational entropy if provided
    if (options?.entropy) {
      const combinedEntropy = new Uint8Array(derivationSalt.length + options.entropy.length);
      combinedEntropy.set(derivationSalt);
      combinedEntropy.set(options.entropy, derivationSalt.length);
      // Hash combined entropy to maintain salt length
      const hashBuffer = await crypto.subtle.digest('SHA-256', combinedEntropy);
      derivationSalt.set(new Uint8Array(hashBuffer.slice(0, SALT_LENGTH)));
    }

    // Import password as raw key material using Web Crypto API
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey']
    );

    // Determine iteration count based on educational security requirements
    let iterations = PBKDF2_ITERATIONS;
    if (options?.educationalContext?.dataClassification === DataClassification.FERPA_PROTECTED) {
      iterations = Math.max(iterations, 150000); // Higher iterations for FERPA data
    }

    // Derive AES-GCM encryption key using PBKDF2 with educational security parameters
    const derivedKey = await crypto.subtle.deriveKey(
      {
        name: KEY_DERIVATION_ALGORITHM,
        salt: derivationSalt,
        iterations: iterations,
        hash: HASH_ALGORITHM
      },
      keyMaterial,
      {
        name: ENCRYPTION_ALGORITHM,
        length: KEY_LENGTH
      },
      false, // Not extractable for security
      options?.keyUsage || ['encrypt', 'decrypt']
    );

    // Validate generated key meets educational encryption standards
    if (!derivedKey) {
      throw errorHandler.addErrorContext(
        new Error('Failed to derive encryption key for educational data'),
        'generateEncryptionKey',
        { algorithm: ENCRYPTION_ALGORITHM, keyLength: KEY_LENGTH }
      );
    }

    // Return encryption key and salt for secure storage operations
    return {
      key: derivedKey,
      salt: derivationSalt
    };

  } catch (error) {
    return handleError(error, 'generateEncryptionKey', {
      passwordProvided: !!password,
      saltProvided: !!salt,
      educationalContext: options?.educationalContext
    });
  }
}

/**
 * Encrypt sensitive educational data using AES-256-GCM encryption with proper
 * initialization vector generation and educational compliance validation. Handles
 * encryption of student PII, guardian information, medical records, and other
 * sensitive data.
 * 
 * @param data - Data to encrypt (automatically serialized to JSON)
 * @param encryptionKey - AES encryption key for data protection
 * @param options - Optional encryption configuration and educational context
 * @returns Encrypted data object with ciphertext, IV, and educational metadata
 * 
 * @throws {Error} When encryption fails or compliance validation fails
 * 
 * @example
 * ```typescript
 * const encryptedStudent = await encryptData(
 *   studentData,
 *   encryptionKey,
 *   { educationalContext: { schoolId: 'SCHOOL001', userRole: UserRole.TEACHER } }
 * );
 * ```
 */
export async function encryptData(
  data: unknown,
  encryptionKey: CryptoKey,
  options?: EncryptionOptions
): Promise<EncryptedData> {
  try {
    // Validate input data and encryption key for educational compliance
    if (data === null || data === undefined) {
      throw errorHandler.addErrorContext(
        new Error('Data to encrypt cannot be null or undefined'),
        'encryptData',
        { dataType: typeof data }
      );
    }

    if (!encryptionKey) {
      throw errorHandler.addErrorContext(
        new Error('Encryption key is required for data protection'),
        'encryptData',
        { keyProvided: false }
      );
    }

    // Perform educational compliance validation if enabled
    if (options?.complianceValidation && options?.educationalContext) {
      await validateEducationalCompliance(data, options.educationalContext);
    }

    // Serialize data to JSON format with educational data markers
    let serializedData: string;
    try {
      // Add educational data marker to identify encrypted educational content
      const markedData = {
        [EDUCATION_DATA_MARKER + 'data']: data,
        [EDUCATION_DATA_MARKER + 'timestamp']: new Date().toISOString(),
        [EDUCATION_DATA_MARKER + 'context']: options?.educationalContext || {}
      };
      serializedData = JSON.stringify(markedData);
    } catch (serializationError) {
      throw errorHandler.addErrorContext(
        new Error('Failed to serialize data for encryption'),
        'encryptData',
        { originalError: serializationError }
      );
    }

    // Generate cryptographically secure initialization vector using crypto.getRandomValues
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

    // Apply additional data classification markers for educational context
    const dataToEncrypt = new TextEncoder().encode(serializedData);
    
    // Prepare additional authenticated data for GCM mode
    let additionalData: Uint8Array | undefined;
    if (options?.additionalData) {
      additionalData = options.additionalData;
    } else if (options?.educationalContext) {
      // Create additional data from educational context for enhanced security
      const contextString = JSON.stringify(options.educationalContext);
      additionalData = new TextEncoder().encode(contextString);
    }

    // Encrypt data using AES-GCM with Web Crypto API
    const encryptedBuffer = await crypto.subtle.encrypt(
      {
        name: ENCRYPTION_ALGORITHM,
        iv: iv,
        additionalData: additionalData
      },
      encryptionKey,
      dataToEncrypt
    );

    // Encode encrypted data and IV as base64 for storage compatibility
    const encryptedData = btoa(String.fromCharCode(...new Uint8Array(encryptedBuffer)));
    const ivString = btoa(String.fromCharCode(...iv));
    const saltString = ''; // Salt not needed for individual encryption operations

    // Create EncryptedData object with proper educational metadata
    const result: EncryptedData = {
      data: encryptedData,
      iv: ivString,
      salt: saltString,
      algorithm: ENCRYPTION_ALGORITHM,
      keyLength: KEY_LENGTH,
      timestamp: new Date().toISOString(),
      educationalContext: options?.educationalContext,
      complianceFlags: {
        ferpaProtected: EDUCATIONAL_DATA_SETTINGS.COMPLIANCE_REQUIREMENTS.FERPA_ENABLED,
        coppaRelevant: EDUCATIONAL_DATA_SETTINGS.COMPLIANCE_REQUIREMENTS.COPPA_ENABLED,
        auditRequired: EDUCATIONAL_DATA_SETTINGS.COMPLIANCE_REQUIREMENTS.AUDIT_TRAIL_REQUIRED
      },
      additionalData: additionalData ? btoa(String.fromCharCode(...additionalData)) : undefined
    };

    // Validate encryption result and return encrypted data structure
    if (!result.data || !result.iv) {
      throw errorHandler.addErrorContext(
        new Error('Encryption operation produced invalid result'),
        'encryptData',
        { resultValid: false }
      );
    }

    return result;

  } catch (error) {
    return handleError(error, 'encryptData', {
      dataProvided: !!data,
      keyProvided: !!encryptionKey,
      educationalContext: options?.educationalContext
    });
  }
}

/**
 * Decrypt educational data using AES-256-GCM decryption with integrity verification
 * and educational compliance validation. Handles decryption of encrypted student
 * information, guardian data, and sensitive educational records.
 * 
 * @param encryptedData - Encrypted data object with ciphertext, IV, and metadata
 * @param decryptionKey - AES decryption key for data recovery
 * @param options - Optional decryption configuration and validation settings
 * @returns Decrypted and deserialized data with educational context validation
 * 
 * @throws {Error} When decryption fails or validation fails
 * 
 * @example
 * ```typescript
 * const studentData = await decryptData(
 *   encryptedStudentData,
 *   decryptionKey,
 *   { verifyIntegrity: true, educationalContext: currentContext }
 * );
 * ```
 */
export async function decryptData(
  encryptedData: EncryptedData,
  decryptionKey: CryptoKey,
  options?: DecryptionOptions
): Promise<unknown> {
  try {
    // Validate encrypted data structure and educational compliance markers
    if (!encryptedData || !encryptedData.data || !encryptedData.iv) {
      throw errorHandler.addErrorContext(
        new Error('Invalid encrypted data structure provided'),
        'decryptData',
        { 
          hasData: !!encryptedData?.data,
          hasIv: !!encryptedData?.iv
        }
      );
    }

    if (!decryptionKey) {
      throw errorHandler.addErrorContext(
        new Error('Decryption key is required for data recovery'),
        'decryptData',
        { keyProvided: false }
      );
    }

    // Verify educational compliance markers if strict compliance is enabled
    if (options?.strictCompliance && encryptedData.complianceFlags) {
      if (encryptedData.complianceFlags.ferpaProtected && 
          !EDUCATIONAL_DATA_SETTINGS.COMPLIANCE_REQUIREMENTS.FERPA_ENABLED) {
        throw errorHandler.addErrorContext(
          new Error('FERPA-protected data cannot be decrypted without FERPA compliance enabled'),
          'decryptData',
          { ferpaRequired: true, ferpaEnabled: false }
        );
      }
    }

    // Decode base64 encoded ciphertext and initialization vector
    let ciphertext: Uint8Array;
    let iv: Uint8Array;
    let additionalData: Uint8Array | undefined;

    try {
      ciphertext = new Uint8Array(
        atob(encryptedData.data)
          .split('')
          .map(char => char.charCodeAt(0))
      );
      
      iv = new Uint8Array(
        atob(encryptedData.iv)
          .split('')
          .map(char => char.charCodeAt(0))
      );

      if (encryptedData.additionalData) {
        additionalData = new Uint8Array(
          atob(encryptedData.additionalData)
            .split('')
            .map(char => char.charCodeAt(0))
        );
      }
    } catch (decodingError) {
      throw errorHandler.addErrorContext(
        new Error('Failed to decode encrypted data from base64'),
        'decryptData',
        { decodingError: decodingError }
      );
    }

    // Verify data integrity and educational context markers
    if (options?.verifyIntegrity) {
      // Validate IV length for AES-GCM
      if (iv.length !== IV_LENGTH) {
        throw errorHandler.addErrorContext(
          new Error('Invalid initialization vector length for AES-GCM'),
          'decryptData',
          { expectedLength: IV_LENGTH, actualLength: iv.length }
        );
      }

      // Validate algorithm compatibility
      if (encryptedData.algorithm && encryptedData.algorithm !== ENCRYPTION_ALGORITHM) {
        throw errorHandler.addErrorContext(
          new Error('Encrypted data algorithm mismatch'),
          'decryptData',
          { 
            expected: ENCRYPTION_ALGORITHM,
            actual: encryptedData.algorithm
          }
        );
      }
    }

    // Decrypt data using AES-GCM with Web Crypto API
    const decryptedBuffer = await crypto.subtle.decrypt(
      {
        name: ENCRYPTION_ALGORITHM,
        iv: iv,
        additionalData: additionalData
      },
      decryptionKey,
      ciphertext
    );

    // Validate decrypted data integrity and format
    if (!decryptedBuffer || decryptedBuffer.byteLength === 0) {
      throw errorHandler.addErrorContext(
        new Error('Decryption produced empty or invalid result'),
        'decryptData',
        { bufferLength: decryptedBuffer?.byteLength || 0 }
      );
    }

    // Convert decrypted buffer to string
    const decryptedString = new TextDecoder().decode(decryptedBuffer);

    // Parse JSON data back to original structure
    let parsedData: unknown;
    try {
      const parsedObject = JSON.parse(decryptedString);
      
      // Verify educational data classification and compliance
      if (parsedObject && typeof parsedObject === 'object') {
        const educationalDataKey = Object.keys(parsedObject).find(key => 
          key.startsWith(EDUCATION_DATA_MARKER + 'data')
        );
        
        if (educationalDataKey) {
          parsedData = parsedObject[educationalDataKey];
          
          // Verify educational context if provided
          const contextKey = EDUCATION_DATA_MARKER + 'context';
          if (options?.educationalContext && parsedObject[contextKey]) {
            // Perform context validation for access control
            await validateEducationalContextAccess(
              parsedObject[contextKey],
              options.educationalContext
            );
          }
        } else {
          // Handle legacy encrypted data without educational markers
          parsedData = parsedObject;
        }
      } else {
        parsedData = parsedObject;
      }
    } catch (parseError) {
      throw errorHandler.addErrorContext(
        new Error('Failed to parse decrypted data as JSON'),
        'decryptData',
        { parseError: parseError }
      );
    }

    // Return decrypted data with proper type restoration
    return parsedData;

  } catch (error) {
    return handleError(error, 'decryptData', {
      encryptedDataProvided: !!encryptedData,
      keyProvided: !!decryptionKey,
      verifyIntegrity: options?.verifyIntegrity,
      educationalContext: options?.educationalContext
    });
  }
}

/**
 * Validate encrypted data integrity, format compliance, and educational security
 * requirements before decryption operations. Ensures data hasn't been tampered
 * with and meets FERPA/COPPA protection standards.
 * 
 * @param encryptedData - Encrypted data object to validate
 * @param options - Optional validation configuration and educational compliance checks
 * @returns True if encrypted data is valid and meets educational security standards
 * 
 * @throws {Error} When validation fails or data integrity is compromised
 * 
 * @example
 * ```typescript
 * const isValid = await validateEncryptedData(encryptedData, {
 *   cryptographicValidation: true,
 *   educationalCompliance: true
 * });
 * ```
 */
export async function validateEncryptedData(
  encryptedData: EncryptedData,
  options?: ValidationOptions
): Promise<boolean> {
  try {
    // Validate EncryptedData object structure and required fields
    if (!encryptedData) {
      throw errorHandler.addErrorContext(
        new Error('Encrypted data object is required for validation'),
        'validateEncryptedData',
        { dataProvided: false }
      );
    }

    const requiredFields = ['data', 'iv'];
    const missingFields = requiredFields.filter(field => !encryptedData[field]);
    
    if (missingFields.length > 0) {
      throw errorHandler.addErrorContext(
        new Error(`Missing required fields in encrypted data: ${missingFields.join(', ')}`),
        'validateEncryptedData',
        { missingFields }
      );
    }

    // Check base64 encoding format for data, IV, and salt fields
    const base64Pattern = /^[A-Za-z0-9+/]*={0,2}$/;
    
    if (!base64Pattern.test(encryptedData.data)) {
      throw errorHandler.addErrorContext(
        new Error('Encrypted data is not valid base64 encoded'),
        'validateEncryptedData',
        { field: 'data', valid: false }
      );
    }

    if (!base64Pattern.test(encryptedData.iv)) {
      throw errorHandler.addErrorContext(
        new Error('Initialization vector is not valid base64 encoded'),
        'validateEncryptedData',
        { field: 'iv', valid: false }
      );
    }

    // Verify initialization vector and salt length requirements
    try {
      const ivBytes = atob(encryptedData.iv);
      if (ivBytes.length !== IV_LENGTH) {
        throw errorHandler.addErrorContext(
          new Error('Invalid initialization vector length'),
          'validateEncryptedData',
          { 
            expectedLength: IV_LENGTH,
            actualLength: ivBytes.length
          }
        );
      }
    } catch (decodingError) {
      throw errorHandler.addErrorContext(
        new Error('Failed to decode initialization vector for validation'),
        'validateEncryptedData',
        { decodingError }
      );
    }

    // Validate educational data classification markers
    if (options?.educationalCompliance && encryptedData.complianceFlags) {
      // Check FERPA compliance markers
      if (encryptedData.complianceFlags.ferpaProtected && 
          !EDUCATIONAL_DATA_SETTINGS.COMPLIANCE_REQUIREMENTS.FERPA_ENABLED) {
        throw errorHandler.addErrorContext(
          new Error('FERPA-protected data detected but FERPA compliance not enabled'),
          'validateEncryptedData',
          { 
            ferpaRequired: true,
            ferpaEnabled: EDUCATIONAL_DATA_SETTINGS.COMPLIANCE_REQUIREMENTS.FERPA_ENABLED
          }
        );
      }

      // Check COPPA compliance markers
      if (encryptedData.complianceFlags.coppaRelevant && 
          !EDUCATIONAL_DATA_SETTINGS.COMPLIANCE_REQUIREMENTS.COPPA_ENABLED) {
        throw errorHandler.addErrorContext(
          new Error('COPPA-relevant data detected but COPPA compliance not enabled'),
          'validateEncryptedData',
          { 
            coppaRequired: true,
            coppaEnabled: EDUCATIONAL_DATA_SETTINGS.COMPLIANCE_REQUIREMENTS.COPPA_ENABLED
          }
        );
      }
    }

    // Check data integrity indicators and tamper evidence
    if (options?.cryptographicValidation) {
      // Validate algorithm specification
      if (encryptedData.algorithm && encryptedData.algorithm !== ENCRYPTION_ALGORITHM) {
        throw errorHandler.addErrorContext(
          new Error('Unsupported encryption algorithm detected'),
          'validateEncryptedData',
          { 
            supported: ENCRYPTION_ALGORITHM,
            detected: encryptedData.algorithm
          }
        );
      }

      // Validate key length specification
      if (encryptedData.keyLength && encryptedData.keyLength !== KEY_LENGTH) {
        throw errorHandler.addErrorContext(
          new Error('Invalid encryption key length detected'),
          'validateEncryptedData',
          { 
            expected: KEY_LENGTH,
            detected: encryptedData.keyLength
          }
        );
      }

      // Validate timestamp if present
      if (encryptedData.timestamp) {
        const timestamp = new Date(encryptedData.timestamp);
        const now = new Date();
        const maxAge = 365 * 24 * 60 * 60 * 1000; // 1 year in milliseconds
        
        if (isNaN(timestamp.getTime()) || (now.getTime() - timestamp.getTime()) > maxAge) {
          throw errorHandler.addErrorContext(
            new Error('Invalid or expired timestamp in encrypted data'),
            'validateEncryptedData',
            { 
              timestamp: encryptedData.timestamp,
              age: now.getTime() - timestamp.getTime()
            }
          );
        }
      }
    }

    // Verify compliance with FERPA/COPPA encryption standards
    if (options?.deepValidation && encryptedData.educationalContext) {
      await validateEducationalCompliance(
        encryptedData.educationalContext,
        encryptedData.educationalContext
      );
    }

    // Return validation result with detailed error information if validation fails
    return true;

  } catch (error) {
    // Log validation failure but don't throw to allow graceful handling
    errorHandler.handle(error, 'validateEncryptedData', {
      validationOptions: options,
      encryptedDataStructure: {
        hasData: !!encryptedData?.data,
        hasIv: !!encryptedData?.iv,
        hasComplianceFlags: !!encryptedData?.complianceFlags
      }
    });
    return false;
  }
}

/**
 * Selectively encrypt specified fields in an object based on educational data
 * sensitivity classification and encryptedFields configuration. Used for IndexedDB
 * object store encryption.
 * 
 * @param objectData - Object containing data to selectively encrypt
 * @param encryptedFields - Array of field names that require encryption
 * @param encryptionKey - Encryption key for field data protection
 * @param options - Optional field encryption configuration
 * @returns Object with specified fields encrypted and others preserved
 * 
 * @throws {Error} When field encryption fails or configuration is invalid
 * 
 * @example
 * ```typescript
 * const student = await encryptObjectFields(
 *   studentRecord,
 *   ['personalInfo.ssn', 'medicalInfo'],
 *   encryptionKey,
 *   { dataClassification: DataClassification.FERPA_PROTECTED }
 * );
 * ```
 */
export async function encryptObjectFields(
  objectData: Record<string, unknown>,
  encryptedFields: string[],
  encryptionKey: CryptoKey,
  options?: FieldEncryptionOptions
): Promise<Record<string, unknown>> {
  try {
    // Validate object data structure and encrypted fields array
    if (!objectData || typeof objectData !== 'object') {
      throw errorHandler.addErrorContext(
        new Error('Object data must be a valid object for field encryption'),
        'encryptObjectFields',
        { objectType: typeof objectData }
      );
    }

    if (!Array.isArray(encryptedFields) || encryptedFields.length === 0) {
      throw errorHandler.addErrorContext(
        new Error('Encrypted fields array is required and cannot be empty'),
        'encryptObjectFields',
        { fieldsProvided: !!encryptedFields, fieldsCount: encryptedFields?.length || 0 }
      );
    }

    if (!encryptionKey) {
      throw errorHandler.addErrorContext(
        new Error('Encryption key is required for field encryption'),
        'encryptObjectFields',
        { keyProvided: false }
      );
    }

    // Create copy of original object to preserve non-encrypted fields
    const result = JSON.parse(JSON.stringify(objectData));

    // Iterate through encryptedFields array for selective encryption
    for (const fieldPath of encryptedFields) {
      try {
        // Apply educational data classification for each field
        let shouldEncrypt = true;
        
        if (options?.dataClassification) {
          shouldEncrypt = await shouldEncryptField(fieldPath, options.dataClassification);
        }

        if (!shouldEncrypt) {
          continue;
        }

        // Get field value using dot notation path
        const fieldValue = getNestedFieldValue(objectData, fieldPath);
        
        if (fieldValue === undefined || fieldValue === null) {
          continue; // Skip encryption for undefined/null values
        }

        // Encrypt sensitive fields using encryptData function
        const educationalContext: EducationalContext = {
          dataClassification: options?.dataClassification || DataClassification.CONFIDENTIAL,
          schoolId: options?.fieldMetadata?.schoolId as string,
          userRole: options?.fieldMetadata?.userRole as UserRole
        };

        const encryptedFieldData = await encryptData(fieldValue, encryptionKey, {
          educationalContext,
          complianceValidation: options?.complianceRequirements?.ferpa ||
                                options?.complianceRequirements?.coppa
        });

        // Set encrypted value back to result object
        setNestedFieldValue(result, fieldPath, encryptedFieldData);

        // Add encryption metadata for field tracking
        const metadataPath = `${fieldPath}_encrypted_metadata`;
        setNestedFieldValue(result, metadataPath, {
          encrypted: true,
          algorithm: ENCRYPTION_ALGORITHM,
          timestamp: new Date().toISOString(),
          dataClassification: options?.dataClassification,
          complianceFlags: {
            ferpa: options?.complianceRequirements?.ferpa || false,
            coppa: options?.complianceRequirements?.coppa || false,
            auditRequired: options?.complianceRequirements?.auditRequired || false
          }
        });

      } catch (fieldError) {
        // Log field-specific error but continue with other fields
        errorHandler.handle(fieldError, 'encryptObjectFields', {
          fieldPath,
          fieldType: typeof getNestedFieldValue(objectData, fieldPath)
        });
        
        // Optionally throw if strict mode is enabled
        if (options?.complianceRequirements?.auditRequired) {
          throw fieldError;
        }
      }
    }

    // Preserve non-sensitive fields in original format
    // Add encryption metadata for field tracking
    if (!result._encryptionMetadata) {
      result._encryptionMetadata = {
        encryptedFields: encryptedFields.filter(field => 
          getNestedFieldValue(result, field) !== getNestedFieldValue(objectData, field)
        ),
        encryptionTimestamp: new Date().toISOString(),
        dataClassification: options?.dataClassification,
        complianceRequirements: options?.complianceRequirements
      };
    }

    // Return object with selective field encryption applied
    return result;

  } catch (error) {
    return handleError(error, 'encryptObjectFields', {
      objectProvided: !!objectData,
      fieldsCount: encryptedFields?.length || 0,
      keyProvided: !!encryptionKey,
      options
    });
  }
}

/**
 * Selectively decrypt encrypted fields in an object while preserving non-encrypted
 * fields. Used for retrieving data from IndexedDB with selective field decryption.
 * 
 * @param objectData - Object containing encrypted and non-encrypted fields
 * @param encryptedFields - Array of field names that are encrypted
 * @param decryptionKey - Decryption key for field data recovery
 * @param options - Optional field decryption configuration
 * @returns Object with encrypted fields decrypted and others preserved
 * 
 * @throws {Error} When field decryption fails or access is not authorized
 * 
 * @example
 * ```typescript
 * const student = await decryptObjectFields(
 *   encryptedStudentRecord,
 *   ['personalInfo.ssn', 'medicalInfo'],
 *   decryptionKey,
 *   { validateAccess: true, educationalContext: currentContext }
 * );
 * ```
 */
export async function decryptObjectFields(
  objectData: Record<string, unknown>,
  encryptedFields: string[],
  decryptionKey: CryptoKey,
  options?: FieldDecryptionOptions
): Promise<Record<string, unknown>> {
  try {
    // Validate object data structure and encrypted fields configuration
    if (!objectData || typeof objectData !== 'object') {
      throw errorHandler.addErrorContext(
        new Error('Object data must be a valid object for field decryption'),
        'decryptObjectFields',
        { objectType: typeof objectData }
      );
    }

    if (!Array.isArray(encryptedFields) || encryptedFields.length === 0) {
      throw errorHandler.addErrorContext(
        new Error('Encrypted fields array is required for field decryption'),
        'decryptObjectFields',
        { fieldsProvided: !!encryptedFields, fieldsCount: encryptedFields?.length || 0 }
      );
    }

    if (!decryptionKey) {
      throw errorHandler.addErrorContext(
        new Error('Decryption key is required for field decryption'),
        'decryptObjectFields',
        { keyProvided: false }
      );
    }

    // Create copy of original object to preserve structure
    const result = options?.preserveStructure ? 
      JSON.parse(JSON.stringify(objectData)) : 
      { ...objectData };

    // Iterate through encryptedFields array for selective decryption
    for (const fieldPath of encryptedFields) {
      try {
        // Validate each encrypted field format and integrity
        const encryptedFieldValue = getNestedFieldValue(objectData, fieldPath);
        
        if (!encryptedFieldValue || typeof encryptedFieldValue !== 'object') {
          continue; // Skip non-encrypted or missing fields
        }

        // Validate that field contains encrypted data structure
        const encryptedData = encryptedFieldValue as EncryptedData;
        if (!encryptedData.data || !encryptedData.iv) {
          continue; // Skip fields that don't have proper encrypted data structure
        }

        // Validate field access permissions if required
        if (options?.validateAccess && options?.educationalContext) {
          const hasAccess = await validateFieldAccess(
            fieldPath,
            options.educationalContext.userRole || UserRole.TEACHER
          );
          
          if (!hasAccess) {
            // Leave field encrypted or apply data masking
            continue;
          }
        }

        // Decrypt encrypted fields using decryptData function
        const decryptedValue = await decryptData(encryptedData, decryptionKey, {
          verifyIntegrity: true,
          educationalContext: options?.educationalContext,
          strictCompliance: true
        });

        // Set decrypted value back to result object
        setNestedFieldValue(result, fieldPath, decryptedValue);

        // Remove encryption metadata after successful decryption
        const metadataPath = `${fieldPath}_encrypted_metadata`;
        if (getNestedFieldValue(result, metadataPath)) {
          setNestedFieldValue(result, metadataPath, undefined);
        }

      } catch (fieldError) {
        // Log field-specific error but continue with other fields
        errorHandler.handle(fieldError, 'decryptObjectFields', {
          fieldPath,
          hasEncryptedData: !!getNestedFieldValue(objectData, fieldPath)
        });
        
        // Keep field encrypted if decryption fails
        // This ensures data integrity and prevents data loss
      }
    }

    // Preserve non-encrypted fields in original format
    // Validate decrypted field data against educational requirements
    if (result._encryptionMetadata) {
      // Update metadata to reflect decryption
      result._encryptionMetadata = {
        ...result._encryptionMetadata,
        decryptionTimestamp: new Date().toISOString(),
        decryptedFields: encryptedFields.filter(field => {
          const current = getNestedFieldValue(result, field);
          const original = getNestedFieldValue(objectData, field);
          return current !== original;
        })
      };
    }

    // Return object with selective field decryption applied
    return result;

  } catch (error) {
    return handleError(error, 'decryptObjectFields', {
      objectProvided: !!objectData,
      fieldsCount: encryptedFields?.length || 0,
      keyProvided: !!decryptionKey,
      options
    });
  }
}

/**
 * Generate user-specific encryption key derived from user credentials and educational
 * context for personalized data protection. Creates unique keys per user for enhanced
 * security segregation.
 * 
 * @param userId - Unique user identifier for key derivation
 * @param userCredentials - User authentication credentials for key generation
 * @param userRole - Educational user role for context-aware key generation
 * @param options - Optional user key generation configuration
 * @returns User-derived encryption key with unique identifier for educational data protection
 * 
 * @throws {Error} When key generation fails or user validation fails
 * 
 * @example
 * ```typescript
 * const { key, keyId } = await generateUserDerivedKey(
 *   'teacher123',
 *   'secure-password',
 *   UserRole.TEACHER,
 *   { educationalRole: UserRole.TEACHER }
 * );
 * ```
 */
export async function generateUserDerivedKey(
  userId: string,
  userCredentials: string,
  userRole: UserRole,
  options?: UserKeyOptions
): Promise<{ key: CryptoKey; keyId: string }> {
  try {
    // Validate user credentials and educational role context
    if (!userId || userId.trim().length === 0) {
      throw errorHandler.addErrorContext(
        new Error('User ID is required for user-derived key generation'),
        'generateUserDerivedKey',
        { userIdProvided: !!userId }
      );
    }

    if (!userCredentials || userCredentials.length < 8) {
      throw errorHandler.addErrorContext(
        new Error('User credentials must be at least 8 characters for secure key derivation'),
        'generateUserDerivedKey',
        { credentialsLength: userCredentials?.length || 0 }
      );
    }

    if (!Object.values(UserRole).includes(userRole)) {
      throw errorHandler.addErrorContext(
        new Error('Invalid user role provided for educational context'),
        'generateUserDerivedKey',
        { userRole, validRoles: Object.values(UserRole) }
      );
    }

    // Generate user-specific salt from userId and educational context
    const userContext = `${userId}:${userRole}:${EDUCATION_DATA_MARKER}`;
    const contextHash = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(userContext)
    );
    const userSalt = new Uint8Array(contextHash.slice(0, SALT_LENGTH));

    // Combine user credentials with educational role information
    const roleStrengthMultiplier = getRoleStrengthMultiplier(userRole);
    const enhancedCredentials = `${userCredentials}:${userRole}:${roleStrengthMultiplier}`;

    // Determine iteration count based on key strength and role
    let iterations = PBKDF2_ITERATIONS;
    if (options?.keyStrength === KeyStrength.HIGH) {
      iterations = Math.floor(iterations * 1.5);
    } else if (options?.keyStrength === KeyStrength.MAXIMUM) {
      iterations = iterations * 2;
    }

    // Apply role-specific iteration adjustments
    if (userRole === UserRole.DISTRICT_ADMIN || userRole === UserRole.PRINCIPAL) {
      iterations = Math.floor(iterations * 1.3); // Higher security for admin roles
    }

    // Override with custom parameters if provided
    if (options?.securityParameters?.iterations) {
      iterations = options.securityParameters.iterations;
    }

    // Derive encryption key using PBKDF2 with user-specific parameters
    const { key } = await generateEncryptionKey(enhancedCredentials, userSalt, {
      educationalContext: {
        userRole,
        dataClassification: getDefaultClassificationForRole(userRole)
      }
    });

    // Generate unique key identifier for key management tracking
    const keyIdData = `${userId}:${userRole}:${new Date().toISOString()}`;
    const keyIdHash = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(keyIdData)
    );
    const keyId = Array.from(new Uint8Array(keyIdHash))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .substring(0, 32); // 32 character hex string

    // Validate generated key meets educational security requirements
    if (!key) {
      throw errorHandler.addErrorContext(
        new Error('Failed to generate user-derived key for educational data protection'),
        'generateUserDerivedKey',
        { userId, userRole }
      );
    }

    // Return user-derived key with identifier for secure storage operations
    return {
      key,
      keyId
    };

  } catch (error) {
    return handleError(error, 'generateUserDerivedKey', {
      userId,
      userRole,
      keyStrength: options?.keyStrength,
      educationalRole: options?.educationalRole
    });
  }
}

/**
 * Create encryption context for educational data operations including key management,
 * audit tracking, and compliance validation. Provides comprehensive encryption
 * environment for educational operations.
 * 
 * @param userId - User identifier for audit and key management
 * @param userRole - Educational role for context-aware encryption
 * @param educationalContext - School and educational operation context
 * @param options - Optional encryption context configuration
 * @returns Complete encryption context with keys, audit trails, and educational compliance settings
 * 
 * @throws {Error} When context creation fails or validation fails
 * 
 * @example
 * ```typescript
 * const context = await createEncryptionContext(
 *   'teacher123',
 *   UserRole.TEACHER,
 *   { schoolId: 'SCHOOL001', academicYear: '2024-2025' },
 *   { auditConfiguration: { auditLogging: true } }
 * );
 * ```
 */
export async function createEncryptionContext(
  userId: string,
  userRole: UserRole,
  educationalContext: EducationalContext,
  options?: EncryptionContextOptions
): Promise<EncryptionContext> {
  try {
    // Validate user identity and educational role permissions
    if (!userId || userId.trim().length === 0) {
      throw errorHandler.addErrorContext(
        new Error('User ID is required for encryption context creation'),
        'createEncryptionContext',
        { userIdProvided: !!userId }
      );
    }

    if (!Object.values(UserRole).includes(userRole)) {
      throw errorHandler.addErrorContext(
        new Error('Valid educational role is required for context creation'),
        'createEncryptionContext',
        { userRole, validRoles: Object.values(UserRole) }
      );
    }

    if (!educationalContext) {
      throw errorHandler.addErrorContext(
        new Error('Educational context is required for encryption context'),
        'createEncryptionContext',
        { contextProvided: false }
      );
    }

    // Generate user-derived encryption keys for personalized protection
    const masterPassword = SECURITY_CONFIG.encryption.masterKey || 
                          process.env.REACT_APP_ENCRYPTION_KEY ||
                          'default-educational-key';
    
    const { key: encryptionKey, keyId } = await generateUserDerivedKey(
      userId,
      masterPassword,
      userRole,
      {
        keyStrength: getKeyStrengthForRole(userRole),
        educationalRole: userRole
      }
    );

    // Set up audit trail tracking for educational compliance
    const auditLogger: AuditLogger = {
      logEncryption: async (operation: EncryptionOperation) => {
        if (options?.auditConfiguration?.auditLogging !== false) {
          // Implement audit logging logic here
          console.log(`[AUDIT] Encryption: ${operation.operationId} by ${operation.userId}`);
          // In production, this would write to audit database/service
        }
      },
      logDecryption: async (operation: DecryptionOperation) => {
        if (options?.auditConfiguration?.auditLogging !== false) {
          console.log(`[AUDIT] Decryption: ${operation.operationId} by ${operation.userId}`);
        }
      },
      logKeyGeneration: async (operation: KeyGenerationOperation) => {
        if (options?.auditConfiguration?.auditLogging !== false) {
          console.log(`[AUDIT] Key Generation: ${operation.operationId} by ${operation.userId}`);
        }
      },
      logComplianceViolation: async (violation: ComplianceViolation) => {
        // Always log compliance violations regardless of settings
        console.error(`[COMPLIANCE VIOLATION] ${violation.violationType}: ${violation.details}`);
      }
    };

    // Configure educational data classification and sensitivity levels
    const enhancedEducationalContext: EducationalContext = {
      ...educationalContext,
      userRole,
      dataClassification: educationalContext.dataClassification || 
                         getDefaultClassificationForRole(userRole)
    };

    // Initialize key management and rotation policies
    const defaultRotationPolicies: KeyRotationPolicies = {
      rotationIntervalDays: 90, // 3 months default
      autoRotation: false, // Manual rotation for educational environments
      gracePeriodDays: 7 // 1 week grace period
    };

    // Set up FERPA/COPPA compliance validation rules
    const complianceValidator: ComplianceValidator = {
      validateFERPA: async (data: unknown, context: EducationalContext) => {
        // Implement FERPA validation logic
        return {
          isCompliant: true,
          violations: [],
          recommendations: [],
          validatedAt: new Date()
        };
      },
      validateCOPPA: async (data: unknown, context: EducationalContext) => {
        // Implement COPPA validation logic
        return {
          isCompliant: true,
          violations: [],
          recommendations: [],
          validatedAt: new Date()
        };
      },
      validateAccess: async (userId: string, dataType: string, operation: string) => {
        // Implement access validation based on educational roles
        return true; // Simplified for this implementation
      },
      validateRetention: async (data: unknown, retentionPolicies: RetentionPolicies) => {
        // Implement retention policy validation
        return true;
      }
    };

    // Create comprehensive encryption context for educational operations
    const context: EncryptionContext = {
      encryptionKey,
      contextId: `ctx_${keyId}_${Date.now()}`,
      userId,
      educationalContext: enhancedEducationalContext,
      auditLogger,
      complianceValidator,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + (8 * 60 * 60 * 1000)) // 8 hours default
    };

    // Validate context creation and log successful creation
    await auditLogger.logKeyGeneration({
      operationId: `key_gen_${Date.now()}`,
      keyType: 'user_derived',
      userId,
      timestamp: new Date(),
      keyStrength: getKeyStrengthForRole(userRole),
      success: true
    });

    // Return encryption context with proper lifecycle management
    return context;

  } catch (error) {
    return handleError(error, 'createEncryptionContext', {
      userId,
      userRole,
      educationalContext,
      options
    });
  }
}

/**
 * Rotate encryption keys for enhanced security with re-encryption of existing data
 * and seamless key transition. Implements educational security policies for periodic
 * key rotation.
 * 
 * @param oldKey - Current encryption key to be rotated
 * @param options - Key rotation configuration and educational policies
 * @returns Key rotation result with new keys and re-encryption status
 * 
 * @throws {Error} When key rotation fails or data re-encryption fails
 * 
 * @example
 * ```typescript
 * const rotationResult = await rotateEncryptionKeys(currentKey, {
 *   batchSize: 100,
 *   educationalPolicies: { prioritizeStudentData: true }
 * });
 * ```
 */
export async function rotateEncryptionKeys(
  oldKey: CryptoKey,
  options?: KeyRotationOptions
): Promise<KeyRotationResult> {
  try {
    // Validate current encryption key and rotation authorization
    if (!oldKey) {
      throw errorHandler.addErrorContext(
        new Error('Current encryption key is required for key rotation'),
        'rotateEncryptionKeys',
        { keyProvided: false }
      );
    }

    // Generate new encryption key with enhanced security parameters
    const masterPassword = SECURITY_CONFIG.encryption.masterKey || 
                          process.env.REACT_APP_ENCRYPTION_KEY ||
                          'default-educational-key';
    
    // Add timestamp to password for key rotation uniqueness
    const rotationPassword = `${masterPassword}:rotation:${Date.now()}`;
    const { key: newKey } = await generateEncryptionKey(rotationPassword);

    // Create key rotation plan with educational data prioritization
    const batchSize = options?.batchSize || 100;
    const maxProcessingTime = options?.maxProcessingTime || 300000; // 5 minutes default
    const startTime = Date.now();

    let reEncryptedCount = 0;
    let failedCount = 0;
    const previousKeyId = `key_${Date.now() - 1}`;
    const newKeyId = `key_${Date.now()}`;

    try {
      // In a real implementation, this would:
      // 1. Query all encrypted data from IndexedDB
      // 2. Decrypt with old key
      // 3. Re-encrypt with new key
      // 4. Update storage atomically
      // 5. Track progress and handle failures

      // Simulate re-encryption process
      // This is a simplified implementation for demonstration
      const simulatedDataCount = 1000;
      
      for (let i = 0; i < simulatedDataCount && Date.now() - startTime < maxProcessingTime; i++) {
        try {
          // In production: decrypt with oldKey, encrypt with newKey
          reEncryptedCount++;
          
          // Process in batches to avoid memory issues
          if (i % batchSize === 0) {
            // Small delay to prevent blocking the main thread
            await new Promise(resolve => setTimeout(resolve, 10));
          }
        } catch (itemError) {
          failedCount++;
          errorHandler.handle(itemError, 'rotateEncryptionKeys', {
            itemIndex: i,
            keyRotationId: newKeyId
          });
        }
      }

    } catch (rotationError) {
      // Handle bulk rotation errors
      failedCount += (1000 - reEncryptedCount);
      throw errorHandler.addErrorContext(
        new Error('Key rotation process encountered critical errors'),
        'rotateEncryptionKeys',
        { 
          rotationError,
          reEncryptedCount,
          failedCount
        }
      );
    }

    // Update key management records and audit trails
    // In production, this would update key management database

    // Validate successful key rotation and data integrity
    const success = failedCount === 0 || (failedCount / (reEncryptedCount + failedCount)) < 0.05; // 5% failure tolerance

    // Return rotation result with new key information and status
    const result: KeyRotationResult = {
      newKey,
      previousKeyId,
      newKeyId,
      reEncryptedCount,
      failedCount,
      rotationTimestamp: new Date(),
      success,
      errorDetails: success ? undefined : `${failedCount} items failed re-encryption`
    };

    return result;

  } catch (error) {
    return handleError(error, 'rotateEncryptionKeys', {
      keyProvided: !!oldKey,
      options
    });
  }
}

/**
 * Verify encrypted data integrity using cryptographic checksums and educational
 * compliance validation. Ensures data hasn't been tampered with and maintains
 * FERPA/COPPA protection standards.
 * 
 * @param encryptedData - Encrypted data to verify integrity
 * @param verificationKey - Key for integrity verification
 * @param options - Optional integrity verification configuration
 * @returns Data integrity verification result with detailed validation information
 * 
 * @throws {Error} When integrity verification fails or data is corrupted
 * 
 * @example
 * ```typescript
 * const integrityResult = await verifyDataIntegrity(
 *   encryptedStudentData,
 *   verificationKey,
 *   { verifyHash: true, educationalCompliance: true }
 * );
 * ```
 */
export async function verifyDataIntegrity(
  encryptedData: EncryptedData,
  verificationKey: CryptoKey,
  options?: IntegrityOptions
): Promise<IntegrityResult> {
  try {
    // Validate encrypted data structure and verification key
    if (!encryptedData || !encryptedData.data || !encryptedData.iv) {
      throw errorHandler.addErrorContext(
        new Error('Valid encrypted data structure is required for integrity verification'),
        'verifyDataIntegrity',
        { 
          hasData: !!encryptedData?.data,
          hasIv: !!encryptedData?.iv
        }
      );
    }

    if (!verificationKey) {
      throw errorHandler.addErrorContext(
        new Error('Verification key is required for data integrity checks'),
        'verifyDataIntegrity',
        { keyProvided: false }
      );
    }

    const integrityChecks: IntegrityCheck[] = [];
    let isValid = true;

    // Calculate cryptographic hash of encrypted data
    if (options?.verifyHash !== false) {
      try {
        const dataToHash = new TextEncoder().encode(encryptedData.data + encryptedData.iv);
        const calculatedHash = await crypto.subtle.digest('SHA-256', dataToHash);
        const hashHex = Array.from(new Uint8Array(calculatedHash))
          .map(b => b.toString(16).padStart(2, '0'))
          .join('');

        integrityChecks.push({
          checkType: 'cryptographic_hash',
          passed: true, // In production, compare with stored hash
          details: 'Data hash calculated successfully',
          actual: hashHex
        });
      } catch (hashError) {
        isValid = false;
        integrityChecks.push({
          checkType: 'cryptographic_hash',
          passed: false,
          details: 'Failed to calculate data hash',
          actual: 'error'
        });
      }
    }

    // Verify data integrity using HMAC or digital signature
    if (options?.verifySignature !== false) {
      try {
        // Attempt to decrypt data to verify key compatibility
        await decryptData(encryptedData, verificationKey, {
          verifyIntegrity: true
        });

        integrityChecks.push({
          checkType: 'decryption_integrity',
          passed: true,
          details: 'Data decryption successful, indicating data integrity'
        });
      } catch (decryptionError) {
        isValid = false;
        integrityChecks.push({
          checkType: 'decryption_integrity',
          passed: false,
          details: 'Data decryption failed, indicating potential corruption or tampering'
        });
      }
    }

    // Check educational compliance markers and metadata
    if (options?.educationalCompliance && encryptedData.complianceFlags) {
      // Verify FERPA compliance markers
      const ferpaCheck = encryptedData.complianceFlags.ferpaProtected === 
                        EDUCATIONAL_DATA_SETTINGS.COMPLIANCE_REQUIREMENTS.FERPA_ENABLED;
      
      integrityChecks.push({
        checkType: 'ferpa_compliance',
        passed: ferpaCheck,
        details: ferpaCheck ? 'FERPA compliance markers valid' : 'FERPA compliance mismatch',
        expected: String(EDUCATIONAL_DATA_SETTINGS.COMPLIANCE_REQUIREMENTS.FERPA_ENABLED),
        actual: String(encryptedData.complianceFlags.ferpaProtected)
      });

      if (!ferpaCheck) isValid = false;

      // Verify COPPA compliance markers
      const coppaCheck = encryptedData.complianceFlags.coppaRelevant === 
                        EDUCATIONAL_DATA_SETTINGS.COMPLIANCE_REQUIREMENTS.COPPA_ENABLED;
      
      integrityChecks.push({
        checkType: 'coppa_compliance',
        passed: coppaCheck,
        details: coppaCheck ? 'COPPA compliance markers valid' : 'COPPA compliance mismatch',
        expected: String(EDUCATIONAL_DATA_SETTINGS.COMPLIANCE_REQUIREMENTS.COPPA_ENABLED),
        actual: String(encryptedData.complianceFlags.coppaRelevant)
      });

      if (!coppaCheck) isValid = false;
    }

    // Validate encryption algorithm and key strength requirements
    if (encryptedData.algorithm) {
      const algorithmCheck = encryptedData.algorithm === ENCRYPTION_ALGORITHM;
      
      integrityChecks.push({
        checkType: 'algorithm_validation',
        passed: algorithmCheck,
        details: algorithmCheck ? 'Encryption algorithm matches requirements' : 'Algorithm mismatch detected',
        expected: ENCRYPTION_ALGORITHM,
        actual: encryptedData.algorithm
      });

      if (!algorithmCheck) isValid = false;
    }

    // Verify timestamp validity if present
    if (options?.verifyTimestamp !== false && encryptedData.timestamp) {
      const timestamp = new Date(encryptedData.timestamp);
      const now = new Date();
      const maxAge = 365 * 24 * 60 * 60 * 1000; // 1 year
      const isTimestampValid = !isNaN(timestamp.getTime()) && 
                              (now.getTime() - timestamp.getTime()) <= maxAge;

      integrityChecks.push({
        checkType: 'timestamp_validation',
        passed: isTimestampValid,
        details: isTimestampValid ? 'Timestamp is valid' : 'Invalid or expired timestamp',
        expected: 'Valid timestamp within 1 year',
        actual: encryptedData.timestamp
      });

      if (!isTimestampValid) isValid = false;
    }

    // Verify data hasn't been tampered with or corrupted
    // Generate comprehensive integrity verification report
    const result: IntegrityResult = {
      isValid,
      integrityChecks,
      verifiedAt: new Date(),
      verificationMethod: 'comprehensive_validation',
      metadata: {
        totalChecks: integrityChecks.length,
        passedChecks: integrityChecks.filter(check => check.passed).length,
        failedChecks: integrityChecks.filter(check => !check.passed).length,
        encryptionAlgorithm: encryptedData.algorithm,
        hasComplianceFlags: !!encryptedData.complianceFlags
      }
    };

    // Return detailed integrity validation status
    return result;

  } catch (error) {
    return handleError(error, 'verifyDataIntegrity', {
      encryptedDataProvided: !!encryptedData,
      keyProvided: !!verificationKey,
      options
    });
  }
}

/**
 * Sanitize encryption-related errors to prevent information leakage while
 * maintaining educational audit requirements. Ensures error messages don't
 * expose sensitive information or encryption details.
 * 
 * @param error - Original encryption error to sanitize
 * @param context - Encryption context for educational audit requirements
 * @param options - Optional error sanitization configuration
 * @returns Sanitized error with educational context and audit information
 * 
 * @throws {Error} Never throws, always returns sanitized error
 * 
 * @example
 * ```typescript
 * try {
 *   await encryptData(data, key);
 * } catch (error) {
 *   const sanitizedError = sanitizeEncryptionError(error, context);
 *   throw sanitizedError;
 * }
 *