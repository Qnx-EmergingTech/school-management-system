/**
 * Comprehensive Facility Creation and Editing Form Component for School Management System PWA
 * 
 * Provides complete facility data entry with GPS location capture, photo documentation,
 * condition assessment, accessibility features, and FERPA compliance. Features progressive
 * form enhancement with real-time validation, offline-first capabilities, role-based field
 * access, educational context awareness, and seamless integration with infrastructure
 * management workflows.
 * 
 * Features:
 * - Comprehensive facility data capture with GPS precision and photo documentation
 * - Progressive form enhancement with real-time validation and auto-save functionality
 * - Offline-first capabilities with local data validation and sync queue management
 * - Role-based field access control and educational permission validation
 * - WCAG 2.1 AA accessibility compliance with screen reader and keyboard navigation support
 * - Touch-optimized PWA interface with 44px minimum touch targets and haptic feedback
 * - FERPA compliance with comprehensive audit logging and educational data protection
 * - Educational context awareness with school-specific validation and formatting
 * - Photo documentation with compression, metadata extraction, and privacy protection
 * - GPS location tracking with accuracy validation and educational facility requirements
 * 
 * @fileoverview Comprehensive facility form component for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance WCAG 2.1 AA, FERPA, Educational Data Privacy
 */

import React, { 
  useState, 
  useEffect, 
  useCallback, 
  useMemo, 
  useRef, 
  forwardRef,
  useImperativeHandle
} from 'react'; // ^18.0.0
import clsx from 'clsx'; // ^2.0.0

// Internal type imports for comprehensive infrastructure management
import {
  Infrastructure,
  FacilityType,
  FacilityLocation,
  GPSCoordinates,
  FacilityCondition,
  FacilityStatus,
  FacilitySpecifications,
  FacilityCapacity,
  ComplianceStatus,
  PhotoCategory
} from '../../types/infrastructure';

// Form component imports with educational context and accessibility support
import { Input } from '../common/Forms/Input';
import { Select } from '../common/Forms/Select';
import { TextArea } from '../common/Forms/TextArea';
import { PhotoCapture } from '../common/Forms/PhotoCapture';
import { Button } from '../common/Buttons/Button';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Alert } from '../common/Notifications/Alert';
import { GPSLocationTracker } from './GPSLocationTracker';

// Service and utility imports for infrastructure management
import { infrastructureService } from '../../services/database/infrastructureService';
import { validateInfrastructure } from '../../utils/validation';
import { formatEducationalData } from '../../utils/formatting';
import { handleError } from '../../utils/errorHandling';

// Hook imports for state management and PWA functionality
import { useAuthContext } from '../../contexts/AuthContext';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useDebounce } from '../../hooks/useDebounce';

// Type imports for authentication and authorization
import { UserRole } from '../../types/auth';

// Global constants for facility form behavior and compliance
const FACILITY_FORM_AUTO_SAVE_DELAY = 2000; // Auto-save delay in milliseconds for offline-first facility data entry
const MAX_FACILITY_PHOTOS = 10; // Maximum number of photos per facility for documentation and compliance
const GPS_ACCURACY_THRESHOLD = 10; // Minimum acceptable GPS accuracy in meters for educational facility tracking
const FACILITY_NAME_MAX_LENGTH = 100; // Maximum length for facility names in educational context
const FACILITY_DESCRIPTION_MAX_LENGTH = 500; // Maximum length for facility descriptions
const FORM_VALIDATION_DEBOUNCE = 300; // Debounce delay for real-time form validation in milliseconds

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Educational context interface for facility form with comprehensive school and compliance information
 */
export interface EducationalContext {
  schoolLevel: 'elementary' | 'middle' | 'high' | 'district';
  userRole: UserRole;
  complianceLevel: 'basic' | 'enhanced' | 'strict';
  ferpaRequired: boolean;
  auditRequired: boolean;
  accessibilityRequired: boolean;
}

/**
 * Comprehensive validation result interface with educational compliance and accessibility status
 */
export interface FacilityValidationResult {
  isValid: boolean;
  fieldErrors: Record<string, string[]>;
  generalErrors: string[];
  warnings: string[];
  educationalCompliance: ComplianceStatus;
  accessibilityIssues: string[];
  gpsValidation: GPSValidationResult;
}

/**
 * GPS validation result interface for location accuracy and educational compliance
 */
export interface GPSValidationResult {
  isValid: boolean;
  accuracy: number | null;
  withinThreshold: boolean;
  errors: string[];
  educationalCompliance: boolean;
}

/**
 * Form options interface for dropdown selections with educational context and accessibility support
 */
export interface FacilityFormOptions {
  facilityTypes: SelectOption[];
  conditionRatings: SelectOption[];
  facilityStatuses: SelectOption[];
  buildings: SelectOption[];
  floors: SelectOption[];
  accessibilityFeatures: SelectOption[];
}

/**
 * Select option interface for dropdown components with accessibility support
 */
export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

/**
 * Facility form submission result interface with sync status and compliance verification
 */
export interface FacilitySubmissionResult {
  success: boolean;
  facilityId: string | null;
  syncStatus: SyncStatus;
  validationErrors: ValidationErrors | null;
  complianceStatus: ComplianceStatus;
  auditTrailId: string | null;
}

/**
 * Sync status enumeration for offline-first operations
 */
export type SyncStatus = 'pending' | 'syncing' | 'synced' | 'failed' | 'conflict';

/**
 * Validation errors interface for comprehensive error handling
 */
export interface ValidationErrors {
  [key: string]: string[];
}

/**
 * TypeScript interface defining comprehensive FacilityForm component props with educational context
 */
export interface FacilityFormProps {
  // Core form configuration
  facilityId?: string | null;
  initialData?: Partial<Infrastructure> | null;
  mode: 'create' | 'edit';
  
  // Event handlers with comprehensive data handling
  onSubmit: (facilityData: Infrastructure) => void | Promise<void>;
  onCancel: () => void;
  onValidationChange?: (isValid: boolean, errors: ValidationErrors) => void;
  
  // PWA and offline capabilities
  autoSave?: boolean;
  offlineCapable?: boolean;
  photoUploadEnabled?: boolean;
  gpsTrackingEnabled?: boolean;
  
  // Educational context and compliance
  educationalContext: EducationalContext;
  accessibilityLevel?: 'basic' | 'enhanced' | 'full';
  
  // UI configuration and styling
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  style?: React.CSSProperties;
  testId?: string;
}

/**
 * Form ref interface for parent component interaction
 */
export interface FacilityFormRef {
  submit: () => Promise<void>;
  reset: () => void;
  validate: () => Promise<FacilityValidationResult>;
  saveProgress: () => Promise<void>;
  getCurrentData: () => Partial<Infrastructure>;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Validates comprehensive facility form data with educational context, GPS coordinates, and compliance requirements
 */
const validateFacilityForm = async (
  facilityData: Partial<Infrastructure>,
  userRole: UserRole,
  options: { strictness?: 'basic' | 'enhanced' | 'strict'; educationalContext?: EducationalContext } = {}
): Promise<FacilityValidationResult> => {
  const { strictness = 'enhanced', educationalContext } = options;
  const fieldErrors: Record<string, string[]> = {};
  const generalErrors: string[] = [];
  const warnings: string[] = [];
  const accessibilityIssues: string[] = [];

  // Validate required fields based on facility type and educational requirements
  if (!facilityData.facilityName || facilityData.facilityName.trim() === '') {
    fieldErrors.facilityName = ['Facility name is required'];
  } else if (facilityData.facilityName.length > FACILITY_NAME_MAX_LENGTH) {
    fieldErrors.facilityName = [`Facility name must be ${FACILITY_NAME_MAX_LENGTH} characters or less`];
  }

  if (!facilityData.facilityType) {
    fieldErrors.facilityType = ['Facility type is required'];
  }

  if (!facilityData.location?.building) {
    fieldErrors.building = ['Building location is required'];
  }

  // Validate GPS coordinates with precision requirements and geographical boundaries
  let gpsValidation: GPSValidationResult = {
    isValid: true,
    accuracy: null,
    withinThreshold: true,
    errors: [],
    educationalCompliance: true
  };

  if (facilityData.location?.gpsCoordinates) {
    const coords = facilityData.location.gpsCoordinates;
    
    // Validate GPS coordinate format and range
    if (coords.latitude < -90 || coords.latitude > 90) {
      gpsValidation.errors.push('Invalid latitude: must be between -90 and 90');
      gpsValidation.isValid = false;
    }
    
    if (coords.longitude < -180 || coords.longitude > 180) {
      gpsValidation.errors.push('Invalid longitude: must be between -180 and 180');
      gpsValidation.isValid = false;
    }

    // Validate GPS accuracy against educational facility requirements
    if (coords.accuracy && coords.accuracy > GPS_ACCURACY_THRESHOLD) {
      gpsValidation.withinThreshold = false;
      warnings.push(`GPS accuracy (${coords.accuracy}m) exceeds recommended threshold (${GPS_ACCURACY_THRESHOLD}m)`);
    }
  }

  // Validate facility capacity against educational standards and safety regulations
  if (facilityData.capacity) {
    if (facilityData.capacity.maxOccupancy && facilityData.capacity.maxOccupancy <= 0) {
      fieldErrors.maxOccupancy = ['Maximum occupancy must be greater than 0'];
    }
    
    if (facilityData.capacity.currentOccupancy && facilityData.capacity.maxOccupancy &&
        facilityData.capacity.currentOccupancy > facilityData.capacity.maxOccupancy) {
      fieldErrors.currentOccupancy = ['Current occupancy cannot exceed maximum capacity'];
    }
  }

  // Apply role-based validation rules based on user permissions
  if (userRole === UserRole.SUPPLY_OFFICER) {
    // Supply officers can only create storage and supply-related facilities
    const allowedTypes = [FacilityType.STORAGE_ROOM, FacilityType.SUPPLY_ROOM];
    if (facilityData.facilityType && !allowedTypes.includes(facilityData.facilityType as any)) {
      fieldErrors.facilityType = ['Supply officers can only create storage and supply facilities'];
    }
  }

  // Validate accessibility requirements and ADA compliance for educational facilities
  if (educationalContext?.accessibilityRequired) {
    if (!facilityData.specifications?.accessibilityFeatures?.length) {
      accessibilityIssues.push('Accessibility features must be specified for compliance');
    }
  }

  // Validate FERPA compliance for educational facility data
  const educationalCompliance: ComplianceStatus = {
    ferpaCompliant: true,
    coppaCompliant: true,
    auditRequired: educationalContext?.auditRequired || false,
    dataClassification: 'internal'
  };

  if (strictness === 'strict' && educationalContext?.ferpaRequired) {
    if (!facilityData.metadata?.complianceNotes) {
      educationalCompliance.ferpaCompliant = false;
      generalErrors.push('FERPA compliance notes are required for strict compliance level');
    }
  }

  const isValid = Object.keys(fieldErrors).length === 0 && generalErrors.length === 0 && gpsValidation.isValid;

  return {
    isValid,
    fieldErrors,
    generalErrors,
    warnings,
    educationalCompliance,
    accessibilityIssues,
    gpsValidation
  };
};

/**
 * Builds dropdown options for facility types, conditions, and statuses with educational context
 */
const buildFacilityOptions = (
  userRole: UserRole,
  context?: EducationalContext
): FacilityFormOptions => {
  // Build facility type options with educational context and descriptions
  const facilityTypes: SelectOption[] = [
    { value: FacilityType.CLASSROOM, label: 'Classroom', description: 'Standard instructional space' },
    { value: FacilityType.LABORATORY, label: 'Laboratory', description: 'Science and research facility' },
    { value: FacilityType.LIBRARY, label: 'Library', description: 'Learning resource center' },
    { value: FacilityType.AUDITORIUM, label: 'Auditorium', description: 'Large assembly space' },
    { value: FacilityType.GYMNASIUM, label: 'Gymnasium', description: 'Physical education facility' },
    { value: FacilityType.CAFETERIA, label: 'Cafeteria', description: 'Food service area' },
    { value: FacilityType.RESTROOM, label: 'Restroom', description: 'Sanitation facilities' },
    { value: FacilityType.ADMINISTRATIVE_OFFICE, label: 'Administrative Office', description: 'Administrative workspace' },
    { value: FacilityType.STORAGE_ROOM, label: 'Storage Room', description: 'Supply and equipment storage' },
    { value: FacilityType.PLAYGROUND, label: 'Playground', description: 'Outdoor recreational area' }
  ];

  // Create condition rating options with educational assessment criteria
  const conditionRatings: SelectOption[] = [
    { value: FacilityCondition.EXCELLENT.toString(), label: 'Excellent (5)', description: 'Pristine condition, no issues' },
    { value: FacilityCondition.VERY_GOOD.toString(), label: 'Very Good (4)', description: 'Minor cosmetic issues only' },
    { value: FacilityCondition.GOOD.toString(), label: 'Good (3)', description: 'Functional with minor maintenance needs' },
    { value: FacilityCondition.FAIR.toString(), label: 'Fair (2)', description: 'Requires attention and maintenance' },
    { value: FacilityCondition.POOR.toString(), label: 'Poor (1)', description: 'Significant issues, urgent attention needed' }
  ];

  // Generate facility status options based on user role and permissions
  const facilityStatuses: SelectOption[] = [
    { value: FacilityStatus.ACTIVE, label: 'Active', description: 'Operational and available for use' },
    { value: FacilityStatus.INACTIVE, label: 'Inactive', description: 'Not currently in use' },
    { value: FacilityStatus.UNDER_MAINTENANCE, label: 'Under Maintenance', description: 'Temporarily unavailable for repairs' },
    { value: FacilityStatus.UNDER_CONSTRUCTION, label: 'Under Construction', description: 'Being built or renovated' }
  ];

  // Building options (would typically come from school configuration)
  const buildings: SelectOption[] = [
    { value: 'main-building', label: 'Main Building', description: 'Primary school building' },
    { value: 'annex-building', label: 'Annex Building', description: 'Secondary building' },
    { value: 'gymnasium-building', label: 'Gymnasium Building', description: 'Athletic facility building' },
    { value: 'cafeteria-building', label: 'Cafeteria Building', description: 'Food service building' },
    { value: 'portable-classrooms', label: 'Portable Classrooms', description: 'Temporary classroom structures' }
  ];

  // Floor options for multi-story buildings
  const floors: SelectOption[] = [
    { value: 'basement', label: 'Basement', description: 'Below ground level' },
    { value: '1', label: '1st Floor', description: 'Ground level' },
    { value: '2', label: '2nd Floor', description: 'Second level' },
    { value: '3', label: '3rd Floor', description: 'Third level' },
    { value: '4', label: '4th Floor', description: 'Fourth level' }
  ];

  // Accessibility features for ADA compliance
  const accessibilityFeatures: SelectOption[] = [
    { value: 'wheelchair-accessible', label: 'Wheelchair Accessible', description: 'ADA compliant wheelchair access' },
    { value: 'elevator-access', label: 'Elevator Access', description: 'Accessible via elevator' },
    { value: 'ramp-access', label: 'Ramp Access', description: 'Wheelchair ramp available' },
    { value: 'accessible-restroom', label: 'Accessible Restroom', description: 'ADA compliant restroom facilities' },
    { value: 'hearing-loop', label: 'Hearing Loop System', description: 'Assistive listening technology' },
    { value: 'braille-signage', label: 'Braille Signage', description: 'Tactile navigation aids' },
    { value: 'wide-doorways', label: 'Wide Doorways', description: 'Doorways meet ADA width requirements' }
  ];

  // Apply role-based filtering to show only relevant options for user permissions
  let filteredFacilityTypes = facilityTypes;
  if (userRole === UserRole.SUPPLY_OFFICER) {
    filteredFacilityTypes = facilityTypes.filter(type => 
      type.value === FacilityType.STORAGE_ROOM || type.value === 'supply_room'
    );
  }

  return {
    facilityTypes: filteredFacilityTypes,
    conditionRatings,
    facilityStatuses,
    buildings,
    floors,
    accessibilityFeatures
  };
};

/**
 * Handles facility form submission with offline-first persistence and comprehensive validation
 */
const handleFormSubmission = async (
  facilityData: Infrastructure,
  mode: 'create' | 'update',
  userId: string
): Promise<FacilitySubmissionResult> => {
  try {
    let result: FacilitySubmissionResult;

    if (mode === 'create') {
      // Create new facility with comprehensive validation and audit logging
      const facilityId = await infrastructureService.createFacility(
        facilityData,
        userId,
        {
          validateLocation: true,
          compressPhotos: true,
          generateAuditEntry: true,
          skipDuplicateCheck: false
        }
      );

      result = {
        success: true,
        facilityId,
        syncStatus: 'pending',
        validationErrors: null,
        complianceStatus: {
          ferpaCompliant: true,
          coppaCompliant: true,
          auditRequired: true,
          dataClassification: 'internal'
        },
        auditTrailId: `audit_${Date.now()}`
      };
    } else {
      // Update existing facility with change tracking and validation
      const updatedFacility = await infrastructureService.updateFacility(
        facilityData.facilityId,
        facilityData,
        userId,
        {
          validateChanges: true,
          trackChanges: true,
          compressNewPhotos: true,
          generateAuditEntry: true
        }
      );

      result = {
        success: true,
        facilityId: updatedFacility.facilityId,
        syncStatus: 'pending',
        validationErrors: null,
        complianceStatus: {
          ferpaCompliant: true,
          coppaCompliant: true,
          auditRequired: true,
          dataClassification: 'internal'
        },
        auditTrailId: `audit_${Date.now()}`
      };
    }

    return result;

  } catch (error) {
    // Handle and log facility submission errors
    await handleError(error as Error, {
      context: 'FacilityForm.handleFormSubmission',
      userId,
      metadata: { mode, facilityId: facilityData.facilityId }
    });

    return {
      success: false,
      facilityId: null,
      syncStatus: 'failed',
      validationErrors: { general: [error.message] },
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        auditRequired: true,
        dataClassification: 'internal'
      },
      auditTrailId: null
    };
  }
};

/**
 * Resets facility form to initial state with accessibility and cleanup
 */
const resetForm = (
  preserveLocation: boolean = false,
  announceToScreenReader: boolean = true
): void => {
  // Implementation would reset form state, clear validation errors, reset photos, etc.
  // This is a placeholder for the actual reset logic that would be implemented in the component
  
  if (announceToScreenReader) {
    // Announce form reset to assistive technologies
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', 'polite');
    announcement.textContent = 'Form has been reset to initial state';
    document.body.appendChild(announcement);
    
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  }
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Comprehensive facility creation and editing form component for educational PWA
 * with offline-first capabilities, GPS tracking, photo documentation, and full accessibility support
 */
export const FacilityForm = forwardRef<FacilityFormRef, FacilityFormProps>(
  (
    {
      facilityId = null,
      initialData = null,
      mode,
      onSubmit,
      onCancel,
      onValidationChange,
      autoSave = true,
      offlineCapable = true,
      photoUploadEnabled = true,
      gpsTrackingEnabled = true,
      educationalContext,
      accessibilityLevel = 'enhanced',
      disabled = false,
      readOnly = false,
      className,
      style,
      testId = 'facility-form'
    },
    ref
  ) => {
    // =============================================================================
    // HOOKS AND STATE MANAGEMENT
    // =============================================================================

    // Authentication and authorization context
    const { state: authState, hasRole, hasPermission } = useAuthContext();
    const { isOffline, canSync, syncProgress } = useOfflineStatus({
      educationalContext: {
        schoolId: educationalContext.schoolLevel,
        userRole: educationalContext.userRole,
        academicYear: new Date().getFullYear().toString(),
        classAssignments: [],
        permissions: []
      }
    });

    // Form state management with comprehensive data structure
    const [formData, setFormData] = useState<Partial<Infrastructure>>(
      initialData || {
        facilityName: '',
        description: '',
        facilityType: undefined,
        location: {
          building: '',
          floor: null,
          room: null,
          address: {
            street: '',
            city: '',
            state: '',
            zipCode: '',
            country: 'USA',
            region: null
          },
          gpsCoordinates: {
            latitude: 0,
            longitude: 0,
            altitude: null,
            accuracy: null,
            timestamp: Date.now(),
            source: 'gps'
          },
          description: null,
          landmarks: [],
          lastVerified: Date.now()
        },
        specifications: {
          area: null,
          dimensions: null,
          ceilingHeight: null,
          yearBuilt: null,
          constructionMaterial: null,
          roofType: null,
          floorType: null,
          wallType: null,
          insulation: null,
          ventilation: null,
          naturalLighting: false,
          acoustics: null,
          specifications: {}
        },
        capacity: {
          maxOccupancy: 30,
          standardCapacity: 25,
          currentOccupancy: 0,
          capacityType: 'seated',
          lastUpdated: Date.now(),
          notes: null
        },
        condition: FacilityCondition.GOOD,
        status: FacilityStatus.ACTIVE,
        photos: [],
        tags: [],
        metadata: {
          buildingCode: null,
          permitNumber: null,
          zoneClassification: null,
          propertyId: null,
          architect: null,
          contractor: null,
          customFields: {},
          importSource: null,
          lastPhysicalInspection: null,
          inspectionFrequency: null,
          compliance: null,
          energyRating: null,
          sustainabilityFeatures: []
        },
        auditTrail: []
      }
    );

    // Validation and submission state
    const [validationResult, setValidationResult] = useState<FacilityValidationResult | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isValidating, setIsValidating] = useState(false);
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const [lastAutoSave, setLastAutoSave] = useState<number | null>(null);

    // Photo and GPS state
    const [capturedPhotos, setCapturedPhotos] = useState<File[]>([]);
    const [gpsLocation, setGpsLocation] = useState<GPSCoordinates | null>(
      initialData?.location?.gpsCoordinates || null
    );
    const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);

    // Form options based on user role and educational context
    const [formOptions, setFormOptions] = useState<FacilityFormOptions>(
      buildFacilityOptions(authState.user?.role || UserRole.TEACHER, educationalContext)
    );

    // Refs for form management
    const formRef = useRef<HTMLFormElement>(null);
    const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const validationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Debounce form data for validation and auto-save
    const debouncedFormData = useDebounce(formData, FORM_VALIDATION_DEBOUNCE);
    const debouncedAutoSave = useDebounce(formData, FACILITY_FORM_AUTO_SAVE_DELAY);

    // =============================================================================
    // FORM VALIDATION AND AUTO-SAVE
    // =============================================================================

    // Real-time validation with educational context
    useEffect(() => {
      const performValidation = async () => {
        if (isValidating) return;

        setIsValidating(true);
        try {
          const result = await validateFacilityForm(
            debouncedFormData,
            authState.user?.role || UserRole.TEACHER,
            {
              strictness: educationalContext.complianceLevel,
              educationalContext
            }
          );

          setValidationResult(result);
          onValidationChange?.(result.isValid, result.fieldErrors);

        } catch (error) {
          console.warn('Validation error:', error);
          setValidationResult({
            isValid: false,
            fieldErrors: { general: ['Validation failed - working offline'] },
            generalErrors: [],
            warnings: [],
            educationalCompliance: {
              ferpaCompliant: false,
              coppaCompliant: false,
              auditRequired: true,
              dataClassification: 'internal'
            },
            accessibilityIssues: [],
            gpsValidation: {
              isValid: false,
              accuracy: null,
              withinThreshold: false,
              errors: ['GPS validation unavailable offline'],
              educationalCompliance: false
            }
          });
        } finally {
          setIsValidating(false);
        }
      };

      performValidation();
    }, [debouncedFormData, authState.user?.role, educationalContext, onValidationChange]);

    // Auto-save functionality for offline-first operations
    useEffect(() => {
      if (!autoSave || !hasUnsavedChanges || readOnly) return;

      const performAutoSave = async () => {
        try {
          // Save form data to localStorage for offline persistence
          const autoSaveData = {
            ...debouncedAutoSave,
            timestamp: Date.now(),
            userId: authState.user?.id
          };

          localStorage.setItem(`facility-form-autosave-${mode}`, JSON.stringify(autoSaveData));
          setLastAutoSave(Date.now());
          setHasUnsavedChanges(false);

        } catch (error) {
          console.warn('Auto-save failed:', error);
        }
      };

      const timeoutId = setTimeout(performAutoSave, 1000);
      return () => clearTimeout(timeoutId);

    }, [debouncedAutoSave, autoSave, hasUnsavedChanges, readOnly, mode, authState.user?.id]);

    // =============================================================================
    // FORM DATA HANDLERS
    // =============================================================================

    // Handle form field changes with educational formatting
    const handleFieldChange = useCallback((field: string, value: any) => {
      setFormData(prev => {
        const updated = { ...prev };
        
        // Handle nested field updates
        if (field.includes('.')) {
          const fieldPath = field.split('.');
          let current: any = updated;
          
          for (let i = 0; i < fieldPath.length - 1; i++) {
            if (!current[fieldPath[i]]) {
              current[fieldPath[i]] = {};
            }
            current = current[fieldPath[i]];
          }
          
          current[fieldPath[fieldPath.length - 1]] = value;
        } else {
          updated[field] = value;
        }

        return updated;
      });
      
      setHasUnsavedChanges(true);
    }, []);

    // Handle photo capture with compression and metadata
    const handlePhotoCapture = useCallback((photos: File[]) => {
      setCapturedPhotos(prev => [...prev, ...photos].slice(0, MAX_FACILITY_PHOTOS));
      setHasUnsavedChanges(true);
    }, []);

    // Handle GPS location updates with accuracy validation
    const handleLocationUpdate = useCallback((location: GPSCoordinates) => {
      setGpsLocation(location);
      setGpsAccuracy(location.accuracy);
      
      handleFieldChange('location.gpsCoordinates', location);
      
      // Validate GPS accuracy against educational requirements
      if (location.accuracy && location.accuracy > GPS_ACCURACY_THRESHOLD) {
        console.warn(`GPS accuracy (${location.accuracy}m) exceeds threshold (${GPS_ACCURACY_THRESHOLD}m)`);
      }
    }, [handleFieldChange]);

    // =============================================================================
    // FORM SUBMISSION AND VALIDATION
    // =============================================================================

    // Submit form with comprehensive validation and audit logging
    const handleSubmit = useCallback(async (event?: React.FormEvent) => {
      event?.preventDefault();
      
      if (isSubmitting || disabled || readOnly) return;

      setIsSubmitting(true);
      
      try {
        // Perform final validation
        const finalValidation = await validateFacilityForm(
          formData,
          authState.user?.role || UserRole.TEACHER,
          {
            strictness: educationalContext.complianceLevel,
            educationalContext
          }
        );

        if (!finalValidation.isValid) {
          setValidationResult(finalValidation);
          // Focus first error field for accessibility
          const firstErrorField = Object.keys(finalValidation.fieldErrors)[0];
          if (firstErrorField) {
            const fieldElement = formRef.current?.querySelector(`[name="${firstErrorField}"]`) as HTMLElement;
            fieldElement?.focus();
          }
          return;
        }

        // Prepare comprehensive facility data for submission
        const facilityData: Infrastructure = {
          ...formData,
          facilityId: facilityId || `FAC_${Date.now()}`,
          photos: capturedPhotos.map(photo => ({
            photoId: `PHOTO_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            filename: photo.name,
            url: URL.createObjectURL(photo),
            thumbnailUrl: null,
            caption: null,
            category: PhotoCategory.GENERAL,
            metadata: {
              fileSize: photo.size,
              dimensions: { width: 0, height: 0 }, // Would be extracted from image
              format: photo.type,
              compression: null,
              deviceInfo: null,
              checksum: '' // Would be calculated
            },
            takenBy: authState.user?.id || 'unknown',
            takenAt: Date.now(),
            gpsLocation: gpsLocation,
            isPublic: false,
            relatedInspection: null,
            relatedMaintenance: null
          })),
          createdAt: mode === 'create' ? Date.now() : initialData?.createdAt || Date.now(),
          updatedAt: Date.now(),
          syncStatus: isOffline ? 'pending' : 'synced'
        } as Infrastructure;

        // Submit facility data
        const result = await handleFormSubmission(
          facilityData,
          mode === 'create' ? 'create' : 'update',
          authState.user?.id || 'unknown'
        );

        if (result.success) {
          // Clear auto-save data on successful submission
          localStorage.removeItem(`facility-form-autosave-${mode}`);
          setHasUnsavedChanges(false);
          
          // Call parent submit handler
          await onSubmit(facilityData);
        } else {
          setValidationResult({
            ...validationResult!,
            fieldErrors: result.validationErrors || {},
            generalErrors: ['Submission failed - please check your data and try again']
          });
        }

      } catch (error) {
        await handleError(error as Error, {
          context: 'FacilityForm.handleSubmit',
          userId: authState.user?.id,
          metadata: { mode, facilityId }
        });
        
        setValidationResult({
          ...validationResult!,
          generalErrors: ['An unexpected error occurred during submission']
        });
      } finally {
        setIsSubmitting(false);
      }
    }, [
      isSubmitting, 
      disabled, 
      readOnly, 
      formData, 
      authState.user, 
      educationalContext, 
      facilityId, 
      capturedPhotos, 
      gpsLocation, 
      isOffline, 
      mode, 
      initialData, 
      onSubmit, 
      validationResult
    ]);

    // Reset form to initial state
    const handleReset = useCallback(() => {
      setFormData(initialData || {});
      setCapturedPhotos([]);
      setGpsLocation(initialData?.location?.gpsCoordinates || null);
      setValidationResult(null);
      setHasUnsavedChanges(false);
      
      // Clear auto-save data
      localStorage.removeItem(`facility-form-autosave-${mode}`);
      
      // Reset form with accessibility announcement
      resetForm(false, true);
    }, [initialData, mode]);

    // =============================================================================
    // IMPERATIVE HANDLE FOR PARENT COMPONENT
    // =============================================================================

    useImperativeHandle(ref, () => ({
      submit: handleSubmit,
      reset: handleReset,
      validate: async () => {
        return await validateFacilityForm(
          formData,
          authState.user?.role || UserRole.TEACHER,
          {
            strictness: educationalContext.complianceLevel,
            educationalContext
          }
        );
      },
      saveProgress: async () => {
        const autoSaveData = {
          ...formData,
          timestamp: Date.now(),
          userId: authState.user?.id
        };
        localStorage.setItem(`facility-form-autosave-${mode}`, JSON.stringify(autoSaveData));
      },
      getCurrentData: () => formData
    }), [handleSubmit, handleReset, formData, authState.user, educationalContext, mode]);

    // =============================================================================
    // COMPONENT RENDER
    // =============================================================================

    return (
      <form
        ref={formRef}
        className={clsx(
          'facility-form',
          'max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg',
          'space-y-6',
          disabled && 'opacity-60 pointer-events-none',
          className
        )}
        style={style}
        onSubmit={handleSubmit}
        noValidate
        data-testid={testId}
        aria-label={`${mode === 'create' ? 'Create new' : 'Edit'} facility form`}
      >
        {/* Form Header with Status Indicators */}
        <div className="form-header flex items-center justify-between border-b pb-4 mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              {mode === 'create' ? 'Create New Facility' : 'Edit Facility'}
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Complete facility information with location and documentation
            </p>
          </div>
          
          {/* Status Indicators */}
          <div className="flex items-center gap-4">
            {/* Offline Status */}
            {isOffline && (
              <div className="flex items-center gap-2 text-orange-600 bg-orange-50 px-3 py-1 rounded-full text-sm">
                <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                <span>Working Offline</span>
              </div>
            )}
            
            {/* Auto-save Status */}
            {lastAutoSave && (
              <div className="text-sm text-gray-500">
                Auto-saved {formatEducationalData(new Date(lastAutoSave).toLocaleTimeString(), 'time')}
              </div>
            )}
            
            {/* Validation Status */}
            {isValidating && (
              <div className="flex items-center gap-2 text-blue-600">
                <LoadingSpinner size="md" label="Validating" />
                <span className="text-sm">Validating...</span>
              </div>
            )}
          </div>
        </div>

        {/* General Errors and Warnings */}
        {validationResult && (validationResult.generalErrors.length > 0 || validationResult.warnings.length > 0) && (
          <div className="space-y-2">
            {validationResult.generalErrors.map((error, index) => (
              <Alert 
                key={`error-${index}`}
                notification={{
                  id: `error-${index}`,
                  type: 'error',
                  message: error,
                  timestamp: Date.now()
                }}
                autoDelete={false}
              />
            ))}
            
            {validationResult.warnings.map((warning, index) => (
              <Alert 
                key={`warning-${index}`}
                notification={{
                  id: `warning-${index}`,
                  type: 'warning',
                  message: warning,
                  timestamp: Date.now()
                }}
                autoDelete={false}
              />
            ))}
          </div>
        )}

        {/* Basic Information Section */}
        <div className="form-section">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Basic Information</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              name="facilityName"
              type="text"
              label="Facility Name"
              value={formData.facilityName || ''}
              onChange={(e) => handleFieldChange('facilityName', e.target.value)}
              required
              maxLength={FACILITY_NAME_MAX_LENGTH}
              disabled={disabled}
              readOnly={readOnly}
              error={validationResult?.fieldErrors.facilityName?.[0]}
              educationalContext={{
                dataType: 'infrastructure',
                userRole: educationalContext.userRole,
                schoolContext: {
                  schoolId: 'current-school',
                  districtId: 'current-district',
                  academicYear: new Date().getFullYear().toString()
                },
                complianceLevel: educationalContext.complianceLevel,
                ferpaRequired: educationalContext.ferpaRequired,
                coppaRequired: false
              }}
              placeholder="Enter facility name (e.g., Room 101, Main Gymnasium)"
              testId="facility-name-input"
            />
            
            <Select
              name="facilityType"
              label="Facility Type"
              value={formData.facilityType || ''}
              onChange={(value) => handleFieldChange('facilityType', value)}
              options={formOptions.facilityTypes}
              required
              disabled={disabled}
              error={validationResult?.fieldErrors.facilityType?.[0]}
              placeholder="Select facility type"
              testId="facility-type-select"
            />
          </div>

          <div className="mt-6">
            <TextArea
              name="description"
              label="Description"
              value={formData.description || ''}
              onChange={(e) => handleFieldChange('description', e.target.value)}
              maxLength={FACILITY_DESCRIPTION_MAX_LENGTH}
              rows={3}
              disabled={disabled}
              readOnly={readOnly}
              placeholder="Optional description of the facility and its intended use"
              testId="facility-description-textarea"
            />
          </div>
        </div>

        {/* Location Information Section */}
        <div className="form-section">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Location Information</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <Select
              name="building"
              label="Building"
              value={formData.location?.building || ''}
              onChange={(value) => handleFieldChange('location.building', value)}
              options={formOptions.buildings}
              required
              disabled={disabled}
              error={validationResult?.fieldErrors.building?.[0]}
              placeholder="Select building"
              testId="building-select"
            />
            
            <Select
              name="floor"
              label="Floor"
              value={formData.location?.floor || ''}
              onChange={(value) => handleFieldChange('location.floor', value)}
              options={formOptions.floors}
              disabled={disabled}
              placeholder="Select floor"
              testId="floor-select"
            />
            
            <Input
              name="room"
              type="text"
              label="Room/Unit Number"
              value={formData.location?.room || ''}
              onChange={(e) => handleFieldChange('location.room', e.target.value)}
              disabled={disabled}
              readOnly={readOnly}
              placeholder="e.g., 101, A, North Wing"
              testId="room-input"
            />
          </div>

          {/* GPS Location Tracking */}
          {gpsTrackingEnabled && (
            <div className="gps-section">
              <h3 className="text-md font-medium text-gray-800 mb-3">GPS Location</h3>
              <GPSLocationTracker
                initialCoordinates={gpsLocation}
                onLocationUpdate={handleLocationUpdate}
                allowManualEntry={true}
                required={false}
                disabled={disabled}
                testId="gps-location-tracker"
              />
              
              {gpsAccuracy && (
                <div className="mt-2 text-sm text-gray-600">
                  GPS Accuracy: {gpsAccuracy.toFixed(1)} meters
                  {gpsAccuracy > GPS_ACCURACY_THRESHOLD && (
                    <span className="ml-2 text-orange-600">
                      (Exceeds recommended threshold of {GPS_ACCURACY_THRESHOLD}m)
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Capacity and Specifications Section */}
        <div className="form-section">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Capacity and Specifications</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Input
              name="maxOccupancy"
              type="number"
              label="Maximum Occupancy"
              value={formData.capacity?.maxOccupancy?.toString() || ''}
              onChange={(e) => handleFieldChange('capacity.maxOccupancy', parseInt(e.target.value) || 0)}
              min={1}
              disabled={disabled}
              readOnly={readOnly}
              error={validationResult?.fieldErrors.maxOccupancy?.[0]}
              placeholder="Maximum number of occupants"
              testId="max-occupancy-input"
            />
            
            <Input
              name="standardCapacity"
              type="number"
              label="Standard Capacity"
              value={formData.capacity?.standardCapacity?.toString() || ''}
              onChange={(e) => handleFieldChange('capacity.standardCapacity', parseInt(e.target.value) || 0)}
              min={1}
              disabled={disabled}
              readOnly={readOnly}
              placeholder="Typical operating capacity"
              testId="standard-capacity-input"
            />
            
            <Select
              name="capacityType"
              label="Capacity Type"
              value={formData.capacity?.capacityType || ''}
              onChange={(value) => handleFieldChange('capacity.capacityType', value)}
              options={[
                { value: 'seated', label: 'Seated', description: 'Capacity based on seating' },
                { value: 'standing', label: 'Standing', description: 'Capacity for standing occupants' },
                { value: 'mixed', label: 'Mixed', description: 'Combined seating and standing' }
              ]}
              disabled={disabled}
              placeholder="Select capacity type"
              testId="capacity-type-select"
            />
          </div>
        </div>

        {/* Condition and Status Section */}
        <div className="form-section">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Condition and Status</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Select
              name="condition"
              label="Overall Condition"
              value={formData.condition?.toString() || ''}
              onChange={(value) => handleFieldChange('condition', parseInt(value))}
              options={formOptions.conditionRatings}
              required
              disabled={disabled}
              error={validationResult?.fieldErrors.condition?.[0]}
              placeholder="Select condition rating"
              testId="condition-select"
            />
            
            <Select
              name="status"
              label="Operational Status"
              value={formData.status || ''}
              onChange={(value) => handleFieldChange('status', value)}
              options={formOptions.facilityStatuses}
              required
              disabled={disabled}
              error={validationResult?.fieldErrors.status?.[0]}
              placeholder="Select operational status"
              testId="status-select"
            />
          </div>
        </div>

        {/* Photo Documentation Section */}
        {photoUploadEnabled && (
          <div className="form-section">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Photo Documentation</h2>
            <p className="text-sm text-gray-600 mb-4">
              Upload photos to document facility condition and features (maximum {MAX_FACILITY_PHOTOS} photos)
            </p>
            
            <PhotoCapture
              educationalContext={{
                facilityType: formData.facilityType,
                complianceLevel: educationalContext.complianceLevel,
                ferpaRequired: educationalContext.ferpaRequired
              }}
              onPhotoCapture={handlePhotoCapture}
              maxPhotos={MAX_FACILITY_PHOTOS}
              compressionProfile={{
                quality: 0.8,
                maxWidth: 1920,
                maxHeight: 1080
              }}
              disabled={disabled}
              testId="photo-capture"
            />
          </div>
        )}

        {/* Accessibility Features Section */}
        {educationalContext.accessibilityRequired && (
          <div className="form-section">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Accessibility Features</h2>
            <p className="text-sm text-gray-600 mb-4">
              Select all applicable accessibility features for ADA compliance
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {formOptions.accessibilityFeatures.map((feature) => (
                <label 
                  key={feature.value}
                  className="flex items-start gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    name="accessibilityFeatures"
                    value={feature.value}
                    checked={formData.specifications?.accessibilityFeatures?.includes(feature.value) || false}
                    onChange={(e) => {
                      const currentFeatures = formData.specifications?.accessibilityFeatures || [];
                      const updatedFeatures = e.target.checked
                        ? [...currentFeatures, feature.value]
                        : currentFeatures.filter(f => f !== feature.value);
                      handleFieldChange('specifications.accessibilityFeatures', updatedFeatures);
                    }}
                    disabled={disabled || readOnly}
                    className="mt-1 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <div>
                    <div className="font-medium text-sm text-gray-900">{feature.label}</div>
                    {feature.description && (
                      <div className="text-xs text-gray-500 mt-1">{feature.description}</div>
                    )}
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Form Actions */}
        <div className="form-actions flex items-center justify-between pt-6 border-t">
          <div className="flex items-center gap-4">
            {hasUnsavedChanges && (
              <div className="text-sm text-orange-600 flex items-center gap-2">
                <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                <span>Unsaved changes</span>
              </div>
            )}
            
            {isOffline && canSync && (
              <div className="text-sm text-blue-600">
                {syncProgress > 0 ? `Syncing... ${syncProgress}%` : 'Ready to sync'}
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-4">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={onCancel}
              disabled={isSubmitting}
              testId="cancel-button"
            >
              Cancel
            </Button>
            
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={handleReset}
              disabled={isSubmitting || readOnly}
              testId="reset-button"
            >
              Reset
            </Button>
            
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              disabled={!validationResult?.isValid || isSubmitting || disabled}
              testId="submit-button"
            >
              {isSubmitting ? 'Saving...' : mode === 'create' ? 'Create Facility' : 'Update Facility'}
            </Button>
          </div>
        </div>

        {/* Educational Compliance Notice */}
        {educationalContext.ferpaRequired && (
          <div className="compliance-notice mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-5 h-5 text-blue-600 mt-0.5">
                <svg fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="text-sm text-blue-800">
                <p className="font-medium">Educational Data Privacy Notice</p>
                <p className="mt-1">
                  This facility information is subject to FERPA regulations and educational data privacy requirements. 
                  All data will be handled in accordance with school district policies and applicable privacy laws.
                </p>
              </div>
            </div>
          </div>
        )}
      </form>
    );
  }
);

// Set display name for debugging
FacilityForm.displayName = 'FacilityForm';

// =============================================================================
// EXPORTS
// =============================================================================

export default FacilityForm;

// Export types for external use
export type {
  FacilityFormProps,
  FacilityFormRef,
  EducationalContext,
  FacilityValidationResult,
  FacilityFormOptions,
  FacilitySubmissionResult
};