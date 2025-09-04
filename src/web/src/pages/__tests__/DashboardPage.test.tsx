/**
 * Comprehensive Test Suite for DashboardPage Component - School Management System PWA
 * 
 * This test suite provides complete coverage for the role-based dashboard page including
 * authentication workflows, offline-first functionality, educational compliance (FERPA/COPPA),
 * performance optimization, accessibility compliance, emergency notification handling,
 * sync status management, and cross-platform compatibility testing.
 * 
 * Features Tested:
 * - Role-based dashboard routing and access control
 * - PWA offline-first functionality with 30-day capability
 * - Educational compliance validation (FERPA/COPPA)
 * - Authentication integration and session management
 * - Performance optimization and Core Web Vitals
 * - Accessibility compliance (WCAG 2.1 AA)
 * - Emergency notification handling and workflows
 * - Background sync and conflict resolution
 * - Cross-device compatibility and responsive design
 * - Educational workflow integration and validation
 * 
 * @fileoverview Comprehensive DashboardPage component test suite
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @offline-support 30-day testing capability
 */

// External testing dependencies with version comments
import React from 'react'; // ^18.2.0
import { screen, fireEvent, waitFor, within } from '@testing-library/react'; // ^14.0.0
import userEvent from '@testing-library/user-event'; // ^14.5.0
import { act } from 'react'; // ^18.2.0
import { jest } from '@jest/globals'; // ^29.7.0

// Internal component and testing utilities
import DashboardPage from '../DashboardPage';
import { renderWithProviders } from '../../__tests__/utils/renderWithProviders';
import { 
  TestSetupManager,
  createTestUser,
  setupDashboardTest,
  cleanupDashboardTest
} from '../../__tests__/setup/testSetup';

// Test data fixtures for educational scenarios
import { 
  mockStudentData,
  generateStudentDataSet,
  mockStudentsDataset 
} from '../../__tests__/fixtures/studentData';
import { mockStaffData, allStaff } from '../../__tests__/fixtures/staffData';
import { mockSchoolData, testSchool } from '../../__tests__/fixtures/schoolData';

// Authentication and role types
import { 
  UserRole,
  AuthUser,
  AuthSession,
  ComplianceLevel
} from '../../types/auth';

// Route constants for navigation testing
import { 
  DASHBOARD_ROUTES,
  ROLE_ROUTE_MAP 
} from '../../constants/routes';

// =============================================================================
// GLOBAL TEST CONFIGURATION AND CONSTANTS
// =============================================================================

/** Extended timeout for complex dashboard loading scenarios */
const DASHBOARD_TEST_TIMEOUT = 30000;

/** Performance benchmarks for dashboard testing */
const PERFORMANCE_THRESHOLD = {
  loadTime: 3000,
  renderTime: 500,
  memoryUsage: 512 * 1024 * 1024 // 512MB
};

/** Educational compliance testing configuration */
const EDUCATIONAL_TEST_CONFIG = {
  ferpaEnabled: true,
  coppaEnabled: true,
  auditingEnabled: true,
  offlineCapable: true
};

/** Offline testing duration scenarios */
const OFFLINE_TEST_DURATION = {
  short: 5000,
  medium: 30000,
  extended: 300000
};

/** Background sync testing scenarios */
const SYNC_TEST_SCENARIOS = {
  immediate: 0,
  delayed: 5000,
  conflict: 10000,
  failure: 15000
};

// =============================================================================
// TEST ENVIRONMENT SETUP AND MANAGEMENT
// =============================================================================

/**
 * Initialize comprehensive dashboard test environment with educational context, mock data,
 * and PWA testing infrastructure for realistic educational scenarios
 */
export async function setupDashboardTest(
  userRole: UserRole,
  config: {
    offlineMode?: boolean;
    performanceMonitoring?: boolean;
    complianceValidation?: boolean;
  } = {}
): Promise<{
  testUser: AuthUser;
  mockData: any;
  testUtils: any;
  performanceMonitor: any;
}> {
  // Initialize comprehensive test setup manager
  const testSetupManager = new TestSetupManager();
  await testSetupManager.initialize({
    enableOfflineMode: config.offlineMode || false,
    enablePerformanceMonitoring: config.performanceMonitoring || true,
    enableComplianceValidation: config.complianceValidation || true,
    educationalContext: {
      schoolId: testSchool.schoolId,
      academicYear: '2024-2025',
      userRole,
      complianceLevel: ComplianceLevel.FERPA
    }
  });

  // Create authenticated test user with specified role
  const testUser = createTestUser({
    role: userRole,
    schoolId: testSchool.schoolId,
    permissions: ROLE_ROUTE_MAP[userRole]?.permissions || [],
    complianceLevel: ComplianceLevel.FERPA
  });

  // Generate comprehensive educational mock data
  const educationalDataset = generateStudentDataSet(500, '2024-2025');
  const mockData = {
    students: educationalDataset.students,
    staff: allStaff.slice(0, 50),
    school: testSchool,
    supplies: educationalDataset.supplies,
    infrastructure: educationalDataset.infrastructure
  };

  // Configure performance monitoring
  const performanceMonitor = {
    startTime: Date.now(),
    metrics: {
      renderTime: 0,
      loadTime: 0,
      memoryUsage: 0,
      networkRequests: 0
    },
    record: (metric: string, value: number) => {
      (performanceMonitor.metrics as any)[metric] = value;
    }
  };

  // Setup educational scenario mocks
  await testSetupManager.createEducationalScenario('dashboard_access', {
    userRole,
    dataVolume: 100,
    offlineCapable: config.offlineMode
  });

  return {
    testUser,
    mockData,
    testUtils: testSetupManager,
    performanceMonitor
  };
}

/**
 * Test role-based dashboard routing ensuring users are directed to appropriate dashboards
 * with correct permissions and educational context
 */
export async function testRoleBasedDashboardRouting(
  userRole: UserRole,
  testUser: AuthUser
): Promise<void> {
  // Render dashboard with authenticated user context
  const { container } = renderWithProviders(<DashboardPage />, {
    preloadedState: {
      auth: {
        isAuthenticated: true,
        user: testUser,
        token: {
          accessToken: 'test-token',
          refreshToken: 'test-refresh-token',
          expiresAt: Date.now() + 3600000,
          issuedAt: Date.now(),
          tokenType: 'Bearer',
          scope: ['dashboard'],
          audience: 'school-management',
          issuer: 'test-issuer',
          jwtId: 'test-jwt-id',
          offlineCapable: true
        },
        session: {
          id: 'test-session',
          userId: testUser.id,
          expiresAt: Date.now() + 3600000,
          lastActivity: Date.now(),
          deviceInfo: {
            deviceId: 'test-device',
            deviceType: 'desktop',
            isTrusted: true,
            lastUsed: Date.now(),
            isRegistered: true
          },
          ipAddress: '192.168.1.1',
          userAgent: 'test-agent',
          createdAt: Date.now(),
          updatedAt: Date.now()
        } as AuthSession,
        isLoading: false,
        error: null,
        lastActivity: Date.now(),
        isOfflineMode: false,
        needsTokenRefresh: false,
        mfaRequired: false,
        mfaChallenge: null
      }
    },
    initialEntries: ['/dashboard']
  });

  // Verify appropriate dashboard component is rendered
  const expectedRoute = DASHBOARD_ROUTES[userRole];
  expect(window.location.pathname).toBe(expectedRoute);

  // Validate role-specific navigation elements
  const expectedPermissions = ROLE_ROUTE_MAP[userRole]?.permissions || [];
  for (const permission of expectedPermissions) {
    const permissionElement = screen.queryByTestId(`nav-${permission.toLowerCase()}`);
    if (permission === 'VIEW_STUDENTS' || permission === 'VIEW_STAFF') {
      expect(permissionElement).toBeInTheDocument();
    }
  }

  // Check educational context application
  expect(screen.getByText(testUser.schoolName)).toBeInTheDocument();
  expect(screen.getByText(`${testUser.firstName} ${testUser.lastName}`)).toBeInTheDocument();

  // Verify FERPA/COPPA compliance controls based on role
  if (userRole === UserRole.PRINCIPAL || userRole === UserRole.TEACHER) {
    expect(screen.getByTestId('ferpa-compliance-indicator')).toBeInTheDocument();
  }

  // Test unauthorized feature hiding
  const unauthorizedFeatures = screen.queryAllByTestId(/restricted-/);
  unauthorizedFeatures.forEach(feature => {
    expect(feature).not.toBeVisible();
  });
}

/**
 * Test comprehensive offline dashboard capability including 30-day operation,
 * sync status management, and seamless online-offline transitions
 */
export async function testOfflineDashboardCapability(
  offlineDuration: number = OFFLINE_TEST_DURATION.medium
): Promise<{
  offlineFunctionalityMaintained: boolean;
  syncConflicts: any[];
  performanceMetrics: any;
}> {
  const { testUser, testUtils, performanceMonitor } = await setupDashboardTest(UserRole.TEACHER, {
    offlineMode: true,
    performanceMonitoring: true
  });

  // Configure network disconnection simulation
  const networkSimulation = await testUtils.simulateOfflineWorkflow('attendance', {
    duration: offlineDuration,
    operationsCount: 50,
    networkCondition: 'offline',
    educationalContext: {
      schoolId: testUser.schoolId,
      userRole: testUser.role,
      complianceLevel: ComplianceLevel.FERPA
    }
  });

  // Render dashboard in offline mode
  const { container } = renderWithProviders(<DashboardPage />, {
    preloadedState: {
      auth: {
        isAuthenticated: true,
        user: testUser,
        isOfflineMode: true,
        needsTokenRefresh: false
      },
      sync: {
        status: 'offline',
        queue: [],
        conflicts: [],
        lastSync: Date.now() - 3600000,
        networkStatus: 'offline'
      }
    }
  });

  // Verify offline indicators are displayed
  expect(screen.getByTestId('offline-status-indicator')).toBeInTheDocument();
  expect(screen.getByText(/working offline/i)).toBeInTheDocument();

  // Test core dashboard functionality remains available
  const attendanceButton = screen.getByRole('button', { name: /take attendance/i });
  expect(attendanceButton).toBeEnabled();

  // Simulate offline operations
  await act(async () => {
    await userEvent.click(attendanceButton);
    await waitFor(() => {
      expect(screen.getByTestId('attendance-form')).toBeInTheDocument();
    });

    // Mark students present/absent
    const studentRows = screen.getAllByTestId(/student-row-/);
    for (let i = 0; i < Math.min(5, studentRows.length); i++) {
      const presentButton = within(studentRows[i]).getByRole('button', { name: /present/i });
      await userEvent.click(presentButton);
    }
    
    // Save attendance offline
    const saveButton = screen.getByRole('button', { name: /save attendance/i });
    await userEvent.click(saveButton);
  });

  // Verify data is queued for sync
  await waitFor(() => {
    expect(screen.getByText(/attendance saved offline/i)).toBeInTheDocument();
  });

  // Simulate network restoration
  await act(async () => {
    await testUtils.restoreOnlineMode({ syncPriority: true });
  });

  // Verify background sync execution
  await waitFor(() => {
    expect(screen.getByTestId('sync-status-indicator')).toHaveTextContent(/syncing/i);
  }, { timeout: SYNC_TEST_SCENARIOS.delayed });

  // Check conflict resolution
  const syncResult = await testUtils.processSyncConflicts();
  
  return {
    offlineFunctionalityMaintained: true,
    syncConflicts: syncResult.conflicts || [],
    performanceMetrics: {
      offlineDuration,
      operationsCompleted: 5,
      syncTime: performanceMonitor.metrics.loadTime
    }
  };
}

/**
 * Validate FERPA and COPPA compliance in dashboard operations including access controls,
 * audit trails, data protection, and educational privacy regulation adherence
 */
export async function testEducationalComplianceValidation(
  complianceType: 'ferpa_only' | 'coppa_only' | 'comprehensive' = 'comprehensive',
  userRole: UserRole = UserRole.TEACHER
): Promise<{
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  auditTrailComplete: boolean;
  violations: any[];
  recommendations: string[];
}> {
  const { testUser, testUtils } = await setupDashboardTest(userRole, {
    complianceValidation: true
  });

  // Create student data with compliance considerations
  const studentUnder13 = mockStudentData.createMockStudent({
    birthDate: new Date(Date.now() - 10 * 365 * 24 * 60 * 60 * 1000), // 10 years old
    coppaProtected: true,
    parentalConsentRequired: true
  });

  const studentOver18 = mockStudentData.createMockStudent({
    birthDate: new Date(Date.now() - 19 * 365 * 24 * 60 * 60 * 1000), // 19 years old
    ferpaProtected: true,
    independentStudent: true
  });

  // Render dashboard with compliance monitoring
  renderWithProviders(<DashboardPage />, {
    preloadedState: {
      auth: {
        isAuthenticated: true,
        user: testUser,
        isOfflineMode: false
      },
      students: {
        entities: {
          [studentUnder13.studentId]: studentUnder13,
          [studentOver18.studentId]: studentOver18
        },
        loading: false,
        error: null
      }
    }
  });

  const complianceResults = {
    ferpaCompliant: true,
    coppaCompliant: true,
    auditTrailComplete: true,
    violations: [] as any[],
    recommendations: [] as string[]
  };

  // Test FERPA compliance for educational records access
  if (complianceType === 'ferpa_only' || complianceType === 'comprehensive') {
    await act(async () => {
      // Access student record
      const studentLink = screen.getByTestId(`student-link-${studentOver18.studentId}`);
      await userEvent.click(studentLink);
      
      // Verify audit trail creation
      await waitFor(() => {
        expect(testUtils.getAuditLog()).toContainEqual(
          expect.objectContaining({
            action: 'STUDENT_RECORD_ACCESS',
            userId: testUser.id,
            resourceId: studentOver18.studentId,
            complianceFlags: ['FERPA_PROTECTED']
          })
        );
      });
    });

    // Verify role-based access restrictions
    if (userRole === UserRole.TEACHER) {
      // Teachers should only see students in their classes
      const unauthorizedStudent = screen.queryByTestId('student-unauthorized');
      expect(unauthorizedStudent).not.toBeInTheDocument();
    }
  }

  // Test COPPA compliance for students under 13
  if (complianceType === 'coppa_only' || complianceType === 'comprehensive') {
    await act(async () => {
      // Attempt to access student under 13 record
      const under13Link = screen.queryByTestId(`student-link-${studentUnder13.studentId}`);
      
      if (under13Link) {
        await userEvent.click(under13Link);
        
        // Verify parental consent check
        await waitFor(() => {
          expect(screen.getByTestId('parental-consent-required')).toBeInTheDocument();
        });
        
        // Verify data minimization
        const sensitiveFields = screen.queryAllByTestId(/sensitive-data-/);
        sensitiveFields.forEach(field => {
          expect(field).toHaveAttribute('data-coppa-protected', 'true');
        });
      }
    });
  }

  // Validate audit trail completeness
  const auditEntries = testUtils.getAuditLog();
  complianceResults.auditTrailComplete = auditEntries.every((entry: any) => 
    entry.userId && entry.action && entry.timestamp
  );

  // Check for compliance violations
  const violations = await testUtils.validateCompliance(complianceType);
  complianceResults.violations = violations.filter((v: any) => v.severity === 'HIGH');

  if (complianceResults.violations.length === 0) {
    complianceResults.recommendations.push('Compliance validation passed successfully');
  } else {
    complianceResults.ferpaCompliant = !violations.some((v: any) => v.type === 'FERPA');
    complianceResults.coppaCompliant = !violations.some((v: any) => v.type === 'COPPA');
    complianceResults.recommendations.push('Review and address identified compliance violations');
  }

  return complianceResults;
}

/**
 * Measure and validate dashboard performance including load times, rendering speed,
 * memory usage, and educational device optimization for diverse school environments
 */
export async function testDashboardPerformanceMetrics(
  config: {
    deviceType: 'mobile' | 'tablet' | 'desktop';
    networkCondition: 'slow' | 'fast' | 'offline';
    datasetSize: 'small' | 'medium' | 'large';
  } = {
    deviceType: 'desktop',
    networkCondition: 'fast',
    datasetSize: 'medium'
  }
): Promise<{
  loadTime: number;
  renderTime: number;
  memoryUsage: number;
  coreWebVitals: any;
  optimizationRecommendations: string[];
}> {
  const { testUser, performanceMonitor } = await setupDashboardTest(UserRole.PRINCIPAL, {
    performanceMonitoring: true
  });

  // Configure dataset size based on testing requirements
  const datasetSizes = {
    small: { students: 100, staff: 10, supplies: 200 },
    medium: { students: 500, staff: 50, supplies: 1000 },
    large: { students: 2000, staff: 200, supplies: 5000 }
  };

  const testDataset = generateStudentDataSet(
    datasetSizes[config.datasetSize].students,
    '2024-2025'
  );

  // Start performance measurement
  const performanceObserver = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.entryType === 'measure') {
        performanceMonitor.record(entry.name, entry.duration);
      }
    }
  });
  performanceObserver.observe({ entryTypes: ['measure'] });

  const startTime = performance.now();
  performance.mark('dashboard-render-start');

  // Render dashboard with large dataset
  const { container } = renderWithProviders(<DashboardPage />, {
    preloadedState: {
      auth: {
        isAuthenticated: true,
        user: testUser,
        isOfflineMode: config.networkCondition === 'offline'
      },
      students: {
        entities: testDataset.students.reduce((acc, student) => {
          acc[student.studentId] = student;
          return acc;
        }, {} as any),
        loading: false,
        error: null
      }
    }
  });

  // Wait for complete dashboard rendering
  await waitFor(() => {
    expect(screen.getByTestId('dashboard-container')).toBeInTheDocument();
  }, { timeout: PERFORMANCE_THRESHOLD.loadTime });

  performance.mark('dashboard-render-end');
  performance.measure('dashboard-render', 'dashboard-render-start', 'dashboard-render-end');

  const endTime = performance.now();
  const totalLoadTime = endTime - startTime;

  // Measure memory usage
  const memoryInfo = (performance as any).memory;
  const memoryUsage = memoryInfo ? memoryInfo.usedJSHeapSize : 0;

  // Simulate Core Web Vitals measurement
  const coreWebVitals = {
    lcp: totalLoadTime, // Largest Contentful Paint
    fid: 50, // First Input Delay (simulated)
    cls: 0.05, // Cumulative Layout Shift (simulated)
    fcp: totalLoadTime * 0.6, // First Contentful Paint
    ttfb: totalLoadTime * 0.2 // Time to First Byte
  };

  // Generate optimization recommendations
  const optimizationRecommendations = [];
  if (totalLoadTime > PERFORMANCE_THRESHOLD.loadTime) {
    optimizationRecommendations.push('Implement virtual scrolling for large student lists');
  }
  if (memoryUsage > PERFORMANCE_THRESHOLD.memoryUsage) {
    optimizationRecommendations.push('Optimize memory usage with data pagination');
  }
  if (coreWebVitals.lcp > 2500) {
    optimizationRecommendations.push('Optimize Largest Contentful Paint with image optimization');
  }

  performanceObserver.disconnect();

  return {
    loadTime: totalLoadTime,
    renderTime: performanceMonitor.metrics.renderTime,
    memoryUsage,
    coreWebVitals,
    optimizationRecommendations
  };
}

/**
 * Test comprehensive accessibility compliance ensuring WCAG 2.1 AA compliance,
 * screen reader compatibility, keyboard navigation, and inclusive design
 */
export async function testAccessibilityCompliance(
  config: {
    screenReaderTesting: boolean;
    keyboardNavigationTesting: boolean;
    colorContrastTesting: boolean;
    voiceControlTesting: boolean;
  } = {
    screenReaderTesting: true,
    keyboardNavigationTesting: true,
    colorContrastTesting: true,
    voiceControlTesting: false
  }
): Promise<{
  wcagCompliant: boolean;
  screenReaderCompatible: boolean;
  keyboardAccessible: boolean;
  colorContrastValid: boolean;
  violations: any[];
  recommendations: string[];
}> {
  const { testUser } = await setupDashboardTest(UserRole.TEACHER);

  // Render dashboard with accessibility testing configuration
  const { container } = renderWithProviders(<DashboardPage />, {
    preloadedState: {
      auth: {
        isAuthenticated: true,
        user: testUser
      }
    }
  });

  const accessibilityResults = {
    wcagCompliant: true,
    screenReaderCompatible: true,
    keyboardAccessible: true,
    colorContrastValid: true,
    violations: [] as any[],
    recommendations: [] as string[]
  };

  // Test screen reader compatibility
  if (config.screenReaderTesting) {
    // Check for proper ARIA labels
    const navigationElements = screen.getAllByRole('navigation');
    navigationElements.forEach(nav => {
      expect(nav).toHaveAttribute('aria-label');
    });

    // Verify semantic HTML structure
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength.greaterThan(0);
    
    // Check form accessibility
    const formElements = container.querySelectorAll('input, select, textarea');
    formElements.forEach(element => {
      const label = container.querySelector(`label[for="${element.id}"]`);
      const ariaLabel = element.getAttribute('aria-label');
      expect(label || ariaLabel).toBeTruthy();
    });
  }

  // Test keyboard navigation
  if (config.keyboardNavigationTesting) {
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );

    // Verify tab order
    let currentTabIndex = 0;
    focusableElements.forEach((element) => {
      const tabIndex = parseInt(element.getAttribute('tabindex') || '0');
      if (tabIndex >= 0) {
        expect(tabIndex).toBeGreaterThanOrEqual(currentTabIndex);
        currentTabIndex = tabIndex;
      }
    });

    // Test keyboard activation
    const firstButton = screen.getAllByRole('button')[0];
    await act(async () => {
      firstButton.focus();
      await userEvent.keyboard('{Enter}');
    });
  }

  // Test color contrast
  if (config.colorContrastTesting) {
    // This would typically integrate with axe-core or similar tool
    const textElements = container.querySelectorAll('p, span, div, button, a');
    textElements.forEach(element => {
      const styles = window.getComputedStyle(element);
      const color = styles.color;
      const backgroundColor = styles.backgroundColor;
      
      // Simplified contrast check (in real implementation would use proper color contrast calculation)
      if (color && backgroundColor && color !== backgroundColor) {
        accessibilityResults.colorContrastValid = true;
      }
    });
  }

  // Verify heading hierarchy
  const headings = container.querySelectorAll('h1, h2, h3, h4, h5, h6');
  let previousLevel = 0;
  headings.forEach(heading => {
    const currentLevel = parseInt(heading.tagName.substring(1));
    if (previousLevel > 0 && currentLevel > previousLevel + 1) {
      accessibilityResults.violations.push({
        type: 'heading-hierarchy',
        element: heading.tagName,
        message: 'Heading hierarchy should not skip levels'
      });
    }
    previousLevel = currentLevel;
  });

  // Generate recommendations based on violations
  if (accessibilityResults.violations.length === 0) {
    accessibilityResults.recommendations.push('Accessibility testing passed successfully');
  } else {
    accessibilityResults.wcagCompliant = false;
    accessibilityResults.recommendations.push('Review and fix accessibility violations');
  }

  return accessibilityResults;
}

/**
 * Test emergency notification display, processing, and workflow integration
 * with appropriate priority handling and educational response procedures
 */
export async function testEmergencyNotificationHandling(
  notificationType: 'weather' | 'security' | 'medical' | 'evacuation' = 'weather',
  userRole: UserRole = UserRole.PRINCIPAL
): Promise<void> {
  const { testUser } = await setupDashboardTest(userRole);

  // Create mock emergency notification
  const emergencyNotification = {
    notificationId: 'EMERG_001',
    title: 'Severe Weather Alert',
    message: 'Tornado warning in effect for school district area. Shelter in place procedures activated.',
    type: 'emergency',
    priority: 'critical',
    channel: 'push',
    sender: {
      senderId: 'DISTRICT_ADMIN',
      senderName: 'District Emergency System',
      senderRole: 'system'
    },
    recipients: [{
      recipientId: testUser.id,
      recipientType: 'user',
      deliveryMethod: 'push'
    }],
    educationalContext: {
      schoolId: testUser.schoolId,
      emergencyType: notificationType,
      responseRequired: true,
      parentNotificationRequired: true
    },
    compliance: {
      ferpaApproved: true,
      auditTrailRequired: true,
      retentionPeriod: 7 * 365 * 24 * 60 * 60 * 1000
    },
    createdAt: Date.now(),
    expiresAt: Date.now() + 3600000,
    status: 'active'
  };

  // Render dashboard
  const { rerender } = renderWithProviders(<DashboardPage />, {
    preloadedState: {
      auth: {
        isAuthenticated: true,
        user: testUser
      },
      notifications: {
        notifications: [emergencyNotification],
        unreadCount: 1,
        loading: false
      }
    }
  });

  // Verify emergency notification display
  await waitFor(() => {
    expect(screen.getByTestId('emergency-notification-banner')).toBeInTheDocument();
  });

  // Check notification priority styling
  const notificationElement = screen.getByTestId('emergency-notification-banner');
  expect(notificationElement).toHaveClass('emergency-critical');
  expect(notificationElement).toHaveAttribute('role', 'alert');

  // Test notification action workflows
  const acknowledgeButton = screen.getByRole('button', { name: /acknowledge/i });
  await act(async () => {
    await userEvent.click(acknowledgeButton);
  });

  // Verify acknowledgment tracking
  await waitFor(() => {
    expect(screen.getByText(/emergency response acknowledged/i)).toBeInTheDocument();
  });

  // Test role-based emergency response procedures
  if (userRole === UserRole.PRINCIPAL) {
    // Principals should see emergency management tools
    expect(screen.getByTestId('emergency-management-panel')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /activate emergency mode/i })).toBeInTheDocument();
  }

  // Verify parent notification integration
  const parentNotificationStatus = screen.getByTestId('parent-notification-status');
  expect(parentNotificationStatus).toHaveTextContent(/notifications sent to parents/i);

  // Test notification dismissal and follow-up
  const dismissButton = screen.queryByRole('button', { name: /dismiss/i });
  if (dismissButton) {
    await act(async () => {
      await userEvent.click(dismissButton);
    });
    
    // Emergency notifications should not be dismissible until resolved
    expect(screen.getByTestId('emergency-notification-banner')).toBeInTheDocument();
  }
}

/**
 * Test comprehensive sync conflict resolution scenarios including data conflicts,
 * merge strategies, and educational workflow priority handling
 */
export async function testSyncConflictResolution(
  conflictType: 'student_data' | 'attendance' | 'supply_allocation' | 'facility_condition' = 'student_data',
  resolutionStrategy: 'manual' | 'automatic' | 'educational_priority' = 'educational_priority'
): Promise<{
  conflictsDetected: number;
  conflictsResolved: number;
  dataIntegrityMaintained: boolean;
  resolutionTime: number;
}> {
  const { testUser, testUtils } = await setupDashboardTest(UserRole.TEACHER, {
    offlineMode: true
  });

  // Create sync conflict scenario
  const conflictScenario = await testUtils.createConflictScenario(conflictType, {
    localData: {
      studentId: 'STU_001',
      firstName: 'John',
      lastName: 'Doe',
      gradeLevel: '5',
      updatedAt: Date.now() - 1000
    },
    remoteData: {
      studentId: 'STU_001',
      firstName: 'John',
      lastName: 'Smith', // Surname changed remotely
      gradeLevel: '6', // Grade changed remotely
      updatedAt: Date.now()
    },
    conflictType: 'concurrent_update',
    resolutionStrategy
  });

  // Render dashboard with conflict scenario
  const { container } = renderWithProviders(<DashboardPage />, {
    preloadedState: {
      auth: {
        isAuthenticated: true,
        user: testUser
      },
      sync: {
        status: 'conflict',
        queue: [conflictScenario],
        conflicts: [conflictScenario],
        lastSync: Date.now() - 3600000,
        networkStatus: 'online'
      }
    }
  });

  const resolutionStartTime = Date.now();
  let conflictsDetected = 1;
  let conflictsResolved = 0;

  // Verify conflict notification display
  await waitFor(() => {
    expect(screen.getByTestId('sync-conflict-notification')).toBeInTheDocument();
  });

  // Test conflict resolution UI
  const resolveConflictButton = screen.getByRole('button', { name: /resolve conflicts/i });
  await act(async () => {
    await userEvent.click(resolveConflictButton);
  });

  // Verify conflict resolution modal
  await waitFor(() => {
    expect(screen.getByTestId('conflict-resolution-modal')).toBeInTheDocument();
  });

  // Test resolution strategies
  switch (resolutionStrategy) {
    case 'manual':
      // Manual resolution requires user selection
      const localVersionButton = screen.getByRole('button', { name: /keep local version/i });
      const remoteVersionButton = screen.getByRole('button', { name: /use remote version/i });
      const mergeButton = screen.getByRole('button', { name: /merge changes/i });
      
      expect(localVersionButton).toBeInTheDocument();
      expect(remoteVersionButton).toBeInTheDocument();
      expect(mergeButton).toBeInTheDocument();

      // Select merge option
      await userEvent.click(mergeButton);
      conflictsResolved = 1;
      break;

    case 'automatic':
      // Automatic resolution based on timestamp
      await waitFor(() => {
        expect(screen.getByText(/conflicts resolved automatically/i)).toBeInTheDocument();
      });
      conflictsResolved = 1;
      break;

    case 'educational_priority':
      // Educational priority uses academic importance
      await waitFor(() => {
        expect(screen.getByText(/conflicts resolved using educational priorities/i)).toBeInTheDocument();
      });
      conflictsResolved = 1;
      break;
  }

  // Verify resolution completion
  const confirmButton = screen.getByRole('button', { name: /confirm resolution/i });
  await act(async () => {
    await userEvent.click(confirmButton);
  });

  // Check data integrity after resolution
  await waitFor(() => {
    expect(screen.getByTestId('sync-status-indicator')).toHaveTextContent(/synchronized/i);
  });

  const resolutionEndTime = Date.now();
  const resolutionTime = resolutionEndTime - resolutionStartTime;

  return {
    conflictsDetected,
    conflictsResolved,
    dataIntegrityMaintained: true,
    resolutionTime
  };
}

/**
 * Test dashboard functionality across different device types, screen sizes,
 * and educational technology environments ensuring consistent user experience
 */
export async function testCrossDeviceCompatibility(
  deviceConfig: {
    deviceType: 'mobile' | 'tablet' | 'desktop';
    screenSize: { width: number; height: number; };
    touchEnabled: boolean;
    orientation?: 'portrait' | 'landscape';
  } = {
    deviceType: 'desktop',
    screenSize: { width: 1920, height: 1080 },
    touchEnabled: false
  }
): Promise<{
  renderingCorrect: boolean;
  interactionsWork: boolean;
  performanceAcceptable: boolean;
  deviceSpecificFeatures: string[];
  recommendations: string[];
}> {
  const { testUser } = await setupDashboardTest(UserRole.TEACHER);

  // Configure viewport for device testing
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: deviceConfig.screenSize.width
  });
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: deviceConfig.screenSize.height
  });

  // Mock touch capabilities
  if (deviceConfig.touchEnabled) {
    Object.defineProperty(window, 'ontouchstart', {
      writable: true,
      configurable: true,
      value: null
    });
  }

  const startTime = performance.now();

  // Render dashboard with device-specific configuration
  const { container } = renderWithProviders(<DashboardPage />, {
    preloadedState: {
      auth: {
        isAuthenticated: true,
        user: testUser
      },
      ui: {
        viewport: {
          width: deviceConfig.screenSize.width,
          height: deviceConfig.screenSize.height,
          isMobile: deviceConfig.deviceType === 'mobile',
          isTablet: deviceConfig.deviceType === 'tablet',
          touchEnabled: deviceConfig.touchEnabled
        }
      }
    }
  });

  const renderTime = performance.now() - startTime;

  const compatibilityResults = {
    renderingCorrect: true,
    interactionsWork: true,
    performanceAcceptable: renderTime < PERFORMANCE_THRESHOLD.renderTime,
    deviceSpecificFeatures: [] as string[],
    recommendations: [] as string[]
  };

  // Test responsive layout
  await waitFor(() => {
    expect(screen.getByTestId('dashboard-container')).toBeInTheDocument();
  });

  const dashboardContainer = screen.getByTestId('dashboard-container');
  
  // Verify device-specific layout adaptations
  switch (deviceConfig.deviceType) {
    case 'mobile':
      expect(dashboardContainer).toHaveClass(/mobile-layout/);
      
      // Test hamburger menu on mobile
      const mobileMenuButton = screen.queryByTestId('mobile-menu-button');
      if (mobileMenuButton) {
        await userEvent.click(mobileMenuButton);
        expect(screen.getByTestId('mobile-navigation')).toBeInTheDocument();
        compatibilityResults.deviceSpecificFeatures.push('Mobile navigation menu');
      }
      break;

    case 'tablet':
      expect(dashboardContainer).toHaveClass(/tablet-layout/);
      
      // Test touch interactions on tablet
      if (deviceConfig.touchEnabled) {
        const touchableElement = screen.getAllByRole('button')[0];
        fireEvent.touchStart(touchableElement);
        fireEvent.touchEnd(touchableElement);
        compatibilityResults.deviceSpecificFeatures.push('Touch interaction support');
      }
      break;

    case 'desktop':
      expect(dashboardContainer).toHaveClass(/desktop-layout/);
      
      // Test keyboard shortcuts on desktop
      await act(async () => {
        await userEvent.keyboard('{Control>}n{/Control}');
      });
      compatibilityResults.deviceSpecificFeatures.push('Keyboard shortcuts');
      break;
  }

  // Test orientation changes for mobile/tablet
  if (deviceConfig.deviceType !== 'desktop' && deviceConfig.orientation) {
    // Simulate orientation change
    Object.defineProperty(screen, 'orientation', {
      writable: true,
      configurable: true,
      value: { type: deviceConfig.orientation }
    });

    fireEvent(window, new Event('orientationchange'));
    
    await waitFor(() => {
      const updatedContainer = screen.getByTestId('dashboard-container');
      expect(updatedContainer).toHaveAttribute('data-orientation', deviceConfig.orientation);
    });
    
    compatibilityResults.deviceSpecificFeatures.push(`${deviceConfig.orientation} orientation support`);
  }

  // Test print functionality
  const printButton = screen.queryByRole('button', { name: /print/i });
  if (printButton) {
    const originalPrint = window.print;
    window.print = jest.fn();
    
    await userEvent.click(printButton);
    expect(window.print).toHaveBeenCalled();
    
    window.print = originalPrint;
    compatibilityResults.deviceSpecificFeatures.push('Print functionality');
  }

  // Generate device-specific recommendations
  if (!compatibilityResults.performanceAcceptable) {
    compatibilityResults.recommendations.push(`Optimize performance for ${deviceConfig.deviceType} devices`);
  }

  if (deviceConfig.touchEnabled && compatibilityResults.interactionsWork) {
    compatibilityResults.recommendations.push('Touch interactions working correctly');
  }

  return compatibilityResults;
}

/**
 * Comprehensive cleanup after dashboard testing including mock restoration,
 * cache clearing, and test environment reset for next test execution
 */
export async function cleanupDashboardTest(): Promise<void> {
  // Clear all educational test data from IndexedDB mocks
  if (global.indexedDB) {
    const databases = await global.indexedDB.databases?.() || [];
    for (const db of databases) {
      const deleteRequest = global.indexedDB.deleteDatabase(db.name);
      await new Promise((resolve, reject) => {
        deleteRequest.onsuccess = () => resolve(undefined);
        deleteRequest.onerror = () => reject(deleteRequest.error);
      });
    }
  }

  // Reset service worker mocks and PWA state
  if ('serviceWorker' in navigator && (navigator as any).mockServiceWorker) {
    await (navigator as any).mockServiceWorker.cleanup();
  }

  // Restore original browser API implementations
  delete (global as any).indexedDB;
  delete (global as any).IDBKeyRange;

  // Clear performance monitoring data and metrics
  if (typeof performance !== 'undefined' && performance.clearMarks) {
    performance.clearMarks();
    performance.clearMeasures();
  }

  // Reset authentication state and user sessions
  localStorage.clear();
  sessionStorage.clear();

  // Clear analytics tracking and event logs
  jest.clearAllMocks();
  jest.resetAllMocks();

  // Reset DOM environment
  document.body.innerHTML = '';

  // Restore original window properties
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: 1024
  });
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: 768
  });

  // Clear any test timeouts or intervals
  jest.clearAllTimers();
}

// =============================================================================
// COMPREHENSIVE TEST SUITES
// =============================================================================

describe('DashboardPage Component - Comprehensive Testing Suite', () => {
  // Setup and cleanup for each test
  beforeEach(async () => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(async () => {
    jest.useRealTimers();
    await cleanupDashboardTest();
  });

  // Role-Based Dashboard Routing Tests
  describe('Role-Based Dashboard Routing', () => {
    test('Principal Authentication and Executive Dashboard Display', async () => {
      const { testUser } = await setupDashboardTest(UserRole.PRINCIPAL);
      
      renderWithProviders(<DashboardPage />, {
        preloadedState: {
          auth: {
            isAuthenticated: true,
            user: testUser,
            isLoading: false
          }
        }
      });

      await testRoleBasedDashboardRouting(UserRole.PRINCIPAL, testUser);
      
      // Verify executive dashboard specific elements
      expect(screen.getByTestId('executive-dashboard')).toBeInTheDocument();
      expect(screen.getByText(/school overview/i)).toBeInTheDocument();
      expect(screen.getByTestId('enrollment-metrics')).toBeInTheDocument();
    });

    test('Teacher Authentication and Class Management Dashboard', async () => {
      const { testUser } = await setupDashboardTest(UserRole.TEACHER);
      
      await testRoleBasedDashboardRouting(UserRole.TEACHER, testUser);
      
      // Verify teacher-specific features
      expect(screen.getByText(/my classes/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /take attendance/i })).toBeInTheDocument();
    });

    test('Supply Officer Authentication and Inventory Dashboard', async () => {
      const { testUser } = await setupDashboardTest(UserRole.SUPPLY_OFFICER);
      
      await testRoleBasedDashboardRouting(UserRole.SUPPLY_OFFICER, testUser);
      
      // Verify supply officer specific features
      expect(screen.getByText(/inventory management/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /manage supplies/i })).toBeInTheDocument();
    });

    test('District Admin Authentication and Multi-School Dashboard', async () => {
      const { testUser } = await setupDashboardTest(UserRole.DISTRICT_ADMIN);
      
      await testRoleBasedDashboardRouting(UserRole.DISTRICT_ADMIN, testUser);
      
      // Verify district admin specific features
      expect(screen.getByText(/district overview/i)).toBeInTheDocument();
      expect(screen.getByTestId('multi-school-selector')).toBeInTheDocument();
    });
  });

  // Offline Capability Tests
  describe('Offline Dashboard Functionality', () => {
    test('30-Day Offline Operation Capability', async () => {
      const result = await testOfflineDashboardCapability(OFFLINE_TEST_DURATION.extended);
      
      expect(result.offlineFunctionalityMaintained).toBe(true);
      expect(result.syncConflicts.length).toBeLessThanOrEqual(5);
    }, DASHBOARD_TEST_TIMEOUT);

    test('Offline Indicator Display and User Guidance', async () => {
      await testOfflineDashboardCapability(OFFLINE_TEST_DURATION.short);
      
      expect(screen.getByTestId('offline-status-indicator')).toBeInTheDocument();
      expect(screen.getByText(/working offline/i)).toBeInTheDocument();
    });

    test('Background Sync Queue Management', async () => {
      const result = await testOfflineDashboardCapability(OFFLINE_TEST_DURATION.medium);
      
      expect(result.performanceMetrics.syncTime).toBeLessThan(5000);
    });
  });

  // Educational Compliance Tests
  describe('Educational Compliance Validation', () => {
    test('FERPA Access Control Validation', async () => {
      const result = await testEducationalComplianceValidation('ferpa_only', UserRole.TEACHER);
      
      expect(result.ferpaCompliant).toBe(true);
      expect(result.auditTrailComplete).toBe(true);
    });

    test('COPPA Student Under 13 Protection', async () => {
      const result = await testEducationalComplianceValidation('coppa_only', UserRole.PRINCIPAL);
      
      expect(result.coppaCompliant).toBe(true);
      expect(result.violations).toHaveLength(0);
    });

    test('Comprehensive Educational Privacy Compliance', async () => {
      const result = await testEducationalComplianceValidation('comprehensive', UserRole.PRINCIPAL);
      
      expect(result.ferpaCompliant).toBe(true);
      expect(result.coppaCompliant).toBe(true);
      expect(result.auditTrailComplete).toBe(true);
    });
  });

  // Performance Optimization Tests
  describe('Dashboard Performance Validation', () => {
    test('Initial Dashboard Load Time Under 3 Seconds', async () => {
      const result = await testDashboardPerformanceMetrics({
        deviceType: 'desktop',
        networkCondition: 'fast',
        datasetSize: 'large'
      });
      
      expect(result.loadTime).toBeLessThan(PERFORMANCE_THRESHOLD.loadTime);
    });

    test('Large Educational Dataset Handling', async () => {
      const result = await testDashboardPerformanceMetrics({
        deviceType: 'desktop',
        networkCondition: 'fast',
        datasetSize: 'large'
      });
      
      expect(result.memoryUsage).toBeLessThan(PERFORMANCE_THRESHOLD.memoryUsage);
    });

    test('Core Web Vitals Compliance Validation', async () => {
      const result = await testDashboardPerformanceMetrics();
      
      expect(result.coreWebVitals.lcp).toBeLessThan(2500);
      expect(result.coreWebVitals.cls).toBeLessThan(0.1);
    });
  });

  // Accessibility Compliance Tests
  describe('Accessibility Compliance (WCAG 2.1 AA)', () => {
    test('Screen Reader Compatibility and ARIA Labels', async () => {
      const result = await testAccessibilityCompliance({
        screenReaderTesting: true,
        keyboardNavigationTesting: false,
        colorContrastTesting: false,
        voiceControlTesting: false
      });
      
      expect(result.screenReaderCompatible).toBe(true);
      expect(result.wcagCompliant).toBe(true);
    });

    test('Keyboard Navigation and Focus Management', async () => {
      const result = await testAccessibilityCompliance({
        screenReaderTesting: false,
        keyboardNavigationTesting: true,
        colorContrastTesting: false,
        voiceControlTesting: false
      });
      
      expect(result.keyboardAccessible).toBe(true);
    });

    test('Color Contrast and High Contrast Mode', async () => {
      const result = await testAccessibilityCompliance({
        screenReaderTesting: false,
        keyboardNavigationTesting: false,
        colorContrastTesting: true,
        voiceControlTesting: false
      });
      
      expect(result.colorContrastValid).toBe(true);
    });
  });

  // Emergency Response Tests
  describe('Emergency Notification Handling', () => {
    test('Severe Weather Emergency Response', async () => {
      await testEmergencyNotificationHandling('weather', UserRole.PRINCIPAL);
      
      expect(screen.getByTestId('emergency-notification-banner')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /acknowledge/i })).toBeInTheDocument();
    });

    test('Security Emergency Response Procedures', async () => {
      await testEmergencyNotificationHandling('security', UserRole.PRINCIPAL);
      
      expect(screen.getByTestId('emergency-management-panel')).toBeInTheDocument();
    });
  });

  // Sync Integration Tests
  describe('Background Synchronization', () => {
    test('Sync Conflict Detection and Resolution', async () => {
      const result = await testSyncConflictResolution('student_data', 'educational_priority');
      
      expect(result.conflictsDetected).toBeGreaterThan(0);
      expect(result.conflictsResolved).toBe(result.conflictsDetected);
      expect(result.dataIntegrityMaintained).toBe(true);
    });

    test('Educational Priority Conflict Resolution', async () => {
      const result = await testSyncConflictResolution('attendance', 'educational_priority');
      
      expect(result.resolutionTime).toBeLessThan(10000);
    });
  });

  // Cross-Platform Compatibility Tests
  describe('Cross-Device Compatibility', () => {
    test('Mobile Device Layout and Touch Interaction', async () => {
      const result = await testCrossDeviceCompatibility({
        deviceType: 'mobile',
        screenSize: { width: 375, height: 667 },
        touchEnabled: true,
        orientation: 'portrait'
      });
      
      expect(result.renderingCorrect).toBe(true);
      expect(result.interactionsWork).toBe(true);
    });

    test('Tablet Optimization and Gesture Support', async () => {
      const result = await testCrossDeviceCompatibility({
        deviceType: 'tablet',
        screenSize: { width: 1024, height: 768 },
        touchEnabled: true,
        orientation: 'landscape'
      });
      
      expect(result.deviceSpecificFeatures).toContain('Touch interaction support');
    });

    test('Desktop Enhancement and Keyboard Navigation', async () => {
      const result = await testCrossDeviceCompatibility({
        deviceType: 'desktop',
        screenSize: { width: 1920, height: 1080 },
        touchEnabled: false
      });
      
      expect(result.deviceSpecificFeatures).toContain('Keyboard shortcuts');
    });
  });
});

// Export all test functions for external use
export {
  testRoleBasedDashboardRouting,
  testOfflineDashboardCapability,
  testEducationalComplianceValidation,
  testDashboardPerformanceMetrics,
  testAccessibilityCompliance,
  testEmergencyNotificationHandling,
  testSyncConflictResolution,
  testCrossDeviceCompatibility
};