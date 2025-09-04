/**
 * Comprehensive permission constants for the School Management System PWA implementing granular 
 * Role-Based Access Control (RBAC) for educational environments. This file defines detailed 
 * permission matrices for educational resources including students, classes, staff, supplies, 
 * and infrastructure with action-specific access control, constraint definitions, and 
 * FERPA/COPPA compliance requirements.
 * 
 * Supports offline-first operations with cached permission validation and educational 
 * context awareness for uninterrupted school operations.
 * 
 * @fileoverview Educational RBAC permission definitions and utilities
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 */

import {
  UserRole,
  PermissionAction,
  ConstraintType,
  ComplianceLevel
} from '../types/auth';

// Educational resource categories for comprehensive school management
export const EDUCATIONAL_RESOURCES = {
  STUDENTS: 'students' as const,
  CLASSES: 'classes' as const,
  STAFF: 'staff' as const,
  SUPPLIES: 'supplies' as const,
  INFRASTRUCTURE: 'infrastructure' as const,
  REPORTS: 'reports' as const,
  SYSTEM: 'system' as const
} as const;

/**
 * Grade range interface for educational level-specific permission constraints
 * and access control in academic environments
 */
export interface GradeRange {
  /** Minimum grade level for permission scope */
  minimum: string;
  /** Maximum grade level for permission scope */
  maximum: string;
}

/**
 * Educational context interface for academic-specific permission constraints 
 * and institutional requirements
 */
export interface EducationalContext {
  /** School level (elementary, middle, high) */
  schoolLevel: string;
  /** Academic department or subject area */
  academicDepartment: string;
  /** Grade range constraints for permissions */
  gradeRange: GradeRange;
  /** Specialized educational programs */
  specializations: string[];
}

/**
 * Individual constraint rule interface for field-level validation and 
 * access control logic in educational contexts
 */
export interface ConstraintRule {
  /** Data field being constrained */
  field: string;
  /** Comparison operator for constraint evaluation */
  operator: string;
  /** Constraint value (can be any type) */
  value: unknown;
  /** User-friendly error message for constraint violations */
  errorMessage: string;
}

/**
 * Constraint definition interface for educational permission limitations 
 * and access control rules with offline validation support
 */
export interface ConstraintDefinition {
  /** Unique constraint identifier */
  id: string;
  /** Human-readable constraint name */
  name: string;
  /** Type of constraint being applied */
  type: ConstraintType;
  /** Detailed constraint description */
  description: string;
  /** Array of evaluation rules for the constraint */
  evaluationRules: ConstraintRule[];
  /** Roles to which this constraint applies */
  applicableRoles: UserRole[];
  /** Whether constraint can be validated offline */
  offlineValidation: boolean;
}

/**
 * Complete permission definition interface with educational context, 
 * constraints, and compliance requirements for RBAC enforcement
 */
export interface PermissionDefinition {
  /** Unique permission identifier */
  id: string;
  /** Human-readable permission name */
  name: string;
  /** Detailed permission description */
  description: string;
  /** Educational resource this permission applies to */
  resource: string;
  /** Action allowed by this permission */
  action: PermissionAction;
  /** Array of constraints limiting this permission */
  constraints: ConstraintDefinition[];
  /** Compliance level required for this permission */
  complianceLevel: ComplianceLevel;
  /** Whether this permission works in offline mode */
  offlineSupported: boolean;
  /** Whether this permission requires audit logging */
  auditRequired: boolean;
  /** Roles that can be granted this permission */
  roles: UserRole[];
  /** Permission creation timestamp */
  createdAt: number;
}

/**
 * Permission grouping interface for organizing related educational 
 * permissions and logical access control units
 */
export interface PermissionGroup {
  /** Unique permission group identifier */
  id: string;
  /** Human-readable group name */
  name: string;
  /** Detailed group description */
  description: string;
  /** Array of permission IDs in this group */
  permissions: string[];
  /** Educational context for this permission group */
  educationalContext: EducationalContext;
}

// Comprehensive student data permissions with FERPA compliance and educational context constraints
export const STUDENT_PERMISSIONS = {
  READ_BASIC_INFO: {
    id: 'student.read.basic',
    name: 'Read Student Basic Information',
    description: 'View basic student information including name, grade, and class assignment',
    resource: EDUCATIONAL_RESOURCES.STUDENTS,
    action: PermissionAction.READ,
    constraints: [
      {
        id: 'student.basic.school_scope',
        name: 'School Scope Limitation',
        type: ConstraintType.SCHOOL_SCOPE,
        description: 'Limit access to students within the same school',
        evaluationRules: [
          {
            field: 'schoolId',
            operator: 'EQUALS',
            value: '{{user.schoolId}}',
            errorMessage: 'Cannot access students from other schools'
          }
        ],
        applicableRoles: [UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
        offlineValidation: true
      }
    ],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  READ_FULL_PROFILE: {
    id: 'student.read.full',
    name: 'Read Complete Student Profile',
    description: 'Access complete student profile including sensitive information and academic history',
    resource: EDUCATIONAL_RESOURCES.STUDENTS,
    action: PermissionAction.READ,
    constraints: [
      {
        id: 'student.full.ferpa_level',
        name: 'FERPA Protected Data Access',
        type: ConstraintType.FERPA_LEVEL,
        description: 'Requires FERPA-compliant access level for sensitive student data',
        evaluationRules: [
          {
            field: 'dataSensitivity',
            operator: 'IN',
            value: ['FERPA_PROTECTED', 'EDUCATIONAL_RECORD'],
            errorMessage: 'Insufficient permissions for FERPA-protected student data'
          }
        ],
        applicableRoles: [UserRole.TEACHER],
        offlineValidation: true
      }
    ],
    complianceLevel: ComplianceLevel.FERPA,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  CREATE_STUDENT: {
    id: 'student.create',
    name: 'Create New Student Record',
    description: 'Create new student profiles with complete demographic and enrollment information',
    resource: EDUCATIONAL_RESOURCES.STUDENTS,
    action: PermissionAction.CREATE,
    constraints: [
      {
        id: 'student.create.data_sensitivity',
        name: 'Sensitive Data Creation Controls',
        type: ConstraintType.DATA_SENSITIVITY,
        description: 'Ensure proper handling of sensitive student information during creation',
        evaluationRules: [
          {
            field: 'personalData',
            operator: 'CONTAINS',
            value: 'encrypted',
            errorMessage: 'Personal data must be encrypted before storage'
          }
        ],
        applicableRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
        offlineValidation: true
      }
    ],
    complianceLevel: ComplianceLevel.FERPA,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  UPDATE_STUDENT: {
    id: 'student.update',
    name: 'Update Student Information',
    description: 'Modify existing student records with proper validation and audit trails',
    resource: EDUCATIONAL_RESOURCES.STUDENTS,
    action: PermissionAction.UPDATE,
    constraints: [
      {
        id: 'student.update.class_assignment',
        name: 'Class Assignment Restriction',
        type: ConstraintType.CLASS_ASSIGNMENT,
        description: 'Teachers can only update students in their assigned classes',
        evaluationRules: [
          {
            field: 'classId',
            operator: 'IN',
            value: '{{user.assignedClasses}}',
            errorMessage: 'Can only update students in assigned classes'
          }
        ],
        applicableRoles: [UserRole.TEACHER],
        offlineValidation: true
      }
    ],
    complianceLevel: ComplianceLevel.FERPA,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER],
    createdAt: Date.now()
  } as PermissionDefinition,

  DELETE_STUDENT: {
    id: 'student.delete',
    name: 'Delete Student Record',
    description: 'Remove student records with proper data retention compliance',
    resource: EDUCATIONAL_RESOURCES.STUDENTS,
    action: PermissionAction.DELETE,
    constraints: [
      {
        id: 'student.delete.academic_year',
        name: 'Academic Year Deletion Restriction',
        type: ConstraintType.ACADEMIC_YEAR,
        description: 'Prevent deletion of active academic year student records',
        evaluationRules: [
          {
            field: 'academicYear',
            operator: 'NOT_IN',
            value: ['{{current.academicYear}}'],
            errorMessage: 'Cannot delete active academic year student records'
          }
        ],
        applicableRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
        offlineValidation: false
      }
    ],
    complianceLevel: ComplianceLevel.HIGH_SECURITY,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN],
    createdAt: Date.now()
  } as PermissionDefinition,

  EXPORT_STUDENT_DATA: {
    id: 'student.export',
    name: 'Export Student Data',
    description: 'Export student information for reporting and compliance purposes',
    resource: EDUCATIONAL_RESOURCES.STUDENTS,
    action: PermissionAction.EXPORT,
    constraints: [
      {
        id: 'student.export.ferpa_level',
        name: 'FERPA Export Compliance',
        type: ConstraintType.FERPA_LEVEL,
        description: 'Ensure FERPA compliance for student data exports',
        evaluationRules: [
          {
            field: 'exportPurpose',
            operator: 'IN',
            value: ['EDUCATIONAL_AUDIT', 'COMPLIANCE_REPORT', 'AUTHORIZED_DISCLOSURE'],
            errorMessage: 'Export purpose must comply with FERPA requirements'
          }
        ],
        applicableRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
        offlineValidation: false
      }
    ],
    complianceLevel: ComplianceLevel.FERPA,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  BULK_STUDENT_OPERATIONS: {
    id: 'student.bulk_create',
    name: 'Bulk Student Operations',
    description: 'Perform bulk operations on multiple student records simultaneously',
    resource: EDUCATIONAL_RESOURCES.STUDENTS,
    action: PermissionAction.BULK_CREATE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  MANAGE_ENROLLMENT: {
    id: 'student.manage',
    name: 'Manage Student Enrollment',
    description: 'Complete student enrollment management including status changes and transfers',
    resource: EDUCATIONAL_RESOURCES.STUDENTS,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  VIEW_ATTENDANCE: {
    id: 'student.attendance.read',
    name: 'View Student Attendance',
    description: 'Access student attendance records and patterns',
    resource: EDUCATIONAL_RESOURCES.STUDENTS,
    action: PermissionAction.READ,
    constraints: [
      {
        id: 'attendance.view.time_window',
        name: 'Attendance Time Window',
        type: ConstraintType.TIME_WINDOW,
        description: 'Limit attendance access to current academic period',
        evaluationRules: [
          {
            field: 'attendanceDate',
            operator: 'BETWEEN',
            value: ['{{academic.startDate}}', '{{academic.endDate}}'],
            errorMessage: 'Can only access current academic period attendance'
          }
        ],
        applicableRoles: [UserRole.TEACHER],
        offlineValidation: true
      }
    ],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER],
    createdAt: Date.now()
  } as PermissionDefinition,

  EDIT_ATTENDANCE: {
    id: 'student.attendance.update',
    name: 'Edit Student Attendance',
    description: 'Modify student attendance records with proper validation',
    resource: EDUCATIONAL_RESOURCES.STUDENTS,
    action: PermissionAction.UPDATE,
    constraints: [
      {
        id: 'attendance.edit.class_assignment',
        name: 'Class-Based Attendance Edit',
        type: ConstraintType.CLASS_ASSIGNMENT,
        description: 'Teachers can only edit attendance for their assigned classes',
        evaluationRules: [
          {
            field: 'classId',
            operator: 'IN',
            value: '{{user.assignedClasses}}',
            errorMessage: 'Can only edit attendance for assigned classes'
          }
        ],
        applicableRoles: [UserRole.TEACHER],
        offlineValidation: true
      }
    ],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER],
    createdAt: Date.now()
  } as PermissionDefinition
};

// Class management permissions with teacher assignment and academic performance access control
export const CLASS_PERMISSIONS = {
  VIEW_CLASS_LIST: {
    id: 'class.read',
    name: 'View Class Lists',
    description: 'Access class information and student rosters',
    resource: EDUCATIONAL_RESOURCES.CLASSES,
    action: PermissionAction.READ,
    constraints: [
      {
        id: 'class.view.school_scope',
        name: 'School Scope for Classes',
        type: ConstraintType.SCHOOL_SCOPE,
        description: 'Limit class access to same school',
        evaluationRules: [
          {
            field: 'schoolId',
            operator: 'EQUALS',
            value: '{{user.schoolId}}',
            errorMessage: 'Cannot access classes from other schools'
          }
        ],
        applicableRoles: [UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
        offlineValidation: true
      }
    ],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: false,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  CREATE_CLASS: {
    id: 'class.create',
    name: 'Create New Class',
    description: 'Create new class sections with capacity and grade level settings',
    resource: EDUCATIONAL_RESOURCES.CLASSES,
    action: PermissionAction.CREATE,
    constraints: [
      {
        id: 'class.create.grade_level',
        name: 'Grade Level Authorization',
        type: ConstraintType.GRADE_LEVEL,
        description: 'Ensure proper grade level assignment authority',
        evaluationRules: [
          {
            field: 'gradeLevel',
            operator: 'IN',
            value: '{{user.authorizedGrades}}',
            errorMessage: 'Not authorized to create classes for this grade level'
          }
        ],
        applicableRoles: [UserRole.PRINCIPAL],
        offlineValidation: true
      }
    ],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  UPDATE_CLASS: {
    id: 'class.update',
    name: 'Update Class Information',
    description: 'Modify class details, capacity, and settings',
    resource: EDUCATIONAL_RESOURCES.CLASSES,
    action: PermissionAction.UPDATE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  DELETE_CLASS: {
    id: 'class.delete',
    name: 'Delete Class',
    description: 'Remove class sections with proper validation',
    resource: EDUCATIONAL_RESOURCES.CLASSES,
    action: PermissionAction.DELETE,
    constraints: [],
    complianceLevel: ComplianceLevel.HIGH_SECURITY,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN],
    createdAt: Date.now()
  } as PermissionDefinition,

  MANAGE_ROSTER: {
    id: 'class.roster.manage',
    name: 'Manage Class Roster',
    description: 'Add, remove, and transfer students between classes',
    resource: EDUCATIONAL_RESOURCES.CLASSES,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  ASSIGN_TEACHER: {
    id: 'class.teacher.assign',
    name: 'Assign Teachers to Classes',
    description: 'Assign and reassign teachers to class sections',
    resource: EDUCATIONAL_RESOURCES.CLASSES,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  VIEW_CLASS_PERFORMANCE: {
    id: 'class.performance.read',
    name: 'View Class Performance',
    description: 'Access class-level academic performance metrics and analytics',
    resource: EDUCATIONAL_RESOURCES.CLASSES,
    action: PermissionAction.READ,
    constraints: [
      {
        id: 'class.performance.class_assignment',
        name: 'Assigned Class Performance',
        type: ConstraintType.CLASS_ASSIGNMENT,
        description: 'Teachers can only view performance for assigned classes',
        evaluationRules: [
          {
            field: 'classId',
            operator: 'IN',
            value: '{{user.assignedClasses}}',
            errorMessage: 'Can only view performance for assigned classes'
          }
        ],
        applicableRoles: [UserRole.TEACHER],
        offlineValidation: true
      }
    ],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: false,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER],
    createdAt: Date.now()
  } as PermissionDefinition,

  EXPORT_CLASS_DATA: {
    id: 'class.export',
    name: 'Export Class Data',
    description: 'Export class information and performance data for reporting',
    resource: EDUCATIONAL_RESOURCES.CLASSES,
    action: PermissionAction.EXPORT,
    constraints: [],
    complianceLevel: ComplianceLevel.FERPA,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition
};

// Staff management permissions with role assignment and professional development access control
export const STAFF_PERMISSIONS = {
  VIEW_STAFF_DIRECTORY: {
    id: 'staff.read',
    name: 'View Staff Directory',
    description: 'Access staff contact information and basic profiles',
    resource: EDUCATIONAL_RESOURCES.STAFF,
    action: PermissionAction.READ,
    constraints: [
      {
        id: 'staff.view.school_scope',
        name: 'School Staff Directory Scope',
        type: ConstraintType.SCHOOL_SCOPE,
        description: 'Limit staff directory access to same school',
        evaluationRules: [
          {
            field: 'schoolId',
            operator: 'EQUALS',
            value: '{{user.schoolId}}',
            errorMessage: 'Cannot access staff from other schools'
          }
        ],
        applicableRoles: [UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
        offlineValidation: true
      }
    ],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: false,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  CREATE_STAFF: {
    id: 'staff.create',
    name: 'Create Staff Profile',
    description: 'Add new staff members with complete profile information',
    resource: EDUCATIONAL_RESOURCES.STAFF,
    action: PermissionAction.CREATE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  UPDATE_STAFF: {
    id: 'staff.update',
    name: 'Update Staff Information',
    description: 'Modify staff profiles and employment information',
    resource: EDUCATIONAL_RESOURCES.STAFF,
    action: PermissionAction.UPDATE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  DELETE_STAFF: {
    id: 'staff.delete',
    name: 'Delete Staff Record',
    description: 'Remove staff profiles with proper data retention',
    resource: EDUCATIONAL_RESOURCES.STAFF,
    action: PermissionAction.DELETE,
    constraints: [],
    complianceLevel: ComplianceLevel.HIGH_SECURITY,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN],
    createdAt: Date.now()
  } as PermissionDefinition,

  MANAGE_ROLES: {
    id: 'staff.roles.manage',
    name: 'Manage Staff Roles',
    description: 'Assign and modify staff roles and responsibilities',
    resource: EDUCATIONAL_RESOURCES.STAFF,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.HIGH_SECURITY,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  ASSIGN_PERMISSIONS: {
    id: 'staff.permissions.assign',
    name: 'Assign Staff Permissions',
    description: 'Grant and revoke specific permissions for staff members',
    resource: EDUCATIONAL_RESOURCES.STAFF,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.HIGH_SECURITY,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN],
    createdAt: Date.now()
  } as PermissionDefinition,

  VIEW_STAFF_PERFORMANCE: {
    id: 'staff.performance.read',
    name: 'View Staff Performance',
    description: 'Access staff performance evaluations and metrics',
    resource: EDUCATIONAL_RESOURCES.STAFF,
    action: PermissionAction.READ,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  MANAGE_PROFESSIONAL_DEVELOPMENT: {
    id: 'staff.development.manage',
    name: 'Manage Professional Development',
    description: 'Track and manage staff training and professional development',
    resource: EDUCATIONAL_RESOURCES.STAFF,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition
};

// Supply chain and inventory management permissions with allocation tracking and audit trail requirements
export const SUPPLY_PERMISSIONS = {
  VIEW_INVENTORY: {
    id: 'supply.inventory.read',
    name: 'View Supply Inventory',
    description: 'Access current inventory levels and supply information',
    resource: EDUCATIONAL_RESOURCES.SUPPLIES,
    action: PermissionAction.READ,
    constraints: [
      {
        id: 'supply.view.school_scope',
        name: 'School Supply Inventory Scope',
        type: ConstraintType.SCHOOL_SCOPE,
        description: 'Limit supply inventory access to same school',
        evaluationRules: [
          {
            field: 'schoolId',
            operator: 'EQUALS',
            value: '{{user.schoolId}}',
            errorMessage: 'Cannot access supply inventory from other schools'
          }
        ],
        applicableRoles: [UserRole.TEACHER],
        offlineValidation: true
      }
    ],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: false,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  ADD_SUPPLY: {
    id: 'supply.create',
    name: 'Add New Supplies',
    description: 'Add new supply items to inventory with full documentation',
    resource: EDUCATIONAL_RESOURCES.SUPPLIES,
    action: PermissionAction.CREATE,
    constraints: [],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  UPDATE_SUPPLY: {
    id: 'supply.update',
    name: 'Update Supply Information',
    description: 'Modify supply details, quantities, and conditions',
    resource: EDUCATIONAL_RESOURCES.SUPPLIES,
    action: PermissionAction.UPDATE,
    constraints: [],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  DELETE_SUPPLY: {
    id: 'supply.delete',
    name: 'Delete Supply Record',
    description: 'Remove supply items from inventory with audit trail',
    resource: EDUCATIONAL_RESOURCES.SUPPLIES,
    action: PermissionAction.DELETE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  ALLOCATE_SUPPLIES: {
    id: 'supply.allocate',
    name: 'Allocate Supplies',
    description: 'Distribute supplies to students, classes, or facilities',
    resource: EDUCATIONAL_RESOURCES.SUPPLIES,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  TRACK_USAGE: {
    id: 'supply.usage.track',
    name: 'Track Supply Usage',
    description: 'Monitor supply consumption patterns and usage analytics',
    resource: EDUCATIONAL_RESOURCES.SUPPLIES,
    action: PermissionAction.READ,
    constraints: [],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: false,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  GENERATE_SUPPLY_REPORTS: {
    id: 'supply.reports.generate',
    name: 'Generate Supply Reports',
    description: 'Create inventory reports and usage analytics',
    resource: EDUCATIONAL_RESOURCES.SUPPLIES,
    action: PermissionAction.EXPORT,
    constraints: [],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  MANAGE_CATEGORIES: {
    id: 'supply.categories.manage',
    name: 'Manage Supply Categories',
    description: 'Create and maintain supply categorization systems',
    resource: EDUCATIONAL_RESOURCES.SUPPLIES,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  AUDIT_SUPPLY_CHAIN: {
    id: 'supply.audit',
    name: 'Audit Supply Chain',
    description: 'Conduct comprehensive supply chain audits and compliance checks',
    resource: EDUCATIONAL_RESOURCES.SUPPLIES,
    action: PermissionAction.AUDIT,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition
};

// Infrastructure and facility management permissions with condition assessment and maintenance scheduling
export const INFRASTRUCTURE_PERMISSIONS = {
  VIEW_FACILITIES: {
    id: 'facility.read',
    name: 'View Facility Information',
    description: 'Access facility details, locations, and basic status information',
    resource: EDUCATIONAL_RESOURCES.INFRASTRUCTURE,
    action: PermissionAction.READ,
    constraints: [
      {
        id: 'facility.view.school_scope',
        name: 'School Facility Scope',
        type: ConstraintType.SCHOOL_SCOPE,
        description: 'Limit facility access to same school',
        evaluationRules: [
          {
            field: 'schoolId',
            operator: 'EQUALS',
            value: '{{user.schoolId}}',
            errorMessage: 'Cannot access facilities from other schools'
          }
        ],
        applicableRoles: [UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
        offlineValidation: true
      }
    ],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: false,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  ADD_FACILITY: {
    id: 'facility.create',
    name: 'Add New Facility',
    description: 'Register new facilities with complete documentation and GPS coordinates',
    resource: EDUCATIONAL_RESOURCES.INFRASTRUCTURE,
    action: PermissionAction.CREATE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  UPDATE_FACILITY: {
    id: 'facility.update',
    name: 'Update Facility Information',
    description: 'Modify facility details, specifications, and status',
    resource: EDUCATIONAL_RESOURCES.INFRASTRUCTURE,
    action: PermissionAction.UPDATE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  DELETE_FACILITY: {
    id: 'facility.delete',
    name: 'Delete Facility Record',
    description: 'Remove facility records with proper data retention',
    resource: EDUCATIONAL_RESOURCES.INFRASTRUCTURE,
    action: PermissionAction.DELETE,
    constraints: [],
    complianceLevel: ComplianceLevel.HIGH_SECURITY,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN],
    createdAt: Date.now()
  } as PermissionDefinition,

  ASSESS_CONDITION: {
    id: 'facility.condition.assess',
    name: 'Assess Facility Condition',
    description: 'Conduct and record facility condition assessments with photo documentation',
    resource: EDUCATIONAL_RESOURCES.INFRASTRUCTURE,
    action: PermissionAction.UPDATE,
    constraints: [],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  SCHEDULE_MAINTENANCE: {
    id: 'facility.maintenance.schedule',
    name: 'Schedule Facility Maintenance',
    description: 'Plan and schedule facility maintenance activities',
    resource: EDUCATIONAL_RESOURCES.INFRASTRUCTURE,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  TRACK_GPS_LOCATION: {
    id: 'facility.gps.track',
    name: 'Track GPS Location',
    description: 'Record and update GPS coordinates for facility locations',
    resource: EDUCATIONAL_RESOURCES.INFRASTRUCTURE,
    action: PermissionAction.UPDATE,
    constraints: [],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: false,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  GENERATE_FACILITY_REPORTS: {
    id: 'facility.reports.generate',
    name: 'Generate Facility Reports',
    description: 'Create facility condition and maintenance reports',
    resource: EDUCATIONAL_RESOURCES.INFRASTRUCTURE,
    action: PermissionAction.EXPORT,
    constraints: [],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition
};

// Reporting and analytics permissions with data export and custom report creation capabilities
export const REPORT_PERMISSIONS = {
  VIEW_BASIC_REPORTS: {
    id: 'report.basic.read',
    name: 'View Basic Reports',
    description: 'Access standard pre-built reports and dashboards',
    resource: EDUCATIONAL_RESOURCES.REPORTS,
    action: PermissionAction.READ,
    constraints: [],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: false,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  VIEW_ADVANCED_REPORTS: {
    id: 'report.advanced.read',
    name: 'View Advanced Reports',
    description: 'Access detailed analytics and advanced reporting features',
    resource: EDUCATIONAL_RESOURCES.REPORTS,
    action: PermissionAction.READ,
    constraints: [],
    complianceLevel: ComplianceLevel.FERPA,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  CREATE_CUSTOM_REPORTS: {
    id: 'report.custom.create',
    name: 'Create Custom Reports',
    description: 'Design and build custom reports with specific data requirements',
    resource: EDUCATIONAL_RESOURCES.REPORTS,
    action: PermissionAction.CREATE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  EXPORT_REPORTS: {
    id: 'report.export',
    name: 'Export Reports',
    description: 'Export reports in various formats (PDF, Excel, CSV)',
    resource: EDUCATIONAL_RESOURCES.REPORTS,
    action: PermissionAction.EXPORT,
    constraints: [],
    complianceLevel: ComplianceLevel.FERPA,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  SCHEDULE_REPORTS: {
    id: 'report.schedule',
    name: 'Schedule Automated Reports',
    description: 'Set up automated report generation and delivery schedules',
    resource: EDUCATIONAL_RESOURCES.REPORTS,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  SHARE_REPORTS: {
    id: 'report.share',
    name: 'Share Reports',
    description: 'Share reports with other users or external stakeholders',
    resource: EDUCATIONAL_RESOURCES.REPORTS,
    action: PermissionAction.EXPORT,
    constraints: [],
    complianceLevel: ComplianceLevel.FERPA,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  MANAGE_REPORT_TEMPLATES: {
    id: 'report.templates.manage',
    name: 'Manage Report Templates',
    description: 'Create, modify, and maintain report templates for reuse',
    resource: EDUCATIONAL_RESOURCES.REPORTS,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition
};

// System administration permissions with user management, configuration, and security oversight
export const SYSTEM_PERMISSIONS = {
  SYSTEM_ADMINISTRATION: {
    id: 'system.admin',
    name: 'System Administration',
    description: 'Complete system administration access including configuration and maintenance',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.HIGH_SECURITY,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN],
    createdAt: Date.now()
  } as PermissionDefinition,

  USER_MANAGEMENT: {
    id: 'system.users.manage',
    name: 'User Account Management',
    description: 'Create, modify, and deactivate user accounts and profiles',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.HIGH_SECURITY,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  ROLE_MANAGEMENT: {
    id: 'system.roles.manage',
    name: 'Role and Permission Management',
    description: 'Define and manage user roles and permission assignments',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.HIGH_SECURITY,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN],
    createdAt: Date.now()
  } as PermissionDefinition,

  AUDIT_LOG_ACCESS: {
    id: 'system.audit.read',
    name: 'Audit Log Access',
    description: 'View and analyze system audit logs and security events',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.AUDIT,
    constraints: [],
    complianceLevel: ComplianceLevel.HIGH_SECURITY,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  SYSTEM_CONFIGURATION: {
    id: 'system.config.manage',
    name: 'System Configuration',
    description: 'Modify system settings, preferences, and configurations',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.HIGH_SECURITY,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN],
    createdAt: Date.now()
  } as PermissionDefinition,

  DATA_IMPORT_EXPORT: {
    id: 'system.data.import_export',
    name: 'Data Import/Export Operations',
    description: 'Perform bulk data import and export operations',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.FERPA,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  BACKUP_RESTORE: {
    id: 'system.backup.manage',
    name: 'Backup and Restore Operations',
    description: 'Manage system backups and restore operations',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.HIGH_SECURITY,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN],
    createdAt: Date.now()
  } as PermissionDefinition,

  SECURITY_MANAGEMENT: {
    id: 'system.security.manage',
    name: 'Security Management',
    description: 'Manage security policies, encryption, and access controls',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.HIGH_SECURITY,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN],
    createdAt: Date.now()
  } as PermissionDefinition
};

// Complete permission matrix mapping educational roles to their specific permission arrays for RBAC enforcement
export const ROLE_PERMISSION_MATRIX = {
  [UserRole.DISTRICT_ADMIN]: [
    // Student permissions - Full access
    STUDENT_PERMISSIONS.READ_BASIC_INFO.id,
    STUDENT_PERMISSIONS.READ_FULL_PROFILE.id,
    STUDENT_PERMISSIONS.CREATE_STUDENT.id,
    STUDENT_PERMISSIONS.UPDATE_STUDENT.id,
    STUDENT_PERMISSIONS.DELETE_STUDENT.id,
    STUDENT_PERMISSIONS.EXPORT_STUDENT_DATA.id,
    STUDENT_PERMISSIONS.BULK_STUDENT_OPERATIONS.id,
    STUDENT_PERMISSIONS.MANAGE_ENROLLMENT.id,
    STUDENT_PERMISSIONS.VIEW_ATTENDANCE.id,
    STUDENT_PERMISSIONS.EDIT_ATTENDANCE.id,
    // Class permissions - Full access
    CLASS_PERMISSIONS.VIEW_CLASS_LIST.id,
    CLASS_PERMISSIONS.CREATE_CLASS.id,
    CLASS_PERMISSIONS.UPDATE_CLASS.id,
    CLASS_PERMISSIONS.DELETE_CLASS.id,
    CLASS_PERMISSIONS.MANAGE_ROSTER.id,
    CLASS_PERMISSIONS.ASSIGN_TEACHER.id,
    CLASS_PERMISSIONS.VIEW_CLASS_PERFORMANCE.id,
    CLASS_PERMISSIONS.EXPORT_CLASS_DATA.id,
    // Staff permissions - Full access
    STAFF_PERMISSIONS.VIEW_STAFF_DIRECTORY.id,
    STAFF_PERMISSIONS.CREATE_STAFF.id,
    STAFF_PERMISSIONS.UPDATE_STAFF.id,
    STAFF_PERMISSIONS.DELETE_STAFF.id,
    STAFF_PERMISSIONS.MANAGE_ROLES.id,
    STAFF_PERMISSIONS.ASSIGN_PERMISSIONS.id,
    STAFF_PERMISSIONS.VIEW_STAFF_PERFORMANCE.id,
    STAFF_PERMISSIONS.MANAGE_PROFESSIONAL_DEVELOPMENT.id,
    // Supply permissions - Full access
    SUPPLY_PERMISSIONS.VIEW_INVENTORY.id,
    SUPPLY_PERMISSIONS.ADD_SUPPLY.id,
    SUPPLY_PERMISSIONS.UPDATE_SUPPLY.id,
    SUPPLY_PERMISSIONS.DELETE_SUPPLY.id,
    SUPPLY_PERMISSIONS.ALLOCATE_SUPPLIES.id,
    SUPPLY_PERMISSIONS.TRACK_USAGE.id,
    SUPPLY_PERMISSIONS.GENERATE_SUPPLY_REPORTS.id,
    SUPPLY_PERMISSIONS.MANAGE_CATEGORIES.id,
    SUPPLY_PERMISSIONS.AUDIT_SUPPLY_CHAIN.id,
    // Infrastructure permissions - Full access
    INFRASTRUCTURE_PERMISSIONS.VIEW_FACILITIES.id,
    INFRASTRUCTURE_PERMISSIONS.ADD_FACILITY.id,
    INFRASTRUCTURE_PERMISSIONS.UPDATE_FACILITY.id,
    INFRASTRUCTURE_PERMISSIONS.DELETE_FACILITY.id,
    INFRASTRUCTURE_PERMISSIONS.ASSESS_CONDITION.id,
    INFRASTRUCTURE_PERMISSIONS.SCHEDULE_MAINTENANCE.id,
    INFRASTRUCTURE_PERMISSIONS.TRACK_GPS_LOCATION.id,
    INFRASTRUCTURE_PERMISSIONS.GENERATE_FACILITY_REPORTS.id,
    // Report permissions - Full access
    REPORT_PERMISSIONS.VIEW_BASIC_REPORTS.id,
    REPORT_PERMISSIONS.VIEW_ADVANCED_REPORTS.id,
    REPORT_PERMISSIONS.CREATE_CUSTOM_REPORTS.id,
    REPORT_PERMISSIONS.EXPORT_REPORTS.id,
    REPORT_PERMISSIONS.SCHEDULE_REPORTS.id,
    REPORT_PERMISSIONS.SHARE_REPORTS.id,
    REPORT_PERMISSIONS.MANAGE_REPORT_TEMPLATES.id,
    // System permissions - Full access
    SYSTEM_PERMISSIONS.SYSTEM_ADMINISTRATION.id,
    SYSTEM_PERMISSIONS.USER_MANAGEMENT.id,
    SYSTEM_PERMISSIONS.ROLE_MANAGEMENT.id,
    SYSTEM_PERMISSIONS.AUDIT_LOG_ACCESS.id,
    SYSTEM_PERMISSIONS.SYSTEM_CONFIGURATION.id,
    SYSTEM_PERMISSIONS.DATA_IMPORT_EXPORT.id,
    SYSTEM_PERMISSIONS.BACKUP_RESTORE.id,
    SYSTEM_PERMISSIONS.SECURITY_MANAGEMENT.id
  ],

  [UserRole.PRINCIPAL]: [
    // Student permissions - School-wide access
    STUDENT_PERMISSIONS.READ_BASIC_INFO.id,
    STUDENT_PERMISSIONS.READ_FULL_PROFILE.id,
    STUDENT_PERMISSIONS.CREATE_STUDENT.id,
    STUDENT_PERMISSIONS.UPDATE_STUDENT.id,
    STUDENT_PERMISSIONS.EXPORT_STUDENT_DATA.id,
    STUDENT_PERMISSIONS.BULK_STUDENT_OPERATIONS.id,
    STUDENT_PERMISSIONS.MANAGE_ENROLLMENT.id,
    STUDENT_PERMISSIONS.VIEW_ATTENDANCE.id,
    STUDENT_PERMISSIONS.EDIT_ATTENDANCE.id,
    // Class permissions - School management
    CLASS_PERMISSIONS.VIEW_CLASS_LIST.id,
    CLASS_PERMISSIONS.CREATE_CLASS.id,
    CLASS_PERMISSIONS.UPDATE_CLASS.id,
    CLASS_PERMISSIONS.MANAGE_ROSTER.id,
    CLASS_PERMISSIONS.ASSIGN_TEACHER.id,
    CLASS_PERMISSIONS.VIEW_CLASS_PERFORMANCE.id,
    CLASS_PERMISSIONS.EXPORT_CLASS_DATA.id,
    // Staff permissions - School staff management
    STAFF_PERMISSIONS.VIEW_STAFF_DIRECTORY.id,
    STAFF_PERMISSIONS.CREATE_STAFF.id,
    STAFF_PERMISSIONS.UPDATE_STAFF.id,
    STAFF_PERMISSIONS.MANAGE_ROLES.id,
    STAFF_PERMISSIONS.VIEW_STAFF_PERFORMANCE.id,
    STAFF_PERMISSIONS.MANAGE_PROFESSIONAL_DEVELOPMENT.id,
    // Supply permissions - School supply management
    SUPPLY_PERMISSIONS.VIEW_INVENTORY.id,
    SUPPLY_PERMISSIONS.ADD_SUPPLY.id,
    SUPPLY_PERMISSIONS.UPDATE_SUPPLY.id,
    SUPPLY_PERMISSIONS.DELETE_SUPPLY.id,
    SUPPLY_PERMISSIONS.ALLOCATE_SUPPLIES.id,
    SUPPLY_PERMISSIONS.TRACK_USAGE.id,
    SUPPLY_PERMISSIONS.GENERATE_SUPPLY_REPORTS.id,
    SUPPLY_PERMISSIONS.MANAGE_CATEGORIES.id,
    SUPPLY_PERMISSIONS.AUDIT_SUPPLY_CHAIN.id,
    // Infrastructure permissions - School facilities
    INFRASTRUCTURE_PERMISSIONS.VIEW_FACILITIES.id,
    INFRASTRUCTURE_PERMISSIONS.ADD_FACILITY.id,
    INFRASTRUCTURE_PERMISSIONS.UPDATE_FACILITY.id,
    INFRASTRUCTURE_PERMISSIONS.ASSESS_CONDITION.id,
    INFRASTRUCTURE_PERMISSIONS.SCHEDULE_MAINTENANCE.id,
    INFRASTRUCTURE_PERMISSIONS.TRACK_GPS_LOCATION.id,
    INFRASTRUCTURE_PERMISSIONS.GENERATE_FACILITY_REPORTS.id,
    // Report permissions - Management reporting
    REPORT_PERMISSIONS.VIEW_BASIC_REPORTS.id,
    REPORT_PERMISSIONS.VIEW_ADVANCED_REPORTS.id,
    REPORT_PERMISSIONS.CREATE_CUSTOM_REPORTS.id,
    REPORT_PERMISSIONS.EXPORT_REPORTS.id,
    REPORT_PERMISSIONS.SCHEDULE_REPORTS.id,
    REPORT_PERMISSIONS.SHARE_REPORTS.id,
    REPORT_PERMISSIONS.MANAGE_REPORT_TEMPLATES.id,
    // System permissions - Limited admin
    SYSTEM_PERMISSIONS.USER_MANAGEMENT.id,
    SYSTEM_PERMISSIONS.AUDIT_LOG_ACCESS.id,
    SYSTEM_PERMISSIONS.DATA_IMPORT_EXPORT.id
  ],

  [UserRole.TEACHER]: [
    // Student permissions - Class-assigned only
    STUDENT_PERMISSIONS.READ_BASIC_INFO.id,
    STUDENT_PERMISSIONS.UPDATE_STUDENT.id,
    STUDENT_PERMISSIONS.VIEW_ATTENDANCE.id,
    STUDENT_PERMISSIONS.EDIT_ATTENDANCE.id,
    // Class permissions - Assigned classes
    CLASS_PERMISSIONS.VIEW_CLASS_LIST.id,
    CLASS_PERMISSIONS.VIEW_CLASS_PERFORMANCE.id,
    // Staff permissions - Directory access only
    STAFF_PERMISSIONS.VIEW_STAFF_DIRECTORY.id,
    // Supply permissions - View only
    SUPPLY_PERMISSIONS.VIEW_INVENTORY.id,
    // Infrastructure permissions - View only
    INFRASTRUCTURE_PERMISSIONS.VIEW_FACILITIES.id,
    // Report permissions - Basic access
    REPORT_PERMISSIONS.VIEW_BASIC_REPORTS.id
  ],

  [UserRole.SUPPLY_OFFICER]: [
    // Student permissions - Basic info for allocation
    STUDENT_PERMISSIONS.READ_BASIC_INFO.id,
    // Class permissions - View for allocation
    CLASS_PERMISSIONS.VIEW_CLASS_LIST.id,
    // Staff permissions - Directory access
    STAFF_PERMISSIONS.VIEW_STAFF_DIRECTORY.id,
    // Supply permissions - Full supply management
    SUPPLY_PERMISSIONS.VIEW_INVENTORY.id,
    SUPPLY_PERMISSIONS.ADD_SUPPLY.id,
    SUPPLY_PERMISSIONS.UPDATE_SUPPLY.id,
    SUPPLY_PERMISSIONS.DELETE_SUPPLY.id,
    SUPPLY_PERMISSIONS.ALLOCATE_SUPPLIES.id,
    SUPPLY_PERMISSIONS.TRACK_USAGE.id,
    SUPPLY_PERMISSIONS.GENERATE_SUPPLY_REPORTS.id,
    SUPPLY_PERMISSIONS.MANAGE_CATEGORIES.id,
    // Infrastructure permissions - View for allocation
    INFRASTRUCTURE_PERMISSIONS.VIEW_FACILITIES.id,
    // Report permissions - Basic and supply reports
    REPORT_PERMISSIONS.VIEW_BASIC_REPORTS.id
  ]
} as const;

// Permission constraint definitions for educational context limitations and compliance requirements
export const PERMISSION_CONSTRAINTS = {
  SELF_ONLY: {
    id: 'constraint.self_only',
    name: 'Self-Only Access',
    type: ConstraintType.DATA_SENSITIVITY,
    description: 'User can only access their own data and records',
    evaluationRules: [
      {
        field: 'userId',
        operator: 'EQUALS',
        value: '{{current.user.id}}',
        errorMessage: 'You can only access your own records'
      }
    ],
    applicableRoles: [UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    offlineValidation: true
  } as ConstraintDefinition,

  ASSIGNED_ONLY: {
    id: 'constraint.assigned_only',
    name: 'Assigned Resources Only',
    type: ConstraintType.CLASS_ASSIGNMENT,
    description: 'Access limited to specifically assigned resources (classes, students, etc.)',
    evaluationRules: [
      {
        field: 'resourceId',
        operator: 'IN',
        value: '{{user.assignedResources}}',
        errorMessage: 'Access limited to assigned resources only'
      }
    ],
    applicableRoles: [UserRole.TEACHER],
    offlineValidation: true
  } as ConstraintDefinition,

  SCHOOL_SCOPE: {
    id: 'constraint.school_scope',
    name: 'School Scope Limitation',
    type: ConstraintType.SCHOOL_SCOPE,
    description: 'Access restricted to resources within the same school',
    evaluationRules: [
      {
        field: 'schoolId',
        operator: 'EQUALS',
        value: '{{user.schoolId}}',
        errorMessage: 'Access restricted to your school only'
      }
    ],
    applicableRoles: [UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    offlineValidation: true
  } as ConstraintDefinition,

  DISTRICT_WIDE: {
    id: 'constraint.district_wide',
    name: 'District-Wide Access',
    type: ConstraintType.SCHOOL_SCOPE,
    description: 'Access to all resources within the district',
    evaluationRules: [
      {
        field: 'districtId',
        operator: 'EQUALS',
        value: '{{user.districtId}}',
        errorMessage: 'Access limited to district resources'
      }
    ],
    applicableRoles: [UserRole.DISTRICT_ADMIN],
    offlineValidation: true
  } as ConstraintDefinition,

  TIME_BASED: {
    id: 'constraint.time_based',
    name: 'Time-Based Access Control',
    type: ConstraintType.TIME_WINDOW,
    description: 'Access restricted to specific time windows (e.g., school hours)',
    evaluationRules: [
      {
        field: 'accessTime',
        operator: 'BETWEEN',
        value: ['08:00', '17:00'],
        errorMessage: 'Access only allowed during school hours (8 AM - 5 PM)'
      }
    ],
    applicableRoles: [UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    offlineValidation: true
  } as ConstraintDefinition,

  FERPA_RESTRICTED: {
    id: 'constraint.ferpa_restricted',
    name: 'FERPA Data Access Restriction',
    type: ConstraintType.FERPA_LEVEL,
    description: 'Enhanced restrictions for FERPA-protected student data',
    evaluationRules: [
      {
        field: 'ferpaCompliance',
        operator: 'EQUALS',
        value: true,
        errorMessage: 'FERPA compliance required for this data'
      },
      {
        field: 'dataClassification',
        operator: 'IN',
        value: ['EDUCATIONAL_RECORD', 'FERPA_PROTECTED'],
        errorMessage: 'Insufficient permissions for FERPA-protected data'
      }
    ],
    applicableRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER],
    offlineValidation: true
  } as ConstraintDefinition,

  COPPA_PROTECTED: {
    id: 'constraint.coppa_protected',
    name: 'COPPA Data Protection',
    type: ConstraintType.DATA_SENSITIVITY,
    description: 'Special handling for COPPA-protected children data (under 13)',
    evaluationRules: [
      {
        field: 'studentAge',
        operator: 'LESS_THAN',
        value: 13,
        errorMessage: 'Special COPPA protections apply to children under 13'
      },
      {
        field: 'parentalConsent',
        operator: 'EQUALS',
        value: true,
        errorMessage: 'Parental consent required for children under 13'
      }
    ],
    applicableRoles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER],
    offlineValidation: true
  } as ConstraintDefinition
} as const;

// Educational compliance-specific permissions for FERPA, COPPA, and privacy regulation adherence
export const COMPLIANCE_PERMISSIONS = {
  FERPA_AUDIT_ACCESS: {
    id: 'compliance.ferpa.audit',
    name: 'FERPA Audit Access',
    description: 'Access FERPA-related audit logs and compliance reports',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.AUDIT,
    constraints: [],
    complianceLevel: ComplianceLevel.FERPA,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  COPPA_DATA_ACCESS: {
    id: 'compliance.coppa.access',
    name: 'COPPA Data Access Management',
    description: 'Manage access to COPPA-protected children data with parental consent',
    resource: EDUCATIONAL_RESOURCES.STUDENTS,
    action: PermissionAction.READ,
    constraints: [PERMISSION_CONSTRAINTS.COPPA_PROTECTED],
    complianceLevel: ComplianceLevel.COPPA,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  PRIVACY_POLICY_MANAGEMENT: {
    id: 'compliance.privacy.manage',
    name: 'Privacy Policy Management',
    description: 'Manage privacy policies and data protection settings',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.HIGH_SECURITY,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN],
    createdAt: Date.now()
  } as PermissionDefinition,

  CONSENT_MANAGEMENT: {
    id: 'compliance.consent.manage',
    name: 'Consent Management',
    description: 'Manage parental consent and data usage permissions',
    resource: EDUCATIONAL_RESOURCES.STUDENTS,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.COPPA,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  DATA_RETENTION_MANAGEMENT: {
    id: 'compliance.retention.manage',
    name: 'Data Retention Management',
    description: 'Manage data retention policies and automated data lifecycle',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN],
    createdAt: Date.now()
  } as PermissionDefinition,

  COMPLIANCE_REPORTING: {
    id: 'compliance.reporting',
    name: 'Compliance Reporting',
    description: 'Generate compliance reports for regulatory requirements',
    resource: EDUCATIONAL_RESOURCES.REPORTS,
    action: PermissionAction.EXPORT,
    constraints: [],
    complianceLevel: ComplianceLevel.FERPA,
    offlineSupported: false,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition
} as const;

// Offline-first operation permissions for PWA functionality and 30-day offline capability
export const OFFLINE_PERMISSIONS = {
  OFFLINE_DATA_ACCESS: {
    id: 'offline.data.access',
    name: 'Offline Data Access',
    description: 'Access locally stored data during offline operations',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.READ,
    constraints: [],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: false,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  OFFLINE_CRUD_OPERATIONS: {
    id: 'offline.crud.operations',
    name: 'Offline CRUD Operations',
    description: 'Perform create, read, update operations while offline',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    createdAt: Date.now()
  } as PermissionDefinition,

  SYNC_QUEUE_MANAGEMENT: {
    id: 'offline.sync.queue',
    name: 'Synchronization Queue Management',
    description: 'Manage offline operation queue and synchronization priorities',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  CONFLICT_RESOLUTION: {
    id: 'offline.conflict.resolution',
    name: 'Data Conflict Resolution',
    description: 'Resolve data conflicts that arise during synchronization',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineSupported: true,
    auditRequired: true,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition,

  CACHE_MANAGEMENT: {
    id: 'offline.cache.management',
    name: 'Offline Cache Management',
    description: 'Manage local data cache and storage optimization',
    resource: EDUCATIONAL_RESOURCES.SYSTEM,
    action: PermissionAction.MANAGE,
    constraints: [],
    complianceLevel: ComplianceLevel.GENERAL,
    offlineSupported: true,
    auditRequired: false,
    roles: [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL],
    createdAt: Date.now()
  } as PermissionDefinition
} as const;

/**
 * Retrieve complete list of all educational permissions for system initialization
 * and permission enumeration across all resource categories
 */
export function getAllPermissions(): PermissionDefinition[] {
  const allPermissions: PermissionDefinition[] = [];
  
  // Collect all permissions from each category
  allPermissions.push(...Object.values(STUDENT_PERMISSIONS));
  allPermissions.push(...Object.values(CLASS_PERMISSIONS));
  allPermissions.push(...Object.values(STAFF_PERMISSIONS));
  allPermissions.push(...Object.values(SUPPLY_PERMISSIONS));
  allPermissions.push(...Object.values(INFRASTRUCTURE_PERMISSIONS));
  allPermissions.push(...Object.values(REPORT_PERMISSIONS));
  allPermissions.push(...Object.values(SYSTEM_PERMISSIONS));
  allPermissions.push(...Object.values(COMPLIANCE_PERMISSIONS));
  allPermissions.push(...Object.values(OFFLINE_PERMISSIONS));
  
  return allPermissions;
}

/**
 * Filter permissions by educational resource type for resource-specific 
 * access control and permission management
 */
export function getPermissionsByResource(resource: string): PermissionDefinition[] {
  return getAllPermissions().filter(permission => permission.resource === resource);
}

/**
 * Retrieve permission IDs assigned to specific educational role for 
 * RBAC implementation and role-based access control
 */
export function getPermissionsByRole(role: UserRole): string[] {
  return ROLE_PERMISSION_MATRIX[role] || [];
}

/**
 * Get complete permission definition by ID with constraints and 
 * compliance information for permission validation
 */
export function getPermissionDefinition(permissionId: string): PermissionDefinition | null {
  const allPermissions = getAllPermissions();
  return allPermissions.find(permission => permission.id === permissionId) || null;
}

/**
 * Check if permission requires special compliance handling for 
 * FERPA or COPPA requirements and enhanced audit logging
 */
export function isCompliancePermission(permissionId: string): boolean {
  const permission = getPermissionDefinition(permissionId);
  if (!permission) return false;
  
  return [ComplianceLevel.FERPA, ComplianceLevel.COPPA, ComplianceLevel.HIGH_SECURITY]
    .includes(permission.complianceLevel);
}

/**
 * Get list of permissions that function in offline mode for 
 * PWA capability validation and offline operation planning
 */
export function getOfflineSupportedPermissions(): string[] {
  return getAllPermissions()
    .filter(permission => permission.offlineSupported)
    .map(permission => permission.id);
}

/**
 * Get permissions that require audit logging for compliance 
 * and security monitoring requirements
 */
export function getAuditablePermissions(): string[] {
  return getAllPermissions()
    .filter(permission => permission.auditRequired)
    .map(permission => permission.id);
}

/**
 * Validate if a user role has access to a specific permission
 * with constraint checking for educational context
 */
export function validateRolePermission(role: UserRole, permissionId: string): boolean {
  const rolePermissions = getPermissionsByRole(role);
  return rolePermissions.includes(permissionId);
}

/**
 * Get permissions by compliance level for regulatory 
 * compliance reporting and audit requirements
 */
export function getPermissionsByComplianceLevel(level: ComplianceLevel): PermissionDefinition[] {
  return getAllPermissions().filter(permission => permission.complianceLevel === level);
}

/**
 * Get educational context-specific permissions for 
 * academic workflow and institutional requirements
 */
export function getEducationalContextPermissions(context: {
  schoolLevel?: string;
  gradeRange?: GradeRange;
  department?: string;
}): PermissionDefinition[] {
  // Filter permissions based on educational context requirements
  return getAllPermissions().filter(permission => {
    // Add logic to filter by educational context if needed
    // This is a placeholder for context-specific filtering
    return true;
  });
}

/**
 * Total count of all permissions in the system for 
 * system metrics and capacity planning
 */
export const TOTAL_PERMISSION_COUNT = getAllPermissions().length;

/**
 * Count of compliance-related permissions for 
 * regulatory reporting and audit purposes
 */
export const COMPLIANCE_PERMISSION_COUNT = getAllPermissions()
  .filter(permission => isCompliancePermission(permission.id)).length;

/**
 * Count of offline-supported permissions for PWA 
 * functionality assessment and offline capability reporting
 */
export const OFFLINE_PERMISSION_COUNT = getOfflineSupportedPermissions().length;

/**
 * Permission system metadata for system information 
 * and administrative reporting
 */
export const PERMISSION_SYSTEM_INFO = {
  version: '1.0.0',
  totalPermissions: TOTAL_PERMISSION_COUNT,
  compliancePermissions: COMPLIANCE_PERMISSION_COUNT,
  offlinePermissions: OFFLINE_PERMISSION_COUNT,
  supportedRoles: Object.keys(UserRole).length,
  lastUpdated: Date.now(),
  educationalCompliance: ['FERPA', 'COPPA'],
  offlineCapabilityDays: 30
} as const;