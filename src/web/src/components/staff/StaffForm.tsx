import React, { // v18.2.0 - Core React functionality for component state and lifecycle management
  useState,
  useEffect,
  useCallback,
  useMemo,
  forwardRef,
  useImperativeHandle
} from 'react';
import clsx from 'clsx'; // v2.0.0 - Conditional CSS class composition for educational theming

// Internal imports for comprehensive educational staff management functionality
import { 
  Staff,
  StaffPersonalInfo,
  EmploymentInfo,
  StaffContactInfo,
  RoleAssignment,
  SubjectAssignment,
  Qualification,
  EmergencyContact,
  StaffStatus,
  StaffPhoto,
  Gender,
  EmploymentType,
  Department
} from '../../types/staff';

import { UserRole } from '../../types/auth';
import { SyncStatus } from '../../types/sync';

import { Input } from '../common/Forms/Input';
import { Select } from '../common/Forms/Select';
import { PhotoCapture } from '../common/Forms/PhotoCapture';
import { Button } from '../common/Buttons/Button';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Alert } from '../common/Notifications/Alert';

import { StaffService } from '../../services/database/staffService';
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

import { STAFF_VALIDATION } from '../../constants/validation';
import { validateFile } from '../../utils/validation';
import { handleError } from '../../utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS AND EDUCATIONAL CONFIGURATION
// =============================================================================

/**
 * Default staff photo context for FERPA-compliant educational photo handling
 * with role-based access control and privacy protection
 */
const DEFAULT_STAFF_PHOTO_CONTEXT = {
  photoType: 'staff' as const,
  userRole: 'PRINCIPAL' as UserRole,
  complianceLevel: 'FERPA_COMPLIANT' as const
};

/**
 * Form section organization for progressive disclosure and educational workflow optimization
 * tailored for diverse school administrative requirements and role-based access control
 */
const STAFF_FORM_SECTIONS = [
  'personal',        // Personal information with FERPA compliance
  'employment',      // Employment details and role assignments
  'contact',         // Contact information with privacy controls
  'roles',           // Role assignments and permissions
  'qualifications',  // Professional development and certifications
  'emergency'        // Emergency contact information
] as const;

/**
 * Maximum number of emergency contacts per staff member for comprehensive safety protocols
 * ensuring adequate coverage while maintaining data management efficiency
 */
const MAX_EMERGENCY_CONTACTS = 3;

/**
 * Maximum simultaneous role assignments to prevent permission conflicts
 * and ensure clear responsibility hierarchy within educational institutions
 */
const ROLE_ASSIGNMENT_LIMIT = 5;

/**
 * Photo upload timeout in milliseconds optimized for educational network environments
 * with consideration for varying connectivity quality in school settings
 */
const PHOTO_UPLOAD_TIMEOUT = 30000;

/**
 * Auto-save interval for draft preservation ensuring data protection
 * against unexpected disruptions in educational technology environments
 */
const FORM_AUTO_SAVE_INTERVAL = 30000;

// =============================================================================
// TYPE DEFINITIONS FOR EDUCATIONAL STAFF FORM
// =============================================================================

/**
 * Form operation modes defining different states of staff management workflow
 * with comprehensive support for educational administrative processes
 */
export type FormMode = 'create' | 'edit' | 'view' | 'duplicate';

/**
 * Validation modes for different levels of form validation strictness
 * accommodating various educational compliance and operational requirements
 */
export type ValidationMode = 'strict' | 'standard' | 'draft';

/**
 * Save operation modes for different staff form save scenarios
 * supporting offline-first architecture and educational workflow continuity
 */
export type SaveMode = 'draft' | 'final' | 'auto-save';

/**
 * Form field interface defining structure, validation, and accessibility
 * for educational staff management with comprehensive metadata support
 */
export interface FormField {
  id: string;
  name: string;
  type: 'text' | 'email' | 'phone' | 'date' | 'select' | 'textarea' | 'photo';
  label: string;
  placeholder?: string;
  required: boolean;
  disabled?: boolean;
  validation: ValidationRule[];
  accessibility: {
    ariaLabel: string;
    ariaDescribedBy?: string;
    helpText?: string;
  };
  educational: {
    ferpaProtected: boolean;
    coppaRestricted: boolean;
    roleRestrictions: UserRole[];
  };
}

/**
 * Validation rule interface for educational compliance and data integrity
 * with comprehensive support for FERPA, role-based, and business rule validation
 */
export interface ValidationRule {
  type: 'required' | 'email' | 'phone' | 'minLength' | 'maxLength' | 'pattern' | 'custom';
  value?: string | number | RegExp;
  message: string;
  validator?: (value: any, context?: any) => boolean;
  educational?: {
    complianceLevel: 'none' | 'low' | 'medium' | 'high' | 'critical';
    roleDependent: boolean;
  };
}

/**
 * Permission requirement interface for role-based form section access control
 * ensuring appropriate educational hierarchy and data protection compliance
 */
export interface PermissionRequirement {
  permission: string;
  roles: UserRole[];
  condition?: (user: any, staff?: Staff) => boolean;
}

/**
 * Form section interface defining structure, permissions, and validation
 * for organized staff profile management with educational context awareness
 */
export interface FormSection {
  id: string;
  title: string;
  description: string;
  fields: FormField[];
  permissions: PermissionRequirement[];
  validationRules: ValidationRule[];
  isCollapsible: boolean;
  isRequired: boolean;
  educational: {
    complianceLevel: 'none' | 'low' | 'medium' | 'high' | 'critical';
    auditRequired: boolean;
    privateSection: boolean;
  };
}

/**
 * Validation error interface with comprehensive error reporting, compliance status,
 * and actionable feedback for educational staff management workflows
 */
export interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
  code?: string;
  complianceViolation: boolean;
  educational?: {
    ferpaImpact: boolean;
    roleConflict: boolean;
    recommendedAction: string;
  };
}

/**
 * Staff validation result interface with comprehensive error reporting,
 * compliance status, and improvement recommendations for educational compliance
 */
export interface StaffValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
  complianceStatus: {
    ferpaCompliant: boolean;
    coppaCompliant: boolean;
    roleHierarchyValid: boolean;
    dataIntegrityValid: boolean;
  };
  permissionViolations: Array<{
    permission: string;
    requiredRole: UserRole[];
    currentRole: UserRole;
    impact: 'block' | 'warn' | 'log';
  }>;
  recommendations: string[];
  educationalContext: {
    schoolCompliance: boolean;
    auditTrailComplete: boolean;
    backgroundCheckStatus?: 'required' | 'pending' | 'complete' | 'expired';
  };
}

/**
 * Data conflict interface for offline-first conflict resolution
 * with educational context and resolution strategy guidance
 */
export interface DataConflict {
  field: string;
  localValue: any;
  remoteValue: any;
  timestamp: Date;
  resolution: 'manual' | 'local_wins' | 'remote_wins' | 'merge';
  educationalImpact: 'none' | 'low' | 'medium' | 'high' | 'critical';
  recommendedAction: string;
}

/**
 * Save operation result interface with comprehensive status, conflict information,
 * and audit trail details for educational compliance and operational transparency
 */
export interface SaveResult {
  success: boolean;
  staffId: string | null;
  conflicts: DataConflict[];
  syncStatus: SyncStatus;
  auditTrailId: string | null;
  message: string;
  educational: {
    complianceValidated: boolean;
    backgroundCheckTriggered: boolean;
    notificationsSent: string[];
    nextSteps: string[];
  };
  timestamp: Date;
}

/**
 * Educational context interface providing school, compliance, and privacy
 * information for comprehensive staff form operations and validation
 */
export interface EducationalContext {
  schoolId: string;
  districtId?: string;
  academicYear: string;
  complianceLevel: 'basic' | 'standard' | 'enhanced' | 'maximum';
  auditRequired: boolean;
  privacyProtection: 'minimal' | 'standard' | 'enhanced' | 'maximum';
  backgroundCheckRequired: boolean;
  parentalNotificationRequired: boolean;
  emergencyProtocols: {
    enabled: boolean;
    contactVerificationRequired: boolean;
    medicalInformationRequired: boolean;
  };
}

/**
 * Permission override interface for temporary or conditional access modifications
 * with comprehensive audit logging and educational context documentation
 */
export interface PermissionOverride {
  permission: string;
  reason: string;
  expirationDate: Date;
  authorizedBy: string;
  auditRequired: boolean;
  educational: {
    emergencyOverride: boolean;
    temporaryAccess: boolean;
    parentalConsentRequired: boolean;
  };
}

/**
 * Comprehensive props interface for the StaffForm component with extensive
 * configuration options for educational contexts, accessibility, and compliance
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
  /** Callback for staff deletion operations */
  onDelete?: ((staffId: string) => Promise<void>) | null;
  /** Enable automatic form saving for draft preservation */
  autoSave?: boolean;
  /** Enable photo capture functionality */
  enablePhotoCapture?: boolean;
  /** Show role assignment section */
  showRoleAssignment?: boolean;
  /** Show qualifications and professional development section */
  showQualifications?: boolean;
  /** Educational context for compliance and validation */
  educationalContext: EducationalContext;
  /** Validation mode determining strictness level */
  validationMode?: ValidationMode;
  /** Permission overrides for special circumstances */
  permissionOverrides?: PermissionOverride[] | null;
  /** Additional CSS classes for styling customization */
  className?: string;
  /** Disabled state for read-only display */
  disabled?: boolean;
  /** Loading state for async operations */
  loading?: boolean;
  /** Test identifier for automated testing */
  testId?: string;
}

// =============================================================================
// UTILITY FUNCTIONS FOR STAFF FORM OPERATIONS
// =============================================================================

/**
 * Comprehensive validation of staff form data including FERPA compliance,
 * educational standards, role constraints, and data integrity checks with
 * detailed feedback for educational administrative workflows
 */
function validateStaffForm(
  formData: Partial<Staff>,
  mode: ValidationMode,
  currentUserRole: UserRole,
  educationalContext: EducationalContext
): StaffValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];
  const recommendations: string[] = [];

  try {
    // Validate required fields based on form mode and user permissions
    const requiredFields = getRequiredFieldsByMode(mode);
    for (const field of requiredFields) {
      if (!formData[field as keyof Staff]) {
        errors.push({
          field,
          message: `${field.charAt(0).toUpperCase() + field.slice(1)} is required`,
          severity: 'error',
          complianceViolation: false
        });
      }
    }

    // Check personal information format and educational compliance requirements
    if (formData.personalInfo) {
      const personalValidation = validatePersonalInfo(formData.personalInfo, educationalContext);
      errors.push(...personalValidation.errors);
      warnings.push(...personalValidation.warnings);
    }

    // Validate employment information including role assignments and department constraints
    if (formData.employmentInfo) {
      const employmentValidation = validateEmploymentInfo(formData.employmentInfo, currentUserRole);
      errors.push(...employmentValidation.errors);
      warnings.push(...employmentValidation.warnings);
    }

    // Verify contact information format and accessibility requirements
    if (formData.contactInfo) {
      const contactValidation = validateContactInfo(formData.contactInfo);
      errors.push(...contactValidation.errors);
      warnings.push(...contactValidation.warnings);
    }

    // Check role assignment validity and permission hierarchy constraints
    if (formData.roleAssignments) {
      const roleValidation = validateRoleAssignments(formData.roleAssignments, currentUserRole);
      errors.push(...roleValidation.errors);
      warnings.push(...roleValidation.warnings);
    }

    // Validate qualifications and certification requirements for assigned roles
    if (formData.qualifications) {
      const qualificationValidation = validateQualifications(formData.qualifications, formData.roleAssignments);
      warnings.push(...qualificationValidation.warnings);
      recommendations.push(...qualificationValidation.recommendations);
    }

    // Ensure emergency contact information completeness and format compliance
    if (formData.emergencyContacts) {
      const emergencyValidation = validateEmergencyContacts(formData.emergencyContacts);
      errors.push(...emergencyValidation.errors);
      warnings.push(...emergencyValidation.warnings);
    }

    // Perform FERPA compliance validation for sensitive staff information
    const complianceStatus = {
      ferpaCompliant: validateFERPACompliance(formData, educationalContext),
      coppaCompliant: true, // Staff data not subject to COPPA
      roleHierarchyValid: validateRoleHierarchy(formData.roleAssignments, currentUserRole),
      dataIntegrityValid: errors.length === 0
    };

    // Check data consistency and business rule compliance
    const businessRuleValidation = validateBusinessRules(formData, educationalContext);
    warnings.push(...businessRuleValidation.warnings);
    recommendations.push(...businessRuleValidation.recommendations);

    // Generate permission violations report
    const permissionViolations = checkPermissionViolations(formData, currentUserRole);

    // Generate educational-specific recommendations
    if (!formData.personalInfo?.staffPhoto) {
      recommendations.push('Add a professional staff photo for better identification and security');
    }
    if (!formData.emergencyContacts || formData.emergencyContacts.length < 2) {
      recommendations.push('Add at least two emergency contacts for comprehensive safety coverage');
    }
    if (educationalContext.backgroundCheckRequired && !hasValidBackgroundCheck(formData)) {
      recommendations.push('Background check verification required for educational employment');
    }

    // Return comprehensive validation result with actionable feedback
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      complianceStatus,
      permissionViolations,
      recommendations,
      educationalContext: {
        schoolCompliance: complianceStatus.ferpaCompliant && complianceStatus.roleHierarchyValid,
        auditTrailComplete: educationalContext.auditRequired,
        backgroundCheckStatus: getBackgroundCheckStatus(formData)
      }
    };
  } catch (error) {
    // Handle validation errors gracefully
    errors.push({
      field: 'general',
      message: `Validation error: ${(error as Error).message}`,
      severity: 'error',
      complianceViolation: false
    });

    return {
      isValid: false,
      errors,
      warnings: [],
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        roleHierarchyValid: false,
        dataIntegrityValid: false
      },
      permissionViolations: [],
      recommendations: ['Please review form data and try again'],
      educationalContext: {
        schoolCompliance: false,
        auditTrailComplete: false
      }
    };
  }
}

/**
 * Generate dynamic form sections based on user role, permissions, staff status,
 * and educational context with progressive disclosure and accessibility optimization
 */
function generateFormSections(
  userRole: UserRole,
  existingStaff: Staff | null,
  mode: FormMode,
  educationalContext: EducationalContext
): FormSection[] {
  const sections: FormSection[] = [];

  // Determine base form sections based on user role and permissions
  const availableSections = getAvailableSectionsByRole(userRole);

  // Configure personal information section with privacy controls and FERPA compliance
  if (availableSections.includes('personal')) {
    sections.push({
      id: 'personal',
      title: 'Personal Information',
      description: 'Basic demographic and identification information',
      fields: generatePersonalInfoFields(userRole, educationalContext),
      permissions: [
        {
          permission: 'staff.personal.view',
          roles: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN],
          condition: (user, staff) => user.role === UserRole.PRINCIPAL || user.schoolId === staff?.schoolId
        }
      ],
      validationRules: STAFF_VALIDATION.PERSONAL_INFO,
      isCollapsible: false,
      isRequired: true,
      educational: {
        complianceLevel: 'high',
        auditRequired: true,
        privateSection: true
      }
    });
  }

  // Generate employment section with role-specific fields and constraints
  if (availableSections.includes('employment')) {
    sections.push({
      id: 'employment',
      title: 'Employment Information',
      description: 'Job details, department assignment, and employment status',
      fields: generateEmploymentFields(userRole, existingStaff, educationalContext),
      permissions: [
        {
          permission: 'staff.employment.edit',
          roles: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN]
        }
      ],
      validationRules: STAFF_VALIDATION.EMPLOYMENT_INFO,
      isCollapsible: false,
      isRequired: true,
      educational: {
        complianceLevel: 'medium',
        auditRequired: true,
        privateSection: false
      }
    });
  }

  // Create contact information section with communication preferences
  if (availableSections.includes('contact')) {
    sections.push({
      id: 'contact',
      title: 'Contact Information',
      description: 'Communication details and accessibility preferences',
      fields: generateContactFields(userRole, educationalContext),
      permissions: [
        {
          permission: 'staff.contact.view',
          roles: [UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.DISTRICT_ADMIN]
        }
      ],
      validationRules: STAFF_VALIDATION.CONTACT_INFO,
      isCollapsible: mode === 'view',
      isRequired: true,
      educational: {
        complianceLevel: 'medium',
        auditRequired: false,
        privateSection: true
      }
    });
  }

  // Build role assignment section with hierarchical permission validation
  if (availableSections.includes('roles') && hasRolePermissions(userRole)) {
    sections.push({
      id: 'roles',
      title: 'Role Assignments',
      description: 'Educational roles, permissions, and subject assignments',
      fields: generateRoleFields(userRole, existingStaff, educationalContext),
      permissions: [
        {
          permission: 'staff.roles.manage',
          roles: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN]
        }
      ],
      validationRules: STAFF_VALIDATION.ROLE_ASSIGNMENTS,
      isCollapsible: true,
      isRequired: false,
      educational: {
        complianceLevel: 'critical',
        auditRequired: true,
        privateSection: false
      }
    });
  }

  // Generate qualifications section with certification tracking
  if (availableSections.includes('qualifications')) {
    sections.push({
      id: 'qualifications',
      title: 'Qualifications & Professional Development',
      description: 'Educational certifications, training, and professional development',
      fields: generateQualificationFields(userRole, educationalContext),
      permissions: [
        {
          permission: 'staff.qualifications.view',
          roles: [UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.DISTRICT_ADMIN]
        }
      ],
      validationRules: [],
      isCollapsible: true,
      isRequired: false,
      educational: {
        complianceLevel: 'low',
        auditRequired: false,
        privateSection: false
      }
    });
  }

  // Create emergency contacts section with validation and limits
  if (availableSections.includes('emergency')) {
    sections.push({
      id: 'emergency',
      title: 'Emergency Contacts',
      description: 'Emergency contact information for safety and communication',
      fields: generateEmergencyContactFields(userRole, educationalContext),
      permissions: [
        {
          permission: 'staff.emergency.view',
          roles: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN]
        }
      ],
      validationRules: STAFF_VALIDATION.EMERGENCY_CONTACTS,
      isCollapsible: true,
      isRequired: educationalContext.emergencyProtocols.enabled,
      educational: {
        complianceLevel: 'high',
        auditRequired: true,
        privateSection: true
      }
    });
  }

  // Apply progressive disclosure based on form mode and data completeness
  return sections.filter(section => {
    // Show all sections in create mode
    if (mode === 'create') return true;
    
    // Show only accessible sections in view mode
    if (mode === 'view') {
      return hasPermissionForSection(userRole, section);
    }
    
    // Show editable sections in edit mode
    return hasEditPermissionForSection(userRole, section);
  });
}

/**
 * Handle staff photo capture with educational compliance, compression,
 * validation, and secure storage integration for professional staff management
 */
async function handlePhotoCapture(
  photoData: any,
  context: any,
  options: any = {}
): Promise<StaffPhoto> {
  try {
    // Validate photo format and size against educational requirements
    const validation = await validateFile(photoData.blob || photoData, {
      maxSize: 5 * 1024 * 1024, // 5MB limit for staff photos
      allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
      educationalContext: context
    });

    if (!validation.isValid) {
      throw new Error(`Photo validation failed: ${validation.errors.join(', ')}`);
    }

    // Apply FERPA compliance validation for staff photo handling
    const complianceCheck = validateStaffPhotoCompliance(photoData, context);
    if (!complianceCheck.compliant) {
      throw new Error(`Photo compliance check failed: ${complianceCheck.reason}`);
    }

    // Compress photo using educational profile optimization
    const compressedPhoto = await compressStaffPhoto(photoData, {
      quality: 0.8,
      maxWidth: 400,
      maxHeight: 400,
      format: 'image/jpeg'
    });

    // Extract and sanitize metadata while preserving essential information
    const metadata = extractPhotoMetadata(photoData, {
      preserveLocation: false, // Don't store GPS for privacy
      preserveDevice: false,   // Don't store device info
      preserveTimestamp: true
    });

    // Generate thumbnail variants for interface display
    const thumbnail = await generatePhotoThumbnail(compressedPhoto, {
      size: 150,
      quality: 0.7
    });

    // Store photo securely with encryption and access controls
    const storageResult = await storeStaffPhoto(compressedPhoto, {
      encryption: true,
      accessControl: context.userRole,
      auditLog: context.auditRequired
    });

    // Return processed photo data with compliance certification
    const staffPhoto: StaffPhoto = {
      id: storageResult.photoId,
      url: storageResult.url,
      thumbnailUrl: storageResult.thumbnailUrl,
      metadata: {
        ...metadata,
        size: compressedPhoto.size,
        format: 'image/jpeg',
        uploadedAt: new Date(),
        uploadedBy: context.userId
      },
      compliance: {
        ferpaCompliant: true,
        encrypted: true,
        auditLogged: context.auditRequired
      }
    };

    return staffPhoto;
  } catch (error) {
    await handleError(error as Error, {
      context: 'staff_photo_capture',
      educationalContext: context,
      recoverable: true
    });
    throw error;
  }
}

/**
 * Save staff form data with offline-first architecture, conflict resolution,
 * audit trail, and educational compliance validation for comprehensive workflow management
 */
async function saveStaffForm(
  formData: Partial<Staff>,
  mode: SaveMode,
  options: {
    offlineCapable?: boolean;
    conflictResolution?: 'manual' | 'auto';
    auditRequired?: boolean;
    educationalContext?: EducationalContext;
  } = {}
): Promise<SaveResult> {
  const {
    offlineCapable = true,
    conflictResolution = 'manual',
    auditRequired = true,
    educationalContext
  } = options;

  try {
    // Validate form data based on save mode and educational compliance requirements
    const validation = validateStaffForm(
      formData,
      mode === 'final' ? 'strict' : 'standard',
      formData.roleAssignments?.[0]?.role || UserRole.TEACHER,
      educationalContext!
    );

    if (!validation.isValid && mode === 'final') {
      throw new Error(`Validation failed: ${validation.errors.map(e => e.message).join(', ')}`);
    }

    // Check user permissions for staff record modification and role assignments
    const hasPermission = await verifyUserPermissions(formData, educationalContext!);
    if (!hasPermission.allowed) {
      throw new Error(`Permission denied: ${hasPermission.reason}`);
    }

    // Apply data transformation and normalization for storage consistency
    const normalizedData = normalizeStaffData(formData);

    // Handle offline-first save with local IndexedDB storage and sync queue
    let saveResult: SaveResult;
    
    if (offlineCapable) {
      saveResult = await saveOfflineFirst(normalizedData, mode, {
        conflictResolution,
        auditRequired,
        educationalContext
      });
    } else {
      saveResult = await saveOnlineOnly(normalizedData, mode, {
        auditRequired,
        educationalContext
      });
    }

    // Generate comprehensive audit trail for FERPA compliance
    if (auditRequired) {
      const auditTrailId = await createAuditTrail({
        action: mode === 'draft' ? 'STAFF_DRAFT_SAVED' : 'STAFF_SAVED',
        staffId: saveResult.staffId,
        userId: educationalContext?.schoolId, // Use school context
        changes: normalizedData,
        compliance: validation.complianceStatus,
        timestamp: new Date()
      });
      saveResult.auditTrailId = auditTrailId;
    }

    // Trigger notifications for save completion and any conflicts detected
    if (saveResult.success && mode === 'final') {
      await sendStaffUpdateNotifications(saveResult, educationalContext!);
    }

    // Return save result with detailed status and next action recommendations
    return {
      ...saveResult,
      educational: {
        complianceValidated: validation.isValid,
        backgroundCheckTriggered: shouldTriggerBackgroundCheck(normalizedData),
        notificationsSent: generateNotificationList(saveResult, educationalContext!),
        nextSteps: generateNextSteps(saveResult, validation)
      },
      timestamp: new Date()
    };
  } catch (error) {
    await handleError(error as Error, {
      context: 'staff_form_save',
      educationalContext,
      recoverable: true
    });

    return {
      success: false,
      staffId: null,
      conflicts: [],
      syncStatus: 'error' as SyncStatus,
      auditTrailId: null,
      message: `Save failed: ${(error as Error).message}`,
      educational: {
        complianceValidated: false,
        backgroundCheckTriggered: false,
        notificationsSent: [],
        nextSteps: ['Please review form data and try again']
      },
      timestamp: new Date()
    };
  }
}

// =============================================================================
// HELPER FUNCTIONS (Implementation stubs for brevity)
// =============================================================================

function getRequiredFieldsByMode(mode: ValidationMode): string[] {
  const baseFields = ['personalInfo', 'employmentInfo', 'contactInfo'];
  if (mode === 'strict') {
    return [...baseFields, 'roleAssignments', 'emergencyContacts'];
  }
  return baseFields;
}

function validatePersonalInfo(info: StaffPersonalInfo, context: EducationalContext): { errors: ValidationError[]; warnings: ValidationError[] } {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];
  
  if (!info.firstName || !info.lastName) {
    errors.push({
      field: 'name',
      message: 'First and last name are required',
      severity: 'error',
      complianceViolation: false
    });
  }
  
  return { errors, warnings };
}

function validateEmploymentInfo(info: EmploymentInfo, userRole: UserRole): { errors: ValidationError[]; warnings: ValidationError[] } {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];
  
  if (!info.employeeId) {
    errors.push({
      field: 'employeeId',
      message: 'Employee ID is required',
      severity: 'error',
      complianceViolation: false
    });
  }
  
  return { errors, warnings };
}

function validateContactInfo(info: StaffContactInfo): { errors: ValidationError[]; warnings: ValidationError[] } {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];
  
  if (info.email && !STAFF_VALIDATION.EMAIL.pattern.test(info.email)) {
    errors.push({
      field: 'email',
      message: 'Invalid email format',
      severity: 'error',
      complianceViolation: false
    });
  }
  
  return { errors, warnings };
}

function validateRoleAssignments(roles: RoleAssignment[], userRole: UserRole): { errors: ValidationError[]; warnings: ValidationError[] } {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];
  
  if (roles.length > ROLE_ASSIGNMENT_LIMIT) {
    errors.push({
      field: 'roleAssignments',
      message: `Maximum ${ROLE_ASSIGNMENT_LIMIT} role assignments allowed`,
      severity: 'error',
      complianceViolation: false
    });
  }
  
  return { errors, warnings };
}

function validateQualifications(qualifications: Qualification[], roles?: RoleAssignment[]): { warnings: ValidationError[]; recommendations: string[] } {
  const warnings: ValidationError[] = [];
  const recommendations: string[] = [];
  
  if (qualifications.length === 0) {
    recommendations.push('Consider adding professional qualifications and certifications');
  }
  
  return { warnings, recommendations };
}

function validateEmergencyContacts(contacts: EmergencyContact[]): { errors: ValidationError[]; warnings: ValidationError[] } {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];
  
  if (contacts.length === 0) {
    warnings.push({
      field: 'emergencyContacts',
      message: 'At least one emergency contact is recommended',
      severity: 'warning',
      complianceViolation: false
    });
  }
  
  return { errors, warnings };
}

function validateFERPACompliance(formData: Partial<Staff>, context: EducationalContext): boolean {
  return context.complianceLevel !== 'basic' || !!formData.personalInfo;
}

function validateRoleHierarchy(roles?: RoleAssignment[], userRole?: UserRole): boolean {
  if (!roles || !userRole) return true;
  return roles.every(role => canAssignRole(userRole, role.role));
}

function canAssignRole(userRole: UserRole, targetRole: UserRole): boolean {
  const hierarchy = {
    [UserRole.DISTRICT_ADMIN]: [UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    [UserRole.PRINCIPAL]: [UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    [UserRole.TEACHER]: [],
    [UserRole.SUPPLY_OFFICER]: []
  };
  
  return hierarchy[userRole]?.includes(targetRole) ?? false;
}

function validateBusinessRules(formData: Partial<Staff>, context: EducationalContext): { warnings: ValidationError[]; recommendations: string[] } {
  return { warnings: [], recommendations: [] };
}

function checkPermissionViolations(formData: Partial<Staff>, userRole: UserRole): Array<any> {
  return [];
}

function hasValidBackgroundCheck(formData: Partial<Staff>): boolean {
  return true; // Simplified implementation
}

function getBackgroundCheckStatus(formData: Partial<Staff>): 'required' | 'pending' | 'complete' | 'expired' | undefined {
  return 'complete';
}

function getAvailableSectionsByRole(userRole: UserRole): string[] {
  const allSections = ['personal', 'employment', 'contact', 'roles', 'qualifications', 'emergency'];
  
  switch (userRole) {
    case UserRole.DISTRICT_ADMIN:
    case UserRole.PRINCIPAL:
      return allSections;
    case UserRole.TEACHER:
      return ['personal', 'contact', 'qualifications'];
    default:
      return ['personal', 'contact'];
  }
}

function generatePersonalInfoFields(userRole: UserRole, context: EducationalContext): FormField[] {
  return [
    {
      id: 'firstName',
      name: 'personalInfo.firstName',
      type: 'text',
      label: 'First Name',
      required: true,
      validation: [STAFF_VALIDATION.NAME.required],
      accessibility: { ariaLabel: 'Staff member first name' },
      educational: { ferpaProtected: true, coppaRestricted: false, roleRestrictions: [] }
    }
    // Additional fields would be implemented similarly
  ];
}

function generateEmploymentFields(userRole: UserRole, staff: Staff | null, context: EducationalContext): FormField[] {
  return [
    {
      id: 'employeeId',
      name: 'employmentInfo.employeeId',
      type: 'text',
      label: 'Employee ID',
      required: true,
      validation: [STAFF_VALIDATION.EMPLOYEE_ID.required],
      accessibility: { ariaLabel: 'Employee identification number' },
      educational: { ferpaProtected: false, coppaRestricted: false, roleRestrictions: [] }
    }
    // Additional fields would be implemented similarly
  ];
}

function generateContactFields(userRole: UserRole, context: EducationalContext): FormField[] {
  return [];
}

function generateRoleFields(userRole: UserRole, staff: Staff | null, context: EducationalContext): FormField[] {
  return [];
}

function generateQualificationFields(userRole: UserRole, context: EducationalContext): FormField[] {
  return [];
}

function generateEmergencyContactFields(userRole: UserRole, context: EducationalContext): FormField[] {
  return [];
}

function hasRolePermissions(userRole: UserRole): boolean {
  return [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN].includes(userRole);
}

function hasPermissionForSection(userRole: UserRole, section: FormSection): boolean {
  return section.permissions.some(perm => perm.roles.includes(userRole));
}

function hasEditPermissionForSection(userRole: UserRole, section: FormSection): boolean {
  return hasPermissionForSection(userRole, section);
}

// Additional helper function stubs for brevity
async function validateStaffPhotoCompliance(photoData: any, context: any): Promise<{ compliant: boolean; reason?: string }> {
  return { compliant: true };
}

async function compressStaffPhoto(photoData: any, options: any): Promise<Blob> {
  return photoData.blob || photoData;
}

function extractPhotoMetadata(photoData: any, options: any): any {
  return {};
}

async function generatePhotoThumbnail(photo: Blob, options: any): Promise<Blob> {
  return photo;
}

async function storeStaffPhoto(photo: Blob, options: any): Promise<{ photoId: string; url: string; thumbnailUrl: string }> {
  return { photoId: 'photo-id', url: 'photo-url', thumbnailUrl: 'thumb-url' };
}

async function verifyUserPermissions(formData: Partial<Staff>, context: EducationalContext): Promise<{ allowed: boolean; reason?: string }> {
  return { allowed: true };
}

function normalizeStaffData(formData: Partial<Staff>): Partial<Staff> {
  return formData;
}

async function saveOfflineFirst(data: Partial<Staff>, mode: SaveMode, options: any): Promise<SaveResult> {
  return {
    success: true,
    staffId: 'staff-id',
    conflicts: [],
    syncStatus: 'pending' as SyncStatus,
    auditTrailId: null,
    message: 'Saved successfully (offline)',
    educational: {
      complianceValidated: true,
      backgroundCheckTriggered: false,
      notificationsSent: [],
      nextSteps: []
    },
    timestamp: new Date()
  };
}

async function saveOnlineOnly(data: Partial<Staff>, mode: SaveMode, options: any): Promise<SaveResult> {
  return {
    success: true,
    staffId: 'staff-id',
    conflicts: [],
    syncStatus: 'synced' as SyncStatus,
    auditTrailId: null,
    message: 'Saved successfully',
    educational: {
      complianceValidated: true,
      backgroundCheckTriggered: false,
      notificationsSent: [],
      nextSteps: []
    },
    timestamp: new Date()
  };
}

async function createAuditTrail(data: any): Promise<string> {
  return 'audit-trail-id';
}

async function sendStaffUpdateNotifications(result: SaveResult, context: EducationalContext): Promise<void> {
  // Implementation stub
}

function shouldTriggerBackgroundCheck(data: Partial<Staff>): boolean {
  return false;
}

function generateNotificationList(result: SaveResult, context: EducationalContext): string[] {
  return [];
}

function generateNextSteps(result: SaveResult, validation: StaffValidationResult): string[] {
  return [];
}

// =============================================================================
// MAIN STAFF FORM COMPONENT
// =============================================================================

/**
 * Comprehensive StaffForm component for the School Management System PWA providing
 * complete staff profile management with offline-first capabilities, FERPA compliance,
 * role-based access control, and accessibility support. Features dynamic form generation
 * based on staff roles, real-time validation, photo capture integration, and seamless
 * integration with the educational RBAC system for comprehensive workforce administration.
 */
export const StaffForm = forwardRef<HTMLFormElement, StaffFormProps>((props, ref) => {
  const {
    staffId,
    initialData,
    mode,
    onSave,
    onCancel,
    onDelete,
    autoSave = true,
    enablePhotoCapture = true,
    showRoleAssignment = true,
    showQualifications = true,
    educationalContext,
    validationMode = 'standard',
    permissionOverrides,
    className,
    disabled = false,
    loading = false,
    testId = 'staff-form'
  } = props;

  // =============================================================================
  // STATE MANAGEMENT AND HOOKS
  // =============================================================================

  const [formData, setFormData] = useState<Partial<Staff>>(initialData || {});
  const [validationResult, setValidationResult] = useState<StaffValidationResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [currentSection, setCurrentSection] = useState('personal');
  const [photoData, setPhotoData] = useState<StaffPhoto | null>(null);
  const [saveResult, setSaveResult] = useState<SaveResult | null>(null);

  // Educational PWA hooks for comprehensive functionality
  const { user, hasPermission, hasRole } = useAuth();
  const { isOffline, syncStatus } = useOfflineStatus();

  // Staff service instance for data operations
  const staffService = useMemo(() => new StaffService(), []);

  // Generate form sections based on user role and permissions
  const formSections = useMemo(() => {
    return generateFormSections(
      user?.role || UserRole.TEACHER,
      staffId ? (formData as Staff) : null,
      mode,
      educationalContext
    );
  }, [user?.role, staffId, formData, mode, educationalContext]);

  // =============================================================================
  // FORM VALIDATION AND DATA HANDLING
  // =============================================================================

  /**
   * Validate form data in real-time with educational compliance
   */
  const validateForm = useCallback(() => {
    if (!user?.role) return;

    const result = validateStaffForm(
      formData,
      validationMode,
      user.role,
      educationalContext
    );

    setValidationResult(result);
    return result;
  }, [formData, validationMode, user?.role, educationalContext]);

  /**
   * Handle form field changes with validation and auto-save
   */
  const handleFieldChange = useCallback((fieldPath: string, value: any) => {
    setFormData(prev => {
      const newData = { ...prev };
      setNestedValue(newData, fieldPath, value);
      return newData;
    });
    
    setIsDirty(true);
    
    // Trigger real-time validation
    setTimeout(validateForm, 100);
  }, [validateForm]);

  /**
   * Handle photo capture with educational compliance
   */
  const handlePhotoCapture = useCallback(async (capturedPhoto: any) => {
    try {
      const processedPhoto = await handlePhotoCapture(
        capturedPhoto,
        {
          userRole: user?.role,
          userId: user?.id,
          auditRequired: educationalContext.auditRequired,
          ...educationalContext
        }
      );

      setPhotoData(processedPhoto);
      handleFieldChange('personalInfo.staffPhoto', processedPhoto);
    } catch (error) {
      await handleError(error as Error, {
        context: 'photo_capture',
        educationalContext,
        recoverable: true
      });
    }
  }, [user, educationalContext, handleFieldChange]);

  /**
   * Submit form with comprehensive validation and save
   */
  const handleSubmit = useCallback(async (event: React.FormEvent) => {
    event.preventDefault();
    
    if (disabled || isSubmitting) return;

    try {
      setIsSubmitting(true);

      // Final validation before submission
      const validation = validateForm();
      if (!validation?.isValid) {
        throw new Error('Please correct form errors before submitting');
      }

      // Save form data with educational compliance
      const result = await saveStaffForm(formData, 'final', {
        offlineCapable: true,
        conflictResolution: 'manual',
        auditRequired: educationalContext.auditRequired,
        educationalContext
      });

      if (!result.success) {
        throw new Error(result.message);
      }

      setSaveResult(result);
      await onSave(formData as Staff);

    } catch (error) {
      await handleError(error as Error, {
        context: 'form_submission',
        educationalContext,
        recoverable: true
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [disabled, isSubmitting, validateForm, formData, educationalContext, onSave]);

  /**
   * Auto-save functionality for draft preservation
   */
  useEffect(() => {
    if (!autoSave || !isDirty || mode === 'view') return;

    const autoSaveTimer = setTimeout(async () => {
      try {
        await saveStaffForm(formData, 'auto-save', {
          offlineCapable: true,
          auditRequired: false,
          educationalContext
        });
        setIsDirty(false);
      } catch (error) {
        console.warn('Auto-save failed:', error);
      }
    }, FORM_AUTO_SAVE_INTERVAL);

    return () => clearTimeout(autoSaveTimer);
  }, [autoSave, isDirty, mode, formData, educationalContext]);

  // =============================================================================
  // RENDER METHODS
  // =============================================================================

  /**
   * Render form section with fields and validation
   */
  const renderFormSection = (section: FormSection) => {
    const hasPermission = section.permissions.every(perm => 
      perm.roles.includes(user?.role || UserRole.TEACHER)
    );

    if (!hasPermission) return null;

    return (
      <div key={section.id} className="space-y-6">
        <div className="border-b border-gray-200 pb-4">
          <h3 className="text-lg font-medium text-gray-900">
            {section.title}
            {section.isRequired && <span className="text-red-500 ml-1">*</span>}
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            {section.description}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {section.fields.map(field => renderFormField(field, section.id))}
        </div>

        {/* Special handling for photo capture */}
        {section.id === 'personal' && enablePhotoCapture && (
          <div className="space-y-4">
            <h4 className="text-md font-medium text-gray-900">Staff Photo</h4>
            <PhotoCapture
              educationalContext={{
                photoType: 'staff',
                userRole: user?.role || UserRole.TEACHER,
                schoolContext: {
                  schoolId: educationalContext.schoolId,
                  districtId: educationalContext.districtId || '',
                  academicYear: educationalContext.academicYear
                },
                complianceLevel: 'medium',
                privacyProtection: 'standard',
                gpsEnabled: false,
                auditRequired: educationalContext.auditRequired
              }}
              onPhotoCapture={handlePhotoCapture}
              onPhotoUpload={() => {}}
              onError={(error) => handleError(error, { educationalContext })}
              maxPhotos={1}
              ferpaCompliant={true}
              disabled={disabled || mode === 'view'}
            />
          </div>
        )}
      </div>
    );
  };

  /**
   * Render individual form field based on type
   */
  const renderFormField = (field: FormField, sectionId: string) => {
    const value = getNestedValue(formData, field.name);
    const fieldErrors = validationResult?.errors.filter(e => e.field === field.id) || [];
    const hasError = fieldErrors.length > 0;

    const commonProps = {
      id: field.id,
      name: field.name,
      label: field.label,
      placeholder: field.placeholder,
      required: field.required,
      disabled: disabled || field.disabled || mode === 'view',
      error: hasError ? fieldErrors[0].message : undefined,
      value: value || '',
      onChange: (newValue: any) => handleFieldChange(field.name, newValue),
      className: "w-full",
      'aria-label': field.accessibility.ariaLabel,
      'aria-describedby': field.accessibility.ariaDescribedBy,
      testId: `${testId}-${field.id}`
    };

    switch (field.type) {
      case 'text':
      case 'email':
      case 'phone':
      case 'date':
        return (
          <Input
            key={field.id}
            type={field.type}
            educationalContext="staff_management"
            userRole={user?.role || UserRole.TEACHER}
            ferpaCompliant={field.educational.ferpaProtected}
            offlineCapable={true}
            validationRules={field.validation.map(rule => ({
              type: rule.type as any,
              message: rule.message,
              value: rule.value
            }))}
            {...commonProps}
          />
        );

      case 'select':
        return (
          <Select
            key={field.id}
            options={getSelectOptions(field, sectionId)}
            educationalContext="staff_management"
            roleBasedFiltering={true}
            ferpaCompliant={field.educational.ferpaProtected}
            offlineCapable={true}
            {...commonProps}
          />
        );

      case 'textarea':
        return (
          <Input
            key={field.id}
            type="textarea"
            rows={4}
            educationalContext="staff_management"
            userRole={user?.role || UserRole.TEACHER}
            {...commonProps}
          />
        );

      default:
        return null;
    }
  };

  /**
   * Render validation summary and messages
   */
  const renderValidationSummary = () => {
    if (!validationResult || (validationResult.errors.length === 0 && validationResult.warnings.length === 0)) {
      return null;
    }

    return (
      <div className="space-y-4">
        {validationResult.errors.length > 0 && (
          <Alert
            type="error"
            title="Form Validation Errors"
            message={`Please correct ${validationResult.errors.length} error(s) before submitting`}
            details={validationResult.errors.map(e => e.message)}
            dismissible={false}
          />
        )}

        {validationResult.warnings.length > 0 && (
          <Alert
            type="warning"
            title="Form Warnings"
            message="Please review the following recommendations"
            details={validationResult.warnings.map(w => w.message)}
            dismissible={true}
          />
        )}

        {validationResult.recommendations.length > 0 && (
          <Alert
            type="info"
            title="Recommendations"
            message="Consider the following improvements"
            details={validationResult.recommendations}
            dismissible={true}
          />
        )}
      </div>
    );
  };

  /**
   * Render offline status indicator
   */
  const renderOfflineStatus = () => {
    if (!isOffline) return null;

    return (
      <Alert
        type="warning"
        title="Working Offline"
        message="Changes will be saved locally and synced when connection is restored"
        dismissible={false}
      />
    );
  };

  // =============================================================================
  // MAIN COMPONENT RENDER
  // =============================================================================

  return (
    <form
      ref={ref}
      onSubmit={handleSubmit}
      className={clsx(
        'staff-form max-w-4xl mx-auto p-6 space-y-8',
        {
          'opacity-50 pointer-events-none': loading,
          'bg-gray-50': disabled
        },
        className
      )}
      data-testid={testId}
      data-mode={mode}
      data-educational-context={educationalContext.schoolId}
      noValidate
    >
      {/* Form Header */}
      <div className="border-b border-gray-200 pb-6">
        <h2 className="text-2xl font-bold text-gray-900">
          {mode === 'create' ? 'Add New Staff Member' : 
           mode === 'edit' ? 'Edit Staff Profile' : 
           'Staff Profile'}
        </h2>
        <p className="text-gray-600 mt-2">
          {educationalContext.schoolId} | Academic Year {educationalContext.academicYear}
        </p>
      </div>

      {/* Offline Status */}
      {renderOfflineStatus()}

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center py-12">
          <LoadingSpinner
            size="lg"
            variant="circular"
            educationalContext="staff_management"
            userRole={user?.role || UserRole.TEACHER}
          />
        </div>
      )}

      {/* Form Content */}
      {!loading && (
        <div className="space-y-12">
          {/* Validation Summary */}
          {renderValidationSummary()}

          {/* Form Sections */}
          {formSections.map(section => renderFormSection(section))}
        </div>
      )}

      {/* Form Actions */}
      {!loading && mode !== 'view' && (
        <div className="flex justify-between items-center pt-6 border-t border-gray-200">
          <div className="flex space-x-4">
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
              disabled={isSubmitting}
              testId={`${testId}-cancel`}
            >
              Cancel
            </Button>

            {mode === 'edit' && onDelete && (
              <Button
                type="button"
                variant="danger"
                onClick={() => staffId && onDelete(staffId)}
                disabled={isSubmitting}
                testId={`${testId}-delete`}
              >
                Delete
              </Button>
            )}
          </div>

          <div className="flex items-center space-x-4">
            {isDirty && autoSave && (
              <span className="text-sm text-gray-500">
                Auto-saving...
              </span>
            )}

            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting || (validationResult && !validationResult.isValid)}
              testId={`${testId}-submit`}
            >
              {isSubmitting ? (
                <LoadingSpinner
                  size="sm"
                  variant="circular"
                  educationalContext="general_loading"
                  userRole={user?.role || UserRole.TEACHER}
                />
              ) : (
                mode === 'create' ? 'Create Staff Profile' : 'Save Changes'
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Success Message */}
      {saveResult?.success && (
        <Alert
          type="success"
          title="Staff Profile Saved"
          message={saveResult.message}
          dismissible={true}
        />
      )}
    </form>
  );
});

// Set display name for debugging
StaffForm.displayName = 'StaffForm';

// =============================================================================
// UTILITY HELPER FUNCTIONS
// =============================================================================

function setNestedValue(obj: any, path: string, value: any) {
  const keys = path.split('.');
  let current = obj;
  
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (!current[key] || typeof current[key] !== 'object') {
      current[key] = {};
    }
    current = current[key];
  }
  
  current[keys[keys.length - 1]] = value;
}

function getNestedValue(obj: any, path: string): any {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

function getSelectOptions(field: FormField, sectionId: string): any[] {
  // Implementation would return appropriate options based on field and section
  switch (field.id) {
    case 'status':
      return Object.values(StaffStatus).map(status => ({
        value: status,
        label: status.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())
      }));
    case 'gender':
      return Object.values(Gender).map(gender => ({
        value: gender,
        label: gender
      }));
    case 'employmentType':
      return Object.values(EmploymentType).map(type => ({
        value: type,
        label: type.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())
      }));
    case 'department':
      return Object.values(Department).map(dept => ({
        value: dept,
        label: dept.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())
      }));
    default:
      return [];
  }
}

// =============================================================================
// COMPONENT EXPORTS
// =============================================================================

export default StaffForm;

export type {
  StaffFormProps,
  FormMode,
  ValidationMode,
  SaveMode,
  FormSection,
  StaffValidationResult,
  SaveResult,
  EducationalContext,
  PermissionOverride
};