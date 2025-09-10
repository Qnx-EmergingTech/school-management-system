import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { clsx } from 'clsx'; // v2.0.0

// Internal imports - Types and interfaces
import { 
  Staff, 
  StaffPersonalInfo, 
  EmploymentInfo, 
  StaffContactInfo, 
  RoleAssignment 
} from '../../types/staff';

// Internal imports - Services
import { StaffService } from '../../services/database/staffService';
import { PhotoService } from '../../services/storage/photoService';

// Internal imports - Hooks
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Internal imports - UI Components
import { Input } from '../common/Forms/Input';
import { PhotoCapture } from '../common/Forms/PhotoCapture';
import { Button } from '../common/Buttons/Button';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Card } from '../common/Cards/Card';

// Internal imports - Utilities
import { validateStaffData } from '../../utils/validation';
import { handleError } from '../../utils/errorHandling';

// Global configuration constants for staff profile sections
const STAFF_PROFILE_SECTIONS = ['personal', 'employment', 'contact', 'qualifications', 'assignments', 'evaluations', 'documents'] as const;

// Role-based field editing permissions for educational hierarchy
const EDITABLE_FIELDS_BY_ROLE = {
  PRINCIPAL: ['all'],
  TEACHER: ['contact', 'qualifications'],
  SUPPLY_OFFICER: ['contact']
} as const;

// Staff photo configuration for FERPA-compliant image management
const STAFF_PHOTO_CONFIG = {
  maxSize: 5242880, // 5MB
  formats: ['image/jpeg', 'image/png'],
  dimensions: { width: 400, height: 400 }
} as const;

// Type definitions for component props and internal state
export type StaffProfileSection = typeof STAFF_PROFILE_SECTIONS[number];

export interface StaffProfileError {
  code: string;
  message: string;
  field?: string;
  section?: StaffProfileSection;
  educationalContext: string;
  recoveryActions: string[];
}

export interface AccessibilityFeatures {
  screenReaderOptimized: boolean;
  highContrast: boolean;
  keyboardNavigation: boolean;
  announceChanges: boolean;
}

export interface StaffProfileProps {
  staffId: string;
  mode?: 'view' | 'edit';
  onSave?: (staff: Staff) => void;
  onCancel?: () => void;
  onError?: (error: StaffProfileError) => void;
  initialSection?: StaffProfileSection;
  enablePhotoUpload?: boolean;
  showAuditTrail?: boolean;
  offlineCapable?: boolean;
  accessibilityFeatures?: AccessibilityFeatures;
  className?: string;
  testId?: string;
}

interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string[]>;
  warnings: Record<string, string[]>;
  educationalCompliance: {
    ferpaCompliant: boolean;
    coppaCompliant: boolean;
    accessibilityCompliant: boolean;
  };
}

interface SaveResult {
  success: boolean;
  staffId?: string;
  validationResult?: ValidationResult;
  syncStatus: 'synced' | 'pending' | 'failed';
  conflicts?: string[];
  timestamp: number;
}

interface PhotoUploadResult {
  success: boolean;
  photoUrl?: string;
  thumbnailUrl?: string;
  metadata: {
    size: number;
    dimensions: { width: number; height: number };
    format: string;
    ferpaCompliant: boolean;
  };
  auditTrail: {
    uploadedBy: string;
    uploadedAt: number;
    ipAddress?: string;
  };
}

/**
 * Comprehensive StaffProfile component for the School Management System PWA
 * Provides detailed staff information display and editing capabilities with
 * role-based access control, FERPA compliance, offline-first architecture,
 * and full accessibility support for diverse educational environments.
 */
export const StaffProfile: React.FC<StaffProfileProps> = ({
  staffId,
  mode = 'view',
  onSave,
  onCancel,
  onError,
  initialSection = 'personal',
  enablePhotoUpload = true,
  showAuditTrail = true,
  offlineCapable = true,
  accessibilityFeatures = {
    screenReaderOptimized: true,
    highContrast: false,
    keyboardNavigation: true,
    announceChanges: true
  },
  className = '',
  testId = 'staff-profile'
}) => {
  // Service instances for data management and photo handling
  const staffService = useRef(new StaffService()).current;
  const photoService = useRef(new PhotoService()).current;

  // Authentication and offline status hooks
  const { user, hasPermission, hasRole } = useAuth();
  const { isOffline, syncStatus } = useOfflineStatus();

  // Component state management
  const [staff, setStaff] = useState<Staff | null>(null);
  const [originalStaff, setOriginalStaff] = useState<Staff | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [currentSection, setCurrentSection] = useState<StaffProfileSection>(initialSection);
  const [validationErrors, setValidationErrors] = useState<Record<string, string[]>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [photoUploading, setPhotoUploading] = useState<boolean>(false);
  const [lastSyncTimestamp, setLastSyncTimestamp] = useState<number | null>(null);

  // Accessibility state for screen reader announcements
  const [announceMessage, setAnnounceMessage] = useState<string>('');

  // Memoized permission checks for performance optimization
  const canEdit = useMemo(() => {
    if (mode === 'view') return false;
    
    // Check role-based permissions for staff profile editing
    if (hasRole('PRINCIPAL')) return true;
    if (hasRole('TEACHER') && user?.staffId === staffId) return true;
    if (hasRole('SUPPLY_OFFICER') && user?.staffId === staffId) return true;
    
    return hasPermission('staff.edit');
  }, [mode, hasRole, hasPermission, user, staffId]);

  const canEditSection = useCallback((section: StaffProfileSection): boolean => {
    if (!canEdit) return false;
    
    // Principal can edit all sections
    if (hasRole('PRINCIPAL')) return true;
    
    // Teachers and supply officers can only edit specific sections
    if (hasRole('TEACHER') || hasRole('SUPPLY_OFFICER')) {
      const allowedSections = EDITABLE_FIELDS_BY_ROLE[hasRole('TEACHER') ? 'TEACHER' : 'SUPPLY_OFFICER'];
      return allowedSections.includes('all') || allowedSections.includes(section);
    }
    
    return false;
  }, [canEdit, hasRole]);

  const canViewPhotoSection = useMemo(() => {
    return hasPermission('staff.photo.view') || hasRole('PRINCIPAL') || user?.staffId === staffId;
  }, [hasPermission, hasRole, user, staffId]);

  /**
   * Loads comprehensive staff profile data with role-based access control
   * and offline-first architecture for educational environments
   */
  const loadStaffProfile = useCallback(async (staffId: string): Promise<Staff | null> => {
    try {
      setLoading(true);
      setAnnounceMessage('Loading staff profile...');

      // Validate user permissions for accessing staff profile
      if (!hasPermission('staff.view') && user?.staffId !== staffId && !hasRole('PRINCIPAL')) {
        const permissionError: StaffProfileError = {
          code: 'PERMISSION_DENIED',
          message: 'You do not have permission to view this staff profile.',
          educationalContext: 'Access to staff profiles is restricted based on your role in the educational hierarchy.',
          recoveryActions: [
            'Contact your school administrator for access',
            'Verify you are viewing your own profile',
            'Check if you have the appropriate role assignments'
          ]
        };
        onError?.(permissionError);
        return null;
      }

      // Attempt to load staff data from local IndexedDB for offline-first operation
      let staffData = await staffService.getStaff(staffId);

      // If offline and data not available locally, provide graceful degradation
      if (!staffData && isOffline) {
        const offlineError: StaffProfileError = {
          code: 'OFFLINE_DATA_UNAVAILABLE',
          message: 'Staff profile data is not available offline. Please connect to the internet to load this profile.',
          educationalContext: 'This staff profile has not been previously cached for offline access.',
          recoveryActions: [
            'Connect to the internet to download the profile',
            'Try again when network connectivity is restored',
            'Contact IT support if the issue persists'
          ]
        };
        onError?.(offlineError);
        return null;
      }

      // If online, attempt to sync latest staff data while maintaining local-first priority
      if (!isOffline && staffData) {
        try {
          const syncedData = await staffService.getStaff(staffId, { forceSync: true });
          if (syncedData) {
            staffData = syncedData;
            setLastSyncTimestamp(Date.now());
          }
        } catch (syncError) {
          // Log sync error but continue with local data
          handleError(syncError as Error, {
            context: 'staff_profile_sync',
            severity: 'medium',
            metadata: { staffId, isOffline }
          });
        }
      }

      // Apply role-based data filtering to ensure FERPA compliance
      if (staffData) {
        // Filter sensitive data based on user's role and permissions
        if (!hasRole('PRINCIPAL') && !hasPermission('staff.sensitive.view') && user?.staffId !== staffId) {
          // Remove sensitive information for unauthorized users
          const filteredData = { ...staffData };
          if (filteredData.personalInfo) {
            filteredData.personalInfo = {
              ...filteredData.personalInfo,
              socialSecurityNumber: undefined,
              emergencyContacts: undefined,
              medicalInformation: undefined
            } as StaffPersonalInfo;
          }
          staffData = filteredData;
        }
      }

      return staffData;
    } catch (error) {
      // Handle loading errors with educational context and user-friendly messages
      const loadError: StaffProfileError = {
        code: 'LOAD_FAILED',
        message: 'Failed to load staff profile. Please try again.',
        educationalContext: 'The staff profile could not be retrieved from the school management system.',
        recoveryActions: [
          'Refresh the page and try again',
          'Check your internet connection',
          'Contact technical support if the problem persists'
        ]
      };
      
      handleError(error as Error, {
        context: 'staff_profile_load',
        severity: 'high',
        metadata: { staffId, error: (error as Error).message }
      });
      
      onError?.(loadError);
      return null;
    } finally {
      setLoading(false);
      setAnnounceMessage('Staff profile loaded.');
    }
  }, [staffService, hasPermission, hasRole, user, isOffline, onError]);

  /**
   * Saves staff profile changes with comprehensive validation, audit logging,
   * and offline synchronization for educational data integrity
   */
  const saveStaffProfile = useCallback(async (updatedData: Partial<Staff>): Promise<SaveResult> => {
    try {
      setSaving(true);
      setAnnounceMessage('Saving staff profile changes...');

      // Validate user permissions for editing staff profile fields
      if (!canEdit) {
        const permissionError: StaffProfileError = {
          code: 'EDIT_PERMISSION_DENIED',
          message: 'You do not have permission to edit this staff profile.',
          educationalContext: 'Staff profile editing is restricted based on your educational role and permissions.',
          recoveryActions: [
            'Contact your school administrator for editing permissions',
            'Verify you are editing your own profile if allowed',
            'Check your role assignments in the system'
          ]
        };
        onError?.(permissionError);
        return { success: false, syncStatus: 'failed', timestamp: Date.now() };
      }

      // Perform comprehensive data validation including educational requirements
      const validationResult = await validateFormData(updatedData, currentSection);
      
      if (!validationResult.isValid) {
        setValidationErrors(validationResult.errors);
        setAnnounceMessage('Validation errors found. Please correct the highlighted fields.');
        return {
          success: false,
          validationResult,
          syncStatus: 'failed',
          timestamp: Date.now()
        };
      }

      // Check for data conflicts with existing staff information
      if (originalStaff && staff) {
        const conflicts: string[] = [];
        
        // Check for concurrent modifications
        if (originalStaff.updatedAt && staff.updatedAt && 
            new Date(staff.updatedAt) > new Date(originalStaff.updatedAt)) {
          conflicts.push('Profile was modified by another user. Your changes may overwrite recent updates.');
        }

        if (conflicts.length > 0) {
          return {
            success: false,
            syncStatus: 'failed',
            conflicts,
            timestamp: Date.now()
          };
        }
      }

      // Merge changes with existing staff data
      const updatedStaff: Staff = {
        ...staff!,
        ...updatedData,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.staffId || 'system'
      };

      // Save changes to local IndexedDB with optimistic updates
      const saveResult = await staffService.updateStaff(updatedStaff);

      if (saveResult.success) {
        setStaff(updatedStaff);
        setOriginalStaff(updatedStaff);
        setHasUnsavedChanges(false);
        setValidationErrors({});
        setLastSyncTimestamp(Date.now());
        
        // Create detailed audit trail entry for educational compliance
        await staffService.createAuditEntry({
          entityType: 'staff',
          entityId: staffId,
          action: 'update',
          oldValues: originalStaff,
          newValues: updatedStaff,
          userId: user?.staffId || 'system',
          timestamp: new Date().toISOString(),
          educationalContext: {
            schoolId: user?.schoolId,
            academicYear: new Date().getFullYear().toString(),
            modifiedSections: [currentSection]
          }
        });

        // Queue changes for background synchronization when network is available
        if (offlineCapable && isOffline) {
          await staffService.queueForSync(updatedStaff, 'update');
        }

        setAnnounceMessage('Staff profile saved successfully.');
        onSave?.(updatedStaff);

        return {
          success: true,
          staffId: updatedStaff.staffId,
          validationResult,
          syncStatus: isOffline ? 'pending' : 'synced',
          timestamp: Date.now()
        };
      } else {
        throw new Error(saveResult.error || 'Save operation failed');
      }

    } catch (error) {
      // Handle save errors with rollback capabilities and detailed error reporting
      const saveError: StaffProfileError = {
        code: 'SAVE_FAILED',
        message: 'Failed to save staff profile changes. Please try again.',
        educationalContext: 'The changes to the staff profile could not be saved to the school management system.',
        recoveryActions: [
          'Check your internet connection and try again',
          'Verify you have sufficient permissions to make these changes',
          'Contact technical support if the problem persists',
          'Your changes have been temporarily saved locally'
        ]
      };

      handleError(error as Error, {
        context: 'staff_profile_save',
        severity: 'high',
        metadata: { staffId, updatedData, error: (error as Error).message }
      });

      onError?.(saveError);
      setAnnounceMessage('Failed to save changes. Please try again.');

      return {
        success: false,
        syncStatus: 'failed',
        timestamp: Date.now()
      };
    } finally {
      setSaving(false);
    }
  }, [canEdit, staffService, staff, originalStaff, currentSection, user, isOffline, offlineCapable, onSave, onError]);

  /**
   * Handles staff photo upload with educational compliance, compression optimization,
   * and FERPA-compliant storage for identification purposes
   */
  const handlePhotoUpload = useCallback(async (photoFile: File): Promise<PhotoUploadResult> => {
    try {
      setPhotoUploading(true);
      setAnnounceMessage('Uploading staff photo...');

      // Validate user permissions for uploading staff photos
      if (!canViewPhotoSection || (!hasRole('PRINCIPAL') && user?.staffId !== staffId)) {
        const permissionError: StaffProfileError = {
          code: 'PHOTO_UPLOAD_PERMISSION_DENIED',
          message: 'You do not have permission to upload photos for this staff profile.',
          educationalContext: 'Photo uploads are restricted to protect staff privacy and comply with FERPA regulations.',
          recoveryActions: [
            'Contact your school administrator for photo upload permissions',
            'Verify you are uploading to your own profile',
            'Ensure you have the required role assignments'
          ]
        };
        onError?.(permissionError);
        return {
          success: false,
          metadata: { size: 0, dimensions: { width: 0, height: 0 }, format: '', ferpaCompliant: false },
          auditTrail: { uploadedBy: user?.staffId || 'unknown', uploadedAt: Date.now() }
        };
      }

      // Validate photo file format, size, and educational suitability requirements
      if (!STAFF_PHOTO_CONFIG.formats.includes(photoFile.type)) {
        const formatError: StaffProfileError = {
          code: 'INVALID_PHOTO_FORMAT',
          message: `Photo format ${photoFile.type} is not supported. Please use JPEG or PNG format.`,
          educationalContext: 'Only specific image formats are allowed for staff identification photos.',
          recoveryActions: [
            'Convert your photo to JPEG or PNG format',
            'Use a different photo editing application',
            'Contact IT support for assistance with file conversion'
          ]
        };
        onError?.(formatError);
        return {
          success: false,
          metadata: { size: photoFile.size, dimensions: { width: 0, height: 0 }, format: photoFile.type, ferpaCompliant: false },
          auditTrail: { uploadedBy: user?.staffId || 'unknown', uploadedAt: Date.now() }
        };
      }

      if (photoFile.size > STAFF_PHOTO_CONFIG.maxSize) {
        const sizeError: StaffProfileError = {
          code: 'PHOTO_SIZE_EXCEEDED',
          message: `Photo size ${Math.round(photoFile.size / 1024 / 1024)}MB exceeds the maximum allowed size of ${Math.round(STAFF_PHOTO_CONFIG.maxSize / 1024 / 1024)}MB.`,
          educationalContext: 'Staff photos must be within size limits for efficient storage and FERPA compliance.',
          recoveryActions: [
            'Compress your photo using image editing software',
            'Use a lower resolution version of the photo',
            'Contact IT support for photo compression assistance'
          ]
        };
        onError?.(sizeError);
        return {
          success: false,
          metadata: { size: photoFile.size, dimensions: { width: 0, height: 0 }, format: photoFile.type, ferpaCompliant: false },
          auditTrail: { uploadedBy: user?.staffId || 'unknown', uploadedAt: Date.now() }
        };
      }

      // Apply educational staff photo compression profile for optimal storage and display
      const uploadResult = await photoService.uploadPhoto(photoFile, {
        entityType: 'staff',
        entityId: staffId,
        compressionQuality: 0.8,
        maxDimensions: STAFF_PHOTO_CONFIG.dimensions,
        ferpaCompliant: true,
        auditTrail: {
          uploadedBy: user?.staffId || 'system',
          uploadedAt: Date.now(),
          context: 'staff_profile_photo'
        }
      });

      if (uploadResult.success && uploadResult.photoUrl) {
        // Update staff profile record with new photo references and metadata
        const updatedStaff: Partial<Staff> = {
          ...staff,
          personalInfo: {
            ...staff?.personalInfo,
            photoUrl: uploadResult.photoUrl,
            thumbnailUrl: uploadResult.thumbnailUrl,
            photoMetadata: {
              uploadedAt: Date.now(),
              uploadedBy: user?.staffId || 'system',
              ferpaCompliant: true
            }
          } as StaffPersonalInfo
        };

        await saveStaffProfile(updatedStaff);
        setAnnounceMessage('Staff photo uploaded successfully.');

        return {
          success: true,
          photoUrl: uploadResult.photoUrl,
          thumbnailUrl: uploadResult.thumbnailUrl,
          metadata: {
            size: photoFile.size,
            dimensions: uploadResult.dimensions || STAFF_PHOTO_CONFIG.dimensions,
            format: photoFile.type,
            ferpaCompliant: true
          },
          auditTrail: {
            uploadedBy: user?.staffId || 'system',
            uploadedAt: Date.now(),
            ipAddress: uploadResult.ipAddress
          }
        };
      } else {
        throw new Error(uploadResult.error || 'Photo upload failed');
      }

    } catch (error) {
      const uploadError: StaffProfileError = {
        code: 'PHOTO_UPLOAD_FAILED',
        message: 'Failed to upload staff photo. Please try again.',
        educationalContext: 'The photo upload process encountered an error in the school management system.',
        recoveryActions: [
          'Check your internet connection and try again',
          'Verify the photo meets the size and format requirements',
          'Try uploading a different photo',
          'Contact technical support if the problem persists'
        ]
      };

      handleError(error as Error, {
        context: 'staff_photo_upload',
        severity: 'medium',
        metadata: { staffId, photoSize: photoFile.size, photoType: photoFile.type }
      });

      onError?.(uploadError);
      setAnnounceMessage('Photo upload failed. Please try again.');

      return {
        success: false,
        metadata: { size: photoFile.size, dimensions: { width: 0, height: 0 }, format: photoFile.type, ferpaCompliant: false },
        auditTrail: { uploadedBy: user?.staffId || 'unknown', uploadedAt: Date.now() }
      };
    } finally {
      setPhotoUploading(false);
    }
  }, [canViewPhotoSection, hasRole, user, staffId, photoService, staff, saveStaffProfile, onError]);

  /**
   * Comprehensive form data validation for staff profiles with educational requirements,
   * compliance checking, and real-time feedback
   */
  const validateFormData = useCallback(async (
    formData: Partial<Staff>,
    section: StaffProfileSection
  ): Promise<ValidationResult> => {
    try {
      // Apply educational data validation rules specific to staff profile requirements
      const validationResult = await validateStaffData(formData as Staff, {
        partial: true,
        section,
        userRole: user?.role || 'GUEST',
        educationalContext: {
          schoolId: user?.schoolId,
          academicYear: new Date().getFullYear().toString()
        }
      });

      // Additional section-specific validation
      const errors: Record<string, string[]> = {};
      const warnings: Record<string, string[]> = {};

      switch (section) {
        case 'personal':
          // Validate personal information requirements
          if (formData.personalInfo) {
            if (!formData.personalInfo.firstName?.trim()) {
              errors.firstName = ['First name is required'];
            }
            if (!formData.personalInfo.lastName?.trim()) {
              errors.lastName = ['Last name is required'];
            }
            if (formData.personalInfo.dateOfBirth) {
              const birthDate = new Date(formData.personalInfo.dateOfBirth);
              const age = new Date().getFullYear() - birthDate.getFullYear();
              if (age < 18) {
                warnings.dateOfBirth = ['Staff member appears to be under 18 years old'];
              }
            }
          }
          break;

        case 'employment':
          // Validate employment information
          if (formData.employmentInfo) {
            if (!formData.employmentInfo.position?.trim()) {
              errors.position = ['Position is required'];
            }
            if (!formData.employmentInfo.department?.trim()) {
              errors.department = ['Department is required'];
            }
            if (formData.employmentInfo.hireDate) {
              const hireDate = new Date(formData.employmentInfo.hireDate);
              if (hireDate > new Date()) {
                errors.hireDate = ['Hire date cannot be in the future'];
              }
            }
          }
          break;

        case 'contact':
          // Validate contact information
          if (formData.contactInfo) {
            if (formData.contactInfo.email && 
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contactInfo.email)) {
              errors.email = ['Please enter a valid email address'];
            }
            if (formData.contactInfo.phone && 
                !/^\+?[\d\s\-\(\)]+$/.test(formData.contactInfo.phone)) {
              errors.phone = ['Please enter a valid phone number'];
            }
          }
          break;
      }

      return {
        isValid: validationResult.isValid && Object.keys(errors).length === 0,
        errors: { ...validationResult.errors, ...errors },
        warnings: { ...validationResult.warnings, ...warnings },
        educationalCompliance: validationResult.educationalCompliance || {
          ferpaCompliant: true,
          coppaCompliant: true,
          accessibilityCompliant: true
        }
      };

    } catch (error) {
      handleError(error as Error, {
        context: 'staff_profile_validation',
        severity: 'medium',
        metadata: { staffId, section, formData }
      });

      return {
        isValid: false,
        errors: { general: ['Validation failed. Please try again.'] },
        warnings: {},
        educationalCompliance: {
          ferpaCompliant: false,
          coppaCompliant: false,
          accessibilityCompliant: false
        }
      };
    }
  }, [user, staffId]);

  // Effect for loading staff profile data on component mount
  useEffect(() => {
    if (staffId) {
      loadStaffProfile(staffId).then((loadedStaff) => {
        if (loadedStaff) {
          setStaff(loadedStaff);
          setOriginalStaff(loadedStaff);
        }
      });
    }
  }, [staffId, loadStaffProfile]);

  // Effect for tracking unsaved changes
  useEffect(() => {
    if (staff && originalStaff) {
      const hasChanges = JSON.stringify(staff) !== JSON.stringify(originalStaff);
      setHasUnsavedChanges(hasChanges);
    }
  }, [staff, originalStaff]);

  // Effect for handling browser back/refresh with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        return e.returnValue;
      }
    };

    if (hasUnsavedChanges) {
      window.addEventListener('beforeunload', handleBeforeUnload);
      return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }
  }, [hasUnsavedChanges]);

  // Event handlers for form interactions
  const handleSectionChange = useCallback((section: StaffProfileSection) => {
    if (hasUnsavedChanges) {
      const confirmChange = window.confirm(
        'You have unsaved changes in the current section. Do you want to save them before switching sections?'
      );
      if (confirmChange && staff) {
        saveStaffProfile(staff);
      }
    }
    setCurrentSection(section);
    setAnnounceMessage(`Switched to ${section} section`);
  }, [hasUnsavedChanges, staff, saveStaffProfile]);

  const handleFieldChange = useCallback((field: string, value: any, section?: string) => {
    if (!staff || !canEditSection(currentSection)) return;

    const updatedStaff = { ...staff };
    const fieldPath = section ? `${section}.${field}` : field;
    
    // Use dot notation to set nested field values
    const setNestedValue = (obj: any, path: string, value: any) => {
      const keys = path.split('.');
      let current = obj;
      
      for (let i = 0; i < keys.length - 1; i++) {
        if (!(keys[i] in current)) {
          current[keys[i]] = {};
        }
        current = current[keys[i]];
      }
      
      current[keys[keys.length - 1]] = value;
    };

    setNestedValue(updatedStaff, fieldPath, value);
    setStaff(updatedStaff);

    // Clear validation errors for this field
    if (validationErrors[field]) {
      const newErrors = { ...validationErrors };
      delete newErrors[field];
      setValidationErrors(newErrors);
    }

    if (accessibilityFeatures.announceChanges) {
      setAnnounceMessage(`${field} updated`);
    }
  }, [staff, canEditSection, currentSection, validationErrors, accessibilityFeatures]);

  const handleSave = useCallback(async () => {
    if (!staff) return;
    
    const result = await saveStaffProfile(staff);
    if (result.success) {
      setAnnounceMessage('Profile saved successfully');
    }
  }, [staff, saveStaffProfile]);

  const handleCancel = useCallback(() => {
    if (hasUnsavedChanges) {
      const confirmCancel = window.confirm(
        'You have unsaved changes. Are you sure you want to cancel?'
      );
      if (!confirmCancel) return;
    }
    
    if (originalStaff) {
      setStaff(originalStaff);
      setHasUnsavedChanges(false);
      setValidationErrors({});
    }
    
    onCancel?.();
    setAnnounceMessage('Changes cancelled');
  }, [hasUnsavedChanges, originalStaff, onCancel]);

  // Render loading state
  if (loading) {
    return (
      <div 
        className={clsx(
          'flex items-center justify-center min-h-64',
          className
        )}
        data-testid={`${testId}-loading`}
      >
        <LoadingSpinner 
          size="large" 
          message="Loading staff profile..."
          accessibilityLabel="Loading staff profile data"
        />
      </div>
    );
  }

  // Render error state if no staff data
  if (!staff) {
    return (
      <Card 
        className={clsx('p-6 text-center', className)}
        data-testid={`${testId}-error`}
      >
        <div className="text-red-600 mb-4">
          <svg className="w-16 h-16 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <h2 className="text-xl font-semibold mb-2">Staff Profile Not Found</h2>
        <p className="text-gray-600 mb-4">
          The requested staff profile could not be found or you may not have permission to view it.
        </p>
        <Button
          variant="primary"
          onClick={() => window.history.back()}
          className="mx-auto"
        >
          Go Back
        </Button>
      </Card>
    );
  }

  // Render main component
  return (
    <div 
      className={clsx(
        'staff-profile-container max-w-6xl mx-auto p-4',
        accessibilityFeatures.highContrast && 'high-contrast',
        className
      )}
      data-testid={testId}
    >
      {/* Accessibility: Screen reader announcements */}
      <div 
        aria-live="polite" 
        aria-atomic="true" 
        className="sr-only"
      >
        {announceMessage}
      </div>

      {/* Header section with staff basic info and photo */}
      <Card className="mb-6">
        <div className="flex flex-col md:flex-row items-start p-6 space-y-4 md:space-y-0 md:space-x-6">
          {/* Staff photo section */}
          {canViewPhotoSection && (
            <div className="flex-shrink-0">
              <div className="relative">
                {staff.personalInfo?.photoUrl ? (
                  <img
                    src={staff.personalInfo.thumbnailUrl || staff.personalInfo.photoUrl}
                    alt={`${staff.personalInfo.firstName} ${staff.personalInfo.lastName}`}
                    className="w-32 h-32 rounded-lg object-cover border-2 border-gray-200"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/default-staff-avatar.png';
                    }}
                  />
                ) : (
                  <div className="w-32 h-32 rounded-lg bg-gray-200 flex items-center justify-center border-2 border-gray-300">
                    <svg className="w-16 h-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                )}
                
                {/* Photo upload overlay for authorized users */}
                {enablePhotoUpload && canEditSection('personal') && (
                  <div className="absolute inset-0 rounded-lg bg-black bg-opacity-50 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                    <PhotoCapture
                      onPhotoCapture={handlePhotoUpload}
                      maxSize={STAFF_PHOTO_CONFIG.maxSize}
                      acceptedFormats={STAFF_PHOTO_CONFIG.formats}
                      compressionOptions={STAFF_PHOTO_CONFIG.dimensions}
                      disabled={photoUploading}
                      className="text-white"
                      accessibilityLabel="Upload staff photo"
                    />
                  </div>
                )}
              </div>
              
              {photoUploading && (
                <div className="mt-2 text-center">
                  <LoadingSpinner size="small" message="Uploading..." />
                </div>
              )}
            </div>
          )}

          {/* Staff basic information */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between mb-4">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {staff.personalInfo?.firstName} {staff.personalInfo?.lastName}
                </h1>
                <p className="text-lg text-gray-600 mt-1">
                  {staff.employmentInfo?.position || 'Staff Member'}
                </p>
                <p className="text-sm text-gray-500">
                  {staff.employmentInfo?.department}
                </p>
              </div>
              
              {/* Action buttons */}
              <div className="flex space-x-2 mt-4 md:mt-0">
                {mode === 'edit' && (
                  <>
                    <Button
                      variant="secondary"
                      onClick={handleCancel}
                      disabled={saving}
                      className="min-w-20"
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      onClick={handleSave}
                      disabled={saving || !hasUnsavedChanges}
                      className="min-w-20"
                    >
                      {saving ? (
                        <>
                          <LoadingSpinner size="small" className="mr-2" />
                          Saving...
                        </>
                      ) : (
                        'Save Changes'
                      )}
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Status indicators */}
            <div className="flex flex-wrap gap-2">
              <span className={clsx(
                'px-2 py-1 rounded-full text-xs font-medium',
                staff.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
              )}>
                {staff.status === 'active' ? 'Active' : 'Inactive'}
              </span>
              
              {isOffline && (
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                  Offline Mode
                </span>
              )}
              
              {syncStatus === 'pending' && (
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  Sync Pending
                </span>
              )}
              
              {hasUnsavedChanges && (
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                  Unsaved Changes
                </span>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Section navigation */}
      <Card className="mb-6">
        <nav className="p-4">
          <div className="flex flex-wrap gap-2">
            {STAFF_PROFILE_SECTIONS.map((section) => (
              <button
                key={section}
                onClick={() => handleSectionChange(section)}
                className={clsx(
                  'px-4 py-2 rounded-md text-sm font-medium transition-colors',
                  'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
                  currentSection === section
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200',
                  !canEditSection(section) && mode === 'edit' && 'opacity-50 cursor-not-allowed'
                )}
                disabled={!canEditSection(section) && mode === 'edit'}
                aria-current={currentSection === section ? 'page' : undefined}
                data-testid={`${testId}-section-${section}`}
              >
                {section.charAt(0).toUpperCase() + section.slice(1)}
              </button>
            ))}
          </div>
        </nav>
      </Card>

      {/* Current section content */}
      <Card className="mb-6">
        <div className="p-6">
          {/* Section-specific content will be rendered based on currentSection */}
          {currentSection === 'personal' && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold mb-4">Personal Information</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="First Name"
                  value={staff.personalInfo?.firstName || ''}
                  onChange={(value) => handleFieldChange('firstName', value, 'personalInfo')}
                  error={validationErrors.firstName?.[0]}
                  required
                  disabled={!canEditSection('personal') || mode === 'view'}
                  data-testid={`${testId}-first-name`}
                />
                
                <Input
                  label="Last Name"
                  value={staff.personalInfo?.lastName || ''}
                  onChange={(value) => handleFieldChange('lastName', value, 'personalInfo')}
                  error={validationErrors.lastName?.[0]}
                  required
                  disabled={!canEditSection('personal') || mode === 'view'}
                  data-testid={`${testId}-last-name`}
                />
                
                <Input
                  label="Date of Birth"
                  type="date"
                  value={staff.personalInfo?.dateOfBirth || ''}
                  onChange={(value) => handleFieldChange('dateOfBirth', value, 'personalInfo')}
                  error={validationErrors.dateOfBirth?.[0]}
                  disabled={!canEditSection('personal') || mode === 'view'}
                  data-testid={`${testId}-date-of-birth`}
                />
                
                <Input
                  label="Gender"
                  type="select"
                  value={staff.personalInfo?.gender || ''}
                  onChange={(value) => handleFieldChange('gender', value, 'personalInfo')}
                  options={[
                    { value: '', label: 'Select Gender' },
                    { value: 'male', label: 'Male' },
                    { value: 'female', label: 'Female' },
                    { value: 'other', label: 'Other' },
                    { value: 'prefer-not-to-say', label: 'Prefer not to say' }
                  ]}
                  disabled={!canEditSection('personal') || mode === 'view'}
                  data-testid={`${testId}-gender`}
                />
              </div>

              <div className="space-y-4">
                <Input
                  label="Address"
                  type="textarea"
                  value={staff.personalInfo?.address || ''}
                  onChange={(value) => handleFieldChange('address', value, 'personalInfo')}
                  error={validationErrors.address?.[0]}
                  disabled={!canEditSection('personal') || mode === 'view'}
                  rows={3}
                  data-testid={`${testId}-address`}
                />
              </div>
            </div>
          )}

          {currentSection === 'employment' && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold mb-4">Employment Information</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Position"
                  value={staff.employmentInfo?.position || ''}
                  onChange={(value) => handleFieldChange('position', value, 'employmentInfo')}
                  error={validationErrors.position?.[0]}
                  required
                  disabled={!canEditSection('employment') || mode === 'view'}
                  data-testid={`${testId}-position`}
                />
                
                <Input
                  label="Department"
                  value={staff.employmentInfo?.department || ''}
                  onChange={(value) => handleFieldChange('department', value, 'employmentInfo')}
                  error={validationErrors.department?.[0]}
                  required
                  disabled={!canEditSection('employment') || mode === 'view'}
                  data-testid={`${testId}-department`}
                />
                
                <Input
                  label="Hire Date"
                  type="date"
                  value={staff.employmentInfo?.hireDate || ''}
                  onChange={(value) => handleFieldChange('hireDate', value, 'employmentInfo')}
                  error={validationErrors.hireDate?.[0]}
                  disabled={!canEditSection('employment') || mode === 'view'}
                  data-testid={`${testId}-hire-date`}
                />
                
                <Input
                  label="Employee ID"
                  value={staff.employmentInfo?.employeeId || ''}
                  onChange={(value) => handleFieldChange('employeeId', value, 'employmentInfo')}
                  disabled={!canEditSection('employment') || mode === 'view'}
                  data-testid={`${testId}-employee-id`}
                />
              </div>
            </div>
          )}

          {currentSection === 'contact' && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold mb-4">Contact Information</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Email"
                  type="email"
                  value={staff.contactInfo?.email || ''}
                  onChange={(value) => handleFieldChange('email', value, 'contactInfo')}
                  error={validationErrors.email?.[0]}
                  disabled={!canEditSection('contact') || mode === 'view'}
                  data-testid={`${testId}-email`}
                />
                
                <Input
                  label="Phone"
                  type="tel"
                  value={staff.contactInfo?.phone || ''}
                  onChange={(value) => handleFieldChange('phone', value, 'contactInfo')}
                  error={validationErrors.phone?.[0]}
                  disabled={!canEditSection('contact') || mode === 'view'}
                  data-testid={`${testId}-phone`}
                />
                
                <Input
                  label="Emergency Contact Name"
                  value={staff.contactInfo?.emergencyContactName || ''}
                  onChange={(value) => handleFieldChange('emergencyContactName', value, 'contactInfo')}
                  disabled={!canEditSection('contact') || mode === 'view'}
                  data-testid={`${testId}-emergency-contact-name`}
                />
                
                <Input
                  label="Emergency Contact Phone"
                  type="tel"
                  value={staff.contactInfo?.emergencyContactPhone || ''}
                  onChange={(value) => handleFieldChange('emergencyContactPhone', value, 'contactInfo')}
                  disabled={!canEditSection('contact') || mode === 'view'}
                  data-testid={`${testId}-emergency-contact-phone`}
                />
              </div>
            </div>
          )}

          {/* Additional sections can be implemented similarly */}
          {['qualifications', 'assignments', 'evaluations', 'documents'].includes(currentSection) && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold mb-4">
                {currentSection.charAt(0).toUpperCase() + currentSection.slice(1)}
              </h2>
              <div className="text-gray-500 text-center py-8">
                <p>This section is under development.</p>
                <p>Content will be available in a future update.</p>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Audit trail section (if enabled and user has permissions) */}
      {showAuditTrail && hasPermission('staff.audit.view') && (
        <Card>
          <div className="p-6">
            <h2 className="text-xl font-semibold mb-4">Audit Trail</h2>
            <div className="space-y-2">
              <div className="text-sm text-gray-600">
                <span className="font-medium">Last Modified:</span>{' '}
                {staff.updatedAt ? new Date(staff.updatedAt).toLocaleString() : 'Never'}
              </div>
              <div className="text-sm text-gray-600">
                <span className="font-medium">Modified By:</span>{' '}
                {staff.updatedBy || 'Unknown'}
              </div>
              <div className="text-sm text-gray-600">
                <span className="font-medium">Created:</span>{' '}
                {staff.createdAt ? new Date(staff.createdAt).toLocaleString() : 'Unknown'}
              </div>
              {lastSyncTimestamp && (
                <div className="text-sm text-gray-600">
                  <span className="font-medium">Last Synced:</span>{' '}
                  {new Date(lastSyncTimestamp).toLocaleString()}
                </div>
              )}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export default StaffProfile;

// Export types for external use
export type { StaffProfileProps, StaffProfileSection, StaffProfileError };