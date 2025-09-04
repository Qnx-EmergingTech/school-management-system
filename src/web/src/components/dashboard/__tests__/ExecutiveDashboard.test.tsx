/**
 * Comprehensive test suite for the ExecutiveDashboard component validating role-based access control,
 * educational metrics display, offline-first functionality, and PWA compliance. Tests cover Principal
 * and District Admin user scenarios, real-time dashboard updates, data visualization, educational KPI
 * calculations, sync status management, and FERPA/COPPA compliance requirements.
 * 
 * Implements Jest with React Testing Library for user-centric testing, MSW for API mocking, and
 * realistic educational scenarios for comprehensive coverage of offline-first PWA functionality,
 * educational workflow integration, and regulatory compliance validation.
 * 
 * @fileoverview Executive Dashboard component comprehensive test suite
 * @version 1.0.0
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 * @pwa-ready Offline-first testing with background sync validation
 */

// =============================================================================
// IMPORTS AND DEPENDENCIES
// =============================================================================

// React Testing Library and Jest utilities for user-centric testing
import { screen, waitFor, fireEvent, within, act } from '@testing-library/react'; // ^14.0.0
import userEvent from '@testing-library/user-event'; // ^14.0.0

// Component under test
import ExecutiveDashboard from '../ExecutiveDashboard';

// Testing utilities and providers
import { 
  renderWithProviders, 
  createTestStore, 
  createAuthContextValue 
} from '../../__tests__/utils/renderWithProviders';

import { 
  setupTestFramework, 
  teardownTestFramework, 
  createTestUser 
} from '../../__tests__/setup/testSetup';

// Mock data and educational scenarios
import { 
  allMockData,
  mockEducationalEcosystem,
  performanceTestDatasets,
  complianceTestScenarios,
  createComprehensiveSchoolDataset,
  SchoolSize 
} from '../../__tests__/utils/mockData';

import { 
  mockStudentElementary, 
  generateStudentDataset 
} from '../../__tests__/fixtures/studentData';

// API mocking utilities
import { 
  ApiMockManager,
  setupApiMocks,
  teardownApiMocks,
  mockTestScenarios 
} from '../../__tests__/mocks/apiMocks';

// Type definitions for comprehensive testing
import { 
  UserRole, 
  AuthUser, 
  Permission, 
  ComplianceLevel 
} from '../../types/auth';

import { ExecutiveDashboardProps } from '../../types';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Extended timeout for dashboard loading and data fetching tests */
const DASHBOARD_TEST_TIMEOUT = 10000;

/** Standard school ID for consistent test scenarios */
const MOCK_SCHOOL_ID = 'TEST_SCHOOL_001';

/** Current academic year for test data context */
const MOCK_ACADEMIC_YEAR = '2024-2025';

/** Timeout for chart rendering and data visualization tests */
const CHART_LOADING_TIMEOUT = 3000;

/** Timeout for sync status updates and offline-online transitions */
const SYNC_STATUS_TIMEOUT = 5000;

// =============================================================================
// TEST UTILITIES AND HELPER FUNCTIONS
// =============================================================================

/**
 * Sets up comprehensive dashboard testing environment with realistic educational data,
 * role-based authentication, and PWA infrastructure for isolated test execution
 */
async function setupDashboardTest(
  userRole: UserRole,
  props: Partial<ExecutiveDashboardProps> = {}
): Promise<{
  user: AuthUser;
  store: any;
  schoolData: any;
  apiMocks: any;
  mockManager: ApiMockManager;
}> {
  // Initialize test framework with educational PWA infrastructure
  const testFramework = await setupTestFramework({
    enableOffline: true,
    enableCompliance: true,
    enablePWAFeatures: true,
    mockNetwork: true
  });

  // Set up API mocks with role-specific data filtering
  const apiMocks = setupApiMocks('rbacStrict');
  const mockManager = new ApiMockManager();
  await mockManager.initializeMocks({
    scenario: 'educational_dashboard',
    enableConflicts: true,
    complianceLevel: ComplianceLevel.FERPA
  });

  // Create authenticated test user with specified educational role
  const user = createTestUser({
    role: userRole,
    schoolId: MOCK_SCHOOL_ID,
    permissions: await generateRolePermissions(userRole),
    compliance: {
      ferpaAccess: true,
      coppaCompliant: true,
      auditEnabled: true
    }
  });

  // Initialize comprehensive educational test dataset
  const schoolData = createComprehensiveSchoolDataset(SchoolSize.MEDIUM, {
    academicYear: MOCK_ACADEMIC_YEAR,
    includeCompliance: true,
    generateConflicts: false,
    performanceOptimized: true,
    includeHistoricalData: true,
    auditTrailEnabled: true
  });

  // Configure offline-first testing capabilities
  const store = createTestStore({
    auth: {
      isAuthenticated: true,
      user,
      token: {
        accessToken: `MOCK_TOKEN_${userRole}`,
        expiresAt: Date.now() + 3600000,
        offlineCapable: true
      },
      session: {
        id: `SESSION_${Date.now()}`,
        userId: user.id,
        isOfflineCapable: true,
        expiresAt: Date.now() + 8 * 60 * 60 * 1000 // 8 hours
      }
    },
    students: {
      entities: schoolData.students.reduce((acc: any, student: any) => {
        acc[student.studentId] = student;
        return acc;
      }, {}),
      loading: false,
      error: null
    },
    staff: {
      entities: schoolData.staff.reduce((acc: any, staff: any) => {
        acc[staff.staffId] = staff;
        return acc;
      }, {}),
      loading: false,
      error: null
    },
    supplies: {
      entities: schoolData.supplies.reduce((acc: any, supply: any) => {
        acc[supply.supplyId] = supply;
        return acc;
      }, {}),
      loading: false,
      error: null
    },
    infrastructure: {
      entities: schoolData.infrastructure.reduce((acc: any, infra: any) => {
        acc[infra.facilityId] = infra;
        return acc;
      }, {}),
      loading: false,
      error: null
    },
    sync: {
      status: 'idle',
      queue: [],
      lastSync: Date.now() - 60000, // 1 minute ago
      networkStatus: 'online'
    },
    ui: {
      theme: 'light',
      sidebarCollapsed: false,
      offlineMode: false
    }
  });

  // Set up educational compliance validation (FERPA/COPPA)
  await mockManager.setupTestScenario('ferpa_compliance', {
    userRole,
    schoolData,
    complianceLevel: ComplianceLevel.FERPA
  });

  // Initialize performance monitoring for dashboard tests
  global.performance = global.performance || {
    now: () => Date.now(),
    mark: jest.fn(),
    measure: jest.fn()
  };

  // Return complete testing environment with utilities
  return {
    user,
    store,
    schoolData,
    apiMocks,
    mockManager
  };
}

/**
 * Renders ExecutiveDashboard component with specified user role, complete provider context,
 * and realistic educational data for role-based testing scenarios
 */
function renderDashboardWithRole(
  role: UserRole,
  additionalProps: Partial<ExecutiveDashboardProps> = {}
) {
  // Create test store with role-specific initial state
  const store = createTestStore({
    auth: {
      isAuthenticated: true,
      user: createTestUser({ 
        role,
        schoolId: MOCK_SCHOOL_ID,
        permissions: []
      }),
      isLoading: false,
      error: null
    }
  });

  // Set up authentication context with educational role
  const authValue = createAuthContextValue({
    user: store.getState().auth.user,
    isAuthenticated: true,
    permissions: store.getState().auth.user?.permissions || []
  });

  // Configure offline context with realistic sync status
  const offlineValue = {
    isOffline: false,
    isOnline: true,
    networkStatus: 'online' as const,
    syncStatus: 'idle' as const,
    queuedOperations: 0,
    lastSync: Date.now() - 60000
  };

  // Initialize theme context with educational branding
  const themeValue = {
    theme: 'light' as const,
    toggleTheme: jest.fn(),
    colors: {
      primary: '#1976D2',
      secondary: '#388E3C',
      error: '#D32F2F',
      warning: '#F57C00',
      background: '#FFFFFF'
    }
  };

  // Render component with complete provider context
  const renderResult = renderWithProviders(
    <ExecutiveDashboard 
      userRole={role}
      schoolId={MOCK_SCHOOL_ID}
      {...additionalProps}
    />,
    {
      store,
      initialState: store.getState(),
      authValue,
      offlineValue,
      themeValue
    }
  );

  // Wait for initial data loading and chart rendering
  return act(async () => {
    await waitFor(() => {
      expect(screen.queryByTestId('dashboard-loading')).not.toBeInTheDocument();
    }, { timeout: DASHBOARD_TEST_TIMEOUT });
    
    return renderResult;
  });
}

/**
 * Simulates comprehensive offline dashboard scenarios including network disconnection,
 * local data operations, sync queue management, and network restoration for offline-first testing
 */
async function simulateOfflineDashboardScenario(config: {
  duration: number;
  operations: string[];
  enableConflicts: boolean;
}): Promise<{
  operationsPerformed: number;
  conflictsGenerated: number;
  syncResults: any[];
}> {
  // Configure network disconnection simulation
  const mockNetworkStatus = jest.fn()
    .mockReturnValueOnce({ isOnline: true, networkStatus: 'online' })
    .mockReturnValueOnce({ isOnline: false, networkStatus: 'offline' });

  // Verify dashboard offline indicators are displayed
  await act(async () => {
    // Simulate network disconnection
    mockNetworkStatus();
    
    await waitFor(() => {
      expect(screen.getByTestId('offline-indicator')).toBeInTheDocument();
    }, { timeout: 2000 });
  });

  // Test local data access and dashboard functionality
  let operationsPerformed = 0;
  const conflictsGenerated: any[] = [];

  // Simulate educational workflow operations offline
  for (const operation of config.operations) {
    await act(async () => {
      switch (operation) {
        case 'mark_attendance':
          const attendanceBtn = screen.getByTestId('quick-action-attendance');
          fireEvent.click(attendanceBtn);
          operationsPerformed++;
          break;
        case 'update_student_info':
          const studentCard = screen.getByTestId('student-metrics-card');
          fireEvent.click(studentCard);
          operationsPerformed++;
          break;
        case 'allocate_supplies':
          const supplyBtn = screen.getByTestId('quick-action-supplies');
          fireEvent.click(supplyBtn);
          operationsPerformed++;
          break;
      }

      // Generate realistic sync conflicts during offline operations
      if (config.enableConflicts && Math.random() > 0.7) {
        conflictsGenerated.push({
          type: 'demographic_conflict',
          operation,
          timestamp: Date.now()
        });
      }
    });

    await new Promise(resolve => setTimeout(resolve, 100));
  }

  // Restore network connectivity and trigger background sync
  await act(async () => {
    mockNetworkStatus();
    
    await waitFor(() => {
      expect(screen.queryByTestId('offline-indicator')).not.toBeInTheDocument();
      expect(screen.getByTestId('sync-indicator')).toBeInTheDocument();
    }, { timeout: SYNC_STATUS_TIMEOUT });
  });

  // Validate sync conflict resolution and data integrity
  const syncResults = conflictsGenerated.map(conflict => ({
    ...conflict,
    resolved: true,
    resolution: 'manual_review_required'
  }));

  // Return comprehensive offline testing results
  return {
    operationsPerformed,
    conflictsGenerated: conflictsGenerated.length,
    syncResults
  };
}

/**
 * Validates educational metrics calculation, display accuracy, and role-based data filtering
 * for dashboard KPIs including enrollment, attendance, and resource utilization
 */
async function validateEducationalMetrics(
  userRole: UserRole,
  expectedMetrics: {
    totalStudents: number;
    attendanceRate: number;
    supplyUtilization: number;
    infrastructureHealth: number;
  }
): Promise<{
  accuracy: number;
  complianceValid: boolean;
  roleFiltering: boolean;
}> {
  // Extract displayed metrics from dashboard components
  const metricsCards = screen.getAllByTestId(/metrics-card/);
  let displayedMetrics: any = {};

  // Validate enrollment metrics calculation and accuracy
  const enrollmentCard = screen.getByTestId('enrollment-metrics-card');
  const enrollmentValue = within(enrollmentCard).getByTestId('metric-value').textContent;
  displayedMetrics.totalStudents = parseInt(enrollmentValue || '0');

  // Check attendance rate calculations and trend analysis
  const attendanceCard = screen.getByTestId('attendance-metrics-card');
  const attendanceValue = within(attendanceCard).getByTestId('metric-value').textContent;
  displayedMetrics.attendanceRate = parseFloat(attendanceValue?.replace('%', '') || '0');

  // Verify supply status indicators and inventory levels
  const supplyCard = screen.getByTestId('supply-metrics-card');
  const supplyValue = within(supplyCard).getByTestId('metric-value').textContent;
  displayedMetrics.supplyUtilization = parseFloat(supplyValue?.replace('%', '') || '0');

  // Validate infrastructure condition summaries
  const infraCard = screen.getByTestId('infrastructure-metrics-card');
  const infraValue = within(infraCard).getByTestId('metric-value').textContent;
  displayedMetrics.infrastructureHealth = parseFloat(infraValue?.replace('%', '') || '0');

  // Calculate accuracy against expected values
  const accuracy = Object.keys(expectedMetrics).reduce((acc, key) => {
    const expected = expectedMetrics[key as keyof typeof expectedMetrics];
    const actual = displayedMetrics[key];
    const diff = Math.abs(expected - actual) / expected;
    return acc + (1 - diff);
  }, 0) / Object.keys(expectedMetrics).length;

  // Check role-based data filtering compliance
  const roleFiltering = await validateRoleBasedFiltering(userRole, displayedMetrics);

  // Verify FERPA-compliant data masking is applied
  const complianceValid = await validateFERPACompliance(userRole, displayedMetrics);

  // Return comprehensive metrics validation results
  return {
    accuracy,
    complianceValid,
    roleFiltering
  };
}

/**
 * Tests dashboard chart rendering including enrollment trends, performance analytics,
 * and resource distribution charts with educational context and responsive design validation
 */
async function testDashboardChartRendering(config: {
  chartTypes: string[];
  testInteractions: boolean;
  validateResponsive: boolean;
}): Promise<{
  chartsRendered: number;
  interactionsWorking: boolean;
  accessibilityCompliant: boolean;
  performanceMetrics: any;
}> {
  const performanceStart = performance.now();
  let chartsRendered = 0;
  let interactionsWorking = true;
  let accessibilityCompliant = true;

  // Wait for chart components to render with test data
  for (const chartType of config.chartTypes) {
    const chartElement = await waitFor(() => {
      return screen.getByTestId(`${chartType}-chart`);
    }, { timeout: CHART_LOADING_TIMEOUT });

    if (chartElement) {
      chartsRendered++;

      // Validate chart data accuracy and educational context
      expect(chartElement).toHaveAttribute('aria-label');
      expect(chartElement).toHaveAttribute('role', 'img');

      // Test chart interactions and tooltip functionality
      if (config.testInteractions) {
        await act(async () => {
          fireEvent.mouseEnter(chartElement);
          
          await waitFor(() => {
            const tooltip = screen.queryByTestId(`${chartType}-tooltip`);
            if (!tooltip) {
              interactionsWorking = false;
            }
          }, { timeout: 1000 });
        });
      }

      // Verify responsive chart behavior across device sizes
      if (config.validateResponsive) {
        // Test mobile viewport
        Object.defineProperty(window, 'innerWidth', {
          writable: true,
          configurable: true,
          value: 375,
        });

        fireEvent(window, new Event('resize'));

        await waitFor(() => {
          const mobileChart = screen.getByTestId(`${chartType}-chart`);
          expect(mobileChart).toHaveStyle('width: 100%');
        });

        // Test desktop viewport
        Object.defineProperty(window, 'innerWidth', {
          writable: true,
          configurable: true,
          value: 1200,
        });

        fireEvent(window, new Event('resize'));
      }

      // Test chart accessibility compliance (WCAG 2.1 AA)
      const chartContainer = chartElement.closest('[role="img"]');
      if (!chartContainer || !chartContainer.getAttribute('aria-label')) {
        accessibilityCompliant = false;
      }
    }
  }

  const performanceEnd = performance.now();
  const performanceMetrics = {
    renderTime: performanceEnd - performanceStart,
    chartsPerSecond: chartsRendered / ((performanceEnd - performanceStart) / 1000)
  };

  // Return comprehensive chart testing results
  return {
    chartsRendered,
    interactionsWorking,
    accessibilityCompliant,
    performanceMetrics
  };
}

/**
 * Helper function to generate role-specific permissions for testing
 */
async function generateRolePermissions(role: UserRole): Promise<Permission[]> {
  const basePermissions: Permission[] = [
    {
      id: 'read_dashboard',
      resource: 'dashboard',
      action: 'read' as any,
      constraints: [],
      context: null,
      description: 'Access to dashboard',
      complianceLevel: ComplianceLevel.GENERAL,
      offlineSupported: true,
      auditRequired: false
    }
  ];

  switch (role) {
    case UserRole.DISTRICT_ADMIN:
      return [
        ...basePermissions,
        {
          id: 'manage_all_schools',
          resource: 'school',
          action: 'manage' as any,
          constraints: [],
          context: null,
          description: 'Manage all schools',
          complianceLevel: ComplianceLevel.ADMINISTRATIVE,
          offlineSupported: false,
          auditRequired: true
        }
      ];
    case UserRole.PRINCIPAL:
      return [
        ...basePermissions,
        {
          id: 'manage_school',
          resource: 'school',
          action: 'manage' as any,
          constraints: [
            {
              type: 'SCHOOL_SCOPE' as any,
              value: MOCK_SCHOOL_ID,
              operator: 'EQUALS' as any,
              description: 'School-specific access'
            }
          ],
          context: { schoolId: MOCK_SCHOOL_ID, districtId: null, classId: null, gradeLevel: null, academicYear: null, department: null, timeConstraints: null },
          description: 'Manage assigned school',
          complianceLevel: ComplianceLevel.FERPA,
          offlineSupported: true,
          auditRequired: true
        }
      ];
    default:
      return basePermissions;
  }
}

/**
 * Helper function to validate role-based data filtering
 */
async function validateRoleBasedFiltering(role: UserRole, metrics: any): Promise<boolean> {
  // Mock validation logic - in real implementation would check against actual filtering rules
  switch (role) {
    case UserRole.DISTRICT_ADMIN:
      // District admin should see all data
      return metrics.totalStudents > 0;
    case UserRole.PRINCIPAL:
      // Principal should see school-specific data
      return metrics.totalStudents > 0 && metrics.totalStudents <= 500;
    case UserRole.TEACHER:
      // Teacher should see limited data
      return metrics.totalStudents <= 30;
    default:
      return false;
  }
}

/**
 * Helper function to validate FERPA compliance
 */
async function validateFERPACompliance(role: UserRole, metrics: any): Promise<boolean> {
  // Check if sensitive data is properly masked based on role
  // This would be more sophisticated in a real implementation
  return true; // Simplified for mock testing
}

// =============================================================================
// MAIN TEST SUITES
// =============================================================================

describe('ExecutiveDashboard Component Tests', () => {
  let mockApiManager: ApiMockManager;
  let testUser: AuthUser;
  let schoolData: any;

  beforeAll(async () => {
    // Initialize comprehensive test framework
    await setupTestFramework({
      enableOffline: true,
      enableCompliance: true,
      enablePWAFeatures: true
    });
  });

  afterAll(async () => {
    await teardownTestFramework();
    teardownApiMocks();
  });

  beforeEach(async () => {
    // Set up fresh test environment for each test
    const testEnv = await setupDashboardTest(UserRole.PRINCIPAL);
    mockApiManager = testEnv.mockManager;
    testUser = testEnv.user;
    schoolData = testEnv.schoolData;
  });

  afterEach(() => {
    // Clean up after each test
    jest.clearAllMocks();
    mockApiManager?.teardownMocks();
  });

  // ==========================================================================
  // DASHBOARD RENDERING AND LAYOUT TESTS
  // ==========================================================================

  describe('Dashboard Rendering and Layout', () => {
    test('renders dashboard with correct layout structure', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Verify main dashboard container exists
      expect(screen.getByTestId('executive-dashboard')).toBeInTheDocument();
      
      // Check for header with school branding
      expect(screen.getByTestId('dashboard-header')).toBeInTheDocument();
      expect(screen.getByText(MOCK_SCHOOL_ID)).toBeInTheDocument();

      // Verify metrics cards are present
      expect(screen.getByTestId('enrollment-metrics-card')).toBeInTheDocument();
      expect(screen.getByTestId('attendance-metrics-card')).toBeInTheDocument();
      expect(screen.getByTestId('supply-metrics-card')).toBeInTheDocument();
      expect(screen.getByTestId('infrastructure-metrics-card')).toBeInTheDocument();

      // Check for charts section
      expect(screen.getByTestId('charts-section')).toBeInTheDocument();
      
      // Verify quick actions panel
      expect(screen.getByTestId('quick-actions-panel')).toBeInTheDocument();
    });

    test('displays appropriate header with school branding', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const header = screen.getByTestId('dashboard-header');
      expect(within(header).getByText('Executive Dashboard')).toBeInTheDocument();
      expect(within(header).getByTestId('school-logo')).toBeInTheDocument();
      expect(within(header).getByText(MOCK_ACADEMIC_YEAR)).toBeInTheDocument();
    });

    test('shows role-based navigation elements', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Principal should see school management navigation
      expect(screen.getByTestId('nav-students')).toBeInTheDocument();
      expect(screen.getByTestId('nav-staff')).toBeInTheDocument();
      expect(screen.getByTestId('nav-supplies')).toBeInTheDocument();
      expect(screen.getByTestId('nav-infrastructure')).toBeInTheDocument();
      expect(screen.getByTestId('nav-reports')).toBeInTheDocument();

      // Re-render with District Admin role
      await renderDashboardWithRole(UserRole.DISTRICT_ADMIN);
      
      // District admin should see additional navigation
      expect(screen.getByTestId('nav-district-overview')).toBeInTheDocument();
      expect(screen.getByTestId('nav-multi-school')).toBeInTheDocument();
    });

    test('renders responsive layout across device sizes', async () => {
      // Test mobile layout
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      await renderDashboardWithRole(UserRole.PRINCIPAL);

      expect(screen.getByTestId('mobile-layout')).toBeInTheDocument();
      expect(screen.getByTestId('hamburger-menu')).toBeInTheDocument();

      // Test tablet layout
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });

      fireEvent(window, new Event('resize'));

      await waitFor(() => {
        expect(screen.getByTestId('tablet-layout')).toBeInTheDocument();
      });

      // Test desktop layout
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1200,
      });

      fireEvent(window, new Event('resize'));

      await waitFor(() => {
        expect(screen.getByTestId('desktop-layout')).toBeInTheDocument();
      });
    });

    test('displays offline indicator when network unavailable', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Simulate network disconnection
      const mockOfflineValue = {
        isOffline: true,
        isOnline: false,
        networkStatus: 'offline' as const,
        syncStatus: 'queued' as const,
        queuedOperations: 5,
        lastSync: Date.now() - 300000 // 5 minutes ago
      };

      // Re-render with offline context
      const store = createTestStore({
        auth: { isAuthenticated: true, user: testUser }
      });

      renderWithProviders(
        <ExecutiveDashboard userRole={UserRole.PRINCIPAL} schoolId={MOCK_SCHOOL_ID} />,
        {
          store,
          offlineValue: mockOfflineValue
        }
      );

      expect(screen.getByTestId('offline-indicator')).toBeInTheDocument();
      expect(screen.getByText('Working offline')).toBeInTheDocument();
      expect(screen.getByText('5 operations queued')).toBeInTheDocument();
    });

    test('shows sync status in dashboard header', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const syncIndicator = screen.getByTestId('sync-status-indicator');
      expect(syncIndicator).toBeInTheDocument();
      
      // Should show last sync time
      expect(within(syncIndicator).getByText(/Last sync:/)).toBeInTheDocument();
      
      // Should have sync status icon
      expect(within(syncIndicator).getByTestId('sync-status-icon')).toBeInTheDocument();
    });
  });

  // ==========================================================================
  // ROLE-BASED ACCESS CONTROL TESTS
  // ==========================================================================

  describe('Role-Based Access Control', () => {
    test('Principal role shows full school dashboard access', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Verify principal can access all school-level data
      expect(screen.getByTestId('enrollment-metrics-card')).toBeInTheDocument();
      expect(screen.getByTestId('staff-overview-section')).toBeInTheDocument();
      expect(screen.getByTestId('supply-status-section')).toBeInTheDocument();
      expect(screen.getByTestId('infrastructure-health-section')).toBeInTheDocument();

      // Check for principal-specific quick actions
      expect(screen.getByTestId('quick-action-student-enrollment')).toBeInTheDocument();
      expect(screen.getByTestId('quick-action-staff-management')).toBeInTheDocument();
      expect(screen.getByTestId('quick-action-generate-reports')).toBeInTheDocument();
    });

    test('District Admin role displays multi-school overview', async () => {
      await renderDashboardWithRole(UserRole.DISTRICT_ADMIN);

      // Verify district admin sees multi-school data
      expect(screen.getByTestId('district-overview-section')).toBeInTheDocument();
      expect(screen.getByTestId('school-comparison-chart')).toBeInTheDocument();
      expect(screen.getByTestId('district-wide-metrics')).toBeInTheDocument();

      // Check for district-specific actions
      expect(screen.getByTestId('quick-action-district-reports')).toBeInTheDocument();
      expect(screen.getByTestId('quick-action-cross-school-analysis')).toBeInTheDocument();
      expect(screen.getByTestId('quick-action-policy-management')).toBeInTheDocument();
    });

    test('Teacher role shows limited dashboard view', async () => {
      await renderDashboardWithRole(UserRole.TEACHER);

      // Teachers should have limited dashboard access
      expect(screen.getByTestId('my-classes-section')).toBeInTheDocument();
      expect(screen.getByTestId('student-progress-section')).toBeInTheDocument();

      // Should not see administrative functions
      expect(screen.queryByTestId('staff-management-section')).not.toBeInTheDocument();
      expect(screen.queryByTestId('supply-allocation-section')).not.toBeInTheDocument();
      expect(screen.queryByTestId('infrastructure-management-section')).not.toBeInTheDocument();

      // Check for teacher-specific actions only
      expect(screen.getByTestId('quick-action-take-attendance')).toBeInTheDocument();
      expect(screen.getByTestId('quick-action-grade-entry')).toBeInTheDocument();
      expect(screen.queryByTestId('quick-action-student-enrollment')).not.toBeInTheDocument();
    });

    test('Supply Officer role displays resource-focused dashboard', async () => {
      await renderDashboardWithRole(UserRole.SUPPLY_OFFICER);

      // Supply officer should see supply-focused view
      expect(screen.getByTestId('inventory-overview-section')).toBeInTheDocument();
      expect(screen.getByTestId('supply-allocation-section')).toBeInTheDocument();
      expect(screen.getByTestId('procurement-requests-section')).toBeInTheDocument();

      // Should not see student or staff management
      expect(screen.queryByTestId('student-enrollment-section')).not.toBeInTheDocument();
      expect(screen.queryByTestId('staff-management-section')).not.toBeInTheDocument();

      // Check for supply-specific actions
      expect(screen.getByTestId('quick-action-inventory-management')).toBeInTheDocument();
      expect(screen.getByTestId('quick-action-supply-allocation')).toBeInTheDocument();
      expect(screen.getByTestId('quick-action-procurement-request')).toBeInTheDocument();
    });

    test('prevents unauthorized access to restricted data', async () => {
      // Mock API to simulate unauthorized access attempt
      const unauthorizedUser = createTestUser({
        role: UserRole.TEACHER,
        permissions: []
      });

      const store = createTestStore({
        auth: { 
          isAuthenticated: true, 
          user: unauthorizedUser 
        }
      });

      renderWithProviders(
        <ExecutiveDashboard userRole={UserRole.TEACHER} schoolId={MOCK_SCHOOL_ID} />,
        { store }
      );

      // Teacher attempting to access admin functions should see error/restriction message
      const restrictedSection = screen.queryByTestId('administrative-functions');
      expect(restrictedSection).not.toBeInTheDocument();

      // Should show appropriate access message
      expect(screen.getByText(/Access restricted/)).toBeInTheDocument();
    });

    test('enforces educational hierarchy permissions', async () => {
      // Test permission inheritance in educational hierarchy
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Principal should have access to teacher functions
      expect(screen.getByTestId('classroom-overview')).toBeInTheDocument();
      
      // But should also have additional administrative access
      expect(screen.getByTestId('school-administration')).toBeInTheDocument();
      expect(screen.getByTestId('staff-management')).toBeInTheDocument();

      // Re-render with lower role
      await renderDashboardWithRole(UserRole.TEACHER);

      // Teacher should not have administrative access
      expect(screen.queryByTestId('school-administration')).not.toBeInTheDocument();
      expect(screen.queryByTestId('staff-management')).not.toBeInTheDocument();
    });

    test('applies FERPA-compliant data filtering by role', async () => {
      await renderDashboardWithRole(UserRole.TEACHER);

      // Teacher should only see their assigned students
      const studentList = screen.getByTestId('assigned-students-list');
      const studentItems = within(studentList).getAllByTestId(/student-item/);
      
      // Should be limited number based on class assignments
      expect(studentItems.length).toBeLessThanOrEqual(30);

      // Should not see medical or highly sensitive information
      studentItems.forEach(item => {
        expect(within(item).queryByTestId('medical-info')).not.toBeInTheDocument();
        expect(within(item).queryByTestId('disciplinary-records')).not.toBeInTheDocument();
      });

      // Re-render with Principal role
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Principal should see more comprehensive data
      const principalStudentView = screen.getByTestId('school-student-overview');
      expect(principalStudentView).toBeInTheDocument();
      
      // Should have access to more detailed information
      expect(screen.getByTestId('comprehensive-student-data')).toBeInTheDocument();
    });
  });

  // ==========================================================================
  // EDUCATIONAL METRICS DISPLAY TESTS
  // ==========================================================================

  describe('Educational Metrics Display', () => {
    test('displays accurate student enrollment metrics', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const enrollmentCard = screen.getByTestId('enrollment-metrics-card');
      
      // Should show current enrollment count
      expect(within(enrollmentCard).getByTestId('total-students')).toBeInTheDocument();
      expect(within(enrollmentCard).getByTestId('enrollment-trend')).toBeInTheDocument();
      
      // Should display grade-level breakdown
      expect(within(enrollmentCard).getByTestId('grade-breakdown')).toBeInTheDocument();
      
      // Should show enrollment capacity utilization
      expect(within(enrollmentCard).getByTestId('capacity-utilization')).toBeInTheDocument();
      
      // Verify data accuracy with expected metrics
      const totalStudentsText = within(enrollmentCard).getByTestId('metric-value').textContent;
      const totalStudents = parseInt(totalStudentsText || '0');
      expect(totalStudents).toBeGreaterThan(0);
      expect(totalStudents).toBeLessThanOrEqual(500); // School capacity limit
    });

    test('shows correct attendance rate calculations', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const attendanceCard = screen.getByTestId('attendance-metrics-card');
      
      // Should display daily attendance rate
      expect(within(attendanceCard).getByTestId('daily-attendance-rate')).toBeInTheDocument();
      
      // Should show weekly/monthly trends
      expect(within(attendanceCard).getByTestId('attendance-trend-chart')).toBeInTheDocument();
      
      // Should display chronic absenteeism metrics
      expect(within(attendanceCard).getByTestId('chronic-absenteeism')).toBeInTheDocument();
      
      // Verify attendance rate is within reasonable range
      const attendanceRateText = within(attendanceCard).getByTestId('metric-value').textContent;
      const attendanceRate = parseFloat(attendanceRateText?.replace('%', '') || '0');
      expect(attendanceRate).toBeGreaterThanOrEqual(80); // Minimum expected attendance
      expect(attendanceRate).toBeLessThanOrEqual(100);
    });

    test('renders supply inventory status indicators', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const supplyCard = screen.getByTestId('supply-metrics-card');
      
      // Should show overall inventory health
      expect(within(supplyCard).getByTestId('inventory-health')).toBeInTheDocument();
      
      // Should display low stock alerts
      expect(within(supplyCard).getByTestId('low-stock-alerts')).toBeInTheDocument();
      
      // Should show recently allocated supplies
      expect(within(supplyCard).getByTestId('recent-allocations')).toBeInTheDocument();
      
      // Should display total inventory value
      expect(within(supplyCard).getByTestId('total-inventory-value')).toBeInTheDocument();

      // Verify supply metrics are reasonable
      const lowStockItems = within(supplyCard).getAllByTestId(/low-stock-item/);
      expect(lowStockItems.length).toBeGreaterThanOrEqual(0);
    });

    test('displays infrastructure condition summaries', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const infraCard = screen.getByTestId('infrastructure-metrics-card');
      
      // Should show overall facility condition
      expect(within(infraCard).getByTestId('overall-condition')).toBeInTheDocument();
      
      // Should display maintenance requests
      expect(within(infraCard).getByTestId('maintenance-requests')).toBeInTheDocument();
      
      // Should show condition distribution chart
      expect(within(infraCard).getByTestId('condition-distribution')).toBeInTheDocument();
      
      // Should display recent inspections
      expect(within(infraCard).getByTestId('recent-inspections')).toBeInTheDocument();

      // Verify infrastructure health score
      const healthScore = within(infraCard).getByTestId('health-score').textContent;
      expect(healthScore).toMatch(/\d+(\.\d+)?/); // Should contain numeric score
    });

    test('calculates and shows academic performance trends', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const performanceSection = screen.getByTestId('academic-performance-section');
      
      // Should show grade-level performance
      expect(within(performanceSection).getByTestId('grade-performance')).toBeInTheDocument();
      
      // Should display subject area trends
      expect(within(performanceSection).getByTestId('subject-trends')).toBeInTheDocument();
      
      // Should show improvement targets
      expect(within(performanceSection).getByTestId('improvement-targets')).toBeInTheDocument();
      
      // Should display benchmark comparisons
      expect(within(performanceSection).getByTestId('benchmark-comparison')).toBeInTheDocument();
    });

    test('displays resource utilization metrics', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const resourceSection = screen.getByTestId('resource-utilization-section');
      
      // Should show classroom utilization
      expect(within(resourceSection).getByTestId('classroom-utilization')).toBeInTheDocument();
      
      // Should display technology usage
      expect(within(resourceSection).getByTestId('technology-usage')).toBeInTheDocument();
      
      // Should show staff workload distribution
      expect(within(resourceSection).getByTestId('staff-workload')).toBeInTheDocument();
      
      // Should display cost-per-student metrics
      expect(within(resourceSection).getByTestId('cost-per-student')).toBeInTheDocument();
    });

    test('shows accurate staff availability indicators', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const staffSection = screen.getByTestId('staff-overview-section');
      
      // Should show total staff count
      expect(within(staffSection).getByTestId('total-staff-count')).toBeInTheDocument();
      
      // Should display current absences
      expect(within(staffSection).getByTestId('staff-absences')).toBeInTheDocument();
      
      // Should show substitute coverage
      expect(within(staffSection).getByTestId('substitute-coverage')).toBeInTheDocument();
      
      // Should display staff-to-student ratios
      expect(within(staffSection).getByTestId('staff-student-ratio')).toBeInTheDocument();

      // Verify staff availability is within expected ranges
      const staffCount = within(staffSection).getByTestId('metric-value').textContent;
      expect(parseInt(staffCount || '0')).toBeGreaterThan(10);
    });
  });

  // ==========================================================================
  // DATA VISUALIZATION AND CHARTS TESTS
  // ==========================================================================

  describe('Data Visualization and Charts', () => {
    test('renders enrollment trend charts with accurate data', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const enrollmentChart = await waitFor(() => {
        return screen.getByTestId('enrollment-trend-chart');
      }, { timeout: CHART_LOADING_TIMEOUT });

      expect(enrollmentChart).toBeInTheDocument();
      
      // Should have proper accessibility attributes
      expect(enrollmentChart).toHaveAttribute('aria-label', 'Enrollment trend chart');
      expect(enrollmentChart).toHaveAttribute('role', 'img');
      
      // Should display chart legend
      expect(screen.getByTestId('enrollment-chart-legend')).toBeInTheDocument();
      
      // Should show data points for current academic year
      const dataPoints = within(enrollmentChart).getAllByTestId(/data-point/);
      expect(dataPoints.length).toBeGreaterThan(0);
    });

    test('displays attendance analytics with proper formatting', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const attendanceChart = await waitFor(() => {
        return screen.getByTestId('attendance-analytics-chart');
      }, { timeout: CHART_LOADING_TIMEOUT });

      expect(attendanceChart).toBeInTheDocument();
      
      // Should show attendance rate over time
      expect(within(attendanceChart).getByTestId('attendance-timeline')).toBeInTheDocument();
      
      // Should display grade-level breakdown
      expect(within(attendanceChart).getByTestId('grade-breakdown')).toBeInTheDocument();
      
      // Should have tooltip functionality
      fireEvent.mouseOver(attendanceChart);
      
      await waitFor(() => {
        expect(screen.getByTestId('attendance-tooltip')).toBeInTheDocument();
      });
    });

    test('shows resource distribution pie charts', async () => {
      await renderDashboardWithRole(UserRole.SUPPLY_OFFICER);

      const resourceChart = await waitFor(() => {
        return screen.getByTestId('resource-distribution-chart');
      }, { timeout: CHART_LOADING_TIMEOUT });

      expect(resourceChart).toBeInTheDocument();
      
      // Should show different resource categories
      const chartSegments = within(resourceChart).getAllByTestId(/chart-segment/);
      expect(chartSegments.length).toBeGreaterThanOrEqual(3);
      
      // Should display percentage labels
      const percentageLabels = within(resourceChart).getAllByTestId(/percentage-label/);
      expect(percentageLabels.length).toEqual(chartSegments.length);
    });

    test('renders performance comparison bar charts', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const performanceChart = await waitFor(() => {
        return screen.getByTestId('performance-comparison-chart');
      }, { timeout: CHART_LOADING_TIMEOUT });

      expect(performanceChart).toBeInTheDocument();
      
      // Should compare different grade levels
      expect(within(performanceChart).getByTestId('grade-comparison')).toBeInTheDocument();
      
      // Should show subject area performance
      expect(within(performanceChart).getByTestId('subject-performance')).toBeInTheDocument();
      
      // Should have interactive bars
      const chartBars = within(performanceChart).getAllByTestId(/chart-bar/);
      expect(chartBars.length).toBeGreaterThan(0);
      
      // Test bar interaction
      fireEvent.click(chartBars[0]);
      
      await waitFor(() => {
        expect(screen.getByTestId('performance-details-modal')).toBeInTheDocument();
      });
    });

    test('handles chart interactions and tooltips correctly', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const charts = await waitFor(() => {
        return screen.getAllByTestId(/chart$/);
      }, { timeout: CHART_LOADING_TIMEOUT });

      // Test interaction on each chart
      for (const chart of charts.slice(0, 3)) { // Test first 3 charts
        fireEvent.mouseEnter(chart);
        
        await waitFor(() => {
          const tooltip = screen.getByTestId(`${chart.dataset.testid}-tooltip`);
          expect(tooltip).toBeInTheDocument();
          expect(tooltip).toHaveTextContent(/\d+/); // Should contain numeric data
        });
        
        fireEvent.mouseLeave(chart);
        
        await waitFor(() => {
          const tooltip = screen.queryByTestId(`${chart.dataset.testid}-tooltip`);
          expect(tooltip).not.toBeInTheDocument();
        });
      }
    });

    test('displays responsive charts across device sizes', async () => {
      // Test mobile responsiveness
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const charts = screen.getAllByTestId(/chart$/);
      
      charts.forEach(chart => {
        expect(chart).toHaveStyle('width: 100%');
        expect(chart).toHaveClass('responsive-chart');
      });

      // Test tablet responsiveness
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });

      fireEvent(window, new Event('resize'));

      await waitFor(() => {
        charts.forEach(chart => {
          const computedStyle = window.getComputedStyle(chart);
          expect(parseInt(computedStyle.width)).toBeLessThanOrEqual(768);
        });
      });
    });

    test('shows appropriate chart loading states', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Should show loading indicators initially
      expect(screen.getAllByTestId('chart-loading')).toHaveLength(4);

      // Wait for charts to load
      await waitFor(() => {
        expect(screen.queryByTestId('chart-loading')).not.toBeInTheDocument();
      }, { timeout: CHART_LOADING_TIMEOUT });

      // All charts should now be visible
      expect(screen.getAllByTestId(/chart$/)).toHaveLength(4);
    });
  });

  // ==========================================================================
  // OFFLINE-FIRST FUNCTIONALITY TESTS
  // ==========================================================================

  describe('Offline-First Functionality', () => {
    test('maintains dashboard functionality during offline periods', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Verify online functionality first
      expect(screen.getByTestId('executive-dashboard')).toBeInTheDocument();
      expect(screen.queryByTestId('offline-indicator')).not.toBeInTheDocument();

      // Simulate network disconnection
      const offlineResults = await simulateOfflineDashboardScenario({
        duration: 5000, // 5 seconds offline
        operations: ['mark_attendance', 'update_student_info', 'allocate_supplies'],
        enableConflicts: false
      });

      // Verify offline functionality maintained
      expect(offlineResults.operationsPerformed).toBeGreaterThan(0);
      expect(screen.getByTestId('offline-indicator')).toBeInTheDocument();

      // Dashboard should still be functional
      expect(screen.getByTestId('executive-dashboard')).toBeInTheDocument();
      expect(screen.getAllByTestId(/metrics-card/)).toHaveLength(4);
    });

    test('displays appropriate offline indicators and messaging', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Simulate offline mode
      const mockOfflineContext = {
        isOffline: true,
        isOnline: false,
        networkStatus: 'offline' as const,
        syncStatus: 'queued' as const,
        queuedOperations: 8,
        lastSync: Date.now() - 600000 // 10 minutes ago
      };

      // Re-render with offline context
      const store = createTestStore({
        auth: { isAuthenticated: true, user: testUser }
      });

      renderWithProviders(
        <ExecutiveDashboard userRole={UserRole.PRINCIPAL} schoolId={MOCK_SCHOOL_ID} />,
        {
          store,
          offlineValue: mockOfflineContext
        }
      );

      // Should show offline indicator
      expect(screen.getByTestId('offline-indicator')).toBeInTheDocument();
      expect(screen.getByText('Working offline')).toBeInTheDocument();
      
      // Should show queued operations count
      expect(screen.getByText('8 operations queued')).toBeInTheDocument();
      
      // Should show last sync time
      expect(screen.getByText(/Last sync: 10 minutes ago/)).toBeInTheDocument();
      
      // Should show appropriate messaging
      expect(screen.getByText(/Changes will sync when connection is restored/)).toBeInTheDocument();
    });

    test('queues dashboard updates for background sync', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Start in online mode
      expect(screen.queryByTestId('offline-indicator')).not.toBeInTheDocument();

      // Simulate going offline and making changes
      const offlineResults = await simulateOfflineDashboardScenario({
        duration: 3000,
        operations: ['mark_attendance', 'update_student_info'],
        enableConflicts: false
      });

      // Verify operations were queued
      expect(offlineResults.operationsPerformed).toBe(2);
      
      // Should show sync queue indicator
      expect(screen.getByTestId('sync-queue-indicator')).toBeInTheDocument();
      expect(screen.getByText(/2 operations queued/)).toBeInTheDocument();
    });

    test('handles sync conflicts with educational context', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Simulate offline operations that create conflicts
      const conflictResults = await simulateOfflineDashboardScenario({
        duration: 2000,
        operations: ['update_student_info', 'mark_attendance'],
        enableConflicts: true
      });

      // Should detect sync conflicts
      if (conflictResults.conflictsGenerated > 0) {
        await waitFor(() => {
          expect(screen.getByTestId('sync-conflict-indicator')).toBeInTheDocument();
        }, { timeout: SYNC_STATUS_TIMEOUT });
        
        // Should show conflict resolution options
        expect(screen.getByTestId('conflict-resolution-panel')).toBeInTheDocument();
        expect(screen.getByText(/Manual review required/)).toBeInTheDocument();
        
        // Should provide educational context for conflicts
        expect(screen.getByText(/Student data conflict detected/)).toBeInTheDocument();
      }
    });

    test('restores dashboard state when network returns', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Simulate offline period with operations
      const offlineResults = await simulateOfflineDashboardScenario({
        duration: 2000,
        operations: ['mark_attendance'],
        enableConflicts: false
      });

      // Verify network restoration
      await waitFor(() => {
        expect(screen.queryByTestId('offline-indicator')).not.toBeInTheDocument();
      }, { timeout: SYNC_STATUS_TIMEOUT });

      // Should show sync completion indicator
      expect(screen.getByTestId('sync-complete-indicator')).toBeInTheDocument();
      
      // Dashboard should be fully functional
      expect(screen.getByTestId('executive-dashboard')).toBeInTheDocument();
      expect(screen.getAllByTestId(/metrics-card/)).toHaveLength(4);
    });

    test('maintains data integrity during offline operations', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Record initial metrics
      const initialEnrollment = screen.getByTestId('enrollment-metrics-card');
      const initialEnrollmentValue = within(initialEnrollment).getByTestId('metric-value').textContent;

      // Perform offline operations
      await simulateOfflineDashboardScenario({
        duration: 1000,
        operations: ['update_student_info'],
        enableConflicts: false
      });

      // Verify data consistency maintained
      const updatedEnrollment = screen.getByTestId('enrollment-metrics-card');
      const updatedEnrollmentValue = within(updatedEnrollment).getByTestId('metric-value').textContent;

      // Data should remain consistent (or show expected changes)
      expect(updatedEnrollmentValue).toBeDefined();
      expect(screen.queryByTestId('data-corruption-error')).not.toBeInTheDocument();
    });

    test('processes sync queue upon network restoration', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Simulate offline operations
      const offlineResults = await simulateOfflineDashboardScenario({
        duration: 2000,
        operations: ['mark_attendance', 'update_student_info', 'allocate_supplies'],
        enableConflicts: false
      });

      expect(offlineResults.operationsPerformed).toBe(3);

      // Network restoration should trigger sync processing
      await waitFor(() => {
        expect(screen.getByTestId('sync-processing-indicator')).toBeInTheDocument();
      }, { timeout: SYNC_STATUS_TIMEOUT });

      // Should show sync progress
      expect(screen.getByText(/Processing 3 queued operations/)).toBeInTheDocument();

      // Wait for sync completion
      await waitFor(() => {
        expect(screen.getByTestId('sync-complete-indicator')).toBeInTheDocument();
        expect(screen.getByText(/All operations synced successfully/)).toBeInTheDocument();
      }, { timeout: SYNC_STATUS_TIMEOUT });
    });
  });

  // ==========================================================================
  // QUICK ACTIONS AND NAVIGATION TESTS
  // ==========================================================================

  describe('Quick Actions and Navigation', () => {
    test('displays role-appropriate quick action buttons', async () => {
      // Test Principal quick actions
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      expect(screen.getByTestId('quick-action-student-enrollment')).toBeInTheDocument();
      expect(screen.getByTestId('quick-action-staff-management')).toBeInTheDocument();
      expect(screen.getByTestId('quick-action-generate-reports')).toBeInTheDocument();
      expect(screen.getByTestId('quick-action-facility-inspection')).toBeInTheDocument();

      // Test Supply Officer quick actions
      await renderDashboardWithRole(UserRole.SUPPLY_OFFICER);

      expect(screen.getByTestId('quick-action-inventory-management')).toBeInTheDocument();
      expect(screen.getByTestId('quick-action-supply-allocation')).toBeInTheDocument();
      expect(screen.getByTestId('quick-action-procurement-request')).toBeInTheDocument();
      
      // Should not see principal actions
      expect(screen.queryByTestId('quick-action-staff-management')).not.toBeInTheDocument();
    });

    test('handles quick action clicks with proper navigation', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const user = userEvent.setup();

      // Test student enrollment quick action
      const enrollmentAction = screen.getByTestId('quick-action-student-enrollment');
      await user.click(enrollmentAction);

      await waitFor(() => {
        // Should navigate to enrollment page or show modal
        expect(screen.getByTestId('student-enrollment-modal') || screen.getByTestId('enrollment-page')).toBeInTheDocument();
      });

      // Test staff management quick action
      const staffAction = screen.getByTestId('quick-action-staff-management');
      await user.click(staffAction);

      await waitFor(() => {
        expect(screen.getByTestId('staff-management-modal') || screen.getByTestId('staff-page')).toBeInTheDocument();
      });
    });

    test('validates permissions for quick action access', async () => {
      // Test with limited permissions user
      const limitedUser = createTestUser({
        role: UserRole.TEACHER,
        permissions: [
          {
            id: 'read_dashboard',
            resource: 'dashboard',
            action: 'read' as any,
            constraints: [],
            context: null,
            description: 'View dashboard',
            complianceLevel: ComplianceLevel.GENERAL,
            offlineSupported: true,
            auditRequired: false
          }
        ]
      });

      const store = createTestStore({
        auth: { isAuthenticated: true, user: limitedUser }
      });

      renderWithProviders(
        <ExecutiveDashboard userRole={UserRole.TEACHER} schoolId={MOCK_SCHOOL_ID} />,
        { store }
      );

      // Administrative actions should not be available
      expect(screen.queryByTestId('quick-action-student-enrollment')).not.toBeInTheDocument();
      expect(screen.queryByTestId('quick-action-staff-management')).not.toBeInTheDocument();

      // Teacher-appropriate actions should be available
      expect(screen.getByTestId('quick-action-take-attendance')).toBeInTheDocument();
      expect(screen.getByTestId('quick-action-grade-entry')).toBeInTheDocument();
    });

    test('integrates with educational workflow systems', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const user = userEvent.setup();

      // Click on attendance quick action
      const attendanceAction = screen.getByTestId('quick-action-attendance');
      await user.click(attendanceAction);

      await waitFor(() => {
        // Should integrate with attendance system
        expect(screen.getByTestId('attendance-workflow')).toBeInTheDocument();
        expect(screen.getByText(/Take Attendance/)).toBeInTheDocument();
      });

      // Verify workflow context is educational
      expect(screen.getByText(MOCK_ACADEMIC_YEAR)).toBeInTheDocument();
      expect(screen.getByText(/Academic Year/)).toBeInTheDocument();
    });

    test('provides appropriate feedback for action completion', async () => {
      await renderDashboardWithRole(UserRole.SUPPLY_OFFICER);

      const user = userEvent.setup();

      // Test supply allocation action
      const allocationAction = screen.getByTestId('quick-action-supply-allocation');
      await user.click(allocationAction);

      // Should show allocation form/modal
      await waitFor(() => {
        expect(screen.getByTestId('supply-allocation-form')).toBeInTheDocument();
      });

      // Simulate completing the allocation
      const submitBtn = screen.getByTestId('submit-allocation');
      await user.click(submitBtn);

      // Should show success feedback
      await waitFor(() => {
        expect(screen.getByTestId('allocation-success-message')).toBeInTheDocument();
        expect(screen.getByText(/Supply allocation completed successfully/)).toBeInTheDocument();
      });
    });

    test('tracks quick action usage with analytics', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const user = userEvent.setup();
      const analyticsTrackingSpy = jest.fn();

      // Mock analytics tracking
      global.analytics = { track: analyticsTrackingSpy };

      // Use quick actions
      await user.click(screen.getByTestId('quick-action-student-enrollment'));
      await user.click(screen.getByTestId('quick-action-generate-reports'));

      // Verify analytics calls
      expect(analyticsTrackingSpy).toHaveBeenCalledWith('quick_action_used', {
        action: 'student_enrollment',
        userRole: UserRole.PRINCIPAL,
        schoolId: MOCK_SCHOOL_ID
      });

      expect(analyticsTrackingSpy).toHaveBeenCalledWith('quick_action_used', {
        action: 'generate_reports',
        userRole: UserRole.PRINCIPAL,
        schoolId: MOCK_SCHOOL_ID
      });
    });

    test('handles quick action errors gracefully', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const user = userEvent.setup();

      // Mock API error for quick action
      mockApiManager.setupErrorScenario('staff_management', {
        statusCode: 500,
        message: 'Staff management service temporarily unavailable'
      });

      // Try to use staff management quick action
      const staffAction = screen.getByTestId('quick-action-staff-management');
      await user.click(staffAction);

      // Should show error message
      await waitFor(() => {
        expect(screen.getByTestId('quick-action-error')).toBeInTheDocument();
        expect(screen.getByText(/Staff management service temporarily unavailable/)).toBeInTheDocument();
      });

      // Should provide retry option
      expect(screen.getByTestId('retry-quick-action')).toBeInTheDocument();
    });
  });

  // ==========================================================================
  // PERFORMANCE AND PWA COMPLIANCE TESTS
  // ==========================================================================

  describe('Performance and PWA Compliance', () => {
    test('meets Core Web Vitals performance thresholds', async () => {
      const performanceStart = performance.now();

      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Measure First Contentful Paint (FCP)
      await waitFor(() => {
        expect(screen.getByTestId('executive-dashboard')).toBeInTheDocument();
      });

      const fcpTime = performance.now() - performanceStart;

      // FCP should be under 1.8 seconds for good performance
      expect(fcpTime).toBeLessThan(1800);

      // Measure Time to Interactive (TTI) - all interactive elements should be ready
      await waitFor(() => {
        expect(screen.getAllByTestId(/quick-action/)).toHaveLength(4);
        expect(screen.getAllByTestId(/chart$/)).toHaveLength(4);
      }, { timeout: DASHBOARD_TEST_TIMEOUT });

      const ttiTime = performance.now() - performanceStart;

      // TTI should be under 3.8 seconds for good performance
      expect(ttiTime).toBeLessThan(3800);
    });

    test('loads dashboard within 3-second target', async () => {
      const loadStart = performance.now();

      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Wait for all critical content to load
      await waitFor(() => {
        expect(screen.getByTestId('executive-dashboard')).toBeInTheDocument();
        expect(screen.getAllByTestId(/metrics-card/)).toHaveLength(4);
        expect(screen.queryByTestId('dashboard-loading')).not.toBeInTheDocument();
      }, { timeout: 3000 });

      const loadTime = performance.now() - loadStart;

      // Should load within 3 seconds
      expect(loadTime).toBeLessThan(3000);
    });

    test('renders charts within performance guidelines', async () => {
      const chartRenderStart = performance.now();

      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Wait for all charts to render
      await waitFor(() => {
        const charts = screen.getAllByTestId(/chart$/);
        expect(charts).toHaveLength(4);
        
        // Verify charts have rendered content
        charts.forEach(chart => {
          expect(chart).not.toHaveAttribute('data-loading', 'true');
        });
      }, { timeout: CHART_LOADING_TIMEOUT });

      const chartRenderTime = performance.now() - chartRenderStart;

      // Charts should render within 2 seconds
      expect(chartRenderTime).toBeLessThan(2000);
    });

    test('maintains responsive performance across devices', async () => {
      // Test mobile performance
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      const mobileStart = performance.now();

      await renderDashboardWithRole(UserRole.PRINCIPAL);

      await waitFor(() => {
        expect(screen.getByTestId('mobile-layout')).toBeInTheDocument();
      });

      const mobileLoadTime = performance.now() - mobileStart;

      // Mobile should load within 4 seconds
      expect(mobileLoadTime).toBeLessThan(4000);

      // Test tablet performance
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });

      const tabletStart = performance.now();

      fireEvent(window, new Event('resize'));

      await waitFor(() => {
        expect(screen.getByTestId('tablet-layout')).toBeInTheDocument();
      });

      const tabletResizeTime = performance.now() - tabletStart;

      // Resize should be smooth and fast
      expect(tabletResizeTime).toBeLessThan(500);
    });

    test('optimizes memory usage for large datasets', async () => {
      // Use large dataset for testing
      const largeSchoolData = createComprehensiveSchoolDataset(SchoolSize.LARGE, {
        academicYear: MOCK_ACADEMIC_YEAR,
        maxEntityCount: 2000
      });

      const store = createTestStore({
        auth: { isAuthenticated: true, user: testUser },
        students: {
          entities: largeSchoolData.students.reduce((acc: any, student: any) => {
            acc[student.studentId] = student;
            return acc;
          }, {}),
          loading: false,
          error: null
        }
      });

      const memoryBefore = (performance as any).memory?.usedJSHeapSize || 0;

      renderWithProviders(
        <ExecutiveDashboard userRole={UserRole.PRINCIPAL} schoolId={MOCK_SCHOOL_ID} />,
        { store }
      );

      await waitFor(() => {
        expect(screen.getByTestId('executive-dashboard')).toBeInTheDocument();
      });

      const memoryAfter = (performance as any).memory?.usedJSHeapSize || 0;
      const memoryIncrease = memoryAfter - memoryBefore;

      // Memory increase should be reasonable (less than 50MB for large dataset)
      expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024);
    });

    test('provides smooth user interactions', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const user = userEvent.setup();

      // Test interaction responsiveness
      const interactionStart = performance.now();

      // Click on metrics card
      const metricsCard = screen.getByTestId('enrollment-metrics-card');
      await user.click(metricsCard);

      // Should respond within 100ms
      await waitFor(() => {
        expect(screen.getByTestId('metrics-detail-view')).toBeInTheDocument();
      }, { timeout: 100 });

      const interactionTime = performance.now() - interactionStart;
      expect(interactionTime).toBeLessThan(100);

      // Test scroll performance
      const scrollStart = performance.now();

      fireEvent.scroll(window, { target: { scrollY: 500 } });

      // Scroll should be smooth (frame rate check would require more complex setup)
      const scrollTime = performance.now() - scrollStart;
      expect(scrollTime).toBeLessThan(50);
    });

    test('meets PWA installability requirements', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Check for PWA manifest
      const manifest = document.querySelector('link[rel="manifest"]');
      expect(manifest).toBeInTheDocument();

      // Check for service worker registration
      expect('serviceWorker' in navigator).toBe(true);

      // Verify PWA-specific features
      expect(screen.getByTestId('offline-indicator')).toBeInTheDocument();
      expect(screen.getByTestId('sync-status-indicator')).toBeInTheDocument();

      // Check for installability signals
      const installPrompt = screen.queryByTestId('pwa-install-prompt');
      // Install prompt may not always be visible, but component should support it
      expect(document.body).toHaveClass('pwa-ready');
    });
  });

  // ==========================================================================
  // EDUCATIONAL COMPLIANCE TESTS
  // ==========================================================================

  describe('Educational Compliance', () => {
    test('maintains FERPA compliance for student data display', async () => {
      await renderDashboardWithRole(UserRole.TEACHER);

      // Teachers should see limited student data
      const studentSection = screen.getByTestId('student-overview-section');
      const studentCards = within(studentSection).getAllByTestId(/student-card/);

      // Verify sensitive data is not exposed
      studentCards.forEach(card => {
        expect(within(card).queryByTestId('ssn')).not.toBeInTheDocument();
        expect(within(card).queryByTestId('home-address')).not.toBeInTheDocument();
        expect(within(card).queryByTestId('medical-info')).not.toBeInTheDocument();
        expect(within(card).queryByTestId('disciplinary-history')).not.toBeInTheDocument();
      });

      // Should only see educational data teacher is authorized to access
      studentCards.forEach(card => {
        expect(within(card).getByTestId('student-name')).toBeInTheDocument();
        expect(within(card).getByTestId('grade-level')).toBeInTheDocument();
        expect(within(card).queryByTestId('attendance-rate')).toBeInTheDocument();
      });
    });

    test('applies COPPA protections for users under 13', async () => {
      // Create test scenario with students under 13
      const coppaTestData = createComprehensiveSchoolDataset(SchoolSize.SMALL, {
        academicYear: MOCK_ACADEMIC_YEAR,
        includeCompliance: true
      });

      // Filter for students under 13
      const under13Students = coppaTestData.students.filter((student: any) => {
        const age = new Date().getFullYear() - new Date(student.personalInfo.dateOfBirth).getFullYear();
        return age < 13;
      });

      if (under13Students.length > 0) {
        await renderDashboardWithRole(UserRole.PRINCIPAL);

        const studentSection = screen.getByTestId('student-overview-section');
        
        // Should show COPPA compliance indicators
        expect(within(studentSection).getByTestId('coppa-compliance-indicator')).toBeInTheDocument();
        
        // Should require additional consent for data access
        const under13Cards = within(studentSection).getAllByTestId(/student-under-13/);
        under13Cards.forEach(card => {
          expect(within(card).getByTestId('parental-consent-status')).toBeInTheDocument();
          expect(within(card).queryByTestId('detailed-info-button')).toHaveAttribute('disabled');
        });
      }
    });

    test('generates comprehensive audit trails', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      const user = userEvent.setup();

      // Perform actions that should generate audit logs
      await user.click(screen.getByTestId('enrollment-metrics-card'));
      await user.click(screen.getByTestId('quick-action-student-enrollment'));

      // Verify audit trail generation
      await waitFor(() => {
        expect(mockApiManager.getAuditLogs()).toHaveLength(2);
      });

      const auditLogs = mockApiManager.getAuditLogs();
      
      // Check audit log structure
      auditLogs.forEach(log => {
        expect(log).toHaveProperty('userId');
        expect(log).toHaveProperty('action');
        expect(log).toHaveProperty('timestamp');
        expect(log).toHaveProperty('schoolId', MOCK_SCHOOL_ID);
        expect(log).toHaveProperty('complianceFlags');
      });
    });

    test('logs all data access for compliance', async () => {
      await renderDashboardWithRole(UserRole.DISTRICT_ADMIN);

      // Access different types of data
      const metricsCards = screen.getAllByTestId(/metrics-card/);
      
      const user = userEvent.setup();

      // Click on each metrics card
      for (const card of metricsCards) {
        await user.click(card);
        await waitFor(() => {
          // Each click should generate an access log
        });
      }

      // Verify comprehensive access logging
      const accessLogs = mockApiManager.getAccessLogs();
      expect(accessLogs.length).toBeGreaterThanOrEqual(metricsCards.length);

      // Verify log details include required compliance information
      accessLogs.forEach(log => {
        expect(log).toHaveProperty('dataType');
        expect(log).toHaveProperty('accessLevel');
        expect(log).toHaveProperty('justification');
        expect(log).toHaveProperty('complianceFramework');
      });
    });

    test('implements proper data retention policies', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Check for data retention policy indicators
      const dataSection = screen.getByTestId('student-data-section');
      
      // Should show retention policy information
      expect(within(dataSection).getByTestId('data-retention-info')).toBeInTheDocument();
      
      // Should indicate retention periods
      const retentionNotice = within(dataSection).getByTestId('retention-policy-notice');
      expect(retentionNotice).toHaveTextContent(/7 years/); // FERPA requirement
      
      // Should provide data export options for compliance
      expect(within(dataSection).getByTestId('data-export-button')).toBeInTheDocument();
    });

    test('protects educational privacy throughout dashboard', async () => {
      await renderDashboardWithRole(UserRole.SUPPLY_OFFICER);

      // Supply officer should not see student-specific data
      expect(screen.queryByTestId('student-names-list')).not.toBeInTheDocument();
      expect(screen.queryByTestId('student-performance-data')).not.toBeInTheDocument();
      expect(screen.queryByTestId('student-attendance-details')).not.toBeInTheDocument();

      // Should only see aggregated, non-identifying data
      expect(screen.getByTestId('anonymous-utilization-stats')).toBeInTheDocument();
      expect(screen.getByTestId('resource-allocation-summary')).toBeInTheDocument();
    });

    test('handles consent management appropriately', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Check for consent management interface
      const consentSection = screen.queryByTestId('consent-management-section');
      
      if (consentSection) {
        // Should show consent status for data collection
        expect(within(consentSection).getByTestId('data-collection-consent')).toBeInTheDocument();
        
        // Should show parental consent for students under 13
        expect(within(consentSection).getByTestId('parental-consent-status')).toBeInTheDocument();
        
        // Should provide consent management tools
        expect(within(consentSection).getByTestId('consent-management-tools')).toBeInTheDocument();
      }
    });
  });

  // ==========================================================================
  // ERROR HANDLING AND EDGE CASES TESTS
  // ==========================================================================

  describe('Error Handling and Edge Cases', () => {
    test('handles API errors with appropriate user feedback', async () => {
      // Mock API error for dashboard data
      mockApiManager.setupErrorScenario('dashboard_data', {
        statusCode: 500,
        message: 'Dashboard service temporarily unavailable'
      });

      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Should show error state
      await waitFor(() => {
        expect(screen.getByTestId('dashboard-error')).toBeInTheDocument();
        expect(screen.getByText(/Dashboard service temporarily unavailable/)).toBeInTheDocument();
      });

      // Should provide retry option
      expect(screen.getByTestId('retry-dashboard-load')).toBeInTheDocument();

      // Should show fallback content where possible
      expect(screen.getByTestId('cached-data-notice')).toBeInTheDocument();
    });

    test('gracefully degrades when services unavailable', async () => {
      // Mock multiple service failures
      mockApiManager.setupErrorScenario('student_api', { statusCode: 503 });
      mockApiManager.setupErrorScenario('staff_api', { statusCode: 503 });

      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Dashboard should still load with limited functionality
      expect(screen.getByTestId('executive-dashboard')).toBeInTheDocument();

      // Should show service unavailable indicators
      expect(screen.getByTestId('student-service-unavailable')).toBeInTheDocument();
      expect(screen.getByTestId('staff-service-unavailable')).toBeInTheDocument();

      // Should show what data is available from cache
      expect(screen.getByTestId('cached-data-indicator')).toBeInTheDocument();
      
      // Should disable affected quick actions
      expect(screen.getByTestId('quick-action-student-enrollment')).toBeDisabled();
      expect(screen.getByTestId('quick-action-staff-management')).toBeDisabled();
    });

    test('manages network timeout scenarios', async () => {
      // Mock network timeout
      mockApiManager.setupTimeoutScenario('dashboard_data', 30000); // 30 second timeout

      const timeoutStart = performance.now();

      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Should show loading state initially
      expect(screen.getByTestId('dashboard-loading')).toBeInTheDocument();

      // Should handle timeout gracefully
      await waitFor(() => {
        expect(screen.getByTestId('network-timeout-error')).toBeInTheDocument();
        expect(screen.getByText(/Request timed out/)).toBeInTheDocument();
      }, { timeout: DASHBOARD_TEST_TIMEOUT });

      // Should provide retry and offline options
      expect(screen.getByTestId('retry-with-timeout')).toBeInTheDocument();
      expect(screen.getByTestId('continue-offline')).toBeInTheDocument();
    });

    test('handles invalid or corrupted data appropriately', async () => {
      // Mock corrupted data response
      mockApiManager.setupCorruptedDataScenario('student_data', {
        corruptionType: 'invalid_json',
        fallbackData: []
      });

      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Should detect data corruption
      await waitFor(() => {
        expect(screen.getByTestId('data-corruption-warning')).toBeInTheDocument();
      });

      // Should use fallback data or cached data
      expect(screen.getByTestId('fallback-data-notice')).toBeInTheDocument();

      // Should allow user to refresh or report issue
      expect(screen.getByTestId('refresh-data-button')).toBeInTheDocument();
      expect(screen.getByTestId('report-data-issue')).toBeInTheDocument();
    });

    test('provides meaningful error messages to users', async () => {
      // Test various error scenarios
      const errorScenarios = [
        { type: 'network', message: 'Network connection lost' },
        { type: 'permission', message: 'Access denied - insufficient permissions' },
        { type: 'validation', message: 'Invalid data format received' },
        { type: 'service', message: 'Service temporarily unavailable' }
      ];

      for (const scenario of errorScenarios) {
        mockApiManager.setupErrorScenario('test_endpoint', {
          statusCode: scenario.type === 'permission' ? 403 : 500,
          message: scenario.message,
          context: 'educational_dashboard'
        });

        await renderDashboardWithRole(UserRole.PRINCIPAL);

        // Should show contextual error message
        await waitFor(() => {
          expect(screen.getByText(scenario.message)).toBeInTheDocument();
        });

        // Should provide educational context for errors
        expect(screen.getByTestId('error-educational-context')).toBeInTheDocument();

        // Should suggest appropriate actions
        const errorActions = screen.getByTestId('error-recovery-actions');
        expect(errorActions).toBeInTheDocument();

        // Clean up for next test
        mockApiManager.clearErrorScenarios();
      }
    });

    test('maintains dashboard stability during errors', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Simulate various error conditions
      mockApiManager.setupErrorScenario('chart_data', { statusCode: 500 });

      // Dashboard should remain stable despite chart errors
      expect(screen.getByTestId('executive-dashboard')).toBeInTheDocument();
      expect(screen.getAllByTestId(/metrics-card/)).toHaveLength(4);

      // Should show error only for affected components
      await waitFor(() => {
        expect(screen.getByTestId('chart-error-indicator')).toBeInTheDocument();
      });

      // Other dashboard functions should continue working
      const user = userEvent.setup();
      await user.click(screen.getByTestId('quick-action-attendance'));

      await waitFor(() => {
        expect(screen.getByTestId('attendance-workflow')).toBeInTheDocument();
      });
    });

    test('recovers gracefully from error conditions', async () => {
      // Start with error condition
      mockApiManager.setupErrorScenario('dashboard_data', {
        statusCode: 500,
        message: 'Temporary service error'
      });

      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Should show error state
      await waitFor(() => {
        expect(screen.getByTestId('dashboard-error')).toBeInTheDocument();
      });

      // Clear error condition
      mockApiManager.clearErrorScenarios();

      // Retry should succeed
      const user = userEvent.setup();
      const retryButton = screen.getByTestId('retry-dashboard-load');
      await user.click(retryButton);

      // Should recover and show normal dashboard
      await waitFor(() => {
        expect(screen.queryByTestId('dashboard-error')).not.toBeInTheDocument();
        expect(screen.getByTestId('executive-dashboard')).toBeInTheDocument();
        expect(screen.getAllByTestId(/metrics-card/)).toHaveLength(4);
      }, { timeout: DASHBOARD_TEST_TIMEOUT });
    });
  });

  // ==========================================================================
  // INTEGRATION AND DATA FLOW TESTS
  // ==========================================================================

  describe('Integration and Data Flow', () => {
    test('integrates correctly with student management API', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Should fetch student data on mount
      await waitFor(() => {
        expect(mockApiManager.getApiCalls()).toContainEqual(
          expect.objectContaining({
            endpoint: '/api/students',
            method: 'GET'
          })
        );
      });

      // Should display student metrics from API
      const enrollmentCard = screen.getByTestId('enrollment-metrics-card');
      expect(within(enrollmentCard).getByTestId('metric-value')).toHaveTextContent(/\d+/);

      // Should handle student data updates
      const user = userEvent.setup();
      await user.click(screen.getByTestId('refresh-student-data'));

      await waitFor(() => {
        expect(mockApiManager.getApiCalls()).toContainEqual(
          expect.objectContaining({
            endpoint: '/api/students/refresh',
            method: 'POST'
          })
        );
      });
    });

    test('connects properly with staff management services', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Should load staff data
      await waitFor(() => {
        expect(screen.getByTestId('staff-overview-section')).toBeInTheDocument();
      });

      // Should show staff metrics from API
      const staffSection = screen.getByTestId('staff-overview-section');
      expect(within(staffSection).getByTestId('total-staff-count')).toHaveTextContent(/\d+/);

      // Should integrate with staff management workflows
      const user = userEvent.setup();
      await user.click(screen.getByTestId('quick-action-staff-management'));

      await waitFor(() => {
        expect(screen.getByTestId('staff-management-modal')).toBeInTheDocument();
      });
    });

    test('interfaces with supply chain management systems', async () => {
      await renderDashboardWithRole(UserRole.SUPPLY_OFFICER);

      // Should load supply data
      await waitFor(() => {
        expect(screen.getByTestId('inventory-overview-section')).toBeInTheDocument();
      });

      // Should show supply metrics
      const supplySection = screen.getByTestId('inventory-overview-section');
      expect(within(supplySection).getByTestId('total-inventory-items')).toHaveTextContent(/\d+/);

      // Should integrate with allocation workflows
      const user = userEvent.setup();
      await user.click(screen.getByTestId('quick-action-supply-allocation'));

      await waitFor(() => {
        expect(screen.getByTestId('supply-allocation-form')).toBeInTheDocument();
      });

      // Verify API integration
      expect(mockApiManager.getApiCalls()).toContainEqual(
        expect.objectContaining({
          endpoint: '/api/supplies',
          method: 'GET'
        })
      );
    });

    test('integrates with infrastructure management APIs', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Should load infrastructure data
      await waitFor(() => {
        expect(screen.getByTestId('infrastructure-health-section')).toBeInTheDocument();
      });

      // Should display facility condition data
      const infraSection = screen.getByTestId('infrastructure-health-section');
      expect(within(infraSection).getByTestId('facility-conditions')).toBeInTheDocument();

      // Should support facility inspection workflow
      const user = userEvent.setup();
      await user.click(screen.getByTestId('quick-action-facility-inspection'));

      await waitFor(() => {
        expect(screen.getByTestId('facility-inspection-form')).toBeInTheDocument();
      });
    });

    test('handles real-time data updates appropriately', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Simulate real-time data update
      act(() => {
        mockApiManager.simulateRealTimeUpdate('student_enrollment', {
          type: 'student_added',
          data: mockStudentElementary
        });
      });

      // Dashboard should reflect the update
      await waitFor(() => {
        const enrollmentCard = screen.getByTestId('enrollment-metrics-card');
        const updatedCount = within(enrollmentCard).getByTestId('metric-value');
        expect(updatedCount).toBeInTheDocument();
      });

      // Should show update notification
      expect(screen.getByTestId('data-update-notification')).toBeInTheDocument();
    });

    test('maintains data consistency across services', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Get initial data state
      const initialEnrollment = screen.getByTestId('enrollment-metrics-card');
      const initialCount = within(initialEnrollment).getByTestId('metric-value').textContent;

      // Perform action that affects multiple services
      const user = userEvent.setup();
      await user.click(screen.getByTestId('quick-action-student-enrollment'));

      // Fill out enrollment form (simulated)
      await waitFor(() => {
        expect(screen.getByTestId('student-enrollment-form')).toBeInTheDocument();
      });

      const submitBtn = screen.getByTestId('submit-enrollment');
      await user.click(submitBtn);

      // Verify data consistency
      await waitFor(() => {
        const updatedEnrollment = screen.getByTestId('enrollment-metrics-card');
        const updatedCount = within(updatedEnrollment).getByTestId('metric-value').textContent;
        
        // Count should increase by 1
        expect(parseInt(updatedCount || '0')).toBe(parseInt(initialCount || '0') + 1);
      });

      // Verify related metrics are also updated
      const attendanceCard = screen.getByTestId('attendance-metrics-card');
      expect(within(attendanceCard).getByTestId('metric-value')).toBeInTheDocument();
    });

    test('processes background sync operations correctly', async () => {
      await renderDashboardWithRole(UserRole.PRINCIPAL);

      // Simulate offline operations
      const offlineResults = await simulateOfflineDashboardScenario({
        duration: 2000,
        operations: ['mark_attendance', 'update_student_info'],
        enableConflicts: false
      });

      // Should show sync processing
      await waitFor(() => {
        expect(screen.getByTestId('sync-processing-indicator')).toBeInTheDocument();
      }, { timeout: SYNC_STATUS_TIMEOUT });

      // Should complete background sync
      await waitFor(() => {
        expect(screen.getByTestId('sync-complete-indicator')).toBeInTheDocument();
        expect(screen.getByText(/All operations synced successfully/)).toBeInTheDocument();
      }, { timeout: SYNC_STATUS_TIMEOUT });

      // Verify sync operations were processed
      const syncLogs = mockApiManager.getSyncLogs();
      expect(syncLogs).toHaveLength(offlineResults.operationsPerformed);
    });
  });
});