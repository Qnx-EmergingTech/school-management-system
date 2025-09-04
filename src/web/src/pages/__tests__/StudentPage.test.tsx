/**
 * Comprehensive Test Suite for StudentPage Component
 * 
 * Tests the complete student management page functionality including:
 * - Role-based access control (RBAC) with educational hierarchy validation
 * - Offline-first operations with 30-day capability testing
 * - Educational compliance (FERPA/COPPA) with privacy protection
 * - PWA capabilities with service worker integration
 * - Responsive design across mobile, tablet, and desktop
 * - Accessibility compliance (WCAG 2.1 AA) with inclusive design
 * - Performance optimization with educational device compatibility
 * - Background synchronization with conflict resolution
 * - Emergency procedures and error handling
 * - Cross-device compatibility and session continuity
 * 
 * @fileoverview StudentPage comprehensive test suite for PWA educational management
 * @version 1.0.0
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @offline-support 30-day offline operation capability
 */

// React Testing Library - v14.0.0 - Core testing utilities for React components
import {
  render,
  screen,
  fireEvent,
  waitFor,
  waitForElementToBeRemoved,
  within,
  act
} from '@testing-library/react';

// User Event - v14.5.0 - Realistic user interaction simulation
import userEvent from '@testing-library/user-event';

// Jest - v29.7.0 - Testing framework with mocking and spying capabilities
import { jest } from '@jest/globals';

// Enhanced rendering utility with comprehensive provider infrastructure
import { 
  renderWithProviders,
  createTestStore,
  createAuthContextValue,
  setupOfflineTestEnvironment,
  createThemeContextValue
} from '../../__tests__/utils/renderWithProviders';

// Component under test - Primary student management page
import StudentPage from '../StudentPage';

// Central test setup manager for comprehensive educational testing
import { 
  TestSetupManager
} from '../../__tests__/setup/testSetup';

// Comprehensive student test data with FERPA/COPPA compliance
import {
  mockStudentsDataset,
  generateStudentDataSet,
  createMockStudent,
  mockStudentUnder13,
  mockStudentOver18,
  createConflictScenario
} from '../../__tests__/fixtures/studentData';

// Staff and teacher test data for role-based testing
import {
  allStaff,
  createTestTeacher,
  createTestPrincipal
} from '../../__tests__/fixtures/staffData';

// School context data for educational environment simulation
import {
  testSchool,
  createTestSchoolContext
} from '../../__tests__/fixtures/schoolData';

// Educational role enumeration for RBAC testing
import {
  UserRole
} from '../../types/auth';

// Student routing constants for navigation testing
import {
  STUDENT_ROUTES
} from '../../constants/routes';

// Permission constants for access control validation
import {
  PERMISSIONS
} from '../../constants/permissions';

// Student entity types for type safety validation
import {
  Student,
  StudentStatus,
  GradeLevel
} from '../../types/student';

// =============================================================================
// GLOBAL TEST CONFIGURATION AND CONSTANTS
// =============================================================================

/** Extended timeout for complex educational workflows and offline scenarios */
const STUDENT_PAGE_TEST_TIMEOUT = 30000;

/** Educational compliance and PWA testing configuration */
const EDUCATIONAL_TEST_CONFIG = {
  ferpaEnabled: true,
  coppaEnabled: true,
  auditingEnabled: true,
  offlineCapable: true,
  performanceMonitoring: true
};

/** Offline testing duration scenarios including 30-day capability */
const OFFLINE_TEST_SCENARIOS = {
  shortTerm: 5000,
  mediumTerm: 300000,
  longTerm: 2592000000,
  emergency: 86400000
};

/** Performance benchmarks for student page optimization */
const PERFORMANCE_THRESHOLDS = {
  pageLoadTime: 3000,
  renderTime: 500,
  memoryUsage: 512 * 1024 * 1024,
  searchResponse: 300
};

/** Accessibility compliance testing configuration */
const ACCESSIBILITY_TEST_CONFIG = {
  wcagLevel: 'AA',
  screenReaderTesting: true,
  keyboardNavigation: true,
  colorContrast: true,
  focusManagement: true
};

/** Background sync testing scenarios with various conditions */
const SYNC_TEST_SCENARIOS = {
  immediate: 0,
  delayed: 5000,
  conflict: 10000,
  failure: 15000,
  batch: 30000
};

/** Educational compliance validation depth */
const COMPLIANCE_VALIDATION = {
  ferpaAuditDepth: 'comprehensive',
  coppaDataProtection: 'strict',
  auditTrailCompleteness: 'full'
};

/** Role-based testing data configuration */
const ROLE_BASED_TEST_DATA = {
  principalStudentCount: 500,
  teacherClassSize: 25,
  supplyOfficerReadOnly: true,
  districtMultiSchool: 3
};

// =============================================================================
// TEST SETUP AND UTILITIES
// =============================================================================

/**
 * Initialize comprehensive student page test environment with educational context,
 * mock data population, user authentication, offline simulation, and compliance validation.
 */
async function setupStudentPageTest(
  userRole: UserRole,
  config: any = {}
): Promise<any> {
  const testSetupManager = new TestSetupManager();
  
  // Initialize comprehensive educational testing infrastructure
  await testSetupManager.initialize({
    ...EDUCATIONAL_TEST_CONFIG,
    ...config
  });

  // Create authenticated test user with educational role and permissions
  const testUser = await testSetupManager.createEducationalScenario({
    role: userRole,
    schoolContext: testSchool,
    complianceRequirements: {
      ferpa: EDUCATIONAL_TEST_CONFIG.ferpaEnabled,
      coppa: EDUCATIONAL_TEST_CONFIG.coppaEnabled
    }
  });

  // Generate comprehensive mock educational data
  const mockData = generateStudentDataSet(
    ROLE_BASED_TEST_DATA[userRole === UserRole.PRINCIPAL ? 'principalStudentCount' : 'teacherClassSize'],
    '2024-2025'
  );

  // Configure offline testing environment
  const offlineSimulator = await testSetupManager.simulateOfflineWorkflow({
    duration: OFFLINE_TEST_SCENARIOS.mediumTerm,
    mockData: mockData.students
  });

  // Set up compliance validation infrastructure
  const complianceValidator = await testSetupManager.validateCompliance({
    ferpaEnabled: EDUCATIONAL_TEST_CONFIG.ferpaEnabled,
    coppaEnabled: EDUCATIONAL_TEST_CONFIG.coppaEnabled,
    auditTrail: EDUCATIONAL_TEST_CONFIG.auditingEnabled
  });

  return {
    testUser,
    mockData,
    testUtils: {
      searchStudents: jest.fn(),
      filterStudents: jest.fn(),
      validateAccess: jest.fn(),
      checkCompliance: jest.fn(),
      performanceMonitor: jest.fn()
    },
    performanceMonitor: {
      startTiming: jest.fn(),
      endTiming: jest.fn(),
      recordMetric: jest.fn(),
      generateReport: jest.fn()
    },
    offlineSimulator,
    complianceValidator,
    cleanup: async () => {
      await testSetupManager.cleanup();
    }
  };
}

/**
 * Render StudentPage component with comprehensive educational provider infrastructure
 * and testing utilities for realistic PWA validation scenarios.
 */
function renderStudentPage(
  props: any = {},
  options: any = {}
): any {
  const defaultStore = createTestStore({
    auth: createAuthContextValue({
      user: options.testUser || createTestPrincipal(),
      permissions: [PERMISSIONS.STUDENT_READ, PERMISSIONS.STUDENT_WRITE]
    }),
    students: {
      entities: {},
      loading: false,
      error: null,
      filters: {},
      pagination: { page: 1, limit: 25, total: 0 }
    },
    ui: {
      theme: 'light',
      sidebarCollapsed: false,
      notifications: []
    }
  });

  const renderResult = renderWithProviders(
    <StudentPage {...props} />,
    {
      store: options.store || defaultStore,
      authContext: options.authContext,
      offlineContext: options.offlineContext,
      themeContext: createThemeContextValue(),
      initialEntries: [STUDENT_ROUTES.STUDENT_LIST]
    }
  );

  return {
    ...renderResult,
    // Enhanced testing utilities
    findStudentByName: (name: string) => 
      screen.findByText(name, { timeout: STUDENT_PAGE_TEST_TIMEOUT }),
    waitForStudentLoad: () => 
      waitForElementToBeRemoved(screen.getByTestId('student-loading')),
    triggerSearch: async (searchTerm: string) => {
      const searchInput = screen.getByRole('searchbox', { name: /search students/i });
      await userEvent.clear(searchInput);
      await userEvent.type(searchInput, searchTerm);
    },
    selectStudentFilters: async (filters: any) => {
      for (const [filterType, value] of Object.entries(filters)) {
        const filterSelect = screen.getByRole('combobox', { 
          name: new RegExp(filterType, 'i') 
        });
        await userEvent.selectOptions(filterSelect, value as string);
      }
    },
    validateAccessibility: async () => {
      // Check for proper ARIA labels
      expect(screen.getByRole('main')).toHaveAttribute('aria-label');
      
      // Verify keyboard navigation
      const firstInteractiveElement = screen.getAllByRole('button')[0];
      firstInteractiveElement.focus();
      expect(document.activeElement).toBe(firstInteractiveElement);
    },
    checkPerformance: async () => {
      const startTime = performance.now();
      await waitFor(() => {
        expect(screen.getByTestId('student-list')).toBeInTheDocument();
      }, { timeout: PERFORMANCE_THRESHOLDS.renderTime });
      const endTime = performance.now();
      
      expect(endTime - startTime).toBeLessThan(PERFORMANCE_THRESHOLDS.renderTime);
    }
  };
}

// =============================================================================
// ROLE-BASED ACCESS CONTROL TESTS
// =============================================================================

describe('StudentPage - Role-Based Access Control', () => {
  let testEnvironment: any;

  beforeEach(async () => {
    testEnvironment = await setupStudentPageTest(UserRole.PRINCIPAL);
  });

  afterEach(async () => {
    await testEnvironment.cleanup();
  });

  test('Principal has full school-wide student access', async () => {
    const { findStudentByName, waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Verify principal can see all students in the school
    const studentCards = screen.getAllByTestId(/student-card-/);
    expect(studentCards.length).toBeGreaterThanOrEqual(10);

    // Verify principal can access all student actions
    const firstStudentCard = studentCards[0];
    const editButton = within(firstStudentCard).getByRole('button', { name: /edit student/i });
    const viewButton = within(firstStudentCard).getByRole('button', { name: /view details/i });
    
    expect(editButton).toBeInTheDocument();
    expect(viewButton).toBeInTheDocument();

    // Verify bulk operations are available
    expect(screen.getByRole('button', { name: /bulk actions/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export students/i })).toBeInTheDocument();
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('Teacher sees only assigned class students', async () => {
    const teacherEnvironment = await setupStudentPageTest(UserRole.TEACHER);
    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: teacherEnvironment.testUser
    });

    await waitForStudentLoad();

    // Verify teacher sees limited student set
    const studentCards = screen.getAllByTestId(/student-card-/);
    expect(studentCards.length).toBeLessThanOrEqual(ROLE_BASED_TEST_DATA.teacherClassSize);

    // Verify restricted bulk operations
    expect(screen.queryByRole('button', { name: /bulk delete/i })).not.toBeInTheDocument();
    
    await teacherEnvironment.cleanup();
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('Supply Officer has read-only access', async () => {
    const supplyOfficerEnvironment = await setupStudentPageTest(UserRole.SUPPLY_OFFICER);
    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: supplyOfficerEnvironment.testUser
    });

    await waitForStudentLoad();

    // Verify read-only permissions
    const studentCards = screen.getAllByTestId(/student-card-/);
    expect(studentCards.length).toBeGreaterThan(0);

    const firstStudentCard = studentCards[0];
    expect(within(firstStudentCard).queryByRole('button', { name: /edit student/i }))
      .not.toBeInTheDocument();
    
    // Verify no bulk modification actions
    expect(screen.queryByRole('button', { name: /bulk edit/i })).not.toBeInTheDocument();
    
    await supplyOfficerEnvironment.cleanup();
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('District Admin has multi-school oversight', async () => {
    const districtAdminEnvironment = await setupStudentPageTest(UserRole.DISTRICT_ADMIN);
    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: districtAdminEnvironment.testUser
    });

    await waitForStudentLoad();

    // Verify district-wide access
    expect(screen.getByRole('combobox', { name: /select school/i })).toBeInTheDocument();
    
    // Verify advanced reporting capabilities
    expect(screen.getByRole('button', { name: /district reports/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cross-school analytics/i })).toBeInTheDocument();
    
    await districtAdminEnvironment.cleanup();
  }, STUDENT_PAGE_TEST_TIMEOUT);
});

// =============================================================================
// OFFLINE-FIRST OPERATIONS TESTS
// =============================================================================

describe('StudentPage - Offline-First Operations', () => {
  let testEnvironment: any;

  beforeEach(async () => {
    testEnvironment = await setupStudentPageTest(UserRole.PRINCIPAL, {
      offlineCapable: true
    });
  });

  afterEach(async () => {
    await testEnvironment.cleanup();
  });

  test('Functions correctly during 30-day offline period', async () => {
    const { waitForStudentLoad, triggerSearch } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    // Simulate extended offline period
    await testEnvironment.offlineSimulator.goOffline(OFFLINE_TEST_SCENARIOS.longTerm);

    await waitForStudentLoad();

    // Verify offline indicator is shown
    expect(screen.getByTestId('offline-indicator')).toBeInTheDocument();
    expect(screen.getByText(/working offline/i)).toBeInTheDocument();

    // Test search functionality with local data
    await triggerSearch('Emma');
    
    await waitFor(() => {
      expect(screen.getByText(/emma/i)).toBeInTheDocument();
    });

    // Test student detail access
    const studentCard = screen.getByTestId('student-card-1');
    fireEvent.click(within(studentCard).getByRole('button', { name: /view details/i }));

    await waitFor(() => {
      expect(screen.getByTestId('student-detail-view')).toBeInTheDocument();
    });

    // Verify offline operations are queued
    expect(screen.getByTestId('sync-queue-count')).toBeInTheDocument();
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('Handles network restoration and sync', async () => {
    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    // Start offline
    await testEnvironment.offlineSimulator.goOffline();
    await waitForStudentLoad();

    // Make changes while offline
    const addStudentBtn = screen.getByRole('button', { name: /add student/i });
    fireEvent.click(addStudentBtn);

    const firstNameInput = screen.getByRole('textbox', { name: /first name/i });
    await userEvent.type(firstNameInput, 'John');

    const saveBtn = screen.getByRole('button', { name: /save student/i });
    fireEvent.click(saveBtn);

    // Verify optimistic UI update
    await waitFor(() => {
      expect(screen.getByText(/john/i)).toBeInTheDocument();
    });

    // Restore network connection
    await testEnvironment.offlineSimulator.goOnline();

    // Verify sync status updates
    await waitFor(() => {
      expect(screen.getByTestId('sync-status')).toHaveTextContent(/syncing/i);
    });

    await waitFor(() => {
      expect(screen.getByTestId('sync-status')).toHaveTextContent(/synced/i);
    }, { timeout: SYNC_TEST_SCENARIOS.immediate + 5000 });
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('Resolves sync conflicts correctly', async () => {
    const conflictScenario = createConflictScenario(
      mockStudentUnder13,
      { ...mockStudentUnder13, personalInfo: { ...mockStudentUnder13.personalInfo, firstName: 'UpdatedName' } },
      'demographic'
    );

    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    // Simulate conflict during sync
    await testEnvironment.offlineSimulator.simulateConflict(conflictScenario);
    await waitForStudentLoad();

    // Verify conflict notification
    await waitFor(() => {
      expect(screen.getByTestId('sync-conflict-notification')).toBeInTheDocument();
    });

    // Test conflict resolution interface
    const resolveBtn = screen.getByRole('button', { name: /resolve conflict/i });
    fireEvent.click(resolveBtn);

    await waitFor(() => {
      expect(screen.getByTestId('conflict-resolution-modal')).toBeInTheDocument();
    });

    // Choose resolution strategy
    const keepLocalBtn = screen.getByRole('button', { name: /keep local changes/i });
    fireEvent.click(keepLocalBtn);

    const confirmBtn = screen.getByRole('button', { name: /confirm resolution/i });
    fireEvent.click(confirmBtn);

    // Verify conflict is resolved
    await waitFor(() => {
      expect(screen.queryByTestId('sync-conflict-notification')).not.toBeInTheDocument();
    });
  }, STUDENT_PAGE_TEST_TIMEOUT);
});

// =============================================================================
// EDUCATIONAL COMPLIANCE TESTS
// =============================================================================

describe('StudentPage - Educational Compliance', () => {
  let testEnvironment: any;

  beforeEach(async () => {
    testEnvironment = await setupStudentPageTest(UserRole.PRINCIPAL, {
      ferpaEnabled: true,
      coppaEnabled: true,
      auditingEnabled: true
    });
  });

  afterEach(async () => {
    await testEnvironment.cleanup();
  });

  test('FERPA compliance for educational records access', async () => {
    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Verify FERPA-protected information is properly masked
    const studentCards = screen.getAllByTestId(/student-card-/);
    const firstCard = studentCards[0];

    // Check that sensitive information is not displayed in list view
    expect(within(firstCard).queryByText(/social security/i)).not.toBeInTheDocument();
    expect(within(firstCard).queryByText(/medical condition/i)).not.toBeInTheDocument();

    // Test detailed view access control
    fireEvent.click(within(firstCard).getByRole('button', { name: /view details/i }));

    await waitFor(() => {
      expect(screen.getByTestId('student-detail-view')).toBeInTheDocument();
    });

    // Verify audit trail creation
    expect(testEnvironment.complianceValidator.validateCompliance).toHaveBeenCalledWith({
      action: 'view_student_details',
      userId: testEnvironment.testUser.id,
      studentId: expect.any(String),
      timestamp: expect.any(Number),
      ferpaJustification: expect.any(String)
    });
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('COPPA compliance for students under 13', async () => {
    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Find student under 13
    const under13Card = screen.getByTestId(`student-card-${mockStudentUnder13.studentId}`);
    
    // Verify COPPA protection indicator
    expect(within(under13Card).getByTestId('coppa-protected-indicator')).toBeInTheDocument();

    // Test enhanced privacy controls
    fireEvent.click(within(under13Card).getByRole('button', { name: /view details/i }));

    await waitFor(() => {
      expect(screen.getByTestId('coppa-consent-verification')).toBeInTheDocument();
    });

    // Verify parental consent is required for data modification
    const editBtn = screen.getByRole('button', { name: /edit student/i });
    fireEvent.click(editBtn);

    await waitFor(() => {
      expect(screen.getByText(/parental consent required/i)).toBeInTheDocument();
    });
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('Comprehensive audit trail generation', async () => {
    const { waitForStudentLoad, triggerSearch } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Perform various auditable actions
    await triggerSearch('test');
    
    const exportBtn = screen.getByRole('button', { name: /export students/i });
    fireEvent.click(exportBtn);

    const bulkActionsBtn = screen.getByRole('button', { name: /bulk actions/i });
    fireEvent.click(bulkActionsBtn);

    // Verify audit entries are created
    expect(testEnvironment.complianceValidator.validateCompliance).toHaveBeenCalledTimes(3);
    
    expect(testEnvironment.complianceValidator.validateCompliance).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'search_students',
        searchTerm: 'test'
      })
    );

    expect(testEnvironment.complianceValidator.validateCompliance).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'export_students'
      })
    );
  }, STUDENT_PAGE_TEST_TIMEOUT);
});

// =============================================================================
// ACCESSIBILITY TESTS
// =============================================================================

describe('StudentPage - Accessibility Compliance', () => {
  let testEnvironment: any;

  beforeEach(async () => {
    testEnvironment = await setupStudentPageTest(UserRole.PRINCIPAL);
  });

  afterEach(async () => {
    await testEnvironment.cleanup();
  });

  test('WCAG 2.1 AA compliance validation', async () => {
    const { waitForStudentLoad, validateAccessibility } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();
    await validateAccessibility();

    // Verify semantic HTML structure
    expect(screen.getByRole('main')).toHaveAttribute('aria-label', 'Student Management');
    expect(screen.getByRole('navigation')).toHaveAttribute('aria-label', 'Student Navigation');

    // Check heading hierarchy
    const headings = screen.getAllByRole('heading');
    expect(headings[0]).toHaveAttribute('aria-level', '1');

    // Verify form accessibility
    const searchInput = screen.getByRole('searchbox');
    expect(searchInput).toHaveAttribute('aria-describedby');
    expect(searchInput).toHaveAttribute('aria-label', 'Search students');
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('Keyboard navigation functionality', async () => {
    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Test tab order
    const interactiveElements = screen.getAllByRole('button');
    
    // Focus first element
    interactiveElements[0].focus();
    expect(document.activeElement).toBe(interactiveElements[0]);

    // Test keyboard navigation
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' });
    expect(document.activeElement).toBe(interactiveElements[1]);

    // Test escape key functionality
    const modal = screen.queryByTestId('student-modal');
    if (modal) {
      fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
      await waitFor(() => {
        expect(screen.queryByTestId('student-modal')).not.toBeInTheDocument();
      });
    }
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('Screen reader compatibility', async () => {
    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Verify ARIA live regions for dynamic content
    const liveRegion = screen.getByRole('status');
    expect(liveRegion).toHaveAttribute('aria-live', 'polite');

    // Test dynamic content announcements
    const filterSelect = screen.getByRole('combobox', { name: /grade level/i });
    await userEvent.selectOptions(filterSelect, 'Grade 5');

    await waitFor(() => {
      expect(liveRegion).toHaveTextContent(/filtered by grade 5/i);
    });

    // Verify table accessibility
    const studentTable = screen.getByRole('table');
    const headers = within(studentTable).getAllByRole('columnheader');
    headers.forEach(header => {
      expect(header).toHaveAttribute('scope', 'col');
    });
  }, STUDENT_PAGE_TEST_TIMEOUT);
});

// =============================================================================
// PERFORMANCE TESTS
// =============================================================================

describe('StudentPage - Performance Optimization', () => {
  let testEnvironment: any;

  beforeEach(async () => {
    testEnvironment = await setupStudentPageTest(UserRole.PRINCIPAL, {
      performanceMonitoring: true
    });
  });

  afterEach(async () => {
    await testEnvironment.cleanup();
  });

  test('Page load time under 3 seconds', async () => {
    const startTime = performance.now();
    
    const { waitForStudentLoad, checkPerformance } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();
    await checkPerformance();
    
    const loadTime = performance.now() - startTime;
    expect(loadTime).toBeLessThan(PERFORMANCE_THRESHOLDS.pageLoadTime);
    
    // Record performance metrics
    expect(testEnvironment.performanceMonitor.recordMetric).toHaveBeenCalledWith(
      'page_load_time',
      loadTime
    );
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('Search response under 300ms', async () => {
    const { waitForStudentLoad, triggerSearch } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    const searchStartTime = performance.now();
    await triggerSearch('Emma');
    
    await waitFor(() => {
      expect(screen.getByText(/emma/i)).toBeInTheDocument();
    });
    
    const searchTime = performance.now() - searchStartTime;
    expect(searchTime).toBeLessThan(PERFORMANCE_THRESHOLDS.searchResponse);
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('Memory usage within limits', async () => {
    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Simulate large dataset operations
    const largeDataset = generateStudentDataSet(1000);
    
    // Trigger memory-intensive operations
    for (let i = 0; i < 10; i++) {
      const searchInput = screen.getByRole('searchbox');
      await userEvent.clear(searchInput);
      await userEvent.type(searchInput, `test${i}`);
      
      await waitFor(() => {
        expect(searchInput).toHaveValue(`test${i}`);
      });
    }

    // Check memory usage (if performance.memory is available)
    if ('memory' in performance) {
      const memoryUsage = (performance as any).memory.usedJSHeapSize;
      expect(memoryUsage).toBeLessThan(PERFORMANCE_THRESHOLDS.memoryUsage);
    }
  }, STUDENT_PAGE_TEST_TIMEOUT);
});

// =============================================================================
// RESPONSIVE DESIGN TESTS
// =============================================================================

describe('StudentPage - Responsive Design', () => {
  let testEnvironment: any;

  beforeEach(async () => {
    testEnvironment = await setupStudentPageTest(UserRole.PRINCIPAL);
  });

  afterEach(async () => {
    await testEnvironment.cleanup();
  });

  test('Mobile layout (320-768px)', async () => {
    // Set mobile viewport
    Object.defineProperty(window, 'innerWidth', { value: 375 });
    Object.defineProperty(window, 'innerHeight', { value: 667 });
    window.dispatchEvent(new Event('resize'));

    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Verify mobile-specific layout elements
    expect(screen.getByTestId('mobile-navigation')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /menu/i })).toBeInTheDocument();

    // Check that student cards are stacked vertically
    const studentCards = screen.getAllByTestId(/student-card-/);
    expect(studentCards[0]).toHaveStyle('width: 100%');

    // Verify touch-friendly element sizes
    const actionButtons = screen.getAllByRole('button');
    actionButtons.forEach(button => {
      const rect = button.getBoundingClientRect();
      expect(rect.height).toBeGreaterThanOrEqual(44); // WCAG touch target size
    });
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('Tablet layout (768-1024px)', async () => {
    // Set tablet viewport
    Object.defineProperty(window, 'innerWidth', { value: 768 });
    Object.defineProperty(window, 'innerHeight', { value: 1024 });
    window.dispatchEvent(new Event('resize'));

    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Verify tablet layout with two-column design
    expect(screen.getByTestId('tablet-layout')).toBeInTheDocument();
    
    // Check sidebar visibility
    expect(screen.getByTestId('collapsible-sidebar')).toBeInTheDocument();

    // Verify grid layout for student cards
    const studentGrid = screen.getByTestId('student-grid');
    expect(studentGrid).toHaveStyle('display: grid');
    expect(studentGrid).toHaveStyle('grid-template-columns: repeat(2, 1fr)');
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('Desktop layout (1024px+)', async () => {
    // Set desktop viewport
    Object.defineProperty(window, 'innerWidth', { value: 1440 });
    Object.defineProperty(window, 'innerHeight', { value: 900 });
    window.dispatchEvent(new Event('resize'));

    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Verify desktop layout with full sidebar
    expect(screen.getByTestId('desktop-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('desktop-main-content')).toBeInTheDocument();

    // Check multi-column student display
    const studentGrid = screen.getByTestId('student-grid');
    expect(studentGrid).toHaveStyle('grid-template-columns: repeat(3, 1fr)');

    // Verify advanced filtering panel
    expect(screen.getByTestId('advanced-filters')).toBeInTheDocument();
  }, STUDENT_PAGE_TEST_TIMEOUT);
});

// =============================================================================
// ERROR HANDLING AND EMERGENCY TESTS
// =============================================================================

describe('StudentPage - Error Handling and Emergency Procedures', () => {
  let testEnvironment: any;

  beforeEach(async () => {
    testEnvironment = await setupStudentPageTest(UserRole.PRINCIPAL);
  });

  afterEach(async () => {
    await testEnvironment.cleanup();
  });

  test('Network error recovery', async () => {
    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Simulate network error
    await testEnvironment.offlineSimulator.simulateNetworkError();

    // Verify error handling
    await waitFor(() => {
      expect(screen.getByTestId('network-error-notification')).toBeInTheDocument();
    });

    // Test retry mechanism
    const retryBtn = screen.getByRole('button', { name: /retry/i });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.queryByTestId('network-error-notification')).not.toBeInTheDocument();
    });
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('Emergency notification display', async () => {
    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Simulate emergency notification
    act(() => {
      window.dispatchEvent(new CustomEvent('emergency-alert', {
        detail: {
          type: 'lockdown',
          message: 'Emergency lockdown procedure in effect',
          priority: 'critical'
        }
      }));
    });

    // Verify emergency alert display
    await waitFor(() => {
      expect(screen.getByTestId('emergency-alert')).toBeInTheDocument();
    });

    expect(screen.getByText(/emergency lockdown procedure/i)).toBeInTheDocument();
    
    // Verify critical priority styling
    const alertElement = screen.getByTestId('emergency-alert');
    expect(alertElement).toHaveClass('alert-critical');
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('Data validation error handling', async () => {
    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Trigger add student form
    const addStudentBtn = screen.getByRole('button', { name: /add student/i });
    fireEvent.click(addStudentBtn);

    // Submit form with invalid data
    const submitBtn = screen.getByRole('button', { name: /save student/i });
    fireEvent.click(submitBtn);

    // Verify validation errors
    await waitFor(() => {
      expect(screen.getByText(/first name is required/i)).toBeInTheDocument();
      expect(screen.getByText(/last name is required/i)).toBeInTheDocument();
    });

    // Test field-specific error highlighting
    const firstNameInput = screen.getByRole('textbox', { name: /first name/i });
    expect(firstNameInput).toHaveAttribute('aria-invalid', 'true');
    expect(firstNameInput).toHaveAttribute('aria-describedby');
  }, STUDENT_PAGE_TEST_TIMEOUT);
});

// =============================================================================
// INTEGRATION TESTS
// =============================================================================

describe('StudentPage - Integration Scenarios', () => {
  let testEnvironment: any;

  beforeEach(async () => {
    testEnvironment = await setupStudentPageTest(UserRole.PRINCIPAL, {
      fullIntegrationMode: true
    });
  });

  afterEach(async () => {
    await testEnvironment.cleanup();
  });

  test('Complete student enrollment workflow', async () => {
    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Start enrollment process
    const addStudentBtn = screen.getByRole('button', { name: /add student/i });
    fireEvent.click(addStudentBtn);

    await waitFor(() => {
      expect(screen.getByTestId('student-enrollment-form')).toBeInTheDocument();
    });

    // Fill out comprehensive enrollment form
    await userEvent.type(screen.getByRole('textbox', { name: /first name/i }), 'John');
    await userEvent.type(screen.getByRole('textbox', { name: /last name/i }), 'Doe');
    await userEvent.type(screen.getByRole('textbox', { name: /date of birth/i }), '01/15/2015');
    
    await userEvent.selectOptions(screen.getByRole('combobox', { name: /grade level/i }), 'Grade 3');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: /gender/i }), 'Male');

    // Add guardian information
    const addGuardianBtn = screen.getByRole('button', { name: /add guardian/i });
    fireEvent.click(addGuardianBtn);

    await userEvent.type(screen.getByRole('textbox', { name: /guardian first name/i }), 'Jane');
    await userEvent.type(screen.getByRole('textbox', { name: /guardian last name/i }), 'Doe');
    await userEvent.type(screen.getByRole('textbox', { name: /guardian email/i }), 'jane.doe@example.com');
    await userEvent.type(screen.getByRole('textbox', { name: /guardian phone/i }), '555-123-4567');

    // Submit enrollment
    const submitBtn = screen.getByRole('button', { name: /enroll student/i });
    fireEvent.click(submitBtn);

    // Verify success notification and new student in list
    await waitFor(() => {
      expect(screen.getByText(/student enrolled successfully/i)).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    // Verify audit trail creation
    expect(testEnvironment.complianceValidator.validateCompliance).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'enroll_student',
        studentData: expect.any(Object)
      })
    );
  }, STUDENT_PAGE_TEST_TIMEOUT);

  test('Multi-step student data export with compliance', async () => {
    const { waitForStudentLoad } = renderStudentPage({}, {
      testUser: testEnvironment.testUser
    });

    await waitForStudentLoad();

    // Initiate export process
    const exportBtn = screen.getByRole('button', { name: /export students/i });
    fireEvent.click(exportBtn);

    await waitFor(() => {
      expect(screen.getByTestId('export-wizard')).toBeInTheDocument();
    });

    // Select export criteria
    const gradeFilter = screen.getByRole('checkbox', { name: /include grade 3/i });
    fireEvent.click(gradeFilter);

    const includePhotos = screen.getByRole('checkbox', { name: /include photos/i });
    fireEvent.click(includePhotos);

    // Verify FERPA compliance warning
    expect(screen.getByText(/ferpa compliance required/i)).toBeInTheDocument();

    const acknowledgeFerpa = screen.getByRole('checkbox', { name: /acknowledge ferpa/i });
    fireEvent.click(acknowledgeFerpa);

    // Proceed with export
    const exportNowBtn = screen.getByRole('button', { name: /export now/i });
    fireEvent.click(exportNowBtn);

    // Verify export progress
    await waitFor(() => {
      expect(screen.getByTestId('export-progress')).toBeInTheDocument();
    });

    // Wait for completion
    await waitFor(() => {
      expect(screen.getByText(/export completed/i)).toBeInTheDocument();
    }, { timeout: 10000 });

    // Verify download link
    expect(screen.getByRole('link', { name: /download export/i })).toBeInTheDocument();
  }, STUDENT_PAGE_TEST_TIMEOUT);
});

// =============================================================================
// CLEANUP AND FINALIZATION
// =============================================================================

afterAll(async () => {
  // Perform final test cleanup
  const testSetupManager = new TestSetupManager();
  await testSetupManager.cleanup();
  
  // Generate comprehensive performance report
  const performanceReport = await testSetupManager.generatePerformanceReport();
  
  console.log('StudentPage Test Suite Performance Summary:', {
    totalTests: expect.getState().testResults?.length || 0,
    averageExecutionTime: performanceReport.averageExecutionTime,
    memoryUsage: performanceReport.peakMemoryUsage,
    complianceViolations: performanceReport.complianceViolations,
    accessibilityIssues: performanceReport.accessibilityIssues
  });
});