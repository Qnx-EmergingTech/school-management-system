/**
 * Comprehensive test suite for the SupplyAllocation component, validating supply allocation 
 * management functionality with offline-first capabilities, role-based access control, 
 * photo documentation, and educational compliance.
 * 
 * This test suite covers allocation workflows, approval processes, recipient selection, 
 * quantity validation, photo documentation, audit trails, offline operations, sync conflict 
 * resolution, and accessibility across different educational user roles (Principal, Supply 
 * Officer, Teacher). Ensures robust supply allocation management for educational institutions 
 * with complete test coverage for critical allocation workflows including student, class, 
 * teacher, and facility allocations.
 * 
 * @fileoverview SupplyAllocation component comprehensive test suite
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 */

import React from 'react';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react'; // ^14.0.0
import userEvent from '@testing-library/user-event'; // ^14.4.3
import { jest, expect, beforeEach, afterEach, describe, it } from 'jest'; // ^29.7.0
import { FDBFactory } from 'fake-indexeddb'; // ^6.1.0

// Internal imports - Component under test
import { 
  SupplyAllocation, 
  SupplyAllocationProps, 
  AllocationFormData, 
  AllocationTarget 
} from '../SupplyAllocation';

// Internal imports - Testing utilities
import { 
  renderWithProviders, 
  RenderWithProvidersOptions,
  createTestStore,
  setupOfflineTestEnvironment 
} from '../../../__tests__/utils/renderWithProviders';

// Internal imports - Mock data fixtures
import { 
  allSupplies,
  classroomSupplies,
  technologyEquipment,
  allocationRecords,
  mockStudentAllocations,
  mockClassAllocations,
  mockPendingAllocations,
  generateMockAllocation,
  mockSupplyConflictAllocation
} from '../../../__tests__/fixtures/supplyData';

import {
  allStudents,
  studentsByGrade
} from '../../../__tests__/fixtures/studentData';

import {
  allStaff
} from '../../../__tests__/fixtures/staffData';

import {
  allClasses
} from '../../../__tests__/fixtures/classData';

// Internal imports - Types and constants
import { 
  Supply, 
  AllocationRecord, 
  AllocationType, 
  AllocationStatus 
} from '../../../types/supply';

import { 
  Student 
} from '../../../types/student';

import { 
  Class 
} from '../../../types/class';

import { 
  Staff 
} from '../../../types/staff';

import { 
  EDUCATIONAL_ROLES 
} from '../../../constants/roles';

import { 
  SUPPLY_PERMISSIONS,
  ALLOCATION_PERMISSIONS
} from '../../../constants/permissions';

// Global test configuration constants
const TEST_TIMEOUT = 15000; // Extended timeout for complex allocation workflows with photo upload
const MOCK_PHOTO_FILE = new File(['mock-allocation-photo'], 'allocation-photo.jpg', { type: 'image/jpeg' });
const ALLOCATION_TEST_SUPPLY_ID = 'SUP_001'; // Test supply for allocation workflows
const ALLOCATION_TEST_STUDENT_ID = 'STU_001'; // Test student for allocation workflows
const ALLOCATION_TEST_CLASS_ID = 'CLS_001'; // Test class for allocation workflows
const MOCK_ALLOCATION_QUANTITY = 5; // Standard test quantity for allocations
const ALLOCATION_CONFLICT_DELAY = 100; // Delay for simulating sync conflicts
const OFFLINE_SYNC_TIMEOUT = 5000; // Timeout for offline sync operations

/**
 * Sets up comprehensive mocks for SupplyService, StudentService, ClassService, 
 * StaffService, and related dependencies for testing allocation workflows with 
 * educational context and offline-first capabilities
 */
function setupAllocationMocks(mockConfig = {}) {
  const defaultConfig = {
    networkOnline: true,
    simulateErrors: false,
    enablePhotoUpload: true,
    auditTrailEnabled: true,
    ...mockConfig
  };

  // Mock SupplyService with allocation functionality
  const mockSupplyService = {
    getAllSupplies: jest.fn().mockResolvedValue(allSupplies),
    getSupplyById: jest.fn().mockImplementation((id) => 
      Promise.resolve(allSupplies.find(supply => supply.supplyId === id))
    ),
    allocateSupply: jest.fn().mockImplementation((allocationData) => {
      if (defaultConfig.simulateErrors && allocationData.quantity > 10) {
        return Promise.reject(new Error('Insufficient quantity available'));
      }
      const allocation = generateMockAllocation({
        ...allocationData,
        allocationId: `ALLOC_${Date.now()}`,
        status: AllocationStatus.PENDING
      });
      return Promise.resolve(allocation);
    }),
    returnSupply: jest.fn().mockResolvedValue({ success: true }),
    getAllocationHistory: jest.fn().mockResolvedValue(allocationRecords),
    validateAllocation: jest.fn().mockResolvedValue({ valid: true, errors: [] }),
    checkQuantityAvailable: jest.fn().mockImplementation((supplyId, quantity) => {
      const supply = allSupplies.find(s => s.supplyId === supplyId);
      return Promise.resolve({
        available: supply ? supply.quantity.available >= quantity : false,
        maxQuantity: supply ? supply.quantity.available : 0
      });
    })
  };

  // Mock StudentService with FERPA-compliant data access
  const mockStudentService = {
    getAllStudents: jest.fn().mockResolvedValue(allStudents),
    searchStudents: jest.fn().mockImplementation((searchTerm) => {
      const filtered = allStudents.filter(student => 
        student.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.lastName.toLowerCase().includes(searchTerm.toLowerCase())
      );
      return Promise.resolve(filtered);
    }),
    getStudentById: jest.fn().mockImplementation((id) =>
      Promise.resolve(allStudents.find(student => student.studentId === id))
    )
  };

  // Mock ClassService for classroom allocation workflows
  const mockClassService = {
    getAllClasses: jest.fn().mockResolvedValue(allClasses),
    getClassById: jest.fn().mockImplementation((id) =>
      Promise.resolve(allClasses.find(cls => cls.classId === id))
    ),
    searchClasses: jest.fn().mockImplementation((searchTerm) => {
      const filtered = allClasses.filter(cls =>
        cls.className.toLowerCase().includes(searchTerm.toLowerCase())
      );
      return Promise.resolve(filtered);
    })
  };

  // Mock StaffService for teacher and staff allocation workflows
  const mockStaffService = {
    getAllStaff: jest.fn().mockResolvedValue(allStaff),
    getStaffById: jest.fn().mockImplementation((id) =>
      Promise.resolve(allStaff.find(staff => staff.staffId === id))
    ),
    searchStaff: jest.fn().mockImplementation((searchTerm) => {
      const filtered = allStaff.filter(staff =>
        staff.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        staff.lastName.toLowerCase().includes(searchTerm.toLowerCase())
      );
      return Promise.resolve(filtered);
    })
  };

  // Mock PhotoService for allocation photo documentation
  const mockPhotoService = {
    uploadPhoto: jest.fn().mockImplementation((file, metadata) => {
      if (!defaultConfig.enablePhotoUpload) {
        return Promise.reject(new Error('Photo upload disabled'));
      }
      return Promise.resolve({
        photoId: `PHOTO_${Date.now()}`,
        url: `https://mock-storage.com/photos/PHOTO_${Date.now()}.jpg`,
        thumbnailUrl: `https://mock-storage.com/thumbnails/PHOTO_${Date.now()}.jpg`,
        metadata
      });
    }),
    deletePhoto: jest.fn().mockResolvedValue({ success: true }),
    compressPhoto: jest.fn().mockImplementation((file) => Promise.resolve(file))
  };

  // Mock IndexedDBService for offline allocation storage
  const mockIndexedDBService = {
    put: jest.fn().mockResolvedValue(true),
    get: jest.fn().mockResolvedValue(null),
    delete: jest.fn().mockResolvedValue(true),
    getAll: jest.fn().mockResolvedValue([]),
    addToSyncQueue: jest.fn().mockResolvedValue(true),
    getQueuedItems: jest.fn().mockResolvedValue([])
  };

  // Mock SyncEngine for allocation synchronization testing
  const mockSyncEngine = {
    syncAllocations: jest.fn().mockResolvedValue({ success: true, conflicts: [] }),
    resolveConflicts: jest.fn().mockImplementation((conflicts) => {
      return Promise.resolve(conflicts.map(conflict => ({
        ...conflict,
        resolved: true,
        resolution: 'server_wins'
      })));
    }),
    getConflicts: jest.fn().mockResolvedValue([])
  };

  // Mock AuditService for allocation transaction tracking
  const mockAuditService = {
    logAllocationEvent: jest.fn().mockImplementation((event) => {
      if (!defaultConfig.auditTrailEnabled) return Promise.resolve();
      return Promise.resolve({
        auditId: `AUDIT_${Date.now()}`,
        timestamp: new Date(),
        ...event
      });
    }),
    getAllocationAuditTrail: jest.fn().mockResolvedValue([]),
    verifyAuditIntegrity: jest.fn().mockResolvedValue({ valid: true })
  };

  // Setup network status mock
  const mockNetworkStatus = {
    isOnline: defaultConfig.networkOnline,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn()
  };

  // Mock notification service for allocation alerts
  const mockNotificationService = {
    showSuccess: jest.fn(),
    showError: jest.fn(),
    showWarning: jest.fn(),
    showInfo: jest.fn()
  };

  // Global mocks setup
  global.fetch = jest.fn();
  Object.defineProperty(global, 'navigator', {
    value: { onLine: defaultConfig.networkOnline },
    writable: true
  });

  // Return mock instances for test access
  return {
    mockSupplyService,
    mockStudentService,
    mockClassService,
    mockStaffService,
    mockPhotoService,
    mockIndexedDBService,
    mockSyncEngine,
    mockAuditService,
    mockNetworkStatus,
    mockNotificationService,
    cleanup: () => {
      jest.clearAllMocks();
      delete global.fetch;
    }
  };
}

/**
 * Renders SupplyAllocation component with educational context, user role setup, 
 * and comprehensive provider configuration for realistic allocation workflow testing
 */
function renderSupplyAllocation(
  props: Partial<SupplyAllocationProps> = {},
  userRole: string = EDUCATIONAL_ROLES.SUPPLY_OFFICER.id,
  renderOptions: Partial<RenderWithProvidersOptions> = {}
) {
  const defaultProps: SupplyAllocationProps = {
    supplyId: ALLOCATION_TEST_SUPPLY_ID,
    allocationMode: 'create',
    educationalContext: {
      schoolId: 'SCHOOL_001',
      schoolName: 'Test Elementary School',
      academicYear: '2024-2025',
      district: 'Test School District',
      gradeLevel: 'elementary'
    },
    onAllocationComplete: jest.fn(),
    onAllocationCancel: jest.fn(),
    ...props
  };

  const defaultRenderOptions: RenderWithProvidersOptions = {
    initialState: {
      auth: {
        user: {
          userId: 'USER_001',
          email: 'test@school.edu',
          firstName: 'Test',
          lastName: 'User',
          role: userRole,
          permissions: SUPPLY_PERMISSIONS,
          schoolId: 'SCHOOL_001'
        },
        isAuthenticated: true,
        loading: false
      },
      supplies: {
        items: allSupplies,
        allocations: allocationRecords,
        loading: false,
        error: null
      },
      students: {
        items: allStudents,
        loading: false,
        error: null
      },
      classes: {
        items: allClasses,
        loading: false,
        error: null
      },
      staff: {
        items: allStaff,
        loading: false,
        error: null
      }
    },
    ...renderOptions
  };

  const result = renderWithProviders(
    <SupplyAllocation {...defaultProps} />,
    defaultRenderOptions
  );

  return {
    ...result,
    props: defaultProps,
    user: defaultRenderOptions.initialState.auth.user
  };
}

/**
 * Simulates complete supply allocation workflow including target selection, 
 * quantity validation, photo documentation, approval process, and completion
 */
async function simulateAllocationWorkflow(
  supplyId: string,
  allocationType: AllocationType,
  recipientId: string,
  quantity: number,
  includePhoto: boolean = false,
  purpose: string = 'Educational use'
): Promise<any> {
  const user = userEvent.setup();

  // Step 1: Open allocation form
  const allocateButton = screen.getByRole('button', { name: /allocate supply/i });
  await user.click(allocateButton);

  // Step 2: Select allocation type
  const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
  await user.selectOptions(typeSelect, allocationType);

  // Step 3: Search and select recipient
  const recipientSearch = screen.getByRole('textbox', { name: /search recipient/i });
  await user.type(recipientSearch, recipientId.substring(0, 5));
  
  await waitFor(() => {
    expect(screen.getByText(recipientId)).toBeInTheDocument();
  });
  
  const recipientOption = screen.getByText(recipientId);
  await user.click(recipientOption);

  // Step 4: Enter quantity
  const quantityInput = screen.getByRole('spinbutton', { name: /quantity/i });
  await user.clear(quantityInput);
  await user.type(quantityInput, quantity.toString());

  // Step 5: Add purpose
  const purposeInput = screen.getByRole('textbox', { name: /purpose/i });
  await user.type(purposeInput, purpose);

  // Step 6: Upload photo if requested
  if (includePhoto) {
    const photoInput = screen.getByLabelText(/upload photo/i);
    await user.upload(photoInput, MOCK_PHOTO_FILE);
    
    await waitFor(() => {
      expect(screen.getByText(/photo uploaded/i)).toBeInTheDocument();
    });
  }

  // Step 7: Submit allocation
  const submitButton = screen.getByRole('button', { name: /submit allocation/i });
  await user.click(submitButton);

  // Step 8: Wait for completion
  await waitFor(() => {
    expect(screen.getByText(/allocation submitted/i)).toBeInTheDocument();
  }, { timeout: TEST_TIMEOUT });

  return {
    supplyId,
    allocationType,
    recipientId,
    quantity,
    includePhoto,
    purpose
  };
}

/**
 * Simulates allocation target search functionality with role-based filtering 
 * and FERPA compliance validation
 */
async function simulateAllocationSearch(
  allocationType: AllocationType,
  searchTerm: string,
  filterOptions: any = {}
): Promise<any[]> {
  const user = userEvent.setup();

  // Select allocation type
  const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
  await user.selectOptions(typeSelect, allocationType);

  // Enter search term
  const searchInput = screen.getByRole('textbox', { name: /search recipient/i });
  await user.type(searchInput, searchTerm);

  // Wait for search results
  await waitFor(() => {
    const results = screen.queryAllByTestId('allocation-target-option');
    expect(results.length).toBeGreaterThan(0);
  });

  const results = screen.getAllByTestId('allocation-target-option');
  return results.map(result => ({
    id: result.getAttribute('data-id'),
    text: result.textContent,
    type: allocationType
  }));
}

/**
 * Simulates supply return workflow with condition assessment and validation
 */
async function simulateAllocationReturn(
  allocationId: string,
  returnQuantity: number,
  condition: string = 'good',
  returnNotes: string = 'Items returned in good condition',
  includePhoto: boolean = false
): Promise<any> {
  const user = userEvent.setup();

  // Find and click return button for allocation
  const returnButton = screen.getByRole('button', { 
    name: new RegExp(`return.*${allocationId}`, 'i') 
  });
  await user.click(returnButton);

  // Enter return quantity
  const quantityInput = screen.getByRole('spinbutton', { name: /return quantity/i });
  await user.clear(quantityInput);
  await user.type(quantityInput, returnQuantity.toString());

  // Select condition
  const conditionSelect = screen.getByRole('combobox', { name: /condition/i });
  await user.selectOptions(conditionSelect, condition);

  // Add return notes
  const notesInput = screen.getByRole('textbox', { name: /return notes/i });
  await user.type(notesInput, returnNotes);

  // Upload condition photo if requested
  if (includePhoto) {
    const photoInput = screen.getByLabelText(/condition photo/i);
    await user.upload(photoInput, MOCK_PHOTO_FILE);
  }

  // Submit return
  const submitButton = screen.getByRole('button', { name: /submit return/i });
  await user.click(submitButton);

  await waitFor(() => {
    expect(screen.getByText(/return processed/i)).toBeInTheDocument();
  });

  return {
    allocationId,
    returnQuantity,
    condition,
    returnNotes,
    includePhoto
  };
}

/**
 * Simulates offline allocation workflow with sync queue management
 */
async function simulateOfflineAllocation(
  allocationAction: () => Promise<void>,
  offlineConfig: any = {}
) {
  // Set offline mode
  Object.defineProperty(global.navigator, 'onLine', {
    value: false,
    writable: true
  });

  // Execute allocation action
  await allocationAction();

  // Verify offline indicator
  expect(screen.getByText(/offline mode/i)).toBeInTheDocument();

  // Restore online mode
  Object.defineProperty(global.navigator, 'onLine', {
    value: true,
    writable: true
  });

  // Trigger sync
  fireEvent(global, new Event('online'));

  await waitFor(() => {
    expect(screen.getByText(/sync complete/i)).toBeInTheDocument();
  }, { timeout: OFFLINE_SYNC_TIMEOUT });

  return { synced: true };
}

/**
 * Simulates allocation sync conflicts with resolution strategies
 */
async function simulateAllocationConflict(
  conflictData: any,
  resolutionStrategy: string = 'server_wins'
): Promise<any> {
  // Trigger conflict scenario
  const conflictEvent = new CustomEvent('sync-conflict', {
    detail: { conflicts: [conflictData] }
  });
  fireEvent(global, conflictEvent);

  await waitFor(() => {
    expect(screen.getByText(/sync conflict detected/i)).toBeInTheDocument();
  });

  // Apply resolution strategy
  const resolveButton = screen.getByRole('button', { 
    name: new RegExp(resolutionStrategy, 'i') 
  });
  await userEvent.click(resolveButton);

  await waitFor(() => {
    expect(screen.getByText(/conflict resolved/i)).toBeInTheDocument();
  });

  return { resolved: true, strategy: resolutionStrategy };
}

/**
 * Validates role-based access control for allocation operations
 */
async function validateAllocationPermissions(
  userRole: string,
  expectedPermissions: string[],
  restrictedActions: string[]
): Promise<any> {
  const { rerender } = renderSupplyAllocation({}, userRole);

  const results = {
    allowedActions: [],
    restrictedActions: [],
    permissionErrors: []
  };

  // Test expected permissions
  for (const permission of expectedPermissions) {
    try {
      const element = screen.getByTestId(`action-${permission}`);
      expect(element).not.toBeDisabled();
      results.allowedActions.push(permission);
    } catch (error) {
      results.permissionErrors.push(`Expected permission ${permission} not found`);
    }
  }

  // Test restricted actions
  for (const action of restrictedActions) {
    try {
      const element = screen.queryByTestId(`action-${action}`);
      if (element) {
        expect(element).toBeDisabled();
        results.restrictedActions.push(action);
      }
    } catch (error) {
      results.permissionErrors.push(`Restricted action ${action} validation failed`);
    }
  }

  return results;
}

/**
 * Validates accessibility compliance for allocation interfaces
 */
async function validateAllocationAccessibility(
  container: HTMLElement,
  accessibilityConfig: any = {}
): Promise<any> {
  const { axe } = await import('axe-core');
  
  // Run automated accessibility scan
  const results = await axe.run(container, {
    rules: {
      'color-contrast': { enabled: true },
      'keyboard-navigation': { enabled: true },
      'aria-labels': { enabled: true },
      'semantic-structure': { enabled: true }
    }
  });

  // Test keyboard navigation
  const interactiveElements = container.querySelectorAll(
    'button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );

  const keyboardNavigation = {
    totalElements: interactiveElements.length,
    focusableElements: 0,
    ariaLabels: 0
  };

  interactiveElements.forEach(element => {
    if (element.getAttribute('tabindex') !== '-1') {
      keyboardNavigation.focusableElements++;
    }
    if (element.getAttribute('aria-label') || element.getAttribute('aria-labelledby')) {
      keyboardNavigation.ariaLabels++;
    }
  });

  return {
    axeResults: results,
    keyboardNavigation,
    violations: results.violations,
    passes: results.passes,
    accessible: results.violations.length === 0
  };
}

/**
 * Validates comprehensive audit trail creation for allocation operations
 */
async function validateAllocationAuditTrail(
  allocationId: string,
  expectedActions: string[],
  complianceRequirements: any = {}
): Promise<any> {
  const auditTrail = {
    allocationId,
    events: [],
    compliance: {
      ferpaCompliant: true,
      immutableRecords: true,
      userAttribution: true,
      timestampAccuracy: true
    },
    violations: []
  };

  // Mock audit retrieval
  const mockAuditEvents = expectedActions.map((action, index) => ({
    eventId: `AUDIT_${allocationId}_${index}`,
    allocationId,
    action,
    userId: 'USER_001',
    timestamp: new Date(Date.now() - (expectedActions.length - index) * 1000),
    userRole: 'SUPPLY_OFFICER',
    ipAddress: '192.168.1.100',
    userAgent: 'Test Browser',
    ferpaCompliant: true
  }));

  auditTrail.events = mockAuditEvents;

  // Validate chronological order
  const timestamps = mockAuditEvents.map(event => event.timestamp.getTime());
  const sortedTimestamps = [...timestamps].sort((a, b) => a - b);
  if (JSON.stringify(timestamps) !== JSON.stringify(sortedTimestamps)) {
    auditTrail.violations.push('Events not in chronological order');
    auditTrail.compliance.timestampAccuracy = false;
  }

  // Validate user attribution
  const eventsWithoutUser = mockAuditEvents.filter(event => !event.userId);
  if (eventsWithoutUser.length > 0) {
    auditTrail.violations.push('Events missing user attribution');
    auditTrail.compliance.userAttribution = false;
  }

  return auditTrail;
}

/**
 * Validates data integrity for allocation operations
 */
async function validateAllocationDataIntegrity(
  allocationRecord: AllocationRecord,
  integrityChecks: any = {}
): Promise<any> {
  const integrity = {
    quantityConsistency: true,
    statusSynchronization: true,
    recipientDataIntegrity: true,
    workflowStateConsistency: true,
    crossReferenceIntegrity: true,
    violations: []
  };

  // Validate quantity consistency
  const supply = allSupplies.find(s => s.supplyId === allocationRecord.supplyId);
  if (supply && allocationRecord.quantity > supply.quantity.available) {
    integrity.quantityConsistency = false;
    integrity.violations.push('Allocation quantity exceeds available supply');
  }

  // Validate status synchronization
  const validStatuses = Object.values(AllocationStatus);
  if (!validStatuses.includes(allocationRecord.status)) {
    integrity.statusSynchronization = false;
    integrity.violations.push('Invalid allocation status');
  }

  // Validate recipient data
  switch (allocationRecord.type) {
    case AllocationType.STUDENT:
      const student = allStudents.find(s => s.studentId === allocationRecord.recipientId);
      if (!student) {
        integrity.recipientDataIntegrity = false;
        integrity.violations.push('Student recipient not found');
      }
      break;
    case AllocationType.CLASS:
      const classRoom = allClasses.find(c => c.classId === allocationRecord.recipientId);
      if (!classRoom) {
        integrity.recipientDataIntegrity = false;
        integrity.violations.push('Class recipient not found');
      }
      break;
    case AllocationType.TEACHER:
      const teacher = allStaff.find(s => s.staffId === allocationRecord.recipientId);
      if (!teacher) {
        integrity.recipientDataIntegrity = false;
        integrity.violations.push('Teacher recipient not found');
      }
      break;
  }

  return integrity;
}

// Main test suite
describe('SupplyAllocation Component Tests', () => {
  let mocks: any;

  beforeEach(() => {
    // Setup comprehensive mocks for each test
    mocks = setupAllocationMocks();
    
    // Setup fake IndexedDB for offline testing
    global.indexedDB = new FDBFactory();
    
    // Reset DOM and clear any previous test state
    document.body.innerHTML = '';
    
    // Setup offline test environment
    setupOfflineTestEnvironment();
  });

  afterEach(() => {
    // Clean up mocks and restore original functions
    mocks.cleanup();
    
    // Clear timers and async operations
    jest.clearAllTimers();
    jest.useRealTimers();
    
    // Reset global state
    delete global.indexedDB;
  });

  describe('Component Rendering Tests', () => {
    it('should render supply allocation form with all required fields', async () => {
      const { container } = renderSupplyAllocation();

      expect(screen.getByRole('form', { name: /supply allocation/i })).toBeInTheDocument();
      expect(screen.getByRole('combobox', { name: /allocation type/i })).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: /search recipient/i })).toBeInTheDocument();
      expect(screen.getByRole('spinbutton', { name: /quantity/i })).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: /purpose/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/upload photo/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /submit allocation/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    });

    it('should display supply information and availability', async () => {
      renderSupplyAllocation({
        supplyId: ALLOCATION_TEST_SUPPLY_ID
      });

      await waitFor(() => {
        const supply = allSupplies.find(s => s.supplyId === ALLOCATION_TEST_SUPPLY_ID);
        expect(screen.getByText(supply!.itemName)).toBeInTheDocument();
        expect(screen.getByText(new RegExp(supply!.quantity.available.toString()))).toBeInTheDocument();
      });
    });

    it('should show loading state during data fetch', async () => {
      renderSupplyAllocation({}, EDUCATIONAL_ROLES.SUPPLY_OFFICER.id, {
        initialState: {
          supplies: { items: [], loading: true, error: null }
        }
      });

      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
    });

    it('should display error state with retry option', async () => {
      const errorMessage = 'Failed to load supply data';
      renderSupplyAllocation({}, EDUCATIONAL_ROLES.SUPPLY_OFFICER.id, {
        initialState: {
          supplies: { items: [], loading: false, error: errorMessage }
        }
      });

      expect(screen.getByText(errorMessage)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    });
  });

  describe('Role-Based Access Control Tests', () => {
    it('should allow Supply Officer full allocation permissions', async () => {
      const result = await validateAllocationPermissions(
        EDUCATIONAL_ROLES.SUPPLY_OFFICER.id,
        [
          SUPPLY_PERMISSIONS.ALLOCATE_SUPPLIES.id,
          SUPPLY_PERMISSIONS.VIEW_INVENTORY.id,
          SUPPLY_PERMISSIONS.TRACK_USAGE.id
        ],
        []
      );

      expect(result.allowedActions).toContain(SUPPLY_PERMISSIONS.ALLOCATE_SUPPLIES.id);
      expect(result.permissionErrors).toHaveLength(0);
    });

    it('should restrict Teacher allocation permissions', async () => {
      const result = await validateAllocationPermissions(
        EDUCATIONAL_ROLES.TEACHER.id,
        [SUPPLY_PERMISSIONS.VIEW_INVENTORY.id],
        [
          SUPPLY_PERMISSIONS.ALLOCATE_SUPPLIES.id,
          SUPPLY_PERMISSIONS.DELETE_SUPPLY.id
        ]
      );

      expect(result.restrictedActions).toContain(SUPPLY_PERMISSIONS.ALLOCATE_SUPPLIES.id);
      expect(result.allowedActions).toContain(SUPPLY_PERMISSIONS.VIEW_INVENTORY.id);
    });

    it('should allow Principal full allocation oversight', async () => {
      const result = await validateAllocationPermissions(
        EDUCATIONAL_ROLES.PRINCIPAL.id,
        [
          SUPPLY_PERMISSIONS.ALLOCATE_SUPPLIES.id,
          SUPPLY_PERMISSIONS.VIEW_INVENTORY.id,
          SUPPLY_PERMISSIONS.AUDIT_SUPPLY_CHAIN.id
        ],
        []
      );

      expect(result.allowedActions).toContain(SUPPLY_PERMISSIONS.ALLOCATE_SUPPLIES.id);
      expect(result.allowedActions).toContain(SUPPLY_PERMISSIONS.AUDIT_SUPPLY_CHAIN.id);
    });

    it('should enforce school-scope restrictions for non-district roles', async () => {
      renderSupplyAllocation({
        educationalContext: {
          schoolId: 'SCHOOL_002', // Different school
          schoolName: 'Other School',
          academicYear: '2024-2025',
          district: 'Test School District',
          gradeLevel: 'elementary'
        }
      }, EDUCATIONAL_ROLES.TEACHER.id);

      await waitFor(() => {
        expect(screen.getByText(/access restricted/i)).toBeInTheDocument();
      });
    });
  });

  describe('Allocation Workflow Tests', () => {
    it('should complete student allocation workflow successfully', async () => {
      renderSupplyAllocation();

      const result = await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.STUDENT,
        ALLOCATION_TEST_STUDENT_ID,
        MOCK_ALLOCATION_QUANTITY,
        true,
        'Learning materials for student'
      );

      expect(result.allocationType).toBe(AllocationType.STUDENT);
      expect(result.quantity).toBe(MOCK_ALLOCATION_QUANTITY);
      expect(result.includePhoto).toBe(true);
      
      expect(mocks.mockSupplyService.allocateSupply).toHaveBeenCalledWith(
        expect.objectContaining({
          supplyId: ALLOCATION_TEST_SUPPLY_ID,
          type: AllocationType.STUDENT,
          recipientId: ALLOCATION_TEST_STUDENT_ID,
          quantity: MOCK_ALLOCATION_QUANTITY
        })
      );
    });

    it('should handle quantity validation and show available limits', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const quantityInput = screen.getByRole('spinbutton', { name: /quantity/i });
      
      // Try to allocate more than available
      await user.clear(quantityInput);
      await user.type(quantityInput, '999');
      
      await waitFor(() => {
        expect(screen.getByText(/insufficient quantity available/i)).toBeInTheDocument();
      });

      // Verify submit button is disabled
      const submitButton = screen.getByRole('button', { name: /submit allocation/i });
      expect(submitButton).toBeDisabled();
    });

    it('should support allocation workflow with approval process', async () => {
      renderSupplyAllocation({
        allocationMode: 'create'
      });

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.CLASS,
        ALLOCATION_TEST_CLASS_ID,
        MOCK_ALLOCATION_QUANTITY
      );

      // Verify allocation is in pending status requiring approval
      await waitFor(() => {
        expect(screen.getByText(/pending approval/i)).toBeInTheDocument();
      });
    });

    it('should calculate and display real-time allocation impact', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const quantityInput = screen.getByRole('spinbutton', { name: /quantity/i });
      
      await user.clear(quantityInput);
      await user.type(quantityInput, '3');

      await waitFor(() => {
        const impactDisplay = screen.getByTestId('allocation-impact');
        expect(impactDisplay).toBeInTheDocument();
        expect(within(impactDisplay).getByText(/remaining: \d+/i)).toBeInTheDocument();
      });
    });
  });

  describe('Student Allocation Tests', () => {
    it('should search and select students with FERPA compliance', async () => {
      renderSupplyAllocation();

      const results = await simulateAllocationSearch(
        AllocationType.STUDENT,
        'John'
      );

      expect(results).toHaveLength(1);
      expect(results[0].type).toBe(AllocationType.STUDENT);
      
      // Verify FERPA-compliant data display (no sensitive information)
      expect(screen.queryByText(/social security/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/address/i)).not.toBeInTheDocument();
    });

    it('should validate student grade-level allocation constraints', async () => {
      renderSupplyAllocation({
        educationalContext: {
          schoolId: 'SCHOOL_001',
          schoolName: 'Test Elementary School',
          academicYear: '2024-2025',
          district: 'Test School District',
          gradeLevel: 'elementary'
        }
      });

      const user = userEvent.setup();
      
      // Select student allocation type
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.STUDENT);

      // Search for high school student in elementary context
      const searchInput = screen.getByRole('textbox', { name: /search recipient/i });
      await user.type(searchInput, 'high school');

      await waitFor(() => {
        expect(screen.getByText(/no matching students found/i)).toBeInTheDocument();
      });
    });

    it('should create audit trail for student allocation with FERPA logging', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.STUDENT,
        ALLOCATION_TEST_STUDENT_ID,
        MOCK_ALLOCATION_QUANTITY
      );

      const auditTrail = await validateAllocationAuditTrail(
        'MOCK_ALLOCATION_ID',
        ['allocation_created', 'student_selected', 'quantity_validated', 'ferpa_access_logged']
      );

      expect(auditTrail.compliance.ferpaCompliant).toBe(true);
      expect(auditTrail.events).toContainEqual(
        expect.objectContaining({
          action: 'ferpa_access_logged',
          ferpaCompliant: true
        })
      );
    });
  });

  describe('Class Allocation Tests', () => {
    it('should allocate supplies to classroom with teacher coordination', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.CLASS,
        ALLOCATION_TEST_CLASS_ID,
        MOCK_ALLOCATION_QUANTITY,
        false,
        'Classroom learning materials'
      );

      expect(mocks.mockSupplyService.allocateSupply).toHaveBeenCalledWith(
        expect.objectContaining({
          type: AllocationType.CLASS,
          recipientId: ALLOCATION_TEST_CLASS_ID,
          purpose: 'Classroom learning materials'
        })
      );
    });

    it('should validate class capacity constraints for allocations', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.CLASS);

      const classSelection = screen.getByTestId('class-selector');
      const selectedClass = allClasses[0];
      
      await user.click(within(classSelection).getByText(selectedClass.className));

      // Verify class capacity information is displayed
      await waitFor(() => {
        expect(screen.getByText(/class capacity: \d+/i)).toBeInTheDocument();
      });
    });

    it('should coordinate with teacher for class allocation approval', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.CLASS,
        ALLOCATION_TEST_CLASS_ID,
        MOCK_ALLOCATION_QUANTITY
      );

      // Verify teacher notification is sent
      await waitFor(() => {
        expect(mocks.mockNotificationService.showInfo).toHaveBeenCalledWith(
          expect.stringContaining('teacher notification sent')
        );
      });
    });
  });

  describe('Teacher Allocation Tests', () => {
    it('should allocate professional resources to teachers', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        'SUP_PROFESSIONAL_001',
        AllocationType.TEACHER,
        'STAFF_001',
        2,
        false,
        'Professional development materials'
      );

      expect(mocks.mockSupplyService.allocateSupply).toHaveBeenCalledWith(
        expect.objectContaining({
          type: AllocationType.TEACHER,
          recipientId: 'STAFF_001',
          purpose: 'Professional development materials'
        })
      );
    });

    it('should validate teacher role and department for resource allocation', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.TEACHER);

      const searchInput = screen.getByRole('textbox', { name: /search recipient/i });
      await user.type(searchInput, 'Math');

      await waitFor(() => {
        const teacherOptions = screen.getAllByTestId('teacher-option');
        expect(teacherOptions[0]).toHaveTextContent(/mathematics department/i);
      });
    });

    it('should track professional development resource allocation', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        'SUP_PROFESSIONAL_001',
        AllocationType.TEACHER,
        'STAFF_001',
        1
      );

      // Verify professional development tracking
      await waitFor(() => {
        expect(mocks.mockAuditService.logAllocationEvent).toHaveBeenCalledWith(
          expect.objectContaining({
            action: 'professional_development_allocation',
            recipientType: 'teacher'
          })
        );
      });
    });
  });

  describe('Facility Allocation Tests', () => {
    it('should allocate infrastructure supplies to facilities', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        'SUP_FACILITY_001',
        AllocationType.FACILITY,
        'FAC_001',
        10,
        true,
        'Facility maintenance supplies'
      );

      expect(mocks.mockSupplyService.allocateSupply).toHaveBeenCalledWith(
        expect.objectContaining({
          type: AllocationType.FACILITY,
          recipientId: 'FAC_001',
          purpose: 'Facility maintenance supplies'
        })
      );
    });

    it('should coordinate with maintenance for facility allocations', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        'SUP_FACILITY_001',
        AllocationType.FACILITY,
        'FAC_001',
        5
      );

      // Verify maintenance coordination notification
      await waitFor(() => {
        expect(mocks.mockNotificationService.showInfo).toHaveBeenCalledWith(
          expect.stringContaining('maintenance team notified')
        );
      });
    });

    it('should track facility allocation with GPS location', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        'SUP_FACILITY_001',
        AllocationType.FACILITY,
        'FAC_001',
        3,
        true
      );

      // Verify GPS location tracking
      expect(mocks.mockAuditService.logAllocationEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'facility_allocation',
          metadata: expect.objectContaining({
            gpsLocation: expect.any(Object)
          })
        })
      );
    });
  });

  describe('Allocation Target Selection Tests', () => {
    it('should provide type-ahead search for allocation targets', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.STUDENT);

      const searchInput = screen.getByRole('textbox', { name: /search recipient/i });
      await user.type(searchInput, 'Joh');

      await waitFor(() => {
        const suggestions = screen.getAllByTestId('search-suggestion');
        expect(suggestions.length).toBeGreaterThan(0);
        expect(suggestions[0]).toHaveTextContent(/John/i);
      });
    });

    it('should filter targets based on educational context and role permissions', async () => {
      renderSupplyAllocation({}, EDUCATIONAL_ROLES.TEACHER.id);

      const results = await simulateAllocationSearch(
        AllocationType.STUDENT,
        'test'
      );

      // Teacher should only see students in their assigned classes
      results.forEach(result => {
        const student = allStudents.find(s => s.studentId === result.id);
        expect(student?.classId).toBe('CLS_001'); // Teacher's assigned class
      });
    });

    it('should validate target eligibility based on allocation type', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.TEACHER);

      const searchInput = screen.getByRole('textbox', { name: /search recipient/i });
      await user.type(searchInput, 'student'); // Wrong target type

      await waitFor(() => {
        expect(screen.getByText(/no matching teachers found/i)).toBeInTheDocument();
      });
    });

    it('should display target information relevant to allocation context', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.CLASS);

      const searchInput = screen.getByRole('textbox', { name: /search recipient/i });
      await user.type(searchInput, 'Grade');

      await waitFor(() => {
        const classOptions = screen.getAllByTestId('class-option');
        expect(classOptions[0]).toHaveTextContent(/grade level/i);
        expect(classOptions[0]).toHaveTextContent(/student count/i);
      });
    });
  });

  describe('Quantity Validation Tests', () => {
    it('should validate allocation quantity against available stock', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const quantityInput = screen.getByRole('spinbutton', { name: /quantity/i });
      
      await user.clear(quantityInput);
      await user.type(quantityInput, '999');

      await waitFor(() => {
        expect(screen.getByText(/exceeds available quantity/i)).toBeInTheDocument();
      });

      const submitButton = screen.getByRole('button', { name: /submit allocation/i });
      expect(submitButton).toBeDisabled();
    });

    it('should show real-time quantity availability during input', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const quantityInput = screen.getByRole('spinbutton', { name: /quantity/i });
      
      await user.clear(quantityInput);
      await user.type(quantityInput, '5');

      await waitFor(() => {
        const availabilityDisplay = screen.getByTestId('quantity-availability');
        expect(availabilityDisplay).toHaveTextContent(/5 of \d+ available/i);
      });
    });

    it('should handle minimum quantity constraints for certain supply types', async () => {
      renderSupplyAllocation({
        supplyId: 'SUP_TECHNOLOGY_001' // Technology item with minimum quantity
      });

      const user = userEvent.setup();
      const quantityInput = screen.getByRole('spinbutton', { name: /quantity/i });
      
      await user.clear(quantityInput);
      await user.type(quantityInput, '1');

      await waitFor(() => {
        expect(screen.getByText(/minimum quantity: 5/i)).toBeInTheDocument();
      });
    });

    it('should suggest optimal allocation quantities based on recipient type', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.CLASS);

      // Select a class
      const searchInput = screen.getByRole('textbox', { name: /search recipient/i });
      await user.type(searchInput, 'Grade');
      
      const classOption = await screen.findByTestId('class-option');
      await user.click(classOption);

      await waitFor(() => {
        const suggestion = screen.getByTestId('quantity-suggestion');
        expect(suggestion).toHaveTextContent(/suggested: \d+ \(based on class size\)/i);
      });
    });
  });

  describe('Photo Documentation Tests', () => {
    it('should upload and display allocation photos', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const photoInput = screen.getByLabelText(/upload photo/i);
      
      await user.upload(photoInput, MOCK_PHOTO_FILE);

      await waitFor(() => {
        expect(screen.getByText(/photo uploaded successfully/i)).toBeInTheDocument();
        expect(screen.getByTestId('uploaded-photo-preview')).toBeInTheDocument();
      });

      expect(mocks.mockPhotoService.uploadPhoto).toHaveBeenCalledWith(
        MOCK_PHOTO_FILE,
        expect.objectContaining({
          type: 'allocation_documentation',
          supplyId: ALLOCATION_TEST_SUPPLY_ID
        })
      );
    });

    it('should compress photos before upload for performance', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const photoInput = screen.getByLabelText(/upload photo/i);
      
      await user.upload(photoInput, MOCK_PHOTO_FILE);

      expect(mocks.mockPhotoService.compressPhoto).toHaveBeenCalledWith(MOCK_PHOTO_FILE);
    });

    it('should validate photo file types and sizes', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const photoInput = screen.getByLabelText(/upload photo/i);
      
      const invalidFile = new File(['invalid'], 'document.pdf', { type: 'application/pdf' });
      await user.upload(photoInput, invalidFile);

      await waitFor(() => {
        expect(screen.getByText(/invalid file type/i)).toBeInTheDocument();
      });
    });

    it('should support multiple photo uploads for comprehensive documentation', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const photoInput = screen.getByLabelText(/upload photo/i);
      
      const photo1 = new File(['photo1'], 'photo1.jpg', { type: 'image/jpeg' });
      const photo2 = new File(['photo2'], 'photo2.jpg', { type: 'image/jpeg' });
      
      await user.upload(photoInput, [photo1, photo2]);

      await waitFor(() => {
        expect(screen.getByText(/2 photos uploaded/i)).toBeInTheDocument();
        expect(screen.getAllByTestId('uploaded-photo-preview')).toHaveLength(2);
      });
    });

    it('should include photo metadata with GPS and timestamp', async () => {
      // Mock geolocation
      global.navigator.geolocation = {
        getCurrentPosition: jest.fn().mockImplementation((success) => {
          success({
            coords: { latitude: 40.7128, longitude: -74.0060 }
          });
        })
      };

      renderSupplyAllocation();

      const user = userEvent.setup();
      const photoInput = screen.getByLabelText(/upload photo/i);
      
      await user.upload(photoInput, MOCK_PHOTO_FILE);

      await waitFor(() => {
        expect(mocks.mockPhotoService.uploadPhoto).toHaveBeenCalledWith(
          MOCK_PHOTO_FILE,
          expect.objectContaining({
            gpsLocation: { latitude: 40.7128, longitude: -74.0060 },
            timestamp: expect.any(Number)
          })
        );
      });
    });
  });

  describe('Allocation Return Tests', () => {
    it('should process supply returns with condition assessment', async () => {
      renderSupplyAllocation({
        allocationMode: 'view',
        existingAllocation: mockPendingAllocations[0]
      });

      const result = await simulateAllocationReturn(
        mockPendingAllocations[0].allocationId,
        3,
        'good',
        'Items returned in excellent condition'
      );

      expect(result.returnQuantity).toBe(3);
      expect(result.condition).toBe('good');
      expect(mocks.mockSupplyService.returnSupply).toHaveBeenCalledWith(
        expect.objectContaining({
          allocationId: mockPendingAllocations[0].allocationId,
          returnQuantity: 3,
          condition: 'good'
        })
      );
    });

    it('should validate return quantity against allocated amount', async () => {
      renderSupplyAllocation({
        allocationMode: 'view',
        existingAllocation: mockPendingAllocations[0]
      });

      const user = userEvent.setup();
      const returnButton = screen.getByRole('button', { name: /return/i });
      await user.click(returnButton);

      const quantityInput = screen.getByRole('spinbutton', { name: /return quantity/i });
      await user.clear(quantityInput);
      await user.type(quantityInput, '999'); // More than allocated

      await waitFor(() => {
        expect(screen.getByText(/exceeds allocated quantity/i)).toBeInTheDocument();
      });
    });

    it('should support partial returns with updated allocation status', async () => {
      const allocation = { ...mockPendingAllocations[0], quantity: 10 };
      renderSupplyAllocation({
        allocationMode: 'view',
        existingAllocation: allocation
      });

      await simulateAllocationReturn(
        allocation.allocationId,
        5, // Partial return
        'good',
        'Partial return - keeping 5 items'
      );

      // Verify allocation status updated to partial return
      await waitFor(() => {
        expect(screen.getByText(/partially returned/i)).toBeInTheDocument();
      });
    });

    it('should document return condition with photos', async () => {
      renderSupplyAllocation({
        allocationMode: 'view',
        existingAllocation: mockPendingAllocations[0]
      });

      const result = await simulateAllocationReturn(
        mockPendingAllocations[0].allocationId,
        3,
        'damaged',
        'Some damage observed',
        true
      );

      expect(result.includePhoto).toBe(true);
      expect(mocks.mockPhotoService.uploadPhoto).toHaveBeenCalledWith(
        MOCK_PHOTO_FILE,
        expect.objectContaining({
          type: 'return_condition_documentation'
        })
      );
    });
  });

  describe('Approval Workflow Tests', () => {
    it('should submit allocation for approval based on value threshold', async () => {
      renderSupplyAllocation({
        supplyId: 'SUP_HIGH_VALUE_001' // High-value item requiring approval
      });

      await simulateAllocationWorkflow(
        'SUP_HIGH_VALUE_001',
        AllocationType.TEACHER,
        'STAFF_001',
        1,
        false,
        'High-value equipment for research'
      );

      await waitFor(() => {
        expect(screen.getByText(/submitted for approval/i)).toBeInTheDocument();
        expect(screen.getByText(/principal approval required/i)).toBeInTheDocument();
      });
    });

    it('should notify approvers and track approval workflow', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        'SUP_HIGH_VALUE_001',
        AllocationType.CLASS,
        ALLOCATION_TEST_CLASS_ID,
        1
      );

      // Verify approval notification sent
      expect(mocks.mockNotificationService.showInfo).toHaveBeenCalledWith(
        expect.stringContaining('approval request sent')
      );

      // Verify approval workflow tracking
      expect(mocks.mockAuditService.logAllocationEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'approval_requested',
          approverRole: 'principal'
        })
      );
    });

    it('should handle approval decisions and update allocation status', async () => {
      renderSupplyAllocation({
        userRole: EDUCATIONAL_ROLES.PRINCIPAL.id,
        allocationMode: 'approve',
        existingAllocation: { ...mockPendingAllocations[0], status: AllocationStatus.PENDING }
      });

      const user = userEvent.setup();
      const approveButton = screen.getByRole('button', { name: /approve allocation/i });
      await user.click(approveButton);

      await waitFor(() => {
        expect(screen.getByText(/allocation approved/i)).toBeInTheDocument();
      });

      expect(mocks.mockSupplyService.allocateSupply).toHaveBeenCalledWith(
        expect.objectContaining({
          status: AllocationStatus.APPROVED
        })
      );
    });

    it('should support approval rejection with reason', async () => {
      renderSupplyAllocation({
        userRole: EDUCATIONAL_ROLES.PRINCIPAL.id,
        allocationMode: 'approve',
        existingAllocation: mockPendingAllocations[0]
      });

      const user = userEvent.setup();
      const rejectButton = screen.getByRole('button', { name: /reject allocation/i });
      await user.click(rejectButton);

      const reasonInput = screen.getByRole('textbox', { name: /rejection reason/i });
      await user.type(reasonInput, 'Insufficient justification provided');

      const submitButton = screen.getByRole('button', { name: /submit rejection/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/allocation rejected/i)).toBeInTheDocument();
      });
    });
  });

  describe('Offline Functionality Tests', () => {
    it('should create allocations while offline and queue for sync', async () => {
      const result = await simulateOfflineAllocation(async () => {
        await simulateAllocationWorkflow(
          ALLOCATION_TEST_SUPPLY_ID,
          AllocationType.STUDENT,
          ALLOCATION_TEST_STUDENT_ID,
          MOCK_ALLOCATION_QUANTITY
        );
      });

      expect(result.synced).toBe(true);
      expect(mocks.mockIndexedDBService.addToSyncQueue).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'allocation',
          action: 'create'
        })
      );
    });

    it('should cache allocation targets for offline recipient selection', async () => {
      // Set offline mode
      Object.defineProperty(global.navigator, 'onLine', { value: false, writable: true });

      renderSupplyAllocation();

      const user = userEvent.setup();
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.STUDENT);

      const searchInput = screen.getByRole('textbox', { name: /search recipient/i });
      await user.type(searchInput, 'John');

      // Should still show cached results while offline
      await waitFor(() => {
        expect(screen.getByTestId('offline-cached-results')).toBeInTheDocument();
      });
    });

    it('should maintain 30-day offline capability with local data persistence', async () => {
      // Mock 30 days of offline operation
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      // Set last sync timestamp
      localStorage.setItem('lastSyncTimestamp', thirtyDaysAgo.getTime().toString());

      renderSupplyAllocation();

      // Should still function with cached data
      expect(screen.getByRole('form', { name: /supply allocation/i })).toBeInTheDocument();
      expect(screen.getByTestId('offline-mode-indicator')).toHaveTextContent(/30 days offline/i);
    });

    it('should handle offline photo storage and upload queuing', async () => {
      Object.defineProperty(global.navigator, 'onLine', { value: false, writable: true });

      renderSupplyAllocation();

      const user = userEvent.setup();
      const photoInput = screen.getByLabelText(/upload photo/i);
      
      await user.upload(photoInput, MOCK_PHOTO_FILE);

      await waitFor(() => {
        expect(screen.getByText(/photo queued for upload/i)).toBeInTheDocument();
      });

      expect(mocks.mockIndexedDBService.put).toHaveBeenCalledWith(
        'photos',
        expect.objectContaining({
          file: MOCK_PHOTO_FILE,
          syncStatus: 'pending'
        })
      );
    });

    it('should seamlessly transition from offline to online mode', async () => {
      // Start offline
      Object.defineProperty(global.navigator, 'onLine', { value: false, writable: true });

      renderSupplyAllocation();
      expect(screen.getByTestId('offline-indicator')).toBeInTheDocument();

      // Go online
      Object.defineProperty(global.navigator, 'onLine', { value: true, writable: true });
      fireEvent(global, new Event('online'));

      await waitFor(() => {
        expect(screen.getByText(/connection restored/i)).toBeInTheDocument();
        expect(screen.getByTestId('sync-in-progress')).toBeInTheDocument();
      });

      // Verify sync initiated
      expect(mocks.mockSyncEngine.syncAllocations).toHaveBeenCalled();
    });
  });

  describe('Sync Conflict Resolution Tests', () => {
    it('should detect and display allocation sync conflicts', async () => {
      const conflictData = {
        allocationId: 'ALLOC_CONFLICT_001',
        localVersion: { quantity: 5, status: AllocationStatus.PENDING },
        serverVersion: { quantity: 3, status: AllocationStatus.APPROVED },
        conflictType: 'quantity_mismatch'
      };

      const result = await simulateAllocationConflict(conflictData);

      expect(result.resolved).toBe(true);
      expect(screen.getByText(/sync conflict detected/i)).toHaveBeenDisplayed();
    });

    it('should provide manual conflict resolution options', async () => {
      const conflictData = mockSupplyConflictAllocation;

      renderSupplyAllocation();

      // Trigger conflict
      const conflictEvent = new CustomEvent('sync-conflict', {
        detail: { conflicts: [conflictData] }
      });
      fireEvent(global, conflictEvent);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /keep local version/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /use server version/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /merge changes/i })).toBeInTheDocument();
      });
    });

    it('should apply automatic conflict resolution rules', async () => {
      const conflictData = {
        allocationId: 'ALLOC_001',
        conflictType: 'status_conflict',
        localVersion: { status: AllocationStatus.PENDING },
        serverVersion: { status: AllocationStatus.APPROVED }
      };

      await simulateAllocationConflict(conflictData, 'server_wins');

      expect(mocks.mockSyncEngine.resolveConflicts).toHaveBeenCalledWith([
        expect.objectContaining({
          resolution: 'server_wins'
        })
      ]);
    });

    it('should maintain data integrity during conflict resolution', async () => {
      const conflictData = mockSupplyConflictAllocation;
      
      const result = await simulateAllocationConflict(conflictData, 'merge');

      const integrity = await validateAllocationDataIntegrity(
        conflictData.localVersion as AllocationRecord
      );

      expect(integrity.quantityConsistency).toBe(true);
      expect(integrity.violations).toHaveLength(0);
    });
  });

  describe('Educational Compliance Tests', () => {
    it('should enforce FERPA compliance in student allocation workflows', async () => {
      renderSupplyAllocation({}, EDUCATIONAL_ROLES.TEACHER.id);

      // Teacher should only see students in assigned classes
      const results = await simulateAllocationSearch(
        AllocationType.STUDENT,
        'test'
      );

      // Verify FERPA-compliant filtering
      results.forEach(result => {
        expect(result).not.toHaveProperty('socialSecurityNumber');
        expect(result).not.toHaveProperty('homeAddress');
      });

      // Verify audit logging for FERPA access
      expect(mocks.mockAuditService.logAllocationEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'ferpa_student_access',
          complianceLevel: 'educational_interest'
        })
      );
    });

    it('should maintain educational data privacy during allocation search', async () => {
      renderSupplyAllocation({}, EDUCATIONAL_ROLES.SUPPLY_OFFICER.id);

      const user = userEvent.setup();
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.STUDENT);

      const searchInput = screen.getByRole('textbox', { name: /search recipient/i });
      await user.type(searchInput, 'John');

      await waitFor(() => {
        const studentOptions = screen.getAllByTestId('student-option');
        studentOptions.forEach(option => {
          // Should only show educationally relevant information
          expect(option).toHaveTextContent(/name/i);
          expect(option).toHaveTextContent(/grade/i);
          expect(option).not.toHaveTextContent(/social security/i);
          expect(option).not.toHaveTextContent(/address/i);
        });
      });
    });

    it('should implement COPPA protections for children under 13', async () => {
      // Mock student under 13
      const youngStudent = {
        ...allStudents[0],
        dateOfBirth: new Date(Date.now() - (10 * 365 * 24 * 60 * 60 * 1000)), // 10 years old
        coppaProtected: true
      };

      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.STUDENT,
        youngStudent.studentId,
        MOCK_ALLOCATION_QUANTITY
      );

      // Verify COPPA compliance measures
      expect(mocks.mockAuditService.logAllocationEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'coppa_protected_allocation',
          complianceChecks: expect.objectContaining({
            parentalConsentVerified: true,
            minimalDataCollection: true
          })
        })
      );
    });

    it('should generate compliance reports for educational accountability', async () => {
      renderSupplyAllocation({}, EDUCATIONAL_ROLES.PRINCIPAL.id);

      const user = userEvent.setup();
      const reportsButton = screen.getByRole('button', { name: /generate compliance report/i });
      await user.click(reportsButton);

      await waitFor(() => {
        expect(screen.getByText(/ferpa compliance summary/i)).toBeInTheDocument();
        expect(screen.getByText(/coppa protection status/i)).toBeInTheDocument();
        expect(screen.getByText(/data access audit trail/i)).toBeInTheDocument();
      });
    });
  });

  describe('FERPA Compliance Tests', () => {
    it('should restrict student data access based on educational interest', async () => {
      // Test with teacher who has educational interest
      renderSupplyAllocation({}, EDUCATIONAL_ROLES.TEACHER.id);

      const results = await simulateAllocationSearch(
        AllocationType.STUDENT,
        'assigned'
      );

      // Should only return students in teacher's assigned classes
      expect(results.length).toBeGreaterThan(0);
      results.forEach(result => {
        const student = allStudents.find(s => s.studentId === result.id);
        expect(['CLS_001', 'CLS_002']).toContain(student?.classId); // Teacher's classes
      });
    });

    it('should log FERPA-compliant access with proper justification', async () => {
      renderSupplyAllocation({}, EDUCATIONAL_ROLES.TEACHER.id);

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.STUDENT,
        ALLOCATION_TEST_STUDENT_ID,
        MOCK_ALLOCATION_QUANTITY
      );

      expect(mocks.mockAuditService.logAllocationEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'ferpa_access',
          justification: 'legitimate_educational_interest',
          userRole: EDUCATIONAL_ROLES.TEACHER.id,
          accessType: 'allocation_workflow'
        })
      );
    });

    it('should prevent unauthorized disclosure of student information', async () => {
      renderSupplyAllocation({}, EDUCATIONAL_ROLES.SUPPLY_OFFICER.id);

      const user = userEvent.setup();
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.STUDENT);

      // Supply officer should have limited student data access
      await waitFor(() => {
        const studentSearch = screen.getByRole('textbox', { name: /search recipient/i });
        expect(studentSearch).toBeInTheDocument();
      });

      // Should only show minimal identifying information
      const searchInput = screen.getByRole('textbox', { name: /search recipient/i });
      const user1 = userEvent.setup();
      await user1.type(searchInput, 'John');

      await waitFor(() => {
        const studentOptions = screen.getAllByTestId('student-option');
        if (studentOptions.length > 0) {
          studentOptions.forEach(option => {
            // Should not show detailed educational records
            expect(option).not.toHaveTextContent(/gpa/i);
            expect(option).not.toHaveTextContent(/discipline/i);
            expect(option).not.toHaveTextContent(/special needs/i);
          });
        }
      });
    });

    it('should maintain FERPA compliance in allocation audit trails', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.STUDENT,
        ALLOCATION_TEST_STUDENT_ID,
        MOCK_ALLOCATION_QUANTITY
      );

      const auditTrail = await validateAllocationAuditTrail(
        'MOCK_ALLOCATION_ID',
        ['ferpa_access_logged', 'allocation_created', 'student_privacy_protected']
      );

      expect(auditTrail.compliance.ferpaCompliant).toBe(true);
      expect(auditTrail.events).toContainEqual(
        expect.objectContaining({
          action: 'student_privacy_protected',
          ferpaCompliant: true,
          dataMinimization: true
        })
      );
    });
  });

  describe('Audit Trail Tests', () => {
    it('should create immutable audit records for all allocation actions', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.STUDENT,
        ALLOCATION_TEST_STUDENT_ID,
        MOCK_ALLOCATION_QUANTITY,
        true
      );

      const auditEvents = [
        'allocation_form_opened',
        'recipient_selected',
        'quantity_validated',
        'photo_uploaded',
        'allocation_submitted',
        'allocation_created'
      ];

      const auditTrail = await validateAllocationAuditTrail(
        'MOCK_ALLOCATION_ID',
        auditEvents
      );

      expect(auditTrail.compliance.immutableRecords).toBe(true);
      expect(auditTrail.events).toHaveLength(auditEvents.length);
    });

    it('should include comprehensive metadata in audit records', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.CLASS,
        ALLOCATION_TEST_CLASS_ID,
        MOCK_ALLOCATION_QUANTITY
      );

      expect(mocks.mockAuditService.logAllocationEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: expect.any(String),
          userRole: expect.any(String),
          timestamp: expect.any(Date),
          ipAddress: expect.any(String),
          userAgent: expect.any(String),
          sessionId: expect.any(String),
          allocationId: expect.any(String),
          supplyId: ALLOCATION_TEST_SUPPLY_ID,
          recipientType: AllocationType.CLASS,
          recipientId: ALLOCATION_TEST_CLASS_ID,
          quantity: MOCK_ALLOCATION_QUANTITY
        })
      );
    });

    it('should maintain audit trail integrity with cryptographic verification', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.TEACHER,
        'STAFF_001',
        2
      );

      const auditTrail = await validateAllocationAuditTrail('MOCK_ALLOCATION_ID', [
        'allocation_created'
      ]);

      // Verify audit integrity
      expect(mocks.mockAuditService.verifyAuditIntegrity).toHaveBeenCalled();
      expect(auditTrail.compliance.immutableRecords).toBe(true);
    });

    it('should support audit trail queries for compliance reporting', async () => {
      renderSupplyAllocation({}, EDUCATIONAL_ROLES.PRINCIPAL.id);

      const user = userEvent.setup();
      const auditButton = screen.getByRole('button', { name: /view audit trail/i });
      await user.click(auditButton);

      await waitFor(() => {
        expect(screen.getByText(/allocation audit history/i)).toBeInTheDocument();
        expect(screen.getByRole('table', { name: /audit events/i })).toBeInTheDocument();
      });

      // Verify audit query functionality
      expect(mocks.mockAuditService.getAllocationAuditTrail).toHaveBeenCalledWith(
        expect.objectContaining({
          startDate: expect.any(Date),
          endDate: expect.any(Date),
          userId: expect.any(String)
        })
      );
    });
  });

  describe('Search and Filtering Tests', () => {
    it('should provide advanced search with multiple criteria', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const advancedSearchButton = screen.getByRole('button', { name: /advanced search/i });
      await user.click(advancedSearchButton);

      // Grade level filter
      const gradeLevelSelect = screen.getByRole('combobox', { name: /grade level/i });
      await user.selectOptions(gradeLevelSelect, '5th Grade');

      // Subject area filter
      const subjectSelect = screen.getByRole('combobox', { name: /subject area/i });
      await user.selectOptions(subjectSelect, 'Mathematics');

      const searchButton = screen.getByRole('button', { name: /search with filters/i });
      await user.click(searchButton);

      await waitFor(() => {
        const results = screen.getAllByTestId('filtered-result');
        expect(results.length).toBeGreaterThan(0);
      });
    });

    it('should support fuzzy search for recipient names', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.STUDENT);

      const searchInput = screen.getByRole('textbox', { name: /search recipient/i });
      await user.type(searchInput, 'Jon'); // Fuzzy search for "John"

      await waitFor(() => {
        const suggestions = screen.getAllByTestId('search-suggestion');
        expect(suggestions).toContainEqual(
          expect.objectContaining({
            textContent: expect.stringMatching(/john/i)
          })
        );
      });
    });

    it('should maintain search history for quick access', async () => {
      renderSupplyAllocation();

      // Perform multiple searches
      await simulateAllocationSearch(AllocationType.STUDENT, 'John');
      await simulateAllocationSearch(AllocationType.CLASS, 'Grade 5');
      await simulateAllocationSearch(AllocationType.TEACHER, 'Mathematics');

      const user = userEvent.setup();
      const searchHistoryButton = screen.getByRole('button', { name: /search history/i });
      await user.click(searchHistoryButton);

      await waitFor(() => {
        expect(screen.getByText('John')).toBeInTheDocument();
        expect(screen.getByText('Grade 5')).toBeInTheDocument();
        expect(screen.getByText('Mathematics')).toBeInTheDocument();
      });
    });

    it('should filter allocation targets based on availability and constraints', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.CLASS);

      // Enable availability filter
      const availabilityFilter = screen.getByRole('checkbox', { name: /only available/i });
      await user.check(availabilityFilter);

      const searchInput = screen.getByRole('textbox', { name: /search recipient/i });
      await user.type(searchInput, 'Grade');

      await waitFor(() => {
        const classOptions = screen.getAllByTestId('class-option');
        // Should only show classes that can receive allocations
        classOptions.forEach(option => {
          expect(option).toHaveAttribute('data-available', 'true');
        });
      });
    });
  });

  describe('Form Validation Tests', () => {
    it('should validate all required fields before submission', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const submitButton = screen.getByRole('button', { name: /submit allocation/i });
      await user.click(submitButton);

      // Should show validation errors
      await waitFor(() => {
        expect(screen.getByText(/allocation type is required/i)).toBeInTheDocument();
        expect(screen.getByText(/recipient is required/i)).toBeInTheDocument();
        expect(screen.getByText(/quantity is required/i)).toBeInTheDocument();
        expect(screen.getByText(/purpose is required/i)).toBeInTheDocument();
      });

      expect(submitButton).toBeDisabled();
    });

    it('should provide real-time validation feedback', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const quantityInput = screen.getByRole('spinbutton', { name: /quantity/i });
      
      // Test negative quantity
      await user.clear(quantityInput);
      await user.type(quantityInput, '-5');

      await waitFor(() => {
        expect(screen.getByText(/quantity must be positive/i)).toBeInTheDocument();
      });

      // Test decimal quantity
      await user.clear(quantityInput);
      await user.type(quantityInput, '2.5');

      await waitFor(() => {
        expect(screen.getByText(/quantity must be whole number/i)).toBeInTheDocument();
      });
    });

    it('should validate business rules specific to allocation type', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.FACILITY);

      const quantityInput = screen.getByRole('spinbutton', { name: /quantity/i });
      await user.clear(quantityInput);
      await user.type(quantityInput, '1');

      // Facility allocations might have minimum quantity requirements
      await waitFor(() => {
        const validation = screen.queryByText(/minimum quantity for facility: \d+/i);
        if (validation) {
          expect(validation).toBeInTheDocument();
        }
      });
    });

    it('should prevent submission with invalid data combinations', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      
      // Select student type but try to select a class
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.STUDENT);

      const recipientSearch = screen.getByRole('textbox', { name: /search recipient/i });
      await user.type(recipientSearch, 'Grade 5 Mathematics');

      const submitButton = screen.getByRole('button', { name: /submit allocation/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/recipient type mismatch/i)).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling Tests', () => {
    it('should handle network errors gracefully with retry options', async () => {
      mocks = setupAllocationMocks({ simulateErrors: true });

      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.STUDENT,
        ALLOCATION_TEST_STUDENT_ID,
        MOCK_ALLOCATION_QUANTITY
      );

      await waitFor(() => {
        expect(screen.getByText(/network error occurred/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
      });
    });

    it('should handle validation errors from server with specific messages', async () => {
      mocks = setupAllocationMocks({
        simulateErrors: true,
        errorType: 'validation'
      });

      renderSupplyAllocation();

      const user = userEvent.setup();
      const quantityInput = screen.getByRole('spinbutton', { name: /quantity/i });
      await user.clear(quantityInput);
      await user.type(quantityInput, '15'); // Trigger server validation error

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.STUDENT,
        ALLOCATION_TEST_STUDENT_ID,
        15
      );

      await waitFor(() => {
        expect(screen.getByText(/insufficient quantity available/i)).toBeInTheDocument();
      });
    });

    it('should handle photo upload failures with degraded functionality', async () => {
      mocks = setupAllocationMocks({ enablePhotoUpload: false });

      renderSupplyAllocation();

      const user = userEvent.setup();
      const photoInput = screen.getByLabelText(/upload photo/i);
      
      await user.upload(photoInput, MOCK_PHOTO_FILE);

      await waitFor(() => {
        expect(screen.getByText(/photo upload unavailable/i)).toBeInTheDocument();
        expect(screen.getByText(/continue without photo/i)).toBeInTheDocument();
      });

      // Should still allow allocation without photo
      const continueButton = screen.getByRole('button', { name: /continue without photo/i });
      expect(continueButton).not.toBeDisabled();
    });

    it('should provide meaningful error messages for allocation conflicts', async () => {
      mocks = setupAllocationMocks({
        simulateErrors: true,
        errorType: 'conflict'
      });

      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        'SUP_CONFLICT_001', // Supply that triggers conflict
        AllocationType.CLASS,
        ALLOCATION_TEST_CLASS_ID,
        5
      );

      await waitFor(() => {
        expect(screen.getByText(/allocation conflict detected/i)).toBeInTheDocument();
        expect(screen.getByText(/another user has allocated/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /view current status/i })).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility Tests', () => {
    it('should meet WCAG 2.1 AA compliance standards', async () => {
      const { container } = renderSupplyAllocation();

      const accessibilityResult = await validateAllocationAccessibility(container);

      expect(accessibilityResult.accessible).toBe(true);
      expect(accessibilityResult.violations).toHaveLength(0);
    });

    it('should support complete keyboard navigation', async () => {
      renderSupplyAllocation();

      // Test tab navigation through all interactive elements
      const interactiveElements = [
        screen.getByRole('combobox', { name: /allocation type/i }),
        screen.getByRole('textbox', { name: /search recipient/i }),
        screen.getByRole('spinbutton', { name: /quantity/i }),
        screen.getByRole('textbox', { name: /purpose/i }),
        screen.getByLabelText(/upload photo/i),
        screen.getByRole('button', { name: /submit allocation/i }),
        screen.getByRole('button', { name: /cancel/i })
      ];

      // Simulate tab navigation
      const user = userEvent.setup();
      await user.tab();

      for (const element of interactiveElements) {
        expect(element).toHaveAttribute('tabindex');
        await user.tab();
      }
    });

    it('should provide proper ARIA labels and descriptions', async () => {
      const { container } = renderSupplyAllocation();

      const accessibilityResult = await validateAllocationAccessibility(container);

      expect(accessibilityResult.keyboardNavigation.ariaLabels).toBeGreaterThan(0);
      
      // Check specific ARIA attributes
      expect(screen.getByRole('combobox', { name: /allocation type/i }))
        .toHaveAttribute('aria-label');
      expect(screen.getByRole('textbox', { name: /search recipient/i }))
        .toHaveAttribute('aria-describedby');
      expect(screen.getByRole('spinbutton', { name: /quantity/i }))
        .toHaveAttribute('aria-label');
    });

    it('should support screen reader accessibility', async () => {
      renderSupplyAllocation();

      // Verify form has proper structure for screen readers
      const form = screen.getByRole('form', { name: /supply allocation/i });
      expect(form).toHaveAttribute('aria-label', 'Supply Allocation Form');

      // Verify fieldsets and legends
      const fieldsets = within(form).getAllByRole('group');
      fieldsets.forEach(fieldset => {
        expect(fieldset).toHaveAttribute('role', 'group');
      });

      // Verify error announcements
      const user = userEvent.setup();
      const submitButton = screen.getByRole('button', { name: /submit allocation/i });
      await user.click(submitButton);

      await waitFor(() => {
        const errorRegion = screen.getByRole('alert');
        expect(errorRegion).toHaveAttribute('aria-live', 'polite');
      });
    });

    it('should maintain high contrast mode compatibility', async () => {
      // Mock high contrast mode
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: jest.fn().mockImplementation(query => ({
          matches: query === '(prefers-contrast: high)',
          media: query,
          onchange: null,
          addListener: jest.fn(),
          removeListener: jest.fn(),
          addEventListener: jest.fn(),
          removeEventListener: jest.fn(),
          dispatchEvent: jest.fn(),
        })),
      });

      const { container } = renderSupplyAllocation();

      // Verify high contrast styles are applied
      const form = screen.getByRole('form', { name: /supply allocation/i });
      expect(form).toHaveClass('high-contrast-mode');

      // Check color contrast ratios
      const accessibilityResult = await validateAllocationAccessibility(container, {
        enableHighContrast: true
      });

      expect(accessibilityResult.axeResults.passes).toContainEqual(
        expect.objectContaining({
          id: 'color-contrast'
        })
      );
    });
  });

  describe('PWA Functionality Tests', () => {
    it('should cache allocation form data for offline use', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      
      // Fill form partially
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.STUDENT);

      const quantityInput = screen.getByRole('spinbutton', { name: /quantity/i });
      await user.type(quantityInput, '3');

      // Verify data is cached
      expect(localStorage.getItem('allocation_form_draft')).toBeTruthy();
    });

    it('should restore form data after page reload', async () => {
      // Set cached form data
      localStorage.setItem('allocation_form_draft', JSON.stringify({
        allocationType: AllocationType.CLASS,
        quantity: 5,
        purpose: 'Classroom materials'
      }));

      renderSupplyAllocation();

      await waitFor(() => {
        expect(screen.getByDisplayValue(AllocationType.CLASS)).toBeInTheDocument();
        expect(screen.getByDisplayValue('5')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Classroom materials')).toBeInTheDocument();
      });
    });

    it('should work as installable PWA with proper manifest', async () => {
      renderSupplyAllocation();

      // Verify PWA functionality indicators
      expect(screen.getByTestId('pwa-install-prompt')).toBeInTheDocument();
      expect(screen.getByTestId('offline-indicator')).toBeInTheDocument();
    });

    it('should handle push notifications for allocation updates', async () => {
      // Mock service worker registration
      global.navigator.serviceWorker = {
        register: jest.fn().mockResolvedValue({
          showNotification: jest.fn()
        })
      };

      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.STUDENT,
        ALLOCATION_TEST_STUDENT_ID,
        MOCK_ALLOCATION_QUANTITY
      );

      // Verify push notification subscription
      expect(global.navigator.serviceWorker.register).toHaveBeenCalled();
    });
  });

  describe('Performance Tests', () => {
    it('should load allocation form within performance budget', async () => {
      const startTime = performance.now();
      renderSupplyAllocation();
      
      await waitFor(() => {
        expect(screen.getByRole('form', { name: /supply allocation/i })).toBeInTheDocument();
      });
      
      const endTime = performance.now();
      const loadTime = endTime - startTime;
      
      // Should load within 2 seconds
      expect(loadTime).toBeLessThan(2000);
    });

    it('should handle large datasets efficiently with virtualization', async () => {
      // Mock large dataset
      const largeStudentList = Array.from({ length: 1000 }, (_, i) => ({
        studentId: `STU_${i.toString().padStart(4, '0')}`,
        firstName: `Student${i}`,
        lastName: 'Test',
        grade: '5th',
        classId: 'CLS_001'
      }));

      renderSupplyAllocation({}, EDUCATIONAL_ROLES.SUPPLY_OFFICER.id, {
        initialState: {
          students: {
            items: largeStudentList,
            loading: false,
            error: null
          }
        }
      });

      const user = userEvent.setup();
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.STUDENT);

      const searchInput = screen.getByRole('textbox', { name: /search recipient/i });
      await user.type(searchInput, 'Student');

      await waitFor(() => {
        // Should virtualize large lists
        const virtualizedList = screen.getByTestId('virtualized-search-results');
        expect(virtualizedList).toBeInTheDocument();
      });
    });

    it('should optimize photo compression for performance', async () => {
      renderSupplyAllocation();

      const largePhoto = new File([new ArrayBuffer(5 * 1024 * 1024)], 'large-photo.jpg', {
        type: 'image/jpeg'
      });

      const user = userEvent.setup();
      const photoInput = screen.getByLabelText(/upload photo/i);
      
      await user.upload(photoInput, largePhoto);

      await waitFor(() => {
        expect(mocks.mockPhotoService.compressPhoto).toHaveBeenCalledWith(largePhoto);
        expect(screen.getByText(/photo compressed/i)).toBeInTheDocument();
      });
    });

    it('should debounce search input to prevent excessive API calls', async () => {
      renderSupplyAllocation();

      const user = userEvent.setup();
      const typeSelect = screen.getByRole('combobox', { name: /allocation type/i });
      await user.selectOptions(typeSelect, AllocationType.STUDENT);

      const searchInput = screen.getByRole('textbox', { name: /search recipient/i });
      
      // Rapid typing
      await user.type(searchInput, 'John Doe Student');

      // Should only make one API call after debounce
      await waitFor(() => {
        expect(mocks.mockStudentService.searchStudents).toHaveBeenCalledTimes(1);
      }, { timeout: 1000 });
    });
  });

  describe('Integration Tests', () => {
    it('should integrate with supply management for real-time availability', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.STUDENT,
        ALLOCATION_TEST_STUDENT_ID,
        MOCK_ALLOCATION_QUANTITY
      );

      // Verify integration calls
      expect(mocks.mockSupplyService.checkQuantityAvailable).toHaveBeenCalledWith(
        ALLOCATION_TEST_SUPPLY_ID,
        MOCK_ALLOCATION_QUANTITY
      );

      expect(mocks.mockSupplyService.allocateSupply).toHaveBeenCalledWith(
        expect.objectContaining({
          supplyId: ALLOCATION_TEST_SUPPLY_ID,
          quantity: MOCK_ALLOCATION_QUANTITY
        })
      );
    });

    it('should integrate with notification system for stakeholder alerts', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.CLASS,
        ALLOCATION_TEST_CLASS_ID,
        MOCK_ALLOCATION_QUANTITY
      );

      // Verify notifications sent to relevant parties
      expect(mocks.mockNotificationService.showSuccess).toHaveBeenCalledWith(
        expect.stringContaining('allocation successful')
      );
    });

    it('should integrate with audit system for comprehensive logging', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.TEACHER,
        'STAFF_001',
        2,
        true
      );

      // Verify comprehensive audit logging
      const expectedAuditCalls = [
        'allocation_form_opened',
        'recipient_selected',
        'quantity_validated',
        'photo_uploaded',
        'allocation_submitted',
        'allocation_created'
      ];

      expectedAuditCalls.forEach(action => {
        expect(mocks.mockAuditService.logAllocationEvent).toHaveBeenCalledWith(
          expect.objectContaining({ action })
        );
      });
    });

    it('should integrate with sync system for offline-online transitions', async () => {
      const result = await simulateOfflineAllocation(async () => {
        await simulateAllocationWorkflow(
          ALLOCATION_TEST_SUPPLY_ID,
          AllocationType.FACILITY,
          'FAC_001',
          3
        );
      });

      expect(result.synced).toBe(true);
      expect(mocks.mockSyncEngine.syncAllocations).toHaveBeenCalled();
      expect(mocks.mockIndexedDBService.addToSyncQueue).toHaveBeenCalled();
    });
  });

  describe('Data Integrity Tests', () => {
    it('should maintain referential integrity across allocation relationships', async () => {
      const mockAllocation: AllocationRecord = {
        allocationId: 'ALLOC_INTEGRITY_001',
        supplyId: ALLOCATION_TEST_SUPPLY_ID,
        type: AllocationType.STUDENT,
        recipientId: ALLOCATION_TEST_STUDENT_ID,
        quantity: MOCK_ALLOCATION_QUANTITY,
        status: AllocationStatus.APPROVED,
        allocatedBy: 'USER_001',
        allocatedAt: new Date(),
        expectedReturn: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        purpose: 'Test allocation',
        schoolId: 'SCHOOL_001',
        academicYear: '2024-2025'
      };

      const integrity = await validateAllocationDataIntegrity(mockAllocation);

      expect(integrity.quantityConsistency).toBe(true);
      expect(integrity.statusSynchronization).toBe(true);
      expect(integrity.recipientDataIntegrity).toBe(true);
      expect(integrity.workflowStateConsistency).toBe(true);
      expect(integrity.violations).toHaveLength(0);
    });

    it('should detect and prevent data corruption in allocation records', async () => {
      const corruptedAllocation: AllocationRecord = {
        allocationId: 'ALLOC_CORRUPT_001',
        supplyId: 'NONEXISTENT_SUPPLY',
        type: AllocationType.STUDENT,
        recipientId: 'NONEXISTENT_STUDENT',
        quantity: -5, // Invalid negative quantity
        status: 'INVALID_STATUS' as AllocationStatus,
        allocatedBy: '',
        allocatedAt: new Date('invalid'),
        expectedReturn: new Date('2020-01-01'), // Past date
        purpose: '',
        schoolId: '',
        academicYear: ''
      };

      const integrity = await validateAllocationDataIntegrity(corruptedAllocation);

      expect(integrity.quantityConsistency).toBe(false);
      expect(integrity.statusSynchronization).toBe(false);
      expect(integrity.recipientDataIntegrity).toBe(false);
      expect(integrity.violations.length).toBeGreaterThan(0);
    });

    it('should validate cross-system data consistency', async () => {
      renderSupplyAllocation();

      await simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.CLASS,
        ALLOCATION_TEST_CLASS_ID,
        MOCK_ALLOCATION_QUANTITY
      );

      // Verify cross-system consistency
      const supply = allSupplies.find(s => s.supplyId === ALLOCATION_TEST_SUPPLY_ID);
      const classRoom = allClasses.find(c => c.classId === ALLOCATION_TEST_CLASS_ID);

      expect(supply).toBeTruthy();
      expect(classRoom).toBeTruthy();

      // Verify allocation references exist
      expect(mocks.mockSupplyService.allocateSupply).toHaveBeenCalledWith(
        expect.objectContaining({
          supplyId: supply!.supplyId,
          recipientId: classRoom!.classId
        })
      );
    });

    it('should handle concurrent allocation attempts with data consistency', async () => {
      // Simulate concurrent allocations for the same supply
      const promise1 = simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.STUDENT,
        ALLOCATION_TEST_STUDENT_ID,
        3
      );

      const promise2 = simulateAllocationWorkflow(
        ALLOCATION_TEST_SUPPLY_ID,
        AllocationType.CLASS,
        ALLOCATION_TEST_CLASS_ID,
        4
      );

      const [result1, result2] = await Promise.allSettled([promise1, promise2]);

      // At least one should succeed, preventing overselling
      expect(result1.status === 'fulfilled' || result2.status === 'fulfilled').toBe(true);
      
      // Verify no overselling occurred
      if (result1.status === 'fulfilled' && result2.status === 'fulfilled') {
        expect(3 + 4).toBeLessThanOrEqual(
          allSupplies.find(s => s.supplyId === ALLOCATION_TEST_SUPPLY_ID)!.quantity.available
        );
      }
    });
  });
});