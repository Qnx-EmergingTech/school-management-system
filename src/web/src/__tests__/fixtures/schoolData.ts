/**
 * Comprehensive Test Fixture Data for School and Educational Institution Management Testing
 * 
 * Provides realistic mock school data including:
 * - Institutional information with comprehensive organizational structure
 * - District hierarchies supporting multi-school district management
 * - Educational compliance settings (FERPA/COPPA) with privacy protection
 * - Academic calendars with semester schedules and grading periods
 * - Facility management with building and infrastructure data
 * - Administrative structures with role-based access control
 * - Offline-first operations with sync conflict scenarios
 * - Multi-environment configuration support
 * - Performance testing datasets for bulk operations
 * 
 * Supports comprehensive school lifecycle management from establishment to closure
 * with complete audit trails and educational compliance validation.
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA, WCAG
 * @offline-support 30-day offline capability with conflict resolution
 */

// Internal Type Imports - Educational Data Models
import { 
  GradeLevel 
} from '../../types/student';

import { 
  ClassType, 
  Semester 
} from '../../types/class';

import { 
  UserRole 
} from '../../types/auth';

import { 
  SyncStatus 
} from '../../types/sync';

import { 
  FacilityType 
} from '../../types/infrastructure';

// Configuration and Validation Imports
import { 
  EDUCATIONAL_CONFIG 
} from '../../constants/config';

import { 
  STUDENT_VALIDATION 
} from '../../constants/validation';

// Utility Function Imports
import { 
  generateId 
} from '../../utils/formatting';

import { 
  getCurrentAcademicYear 
} from '../../utils/dateTime';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Mock District ID for consistent test data relationships */
export const MOCK_DISTRICT_ID = 'DIST_001';

/** Current academic year for educational test scenarios */
export const MOCK_ACADEMIC_YEAR = '2024-2025';

/** School ID prefix for consistent identifier generation */
export const SCHOOL_ID_PREFIX = 'SCH';

/** District ID prefix for consistent identifier generation */
export const DISTRICT_ID_PREFIX = 'DIST';

/** Default school enrollment capacity for realistic test scenarios */
export const DEFAULT_SCHOOL_CAPACITY = 1000;

/** Default class size for educational planning calculations */
export const DEFAULT_CLASS_SIZE = 25;

/** FERPA compliance requirement flag for educational data protection */
export const FERPA_COMPLIANCE_REQUIRED = true;

/** COPPA compliance requirement flag for students under 13 */
export const COPPA_COMPLIANCE_REQUIRED = true;

// =============================================================================
// TYPE DEFINITIONS FOR COMPREHENSIVE SCHOOL DATA
// =============================================================================

/** Complete School interface with all educational and operational attributes */
interface School {
  // Core Identification
  schoolId: string;
  schoolName: string;
  schoolType: 'Elementary' | 'Middle' | 'High' | 'K12' | 'Private' | 'Charter' | 'Special';
  districtId: string;

  // Location and Contact Information
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
    gpsCoordinates: {
      latitude: number;
      longitude: number;
    };
  };

  // Administrative Information
  principalInfo: {
    name: string;
    email: string;
    phone: string;
    startDate: Date;
    certificationNumber: string;
  };

  // Academic Configuration
  academicCalendar: {
    academicYear: string;
    startDate: Date;
    endDate: Date;
    semesters: Array<{
      name: string;
      startDate: Date;
      endDate: Date;
      gradingPeriods: Array<{
        name: string;
        startDate: Date;
        endDate: Date;
      }>;
    }>;
    holidays: Date[];
    nonInstructionalDays: Date[];
  };

  // Educational Structure
  gradelevelsServed: GradeLevel[];
  enrollment: {
    capacity: number;
    currentEnrollment: number;
    waitingList: number;
    projectedGrowth: number;
  };

  // Infrastructure and Facilities
  facilities: {
    buildings: Array<{
      name: string;
      type: FacilityType;
      capacity: number;
      condition: 'Excellent' | 'Good' | 'Fair' | 'Poor';
      lastInspection: Date;
      squareFootage: number;
    }>;
    totalSquareFootage: number;
    parking: {
      studentSpaces: number;
      staffSpaces: number;
      visitorSpaces: number;
    };
  };

  // Educational Compliance and Privacy
  compliance: {
    ferpa: {
      enabled: boolean;
      policyLastUpdated: Date;
      dataRetentionYears: number;
      consentRequired: boolean;
    };
    coppa: {
      enabled: boolean;
      parentalConsentRequired: boolean;
      ageVerificationProcess: boolean;
      dataMinimizationPractices: boolean;
    };
    accessibility: {
      wcagLevel: 'A' | 'AA' | 'AAA';
      accommodationsAvailable: string[];
      lastAccessibilityAudit: Date;
    };
  };

  // Staffing and Human Resources
  staff: {
    totalTeachers: number;
    totalSupport: number;
    totalAdministrative: number;
    studentTeacherRatio: number;
    averageExperience: number;
    certificationCompliance: number;
  };

  // Educational Programs
  programs: Array<{
    name: string;
    type: ClassType;
    description: string;
    capacity: number;
    currentEnrollment: number;
    requirements: string[];
  }>;

  // Technology and Infrastructure
  technology: {
    internetSpeed: string;
    deviceRatio: number; // devices per student
    wifiCoverage: number; // percentage
    digitalLiteracyPrograms: boolean;
    accessibilityTech: string[];
  };

  // Transportation Services
  transportation: {
    busRoutes: number;
    studentsTransported: number;
    averageRideTime: number;
    safetyRecord: {
      lastIncident: Date | null;
      incidentCount: number;
    };
  };

  // Policies and Procedures
  policies: {
    attendancePolicy: string;
    disciplinePolicy: string;
    uniformPolicy: string | null;
    emergencyProcedures: string;
    parentCommunication: string;
  };

  // Contact and Communication
  contactInfo: {
    mainPhone: string;
    fax: string | null;
    email: string;
    website: string;
    socialMedia: {
      facebook: string | null;
      twitter: string | null;
    };
  };

  // Operating Schedule
  operatingHours: {
    monday: { start: string; end: string };
    tuesday: { start: string; end: string };
    wednesday: { start: string; end: string };
    thursday: { start: string; end: string };
    friday: { start: string; end: string };
    saturday: { start: string | null; end: string | null };
    sunday: { start: string | null; end: string | null };
  };

  // Emergency and Safety
  emergencyProcedures: {
    fireEvacuation: string;
    lockdownProcedure: string;
    weatherEmergency: string;
    medicalEmergency: string;
    contactList: Array<{
      role: string;
      name: string;
      phone: string;
    }>;
  };

  // Accreditation and Certifications
  accreditation: Array<{
    body: string;
    status: 'Accredited' | 'Provisional' | 'Not Accredited';
    validUntil: Date;
    lastReview: Date;
  }>;

  // Audit and Sync Properties
  syncStatus: SyncStatus;
  createdAt: number;
  updatedAt: number;
  lastSyncAttempt?: number;
  version: number;
}

/** School District interface for multi-school management */
interface SchoolDistrict {
  districtId: string;
  districtName: string;
  superintendent: {
    name: string;
    email: string;
    phone: string;
    startDate: Date;
  };
  schools: string[];
  boundaries: {
    description: string;
    area: string;
    population: number;
  };
  policies: {
    educationalStandards: string;
    budgetPolicy: string;
    personnelPolicy: string;
    technologyPolicy: string;
  };
  budget: {
    totalBudget: number;
    perPupilSpending: number;
    federalFunding: number;
    stateFunding: number;
    localFunding: number;
  };
  transportation: {
    totalBuses: number;
    totalRoutes: number;
    studentsServed: number;
  };
  technology: {
    sharedServices: string[];
    districtWideInternet: boolean;
    deviceManagement: boolean;
  };
  compliance: {
    ferpaCompliance: boolean;
    coppaCompliance: boolean;
    dataGovernancePolicy: string;
  };
  syncStatus: SyncStatus;
  createdAt: number;
  updatedAt: number;
}

/** School Conflict Data for testing sync conflict resolution */
interface SchoolConflictData {
  conflictId: string;
  localSchool: School;
  remoteSchool: School;
  conflictType: 'administrative' | 'enrollment' | 'policy' | 'infrastructure' | 'calendar';
  conflictingFields: string[];
  resolutionStrategy: 'manual' | 'local_wins' | 'remote_wins' | 'merge' | 'field_priority';
  priority: 'high' | 'medium' | 'low';
  educationalImpact: string;
  stakeholderNotification: boolean;
  timestamp: number;
  syncStatus: SyncStatus;
}

// =============================================================================
// FACTORY FUNCTIONS FOR SCHOOL DATA GENERATION
// =============================================================================

/**
 * Factory function to create a comprehensive mock School object with realistic educational data
 * Generates complete school information including compliance settings, administrative structure,
 * and customizable overrides for diverse test scenarios.
 */
export function createMockSchool(overrides: Partial<School> = {}): School {
  const schoolId = generateId(SCHOOL_ID_PREFIX);
  const currentYear = getCurrentAcademicYear();
  
  const baseSchool: School = {
    // Core Identification
    schoolId,
    schoolName: `Test Elementary School ${schoolId.slice(-3)}`,
    schoolType: 'Elementary',
    districtId: MOCK_DISTRICT_ID,

    // Location and Contact Information
    address: {
      street: '123 Education Boulevard',
      city: 'Academic Heights',
      state: 'CA',
      zipCode: '90210',
      country: 'United States',
      gpsCoordinates: {
        latitude: 34.0522,
        longitude: -118.2437
      }
    },

    // Administrative Information
    principalInfo: {
      name: 'Dr. Jane Smith',
      email: `principal.${schoolId.toLowerCase()}@testschool.edu`,
      phone: '+1-555-0123',
      startDate: new Date('2020-08-01'),
      certificationNumber: 'ADMIN-2020-001'
    },

    // Academic Configuration
    academicCalendar: {
      academicYear: currentYear,
      startDate: new Date('2024-08-26'),
      endDate: new Date('2025-06-13'),
      semesters: [
        {
          name: 'Fall Semester',
          startDate: new Date('2024-08-26'),
          endDate: new Date('2024-12-20'),
          gradingPeriods: [
            {
              name: 'First Quarter',
              startDate: new Date('2024-08-26'),
              endDate: new Date('2024-10-25')
            },
            {
              name: 'Second Quarter',
              startDate: new Date('2024-10-28'),
              endDate: new Date('2024-12-20')
            }
          ]
        },
        {
          name: 'Spring Semester',
          startDate: new Date('2025-01-07'),
          endDate: new Date('2025-06-13'),
          gradingPeriods: [
            {
              name: 'Third Quarter',
              startDate: new Date('2025-01-07'),
              endDate: new Date('2025-03-14')
            },
            {
              name: 'Fourth Quarter',
              startDate: new Date('2025-03-17'),
              endDate: new Date('2025-06-13')
            }
          ]
        }
      ],
      holidays: [
        new Date('2024-09-02'), // Labor Day
        new Date('2024-11-28'), // Thanksgiving
        new Date('2024-11-29'), // Black Friday
        new Date('2024-12-23'), // Winter Break Start
        new Date('2025-01-01'), // New Year's Day
        new Date('2025-02-17'), // Presidents' Day
        new Date('2025-03-31'), // Spring Break
        new Date('2025-05-26')  // Memorial Day
      ],
      nonInstructionalDays: [
        new Date('2024-10-11'), // Teacher Work Day
        new Date('2025-01-20'), // MLK Day
        new Date('2025-04-18')  // Good Friday
      ]
    },

    // Educational Structure
    gradelevelsServed: [
      GradeLevel.PREKINDERGARTEN,
      GradeLevel.KINDERGARTEN,
      GradeLevel.GRADE_1,
      GradeLevel.GRADE_2,
      GradeLevel.GRADE_3,
      GradeLevel.GRADE_4,
      GradeLevel.GRADE_5
    ],

    // Enrollment Information
    enrollment: {
      capacity: DEFAULT_SCHOOL_CAPACITY,
      currentEnrollment: 850,
      waitingList: 25,
      projectedGrowth: 5.2
    },

    // Infrastructure and Facilities
    facilities: {
      buildings: [
        {
          name: 'Main Building',
          type: FacilityType.CLASSROOM,
          capacity: 600,
          condition: 'Good',
          lastInspection: new Date('2024-03-15'),
          squareFootage: 45000
        },
        {
          name: 'Learning Commons',
          type: FacilityType.LIBRARY,
          capacity: 150,
          condition: 'Excellent',
          lastInspection: new Date('2024-03-15'),
          squareFootage: 8000
        },
        {
          name: 'Physical Education Center',
          type: FacilityType.GYMNASIUM,
          capacity: 400,
          condition: 'Good',
          lastInspection: new Date('2024-03-15'),
          squareFootage: 12000
        },
        {
          name: 'Nutrition Center',
          type: FacilityType.CAFETERIA,
          capacity: 300,
          condition: 'Fair',
          lastInspection: new Date('2024-03-15'),
          squareFootage: 5000
        }
      ],
      totalSquareFootage: 70000,
      parking: {
        studentSpaces: 0, // Elementary school
        staffSpaces: 85,
        visitorSpaces: 20
      }
    },

    // Educational Compliance and Privacy
    compliance: {
      ferpa: {
        enabled: FERPA_COMPLIANCE_REQUIRED,
        policyLastUpdated: new Date('2024-01-15'),
        dataRetentionYears: 7,
        consentRequired: true
      },
      coppa: {
        enabled: COPPA_COMPLIANCE_REQUIRED,
        parentalConsentRequired: true,
        ageVerificationProcess: true,
        dataMinimizationPractices: true
      },
      accessibility: {
        wcagLevel: 'AA',
        accommodationsAvailable: [
          'Wheelchair accessibility',
          'Visual impairment support',
          'Hearing impairment support',
          'Learning disability accommodations',
          'ESL support services'
        ],
        lastAccessibilityAudit: new Date('2023-09-20')
      }
    },

    // Staffing Information
    staff: {
      totalTeachers: 45,
      totalSupport: 15,
      totalAdministrative: 8,
      studentTeacherRatio: 18.9,
      averageExperience: 12.5,
      certificationCompliance: 98.5
    },

    // Educational Programs
    programs: [
      {
        name: 'General Education',
        type: ClassType.REGULAR,
        description: 'Standard curriculum aligned with state standards',
        capacity: 750,
        currentEnrollment: 720,
        requirements: ['Age-appropriate grade level', 'Enrollment documentation']
      },
      {
        name: 'Special Education',
        type: ClassType.SPECIAL_EDUCATION,
        description: 'Individualized education programs for students with disabilities',
        capacity: 80,
        currentEnrollment: 65,
        requirements: ['IEP documentation', 'Parent consent', 'Assessment results']
      },
      {
        name: 'Gifted and Talented',
        type: ClassType.GIFTED_AND_TALENTED,
        description: 'Advanced learning opportunities for academically gifted students',
        capacity: 45,
        currentEnrollment: 42,
        requirements: ['Achievement testing', 'Teacher recommendations', 'Parent consent']
      }
    ],

    // Technology Infrastructure
    technology: {
      internetSpeed: '1 Gbps',
      deviceRatio: 0.8, // 8 devices per 10 students
      wifiCoverage: 100,
      digitalLiteracyPrograms: true,
      accessibilityTech: [
        'Screen readers',
        'Magnification software',
        'Voice recognition software',
        'Alternative keyboards'
      ]
    },

    // Transportation Services
    transportation: {
      busRoutes: 12,
      studentsTransported: 420,
      averageRideTime: 25,
      safetyRecord: {
        lastIncident: new Date('2023-11-15'),
        incidentCount: 2
      }
    },

    // School Policies
    policies: {
      attendancePolicy: 'Students must attend 95% of school days for promotion',
      disciplinePolicy: 'Progressive discipline with restorative justice emphasis',
      uniformPolicy: 'Dress code policy with flexibility for religious and cultural needs',
      emergencyProcedures: 'Comprehensive emergency response plan updated annually',
      parentCommunication: 'Weekly newsletters, parent portal, and quarterly conferences'
    },

    // Contact Information
    contactInfo: {
      mainPhone: '+1-555-0123',
      fax: '+1-555-0124',
      email: `info@testschool${schoolId.slice(-3)}.edu`,
      website: `https://www.testschool${schoolId.slice(-3)}.edu`,
      socialMedia: {
        facebook: `@TestSchool${schoolId.slice(-3)}`,
        twitter: `@TestSchool${schoolId.slice(-3)}`
      }
    },

    // Operating Schedule
    operatingHours: {
      monday: { start: '7:30', end: '15:00' },
      tuesday: { start: '7:30', end: '15:00' },
      wednesday: { start: '7:30', end: '15:00' },
      thursday: { start: '7:30', end: '15:00' },
      friday: { start: '7:30', end: '15:00' },
      saturday: { start: null, end: null },
      sunday: { start: null, end: null }
    },

    // Emergency Procedures
    emergencyProcedures: {
      fireEvacuation: 'Exit building immediately via designated routes to assembly area',
      lockdownProcedure: 'Secure classroom doors, turn off lights, remain silent until all-clear',
      weatherEmergency: 'Move to designated safe areas in building interior',
      medicalEmergency: 'Contact school nurse and emergency services immediately',
      contactList: [
        {
          role: 'Principal',
          name: 'Dr. Jane Smith',
          phone: '+1-555-0123'
        },
        {
          role: 'Assistant Principal',
          name: 'Mr. Robert Johnson',
          phone: '+1-555-0125'
        },
        {
          role: 'School Nurse',
          name: 'Ms. Patricia Davis',
          phone: '+1-555-0126'
        }
      ]
    },

    // Accreditation Status
    accreditation: [
      {
        body: 'Western Association of Schools and Colleges',
        status: 'Accredited',
        validUntil: new Date('2026-06-30'),
        lastReview: new Date('2023-04-15')
      },
      {
        body: 'State Department of Education',
        status: 'Accredited',
        validUntil: new Date('2025-12-31'),
        lastReview: new Date('2024-01-10')
      }
    ],

    // Sync and Audit Properties
    syncStatus: 'synced' as SyncStatus,
    createdAt: Date.now() - (30 * 24 * 60 * 60 * 1000), // 30 days ago
    updatedAt: Date.now() - (2 * 60 * 60 * 1000), // 2 hours ago
    lastSyncAttempt: Date.now() - (10 * 60 * 1000), // 10 minutes ago
    version: 1
  };

  // Apply overrides for customized test scenarios
  return { ...baseSchool, ...overrides };
}

/**
 * Factory function to create a comprehensive mock School District object
 * Generates realistic district-wide administrative data, policies, and multi-school oversight
 */
export function createMockDistrict(overrides: Partial<SchoolDistrict> = {}): SchoolDistrict {
  const districtId = generateId(DISTRICT_ID_PREFIX);
  
  const baseDistrict: SchoolDistrict = {
    districtId,
    districtName: `Unified School District ${districtId.slice(-3)}`,
    
    superintendent: {
      name: 'Dr. Michael Thompson',
      email: `superintendent@district${districtId.slice(-3)}.edu`,
      phone: '+1-555-0200',
      startDate: new Date('2019-07-01')
    },

    schools: [
      'SCH001', 'SCH002', 'SCH003', 'SCH004', 'SCH005',
      'SCH006', 'SCH007', 'SCH008', 'SCH009', 'SCH010'
    ],

    boundaries: {
      description: 'Serves the greater metropolitan education area',
      area: '245 square miles',
      population: 125000
    },

    policies: {
      educationalStandards: 'Common Core State Standards with local enhancements',
      budgetPolicy: 'Transparent budget allocation with community input',
      personnelPolicy: 'Merit-based hiring with diversity and inclusion emphasis',
      technologyPolicy: '1:1 device program with digital citizenship curriculum'
    },

    budget: {
      totalBudget: 185000000,
      perPupilSpending: 12500,
      federalFunding: 15000000,
      stateFunding: 125000000,
      localFunding: 45000000
    },

    transportation: {
      totalBuses: 85,
      totalRoutes: 125,
      studentsServed: 8500
    },

    technology: {
      sharedServices: [
        'Student Information System',
        'Learning Management System',
        'Financial Management System',
        'Transportation Management'
      ],
      districtWideInternet: true,
      deviceManagement: true
    },

    compliance: {
      ferpaCompliance: true,
      coppaCompliance: true,
      dataGovernancePolicy: 'Comprehensive data protection and privacy policy'
    },

    syncStatus: 'synced' as SyncStatus,
    createdAt: Date.now() - (90 * 24 * 60 * 60 * 1000), // 90 days ago
    updatedAt: Date.now() - (24 * 60 * 60 * 1000) // 24 hours ago
  };

  return { ...baseDistrict, ...overrides };
}

/**
 * Factory function specifically for creating elementary schools (K-5)
 * Optimized for younger students with COPPA compliance and age-appropriate facilities
 */
export function createMockElementarySchool(overrides: Partial<School> = {}): School {
  const elementaryOverrides: Partial<School> = {
    schoolName: `Elementary School ${generateId('ELEM').slice(-3)}`,
    schoolType: 'Elementary',
    gradelevelsServed: [
      GradeLevel.PREKINDERGARTEN,
      GradeLevel.KINDERGARTEN,
      GradeLevel.GRADE_1,
      GradeLevel.GRADE_2,
      GradeLevel.GRADE_3,
      GradeLevel.GRADE_4,
      GradeLevel.GRADE_5
    ],
    enrollment: {
      capacity: 600,
      currentEnrollment: 485,
      waitingList: 15,
      projectedGrowth: 3.8
    },
    compliance: {
      ferpa: {
        enabled: true,
        policyLastUpdated: new Date('2024-01-15'),
        dataRetentionYears: 7,
        consentRequired: true
      },
      coppa: {
        enabled: true,
        parentalConsentRequired: true,
        ageVerificationProcess: true,
        dataMinimizationPractices: true
      },
      accessibility: {
        wcagLevel: 'AA',
        accommodationsAvailable: [
          'Wheelchair accessibility',
          'Early childhood special needs support',
          'Speech therapy services',
          'Playground safety adaptations'
        ],
        lastAccessibilityAudit: new Date('2023-09-20')
      }
    },
    staff: {
      totalTeachers: 28,
      totalSupport: 12,
      totalAdministrative: 5,
      studentTeacherRatio: 17.3,
      averageExperience: 10.2,
      certificationCompliance: 100
    },
    operatingHours: {
      monday: { start: '8:00', end: '14:30' },
      tuesday: { start: '8:00', end: '14:30' },
      wednesday: { start: '8:00', end: '14:30' },
      thursday: { start: '8:00', end: '14:30' },
      friday: { start: '8:00', end: '14:30' },
      saturday: { start: null, end: null },
      sunday: { start: null, end: null }
    },
    ...overrides
  };

  return createMockSchool(elementaryOverrides);
}

/**
 * Factory function for creating high schools (9-12)
 * Includes advanced academic programs and FERPA rights transfer for students over 18
 */
export function createMockHighSchool(overrides: Partial<School> = {}): School {
  const highSchoolOverrides: Partial<School> = {
    schoolName: `High School ${generateId('HIGH').slice(-3)}`,
    schoolType: 'High',
    gradelevelsServed: [
      GradeLevel.GRADE_9,
      GradeLevel.GRADE_10,
      GradeLevel.GRADE_11,
      GradeLevel.GRADE_12
    ],
    enrollment: {
      capacity: 1800,
      currentEnrollment: 1650,
      waitingList: 45,
      projectedGrowth: 2.1
    },
    programs: [
      {
        name: 'College Preparatory',
        type: ClassType.REGULAR,
        description: 'Advanced curriculum preparing students for higher education',
        capacity: 1200,
        currentEnrollment: 1150,
        requirements: ['Academic achievement standards', 'Course prerequisites']
      },
      {
        name: 'Advanced Placement',
        type: ClassType.GIFTED_AND_TALENTED,
        description: 'College-level courses with AP exam preparation',
        capacity: 400,
        currentEnrollment: 385,
        requirements: ['High GPA', 'Teacher recommendation', 'Prerequisite courses']
      },
      {
        name: 'Career Technical Education',
        type: ClassType.REGULAR,
        description: 'Career preparation and technical skill development',
        capacity: 350,
        currentEnrollment: 298,
        requirements: ['Interest assessment', 'Career exploration']
      }
    ],
    staff: {
      totalTeachers: 95,
      totalSupport: 25,
      totalAdministrative: 12,
      studentTeacherRatio: 17.4,
      averageExperience: 14.8,
      certificationCompliance: 97.2
    },
    facilities: {
      buildings: [
        {
          name: 'Academic Building A',
          type: FacilityType.CLASSROOM,
          capacity: 800,
          condition: 'Good',
          lastInspection: new Date('2024-03-15'),
          squareFootage: 65000
        },
        {
          name: 'Science and Technology Center',
          type: FacilityType.CLASSROOM,
          capacity: 400,
          condition: 'Excellent',
          lastInspection: new Date('2024-03-15'),
          squareFootage: 35000
        },
        {
          name: 'Athletic Complex',
          type: FacilityType.GYMNASIUM,
          capacity: 2000,
          condition: 'Good',
          lastInspection: new Date('2024-03-15'),
          squareFootage: 45000
        },
        {
          name: 'Student Commons',
          type: FacilityType.CAFETERIA,
          capacity: 600,
          condition: 'Good',
          lastInspection: new Date('2024-03-15'),
          squareFootage: 18000
        }
      ],
      totalSquareFootage: 163000,
      parking: {
        studentSpaces: 650,
        staffSpaces: 120,
        visitorSpaces: 30
      }
    },
    operatingHours: {
      monday: { start: '7:15', end: '15:45' },
      tuesday: { start: '7:15', end: '15:45' },
      wednesday: { start: '7:15', end: '15:45' },
      thursday: { start: '7:15', end: '15:45' },
      friday: { start: '7:15', end: '15:45' },
      saturday: { start: null, end: null },
      sunday: { start: null, end: null }
    },
    ...overrides
  };

  return createMockSchool(highSchoolOverrides);
}

/**
 * Factory function for creating private schools
 * Includes tuition management and specialized educational programs
 */
export function createMockPrivateSchool(overrides: Partial<School> = {}): School {
  const privateSchoolOverrides: Partial<School> = {
    schoolName: `Private Academy ${generateId('PRIV').slice(-3)}`,
    schoolType: 'Private',
    enrollment: {
      capacity: 400,
      currentEnrollment: 350,
      waitingList: 85,
      projectedGrowth: 1.5
    },
    programs: [
      {
        name: 'Liberal Arts Program',
        type: ClassType.REGULAR,
        description: 'Classical liberal arts education with small class sizes',
        capacity: 200,
        currentEnrollment: 180,
        requirements: ['Entrance exam', 'Interview', 'Academic transcripts']
      },
      {
        name: 'STEM Excellence Program',
        type: ClassType.GIFTED_AND_TALENTED,
        description: 'Advanced science, technology, engineering, and mathematics',
        capacity: 100,
        currentEnrollment: 95,
        requirements: ['High aptitude scores', 'Portfolio review', 'Recommendations']
      },
      {
        name: 'Arts Integration Program',
        type: ClassType.REGULAR,
        description: 'Curriculum integrated with visual and performing arts',
        capacity: 100,
        currentEnrollment: 75,
        requirements: ['Audition or portfolio', 'Creative assessment']
      }
    ],
    staff: {
      totalTeachers: 32,
      totalSupport: 8,
      totalAdministrative: 6,
      studentTeacherRatio: 10.9,
      averageExperience: 16.3,
      certificationCompliance: 100
    },
    policies: {
      attendancePolicy: 'Mandatory 98% attendance for continued enrollment',
      disciplinePolicy: 'Honor code system with peer mediation',
      uniformPolicy: 'Required school uniform with seasonal variations',
      emergencyProcedures: 'Private security and emergency response protocols',
      parentCommunication: 'Daily progress reports and monthly parent conferences'
    },
    ...overrides
  };

  return createMockSchool(privateSchoolOverrides);
}

/**
 * Factory function to create school sync conflict scenarios
 * Generates realistic conflict data for testing offline-first sync resolution
 */
export function createSchoolConflictScenario(
  localSchool: School,
  remoteSchool: School,
  conflictType: 'administrative' | 'enrollment' | 'policy' | 'infrastructure' | 'calendar'
): SchoolConflictData {
  const conflictId = generateId('CONFLICT');
  
  const conflictData: SchoolConflictData = {
    conflictId,
    localSchool,
    remoteSchool,
    conflictType,
    conflictingFields: [],
    resolutionStrategy: 'manual',
    priority: 'medium',
    educationalImpact: '',
    stakeholderNotification: false,
    timestamp: Date.now(),
    syncStatus: 'conflict' as SyncStatus
  };

  // Configure conflict-specific details based on type
  switch (conflictType) {
    case 'administrative':
      conflictData.conflictingFields = ['principalInfo', 'contactInfo', 'staff'];
      conflictData.resolutionStrategy = 'remote_wins';
      conflictData.priority = 'high';
      conflictData.educationalImpact = 'Administrative changes affect school leadership and communication';
      conflictData.stakeholderNotification = true;
      break;

    case 'enrollment':
      conflictData.conflictingFields = ['enrollment.currentEnrollment', 'enrollment.waitingList'];
      conflictData.resolutionStrategy = 'merge';
      conflictData.priority = 'high';
      conflictData.educationalImpact = 'Enrollment discrepancies affect capacity planning and resource allocation';
      conflictData.stakeholderNotification = true;
      break;

    case 'policy':
      conflictData.conflictingFields = ['policies', 'compliance'];
      conflictData.resolutionStrategy = 'manual';
      conflictData.priority = 'high';
      conflictData.educationalImpact = 'Policy changes require approval and stakeholder notification';
      conflictData.stakeholderNotification = true;
      break;

    case 'infrastructure':
      conflictData.conflictingFields = ['facilities', 'technology'];
      conflictData.resolutionStrategy = 'field_priority';
      conflictData.priority = 'medium';
      conflictData.educationalImpact = 'Facility updates affect space allocation and safety protocols';
      conflictData.stakeholderNotification = false;
      break;

    case 'calendar':
      conflictData.conflictingFields = ['academicCalendar'];
      conflictData.resolutionStrategy = 'manual';
      conflictData.priority = 'high';
      conflictData.educationalImpact = 'Calendar changes affect instruction schedule and family planning';
      conflictData.stakeholderNotification = true;
      break;
  }

  return conflictData;
}

/**
 * Generate comprehensive dataset of related school data for performance testing
 * Creates multiple schools, districts, and conflict scenarios for bulk operations
 */
export function generateSchoolDataSet(
  schoolCount: number,
  academicYear: string = MOCK_ACADEMIC_YEAR,
  includeDistrict: boolean = true
): {
  schools: School[];
  districts: SchoolDistrict[];
  conflicts: SchoolConflictData[];
} {
  const schools: School[] = [];
  const districts: SchoolDistrict[] = [];
  const conflicts: SchoolConflictData[] = [];

  // Generate diverse school types with realistic distribution
  const schoolTypes = ['Elementary', 'Elementary', 'Elementary', 'Middle', 'High', 'K12', 'Private', 'Charter'];
  
  for (let i = 0; i < schoolCount; i++) {
    const schoolType = schoolTypes[i % schoolTypes.length];
    let school: School;

    switch (schoolType) {
      case 'Elementary':
        school = createMockElementarySchool({
          schoolId: `SCH${(i + 1).toString().padStart(3, '0')}`,
          academicCalendar: { ...createMockSchool().academicCalendar, academicYear }
        });
        break;
      case 'High':
        school = createMockHighSchool({
          schoolId: `SCH${(i + 1).toString().padStart(3, '0')}`,
          academicCalendar: { ...createMockSchool().academicCalendar, academicYear }
        });
        break;
      case 'Private':
        school = createMockPrivateSchool({
          schoolId: `SCH${(i + 1).toString().padStart(3, '0')}`,
          academicCalendar: { ...createMockSchool().academicCalendar, academicYear }
        });
        break;
      default:
        school = createMockSchool({
          schoolId: `SCH${(i + 1).toString().padStart(3, '0')}`,
          schoolType: schoolType as any,
          academicCalendar: { ...createMockSchool().academicCalendar, academicYear }
        });
    }

    schools.push(school);
  }

  // Generate districts if requested
  if (includeDistrict) {
    const districtCount = Math.max(1, Math.floor(schoolCount / 10));
    
    for (let i = 0; i < districtCount; i++) {
      const districtSchools = schools
        .slice(i * 10, (i + 1) * 10)
        .map(school => school.schoolId);

      const district = createMockDistrict({
        districtId: `DIST${(i + 1).toString().padStart(3, '0')}`,
        schools: districtSchools
      });

      districts.push(district);
    }
  }

  // Generate conflict scenarios for testing
  const conflictTypes: Array<'administrative' | 'enrollment' | 'policy' | 'infrastructure' | 'calendar'> = [
    'administrative', 'enrollment', 'policy', 'infrastructure', 'calendar'
  ];
  
  for (let i = 0; i < Math.min(5, schoolCount); i++) {
    const localSchool = schools[i];
    const remoteSchool = { ...schools[i] };
    
    // Modify remote school data to create conflicts
    remoteSchool.principalInfo.name = 'Dr. Different Principal';
    remoteSchool.enrollment.currentEnrollment += 50;
    
    const conflictType = conflictTypes[i % conflictTypes.length];
    const conflict = createSchoolConflictScenario(localSchool, remoteSchool, conflictType);
    
    conflicts.push(conflict);
  }

  return { schools, districts, conflicts };
}

// =============================================================================
// PREDEFINED MOCK DATA CONSTANTS
// =============================================================================

/** Mock elementary school with comprehensive K-5 configuration */
export const mockElementarySchool = createMockElementarySchool({
  schoolId: 'SCH_ELEM_001',
  schoolName: 'Sunshine Elementary School'
});

/** Mock middle school for intermediate education workflows */
export const mockMiddleSchool = createMockSchool({
  schoolId: 'SCH_MID_001',
  schoolName: 'Valley Middle School',
  schoolType: 'Middle',
  gradelevelsServed: [GradeLevel.GRADE_6, GradeLevel.GRADE_7, GradeLevel.GRADE_8],
  enrollment: {
    capacity: 900,
    currentEnrollment: 750,
    waitingList: 20,
    projectedGrowth: 4.2
  }
});

/** Mock high school with advanced academic programs */
export const mockHighSchool = createMockHighSchool({
  schoolId: 'SCH_HIGH_001',
  schoolName: 'Metropolitan High School'
});

/** Mock K-12 comprehensive school */
export const mockK12School = createMockSchool({
  schoolId: 'SCH_K12_001',
  schoolName: 'Comprehensive K-12 Academy',
  schoolType: 'K12',
  gradelevelsServed: [
    GradeLevel.KINDERGARTEN,
    GradeLevel.GRADE_1, GradeLevel.GRADE_2, GradeLevel.GRADE_3,
    GradeLevel.GRADE_4, GradeLevel.GRADE_5, GradeLevel.GRADE_6,
    GradeLevel.GRADE_7, GradeLevel.GRADE_8, GradeLevel.GRADE_9,
    GradeLevel.GRADE_10, GradeLevel.GRADE_11, GradeLevel.GRADE_12
  ],
  enrollment: {
    capacity: 2500,
    currentEnrollment: 2280,
    waitingList: 95,
    projectedGrowth: 3.1
  }
});

/** Mock private school with specialized curriculum */
export const mockPrivateSchool = createMockPrivateSchool({
  schoolId: 'SCH_PRIV_001',
  schoolName: 'Excellence Private Academy'
});

/** Mock charter school with specialized focus */
export const mockCharterSchool = createMockSchool({
  schoolId: 'SCH_CHART_001',
  schoolName: 'Innovation Charter School',
  schoolType: 'Charter',
  programs: [
    {
      name: 'STEM Innovation Program',
      type: ClassType.GIFTED_AND_TALENTED,
      description: 'Science, Technology, Engineering, and Mathematics focus',
      capacity: 300,
      currentEnrollment: 285,
      requirements: ['STEM aptitude assessment', 'Project portfolio']
    }
  ]
});

/** Mock special education school */
export const mockSpecialEducationSchool = createMockSchool({
  schoolId: 'SCH_SPEC_001',
  schoolName: 'Special Needs Educational Center',
  schoolType: 'Special',
  programs: [
    {
      name: 'Comprehensive Special Education',
      type: ClassType.SPECIAL_EDUCATION,
      description: 'Specialized services for students with disabilities',
      capacity: 150,
      currentEnrollment: 135,
      requirements: ['IEP documentation', 'Assessment results', 'Placement committee approval']
    }
  ],
  staff: {
    totalTeachers: 25,
    totalSupport: 20,
    totalAdministrative: 5,
    studentTeacherRatio: 8.5,
    averageExperience: 15.2,
    certificationCompliance: 100
  }
});

/** Mock rural school with resource constraints */
export const mockRuralSchool = createMockSchool({
  schoolId: 'SCH_RURAL_001',
  schoolName: 'Countryside Elementary',
  enrollment: {
    capacity: 200,
    currentEnrollment: 145,
    waitingList: 0,
    projectedGrowth: -1.2
  },
  technology: {
    internetSpeed: '25 Mbps',
    deviceRatio: 0.4,
    wifiCoverage: 85,
    digitalLiteracyPrograms: true,
    accessibilityTech: ['Basic screen reader', 'Magnification software']
  },
  transportation: {
    busRoutes: 8,
    studentsTransported: 120,
    averageRideTime: 45,
    safetyRecord: {
      lastIncident: null,
      incidentCount: 0
    }
  }
});

/** Mock urban school with high enrollment density */
export const mockUrbanSchool = createMockSchool({
  schoolId: 'SCH_URBAN_001',
  schoolName: 'City Central Elementary',
  enrollment: {
    capacity: 1200,
    currentEnrollment: 1150,
    waitingList: 180,
    projectedGrowth: 6.8
  },
  technology: {
    internetSpeed: '10 Gbps',
    deviceRatio: 1.2,
    wifiCoverage: 100,
    digitalLiteracyPrograms: true,
    accessibilityTech: [
      'Advanced screen readers',
      'Voice recognition systems',
      'Interactive whiteboards',
      'Assistive communication devices'
    ]
  }
});

/** Mock school district with multiple schools */
export const mockSchoolDistrict = createMockDistrict({
  districtId: 'DIST_001',
  districtName: 'Metropolitan Unified School District'
});

/** Mock small district for resource sharing scenarios */
export const mockSmallDistrict = createMockDistrict({
  districtId: 'DIST_SMALL_001',
  districtName: 'Rural Valley School District',
  schools: ['SCH001', 'SCH002', 'SCH003'],
  budget: {
    totalBudget: 25000000,
    perPupilSpending: 11200,
    federalFunding: 4000000,
    stateFunding: 16000000,
    localFunding: 5000000
  }
});

/** Mock large district for enterprise-scale testing */
export const mockLargeDistrict = createMockDistrict({
  districtId: 'DIST_LARGE_001',
  districtName: 'Major Metropolitan School District',
  schools: Array.from({ length: 45 }, (_, i) => `SCH${(i + 1).toString().padStart(3, '0')}`),
  budget: {
    totalBudget: 850000000,
    perPupilSpending: 13800,
    federalFunding: 95000000,
    stateFunding: 520000000,
    localFunding: 235000000
  }
});

// =============================================================================
// CONFLICT SCENARIO CONSTANTS
// =============================================================================

/** Mock administrative information conflict */
export const mockSchoolConflictAdministrative = createSchoolConflictScenario(
  mockElementarySchool,
  { ...mockElementarySchool, principalInfo: { ...mockElementarySchool.principalInfo, name: 'Dr. New Principal' } },
  'administrative'
);

/** Mock academic calendar conflict */
export const mockSchoolConflictCalendar = createSchoolConflictScenario(
  mockHighSchool,
  { 
    ...mockHighSchool, 
    academicCalendar: {
      ...mockHighSchool.academicCalendar,
      startDate: new Date('2024-09-03') // Different start date
    }
  },
  'calendar'
);

/** Mock policy configuration conflict */
export const mockSchoolConflictPolicy = createSchoolConflictScenario(
  mockPrivateSchool,
  { 
    ...mockPrivateSchool,
    policies: {
      ...mockPrivateSchool.policies,
      attendancePolicy: 'Modified attendance policy requiring 96% attendance'
    }
  },
  'policy'
);

// =============================================================================
// COMPREHENSIVE DATASETS FOR PERFORMANCE TESTING
// =============================================================================

/** Comprehensive array of diverse mock schools */
export const mockSchoolsDataset: School[] = [
  mockElementarySchool,
  mockMiddleSchool,
  mockHighSchool,
  mockK12School,
  mockPrivateSchool,
  mockCharterSchool,
  mockSpecialEducationSchool,
  mockRuralSchool,
  mockUrbanSchool,
  ...generateSchoolDataSet(15, MOCK_ACADEMIC_YEAR, false).schools
];

/** Array of mock school districts */
export const mockDistrictsDataset: SchoolDistrict[] = [
  mockSchoolDistrict,
  mockSmallDistrict,
  mockLargeDistrict,
  ...generateSchoolDataSet(30, MOCK_ACADEMIC_YEAR, true).districts
];

/** Array of invalid school data for testing validation */
export const mockInvalidSchoolData: Partial<School>[] = [
  // Missing required schoolId
  {
    schoolName: 'Invalid School 1',
    schoolType: 'Elementary'
  },
  
  // Invalid school type
  {
    schoolId: 'INVALID_001',
    schoolName: 'Invalid School 2',
    schoolType: 'InvalidType' as any
  },
  
  // Invalid enrollment data
  {
    schoolId: 'INVALID_002',
    schoolName: 'Invalid School 3',
    schoolType: 'Elementary',
    enrollment: {
      capacity: -100, // Negative capacity
      currentEnrollment: 200, // Exceeds capacity
      waitingList: -5, // Negative waiting list
      projectedGrowth: 150 // Unrealistic growth percentage
    }
  },
  
  // Missing compliance data
  {
    schoolId: 'INVALID_003',
    schoolName: 'Invalid School 4',
    schoolType: 'Elementary',
    compliance: {} as any // Empty compliance object
  },
  
  // Invalid date formats
  {
    schoolId: 'INVALID_004',
    schoolName: 'Invalid School 5',
    schoolType: 'Elementary',
    academicCalendar: {
      academicYear: 'invalid-year',
      startDate: 'invalid-date' as any,
      endDate: 'invalid-date' as any,
      semesters: [],
      holidays: [],
      nonInstructionalDays: []
    }
  }
];

// Export all factory functions and constants for comprehensive educational testing
export default {
  // Factory Functions
  createMockSchool,
  createMockDistrict,
  createMockElementarySchool,
  createMockHighSchool,
  createMockPrivateSchool,
  createSchoolConflictScenario,
  generateSchoolDataSet,
  
  // Individual Mock Schools
  mockElementarySchool,
  mockMiddleSchool,
  mockHighSchool,
  mockK12School,
  mockPrivateSchool,
  mockCharterSchool,
  mockSpecialEducationSchool,
  mockRuralSchool,
  mockUrbanSchool,
  
  // Mock Districts
  mockSchoolDistrict,
  mockSmallDistrict,
  mockLargeDistrict,
  
  // Conflict Scenarios
  mockSchoolConflictAdministrative,
  mockSchoolConflictCalendar,
  mockSchoolConflictPolicy,
  
  // Comprehensive Datasets
  mockSchoolsDataset,
  mockDistrictsDataset,
  mockInvalidSchoolData
};