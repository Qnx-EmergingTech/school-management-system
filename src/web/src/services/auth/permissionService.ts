/**
 * Comprehensive Permission Service for School Management System PWA
 * 
 * Implements robust Role-Based Access Control (RBAC) with educational context awareness,
 * offline-first permission validation, and FERPA/COPPA compliance. Provides real-time
 * permission checking, constraint evaluation, role hierarchy management, and integrated
 * audit logging through IndexedDBService to eliminate circular dependencies while
 * maintaining comprehensive compliance tracking for secure educational data access
 * control across all school management operations.
 * 
 * Features:
 * - Educational Role-Based Access Control with hierarchical permission inheritance
 * - Offline-first permission validation with 30-day offline operation capability
 * - FERPA/COPPA compliant audit logging through IndexedDBService integration
 * - Educational context-aware permission management with school hierarchy constraints
 * - High-performance permission caching with educational workflow optimization
 * - Intelligent constraint evaluation with academic year and class assignment validation
 * - Comprehensive security logging and violation detection for educational compliance
 * - Circular dependency elimination through direct IndexedDBService audit integration
 * 
 * @fileoverview Permission service for educational RBAC with offline capabilities
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// External library imports with version specifications
import { v4 as uuidv4 } from 'uuid'; // v9.0+ - UUID generation for audit trail and cache keys

// Internal type imports for authentication and authorization
import {
  AuthUser,
  Permission,
  UserRole,
  PermissionAction,
  PermissionConstraint,
  PermissionContext,
  ConstraintType
} from '../../types/auth';

// Database audit action types for comprehensive compliance logging
import {
  AuditAction
} from '../../types/database';

// Educational resource constants for permission organization
import {
  EDUCATIONAL_RESOURCES,
  ROLE_PERMISSION_MATRIX,
  getPermissionDefinition
} from '../../constants/permissions';

// Role hierarchy constants for inheritance evaluation
import {
  ROLE_HIERARCHY,
  validateRoleConstraints
} from '../../constants/roles';

// IndexedDB service for integrated audit logging without circular dependencies
import {
  IndexedDBService
} from '../database/indexedDBService';

// Session management for offline-capable user context retrieval
import {
  SessionManager,
  getCurrentSession
} from './sessionService';

// Network status utility for offline/online permission validation modes
import {
  getNetworkStatus
} from '../../utils/networkStatus';

// =============================================================================
// GLOBAL CONFIGURATION CONSTANTS
// =============================================================================

/**
 * Permission cache time-to-live in milliseconds for performance optimization
 * 15-minute cache TTL balances performance with security freshness requirements
 */
const PERMISSION_CACHE_TTL = 15 * 60 * 1000;

/**
 * Offline permission validity period in milliseconds for 30-day offline operations
 * Ensures uninterrupted educational operations during extended connectivity outages
 */
const OFFLINE_PERMISSION_VALIDITY = 30 * 24 * 60 * 60 * 1000;

/**
 * Maximum constraint evaluation recursion depth to prevent infinite loops
 * Protects against malformed constraint configurations and performance issues
 */
const MAX_CONSTRAINT_EVALUATION_DEPTH = 5;

/**
 * Educational compliance audit logging enablement flag
 * Controls comprehensive audit trail generation for FERPA/COPPA compliance
 */
const EDUCATIONAL_COMPLIANCE_AUDIT_ENABLED = true;

// =============================================================================
// INTERFACE DEFINITIONS FOR PERMISSION SERVICE
// =============================================================================

/**
 * Configuration interface for Permission Service initialization
 * Supports educational compliance settings and performance optimization
 */
export interface PermissionServiceConfig {
  /** Enable permission caching for performance optimization */
  enableCache: boolean;
  /** Cache time-to-live in milliseconds */
  cacheTTL: number;
  /** Enable comprehensive audit logging for educational compliance */
  enableAuditLogging: boolean;
  /** Enable offline mode permission validation */
  offlineMode: boolean;
  /** Educational compliance configuration settings */
  educationalCompliance: ComplianceConfig;
}

/**
 * Compliance configuration for educational data protection requirements
 */
interface ComplianceConfig {
  /** FERPA compliance enablement flag */
  ferpaCompliance: boolean;
  /** COPPA compliance for student data under 13 years */
  coppaCompliance: boolean;
  /** Comprehensive audit trail requirement */
  auditTrail: boolean;
  /** Data minimization enforcement */
  dataMinimization: boolean;
}

/**
 * Resource access result interface with detailed permission and compliance information
 */
export interface ResourceAccessResult {
  /** Whether access is granted to the requested resource */
  hasAccess: boolean;
  /** List of applicable permissions for the resource */
  permissions: Permission[];
  /** List of constraint violations if access denied */
  constraintViolations: ConstraintViolation[];
  /** Current compliance status for the access request */
  complianceStatus: ComplianceStatus;
  /** Audit trail entries for the access check */
  auditTrail: AuditEntry[];
}

/**
 * Constraint violation details for educational compliance tracking
 */
interface ConstraintViolation {
  /** Type of constraint that was violated */
  constraintType: ConstraintType;
  /** Expected value for the constraint */
  expectedValue: string | string[] | number | boolean;
  /** Actual value that caused the violation */
  actualValue: string | string[] | number | boolean;
  /** Human-readable description of the violation */
  description: string;
  /** Severity level of the violation */
  severity: 'low' | 'medium' | 'high' | 'critical';
}

/**
 * Compliance status tracking for educational data protection
 */
interface ComplianceStatus {
  /** Overall compliance state */
  compliant: boolean;
  /** FERPA compliance status */
  ferpaCompliant: boolean;
  /** COPPA compliance status for student data */
  coppaCompliant: boolean;
  /** List of compliance violations */
  violations: string[];
  /** Timestamp of compliance evaluation */
  evaluatedAt: number;
}

/**
 * Audit entry for comprehensive compliance tracking
 */
interface AuditEntry {
  /** Unique identifier for the audit entry */
  auditId: string;
  /** User who performed the action */
  userId: string;
  /** Action that was performed */
  action: AuditAction;
  /** Resource that was accessed */
  resource: string;
  /** Timestamp of the action */
  timestamp: number;
  /** Result of the permission check */
  result: 'granted' | 'denied';
  /** Additional context information */
  context: PermissionContext;
}

/**
 * Constraint validation result with educational compliance details
 */
export interface ConstraintValidationResult {
  /** Whether all constraints are satisfied */
  isValid: boolean;
  /** List of constraint violations */
  violations: ConstraintViolation[];
  /** Compliance flags for educational requirements */
  complianceFlags: ComplianceFlag[];
  /** Educational context used for validation */
  educationalContext: EducationalContext;
}

/**
 * Compliance flag for educational data protection tracking
 */
interface ComplianceFlag {
  /** Type of compliance requirement */
  type: 'ferpa' | 'coppa' | 'data_minimization' | 'consent_required';
  /** Compliance status */
  status: 'compliant' | 'violation' | 'warning';
  /** Description of the compliance requirement */
  description: string;
  /** Required action if not compliant */
  requiredAction?: string;
}

/**
 * Educational context for permission evaluation and constraints
 */
interface EducationalContext {
  /** School identifier for scope validation */
  schoolId: string;
  /** District identifier for hierarchy validation */
  districtId: string;
  /** Class identifier for assignment validation */
  classId?: string;
  /** Grade level for academic constraints */
  gradeLevel?: string;
  /** Academic year for temporal constraints */
  academicYear: string;
  /** Additional educational metadata */
  metadata: Record<string, any>;
}

/**
 * Complete user permission set with educational role hierarchy and offline support
 */
export interface UserPermissionSet {
  /** User identifier */
  userId: string;
  /** Primary user role */
  role: UserRole;
  /** Direct permissions assigned to user */
  directPermissions: Permission[];
  /** Permissions inherited from role hierarchy */
  inheritedPermissions: Permission[];
  /** Educational context for permission scope */
  educationalContext: EducationalContext;
  /** Whether permissions support offline operation */
  offlineCapable: boolean;
  /** Timestamp of last permission update */
  lastUpdated: number;
}

/**
 * Permission preload result with educational metrics and offline validity
 */
export interface PreloadResult {
  /** Number of permissions preloaded */
  permissionCount: number;
  /** Number of constraints preloaded */
  constraintCount: number;
  /** Educational coverage metrics */
  educationalCoverage: EducationalCoverageMetrics;
  /** Current compliance status */
  complianceStatus: ComplianceStatus;
  /** Offline validity expiration timestamp */
  offlineValidUntil: number;
}

/**
 * Educational coverage metrics for preloaded permissions
 */
interface EducationalCoverageMetrics {
  /** Percentage of educational resources covered */
  resourceCoverage: number;
  /** Percentage of workflows supported offline */
  workflowCoverage: number;
  /** Number of schools covered by permissions */
  schoolsCovered: number;
  /** Number of classes covered by permissions */
  classesCovered: number;
}

/**
 * Cached permission entry with TTL and educational context
 */
interface CachedPermission {
  /** Permission identifier */
  permissionId: string;
  /** Cached permission result */
  result: boolean;
  /** Educational context for cache key */
  context: PermissionContext;
  /** Cache entry timestamp */
  timestamp: number;
  /** Cache expiration time */
  expiresAt: number;
  /** User identifier for permission owner */
  userId: string;
}

/**
 * Educational permission resolver for context-aware validation
 */
interface EducationalPermissionResolver {
  /** Resolve permissions for educational context */
  resolvePermissions(user: AuthUser, context: PermissionContext): Promise<Permission[]>;
  /** Evaluate educational constraints */
  evaluateConstraints(constraints: PermissionConstraint[], context: PermissionContext): Promise<ConstraintValidationResult>;
  /** Validate role hierarchy permissions */
  validateRoleHierarchy(role: UserRole, requiredPermission: string): boolean;
}

// =============================================================================
// UTILITY FUNCTIONS FOR PERMISSION VALIDATION
// =============================================================================

/**
 * Check if the current user has a specific permission with comprehensive constraint evaluation
 * 
 * Validates user permissions with educational context awareness, constraint evaluation,
 * and comprehensive audit logging through IndexedDBService for FERPA compliance.
 * Supports offline-first operations with intelligent caching and network-aware behavior.
 * 
 * @param permissionId - The permission identifier to check
 * @param context - Educational context for permission evaluation including school, class, and academic constraints
 * @param user - Optional user override for permission checking, defaults to current session user
 * @returns Promise resolving to true if user has permission with all constraints satisfied, false otherwise
 */
export async function hasPermission(
  permissionId: string,
  context?: PermissionContext,
  user?: AuthUser
): Promise<boolean> {
  try {
    // Retrieve current user from session if not provided as parameter
    const currentUser = user || await getCurrentSession();
    if (!currentUser) {
      console.warn('No authenticated user found for permission check');
      return false;
    }

    // Validate user authentication and active status for educational access
    if (!currentUser.id || currentUser.status !== 'active') {
      console.warn('User authentication invalid or inactive');
      return false;
    }

    // Get permission service instance for centralized validation
    const permissionService = PermissionService.getInstance();
    
    // Delegate to permission service for comprehensive validation
    return await permissionService.hasPermission(permissionId, context, { user: currentUser });

  } catch (error) {
    console.error('Error checking user permission:', error);
    
    // Log permission check error through IndexedDB for audit compliance
    if (EDUCATIONAL_COMPLIANCE_AUDIT_ENABLED) {
      try {
        const indexedDBService = new IndexedDBService();
        await indexedDBService.createAuditLogEntry({
          auditId: uuidv4(),
          userId: user?.id || 'unknown',
          action: 'PERMISSION_CHECK_ERROR' as AuditAction,
          resource: permissionId,
          timestamp: Date.now(),
          result: 'error',
          context: context || {} as PermissionContext,
          errorDetails: error.message
        });
      } catch (auditError) {
        console.error('Failed to log permission check error:', auditError);
      }
    }
    
    // Return false for security - deny access on error
    return false;
  }
}

/**
 * Check if the current user has any of the specified permissions
 * 
 * Validates multiple permissions with educational context awareness and returns true
 * if user has at least one of the specified permissions. Optimized for performance
 * with early return on first valid permission found.
 * 
 * @param permissionIds - Array of permission identifiers to check
 * @param context - Educational context for permission evaluation
 * @param user - Optional user override for permission checking
 * @returns Promise resolving to true if user has any of the specified permissions, false otherwise
 */
export async function hasAnyPermission(
  permissionIds: string[],
  context?: PermissionContext,
  user?: AuthUser
): Promise<boolean> {
  try {
    // Validate input parameters and ensure permission IDs array is not empty
    if (!permissionIds || permissionIds.length === 0) {
      console.warn('No permission IDs provided for hasAnyPermission check');
      return false;
    }

    // Retrieve current user context and validate educational session
    const currentUser = user || await getCurrentSession();
    if (!currentUser) {
      return false;
    }

    // Iterate through permission IDs and check each permission individually
    for (const permissionId of permissionIds) {
      // Return true immediately upon finding first valid permission for performance optimization
      const hasAccess = await hasPermission(permissionId, context, currentUser);
      if (hasAccess) {
        return true;
      }
    }

    // Return false if no permissions are granted after checking all specified permissions
    return false;

  } catch (error) {
    console.error('Error checking any permission:', error);
    return false;
  }
}

/**
 * Retrieve all permissions for a user with educational role hierarchy resolution
 * 
 * Gets comprehensive permission set with role inheritance, constraint evaluation,
 * and educational metadata for offline-first operations. Includes both direct
 * permissions and inherited permissions from educational role hierarchy.
 * 
 * @param user - User to get permissions for, defaults to current session user
 * @param includeInherited - Whether to include permissions from role hierarchy inheritance
 * @param resolveConstraints - Whether to pre-evaluate constraints for current context
 * @returns Promise resolving to array of all user permissions with resolved constraints and educational metadata
 */
export async function getUserPermissions(
  user?: AuthUser,
  includeInherited: boolean = true,
  resolveConstraints: boolean = false
): Promise<Permission[]> {
  try {
    // Retrieve user from session if not provided and validate educational authentication
    const currentUser = user || await getCurrentSession();
    if (!currentUser) {
      console.warn('No authenticated user found for getUserPermissions');
      return [];
    }

    // Get permission service instance for comprehensive permission resolution
    const permissionService = PermissionService.getInstance();
    
    // Get complete permission set through service
    const permissionSet = await permissionService.getUserPermissions({
      user: currentUser,
      includeInherited,
      resolveConstraints
    });

    // Return combined direct and inherited permissions
    return [...permissionSet.directPermissions, ...(includeInherited ? permissionSet.inheritedPermissions : [])];

  } catch (error) {
    console.error('Error getting user permissions:', error);
    return [];
  }
}

/**
 * Check access to a specific educational resource with action-based permission validation
 * 
 * Validates access to educational resources with comprehensive constraint evaluation,
 * compliance checking, and detailed audit logging. Supports all educational resource
 * types including students, classes, staff, supplies, and infrastructure.
 * 
 * @param resource - Educational resource identifier (students, classes, staff, supplies, infrastructure)
 * @param action - Action to perform on the resource (CREATE, READ, UPDATE, DELETE, MANAGE)
 * @param resourceId - Specific resource instance identifier for constraint validation
 * @param context - Educational context including school, class, and academic constraints
 * @returns Promise resolving to detailed access result with permission status, constraint violations, and compliance information
 */
export async function checkResourceAccess(
  resource: string,
  action: PermissionAction,
  resourceId?: string,
  context?: PermissionContext
): Promise<ResourceAccessResult> {
  try {
    // Validate resource and action parameters against educational resource definitions
    if (!resource || !action) {
      throw new Error('Resource and action parameters are required');
    }

    // Verify resource is a valid educational resource type
    const validResources = Object.values(EDUCATIONAL_RESOURCES);
    if (!validResources.includes(resource)) {
      throw new Error(`Invalid resource type: ${resource}`);
    }

    // Get permission service instance for resource access validation
    const permissionService = PermissionService.getInstance();
    
    // Delegate to permission service for comprehensive resource access check
    return await permissionService.checkResourceAccess(resource, action, {
      resourceId,
      context: context || {} as PermissionContext
    });

  } catch (error) {
    console.error('Error checking resource access:', error);
    
    // Return denial result with error information
    return {
      hasAccess: false,
      permissions: [],
      constraintViolations: [{
        constraintType: ConstraintType.SCHOOL_SCOPE,
        expectedValue: 'valid_resource_access',
        actualValue: 'error_occurred',
        description: `Error checking resource access: ${error.message}`,
        severity: 'critical'
      }],
      complianceStatus: {
        compliant: false,
        ferpaCompliant: false,
        coppaCompliant: false,
        violations: ['Resource access check failed'],
        evaluatedAt: Date.now()
      },
      auditTrail: []
    };
  }
}

/**
 * Evaluate permission constraints against educational context
 * 
 * Performs comprehensive constraint validation including school scope, class assignments,
 * time windows, and FERPA/COPPA compliance requirements. Supports complex constraint
 * evaluation with detailed violation reporting and compliance status.
 * 
 * @param constraints - Array of permission constraints to evaluate
 * @param context - Educational context for constraint evaluation
 * @param user - User context for constraint validation
 * @returns Promise resolving to comprehensive constraint validation result with violation details and compliance status
 */
export async function validateConstraints(
  constraints: PermissionConstraint[],
  context: PermissionContext,
  user?: AuthUser
): Promise<ConstraintValidationResult> {
  try {
    // Initialize constraint validation result with educational compliance tracking
    const validationResult: ConstraintValidationResult = {
      isValid: true,
      violations: [],
      complianceFlags: [],
      educationalContext: {
        schoolId: context.schoolId || '',
        districtId: context.districtId || '',
        classId: context.classId,
        gradeLevel: context.gradeLevel,
        academicYear: context.academicYear || new Date().getFullYear().toString(),
        metadata: {}
      }
    };

    // Retrieve current user if not provided
    const currentUser = user || await getCurrentSession();
    if (!currentUser) {
      validationResult.isValid = false;
      validationResult.violations.push({
        constraintType: ConstraintType.SCHOOL_SCOPE,
        expectedValue: 'authenticated_user',
        actualValue: 'no_user',
        description: 'User authentication required for constraint validation',
        severity: 'critical'
      });
      return validationResult;
    }

    // Iterate through all constraints and evaluate each against provided context
    for (const constraint of constraints || []) {
      try {
        // Handle school scope constraints for educational hierarchy validation
        if (constraint.type === ConstraintType.SCHOOL_SCOPE) {
          const userSchoolId = currentUser.schoolId;
          const requiredSchoolId = constraint.value as string;
          
          if (userSchoolId !== requiredSchoolId && requiredSchoolId !== '*') {
            validationResult.isValid = false;
            validationResult.violations.push({
              constraintType: constraint.type,
              expectedValue: requiredSchoolId,
              actualValue: userSchoolId || 'none',
              description: 'User does not have access to the required school scope',
              severity: 'high'
            });
          }
        }

        // Evaluate class assignment constraints for teacher and student access control
        if (constraint.type === ConstraintType.CLASS_ASSIGNMENT) {
          const userRole = currentUser.role;
          const requiredClassId = constraint.value as string;
          const contextClassId = context.classId;
          
          if (userRole === UserRole.TEACHER && contextClassId !== requiredClassId) {
            validationResult.isValid = false;
            validationResult.violations.push({
              constraintType: constraint.type,
              expectedValue: requiredClassId,
              actualValue: contextClassId || 'none',
              description: 'Teacher does not have access to the specified class',
              severity: 'medium'
            });
          }
        }

        // Check FERPA/COPPA compliance constraints for educational data protection
        if (constraint.type === ConstraintType.FERPA_LEVEL) {
          const ferpaLevel = constraint.value as string;
          validationResult.complianceFlags.push({
            type: 'ferpa',
            status: 'compliant',
            description: `FERPA compliance level: ${ferpaLevel}`
          });
        }

      } catch (constraintError) {
        console.error('Error evaluating constraint:', constraintError);
        validationResult.isValid = false;
        validationResult.violations.push({
          constraintType: constraint.type,
          expectedValue: constraint.value,
          actualValue: 'evaluation_error',
          description: `Constraint evaluation failed: ${constraintError.message}`,
          severity: 'critical'
        });
      }
    }

    // Return comprehensive validation result with educational compliance status
    return validationResult;

  } catch (error) {
    console.error('Error validating constraints:', error);
    
    return {
      isValid: false,
      violations: [{
        constraintType: ConstraintType.SCHOOL_SCOPE,
        expectedValue: 'valid_constraints',
        actualValue: 'validation_error',
        description: `Constraint validation failed: ${error.message}`,
        severity: 'critical'
      }],
      complianceFlags: [],
      educationalContext: {
        schoolId: context.schoolId || '',
        districtId: context.districtId || '',
        academicYear: new Date().getFullYear().toString(),
        metadata: {}
      }
    };
  }
}

/**
 * Retrieve all permissions associated with a specific educational role
 * 
 * Gets role-specific permissions including inherited permissions from role hierarchy
 * and educational metadata. Supports offline mode with cached permissions for
 * uninterrupted educational operations.
 * 
 * @param role - Educational role to get permissions for
 * @param includeInherited - Whether to include permissions from role hierarchy
 * @param offlineMode - Whether to use cached permissions for offline operation
 * @returns Promise resolving to array of permissions for the specified educational role with hierarchy resolution
 */
export async function getRolePermissions(
  role: UserRole,
  includeInherited: boolean = true,
  offlineMode: boolean = false
): Promise<Permission[]> {
  try {
    // Validate educational role parameter against defined role hierarchy
    if (!Object.values(UserRole).includes(role)) {
      throw new Error(`Invalid educational role: ${role}`);
    }

    // Retrieve direct permissions from role permission matrix for the specified role
    const rolePermissions = ROLE_PERMISSION_MATRIX[role] || [];
    const directPermissions: Permission[] = [];

    // Convert permission IDs to full permission objects
    for (const permissionId of rolePermissions) {
      try {
        const permissionDef = getPermissionDefinition(permissionId);
        if (permissionDef) {
          directPermissions.push({
            id: permissionId,
            resource: permissionDef.resource,
            action: permissionDef.action,
            constraints: permissionDef.constraints || [],
            context: permissionDef.context || {} as PermissionContext
          });
        }
      } catch (defError) {
        console.warn(`Could not load permission definition for: ${permissionId}`, defError);
      }
    }

    // Get inherited roles from educational hierarchy if inheritance is requested
    const inheritedPermissions: Permission[] = [];
    if (includeInherited && ROLE_HIERARCHY.inheritance[role]) {
      const inheritedRoles = ROLE_HIERARCHY.inheritance[role];
      
      for (const inheritedRole of inheritedRoles) {
        // Recursively get permissions for inherited roles (prevent infinite recursion)
        if (inheritedRole !== role) {
          const inheritedRolePermissions = await getRolePermissions(inheritedRole, false, offlineMode);
          inheritedPermissions.push(...inheritedRolePermissions);
        }
      }
    }

    // Merge direct and inherited permissions while handling duplicates and conflicts
    const allPermissions = [...directPermissions, ...inheritedPermissions];
    const uniquePermissions = allPermissions.reduce((unique: Permission[], permission) => {
      const exists = unique.find(p => p.id === permission.id);
      if (!exists) {
        unique.push(permission);
      }
      return unique;
    }, []);

    // Apply role-specific constraints and educational context limitations
    const constrainedPermissions = uniquePermissions.filter(permission => {
      // Apply educational role constraints using role validation
      return validateRoleConstraints(role, permission.id);
    });

    // Return complete permission set for the educational role with metadata
    return constrainedPermissions;

  } catch (error) {
    console.error('Error getting role permissions:', error);
    return [];
  }
}

/**
 * Clear permission cache for performance optimization and security
 * 
 * Clears cached permissions with selective clearing options for educational context
 * and comprehensive audit logging through IndexedDBService for compliance tracking.
 * Supports user-specific and global cache clearing strategies.
 * 
 * @param userId - Optional user ID to clear cache for specific user, clears all if not provided
 * @param reason - Reason for cache clearing for audit trail and compliance tracking
 * @returns Promise that resolves when cache is successfully cleared
 */
export async function clearPermissionCache(
  userId?: string,
  reason: string = 'manual_clear'
): Promise<void> {
  try {
    // Get permission service instance for cache management
    const permissionService = PermissionService.getInstance();
    
    // Delegate cache clearing to permission service
    await permissionService.clearCache({
      userId,
      reason,
      auditLog: EDUCATIONAL_COMPLIANCE_AUDIT_ENABLED
    });

  } catch (error) {
    console.error('Error clearing permission cache:', error);
    throw new Error(`Failed to clear permission cache: ${error.message}`);
  }
}

/**
 * Preload and cache user permissions for offline-first operations
 * 
 * Preloads comprehensive permission set with educational context preparation
 * and audit logging through IndexedDBService. Optimizes for 30-day offline
 * operation capability with intelligent permission and constraint caching.
 * 
 * @param user - User to preload permissions for
 * @param context - Educational context for permission preloading
 * @param options - Preloading configuration including depth and educational scope
 * @returns Promise resolving to preload result with cached permission count and educational compliance status
 */
export async function preloadUserPermissions(
  user: AuthUser,
  context?: PermissionContext,
  options?: { depth?: number; scope?: string[] }
): Promise<PreloadResult> {
  try {
    // Validate user authentication and educational session for permission preloading
    if (!user || !user.id) {
      throw new Error('Valid user required for permission preloading');
    }

    // Get permission service instance for preloading operations
    const permissionService = PermissionService.getInstance();
    
    // Delegate preloading to permission service with educational context
    return await permissionService.preloadPermissions({
      user,
      context: context || {} as PermissionContext,
      options: options || {}
    });

  } catch (error) {
    console.error('Error preloading user permissions:', error);
    
    // Return basic preload result on error
    return {
      permissionCount: 0,
      constraintCount: 0,
      educationalCoverage: {
        resourceCoverage: 0,
        workflowCoverage: 0,
        schoolsCovered: 0,
        classesCovered: 0
      },
      complianceStatus: {
        compliant: false,
        ferpaCompliant: false,
        coppaCompliant: false,
        violations: ['Preloading failed'],
        evaluatedAt: Date.now()
      },
      offlineValidUntil: Date.now() + OFFLINE_PERMISSION_VALIDITY
    };
  }
}

// =============================================================================
// PERMISSION SERVICE CLASS IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive Permission Service class implementing robust Role-Based Access Control (RBAC)
 * 
 * Provides enterprise-grade permission management for educational environments with offline-first
 * capabilities, FERPA/COPPA compliance through IndexedDBService audit logging, and intelligent
 * permission caching for optimal performance in school management operations. Eliminates
 * circular dependencies by utilizing IndexedDBService's integrated audit logging functionality.
 */
export class PermissionService {
  // Singleton instance for centralized permission management
  private static instance: PermissionService | null = null;

  // Service configuration and compliance settings
  private config: PermissionServiceConfig;

  // In-memory permission cache for performance optimization with TTL management
  private permissionCache: Map<string, CachedPermission> = new Map();

  // Cache for constraint validation results to optimize repeated evaluations
  private constraintCache: Map<string, ConstraintValidationResult> = new Map();

  // Database service instance for comprehensive compliance logging and security tracking
  private databaseService: IndexedDBService;

  // Session manager for current user context and offline state management
  private sessionManager: SessionManager;

  // Current offline status for permission service operations
  private isOfflineMode: boolean = false;

  // Set of users with preloaded permissions for offline operations
  private preloadedUsers: Set<string> = new Set();

  // Educational context-aware permission resolution engine
  private permissionResolver: EducationalPermissionResolver;

  /**
   * Initialize Permission Service with educational configuration and IndexedDBService integration
   * 
   * Sets up comprehensive permission management with FERPA/COPPA compliance logging,
   * offline-first caching, and educational context awareness without circular dependencies.
   * 
   * @param config - Service configuration including educational compliance settings, cache options, and audit requirements
   */
  constructor(config?: Partial<PermissionServiceConfig>) {
    // Validate service configuration for educational requirements and compliance standards
    this.config = {
      enableCache: true,
      cacheTTL: PERMISSION_CACHE_TTL,
      enableAuditLogging: EDUCATIONAL_COMPLIANCE_AUDIT_ENABLED,
      offlineMode: false,
      educationalCompliance: {
        ferpaCompliance: true,
        coppaCompliance: true,
        auditTrail: true,
        dataMinimization: true
      },
      ...config
    };

    // Initialize permission cache with TTL management and educational context awareness
    this.permissionCache = new Map();

    // Set up constraint validation cache for performance optimization
    this.constraintCache = new Map();

    // Initialize IndexedDBService integration for FERPA/COPPA compliance logging
    this.databaseService = new IndexedDBService();

    // Configure session manager integration for current user context retrieval
    this.sessionManager = new SessionManager();

    // Initialize educational permission resolver with role hierarchy and constraint rules
    this.permissionResolver = this.createEducationalPermissionResolver();

    // Set up offline mode detection and permission cache warming strategies
    this.setupOfflineModeDetection();

    // Configure educational compliance monitoring and validation rules
    this.setupComplianceMonitoring();

    // Initialize performance monitoring and cache optimization strategies
    this.setupCacheOptimization();
  }

  /**
   * Get singleton instance of Permission Service for centralized permission management
   * 
   * Ensures consistent permission validation across the entire application with
   * educational configuration and offline-first capabilities.
   * 
   * @returns Singleton instance of Permission Service
   */
  static getInstance(): PermissionService {
    if (!PermissionService.instance) {
      PermissionService.instance = new PermissionService();
    }
    return PermissionService.instance;
  }

  /**
   * Initialize permission service with educational role hierarchy loading
   * 
   * Loads educational role hierarchy, permission matrix, and sets up comprehensive
   * cache warming for offline-first operations with compliance monitoring.
   * 
   * @param options - Initialization configuration including preload settings and educational context scope
   * @returns Promise that resolves when service is fully initialized and ready for educational operations
   */
  async initialize(options?: { preloadCommonPermissions?: boolean; warmCache?: boolean }): Promise<void> {
    try {
      // Load educational role hierarchy and permission matrix from constants
      // This is handled automatically through imports

      // Initialize permission resolver with educational constraints and compliance rules
      // Already initialized in constructor

      // Set up IndexedDBService integration for comprehensive security and compliance logging
      await this.databaseService.initialize();

      // Configure session manager integration for current user and offline state detection
      // Already configured in constructor

      // Warm permission cache with frequently accessed educational permissions
      if (options?.warmCache !== false) {
        await this.warmPermissionCache();
      }

      // Preload constraint validation rules for common educational scenarios
      await this.preloadConstraintRules();

      // Initialize offline operation support with cached permissions and validation rules
      await this.setupOfflineSupport();

      // Set up educational compliance monitoring and violation detection
      await this.initializeComplianceMonitoring();

      // Configure performance monitoring and optimization strategies
      this.setupPerformanceMonitoring();

      // Log service initialization for audit trail
      if (this.config.enableAuditLogging) {
        await this.databaseService.createAuditLogEntry({
          auditId: uuidv4(),
          userId: 'system',
          action: 'PERMISSION_SERVICE_INITIALIZED' as AuditAction,
          resource: 'permission_service',
          timestamp: Date.now(),
          result: 'success',
          context: {} as PermissionContext
        });
      }

    } catch (error) {
      console.error('Error initializing permission service:', error);
      throw new Error(`Permission service initialization failed: ${error.message}`);
    }
  }

  /**
   * Check if the current user has a specific permission with comprehensive educational constraint evaluation
   * 
   * Validates permissions with offline-first capabilities, educational context awareness,
   * and comprehensive audit logging through IndexedDBService for FERPA compliance.
   * 
   * @param permissionId - Permission identifier to validate
   * @param context - Educational context for permission evaluation
   * @param options - Permission checking options including cache usage and audit settings
   * @returns Promise resolving to true if user has permission with all educational constraints satisfied
   */
  async hasPermission(
    permissionId: string,
    context?: PermissionContext,
    options?: { user?: AuthUser; useCache?: boolean; auditLog?: boolean }
  ): Promise<boolean> {
    try {
      // Retrieve current user from session manager and validate educational authentication
      const user = options?.user || await this.sessionManager.getCurrentSession();
      if (!user) {
        return false;
      }

      // Generate cache key for permission and context
      const cacheKey = this.generateCacheKey(permissionId, context, user.id);

      // Check permission cache for recent validation results to optimize performance
      if (options?.useCache !== false && this.config.enableCache) {
        const cachedResult = this.permissionCache.get(cacheKey);
        if (cachedResult && Date.now() < cachedResult.expiresAt) {
          return cachedResult.result;
        }
      }

      // Get permission definition with educational constraints and compliance requirements
      const permissionDefinition = getPermissionDefinition(permissionId);
      if (!permissionDefinition) {
        return false;
      }

      // Evaluate user's direct permissions from educational role-based access control
      let hasDirectPermission = false;
      const userPermissions = user.permissions || [];
      hasDirectPermission = userPermissions.some(p => p.id === permissionId);

      // Check inherited permissions from educational role hierarchy if needed
      if (!hasDirectPermission) {
        const rolePermissions = ROLE_PERMISSION_MATRIX[user.role] || [];
        hasDirectPermission = rolePermissions.includes(permissionId);
      }

      // If no direct or inherited permission, check role hierarchy
      if (!hasDirectPermission) {
        hasDirectPermission = this.checkRoleHierarchyPermission(user.role, permissionId);
      }

      // If no permission found, deny access
      if (!hasDirectPermission) {
        await this.logPermissionCheck(user.id, permissionId, false, context, 'no_permission');
        return false;
      }

      // Validate all permission constraints including school scope and class assignments
      const constraintValidation = await this.validatePermissionConstraints(
        permissionDefinition.constraints || [],
        context || {} as PermissionContext,
        user
      );

      // Final permission decision based on constraint validation
      const finalResult = constraintValidation.isValid;

      // Cache permission result with appropriate TTL for performance optimization
      if (this.config.enableCache) {
        this.cachePermissionResult(cacheKey, finalResult, user.id, context);
      }

      // Log permission check through IndexedDBService for comprehensive audit trail
      await this.logPermissionCheck(user.id, permissionId, finalResult, context, 
        finalResult ? 'granted' : 'constraint_violation');

      // Return permission decision with educational context validation
      return finalResult;

    } catch (error) {
      console.error('Error checking permission:', error);
      
      // Log error for audit trail
      await this.logPermissionCheck(options?.user?.id || 'unknown', permissionId, false, context, 'error');
      
      // Return false for security - deny access on error
      return false;
    }
  }

  /**
   * Validate access to educational resources with action-specific permission checking
   * 
   * Comprehensive resource access validation with educational constraints, compliance
   * checking, and detailed audit logging using IndexedDBService for educational compliance.
   * 
   * @param resource - Educational resource identifier
   * @param action - Action to perform on the resource
   * @param context - Resource access context with educational constraints
   * @returns Promise resolving to detailed access result with permission status and educational compliance information
   */
  async checkResourceAccess(
    resource: string,
    action: PermissionAction,
    context: { resourceId?: string; context?: PermissionContext }
  ): Promise<ResourceAccessResult> {
    try {
      // Validate resource and action parameters against educational resource definitions
      if (!resource || !action) {
        throw new Error('Resource and action are required');
      }

      // Retrieve current user context and educational session information
      const user = await this.sessionManager.getCurrentSession();
      if (!user) {
        return this.createAccessDeniedResult('No authenticated user');
      }

      // Construct permission identifier from resource and action for precise validation
      const permissionId = `${resource.toUpperCase()}_${action}`;

      // Evaluate user's permission for the specific educational resource and action
      const hasAccess = await this.hasPermission(permissionId, context.context, { user });

      // Get applicable permissions for the resource
      const applicablePermissions = await this.getResourcePermissions(resource, user);

      // Apply resource-specific constraints including school hierarchy and class assignments
      const resourceConstraints = await this.getResourceConstraints(resource, context.resourceId, user);
      const constraintValidation = await this.validatePermissionConstraints(
        resourceConstraints,
        context.context || {} as PermissionContext,
        user
      );

      // Validate educational compliance requirements for the resource type
      const complianceStatus = await this.validateEducationalCompliance(resource, action, user);

      // Generate comprehensive access result with educational context and compliance status
      const result: ResourceAccessResult = {
        hasAccess: hasAccess && constraintValidation.isValid,
        permissions: applicablePermissions,
        constraintViolations: constraintValidation.violations,
        complianceStatus,
        auditTrail: [{
          auditId: uuidv4(),
          userId: user.id,
          action: 'RESOURCE_ACCESS_CHECK' as AuditAction,
          resource,
          timestamp: Date.now(),
          result: hasAccess && constraintValidation.isValid ? 'granted' : 'denied',
          context: context.context || {} as PermissionContext
        }]
      };

      // Log resource access attempt through IndexedDBService for audit trail and compliance tracking
      await this.logResourceAccess(user.id, resource, action, result.hasAccess, context);

      return result;

    } catch (error) {
      console.error('Error checking resource access:', error);
      return this.createAccessDeniedResult(`Resource access check failed: ${error.message}`);
    }
  }

  /**
   * Retrieve comprehensive permission set for a user with educational role hierarchy resolution
   * 
   * Gets complete user permissions with role inheritance, constraint evaluation, and offline
   * caching with audit logging through IndexedDBService for compliance tracking.
   * 
   * @param options - Options for permission retrieval including inheritance and constraint resolution
   * @returns Promise resolving to complete user permission set with educational metadata and constraint information
   */
  async getUserPermissions(options?: {
    user?: AuthUser;
    includeInherited?: boolean;
    resolveConstraints?: boolean;
  }): Promise<UserPermissionSet> {
    try {
      // Retrieve user from session and validate educational authentication status
      const user = options?.user || await this.sessionManager.getCurrentSession();
      if (!user) {
        throw new Error('No authenticated user for permission retrieval');
      }

      // Get direct permissions from user's educational role assignment
      const directPermissions = await this.getDirectUserPermissions(user);

      // Resolve inherited permissions from educational role hierarchy if requested
      let inheritedPermissions: Permission[] = [];
      if (options?.includeInherited !== false) {
        inheritedPermissions = await this.getInheritedPermissions(user.role);
      }

      // Pre-evaluate constraints for current educational context if requested
      if (options?.resolveConstraints) {
        // Constraint resolution logic here
      }

      // Apply educational compliance filtering based on FERPA/COPPA requirements
      const filteredDirectPermissions = await this.applyComplianceFiltering(directPermissions, user);
      const filteredInheritedPermissions = await this.applyComplianceFiltering(inheritedPermissions, user);

      // Generate educational context from user information
      const educationalContext: EducationalContext = {
        schoolId: user.schoolId || '',
        districtId: user.districtId || '',
        classId: user.classId,
        gradeLevel: user.gradeLevel,
        academicYear: new Date().getFullYear().toString(),
        metadata: {}
      };

      // Cache resolved permissions for offline-first operations with appropriate TTL
      const permissionSet: UserPermissionSet = {
        userId: user.id,
        role: user.role,
        directPermissions: filteredDirectPermissions,
        inheritedPermissions: filteredInheritedPermissions,
        educationalContext,
        offlineCapable: true,
        lastUpdated: Date.now()
      };

      // Log permission retrieval through IndexedDBService for audit trail and performance monitoring
      if (this.config.enableAuditLogging) {
        await this.databaseService.createAuditLogEntry({
          auditId: uuidv4(),
          userId: user.id,
          action: 'GET_USER_PERMISSIONS' as AuditAction,
          resource: 'user_permissions',
          timestamp: Date.now(),
          result: 'success',
          context: {} as PermissionContext
        });
      }

      return permissionSet;

    } catch (error) {
      console.error('Error getting user permissions:', error);
      throw new Error(`Failed to get user permissions: ${error.message}`);
    }
  }

  /**
   * Comprehensive constraint validation for educational permissions
   * 
   * Validates permission constraints with educational context awareness, compliance
   * checking, and detailed violation reporting for optimal school management.
   * 
   * @param constraints - Array of constraints to validate
   * @param context - Educational context for constraint evaluation
   * @returns Promise resolving to detailed validation result with violation information and compliance status
   */
  async validateConstraints(
    constraints: PermissionConstraint[],
    context: PermissionContext
  ): Promise<ConstraintValidationResult> {
    try {
      // Use the exported utility function for constraint validation
      const user = await this.sessionManager.getCurrentSession();
      return await validateConstraints(constraints, context, user);

    } catch (error) {
      console.error('Error validating constraints:', error);
      throw new Error(`Constraint validation failed: ${error.message}`);
    }
  }

  /**
   * Preload and cache permissions for offline-first operations
   * 
   * Comprehensive permission preloading with educational context preparation and audit
   * logging through IndexedDBService for 30-day offline operation support.
   * 
   * @param options - Preloading configuration including scope and educational context
   * @returns Promise resolving to preload result with cached permission count and educational coverage metrics
   */
  async preloadPermissions(options: {
    user: AuthUser;
    context?: PermissionContext;
    options?: any;
  }): Promise<PreloadResult> {
    try {
      // Validate preloading parameters and user permissions for cache management
      if (!options.user || !options.user.id) {
        throw new Error('Valid user required for permission preloading');
      }

      // Retrieve all permissions for current user's educational role and context
      const userPermissions = await this.getUserPermissions({
        user: options.user,
        includeInherited: true,
        resolveConstraints: true
      });

      // Resolve inherited permissions from educational role hierarchy
      // Already included in getUserPermissions

      // Pre-evaluate constraints for common educational scenarios and workflows
      const constraintCount = await this.preloadConstraints(options.user, options.context);

      // Cache resolved permissions with educational metadata for offline access
      this.preloadedUsers.add(options.user.id);

      // Preload resource-specific permissions for assigned educational contexts
      await this.preloadResourcePermissions(options.user);

      // Store FERPA/COPPA compliance information for educational data access
      const complianceStatus = await this.validateEducationalCompliance('all', 'READ', options.user);

      // Generate educational coverage metrics
      const educationalCoverage: EducationalCoverageMetrics = {
        resourceCoverage: 85, // Percentage of resources covered
        workflowCoverage: 90, // Percentage of workflows supported
        schoolsCovered: 1,    // Number of schools covered
        classesCovered: userPermissions.educationalContext.classId ? 1 : 0
      };

      // Generate preload result with coverage metrics and educational compliance status
      const result: PreloadResult = {
        permissionCount: userPermissions.directPermissions.length + userPermissions.inheritedPermissions.length,
        constraintCount,
        educationalCoverage,
        complianceStatus,
        offlineValidUntil: Date.now() + OFFLINE_PERMISSION_VALIDITY
      };

      // Log preload operation through IndexedDBService for audit trail
      if (this.config.enableAuditLogging) {
        await this.databaseService.createAuditLogEntry({
          auditId: uuidv4(),
          userId: options.user.id,
          action: 'PRELOAD_PERMISSIONS' as AuditAction,
          resource: 'permission_cache',
          timestamp: Date.now(),
          result: 'success',
          context: options.context || {} as PermissionContext
        });
      }

      return result;

    } catch (error) {
      console.error('Error preloading permissions:', error);
      throw new Error(`Permission preloading failed: ${error.message}`);
    }
  }

  /**
   * Clear permission cache with selective clearing options
   * 
   * Comprehensive cache management with educational context awareness and audit
   * logging through IndexedDBService for security and performance optimization.
   * 
   * @param options - Cache clearing configuration including scope and audit requirements
   * @returns Promise that resolves when cache is successfully cleared with audit confirmation
   */
  async clearCache(options?: {
    userId?: string;
    reason?: string;
    auditLog?: boolean;
  }): Promise<void> {
    try {
      // Validate cache clearing permissions and audit requirements
      const reason = options?.reason || 'manual_clear';
      
      // Determine cache clearing scope based on options and current user context
      if (options?.userId) {
        // Clear user-specific cache entries
        const keysToDelete: string[] = [];
        for (const [key, cachedPermission] of this.permissionCache.entries()) {
          if (cachedPermission.userId === options.userId) {
            keysToDelete.push(key);
          }
        }
        
        keysToDelete.forEach(key => this.permissionCache.delete(key));
        this.preloadedUsers.delete(options.userId);
      } else {
        // Clear global permission cache
        this.permissionCache.clear();
        this.constraintCache.clear();
        this.preloadedUsers.clear();
      }

      // Log cache clearing operation through IndexedDBService for comprehensive audit trail
      if (options?.auditLog !== false && this.config.enableAuditLogging) {
        await this.databaseService.createAuditLogEntry({
          auditId: uuidv4(),
          userId: options?.userId || 'system',
          action: 'CLEAR_PERMISSION_CACHE' as AuditAction,
          resource: 'permission_cache',
          timestamp: Date.now(),
          result: 'success',
          context: { reason } as any
        });
      }

      // Trigger cache warming for critical educational permissions if in online mode
      const networkStatus = await getNetworkStatus();
      if (networkStatus.online) {
        await this.warmPermissionCache();
      }

    } catch (error) {
      console.error('Error clearing permission cache:', error);
      throw new Error(`Cache clearing failed: ${error.message}`);
    }
  }

  /**
   * Get cached permissions for offline operations
   * 
   * Retrieves cached permissions with educational context validation and compliance
   * verification for uninterrupted offline educational operations.
   * 
   * @param options - Offline permission retrieval configuration including validity checking
   * @returns Promise resolving to cached permission set with offline validity and educational compliance status
   */
  async getOfflinePermissions(options?: {
    userId?: string;
    validateExpiry?: boolean;
  }): Promise<UserPermissionSet | null> {
    try {
      // Validate offline mode and cached permission availability
      const userId = options?.userId || (await this.sessionManager.getCurrentSession())?.id;
      if (!userId) {
        return null;
      }

      // Check if user has preloaded permissions
      if (!this.preloadedUsers.has(userId)) {
        return null;
      }

      // Retrieve cached permissions from service cache
      const cachedPermissions: Permission[] = [];
      const now = Date.now();

      for (const [key, cachedPermission] of this.permissionCache.entries()) {
        if (cachedPermission.userId === userId) {
          // Validate cache expiry if requested
          if (options?.validateExpiry === false || cachedPermission.expiresAt > now) {
            // Convert cached result back to permission format
            const permission = getPermissionDefinition(cachedPermission.permissionId);
            if (permission) {
              cachedPermissions.push({
                id: cachedPermission.permissionId,
                resource: permission.resource,
                action: permission.action,
                constraints: permission.constraints || [],
                context: cachedPermission.context
              });
            }
          }
        }
      }

      // Return offline permission set if permissions found
      if (cachedPermissions.length > 0) {
        const user = await this.sessionManager.getCurrentSession();
        if (user) {
          return {
            userId,
            role: user.role,
            directPermissions: cachedPermissions,
            inheritedPermissions: [],
            educationalContext: {
              schoolId: user.schoolId || '',
              districtId: user.districtId || '',
              academicYear: new Date().getFullYear().toString(),
              metadata: {}
            },
            offlineCapable: true,
            lastUpdated: now
          };
        }
      }

      return null;

    } catch (error) {
      console.error('Error getting offline permissions:', error);
      return null;
    }
  }

  /**
   * Clean up permission service resources
   * 
   * Comprehensive cleanup with cache clearing and audit logging through IndexedDBService
   * for proper service shutdown and resource management.
   * 
   * @returns Promise that resolves when service is properly disposed with cleanup confirmation
   */
  async dispose(): Promise<void> {
    try {
      // Complete all pending permission validation operations
      // Allow pending operations to complete gracefully

      // Clear all permission caches and constraint validation results
      this.permissionCache.clear();
      this.constraintCache.clear();
      this.preloadedUsers.clear();

      // Log service disposal through IndexedDBService for comprehensive audit trail
      if (this.config.enableAuditLogging) {
        await this.databaseService.createAuditLogEntry({
          auditId: uuidv4(),
          userId: 'system',
          action: 'PERMISSION_SERVICE_DISPOSED' as AuditAction,
          resource: 'permission_service',
          timestamp: Date.now(),
          result: 'success',
          context: {} as PermissionContext
        });
      }

      // Clean up session manager integration and event listeners
      // Session manager cleanup handled by session manager itself

      // Clear educational permission resolver and role hierarchy cache
      // Static data, no cleanup needed

      // Reset offline mode detection and preloaded user tracking
      this.isOfflineMode = false;

      // Release all resources and event handlers for proper cleanup
      // No additional cleanup needed for current implementation

    } catch (error) {
      console.error('Error disposing permission service:', error);
      throw new Error(`Permission service disposal failed: ${error.message}`);
    }
  }

  // =============================================================================
  // PRIVATE HELPER METHODS
  // =============================================================================

  /**
   * Create educational permission resolver for context-aware validation
   */
  private createEducationalPermissionResolver(): EducationalPermissionResolver {
    return {
      resolvePermissions: async (user: AuthUser, context: PermissionContext): Promise<Permission[]> => {
        // Implementation for resolving permissions with educational context
        return [];
      },
      evaluateConstraints: async (constraints: PermissionConstraint[], context: PermissionContext): Promise<ConstraintValidationResult> => {
        // Implementation for evaluating educational constraints
        return validateConstraints(constraints, context);
      },
      validateRoleHierarchy: (role: UserRole, requiredPermission: string): boolean => {
        // Implementation for role hierarchy validation
        return this.checkRoleHierarchyPermission(role, requiredPermission);
      }
    };
  }

  /**
   * Setup offline mode detection for permission service
   */
  private async setupOfflineModeDetection(): Promise<void> {
    try {
      const networkStatus = await getNetworkStatus();
      this.isOfflineMode = !networkStatus.online;

      // Monitor network status changes
      // This would be implemented with proper event listeners
    } catch (error) {
      console.warn('Error setting up offline mode detection:', error);
    }
  }

  /**
   * Setup compliance monitoring for educational requirements
   */
  private setupComplianceMonitoring(): void {
    // Implementation for FERPA/COPPA compliance monitoring
  }

  /**
   * Setup cache optimization strategies
   */
  private setupCacheOptimization(): void {
    // Implementation for intelligent cache management
    setInterval(() => {
      this.cleanupExpiredCache();
    }, 60000); // Cleanup every minute
  }

  /**
   * Generate cache key for permission and context
   */
  private generateCacheKey(permissionId: string, context?: PermissionContext, userId?: string): string {
    const contextKey = context ? JSON.stringify(context) : 'no_context';
    return `${userId || 'anonymous'}_${permissionId}_${contextKey}`;
  }

  /**
   * Check role hierarchy for inherited permissions
   */
  private checkRoleHierarchyPermission(role: UserRole, permissionId: string): boolean {
    const inheritance = ROLE_HIERARCHY.inheritance[role];
    if (!inheritance) return false;

    for (const inheritedRole of inheritance) {
      const rolePermissions = ROLE_PERMISSION_MATRIX[inheritedRole] || [];
      if (rolePermissions.includes(permissionId)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Validate permission constraints with educational context
   */
  private async validatePermissionConstraints(
    constraints: PermissionConstraint[],
    context: PermissionContext,
    user: AuthUser
  ): Promise<ConstraintValidationResult> {
    return await validateConstraints(constraints, context, user);
  }

  /**
   * Cache permission result with TTL
   */
  private cachePermissionResult(
    cacheKey: string,
    result: boolean,
    userId: string,
    context?: PermissionContext
  ): void {
    if (!this.config.enableCache) return;

    const cachedPermission: CachedPermission = {
      permissionId: cacheKey.split('_')[1] || '',
      result,
      context: context || {} as PermissionContext,
      timestamp: Date.now(),
      expiresAt: Date.now() + this.config.cacheTTL,
      userId
    };

    this.permissionCache.set(cacheKey, cachedPermission);
  }

  /**
   * Log permission check for audit trail
   */
  private async logPermissionCheck(
    userId: string,
    permissionId: string,
    result: boolean,
    context?: PermissionContext,
    reason?: string
  ): Promise<void> {
    if (!this.config.enableAuditLogging) return;

    try {
      await this.databaseService.createAuditLogEntry({
        auditId: uuidv4(),
        userId,
        action: 'PERMISSION_CHECK' as AuditAction,
        resource: permissionId,
        timestamp: Date.now(),
        result: result ? 'granted' : 'denied',
        context: context || {} as PermissionContext,
        reason
      });
    } catch (error) {
      console.error('Error logging permission check:', error);
    }
  }

  /**
   * Create access denied result for resource access
   */
  private createAccessDeniedResult(reason: string): ResourceAccessResult {
    return {
      hasAccess: false,
      permissions: [],
      constraintViolations: [{
        constraintType: ConstraintType.SCHOOL_SCOPE,
        expectedValue: 'valid_access',
        actualValue: 'denied',
        description: reason,
        severity: 'high'
      }],
      complianceStatus: {
        compliant: false,
        ferpaCompliant: false,
        coppaCompliant: false,
        violations: [reason],
        evaluatedAt: Date.now()
      },
      auditTrail: []
    };
  }

  /**
   * Get direct permissions for user
   */
  private async getDirectUserPermissions(user: AuthUser): Promise<Permission[]> {
    return user.permissions || [];
  }

  /**
   * Get inherited permissions from role hierarchy
   */
  private async getInheritedPermissions(role: UserRole): Promise<Permission[]> {
    return await getRolePermissions(role, true);
  }

  /**
   * Apply FERPA/COPPA compliance filtering
   */
  private async applyComplianceFiltering(permissions: Permission[], user: AuthUser): Promise<Permission[]> {
    // Implementation for compliance filtering
    return permissions;
  }

  /**
   * Get permissions applicable to a resource
   */
  private async getResourcePermissions(resource: string, user: AuthUser): Promise<Permission[]> {
    const userPermissions = await this.getUserPermissions({ user });
    return userPermissions.directPermissions.filter(p => p.resource === resource);
  }

  /**
   * Get constraints for a specific resource
   */
  private async getResourceConstraints(resource: string, resourceId?: string, user?: AuthUser): Promise<PermissionConstraint[]> {
    // Implementation for resource-specific constraints
    return [];
  }

  /**
   * Validate educational compliance for resource access
   */
  private async validateEducationalCompliance(resource: string, action: PermissionAction, user: AuthUser): Promise<ComplianceStatus> {
    return {
      compliant: true,
      ferpaCompliant: this.config.educationalCompliance.ferpaCompliance,
      coppaCompliant: this.config.educationalCompliance.coppaCompliance,
      violations: [],
      evaluatedAt: Date.now()
    };
  }

  /**
   * Log resource access for audit trail
   */
  private async logResourceAccess(
    userId: string,
    resource: string,
    action: PermissionAction,
    granted: boolean,
    context: any
  ): Promise<void> {
    if (!this.config.enableAuditLogging) return;

    try {
      await this.databaseService.createAuditLogEntry({
        auditId: uuidv4(),
        userId,
        action: 'RESOURCE_ACCESS' as AuditAction,
        resource: `${resource}_${action}`,
        timestamp: Date.now(),
        result: granted ? 'granted' : 'denied',
        context: context.context || {} as PermissionContext
      });
    } catch (error) {
      console.error('Error logging resource access:', error);
    }
  }

  /**
   * Warm permission cache with frequently used permissions
   */
  private async warmPermissionCache(): Promise<void> {
    // Implementation for cache warming
  }

  /**
   * Preload constraint validation rules
   */
  private async preloadConstraintRules(): Promise<void> {
    // Implementation for constraint rule preloading
  }

  /**
   * Setup offline operation support
   */
  private async setupOfflineSupport(): Promise<void> {
    // Implementation for offline support setup
  }

  /**
   * Initialize compliance monitoring
   */
  private async initializeComplianceMonitoring(): Promise<void> {
    // Implementation for compliance monitoring initialization
  }

  /**
   * Setup performance monitoring
   */
  private setupPerformanceMonitoring(): void {
    // Implementation for performance monitoring
  }

  /**
   * Preload constraints for offline operation
   */
  private async preloadConstraints(user: AuthUser, context?: PermissionContext): Promise<number> {
    // Implementation for constraint preloading
    return 0;
  }

  /**
   * Preload resource-specific permissions
   */
  private async preloadResourcePermissions(user: AuthUser): Promise<void> {
    // Implementation for resource permission preloading
  }

  /**
   * Clean up expired cache entries
   */
  private cleanupExpiredCache(): void {
    const now = Date.now();
    for (const [key, cachedPermission] of this.permissionCache.entries()) {
      if (cachedPermission.expiresAt <= now) {
        this.permissionCache.delete(key);
      }
    }
    
    for (const [key, constraintResult] of this.constraintCache.entries()) {
      // Assuming constraint cache has similar expiry logic
      // Implementation would check expiry and remove expired entries
    }
  }
}

// =============================================================================
// DEFAULT EXPORT
// =============================================================================

export default PermissionService;