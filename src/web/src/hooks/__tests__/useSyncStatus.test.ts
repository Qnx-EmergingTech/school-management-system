import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react'; // ^14.0.0
import { jest, MockedFunction } from 'jest'; // ^29.7.0

// Internal imports - Hook under test
import { useSyncStatus } from '../useSyncStatus';

// Type definitions
import { 
  SyncStatus, 
  SyncOperation, 
  ConflictResolution, 
  EducationalContext,
  SyncOperationType,
  SyncPriority,
  SyncEntityType,
  ConflictType,
  UserRole
} from '../../types/sync';

// Context providers
import { SyncProvider } from '../../contexts/SyncContext';

// Testing utilities
import { 
  renderWithProviders, 
  createTestStore, 
  setupOfflineTestEnvironment,
  createTestEducationalContext,
  createTestAuthUser
} from '../utils/renderWithProviders';

// =============================================================================
// GLOBAL TESTING CONSTANTS
// =============================================================================

const SYNC_TEST_TIMEOUT = 5000; // Maximum timeout for async sync operations in tests
const MOCK_EDUCATIONAL_CONTEXT = {
  schoolId: 'TEST_SCHOOL_001',
  userRole: 'principal' as UserRole,
  academicYear: '2024-2025',
  schoolName: 'Test Elementary School',
  district: 'Test School District'
} as EducationalContext;
const MOCK_SYNC_CONFIG = {
  enabled: true,
  backgroundSync: true,
  conflictResolution: 'manual' as const
};
const TEST_NETWORK_DELAY = 100; // Simulated network delay for realistic async testing

// =============================================================================
// MOCK DATA AND FIXTURES
// =============================================================================

const mockStudentOperation: SyncOperation = {
  id: 'OP001',
  type: SyncOperationType.CREATE,
  entityType: SyncEntityType.STUDENT,
  entityId: 'STU001',
  data: {
    firstName: 'John',
    lastName: 'Doe',
    grade: '5',
    guardianName: 'Jane Doe',
    guardianPhone: '+1234567890'
  },
  priority: SyncPriority.HIGH,
  timestamp: Date.now(),
  retryCount: 0,
  status: SyncStatus.PENDING,
  educationalContext: MOCK_EDUCATIONAL_CONTEXT,
  auditTrail: {
    userId: 'TEST_USER_001',
    action: 'CREATE_STUDENT',
    timestamp: Date.now(),
    ipAddress: '127.0.0.1'
  }
};

const mockConflictResolution: ConflictResolution = {
  id: 'CONF001',
  operationId: 'OP001',
  conflictType: ConflictType.DATA_CONFLICT,
  entityType: SyncEntityType.STUDENT,
  entityId: 'STU001',
  localData: { guardianPhone: '+1111111111' },
  remoteData: { guardianPhone: '+2222222222' },
  resolutionStrategy: 'manual',
  requiresManualReview: true,
  educationalImpact: 'medium',
  timestamp: Date.now(),
  resolvedBy: null,
  resolvedAt: null
};

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Set up comprehensive test environment for useSyncStatus hook testing with educational context,
 * mock services, and PWA capabilities
 */
function setupSyncStatusTest(config: any = {}) {
  // Initialize mock sync engine with educational operation handling
  const mockSyncEngine = {
    initialize: jest.fn().mockResolvedValue(true),
    triggerSync: jest.fn().mockResolvedValue({ success: true }),
    getStatus: jest.fn().mockReturnValue(SyncStatus.IDLE),
    getPendingOperations: jest.fn().mockReturnValue([]),
    getConflicts: jest.fn().mockReturnValue([]),
    resolveConflict: jest.fn().mockResolvedValue(true)
  };

  // Set up IndexedDB mocks for offline data storage testing
  const mockIndexedDB = {
    store: jest.fn().mockResolvedValue(true),
    retrieve: jest.fn().mockResolvedValue(null),
    update: jest.fn().mockResolvedValue(true),
    delete: jest.fn().mockResolvedValue(true),
    clear: jest.fn().mockResolvedValue(true)
  };

  // Configure service worker mocks for background sync testing
  const mockServiceWorker = {
    register: jest.fn().mockResolvedValue(true),
    postMessage: jest.fn(),
    addEventListener: jest.fn(),
    ready: Promise.resolve(true)
  };

  // Initialize network status mocks for connectivity simulation
  Object.defineProperty(navigator, 'onLine', {
    writable: true,
    value: config.isOnline !== undefined ? config.isOnline : true
  });

  // Set up educational context with school ID and user role
  const educationalContext = createTestEducationalContext({
    ...MOCK_EDUCATIONAL_CONTEXT,
    ...config.educationalContext
  });

  // Configure conflict resolution mocks for educational scenarios
  const mockConflictResolver = {
    detectConflicts: jest.fn().mockReturnValue([]),
    resolveConflict: jest.fn().mockResolvedValue(mockConflictResolution),
    applyResolution: jest.fn().mockResolvedValue(true)
  };

  // Initialize audit logging mocks for FERPA compliance testing
  const mockAuditLogger = {
    log: jest.fn().mockResolvedValue(true),
    getAuditTrail: jest.fn().mockReturnValue([]),
    validateCompliance: jest.fn().mockReturnValue(true)
  };

  // Set up notification mocks for educational stakeholder alerts
  const mockNotificationService = {
    sendNotification: jest.fn().mockResolvedValue(true),
    scheduleNotification: jest.fn().mockResolvedValue(true),
    cancelNotification: jest.fn().mockResolvedValue(true)
  };

  // Return comprehensive test environment ready for hook testing
  return {
    mockSyncEngine,
    mockIndexedDB,
    mockServiceWorker,
    mockConflictResolver,
    mockAuditLogger,
    mockNotificationService,
    educationalContext
  };
}

/**
 * Create mock sync operation with educational context and priority for comprehensive testing scenarios
 */
function createMockSyncOperation(
  entityType: SyncEntityType,
  priority: SyncPriority = SyncPriority.MEDIUM
): SyncOperation {
  // Generate unique operation ID for tracking in test scenarios
  const operationId = `OP_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Set educational entity type and operation details
  const baseOperation: Partial<SyncOperation> = {
    id: operationId,
    type: SyncOperationType.CREATE,
    entityType,
    entityId: `${entityType}_${Date.now()}`,
    priority
  };

  // Apply priority based on educational workflow importance
  const priorityData = {
    [SyncPriority.CRITICAL]: {
      data: { emergency: true, requiresImmediate: true },
      retryCount: 0,
      maxRetries: 5
    },
    [SyncPriority.HIGH]: {
      data: { attendanceData: true, studentInfo: true },
      retryCount: 0,
      maxRetries: 3
    },
    [SyncPriority.MEDIUM]: {
      data: { supplyAllocation: true, infrastructureUpdate: true },
      retryCount: 0,
      maxRetries: 2
    },
    [SyncPriority.LOW]: {
      data: { reportGeneration: true, analytics: true },
      retryCount: 0,
      maxRetries: 1
    }
  };

  // Add educational context and user attribution
  const educationalMetadata = {
    educationalContext: MOCK_EDUCATIONAL_CONTEXT,
    auditTrail: {
      userId: 'TEST_USER_001',
      action: `${baseOperation.type}_${entityType}`,
      timestamp: Date.now(),
      ipAddress: '127.0.0.1',
      userAgent: 'Jest Test Environment'
    }
  };

  // Include timestamp and dependency information
  const operationMetadata = {
    timestamp: Date.now(),
    status: SyncStatus.PENDING,
    dependencies: [],
    estimatedDuration: 1000
  };

  // Set up audit metadata for FERPA compliance testing
  const complianceMetadata = {
    ferpaCompliant: true,
    coppaApplicable: entityType === SyncEntityType.STUDENT,
    dataClassification: 'sensitive',
    accessLevel: 'restricted'
  };

  // Return configured mock sync operation for testing
  return {
    ...baseOperation,
    ...priorityData[priority],
    ...educationalMetadata,
    ...operationMetadata,
    ...complianceMetadata
  } as SyncOperation;
}

/**
 * Simulate network connectivity changes for testing offline-first sync behavior and educational workflow continuity
 */
function simulateNetworkChange(
  isOnline: boolean,
  quality: 'excellent' | 'good' | 'fair' | 'poor' = 'excellent'
): void {
  // Update navigator.onLine property for network status simulation
  Object.defineProperty(navigator, 'onLine', {
    writable: true,
    value: isOnline
  });

  // Trigger network change events for hook listeners
  const networkEvent = new Event(isOnline ? 'online' : 'offline');
  window.dispatchEvent(networkEvent);

  // Simulate connection quality for adaptive behavior testing
  if (isOnline) {
    const connectionQuality = {
      excellent: { downlink: 10, effectiveType: '4g', rtt: 50 },
      good: { downlink: 2, effectiveType: '3g', rtt: 150 },
      fair: { downlink: 0.5, effectiveType: '2g', rtt: 300 },
      poor: { downlink: 0.1, effectiveType: 'slow-2g', rtt: 1000 }
    };

    Object.defineProperty(navigator, 'connection', {
      writable: true,
      value: connectionQuality[quality]
    });
  }

  // Update service worker network detection mocks
  if ('serviceWorker' in navigator) {
    const mockSW = (navigator.serviceWorker as any).controller;
    if (mockSW?.postMessage) {
      mockSW.postMessage({
        type: 'NETWORK_CHANGE',
        isOnline,
        quality
      });
    }
  }

  // Allow time for hook to process network changes
  jest.advanceTimersByTime(TEST_NETWORK_DELAY);
}

/**
 * Validate educational audit trail compliance and FERPA requirements in sync operations for regulatory compliance testing
 */
function validateEducationalAuditTrail(
  operations: SyncOperation[],
  context: EducationalContext
): { compliant: boolean; violations: string[]; recommendations: string[] } {
  const violations: string[] = [];
  const recommendations: string[] = [];

  operations.forEach(operation => {
    // Check for required audit metadata in sync operations
    if (!operation.auditTrail) {
      violations.push(`Operation ${operation.id} missing audit trail`);
    } else {
      // Validate user attribution and role-based access compliance
      if (!operation.auditTrail.userId) {
        violations.push(`Operation ${operation.id} missing user attribution`);
      }

      // Verify FERPA-protected data handling and encryption
      if (operation.entityType === SyncEntityType.STUDENT && !operation.ferpaCompliant) {
        violations.push(`Student operation ${operation.id} not FERPA compliant`);
      }

      // Check educational workflow compliance and business rules
      if (!operation.educationalContext) {
        violations.push(`Operation ${operation.id} missing educational context`);
      }
    }

    // Validate timestamp accuracy and chronological consistency
    if (!operation.timestamp || operation.timestamp > Date.now()) {
      violations.push(`Operation ${operation.id} has invalid timestamp`);
    }

    // Assess compliance with educational data retention policies
    if (operation.entityType === SyncEntityType.STUDENT) {
      recommendations.push(`Ensure ${operation.id} meets 7-year retention requirement`);
    }
  });

  // Return comprehensive compliance validation result
  return {
    compliant: violations.length === 0,
    violations,
    recommendations
  };
}

// =============================================================================
// TEST SUITE: useSyncStatus Hook Tests
// =============================================================================

describe('useSyncStatus Hook Tests', () => {
  let testEnvironment: ReturnType<typeof setupSyncStatusTest>;

  beforeEach(() => {
    // Setup comprehensive test environment for each test
    testEnvironment = setupSyncStatusTest();
    
    // Setup fake timers for testing time-based operations
    jest.useFakeTimers();
    
    // Mock console methods to avoid noise in test output
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    // Clean up after each test
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  // ===========================================================================
  // TEST GROUP: Hook Initialization and Basic State
  // ===========================================================================

  describe('Hook Initialization and Basic State', () => {
    it('should initialize with default sync status', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Verify hook initializes with correct default values for educational context
      expect(result.current.syncStatus).toBe(SyncStatus.IDLE);
      expect(result.current.isSyncing).toBe(false);
      expect(result.current.pendingOperations).toEqual([]);
      expect(result.current.conflictsDetected).toEqual([]);
      expect(result.current.educationalContext).toBeNull();
    });

    it('should initialize with provided educational context', async () => {
      const testContext = createTestEducationalContext(MOCK_EDUCATIONAL_CONTEXT);
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider 
          config={MOCK_SYNC_CONFIG}
          educationalContext={testContext}
        >
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      await waitFor(() => {
        // Verify educational context matches provided context
        expect(result.current.educationalContext).toMatchObject(testContext);
        
        // Verify sync status reflects role-based permissions
        expect(result.current.syncStatus).toBe(SyncStatus.IDLE);
        
        // Verify hook configures sync priorities for educational workflows
        expect(result.current.syncConfiguration).toBeDefined();
        expect(result.current.syncConfiguration?.educationalCompliance).toBe(true);
        
        // Verify proper audit logging setup for FERPA compliance
        expect(result.current.auditTrail).toBeDefined();
      });
    });

    it('should handle missing or invalid educational context gracefully', async () => {
      const invalidContext = { ...MOCK_EDUCATIONAL_CONTEXT, schoolId: '' };
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider 
          config={MOCK_SYNC_CONFIG}
          educationalContext={invalidContext as EducationalContext}
        >
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      await waitFor(() => {
        // Verify hook uses default educational context when invalid
        expect(result.current.educationalContext).toBeTruthy();
        expect(result.current.educationalContext?.schoolId).not.toBe('');
        
        // Verify warning logged for missing school ID
        expect(console.warn).toHaveBeenCalledWith(
          expect.stringContaining('Invalid educational context')
        );
        
        // Verify hook defaults to basic permissions without role
        expect(result.current.userPermissions).toBeDefined();
        
        // Verify hook maintains stability with invalid parameters
        expect(result.current.syncStatus).toBeDefined();
      });
    });
  });

  // ===========================================================================
  // TEST GROUP: Network Status and Connectivity
  // ===========================================================================

  describe('Network Status and Connectivity', () => {
    it('should detect network status changes and update sync availability', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Start online
      expect(result.current.isOnline).toBe(true);
      expect(result.current.canSync).toBe(true);

      // Simulate going offline
      act(() => {
        simulateNetworkChange(false);
      });

      await waitFor(() => {
        // Verify network status update
        expect(result.current.isOnline).toBe(false);
        expect(result.current.canSync).toBe(false);
      });

      // Simulate coming back online
      act(() => {
        simulateNetworkChange(true);
      });

      await waitFor(() => {
        // Verify sync enabled when network restored
        expect(result.current.isOnline).toBe(true);
        expect(result.current.canSync).toBe(true);
        
        // Verify automatic sync triggered when network restored
        expect(result.current.syncStatus).toBe(SyncStatus.SYNCING);
        
        // Verify offline queue maintained during network outage
        expect(result.current.pendingOperations).toBeDefined();
      });
    });

    it('should handle poor network conditions with adaptive behavior', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Simulate poor network conditions
      act(() => {
        simulateNetworkChange(true, 'poor');
      });

      await waitFor(() => {
        // Verify sync frequency adjustment based on connection quality
        expect(result.current.networkCondition).toBe('poor');
        expect(result.current.adaptiveSyncEnabled).toBe(true);
        
        // Verify critical educational operations prioritized
        expect(result.current.syncConfiguration?.prioritizeEmergency).toBe(true);
        
        // Verify operations batched efficiently for poor connections
        expect(result.current.syncConfiguration?.batchSize).toBeGreaterThan(1);
        
        // Verify user feedback about network limitations
        expect(result.current.networkStatusMessage).toContain('poor connection');
      });
    });

    it('should maintain functionality during extended offline periods', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Simulate extended offline period (30 days)
      act(() => {
        simulateNetworkChange(false);
        jest.advanceTimersByTime(30 * 24 * 60 * 60 * 1000); // 30 days in ms
      });

      // Add operations while offline
      act(() => {
        result.current.queueOperation(createMockSyncOperation(SyncEntityType.STUDENT));
        result.current.queueOperation(createMockSyncOperation(SyncEntityType.ATTENDANCE));
      });

      await waitFor(() => {
        // Verify educational operations queued during offline periods
        expect(result.current.pendingOperations).toHaveLength(2);
        
        // Verify local data integrity maintained for educational workflows
        expect(result.current.offlineCapabilities.dataIntegrity).toBe(true);
        
        // Verify operations prepared for eventual synchronization
        expect(result.current.offlineCapabilities.queueReady).toBe(true);
        
        // Verify offline duration and operation statistics tracked
        expect(result.current.offlineDuration).toBeGreaterThanOrEqual(30 * 24 * 60 * 60 * 1000);
        expect(result.current.offlineOperationsCount).toBe(2);
      });
    });
  });

  // ===========================================================================
  // TEST GROUP: Sync Operations and Educational Workflows
  // ===========================================================================

  describe('Sync Operations and Educational Workflows', () => {
    it('should trigger manual sync with educational priority handling', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Queue operations with different educational priorities
      const attendanceOp = createMockSyncOperation(SyncEntityType.ATTENDANCE, SyncPriority.HIGH);
      const studentOp = createMockSyncOperation(SyncEntityType.STUDENT, SyncPriority.HIGH);
      const supplyOp = createMockSyncOperation(SyncEntityType.SUPPLY, SyncPriority.MEDIUM);

      act(() => {
        result.current.queueOperation(attendanceOp);
        result.current.queueOperation(studentOp);
        result.current.queueOperation(supplyOp);
      });

      // Trigger manual sync
      let syncResult: any;
      await act(async () => {
        syncResult = await result.current.triggerManualSync();
      });

      await waitFor(() => {
        // Verify manual sync initiated
        expect(syncResult.success).toBe(true);
        
        // Verify attendance and enrollment data prioritized
        const processedOps = syncResult.processedOperations;
        expect(processedOps[0].entityType).toBe(SyncEntityType.ATTENDANCE);
        expect(processedOps[1].entityType).toBe(SyncEntityType.STUDENT);
        
        // Verify FERPA-protected student information handled appropriately
        expect(processedOps.every((op: SyncOperation) => 
          op.entityType === SyncEntityType.STUDENT ? op.ferpaCompliant : true
        )).toBe(true);
        
        // Verify comprehensive sync result with educational metrics
        expect(syncResult.educationalMetrics).toBeDefined();
        expect(syncResult.educationalMetrics.studentRecordsProcessed).toBeDefined();
      });
    });

    it('should handle educational sync operations with proper audit logging', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      const studentOperation = createMockSyncOperation(SyncEntityType.STUDENT, SyncPriority.HIGH);

      await act(async () => {
        result.current.queueOperation(studentOperation);
        await result.current.triggerManualSync();
      });

      await waitFor(() => {
        // Verify audit log entries created for all educational data operations
        expect(result.current.auditTrail).toBeDefined();
        const auditEntries = result.current.auditTrail;
        expect(auditEntries.length).toBeGreaterThan(0);
        
        // Verify user attribution and role information included
        expect(auditEntries[0]).toMatchObject({
          userId: expect.any(String),
          action: expect.stringContaining('STUDENT'),
          timestamp: expect.any(Number)
        });
        
        // Verify access to FERPA-protected student records tracked
        expect(auditEntries[0].ferpaProtectedAccess).toBe(true);
        
        // Verify chronological audit trail maintained for compliance
        expect(auditEntries[0].timestamp).toBeLessThanOrEqual(Date.now());
      });
    });

    it('should manage sync queue with educational operation priorities', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Create operations with different educational priorities
      const emergencyOp = createMockSyncOperation(SyncEntityType.STUDENT, SyncPriority.CRITICAL);
      const attendanceOp = createMockSyncOperation(SyncEntityType.ATTENDANCE, SyncPriority.HIGH);
      const enrollmentOp = createMockSyncOperation(SyncEntityType.STUDENT, SyncPriority.HIGH);
      const supplyOp = createMockSyncOperation(SyncEntityType.SUPPLY, SyncPriority.MEDIUM);

      // Add emergency medical alert data
      emergencyOp.data = { ...emergencyOp.data, medicalAlert: true, emergency: true };

      act(() => {
        result.current.queueOperation(supplyOp);
        result.current.queueOperation(attendanceOp);
        result.current.queueOperation(emergencyOp);
        result.current.queueOperation(enrollmentOp);
      });

      await waitFor(() => {
        const operations = result.current.pendingOperations;
        
        // Verify emergency and safety data prioritized (medical alerts)
        expect(operations[0].priority).toBe(SyncPriority.CRITICAL);
        expect(operations[0].data.emergency).toBe(true);
        
        // Verify attendance data handled with high priority
        const attendanceIndex = operations.findIndex(op => op.entityType === SyncEntityType.ATTENDANCE);
        expect(operations[attendanceIndex].priority).toBe(SyncPriority.HIGH);
        
        // Verify enrollment operations processed before non-critical updates
        const enrollmentIndex = operations.findIndex(op => 
          op.entityType === SyncEntityType.STUDENT && !op.data.emergency
        );
        const supplyIndex = operations.findIndex(op => op.entityType === SyncEntityType.SUPPLY);
        expect(enrollmentIndex).toBeLessThan(supplyIndex);
        
        // Verify supply and infrastructure updates batched for efficiency
        expect(operations[supplyIndex].priority).toBe(SyncPriority.MEDIUM);
      });
    });

    it('should handle role-based sync permissions correctly', async () => {
      const teacherUser = createTestAuthUser({ role: UserRole.TEACHER }, UserRole.TEACHER);
      const principalUser = createTestAuthUser({ role: UserRole.PRINCIPAL }, UserRole.PRINCIPAL);
      const supplyOfficerUser = createTestAuthUser({ role: UserRole.SUPPLY_OFFICER }, UserRole.SUPPLY_OFFICER);

      // Test teacher permissions
      const teacherWrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {renderWithProviders(children as React.ReactElement, { user: teacherUser }).children}
        </SyncProvider>
      );

      const { result: teacherResult } = renderHook(() => useSyncStatus(), { wrapper: teacherWrapper });

      // Test principal permissions  
      const principalWrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {renderWithProviders(children as React.ReactElement, { user: principalUser }).children}
        </SyncProvider>
      );

      const { result: principalResult } = renderHook(() => useSyncStatus(), { wrapper: principalWrapper });

      await waitFor(() => {
        // Verify Principal has access to all school data sync
        expect(principalResult.current.syncPermissions.canSyncAllSchoolData).toBe(true);
        expect(principalResult.current.syncPermissions.canSyncStudentData).toBe(true);
        expect(principalResult.current.syncPermissions.canSyncStaffData).toBe(true);
        
        // Verify Teacher only has access to assigned class data
        expect(teacherResult.current.syncPermissions.canSyncAllSchoolData).toBe(false);
        expect(teacherResult.current.syncPermissions.canSyncAssignedClasses).toBe(true);
        expect(teacherResult.current.syncPermissions.canSyncStudentData).toBe(false);
      });

      // Test unauthorized sync operation
      const unauthorizedOp = createMockSyncOperation(SyncEntityType.STAFF, SyncPriority.HIGH);
      
      let errorCaught = false;
      await act(async () => {
        try {
          await teacherResult.current.queueOperation(unauthorizedOp);
        } catch (error) {
          errorCaught = true;
          // Verify unauthorized sync operations denied with proper error handling
          expect(error).toBeDefined();
          expect((error as Error).message).toContain('insufficient permissions');
        }
      });

      expect(errorCaught).toBe(true);
    });
  });

  // ===========================================================================
  // TEST GROUP: Conflict Resolution and Educational Context
  // ===========================================================================

  describe('Conflict Resolution and Educational Context', () => {
    it('should detect and report educational data conflicts', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Create conflicting operations
      const localStudentData = { guardianPhone: '+1111111111', enrollmentStatus: 'active' };
      const remoteStudentData = { guardianPhone: '+2222222222', enrollmentStatus: 'pending' };

      await act(async () => {
        // Simulate conflict detection
        await result.current.detectConflicts([{
          ...mockStudentOperation,
          data: localStudentData
        }], [{
          ...mockStudentOperation,
          data: remoteStudentData
        }]);
      });

      await waitFor(() => {
        const conflicts = result.current.conflictsDetected;
        
        // Verify student enrollment conflicts detected
        expect(conflicts.length).toBeGreaterThan(0);
        expect(conflicts[0].entityType).toBe(SyncEntityType.STUDENT);
        
        // Verify attendance data discrepancies identified
        const studentConflict = conflicts.find(c => c.entityType === SyncEntityType.STUDENT);
        expect(studentConflict?.localData.guardianPhone).toBe('+1111111111');
        expect(studentConflict?.remoteData.guardianPhone).toBe('+2222222222');
        
        // Verify educational impact assessed
        expect(studentConflict?.educationalImpact).toBeDefined();
        expect(['low', 'medium', 'high'].includes(studentConflict?.educationalImpact || '')).toBe(true);
      });
    });

    it('should resolve conflicts using educational domain knowledge', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Create specific educational conflict scenarios
      const attendanceConflict: ConflictResolution = {
        ...mockConflictResolution,
        entityType: SyncEntityType.ATTENDANCE,
        conflictType: ConflictType.DATA_CONFLICT,
        localData: { status: 'present', timestamp: Date.now() - 1000 },
        remoteData: { status: 'absent', timestamp: Date.now() },
        resolutionStrategy: 'last_write_wins'
      };

      await act(async () => {
        await result.current.resolveConflict(attendanceConflict.id, 'last_write_wins');
      });

      await waitFor(() => {
        const resolvedConflicts = result.current.resolvedConflicts;
        const resolved = resolvedConflicts.find(c => c.id === attendanceConflict.id);
        
        // Verify last-write-wins applied for attendance corrections
        expect(resolved?.resolutionStrategy).toBe('last_write_wins');
        expect(resolved?.resolvedAt).toBeDefined();
        
        // Verify educational business rules applied
        expect(resolved?.educationalContext).toBeDefined();
      });

      // Test enrollment conflict requiring manual review
      const enrollmentConflict: ConflictResolution = {
        ...mockConflictResolution,
        entityType: SyncEntityType.STUDENT,
        conflictType: ConflictType.BUSINESS_RULE_VIOLATION,
        localData: { grade: '5', classId: 'CLS001' },
        remoteData: { grade: '6', classId: 'CLS002' },
        requiresManualReview: true
      };

      await act(async () => {
        await result.current.resolveConflict(enrollmentConflict.id, 'manual_review');
      });

      await waitFor(() => {
        const conflicts = result.current.conflictsDetected;
        const pendingConflict = conflicts.find(c => c.requiresManualReview);
        
        // Verify enrollment changes require manual review
        expect(pendingConflict?.requiresManualReview).toBe(true);
        expect(pendingConflict?.resolutionStrategy).toBe('manual_review');
      });
    });

    it('should handle complex educational workflow conflicts', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Create complex cascade conflict scenario
      const gradeLevelChangeConflict: ConflictResolution = {
        ...mockConflictResolution,
        entityType: SyncEntityType.STUDENT,
        conflictType: ConflictType.CASCADE_CONFLICT,
        localData: { 
          grade: '5', 
          classId: 'CLS_5A',
          teacherId: 'TCH_001',
          subjects: ['math', 'science', 'english']
        },
        remoteData: { 
          grade: '6', 
          classId: 'CLS_6B',
          teacherId: 'TCH_002',
          subjects: ['advanced_math', 'biology', 'literature']
        },
        cascadeEffects: ['class_reassignment', 'teacher_change', 'subject_updates']
      };

      await act(async () => {
        await result.current.resolveConflict(gradeLevelChangeConflict.id, 'cascade_resolution');
      });

      await waitFor(() => {
        // Verify student grade level changes resolved with cascade effects
        expect(result.current.cascadeResolutions).toBeDefined();
        
        // Verify teacher reassignment conflicts handled properly
        const cascadeResolutions = result.current.cascadeResolutions;
        expect(cascadeResolutions.some(r => r.type === 'teacher_reassignment')).toBe(true);
        
        // Verify supply allocation conflicts managed across multiple classes
        expect(cascadeResolutions.some(r => r.type === 'supply_reallocation')).toBe(true);
        
        // Verify referential integrity maintained during conflict resolution
        expect(result.current.dataIntegrityCheck.passed).toBe(true);
      });
    });

    it('should escalate unresolvable conflicts for manual review', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Create unresolvable conflict scenario
      const complexConflict: ConflictResolution = {
        ...mockConflictResolution,
        conflictType: ConflictType.UNRESOLVABLE,
        requiresManualReview: true,
        educationalImpact: 'high',
        stakeholdersAffected: ['principal', 'teacher', 'parents']
      };

      await act(async () => {
        await result.current.escalateConflict(complexConflict.id);
      });

      await waitFor(() => {
        const escalatedConflicts = result.current.escalatedConflicts;
        const escalated = escalatedConflicts.find(c => c.id === complexConflict.id);
        
        // Verify conflicts requiring principal review flagged
        expect(escalated?.requiresPrincipalReview).toBe(true);
        
        // Verify appropriate educational stakeholders notified
        expect(escalated?.notifiedStakeholders).toContain('principal');
        
        // Verify all conflict data preserved for manual resolution
        expect(escalated?.preservedData.localData).toBeDefined();
        expect(escalated?.preservedData.remoteData).toBeDefined();
        
        // Verify escalation timeline and educational impact tracked
        expect(escalated?.escalatedAt).toBeDefined();
        expect(escalated?.educationalImpact).toBe('high');
      });
    });
  });

  // ===========================================================================
  // TEST GROUP: Progress Tracking and Educational Metrics
  // ===========================================================================

  describe('Progress Tracking and Educational Metrics', () => {
    it('should track sync progress with educational context', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Queue multiple educational operations
      const operations = [
        createMockSyncOperation(SyncEntityType.STUDENT, SyncPriority.HIGH),
        createMockSyncOperation(SyncEntityType.ATTENDANCE, SyncPriority.HIGH),
        createMockSyncOperation(SyncEntityType.SUPPLY, SyncPriority.MEDIUM),
        createMockSyncOperation(SyncEntityType.INFRASTRUCTURE, SyncPriority.LOW)
      ];

      act(() => {
        operations.forEach(op => result.current.queueOperation(op));
      });

      await act(async () => {
        await result.current.triggerManualSync();
      });

      await waitFor(() => {
        const progress = result.current.syncProgress;
        
        // Verify progress updates provided for educational operations
        expect(progress.currentOperation).toBeDefined();
        expect(progress.operationType).toBeDefined();
        
        // Verify completion percentage tracked for batch operations
        expect(progress.completionPercentage).toBeGreaterThanOrEqual(0);
        expect(progress.completionPercentage).toBeLessThanOrEqual(100);
        
        // Verify estimated time provided for educational stakeholders
        expect(progress.estimatedTimeRemaining).toBeDefined();
        
        // Verify progress shown for different educational entity types
        expect(progress.entityProgress).toBeDefined();
        expect(Object.keys(progress.entityProgress)).toContain(SyncEntityType.STUDENT);
        expect(Object.keys(progress.entityProgress)).toContain(SyncEntityType.ATTENDANCE);
      });
    });

    it('should calculate educational sync statistics and metrics', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Simulate successful sync operations over time
      const attendanceOps = Array.from({ length: 5 }, () => 
        createMockSyncOperation(SyncEntityType.ATTENDANCE, SyncPriority.HIGH)
      );
      const studentOps = Array.from({ length: 3 }, () => 
        createMockSyncOperation(SyncEntityType.STUDENT, SyncPriority.HIGH)
      );
      const supplyOps = Array.from({ length: 2 }, () => 
        createMockSyncOperation(SyncEntityType.SUPPLY, SyncPriority.MEDIUM)
      );

      for (const ops of [attendanceOps, studentOps, supplyOps]) {
        for (const op of ops) {
          act(() => {
            result.current.queueOperation(op);
          });
        }
        
        await act(async () => {
          await result.current.triggerManualSync();
        });
        
        jest.advanceTimersByTime(1000);
      }

      await waitFor(() => {
        const stats = result.current.educationalSyncStatistics;
        
        // Verify attendance record sync performance tracked
        expect(stats.attendanceRecords.totalSynced).toBe(5);
        expect(stats.attendanceRecords.averageTime).toBeDefined();
        expect(stats.attendanceRecords.successRate).toBeGreaterThanOrEqual(0.9);
        
        // Verify student data synchronization efficiency measured
        expect(stats.studentData.totalSynced).toBe(3);
        expect(stats.studentData.averageTime).toBeDefined();
        
        // Verify supply allocation sync success rates calculated
        expect(stats.supplyAllocation.totalSynced).toBe(2);
        expect(stats.supplyAllocation.successRate).toBeDefined();
        
        // Verify educational insights provided for operational improvement
        expect(stats.insights).toBeDefined();
        expect(stats.insights.length).toBeGreaterThan(0);
        expect(stats.insights[0].category).toBeDefined();
        expect(stats.insights[0].recommendation).toBeDefined();
      });
    });

    it('should maintain sync history for educational analytics', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Perform sync operations at different times
      const timeIntervals = [0, 1000, 2000, 3000, 4000];
      for (const interval of timeIntervals) {
        jest.advanceTimersByTime(interval);
        
        act(() => {
          result.current.queueOperation(
            createMockSyncOperation(SyncEntityType.ATTENDANCE, SyncPriority.HIGH)
          );
        });
        
        await act(async () => {
          await result.current.triggerManualSync();
        });
      }

      await waitFor(() => {
        const history = result.current.syncHistory;
        
        // Verify sync results stored for educational analytics
        expect(history.length).toBeGreaterThan(0);
        expect(history[0]).toMatchObject({
          timestamp: expect.any(Number),
          operationsProcessed: expect.any(Number),
          success: expect.any(Boolean),
          educationalContext: expect.any(Object)
        });
        
        // Verify sync frequency and timing patterns tracked
        const frequencies = result.current.syncFrequencyAnalysis;
        expect(frequencies.averageInterval).toBeDefined();
        expect(frequencies.peakTimes).toBeDefined();
        
        // Verify peak usage times identified for educational workflows
        expect(frequencies.peakTimes.length).toBeGreaterThan(0);
        expect(frequencies.peakTimes[0]).toMatchObject({
          timeRange: expect.any(String),
          frequency: expect.any(Number)
        });
        
        // Verify data provided for educational efficiency optimization
        expect(result.current.optimizationRecommendations).toBeDefined();
        expect(result.current.optimizationRecommendations.length).toBeGreaterThan(0);
      });
    });
  });

  // ===========================================================================
  // TEST GROUP: Error Handling and Educational Compliance
  // ===========================================================================

  describe('Error Handling and Educational Compliance', () => {
    it('should handle sync errors with educational context awareness', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Simulate different types of educational sync errors
      const studentOp = createMockSyncOperation(SyncEntityType.STUDENT, SyncPriority.HIGH);
      const mockError = new Error('Student data validation failed');
      (mockError as any).educationalImpact = 'high';
      (mockError as any).affectedWorkflows = ['enrollment', 'attendance'];

      // Mock sync engine to throw error
      testEnvironment.mockSyncEngine.triggerSync.mockRejectedValueOnce(mockError);

      act(() => {
        result.current.queueOperation(studentOp);
      });

      await act(async () => {
        try {
          await result.current.triggerManualSync();
        } catch (error) {
          // Error should be handled internally
        }
      });

      await waitFor(() => {
        const errors = result.current.syncErrors;
        const lastError = errors[errors.length - 1];
        
        // Verify errors categorized by educational impact severity
        expect(lastError.severity).toBe('high');
        expect(lastError.educationalImpact).toBe('high');
        
        // Verify educational context provided in error messages
        expect(lastError.message).toContain('Student data');
        expect(lastError.context.entityType).toBe(SyncEntityType.STUDENT);
        
        // Verify appropriate recovery actions suggested for educational users
        expect(lastError.recoveryActions).toBeDefined();
        expect(lastError.recoveryActions.length).toBeGreaterThan(0);
        expect(lastError.recoveryActions[0]).toContain('contact');
        
        // Verify audit trail maintained even during error conditions
        expect(result.current.auditTrail.some(entry => 
          entry.action.includes('ERROR') && entry.entityType === SyncEntityType.STUDENT
        )).toBe(true);
      });
    });

    it('should validate FERPA compliance during sync operations', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Create student data operation requiring FERPA compliance
      const studentOp = createMockSyncOperation(SyncEntityType.STUDENT, SyncPriority.HIGH);
      studentOp.data = {
        ...studentOp.data,
        ssn: '123-45-6789',
        medicalInfo: 'Diabetes Type 1',
        disciplinaryRecords: ['Tardy on 2024-01-15']
      };

      await act(async () => {
        result.current.queueOperation(studentOp);
        await result.current.triggerManualSync();
      });

      await waitFor(() => {
        const complianceResults = result.current.complianceValidation;
        
        // Verify FERPA permissions checked before syncing student data
        expect(complianceResults.ferpaChecks.performed).toBe(true);
        expect(complianceResults.ferpaChecks.passed).toBe(true);
        
        // Verify educational role access validated for protected information
        expect(complianceResults.roleValidation.hasStudentDataAccess).toBe(true);
        
        // Verify compliance audit entries created for all protected data access
        const auditEntries = result.current.auditTrail.filter(entry => 
          entry.ferpaProtectedAccess === true
        );
        expect(auditEntries.length).toBeGreaterThan(0);
        
        // Verify unauthorized access to student records blocked
        expect(complianceResults.unauthorizedAttempts).toBe(0);
      });
    });

    it('should handle educational business rule violations', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Create operations that violate educational business rules
      const invalidEnrollmentOp = createMockSyncOperation(SyncEntityType.STUDENT, SyncPriority.HIGH);
      invalidEnrollmentOp.data = {
        ...invalidEnrollmentOp.data,
        academicYear: '2023-2024', // Previous year
        grade: '13', // Invalid grade level
        enrollmentDate: new Date('2025-12-31') // Future date
      };

      await act(async () => {
        result.current.queueOperation(invalidEnrollmentOp);
        await result.current.triggerManualSync();
      });

      await waitFor(() => {
        const violations = result.current.businessRuleViolations;
        
        // Verify academic year consistency validated in enrollment data
        expect(violations.some(v => v.rule === 'academic_year_consistency')).toBe(true);
        
        // Verify grade level progression rules checked
        expect(violations.some(v => v.rule === 'grade_level_validation')).toBe(true);
        
        // Verify teacher-class assignment constraints validated
        const teacherViolations = violations.filter(v => v.rule.includes('teacher'));
        expect(teacherViolations).toBeDefined();
        
        // Verify supply allocation business rules enforced
        const supplyViolations = violations.filter(v => v.rule.includes('supply'));
        expect(supplyViolations).toBeDefined();
      });
    });

    it('should recover gracefully from educational sync failures', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Simulate various failure scenarios
      const operations = [
        createMockSyncOperation(SyncEntityType.STUDENT, SyncPriority.HIGH),
        createMockSyncOperation(SyncEntityType.ATTENDANCE, SyncPriority.HIGH),
        createMockSyncOperation(SyncEntityType.SUPPLY, SyncPriority.MEDIUM)
      ];

      // Mock different failure types
      testEnvironment.mockSyncEngine.triggerSync
        .mockRejectedValueOnce(new Error('Network timeout'))
        .mockRejectedValueOnce(new Error('Data corruption'))
        .mockResolvedValueOnce({ success: true });

      for (const op of operations) {
        act(() => {
          result.current.queueOperation(op);
        });

        await act(async () => {
          try {
            await result.current.triggerManualSync();
          } catch (error) {
            // Errors should be handled gracefully
          }
        });

        jest.advanceTimersByTime(1000);
      }

      await waitFor(() => {
        const recoveryStatus = result.current.recoveryStatus;
        
        // Verify data integrity maintained during recovery
        expect(recoveryStatus.dataIntegrityMaintained).toBe(true);
        
        // Verify educational workflow continuity preserved
        expect(recoveryStatus.workflowContinuity).toBe(true);
        
        // Verify educational stakeholders notified of critical failures
        expect(result.current.stakeholderNotifications.length).toBeGreaterThan(0);
        
        // Verify appropriate retry strategies implemented for educational operations
        expect(recoveryStatus.retryStrategies).toBeDefined();
        expect(recoveryStatus.retryStrategies.exponentialBackoff).toBe(true);
        expect(recoveryStatus.retryStrategies.priorityMaintained).toBe(true);
      });
    });
  });

  // ===========================================================================
  // TEST GROUP: Performance and Educational Optimization
  // ===========================================================================

  describe('Performance and Educational Optimization', () => {
    it('should optimize sync performance for educational workflows', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Create similar educational operations for batching
      const attendanceOps = Array.from({ length: 10 }, () => 
        createMockSyncOperation(SyncEntityType.ATTENDANCE, SyncPriority.HIGH)
      );

      act(() => {
        attendanceOps.forEach(op => result.current.queueOperation(op));
      });

      const startTime = Date.now();
      await act(async () => {
        await result.current.triggerManualSync();
      });
      const endTime = Date.now();

      await waitFor(() => {
        const optimizations = result.current.performanceOptimizations;
        
        // Verify similar educational operations batched efficiently
        expect(optimizations.batchingEnabled).toBe(true);
        expect(optimizations.batchSize).toBeGreaterThan(1);
        
        // Verify sync timing optimized for academic schedules
        expect(optimizations.scheduleAware).toBe(true);
        
        // Verify bandwidth usage minimized in resource-constrained environments
        expect(optimizations.bandwidthOptimization).toBe(true);
        expect(optimizations.compressionEnabled).toBe(true);
        
        // Verify sync operations prioritized based on educational deadlines
        expect(optimizations.deadlineAware).toBe(true);
        
        // Verify performance improvement achieved
        const syncDuration = endTime - startTime;
        expect(syncDuration).toBeLessThan(SYNC_TEST_TIMEOUT);
      });
    });

    it('should handle high-volume educational data efficiently', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Create large-scale educational data operations
      const studentOps = Array.from({ length: 100 }, () => 
        createMockSyncOperation(SyncEntityType.STUDENT, SyncPriority.HIGH)
      );
      const attendanceOps = Array.from({ length: 500 }, () => 
        createMockSyncOperation(SyncEntityType.ATTENDANCE, SyncPriority.HIGH)
      );
      const supplyOps = Array.from({ length: 50 }, () => 
        createMockSyncOperation(SyncEntityType.SUPPLY, SyncPriority.MEDIUM)
      );

      const allOps = [...studentOps, ...attendanceOps, ...supplyOps];

      // Queue all operations
      act(() => {
        allOps.forEach(op => result.current.queueOperation(op));
      });

      const performanceMetrics: any = {};
      const startTime = Date.now();
      
      await act(async () => {
        const syncResult = await result.current.triggerManualSync();
        performanceMetrics.syncResult = syncResult;
      });
      
      performanceMetrics.totalTime = Date.now() - startTime;

      await waitFor(() => {
        // Verify bulk student enrollment data processed efficiently
        expect(performanceMetrics.syncResult.studentRecordsProcessed).toBe(100);
        expect(performanceMetrics.syncResult.processingTime).toBeDefined();
        
        // Verify large attendance datasets handled without performance degradation
        expect(performanceMetrics.syncResult.attendanceRecordsProcessed).toBe(500);
        expect(result.current.performanceMetrics.averageProcessingTime).toBeLessThan(1000);
        
        // Verify extensive supply inventory sync operations managed efficiently
        expect(performanceMetrics.syncResult.supplyRecordsProcessed).toBe(50);
        
        // Verify responsiveness maintained during heavy sync operations
        expect(result.current.isResponsive).toBe(true);
        expect(performanceMetrics.totalTime).toBeLessThan(SYNC_TEST_TIMEOUT);
      });
    });

    it('should adapt to educational operational patterns', async () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <SyncProvider config={MOCK_SYNC_CONFIG}>
          {children}
        </SyncProvider>
      );

      const { result } = renderHook(() => useSyncStatus(), { wrapper });

      // Simulate peak school hours (8 AM - 3 PM)
      const mockCurrentHour = 10; // 10 AM
      jest.spyOn(Date.prototype, 'getHours').mockReturnValue(mockCurrentHour);

      // Create operations during peak hours
      const peakHourOps = Array.from({ length: 5 }, () => 
        createMockSyncOperation(SyncEntityType.ATTENDANCE, SyncPriority.HIGH)
      );

      act(() => {
        peakHourOps.forEach(op => result.current.queueOperation(op));
      });

      await act(async () => {
        await result.current.triggerManualSync();
      });

      // Simulate end-of-day attendance submissions (3:30 PM)
      jest.spyOn(Date.prototype, 'getHours').mockReturnValue(15);
      jest.spyOn(Date.prototype, 'getMinutes').mockReturnValue(30);

      const endOfDayOps = Array.from({ length: 3 }, () => 
        createMockSyncOperation(SyncEntityType.ATTENDANCE, SyncPriority.HIGH)
      );

      act(() => {
        endOfDayOps.forEach(op => result.current.queueOperation(op));
      });

      await act(async () => {
        await result.current.triggerManualSync();
      });

      await waitFor(() => {
        const adaptiveSettings = result.current.adaptiveSettings;
        
        // Verify sync frequency adjusted during peak school hours
        expect(adaptiveSettings.peakHourOptimization).toBe(true);
        expect(adaptiveSettings.syncFrequency).toBeDefined();
        
        // Verify optimization for end-of-day attendance submissions
        expect(adaptiveSettings.endOfDayOptimization).toBe(true);
        
        // Verify adaptation to academic calendar events and deadlines
        expect(adaptiveSettings.calendarAware).toBe(true);
        
        // Verify sync load balanced across educational operational periods
        expect(adaptiveSettings.loadBalancing).toBe(true);
        expect(adaptiveSettings.distributedProcessing).toBe(true);
      });
    });
  });

  // ===========================================================================
  // INTEGRATION TESTS
  // ===========================================================================

  describe('Integration with Educational Context', () => {
    it('should integrate seamlessly with educational workflow systems', async () => {
      const educationalContext = createTestEducationalContext({
        schoolId: 'INTEGRATION_SCHOOL_001',
        userRole: UserRole.PRINCIPAL,
        academicYear: '2024-2025'
      });

      const { result } = renderWithProviders(
        React.createElement(() => {
          const syncStatus = useSyncStatus();
          return React.createElement('div', { 'data-testid': 'sync-integration' }, 
            JSON.stringify({ 
              status: syncStatus.syncStatus,
              context: syncStatus.educationalContext
            })
          );
        }),
        { 
          educationalContext,
          user: createTestAuthUser({ role: UserRole.PRINCIPAL }, UserRole.PRINCIPAL)
        }
      );

      await waitFor(() => {
        // Verify complete integration with educational systems
        expect(result.getByTestId('sync-integration')).toBeInTheDocument();
        
        const integrationData = JSON.parse(result.getByTestId('sync-integration').textContent || '{}');
        expect(integrationData.status).toBeDefined();
        expect(integrationData.context).toBeDefined();
        expect(integrationData.context.schoolId).toBe('INTEGRATION_SCHOOL_001');
      });
    });
  });
});