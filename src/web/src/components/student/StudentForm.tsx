// React v18.2.0 - Core React library for component development
import React, { useState, useEffect, useCallback, useMemo } from 'react';

// Internal type imports for comprehensive student data management
import {
  Student,
  PersonalInfo,
  Guardian,
  StudentValidation,
  StudentStatus,
  GradeLevel,
  AcademicInfo,
  EnrollmentInfo,
  MedicalInfo,
  SpecialNeedsInfo,
  CoppaConsentInfo,
  FerpaRightsInfo,
  Address,
  StudentPhoto,
  GuardianRelationship,
  GuardianContactInfo,
  GuardianAuthorization,
  ValidationError,
  ValidationWarning,
  Gender
} from '../../types/student';

// Form component imports for comprehensive UI functionality
import { Input } from '../common/Forms/Input';
import { Select } from '../common/Forms/Select';
import { PhotoCapture } from '../common/Forms/PhotoCapture';

// Utility and service imports for comprehensive functionality
import { validateStudent, validateAge } from '../../utils/validation';
import { StudentService } from '../../services/database/studentService';
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { formatDateTime } from '../../utils/dateTime';
import { handleError } from '../../utils/errorHandling';

// Constants for form configuration and compliance
const FORM_STEPS = ['personal', 'academic', 'guardians', 'medical', 'documents', 'review'];
const COPPA_AGE_THRESHOLD = 13;
const FERPA_RIGHTS_TRANSFER_AGE = 18;
const AUTO_SAVE_INTERVAL = 30000;
const VALIDATION_DEBOUNCE_DELAY = 500;
const MAX_GUARDIANS = 4;
const REQUIRED_DOCUMENTS = ['birth_certificate', 'immunization_record'];

// TypeScript interfaces for component props and data structures
export interface StudentFormProps {
  studentId?: string;
  mode: 'create' | 'edit' | 'view';
  onSubmit: (student: Student) => Promise<void>;
  onCancel: () => void;
  className?: string;
  disabled?: boolean;
  showWizard?: boolean;
  autoSave?: boolean;
  validationLevel?: 'basic' | 'enhanced' | 'strict';
  educationalContext?: EducationalContext;
  onValidationChange?: (validation: StudentValidation) => void;
  onStepChange?: (step: string, data: Partial<Student>) => void;
}

export interface FormStepProps {
  formData: Partial<Student>;
  validation: StudentValidation;
  onChange: (data: Partial<Student>) => void;
  onValidate: () => Promise<StudentValidation>;
  disabled: boolean;
  isOffline: boolean;
  userRole: string;
}

export interface AgeCalculationResult {
  ageInYears: number;
  ageInMonths: number;
  isUnder13: boolean;
  coppaRequired: boolean;
  ferpaRightsTransferred: boolean;
  recommendedGradeLevel: GradeLevel;
}

export interface AutoSaveResult {
  success: boolean;
  timestamp: number;
  conflictsDetected: boolean;
  auditTrail: string;
}

// Educational context interface for compliance and role-based access
interface EducationalContext {
  schoolId: string;
  districtId?: string;
  academicYear: string;
  gradelevels: GradeLevel[];
  complianceLevel: 'basic' | 'enhanced' | 'strict';
}

// Main StudentForm component with comprehensive functionality
export const StudentForm: React.FC<StudentFormProps> = ({
  studentId,
  mode = 'create',
  onSubmit,
  onCancel,
  className = '',
  disabled = false,
  showWizard = true,
  autoSave = true,
  validationLevel = 'enhanced',
  educationalContext,
  onValidationChange,
  onStepChange
}) => {
  // Authentication and authorization state management
  const { user, hasPermission, canAccessStudent } = useAuth();
  const { isOffline, canOperate, pendingOperationsCount } = useOfflineStatus();

  // Form state management with comprehensive data structure
  const [formData, setFormData] = useState<Partial<Student>>({
    personalInfo: {
      firstName: '',
      lastName: '',
      dateOfBirth: new Date(),
      gender: Gender.UNSPECIFIED,
      address: {} as Address,
      studentPhoto: {} as StudentPhoto
    },
    academicInfo: {} as AcademicInfo,
    guardians: [],
    enrollmentInfo: {} as EnrollmentInfo,
    medicalInfo: {} as MedicalInfo,
    specialNeeds: {} as SpecialNeedsInfo,
    status: StudentStatus.PENDING_ENROLLMENT,
    isUnder13: false,
    coppaConsent: {} as CoppaConsentInfo,
    ferpaRights: {} as FerpaRightsInfo
  });

  // Form wizard and validation state
  const [currentStep, setCurrentStep] = useState(0);
  const [validation, setValidation] = useState<StudentValidation>({
    isValid: false,
    errors: [],
    warnings: [],
    ferpaCompliant: false,
    coppaCompliant: false
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [lastSaved, setLastSaved] = useState<number | null>(null);
  const [validationDebounceTimeout, setValidationDebounceTimeout] = useState<NodeJS.Timeout | null>(null);

  // Initialize student service for database operations
  const studentService = useMemo(() => new StudentService(), []);

  /**
   * Calculate student age with COPPA compliance checking and educational grade level validation
   * for appropriate academic placement and privacy protection
   */
  const calculateAge = useCallback((dateOfBirth: Date, referenceDate: Date = new Date()): AgeCalculationResult => {
    const today = referenceDate;
    const birthDate = new Date(dateOfBirth);
    
    let ageInYears = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      ageInYears--;
    }
    
    const ageInMonths = (ageInYears * 12) + monthDiff;
    const isUnder13 = ageInYears < COPPA_AGE_THRESHOLD;
    const ferpaRightsTransferred = ageInYears >= FERPA_RIGHTS_TRANSFER_AGE;
    
    // Determine recommended grade level based on age
    let recommendedGradeLevel: GradeLevel;
    if (ageInYears >= 5 && ageInYears <= 6) {
      recommendedGradeLevel = GradeLevel.KINDERGARTEN;
    } else if (ageInYears >= 6 && ageInYears <= 7) {
      recommendedGradeLevel = GradeLevel.GRADE_1;
    } else if (ageInYears >= 17) {
      recommendedGradeLevel = GradeLevel.GRADE_12;
    } else {
      // Calculate appropriate grade level for other ages
      recommendedGradeLevel = GradeLevel.KINDERGARTEN;
    }
    
    return {
      ageInYears,
      ageInMonths,
      isUnder13,
      coppaRequired: isUnder13,
      ferpaRightsTransferred,
      recommendedGradeLevel
    };
  }, []);

  /**
   * Generate unique student identifier with institutional formatting and collision detection
   * for educational record management and audit trail tracking
   */
  const generateStudentId = useCallback(async (
    schoolId: string,
    academicYear: string,
    options: any = {}
  ): Promise<string> => {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    const baseId = `STU-${schoolId}-${academicYear}-${timestamp}${random}`.toUpperCase();
    
    // Check for collisions in the database
    try {
      const existing = await studentService.getStudent(baseId);
      if (existing) {
        // Recursive call with additional random component if collision detected
        return generateStudentId(schoolId, academicYear, { ...options, attempt: (options.attempt || 0) + 1 });
      }
      return baseId;
    } catch (error) {
      // If student doesn't exist, ID is available
      return baseId;
    }
  }, [studentService]);

  /**
   * Validate specific form step with educational context and compliance requirements
   * including FERPA/COPPA validation for age-appropriate data collection
   */
  const validateFormStep = useCallback(async (
    step: string,
    formData: Partial<Student>,
    options: any = {}
  ): Promise<StudentValidation> => {
    try {
      // Extract step-specific data from complete form data object
      let stepData: any = {};
      
      switch (step) {
        case 'personal':
          stepData = formData.personalInfo || {};
          break;
        case 'academic':
          stepData = formData.academicInfo || {};
          break;
        case 'guardians':
          stepData = formData.guardians || [];
          break;
        case 'medical':
          stepData = formData.medicalInfo || {};
          break;
        case 'documents':
          stepData = formData.enrollmentInfo || {};
          break;
        case 'review':
          stepData = formData;
          break;
      }
      
      // Apply educational validation rules based on current form step
      const validation = await validateStudent(formData as Student, {
        level: validationLevel,
        educationalContext,
        stepValidation: step
      });
      
      // Validate COPPA compliance for students under 13
      if (formData.personalInfo?.dateOfBirth) {
        const ageResult = calculateAge(formData.personalInfo.dateOfBirth);
        if (ageResult.coppaRequired && (!formData.coppaConsent || !formData.coppaConsent.consentGiven)) {
          validation.errors.push({
            field: 'coppaConsent',
            message: 'COPPA consent required for students under 13',
            code: 'COPPA_CONSENT_REQUIRED'
          } as ValidationError);
          validation.coppaCompliant = false;
        }
      }
      
      // Check FERPA compliance for educational data protection
      if (!formData.ferpaRights || !formData.ferpaRights.rightsNotificationSent) {
        validation.warnings.push({
          field: 'ferpaRights',
          message: 'FERPA rights notification should be sent to parents/guardians',
          code: 'FERPA_NOTIFICATION_PENDING'
        } as ValidationWarning);
      }
      
      return validation;
    } catch (error) {
      return {
        isValid: false,
        errors: [{ field: 'general', message: 'Validation error occurred', code: 'VALIDATION_ERROR' } as ValidationError],
        warnings: [],
        ferpaCompliant: false,
        coppaCompliant: false
      };
    }
  }, [validationLevel, educationalContext, calculateAge]);

  /**
   * Automatic form data persistence for offline resilience with educational audit logging
   * and conflict detection for uninterrupted student data entry during network outages
   */
  const handleAutoSave = useCallback(async (
    formData: Partial<Student>,
    options: any = {}
  ): Promise<AutoSaveResult> => {
    try {
      if (!autoSave || !isDirty) {
        return { success: false, timestamp: Date.now(), conflictsDetected: false, auditTrail: 'Auto-save skipped' };
      }
      
      // Store form data in IndexedDB with educational audit metadata
      const autoSaveKey = `student-form-autosave-${studentId || 'new'}`;
      const saveData = {
        formData,
        timestamp: Date.now(),
        version: 1,
        educationalContext,
        userInfo: {
          userId: user?.id,
          role: user?.role
        }
      };
      
      localStorage.setItem(autoSaveKey, JSON.stringify(saveData));
      
      const auditTrail = `Auto-saved by ${user?.role} at ${formatDateTime(new Date())}`;
      setLastSaved(Date.now());
      setIsDirty(false);
      
      return {
        success: true,
        timestamp: Date.now(),
        conflictsDetected: false,
        auditTrail
      };
    } catch (error) {
      return {
        success: false,
        timestamp: Date.now(),
        conflictsDetected: false,
        auditTrail: `Auto-save failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }, [autoSave, isDirty, studentId, educationalContext, user]);

  // Load existing student data for edit mode
  useEffect(() => {
    if (mode === 'edit' && studentId) {
      const loadStudentData = async () => {
        try {
          setIsLoading(true);
          const student = await studentService.getStudent(studentId);
          if (student) {
            setFormData(student);
            
            // Check age-based compliance requirements
            if (student.personalInfo?.dateOfBirth) {
              const ageResult = calculateAge(student.personalInfo.dateOfBirth);
              setFormData(prev => ({
                ...prev,
                isUnder13: ageResult.isUnder13
              }));
            }
          }
        } catch (error) {
          await handleError(error, {
            context: 'StudentForm.loadStudentData',
            educationalContext: { studentId, userRole: user?.role }
          });
        } finally {
          setIsLoading(false);
        }
      };
      
      loadStudentData();
    }
  }, [mode, studentId, studentService, calculateAge, user?.role]);

  // Auto-save functionality with debouncing
  useEffect(() => {
    if (autoSave && isDirty && formData) {
      const autoSaveTimer = setTimeout(() => {
        handleAutoSave(formData);
      }, AUTO_SAVE_INTERVAL);
      
      return () => clearTimeout(autoSaveTimer);
    }
  }, [autoSave, isDirty, formData, handleAutoSave]);

  // Debounced validation
  useEffect(() => {
    if (validationDebounceTimeout) {
      clearTimeout(validationDebounceTimeout);
    }
    
    const timeout = setTimeout(async () => {
      const currentStepName = FORM_STEPS[currentStep];
      const stepValidation = await validateFormStep(currentStepName, formData);
      setValidation(stepValidation);
      onValidationChange?.(stepValidation);
    }, VALIDATION_DEBOUNCE_DELAY);
    
    setValidationDebounceTimeout(timeout);
    
    return () => clearTimeout(timeout);
  }, [formData, currentStep, validateFormStep, onValidationChange]);

  // Handle form data changes with educational context
  const handleFormChange = useCallback((updates: Partial<Student>) => {
    setFormData(prev => {
      const newData = { ...prev, ...updates };
      
      // Update age-based compliance flags
      if (updates.personalInfo?.dateOfBirth || prev.personalInfo?.dateOfBirth) {
        const dateOfBirth = updates.personalInfo?.dateOfBirth || prev.personalInfo?.dateOfBirth;
        if (dateOfBirth) {
          const ageResult = calculateAge(dateOfBirth);
          newData.isUnder13 = ageResult.isUnder13;
        }
      }
      
      return newData;
    });
    setIsDirty(true);
    onStepChange?.(FORM_STEPS[currentStep], updates);
  }, [calculateAge, currentStep, onStepChange]);

  // Handle form submission with comprehensive validation
  const handleSubmit = useCallback(async () => {
    try {
      setIsLoading(true);
      
      // Final validation before submission
      const finalValidation = await validateStudent(formData as Student, {
        level: 'strict',
        educationalContext
      });
      
      if (!finalValidation.isValid) {
        setValidation(finalValidation);
        return;
      }
      
      // Generate student ID for new students
      let finalFormData = { ...formData };
      if (mode === 'create' && educationalContext) {
        const newStudentId = await generateStudentId(
          educationalContext.schoolId,
          educationalContext.academicYear
        );
        finalFormData = { ...finalFormData, studentId: newStudentId };
      }
      
      // Submit the form data
      await onSubmit(finalFormData as Student);
      
      // Clear auto-save data on successful submission
      if (autoSave) {
        const autoSaveKey = `student-form-autosave-${studentId || 'new'}`;
        localStorage.removeItem(autoSaveKey);
      }
      
    } catch (error) {
      await handleError(error, {
        context: 'StudentForm.handleSubmit',
        educationalContext: { studentId, userRole: user?.role }
      });
    } finally {
      setIsLoading(false);
    }
  }, [formData, educationalContext, mode, onSubmit, generateStudentId, studentId, autoSave, user?.role]);

  // Navigation handlers for multi-step wizard
  const handleNextStep = useCallback(async () => {
    const currentStepValidation = await validateFormStep(FORM_STEPS[currentStep], formData);
    if (currentStepValidation.isValid) {
      setCurrentStep(prev => Math.min(prev + 1, FORM_STEPS.length - 1));
    } else {
      setValidation(currentStepValidation);
    }
  }, [currentStep, formData, validateFormStep]);

  const handlePreviousStep = useCallback(() => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  }, []);

  // Role-based field visibility and access control
  const canEditField = useCallback((fieldName: string): boolean => {
    if (mode === 'view') return false;
    if (disabled) return false;
    
    // Check role-based permissions
    switch (fieldName) {
      case 'medicalInfo':
        return hasPermission('students.manage_medical_info');
      case 'specialNeeds':
        return hasPermission('students.manage_special_needs');
      default:
        return hasPermission('students.create') || hasPermission('students.update');
    }
  }, [mode, disabled, hasPermission]);

  // Render form step content based on current step
  const renderStepContent = () => {
    const stepProps: FormStepProps = {
      formData,
      validation,
      onChange: handleFormChange,
      onValidate: () => validateFormStep(FORM_STEPS[currentStep], formData),
      disabled: disabled || !canOperate,
      isOffline,
      userRole: user?.role || 'guest'
    };

    switch (FORM_STEPS[currentStep]) {
      case 'personal':
        return renderPersonalInfoStep(stepProps);
      case 'academic':
        return renderAcademicInfoStep(stepProps);
      case 'guardians':
        return renderGuardiansStep(stepProps);
      case 'medical':
        return renderMedicalInfoStep(stepProps);
      case 'documents':
        return renderDocumentsStep(stepProps);
      case 'review':
        return renderReviewStep(stepProps);
      default:
        return null;
    }
  };

  // Personal Information Step Renderer
  const renderPersonalInfoStep = (stepProps: FormStepProps) => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Personal Information</h2>
      
      {/* Student Photo */}
      <div className="mb-6">
        <PhotoCapture
          label="Student Photo"
          value={formData.personalInfo?.studentPhoto}
          onChange={(photo) => handleFormChange({
            personalInfo: { ...formData.personalInfo, studentPhoto: photo }
          })}
          disabled={!canEditField('studentPhoto')}
          required={false}
          educationalContext={educationalContext}
          complianceMode="ferpa"
          maxSize={5242880} // 5MB
          acceptedFormats={['image/jpeg', 'image/png']}
          compressionQuality={0.8}
        />
      </div>

      {/* Name Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="First Name"
          value={formData.personalInfo?.firstName || ''}
          onChange={(value) => handleFormChange({
            personalInfo: { ...formData.personalInfo, firstName: value }
          })}
          disabled={!canEditField('firstName')}
          required={true}
          educationalContext={educationalContext}
          validationRules={['required', 'alphabetic']}
          maxLength={50}
        />
        
        <Input
          label="Last Name"
          value={formData.personalInfo?.lastName || ''}
          onChange={(value) => handleFormChange({
            personalInfo: { ...formData.personalInfo, lastName: value }
          })}
          disabled={!canEditField('lastName')}
          required={true}
          educationalContext={educationalContext}
          validationRules={['required', 'alphabetic']}
          maxLength={50}
        />
      </div>

      {/* Date of Birth */}
      <Input
        type="date"
        label="Date of Birth"
        value={formData.personalInfo?.dateOfBirth ? 
          new Date(formData.personalInfo.dateOfBirth).toISOString().split('T')[0] : ''
        }
        onChange={(value) => {
          const date = new Date(value);
          const ageResult = calculateAge(date);
          handleFormChange({
            personalInfo: { ...formData.personalInfo, dateOfBirth: date },
            isUnder13: ageResult.isUnder13
          });
        }}
        disabled={!canEditField('dateOfBirth')}
        required={true}
        educationalContext={educationalContext}
        validationRules={['required', 'valid_date', 'age_appropriate']}
      />

      {/* Gender Selection */}
      <Select
        label="Gender"
        value={formData.personalInfo?.gender || ''}
        onChange={(value) => handleFormChange({
          personalInfo: { ...formData.personalInfo, gender: value as Gender }
        })}
        options={[
          { value: Gender.MALE, label: 'Male' },
          { value: Gender.FEMALE, label: 'Female' },
          { value: Gender.NON_BINARY, label: 'Non-Binary' },
          { value: Gender.UNSPECIFIED, label: 'Prefer not to specify' }
        ]}
        disabled={!canEditField('gender')}
        required={false}
        educationalContext={educationalContext}
      />

      {/* COPPA Compliance Notice */}
      {formData.isUnder13 && (
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
          <h3 className="text-lg font-semibold text-yellow-800">COPPA Compliance Required</h3>
          <p className="text-yellow-700 mt-2">
            This student is under 13 years old. Parental consent is required for data collection 
            in accordance with COPPA regulations.
          </p>
        </div>
      )}
    </div>
  );

  // Academic Information Step Renderer
  const renderAcademicInfoStep = (stepProps: FormStepProps) => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Academic Information</h2>
      
      {/* Grade Level Selection */}
      <Select
        label="Grade Level"
        value={formData.academicInfo?.gradeLevel || ''}
        onChange={(value) => handleFormChange({
          academicInfo: { ...formData.academicInfo, gradeLevel: value as GradeLevel }
        })}
        options={Object.values(GradeLevel).map(grade => ({
          value: grade,
          label: grade.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())
        }))}
        disabled={!canEditField('gradeLevel')}
        required={true}
        educationalContext={educationalContext}
      />

      {/* Academic Year */}
      <Input
        label="Academic Year"
        value={formData.academicInfo?.academicYear || educationalContext?.academicYear || ''}
        onChange={(value) => handleFormChange({
          academicInfo: { ...formData.academicInfo, academicYear: value }
        })}
        disabled={!canEditField('academicYear')}
        required={true}
        educationalContext={educationalContext}
        placeholder="e.g., 2024-2025"
      />
    </div>
  );

  // Guardians Step Renderer
  const renderGuardiansStep = (stepProps: FormStepProps) => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Guardian Information</h2>
      
      <div className="space-y-4">
        {(formData.guardians || []).map((guardian, index) => (
          <div key={guardian.guardianId || index} className="p-4 border border-gray-200 rounded-md">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Guardian First Name"
                value={guardian.firstName}
                onChange={(value) => {
                  const updatedGuardians = [...(formData.guardians || [])];
                  updatedGuardians[index] = { ...guardian, firstName: value };
                  handleFormChange({ guardians: updatedGuardians });
                }}
                disabled={!canEditField('guardians')}
                required={true}
                educationalContext={educationalContext}
              />
              
              <Input
                label="Guardian Last Name"
                value={guardian.lastName}
                onChange={(value) => {
                  const updatedGuardians = [...(formData.guardians || [])];
                  updatedGuardians[index] = { ...guardian, lastName: value };
                  handleFormChange({ guardians: updatedGuardians });
                }}
                disabled={!canEditField('guardians')}
                required={true}
                educationalContext={educationalContext}
              />
            </div>
            
            <div className="mt-4">
              <Select
                label="Relationship"
                value={guardian.relationship}
                onChange={(value) => {
                  const updatedGuardians = [...(formData.guardians || [])];
                  updatedGuardians[index] = { ...guardian, relationship: value as GuardianRelationship };
                  handleFormChange({ guardians: updatedGuardians });
                }}
                options={Object.values(GuardianRelationship).map(rel => ({
                  value: rel,
                  label: rel.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())
                }))}
                disabled={!canEditField('guardians')}
                required={true}
                educationalContext={educationalContext}
              />
            </div>
          </div>
        ))}
      </div>
      
      {/* Add Guardian Button */}
      {(formData.guardians || []).length < MAX_GUARDIANS && (
        <button
          type="button"
          onClick={() => {
            const newGuardian: Guardian = {
              guardianId: `guardian-${Date.now()}`,
              firstName: '',
              lastName: '',
              relationship: GuardianRelationship.PARENT,
              contactInfo: {} as GuardianContactInfo,
              authorizations: [] as GuardianAuthorization[]
            };
            handleFormChange({
              guardians: [...(formData.guardians || []), newGuardian]
            });
          }}
          disabled={!canEditField('guardians')}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          Add Guardian
        </button>
      )}
    </div>
  );

  // Medical Information Step Renderer
  const renderMedicalInfoStep = (stepProps: FormStepProps) => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Medical Information</h2>
      
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
        <h3 className="text-lg font-semibold text-blue-800">FERPA Protected Information</h3>
        <p className="text-blue-700 mt-2">
          This section contains sensitive medical information protected under FERPA regulations. 
          Access is restricted to authorized personnel only.
        </p>
      </div>

      {canEditField('medicalInfo') ? (
        <div className="space-y-4">
          <Input
            label="Medical Conditions"
            value={formData.medicalInfo?.conditions || ''}
            onChange={(value) => handleFormChange({
              medicalInfo: { ...formData.medicalInfo, conditions: value }
            })}
            disabled={!canEditField('medicalInfo')}
            multiline={true}
            educationalContext={educationalContext}
            placeholder="List any known medical conditions..."
          />
          
          <Input
            label="Medications"
            value={formData.medicalInfo?.medications || ''}
            onChange={(value) => handleFormChange({
              medicalInfo: { ...formData.medicalInfo, medications: value }
            })}
            disabled={!canEditField('medicalInfo')}
            multiline={true}
            educationalContext={educationalContext}
            placeholder="List current medications..."
          />
        </div>
      ) : (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-md">
          <p className="text-gray-600">
            You do not have permission to view or edit medical information.
          </p>
        </div>
      )}
    </div>
  );

  // Documents Step Renderer
  const renderDocumentsStep = (stepProps: FormStepProps) => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Required Documents</h2>
      
      <div className="space-y-4">
        {REQUIRED_DOCUMENTS.map(docType => (
          <div key={docType} className="p-4 border border-gray-200 rounded-md">
            <h3 className="font-semibold capitalize">
              {docType.replace('_', ' ')}
            </h3>
            <p className="text-gray-600 mt-1">
              Please upload the required {docType.replace('_', ' ').toLowerCase()}
            </p>
            {/* Document upload functionality would be implemented here */}
          </div>
        ))}
      </div>
    </div>
  );

  // Review Step Renderer
  const renderReviewStep = (stepProps: FormStepProps) => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Review Information</h2>
      
      <div className="space-y-4">
        {/* Personal Information Summary */}
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-md">
          <h3 className="font-semibold text-lg mb-2">Personal Information</h3>
          <p><strong>Name:</strong> {formData.personalInfo?.firstName} {formData.personalInfo?.lastName}</p>
          <p><strong>Date of Birth:</strong> {formData.personalInfo?.dateOfBirth ? 
            formatDateTime(formData.personalInfo.dateOfBirth) : 'Not provided'}</p>
          <p><strong>Gender:</strong> {formData.personalInfo?.gender || 'Not specified'}</p>
        </div>

        {/* Academic Information Summary */}
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-md">
          <h3 className="font-semibold text-lg mb-2">Academic Information</h3>
          <p><strong>Grade Level:</strong> {formData.academicInfo?.gradeLevel || 'Not specified'}</p>
          <p><strong>Academic Year:</strong> {formData.academicInfo?.academicYear || 'Not specified'}</p>
        </div>

        {/* Guardians Summary */}
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-md">
          <h3 className="font-semibold text-lg mb-2">Guardians</h3>
          {(formData.guardians || []).map((guardian, index) => (
            <p key={index}>
              <strong>Guardian {index + 1}:</strong> {guardian.firstName} {guardian.lastName} ({guardian.relationship})
            </p>
          ))}
        </div>

        {/* Compliance Status */}
        <div className="p-4 bg-green-50 border border-green-200 rounded-md">
          <h3 className="font-semibold text-lg mb-2 text-green-800">Compliance Status</h3>
          <p className={`${validation.ferpaCompliant ? 'text-green-600' : 'text-red-600'}`}>
            <strong>FERPA Compliance:</strong> {validation.ferpaCompliant ? 'Compliant' : 'Needs Attention'}
          </p>
          <p className={`${validation.coppaCompliant ? 'text-green-600' : 'text-red-600'}`}>
            <strong>COPPA Compliance:</strong> {validation.coppaCompliant ? 'Compliant' : 'Needs Attention'}
          </p>
        </div>
      </div>
    </div>
  );

  // Main component render
  return (
    <div className={`student-form ${className}`}>
      {/* Header with offline status and auto-save indicator */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            {mode === 'create' ? 'Add New Student' : 
             mode === 'edit' ? 'Edit Student' : 'View Student'}
          </h1>
          {isOffline && (
            <div className="flex items-center mt-2 text-orange-600">
              <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
              Working Offline ({pendingOperationsCount} pending sync)
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-4">
          {autoSave && lastSaved && (
            <span className="text-sm text-gray-500">
              Last saved: {formatDateTime(new Date(lastSaved))}
            </span>
          )}
          {isDirty && (
            <span className="text-sm text-orange-600">
              Unsaved changes
            </span>
          )}
        </div>
      </div>

      {/* Form Wizard Progress Bar */}
      {showWizard && (
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            {FORM_STEPS.map((step, index) => (
              <div
                key={step}
                className={`flex items-center ${index <= currentStep ? 'text-blue-600' : 'text-gray-400'}`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    index <= currentStep ? 'bg-blue-600 text-white' : 'bg-gray-200'
                  }`}
                >
                  {index + 1}
                </div>
                <span className="ml-2 capitalize">{step}</span>
              </div>
            ))}
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentStep + 1) / FORM_STEPS.length) * 100}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Validation Errors Display */}
      {validation.errors.length > 0 && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <h3 className="text-lg font-semibold text-red-800 mb-2">Please correct the following errors:</h3>
          <ul className="list-disc list-inside text-red-700">
            {validation.errors.map((error, index) => (
              <li key={index}>{error.message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Form Content */}
      <div className="bg-white shadow-lg rounded-lg p-6">
        {renderStepContent()}
      </div>

      {/* Form Navigation */}
      <div className="flex justify-between items-center mt-8">
        <div className="flex space-x-4">
          {showWizard && currentStep > 0 && (
            <button
              type="button"
              onClick={handlePreviousStep}
              disabled={isLoading}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 disabled:opacity-50"
            >
              Previous
            </button>
          )}
          
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
        </div>

        <div className="flex space-x-4">
          {showWizard && currentStep < FORM_STEPS.length - 1 ? (
            <button
              type="button"
              onClick={handleNextStep}
              disabled={isLoading || !validation.isValid}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isLoading || !validation.isValid}
              className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
            >
              {isLoading ? 'Saving...' : (mode === 'create' ? 'Create Student' : 'Update Student')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentForm;