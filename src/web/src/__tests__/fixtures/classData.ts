/**
 * Comprehensive test fixture data for class and academic management testing in the School Management System PWA.
 * Provides realistic mock class data including diverse academic configurations, teacher assignments, student rosters,
 * schedule management, curriculum tracking, and special educational programs. Supports offline-first testing, sync
 * conflict resolution, educational workflow validation, and compliance testing with comprehensive coverage of class
 * lifecycle management from creation to completion.
 *
 * @fileoverview Class test fixtures for educational PWA comprehensive testing
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// Internal type imports for class management and educational data structures
import {
  Class,
  ClassTeacher,
  StudentRosterEntry,
  ClassSchedule,
  ClassStatus,
  ClassType,
  ClassTeacherRole,
  RosterStatus,
  ClassSpecialNeeds,
  ClassPeriod,
  MeetingPattern,
  DayOfWeek,
  PeriodType,
  SubjectInfo,
  CurriculumInfo,
  ClassPerformanceMetrics,
  AttendanceSettings,
  SpecialProgram,
  ClassResource,
  ClassConflictData,
  ClassConflictType,
  ClassConflictResolutionStrategy,
  AccommodationLevel,
  SpecialProgramType,
  ResourceType,
  ResourceCondition,
  ClassroomLocation,
  RoomType,
  AccessibilityFeature
} from '../../types/class';

// Student and staff type imports for roster and assignment management
import { GradeLevel, Student } from '../../types/student';

// Synchronization and conflict resolution imports for offline-first testing
import { SyncStatus, ConflictResolution } from '../../types/sync';

// Authentication and role management imports for educational RBAC testing
import { UserRole } from '../../types/auth';

// Staff management imports for teacher assignment testing
import { Staff, StaffRole } from '../../types/staff';

// Utility imports for date calculations and academic year management
import { getAcademicYear } from '../../utils/dateTime';

// Mock data imports for related entities and comprehensive test scenarios
import { mockStudentsDataset } from './studentData';
import { mockStaffData } from './staffData';

// Global mock configuration constants for consistent educational test data
export const MOCK_ACADEMIC_YEAR = '2024-2025';
export const MOCK_SCHOOL_ID = 'TEST_SCHOOL_001';
export const CLASS_ID_PREFIX = 'CLS';
export const MAX_CLASS_CAPACITY = 30;
export const MIN_CLASS_CAPACITY = 8;
export const MOCK_CLASSROOM_BUILDINGS = ['Main Building', 'Science Wing', 'Arts Building', 'Gymnasium'];
export const STANDARD_CLASS_PERIOD_MINUTES = 45;
export const ACADEMIC_SUBJECTS = ['Mathematics', 'English Language Arts', 'Science', 'Social Studies', 'Physical Education', 'Art', 'Music'];

// Counter for generating unique class IDs during testing
let classIdCounter = 1;

/**
 * Factory function to create a mock Class object with realistic educational data, teacher assignments,
 * student rosters, and customizable overrides for comprehensive testing scenarios. Generates complete
 * educational class structure with proper relationships and audit trail properties.
 */
export function createMockClass(overrides: Partial<Class> = {}): Class {
  const classId = `${CLASS_ID_PREFIX}${String(classIdCounter++).padStart(3, '0')}`;
  const currentDate = new Date();
  const academicYear = MOCK_ACADEMIC_YEAR;
  
  // Generate base class with educational realism
  const baseClass: Class = {
    // Unique identifiers and basic information
    classId,
    className: `Grade 3 Mathematics - Section A`,
    gradeLevel: GradeLevel.GRADE_3,
    academicYear,
    semester: 'FALL' as any,
    classType: ClassType.REGULAR,
    status: ClassStatus.ACTIVE,
    
    // Primary teacher assignment with realistic educational background
    primaryTeacher: createMockClassTeacher(
      mockStaffData.staffByRole[UserRole.TEACHER][0]?.staffId || 'TCH001',
      ClassTeacherRole.PRIMARY_TEACHER
    ),
    
    // Assistant and substitute teacher assignments
    assistantTeachers: [
      createMockClassTeacher(
        mockStaffData.staffByRole[UserRole.TEACHER][1]?.staffId || 'TCH002',
        ClassTeacherRole.ASSISTANT_TEACHER
      )
    ],
    substituteTeachers: [
      createMockClassTeacher(
        mockStaffData.staffByRole[UserRole.TEACHER][2]?.staffId || 'TCH003',
        ClassTeacherRole.SUBSTITUTE_TEACHER
      )
    ],
    
    // Student enrollment with realistic roster management
    studentRoster: mockStudentsDataset.slice(0, 22).map((student, index) => ({
      studentId: student.studentId,
      enrollmentDate: new Date(2024, 7, 15 + Math.floor(index / 5)), // Staggered enrollment
      status: RosterStatus.ENROLLED,
      seatNumber: `S${String(index + 1).padStart(2, '0')}`,
      specialNeeds: index % 8 === 0 ? {
        hasIEP: true,
        has504Plan: false,
        accommodationLevel: AccommodationLevel.MODERATE,
        specialServices: ['speech_therapy', 'reading_support'],
        assistiveTechnology: ['text_to_speech', 'graphic_organizer']
      } : undefined,
      accommodations: [],
      parentContacts: [student.parentGuardians?.[0]?.contactId || ''],
      emergencyContacts: [student.emergencyContacts?.[0]?.contactId || ''],
      notes: index % 5 === 0 ? `Excellent participation in class activities` : undefined
    })),
    
    // Class capacity and enrollment management
    maxCapacity: 25,
    currentEnrollment: 22,
    waitingList: [
      {
        studentId: mockStudentsDataset[25]?.studentId || 'STU026',
        requestDate: new Date(2024, 8, 1),
        priority: 1,
        requestedBy: 'PARENT',
        status: 'ACTIVE' as any,
        reason: 'Moved to district mid-semester'
      }
    ],
    
    // Classroom location with accessibility features
    classroomLocation: {
      building: 'Main Building',
      floor: '2nd Floor',
      room: '201A',
      roomType: RoomType.CLASSROOM,
      capacity: 30,
      accessibility: [AccessibilityFeature.WHEELCHAIR_ACCESSIBLE, AccessibilityFeature.ADJUSTABLE_FURNITURE],
      equipment: ['Interactive Whiteboard', 'Document Camera', '30 Student Desks', '1 Teacher Desk', 'Reading Corner'],
      gpsCoordinates: {
        latitude: 40.7128,
        longitude: -74.0060,
        accuracy: 5.0
      }
    },
    
    // Class schedule with detailed period information
    schedule: {
      periods: [
        {
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00',
          endTime: '09:45',
          subject: 'Mathematics',
          teacher: 'Mrs. Johnson',
          location: 'Room 201A',
          periodType: PeriodType.REGULAR
        },
        {
          dayOfWeek: DayOfWeek.TUESDAY,
          startTime: '09:00',
          endTime: '09:45',
          subject: 'Mathematics',
          teacher: 'Mrs. Johnson',
          location: 'Room 201A',
          periodType: PeriodType.REGULAR
        },
        {
          dayOfWeek: DayOfWeek.WEDNESDAY,
          startTime: '09:00',
          endTime: '09:45',
          subject: 'Mathematics',
          teacher: 'Mrs. Johnson',
          location: 'Room 201A',
          periodType: PeriodType.REGULAR
        },
        {
          dayOfWeek: DayOfWeek.THURSDAY,
          startTime: '09:00',
          endTime: '09:45',
          subject: 'Mathematics',
          teacher: 'Mrs. Johnson',
          location: 'Room 201A',
          periodType: PeriodType.REGULAR
        },
        {
          dayOfWeek: DayOfWeek.FRIDAY,
          startTime: '09:00',
          endTime: '09:45',
          subject: 'Mathematics',
          teacher: 'Mrs. Johnson',
          location: 'Room 201A',
          periodType: PeriodType.REGULAR
        }
      ],
      meetingPattern: MeetingPattern.DAILY,
      totalMinutesPerWeek: 225, // 45 minutes × 5 days
      breaks: [],
      holidays: [],
      specialSchedules: []
    },
    
    // Academic content and curriculum information
    subjects: [
      {
        subjectId: 'MATH003',
        subjectName: 'Elementary Mathematics',
        subjectCode: 'MATH-3',
        department: 'Elementary Education',
        credits: 1.0,
        hoursPerWeek: 5,
        primaryTeacher: 'TCH001',
        prerequisites: ['MATH002'],
        standards: [],
        learningObjectives: [
          'Master multiplication and division facts through 12',
          'Solve two-step word problems',
          'Understand fractions as parts of a whole',
          'Measure and estimate lengths, weights, and capacities'
        ]
      }
    ],
    
    // Curriculum framework and educational standards
    curriculum: {
      curriculumId: 'ELEM_MATH_2024',
      name: 'Elementary Mathematics Curriculum 2024',
      version: '2024.1',
      adoptionDate: new Date(2024, 7, 1),
      standards: [],
      units: [],
      assessments: [],
      resources: [],
      pacing: {
        totalWeeks: 36,
        unitsPerSemester: 4,
        assessmentFrequency: 'BI_WEEKLY' as any,
        reviewPeriods: 8,
        flexibilityDays: 10
      }
    },
    
    // Performance metrics and analytics
    performanceMetrics: {
      averageAttendanceRate: 0.94,
      averageGPA: 3.2,
      passRate: 0.89,
      behaviorIncidents: 3,
      parentEngagement: 0.82,
      standardsProgress: [],
      lastUpdated: currentDate,
      trends: []
    },
    
    // Attendance policy and settings
    attendanceSettings: {
      trackingEnabled: true,
      attendancePolicy: {
        policyName: 'Elementary Attendance Policy',
        requiredAttendanceRate: 0.90,
        maxUnexcusedAbsences: 10,
        tardyPolicy: '3 tardies equal 1 absence',
        makeupWorkPolicy: 'Students have 2 days to complete makeup work per day absent',
        parentNotificationRequired: true
      },
      tardyGracePeriod: 5,
      autoNotifyParents: true,
      requiredAttendanceRate: 0.90,
      excusedAbsenceTypes: ['illness', 'family_emergency', 'medical_appointment', 'bereavement']
    },
    
    // Special educational programs and services
    specialPrograms: [
      {
        programId: 'TITLE_I_READING',
        programName: 'Title I Reading Support',
        programType: SpecialProgramType.TITLE_I,
        eligibilityRequirements: ['Below grade level reading', 'Standardized test scores'],
        participatingStudents: [mockStudentsDataset[0]?.studentId || 'STU001'],
        coordinator: 'Reading Specialist',
        startDate: new Date(2024, 7, 15),
        endDate: new Date(2025, 4, 30)
      }
    ],
    
    // Educational resources and materials
    resources: [
      {
        resourceId: 'RES001',
        resourceType: ResourceType.TEXTBOOK,
        name: 'Math Expressions Grade 3',
        description: 'Primary mathematics textbook for grade 3',
        quantity: 25,
        condition: ResourceCondition.GOOD,
        location: 'Room 201A',
        assignedTo: classId,
        lastInventoryDate: new Date(2024, 7, 1)
      },
      {
        resourceId: 'RES002',
        resourceType: ResourceType.TECHNOLOGY,
        name: 'Student Tablets',
        description: 'iPad tablets for digital learning activities',
        quantity: 22,
        condition: ResourceCondition.EXCELLENT,
        location: 'Room 201A',
        assignedTo: classId,
        lastInventoryDate: new Date(2024, 7, 1)
      }
    ],
    
    // Administrative notes and descriptions
    notes: 'This class focuses on building strong mathematical foundations with emphasis on problem-solving and critical thinking.',
    description: 'Third-grade mathematics class emphasizing conceptual understanding and practical application of mathematical concepts.',
    startDate: new Date(2024, 7, 15),
    endDate: new Date(2025, 4, 30),
    
    // BaseEntity properties for sync and audit management
    createdAt: currentDate.getTime() - (30 * 24 * 60 * 60 * 1000), // Created 30 days ago
    updatedAt: currentDate.getTime(),
    syncStatus: SyncStatus.SYNCED
  };
  
  // Apply custom overrides while maintaining educational data integrity
  return { ...baseClass, ...overrides };
}

/**
 * Factory function to create a realistic ClassTeacher assignment with role definition, subject qualifications,
 * and authorization levels for testing teacher management functionality in educational environments.
 */
export function createMockClassTeacher(
  staffId: string,
  role: ClassTeacherRole,
  overrides: Partial<ClassTeacher> = {}
): ClassTeacher {
  const currentDate = new Date();
  const academicYearStart = new Date(2024, 7, 15);
  
  // Base teacher assignment with educational context
  const baseTeacher: ClassTeacher = {
    staffId,
    role,
    assignmentDate: academicYearStart,
    assignmentEndDate: new Date(2025, 4, 30),
    subjects: role === ClassTeacherRole.PRIMARY_TEACHER 
      ? ['Mathematics', 'Science', 'English Language Arts']
      : role === ClassTeacherRole.ASSISTANT_TEACHER
      ? ['Mathematics']
      : ['General Subject Coverage'],
    permissions: [
      'students.read',
      'attendance.record',
      'grades.enter',
      ...(role === ClassTeacherRole.PRIMARY_TEACHER 
        ? ['classes.manage', 'parents.contact', 'reports.generate'] 
        : [])
    ] as any[],
    contactHours: role === ClassTeacherRole.PRIMARY_TEACHER ? 25 : 
                 role === ClassTeacherRole.ASSISTANT_TEACHER ? 10 : 0,
    isActive: true
  };
  
  return { ...baseTeacher, ...overrides };
}

/**
 * Factory function specifically for creating elementary school classes (K-5) with age-appropriate
 * curriculum, single-teacher model, and elementary-specific educational features.
 */
export function createMockElementaryClass(overrides: Partial<Class> = {}): Class {
  const gradeLevel = overrides.gradeLevel || GradeLevel.GRADE_2;
  const gradeName = gradeLevel.replace('GRADE_', '');
  
  return createMockClass({
    className: `Grade ${gradeName} - Homeroom`,
    gradeLevel,
    classType: ClassType.REGULAR,
    maxCapacity: 22,
    currentEnrollment: 20,
    subjects: [
      {
        subjectId: `ELA_${gradeName}`,
        subjectName: 'English Language Arts',
        subjectCode: `ELA-${gradeName}`,
        department: 'Elementary Education',
        credits: 1.0,
        hoursPerWeek: 8,
        primaryTeacher: 'TCH001',
        prerequisites: gradeName === '1' ? [] : [`ELA_${parseInt(gradeName) - 1}`],
        standards: [],
        learningObjectives: [
          'Develop reading fluency and comprehension',
          'Practice writing with proper grammar',
          'Expand vocabulary and language skills',
          'Engage in collaborative discussions'
        ]
      },
      {
        subjectId: `MATH_${gradeName}`,
        subjectName: 'Elementary Mathematics',
        subjectCode: `MATH-${gradeName}`,
        department: 'Elementary Education',
        credits: 1.0,
        hoursPerWeek: 6,
        primaryTeacher: 'TCH001',
        prerequisites: gradeName === '1' ? [] : [`MATH_${parseInt(gradeName) - 1}`],
        standards: [],
        learningObjectives: [
          'Master grade-level math facts',
          'Solve word problems using multiple strategies',
          'Understand place value and number sense',
          'Apply mathematical reasoning'
        ]
      }
    ],
    schedule: {
      periods: Array.from({ length: 5 }, (_, dayIndex) => ({
        dayOfWeek: [DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY][dayIndex],
        startTime: '08:30',
        endTime: '15:30',
        subject: 'Homeroom',
        teacher: 'Mrs. Elementary Teacher',
        location: `Room ${200 + parseInt(gradeName)}`,
        periodType: PeriodType.EXTENDED
      })),
      meetingPattern: MeetingPattern.DAILY,
      totalMinutesPerWeek: 2100, // 7 hours × 5 days
      breaks: [],
      holidays: [],
      specialSchedules: []
    },
    ...overrides
  });
}

/**
 * Factory function for creating middle school classes (6-8) with subject-specific teachers,
 * departmental organization, and adolescent-focused educational features.
 */
export function createMockMiddleSchoolClass(overrides: Partial<Class> = {}): Class {
  const gradeLevel = overrides.gradeLevel || GradeLevel.GRADE_7;
  const gradeName = gradeLevel.replace('GRADE_', '');
  
  return createMockClass({
    className: `7th Grade Life Science`,
    gradeLevel,
    classType: ClassType.REGULAR,
    maxCapacity: 28,
    currentEnrollment: 25,
    subjects: [
      {
        subjectId: 'SCIENCE_7',
        subjectName: 'Life Science',
        subjectCode: 'SCI-7',
        department: 'Science',
        credits: 1.0,
        hoursPerWeek: 5,
        primaryTeacher: 'TCH004',
        prerequisites: ['SCIENCE_6'],
        standards: [],
        learningObjectives: [
          'Understand cellular structure and function',
          'Explore genetics and heredity',
          'Study ecosystems and biodiversity',
          'Conduct scientific investigations'
        ]
      }
    ],
    schedule: {
      periods: [
        {
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '10:15',
          endTime: '11:00',
          subject: 'Life Science',
          teacher: 'Mr. Science Teacher',
          location: 'Science Lab 1',
          periodType: PeriodType.REGULAR
        },
        {
          dayOfWeek: DayOfWeek.TUESDAY,
          startTime: '10:15',
          endTime: '11:00',
          subject: 'Life Science',
          teacher: 'Mr. Science Teacher',
          location: 'Science Lab 1',
          periodType: PeriodType.REGULAR
        },
        {
          dayOfWeek: DayOfWeek.WEDNESDAY,
          startTime: '10:15',
          endTime: '11:00',
          subject: 'Life Science',
          teacher: 'Mr. Science Teacher',
          location: 'Science Lab 1',
          periodType: PeriodType.REGULAR
        },
        {
          dayOfWeek: DayOfWeek.THURSDAY,
          startTime: '10:15',
          endTime: '11:00',
          subject: 'Life Science',
          teacher: 'Mr. Science Teacher',
          location: 'Science Lab 1',
          periodType: PeriodType.REGULAR
        },
        {
          dayOfWeek: DayOfWeek.FRIDAY,
          startTime: '10:15',
          endTime: '11:00',
          subject: 'Life Science',
          teacher: 'Mr. Science Teacher',
          location: 'Science Lab 1',
          periodType: PeriodType.REGULAR
        }
      ],
      meetingPattern: MeetingPattern.DAILY,
      totalMinutesPerWeek: 225,
      breaks: [],
      holidays: [],
      specialSchedules: []
    },
    classroomLocation: {
      building: 'Science Wing',
      floor: '1st Floor',
      room: 'Science Lab 1',
      roomType: RoomType.LABORATORY,
      capacity: 30,
      accessibility: [AccessibilityFeature.WHEELCHAIR_ACCESSIBLE],
      equipment: ['Lab Tables', 'Microscopes', 'Safety Equipment', 'Digital Projector', 'Lab Storage'],
      gpsCoordinates: {
        latitude: 40.7138,
        longitude: -74.0050,
        accuracy: 5.0
      }
    },
    ...overrides
  });
}

/**
 * Factory function for creating high school classes (9-12) with advanced coursework, specialized teachers,
 * college preparation, and career readiness features.
 */
export function createMockHighSchoolClass(overrides: Partial<Class> = {}): Class {
  const gradeLevel = overrides.gradeLevel || GradeLevel.GRADE_11;
  
  return createMockClass({
    className: `AP Chemistry`,
    gradeLevel,
    classType: ClassType.ADVANCED_PLACEMENT,
    maxCapacity: 24,
    currentEnrollment: 22,
    subjects: [
      {
        subjectId: 'CHEM_AP',
        subjectName: 'Advanced Placement Chemistry',
        subjectCode: 'CHEM-AP',
        department: 'Science',
        credits: 1.5,
        hoursPerWeek: 7,
        primaryTeacher: 'TCH005',
        prerequisites: ['CHEM_1', 'MATH_ALGEBRA2'],
        standards: [],
        learningObjectives: [
          'Master college-level chemistry concepts',
          'Prepare for AP Chemistry examination',
          'Conduct advanced laboratory investigations',
          'Apply mathematical concepts to chemical problems'
        ]
      }
    ],
    schedule: {
      periods: [
        {
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '13:30',
          endTime: '14:55',
          subject: 'AP Chemistry',
          teacher: 'Dr. Chemistry',
          location: 'Chemistry Lab A',
          periodType: PeriodType.EXTENDED
        },
        {
          dayOfWeek: DayOfWeek.WEDNESDAY,
          startTime: '13:30',
          endTime: '14:55',
          subject: 'AP Chemistry',
          teacher: 'Dr. Chemistry',
          location: 'Chemistry Lab A',
          periodType: PeriodType.EXTENDED
        },
        {
          dayOfWeek: DayOfWeek.FRIDAY,
          startTime: '13:30',
          endTime: '14:55',
          subject: 'AP Chemistry',
          teacher: 'Dr. Chemistry',
          location: 'Chemistry Lab A',
          periodType: PeriodType.EXTENDED
        }
      ],
      meetingPattern: MeetingPattern.MONDAY_WEDNESDAY_FRIDAY,
      totalMinutesPerWeek: 255, // 85 minutes × 3 days
      breaks: [],
      holidays: [],
      specialSchedules: []
    },
    performanceMetrics: {
      averageAttendanceRate: 0.97,
      averageGPA: 3.8,
      passRate: 0.95,
      behaviorIncidents: 1,
      parentEngagement: 0.88,
      standardsProgress: [],
      lastUpdated: new Date(),
      trends: []
    },
    ...overrides
  });
}

/**
 * Factory function for creating special education classes with IEP compliance, specialized teachers,
 * accommodation requirements, and inclusive education features.
 */
export function createMockSpecialEducationClass(overrides: Partial<Class> = {}): Class {
  return createMockClass({
    className: `Special Education Resource Room`,
    gradeLevel: GradeLevel.GRADE_4,
    classType: ClassType.SPECIAL_EDUCATION,
    maxCapacity: 12,
    currentEnrollment: 10,
    primaryTeacher: createMockClassTeacher('TCH006', ClassTeacherRole.PRIMARY_TEACHER, {
      subjects: ['Special Education', 'Academic Support', 'Life Skills'],
      permissions: ['students.read', 'iep.manage', 'accommodations.implement'] as any[]
    }),
    assistantTeachers: [
      createMockClassTeacher('PARA001', ClassTeacherRole.PARAPROFESSIONAL, {
        subjects: ['Behavior Support'],
        contactHours: 30
      })
    ],
    studentRoster: mockStudentsDataset.slice(0, 10).map((student, index) => ({
      studentId: student.studentId,
      enrollmentDate: new Date(2024, 7, 15),
      status: RosterStatus.ENROLLED,
      specialNeeds: {
        hasIEP: true,
        has504Plan: false,
        accommodationLevel: AccommodationLevel.SUBSTANTIAL,
        specialServices: [
          'occupational_therapy',
          'speech_therapy',
          'reading_intervention',
          'behavior_support'
        ],
        assistiveTechnology: [
          'communication_device',
          'adaptive_keyboard',
          'text_to_speech',
          'visual_schedules'
        ]
      },
      accommodations: [
        {
          accommodationType: 'Extended Time',
          description: 'Time and a half for all assessments',
          frequency: 'As needed',
          implementationNotes: 'Apply to all tests and quizzes',
          effectiveDate: new Date(2024, 7, 15)
        },
        {
          accommodationType: 'Alternative Seating',
          description: 'Flexible seating options including standing desk',
          frequency: 'Daily',
          implementationNotes: 'Allow movement breaks every 20 minutes',
          effectiveDate: new Date(2024, 7, 15)
        }
      ],
      parentContacts: [student.parentGuardians?.[0]?.contactId || ''],
      emergencyContacts: [student.emergencyContacts?.[0]?.contactId || ''],
      notes: 'IEP meeting scheduled quarterly'
    })),
    specialPrograms: [
      {
        programId: 'SPED_RESOURCE',
        programName: 'Special Education Resource Program',
        programType: SpecialProgramType.SPECIAL_EDUCATION,
        eligibilityRequirements: ['IEP qualification', 'Educational assessment'],
        participatingStudents: mockStudentsDataset.slice(0, 10).map(s => s.studentId),
        coordinator: 'Special Education Coordinator',
        startDate: new Date(2024, 7, 15),
        endDate: new Date(2025, 4, 30)
      }
    ],
    resources: [
      {
        resourceId: 'SPED001',
        resourceType: ResourceType.EQUIPMENT,
        name: 'Sensory Tools Kit',
        description: 'Sensory regulation tools and fidgets',
        quantity: 15,
        condition: ResourceCondition.GOOD,
        location: 'SPED Resource Room',
        assignedTo: 'CLS006'
      }
    ],
    ...overrides
  });
}

/**
 * Factory function to create ClassConflictData for testing sync conflict resolution in offline-first
 * scenarios with various educational conflict types and resolution strategies.
 */
export function createClassConflictScenario(
  localClass: Class,
  remoteClass: Class,
  conflictType: ClassConflictType
): ClassConflictData {
  const conflictId = `CONF_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  return {
    conflictId,
    localClass,
    remoteClass,
    conflictType,
    conflictingFields: getConflictingFields(conflictType),
    resolutionStrategy: getResolutionStrategy(conflictType),
    detectedAt: new Date(),
    resolvedAt: undefined,
    resolvedBy: undefined,
    requiresManualReview: conflictType === ClassConflictType.TEACHER_ASSIGNMENT || 
                         conflictType === ClassConflictType.STUDENT_ROSTER,
    impactAssessment: {
      studentsAffected: localClass.currentEnrollment,
      teachersAffected: 1,
      scheduleDisruption: 'MODERATE' as any,
      academicImpact: 'MODERATE_IMPACT' as any,
      resourceConflicts: ['classroom_assignment', 'teacher_schedule'],
      resolutionPriority: 'HIGH' as any
    }
  };
}

/**
 * Determines conflicting fields based on conflict type for detailed conflict analysis.
 */
function getConflictingFields(conflictType: ClassConflictType): string[] {
  switch (conflictType) {
    case ClassConflictType.SCHEDULE_CONFLICT:
      return ['schedule.periods', 'schedule.meetingPattern'];
    case ClassConflictType.TEACHER_ASSIGNMENT:
      return ['primaryTeacher', 'assistantTeachers'];
    case ClassConflictType.STUDENT_ROSTER:
      return ['studentRoster', 'currentEnrollment'];
    case ClassConflictType.CAPACITY_LIMIT:
      return ['maxCapacity', 'currentEnrollment'];
    case ClassConflictType.ROOM_ASSIGNMENT:
      return ['classroomLocation'];
    default:
      return ['updatedAt'];
  }
}

/**
 * Determines appropriate resolution strategy based on conflict type and educational priorities.
 */
function getResolutionStrategy(conflictType: ClassConflictType): ClassConflictResolutionStrategy {
  switch (conflictType) {
    case ClassConflictType.SCHEDULE_CONFLICT:
      return ClassConflictResolutionStrategy.SCHEDULE_BASED;
    case ClassConflictType.TEACHER_ASSIGNMENT:
      return ClassConflictResolutionStrategy.PRINCIPAL_REVIEW;
    case ClassConflictType.STUDENT_ROSTER:
      return ClassConflictResolutionStrategy.MANUAL_REVIEW;
    case ClassConflictType.CAPACITY_LIMIT:
      return ClassConflictResolutionStrategy.CAPACITY_BASED;
    default:
      return ClassConflictResolutionStrategy.LATEST_WINS;
  }
}

/**
 * Generate a comprehensive set of related class data including diverse grade levels, educational programs,
 * and teacher assignments for performance and bulk operation testing.
 */
export function generateClassDataSet(classCount: number, academicYear: string = MOCK_ACADEMIC_YEAR) {
  const classes: Class[] = [];
  const teachers: ClassTeacher[] = [];
  const conflicts: ClassConflictData[] = [];
  
  // Generate diverse classes across all grade levels and types
  for (let i = 0; i < classCount; i++) {
    const gradeIndex = i % 13; // K-12
    const gradeLevel = [
      GradeLevel.KINDERGARTEN,
      GradeLevel.GRADE_1,
      GradeLevel.GRADE_2,
      GradeLevel.GRADE_3,
      GradeLevel.GRADE_4,
      GradeLevel.GRADE_5,
      GradeLevel.GRADE_6,
      GradeLevel.GRADE_7,
      GradeLevel.GRADE_8,
      GradeLevel.GRADE_9,
      GradeLevel.GRADE_10,
      GradeLevel.GRADE_11,
      GradeLevel.GRADE_12
    ][gradeIndex];
    
    const classType = i % 6 === 0 ? ClassType.HONORS :
                     i % 8 === 0 ? ClassType.SPECIAL_EDUCATION :
                     i % 10 === 0 ? ClassType.BILINGUAL :
                     ClassType.REGULAR;
    
    const mockClass = createMockClass({
      gradeLevel,
      classType,
      academicYear,
      className: generateClassName(gradeLevel, classType, i),
      status: i % 20 === 0 ? ClassStatus.PLANNING :
              i % 25 === 0 ? ClassStatus.INACTIVE :
              ClassStatus.ACTIVE
    });
    
    classes.push(mockClass);
    
    // Collect teachers from this class
    teachers.push(mockClass.primaryTeacher);
    teachers.push(...mockClass.assistantTeachers);
    teachers.push(...mockClass.substituteTeachers);
  }
  
  // Generate some conflicts for testing
  for (let i = 0; i < Math.min(5, Math.floor(classCount / 10)); i++) {
    const classA = classes[i * 2];
    const classB = { ...classA, updatedAt: Date.now() + 1000 }; // Simulate server update
    
    const conflictTypes = Object.values(ClassConflictType);
    const randomConflictType = conflictTypes[i % conflictTypes.length];
    
    conflicts.push(createClassConflictScenario(classA, classB, randomConflictType));
  }
  
  return { classes, teachers, conflicts };
}

/**
 * Generates appropriate class name based on grade level and type for realistic educational naming.
 */
function generateClassName(gradeLevel: GradeLevel, classType: ClassType, index: number): string {
  const gradeName = gradeLevel === GradeLevel.KINDERGARTEN ? 'K' : 
                   gradeLevel.replace('GRADE_', '');
  
  const section = String.fromCharCode(65 + (index % 4)); // A, B, C, D
  
  if (classType === ClassType.SPECIAL_EDUCATION) {
    return `Special Education Resource Room ${section}`;
  } else if (classType === ClassType.HONORS) {
    return `Grade ${gradeName} Honors Mathematics ${section}`;
  } else if (classType === ClassType.BILINGUAL) {
    return `Grade ${gradeName} Dual Language ${section}`;
  } else {
    const subjects = ['Mathematics', 'English Language Arts', 'Science', 'Social Studies'];
    const subject = subjects[index % subjects.length];
    return `Grade ${gradeName} ${subject} ${section}`;
  }
}

// Pre-built mock class objects for common testing scenarios
export const mockClassElementary = createMockElementaryClass({
  classId: 'CLS_ELEM_001',
  className: 'Grade 2 - Mrs. Johnson\'s Class',
  gradeLevel: GradeLevel.GRADE_2,
  status: ClassStatus.ACTIVE
});

export const mockClassMiddleSchool = createMockMiddleSchoolClass({
  classId: 'CLS_MS_001',
  className: '7th Grade Life Science',
  gradeLevel: GradeLevel.GRADE_7,
  status: ClassStatus.ACTIVE
});

export const mockClassHighSchool = createMockHighSchoolClass({
  classId: 'CLS_HS_001',
  className: 'AP Chemistry',
  gradeLevel: GradeLevel.GRADE_11,
  classType: ClassType.ADVANCED_PLACEMENT,
  status: ClassStatus.ACTIVE
});

export const mockClassSpecialEducation = createMockSpecialEducationClass({
  classId: 'CLS_SPED_001',
  className: 'Special Education Resource Room',
  classType: ClassType.SPECIAL_EDUCATION,
  status: ClassStatus.ACTIVE
});

export const mockClassHonors = createMockClass({
  classId: 'CLS_HON_001',
  className: 'Honors Algebra II',
  gradeLevel: GradeLevel.GRADE_10,
  classType: ClassType.HONORS,
  status: ClassStatus.ACTIVE,
  maxCapacity: 20,
  currentEnrollment: 18
});

export const mockClassBilingual = createMockClass({
  classId: 'CLS_BIL_001',
  className: 'Grade 3 Dual Language',
  gradeLevel: GradeLevel.GRADE_3,
  classType: ClassType.BILINGUAL,
  status: ClassStatus.ACTIVE,
  specialPrograms: [
    {
      programId: 'DUAL_LANG',
      programName: 'Dual Language Immersion Program',
      programType: SpecialProgramType.ENGLISH_LANGUAGE_LEARNER,
      eligibilityRequirements: ['Parent consent', 'Language assessment'],
      participatingStudents: mockStudentsDataset.slice(0, 20).map(s => s.studentId),
      coordinator: 'ELL Coordinator',
      startDate: new Date(2024, 7, 15),
      endDate: new Date(2025, 4, 30)
    }
  ]
});

export const mockClassInactive = createMockClass({
  classId: 'CLS_INACTIVE_001',
  className: 'Summer School Mathematics',
  gradeLevel: GradeLevel.GRADE_8,
  status: ClassStatus.INACTIVE,
  endDate: new Date(2024, 6, 30)
});

export const mockClassCompleted = createMockClass({
  classId: 'CLS_COMP_001',
  className: 'Grade 12 Government',
  gradeLevel: GradeLevel.GRADE_12,
  status: ClassStatus.COMPLETED,
  endDate: new Date(2024, 4, 30)
});

export const mockClassWithFullRoster = createMockClass({
  classId: 'CLS_FULL_001',
  className: 'Popular Elective Course',
  gradeLevel: GradeLevel.GRADE_9,
  maxCapacity: 25,
  currentEnrollment: 25,
  waitingList: mockStudentsDataset.slice(25, 30).map((student, index) => ({
    studentId: student.studentId,
    requestDate: new Date(2024, 8, 1 + index),
    priority: index + 1,
    requestedBy: 'PARENT',
    status: 'ACTIVE' as any,
    reason: 'Student interest in course content'
  }))
});

// Conflict scenarios for testing sync resolution
export const mockClassConflictSchedule = createClassConflictScenario(
  mockClassElementary,
  { ...mockClassElementary, schedule: { ...mockClassElementary.schedule, totalMinutesPerWeek: 250 } },
  ClassConflictType.SCHEDULE_CONFLICT
);

export const mockClassConflictTeacherAssignment = createClassConflictScenario(
  mockClassMiddleSchool,
  { ...mockClassMiddleSchool, primaryTeacher: { ...mockClassMiddleSchool.primaryTeacher, staffId: 'TCH999' } },
  ClassConflictType.TEACHER_ASSIGNMENT
);

export const mockClassConflictStudentRoster = createClassConflictScenario(
  mockClassHighSchool,
  { ...mockClassHighSchool, currentEnrollment: 25 },
  ClassConflictType.STUDENT_ROSTER
);

// Comprehensive dataset for performance testing
export const mockClassesDataset = generateClassDataSet(50).classes;

// Teacher assignments dataset
export const mockClassTeachers = generateClassDataSet(50).teachers;

// Invalid data for validation testing
export const mockInvalidClassData: Partial<Class>[] = [
  {
    classId: '', // Invalid: empty ID
    className: 'Test Class',
    maxCapacity: -5 // Invalid: negative capacity
  },
  {
    classId: 'CLS001',
    className: '', // Invalid: empty name
    currentEnrollment: 30,
    maxCapacity: 25 // Invalid: enrollment exceeds capacity
  },
  {
    classId: 'CLS002',
    className: 'Test Class',
    gradeLevel: 'INVALID_GRADE' as any, // Invalid: non-existent grade level
    status: 'INVALID_STATUS' as any // Invalid: non-existent status
  }
];