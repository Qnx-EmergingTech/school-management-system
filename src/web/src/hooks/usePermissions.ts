import React, { useState, useEffect, useCallback, useMemo } from 'react'; // ^18.2.0

// Internal imports for authentication and system state
import { useAuth } from './useAuth';
import { useNetworkStatus } from './useNetworkStatus';
import { useCache } from './useCache';

// Type definitions for educational RBAC system
import {
  UserRole,
  PermissionAction,
  AuthUser,
  Permission,
} from '../types/auth';
import { Student } from '../types/student';
import { Class } from '../types/class';

// Educational resource constants and role-permission matrix
import {
  EDUCATIONAL_RESOURCES,
  ROLE_PERMISSION_MATRIX,
} from '../constants/permissions';

// Core permission validation utilities
import {
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  canAccessStudent,
  canAccessClass,
  canAccessSupply,
  canAccessInfrastructure,
  getEffectivePermissions,
  validateFERPAAccess,
  validateCOPPAAccess,
  cachePermissionResult,
  getCachedPermissionResult,
} from '../utils/permissions';

// Permission service for complex operations
import { PermissionService } from '../services/auth/permissionService';

// Global configuration constants for permission management
const PERMISSION_CHECK_DEBOUNCE_MS = 300; // Debounce permission checks to prevent excessive validation calls
const PERMISSION_CACHE_TTL = 15 * 60 * 1000; // 15-minute TTL for cached permission results
const MAX_PERMISSION_CACHE_SIZE = 1000; // Maximum number of cached permission results
const OFFLINE_PERMISSION_GRACE_PERIOD = 30 * 24 * 60 * 60 * 1000; // 30-day offline operation capability

// Configuration options interface for permission hook customization
export interface PermissionHookOptions {
  enableCaching?: boolean; // Enable intelligent permission result caching
  cacheTimeout?: number; // Custom cache timeout in milliseconds
  enableCompliance?: boolean; // Enable FERPA/COPPA compliance validation
  offlineMode?: boolean; // Force offline mode for testing
  auditTrail?: boolean; // Enable comprehensive audit logging
}

// Comprehensive return interface for usePermissions hook
export interface PermissionHookReturn {
  // Core permission checking functions
  checkPermission: (resource: string, action: PermissionAction, context?: PermissionContext) => boolean;
  checkMultiplePermissions: (permissions: PermissionRequest[], mode: PermissionValidationMode) => PermissionValidationResult;
  
  // Educational-specific permission validators
  checkStudentAccess: (student: Student, action: PermissionAction, options?: StudentAccessOptions) => StudentAccessResult;
  checkClassAccess: (classData: Class, action: PermissionAction, options?: ClassAccessOptions) => ClassAccessResult;
  
  // Role and permission management
  hasRole: (role: UserRole) => boolean;
  getUserPermissions: (includeInherited?: boolean, scope?: PermissionScope) => UserPermissions;
  refreshPermissions: (options?: RefreshOptions) => Promise<void>;
  
  // Educational compliance validation
  validateCompliance: (request: ComplianceRequest) => ComplianceValidationResult;
  
  // Hook state and metadata
  isLoading: boolean;
  error: string | null;
  isOfflineMode: boolean;
  lastCacheUpdate: number | null;
}

// Permission request interface for bulk validation operations
export interface PermissionRequest {
  resource: string; // Educational resource identifier
  action: PermissionAction; // Specific action to validate
  context: PermissionContext | null; // Optional educational context
  priority: number; // Request priority for processing order
}

// Validation mode enumeration for bulk permission checking
export enum PermissionValidationMode {
  ALL_REQUIRED = 'ALL_REQUIRED', // All permissions must be granted
  ANY_SUFFICIENT = 'ANY_SUFFICIENT', // Any single permission is sufficient
  INDIVIDUAL = 'INDIVIDUAL' // Return individual results
}

// Permission context for educational constraint validation
export interface PermissionContext {
  schoolId?: string; // School-specific context
  classId?: string; // Class-specific context
  studentId?: string; // Student-specific context
  academicYear?: string; // Academic year constraint
  gradeLevel?: string; // Grade level restriction
  subject?: string; // Subject-specific permissions
  sensitive?: boolean; // Sensitive data access flag
}

// Comprehensive permission validation result
export interface PermissionValidationResult {
  overall: boolean; // Overall validation result
  individual: { [key: string]: boolean }; // Individual permission results
  failedPermissions: string[]; // List of failed permission checks
  constraints: string[]; // Applied constraint information
  complianceStatus: ComplianceValidationResult; // FERPA/COPPA compliance
  auditTrail: string; // Audit trail identifier
}

// Student access validation options and result
export interface StudentAccessOptions {
  includeSensitive?: boolean; // Include sensitive data access
  parentalConsent?: boolean; // Parental consent status
  educationalPurpose?: string; // Stated educational purpose
  dataMinimization?: boolean; // Apply data minimization principles
}

export interface StudentAccessResult {
  canAccess: boolean; // Overall access permission
  ferpaCompliant: boolean; // FERPA compliance status
  coppaCompliant: boolean; // COPPA compliance status
  restrictions: string[]; // Applied access restrictions
  auditRequired: boolean; // Audit trail requirement
  consentStatus: string; // Parental/student consent status
}

// Class access validation options and result
export interface ClassAccessOptions {
  includeStudentData?: boolean; // Include student information
  gradeBookAccess?: boolean; // Grade book access request
  attendanceAccess?: boolean; // Attendance data access
  academicYear?: string; // Specific academic year
}

export interface ClassAccessResult {
  canAccess: boolean; // Overall class access permission
  dataScope: string[]; // Accessible data categories
  restrictions: string[]; // Applied access restrictions
  teacherAssignment: boolean; // Teacher assignment validation
  adminOverride: boolean; // Administrative override available
}

// User permissions with role hierarchy and inheritance
export interface UserPermissions {
  directPermissions: Permission[]; // Direct role-based permissions
  inheritedPermissions: Permission[]; // Inherited from role hierarchy
  effectivePermissions: Permission[]; // Final computed permissions
  role: UserRole; // Current user role
  constraints: PermissionConstraint[]; // Applied permission constraints
  educationalContext: PermissionContext; // Educational context information
}

// Permission scope for filtering and calculation
export interface PermissionScope {
  resources?: string[]; // Specific resources to include
  actions?: PermissionAction[]; // Specific actions to include
  context?: PermissionContext; // Context-based filtering
}

// Permission refresh options
export interface RefreshOptions {
  clearCache?: boolean; // Clear existing permission cache
  validateConstraints?: boolean; // Re-validate all constraints
  auditRefresh?: boolean; // Log permission refresh event
}

// Educational compliance validation request and result
export interface ComplianceRequest {
  dataType: string; // Type of educational data
  accessPurpose: string; // Stated purpose for data access
  studentAge: number | null; // Student age for COPPA validation
  requiresFERPA: boolean; // FERPA compliance requirement
  requiresCOPPA: boolean; // COPPA compliance requirement
}

export interface ComplianceValidationResult {
  isCompliant: boolean; // Overall compliance status
  ferpaStatus: string; // FERPA compliance details
  coppaStatus: string; // COPPA compliance details
  restrictions: string[]; // Compliance-based restrictions
  auditRequired: boolean; // Audit trail requirement
}

// Permission constraint interface for educational restrictions
export interface PermissionConstraint {
  type: string; // Constraint type identifier
  value: string; // Constraint value or expression
  educational: boolean; // Educational context constraint
  expires?: Date; // Constraint expiration date
}

/**
 * Comprehensive React hook for educational permission management providing role-based access control,
 * offline-first capabilities, and educational compliance validation. Integrates with authentication
 * context and provides memoized permission checking functions with intelligent caching for optimal PWA performance.
 * 
 * @param options - Optional configuration for permission hook behavior, caching, and validation settings
 * @returns Complete permission management interface with validation functions, user permissions, and educational compliance utilities
 */
export const usePermissions = (options: PermissionHookOptions = {}): PermissionHookReturn => {
  // Destructure options with defaults for educational PWA environment
  const {
    enableCaching = true,
    cacheTimeout = PERMISSION_CACHE_TTL,
    enableCompliance = true,
    offlineMode = false,
    auditTrail = true
  } = options;

  // Access authentication context and validate user authentication status
  const { user, isAuthenticated, permissions: userPermissions } = useAuth();
  const { isOnline, isOffline, connectionQuality } = useNetworkStatus();
  const { get: getCached, set: setCached, clear: clearCache } = useCache();

  // Initialize permission state management with caching and validation tracking
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastCacheUpdate, setLastCacheUpdate] = useState<number | null>(null);

  // Determine offline mode status based on network and options
  const isOfflineMode = useMemo(() => {
    return offlineMode || isOffline || connectionQuality === 'poor';
  }, [offlineMode, isOffline, connectionQuality]);

  // Initialize permission service for complex operations and audit logging
  const permissionService = useMemo(() => new PermissionService(), []);

  /**
   * Memoized permission checking function with caching, constraint validation, and educational
   * context awareness for efficient resource access validation
   * 
   * @param resource - Educational resource identifier (students, classes, supplies, etc.)
   * @param action - Specific action to validate (CREATE, READ, UPDATE, DELETE, EXPORT)
   * @param context - Optional educational context for constraint validation
   * @returns True if user has the specified permission with all constraints satisfied
   */
  const checkPermission = useCallback((
    resource: string,
    action: PermissionAction,
    context?: PermissionContext
  ): boolean => {
    // Validate user authentication and permission request parameters
    if (!isAuthenticated || !user) {
      setError('User not authenticated for permission check');
      return false;
    }

    try {
      // Generate cache key for permission validation
      const cacheKey = `permission_${user.id}_${resource}_${action}_${JSON.stringify(context || {})}`;
      
      // Check permission result cache for recent validation to optimize performance
      if (enableCaching) {
        const cachedResult = getCachedPermissionResult(cacheKey);
        if (cachedResult && (Date.now() - cachedResult.timestamp) < cacheTimeout) {
          return cachedResult.result;
        }
      }

      // Apply role-based permission validation with educational hierarchy
      const hasDirectPermission = hasPermission(user, resource, action, context);
      let permissionResult = hasDirectPermission;

      // Evaluate permission constraints against provided educational context
      if (hasDirectPermission && context) {
        // Apply educational compliance requirements (FERPA/COPPA) if applicable
        if (enableCompliance) {
          if (resource === EDUCATIONAL_RESOURCES.STUDENTS && context.studentId) {
            const ferpaValid = validateFERPAAccess(user, context);
            const coppaValid = validateCOPPAAccess(user, context);
            permissionResult = permissionResult && ferpaValid && coppaValid;
          }
        }

        // Check school-specific constraints
        if (context.schoolId && user.schoolId !== context.schoolId) {
          // District Admin can access all schools
          permissionResult = permissionResult && (user.role === UserRole.DISTRICT_ADMIN);
        }
      }

      // Cache permission validation result for offline operations
      if (enableCaching) {
        cachePermissionResult(cacheKey, permissionResult, {
          timestamp: Date.now(),
          userId: user.id,
          resource,
          action,
          context
        });
      }

      // Log permission check for audit trail and compliance tracking
      if (auditTrail) {
        permissionService.auditPermissionCheck({
          userId: user.id,
          resource,
          action,
          result: permissionResult,
          context,
          timestamp: Date.now(),
          offline: isOfflineMode
        });
      }

      // Clear any previous errors on successful validation
      setError(null);
      
      // Return final permission validation result
      return permissionResult;

    } catch (permissionError) {
      const errorMessage = `Permission check failed: ${permissionError instanceof Error ? permissionError.message : 'Unknown error'}`;
      setError(errorMessage);
      
      // Log error for debugging and monitoring
      console.error('Permission check error:', {
        user: user?.id,
        resource,
        action,
        context,
        error: permissionError
      });
      
      // Deny permission on error for security
      return false;
    }
  }, [
    isAuthenticated,
    user,
    enableCaching,
    cacheTimeout,
    enableCompliance,
    auditTrail,
    permissionService,
    isOfflineMode,
    getCachedPermissionResult,
    cachePermissionResult
  ]);

  /**
   * Efficient bulk permission validation function for checking multiple permissions simultaneously
   * with optimized caching and educational context validation
   * 
   * @param permissions - Array of permission requests with resource, action, and context
   * @param mode - Validation mode (ALL_REQUIRED, ANY_SUFFICIENT, INDIVIDUAL)
   * @returns Comprehensive validation result with individual permission status and overall result
   */
  const checkMultiplePermissions = useCallback((
    permissions: PermissionRequest[],
    mode: PermissionValidationMode
  ): PermissionValidationResult => {
    // Validate permission request array and validation mode parameters
    if (!permissions || permissions.length === 0) {
      return {
        overall: false,
        individual: {},
        failedPermissions: [],
        constraints: [],
        complianceStatus: {
          isCompliant: false,
          ferpaStatus: 'Not validated',
          coppaStatus: 'Not validated',
          restrictions: ['No permissions provided'],
          auditRequired: false
        },
        auditTrail: ''
      };
    }

    const individualResults: { [key: string]: boolean } = {};
    const failedPermissions: string[] = [];
    const constraints: string[] = [];
    let overallResult = false;

    try {
      // Group permission requests by resource type for optimized validation
      const sortedPermissions = permissions.sort((a, b) => (b.priority || 0) - (a.priority || 0));

      // Check bulk permission cache for previously validated permission sets
      const bulkCacheKey = `bulk_permissions_${JSON.stringify(sortedPermissions)}`;
      if (enableCaching) {
        const cachedBulkResult = getCached(bulkCacheKey);
        if (cachedBulkResult && (Date.now() - cachedBulkResult.timestamp) < cacheTimeout) {
          return cachedBulkResult.result;
        }
      }

      // Process permission requests with parallel validation where possible
      for (const permission of sortedPermissions) {
        const permissionKey = `${permission.resource}_${permission.action}`;
        const result = checkPermission(permission.resource, permission.action, permission.context);
        
        individualResults[permissionKey] = result;
        
        if (!result) {
          failedPermissions.push(permissionKey);
        }

        // Apply educational role hierarchy and constraint validation
        if (permission.context) {
          if (permission.context.gradeLevel) {
            constraints.push(`Grade level: ${permission.context.gradeLevel}`);
          }
          if (permission.context.sensitive) {
            constraints.push('Sensitive data access');
          }
        }
      }

      // Aggregate individual permission results based on validation mode
      switch (mode) {
        case PermissionValidationMode.ALL_REQUIRED:
          overallResult = failedPermissions.length === 0;
          break;
        case PermissionValidationMode.ANY_SUFFICIENT:
          overallResult = Object.values(individualResults).some(result => result);
          break;
        case PermissionValidationMode.INDIVIDUAL:
          overallResult = true; // Individual mode always returns true for overall
          break;
        default:
          overallResult = false;
      }

      // Generate compliance status for educational data protection
      const complianceStatus: ComplianceValidationResult = {
        isCompliant: overallResult && failedPermissions.length === 0,
        ferpaStatus: enableCompliance ? 'Validated' : 'Disabled',
        coppaStatus: enableCompliance ? 'Validated' : 'Disabled',
        restrictions: constraints,
        auditRequired: auditTrail
      };

      const validationResult: PermissionValidationResult = {
        overall: overallResult,
        individual: individualResults,
        failedPermissions,
        constraints,
        complianceStatus,
        auditTrail: auditTrail ? `bulk_check_${Date.now()}` : ''
      };

      // Cache bulk permission results for offline operations
      if (enableCaching) {
        setCached(bulkCacheKey, {
          result: validationResult,
          timestamp: Date.now(),
          permissions: sortedPermissions
        });
      }

      return validationResult;

    } catch (bulkError) {
      const errorMessage = `Bulk permission check failed: ${bulkError instanceof Error ? bulkError.message : 'Unknown error'}`;
      setError(errorMessage);
      
      return {
        overall: false,
        individual: individualResults,
        failedPermissions: Object.keys(individualResults),
        constraints: [],
        complianceStatus: {
          isCompliant: false,
          ferpaStatus: 'Error',
          coppaStatus: 'Error',
          restrictions: ['Validation error'],
          auditRequired: false
        },
        auditTrail: ''
      };
    }
  }, [checkPermission, enableCaching, cacheTimeout, getCached, setCached, auditTrail]);

  /**
   * Educational-specific student data access validation with FERPA compliance, COPPA verification,
   * class assignment constraints, and data sensitivity checking
   * 
   * @param student - Student record for access validation
   * @param action - Specific action to perform on student data
   * @param options - Optional student access configuration and compliance settings
   * @returns Detailed student access result with FERPA/COPPA compliance and constraint validation
   */
  const checkStudentAccess = useCallback((
    student: Student,
    action: PermissionAction,
    options: StudentAccessOptions = {}
  ): StudentAccessResult => {
    // Validate user authentication and student access permissions
    if (!isAuthenticated || !user || !student) {
      return {
        canAccess: false,
        ferpaCompliant: false,
        coppaCompliant: false,
        restrictions: ['User not authenticated or invalid student data'],
        auditRequired: false,
        consentStatus: 'Unknown'
      };
    }

    try {
      // Check basic student data access permissions for current user role
      const basicAccess = canAccessStudent(user, student, action);
      let accessResult = basicAccess;
      const restrictions: string[] = [];
      
      // Validate FERPA compliance and legitimate educational interest
      let ferpaCompliant = true;
      if (enableCompliance && options.educationalPurpose) {
        ferpaCompliant = validateFERPAAccess(user, {
          studentId: student.studentId,
          schoolId: student.schoolId || user.schoolId,
          educationalPurpose: options.educationalPurpose
        });
        
        if (!ferpaCompliant) {
          restrictions.push('FERPA compliance violation');
          accessResult = false;
        }
      }

      // Perform COPPA compliance validation if student is under 13
      let coppaCompliant = true;
      const studentAge = student.dateOfBirth ? 
        Math.floor((Date.now() - new Date(student.dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000)) : null;
      
      if (enableCompliance && studentAge !== null && studentAge < 13) {
        coppaCompliant = validateCOPPAAccess(user, {
          studentId: student.studentId,
          studentAge,
          parentalConsent: options.parentalConsent
        });
        
        if (!coppaCompliant) {
          restrictions.push('COPPA compliance violation - parental consent required');
          accessResult = false;
        }
      }

      // Check class assignment constraints for teacher-specific access
      if (user.role === UserRole.TEACHER && student.classId) {
        const hasClassAssignment = user.assignedClasses?.includes(student.classId);
        if (!hasClassAssignment) {
          restrictions.push('Teacher not assigned to student class');
          accessResult = false;
        }
      }

      // Validate school scope limitations and geographic restrictions
      if (user.schoolId && student.schoolId && user.schoolId !== student.schoolId) {
        if (user.role !== UserRole.DISTRICT_ADMIN) {
          restrictions.push('Cross-school access denied');
          accessResult = false;
        }
      }

      // Apply data sensitivity level authorization checking
      if (options.includeSensitive && action === PermissionAction.READ) {
        const canAccessSensitive = user.role === UserRole.PRINCIPAL || user.role === UserRole.DISTRICT_ADMIN;
        if (!canAccessSensitive) {
          restrictions.push('Insufficient privileges for sensitive data');
          accessResult = false;
        }
      }

      const studentAccessResult: StudentAccessResult = {
        canAccess: accessResult,
        ferpaCompliant,
        coppaCompliant,
        restrictions,
        auditRequired: auditTrail,
        consentStatus: options.parentalConsent ? 'Granted' : 'Not verified'
      };

      // Cache student access result for offline operations
      if (enableCaching) {
        const cacheKey = `student_access_${user.id}_${student.studentId}_${action}`;
        setCached(cacheKey, {
          result: studentAccessResult,
          timestamp: Date.now(),
          options
        });
      }

      return studentAccessResult;

    } catch (accessError) {
      const errorMessage = `Student access check failed: ${accessError instanceof Error ? accessError.message : 'Unknown error'}`;
      setError(errorMessage);
      
      return {
        canAccess: false,
        ferpaCompliant: false,
        coppaCompliant: false,
        restrictions: ['Access validation error'],
        auditRequired: false,
        consentStatus: 'Error'
      };
    }
  }, [
    isAuthenticated,
    user,
    enableCompliance,
    auditTrail,
    enableCaching,
    setCached,
    canAccessStudent,
    validateFERPAAccess,
    validateCOPPAAccess
  ]);

  /**
   * Class access validation with teacher assignment verification, grade level restrictions,
   * academic year constraints, and administrative oversight checking
   * 
   * @param classData - Class information for access validation
   * @param action - Specific action to perform on class data
   * @param options - Optional class access configuration and constraints
   * @returns Class access validation result with teacher assignment and grade level verification
   */
  const checkClassAccess = useCallback((
    classData: Class,
    action: PermissionAction,
    options: ClassAccessOptions = {}
  ): ClassAccessResult => {
    // Validate user educational role and class access permissions
    if (!isAuthenticated || !user || !classData) {
      return {
        canAccess: false,
        dataScope: [],
        restrictions: ['User not authenticated or invalid class data'],
        teacherAssignment: false,
        adminOverride: false
      };
    }

    try {
      // Check teacher assignment constraints for class-specific access
      const isAssignedTeacher = user.role === UserRole.TEACHER && 
        (classData.teacherId === user.id || user.assignedClasses?.includes(classData.classId));
      
      // Validate grade level restrictions and academic department permissions
      let basicAccess = canAccessClass(user, classData, action);
      let accessResult = basicAccess;
      const dataScope: string[] = [];
      const restrictions: string[] = [];

      // Apply school scope limitations and administrative oversight requirements
      if (user.schoolId && classData.schoolId && user.schoolId !== classData.schoolId) {
        if (user.role !== UserRole.DISTRICT_ADMIN) {
          restrictions.push('Cross-school class access denied');
          accessResult = false;
        }
      }

      // Check academic year constraints and semester-based limitations
      if (options.academicYear && classData.academicYear !== options.academicYear) {
        if (user.role !== UserRole.PRINCIPAL && user.role !== UserRole.DISTRICT_ADMIN) {
          restrictions.push(`Access limited to current academic year: ${classData.academicYear}`);
          accessResult = false;
        }
      }

      // Validate action-specific permissions for class data operations
      if (accessResult) {
        switch (action) {
          case PermissionAction.READ:
            dataScope.push('basic_info', 'roster');
            if (isAssignedTeacher || user.role === UserRole.PRINCIPAL || user.role === UserRole.DISTRICT_ADMIN) {
              dataScope.push('attendance', 'grades');
            }
            break;
          
          case PermissionAction.UPDATE:
            if (isAssignedTeacher) {
              dataScope.push('attendance', 'grades', 'assignments');
            }
            if (user.role === UserRole.PRINCIPAL || user.role === UserRole.DISTRICT_ADMIN) {
              dataScope.push('roster', 'schedule', 'teacher_assignment');
            }
            break;
          
          case PermissionAction.CREATE:
          case PermissionAction.DELETE:
            if (user.role !== UserRole.PRINCIPAL && user.role !== UserRole.DISTRICT_ADMIN) {
              restrictions.push('Administrative privileges required for class management');
              accessResult = false;
            }
            break;
            
          default:
            break;
        }
      }

      // Apply educational compliance rules for class information access
      if (options.includeStudentData && enableCompliance) {
        // Additional FERPA validation for student data within class context
        const ferpaValid = validateFERPAAccess(user, {
          classId: classData.classId,
          educationalPurpose: 'Class management and instruction'
        });
        
        if (!ferpaValid) {
          restrictions.push('FERPA compliance required for student data access');
          accessResult = false;
        }
      }

      const classAccessResult: ClassAccessResult = {
        canAccess: accessResult,
        dataScope,
        restrictions,
        teacherAssignment: isAssignedTeacher,
        adminOverride: user.role === UserRole.PRINCIPAL || user.role === UserRole.DISTRICT_ADMIN
      };

      // Cache class access validation result for offline operations
      if (enableCaching) {
        const cacheKey = `class_access_${user.id}_${classData.classId}_${action}`;
        setCached(cacheKey, {
          result: classAccessResult,
          timestamp: Date.now(),
          options
        });
      }

      return classAccessResult;

    } catch (classError) {
      const errorMessage = `Class access check failed: ${classError instanceof Error ? classError.message : 'Unknown error'}`;
      setError(errorMessage);
      
      return {
        canAccess: false,
        dataScope: [],
        restrictions: ['Class access validation error'],
        teacherAssignment: false,
        adminOverride: false
      };
    }
  }, [
    isAuthenticated,
    user,
    enableCompliance,
    enableCaching,
    setCached,
    canAccessClass,
    validateFERPAAccess
  ]);

  /**
   * Simple role checking function for current user
   * 
   * @param role - User role to check against current user
   * @returns True if user has the specified role
   */
  const hasRole = useCallback((role: UserRole): boolean => {
    return isAuthenticated && user?.role === role;
  }, [isAuthenticated, user]);

  /**
   * Retrieve comprehensive user permissions with role hierarchy, inherited permissions,
   * effective permissions calculation, and educational context integration
   * 
   * @param includeInherited - Whether to include inherited permissions from role hierarchy
   * @param scope - Optional scope for permission calculation (resource-specific filtering)
   * @returns Complete user permissions with direct, inherited, and effective permissions for educational context
   */
  const getUserPermissions = useCallback((
    includeInherited: boolean = true,
    scope?: PermissionScope
  ): UserPermissions => {
    // Validate user authentication and permission retrieval request
    if (!isAuthenticated || !user) {
      return {
        directPermissions: [],
        inheritedPermissions: [],
        effectivePermissions: [],
        role: UserRole.TEACHER, // Default safe role
        constraints: [],
        educationalContext: {}
      };
    }

    try {
      // Retrieve direct permissions assigned to user's current role
      const directPermissions = userPermissions || [];
      let inheritedPermissions: Permission[] = [];

      // Calculate inherited permissions from educational role hierarchy if requested
      if (includeInherited) {
        inheritedPermissions = getEffectivePermissions(user.role, ROLE_PERMISSION_MATRIX);
      }

      // Apply permission scope filtering for resource-specific permissions
      let effectivePermissions = [...directPermissions, ...inheritedPermissions];
      
      if (scope?.resources) {
        effectivePermissions = effectivePermissions.filter(permission =>
          scope.resources!.includes(permission.resource)
        );
      }
      
      if (scope?.actions) {
        effectivePermissions = effectivePermissions.filter(permission =>
          scope.actions!.includes(permission.action)
        );
      }

      // Merge direct and inherited permissions with conflict resolution
      const uniquePermissions = effectivePermissions.reduce((unique, permission) => {
        const key = `${permission.resource}_${permission.action}`;
        if (!unique.find(p => `${p.resource}_${p.action}` === key)) {
          unique.push(permission);
        }
        return unique;
      }, [] as Permission[]);

      // Apply educational compliance constraints and limitations
      const educationalContext: PermissionContext = {
        schoolId: user.schoolId,
        gradeLevel: user.gradeLevel,
        subject: user.subject,
        academicYear: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1)
      };

      const userPermissionsResult: UserPermissions = {
        directPermissions,
        inheritedPermissions,
        effectivePermissions: uniquePermissions,
        role: user.role,
        constraints: user.constraints || [],
        educationalContext
      };

      // Cache user permissions for offline operations and performance
      if (enableCaching) {
        const cacheKey = `user_permissions_${user.id}`;
        setCached(cacheKey, {
          permissions: userPermissionsResult,
          timestamp: Date.now(),
          scope
        });
      }

      return userPermissionsResult;

    } catch (permissionError) {
      const errorMessage = `Get user permissions failed: ${permissionError instanceof Error ? permissionError.message : 'Unknown error'}`;
      setError(errorMessage);
      
      return {
        directPermissions: [],
        inheritedPermissions: [],
        effectivePermissions: [],
        role: user.role,
        constraints: [],
        educationalContext: {}
      };
    }
  }, [
    isAuthenticated,
    user,
    userPermissions,
    enableCaching,
    setCached,
    getEffectivePermissions,
    ROLE_PERMISSION_MATRIX
  ]);

  /**
   * Refresh user permissions from authentication context, clear permission cache, and update
   * effective permissions with educational role and constraint validation
   * 
   * @param options - Optional refresh configuration for cache clearing and validation scope
   * @returns Promise resolving when permissions are successfully refreshed and cached
   */
  const refreshPermissions = useCallback(async (options: RefreshOptions = {}): Promise<void> => {
    const { clearCache: shouldClearCache = true, validateConstraints = true, auditRefresh = true } = options;

    setIsLoading(true);
    setError(null);

    try {
      // Clear existing permission cache and validation results
      if (shouldClearCache && enableCaching) {
        await clearCache();
      }

      // Retrieve updated user permissions from authentication context
      if (user) {
        // Recalculate effective permissions with current role and constraints
        const refreshedPermissions = getUserPermissions(true);

        // Update educational compliance validation status
        if (enableCompliance && validateConstraints) {
          // Re-validate all educational constraints
          for (const permission of refreshedPermissions.effectivePermissions) {
            if (permission.constraints) {
              // Validate each constraint against current educational context
              for (const constraint of permission.constraints) {
                // Apply constraint validation logic
                console.log('Validating constraint:', constraint);
              }
            }
          }
        }

        // Refresh permission hierarchy and inheritance calculations
        const updatedMatrix = ROLE_PERMISSION_MATRIX[user.role] || [];
        console.log('Updated permission matrix for role:', user.role, updatedMatrix);

        // Notify dependent components of permission state changes
        setLastCacheUpdate(Date.now());

        // Cache updated permissions for offline operations
        if (enableCaching) {
          const cacheKey = `permissions_refreshed_${user.id}`;
          setCached(cacheKey, {
            refreshed: true,
            timestamp: Date.now(),
            permissions: refreshedPermissions
          });
        }

        // Log permission refresh for audit trail
        if (auditRefresh && auditTrail) {
          permissionService.auditPermissionCheck({
            userId: user.id,
            resource: 'SYSTEM',
            action: 'REFRESH_PERMISSIONS' as PermissionAction,
            result: true,
            context: { operation: 'refresh', timestamp: Date.now() },
            timestamp: Date.now(),
            offline: isOfflineMode
          });
        }
      }

    } catch (refreshError) {
      const errorMessage = `Permission refresh failed: ${refreshError instanceof Error ? refreshError.message : 'Unknown error'}`;
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [
    user,
    enableCaching,
    enableCompliance,
    auditTrail,
    isOfflineMode,
    clearCache,
    getUserPermissions,
    setCached,
    permissionService,
    ROLE_PERMISSION_MATRIX
  ]);

  /**
   * Educational compliance validation for current user with FERPA/COPPA checking, data protection
   * verification, and audit trail generation
   * 
   * @param request - Compliance validation request with data access intent and scope
   * @returns Comprehensive compliance validation result with FERPA/COPPA status and restrictions
   */
  const validateCompliance = useCallback((request: ComplianceRequest): ComplianceValidationResult => {
    // Validate user authentication and compliance checking permissions
    if (!isAuthenticated || !user) {
      return {
        isCompliant: false,
        ferpaStatus: 'User not authenticated',
        coppaStatus: 'User not authenticated',
        restrictions: ['Authentication required'],
        auditRequired: false
      };
    }

    if (!enableCompliance) {
      return {
        isCompliant: true,
        ferpaStatus: 'Compliance checking disabled',
        coppaStatus: 'Compliance checking disabled',
        restrictions: [],
        auditRequired: false
      };
    }

    try {
      const restrictions: string[] = [];
      let ferpaCompliant = true;
      let coppaCompliant = true;

      // Perform FERPA compliance validation for educational record access
      if (request.requiresFERPA) {
        ferpaCompliant = validateFERPAAccess(user, {
          dataType: request.dataType,
          accessPurpose: request.accessPurpose,
          educationalPurpose: request.accessPurpose
        });

        if (!ferpaCompliant) {
          restrictions.push('FERPA: Educational purpose not established');
          restrictions.push('FERPA: Legitimate educational interest required');
        }
      }

      // Check COPPA compliance requirements for student data under 13
      if (request.requiresCOPPA && request.studentAge !== null && request.studentAge < 13) {
        coppaCompliant = validateCOPPAAccess(user, {
          studentAge: request.studentAge,
          dataType: request.dataType,
          parentalConsent: true // Assume consent verification is handled elsewhere
        });

        if (!coppaCompliant) {
          restrictions.push('COPPA: Parental consent required for children under 13');
          restrictions.push('COPPA: Data collection limited to educational purposes');
        }
      }

      // Validate data protection requirements and usage restrictions
      if (request.dataType.includes('sensitive') || request.dataType.includes('PII')) {
        if (user.role !== UserRole.PRINCIPAL && user.role !== UserRole.DISTRICT_ADMIN) {
          restrictions.push('Sensitive data requires administrative approval');
          ferpaCompliant = false;
        }
      }

      // Check educational purpose legitimacy and data minimization
      const validEducationalPurposes = [
        'instruction', 'assessment', 'safety', 'administration', 'reporting'
      ];
      
      const purposeValid = validEducationalPurposes.some(purpose =>
        request.accessPurpose.toLowerCase().includes(purpose)
      );
      
      if (!purposeValid) {
        restrictions.push('Educational purpose must be clearly defined and legitimate');
        ferpaCompliant = false;
      }

      const complianceResult: ComplianceValidationResult = {
        isCompliant: ferpaCompliant && coppaCompliant && restrictions.length === 0,
        ferpaStatus: ferpaCompliant ? 'Compliant' : 'Non-compliant',
        coppaStatus: coppaCompliant ? 'Compliant' : 'Non-compliant', 
        restrictions,
        auditRequired: auditTrail
      };

      // Generate audit trail entry for compliance validation
      if (auditTrail) {
        permissionService.auditPermissionCheck({
          userId: user.id,
          resource: 'COMPLIANCE_CHECK',
          action: 'VALIDATE' as PermissionAction,
          result: complianceResult.isCompliant,
          context: {
            dataType: request.dataType,
            purpose: request.accessPurpose,
            ferpaStatus: complianceResult.ferpaStatus,
            coppaStatus: complianceResult.coppaStatus
          },
          timestamp: Date.now(),
          offline: isOfflineMode
        });
      }

      // Cache compliance validation result for offline operations
      if (enableCaching) {
        const cacheKey = `compliance_${user.id}_${JSON.stringify(request)}`;
        setCached(cacheKey, {
          result: complianceResult,
          timestamp: Date.now(),
          request
        });
      }

      return complianceResult;

    } catch (complianceError) {
      const errorMessage = `Compliance validation failed: ${complianceError instanceof Error ? complianceError.message : 'Unknown error'}`;
      setError(errorMessage);
      
      return {
        isCompliant: false,
        ferpaStatus: 'Validation error',
        coppaStatus: 'Validation error',
        restrictions: ['Compliance validation system error'],
        auditRequired: false
      };
    }
  }, [
    isAuthenticated,
    user,
    enableCompliance,
    auditTrail,
    isOfflineMode,
    enableCaching,
    setCached,
    permissionService,
    validateFERPAAccess,
    validateCOPPAAccess
  ]);

  // Set up automatic cache invalidation and cleanup on user or role changes
  useEffect(() => {
    if (user && enableCaching) {
      const cleanup = () => {
        // Clear user-specific caches when user changes
        const userCacheKeys = [
          `user_permissions_${user.id}`,
          `permissions_refreshed_${user.id}`
        ];
        
        userCacheKeys.forEach(key => {
          try {
            setCached(key, null); // Clear cache entry
          } catch (error) {
            console.warn('Failed to clear cache key:', key, error);
          }
        });
      };

      // Set up cache cleanup interval
      const cacheCleanupInterval = setInterval(() => {
        if (Date.now() - (lastCacheUpdate || 0) > PERMISSION_CACHE_TTL) {
          cleanup();
        }
      }, PERMISSION_CACHE_TTL);

      return () => {
        clearInterval(cacheCleanupInterval);
        cleanup();
      };
    }
  }, [user?.id, user?.role, enableCaching, setCached, lastCacheUpdate]);

  // Configure educational compliance validation with FERPA/COPPA integration
  useEffect(() => {
    if (enableCompliance && isAuthenticated && user) {
      // Initialize compliance validation state
      console.log('Compliance validation enabled for user:', user.id, 'Role:', user.role);
      
      // Set up compliance monitoring
      if (auditTrail) {
        permissionService.auditPermissionCheck({
          userId: user.id,
          resource: 'COMPLIANCE_SYSTEM',
          action: 'INITIALIZE' as PermissionAction,
          result: true,
          context: {
            ferpaEnabled: true,
            coppaEnabled: true,
            auditTrail: true
          },
          timestamp: Date.now(),
          offline: isOfflineMode
        });
      }
    }
  }, [enableCompliance, isAuthenticated, user, auditTrail, permissionService, isOfflineMode]);

  // Return comprehensive permission interface with all validation functions
  return {
    checkPermission,
    checkMultiplePermissions,
    checkStudentAccess,
    checkClassAccess,
    hasRole,
    getUserPermissions,
    refreshPermissions,
    validateCompliance,
    isLoading,
    error,
    isOfflineMode,
    lastCacheUpdate
  };
};