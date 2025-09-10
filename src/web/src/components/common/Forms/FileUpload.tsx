/**
 * Comprehensive FileUpload Component for School Management System PWA
 * 
 * Provides offline-first file management with educational compliance, implementing drag-and-drop
 * file upload, progress tracking, file validation, FERPA/COPPA compliance, accessibility features,
 * and integration with educational workflows. Supports multiple file types including documents,
 * images, and educational materials with automatic compression, thumbnail generation, and
 * background sync capabilities for uninterrupted school operations.
 * 
 * Features:
 * - Educational context-aware file upload with role-based permissions
 * - Offline-first architecture with sync queue integration
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * - FERPA/COPPA educational compliance validation and audit trails
 * - Drag-and-drop interface with touch-optimized mobile support
 * - Real-time progress tracking with educational micro-interactions
 * - Comprehensive file validation with security scanning
 * - Thumbnail generation and file preview capabilities
 * - Background sync with conflict resolution for offline operations
 * - Role-based theming for Principal, Teacher, Supply Officer, District Admin
 * 
 * @fileoverview Educational FileUpload component with offline-first PWA optimization
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance WCAG 2.1 AA, FERPA, COPPA
 */

// React core imports for component development with hooks and lifecycle management
import React, { // React ^18.2.0 - Core React library for component development
  useState, // React ^18.2.0 - State management for file upload state, progress, and validation
  useEffect, // React ^18.2.0 - Effect hook for cleanup, event listeners, and file processing  
  useRef, // React ^18.2.0 - Ref hook for file input, drop zone, and DOM element access
  useCallback, // React ^18.2.0 - Callback hook for memoizing event handlers and upload functions
  useMemo, // React ^18.2.0 - Memo hook for expensive computations and validation logic
  forwardRef, // React ^18.2.0 - Forward ref for imperative component control and integration
  useImperativeHandle // React ^18.2.0 - Imperative handle for exposing component methods
} from 'react';

// CSS class composition utility for dynamic styling and state management
import clsx from 'clsx'; // ^2.0.0 - Conditional CSS class composition

// Internal service imports for core file management with offline-first capabilities
import { 
  FileService, // Core file management service with offline-first capabilities and educational compliance
  EducationalFileManager // Educational-specific file processing with FERPA/COPPA compliance and context validation
} from '../../../services/storage/fileService';

// Utility imports for validation, formatting, and error handling
import { validateFile } from '../../../utils/validation'; // File validation with educational compliance and security checking
import { formatFileSize } from '../../../utils/formatting'; // Human-readable file size formatting for educational interface
import { handleError } from '../../../utils/errorHandling'; // Centralized error handling for file operations with educational context

// Validation constants and messages for educational requirements
import { 
  FILE_VALIDATION, // File validation constants for educational requirements and compliance
  VALIDATION_MESSAGES // Standardized validation error messages for consistent user feedback
} from '../../../constants/validation';

// React hooks for async operations, offline status, permissions, and theme integration
import { useAsyncOperation } from '../../../hooks/useAsyncOperation'; // Async operation management with offline handling and retry logic
import { useOfflineStatus } from '../../../hooks/useOfflineStatus'; // Offline status management and sync queue integration
import { usePermissions } from '../../../hooks/usePermissions'; // RBAC permission checking for file upload operations
import { useTheme } from '../../../contexts/ThemeContext'; // Theme context for educational design system and accessibility

// UI component imports for buttons, loading indicators, and photo capture integration
import { Button } from '../Buttons/Button'; // Accessible button component with educational theming and permission integration
import { LoadingSpinner } from '../Loading/LoadingSpinner'; // Loading indicator for file upload progress and async operations
import { ProgressBar } from '../Loading/ProgressBar'; // File upload progress visualization with accessibility features
import { PhotoCapture } from './PhotoCapture'; // Advanced photo capture integration for educational file workflows

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

// Supported file types for educational context with MIME type validation
const SUPPORTED_FILE_TYPES = {
  images: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  documents: ['application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  archives: ['application/zip', 'application/x-rar-compressed']
} as const;

// Default maximum file size: 50MB for educational file operations
const DEFAULT_MAX_FILE_SIZE = 50 * 1024 * 1024;

// Upload chunk size: 1MB chunks for large file uploads with progress tracking
const UPLOAD_CHUNK_SIZE = 1024 * 1024;

// Standard thumbnail dimensions for educational file preview
const THUMBNAIL_SIZE = { width: 150, height: 150 };

// Drag and drop interaction messages for educational interface guidance
const DRAG_DROP_MESSAGES = {
  active: 'Drop files here to upload',
  inactive: 'Drag and drop files here, or click to select',
  error: 'Invalid file type or size'
};

// Accessibility announcements for screen reader support and educational context
const ACCESSIBILITY_ANNOUNCEMENTS = {
  uploadStarted: 'File upload started',
  uploadComplete: 'File uploaded successfully', 
  uploadFailed: 'File upload failed',
  validationError: 'File validation failed'
};

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Educational file type enumeration for context-specific file handling
 */
export type EducationalFileType = 'student' | 'facility' | 'supply' | 'staff';

/**
 * File upload validation options with educational context and compliance settings
 */
export interface FileUploadValidationOptions {
  maxSize?: number;
  allowedTypes?: string[];
  educationalContext?: EducationalFileType;
  requireCompliance?: boolean;
  enableSecurityScan?: boolean;
}

/**
 * Validation result interface with comprehensive error details and compliance status
 */
export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  complianceStatus: ComplianceStatus;
}

/**
 * Upload result interface with educational metadata and compliance status
 */
export interface UploadResult {
  fileId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  success: boolean;
  uploadUrl: string | null;
  thumbnailUrl: string | null;
  error: Error | null;
  educationalContext: EducationalFileType;
  complianceStatus: ComplianceStatus;
}

/**
 * Upload progress interface for real-time progress tracking and accessibility
 */
export interface UploadProgress {
  fileId: string;
  fileName: string;
  progress: number;
  uploadedBytes: number;
  totalBytes: number;
  estimatedTimeRemaining: number | null;
  status: 'pending' | 'uploading' | 'complete' | 'error';
}

/**
 * Validation error interface for structured error reporting
 */
export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

/**
 * Validation warning interface for user guidance
 */
export interface ValidationWarning {
  message: string;
  code: string;
}

/**
 * Compliance status interface for FERPA/COPPA validation
 */
export interface ComplianceStatus {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  requiresParentalConsent: boolean;
  auditTrailRequired: boolean;
}

/**
 * File upload progress information with accessibility text
 */
export interface ProgressInfo {
  percentage: number;
  uploadedSize: string;
  totalSize: string;
  accessibilityText: string;
}

/**
 * Comprehensive FileUpload component props with educational context and accessibility
 */
export interface FileUploadProps {
  // File upload configuration
  multiple?: boolean;
  accept?: string[];
  maxSize?: number;
  maxFiles?: number;
  educationalContext?: EducationalFileType;
  entityId?: string;
  
  // Feature toggles
  enableDragDrop?: boolean;
  enablePhotoCapture?: boolean;
  showThumbnails?: boolean;
  enableCompression?: boolean;
  autoUpload?: boolean;
  
  // Event handlers
  onFileSelect?: (files: File[]) => void;
  onUploadComplete?: (results: UploadResult[]) => void;
  onUploadProgress?: (progress: UploadProgress) => void;
  onValidationError?: (errors: ValidationError[]) => void;
  onRemoveFile?: (fileId: string) => void;
  
  // Validation and compliance
  validationRules?: ValidationRule[];
  complianceRequirements?: ComplianceRequirement[];
  
  // UI configuration
  required?: boolean;
  disabled?: boolean;
  label?: string;
  helperText?: string;
  className?: string;
  testId?: string;
}

/**
 * FileUpload component ref interface for imperative component control
 */
export interface FileUploadRef {
  uploadFiles: () => Promise<UploadResult[]>;
  clearFiles: () => void;
  selectFiles: () => void;
  retryFailedUploads: () => Promise<UploadResult[]>;
  validateFiles: () => Promise<ValidationResult[]>;
}

/**
 * Validation rule interface for custom file validation
 */
export interface ValidationRule {
  name: string;
  validator: (file: File) => boolean | Promise<boolean>;
  message: string;
}

/**
 * Compliance requirement interface for FERPA/COPPA validation
 */
export interface ComplianceRequirement {
  type: 'FERPA' | 'COPPA';
  required: boolean;
  configuration: Record<string, any>;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Get appropriate icon for file type based on MIME type and educational context
 * 
 * @param mimeType - File MIME type for icon determination
 * @param educationalContext - Educational context for context-specific icons
 * @returns Icon name or component for file type visualization
 */
export function getFileTypeIcon(
  mimeType: string, 
  educationalContext?: EducationalFileType
): string {
  // Analyze file MIME type and extract file category
  if (mimeType.startsWith('image/')) {
    return educationalContext === 'student' ? 'student-photo' : 'image';
  } else if (mimeType === 'application/pdf') {
    return educationalContext === 'facility' ? 'facility-document' : 'pdf';
  } else if (mimeType.includes('word') || mimeType.includes('document')) {
    return educationalContext === 'supply' ? 'supply-document' : 'document';
  } else if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) {
    return 'spreadsheet';
  } else if (mimeType.startsWith('video/')) {
    return 'video';
  } else if (mimeType.startsWith('audio/')) {
    return 'audio';
  }
  
  // Provide fallback icon for unsupported or unknown file types
  return 'file';
}

/**
 * Comprehensive validation of file list with educational compliance and security checking
 * 
 * @param files - File list for validation
 * @param options - Validation configuration with educational context
 * @returns Comprehensive validation result with error details and compliance status
 */
export function validateFileList(
  files: FileList | File[], 
  options: FileUploadValidationOptions = {}
): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];
  const filesArray = Array.from(files);
  
  // Validate each file against size, type, and security requirements
  for (let i = 0; i < filesArray.length; i++) {
    const file = filesArray[i];
    
    // Check file size limits
    const maxSize = options.maxSize || DEFAULT_MAX_FILE_SIZE;
    if (file.size > maxSize) {
      errors.push({
        field: `file_${i}`,
        message: `File "${file.name}" exceeds maximum size of ${formatFileSize(maxSize)}`,
        code: 'FILE_TOO_LARGE'
      });
    }
    
    // Validate file type
    if (options.allowedTypes && options.allowedTypes.length > 0) {
      const isTypeAllowed = options.allowedTypes.some(type => 
        file.type === type || file.name.toLowerCase().endsWith(type.replace('*', ''))
      );
      
      if (!isTypeAllowed) {
        errors.push({
          field: `file_${i}`,
          message: `File type "${file.type}" is not supported`,
          code: 'UNSUPPORTED_FORMAT'
        });
      }
    }
    
    // Check educational compliance for file content and context
    if (options.requireCompliance && options.educationalContext) {
      // Apply FERPA/COPPA validation for sensitive educational files
      if (options.educationalContext === 'student') {
        // Check for potential PII in filename
        const containsPII = /\b(ssn|social|dob|birthdate)\b/i.test(file.name);
        if (containsPII) {
          warnings.push({
            message: `File "${file.name}" may contain sensitive student information`,
            code: 'POTENTIAL_PII'
          });
        }
      }
    }
    
    // Security validation
    if (options.enableSecurityScan) {
      // Check for potentially dangerous file extensions
      const dangerousExtensions = ['.exe', '.scr', '.bat', '.cmd', '.com', '.pif', '.vbs', '.js'];
      const hasRiskyExtension = dangerousExtensions.some(ext => 
        file.name.toLowerCase().endsWith(ext)
      );
      
      if (hasRiskyExtension) {
        errors.push({
          field: `file_${i}`,
          message: `File "${file.name}" has a potentially unsafe file type`,
          code: 'UNSAFE_FILE_TYPE'
        });
      }
    }
  }
  
  // Return detailed validation results with actionable error messages
  const complianceStatus: ComplianceStatus = {
    ferpaCompliant: options.requireCompliance ? errors.length === 0 : true,
    coppaCompliant: options.requireCompliance ? errors.length === 0 : true,
    requiresParentalConsent: options.educationalContext === 'student' && warnings.length > 0,
    auditTrailRequired: options.requireCompliance || false
  };
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    complianceStatus
  };
}

/**
 * Format upload progress information for accessible user feedback
 * 
 * @param progress - Upload progress percentage (0-100)
 * @param uploadedBytes - Number of bytes uploaded
 * @param totalBytes - Total file size in bytes
 * @returns Formatted progress information with accessibility text
 */
export function formatUploadProgress(
  progress: number, 
  uploadedBytes: number, 
  totalBytes: number
): ProgressInfo {
  // Calculate percentage completion and format for display
  const percentage = Math.min(100, Math.max(0, progress));
  
  // Convert bytes to human-readable file size format
  const uploadedSize = formatFileSize(uploadedBytes);
  const totalSize = formatFileSize(totalBytes);
  
  // Generate accessible progress text for screen readers
  const accessibilityText = `Upload ${percentage.toFixed(1)}% complete. ${uploadedSize} of ${totalSize} uploaded.`;
  
  // Return comprehensive progress information object
  return {
    percentage,
    uploadedSize,
    totalSize,
    accessibilityText
  };
}

// =============================================================================
// MAIN COMPONENT IMPLEMENTATION  
// =============================================================================

/**
 * Comprehensive FileUpload component providing drag-and-drop functionality, progress tracking,
 * validation, and educational compliance for the School Management System PWA. Supports
 * offline-first operation, multiple file types, thumbnail generation, and seamless integration
 * with educational workflows.
 */
export const FileUpload = forwardRef<FileUploadRef, FileUploadProps>(
  (props, ref) => {
    const {
      multiple = false,
      accept = [],
      maxSize = DEFAULT_MAX_FILE_SIZE,
      maxFiles = 10,
      educationalContext = 'student',
      entityId,
      enableDragDrop = true,
      enablePhotoCapture = false,
      showThumbnails = true,
      enableCompression = true,
      autoUpload = false,
      onFileSelect,
      onUploadComplete,
      onUploadProgress,
      onValidationError,
      onRemoveFile,
      validationRules = [],
      complianceRequirements = [],
      required = false,
      disabled = false,
      label,
      helperText,
      className,
      testId
    } = props;
    
    // =============================================================================
    // COMPONENT STATE AND REFS
    // =============================================================================
    
    // File selection and upload state management
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [uploadResults, setUploadResults] = useState<Map<string, UploadResult>>(new Map());
    const [uploadProgress, setUploadProgress] = useState<Map<string, UploadProgress>>(new Map());
    const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
    const [isDragOver, setIsDragOver] = useState(false);
    const [thumbnails, setThumbnails] = useState<Map<string, string>>(new Map());
    
    // Component refs for DOM manipulation and integration
    const fileInputRef = useRef<HTMLInputElement>(null);
    const dropZoneRef = useRef<HTMLDivElement>(null);
    const progressAnnouncementRef = useRef<HTMLDivElement>(null);
    
    // Service instances for file operations and educational management
    const fileService = useMemo(() => new FileService(), []);
    const educationalFileManager = useMemo(() => new EducationalFileManager(), []);
    
    // =============================================================================
    // HOOK INTEGRATIONS FOR PWA AND EDUCATIONAL FEATURES
    // =============================================================================
    
    // Async operation management with offline handling and retry logic
    const { execute: executeAsync, isLoading, error } = useAsyncOperation({
      enableOfflineMode: true,
      retryAttempts: 3,
      educationalContext: {
        entityType: 'file_upload',
        operationType: 'upload',
        schoolId: entityId || 'default'
      }
    });
    
    // Offline status management and sync queue integration  
    const { isOffline, addToSyncQueue, syncQueueSize } = useOfflineStatus({
      monitorNetworkQuality: true,
      adaptToConnection: true
    });
    
    // RBAC permission checking for file upload operations
    const { checkPermission, checkEducationalCompliance } = usePermissions({
      enableCaching: true,
      enableCompliance: true,
      auditTrail: true
    });
    
    // Theme context for educational design system and accessibility
    const { currentTheme, isDarkMode, isHighContrast } = useTheme();
    
    // =============================================================================
    // COMPUTED VALUES AND MEMOIZED PROPERTIES
    // =============================================================================
    
    // Generate unique component ID for accessibility labeling
    const componentId = useMemo(() => 
      testId || `file-upload-${educationalContext}-${Date.now()}`
    , [testId, educationalContext]);
    
    // Compute accepted file types based on educational context and configuration
    const acceptedTypes = useMemo(() => {
      if (accept.length > 0) return accept;
      
      // Apply educational context-specific defaults
      switch (educationalContext) {
        case 'student':
          return [...SUPPORTED_FILE_TYPES.images, ...SUPPORTED_FILE_TYPES.documents];
        case 'facility':
          return [...SUPPORTED_FILE_TYPES.images, 'application/pdf'];
        case 'supply':
          return [...SUPPORTED_FILE_TYPES.documents, ...SUPPORTED_FILE_TYPES.images];
        case 'staff':
          return [...SUPPORTED_FILE_TYPES.documents];
        default:
          return Object.values(SUPPORTED_FILE_TYPES).flat();
      }
    }, [accept, educationalContext]);
    
    // Generate CSS classes with educational context and accessibility
    const containerClasses = useMemo(() => clsx(
      'file-upload',
      `file-upload--${educationalContext}`,
      {
        'file-upload--drag-over': isDragOver,
        'file-upload--disabled': disabled,
        'file-upload--offline': isOffline,
        'file-upload--loading': isLoading,
        'file-upload--high-contrast': isHighContrast,
        'file-upload--dark': isDarkMode,
        'file-upload--has-files': selectedFiles.length > 0,
        'file-upload--required': required
      },
      className
    ), [educationalContext, isDragOver, disabled, isOffline, isLoading, isHighContrast, isDarkMode, selectedFiles.length, required, className]);
    
    // =============================================================================
    // FILE HANDLING FUNCTIONS
    // =============================================================================
    
    /**
     * Handle file selection from input or drag-and-drop with comprehensive validation
     * and educational compliance
     */
    const handleFileSelection = useCallback(async (
      files: FileList | File[],
      source: 'input' | 'drag-drop' | 'camera' = 'input'
    ): Promise<void> => {
      try {
        // Validate file selection permissions and educational context requirements
        const hasUploadPermission = checkPermission(
          `${educationalContext}_files`,
          'CREATE',
          { educationalContext, entityId }
        );
        
        if (!hasUploadPermission) {
          throw new Error('Insufficient permissions to upload files');
        }
        
        const filesArray = Array.from(files);
        
        // Check maximum file count limits
        if (selectedFiles.length + filesArray.length > maxFiles) {
          throw new Error(`Cannot upload more than ${maxFiles} files`);
        }
        
        // Apply comprehensive file validation including size, type, and security checks
        const validationOptions: FileUploadValidationOptions = {
          maxSize,
          allowedTypes: acceptedTypes,
          educationalContext,
          requireCompliance: complianceRequirements.length > 0,
          enableSecurityScan: true
        };
        
        const validationResult = validateFileList(files, validationOptions);
        
        if (!validationResult.isValid) {
          setValidationErrors(validationResult.errors);
          onValidationError?.(validationResult.errors);
          return;
        }
        
        // Check FERPA/COPPA compliance for educational file uploads
        for (const requirement of complianceRequirements) {
          const complianceResult = await checkEducationalCompliance({
            dataType: 'file_upload',
            accessPurpose: `${educationalContext} file management`,
            studentAge: null,
            requiresFERPA: requirement.type === 'FERPA',
            requiresCOPPA: requirement.type === 'COPPA'
          });
          
          if (!complianceResult.isCompliant) {
            throw new Error(`Compliance validation failed: ${complianceResult.ferpaStatus}`);
          }
        }
        
        // Process files with compression and thumbnail generation if enabled
        const processedFiles: File[] = [];
        for (const file of filesArray) {
          let processedFile = file;
          
          // Apply compression for supported file types
          if (enableCompression && file.type.startsWith('image/')) {
            try {
              processedFile = await fileService.compressFile(file);
            } catch (compressionError) {
              console.warn('File compression failed:', compressionError);
              // Continue with original file if compression fails
            }
          }
          
          // Generate thumbnail if enabled and supported
          if (showThumbnails && (file.type.startsWith('image/') || file.type === 'application/pdf')) {
            try {
              const thumbnail = await fileService.generateThumbnail(processedFile);
              setThumbnails(prev => new Map(prev).set(processedFile.name, thumbnail));
            } catch (thumbnailError) {
              console.warn('Thumbnail generation failed:', thumbnailError);
            }
          }
          
          processedFiles.push(processedFile);
        }
        
        // Update component state with validated files and progress information
        setSelectedFiles(prev => [...prev, ...processedFiles]);
        setValidationErrors([]);
        
        // Generate accessibility announcements for file selection feedback
        announceToScreenReader(`${processedFiles.length} files selected for upload`);
        
        // Trigger file selection callback
        onFileSelect?.(processedFiles);
        
        // Trigger auto-upload if configured and validation passes
        if (autoUpload && processedFiles.length > 0) {
          await uploadFiles(processedFiles);
        }
        
      } catch (error) {
        // Handle validation errors with educational-specific error messaging
        const errorMessage = error instanceof Error ? error.message : 'File selection failed';
        
        handleError(error, {
          educationalContext: {
            entityType: 'file_upload',
            operationType: 'file_selection',
            schoolId: entityId || 'default'
          },
          userRole: currentTheme.educationalRole,
          notifyUser: true
        });
        
        setValidationErrors([{
          field: 'file_selection',
          message: errorMessage,
          code: 'SELECTION_ERROR'
        }]);
        
        onValidationError?.([{
          field: 'file_selection',
          message: errorMessage,
          code: 'SELECTION_ERROR'
        }]);
      }
    }, [
      checkPermission,
      educationalContext,
      entityId,
      selectedFiles.length,
      maxFiles,
      maxSize,
      acceptedTypes,
      complianceRequirements,
      onValidationError,
      enableCompression,
      showThumbnails,
      fileService,
      onFileSelect,
      autoUpload,
      checkEducationalCompliance,
      currentTheme.educationalRole
    ]);
    
    /**
     * Upload files with progress tracking, offline handling, and educational compliance validation
     */
    const uploadFiles = useCallback(async (
      filesToUpload: File[] = selectedFiles
    ): Promise<UploadResult[]> => {
      if (filesToUpload.length === 0) return [];
      
      return executeAsync(async () => {
        const results: UploadResult[] = [];
        
        // Validate upload permissions and educational compliance requirements
        const hasUploadPermission = checkPermission(
          `${educationalContext}_files`,
          'CREATE',
          { educationalContext, entityId }
        );
        
        if (!hasUploadPermission) {
          throw new Error('Insufficient permissions to upload files');
        }
        
        // Initialize upload progress tracking with accessibility announcements
        announceToScreenReader('File upload started');
        
        // Process files individually or in batches based on configuration
        for (let i = 0; i < filesToUpload.length; i++) {
          const file = filesToUpload[i];
          const fileId = `${file.name}-${Date.now()}-${i}`;
          
          try {
            // Initialize progress tracking
            const initialProgress: UploadProgress = {
              fileId,
              fileName: file.name,
              progress: 0,
              uploadedBytes: 0,
              totalBytes: file.size,
              estimatedTimeRemaining: null,
              status: 'pending'
            };
            
            setUploadProgress(prev => new Map(prev).set(fileId, initialProgress));
            
            // Handle offline scenarios with sync queue integration
            if (isOffline) {
              await addToSyncQueue({
                type: 'file_upload',
                data: {
                  file,
                  educationalContext,
                  entityId,
                  uploadOptions: {
                    enableCompression,
                    generateThumbnail: showThumbnails
                  }
                },
                priority: educationalContext === 'student' ? 'high' : 'medium'
              });
              
              // Create offline upload result
              const offlineResult: UploadResult = {
                fileId,
                fileName: file.name,
                fileSize: file.size,
                mimeType: file.type,
                success: true,
                uploadUrl: null,
                thumbnailUrl: thumbnails.get(file.name) || null,
                error: null,
                educationalContext,
                complianceStatus: {
                  ferpaCompliant: true,
                  coppaCompliant: true,
                  requiresParentalConsent: false,
                  auditTrailRequired: true
                }
              };
              
              results.push(offlineResult);
              continue;
            }
            
            // Apply educational file processing including metadata and audit trails
            const uploadOptions = {
              educationalContext,
              entityId,
              enableCompression,
              generateThumbnail: showThumbnails,
              onProgress: (progressEvent: ProgressEvent) => {
                const progress = (progressEvent.loaded / progressEvent.total) * 100;
                const updatedProgress: UploadProgress = {
                  ...initialProgress,
                  progress,
                  uploadedBytes: progressEvent.loaded,
                  status: progress >= 100 ? 'complete' : 'uploading'
                };
                
                setUploadProgress(prev => new Map(prev).set(fileId, updatedProgress));
                onUploadProgress?.(updatedProgress);
              }
            };
            
            // Execute file upload with educational context
            const uploadResult = await educationalFileManager.processStudentDocument(file, uploadOptions);
            
            // Handle upload success
            const successResult: UploadResult = {
              fileId,
              fileName: file.name,
              fileSize: file.size,
              mimeType: file.type,
              success: true,
              uploadUrl: uploadResult.url,
              thumbnailUrl: uploadResult.thumbnailUrl || thumbnails.get(file.name) || null,
              error: null,
              educationalContext,
              complianceStatus: {
                ferpaCompliant: uploadResult.ferpaCompliant,
                coppaCompliant: uploadResult.coppaCompliant,
                requiresParentalConsent: uploadResult.requiresParentalConsent,
                auditTrailRequired: true
              }
            };
            
            results.push(successResult);
            setUploadResults(prev => new Map(prev).set(fileId, successResult));
            
            // Update progress to complete
            setUploadProgress(prev => {
              const updated = new Map(prev);
              const progressData = updated.get(fileId);
              if (progressData) {
                updated.set(fileId, { ...progressData, status: 'complete', progress: 100 });
              }
              return updated;
            });
            
          } catch (fileError) {
            // Handle individual file upload errors
            const errorResult: UploadResult = {
              fileId,
              fileName: file.name,
              fileSize: file.size,
              mimeType: file.type,
              success: false,
              uploadUrl: null,
              thumbnailUrl: null,
              error: fileError instanceof Error ? fileError : new Error('Upload failed'),
              educationalContext,
              complianceStatus: {
                ferpaCompliant: false,
                coppaCompliant: false,
                requiresParentalConsent: false,
                auditTrailRequired: true
              }
            };
            
            results.push(errorResult);
            setUploadResults(prev => new Map(prev).set(fileId, errorResult));
            
            // Update progress to error state
            setUploadProgress(prev => {
              const updated = new Map(prev);
              const progressData = updated.get(fileId);
              if (progressData) {
                updated.set(fileId, { ...progressData, status: 'error' });
              }
              return updated;
            });
            
            // Handle error with educational context logging
            handleError(fileError, {
              educationalContext: {
                entityType: 'file_upload',
                operationType: 'individual_upload',
                schoolId: entityId || 'default'
              },
              userRole: currentTheme.educationalRole,
              notifyUser: false
            });
          }
        }
        
        // Complete upload process with success notifications and file metadata
        announceToScreenReader(`Upload complete. ${results.filter(r => r.success).length} files uploaded successfully.`);
        onUploadComplete?.(results);
        
        return results;
      });
    }, [
      selectedFiles,
      executeAsync,
      checkPermission,
      educationalContext,
      entityId,
      isOffline,
      addToSyncQueue,
      enableCompression,
      showThumbnails,
      thumbnails,
      onUploadProgress,
      educationalFileManager,
      onUploadComplete,
      currentTheme.educationalRole
    ]);
    
    /**
     * Handle drag and drop events with accessibility support and educational validation
     */
    const handleDragEvents = useCallback((
      event: DragEvent,
      eventType: 'enter' | 'over' | 'leave' | 'drop'
    ): void => {
      // Prevent default browser behavior for file drag operations
      event.preventDefault();
      event.stopPropagation();
      
      if (disabled || !enableDragDrop) return;
      
      switch (eventType) {
        case 'enter':
        case 'over':
          // Update drag state for visual feedback and accessibility announcements
          if (!isDragOver) {
            setIsDragOver(true);
            announceToScreenReader(DRAG_DROP_MESSAGES.active);
          }
          break;
          
        case 'leave':
          // Check if leaving the drop zone completely
          const rect = dropZoneRef.current?.getBoundingClientRect();
          if (rect && (
            event.clientX <= rect.left ||
            event.clientX >= rect.right ||
            event.clientY <= rect.top ||
            event.clientY >= rect.bottom
          )) {
            setIsDragOver(false);
          }
          break;
          
        case 'drop':
          // Reset drag state after drop completion
          setIsDragOver(false);
          
          // Handle file drop with comprehensive validation and processing
          const files = event.dataTransfer?.files;
          if (files && files.length > 0) {
            handleFileSelection(files, 'drag-drop');
          }
          break;
      }
    }, [disabled, enableDragDrop, isDragOver, handleFileSelection]);
    
    /**
     * Remove file from upload queue with confirmation and educational compliance checking
     */
    const removeFile = useCallback(async (
      fileId: string,
      fileName?: string
    ): Promise<void> => {
      try {
        // Validate removal permissions and educational compliance requirements
        const hasRemovePermission = checkPermission(
          `${educationalContext}_files`,
          'DELETE',
          { educationalContext, entityId }
        );
        
        if (!hasRemovePermission) {
          throw new Error('Insufficient permissions to remove files');
        }
        
        // Find file by ID or name
        const fileToRemove = fileName ? 
          selectedFiles.find(f => f.name === fileName) :
          selectedFiles.find(f => `${f.name}-${Date.now()}` === fileId);
        
        if (!fileToRemove) return;
        
        // Remove file from component state and upload queue
        setSelectedFiles(prev => prev.filter(f => f !== fileToRemove));
        setUploadResults(prev => {
          const updated = new Map(prev);
          updated.delete(fileId);
          return updated;
        });
        setUploadProgress(prev => {
          const updated = new Map(prev);
          updated.delete(fileId);
          return updated;
        });
        
        // Clean up temporary data including thumbnails and cached content
        setThumbnails(prev => {
          const updated = new Map(prev);
          updated.delete(fileToRemove.name);
          return updated;
        });
        
        // Update accessibility announcements for file removal feedback
        announceToScreenReader(`File "${fileToRemove.name}" removed`);
        
        // Trigger removal callback
        onRemoveFile?.(fileId);
        
      } catch (error) {
        handleError(error, {
          educationalContext: {
            entityType: 'file_upload',
            operationType: 'file_removal',
            schoolId: entityId || 'default'
          },
          userRole: currentTheme.educationalRole,
          notifyUser: true
        });
      }
    }, [
      checkPermission,
      educationalContext,
      entityId,
      selectedFiles,
      onRemoveFile,
      currentTheme.educationalRole
    ]);
    
    // =============================================================================
    // ACCESSIBILITY AND UTILITY FUNCTIONS
    // =============================================================================
    
    /**
     * Announce messages to screen readers for accessibility
     */
    const announceToScreenReader = useCallback((message: string): void => {
      if (progressAnnouncementRef.current) {
        progressAnnouncementRef.current.textContent = message;
      }
    }, []);
    
    /**
     * Generate comprehensive accessibility properties for WCAG 2.1 AA compliance
     */
    const getAccessibilityProps = useCallback(() => {
      return {
        'aria-label': label || `File upload for ${educationalContext}`,
        'aria-describedby': `${componentId}-description ${componentId}-help`,
        'aria-required': required,
        'aria-disabled': disabled,
        'aria-busy': isLoading,
        'role': 'region',
        'tabIndex': disabled ? -1 : 0
      };
    }, [label, educationalContext, componentId, required, disabled, isLoading]);
    
    // =============================================================================
    // IMPERATIVE HANDLE FOR REF ACCESS
    // =============================================================================
    
    useImperativeHandle(ref, () => ({
      uploadFiles: () => uploadFiles(),
      clearFiles: () => {
        setSelectedFiles([]);
        setUploadResults(new Map());
        setUploadProgress(new Map());
        setThumbnails(new Map());
        setValidationErrors([]);
      },
      selectFiles: () => {
        fileInputRef.current?.click();
      },
      retryFailedUploads: () => {
        const failedFiles = selectedFiles.filter(file => {
          const result = Array.from(uploadResults.values()).find(r => r.fileName === file.name);
          return result && !result.success;
        });
        return uploadFiles(failedFiles);
      },
      validateFiles: async () => {
        const validationOptions: FileUploadValidationOptions = {
          maxSize,
          allowedTypes: acceptedTypes,
          educationalContext,
          requireCompliance: complianceRequirements.length > 0
        };
        
        const results = selectedFiles.map(file => validateFileList([file], validationOptions));
        return results;
      }
    }), [uploadFiles, selectedFiles, uploadResults, maxSize, acceptedTypes, educationalContext, complianceRequirements]);
    
    // =============================================================================
    // EFFECT HANDLERS
    // =============================================================================
    
    // Set up drag and drop event listeners
    useEffect(() => {
      const dropZone = dropZoneRef.current;
      if (!dropZone || !enableDragDrop || disabled) return;
      
      const handleDragEnter = (e: DragEvent) => handleDragEvents(e, 'enter');
      const handleDragOver = (e: DragEvent) => handleDragEvents(e, 'over');
      const handleDragLeave = (e: DragEvent) => handleDragEvents(e, 'leave');
      const handleDrop = (e: DragEvent) => handleDragEvents(e, 'drop');
      
      dropZone.addEventListener('dragenter', handleDragEnter);
      dropZone.addEventListener('dragover', handleDragOver);
      dropZone.addEventListener('dragleave', handleDragLeave);
      dropZone.addEventListener('drop', handleDrop);
      
      return () => {
        dropZone.removeEventListener('dragenter', handleDragEnter);
        dropZone.removeEventListener('dragover', handleDragOver);
        dropZone.removeEventListener('dragleave', handleDragLeave);
        dropZone.removeEventListener('drop', handleDrop);
      };
    }, [enableDragDrop, disabled, handleDragEvents]);
    
    // =============================================================================
    // COMPONENT RENDER
    // =============================================================================
    
    return (
      <div 
        className={containerClasses}
        data-testid={testId}
        {...getAccessibilityProps()}
      >
        {/* Component Label */}
        {label && (
          <label htmlFor={`${componentId}-input`} className="file-upload__label">
            {label}
            {required && <span className="file-upload__required" aria-label="required">*</span>}
          </label>
        )}
        
        {/* Helper Text */}
        {helperText && (
          <div id={`${componentId}-help`} className="file-upload__helper-text">
            {helperText}
          </div>
        )}
        
        {/* Drop Zone */}
        <div
          ref={dropZoneRef}
          className={clsx('file-upload__drop-zone', {
            'file-upload__drop-zone--active': isDragOver,
            'file-upload__drop-zone--disabled': disabled
          })}
        >
          {/* File Input */}
          <input
            ref={fileInputRef}
            id={`${componentId}-input`}
            type="file"
            multiple={multiple}
            accept={acceptedTypes.join(',')}
            disabled={disabled || isLoading}
            onChange={(e) => e.target.files && handleFileSelection(e.target.files, 'input')}
            className="file-upload__input sr-only"
          />
          
          {/* Drop Zone Content */}
          <div className="file-upload__drop-zone-content">
            {selectedFiles.length === 0 ? (
              <>
                <div className="file-upload__icon">
                  <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                
                <div className="file-upload__message">
                  <p className="file-upload__primary-message">
                    {isDragOver ? DRAG_DROP_MESSAGES.active : DRAG_DROP_MESSAGES.inactive}
                  </p>
                  
                  <p className="file-upload__secondary-message">
                    Supported formats: {acceptedTypes.map(type => type.split('/')[1]).join(', ')}
                  </p>
                  
                  <p className="file-upload__size-limit">
                    Maximum file size: {formatFileSize(maxSize)}
                  </p>
                </div>
                
                <div className="file-upload__actions">
                  <Button
                    variant="primary"
                    size="md"
                    disabled={disabled || isLoading}
                    onClick={() => fileInputRef.current?.click()}
                    className="file-upload__select-button"
                  >
                    Select Files
                  </Button>
                  
                  {enablePhotoCapture && (
                    <PhotoCapture
                      onCapture={(file) => handleFileSelection([file], 'camera')}
                      educationalContext={educationalContext}
                      disabled={disabled || isLoading}
                    />
                  )}
                </div>
              </>
            ) : (
              <div className="file-upload__file-list">
                <div className="file-upload__file-list-header">
                  <h3 className="file-upload__file-list-title">
                    Selected Files ({selectedFiles.length})
                  </h3>
                  
                  {!autoUpload && selectedFiles.length > 0 && (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={disabled || isLoading}
                      onClick={() => uploadFiles()}
                      className="file-upload__upload-button"
                    >
                      {isLoading ? <LoadingSpinner size="sm" /> : null}
                      Upload Files
                    </Button>
                  )}
                </div>
                
                <div className="file-upload__files">
                  {selectedFiles.map((file, index) => {
                    const fileId = `${file.name}-${Date.now()}-${index}`;
                    const progress = uploadProgress.get(fileId);
                    const result = uploadResults.get(fileId);
                    const thumbnail = thumbnails.get(file.name);
                    
                    return (
                      <div key={fileId} className="file-upload__file-item">
                        {/* File Thumbnail */}
                        {showThumbnails && thumbnail && (
                          <div className="file-upload__file-thumbnail">
                            <img src={thumbnail} alt={`Preview of ${file.name}`} />
                          </div>
                        )}
                        
                        {/* File Icon */}
                        {(!showThumbnails || !thumbnail) && (
                          <div className="file-upload__file-icon">
                            <span className={`icon-${getFileTypeIcon(file.type, educationalContext)}`} />
                          </div>
                        )}
                        
                        {/* File Info */}
                        <div className="file-upload__file-info">
                          <div className="file-upload__file-name" title={file.name}>
                            {file.name}
                          </div>
                          <div className="file-upload__file-size">
                            {formatFileSize(file.size)}
                          </div>
                          
                          {/* Progress Bar */}
                          {progress && progress.status !== 'complete' && progress.status !== 'error' && (
                            <ProgressBar
                              value={progress.progress}
                              max={100}
                              size="sm"
                              variant={progress.status === 'error' ? 'error' : 'primary'}
                              showPercentage={true}
                              label={`Uploading ${file.name}`}
                              className="file-upload__file-progress"
                            />
                          )}
                          
                          {/* Upload Status */}
                          {result && (
                            <div className={clsx('file-upload__file-status', {
                              'file-upload__file-status--success': result.success,
                              'file-upload__file-status--error': !result.success
                            })}>
                              {result.success ? (
                                <span className="file-upload__status-success">
                                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                  </svg>
                                  Uploaded
                                </span>
                              ) : (
                                <span className="file-upload__status-error">
                                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                  </svg>
                                  {result.error?.message || 'Upload failed'}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        
                        {/* Remove File Button */}
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={disabled || (progress && progress.status === 'uploading')}
                          onClick={() => removeFile(fileId, file.name)}
                          className="file-upload__remove-button"
                          ariaLabel={`Remove ${file.name}`}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Validation Errors */}
        {validationErrors.length > 0 && (
          <div className="file-upload__errors" role="alert" aria-live="polite">
            <div className="file-upload__errors-title">
              Please fix the following errors:
            </div>
            <ul className="file-upload__errors-list">
              {validationErrors.map((error, index) => (
                <li key={index} className="file-upload__error-item">
                  {error.message}
                </li>
              ))}
            </ul>
          </div>
        )}
        
        {/* Offline Status Indicator */}
        {isOffline && (
          <div className="file-upload__offline-indicator">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.367zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z" clipRule="evenodd" />
            </svg>
            Files will be uploaded when connection is restored
            {syncQueueSize > 0 && ` (${syncQueueSize} files queued)`}
          </div>
        )}
        
        {/* Screen Reader Announcements */}
        <div 
          ref={progressAnnouncementRef}
          className="sr-only" 
          aria-live="polite" 
          aria-atomic="true"
        />
        
        {/* Component Description for Accessibility */}
        <div id={`${componentId}-description`} className="sr-only">
          File upload component for {educationalContext} files. 
          {enableDragDrop ? 'Supports drag and drop. ' : ''}
          Maximum file size: {formatFileSize(maxSize)}. 
          Accepted formats: {acceptedTypes.join(', ')}.
        </div>
      </div>
    );
  }
);

// Set display name for debugging
FileUpload.displayName = 'FileUpload';

// =============================================================================
// EXPORTS
// =============================================================================

// Export component and types
export default FileUpload;
export type {
  FileUploadProps,
  FileUploadRef,
  UploadResult,
  UploadProgress,
  ValidationResult,
  EducationalFileType,
  ValidationError
};