// Educational Role Setup Component for School Management System Progressive Web Application
// Step 2 of 4-step onboarding flow with comprehensive RBAC integration, permission preview,
// educational context awareness, and WCAG 2.1 AA accessibility compliance

import React, { useState, useEffect, useCallback, useMemo } from 'react'; // ^18.2.0 - Core React functionality
import { clsx } from 'clsx'; // ^2.0.0 - Conditional CSS class composition

// Internal component imports
import { RoleSelector } from '../auth/RoleSelector';
import { Button } from '../common/Buttons/Button';
import { Alert } from '../common/Notifications/Alert';
import { Card } from '../common/Cards/Card';

// Hook imports for core functionality
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../contexts/ThemeContext';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Type imports for educational RBAC system
import { UserRole } from '../../types/auth';

// Constants and utilities imports
import { EDUCATIONAL_ROLES, validateRoleConstraints } from '../../constants/roles';
import { formatDisplayValue } from '../../utils/formatting';

// Global constants for role setup configuration
const ROLE_SETUP_STEP_NUMBER = 2; // Step 2 of 4 in the onboarding flow
const ROLE_SELECTION_TIMEOUT = 300000; // 5-minute timeout for role selection in onboarding
const EDUCATIONAL_ROLE_COUNT = 4; // Number of available educational roles
const PERMISSION_PREVIEW_ITEMS = 5; // Maximum number of permission items to display in preview
const ROLE_VALIDATION_DEBOUNCE = 500; // Debounce delay for role validation in milliseconds

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Props interface for RoleSetup component with educational context and onboarding configuration
 */
export interface RoleSetupProps {
  /** Callback function when role is selected with educational context */
  onRoleSelected: (role: UserRole, context: EducationalContext) => void;
  /** Callback function for back navigation to previous onboarding step */
  onBack: () => void;
  /** Currently selected role (controlled component support) */
  selectedRole?: UserRole | null;
  /** Educational context for role-specific customization */
  educationalContext?: EducationalContext | null;
  /** Whether role selection can be changed (default: true) */
  allowRoleChange?: boolean;
  /** Whether to show permission preview for selected role (default: true) */
  showPermissionPreview?: boolean;
  /** Whether to enable role constraint validation (default: true) */
  enableValidation?: boolean;
  /** Additional CSS classes for styling customization */
  className?: string;
  /** Test ID for automated testing support */
  testId?: string;
}

/**
 * Educational context interface for school-specific role configuration
 */
export interface EducationalContext {
  /** Unique identifier for the educational institution */
  schoolId: string;
  /** Display name of the educational institution */
  schoolName: string;
  /** District identifier (null for independent schools) */
  districtId: string | null;
  /** Current academic year in YYYY-YYYY format */
  academicYear: string;
  /** Type of educational institution */
  institutionType: 'elementary' | 'middle' | 'high' | 'combined';
  /** Compliance requirements applicable to the institution */
  complianceRequirements: ComplianceLevel[];
  /** Role-specific configuration settings */
  roleSpecificSettings: Record<string, any>;
}

/**
 * Role preview content interface for educational role information display
 */
export interface RolePreviewContent {
  /** Display name of the educational role */
  roleName: string;
  /** Detailed description of role responsibilities */
  description: string;
  /** List of key capabilities and permissions */
  capabilities: string[];
  /** List of access restrictions and limitations */
  restrictions: string[];
  /** Summary of data access levels for different categories */
  dataAccess: DataAccessSummary;
  /** Compliance level requirements for the role */
  complianceLevel: ComplianceLevel;
  /** Example workflows for the educational role */
  workflowExamples: string[];
}

/**
 * Step progress interface for onboarding flow tracking
 */
export interface StepProgress {
  /** Current step number in the onboarding flow */
  currentStep: number;
  /** Total number of steps in the onboarding flow */
  totalSteps: number;
  /** Completion percentage (0-100) */
  completionPercentage: number;
  /** Screen reader accessible progress text */
  accessibilityText: string;
  /** Name of the next step for user guidance */
  nextStepName: string;
  /** Whether user can proceed to the next step */
  canProceed: boolean;
}

/**
 * Data access summary interface for role-based data access communication
 */
export interface DataAccessSummary {
  /** Level of access to student data */
  studentData: 'full' | 'assigned' | 'basic' | 'none';
  /** Level of access to staff data */
  staffData: 'full' | 'department' | 'profile' | 'none';
  /** Level of access to supply data */
  supplyData: 'full' | 'allocated' | 'view' | 'none';
  /** Level of access to infrastructure data */
  infrastructureData: 'full' | 'facility' | 'view' | 'none';
  /** Level of access to reporting functions */
  reportAccess: 'all' | 'school' | 'class' | 'none';
  /** Whether user has access to audit logs */
  auditAccess: boolean;
}

/**
 * Compliance level enumeration for educational data protection
 */
export enum ComplianceLevel {
  FERPA = 'ferpa',
  COPPA = 'coppa',
  BASIC = 'basic',
  ENHANCED = 'enhanced'
}

/**
 * Validation error interface for role selection feedback
 */
interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

// =============================================================================
// MAIN COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Educational role setup component for onboarding flow step 2 with comprehensive RBAC integration,
 * permission preview, educational context awareness, and WCAG 2.1 AA accessibility compliance
 */
export const RoleSetup: React.FC<RoleSetupProps> = ({
  onRoleSelected,
  onBack,
  selectedRole: initialSelectedRole = null,
  educationalContext = null,
  allowRoleChange = true,
  showPermissionPreview = true,
  enableValidation = true,
  className = '',
  testId = 'role-setup'
}) => {
  // =============================================================================
  // STATE MANAGEMENT
  // =============================================================================

  // Local component state for role selection and validation
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(initialSelectedRole);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [isValidRole, setIsValidRole] = useState<boolean>(false);
  const [rolePreviewContent, setRolePreviewContent] = useState<RolePreviewContent | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // =============================================================================
  // HOOK INTEGRATIONS
  // =============================================================================

  // Authentication context for role assignment and user management
  const { setUserRole, user, isLoading: authLoading } = useAuth();

  // Theme context for educational design system and role-based styling
  const { currentTheme, educationalRole } = useTheme();

  // Offline status for PWA functionality and user feedback
  const { isOffline, offlineCapabilities } = useOfflineStatus();

  // =============================================================================
  // COMPUTED STATE AND MEMOIZED VALUES
  // =============================================================================

  /**
   * Calculate onboarding step progress for accessibility and user guidance
   */
  const stepProgress = useMemo<StepProgress>(() => {
    const completionPercentage = selectedRole && isValidRole ? 50 : 25;
    const canProceed = Boolean(selectedRole && isValidRole && validationErrors.length === 0);
    
    return {
      currentStep: ROLE_SETUP_STEP_NUMBER,
      totalSteps: 4,
      completionPercentage,
      accessibilityText: `Step ${ROLE_SETUP_STEP_NUMBER} of 4: Role Selection. ${completionPercentage}% complete.`,
      nextStepName: 'Offline Tutorial',
      canProceed
    };
  }, [selectedRole, isValidRole, validationErrors.length]);

  /**
   * Determine whether user can proceed to next step based on validation
   */
  const canProceedToNext = useMemo<boolean>(() => {
    return Boolean(
      selectedRole && 
      isValidRole && 
      validationErrors.length === 0 && 
      !isLoading && 
      !authLoading
    );
  }, [selectedRole, isValidRole, validationErrors.length, isLoading, authLoading]);

  /**
   * Enhanced educational context with role-specific information
   */
  const educationalContextForRole = useMemo<EducationalContext>(() => {
    const baseContext: EducationalContext = educationalContext || {
      schoolId: 'default-school',
      schoolName: 'Educational Institution',
      districtId: null,
      academicYear: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
      institutionType: 'combined',
      complianceRequirements: [ComplianceLevel.FERPA, ComplianceLevel.BASIC],
      roleSpecificSettings: {}
    };

    // Enhance context with role-specific settings when role is selected
    if (selectedRole && EDUCATIONAL_ROLES[selectedRole]) {
      const roleDefinition = EDUCATIONAL_ROLES[selectedRole];
      return {
        ...baseContext,
        roleSpecificSettings: {
          ...baseContext.roleSpecificSettings,
          permissions: roleDefinition.permissions,
          constraints: roleDefinition.constraints,
          educationalContext: roleDefinition.educationalContext,
          complianceLevel: roleDefinition.complianceLevel
        }
      };
    }

    return baseContext;
  }, [educationalContext, selectedRole]);

  // =============================================================================
  // ROLE SELECTION AND VALIDATION LOGIC
  // =============================================================================

  /**
   * Generate comprehensive role preview content for user education and decision-making
   */
  const generateRolePreviewContent = useCallback((role: UserRole | null): RolePreviewContent | null => {
    if (!role || !EDUCATIONAL_ROLES[role]) {
      return null;
    }

    const roleDefinition = EDUCATIONAL_ROLES[role];

    // Generate human-readable capability descriptions
    const capabilities = roleDefinition.permissions.slice(0, PERMISSION_PREVIEW_ITEMS).map(permission => 
      formatDisplayValue(permission, 'permission')
    );

    // Generate access restriction summaries
    const restrictions = roleDefinition.constraints.map(constraint => 
      formatDisplayValue(constraint.description, 'constraint')
    );

    // Create comprehensive data access summary
    const dataAccess: DataAccessSummary = {
      studentData: role === UserRole.PRINCIPAL || role === UserRole.DISTRICT_ADMIN ? 'full' : 
                   role === UserRole.TEACHER ? 'assigned' : 'basic',
      staffData: role === UserRole.PRINCIPAL || role === UserRole.DISTRICT_ADMIN ? 'full' : 'profile',
      supplyData: role === UserRole.SUPPLY_OFFICER ? 'full' : 
                  role === UserRole.PRINCIPAL || role === UserRole.DISTRICT_ADMIN ? 'view' : 'none',
      infrastructureData: role === UserRole.PRINCIPAL || role === UserRole.DISTRICT_ADMIN ? 'full' : 'view',
      reportAccess: role === UserRole.DISTRICT_ADMIN ? 'all' : 
                    role === UserRole.PRINCIPAL ? 'school' : 
                    role === UserRole.TEACHER ? 'class' : 'none',
      auditAccess: role === UserRole.PRINCIPAL || role === UserRole.DISTRICT_ADMIN
    };

    // Generate role-specific workflow examples
    const workflowExamples = roleDefinition.educationalContext.workflows.slice(0, 3);

    return {
      roleName: formatDisplayValue(roleDefinition.displayName, 'roleName'),
      description: roleDefinition.description,
      capabilities,
      restrictions,
      dataAccess,
      complianceLevel: roleDefinition.complianceLevel as ComplianceLevel,
      workflowExamples
    };
  }, []);

  /**
   * Comprehensive role selection handler with validation and educational context integration
   */
  const handleRoleSelection = useCallback(async (
    newRole: UserRole | null,
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    if (!allowRoleChange) {
      return;
    }

    setIsLoading(true);
    setSelectedRole(newRole);
    setValidationErrors([]);

    try {
      if (!newRole) {
        setIsValidRole(false);
        setRolePreviewContent(null);
        return;
      }

      // Generate comprehensive permission preview
      const previewContent = generateRolePreviewContent(newRole);
      setRolePreviewContent(previewContent);

      if (enableValidation) {
        // Execute comprehensive role constraint validation
        const validationResult = await validateRoleConstraints(newRole, {
          user,
          educationalContext: educationalContextForRole,
          isOffline
        });

        if (validationResult.isValid) {
          setIsValidRole(true);
          setValidationErrors([]);
        } else {
          setIsValidRole(false);
          setValidationErrors(validationResult.errors.map(error => ({
            field: 'role',
            message: error.message,
            severity: error.severity as 'error' | 'warning' | 'info'
          })));
        }
      } else {
        // Skip validation if disabled
        setIsValidRole(true);
      }

      // Trigger accessibility announcement for role selection changes
      const announcement = `Role selected: ${EDUCATIONAL_ROLES[newRole]?.displayName || newRole}. ${
        previewContent ? `Capabilities include: ${previewContent.capabilities.slice(0, 2).join(', ')}.` : ''
      }`;
      
      // Use ARIA live region for screen reader announcement
      const liveRegion = document.getElementById('role-setup-announcements');
      if (liveRegion) {
        liveRegion.textContent = announcement;
      }

    } catch (error) {
      console.error('Role validation error:', error);
      setIsValidRole(false);
      setValidationErrors([{
        field: 'role',
        message: 'An error occurred while validating the selected role. Please try again.',
        severity: 'error'
      }]);
    } finally {
      setIsLoading(false);
    }
  }, [allowRoleChange, enableValidation, user, educationalContextForRole, isOffline, generateRolePreviewContent]);

  /**
   * Validation change handler for role selection feedback
   */
  const handleValidationChange = useCallback((isValid: boolean, errors: ValidationError[]) => {
    setIsValidRole(isValid);
    setValidationErrors(errors);

    // Trigger accessibility announcement for validation changes
    const announcement = isValid ? 
      'Role selection is valid. You can proceed to the next step.' :
      `Role selection has ${errors.length} validation ${errors.length === 1 ? 'error' : 'errors'}.`;
      
    const liveRegion = document.getElementById('role-setup-announcements');
    if (liveRegion) {
      liveRegion.textContent = announcement;
    }
  }, []);

  // =============================================================================
  // NAVIGATION HANDLERS
  // =============================================================================

  /**
   * Back navigation handler with state preservation and accessibility support
   */
  const handleBackNavigation = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    
    // Trigger accessibility announcement for navigation
    const liveRegion = document.getElementById('role-setup-announcements');
    if (liveRegion) {
      liveRegion.textContent = 'Returning to previous step in onboarding.';
    }

    onBack();
  }, [onBack]);

  /**
   * Forward navigation handler with role assignment and educational context completion
   */
  const handleNextNavigation = useCallback(async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();

    if (!canProceedToNext || !selectedRole) {
      return;
    }

    setIsLoading(true);

    try {
      // Update authentication context with selected role
      await setUserRole(selectedRole, educationalContextForRole);

      // Execute onRoleSelected callback with complete educational context
      onRoleSelected(selectedRole, educationalContextForRole);

      // Trigger accessibility announcement for successful role assignment
      const liveRegion = document.getElementById('role-setup-announcements');
      if (liveRegion) {
        liveRegion.textContent = `Role assignment complete. Proceeding to ${stepProgress.nextStepName}.`;
      }

    } catch (error) {
      console.error('Role assignment error:', error);
      setValidationErrors([{
        field: 'assignment',
        message: 'Failed to assign role. Please try again.',
        severity: 'error'
      }]);
    } finally {
      setIsLoading(false);
    }
  }, [canProceedToNext, selectedRole, educationalContextForRole, onRoleSelected, setUserRole, stepProgress.nextStepName]);

  // =============================================================================
  // RENDER HELPERS
  // =============================================================================

  /**
   * Render role preview content with educational context and accessibility
   */
  const renderRolePreview = useCallback(() => {
    if (!showPermissionPreview || !rolePreviewContent) {
      return null;
    }

    return (
      <Card
        title="Role Capabilities & Permissions"
        description="Review the capabilities and access levels for this educational role"
        className="mt-6"
        testId="role-preview-card"
      >
        <div className="space-y-4">
          {/* Role Description */}
          <div>
            <h4 className="text-sm font-semibold text-gray-900 mb-2">
              {rolePreviewContent.roleName}
            </h4>
            <p className="text-sm text-gray-600 leading-relaxed">
              {rolePreviewContent.description}
            </p>
          </div>

          {/* Key Capabilities */}
          <div>
            <h5 className="text-sm font-medium text-gray-800 mb-2">Key Capabilities</h5>
            <ul className="text-sm text-gray-600 space-y-1" role="list">
              {rolePreviewContent.capabilities.map((capability, index) => (
                <li key={index} className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-green-400 rounded-full mt-2 mr-2 flex-shrink-0" aria-hidden="true" />
                  {capability}
                </li>
              ))}
            </ul>
          </div>

          {/* Data Access Summary */}
          <div>
            <h5 className="text-sm font-medium text-gray-800 mb-2">Data Access Levels</h5>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="font-medium">Student Data:</span>
                <span className={clsx('ml-1 capitalize', {
                  'text-green-600': rolePreviewContent.dataAccess.studentData === 'full',
                  'text-blue-600': rolePreviewContent.dataAccess.studentData === 'assigned',
                  'text-gray-600': rolePreviewContent.dataAccess.studentData === 'basic' || rolePreviewContent.dataAccess.studentData === 'none'
                })}>
                  {rolePreviewContent.dataAccess.studentData}
                </span>
              </div>
              <div>
                <span className="font-medium">Staff Data:</span>
                <span className={clsx('ml-1 capitalize', {
                  'text-green-600': rolePreviewContent.dataAccess.staffData === 'full',
                  'text-blue-600': rolePreviewContent.dataAccess.staffData === 'department',
                  'text-gray-600': rolePreviewContent.dataAccess.staffData === 'profile' || rolePreviewContent.dataAccess.staffData === 'none'
                })}>
                  {rolePreviewContent.dataAccess.staffData}
                </span>
              </div>
              <div>
                <span className="font-medium">Supply Data:</span>
                <span className={clsx('ml-1 capitalize', {
                  'text-green-600': rolePreviewContent.dataAccess.supplyData === 'full',
                  'text-blue-600': rolePreviewContent.dataAccess.supplyData === 'allocated',
                  'text-gray-600': rolePreviewContent.dataAccess.supplyData === 'view' || rolePreviewContent.dataAccess.supplyData === 'none'
                })}>
                  {rolePreviewContent.dataAccess.supplyData}
                </span>
              </div>
              <div>
                <span className="font-medium">Reports:</span>
                <span className={clsx('ml-1 capitalize', {
                  'text-green-600': rolePreviewContent.dataAccess.reportAccess === 'all',
                  'text-blue-600': rolePreviewContent.dataAccess.reportAccess === 'school',
                  'text-gray-600': rolePreviewContent.dataAccess.reportAccess === 'class' || rolePreviewContent.dataAccess.reportAccess === 'none'
                })}>
                  {rolePreviewContent.dataAccess.reportAccess}
                </span>
              </div>
            </div>
          </div>

          {/* Compliance Information */}
          <div className="pt-3 border-t border-gray-200">
            <p className="text-xs text-gray-500">
              <span className="font-medium">Compliance Level:</span> {rolePreviewContent.complianceLevel.toUpperCase()}
              {rolePreviewContent.dataAccess.auditAccess && (
                <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                  Audit Access
                </span>
              )}
            </p>
          </div>
        </div>
      </Card>
    );
  }, [showPermissionPreview, rolePreviewContent]);

  /**
   * Render validation errors with educational context and accessibility
   */
  const renderValidationErrors = useCallback(() => {
    if (validationErrors.length === 0) {
      return null;
    }

    return (
      <div className="mt-4 space-y-2">
        {validationErrors.map((error, index) => (
          <Alert
            key={index}
            type={error.severity === 'error' ? 'error' : error.severity === 'warning' ? 'warning' : 'info'}
            message={error.message}
            dismissible={false}
            testId={`validation-error-${index}`}
          />
        ))}
      </div>
    );
  }, [validationErrors]);

  /**
   * Render offline status indicator with educational context
   */
  const renderOfflineStatus = useCallback(() => {
    if (!isOffline) {
      return null;
    }

    return (
      <div className="mb-4">
        <Alert
          type="info"
          message={`Role setup is available offline. ${offlineCapabilities.includes('roleSelection') ? 
            'Role assignment will sync when connection is restored.' : 
            'Limited role options available offline.'}`}
          dismissible={false}
          testId="offline-status-alert"
        />
      </div>
    );
  }, [isOffline, offlineCapabilities]);

  // =============================================================================
  // MAIN COMPONENT RENDER
  // =============================================================================

  return (
    <div 
      className={clsx(
        'max-w-4xl mx-auto p-6 space-y-6',
        currentTheme.name === 'dark' && 'bg-gray-900',
        className
      )}
      data-testid={testId}
      role="main"
      aria-labelledby="role-setup-heading"
    >
      {/* ARIA Live Region for Screen Reader Announcements */}
      <div
        id="role-setup-announcements"
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
      />

      {/* Progress Indicator */}
      <div className="mb-6" role="progressbar" aria-valuenow={stepProgress.completionPercentage} aria-valuemin={0} aria-valuemax={100}>
        <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
          <span>Step {stepProgress.currentStep} of {stepProgress.totalSteps}</span>
          <span>{stepProgress.completionPercentage}% Complete</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-in-out"
            style={{ width: `${stepProgress.completionPercentage}%` }}
            aria-hidden="true"
          />
        </div>
        <p className="sr-only">{stepProgress.accessibilityText}</p>
      </div>

      {/* Page Header */}
      <div>
        <h1 
          id="role-setup-heading"
          className="text-2xl font-bold text-gray-900 mb-2"
        >
          Select Your Educational Role
        </h1>
        <p className="text-gray-600 leading-relaxed">
          Choose your role to access appropriate features and data for your educational responsibilities. 
          Your role determines permissions, data access levels, and available workflows.
        </p>
      </div>

      {/* Offline Status Indicator */}
      {renderOfflineStatus()}

      {/* Role Selection Section */}
      <Card
        title="Role Selection"
        description="Select your primary role within the educational institution"
        className="relative"
        testId="role-selection-card"
      >
        <div className="space-y-4">
          <RoleSelector
            value={selectedRole}
            onChange={handleRoleSelection}
            showPermissionPreview={showPermissionPreview}
            educationalContext={educationalContextForRole}
            onValidationChange={handleValidationChange}
            disabled={!allowRoleChange || isLoading || authLoading}
            testId="role-selector-input"
          />

          {/* Loading Indicator */}
          {(isLoading || authLoading) && (
            <div className="flex items-center justify-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" aria-hidden="true" />
              <span className="ml-2 text-sm text-gray-600">Validating role selection...</span>
            </div>
          )}

          {/* Validation Errors */}
          {renderValidationErrors()}
        </div>
      </Card>

      {/* Role Preview Section */}
      {renderRolePreview()}

      {/* Navigation Controls */}
      <div className="flex items-center justify-between pt-6 border-t border-gray-200">
        <Button
          variant="secondary"
          size="lg"
          onClick={handleBackNavigation}
          disabled={isLoading || authLoading}
          ariaLabel="Return to previous onboarding step"
          testId="back-navigation-button"
        >
          Back
        </Button>

        <div className="flex items-center space-x-4">
          {selectedRole && (
            <p className="text-sm text-gray-600">
              Selected: <span className="font-medium">{EDUCATIONAL_ROLES[selectedRole]?.displayName || selectedRole}</span>
            </p>
          )}
          
          <Button
            variant="primary"
            size="lg"
            onClick={handleNextNavigation}
            disabled={!canProceedToNext}
            ariaLabel={`Continue to ${stepProgress.nextStepName}`}
            testId="next-navigation-button"
          >
            Continue
          </Button>
        </div>
      </div>

      {/* Educational Context Information */}
      {educationalContextForRole && (
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="text-sm font-medium text-gray-800 mb-2">Institution Information</h3>
          <div className="text-sm text-gray-600 space-y-1">
            <p><span className="font-medium">School:</span> {educationalContextForRole.schoolName}</p>
            <p><span className="font-medium">Academic Year:</span> {educationalContextForRole.academicYear}</p>
            <p><span className="font-medium">Institution Type:</span> {formatDisplayValue(educationalContextForRole.institutionType, 'institutionType')}</p>
            {isOffline && (
              <p><span className="font-medium">Status:</span> <span className="text-orange-600">Offline Mode Active</span></p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// =============================================================================
// EXPORT STATEMENTS
// =============================================================================

export default RoleSetup;

// Export types for external consumption
export type {
  RoleSetupProps,
  EducationalContext,
  RolePreviewContent,
  StepProgress,
  DataAccessSummary
};

export { ComplianceLevel };