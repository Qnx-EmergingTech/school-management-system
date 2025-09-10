/**
 * Comprehensive test suite for the IndexedDBService class, validating offline-first educational 
 * database operations including CRUD functionality, FERPA/COPPA compliance, data encryption, 
 * sync queue management, role-based access control, and audit logging. Tests cover educational 
 * scenarios including student enrollment, attendance tracking, supply management, and 
 * infrastructure assessment with realistic offline-first PWA operations, conflict resolution, 
 * performance optimization, and comprehensive educational data privacy compliance validation.
 * 
 * This test suite provides complete coverage of all IndexedDBService functionality with 
 * educational context, ensuring reliable offline-first operations, data integrity, security,
 * and compliance with educational data protection regulations including FERPA and COPPA.
 * 
 * @fileoverview IndexedDBService comprehensive test suite
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// Core testing framework - Jest 29.7+ with educational PWA testing capabilities
import {
  describe,
  beforeEach,
  afterEach,
  beforeAll,
  afterAll,
  it,
  expect,
  jest
} from '@jest/globals';

// Primary service under test - IndexedDBService with offline-first educational operations
import { IndexedDBService } from '../indexedDBService';

// Comprehensive test setup and teardown utilities
import { setupTestFramework, teardownTestFramework } from '../../__tests__/setup/testSetup';

// IndexedDB mocking infrastructure with educational context
import {
  setupMockIndexedDB,
  teardownMockIndexedDB,
  createMockDatabase,
  seedTestData,
  clearTestData,
  mockEncryptedStorage,
  mockSyncOperation
} from '../../__tests__/setup/mockIndexedDB';

// Educational test data fixtures with FERPA/COPPA compliance
import {
  createMockStudent,
  createMockStudentUnder13,
  createMockStudentOver18,
  createMockSpecialNeedsStudent,
  generateStudentDataSet,
  createConflictScenario
} from '../../__tests__/fixtures/studentData';

// Educational testing utilities with compliance validation
import {
  expectEducationalValidation,
  expectEducationalAuditTrail,
  expectOfflineCapability,
  waitForEducationalOperation,
  simulateOfflineEducationalScenario,
  measureEducationalPerformance,
  renderEducationalComponent,
  createEducationalTestEnvironment,
  simulateEducationalWorkflow,
  validateEducationalCompliance,
  testOfflineFirstCapabilities
} from '../../__tests__/utils/testUtils';

// Educational type definitions
import { Student } from '../../types/student';
import { Staff } from '../../types/staff';
import { Supply } from '../../types/supply';
import { Infrastructure } from '../../types/infrastructure';
import { DatabaseConfig } from '../../types/database';
import { SyncQueueEntry } from '../../types/database';
import { AuditLogEntry } from '../../types/database';
import { UserRole } from '../../constants/roles';
import { DATABASE_NAME } from '../../constants/storage';

// Performance and compliance constants
const TEST_TIMEOUT = 30000; // Extended timeout for comprehensive educational database operations including sync and validation
const EDUCATIONAL_TEST_CONFIG = { 
  schoolId: 'TEST_SCHOOL_001', 
  academicYear: '2024-2025', 
  ferpaCompliant: true, 
  coppaEnabled: true 
};
const MOCK_USER_CONTEXTS = { 
  principal: { userId: 'principal-001', role: 'PRINCIPAL', permissions: ['all'] }, 
  teacher: { userId: 'teacher-001', role: 'TEACHER', permissions: ['students', 'attendance'] } 
};
const PERFORMANCE_THRESHOLDS = { 
  queryTime: 1000, 
  syncTime: 30000, 
  encryptionTime: 500, 
  auditLogTime: 200 
};
const SYNC_CONFLICT_SCENARIOS = { 
  demographic: 'student_info_conflict', 
  enrollment: 'status_conflict', 
  guardian: 'contact_conflict', 
  medical: 'health_info_conflict' 
};

/**
 * Initialize comprehensive test environment for IndexedDBService testing including fake IndexedDB, 
 * educational test data, user contexts, and compliance validation setup
 */
const setupTestEnvironment = async (resetDatabase = true): Promise<void> => {
  // Initialize Jest testing framework with educational PWA-specific configuration and extended timeouts
  await setupTestFramework({
    timeout: TEST_TIMEOUT,
    educational: true,
    ferpaCompliant: true,
    coppaEnabled: true
  });

  // Set up fake IndexedDB implementation with educational database schema and object stores
  await setupMockIndexedDB({
    databaseName: DATABASE_NAME,
    version: 1,
    educational: true,
    ferpaCompliant: true,
    objectStores: ['students', 'staff', 'classes', 'attendance', 'supplies', 'infrastructure', 'audit_logs', 'sync_queue']
  });

  if (resetDatabase) {
    // Clear existing data and create fresh educational test data
    await clearTestData();
    await seedTestData({
      students: 10,
      staff: 5,
      classes: 3,
      supplies: 15,
      infrastructure: 8,
      includeFerpaData: true,
      includeCoppaData: true
    });
  }

  // Configure user authentication contexts for all educational roles
  await createEducationalTestEnvironment({
    userContexts: MOCK_USER_CONTEXTS,
    schoolConfig: EDUCATIONAL_TEST_CONFIG,
    complianceConfig: {
      ferpa: true,
      coppa: true,
      auditLogging: true,
      dataEncryption: true
    }
  });

  // Set up mock encryption environment for sensitive educational data
  mockEncryptedStorage({
    algorithm: 'AES-256-GCM',
    keyDerivation: 'PBKDF2',
    saltLength: 32,
    encryptSensitiveFields: true
  });

  // Initialize sync queue testing environment for offline-first operation validation
  mockSyncOperation({
    queueEnabled: true,
    conflictResolution: true,
    offlineFirst: true,
    backgroundSync: true
  });
};

/**
 * Clean up test environment after IndexedDBService testing including database cleanup, 
 * mock restoration, and resource disposal
 */
const teardownTestEnvironment = async (): Promise<void> => {
  // Clear all educational test data from mock IndexedDB
  await clearTestData();

  // Reset fake IndexedDB implementation and restore original browser APIs
  await teardownMockIndexedDB();

  // Complete comprehensive test environment cleanup and resource disposal
  await teardownTestFramework();

  // Clear Jest mocks and reset state
  jest.clearAllMocks();
  jest.restoreAllMocks();
};

/**
 * Factory function to create IndexedDBService instance configured for testing with educational 
 * context, mock encryption, and compliance settings
 */
const createTestIndexedDBService = async (config?: Partial<DatabaseConfig>): Promise<IndexedDBService> => {
  const defaultConfig: DatabaseConfig = {
    name: DATABASE_NAME,
    version: 1,
    educational: true,
    ferpaCompliant: true,
    coppaEnabled: true,
    encryptionEnabled: true,
    auditLoggingEnabled: true,
    offlineFirst: true,
    syncQueueEnabled: true,
    ...config
  };

  const service = new IndexedDBService();
  await service.initialize(defaultConfig);
  return service;
};

/**
 * Comprehensive validation function for educational data compliance including FERPA audit trails, 
 * COPPA consent tracking, and privacy protection verification
 */
const validateEducationalCompliance = async (
  service: IndexedDBService, 
  options: ComplianceValidationOptions
): Promise<ComplianceValidationResult> => {
  return await validateEducationalCompliance(service, {
    scope: options.scope || 'full',
    auditRequired: options.auditRequired !== false,
    ferpaValidation: true,
    coppaValidation: true,
    privacyChecks: true,
    dataEncryptionValidation: true,
    ...options
  });
};

/**
 * Simulate comprehensive offline educational operations including enrollment, attendance, 
 * supply management with background sync and conflict resolution testing
 */
const simulateOfflineEducationalOperation = async (
  service: IndexedDBService,
  operationType: OfflineOperationType,
  config: OfflineSimulationConfig
): Promise<OfflineOperationResult> => {
  return await simulateOfflineEducationalScenario(service, {
    operationType,
    duration: config.duration || 30000,
    dataVolume: config.dataVolume || 100,
    conflictScenarios: config.conflictScenarios || [],
    networkConditions: config.networkConditions || ['offline', 'intermittent', 'online'],
    ...config
  });
};

// Main test suite for IndexedDBService
describe('IndexedDBService', () => {
  let service: IndexedDBService;

  // Global setup and teardown
  beforeAll(async () => {
    await setupTestEnvironment();
  }, TEST_TIMEOUT);

  afterAll(async () => {
    await teardownTestEnvironment();
  }, TEST_TIMEOUT);

  beforeEach(async () => {
    service = await createTestIndexedDBService();
  });

  afterEach(async () => {
    if (service) {
      await service.cleanup();
    }
    jest.clearAllMocks();
  });

  /**
   * Student Profile Management with FERPA Compliance
   * Test comprehensive student profile CRUD operations with FERPA compliance including 
   * audit trails, role-based access, and PII encryption
   */
  describe('Student Profile Management with FERPA Compliance', () => {
    it('should create student profile with encrypted PII data', async () => {
      // Arrange
      const studentData = createMockStudent({
        personalInfo: {
          firstName: 'John',
          lastName: 'Doe',
          ssn: '123-45-6789',
          dateOfBirth: new Date('2010-05-15')
        },
        isUnder13: true,
        coppaConsent: {
          hasConsent: true,
          consentDate: new Date(),
          consentMethod: 'electronic_signature',
          parentGuardianId: 'parent-001'
        }
      });

      // Act
      const startTime = Date.now();
      const studentId = await service.createStudent(studentData);
      const endTime = Date.now();

      // Assert
      expect(studentId).toBeDefined();
      expect(typeof studentId).toBe('string');
      expect(endTime - startTime).toBeLessThan(PERFORMANCE_THRESHOLDS.queryTime);

      // Validate student was stored with encryption
      const storedStudent = await service.getStudent(studentId);
      expect(storedStudent).toBeDefined();
      expect(storedStudent!.personalInfo.firstName).toBe('John');
      expect(storedStudent!.personalInfo.lastName).toBe('Doe');

      // Verify sensitive data is encrypted (SSN should not be stored in plain text)
      await expectEducationalValidation(service, 'student', studentId, {
        encryptedFields: ['personalInfo.ssn'],
        ferpaCompliant: true,
        auditTrailExists: true
      });

      // Verify COPPA consent is properly recorded
      expect(storedStudent!.coppaConsent).toBeDefined();
      expect(storedStudent!.coppaConsent!.hasConsent).toBe(true);
      expect(storedStudent!.isUnder13).toBe(true);

      // Verify audit trail creation
      await expectEducationalAuditTrail(service, {
        entityType: 'student',
        entityId: studentId,
        operation: 'CREATE',
        userId: expect.any(String),
        timestamp: expect.any(Number)
      });
    });

    it('should retrieve student with role-based data filtering', async () => {
      // Arrange
      const studentData = createMockStudent();
      const studentId = await service.createStudent(studentData);

      // Test different user roles and their access levels
      const roleTests = [
        {
          role: UserRole.PRINCIPAL,
          expectedFields: ['personalInfo', 'academicInfo', 'medicalInfo', 'guardians'],
          canAccessSensitive: true
        },
        {
          role: UserRole.TEACHER,
          expectedFields: ['personalInfo', 'academicInfo'],
          canAccessSensitive: false
        }
      ];

      for (const roleTest of roleTests) {
        // Act
        const retrievedStudent = await service.getStudent(studentId, {
          userRole: roleTest.role,
          filterSensitiveData: !roleTest.canAccessSensitive
        });

        // Assert
        expect(retrievedStudent).toBeDefined();
        expect(retrievedStudent!.studentId).toBe(studentId);

        // Verify field access based on role
        roleTest.expectedFields.forEach(field => {
          expect(retrievedStudent).toHaveProperty(field);
        });

        if (!roleTest.canAccessSensitive) {
          // Teacher should not have access to medical info
          expect(retrievedStudent!.medicalInfo).toBeUndefined();
        }
      }
    });

    it('should update student information with change tracking', async () => {
      // Arrange
      const originalStudent = createMockStudent();
      const studentId = await service.createStudent(originalStudent);

      const updates = {
        personalInfo: {
          ...originalStudent.personalInfo,
          firstName: 'UpdatedJohn'
        },
        academicInfo: {
          ...originalStudent.academicInfo,
          gradeLevel: 'Grade6' as any
        }
      };

      // Act
      const updateResult = await service.updateStudent(studentId, updates);

      // Assert
      expect(updateResult).toBe(true);

      // Verify updated data
      const updatedStudent = await service.getStudent(studentId);
      expect(updatedStudent!.personalInfo.firstName).toBe('UpdatedJohn');
      expect(updatedStudent!.academicInfo.gradeLevel).toBe('Grade6');

      // Verify change tracking in audit log
      await expectEducationalAuditTrail(service, {
        entityType: 'student',
        entityId: studentId,
        operation: 'UPDATE',
        changeTracking: {
          before: { firstName: originalStudent.personalInfo.firstName },
          after: { firstName: 'UpdatedJohn' }
        }
      });

      // Verify FERPA compliance for data changes
      const complianceResult = await validateEducationalCompliance(service, {
        scope: 'student',
        entityId: studentId,
        auditRequired: true
      });
      expect(complianceResult.isCompliant).toBe(true);
    });

    it('should delete student with FERPA-compliant audit trail', async () => {
      // Arrange
      const studentData = createMockStudent();
      const studentId = await service.createStudent(studentData);

      // Act
      const deleteResult = await service.deleteStudent(studentId);

      // Assert
      expect(deleteResult).toBe(true);

      // Verify student is soft-deleted (FERPA requires retention)
      const deletedStudent = await service.getStudent(studentId, { includeSoftDeleted: true });
      expect(deletedStudent).toBeDefined();
      expect(deletedStudent!.status).toBe('deleted');
      expect(deletedStudent!.deletedAt).toBeDefined();

      // Verify hard delete is not performed (FERPA compliance)
      const hardDeletedStudent = await service.getStudent(studentId);
      expect(hardDeletedStudent).toBeNull();

      // Verify deletion audit trail
      await expectEducationalAuditTrail(service, {
        entityType: 'student',
        entityId: studentId,
        operation: 'DELETE',
        retentionCompliant: true,
        userId: expect.any(String)
      });
    });

    it('should validate COPPA consent for students under 13', async () => {
      // Arrange
      const under13Student = createMockStudentUnder13({
        coppaConsent: {
          hasConsent: false,  // Initially no consent
          consentDate: null,
          consentMethod: null,
          parentGuardianId: null
        }
      });

      // Act & Assert - Should reject creation without consent
      await expect(service.createStudent(under13Student))
        .rejects.toThrow('COPPA consent required for students under 13');

      // Arrange - Add proper consent
      under13Student.coppaConsent = {
        hasConsent: true,
        consentDate: new Date(),
        consentMethod: 'written_consent',
        parentGuardianId: 'parent-001'
      };

      // Act
      const studentId = await service.createStudent(under13Student);

      // Assert
      expect(studentId).toBeDefined();

      const storedStudent = await service.getStudent(studentId);
      expect(storedStudent!.coppaConsent!.hasConsent).toBe(true);
      expect(storedStudent!.coppaConsent!.parentGuardianId).toBe('parent-001');
    });

    it('should transfer FERPA rights for students over 18', async () => {
      // Arrange
      const over18Student = createMockStudentOver18();
      const studentId = await service.createStudent(over18Student);

      // Act
      const transferResult = await service.transferFerpaRights(studentId);

      // Assert
      expect(transferResult.success).toBe(true);

      // Verify rights transfer
      const updatedStudent = await service.getStudent(studentId);
      expect(updatedStudent!.ferpaRights.rightsTransferred).toBe(true);
      expect(updatedStudent!.ferpaRights.parentAccess).toBe(false);
      expect(updatedStudent!.ferpaRights.transferDate).toBeDefined();

      // Verify audit logging of rights transfer
      await expectEducationalAuditTrail(service, {
        entityType: 'student',
        entityId: studentId,
        operation: 'TRANSFER_FERPA_RIGHTS',
        complianceEvent: true
      });
    });
  });

  /**
   * Offline-First Educational Operations
   * Test comprehensive offline operations including 30-day offline capability, background sync, 
   * and conflict resolution for educational workflows
   */
  describe('Offline-First Educational Operations', () => {
    it('should operate offline for extended periods without data loss', async () => {
      // Arrange
      const offlineDuration = 30 * 24 * 60 * 60 * 1000; // 30 days
      const studentsToCreate = 50;
      const attendanceRecords = 200;

      // Act
      const offlineResult = await simulateOfflineEducationalOperation(service, 'EXTENDED_OFFLINE', {
        duration: offlineDuration,
        dataVolume: studentsToCreate + attendanceRecords,
        operations: [
          'student_enrollment',
          'attendance_tracking',
          'supply_allocation',
          'infrastructure_assessment'
        ],
        networkConditions: ['offline']
      });

      // Assert
      expect(offlineResult.success).toBe(true);
      expect(offlineResult.dataLoss).toBe(false);
      expect(offlineResult.offlineDuration).toBeGreaterThan(offlineDuration);
      expect(offlineResult.operationsCompleted).toBe(studentsToCreate + attendanceRecords);

      // Verify offline capability metrics
      await expectOfflineCapability(service, {
        minimumDays: 30,
        dataOperations: ['create', 'read', 'update'],
        syncQueueManagement: true,
        conflictResolution: true
      });

      // Verify data integrity after extended offline period
      const students = await service.getStudentsByClass('test-class-001');
      expect(students.length).toBeGreaterThan(0);
      students.forEach(student => {
        expect(student.syncStatus).toBeDefined();
        expect(['pending', 'synced', 'conflict']).toContain(student.syncStatus);
      });
    });

    it('should queue educational operations during network disconnection', async () => {
      // Arrange
      const studentData = createMockStudent();
      const attendanceData = {
        studentId: 'student-001',
        date: new Date(),
        status: 'present',
        notes: 'Regular attendance'
      };

      // Simulate network disconnection
      await simulateOfflineEducationalScenario(service, {
        operationType: 'NETWORK_DISCONNECTED',
        duration: 5000,
        networkConditions: ['offline']
      });

      // Act
      const enrollmentPromise = service.createStudent(studentData);
      const attendancePromise = service.recordAttendance(
        attendanceData.studentId,
        attendanceData.date,
        attendanceData.status,
        attendanceData.notes
      );

      const [studentId, attendanceId] = await Promise.all([enrollmentPromise, attendancePromise]);

      // Assert
      expect(studentId).toBeDefined();
      expect(attendanceId).toBeDefined();

      // Verify operations are queued for sync
      const syncQueue = await service.getSyncQueue();
      expect(syncQueue.length).toBeGreaterThanOrEqual(2);

      const studentOperation = syncQueue.find(op => op.operation === 'CREATE_STUDENT');
      const attendanceOperation = syncQueue.find(op => op.operation === 'RECORD_ATTENDANCE');

      expect(studentOperation).toBeDefined();
      expect(studentOperation!.data).toMatchObject(studentData);
      expect(studentOperation!.priority).toBe('HIGH');

      expect(attendanceOperation).toBeDefined();
      expect(attendanceOperation!.educationalContext).toBeDefined();
      expect(attendanceOperation!.complianceRequired).toBe(true);
    });

    it('should sync queued operations when network is restored', async () => {
      // Arrange
      const studentsToCreate = 10;
      const testData = generateStudentDataSet(studentsToCreate, {
        includeFerpaData: true,
        includeConflicts: false
      });

      // Create operations while offline
      await simulateOfflineEducationalScenario(service, {
        operationType: 'OFFLINE_OPERATIONS',
        duration: 10000,
        networkConditions: ['offline'],
        operations: testData.map(student => ({
          type: 'CREATE_STUDENT',
          data: student
        }))
      });

      // Verify operations are queued
      let syncQueue = await service.getSyncQueue();
      expect(syncQueue.length).toBe(studentsToCreate);

      // Act - Restore network and process sync
      const syncResult = await service.processSyncQueue();

      // Assert
      expect(syncResult.success).toBe(true);
      expect(syncResult.operationsProcessed).toBe(studentsToCreate);
      expect(syncResult.operationsSuccessful).toBe(studentsToCreate);
      expect(syncResult.operationsFailed).toBe(0);

      // Verify sync queue is cleared
      syncQueue = await service.getSyncQueue();
      expect(syncQueue.length).toBe(0);

      // Verify all students are synced
      for (const studentData of testData) {
        const student = await service.getStudent(studentData.studentId);
        expect(student).toBeDefined();
        expect(student!.syncStatus).toBe('synced');
      }

      // Verify educational compliance maintained during sync
      const complianceResult = await validateEducationalCompliance(service, {
        scope: 'bulk_sync',
        auditRequired: true,
        ferpaValidation: true
      });
      expect(complianceResult.isCompliant).toBe(true);
    });

    it('should resolve conflicts with educational priority rules', async () => {
      // Arrange
      const conflictScenarios = [
        createConflictScenario('demographic', {
          studentId: 'student-conflict-001',
          localData: { guardianPhone: '555-0001' },
          remoteData: { guardianPhone: '555-0002' }
        }),
        createConflictScenario('medical', {
          studentId: 'student-conflict-002',
          localData: { allergies: ['peanuts'] },
          remoteData: { allergies: ['peanuts', 'shellfish'] }
        }),
        createConflictScenario('enrollment', {
          studentId: 'student-conflict-003',
          localData: { status: 'active' },
          remoteData: { status: 'transferred' }
        })
      ];

      // Act
      const conflictResults = [];
      for (const scenario of conflictScenarios) {
        const result = await service.resolveConflict(scenario.conflictId, {
          strategy: 'EDUCATIONAL_PRIORITY',
          educationalContext: {
            prioritizeSafety: true,
            prioritizeParentUpdates: true,
            prioritizeCurrentEnrollment: true
          }
        });
        conflictResults.push(result);
      }

      // Assert
      conflictResults.forEach(result => {
        expect(result.success).toBe(true);
        expect(result.resolution).toBeDefined();
        expect(result.auditTrail).toBeDefined();
      });

      // Verify educational priority rules applied correctly
      const [demographicResult, medicalResult, enrollmentResult] = conflictResults;

      // Demographic: Parent contact updates should win
      expect(demographicResult.resolution.data.guardianPhone).toBe('555-0002');

      // Medical: Safety information should be merged (both allergies)
      expect(medicalResult.resolution.data.allergies).toEqual(['peanuts', 'shellfish']);

      // Enrollment: Current enrollment status should be prioritized
      expect(enrollmentResult.resolution.data.status).toBe('transferred');
    });

    it('should maintain data integrity during offline-to-online transitions', async () => {
      // Arrange
      const transitionScenarios = [
        { duration: 1000, operations: 5 },    // Short offline period
        { duration: 5000, operations: 20 },   // Medium offline period
        { duration: 10000, operations: 50 }   // Extended offline period
      ];

      for (const scenario of transitionScenarios) {
        // Act
        const transitionResult = await simulateOfflineEducationalOperation(service, 'TRANSITION_TESTING', {
          duration: scenario.duration,
          dataVolume: scenario.operations,
          networkConditions: ['offline', 'intermittent', 'online'],
          dataIntegrityChecks: true
        });

        // Assert
        expect(transitionResult.success).toBe(true);
        expect(transitionResult.dataIntegrityViolations).toBe(0);
        expect(transitionResult.lostOperations).toBe(0);
        
        // Verify checksums match for all operations
        expect(transitionResult.checksumValidation.passed).toBe(true);
        expect(transitionResult.checksumValidation.failures).toBe(0);

        // Verify educational business rules maintained
        expect(transitionResult.educationalValidation.rulesViolations).toBe(0);
        expect(transitionResult.educationalValidation.complianceViolations).toBe(0);
      }
    });

    it('should handle bulk sync operations efficiently', async () => {
      // Arrange
      const bulkData = generateStudentDataSet(100, {
        includeFerpaData: true,
        includeVariedGrades: true,
        includeSpecialNeeds: true
      });

      // Create bulk operations while offline
      await simulateOfflineEducationalScenario(service, {
        operationType: 'BULK_OPERATIONS',
        duration: 5000,
        networkConditions: ['offline']
      });

      // Queue bulk operations
      for (const student of bulkData) {
        await service.createStudent(student);
      }

      // Act
      const startTime = Date.now();
      const bulkSyncResult = await service.processSyncQueue({
        batchSize: 10,
        maxParallelOperations: 3,
        educationalPriority: true
      });
      const endTime = Date.now();

      // Assert
      expect(bulkSyncResult.success).toBe(true);
      expect(bulkSyncResult.operationsProcessed).toBe(100);
      expect(endTime - startTime).toBeLessThan(PERFORMANCE_THRESHOLDS.syncTime);

      // Verify batch processing efficiency
      expect(bulkSyncResult.batchesProcessed).toBeGreaterThan(0);
      expect(bulkSyncResult.averageBatchTime).toBeLessThan(5000);

      // Verify educational compliance maintained during bulk sync
      const complianceResult = await validateEducationalCompliance(service, {
        scope: 'bulk_operations',
        auditRequired: true
      });
      expect(complianceResult.isCompliant).toBe(true);
      expect(complianceResult.violations).toHaveLength(0);
    });
  });

  /**
   * Role-Based Access Control Testing
   * Test educational RBAC implementation ensuring principals, teachers, supply officers, 
   * and district admins have appropriate data access with educational context validation
   */
  describe('Role-Based Access Control Testing', () => {
    it('should allow principal access to all school data', async () => {
      // Arrange
      const principalContext = {
        userId: 'principal-001',
        role: UserRole.PRINCIPAL,
        schoolId: 'test-school-001',
        permissions: ['students:manage', 'staff:manage', 'supplies:manage', 'infrastructure:manage']
      };

      const testData = {
        students: generateStudentDataSet(5),
        staff: [
          { staffId: 'staff-001', role: UserRole.TEACHER },
          { staffId: 'staff-002', role: UserRole.SUPPLY_OFFICER }
        ],
        supplies: [
          { supplyId: 'supply-001', category: 'books' },
          { supplyId: 'supply-002', category: 'technology' }
        ]
      };

      // Create test data
      for (const student of testData.students) {
        await service.createStudent(student);
      }

      // Act & Assert - Test access to all student data
      const studentsAccess = await service.getStudentsByClass('all', principalContext);
      expect(studentsAccess.length).toBe(testData.students.length);

      // Test access to sensitive student information
      const studentWithSensitive = await service.getStudent(testData.students[0].studentId, {
        userContext: principalContext,
        includeSensitive: true
      });
      expect(studentWithSensitive!.personalInfo.ssn).toBeDefined();
      expect(studentWithSensitive!.medicalInfo).toBeDefined();

      // Test staff management access
      const hasStaffAccess = await service.hasPermission(principalContext, 'staff', 'manage');
      expect(hasStaffAccess).toBe(true);

      // Test supply management access
      const hasSupplyAccess = await service.hasPermission(principalContext, 'supplies', 'manage');
      expect(hasSupplyAccess).toBe(true);

      // Verify audit logging for principal access
      await expectEducationalAuditTrail(service, {
        userId: principalContext.userId,
        entityAccessed: expect.any(String),
        accessLevel: 'FULL',
        educationalRole: UserRole.PRINCIPAL
      });
    });

    it('should restrict teacher access to assigned classes only', async () => {
      // Arrange
      const teacherContext = {
        userId: 'teacher-001',
        role: UserRole.TEACHER,
        schoolId: 'test-school-001',
        assignedClasses: ['class-001', 'class-002'],
        permissions: ['students:read', 'attendance:manage']
      };

      const studentsInAssignedClass = generateStudentDataSet(3, {
        classId: 'class-001'
      });
      const studentsInUnassignedClass = generateStudentDataSet(2, {
        classId: 'class-003'  // Not assigned to teacher
      });

      // Create test data
      for (const student of [...studentsInAssignedClass, ...studentsInUnassignedClass]) {
        await service.createStudent(student);
      }

      // Act & Assert - Should access assigned class students
      const assignedStudents = await service.getStudentsByClass('class-001', teacherContext);
      expect(assignedStudents.length).toBe(3);
      assignedStudents.forEach(student => {
        expect(student.academicInfo.currentClassId).toBe('class-001');
      });

      // Should NOT access unassigned class students
      await expect(service.getStudentsByClass('class-003', teacherContext))
        .rejects.toThrow('Access denied: Not assigned to class class-003');

      // Should have limited access to student sensitive data
      const studentLimitedAccess = await service.getStudent(studentsInAssignedClass[0].studentId, {
        userContext: teacherContext
      });
      expect(studentLimitedAccess!.personalInfo.firstName).toBeDefined();
      expect(studentLimitedAccess!.personalInfo.ssn).toBeUndefined(); // Sensitive data filtered
      expect(studentLimitedAccess!.medicalInfo).toBeUndefined(); // Medical data filtered

      // Should have attendance management access for assigned students
      const attendanceResult = await service.recordAttendance(
        studentsInAssignedClass[0].studentId,
        new Date(),
        'present',
        'Regular attendance',
        teacherContext
      );
      expect(attendanceResult).toBeDefined();

      // Verify teacher access audit trail
      await expectEducationalAuditTrail(service, {
        userId: teacherContext.userId,
        entityType: 'student',
        accessLevel: 'LIMITED',
        classRestriction: teacherContext.assignedClasses,
        educationalRole: UserRole.TEACHER
      });
    });

    it('should limit supply officer access to inventory data', async () => {
      // Arrange
      const supplyOfficerContext = {
        userId: 'supply-officer-001',
        role: UserRole.SUPPLY_OFFICER,
        schoolId: 'test-school-001',
        permissions: ['supplies:manage', 'infrastructure:read']
      };

      const testSupplies = [
        { supplyId: 'supply-001', category: 'books', quantity: 100 },
        { supplyId: 'supply-002', category: 'technology', quantity: 25 }
      ];

      const testStudents = generateStudentDataSet(2);

      // Create test data
      for (const supply of testSupplies) {
        await service.createSupply(supply);
      }
      for (const student of testStudents) {
        await service.createStudent(student);
      }

      // Act & Assert - Should have full access to supply data
      const supplyAccess = await service.getSuppliesByCategory('all', supplyOfficerContext);
      expect(supplyAccess.length).toBe(2);

      // Should be able to update supply inventory
      const updateResult = await service.updateSupplyInventory('supply-001', {
        quantity: 95,
        allocatedTo: 'class-001',
        allocationNotes: 'Distributed to Grade 5A'
      }, supplyOfficerContext);
      expect(updateResult).toBe(true);

      // Should have LIMITED access to student data (basic info only for allocation)
      const studentsBasicAccess = await service.getStudentsByClass('class-001', {
        ...supplyOfficerContext,
        dataLevel: 'BASIC'
      });
      if (studentsBasicAccess.length > 0) {
        expect(studentsBasicAccess[0].personalInfo.firstName).toBeDefined();
        expect(studentsBasicAccess[0].personalInfo.ssn).toBeUndefined();
        expect(studentsBasicAccess[0].academicInfo).toBeUndefined();
      }

      // Should NOT have access to detailed student information
      await expect(service.getStudent(testStudents[0].studentId, {
        userContext: supplyOfficerContext,
        includeSensitive: true
      })).rejects.toThrow('Access denied: Insufficient permissions');

      // Verify supply officer audit trail
      await expectEducationalAuditTrail(service, {
        userId: supplyOfficerContext.userId,
        entityType: 'supply',
        accessLevel: 'FULL',
        educationalRole: UserRole.SUPPLY_OFFICER
      });
    });

    it('should provide district admin access across multiple schools', async () => {
      // Arrange
      const districtAdminContext = {
        userId: 'district-admin-001',
        role: UserRole.DISTRICT_ADMIN,
        districtId: 'test-district-001',
        schoolIds: ['school-001', 'school-002', 'school-003'],
        permissions: ['*:manage'] // Full system access
      };

      const multiSchoolData = {
        school001: generateStudentDataSet(5, { schoolId: 'school-001' }),
        school002: generateStudentDataSet(3, { schoolId: 'school-002' }),
        school003: generateStudentDataSet(4, { schoolId: 'school-003' })
      };

      // Create test data across schools
      for (const [schoolKey, students] of Object.entries(multiSchoolData)) {
        for (const student of students) {
          await service.createStudent(student);
        }
      }

      // Act & Assert - Should access all schools data
      const allSchoolsData = await service.getStudentsByDistrict('test-district-001', districtAdminContext);
      expect(allSchoolsData.length).toBe(12); // 5 + 3 + 4

      // Should access data from each school separately
      const school001Data = await service.getStudentsBySchool('school-001', districtAdminContext);
      expect(school001Data.length).toBe(5);

      const school002Data = await service.getStudentsBySchool('school-002', districtAdminContext);
      expect(school002Data.length).toBe(3);

      // Should have access to sensitive data across all schools
      const studentWithSensitive = await service.getStudent(multiSchoolData.school001[0].studentId, {
        userContext: districtAdminContext,
        includeSensitive: true
      });
      expect(studentWithSensitive!.personalInfo.ssn).toBeDefined();
      expect(studentWithSensitive!.medicalInfo).toBeDefined();

      // Should be able to generate district-wide reports
      const districtReport = await service.generateEducationalReport({
        type: 'DISTRICT_ENROLLMENT',
        districtId: 'test-district-001',
        userContext: districtAdminContext
      });
      expect(districtReport.success).toBe(true);
      expect(districtReport.data.totalStudents).toBe(12);
      expect(districtReport.data.schoolBreakdown).toHaveLength(3);

      // Verify district admin audit trail
      await expectEducationalAuditTrail(service, {
        userId: districtAdminContext.userId,
        scope: 'DISTRICT_WIDE',
        accessLevel: 'FULL',
        educationalRole: UserRole.DISTRICT_ADMIN
      });
    });

    it('should enforce permission inheritance in role hierarchy', async () => {
      // Arrange
      const roleHierarchy = [
        {
          role: UserRole.DISTRICT_ADMIN,
          inherits: [],
          permissions: ['*:manage']
        },
        {
          role: UserRole.PRINCIPAL,
          inherits: [UserRole.TEACHER],
          permissions: ['school:manage', 'students:manage', 'staff:manage']
        },
        {
          role: UserRole.TEACHER,
          inherits: [],
          permissions: ['students:read', 'attendance:manage', 'classes:manage']
        },
        {
          role: UserRole.SUPPLY_OFFICER,
          inherits: [],
          permissions: ['supplies:manage', 'inventory:manage']
        }
      ];

      // Test permission inheritance
      for (const roleConfig of roleHierarchy) {
        const userContext = {
          userId: `${roleConfig.role.toLowerCase()}-test`,
          role: roleConfig.role,
          schoolId: 'test-school-001'
        };

        // Act & Assert - Test direct permissions
        for (const permission of roleConfig.permissions) {
          const [resource, action] = permission.split(':');
          const hasPermission = await service.hasPermission(userContext, resource, action);
          expect(hasPermission).toBe(true);
        }

        // Test inherited permissions
        for (const inheritedRole of roleConfig.inherits) {
          const inheritedConfig = roleHierarchy.find(r => r.role === inheritedRole);
          if (inheritedConfig) {
            for (const inheritedPermission of inheritedConfig.permissions) {
              const [resource, action] = inheritedPermission.split(':');
              const hasInheritedPermission = await service.hasPermission(userContext, resource, action);
              expect(hasInheritedPermission).toBe(true);
            }
          }
        }
      }
    });

    it('should log all access attempts for audit compliance', async () => {
      // Arrange
      const testUsers = [
        { userId: 'principal-audit-test', role: UserRole.PRINCIPAL },
        { userId: 'teacher-audit-test', role: UserRole.TEACHER },
        { userId: 'supply-audit-test', role: UserRole.SUPPLY_OFFICER }
      ];

      const testStudent = createMockStudent();
      const studentId = await service.createStudent(testStudent);

      // Act - Perform various access attempts
      const accessResults = [];
      for (const user of testUsers) {
        try {
          const student = await service.getStudent(studentId, { userContext: user });
          accessResults.push({ user, success: true, data: student });
        } catch (error) {
          accessResults.push({ user, success: false, error: error.message });
        }
      }

      // Assert - Verify all access attempts are logged
      const auditLogs = await service.getAuditLogs({
        entityType: 'student',
        entityId: studentId,
        action: 'READ'
      });

      expect(auditLogs.length).toBe(testUsers.length);

      auditLogs.forEach(log => {
        expect(log.userId).toMatch(/^(principal|teacher|supply)-audit-test$/);
        expect(log.entityType).toBe('student');
        expect(log.entityId).toBe(studentId);
        expect(log.action).toBe('READ');
        expect(log.timestamp).toBeDefined();
        expect(log.ipAddress).toBeDefined();
        expect(log.userAgent).toBeDefined();
        expect(['SUCCESS', 'ACCESS_DENIED']).toContain(log.result);
      });

      // Verify access patterns for compliance reporting
      const complianceReport = await service.generateComplianceReport({
        type: 'ACCESS_AUDIT',
        entityId: studentId,
        timeRange: { start: Date.now() - 60000, end: Date.now() }
      });

      expect(complianceReport.success).toBe(true);
      expect(complianceReport.data.accessAttempts).toBe(testUsers.length);
      expect(complianceReport.data.uniqueUsers).toBe(testUsers.length);
    });
  });

  /**
   * Educational Data Encryption and Security
   * Test comprehensive data encryption for sensitive educational information with key management 
   * and secure deletion
   */
  describe('Educational Data Encryption and Security', () => {
    it('should encrypt student PII using AES-256-GCM', async () => {
      // Arrange
      const sensitiveStudent = createMockStudent({
        personalInfo: {
          firstName: 'John',
          lastName: 'Doe',
          ssn: '123-45-6789',
          stateId: 'ST123456789'
        },
        medicalInfo: {
          allergies: ['peanuts', 'shellfish'],
          medications: ['inhaler'],
          conditions: ['asthma']
        }
      });

      // Act
      const startTime = Date.now();
      const studentId = await service.createStudent(sensitiveStudent);
      const endTime = Date.now();

      // Assert
      expect(endTime - startTime).toBeLessThan(PERFORMANCE_THRESHOLDS.encryptionTime);

      // Verify encryption was applied to sensitive fields
      const rawData = await service.getRawStudentData(studentId);
      expect(rawData.personalInfo.ssn).toMatch(/^encrypted::/);
      expect(rawData.personalInfo.stateId).toMatch(/^encrypted::/);
      expect(rawData.medicalInfo.allergies).toMatch(/^encrypted::/);

      // Verify encrypted data can be decrypted
      const decryptedStudent = await service.getStudent(studentId);
      expect(decryptedStudent!.personalInfo.ssn).toBe('123-45-6789');
      expect(decryptedStudent!.personalInfo.stateId).toBe('ST123456789');
      expect(decryptedStudent!.medicalInfo!.allergies).toEqual(['peanuts', 'shellfish']);

      // Verify encryption metadata
      const encryptionMetadata = await service.getEncryptionMetadata(studentId);
      expect(encryptionMetadata.algorithm).toBe('AES-256-GCM');
      expect(encryptionMetadata.keyId).toBeDefined();
      expect(encryptionMetadata.encryptedFields).toContain('personalInfo.ssn');
      expect(encryptionMetadata.encryptedFields).toContain('medicalInfo.allergies');
    });

    it('should decrypt data based on user permissions', async () => {
      // Arrange
      const encryptedStudent = createMockStudent({
        personalInfo: {
          firstName: 'Jane',
          lastName: 'Smith',
          ssn: '987-65-4321'
        },
        medicalInfo: {
          conditions: ['diabetes'],
          medications: ['insulin']
        }
      });

      const studentId = await service.createStudent(encryptedStudent);

      const userContexts = [
        {
          role: UserRole.PRINCIPAL,
          expectedDecryption: ['ssn', 'medicalInfo'],
          description: 'Principal should decrypt all sensitive data'
        },
        {
          role: UserRole.TEACHER,
          expectedDecryption: [],
          description: 'Teacher should not decrypt SSN or medical info'
        },
        {
          role: UserRole.SUPPLY_OFFICER,
          expectedDecryption: [],
          description: 'Supply officer should not decrypt sensitive student data'
        }
      ];

      // Act & Assert
      for (const context of userContexts) {
        const retrievedStudent = await service.getStudent(studentId, {
          userContext: { role: context.role, userId: `test-${context.role}` }
        });

        if (context.expectedDecryption.includes('ssn')) {
          expect(retrievedStudent!.personalInfo.ssn).toBe('987-65-4321');
        } else {
          expect(retrievedStudent!.personalInfo.ssn).toBeUndefined();
        }

        if (context.expectedDecryption.includes('medicalInfo')) {
          expect(retrievedStudent!.medicalInfo).toBeDefined();
          expect(retrievedStudent!.medicalInfo!.conditions).toEqual(['diabetes']);
        } else {
          expect(retrievedStudent!.medicalInfo).toBeUndefined();
        }
      }
    });

    it('should securely delete sensitive educational data', async () => {
      // Arrange
      const studentWithSensitiveData = createMockStudent({
        personalInfo: {
          firstName: 'SecureDelete',
          lastName: 'Test',
          ssn: '111-22-3333'
        },
        medicalInfo: {
          conditions: ['confidential condition'],
          emergencyContacts: ['emergency-contact-001']
        }
      });

      const studentId = await service.createStudent(studentWithSensitiveData);

      // Verify data exists and is encrypted
      const beforeDeletion = await service.getRawStudentData(studentId);
      expect(beforeDeletion.personalInfo.ssn).toMatch(/^encrypted::/);

      // Act
      const secureDeleteResult = await service.secureDeleteStudent(studentId, {
        overwritePasses: 3,
        auditRequired: true,
        complianceLevel: 'DOD_5220'
      });

      // Assert
      expect(secureDeleteResult.success).toBe(true);
      expect(secureDeleteResult.overwritePasses).toBe(3);
      expect(secureDeleteResult.encryptionKeysDestroyed).toBe(true);

      // Verify data is completely removed
      const afterDeletion = await service.getRawStudentData(studentId);
      expect(afterDeletion).toBeNull();

      // Verify encryption keys are destroyed
      const encryptionMetadata = await service.getEncryptionMetadata(studentId);
      expect(encryptionMetadata).toBeNull();

      // Verify secure deletion is audited
      await expectEducationalAuditTrail(service, {
        entityType: 'student',
        entityId: studentId,
        operation: 'SECURE_DELETE',
        auditTrail: {
          deletionMethod: 'DOD_5220',
          overwritePasses: 3,
          keyDestroyed: true
        }
      });
    });

    it('should manage encryption keys with user-derived security', async () => {
      // Arrange
      const userContext = {
        userId: 'key-test-user',
        role: UserRole.PRINCIPAL,
        passphrase: 'test-passphrase-123'
      };

      const studentsToEncrypt = generateStudentDataSet(5, {
        includeFerpaData: true,
        includemedicalData: true
      });

      // Act
      const encryptionResults = [];
      for (const student of studentsToEncrypt) {
        const result = await service.createStudent(student, {
          userContext,
          encryptionConfig: {
            userDerivedKey: true,
            keyDerivation: 'PBKDF2',
            iterations: 100000
          }
        });
        encryptionResults.push(result);
      }

      // Assert
      expect(encryptionResults).toHaveLength(5);
      encryptionResults.forEach(studentId => {
        expect(studentId).toBeDefined();
      });

      // Verify key management
      const keyManagementInfo = await service.getKeyManagementInfo(userContext.userId);
      expect(keyManagementInfo.derivationMethod).toBe('PBKDF2');
      expect(keyManagementInfo.iterations).toBe(100000);
      expect(keyManagementInfo.encryptedDataCount).toBe(5);

      // Verify keys work for decryption
      for (const studentId of encryptionResults) {
        const decryptedStudent = await service.getStudent(studentId, { userContext });
        expect(decryptedStudent).toBeDefined();
        expect(decryptedStudent!.personalInfo.firstName).toBeDefined();
      }

      // Test key rotation
      const keyRotationResult = await service.rotateEncryptionKeys(userContext.userId, {
        newPassphrase: 'new-passphrase-456',
        reencryptData: true
      });

      expect(keyRotationResult.success).toBe(true);
      expect(keyRotationResult.dataReencrypted).toBe(5);

      // Verify data still accessible with new keys
      const updatedUserContext = { ...userContext, passphrase: 'new-passphrase-456' };
      const testStudent = await service.getStudent(encryptionResults[0], { 
        userContext: updatedUserContext 
      });
      expect(testStudent).toBeDefined();
    });

    it('should protect medical information with enhanced encryption', async () => {
      // Arrange
      const studentWithMedicalData = createMockStudent({
        personalInfo: {
          firstName: 'Medical',
          lastName: 'Privacy'
        },
        medicalInfo: {
          conditions: ['Type 1 Diabetes', 'ADHD'],
          medications: [
            {
              name: 'Insulin',
              dosage: '10 units',
              frequency: 'Before meals',
              prescriber: 'Dr. Johnson'
            },
            {
              name: 'Adderall',
              dosage: '10mg',
              frequency: 'Daily morning',
              prescriber: 'Dr. Smith'
            }
          ],
          allergies: ['Penicillin', 'Latex'],
          emergencyProcedures: [
            {
              condition: 'Hypoglycemia',
              steps: ['Check blood sugar', 'Administer glucose', 'Call 911 if severe'],
              contacts: ['School Nurse: 555-NURSE']
            }
          ],
          hipaaAuthorizations: [
            {
              authorizedParty: 'School Nurse',
              scope: 'Emergency medical care',
              expiresAt: new Date('2024-12-31')
            }
          ]
        }
      });

      // Act
      const studentId = await service.createStudent(studentWithMedicalData, {
        encryptionLevel: 'ENHANCED',
        medicalDataProtection: true,
        hipaaCompliant: true
      });

      // Assert
      expect(studentId).toBeDefined();

      // Verify enhanced encryption for medical data
      const rawMedicalData = await service.getRawStudentData(studentId, { 
        includeEncryptionDetails: true 
      });
      expect(rawMedicalData.medicalInfo.conditions).toMatch(/^encrypted::enhanced::/);
      expect(rawMedicalData.medicalInfo.medications).toMatch(/^encrypted::enhanced::/);
      expect(rawMedicalData.medicalInfo.allergies).toMatch(/^encrypted::enhanced::/);

      // Verify only authorized users can access medical data
      const authorizedAccess = await service.getStudent(studentId, {
        userContext: { role: UserRole.PRINCIPAL, userId: 'principal-medical-test' },
        includeMedical: true
      });
      expect(authorizedAccess!.medicalInfo).toBeDefined();
      expect(authorizedAccess!.medicalInfo!.conditions).toEqual(['Type 1 Diabetes', 'ADHD']);

      const unauthorizedAccess = await service.getStudent(studentId, {
        userContext: { role: UserRole.TEACHER, userId: 'teacher-medical-test' },
        includeMedical: true
      });
      expect(unauthorizedAccess!.medicalInfo).toBeUndefined();

      // Verify HIPAA audit logging
      await expectEducationalAuditTrail(service, {
        entityType: 'student',
        entityId: studentId,
        operation: 'ACCESS_MEDICAL_DATA',
        hipaaCompliant: true,
        auditTrail: {
          accessType: 'MEDICAL_INFO',
          authorization: 'PRINCIPAL_EMERGENCY_ACCESS'
        }
      });
    });

    it('should audit all encryption and decryption operations', async () => {
      // Arrange
      const encryptionTestData = generateStudentDataSet(3, {
        includeFerpaData: true,
        includemedicalData: true,
        includeSensitivePII: true
      });

      // Act - Create students with encryption
      const encryptionOperations = [];
      for (const student of encryptionTestData) {
        const studentId = await service.createStudent(student, {
          auditEncryption: true,
          encryptionLevel: 'MAXIMUM'
        });
        encryptionOperations.push(studentId);
      }

      // Decrypt students with audit
      const decryptionOperations = [];
      for (const studentId of encryptionOperations) {
        const student = await service.getStudent(studentId, {
          auditDecryption: true,
          userContext: { role: UserRole.PRINCIPAL, userId: 'audit-test-principal' }
        });
        decryptionOperations.push(student);
      }

      // Assert - Verify encryption audits
      const encryptionAudits = await service.getAuditLogs({
        operation: 'ENCRYPT_DATA',
        timeRange: { start: Date.now() - 60000, end: Date.now() }
      });
      expect(encryptionAudits.length).toBe(encryptionTestData.length);

      encryptionAudits.forEach(audit => {
        expect(audit.operation).toBe('ENCRYPT_DATA');
        expect(audit.encryptionDetails).toBeDefined();
        expect(audit.encryptionDetails.algorithm).toBe('AES-256-GCM');
        expect(audit.encryptionDetails.fieldsEncrypted).toBeInstanceOf(Array);
        expect(audit.encryptionDetails.encryptionLevel).toBe('MAXIMUM');
      });

      // Verify decryption audits
      const decryptionAudits = await service.getAuditLogs({
        operation: 'DECRYPT_DATA',
        userId: 'audit-test-principal'
      });
      expect(decryptionAudits.length).toBe(encryptionTestData.length);

      decryptionAudits.forEach(audit => {
        expect(audit.operation).toBe('DECRYPT_DATA');
        expect(audit.userId).toBe('audit-test-principal');
        expect(audit.decryptionDetails).toBeDefined();
        expect(audit.decryptionDetails.fieldsDecrypted).toBeInstanceOf(Array);
        expect(audit.decryptionDetails.accessAuthorized).toBe(true);
      });

      // Verify encryption/decryption compliance reporting
      const complianceReport = await service.generateComplianceReport({
        type: 'ENCRYPTION_AUDIT',
        timeRange: { start: Date.now() - 60000, end: Date.now() }
      });

      expect(complianceReport.success).toBe(true);
      expect(complianceReport.data.totalEncryptionOperations).toBe(encryptionTestData.length);
      expect(complianceReport.data.totalDecryptionOperations).toBe(encryptionTestData.length);
      expect(complianceReport.data.unauthorizedAccess).toBe(0);
      expect(complianceReport.data.complianceViolations).toBe(0);
    });
  });

  /**
   * Educational Workflow Performance Testing
   * Test performance of educational workflows including enrollment, attendance, supply allocation, 
   * and infrastructure assessment
   */
  describe('Educational Workflow Performance Testing', () => {
    it('should complete student enrollment within performance thresholds', async () => {
      // Arrange
      const enrollmentBatches = [
        { size: 1, description: 'Single student enrollment' },
        { size: 10, description: 'Small batch enrollment' },
        { size: 50, description: 'Medium batch enrollment' },
        { size: 100, description: 'Large batch enrollment' }
      ];

      const performanceResults = [];

      // Act & Assert
      for (const batch of enrollmentBatches) {
        const students = generateStudentDataSet(batch.size, {
          includeFerpaData: true,
          includeComplexData: true
        });

        const startTime = Date.now();
        const enrollmentPromises = students.map(student => service.createStudent(student));
        const studentIds = await Promise.all(enrollmentPromises);
        const endTime = Date.now();

        const totalTime = endTime - startTime;
        const averageTime = totalTime / batch.size;

        performanceResults.push({
          batchSize: batch.size,
          totalTime,
          averageTime,
          throughput: (batch.size / totalTime) * 1000 // students per second
        });

        // Assert performance thresholds
        expect(totalTime).toBeLessThan(PERFORMANCE_THRESHOLDS.queryTime * batch.size);
        expect(averageTime).toBeLessThan(PERFORMANCE_THRESHOLDS.queryTime);
        expect(studentIds).toHaveLength(batch.size);
        studentIds.forEach(id => expect(id).toBeDefined());
      }

      // Verify performance scaling
      const performanceMetrics = await measureEducationalPerformance(service, {
        operation: 'STUDENT_ENROLLMENT',
        results: performanceResults
      });

      expect(performanceMetrics.scalingFactor).toBeLessThan(2); // Should scale sub-linearly
      expect(performanceMetrics.throughputStability).toBeGreaterThan(0.8);
      expect(performanceMetrics.memoryEfficiency).toBeGreaterThan(0.9);
    });

    it('should process daily attendance for large classes efficiently', async () => {
      // Arrange
      const classConfigurations = [
        { classId: 'small-class', studentCount: 15, className: 'Small Class' },
        { classId: 'medium-class', studentCount: 25, className: 'Medium Class' },
        { classId: 'large-class', studentCount: 35, className: 'Large Class' }
      ];

      const attendanceDates = [
        new Date('2024-03-01'),
        new Date('2024-03-02'),
        new Date('2024-03-03'),
        new Date('2024-03-04'),
        new Date('2024-03-05')
      ];

      // Create classes with students
      const classData = [];
      for (const config of classConfigurations) {
        const students = generateStudentDataSet(config.studentCount, {
          classId: config.classId,
          className: config.className
        });

        const studentIds = [];
        for (const student of students) {
          const studentId = await service.createStudent(student);
          studentIds.push(studentId);
        }

        classData.push({
          classId: config.classId,
          studentIds,
          studentCount: config.studentCount
        });
      }

      // Act - Process attendance for each class and date
      const attendancePerformance = [];
      for (const classInfo of classData) {
        for (const date of attendanceDates) {
          const startTime = Date.now();
          
          // Record attendance for all students in the class
          const attendancePromises = classInfo.studentIds.map(studentId => 
            service.recordAttendance(
              studentId,
              date,
              Math.random() > 0.1 ? 'present' : 'absent', // 90% attendance rate
              `Attendance for ${date.toDateString()}`
            )
          );

          const attendanceIds = await Promise.all(attendancePromises);
          const endTime = Date.now();

          attendancePerformance.push({
            classId: classInfo.classId,
            studentCount: classInfo.studentCount,
            date: date,
            processingTime: endTime - startTime,
            attendanceRecorded: attendanceIds.length
          });

          // Assert performance for this batch
          expect(endTime - startTime).toBeLessThan(5000); // 5 seconds max
          expect(attendanceIds).toHaveLength(classInfo.studentCount);
        }
      }

      // Assert overall performance metrics
      const performanceAnalysis = await measureEducationalPerformance(service, {
        operation: 'DAILY_ATTENDANCE',
        data: attendancePerformance
      });

      expect(performanceAnalysis.averageProcessingTime).toBeLessThan(3000);
      expect(performanceAnalysis.throughput).toBeGreaterThan(10); // 10 students per second
      expect(performanceAnalysis.errorRate).toBe(0);
    });

    it('should handle bulk supply allocation operations', async () => {
      // Arrange
      const supplyCategories = ['books', 'technology', 'art_supplies', 'sports_equipment', 'cleaning_supplies'];
      const allocations = [
        { recipientType: 'class', count: 10 },
        { recipientType: 'student', count: 50 },
        { recipientType: 'facility', count: 20 }
      ];

      // Create supplies
      const supplies = [];
      for (const category of supplyCategories) {
        for (let i = 0; i < 20; i++) {
          const supply = {
            supplyId: `${category}-${i}`,
            category,
            name: `${category} item ${i}`,
            quantity: 100 + Math.floor(Math.random() * 200),
            location: 'Central Storage'
          };
          
          const supplyId = await service.createSupply(supply);
          supplies.push({ ...supply, id: supplyId });
        }
      }

      // Act - Perform bulk allocations
      const allocationPerformance = [];
      for (const allocation of allocations) {
        const startTime = Date.now();
        
        const allocationOperations = [];
        for (let i = 0; i < allocation.count; i++) {
          const randomSupply = supplies[Math.floor(Math.random() * supplies.length)];
          const allocationData = {
            supplyId: randomSupply.id,
            recipientType: allocation.recipientType,
            recipientId: `${allocation.recipientType}-${i}`,
            quantity: 1 + Math.floor(Math.random() * 5),
            allocationDate: new Date(),
            notes: `Bulk allocation to ${allocation.recipientType}`
          };

          allocationOperations.push(
            service.updateSupplyInventory(randomSupply.id, allocationData)
          );
        }

        const results = await Promise.all(allocationOperations);
        const endTime = Date.now();

        allocationPerformance.push({
          recipientType: allocation.recipientType,
          operationCount: allocation.count,
          processingTime: endTime - startTime,
          successfulAllocations: results.filter(r => r).length,
          throughput: (allocation.count / (endTime - startTime)) * 1000
        });

        // Assert individual allocation performance
        expect(endTime - startTime).toBeLessThan(15000); // 15 seconds max
        expect(results.filter(r => r).length).toBe(allocation.count);
      }

      // Assert overall allocation performance
      const totalOperations = allocations.reduce((sum, a) => sum + a.count, 0);
      const totalTime = allocationPerformance.reduce((sum, p) => sum + p.processingTime, 0);
      const averageThroughput = allocationPerformance.reduce((sum, p) => sum + p.throughput, 0) / allocationPerformance.length;

      expect(averageThroughput).toBeGreaterThan(5); // 5 operations per second minimum
      expect(totalTime).toBeLessThan(totalOperations * 100); // Max 100ms per operation
    });

    it('should generate educational reports within time limits', async () => {
      // Arrange
      const reportTypes = [
        {
          type: 'STUDENT_ENROLLMENT_SUMMARY',
          expectedTime: 5000,
          description: 'Student enrollment summary report'
        },
        {
          type: 'ATTENDANCE_ANALYTICS',
          expectedTime: 8000,
          description: 'Attendance analytics report'
        },
        {
          type: 'SUPPLY_INVENTORY_STATUS',
          expectedTime: 3000,
          description: 'Supply inventory status report'
        },
        {
          type: 'FERPA_COMPLIANCE_AUDIT',
          expectedTime: 10000,
          description: 'FERPA compliance audit report'
        },
        {
          type: 'INFRASTRUCTURE_ASSESSMENT',
          expectedTime: 6000,
          description: 'Infrastructure assessment report'
        }
      ];

      // Create comprehensive test data for reports
      await seedTestData({
        students: 100,
        staff: 20,
        classes: 12,
        supplies: 200,
        infrastructure: 50,
        attendance: 500,
        includeFerpaData: true
      });

      // Act & Assert
      const reportPerformance = [];
      for (const reportConfig of reportTypes) {
        const startTime = Date.now();
        
        const reportResult = await service.generateEducationalReport({
          type: reportConfig.type,
          dateRange: {
            start: new Date('2024-01-01'),
            end: new Date('2024-03-31')
          },
          includeCharts: true,
          includeStatistics: true,
          format: 'comprehensive'
        });
        
        const endTime = Date.now();
        const generationTime = endTime - startTime;

        reportPerformance.push({
          reportType: reportConfig.type,
          generationTime,
          expectedTime: reportConfig.expectedTime,
          success: reportResult.success,
          dataPoints: reportResult.data?.totalRecords || 0
        });

        // Assert individual report performance
        expect(reportResult.success).toBe(true);
        expect(generationTime).toBeLessThan(reportConfig.expectedTime);
        expect(reportResult.data).toBeDefined();
        expect(reportResult.metadata).toBeDefined();
        expect(reportResult.metadata.generationTime).toBeLessThan(reportConfig.expectedTime);
      }

      // Assert overall reporting performance
      const averageGenerationTime = reportPerformance.reduce((sum, r) => sum + r.generationTime, 0) / reportPerformance.length;
      const allReportsSuccessful = reportPerformance.every(r => r.success);

      expect(allReportsSuccessful).toBe(true);
      expect(averageGenerationTime).toBeLessThan(7000); // Average under 7 seconds
    });

    it('should optimize query performance for educational data', async () => {
      // Arrange
      const dataVolumes = [100, 500, 1000, 2000, 5000];
      const queryTypes = [
        {
          name: 'getStudentsByClass',
          operation: (volume) => service.getStudentsByClass('test-class', { limit: volume })
        },
        {
          name: 'searchEducationalData',
          operation: (volume) => service.searchEducationalData({
            query: 'student',
            limit: volume,
            filters: { status: 'active' }
          })
        },
        {
          name: 'getAttendanceByDateRange',
          operation: (volume) => service.getAttendanceByDateRange(
            new Date('2024-01-01'),
            new Date('2024-03-31'),
            { limit: volume }
          )
        }
      ];

      const queryPerformance = [];

      // Create test data at maximum volume
      await seedTestData({
        students: Math.max(...dataVolumes),
        attendance: Math.max(...dataVolumes) * 2,
        classes: 50,
        optimizeForQueries: true
      });

      // Act & Assert
      for (const queryType of queryTypes) {
        for (const volume of dataVolumes) {
          const startTime = Date.now();
          const results = await queryType.operation(volume);
          const endTime = Date.now();

          const queryTime = endTime - startTime;
          const resultsReturned = Array.isArray(results) ? results.length : 1;

          queryPerformance.push({
            queryType: queryType.name,
            dataVolume: volume,
            queryTime,
            resultsReturned,
            throughput: (resultsReturned / queryTime) * 1000
          });

          // Assert individual query performance
          expect(queryTime).toBeLessThan(PERFORMANCE_THRESHOLDS.queryTime);
          expect(resultsReturned).toBeGreaterThan(0);
        }
      }

      // Analyze query scaling performance
      for (const queryType of queryTypes) {
        const queryResults = queryPerformance.filter(p => p.queryType === queryType.name);
        
        // Check that query time doesn't scale linearly with data volume
        const smallDataTime = queryResults.find(r => r.dataVolume === 100)?.queryTime;
        const largeDataTime = queryResults.find(r => r.dataVolume === 5000)?.queryTime;
        
        if (smallDataTime && largeDataTime) {
          const scalingFactor = largeDataTime / smallDataTime;
          expect(scalingFactor).toBeLessThan(10); // Should not scale more than 10x for 50x data
        }
      }
    });

    it('should maintain responsiveness during background sync', async () => {
      // Arrange
      const backgroundSyncData = generateStudentDataSet(200, {
        includeFerpaData: true,
        includeComplexData: true
      });

      // Create data while offline to build sync queue
      await simulateOfflineEducationalScenario(service, {
        operationType: 'OFFLINE_OPERATIONS',
        duration: 10000,
        networkConditions: ['offline']
      });

      for (const student of backgroundSyncData) {
        await service.createStudent(student);
      }

      // Verify sync queue is populated
      let syncQueue = await service.getSyncQueue();
      expect(syncQueue.length).toBe(200);

      // Act - Start background sync and test foreground responsiveness
      const backgroundSyncPromise = service.processSyncQueue({
        backgroundMode: true,
        batchSize: 10,
        delayBetweenBatches: 100
      });

      // Test responsiveness during sync
      const responsivenessTests = [];
      const testOperations = [
        () => service.getStudent('existing-student-001'),
        () => service.getStudentsByClass('test-class-001'),
        () => service.searchEducationalData({ query: 'test', limit: 10 })
      ];

      // Perform foreground operations while sync is running
      for (let i = 0; i < 20; i++) {
        const operation = testOperations[i % testOperations.length];
        const startTime = Date.now();
        
        try {
          await operation();
          const endTime = Date.now();
          responsivenessTests.push({
            iteration: i,
            responseTime: endTime - startTime,
            success: true
          });
        } catch (error) {
          responsivenessTests.push({
            iteration: i,
            responseTime: null,
            success: false,
            error: error.message
          });
        }

        // Wait briefly before next test
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      // Wait for background sync to complete
      const syncResult = await backgroundSyncPromise;

      // Assert
      expect(syncResult.success).toBe(true);
      expect(syncResult.operationsProcessed).toBe(200);

      // Assert responsiveness was maintained
      const successfulTests = responsivenessTests.filter(t => t.success);
      const averageResponseTime = successfulTests.reduce((sum, t) => sum + t.responseTime!, 0) / successfulTests.length;

      expect(successfulTests.length).toBeGreaterThan(15); // At least 75% success rate
      expect(averageResponseTime).toBeLessThan(2000); // Responsive during sync
      
      // No single operation should be excessively slow
      successfulTests.forEach(test => {
        expect(test.responseTime).toBeLessThan(5000);
      });
    });
  });

  /**
   * Educational Compliance and Audit Logging
   * Test comprehensive audit logging for FERPA compliance including data access tracking, 
   * consent management, and privacy protection
   */
  describe('Educational Compliance and Audit Logging', () => {
    it('should create immutable audit logs for all data operations', async () => {
      // Arrange
      const testOperations = [
        {
          operation: 'CREATE',
          action: async () => {
            const student = createMockStudent();
            return await service.createStudent(student);
          }
        },
        {
          operation: 'READ',
          action: async (entityId: string) => {
            return await service.getStudent(entityId);
          }
        },
        {
          operation: 'UPDATE',
          action: async (entityId: string) => {
            return await service.updateStudent(entityId, { 
              personalInfo: { firstName: 'Updated' } 
            });
          }
        },
        {
          operation: 'DELETE',
          action: async (entityId: string) => {
            return await service.deleteStudent(entityId);
          }
        }
      ];

      // Act
      const auditResults = [];
      let entityId: string | null = null;

      for (const testOp of testOperations) {
        const beforeAuditCount = (await service.getAuditLogs()).length;
        
        if (testOp.operation === 'CREATE') {
          entityId = await testOp.action() as string;
        } else if (entityId) {
          await testOp.action(entityId);
        }

        const afterAuditCount = (await service.getAuditLogs()).length;
        
        auditResults.push({
          operation: testOp.operation,
          auditEntriesCreated: afterAuditCount - beforeAuditCount,
          entityId
        });
      }

      // Assert
      auditResults.forEach(result => {
        expect(result.auditEntriesCreated).toBeGreaterThan(0);
      });

      // Verify audit log immutability
      const allAuditLogs = await service.getAuditLogs();
      expect(allAuditLogs.length).toBeGreaterThan(0);

      // Try to modify an audit log (should fail)
      const firstAuditLog = allAuditLogs[0];
      await expect(service.updateAuditLog(firstAuditLog.logId, {
        action: 'MODIFIED'
      })).rejects.toThrow('Audit logs are immutable');

      // Verify audit log integrity
      for (const auditLog of allAuditLogs.slice(0, 5)) {
        const integrityCheck = await service.verifyAuditLogIntegrity(auditLog.logId);
        expect(integrityCheck.isValid).toBe(true);
        expect(integrityCheck.checksum).toBeDefined();
        expect(integrityCheck.tampered).toBe(false);
      }
    });

    it('should track FERPA-required access information', async () => {
      // Arrange
      const ferpaProtectedStudent = createMockStudent({
        personalInfo: {
          firstName: 'FerpaProtected',
          lastName: 'Student',
          ssn: '555-66-7777'
        },
        ferpaRights: {
          rightsTransferred: false,
          parentAccess: true,
          directoryInfoOptOut: false
        }
      });

      const studentId = await service.createStudent(ferpaProtectedStudent);

      const accessScenarios = [
        {
          userRole: UserRole.PRINCIPAL,
          userId: 'principal-ferpa-test',
          purpose: 'Administrative Review',
          expectedSuccess: true
        },
        {
          userRole: UserRole.TEACHER,
          userId: 'teacher-ferpa-test', 
          purpose: 'Educational Planning',
          expectedSuccess: true
        },
        {
          userRole: UserRole.SUPPLY_OFFICER,
          userId: 'supply-ferpa-test',
          purpose: 'Resource Allocation',
          expectedSuccess: false // Should not access detailed student data
        }
      ];

      // Act
      const accessResults = [];
      for (const scenario of accessScenarios) {
        try {
          const accessStartTime = Date.now();
          const studentData = await service.getStudent(studentId, {
            userContext: {
              userId: scenario.userId,
              role: scenario.userRole
            },
            accessPurpose: scenario.purpose,
            ferpaCompliant: true
          });
          const accessEndTime = Date.now();

          accessResults.push({
            scenario,
            success: true,
            accessTime: accessEndTime - accessStartTime,
            dataReturned: studentData !== null
          });
        } catch (error) {
          accessResults.push({
            scenario,
            success: false,
            error: error.message
          });
        }
      }

      // Assert access results match expectations
      accessResults.forEach((result, index) => {
        expect(result.success).toBe(accessScenarios[index].expectedSuccess);
      });

      // Verify FERPA audit trail
      const ferpaAuditLogs = await service.getAuditLogs({
        entityType: 'student',
        entityId: studentId,
        complianceType: 'FERPA'
      });

      expect(ferpaAuditLogs.length).toBe(accessScenarios.length);

      ferpaAuditLogs.forEach(log => {
        // FERPA required information
        expect(log.userId).toBeDefined();
        expect(log.timestamp).toBeDefined();
        expect(log.action).toBeDefined();
        expect(log.entityId).toBe(studentId);
        expect(log.ipAddress).toBeDefined();
        expect(log.userAgent).toBeDefined();
        expect(log.educationalContext).toBeDefined();
        
        // FERPA-specific fields
        expect(log.ferpaCompliant).toBe(true);
        expect(log.accessPurpose).toBeDefined();
        expect(log.legitimateEducationalInterest).toBeDefined();
        expect(['SUCCESS', 'ACCESS_DENIED']).toContain(log.result);
      });
    });

    it('should log COPPA consent and parental authorization', async () => {
      // Arrange
      const under13Students = [
        createMockStudentUnder13({
          personalInfo: { firstName: 'Child1', dateOfBirth: new Date('2015-01-01') },
          coppaConsent: {
            hasConsent: false,
            consentDate: null,
            consentMethod: null,
            parentGuardianId: null
          }
        }),
        createMockStudentUnder13({
          personalInfo: { firstName: 'Child2', dateOfBirth: new Date('2014-06-15') },
          coppaConsent: {
            hasConsent: true,
            consentDate: new Date('2024-08-01'),
            consentMethod: 'written_consent',
            parentGuardianId: 'parent-002'
          }
        })
      ];

      const coppaResults = [];

      // Act
      for (const student of under13Students) {
        try {
          const studentId = await service.createStudent(student);
          coppaResults.push({
            student: student.personalInfo.firstName,
            studentId,
            success: true,
            hasConsent: student.coppaConsent?.hasConsent
          });
        } catch (error) {
          coppaResults.push({
            student: student.personalInfo.firstName,
            success: false,
            error: error.message,
            hasConsent: student.coppaConsent?.hasConsent
          });
        }
      }

      // Test parental consent workflow
      const consentWorkflowTest = await service.processCoppaConsent({
        studentId: coppaResults[0].studentId,
        parentGuardianId: 'parent-001',
        consentMethod: 'electronic_signature',
        consentDocument: 'base64-encoded-consent-form',
        verificationMethod: 'email_verification'
      });

      // Assert
      expect(coppaResults[0].success).toBe(false); // No consent initially
      expect(coppaResults[1].success).toBe(true);  // Has consent

      expect(consentWorkflowTest.success).toBe(true);
      expect(consentWorkflowTest.consentRecorded).toBe(true);

      // Verify COPPA audit logs
      const coppaAuditLogs = await service.getAuditLogs({
        complianceType: 'COPPA',
        timeRange: { start: Date.now() - 60000, end: Date.now() }
      });

      expect(coppaAuditLogs.length).toBeGreaterThan(0);

      // Verify consent-specific audit entries
      const consentAuditLogs = coppaAuditLogs.filter(log => 
        log.action === 'COPPA_CONSENT_RECORDED' || 
        log.action === 'COPPA_CONSENT_VERIFICATION'
      );

      expect(consentAuditLogs.length).toBeGreaterThan(0);

      consentAuditLogs.forEach(log => {
        expect(log.coppaCompliant).toBe(true);
        expect(log.parentalConsent).toBeDefined();
        expect(log.parentalConsent.method).toBeDefined();
        expect(log.parentalConsent.timestamp).toBeDefined();
        expect(log.parentalConsent.parentGuardianId).toBeDefined();
        expect(log.studentAge).toBeLessThan(13);
      });
    });

    it('should audit emergency access procedures', async () => {
      // Arrange
      const emergencyStudent = createMockStudent({
        personalInfo: {
          firstName: 'Emergency',
          lastName: 'AccessTest'
        },
        medicalInfo: {
          conditions: ['Severe Allergies'],
          emergencyProcedures: [
            {
              condition: 'Anaphylaxis',
              steps: ['Administer EpiPen', 'Call 911', 'Contact parents'],
              contacts: ['911', 'Parent: 555-EMERGENCY']
            }
          ]
        }
      });

      const studentId = await service.createStudent(emergencyStudent);

      const emergencyScenarios = [
        {
          emergencyType: 'MEDICAL_EMERGENCY',
          accessReason: 'Student experiencing severe allergic reaction',
          emergencyContact: 'school-nurse-001',
          overrideAuthorization: true
        },
        {
          emergencyType: 'SAFETY_CONCERN',
          accessReason: 'Suspicious person reported near student',
          emergencyContact: 'principal-emergency-001',
          overrideAuthorization: true
        },
        {
          emergencyType: 'FAMILY_EMERGENCY',
          accessReason: 'Emergency family notification required',
          emergencyContact: 'office-staff-001',
          overrideAuthorization: false
        }
      ];

      // Act
      const emergencyAccessResults = [];
      for (const scenario of emergencyScenarios) {
        const emergencyAccess = await service.emergencyAccess({
          studentId,
          emergencyType: scenario.emergencyType,
          accessingUserId: scenario.emergencyContact,
          emergencyReason: scenario.accessReason,
          overridePermissions: scenario.overrideAuthorization,
          emergencyDeclaration: {
            timestamp: Date.now(),
            declaringOfficer: scenario.emergencyContact,
            emergencyLevel: scenario.emergencyType === 'MEDICAL_EMERGENCY' ? 'CRITICAL' : 'HIGH'
          }
        });

        emergencyAccessResults.push({
          scenario: scenario.emergencyType,
          result: emergencyAccess
        });
      }

      // Assert
      emergencyAccessResults.forEach(result => {
        expect(result.result.success).toBe(true);
        expect(result.result.emergencyAccessGranted).toBe(true);
        expect(result.result.auditLogCreated).toBe(true);
      });

      // Verify emergency access audit logs
      const emergencyAuditLogs = await service.getAuditLogs({
        action: 'EMERGENCY_ACCESS',
        entityId: studentId
      });

      expect(emergencyAuditLogs.length).toBe(emergencyScenarios.length);

      emergencyAuditLogs.forEach((log, index) => {
        expect(log.action).toBe('EMERGENCY_ACCESS');
        expect(log.entityId).toBe(studentId);
        expect(log.emergencyDetails).toBeDefined();
        expect(log.emergencyDetails.emergencyType).toBe(emergencyScenarios[index].emergencyType);
        expect(log.emergencyDetails.reason).toBe(emergencyScenarios[index].accessReason);
        expect(log.emergencyDetails.declaringOfficer).toBe(emergencyScenarios[index].emergencyContact);
        expect(log.emergencyDetails.timestamp).toBeDefined();
        expect(log.postEmergencyReviewRequired).toBe(true);
      });
    });

    it('should maintain audit log integrity and completeness', async () => {
      // Arrange - Create comprehensive educational data operations
      const auditTestData = {
        students: generateStudentDataSet(20, { includeFerpaData: true }),
        operations: [
          'CREATE', 'READ', 'UPDATE', 'DELETE',
          'EMERGENCY_ACCESS', 'FERPA_RIGHTS_TRANSFER',
          'COPPA_CONSENT', 'DATA_EXPORT'
        ]
      };

      // Act - Perform comprehensive operations
      const operationResults = [];
      for (const student of auditTestData.students) {
        const studentId = await service.createStudent(student);
        
        // Perform various operations on each student
        await service.getStudent(studentId);
        await service.updateStudent(studentId, { 
          personalInfo: { firstName: `Updated_${student.personalInfo.firstName}` } 
        });
        
        operationResults.push(studentId);
      }

      // Wait for all audit logs to be written
      await waitForEducationalOperation(service, 'AUDIT_LOG_COMPLETE', 2000);

      // Assert audit log completeness
      const allAuditLogs = await service.getAuditLogs({
        timeRange: { start: Date.now() - 60000, end: Date.now() }
      });

      // Should have at least 3 operations per student (CREATE, READ, UPDATE)
      expect(allAuditLogs.length).toBeGreaterThanOrEqual(auditTestData.students.length * 3);

      // Verify audit log structure and integrity
      const integrityResults = [];
      for (const auditLog of allAuditLogs.slice(0, 10)) {
        const integrityCheck = await service.verifyAuditLogIntegrity(auditLog.logId);
        integrityResults.push(integrityCheck);

        // Required audit log fields
        expect(auditLog.logId).toBeDefined();
        expect(auditLog.timestamp).toBeDefined();
        expect(auditLog.userId).toBeDefined();
        expect(auditLog.action).toBeDefined();
        expect(auditLog.entityType).toBeDefined();
        expect(auditLog.entityId).toBeDefined();
        expect(auditLog.ipAddress).toBeDefined();
        expect(auditLog.userAgent).toBeDefined();
        expect(auditLog.checksum).toBeDefined();
      }

      // All integrity checks should pass
      expect(integrityResults.every(r => r.isValid)).toBe(true);
      expect(integrityResults.every(r => !r.tampered)).toBe(true);

      // Verify audit log chronological ordering
      for (let i = 1; i < allAuditLogs.length; i++) {
        expect(allAuditLogs[i].timestamp).toBeGreaterThanOrEqual(allAuditLogs[i-1].timestamp);
      }

      // Test audit log immutability
      const testLog = allAuditLogs[0];
      await expect(service.modifyAuditLog(testLog.logId, { action: 'TAMPERED' }))
        .rejects.toThrow('Audit logs cannot be modified');

      // Verify audit chain integrity
      const chainIntegrity = await service.verifyAuditChainIntegrity({
        startTime: Date.now() - 60000,
        endTime: Date.now()
      });

      expect(chainIntegrity.isValid).toBe(true);
      expect(chainIntegrity.brokenLinks).toBe(0);
      expect(chainIntegrity.totalEntries).toBe(allAuditLogs.length);
    });

    it('should generate compliance reports for regulatory requirements', async () => {
      // Arrange - Create comprehensive compliance scenario
      const complianceTestData = await seedTestData({
        students: 50,
        staff: 15,
        includeFerpaData: true,
        includeCoppaData: true,
        auditOperations: true,
        complianceViolations: 3 // Intentional violations for testing
      });

      // Perform various operations that should be tracked
      const complianceOperations = [
        {
          type: 'FERPA_ACCESS',
          operation: () => service.getStudent(complianceTestData.students[0], {
            userContext: { role: UserRole.PRINCIPAL, userId: 'compliance-principal' },
            accessPurpose: 'Administrative Review'
          })
        },
        {
          type: 'COPPA_CONSENT',
          operation: () => service.processCoppaConsent({
            studentId: complianceTestData.students[1],
            parentGuardianId: 'parent-compliance-001',
            consentMethod: 'electronic_signature'
          })
        },
        {
          type: 'DATA_EXPORT',
          operation: () => service.exportStudentData(complianceTestData.students[2], {
            format: 'PDF',
            purpose: 'Records Transfer',
            requestingInstitution: 'Transfer High School'
          })
        }
      ];

      for (const operation of complianceOperations) {
        await operation.operation();
      }

      // Act - Generate compliance reports
      const complianceReports = [
        {
          type: 'FERPA_COMPLIANCE_SUMMARY',
          timeRange: { start: Date.now() - 60000, end: Date.now() }
        },
        {
          type: 'COPPA_COMPLIANCE_SUMMARY', 
          timeRange: { start: Date.now() - 60000, end: Date.now() }
        },
        {
          type: 'AUDIT_COMPLIANCE_REPORT',
          timeRange: { start: Date.now() - 60000, end: Date.now() }
        },
        {
          type: 'DATA_PRIVACY_ASSESSMENT',
          scope: 'COMPREHENSIVE'
        }
      ];

      const reportResults = [];
      for (const reportConfig of complianceReports) {
        const report = await service.generateComplianceReport(reportConfig);
        reportResults.push({
          reportType: reportConfig.type,
          result: report
        });
      }

      // Assert
      reportResults.forEach(reportResult => {
        expect(reportResult.result.success).toBe(true);
        expect(reportResult.result.data).toBeDefined();
        expect(reportResult.result.metadata).toBeDefined();
        expect(reportResult.result.metadata.generatedAt).toBeDefined();
        expect(reportResult.result.metadata.complianceLevel).toBeDefined();
      });

      // Verify FERPA report content
      const ferpaReport = reportResults.find(r => r.reportType === 'FERPA_COMPLIANCE_SUMMARY');
      expect(ferpaReport!.result.data.totalAccessAttempts).toBeGreaterThan(0);
      expect(ferpaReport!.result.data.ferpaViolations).toBeDefined();
      expect(ferpaReport!.result.data.auditTrailCompleteness).toBeGreaterThan(90);

      // Verify COPPA report content
      const coppaReport = reportResults.find(r => r.reportType === 'COPPA_COMPLIANCE_SUMMARY');
      expect(coppaReport!.result.data.studentsUnder13).toBeGreaterThan(0);
      expect(coppaReport!.result.data.consentComplianceRate).toBeGreaterThan(80);
      expect(coppaReport!.result.data.parentalConsentRecords).toBeGreaterThan(0);

      // Verify audit compliance report
      const auditReport = reportResults.find(r => r.reportType === 'AUDIT_COMPLIANCE_REPORT');
      expect(auditReport!.result.data.auditLogIntegrity).toBeGreaterThan(99);
      expect(auditReport!.result.data.immutableLogViolations).toBe(0);
      expect(auditReport!.result.data.auditChainIntegrity).toBe(true);

      // Verify privacy assessment
      const privacyReport = reportResults.find(r => r.reportType === 'DATA_PRIVACY_ASSESSMENT');
      expect(privacyReport!.result.data.encryptedDataPercentage).toBeGreaterThan(90);
      expect(privacyReport!.result.data.accessControlCompliance).toBeGreaterThan(95);
      expect(privacyReport!.result.data.privacyViolations).toBeLessThan(5);
    });
  });
}, TEST_TIMEOUT);