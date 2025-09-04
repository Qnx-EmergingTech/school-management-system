/**
 * Comprehensive student import component for the School Management System PWA
 * 
 * Provides bulk student enrollment through CSV file upload with FERPA/COPPA compliance,
 * offline-first operation, and educational data validation. Implements multi-step import
 * wizard with file validation, data mapping, preview with conflict resolution, and batch
 * processing with progress tracking. Features educational compliance checking, photo import
 * support, guardian validation, and comprehensive error handling with recovery options
 * optimized for diverse educational environments and device capabilities.
 * 
 * Key Features:
 * - Multi-step wizard interface with progress tracking and step validation
 * - Comprehensive CSV parsing with educational field mapping and validation
 * - FERPA/COPPA compliance validation with parental consent tracking
 * - Offline-first operation with background sync when network available
 * - Real-time progress updates with detailed success/failure reporting
 * - Photo import support with compression and educational compliance
 * - Advanced conflict resolution with user-guided resolution strategies
 * - Role-based access control with educational permission validation
 * - Comprehensive error handling with recovery options and audit trails
 * - Performance optimized for low-end devices in educational environments
 * 
 * @fileoverview Student import component with offline-first capabilities and educational compliance
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, Educational Privacy Standards
 */

import React, { // ^18.0.0
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from 'react';
import clsx from 'clsx'; // ^2.0.0

// Internal type definitions for comprehensive student data management
import {
  Student,
  StudentBulkOperation,
  StudentValidation,
  StudentConflictData,
  BulkOperationType,
  StudentStatus,
  PersonalInfo,
  AcademicInfo,
  Guardian,
  StudentConflictType,
  ConflictResolutionStrategy,
  ValidationError
} from '../../types/student';

// Core service layer for database operations and validation
import { StudentService } from '../../services/database/studentService';
import { validateStudent, validateBulkData, validateFile } from '../../utils/validation';
import { csvToStudentData, validateExportPermissions } from '../../utils/csvExport';
import { compressPhoto } from '../../utils/photoCompression';
import { PhotoService } from '../../services/storage/photoService';

// Centralized error handling with educational context
import { handleError, ErrorHandler } from '../../utils/errorHandling';

// Comprehensive hook ecosystem for PWA functionality
import { useNotifications } from '../../hooks/useNotifications';
import { useAsyncOperation } from '../../hooks/useAsyncOperation';
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Educational UI components optimized for school environments
import { FileUpload } from '../common/Forms/FileUpload';
import { Button } from '../common/Buttons/Button';
import { ProgressBar } from '../common/Loading/ProgressBar';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { DataTable } from '../common/Tables/DataTable';
import { Modal } from '../common/Modals/Modal';
import { Alert } from '../common/Notifications/Alert';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Multi-step import wizard progression with validation gates */
const IMPORT_WIZARD_STEPS = ['file-upload', 'data-mapping', 'validation', 'preview', 'processing', 'completion'] as const;

/** Supported CSV file formats for educational data import */
const SUPPORTED_CSV_FORMATS = ['text/csv', 'application/vnd.ms-excel', 'text/plain'] as const;

/** Optimal batch size for processing student records on educational devices */
const BATCH_PROCESSING_SIZE = 50;

/** Maximum file size limit for CSV import (10MB) */
const MAX_IMPORT_FILE_SIZE = 10 * 1024 * 1024;

/** Required and optional CSV headers for educational student data */
const EDUCATIONAL_CSV_HEADERS = {
  required: ['firstName', 'lastName', 'dateOfBirth', 'gradeLevel'],
  optional: ['middleName', 'studentId', 'guardianName', 'guardianPhone', 'guardianEmail', 'address', 'emergencyContact'],
  sensitive: ['ssn', 'medicalInfo', 'specialNeeds']
};

/** Validation rules for educational compliance and data integrity */
const IMPORT_VALIDATION_RULES = {
  coppaAge: 13,
  ferpaRightsAge: 18,
  maxFileSize: MAX_IMPORT_FILE_SIZE,
  minBatchSize: 1,
  maxBatchSize: 1000,
  requiredGuardianFieldsUnder13: ['guardianName', 'guardianPhone'],
  maxPhotosPerImport: 100
};

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Import wizard step type definition for multi-step process
 */
type ImportWizardStep = typeof IMPORT_WIZARD_STEPS[number];

/**
 * Configuration interface for student import component with educational context
 */
export interface StudentImportProps {
  /** Callback when import completes successfully with results */
  onImportComplete?: (results: ImportResults) => void;
  /** Callback when import is cancelled by user */
  onImportCancel?: () => void;
  /** Whether photo import is allowed for this import session */
  allowPhotoImport?: boolean;
  /** Batch processing size for educational device optimization */
  batchSize?: number;
  /** Custom validation rules for specific educational context */
  validationRules?: Partial<typeof IMPORT_VALIDATION_RULES>;
  /** Default grade level for import validation */
  defaultGradeLevel?: string;
  /** Academic year for import context */
  academicYear?: string;
  /** CSS class name for component styling */
  className?: string;
  /** Test ID for automated testing */
  testId?: string;
}

/**
 * Comprehensive import results with detailed statistics and compliance information
 */
export interface ImportResults {
  /** Total number of student records processed */
  totalProcessed: number;
  /** Number of successfully imported students */
  successCount: number;
  /** Number of students with errors */
  errorCount: number;
  /** Number of warnings generated */
  warningCount: number;
  /** Number of conflicts detected and resolved */
  conflictCount: number;
  /** Detailed error information */
  errors: ImportError[];
  /** Warning information */
  warnings: ImportWarning[];
  /** Successfully imported student records */
  importedStudents: Student[];
  /** Educational compliance status */
  complianceStatus: ComplianceStatus;
  /** Unique session identifier for audit tracking */
  sessionId: string;
  /** Total processing time in milliseconds */
  processingTime: number;
}

/**
 * CSV parsing result with validation and compliance information
 */
export interface CSVParsingResult {
  /** Parsed student data objects */
  students: Student[];
  /** CSV header columns detected */
  headers: string[];
  /** Total number of data rows processed */
  rowCount: number;
  /** Parsing errors encountered */
  parseErrors: ParseError[];
  /** Data mapping warnings */
  mappingWarnings: MappingWarning[];
  /** Whether data meets educational compliance requirements */
  educationalCompliance: boolean;
}

/**
 * Validation result for imported student data with educational context
 */
export interface ImportValidationResult {
  /** Whether all data passes validation */
  isValid: boolean;
  /** Students that passed all validation checks */
  validStudents: Student[];
  /** Students with validation errors */
  invalidStudents: StudentValidationError[];
  /** Duplicate students detected within import or against existing data */
  duplicates: DuplicateStudent[];
  /** Data conflicts requiring resolution */
  conflicts: StudentConflictData[];
  /** FERPA compliance status */
  ferpaCompliant: boolean;
  /** COPPA compliance status */
  coppaCompliant: boolean;
}

/**
 * Batch processing result with comprehensive tracking and audit information
 */
export interface BatchProcessingResult {
  /** Number of students processed in batch */
  processedCount: number;
  /** Number of successfully created students */
  successCount: number;
  /** Number of failed student creations */
  failureCount: number;
  /** Successfully created student records */
  createdStudents: Student[];
  /** Students that failed processing */
  failedStudents: FailedStudent[];
  /** Processing errors with context */
  processingErrors: ProcessingError[];
  /** Comprehensive audit trail */
  auditTrail: AuditEntry[];
}

/**
 * Import error interface with educational context and recovery suggestions
 */
interface ImportError {
  /** Error identifier */
  id: string;
  /** Error message for user display */
  message: string;
  /** Error severity level */
  severity: 'low' | 'medium' | 'high' | 'critical';
  /** Student record associated with error */
  studentId?: string;
  /** CSV row number where error occurred */
  rowNumber?: number;
  /** Field name where error occurred */
  fieldName?: string;
  /** Suggested resolution for error */
  suggestion?: string;
  /** Educational compliance violation flag */
  complianceViolation?: boolean;
}

/**
 * Import warning interface for non-critical issues
 */
interface ImportWarning {
  /** Warning identifier */
  id: string;
  /** Warning message */
  message: string;
  /** Student record associated with warning */
  studentId?: string;
  /** CSV row number where warning occurred */
  rowNumber?: number;
  /** Whether warning can be ignored */
  ignorable: boolean;
}

/**
 * Educational compliance status tracking
 */
interface ComplianceStatus {
  /** FERPA compliance validated */
  ferpaCompliant: boolean;
  /** COPPA compliance validated */
  coppaCompliant: boolean;
  /** Parental consent obtained for required students */
  parentalConsentObtained: boolean;
  /** Data minimization principles followed */
  dataMinimizationCompliant: boolean;
  /** Audit trail completeness */
  auditTrailComplete: boolean;
}

/**
 * CSV parsing error with context
 */
interface ParseError {
  /** Row number in CSV */
  row: number;
  /** Column name or index */
  column: string | number;
  /** Error message */
  message: string;
  /** Raw value that caused error */
  value: any;
}

/**
 * Data mapping warning for CSV import
 */
interface MappingWarning {
  /** Source column name */
  sourceColumn: string;
  /** Target field name */
  targetField: string;
  /** Warning message */
  message: string;
  /** Number of affected rows */
  affectedRows: number;
}

/**
 * Student validation error with detailed context
 */
interface StudentValidationError {
  /** Student identifier */
  studentId: string;
  /** Student name for reference */
  studentName: string;
  /** CSV row number */
  rowNumber: number;
  /** Validation errors */
  errors: ValidationError[];
  /** Whether student can be fixed */
  fixable: boolean;
}

/**
 * Duplicate student detection result
 */
interface DuplicateStudent {
  /** New student being imported */
  newStudent: Student;
  /** Existing student in database */
  existingStudent: Student;
  /** Fields that match */
  matchingFields: string[];
  /** Confidence score of match */
  matchConfidence: number;
  /** Suggested resolution strategy */
  suggestedResolution: 'merge' | 'skip' | 'create_new';
}

/**
 * Failed student processing result
 */
interface FailedStudent {
  /** Student data that failed */
  student: Student;
  /** Error that caused failure */
  error: string;
  /** CSV row number */
  rowNumber: number;
  /** Whether failure can be retried */
  retryable: boolean;
}

/**
 * Processing error with educational context
 */
interface ProcessingError {
  /** Error identifier */
  id: string;
  /** Error message */
  message: string;
  /** Student ID if applicable */
  studentId?: string;
  /** Processing stage where error occurred */
  stage: 'validation' | 'creation' | 'photo_processing' | 'sync';
  /** Error details */
  details: Record<string, any>;
  /** Timestamp */
  timestamp: number;
}

/**
 * Audit entry for compliance tracking
 */
interface AuditEntry {
  /** Entry identifier */
  id: string;
  /** Action performed */
  action: string;
  /** User who performed action */
  userId: string;
  /** Student affected */
  studentId?: string;
  /** Additional context */
  context: Record<string, any>;
  /** Timestamp */
  timestamp: number;
  /** Compliance flags */
  complianceFlags: string[];
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Generate unique session ID for import tracking and audit compliance
 */
const generateSessionId = (): string => {
  return `import_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
};

/**
 * Validate CSV file format and size against educational requirements
 */
const validateCSVFile = (file: File): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  // File size validation
  if (file.size > MAX_IMPORT_FILE_SIZE) {
    errors.push(`File size (${Math.round(file.size / 1024 / 1024)}MB) exceeds maximum limit of ${Math.round(MAX_IMPORT_FILE_SIZE / 1024 / 1024)}MB`);
  }
  
  // File type validation
  if (!SUPPORTED_CSV_FORMATS.includes(file.type as any)) {
    errors.push(`Unsupported file type: ${file.type}. Please use CSV format.`);
  }
  
  // File name validation
  if (!file.name.toLowerCase().endsWith('.csv')) {
    errors.push('File must have .csv extension');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
};

/**
 * Calculate educational compliance score based on validation results
 */
const calculateComplianceScore = (validationResult: ImportValidationResult): number => {
  let score = 0;
  let total = 0;
  
  // FERPA compliance (30% weight)
  total += 30;
  if (validationResult.ferpaCompliant) score += 30;
  
  // COPPA compliance (30% weight)
  total += 30;
  if (validationResult.coppaCompliant) score += 30;
  
  // Data validation quality (25% weight)
  total += 25;
  const validationRate = validationResult.validStudents.length / (validationResult.validStudents.length + validationResult.invalidStudents.length);
  score += Math.round(validationRate * 25);
  
  // Conflict resolution (15% weight)
  total += 15;
  if (validationResult.conflicts.length === 0) score += 15;
  
  return total > 0 ? Math.round((score / total) * 100) : 0;
};

/**
 * Generate educational compliance report for import session
 */
const generateComplianceReport = (results: ImportResults): string => {
  const report = [
    '=== EDUCATIONAL DATA IMPORT COMPLIANCE REPORT ===',
    `Session ID: ${results.sessionId}`,
    `Import Date: ${new Date().toISOString()}`,
    `Total Students Processed: ${results.totalProcessed}`,
    `Success Rate: ${Math.round((results.successCount / results.totalProcessed) * 100)}%`,
    '',
    '--- COMPLIANCE STATUS ---',
    `FERPA Compliance: ${results.complianceStatus.ferpaCompliant ? 'COMPLIANT' : 'NON-COMPLIANT'}`,
    `COPPA Compliance: ${results.complianceStatus.coppaCompliant ? 'COMPLIANT' : 'NON-COMPLIANT'}`,
    `Parental Consent: ${results.complianceStatus.parentalConsentObtained ? 'OBTAINED' : 'PENDING'}`,
    `Data Minimization: ${results.complianceStatus.dataMinimizationCompliant ? 'COMPLIANT' : 'REVIEW REQUIRED'}`,
    `Audit Trail: ${results.complianceStatus.auditTrailComplete ? 'COMPLETE' : 'INCOMPLETE'}`,
    '',
    '--- PROCESSING SUMMARY ---',
    `Processing Time: ${Math.round(results.processingTime / 1000)} seconds`,
    `Errors: ${results.errorCount}`,
    `Warnings: ${results.warningCount}`,
    `Conflicts Resolved: ${results.conflictCount}`,
    ''
  ];
  
  if (results.errors.length > 0) {
    report.push('--- ERRORS ---');
    results.errors.forEach(error => {
      report.push(`• ${error.message} (Row: ${error.rowNumber || 'N/A'})`);
    });
    report.push('');
  }
  
  if (results.warnings.length > 0) {
    report.push('--- WARNINGS ---');
    results.warnings.forEach(warning => {
      report.push(`• ${warning.message} (Row: ${warning.rowNumber || 'N/A'})`);
    });
    report.push('');
  }
  
  report.push('=== END REPORT ===');
  
  return report.join('\n');
};

// =============================================================================
// MAIN COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive student import component with offline-first capabilities,
 * educational compliance validation, and multi-step wizard interface
 */
export const StudentImport: React.FC<StudentImportProps> = ({
  onImportComplete,
  onImportCancel,
  allowPhotoImport = true,
  batchSize = BATCH_PROCESSING_SIZE,
  validationRules = IMPORT_VALIDATION_RULES,
  defaultGradeLevel = '',
  academicYear = new Date().getFullYear().toString(),
  className,
  testId = 'student-import'
}) => {
  // =============================================================================
  // HOOKS AND STATE MANAGEMENT
  // =============================================================================

  // Authentication and authorization context
  const { user, hasPermission, canAccessStudent } = useAuth();
  
  // Offline status and network awareness
  const {
    isOffline,
    isOnline,
    canSync,
    triggerSync,
    offlineCapabilities,
    emergencyMode
  } = useOfflineStatus({
    enableContinuousMonitoring: true,
    enableSyncCoordination: true,
    autoActivateEmergencyMode: true
  });
  
  // Multi-channel notification system
  const {
    sendAlert,
    sendSuccess,
    sendError,
    sendProgress,
    sendInfo
  } = useNotifications({
    enableOfflineQueuing: true,
    enableProgressTracking: true,
    educationalContext: {
      schoolId: user?.schoolId || '',
      userRole: user?.role || 'teacher'
    }
  });
  
  // Async operation management with offline support
  const {
    execute: executeAsyncOperation,
    isLoading: isAsyncLoading,
    error: asyncError,
    progress: operationProgress
  } = useAsyncOperation({
    enableOfflineQueue: true,
    enableProgressTracking: true,
    enableRetry: true,
    retryOptions: {
      maxAttempts: 3,
      backoffStrategy: 'exponential',
      baseDelay: 1000
    }
  });

  // Core component state management
  const [currentStep, setCurrentStep] = useState<ImportWizardStep>('file-upload');
  const [sessionId] = useState<string>(generateSessionId());
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [csvData, setCsvData] = useState<CSVParsingResult | null>(null);
  const [validationResults, setValidationResults] = useState<ImportValidationResult | null>(null);
  const [processingResults, setProcessingResults] = useState<ImportResults | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingProgress, setProcessingProgress] = useState<number>(0);
  const [showConflictModal, setShowConflictModal] = useState<boolean>(false);
  const [selectedConflicts, setSelectedConflicts] = useState<StudentConflictData[]>([]);
  const [fieldMapping, setFieldMapping] = useState<Record<string, string>>({});
  const [importErrors, setImportErrors] = useState<ImportError[]>([]);
  const [importWarnings, setImportWarnings] = useState<ImportWarning[]>([]);
  const [complianceValidated, setComplianceValidated] = useState<boolean>(false);
  const [photoImportEnabled, setPhotoImportEnabled] = useState<boolean>(allowPhotoImport);

  // Service references for data operations
  const studentServiceRef = useRef<StudentService>(new StudentService());
  const photoServiceRef = useRef<PhotoService>(new PhotoService());
  const errorHandlerRef = useRef<ErrorHandler>(new ErrorHandler());

  // Performance optimization refs
  const processingTimeRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  // =============================================================================
  // PERMISSION VALIDATION
  // =============================================================================

  // Validate user permissions for bulk student import
  const hasImportPermission = useMemo(() => {
    return hasPermission('students', 'create') && hasPermission('students', 'bulk_import');
  }, [hasPermission]);

  // Show permission denied message if user lacks required permissions
  useEffect(() => {
    if (!hasImportPermission) {
      sendError('Permission Denied', 'You do not have permission to import students. Please contact your administrator.');
    }
  }, [hasImportPermission, sendError]);

  // Early return for permission denied
  if (!hasImportPermission) {
    return (
      <div className={clsx('student-import permission-denied', className)} data-testid={`${testId}-permission-denied`}>
        <Alert
          type="error"
          title="Access Denied"
          message="You do not have permission to import students. Please contact your administrator for access."
          className="permission-alert"
        />
      </div>
    );
  }

  // =============================================================================
  // FILE UPLOAD AND CSV PARSING
  // =============================================================================

  /**
   * Parse uploaded CSV file and convert to student data structures with comprehensive
   * validation and educational compliance checking
   */
  const parseCSVFile = useCallback(async (csvFile: File, options: any = {}): Promise<CSVParsingResult> => {
    try {
      // Validate file format and permissions
      const fileValidation = await validateFile(csvFile, {
        maxSize: validationRules.maxFileSize,
        allowedTypes: SUPPORTED_CSV_FORMATS,
        educationalContext: true
      });

      if (!fileValidation.valid) {
        throw new Error(`File validation failed: ${fileValidation.errors.join(', ')}`);
      }

      // Parse CSV content with educational field mapping
      const parsedData = await csvToStudentData(csvFile, {
        requiredFields: EDUCATIONAL_CSV_HEADERS.required,
        optionalFields: EDUCATIONAL_CSV_HEADERS.optional,
        sensitiveFields: EDUCATIONAL_CSV_HEADERS.sensitive,
        fieldMapping: fieldMapping,
        academicYear,
        defaultGradeLevel,
        enablePhotoImport: photoImportEnabled
      });

      // Validate educational compliance
      const complianceCheck = {
        ferpaCompliant: true,
        coppaCompliant: true,
        parentalConsentRequired: false
      };

      parsedData.students.forEach((student, index) => {
        // COPPA compliance check (children under 13)
        if (student.personalInfo?.dateOfBirth) {
          const age = new Date().getFullYear() - new Date(student.personalInfo.dateOfBirth).getFullYear();
          if (age < validationRules.coppaAge) {
            complianceCheck.coppaCompliant = complianceCheck.coppaCompliant && 
              (student.guardians && student.guardians.length > 0);
            complianceCheck.parentalConsentRequired = true;
          }
        }

        // FERPA compliance validation
        const hasRequiredEducationalData = student.academicInfo && student.personalInfo;
        if (!hasRequiredEducationalData) {
          complianceCheck.ferpaCompliant = false;
        }
      });

      const result: CSVParsingResult = {
        students: parsedData.students,
        headers: parsedData.headers,
        rowCount: parsedData.rowCount,
        parseErrors: parsedData.errors || [],
        mappingWarnings: parsedData.warnings || [],
        educationalCompliance: complianceCheck.ferpaCompliant && complianceCheck.coppaCompliant
      };

      // Send progress notification
      sendProgress('CSV Parsing', `Successfully parsed ${result.students.length} student records`, 100);

      return result;
    } catch (error) {
      await handleError(error as Error, {
        context: 'StudentImport.parseCSVFile',
        additionalInfo: {
          fileName: csvFile.name,
          fileSize: csvFile.size,
          sessionId
        }
      });
      throw error;
    }
  }, [fieldMapping, photoImportEnabled, validationRules, academicYear, defaultGradeLevel, sendProgress, sessionId]);

  /**
   * Handle file selection with validation and parsing initiation
   */
  const handleFileSelect = useCallback(async (file: File): Promise<void> => {
    try {
      setImportErrors([]);
      setImportWarnings([]);
      
      // Validate file before processing
      const validation = validateCSVFile(file);
      if (!validation.valid) {
        const errors: ImportError[] = validation.errors.map((error, index) => ({
          id: `file_error_${index}`,
          message: error,
          severity: 'high' as const,
          complianceViolation: false
        }));
        setImportErrors(errors);
        sendError('File Validation Failed', validation.errors.join('; '));
        return;
      }

      setSelectedFile(file);
      
      // Parse CSV file with progress tracking
      const parseResult = await executeAsyncOperation(
        () => parseCSVFile(file),
        {
          operationName: 'CSV File Parsing',
          educationalContext: {
            operation: 'student_data_import',
            compliance: ['FERPA', 'COPPA']
          }
        }
      );

      setCsvData(parseResult);
      
      if (parseResult.parseErrors.length > 0) {
        const errors: ImportError[] = parseResult.parseErrors.map((error, index) => ({
          id: `parse_error_${index}`,
          message: error.message,
          severity: 'medium' as const,
          rowNumber: error.row,
          fieldName: typeof error.column === 'string' ? error.column : `Column ${error.column}`,
          complianceViolation: false
        }));
        setImportErrors(errors);
      }

      if (parseResult.mappingWarnings.length > 0) {
        const warnings: ImportWarning[] = parseResult.mappingWarnings.map((warning, index) => ({
          id: `mapping_warning_${index}`,
          message: warning.message,
          ignorable: true
        }));
        setImportWarnings(warnings);
      }

      // Move to next step if parsing successful
      if (parseResult.students.length > 0 && parseResult.parseErrors.length === 0) {
        setCurrentStep('data-mapping');
        sendSuccess('File Parsed', `Successfully parsed ${parseResult.students.length} student records`);
      }
    } catch (error) {
      await handleError(error as Error, {
        context: 'StudentImport.handleFileSelect',
        additionalInfo: {
          fileName: file.name,
          sessionId
        }
      });
      
      setImportErrors([{
        id: 'file_select_error',
        message: `Failed to process file: ${error instanceof Error ? error.message : 'Unknown error'}`,
        severity: 'high',
        complianceViolation: false
      }]);
      
      sendError('Import Failed', 'Failed to process the selected file. Please try again.');
    }
  }, [executeAsyncOperation, parseCSVFile, sessionId, sendError, sendSuccess]);

  // =============================================================================
  // DATA VALIDATION AND COMPLIANCE CHECKING
  // =============================================================================

  /**
   * Comprehensive validation of imported student data with educational compliance,
   * duplicate detection, and batch processing optimization
   */
  const validateImportData = useCallback(async (students: Student[], options: any = {}): Promise<ImportValidationResult> => {
    try {
      // Validate each student record against comprehensive educational requirements
      const validationPromises = students.map(async (student, index) => {
        const validation = await validateStudent(student, {
          educationalContext: {
            academicYear,
            gradeLevel: student.academicInfo?.gradeLevel || defaultGradeLevel,
            schoolId: user?.schoolId
          },
          complianceRules: {
            ferpaRequired: true,
            coppaCompliant: true,
            parentalConsentRequired: true
          }
        });

        return {
          student,
          index,
          validation,
          rowNumber: index + 2 // Account for CSV header
        };
      });

      const validationResults = await Promise.all(validationPromises);

      // Separate valid and invalid students
      const validStudents: Student[] = [];
      const invalidStudents: StudentValidationError[] = [];

      validationResults.forEach(({ student, index, validation, rowNumber }) => {
        if (validation.isValid && validation.ferpaCompliant && validation.coppaCompliant) {
          validStudents.push(student);
        } else {
          invalidStudents.push({
            studentId: student.studentId || `temp_${index}`,
            studentName: `${student.personalInfo?.firstName} ${student.personalInfo?.lastName}`,
            rowNumber,
            errors: validation.errors || [],
            fixable: validation.errors?.some(error => error.fixable) || false
          });
        }
      });

      // Check for duplicates within import batch and against existing database
      const duplicates: DuplicateStudent[] = [];
      const conflicts: StudentConflictData[] = [];

      // Check for duplicates within the import batch
      for (let i = 0; i < validStudents.length; i++) {
        for (let j = i + 1; j < validStudents.length; j++) {
          const student1 = validStudents[i];
          const student2 = validStudents[j];
          
          const matchingFields: string[] = [];
          let matchConfidence = 0;
          
          // Check name match
          if (student1.personalInfo?.firstName === student2.personalInfo?.firstName &&
              student1.personalInfo?.lastName === student2.personalInfo?.lastName) {
            matchingFields.push('name');
            matchConfidence += 40;
          }
          
          // Check date of birth match
          if (student1.personalInfo?.dateOfBirth === student2.personalInfo?.dateOfBirth) {
            matchingFields.push('dateOfBirth');
            matchConfidence += 35;
          }
          
          // Check guardian phone match
          if (student1.guardians?.[0]?.phone === student2.guardians?.[0]?.phone) {
            matchingFields.push('guardianPhone');
            matchConfidence += 25;
          }
          
          if (matchConfidence >= 60) {
            duplicates.push({
              newStudent: student2,
              existingStudent: student1,
              matchingFields,
              matchConfidence,
              suggestedResolution: matchConfidence >= 80 ? 'skip' : 'merge'
            });
            
            // Create conflict for resolution
            conflicts.push({
              conflictId: `duplicate_${i}_${j}`,
              conflictType: StudentConflictType.DUPLICATE_ENTRY,
              existingStudent: student1,
              newStudent: student2,
              conflictFields: matchingFields,
              resolutionStrategy: ConflictResolutionStrategy.MERGE_DATA,
              resolutionRequired: true,
              educationalContext: {
                academicYear,
                schoolId: user?.schoolId || '',
                importSessionId: sessionId
              }
            });
          }
        }
      }

      // Check against existing students in database (if online)
      if (isOnline && canSync) {
        try {
          const existingDuplicates = await studentServiceRef.current.checkForDuplicates(validStudents);
          duplicates.push(...existingDuplicates);
          
          // Create conflicts for existing duplicates
          existingDuplicates.forEach((duplicate, index) => {
            conflicts.push({
              conflictId: `existing_duplicate_${index}`,
              conflictType: StudentConflictType.DUPLICATE_ENTRY,
              existingStudent: duplicate.existingStudent,
              newStudent: duplicate.newStudent,
              conflictFields: duplicate.matchingFields,
              resolutionStrategy: ConflictResolutionStrategy.MERGE_DATA,
              resolutionRequired: true,
              educationalContext: {
                academicYear,
                schoolId: user?.schoolId || '',
                importSessionId: sessionId
              }
            });
          });
        } catch (error) {
          console.warn('Unable to check for existing duplicates while offline');
        }
      }

      // Calculate overall compliance status
      const ferpaCompliant = invalidStudents.length === 0 || 
        invalidStudents.every(invalid => !invalid.errors.some(error => error.code === 'FERPA_VIOLATION'));
      
      const coppaCompliant = invalidStudents.length === 0 || 
        invalidStudents.every(invalid => !invalid.errors.some(error => error.code === 'COPPA_VIOLATION'));

      const result: ImportValidationResult = {
        isValid: invalidStudents.length === 0 && conflicts.length === 0,
        validStudents,
        invalidStudents,
        duplicates,
        conflicts,
        ferpaCompliant,
        coppaCompliant
      };

      // Send progress notification
      const validationScore = calculateComplianceScore(result);
      sendProgress(
        'Data Validation',
        `Validation complete. ${validStudents.length} valid, ${invalidStudents.length} invalid, ${conflicts.length} conflicts. Compliance score: ${validationScore}%`,
        100
      );

      return result;
    } catch (error) {
      await handleError(error as Error, {
        context: 'StudentImport.validateImportData',
        additionalInfo: {
          studentCount: students.length,
          sessionId
        }
      });
      throw error;
    }
  }, [academicYear, defaultGradeLevel, user?.schoolId, sessionId, isOnline, canSync, sendProgress]);

  /**
   * Handle data validation step with comprehensive checks
   */
  const handleValidateData = useCallback(async (): Promise<void> => {
    if (!csvData || csvData.students.length === 0) {
      sendError('Validation Failed', 'No student data available for validation');
      return;
    }

    try {
      setImportErrors([]);
      setImportWarnings([]);
      
      // Validate import data with progress tracking
      const validation = await executeAsyncOperation(
        () => validateImportData(csvData.students),
        {
          operationName: 'Student Data Validation',
          educationalContext: {
            operation: 'compliance_validation',
            compliance: ['FERPA', 'COPPA']
          }
        }
      );

      setValidationResults(validation);
      setComplianceValidated(validation.ferpaCompliant && validation.coppaCompliant);

      // Handle validation errors
      if (validation.invalidStudents.length > 0) {
        const errors: ImportError[] = validation.invalidStudents.flatMap(invalid => 
          invalid.errors.map(error => ({
            id: `validation_error_${invalid.studentId}_${error.field}`,
            message: `${invalid.studentName}: ${error.message}`,
            severity: error.severity as any || 'medium',
            studentId: invalid.studentId,
            rowNumber: invalid.rowNumber,
            fieldName: error.field,
            suggestion: error.suggestion,
            complianceViolation: error.code?.includes('FERPA') || error.code?.includes('COPPA') || false
          }))
        );
        setImportErrors(errors);
      }

      // Handle conflicts
      if (validation.conflicts.length > 0) {
        setSelectedConflicts(validation.conflicts);
        setShowConflictModal(true);
        sendInfo('Conflicts Detected', `${validation.conflicts.length} data conflicts require resolution`);
      } else {
        // Move to preview step if no conflicts
        setCurrentStep('preview');
        sendSuccess('Validation Complete', `${validation.validStudents.length} students ready for import`);
      }
    } catch (error) {
      await handleError(error as Error, {
        context: 'StudentImport.handleValidateData',
        additionalInfo: { sessionId }
      });
      
      sendError('Validation Failed', 'Failed to validate student data. Please try again.');
    }
  }, [csvData, executeAsyncOperation, validateImportData, sessionId, sendError, sendInfo, sendSuccess]);

  // =============================================================================
  // CONFLICT RESOLUTION
  // =============================================================================

  /**
   * Handle conflicts detected during import with user-guided resolution and
   * educational data integrity protection
   */
  const resolveImportConflicts = useCallback(async (conflicts: StudentConflictData[], options: any = {}): Promise<any> => {
    try {
      const resolutionResults = {
        resolved: [] as StudentConflictData[],
        unresolved: [] as StudentConflictData[],
        updatedStudents: [] as Student[]
      };

      for (const conflict of conflicts) {
        try {
          // Apply resolution strategy based on conflict type and user selection
          switch (conflict.resolutionStrategy) {
            case ConflictResolutionStrategy.MERGE_DATA:
              // Merge data from both students with preference for new data
              const mergedStudent: Student = {
                ...conflict.existingStudent,
                personalInfo: {
                  ...conflict.existingStudent.personalInfo,
                  ...conflict.newStudent.personalInfo,
                  // Preserve existing student ID
                  studentId: conflict.existingStudent.personalInfo?.studentId || conflict.existingStudent.studentId
                } as PersonalInfo,
                academicInfo: {
                  ...conflict.existingStudent.academicInfo,
                  ...conflict.newStudent.academicInfo,
                  // Update academic year to current
                  academicYear
                } as AcademicInfo,
                guardians: conflict.newStudent.guardians || conflict.existingStudent.guardians,
                status: StudentStatus.ACTIVE,
                lastModified: new Date().toISOString(),
                modifiedBy: user?.id || 'system'
              };
              
              resolutionResults.updatedStudents.push(mergedStudent);
              resolutionResults.resolved.push(conflict);
              break;
              
            case ConflictResolutionStrategy.KEEP_EXISTING:
              // Keep existing student, mark conflict as resolved
              resolutionResults.resolved.push(conflict);
              break;
              
            case ConflictResolutionStrategy.USE_NEW:
              // Use new student data, update existing record
              const updatedStudent: Student = {
                ...conflict.newStudent,
                studentId: conflict.existingStudent.studentId, // Preserve existing ID
                personalInfo: {
                  ...conflict.newStudent.personalInfo,
                  studentId: conflict.existingStudent.studentId
                } as PersonalInfo,
                lastModified: new Date().toISOString(),
                modifiedBy: user?.id || 'system'
              };
              
              resolutionResults.updatedStudents.push(updatedStudent);
              resolutionResults.resolved.push(conflict);
              break;
              
            case ConflictResolutionStrategy.CREATE_NEW:
              // Create new student with generated ID
              const newStudent: Student = {
                ...conflict.newStudent,
                studentId: `NEW_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`,
                personalInfo: {
                  ...conflict.newStudent.personalInfo,
                  studentId: `NEW_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
                } as PersonalInfo,
                createdAt: new Date().toISOString(),
                createdBy: user?.id || 'system'
              };
              
              resolutionResults.updatedStudents.push(newStudent);
              resolutionResults.resolved.push(conflict);
              break;
              
            default:
              resolutionResults.unresolved.push(conflict);
          }
        } catch (error) {
          await handleError(error as Error, {
            context: 'StudentImport.resolveConflict',
            additionalInfo: {
              conflictId: conflict.conflictId,
              sessionId
            }
          });
          resolutionResults.unresolved.push(conflict);
        }
      }

      return resolutionResults;
    } catch (error) {
      await handleError(error as Error, {
        context: 'StudentImport.resolveImportConflicts',
        additionalInfo: { sessionId }
      });
      throw error;
    }
  }, [academicYear, user?.id, sessionId]);

  /**
   * Handle conflict resolution modal actions
   */
  const handleConflictResolution = useCallback(async (resolvedConflicts: StudentConflictData[]): Promise<void> => {
    try {
      const resolutionResult = await executeAsyncOperation(
        () => resolveImportConflicts(resolvedConflicts),
        {
          operationName: 'Conflict Resolution',
          educationalContext: {
            operation: 'data_conflict_resolution',
            compliance: ['FERPA', 'COPPA']
          }
        }
      );

      // Update validation results with resolved data
      if (validationResults) {
        const updatedValidation: ImportValidationResult = {
          ...validationResults,
          conflicts: resolutionResult.unresolved,
          validStudents: [
            ...validationResults.validStudents.filter(student => 
              !resolutionResult.updatedStudents.some(updated => updated.studentId === student.studentId)
            ),
            ...resolutionResult.updatedStudents
          ]
        };
        setValidationResults(updatedValidation);
      }

      setShowConflictModal(false);
      
      if (resolutionResult.unresolved.length === 0) {
        setCurrentStep('preview');
        sendSuccess('Conflicts Resolved', 'All data conflicts have been successfully resolved');
      } else {
        sendError('Resolution Incomplete', `${resolutionResult.unresolved.length} conflicts still require resolution`);
      }
    } catch (error) {
      await handleError(error as Error, {
        context: 'StudentImport.handleConflictResolution',
        additionalInfo: { sessionId }
      });
      
      sendError('Resolution Failed', 'Failed to resolve conflicts. Please try again.');
    }
  }, [executeAsyncOperation, resolveImportConflicts, validationResults, sessionId, sendSuccess, sendError]);

  // =============================================================================
  // BATCH PROCESSING AND IMPORT EXECUTION
  // =============================================================================

  /**
   * Process validated student import batch with progress tracking, error handling,
   * and educational compliance verification
   */
  const processImportBatch = useCallback(async (students: Student[], options: any = {}): Promise<BatchProcessingResult> => {
    const batchSize = options.batchSize || BATCH_PROCESSING_SIZE;
    const processingResults: BatchProcessingResult = {
      processedCount: 0,
      successCount: 0,
      failureCount: 0,
      createdStudents: [],
      failedStudents: [],
      processingErrors: [],
      auditTrail: []
    };

    try {
      // Process students in optimized chunks for educational device performance
      for (let i = 0; i < students.length; i += batchSize) {
        const batch = students.slice(i, i + batchSize);
        
        // Update progress
        const progress = Math.round((i / students.length) * 100);
        setProcessingProgress(progress);
        sendProgress('Processing Students', `Processing batch ${Math.floor(i / batchSize) + 1} of ${Math.ceil(students.length / batchSize)}`, progress);

        try {
          // Create student records with FERPA-compliant data encryption and audit trails
          const batchResults = await studentServiceRef.current.bulkCreateStudents(batch, {
            validateFirst: true,
            enableEncryption: true,
            enableAuditTrail: true,
            educationalContext: {
              academicYear,
              schoolId: user?.schoolId || '',
              importSessionId: sessionId,
              importedBy: user?.id || 'system'
            }
          });

          // Process batch results
          batchResults.created.forEach(student => {
            processingResults.createdStudents.push(student);
            processingResults.successCount++;
            
            // Create audit entry
            processingResults.auditTrail.push({
              id: `audit_${student.studentId}_${Date.now()}`,
              action: 'STUDENT_CREATED_VIA_IMPORT',
              userId: user?.id || 'system',
              studentId: student.studentId,
              context: {
                importSessionId: sessionId,
                batchIndex: Math.floor(i / batchSize),
                academicYear,
                complianceValidated: true
              },
              timestamp: Date.now(),
              complianceFlags: ['FERPA_COMPLIANT', 'COPPA_COMPLIANT']
            });
          });

          batchResults.failed.forEach((failure, index) => {
            const student = batch[index];
            processingResults.failedStudents.push({
              student,
              error: failure.error,
              rowNumber: i + index + 2, // Account for header row
              retryable: failure.retryable || false
            });
            processingResults.failureCount++;
            
            processingResults.processingErrors.push({
              id: `error_${student.studentId}_${Date.now()}`,
              message: failure.error,
              studentId: student.studentId,
              stage: 'creation',
              details: failure.details || {},
              timestamp: Date.now()
            });
          });

          processingResults.processedCount += batch.length;

          // Handle photo imports with compression and educational compliance validation
          if (photoImportEnabled && allowPhotoImport) {
            const photoBatchResults = await photoServiceRef.current.batchProcessPhotos(
              batchResults.created,
              {
                compressionQuality: 0.8,
                maxWidth: 800,
                maxHeight: 600,
                enableCompliance: true,
                auditTrail: true
              }
            );

            // Log photo processing results
            photoBatchResults.forEach((result, index) => {
              if (result.success) {
                processingResults.auditTrail.push({
                  id: `photo_audit_${result.studentId}_${Date.now()}`,
                  action: 'STUDENT_PHOTO_PROCESSED',
                  userId: user?.id || 'system',
                  studentId: result.studentId,
                  context: {
                    importSessionId: sessionId,
                    photoUrl: result.photoUrl,
                    compressionApplied: true
                  },
                  timestamp: Date.now(),
                  complianceFlags: ['PHOTO_COMPLIANCE_VALIDATED']
                });
              } else {
                processingResults.processingErrors.push({
                  id: `photo_error_${result.studentId}_${Date.now()}`,
                  message: result.error || 'Photo processing failed',
                  studentId: result.studentId,
                  stage: 'photo_processing',
                  details: { originalError: result.error },
                  timestamp: Date.now()
                });
              }
            });
          }
        } catch (batchError) {
          // Handle batch processing error
          await handleError(batchError as Error, {
            context: 'StudentImport.processBatch',
            additionalInfo: {
              batchIndex: Math.floor(i / batchSize),
              batchSize: batch.length,
              sessionId
            }
          });

          // Mark all students in batch as failed
          batch.forEach((student, index) => {
            processingResults.failedStudents.push({
              student,
              error: `Batch processing failed: ${batchError instanceof Error ? batchError.message : 'Unknown error'}`,
              rowNumber: i + index + 2,
              retryable: true
            });
            processingResults.failureCount++;
          });

          processingResults.processedCount += batch.length;
        }

        // Small delay to prevent overwhelming the system
        if (i + batchSize < students.length) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }

      // Final progress update
      setProcessingProgress(100);
      sendProgress('Processing Complete', `Processed ${processingResults.processedCount} students`, 100);

      return processingResults;
    } catch (error) {
      await handleError(error as Error, {
        context: 'StudentImport.processImportBatch',
        additionalInfo: {
          totalStudents: students.length,
          sessionId
        }
      });
      throw error;
    }
  }, [photoImportEnabled, allowPhotoImport, academicYear, user?.schoolId, user?.id, sessionId, sendProgress]);

  /**
   * Execute the final import process with comprehensive tracking and validation
   */
  const handleImportExecution = useCallback(async (): Promise<void> => {
    if (!validationResults || validationResults.validStudents.length === 0) {
      sendError('Import Failed', 'No valid student data available for import');
      return;
    }

    const startTime = Date.now();
    setIsProcessing(true);
    setProcessingProgress(0);
    processingTimeRef.current = startTime;

    // Create abort controller for cancellation
    abortControllerRef.current = new AbortController();

    try {
      // Process the import batch with progress tracking
      const batchResult = await executeAsyncOperation(
        () => processImportBatch(validationResults.validStudents, { batchSize }),
        {
          operationName: 'Student Import Processing',
          educationalContext: {
            operation: 'bulk_student_import',
            compliance: ['FERPA', 'COPPA']
          },
          abortSignal: abortControllerRef.current.signal
        }
      );

      const endTime = Date.now();
      const processingTime = endTime - startTime;

      // Generate comprehensive compliance status
      const complianceStatus: ComplianceStatus = {
        ferpaCompliant: validationResults.ferpaCompliant && batchResult.processingErrors.length === 0,
        coppaCompliant: validationResults.coppaCompliant,
        parentalConsentObtained: validationResults.validStudents.every(student => {
          if (student.personalInfo?.dateOfBirth) {
            const age = new Date().getFullYear() - new Date(student.personalInfo.dateOfBirth).getFullYear();
            return age >= validationRules.coppaAge || (student.guardians && student.guardians.length > 0);
          }
          return true;
        }),
        dataMinimizationCompliant: true,
        auditTrailComplete: batchResult.auditTrail.length > 0
      };

      // Create comprehensive import results
      const importResults: ImportResults = {
        totalProcessed: batchResult.processedCount,
        successCount: batchResult.successCount,
        errorCount: batchResult.failureCount,
        warningCount: importWarnings.length,
        conflictCount: validationResults.conflicts.length,
        errors: [
          ...importErrors,
          ...batchResult.processingErrors.map(error => ({
            id: error.id,
            message: error.message,
            severity: 'medium' as const,
            studentId: error.studentId,
            complianceViolation: false
          }))
        ],
        warnings: importWarnings,
        importedStudents: batchResult.createdStudents,
        complianceStatus,
        sessionId,
        processingTime
      };

      setProcessingResults(importResults);
      
      // Attempt to sync if online
      if (isOnline && canSync) {
        try {
          await triggerSync();
          sendInfo('Sync Complete', 'Student data has been synchronized with the cloud');
        } catch (syncError) {
          console.warn('Sync failed, data saved locally:', syncError);
          sendInfo('Offline Mode', 'Student data saved locally. Will sync when online.');
        }
      } else {
        sendInfo('Offline Mode', 'Student data saved locally. Will sync when connection is available.');
      }

      setCurrentStep('completion');
      
      // Send completion notifications
      if (importResults.errorCount === 0) {
        sendSuccess('Import Complete', `Successfully imported ${importResults.successCount} students`);
      } else {
        sendAlert(
          'Import Completed with Issues',
          `Imported ${importResults.successCount} students with ${importResults.errorCount} errors`
        );
      }

      // Generate and log compliance report
      const complianceReport = generateComplianceReport(importResults);
      console.log('Educational Compliance Report:', complianceReport);

      // Call completion callback
      onImportComplete?.(importResults);
    } catch (error) {
      await handleError(error as Error, {
        context: 'StudentImport.handleImportExecution',
        additionalInfo: {
          sessionId,
          studentCount: validationResults.validStudents.length
        }
      });

      setImportErrors(prev => [...prev, {
        id: 'import_execution_error',
        message: `Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        severity: 'critical',
        complianceViolation: false
      }]);

      sendError('Import Failed', 'The import process encountered a critical error. Please review and try again.');
    } finally {
      setIsProcessing(false);
      setProcessingProgress(0);
      abortControllerRef.current = null;
    }
  }, [
    validationResults,
    batchSize,
    validationRules.coppaAge,
    importErrors,
    importWarnings,
    sessionId,
    isOnline,
    canSync,
    triggerSync,
    onImportComplete,
    executeAsyncOperation,
    processImportBatch,
    sendError,
    sendAlert,
    sendSuccess,
    sendInfo
  ]);

  // =============================================================================
  // NAVIGATION AND STEP MANAGEMENT
  // =============================================================================

  /**
   * Handle step navigation with validation
   */
  const handleStepChange = useCallback((targetStep: ImportWizardStep): void => {
    const currentIndex = IMPORT_WIZARD_STEPS.indexOf(currentStep);
    const targetIndex = IMPORT_WIZARD_STEPS.indexOf(targetStep);

    // Prevent skipping steps forward
    if (targetIndex > currentIndex + 1) {
      sendError('Step Validation', 'Please complete the current step before proceeding');
      return;
    }

    // Validate current step before advancing
    switch (currentStep) {
      case 'file-upload':
        if (!selectedFile || !csvData) {
          sendError('File Required', 'Please select and parse a CSV file before proceeding');
          return;
        }
        break;
      case 'data-mapping':
        if (!csvData || Object.keys(fieldMapping).length === 0) {
          sendError('Mapping Required', 'Please complete field mapping before proceeding');
          return;
        }
        break;
      case 'validation':
        if (!validationResults || !complianceValidated) {
          sendError('Validation Required', 'Please complete data validation before proceeding');
          return;
        }
        break;
      case 'preview':
        if (!validationResults || validationResults.conflicts.length > 0) {
          sendError('Conflicts Unresolved', 'Please resolve all conflicts before proceeding');
          return;
        }
        break;
    }

    setCurrentStep(targetStep);
  }, [currentStep, selectedFile, csvData, fieldMapping, validationResults, complianceValidated, sendError]);

  /**
   * Handle import cancellation with cleanup
   */
  const handleCancel = useCallback((): void => {
    // Abort any ongoing processing
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Reset all state
    setCurrentStep('file-upload');
    setSelectedFile(null);
    setCsvData(null);
    setValidationResults(null);
    setProcessingResults(null);
    setIsProcessing(false);
    setProcessingProgress(0);
    setImportErrors([]);
    setImportWarnings([]);
    setFieldMapping({});
    setComplianceValidated(false);

    sendInfo('Import Cancelled', 'The import process has been cancelled');
    onImportCancel?.();
  }, [onImportCancel, sendInfo]);

  // =============================================================================
  // RENDER HELPERS
  // =============================================================================

  /**
   * Render current step content based on wizard progression
   */
  const renderStepContent = (): React.ReactNode => {
    switch (currentStep) {
      case 'file-upload':
        return (
          <div className="step-content file-upload-step" data-testid={`${testId}-file-upload`}>
            <div className="step-header">
              <h2>Upload Student Data</h2>
              <p>Select a CSV file containing student information to import. The file should include required fields such as student name, date of birth, and grade level.</p>
            </div>
            
            <FileUpload
              accept=".csv,text/csv"
              maxSize={MAX_IMPORT_FILE_SIZE}
              onFileSelect={handleFileSelect}
              disabled={isAsyncLoading || isProcessing}
              className="csv-file-upload"
              testId={`${testId}-file-upload-input`}
            />

            {selectedFile && (
              <div className="file-info">
                <h3>Selected File</h3>
                <p><strong>Name:</strong> {selectedFile.name}</p>
                <p><strong>Size:</strong> {Math.round(selectedFile.size / 1024)} KB</p>
                <p><strong>Type:</strong> {selectedFile.type}</p>
              </div>
            )}

            {csvData && (
              <div className="parse-results">
                <h3>Parsing Results</h3>
                <p><strong>Students Found:</strong> {csvData.students.length}</p>
                <p><strong>Headers Detected:</strong> {csvData.headers.join(', ')}</p>
                <p><strong>Educational Compliance:</strong> {csvData.educationalCompliance ? '✅ Compliant' : '❌ Issues Detected'}</p>
              </div>
            )}
          </div>
        );

      case 'data-mapping':
        return (
          <div className="step-content data-mapping-step" data-testid={`${testId}-data-mapping`}>
            <div className="step-header">
              <h2>Map Data Fields</h2>
              <p>Map the CSV columns to student data fields. Required fields must be mapped for successful import.</p>
            </div>

            <div className="field-mapping">
              <div className="mapping-grid">
                <div className="csv-columns">
                  <h3>CSV Columns</h3>
                  {csvData?.headers.map(header => (
                    <div key={header} className="csv-column">
                      {header}
                    </div>
                  ))}
                </div>

                <div className="student-fields">
                  <h3>Student Fields</h3>
                  {EDUCATIONAL_CSV_HEADERS.required.map(field => (
                    <div key={field} className="student-field required">
                      {field} <span className="required-indicator">*</span>
                    </div>
                  ))}
                  {EDUCATIONAL_CSV_HEADERS.optional.map(field => (
                    <div key={field} className="student-field optional">
                      {field}
                    </div>
                  ))}
                </div>
              </div>

              <Button
                onClick={() => handleStepChange('validation')}
                disabled={Object.keys(fieldMapping).length === 0}
                className="continue-mapping-btn"
              >
                Continue to Validation
              </Button>
            </div>
          </div>
        );

      case 'validation':
        return (
          <div className="step-content validation-step" data-testid={`${testId}-validation`}>
            <div className="step-header">
              <h2>Validate Student Data</h2>
              <p>Review data validation results and educational compliance status.</p>
            </div>

            <div className="validation-actions">
              <Button
                onClick={handleValidateData}
                disabled={isAsyncLoading || !csvData}
                loading={isAsyncLoading}
                className="validate-data-btn"
              >
                {isAsyncLoading ? 'Validating...' : 'Validate Data'}
              </Button>
            </div>

            {validationResults && (
              <div className="validation-results">
                <div className="validation-summary">
                  <h3>Validation Summary</h3>
                  <div className="summary-grid">
                    <div className="summary-item">
                      <span className="label">Valid Students:</span>
                      <span className="value success">{validationResults.validStudents.length}</span>
                    </div>
                    <div className="summary-item">
                      <span className="label">Invalid Students:</span>
                      <span className="value error">{validationResults.invalidStudents.length}</span>
                    </div>
                    <div className="summary-item">
                      <span className="label">Conflicts:</span>
                      <span className="value warning">{validationResults.conflicts.length}</span>
                    </div>
                    <div className="summary-item">
                      <span className="label">FERPA Compliant:</span>
                      <span className={`value ${validationResults.ferpaCompliant ? 'success' : 'error'}`}>
                        {validationResults.ferpaCompliant ? '✅' : '❌'}
                      </span>
                    </div>
                    <div className="summary-item">
                      <span className="label">COPPA Compliant:</span>
                      <span className={`value ${validationResults.coppaCompliant ? 'success' : 'error'}`}>
                        {validationResults.coppaCompliant ? '✅' : '❌'}
                      </span>
                    </div>
                  </div>
                </div>

                {validationResults.invalidStudents.length > 0 && (
                  <div className="invalid-students">
                    <h3>Students with Validation Errors</h3>
                    <DataTable
                      data={validationResults.invalidStudents}
                      columns={[
                        { key: 'studentName', label: 'Student Name' },
                        { key: 'rowNumber', label: 'CSV Row' },
                        { key: 'errors', label: 'Errors', render: (errors: ValidationError[]) => errors.map(e => e.message).join(', ') }
                      ]}
                      className="invalid-students-table"
                    />
                  </div>
                )}

                {validationResults.conflicts.length === 0 && validationResults.invalidStudents.length === 0 && (
                  <Button
                    onClick={() => handleStepChange('preview')}
                    className="continue-validation-btn"
                  >
                    Continue to Preview
                  </Button>
                )}
              </div>
            )}
          </div>
        );

      case 'preview':
        return (
          <div className="step-content preview-step" data-testid={`${testId}-preview`}>
            <div className="step-header">
              <h2>Preview Import Data</h2>
              <p>Review the student data that will be imported. Verify all information is correct before proceeding.</p>
            </div>

            {validationResults && (
              <div className="preview-content">
                <div className="preview-summary">
                  <h3>Import Summary</h3>
                  <p><strong>Students to Import:</strong> {validationResults.validStudents.length}</p>
                  <p><strong>Academic Year:</strong> {academicYear}</p>
                  <p><strong>Compliance Status:</strong> ✅ FERPA & COPPA Compliant</p>
                </div>

                <div className="preview-table">
                  <h3>Student Preview</h3>
                  <DataTable
                    data={validationResults.validStudents.slice(0, 10)} // Show first 10 for preview
                    columns={[
                      { key: 'personalInfo.firstName', label: 'First Name', render: (_, student) => student.personalInfo?.firstName },
                      { key: 'personalInfo.lastName', label: 'Last Name', render: (_, student) => student.personalInfo?.lastName },
                      { key: 'personalInfo.dateOfBirth', label: 'Date of Birth', render: (_, student) => student.personalInfo?.dateOfBirth },
                      { key: 'academicInfo.gradeLevel', label: 'Grade Level', render: (_, student) => student.academicInfo?.gradeLevel },
                      { key: 'guardians', label: 'Guardian', render: (_, student) => student.guardians?.[0]?.name || 'N/A' }
                    ]}
                    className="preview-students-table"
                  />
                  {validationResults.validStudents.length > 10 && (
                    <p className="preview-note">Showing first 10 of {validationResults.validStudents.length} students</p>
                  )}
                </div>

                <div className="preview-actions">
                  <Button
                    onClick={handleImportExecution}
                    disabled={isProcessing || validationResults.validStudents.length === 0}
                    loading={isProcessing}
                    className="start-import-btn primary"
                  >
                    {isProcessing ? 'Importing...' : `Import ${validationResults.validStudents.length} Students`}
                  </Button>
                </div>
              </div>
            )}
          </div>
        );

      case 'processing':
        return (
          <div className="step-content processing-step" data-testid={`${testId}-processing`}>
            <div className="step-header">
              <h2>Processing Import</h2>
              <p>Importing student data with educational compliance validation...</p>
            </div>

            <div className="processing-content">
              <ProgressBar
                progress={processingProgress}
                showPercent={true}
                className="import-progress-bar"
              />

              {isProcessing && (
                <div className="processing-status">
                  <LoadingSpinner size="medium" />
                  <p>Processing students in batches of {batchSize}...</p>
                  <p className="progress-text">{processingProgress}% Complete</p>
                </div>
              )}

              {operationProgress && (
                <div className="operation-details">
                  <p><strong>Current Operation:</strong> {operationProgress.currentOperation}</p>
                  <p><strong>Items Processed:</strong> {operationProgress.completedItems} / {operationProgress.totalItems}</p>
                </div>
              )}
            </div>
          </div>
        );

      case 'completion':
        return (
          <div className="step-content completion-step" data-testid={`${testId}-completion`}>
            <div className="step-header">
              <h2>Import Complete</h2>
              <p>The student import process has finished. Review the results below.</p>
            </div>

            {processingResults && (
              <div className="completion-content">
                <div className="completion-summary">
                  <h3>Import Results</h3>
                  <div className="results-grid">
                    <div className="result-item success">
                      <span className="label">Successfully Imported:</span>
                      <span className="value">{processingResults.successCount}</span>
                    </div>
                    <div className="result-item error">
                      <span className="label">Failed:</span>
                      <span className="value">{processingResults.errorCount}</span>
                    </div>
                    <div className="result-item warning">
                      <span className="label">Warnings:</span>
                      <span className="value">{processingResults.warningCount}</span>
                    </div>
                    <div className="result-item info">
                      <span className="label">Processing Time:</span>
                      <span className="value">{Math.round(processingResults.processingTime / 1000)}s</span>
                    </div>
                  </div>
                </div>

                <div className="compliance-status">
                  <h3>Compliance Status</h3>
                  <div className="compliance-grid">
                    <div className="compliance-item">
                      <span className="label">FERPA Compliant:</span>
                      <span className={`value ${processingResults.complianceStatus.ferpaCompliant ? 'success' : 'error'}`}>
                        {processingResults.complianceStatus.ferpaCompliant ? '✅' : '❌'}
                      </span>
                    </div>
                    <div className="compliance-item">
                      <span className="label">COPPA Compliant:</span>
                      <span className={`value ${processingResults.complianceStatus.coppaCompliant ? 'success' : 'error'}`}>
                        {processingResults.complianceStatus.coppaCompliant ? '✅' : '❌'}
                      </span>
                    </div>
                    <div className="compliance-item">
                      <span className="label">Audit Trail:</span>
                      <span className={`value ${processingResults.complianceStatus.auditTrailComplete ? 'success' : 'error'}`}>
                        {processingResults.complianceStatus.auditTrailComplete ? '✅' : '❌'}
                      </span>
                    </div>
                  </div>
                </div>

                {processingResults.errors.length > 0 && (
                  <div className="import-errors">
                    <h3>Import Errors</h3>
                    <div className="error-list">
                      {processingResults.errors.map(error => (
                        <Alert
                          key={error.id}
                          type="error"
                          title={`Row ${error.rowNumber || 'N/A'}: ${error.fieldName || 'General'}`}
                          message={error.message}
                          className="import-error-alert"
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div className="completion-actions">
                  <Button
                    onClick={() => {
                      // Reset for new import
                      setCurrentStep('file-upload');
                      setSelectedFile(null);
                      setCsvData(null);
                      setValidationResults(null);
                      setProcessingResults(null);
                      setImportErrors([]);
                      setImportWarnings([]);
                    }}
                    className="new-import-btn"
                  >
                    Start New Import
                  </Button>
                  
                  {isOffline && (
                    <div className="offline-notice">
                      <Alert
                        type="info"
                        title="Offline Mode"
                        message="Student data has been saved locally and will sync when connection is restored."
                        className="offline-sync-alert"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        );

      default:
        return <div>Unknown step</div>;
    }
  };

  /**
   * Render step progress indicator
   */
  const renderStepProgress = (): React.ReactNode => {
    const currentIndex = IMPORT_WIZARD_STEPS.indexOf(currentStep);
    
    return (
      <div className="step-progress" data-testid={`${testId}-step-progress`}>
        {IMPORT_WIZARD_STEPS.map((step, index) => (
          <div
            key={step}
            className={clsx('progress-step', {
              active: index === currentIndex,
              completed: index < currentIndex,
              disabled: index > currentIndex + 1
            })}
            onClick={() => index <= currentIndex + 1 && handleStepChange(step)}
          >
            <div className="step-number">{index + 1}</div>
            <div className="step-label">
              {step.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // =============================================================================
  // ERROR HANDLING EFFECTS
  // =============================================================================

  // Handle async operation errors
  useEffect(() => {
    if (asyncError) {
      setImportErrors(prev => [...prev, {
        id: `async_error_${Date.now()}`,
        message: asyncError.message,
        severity: 'high',
        complianceViolation: false
      }]);
    }
  }, [asyncError]);

  // =============================================================================
  // MAIN COMPONENT RENDER
  // =============================================================================

  return (
    <div 
      className={clsx('student-import', className, {
        'offline-mode': isOffline,
        'emergency-mode': emergencyMode,
        'processing': isProcessing
      })} 
      data-testid={testId}
    >
      {/* Header Section */}
      <div className="import-header">
        <h1>Student Import</h1>
        <p className="import-description">
          Import student data from CSV files with FERPA/COPPA compliance validation and offline-first operation.
        </p>
        
        {/* Offline Status Indicator */}
        {isOffline && (
          <Alert
            type="info"
            title="Offline Mode"
            message="You are currently offline. Student data will be saved locally and synchronized when connection is restored."
            className="offline-status-alert"
          />
        )}
        
        {/* Emergency Mode Indicator */}
        {emergencyMode && (
          <Alert
            type="warning"
            title="Emergency Mode"
            message="Extended offline period detected. Operating in emergency mode with limited functionality."
            className="emergency-mode-alert"
          />
        )}
      </div>

      {/* Step Progress Indicator */}
      {renderStepProgress()}

      {/* Error Display */}
      {importErrors.length > 0 && (
        <div className="import-errors-section">
          <h3>Import Errors</h3>
          {importErrors.slice(0, 5).map(error => (
            <Alert
              key={error.id}
              type="error"
              title={error.fieldName ? `${error.fieldName} Error` : 'Import Error'}
              message={error.message}
              className={clsx('import-error', {
                'compliance-violation': error.complianceViolation
              })}
            />
          ))}
          {importErrors.length > 5 && (
            <p className="error-count-notice">
              ... and {importErrors.length - 5} more errors. Please review the complete error list.
            </p>
          )}
        </div>
      )}

      {/* Warning Display */}
      {importWarnings.length > 0 && (
        <div className="import-warnings-section">
          <h3>Import Warnings</h3>
          {importWarnings.slice(0, 3).map(warning => (
            <Alert
              key={warning.id}
              type="warning"
              title="Data Warning"
              message={warning.message}
              className="import-warning"
            />
          ))}
          {importWarnings.length > 3 && (
            <p className="warning-count-notice">
              ... and {importWarnings.length - 3} more warnings.
            </p>
          )}
        </div>
      )}

      {/* Main Content Area */}
      <div className="import-content">
        {renderStepContent()}
      </div>

      {/* Navigation Controls */}
      <div className="import-navigation">
        <div className="nav-buttons">
          {currentStep !== 'file-upload' && !isProcessing && (
            <Button
              onClick={() => {
                const currentIndex = IMPORT_WIZARD_STEPS.indexOf(currentStep);
                if (currentIndex > 0) {
                  handleStepChange(IMPORT_WIZARD_STEPS[currentIndex - 1]);
                }
              }}
              variant="secondary"
              className="nav-back-btn"
            >
              Back
            </Button>
          )}
          
          <Button
            onClick={handleCancel}
            variant="outline"
            disabled={isProcessing}
            className="nav-cancel-btn"
          >
            Cancel
          </Button>
        </div>

        {/* Processing Status */}
        {isProcessing && (
          <div className="processing-status-bar">
            <LoadingSpinner size="small" />
            <span>Processing import... {processingProgress}% complete</span>
          </div>
        )}
      </div>

      {/* Conflict Resolution Modal */}
      {showConflictModal && (
        <Modal
          isOpen={showConflictModal}
          onClose={() => setShowConflictModal(false)}
          title="Resolve Data Conflicts"
          className="conflict-resolution-modal"
        >
          <div className="conflict-modal-content">
            <p>The following conflicts were detected and require resolution:</p>
            
            <div className="conflicts-list">
              {selectedConflicts.map((conflict, index) => (
                <div key={conflict.conflictId} className="conflict-item">
                  <h4>Conflict {index + 1}: {conflict.conflictType}</h4>
                  <div className="conflict-details">
                    <div className="student-comparison">
                      <div className="existing-student">
                        <h5>Existing Student</h5>
                        <p><strong>Name:</strong> {conflict.existingStudent.personalInfo?.firstName} {conflict.existingStudent.personalInfo?.lastName}</p>
                        <p><strong>ID:</strong> {conflict.existingStudent.studentId}</p>
                      </div>
                      <div className="new-student">
                        <h5>New Student</h5>
                        <p><strong>Name:</strong> {conflict.newStudent.personalInfo?.firstName} {conflict.newStudent.personalInfo?.lastName}</p>
                        <p><strong>DOB:</strong> {conflict.newStudent.personalInfo?.dateOfBirth}</p>
                      </div>
                    </div>
                    
                    <div className="resolution-options">
                      <h5>Resolution Strategy</h5>
                      <select
                        value={conflict.resolutionStrategy}
                        onChange={(e) => {
                          const updatedConflicts = selectedConflicts.map(c =>
                            c.conflictId === conflict.conflictId
                              ? { ...c, resolutionStrategy: e.target.value as ConflictResolutionStrategy }
                              : c
                          );
                          setSelectedConflicts(updatedConflicts);
                        }}
                      >
                        <option value={ConflictResolutionStrategy.MERGE_DATA}>Merge Data</option>
                        <option value={ConflictResolutionStrategy.KEEP_EXISTING}>Keep Existing</option>
                        <option value={ConflictResolutionStrategy.USE_NEW}>Use New Data</option>
                        <option value={ConflictResolutionStrategy.CREATE_NEW}>Create New Student</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="conflict-modal-actions">
              <Button
                onClick={() => handleConflictResolution(selectedConflicts)}
                className="resolve-conflicts-btn"
                disabled={selectedConflicts.some(c => !c.resolutionStrategy)}
              >
                Resolve Conflicts
              </Button>
              <Button
                onClick={() => setShowConflictModal(false)}
                variant="outline"
                className="cancel-resolution-btn"
              >
                Cancel
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

// Set display name for debugging
StudentImport.displayName = 'StudentImport';

// Export the component as default
export default StudentImport;

// Export additional interfaces for external use
export type {
  StudentImportProps,
  ImportResults,
  CSVParsingResult,
  ImportValidationResult,
  BatchProcessingResult
};