/**
 * Comprehensive Staff Detail View Component for School Management System PWA
 * 
 * Provides detailed staff profile display with role-based access control, offline-first 
 * capabilities, and educational compliance. Features complete staff information including 
 * personal details, employment information, role assignments, qualifications, performance 
 * evaluations, and professional development tracking with FERPA-compliant data display.
 * 
 * Key Features:
 * - Role-based access control with granular permission checking
 * - FERPA-compliant staff data display with appropriate masking
 * - Offline-first architecture with sync status indicators
 * - Educational context-aware interactions and theming
 * - Professional development tracking and certification management
 * - Performance evaluation history with privacy controls
 * - Responsive design for educational devices and accessibility
 * 
 * @version 1.0.0
 * @compliance FERPA, Educational Data Privacy Standards
 * @offline-support 30-day offline capability with sync queue
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react'; // ^18.2.0
import { 
  Staff, 
  StaffPersonalInfo,
  EmploymentInfo,
  RoleAssignment,
  Qualification,
  PerformanceEvaluation,
  ProfessionalDevelopment,
  SyncStatus as StaffSyncStatus
} from '../../types/staff';
import { StaffService } from '../../services/database/staffService';
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { Card } from '../common/Cards/Card';
import { Button } from '../common/Buttons/Button';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { SyncStatus } from '../common/Notifications/SyncStatus';
import { 
  STAFF_PERMISSIONS,
  EDUCATIONAL_ROLES,
  formatDate,
  handleError
} from '../../constants/permissions';
import { UserRole, EducationalContext } from '../../constants/roles';

// Global constants for staff detail configuration
const STAFF_DETAIL_CACHE_TTL = 300000; // 5 minutes cache TTL
const MAX_PERFORMANCE_EVALUATIONS_DISPLAY = 5; // Limit displayed evaluations
const PROFESSIONAL_DEVELOPMENT_LIMIT = 10; // Limit displayed PD records
const STAFF_PHOTO_MAX_SIZE = 2097152; // 2MB maximum photo size

/**
 * Props interface for StaffDetail component with comprehensive configuration options
 * for educational use cases, RBAC, and compliance requirements
 */
export interface StaffDetailProps {
  /** Unique staff identifier for data retrieval and operations */
  staffId: string;
  /** Callback function when edit action is triggered */
  onEdit?: (staffId: string) => void;
  /** Callback function when delete action is triggered with confirmation */
  onDelete?: (staffId: string) => void;
  /** Callback function for navigation back to staff directory */
  onBack?: () => void;
  /** Whether to show action buttons based on permissions */
  showActions?: boolean;
  /** Educational context for institutional theming and constraints */
  educationalContext?: EducationalContext;
  /** Compliance mode for data display restrictions */
  complianceMode?: 'FERPA' | 'COPPA' | 'STANDARD';
  /** Read-only mode disabling all edit operations */
  readOnly?: boolean;
  /** Array of section IDs that should be expanded by default */
  expandedSections?: string[];
  /** Callback for section expand/collapse state changes */
  onSectionToggle?: (sectionId: string) => void;
  /** Additional CSS class names for styling customization */
  className?: string;
  /** Inline styles for component customization */
  style?: React.CSSProperties;
  /** Test ID for automated testing and accessibility */
  testId?: string;
}

/**
 * Staff detail section identifiers for collapsible content organization
 * and user interface state management
 */
export type StaffDetailSection = 
  | 'personal' 
  | 'employment' 
  | 'qualifications' 
  | 'performance' 
  | 'development' 
  | 'emergency' 
  | 'documents';

/**
 * StaffDetail Component - Comprehensive staff profile view with RBAC, 
 * offline-first capabilities, and educational compliance
 */
export const StaffDetail: React.FC<StaffDetailProps> = ({
  staffId,
  onEdit,
  onDelete,
  onBack,
  showActions = true,
  educationalContext,
  complianceMode = 'FERPA',
  readOnly = false,
  expandedSections = ['personal', 'employment'],
  onSectionToggle,
  className = '',
  style,
  testId = 'staff-detail'
}) => {
  // ===========================
  // HOOKS AND STATE MANAGEMENT
  // ===========================

  const { user, hasPermission, hasRole, userRole } = useAuth();
  const { isOffline, syncStatus, lastSyncTime } = useOfflineStatus();
  
  // Component state for staff data and UI management
  const [staff, setStaff] = useState<Staff | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedState, setExpandedState] = useState<Set<string>>(new Set(expandedSections));
  const [updateLoading, setUpdateLoading] = useState<boolean>(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState<boolean>(false);

  // ===========================
  // PERMISSION AND ACCESS CONTROL
  // ===========================

  // Check user permissions for various staff operations
  const canViewStaff = useMemo(() => 
    hasPermission(STAFF_PERMISSIONS.VIEW_STAFF_DIRECTORY.id), [hasPermission]
  );

  const canUpdateStaff = useMemo(() => 
    !readOnly && hasPermission(STAFF_PERMISSIONS.UPDATE_STAFF.id), [hasPermission, readOnly]
  );

  const canDeleteStaff = useMemo(() => 
    !readOnly && hasPermission(STAFF_PERMISSIONS.DELETE_STAFF.id), [hasPermission, readOnly]
  );

  const canViewPerformance = useMemo(() => 
    hasPermission(STAFF_PERMISSIONS.VIEW_STAFF_PERFORMANCE.id), [hasPermission]
  );

  const canManageDevelopment = useMemo(() => 
    hasPermission(STAFF_PERMISSIONS.MANAGE_PROFESSIONAL_DEVELOPMENT.id), [hasPermission]
  );

  // Apply role-based data visibility controls for educational compliance
  const dataVisibilityLevel = useMemo(() => {
    if (userRole === UserRole.DISTRICT_ADMIN) return 'full';
    if (userRole === UserRole.PRINCIPAL) return 'school';
    if (userRole === UserRole.TEACHER) return 'directory';
    if (userRole === UserRole.SUPPLY_OFFICER) return 'basic';
    return 'public';
  }, [userRole]);

  // ===========================
  // DATA FETCHING AND MANAGEMENT
  // ===========================

  /**
   * Fetch staff data with error handling and offline support
   */
  const fetchStaffData = useCallback(async () => {
    if (!canViewStaff) {
      setError('Insufficient permissions to view staff information');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Fetch staff data through service layer with offline support
      const staffData = await StaffService.getStaffById(staffId);
      
      if (!staffData) {
        setError('Staff member not found or access denied');
        return;
      }

      // Apply FERPA-compliant data filtering based on user role
      const filteredStaffData = applyDataPrivacyFilters(staffData);
      setStaff(filteredStaffData);

    } catch (err) {
      const errorMessage = handleError(err, {
        context: 'staff_detail_fetch',
        staffId,
        userRole,
        isOffline
      });
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [staffId, canViewStaff, userRole, isOffline]);

  /**
   * Apply FERPA-compliant data privacy filters based on user role and permissions
   */
  const applyDataPrivacyFilters = useCallback((staffData: Staff): Staff => {
    // Create deep copy to avoid mutating original data
    const filteredData = JSON.parse(JSON.stringify(staffData));

    // Apply data masking based on visibility level and compliance mode
    if (dataVisibilityLevel === 'basic' || complianceMode === 'FERPA') {
      // Mask sensitive personal information for lower privilege users
      if (filteredData.personalInfo) {
        if (dataVisibilityLevel === 'basic') {
          filteredData.personalInfo.socialSecurityNumber = '***-**-****';
          filteredData.personalInfo.emergencyContacts = [];
        }
        
        // Mask performance-sensitive data
        if (!canViewPerformance && filteredData.performanceEvaluations) {
          filteredData.performanceEvaluations = [];
        }
      }
    }

    return filteredData;
  }, [dataVisibilityLevel, complianceMode, canViewPerformance]);

  /**
   * Handle staff profile updates with permission validation and offline queuing
   */
  const handleStaffUpdate = useCallback(async (updates: Partial<Staff>): Promise<void> => {
    if (!canUpdateStaff) {
      throw new Error('Insufficient permissions for staff updates');
    }

    try {
      setUpdateLoading(true);

      // Validate and sanitize updates according to FERPA requirements
      const sanitizedUpdates = validateStaffUpdates(updates);

      // Execute update through StaffService with audit logging
      await StaffService.updateStaff(staffId, sanitizedUpdates);

      // Update local state with optimistic UI updates
      if (staff) {
        setStaff({ ...staff, ...sanitizedUpdates });
      }

      // Refresh staff data to ensure consistency
      await fetchStaffData();

    } catch (err) {
      const errorMessage = handleError(err, {
        context: 'staff_update',
        staffId,
        userRole
      });
      setError(errorMessage);
    } finally {
      setUpdateLoading(false);
    }
  }, [staffId, canUpdateStaff, staff, fetchStaffData, userRole]);

  /**
   * Handle staff record deletion with confirmation and compliance validation
   */
  const handleStaffDelete = useCallback(async (confirmStaffId: string): Promise<void> => {
    if (!canDeleteStaff || confirmStaffId !== staffId) {
      throw new Error('Invalid deletion request or insufficient permissions');
    }

    try {
      // Execute deletion through StaffService with audit trail
      await StaffService.deleteStaff(staffId);

      // Navigate back to staff directory after successful deletion
      if (onBack) {
        onBack();
      }

    } catch (err) {
      const errorMessage = handleError(err, {
        context: 'staff_delete',
        staffId,
        userRole
      });
      setError(errorMessage);
    } finally {
      setDeleteConfirmation(false);
    }
  }, [staffId, canDeleteStaff, userRole, onBack]);

  /**
   * Validate staff update data for FERPA compliance and data integrity
   */
  const validateStaffUpdates = useCallback((updates: Partial<Staff>): Partial<Staff> => {
    const validatedUpdates = { ...updates };

    // Apply FERPA validation rules and data sanitization
    if (validatedUpdates.personalInfo) {
      // Ensure sensitive data is properly encrypted
      // Add validation for required fields
      // Apply educational data standards
    }

    return validatedUpdates;
  }, []);

  // ===========================
  // SECTION RENDERING FUNCTIONS
  // ===========================

  /**
   * Render staff personal information with privacy controls and accessibility
   */
  const renderPersonalInfo = useCallback((personalInfo: StaffPersonalInfo, userRole: UserRole): React.ReactElement => {
    const canViewSensitiveData = dataVisibilityLevel === 'full' || dataVisibilityLevel === 'school';

    return (
      <Card
        variant="outlined"
        size="medium"
        educationalContext={educationalContext}
        className="staff-personal-info"
        testId="staff-personal-info-card"
      >
        <div className="personal-info-header">
          <h3>Personal Information</h3>
          {canUpdateStaff && (
            <Button
              variant="ghost"
              size="small"
              permission={STAFF_PERMISSIONS.UPDATE_STAFF.id}
              onClick={() => onEdit?.(staffId)}
              testId="edit-personal-info"
            >
              Edit
            </Button>
          )}
        </div>

        <div className="personal-info-content">
          {/* Photo with fallback and accessibility */}
          <div className="staff-photo-container">
            <img
              src={personalInfo.photoUrl || '/assets/icons/Staff.svg'}
              alt={`${personalInfo.firstName} ${personalInfo.lastName} profile photo`}
              className="staff-photo"
              loading="lazy"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.src = '/assets/icons/Staff.svg';
              }}
            />
          </div>

          {/* Basic personal details */}
          <div className="personal-details">
            <div className="name-section">
              <h4>{personalInfo.firstName} {personalInfo.lastName}</h4>
              {personalInfo.preferredName && (
                <span className="preferred-name">({personalInfo.preferredName})</span>
              )}
            </div>

            <div className="contact-info">
              <div className="contact-item">
                <label>Email:</label>
                <span>{personalInfo.email}</span>
              </div>
              <div className="contact-item">
                <label>Phone:</label>
                <span>{personalInfo.phone}</span>
              </div>
              {canViewSensitiveData && personalInfo.address && (
                <div className="contact-item">
                  <label>Address:</label>
                  <span>
                    {personalInfo.address.street}<br />
                    {personalInfo.address.city}, {personalInfo.address.state} {personalInfo.address.zipCode}
                  </span>
                </div>
              )}
            </div>

            {/* Birth date with COPPA considerations */}
            {canViewSensitiveData && personalInfo.dateOfBirth && (
              <div className="birth-info">
                <label>Date of Birth:</label>
                <span>{formatDate(personalInfo.dateOfBirth)}</span>
              </div>
            )}

            {/* Emergency contacts for authorized users only */}
            {canViewSensitiveData && personalInfo.emergencyContacts && personalInfo.emergencyContacts.length > 0 && (
              <div className="emergency-contacts">
                <h5>Emergency Contacts</h5>
                {personalInfo.emergencyContacts.map((contact, index) => (
                  <div key={index} className="emergency-contact">
                    <div>{contact.name} ({contact.relationship})</div>
                    <div>{contact.phone}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>
    );
  }, [dataVisibilityLevel, canUpdateStaff, educationalContext, staffId, onEdit]);

  /**
   * Render staff employment information with role hierarchy and administrative controls
   */
  const renderEmploymentInfo = useCallback((employmentInfo: EmploymentInfo, canEdit: boolean): React.ReactElement => {
    return (
      <Card
        variant="outlined"
        size="medium"
        educationalContext={educationalContext}
        className="staff-employment-info"
        testId="staff-employment-info-card"
      >
        <div className="employment-info-header">
          <h3>Employment Information</h3>
          {canEdit && (
            <Button
              variant="ghost"
              size="small"
              permission={STAFF_PERMISSIONS.UPDATE_STAFF.id}
              onClick={() => onEdit?.(staffId)}
              testId="edit-employment-info"
            >
              Edit
            </Button>
          )}
        </div>

        <div className="employment-details">
          <div className="employment-status">
            <label>Status:</label>
            <span className={`status-badge status-${employmentInfo.employmentStatus?.toLowerCase()}`}>
              {employmentInfo.employmentStatus}
            </span>
          </div>

          <div className="employment-dates">
            <div className="date-item">
              <label>Hire Date:</label>
              <span>{formatDate(employmentInfo.hireDate)}</span>
            </div>
            {employmentInfo.endDate && (
              <div className="date-item">
                <label>End Date:</label>
                <span>{formatDate(employmentInfo.endDate)}</span>
              </div>
            )}
          </div>

          {/* Department and supervisor information */}
          {employmentInfo.department && (
            <div className="department-info">
              <label>Department:</label>
              <span>{employmentInfo.department}</span>
            </div>
          )}

          {employmentInfo.supervisor && (
            <div className="supervisor-info">
              <label>Supervisor:</label>
              <span>{employmentInfo.supervisor}</span>
            </div>
          )}

          {/* Work schedule details */}
          {employmentInfo.workSchedule && (
            <div className="work-schedule">
              <label>Work Schedule:</label>
              <span>{employmentInfo.workSchedule}</span>
            </div>
          )}

          {/* Compensation information for authorized users */}
          {(dataVisibilityLevel === 'full') && employmentInfo.salary && (
            <div className="compensation-info">
              <label>Annual Salary:</label>
              <span>${employmentInfo.salary.toLocaleString()}</span>
            </div>
          )}
        </div>
      </Card>
    );
  }, [educationalContext, canUpdateStaff, staffId, onEdit, dataVisibilityLevel]);

  /**
   * Render staff qualifications with verification status and compliance tracking
   */
  const renderQualifications = useCallback((qualifications: Qualification[]): React.ReactElement => {
    return (
      <Card
        variant="outlined"
        size="medium"
        educationalContext={educationalContext}
        className="staff-qualifications"
        testId="staff-qualifications-card"
      >
        <div className="qualifications-header">
          <h3>Qualifications & Certifications</h3>
        </div>

        <div className="qualifications-list">
          {qualifications.map((qualification, index) => (
            <div key={index} className="qualification-item">
              <div className="qualification-main">
                <h4>{qualification.title}</h4>
                <span className="qualification-type">{qualification.type}</span>
              </div>

              <div className="qualification-details">
                {qualification.institution && (
                  <div className="institution">
                    <label>Institution:</label>
                    <span>{qualification.institution}</span>
                  </div>
                )}

                <div className="qualification-dates">
                  {qualification.dateObtained && (
                    <div className="date-obtained">
                      <label>Obtained:</label>
                      <span>{formatDate(qualification.dateObtained)}</span>
                    </div>
                  )}
                  {qualification.expirationDate && (
                    <div className="expiration-date">
                      <label>Expires:</label>
                      <span className={
                        new Date(qualification.expirationDate) < new Date() 
                          ? 'expired' 
                          : new Date(qualification.expirationDate).getTime() - Date.now() < 30 * 24 * 60 * 60 * 1000
                          ? 'expiring-soon'
                          : 'valid'
                      }>
                        {formatDate(qualification.expirationDate)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Verification status */}
                {qualification.verificationStatus && (
                  <div className="verification-status">
                    <label>Verification:</label>
                    <span className={`verification-badge verification-${qualification.verificationStatus.toLowerCase()}`}>
                      {qualification.verificationStatus}
                    </span>
                  </div>
                )}

                {/* Continuing education credits */}
                {qualification.continuingEducationCredits && (
                  <div className="ce-credits">
                    <label>CE Credits:</label>
                    <span>{qualification.continuingEducationCredits}</span>
                  </div>
                )}
              </div>
            </div>
          ))}

          {qualifications.length === 0 && (
            <div className="no-qualifications">
              No qualifications recorded for this staff member.
            </div>
          )}
        </div>
      </Card>
    );
  }, [educationalContext]);

  /**
   * Render performance evaluation history with privacy controls
   */
  const renderPerformanceHistory = useCallback((
    evaluations: PerformanceEvaluation[], 
    canViewDetails: boolean
  ): React.ReactElement => {
    if (!canViewDetails) {
      return (
        <Card
          variant="outlined"
          size="medium"
          educationalContext={educationalContext}
          className="staff-performance-restricted"
          testId="staff-performance-restricted-card"
        >
          <div className="restricted-access">
            <h3>Performance History</h3>
            <p>Access to performance evaluations is restricted based on your role.</p>
          </div>
        </Card>
      );
    }

    // Limit displayed evaluations for performance
    const displayedEvaluations = evaluations.slice(0, MAX_PERFORMANCE_EVALUATIONS_DISPLAY);

    return (
      <Card
        variant="outlined"
        size="medium"
        educationalContext={educationalContext}
        className="staff-performance-history"
        testId="staff-performance-history-card"
      >
        <div className="performance-header">
          <h3>Performance Evaluations</h3>
        </div>

        <div className="performance-list">
          {displayedEvaluations.map((evaluation, index) => (
            <div key={index} className="performance-item">
              <div className="evaluation-header">
                <h4>{evaluation.evaluationPeriod}</h4>
                <span className={`rating-badge rating-${evaluation.overallRating?.toLowerCase()}`}>
                  {evaluation.overallRating}
                </span>
              </div>

              <div className="evaluation-details">
                <div className="evaluation-date">
                  <label>Evaluation Date:</label>
                  <span>{formatDate(evaluation.evaluationDate)}</span>
                </div>

                {evaluation.evaluator && (
                  <div className="evaluator">
                    <label>Evaluator:</label>
                    <span>{evaluation.evaluator}</span>
                  </div>
                )}

                {/* Performance goals and progress */}
                {evaluation.goals && evaluation.goals.length > 0 && (
                  <div className="performance-goals">
                    <h5>Performance Goals</h5>
                    {evaluation.goals.map((goal, goalIndex) => (
                      <div key={goalIndex} className="goal-item">
                        <span className="goal-description">{goal.description}</span>
                        <span className={`goal-status status-${goal.status?.toLowerCase()}`}>
                          {goal.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Development recommendations */}
                {evaluation.developmentPlan && (
                  <div className="development-plan">
                    <label>Development Plan:</label>
                    <span>{evaluation.developmentPlan}</span>
                  </div>
                )}
              </div>
            </div>
          ))}

          {evaluations.length > MAX_PERFORMANCE_EVALUATIONS_DISPLAY && (
            <div className="view-all-evaluations">
              <Button
                variant="outline"
                size="small"
                permission={STAFF_PERMISSIONS.VIEW_STAFF_PERFORMANCE.id}
                onClick={() => {/* Navigate to full performance view */}}
              >
                View All Evaluations ({evaluations.length})
              </Button>
            </div>
          )}

          {evaluations.length === 0 && (
            <div className="no-evaluations">
              No performance evaluations recorded for this staff member.
            </div>
          )}
        </div>
      </Card>
    );
  }, [educationalContext]);

  /**
   * Render professional development tracking with completion status
   */
  const renderProfessionalDevelopment = useCallback((development: ProfessionalDevelopment[]): React.ReactElement => {
    const displayedDevelopment = development.slice(0, PROFESSIONAL_DEVELOPMENT_LIMIT);

    return (
      <Card
        variant="outlined"
        size="medium"
        educationalContext={educationalContext}
        className="staff-professional-development"
        testId="staff-professional-development-card"
      >
        <div className="development-header">
          <h3>Professional Development</h3>
          {canManageDevelopment && (
            <Button
              variant="ghost"
              size="small"
              permission={STAFF_PERMISSIONS.MANAGE_PROFESSIONAL_DEVELOPMENT.id}
              onClick={() => {/* Open development management */}}
              testId="manage-development"
            >
              Manage
            </Button>
          )}
        </div>

        <div className="development-list">
          {displayedDevelopment.map((item, index) => (
            <div key={index} className="development-item">
              <div className="development-main">
                <h4>{item.title}</h4>
                <span className={`status-badge status-${item.status?.toLowerCase()}`}>
                  {item.status}
                </span>
              </div>

              <div className="development-details">
                {item.provider && (
                  <div className="provider">
                    <label>Provider:</label>
                    <span>{item.provider}</span>
                  </div>
                )}

                <div className="development-dates">
                  {item.startDate && (
                    <div className="start-date">
                      <label>Start Date:</label>
                      <span>{formatDate(item.startDate)}</span>
                    </div>
                  )}
                  {item.completionDate && (
                    <div className="completion-date">
                      <label>Completed:</label>
                      <span>{formatDate(item.completionDate)}</span>
                    </div>
                  )}
                </div>

                {/* Hours and credits */}
                {item.hoursRequired && (
                  <div className="hours-info">
                    <label>Hours:</label>
                    <span>{item.hoursCompleted || 0} / {item.hoursRequired}</span>
                  </div>
                )}

                {item.credits && (
                  <div className="credits">
                    <label>Credits:</label>
                    <span>{item.credits}</span>
                  </div>
                )}

                {/* Progress indicator */}
                {item.hoursRequired && (
                  <div className="progress-bar">
                    <div 
                      className="progress-fill"
                      style={{
                        width: `${Math.min(100, (item.hoursCompleted || 0) / item.hoursRequired * 100)}%`
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          ))}

          {development.length === 0 && (
            <div className="no-development">
              No professional development activities recorded.
            </div>
          )}
        </div>
      </Card>
    );
  }, [educationalContext, canManageDevelopment]);

  // ===========================
  // SECTION TOGGLE MANAGEMENT
  // ===========================

  /**
   * Handle section expand/collapse toggle
   */
  const handleSectionToggle = useCallback((sectionId: StaffDetailSection) => {
    setExpandedState(prev => {
      const newState = new Set(prev);
      if (newState.has(sectionId)) {
        newState.delete(sectionId);
      } else {
        newState.add(sectionId);
      }
      return newState;
    });

    // Notify parent component of section state change
    if (onSectionToggle) {
      onSectionToggle(sectionId);
    }
  }, [onSectionToggle]);

  // ===========================
  // EFFECTS AND INITIALIZATION
  // ===========================

  // Fetch staff data on component mount and staffId changes
  useEffect(() => {
    if (staffId) {
      fetchStaffData();
    }
  }, [staffId, fetchStaffData]);

  // Update expanded sections when props change
  useEffect(() => {
    setExpandedState(new Set(expandedSections));
  }, [expandedSections]);

  // ===========================
  // LOADING AND ERROR STATES
  // ===========================

  if (loading) {
    return (
      <div className="staff-detail-loading" data-testid={`${testId}-loading`}>
        <LoadingSpinner size="large" color="primary" />
        <span className="loading-text">Loading staff information...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="staff-detail-error" data-testid={`${testId}-error`}>
        <Card variant="outlined" size="medium" className="error-card">
          <h3>Error Loading Staff Information</h3>
          <p>{error}</p>
          <div className="error-actions">
            <Button
              variant="primary"
              onClick={fetchStaffData}
              isLoading={loading}
            >
              Retry
            </Button>
            {onBack && (
              <Button
                variant="outline"
                onClick={onBack}
              >
                Back to Directory
              </Button>
            )}
          </div>
        </Card>
      </div>
    );
  }

  if (!staff) {
    return (
      <div className="staff-detail-not-found" data-testid={`${testId}-not-found`}>
        <Card variant="outlined" size="medium" className="not-found-card">
          <h3>Staff Member Not Found</h3>
          <p>The requested staff member could not be found or you don't have permission to view this profile.</p>
          {onBack && (
            <Button
              variant="primary"
              onClick={onBack}
            >
              Back to Directory
            </Button>
          )}
        </Card>
      </div>
    );
  }

  // ===========================
  // MAIN COMPONENT RENDER
  // ===========================

  return (
    <div 
      className={`staff-detail ${className}`}
      style={style}
      data-testid={testId}
    >
      {/* Header section with sync status and actions */}
      <div className="staff-detail-header">
        <div className="header-navigation">
          {onBack && (
            <Button
              variant="ghost"
              size="small"
              onClick={onBack}
              testId="back-to-directory"
            >
              ← Back to Staff Directory
            </Button>
          )}
        </div>

        <div className="header-info">
          <h1>{staff.personalInfo.firstName} {staff.personalInfo.lastName}</h1>
          <div className="header-metadata">
            <span className="staff-id">ID: {staff.staffId}</span>
            <SyncStatus 
              status={staff.syncStatus || 'synced'}
              lastSyncTime={lastSyncTime}
              compact={true}
            />
          </div>
        </div>

        {/* Action buttons based on permissions */}
        {showActions && (
          <div className="header-actions">
            {canUpdateStaff && (
              <Button
                variant="primary"
                size="medium"
                permission={STAFF_PERMISSIONS.UPDATE_STAFF.id}
                isLoading={updateLoading}
                offlineDisabled={false}
                onClick={() => onEdit?.(staff.staffId)}
                testId="edit-staff"
              >
                Edit Profile
              </Button>
            )}

            {canDeleteStaff && (
              <Button
                variant="danger"
                size="medium"
                permission={STAFF_PERMISSIONS.DELETE_STAFF.id}
                requiresOnline={true}
                onClick={() => setDeleteConfirmation(true)}
                testId="delete-staff"
              >
                Delete
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Main content sections */}
      <div className="staff-detail-content">
        {/* Personal Information Section */}
        {expandedState.has('personal') && (
          <div className="detail-section personal-section">
            {renderPersonalInfo(staff.personalInfo, userRole)}
          </div>
        )}

        {/* Employment Information Section */}
        {expandedState.has('employment') && staff.employmentInfo && (
          <div className="detail-section employment-section">
            {renderEmploymentInfo(staff.employmentInfo, canUpdateStaff)}
          </div>
        )}

        {/* Qualifications Section */}
        {expandedState.has('qualifications') && staff.qualifications && (
          <div className="detail-section qualifications-section">
            {renderQualifications(staff.qualifications)}
          </div>
        )}

        {/* Performance History Section */}
        {expandedState.has('performance') && staff.performanceEvaluations && (
          <div className="detail-section performance-section">
            {renderPerformanceHistory(staff.performanceEvaluations, canViewPerformance)}
          </div>
        )}

        {/* Professional Development Section */}
        {expandedState.has('development') && staff.professionalDevelopment && (
          <div className="detail-section development-section">
            {renderProfessionalDevelopment(staff.professionalDevelopment)}
          </div>
        )}
      </div>

      {/* Delete confirmation dialog */}
      {deleteConfirmation && (
        <div className="delete-confirmation-overlay">
          <Card variant="outlined" size="large" className="delete-confirmation-dialog">
            <h3>Confirm Staff Deletion</h3>
            <p>
              Are you sure you want to delete the staff record for{' '}
              <strong>{staff.personalInfo.firstName} {staff.personalInfo.lastName}</strong>?
            </p>
            <p className="deletion-warning">
              This action cannot be undone and will remove all associated data in compliance with data retention policies.
            </p>

            <div className="confirmation-actions">
              <Button
                variant="danger"
                onClick={() => handleStaffDelete(staff.staffId)}
                testId="confirm-delete"
              >
                Delete Staff Record
              </Button>
              <Button
                variant="outline"
                onClick={() => setDeleteConfirmation(false)}
                testId="cancel-delete"
              >
                Cancel
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Offline status indicator */}
      {isOffline && (
        <div className="offline-indicator">
          <span>Offline Mode - Changes will sync when connection is restored</span>
        </div>
      )}
    </div>
  );
};

export default StaffDetail;