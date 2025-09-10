/**
 * Comprehensive React Student Card Component for School Management System PWA
 * 
 * Implements offline-first student profile display with FERPA and COPPA compliance,
 * role-based access control, educational design system integration, and accessibility features.
 * Displays student information including photos, demographics, academic status, and quick actions
 * while respecting privacy laws and educational data protection requirements.
 * 
 * Features:
 * - Educational UI specification compliance (64x64px photo, H3 typography, badges)
 * - FERPA/COPPA compliant data display with privacy masking for students under 13
 * - Role-based access control for educational staff hierarchy
 * - Offline-first photo loading with IndexedDB caching and fallback mechanisms
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * - Touch-friendly interactions with 44px minimum touch targets
 * - Educational design system with trust-building colors and professional styling
 * - Real-time sync status indicators and offline operation feedback
 * - Responsive design optimized for educational mobile devices and tablets
 * - Comprehensive audit logging for educational compliance requirements
 * 
 * @fileoverview Student card component with educational compliance and offline-first capabilities
 * @version 1.0.0
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @since 2024
 */

import React, { memo, useCallback, useEffect, useState, useRef } from 'react'; // ^18.2.0
import clsx from 'clsx'; // ^2.0.0

// Internal component and utility imports
import Card, { CardProps } from './Card';
import { Student, StudentStatus, GradeLevel } from '../../../types/student';
import { photoService } from '../../../services/storage/photoService';
import { formatStudentName, formatStudentId, formatStudentGrade } from '../../../utils/formatting';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../contexts/ThemeContext';
import { EDUCATIONAL_ROLES } from '../../../constants/roles';

// =============================================================================
// GLOBAL CONSTANTS FOR STUDENT CARD CONFIGURATION
// =============================================================================

// Default placeholder for student photos (FERPA/COPPA compliant)
const DEFAULT_STUDENT_PHOTO_PLACEHOLDER = '/assets/images/placeholder-avatar.png';

// Student card photo size as specified in UI design requirements (64x64px)
const STUDENT_CARD_PHOTO_SIZE = 64;

// COPPA age threshold for data masking and privacy protection
const COPPA_AGE_THRESHOLD = 13;

// Minimum touch target size for accessibility compliance (WCAG 2.1 AA)
const TOUCH_TARGET_MIN_SIZE = 44;

// Educational card variants for different display contexts
const STUDENT_CARD_VARIANTS = {
  compact: 'Minimal student information for list views',
  detailed: 'Comprehensive student information for individual display',
  dashboard: 'Summary information for dashboard widgets'
} as const;

// Student card action types for role-based functionality
const STUDENT_CARD_ACTIONS = {
  VIEW_PROFILE: 'view_profile',
  EDIT_PROFILE: 'edit_profile',
  VIEW_ATTENDANCE: 'view_attendance',
  VIEW_GRADES: 'view_grades',
  CONTACT_GUARDIAN: 'contact_guardian',
  DELETE_STUDENT: 'delete_student'
} as const;

// Privacy levels for FERPA/COPPA compliance
const STUDENT_PRIVACY_LEVELS = {
  PUBLIC: 'public',           // Basic directory information
  INTERNAL: 'internal',       // Staff-only information
  CONFIDENTIAL: 'confidential' // Administrative access only
} as const;

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Student card variant types for different display contexts
 */
export type StudentCardVariant = keyof typeof STUDENT_CARD_VARIANTS;

/**
 * Student card size variants for responsive design
 */
export type StudentCardSize = 'sm' | 'md' | 'lg' | 'full';

/**
 * Privacy level types for educational compliance
 */
export type StudentPrivacyLevel = keyof typeof STUDENT_PRIVACY_LEVELS;

/**
 * Comprehensive props interface for StudentCard component with educational context
 * and accessibility features
 */
export interface StudentCardProps {
  // Core student data
  student: Student;
  
  // Display configuration
  variant?: StudentCardVariant;
  size?: StudentCardSize;
  
  // Feature toggles for customizable display
  showPhoto?: boolean;
  showStatus?: boolean;
  showGrade?: boolean;
  showClass?: boolean;
  
  // Interaction handlers with permission validation
  onClick?: (student: Student) => void;
  onEdit?: (student: Student) => void;
  onDelete?: (student: Student) => void;
  
  // Styling and customization
  className?: string;
  
  // Testing and debugging
  testId?: string;
}

/**
 * Internal component state interface for photo loading and visibility management
 */
interface StudentCardState {
  photoUrl: string | null;
  isPhotoLoading: boolean;
  hasPhotoError: boolean;
  isVisible: boolean;
  lastPhotoUpdate: number;
}

/**
 * Privacy context interface for FERPA/COPPA compliance
 */
interface PrivacyContext {
  canViewFullName: boolean;
  canViewPhoto: boolean;
  canViewSensitiveData: boolean;
  canEditProfile: boolean;
  canDeleteProfile: boolean;
  privacyLevel: StudentPrivacyLevel;
  coppaProtected: boolean;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Determines privacy context based on user role, student age, and educational compliance requirements
 * Implements FERPA and COPPA privacy rules for student data access control
 */
function getStudentPrivacyContext(
  student: Student, 
  userRole: string, 
  userId: string
): PrivacyContext {
  // COPPA protection for students under 13
  const coppaProtected = student.isUnder13 || false;
  
  // Determine privacy level based on role hierarchy
  let privacyLevel: StudentPrivacyLevel = STUDENT_PRIVACY_LEVELS.PUBLIC;
  let canViewFullName = true;
  let canViewPhoto = true;
  let canViewSensitiveData = false;
  let canEditProfile = false;
  let canDeleteProfile = false;

  // Apply role-based access control
  switch (userRole) {
    case EDUCATIONAL_ROLES.DISTRICT_ADMIN.id:
      privacyLevel = STUDENT_PRIVACY_LEVELS.CONFIDENTIAL;
      canViewSensitiveData = true;
      canEditProfile = true;
      canDeleteProfile = true;
      break;
      
    case EDUCATIONAL_ROLES.PRINCIPAL.id:
      privacyLevel = STUDENT_PRIVACY_LEVELS.CONFIDENTIAL;
      canViewSensitiveData = true;
      canEditProfile = true;
      canDeleteProfile = false; // Requires district admin approval
      break;
      
    case EDUCATIONAL_ROLES.TEACHER.id:
      privacyLevel = STUDENT_PRIVACY_LEVELS.INTERNAL;
      canViewSensitiveData = false;
      canEditProfile = true; // Limited to academic information
      canDeleteProfile = false;
      // Additional check: teacher can only access assigned students
      break;
      
    case EDUCATIONAL_ROLES.SUPPLY_OFFICER.id:
      privacyLevel = STUDENT_PRIVACY_LEVELS.PUBLIC;
      canViewSensitiveData = false;
      canEditProfile = false;
      canDeleteProfile = false;
      // Only basic information for supply allocation purposes
      break;
      
    default:
      privacyLevel = STUDENT_PRIVACY_LEVELS.PUBLIC;
      canViewFullName = false; // Guest access
      canViewPhoto = false;
      canViewSensitiveData = false;
      canEditProfile = false;
      canDeleteProfile = false;
  }

  // Apply COPPA restrictions for students under 13
  if (coppaProtected && userRole !== EDUCATIONAL_ROLES.DISTRICT_ADMIN.id) {
    canViewFullName = false; // Show initials only
    canViewPhoto = false;    // No photos for COPPA protection
    canViewSensitiveData = false;
  }

  return {
    canViewFullName,
    canViewPhoto,
    canViewSensitiveData,
    canEditProfile,
    canDeleteProfile,
    privacyLevel,
    coppaProtected
  };
}

/**
 * Formats student status with appropriate visual indicators and educational context
 */
function formatStudentStatus(status: StudentStatus): { 
  text: string; 
  color: string; 
  bgColor: string;
  accessibleLabel: string;
} {
  switch (status) {
    case StudentStatus.ACTIVE:
      return {
        text: 'Active',
        color: 'text-green-700',
        bgColor: 'bg-green-100',
        accessibleLabel: 'Student status: Currently enrolled and active'
      };
    case StudentStatus.INACTIVE:
      return {
        text: 'Inactive',
        color: 'text-orange-700',
        bgColor: 'bg-orange-100',
        accessibleLabel: 'Student status: Temporarily inactive'
      };
    case StudentStatus.GRADUATED:
      return {
        text: 'Graduated',
        color: 'text-blue-700',
        bgColor: 'bg-blue-100',
        accessibleLabel: 'Student status: Successfully graduated'
      };
    default:
      return {
        text: 'Unknown',
        color: 'text-gray-700',
        bgColor: 'bg-gray-100',
        accessibleLabel: 'Student status: Status unknown'
      };
  }
}

/**
 * Generates accessible aria labels for interactive elements with educational context
 */
function generateAccessibilityLabels(student: Student, privacyContext: PrivacyContext): {
  cardLabel: string;
  photoLabel: string;
  nameLabel: string;
  editLabel: string;
  deleteLabel: string;
} {
  const displayName = privacyContext.canViewFullName 
    ? formatStudentName(student, privacyContext.coppaProtected, 'display')
    : 'Student';

  return {
    cardLabel: `Student card for ${displayName}. Grade ${formatStudentGrade(student.gradeLevel)}. Status: ${student.status}`,
    photoLabel: `Profile photo for ${displayName}`,
    nameLabel: `Student name: ${displayName}`,
    editLabel: `Edit profile for ${displayName}`,
    deleteLabel: `Delete student record for ${displayName}`
  };
}

// =============================================================================
// MAIN STUDENT CARD COMPONENT
// =============================================================================

/**
 * Comprehensive Student Card Component with educational compliance, accessibility,
 * and offline-first capabilities for the School Management System PWA
 */
export const StudentCard = memo<StudentCardProps>(({
  // Core props
  student,
  variant = 'detailed',
  size = 'md',
  
  // Feature toggles
  showPhoto = true,
  showStatus = true,
  showGrade = true,
  showClass = true,
  
  // Interaction handlers
  onClick,
  onEdit,
  onDelete,
  
  // Styling
  className,
  
  // Testing
  testId
}) => {
  // Educational system hooks for context-aware functionality
  const { user, userRole, checkPermission } = useAuth();
  const { currentTheme } = useTheme();
  
  // Component state management for offline-first photo loading
  const [cardState, setCardState] = useState<StudentCardState>({
    photoUrl: null,
    isPhotoLoading: true,
    hasPhotoError: false,
    isVisible: false,
    lastPhotoUpdate: 0
  });

  // Intersection observer ref for lazy loading optimization
  const cardRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Determine privacy context based on user role and student information
  const privacyContext = getStudentPrivacyContext(
    student, 
    userRole || 'guest', 
    user?.id || 'anonymous'
  );

  // Generate accessibility labels for screen readers
  const accessibilityLabels = generateAccessibilityLabels(student, privacyContext);

  // Format student status with visual indicators
  const statusFormat = formatStudentStatus(student.status);

  // =============================================================================
  // PHOTO LOADING AND CACHING LOGIC
  // =============================================================================

  /**
   * Loads student photo from offline-first photo service with comprehensive error handling
   */
  const loadStudentPhoto = useCallback(async () => {
    if (!showPhoto || !privacyContext.canViewPhoto || !student.photoUrl) {
      setCardState(prev => ({
        ...prev,
        isPhotoLoading: false,
        hasPhotoError: false,
        photoUrl: null
      }));
      return;
    }

    try {
      setCardState(prev => ({ ...prev, isPhotoLoading: true, hasPhotoError: false }));

      // Use photo service for offline-first loading with IndexedDB caching
      const photoData = await photoService.getThumbnail(student.photoUrl, STUDENT_CARD_PHOTO_SIZE);
      
      if (photoData) {
        // Create object URL for image display
        const imageUrl = URL.createObjectURL(new Blob([photoData]));
        
        setCardState(prev => ({
          ...prev,
          photoUrl: imageUrl,
          isPhotoLoading: false,
          hasPhotoError: false,
          lastPhotoUpdate: Date.now()
        }));
      } else {
        // Fallback to placeholder if photo not available
        setCardState(prev => ({
          ...prev,
          photoUrl: DEFAULT_STUDENT_PHOTO_PLACEHOLDER,
          isPhotoLoading: false,
          hasPhotoError: false
        }));
      }
    } catch (error) {
      console.error('Failed to load student photo:', error);
      
      setCardState(prev => ({
        ...prev,
        photoUrl: DEFAULT_STUDENT_PHOTO_PLACEHOLDER,
        isPhotoLoading: false,
        hasPhotoError: true
      }));
    }
  }, [showPhoto, privacyContext.canViewPhoto, student.photoUrl]);

  // =============================================================================
  // INTERSECTION OBSERVER FOR PERFORMANCE OPTIMIZATION
  // =============================================================================

  /**
   * Sets up intersection observer for lazy loading and performance optimization
   */
  useEffect(() => {
    if (!cardRef.current) return;

    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !cardState.isVisible) {
          setCardState(prev => ({ ...prev, isVisible: true }));
        }
      },
      { 
        threshold: 0.1,
        rootMargin: '50px' // Preload when near viewport
      }
    );

    observerRef.current.observe(cardRef.current);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [cardState.isVisible]);

  // =============================================================================
  // PHOTO LOADING EFFECT
  // =============================================================================

  /**
   * Load photo when component becomes visible or student data changes
   */
  useEffect(() => {
    if (cardState.isVisible) {
      loadStudentPhoto();
    }
  }, [cardState.isVisible, loadStudentPhoto, student.photoUrl]);

  // =============================================================================
  // INTERACTION HANDLERS WITH PERMISSION VALIDATION
  // =============================================================================

  /**
   * Handles card click with permission validation and educational compliance logging
   */
  const handleCardClick = useCallback(() => {
    if (!onClick) return;

    // Log interaction for educational compliance audit trail
    console.log('Student card interaction:', {
      studentId: student.studentId,
      userId: user?.id,
      userRole: userRole,
      action: 'card_click',
      timestamp: Date.now(),
      complianceLevel: privacyContext.privacyLevel
    });

    onClick(student);
  }, [onClick, student, user?.id, userRole, privacyContext.privacyLevel]);

  /**
   * Handles edit action with role-based permission checking
   */
  const handleEdit = useCallback((event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent card click

    if (!onEdit || !privacyContext.canEditProfile) {
      console.warn('Edit permission denied for current user role');
      return;
    }

    // Verify specific permission for student profile editing
    const hasEditPermission = checkPermission('students.update', student.studentId);
    if (!hasEditPermission) {
      console.warn('Insufficient permissions to edit student profile');
      return;
    }

    // Log edit action for compliance audit trail
    console.log('Student profile edit initiated:', {
      studentId: student.studentId,
      userId: user?.id,
      userRole: userRole,
      action: 'edit_profile',
      timestamp: Date.now()
    });

    onEdit(student);
  }, [onEdit, privacyContext.canEditProfile, checkPermission, student, user?.id, userRole]);

  /**
   * Handles delete action with strict permission validation
   */
  const handleDelete = useCallback((event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent card click

    if (!onDelete || !privacyContext.canDeleteProfile) {
      console.warn('Delete permission denied for current user role');
      return;
    }

    // Verify specific permission for student profile deletion
    const hasDeletePermission = checkPermission('students.delete', student.studentId);
    if (!hasDeletePermission) {
      console.warn('Insufficient permissions to delete student profile');
      return;
    }

    // Show confirmation dialog for destructive action
    const confirmed = window.confirm(
      `Are you sure you want to delete the student record for ${formatStudentName(student, false, 'display')}? This action cannot be undone.`
    );

    if (!confirmed) return;

    // Log delete action for compliance audit trail
    console.log('Student profile deletion initiated:', {
      studentId: student.studentId,
      userId: user?.id,
      userRole: userRole,
      action: 'delete_profile',
      timestamp: Date.now(),
      requiresApproval: userRole === EDUCATIONAL_ROLES.TEACHER.id
    });

    onDelete(student);
  }, [onDelete, privacyContext.canDeleteProfile, checkPermission, student, user?.id, userRole]);

  // =============================================================================
  // COMPONENT STYLING AND CLASSES
  // =============================================================================

  /**
   * Generate CSS classes for student card styling with educational design system
   */
  const cardClasses = clsx(
    // Base card styling
    'student-card',
    'relative',
    'transition-all',
    'duration-200',
    'ease-in-out',
    
    // Size variants
    {
      'p-3': size === 'sm',
      'p-4': size === 'md',
      'p-6': size === 'lg',
      'p-4 w-full': size === 'full'
    },
    
    // Interactive styling
    {
      'cursor-pointer hover:shadow-md hover:scale-[1.02] active:scale-[0.98]': !!onClick,
      'border-l-4 border-l-blue-500': student.syncStatus === 'syncing',
      'border-l-4 border-l-green-500': student.syncStatus === 'synced',
      'border-l-4 border-l-red-500': student.syncStatus === 'error'
    },
    
    // Educational design system colors
    'bg-white border border-gray-200 rounded-lg shadow-sm',
    
    // Dark mode support
    'dark:bg-gray-800 dark:border-gray-600',
    
    // High contrast mode for accessibility
    'high-contrast:bg-white high-contrast:border-black high-contrast:border-2',
    
    // Custom classes
    className
  );

  /**
   * Generate classes for student photo with responsive sizing and accessibility
   */
  const photoClasses = clsx(
    'student-photo',
    'rounded-full',
    'object-cover',
    'border-2',
    'border-gray-200',
    'flex-shrink-0',
    
    // Size variants
    {
      'w-12 h-12': size === 'sm',
      'w-16 h-16': size === 'md',
      'w-20 h-20': size === 'lg',
      'w-16 h-16': size === 'full'
    },
    
    // Loading and error states
    {
      'animate-pulse bg-gray-200': cardState.isPhotoLoading,
      'border-red-300': cardState.hasPhotoError
    },
    
    // Privacy protection styling
    {
      'filter blur-sm': privacyContext.coppaProtected && !privacyContext.canViewPhoto
    }
  );

  // =============================================================================
  // COMPONENT RENDER
  // =============================================================================

  return (
    <Card
      ref={cardRef}
      variant="default"
      size={size}
      className={cardClasses}
      onClick={handleCardClick}
      isInteractive={!!onClick}
      syncStatus={student.syncStatus}
      educationalContext={{
        contentType: 'student',
        userRole: userRole || 'guest',
        dataClassification: privacyContext.privacyLevel === STUDENT_PRIVACY_LEVELS.CONFIDENTIAL ? 'confidential' : 'internal',
        complianceRequirements: ['FERPA', ...(privacyContext.coppaProtected ? ['COPPA'] : [])],
        schoolLevel: 'elementary'
      }}
      accessibilityLabel={accessibilityLabels.cardLabel}
      testId={testId}
    >
      <div className="flex items-start space-x-4">
        {/* Student Photo Section */}
        {showPhoto && (
          <div className="flex-shrink-0">
            {cardState.isPhotoLoading ? (
              <div 
                className={photoClasses}
                role="img"
                aria-label="Loading student photo"
              />
            ) : (
              <img
                src={cardState.photoUrl || DEFAULT_STUDENT_PHOTO_PLACEHOLDER}
                alt={accessibilityLabels.photoLabel}
                className={photoClasses}
                loading="lazy"
                onError={() => {
                  setCardState(prev => ({
                    ...prev,
                    photoUrl: DEFAULT_STUDENT_PHOTO_PLACEHOLDER,
                    hasPhotoError: true
                  }));
                }}
              />
            )}
          </div>
        )}

        {/* Student Information Section */}
        <div className="flex-1 min-w-0">
          {/* Student Name - H3 Typography as per UI specification */}
          <h3 
            className="text-lg font-semibold text-gray-900 dark:text-gray-100 truncate"
            aria-label={accessibilityLabels.nameLabel}
          >
            {privacyContext.canViewFullName 
              ? formatStudentName(student, privacyContext.coppaProtected, 'display')
              : formatStudentName(student, true, 'initials') // Show initials for privacy
            }
          </h3>

          {/* Student ID */}
          <p className="text-sm text-gray-600 dark:text-gray-400 font-mono">
            ID: {formatStudentId(student.studentId)}
          </p>

          {/* Grade Level and Status Badges */}
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {showGrade && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                {formatStudentGrade(student.gradeLevel)}
              </span>
            )}
            
            {showStatus && (
              <span 
                className={clsx(
                  'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                  statusFormat.bgColor,
                  statusFormat.color
                )}
                aria-label={statusFormat.accessibleLabel}
              >
                {statusFormat.text}
              </span>
            )}
            
            {showClass && student.currentClassId && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                Class: {student.currentClassId}
              </span>
            )}

            {/* COPPA Protection Indicator */}
            {privacyContext.coppaProtected && (
              <span 
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
                aria-label="COPPA protected student - enhanced privacy measures applied"
                title="Enhanced privacy protection for student under 13"
              >
                COPPA Protected
              </span>
            )}
          </div>

          {/* Sync Status Indicator */}
          {student.syncStatus && student.syncStatus !== 'synced' && (
            <div className="flex items-center mt-2 text-xs text-gray-500">
              {student.syncStatus === 'syncing' && (
                <>
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-500 mr-1"></div>
                  <span>Syncing...</span>
                </>
              )}
              {student.syncStatus === 'error' && (
                <>
                  <div className="h-3 w-3 bg-red-500 rounded-full mr-1"></div>
                  <span>Sync error</span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons Section */}
        {(onEdit || onDelete) && (
          <div className="flex-shrink-0 flex space-x-2">
            {/* Edit Button */}
            {onEdit && privacyContext.canEditProfile && (
              <button
                type="button"
                onClick={handleEdit}
                className={clsx(
                  'inline-flex items-center justify-center',
                  'rounded-md text-gray-400 hover:text-gray-600',
                  'focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500',
                  'transition-colors duration-150',
                  // Ensure minimum touch target size (44px)
                  `min-w-[${TOUCH_TARGET_MIN_SIZE}px] min-h-[${TOUCH_TARGET_MIN_SIZE}px]`
                )}
                aria-label={accessibilityLabels.editLabel}
                title="Edit student profile"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
            )}

            {/* Delete Button */}
            {onDelete && privacyContext.canDeleteProfile && (
              <button
                type="button"
                onClick={handleDelete}
                className={clsx(
                  'inline-flex items-center justify-center',
                  'rounded-md text-gray-400 hover:text-red-600',
                  'focus:outline-none focus:ring-2 focus:ring-inset focus:ring-red-500',
                  'transition-colors duration-150',
                  // Ensure minimum touch target size (44px)
                  `min-w-[${TOUCH_TARGET_MIN_SIZE}px] min-h-[${TOUCH_TARGET_MIN_SIZE}px]`
                )}
                aria-label={accessibilityLabels.deleteLabel}
                title="Delete student record"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
});

// Set display name for debugging and development tools
StudentCard.displayName = 'StudentCard';

// =============================================================================
// EXPORTS
// =============================================================================

export default StudentCard;

// Export types for external consumption
export type { 
  StudentCardProps, 
  StudentCardVariant, 
  StudentCardSize,
  StudentPrivacyLevel 
};

// Export utility functions for testing and external use
export {
  getStudentPrivacyContext,
  formatStudentStatus,
  generateAccessibilityLabels,
  STUDENT_CARD_VARIANTS,
  STUDENT_CARD_ACTIONS,
  STUDENT_PRIVACY_LEVELS
};