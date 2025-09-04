/**
 * Comprehensive Staff Component Index for School Management System PWA
 * 
 * Provides centralized exports for all educational workforce management components
 * with complete staff management ecosystem including primary components, specialized
 * components, and supporting interfaces. Features FERPA compliance, offline-first
 * capabilities, role-based access control, and PWA optimization for educational
 * institutions.
 * 
 * @fileoverview Staff Management Component Library Index
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, Educational Data Privacy Standards
 */

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/**
 * Staff component library version for compatibility tracking and feature detection
 */
export const STAFF_COMPONENT_VERSION = '1.0.0';

/**
 * Educational staff management component library description for metadata and documentation
 */
export const STAFF_MODULE_DESCRIPTION = 'Educational staff management component library';

/**
 * FERPA compliance support indicator for educational data privacy requirements
 */
export const SUPPORTED_FERPA_COMPLIANCE = true;

/**
 * Offline operations support indicator for PWA functionality and IndexedDB integration
 */
export const SUPPORTS_OFFLINE_OPERATIONS = true;

// =============================================================================
// PRIMARY STAFF MANAGEMENT COMPONENTS
// =============================================================================

/**
 * Primary staff management orchestration component with comprehensive workforce
 * administration capabilities, offline-first operation, and FERPA compliance
 */
export { 
  default as StaffManagement,
  type StaffManagementProps,
  type StaffManagementState,
  type StaffManagementOptions
} from './StaffManagement';

/**
 * Advanced staff directory listing component with filtering, search, bulk operations,
 * and educational compliance features for comprehensive personnel management
 */
export {
  default as StaffList,
  type StaffListProps,
  type StaffViewMode,
  type StaffDataResult,
  type BulkOperationResult
} from './StaffList';

/**
 * Comprehensive staff profile creation and editing form with FERPA compliance,
 * role assignments, professional development integration, and educational context
 */
export {
  default as StaffForm,
  type StaffFormProps,
  type FormMode,
  type ValidationMode,
  type SaveMode,
  type FormSection,
  type StaffValidationResult,
  type SaveResult,
  type EducationalContext
} from './StaffForm';

/**
 * Educational staff directory browsing component with search, filtering,
 * contact management, and role-based access control for institutional navigation
 */
export {
  default as StaffDirectory,
  type StaffDirectoryProps,
  DirectoryViewMode,
  type StaffDirectoryState
} from './StaffDirectory';

// =============================================================================
// SPECIALIZED STAFF COMPONENTS
// =============================================================================

/**
 * Advanced role assignment management component with educational RBAC hierarchy,
 * permission preview, constraint validation, and audit trail integration
 */
export {
  default as RoleAssignment,
  type RoleAssignmentProps,
  type RoleAssignmentFormData,
  type PermissionPreview,
  type ValidationResult
} from './RoleAssignment';

/**
 * Detailed staff information display component with comprehensive profile viewing
 * and FERPA-compliant data presentation for educational personnel records
 */
export {
  default as StaffDetail,
  type StaffDetailProps
} from './StaffDetail';

/**
 * Individual staff profile component with photo, contact information, role display,
 * and educational context for professional identification and communication
 */
export {
  default as StaffProfile,
  type StaffProfileProps
} from './StaffProfile';

/**
 * Professional development tracking component for staff certifications, training,
 * and career progression monitoring within educational institutions
 */
export {
  default as ProfessionalDevelopment,
  type ProfessionalDevelopmentProps
} from './ProfessionalDevelopment';

// =============================================================================
// SHARED TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Staff list display mode enumeration for responsive design and user preference management
 * supporting card and table views with educational context awareness
 */
export type StaffViewMode = 'card' | 'table';

/**
 * Form mode enumeration defining different operational states for staff form interaction
 * and workflow management with create, edit, view, and duplicate capabilities
 */
export type FormMode = 'create' | 'edit' | 'view' | 'duplicate';

/**
 * Directory view mode enumeration for different display layouts and user preferences
 * in staff directory component with grid, list, and table presentation options
 */
export enum DirectoryViewMode {
  GRID = 'grid',
  LIST = 'list',
  TABLE = 'table'
}

/**
 * Educational context interface providing school, compliance, and privacy information
 * for comprehensive staff component operations and FERPA compliance requirements
 */
export interface EducationalContext {
  /** Unique school identifier for institutional context */
  schoolId: string;
  
  /** Academic year for temporal context and record management */
  academicYear: string;
  
  /** Compliance level determining data protection and audit requirements */
  complianceLevel: 'basic' | 'standard' | 'enhanced' | 'maximum';
  
  /** Audit requirement flag for regulatory compliance and record keeping */
  auditRequired: boolean;
  
  /** Privacy protection level for FERPA and educational data security */
  privacyProtection: 'minimal' | 'standard' | 'enhanced' | 'maximum';
  
  /** Background check requirement for educational employment verification */
  backgroundCheckRequired: boolean;
  
  /** Parental notification requirement for educational communication protocols */
  parentalNotificationRequired: boolean;
  
  /** Emergency protocol configuration for safety and communication procedures */
  emergencyProtocols: {
    /** Emergency protocol activation status */
    enabled: boolean;
    
    /** Contact verification requirement for emergency procedures */
    contactVerificationRequired: boolean;
    
    /** Medical information requirement for comprehensive emergency response */
    medicalInformationRequired: boolean;
  };
}

/**
 * Staff management props interface with comprehensive configuration options
 * for educational contexts, accessibility, and compliance requirements
 */
export interface StaffManagementProps {
  /** Initial view mode for staff management interface */
  initialViewMode?: StaffViewMode;
  
  /** Initial filter criteria for staff data display */
  initialFilters?: StaffFilter;
  
  /** Enable bulk operations for efficient staff management */
  enableBulkOperations?: boolean;
  
  /** Enable data export functionality for reporting and analysis */
  enableExport?: boolean;
  
  /** Compliance mode determining validation and audit requirements */
  complianceMode?: 'strict' | 'standard' | 'minimal';
  
  /** Callback for staff creation events */
  onStaffCreated?: (staff: Staff) => void;
  
  /** Callback for staff update events */
  onStaffUpdated?: (staff: Staff) => void;
  
  /** Callback for staff deletion events */
  onStaffDeleted?: (staffId: string) => void;
}

/**
 * Staff list props interface defining configuration options for staff directory
 * display with view modes, callbacks, and educational compliance features
 */
export interface StaffListProps {
  /** View mode for staff list display */
  viewMode?: StaffViewMode;
  
  /** Callback for staff selection events */
  onStaffSelect?: (staff: Staff) => void;
  
  /** Callback for staff editing events */
  onStaffEdit?: (staff: Staff) => void;
  
  /** Callback for bulk operation execution */
  onBulkOperation?: (operation: string, staffIds: string[]) => Promise<void>;
  
  /** Enable data export functionality */
  enableExport?: boolean;
  
  /** Enable bulk operations for staff management */
  enableBulkOperations?: boolean;
  
  /** Compliance mode for educational data requirements */
  complianceMode?: 'strict' | 'standard' | 'minimal';
}

/**
 * Staff form props interface with extensive configuration for educational contexts,
 * accessibility, validation, and compliance requirements
 */
export interface StaffFormProps {
  /** Staff ID for editing existing records */
  staffId?: string | null;
  
  /** Initial staff data for form population */
  initialData?: Partial<Staff> | null;
  
  /** Form operation mode determining available actions */
  mode: FormMode;
  
  /** Callback for successful staff save operations */
  onSave: (staff: Staff) => Promise<void>;
  
  /** Callback for form cancellation */
  onCancel: () => void;
  
  /** Enable automatic form saving for draft preservation */
  autoSave?: boolean;
  
  /** Enable photo capture functionality */
  enablePhotoCapture?: boolean;
  
  /** Show role assignment section */
  showRoleAssignment?: boolean;
  
  /** Educational context for compliance and validation */
  educationalContext: EducationalContext;
}

/**
 * Staff directory props interface for personnel browsing configuration
 * with filters, view modes, and selection handling capabilities
 */
export interface StaffDirectoryProps {
  /** Optional initial filters to apply to the directory */
  initialFilters?: Partial<StaffFilter>;
  
  /** Default view mode for the directory display */
  defaultViewMode?: DirectoryViewMode;
  
  /** Whether to show the filter controls */
  showFilters?: boolean;
  
  /** Enable compact mode for limited screen space */
  compactMode?: boolean;
  
  /** Callback function when a staff member is selected */
  onStaffSelect?: (staff: Staff) => void;
}

/**
 * Role assignment props interface for staff role management configuration
 * with assignment data, editing capabilities, and educational context
 */
export interface RoleAssignmentProps {
  /** Staff member for role assignment */
  staff: Staff;
  
  /** Existing assignment for editing, null for new assignment */
  assignment: RoleAssignment | null;
  
  /** Whether component is in editing mode */
  isEditing: boolean;
  
  /** Callback for save operation */
  onSave: (assignment: RoleAssignment) => Promise<void>;
  
  /** Show permission preview */
  showPermissionPreview?: boolean;
  
  /** Educational context for role assignment */
  educationalContext: EducationalContext;
}

/**
 * Staff detail props interface for comprehensive profile display
 * with viewing options and interaction capabilities
 */
export interface StaffDetailProps {
  /** Staff ID for profile display */
  staffId: string;
  
  /** Show edit button for profile modification */
  showEditButton?: boolean;
  
  /** Callback for edit action */
  onEdit?: (staff: Staff) => void;
}

/**
 * Staff profile props interface for individual staff member display
 * with contact information and presentation options
 */
export interface StaffProfileProps {
  /** Staff member data for profile display */
  staff: Staff;
  
  /** Show contact information in profile */
  showContactInfo?: boolean;
  
  /** Enable compact display mode */
  compact?: boolean;
}

/**
 * Professional development props interface for staff certification
 * and training management configuration
 */
export interface ProfessionalDevelopmentProps {
  /** Staff ID for development tracking */
  staffId: string;
  
  /** Enable development tracking functionality */
  enableTracking?: boolean;
  
  /** Show certifications in development display */
  showCertifications?: boolean;
}

// =============================================================================
// RE-EXPORT CORE STAFF TYPES AND INTERFACES
// =============================================================================

/**
 * Re-export core staff types and interfaces from the types module
 * for convenient access and consistent typing across the application
 */
export type {
  Staff,
  StaffPersonalInfo,
  StaffContactInfo,
  StaffEmploymentInfo,
  RoleAssignment,
  StaffStatus,
  StaffFilter,
  StaffPhoto,
  EmergencyContact,
  Qualification,
  Department,
  EmploymentType,
  Gender
} from '../../types/staff';

/**
 * Re-export authentication and permission types for role-based access control
 * and educational RBAC integration across staff management components
 */
export type {
  UserRole,
  AuthUser,
  Permission,
  RolePermission
} from '../../types/auth';

/**
 * Re-export synchronization types for offline-first architecture
 * and data consistency across staff management operations
 */
export type {
  SyncStatus,
  SyncOperation,
  ConflictResolution
} from '../../types/sync';

// =============================================================================
// UTILITY TYPE DEFINITIONS
// =============================================================================

/**
 * Staff component configuration interface for centralized component behavior
 * and educational context customization across the staff management ecosystem
 */
export interface StaffComponentConfig {
  /** FERPA compliance enforcement level */
  ferpaComplianceLevel: 'strict' | 'standard' | 'basic';
  
  /** Offline operation timeout in milliseconds */
  offlineTimeout: number;
  
  /** Default photo capture settings */
  photoSettings: {
    maxSize: number;
    quality: number;
    formats: string[];
  };
  
  /** Audit logging configuration */
  auditConfig: {
    enabled: boolean;
    includeMetadata: boolean;
    retentionDays: number;
  };
  
  /** Educational context defaults */
  defaultEducationalContext: Partial<EducationalContext>;
}

/**
 * Staff operation result interface for consistent response handling
 * across staff management operations with success indicators and metadata
 */
export interface StaffOperationResult {
  /** Operation success indicator */
  success: boolean;
  
  /** Operation result message */
  message: string;
  
  /** Optional data payload */
  data?: any;
  
  /** Operation metadata */
  metadata: {
    timestamp: Date;
    operationType: string;
    userId?: string;
    offlineOperation: boolean;
  };
}

/**
 * Staff validation configuration interface for customizable validation
 * rules and educational compliance requirements across staff components
 */
export interface StaffValidationConfig {
  /** Required field definitions */
  requiredFields: string[];
  
  /** Email validation pattern */
  emailPattern: RegExp;
  
  /** Phone validation pattern */
  phonePattern: RegExp;
  
  /** Educational compliance rules */
  complianceRules: {
    ferpaRequired: boolean;
    backgroundCheckRequired: boolean;
    emergencyContactRequired: boolean;
  };
  
  /** Role-specific validation rules */
  roleValidation: {
    [role in UserRole]?: {
      requiredQualifications: string[];
      maxAssignments: number;
      restrictedFields: string[];
    };
  };
}

// =============================================================================
// COMPONENT LIBRARY METADATA
// =============================================================================

/**
 * Staff component library metadata for development tools, documentation,
 * and feature detection across educational technology implementations
 */
export const StaffComponentLibrary = {
  version: STAFF_COMPONENT_VERSION,
  description: STAFF_MODULE_DESCRIPTION,
  features: {
    ferpaCompliance: SUPPORTED_FERPA_COMPLIANCE,
    offlineSupport: SUPPORTS_OFFLINE_OPERATIONS,
    roleBasedAccess: true,
    photoCapture: true,
    auditLogging: true,
    bulkOperations: true,
    dataExport: true,
    responsiveDesign: true,
    accessibility: true
  },
  components: [
    'StaffManagement',
    'StaffList', 
    'StaffForm',
    'StaffDirectory',
    'RoleAssignment',
    'StaffDetail',
    'StaffProfile',
    'ProfessionalDevelopment'
  ],
  dependencies: {
    react: '^18.0.0',
    typescript: '^4.9.0',
    indexeddb: 'built-in',
    serviceWorker: 'built-in'
  },
  compliance: {
    ferpa: true,
    coppa: false,
    gdpr: 'partial',
    accessibility: 'wcag2.1-aa'
  }
} as const;

// =============================================================================
// DEFAULT EXPORT
// =============================================================================

/**
 * Default export providing the primary StaffManagement component
 * as the main entry point for staff management functionality
 */
export { default } from './StaffManagement';