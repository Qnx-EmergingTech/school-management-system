import { jest } from 'jest'; // jest@29.7+
import { AttendanceService } from '../attendanceService';
import {
  AttendanceRecord,
  AttendanceStatus,
  AttendanceSession,
  AttendanceSummary,
  AttendanceFilter,
  AttendanceBulkOperation,
  DailyAttendance,
  AttendanceConflictData,
  AttendanceValidation,
  ExcuseType,
  AttendanceReportType,
  StudentAttendanceSummary,
  AttendanceNotification,
  AttendanceAnalytics
} from 'types/attendance';
import { SyncStatus, SyncOperation } from 'types/sync';
import { AuthUser, UserRole } from 'types/auth';
import { DatabaseError } from 'types/database';
import {
  mockAttendanceRecords,
  mockAttendanceSessions,
  mockAttendanceSummaries,
  mockBulkOperations,
  mockConflictScenarios,
  mockAttendanceAnalytics,
  mockOfflineAttendanceQueue,
  testAttendanceValidationData,
  createMockAttendanceRecord,
  createMockAttendanceSession,
  createMockDailyAttendance,
  createMockBulkOperation,
  createMockConflictScenario,
  generateAttendanceDataset
} from '__tests__/fixtures/attendanceData';
import { setupTestEnvironment, teardownTestEnvironment } from '__tests__/setup/testEnvironment';
import { setupMockIndexedDB, teardownMockIndexedDB } from '__tests__/setup/mockIndexedDB';
import { setupServiceWorkerMocks, teardownServiceWorkerMocks } from '__tests__/setup/mockServiceWorker';
import { setupBrowserMocks, teardownBrowserMocks } from '__tests__/mocks/browserMocks';

// Mock IndexedDB with fake-indexeddb@6.1+
import 'fake-indexeddb/auto';

describe('AttendanceService', () => {
  let attendanceService: AttendanceService;
  let mockAuthUser: AuthUser;
  let testDatabaseName: string;

  beforeAll(async () => {
    // Setup comprehensive test environment
    await setupTestEnvironment();
    await setupMockIndexedDB();
    await setupServiceWorkerMocks();
    setupBrowserMocks();

    // Initialize test database with unique name to avoid conflicts
    testDatabaseName = `test_attendance_db_${Date.now()}`;
  });

  beforeEach(async () => {
    // Create fresh service instance for each test
    attendanceService = new AttendanceService({
      databaseName: testDatabaseName,
      encryptionEnabled: true,
      offlineFirst: true,
      syncConflictResolution: 'server-wins',
      educationalCompliance: {
        ferpaCompliant: true,
        coppaCompliant: true,
        auditLogging: true
      }
    });

    // Setup mock authenticated user with appropriate role
    mockAuthUser = {
      userId: 'user_test_123',
      username: 'teacher@testschool.edu',
      role: UserRole.TEACHER,
      schoolId: 'school_001',
      permissions: ['attendance:read', 'attendance:write', 'students:read'],
      sessionToken: 'mock_jwt_token_123',
      isAuthenticated: true,
      lastLogin: new Date('2024-01-15T08:00:00Z'),
      preferences: {
        timezone: 'America/New_York',
        dateFormat: 'MM/dd/yyyy',
        theme: 'light'
      }
    };

    // Initialize service with mock user context
    await attendanceService.initialize(mockAuthUser);
  });

  afterEach(async () => {
    // Cleanup service resources and clear test data
    if (attendanceService) {
      await attendanceService.destroy();
    }
    
    // Clear all IndexedDB data
    await teardownMockIndexedDB();
    
    // Reset all mocks
    jest.clearAllMocks();
    jest.resetAllMocks();
  });

  afterAll(async () => {
    await teardownTestEnvironment();
    await teardownServiceWorkerMocks();
    teardownBrowserMocks();
  });

  describe('Service Initialization', () => {
    describe('when initializing with valid configuration', () => {
      it('should successfully initialize service with default settings', async () => {
        const service = new AttendanceService();
        const result = await service.initialize(mockAuthUser);

        expect(result.success).toBe(true);
        expect(result.message).toContain('initialized successfully');
        expect(service.isInitialized()).toBe(true);
        expect(service.getConfiguration().offlineFirst).toBe(true);
        expect(service.getConfiguration().encryptionEnabled).toBe(true);
      });

      it('should configure educational compliance settings correctly', async () => {
        const service = new AttendanceService({
          educationalCompliance: {
            ferpaCompliant: true,
            coppaCompliant: true,
            auditLogging: true,
            dataRetentionPeriod: 7 * 365 * 24 * 60 * 60 * 1000, // 7 years in milliseconds
            anonymizeData: true,
            parentConsentRequired: true
          }
        });

        await service.initialize(mockAuthUser);
        const config = service.getConfiguration();

        expect(config.educationalCompliance.ferpaCompliant).toBe(true);
        expect(config.educationalCompliance.coppaCompliant).toBe(true);
        expect(config.educationalCompliance.auditLogging).toBe(true);
        expect(config.educationalCompliance.dataRetentionPeriod).toBe(7 * 365 * 24 * 60 * 60 * 1000);
      });

      it('should setup IndexedDB with proper schema and indexes', async () => {
        const service = new AttendanceService({
          databaseName: 'test_schema_db'
        });

        await service.initialize(mockAuthUser);
        const dbInfo = await service.getDatabaseInfo();

        expect(dbInfo.name).toBe('test_schema_db');
        expect(dbInfo.version).toBeGreaterThan(0);
        expect(dbInfo.objectStores).toEqual(
          expect.arrayContaining([
            'attendance_records',
            'attendance_sessions',
            'sync_queue',
            'audit_logs'
          ])
        );
        expect(dbInfo.indexes).toEqual(
          expect.objectContaining({
            attendance_records: expect.arrayContaining([
              'student_id',
              'date',
              'status',
              'sync_status'
            ])
          })
        );
      });

      it('should register service worker for background sync', async () => {
        // Mock service worker registration
        const mockRegistration = {
          active: { state: 'activated' },
          installing: null,
          waiting: null,
          addEventListener: jest.fn(),
          sync: {
            register: jest.fn().mockResolvedValue(undefined)
          }
        };

        Object.defineProperty(navigator, 'serviceWorker', {
          value: {
            register: jest.fn().mockResolvedValue(mockRegistration),
            ready: Promise.resolve(mockRegistration)
          },
          writable: true
        });

        const service = new AttendanceService();
        await service.initialize(mockAuthUser);

        expect(navigator.serviceWorker.register).toHaveBeenCalledWith(
          expect.stringContaining('sw.js'),
          expect.objectContaining({
            scope: expect.any(String)
          })
        );
      });
    });

    describe('when initialization fails', () => {
      it('should handle database connection errors gracefully', async () => {
        // Mock IndexedDB failure
        const originalIndexedDB = global.indexedDB;
        global.indexedDB = {
          open: jest.fn().mockImplementation(() => {
            const request = { error: new Error('Database unavailable') };
            setTimeout(() => request.onerror?.({ target: request }), 0);
            return request;
          })
        } as any;

        const service = new AttendanceService();
        const result = await service.initialize(mockAuthUser);

        expect(result.success).toBe(false);
        expect(result.error).toContain('Database initialization failed');
        expect(service.isInitialized()).toBe(false);

        // Restore original IndexedDB
        global.indexedDB = originalIndexedDB;
      });

      it('should handle invalid user authentication', async () => {
        const invalidUser = {
          ...mockAuthUser,
          isAuthenticated: false,
          sessionToken: ''
        };

        const service = new AttendanceService();
        const result = await service.initialize(invalidUser);

        expect(result.success).toBe(false);
        expect(result.error).toContain('Invalid user authentication');
        expect(service.isInitialized()).toBe(false);
      });

      it('should handle insufficient permissions', async () => {
        const unauthorizedUser = {
          ...mockAuthUser,
          permissions: ['profile:read'] // Missing attendance permissions
        };

        const service = new AttendanceService();
        const result = await service.initialize(unauthorizedUser);

        expect(result.success).toBe(false);
        expect(result.error).toContain('Insufficient permissions');
        expect(service.isInitialized()).toBe(false);
      });
    });

    describe('when handling browser compatibility', () => {
      it('should detect and handle browsers without IndexedDB support', async () => {
        const originalIndexedDB = global.indexedDB;
        delete (global as any).indexedDB;

        const service = new AttendanceService();
        const result = await service.initialize(mockAuthUser);

        expect(result.success).toBe(false);
        expect(result.error).toContain('Browser does not support IndexedDB');
        expect(result.fallbackMode).toBe(true);

        global.indexedDB = originalIndexedDB;
      });

      it('should fallback to memory storage when IndexedDB quota exceeded', async () => {
        // Mock quota exceeded error
        global.indexedDB = {
          open: jest.fn().mockImplementation(() => {
            const request = { 
              error: { name: 'QuotaExceededError' }
            };
            setTimeout(() => request.onerror?.({ target: request }), 0);
            return request;
          })
        } as any;

        const service = new AttendanceService({
          fallbackToMemoryStorage: true
        });
        const result = await service.initialize(mockAuthUser);

        expect(result.success).toBe(true);
        expect(result.warning).toContain('Using memory storage fallback');
        expect(service.getConfiguration().storageMode).toBe('memory');
      });
    });
  });

  describe('CRUD Operations', () => {
    beforeEach(async () => {
      // Ensure service is initialized before each test
      expect(attendanceService.isInitialized()).toBe(true);
    });

    describe('Create Operations', () => {
      describe('when creating attendance record', () => {
        it('should create valid attendance record successfully', async () => {
          const attendanceData = createMockAttendanceRecord({
            studentId: 'student_001',
            date: new Date('2024-01-15'),
            status: AttendanceStatus.PRESENT,
            notes: 'Student arrived on time',
            recordedBy: mockAuthUser.userId
          });

          const result = await attendanceService.createAttendanceRecord(attendanceData);

          expect(result.success).toBe(true);
          expect(result.data).toMatchObject({
            studentId: 'student_001',
            date: new Date('2024-01-15'),
            status: AttendanceStatus.PRESENT,
            notes: 'Student arrived on time'
          });
          expect(result.data.id).toBeDefined();
          expect(result.data.createdAt).toBeInstanceOf(Date);
          expect(result.data.syncStatus).toBe(SyncStatus.PENDING);
        });

        it('should encrypt sensitive data before storage', async () => {
          const attendanceData = createMockAttendanceRecord({
            studentId: 'student_002',
            notes: 'Confidential medical excuse',
            excuseType: ExcuseType.MEDICAL
          });

          const result = await attendanceService.createAttendanceRecord(attendanceData);
          expect(result.success).toBe(true);

          // Verify data is encrypted in storage
          const rawRecord = await attendanceService._getRawStorageRecord(result.data.id);
          expect(rawRecord.notes).not.toBe('Confidential medical excuse');
          expect(rawRecord.notes).toMatch(/^encrypted:/);
        });

        it('should validate FERPA compliance for student data', async () => {
          const attendanceData = createMockAttendanceRecord({
            studentId: 'student_minor_001',
            notes: 'Student under 13 years old'
          });

          // Mock student age verification
          jest.spyOn(attendanceService, '_verifyStudentAge').mockResolvedValue(12);

          const result = await attendanceService.createAttendanceRecord(attendanceData);

          expect(result.success).toBe(true);
          expect(result.data.coppaProtected).toBe(true);
          expect(result.warnings).toContain('COPPA compliance applied');
        });

        it('should queue record for background sync when offline', async () => {
          // Simulate offline environment
          Object.defineProperty(navigator, 'onLine', { value: false, writable: true });

          const attendanceData = createMockAttendanceRecord({
            studentId: 'student_003',
            status: AttendanceStatus.ABSENT
          });

          const result = await attendanceService.createAttendanceRecord(attendanceData);

          expect(result.success).toBe(true);
          expect(result.data.syncStatus).toBe(SyncStatus.PENDING);
          
          const syncQueue = await attendanceService.getSyncQueue();
          expect(syncQueue).toHaveLength(1);
          expect(syncQueue[0]).toMatchObject({
            operation: SyncOperation.CREATE,
            entityType: 'attendance_record',
            entityId: result.data.id
          });
        });
      });

      describe('when creating attendance session', () => {
        it('should create attendance session with proper validation', async () => {
          const sessionData = createMockAttendanceSession({
            classId: 'class_5a',
            date: new Date('2024-01-15'),
            startTime: new Date('2024-01-15T09:00:00Z'),
            teacherId: mockAuthUser.userId,
            academicPeriod: 'morning'
          });

          const result = await attendanceService.createAttendanceSession(sessionData);

          expect(result.success).toBe(true);
          expect(result.data).toMatchObject({
            classId: 'class_5a',
            date: new Date('2024-01-15'),
            teacherId: mockAuthUser.userId,
            status: 'active'
          });
          expect(result.data.sessionId).toBeDefined();
          expect(result.data.createdAt).toBeInstanceOf(Date);
        });

        it('should prevent duplicate sessions for same class and date', async () => {
          const sessionData = createMockAttendanceSession({
            classId: 'class_5a',
            date: new Date('2024-01-15')
          });

          // Create first session
          await attendanceService.createAttendanceSession(sessionData);

          // Attempt to create duplicate
          const duplicateResult = await attendanceService.createAttendanceSession(sessionData);

          expect(duplicateResult.success).toBe(false);
          expect(duplicateResult.error).toContain('Session already exists');
          expect(duplicateResult.conflictData).toBeDefined();
        });

        it('should validate teacher permissions for class assignment', async () => {
          const unauthorizedSession = createMockAttendanceSession({
            classId: 'class_other_teacher',
            teacherId: 'other_teacher_id'
          });

          const result = await attendanceService.createAttendanceSession(unauthorizedSession);

          expect(result.success).toBe(false);
          expect(result.error).toContain('Insufficient permissions');
          expect(result.error).toContain('class assignment');
        });
      });

      describe('when handling validation errors', () => {
        it('should validate required fields', async () => {
          const invalidData = {
            // Missing required fields: studentId, date, status
            notes: 'Invalid record'
          } as any;

          const result = await attendanceService.createAttendanceRecord(invalidData);

          expect(result.success).toBe(false);
          expect(result.validationErrors).toEqual(
            expect.arrayContaining([
              expect.objectContaining({
                field: 'studentId',
                message: expect.stringContaining('required')
              }),
              expect.objectContaining({
                field: 'date',
                message: expect.stringContaining('required')
              }),
              expect.objectContaining({
                field: 'status',
                message: expect.stringContaining('required')
              })
            ])
          );
        });

        it('should validate date ranges and business rules', async () => {
          const futureDate = new Date();
          futureDate.setDate(futureDate.getDate() + 30);

          const invalidData = createMockAttendanceRecord({
            studentId: 'student_001',
            date: futureDate, // Future date not allowed
            status: AttendanceStatus.PRESENT
          });

          const result = await attendanceService.createAttendanceRecord(invalidData);

          expect(result.success).toBe(false);
          expect(result.validationErrors).toContainEqual(
            expect.objectContaining({
              field: 'date',
              message: expect.stringContaining('future date')
            })
          );
        });

        it('should validate attendance status transitions', async () => {
          // First, create a record with PRESENT status
          const initialRecord = await attendanceService.createAttendanceRecord(
            createMockAttendanceRecord({
              studentId: 'student_001',
              date: new Date('2024-01-15'),
              status: AttendanceStatus.PRESENT
            })
          );

          // Attempt invalid transition to EXCUSED without proper excuse data
          const invalidTransition = createMockAttendanceRecord({
            studentId: 'student_001',
            date: new Date('2024-01-15'),
            status: AttendanceStatus.EXCUSED
            // Missing excuseType and excuseReason
          });

          const result = await attendanceService.updateAttendanceRecord(
            initialRecord.data.id,
            invalidTransition
          );

          expect(result.success).toBe(false);
          expect(result.validationErrors).toContainEqual(
            expect.objectContaining({
              field: 'excuseType',
              message: expect.stringContaining('required for excused status')
            })
          );
        });
      });
    });

    describe('Read Operations', () => {
      beforeEach(async () => {
        // Setup test data
        const testRecords = generateAttendanceDataset(50, {
          startDate: new Date('2024-01-01'),
          endDate: new Date('2024-01-31'),
          classIds: ['class_5a', 'class_5b'],
          studentIds: ['student_001', 'student_002', 'student_003']
        });

        for (const record of testRecords) {
          await attendanceService.createAttendanceRecord(record);
        }
      });

      describe('when retrieving single record', () => {
        it('should retrieve attendance record by ID', async () => {
          const testRecord = await attendanceService.createAttendanceRecord(
            createMockAttendanceRecord({
              studentId: 'student_test',
              status: AttendanceStatus.PRESENT
            })
          );

          const result = await attendanceService.getAttendanceRecord(testRecord.data.id);

          expect(result.success).toBe(true);
          expect(result.data).toMatchObject({
            id: testRecord.data.id,
            studentId: 'student_test',
            status: AttendanceStatus.PRESENT
          });
          expect(result.data.decryptedNotes).toBeDefined();
        });

        it('should handle non-existent record gracefully', async () => {
          const result = await attendanceService.getAttendanceRecord('non_existent_id');

          expect(result.success).toBe(false);
          expect(result.error).toContain('Record not found');
          expect(result.data).toBeNull();
        });

        it('should decrypt sensitive data for authorized users', async () => {
          const recordWithSensitiveData = await attendanceService.createAttendanceRecord(
            createMockAttendanceRecord({
              studentId: 'student_001',
              notes: 'Confidential family issue',
              excuseType: ExcuseType.FAMILY_EMERGENCY
            })
          );

          const result = await attendanceService.getAttendanceRecord(recordWithSensitiveData.data.id);

          expect(result.success).toBe(true);
          expect(result.data.notes).toBe('Confidential family issue');
          expect(result.data.encryptedFields).toContain('notes');
        });

        it('should apply FERPA privacy controls for unauthorized access', async () => {
          // Create record with different teacher
          const restrictedRecord = await attendanceService.createAttendanceRecord(
            createMockAttendanceRecord({
              studentId: 'student_001',
              recordedBy: 'other_teacher_id',
              notes: 'Private medical information'
            })
          );

          // Mock unauthorized user
          const unauthorizedUser = {
            ...mockAuthUser,
            userId: 'unauthorized_teacher',
            permissions: ['attendance:read'] // Limited permissions
          };

          await attendanceService.setUserContext(unauthorizedUser);
          const result = await attendanceService.getAttendanceRecord(restrictedRecord.data.id);

          expect(result.success).toBe(true);
          expect(result.data.notes).toBe('[REDACTED - FERPA Protected]');
          expect(result.data.ferpaRestricted).toBe(true);
        });
      });

      describe('when querying multiple records', () => {
        it('should retrieve attendance records with filtering', async () => {
          const filter: AttendanceFilter = {
            studentIds: ['student_001', 'student_002'],
            dateRange: {
              startDate: new Date('2024-01-01'),
              endDate: new Date('2024-01-31')
            },
            status: [AttendanceStatus.ABSENT, AttendanceStatus.EXCUSED],
            classId: 'class_5a'
          };

          const result = await attendanceService.getAttendanceRecords(filter);

          expect(result.success).toBe(true);
          expect(result.data).toBeInstanceOf(Array);
          expect(result.totalCount).toBeGreaterThan(0);
          expect(result.data.every(record => 
            ['student_001', 'student_002'].includes(record.studentId) &&
            record.classId === 'class_5a' &&
            [AttendanceStatus.ABSENT, AttendanceStatus.EXCUSED].includes(record.status)
          )).toBe(true);
        });

        it('should support pagination for large datasets', async () => {
          const filter: AttendanceFilter = {
            pagination: {
              page: 1,
              limit: 10
            }
          };

          const result = await attendanceService.getAttendanceRecords(filter);

          expect(result.success).toBe(true);
          expect(result.data.length).toBeLessThanOrEqual(10);
          expect(result.pagination).toMatchObject({
            currentPage: 1,
            totalPages: expect.any(Number),
            totalRecords: expect.any(Number),
            hasNextPage: expect.any(Boolean)
          });
        });

        it('should support complex sorting and ordering', async () => {
          const filter: AttendanceFilter = {
            sort: [
              { field: 'date', direction: 'desc' },
              { field: 'studentId', direction: 'asc' }
            ]
          };

          const result = await attendanceService.getAttendanceRecords(filter);

          expect(result.success).toBe(true);
          expect(result.data.length).toBeGreaterThan(1);

          // Verify descending date order
          for (let i = 1; i < result.data.length; i++) {
            expect(result.data[i].date.getTime()).toBeLessThanOrEqual(
              result.data[i - 1].date.getTime()
            );
          }
        });

        it('should optimize queries with proper indexing', async () => {
          const startTime = performance.now();
          
          const filter: AttendanceFilter = {
            studentIds: ['student_001'],
            dateRange: {
              startDate: new Date('2024-01-01'),
              endDate: new Date('2024-01-31')
            }
          };

          const result = await attendanceService.getAttendanceRecords(filter);
          
          const endTime = performance.now();
          const queryTime = endTime - startTime;

          expect(result.success).toBe(true);
          expect(queryTime).toBeLessThan(1000); // Query should complete in less than 1 second
          expect(result.performanceMetrics.indexesUsed).toContain('student_id_date_index');
        });
      });

      describe('when handling offline scenarios', () => {
        it('should serve cached data when offline', async () => {
          // First, ensure data is cached
          const filter: AttendanceFilter = {
            studentIds: ['student_001']
          };
          await attendanceService.getAttendanceRecords(filter);

          // Simulate offline mode
          Object.defineProperty(navigator, 'onLine', { value: false, writable: true });

          const result = await attendanceService.getAttendanceRecords(filter);

          expect(result.success).toBe(true);
          expect(result.data).toBeDefined();
          expect(result.dataSource).toBe('cache');
          expect(result.offlineMode).toBe(true);
        });

        it('should indicate data staleness when offline', async () => {
          // Create old cached data
          const oldFilter: AttendanceFilter = {
            studentIds: ['student_001']
          };
          await attendanceService.getAttendanceRecords(oldFilter);

          // Simulate time passage and offline mode
          jest.advanceTimersByTime(3600000); // 1 hour
          Object.defineProperty(navigator, 'onLine', { value: false, writable: true });

          const result = await attendanceService.getAttendanceRecords(oldFilter);

          expect(result.success).toBe(true);
          expect(result.dataFreshness).toBe('stale');
          expect(result.lastSyncTime).toBeInstanceOf(Date);
          expect(result.warning).toContain('offline data may be outdated');
        });
      });
    });

    describe('Update Operations', () => {
      let existingRecord: AttendanceRecord;

      beforeEach(async () => {
        const createResult = await attendanceService.createAttendanceRecord(
          createMockAttendanceRecord({
            studentId: 'student_update_test',
            status: AttendanceStatus.PRESENT,
            notes: 'Initial notes'
          })
        );
        existingRecord = createResult.data;
      });

      describe('when updating attendance record', () => {
        it('should update record successfully with valid data', async () => {
          const updateData = {
            status: AttendanceStatus.EXCUSED,
            excuseType: ExcuseType.ILLNESS,
            excuseReason: 'Student reported flu symptoms',
            notes: 'Updated notes with excuse information'
          };

          const result = await attendanceService.updateAttendanceRecord(
            existingRecord.id,
            updateData
          );

          expect(result.success).toBe(true);
          expect(result.data).toMatchObject({
            id: existingRecord.id,
            status: AttendanceStatus.EXCUSED,
            excuseType: ExcuseType.ILLNESS,
            notes: 'Updated notes with excuse information'
          });
          expect(result.data.updatedAt).toBeInstanceOf(Date);
          expect(result.data.modifiedBy).toBe(mockAuthUser.userId);
        });

        it('should maintain audit trail for updates', async () => {
          const updateData = { status: AttendanceStatus.ABSENT };

          await attendanceService.updateAttendanceRecord(existingRecord.id, updateData);

          const auditTrail = await attendanceService.getAuditTrail(existingRecord.id);

          expect(auditTrail.success).toBe(true);
          expect(auditTrail.data).toHaveLength(2); // Create + Update
          expect(auditTrail.data[1]).toMatchObject({
            action: 'UPDATE',
            entityId: existingRecord.id,
            oldValues: { status: AttendanceStatus.PRESENT },
            newValues: { status: AttendanceStatus.ABSENT },
            modifiedBy: mockAuthUser.userId,
            timestamp: expect.any(Date)
          });
        });

        it('should validate business rules for status changes', async () => {
          // Try to change from PRESENT to EXCUSED without excuse details
          const invalidUpdate = {
            status: AttendanceStatus.EXCUSED
            // Missing excuseType and excuseReason
          };

          const result = await attendanceService.updateAttendanceRecord(
            existingRecord.id,
            invalidUpdate
          );

          expect(result.success).toBe(false);
          expect(result.validationErrors).toContainEqual(
            expect.objectContaining({
              field: 'excuseType',
              message: expect.stringContaining('required')
            })
          );
        });

        it('should handle concurrent updates with optimistic locking', async () => {
          // Simulate concurrent updates
          const update1 = attendanceService.updateAttendanceRecord(
            existingRecord.id,
            { notes: 'Update from user 1' }
          );

          const update2 = attendanceService.updateAttendanceRecord(
            existingRecord.id,
            { notes: 'Update from user 2' }
          );

          const [result1, result2] = await Promise.all([update1, update2]);

          // One should succeed, one should fail with conflict
          const results = [result1, result2];
          expect(results.filter(r => r.success)).toHaveLength(1);
          expect(results.filter(r => !r.success && r.error?.includes('conflict'))).toHaveLength(1);
        });

        it('should queue updates for sync when offline', async () => {
          Object.defineProperty(navigator, 'onLine', { value: false, writable: true });

          const updateData = { notes: 'Updated while offline' };
          const result = await attendanceService.updateAttendanceRecord(
            existingRecord.id,
            updateData
          );

          expect(result.success).toBe(true);
          expect(result.data.syncStatus).toBe(SyncStatus.PENDING);

          const syncQueue = await attendanceService.getSyncQueue();
          expect(syncQueue).toContainEqual(
            expect.objectContaining({
              operation: SyncOperation.UPDATE,
              entityType: 'attendance_record',
              entityId: existingRecord.id
            })
          );
        });
      });

      describe('when handling partial updates', () => {
        it('should support partial field updates', async () => {
          const partialUpdate = { notes: 'Only updating notes' };

          const result = await attendanceService.updateAttendanceRecord(
            existingRecord.id,
            partialUpdate
          );

          expect(result.success).toBe(true);
          expect(result.data.notes).toBe('Only updating notes');
          expect(result.data.status).toBe(existingRecord.status); // Unchanged
          expect(result.data.studentId).toBe(existingRecord.studentId); // Unchanged
        });

        it('should validate partial updates against business rules', async () => {
          // Try to clear excuse type while status remains EXCUSED
          await attendanceService.updateAttendanceRecord(existingRecord.id, {
            status: AttendanceStatus.EXCUSED,
            excuseType: ExcuseType.ILLNESS
          });

          const invalidPartialUpdate = { excuseType: null };
          const result = await attendanceService.updateAttendanceRecord(
            existingRecord.id,
            invalidPartialUpdate
          );

          expect(result.success).toBe(false);
          expect(result.validationErrors).toContainEqual(
            expect.objectContaining({
              message: expect.stringContaining('excuse type required')
            })
          );
        });
      });
    });

    describe('Delete Operations', () => {
      let testRecord: AttendanceRecord;

      beforeEach(async () => {
        const createResult = await attendanceService.createAttendanceRecord(
          createMockAttendanceRecord({
            studentId: 'student_delete_test',
            status: AttendanceStatus.PRESENT
          })
        );
        testRecord = createResult.data;
      });

      describe('when deleting attendance record', () => {
        it('should soft delete record for compliance', async () => {
          const result = await attendanceService.deleteAttendanceRecord(testRecord.id);

          expect(result.success).toBe(true);
          expect(result.data.deletedAt).toBeInstanceOf(Date);
          expect(result.data.deletedBy).toBe(mockAuthUser.userId);
          expect(result.data.isDeleted).toBe(true);

          // Verify record is not returned in normal queries
          const getResult = await attendanceService.getAttendanceRecord(testRecord.id);
          expect(getResult.success).toBe(false);
          expect(getResult.error).toContain('Record not found');
        });

        it('should maintain audit trail for deletions', async () => {
          await attendanceService.deleteAttendanceRecord(testRecord.id);

          const auditTrail = await attendanceService.getAuditTrail(testRecord.id);

          expect(auditTrail.success).toBe(true);
          expect(auditTrail.data).toContainEqual(
            expect.objectContaining({
              action: 'DELETE',
              entityId: testRecord.id,
              modifiedBy: mockAuthUser.userId,
              timestamp: expect.any(Date)
            })
          );
        });

        it('should validate permissions for deletion', async () => {
          // Mock user without delete permissions
          const limitedUser = {
            ...mockAuthUser,
            permissions: ['attendance:read', 'attendance:write'] // Missing delete permission
          };

          await attendanceService.setUserContext(limitedUser);
          const result = await attendanceService.deleteAttendanceRecord(testRecord.id);

          expect(result.success).toBe(false);
          expect(result.error).toContain('Insufficient permissions');
        });

        it('should handle FERPA compliance for deletion requests', async () => {
          // Create record older than retention period
          const oldRecord = await attendanceService.createAttendanceRecord(
            createMockAttendanceRecord({
              studentId: 'student_old',
              status: AttendanceStatus.PRESENT,
              createdAt: new Date('2015-01-01') // 9 years ago
            })
          );

          const result = await attendanceService.deleteAttendanceRecord(
            oldRecord.data.id,
            { reason: 'Data retention policy', ferpaCompliance: true }
          );

          expect(result.success).toBe(true);
          expect(result.data.deletionReason).toBe('Data retention policy');
          expect(result.data.ferpaCompliant).toBe(true);
        });

        it('should queue deletions for sync when offline', async () => {
          Object.defineProperty(navigator, 'onLine', { value: false, writable: true });

          const result = await attendanceService.deleteAttendanceRecord(testRecord.id);

          expect(result.success).toBe(true);
          expect(result.data.syncStatus).toBe(SyncStatus.PENDING);

          const syncQueue = await attendanceService.getSyncQueue();
          expect(syncQueue).toContainEqual(
            expect.objectContaining({
              operation: SyncOperation.DELETE,
              entityType: 'attendance_record',
              entityId: testRecord.id
            })
          );
        });
      });

      describe('when handling deletion constraints', () => {
        it('should prevent deletion of finalized attendance records', async () => {
          // Mark record as finalized
          await attendanceService.updateAttendanceRecord(testRecord.id, {
            status: AttendanceStatus.PRESENT,
            isFinalized: true,
            finalizedBy: 'principal_user',
            finalizedAt: new Date()
          });

          const result = await attendanceService.deleteAttendanceRecord(testRecord.id);

          expect(result.success).toBe(false);
          expect(result.error).toContain('Cannot delete finalized attendance record');
        });

        it('should require approval for recent deletion requests', async () => {
          // Create very recent record (within 24 hours)
          const recentRecord = await attendanceService.createAttendanceRecord(
            createMockAttendanceRecord({
              studentId: 'student_recent',
              createdAt: new Date()
            })
          );

          const result = await attendanceService.deleteAttendanceRecord(
            recentRecord.data.id
          );

          expect(result.success).toBe(false);
          expect(result.error).toContain('Deletion requires approval');
          expect(result.requiresApproval).toBe(true);
        });
      });
    });
  });

  describe('Attendance Queries', () => {
    beforeEach(async () => {
      // Setup comprehensive test dataset
      const testData = generateAttendanceDataset(200, {
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-03-31'),
        classIds: ['class_5a', 'class_5b', 'class_6a'],
        studentIds: Array.from({ length: 30 }, (_, i) => `student_${String(i + 1).padStart(3, '0')}`),
        statusDistribution: {
          [AttendanceStatus.PRESENT]: 0.85,
          [AttendanceStatus.ABSENT]: 0.10,
          [AttendanceStatus.EXCUSED]: 0.04,
          [AttendanceStatus.LATE]: 0.01
        }
      });

      for (const record of testData) {
        await attendanceService.createAttendanceRecord(record);
      }
    });

    describe('Daily Attendance Queries', () => {
      describe('when querying daily attendance', () => {
        it('should retrieve daily attendance for specific class', async () => {
          const date = new Date('2024-01-15');
          const classId = 'class_5a';

          const result = await attendanceService.getDailyAttendance(classId, date);

          expect(result.success).toBe(true);
          expect(result.data).toMatchObject({
            classId,
            date,
            totalStudents: expect.any(Number),
            presentCount: expect.any(Number),
            absentCount: expect.any(Number),
            excusedCount: expect.any(Number),
            lateCount: expect.any(Number),
            attendanceRate: expect.any(Number)
          });
          expect(result.data.records).toBeInstanceOf(Array);
          expect(result.data.attendanceRate).toBeGreaterThanOrEqual(0);
          expect(result.data.attendanceRate).toBeLessThanOrEqual(100);
        });

        it('should calculate accurate attendance statistics', async () => {
          const date = new Date('2024-01-15');
          const classId = 'class_5a';

          const result = await attendanceService.getDailyAttendance(classId, date);

          expect(result.success).toBe(true);
          
          const { presentCount, absentCount, excusedCount, lateCount, totalStudents } = result.data;
          
          expect(presentCount + absentCount + excusedCount + lateCount).toBe(totalStudents);
          expect(result.data.attendanceRate).toBeCloseTo(
            (presentCount / totalStudents) * 100,
            2
          );
        });

        it('should handle missing attendance data gracefully', async () => {
          const futureDate = new Date('2025-01-01');
          const classId = 'class_5a';

          const result = await attendanceService.getDailyAttendance(classId, futureDate);

          expect(result.success).toBe(true);
          expect(result.data.totalStudents).toBe(0);
          expect(result.data.records).toHaveLength(0);
          expect(result.data.attendanceRate).toBe(0);
          expect(result.warning).toContain('No attendance data found');
        });

        it('should support time zone handling for daily queries', async () => {
          // Test with different time zones
          const date = new Date('2024-01-15T23:30:00Z'); // Late UTC time
          const classId = 'class_5a';

          const resultUTC = await attendanceService.getDailyAttendance(classId, date, {
            timezone: 'UTC'
          });

          const resultEST = await attendanceService.getDailyAttendance(classId, date, {
            timezone: 'America/New_York'
          });

          expect(resultUTC.success).toBe(true);
          expect(resultEST.success).toBe(true);
          
          // Results may differ due to timezone boundaries
          expect(resultUTC.data.date).toEqual(date);
          expect(resultEST.data.date).toBeDefined();
        });
      });

      describe('when querying attendance summaries', () => {
        it('should generate weekly attendance summary', async () => {
          const startDate = new Date('2024-01-15');
          const endDate = new Date('2024-01-21');
          const classId = 'class_5a';

          const result = await attendanceService.getAttendanceSummary({
            classId,
            dateRange: { startDate, endDate },
            groupBy: 'week'
          });

          expect(result.success).toBe(true);
          expect(result.data).toMatchObject({
            period: 'week',
            startDate,
            endDate,
            classId,
            totalDays: 7,
            schoolDays: expect.any(Number),
            averageAttendanceRate: expect.any(Number),
            trendDirection: expect.stringMatching(/up|down|stable/)
          });
          expect(result.data.dailyBreakdown).toBeInstanceOf(Array);
          expect(result.data.dailyBreakdown).toHaveLength(expect.any(Number));
        });

        it('should generate monthly attendance summary with trends', async () => {
          const startDate = new Date('2024-01-01');
          const endDate = new Date('2024-01-31');

          const result = await attendanceService.getAttendanceSummary({
            dateRange: { startDate, endDate },
            groupBy: 'month',
            includeTrends: true
          });

          expect(result.success).toBe(true);
          expect(result.data.trendAnalysis).toMatchObject({
            direction: expect.stringMatching(/improving|declining|stable/),
            percentageChange: expect.any(Number),
            significantChanges: expect.any(Array),
            recommendations: expect.any(Array)
          });
        });

        it('should support student-level summary queries', async () => {
          const studentId = 'student_001';
          const startDate = new Date('2024-01-01');
          const endDate = new Date('2024-01-31');

          const result = await attendanceService.getStudentAttendanceSummary(studentId, {
            dateRange: { startDate, endDate }
          });

          expect(result.success).toBe(true);
          expect(result.data).toMatchObject({
            studentId,
            totalDays: expect.any(Number),
            presentDays: expect.any(Number),
            absentDays: expect.any(Number),
            excusedDays: expect.any(Number),
            lateDays: expect.any(Number),
            attendanceRate: expect.any(Number),
            patterns: expect.any(Object)
          });
          expect(result.data.patterns.chronicAbsence).toBe(
            result.data.absentDays >= (result.data.totalDays * 0.1)
          );
        });
      });
    });

    describe('Advanced Query Features', () => {
      describe('when using complex filters', () => {
        it('should support multi-dimensional filtering', async () => {
          const complexFilter: AttendanceFilter = {
            studentIds: ['student_001', 'student_002', 'student_003'],
            dateRange: {
              startDate: new Date('2024-01-01'),
              endDate: new Date('2024-01-31')
            },
            status: [AttendanceStatus.ABSENT, AttendanceStatus.EXCUSED],
            classIds: ['class_5a', 'class_5b'],
            excuseTypes: [ExcuseType.ILLNESS, ExcuseType.MEDICAL],
            includeDeleted: false,
            customFilters: {
              hasNotes: true,
              isFinalized: false
            }
          };

          const result = await attendanceService.getAttendanceRecords(complexFilter);

          expect(result.success).toBe(true);
          expect(result.data.every(record => {
            return complexFilter.studentIds.includes(record.studentId) &&
                   complexFilter.status.includes(record.status) &&
                   complexFilter.classIds.includes(record.classId) &&
                   record.notes && record.notes.length > 0 &&
                   !record.isFinalized;
          })).toBe(true);
        });

        it('should optimize complex queries with proper indexing', async () => {
          const startTime = performance.now();

          const complexFilter: AttendanceFilter = {
            dateRange: {
              startDate: new Date('2024-01-01'),
              endDate: new Date('2024-03-31')
            },
            status: [AttendanceStatus.ABSENT],
            sort: [{ field: 'date', direction: 'desc' }],
            pagination: { page: 1, limit: 50 }
          };

          const result = await attendanceService.getAttendanceRecords(complexFilter);
          const queryTime = performance.now() - startTime;

          expect(result.success).toBe(true);
          expect(queryTime).toBeLessThan(500); // Should complete in under 500ms
          expect(result.performanceMetrics.queryOptimized).toBe(true);
          expect(result.performanceMetrics.indexesUsed).toContain('status_date_index');
        });

        it('should handle dynamic query building', async () => {
          const dynamicConditions = [
            { field: 'studentId', operator: 'in', value: ['student_001', 'student_002'] },
            { field: 'date', operator: 'gte', value: new Date('2024-01-15') },
            { field: 'status', operator: 'ne', value: AttendanceStatus.PRESENT }
          ];

          const result = await attendanceService.queryAttendanceRecords(dynamicConditions);

          expect(result.success).toBe(true);
          expect(result.data.every(record => {
            return ['student_001', 'student_002'].includes(record.studentId) &&
                   record.date >= new Date('2024-01-15') &&
                   record.status !== AttendanceStatus.PRESENT;
          })).toBe(true);
        });
      });

      describe('when using aggregation queries', () => {
        it('should calculate attendance statistics by various dimensions', async () => {
          const result = await attendanceService.getAttendanceStatistics({
            groupBy: ['classId', 'status'],
            dateRange: {
              startDate: new Date('2024-01-01'),
              endDate: new Date('2024-01-31')
            },
            includePercentages: true
          });

          expect(result.success).toBe(true);
          expect(result.data.groups).toBeInstanceOf(Array);
          expect(result.data.groups[0]).toMatchObject({
            classId: expect.any(String),
            status: expect.any(String),
            count: expect.any(Number),
            percentage: expect.any(Number)
          });
          expect(result.data.totalRecords).toBe(
            result.data.groups.reduce((sum, group) => sum + group.count, 0)
          );
        });

        it('should support time-based aggregations', async () => {
          const result = await attendanceService.getAttendanceStatistics({
            groupBy: ['month', 'week'],
            dateRange: {
              startDate: new Date('2024-01-01'),
              endDate: new Date('2024-03-31')
            },
            aggregations: ['count', 'avg', 'attendanceRate']
          });

          expect(result.success).toBe(true);
          expect(result.data.timeSeries).toBeInstanceOf(Array);
          expect(result.data.timeSeries[0]).toMatchObject({
            period: expect.any(String),
            startDate: expect.any(Date),
            endDate: expect.any(Date),
            metrics: expect.objectContaining({
              totalCount: expect.any(Number),
              averageAttendanceRate: expect.any(Number),
              presentCount: expect.any(Number),
              absentCount: expect.any(Number)
            })
          });
        });

        it('should calculate chronic absence indicators', async () => {
          const result = await attendanceService.getChronicAbsenceAnalysis({
            dateRange: {
              startDate: new Date('2024-01-01'),
              endDate: new Date('2024-03-31')
            },
            threshold: 0.1, // 10% absence rate
            includeRiskFactors: true
          });

          expect(result.success).toBe(true);
          expect(result.data).toMatchObject({
            totalStudents: expect.any(Number),
            chronicallyAbsentStudents: expect.any(Number),
            chronicAbsenceRate: expect.any(Number),
            riskFactors: expect.any(Array)
          });
          expect(result.data.students).toBeInstanceOf(Array);
          expect(result.data.students.every(student => 
            student.absenceRate >= 0.1
          )).toBe(true);
        });
      });
    });

    describe('Query Performance and Caching', () => {
      describe('when handling large datasets', () => {
        it('should implement efficient cursor-based pagination', async () => {
          const firstPage = await attendanceService.getAttendanceRecords({
            pagination: { limit: 25, cursor: null }
          });

          expect(firstPage.success).toBe(true);
          expect(firstPage.data).toHaveLength(25);
          expect(firstPage.pagination.nextCursor).toBeDefined();

          const secondPage = await attendanceService.getAttendanceRecords({
            pagination: { limit: 25, cursor: firstPage.pagination.nextCursor }
          });

          expect(secondPage.success).toBe(true);
          expect(secondPage.data).toHaveLength(25);
          expect(secondPage.data[0].id).not.toBe(firstPage.data[0].id);
        });

        it('should cache frequently accessed queries', async () => {
          const filter: AttendanceFilter = {
            classIds: ['class_5a'],
            dateRange: {
              startDate: new Date('2024-01-15'),
              endDate: new Date('2024-01-15')
            }
          };

          // First query
          const firstResult = await attendanceService.getAttendanceRecords(filter);
          expect(firstResult.dataSource).toBe('database');

          // Second identical query should use cache
          const secondResult = await attendanceService.getAttendanceRecords(filter);
          expect(secondResult.dataSource).toBe('cache');
          expect(secondResult.data).toEqual(firstResult.data);
        });

        it('should invalidate cache when data changes', async () => {
          const filter: AttendanceFilter = {
            studentIds: ['student_001'],
            dateRange: {
              startDate: new Date('2024-01-15'),
              endDate: new Date('2024-01-15')
            }
          };

          // Cache initial query
          await attendanceService.getAttendanceRecords(filter);

          // Modify data
          await attendanceService.createAttendanceRecord(
            createMockAttendanceRecord({
              studentId: 'student_001',
              date: new Date('2024-01-15'),
              status: AttendanceStatus.LATE
            })
          );

          // Query should return fresh data, not cached
          const result = await attendanceService.getAttendanceRecords(filter);
          expect(result.dataSource).toBe('database');
        });
      });

      describe('when optimizing query performance', () => {
        it('should use appropriate indexes for common query patterns', async () => {
          const commonQueries = [
            { studentIds: ['student_001'] },
            { dateRange: { startDate: new Date('2024-01-15'), endDate: new Date('2024-01-15') } },
            { status: [AttendanceStatus.ABSENT] },
            { classIds: ['class_5a'] }
          ];

          for (const filter of commonQueries) {
            const result = await attendanceService.getAttendanceRecords(filter);
            expect(result.success).toBe(true);
            expect(result.performanceMetrics.indexesUsed).toHaveLength(
              expect.any(Number)
            );
          }
        });

        it('should provide query execution statistics', async () => {
          const filter: AttendanceFilter = {
            dateRange: {
              startDate: new Date('2024-01-01'),
              endDate: new Date('2024-03-31')
            },
            includePerformanceMetrics: true
          };

          const result = await attendanceService.getAttendanceRecords(filter);

          expect(result.success).toBe(true);
          expect(result.performanceMetrics).toMatchObject({
            executionTime: expect.any(Number),
            recordsScanned: expect.any(Number),
            recordsReturned: expect.any(Number),
            indexesUsed: expect.any(Array),
            cacheHit: expect.any(Boolean),
            queryOptimized: expect.any(Boolean)
          });
        });
      });
    });
  });

  describe('Attendance Sessions', () => {
    let testClass: string;
    let testDate: Date;

    beforeEach(async () => {
      testClass = 'class_session_test';
      testDate = new Date('2024-01-15');
    });

    describe('Session Management', () => {
      describe('when creating attendance session', () => {
        it('should create new attendance session successfully', async () => {
          const sessionData = createMockAttendanceSession({
            classId: testClass,
            date: testDate,
            teacherId: mockAuthUser.userId,
            academicPeriod: 'morning',
            expectedStudents: ['student_001', 'student_002', 'student_003']
          });

          const result = await attendanceService.createAttendanceSession(sessionData);

          expect(result.success).toBe(true);
          expect(result.data).toMatchObject({
            classId: testClass,
            date: testDate,
            teacherId: mockAuthUser.userId,
            status: 'active',
            expectedStudentCount: 3
          });
          expect(result.data.sessionId).toBeDefined();
          expect(result.data.startTime).toBeInstanceOf(Date);
          expect(result.data.createdAt).toBeInstanceOf(Date);
        });

        it('should validate session prerequisites', async () => {
          // Attempt to create session for class not assigned to teacher
          const unauthorizedSession = createMockAttendanceSession({
            classId: 'unauthorized_class',
            teacherId: 'other_teacher_id'
          });

          const result = await attendanceService.createAttendanceSession(unauthorizedSession);

          expect(result.success).toBe(false);
          expect(result.error).toContain('Not authorized to create session');
          expect(result.error).toContain('class assignment');
        });

        it('should prevent duplicate sessions for same class and date', async () => {
          const sessionData = createMockAttendanceSession({
            classId: testClass,
            date: testDate,
            teacherId: mockAuthUser.userId
          });

          // Create first session
          const firstResult = await attendanceService.createAttendanceSession(sessionData);
          expect(firstResult.success).toBe(true);

          // Attempt duplicate
          const duplicateResult = await attendanceService.createAttendanceSession(sessionData);

          expect(duplicateResult.success).toBe(false);
          expect(duplicateResult.error).toContain('Session already exists');
          expect(duplicateResult.conflictData).toMatchObject({
            existingSessionId: firstResult.data.sessionId,
            conflictType: 'duplicate_session'
          });
        });

        it('should handle session creation with student roster', async () => {
          const sessionData = createMockAttendanceSession({
            classId: testClass,
            date: testDate,
            teacherId: mockAuthUser.userId,
            expectedStudents: ['student_001', 'student_002', 'student_003'],
            autoCreateAttendanceRecords: true
          });

          const result = await attendanceService.createAttendanceSession(sessionData);

          expect(result.success).toBe(true);
          expect(result.data.attendanceRecords).toHaveLength(3);
          expect(result.data.attendanceRecords.every(record => 
            record.status === AttendanceStatus.NOT_MARKED &&
            record.sessionId === result.data.sessionId
          )).toBe(true);
        });
      });

      describe('when managing active sessions', () => {
        let activeSession: AttendanceSession;

        beforeEach(async () => {
          const sessionResult = await attendanceService.createAttendanceSession(
            createMockAttendanceSession({
              classId: testClass,
              date: testDate,
              teacherId: mockAuthUser.userId,
              expectedStudents: ['student_001', 'student_002']
            })
          );
          activeSession = sessionResult.data;
        });

        it('should retrieve active session details', async () => {
          const result = await attendanceService.getAttendanceSession(activeSession.sessionId);

          expect(result.success).toBe(true);
          expect(result.data).toMatchObject({
            sessionId: activeSession.sessionId,
            classId: testClass,
            status: 'active',
            teacherId: mockAuthUser.userId
          });
          expect(result.data.duration).toBeGreaterThan(0);
        });

        it('should update session status and metadata', async () => {
          const updateData = {
            status: 'completed',
            endTime: new Date(),
            notes: 'Session completed successfully',
            attendanceSubmittedBy: mockAuthUser.userId
          };

          const result = await attendanceService.updateAttendanceSession(
            activeSession.sessionId,
            updateData
          );

          expect(result.success).toBe(true);
          expect(result.data).toMatchObject({
            sessionId: activeSession.sessionId,
            status: 'completed',
            notes: 'Session completed successfully',
            endTime: expect.any(Date)
          });
          expect(result.data.duration).toBeGreaterThan(0);
        });

        it('should track session attendance progress', async () => {
          // Add some attendance records
          await attendanceService.createAttendanceRecord({
            sessionId: activeSession.sessionId,
            studentId: 'student_001',
            status: AttendanceStatus.PRESENT,
            date: testDate
          });

          const progress = await attendanceService.getSessionProgress(activeSession.sessionId);

          expect(progress.success).toBe(true);
          expect(progress.data).toMatchObject({
            sessionId: activeSession.sessionId,
            totalExpected: 2,
            markedCount: 1,
            unmarkedCount: 1,
            completionPercentage: 50,
            lastUpdated: expect.any(Date)
          });
          expect(progress.data.unmarkedStudents).toContain('student_002');
        });

        it('should validate session state transitions', async () => {
          // Complete the session
          await attendanceService.updateAttendanceSession(activeSession.sessionId, {
            status: 'completed',
            endTime: new Date()
          });

          // Attempt invalid transition back to active
          const invalidUpdate = await attendanceService.updateAttendanceSession(
            activeSession.sessionId,
            { status: 'active' }
          );

          expect(invalidUpdate.success).toBe(false);
          expect(invalidUpdate.error).toContain('Invalid session status transition');
          expect(invalidUpdate.error).toContain('completed to active');
        });
      });

      describe('when handling session conflicts', () => {
        it('should detect overlapping sessions for same teacher', async () => {
          const session1 = createMockAttendanceSession({
            classId: 'class_1',
            date: testDate,
            teacherId: mockAuthUser.userId,
            startTime: new Date('2024-01-15T09:00:00Z'),
            expectedDuration: 3600000 // 1 hour
          });

          const session2 = createMockAttendanceSession({
            classId: 'class_2',
            date: testDate,
            teacherId: mockAuthUser.userId,
            startTime: new Date('2024-01-15T09:30:00Z'), // Overlaps with session1
            expectedDuration: 3600000
          });

          await attendanceService.createAttendanceSession(session1);
          const conflictResult = await attendanceService.createAttendanceSession(session2);

          expect(conflictResult.success).toBe(false);
          expect(conflictResult.error).toContain('Teacher schedule conflict');
          expect(conflictResult.conflictData).toMatchObject({
            conflictType: 'teacher_overlap',
            existingSessions: expect.any(Array)
          });
        });

        it('should detect room/resource conflicts', async () => {
          const session1 = createMockAttendanceSession({
            classId: testClass,
            date: testDate,
            room: 'Room-101',
            resources: ['projector', 'whiteboard']
          });

          const session2 = createMockAttendanceSession({
            classId: 'other_class',
            date: testDate,
            room: 'Room-101', // Same room
            startTime: session1.startTime
          });

          await attendanceService.createAttendanceSession(session1);
          const conflictResult = await attendanceService.createAttendanceSession(session2);

          expect(conflictResult.success).toBe(false);
          expect(conflictResult.error).toContain('Room conflict');
          expect(conflictResult.conflictData.resourceConflicts).toContain('Room-101');
        });
      });
    });

    describe('Bulk Attendance Operations', () => {
      let testSession: AttendanceSession;
      let studentIds: string[];

      beforeEach(async () => {
        studentIds = ['student_001', 'student_002', 'student_003', 'student_004', 'student_005'];
        
        const sessionResult = await attendanceService.createAttendanceSession(
          createMockAttendanceSession({
            classId: testClass,
            date: testDate,
            teacherId: mockAuthUser.userId,
            expectedStudents: studentIds
          })
        );
        testSession = sessionResult.data;
      });

      describe('when performing bulk attendance marking', () => {
        it('should mark attendance for multiple students simultaneously', async () => {
          const bulkAttendance = [
            { studentId: 'student_001', status: AttendanceStatus.PRESENT },
            { studentId: 'student_002', status: AttendanceStatus.PRESENT },
            { studentId: 'student_003', status: AttendanceStatus.ABSENT, notes: 'No call from parent' },
            { studentId: 'student_004', status: AttendanceStatus.EXCUSED, excuseType: ExcuseType.ILLNESS },
            { studentId: 'student_005', status: AttendanceStatus.LATE, notes: 'Arrived 15 minutes late' }
          ];

          const result = await attendanceService.bulkMarkAttendance(
            testSession.sessionId,
            bulkAttendance
          );

          expect(result.success).toBe(true);
          expect(result.data.totalProcessed).toBe(5);
          expect(result.data.successCount).toBe(5);
          expect(result.data.failureCount).toBe(0);
          expect(result.data.records).toHaveLength(5);

          // Verify individual records
          for (const expectedRecord of bulkAttendance) {
            const actualRecord = result.data.records.find(r => r.studentId === expectedRecord.studentId);
            expect(actualRecord).toMatchObject({
              studentId: expectedRecord.studentId,
              status: expectedRecord.status,
              sessionId: testSession.sessionId
            });
          }
        });

        it('should handle partial failures in bulk operations', async () => {
          const bulkAttendance = [
            { studentId: 'student_001', status: AttendanceStatus.PRESENT },
            { studentId: 'invalid_student', status: AttendanceStatus.PRESENT }, // Invalid student
            { studentId: 'student_003', status: AttendanceStatus.EXCUSED }, // Missing excuse details
            { studentId: 'student_004', status: AttendanceStatus.PRESENT }
          ];

          const result = await attendanceService.bulkMarkAttendance(
            testSession.sessionId,
            bulkAttendance
          );

          expect(result.success).toBe(true); // Partial success
          expect(result.data.totalProcessed).toBe(4);
          expect(result.data.successCount).toBe(2);
          expect(result.data.failureCount).toBe(2);
          expect(result.data.failures).toHaveLength(2);
          expect(result.data.failures[0]).toMatchObject({
            studentId: 'invalid_student',
            error: expect.stringContaining('Student not found')
          });
          expect(result.data.failures[1]).toMatchObject({
            studentId: 'student_003',
            error: expect.stringContaining('Excuse details required')
          });
        });

        it('should apply consistent timestamps for bulk operations', async () => {
          const bulkAttendance = studentIds.map(id => ({
            studentId: id,
            status: AttendanceStatus.PRESENT
          }));

          const result = await attendanceService.bulkMarkAttendance(
            testSession.sessionId,
            bulkAttendance
          );

          expect(result.success).toBe(true);
          
          const timestamps = result.data.records.map(r => r.createdAt.getTime());
          const maxTimeDiff = Math.max(...timestamps) - Math.min(...timestamps);
          
          expect(maxTimeDiff).toBeLessThan(1000); // All within 1 second
        });

        it('should maintain transactional integrity for bulk operations', async () => {
          const bulkAttendance = [
            { studentId: 'student_001', status: AttendanceStatus.PRESENT },
            { studentId: 'student_002', status: 'invalid_status' as any }, // Invalid status
            { studentId: 'student_003', status: AttendanceStatus.PRESENT }
          ];

          const result = await attendanceService.bulkMarkAttendance(
            testSession.sessionId,
            bulkAttendance,
            { transactional: true }
          );

          expect(result.success).toBe(false);
          expect(result.error).toContain('Transaction rolled back');
          
          // Verify no records were created
          const sessionProgress = await attendanceService.getSessionProgress(testSession.sessionId);
          expect(sessionProgress.data.markedCount).toBe(0);
        });
      });

      describe('when updating attendance in bulk', () => {
        beforeEach(async () => {
          // Create initial attendance records
          const initialAttendance = studentIds.map(id => ({
            studentId: id,
            status: AttendanceStatus.PRESENT
          }));
          
          await attendanceService.bulkMarkAttendance(testSession.sessionId, initialAttendance);
        });

        it('should update multiple attendance records simultaneously', async () => {
          const updates = [
            { studentId: 'student_001', status: AttendanceStatus.LATE, notes: 'Arrived late' },
            { studentId: 'student_002', status: AttendanceStatus.EXCUSED, excuseType: ExcuseType.FAMILY_EMERGENCY },
            { studentId: 'student_003', notes: 'Left early for appointment' }
          ];

          const result = await attendanceService.bulkUpdateAttendance(
            testSession.sessionId,
            updates
          );

          expect(result.success).toBe(true);
          expect(result.data.totalProcessed).toBe(3);
          expect(result.data.successCount).toBe(3);
          
          // Verify updates were applied
          const sessionData = await attendanceService.getAttendanceSession(testSession.sessionId);
          const updatedRecords = sessionData.data.attendanceRecords;
          
          expect(updatedRecords.find(r => r.studentId === 'student_001').status).toBe(AttendanceStatus.LATE);
          expect(updatedRecords.find(r => r.studentId === 'student_002').excuseType).toBe(ExcuseType.FAMILY_EMERGENCY);
          expect(updatedRecords.find(r => r.studentId === 'student_003').notes).toBe('Left early for appointment');
        });

        it('should maintain audit trail for bulk updates', async () => {
          const updates = [
            { studentId: 'student_001', status: AttendanceStatus.ABSENT, notes: 'Status changed to absent' }
          ];

          await attendanceService.bulkUpdateAttendance(testSession.sessionId, updates);

          const auditTrail = await attendanceService.getSessionAuditTrail(testSession.sessionId);

          expect(auditTrail.success).toBe(true);
          expect(auditTrail.data.changes).toContainEqual(
            expect.objectContaining({
              action: 'BULK_UPDATE',
              entityType: 'attendance_record',
              changes: expect.arrayContaining([
                expect.objectContaining({
                  studentId: 'student_001',
                  oldStatus: AttendanceStatus.PRESENT,
                  newStatus: AttendanceStatus.ABSENT
                })
              ]),
              modifiedBy: mockAuthUser.userId
            })
          );
        });
      });
    });

    describe('Session Analytics and Reporting', () => {
      beforeEach(async () => {
        // Create multiple sessions with varied attendance patterns
        const sessions = [
          {
            classId: 'class_analytics_1',
            date: new Date('2024-01-15'),
            attendancePattern: { present: 20, absent: 3, excused: 2, late: 1 }
          },
          {
            classId: 'class_analytics_2', 
            date: new Date('2024-01-15'),
            attendancePattern: { present: 18, absent: 5, excused: 2, late: 1 }
          },
          {
            classId: 'class_analytics_1',
            date: new Date('2024-01-16'),
            attendancePattern: { present: 21, absent: 2, excused: 2, late: 1 }
          }
        ];

        for (const sessionData of sessions) {
          const session = await attendanceService.createAttendanceSession(
            createMockAttendanceSession({
              classId: sessionData.classId,
              date: sessionData.date,
              teacherId: mockAuthUser.userId
            })
          );

          // Create attendance records based on pattern
          let studentIndex = 1;
          for (const [status, count] of Object.entries(sessionData.attendancePattern)) {
            for (let i = 0; i < count; i++) {
              await attendanceService.createAttendanceRecord({
                sessionId: session.data.sessionId,
                studentId: `student_${String(studentIndex++).padStart(3, '0')}`,
                status: status as AttendanceStatus,
                date: sessionData.date
              });
            }
          }
        }
      });

      describe('when generating session analytics', () => {
        it('should calculate session-level statistics', async () => {
          const sessions = await attendanceService.getAttendanceSessions({
            classIds: ['class_analytics_1'],
            dateRange: {
              startDate: new Date('2024-01-15'),
              endDate: new Date('2024-01-16')
            }
          });

          const sessionId = sessions.data[0].sessionId;
          const analytics = await attendanceService.getSessionAnalytics(sessionId);

          expect(analytics.success).toBe(true);
          expect(analytics.data).toMatchObject({
            sessionId,
            totalStudents: expect.any(Number),
            attendanceBreakdown: {
              present: expect.any(Number),
              absent: expect.any(Number),
              excused: expect.any(Number),
              late: expect.any(Number)
            },
            attendanceRate: expect.any(Number),
            tardyRate: expect.any(Number),
            excusedRate: expect.any(Number)
          });
          expect(analytics.data.attendanceRate).toBeGreaterThanOrEqual(0);
          expect(analytics.data.attendanceRate).toBeLessThanOrEqual(100);
        });

        it('should compare session performance across time periods', async () => {
          const comparison = await attendanceService.compareSessionPerformance({
            classId: 'class_analytics_1',
            currentPeriod: {
              startDate: new Date('2024-01-16'),
              endDate: new Date('2024-01-16')
            },
            comparePeriod: {
              startDate: new Date('2024-01-15'),
              endDate: new Date('2024-01-15')
            }
          });

          expect(comparison.success).toBe(true);
          expect(comparison.data).toMatchObject({
            current: expect.objectContaining({
              averageAttendanceRate: expect.any(Number),
              totalSessions: 1
            }),
            previous: expect.objectContaining({
              averageAttendanceRate: expect.any(Number),
              totalSessions: 1
            }),
            change: expect.objectContaining({
              attendanceRateDelta: expect.any(Number),
              direction: expect.stringMatching(/improved|declined|stable/),
              significance: expect.stringMatching(/significant|minor|none/)
            })
          });
        });

        it('should identify attendance patterns and trends', async () => {
          const patterns = await attendanceService.analyzeAttendancePatterns({
            classIds: ['class_analytics_1', 'class_analytics_2'],
            dateRange: {
              startDate: new Date('2024-01-15'),
              endDate: new Date('2024-01-16')
            },
            analysisTypes: ['chronic_absence', 'tardiness_patterns', 'seasonal_trends']
          });

          expect(patterns.success).toBe(true);
          expect(patterns.data).toMatchObject({
            chronicAbsence: expect.objectContaining({
              studentsAtRisk: expect.any(Array),
              riskThreshold: expect.any(Number),
              interventionRecommended: expect.any(Boolean)
            }),
            tardinessPatterns: expect.objectContaining({
              frequentLateStudents: expect.any(Array),
              commonLatenessTimes: expect.any(Array),
              correlationFactors: expect.any(Array)
            }),
            seasonalTrends: expect.objectContaining({
              trendDirection: expect.stringMatching(/increasing|decreasing|stable/),
              seasonalFactors: expect.any(Array)
            })
          });
        });
      });
    });
  });

  // Continue with remaining test suites...
  // Due to length constraints, I'll provide the structure for the remaining sections

  describe('Bulk Operations', () => {
    // Test bulk import/export operations
    // Test bulk attendance updates
    // Test bulk validation and error handling
    // Test performance for large datasets
  });

  describe('Analytics and Reporting', () => {
    // Test attendance analytics calculation
    // Test report generation
    // Test data visualization support
    // Test performance metrics
  });

  describe('Offline Operations and Synchronization', () => {
    // Test offline data storage
    // Test background sync processes
    // Test conflict resolution
    // Test data integrity during sync
  });

  describe('Data Export and Reporting', () => {
    // Test PDF report generation
    // Test CSV data export
    // Test custom report formats
    // Test large dataset exports
  });

  describe('Performance and Optimization', () => {
    // Test query performance
    // Test memory usage
    // Test cache optimization
    // Test concurrent operations
  });

  describe('Educational Compliance', () => {
    // Test FERPA compliance
    // Test COPPA compliance  
    // Test audit logging
    // Test data privacy controls
  });

  describe('Error Handling and Edge Cases', () => {
    // Test network failures
    // Test database errors
    // Test invalid data handling
    // Test concurrent access conflicts
  });
});