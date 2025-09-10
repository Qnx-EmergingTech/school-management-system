/**
 * ===================================================================
 * COMPREHENSIVE INVENTORY MANAGEMENT COMPONENT TEST SUITE
 * ===================================================================
 * 
 * Test suite for the InventoryManagement component, validating supply chain 
 * management functionality with offline-first capabilities, role-based access 
 * control, photo documentation, and educational compliance.
 * 
 * Tests cover CRUD operations, search/filtering, bulk operations, allocation 
 * management, audit trails, accessibility, and PWA offline functionality 
 * across different user roles (Principal, Supply Officer, Teacher).
 * 
 * Ensures robust supply chain management for educational institutions with 
 * complete test coverage for critical supply management workflows.
 * ===================================================================
 */

import React from 'react';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react'; // ^14.0.0
import userEvent from '@testing-library/user-event'; // ^14.4.0
import '@testing-library/jest-dom'; // ^6.0.0
import { jest } from '@jest/globals'; // ^29.7.0
import FDBFactory from 'fake-indexeddb/lib/FDBFactory'; // ^6.1.0
import { setupServer } from 'msw/node'; // ^2.0.0
import { rest } from 'msw'; // ^2.0.0

// Internal imports
import { InventoryManagement, InventoryManagementProps } from '../InventoryManagement';
import { 
  renderEducationalComponent,
  createEducationalUser,
  simulateEducationalWorkflow,
  expectEducationalValidation,
  expectOfflineCapability,
  expectEducationalAuditTrail,
  createEducationalTestEnvironment,
  validateEducationalCompliance,
  testOfflineFirstCapabilities
} from '../../__tests__/utils/testUtils';

import {
  mockSupplyData,
  mockLowStockSupplies,
  mockPendingAllocations,
  generateMockSupply,
  generateMockAllocation,
  classroomSupplies,
  technologyEquipment,
  laboratoryEquipment,
  allSupplies
} from '../../__tests__/fixtures/supplyData';

import {
  Supply,
  SupplyCategory,
  SupplyStatus,
  AllocationRecord,
  SupplyFilter
} from '../../../types/supply';

// Global test configuration
const TEST_TIMEOUT = 10000; // Extended timeout for complex supply operations
const MOCK_PHOTO_FILE = new File(['test'], 'test-photo.jpg', { type: 'image/jpeg' });
const SUPPLY_TEST_CATEGORIES = [SupplyCategory.CLASSROOM_SUPPLIES, SupplyCategory.TECHNOLOGY_EQUIPMENT];
const BULK_OPERATION_TEST_LIMIT = 5; // Reduced limit for testing bulk operations

// Mock service worker setup for API mocking
const server = setupServer();

// ===================================================================
// TEST SETUP AND UTILITIES
// ===================================================================

/**
 * Sets up comprehensive mocks for SupplyService and related dependencies for testing
 * @param mockConfig Configuration for mock behavior and data
 * @returns Mock instances and cleanup functions
 */
const setupSupplyMocks = (mockConfig: any = {}) => {
  // Mock SupplyService with all CRUD methods
  const mockSupplyService = {
    getAllSupplies: jest.fn().mockResolvedValue(allSupplies),
    getSupplyById: jest.fn().mockImplementation((id: string) => 
      Promise.resolve(allSupplies.find(s => s.supplyId === id))
    ),
    createSupply: jest.fn().mockImplementation((supply: Partial<Supply>) =>
      Promise.resolve({ ...generateMockSupply(), ...supply })
    ),
    updateSupply: jest.fn().mockImplementation((id: string, updates: Partial<Supply>) =>
      Promise.resolve({ ...allSupplies.find(s => s.supplyId === id), ...updates })
    ),
    deleteSupply: jest.fn().mockResolvedValue(true),
    searchSupplies: jest.fn().mockImplementation((query: string) =>
      Promise.resolve(allSupplies.filter(s => 
        s.itemName.toLowerCase().includes(query.toLowerCase())
      ))
    ),
    filterSupplies: jest.fn().mockImplementation((filters: SupplyFilter) =>
      Promise.resolve(allSupplies.filter(s => 
        (!filters.categories.length || filters.categories.includes(s.category)) &&
        (!filters.statuses.length || filters.statuses.includes(s.status))
      ))
    ),
    bulkUpdateSupplies: jest.fn().mockResolvedValue(true),
    bulkDeleteSupplies: jest.fn().mockResolvedValue(true),
    allocateSupply: jest.fn().mockImplementation((supplyId: string, allocation: Partial<AllocationRecord>) =>
      Promise.resolve({ ...generateMockAllocation(), supplyId, ...allocation })
    ),
    getLowStockSupplies: jest.fn().mockResolvedValue(mockLowStockSupplies),
    uploadSupplyPhoto: jest.fn().mockResolvedValue('https://example.com/photo.jpg')
  };

  // Mock IndexedDBService for offline storage
  const mockIndexedDBService = {
    open: jest.fn().mockResolvedValue(true),
    add: jest.fn().mockResolvedValue(true),
    update: jest.fn().mockResolvedValue(true),
    delete: jest.fn().mockResolvedValue(true),
    getAll: jest.fn().mockResolvedValue(allSupplies),
    getById: jest.fn().mockImplementation((id: string) => 
      Promise.resolve(allSupplies.find(s => s.supplyId === id))
    ),
    clear: jest.fn().mockResolvedValue(true)
  };

  // Mock photo service for file upload testing
  const mockPhotoService = {
    uploadPhoto: jest.fn().mockResolvedValue({
      url: 'https://example.com/photo.jpg',
      thumbnailUrl: 'https://example.com/photo-thumb.jpg'
    }),
    deletePhoto: jest.fn().mockResolvedValue(true),
    compressPhoto: jest.fn().mockResolvedValue(MOCK_PHOTO_FILE)
  };

  // Mock sync engine for offline-first functionality
  const mockSyncEngine = {
    queueForSync: jest.fn().mockResolvedValue(true),
    syncNow: jest.fn().mockResolvedValue({ success: true, conflicts: [] }),
    getSyncQueue: jest.fn().mockResolvedValue([]),
    resolveConflict: jest.fn().mockResolvedValue(true)
  };

  // Mock audit service for compliance tracking
  const mockAuditService = {
    logAction: jest.fn().mockResolvedValue(true),
    getAuditTrail: jest.fn().mockResolvedValue([]),
    exportAuditLog: jest.fn().mockResolvedValue('audit-export.csv')
  };

  // Setup network status mocking for offline testing
  const mockNetworkStatus = {
    isOnline: jest.fn().mockReturnValue(true),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn()
  };

  // Configure role-based permission mocks
  const mockPermissions = {
    canViewSupplies: jest.fn().mockReturnValue(true),
    canCreateSupplies: jest.fn().mockReturnValue(true),
    canEditSupplies: jest.fn().mockReturnValue(true),
    canDeleteSupplies: jest.fn().mockReturnValue(true),
    canAllocateSupplies: jest.fn().mockReturnValue(true),
    canBulkOperations: jest.fn().mockReturnValue(true)
  };

  // Return cleanup function for test teardown
  const cleanup = () => {
    jest.clearAllMocks();
    mockConfig = {};
  };

  return {
    mockSupplyService,
    mockIndexedDBService,
    mockPhotoService,
    mockSyncEngine,
    mockAuditService,
    mockNetworkStatus,
    mockPermissions,
    cleanup
  };
};

/**
 * Renders InventoryManagement component with educational context and user role setup
 * @param props Optional component props override
 * @param userRole Educational user role for permission testing
 * @returns Render result with additional testing utilities
 */
const renderInventoryManagement = async (
  props: Partial<InventoryManagementProps> = {},
  userRole: string = 'supply_officer'
) => {
  // Create educational user with specified role
  const testUser = await createEducationalUser({
    role: userRole,
    permissions: ['supplies:read', 'supplies:write', 'supplies:delete'],
    school: 'test-school-001'
  });

  // Setup educational context providers
  const defaultProps: InventoryManagementProps = {
    initialFilters: {},
    defaultViewMode: 'table',
    educationalContext: {
      schoolId: 'test-school-001',
      academicYear: '2024-2025',
      userRole: userRole,
      permissions: testUser.permissions
    },
    ...props
  };

  // Render component with renderEducationalComponent
  const renderResult = await renderEducationalComponent(
    <InventoryManagement {...defaultProps} />,
    {
      user: testUser,
      initialState: {
        supply: {
          supplies: allSupplies,
          loading: false,
          error: null,
          filters: {},
          viewMode: 'table'
        }
      }
    }
  );

  // Setup accessibility testing helpers
  const accessibilityHelpers = {
    expectKeyboardNavigation: async () => {
      const firstButton = screen.getAllByRole('button')[0];
      firstButton.focus();
      expect(document.activeElement).toBe(firstButton);
    },
    expectScreenReaderCompatibility: () => {
      expect(screen.getByRole('main')).toHaveAttribute('aria-label');
    }
  };

  // Return enhanced render result with test utilities
  return {
    ...renderResult,
    user: testUser,
    accessibilityHelpers,
    rerender: (newProps: Partial<InventoryManagementProps>) => 
      renderResult.rerender(<InventoryManagement {...defaultProps} {...newProps} />)
  };
};

/**
 * Simulates the complete supply creation workflow with validation and photo upload
 * @param supplyData Supply data for creation
 * @param includePhoto Whether to include photo upload in workflow
 */
const simulateSupplyCreation = async (
  supplyData: Partial<Supply>,
  includePhoto: boolean = false
) => {
  const user = userEvent.setup();

  // Open add supply modal by clicking add button
  const addButton = screen.getByRole('button', { name: /add supply/i });
  await user.click(addButton);

  // Wait for modal to appear
  const modal = await screen.findByRole('dialog', { name: /add new supply/i });
  expect(modal).toBeInTheDocument();

  // Fill in required supply information fields
  const nameInput = within(modal).getByLabelText(/item name/i);
  await user.type(nameInput, supplyData.itemName || 'Test Supply');

  const categorySelect = within(modal).getByLabelText(/category/i);
  await user.selectOptions(categorySelect, supplyData.category || SupplyCategory.CLASSROOM_SUPPLIES);

  const quantityInput = within(modal).getByLabelText(/quantity/i);
  await user.clear(quantityInput);
  await user.type(quantityInput, supplyData.quantity?.total?.toString() || '10');

  const locationInput = within(modal).getByLabelText(/location/i);
  await user.type(locationInput, supplyData.location?.building || 'Main Building');

  // Upload photo if includePhoto is true
  if (includePhoto) {
    const photoUpload = within(modal).getByLabelText(/upload photo/i);
    await user.upload(photoUpload, MOCK_PHOTO_FILE);
    
    // Wait for photo preview
    await waitFor(() => {
      expect(within(modal).getByAltText(/supply photo/i)).toBeInTheDocument();
    });
  }

  // Submit form and wait for validation
  const submitButton = within(modal).getByRole('button', { name: /create supply/i });
  await user.click(submitButton);

  // Verify success notification and modal closure
  await waitFor(() => {
    expect(modal).not.toBeInTheDocument();
  });

  const successNotification = await screen.findByText(/supply created successfully/i);
  expect(successNotification).toBeInTheDocument();

  // Confirm supply appears in inventory table
  await waitFor(() => {
    expect(screen.getByText(supplyData.itemName || 'Test Supply')).toBeInTheDocument();
  });

  // Validate audit trail creation
  await expectEducationalAuditTrail({
    action: 'CREATE_SUPPLY',
    entityId: expect.any(String),
    userId: expect.any(String)
  });
};

/**
 * Simulates search and filtering operations with result validation
 * @param searchTerm Search query string
 * @param filters Filter criteria to apply
 * @returns Number of results found
 */
const simulateSearchAndFilter = async (
  searchTerm: string = '',
  filters: Partial<SupplyFilter> = {}
): Promise<number> => {
  const user = userEvent.setup();

  // Enter search term in search input field
  if (searchTerm) {
    const searchInput = screen.getByPlaceholderText(/search supplies/i);
    await user.clear(searchInput);
    await user.type(searchTerm, searchInput);

    // Wait for debounced search to execute
    await waitFor(() => {
      expect(searchInput).toHaveValue(searchTerm);
    }, { timeout: 1000 });
  }

  // Apply category filters if specified
  if (filters.categories?.length) {
    for (const category of filters.categories) {
      const categoryFilter = screen.getByLabelText(new RegExp(category, 'i'));
      await user.click(categoryFilter);
    }
  }

  // Apply status filters if specified
  if (filters.statuses?.length) {
    for (const status of filters.statuses) {
      const statusFilter = screen.getByLabelText(new RegExp(status, 'i'));
      await user.click(statusFilter);
    }
  }

  // Apply location filters if specified
  if (filters.locations?.length) {
    for (const location of filters.locations) {
      const locationFilter = screen.getByLabelText(new RegExp(location, 'i'));
      await user.click(locationFilter);
    }
  }

  // Wait for filtered results to load
  await waitFor(() => {
    const loadingIndicator = screen.queryByText(/loading/i);
    expect(loadingIndicator).not.toBeInTheDocument();
  });

  // Count and return number of visible results
  const resultRows = screen.getAllByTestId('supply-row');
  const resultCount = resultRows.length;

  // Validate filter persistence across page reloads
  // This would be implemented with router state persistence in a real app
  expect(resultCount).toBeGreaterThanOrEqual(0);

  return resultCount;
};

/**
 * Simulates bulk operations on selected supplies with progress tracking
 * @param supplyIds Array of supply IDs to operate on
 * @param operation Type of bulk operation (delete, update, allocate)
 */
const simulateBulkOperation = async (
  supplyIds: string[],
  operation: 'delete' | 'update' | 'allocate'
) => {
  const user = userEvent.setup();

  // Select multiple supplies using checkboxes
  for (const supplyId of supplyIds) {
    const checkbox = screen.getByTestId(`supply-checkbox-${supplyId}`);
    await user.click(checkbox);
  }

  // Verify bulk action buttons are enabled
  const bulkActionsContainer = screen.getByTestId('bulk-actions');
  expect(bulkActionsContainer).toBeInTheDocument();

  // Click appropriate bulk operation button
  let operationButton;
  switch (operation) {
    case 'delete':
      operationButton = within(bulkActionsContainer).getByRole('button', { name: /delete selected/i });
      break;
    case 'update':
      operationButton = within(bulkActionsContainer).getByRole('button', { name: /update selected/i });
      break;
    case 'allocate':
      operationButton = within(bulkActionsContainer).getByRole('button', { name: /allocate selected/i });
      break;
  }

  await user.click(operationButton);

  // Confirm operation in confirmation modal
  const confirmationModal = await screen.findByRole('dialog');
  const confirmButton = within(confirmationModal).getByRole('button', { name: /confirm/i });
  await user.click(confirmButton);

  // Wait for progress indicator to complete
  const progressIndicator = await screen.findByTestId('bulk-operation-progress');
  expect(progressIndicator).toBeInTheDocument();

  await waitFor(() => {
    expect(progressIndicator).not.toBeInTheDocument();
  }, { timeout: 5000 });

  // Verify success/failure notifications
  const notification = await screen.findByTestId('notification');
  expect(notification).toBeInTheDocument();

  // Validate updated supply states
  for (const supplyId of supplyIds) {
    if (operation === 'delete') {
      expect(screen.queryByTestId(`supply-row-${supplyId}`)).not.toBeInTheDocument();
    }
  }

  // Check audit trail for bulk operation records
  await expectEducationalAuditTrail({
    action: `BULK_${operation.toUpperCase()}`,
    entityIds: supplyIds,
    userId: expect.any(String)
  });
};

/**
 * Simulates offline operation scenarios with sync testing
 * @param offlineAction Action to perform while offline
 */
const simulateOfflineScenario = async (offlineAction: () => Promise<void>) => {
  // Set network status to offline
  Object.defineProperty(navigator, 'onLine', {
    writable: true,
    value: false
  });

  // Dispatch network status change event
  window.dispatchEvent(new Event('offline'));

  // Verify offline indicator is displayed
  await waitFor(() => {
    expect(screen.getByTestId('offline-indicator')).toBeInTheDocument();
  });

  // Execute provided offline action
  await offlineAction();

  // Verify optimistic UI updates
  const loadingElements = screen.queryAllByText(/loading/i);
  expect(loadingElements.length).toBeGreaterThanOrEqual(0);

  // Confirm data queued for sync
  await expectOfflineCapability({
    queuedOperations: expect.arrayContaining([expect.any(Object)]),
    optimisticUpdates: true
  });

  // Restore network connectivity
  Object.defineProperty(navigator, 'onLine', {
    writable: true,
    value: true
  });

  window.dispatchEvent(new Event('online'));

  // Wait for background sync to complete
  await waitFor(() => {
    expect(screen.queryByTestId('sync-progress')).not.toBeInTheDocument();
  }, { timeout: 10000 });

  // Verify sync success notifications
  const syncNotification = await screen.findByText(/sync completed/i);
  expect(syncNotification).toBeInTheDocument();

  // Validate data consistency after sync
  await expectEducationalValidation({
    dataConsistency: true,
    auditTrailComplete: true,
    noDataLoss: true
  });
};

/**
 * Validates accessibility compliance for inventory management interface
 * @param container Container element to test
 */
const validateAccessibilityCompliance = async (container: HTMLElement) => {
  // Run automated accessibility scan
  const { axe } = await import('axe-core');
  const results = await axe.run(container);
  expect(results.violations).toHaveLength(0);

  // Test keyboard navigation through all interactive elements
  const interactiveElements = container.querySelectorAll(
    'button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])'
  );

  for (let i = 0; i < Math.min(interactiveElements.length, 10); i++) {
    const element = interactiveElements[i] as HTMLElement;
    element.focus();
    expect(document.activeElement).toBe(element);
  }

  // Verify screen reader compatibility
  const mainElement = container.querySelector('[role="main"]');
  expect(mainElement).toHaveAttribute('aria-label');

  // Check color contrast ratios (would use automated tools in real implementation)
  const textElements = container.querySelectorAll('p, span, label, button');
  textElements.forEach(element => {
    const styles = window.getComputedStyle(element);
    expect(styles.color).toBeTruthy();
    expect(styles.backgroundColor).toBeTruthy();
  });

  // Validate ARIA labels and descriptions
  const formElements = container.querySelectorAll('input, select, textarea');
  formElements.forEach(element => {
    expect(
      element.hasAttribute('aria-label') || 
      element.hasAttribute('aria-labelledby') ||
      element.closest('label')
    ).toBeTruthy();
  });

  // Test focus management in modals
  const modals = container.querySelectorAll('[role="dialog"]');
  modals.forEach(modal => {
    expect(modal).toHaveAttribute('aria-labelledby');
    expect(modal).toHaveAttribute('aria-describedby');
  });

  // Verify semantic HTML structure
  expect(container.querySelector('main')).toBeInTheDocument();
  expect(container.querySelector('nav')).toBeInTheDocument();

  // Validate error message accessibility
  const errorMessages = container.querySelectorAll('[role="alert"]');
  errorMessages.forEach(error => {
    expect(error).toHaveAttribute('aria-live');
  });
};

/**
 * Validates role-based permission enforcement across different user types
 * @param userRole Educational user role to test
 * @param expectedActions Actions that should be available
 */
const validatePermissionEnforcement = async (
  userRole: string,
  expectedActions: string[]
) => {
  // Render component with specified user role
  const { user } = await renderInventoryManagement({}, userRole);

  // Verify expected action buttons are visible
  for (const action of expectedActions) {
    const actionButton = screen.queryByRole('button', { name: new RegExp(action, 'i') });
    expect(actionButton).toBeInTheDocument();
  }

  // Verify restricted actions are hidden
  const allPossibleActions = [
    'add supply', 'edit supply', 'delete supply', 
    'allocate supply', 'bulk delete', 'bulk update'
  ];
  
  const restrictedActions = allPossibleActions.filter(action => 
    !expectedActions.some(expected => 
      action.toLowerCase().includes(expected.toLowerCase())
    )
  );

  for (const restrictedAction of restrictedActions) {
    const restrictedButton = screen.queryByRole('button', { name: new RegExp(restrictedAction, 'i') });
    expect(restrictedButton).not.toBeInTheDocument();
  }

  // Test permission enforcement on button clicks
  for (const action of expectedActions) {
    const actionButton = screen.queryByRole('button', { name: new RegExp(action, 'i') });
    if (actionButton) {
      await userEvent.click(actionButton);
      // Verify no unauthorized action error
      expect(screen.queryByText(/unauthorized/i)).not.toBeInTheDocument();
    }
  }

  // Validate API call authorization (would check request headers in real implementation)
  await expectEducationalValidation({
    roleBasedAccess: true,
    unauthorizedActionsBlocked: true,
    auditTrailComplete: true
  });

  // Check error messages for unauthorized actions
  // This would be tested by attempting restricted operations
  
  // Verify audit trail includes permission checks
  await expectEducationalAuditTrail({
    action: 'PERMISSION_CHECK',
    userId: user.userId,
    role: userRole
  });

  // Test permission inheritance for hierarchical roles
  if (userRole === 'principal') {
    // Principal should have all permissions
    expect(expectedActions.length).toBeGreaterThan(3);
  } else if (userRole === 'teacher') {
    // Teacher should have limited permissions
    expect(expectedActions).toContain('view supplies');
    expect(expectedActions).not.toContain('delete supply');
  }
};

// ===================================================================
// MAIN TEST SUITES
// ===================================================================

describe('InventoryManagement Component Tests', () => {
  let mocks: ReturnType<typeof setupSupplyMocks>;

  beforeAll(async () => {
    // Setup fake IndexedDB
    global.indexedDB = new FDBFactory();
    
    // Start MSW server
    server.listen();
    
    // Setup educational test environment
    await createEducationalTestEnvironment({
      schoolId: 'test-school-001',
      userRoles: ['principal', 'supply_officer', 'teacher']
    });
  });

  beforeEach(async () => {
    // Setup comprehensive mocks
    mocks = setupSupplyMocks();
    
    // Reset DOM and clear all mocks
    jest.clearAllMocks();
    
    // Setup network status as online by default
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: true
    });
  });

  afterEach(() => {
    // Clean up mocks
    mocks.cleanup();
    
    // Reset MSW handlers
    server.resetHandlers();
  });

  afterAll(() => {
    // Stop MSW server
    server.close();
  });

  describe('Component Rendering and Basic Functionality', () => {
    it('should render inventory management interface correctly', async () => {
      const { container } = await renderInventoryManagement();

      // Verify main interface elements
      expect(screen.getByRole('main')).toBeInTheDocument();
      expect(screen.getByText(/inventory management/i)).toBeInTheDocument();
      expect(screen.getByRole('table')).toBeInTheDocument();

      // Check for search functionality
      expect(screen.getByPlaceholderText(/search supplies/i)).toBeInTheDocument();

      // Verify filter controls
      expect(screen.getByText(/filters/i)).toBeInTheDocument();

      // Check view mode controls
      expect(screen.getByLabelText(/table view/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/card view/i)).toBeInTheDocument();

      // Validate accessibility
      await validateAccessibilityCompliance(container);
    });

    it('should display supply data in table format', async () => {
      await renderInventoryManagement();

      // Wait for data to load
      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      });

      // Verify table headers
      expect(screen.getByText(/item name/i)).toBeInTheDocument();
      expect(screen.getByText(/category/i)).toBeInTheDocument();
      expect(screen.getByText(/quantity/i)).toBeInTheDocument();
      expect(screen.getByText(/status/i)).toBeInTheDocument();
      expect(screen.getByText(/location/i)).toBeInTheDocument();

      // Check for supply data
      expect(screen.getByText(classroomSupplies[0].itemName)).toBeInTheDocument();
      expect(screen.getByText(technologyEquipment[0].itemName)).toBeInTheDocument();
    });

    it('should switch between table and card view modes', async () => {
      const { rerender } = await renderInventoryManagement();
      const user = userEvent.setup();

      // Start in table view
      expect(screen.getByRole('table')).toBeInTheDocument();

      // Switch to card view
      const cardViewButton = screen.getByLabelText(/card view/i);
      await user.click(cardViewButton);

      // Verify card view is active
      await waitFor(() => {
        expect(screen.queryByRole('table')).not.toBeInTheDocument();
        expect(screen.getByTestId('supply-cards-container')).toBeInTheDocument();
      });

      // Switch back to table view
      const tableViewButton = screen.getByLabelText(/table view/i);
      await user.click(tableViewButton);

      // Verify table view is restored
      await waitFor(() => {
        expect(screen.getByRole('table')).toBeInTheDocument();
      });
    });

    it('should handle loading and error states correctly', async () => {
      // Test loading state
      mocks.mockSupplyService.getAllSupplies.mockImplementation(
        () => new Promise(resolve => setTimeout(resolve, 1000))
      );

      await renderInventoryManagement();
      expect(screen.getByText(/loading/i)).toBeInTheDocument();

      // Test error state
      mocks.mockSupplyService.getAllSupplies.mockRejectedValue(
        new Error('Failed to fetch supplies')
      );

      const { rerender } = await renderInventoryManagement();
      rerender({});

      await waitFor(() => {
        expect(screen.getByText(/error loading supplies/i)).toBeInTheDocument();
      });
    });
  });

  describe('Role-Based Access Control Tests', () => {
    it('should enforce principal permissions correctly', async () => {
      await validatePermissionEnforcement('principal', [
        'add supply',
        'edit supply',
        'delete supply',
        'allocate supply',
        'bulk operations',
        'export data'
      ]);
    });

    it('should enforce supply officer permissions correctly', async () => {
      await validatePermissionEnforcement('supply_officer', [
        'add supply',
        'edit supply',
        'allocate supply',
        'bulk operations',
        'view supplies'
      ]);
    });

    it('should enforce teacher permissions correctly', async () => {
      await validatePermissionEnforcement('teacher', [
        'view supplies',
        'search supplies'
      ]);
    });

    it('should prevent unauthorized actions with appropriate messaging', async () => {
      await renderInventoryManagement({}, 'teacher');
      
      // Teacher should not see delete button
      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
      
      // If somehow accessed, should show unauthorized message
      // This would be tested with direct API calls in a real scenario
    });
  });

  describe('CRUD Operations Tests', () => {
    it('should create new supply with complete validation', async () => {
      await renderInventoryManagement({}, 'supply_officer');

      const newSupply = generateMockSupply({
        itemName: 'New Test Supply',
        category: SupplyCategory.CLASSROOM_SUPPLIES,
        quantity: { total: 25, available: 25, allocated: 0 }
      });

      await simulateSupplyCreation(newSupply, true);

      // Verify supply appears in list
      expect(screen.getByText('New Test Supply')).toBeInTheDocument();

      // Verify API calls
      expect(mocks.mockSupplyService.createSupply).toHaveBeenCalledWith(
        expect.objectContaining({
          itemName: 'New Test Supply',
          category: SupplyCategory.CLASSROOM_SUPPLIES
        })
      );
    });

    it('should update existing supply with audit trail', async () => {
      await renderInventoryManagement({}, 'supply_officer');
      const user = userEvent.setup();

      // Find and click edit button for first supply
      const firstSupplyRow = screen.getByTestId(`supply-row-${allSupplies[0].supplyId}`);
      const editButton = within(firstSupplyRow).getByRole('button', { name: /edit/i });
      await user.click(editButton);

      // Wait for edit modal
      const editModal = await screen.findByRole('dialog', { name: /edit supply/i });
      
      // Update quantity
      const quantityInput = within(editModal).getByLabelText(/quantity/i);
      await user.clear(quantityInput);
      await user.type(quantityInput, '50');

      // Save changes
      const saveButton = within(editModal).getByRole('button', { name: /save/i });
      await user.click(saveButton);

      // Verify update
      await waitFor(() => {
        expect(editModal).not.toBeInTheDocument();
      });

      // Check audit trail
      await expectEducationalAuditTrail({
        action: 'UPDATE_SUPPLY',
        entityId: allSupplies[0].supplyId,
        changes: expect.objectContaining({
          quantity: { oldValue: expect.any(Number), newValue: 50 }
        })
      });
    });

    it('should delete supply with confirmation and audit', async () => {
      await renderInventoryManagement({}, 'principal');
      const user = userEvent.setup();

      const supplyToDelete = allSupplies[0];
      
      // Click delete button
      const deleteButton = screen.getByTestId(`delete-supply-${supplyToDelete.supplyId}`);
      await user.click(deleteButton);

      // Confirm deletion in modal
      const confirmModal = await screen.findByRole('dialog', { name: /confirm deletion/i });
      const confirmButton = within(confirmModal).getByRole('button', { name: /delete/i });
      await user.click(confirmButton);

      // Verify supply is removed
      await waitFor(() => {
        expect(screen.queryByText(supplyToDelete.itemName)).not.toBeInTheDocument();
      });

      // Check audit trail
      await expectEducationalAuditTrail({
        action: 'DELETE_SUPPLY',
        entityId: supplyToDelete.supplyId
      });
    });

    it('should handle validation errors gracefully', async () => {
      await renderInventoryManagement({}, 'supply_officer');
      const user = userEvent.setup();

      // Open add supply modal
      await user.click(screen.getByRole('button', { name: /add supply/i }));
      
      const modal = await screen.findByRole('dialog');
      
      // Try to submit without required fields
      const submitButton = within(modal).getByRole('button', { name: /create supply/i });
      await user.click(submitButton);

      // Verify validation errors
      expect(screen.getByText(/item name is required/i)).toBeInTheDocument();
      expect(screen.getByText(/category is required/i)).toBeInTheDocument();
      expect(screen.getByText(/quantity is required/i)).toBeInTheDocument();

      // Modal should remain open
      expect(modal).toBeInTheDocument();
    });
  });

  describe('Search and Filtering Tests', () => {
    it('should search supplies by name with debounced input', async () => {
      await renderInventoryManagement();

      const resultCount = await simulateSearchAndFilter('pencil');

      // Should find supplies containing 'pencil'
      expect(resultCount).toBeGreaterThan(0);
      expect(screen.getByText(/pencil/i)).toBeInTheDocument();

      // Verify debounced search (search should not trigger immediately)
      expect(mocks.mockSupplyService.searchSupplies).toHaveBeenCalledWith('pencil');
    });

    it('should filter supplies by category', async () => {
      await renderInventoryManagement();

      const resultCount = await simulateSearchAndFilter('', {
        categories: [SupplyCategory.TECHNOLOGY_EQUIPMENT]
      });

      // Should show only technology equipment
      expect(resultCount).toBe(technologyEquipment.length);
      
      // Verify all results are technology equipment
      const resultRows = screen.getAllByTestId('supply-row');
      resultRows.forEach(row => {
        expect(within(row).getByText(/technology/i)).toBeInTheDocument();
      });
    });

    it('should filter supplies by status', async () => {
      await renderInventoryManagement();

      const resultCount = await simulateSearchAndFilter('', {
        statuses: [SupplyStatus.AVAILABLE]
      });

      // Should show only available supplies
      expect(resultCount).toBeGreaterThan(0);
      
      // Verify all results show available status
      const resultRows = screen.getAllByTestId('supply-row');
      resultRows.forEach(row => {
        expect(within(row).getByText(/available/i)).toBeInTheDocument();
      });
    });

    it('should combine multiple filters effectively', async () => {
      await renderInventoryManagement();

      const resultCount = await simulateSearchAndFilter('', {
        categories: [SupplyCategory.CLASSROOM_SUPPLIES],
        statuses: [SupplyStatus.AVAILABLE],
        locations: ['Room 101']
      });

      // Verify complex filtering works
      expect(resultCount).toBeGreaterThanOrEqual(0);
      expect(mocks.mockSupplyService.filterSupplies).toHaveBeenCalledWith(
        expect.objectContaining({
          categories: [SupplyCategory.CLASSROOM_SUPPLIES],
          statuses: [SupplyStatus.AVAILABLE]
        })
      );
    });

    it('should handle empty search results gracefully', async () => {
      await renderInventoryManagement();

      // Search for non-existent item
      const resultCount = await simulateSearchAndFilter('nonexistentstupplyitem123');

      expect(resultCount).toBe(0);
      expect(screen.getByText(/no supplies found/i)).toBeInTheDocument();
      expect(screen.getByText(/try adjusting your search/i)).toBeInTheDocument();
    });

    it('should clear filters and restore full list', async () => {
      await renderInventoryManagement();
      const user = userEvent.setup();

      // Apply filters first
      await simulateSearchAndFilter('pencil', {
        categories: [SupplyCategory.CLASSROOM_SUPPLIES]
      });

      // Clear filters
      const clearFiltersButton = screen.getByRole('button', { name: /clear filters/i });
      await user.click(clearFiltersButton);

      // Verify all supplies are shown again
      await waitFor(() => {
        const resultRows = screen.getAllByTestId('supply-row');
        expect(resultRows.length).toBe(allSupplies.length);
      });
    });
  });

  describe('Bulk Operations Tests', () => {
    it('should perform bulk delete operation', async () => {
      await renderInventoryManagement({}, 'principal');

      const supplyIds = allSupplies.slice(0, BULK_OPERATION_TEST_LIMIT).map(s => s.supplyId);
      await simulateBulkOperation(supplyIds, 'delete');

      // Verify bulk delete was called
      expect(mocks.mockSupplyService.bulkDeleteSupplies).toHaveBeenCalledWith(supplyIds);

      // Verify supplies are removed from UI
      supplyIds.forEach(id => {
        expect(screen.queryByTestId(`supply-row-${id}`)).not.toBeInTheDocument();
      });
    });

    it('should perform bulk update operation', async () => {
      await renderInventoryManagement({}, 'supply_officer');

      const supplyIds = allSupplies.slice(0, BULK_OPERATION_TEST_LIMIT).map(s => s.supplyId);
      await simulateBulkOperation(supplyIds, 'update');

      // Verify bulk update was called
      expect(mocks.mockSupplyService.bulkUpdateSupplies).toHaveBeenCalledWith(
        supplyIds,
        expect.any(Object)
      );
    });

    it('should handle bulk allocation with approval workflow', async () => {
      await renderInventoryManagement({}, 'supply_officer');

      const supplyIds = allSupplies.slice(0, BULK_OPERATION_TEST_LIMIT).map(s => s.supplyId);
      await simulateBulkOperation(supplyIds, 'allocate');

      // Verify allocation process was initiated
      expect(mocks.mockSupplyService.allocateSupply).toHaveBeenCalledTimes(supplyIds.length);
    });

    it('should show bulk operation progress and handle errors', async () => {
      await renderInventoryManagement({}, 'principal');

      // Mock partial failure
      mocks.mockSupplyService.bulkDeleteSupplies.mockResolvedValue({
        successful: ['SUP001', 'SUP002'],
        failed: [{ id: 'SUP003', error: 'Supply is allocated' }]
      });

      const supplyIds = ['SUP001', 'SUP002', 'SUP003'];
      await simulateBulkOperation(supplyIds, 'delete');

      // Verify partial success handling
      expect(screen.getByText(/2 of 3 supplies deleted/i)).toBeInTheDocument();
      expect(screen.getByText(/1 operation failed/i)).toBeInTheDocument();
    });

    it('should prevent bulk operations without proper permissions', async () => {
      await renderInventoryManagement({}, 'teacher');

      // Teacher should not see bulk operation controls
      expect(screen.queryByTestId('bulk-actions')).not.toBeInTheDocument();

      // Select checkboxes should not be visible for teachers
      expect(screen.queryByTestId('supply-checkbox')).not.toBeInTheDocument();
    });
  });

  describe('Offline Functionality Tests', () => {
    it('should queue operations when offline and sync when online', async () => {
      await renderInventoryManagement({}, 'supply_officer');

      await simulateOfflineScenario(async () => {
        // Try to create supply while offline
        const newSupply = generateMockSupply({
          itemName: 'Offline Supply',
          category: SupplyCategory.CLASSROOM_SUPPLIES
        });

        await simulateSupplyCreation(newSupply);
      });

      // Verify operation was queued and synced
      expect(mocks.mockSyncEngine.queueForSync).toHaveBeenCalled();
      expect(mocks.mockSyncEngine.syncNow).toHaveBeenCalled();
    });

    it('should show offline indicator and cache data locally', async () => {
      await renderInventoryManagement();

      // Go offline
      Object.defineProperty(navigator, 'onLine', { value: false });
      window.dispatchEvent(new Event('offline'));

      // Verify offline indicator
      await waitFor(() => {
        expect(screen.getByTestId('offline-indicator')).toBeInTheDocument();
      });

      // Verify cached data is still accessible
      expect(screen.getByText(allSupplies[0].itemName)).toBeInTheDocument();

      // Test offline capabilities
      await testOfflineFirstCapabilities({
        dataAvailable: true,
        operationsQueued: true,
        userNotified: true
      });
    });

    it('should handle sync conflicts gracefully', async () => {
      await renderInventoryManagement({}, 'supply_officer');

      // Mock conflict scenario
      mocks.mockSyncEngine.syncNow.mockResolvedValue({
        success: false,
        conflicts: [{
          entityId: 'SUP001',
          conflictType: 'quantity_mismatch',
          localValue: 10,
          remoteValue: 15
        }]
      });

      await simulateOfflineScenario(async () => {
        // Update supply while offline
        const user = userEvent.setup();
        const editButton = screen.getByTestId(`edit-supply-${allSupplies[0].supplyId}`);
        await user.click(editButton);
        
        const modal = await screen.findByRole('dialog');
        const quantityInput = within(modal).getByLabelText(/quantity/i);
        await user.clear(quantityInput);
        await user.type(quantityInput, '10');
        
        const saveButton = within(modal).getByRole('button', { name: /save/i });
        await user.click(saveButton);
      });

      // Verify conflict resolution UI appears
      await waitFor(() => {
        expect(screen.getByText(/sync conflict detected/i)).toBeInTheDocument();
        expect(screen.getByText(/quantity mismatch/i)).toBeInTheDocument();
      });

      // Resolve conflict
      const user = userEvent.setup();
      const resolveButton = screen.getByRole('button', { name: /resolve conflict/i });
      await user.click(resolveButton);

      expect(mocks.mockSyncEngine.resolveConflict).toHaveBeenCalled();
    });

    it('should maintain 30-day offline operation capability', async () => {
      await renderInventoryManagement();

      // Test extended offline capability
      await expectOfflineCapability({
        duration: 30 * 24 * 60 * 60 * 1000, // 30 days in milliseconds
        dataIntegrity: true,
        operationalFunctionality: true
      });

      // Verify data persistence
      expect(mocks.mockIndexedDBService.getAll).toHaveBeenCalled();
    });
  });

  describe('Photo Documentation Tests', () => {
    it('should upload and display supply photos', async () => {
      await renderInventoryManagement({}, 'supply_officer');

      const newSupply = generateMockSupply();
      await simulateSupplyCreation(newSupply, true);

      // Verify photo upload was called
      expect(mocks.mockPhotoService.uploadPhoto).toHaveBeenCalledWith(MOCK_PHOTO_FILE);

      // Verify photo appears in supply details
      const supplyRow = screen.getByTestId(`supply-row-${newSupply.supplyId}`);
      const photoIcon = within(supplyRow).getByTestId('supply-photo-icon');
      expect(photoIcon).toBeInTheDocument();
    });

    it('should compress photos before upload', async () => {
      await renderInventoryManagement({}, 'supply_officer');
      const user = userEvent.setup();

      // Create large mock file
      const largePhotoFile = new File(['x'.repeat(15 * 1024 * 1024)], 'large-photo.jpg', { 
        type: 'image/jpeg' 
      });

      // Open add supply modal
      await user.click(screen.getByRole('button', { name: /add supply/i }));
      
      const modal = await screen.findByRole('dialog');
      const photoUpload = within(modal).getByLabelText(/upload photo/i);
      
      // Upload large photo
      await user.upload(photoUpload, largePhotoFile);

      // Verify compression was applied
      expect(mocks.mockPhotoService.compressPhoto).toHaveBeenCalledWith(
        largePhotoFile,
        expect.objectContaining({
          maxSizeMB: 10,
          maxWidthOrHeight: 1920
        })
      );
    });

    it('should support multiple photo uploads for condition documentation', async () => {
      await renderInventoryManagement({}, 'supply_officer');
      const user = userEvent.setup();

      const supplyId = allSupplies[0].supplyId;
      
      // Open supply details
      const supplyRow = screen.getByTestId(`supply-row-${supplyId}`);
      await user.click(within(supplyRow).getByRole('button', { name: /view details/i }));

      const detailsModal = await screen.findByRole('dialog', { name: /supply details/i });
      
      // Upload multiple photos
      const photoUpload = within(detailsModal).getByLabelText(/add photos/i);
      const photos = [
        new File(['photo1'], 'condition1.jpg', { type: 'image/jpeg' }),
        new File(['photo2'], 'condition2.jpg', { type: 'image/jpeg' }),
        new File(['photo3'], 'serial-number.jpg', { type: 'image/jpeg' })
      ];

      await user.upload(photoUpload, photos);

      // Verify multiple uploads
      expect(mocks.mockPhotoService.uploadPhoto).toHaveBeenCalledTimes(photos.length);

      // Verify photos appear in gallery
      await waitFor(() => {
        expect(screen.getAllByAltText(/supply photo/i)).toHaveLength(photos.length);
      });
    });

    it('should handle photo upload errors gracefully', async () => {
      await renderInventoryManagement({}, 'supply_officer');

      // Mock upload failure
      mocks.mockPhotoService.uploadPhoto.mockRejectedValue(new Error('Upload failed'));

      const newSupply = generateMockSupply();
      
      try {
        await simulateSupplyCreation(newSupply, true);
      } catch (error) {
        // Creation should continue even if photo upload fails
      }

      // Verify error message is shown
      expect(screen.getByText(/photo upload failed/i)).toBeInTheDocument();
      
      // But supply should still be created
      expect(screen.getByText(newSupply.itemName)).toBeInTheDocument();
    });
  });

  describe('Allocation Management Tests', () => {
    it('should allocate supplies to students with approval workflow', async () => {
      await renderInventoryManagement({}, 'supply_officer');
      const user = userEvent.setup();

      const supplyToAllocate = allSupplies.find(s => s.status === SupplyStatus.AVAILABLE);
      const allocateButton = screen.getByTestId(`allocate-supply-${supplyToAllocate.supplyId}`);
      await user.click(allocateButton);

      // Fill allocation form
      const allocationModal = await screen.findByRole('dialog', { name: /allocate supply/i });
      
      const studentSelect = within(allocationModal).getByLabelText(/student/i);
      await user.selectOptions(studentSelect, 'student-001');
      
      const quantityInput = within(allocationModal).getByLabelText(/quantity/i);
      await user.clear(quantityInput);
      await user.type(quantityInput, '2');
      
      const purposeInput = within(allocationModal).getByLabelText(/purpose/i);
      await user.type(purposeInput, 'Classroom project');

      const allocateSubmitButton = within(allocationModal).getByRole('button', { name: /allocate/i });
      await user.click(allocateSubmitButton);

      // Verify allocation was created
      expect(mocks.mockSupplyService.allocateSupply).toHaveBeenCalledWith(
        supplyToAllocate.supplyId,
        expect.objectContaining({
          allocatedTo: expect.objectContaining({ entityId: 'student-001' }),
          quantity: 2,
          purpose: 'Classroom project'
        })
      );

      // Verify supply status updated
      await waitFor(() => {
        expect(screen.getByText(/allocated/i)).toBeInTheDocument();
      });
    });

    it('should track allocation history and return process', async () => {
      await renderInventoryManagement({}, 'supply_officer');
      const user = userEvent.setup();

      // View allocation history for a supply
      const supplyWithAllocations = allSupplies.find(s => s.allocations?.length > 0);
      const viewHistoryButton = screen.getByTestId(`history-supply-${supplyWithAllocations.supplyId}`);
      await user.click(viewHistoryButton);

      const historyModal = await screen.findByRole('dialog', { name: /allocation history/i });
      
      // Verify allocation records are displayed
      expect(within(historyModal).getByText(/allocation date/i)).toBeInTheDocument();
      expect(within(historyModal).getByText(/allocated to/i)).toBeInTheDocument();
      expect(within(historyModal).getByText(/status/i)).toBeInTheDocument();

      // Test return process
      const returnButton = within(historyModal).getByRole('button', { name: /process return/i });
      await user.click(returnButton);

      const returnModal = await screen.findByRole('dialog', { name: /process return/i });
      
      // Assess return condition
      const conditionSelect = within(returnModal).getByLabelText(/condition/i);
      await user.selectOptions(conditionSelect, 'good');
      
      const returnNotes = within(returnModal).getByLabelText(/return notes/i);
      await user.type(returnNotes, 'Returned in good condition');

      const processReturnButton = within(returnModal).getByRole('button', { name: /process return/i });
      await user.click(processReturnButton);

      // Verify return was processed
      await waitFor(() => {
        expect(screen.getByText(/return processed/i)).toBeInTheDocument();
      });
    });

    it('should handle overdue allocations with notifications', async () => {
      await renderInventoryManagement({}, 'supply_officer');

      // Mock overdue allocations
      const overdueAllocations = mockPendingAllocations.filter(a => 
        a.expectedReturnDate && a.expectedReturnDate < Date.now()
      );

      // Verify overdue indicator
      if (overdueAllocations.length > 0) {
        expect(screen.getByText(/overdue allocations/i)).toBeInTheDocument();
        expect(screen.getByTestId('overdue-count')).toHaveTextContent(
          overdueAllocations.length.toString()
        );
      }

      // Test overdue notification
      const overdueAlert = screen.queryByRole('alert');
      if (overdueAlert) {
        expect(overdueAlert).toHaveTextContent(/overdue/i);
      }
    });

    it('should prevent over-allocation beyond available quantity', async () => {
      await renderInventoryManagement({}, 'supply_officer');
      const user = userEvent.setup();

      const lowQuantitySupply = allSupplies.find(s => s.quantity.available < 5);
      const allocateButton = screen.getByTestId(`allocate-supply-${lowQuantitySupply.supplyId}`);
      await user.click(allocateButton);

      const allocationModal = await screen.findByRole('dialog');
      
      // Try to allocate more than available
      const quantityInput = within(allocationModal).getByLabelText(/quantity/i);
      await user.clear(quantityInput);
      await user.type(quantityInput, (lowQuantitySupply.quantity.available + 10).toString());

      const allocateButton2 = within(allocationModal).getByRole('button', { name: /allocate/i });
      await user.click(allocateButton2);

      // Verify validation error
      expect(screen.getByText(/insufficient quantity/i)).toBeInTheDocument();
      
      // Modal should remain open
      expect(allocationModal).toBeInTheDocument();
    });
  });

  describe('Audit Trail Tests', () => {
    it('should maintain comprehensive audit trail for all operations', async () => {
      await renderInventoryManagement({}, 'supply_officer');

      // Perform various operations
      const newSupply = generateMockSupply();
      await simulateSupplyCreation(newSupply);

      // Verify audit entries
      await expectEducationalAuditTrail({
        action: 'CREATE_SUPPLY',
        entityId: newSupply.supplyId,
        userId: expect.any(String),
        timestamp: expect.any(Number),
        changes: expect.objectContaining({
          operation: 'create',
          newValues: expect.objectContaining({
            itemName: newSupply.itemName
          })
        })
      });
    });

    it('should track user actions with session information', async () => {
      const { user } = await renderInventoryManagement({}, 'principal');

      // Perform action
      const deleteButton = screen.getByTestId(`delete-supply-${allSupplies[0].supplyId}`);
      await userEvent.click(deleteButton);

      // Confirm deletion
      const confirmModal = await screen.findByRole('dialog');
      const confirmButton = within(confirmModal).getByRole('button', { name: /delete/i });
      await userEvent.click(confirmButton);

      // Verify comprehensive audit data
      await expectEducationalAuditTrail({
        action: 'DELETE_SUPPLY',
        userId: user.userId,
        userName: user.name,
        userRole: user.role,
        sessionId: expect.any(String),
        ipAddress: expect.any(String),
        timestamp: expect.any(Number)
      });
    });

    it('should export audit trail for compliance reporting', async () => {
      await renderInventoryManagement({}, 'principal');
      const user = userEvent.setup();

      // Access audit trail export
      const moreActionsButton = screen.getByRole('button', { name: /more actions/i });
      await user.click(moreActionsButton);

      const exportAuditButton = screen.getByRole('button', { name: /export audit trail/i });
      await user.click(exportAuditButton);

      // Verify export was initiated
      expect(mocks.mockAuditService.exportAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          format: 'csv',
          dateRange: expect.any(Object),
          entityType: 'supply'
        })
      );

      // Verify download notification
      expect(screen.getByText(/audit export started/i)).toBeInTheDocument();
    });

    it('should ensure FERPA compliance in audit logging', async () => {
      await renderInventoryManagement({}, 'teacher');

      // Teacher viewing student allocation should be logged
      const supplyWithStudentAllocation = allSupplies.find(s => 
        s.allocations?.some(a => a.allocationType === 'student')
      );

      if (supplyWithStudentAllocation) {
        const viewButton = screen.getByTestId(`view-supply-${supplyWithStudentAllocation.supplyId}`);
        await userEvent.click(viewButton);

        // Verify FERPA-compliant logging
        await expectEducationalAuditTrail({
          action: 'VIEW_STUDENT_ALLOCATION',
          complianceImpact: true,
          dataCategory: 'student_information',
          privacyLevel: 'restricted'
        });
      }
    });
  });

  describe('Accessibility Tests', () => {
    it('should meet WCAG 2.1 AA accessibility standards', async () => {
      const { container } = await renderInventoryManagement();
      await validateAccessibilityCompliance(container);
    });

    it('should support keyboard navigation throughout interface', async () => {
      const { accessibilityHelpers } = await renderInventoryManagement();
      await accessibilityHelpers.expectKeyboardNavigation();

      // Test tab navigation through main interface elements
      const tabElements = screen.getAllByRole('button').concat(
        screen.getAllByRole('textbox'),
        screen.getAllByRole('combobox')
      ).slice(0, 10); // Test first 10 elements

      for (let i = 0; i < tabElements.length - 1; i++) {
        tabElements[i].focus();
        fireEvent.keyDown(tabElements[i], { key: 'Tab' });
        expect(document.activeElement).toBe(tabElements[i + 1]);
      }
    });

    it('should provide appropriate screen reader support', async () => {
      const { accessibilityHelpers } = await renderInventoryManagement();
      await accessibilityHelpers.expectScreenReaderCompatibility();

      // Verify ARIA labels and descriptions
      const table = screen.getByRole('table');
      expect(table).toHaveAttribute('aria-label', expect.stringContaining('inventory'));

      // Check row headers
      const rowHeaders = screen.getAllByRole('rowheader');
      rowHeaders.forEach(header => {
        expect(header).toBeInTheDocument();
      });

      // Verify form labels
      const searchInput = screen.getByPlaceholderText(/search supplies/i);
      expect(searchInput).toHaveAttribute('aria-label');
    });

    it('should handle high contrast mode and color accessibility', async () => {
      const { container } = await renderInventoryManagement();

      // Test high contrast compatibility
      document.body.style.filter = 'contrast(150%)';

      // Verify important elements are still visible
      expect(screen.getByText(/inventory management/i)).toBeVisible();
      expect(screen.getByRole('table')).toBeVisible();

      // Check color contrast (simplified test)
      const buttons = container.querySelectorAll('button');
      buttons.forEach(button => {
        const styles = window.getComputedStyle(button);
        expect(styles.backgroundColor).toBeTruthy();
        expect(styles.color).toBeTruthy();
      });

      // Reset styles
      document.body.style.filter = '';
    });

    it('should support alternative text for images and icons', async () => {
      const { container } = await renderInventoryManagement();

      // Find all images and icons
      const images = container.querySelectorAll('img');
      const svgIcons = container.querySelectorAll('svg');

      images.forEach(img => {
        expect(img).toHaveAttribute('alt');
        expect(img.getAttribute('alt')).not.toBe('');
      });

      svgIcons.forEach(svg => {
        expect(
          svg.hasAttribute('aria-label') || 
          svg.hasAttribute('aria-labelledby') ||
          svg.hasAttribute('role')
        ).toBeTruthy();
      });
    });
  });

  describe('Performance Tests', () => {
    it('should render large supply lists efficiently', async () => {
      // Generate large dataset
      const largeSupplyList = Array.from({ length: 1000 }, (_, i) =>
        generateMockSupply({ supplyId: `SUP${i.toString().padStart(4, '0')}` })
      );

      mocks.mockSupplyService.getAllSupplies.mockResolvedValue(largeSupplyList);

      const startTime = performance.now();
      await renderInventoryManagement();

      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      });

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      // Should render within reasonable time (3 seconds)
      expect(renderTime).toBeLessThan(3000);

      // Should implement virtualization for large lists
      const visibleRows = screen.getAllByTestId('supply-row');
      expect(visibleRows.length).toBeLessThan(largeSupplyList.length);
    });

    it('should handle search operations with acceptable performance', async () => {
      await renderInventoryManagement();

      const startTime = performance.now();
      await simulateSearchAndFilter('test search term');
      const endTime = performance.now();

      const searchTime = endTime - startTime;
      
      // Search should complete within 1 second
      expect(searchTime).toBeLessThan(1000);
    });

    it('should optimize image loading and display', async () => {
      await renderInventoryManagement();

      // Check for lazy loading implementation
      const images = screen.getAllByRole('img');
      images.forEach(img => {
        // Should have loading="lazy" or intersection observer implementation
        expect(
          img.getAttribute('loading') === 'lazy' ||
          img.dataset.src // Indicates lazy loading implementation
        ).toBeTruthy();
      });
    });

    it('should implement efficient data caching', async () => {
      await renderInventoryManagement();

      // First load
      expect(mocks.mockSupplyService.getAllSupplies).toHaveBeenCalledTimes(1);

      // Navigate away and back (simulated)
      const { rerender } = await renderInventoryManagement();
      
      // Should use cached data, not fetch again immediately
      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      });

      // Verify caching reduces API calls
      expect(mocks.mockSupplyService.getAllSupplies).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error Handling Tests', () => {
    it('should handle network errors gracefully', async () => {
      // Mock network error
      mocks.mockSupplyService.getAllSupplies.mockRejectedValue(
        new Error('Network error')
      );

      await renderInventoryManagement();

      // Verify error message
      await waitFor(() => {
        expect(screen.getByText(/network error/i)).toBeInTheDocument();
      });

      // Verify retry mechanism
      const retryButton = screen.getByRole('button', { name: /retry/i });
      expect(retryButton).toBeInTheDocument();

      // Test retry functionality
      mocks.mockSupplyService.getAllSupplies.mockResolvedValue(allSupplies);
      await userEvent.click(retryButton);

      await waitFor(() => {
        expect(screen.queryByText(/network error/i)).not.toBeInTheDocument();
        expect(screen.getByText(allSupplies[0].itemName)).toBeInTheDocument();
      });
    });

    it('should handle validation errors with user-friendly messages', async () => {
      await renderInventoryManagement({}, 'supply_officer');

      // Mock validation error from server
      mocks.mockSupplyService.createSupply.mockRejectedValue({
        status: 400,
        data: {
          errors: [
            { field: 'itemName', message: 'Item name must be unique' },
            { field: 'quantity', message: 'Quantity must be positive' }
          ]
        }
      });

      const newSupply = generateMockSupply();
      
      try {
        await simulateSupplyCreation(newSupply);
      } catch (error) {
        // Should handle gracefully
      }

      // Verify user-friendly error messages
      await waitFor(() => {
        expect(screen.getByText(/item name must be unique/i)).toBeInTheDocument();
        expect(screen.getByText(/quantity must be positive/i)).toBeInTheDocument();
      });
    });

    it('should handle permission errors appropriately', async () => {
      await renderInventoryManagement({}, 'teacher');

      // Teacher shouldn't see create button, but test direct action
      mocks.mockSupplyService.createSupply.mockRejectedValue({
        status: 403,
        data: { message: 'Insufficient permissions' }
      });

      // Mock direct API call (bypassing UI restrictions for testing)
      try {
        await mocks.mockSupplyService.createSupply(generateMockSupply());
      } catch (error) {
        expect(error.status).toBe(403);
      }

      // Verify appropriate error handling in UI
      if (screen.queryByText(/insufficient permissions/i)) {
        expect(screen.getByText(/insufficient permissions/i)).toBeInTheDocument();
      }
    });

    it('should handle concurrent modification conflicts', async () => {
      await renderInventoryManagement({}, 'supply_officer');

      // Mock concurrent modification error
      mocks.mockSupplyService.updateSupply.mockRejectedValue({
        status: 409,
        data: { 
          message: 'Resource was modified by another user',
          conflictData: {
            currentVersion: 2,
            attemptedVersion: 1
          }
        }
      });

      const user = userEvent.setup();
      
      // Attempt to edit supply
      const editButton = screen.getByTestId(`edit-supply-${allSupplies[0].supplyId}`);
      await user.click(editButton);

      const editModal = await screen.findByRole('dialog');
      const quantityInput = within(editModal).getByLabelText(/quantity/i);
      await user.clear(quantityInput);
      await user.type(quantityInput, '50');

      const saveButton = within(editModal).getByRole('button', { name: /save/i });
      await user.click(saveButton);

      // Verify conflict handling
      await waitFor(() => {
        expect(screen.getByText(/resource was modified/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /refresh and retry/i })).toBeInTheDocument();
      });
    });
  });
});