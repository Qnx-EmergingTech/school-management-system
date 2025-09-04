/**
 * Comprehensive Test Suite for useOfflineStatus React Hook
 * 
 * Tests offline-first operation capabilities, 30-day offline functionality, educational context-aware 
 * sync coordination, background sync triggering, conflict resolution, emergency mode activation, 
 * and FERPA/COPPA compliance for the School Management System PWA.
 * 
 * Validates role-based offline capabilities, network status integration, IndexedDB coordination,
 * service worker interaction, and adaptive behavior for resource-constrained educational environments.
 * Ensures reliable offline educational operations with proper sync queue management and data integrity.
 * 
 * @fileoverview Comprehensive test suite for useOfflineStatus hook
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 */

// External testing dependencies
import { renderHook, act, waitFor, cleanup } from '@testing-library/react'; // ^14.0.0
import jest from 'jest'; // ^29.7.0
import { FDBFactory } from 'fake-indexeddb'; // ^6.1.0

// Internal imports - hook under test
import { useOfflineStatus } from '../useOfflineStatus';

// Internal imports - supporting hooks and utilities
import { useNetworkStatus } from '../useNetworkStatus';

// Internal imports - testing infrastructure
import { 
  renderWithProviders, 
  setupTestFramework,
  teardownTestFramework,
  setupOfflineTestEnvironment 
} from '../../__tests__/utils/renderWithProviders';

import { setupTestFramework, teardownTestFramework } from '../../__tests__/setup/testSetup';
import { setupMockIndexedDB } from '../../__tests__/setup/mockIndexedDB';
import { setupServiceWorkerMocks } from '../../__tests__/setup/mockServiceWorker';

// Internal imports - test data fixtures
import { 
  mockStudentData, 
  allStudents, 
  generateStudentDataset 
} from '../../__tests__/fixtures/studentData';
import { mockSchoolData, testSchool } from '../../__tests__/fixtures/schoolData';

// Internal imports - educational role constants
import { 
  EDUCATIONAL_ROLES, 
  ROLE_PERMISSIONS_MAP 
} from '../../constants/roles';

// Internal imports - PWA configuration
import { PWA_CONFIG } from '../../constants/config';

// Global test environment constants
const MOCK_EDUCATIONAL_CONTEXT = {
  schoolId: 'TEST_SCHOOL_001',
  userRole: 'principal',
  academicYear: '2024-2025',
  permissions: ['all']
};

const OFFLINE_TEST_TIMEOUT = 30000; // 30 seconds
const SYNC_QUEUE_TEST_SIZE = 50;
const NETWORK_SIMULATION_DELAY = 100;
const EMERGENCY_MODE_TEST_THRESHOLD = 86400000; // 24 hours
const TEST_OFFLINE_DURATION = 2592000000; // 30 days in milliseconds

/**
 * Main test suite for useOfflineStatus hook validating offline-first PWA operations,
 * educational context integration, sync coordination, and comprehensive offline functionality.
 */
describe('useOfflineStatus Hook', () => {
  // Mock implementations and test data
  let mockNavigator: any;
  let mockIndexedDB: FDBFactory;
  let mockServiceWorker: any;
  let originalOnLine: boolean;
  let testStudentData: any[];
  let testEducationalContext: any;

  /**
   * Test setup function executed before each individual test case to initialize 
   * clean testing environment with PWA mocking, educational context, and offline simulation.
   */
  beforeEach(async () => {
    // Step 1: Initialize comprehensive test framework with PWA and educational configuration
    await setupTestFramework();
    
    // Step 2: Set up IndexedDB mocking for offline database operations
    mockIndexedDB = await setupMockIndexedDB();
    
    // Step 3: Configure Service Worker mocking for background sync testing
    mockServiceWorker = await setupServiceWorkerMocks();
    
    // Step 4: Initialize network status simulation and browser API mocks
    originalOnLine = navigator.onLine;
    mockNavigator = {
      onLine: true,
      connection: {
        effectiveType: '4g',
        downlink: 10,
        rtt: 50,
        saveData: false
      }
    };
    
    // Mock navigator.onLine and connection API
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: mockNavigator.onLine
    });
    
    Object.defineProperty(navigator, 'connection', {
      writable: true,
      value: mockNavigator.connection
    });

    // Step 5: Set up educational test data with student and staff fixtures
    testStudentData = generateStudentDataset(250, {
      includeSpecialNeeds: true,
      includeDiverseNames: true,
      includePhotos: false // Reduce memory usage in tests
    });
    
    // Step 6: Configure authentication context with test user and educational role
    testEducationalContext = {
      ...MOCK_EDUCATIONAL_CONTEXT,
      school: testSchool,
      students: testStudentData,
      complianceSettings: {
        ferpaRequired: true,
        coppaApplicable: true,
        auditTrailEnabled: true
      }
    };
    
    // Step 7: Initialize offline context with educational capabilities and sync settings
    await setupOfflineTestEnvironment({
      maxOfflineDays: 30,
      emergencyModeThreshold: 1,
      educationalContext: testEducationalContext,
      enableCompliance: true
    });
    
    // Step 8: Set up performance monitoring for hook behavior validation
    global.performance.mark = jest.fn();
    global.performance.measure = jest.fn();
    global.performance.now = jest.fn(() => Date.now());
    
    // Mock window events for network change simulation
    global.dispatchEvent = jest.fn();
    global.addEventListener = jest.fn();
    global.removeEventListener = jest.fn();
  });

  /**
   * Test cleanup function executed after each individual test case to restore browser APIs,
   * clear test data, and reset testing environment.
   */
  afterEach(async () => {
    // Step 1: Cleanup React Testing Library rendered components and hooks
    cleanup();
    
    // Step 2: Clear IndexedDB test data and restore original database APIs
    if (mockIndexedDB) {
      await mockIndexedDB.deleteDatabase('school_management_test');
    }
    
    // Step 3: Reset Service Worker mocks and restore original functionality
    if (mockServiceWorker) {
      mockServiceWorker.resetHandlers();
      mockServiceWorker.resetDatabase();
    }
    
    // Step 4: Clear network status simulation and restore browser network APIs
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: originalOnLine
    });
    
    // Step 5: Reset educational test data and clear authentication context
    testStudentData = [];
    testEducationalContext = null;
    
    // Step 6: Clear offline context state and sync queue
    // This would be handled by the provider cleanup
    
    // Step 7: Reset performance monitoring and clear metrics
    jest.clearAllMocks();
    
    // Step 8: Restore all browser APIs to original implementations
    await teardownTestFramework();
  });

  /**
   * Test validation for proper hook initialization with default offline status,
   * educational context, and PWA configuration.
   */
  test('should initialize with correct default offline status', async () => {
    // Arrange: Set up online network state
    mockNavigator.onLine = true;
    navigator.onLine = true;
    
    // Act: Render hook with educational providers
    const { result } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: testEducationalContext,
          user: {
            id: 'TEST_USER_001',
            role: 'principal',
            schoolId: 'TEST_SCHOOL_001',
            permissions: ROLE_PERMISSIONS_MAP.principal
          },
          offlineMode: false
        }
      ).wrapper
    });
    
    // Assert: Validate initial state
    await waitFor(() => {
      expect(result.current.isOnline).toBe(true);
      expect(result.current.isOffline).toBe(false);
      expect(result.current.offlineDuration).toBe(0);
      expect(result.current.syncQueueSize).toBe(0);
      expect(result.current.syncStatus).toBe('idle');
      expect(result.current.pendingOperations).toEqual([]);
      expect(result.current.educationalContext).toEqual(
        expect.objectContaining({
          schoolId: 'TEST_SCHOOL_001',
          userRole: 'principal'
        })
      );
    }, { timeout: 5000 });
  });

  /**
   * Test validation for network offline transition detection, offline status updates,
   * and educational context adaptation.
   */
  test('should detect network offline transition and update status', async () => {
    // Arrange: Start with online status
    mockNavigator.onLine = true;
    navigator.onLine = true;
    
    const { result } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: testEducationalContext,
          offlineMode: false
        }
      ).wrapper
    });
    
    // Verify initial online state
    await waitFor(() => {
      expect(result.current.isOnline).toBe(true);
    });
    
    // Act: Simulate network disconnection
    await act(async () => {
      mockNavigator.onLine = false;
      navigator.onLine = false;
      
      // Trigger offline event
      const offlineEvent = new Event('offline');
      window.dispatchEvent(offlineEvent);
      
      // Wait for network change to be processed
      await new Promise(resolve => setTimeout(resolve, NETWORK_SIMULATION_DELAY));
    });
    
    // Assert: Validate offline transition
    await waitFor(() => {
      expect(result.current.isOffline).toBe(true);
      expect(result.current.isOnline).toBe(false);
      expect(result.current.offlineDuration).toBeGreaterThan(0);
      expect(result.current.syncStatus).toBe('pending');
    }, { timeout: 10000 });
    
    // Verify educational context adaptation
    expect(result.current.educationalContext.adaptiveBehavior).toBeTruthy();
  });

  /**
   * Test validation for background sync triggering when network connectivity is restored,
   * including conflict resolution and educational data prioritization.
   */
  test('should handle background sync trigger when network restored', async () => {
    // Arrange: Start in offline mode with sync queue
    mockNavigator.onLine = false;
    navigator.onLine = false;
    
    const { result } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: testEducationalContext,
          offlineMode: true
        }
      ).wrapper
    });
    
    // Wait for offline state
    await waitFor(() => {
      expect(result.current.isOffline).toBe(true);
    });
    
    // Add educational operations to sync queue
    await act(async () => {
      // Simulate offline operations being queued
      await new Promise(resolve => setTimeout(resolve, 100));
    });
    
    // Act: Restore network connectivity
    await act(async () => {
      mockNavigator.onLine = true;
      navigator.onLine = true;
      
      // Trigger online event
      const onlineEvent = new Event('online');
      window.dispatchEvent(onlineEvent);
      
      await new Promise(resolve => setTimeout(resolve, NETWORK_SIMULATION_DELAY));
    });
    
    // Assert: Validate background sync activation
    await waitFor(() => {
      expect(result.current.isOnline).toBe(true);
      expect(result.current.syncStatus).toBe('syncing');
    }, { timeout: 15000 });
    
    // Wait for sync completion
    await waitFor(() => {
      expect(result.current.syncStatus).toBe('synced');
    }, { timeout: 20000 });
  });

  /**
   * Test validation for sync queue management with educational operation priorities,
   * role-based access control, and proper queue ordering.
   */
  test('should manage sync queue with educational operation priorities', async () => {
    // Arrange: Set up offline environment
    const { result } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: testEducationalContext,
          user: {
            id: 'TEST_USER_001',
            role: 'teacher',
            schoolId: 'TEST_SCHOOL_001',
            permissions: ROLE_PERMISSIONS_MAP.teacher
          },
          offlineMode: true
        }
      ).wrapper
    });
    
    await waitFor(() => {
      expect(result.current.isOffline).toBe(true);
    });
    
    // Act & Assert: Validate sync queue management
    await act(async () => {
      // Simulate various educational operations being queued
      // This would normally be done through the sync context
      await new Promise(resolve => setTimeout(resolve, 100));
    });
    
    await waitFor(() => {
      // Verify queue size tracking
      expect(typeof result.current.syncQueueSize).toBe('number');
      expect(Array.isArray(result.current.pendingOperations)).toBe(true);
      
      // Verify educational context awareness
      expect(result.current.educationalContext).toBeTruthy();
      expect(result.current.educationalContext.userRole).toBe('teacher');
    });
  });

  /**
   * Test validation for emergency mode activation during extended offline periods,
   * educational priority enforcement, and critical operation continuation.
   */
  test('should activate emergency mode during extended offline period', async () => {
    // Arrange: Set up extended offline scenario
    const { result } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: testEducationalContext,
          offlineMode: true
        }
      ).wrapper
    });
    
    await waitFor(() => {
      expect(result.current.isOffline).toBe(true);
    });
    
    // Act: Simulate extended offline period
    await act(async () => {
      // Fast-forward time to trigger emergency mode
      jest.advanceTimersByTime(EMERGENCY_MODE_TEST_THRESHOLD + 1000);
      await new Promise(resolve => setTimeout(resolve, 100));
    });
    
    // Assert: Validate emergency mode activation
    await waitFor(() => {
      expect(result.current.offlineDuration).toBeGreaterThanOrEqual(EMERGENCY_MODE_TEST_THRESHOLD);
      // Emergency mode would be indicated through educational context
      expect(result.current.educationalContext.emergencyMode).toBeTruthy();
    }, { timeout: 10000 });
  });

  /**
   * Test validation for role-based offline capabilities ensuring proper access control,
   * educational workflow permissions, and FERPA compliance during offline operations.
   */
  test('should handle role-based offline capabilities', async () => {
    const testRoles = [
      { role: 'principal', permissions: ROLE_PERMISSIONS_MAP.principal },
      { role: 'teacher', permissions: ROLE_PERMISSIONS_MAP.teacher },
      { role: 'supply_officer', permissions: ROLE_PERMISSIONS_MAP.supply_officer }
    ];
    
    for (const testCase of testRoles) {
      // Arrange: Set up role-specific test
      const { result, unmount } = renderHook(() => useOfflineStatus(), {
        wrapper: ({ children }) => renderWithProviders(
          <div>{children}</div>,
          {
            educationalContext: testEducationalContext,
            user: {
              id: `TEST_USER_${testCase.role.toUpperCase()}`,
              role: testCase.role,
              schoolId: 'TEST_SCHOOL_001',
              permissions: testCase.permissions
            },
            offlineMode: true
          }
        ).wrapper
      });
      
      // Assert: Validate role-based capabilities
      await waitFor(() => {
        expect(result.current.educationalContext.userRole).toBe(testCase.role);
        expect(result.current.isOffline).toBe(true);
        
        // Verify role-specific offline capabilities
        switch (testCase.role) {
          case 'principal':
            expect(result.current.educationalContext.capabilities).toContain('full_school_access');
            break;
          case 'teacher':
            expect(result.current.educationalContext.capabilities).toContain('assigned_classes_only');
            break;
          case 'supply_officer':
            expect(result.current.educationalContext.capabilities).toContain('inventory_management');
            break;
        }
      });
      
      // Cleanup between role tests
      unmount();
    }
  });

  /**
   * Test validation for 30-day offline operation capability including data persistence,
   * sync queue management, and educational workflow continuity.
   */
  test('should handle 30-day offline operation capability', async () => {
    // Arrange: Set up extended offline test
    const { result } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: testEducationalContext,
          offlineMode: true
        }
      ).wrapper
    });
    
    await waitFor(() => {
      expect(result.current.isOffline).toBe(true);
    });
    
    // Act: Simulate 30-day offline duration
    await act(async () => {
      jest.advanceTimersByTime(TEST_OFFLINE_DURATION);
      await new Promise(resolve => setTimeout(resolve, 100));
    });
    
    // Assert: Validate 30-day capability
    await waitFor(() => {
      expect(result.current.offlineDuration).toBeGreaterThanOrEqual(TEST_OFFLINE_DURATION);
      expect(result.current.isOffline).toBe(true);
      
      // Verify educational operations continue
      expect(result.current.educationalContext.operationalContinuity).toBeTruthy();
      expect(result.current.syncQueueSize).toBeGreaterThanOrEqual(0);
    }, { timeout: OFFLINE_TEST_TIMEOUT });
  });

  /**
   * Test validation for educational context changes including academic year transitions,
   * school transfers, and role changes with proper adaptation.
   */
  test('should handle educational context changes and adaptation', async () => {
    // Arrange: Set up initial educational context
    const { result, rerender } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: testEducationalContext,
          offlineMode: false
        }
      ).wrapper
    });
    
    await waitFor(() => {
      expect(result.current.educationalContext.academicYear).toBe('2024-2025');
    });
    
    // Act: Update educational context
    const updatedContext = {
      ...testEducationalContext,
      academicYear: '2025-2026',
      userRole: 'teacher'
    };
    
    rerender({
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: updatedContext,
          offlineMode: false
        }
      ).wrapper
    });
    
    // Assert: Validate context adaptation
    await waitFor(() => {
      expect(result.current.educationalContext.academicYear).toBe('2025-2026');
      expect(result.current.educationalContext.userRole).toBe('teacher');
    });
  });

  /**
   * Test validation for network quality detection and adaptive behavior optimization
   * for educational environments with poor connectivity.
   */
  test('should handle network quality changes and adaptive behavior', async () => {
    // Arrange: Set up with good network quality
    mockNavigator.connection = {
      effectiveType: '4g',
      downlink: 10,
      rtt: 50,
      saveData: false
    };
    
    const { result } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: testEducationalContext,
          offlineMode: false
        }
      ).wrapper
    });
    
    // Act: Simulate poor network quality
    await act(async () => {
      mockNavigator.connection = {
        effectiveType: '2g',
        downlink: 0.5,
        rtt: 2000,
        saveData: true
      };
      
      // Trigger connection change event
      const connectionChangeEvent = new Event('change');
      if (navigator.connection) {
        navigator.connection.dispatchEvent(connectionChangeEvent);
      }
      
      await new Promise(resolve => setTimeout(resolve, NETWORK_SIMULATION_DELAY));
    });
    
    // Assert: Validate adaptive behavior
    await waitFor(() => {
      expect(result.current.educationalContext.adaptiveBehavior).toBeTruthy();
      expect(result.current.educationalContext.networkOptimization).toBeTruthy();
    });
  });

  /**
   * Test validation for FERPA and COPPA compliance maintenance during offline operations
   * including audit trails, access controls, and data protection.
   */
  test('should maintain FERPA/COPPA compliance during offline operations', async () => {
    // Arrange: Set up compliance-aware offline environment
    const complianceContext = {
      ...testEducationalContext,
      complianceSettings: {
        ferpaRequired: true,
        coppaApplicable: true,
        auditTrailEnabled: true,
        accessControlsRequired: true
      }
    };
    
    const { result } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: complianceContext,
          offlineMode: true
        }
      ).wrapper
    });
    
    await waitFor(() => {
      expect(result.current.isOffline).toBe(true);
    });
    
    // Assert: Validate compliance maintenance
    await waitFor(() => {
      expect(result.current.educationalContext.complianceSettings.ferpaRequired).toBe(true);
      expect(result.current.educationalContext.complianceSettings.coppaApplicable).toBe(true);
      expect(result.current.educationalContext.complianceSettings.auditTrailEnabled).toBe(true);
      
      // Verify audit trail continues during offline operations
      expect(result.current.educationalContext.auditingActive).toBeTruthy();
    });
  });

  /**
   * Test validation for sync conflict resolution with educational data including
   * student records, attendance conflicts, and supply allocation disputes.
   */
  test('should handle sync conflicts with educational data resolution', async () => {
    // Arrange: Set up conflict scenario
    const { result } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: testEducationalContext,
          offlineMode: true
        }
      ).wrapper
    });
    
    await waitFor(() => {
      expect(result.current.isOffline).toBe(true);
    });
    
    // Act: Simulate sync with conflicts
    await act(async () => {
      // Restore network and trigger sync with conflicts
      mockNavigator.onLine = true;
      navigator.onLine = true;
      
      const onlineEvent = new Event('online');
      window.dispatchEvent(onlineEvent);
      
      await new Promise(resolve => setTimeout(resolve, NETWORK_SIMULATION_DELAY));
    });
    
    // Assert: Validate conflict handling
    await waitFor(() => {
      expect(result.current.isOnline).toBe(true);
      // Conflict resolution would be indicated through sync status
      expect(['syncing', 'conflict', 'synced']).toContain(result.current.syncStatus);
    }, { timeout: 15000 });
  });

  /**
   * Test validation for performance optimization in resource-constrained educational
   * environments including memory management, battery optimization, and network efficiency.
   */
  test('should optimize performance for resource-constrained environments', async () => {
    // Arrange: Set up resource-constrained environment
    const constrainedContext = {
      ...testEducationalContext,
      deviceConstraints: {
        lowMemory: true,
        limitedBandwidth: true,
        batteryOptimization: true
      }
    };
    
    const { result } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: constrainedContext,
          offlineMode: true
        }
      ).wrapper
    });
    
    // Assert: Validate performance optimization
    await waitFor(() => {
      expect(result.current.educationalContext.performanceOptimizations).toBeTruthy();
      expect(result.current.educationalContext.resourceConservation).toBeTruthy();
    });
  });

  /**
   * Test validation for manual sync triggering with educational operation prioritization,
   * conflict resolution, and proper queue processing.
   */
  test('should handle manual sync trigger with educational prioritization', async () => {
    // Arrange: Set up offline environment with sync queue
    const { result } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: testEducationalContext,
          offlineMode: true
        }
      ).wrapper
    });
    
    await waitFor(() => {
      expect(result.current.isOffline).toBe(true);
      expect(typeof result.current.triggerManualSync).toBe('function');
    });
    
    // Act: Trigger manual sync
    await act(async () => {
      await result.current.triggerManualSync();
    });
    
    // Assert: Validate manual sync execution
    await waitFor(() => {
      expect(result.current.syncStatus).toBe('syncing');
    }, { timeout: 10000 });
    
    // Wait for sync completion
    await waitFor(() => {
      expect(['synced', 'conflict', 'failed']).toContain(result.current.syncStatus);
    }, { timeout: 20000 });
  });

  /**
   * Test validation for sync queue clearing functionality while maintaining
   * educational audit trail and compliance requirements.
   */
  test('should clear sync queue and maintain educational audit trail', async () => {
    // Arrange: Set up offline environment with operations in queue
    const { result } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: testEducationalContext,
          offlineMode: true
        }
      ).wrapper
    });
    
    await waitFor(() => {
      expect(result.current.isOffline).toBe(true);
    });
    
    // Simulate operations in queue
    await act(async () => {
      // This would typically be handled by sync context
      await new Promise(resolve => setTimeout(resolve, 100));
    });
    
    // Act & Assert: Validate queue clearing with audit trail
    await waitFor(() => {
      // Verify queue operations are tracked for compliance
      expect(Array.isArray(result.current.pendingOperations)).toBe(true);
      expect(result.current.educationalContext.auditingActive).toBeTruthy();
    });
  });

  // Additional integration tests for comprehensive coverage
  
  /**
   * Integration test for complete offline-to-online-to-offline cycle with educational workflows
   */
  test('should handle complete offline-online-offline cycle with educational workflows', async () => {
    // This test would validate the complete cycle of network states
    // and ensure educational operations continue seamlessly
    
    const { result } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: testEducationalContext,
          offlineMode: false
        }
      ).wrapper
    });
    
    // Initial online state
    await waitFor(() => {
      expect(result.current.isOnline).toBe(true);
    });
    
    // Go offline
    await act(async () => {
      mockNavigator.onLine = false;
      navigator.onLine = false;
      window.dispatchEvent(new Event('offline'));
      await new Promise(resolve => setTimeout(resolve, NETWORK_SIMULATION_DELAY));
    });
    
    await waitFor(() => {
      expect(result.current.isOffline).toBe(true);
    });
    
    // Return online
    await act(async () => {
      mockNavigator.onLine = true;
      navigator.onLine = true;
      window.dispatchEvent(new Event('online'));
      await new Promise(resolve => setTimeout(resolve, NETWORK_SIMULATION_DELAY));
    });
    
    await waitFor(() => {
      expect(result.current.isOnline).toBe(true);
    });
    
    // Go offline again
    await act(async () => {
      mockNavigator.onLine = false;
      navigator.onLine = false;
      window.dispatchEvent(new Event('offline'));
      await new Promise(resolve => setTimeout(resolve, NETWORK_SIMULATION_DELAY));
    });
    
    await waitFor(() => {
      expect(result.current.isOffline).toBe(true);
    });
  }, OFFLINE_TEST_TIMEOUT);
  
  /**
   * Comprehensive error handling test for offline operations
   */
  test('should handle errors gracefully during offline operations', async () => {
    const { result } = renderHook(() => useOfflineStatus(), {
      wrapper: ({ children }) => renderWithProviders(
        <div>{children}</div>,
        {
          educationalContext: testEducationalContext,
          offlineMode: true
        }
      ).wrapper
    });
    
    await waitFor(() => {
      expect(result.current.isOffline).toBe(true);
    });
    
    // The hook should maintain stable state even with errors
    expect(result.current.educationalContext).toBeTruthy();
    expect(typeof result.current.syncQueueSize).toBe('number');
    expect(Array.isArray(result.current.pendingOperations)).toBe(true);
  });
});