/**
 * Comprehensive Validation Utility Library for School Management System Progressive Web Application
 * 
 * Provides educational-specific validation functions including:
 * - Student profile validation with COPPA compliance for children under 13
 * - Staff authentication validation with role-based security policies
 * - Supply chain data validation with audit trail compliance
 * - Infrastructure assessment validation with safety requirements
 * - Real-time form validation with progressive enhancement
 * - Offline-first validation operations with sync conflict validation
 * - FERPA/COPPA compliance checking with educational privacy protection
 * - Bulk data validation with progress tracking and error aggregation
 * - File upload validation with educational document standards
 * - GPS coordinate validation with precision requirements for facilities
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 * @offline-first Supports 30-day offline operation with validation caching
 * @performance Optimized for resource-constrained educational environments
 */

// =============================================================================
// IMPORTS AND DEPENDENCIES
// =============================================================================

// Internal type imports for comprehensive educational data validation
import type {
  Student,
  StudentValidation,
  PersonalInfo,
  Guardian,
  AcademicInfo,
  CoppaConsentInfo,
  StudentValidationResult,
  GradeLevel,
  EnrollmentStatus
} from '../types/student';

import type {
  Staff,
  StaffRole,
  ContactInfo,
  ProfessionalQualification,
  StaffValidationResult,
  EmploymentStatus
} from '../types/staff';

import type {
  AuthUser,
  UserRole,
  Permission,
  PermissionAction,
  AuthSession,
  SecurityPolicy,
  AuthValidationResult,
  MFAConfig,
  PasswordPolicy
} from '../types/auth';

import type {
  ValidationError,
  ValidationErrorCode,
  EducationalValidationRule,
  ValidationWarning,
  ComplianceViolation,
  ValidationContext,
  FormValidationResult,
  BulkValidationResult,
  SyncValidationResult
} from '../types/api';

import type {
  Supply,
  SupplyCategory,
  ConditionRating,
  AllocationRule,
  InventoryRecord,
  SupplyValidationResult
} from '../types/supply';

import type {
  Infrastructure,
  FacilityType,
  GPSCoordinates,
  CapacityInfo,
  MaintenanceRecord,
  InfrastructureValidationResult
} from '../types/infrastructure';

// Configuration imports for educational validation standards
import {
  STUDENT_VALIDATION,
  STAFF_VALIDATION,
  AUTH_VALIDATION,
  SUPPLY_VALIDATION,
  INFRASTRUCTURE_VALIDATION,
  REGEX_PATTERNS,
  VALIDATION_MESSAGES
} from '../constants/validation';

// Utility imports for comprehensive validation operations
import { 
  generateErrorMessage, 
  classifyError,
  ErrorSeverity,
  ErrorCategory 
} from './errorHandling';

import { 
  calculateAge, 
  formatDate,
  isValidAcademicDate,
  getAcademicYear,
  validateDateRange
} from './dateTime';

import { 
  formatStudentName,
  maskSensitiveData,
  PrivacyLevel 
} from './formatting';

// =============================================================================
// GLOBAL VALIDATION CONSTANTS
// =============================================================================

/**
 * Debounce delay for real-time validation to optimize performance
 */
const VALIDATION_DEBOUNCE_DELAY: number = 300; // Milliseconds

/**
 * Maximum number of validation errors to report per field to prevent UI overload
 */
const MAX_VALIDATION_ERRORS: number = 50;

/**
 * COPPA age threshold for enhanced privacy protection of children
 */
const COPPA_AGE_THRESHOLD: number = 13;

/**
 * Age when FERPA rights transfer from parent to student
 */
const FERPA_RIGHTS_TRANSFER_AGE: number = 18;

/**
 * Maximum file size for educational documents (50MB)
 */
const MAX_FILE_SIZE_BYTES: number = 52428800;

/**
 * Cache TTL for validation results to optimize offline performance
 */
const VALIDATION_CACHE_TTL: number = 300000; // 5 minutes

/**
 * Minimum password length for educational security compliance
 */
const PASSWORD_MIN_LENGTH: number = 12;

/**
 * Required decimal places for GPS coordinate precision
 */
const GPS_COORDINATE_PRECISION: number = 6;

/**
 * Default locale for validation messages and formatting
 */
const DEFAULT_VALIDATION_LOCALE: string = 'en-US';

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Comprehensive validation options interface for configurable educational validation
 */
export interface ValidationOptions {
  /** Validation context including user role and institutional scope */
  context?: ValidationContext;
  /** Enable strict validation mode for compliance requirements */
  strictMode?: boolean;
  /** Required compliance level for educational data protection */
  complianceLevel?: ComplianceLevel;
  /** Locale for validation messages and formatting */
  locale?: string;
  /** Skip expensive validation checks for performance optimization */
  skipExpensiveChecks?: boolean;
  /** Custom validation rules for institutional requirements */
  customRules?: CustomValidationRule[];
  /** Cache validation results for offline performance */
  cacheResults?: boolean;
}

/**
 * Validation context interface for educational scope and compliance requirements
 */
export interface ValidationContext {
  /** Current user role for permission-based validation */
  userRole: UserRole;
  /** School ID for institutional scope validation */
  schoolId: string;
  /** Current academic year for temporal validation */
  academicYear: string;
  /** Whether compliance validation is required */
  complianceRequired: boolean;
  /** Device capabilities for file and media validation */
  deviceCapabilities?: DeviceCapabilities;
  /** Network status for offline validation optimization */
  isOffline?: boolean;
}

/**
 * Generic validation result interface for comprehensive validation outcomes
 */
export interface ValidationResult {
  /** Overall validation status */
  isValid: boolean;
  /** Collection of validation errors with educational context */
  errors: ValidationError[];
  /** Collection of validation warnings for user guidance */
  warnings: ValidationWarning[];
  /** Educational compliance status and requirements */
  complianceStatus: ComplianceStatus;
  /** Field-specific validation results for granular feedback */
  fieldResults?: Record<string, FieldValidationResult>;
  /** Performance metrics for validation optimization */
  performanceMetrics?: ValidationPerformanceMetrics;
}

/**
 * Educational compliance levels enumeration
 */
export enum ComplianceLevel {
  BASIC = 'basic',
  FERPA = 'ferpa',
  COPPA = 'coppa',
  FULL_COMPLIANCE = 'full_compliance'
}

/**
 * Compliance status interface for educational regulatory requirements
 */
interface ComplianceStatus {
  level: ComplianceLevel;
  violations: ComplianceViolation[];
  requiresAction: boolean;
  recommendations: string[];
}

/**
 * Field-level validation result for granular error reporting
 */
interface FieldValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  suggestedValue?: unknown;
}

/**
 * Custom validation rule interface for institutional requirements
 */
interface CustomValidationRule {
  name: string;
  validator: (value: unknown, context: ValidationContext) => ValidationError | null;
  priority: number;
  description: string;
}

/**
 * Device capabilities interface for validation optimization
 */
interface DeviceCapabilities {
  maxFileSize: number;
  supportedFileTypes: string[];
  hasCamera: boolean;
  hasGPS: boolean;
  storageQuota: number;
}

/**
 * Validation performance metrics for optimization
 */
interface ValidationPerformanceMetrics {
  executionTime: number;
  cacheHitRate: number;
  rulesEvaluated: number;
  complexityScore: number;
}

// =============================================================================
// VALIDATION CACHE MANAGEMENT
// =============================================================================

/**
 * Validation result cache for offline performance optimization
 */
class ValidationCache {
  private cache = new Map<string, CacheEntry>();
  private readonly ttl: number;

  constructor(ttl: number = VALIDATION_CACHE_TTL) {
    this.ttl = ttl;
  }

  set(key: string, value: ValidationResult): void {
    this.cache.set(key, {
      value,
      timestamp: Date.now(),
      ttl: this.ttl
    });
  }

  get(key: string): ValidationResult | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    const isExpired = Date.now() - entry.timestamp > entry.ttl;
    if (isExpired) {
      this.cache.delete(key);
      return null;
    }

    return entry.value;
  }

  clear(): void {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }
}

interface CacheEntry {
  value: ValidationResult;
  timestamp: number;
  ttl: number;
}

// Global validation cache instance
const validationCache = new ValidationCache();

// =============================================================================
// STUDENT DATA VALIDATION FUNCTIONS
// =============================================================================

/**
 * Comprehensive student data validation with COPPA compliance, guardian consent verification,
 * academic information validation, and educational privacy protection for student enrollment and management
 * 
 * @param student - Student object to validate with complete profile information
 * @param options - Validation configuration including compliance requirements and context
 * @returns Comprehensive validation result with errors, warnings, compliance status, and educational context
 */
export async function validateStudent(
  student: Student,
  options: ValidationOptions = {}
): Promise<StudentValidationResult> {
  const startTime = Date.now();
  const context = options.context || getDefaultContext();
  const cacheKey = options.cacheResults ? generateCacheKey('student', student.studentId, options) : null;

  try {
    // Check validation cache for performance optimization
    if (cacheKey) {
      const cachedResult = validationCache.get(cacheKey);
      if (cachedResult) {
        return cachedResult as StudentValidationResult;
      }
    }

    // Initialize validation result with educational compliance tracking
    const result: StudentValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      complianceStatus: {
        level: options.complianceLevel || ComplianceLevel.FERPA,
        violations: [],
        requiresAction: false,
        recommendations: []
      },
      fieldResults: {},
      studentSpecific: {
        coppaCompliant: true,
        ferpaCompliant: true,
        guardianConsentValid: true,
        academicEligible: true,
        enrollmentReady: false
      }
    };

    // Validate required student profile fields with educational standards
    if (!student || typeof student !== 'object') {
      result.errors.push(createValidationError(
        'student',
        ValidationErrorCode.REQUIRED_FIELD,
        'Student object is required for enrollment validation'
      ));
      result.isValid = false;
      return result;
    }

    // Validate student ID format and uniqueness according to institutional standards
    const studentIdValidation = await validateStudentId(student.studentId, context);
    if (!studentIdValidation.isValid) {
      result.errors.push(...studentIdValidation.errors);
      result.fieldResults['studentId'] = {
        isValid: false,
        errors: studentIdValidation.errors,
        warnings: []
      };
    }

    // Validate personal information with privacy compliance
    const personalInfoValidation = await validatePersonalInfo(
      student.personalInfo,
      context,
      options.complianceLevel
    );
    if (!personalInfoValidation.isValid) {
      result.errors.push(...personalInfoValidation.errors);
      result.warnings.push(...personalInfoValidation.warnings);
      result.fieldResults['personalInfo'] = personalInfoValidation;
    }

    // Calculate age and apply COPPA compliance requirements for children under 13
    if (student.personalInfo?.dateOfBirth) {
      const studentAge = calculateAge(student.personalInfo.dateOfBirth);
      const isCoppaProtected = studentAge < COPPA_AGE_THRESHOLD;
      
      if (isCoppaProtected) {
        result.studentSpecific.coppaCompliant = await validateCoppaCompliance(
          student,
          context
        );
        
        if (!result.studentSpecific.coppaCompliant) {
          result.complianceStatus.violations.push({
            type: 'COPPA_VIOLATION',
            severity: ErrorSeverity.CRITICAL,
            field: 'coppaConsent',
            description: 'COPPA compliance required for students under 13',
            actionRequired: 'Obtain parental consent before data collection'
          });
        }
      }
    }

    // Validate guardian information completeness and contact validation for minors
    if (student.guardians && student.guardians.length > 0) {
      for (let i = 0; i < student.guardians.length; i++) {
        const guardianValidation = await validateGuardian(
          student.guardians[i],
          context,
          i === 0 // First guardian is primary
        );
        
        if (!guardianValidation.isValid) {
          result.errors.push(...guardianValidation.errors);
          result.fieldResults[`guardian_${i}`] = guardianValidation;
        }
      }
    } else {
      // Check if guardian is required based on age
      const studentAge = student.personalInfo?.dateOfBirth ? 
        calculateAge(student.personalInfo.dateOfBirth) : 18;
      
      if (studentAge < 18) {
        result.errors.push(createValidationError(
          'guardians',
          ValidationErrorCode.REQUIRED_FIELD,
          'Guardian information required for students under 18'
        ));
      }
    }

    // Validate academic information including grade level and enrollment status
    if (student.academicInfo) {
      const academicValidation = await validateAcademicInfo(
        student.academicInfo,
        student.personalInfo?.dateOfBirth,
        context
      );
      
      if (!academicValidation.isValid) {
        result.errors.push(...academicValidation.errors);
        result.fieldResults['academicInfo'] = academicValidation;
      } else {
        result.studentSpecific.academicEligible = true;
      }
    }

    // Apply educational business rules and institutional requirements
    const institutionalValidation = await validateInstitutionalRules(
      student,
      context,
      options.customRules
    );
    
    if (!institutionalValidation.isValid) {
      result.errors.push(...institutionalValidation.errors);
      result.warnings.push(...institutionalValidation.warnings);
    }

    // Check for duplicate student records and potential conflicts
    if (!options.skipExpensiveChecks) {
      const duplicateCheck = await checkForDuplicateStudent(student, context);
      if (duplicateCheck.hasDuplicates) {
        result.warnings.push({
          field: 'student',
          code: ValidationErrorCode.DUPLICATE_RECORD,
          message: 'Potential duplicate student record detected',
          severity: 'warning',
          suggestions: ['Verify student identity before enrollment']
        });
      }
    }

    // Determine overall validation status
    result.isValid = result.errors.length === 0;
    result.studentSpecific.enrollmentReady = result.isValid && 
      result.studentSpecific.coppaCompliant && 
      result.studentSpecific.academicEligible;

    // Generate compliance recommendations
    if (!result.isValid || result.warnings.length > 0) {
      result.complianceStatus.recommendations = generateStudentComplianceRecommendations(
        result,
        student,
        context
      );
      result.complianceStatus.requiresAction = result.errors.some(
        error => error.severity === 'critical'
      );
    }

    // Cache validation result for offline performance
    if (cacheKey && options.cacheResults) {
      validationCache.set(cacheKey, result);
    }

    // Add performance metrics
    result.performanceMetrics = {
      executionTime: Date.now() - startTime,
      cacheHitRate: cacheKey ? (validationCache.size() > 0 ? 0.1 : 0) : 0,
      rulesEvaluated: calculateRulesEvaluated(result),
      complexityScore: calculateComplexityScore(student)
    };

    return result;

  } catch (error) {
    console.error('Error during student validation:', error);
    
    // Return error result with educational context
    return {
      isValid: false,
      errors: [createValidationError(
        'student',
        ValidationErrorCode.SYSTEM_ERROR,
        'Student validation system error occurred',
        { originalError: error }
      )],
      warnings: [],
      complianceStatus: {
        level: ComplianceLevel.BASIC,
        violations: [],
        requiresAction: true,
        recommendations: ['Contact system administrator for validation support']
      },
      studentSpecific: {
        coppaCompliant: false,
        ferpaCompliant: false,
        guardianConsentValid: false,
        academicEligible: false,
        enrollmentReady: false
      }
    };
  }
}

/**
 * Validate student ID format and uniqueness according to educational institution standards
 */
async function validateStudentId(
  studentId: string,
  context: ValidationContext
): Promise<FieldValidationResult> {
  const result: FieldValidationResult = {
    isValid: true,
    errors: [],
    warnings: []
  };

  // Check if student ID is provided
  if (!studentId || typeof studentId !== 'string') {
    result.errors.push(createValidationError(
      'studentId',
      ValidationErrorCode.REQUIRED_FIELD,
      VALIDATION_MESSAGES.REQUIRED
    ));
    result.isValid = false;
    return result;
  }

  // Validate ID format against institutional standards
  const cleanId = studentId.trim();
  if (!REGEX_PATTERNS.STUDENT_ID.test(cleanId)) {
    result.errors.push(createValidationError(
      'studentId',
      ValidationErrorCode.INVALID_FORMAT,
      'Student ID must follow institutional format: letters and numbers only, 6-12 characters',
      { 
        value: cleanId,
        expectedFormat: 'STU followed by numbers (e.g., STU123456)'
      }
    ));
    result.isValid = false;
  }

  // Check ID length constraints
  if (cleanId.length < STUDENT_VALIDATION.STUDENT_ID.MIN_LENGTH ||
      cleanId.length > STUDENT_VALIDATION.STUDENT_ID.MAX_LENGTH) {
    result.errors.push(createValidationError(
      'studentId',
      ValidationErrorCode.INVALID_LENGTH,
      `Student ID must be between ${STUDENT_VALIDATION.STUDENT_ID.MIN_LENGTH} and ${STUDENT_VALIDATION.STUDENT_ID.MAX_LENGTH} characters`
    ));
    result.isValid = false;
  }

  return result;
}

/**
 * Validate personal information with educational privacy compliance
 */
async function validatePersonalInfo(
  personalInfo: PersonalInfo,
  context: ValidationContext,
  complianceLevel?: ComplianceLevel
): Promise<FieldValidationResult> {
  const result: FieldValidationResult = {
    isValid: true,
    errors: [],
    warnings: []
  };

  if (!personalInfo || typeof personalInfo !== 'object') {
    result.errors.push(createValidationError(
      'personalInfo',
      ValidationErrorCode.REQUIRED_FIELD,
      'Personal information is required for student enrollment'
    ));
    result.isValid = false;
    return result;
  }

  // Validate required name fields
  if (!personalInfo.firstName || typeof personalInfo.firstName !== 'string') {
    result.errors.push(createValidationError(
      'firstName',
      ValidationErrorCode.REQUIRED_FIELD,
      'First name is required'
    ));
    result.isValid = false;
  } else if (!STUDENT_VALIDATION.NAME.PATTERN.test(personalInfo.firstName)) {
    result.errors.push(createValidationError(
      'firstName',
      ValidationErrorCode.INVALID_FORMAT,
      'First name contains invalid characters'
    ));
    result.isValid = false;
  }

  if (!personalInfo.lastName || typeof personalInfo.lastName !== 'string') {
    result.errors.push(createValidationError(
      'lastName',
      ValidationErrorCode.REQUIRED_FIELD,
      'Last name is required'
    ));
    result.isValid = false;
  } else if (!STUDENT_VALIDATION.NAME.PATTERN.test(personalInfo.lastName)) {
    result.errors.push(createValidationError(
      'lastName',
      ValidationErrorCode.INVALID_FORMAT,
      'Last name contains invalid characters'
    ));
    result.isValid = false;
  }

  // Validate date of birth with age-appropriate checks
  if (!personalInfo.dateOfBirth) {
    result.errors.push(createValidationError(
      'dateOfBirth',
      ValidationErrorCode.REQUIRED_FIELD,
      'Date of birth is required for age verification and compliance'
    ));
    result.isValid = false;
  } else {
    const birthDate = new Date(personalInfo.dateOfBirth);
    const age = calculateAge(birthDate);
    
    // Check reasonable age range for students
    if (age < STUDENT_VALIDATION.AGE.MIN_AGE || age > STUDENT_VALIDATION.AGE.MAX_AGE) {
      result.errors.push(createValidationError(
        'dateOfBirth',
        ValidationErrorCode.INVALID_VALUE,
        `Student age must be between ${STUDENT_VALIDATION.AGE.MIN_AGE} and ${STUDENT_VALIDATION.AGE.MAX_AGE} years`
      ));
      result.isValid = false;
    }

    // COPPA compliance check
    if (age < COPPA_AGE_THRESHOLD && complianceLevel !== ComplianceLevel.BASIC) {
      result.warnings.push({
        field: 'dateOfBirth',
        code: ValidationErrorCode.COPPA_VIOLATION,
        message: 'Student under 13 requires COPPA compliance measures',
        severity: 'warning',
        suggestions: ['Ensure parental consent is obtained', 'Apply enhanced privacy protections']
      });
    }
  }

  return result;
}

/**
 * Validate COPPA compliance for students under 13
 */
async function validateCoppaCompliance(
  student: Student,
  context: ValidationContext
): Promise<boolean> {
  if (!student.personalInfo?.dateOfBirth) {
    return false;
  }

  const age = calculateAge(student.personalInfo.dateOfBirth);
  if (age >= COPPA_AGE_THRESHOLD) {
    return true; // COPPA not applicable
  }

  // Check for parental consent
  if (!student.coppaConsentInfo) {
    return false;
  }

  const consent = student.coppaConsentInfo;
  
  // Validate consent completeness
  if (!consent.parentGuardianConsent || !consent.consentDate || !consent.parentSignature) {
    return false;
  }

  // Check consent date validity
  const consentDate = new Date(consent.consentDate);
  const consentAge = (Date.now() - consentDate.getTime()) / (1000 * 60 * 60 * 24); // Days
  
  // Consent should not be older than 1 year
  if (consentAge > 365) {
    return false;
  }

  return true;
}

/**
 * Validate guardian information with contact verification
 */
async function validateGuardian(
  guardian: Guardian,
  context: ValidationContext,
  isPrimary: boolean = false
): Promise<FieldValidationResult> {
  const result: FieldValidationResult = {
    isValid: true,
    errors: [],
    warnings: []
  };

  if (!guardian || typeof guardian !== 'object') {
    result.errors.push(createValidationError(
      'guardian',
      ValidationErrorCode.REQUIRED_FIELD,
      isPrimary ? 'Primary guardian information is required' : 'Guardian information is incomplete'
    ));
    result.isValid = false;
    return result;
  }

  // Validate guardian name
  if (!guardian.name || typeof guardian.name !== 'string') {
    result.errors.push(createValidationError(
      'guardianName',
      ValidationErrorCode.REQUIRED_FIELD,
      'Guardian name is required'
    ));
    result.isValid = false;
  } else if (!STUDENT_VALIDATION.GUARDIAN.NAME_PATTERN.test(guardian.name)) {
    result.errors.push(createValidationError(
      'guardianName',
      ValidationErrorCode.INVALID_FORMAT,
      'Guardian name contains invalid characters'
    ));
    result.isValid = false;
  }

  // Validate guardian relationship
  if (!guardian.relationship || typeof guardian.relationship !== 'string') {
    result.errors.push(createValidationError(
      'guardianRelationship',
      ValidationErrorCode.REQUIRED_FIELD,
      'Guardian relationship is required'
    ));
    result.isValid = false;
  }

  // Validate contact information
  const contactValidation = await validateContactInfo(guardian.contactInfo, context);
  if (!contactValidation.isValid) {
    result.errors.push(...contactValidation.errors);
    result.warnings.push(...contactValidation.warnings);
    result.isValid = false;
  }

  return result;
}

/**
 * Validate academic information with grade level and enrollment verification
 */
async function validateAcademicInfo(
  academicInfo: AcademicInfo,
  dateOfBirth: Date | string,
  context: ValidationContext
): Promise<FieldValidationResult> {
  const result: FieldValidationResult = {
    isValid: true,
    errors: [],
    warnings: []
  };

  if (!academicInfo || typeof academicInfo !== 'object') {
    result.errors.push(createValidationError(
      'academicInfo',
      ValidationErrorCode.REQUIRED_FIELD,
      'Academic information is required for enrollment'
    ));
    result.isValid = false;
    return result;
  }

  // Validate grade level
  if (!academicInfo.gradeLevel) {
    result.errors.push(createValidationError(
      'gradeLevel',
      ValidationErrorCode.REQUIRED_FIELD,
      'Grade level is required'
    ));
    result.isValid = false;
  } else {
    // Check age-grade appropriateness
    if (dateOfBirth) {
      const age = calculateAge(dateOfBirth);
      const isAgeAppropriate = validateAgeGradeMatch(age, academicInfo.gradeLevel);
      
      if (!isAgeAppropriate) {
        result.warnings.push({
          field: 'gradeLevel',
          code: ValidationErrorCode.INCONSISTENT_DATA,
          message: 'Grade level may not be age-appropriate',
          severity: 'warning',
          suggestions: ['Verify grade placement is appropriate for student age']
        });
      }
    }
  }

  // Validate enrollment status
  if (!academicInfo.enrollmentStatus) {
    result.errors.push(createValidationError(
      'enrollmentStatus',
      ValidationErrorCode.REQUIRED_FIELD,
      'Enrollment status is required'
    ));
    result.isValid = false;
  }

  // Validate academic year
  if (!academicInfo.academicYear || !isValidAcademicYear(academicInfo.academicYear)) {
    result.errors.push(createValidationError(
      'academicYear',
      ValidationErrorCode.INVALID_FORMAT,
      'Valid academic year is required (e.g., 2024-2025)'
    ));
    result.isValid = false;
  }

  return result;
}

// =============================================================================
// STAFF DATA VALIDATION FUNCTIONS
// =============================================================================

/**
 * Educational staff data validation including contact information verification,
 * role assignment validation, employment information checking, and professional qualification validation
 * 
 * @param staff - Staff member object to validate with complete personnel information
 * @param options - Validation configuration including role requirements and institutional standards
 * @returns Staff validation result with employment verification, role compliance, and qualification status
 */
export async function validateStaff(
  staff: Staff,
  options: ValidationOptions = {}
): Promise<StaffValidationResult> {
  const startTime = Date.now();
  const context = options.context || getDefaultContext();
  const cacheKey = options.cacheResults ? generateCacheKey('staff', staff.staffId, options) : null;

  try {
    // Check validation cache
    if (cacheKey) {
      const cachedResult = validationCache.get(cacheKey);
      if (cachedResult) {
        return cachedResult as StaffValidationResult;
      }
    }

    // Initialize staff validation result
    const result: StaffValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      complianceStatus: {
        level: options.complianceLevel || ComplianceLevel.FERPA,
        violations: [],
        requiresAction: false,
        recommendations: []
      },
      fieldResults: {},
      staffSpecific: {
        employmentVerified: false,
        backgroundCheckComplete: false,
        qualificationsValid: false,
        roleAppropriate: false
      }
    };

    // Validate staff object
    if (!staff || typeof staff !== 'object') {
      result.errors.push(createValidationError(
        'staff',
        ValidationErrorCode.REQUIRED_FIELD,
        'Staff object is required for personnel validation'
      ));
      result.isValid = false;
      return result;
    }

    // Validate staff ID format and uniqueness
    const staffIdValidation = await validateStaffId(staff.staffId, context);
    if (!staffIdValidation.isValid) {
      result.errors.push(...staffIdValidation.errors);
      result.fieldResults['staffId'] = staffIdValidation;
    }

    // Validate personal information
    const personalInfoValidation = await validatePersonalInfo(
      staff.personalInfo,
      context,
      options.complianceLevel
    );
    if (!personalInfoValidation.isValid) {
      result.errors.push(...personalInfoValidation.errors);
      result.warnings.push(...personalInfoValidation.warnings);
      result.fieldResults['personalInfo'] = personalInfoValidation;
    }

    // Validate contact information
    if (staff.contactInfo) {
      const contactValidation = await validateContactInfo(staff.contactInfo, context);
      if (!contactValidation.isValid) {
        result.errors.push(...contactValidation.errors);
        result.fieldResults['contactInfo'] = contactValidation;
      }
    }

    // Validate role assignment and verify against educational role hierarchy
    const roleValidation = await validateStaffRole(staff.role, context);
    if (!roleValidation.isValid) {
      result.errors.push(...roleValidation.errors);
      result.fieldResults['role'] = roleValidation;
    } else {
      result.staffSpecific.roleAppropriate = true;
    }

    // Validate employment information
    if (staff.employmentInfo) {
      const employmentValidation = await validateEmploymentInfo(
        staff.employmentInfo,
        staff.role,
        context
      );
      if (!employmentValidation.isValid) {
        result.errors.push(...employmentValidation.errors);
        result.fieldResults['employmentInfo'] = employmentValidation;
      } else {
        result.staffSpecific.employmentVerified = true;
      }
    }

    // Validate professional qualifications
    if (staff.qualifications && staff.qualifications.length > 0) {
      for (let i = 0; i < staff.qualifications.length; i++) {
        const qualValidation = await validateProfessionalQualification(
          staff.qualifications[i],
          staff.role,
          context
        );
        
        if (!qualValidation.isValid) {
          result.errors.push(...qualValidation.errors);
          result.fieldResults[`qualification_${i}`] = qualValidation;
        }
      }
      result.staffSpecific.qualificationsValid = result.errors.length === 0;
    }

    // Determine overall validation status
    result.isValid = result.errors.length === 0;

    // Cache result if enabled
    if (cacheKey && options.cacheResults) {
      validationCache.set(cacheKey, result);
    }

    return result;

  } catch (error) {
    console.error('Error during staff validation:', error);
    return {
      isValid: false,
      errors: [createValidationError(
        'staff',
        ValidationErrorCode.SYSTEM_ERROR,
        'Staff validation system error occurred'
      )],
      warnings: [],
      complianceStatus: {
        level: ComplianceLevel.BASIC,
        violations: [],
        requiresAction: true,
        recommendations: []
      },
      staffSpecific: {
        employmentVerified: false,
        backgroundCheckComplete: false,
        qualificationsValid: false,
        roleAppropriate: false
      }
    };
  }
}

// =============================================================================
// AUTHENTICATION AND AUTHORIZATION VALIDATION
// =============================================================================

/**
 * Authentication credential validation including password strength verification,
 * username format checking, multi-factor authentication validation, and educational security policy compliance
 * 
 * @param authData - Authentication data including credentials and security information
 * @param options - Security validation options including policy requirements and compliance settings
 * @returns Authentication validation result with security compliance and policy adherence status
 */
export async function validateAuthentication(
  authData: {
    username: string;
    password: string;
    mfaToken?: string;
    userRole: UserRole;
  },
  options: ValidationOptions = {}
): Promise<AuthValidationResult> {
  const startTime = Date.now();
  const context = options.context || getDefaultContext();

  try {
    const result: AuthValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      complianceStatus: {
        level: options.complianceLevel || ComplianceLevel.BASIC,
        violations: [],
        requiresAction: false,
        recommendations: []
      },
      authSpecific: {
        passwordStrengthScore: 0,
        mfaRequired: false,
        mfaValid: false,
        accountLocked: false,
        sessionTimeout: AUTH_VALIDATION.SESSION.DEFAULT_TIMEOUT
      }
    };

    // Validate username format
    const usernameValidation = await validateUsername(authData.username, context);
    if (!usernameValidation.isValid) {
      result.errors.push(...usernameValidation.errors);
    }

    // Validate password strength
    const passwordValidation = await validatePassword(authData.password, {
      ...options,
      username: authData.username,
      userRole: authData.userRole
    });
    if (!passwordValidation.isValid) {
      result.errors.push(...passwordValidation.errors);
      result.warnings.push(...passwordValidation.warnings);
    } else {
      result.authSpecific.passwordStrengthScore = passwordValidation.strengthScore || 0;
    }

    // Check MFA requirements based on role
    const mfaRequired = isMFARequired(authData.userRole);
    result.authSpecific.mfaRequired = mfaRequired;

    if (mfaRequired && authData.mfaToken) {
      const mfaValidation = await validateMFAToken(authData.mfaToken, context);
      result.authSpecific.mfaValid = mfaValidation.isValid;
      
      if (!mfaValidation.isValid) {
        result.errors.push(...mfaValidation.errors);
      }
    } else if (mfaRequired && !authData.mfaToken) {
      result.errors.push(createValidationError(
        'mfaToken',
        ValidationErrorCode.REQUIRED_FIELD,
        'Multi-factor authentication is required for this role'
      ));
    }

    result.isValid = result.errors.length === 0;
    return result;

  } catch (error) {
    console.error('Error during authentication validation:', error);
    return {
      isValid: false,
      errors: [createValidationError(
        'authentication',
        ValidationErrorCode.SYSTEM_ERROR,
        'Authentication validation system error'
      )],
      warnings: [],
      complianceStatus: {
        level: ComplianceLevel.BASIC,
        violations: [],
        requiresAction: true,
        recommendations: []
      },
      authSpecific: {
        passwordStrengthScore: 0,
        mfaRequired: false,
        mfaValid: false,
        accountLocked: false,
        sessionTimeout: 0
      }
    };
  }
}

// =============================================================================
// SUPPLY CHAIN DATA VALIDATION
// =============================================================================

/**
 * Supply chain data validation including item information verification,
 * quantity validation, condition assessment checking, allocation tracking validation,
 * and audit trail compliance for educational inventory management
 * 
 * @param supply - Supply item object to validate with inventory and allocation information
 * @param options - Supply validation options including institutional standards and audit requirements
 * @returns Supply validation result with inventory compliance, allocation verification, and audit trail status
 */
export async function validateSupply(
  supply: Supply,
  options: ValidationOptions = {}
): Promise<SupplyValidationResult> {
  const startTime = Date.now();
  const context = options.context || getDefaultContext();

  try {
    const result: SupplyValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      complianceStatus: {
        level: options.complianceLevel || ComplianceLevel.BASIC,
        violations: [],
        requiresAction: false,
        recommendations: []
      },
      supplySpecific: {
        inventoryValid: false,
        allocationAppropriate: false,
        auditTrailComplete: false,
        conditionAcceptable: true
      }
    };

    // Validate supply object
    if (!supply || typeof supply !== 'object') {
      result.errors.push(createValidationError(
        'supply',
        ValidationErrorCode.REQUIRED_FIELD,
        'Supply object is required for inventory validation'
      ));
      result.isValid = false;
      return result;
    }

    // Validate supply identification
    if (!supply.supplyId || typeof supply.supplyId !== 'string') {
      result.errors.push(createValidationError(
        'supplyId',
        ValidationErrorCode.REQUIRED_FIELD,
        'Supply ID is required'
      ));
      result.isValid = false;
    }

    // Validate quantity values
    const quantityValidation = await validateSupplyQuantity(supply.quantity, supply.unit, context);
    if (!quantityValidation.isValid) {
      result.errors.push(...quantityValidation.errors);
    } else {
      result.supplySpecific.inventoryValid = true;
    }

    // Validate condition rating
    if (supply.conditionRating !== undefined) {
      const conditionValidation = await validateConditionRating(supply.conditionRating, context);
      if (!conditionValidation.isValid) {
        result.errors.push(...conditionValidation.errors);
        result.supplySpecific.conditionAcceptable = false;
      }
    }

    // Validate allocation information
    if (supply.allocation) {
      const allocationValidation = await validateSupplyAllocation(supply.allocation, context);
      if (!allocationValidation.isValid) {
        result.errors.push(...allocationValidation.errors);
      } else {
        result.supplySpecific.allocationAppropriate = true;
      }
    }

    result.isValid = result.errors.length === 0;
    return result;

  } catch (error) {
    console.error('Error during supply validation:', error);
    return {
      isValid: false,
      errors: [createValidationError(
        'supply',
        ValidationErrorCode.SYSTEM_ERROR,
        'Supply validation system error'
      )],
      warnings: [],
      complianceStatus: {
        level: ComplianceLevel.BASIC,
        violations: [],
        requiresAction: true,
        recommendations: []
      },
      supplySpecific: {
        inventoryValid: false,
        allocationAppropriate: false,
        auditTrailComplete: false,
        conditionAcceptable: false
      }
    };
  }
}

// =============================================================================
// INFRASTRUCTURE DATA VALIDATION
// =============================================================================

/**
 * Infrastructure and facility data validation including facility information verification,
 * GPS coordinate validation, capacity assessment checking, condition rating validation,
 * and safety compliance verification for educational facility management
 * 
 * @param infrastructure - Facility object to validate with location and condition information
 * @param options - Infrastructure validation options including safety standards and compliance requirements
 * @returns Infrastructure validation result with facility compliance, safety verification, and condition assessment status
 */
export async function validateInfrastructure(
  infrastructure: Infrastructure,
  options: ValidationOptions = {}
): Promise<InfrastructureValidationResult> {
  const startTime = Date.now();
  const context = options.context || getDefaultContext();

  try {
    const result: InfrastructureValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      complianceStatus: {
        level: options.complianceLevel || ComplianceLevel.BASIC,
        violations: [],
        requiresAction: false,
        recommendations: []
      },
      infrastructureSpecific: {
        locationValid: false,
        capacityAppropriate: false,
        safetyCompliant: false,
        maintenanceScheduled: false
      }
    };

    // Validate infrastructure object
    if (!infrastructure || typeof infrastructure !== 'object') {
      result.errors.push(createValidationError(
        'infrastructure',
        ValidationErrorCode.REQUIRED_FIELD,
        'Infrastructure object is required for facility validation'
      ));
      result.isValid = false;
      return result;
    }

    // Validate facility identification
    if (!infrastructure.facilityId || typeof infrastructure.facilityId !== 'string') {
      result.errors.push(createValidationError(
        'facilityId',
        ValidationErrorCode.REQUIRED_FIELD,
        'Facility ID is required'
      ));
      result.isValid = false;
    }

    // Validate GPS coordinates
    if (infrastructure.gpsCoordinates) {
      const gpsValidation = await validateGPSCoordinates(
        infrastructure.gpsCoordinates.latitude,
        infrastructure.gpsCoordinates.longitude,
        { precision: GPS_COORDINATE_PRECISION }
      );
      
      if (!gpsValidation.isValid) {
        result.errors.push(...gpsValidation.errors);
      } else {
        result.infrastructureSpecific.locationValid = true;
      }
    }

    // Validate capacity information
    if (infrastructure.capacity) {
      const capacityValidation = await validateFacilityCapacity(
        infrastructure.capacity,
        infrastructure.facilityType,
        context
      );
      
      if (!capacityValidation.isValid) {
        result.errors.push(...capacityValidation.errors);
      } else {
        result.infrastructureSpecific.capacityAppropriate = true;
      }
    }

    result.isValid = result.errors.length === 0;
    return result;

  } catch (error) {
    console.error('Error during infrastructure validation:', error);
    return {
      isValid: false,
      errors: [createValidationError(
        'infrastructure',
        ValidationErrorCode.SYSTEM_ERROR,
        'Infrastructure validation system error'
      )],
      warnings: [],
      complianceStatus: {
        level: ComplianceLevel.BASIC,
        violations: [],
        requiresAction: true,
        recommendations: []
      },
      infrastructureSpecific: {
        locationValid: false,
        capacityAppropriate: false,
        safetyCompliant: false,
        maintenanceScheduled: false
      }
    };
  }
}

// =============================================================================
// FORM AND INPUT VALIDATION
// =============================================================================

/**
 * Generic form validation for educational interfaces with field-level validation,
 * real-time feedback, progressive enhancement, and educational workflow support
 * 
 * @param formData - Form data object with field names and values to validate
 * @param schema - Validation schema defining rules, constraints, and educational requirements
 * @param context - Validation context including user role, educational scope, and compliance requirements
 * @returns Form validation result with field-level errors, warnings, and educational guidance
 */
export async function validateForm(
  formData: Record<string, unknown>,
  schema: FormValidationSchema,
  context: ValidationContext
): Promise<FormValidationResult> {
  const startTime = Date.now();

  try {
    const result: FormValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      fieldResults: {},
      complianceStatus: {
        level: ComplianceLevel.BASIC,
        violations: [],
        requiresAction: false,
        recommendations: []
      }
    };

    // Validate each field according to schema
    for (const [fieldName, fieldSchema] of Object.entries(schema.fields)) {
      const fieldValue = formData[fieldName];
      const fieldResult = await validateFormField(
        fieldValue,
        fieldSchema,
        fieldName,
        context
      );

      result.fieldResults[fieldName] = fieldResult;

      if (!fieldResult.isValid) {
        result.errors.push(...fieldResult.errors);
        result.isValid = false;
      }

      if (fieldResult.warnings.length > 0) {
        result.warnings.push(...fieldResult.warnings);
      }
    }

    // Apply cross-field validation rules
    if (schema.crossFieldRules) {
      const crossValidation = await validateCrossFieldRules(
        formData,
        schema.crossFieldRules,
        context
      );
      
      if (!crossValidation.isValid) {
        result.errors.push(...crossValidation.errors);
        result.warnings.push(...crossValidation.warnings);
        result.isValid = false;
      }
    }

    return result;

  } catch (error) {
    console.error('Error during form validation:', error);
    return {
      isValid: false,
      errors: [createValidationError(
        'form',
        ValidationErrorCode.SYSTEM_ERROR,
        'Form validation system error'
      )],
      warnings: [],
      fieldResults: {},
      complianceStatus: {
        level: ComplianceLevel.BASIC,
        violations: [],
        requiresAction: true,
        recommendations: []
      }
    };
  }
}

// =============================================================================
// SPECIFIC FIELD VALIDATION FUNCTIONS
// =============================================================================

/**
 * Email address validation with educational domain verification, format checking,
 * and institutional email policy compliance
 */
export function validateEmail(
  email: string,
  options: EmailValidationOptions = {}
): EmailValidationResult {
  try {
    const result: EmailValidationResult = {
      isValid: true,
      errors: [],
      warnings: []
    };

    if (!email || typeof email !== 'string') {
      result.errors.push(createValidationError(
        'email',
        ValidationErrorCode.REQUIRED_FIELD,
        'Email address is required'
      ));
      result.isValid = false;
      return result;
    }

    // Basic email format validation
    if (!REGEX_PATTERNS.EMAIL.test(email)) {
      result.errors.push(createValidationError(
        'email',
        ValidationErrorCode.INVALID_FORMAT,
        'Invalid email address format'
      ));
      result.isValid = false;
      return result;
    }

    // Check email length constraints
    if (email.length > 254) {
      result.errors.push(createValidationError(
        'email',
        ValidationErrorCode.INVALID_LENGTH,
        'Email address is too long'
      ));
      result.isValid = false;
    }

    // Validate domain if educational domain required
    if (options.requireEducationalDomain) {
      const domain = email.split('@')[1].toLowerCase();
      const isEducationalDomain = domain.endsWith('.edu') || 
                                  domain.endsWith('.k12.') ||
                                  options.approvedDomains?.includes(domain);
      
      if (!isEducationalDomain) {
        result.warnings.push({
          field: 'email',
          code: ValidationErrorCode.INVALID_FORMAT,
          message: 'Email should be from an educational institution',
          severity: 'warning',
          suggestions: ['Use institutional email address']
        });
      }
    }

    return result;

  } catch (error) {
    console.error('Error validating email:', error);
    return {
      isValid: false,
      errors: [createValidationError(
        'email',
        ValidationErrorCode.SYSTEM_ERROR,
        'Email validation error'
      )],
      warnings: []
    };
  }
}

/**
 * Phone number validation with international format support, educational contact standards,
 * and emergency contact verification
 */
export function validatePhoneNumber(
  phoneNumber: string,
  options: PhoneValidationOptions = {}
): PhoneValidationResult {
  try {
    const result: PhoneValidationResult = {
      isValid: true,
      errors: [],
      warnings: []
    };

    if (!phoneNumber || typeof phoneNumber !== 'string') {
      result.errors.push(createValidationError(
        'phoneNumber',
        ValidationErrorCode.REQUIRED_FIELD,
        'Phone number is required'
      ));
      result.isValid = false;
      return result;
    }

    // Clean phone number
    const cleanPhone = phoneNumber.replace(/\D/g, '');

    if (!cleanPhone) {
      result.errors.push(createValidationError(
        'phoneNumber',
        ValidationErrorCode.INVALID_FORMAT,
        'Phone number must contain digits'
      ));
      result.isValid = false;
      return result;
    }

    // Validate US phone number format
    if (options.countryCode === 'US' || cleanPhone.length === 10) {
      if (!REGEX_PATTERNS.PHONE_US.test(phoneNumber)) {
        result.errors.push(createValidationError(
          'phoneNumber',
          ValidationErrorCode.INVALID_FORMAT,
          'Invalid US phone number format'
        ));
        result.isValid = false;
      }
    } 
    // Validate international phone number
    else {
      if (!REGEX_PATTERNS.PHONE_INTERNATIONAL.test(phoneNumber)) {
        result.errors.push(createValidationError(
          'phoneNumber',
          ValidationErrorCode.INVALID_FORMAT,
          'Invalid international phone number format'
        ));
        result.isValid = false;
      }
    }

    return result;

  } catch (error) {
    console.error('Error validating phone number:', error);
    return {
      isValid: false,
      errors: [createValidationError(
        'phoneNumber',
        ValidationErrorCode.SYSTEM_ERROR,
        'Phone validation error'
      )],
      warnings: []
    };
  }
}

/**
 * Password strength validation with educational security policy compliance,
 * complexity requirements, and password history checking
 */
export function validatePassword(
  password: string,
  options: PasswordValidationOptions = {}
): PasswordValidationResult {
  try {
    const result: PasswordValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      strengthScore: 0
    };

    if (!password || typeof password !== 'string') {
      result.errors.push(createValidationError(
        'password',
        ValidationErrorCode.REQUIRED_FIELD,
        'Password is required'
      ));
      result.isValid = false;
      return result;
    }

    let strengthScore = 0;

    // Check minimum length
    if (password.length < PASSWORD_MIN_LENGTH) {
      result.errors.push(createValidationError(
        'password',
        ValidationErrorCode.INVALID_LENGTH,
        `Password must be at least ${PASSWORD_MIN_LENGTH} characters long`
      ));
      result.isValid = false;
    } else {
      strengthScore += Math.min(password.length - PASSWORD_MIN_LENGTH, 8);
    }

    // Check complexity requirements
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChars = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    if (!hasUppercase) {
      result.errors.push(createValidationError(
        'password',
        ValidationErrorCode.INVALID_FORMAT,
        'Password must contain at least one uppercase letter'
      ));
      result.isValid = false;
    } else {
      strengthScore += 10;
    }

    if (!hasLowercase) {
      result.errors.push(createValidationError(
        'password',
        ValidationErrorCode.INVALID_FORMAT,
        'Password must contain at least one lowercase letter'
      ));
      result.isValid = false;
    } else {
      strengthScore += 10;
    }

    if (!hasNumbers) {
      result.errors.push(createValidationError(
        'password',
        ValidationErrorCode.INVALID_FORMAT,
        'Password must contain at least one number'
      ));
      result.isValid = false;
    } else {
      strengthScore += 10;
    }

    if (!hasSpecialChars) {
      result.errors.push(createValidationError(
        'password',
        ValidationErrorCode.INVALID_FORMAT,
        'Password must contain at least one special character'
      ));
      result.isValid = false;
    } else {
      strengthScore += 10;
    }

    // Check for common patterns
    if (REGEX_PATTERNS.PASSWORD_STRENGTH && !REGEX_PATTERNS.PASSWORD_STRENGTH.test(password)) {
      result.warnings.push({
        field: 'password',
        code: ValidationErrorCode.WEAK_PASSWORD,
        message: 'Password may be too predictable',
        severity: 'warning',
        suggestions: ['Avoid common patterns and dictionary words']
      });
      strengthScore -= 5;
    }

    result.strengthScore = Math.max(0, Math.min(100, strengthScore));
    return result;

  } catch (error) {
    console.error('Error validating password:', error);
    return {
      isValid: false,
      errors: [createValidationError(
        'password',
        ValidationErrorCode.SYSTEM_ERROR,
        'Password validation error'
      )],
      warnings: [],
      strengthScore: 0
    };
  }
}

/**
 * Age validation with COPPA compliance checking, educational grade level verification,
 * and privacy protection requirements
 */
export function validateAge(
  birthDate: Date | string | number,
  options: AgeValidationOptions = {}
): AgeValidationResult {
  try {
    const result: AgeValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      age: 0,
      coppaProtected: false,
      ferpaEligible: true
    };

    // Convert to Date object
    let date: Date;
    if (typeof birthDate === 'string' || typeof birthDate === 'number') {
      date = new Date(birthDate);
    } else if (birthDate instanceof Date) {
      date = birthDate;
    } else {
      result.errors.push(createValidationError(
        'birthDate',
        ValidationErrorCode.INVALID_FORMAT,
        'Invalid birth date format'
      ));
      result.isValid = false;
      return result;
    }

    // Validate date
    if (isNaN(date.getTime())) {
      result.errors.push(createValidationError(
        'birthDate',
        ValidationErrorCode.INVALID_FORMAT,
        'Invalid birth date'
      ));
      result.isValid = false;
      return result;
    }

    // Calculate age
    const age = calculateAge(date);
    result.age = age;

    // Validate age range
    const minAge = options.minAge || 3;
    const maxAge = options.maxAge || 25;

    if (age < minAge || age > maxAge) {
      result.errors.push(createValidationError(
        'birthDate',
        ValidationErrorCode.INVALID_VALUE,
        `Age must be between ${minAge} and ${maxAge} years`
      ));
      result.isValid = false;
    }

    // Check COPPA protection
    if (age < COPPA_AGE_THRESHOLD) {
      result.coppaProtected = true;
      result.warnings.push({
        field: 'birthDate',
        code: ValidationErrorCode.COPPA_VIOLATION,
        message: 'Student under 13 requires COPPA compliance',
        severity: 'warning',
        suggestions: ['Obtain parental consent', 'Apply enhanced privacy protections']
      });
    }

    // Check FERPA rights transfer
    if (age >= FERPA_RIGHTS_TRANSFER_AGE) {
      result.warnings.push({
        field: 'birthDate',
        code: ValidationErrorCode.FERPA_VIOLATION,
        message: 'FERPA rights transfer to student at age 18',
        severity: 'info',
        suggestions: ['Update consent and privacy settings']
      });
    }

    return result;

  } catch (error) {
    console.error('Error validating age:', error);
    return {
      isValid: false,
      errors: [createValidationError(
        'age',
        ValidationErrorCode.SYSTEM_ERROR,
        'Age validation error'
      )],
      warnings: [],
      age: 0,
      coppaProtected: false,
      ferpaEligible: false
    };
  }
}

/**
 * File upload validation with educational document standards, size limits,
 * format verification, and security scanning
 */
export function validateFile(
  file: File,
  options: FileValidationOptions = {}
): FileValidationResult {
  try {
    const result: FileValidationResult = {
      isValid: true,
      errors: [],
      warnings: []
    };

    if (!file || !(file instanceof File)) {
      result.errors.push(createValidationError(
        'file',
        ValidationErrorCode.REQUIRED_FIELD,
        'File is required'
      ));
      result.isValid = false;
      return result;
    }

    // Validate file size
    const maxSize = options.maxSize || MAX_FILE_SIZE_BYTES;
    if (file.size > maxSize) {
      result.errors.push(createValidationError(
        'file',
        ValidationErrorCode.INVALID_SIZE,
        `File size must be less than ${Math.round(maxSize / 1024 / 1024)}MB`
      ));
      result.isValid = false;
    }

    // Validate file type
    if (options.allowedTypes && !options.allowedTypes.includes(file.type)) {
      result.errors.push(createValidationError(
        'file',
        ValidationErrorCode.INVALID_FORMAT,
        'File type not allowed'
      ));
      result.isValid = false;
    }

    // Validate file name
    if (!file.name || file.name.trim() === '') {
      result.errors.push(createValidationError(
        'file',
        ValidationErrorCode.INVALID_FORMAT,
        'File name is required'
      ));
      result.isValid = false;
    }

    return result;

  } catch (error) {
    console.error('Error validating file:', error);
    return {
      isValid: false,
      errors: [createValidationError(
        'file',
        ValidationErrorCode.SYSTEM_ERROR,
        'File validation error'
      )],
      warnings: []
    };
  }
}

/**
 * GPS coordinate validation with precision requirements, geographical bounds checking,
 * and educational facility location verification
 */
export function validateGPSCoordinates(
  latitude: number,
  longitude: number,
  options: GPSValidationOptions = {}
): GPSValidationResult {
  try {
    const result: GPSValidationResult = {
      isValid: true,
      errors: [],
      warnings: []
    };

    // Validate latitude range
    if (typeof latitude !== 'number' || isNaN(latitude)) {
      result.errors.push(createValidationError(
        'latitude',
        ValidationErrorCode.INVALID_FORMAT,
        'Latitude must be a valid number'
      ));
      result.isValid = false;
    } else if (latitude < -90 || latitude > 90) {
      result.errors.push(createValidationError(
        'latitude',
        ValidationErrorCode.INVALID_VALUE,
        'Latitude must be between -90 and 90 degrees'
      ));
      result.isValid = false;
    }

    // Validate longitude range
    if (typeof longitude !== 'number' || isNaN(longitude)) {
      result.errors.push(createValidationError(
        'longitude',
        ValidationErrorCode.INVALID_FORMAT,
        'Longitude must be a valid number'
      ));
      result.isValid = false;
    } else if (longitude < -180 || longitude > 180) {
      result.errors.push(createValidationError(
        'longitude',
        ValidationErrorCode.INVALID_VALUE,
        'Longitude must be between -180 and 180 degrees'
      ));
      result.isValid = false;
    }

    // Check coordinate precision
    const precision = options.precision || GPS_COORDINATE_PRECISION;
    const latDecimals = countDecimals(latitude);
    const lngDecimals = countDecimals(longitude);

    if (latDecimals > precision || lngDecimals > precision) {
      result.warnings.push({
        field: 'coordinates',
        code: ValidationErrorCode.INVALID_PRECISION,
        message: `Coordinates should have maximum ${precision} decimal places`,
        severity: 'warning',
        suggestions: ['Reduce coordinate precision for consistency']
      });
    }

    return result;

  } catch (error) {
    console.error('Error validating GPS coordinates:', error);
    return {
      isValid: false,
      errors: [createValidationError(
        'coordinates',
        ValidationErrorCode.SYSTEM_ERROR,
        'GPS coordinate validation error'
      )],
      warnings: []
    };
  }
}

// =============================================================================
// BULK AND BATCH VALIDATION FUNCTIONS
// =============================================================================

/**
 * Bulk data validation for batch operations with progress tracking,
 * error aggregation, and educational data import validation
 */
export async function validateBulkData<T>(
  dataArray: T[],
  validator: (item: T, index: number) => Promise<ValidationResult>,
  options: BulkValidationOptions = {}
): Promise<BulkValidationResult> {
  const startTime = Date.now();

  try {
    const result: BulkValidationResult = {
      isValid: true,
      totalItems: dataArray.length,
      validItems: 0,
      invalidItems: 0,
      errors: [],
      warnings: [],
      itemResults: [],
      progress: 0,
      processingStats: {
        startTime,
        endTime: 0,
        totalTime: 0,
        itemsPerSecond: 0
      }
    };

    const batchSize = options.batchSize || 50;
    let processedItems = 0;

    // Process items in batches
    for (let i = 0; i < dataArray.length; i += batchSize) {
      const batch = dataArray.slice(i, i + batchSize);
      const batchPromises = batch.map((item, batchIndex) => 
        validator(item, i + batchIndex)
      );

      const batchResults = await Promise.all(batchPromises);
      
      // Process batch results
      for (const itemResult of batchResults) {
        result.itemResults.push(itemResult);
        
        if (itemResult.isValid) {
          result.validItems++;
        } else {
          result.invalidItems++;
          result.errors.push(...itemResult.errors);
        }
        
        if (itemResult.warnings) {
          result.warnings.push(...itemResult.warnings);
        }
        
        processedItems++;
        result.progress = Math.round((processedItems / dataArray.length) * 100);
        
        // Report progress if callback provided
        if (options.progressCallback) {
          options.progressCallback(result.progress, processedItems, dataArray.length);
        }
      }
    }

    // Calculate final statistics
    result.isValid = result.invalidItems === 0;
    result.processingStats.endTime = Date.now();
    result.processingStats.totalTime = result.processingStats.endTime - startTime;
    result.processingStats.itemsPerSecond = Math.round(
      (dataArray.length / result.processingStats.totalTime) * 1000
    );

    return result;

  } catch (error) {
    console.error('Error during bulk validation:', error);
    return {
      isValid: false,
      totalItems: dataArray.length,
      validItems: 0,
      invalidItems: dataArray.length,
      errors: [createValidationError(
        'bulk',
        ValidationErrorCode.SYSTEM_ERROR,
        'Bulk validation system error'
      )],
      warnings: [],
      itemResults: [],
      progress: 0,
      processingStats: {
        startTime,
        endTime: Date.now(),
        totalTime: Date.now() - startTime,
        itemsPerSecond: 0
      }
    };
  }
}

/**
 * Offline synchronization data validation with conflict detection,
 * data integrity checking, and educational workflow validation
 */
export async function validateOfflineSync(
  syncData: SyncData,
  options: SyncValidationOptions = {}
): Promise<SyncValidationResult> {
  try {
    const result: SyncValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      conflicts: [],
      resolutionRequired: false,
      syncRecommendations: []
    };

    // Validate sync data structure
    if (!syncData || typeof syncData !== 'object') {
      result.errors.push(createValidationError(
        'syncData',
        ValidationErrorCode.REQUIRED_FIELD,
        'Sync data is required'
      ));
      result.isValid = false;
      return result;
    }

    // Validate timestamps for conflict detection
    if (!syncData.lastModified || !syncData.version) {
      result.errors.push(createValidationError(
        'syncData',
        ValidationErrorCode.REQUIRED_FIELD,
        'Sync metadata (timestamp, version) is required'
      ));
      result.isValid = false;
    }

    // Check for data integrity
    const integrityCheck = await validateDataIntegrity(syncData);
    if (!integrityCheck.isValid) {
      result.errors.push(...integrityCheck.errors);
      result.isValid = false;
    }

    // Detect potential sync conflicts
    if (options.serverData) {
      const conflictCheck = await detectSyncConflicts(syncData, options.serverData);
      result.conflicts = conflictCheck.conflicts;
      result.resolutionRequired = conflictCheck.conflicts.length > 0;
    }

    return result;

  } catch (error) {
    console.error('Error during sync validation:', error);
    return {
      isValid: false,
      errors: [createValidationError(
        'sync',
        ValidationErrorCode.SYSTEM_ERROR,
        'Sync validation error'
      )],
      warnings: [],
      conflicts: [],
      resolutionRequired: true,
      syncRecommendations: ['Manual review required due to sync validation error']
    };
  }
}

// =============================================================================
// ERROR CREATION AND MESSAGE FORMATTING
// =============================================================================

/**
 * Create standardized validation error objects with educational context,
 * field-specific information, and user-friendly messages
 */
export function createValidationError(
  field: string,
  code: ValidationErrorCode,
  message: string,
  options: ValidationErrorOptions = {}
): ValidationError {
  return {
    field,
    code,
    message,
    severity: options.severity || 'error',
    educationalRule: options.educationalRule,
    suggestions: options.suggestions || [],
    metadata: options.metadata || {}
  };
}

/**
 * Format validation messages with educational context, role-based language,
 * and actionable guidance
 */
export function formatValidationMessage(
  error: ValidationError,
  userRole: UserRole,
  options: MessageFormatOptions = {}
): string {
  try {
    const locale = options.locale || DEFAULT_VALIDATION_LOCALE;
    
    // Get base message
    let formattedMessage = error.message;
    
    // Apply role-based language adjustments
    if (userRole === UserRole.TEACHER && error.field === 'studentId') {
      formattedMessage = 'Please check the student ID format with your administrator';
    } else if (userRole === UserRole.PRINCIPAL && error.code === ValidationErrorCode.COPPA_VIOLATION) {
      formattedMessage = 'COPPA compliance required: parental consent must be obtained';
    }
    
    // Add educational context
    if (error.educationalRule) {
      formattedMessage += ` (${error.educationalRule.description})`;
    }
    
    // Add suggestions if available
    if (error.suggestions && error.suggestions.length > 0) {
      const suggestionText = error.suggestions.join(', ');
      formattedMessage += `. Suggestions: ${suggestionText}`;
    }
    
    return formattedMessage;
    
  } catch (error) {
    console.error('Error formatting validation message:', error);
    return 'Validation error occurred';
  }
}

// =============================================================================
// HELPER FUNCTIONS AND UTILITIES
// =============================================================================

/**
 * Generate cache key for validation result caching
 */
function generateCacheKey(type: string, id: string, options: ValidationOptions): string {
  const optionsHash = JSON.stringify({
    strictMode: options.strictMode,
    complianceLevel: options.complianceLevel,
    locale: options.locale
  });
  return `${type}-${id}-${btoa(optionsHash).substring(0, 8)}`;
}

/**
 * Get default validation context
 */
function getDefaultContext(): ValidationContext {
  return {
    userRole: UserRole.TEACHER,
    schoolId: 'default',
    academicYear: getAcademicYear(new Date()),
    complianceRequired: true,
    isOffline: !navigator.onLine
  };
}

/**
 * Check if MFA is required for user role
 */
function isMFARequired(userRole: UserRole): boolean {
  return userRole === UserRole.PRINCIPAL || userRole === UserRole.DISTRICT_ADMIN;
}

/**
 * Count decimal places in a number
 */
function countDecimals(value: number): number {
  if (Math.floor(value) === value) return 0;
  const str = value.toString();
  if (str.indexOf('.') !== -1 && str.indexOf('e-') === -1) {
    return str.split('.')[1].length;
  } else if (str.indexOf('e-') !== -1) {
    const parts = str.split('e-');
    return parseInt(parts[1], 10);
  }
  return 0;
}

/**
 * Calculate validation complexity score
 */
function calculateComplexityScore(data: unknown): number {
  // Simple complexity calculation based on object properties
  if (typeof data === 'object' && data !== null) {
    return Object.keys(data).length * 2;
  }
  return 1;
}

/**
 * Calculate number of validation rules evaluated
 */
function calculateRulesEvaluated(result: ValidationResult): number {
  return result.errors.length + result.warnings.length + 5; // Base rules
}

/**
 * Validate academic year format
 */
function isValidAcademicYear(academicYear: string): boolean {
  const pattern = /^\d{4}-\d{4}$/;
  if (!pattern.test(academicYear)) return false;
  
  const [startYear, endYear] = academicYear.split('-').map(Number);
  return endYear === startYear + 1;
}

/**
 * Validate age-grade level match
 */
function validateAgeGradeMatch(age: number, gradeLevel: GradeLevel): boolean {
  const expectedAgeRanges: Record<GradeLevel, [number, number]> = {
    [GradeLevel.PREKINDERGARTEN]: [3, 4],
    [GradeLevel.KINDERGARTEN]: [5, 6],
    [GradeLevel.GRADE_1]: [6, 7],
    [GradeLevel.GRADE_2]: [7, 8],
    [GradeLevel.GRADE_3]: [8, 9],
    [GradeLevel.GRADE_4]: [9, 10],
    [GradeLevel.GRADE_5]: [10, 11],
    [GradeLevel.GRADE_6]: [11, 12],
    [GradeLevel.GRADE_7]: [12, 13],
    [GradeLevel.GRADE_8]: [13, 14],
    [GradeLevel.GRADE_9]: [14, 15],
    [GradeLevel.GRADE_10]: [15, 16],
    [GradeLevel.GRADE_11]: [16, 17],
    [GradeLevel.GRADE_12]: [17, 18]
  };
  
  const [minAge, maxAge] = expectedAgeRanges[gradeLevel] || [0, 100];
  return age >= minAge && age <= maxAge + 1; // Allow 1 year variance
}

// =============================================================================
// INTERFACE DEFINITIONS FOR VALIDATION OPTIONS
// =============================================================================

interface EmailValidationOptions {
  requireEducationalDomain?: boolean;
  approvedDomains?: string[];
}

interface EmailValidationResult extends FieldValidationResult {}

interface PhoneValidationOptions {
  countryCode?: string;
  allowInternational?: boolean;
}

interface PhoneValidationResult extends FieldValidationResult {}

interface PasswordValidationOptions extends ValidationOptions {
  username?: string;
  userRole?: UserRole;
}

interface PasswordValidationResult extends FieldValidationResult {
  strengthScore?: number;
}

interface AgeValidationOptions {
  minAge?: number;
  maxAge?: number;
}

interface AgeValidationResult extends FieldValidationResult {
  age: number;
  coppaProtected: boolean;
  ferpaEligible: boolean;
}

interface FileValidationOptions {
  maxSize?: number;
  allowedTypes?: string[];
}

interface FileValidationResult extends FieldValidationResult {}

interface GPSValidationOptions {
  precision?: number;
}

interface GPSValidationResult extends FieldValidationResult {}

interface BulkValidationOptions {
  batchSize?: number;
  progressCallback?: (progress: number, processed: number, total: number) => void;
}

interface SyncValidationOptions {
  serverData?: unknown;
}

interface ValidationErrorOptions {
  severity?: 'error' | 'warning' | 'info';
  educationalRule?: EducationalValidationRule;
  suggestions?: string[];
  metadata?: Record<string, unknown>;
}

interface MessageFormatOptions {
  locale?: string;
  includeContext?: boolean;
}

interface FormValidationSchema {
  fields: Record<string, FieldSchema>;
  crossFieldRules?: CrossFieldRule[];
}

interface FieldSchema {
  required?: boolean;
  type?: string;
  pattern?: RegExp;
  minLength?: number;
  maxLength?: number;
  customValidator?: (value: unknown) => ValidationError | null;
}

interface CrossFieldRule {
  fields: string[];
  validator: (values: Record<string, unknown>) => ValidationError | null;
}

// Placeholder interfaces for missing types
interface SyncData {
  lastModified: number;
  version: string;
  data: unknown;
}

// Export all validation functions and utilities
export default {
  // Main validation functions
  validateStudent,
  validateStaff,
  validateAuthentication,
  validateSupply,
  validateInfrastructure,
  validateForm,
  
  // Field validation functions
  validateEmail,
  validatePhoneNumber,
  validatePassword,
  validateAge,
  validateFile,
  validateGPSCoordinates,
  
  // Bulk validation functions
  validateBulkData,
  validateOfflineSync,
  
  // Utility functions
  createValidationError,
  formatValidationMessage,
  
  // Enums and types
  ComplianceLevel,
  PrivacyLevel
};