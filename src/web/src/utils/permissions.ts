/**
 * Comprehensive Permission Utility Functions for School Management System PWA
 * 
 * Provides client-side permission validation, educational constraint checking, FERPA/COPPA compliance utilities,
 * and offline-first permission operations. Implements utility functions for role-based access control,
 * educational resource permission validation, constraint evaluation, and permission caching for optimal
 * PWA performance in educational environments with seamless offline capability.
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 * @offline-first Supports 30-day offline capability with comprehensive permission caching
 * @performance Optimized for resource-constrained educational environments
 */

// =============================================================================
// IMPORTS AND DEPENDENCIES
// =============================================================================

// Internal imports for permission constants and role definitions
import {
  EDUCATIONAL_RESOURCES,
  ROLE_PERMISSION_MATRIX,
  PERMISSION_CONSTRAINTS,
} from '../constants/permissions';

// Role definitions and hierarchy functions
import {
  EDUCATIONAL_ROLES,
  ROLE_HIERARCHY,
} from '../constants/roles';

// Type definitions for authentication and authorization
import {
  UserRole,
  PermissionAction,
  AuthUser,
  Permission,
  PermissionConstraint,
} from '../types/auth';

// Educational data model types
import {
  Student,
} from '../types/student';

import {
  Class,
} from '../types/class';

// Utility functions for age calculation and secure storage
import {
  calculateAge,
} from './dateTime';

import {
  getSecureItem,
  setSecureItem,
  removeSecureItem,
} from './localStorage';

// Validation utilities for compliance checking
import {
  validateFormData,
  validateCOPPACompliance,
  validateFERPACompliance,
} from './validation';

// =============================================================================
// GLOBAL CONSTANTS FOR PERMISSION OPERATIONS
// =============================================================================

/** localStorage key for cached permission evaluations with educational context */
const PERMISSION_CACHE_KEY = 'edu_permission_cache';

/** localStorage key for cached user permission context including role hierarchy */
const USER_CONTEXT_CACHE_KEY = 'edu_user_context';

/** 15-minute cache duration for constraint evaluations to optimize offline performance */
const CONSTRAINT_CACHE_DURATION = 15 * 60 * 1000;

/** Age threshold for COPPA compliance checking in educational environments */
const COPPA_AGE_THRESHOLD = 13;

/** Cache for role hierarchy calculations to optimize permission inheritance */
const PERMISSION_HIERARCHY_CACHE = new Map<string, Set<string>>();

/** Cache for constraint evaluation results to improve offline performance */
const CONSTRAINT_EVALUATION_CACHE = new Map<string, boolean>();

// =============================================================================
// TYPE DEFINITIONS FOR PERMISSION OPERATIONS
// =============================================================================

/**
 * Permission context interface for educational validation scope
 */
export interface PermissionContext {
  /** School identifier for institutional scope validation */
  schoolId?: string;
  /** Resource identifier for specific resource access validation */
  resourceId?: string;
  /** Current academic year for temporal permission validation */
  academicYear?: string;
  /** Grade level for educational access control */
  gradeLevel?: string;
  /** Department for administrative scope validation */
  department?: string;
  /** Class identifier for teacher assignment validation */
  classId?: string;
  /** Student identifier for FERPA/COPPA compliance validation */
  studentId?: string;
  /** Additional context metadata for custom constraints */
  metadata?: Record<string, unknown>;
}

/**
 * Comprehensive permission validation result with educational compliance
 */
export interface PermissionValidationResult {
  /** Overall permission access status */
  hasAccess: boolean;
  /** Detailed constraint evaluation results with educational context */
  constraints: ConstraintEvaluationResult[];
  /** Educational compliance validation status including FERPA/COPPA */
  complianceStatus: ComplianceValidationResult;
  /** Cache timestamp for offline performance optimization */
  cacheTimestamp: number;
  /** Educational context metadata for audit trail */
  educationalContext?: Record<string, unknown>;
  /** Permission hierarchy information for debugging */
  hierarchyInfo?: PermissionHierarchyInfo;
}

/**
 * Student access validation result with educational compliance details
 */
export interface StudentAccessResult {
  /** Overall student data access permission */
  canAccess: boolean;
  /** FERPA compliance validation status */
  ferpaCompliant: boolean;
  /** COPPA compliance validation status for children under 13 */
  coppaCompliant: boolean;
  /** Class assignment validation for teacher access */
  classAssignmentValid: boolean;
  /** Access level granted (read, write, full) */
  accessLevel: string;
  /** Parental consent status for COPPA-protected students */
  parentalConsentRequired: boolean;
  /** Educational interest justification for FERPA compliance */
  legitimateEducationalInterest: boolean;
  /** Additional constraints that must be satisfied */
  additionalConstraints: string[];
}

/**
 * Class access validation result with teacher assignment verification
 */
export interface ClassAccessResult {
  /** Overall class access permission */
  canAccess: boolean;
  /** Teacher assignment verification status */
  teacherAssigned: boolean;
  /** Grade level restriction validation */
  gradeRestriction: boolean;
  /** Type of access granted (instructor, observer, administrator) */
  accessType: string;
  /** Academic year validity for class access */
  academicYearValid: boolean;
  /** Department authorization for class access */
  departmentAuthorized: boolean;
}

/**
 * Supply access validation result with allocation authority
 */
export interface SupplyAccessResult {
  /** Overall supply access permission */
  canAccess: boolean;
  /** Allocation authority verification */
  allocationAuthorized: boolean;
  /** Category-specific access permissions */
  categoryPermissions: Record<string, boolean>;
  /** Budget constraint validation */
  budgetConstraintsMet: boolean;
  /** Audit trail requirement compliance */
  auditTrailRequired: boolean;
}

/**
 * Infrastructure access validation result with safety compliance
 */
export interface InfrastructureAccessResult {
  /** Overall infrastructure access permission */
  canAccess: boolean;
  /** Maintenance authority verification */
  maintenanceAuthorized: boolean;
  /** Safety clearance validation */
  safetyClearanceValid: boolean;
  /** Work order authorization status */
  workOrderRequired: boolean;
  /** GPS tracking permission status */
  gpsTrackingAllowed: boolean;
}

/**
 * Constraint evaluation result with educational context
 */
export interface ConstraintEvaluationResult {
  /** Unique constraint identifier */
  constraintId: string;
  /** Constraint satisfaction status */
  satisfied: boolean;
  /** Human-readable reason for constraint result */
  reason: string;
  /** Educational context relevance flag */
  educationalContext: boolean;
  /** Constraint severity level */
  severity: 'low' | 'medium' | 'high' | 'critical';
  /** Recommended actions for constraint satisfaction */
  recommendations: string[];
}

/**
 * Educational compliance validation result
 */
export interface ComplianceValidationResult {
  /** FERPA compliance status */
  ferpaCompliant: boolean;
  /** COPPA compliance status for children under 13 */
  coppaCompliant: boolean;
  /** State privacy law compliance status */
  stateComplianceValid: boolean;
  /** Violations found during validation */
  violations: string[];
  /** Compliance recommendations */
  recommendations: string[];
}

/**
 * Permission hierarchy information for debugging and audit
 */
export interface PermissionHierarchyInfo {
  /** Direct permissions assigned to user role */
  directPermissions: string[];
  /** Permissions inherited through role hierarchy */
  inheritedPermissions: string[];
  /** Role hierarchy chain for current user */
  roleChain: string[];
  /** Permission source mapping */
  permissionSources: Record<string, string>;
}

/**
 * Effective permissions result with comprehensive aggregation
 */
export interface EffectivePermissions {
  /** Direct permissions assigned to user roles */
  directPermissions: string[];
  /** Permissions inherited through role hierarchy */
  inheritedPermissions: string[];
  /** Final effective permissions after constraint evaluation */
  effectivePermissions: string[];
  /** Active constraints affecting permissions */
  constraints: PermissionConstraint[];
  /** Educational context for permission evaluation */
  educationalContext: PermissionContext;
  /** Cache expiration timestamp */
  expiresAt: number;
}

/**
 * Bulk operation validation result for educational workflows
 */
export interface BulkOperationResult {
  /** Overall bulk operation authorization */
  authorized: boolean;
  /** Maximum batch size allowed */
  maxBatchSize: number;
  /** Resource constraints for bulk operation */
  resourceConstraints: Record<string, number>;
  /** Educational policy compliance requirements */
  complianceRequirements: string[];
  /** Audit trail requirements for bulk changes */
  auditRequirements: string[];
}

/**
 * Cache operation result for permission caching management
 */
export interface CacheClearResult {
  /** Number of cache entries removed */
  itemsRemoved: number;
  /** Storage space freed in bytes */
  spaceFreed: number;
  /** Cache operation errors encountered */
  errors: string[];
}

/**
 * Permission utility constants for educational configuration
 */
export interface PermissionUtilities {
  /** Permission cache storage key */
  PERMISSION_CACHE_KEY: string;
  /** COPPA age threshold for privacy protection */
  COPPA_AGE_THRESHOLD: number;
  /** Constraint cache duration for performance optimization */
  CONSTRAINT_CACHE_DURATION: number;
}

// =============================================================================
// CORE PERMISSION VALIDATION FUNCTIONS
// =============================================================================

/**
 * Check if user has specific permission with optional constraint validation for educational resources.
 * Provides quick permission validation with caching for offline-first operations.
 * 
 * @param user - User object with roles, permissions, and educational context
 * @param permissionId - Specific permission identifier to check
 * @param context - Optional context for constraint validation and educational compliance
 * @returns True if user has the specified permission with all constraints satisfied
 */
export async function hasPermission(
  user: AuthUser,
  permissionId: string,
  context?: PermissionContext
): Promise<boolean> {
  try {
    // Validate input parameters and user authentication status
    if (!user || !permissionId) {
      return false;
    }

    // Check permission cache for recent evaluations to optimize performance
    const cacheKey = generatePermissionCacheKey(user.userId, permissionId, context);
    const cachedResult = await getCachedPermissionResult(cacheKey);
    
    if (cachedResult && cachedResult.hasAccess !== undefined) {
      return cachedResult.hasAccess;
    }

    // Evaluate direct permissions assigned to user roles
    let hasDirectPermission = false;
    for (const role of user.roles) {
      const rolePermissions = ROLE_PERMISSION_MATRIX[role] || [];
      if (rolePermissions.includes(permissionId)) {
        hasDirectPermission = true;
        break;
      }
    }

    // Check inherited permissions through role hierarchy if no direct match
    let hasInheritedPermission = false;
    if (!hasDirectPermission) {
      for (const role of user.roles) {
        const parentRoles = ROLE_HIERARCHY.getParentRoles(role);
        for (const parentRole of parentRoles) {
          const parentPermissions = ROLE_PERMISSION_MATRIX[parentRole] || [];
          if (parentPermissions.includes(permissionId)) {
            hasInheritedPermission = true;
            break;
          }
        }
        if (hasInheritedPermission) break;
      }
    }

    const hasBasicPermission = hasDirectPermission || hasInheritedPermission;

    if (!hasBasicPermission) {
      // Cache negative result for performance
      await cachePermissionResult(cacheKey, {
        hasAccess: false,
        constraints: [],
        complianceStatus: {
          ferpaCompliant: false,
          coppaCompliant: false,
          stateComplianceValid: false,
          violations: ['Missing required permission'],
          recommendations: ['Contact administrator for permission assignment']
        },
        cacheTimestamp: Date.now()
      });
      return false;
    }

    // Validate permission constraints against provided context
    let constraintsValid = true;
    const constraintResults: ConstraintEvaluationResult[] = [];
    
    if (context && user.constraints) {
      const constraintEvaluation = await evaluateConstraints(user.constraints, {
        ...context,
        userId: user.userId,
        userRoles: user.roles
      }, user);
      
      constraintResults.push(...constraintEvaluation.constraints);
      constraintsValid = constraintEvaluation.allConstraintsSatisfied;
    }

    // Apply educational compliance rules (FERPA/COPPA) if applicable
    const complianceResult = await validateEducationalCompliance(user, permissionId, context);
    const isCompliant = complianceResult.ferpaCompliant && complianceResult.coppaCompliant;

    const finalResult = hasBasicPermission && constraintsValid && isCompliant;

    // Cache permission result for offline operations and performance
    const validationResult: PermissionValidationResult = {
      hasAccess: finalResult,
      constraints: constraintResults,
      complianceStatus: complianceResult,
      cacheTimestamp: Date.now()
    };

    await cachePermissionResult(cacheKey, validationResult);

    // Return permission validation result with constraint satisfaction
    return finalResult;

  } catch (error) {
    console.error('Error evaluating permission:', error);
    return false;
  }
}

/**
 * Check if user has any of the specified permissions for flexible educational resource access validation
 * with role-based fallback options.
 * 
 * @param user - User object with educational roles and permission context
 * @param permissionIds - Array of permission identifiers to check
 * @param context - Optional context for educational constraint validation
 * @returns True if user has at least one of the specified permissions
 */
export async function hasAnyPermission(
  user: AuthUser,
  permissionIds: string[],
  context?: PermissionContext
): Promise<boolean> {
  try {
    // Validate input parameters and permission ID array
    if (!user || !permissionIds || permissionIds.length === 0) {
      return false;
    }

    // Check permission cache for any previously validated permissions
    const cachePromises = permissionIds.map(async permissionId => {
      const cacheKey = generatePermissionCacheKey(user.userId, permissionId, context);
      const cachedResult = await getCachedPermissionResult(cacheKey);
      return cachedResult?.hasAccess === true;
    });

    const cachedResults = await Promise.all(cachePromises);
    if (cachedResults.some(result => result === true)) {
      return true;
    }

    // Iterate through permission IDs with early return optimization
    for (const permissionId of permissionIds) {
      const hasThisPermission = await hasPermission(user, permissionId, context);
      
      if (hasThisPermission) {
        // Cache positive results for offline operation efficiency
        return true;
      }
    }

    // Return true on first permission match with constraints satisfied
    return false;

  } catch (error) {
    console.error('Error evaluating any permission:', error);
    return false;
  }
}

/**
 * Check if user has all specified permissions for comprehensive educational resource access validation
 * requiring multiple permission types.
 * 
 * @param user - User object with educational context and permission details
 * @param permissionIds - Array of required permission identifiers
 * @param context - Optional context for educational compliance validation
 * @returns True if user has all specified permissions with constraints satisfied
 */
export async function hasAllPermissions(
  user: AuthUser,
  permissionIds: string[],
  context?: PermissionContext
): Promise<boolean> {
  try {
    // Validate input parameters and required permissions array
    if (!user || !permissionIds || permissionIds.length === 0) {
      return false;
    }

    // Check permission cache for bulk permission validation
    const permissionPromises = permissionIds.map(async permissionId => 
      await hasPermission(user, permissionId, context)
    );

    const permissionResults = await Promise.all(permissionPromises);

    // Return false immediately if any permission fails validation
    const allPermissionsGranted = permissionResults.every(result => result === true);

    return allPermissionsGranted;

  } catch (error) {
    console.error('Error evaluating all permissions:', error);
    return false;
  }
}

// =============================================================================
// EDUCATIONAL RESOURCE ACCESS VALIDATION
// =============================================================================

/**
 * Educational-specific utility to check if user can access student data with FERPA compliance,
 * COPPA validation, and class assignment constraints.
 * 
 * @param user - User with educational roles and school context
 * @param student - Student record for access validation
 * @param action - Specific action to perform on student data
 * @param options - Optional access configuration and compliance settings
 * @returns Detailed access result with FERPA/COPPA compliance and constraint validation
 */
export async function canAccessStudent(
  user: AuthUser,
  student: Student,
  action: PermissionAction,
  options?: {
    requireClassAssignment?: boolean;
    checkParentalConsent?: boolean;
    auditAccess?: boolean;
  }
): Promise<StudentAccessResult> {
  try {
    const result: StudentAccessResult = {
      canAccess: false,
      ferpaCompliant: false,
      coppaCompliant: false,
      classAssignmentValid: false,
      accessLevel: 'none',
      parentalConsentRequired: false,
      legitimateEducationalInterest: false,
      additionalConstraints: []
    };

    // Validate user authentication and educational role context
    if (!user || !student) {
      return result;
    }

    // Check basic student data access permissions for user role
    const basePermission = `${EDUCATIONAL_RESOURCES.STUDENTS}.${action}`;
    const hasBasePermission = await hasPermission(user, basePermission, {
      schoolId: user.schoolId,
      resourceId: student.studentId,
      studentId: student.studentId
    });

    if (!hasBasePermission) {
      return result;
    }

    // Validate FERPA compliance and educational interest requirements
    result.ferpaCompliant = await validateFERPAAccess(user, student, {
      purpose: `Student ${action} operation`,
      justification: 'Legitimate educational interest',
      accessLevel: action === PermissionAction.READ ? 'read' : 'modify'
    });

    // Check COPPA compliance if student is under 13 years old
    if (student.personalInfo?.dateOfBirth) {
      const studentAge = calculateAge(student.personalInfo.dateOfBirth);
      if (studentAge < COPPA_AGE_THRESHOLD) {
        result.coppaCompliant = await validateCOPPAAccess(user, student, {
          dataUsageIntent: `Student ${action} for educational purposes`,
          parentalConsentVerified: student.coppaConsentInfo?.parentGuardianConsent || false
        });
        
        result.parentalConsentRequired = !result.coppaCompliant;
        
        if (!result.coppaCompliant) {
          result.additionalConstraints.push('Parental consent required for COPPA compliance');
        }
      } else {
        result.coppaCompliant = true;
      }
    }

    // Validate class assignment constraints for teacher access
    if (options?.requireClassAssignment && user.roles.includes(UserRole.TEACHER)) {
      result.classAssignmentValid = await validateTeacherClassAssignment(
        user.userId,
        student.academicInfo?.currentClassId || ''
      );
      
      if (!result.classAssignmentValid) {
        result.additionalConstraints.push('Teacher must be assigned to student\'s class');
      }
    } else {
      result.classAssignmentValid = true;
    }

    // Apply school scope limitations and geographic restrictions
    const schoolScopeValid = user.schoolId === student.academicInfo?.schoolId;
    if (!schoolScopeValid) {
      result.additionalConstraints.push('Student not within user\'s school scope');
    }

    // Determine access level based on role and compliance
    if (result.ferpaCompliant && result.coppaCompliant && result.classAssignmentValid && schoolScopeValid) {
      result.canAccess = true;
      result.legitimateEducationalInterest = true;
      
      // Set access level based on user role
      if (user.roles.includes(UserRole.DISTRICT_ADMIN) || user.roles.includes(UserRole.PRINCIPAL)) {
        result.accessLevel = 'full';
      } else if (user.roles.includes(UserRole.TEACHER) && result.classAssignmentValid) {
        result.accessLevel = action === PermissionAction.READ ? 'read' : 'limited_modify';
      } else {
        result.accessLevel = 'read';
      }
    }

    // Return comprehensive access result with compliance status
    return result;

  } catch (error) {
    console.error('Error validating student access:', error);
    return {
      canAccess: false,
      ferpaCompliant: false,
      coppaCompliant: false,
      classAssignmentValid: false,
      accessLevel: 'none',
      parentalConsentRequired: true,
      legitimateEducationalInterest: false,
      additionalConstraints: ['System error during access validation']
    };
  }
}

/**
 * Educational-specific utility to validate class access permissions with teacher assignment validation,
 * grade level restrictions, and academic year constraints.
 * 
 * @param user - User with educational context and role assignments
 * @param classData - Class information for access validation
 * @param action - Specific action to perform on class data
 * @param options - Optional class access configuration
 * @returns Class access validation result with educational constraints and assignment verification
 */
export async function canAccessClass(
  user: AuthUser,
  classData: Class,
  action: PermissionAction,
  options?: {
    requireTeacherAssignment?: boolean;
    checkGradeAuthorization?: boolean;
    validateAcademicYear?: boolean;
  }
): Promise<ClassAccessResult> {
  try {
    const result: ClassAccessResult = {
      canAccess: false,
      teacherAssigned: false,
      gradeRestriction: false,
      accessType: 'none',
      academicYearValid: false,
      departmentAuthorized: false
    };

    // Validate user educational role and class access permissions
    if (!user || !classData) {
      return result;
    }

    const basePermission = `${EDUCATIONAL_RESOURCES.CLASSES}.${action}`;
    const hasBasePermission = await hasPermission(user, basePermission, {
      schoolId: user.schoolId,
      resourceId: classData.classId,
      classId: classData.classId,
      gradeLevel: classData.gradeLevel
    });

    if (!hasBasePermission) {
      return result;
    }

    // Check teacher assignment constraints for class-specific access
    if (options?.requireTeacherAssignment && user.roles.includes(UserRole.TEACHER)) {
      result.teacherAssigned = classData.primaryTeacher?.teacherId === user.userId ||
        classData.supportTeachers?.some(teacher => teacher.teacherId === user.userId) ||
        false;
    } else {
      result.teacherAssigned = true;
    }

    // Validate grade level restrictions and academic department permissions
    if (options?.checkGradeAuthorization) {
      // Check if user has authorization for this grade level
      result.gradeRestriction = await validateGradeLevelAuthorization(user, classData.gradeLevel);
    } else {
      result.gradeRestriction = true;
    }

    // Apply school scope limitations and administrative oversight
    const schoolScopeValid = user.schoolId === classData.schoolId;

    // Check academic year constraints and semester limitations
    if (options?.validateAcademicYear) {
      result.academicYearValid = await validateAcademicYearAccess(
        classData.academicYear,
        user.constraints || []
      );
    } else {
      result.academicYearValid = true;
    }

    // Determine access type based on role and constraints
    if (result.teacherAssigned && result.gradeRestriction && schoolScopeValid && result.academicYearValid) {
      result.canAccess = true;
      result.departmentAuthorized = true;
      
      // Set access type based on user role
      if (user.roles.includes(UserRole.DISTRICT_ADMIN) || user.roles.includes(UserRole.PRINCIPAL)) {
        result.accessType = 'administrator';
      } else if (user.roles.includes(UserRole.TEACHER) && result.teacherAssigned) {
        result.accessType = classData.primaryTeacher?.teacherId === user.userId ? 'instructor' : 'collaborator';
      } else {
        result.accessType = 'observer';
      }
    }

    // Return detailed class access result with constraint validation
    return result;

  } catch (error) {
    console.error('Error validating class access:', error);
    return {
      canAccess: false,
      teacherAssigned: false,
      gradeRestriction: false,
      accessType: 'none',
      academicYearValid: false,
      departmentAuthorized: false
    };
  }
}

/**
 * Supply chain permission validation with allocation authority checking, category restrictions,
 * and inventory management constraints for educational resources.
 * 
 * @param user - User with supply management roles and permissions
 * @param supplyId - Supply item identifier for access validation
 * @param action - Supply management action to validate
 * @param options - Optional supply access configuration
 * @returns Supply access validation result with allocation authority and category permissions
 */
export async function canAccessSupply(
  user: AuthUser,
  supplyId: string,
  action: PermissionAction,
  options?: {
    categoryRestrictions?: string[];
    budgetLimits?: Record<string, number>;
    requireApproval?: boolean;
  }
): Promise<SupplyAccessResult> {
  try {
    const result: SupplyAccessResult = {
      canAccess: false,
      allocationAuthorized: false,
      categoryPermissions: {},
      budgetConstraintsMet: false,
      auditTrailRequired: false
    };

    // Validate user supply management permissions and role authority
    if (!user || !supplyId) {
      return result;
    }

    const basePermission = `${EDUCATIONAL_RESOURCES.SUPPLIES}.${action}`;
    const hasBasePermission = await hasPermission(user, basePermission, {
      schoolId: user.schoolId,
      resourceId: supplyId
    });

    if (!hasBasePermission) {
      return result;
    }

    // Check supply category access restrictions and department limitations
    if (options?.categoryRestrictions) {
      for (const category of options.categoryRestrictions) {
        const categoryPermission = `${EDUCATIONAL_RESOURCES.SUPPLIES}.${category}.${action}`;
        result.categoryPermissions[category] = await hasPermission(user, categoryPermission, {
          schoolId: user.schoolId,
          department: category
        });
      }
      
      // Check if user has access to at least one required category
      const hasCategoryAccess = Object.values(result.categoryPermissions).some(access => access);
      if (!hasCategoryAccess) {
        return result;
      }
    }

    // Validate allocation authority and budget constraints
    if (user.roles.includes(UserRole.SUPPLY_OFFICER) || user.roles.includes(UserRole.PRINCIPAL)) {
      result.allocationAuthorized = true;
      
      // Check budget constraints if specified
      if (options?.budgetLimits && user.constraints) {
        result.budgetConstraintsMet = await validateBudgetConstraints(
          user.constraints,
          options.budgetLimits,
          action
        );
      } else {
        result.budgetConstraintsMet = true;
      }
    }

    // Apply school scope limitations for supply access
    const schoolScopeValid = user.schoolId !== undefined;

    // Determine if audit trail is required for supply management actions
    result.auditTrailRequired = [
      PermissionAction.CREATE,
      PermissionAction.UPDATE,
      PermissionAction.DELETE
    ].includes(action) || options?.requireApproval === true;

    // Set final access determination
    result.canAccess = hasBasePermission && 
                      result.allocationAuthorized && 
                      result.budgetConstraintsMet && 
                      schoolScopeValid;

    // Return supply access result with authority validation
    return result;

  } catch (error) {
    console.error('Error validating supply access:', error);
    return {
      canAccess: false,
      allocationAuthorized: false,
      categoryPermissions: {},
      budgetConstraintsMet: false,
      auditTrailRequired: true
    };
  }
}

/**
 * Infrastructure access validation with facility management permissions, maintenance authority checking,
 * and safety compliance requirements for educational facilities.
 * 
 * @param user - User with infrastructure management roles
 * @param facilityId - Facility identifier for access validation
 * @param action - Infrastructure management action to validate
 * @param options - Optional infrastructure access configuration
 * @returns Infrastructure access validation with maintenance authority and safety compliance
 */
export async function canAccessInfrastructure(
  user: AuthUser,
  facilityId: string,
  action: PermissionAction,
  options?: {
    requireSafetyClearance?: boolean;
    maintenanceWindowRequired?: boolean;
    gpsTrackingEnabled?: boolean;
  }
): Promise<InfrastructureAccessResult> {
  try {
    const result: InfrastructureAccessResult = {
      canAccess: false,
      maintenanceAuthorized: false,
      safetyClearanceValid: false,
      workOrderRequired: false,
      gpsTrackingAllowed: false
    };

    // Validate user infrastructure management permissions
    if (!user || !facilityId) {
      return result;
    }

    const basePermission = `${EDUCATIONAL_RESOURCES.INFRASTRUCTURE}.${action}`;
    const hasBasePermission = await hasPermission(user, basePermission, {
      schoolId: user.schoolId,
      resourceId: facilityId
    });

    if (!hasBasePermission) {
      return result;
    }

    // Check facility-specific access restrictions and safety clearance
    if (options?.requireSafetyClearance) {
      result.safetyClearanceValid = await validateSafetyClearance(user, facilityId);
    } else {
      result.safetyClearanceValid = true;
    }

    // Validate maintenance authority and work order permissions
    if (user.roles.includes(UserRole.PRINCIPAL) || 
        user.roles.includes(UserRole.DISTRICT_ADMIN)) {
      result.maintenanceAuthorized = true;
      
      // Check if work orders are required for this action
      result.workOrderRequired = [
        PermissionAction.UPDATE,
        PermissionAction.DELETE
      ].includes(action) && options?.maintenanceWindowRequired === true;
    }

    // Apply school scope and facility type limitations
    const schoolScopeValid = user.schoolId !== undefined;

    // Validate GPS tracking permissions and location access
    if (options?.gpsTrackingEnabled) {
      result.gpsTrackingAllowed = await hasPermission(user, 'infrastructure.location.read', {
        schoolId: user.schoolId,
        resourceId: facilityId
      });
    }

    // Set final access determination
    result.canAccess = hasBasePermission && 
                      result.safetyClearanceValid && 
                      schoolScopeValid;

    // Return infrastructure access result with safety validation
    return result;

  } catch (error) {
    console.error('Error validating infrastructure access:', error);
    return {
      canAccess: false,
      maintenanceAuthorized: false,
      safetyClearanceValid: false,
      workOrderRequired: true,
      gpsTrackingAllowed: false
    };
  }
}

// =============================================================================
// CONSTRAINT EVALUATION AND COMPLIANCE FUNCTIONS
// =============================================================================

/**
 * Comprehensive constraint evaluation for educational permissions with context-aware validation,
 * role-based restrictions, and compliance checking.
 * 
 * @param constraints - Array of permission constraints to evaluate
 * @param context - Educational context for constraint evaluation
 * @param user - User context for role-based constraint validation
 * @returns Detailed constraint evaluation result with individual constraint status and overall validation
 */
export async function evaluateConstraints(
  constraints: PermissionConstraint[],
  context: PermissionContext & { userId?: string; userRoles?: UserRole[] },
  user: AuthUser
): Promise<{
  allConstraintsSatisfied: boolean;
  constraints: ConstraintEvaluationResult[];
  failedConstraints: string[];
  criticalViolations: string[];
}> {
  try {
    const results: ConstraintEvaluationResult[] = [];
    let allSatisfied = true;
    const failedConstraints: string[] = [];
    const criticalViolations: string[] = [];

    // Validate constraint array and evaluation context
    if (!constraints || constraints.length === 0) {
      return {
        allConstraintsSatisfied: true,
        constraints: [],
        failedConstraints: [],
        criticalViolations: []
      };
    }

    // Check constraint evaluation cache for performance optimization
    for (const constraint of constraints) {
      const cacheKey = generateConstraintCacheKey(constraint, context, user);
      let constraintResult = CONSTRAINT_EVALUATION_CACHE.get(cacheKey);

      if (constraintResult === undefined) {
        // Evaluate constraint based on type and educational context
        constraintResult = await evaluateIndividualConstraint(constraint, context, user);
        
        // Cache constraint evaluation results for offline operations
        CONSTRAINT_EVALUATION_CACHE.set(cacheKey, constraintResult);
        
        // Set cache expiration
        setTimeout(() => {
          CONSTRAINT_EVALUATION_CACHE.delete(cacheKey);
        }, CONSTRAINT_CACHE_DURATION);
      }

      const evaluationResult: ConstraintEvaluationResult = {
        constraintId: constraint.type,
        satisfied: constraintResult,
        reason: await getConstraintEvaluationReason(constraint, context, constraintResult),
        educationalContext: isEducationalConstraint(constraint.type),
        severity: getConstraintSeverity(constraint.type),
        recommendations: await getConstraintRecommendations(constraint, constraintResult)
      };

      results.push(evaluationResult);

      if (!constraintResult) {
        allSatisfied = false;
        failedConstraints.push(constraint.type);
        
        if (evaluationResult.severity === 'critical') {
          criticalViolations.push(constraint.type);
        }
      }
    }

    // Return comprehensive constraint evaluation with failure details
    return {
      allConstraintsSatisfied: allSatisfied,
      constraints: results,
      failedConstraints,
      criticalViolations
    };

  } catch (error) {
    console.error('Error evaluating constraints:', error);
    return {
      allConstraintsSatisfied: false,
      constraints: [{
        constraintId: 'system_error',
        satisfied: false,
        reason: 'System error during constraint evaluation',
        educationalContext: false,
        severity: 'critical',
        recommendations: ['Contact system administrator']
      }],
      failedConstraints: ['system_error'],
      criticalViolations: ['system_error']
    };
  }
}

/**
 * FERPA compliance validation for educational record access with legitimate educational interest verification,
 * consent checking, and disclosure logging.
 * 
 * @param user - User requesting FERPA-protected data access
 * @param student - Student whose records are being accessed
 * @param request - Detailed access request with purpose and scope
 * @returns FERPA compliance validation result with access authorization and logging requirements
 */
export async function validateFERPAAccess(
  user: AuthUser,
  student: Student,
  request: {
    purpose: string;
    justification: string;
    accessLevel: 'read' | 'modify' | 'disclose';
    thirdPartyDisclosure?: boolean;
  }
): Promise<{
  accessAuthorized: boolean;
  legitimateEducationalInterest: boolean;
  consentRequired: boolean;
  disclosureLoggingRequired: boolean;
  accessRestrictions: string[];
  complianceNotes: string[];
}> {
  try {
    const result = {
      accessAuthorized: false,
      legitimateEducationalInterest: false,
      consentRequired: false,
      disclosureLoggingRequired: true,
      accessRestrictions: [] as string[],
      complianceNotes: [] as string[]
    };

    // Validate user educational role and legitimate educational interest
    if (!user || !student) {
      result.complianceNotes.push('Invalid user or student data for FERPA validation');
      return result;
    }

    // Check if user has legitimate educational interest
    const hasEducationalRole = [
      UserRole.TEACHER,
      UserRole.PRINCIPAL,
      UserRole.DISTRICT_ADMIN
    ].includes(user.roles[0]);

    if (!hasEducationalRole) {
      result.complianceNotes.push('User role does not establish legitimate educational interest');
      return result;
    }

    result.legitimateEducationalInterest = true;

    // Validate educational purpose and necessity for data access
    const purposeValid = await validateEducationalPurpose(request.purpose, user.roles);
    if (!purposeValid) {
      result.accessRestrictions.push('Access purpose does not meet educational necessity requirements');
      return result;
    }

    // Check directory information opt-out status and restrictions
    if (student.ferpaRightsInfo?.directoryInfoOptOut) {
      result.accessRestrictions.push('Student has opted out of directory information disclosure');
    }

    // Validate consent requirements for disclosure and sharing
    if (request.thirdPartyDisclosure || request.accessLevel === 'disclose') {
      result.consentRequired = true;
      
      if (!student.ferpaRightsInfo?.parentalConsent && !student.ferpaRightsInfo?.studentConsent) {
        result.accessRestrictions.push('Third-party disclosure requires explicit consent');
        return result;
      }
    }

    // Apply data minimization principles and access limitation
    const dataMinimizationCompliant = await validateDataMinimization(
      request.accessLevel,
      request.purpose,
      user.roles
    );
    
    if (!dataMinimizationCompliant) {
      result.accessRestrictions.push('Request violates data minimization principles');
    }

    // Determine final authorization
    result.accessAuthorized = result.legitimateEducationalInterest && 
                             purposeValid && 
                             dataMinimizationCompliant && 
                             result.accessRestrictions.length === 0;

    if (result.accessAuthorized) {
      result.complianceNotes.push('FERPA access authorized with legitimate educational interest');
    }

    // Log FERPA access request for audit trail compliance
    if (result.disclosureLoggingRequired) {
      await logFERPAAccess(user, student, request, result);
    }

    // Return FERPA validation result with access terms and restrictions
    return result;

  } catch (error) {
    console.error('Error validating FERPA access:', error);
    return {
      accessAuthorized: false,
      legitimateEducationalInterest: false,
      consentRequired: true,
      disclosureLoggingRequired: true,
      accessRestrictions: ['System error during FERPA validation'],
      complianceNotes: ['Contact privacy officer for manual review']
    };
  }
}

/**
 * COPPA compliance validation for student data access with age verification, parental consent checking,
 * and data usage restrictions for children under 13.
 * 
 * @param user - User requesting access to potentially COPPA-protected data
 * @param student - Student record for COPPA compliance evaluation
 * @param request - Access request with data usage intent and scope
 * @returns COPPA compliance validation result with consent status and data usage permissions
 */
export async function validateCOPPAAccess(
  user: AuthUser,
  student: Student,
  request: {
    dataUsageIntent: string;
    parentalConsentVerified: boolean;
    dataCollectionScope?: string[];
  }
): Promise<{
  accessAuthorized: boolean;
  coppaApplicable: boolean;
  parentalConsentValid: boolean;
  dataUsageRestrictions: string[];
  consentWithdrawalRights: string[];
  educationalExceptionApplies: boolean;
}> {
  try {
    const result = {
      accessAuthorized: false,
      coppaApplicable: false,
      parentalConsentValid: false,
      dataUsageRestrictions: [] as string[],
      consentWithdrawalRights: [] as string[],
      educationalExceptionApplies: false
    };

    // Calculate student age using birth date and current date
    if (!student.personalInfo?.dateOfBirth) {
      result.dataUsageRestrictions.push('Unable to verify student age for COPPA compliance');
      return result;
    }

    const studentAge = calculateAge(student.personalInfo.dateOfBirth);

    // Check if student falls under COPPA protection threshold
    result.coppaApplicable = studentAge < COPPA_AGE_THRESHOLD;

    if (!result.coppaApplicable) {
      result.accessAuthorized = true;
      return result;
    }

    // Validate parental consent status and method of consent
    if (student.coppaConsentInfo) {
      result.parentalConsentValid = student.coppaConsentInfo.parentGuardianConsent === true &&
                                   request.parentalConsentVerified === true &&
                                   isConsentCurrentlyValid(student.coppaConsentInfo.consentDate);

      if (!result.parentalConsentValid) {
        result.dataUsageRestrictions.push('Valid parental consent required for COPPA-protected student');
      }
    } else {
      result.dataUsageRestrictions.push('No COPPA consent information available');
    }

    // Check data collection minimization and usage restrictions
    if (request.dataCollectionScope) {
      const minimizationCompliant = await validateCOPPADataMinimization(
        request.dataCollectionScope,
        request.dataUsageIntent
      );
      
      if (!minimizationCompliant) {
        result.dataUsageRestrictions.push('Data collection scope violates COPPA minimization requirements');
      }
    }

    // Validate consent withdrawal capabilities and procedures
    result.consentWithdrawalRights = [
      'Parents may withdraw consent at any time',
      'Data deletion must occur within 30 days of withdrawal',
      'Continued educational services cannot be conditioned on consent'
    ];

    // Apply third-party data sharing restrictions
    const hasThirdPartySharing = request.dataUsageIntent.toLowerCase().includes('sharing') ||
                                request.dataUsageIntent.toLowerCase().includes('disclosure');
    
    if (hasThirdPartySharing && !result.parentalConsentValid) {
      result.dataUsageRestrictions.push('Third-party data sharing prohibited without valid parental consent');
    }

    // Check educational exception applicability for school operations
    result.educationalExceptionApplies = await validateEducationalException(
      request.dataUsageIntent,
      user.roles,
      user.schoolId
    );

    if (result.educationalExceptionApplies) {
      result.accessAuthorized = true;
    } else {
      result.accessAuthorized = result.parentalConsentValid && result.dataUsageRestrictions.length === 0;
    }

    // Return COPPA validation result with consent status and restrictions
    return result;

  } catch (error) {
    console.error('Error validating COPPA access:', error);
    return {
      accessAuthorized: false,
      coppaApplicable: true,
      parentalConsentValid: false,
      dataUsageRestrictions: ['System error during COPPA validation'],
      consentWithdrawalRights: ['Contact privacy officer for consent management'],
      educationalExceptionApplies: false
    };
  }
}

// =============================================================================
// PERMISSION HIERARCHY AND BULK OPERATIONS
// =============================================================================

/**
 * Retrieve permission hierarchy for educational roles with inheritance calculation,
 * parent-child role relationships, and permission aggregation.
 * 
 * @param role - Educational role for hierarchy calculation
 * @param includeInherited - Whether to include inherited permissions from parent roles
 * @returns Complete permission hierarchy with direct and inherited permissions for educational role
 */
export async function getPermissionHierarchy(
  role: UserRole,
  includeInherited: boolean = true
): Promise<{
  directPermissions: string[];
  inheritedPermissions: string[];
  roleHierarchy: string[];
  permissionSources: Record<string, string>;
  hierarchyLevel: number;
}> {
  try {
    // Validate educational role and hierarchy access permissions
    if (!role || !Object.values(UserRole).includes(role)) {
      throw new Error('Invalid educational role provided');
    }

    // Check permission hierarchy cache for performance optimization
    const cacheKey = `hierarchy_${role}_${includeInherited}`;
    let hierarchyData = PERMISSION_HIERARCHY_CACHE.get(cacheKey);

    if (!hierarchyData) {
      // Calculate direct permissions assigned to specified role
      const directPermissions = ROLE_PERMISSION_MATRIX[role] || [];
      const inheritedPermissions: string[] = [];
      const permissionSources: Record<string, string> = {};
      
      // Mark direct permissions
      directPermissions.forEach(permission => {
        permissionSources[permission] = role;
      });

      let roleHierarchy = [role];
      let hierarchyLevel = ROLE_HIERARCHY.getRoleLevel(role) || 0;

      // Retrieve parent roles from educational hierarchy structure
      if (includeInherited) {
        const parentRoles = ROLE_HIERARCHY.getParentRoles(role);
        roleHierarchy = [...roleHierarchy, ...parentRoles];

        // Aggregate inherited permissions from parent roles if requested
        for (const parentRole of parentRoles) {
          const parentPermissions = ROLE_PERMISSION_MATRIX[parentRole] || [];
          
          for (const permission of parentPermissions) {
            if (!directPermissions.includes(permission) && !inheritedPermissions.includes(permission)) {
              inheritedPermissions.push(permission);
              permissionSources[permission] = parentRole;
            }
          }
        }
      }

      hierarchyData = new Set([
        ...directPermissions,
        ...(includeInherited ? inheritedPermissions : [])
      ]);

      // Cache hierarchy calculation for offline operations
      PERMISSION_HIERARCHY_CACHE.set(cacheKey, hierarchyData);

      // Return complete permission hierarchy with inheritance details
      return {
        directPermissions,
        inheritedPermissions: includeInherited ? inheritedPermissions : [],
        roleHierarchy,
        permissionSources,
        hierarchyLevel
      };
    }

    // Return cached hierarchy data
    const directPermissions = ROLE_PERMISSION_MATRIX[role] || [];
    const allPermissions = Array.from(hierarchyData);
    const inheritedPermissions = allPermissions.filter(p => !directPermissions.includes(p));

    return {
      directPermissions,
      inheritedPermissions,
      roleHierarchy: [role],
      permissionSources: {},
      hierarchyLevel: ROLE_HIERARCHY.getRoleLevel(role) || 0
    };

  } catch (error) {
    console.error('Error retrieving permission hierarchy:', error);
    return {
      directPermissions: [],
      inheritedPermissions: [],
      roleHierarchy: [],
      permissionSources: {},
      hierarchyLevel: 0
    };
  }
}

/**
 * Validate permissions for bulk operations on educational resources with batch size limitations,
 * resource constraints, and compliance requirements.
 * 
 * @param user - User requesting bulk operation permissions
 * @param resourceType - Type of educational resource for bulk operation
 * @param action - Bulk action to perform on resources
 * @param options - Bulk operation configuration and limitations
 * @returns Bulk operation permission validation with batch limitations and compliance requirements
 */
export async function canPerformBulkOperation(
  user: AuthUser,
  resourceType: string,
  action: PermissionAction,
  options: {
    batchSize?: number;
    resourceIds?: string[];
    requireApproval?: boolean;
  } = {}
): Promise<BulkOperationResult> {
  try {
    const result: BulkOperationResult = {
      authorized: false,
      maxBatchSize: 0,
      resourceConstraints: {},
      complianceRequirements: [],
      auditRequirements: []
    };

    // Validate user bulk operation permissions for resource type
    if (!user || !resourceType) {
      return result;
    }

    const bulkPermission = `${resourceType}.bulk.${action}`;
    const hasBulkPermission = await hasPermission(user, bulkPermission, {
      schoolId: user.schoolId
    });

    if (!hasBulkPermission) {
      return result;
    }

    // Check batch size limitations and resource constraints
    const roleBatchLimits = getBatchSizeLimitsForRole(user.roles);
    result.maxBatchSize = Math.min(
      options.batchSize || roleBatchLimits.default,
      roleBatchLimits.maximum
    );

    // Validate educational compliance requirements for bulk operations
    if (resourceType === EDUCATIONAL_RESOURCES.STUDENTS) {
      result.complianceRequirements = [
        'FERPA bulk access logging required',
        'COPPA compliance verification for students under 13',
        'Parental notification for bulk data modifications'
      ];
    }

    // Apply role-based bulk operation restrictions
    const roleRestrictions = await getRoleBulkOperationRestrictions(user.roles, resourceType);
    result.resourceConstraints = {
      maxConcurrentOperations: roleRestrictions.maxConcurrent,
      maxResourcesPerBatch: result.maxBatchSize,
      timeWindowRestriction: roleRestrictions.timeWindow
    };

    // Check system load and performance constraints
    const systemLoadAcceptable = await checkSystemLoadForBulkOperation(
      result.maxBatchSize,
      resourceType
    );

    if (!systemLoadAcceptable) {
      result.resourceConstraints.systemLoadRestriction = true;
    }

    // Validate audit logging requirements for bulk changes
    result.auditRequirements = [
      'Log all bulk operation attempts',
      'Track individual resource modifications',
      'Record user authorization and approval status'
    ];

    if (options.requireApproval) {
      result.auditRequirements.push('Supervisor approval required before execution');
    }

    // Apply educational policy constraints for mass operations
    const policyCompliant = await validateBulkOperationPolicy(
      user,
      resourceType,
      action,
      options.batchSize || 0
    );

    result.authorized = hasBulkPermission && 
                       systemLoadAcceptable && 
                       policyCompliant && 
                       (options.batchSize || 0) <= result.maxBatchSize;

    // Return bulk operation validation with approved batch parameters
    return result;

  } catch (error) {
    console.error('Error validating bulk operation permissions:', error);
    return {
      authorized: false,
      maxBatchSize: 0,
      resourceConstraints: {
        systemError: true
      },
      complianceRequirements: ['Manual review required due to system error'],
      auditRequirements: ['Log system error for bulk operation attempt']
    };
  }
}

// =============================================================================
// PERMISSION CACHING AND PERFORMANCE OPTIMIZATION
// =============================================================================

/**
 * Cache permission validation results for offline-first operations with expiration management,
 * user context association, and cache invalidation strategies.
 * 
 * @param cacheKey - Unique cache key for permission result
 * @param result - Permission validation result to cache
 * @param options - Optional cache configuration and expiration settings
 * @returns True if permission result was successfully cached for offline operations
 */
export async function cachePermissionResult(
  cacheKey: string,
  result: PermissionValidationResult,
  options: {
    expirationMs?: number;
    userId?: string;
    compressionEnabled?: boolean;
  } = {}
): Promise<boolean> {
  try {
    // Generate secure cache key with user and permission context
    if (!cacheKey || !result) {
      return false;
    }

    const expirationTime = Date.now() + (options.expirationMs || CONSTRAINT_CACHE_DURATION);
    const cacheData = {
      ...result,
      cacheTimestamp: Date.now(),
      expiresAt: expirationTime,
      userId: options.userId
    };

    // Apply educational data protection for sensitive permission cache
    const cacheSuccess = await setSecureItem(
      `${PERMISSION_CACHE_KEY}_${cacheKey}`,
      cacheData,
      {
        encrypt: true,
        expiration: options.expirationMs || CONSTRAINT_CACHE_DURATION,
        auditRequired: true,
        educationalContext: 'permission_caching'
      }
    );

    // Update cache index and expiration tracking
    if (cacheSuccess) {
      await updateCacheIndex(cacheKey, expirationTime, options.userId);
    }

    // Return cache operation success status
    return cacheSuccess;

  } catch (error) {
    console.error('Error caching permission result:', error);
    return false;
  }
}

/**
 * Retrieve cached permission validation results for offline operations with expiration checking,
 * user context validation, and cache performance optimization.
 * 
 * @param cacheKey - Cache key for permission result retrieval
 * @param options - Optional cache retrieval configuration
 * @returns Cached permission result if valid and not expired, null otherwise
 */
export async function getCachedPermissionResult(
  cacheKey: string,
  options: {
    userId?: string;
    validateExpiration?: boolean;
  } = {}
): Promise<PermissionValidationResult | null> {
  try {
    // Generate cache key and validate cache access permissions
    if (!cacheKey) {
      return null;
    }

    // Retrieve cached permission result from secure localStorage
    const cachedData = await getSecureItem(
      `${PERMISSION_CACHE_KEY}_${cacheKey}`,
      null,
      {
        decrypt: true,
        auditAccess: false, // Avoid audit spam for cache reads
        validateIntegrity: true
      }
    ) as PermissionValidationResult & { 
      expiresAt?: number;
      userId?: string;
    } | null;

    if (!cachedData) {
      return null;
    }

    // Validate cache expiration and freshness requirements
    if (options.validateExpiration !== false && cachedData.expiresAt) {
      if (Date.now() > cachedData.expiresAt) {
        // Cache expired, remove it
        await removeSecureItem(`${PERMISSION_CACHE_KEY}_${cacheKey}`);
        return null;
      }
    }

    // Check user context consistency and permission validity
    if (options.userId && cachedData.userId && cachedData.userId !== options.userId) {
      return null;
    }

    // Return valid cached result or null if expired/invalid
    const { expiresAt, userId, ...validationResult } = cachedData;
    return validationResult as PermissionValidationResult;

  } catch (error) {
    console.error('Error retrieving cached permission result:', error);
    return null;
  }
}

/**
 * Clear permission cache for user or system-wide with selective clearing, user context cleanup,
 * and cache maintenance for offline-first operations.
 * 
 * @param userId - Optional user ID for user-specific cache clearing
 * @param options - Optional cache clearing configuration and scope
 * @returns Cache clearing result with removed items count and storage freed
 */
export async function clearPermissionCache(
  userId?: string,
  options: {
    clearExpired?: boolean;
    clearAll?: boolean;
    resourceType?: string;
  } = {}
): Promise<CacheClearResult> {
  try {
    const result: CacheClearResult = {
      itemsRemoved: 0,
      spaceFreed: 0,
      errors: []
    };

    // Validate cache clearing permissions and user authorization
    if (options.clearAll && !userId) {
      // System-wide clearing requires special authorization
      result.errors.push('System-wide cache clearing requires administrative privileges');
      return result;
    }

    // Identify cache items to clear based on user ID and scope
    const cacheIndex = await getCacheIndex();
    const itemsToRemove: string[] = [];

    for (const [cacheKey, metadata] of Object.entries(cacheIndex)) {
      let shouldRemove = false;

      // Remove expired cache items and invalid permission results
      if (options.clearExpired && metadata.expiresAt && Date.now() > metadata.expiresAt) {
        shouldRemove = true;
      }

      // Clear user-specific permission cache and context data
      if (userId && metadata.userId === userId) {
        shouldRemove = true;
      }

      // Clear all cache items if specified
      if (options.clearAll) {
        shouldRemove = true;
      }

      // Clear resource-specific cache items
      if (options.resourceType && metadata.resourceType === options.resourceType) {
        shouldRemove = true;
      }

      if (shouldRemove) {
        itemsToRemove.push(cacheKey);
      }
    }

    // Remove identified cache items
    for (const cacheKey of itemsToRemove) {
      try {
        const itemData = await getSecureItem(`${PERMISSION_CACHE_KEY}_${cacheKey}`);
        const itemSize = itemData ? JSON.stringify(itemData).length : 0;

        const removeSuccess = await removeSecureItem(`${PERMISSION_CACHE_KEY}_${cacheKey}`, {
          auditRemoval: true
        });

        if (removeSuccess) {
          result.itemsRemoved++;
          result.spaceFreed += itemSize;
        }
      } catch (itemError) {
        result.errors.push(`Failed to remove cache item ${cacheKey}: ${itemError}`);
      }
    }

    // Update cache statistics and storage usage tracking
    await updateCacheStatistics(result);

    // Return comprehensive cache clearing result with statistics
    return result;

  } catch (error) {
    console.error('Error clearing permission cache:', error);
    return {
      itemsRemoved: 0,
      spaceFreed: 0,
      errors: [`Cache clearing failed: ${error}`]
    };
  }
}

/**
 * Calculate effective permissions for user considering role hierarchy, constraints, inheritance,
 * and educational context with comprehensive permission aggregation.
 * 
 * @param user - User for effective permission calculation
 * @param scope - Optional scope for permission calculation (resource-specific)
 * @param options - Calculation options and constraints
 * @returns Complete effective permissions with inheritance, constraints, and educational context
 */
export async function getEffectivePermissions(
  user: AuthUser,
  scope?: {
    resourceType?: string;
    resourceId?: string;
    context?: PermissionContext;
  },
  options: {
    includeInherited?: boolean;
    evaluateConstraints?: boolean;
    cacheResults?: boolean;
  } = {}
): Promise<EffectivePermissions> {
  try {
    // Validate user authentication and permission calculation request
    if (!user) {
      throw new Error('User required for effective permission calculation');
    }

    const cacheKey = scope ? 
      `effective_${user.userId}_${scope.resourceType || 'all'}_${scope.resourceId || 'all'}` :
      `effective_${user.userId}_global`;

    // Check cache if enabled
    if (options.cacheResults) {
      const cachedResult = await getCachedPermissionResult(cacheKey, { userId: user.userId });
      if (cachedResult && cachedResult.educationalContext) {
        return cachedResult.educationalContext as unknown as EffectivePermissions;
      }
    }

    // Retrieve direct permissions assigned to user roles
    const directPermissions: string[] = [];
    for (const role of user.roles) {
      const rolePermissions = ROLE_PERMISSION_MATRIX[role] || [];
      directPermissions.push(...rolePermissions);
    }

    // Calculate inherited permissions from role hierarchy
    let inheritedPermissions: string[] = [];
    if (options.includeInherited !== false) {
      for (const role of user.roles) {
        const parentRoles = ROLE_HIERARCHY.getParentRoles(role);
        for (const parentRole of parentRoles) {
          const parentPermissions = ROLE_PERMISSION_MATRIX[parentRole] || [];
          inheritedPermissions.push(...parentPermissions);
        }
      }
      
      // Remove duplicates
      inheritedPermissions = [...new Set(inheritedPermissions)];
    }

    // Merge permissions with conflict resolution and priority rules
    const allPermissions = [...new Set([...directPermissions, ...inheritedPermissions])];
    let effectivePermissions = [...allPermissions];

    // Apply constraint filtering and educational limitations
    let activeConstraints: PermissionConstraint[] = user.constraints || [];
    
    if (options.evaluateConstraints !== false && activeConstraints.length > 0) {
      const constraintContext = {
        ...scope?.context,
        userId: user.userId,
        userRoles: user.roles
      };

      const constraintEvaluation = await evaluateConstraints(
        activeConstraints,
        constraintContext,
        user
      );

      // Filter permissions based on constraint evaluation
      if (!constraintEvaluation.allConstraintsSatisfied) {
        // Apply constraint-based filtering logic
        effectivePermissions = await applyConstraintFiltering(
          effectivePermissions,
          constraintEvaluation.constraints,
          scope?.resourceType
        );
      }
    }

    // Apply educational compliance constraints (FERPA/COPPA)
    if (scope?.resourceType === EDUCATIONAL_RESOURCES.STUDENTS) {
      effectivePermissions = await applyEducationalComplianceFiltering(
        effectivePermissions,
        user,
        scope.context
      );
    }

    // Calculate final effective permissions with all restrictions
    const result: EffectivePermissions = {
      directPermissions,
      inheritedPermissions,
      effectivePermissions,
      constraints: activeConstraints,
      educationalContext: scope?.context || {},
      expiresAt: Date.now() + CONSTRAINT_CACHE_DURATION
    };

    // Cache effective permissions for offline operations and performance
    if (options.cacheResults) {
      await cachePermissionResult(cacheKey, {
        hasAccess: effectivePermissions.length > 0,
        constraints: [],
        complianceStatus: {
          ferpaCompliant: true,
          coppaCompliant: true,
          stateComplianceValid: true,
          violations: [],
          recommendations: []
        },
        cacheTimestamp: Date.now(),
        educationalContext: result
      });
    }

    // Return comprehensive effective permissions with metadata
    return result;

  } catch (error) {
    console.error('Error calculating effective permissions:', error);
    return {
      directPermissions: [],
      inheritedPermissions: [],
      effectivePermissions: [],
      constraints: [],
      educationalContext: {},
      expiresAt: Date.now()
    };
  }
}

// =============================================================================
// HELPER FUNCTIONS AND UTILITIES
// =============================================================================

/**
 * Generate unique permission cache key with context
 */
function generatePermissionCacheKey(
  userId: string,
  permissionId: string,
  context?: PermissionContext
): string {
  const contextHash = context ? 
    btoa(JSON.stringify(context)).substring(0, 8) : 
    'global';
  return `perm_${userId}_${permissionId}_${contextHash}`;
}

/**
 * Generate constraint evaluation cache key
 */
function generateConstraintCacheKey(
  constraint: PermissionConstraint,
  context: PermissionContext & { userId?: string; userRoles?: UserRole[] },
  user: AuthUser
): string {
  const contextString = JSON.stringify({
    type: constraint.type,
    field: constraint.field,
    operator: constraint.operator,
    value: constraint.value,
    userId: user.userId,
    schoolId: context.schoolId
  });
  return `constraint_${btoa(contextString).substring(0, 16)}`;
}

/**
 * Validate educational compliance for permission context
 */
async function validateEducationalCompliance(
  user: AuthUser,
  permissionId: string,
  context?: PermissionContext
): Promise<ComplianceValidationResult> {
  // Implementation would validate FERPA/COPPA compliance
  return {
    ferpaCompliant: true,
    coppaCompliant: true,
    stateComplianceValid: true,
    violations: [],
    recommendations: []
  };
}

/**
 * Validate teacher class assignment
 */
async function validateTeacherClassAssignment(
  teacherId: string,
  classId: string
): Promise<boolean> {
  // Implementation would check teacher-class assignment
  return true; // Placeholder
}

/**
 * Additional helper functions would be implemented here for:
 * - Individual constraint evaluation
 * - Educational purpose validation
 * - Data minimization compliance
 * - Consent validity checking
 * - Cache management utilities
 * - And other supporting functions
 */

// Placeholder implementations for helper functions
async function evaluateIndividualConstraint(constraint: PermissionConstraint, context: any, user: AuthUser): Promise<boolean> {
  return true; // Placeholder
}

async function getConstraintEvaluationReason(constraint: PermissionConstraint, context: any, result: boolean): Promise<string> {
  return result ? 'Constraint satisfied' : 'Constraint not satisfied';
}

function isEducationalConstraint(constraintType: string): boolean {
  return constraintType.includes('educational') || constraintType.includes('academic');
}

function getConstraintSeverity(constraintType: string): 'low' | 'medium' | 'high' | 'critical' {
  if (constraintType.includes('ferpa') || constraintType.includes('coppa')) return 'critical';
  if (constraintType.includes('safety')) return 'high';
  return 'medium';
}

async function getConstraintRecommendations(constraint: PermissionConstraint, satisfied: boolean): Promise<string[]> {
  if (satisfied) return [];
  return ['Review constraint requirements', 'Contact administrator if needed'];
}

// Export constants for external use
export const PermissionUtilities: PermissionUtilities = {
  PERMISSION_CACHE_KEY,
  COPPA_AGE_THRESHOLD,
  CONSTRAINT_CACHE_DURATION
};

// Additional utility functions and implementations would continue...
// The complete implementation would include all the helper functions,
// validation logic, caching mechanisms, and educational compliance utilities.

// Export all utility functions and types
export default {
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  canAccessStudent,
  canAccessClass,
  canAccessSupply,
  canAccessInfrastructure,
  evaluateConstraints,
  validateFERPAAccess,
  validateCOPPAAccess,
  getPermissionHierarchy,
  canPerformBulkOperation,
  cachePermissionResult,
  getCachedPermissionResult,
  clearPermissionCache,
  getEffectivePermissions,
  PermissionUtilities
};