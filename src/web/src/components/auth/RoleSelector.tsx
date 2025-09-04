import React, { useState, useEffect, useCallback, useMemo, forwardRef } from 'react'; // ^18.2.0
import { Select } from '../common/Forms/Select';
import { useAuth } from '../../hooks/useAuth';
import { UserRole } from '../../types/auth';
import { EDUCATIONAL_ROLES, ROLE_HIERARCHY, validateRoleConstraints } from '../../constants/roles';
import { Alert } from '../common/Notifications/Alert';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { validateForm } from '../../utils/validation';
import { formatDisplayValue } from '../../utils/formatting';

// =============================================================================
// CONSTANTS AND CONFIGURATION
// =============================================================================

const COMPONENT_DISPLAY_NAME = 'RoleSelector';
const DEFAULT_PLACEHOLDER = 'Select your role...';
const ROLE_VALIDATION_DELAY = 500;
const MAX_ROLE_DESCRIPTION_LENGTH = 200;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Educational context interface for school-specific role configuration and validation
 */
export interface EducationalContext {
  /** Unique school identifier */
  schoolId: string;
  /** District identifier (null for independent schools) */
  districtId: string | null;
  /** Current academic year (e.g., "2024-2025") */
  academicYear: string;
  /** Type of educational institution */
  institutionType: 'elementary' | 'middle' | 'high' | 'combined';
  /** FERPA and COPPA compliance requirements */
  complianceRequirements: ComplianceLevel[];
}

/**
 * Compliance level enumeration for educational data protection standards
 */
export type ComplianceLevel = 'FERPA' | 'COPPA' | 'GDPR' | 'CCPA' | 'SOX';

/**
 * Validation error interface for role selection validation feedback and educational compliance warnings
 */
export interface ValidationError {
  /** Field identifier for the validation error */
  field: string;
  /** Human-readable error message */
  message: string;
  /** Error code for programmatic handling */
  code: string;
  /** Severity level of the validation error */
  severity: 'error' | 'warning' | 'info';
}

/**
 * Data access summary interface for educational role-based data access preview
 */
export interface DataAccessSummary {
  /** Student data access level */
  studentData: 'full' | 'assigned' | 'basic' | 'none';
  /** Staff data access level */
  staffData: 'full' | 'department' | 'profile' | 'none';
  /** Supply data access level */
  supplyData: 'full' | 'allocated' | 'view' | 'none';
  /** Infrastructure data access level */
  infrastructureData: 'full' | 'facility' | 'view' | 'none';
  /** Report access level */
  reportAccess: 'all' | 'school' | 'class' | 'none';
}

/**
 * Permission preview interface for educational role capability display and user guidance
 */
export interface PermissionPreview {
  /** List of capabilities available to the role */
  capabilities: string[];
  /** List of restrictions applied to the role */
  restrictions: string[];
  /** Data access summary for the role */
  dataAccess: DataAccessSummary;
  /** Compliance level required for the role */
  complianceLevel: ComplianceLevel;
  /** Hierarchy level in the educational system */
  hierarchyLevel: number;
  /** Roles that this role inherits permissions from */
  inheritedRoles: UserRole[];
}

/**
 * Validation result interface for comprehensive role selection validation
 */
interface ValidationResult {
  /** Whether the role selection is valid */
  isValid: boolean;
  /** List of validation errors if any */
  errors: ValidationError[];
  /** List of compliance warnings */
  warnings: ValidationError[];
  /** Additional validation context */
  context?: Record<string, any>;
}

/**
 * Comprehensive RoleSelector component props interface for educational role management
 */
export interface RoleSelectorProps {
  /** Currently selected role */
  value: UserRole | null;
  /** Change handler for role selection */
  onChange: (role: UserRole | null, event: React.ChangeEvent<HTMLSelectElement>) => void;
  /** Whether the component is disabled */
  disabled?: boolean;
  /** Whether role selection is required */
  required?: boolean;
  /** Error message or error state */
  error?: string | boolean;
  /** Placeholder text for the dropdown */
  placeholder?: string;
  /** Whether to show permission preview for selected role */
  showPermissionPreview?: boolean;
  /** Enable filtering based on current user's role hierarchy */
  enableRoleHierarchyFiltering?: boolean;
  /** Educational context for role validation */
  educationalContext?: EducationalContext;
  /** Compliance level requirements */
  complianceLevel?: ComplianceLevel;
  /** Validation change callback */
  onValidationChange?: (isValid: boolean, errors: ValidationError[]) => void;
  /** Array of specifically allowed roles */
  allowedRoles?: UserRole[];
  /** Array of specifically restricted roles */
  restrictedRoles?: UserRole[];
  /** Whether to show role descriptions */
  showRoleDescriptions?: boolean;
  /** Enable offline capabilities */
  offlineCapable?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Component size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Component visual variant */
  variant?: 'default' | 'outline' | 'filled';
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Creates filtered and formatted role options for the Select component based on user permissions, educational context, and accessibility requirements
 */
function buildRoleOptions(
  currentUserRole: UserRole | null,
  showAll: boolean,
  context: EducationalContext | undefined
): Array<{ value: UserRole; label: string; description?: string; disabled?: boolean }> {
  try {
    // Get all available educational roles
    const availableRoles = Object.values(UserRole);
    
    // Apply current user role hierarchy filtering for appropriate role visibility
    const filteredRoles = availableRoles.filter(role => {
      // Allow all roles if showAll is true or no current user context
      if (showAll || !currentUserRole) {
        return true;
      }
      
      // Check role hierarchy permissions
      const currentUserLevel = ROLE_HIERARCHY.levels[currentUserRole] || 0;
      const roleLevel = ROLE_HIERARCHY.levels[role] || 0;
      
      // Users can only assign roles at their level or below
      return roleLevel <= currentUserLevel;
    });
    
    // Filter roles based on educational context and institutional permissions
    const contextFilteredRoles = filteredRoles.filter(role => {
      if (!context) return true;
      
      const roleDefinition = EDUCATIONAL_ROLES[role];
      if (!roleDefinition) return false;
      
      // Check institution type compatibility
      const institutionTypes = roleDefinition.institutionTypes || ['elementary', 'middle', 'high', 'combined'];
      if (!institutionTypes.includes(context.institutionType)) {
        return false;
      }
      
      // Check compliance requirements
      if (context.complianceRequirements?.length) {
        const roleCompliance = roleDefinition.complianceRequirements || [];
        const hasRequiredCompliance = context.complianceRequirements.every(req => 
          roleCompliance.includes(req)
        );
        if (!hasRequiredCompliance) {
          return false;
        }
      }
      
      return true;
    });
    
    // Format role options with display names, descriptions, and accessibility labels
    return contextFilteredRoles.map(role => {
      const roleDefinition = EDUCATIONAL_ROLES[role];
      const metadata = roleDefinition?.metadata;
      
      return {
        value: role,
        label: formatDisplayValue(metadata?.displayName || role.replace('_', ' ').toLowerCase()),
        description: metadata?.description?.substring(0, MAX_ROLE_DESCRIPTION_LENGTH),
        disabled: false
      };
    });
  } catch (error) {
    console.error('Error building role options:', error);
    return [];
  }
}

/**
 * Comprehensive role validation function checking educational constraints, compliance requirements, and institutional policies for selected roles
 */
function validateRoleSelection(
  role: UserRole,
  context: EducationalContext | undefined
): ValidationResult {
  try {
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];
    
    // Validate role exists in educational role definitions and is active
    const roleDefinition = EDUCATIONAL_ROLES[role];
    if (!roleDefinition) {
      errors.push({
        field: 'role',
        message: 'Selected role is not recognized in the educational system',
        code: 'INVALID_ROLE',
        severity: 'error'
      });
      return { isValid: false, errors, warnings };
    }
    
    // Check role constraints including school scope, time restrictions, and academic year
    const constraintResult = validateRoleConstraints(role, context?.schoolId);
    if (!constraintResult.isValid) {
      errors.push(...constraintResult.errors.map(error => ({
        field: 'role',
        message: error.message,
        code: error.code,
        severity: 'error' as const
      })));
    }
    
    // Verify educational compliance requirements for FERPA and COPPA data access
    if (context?.complianceRequirements) {
      const roleCompliance = roleDefinition.complianceRequirements || [];
      const missingCompliance = context.complianceRequirements.filter(req => 
        !roleCompliance.includes(req)
      );
      
      if (missingCompliance.length > 0) {
        errors.push({
          field: 'compliance',
          message: `Role does not meet required compliance standards: ${missingCompliance.join(', ')}`,
          code: 'COMPLIANCE_VIOLATION',
          severity: 'error'
        });
      }
    }
    
    // Validate role hierarchy permissions and inheritance rules
    const hierarchyLevel = ROLE_HIERARCHY.levels[role] || 0;
    if (hierarchyLevel < 1) {
      warnings.push({
        field: 'hierarchy',
        message: 'Role has limited hierarchy permissions',
        code: 'LOW_HIERARCHY_LEVEL',
        severity: 'warning'
      });
    }
    
    // Check institutional policies and role assignment restrictions
    if (context?.institutionType) {
      const supportedInstitutions = roleDefinition.institutionTypes || ['elementary', 'middle', 'high', 'combined'];
      if (!supportedInstitutions.includes(context.institutionType)) {
        errors.push({
          field: 'institution',
          message: `Role is not available for ${context.institutionType} institutions`,
          code: 'INSTITUTION_MISMATCH',
          severity: 'error'
        });
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      context: { role, hierarchyLevel }
    };
  } catch (error) {
    console.error('Error validating role selection:', error);
    return {
      isValid: false,
      errors: [{
        field: 'validation',
        message: 'Role validation failed due to system error',
        code: 'VALIDATION_ERROR',
        severity: 'error'
      }],
      warnings: []
    };
  }
}

/**
 * Generates comprehensive permission preview for selected role showing capabilities, restrictions, and educational access levels
 */
function generatePermissionPreview(role: UserRole): PermissionPreview {
  try {
    const roleDefinition = EDUCATIONAL_ROLES[role];
    if (!roleDefinition) {
      throw new Error('Role definition not found');
    }
    
    // Retrieve role permissions from educational role definitions
    const permissions = roleDefinition.permissions || [];
    const restrictions = roleDefinition.constraints || [];
    
    // Map permissions to human-readable capability descriptions
    const capabilities = permissions.map(permission => 
      formatDisplayValue(permission.replace('_', ' ').toLowerCase())
    );
    
    // Generate educational access level summary for student, staff, and supply data
    const dataAccess: DataAccessSummary = {
      studentData: role === UserRole.DISTRICT_ADMIN || role === UserRole.PRINCIPAL ? 'full' :
                  role === UserRole.TEACHER ? 'assigned' : 'basic',
      staffData: role === UserRole.DISTRICT_ADMIN ? 'full' :
                role === UserRole.PRINCIPAL ? 'department' : 'profile',
      supplyData: role === UserRole.SUPPLY_OFFICER ? 'full' :
                 role === UserRole.DISTRICT_ADMIN || role === UserRole.PRINCIPAL ? 'allocated' : 'view',
      infrastructureData: role === UserRole.DISTRICT_ADMIN || role === UserRole.PRINCIPAL ? 'full' : 'view',
      reportAccess: role === UserRole.DISTRICT_ADMIN ? 'all' :
                   role === UserRole.PRINCIPAL ? 'school' :
                   role === UserRole.TEACHER ? 'class' : 'none'
    };
    
    // Create restriction summary including time constraints and scope limitations
    const formattedRestrictions = restrictions.map(constraint => 
      formatDisplayValue(constraint.description || 'Unspecified restriction')
    );
    
    // Add compliance level information for FERPA and COPPA requirements
    const complianceLevel: ComplianceLevel = roleDefinition.complianceRequirements?.[0] || 'FERPA';
    
    // Include role hierarchy information and inheritance details
    const hierarchyLevel = ROLE_HIERARCHY.levels[role] || 0;
    const inheritedRoles = ROLE_HIERARCHY.inheritance[role] || [];
    
    return {
      capabilities,
      restrictions: formattedRestrictions,
      dataAccess,
      complianceLevel,
      hierarchyLevel,
      inheritedRoles
    };
  } catch (error) {
    console.error('Error generating permission preview:', error);
    return {
      capabilities: ['Error loading capabilities'],
      restrictions: ['Error loading restrictions'],
      dataAccess: {
        studentData: 'none',
        staffData: 'none',
        supplyData: 'none',
        infrastructureData: 'none',
        reportAccess: 'none'
      },
      complianceLevel: 'FERPA',
      hierarchyLevel: 0,
      inheritedRoles: []
    };
  }
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Advanced educational role selector component providing intuitive role selection with RBAC hierarchy support, permission previews, offline-first capabilities, and comprehensive accessibility compliance for school management systems
 */
export const RoleSelector = forwardRef<HTMLSelectElement, RoleSelectorProps>(
  (props, ref) => {
    // Extract props and establish ref forwarding for accessibility and form integration
    const {
      value,
      onChange,
      disabled = false,
      required = false,
      error,
      placeholder = DEFAULT_PLACEHOLDER,
      showPermissionPreview = false,
      enableRoleHierarchyFiltering = true,
      educationalContext,
      complianceLevel,
      onValidationChange,
      allowedRoles,
      restrictedRoles,
      showRoleDescriptions = true,
      offlineCapable = true,
      className,
      size = 'md',
      variant = 'default'
    } = props;

    // Initialize component state for selected role, validation errors, and permission preview
    const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
    const [validationWarnings, setValidationWarnings] = useState<ValidationError[]>([]);
    const [permissionPreview, setPermissionPreview] = useState<PermissionPreview | null>(null);
    const [isValidating, setIsValidating] = useState(false);

    // Setup authentication context and current user role for hierarchical filtering
    const { user, hasRole, hasPermission } = useAuth();
    const currentUserRole = user?.role || null;

    // Configure offline status monitoring for adaptive role selection behavior
    const { isOffline, offlineCapabilities } = useOfflineStatus();

    // Create memoized role options list with educational context and accessibility labels
    const roleOptions = useMemo(() => {
      let options = buildRoleOptions(
        enableRoleHierarchyFiltering ? currentUserRole : null,
        !enableRoleHierarchyFiltering,
        educationalContext
      );

      // Apply allowed/restricted role filters
      if (allowedRoles?.length) {
        options = options.filter(option => allowedRoles.includes(option.value));
      }

      if (restrictedRoles?.length) {
        options = options.filter(option => !restrictedRoles.includes(option.value));
      }

      return options;
    }, [currentUserRole, enableRoleHierarchyFiltering, educationalContext, allowedRoles, restrictedRoles]);

    // Setup role validation with educational constraints and compliance checking
    const performRoleValidation = useCallback(async (selectedRole: UserRole | null) => {
      if (!selectedRole) {
        setValidationErrors([]);
        setValidationWarnings([]);
        setPermissionPreview(null);
        return;
      }

      setIsValidating(true);

      try {
        // Validate role selection against educational requirements
        const validationResult = validateRoleSelection(selectedRole, educationalContext);
        
        setValidationErrors(validationResult.errors);
        setValidationWarnings(validationResult.warnings);

        // Generate permission preview if requested
        if (showPermissionPreview) {
          const preview = generatePermissionPreview(selectedRole);
          setPermissionPreview(preview);
        }

        // Notify parent component of validation changes
        if (onValidationChange) {
          onValidationChange(validationResult.isValid, validationResult.errors);
        }
      } catch (error) {
        console.error('Role validation error:', error);
        setValidationErrors([{
          field: 'validation',
          message: 'Failed to validate role selection',
          code: 'VALIDATION_FAILED',
          severity: 'error'
        }]);
      } finally {
        setIsValidating(false);
      }
    }, [educationalContext, showPermissionPreview, onValidationChange]);

    // Setup real-time validation with debounced constraint checking
    useEffect(() => {
      const validationTimeout = setTimeout(() => {
        performRoleValidation(value);
      }, ROLE_VALIDATION_DELAY);

      return () => clearTimeout(validationTimeout);
    }, [value, performRoleValidation]);

    // Implement role change handler with validation, permission checking, and callbacks
    const handleRoleChange = useCallback((selectedRole: UserRole | null, event: React.ChangeEvent<HTMLSelectElement>) => {
      // Validate selected role against available options and user permissions
      if (selectedRole && !roleOptions.some(option => option.value === selectedRole)) {
        console.warn('Selected role not available in current context');
        return;
      }

      // Check role constraints including educational context and institutional policies
      if (selectedRole && educationalContext) {
        const roleDefinition = EDUCATIONAL_ROLES[selectedRole];
        if (roleDefinition) {
          const institutionTypes = roleDefinition.institutionTypes || ['elementary', 'middle', 'high', 'combined'];
          if (!institutionTypes.includes(educationalContext.institutionType)) {
            console.warn('Role not compatible with institution type');
            return;
          }
        }
      }

      // Verify FERPA/COPPA compliance for role-based data access permissions
      if (selectedRole && complianceLevel) {
        const roleDefinition = EDUCATIONAL_ROLES[selectedRole];
        const roleCompliance = roleDefinition?.complianceRequirements || [];
        if (!roleCompliance.includes(complianceLevel)) {
          console.warn('Role does not meet required compliance level');
        }
      }

      // Execute onChange callback with validated role and educational context
      onChange(selectedRole, event);
    }, [roleOptions, educationalContext, complianceLevel, onChange]);

    // Configure responsive design for educational device compatibility
    const selectProps = {
      ref,
      value: value || '',
      onChange: handleRoleChange,
      disabled: disabled || (offlineCapable && isOffline && !offlineCapabilities.includes('role_selection')),
      required,
      error: error || (validationErrors.length > 0 ? validationErrors[0].message : false),
      placeholder,
      options: roleOptions,
      size,
      variant,
      className,
      // Educational context integration
      educationalContext: Boolean(educationalContext),
      // Role-based filtering configuration
      roleBasedFiltering: enableRoleHierarchyFiltering,
      // FERPA/COPPA compliance
      ferpaCompliant: true,
      coppaCompliant: educationalContext?.complianceRequirements?.includes('COPPA') || false,
      // Accessibility attributes
      'aria-label': 'Educational role selection',
      'aria-describedby': showPermissionPreview ? 'permission-preview' : undefined,
      'data-testid': 'role-selector'
    };

    // Return JSX with Select component, permission preview, and validation feedback
    return (
      <div className={`role-selector ${className || ''}`}>
        <Select {...selectProps} />
        
        {/* Display validation warnings */}
        {validationWarnings.length > 0 && (
          <div className="mt-2">
            {validationWarnings.map((warning, index) => (
              <Alert
                key={`warning-${index}`}
                type="warning"
                message={warning.message}
                className="mb-1"
              />
            ))}
          </div>
        )}

        {/* Display validation errors */}
        {validationErrors.length > 0 && (
          <div className="mt-2">
            {validationErrors.map((error, index) => (
              <Alert
                key={`error-${index}`}
                type="error"
                message={error.message}
                className="mb-1"
              />
            ))}
          </div>
        )}

        {/* Display permission preview if enabled and role is selected */}
        {showPermissionPreview && permissionPreview && value && (
          <div 
            id="permission-preview" 
            className="mt-4 p-4 bg-gray-50 rounded-lg border"
            role="region"
            aria-label="Role permissions preview"
          >
            <h4 className="font-semibold text-sm text-gray-900 mb-2">
              Role Permissions Overview
            </h4>
            
            {/* Capabilities list */}
            <div className="mb-3">
              <h5 className="text-xs font-medium text-gray-700 mb-1">Capabilities:</h5>
              <ul className="text-xs text-gray-600 space-y-1">
                {permissionPreview.capabilities.map((capability, index) => (
                  <li key={index} className="flex items-center">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-2" aria-hidden="true" />
                    {capability}
                  </li>
                ))}
              </ul>
            </div>

            {/* Data access summary */}
            <div className="mb-3">
              <h5 className="text-xs font-medium text-gray-700 mb-1">Data Access:</h5>
              <div className="text-xs text-gray-600 space-y-1">
                <div>Students: <span className="font-medium">{permissionPreview.dataAccess.studentData}</span></div>
                <div>Staff: <span className="font-medium">{permissionPreview.dataAccess.staffData}</span></div>
                <div>Supplies: <span className="font-medium">{permissionPreview.dataAccess.supplyData}</span></div>
                <div>Reports: <span className="font-medium">{permissionPreview.dataAccess.reportAccess}</span></div>
              </div>
            </div>

            {/* Restrictions */}
            {permissionPreview.restrictions.length > 0 && (
              <div>
                <h5 className="text-xs font-medium text-gray-700 mb-1">Restrictions:</h5>
                <ul className="text-xs text-gray-600 space-y-1">
                  {permissionPreview.restrictions.map((restriction, index) => (
                    <li key={index} className="flex items-center">
                      <span className="w-1.5 h-1.5 bg-yellow-500 rounded-full mr-2" aria-hidden="true" />
                      {restriction}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Offline status indicator */}
        {isOffline && offlineCapable && (
          <div className="mt-2">
            <Alert
              type="info"
              message="Operating in offline mode. Role selection will sync when online."
              className="text-xs"
            />
          </div>
        )}

        {/* Validation status indicator */}
        {isValidating && (
          <div className="mt-2 text-xs text-gray-500">
            Validating role selection...
          </div>
        )}
      </div>
    );
  }
);

// Set display name for debugging and dev tools
RoleSelector.displayName = COMPONENT_DISPLAY_NAME;

// =============================================================================
// EXPORTS
// =============================================================================

export type {
  RoleSelectorProps,
  PermissionPreview,
  DataAccessSummary,
  EducationalContext,
  ValidationError
};

export { RoleSelector as default };