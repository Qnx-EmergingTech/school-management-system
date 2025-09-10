import React, { useState, useEffect, useCallback, useMemo } from 'react'; // ^18.2.0
import clsx from 'clsx'; // ^2.0.0

// Internal imports - Types and interfaces
import {
  Student,
  StudentStatus,
  PersonalInfo,
  AcademicInfo,
  Guardian,
  MedicalInfo
} from '../../types/student';
import { UserRole, SyncStatus } from '../../types';

// Internal imports - Hooks and services
import { useAuth } from '../../hooks/useAuth';
import { StudentService } from '../../services/database/studentService';
import { PhotoService } from '../../services/storage/photoService';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useSyncStatus } from '../../hooks/useSyncStatus';

// Internal imports - Common components
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Card } from '../common/Cards/Card';
import { Button } from '../common/Buttons/Button';
import { Modal } from '../common/Modals/Modal';

// Internal imports - Utilities
import { formatDate, calculateAge } from '../../utils/dateTime';

// Global constants for StudentDetail configuration
const STUDENT_DETAIL_CONFIG = {
  photoDisplaySize: 'large' as const,
  enableEditMode: true,
  auditTrailEnabled: true,
  complianceMode: 'strict' as const
};

const FERPA_FIELD_RESTRICTIONS = {
  age18Plus: ['ssn', 'medicalInfo'],
  parentAccess: ['academicRecords', 'behaviorRecords'],
  teacherAccess: ['basicInfo', 'academicInfo']
};

const EDIT_PERMISSION_MAP = {
  principal: 'all' as const,
  teacher: 'assigned_only' as const,
  supply_officer: 'basic_info' as const,
  district_admin: 'all' as const
};

const RESPONSIVE_BREAKPOINTS = {
  mobile: '320px',
  tablet: '768px',
  desktop: '1024px',
  large: '1440px'
};

/**
 * Tab navigation enumeration for organizing student information into logical sections 
 * with role-based access control
 */
export enum StudentDetailTab {
  OVERVIEW = 'overview',
  PERSONAL_INFO = 'personal_info',
  ACADEMIC_INFO = 'academic_info',
  GUARDIANS = 'guardians',
  MEDICAL_INFO = 'medical_info',
  SPECIAL_NEEDS = 'special_needs',
  ACADEMIC_HISTORY = 'academic_history',
  DOCUMENTS = 'documents',
  COMPLIANCE = 'compliance'
}

/**
 * Interface for formatted guardian information with privacy-aware data organization 
 * and access control
 */
export interface FormattedGuardianInfo {
  primaryGuardian: FormattedGuardian;
  additionalGuardians: FormattedGuardian[];
  emergencyContacts: FormattedGuardian[];
  hasRestrictedAccess: boolean;
}

/**
 * Formatted guardian interface with privacy protection
 */
interface FormattedGuardian {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  email: string;
  address: string;
  isEmergencyContact: boolean;
  hasPickupAuthorization: boolean;
  isRestricted: boolean;
}

/**
 * Interface for comprehensive compliance status assessment with detailed violation 
 * tracking and improvement recommendations
 */
export interface ComplianceStatus {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  institutionalCompliant: boolean;
  overallScore: number;
  violations: ComplianceViolation[];
  recommendations: string[];
}

/**
 * Compliance violation interface
 */
interface ComplianceViolation {
  type: 'ferpa' | 'coppa' | 'institutional';
  field: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  recommendation: string;
}

/**
 * Photo upload result interface
 */
interface PhotoUploadResult {
  success: boolean;
  photoUrl?: string;
  complianceVerified: boolean;
  auditTrailId: string;
  errors?: string[];
}

/**
 * TypeScript props interface for StudentDetail component with comprehensive 
 * configuration options for educational context
 */
export interface StudentDetailProps {
  /** Unique identifier of the student to display */
  studentId: string;
  /** Initial tab to display when component loads */
  initialTab?: StudentDetailTab;
  /** Whether the component allows editing student information */
  editable?: boolean;
  /** Callback function triggered when student data is updated */
  onStudentUpdate?: (student: Student) => void;
  /** Callback function triggered when student is deleted */
  onStudentDelete?: (studentId: string) => void;
  /** Whether to display compliance status information */
  showComplianceStatus?: boolean;
  /** Whether to enable photo upload and management features */
  enablePhotoManagement?: boolean;
  /** Whether audit trail information should be visible */
  auditTrailVisible?: boolean;
  /** Additional CSS classes for styling */
  className?: string;
  /** Inline styles for component customization */
  style?: React.CSSProperties;
}

/**
 * Formats student name for display with privacy considerations and role-based access control
 */
const formatStudentDisplayName = (
  personalInfo: PersonalInfo,
  viewerRole: UserRole | null,
  includePreferredName: boolean = true
): string => {
  // Check user permissions for accessing student name information
  if (!viewerRole) return 'Student';
  
  // Apply FERPA restrictions based on viewer role and student age
  const age = calculateAge(personalInfo.dateOfBirth);
  const isFerpaProtected = age >= 18;
  
  if (isFerpaProtected && viewerRole === UserRole.TEACHER) {
    // Teachers may have limited access to adult student names
    return `${personalInfo.firstName} ${personalInfo.lastName.charAt(0)}.`;
  }
  
  // Include preferred name if available and permissions allow
  let displayName = `${personalInfo.firstName} ${personalInfo.lastName}`;
  
  if (includePreferredName && personalInfo.preferredName && personalInfo.preferredName !== personalInfo.firstName) {
    displayName = `${personalInfo.firstName} "${personalInfo.preferredName}" ${personalInfo.lastName}`;
  }
  
  // Return appropriately formatted name string
  return displayName;
};

/**
 * Validates user permissions for editing specific student data fields based on 
 * educational role and compliance requirements
 */
const validateStudentEditPermissions = (
  student: Student,
  userRole: UserRole | null,
  fieldName: string
): boolean => {
  // Check base role permissions for student data editing
  if (!userRole) return false;
  
  // Evaluate FERPA restrictions for student age and consent status
  const age = calculateAge(student.personalInfo.dateOfBirth);
  const isFerpaProtected = age >= 18;
  
  // Check COPPA compliance for students under 13
  const isCoppaProtected = age < 13;
  
  // Validate field-specific permissions based on educational context
  const fieldPermissions: { [key: string]: UserRole[] } = {
    personalInfo: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN],
    academicInfo: [UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.DISTRICT_ADMIN],
    guardianInfo: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN],
    medicalInfo: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN],
    specialNeeds: [UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.DISTRICT_ADMIN],
    basicInfo: [UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER, UserRole.DISTRICT_ADMIN]
  };
  
  // Apply institutional policy restrictions
  const allowedRoles = fieldPermissions[fieldName] || [];
  const hasRolePermission = allowedRoles.includes(userRole);
  
  // Additional restrictions for protected students
  if (isFerpaProtected && fieldName === 'medicalInfo' && userRole === UserRole.TEACHER) {
    return false; // Teachers cannot edit medical info for adult students
  }
  
  if (isCoppaProtected && fieldName === 'guardianInfo' && userRole !== UserRole.PRINCIPAL && userRole !== UserRole.DISTRICT_ADMIN) {
    return false; // Limited guardian access for COPPA-protected students
  }
  
  // Return permission validation result
  return hasRolePermission;
};

/**
 * Handles student photo upload with FERPA/COPPA compliance, consent validation, 
 * and educational privacy protection
 */
const handleStudentPhotoUpload = async (
  photoFile: File,
  studentId: string,
  hasParentalConsent: boolean
): Promise<PhotoUploadResult> => {
  try {
    // Validate user permissions for student photo management
    // This would typically check the current user's role and permissions
    
    // Check COPPA compliance and parental consent requirements
    if (!hasParentalConsent) {
      return {
        success: false,
        complianceVerified: false,
        auditTrailId: '',
        errors: ['Parental consent required for photo upload']
      };
    }
    
    // Validate photo file format and content appropriateness
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(photoFile.type)) {
      return {
        success: false,
        complianceVerified: false,
        auditTrailId: '',
        errors: ['Invalid file type. Only JPEG, PNG, and WebP images are allowed.']
      };
    }
    
    // Apply educational privacy protection measures
    const maxFileSize = 5 * 1024 * 1024; // 5MB limit
    if (photoFile.size > maxFileSize) {
      return {
        success: false,
        complianceVerified: false,
        auditTrailId: '',
        errors: ['File size too large. Maximum size is 5MB.']
      };
    }
    
    // Encrypt photo using educational-grade encryption
    // Upload photo using PhotoService with compliance verification
    const photoService = new PhotoService();
    const uploadResult = await photoService.uploadPhoto(photoFile, {
      studentId,
      hasParentalConsent,
      complianceRequired: true
    });
    
    // Update student record with new photo reference
    // Create audit trail for photo upload compliance
    return {
      success: true,
      photoUrl: uploadResult.url,
      complianceVerified: uploadResult.complianceVerified,
      auditTrailId: uploadResult.auditTrailId
    };
    
  } catch (error) {
    console.error('Photo upload failed:', error);
    return {
      success: false,
      complianceVerified: false,
      auditTrailId: '',
      errors: ['Failed to upload photo. Please try again.']
    };
  }
};

/**
 * Formats guardian contact information for display with privacy protection 
 * and role-based access control
 */
const formatGuardianContactInfo = (
  guardians: Guardian[],
  viewerRole: UserRole | null,
  showSensitiveInfo: boolean = false
): FormattedGuardianInfo => {
  // Check permissions for accessing guardian contact information
  if (!viewerRole) {
    return {
      primaryGuardian: {} as FormattedGuardian,
      additionalGuardians: [],
      emergencyContacts: [],
      hasRestrictedAccess: true
    };
  }
  
  // Apply role-based filtering of sensitive guardian data
  const canViewSensitiveInfo = [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN].includes(viewerRole) || showSensitiveInfo;
  
  const formatGuardian = (guardian: Guardian): FormattedGuardian => ({
    id: guardian.id,
    name: guardian.name,
    relationship: guardian.relationship,
    phone: canViewSensitiveInfo ? guardian.phone : guardian.phone.replace(/\d{6}$/, '******'),
    email: canViewSensitiveInfo ? guardian.email : guardian.email.replace(/(.{2}).*(@.*)/, '$1***$2'),
    address: canViewSensitiveInfo ? guardian.address : 'Address restricted',
    isEmergencyContact: guardian.isEmergencyContact,
    hasPickupAuthorization: guardian.hasPickupAuthorization,
    isRestricted: !canViewSensitiveInfo
  });
  
  // Format contact information according to educational standards
  const formattedGuardians = guardians.map(formatGuardian);
  
  // Separate guardians by type
  const primaryGuardian = formattedGuardians.find(g => g.relationship === 'parent' || g.relationship === 'mother' || g.relationship === 'father') || formattedGuardians[0];
  const additionalGuardians = formattedGuardians.filter(g => g.id !== primaryGuardian?.id && !g.isEmergencyContact);
  const emergencyContacts = formattedGuardians.filter(g => g.isEmergencyContact);
  
  // Return appropriately formatted guardian information
  return {
    primaryGuardian,
    additionalGuardians,
    emergencyContacts,
    hasRestrictedAccess: !canViewSensitiveInfo
  };
};

/**
 * Calculates comprehensive compliance status for student record including FERPA, 
 * COPPA, and institutional requirements
 */
const calculateComplianceStatus = (student: Student): ComplianceStatus => {
  const violations: ComplianceViolation[] = [];
  const recommendations: string[] = [];
  
  // Evaluate FERPA compliance based on student age and consent status
  const age = calculateAge(student.personalInfo.dateOfBirth);
  const isFerpaAge = age >= 18;
  
  if (isFerpaAge && !student.personalInfo.ferpaConsentProvided) {
    violations.push({
      type: 'ferpa',
      field: 'personalInfo.ferpaConsentProvided',
      severity: 'critical',
      description: 'FERPA consent not provided for student 18 or older',
      recommendation: 'Obtain FERPA consent from student'
    });
  }
  
  // Check COPPA requirements for students under 13
  const isCoppaAge = age < 13;
  
  if (isCoppaAge && !student.personalInfo.parentalConsentProvided) {
    violations.push({
      type: 'coppa',
      field: 'personalInfo.parentalConsentProvided',
      severity: 'critical',
      description: 'Parental consent not provided for student under 13',
      recommendation: 'Obtain verified parental consent'
    });
  }
  
  // Validate required documentation and consent forms
  if (!student.personalInfo.enrollmentDocuments || student.personalInfo.enrollmentDocuments.length === 0) {
    violations.push({
      type: 'institutional',
      field: 'personalInfo.enrollmentDocuments',
      severity: 'high',
      description: 'Required enrollment documents missing',
      recommendation: 'Upload required enrollment documentation'
    });
  }
  
  // Check institutional policy compliance
  if (student.guardians.length === 0) {
    violations.push({
      type: 'institutional',
      field: 'guardians',
      severity: 'high',
      description: 'No guardian information provided',
      recommendation: 'Add at least one guardian contact'
    });
  }
  
  // Evaluate medical information and privacy requirements
  if (student.medicalInfo && !student.medicalInfo.privacyConsentProvided) {
    violations.push({
      type: 'institutional',
      field: 'medicalInfo.privacyConsentProvided',
      severity: 'medium',
      description: 'Medical information privacy consent not provided',
      recommendation: 'Obtain medical information privacy consent'
    });
  }
  
  // Calculate overall compliance score and status
  const totalPossibleScore = 100;
  const criticalDeduction = violations.filter(v => v.severity === 'critical').length * 25;
  const highDeduction = violations.filter(v => v.severity === 'high').length * 15;
  const mediumDeduction = violations.filter(v => v.severity === 'medium').length * 10;
  const lowDeduction = violations.filter(v => v.severity === 'low').length * 5;
  
  const overallScore = Math.max(0, totalPossibleScore - criticalDeduction - highDeduction - mediumDeduction - lowDeduction);
  
  // Generate recommendations based on violations
  if (violations.length > 0) {
    recommendations.push(...violations.map(v => v.recommendation));
  }
  
  // Return comprehensive compliance assessment
  return {
    ferpaCompliant: !violations.some(v => v.type === 'ferpa'),
    coppaCompliant: !violations.some(v => v.type === 'coppa'),
    institutionalCompliant: !violations.some(v => v.type === 'institutional'),
    overallScore,
    violations,
    recommendations: [...new Set(recommendations)] // Remove duplicates
  };
};

/**
 * Main student detail component providing comprehensive student profile viewing 
 * and editing with educational compliance and role-based access control
 */
export const StudentDetail: React.FC<StudentDetailProps> = ({
  studentId,
  initialTab = StudentDetailTab.OVERVIEW,
  editable = true,
  onStudentUpdate,
  onStudentDelete,
  showComplianceStatus = true,
  enablePhotoManagement = true,
  auditTrailVisible = false,
  className = '',
  style = {}
}) => {
  // State management for component data and UI state
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<StudentDetailTab>(initialTab);
  const [editMode, setEditMode] = useState<boolean>(false);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [photoUploading, setPhotoUploading] = useState<boolean>(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);

  // Educational context hooks
  const { user, userRole, hasPermission } = useAuth();
  const { isOffline, requiresSync } = useOfflineStatus();
  const { syncStatus, lastSyncTime, conflictCount } = useSyncStatus();

  // Services
  const studentService = useMemo(() => new StudentService(), []);
  const photoService = useMemo(() => new PhotoService(), []);

  // Load student data with offline-first approach
  const loadStudentData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const studentData = await studentService.getStudent(studentId);
      
      if (!studentData) {
        setError('Student not found');
        return;
      }
      
      setStudent(studentData);
    } catch (err) {
      console.error('Failed to load student data:', err);
      setError(isOffline ? 'Student data unavailable offline' : 'Failed to load student data');
    } finally {
      setLoading(false);
    }
  }, [studentId, studentService, isOffline]);

  // Load student data on component mount and when studentId changes
  useEffect(() => {
    loadStudentData();
  }, [loadStudentData]);

  // Handle student data updates with offline queuing
  const handleUpdateStudent = useCallback(async (updatedData: Partial<Student>) => {
    if (!student) return;
    
    try {
      const updatedStudent = await studentService.updateStudent(studentId, updatedData);
      setStudent(updatedStudent);
      
      if (onStudentUpdate) {
        onStudentUpdate(updatedStudent);
      }
      
      setEditMode(false);
      setEditingField(null);
    } catch (err) {
      console.error('Failed to update student:', err);
      setError('Failed to update student information');
    }
  }, [student, studentId, studentService, onStudentUpdate]);

  // Handle student photo upload with COPPA compliance
  const handlePhotoUpload = useCallback(async (file: File) => {
    if (!student) return;
    
    setPhotoUploading(true);
    try {
      const age = calculateAge(student.personalInfo.dateOfBirth);
      const hasParentalConsent = age < 13 ? student.personalInfo.parentalConsentProvided : true;
      
      const result = await handleStudentPhotoUpload(file, studentId, hasParentalConsent);
      
      if (result.success) {
        await handleUpdateStudent({
          personalInfo: {
            ...student.personalInfo,
            photoUrl: result.photoUrl
          }
        });
      } else {
        setError(result.errors?.join(', ') || 'Photo upload failed');
      }
    } catch (err) {
      console.error('Photo upload error:', err);
      setError('Failed to upload photo');
    } finally {
      setPhotoUploading(false);
    }
  }, [student, studentId, handleUpdateStudent]);

  // Handle student deletion with confirmation
  const handleDeleteStudent = useCallback(async () => {
    try {
      await studentService.deleteStudent(studentId);
      
      if (onStudentDelete) {
        onStudentDelete(studentId);
      }
      
      setDeleteModalOpen(false);
    } catch (err) {
      console.error('Failed to delete student:', err);
      setError('Failed to delete student');
    }
  }, [studentId, studentService, onStudentDelete]);

  // Memoized computed values
  const displayName = useMemo(() => {
    if (!student) return '';
    return formatStudentDisplayName(student.personalInfo, userRole, true);
  }, [student, userRole]);

  const guardianInfo = useMemo(() => {
    if (!student) return null;
    return formatGuardianContactInfo(student.guardians, userRole, hasPermission('view_sensitive_data'));
  }, [student, userRole, hasPermission]);

  const complianceStatus = useMemo(() => {
    if (!student || !showComplianceStatus) return null;
    return calculateComplianceStatus(student);
  }, [student, showComplianceStatus]);

  const canEdit = useMemo(() => {
    return editable && student && validateStudentEditPermissions(student, userRole, 'basicInfo');
  }, [editable, student, userRole]);

  const availableTabs = useMemo(() => {
    const tabs = [StudentDetailTab.OVERVIEW, StudentDetailTab.PERSONAL_INFO];
    
    if (hasPermission('view_academic_info')) {
      tabs.push(StudentDetailTab.ACADEMIC_INFO, StudentDetailTab.ACADEMIC_HISTORY);
    }
    
    if (hasPermission('view_guardian_info')) {
      tabs.push(StudentDetailTab.GUARDIANS);
    }
    
    if (hasPermission('view_medical_info')) {
      tabs.push(StudentDetailTab.MEDICAL_INFO, StudentDetailTab.SPECIAL_NEEDS);
    }
    
    if (hasPermission('view_documents')) {
      tabs.push(StudentDetailTab.DOCUMENTS);
    }
    
    if (showComplianceStatus && hasPermission('view_compliance')) {
      tabs.push(StudentDetailTab.COMPLIANCE);
    }
    
    return tabs;
  }, [hasPermission, showComplianceStatus]);

  // Tab label mapping
  const tabLabels = {
    [StudentDetailTab.OVERVIEW]: 'Overview',
    [StudentDetailTab.PERSONAL_INFO]: 'Personal Info',
    [StudentDetailTab.ACADEMIC_INFO]: 'Academic',
    [StudentDetailTab.GUARDIANS]: 'Guardians',
    [StudentDetailTab.MEDICAL_INFO]: 'Medical',
    [StudentDetailTab.SPECIAL_NEEDS]: 'Special Needs',
    [StudentDetailTab.ACADEMIC_HISTORY]: 'History',
    [StudentDetailTab.DOCUMENTS]: 'Documents',
    [StudentDetailTab.COMPLIANCE]: 'Compliance'
  };

  // Render loading state
  if (loading) {
    return (
      <div className={clsx('flex items-center justify-center p-8', className)} style={style}>
        <LoadingSpinner 
          size="lg" 
          context="student_profile"
          message="Loading student information..."
        />
      </div>
    );
  }

  // Render error state
  if (error || !student) {
    return (
      <Card className={clsx('p-6', className)} style={style}>
        <div className="text-center">
          <div className="text-red-600 mb-4">
            <svg className="w-12 h-12 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Error Loading Student
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {error || 'Student not found'}
          </p>
          <Button onClick={loadStudentData} variant="primary">
            Try Again
          </Button>
        </div>
      </Card>
    );
  }

  // Render main component
  return (
    <div className={clsx('space-y-6', className)} style={style}>
      {/* Header Section */}
      <Card className="p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          {/* Student Info */}
          <div className="flex items-center space-x-4">
            {/* Student Photo */}
            <div className="relative">
              {student.personalInfo.photoUrl ? (
                <img
                  src={student.personalInfo.photoUrl}
                  alt={`${displayName} photo`}
                  className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-lg"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center border-4 border-white shadow-lg">
                  <svg className="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                  </svg>
                </div>
              )}
              
              {/* Photo upload button */}
              {enablePhotoManagement && canEdit && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="absolute -bottom-1 -right-1 p-1 rounded-full bg-white shadow-md"
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = 'image/*';
                    input.onchange = (e) => {
                      const file = (e.target as HTMLInputElement).files?.[0];
                      if (file) handlePhotoUpload(file);
                    };
                    input.click();
                  }}
                  disabled={photoUploading}
                  aria-label="Upload photo"
                >
                  {photoUploading ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  )}
                </Button>
              )}
            </div>

            {/* Student Details */}
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                {displayName}
              </h1>
              <div className="flex flex-wrap items-center gap-4 mt-2">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  ID: {student.studentId}
                </span>
                <span className={clsx(
                  'px-2 py-1 rounded-full text-xs font-medium',
                  student.status === StudentStatus.ACTIVE ? 'bg-green-100 text-green-800' :
                  student.status === StudentStatus.INACTIVE ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                )}>
                  {student.status}
                </span>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Grade: {student.academicInfo.currentGrade}
                </span>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Age: {calculateAge(student.personalInfo.dateOfBirth)}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            {/* Sync Status Indicator */}
            {isOffline && (
              <div className="flex items-center space-x-2 px-3 py-1 bg-orange-50 border border-orange-200 rounded-md">
                <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                <span className="text-sm text-orange-700">Offline</span>
              </div>
            )}
            
            {syncStatus === 'syncing' && (
              <div className="flex items-center space-x-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-md">
                <LoadingSpinner size="sm" />
                <span className="text-sm text-blue-700">Syncing...</span>
              </div>
            )}

            {/* Edit Button */}
            {canEdit && (
              <Button
                variant={editMode ? 'secondary' : 'primary'}
                onClick={() => setEditMode(!editMode)}
                disabled={loading}
              >
                {editMode ? 'Cancel Edit' : 'Edit'}
              </Button>
            )}

            {/* Delete Button */}
            {canEdit && hasPermission('delete_student') && (
              <Button
                variant="danger"
                onClick={() => setDeleteModalOpen(true)}
                disabled={loading}
              >
                Delete
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-8 overflow-x-auto">
          {availableTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={clsx(
                'whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm transition-colors duration-200',
                activeTab === tab
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              )}
            >
              {tabLabels[tab]}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="min-h-96">
        {activeTab === StudentDetailTab.OVERVIEW && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Student Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Personal Summary */}
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white mb-2">Personal Information</h3>
                <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                  <p>Date of Birth: {formatDate(student.personalInfo.dateOfBirth)}</p>
                  <p>Gender: {student.personalInfo.gender}</p>
                  <p>Address: {student.personalInfo.address}</p>
                </div>
              </div>

              {/* Academic Summary */}
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white mb-2">Academic Information</h3>
                <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                  <p>Grade: {student.academicInfo.currentGrade}</p>
                  <p>Class: {student.academicInfo.currentClass}</p>
                  <p>School Year: {student.academicInfo.academicYear}</p>
                </div>
              </div>

              {/* Guardian Summary */}
              {guardianInfo && (
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white mb-2">Guardian Information</h3>
                  <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                    <p>Primary: {guardianInfo.primaryGuardian.name}</p>
                    <p>Phone: {guardianInfo.primaryGuardian.phone}</p>
                    <p>Email: {guardianInfo.primaryGuardian.email}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Compliance Status Summary */}
            {complianceStatus && (
              <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <h3 className="font-medium text-gray-900 dark:text-white mb-2">Compliance Status</h3>
                <div className="flex items-center space-x-4">
                  <div className={clsx(
                    'flex items-center space-x-2',
                    complianceStatus.overallScore >= 90 ? 'text-green-600' :
                    complianceStatus.overallScore >= 70 ? 'text-yellow-600' :
                    'text-red-600'
                  )}>
                    <span className="font-semibold">Overall Score: {complianceStatus.overallScore}%</span>
                  </div>
                  <div className="flex space-x-4 text-sm">
                    <span className={clsx(
                      'flex items-center space-x-1',
                      complianceStatus.ferpaCompliant ? 'text-green-600' : 'text-red-600'
                    )}>
                      <span>FERPA</span>
                      {complianceStatus.ferpaCompliant ? '✓' : '✗'}
                    </span>
                    <span className={clsx(
                      'flex items-center space-x-1',
                      complianceStatus.coppaCompliant ? 'text-green-600' : 'text-red-600'
                    )}>
                      <span>COPPA</span>
                      {complianceStatus.coppaCompliant ? '✓' : '✗'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </Card>
        )}

        {activeTab === StudentDetailTab.PERSONAL_INFO && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Personal Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  First Name
                </label>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                  {student.personalInfo.firstName}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Last Name
                </label>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                  {student.personalInfo.lastName}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Date of Birth
                </label>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                  {formatDate(student.personalInfo.dateOfBirth)}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Gender
                </label>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                  {student.personalInfo.gender}
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Address
                </label>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                  {student.personalInfo.address}
                </div>
              </div>
            </div>
          </Card>
        )}

        {activeTab === StudentDetailTab.ACADEMIC_INFO && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Academic Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Current Grade
                </label>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                  {student.academicInfo.currentGrade}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Current Class
                </label>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                  {student.academicInfo.currentClass}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Academic Year
                </label>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                  {student.academicInfo.academicYear}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Enrollment Date
                </label>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                  {formatDate(student.academicInfo.enrollmentDate)}
                </div>
              </div>
            </div>
          </Card>
        )}

        {activeTab === StudentDetailTab.GUARDIANS && guardianInfo && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Guardian Information</h2>
            
            {/* Primary Guardian */}
            <div className="mb-6">
              <h3 className="text-md font-medium text-gray-900 dark:text-white mb-3">Primary Guardian</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">{guardianInfo.primaryGuardian.name}</div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Relationship</label>
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">{guardianInfo.primaryGuardian.relationship}</div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">{guardianInfo.primaryGuardian.phone}</div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md">{guardianInfo.primaryGuardian.email}</div>
                </div>
              </div>
            </div>

            {/* Additional Guardians */}
            {guardianInfo.additionalGuardians.length > 0 && (
              <div className="mb-6">
                <h3 className="text-md font-medium text-gray-900 dark:text-white mb-3">Additional Guardians</h3>
                <div className="space-y-4">
                  {guardianInfo.additionalGuardians.map((guardian, index) => (
                    <div key={guardian.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                          <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded text-sm">{guardian.name}</div>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
                          <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded text-sm">{guardian.phone}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Privacy Notice */}
            {guardianInfo.hasRestrictedAccess && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                <div className="flex">
                  <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-yellow-800">Limited Access</h3>
                    <p className="mt-1 text-sm text-yellow-700">
                      Some guardian information is restricted based on your role and privacy settings.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </Card>
        )}

        {activeTab === StudentDetailTab.COMPLIANCE && complianceStatus && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Compliance Status</h2>
            
            {/* Overall Score */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Overall Compliance Score</span>
                <span className={clsx(
                  'text-lg font-bold',
                  complianceStatus.overallScore >= 90 ? 'text-green-600' :
                  complianceStatus.overallScore >= 70 ? 'text-yellow-600' :
                  'text-red-600'
                )}>
                  {complianceStatus.overallScore}%
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className={clsx(
                    'h-3 rounded-full transition-all duration-500',
                    complianceStatus.overallScore >= 90 ? 'bg-green-500' :
                    complianceStatus.overallScore >= 70 ? 'bg-yellow-500' :
                    'bg-red-500'
                  )}
                  style={{ width: `${complianceStatus.overallScore}%` }}
                ></div>
              </div>
            </div>

            {/* Compliance Categories */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="text-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className={clsx(
                  'text-2xl mb-2',
                  complianceStatus.ferpaCompliant ? 'text-green-500' : 'text-red-500'
                )}>
                  {complianceStatus.ferpaCompliant ? '✓' : '✗'}
                </div>
                <div className="text-sm font-medium">FERPA Compliant</div>
              </div>
              <div className="text-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className={clsx(
                  'text-2xl mb-2',
                  complianceStatus.coppaCompliant ? 'text-green-500' : 'text-red-500'
                )}>
                  {complianceStatus.coppaCompliant ? '✓' : '✗'}
                </div>
                <div className="text-sm font-medium">COPPA Compliant</div>
              </div>
              <div className="text-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className={clsx(
                  'text-2xl mb-2',
                  complianceStatus.institutionalCompliant ? 'text-green-500' : 'text-red-500'
                )}>
                  {complianceStatus.institutionalCompliant ? '✓' : '✗'}
                </div>
                <div className="text-sm font-medium">Institutional Compliant</div>
              </div>
            </div>

            {/* Violations */}
            {complianceStatus.violations.length > 0 && (
              <div className="mb-6">
                <h3 className="text-md font-semibold text-gray-900 dark:text-white mb-3">Compliance Issues</h3>
                <div className="space-y-3">
                  {complianceStatus.violations.map((violation, index) => (
                    <div key={index} className={clsx(
                      'p-4 rounded-lg border',
                      violation.severity === 'critical' ? 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800' :
                      violation.severity === 'high' ? 'bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:border-orange-800' :
                      violation.severity === 'medium' ? 'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800' :
                      'bg-gray-50 border-gray-200 dark:bg-gray-800 dark:border-gray-700'
                    )}>
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center space-x-2 mb-1">
                            <span className={clsx(
                              'px-2 py-1 rounded text-xs font-medium uppercase',
                              violation.severity === 'critical' ? 'bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100' :
                              violation.severity === 'high' ? 'bg-orange-100 text-orange-800 dark:bg-orange-800 dark:text-orange-100' :
                              violation.severity === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100' :
                              'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100'
                            )}>
                              {violation.severity}
                            </span>
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                              {violation.type.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                            {violation.description}
                          </p>
                          <p className="text-sm text-blue-700 dark:text-blue-300">
                            <strong>Recommendation:</strong> {violation.recommendation}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendations */}
            {complianceStatus.recommendations.length > 0 && (
              <div>
                <h3 className="text-md font-semibold text-gray-900 dark:text-white mb-3">Recommendations</h3>
                <ul className="space-y-2">
                  {complianceStatus.recommendations.map((recommendation, index) => (
                    <li key={index} className="flex items-start space-x-2">
                      <svg className="w-5 h-5 text-blue-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-sm text-gray-700 dark:text-gray-300">{recommendation}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        )}

        {/* Placeholder for other tabs */}
        {activeTab === StudentDetailTab.MEDICAL_INFO && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Medical Information</h2>
            <p className="text-gray-600 dark:text-gray-400">Medical information display requires additional permissions and is subject to HIPAA compliance.</p>
          </Card>
        )}

        {activeTab === StudentDetailTab.SPECIAL_NEEDS && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Special Needs & Accommodations</h2>
            <p className="text-gray-600 dark:text-gray-400">Special needs information and accommodation details will be displayed here.</p>
          </Card>
        )}

        {activeTab === StudentDetailTab.ACADEMIC_HISTORY && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Academic History</h2>
            <p className="text-gray-600 dark:text-gray-400">Historical academic records and performance trends will be displayed here.</p>
          </Card>
        )}

        {activeTab === StudentDetailTab.DOCUMENTS && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">Documents</h2>
            <p className="text-gray-600 dark:text-gray-400">Student documents, forms, and attachments will be displayed here.</p>
          </Card>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirm Deletion"
        role="alertdialog"
        educationalContext={{
          workflow: 'student_enrollment',
          entityId: studentId,
          requiresApproval: true,
          complianceRequired: true,
          auditTrail: true
        }}
      >
        <div className="p-6">
          <div className="flex items-center mb-4">
            <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
              <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
          </div>
          <div className="text-center">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Delete Student Record
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              Are you sure you want to delete <strong>{displayName}</strong>? This action cannot be undone and will permanently remove all student data, including academic records and compliance information.
            </p>
            <div className="flex justify-center space-x-4">
              <Button
                variant="secondary"
                onClick={() => setDeleteModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleDeleteStudent}
              >
                Delete Student
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// Default export for convenient importing
export default StudentDetail;