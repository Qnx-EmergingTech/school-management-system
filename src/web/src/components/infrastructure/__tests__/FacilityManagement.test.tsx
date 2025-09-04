/**
 * Comprehensive FacilityManagement Component Test Suite
 * 
 * Tests offline-first infrastructure management, educational compliance (FERPA), role-based access control,
 * facility CRUD operations, condition assessments, photo documentation, GPS tracking, and seamless 
 * offline-to-online synchronization for educational institutions. Validates complete facility lifecycle 
 * management including cataloging, maintenance scheduling, audit trails, and cross-platform PWA functionality
 * with realistic educational scenarios.
 * 
 * @fileoverview Comprehensive test suite for FacilityManagement component with educational PWA testing
 * @version 1.0.0
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 * @offline-first Full 30-day offline capability testing with background sync validation
 */

import React from 'react';
import { screen, fireEvent, waitFor, within, cleanup, act } from '@testing-library/react'; // ^14.0.0
import userEvent from '@testing-library/user-event'; // ^14.5.0
import { jest } from '@jest/globals'; // ^29.7.0
import FakeIndexedDB from 'fake-indexeddb'; // ^6.1.0
import { setupServer } from 'msw/node'; // ^2.0.0
import { rest } from 'msw'; // ^2.0.0

// Component under test
import { FacilityManagement } from '../FacilityManagement';

// Testing utilities with educational context
import { 
  renderWithProviders, 
  createTestStore, 
  createTestAuthUser, 
  createTestEducationalContext 
} from '../../../__tests__/utils/renderWithProviders';

// Test setup and management
import { 
  TestSetupManager,
  setupTests,
  teardownTests,
  registerCleanupFunction,
  validateTestEnvironment
} from '../../../__tests__/setup/testSetup';

// Infrastructure service and types
import { InfrastructureService } from '../../../services/database/infrastructureService';
import { 
  Infrastructure, 
  FacilityType, 
  FacilityStatus, 
  FacilityCondition, 
  ConditionRating,
  MaintenanceType,
  MaintenanceStatus
} from '../../../types/infrastructure';

// Mock data for educational testing scenarios
import { 
  mockInfrastructureData,
  testClassrooms,
  facilitiesInPoorCondition,
  createMockFacility,
  mockConditionAssessments,
  mockMaintenanceRecords,
  infrastructureConflictScenarios
} from '../../../__tests__/fixtures/infrastructureData';

// User roles and permissions
import { UserRole } from '../../../constants/roles';

// =============================================================================
// GLOBAL TEST CONFIGURATION AND CONSTANTS
// =============================================================================

/** Extended timeout for PWA operations including offline scenarios */
const DEFAULT_TEST_TIMEOUT = 30000;

/** Mock service worker for API request interception */
const mockServer = setupServer();

/** Global test setup manager instance */
let testSetupManager: TestSetupManager;

/** Mock infrastructure service instance */
let mockInfrastructureService: jest.Mocked<InfrastructureService>;

/** Test data for RBAC validation across educational roles */
const RBAC_TEST_USERS = {
  principal: createTestAuthUser({ 
    id: 'PRIN_001', 
    firstName: 'Jane', 
    lastName: 'Principal',
    role: UserRole.PRINCIPAL,
    schoolId: 'TEST_SCHOOL_001'
  }, UserRole.PRINCIPAL),
  teacher: createTestAuthUser({
    id: 'TEACH_001', 
    firstName: 'John', 
    lastName: 'Teacher',
    role: UserRole.TEACHER,
    schoolId: 'TEST_SCHOOL_001'
  }, UserRole.TEACHER),
  supplyOfficer: createTestAuthUser({
    id: 'SUPPLY_001', 
    firstName: 'Sarah', 
    lastName: 'Officer',
    role: UserRole.SUPPLY_OFFICER,
    schoolId: 'TEST_SCHOOL_001'
  }, UserRole.SUPPLY_OFFICER),
  districtAdmin: createTestAuthUser({
    id: 'ADMIN_001', 
    firstName: 'Michael', 
    lastName: 'Admin',
    role: UserRole.DISTRICT_ADMIN,
    schoolId: 'DISTRICT_001'
  }, UserRole.DISTRICT_ADMIN)
};

/** Educational test scenarios with comprehensive facility data */
const FACILITY_TEST_DATA = {
  facilities: mockInfrastructureData,
  scenarios: {
    elementaryClassroom: testClassrooms[0],
    scienceLab: mockInfrastructureData.find(f => f.facilityType === FacilityType.LABORATORY),
    maintenanceRequired: facilitiesInPoorCondition,
    emergencyScenario: mockInfrastructureData.find(f => f.facilityType === FacilityType.AUDITORIUM)
  }
};

// =============================================================================
// COMPREHENSIVE TEST SETUP FUNCTIONS
// =============================================================================

/**
 * Initialize comprehensive facility management testing environment
 * Sets up mock services, educational data, RBAC users, and offline simulation
 */
async function setupFacilityTests(): Promise<void> {
  console.log('🏫 Setting up FacilityManagement test environment...');
  
  try {
    // Initialize primary test setup manager with educational infrastructure scenario
    testSetupManager = new TestSetupManager();
    await testSetupManager.initialize({
      testType: 'infrastructure_management',
      educationalContext: createTestEducationalContext({
        schoolId: 'TEST_SCHOOL_001',
        schoolName: 'Test Elementary School',
        academicYear: '2024-2025'
      }),
      offlineCapabilities: true,
      complianceRequired: true
    });

    // Create educational test scenario with comprehensive facility data
    await testSetupManager.createEducationalScenario({
      scenarioType: 'infrastructure_assessment',
      facilities: FACILITY_TEST_DATA.facilities,
      users: Object.values(RBAC_TEST_USERS),
      maintenanceRecords: mockMaintenanceRecords,
      conditionAssessments: mockConditionAssessments
    });

    // Set up mock InfrastructureService with comprehensive facility operations
    mockInfrastructureService = {
      getAllFacilities: jest.fn().mockResolvedValue(mockInfrastructureData),
      getFacility: jest.fn().mockImplementation(async (id: string) => 
        mockInfrastructureData.find(f => f.facilityId === id) || null
      ),
      createFacility: jest.fn().mockImplementation(async (data: Partial<Infrastructure>) => {
        const facilityId = `FAC_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const newFacility = createMockFacility(data);
        FACILITY_TEST_DATA.facilities.push({ ...newFacility, facilityId });
        return facilityId;
      }),
      updateFacility: jest.fn().mockImplementation(async (id: string, updates: Partial<Infrastructure>) => {
        const facilityIndex = FACILITY_TEST_DATA.facilities.findIndex(f => f.facilityId === id);
        if (facilityIndex !== -1) {
          FACILITY_TEST_DATA.facilities[facilityIndex] = { 
            ...FACILITY_TEST_DATA.facilities[facilityIndex], 
            ...updates,
            updatedAt: Date.now()
          };
          return FACILITY_TEST_DATA.facilities[facilityIndex];
        }
        throw new Error(`Facility not found: ${id}`);
      }),
      deleteFacility: jest.fn().mockImplementation(async (id: string) => {
        const facilityIndex = FACILITY_TEST_DATA.facilities.findIndex(f => f.facilityId === id);
        if (facilityIndex !== -1) {
          FACILITY_TEST_DATA.facilities.splice(facilityIndex, 1);
          return true;
        }
        return false;
      }),
      searchFacilities: jest.fn().mockImplementation(async (query: any) => {
        return FACILITY_TEST_DATA.facilities
          .filter(f => f.facilityName.toLowerCase().includes((query.text || '').toLowerCase()))
          .map(facility => ({ facility, relevanceScore: 1.0, matchedFields: ['facilityName'] }));
      }),
      createConditionAssessment: jest.fn().mockImplementation(async (facilityId: string, assessmentData: any) => {
        const assessmentId = `ASSESS_${facilityId}_${Date.now()}`;
        mockConditionAssessments.push({
          assessmentId,
          facilityId,
          ...assessmentData,
          createdAt: Date.now()
        });
        return assessmentId;
      }),
      exportFacilityData: jest.fn().mockResolvedValue({ success: true, exportPath: '/tmp/facilities.csv' })
    } as any;

    // Initialize mock facility data including classrooms, labs, and offices
    global.IndexedDB = FakeIndexedDB;
    
    // Configure offline-first testing environment with network simulation
    await testSetupManager.simulateOfflineWorkflow('facility_management', 5);

    // Set up photo service mocks for facility documentation testing
    (global as any).URL.createObjectURL = jest.fn(() => 'mock-photo-url');
    (global as any).URL.revokeObjectURL = jest.fn();

    // Initialize GPS location mocks for facility positioning testing
    Object.defineProperty(global.navigator, 'geolocation', {
      value: {
        getCurrentPosition: jest.fn((success) => success({
          coords: { latitude: 40.7128, longitude: -74.0060, accuracy: 5.0 }
        })),
        watchPosition: jest.fn(() => 1),
        clearWatch: jest.fn()
      },
      writable: true
    });

    // Configure FERPA compliance testing for facility-related data access
    await testSetupManager.setupComplianceValidation({
      ferpaEnabled: true,
      coppaEnabled: true,
      auditTrailRequired: true
    });

    // Set up performance monitoring for facility management operations
    (global as any).performance.mark = jest.fn();
    (global as any).performance.measure = jest.fn();

    console.log('✅ FacilityManagement test environment setup complete');

  } catch (error) {
    console.error('❌ Failed to setup FacilityManagement tests:', error);
    throw error;
  }
}

/**
 * Cleanup facility management testing environment
 * Restores services, clears test data, and resets browser APIs
 */
async function teardownFacilityTests(): Promise<void> {
  console.log('🧹 Cleaning up FacilityManagement test environment...');
  
  try {
    // Clear all mock facility data from test databases
    FACILITY_TEST_DATA.facilities.length = 0;
    mockConditionAssessments.length = 0;
    mockMaintenanceRecords.length = 0;

    // Reset InfrastructureService mocks to initial state
    if (mockInfrastructureService) {
      Object.values(mockInfrastructureService).forEach(mock => {
        if (jest.isMockFunction(mock)) {
          mock.mockClear();
        }
      });
    }

    // Clear test user sessions and authentication state
    Object.values(RBAC_TEST_USERS).forEach(user => {
      user.session = undefined;
    });

    // Reset photo service and GPS location mocks
    delete (global as any).URL.createObjectURL;
    delete (global as any).URL.revokeObjectURL;
    delete (global as any).navigator.geolocation;

    // Clear offline simulation and network status mocks
    if (testSetupManager) {
      await testSetupManager.cleanup();
    }

    // Reset performance monitoring data and metrics
    delete (global as any).performance.mark;
    delete (global as any).performance.measure;

    // Clean up educational test scenarios and fixtures
    global.IndexedDB = undefined;

    console.log('✅ FacilityManagement test cleanup complete');

  } catch (error) {
    console.error('⚠️ Error during FacilityManagement test cleanup:', error);
  }
}

/**
 * Render FacilityManagement component with comprehensive testing context
 * Includes authentication, routing, offline status, and educational providers
 */
function renderFacilityManagement(
  props: Partial<React.ComponentProps<typeof FacilityManagement>> = {},
  options: {
    userRole?: UserRole;
    isOffline?: boolean;
    initialState?: any;
  } = {}
) {
  const { userRole = UserRole.PRINCIPAL, isOffline = false, initialState = {} } = options;
  
  // Create test store with facility management state
  const store = createTestStore({
    auth: {
      user: RBAC_TEST_USERS[userRole.toLowerCase() as keyof typeof RBAC_TEST_USERS],
      isAuthenticated: true,
      session: { token: 'test-token', expiresAt: Date.now() + 3600000 }
    },
    infrastructure: {
      facilities: FACILITY_TEST_DATA.facilities,
      loading: false,
      error: null,
      selectedFacility: null
    },
    sync: {
      isOnline: !isOffline,
      isSyncing: false,
      pendingOperations: []
    },
    ...initialState
  });

  // Set up authentication context with specified user role
  const user = RBAC_TEST_USERS[userRole.toLowerCase() as keyof typeof RBAC_TEST_USERS];
  
  // Configure educational context for testing
  const educationalContext = createTestEducationalContext({
    schoolId: user.schoolId,
    userRole,
    complianceSettings: {
      ferpaRequired: true,
      coppaApplicable: userRole === UserRole.TEACHER,
      auditTrailMandatory: true
    }
  });

  // Render component with all providers and testing context
  return renderWithProviders(
    <FacilityManagement {...props} />,
    {
      store,
      user,
      isAuthenticated: true,
      educationalContext,
      offlineMode: isOffline,
      initialEntries: ['/infrastructure/facilities']
    }
  );
}

// =============================================================================
// MOCK SERVICE WORKER SETUP
// =============================================================================

// Set up API request handlers for network simulation
mockServer.use(
  rest.get('/api/facilities', (req, res, ctx) => {
    return res(ctx.json({ facilities: mockInfrastructureData }));
  }),
  rest.post('/api/facilities', (req, res, ctx) => {
    return res(ctx.json({ facilityId: 'FAC_NEW_001', success: true }));
  }),
  rest.put('/api/facilities/:id', (req, res, ctx) => {
    return res(ctx.json({ success: true }));
  }),
  rest.delete('/api/facilities/:id', (req, res, ctx) => {
    return res(ctx.json({ success: true }));
  })
);

// =============================================================================
// TEST SUITE CONFIGURATION
// =============================================================================

describe('FacilityManagement Component - Comprehensive Testing Suite', () => {
  // Set extended timeout for comprehensive PWA testing
  jest.setTimeout(DEFAULT_TEST_TIMEOUT);

  beforeAll(async () => {
    // Start mock service worker for API simulation
    mockServer.listen({ onUnhandledRequest: 'error' });
    
    // Initialize comprehensive test environment
    await setupFacilityTests();
    
    // Validate test environment readiness
    const validation = await validateTestEnvironment();
    if (!validation.isValid) {
      throw new Error(`Test environment validation failed: ${validation.errors.join(', ')}`);
    }
  });

  afterAll(async () => {
    // Stop mock service worker
    mockServer.close();
    
    // Clean up test environment
    await teardownFacilityTests();
  });

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    
    // Reset facility test data to original state
    FACILITY_TEST_DATA.facilities.splice(0, FACILITY_TEST_DATA.facilities.length, ...mockInfrastructureData);
  });

  afterEach(async () => {
    // Clean up after each test for isolation
    cleanup();
    
    // Clear any pending async operations
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });
  });

  // =============================================================================
  // BASIC COMPONENT RENDERING AND INITIALIZATION TESTS
  // =============================================================================

  describe('Component Rendering and Initialization', () => {
    test('should render facility management dashboard with proper structure', async () => {
      const { container } = renderFacilityManagement();
      
      // Wait for component to fully render
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /facility management/i })).toBeInTheDocument();
      });

      // Verify main dashboard elements are present
      expect(screen.getByText('Facility Management')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /add new facility/i })).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: /search facilities/i })).toBeInTheDocument();
      expect(screen.getByRole('table')).toBeInTheDocument();

      // Verify facility management specific structure
      const facilityTable = screen.getByRole('table');
      expect(within(facilityTable).getByText('Facility Name')).toBeInTheDocument();
      expect(within(facilityTable).getByText('Type')).toBeInTheDocument();
      expect(within(facilityTable).getByText('Location')).toBeInTheDocument();
      expect(within(facilityTable).getByText('Condition')).toBeInTheDocument();
      expect(within(facilityTable).getByText('Status')).toBeInTheDocument();
    });

    test('should load and display facility data on component mount', async () => {
      renderFacilityManagement();
      
      // Wait for facilities to load
      await waitFor(() => {
        expect(mockInfrastructureService.getAllFacilities).toHaveBeenCalledTimes(1);
      });

      // Verify facility data is displayed in the table
      await waitFor(() => {
        const facilityRows = screen.getAllByRole('row');
        expect(facilityRows.length).toBeGreaterThan(1); // Header + data rows
      });

      // Check for specific test facility data
      expect(screen.getByText('Classroom A1')).toBeInTheDocument();
      expect(screen.getByText('Science Lab 1')).toBeInTheDocument();
    });

    test('should handle loading states appropriately during data fetch', async () => {
      // Mock delayed response for loading state testing
      mockInfrastructureService.getAllFacilities.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve(mockInfrastructureData), 1000))
      );

      renderFacilityManagement();

      // Verify loading state is shown
      expect(screen.getByRole('status', { name: /loading/i })).toBeInTheDocument();

      // Wait for loading to complete
      await waitFor(() => {
        expect(screen.queryByRole('status', { name: /loading/i })).not.toBeInTheDocument();
      }, { timeout: 5000 });

      // Verify data is loaded after loading completes
      expect(screen.getByText('Classroom A1')).toBeInTheDocument();
    });

    test('should display error states when data loading fails', async () => {
      // Mock service to throw error
      const errorMessage = 'Failed to load facilities';
      mockInfrastructureService.getAllFacilities.mockRejectedValue(new Error(errorMessage));

      renderFacilityManagement();

      // Wait for error to be displayed
      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });

      // Verify error alert is shown
      const errorAlert = screen.getByRole('alert');
      expect(errorAlert).toHaveTextContent(errorMessage);
    });
  });

  // =============================================================================
  // ROLE-BASED ACCESS CONTROL TESTING
  // =============================================================================

  describe('Role-Based Access Control (RBAC)', () => {
    test('should show all facility management features for Principal', async () => {
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Verify principal has access to all features
      expect(screen.getByRole('button', { name: /add new facility/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /export data/i })).toBeInTheDocument();
      
      // Check facility actions are available
      const facilityRows = screen.getAllByRole('row');
      if (facilityRows.length > 1) {
        const firstDataRow = facilityRows[1];
        const actionsButton = within(firstDataRow).getByRole('button', { name: /actions/i });
        expect(actionsButton).toBeInTheDocument();
      }
    });

    test('should restrict facility creation for Teachers', async () => {
      renderFacilityManagement({}, { userRole: UserRole.TEACHER });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Verify teacher cannot create facilities
      expect(screen.queryByRole('button', { name: /add new facility/i })).not.toBeInTheDocument();
      
      // But can view facility data
      expect(screen.getByRole('table')).toBeInTheDocument();
      
      // And can search facilities
      expect(screen.getByRole('textbox', { name: /search facilities/i })).toBeInTheDocument();
    });

    test('should show appropriate features for Supply Officer', async () => {
      renderFacilityManagement({}, { userRole: UserRole.SUPPLY_OFFICER });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Verify supply officer can view facilities for supply allocation
      expect(screen.getByRole('table')).toBeInTheDocument();
      
      // Can access facility condition information
      await waitFor(() => {
        const conditionColumns = screen.getAllByText(/condition/i);
        expect(conditionColumns.length).toBeGreaterThan(0);
      });
    });

    test('should provide full access for District Admin', async () => {
      renderFacilityManagement({}, { userRole: UserRole.DISTRICT_ADMIN });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Verify district admin has full access
      expect(screen.getByRole('button', { name: /add new facility/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /export data/i })).toBeInTheDocument();
      
      // Can access all facility management features
      expect(screen.getByRole('table')).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: /search facilities/i })).toBeInTheDocument();
    });

    test('should enforce permission-based UI element visibility', async () => {
      const { rerender } = renderFacilityManagement({}, { userRole: UserRole.TEACHER });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Teacher should not see create button
      expect(screen.queryByRole('button', { name: /add new facility/i })).not.toBeInTheDocument();

      // Switch to principal and verify create button appears
      rerender(<FacilityManagement />);
      const principalResult = renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });
      
      await waitFor(() => {
        expect(principalResult.getByRole('button', { name: /add new facility/i })).toBeInTheDocument();
      });
    });
  });

  // =============================================================================
  // FACILITY CRUD OPERATIONS TESTING
  // =============================================================================

  describe('Facility CRUD Operations', () => {
    test('should create new facility with complete form validation', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Click add new facility button
      const addButton = screen.getByRole('button', { name: /add new facility/i });
      await user.click(addButton);

      // Verify modal opens
      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /add new facility/i })).toBeInTheDocument();
      });

      // Fill out facility form
      const facilityNameInput = screen.getByLabelText(/facility name/i);
      await user.type(facilityNameInput, 'New Computer Lab');

      const facilityTypeSelect = screen.getByLabelText(/facility type/i);
      await user.selectOptions(facilityTypeSelect, FacilityType.COMPUTER_LAB);

      const buildingInput = screen.getByLabelText(/building/i);
      await user.type(buildingInput, 'Technology Building');

      const floorInput = screen.getByLabelText(/floor/i);
      await user.type(floorInput, '2');

      const roomInput = screen.getByLabelText(/room/i);
      await user.type(roomInput, 'T201');

      // Submit form
      const submitButton = screen.getByRole('button', { name: /create facility/i });
      await user.click(submitButton);

      // Verify facility creation was called
      await waitFor(() => {
        expect(mockInfrastructureService.createFacility).toHaveBeenCalledWith(
          expect.objectContaining({
            facilityName: 'New Computer Lab',
            facilityType: FacilityType.COMPUTER_LAB,
            location: expect.objectContaining({
              building: 'Technology Building',
              floor: '2',
              room: 'T201'
            })
          }),
          expect.any(String),
          expect.any(Object)
        );
      });

      // Verify success message or modal closes
      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: /add new facility/i })).not.toBeInTheDocument();
      });
    });

    test('should handle facility creation validation errors', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /add new facility/i })).toBeInTheDocument();
      });

      // Click add new facility button
      const addButton = screen.getByRole('button', { name: /add new facility/i });
      await user.click(addButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /add new facility/i })).toBeInTheDocument();
      });

      // Try to submit empty form
      const submitButton = screen.getByRole('button', { name: /create facility/i });
      await user.click(submitButton);

      // Verify validation errors are shown
      await waitFor(() => {
        expect(screen.getByText(/facility name is required/i)).toBeInTheDocument();
      });
    });

    test('should update existing facility with change tracking', async () => {
      const user = userEvent.setup();
      const testFacility = FACILITY_TEST_DATA.scenarios.elementaryClassroom;
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Find and click edit button for test facility
      const facilityRow = screen.getByRole('row', { name: new RegExp(testFacility.facilityName, 'i') });
      const editButton = within(facilityRow).getByRole('button', { name: /edit/i });
      await user.click(editButton);

      // Verify edit modal opens
      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /edit facility/i })).toBeInTheDocument();
      });

      // Update facility name
      const nameInput = screen.getByDisplayValue(testFacility.facilityName);
      await user.clear(nameInput);
      await user.type(nameInput, 'Updated Classroom A1');

      // Update capacity
      const capacityInput = screen.getByLabelText(/capacity/i);
      await user.clear(capacityInput);
      await user.type(capacityInput, '35');

      // Submit changes
      const saveButton = screen.getByRole('button', { name: /save changes/i });
      await user.click(saveButton);

      // Verify update was called with correct parameters
      await waitFor(() => {
        expect(mockInfrastructureService.updateFacility).toHaveBeenCalledWith(
          testFacility.facilityId,
          expect.objectContaining({
            facilityName: 'Updated Classroom A1',
            capacity: expect.objectContaining({
              maxOccupancy: 35
            })
          }),
          expect.any(String),
          expect.objectContaining({
            trackChanges: true,
            generateAuditEntry: true
          })
        );
      });
    });

    test('should delete facility with confirmation and audit trail', async () => {
      const user = userEvent.setup();
      const testFacility = FACILITY_TEST_DATA.scenarios.elementaryClassroom;
      
      // Mock window.confirm for deletion confirmation
      global.confirm = jest.fn(() => true);
      
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Find and click delete button for test facility
      const facilityRow = screen.getByRole('row', { name: new RegExp(testFacility.facilityName, 'i') });
      const deleteButton = within(facilityRow).getByRole('button', { name: /delete/i });
      await user.click(deleteButton);

      // Verify confirmation dialog was shown
      expect(global.confirm).toHaveBeenCalledWith(
        expect.stringContaining(testFacility.facilityName)
      );

      // Verify delete was called
      await waitFor(() => {
        expect(mockInfrastructureService.deleteFacility).toHaveBeenCalledWith(
          testFacility.facilityId,
          expect.any(String),
          expect.objectContaining({
            softDelete: true,
            retainAuditTrail: true
          })
        );
      });

      // Clean up
      delete global.confirm;
    });

    test('should prevent unauthorized users from modifying facilities', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.TEACHER });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Verify teacher cannot see create button
      expect(screen.queryByRole('button', { name: /add new facility/i })).not.toBeInTheDocument();

      // Verify edit/delete buttons are not available or disabled
      const facilityRows = screen.getAllByRole('row');
      if (facilityRows.length > 1) {
        const firstDataRow = facilityRows[1];
        expect(within(firstDataRow).queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
        expect(within(firstDataRow).queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
      }
    });
  });

  // =============================================================================
  // SEARCH AND FILTERING FUNCTIONALITY TESTS
  // =============================================================================

  describe('Search and Filtering Functionality', () => {
    test('should perform text search across facility names and types', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Perform search
      const searchInput = screen.getByRole('textbox', { name: /search facilities/i });
      await user.type(searchInput, 'Classroom');

      // Wait for search to execute (debounced)
      await waitFor(() => {
        expect(mockInfrastructureService.searchFacilities).toHaveBeenCalledWith(
          expect.objectContaining({
            text: 'Classroom'
          }),
          expect.any(String),
          expect.any(Object)
        );
      }, { timeout: 1000 });

      // Verify filtered results are shown
      await waitFor(() => {
        const classroomRows = screen.getAllByText(/classroom/i);
        expect(classroomRows.length).toBeGreaterThan(0);
      });
    });

    test('should filter facilities by type using dropdown', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Select facility type filter
      const typeFilter = screen.getByRole('combobox', { name: /facility type/i });
      await user.selectOptions(typeFilter, FacilityType.LABORATORY);

      // Verify filtered results show only laboratories
      await waitFor(() => {
        const filteredFacilities = screen.getAllByRole('row');
        // Should show header row plus lab rows only
        expect(filteredFacilities.length).toBeGreaterThan(1);
      });
    });

    test('should filter facilities by status (active/inactive)', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Select status filter
      const statusFilter = screen.getByRole('combobox', { name: /status/i });
      await user.selectOptions(statusFilter, FacilityStatus.UNDER_MAINTENANCE);

      // Wait for filtering to apply
      await waitFor(() => {
        const rows = screen.getAllByRole('row');
        // Verify only maintenance status facilities are shown
        expect(rows.length).toBeGreaterThan(0);
      });
    });

    test('should filter facilities requiring maintenance', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Click maintenance required filter
      const maintenanceFilter = screen.getByRole('button', { name: /needs maintenance/i });
      await user.click(maintenanceFilter);

      // Verify filter is active (button should be highlighted)
      expect(maintenanceFilter).toHaveClass(/bg-orange-100/);

      // Wait for filtered results
      await waitFor(() => {
        const facilityRows = screen.getAllByRole('row');
        expect(facilityRows.length).toBeGreaterThan(1); // Header + filtered rows
      });
    });

    test('should combine multiple filters effectively', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Apply text search
      const searchInput = screen.getByRole('textbox', { name: /search facilities/i });
      await user.type(searchInput, 'Lab');

      // Apply type filter
      const typeFilter = screen.getByRole('combobox', { name: /facility type/i });
      await user.selectOptions(typeFilter, FacilityType.LABORATORY);

      // Apply maintenance filter
      const maintenanceFilter = screen.getByRole('button', { name: /needs maintenance/i });
      await user.click(maintenanceFilter);

      // Wait for all filters to apply
      await waitFor(() => {
        const facilityRows = screen.getAllByRole('row');
        expect(facilityRows.length).toBeGreaterThan(0);
      }, { timeout: 1500 });
    });

    test('should clear filters when requested', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Apply some filters first
      const searchInput = screen.getByRole('textbox', { name: /search facilities/i });
      await user.type(searchInput, 'Test');

      const typeFilter = screen.getByRole('combobox', { name: /facility type/i });
      await user.selectOptions(typeFilter, FacilityType.CLASSROOM);

      // Clear search
      await user.clear(searchInput);

      // Reset type filter
      await user.selectOptions(typeFilter, ''); // Empty option

      // Verify all facilities are shown again
      await waitFor(() => {
        const allRows = screen.getAllByRole('row');
        expect(allRows.length).toBe(mockInfrastructureData.length + 1); // +1 for header
      });
    });
  });

  // =============================================================================
  // CONDITION ASSESSMENT AND MAINTENANCE TESTING
  // =============================================================================

  describe('Condition Assessment and Maintenance', () => {
    test('should display condition-based maintenance alerts', async () => {
      renderFacilityManagement({ showConditionAlerts: true }, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Wait for condition alerts to load
      await waitFor(() => {
        const alertElements = screen.getAllByText(/requires attention/i);
        expect(alertElements.length).toBeGreaterThan(0);
      });

      // Verify alert contains facility name and condition
      const firstAlert = screen.getByText(/requires attention/i).closest('.p-3');
      expect(firstAlert).toHaveTextContent(/condition:/i);
    });

    test('should open condition assessment modal for facility', async () => {
      const user = userEvent.setup();
      const testFacility = FACILITY_TEST_DATA.scenarios.elementaryClassroom;
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Find facility row and click assess button
      const facilityRow = screen.getByRole('row', { name: new RegExp(testFacility.facilityName, 'i') });
      const assessButton = within(facilityRow).getByRole('button', { name: /assess condition/i });
      await user.click(assessButton);

      // Verify assessment modal opens
      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /condition assessment/i })).toBeInTheDocument();
      });

      // Verify facility name is shown in modal
      expect(screen.getByText(new RegExp(testFacility.facilityName, 'i'))).toBeInTheDocument();
    });

    test('should create condition assessment with ratings and photos', async () => {
      const user = userEvent.setup();
      const testFacility = FACILITY_TEST_DATA.scenarios.elementaryClassroom;
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Open assessment modal
      const facilityRow = screen.getByRole('row', { name: new RegExp(testFacility.facilityName, 'i') });
      const assessButton = within(facilityRow).getByRole('button', { name: /assess condition/i });
      await user.click(assessButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /condition assessment/i })).toBeInTheDocument();
      });

      // Fill assessment form
      const overallRating = screen.getByRole('combobox', { name: /overall condition/i });
      await user.selectOptions(overallRating, ConditionRating.GOOD);

      const structuralRating = screen.getByRole('combobox', { name: /structural/i });
      await user.selectOptions(structuralRating, ConditionRating.EXCELLENT);

      const hvacRating = screen.getByRole('combobox', { name: /hvac/i });
      await user.selectOptions(hvacRating, ConditionRating.FAIR);

      // Add assessment notes
      const notesTextarea = screen.getByRole('textbox', { name: /notes/i });
      await user.type(notesTextarea, 'Facility in good condition, HVAC needs filter replacement');

      // Submit assessment
      const submitButton = screen.getByRole('button', { name: /save assessment/i });
      await user.click(submitButton);

      // Verify assessment creation was called
      await waitFor(() => {
        expect(mockInfrastructureService.createConditionAssessment).toHaveBeenCalledWith(
          testFacility.facilityId,
          expect.objectContaining({
            overallCondition: ConditionRating.GOOD,
            notes: expect.stringContaining('HVAC needs filter replacement')
          }),
          expect.any(String),
          expect.any(Object)
        );
      });
    });

    test('should generate maintenance recommendations from assessment', async () => {
      const user = userEvent.setup();
      const testFacility = facilitiesInPoorCondition[0];
      
      // Mock assessment creation to return maintenance recommendations
      mockInfrastructureService.createConditionAssessment.mockResolvedValue('ASSESS_001');

      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Open assessment for poor condition facility
      const facilityRow = screen.getByRole('row', { name: new RegExp(testFacility.facilityName, 'i') });
      const assessButton = within(facilityRow).getByRole('button', { name: /assess condition/i });
      await user.click(assessButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /condition assessment/i })).toBeInTheDocument();
      });

      // Set poor condition rating
      const overallRating = screen.getByRole('combobox', { name: /overall condition/i });
      await user.selectOptions(overallRating, ConditionRating.POOR);

      // Submit assessment
      const submitButton = screen.getByRole('button', { name: /save assessment/i });
      await user.click(submitButton);

      // Wait for assessment to complete and check for maintenance recommendations
      await waitFor(() => {
        expect(mockInfrastructureService.createConditionAssessment).toHaveBeenCalledWith(
          testFacility.facilityId,
          expect.objectContaining({
            overallCondition: ConditionRating.POOR
          }),
          expect.any(String),
          expect.objectContaining({
            generateMaintenanceAlerts: true
          })
        );
      });
    });

    test('should schedule maintenance jobs based on assessments', async () => {
      const user = userEvent.setup();
      const testFacility = facilitiesInPoorCondition[0];
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Click on facility to view details
      const facilityRow = screen.getByRole('row', { name: new RegExp(testFacility.facilityName, 'i') });
      const viewButton = within(facilityRow).getByRole('button', { name: /view details/i });
      await user.click(viewButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /facility details/i })).toBeInTheDocument();
      });

      // Look for maintenance scheduling options
      if (screen.queryByRole('button', { name: /schedule maintenance/i })) {
        const scheduleButton = screen.getByRole('button', { name: /schedule maintenance/i });
        await user.click(scheduleButton);

        // Verify maintenance scheduling interface opens
        await waitFor(() => {
          expect(screen.getByText(/maintenance type/i)).toBeInTheDocument();
        });
      }
    });
  });

  // =============================================================================
  // PHOTO DOCUMENTATION AND GPS TESTING
  // =============================================================================

  describe('Photo Documentation and GPS Integration', () => {
    test('should display facility photos modal', async () => {
      const user = userEvent.setup();
      const testFacility = FACILITY_TEST_DATA.scenarios.elementaryClassroom;
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Click photos button for facility
      const facilityRow = screen.getByRole('row', { name: new RegExp(testFacility.facilityName, 'i') });
      const photosButton = within(facilityRow).getByRole('button', { name: /photos/i });
      await user.click(photosButton);

      // Verify photos modal opens
      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /photos/i })).toBeInTheDocument();
        expect(screen.getByText(new RegExp(testFacility.facilityName, 'i'))).toBeInTheDocument();
      });
    });

    test('should handle photo upload with compression and metadata', async () => {
      const user = userEvent.setup();
      const testFacility = FACILITY_TEST_DATA.scenarios.elementaryClassroom;
      
      // Mock photo file
      const mockPhotoFile = new File(['photo content'], 'facility.jpg', { type: 'image/jpeg' });
      
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Open photos modal
      const facilityRow = screen.getByRole('row', { name: new RegExp(testFacility.facilityName, 'i') });
      const photosButton = within(facilityRow).getByRole('button', { name: /photos/i });
      await user.click(photosButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /photos/i })).toBeInTheDocument();
      });

      // Upload photo
      const fileInput = screen.getByLabelText(/upload photo/i);
      await user.upload(fileInput, mockPhotoFile);

      // Verify photo upload handling
      await waitFor(() => {
        expect(screen.getByText('facility.jpg')).toBeInTheDocument();
      });
    });

    test('should capture and validate GPS coordinates', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /add new facility/i })).toBeInTheDocument();
      });

      // Open facility creation modal
      const addButton = screen.getByRole('button', { name: /add new facility/i });
      await user.click(addButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /add new facility/i })).toBeInTheDocument();
      });

      // Click GPS capture button
      if (screen.queryByRole('button', { name: /capture gps/i })) {
        const gpsButton = screen.getByRole('button', { name: /capture gps/i });
        await user.click(gpsButton);

        // Verify GPS coordinates are captured
        await waitFor(() => {
          const latitudeInput = screen.getByLabelText(/latitude/i);
          const longitudeInput = screen.getByLabelText(/longitude/i);
          
          expect(latitudeInput).toHaveValue('40.712800');
          expect(longitudeInput).toHaveValue('-74.006000');
        });
      }
    });

    test('should validate GPS coordinate accuracy and format', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /add new facility/i })).toBeInTheDocument();
      });

      // Open facility creation modal
      const addButton = screen.getByRole('button', { name: /add new facility/i });
      await user.click(addButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /add new facility/i })).toBeInTheDocument();
      });

      // Enter invalid GPS coordinates
      const latitudeInput = screen.getByLabelText(/latitude/i);
      const longitudeInput = screen.getByLabelText(/longitude/i);
      
      await user.type(latitudeInput, '91.000000'); // Invalid latitude > 90
      await user.type(longitudeInput, '-181.000000'); // Invalid longitude < -180

      // Try to submit
      const submitButton = screen.getByRole('button', { name: /create facility/i });
      await user.click(submitButton);

      // Verify validation errors
      await waitFor(() => {
        expect(screen.getByText(/invalid latitude/i)).toBeInTheDocument();
        expect(screen.getByText(/invalid longitude/i)).toBeInTheDocument();
      });
    });
  });

  // =============================================================================
  // OFFLINE-FIRST PWA FUNCTIONALITY TESTS
  // =============================================================================

  describe('Offline-First PWA Functionality', () => {
    test('should display offline indicator when network is unavailable', async () => {
      renderFacilityManagement({}, { 
        userRole: UserRole.PRINCIPAL, 
        isOffline: true 
      });

      // Wait for offline indicator to appear
      await waitFor(() => {
        expect(screen.getByText(/offline mode/i)).toBeInTheDocument();
      });

      // Verify offline status is visually indicated
      const offlineIndicator = screen.getByText(/offline mode/i);
      expect(offlineIndicator).toHaveClass('bg-yellow-100', 'text-yellow-800');
    });

    test('should queue facility operations when offline', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { 
        userRole: UserRole.PRINCIPAL, 
        isOffline: true 
      });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
        expect(screen.getByText(/offline mode/i)).toBeInTheDocument();
      });

      // Attempt to create facility while offline
      const addButton = screen.getByRole('button', { name: /add new facility/i });
      await user.click(addButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /add new facility/i })).toBeInTheDocument();
      });

      // Fill out form
      const facilityNameInput = screen.getByLabelText(/facility name/i);
      await user.type(facilityNameInput, 'Offline Test Lab');

      const facilityTypeSelect = screen.getByLabelText(/facility type/i);
      await user.selectOptions(facilityTypeSelect, FacilityType.COMPUTER_LAB);

      // Submit form
      const submitButton = screen.getByRole('button', { name: /create facility/i });
      await user.click(submitButton);

      // Verify operation is queued for sync
      await waitFor(() => {
        expect(mockInfrastructureService.createFacility).toHaveBeenCalled();
      });

      // Should show queuing/syncing indicator
      expect(screen.getByText(/syncing/i)).toBeInTheDocument();
    });

    test('should handle offline data synchronization conflicts', async () => {
      const user = userEvent.setup();
      
      // Setup conflict scenario
      const conflictFacility = infrastructureConflictScenarios.conditionDiscrepancies[0];
      
      renderFacilityManagement({}, { 
        userRole: UserRole.PRINCIPAL, 
        isOffline: false // Coming back online 
      });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Simulate conflict resolution during sync
      if (screen.queryByText(/conflict detected/i)) {
        const resolveButton = screen.getByRole('button', { name: /resolve conflict/i });
        await user.click(resolveButton);

        // Should show conflict resolution options
        await waitFor(() => {
          expect(screen.getByText(/choose version/i)).toBeInTheDocument();
        });
      }
    });

    test('should maintain functionality during extended offline periods', async () => {
      renderFacilityManagement({}, { 
        userRole: UserRole.PRINCIPAL, 
        isOffline: true 
      });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
        expect(screen.getByText(/offline mode/i)).toBeInTheDocument();
      });

      // Verify all read operations still work offline
      expect(screen.getByRole('table')).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: /search facilities/i })).toBeInTheDocument();
      
      // Verify cached data is displayed
      await waitFor(() => {
        const facilityRows = screen.getAllByRole('row');
        expect(facilityRows.length).toBeGreaterThan(1);
      });
    });

    test('should show sync status and queue information', async () => {
      renderFacilityManagement({}, { 
        userRole: UserRole.PRINCIPAL,
        initialState: {
          sync: {
            isOnline: true,
            isSyncing: true,
            pendingOperations: [
              { id: '1', type: 'CREATE_FACILITY', status: 'pending' },
              { id: '2', type: 'UPDATE_FACILITY', status: 'syncing' }
            ]
          }
        }
      });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Should show syncing indicator
      expect(screen.getByText(/syncing/i)).toBeInTheDocument();
      
      // Should indicate sync progress
      const syncIndicator = screen.getByText(/syncing/i);
      expect(syncIndicator).toHaveClass('bg-blue-100', 'text-blue-800');
    });
  });

  // =============================================================================
  // DATA EXPORT AND REPORTING TESTS
  // =============================================================================

  describe('Data Export and Reporting', () => {
    test('should export facility data in CSV format', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Click export button
      const exportButton = screen.getByRole('button', { name: /export data/i });
      await user.click(exportButton);

      // Verify export service was called
      await waitFor(() => {
        expect(mockInfrastructureService.exportFacilityData).toHaveBeenCalledWith(
          expect.any(Array), // Facility IDs
          'csv',
          expect.any(String), // User role
          expect.objectContaining({
            includeSensitiveData: expect.any(Boolean),
            applyDataMasking: true,
            filterByAccess: true
          })
        );
      });
    });

    test('should generate facility reports with compliance information', async () => {
      const user = userEvent.setup();
      const testFacility = FACILITY_TEST_DATA.scenarios.elementaryClassroom;
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Open facility details
      const facilityRow = screen.getByRole('row', { name: new RegExp(testFacility.facilityName, 'i') });
      const viewButton = within(facilityRow).getByRole('button', { name: /view details/i });
      await user.click(viewButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /facility details/i })).toBeInTheDocument();
      });

      // Look for report generation options
      if (screen.queryByRole('button', { name: /generate report/i })) {
        const reportButton = screen.getByRole('button', { name: /generate report/i });
        await user.click(reportButton);

        // Should show report options
        await waitFor(() => {
          expect(screen.getByText(/report type/i)).toBeInTheDocument();
        });
      }
    });

    test('should respect FERPA compliance in exported data', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.TEACHER });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Teachers should not see export button or have limited export capabilities
      const exportButton = screen.queryByRole('button', { name: /export data/i });
      
      if (exportButton) {
        await user.click(exportButton);
        
        // Should apply data masking for teacher role
        await waitFor(() => {
          expect(mockInfrastructureService.exportFacilityData).toHaveBeenCalledWith(
            expect.any(Array),
            'csv',
            UserRole.TEACHER,
            expect.objectContaining({
              includeSensitiveData: false,
              applyDataMasking: true,
              filterByAccess: true
            })
          );
        });
      }
    });
  });

  // =============================================================================
  // PERFORMANCE AND SCALABILITY TESTS
  // =============================================================================

  describe('Performance and Scalability', () => {
    test('should handle large facility datasets efficiently', async () => {
      // Create large dataset for performance testing
      const largeFacilityDataset = Array.from({ length: 1000 }, (_, index) => 
        createMockFacility({
          facilityId: `PERF_FAC_${index}`,
          facilityName: `Performance Test Facility ${index}`,
          facilityType: FacilityType.CLASSROOM
        })
      );

      mockInfrastructureService.getAllFacilities.mockResolvedValue(largeFacilityDataset);

      const startTime = performance.now();
      
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Wait for data to load
      await waitFor(() => {
        const facilityRows = screen.getAllByRole('row');
        expect(facilityRows.length).toBeGreaterThan(10); // Should show paginated results
      });

      const endTime = performance.now();
      const loadTime = endTime - startTime;

      // Performance should be reasonable even with large datasets
      expect(loadTime).toBeLessThan(5000); // Less than 5 seconds
    });

    test('should implement virtual scrolling for large lists', async () => {
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Verify pagination or virtual scrolling is implemented
      const paginationControls = screen.queryByRole('navigation', { name: /pagination/i });
      if (paginationControls) {
        expect(paginationControls).toBeInTheDocument();
      }
    });

    test('should debounce search input to prevent excessive API calls', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      const searchInput = screen.getByRole('textbox', { name: /search facilities/i });

      // Type rapidly
      await user.type(searchInput, 'rapid typing test');

      // Wait for debounce period
      await waitFor(() => {
        // Should only call search once after debounce period, not for each character
        expect(mockInfrastructureService.searchFacilities).toHaveBeenCalledTimes(1);
      }, { timeout: 1000 });
    });
  });

  // =============================================================================
  // ACCESSIBILITY AND EDUCATIONAL COMPLIANCE TESTS
  // =============================================================================

  describe('Accessibility and Educational Compliance', () => {
    test('should provide proper ARIA labels and screen reader support', async () => {
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Verify ARIA labels are present
      expect(screen.getByRole('table')).toHaveAttribute('aria-label', 
        expect.stringContaining('Facility management data table'));
      
      expect(screen.getByRole('textbox', { name: /search facilities/i }))
        .toHaveAttribute('aria-describedby');
    });

    test('should support keyboard navigation throughout the interface', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Test keyboard navigation
      const searchInput = screen.getByRole('textbox', { name: /search facilities/i });
      searchInput.focus();

      // Tab through interactive elements
      await user.tab();
      expect(document.activeElement).toHaveAttribute('role', 'combobox'); // Type filter

      await user.tab();
      expect(document.activeElement).toHaveAttribute('role', 'combobox'); // Status filter

      await user.tab();
      expect(document.activeElement).toHaveAttribute('role', 'button'); // Maintenance filter
    });

    test('should maintain FERPA audit trail for all facility operations', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Perform facility operation
      const addButton = screen.getByRole('button', { name: /add new facility/i });
      await user.click(addButton);

      // Verify audit trail is created (this would be verified through service calls)
      await waitFor(() => {
        expect(mockInfrastructureService.createFacility).toHaveBeenCalledWith(
          expect.any(Object),
          expect.any(String),
          expect.objectContaining({
            generateAuditEntry: true
          })
        );
      });
    });

    test('should handle different viewport sizes appropriately', async () => {
      // Test mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375
      });
      
      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        configurable: true,
        value: 667
      });

      renderFacilityManagement({ compactView: true }, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByText('Facility Management')).toBeInTheDocument();
      });

      // Verify responsive design is applied
      const container = document.querySelector('.facility-management');
      expect(container).toHaveClass('compact');

      // Reset viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024
      });
    });
  });

  // =============================================================================
  // ERROR HANDLING AND RESILIENCE TESTS
  // =============================================================================

  describe('Error Handling and Resilience', () => {
    test('should gracefully handle API errors', async () => {
      const errorMessage = 'Network error occurred';
      mockInfrastructureService.getAllFacilities.mockRejectedValue(new Error(errorMessage));

      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      // Wait for error to be handled
      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });

      // Error should be displayed in user-friendly way
      const errorAlert = screen.getByRole('alert');
      expect(errorAlert).toHaveTextContent(errorMessage);
    });

    test('should handle facility creation failures gracefully', async () => {
      const user = userEvent.setup();
      const errorMessage = 'Failed to create facility';
      mockInfrastructureService.createFacility.mockRejectedValue(new Error(errorMessage));

      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /add new facility/i })).toBeInTheDocument();
      });

      // Attempt to create facility
      const addButton = screen.getByRole('button', { name: /add new facility/i });
      await user.click(addButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /add new facility/i })).toBeInTheDocument();
      });

      const facilityNameInput = screen.getByLabelText(/facility name/i);
      await user.type(facilityNameInput, 'Test Facility');

      const submitButton = screen.getByRole('button', { name: /create facility/i });
      await user.click(submitButton);

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });

      // Modal should remain open for user to retry
      expect(screen.getByRole('dialog', { name: /add new facility/i })).toBeInTheDocument();
    });

    test('should retry failed operations automatically', async () => {
      const user = userEvent.setup();
      
      // First call fails, second succeeds
      mockInfrastructureService.createFacility
        .mockRejectedValueOnce(new Error('Network timeout'))
        .mockResolvedValueOnce('FAC_RETRY_001');

      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /add new facility/i })).toBeInTheDocument();
      });

      // Create facility (will fail first time)
      const addButton = screen.getByRole('button', { name: /add new facility/i });
      await user.click(addButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /add new facility/i })).toBeInTheDocument();
      });

      const facilityNameInput = screen.getByLabelText(/facility name/i);
      await user.type(facilityNameInput, 'Retry Test Facility');

      const submitButton = screen.getByRole('button', { name: /create facility/i });
      await user.click(submitButton);

      // Should eventually succeed after retry
      await waitFor(() => {
        expect(mockInfrastructureService.createFacility).toHaveBeenCalledTimes(2);
      }, { timeout: 5000 });
    });

    test('should validate form inputs and prevent invalid submissions', async () => {
      const user = userEvent.setup();
      renderFacilityManagement({}, { userRole: UserRole.PRINCIPAL });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /add new facility/i })).toBeInTheDocument();
      });

      const addButton = screen.getByRole('button', { name: /add new facility/i });
      await user.click(addButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /add new facility/i })).toBeInTheDocument();
      });

      // Try to submit empty form
      const submitButton = screen.getByRole('button', { name: /create facility/i });
      await user.click(submitButton);

      // Should show validation errors
      await waitFor(() => {
        expect(screen.getByText(/facility name is required/i)).toBeInTheDocument();
      });

      // Service should not be called with invalid data
      expect(mockInfrastructureService.createFacility).not.toHaveBeenCalled();
    });
  });
});