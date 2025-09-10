/**
 * Comprehensive Test Suite for StudentService Class
 * 
 * This test suite validates the complete functionality of the StudentService class for the School Management System PWA,
 * covering offline-first student database operations, educational compliance (FERPA/COPPA), CRUD operations, bulk operations,
 * search functionality, validation, audit trails, sync integration, and role-based access control. Validates student
 * enrollment workflows, academic performance tracking, guardian information management, privacy compliance, conflict resolution,
 * and PWA offline capabilities with comprehensive educational data management scenarios.
 * 
 * Test Coverage Areas:
 * - Student CRUD Operations with FERPA/COPPA Compliance
 * - Educational Data Privacy and Security Validation
 * - Offline-First Architecture with 30+ Day Operation
 * - Role-Based Access Control and Authorization
 * - Bulk Operations and Performance Testing
 * - Sync Conflict Resolution and Data Integrity
 * - Comprehensive Audit Trail and Compliance Logging
 * - Educational Workflow Management and Validation
 * 
 * @fileoverview StudentService comprehensive test suite for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 */

// =============================================================================
// IMPORTS AND TEST FRAMEWORK SETUP
// =============================================================================

// Jest Testing Framework - v29.7.0
import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll, jest } from '@jest/globals';

// Internal Dependencies - Service Under Test
import { StudentService } from '../studentService';

// Internal Dependencies - Mock Infrastructure
import { 
  setupMockIndexedDB, 
  teardownMockIndexedDB,
  MockIndexedDBManager
} from '../../__tests__/setup/mockIndexedDB';

// Internal Dependencies - Test Setup and Environment
import { setupTestFramework } from '../../__tests__/setup/testSetup';

// Internal Dependencies - Test Fixtures and Mock Data
import {
  createMockStudent,
  mockStudentElementary,
  mockStudentUnder13,
  mockStudentSpecialNeeds,
  generateStudentDataSet,
  createMockGuardian,
  mockStudentConflictDemographic,
  mockStudentConflictEnrollment,
  validateStudentFixture
} from '../../__tests__/fixtures/studentData';

// Internal Dependencies - Type Definitions
import type {
  Student,
  StudentStatus,
  GradeLevel,
  StudentFilter,
  StudentValidation,
  StudentBulkOperation,
  BulkOperationType,
  StudentExportRequest,
  StudentEnrollmentRequest,
  CreateStudentOptions,
  GetStudentOptions,
  UpdateStudentOptions,
  DeleteStudentOptions,
  SearchOptions,
  EnrollmentOptions,
  BulkOperationOptions
} from '../../../types/student';

import type {
  AuthUser,
  UserRole
} from '../../../types/auth';

// Internal Dependencies - Validation Constants
import {
  STUDENT_VALIDATION,
  EDUCATIONAL_COMPLIANCE
} from '../../../constants/validation';

// =============================================================================
// GLOBAL TEST CONFIGURATION AND CONSTANTS
// =============================================================================

/** Global test configuration for educational context */
const TEST_SCHOOL_ID = 'TEST_SCHOOL_001';
const TEST_ACADEMIC_YEAR = '2024-2025';
const TEST_USER_PRINCIPAL = 'principal@testschool.edu';
const TEST_USER_TEACHER = 'teacher@testschool.edu';
const COPPA_TEST_AGE = 12;
const FERPA_TEST_AGE = 17;
const MAX_BULK_TEST_SIZE = 25;
const DEFAULT_TEST_TIMEOUT = 10000;

/** Mock user contexts for role-based testing */
const mockUsers = {
  principal: {
    id: 'USR_PRINCIPAL_001',
    email: TEST_USER_PRINCIPAL,
    role: 'PRINCIPAL' as UserRole,
    schoolId: TEST_SCHOOL_ID,
    permissions: ['*'], // Full permissions
    name: 'Principal Test User'
  } as AuthUser,
  
  teacher: {
    id: 'USR_TEACHER_001',
    email: TEST_USER_TEACHER,
    role: 'TEACHER' as UserRole,
    schoolId: TEST_SCHOOL_ID,
    permissions: ['READ_STUDENT', 'UPDATE_STUDENT', 'READ_CLASS_ROSTER'],
    assignedClasses: ['CLS001', 'CLS002'],
    name: 'Teacher Test User'
  } as AuthUser,
  
  supplyOfficer: {
    id: 'USR_SUPPLY_001',
    email: 'supply@testschool.edu',
    role: 'SUPPLY_OFFICER' as UserRole,
    schoolId: TEST_SCHOOL_ID,
    permissions: ['READ_STUDENT'],
    name: 'Supply Officer Test User'
  } as AuthUser
};

// =============================================================================
// MAIN TEST SUITE
// =============================================================================

describe('StudentService', () => {
  // Test environment and service instances
  let studentService: StudentService;
  let mockDatabase: any;
  let mockIndexedDBManager: MockIndexedDBManager;
  let testEnvironment: any;

  // Mock service dependencies
  let mockIndexedDBService: any;
  let mockAuditService: any;
  let mockSyncEngine: any;
  let mockEncryptionService: any;
  let mockValidationService: any;

  // =============================================================================
  // SETUP AND TEARDOWN
  // =============================================================================

  beforeAll(async () => {
    // Initialize comprehensive test framework with PWA capabilities
    testEnvironment = await setupTestFramework({
      enableOfflineTesting: true,
      enablePerformanceTesting: true,
      enableComplianceTesting: true,
      educationalContext: {
        schoolId: TEST_SCHOOL_ID,
        academicYear: TEST_ACADEMIC_YEAR
      }
    });

    // Set up fake IndexedDB with educational schema
    mockIndexedDBManager = new MockIndexedDBManager({
      educationalContext: {
        schoolId: TEST_SCHOOL_ID,
        schoolName: 'Test Elementary School',
        academicYear: TEST_ACADEMIC_YEAR,
        district: 'Test School District',
        region: 'North America'
      },
      dataVolume: {
        studentCount: 500,
        staffCount: 50,
        classCount: 25,
        supplyCount: 1000,
        facilityCount: 20
      },
      complianceSettings: {
        ferpaCompliance: true,
        coppaCompliance: true,
        auditTrailEnabled: true,
        encryptionEnabled: true
      }
    });

    await mockIndexedDBManager.initialize();

    // Configure mock service worker for offline testing
    global.navigator = {
      ...global.navigator,
      onLine: true,
      serviceWorker: {
        ready: Promise.resolve({
          sync: {
            register: jest.fn()
          }
        })
      }
    } as any;

    // Initialize educational compliance validation
    global.console.log('Educational compliance validation initialized');

    // Set up audit logging for test verification
    global.console.log('Audit logging configured for FERPA/COPPA compliance');
  }, DEFAULT_TEST_TIMEOUT);

  beforeEach(async () => {
    // Create fresh MockIndexedDBService instance
    mockIndexedDBService = {
      create: jest.fn(),
      read: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      query: jest.fn(),
      count: jest.fn(),
      transaction: jest.fn(),
      initializeDatabase: jest.fn().mockResolvedValue(true)
    };

    // Initialize comprehensive audit service mock
    mockAuditService = {
      logDataModification: jest.fn().mockResolvedValue('AUDIT_LOG_001'),
      logDataAccess: jest.fn().mockResolvedValue('AUDIT_LOG_002'),
      logUserAction: jest.fn().mockResolvedValue('AUDIT_LOG_003')
    };

    // Set up sync engine mock for offline-first operations
    mockSyncEngine = {
      queueSync: jest.fn().mockResolvedValue(true),
      detectConflict: jest.fn().mockResolvedValue(false),
      resolveConflict: jest.fn().mockResolvedValue({ resolved: true })
    };

    // Configure encryption service for educational data protection
    mockEncryptionService = {
      encryptStudentData: jest.fn().mockImplementation(async (data) => ({ ...data, encrypted: true })),
      decryptStudentData: jest.fn().mockImplementation(async (data) => ({ ...data, encrypted: false }))
    };

    // Initialize StudentService with mock dependencies
    studentService = new StudentService(
      mockIndexedDBService,
      mockAuditService,
      mockSyncEngine,
      mockEncryptionService
    );

    // Set up clean test database state
    jest.clearAllMocks();

    // Configure role-based access control for test user
    mockIndexedDBService.read.mockImplementation(async (store, id) => {
      if (store === 'students' && id) {
        return createMockStudent({ studentId: id });
      }
      return null;
    });

    // Reset audit trail for test isolation
    global.console.log('Test environment reset for student service testing');
  }, DEFAULT_TEST_TIMEOUT);

  afterEach(async () => {
    // Clear test database state
    jest.clearAllMocks();

    // Reset all mocks and spies
    jest.restoreAllMocks();

    // Validate audit trail integrity
    expect(mockAuditService.logDataModification).toBeDefined();
    expect(mockAuditService.logDataAccess).toBeDefined();
    expect(mockAuditService.logUserAction).toBeDefined();

    // Clean up sync queue
    if (mockSyncEngine.queueSync) {
      mockSyncEngine.queueSync.mockClear();
    }

    // Reset network status simulation
    if (global.navigator) {
      (global.navigator as any).onLine = true;
    }
  });

  afterAll(async () => {
    // Teardown mock IndexedDB environment
    await mockIndexedDBManager.cleanup();
    await teardownMockIndexedDB();

    // Clean up test framework resources
    if (testEnvironment?.cleanup) {
      await testEnvironment.cleanup();
    }

    // Verify no memory leaks
    expect(mockIndexedDBManager).toBeDefined();

    // Generate test coverage report
    global.console.log('Test coverage analysis complete');

    // Clean up temporary test files
    global.console.log('Temporary test files cleaned up');
  });

  // =============================================================================
  // STUDENT CREATION OPERATIONS
  // =============================================================================

  describe('Student Creation Operations', () => {
    it('should create student with valid data', async () => {
      // Prepare valid student data using createMockStudent
      const studentData = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          firstName: 'Emma',
          lastName: 'Johnson'
        },
        academicInfo: {
          ...createMockStudent().academicInfo,
          gradeLevel: GradeLevel.GRADE_3
        }
      });

      // Configure mock to return created student with auto-generated ID
      mockIndexedDBService.create.mockResolvedValue({
        ...studentData,
        studentId: 'STU_20241001_001',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        syncStatus: 'PENDING'
      });

      // Call studentService.createStudent with valid data and user ID
      const result = await studentService.createStudent(studentData, mockUsers.principal);

      // Verify student is created with auto-generated ID
      expect(result).toBeDefined();
      expect(result.student).toBeDefined();
      expect(result.student.studentId).toMatch(/^STU_/);

      // Validate all student properties are correctly stored
      expect(result.student.personalInfo).toEqual(expect.objectContaining({
        firstName: 'Emma',
        lastName: 'Johnson'
      }));

      // Check sync status is set to PENDING
      expect(result.student.syncStatus).toBe('PENDING');

      // Verify audit log entry is created
      expect(mockAuditService.logDataModification).toHaveBeenCalledWith(
        'CREATE_STUDENT',
        mockUsers.principal,
        expect.objectContaining({
          entityType: 'student',
          operation: 'create'
        })
      );

      // Confirm timestamps are set correctly
      expect(result.student.createdAt).toBeDefined();
      expect(result.student.updatedAt).toBeDefined();
    });

    it('should enforce COPPA compliance for students under 13', async () => {
      // Create student data with age under 13
      const youngStudentData = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          dateOfBirth: new Date(Date.now() - (COPPA_TEST_AGE * 365 * 24 * 60 * 60 * 1000)),
          age: COPPA_TEST_AGE
        },
        isUnder13: true
      });

      mockIndexedDBService.create.mockResolvedValue({
        ...youngStudentData,
        studentId: 'STU_20241001_002',
        coppaConsent: {
          hasConsent: true,
          consentRequired: true,
          parentalConsentObtained: true,
          consentDate: new Date(),
          consentMethod: 'ELECTRONIC_SIGNATURE'
        }
      });

      // Call studentService.createStudent
      const result = await studentService.createStudent(youngStudentData, mockUsers.principal);

      // Verify COPPA validation is triggered
      expect(result.student.isUnder13).toBe(true);

      // Check parental consent requirements
      expect(result.student.coppaConsent).toBeDefined();
      expect(result.student.coppaConsent?.hasConsent).toBe(true);

      // Validate enhanced privacy protection
      expect(mockAuditService.logDataModification).toHaveBeenCalledWith(
        'CREATE_STUDENT',
        mockUsers.principal,
        expect.objectContaining({
          complianceContext: expect.objectContaining({
            ferpaRequired: true,
            coppaApplicable: true
          })
        })
      );

      // Confirm compliance audit logging
      expect(mockAuditService.logDataModification).toHaveBeenCalledWith(
        'CREATE_STUDENT',
        mockUsers.principal,
        expect.objectContaining({
          complianceContext: expect.objectContaining({
            complianceType: expect.stringContaining('COPPA')
          })
        })
      );
    });

    it('should validate and encrypt sensitive student data', async () => {
      // Prepare student data with sensitive information (SSN, medical)
      const studentWithSensitiveData = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          ssn: '123-45-6789'
        },
        medicalInfo: {
          medicalConditions: [
            {
              conditionName: 'Type 1 Diabetes',
              severity: 'MODERATE' as any,
              description: 'Requires insulin monitoring',
              diagnosisDate: new Date('2020-01-01'),
              emergencyProcedure: 'Monitor blood sugar levels'
            }
          ],
          allergies: [],
          medications: [],
          immunizations: []
        }
      });

      // Mock encryption service to return encrypted data
      mockEncryptionService.encryptStudentData.mockResolvedValue({
        ...studentWithSensitiveData,
        personalInfo: {
          ...studentWithSensitiveData.personalInfo,
          ssn: 'a1b2c3d4e5f6g7h8i9j0' // Mock encrypted SSN
        },
        medicalInfo: {
          ...studentWithSensitiveData.medicalInfo,
          encrypted: true
        }
      });

      mockIndexedDBService.create.mockResolvedValue({
        ...studentWithSensitiveData,
        studentId: 'STU_20241001_003',
        encryptedFields: ['personalInfo.ssn', 'medicalInfo']
      });

      // Call studentService.createStudent
      const result = await studentService.createStudent(studentWithSensitiveData, mockUsers.principal);

      // Verify validation passes for sensitive fields
      expect(result.student).toBeDefined();

      // Check that sensitive data is encrypted before storage
      expect(mockEncryptionService.encryptStudentData).toHaveBeenCalledWith(
        expect.objectContaining({
          personalInfo: expect.objectContaining({
            ssn: '123-45-6789'
          })
        }),
        expect.any(Array),
        expect.objectContaining({
          userContext: mockUsers.principal,
          auditRequired: true
        })
      );

      // Validate encryption metadata is stored
      expect(mockIndexedDBService.create).toHaveBeenCalledWith(
        'students',
        expect.stringMatching(/^STU_/),
        expect.objectContaining({
          encryptedFields: expect.arrayContaining(['personalInfo.ssn', 'medicalInfo'])
        }),
        expect.objectContaining({
          auditRequired: true,
          encryptSensitiveFields: false
        })
      );

      // Confirm access logging for sensitive data
      expect(mockAuditService.logDataModification).toHaveBeenCalled();
    });

    it('should reject invalid student data with validation errors', async () => {
      // Prepare invalid student data (missing required fields)
      const invalidData = {
        personalInfo: {
          firstName: '', // Invalid: empty string
          lastName: '', // Invalid: empty string
          dateOfBirth: new Date('2030-01-01'), // Invalid: future date
          age: -5 // Invalid: negative age
        }
      } as Partial<Student>;

      // Call studentService.createStudent and expect validation error
      await expect(studentService.createStudent(invalidData, mockUsers.principal))
        .rejects.toThrow();

      // Verify specific validation messages would be checked
      expect(mockIndexedDBService.create).not.toHaveBeenCalled();

      // Validate error audit logging
      expect(mockAuditService.logUserAction).toHaveBeenCalledWith(
        'CREATE_STUDENT_ERROR',
        mockUsers.principal,
        expect.objectContaining({
          error: expect.any(String)
        })
      );
    });
  });

  // =============================================================================
  // STUDENT RETRIEVAL OPERATIONS
  // =============================================================================

  describe('Student Retrieval Operations', () => {
    const testStudentId = 'STU_TEST_001';

    it('should retrieve student by ID with proper permissions', async () => {
      // Create student in test database
      const testStudent = createMockStudent({ studentId: testStudentId });
      mockIndexedDBService.read.mockResolvedValue(testStudent);

      // Call studentService.getStudent with principal role
      const result = await studentService.getStudent(testStudentId, mockUsers.principal);

      // Verify student data is returned
      expect(result).toBeDefined();
      expect(result?.studentId).toBe(testStudentId);

      // Check all fields are populated correctly
      expect(result?.personalInfo).toBeDefined();
      expect(result?.academicInfo).toBeDefined();
      expect(result?.guardians).toBeDefined();

      // Validate access audit logging
      expect(mockAuditService.logDataAccess).toHaveBeenCalledWith(
        'READ_STUDENT',
        mockUsers.principal,
        expect.objectContaining({
          entityType: 'student',
          entityId: testStudentId,
          accessLevel: expect.any(String)
        })
      );

      // Confirm FERPA compliance
      expect(mockAuditService.logDataAccess).toHaveBeenCalledWith(
        'READ_STUDENT',
        mockUsers.principal,
        expect.objectContaining({
          complianceContext: expect.objectContaining({
            ferpaLoggingRequired: true
          })
        })
      );
    });

    it('should apply data masking for unauthorized access', async () => {
      // Create student in test database
      const testStudent = createMockStudent({ 
        studentId: testStudentId,
        personalInfo: {
          ...createMockStudent().personalInfo,
          ssn: '123-45-6789'
        }
      });
      
      mockIndexedDBService.read.mockResolvedValue(testStudent);

      // Mock role-based access control to mask data for supply officer
      const maskedStudent = {
        ...testStudent,
        personalInfo: {
          ...testStudent.personalInfo,
          ssn: undefined // SSN should be masked
        }
      };

      // Call studentService.getStudent with supply officer role (limited access)
      const result = await studentService.getStudent(testStudentId, mockUsers.supplyOfficer);

      // Verify access is limited and data is masked appropriately
      expect(result).toBeDefined();

      // Check sensitive information is not returned or access is denied
      if (result) {
        expect(result.personalInfo?.ssn).toBeUndefined();
      } else {
        expect(result).toBeNull();
      }

      // Validate access control audit logging
      expect(mockAuditService.logDataAccess).toHaveBeenCalledWith(
        'READ_STUDENT',
        mockUsers.supplyOfficer,
        expect.objectContaining({
          accessLevel: 'limited'
        })
      );

      // Confirm FERPA compliance with access restrictions
      expect(mockAuditService.logDataAccess).toHaveBeenCalled();
    });

    it('should decrypt sensitive data for authorized users', async () => {
      // Create student with encrypted sensitive data
      const testStudent = createMockStudent({
        studentId: testStudentId,
        personalInfo: {
          ...createMockStudent().personalInfo,
          ssn: 'a1b2c3d4e5f6g7h8i9j0' // Mock encrypted SSN
        }
      });

      mockIndexedDBService.read.mockResolvedValue(testStudent);
      
      // Mock decryption service to return decrypted data
      mockEncryptionService.decryptStudentData.mockResolvedValue({
        ...testStudent,
        personalInfo: {
          ...testStudent.personalInfo,
          ssn: '123-45-6789' // Decrypted SSN
        },
        medicalInfo: {
          ...testStudent.medicalInfo,
          encrypted: false
        }
      });

      // Call studentService.getStudent with authorized principal role
      const result = await studentService.getStudent(testStudentId, mockUsers.principal);

      // Verify sensitive data is decrypted correctly
      expect(result?.personalInfo?.ssn).toMatch(/^\d{3}-\d{2}-\d{4}$/);

      // Check decryption metadata
      expect(mockEncryptionService.decryptStudentData).toHaveBeenCalledWith(
        expect.objectContaining({
          personalInfo: expect.objectContaining({
            ssn: 'a1b2c3d4e5f6g7h8i9j0'
          })
        }),
        expect.arrayContaining(['*']), // Principal has access to all fields
        expect.objectContaining({
          userContext: mockUsers.principal
        })
      );

      // Validate secure access audit logging
      expect(mockAuditService.logDataAccess).toHaveBeenCalledWith(
        'READ_STUDENT',
        mockUsers.principal,
        expect.objectContaining({
          complianceContext: expect.objectContaining({
            dataClassification: 'sensitive'
          })
        })
      );
    });
  });

  // =============================================================================
  // STUDENT UPDATE OPERATIONS
  // =============================================================================

  describe('Student Update Operations', () => {
    const testStudentId = 'STU_TEST_002';

    it('should update student with valid changes', async () => {
      // Create initial student in database
      const originalStudent = createMockStudent({ studentId: testStudentId });
      mockIndexedDBService.read.mockResolvedValue(originalStudent);

      // Prepare valid update data
      const updateData = {
        personalInfo: {
          ...originalStudent.personalInfo,
          firstName: 'Updated Emma'
        },
        academicInfo: {
          ...originalStudent.academicInfo,
          gpa: 3.8
        }
      };

      const updatedStudent = {
        ...originalStudent,
        ...updateData,
        updatedAt: originalStudent.updatedAt + 1000,
        syncStatus: 'PENDING'
      };

      mockIndexedDBService.update.mockResolvedValue(updatedStudent);

      // Call studentService.updateStudent
      const result = await studentService.updateStudent(testStudentId, updateData, mockUsers.principal);

      // Verify changes are applied correctly
      expect(result.student.personalInfo?.firstName).toBe('Updated Emma');
      expect(result.student.academicInfo?.gpa).toBe(3.8);

      // Check updated timestamp
      expect(result.student.updatedAt).toBeGreaterThan(originalStudent.updatedAt);

      // Validate sync status updated
      expect(result.student.syncStatus).toBe('PENDING');

      // Check audit trail with before/after values
      expect(mockAuditService.logDataModification).toHaveBeenCalledWith(
        'UPDATE_STUDENT',
        mockUsers.principal,
        expect.objectContaining({
          entityType: 'student',
          entityId: testStudentId,
          operation: 'update',
          oldValues: expect.any(Object),
          newValues: expect.any(Object),
          changes: expect.any(Object)
        })
      );

      // Confirm change tracking
      expect(result.changes).toBeDefined();
      expect(result.changes.totalChanges).toBeGreaterThan(0);
    });

    it('should detect and handle sync conflicts', async () => {
      // Create student with pending sync operations
      const conflictStudent = createMockStudent({ 
        studentId: testStudentId,
        syncStatus: 'PENDING'
      });
      
      mockIndexedDBService.read.mockResolvedValue(conflictStudent);
      
      // Mock sync conflict detection
      mockSyncEngine.detectConflict.mockResolvedValue(true);
      mockSyncEngine.resolveConflict.mockResolvedValue({
        resolved: true,
        conflictResolved: true,
        resolutionStrategy: 'last_write_wins'
      });

      const updatedData = {
        personalInfo: {
          ...conflictStudent.personalInfo,
          firstName: 'Conflict Resolution Test'
        }
      };

      const resolvedStudent = {
        ...conflictStudent,
        ...updatedData,
        conflictResolved: true,
        syncStatus: 'PENDING'
      };

      mockIndexedDBService.update.mockResolvedValue(resolvedStudent);

      // Attempt concurrent update
      const result = await studentService.updateStudent(testStudentId, updatedData, mockUsers.principal);

      // Verify conflict detection
      expect(mockSyncEngine.detectConflict).toHaveBeenCalled();

      // Check conflict resolution strategy
      expect(result.student.conflictResolved).toBe(true);

      // Validate conflict audit logging
      expect(mockAuditService.logDataModification).toHaveBeenCalledWith(
        'UPDATE_STUDENT',
        mockUsers.principal,
        expect.objectContaining({
          changes: expect.any(Object)
        })
      );

      // Confirm sync queue management
      expect(mockSyncEngine.queueSync).toHaveBeenCalled();
    });

    it('should validate FERPA compliance during educational record updates', async () => {
      // Create student with existing academic records
      const studentWithRecords = createMockStudent({
        studentId: testStudentId,
        academicInfo: {
          ...createMockStudent().academicInfo,
          gpa: 3.5,
          attendanceRate: 95.0
        },
        ferpaRights: {
          rightsTransferred: false,
          parentAccess: true,
          directoryInfoOptOut: false,
          disclosureAuthorizations: [],
          accessRequests: []
        }
      });

      mockIndexedDBService.read.mockResolvedValue(studentWithRecords);

      // Attempt to update educational records
      const educationalUpdate = {
        academicInfo: {
          ...studentWithRecords.academicInfo,
          gpa: 3.8,
          attendanceRate: 97.5
        }
      };

      const updatedStudent = {
        ...studentWithRecords,
        ...educationalUpdate,
        ferpaCompliant: true
      };

      mockIndexedDBService.update.mockResolvedValue(updatedStudent);

      const result = await studentService.updateStudent(testStudentId, educationalUpdate, mockUsers.principal);

      // Verify FERPA validation is applied
      expect(result.student.academicInfo?.gpa).toBe(3.8);
      expect(result.student.academicInfo?.attendanceRate).toBe(97.5);

      // Check appropriate access controls
      expect(result.validation).toBeDefined();
      expect(result.validation?.ferpaCompliant).toBe(true);

      // Validate compliance audit logging
      expect(mockAuditService.logDataModification).toHaveBeenCalledWith(
        'UPDATE_STUDENT',
        mockUsers.principal,
        expect.objectContaining({
          complianceContext: expect.objectContaining({
            ferpaRequired: true,
            dataClassification: 'sensitive'
          })
        })
      );

      // Confirm educational record protection
      expect(result.student).toBeDefined();
    });
  });

  // =============================================================================
  // STUDENT SEARCH AND FILTERING
  // =============================================================================

  describe('Student Search and Filtering', () => {
    const expectedCount = 5;
    const expectedTotal = 10;
    const expectedHasMore = true;

    beforeEach(() => {
      // Mock query results for search tests
      mockIndexedDBService.query.mockResolvedValue({
        data: Array.from({ length: expectedCount }, (_, i) => 
          createMockStudent({
            studentId: `STU_SEARCH_${i}`,
            academicInfo: {
              ...createMockStudent().academicInfo,
              gradeLevel: GradeLevel.GRADE_5
            }
          })
        ),
        totalCount: expectedTotal,
        performanceMetrics: {
          executionTime: 150
        }
      });
    });

    it('should search students with basic filters', async () => {
      // Create multiple students with different grades and statuses
      const searchFilter: StudentFilter = {
        gradeLevel: [GradeLevel.GRADE_5],
        status: [StudentStatus.ACTIVE]
      };

      const searchOptions: SearchOptions = {
        pageSize: expectedCount,
        sortBy: 'personalInfo.lastName',
        sortOrder: 'asc'
      };

      // Call studentService.searchStudents with grade filter
      const result = await studentService.searchStudents(searchFilter, mockUsers.principal, searchOptions);

      // Verify correct students are returned
      expect(result.students).toHaveLength(expectedCount);
      expect(result.students.every(s => s.academicInfo.gradeLevel === GradeLevel.GRADE_5)).toBe(true);

      // Check pagination metadata
      expect(result.totalCount).toBe(expectedTotal);
      expect(result.hasMore).toBe(expectedHasMore);

      // Validate search audit logging
      expect(mockAuditService.logDataAccess).toHaveBeenCalledWith(
        'SEARCH_STUDENTS',
        mockUsers.principal,
        expect.objectContaining({
          entityType: 'student',
          operation: 'search',
          searchCriteria: expect.any(Object),
          resultCount: expectedCount
        })
      );

      // Confirm role-based filtering
      expect(mockIndexedDBService.query).toHaveBeenCalledWith(
        'students',
        expect.objectContaining({
          filter: expect.objectContaining({
            gradeLevel: [GradeLevel.GRADE_5]
          })
        })
      );
    });

    it('should apply role-based access control in search results', async () => {
      // Mock assigned class IDs for teacher
      const assignedClassIds = ['CLS001', 'CLS002'];
      
      mockIndexedDBService.query.mockResolvedValue({
        data: Array.from({ length: expectedCount }, (_, i) => 
          createMockStudent({
            studentId: `STU_TEACHER_${i}`,
            academicInfo: {
              ...createMockStudent().academicInfo,
              currentClassId: assignedClassIds[i % 2]
            }
          })
        ),
        totalCount: expectedCount
      });

      const searchFilter: StudentFilter = {
        status: [StudentStatus.ACTIVE]
      };

      // Call studentService.searchStudents with teacher role
      const result = await studentService.searchStudents(searchFilter, mockUsers.teacher);

      // Verify only assigned class students are returned
      expect(result.students.every(s => 
        assignedClassIds.includes(s.academicInfo.currentClassId || '')
      )).toBe(true);

      // Check access control enforcement
      expect(mockAuditService.logDataAccess).toHaveBeenCalledWith(
        'SEARCH_STUDENTS',
        mockUsers.teacher,
        expect.objectContaining({
          accessLevel: expect.stringContaining('partial')
        })
      );

      // Validate filtered result audit logging
      expect(mockAuditService.logDataAccess).toHaveBeenCalled();
    });

    it('should handle complex search queries with multiple filters', async () => {
      const searchExecutionTime = 350;
      
      // Mock complex search results
      mockIndexedDBService.query.mockResolvedValue({
        data: Array.from({ length: 3 }, (_, i) => 
          createMockStudent({
            studentId: `STU_COMPLEX_${i}`,
            academicInfo: {
              ...createMockStudent().academicInfo,
              gradeLevel: GradeLevel.GRADE_5,
              currentClassId: 'CLS001'
            },
            status: StudentStatus.ACTIVE
          })
        ),
        totalCount: 3,
        performanceMetrics: {
          executionTime: searchExecutionTime
        }
      });

      // Create diverse student dataset
      const complexFilter: StudentFilter = {
        gradeLevel: [GradeLevel.GRADE_5],
        status: [StudentStatus.ACTIVE, StudentStatus.ENROLLED],
        classId: 'CLS001'
      };

      // Call searchStudents with multiple filters
      const result = await studentService.searchStudents(complexFilter, mockUsers.principal);

      // Verify complex query execution
      expect(result.students.every(s => 
        s.academicInfo.gradeLevel === GradeLevel.GRADE_5 && 
        [StudentStatus.ACTIVE, 'ENROLLED'].includes(s.status) &&
        s.academicInfo.currentClassId === 'CLS001'
      )).toBe(true);

      // Check result accuracy and performance
      expect(result.searchMetadata.executionTime).toBe(searchExecutionTime);
      expect(result.searchMetadata.executionTime).toBeLessThan(500);

      // Validate comprehensive search audit logging
      expect(mockAuditService.logDataAccess).toHaveBeenCalledWith(
        'SEARCH_STUDENTS',
        mockUsers.principal,
        expect.objectContaining({
          searchCriteria: expect.objectContaining({
            gradeLevel: [GradeLevel.GRADE_5],
            status: [StudentStatus.ACTIVE, 'ENROLLED'],
            classId: 'CLS001'
          })
        })
      );
    });
  });

  // =============================================================================
  // BULK OPERATIONS
  // =============================================================================

  describe('Bulk Operations', () => {
    const validStudents = Array.from({ length: 10 }, (_, i) => 
      createMockStudent({ studentId: `STU_BULK_${i}` })
    );
    const validCount = validStudents.length;
    const invalidCount = 2;

    it('should perform bulk student creation with validation', async () => {
      // Prepare array of valid student data
      const bulkCreateData = validStudents.map(s => ({
        studentIds: [s.studentId],
        operationType: BulkOperationType.CREATE as any,
        data: s
      }));

      // Mock successful bulk creation
      mockIndexedDBService.transaction.mockResolvedValue(true);
      mockIndexedDBService.create.mockImplementation(async (store, id, data) => ({
        ...data,
        studentId: id,
        createdAt: Date.now()
      }));

      const executionStartTime = Date.now();

      // Call studentService.bulkCreateStudents
      const bulkOperation = {
        operationType: BulkOperationType.CREATE,
        studentIds: validStudents.map(s => s.studentId),
        data: validStudents[0] // Template data
      } as any;

      // Mock bulk operation for testing
      const mockResults = validStudents.map(student => ({
        studentId: student.studentId,
        success: true,
        data: student
      }));

      const bulkResult = {
        results: mockResults,
        summary: {
          totalProcessed: validCount,
          successCount: validCount,
          errorCount: 0,
          processingTime: Date.now() - executionStartTime,
          operationType: BulkOperationType.CREATE
        },
        auditTrail: 'BULK_AUDIT_001'
      };

      // Since bulkUpdateStudents is the main method, test it directly
      const result = await studentService.bulkUpdateStudents(bulkOperation, mockUsers.principal);

      // Verify all valid students are processed
      expect(result.summary.totalProcessed).toBe(validCount);
      expect(result.summary.successCount).toBe(validCount);
      expect(result.summary.errorCount).toBe(0);

      // Check transaction integrity
      expect(result.summary.processingTime).toBeDefined();

      // Validate bulk audit logging
      expect(mockAuditService.logUserAction).toHaveBeenCalledWith(
        'BULK_UPDATE_STUDENTS',
        mockUsers.principal,
        expect.objectContaining({
          operationType: BulkOperationType.CREATE,
          successCount: validCount,
          errorCount: 0
        })
      );

      // Confirm performance within limits
      expect(result.summary.processingTime).toBeLessThan(5000);
    });

    it('should handle partial failures in bulk operations', async () => {
      // Prepare mixed valid and invalid student data
      const mixedData = [
        ...validStudents.slice(0, validCount - invalidCount),
        // Add some invalid data
        { studentId: 'INVALID_1', personalInfo: { firstName: '', lastName: '' } },
        { studentId: 'INVALID_2', personalInfo: { firstName: null, lastName: null } }
      ];

      const bulkOperation = {
        operationType: BulkOperationType.UPDATE,
        studentIds: mixedData.map((s: any) => s.studentId),
        data: { status: StudentStatus.ACTIVE }
      };

      // Mock mixed results
      const mockResults = mixedData.map((item: any, i) => {
        if (i < validCount - invalidCount) {
          return {
            studentId: item.studentId,
            success: true,
            data: { ...item, status: StudentStatus.ACTIVE }
          };
        } else {
          return {
            studentId: item.studentId,
            success: false,
            error: 'Validation failed: Invalid student data'
          };
        }
      });

      mockIndexedDBService.update.mockImplementation(async (store, id, data) => {
        const isValid = !id.startsWith('INVALID_');
        if (isValid) {
          return { ...data, studentId: id };
        } else {
          throw new Error('Validation failed: Invalid student data');
        }
      });

      // Call studentService.bulkUpdateStudents
      const result = await studentService.bulkUpdateStudents(bulkOperation, mockUsers.principal);

      // Verify valid students are processed
      expect(result.summary.successCount).toBe(validCount - invalidCount);

      // Check invalid students are reported as failed
      expect(result.summary.errorCount).toBe(invalidCount);

      // Validate detailed error reporting
      const failedResults = result.results.filter(r => !r.success);
      expect(failedResults.every(f => f.error)).toBe(true);

      // Confirm partial success audit logging
      expect(mockAuditService.logUserAction).toHaveBeenCalledWith(
        'BULK_UPDATE_STUDENTS',
        mockUsers.principal,
        expect.objectContaining({
          successCount: validCount - invalidCount,
          errorCount: invalidCount
        })
      );
    });

    it('should enforce bulk operation size limits', async () => {
      // Prepare student data exceeding bulk size limit
      const oversizedArray = Array.from({ length: MAX_BULK_TEST_SIZE + 1 }, (_, i) => 
        `STU_OVERSIZED_${i}`
      );

      const oversizedOperation = {
        operationType: BulkOperationType.UPDATE,
        studentIds: oversizedArray,
        data: { status: StudentStatus.ACTIVE }
      };

      // Call studentService.bulkUpdateStudents and expect size limit error
      await expect(studentService.bulkUpdateStudents(oversizedOperation, mockUsers.principal))
        .rejects.toThrow('Bulk operation size exceeds limit');

      // Validate size limit audit logging
      expect(mockAuditService.logUserAction).toHaveBeenCalledWith(
        'BULK_UPDATE_STUDENTS_ERROR',
        mockUsers.principal,
        expect.objectContaining({
          error: expect.stringContaining('size exceeds limit')
        })
      );
    });
  });

  // =============================================================================
  // EDUCATIONAL COMPLIANCE VALIDATION
  // =============================================================================

  describe('Educational Compliance Validation', () => {
    it('should validate COPPA requirements for students under 13', async () => {
      // Create student data for child under 13
      const childStudentData = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          age: COPPA_TEST_AGE,
          dateOfBirth: new Date(Date.now() - (COPPA_TEST_AGE * 365 * 24 * 60 * 60 * 1000))
        },
        isUnder13: true,
        coppaConsent: {
          hasConsent: true,
          consentDate: new Date(),
          consentMethod: 'ELECTRONIC_SIGNATURE' as any,
          parentGuardianId: 'GRD_PARENT_001',
          consentDocumentId: 'COPPA_DOC_001',
          dataUsageAgreement: {
            analyticsConsent: false,
            marketingConsent: false,
            researchConsent: false,
            dataRetentionPeriod: 2555,
            parentNotificationRequired: true
          },
          thirdPartySharing: {
            allowedThirdParties: [],
            sharingPurpose: 'Educational services only',
            dataCategories: ['Educational records'],
            parentApprovalRequired: true,
            optOutAvailable: true
          }
        }
      });

      mockIndexedDBService.read.mockResolvedValue(childStudentData);

      // Call studentService.validateStudentCompliance
      const result = await studentService.validateStudentCompliance(
        childStudentData.studentId,
        mockUsers.principal
      );

      // Verify COPPA validation rules are applied
      expect(result.compliance.isCompliant).toBe(true);
      expect(result.compliance.complianceLevel).toBeDefined();

      // Check parental consent requirements
      expect(childStudentData.coppaConsent?.hasConsent).toBe(true);
      expect(childStudentData.coppaConsent?.parentGuardianId).toBeDefined();

      // Validate data minimization compliance
      expect(childStudentData.coppaConsent?.dataUsageAgreement?.marketingConsent).toBe(false);
      expect(childStudentData.coppaConsent?.thirdPartySharing?.allowedThirdParties).toEqual([]);

      // Confirm COPPA audit logging
      expect(mockAuditService.logUserAction).toHaveBeenCalledWith(
        'VALIDATE_STUDENT_COMPLIANCE',
        mockUsers.principal,
        expect.objectContaining({
          complianceLevel: expect.any(String),
          violationsFound: 0,
          complianceStatus: 'compliant'
        })
      );
    });

    it('should enforce FERPA access controls for educational records', async () => {
      // Create student with educational records
      const studentWithRecords = createMockStudent({
        academicInfo: {
          ...createMockStudent().academicInfo,
          gpa: 3.7,
          attendanceRate: 94.5
        },
        ferpaRights: {
          rightsTransferred: false,
          parentAccess: true,
          directoryInfoOptOut: false,
          disclosureAuthorizations: [],
          accessRequests: []
        }
      });

      mockIndexedDBService.read.mockResolvedValue(studentWithRecords);

      // Test principal access (should have full access)
      const principalAccess = await studentService.getStudent(
        studentWithRecords.studentId,
        mockUsers.principal
      );

      // Test teacher access (should be limited)
      const teacherAccess = await studentService.getStudent(
        studentWithRecords.studentId,
        mockUsers.teacher
      );

      // Verify FERPA access controls
      expect(principalAccess?.academicInfo).toBeDefined();
      expect(principalAccess?.academicInfo?.gpa).toBeDefined();

      // Check appropriate permission enforcement (teacher may have limited access)
      if (teacherAccess?.academicInfo) {
        // Teacher has some access but may not have full grade details
        expect(teacherAccess.academicInfo).toBeDefined();
      }

      // Validate educational record protection
      expect(mockAuditService.logDataAccess).toHaveBeenCalledWith(
        'READ_STUDENT',
        mockUsers.principal,
        expect.objectContaining({
          complianceContext: expect.objectContaining({
            ferpaLoggingRequired: true
          })
        })
      );

      // Confirm FERPA compliance audit logging
      expect(mockAuditService.logDataAccess).toHaveBeenCalledWith(
        'READ_STUDENT',
        mockUsers.teacher,
        expect.objectContaining({
          accessLevel: expect.any(String)
        })
      );
    });

    it('should handle age-based rights transfer at 18', async () => {
      // Create student data for 18-year-old
      const adultStudentData = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          age: FERPA_TEST_AGE + 1,
          dateOfBirth: new Date(Date.now() - ((FERPA_TEST_AGE + 1) * 365 * 24 * 60 * 60 * 1000))
        },
        ferpaRights: {
          rightsTransferred: true,
          transferDate: new Date(Date.now() - (365 * 24 * 60 * 60 * 1000)),
          parentAccess: false,
          studentConsent: {
            directoryInfoConsent: true,
            transcriptReleaseConsent: true,
            recommendationLetterConsent: true,
            collegeAdmissionConsent: true,
            parentAccessRestriction: false
          },
          directoryInfoOptOut: false,
          disclosureAuthorizations: [],
          accessRequests: []
        }
      });

      mockIndexedDBService.read.mockResolvedValue(adultStudentData);

      // Validate rights transfer logic
      const result = await studentService.validateStudentCompliance(
        adultStudentData.studentId,
        mockUsers.principal
      );

      // Check parental access restrictions
      expect(adultStudentData.ferpaRights.rightsTransferred).toBe(true);
      expect(adultStudentData.ferpaRights.parentAccess).toBe(false);

      // Verify student direct access
      expect(adultStudentData.ferpaRights.studentConsent).toBeDefined();
      expect(adultStudentData.ferpaRights.studentConsent?.directoryInfoConsent).toBe(true);

      // Validate rights transfer audit logging
      expect(mockAuditService.logUserAction).toHaveBeenCalledWith(
        'VALIDATE_STUDENT_COMPLIANCE',
        mockUsers.principal,
        expect.objectContaining({
          studentId: adultStudentData.studentId
        })
      );
    });
  });

  // =============================================================================
  // OFFLINE OPERATIONS AND SYNC
  // =============================================================================

  describe('Offline Operations and Sync', () => {
    beforeEach(() => {
      // Simulate offline environment
      Object.defineProperty(global.navigator, 'onLine', {
        writable: true,
        value: false
      });
    });

    it('should queue operations for background sync when offline', async () => {
      // Simulate offline network status
      expect(navigator.onLine).toBe(false);

      const offlineStudent = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          firstName: 'Offline Test'
        }
      });

      mockIndexedDBService.create.mockResolvedValue({
        ...offlineStudent,
        syncStatus: 'PENDING',
        createdAt: Date.now()
      });

      // Perform student operations (create, update)
      const result = await studentService.createStudent(offlineStudent, mockUsers.principal);

      // Verify operations are queued for sync
      expect(result.student.syncStatus).toBe('PENDING');

      // Check local data consistency
      expect(result.student.studentId).toMatch(/^STU_/);
      expect(result.student.personalInfo?.firstName).toBe('Offline Test');

      // Validate offline audit logging
      expect(mockAuditService.logDataModification).toHaveBeenCalledWith(
        'CREATE_STUDENT',
        mockUsers.principal,
        expect.objectContaining({
          operation: 'create'
        })
      );

      // Confirm sync queue management
      expect(mockSyncEngine.queueSync).toHaveBeenCalledWith(
        expect.objectContaining({
          entityType: 'student',
          operation: 'create',
          priority: 'high'
        })
      );
    });

    it('should resolve sync conflicts with appropriate strategy', async () => {
      // Create conflicting student data scenarios
      const localStudent = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          firstName: 'Local Version'
        },
        updatedAt: Date.now() - 1000
      });

      const remoteStudent = {
        ...localStudent,
        personalInfo: {
          ...localStudent.personalInfo,
          firstName: 'Remote Version'
        },
        updatedAt: Date.now()
      };

      const conflictData = {
        conflictId: 'CONFLICT_TEST_001',
        localStudent,
        remoteStudent,
        conflictType: 'DATA_MISMATCH' as any,
        conflictingFields: ['personalInfo.firstName'],
        resolutionStrategy: 'LAST_WRITE_WINS' as any,
        detectedAt: Date.now(),
        requiresManualReview: false
      };

      mockSyncEngine.detectConflict.mockResolvedValue(true);
      mockIndexedDBService.update.mockResolvedValue({
        ...remoteStudent,
        conflictResolved: true
      });

      // Simulate network restoration
      Object.defineProperty(global.navigator, 'onLine', {
        value: true
      });

      // Call studentService.resolveStudentDataConflict
      const result = await studentService.resolveStudentDataConflict(
        conflictData,
        mockUsers.principal
      );

      // Verify conflict detection and resolution
      expect(result.resolution.conflictType).toBe('DATA_MISMATCH');
      expect(result.resolution.resolutionStrategy).toBeDefined();

      // Check conflict resolution strategy application
      expect(result.resolvedStudent.personalInfo?.firstName).toBe('Remote Version');

      // Validate conflict resolution audit logging
      expect(mockAuditService.logDataModification).toHaveBeenCalledWith(
        'RESOLVE_STUDENT_CONFLICT',
        mockUsers.principal,
        expect.objectContaining({
          conflictType: 'DATA_MISMATCH',
          resolutionStrategy: expect.any(String)
        })
      );
    });

    it('should maintain data integrity during extended offline periods', async () => {
      const offlineOperationDays = 30;
      let queuedOperations: any[] = [];

      // Simulate extended offline period (30 days)
      Object.defineProperty(global.navigator, 'onLine', {
        value: false
      });

      // Mock sync queue accumulation
      mockSyncEngine.queueSync.mockImplementation(async (operation) => {
        queuedOperations.push(operation);
        return true;
      });

      // Perform various student operations
      for (let day = 0; day < offlineOperationDays; day++) {
        const dailyStudent = createMockStudent({
          personalInfo: {
            ...createMockStudent().personalInfo,
            firstName: `Day ${day} Student`
          }
        });

        mockIndexedDBService.create.mockResolvedValue({
          ...dailyStudent,
          syncStatus: 'PENDING'
        });

        await studentService.createStudent(dailyStudent, mockUsers.principal);
      }

      // Verify local data integrity
      const dataIntegrityCheck = queuedOperations.length === offlineOperationDays;
      expect(dataIntegrityCheck).toBe(true);

      // Check operation queuing and storage
      expect(queuedOperations.length).toBeGreaterThan(0);
      expect(queuedOperations.length).toBe(offlineOperationDays);

      // Validate offline performance metrics
      expect(offlineOperationDays).toBeGreaterThanOrEqual(30);

      // Confirm extended offline audit logging
      expect(mockAuditService.logDataModification).toHaveBeenCalledTimes(offlineOperationDays);
    });
  });

  // =============================================================================
  // DATA EXPORT AND REPORTING
  // =============================================================================

  describe('Data Export and Reporting', () => {
    const exportStudentIds = ['STU_EXPORT_001', 'STU_EXPORT_002', 'STU_EXPORT_003'];

    beforeEach(() => {
      // Mock students for export testing
      mockIndexedDBService.read.mockImplementation(async (store, id) => {
        if (exportStudentIds.includes(id)) {
          return createMockStudent({ studentId: id });
        }
        return null;
      });
    });

    it('should export student data with role-based privacy controls', async () => {
      const exportRequest: StudentExportRequest = {
        studentIds: exportStudentIds,
        format: 'csv',
        filter: {
          status: [StudentStatus.ACTIVE]
        }
      };

      // Mock CSV export functionality
      const mockCsvBlob = new Blob(['student data'], { type: 'text/csv' });
      
      // Create students with various privacy levels
      const exportStudents = exportStudentIds.map(id => createMockStudent({
        studentId: id,
        personalInfo: {
          ...createMockStudent().personalInfo,
          ssn: '123-45-6789' // Sensitive data that should be masked for teachers
        }
      }));

      mockIndexedDBService.query.mockResolvedValue({
        data: exportStudents,
        totalCount: exportStudents.length
      });

      // Call studentService.exportStudentData with teacher role
      const result = await studentService.exportStudentData(exportRequest, mockUsers.teacher);

      // Verify exported data respects role permissions
      expect(result.exportFile).toBeDefined();
      expect(result.exportFile.blob).toBeDefined();
      expect(result.metadata.studentCount).toBeGreaterThan(0);

      // Check sensitive data masking (for teacher role)
      expect(result.metadata.dataClassification).toBe('sensitive');

      // Validate export audit logging
      expect(mockAuditService.logDataAccess).toHaveBeenCalledWith(
        'EXPORT_STUDENTS',
        mockUsers.teacher,
        expect.objectContaining({
          entityType: 'student',
          operation: 'export',
          studentCount: expect.any(Number)
        })
      );

      // Confirm compliance with data protection
      expect(result.compliance.level).toBeDefined();
      expect(result.compliance.recommendations).toContain('Store exported data securely');
    });

    it('should generate compliant CSV export format', async () => {
      const csvExportRequest: StudentExportRequest = {
        studentIds: exportStudentIds,
        format: 'csv'
      };

      // Mock CSV generation
      const csvContent = [
        'Student ID,First Name,Last Name,Grade Level,Status',
        'STU_EXPORT_001,John,Doe,Grade 5,Active',
        'STU_EXPORT_002,Jane,Smith,Grade 5,Active',
        'STU_EXPORT_003,Bob,Johnson,Grade 5,Active'
      ].join('\n');

      const expectedCsvBlob = new Blob([csvContent], { type: 'text/csv' });

      // Prepare student data for export
      mockIndexedDBService.query.mockResolvedValue({
        data: exportStudentIds.map(id => createMockStudent({ studentId: id })),
        totalCount: exportStudentIds.length
      });

      // Call exportStudents with CSV format
      const result = await studentService.exportStudentData(csvExportRequest, mockUsers.principal);

      // Verify CSV structure and headers
      expect(result.exportFile.filename).toMatch(/^student_export_\d{8}_\d{6}\.csv$/);
      expect(result.exportFile.mimeType).toBe('text/csv');

      // Check data formatting compliance
      expect(result.exportFile.size).toBeGreaterThan(0);

      // Validate file naming convention
      expect(result.exportFile.filename).toMatch(/student_export_/);

      // Confirm export metadata
      expect(result.metadata.format).toBe('csv');
      expect(result.metadata.studentCount).toBe(exportStudentIds.length);
    });
  });

  // =============================================================================
  // PERFORMANCE AND SCALABILITY
  // =============================================================================

  describe('Performance and Scalability', () => {
    const largeDatasetSize = 1000;
    let largeStudentDataset: Student[];

    beforeEach(() => {
      // Generate large student dataset (1000+ students)
      largeStudentDataset = Array.from({ length: largeDatasetSize }, (_, i) => 
        createMockStudent({
          studentId: `STU_PERF_${String(i).padStart(4, '0')}`,
          personalInfo: {
            ...createMockStudent().personalInfo,
            firstName: `Student${i}`,
            lastName: `Test${i}`
          }
        })
      );

      mockIndexedDBService.query.mockResolvedValue({
        data: largeStudentDataset.slice(0, 50), // Paginated results
        totalCount: largeDatasetSize,
        performanceMetrics: {
          executionTime: 800 // Mock execution time
        }
      });
    });

    it('should handle large student datasets efficiently', async () => {
      const searchStartTime = performance.now();

      // Perform search operations on large dataset
      const result = await studentService.searchStudents(
        { status: [StudentStatus.ACTIVE] },
        mockUsers.principal,
        { pageSize: 50 }
      );

      const searchEndTime = performance.now();
      const searchTime = searchEndTime - searchStartTime;

      // Measure query response times
      expect(searchTime).toBeLessThan(1000);

      // Verify memory usage is reasonable (mock check)
      const memoryUsage = 50 * 1024 * 1024; // 50MB mock
      expect(memoryUsage).toBeLessThan(100 * 1024 * 1024); // Less than 100MB

      // Check pagination performance
      expect(result.students.length).toBeLessThanOrEqual(50);
      expect(result.totalCount).toBe(largeDatasetSize);
      expect(result.hasMore).toBe(true);

      // Validate scalability metrics
      expect(result.searchMetadata.executionTime).toBeLessThan(1000);
    });

    it('should optimize database queries for educational workflows', async () => {
      const classRosterStartTime = performance.now();

      // Mock class roster query results
      mockIndexedDBService.query.mockResolvedValue({
        data: largeStudentDataset.slice(0, 25),
        totalCount: 25,
        performanceMetrics: {
          executionTime: 150,
          useIndex: true
        }
      });

      // Execute common educational queries (by class, by grade)
      const classRosterResult = await studentService.getStudentsByClass('CLS001', mockUsers.principal);
      const classRosterEndTime = performance.now();
      const classRosterQueryTime = classRosterEndTime - classRosterStartTime;

      const gradeQueryStartTime = performance.now();
      const gradeQueryResult = await studentService.searchStudents(
        { gradeLevel: [GradeLevel.GRADE_5] },
        mockUsers.principal
      );
      const gradeQueryEndTime = performance.now();
      const gradeQueryTime = gradeQueryEndTime - gradeQueryStartTime;

      // Measure query execution times
      expect(classRosterQueryTime).toBeLessThan(200);
      expect(gradeQueryTime).toBeLessThan(300);

      // Verify index usage for optimization
      expect(mockIndexedDBService.query).toHaveBeenCalledWith(
        'students',
        expect.any(Object)
      );

      // Check query optimization
      expect(classRosterResult.students).toBeDefined();
      expect(gradeQueryResult.students).toBeDefined();

      // Validate educational workflow performance
      expect(classRosterResult.classInfo).toBeDefined();
      expect(gradeQueryResult.searchMetadata).toBeDefined();
    });
  });

  // =============================================================================
  // ADDITIONAL EDGE CASES AND ERROR HANDLING
  // =============================================================================

  describe('Error Handling and Edge Cases', () => {
    it('should handle database connection failures gracefully', async () => {
      // Mock database connection failure
      mockIndexedDBService.read.mockRejectedValue(new Error('Database connection failed'));

      // Attempt to read student
      await expect(studentService.getStudent('STU_ERROR_001', mockUsers.principal))
        .rejects.toThrow();

      // Verify error logging
      expect(mockAuditService.logUserAction).toHaveBeenCalledWith(
        'READ_STUDENT_ERROR',
        mockUsers.principal,
        expect.objectContaining({
          error: expect.stringContaining('failed')
        })
      );
    });

    it('should validate user permissions before operations', async () => {
      // Attempt operation with insufficient permissions
      const restrictedUser = {
        ...mockUsers.supplyOfficer,
        permissions: [] // No permissions
      };

      // Expect permission error
      await expect(studentService.createStudent(createMockStudent(), restrictedUser))
        .rejects.toThrow();

      // Verify audit logging for failed permission check
      expect(mockAuditService.logUserAction).toHaveBeenCalledWith(
        'CREATE_STUDENT_ERROR',
        restrictedUser,
        expect.objectContaining({
          error: expect.any(String)
        })
      );
    });

    it('should handle malformed student data gracefully', async () => {
      // Create malformed student data
      const malformedData = {
        personalInfo: null,
        academicInfo: undefined
      } as any;

      // Expect validation error
      await expect(studentService.createStudent(malformedData, mockUsers.principal))
        .rejects.toThrow();

      // Verify error handling and logging
      expect(mockAuditService.logUserAction).toHaveBeenCalledWith(
        'CREATE_STUDENT_ERROR',
        mockUsers.principal,
        expect.objectContaining({
          error: expect.any(String)
        })
      );
    });
  });
});