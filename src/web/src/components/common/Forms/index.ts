/**
 * School Management System PWA - Form Components Barrel Index
 * 
 * Comprehensive barrel index file for the School Management System PWA form components directory.
 * Exports all educational form components including Input, Select, PhotoCapture, FormValidation, 
 * Checkbox, DatePicker, RadioGroup, TextArea, FileUpload, and TimePicker along with their 
 * associated TypeScript interfaces, types, and utilities.
 * 
 * Provides centralized access to WCAG 2.1 AA compliant form components with offline-first 
 * capabilities, educational context validation, FERPA/COPPA compliance, and comprehensive 
 * accessibility support for diverse school management workflows and PWA touch interfaces.
 * 
 * @author School Management System Development Team
 * @version 1.0.0
 * @license MIT
 * 
 * Technical Specifications:
 * - React 18.2+ compatible components
 * - TypeScript 5.3+ type definitions
 * - Offline-first architecture with IndexedDB integration
 * - WCAG 2.1 AA accessibility compliance
 * - FERPA/COPPA educational data privacy compliance
 * - Progressive Web Application optimized for touch interfaces
 * - Educational context-aware validation rules
 * - Multi-device responsive design support
 */

// ============================================================================
// INPUT COMPONENT EXPORTS
// ============================================================================

/**
 * Comprehensive Input component with educational context, validation, and accessibility support
 * 
 * Features:
 * - Educational context-aware validation (student names, IDs, contact information)
 * - WCAG 2.1 AA compliant with screen reader support
 * - Offline-first with local validation and sync queuing
 * - Touch-optimized for mobile and tablet devices
 * - Real-time validation with educational business rules
 * - Auto-save capabilities for uninterrupted data entry
 * - FERPA compliant data handling with encryption support
 */
export {
  Input,
  type InputProps,
  type InputType,
  type InputSize,
  type InputVariant,
  type EducationalContext,
  type ValidationResult,
  type AccessibilityAttributes
} from './Input';

// ============================================================================
// SELECT COMPONENT EXPORTS
// ============================================================================

/**
 * Advanced Select component with educational filtering and offline-first functionality
 * 
 * Features:
 * - Educational data filtering (grade levels, subjects, academic years)
 * - Multi-select support for bulk operations
 * - Offline-compatible with cached option sets
 * - Keyboard navigation and screen reader optimized
 * - Educational role-based option filtering
 * - Touch-friendly dropdown interface
 * - Progressive enhancement for poor network conditions
 */
export {
  Select,
  type SelectProps,
  type SelectOption,
  type SelectValue,
  type MultiSelectValue,
  type SelectSize,
  type SelectVariant
} from './Select';

// ============================================================================
// PHOTO CAPTURE COMPONENT EXPORTS
// ============================================================================

/**
 * Comprehensive PhotoCapture component with camera integration and file upload
 * 
 * Features:
 * - Native camera integration for mobile devices
 * - Progressive file upload with retry mechanisms
 * - Photo compression and optimization for storage efficiency
 * - Educational context validation (student photos, facility documentation)
 * - Offline photo storage with background sync
 * - COPPA compliant photo handling for minors
 * - Drag-and-drop interface for desktop users
 * - Accessibility support for alternative upload methods
 */
export {
  PhotoCapture,
  type PhotoCaptureProps,
  type CapturedPhoto,
  type ProcessedPhoto,
  type PhotoCaptureError,
  type PhotoValidationResult,
  PhotoUploadStatus
} from './PhotoCapture';

// ============================================================================
// FORM VALIDATION COMPONENT EXPORTS
// ============================================================================

/**
 * Central FormValidation orchestration component with FERPA/COPPA compliance
 * 
 * Features:
 * - Comprehensive validation schema management
 * - Educational context-specific validation rules
 * - Real-time and progressive validation
 * - FERPA/COPPA compliance validation for educational data
 * - Offline validation with sync queue integration
 * - Multi-step form validation coordination
 * - Accessibility-compliant error messaging
 * - Auto-save with validation state persistence
 */
export {
  FormValidation,
  type FormValidationProps,
  type FormValidationState,
  type ValidationSchema,
  type ValidationError,
  type ValidationRule
} from './FormValidation';

// ============================================================================
// CHECKBOX COMPONENT EXPORTS
// ============================================================================

/**
 * Accessible Checkbox and CheckboxGroup components with educational compliance
 * 
 * Features:
 * - Individual checkbox and group management
 * - Educational consent form support (COPPA compliance)
 * - Permission and role-based validation
 * - Keyboard navigation and screen reader support
 * - Touch-optimized targets for mobile devices
 * - Offline state management with sync queuing
 * - Educational context validation rules
 * - Bulk selection operations for administrative tasks
 */
export {
  Checkbox,
  CheckboxGroup,
  type CheckboxProps,
  type CheckboxGroupProps,
  type CheckboxOption,
  type CheckboxValidationRules
} from './Checkbox';

// ============================================================================
// DATE PICKER COMPONENT EXPORTS
// ============================================================================

/**
 * Comprehensive DatePicker with COPPA age compliance and academic calendar integration
 * 
 * Features:
 * - COPPA age verification and compliance
 * - Academic calendar integration and validation
 * - Educational date context (enrollment periods, academic years)
 * - Offline calendar functionality with cached academic dates
 * - Accessibility-compliant date selection
 * - Touch-optimized date picker for mobile devices
 * - International date format support
 * - Age calculation and validation for educational compliance
 */
export {
  DatePicker,
  type DatePickerProps,
  type DateChangeEvent,
  DateChangeSource,
  type DateValidationResult,
  type CoppaValidationResult,
  type AcademicCalendarValidationResult
} from './DatePicker';

// ============================================================================
// RADIO GROUP COMPONENT EXPORTS
// ============================================================================

/**
 * Accessible RadioGroup component with role-based filtering and educational compliance
 * 
 * Features:
 * - Educational role-based option filtering
 * - Accessibility-compliant radio group implementation
 * - Touch-optimized selection for mobile interfaces
 * - Offline state management and validation
 * - Educational context-aware option sets
 * - Keyboard navigation with arrow key support
 * - Screen reader optimized with proper ARIA attributes
 * - Responsive orientation handling (horizontal/vertical)
 */
export {
  RadioGroup,
  type RadioGroupProps,
  type RadioOption,
  type RadioGroupOrientation,
  type RadioGroupSize,
  type RadioGroupVariant,
  type RadioGroupAccessibilityAttributes
} from './RadioGroup';

// ============================================================================
// TEXT AREA COMPONENT EXPORTS
// ============================================================================

/**
 * Comprehensive TextArea component with auto-resize and auto-save functionality
 * 
 * Features:
 * - Auto-resize functionality for dynamic content
 * - Auto-save with offline sync queuing
 * - Educational content validation (notes, comments, descriptions)
 * - Touch-optimized text input for mobile devices
 * - Accessibility support with proper labeling
 * - Character count and limit enforcement
 * - Rich text formatting capabilities
 * - Offline draft persistence with conflict resolution
 */
export {
  TextArea,
  type TextAreaProps,
  type TextAreaSize,
  type TextAreaVariant,
  type TextAreaValidationSchema,
  type AutoResizeOptions,
  type AutoSaveOptions,
  type AutoSaveResult
} from './TextArea';

// ============================================================================
// FILE UPLOAD COMPONENT EXPORTS
// ============================================================================

/**
 * FileUpload component with drag-and-drop and educational document management
 * 
 * Features:
 * - Drag-and-drop file upload interface
 * - Educational document type validation and management
 * - Progressive file upload with retry mechanisms
 * - Offline file storage with background sync
 * - File compression and optimization
 * - Educational file type restrictions and validation
 * - Accessibility support for alternative upload methods
 * - Multi-file selection and batch upload capabilities
 */
export {
  FileUpload,
  type FileUploadProps,
  type UploadedFile,
  type FileUploadError,
  type FileValidationResult
} from './FileUpload';

// ============================================================================
// TIME PICKER COMPONENT EXPORTS
// ============================================================================

/**
 * TimePicker component with educational scheduling and accessibility support
 * 
 * Features:
 * - Educational scheduling context (class periods, meetings, events)
 * - Academic calendar integration for time validation
 * - Accessibility-compliant time selection
 * - Touch-optimized time picker for mobile devices
 * - 12/24 hour format support with localization
 * - Offline time validation and storage
 * - Educational time constraints and business rules
 * - Timezone awareness for multi-campus institutions
 */
export {
  TimePicker,
  type TimePickerProps,
  type TimeValue,
  type TimeFormat,
  type TimeValidationResult
} from './TimePicker';

// ============================================================================
// UTILITY EXPORTS AND RE-EXPORTS
// ============================================================================

/**
 * Common form utilities and shared types used across all form components
 * 
 * These utilities provide:
 * - Shared validation logic for educational contexts
 * - Common accessibility attributes and helpers
 * - Offline-first form state management utilities
 * - Educational data privacy compliance helpers
 * - Form synchronization and conflict resolution utilities
 */

// Re-export shared types that are used across multiple components
export type {
  // Shared accessibility types
  AccessibilityAttributes,
  
  // Shared validation types  
  ValidationResult,
  ValidationError,
  ValidationRule,
  
  // Educational context types
  EducationalContext
} from './Input';

// Re-export date-related types that may be used by other components
export type {
  DateChangeEvent,
  DateChangeSource
} from './DatePicker';

// Re-export upload status enum that may be used across file-related components
export {
  PhotoUploadStatus
} from './PhotoCapture';

/**
 * Form Component Collection
 * 
 * Provides a complete collection of all form components for direct access
 * when needed for dynamic form generation or component iteration.
 */
export const FormComponents = {
  Input,
  Select,
  PhotoCapture,
  FormValidation,
  Checkbox,
  CheckboxGroup,
  DatePicker,
  RadioGroup,
  TextArea,
  FileUpload,
  TimePicker
} as const;

/**
 * Form Component Type Collection
 * 
 * Provides access to all component prop types for type checking
 * and dynamic form generation with proper TypeScript support.
 */
export type FormComponentProps = 
  | InputProps
  | SelectProps 
  | PhotoCaptureProps
  | FormValidationProps
  | CheckboxProps
  | CheckboxGroupProps
  | DatePickerProps
  | RadioGroupProps
  | TextAreaProps
  | FileUploadProps
  | TimePickerProps;

/**
 * Educational Form Component Categories
 * 
 * Categorizes form components by their educational use cases for
 * easier component selection and dynamic form generation.
 */
export const EducationalFormCategories = {
  /**
   * Student data entry components
   */
  STUDENT_DATA: ['Input', 'Select', 'DatePicker', 'PhotoCapture'] as const,
  
  /**
   * Academic information components
   */
  ACADEMIC_DATA: ['Select', 'RadioGroup', 'DatePicker', 'TextArea'] as const,
  
  /**
   * Administrative forms
   */
  ADMINISTRATION: ['Input', 'Select', 'Checkbox', 'FileUpload'] as const,
  
  /**
   * Supply and resource management
   */
  RESOURCES: ['Input', 'Select', 'PhotoCapture', 'FileUpload', 'TextArea'] as const,
  
  /**
   * Infrastructure and facilities
   */
  INFRASTRUCTURE: ['Input', 'TextArea', 'PhotoCapture', 'Select', 'DatePicker'] as const,
  
  /**
   * Scheduling and time-based forms
   */
  SCHEDULING: ['TimePicker', 'DatePicker', 'Select', 'RadioGroup'] as const
} as const;

/**
 * Accessibility Configuration Export
 * 
 * Provides default accessibility configurations for educational contexts
 * ensuring WCAG 2.1 AA compliance across all form components.
 */
export const DefaultAccessibilityConfig = {
  /**
   * Minimum touch target size for educational devices (44px x 44px)
   */
  MIN_TOUCH_TARGET: 44,
  
  /**
   * Color contrast ratio for WCAG 2.1 AA compliance (4.5:1)
   */
  MIN_CONTRAST_RATIO: 4.5,
  
  /**
   * Default ARIA attributes for educational form components
   */
  DEFAULT_ARIA_ATTRIBUTES: {
    'aria-required': 'true',
    'aria-invalid': 'false',
    'role': 'textbox'
  }
} as const;

/**
 * Educational Data Validation Export
 * 
 * Provides validation utilities specifically designed for educational data
 * including student information, academic records, and administrative data.
 */
export const EducationalValidators = {
  /**
   * Student ID validation patterns
   */
  STUDENT_ID_PATTERN: /^[A-Z]{2,3}[0-9]{6,8}$/,
  
  /**
   * Academic year validation pattern
   */
  ACADEMIC_YEAR_PATTERN: /^20[0-9]{2}-20[0-9]{2}$/,
  
  /**
   * Grade level validation
   */
  GRADE_LEVELS: ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'] as const,
  
  /**
   * Educational phone number validation
   */
  EDUCATIONAL_PHONE_PATTERN: /^[\+]?[1-9][\d]{0,15}$/
} as const;

/**
 * PWA Form Configuration Export
 * 
 * Provides PWA-specific configuration for form components including
 * offline behavior, sync strategies, and performance optimizations.
 */
export const PWAFormConfig = {
  /**
   * Auto-save interval for offline data persistence (30 seconds)
   */
  AUTO_SAVE_INTERVAL: 30000,
  
  /**
   * Maximum offline storage duration (30 days)
   */
  MAX_OFFLINE_DURATION: 30 * 24 * 60 * 60 * 1000,
  
  /**
   * Sync retry configuration
   */
  SYNC_RETRY_CONFIG: {
    maxRetries: 3,
    retryDelay: 1000,
    exponentialBackoff: true
  },
  
  /**
   * Cache strategies for form data
   */
  CACHE_STRATEGIES: {
    FORM_DATA: 'NetworkFirst',
    VALIDATION_RULES: 'CacheFirst',
    EDUCATIONAL_CONTEXT: 'StaleWhileRevalidate'
  }
} as const;