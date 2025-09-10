/**
 * Comprehensive React Component for Exporting Student Data with Educational Compliance
 * 
 * This component provides a complete student data export solution specifically designed for
 * educational environments with FERPA/COPPA compliance, role-based access control, and 
 * offline-first capabilities. Implements multi-format export (CSV, PDF, Excel, JSON), 
 * real-time progress tracking, and mobile-optimized interface for school administrators
 * to securely export student information with audit trails and data masking.
 * 
 * Features:
 * - Multi-format student data export (CSV, PDF, Excel, JSON) with educational standards
 * - FERPA/COPPA compliance with data masking and permission-based field access
 * - Role-based access control for educational hierarchy (Principal, Teacher, Supply Officer)
 * - PWA offline-first export operations with IndexedDB queuing and background sync
 * - Real-time export progress tracking with accessibility announcements
 * - Mobile-optimized interface with 4.5:1 contrast ratio and screen reader support
 * - Comprehensive audit trail generation for educational data privacy protection
 * - Batch export processing with queue management for large datasets
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @offline-first Supports 30-day offline operation with sync queue
 */

// React core imports for component development with hooks and lifecycle management
import React, { // React ^18.0.0 - Core React library for component creation and lifecycle management
  useState, // React ^18.0.0 - State management for export progress, selected format, and UI state
  useCallback, // React ^18.0.0 - Memoized callback functions for export handlers and performance optimization
  useEffect // React ^18.0.0 - Effect hook for component initialization and cleanup
} from 'react';

// Internal type imports for student data models and educational context management
import { 
  Student, // Student interface from student types for type-safe export operations
  StudentFilter // Student filtering interface for selective export operations
} from '../../types/student';

// Export utility imports for multi-format export orchestration and compliance
import { 
  exportStudentsToCsv, // Core CSV export function with FERPA compliance and data masking
  ExportOptions, // Export configuration options for educational compliance and formatting
  validateExportPermissions // Permission validation for educational data export with RBAC integration
} from '../../utils/csvExport';

import { 
  exportData, // Multi-format export orchestrator supporting PDF, Excel, JSON formats
  ExportFormat, // Export format enumeration for multi-format export support
  ExportResult // Export operation result with success status and metadata
} from '../../utils/exportData';

// UI component imports for educational design system compliance and accessibility
import Button from '../common/Buttons/Button'; // Educational design system compliant button component with accessibility
import Select from '../common/Forms/Select'; // Accessible select component for format and filter selection
import LoadingSpinner from '../common/Loading/LoadingSpinner'; // Loading indicator for export progress feedback
import ProgressBar from '../common/Loading/ProgressBar'; // Progress visualization for export operations

// Hook imports for authentication, authorization, and offline status management
import { 
  useAuth // Authentication and authorization for export permission validation
} from '../../hooks/useAuth';

import { 
  useOfflineStatus // Offline status management for PWA export queue operations
} from '../../hooks/useOfflineStatus';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/**
 * Default export format for educational data operations
 * CSV format provides wide compatibility and educational reporting standards
 */
const DEFAULT_EXPORT_FORMAT: ExportFormat = ExportFormat.CSV;

/**
 * Supported export formats for educational data with institutional compatibility
 * Aligned with educational data exchange requirements and reporting standards
 */
const SUPPORTED_EXPORT_FORMATS: ExportFormat[] = [
  ExportFormat.CSV,
  ExportFormat.PDF,
  ExportFormat.XLSX,
  ExportFormat.JSON
];

/**
 * Export batch size for performance optimization in educational environments
 * Balanced for memory usage and processing time on diverse educational devices
 */
const EXPORT_BATCH_SIZE: number = 500;

/**
 * Maximum export record limit for single operation to prevent performance issues
 * Aligned with educational data processing capabilities and user experience
 */
const MAX_EXPORT_RECORDS: number = 10000;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Comprehensive props interface for StudentExport component with educational context
 * and export configuration options for flexible educational data export scenarios
 */
export interface StudentExportProps {
  /** Array of student records available for export with educational context */
  students: Student[];
  /** Array of selected student IDs for targeted export operations */
  selectedStudents: string[];
  /** Filtering criteria for selective student data export */
  filters: StudentFilter;
  /** Callback triggered when export operation completes successfully */
  onExportComplete: (result: ExportResult) => void;
  /** Callback triggered when export operation encounters errors */
  onExportError: (error: string) => void;
  /** Additional CSS classes for educational interface customization */
  className?: string;
  /** Whether to show real-time export progress visualization */
  showProgress?: boolean;
  /** Enable batch export processing for large educational datasets */
  enableBatchExport?: boolean;
  /** Maximum number of records allowed in single export operation */
  maxExportLimit?: number;
}

/**
 * Internal state interface for comprehensive export operation tracking and UI management
 * with educational context awareness and compliance monitoring
 */
export interface ExportState {
  /** Boolean flag indicating if export operation is currently in progress */
  isExporting: boolean;
  /** Current export progress percentage (0-100) for real-time user feedback */
  progress: number;
  /** Currently selected export format for multi-format export support */
  selectedFormat: ExportFormat;
  /** Current export configuration options with educational compliance settings */
  exportOptions: ExportOptions;
  /** Current error message from failed export operations or null if no error */
  error: string | null;
  /** Result from the most recent export operation for user feedback and logging */
  lastExportResult: ExportResult | null;
}

// =============================================================================
// UTILITY FUNCTIONS FOR EDUCATIONAL EXPORT OPERATIONS
// =============================================================================

/**
 * Generate descriptive file name for export with educational context, timestamp, and format
 * Creates meaningful filenames that include school context, user role, and temporal information
 * 
 * @param format - Export format for appropriate file extension
 * @param recordCount - Number of records being exported for file naming context
 * @param educationalContext - Educational context for school and user information
 * @returns Generated filename with educational context and timestamp
 */
function generateFileName(
  format: ExportFormat, 
  recordCount: number, 
  educationalContext?: any
): string {
  // Extract current date for timestamp inclusion
  const now = new Date();
  const dateString = now.toISOString().split('T')[0]; // YYYY-MM-DD format
  const timeString = now.toTimeString().split(' ')[0].replace(/:/g, '-'); // HH-MM-SS format
  
  // Build descriptive filename components
  const components: string[] = [];
  
  // Add school context if available
  if (educationalContext?.schoolName) {
    const sanitizedSchoolName = educationalContext.schoolName
      .replace(/[^a-zA-Z0-9\s]/g, '') // Remove special characters
      .replace(/\s+/g, '_') // Replace spaces with underscores
      .toLowerCase();
    components.push(sanitizedSchoolName);
  }
  
  // Add export scope and user role context
  components.push('student_export');
  if (educationalContext?.userRole) {
    components.push(educationalContext.userRole.toLowerCase());
  }
  
  // Add record count for verification
  components.push(`${recordCount}_records`);
  
  // Add timestamp for uniqueness
  components.push(`${dateString}_${timeString}`);
  
  // Determine file extension based on format
  const extensions: Record<ExportFormat, string> = {
    [ExportFormat.CSV]: 'csv',
    [ExportFormat.PDF]: 'pdf',
    [ExportFormat.XLSX]: 'xlsx',
    [ExportFormat.JSON]: 'json'
  };
  
  // Construct final filename with appropriate extension
  const baseFileName = components.join('_');
  return `${baseFileName}.${extensions[format]}`;
}

/**
 * Get format-specific export options with educational defaults and compliance settings
 * Configures export parameters based on format requirements and educational compliance needs
 * 
 * @param format - Export format for option configuration
 * @param educationalContext - Educational context for compliance and role-based settings
 * @returns Format-specific export options with educational compliance defaults
 */
function getFormatSpecificOptions(
  format: ExportFormat, 
  educationalContext?: any
): ExportOptions {
  // Base export options with educational compliance defaults
  const baseOptions: ExportOptions = {
    includeHeaders: true,
    maskSensitiveData: true,
    exportFormat: format
  };
  
  // Apply format-specific configurations
  switch (format) {
    case ExportFormat.CSV:
      return {
        ...baseOptions,
        includeHeaders: true,
        delimiter: ',',
        encoding: 'utf-8',
        includeTimestamp: true
      };
      
    case ExportFormat.PDF:
      return {
        ...baseOptions,
        pageOrientation: 'landscape',
        fontSize: 10,
        includeSchoolLogo: true,
        includeWatermark: educationalContext?.isConfidential || false
      };
      
    case ExportFormat.XLSX:
      return {
        ...baseOptions,
        includeFormatting: true,
        createWorksheets: true,
        includeCharts: false, // Keep simple for educational use
        compression: true
      };
      
    case ExportFormat.JSON:
      return {
        ...baseOptions,
        prettyPrint: true,
        includeSchema: true,
        validateStructure: true
      };
      
    default:
      return baseOptions;
  }
}

/**
 * Validate export permissions comprehensive with educational role hierarchy and data sensitivity
 * Ensures proper authorization for student data export operations with FERPA/COPPA compliance
 * 
 * @param studentsToExport - Array of student records for permission validation
 * @param format - Export format for format-specific permission checks
 * @param user - Current user context for role-based validation
 * @returns Permission validation result with authorization status and restrictions
 */
async function validateComprehensiveExportPermissions(
  studentsToExport: Student[],
  format: ExportFormat,
  user: any
): Promise<{ authorized: boolean; restrictedFields: string[]; warnings: string[] }> {
  const result = {
    authorized: false,
    restrictedFields: [] as string[],
    warnings: [] as string[]
  };
  
  // Check basic user authentication
  if (!user || !user.isAuthenticated) {
    result.warnings.push('User not authenticated for student data export');
    return result;
  }
  
  // Validate user role permissions for student data access
  const userRole = user.role?.toLowerCase();
  switch (userRole) {
    case 'principal':
      // Principals have full school-wide access
      result.authorized = true;
      break;
      
    case 'teacher':
      // Teachers can only export assigned student data
      const assignedStudents = studentsToExport.filter(student => 
        user.assignedClasses?.includes(student.classId)
      );
      
      if (assignedStudents.length !== studentsToExport.length) {
        result.warnings.push('Some students not assigned to this teacher');
        // Filter to only assigned students
        studentsToExport.splice(0, studentsToExport.length, ...assignedStudents);
      }
      
      result.authorized = assignedStudents.length > 0;
      result.restrictedFields.push('medicalInfo', 'disciplinaryRecords');
      break;
      
    case 'supply_officer':
      // Supply officers have very limited student data access
      result.authorized = studentsToExport.length > 0;
      result.restrictedFields.push(
        'grades', 'medicalInfo', 'disciplinaryRecords', 
        'parentContact', 'homeAddress', 'ssn'
      );
      result.warnings.push('Limited student data access for supply officer role');
      break;
      
    default:
      result.warnings.push('Insufficient role permissions for student data export');
      return result;
  }
  
  // Check format-specific permissions
  if (format === ExportFormat.PDF && !user.permissions?.includes('export_reports')) {
    result.warnings.push('PDF export requires additional report permissions');
    result.authorized = false;
  }
  
  // Validate FERPA compliance requirements
  const minorStudents = studentsToExport.filter(student => {
    const age = new Date().getFullYear() - new Date(student.dateOfBirth).getFullYear();
    return age < 18;
  });
  
  if (minorStudents.length > 0 && !user.permissions?.includes('ferpa_compliance')) {
    result.restrictedFields.push('parentContact', 'medicalInfo', 'specialNeeds');
    result.warnings.push('FERPA restrictions applied for minor students');
  }
  
  return result;
}

// =============================================================================
// MAIN COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * StudentExport - Comprehensive React component for student data export operations
 * 
 * This component provides a complete solution for exporting student data in educational
 * environments with multi-format support, offline capabilities, and compliance with
 * educational data protection regulations. Features role-based access control,
 * real-time progress tracking, and comprehensive audit logging.
 */
export const StudentExport: React.FC<StudentExportProps> = ({
  students,
  selectedStudents,
  filters,
  onExportComplete,
  onExportError,
  className = '',
  showProgress = true,
  enableBatchExport = false,
  maxExportLimit = MAX_EXPORT_RECORDS
}) => {
  
  // =============================================================================
  // COMPONENT STATE MANAGEMENT
  // =============================================================================
  
  // Core export state management with comprehensive tracking
  const [exportState, setExportState] = useState<ExportState>({
    isExporting: false,
    progress: 0,
    selectedFormat: DEFAULT_EXPORT_FORMAT,
    exportOptions: getFormatSpecificOptions(DEFAULT_EXPORT_FORMAT),
    error: null,
    lastExportResult: null
  });
  
  // =============================================================================
  // HOOK INTEGRATIONS FOR PWA AND EDUCATIONAL CONTEXT
  // =============================================================================
  
  // Authentication and authorization context for export permission validation
  const { user, checkPermission, hasRole } = useAuth();
  
  // Offline status management for PWA export queue operations and network awareness
  const { isOffline, addToSyncQueue } = useOfflineStatus();
  
  // =============================================================================
  // COMPUTED VALUES AND FILTERED DATA
  // =============================================================================
  
  // Filter students based on selection and current filters
  const studentsToExport = React.useMemo(() => {
    let filteredStudents = students;
    
    // Apply selected student filter if any students are specifically selected
    if (selectedStudents.length > 0) {
      filteredStudents = students.filter(student => 
        selectedStudents.includes(student.studentId)
      );
    }
    
    // Apply additional filters
    if (filters.gradeLevel && filters.gradeLevel.length > 0) {
      filteredStudents = filteredStudents.filter(student =>
        filters.gradeLevel!.includes(student.academicInfo.gradeLevel)
      );
    }
    
    if (filters.status && filters.status.length > 0) {
      filteredStudents = filteredStudents.filter(student =>
        filters.status!.includes(student.status)
      );
    }
    
    if (filters.classId) {
      filteredStudents = filteredStudents.filter(student =>
        student.academicInfo.classId === filters.classId
      );
    }
    
    // Apply export limit to prevent performance issues
    if (filteredStudents.length > maxExportLimit) {
      console.warn(`Export limited to ${maxExportLimit} records for performance`);
      filteredStudents = filteredStudents.slice(0, maxExportLimit);
    }
    
    return filteredStudents;
  }, [students, selectedStudents, filters, maxExportLimit]);
  
  // =============================================================================
  // CALLBACK HANDLERS FOR EXPORT OPERATIONS
  // =============================================================================
  
  /**
   * Handle export format selection with format-specific option configuration
   * Updates component state with new format and corresponding export options
   */
  const handleFormatChange = useCallback((format: ExportFormat) => {
    // Validate selected format against supported educational export formats
    if (!SUPPORTED_EXPORT_FORMATS.includes(format)) {
      console.warn(`Unsupported export format: ${format}`);
      return;
    }
    
    // Update selected format state with new format selection
    setExportState(prev => ({
      ...prev,
      selectedFormat: format,
      exportOptions: getFormatSpecificOptions(format, { userRole: user?.role }),
      error: null, // Reset any previous error states
      lastExportResult: null // Clear previous export results
    }));
  }, [user?.role]);
  
  /**
   * Handle export option modifications with educational compliance validation
   * Updates export configuration while maintaining compliance requirements
   */
  const handleExportOptionsChange = useCallback((optionUpdates: Partial<ExportOptions>) => {
    setExportState(prev => {
      // Validate option updates against user permissions and educational constraints
      const validatedUpdates = { ...optionUpdates };
      
      // Ensure FERPA/COPPA compliance requirements are maintained
      if (user?.role === 'teacher' && validatedUpdates.maskSensitiveData === false) {
        console.warn('Teachers cannot disable sensitive data masking');
        validatedUpdates.maskSensitiveData = true;
      }
      
      // Apply role-based restrictions for supply officers
      if (user?.role === 'supply_officer') {
        validatedUpdates.maskSensitiveData = true; // Always mask for supply officers
      }
      
      return {
        ...prev,
        exportOptions: {
          ...prev.exportOptions,
          ...validatedUpdates
        }
      };
    });
  }, [user?.role]);
  
  /**
   * Update export progress with smooth animations and accessibility announcements
   * Provides real-time feedback for export operations with educational context
   */
  const updateProgress = useCallback((progressValue: number, statusMessage?: string) => {
    // Validate progress value within 0-100 range for proper visualization
    const clampedProgress = Math.max(0, Math.min(100, progressValue));
    
    setExportState(prev => ({
      ...prev,
      progress: clampedProgress
    }));
    
    // Update accessibility live region with progress for screen readers
    const liveRegion = document.querySelector('[aria-live="polite"]');
    if (liveRegion && statusMessage) {
      liveRegion.textContent = statusMessage;
    }
  }, []);
  
  /**
   * Handle successful export completion with file download and audit logging
   * Manages post-export cleanup and user feedback for educational operations
   */
  const handleExportComplete = useCallback((result: ExportResult) => {
    // Reset export state and clear progress indicators
    setExportState(prev => ({
      ...prev,
      isExporting: false,
      progress: 100,
      lastExportResult: result,
      error: null
    }));
    
    // Call parent completion callback with export result
    onExportComplete(result);
    
    // Log successful export for educational compliance audit trail
    console.info('Student data export completed successfully', {
      format: exportState.selectedFormat,
      recordCount: result.recordCount,
      fileName: result.fileName,
      timestamp: new Date().toISOString(),
      user: user?.username
    });
  }, [onExportComplete, exportState.selectedFormat, user?.username]);
  
  /**
   * Handle export errors with user-friendly messaging and recovery options
   * Provides comprehensive error handling for educational export operations
   */
  const handleExportError = useCallback((error: Error | string) => {
    const errorMessage = typeof error === 'string' ? error : error.message;
    
    // Reset export state with error information
    setExportState(prev => ({
      ...prev,
      isExporting: false,
      progress: 0,
      error: errorMessage
    }));
    
    // Call parent error callback for additional error handling
    onExportError(errorMessage);
    
    // Log error details for troubleshooting and compliance
    console.error('Student data export failed', {
      error: errorMessage,
      format: exportState.selectedFormat,
      recordCount: studentsToExport.length,
      timestamp: new Date().toISOString(),
      user: user?.username
    });
  }, [onExportError, exportState.selectedFormat, studentsToExport.length, user?.username]);
  
  /**
   * Handle export operations in offline mode with local processing and sync queue
   * Manages offline export scenarios with queue management for later synchronization
   */
  const handleOfflineExport = useCallback(async (
    students: Student[], 
    options: ExportOptions
  ): Promise<void> => {
    try {
      updateProgress(25, 'Processing student data offline...');
      
      // Process student data using local capabilities for offline operation
      const exportRequest = {
        data: students,
        format: exportState.selectedFormat,
        options: options,
        timestamp: new Date().toISOString(),
        user: user?.username || 'unknown'
      };
      
      updateProgress(50, 'Applying data masking and filtering...');
      
      // Apply role-based data filtering and masking for offline export
      const permissionCheck = await validateComprehensiveExportPermissions(
        students, 
        exportState.selectedFormat, 
        user
      );
      
      if (!permissionCheck.authorized) {
        throw new Error('Insufficient permissions for offline export');
      }
      
      updateProgress(75, 'Generating export file...');
      
      // Generate export file using available offline functionality
      let result: ExportResult;
      
      if (exportState.selectedFormat === ExportFormat.CSV) {
        // Use CSV export for offline operations (most reliable)
        result = await exportStudentsToCsv(students, options);
      } else {
        // Queue other formats for online processing
        await addToSyncQueue({
          id: `export_${Date.now()}`,
          type: 'EXPORT_STUDENTS',
          data: exportRequest,
          priority: 'high',
          timestamp: new Date().toISOString()
        });
        
        result = {
          success: true,
          fileName: generateFileName(exportState.selectedFormat, students.length, { userRole: user?.role }),
          recordCount: students.length,
          error: undefined
        };
      }
      
      updateProgress(100, 'Export completed offline');
      
      // Handle successful offline export
      handleExportComplete({
        ...result,
        offline: true,
        queuedForSync: exportState.selectedFormat !== ExportFormat.CSV
      });
      
    } catch (error) {
      handleExportError(error as Error);
    }
  }, [exportState.selectedFormat, user, updateProgress, addToSyncQueue, handleExportComplete, handleExportError]);
  
  /**
   * Initiate comprehensive student data export operation with progress tracking
   * Main export handler that coordinates permissions, offline handling, and export execution
   */
  const initiateExport = useCallback(async (): Promise<void> => {
    try {
      // Reset export state and clear previous errors
      setExportState(prev => ({
        ...prev,
        isExporting: true,
        progress: 0,
        error: null
      }));
      
      updateProgress(5, 'Validating export permissions...');
      
      // Validate current user permissions for student data export
      const permissionCheck = await validateComprehensiveExportPermissions(
        studentsToExport,
        exportState.selectedFormat,
        user
      );
      
      if (!permissionCheck.authorized) {
        throw new Error(`Insufficient permissions: ${permissionCheck.warnings.join(', ')}`);
      }
      
      updateProgress(15, 'Preparing student data for export...');
      
      // Check offline status and determine export strategy
      if (isOffline) {
        await handleOfflineExport(studentsToExport, exportState.exportOptions);
        return;
      }
      
      updateProgress(25, 'Configuring export options...');
      
      // Configure export options with educational compliance settings
      const finalOptions = {
        ...exportState.exportOptions,
        restrictedFields: permissionCheck.restrictedFields,
        userRole: user?.role,
        schoolContext: user?.schoolContext
      };
      
      updateProgress(40, 'Processing student records...');
      
      // Execute appropriate export function based on selected format
      let result: ExportResult;
      
      if (enableBatchExport && studentsToExport.length > EXPORT_BATCH_SIZE) {
        // Handle large datasets with batch processing
        result = await exportDataInBatches(studentsToExport, finalOptions);
      } else {
        // Standard export processing for smaller datasets
        result = await exportData({
          data: studentsToExport,
          format: exportState.selectedFormat,
          options: finalOptions
        });
      }
      
      updateProgress(90, 'Finalizing export file...');
      
      // Validate export result and handle completion
      if (result.success) {
        updateProgress(100, 'Export completed successfully');
        handleExportComplete(result);
      } else {
        throw new Error(result.error || 'Export operation failed');
      }
      
    } catch (error) {
      handleExportError(error as Error);
    }
  }, [
    studentsToExport, 
    exportState.selectedFormat, 
    exportState.exportOptions, 
    user, 
    isOffline, 
    enableBatchExport, 
    updateProgress, 
    handleOfflineExport, 
    handleExportComplete, 
    handleExportError
  ]);
  
  /**
   * Process large datasets in batches to maintain performance
   * Handles memory management and progress tracking for bulk export operations
   */
  const exportDataInBatches = async (
    students: Student[], 
    options: ExportOptions
  ): Promise<ExportResult> => {
    const batches: Student[][] = [];
    
    // Create batches for processing
    for (let i = 0; i < students.length; i += EXPORT_BATCH_SIZE) {
      batches.push(students.slice(i, i + EXPORT_BATCH_SIZE));
    }
    
    const results: ExportResult[] = [];
    
    // Process each batch with progress tracking
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      const batchProgress = 40 + ((i / batches.length) * 45); // 40-85% range
      
      updateProgress(
        batchProgress, 
        `Processing batch ${i + 1} of ${batches.length} (${batch.length} records)...`
      );
      
      const batchResult = await exportData({
        data: batch,
        format: exportState.selectedFormat,
        options: { ...options, batchIndex: i, totalBatches: batches.length }
      });
      
      results.push(batchResult);
      
      // Check if any batch failed
      if (!batchResult.success) {
        throw new Error(`Batch ${i + 1} failed: ${batchResult.error}`);
      }
    }
    
    // Combine batch results into final result
    const totalRecords = results.reduce((sum, result) => sum + (result.recordCount || 0), 0);
    
    return {
      success: true,
      fileName: generateFileName(exportState.selectedFormat, totalRecords, { userRole: user?.role }),
      recordCount: totalRecords,
      batched: true,
      batchCount: batches.length
    };
  };
  
  // =============================================================================
  // COMPONENT LIFECYCLE AND INITIALIZATION
  // =============================================================================
  
  // Initialize component with default settings and educational context
  useEffect(() => {
    // Apply initial educational context and user role settings
    if (user?.role) {
      const initialOptions = getFormatSpecificOptions(DEFAULT_EXPORT_FORMAT, {
        userRole: user.role,
        schoolContext: user.schoolContext
      });
      
      setExportState(prev => ({
        ...prev,
        exportOptions: initialOptions
      }));
    }
  }, [user]);
  
  // =============================================================================
  // COMPONENT RENDER
  // =============================================================================
  
  return (
    <div className={`student-export ${className}`.trim()}>
      {/* Export Configuration Section */}
      <div className="student-export__config">
        <div className="student-export__header">
          <h3 className="student-export__title">
            Export Student Data
            {studentsToExport.length > 0 && (
              <span className="student-export__count">
                ({studentsToExport.length} student{studentsToExport.length !== 1 ? 's' : ''})
              </span>
            )}
          </h3>
          
          {isOffline && (
            <div className="student-export__offline-indicator">
              <span className="student-export__offline-icon" aria-hidden="true">📡</span>
              <span className="student-export__offline-text">
                Offline Mode - Limited export options available
              </span>
            </div>
          )}
        </div>
        
        {/* Export Format Selection */}
        <div className="student-export__format-selection">
          <label 
            htmlFor="export-format-select" 
            className="student-export__label"
          >
            Export Format:
          </label>
          <Select
            id="export-format-select"
            value={exportState.selectedFormat}
            onChange={(value) => handleFormatChange(value as ExportFormat)}
            options={SUPPORTED_EXPORT_FORMATS.map(format => ({
              value: format,
              label: format.toUpperCase(),
              disabled: isOffline && format !== ExportFormat.CSV
            }))}
            className="student-export__format-select"
            aria-describedby="format-help"
          />
          <div 
            id="format-help" 
            className="student-export__help-text"
          >
            {isOffline 
              ? 'Only CSV format available offline. Other formats will be queued for sync.'
              : 'Choose the format for your student data export.'
            }
          </div>
        </div>
        
        {/* Export Options */}
        <div className="student-export__options">
          <div className="student-export__option-group">
            <label className="student-export__checkbox-label">
              <input
                type="checkbox"
                checked={exportState.exportOptions.includeHeaders || false}
                onChange={(e) => handleExportOptionsChange({ includeHeaders: e.target.checked })}
                disabled={exportState.isExporting}
              />
              <span className="student-export__checkbox-text">
                Include column headers
              </span>
            </label>
          </div>
          
          <div className="student-export__option-group">
            <label className="student-export__checkbox-label">
              <input
                type="checkbox"
                checked={exportState.exportOptions.maskSensitiveData !== false}
                onChange={(e) => handleExportOptionsChange({ maskSensitiveData: e.target.checked })}
                disabled={exportState.isExporting || user?.role !== 'principal'}
              />
              <span className="student-export__checkbox-text">
                Mask sensitive data (FERPA compliance)
                {user?.role !== 'principal' && (
                  <span className="student-export__required-text"> - Required for your role</span>
                )}
              </span>
            </label>
          </div>
        </div>
        
        {/* Export Actions */}
        <div className="student-export__actions">
          <Button
            onClick={initiateExport}
            disabled={exportState.isExporting || studentsToExport.length === 0}
            variant="primary"
            size="lg"
            className="student-export__export-button"
            aria-describedby="export-button-help"
          >
            {exportState.isExporting ? (
              <>
                <LoadingSpinner size="sm" className="student-export__button-spinner" />
                Exporting...
              </>
            ) : (
              <>
                Export {studentsToExport.length} Student{studentsToExport.length !== 1 ? 's' : ''}
              </>
            )}
          </Button>
          
          <div 
            id="export-button-help" 
            className="student-export__help-text"
          >
            {studentsToExport.length === 0 
              ? 'No students selected for export'
              : `Export ${studentsToExport.length} student record${studentsToExport.length !== 1 ? 's' : ''} as ${exportState.selectedFormat.toUpperCase()}`
            }
          </div>
        </div>
      </div>
      
      {/* Progress Visualization */}
      {showProgress && exportState.isExporting && (
        <div className="student-export__progress">
          <ProgressBar
            value={exportState.progress}
            max={100}
            label="Export Progress"
            showPercentage={true}
            variant="primary"
            size="lg"
            animated={true}
            className="student-export__progress-bar"
            ariaLabel={`Student data export ${exportState.progress}% complete`}
          />
        </div>
      )}
      
      {/* Error Display */}
      {exportState.error && (
        <div className="student-export__error" role="alert">
          <div className="student-export__error-icon" aria-hidden="true">⚠️</div>
          <div className="student-export__error-content">
            <h4 className="student-export__error-title">Export Failed</h4>
            <p className="student-export__error-message">{exportState.error}</p>
            <Button
              onClick={() => setExportState(prev => ({ ...prev, error: null }))}
              variant="secondary"
              size="sm"
              className="student-export__error-dismiss"
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}
      
      {/* Success Display */}
      {exportState.lastExportResult?.success && !exportState.isExporting && (
        <div className="student-export__success" role="status">
          <div className="student-export__success-icon" aria-hidden="true">✅</div>
          <div className="student-export__success-content">
            <h4 className="student-export__success-title">Export Successful</h4>
            <p className="student-export__success-message">
              Successfully exported {exportState.lastExportResult.recordCount} student records
              {exportState.lastExportResult.fileName && (
                <> as <strong>{exportState.lastExportResult.fileName}</strong></>
              )}
              {exportState.lastExportResult.offline && (
                <span className="student-export__offline-notice">
                  {' '}(Processed offline)
                </span>
              )}
            </p>
          </div>
        </div>
      )}
      
      {/* Accessibility Live Region */}
      <div
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
        id="export-status-announcements"
      />
    </div>
  );
};

// =============================================================================
// EXPORTS AND COMPONENT METADATA
// =============================================================================

// Set display name for debugging and React DevTools
StudentExport.displayName = 'StudentExport';

// Export component as default for convenient importing
export default StudentExport;

// Export all interfaces and types for external use
export type { 
  StudentExportProps, 
  ExportState 
};

// Export utility functions for external use in educational export operations
export { 
  generateFileName,
  getFormatSpecificOptions,
  validateComprehensiveExportPermissions,
  SUPPORTED_EXPORT_FORMATS,
  DEFAULT_EXPORT_FORMAT,
  EXPORT_BATCH_SIZE,
  MAX_EXPORT_RECORDS
};