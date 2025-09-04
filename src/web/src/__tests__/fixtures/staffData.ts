/**
 * Comprehensive test fixture data for staff and human resources management testing
 * in the School Management System PWA. Provides realistic mock staff data including
 * diverse educational roles, professional qualifications, role assignments, performance
 * evaluations, and career development tracking.
 * 
 * Supports offline-first testing, sync conflict resolution, RBAC validation, and
 * educational compliance testing with comprehensive coverage of staff lifecycle
 * management from hiring to retirement.
 * 
 * @fileoverview Staff test fixtures for PWA educational management system
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import {
  Staff,
  StaffPersonalInfo,
  EmploymentInfo,
  RoleAssignment,
  SubjectAssignment,
  StaffStatus,
  Department,
  EmploymentType,
  QualificationLevel,
  Qualification,
  ProfessionalDevelopment,
  PerformanceEvaluation,
  EmergencyContact,
  Reference,
  ContractDetails,
  PayrollInfo,
  BenefitsInfo,
  CertificationStatus,
  TrainingRecord,
  ProfessionalGoal,
  DisciplinaryRecord,
  Address,
  BaseEntity
} from '../../types/staff';

import {
  UserRole,
  Permission,
  PermissionAction,
  PermissionResource,
  AuthToken,
  ComplianceLevel
} from '../../types/auth';

import {
  SyncStatus,
  SyncOperation,
  SyncConflictData,
  ConflictResolutionStrategy,
  ConflictType,
  SyncPriority,
  SyncBatch,
  ConflictMetadata,
  DataVersion
} from '../../types/sync';

import {
  STAFF_VALIDATION,
  EDUCATIONAL_COMPLIANCE,
  VALIDATION_MESSAGES,
  REGEX_PATTERNS
} from '../../constants/validation';

import {
  EDUCATIONAL_ROLES,
  ROLE_PERMISSIONS_MAP,
  ROLE_CONSTRAINTS,
  getRoleDefaults,
  isValidEducationalRole
} from '../../constants/roles';

// Global test constants for consistent data generation
export const MOCK_ACADEMIC_YEAR = '2024-2025';
export const MOCK_SCHOOL_ID = 'TEST_SCHOOL_001';
export const STAFF_ID_PREFIX = 'STF';
export const EMPLOYEE_ID_PREFIX = 'EMP';
export const MOCK_DISTRICT_ID = 'DIST_001';
export const DEFAULT_HIRE_DATE = new Date('2020-08-15');

// Subject arrays for realistic teacher assignments
export const ELEMENTARY_SUBJECTS = ['Mathematics', 'English Language Arts', 'Science', 'Social Studies', 'Reading'];
export const SECONDARY_SUBJECTS = ['Algebra', 'Biology', 'World History', 'English Literature', 'Chemistry', 'Physics'];
export const SPECIAL_ED_SUBJECTS = ['Special Education', 'Resource Room', 'Life Skills', 'Adaptive PE'];

// Mock class assignments to avoid circular dependencies
export const MOCK_CLASS_ASSIGNMENTS = {
  elementary: ['CLS001', 'CLS002', 'CLS003'],
  middleSchool: ['CLS004', 'CLS005', 'CLS006'],
  highSchool: ['CLS007', 'CLS008', 'CLS009'],
  specialEd: ['CLS010', 'CLS011']
};

// Staff ID counter for unique ID generation
let staffIdCounter = 1;

/**
 * Creates local class assignment references for staff without importing from classData.
 * This helper function prevents circular dependencies while providing realistic class assignments.
 * 
 * @param role - Staff role to determine appropriate class assignments
 * @param gradeLevel - Grade level for class assignment filtering
 * @returns Array of class ID strings for staff assignment
 */
export function createLocalClassAssignments(role: UserRole, gradeLevel?: string): string[] {
  const assignments: string[] = [];

  switch (role) {
    case UserRole.PRINCIPAL:
      // Principal has oversight of all classes
      assignments.push(
        ...MOCK_CLASS_ASSIGNMENTS.elementary,
        ...MOCK_CLASS_ASSIGNMENTS.middleSchool,
        ...MOCK_CLASS_ASSIGNMENTS.highSchool,
        ...MOCK_CLASS_ASSIGNMENTS.specialEd
      );
      break;

    case UserRole.TEACHER:
      if (gradeLevel === 'Elementary') {
        assignments.push(...MOCK_CLASS_ASSIGNMENTS.elementary);
      } else if (gradeLevel === 'Middle') {
        assignments.push(...MOCK_CLASS_ASSIGNMENTS.middleSchool);
      } else if (gradeLevel === 'High') {
        assignments.push(...MOCK_CLASS_ASSIGNMENTS.highSchool);
      } else {
        assignments.push(MOCK_CLASS_ASSIGNMENTS.elementary[0]); // Default assignment
      }
      break;

    case UserRole.SUPPLY_OFFICER:
      // Supply officer has access to all facilities for inventory management
      assignments.push(
        ...MOCK_CLASS_ASSIGNMENTS.elementary,
        ...MOCK_CLASS_ASSIGNMENTS.middleSchool,
        ...MOCK_CLASS_ASSIGNMENTS.highSchool
      );
      break;

    case UserRole.DISTRICT_ADMIN:
      // District admin has system-wide access
      assignments.push(
        ...MOCK_CLASS_ASSIGNMENTS.elementary,
        ...MOCK_CLASS_ASSIGNMENTS.middleSchool,
        ...MOCK_CLASS_ASSIGNMENTS.highSchool,
        ...MOCK_CLASS_ASSIGNMENTS.specialEd
      );
      break;

    default:
      assignments.push(MOCK_CLASS_ASSIGNMENTS.elementary[0]); // Fallback
  }

  return assignments;
}

/**
 * Generates a unique staff ID with educational format (STF + sequential number).
 * Ensures each staff member has a unique identifier for testing purposes.
 * 
 * @returns Unique staff ID string
 */
function generateStaffId(): string {
  const id = `${STAFF_ID_PREFIX}${String(staffIdCounter).padStart(3, '0')}`;
  staffIdCounter++;
  return id;
}

/**
 * Generates a unique employee ID with educational format (EMP + sequential number).
 * Creates realistic employee identification numbers for HR management testing.
 * 
 * @returns Unique employee ID string
 */
function generateEmployeeId(): string {
  return `${EMPLOYEE_ID_PREFIX}${String(Math.floor(Math.random() * 9000) + 1000)}`;
}

/**
 * Creates realistic staff personal information with diverse demographics.
 * Generates comprehensive personal data including contact information and addresses.
 * 
 * @param overrides - Optional overrides for personal information
 * @returns Complete StaffPersonalInfo object
 */
function createMockPersonalInfo(overrides: Partial<StaffPersonalInfo> = {}): StaffPersonalInfo {
  const firstNames = ['John', 'Jane', 'Michael', 'Sarah', 'David', 'Lisa', 'Robert', 'Maria', 'James', 'Jennifer'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];
  
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  
  const address: Address = {
    street: `${Math.floor(Math.random() * 9999) + 1} ${['Oak', 'Pine', 'Maple', 'Cedar'][Math.floor(Math.random() * 4)]} Street`,
    city: ['Springfield', 'Franklin', 'Georgetown', 'Madison'][Math.floor(Math.random() * 4)],
    state: ['MA', 'VA', 'TX', 'CA'][Math.floor(Math.random() * 4)],
    zipCode: String(Math.floor(Math.random() * 90000) + 10000),
    country: 'United States'
  };

  return {
    firstName,
    lastName,
    middleName: Math.random() > 0.7 ? ['Anne', 'Lee', 'Marie', 'James'][Math.floor(Math.random() * 4)] : undefined,
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${MOCK_SCHOOL_ID.toLowerCase()}.edu`,
    phone: `+1${Math.floor(Math.random() * 900) + 100}${Math.floor(Math.random() * 900) + 100}${Math.floor(Math.random() * 9000) + 1000}`,
    alternatePhone: Math.random() > 0.6 ? `+1${Math.floor(Math.random() * 900) + 100}${Math.floor(Math.random() * 900) + 100}${Math.floor(Math.random() * 9000) + 1000}` : undefined,
    address,
    dateOfBirth: new Date(1970 + Math.floor(Math.random() * 30), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
    gender: ['Male', 'Female', 'Other'][Math.floor(Math.random() * 3)],
    ethnicity: ['Hispanic/Latino', 'White', 'Black/African American', 'Asian', 'Native American', 'Other'][Math.floor(Math.random() * 6)],
    socialSecurityNumber: `***-**-${Math.floor(Math.random() * 9000) + 1000}`, // Masked for privacy
    emergencyContact: {
      name: `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`,
      relationship: ['Spouse', 'Parent', 'Sibling', 'Friend'][Math.floor(Math.random() * 4)],
      phone: `+1${Math.floor(Math.random() * 900) + 100}${Math.floor(Math.random() * 900) + 100}${Math.floor(Math.random() * 9000) + 1000}`,
      email: `emergency.contact@example.com`
    },
    ...overrides
  };
}

/**
 * Creates realistic employment information with hire dates and department assignments.
 * Generates comprehensive employment data for HR management and payroll testing.
 * 
 * @param role - Primary role for the staff member
 * @param overrides - Optional overrides for employment information
 * @returns Complete EmploymentInfo object
 */
function createMockEmploymentInfo(role: UserRole, overrides: Partial<EmploymentInfo> = {}): EmploymentInfo {
  const hireDate = new Date(DEFAULT_HIRE_DATE);
  hireDate.setMonth(hireDate.getMonth() + Math.floor(Math.random() * 48)); // Vary hire date within 4 years

  // Determine department based on role
  let department: Department;
  switch (role) {
    case UserRole.DISTRICT_ADMIN:
    case UserRole.PRINCIPAL:
      department = Department.ADMINISTRATION;
      break;
    case UserRole.TEACHER:
      department = [Department.ELEMENTARY, Department.MIDDLE_SCHOOL, Department.HIGH_SCHOOL][Math.floor(Math.random() * 3)];
      break;
    case UserRole.SUPPLY_OFFICER:
      department = Department.ADMINISTRATION; // Support services under administration
      break;
    default:
      department = Department.ELEMENTARY;
  }

  return {
    employeeId: generateEmployeeId(),
    hireDate,
    primaryRole: role,
    department,
    employmentType: Math.random() > 0.9 ? EmploymentType.PART_TIME : EmploymentType.FULL_TIME,
    contractType: Math.random() > 0.95 ? 'substitute' : 'permanent',
    probationEndDate: Math.random() > 0.8 ? new Date(hireDate.getTime() + 90 * 24 * 60 * 60 * 1000) : undefined, // 90 days
    seniorityDate: hireDate,
    yearsOfService: Math.floor((Date.now() - hireDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000)),
    workSchedule: {
      type: 'standard',
      hoursPerWeek: 40,
      daysPerWeek: 5,
      startTime: '08:00',
      endTime: '16:00'
    },
    supervisorId: role !== UserRole.PRINCIPAL ? 'STF001' : undefined, // Principal supervises others
    ...overrides
  };
}

/**
 * Creates role assignments with educational permissions and constraints.
 * Generates comprehensive RBAC assignments for testing authorization scenarios.
 * 
 * @param role - Primary educational role
 * @param overrides - Optional overrides for role assignment
 * @returns Array of RoleAssignment objects
 */
function createMockRoleAssignments(role: UserRole, overrides: Partial<RoleAssignment> = {}): RoleAssignment[] {
  const permissions = ROLE_PERMISSIONS_MAP[role]?.map(permissionId => ({
    id: permissionId,
    resource: permissionId.split('.')[0] as PermissionResource,
    action: permissionId.split('.')[1] as PermissionAction,
    conditions: [],
    metadata: {
      grantedBy: 'SYSTEM',
      grantedAt: new Date(),
      reason: 'Role-based assignment'
    }
  } as Permission)) || [];

  const roleAssignment: RoleAssignment = {
    roleId: role,
    roleName: EDUCATIONAL_ROLES[role]?.name || role,
    effectiveDate: new Date(),
    expirationDate: undefined, // Permanent assignment
    permissions,
    constraints: ROLE_CONSTRAINTS[role] || [],
    isActive: true,
    isPrimary: true,
    assignedBy: 'ADMIN_001',
    assignedAt: new Date(),
    metadata: {
      reason: 'Standard role assignment',
      approvalRequired: false,
      complianceLevel: EDUCATIONAL_ROLES[role]?.complianceLevel || ComplianceLevel.GENERAL
    },
    ...overrides
  };

  return [roleAssignment];
}

/**
 * Creates subject assignments appropriate for teacher roles with realistic workloads.
 * Generates comprehensive subject assignments for academic teaching scenarios.
 * 
 * @param role - Staff role to determine subject assignments
 * @param gradeLevel - Grade level for subject filtering
 * @param overrides - Optional overrides for subject assignments
 * @returns Array of SubjectAssignment objects
 */
function createMockSubjectAssignments(role: UserRole, gradeLevel?: string, overrides: Partial<SubjectAssignment> = {}): SubjectAssignment[] {
  if (role !== UserRole.TEACHER) {
    return []; // Only teachers have subject assignments
  }

  const subjects = gradeLevel === 'Elementary' ? ELEMENTARY_SUBJECTS : 
                  gradeLevel === 'High' ? SECONDARY_SUBJECTS : ELEMENTARY_SUBJECTS;

  const assignmentCount = Math.floor(Math.random() * 3) + 1; // 1-3 subjects
  const selectedSubjects = subjects.slice(0, assignmentCount);

  return selectedSubjects.map(subject => ({
    subjectId: `SUBJ_${subject.replace(/\s+/g, '_').toUpperCase()}`,
    subjectName: subject,
    gradeLevel: gradeLevel || 'Elementary',
    qualificationLevel: Math.random() > 0.3 ? QualificationLevel.QUALIFIED : QualificationLevel.HIGHLY_QUALIFIED,
    certificationRequired: true,
    workload: Math.floor(Math.random() * 30) + 10, // 10-40% workload
    classAssignments: createLocalClassAssignments(UserRole.TEACHER, gradeLevel),
    academicYear: MOCK_ACADEMIC_YEAR,
    semester: 'Full Year',
    isLeadTeacher: Math.random() > 0.8,
    collaborativeTeachers: Math.random() > 0.7 ? [generateStaffId()] : [],
    ...overrides
  }));
}

/**
 * Creates educational qualifications and certifications for staff members.
 * Generates realistic qualifications based on role requirements and specializations.
 * 
 * @param role - Staff role to determine appropriate qualifications
 * @param overrides - Optional overrides for qualifications
 * @returns Array of Qualification objects
 */
function createMockQualifications(role: UserRole, overrides: Partial<Qualification> = {}): Qualification[] {
  const qualifications: Qualification[] = [];

  // Base educational requirements
  const bachelorsDegree: Qualification = {
    id: `QUAL_BACHELOR_${Date.now()}`,
    type: 'degree',
    name: 'Bachelor of Arts in Education',
    institution: ['State University', 'Teachers College', 'Education University'][Math.floor(Math.random() * 3)],
    yearEarned: 2010 + Math.floor(Math.random() * 14),
    gpa: 3.0 + Math.random() * 1.0, // 3.0-4.0 GPA
    major: 'Education',
    isValid: true,
    expirationDate: undefined,
    certificationNumber: `CERT_${Math.floor(Math.random() * 1000000)}`,
    issuingAuthority: 'State Department of Education'
  };
  qualifications.push(bachelorsDegree);

  // Role-specific qualifications
  switch (role) {
    case UserRole.DISTRICT_ADMIN:
      qualifications.push({
        id: `QUAL_DOCTORATE_${Date.now()}`,
        type: 'degree',
        name: 'Doctor of Education (Ed.D.)',
        institution: 'State University',
        yearEarned: 2018 + Math.floor(Math.random() * 6),
        gpa: 3.5 + Math.random() * 0.5,
        major: 'Educational Leadership',
        isValid: true,
        certificationNumber: `CERT_DOC_${Math.floor(Math.random() * 1000000)}`,
        issuingAuthority: 'State Department of Education'
      });
      break;

    case UserRole.PRINCIPAL:
      qualifications.push({
        id: `QUAL_MASTERS_${Date.now()}`,
        type: 'degree',
        name: 'Master of Educational Leadership',
        institution: 'State University',
        yearEarned: 2015 + Math.floor(Math.random() * 9),
        gpa: 3.3 + Math.random() * 0.7,
        major: 'Educational Leadership',
        isValid: true,
        certificationNumber: `CERT_MEL_${Math.floor(Math.random() * 1000000)}`,
        issuingAuthority: 'State Department of Education'
      });
      break;

    case UserRole.TEACHER:
      qualifications.push({
        id: `QUAL_TEACHING_${Date.now()}`,
        type: 'certification',
        name: 'Teaching License',
        institution: 'State Department of Education',
        yearEarned: 2012 + Math.floor(Math.random() * 12),
        isValid: true,
        expirationDate: new Date(Date.now() + 3 * 365 * 24 * 60 * 60 * 1000), // 3 years
        certificationNumber: `TEACH_${Math.floor(Math.random() * 1000000)}`,
        issuingAuthority: 'State Department of Education'
      });
      break;

    case UserRole.SUPPLY_OFFICER:
      qualifications.push({
        id: `QUAL_INVENTORY_${Date.now()}`,
        type: 'certification',
        name: 'Certified Inventory Management Professional',
        institution: 'Professional Inventory Association',
        yearEarned: 2020 + Math.floor(Math.random() * 4),
        isValid: true,
        expirationDate: new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000), // 2 years
        certificationNumber: `INV_${Math.floor(Math.random() * 1000000)}`,
        issuingAuthority: 'Professional Inventory Association'
      });
      break;
  }

  // Add common certifications
  if (Math.random() > 0.5) {
    qualifications.push({
      id: `QUAL_FERPA_${Date.now()}`,
      type: 'training',
      name: 'FERPA Privacy Training',
      institution: MOCK_SCHOOL_ID,
      yearEarned: new Date().getFullYear(),
      isValid: true,
      expirationDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
      certificationNumber: `FERPA_${Math.floor(Math.random() * 1000000)}`,
      issuingAuthority: 'School District'
    });
  }

  return qualifications.map(qual => ({ ...qual, ...overrides }));
}

/**
 * Creates BaseEntity properties for sync and audit tracking.
 * Generates comprehensive base entity data for offline-first operations.
 * 
 * @param overrides - Optional overrides for base entity properties
 * @returns Complete BaseEntity object
 */
function createMockBaseEntity(overrides: Partial<BaseEntity> = {}): BaseEntity {
  const now = new Date();
  
  return {
    id: generateStaffId(),
    createdAt: now,
    updatedAt: now,
    createdBy: 'SYSTEM',
    updatedBy: 'SYSTEM',
    version: 1,
    syncStatus: SyncStatus.SYNCED,
    lastSyncAt: now,
    metadata: {
      source: 'staff_fixture',
      tenant: MOCK_SCHOOL_ID,
      academicYear: MOCK_ACADEMIC_YEAR
    },
    ...overrides
  };
}

/**
 * Factory function to create a mock Staff object with realistic educational workforce data.
 * Generates comprehensive staff objects with role assignments, qualifications, and customizable overrides.
 * 
 * @param role - The primary educational role for the staff member
 * @param overrides - Optional overrides for customizing staff data
 * @returns Complete Staff object with realistic test data and audit trail properties
 */
export function createMockStaff(role: UserRole = UserRole.TEACHER, overrides: Partial<Staff> = {}): Staff {
  const staffId = overrides.staffId || generateStaffId();
  const personalInfo = createMockPersonalInfo(overrides.personalInfo);
  const employmentInfo = createMockEmploymentInfo(role, overrides.employmentInfo);
  const roleAssignments = createMockRoleAssignments(role);
  
  const gradeLevel = employmentInfo.department === Department.ELEMENTARY ? 'Elementary' :
                    employmentInfo.department === Department.MIDDLE_SCHOOL ? 'Middle' :
                    employmentInfo.department === Department.HIGH_SCHOOL ? 'High' : 'Elementary';

  const subjectAssignments = createMockSubjectAssignments(role, gradeLevel);
  const qualifications = createMockQualifications(role);

  // Create performance evaluations
  const performanceEvaluations: PerformanceEvaluation[] = [];
  const currentYear = new Date().getFullYear();
  for (let year = currentYear - 2; year <= currentYear; year++) {
    performanceEvaluations.push({
      id: `EVAL_${staffId}_${year}`,
      evaluationPeriod: `${year}-${year + 1}`,
      evaluatorId: employmentInfo.supervisorId || 'STF001',
      overallRating: Math.floor(Math.random() * 3) + 3, // 3-5 rating
      ratings: {
        instruction: Math.floor(Math.random() * 3) + 3,
        classroomManagement: Math.floor(Math.random() * 3) + 3,
        professionalism: Math.floor(Math.random() * 3) + 3,
        collaboration: Math.floor(Math.random() * 3) + 3
      },
      goals: [
        { description: 'Improve student engagement', completed: Math.random() > 0.3 },
        { description: 'Integrate technology in lessons', completed: Math.random() > 0.4 }
      ],
      completedDate: new Date(year + 1, 5, 15), // June 15th
      comments: 'Satisfactory performance with room for growth in student engagement.'
    });
  }

  // Create professional development records
  const professionalDevelopment: ProfessionalDevelopment[] = [
    {
      id: `PD_${staffId}_001`,
      title: 'Classroom Technology Integration',
      provider: 'Educational Technology Institute',
      completionDate: new Date(2024, 2, 15),
      hours: 20,
      certificateNumber: `CERT_TECH_${Math.floor(Math.random() * 1000000)}`,
      category: 'Technology',
      isRequired: false,
      expirationDate: new Date(2027, 2, 15)
    },
    {
      id: `PD_${staffId}_002`,
      title: 'FERPA Privacy Training',
      provider: MOCK_SCHOOL_ID,
      completionDate: new Date(2024, 0, 10),
      hours: 2,
      certificateNumber: `FERPA_${Math.floor(Math.random() * 1000000)}`,
      category: 'Compliance',
      isRequired: true,
      expirationDate: new Date(2025, 0, 10)
    }
  ];

  const baseEntity = createMockBaseEntity({
    id: staffId,
    createdBy: 'HR_SYSTEM',
    updatedBy: 'HR_SYSTEM'
  });

  const staff: Staff = {
    ...baseEntity,
    staffId,
    personalInfo,
    employmentInfo,
    roleAssignments,
    subjectAssignments,
    qualifications,
    status: StaffStatus.ACTIVE,
    performanceEvaluations,
    professionalDevelopment,
    disciplinaryRecords: [], // Clean record for most staff
    workHistory: [],
    notes: [],
    documents: [],
    ...overrides
  };

  return staff;
}

/**
 * Factory function for creating principal staff members with administrative qualifications.
 * Generates principal-specific data with school-wide responsibilities and leadership credentials.
 * 
 * @param overrides - Optional overrides for customizing principal data
 * @returns Principal staff object with administrative qualifications and responsibilities
 */
export function createMockPrincipal(overrides: Partial<Staff> = {}): Staff {
  return createMockStaff(UserRole.PRINCIPAL, {
    personalInfo: {
      email: 'principal@testschool.edu',
      ...overrides.personalInfo
    },
    employmentInfo: {
      department: Department.ADMINISTRATION,
      contractType: 'permanent',
      supervisorId: undefined, // Principal reports to district
      ...overrides.employmentInfo
    },
    ...overrides
  });
}

/**
 * Factory function for creating teacher staff with subject expertise and classroom assignments.
 * Generates teacher-specific data with classroom qualifications and student assignment tracking.
 * 
 * @param gradeLevel - Grade level for teaching assignment ('Elementary', 'Middle', 'High')
 * @param subjects - Array of subjects the teacher is qualified to teach
 * @param overrides - Optional overrides for customizing teacher data
 * @returns Teacher staff object with subject-specific qualifications and classroom assignments
 */
export function createMockTeacher(
  gradeLevel: string = 'Elementary',
  subjects: string[] = ELEMENTARY_SUBJECTS.slice(0, 2),
  overrides: Partial<Staff> = {}
): Staff {
  const department = gradeLevel === 'Elementary' ? Department.ELEMENTARY :
                   gradeLevel === 'Middle' ? Department.MIDDLE_SCHOOL :
                   gradeLevel === 'High' ? Department.HIGH_SCHOOL : Department.ELEMENTARY;

  return createMockStaff(UserRole.TEACHER, {
    employmentInfo: {
      department,
      ...overrides.employmentInfo
    },
    subjectAssignments: subjects.map(subject => ({
      subjectId: `SUBJ_${subject.replace(/\s+/g, '_').toUpperCase()}`,
      subjectName: subject,
      gradeLevel,
      qualificationLevel: QualificationLevel.QUALIFIED,
      certificationRequired: true,
      workload: Math.floor(Math.random() * 20) + 20, // 20-40% workload per subject
      classAssignments: createLocalClassAssignments(UserRole.TEACHER, gradeLevel),
      academicYear: MOCK_ACADEMIC_YEAR,
      semester: 'Full Year',
      isLeadTeacher: Math.random() > 0.7,
      collaborativeTeachers: []
    })),
    ...overrides
  });
}

/**
 * Factory function for creating supply officer staff with inventory management qualifications.
 * Generates supply officer-specific data with procurement expertise and asset tracking responsibilities.
 * 
 * @param overrides - Optional overrides for customizing supply officer data
 * @returns Supply officer staff object with inventory management qualifications
 */
export function createMockSupplyOfficer(overrides: Partial<Staff> = {}): Staff {
  return createMockStaff(UserRole.SUPPLY_OFFICER, {
    personalInfo: {
      email: 'supplies@testschool.edu',
      ...overrides.personalInfo
    },
    employmentInfo: {
      department: Department.ADMINISTRATION,
      ...overrides.employmentInfo
    },
    qualifications: [
      ...createMockQualifications(UserRole.SUPPLY_OFFICER),
      {
        id: `QUAL_HAZMAT_${Date.now()}`,
        type: 'certification',
        name: 'Hazardous Materials Handling',
        institution: 'Safety Training Institute',
        yearEarned: 2023,
        isValid: true,
        expirationDate: new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000),
        certificationNumber: `HAZMAT_${Math.floor(Math.random() * 1000000)}`,
        issuingAuthority: 'Occupational Safety Administration'
      }
    ],
    ...overrides
  });
}

/**
 * Factory function for creating district administrator staff with system-wide access.
 * Generates district admin-specific data with multi-school oversight and policy management responsibilities.
 * 
 * @param overrides - Optional overrides for customizing district admin data
 * @returns District administrator staff object with system-wide permissions and oversight
 */
export function createMockDistrictAdmin(overrides: Partial<Staff> = {}): Staff {
  return createMockStaff(UserRole.DISTRICT_ADMIN, {
    personalInfo: {
      email: 'admin@district001.edu',
      ...overrides.personalInfo
    },
    employmentInfo: {
      department: Department.ADMINISTRATION,
      supervisorId: undefined, // Top-level authority
      ...overrides.employmentInfo
    },
    qualifications: [
      ...createMockQualifications(UserRole.DISTRICT_ADMIN),
      {
        id: `QUAL_POLICY_${Date.now()}`,
        type: 'certification',
        name: 'Educational Policy and Law Certification',
        institution: 'State Educational Leadership Institute',
        yearEarned: 2022,
        isValid: true,
        expirationDate: new Date(Date.now() + 3 * 365 * 24 * 60 * 60 * 1000),
        certificationNumber: `POLICY_${Math.floor(Math.random() * 1000000)}`,
        issuingAuthority: 'State Department of Education'
      }
    ],
    ...overrides
  });
}

/**
 * Factory function to create StaffConflictData for testing sync conflict resolution.
 * Generates comprehensive conflict scenarios for offline-first synchronization testing.
 * 
 * @param localStaff - Local staff data for comparison
 * @param remoteStaff - Remote staff data for comparison
 * @param conflictType - Type of conflict (personal_info, role_assignment, subject_assignment)
 * @returns Complete conflict scenario for testing sync resolution mechanisms
 */
export function createStaffConflictScenario(
  localStaff: Staff,
  remoteStaff: Staff,
  conflictType: string = 'personal_info'
): SyncConflictData {
  const conflictId = `CONFLICT_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  
  const conflictMetadata: ConflictMetadata = {
    entityType: 'staff',
    entityId: localStaff.staffId,
    conflictType: conflictType as ConflictType,
    detectedAt: new Date(),
    priority: SyncPriority.MEDIUM,
    affectedFields: [],
    educationalContext: {
      schoolId: MOCK_SCHOOL_ID,
      academicYear: MOCK_ACADEMIC_YEAR,
      userRole: localStaff.roleAssignments[0]?.roleId || UserRole.TEACHER
    },
    complianceImplications: [
      'FERPA data consistency required',
      'Staff record integrity validation needed'
    ]
  };

  // Determine affected fields based on conflict type
  switch (conflictType) {
    case 'personal_info':
      conflictMetadata.affectedFields = ['personalInfo.phone', 'personalInfo.email', 'personalInfo.address'];
      break;
    case 'role_assignment':
      conflictMetadata.affectedFields = ['roleAssignments', 'employmentInfo.primaryRole'];
      break;
    case 'subject_assignment':
      conflictMetadata.affectedFields = ['subjectAssignments'];
      break;
    case 'performance_data':
      conflictMetadata.affectedFields = ['performanceEvaluations', 'professionalDevelopment'];
      break;
  }

  const resolutionStrategy: ConflictResolutionStrategy = {
    strategy: 'manual_review', // Educational data requires careful review
    confidence: 0.7,
    reasoning: 'Staff data conflicts require manual review for FERPA compliance',
    suggestedMergeFields: conflictMetadata.affectedFields,
    requiresApproval: true,
    approvalLevel: 'principal',
    educationalJustification: 'Staff record accuracy is critical for payroll, benefits, and compliance'
  };

  const syncConflict: SyncConflictData = {
    conflictId,
    entityType: 'staff',
    entityId: localStaff.staffId,
    localVersion: {
      data: localStaff,
      version: localStaff.version || 1,
      timestamp: localStaff.updatedAt || new Date(),
      checksum: `local_${Date.now()}`
    } as DataVersion,
    remoteVersion: {
      data: remoteStaff,
      version: remoteStaff.version || 2,
      timestamp: remoteStaff.updatedAt || new Date(),
      checksum: `remote_${Date.now()}`
    } as DataVersion,
    conflictType: conflictType as ConflictType,
    detectedAt: new Date(),
    status: 'pending',
    resolutionStrategy,
    metadata: conflictMetadata,
    attempts: [],
    educationalContext: {
      requiresNotification: true,
      notificationRecipients: ['principal', 'hr_manager'],
      complianceCheck: true,
      auditTrailRequired: true
    }
  };

  return syncConflict;
}

/**
 * Generates a comprehensive set of related staff data for performance and bulk operation testing.
 * Creates realistic staff datasets with diverse roles, qualifications, and educational scenarios.
 * 
 * @param staffCount - Total number of staff members to generate
 * @param schoolType - School type ('elementary', 'middle', 'high', 'district') for role distribution
 * @returns Object containing arrays of staff, role distributions, and conflict scenarios
 */
export function generateStaffDataSet(
  staffCount: number = 50,
  schoolType: string = 'elementary'
): {
  staff: Staff[];
  roleDistribution: Record<UserRole, Staff[]>;
  conflicts: SyncConflictData[];
} {
  const staff: Staff[] = [];
  const roleDistribution: Record<UserRole, Staff[]> = {
    [UserRole.DISTRICT_ADMIN]: [],
    [UserRole.PRINCIPAL]: [],
    [UserRole.TEACHER]: [],
    [UserRole.SUPPLY_OFFICER]: []
  };
  const conflicts: SyncConflictData[] = [];

  // Define realistic role distribution for schools
  const roleRatios = {
    elementary: { principal: 1, teacher: 20, supply: 2, admin: 0 },
    middle: { principal: 1, teacher: 25, supply: 2, admin: 0 },
    high: { principal: 1, teacher: 35, supply: 3, admin: 0 },
    district: { principal: 5, teacher: 100, supply: 10, admin: 2 }
  };

  const ratios = roleRatios[schoolType] || roleRatios.elementary;
  const totalRatio = Object.values(ratios).reduce((sum, val) => sum + val, 0);

  // Calculate staff counts for each role
  const counts = {
    principal: Math.max(1, Math.floor((ratios.principal / totalRatio) * staffCount)),
    teacher: Math.max(1, Math.floor((ratios.teacher / totalRatio) * staffCount)),
    supply: Math.max(1, Math.floor((ratios.supply / totalRatio) * staffCount)),
    admin: Math.floor((ratios.admin / totalRatio) * staffCount)
  };

  // Generate district admins if applicable
  for (let i = 0; i < counts.admin; i++) {
    const districtAdmin = createMockDistrictAdmin();
    staff.push(districtAdmin);
    roleDistribution[UserRole.DISTRICT_ADMIN].push(districtAdmin);
  }

  // Generate principals
  for (let i = 0; i < counts.principal; i++) {
    const principal = createMockPrincipal();
    staff.push(principal);
    roleDistribution[UserRole.PRINCIPAL].push(principal);
  }

  // Generate teachers with diverse assignments
  for (let i = 0; i < counts.teacher; i++) {
    const gradeLevel = schoolType === 'elementary' ? 'Elementary' :
                      schoolType === 'middle' ? 'Middle' :
                      schoolType === 'high' ? 'High' : 'Elementary';
    
    const subjects = gradeLevel === 'Elementary' ? 
      ELEMENTARY_SUBJECTS.slice(0, Math.floor(Math.random() * 3) + 1) :
      SECONDARY_SUBJECTS.slice(0, Math.floor(Math.random() * 2) + 1);

    const teacher = createMockTeacher(gradeLevel, subjects);
    staff.push(teacher);
    roleDistribution[UserRole.TEACHER].push(teacher);
  }

  // Generate supply officers
  for (let i = 0; i < counts.supply; i++) {
    const supplyOfficer = createMockSupplyOfficer();
    staff.push(supplyOfficer);
    roleDistribution[UserRole.SUPPLY_OFFICER].push(supplyOfficer);
  }

  // Generate some conflict scenarios for testing (5% of staff)
  const conflictCount = Math.floor(staff.length * 0.05);
  for (let i = 0; i < conflictCount; i++) {
    const baseStaff = staff[Math.floor(Math.random() * staff.length)];
    const conflictStaff = { ...baseStaff };
    
    // Modify some fields to create conflicts
    conflictStaff.personalInfo.phone = '+19999999999';
    conflictStaff.version = (conflictStaff.version || 1) + 1;
    conflictStaff.updatedAt = new Date();

    const conflict = createStaffConflictScenario(
      baseStaff,
      conflictStaff,
      ['personal_info', 'role_assignment', 'subject_assignment'][Math.floor(Math.random() * 3)]
    );
    conflicts.push(conflict);
  }

  return {
    staff,
    roleDistribution,
    conflicts
  };
}

// Pre-generated mock staff objects for common testing scenarios

/**
 * Mock principal staff member for testing administrative workflows and school-wide management features.
 */
export const mockStaffPrincipal = createMockPrincipal({
  staffId: 'STF001',
  personalInfo: {
    firstName: 'Dr. Margaret',
    lastName: 'Johnson',
    email: 'margaret.johnson@testschool.edu',
    phone: '+15551234567'
  }
});

/**
 * Mock elementary teacher for testing K-5 educational workflows and primary education features.
 */
export const mockStaffElementaryTeacher = createMockTeacher('Elementary', ['Mathematics', 'Reading'], {
  staffId: 'STF002',
  personalInfo: {
    firstName: 'Sarah',
    lastName: 'Williams',
    email: 'sarah.williams@testschool.edu',
    phone: '+15551234568'
  }
});

/**
 * Mock middle school teacher for testing grades 6-8 subject-specific teaching and departmental workflows.
 */
export const mockStaffMiddleSchoolTeacher = createMockTeacher('Middle', ['Biology', 'Earth Science'], {
  staffId: 'STF003',
  personalInfo: {
    firstName: 'Michael',
    lastName: 'Davis',
    email: 'michael.davis@testschool.edu',
    phone: '+15551234569'
  }
});

/**
 * Mock high school teacher for testing grades 9-12 advanced coursework and college preparation features.
 */
export const mockStaffHighSchoolTeacher = createMockTeacher('High', ['Chemistry', 'Physics'], {
  staffId: 'STF004',
  personalInfo: {
    firstName: 'Jennifer',
    lastName: 'Martinez',
    email: 'jennifer.martinez@testschool.edu',
    phone: '+15551234570'
  }
});

/**
 * Mock special education teacher for testing IDEA compliance, IEP management, and specialized services.
 */
export const mockStaffSpecialEducationTeacher = createMockTeacher('Elementary', SPECIAL_ED_SUBJECTS, {
  staffId: 'STF005',
  personalInfo: {
    firstName: 'Lisa',
    lastName: 'Anderson',
    email: 'lisa.anderson@testschool.edu',
    phone: '+15551234571'
  },
  qualifications: [
    ...createMockQualifications(UserRole.TEACHER),
    {
      id: 'QUAL_SPECIAL_ED_001',
      type: 'certification',
      name: 'Special Education Teaching License',
      institution: 'State Department of Education',
      yearEarned: 2020,
      isValid: true,
      expirationDate: new Date(Date.now() + 3 * 365 * 24 * 60 * 60 * 1000),
      certificationNumber: 'SPED_12345',
      issuingAuthority: 'State Department of Education'
    }
  ]
});

/**
 * Mock supply officer for testing inventory management workflows and resource allocation features.
 */
export const mockStaffSupplyOfficer = createMockSupplyOfficer({
  staffId: 'STF006',
  personalInfo: {
    firstName: 'Robert',
    lastName: 'Thompson',
    email: 'robert.thompson@testschool.edu',
    phone: '+15551234572'
  }
});

/**
 * Mock district administrator for testing system-wide management and multi-school oversight features.
 */
export const mockStaffDistrictAdmin = createMockDistrictAdmin({
  staffId: 'STF007',
  personalInfo: {
    firstName: 'Dr. Patricia',
    lastName: 'Brown',
    email: 'patricia.brown@district001.edu',
    phone: '+15551234573'
  }
});

/**
 * Mock substitute teacher for testing temporary assignments and flexible staffing workflows.
 */
export const mockStaffSubstituteTeacher = createMockTeacher('Elementary', ['General Elementary'], {
  staffId: 'STF008',
  personalInfo: {
    firstName: 'Mark',
    lastName: 'Wilson',
    email: 'mark.wilson@testschool.edu',
    phone: '+15551234574'
  },
  employmentInfo: {
    employeeId: 'EMP_SUB_001',
    hireDate: new Date(2024, 0, 15),
    primaryRole: UserRole.TEACHER,
    department: Department.ELEMENTARY,
    employmentType: EmploymentType.SUBSTITUTE,
    contractType: 'substitute'
  }
});

/**
 * Mock retired teacher for testing staff lifecycle management and historical record maintenance.
 */
export const mockStaffRetiredTeacher = createMockTeacher('High', ['Mathematics'], {
  staffId: 'STF009',
  personalInfo: {
    firstName: 'Dorothy',
    lastName: 'Garcia',
    email: 'dorothy.garcia@retired.edu',
    phone: '+15551234575'
  },
  status: StaffStatus.RETIRED,
  employmentInfo: {
    employeeId: 'EMP_RET_001',
    hireDate: new Date(1990, 7, 20),
    primaryRole: UserRole.TEACHER,
    department: Department.HIGH_SCHOOL,
    employmentType: EmploymentType.FULL_TIME,
    retirementDate: new Date(2023, 5, 30),
    yearsOfService: 33
  }
});

/**
 * Mock staff member on leave for testing leave management and temporary status workflows.
 */
export const mockStaffOnLeave = createMockTeacher('Middle', ['Social Studies'], {
  staffId: 'STF010',
  personalInfo: {
    firstName: 'Amanda',
    lastName: 'Rodriguez',
    email: 'amanda.rodriguez@testschool.edu',
    phone: '+15551234576'
  },
  status: StaffStatus.ON_LEAVE,
  employmentInfo: {
    employeeId: 'EMP_LEAVE_001',
    hireDate: new Date(2019, 7, 15),
    primaryRole: UserRole.TEACHER,
    department: Department.MIDDLE_SCHOOL,
    employmentType: EmploymentType.FULL_TIME,
    leaveStartDate: new Date(2024, 2, 1),
    leaveEndDate: new Date(2024, 5, 30),
    leaveType: 'maternity'
  }
});

// Conflict scenario test data

/**
 * Mock role assignment conflict for testing sync resolution in staff role and permission changes.
 */
export const mockStaffConflictRoleAssignment = createStaffConflictScenario(
  mockStaffElementaryTeacher,
  {
    ...mockStaffElementaryTeacher,
    roleAssignments: [
      ...mockStaffElementaryTeacher.roleAssignments,
      {
        roleId: UserRole.SUPPLY_OFFICER,
        roleName: 'Supply Officer',
        effectiveDate: new Date(),
        permissions: ROLE_PERMISSIONS_MAP[UserRole.SUPPLY_OFFICER]?.map(permissionId => ({
          id: permissionId,
          resource: permissionId.split('.')[0] as PermissionResource,
          action: permissionId.split('.')[1] as PermissionAction,
          conditions: [],
          metadata: {
            grantedBy: 'PRINCIPAL_001',
            grantedAt: new Date(),
            reason: 'Additional responsibilities'
          }
        } as Permission)) || [],
        constraints: [],
        isActive: true,
        isPrimary: false,
        assignedBy: 'PRINCIPAL_001',
        assignedAt: new Date()
      }
    ],
    version: 2
  },
  'role_assignment'
);

/**
 * Mock subject assignment conflict for testing sync resolution in teacher-subject relationship changes.
 */
export const mockStaffConflictSubjectAssignment = createStaffConflictScenario(
  mockStaffMiddleSchoolTeacher,
  {
    ...mockStaffMiddleSchoolTeacher,
    subjectAssignments: [
      {
        subjectId: 'SUBJ_ADVANCED_BIOLOGY',
        subjectName: 'Advanced Biology',
        gradeLevel: 'High',
        qualificationLevel: QualificationLevel.HIGHLY_QUALIFIED,
        certificationRequired: true,
        workload: 40,
        classAssignments: ['CLS007', 'CLS008'],
        academicYear: MOCK_ACADEMIC_YEAR,
        semester: 'Full Year',
        isLeadTeacher: true,
        collaborativeTeachers: []
      }
    ],
    version: 2
  },
  'subject_assignment'
);

/**
 * Mock personal information conflict for testing sync resolution in staff profile updates.
 */
export const mockStaffConflictPersonalInfo = createStaffConflictScenario(
  mockStaffPrincipal,
  {
    ...mockStaffPrincipal,
    personalInfo: {
      ...mockStaffPrincipal.personalInfo,
      phone: '+15559876543',
      email: 'margaret.johnson.new@testschool.edu',
      address: {
        ...mockStaffPrincipal.personalInfo.address,
        street: '456 New Principal Drive'
      }
    },
    version: 2
  },
  'personal_info'
);

// Organized staff data collections

/**
 * Staff data organized by educational role for testing RBAC scenarios and role-specific workflows.
 */
export const staffByRole: Record<UserRole, Staff[]> = {
  [UserRole.DISTRICT_ADMIN]: [mockStaffDistrictAdmin],
  [UserRole.PRINCIPAL]: [mockStaffPrincipal],
  [UserRole.TEACHER]: [
    mockStaffElementaryTeacher,
    mockStaffMiddleSchoolTeacher,
    mockStaffHighSchoolTeacher,
    mockStaffSpecialEducationTeacher,
    mockStaffSubstituteTeacher,
    mockStaffRetiredTeacher,
    mockStaffOnLeave
  ],
  [UserRole.SUPPLY_OFFICER]: [mockStaffSupplyOfficer]
};

/**
 * Comprehensive array of mock staff representing diverse educational roles and scenarios.
 * Suitable for bulk operations and performance testing.
 */
export const mockStaffDataset: Staff[] = [
  mockStaffPrincipal,
  mockStaffElementaryTeacher,
  mockStaffMiddleSchoolTeacher,
  mockStaffHighSchoolTeacher,
  mockStaffSpecialEducationTeacher,
  mockStaffSupplyOfficer,
  mockStaffDistrictAdmin,
  mockStaffSubstituteTeacher,
  mockStaffRetiredTeacher,
  mockStaffOnLeave
];

/**
 * Array of invalid staff data for testing validation rules, error handling, and data integrity scenarios.
 */
export const mockInvalidStaffData: Partial<Staff>[] = [
  {
    // Missing required staffId
    personalInfo: {
      firstName: 'Invalid',
      lastName: 'Staff',
      email: 'invalid.email', // Invalid email format
      phone: '123', // Invalid phone format
      address: {
        street: '',
        city: '',
        state: '',
        zipCode: '',
        country: ''
      }
    }
  },
  {
    staffId: 'INVALID_ID',
    personalInfo: {
      firstName: '', // Empty required field
      lastName: 'Test',
      email: 'test@example.com',
      phone: '+15551234567',
      address: {
        street: '123 Test St',
        city: 'Test City',
        state: 'TS',
        zipCode: '12345',
        country: 'United States'
      }
    },
    roleAssignments: [], // Missing required role assignments
    status: 'INVALID_STATUS' as StaffStatus // Invalid status
  },
  {
    staffId: 'STF999',
    personalInfo: {
      firstName: 'Test',
      lastName: 'Staff',
      email: 'test@example.com',
      phone: '+15551234567',
      dateOfBirth: new Date(2010, 0, 1), // Too young for employment
      address: {
        street: '123 Test St',
        city: 'Test City',
        state: 'TS',
        zipCode: '12345',
        country: 'United States'
      }
    },
    employmentInfo: {
      employeeId: '',
      hireDate: new Date(2030, 0, 1), // Future hire date
      primaryRole: 'INVALID_ROLE' as UserRole,
      department: 'INVALID_DEPT' as Department,
      employmentType: EmploymentType.FULL_TIME
    }
  }
];