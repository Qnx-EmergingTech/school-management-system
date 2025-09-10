/**
 * School Management System PWA - Permission Guard Component
 * 
 * React Permission Guard component implementing comprehensive Role-Based Access Control (RBAC) 
 * for the School Management System PWA. Provides declarative permission checking with educational 
 * role hierarchy, offline-first access control, FERPA/COPPA compliance, graceful degradation for 
 * unauthorized access, and flexible rendering strategies.
 * 
 * Features:
 * - Educational Role-Based Access Control with hierarchy (District Admin > Principal > Teacher/Supply Officer)
 * - Offline-first permission validation with cached permission checking
 * - FERPA/COPPA compliant access control with educational data privacy protection
 * - Declarative permission checking with flexible props API
 * - Conditional rendering with multiple fallback strategies
 * - Educational context-aware security with school-scope limitations
 * - Comprehensive error boundaries and graceful degradation
 * - Accessibility compliance (WCAG 2.1 AA) with screen reader support
 * - Analytics tracking for permission checks and access patterns
 * 
 * @fileoverview Permission Guard component for educational RBAC implementation
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { useMemo, useCallback, useEffect, Fragment, ReactNode } from 'react'; // ^18.2.0
import { ErrorBoundary } from 'react-error-boundary'; // ^4.0.11

// Internal hooks for authentication, permissions, and offline status
import { 
  usePermissions, 
  checkPermission, 
  checkMultiplePermissions, 
  hasRole, 
  hasAnyRole 
} from '../../hooks/usePermissions';
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Type definitions for educational RBAC system
import { 
  UserRole, 
  PermissionAction, 
  Permission, 
  PermissionCheck,
  AuthUser 
} from '../../types/auth';

// UI components for loading states and error handling
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Alert } from '../common/Notifications/Alert';
import { ErrorFallback } from '../common/ErrorBoundary/ErrorFallback';

// Educational constants for permission validation
import { 
  EDUCATIONAL_RESOURCES,
  ROLE_PERMISSION_MATRIX,
  PERMISSION_CONSTRAINTS,
  validatePermissionConstraints
} from '../../constants/permissions';
import { 
  ROLE_HIERARCHY,
  getRoleLevel,
  checkRoleInheritance
} from '../../constants/roles';

// Utility functions for error handling and analytics
import { handleError } from '../../utils/errorHandling';

// Global constants for permission guard configuration
const PERMISSION_GUARD_ERROR_MESSAGES = {
  permissionDenied: 'You do not have permission to access this resource.',
  roleRequired: 'Your role does not allow access to this feature.',
  authenticationRequired: 'Please log in to access this content.',
  offlineRestriction: 'This feature requires an internet connection.',
  educationalCompliance: 'Access restricted due to educational data privacy requirements.'
} as const;

const PERMISSION_CHECK_TIMEOUT = 5000; // 5 seconds timeout for permission validation

const EDUCATIONAL_ACCESS_LEVELS = {
  PUBLIC: 0,
  AUTHENTICATED: 1,
  ROLE_BASED: 2,
  PERMISSION_BASED: 3,
  COMPLIANCE_RESTRICTED: 4
} as const;

const OFFLINE_PERMISSION_CACHE_TTL = 300000; // 5 minutes cache TTL for offline permission validation

// =============================================================================
// TYPE DEFINITIONS FOR PERMISSION GUARD
// =============================================================================

/**
 * Educational context interface for permission evaluation with school-specific constraints
 */
export interface EducationalContext {
  schoolId: string;
  academicYear: string;
  gradeLevel?: string;
  classId?: string;
  subjectId?: string;
  departmentId?: string;
  complianceLevel: 'basic' | 'enhanced' | 'strict';
  ferpaRestrictions: boolean;
  coppaRestrictions: boolean;
}

/**
 * Comprehensive permission guard props interface with multiple permission checking strategies
 */
export interface PermissionGuardProps {
  // Permission checking options (mutually exclusive)
  permission?: string | Permission;
  resource?: string;
  action?: string;
  role?: UserRole | UserRole[];
  anyRole?: UserRole[];
  allRoles?: UserRole[];
  permissions?: PermissionCheck[];
  requireAll?: boolean;

  // Rendering configuration
  children: ReactNode;
  fallback?: ReactNode;
  loading?: ReactNode;
  redirect?: string;
  showMessage?: boolean;

  // Educational context and compliance
  educationalContext?: EducationalContext;
  offlineCapable?: boolean;

  // Event handlers and callbacks
  onAccessDenied?: (reason: string, context: any) => void;
  onPermissionCheck?: (result: PermissionEvaluationResult) => void;
}

/**
 * Comprehensive permission evaluation result with detailed access information
 */
export interface PermissionEvaluationResult {
  hasAccess: boolean;
  isLoading: boolean;
  error: string | null;
  denialReason: string | null;
  requiredRole: UserRole | null;
  requiredPermission: string | null;
  educationalContext: EducationalContext | null;
  isOfflineCapable: boolean;
  complianceStatus: 'compliant' | 'restricted' | 'violation';
  accessLevel: number;
  timestamp: number;
}

/**
 * Access denied message structure with educational context and guidance
 */
export interface AccessDeniedMessage {
  title: string;
  message: string;
  suggestions: string[];
  contactInfo: string | null;
  educationalGuidance: string | null;
  isAccessible: boolean;
}

/**
 * Permission evaluation context with complete user and system state
 */
export interface PermissionEvaluationContext {
  user: AuthUser | null;
  props: PermissionGuardProps;
  isOffline: boolean;
  educationalContext: EducationalContext | null;
  permissionCache: Map<string, any>;
  timestamp: number;
}

/**
 * Validation result for permission guard props with normalized configuration
 */
interface ValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedProps: PermissionGuardProps;
  accessLevel: number;
}

// =============================================================================
// HELPER FUNCTIONS FOR PERMISSION VALIDATION
// =============================================================================

/**
 * Validates PermissionGuard component props for proper configuration, educational context, 
 * and permission specification with comprehensive error checking.
 */
function validatePermissionProps(props: PermissionGuardProps): ValidationResult {
  const errors: string[] = [];
  const normalizedProps = { ...props };
  let accessLevel = EDUCATIONAL_ACCESS_LEVELS.PUBLIC;

  // Check for mutually exclusive permission props
  const permissionProps = [
    props.permission, 
    props.resource && props.action, 
    props.role, 
    props.anyRole, 
    props.allRoles, 
    props.permissions
  ].filter(Boolean);

  if (permissionProps.length === 0) {
    errors.push('At least one permission checking method must be specified');
  } else if (permissionProps.length > 1) {
    errors.push('Only one permission checking method can be used at a time');
  }

  // Validate permission format if specified
  if (props.permission) {
    if (typeof props.permission === 'string') {
      if (!props.permission.includes(':')) {
        errors.push('String permission must be in format "resource:action"');
      }
    } else if (typeof props.permission === 'object') {
      if (!props.permission.resource || !props.permission.action) {
        errors.push('Permission object must have both resource and action properties');
      }
    }
    accessLevel = EDUCATIONAL_ACCESS_LEVELS.PERMISSION_BASED;
  }

  // Validate resource and action combination
  if (props.resource || props.action) {
    if (!props.resource || !props.action) {
      errors.push('Both resource and action must be specified when using resource-action format');
    }
    if (props.resource && !Object.values(EDUCATIONAL_RESOURCES).includes(props.resource)) {
      errors.push(`Invalid educational resource: ${props.resource}`);
    }
    accessLevel = EDUCATIONAL_ACCESS_LEVELS.PERMISSION_BASED;
  }

  // Validate role specifications
  if (props.role) {
    const roles = Array.isArray(props.role) ? props.role : [props.role];
    roles.forEach(role => {
      if (!Object.values(UserRole).includes(role)) {
        errors.push(`Invalid user role: ${role}`);
      }
    });
    accessLevel = EDUCATIONAL_ACCESS_LEVELS.ROLE_BASED;
  }

  if (props.anyRole) {
    props.anyRole.forEach(role => {
      if (!Object.values(UserRole).includes(role)) {
        errors.push(`Invalid role in anyRole array: ${role}`);
      }
    });
    accessLevel = EDUCATIONAL_ACCESS_LEVELS.ROLE_BASED;
  }

  if (props.allRoles) {
    props.allRoles.forEach(role => {
      if (!Object.values(UserRole).includes(role)) {
        errors.push(`Invalid role in allRoles array: ${role}`);
      }
    });
    accessLevel = EDUCATIONAL_ACCESS_LEVELS.ROLE_BASED;
  }

  // Validate permissions array
  if (props.permissions) {
    if (!Array.isArray(props.permissions)) {
      errors.push('Permissions must be an array');
    } else {
      props.permissions.forEach((perm, index) => {
        if (!perm.resource || !perm.action) {
          errors.push(`Permission at index ${index} must have resource and action`);
        }
      });
    }
    accessLevel = EDUCATIONAL_ACCESS_LEVELS.PERMISSION_BASED;
  }

  // Validate educational context if provided
  if (props.educationalContext) {
    const context = props.educationalContext;
    if (!context.schoolId || !context.academicYear) {
      errors.push('Educational context must include schoolId and academicYear');
    }
    
    if (context.ferpaRestrictions || context.coppaRestrictions) {
      accessLevel = Math.max(accessLevel, EDUCATIONAL_ACCESS_LEVELS.COMPLIANCE_RESTRICTED);
    }
  }

  // Validate fallback configuration
  if (props.redirect && props.fallback) {
    errors.push('Cannot specify both redirect and fallback - choose one fallback strategy');
  }

  return {
    isValid: errors.length === 0,
    errors,
    normalizedProps,
    accessLevel
  };
}

/**
 * Evaluates user access based on permission requirements, role hierarchy, educational constraints, 
 * and offline capabilities with comprehensive permission checking.
 */
function evaluatePermissionAccess(context: PermissionEvaluationContext): PermissionEvaluationResult {
  const { user, props, isOffline, educationalContext, permissionCache, timestamp } = context;
  const result: PermissionEvaluationResult = {
    hasAccess: false,
    isLoading: false,
    error: null,
    denialReason: null,
    requiredRole: null,
    requiredPermission: null,
    educationalContext,
    isOfflineCapable: props.offlineCapable || false,
    complianceStatus: 'compliant',
    accessLevel: EDUCATIONAL_ACCESS_LEVELS.PUBLIC,
    timestamp
  };

  try {
    // Check user authentication status
    if (!user || !user.isAuthenticated) {
      result.denialReason = PERMISSION_GUARD_ERROR_MESSAGES.authenticationRequired;
      result.accessLevel = EDUCATIONAL_ACCESS_LEVELS.AUTHENTICATED;
      return result;
    }

    // Check offline restrictions
    if (isOffline && !props.offlineCapable) {
      result.denialReason = PERMISSION_GUARD_ERROR_MESSAGES.offlineRestriction;
      return result;
    }

    // Evaluate specific permission requirements
    if (props.permission) {
      const permissionResult = evaluatePermissionString(props.permission, user, educationalContext, isOffline);
      if (!permissionResult.hasAccess) {
        result.denialReason = permissionResult.reason;
        result.requiredPermission = typeof props.permission === 'string' ? props.permission : `${props.permission.resource}:${props.permission.action}`;
        result.accessLevel = EDUCATIONAL_ACCESS_LEVELS.PERMISSION_BASED;
        return result;
      }
    }

    // Evaluate resource-action combination
    if (props.resource && props.action) {
      const hasPermission = checkPermission(props.resource, props.action);
      if (!hasPermission) {
        result.denialReason = PERMISSION_GUARD_ERROR_MESSAGES.permissionDenied;
        result.requiredPermission = `${props.resource}:${props.action}`;
        result.accessLevel = EDUCATIONAL_ACCESS_LEVELS.PERMISSION_BASED;
        return result;
      }
    }

    // Evaluate role-based access
    if (props.role) {
      const roles = Array.isArray(props.role) ? props.role : [props.role];
      const hasRequiredRole = roles.some(role => hasRole(role));
      if (!hasRequiredRole) {
        result.denialReason = PERMISSION_GUARD_ERROR_MESSAGES.roleRequired;
        result.requiredRole = roles[0];
        result.accessLevel = EDUCATIONAL_ACCESS_LEVELS.ROLE_BASED;
        return result;
      }
    }

    // Evaluate anyRole requirements
    if (props.anyRole) {
      const hasAnyRequiredRole = hasAnyRole(props.anyRole);
      if (!hasAnyRequiredRole) {
        result.denialReason = PERMISSION_GUARD_ERROR_MESSAGES.roleRequired;
        result.requiredRole = props.anyRole[0];
        result.accessLevel = EDUCATIONAL_ACCESS_LEVELS.ROLE_BASED;
        return result;
      }
    }

    // Evaluate allRoles requirements
    if (props.allRoles) {
      const hasAllRequiredRoles = props.allRoles.every(role => hasRole(role));
      if (!hasAllRequiredRoles) {
        result.denialReason = PERMISSION_GUARD_ERROR_MESSAGES.roleRequired;
        result.requiredRole = props.allRoles.find(role => !hasRole(role)) || props.allRoles[0];
        result.accessLevel = EDUCATIONAL_ACCESS_LEVELS.ROLE_BASED;
        return result;
      }
    }

    // Evaluate multiple permissions
    if (props.permissions) {
      const permissionResults = checkMultiplePermissions(props.permissions);
      const requiredResults = props.requireAll ? 
        permissionResults.filter(r => r.required) : 
        permissionResults.slice(0, 1);

      const failedPermissions = requiredResults.filter(r => !r.hasPermission);
      if (failedPermissions.length > 0) {
        result.denialReason = PERMISSION_GUARD_ERROR_MESSAGES.permissionDenied;
        result.requiredPermission = `${failedPermissions[0].resource}:${failedPermissions[0].action}`;
        result.accessLevel = EDUCATIONAL_ACCESS_LEVELS.PERMISSION_BASED;
        return result;
      }
    }

    // Apply educational context constraints
    if (educationalContext) {
      const constraintResult = evaluateEducationalConstraints(user, educationalContext, props);
      if (!constraintResult.allowed) {
        result.denialReason = constraintResult.reason;
        result.complianceStatus = 'restricted';
        result.accessLevel = EDUCATIONAL_ACCESS_LEVELS.COMPLIANCE_RESTRICTED;
        return result;
      }
    }

    // All checks passed - grant access
    result.hasAccess = true;
    result.complianceStatus = 'compliant';

  } catch (error) {
    result.error = `Permission evaluation failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
    result.complianceStatus = 'violation';
    
    // Log error for educational compliance audit
    handleError(error as Error, {
      educationalContext: {
        entityType: 'permission_guard',
        operation: 'evaluate_access',
        userId: user?.userId || 'unknown',
        schoolId: educationalContext?.schoolId || 'unknown'
      }
    });
  }

  return result;
}

/**
 * Evaluates permission string or object with educational context and offline capability
 */
function evaluatePermissionString(
  permission: string | Permission, 
  user: AuthUser, 
  context: EducationalContext | null,
  isOffline: boolean
): { hasAccess: boolean; reason: string } {
  try {
    if (typeof permission === 'string') {
      const [resource, action] = permission.split(':');
      if (!resource || !action) {
        return { hasAccess: false, reason: 'Invalid permission format' };
      }
      
      const hasPermission = checkPermission(resource, action);
      return { 
        hasAccess: hasPermission, 
        reason: hasPermission ? '' : PERMISSION_GUARD_ERROR_MESSAGES.permissionDenied 
      };
    } else {
      // Handle Permission object with constraints
      const hasPermission = checkPermission(permission.resource, permission.action);
      if (!hasPermission) {
        return { hasAccess: false, reason: PERMISSION_GUARD_ERROR_MESSAGES.permissionDenied };
      }

      // Validate permission constraints if present
      if (permission.constraints && context) {
        const constraintValid = validatePermissionConstraints(permission.constraints, {
          user,
          educationalContext: context,
          isOffline
        });
        
        if (!constraintValid) {
          return { hasAccess: false, reason: 'Permission constraints not met' };
        }
      }

      return { hasAccess: true, reason: '' };
    }
  } catch (error) {
    return { hasAccess: false, reason: 'Permission evaluation error' };
  }
}

/**
 * Evaluates educational context constraints including FERPA/COPPA compliance
 */
function evaluateEducationalConstraints(
  user: AuthUser, 
  context: EducationalContext, 
  props: PermissionGuardProps
): { allowed: boolean; reason: string } {
  // Check FERPA restrictions
  if (context.ferpaRestrictions) {
    const userRole = user.role;
    const allowedRoles = [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL];
    
    // Teachers can access their assigned class data only
    if (userRole === UserRole.TEACHER && context.classId && user.assignedClasses?.includes(context.classId)) {
      allowedRoles.push(UserRole.TEACHER);
    }
    
    if (!allowedRoles.includes(userRole)) {
      return { allowed: false, reason: PERMISSION_GUARD_ERROR_MESSAGES.educationalCompliance };
    }
  }

  // Check COPPA restrictions (additional protections for children under 13)
  if (context.coppaRestrictions) {
    const restrictedRoles = [UserRole.SUPPLY_OFFICER];
    if (restrictedRoles.includes(user.role)) {
      return { allowed: false, reason: PERMISSION_GUARD_ERROR_MESSAGES.educationalCompliance };
    }
  }

  // Check compliance level requirements
  if (context.complianceLevel === 'strict') {
    const allowedRoles = [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL];
    if (!allowedRoles.includes(user.role)) {
      return { allowed: false, reason: 'Strict compliance mode - administrative access required' };
    }
  }

  return { allowed: true, reason: '' };
}

/**
 * Renders appropriate content based on permission evaluation results with educational context-aware 
 * messaging and accessibility compliance.
 */
function renderPermissionContent(
  evaluationResult: PermissionEvaluationResult,
  children: ReactNode,
  props: PermissionGuardProps
): ReactNode {
  const { hasAccess, isLoading, error, denialReason } = evaluationResult;

  // Handle loading state
  if (isLoading) {
    return props.loading || (
      <LoadingSpinner
        size="md"
        color="primary"
        educationalContext={{
          userRole: 'teacher', // Default for permission checking
          loadingType: 'permission_check',
          schoolContext: props.educationalContext?.schoolId || 'default'
        }}
        accessibilityLabel="Checking permissions..."
      />
    );
  }

  // Handle error state
  if (error) {
    return (
      <Alert
        variant="error"
        title="Permission Check Failed"
        message={error}
        showIcon={true}
        dismissible={false}
        educationalContext={{
          schoolLevel: 'elementary',
          userRole: 'teacher',
          complianceLevel: 'basic',
          requiresAcknowledgment: false,
          emergencyProtocol: false
        }}
      />
    );
  }

  // Handle permission denied
  if (!hasAccess) {
    // Custom redirect handling
    if (props.redirect) {
      window.location.href = props.redirect;
      return null;
    }

    // Custom fallback component
    if (props.fallback) {
      return props.fallback;
    }

    // Default access denied message
    if (props.showMessage !== false) {
      const deniedMessage = generateAccessDeniedMessage({
        user: null, // Will be populated by the hook
        reason: denialReason || 'Access denied',
        educationalContext: props.educationalContext || null,
        requiredRole: evaluationResult.requiredRole,
        requiredPermission: evaluationResult.requiredPermission
      });

      return (
        <Alert
          variant="warning"
          title={deniedMessage.title}
          message={deniedMessage.message}
          showIcon={true}
          dismissible={false}
          educationalContext={{
            schoolLevel: 'elementary',
            userRole: 'teacher',
            complianceLevel: 'basic',
            requiresAcknowledgment: false,
            emergencyProtocol: false
          }}
        />
      );
    }

    return null;
  }

  // Permission granted - render children
  return children;
}

/**
 * Generates educational context-aware access denied message with role-specific guidance 
 * and FERPA-compliant information.
 */
function generateAccessDeniedMessage(context: {
  user: AuthUser | null;
  reason: string;
  educationalContext: EducationalContext | null;
  requiredRole: UserRole | null;
  requiredPermission: string | null;
}): AccessDeniedMessage {
  const { user, reason, educationalContext, requiredRole, requiredPermission } = context;

  let title = 'Access Restricted';
  let message = reason || PERMISSION_GUARD_ERROR_MESSAGES.permissionDenied;
  const suggestions: string[] = [];
  let contactInfo: string | null = null;
  let educationalGuidance: string | null = null;

  // Generate role-specific messaging
  if (user?.role) {
    switch (user.role) {
      case UserRole.TEACHER:
        title = 'Teacher Access Limited';
        message = 'This information is restricted to your assigned classes and subjects.';
        suggestions.push('Contact your Principal for additional access');
        suggestions.push('Ensure you are viewing content for your assigned classes');
        break;
      
      case UserRole.SUPPLY_OFFICER:
        title = 'Supply Management Access';
        message = 'This feature is restricted to inventory and supply management functions.';
        suggestions.push('Access student information through approved channels');
        suggestions.push('Contact your supervisor for permission clarification');
        break;
      
      case UserRole.PRINCIPAL:
        title = 'Administrative Access Required';
        message = 'This action requires district-level administrative privileges.';
        suggestions.push('Contact District Administration for access');
        break;
    }
  }

  // Add required role guidance
  if (requiredRole) {
    const roleNames = {
      [UserRole.DISTRICT_ADMIN]: 'District Administrator',
      [UserRole.PRINCIPAL]: 'Principal',
      [UserRole.TEACHER]: 'Teacher',
      [UserRole.SUPPLY_OFFICER]: 'Supply Officer'
    };
    
    educationalGuidance = `This feature requires ${roleNames[requiredRole]} access level.`;
  }

  // Add permission-specific guidance
  if (requiredPermission) {
    suggestions.push(`Required permission: ${requiredPermission}`);
  }

  // Add educational context guidance
  if (educationalContext) {
    if (educationalContext.ferpaRestrictions) {
      suggestions.push('Student data access is protected by FERPA regulations');
    }
    if (educationalContext.coppaRestrictions) {
      suggestions.push('Additional privacy protections apply for students under 13');
    }
    
    contactInfo = `School: ${educationalContext.schoolId} • Academic Year: ${educationalContext.academicYear}`;
  }

  // Add general suggestions
  suggestions.push('Refresh the page and try again');
  suggestions.push('Contact your school IT administrator if the issue persists');

  return {
    title,
    message,
    suggestions,
    contactInfo,
    educationalGuidance,
    isAccessible: true
  };
}

// =============================================================================
// MAIN PERMISSION GUARD COMPONENT
// =============================================================================

/**
 * Permission Guard component providing declarative RBAC with educational context, 
 * offline capabilities, and comprehensive access control.
 */
export const PermissionGuard: React.FC<PermissionGuardProps> = (props) => {
  // Validate props configuration
  const validation = useMemo(() => validatePermissionProps(props), [props]);
  
  // Core hooks for authentication, permissions, and system state
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { isLoading: permissionsLoading, error: permissionsError } = usePermissions();
  const { isOffline, syncStatus } = useOfflineStatus();

  // Memoize permission evaluation context
  const evaluationContext = useMemo((): PermissionEvaluationContext => ({
    user,
    props,
    isOffline,
    educationalContext: props.educationalContext || null,
    permissionCache: new Map(),
    timestamp: Date.now()
  }), [user, props, isOffline]);

  // Evaluate permission access with comprehensive checking
  const evaluationResult = useMemo((): PermissionEvaluationResult => {
    // Show loading state during authentication or permission loading
    if (authLoading || permissionsLoading) {
      return {
        hasAccess: false,
        isLoading: true,
        error: null,
        denialReason: null,
        requiredRole: null,
        requiredPermission: null,
        educationalContext: props.educationalContext || null,
        isOfflineCapable: props.offlineCapable || false,
        complianceStatus: 'compliant',
        accessLevel: EDUCATIONAL_ACCESS_LEVELS.PUBLIC,
        timestamp: Date.now()
      };
    }

    // Handle permissions error
    if (permissionsError) {
      return {
        hasAccess: false,
        isLoading: false,
        error: permissionsError,
        denialReason: null,
        requiredRole: null,
        requiredPermission: null,
        educationalContext: props.educationalContext || null,
        isOfflineCapable: props.offlineCapable || false,
        complianceStatus: 'violation',
        accessLevel: EDUCATIONAL_ACCESS_LEVELS.PUBLIC,
        timestamp: Date.now()
      };
    }

    // Handle props validation errors
    if (!validation.isValid) {
      return {
        hasAccess: false,
        isLoading: false,
        error: `Invalid props: ${validation.errors.join(', ')}`,
        denialReason: null,
        requiredRole: null,
        requiredPermission: null,
        educationalContext: props.educationalContext || null,
        isOfflineCapable: props.offlineCapable || false,
        complianceStatus: 'violation',
        accessLevel: EDUCATIONAL_ACCESS_LEVELS.PUBLIC,
        timestamp: Date.now()
      };
    }

    // Perform comprehensive permission evaluation
    return evaluatePermissionAccess(evaluationContext);
  }, [authLoading, permissionsLoading, permissionsError, validation, evaluationContext]);

  // Handle permission check callback
  const handlePermissionCheck = useCallback((result: PermissionEvaluationResult) => {
    if (props.onPermissionCheck) {
      props.onPermissionCheck(result);
    }

    // Track permission check for analytics
    console.log('Permission check result:', {
      hasAccess: result.hasAccess,
      accessLevel: result.accessLevel,
      userRole: user?.role,
      schoolId: props.educationalContext?.schoolId,
      timestamp: result.timestamp
    });
  }, [props.onPermissionCheck, user?.role, props.educationalContext?.schoolId]);

  // Handle access denied callback
  const handleAccessDenied = useCallback((reason: string, context: any) => {
    if (props.onAccessDenied) {
      props.onAccessDenied(reason, context);
    }

    // Log access denial for educational compliance audit
    console.log('Access denied:', {
      reason,
      userRole: user?.role,
      schoolId: props.educationalContext?.schoolId,
      context,
      timestamp: Date.now()
    });
  }, [props.onAccessDenied, user?.role, props.educationalContext?.schoolId]);

  // Effect for permission check notifications
  useEffect(() => {
    handlePermissionCheck(evaluationResult);

    // Handle access denied scenarios
    if (!evaluationResult.hasAccess && !evaluationResult.isLoading && !evaluationResult.error) {
      handleAccessDenied(
        evaluationResult.denialReason || 'Access denied',
        {
          requiredRole: evaluationResult.requiredRole,
          requiredPermission: evaluationResult.requiredPermission,
          educationalContext: evaluationResult.educationalContext
        }
      );
    }
  }, [evaluationResult, handlePermissionCheck, handleAccessDenied]);

  // Render permission-controlled content with error boundary
  return (
    <ErrorBoundary
      FallbackComponent={(fallbackProps) => (
        <ErrorFallback
          {...fallbackProps}
          educationalContext={props.educationalContext || {
            schoolId: 'unknown',
            academicYear: '2024-2025',
            gradeLevel: 'unknown',
            complianceLevel: 'basic',
            ferpaRestrictions: true,
            coppaRestrictions: false
          }}
        />
      )}
      onError={(error, errorInfo) => {
        handleError(error, {
          educationalContext: {
            entityType: 'permission_guard',
            operation: 'render',
            userId: user?.userId || 'unknown',
            schoolId: props.educationalContext?.schoolId || 'unknown'
          },
          errorInfo
        });
      }}
    >
      {renderPermissionContent(evaluationResult, props.children, props)}
    </ErrorBoundary>
  );
};

// =============================================================================
// ADDITIONAL EXPORTS AND UTILITIES
// =============================================================================

/**
 * Higher-order component wrapper for adding permission guarding to any React component 
 * with educational context.
 */
export const withPermissionGuard = <T extends object>(
  Component: React.ComponentType<T>,
  guardProps: Partial<PermissionGuardProps>
): React.ComponentType<T> => {
  const WrappedComponent = (props: T) => (
    <PermissionGuard {...guardProps}>
      <Component {...props} />
    </PermissionGuard>
  );

  WrappedComponent.displayName = `withPermissionGuard(${Component.displayName || Component.name})`;
  return WrappedComponent;
};

/**
 * Custom hook for permission checking logic that can be used independently of the component.
 */
export const usePermissionGuard = (props: Partial<PermissionGuardProps>): PermissionEvaluationResult => {
  const { user } = useAuth();
  const { isOffline } = useOfflineStatus();

  return useMemo(() => {
    const context: PermissionEvaluationContext = {
      user,
      props: props as PermissionGuardProps,
      isOffline,
      educationalContext: props.educationalContext || null,
      permissionCache: new Map(),
      timestamp: Date.now()
    };

    return evaluatePermissionAccess(context);
  }, [user, props, isOffline]);
};

// Export types for external use
export type { 
  PermissionGuardProps, 
  PermissionEvaluationResult, 
  AccessDeniedMessage, 
  PermissionEvaluationContext,
  EducationalContext
};