/**
 * Comprehensive Test Fixture Data for Student Management Testing in School Management System PWA
 * 
 * Provides realistic mock student data with complete educational compliance (FERPA/COPPA), diverse
 * demographics, comprehensive guardian information, medical data, special needs accommodations,
 * and academic history. Supports offline-first PWA testing, sync conflict resolution scenarios,
 * educational workflow validation, and privacy compliance testing with full coverage of student
 * lifecycle management from enrollment through graduation.
 * 
 * Features:
 * - COPPA-compliant data for students under 13 with parental consent tracking
 * - FERPA-compliant educational records with proper access controls and audit trails
 * - Comprehensive demographic diversity across all educational levels (Pre-K through Grade 12)
 * - Realistic guardian information with authorization levels and contact preferences
 * - Medical information including allergies, medications, and emergency procedures
 * - Special education needs with IEP/504 plan data and accommodation requirements
 * - Academic history tracking with performance metrics and behavioral records
 * - Enrollment lifecycle management with status transitions and documentation
 * - Sync conflict scenarios for offline-first architecture testing
 * - Bulk operation support for performance and scalability testing
 * 
 * @fileoverview Student fixture data for comprehensive educational PWA testing
 * @version 1.0.0
 * @compliance FERPA, COPPA
 * @offline-support Full offline-first testing scenarios
 */

// Import comprehensive student types and enumerations from validated type definitions
import {
  Student,
  StudentStatus,
  GradeLevel,
  Gender,
  Ethnicity,
  Guardian,
  GuardianRelationship,
  ContactMethod,
  AuthorizationType,
  SpecialNeedsCategory,
  EnrollmentType,
  ResidencyStatus,
  TuitionStatus,
  LunchEligibility,
  MedicalSeverity,
  AllergySeverity,
  AccommodationType,
  RelatedServiceType,
  DocumentType,
  DocumentAccessLevel,
  ConsentMethod,
  BehaviorType,
  AchievementType,
  StudentConflictData,
  StudentConflictType,
  ConflictResolutionStrategy,
  StudentValidation
} from '../../types/student';

// Import sync status and error types for offline-first testing scenarios
import {
  SyncStatus,
  ConflictType,
  ErrorSeverity
} from '../../types/sync';

// Import validation constants for COPPA/FERPA compliance and data integrity
import {
  STUDENT_VALIDATION,
  COPPA_AGE_THRESHOLD,
  FERPA_RIGHTS_TRANSFER_AGE
} from '../../constants/validation';

// Import date utilities for age calculations and educational calendar operations
import {
  calculateAge,
  getAcademicYear,
  getTimestamp
} from '../../utils/dateTime';

// =============================================================================
// GLOBAL FIXTURE CONSTANTS
// =============================================================================

/** Current academic year for consistent test data generation */
export const MOCK_ACADEMIC_YEAR = '2024-2025';

/** Test school identifier for educational context and data association */
export const MOCK_SCHOOL_ID = 'TEST_SCHOOL_001';

/** COPPA age threshold for privacy compliance testing scenarios */
export const COPPA_TEST_AGE_THRESHOLD = 13;

/** FERPA rights transfer age for educational record access testing */
export const FERPA_RIGHTS_TRANSFER_AGE = 18;

/** Student ID prefix for consistent identifier generation */
export const STUDENT_ID_PREFIX = 'STU';

/** Guardian ID prefix for consistent relationship tracking */
export const GUARDIAN_ID_PREFIX = 'GRD';

/** Mock class IDs for academic assignment testing scenarios */
export const MOCK_CLASS_IDS = ['CLS001', 'CLS002', 'CLS003', 'CLS004', 'CLS005'];

// =============================================================================
// FACTORY FUNCTIONS FOR DYNAMIC TEST DATA GENERATION
// =============================================================================

/**
 * Factory function to create a comprehensive mock Student object with realistic educational data,
 * COPPA/FERPA compliance, and customizable overrides for comprehensive testing scenarios.
 * Generates complete student profiles with demographics, academic information, guardian relationships,
 * medical data, special needs accommodations, and compliance tracking.
 * 
 * @param overrides - Partial Student object to override default generated values
 * @returns Complete Student object with realistic test data and educational compliance
 */
export function createMockStudent(overrides: Partial<Student> = {}): Student {
  // Generate unique student identifier with educational format
  const studentId = `${STUDENT_ID_PREFIX}${Date.now().toString().slice(-8)}`;
  const currentTimestamp = Date.now();
  
  // Create realistic birth date ensuring age diversity (5-18 years for K-12 education)
  const ageInYears = Math.floor(Math.random() * 14) + 5; // Ages 5-18
  const birthDate = new Date();
  birthDate.setFullYear(birthDate.getFullYear() - ageInYears);
  birthDate.setMonth(Math.floor(Math.random() * 12));
  birthDate.setDate(Math.floor(Math.random() * 28) + 1);
  
  // Calculate age and COPPA compliance status using utility functions
  const ageCalculation = calculateAge(birthDate);
  const isUnder13 = ageCalculation.isUnder13;
  const currentAcademicYear = getAcademicYear(new Date());
  
  // Determine appropriate grade level based on age with educational progression logic
  const gradeMapping = {
    5: GradeLevel.KINDERGARTEN,
    6: GradeLevel.GRADE_1,
    7: GradeLevel.GRADE_2,
    8: GradeLevel.GRADE_3,
    9: GradeLevel.GRADE_4,
    10: GradeLevel.GRADE_5,
    11: GradeLevel.GRADE_6,
    12: GradeLevel.GRADE_7,
    13: GradeLevel.GRADE_8,
    14: GradeLevel.GRADE_9,
    15: GradeLevel.GRADE_10,
    16: GradeLevel.GRADE_11,
    17: GradeLevel.GRADE_12,
    18: GradeLevel.GRADE_12
  };
  
  const gradeLevel = gradeMapping[ageInYears as keyof typeof gradeMapping] || GradeLevel.GRADE_1;
  
  // Generate diverse demographic information for inclusive testing
  const firstNames = ['Emma', 'Liam', 'Olivia', 'Noah', 'Ava', 'Elijah', 'Charlotte', 'Oliver', 'Amelia', 'James', 'Sophia', 'William', 'Isabella', 'Benjamin', 'Mia', 'Lucas', 'Evelyn', 'Henry', 'Harper', 'Alexander', 'Camila', 'Mason', 'Gianna', 'Michael', 'Abigail', 'Ethan', 'Luna', 'Daniel', 'Ella', 'Jacob'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson'];
  const cities = ['Springfield', 'Franklin', 'Clinton', 'Georgetown', 'Madison', 'Washington', 'Arlington', 'Marion', 'Oxford', 'Riverside', 'Fairview', 'Lincoln', 'Salem', 'Troy', 'Greenville', 'Bristol', 'Ashland', 'Burlington', 'Manchester', 'Auburn'];
  const states = ['CA', 'TX', 'FL', 'NY', 'PA', 'IL', 'OH', 'GA', 'NC', 'MI', 'NJ', 'VA', 'WA', 'AZ', 'MA', 'TN', 'IN', 'MO', 'MD', 'WI'];
  
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  const city = cities[Math.floor(Math.random() * cities.length)];
  const state = states[Math.floor(Math.random() * states.length)];
  
  // Generate comprehensive address information with validation compliance
  const streetNumber = Math.floor(Math.random() * 9999) + 1;
  const streetNames = ['Main St', 'Oak Ave', 'Pine Rd', 'Maple Dr', 'Cedar Ln', 'Elm Way', 'Park Blvd', 'First Ave', 'Second St', 'Third Ave'];
  const streetName = streetNames[Math.floor(Math.random() * streetNames.length)];
  const zipCode = `${Math.floor(Math.random() * 90000) + 10000}`;
  
  // Create primary guardian with comprehensive authorization and contact information
  const primaryGuardian: Guardian = createMockGuardian({
    guardianId: `${GUARDIAN_ID_PREFIX}${studentId}_01`,
    firstName: Math.random() > 0.5 ? 'Jennifer' : 'Michael',
    lastName: lastName,
    relationship: Math.random() > 0.5 ? GuardianRelationship.MOTHER : GuardianRelationship.FATHER,
    isPrimary: true,
    hasLegalCustody: true,
    canPickup: true,
    emergencyContact: true
  });
  
  // Create secondary guardian for comprehensive family structure testing
  const secondaryGuardian: Guardian = createMockGuardian({
    guardianId: `${GUARDIAN_ID_PREFIX}${studentId}_02`,
    firstName: primaryGuardian.firstName === 'Jennifer' ? 'David' : 'Sarah',
    lastName: lastName,
    relationship: primaryGuardian.relationship === GuardianRelationship.MOTHER ? GuardianRelationship.FATHER : GuardianRelationship.MOTHER,
    isPrimary: false,
    hasLegalCustody: true,
    canPickup: true,
    emergencyContact: true
  });
  
  // Generate enrollment date within current academic year boundaries
  const enrollmentDate = new Date();
  enrollmentDate.setMonth(7); // August enrollment
  enrollmentDate.setDate(Math.floor(Math.random() * 31) + 1);
  if (enrollmentDate > new Date()) {
    enrollmentDate.setFullYear(enrollmentDate.getFullYear() - 1);
  }
  
  // Create comprehensive student object with all required educational data
  const baseStudent: Student = {
    // Unique identifier and audit trail properties
    studentId,
    createdAt: currentTimestamp,
    updatedAt: currentTimestamp,
    syncStatus: SyncStatus.SYNCED,
    
    // Comprehensive personal information with demographics
    personalInfo: {
      firstName,
      lastName,
      preferredName: Math.random() > 0.8 ? `${firstName.slice(0, 3)}` : undefined,
      dateOfBirth: birthDate,
      age: ageCalculation.years,
      gender: Object.values(Gender)[Math.floor(Math.random() * Object.values(Gender).length)],
      ethnicity: Object.values(Ethnicity)[Math.floor(Math.random() * Object.values(Ethnicity).length)],
      nationality: 'US',
      primaryLanguage: 'English',
      additionalLanguages: Math.random() > 0.7 ? ['Spanish'] : undefined,
      address: {
        street: `${streetNumber} ${streetName}`,
        city,
        state,
        zipCode,
        country: 'US',
        county: `${city} County`
      }
    },
    
    // Academic information with educational context
    academicInfo: {
      gradeLevel,
      academicYear: currentAcademicYear,
      currentClassId: MOCK_CLASS_IDS[Math.floor(Math.random() * MOCK_CLASS_IDS.length)],
      schoolId: MOCK_SCHOOL_ID,
      studentIdNumber: `${studentId.slice(-6)}`,
      gpa: Math.random() > 0.5 ? Number((Math.random() * 3 + 1).toFixed(2)) : undefined,
      attendanceRate: Number((Math.random() * 20 + 80).toFixed(1)),
      promotionStatus: 'promoted' as any
    },
    
    // Enrollment information with administrative details
    enrollmentInfo: {
      applicationDate: new Date(enrollmentDate.getTime() - (Math.random() * 30 * 24 * 60 * 60 * 1000)),
      enrollmentDate,
      enrollmentType: EnrollmentType.NEW_ENROLLMENT,
      residencyStatus: ResidencyStatus.RESIDENT,
      tuitionStatus: TuitionStatus.FREE
    },
    
    // Guardian relationships with contact and authorization information
    guardians: [primaryGuardian, secondaryGuardian],
    
    // Medical information for health and safety management
    medicalInfo: {
      medicalConditions: [],
      allergies: Math.random() > 0.8 ? [{
        allergen: 'Peanuts',
        severity: AllergySeverity.MODERATE,
        reaction: 'Hives and swelling',
        treatment: 'Antihistamine',
        epiPenRequired: false
      }] : [],
      medications: [],
      immunizations: [
        {
          vaccineName: 'MMR',
          dateAdministered: new Date(birthDate.getTime() + (2 * 365 * 24 * 60 * 60 * 1000)),
          administeredBy: 'Pediatric Associates',
          isCompliant: true
        },
        {
          vaccineName: 'DPT',
          dateAdministered: new Date(birthDate.getTime() + (2 * 365 * 24 * 60 * 60 * 1000)),
          administeredBy: 'Pediatric Associates',
          isCompliant: true
        }
      ]
    },
    
    // Special needs information for inclusive education support
    specialNeeds: {
      hasSpecialNeeds: Math.random() > 0.85,
      hasIep: Math.random() > 0.9,
      has504Plan: Math.random() > 0.85,
      accommodations: [],
      modifications: [],
      relatedServices: []
    },
    
    // Academic history for comprehensive educational tracking
    academicHistory: [],
    
    // Document management for enrollment and verification requirements
    documents: [
      {
        documentId: `DOC_${studentId}_001`,
        documentType: DocumentType.BIRTH_CERTIFICATE,
        title: 'Birth Certificate',
        fileName: `${studentId}_birth_certificate.pdf`,
        fileSize: 245760,
        mimeType: 'application/pdf',
        uploadDate: enrollmentDate,
        uploadedBy: primaryGuardian.guardianId,
        isRequired: true,
        isVerified: true,
        verificationDate: enrollmentDate,
        verifiedBy: 'ADMIN001',
        fileUrl: `/documents/${studentId}_birth_certificate.pdf`,
        accessLevel: DocumentAccessLevel.SCHOOL_STAFF
      }
    ],
    
    // COPPA compliance for children under 13
    isUnder13,
    coppaConsent: isUnder13 ? {
      hasConsent: true,
      consentDate: enrollmentDate,
      consentMethod: ConsentMethod.ELECTRONIC_SIGNATURE,
      parentGuardianId: primaryGuardian.guardianId,
      consentDocumentId: `COPPA_${studentId}_001`,
      dataUsageAgreement: {
        analyticsConsent: false,
        marketingConsent: false,
        researchConsent: false,
        dataRetentionPeriod: 2555, // 7 years in days
        parentNotificationRequired: true
      },
      thirdPartySharing: {
        allowedThirdParties: [],
        sharingPurpose: 'None',
        dataCategories: [],
        parentApprovalRequired: true,
        optOutAvailable: true
      }
    } : undefined,
    
    // FERPA rights management for educational record privacy
    ferpaRights: {
      rightsTransferred: ageInYears >= FERPA_RIGHTS_TRANSFER_AGE,
      transferDate: ageInYears >= FERPA_RIGHTS_TRANSFER_AGE ? new Date(birthDate.getTime() + (18 * 365 * 24 * 60 * 60 * 1000)) : undefined,
      parentAccess: ageInYears < FERPA_RIGHTS_TRANSFER_AGE,
      directoryInfoOptOut: false,
      disclosureAuthorizations: [],
      accessRequests: []
    },
    
    // Status and lifecycle management
    status: StudentStatus.ACTIVE,
    enrollmentDate
  };
  
  // Apply any provided overrides to customize the student object
  return { ...baseStudent, ...overrides };
}

/**
 * Factory function to create a realistic Guardian object with comprehensive contact information,
 * authorization levels, and relationship details for testing guardian management functionality.
 * Generates complete guardian profiles with contact preferences, availability, and authorization tracking.
 * 
 * @param overrides - Partial Guardian object to override default generated values
 * @returns Complete Guardian object with contact information and authorization data
 */
export function createMockGuardian(overrides: Partial<Guardian> = {}): Guardian {
  // Generate unique guardian identifier
  const guardianId = overrides.guardianId || `${GUARDIAN_ID_PREFIX}${Date.now().toString().slice(-8)}`;
  
  // Create realistic guardian contact information with preferences
  const phoneNumbers = ['555-123-4567', '555-234-5678', '555-345-6789', '555-456-7890', '555-567-8901'];
  const domains = ['gmail.com', 'yahoo.com', 'outlook.com', 'icloud.com', 'hotmail.com'];
  const occupations = ['Teacher', 'Engineer', 'Nurse', 'Manager', 'Sales Representative', 'Accountant', 'Consultant', 'Developer', 'Designer', 'Analyst'];
  
  const firstName = overrides.firstName || 'Sarah';
  const lastName = overrides.lastName || 'Johnson';
  const occupation = occupations[Math.floor(Math.random() * occupations.length)];
  const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${domains[Math.floor(Math.random() * domains.length)]}`;
  
  // Generate comprehensive authorization levels for various activities
  const authorizations: any[] = [
    {
      authorizationType: AuthorizationType.PICKUP,
      isAuthorized: true,
      notes: 'Authorized for regular pickup and drop-off'
    },
    {
      authorizationType: AuthorizationType.EMERGENCY_CONTACT,
      isAuthorized: true,
      notes: 'Primary emergency contact'
    },
    {
      authorizationType: AuthorizationType.MEDICAL_DECISIONS,
      isAuthorized: overrides.isPrimary !== false,
      notes: overrides.isPrimary !== false ? 'Authorized for medical decisions' : 'Medical decisions require primary guardian approval'
    },
    {
      authorizationType: AuthorizationType.EDUCATIONAL_DECISIONS,
      isAuthorized: true,
      notes: 'Authorized for educational decisions and conferences'
    },
    {
      authorizationType: AuthorizationType.FIELD_TRIPS,
      isAuthorized: true,
      notes: 'Pre-approved for all field trips and activities'
    }
  ];
  
  // Create comprehensive guardian object
  const baseGuardian: Guardian = {
    guardianId,
    firstName,
    lastName,
    relationship: overrides.relationship || GuardianRelationship.MOTHER,
    isPrimary: overrides.isPrimary || false,
    hasLegalCustody: overrides.hasLegalCustody !== undefined ? overrides.hasLegalCustody : true,
    canPickup: overrides.canPickup !== undefined ? overrides.canPickup : true,
    emergencyContact: overrides.emergencyContact !== undefined ? overrides.emergencyContact : true,
    contactInfo: {
      primaryPhone: phoneNumbers[Math.floor(Math.random() * phoneNumbers.length)],
      secondaryPhone: Math.random() > 0.6 ? phoneNumbers[Math.floor(Math.random() * phoneNumbers.length)] : undefined,
      email,
      preferredContactMethod: Object.values(ContactMethod)[Math.floor(Math.random() * Object.values(ContactMethod).length)],
      communicationLanguage: 'English'
    },
    occupation,
    employer: `${occupation} Corp`,
    workPhone: `555-${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 9000) + 1000}`,
    authorizations
  };
  
  // Apply any provided overrides to customize the guardian object
  return { ...baseGuardian, ...overrides };
}

/**
 * Factory function specifically for creating students under 13 years old with comprehensive COPPA
 * compliance requirements including detailed parental consent tracking and data usage agreements.
 * 
 * @param overrides - Partial Student object to override default generated values
 * @returns Student object under 13 with complete COPPA compliance and parental consent data
 */
export function createMockStudentUnder13(overrides: Partial<Student> = {}): Student {
  // Create birth date ensuring student is under 13 years old
  const currentDate = new Date();
  const ageInYears = Math.floor(Math.random() * 8) + 5; // Ages 5-12
  const birthDate = new Date();
  birthDate.setFullYear(currentDate.getFullYear() - ageInYears);
  
  // Create base student with under-13 birth date
  const baseStudent = createMockStudent({
    personalInfo: {
      ...createMockStudent().personalInfo,
      dateOfBirth: birthDate,
      age: ageInYears
    }
  });
  
  // Ensure COPPA compliance with comprehensive consent tracking
  const coppaCompliantStudent: Student = {
    ...baseStudent,
    isUnder13: true,
    coppaConsent: {
      hasConsent: true,
      consentDate: baseStudent.enrollmentDate,
      consentMethod: ConsentMethod.ELECTRONIC_SIGNATURE,
      parentGuardianId: baseStudent.guardians[0].guardianId,
      consentDocumentId: `COPPA_${baseStudent.studentId}_001`,
      dataUsageAgreement: {
        analyticsConsent: false, // Restricted for COPPA
        marketingConsent: false, // Prohibited for children under 13
        researchConsent: false, // Requires explicit parental consent
        dataRetentionPeriod: 2555, // 7 years as per FERPA requirements
        parentNotificationRequired: true
      },
      thirdPartySharing: {
        allowedThirdParties: [], // No third-party sharing for COPPA protected students
        sharingPurpose: 'Educational services only',
        dataCategories: ['Educational records', 'Attendance data'],
        parentApprovalRequired: true,
        optOutAvailable: true
      }
    },
    ferpaRights: {
      ...baseStudent.ferpaRights,
      rightsTransferred: false,
      parentAccess: true,
      directoryInfoOptOut: true // Enhanced privacy for young students
    }
  };
  
  // Apply any provided overrides
  return { ...coppaCompliantStudent, ...overrides };
}

/**
 * Factory function for creating students over 18 years old with FERPA rights transferred from
 * parents to student, including comprehensive student consent management and access controls.
 * 
 * @param overrides - Partial Student object to override default generated values
 * @returns Student object over 18 with transferred FERPA rights and student consent controls
 */
export function createMockStudentOver18(overrides: Partial<Student> = {}): Student {
  // Create birth date ensuring student is over 18 years old
  const currentDate = new Date();
  const ageInYears = 18 + Math.floor(Math.random() * 3); // Ages 18-20
  const birthDate = new Date();
  birthDate.setFullYear(currentDate.getFullYear() - ageInYears);
  
  // Create base student with over-18 birth date
  const baseStudent = createMockStudent({
    personalInfo: {
      ...createMockStudent().personalInfo,
      dateOfBirth: birthDate,
      age: ageInYears
    },
    academicInfo: {
      ...createMockStudent().academicInfo,
      gradeLevel: GradeLevel.GRADE_12 // Likely in 12th grade or graduated
    }
  });
  
  // Configure FERPA rights as transferred to student
  const ferpaTransferDate = new Date(birthDate.getTime() + (18 * 365 * 24 * 60 * 60 * 1000));
  const adultStudent: Student = {
    ...baseStudent,
    isUnder13: false,
    coppaConsent: undefined, // COPPA no longer applies
    ferpaRights: {
      rightsTransferred: true,
      transferDate: ferpaTransferDate,
      parentAccess: false, // Student controls parent access
      studentConsent: {
        directoryInfoConsent: true,
        transcriptReleaseConsent: true,
        recommendationLetterConsent: true,
        collegeAdmissionConsent: true,
        parentAccessRestriction: false // Student allows parent access in this case
      },
      directoryInfoOptOut: false,
      disclosureAuthorizations: [],
      accessRequests: []
    }
  };
  
  // Apply any provided overrides
  return { ...adultStudent, ...overrides };
}

/**
 * Factory function for creating students with special education needs, comprehensive IEP plans,
 * and detailed accommodation requirements for inclusive education testing scenarios.
 * 
 * @param overrides - Partial Student object to override default generated values
 * @returns Student object with complete special needs information, IEP data, and accommodations
 */
export function createMockSpecialNeedsStudent(overrides: Partial<Student> = {}): Student {
  // Create base student object
  const baseStudent = createMockStudent();
  
  // Create comprehensive special needs information with IEP and accommodations
  const specialNeedsStudent: Student = {
    ...baseStudent,
    specialNeeds: {
      hasSpecialNeeds: true,
      category: SpecialNeedsCategory.LEARNING_DISABILITY,
      hasIep: true,
      iepStartDate: new Date(baseStudent.enrollmentDate.getTime() + (30 * 24 * 60 * 60 * 1000)),
      iepEndDate: new Date(baseStudent.enrollmentDate.getTime() + (365 * 24 * 60 * 60 * 1000)),
      has504Plan: false,
      accommodations: [
        {
          accommodationType: AccommodationType.EXTENDED_TIME,
          description: 'Extended time for tests and assignments (1.5x standard time)',
          implementation: 'Provide additional 50% time for all assessments',
          frequency: 'All assessments',
          environment: 'Regular classroom or separate quiet room',
          isActive: true
        },
        {
          accommodationType: AccommodationType.PREFERENTIAL_SEATING,
          description: 'Seating near teacher and away from distractions',
          implementation: 'Front row seat with clear view of instruction',
          frequency: 'Daily',
          environment: 'All classroom settings',
          isActive: true
        }
      ],
      modifications: [
        {
          modificationArea: 'Mathematics',
          description: 'Reduced number of problems on assignments and tests',
          implementation: 'Assign 10 problems instead of 20, maintain same concepts',
          measurableGoals: ['Improve math calculation accuracy to 80%', 'Complete assignments independently 75% of the time'],
          isActive: true
        }
      ],
      relatedServices: [
        {
          serviceType: RelatedServiceType.SPEECH_THERAPY,
          provider: 'Maria Rodriguez, SLP',
          frequency: '2 times per week',
          duration: '30 minutes',
          location: 'Speech therapy room',
          startDate: new Date(baseStudent.enrollmentDate.getTime() + (30 * 24 * 60 * 60 * 1000)),
          endDate: new Date(baseStudent.enrollmentDate.getTime() + (365 * 24 * 60 * 60 * 1000))
        }
      ],
      specialEducationTeacher: 'Jennifer Smith',
      caseManager: 'Robert Chen'
    }
  };
  
  // Apply any provided overrides
  return { ...specialNeedsStudent, ...overrides };
}

/**
 * Factory function to create comprehensive sync conflict scenarios for testing offline-first
 * sync conflict resolution with various educational data conflict types and resolution strategies.
 * 
 * @param localStudent - Student data from local device storage
 * @param remoteStudent - Student data from server/remote source
 * @param conflictType - Type of sync conflict for testing different scenarios
 * @returns Complete conflict scenario data for sync resolution testing
 */
export function createConflictScenario(
  localStudent: Student,
  remoteStudent: Student,
  conflictType: string
): StudentConflictData {
  // Generate unique conflict identifier for tracking
  const conflictId = `CONFLICT_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Determine conflicting fields based on conflict type
  let conflictingFields: string[] = [];
  let resolutionStrategy: ConflictResolutionStrategy = ConflictResolutionStrategy.MANUAL_RESOLUTION;
  
  switch (conflictType) {
    case 'demographic':
      conflictingFields = ['personalInfo.address', 'personalInfo.phone'];
      resolutionStrategy = ConflictResolutionStrategy.LAST_WRITE_WINS;
      break;
    case 'guardian':
      conflictingFields = ['guardians[0].contactInfo', 'guardians[0].authorizations'];
      resolutionStrategy = ConflictResolutionStrategy.MERGE_CHANGES;
      break;
    case 'medical':
      conflictingFields = ['medicalInfo.medications', 'medicalInfo.allergies'];
      resolutionStrategy = ConflictResolutionStrategy.EDUCATIONAL_PRIORITY;
      break;
    case 'enrollment':
      conflictingFields = ['status', 'academicInfo.currentClassId'];
      resolutionStrategy = ConflictResolutionStrategy.ROLE_BASED_RESOLUTION;
      break;
    case 'academic':
      conflictingFields = ['academicInfo.gpa', 'academicInfo.attendanceRate'];
      resolutionStrategy = ConflictResolutionStrategy.LAST_WRITE_WINS;
      break;
    default:
      conflictingFields = ['updatedAt'];
      resolutionStrategy = ConflictResolutionStrategy.MANUAL_RESOLUTION;
  }
  
  // Create comprehensive conflict scenario
  const conflictData: StudentConflictData = {
    conflictId,
    localStudent,
    remoteStudent,
    conflictType: conflictType as StudentConflictType,
    conflictingFields,
    resolutionStrategy,
    detectedAt: Date.now(),
    requiresManualReview: conflictType === 'medical' || conflictType === 'enrollment'
  };
  
  return conflictData;
}

/**
 * Generate a comprehensive dataset of related student data including diverse demographics,
 * grade levels, enrollment statuses, and family structures for performance testing and
 * bulk operations validation with realistic educational data distribution.
 * 
 * @param studentCount - Number of students to generate in the dataset
 * @param academicYear - Academic year for student data generation
 * @returns Comprehensive object containing students, guardians, and conflict scenarios
 */
export function generateStudentDataSet(
  studentCount: number,
  academicYear: string = MOCK_ACADEMIC_YEAR
): {
  students: Student[];
  guardians: Guardian[];
  conflicts: StudentConflictData[];
} {
  const students: Student[] = [];
  const guardians: Guardian[] = [];
  const conflicts: StudentConflictData[] = [];
  
  // Generate specified number of students with realistic distribution
  for (let i = 0; i < studentCount; i++) {
    let student: Student;
    
    // Create diverse student population with realistic distribution
    const rand = Math.random();
    if (rand < 0.3) {
      // 30% elementary students (often under 13)
      student = createMockStudentUnder13();
    } else if (rand < 0.05) {
      // 5% students over 18 (some seniors)
      student = createMockStudentOver18();
    } else if (rand < 0.15) {
      // 10% special needs students
      student = createMockSpecialNeedsStudent();
    } else {
      // 60% regular students
      student = createMockStudent();
    }
    
    // Customize academic year and add to dataset
    student.academicInfo.academicYear = academicYear;
    students.push(student);
    
    // Add guardians to guardian dataset
    student.guardians.forEach(guardian => {
      guardians.push(guardian);
    });
    
    // Generate some sync conflicts for testing (10% of students have conflicts)
    if (Math.random() < 0.1) {
      // Create a modified version of the student for conflict scenario
      const conflictStudent = { ...student };
      conflictStudent.updatedAt = student.updatedAt + (5 * 60 * 1000); // 5 minutes later
      conflictStudent.personalInfo = {
        ...student.personalInfo,
        address: {
          ...student.personalInfo.address,
          street: '456 Different St'
        }
      };
      
      const conflictTypes = ['demographic', 'guardian', 'medical', 'enrollment', 'academic'];
      const conflictType = conflictTypes[Math.floor(Math.random() * conflictTypes.length)];
      
      const conflict = createConflictScenario(student, conflictStudent, conflictType);
      conflicts.push(conflict);
    }
  }
  
  return { students, guardians, conflicts };
}

// =============================================================================
// PRE-BUILT FIXTURE CONSTANTS FOR COMMON TEST SCENARIOS
// =============================================================================

/**
 * Mock elementary school student (Grade 1-5) for testing primary education workflows,
 * COPPA compliance scenarios, and age-appropriate educational functionality.
 */
export const mockStudentElementary: Student = createMockStudentUnder13({
  personalInfo: {
    ...createMockStudentUnder13().personalInfo,
    firstName: 'Emma',
    lastName: 'Davis',
    age: 8
  },
  academicInfo: {
    ...createMockStudentUnder13().academicInfo,
    gradeLevel: GradeLevel.GRADE_2
  }
});

/**
 * Mock middle school student (Grade 6-8) for testing intermediate education workflows
 * and adolescent educational scenarios with transitional privacy considerations.
 */
export const mockStudentMiddleSchool: Student = createMockStudent({
  personalInfo: {
    ...createMockStudent().personalInfo,
    firstName: 'Lucas',
    lastName: 'Martinez',
    age: 13
  },
  academicInfo: {
    ...createMockStudent().academicInfo,
    gradeLevel: GradeLevel.GRADE_7
  }
});

/**
 * Mock high school student (Grade 9-12) for testing secondary education workflows
 * and FERPA rights considerations with college preparation scenarios.
 */
export const mockStudentHighSchool: Student = createMockStudent({
  personalInfo: {
    ...createMockStudent().personalInfo,
    firstName: 'Sophia',
    lastName: 'Johnson',
    age: 16
  },
  academicInfo: {
    ...createMockStudent().academicInfo,
    gradeLevel: GradeLevel.GRADE_10
  }
});

/**
 * Mock student under 13 years old for comprehensive COPPA compliance testing
 * including parental consent tracking and enhanced privacy protection scenarios.
 */
export const mockStudentUnder13: Student = createMockStudentUnder13({
  personalInfo: {
    ...createMockStudentUnder13().personalInfo,
    firstName: 'Liam',
    lastName: 'Wilson',
    age: 10
  }
});

/**
 * Mock student over 18 years old for FERPA rights transfer testing and
 * student-controlled educational record access management scenarios.
 */
export const mockStudentOver18: Student = createMockStudentOver18({
  personalInfo: {
    ...createMockStudentOver18().personalInfo,
    firstName: 'Alexander',
    lastName: 'Brown',
    age: 18
  }
});

/**
 * Mock student with special education needs for inclusive education testing
 * including IEP management, accommodation implementation, and service coordination.
 */
export const mockStudentSpecialNeeds: Student = createMockSpecialNeedsStudent({
  personalInfo: {
    ...createMockSpecialNeedsStudent().personalInfo,
    firstName: 'Mia',
    lastName: 'Garcia'
  }
});

/**
 * Mock transferred student for testing enrollment status changes and
 * school transition workflows with academic record continuity.
 */
export const mockStudentTransferred: Student = createMockStudent({
  status: StudentStatus.TRANSFERRED,
  enrollmentInfo: {
    ...createMockStudent().enrollmentInfo,
    enrollmentType: EnrollmentType.TRANSFER,
    transferReason: 'Family relocation to new district'
  }
});

/**
 * Mock inactive student for testing enrollment lifecycle management
 * and status change workflows with proper documentation tracking.
 */
export const mockStudentInactive: Student = createMockStudent({
  status: StudentStatus.INACTIVE,
  withdrawalDate: new Date()
});

/**
 * Mock student with comprehensive medical conditions and allergies for
 * health management testing and emergency response workflow validation.
 */
export const mockStudentWithMedicalNeeds: Student = createMockStudent({
  medicalInfo: {
    ...createMockStudent().medicalInfo,
    medicalConditions: [
      {
        conditionName: 'Type 1 Diabetes',
        severity: MedicalSeverity.MODERATE,
        description: 'Insulin-dependent diabetes requiring blood sugar monitoring',
        diagnosisDate: new Date('2020-03-15'),
        emergencyProcedure: 'Check blood sugar, administer glucose or insulin as needed, contact parent and 911 if severe'
      }
    ],
    allergies: [
      {
        allergen: 'Peanuts',
        severity: AllergySeverity.SEVERE,
        reaction: 'Anaphylactic reaction with breathing difficulty',
        treatment: 'Immediate EpiPen administration and emergency medical care',
        epiPenRequired: true
      }
    ],
    medications: [
      {
        medicationName: 'Insulin',
        dosage: '10 units',
        frequency: 'As needed based on blood sugar',
        administrationTime: ['12:00', '18:00'],
        prescribingPhysician: 'Dr. Sarah Johnson',
        startDate: new Date('2020-03-15'),
        schoolAdministration: true
      }
    ]
  }
});

/**
 * Mock primary guardian with comprehensive authorization levels for
 * testing primary contact and decision-making workflow scenarios.
 */
export const mockGuardianPrimary: Guardian = createMockGuardian({
  firstName: 'Jennifer',
  lastName: 'Davis',
  relationship: GuardianRelationship.MOTHER,
  isPrimary: true,
  hasLegalCustody: true
});

/**
 * Mock secondary guardian with limited authorization for testing
 * emergency contact and backup guardian scenarios with appropriate restrictions.
 */
export const mockGuardianSecondary: Guardian = createMockGuardian({
  firstName: 'Michael',
  lastName: 'Davis',
  relationship: GuardianRelationship.FATHER,
  isPrimary: false,
  hasLegalCustody: true
});

// =============================================================================
// SYNC CONFLICT TEST SCENARIOS
// =============================================================================

/**
 * Mock demographic information conflict for testing sync conflict resolution
 * in personal information updates with address and contact changes.
 */
export const mockStudentConflictDemographic: StudentConflictData = createConflictScenario(
  mockStudentElementary,
  {
    ...mockStudentElementary,
    personalInfo: {
      ...mockStudentElementary.personalInfo,
      address: {
        ...mockStudentElementary.personalInfo.address,
        street: '789 New Address Lane'
      }
    },
    updatedAt: mockStudentElementary.updatedAt + (10 * 60 * 1000)
  },
  'demographic'
);

/**
 * Mock enrollment status conflict for testing sync resolution in student
 * status changes and class assignment updates with administrative priority.
 */
export const mockStudentConflictEnrollment: StudentConflictData = createConflictScenario(
  mockStudentMiddleSchool,
  {
    ...mockStudentMiddleSchool,
    status: StudentStatus.TRANSFERRED,
    academicInfo: {
      ...mockStudentMiddleSchool.academicInfo,
      currentClassId: 'CLS999'
    },
    updatedAt: mockStudentMiddleSchool.updatedAt + (15 * 60 * 1000)
  },
  'enrollment'
);

/**
 * Mock guardian information conflict for testing sync resolution in guardian
 * contact information and authorization updates with family communication priority.
 */
export const mockStudentConflictGuardian: StudentConflictData = createConflictScenario(
  mockStudentHighSchool,
  {
    ...mockStudentHighSchool,
    guardians: mockStudentHighSchool.guardians.map(guardian => ({
      ...guardian,
      contactInfo: {
        ...guardian.contactInfo,
        primaryPhone: '555-999-0000'
      }
    })),
    updatedAt: mockStudentHighSchool.updatedAt + (20 * 60 * 1000)
  },
  'guardian'
);

// =============================================================================
// BULK TESTING DATA SETS
// =============================================================================

/**
 * Comprehensive array of mock students representing diverse demographics and
 * educational scenarios for bulk operations and performance testing with
 * realistic distribution across grade levels and enrollment statuses.
 */
export const mockStudentsDataset: Student[] = generateStudentDataSet(50).students;

/**
 * Array of invalid student data for testing validation rules, error handling,
 * and data integrity scenarios with comprehensive validation failure cases.
 */
export const mockInvalidStudentData: Partial<Student>[] = [
  {
    // Missing required fields
    studentId: 'INVALID001',
    personalInfo: {
      firstName: '',
      lastName: '',
      dateOfBirth: new Date('2030-01-01'), // Future date invalid
      age: -5, // Negative age invalid
      gender: 'invalid' as any,
      address: {
        street: '',
        city: '',
        state: 'ZZ', // Invalid state
        zipCode: '123', // Invalid zip format
        country: ''
      }
    }
  },
  {
    // COPPA violation - under 13 without consent
    studentId: 'INVALID002',
    personalInfo: {
      firstName: 'Test',
      lastName: 'Child',
      dateOfBirth: new Date(Date.now() - (10 * 365 * 24 * 60 * 60 * 1000)), // 10 years old
      age: 10,
      gender: Gender.FEMALE,
      address: {
        street: '123 Test St',
        city: 'Test City',
        state: 'CA',
        zipCode: '12345',
        country: 'US'
      }
    },
    isUnder13: true,
    coppaConsent: undefined // Missing required COPPA consent
  }
];

// =============================================================================
// VALIDATION TEST HELPERS
// =============================================================================

/**
 * Validate student data against educational compliance rules and return comprehensive
 * validation results for testing data integrity and compliance checking scenarios.
 * 
 * @param student - Student object to validate
 * @returns Validation result with detailed error and compliance information
 */
export function validateStudentFixture(student: Student): StudentValidation {
  const errors: any[] = [];
  const warnings: any[] = [];
  
  // Validate required fields
  if (!student.studentId) {
    errors.push({
      field: 'studentId',
      message: 'Student ID is required',
      code: 'REQUIRED_FIELD',
      severity: ErrorSeverity.ERROR
    });
  }
  
  if (!student.personalInfo?.firstName) {
    errors.push({
      field: 'personalInfo.firstName',
      message: 'First name is required',
      code: 'REQUIRED_FIELD',
      severity: ErrorSeverity.ERROR
    });
  }
  
  if (!student.personalInfo?.lastName) {
    errors.push({
      field: 'personalInfo.lastName',
      message: 'Last name is required',
      code: 'REQUIRED_FIELD',
      severity: ErrorSeverity.ERROR
    });
  }
  
  // Validate COPPA compliance
  const coppaCompliant = !student.isUnder13 || (student.isUnder13 && student.coppaConsent?.hasConsent);
  if (!coppaCompliant) {
    errors.push({
      field: 'coppaConsent',
      message: 'COPPA consent is required for students under 13',
      code: 'COPPA_VIOLATION',
      severity: ErrorSeverity.CRITICAL
    });
  }
  
  // Validate FERPA compliance
  const ferpaCompliant = student.ferpaRights && 
    (student.personalInfo?.age >= FERPA_RIGHTS_TRANSFER_AGE ? student.ferpaRights.rightsTransferred : true);
  
  if (!ferpaCompliant) {
    errors.push({
      field: 'ferpaRights',
      message: 'FERPA rights configuration is invalid for student age',
      code: 'FERPA_VIOLATION',
      severity: ErrorSeverity.ERROR
    });
  }
  
  // Return comprehensive validation result
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    ferpaCompliant: ferpaCompliant || false,
    coppaCompliant,
    validationTimestamp: new Date()
  };
}