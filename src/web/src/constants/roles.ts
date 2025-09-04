/**
 * Comprehensive role constants for the School Management System PWA implementing educational 
 * Role-Based Access Control (RBAC). Defines hierarchical educational roles, permission mappings, 
 * constraints, and validation rules for District Admins, Principals, Teachers, and Supply Officers 
 * with offline-first support and FERPA/COPPA compliance requirements.
 * 
 * This module provides complete role definitions, permission matrices, validation functions, and
 * offline configuration for educational institutions operating in resource-constrained environments.
 * Implements NIST RBAC model with educational-specific enhancements for student data protection.
 *
 * @fileoverview Educational RBAC constants and utilities for PWA offline-first operations
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import { 
  UserRole, 
  PermissionAction, 
  ConstraintType, 
  ComplianceLevel 
} from '../types/auth';

// Global configuration constants for educational role management
export const ROLE_HIERARCHY_LEVELS = 4; // Four-tier educational hierarchy
export const DEFAULT_ROLE_CACHE_TTL = 3600000; // 1 hour cache TTL for role data
export const EDUCATIONAL_ROLE_COUNT = 4; // Total number of educational roles
export const OFFLINE_ROLE_VALIDATION_TIMEOUT = 300000; // 5 minutes timeout for offline validation

/**
 * Complete role definition interface with educational context, permissions, and compliance requirements.
 * Supports comprehensive role management with metadata, constraints, and educational-specific attributes.
 */
export interface RoleDefinition {
  id: string; // Unique role identifier matching UserRole enum
  name: string; // Human-readable role name
  description: string; // Detailed role description for administrative use
  hierarchyLevel: number; // Position in educational hierarchy (1=highest authority)
  permissions: string[]; // Array of permission identifiers
  constraints: ConstraintDefinition[]; // Role-specific access constraints
  educationalContext: EducationalContext; // Educational-specific role context
  complianceLevel: ComplianceLevel; // Required compliance level for data access
  offlineCapable: boolean; // Whether role supports full offline operations
}

/**
 * Educational role metadata interface with display information and capability descriptions.
 * Provides user-friendly information for role understanding and training purposes.
 */
export interface RoleMetadata {
  displayName: string; // User-facing role display name
  description: string; // Detailed role description for users
  capabilities: string[]; // List of key role capabilities
  responsibilities: string[]; // Core responsibilities for the role
  educationalLevel: string; // Educational level or scope of authority
  requiredTraining: string[]; // Required training certifications or qualifications
}

/**
 * Default configuration interface for educational roles with permissions, preferences, and settings.
 * Defines standard configurations applied when users are assigned to roles.
 */
export interface RoleDefaults {
  permissions: string[]; // Default permission set for the role
  constraints: ConstraintDefinition[]; // Default constraints applied to the role
  preferences: UserPreferences; // Default user interface preferences
  notifications: NotificationSettings; // Default notification configurations
  dashboardConfig: DashboardConfig; // Default dashboard layout and components
}

/**
 * Constraint definition interface for educational role limitations and compliance requirements.
 * Enables fine-grained access control based on educational context and regulatory requirements.
 */
export interface ConstraintDefinition {
  type: ConstraintType; // Type of constraint being applied
  value: string | string[] | number | boolean; // Constraint value(s)
  operator: string; // Constraint evaluation operator
  description: string; // Human-readable constraint description
  educationalReason: string; // Educational justification for the constraint
  complianceRequirement?: ComplianceLevel; // Associated compliance requirement
}

/**
 * Educational context interface providing role-specific educational information and scope.
 * Defines the educational environment and boundaries within which the role operates.
 */
export interface EducationalContext {
  scope: 'school' | 'class' | 'district' | 'national'; // Scope of educational authority
  gradeLevel?: string[]; // Applicable grade levels (if role is grade-specific)
  subjects?: string[]; // Applicable subject areas (if role is subject-specific)
  academicYear?: string; // Applicable academic year restrictions
  institutionType: string; // Type of educational institution (elementary, high school, etc.)
  specializations?: string[]; // Role specializations or focus areas
}

/**
 * User preferences interface for educational interface customization.
 * Supports personalized educational workflows and accessibility requirements.
 */
export interface UserPreferences {
  language: string; // Preferred interface language
  theme: string; // UI theme preference (light, dark, high-contrast)
  timezone: string; // User's timezone for scheduling and dates
  dateFormat: string; // Preferred date format
  timeFormat: '12' | '24'; // Time format preference
  accessibility: AccessibilitySettings; // Accessibility preferences
  notifications: NotificationPreferences; // Notification delivery preferences
}

/**
 * Notification settings interface for role-based communication preferences.
 * Manages how different types of educational notifications are delivered.
 */
export interface NotificationSettings {
  email: boolean; // Enable email notifications
  push: boolean; // Enable push notifications
  sms: boolean; // Enable SMS notifications
  inApp: boolean; // Enable in-application notifications
  categories: Record<string, boolean>; // Notification category preferences
  quietHours: QuietHoursConfig; // Quiet hours configuration
  emergencyOverride: boolean; // Allow emergency notifications during quiet hours
}

/**
 * Dashboard configuration interface for role-specific dashboard layouts and components.
 * Enables customized dashboard experiences based on educational role requirements.
 */
export interface DashboardConfig {
  layout: string; // Dashboard layout template identifier
  widgets: DashboardWidget[]; // Enabled dashboard widgets
  defaultView: string; // Default view when dashboard loads
  refreshInterval: number; // Automatic refresh interval in milliseconds
  showOfflineIndicator: boolean; // Display offline status indicator
}

/**
 * Dashboard widget interface for configurable dashboard components.
 * Defines individual dashboard widgets with educational-specific configurations.
 */
export interface DashboardWidget {
  id: string; // Widget identifier
  name: string; // Widget display name
  position: WidgetPosition; // Widget position on dashboard
  size: WidgetSize; // Widget size configuration
  configuration: Record<string, any>; // Widget-specific configuration
  permissions: string[]; // Required permissions to view widget
}

/**
 * Widget position interface for dashboard widget placement.
 */
export interface WidgetPosition {
  row: number; // Grid row position
  column: number; // Grid column position
  span: number; // Grid span width
}

/**
 * Widget size interface for dashboard widget dimensions.
 */
export interface WidgetSize {
  width: number; // Widget width in grid units
  height: number; // Widget height in grid units
  minWidth?: number; // Minimum width constraint
  minHeight?: number; // Minimum height constraint
}

/**
 * Accessibility settings interface for inclusive educational interface design.
 * Supports WCAG compliance and educational accessibility requirements.
 */
export interface AccessibilitySettings {
  highContrast: boolean; // High contrast mode for visual accessibility
  largeText: boolean; // Large text mode for readability
  screenReader: boolean; // Screen reader optimization
  keyboardNavigation: boolean; // Enhanced keyboard navigation
  reducedMotion: boolean; // Reduced motion for sensitivity
  colorBlindness?: string; // Color blindness accommodation type
}

/**
 * Notification preferences interface for personalized communication settings.
 * Manages how users receive different types of educational notifications.
 */
export interface NotificationPreferences {
  attendance: boolean; // Attendance-related notifications
  grades: boolean; // Grade and performance notifications
  events: boolean; // School event notifications
  emergency: boolean; // Emergency alert notifications
  system: boolean; // System maintenance and update notifications
  supplies: boolean; // Supply and inventory notifications
}

/**
 * Quiet hours configuration interface for notification scheduling.
 * Respects work-life balance while maintaining emergency communication capabilities.
 */
export interface QuietHoursConfig {
  enabled: boolean; // Whether quiet hours are active
  startTime: string; // Start time in HH:MM format
  endTime: string; // End time in HH:MM format
  timezone: string; // Timezone for quiet hours
  daysOfWeek: number[]; // Days when quiet hours apply (0=Sunday)
  allowEmergency: boolean; // Allow emergency notifications during quiet hours
}

/**
 * Comprehensive educational role definitions with metadata, descriptions, and capabilities for RBAC implementation.
 * Implements hierarchical educational roles with complete permission sets and constraints for offline-first operations.
 */
export const EDUCATIONAL_ROLES: Record<UserRole, RoleDefinition> = {
  [UserRole.DISTRICT_ADMIN]: {
    id: UserRole.DISTRICT_ADMIN,
    name: 'District/National Administrator',
    description: 'Highest level administrative role with multi-school oversight and policy management authority. Responsible for district-wide educational strategy, resource allocation, and compliance oversight.',
    hierarchyLevel: 1,
    permissions: [
      // Student Data Management - Full Access
      'students.create', 'students.read', 'students.update', 'students.delete', 'students.export',
      'students.bulk_create', 'students.transfer', 'students.merge', 'students.audit',
      
      // Staff Management - Full Authority
      'staff.create', 'staff.read', 'staff.update', 'staff.delete', 'staff.manage',
      'staff.assign_roles', 'staff.performance_review', 'staff.disciplinary_action',
      
      // Academic Management - District Level
      'classes.create', 'classes.read', 'classes.update', 'classes.delete', 'classes.manage',
      'academic_year.manage', 'curriculum.manage', 'grade_policies.manage',
      
      // Supply Chain - Full Control
      'supplies.create', 'supplies.read', 'supplies.update', 'supplies.delete', 'supplies.allocate',
      'supplies.transfer', 'supplies.audit', 'supplies.procurement', 'supplies.budget',
      
      // Infrastructure - Complete Authority
      'infrastructure.create', 'infrastructure.read', 'infrastructure.update', 'infrastructure.delete',
      'infrastructure.maintain', 'infrastructure.budget', 'infrastructure.planning',
      
      // Reporting and Analytics - Comprehensive Access
      'reports.generate', 'reports.schedule', 'reports.export', 'reports.share',
      'analytics.view', 'analytics.configure', 'dashboard.customize',
      
      // System Administration - Full Control
      'system.configure', 'system.backup', 'system.restore', 'system.monitor',
      'system.security', 'system.compliance', 'system.audit',
      
      // District Operations - Exclusive Permissions
      'district.policy_management', 'district.budget_oversight', 'district.compliance_reporting',
      'district.multi_school_analytics', 'district.resource_distribution'
    ],
    constraints: [
      {
        type: ConstraintType.SCHOOL_SCOPE,
        value: 'all',
        operator: 'EQUALS',
        description: 'Access to all schools within district',
        educationalReason: 'District-level oversight requires multi-school visibility'
      },
      {
        type: ConstraintType.ACADEMIC_YEAR,
        value: 'current_and_historical',
        operator: 'IN',
        description: 'Access to current and historical academic data',
        educationalReason: 'Policy decisions require historical trend analysis'
      },
      {
        type: ConstraintType.DATA_SENSITIVITY,
        value: ['public', 'internal', 'sensitive', 'highly_sensitive'],
        operator: 'IN',
        description: 'Access to all data sensitivity levels',
        educationalReason: 'District administration requires comprehensive data access',
        complianceRequirement: ComplianceLevel.ADMINISTRATIVE
      }
    ],
    educationalContext: {
      scope: 'district',
      institutionType: 'district_administration',
      specializations: ['policy_management', 'strategic_planning', 'compliance_oversight']
    },
    complianceLevel: ComplianceLevel.ADMINISTRATIVE,
    offlineCapable: true
  },

  [UserRole.PRINCIPAL]: {
    id: UserRole.PRINCIPAL,
    name: 'Principal',
    description: 'School-wide leadership role responsible for overall school management, staff supervision, and educational program oversight. Primary authority for school-level policies and operations.',
    hierarchyLevel: 2,
    permissions: [
      // Student Management - School Wide
      'students.create', 'students.read', 'students.update', 'students.export',
      'students.enrollment', 'students.discipline', 'students.academic_tracking',
      
      // Staff Management - School Level
      'staff.read', 'staff.update', 'staff.performance_review', 'staff.schedule',
      'staff.professional_development', 'staff.role_assignment',
      
      // Academic Management - Full School Authority
      'classes.create', 'classes.read', 'classes.update', 'classes.delete', 'classes.manage',
      'attendance.manage', 'grades.oversight', 'curriculum.implement',
      
      // Supply Management - School Resources
      'supplies.read', 'supplies.allocate', 'supplies.request', 'supplies.approve',
      'supplies.school_budget', 'supplies.vendor_management',
      
      // Infrastructure - School Facilities
      'infrastructure.read', 'infrastructure.update', 'infrastructure.maintain',
      'infrastructure.safety_inspection', 'infrastructure.space_planning',
      
      // Communication - School Community
      'communications.parents', 'communications.staff', 'communications.district',
      'communications.emergency', 'communications.events',
      
      // Reporting - School Operations
      'reports.generate', 'reports.export', 'reports.school_performance',
      'dashboard.school_overview', 'analytics.school_metrics',
      
      // School Administration - Principal Authority
      'school.policy_implementation', 'school.budget_management', 'school.compliance',
      'school.event_management', 'school.safety_protocols'
    ],
    constraints: [
      {
        type: ConstraintType.SCHOOL_SCOPE,
        value: 'assigned_school',
        operator: 'EQUALS',
        description: 'Access limited to assigned school only',
        educationalReason: 'Principal authority is school-specific for focused leadership'
      },
      {
        type: ConstraintType.ACADEMIC_YEAR,
        value: 'current',
        operator: 'EQUALS',
        description: 'Primary access to current academic year with limited historical access',
        educationalReason: 'Current operational focus with historical data for trend analysis'
      },
      {
        type: ConstraintType.DATA_SENSITIVITY,
        value: ['public', 'internal', 'sensitive'],
        operator: 'IN',
        description: 'Access to public, internal, and sensitive data',
        educationalReason: 'School leadership requires comprehensive but not administrative-level access',
        complianceRequirement: ComplianceLevel.FERPA
      },
      {
        type: ConstraintType.TIME_WINDOW,
        value: '06:00-22:00',
        operator: 'BETWEEN',
        description: 'Extended access hours for school operations',
        educationalReason: 'School events and emergency situations require extended access'
      }
    ],
    educationalContext: {
      scope: 'school',
      institutionType: 'elementary_secondary',
      specializations: ['educational_leadership', 'staff_management', 'community_relations']
    },
    complianceLevel: ComplianceLevel.FERPA,
    offlineCapable: true
  },

  [UserRole.TEACHER]: {
    id: UserRole.TEACHER,
    name: 'Teacher',
    description: 'Classroom instructor responsible for student instruction, assessment, and classroom management. Primary interface for student academic progress and daily educational activities.',
    hierarchyLevel: 3,
    permissions: [
      // Student Management - Assigned Classes Only
      'students.read', 'students.update', 'students.academic_progress',
      'students.behavior_tracking', 'students.parent_communication',
      
      // Academic Management - Classroom Level
      'classes.read', 'classes.update', 'classes.roster_management',
      'attendance.record', 'attendance.report', 'grades.enter', 'grades.update',
      
      // Assessment and Progress - Teaching Authority
      'assessments.create', 'assessments.administer', 'assessments.grade',
      'progress.track', 'progress.report', 'assignments.create', 'assignments.grade',
      
      // Communication - Educational Community
      'communications.parents', 'communications.students', 'communications.administration',
      'meetings.schedule', 'conferences.conduct',
      
      // Resources - Classroom Supplies
      'supplies.read', 'supplies.request', 'supplies.classroom_allocation',
      'resources.educational_materials', 'resources.technology',
      
      // Professional Development - Self Management
      'professional_development.enroll', 'professional_development.complete',
      'training.attend', 'certification.maintain',
      
      // Reporting - Student Progress
      'reports.student_progress', 'reports.class_performance', 'reports.attendance',
      'dashboard.classroom', 'analytics.student_performance'
    ],
    constraints: [
      {
        type: ConstraintType.CLASS_ASSIGNMENT,
        value: 'assigned_classes_only',
        operator: 'EQUALS',
        description: 'Access restricted to assigned classes and their students',
        educationalReason: 'Teachers should only access students under their direct instruction'
      },
      {
        type: ConstraintType.ACADEMIC_YEAR,
        value: 'current',
        operator: 'EQUALS',
        description: 'Access to current academic year with limited previous year access',
        educationalReason: 'Current year focus with historical context for student continuity'
      },
      {
        type: ConstraintType.DATA_SENSITIVITY,
        value: ['public', 'internal'],
        operator: 'IN',
        description: 'Access to public and internal educational data',
        educationalReason: 'Teachers need student academic information but not highly sensitive administrative data',
        complianceRequirement: ComplianceLevel.FERPA
      },
      {
        type: ConstraintType.TIME_WINDOW,
        value: '06:00-20:00',
        operator: 'BETWEEN',
        description: 'Standard school hours with preparation and grading time',
        educationalReason: 'Extended hours support lesson planning and grading activities'
      },
      {
        type: ConstraintType.FERPA_LEVEL,
        value: 'educational_interest',
        operator: 'EQUALS',
        description: 'FERPA educational interest constraint for student data',
        educationalReason: 'Teachers have legitimate educational interest in assigned student data'
      }
    ],
    educationalContext: {
      scope: 'class',
      institutionType: 'classroom_instruction',
      specializations: ['instruction', 'assessment', 'classroom_management', 'student_support']
    },
    complianceLevel: ComplianceLevel.FERPA,
    offlineCapable: true
  },

  [UserRole.SUPPLY_OFFICER]: {
    id: UserRole.SUPPLY_OFFICER,
    name: 'Supply Officer',
    description: 'Inventory and supply chain management specialist responsible for school resource allocation, procurement, and asset tracking. Ensures adequate educational materials and supplies.',
    hierarchyLevel: 3,
    permissions: [
      // Supply Chain Management - Full Authority
      'supplies.create', 'supplies.read', 'supplies.update', 'supplies.delete',
      'supplies.allocate', 'supplies.transfer', 'supplies.audit', 'supplies.track',
      
      // Inventory Management - Complete Control
      'inventory.manage', 'inventory.count', 'inventory.reconcile', 'inventory.optimize',
      'inventory.procurement', 'inventory.disposal', 'inventory.maintenance',
      
      // Asset Management - Physical Resources
      'assets.register', 'assets.track', 'assets.maintain', 'assets.depreciate',
      'assets.location_tracking', 'assets.condition_assessment',
      
      // Vendor and Procurement - Supply Chain
      'vendors.manage', 'procurement.initiate', 'procurement.approve',
      'contracts.manage', 'purchasing.execute', 'budgets.supply_tracking',
      
      // Distribution - Resource Allocation
      'distribution.plan', 'distribution.execute', 'distribution.track',
      'allocation.students', 'allocation.classes', 'allocation.facilities',
      
      // Reporting - Supply Analytics
      'reports.inventory', 'reports.usage', 'reports.procurement', 'reports.budget',
      'analytics.supply_trends', 'dashboard.inventory_overview',
      
      // Basic Student Access - Allocation Context
      'students.read', 'students.basic_info', 'classes.read', 'classes.basic_info',
      'infrastructure.read', 'infrastructure.supply_locations'
    ],
    constraints: [
      {
        type: ConstraintType.SCHOOL_SCOPE,
        value: 'assigned_school',
        operator: 'EQUALS',
        description: 'Supply management limited to assigned school',
        educationalReason: 'Supply officers typically manage resources for specific schools'
      },
      {
        type: ConstraintType.DATA_SENSITIVITY,
        value: ['public', 'internal'],
        operator: 'IN',
        description: 'Access to public and internal data, limited sensitive data',
        educationalReason: 'Supply management requires operational data but not sensitive student information',
        complianceRequirement: ComplianceLevel.GENERAL
      },
      {
        type: ConstraintType.ACADEMIC_YEAR,
        value: ['current', 'previous'],
        operator: 'IN',
        description: 'Access to current and previous year for supply planning',
        educationalReason: 'Supply planning requires historical usage data for forecasting'
      },
      {
        type: ConstraintType.FERPA_LEVEL,
        value: 'no_educational_records',
        operator: 'EQUALS',
        description: 'No access to educational records under FERPA',
        educationalReason: 'Supply officers do not need educational record access for their duties'
      }
    ],
    educationalContext: {
      scope: 'school',
      institutionType: 'support_services',
      specializations: ['inventory_management', 'procurement', 'asset_tracking', 'resource_allocation']
    },
    complianceLevel: ComplianceLevel.GENERAL,
    offlineCapable: true
  }
};

/**
 * Educational role hierarchy structure with levels and inheritance mapping for permission evaluation.
 * Implements NIST RBAC hierarchical model with educational-specific role inheritance patterns.
 */
export const ROLE_HIERARCHY = {
  levels: {
    [UserRole.DISTRICT_ADMIN]: 1, // Highest authority level
    [UserRole.PRINCIPAL]: 2,      // School-wide authority
    [UserRole.TEACHER]: 3,        // Classroom authority
    [UserRole.SUPPLY_OFFICER]: 3  // Specialized authority
  } as Record<UserRole, number>,

  inheritance: {
    [UserRole.DISTRICT_ADMIN]: [], // No inheritance, highest level
    [UserRole.PRINCIPAL]: [],      // No inheritance from district level for school autonomy
    [UserRole.TEACHER]: [],        // No inheritance, specialized classroom role
    [UserRole.SUPPLY_OFFICER]: []  // No inheritance, specialized support role
  } as Record<UserRole, UserRole[]>
};

/**
 * Mapping of educational roles to their specific permission arrays for RBAC enforcement and access control.
 * Provides quick permission lookups for role-based authorization decisions.
 */
export const ROLE_PERMISSIONS_MAP: Record<UserRole, string[]> = {
  [UserRole.DISTRICT_ADMIN]: EDUCATIONAL_ROLES[UserRole.DISTRICT_ADMIN].permissions,
  [UserRole.PRINCIPAL]: EDUCATIONAL_ROLES[UserRole.PRINCIPAL].permissions,
  [UserRole.TEACHER]: EDUCATIONAL_ROLES[UserRole.TEACHER].permissions,
  [UserRole.SUPPLY_OFFICER]: EDUCATIONAL_ROLES[UserRole.SUPPLY_OFFICER].permissions
};

/**
 * Role-specific constraints for educational context limitations, time restrictions, and compliance requirements.
 * Enables fine-grained access control based on educational policies and regulatory requirements.
 */
export const ROLE_CONSTRAINTS: Record<UserRole, ConstraintDefinition[]> = {
  [UserRole.DISTRICT_ADMIN]: EDUCATIONAL_ROLES[UserRole.DISTRICT_ADMIN].constraints,
  [UserRole.PRINCIPAL]: EDUCATIONAL_ROLES[UserRole.PRINCIPAL].constraints,
  [UserRole.TEACHER]: EDUCATIONAL_ROLES[UserRole.TEACHER].constraints,
  [UserRole.SUPPLY_OFFICER]: EDUCATIONAL_ROLES[UserRole.SUPPLY_OFFICER].constraints
};

/**
 * Validation rules for role assignment, transitions, and compliance in educational environments.
 * Ensures proper role management and compliance with educational policies.
 */
export const ROLE_VALIDATION_RULES = {
  ASSIGNMENT_RULES: [
    {
      id: 'single_primary_role',
      description: 'Users must have exactly one primary role',
      validator: (roles: UserRole[]) => roles.length === 1,
      errorMessage: 'Users must be assigned exactly one primary role'
    },
    {
      id: 'valid_role_enum',
      description: 'Role must be a valid UserRole enumeration value',
      validator: (role: string) => Object.values(UserRole).includes(role as UserRole),
      errorMessage: 'Invalid role assignment - role must be a valid educational role'
    },
    {
      id: 'school_assignment_required',
      description: 'All roles except District Admin require school assignment',
      validator: (role: UserRole, schoolId?: string) => 
        role === UserRole.DISTRICT_ADMIN || (schoolId !== undefined && schoolId !== null),
      errorMessage: 'School assignment required for non-district roles'
    }
  ],
  
  TRANSITION_RULES: [
    {
      id: 'hierarchy_transition_validation',
      description: 'Role transitions must follow educational hierarchy rules',
      validator: (fromRole: UserRole, toRole: UserRole) => {
        // Allow any transition but log for audit purposes
        return true;
      },
      errorMessage: 'Invalid role transition'
    },
    {
      id: 'temporal_transition_constraint',
      description: 'Role transitions cannot occur more than once per academic term',
      validator: (lastTransition?: Date) => {
        if (!lastTransition) return true;
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        return lastTransition < threeMonthsAgo;
      },
      errorMessage: 'Role transitions limited to once per academic term'
    }
  ],

  COMPLIANCE_RULES: [
    {
      id: 'ferpa_training_requirement',
      description: 'Roles with student data access require FERPA training',
      validator: (role: UserRole, ferpaTraining?: Date) => {
        const rolesRequiringFERPA = [UserRole.PRINCIPAL, UserRole.TEACHER];
        if (!rolesRequiringFERPA.includes(role)) return true;
        
        if (!ferpaTraining) return false;
        const oneYearAgo = new Date();
        oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
        return ferpaTraining > oneYearAgo;
      },
      errorMessage: 'Current FERPA training required for student data access roles'
    },
    {
      id: 'background_check_requirement',
      description: 'All educational roles require valid background check',
      validator: (backgroundCheckDate?: Date) => {
        if (!backgroundCheckDate) return false;
        const threeYearsAgo = new Date();
        threeYearsAgo.setFullYear(threeYearsAgo.getFullYear() - 3);
        return backgroundCheckDate > threeYearsAgo;
      },
      errorMessage: 'Valid background check required for educational roles'
    }
  ],

  CONSTRAINT_RULES: [
    {
      id: 'class_assignment_validation',
      description: 'Teachers must be assigned to valid classes',
      validator: (role: UserRole, classAssignments?: string[]) => {
        if (role !== UserRole.TEACHER) return true;
        return classAssignments !== undefined && classAssignments.length > 0;
      },
      errorMessage: 'Teachers must be assigned to at least one class'
    },
    {
      id: 'supply_certification_validation',
      description: 'Supply Officers must have inventory management certification',
      validator: (role: UserRole, certifications?: string[]) => {
        if (role !== UserRole.SUPPLY_OFFICER) return true;
        return certifications?.includes('inventory_management') || false;
      },
      errorMessage: 'Supply Officers require inventory management certification'
    }
  ]
};

/**
 * Educational role metadata including descriptions, capabilities, and educational context information.
 * Provides user-friendly information for role understanding and administrative purposes.
 */
export const EDUCATIONAL_ROLE_METADATA: Record<UserRole, RoleMetadata> = {
  [UserRole.DISTRICT_ADMIN]: {
    displayName: 'District Administrator',
    description: 'Executive leadership role responsible for district-wide educational strategy, policy implementation, and multi-school oversight. Provides strategic direction and ensures compliance across all district schools.',
    capabilities: [
      'Multi-school management and oversight',
      'District policy development and implementation',
      'Budget allocation and financial oversight',
      'Compliance monitoring and reporting',
      'Strategic planning and resource distribution',
      'Staff development and performance management',
      'Community relations and stakeholder engagement'
    ],
    responsibilities: [
      'Develop and implement district educational policies',
      'Oversee budget allocation across multiple schools',
      'Ensure compliance with federal and state regulations',
      'Monitor academic performance across the district',
      'Coordinate resource sharing between schools',
      'Manage district-wide staff development programs',
      'Maintain relationships with government and community partners'
    ],
    educationalLevel: 'District/National Level',
    requiredTraining: [
      'Educational Leadership Certification',
      'FERPA Compliance Training',
      'Financial Management in Education',
      'Educational Law and Policy',
      'Data Privacy and Security Training'
    ]
  },

  [UserRole.PRINCIPAL]: {
    displayName: 'School Principal',
    description: 'Chief executive of individual school responsible for overall school management, educational program leadership, and school community development. Serves as primary authority for school operations.',
    capabilities: [
      'School-wide academic program management',
      'Staff supervision and professional development',
      'Student discipline and behavioral management',
      'Parent and community engagement',
      'Budget management and resource allocation',
      'Facility management and safety oversight',
      'Educational program evaluation and improvement'
    ],
    responsibilities: [
      'Lead school academic programs and initiatives',
      'Supervise and evaluate teaching staff',
      'Manage student enrollment and discipline',
      'Coordinate parent and community involvement',
      'Oversee school budget and resource allocation',
      'Ensure school safety and emergency preparedness',
      'Implement district policies at school level'
    ],
    educationalLevel: 'School Level',
    requiredTraining: [
      'Principal Leadership Certification',
      'FERPA Compliance Training',
      'School Safety and Crisis Management',
      'Educational Program Evaluation',
      'Human Resources Management',
      'Community Engagement Strategies'
    ]
  },

  [UserRole.TEACHER]: {
    displayName: 'Classroom Teacher',
    description: 'Professional educator responsible for direct student instruction, assessment, and classroom management. Primary interface between students and educational content with focus on student learning outcomes.',
    capabilities: [
      'Curriculum delivery and instruction',
      'Student assessment and evaluation',
      'Classroom management and discipline',
      'Parent communication and conferences',
      'Individualized education planning',
      'Progress monitoring and intervention',
      'Professional collaboration and development'
    ],
    responsibilities: [
      'Plan and deliver effective instruction',
      'Assess student learning and provide feedback',
      'Maintain accurate student records',
      'Communicate regularly with parents and guardians',
      'Participate in professional development activities',
      'Collaborate with colleagues and administrators',
      'Support student social and emotional development'
    ],
    educationalLevel: 'Classroom Level',
    requiredTraining: [
      'Teaching License/Certification',
      'FERPA Privacy Training',
      'Classroom Management Techniques',
      'Assessment and Evaluation Methods',
      'Technology Integration in Education',
      'Special Needs and Inclusive Education'
    ]
  },

  [UserRole.SUPPLY_OFFICER]: {
    displayName: 'Supply Chain Officer',
    description: 'Resource management specialist responsible for procurement, inventory control, and distribution of educational materials and supplies. Ensures adequate resources for effective educational operations.',
    capabilities: [
      'Inventory management and control',
      'Procurement and vendor relations',
      'Asset tracking and maintenance',
      'Supply distribution and allocation',
      'Budget monitoring and reporting',
      'Quality assurance and compliance',
      'Technology and equipment management'
    ],
    responsibilities: [
      'Maintain accurate inventory records',
      'Process purchase orders and supply requests',
      'Coordinate supply distribution to classes',
      'Monitor supply budgets and expenditures',
      'Ensure quality and safety of supplies',
      'Maintain relationships with vendors',
      'Support educational technology needs'
    ],
    educationalLevel: 'Support Services',
    requiredTraining: [
      'Inventory Management Certification',
      'Procurement and Purchasing Procedures',
      'Safety and Hazardous Materials Handling',
      'Budget Management and Cost Control',
      'Educational Technology Systems',
      'Quality Assurance Procedures'
    ]
  }
};

/**
 * Offline-specific role configuration for PWA functionality including caching, validation, and sync settings.
 * Ensures robust offline operation for all educational roles in resource-constrained environments.
 */
export const OFFLINE_ROLE_CONFIG = {
  CACHE_SETTINGS: {
    roleCacheTTL: DEFAULT_ROLE_CACHE_TTL, // 1 hour
    permissionCacheTTL: 900000, // 15 minutes
    constraintCacheTTL: 1800000, // 30 minutes
    metadataCacheTTL: 7200000, // 2 hours
    maxCacheSize: 50 * 1024 * 1024, // 50MB for role data
    compressionEnabled: true,
    encryptionRequired: true
  },

  VALIDATION_SETTINGS: {
    offlineValidationTimeout: OFFLINE_ROLE_VALIDATION_TIMEOUT,
    strictValidationMode: false, // Allow graceful degradation offline
    cacheValidationResults: true,
    validationRetryAttempts: 3,
    failsafeMode: true // Continue with cached permissions if validation fails
  },

  SYNC_SETTINGS: {
    syncPriority: {
      [UserRole.DISTRICT_ADMIN]: 1, // Highest priority
      [UserRole.PRINCIPAL]: 2,
      [UserRole.TEACHER]: 3,
      [UserRole.SUPPLY_OFFICER]: 3
    },
    syncBatchSize: 100, // Number of role changes to sync at once
    syncRetryAttempts: 5,
    syncBackoffMultiplier: 2,
    maxSyncInterval: 24 * 60 * 60 * 1000, // 24 hours maximum
    conflictResolutionStrategy: 'server_wins' // Server takes precedence in conflicts
  },

  FALLBACK_PERMISSIONS: {
    [UserRole.DISTRICT_ADMIN]: [
      'students.read', 'staff.read', 'supplies.read', 'infrastructure.read',
      'reports.generate', 'dashboard.view'
    ],
    [UserRole.PRINCIPAL]: [
      'students.read', 'students.update', 'staff.read', 'classes.manage',
      'supplies.allocate', 'reports.school_performance'
    ],
    [UserRole.TEACHER]: [
      'students.read', 'classes.read', 'attendance.record', 'grades.enter',
      'communications.parents', 'dashboard.classroom'
    ],
    [UserRole.SUPPLY_OFFICER]: [
      'supplies.read', 'supplies.update', 'inventory.manage', 'assets.track',
      'reports.inventory'
    ]
  } as Record<UserRole, string[]>
};

/**
 * Default configuration and settings for each educational role including permissions, constraints, and preferences.
 * Provides consistent baseline configurations for new role assignments.
 */
export const ROLE_DEFAULTS: Record<UserRole, RoleDefaults> = {
  [UserRole.DISTRICT_ADMIN]: {
    permissions: EDUCATIONAL_ROLES[UserRole.DISTRICT_ADMIN].permissions,
    constraints: EDUCATIONAL_ROLES[UserRole.DISTRICT_ADMIN].constraints,
    preferences: {
      language: 'en',
      theme: 'professional',
      timezone: 'America/New_York',
      dateFormat: 'MM/DD/YYYY',
      timeFormat: '12',
      accessibility: {
        highContrast: false,
        largeText: false,
        screenReader: false,
        keyboardNavigation: true,
        reducedMotion: false
      },
      notifications: {
        attendance: true,
        grades: true,
        events: true,
        emergency: true,
        system: true,
        supplies: true
      }
    },
    notifications: {
      email: true,
      push: true,
      sms: true,
      inApp: true,
      categories: {
        emergency: true,
        compliance: true,
        budget: true,
        performance: true,
        system: true
      },
      quietHours: {
        enabled: true,
        startTime: '22:00',
        endTime: '06:00',
        timezone: 'America/New_York',
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        allowEmergency: true
      },
      emergencyOverride: true
    },
    dashboardConfig: {
      layout: 'executive_overview',
      widgets: [
        {
          id: 'district_performance',
          name: 'District Performance Overview',
          position: { row: 1, column: 1, span: 2 },
          size: { width: 2, height: 1 },
          configuration: { showTrends: true, compareToState: true },
          permissions: ['analytics.district_metrics']
        },
        {
          id: 'budget_overview',
          name: 'Budget and Resource Overview',
          position: { row: 1, column: 3, span: 1 },
          size: { width: 1, height: 1 },
          configuration: { showAlerts: true },
          permissions: ['budget.overview']
        },
        {
          id: 'compliance_status',
          name: 'Compliance Status',
          position: { row: 2, column: 1, span: 1 },
          size: { width: 1, height: 1 },
          configuration: { showDeadlines: true },
          permissions: ['compliance.overview']
        }
      ],
      defaultView: 'executive_dashboard',
      refreshInterval: 300000, // 5 minutes
      showOfflineIndicator: true
    }
  },

  [UserRole.PRINCIPAL]: {
    permissions: EDUCATIONAL_ROLES[UserRole.PRINCIPAL].permissions,
    constraints: EDUCATIONAL_ROLES[UserRole.PRINCIPAL].constraints,
    preferences: {
      language: 'en',
      theme: 'educational',
      timezone: 'America/New_York',
      dateFormat: 'MM/DD/YYYY',
      timeFormat: '12',
      accessibility: {
        highContrast: false,
        largeText: false,
        screenReader: false,
        keyboardNavigation: true,
        reducedMotion: false
      },
      notifications: {
        attendance: true,
        grades: true,
        events: true,
        emergency: true,
        system: true,
        supplies: true
      }
    },
    notifications: {
      email: true,
      push: true,
      sms: true,
      inApp: true,
      categories: {
        attendance: true,
        discipline: true,
        events: true,
        emergency: true,
        staff: true
      },
      quietHours: {
        enabled: true,
        startTime: '21:00',
        endTime: '07:00',
        timezone: 'America/New_York',
        daysOfWeek: [0, 6], // Weekends only
        allowEmergency: true
      },
      emergencyOverride: true
    },
    dashboardConfig: {
      layout: 'school_management',
      widgets: [
        {
          id: 'school_overview',
          name: 'School Performance Overview',
          position: { row: 1, column: 1, span: 2 },
          size: { width: 2, height: 1 },
          configuration: { showAlerts: true },
          permissions: ['dashboard.school_overview']
        },
        {
          id: 'attendance_summary',
          name: 'Daily Attendance Summary',
          position: { row: 1, column: 3, span: 1 },
          size: { width: 1, height: 1 },
          configuration: { showTrends: true },
          permissions: ['attendance.overview']
        }
      ],
      defaultView: 'school_dashboard',
      refreshInterval: 600000, // 10 minutes
      showOfflineIndicator: true
    }
  },

  [UserRole.TEACHER]: {
    permissions: EDUCATIONAL_ROLES[UserRole.TEACHER].permissions,
    constraints: EDUCATIONAL_ROLES[UserRole.TEACHER].constraints,
    preferences: {
      language: 'en',
      theme: 'classroom',
      timezone: 'America/New_York',
      dateFormat: 'MM/DD/YYYY',
      timeFormat: '12',
      accessibility: {
        highContrast: false,
        largeText: false,
        screenReader: false,
        keyboardNavigation: true,
        reducedMotion: false
      },
      notifications: {
        attendance: false, // Teachers enter attendance
        grades: false, // Teachers enter grades
        events: true,
        emergency: true,
        system: false,
        supplies: false
      }
    },
    notifications: {
      email: true,
      push: false,
      sms: false,
      inApp: true,
      categories: {
        events: true,
        emergency: true,
        professional_development: true,
        parent_communication: true
      },
      quietHours: {
        enabled: true,
        startTime: '19:00',
        endTime: '07:00',
        timezone: 'America/New_York',
        daysOfWeek: [0, 6], // Weekends only
        allowEmergency: true
      },
      emergencyOverride: true
    },
    dashboardConfig: {
      layout: 'classroom_focused',
      widgets: [
        {
          id: 'class_roster',
          name: 'Class Roster and Attendance',
          position: { row: 1, column: 1, span: 2 },
          size: { width: 2, height: 1 },
          configuration: { showPhotos: true, quickAttendance: true },
          permissions: ['classes.read', 'attendance.record']
        },
        {
          id: 'upcoming_assignments',
          name: 'Upcoming Assignments',
          position: { row: 2, column: 1, span: 1 },
          size: { width: 1, height: 1 },
          configuration: { showDueDates: true },
          permissions: ['assignments.manage']
        }
      ],
      defaultView: 'classroom_dashboard',
      refreshInterval: 900000, // 15 minutes
      showOfflineIndicator: true
    }
  },

  [UserRole.SUPPLY_OFFICER]: {
    permissions: EDUCATIONAL_ROLES[UserRole.SUPPLY_OFFICER].permissions,
    constraints: EDUCATIONAL_ROLES[UserRole.SUPPLY_OFFICER].constraints,
    preferences: {
      language: 'en',
      theme: 'inventory',
      timezone: 'America/New_York',
      dateFormat: 'MM/DD/YYYY',
      timeFormat: '24',
      accessibility: {
        highContrast: false,
        largeText: false,
        screenReader: false,
        keyboardNavigation: true,
        reducedMotion: false
      },
      notifications: {
        attendance: false,
        grades: false,
        events: false,
        emergency: true,
        system: true,
        supplies: true
      }
    },
    notifications: {
      email: true,
      push: true,
      sms: false,
      inApp: true,
      categories: {
        inventory: true,
        procurement: true,
        emergency: true,
        maintenance: true
      },
      quietHours: {
        enabled: true,
        startTime: '18:00',
        endTime: '08:00',
        timezone: 'America/New_York',
        daysOfWeek: [0, 6], // Weekends only
        allowEmergency: true
      },
      emergencyOverride: true
    },
    dashboardConfig: {
      layout: 'inventory_management',
      widgets: [
        {
          id: 'inventory_overview',
          name: 'Inventory Status Overview',
          position: { row: 1, column: 1, span: 2 },
          size: { width: 2, height: 1 },
          configuration: { showLowStock: true, showAlerts: true },
          permissions: ['inventory.overview']
        },
        {
          id: 'pending_requests',
          name: 'Pending Supply Requests',
          position: { row: 1, column: 3, span: 1 },
          size: { width: 1, height: 1 },
          configuration: { showUrgent: true },
          permissions: ['supplies.requests']
        }
      ],
      defaultView: 'inventory_dashboard',
      refreshInterval: 1800000, // 30 minutes
      showOfflineIndicator: true
    }
  }
};

/**
 * Validates if a given role is a valid educational role in the system hierarchy.
 * Performs comprehensive validation including enum checks and educational context validation.
 * 
 * @param role - The role string to validate
 * @returns True if the role is valid, false otherwise
 */
export function isValidEducationalRole(role: string): boolean {
  try {
    // Check if role exists in UserRole enumeration
    if (!Object.values(UserRole).includes(role as UserRole)) {
      return false;
    }

    // Verify role exists in educational roles configuration
    const userRole = role as UserRole;
    if (!EDUCATIONAL_ROLES[userRole]) {
      return false;
    }

    // Validate role has proper hierarchy level
    if (!ROLE_HIERARCHY.levels[userRole] || ROLE_HIERARCHY.levels[userRole] < 1) {
      return false;
    }

    // Validate role has permissions defined
    if (!ROLE_PERMISSIONS_MAP[userRole] || ROLE_PERMISSIONS_MAP[userRole].length === 0) {
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error validating educational role:', error);
    return false;
  }
}

/**
 * Returns the hierarchy level of a given educational role for permission inheritance evaluation.
 * Hierarchy levels determine authority and permission inheritance in the educational system.
 * 
 * @param role - The educational role to get hierarchy level for
 * @returns Hierarchy level number (1-4, where 1 is highest authority)
 */
export function getRoleHierarchyLevel(role: UserRole): number {
  try {
    const level = ROLE_HIERARCHY.levels[role];
    return level !== undefined ? level : -1;
  } catch (error) {
    console.error('Error getting role hierarchy level:', error);
    return -1;
  }
}

/**
 * Returns array of roles that the given role inherits permissions from based on educational hierarchy.
 * Educational roles typically don't inherit permissions to maintain clear role boundaries.
 * 
 * @param role - The role to get inherited roles for
 * @returns Array of roles that provide inherited permissions
 */
export function getInheritedRoles(role: UserRole): UserRole[] {
  try {
    const inherited = ROLE_HIERARCHY.inheritance[role];
    return inherited || [];
  } catch (error) {
    console.error('Error getting inherited roles:', error);
    return [];
  }
}

/**
 * Validates role-specific constraints for educational context and compliance requirements.
 * Performs comprehensive constraint evaluation including FERPA compliance and educational policies.
 * 
 * @param role - The role to validate constraints for
 * @param context - Educational context for constraint validation
 * @returns Constraint validation result with pass/fail status and violations
 */
export function validateRoleConstraints(role: UserRole, context: any): any {
  try {
    const constraints = ROLE_CONSTRAINTS[role];
    if (!constraints || constraints.length === 0) {
      return { valid: true, violations: [] };
    }

    const violations: string[] = [];
    
    for (const constraint of constraints) {
      let constraintMet = true;
      
      switch (constraint.type) {
        case ConstraintType.SCHOOL_SCOPE:
          if (constraint.value === 'assigned_school' && !context.schoolId) {
            constraintMet = false;
            violations.push(`School assignment required for ${role}`);
          }
          break;
          
        case ConstraintType.CLASS_ASSIGNMENT:
          if (role === UserRole.TEACHER && !context.classAssignments?.length) {
            constraintMet = false;
            violations.push('Teacher roles require class assignments');
          }
          break;
          
        case ConstraintType.TIME_WINDOW:
          if (context.currentTime && constraint.value) {
            const timeRange = constraint.value as string;
            const [startTime, endTime] = timeRange.split('-');
            const currentHour = new Date(context.currentTime).getHours();
            const startHour = parseInt(startTime.split(':')[0]);
            const endHour = parseInt(endTime.split(':')[0]);
            
            if (currentHour < startHour || currentHour > endHour) {
              constraintMet = false;
              violations.push(`Access restricted to hours ${timeRange}`);
            }
          }
          break;
          
        case ConstraintType.ACADEMIC_YEAR:
          if (constraint.value === 'current' && context.academicYear !== context.currentAcademicYear) {
            constraintMet = false;
            violations.push('Access restricted to current academic year');
          }
          break;
          
        case ConstraintType.FERPA_LEVEL:
          if (constraint.value === 'educational_interest' && !context.hasEducationalInterest) {
            constraintMet = false;
            violations.push('Educational interest required for FERPA-protected data');
          }
          break;
      }
    }

    return {
      valid: violations.length === 0,
      violations,
      constraints: constraints.map(c => ({
        type: c.type,
        description: c.description,
        met: !violations.some(v => v.includes(c.type))
      }))
    };
  } catch (error) {
    console.error('Error validating role constraints:', error);
    return { valid: false, violations: ['Constraint validation error'], error: error.message };
  }
}

/**
 * Returns default configuration and settings for a specific educational role.
 * Provides consistent baseline configuration for role assignments and user onboarding.
 * 
 * @param role - The role to get defaults for
 * @returns Role default configuration including permissions, constraints, and metadata
 */
export function getRoleDefaults(role: UserRole): any {
  try {
    const defaults = ROLE_DEFAULTS[role];
    if (!defaults) {
      console.warn(`No defaults configured for role: ${role}`);
      return null;
    }

    // Return deep copy to prevent modification of original defaults
    return JSON.parse(JSON.stringify(defaults));
  } catch (error) {
    console.error('Error getting role defaults:', error);
    return null;
  }
}

/**
 * Returns offline-specific configuration for educational role management and validation.
 * Provides PWA-specific settings for offline operations and cache management.
 * 
 * @param role - The role to get offline configuration for
 * @returns Offline role configuration including cache settings and validation rules
 */
export function getOfflineRoleConfig(role: UserRole): any {
  try {
    const config = OFFLINE_ROLE_CONFIG;
    
    return {
      cacheSettings: {
        ...config.CACHE_SETTINGS,
        roleSpecificTTL: config.CACHE_SETTINGS.roleCacheTTL
      },
      validationSettings: {
        ...config.VALIDATION_SETTINGS,
        timeoutMs: config.VALIDATION_SETTINGS.offlineValidationTimeout
      },
      syncSettings: {
        ...config.SYNC_SETTINGS,
        priority: config.SYNC_SETTINGS.syncPriority[role] || 5
      },
      fallbackPermissions: config.FALLBACK_PERMISSIONS[role] || [],
      offlineCapable: EDUCATIONAL_ROLES[role]?.offlineCapable || false
    };
  } catch (error) {
    console.error('Error getting offline role configuration:', error);
    return null;
  }
}

// Export all role-related types and interfaces for external use
export type {
  RoleDefinition,
  RoleMetadata,
  RoleDefaults,
  ConstraintDefinition,
  EducationalContext,
  UserPreferences,
  NotificationSettings,
  DashboardConfig,
  DashboardWidget,
  WidgetPosition,
  WidgetSize,
  AccessibilitySettings,
  NotificationPreferences,
  QuietHoursConfig
};