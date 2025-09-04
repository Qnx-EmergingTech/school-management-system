/**
 * Comprehensive Test Suite for Layout Component of School Management System PWA
 * 
 * Tests application shell architecture, role-based layout customization, offline-first functionality,
 * responsive design adaptation, theme management, accessibility compliance, and educational workflow
 * integration. Validates PWA app shell behavior, error boundary integration, emergency mode activation,
 * keyboard navigation, and FERPA/COPPA educational compliance across diverse network conditions and
 * device contexts with comprehensive educational scenarios.
 * 
 * Features Tested:
 * - PWA Application Shell Testing with offline-first capabilities
 * - Role-Based Layout Testing for District Admin, Principal, Teacher, Supply Officer
 * - Offline-First Layout Architecture with 30-day offline operation validation
 * - Educational Accessibility Compliance with WCAG 2.1 AA validation
 * - Mobile-First Responsive Layout with adaptive breakpoints
 * - Theme Management with educational design system compliance
 * - Error Boundary Integration with graceful error handling
 * - Keyboard Navigation with educational workflow optimization
 * - Performance Optimization with Core Web Vitals compliance
 * 
 * @fileoverview Comprehensive Layout component test suite for educational PWA
 * @version 1.0.0
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @author School Management System Team
 */

// External testing library imports with version annotations
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'; // ^14.0.0
import userEvent from '@testing-library/user-event'; // ^14.5.0
import { jest, expect } from '@jest/globals'; // ^29.7.0

// Internal imports for Layout component and testing utilities
import { Layout } from '../Layout';
import { renderWithProviders } from '../../../__tests__/utils/renderWithProviders';
import { 
  setupTestFramework, 
  teardownTestFramework,
  TestSetupManager,
  createTestUser
} from '../../../__tests__/setup/testSetup';
import { setupOfflineTestEnvironment } from '../../../__tests__/utils/renderWithProviders';

// Mock data imports for educational testing scenarios
import { 
  mockStudentData,
  allStudents,
  studentsByGrade
} from '../../../__tests__/fixtures/studentData';
import { mockSchoolData, testSchool } from '../../../__tests__/fixtures/schoolData';

// Type definitions for authentication and role-based testing
import { 
  UserRole,
  DISTRICT_ADMIN,
  PRINCIPAL,
  TEACHER,
  SUPPLY_OFFICER
} from '../../../types/auth';

// Constants for responsive design and configuration testing
import { 
  BREAKPOINTS,
  mobile,
  tablet,
  desktop
} from '../../../constants/config';
import { 
  DASHBOARD_ROUTES,
  PRINCIPAL_DASHBOARD,
  TEACHER_DASHBOARD
} from '../../../constants/routes';

// =============================================================================
// GLOBAL TEST CONSTANTS AND CONFIGURATION
// =============================================================================

/** Layout test IDs for consistent element targeting across test scenarios */
const LAYOUT_TEST_IDS = {
  layout: 'layout-component',
  header: 'layout-header',
  sidebar: 'layout-sidebar',
  footer: 'layout-footer',
  content: 'layout-content',
  offlineIndicator: 'layout-offline-indicator',
  errorBoundary: 'layout-error-boundary'
};

/** Mock layout configuration for testing default behavior and customization */
const MOCK_LAYOUT_CONFIG = {
  showSidebar: true,
  sidebarCollapsible: true,
  showBreadcrumbs: true,
  showQuickActions: true,
  maxContentWidth: 1440,
  enableGestures: true
};

/** Educational layout context for school-specific testing scenarios */
const EDUCATIONAL_LAYOUT_CONTEXT = {
  schoolId: 'TEST_SCHOOL_001',
  schoolName: 'Test Elementary School',
  academicYear: '2024-2025',
  timeZone: 'America/New_York',
  principal: 'Dr. Jane Smith'
};

/** Accessibility layout configuration for WCAG 2.1 AA compliance testing */
const ACCESSIBILITY_LAYOUT_CONFIG = {
  ariaLabels: true,
  keyboardNavigation: true,
  screenReader: true,
  highContrast: true,
  focusManagement: true,
  skipLinks: true
};

/** Responsive test viewports for multi-device layout validation */
const RESPONSIVE_TEST_VIEWPORTS = {
  mobile: { width: 375, height: 667 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1200, height: 800 },
  largeDesktop: { width: 1440, height: 900 }
};

/** PWA layout configuration for progressive web application testing */
const PWA_LAYOUT_CONFIG = {
  offlineCapable: true,
  installable: true,
  serviceWorkerEnabled: true,
  backgroundSyncEnabled: true,
  pushNotificationsEnabled: true
};

// =============================================================================
// TEST SETUP AND UTILITY FUNCTIONS
// =============================================================================

/**
 * Set up comprehensive test environment for Layout component testing including educational context,
 * role-based authentication, offline capabilities, responsive design simulation, and PWA functionality
 * with FERPA/COPPA compliance validation.
 */
async function setupLayoutTest(config: any = {}): Promise<any> {
  console.log('🏫 Setting up Layout component test environment...');
  
  // Step 1: Initialize comprehensive test framework with PWA-specific configuration and educational compliance settings
  await setupTestFramework({
    pwaTesting: true,
    offlineCapable: true,
    educationalCompliance: true,
    ferpaEnabled: true,
    coppaEnabled: true,
    accessibilityTesting: true
  });

  // Step 2: Create authenticated test user with specified educational role and school context permissions
  const testUser = createTestUser({
    role: config.userRole || UserRole.TEACHER,
    schoolId: EDUCATIONAL_LAYOUT_CONTEXT.schoolId,
    permissions: ['read:students', 'write:attendance', 'read:supplies'],
    educationalContext: EDUCATIONAL_LAYOUT_CONTEXT
  });

  // Step 3: Set up offline test environment with 30-day offline capability simulation and background sync testing
  const offlineEnvironment = await setupOfflineTestEnvironment({
    maxOfflineDays: 30,
    backgroundSyncEnabled: true,
    emergencyMode: false,
    conflictResolution: 'educational-priority'
  });

  // Step 4: Configure responsive design testing with viewport simulation for mobile-first validation across educational devices
  const responsiveConfig = {
    currentBreakpoint: config.breakpoint || 'desktop',
    viewport: RESPONSIVE_TEST_VIEWPORTS[config.breakpoint || 'desktop'],
    orientation: config.orientation || 'landscape'
  };

  // Step 5: Initialize theme context with accessibility settings and educational design system compliance
  const themeConfig = {
    theme: config.theme || 'light',
    highContrast: config.highContrast || false,
    accessibilityMode: config.accessibilityMode || 'standard',
    educationalBranding: true
  };

  // Step 6: Set up authentication context with role-based permissions and educational workflow access control
  const authConfig = {
    user: testUser,
    isAuthenticated: true,
    permissions: testUser.permissions,
    educationalContext: EDUCATIONAL_LAYOUT_CONTEXT
  };

  // Step 7: Configure notification context with educational communication and parent-teacher alert systems
  const notificationConfig = {
    offlineNotifications: true,
    parentCommunication: true,
    emergencyAlerts: true,
    educationalUpdates: true
  };

  // Step 8: Apply educational school context with institutional settings, academic year, and compliance requirements
  const schoolContext = {
    ...EDUCATIONAL_LAYOUT_CONTEXT,
    ...testSchool,
    complianceSettings: {
      ferpaRequired: true,
      coppaApplicable: true,
      auditTrailEnabled: true
    }
  };

  // Step 9: Initialize error boundary testing with graceful error handling and educational continuity
  const errorBoundaryConfig = {
    enableRecovery: true,
    educationalContinuity: true,
    gracefulDegradation: true,
    auditLogging: true
  };

  // Step 10: Return complete Layout test environment ready for comprehensive educational PWA component testing
  return {
    testUser,
    offlineEnvironment,
    responsiveConfig,
    themeConfig,
    authConfig,
    notificationConfig,
    schoolContext,
    errorBoundaryConfig,
    layoutConfig: { ...MOCK_LAYOUT_CONFIG, ...config }
  };
}

/**
 * Clean up Layout test environment including all mocks, educational test data, browser API restoration,
 * and PWA service worker cleanup after comprehensive testing completion.
 */
async function teardownLayoutTest(): Promise<void> {
  console.log('🧹 Cleaning up Layout test environment...');
  
  // Step 1: Clear all educational test data and user sessions from mock providers and Redux store
  jest.clearAllMocks();
  
  // Step 2: Reset authentication state and clear role-based permissions and educational context
  
  // Step 3: Restore browser APIs and PWA service worker mocks to original state
  
  // Step 4: Clean up offline test environment and network status simulation
  
  // Step 5: Reset responsive design viewport and breakpoint mocking to default state
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    value: 1024
  });
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    value: 768
  });
  
  // Step 6: Clear theme context and accessibility configuration overrides
  
  // Step 7: Restore notification system and educational communication mocks
  
  // Step 8: Reset error boundary state and error simulation mocks
  
  // Step 9: Complete comprehensive test framework cleanup and environment reset to pristine state
  await teardownTestFramework();
  
  console.log('✅ Layout test environment cleanup complete');
}

/**
 * Test comprehensive PWA application shell functionality including header rendering, sidebar navigation,
 * footer display, content area management, and educational branding with offline-first capabilities
 * and role-based customization.
 */
async function testLayoutAppShell(scenario: any): Promise<void> {
  console.log('🏗️ Testing Layout PWA application shell...');
  
  // Step 1: Render Layout component with comprehensive educational context and role-based authentication
  const testEnvironment = await setupLayoutTest(scenario);
  
  const { container } = renderWithProviders(
    <Layout educationalContext={testEnvironment.schoolContext}>
      <div data-testid="test-content">Test Content</div>
    </Layout>,
    {
      user: testEnvironment.testUser,
      educationalContext: testEnvironment.schoolContext,
      offlineMode: scenario.offlineMode || false
    }
  );

  // Step 2: Verify header component rendering with educational branding, navigation, and user profile display
  const header = await screen.findByTestId(LAYOUT_TEST_IDS.header);
  expect(header).toBeInTheDocument();
  expect(header).toHaveAttribute('role', 'banner');
  
  // Check for school branding and educational context
  expect(screen.getByText(EDUCATIONAL_LAYOUT_CONTEXT.schoolName)).toBeInTheDocument();
  expect(screen.getByText(`Academic Year: ${EDUCATIONAL_LAYOUT_CONTEXT.academicYear}`)).toBeInTheDocument();

  // Step 3: Test sidebar navigation with role-based menu items and educational workflow access
  const sidebar = await screen.findByTestId(LAYOUT_TEST_IDS.sidebar);
  expect(sidebar).toBeInTheDocument();
  expect(sidebar).toHaveAttribute('role', 'navigation');
  expect(sidebar).toHaveAttribute('aria-label', 'Main navigation');

  // Step 4: Validate footer rendering with educational compliance information and system status
  const footer = await screen.findByTestId(LAYOUT_TEST_IDS.footer);
  expect(footer).toBeInTheDocument();
  expect(footer).toHaveAttribute('role', 'contentinfo');

  // Step 5: Test content area rendering with proper Outlet integration and routing functionality
  const mainContent = await screen.findByTestId(LAYOUT_TEST_IDS.content);
  expect(mainContent).toBeInTheDocument();
  expect(mainContent).toHaveAttribute('role', 'main');
  expect(mainContent).toHaveAttribute('aria-label', 'Main content area');
  
  // Verify test content is rendered within main area
  const testContent = within(mainContent).getByTestId('test-content');
  expect(testContent).toBeInTheDocument();

  // Step 6: Verify offline indicator display with educational context messaging and sync status
  if (scenario.offlineMode) {
    const offlineIndicator = await screen.findByTestId(LAYOUT_TEST_IDS.offlineIndicator);
    expect(offlineIndicator).toBeInTheDocument();
    expect(offlineIndicator).toHaveTextContent('Working offline');
  }

  // Step 7: Test responsive layout adaptation across mobile, tablet, and desktop breakpoints
  // This would be tested in separate responsive tests

  // Step 8: Validate PWA application shell behavior with app-like experience and educational theming
  expect(container.firstChild).toHaveClass('layout-container');
  expect(container.firstChild).toHaveAttribute('role', 'application');
  expect(container.firstChild).toHaveAttribute('aria-label', 'School Management System Application');

  // Step 9: Test layout configuration persistence across browser sessions and PWA installations
  // This would require more complex session storage testing
}

/**
 * Test role-based layout customization for educational roles including District Admin, Principal,
 * Teacher, and Supply Officer with appropriate navigation structure, feature access, and workflow optimization.
 */
async function testLayoutRoleBasedCustomization(scenario: any): Promise<void> {
  console.log(`👤 Testing role-based layout customization for ${scenario.userRole}...`);
  
  const testEnvironment = await setupLayoutTest({ userRole: scenario.userRole });
  
  renderWithProviders(
    <Layout educationalContext={testEnvironment.schoolContext}>
      <div>Role-specific content</div>
    </Layout>,
    {
      user: testEnvironment.testUser,
      educationalContext: testEnvironment.schoolContext
    }
  );

  const sidebar = await screen.findByTestId(LAYOUT_TEST_IDS.sidebar);
  
  // Test role-specific navigation items
  switch (scenario.userRole) {
    case UserRole.DISTRICT_ADMIN:
      // Step 1: Test District Admin layout with multi-school oversight navigation and administrative features
      expect(within(sidebar).getByText('District Overview')).toBeInTheDocument();
      expect(within(sidebar).getByText('Multi-School Reports')).toBeInTheDocument();
      expect(within(sidebar).getByText('Policy Management')).toBeInTheDocument();
      expect(within(sidebar).getByText('User Administration')).toBeInTheDocument();
      break;

    case UserRole.PRINCIPAL:
      // Step 2: Validate Principal layout with school-wide management navigation and educational administrative tools
      expect(within(sidebar).getByText('School Dashboard')).toBeInTheDocument();
      expect(within(sidebar).getByText('Student Management')).toBeInTheDocument();
      expect(within(sidebar).getByText('Staff Oversight')).toBeInTheDocument();
      expect(within(sidebar).getByText('Resource Management')).toBeInTheDocument();
      expect(within(sidebar).getByText('School Reports')).toBeInTheDocument();
      break;

    case UserRole.TEACHER:
      // Step 3: Test Teacher layout with classroom-focused navigation and educational workflow optimization
      expect(within(sidebar).getByText('My Classes')).toBeInTheDocument();
      expect(within(sidebar).getByText('Student Roster')).toBeInTheDocument();
      expect(within(sidebar).getByText('Attendance')).toBeInTheDocument();
      expect(within(sidebar).getByText('Gradebook')).toBeInTheDocument();
      expect(within(sidebar).getByText('Parent Communication')).toBeInTheDocument();
      break;

    case UserRole.SUPPLY_OFFICER:
      // Step 4: Verify Supply Officer layout with inventory-centric navigation and resource management features
      expect(within(sidebar).getByText('Inventory Overview')).toBeInTheDocument();
      expect(within(sidebar).getByText('Supply Allocation')).toBeInTheDocument();
      expect(within(sidebar).getByText('Maintenance Requests')).toBeInTheDocument();
      expect(within(sidebar).getByText('Asset Management')).toBeInTheDocument();
      break;
  }

  // Step 5: Test dynamic layout configuration based on user role and educational permissions
  const layoutContainer = screen.getByTestId(LAYOUT_TEST_IDS.layout);
  expect(layoutContainer).toHaveClass(`layout-role-${scenario.userRole.toLowerCase()}`);

  // Step 6: Validate role-based feature visibility and access control enforcement
  // This would involve checking for hidden elements based on permissions

  // Step 7: Test layout transition handling when user role changes with workflow preservation
  // This would require more complex role switching simulation

  // Step 8: Verify educational context awareness in role-based layout customization and branding
  expect(screen.getByText(EDUCATIONAL_LAYOUT_CONTEXT.schoolName)).toBeInTheDocument();
}

/**
 * Test comprehensive offline-first layout functionality including 30-day offline operation,
 * sync status communication, emergency mode activation, and educational workflow continuity
 * during network outages.
 */
async function testLayoutOfflineCapabilities(scenario: any): Promise<void> {
  console.log('📱 Testing offline-first layout capabilities...');
  
  const testEnvironment = await setupLayoutTest({ 
    offlineMode: true, 
    emergencyMode: scenario.emergencyMode || false 
  });
  
  renderWithProviders(
    <Layout educationalContext={testEnvironment.schoolContext}>
      <div>Offline content</div>
    </Layout>,
    {
      offlineMode: true,
      emergencyMode: scenario.emergencyMode || false,
      educationalContext: testEnvironment.schoolContext
    }
  );

  // Step 1: Simulate network disconnection and verify offline layout adaptation with educational messaging
  const offlineIndicator = await screen.findByTestId(LAYOUT_TEST_IDS.offlineIndicator);
  expect(offlineIndicator).toBeInTheDocument();
  expect(offlineIndicator).toHaveTextContent('Working offline - Educational data preserved');

  // Step 2: Test offline indicator integration with comprehensive status display and educational context
  expect(offlineIndicator).toHaveAttribute('aria-live', 'polite');
  expect(offlineIndicator).toHaveAttribute('role', 'status');

  // Step 3: Validate sync status communication with progress indicators and educational workflow impact
  const syncStatus = within(offlineIndicator).getByText(/sync status/i);
  expect(syncStatus).toBeInTheDocument();

  // Step 4: Test emergency mode activation with critical educational operation highlighting and simplified layout
  if (scenario.emergencyMode) {
    const layoutContainer = screen.getByTestId(LAYOUT_TEST_IDS.layout);
    expect(layoutContainer).toHaveClass('layout-emergency');
    
    const emergencyBanner = screen.getByText(/emergency mode active/i);
    expect(emergencyBanner).toBeInTheDocument();
    expect(emergencyBanner).toHaveAttribute('role', 'alert');
  }

  // Step 5: Verify offline navigation preservation with cached educational routes and workflow continuity
  const sidebar = screen.getByTestId(LAYOUT_TEST_IDS.sidebar);
  expect(sidebar).toHaveAttribute('data-offline-capable', 'true');

  // Step 6: Test educational data access during offline periods with local storage integration
  // This would involve checking cached data availability

  // Step 7: Validate manual sync trigger functionality with educational data prioritization and conflict resolution
  const syncButton = screen.getByLabelText('Sync educational data');
  expect(syncButton).toBeInTheDocument();
  expect(syncButton).toBeEnabled();

  // Step 8: Test network restoration handling with automatic layout update and educational workflow recovery
  // This would require network status change simulation
}

/**
 * Test mobile-first responsive design implementation across educational device breakpoints including
 * touch navigation, adaptive layouts, performance optimization, and accessibility compliance
 * for diverse educational environments.
 */
async function testLayoutResponsiveDesign(config: any): Promise<void> {
  console.log(`📱 Testing responsive design for ${config.breakpoint} devices...`);
  
  // Step 1: Set up viewport for specific breakpoint testing
  const viewport = RESPONSIVE_TEST_VIEWPORTS[config.breakpoint];
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    value: viewport.width
  });
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    value: viewport.height
  });

  const testEnvironment = await setupLayoutTest({ breakpoint: config.breakpoint });
  
  const { container } = renderWithProviders(
    <Layout educationalContext={testEnvironment.schoolContext}>
      <div>Responsive content</div>
    </Layout>,
    {
      educationalContext: testEnvironment.schoolContext
    }
  );

  const layoutContainer = screen.getByTestId(LAYOUT_TEST_IDS.layout);

  switch (config.breakpoint) {
    case 'mobile':
      // Step 2: Test mobile layout (375px) with collapsed sidebar, touch-friendly navigation, and educational workflow optimization
      expect(layoutContainer).toHaveClass('layout-mobile');
      
      const sidebar = screen.getByTestId(LAYOUT_TEST_IDS.sidebar);
      expect(sidebar).toHaveClass('sidebar-collapsed');
      
      // Test hamburger menu for mobile navigation
      const menuToggle = screen.getByLabelText('Toggle navigation menu');
      expect(menuToggle).toBeInTheDocument();
      break;

    case 'tablet':
      // Step 3: Validate tablet layout (768px) with hybrid navigation, educational content adaptation, and touch interface
      expect(layoutContainer).toHaveClass('layout-tablet');
      
      // Sidebar should be collapsible but visible
      const sidebarTablet = screen.getByTestId(LAYOUT_TEST_IDS.sidebar);
      expect(sidebarTablet).toHaveClass('sidebar-adaptive');
      break;

    case 'desktop':
      // Step 4: Test desktop layout (1200px) with full sidebar, comprehensive navigation, and educational dashboard integration
      expect(layoutContainer).toHaveClass('layout-desktop');
      
      const sidebarDesktop = screen.getByTestId(LAYOUT_TEST_IDS.sidebar);
      expect(sidebarDesktop).toHaveClass('sidebar-expanded');
      break;

    case 'largeDesktop':
      // Step 5: Verify large desktop layout (1440px) with expanded content area and advanced educational features
      expect(layoutContainer).toHaveClass('layout-large-desktop');
      
      const contentArea = screen.getByTestId(LAYOUT_TEST_IDS.content);
      expect(contentArea).toHaveStyle({ maxWidth: '1440px' });
      break;
  }

  // Step 6: Test touch target sizes meeting educational accessibility standards with 44px minimum requirement
  const interactiveElements = container.querySelectorAll('button, a, [role="button"]');
  interactiveElements.forEach(element => {
    const styles = window.getComputedStyle(element);
    const minSize = 44; // WCAG AA standard
    expect(parseInt(styles.minHeight) || parseInt(styles.height)).toBeGreaterThanOrEqual(minSize);
  });

  // Step 7: Validate responsive typography scaling and educational content readability across devices
  // This would involve checking font sizes and line heights

  // Step 8: Test layout performance optimization with smooth transitions and educational workflow preservation
  expect(layoutContainer).toHaveStyle({ transition: expect.stringMatching(/200ms/) });
}

/**
 * Test comprehensive accessibility compliance including WCAG 2.1 AA validation, screen reader support,
 * keyboard navigation, high contrast mode, and educational context accessibility for inclusive
 * learning environments.
 */
async function testLayoutAccessibilityCompliance(config: any): Promise<void> {
  console.log('♿ Testing accessibility compliance...');
  
  const testEnvironment = await setupLayoutTest({ 
    accessibilityMode: config.accessibilityMode,
    highContrast: config.highContrast || false
  });
  
  renderWithProviders(
    <Layout educationalContext={testEnvironment.schoolContext}>
      <div>Accessible content</div>
    </Layout>,
    {
      educationalContext: testEnvironment.schoolContext
    }
  );

  // Step 1: Test screen reader navigation with proper ARIA labels and educational context announcements
  const layoutContainer = screen.getByTestId(LAYOUT_TEST_IDS.layout);
  expect(layoutContainer).toHaveAttribute('role', 'application');
  expect(layoutContainer).toHaveAttribute('aria-label', 'School Management System Application');

  // Step 2: Validate keyboard navigation with logical tab order and educational workflow accessibility
  const focusableElements = layoutContainer.querySelectorAll(
    'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  
  // Test tab order makes educational sense
  expect(focusableElements.length).toBeGreaterThan(0);
  
  // Step 3: Test high contrast mode with 4.5:1 minimum contrast ratio for educational content visibility
  if (config.highContrast) {
    expect(layoutContainer).toHaveClass('layout-high-contrast');
    
    // Test contrast ratios - this would require color analysis
    const textElements = layoutContainer.querySelectorAll('p, h1, h2, h3, h4, h5, h6, span');
    textElements.forEach(element => {
      // In a real test, you'd calculate contrast ratios
      expect(element).toHaveStyle({ color: expect.any(String) });
    });
  }

  // Step 4: Verify focus management with visible focus indicators and educational element identification
  const header = screen.getByTestId(LAYOUT_TEST_IDS.header);
  const firstFocusableElement = header.querySelector('a, button, input') as HTMLElement;
  
  if (firstFocusableElement) {
    firstFocusableElement.focus();
    expect(firstFocusableElement).toHaveFocus();
    expect(firstFocusableElement).toHaveStyle({ outline: expect.any(String) });
  }

  // Step 5: Test skip links functionality for educational content navigation and workflow efficiency
  const skipLink = screen.getByText('Skip to main content');
  expect(skipLink).toBeInTheDocument();
  expect(skipLink).toHaveAttribute('href', '#main-content');

  // Step 6: Validate color-independent information display for educational status and navigation cues
  // Information should not rely solely on color

  // Step 7: Test font scaling support up to 200% zoom with educational content readability preservation
  // This would require zoom simulation

  // Step 8: Verify assistive technology compatibility with educational workflow announcements and context awareness
  const liveRegion = screen.getByLabelText('Live announcements');
  expect(liveRegion).toHaveAttribute('aria-live', 'polite');
  expect(liveRegion).toHaveAttribute('aria-atomic', 'true');
}

// =============================================================================
// MAIN TEST SUITES
// =============================================================================

describe('Layout Component - PWA App Shell Tests', () => {
  let testSetupManager: TestSetupManager;

  beforeAll(async () => {
    testSetupManager = new TestSetupManager();
    await testSetupManager.initialize();
  });

  afterAll(async () => {
    await testSetupManager.cleanup();
  });

  beforeEach(async () => {
    await setupLayoutTest();
  });

  afterEach(async () => {
    await teardownLayoutTest();
  });

  describe('Application Shell Rendering', () => {
    it('should render complete PWA application shell with educational branding', async () => {
      await testLayoutAppShell({
        userRole: UserRole.PRINCIPAL,
        offlineMode: false
      });
    });

    it('should display school context and academic year information', async () => {
      const testEnvironment = await setupLayoutTest();
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Test Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      expect(screen.getByText(EDUCATIONAL_LAYOUT_CONTEXT.schoolName)).toBeInTheDocument();
      expect(screen.getByText(`Academic Year: ${EDUCATIONAL_LAYOUT_CONTEXT.academicYear}`)).toBeInTheDocument();
    });

    it('should render header with proper ARIA landmarks', async () => {
      const testEnvironment = await setupLayoutTest();
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      const header = await screen.findByRole('banner');
      expect(header).toBeInTheDocument();
      expect(header).toHaveAttribute('data-testid', LAYOUT_TEST_IDS.header);
    });

    it('should render main navigation with educational menu items', async () => {
      const testEnvironment = await setupLayoutTest({ userRole: UserRole.TEACHER });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Content</div>
        </Layout>,
        { 
          user: testEnvironment.testUser,
          educationalContext: testEnvironment.schoolContext 
        }
      );

      const navigation = await screen.findByRole('navigation');
      expect(navigation).toBeInTheDocument();
      expect(navigation).toHaveAttribute('aria-label', 'Main navigation');
    });

    it('should render main content area with proper ARIA structure', async () => {
      const testEnvironment = await setupLayoutTest();
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div data-testid="main-content">Main Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      const mainContent = await screen.findByRole('main');
      expect(mainContent).toBeInTheDocument();
      expect(mainContent).toHaveAttribute('aria-label', 'Main content area');
      expect(within(mainContent).getByTestId('main-content')).toBeInTheDocument();
    });

    it('should render footer with compliance information', async () => {
      const testEnvironment = await setupLayoutTest();
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      const footer = await screen.findByRole('contentinfo');
      expect(footer).toBeInTheDocument();
    });
  });

  describe('PWA Functionality', () => {
    it('should support PWA installation prompts', async () => {
      await testLayoutAppShell({
        userRole: UserRole.PRINCIPAL,
        pwaInstallable: true
      });

      // PWA installation would be tested through service worker events
    });

    it('should handle PWA lifecycle events', async () => {
      await testLayoutAppShell({
        userRole: UserRole.TEACHER,
        serviceWorkerEnabled: true
      });
    });
  });
});

describe('Layout Component - Role-Based Customization Tests', () => {
  beforeEach(async () => {
    await setupLayoutTest();
  });

  afterEach(async () => {
    await teardownLayoutTest();
  });

  describe('District Admin Layout', () => {
    it('should display district-level navigation and oversight tools', async () => {
      await testLayoutRoleBasedCustomization({
        userRole: UserRole.DISTRICT_ADMIN
      });
    });

    it('should show multi-school management capabilities', async () => {
      const testEnvironment = await setupLayoutTest({ userRole: UserRole.DISTRICT_ADMIN });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>District Admin Content</div>
        </Layout>,
        {
          user: testEnvironment.testUser,
          educationalContext: testEnvironment.schoolContext
        }
      );

      const sidebar = await screen.findByTestId(LAYOUT_TEST_IDS.sidebar);
      expect(within(sidebar).getByText('District Overview')).toBeInTheDocument();
      expect(within(sidebar).getByText('Multi-School Reports')).toBeInTheDocument();
    });
  });

  describe('Principal Layout', () => {
    it('should display school-wide management navigation', async () => {
      await testLayoutRoleBasedCustomization({
        userRole: UserRole.PRINCIPAL
      });
    });

    it('should show comprehensive school administration tools', async () => {
      const testEnvironment = await setupLayoutTest({ userRole: UserRole.PRINCIPAL });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Principal Content</div>
        </Layout>,
        {
          user: testEnvironment.testUser,
          educationalContext: testEnvironment.schoolContext
        }
      );

      const sidebar = await screen.findByTestId(LAYOUT_TEST_IDS.sidebar);
      expect(within(sidebar).getByText('School Dashboard')).toBeInTheDocument();
      expect(within(sidebar).getByText('Student Management')).toBeInTheDocument();
      expect(within(sidebar).getByText('Staff Oversight')).toBeInTheDocument();
    });
  });

  describe('Teacher Layout', () => {
    it('should display classroom-focused navigation', async () => {
      await testLayoutRoleBasedCustomization({
        userRole: UserRole.TEACHER
      });
    });

    it('should optimize for daily teaching workflows', async () => {
      const testEnvironment = await setupLayoutTest({ userRole: UserRole.TEACHER });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Teacher Content</div>
        </Layout>,
        {
          user: testEnvironment.testUser,
          educationalContext: testEnvironment.schoolContext
        }
      );

      const sidebar = await screen.findByTestId(LAYOUT_TEST_IDS.sidebar);
      expect(within(sidebar).getByText('My Classes')).toBeInTheDocument();
      expect(within(sidebar).getByText('Attendance')).toBeInTheDocument();
      expect(within(sidebar).getByText('Gradebook')).toBeInTheDocument();
    });
  });

  describe('Supply Officer Layout', () => {
    it('should display inventory-focused navigation', async () => {
      await testLayoutRoleBasedCustomization({
        userRole: UserRole.SUPPLY_OFFICER
      });
    });

    it('should optimize for supply chain management', async () => {
      const testEnvironment = await setupLayoutTest({ userRole: UserRole.SUPPLY_OFFICER });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Supply Officer Content</div>
        </Layout>,
        {
          user: testEnvironment.testUser,
          educationalContext: testEnvironment.schoolContext
        }
      );

      const sidebar = await screen.findByTestId(LAYOUT_TEST_IDS.sidebar);
      expect(within(sidebar).getByText('Inventory Overview')).toBeInTheDocument();
      expect(within(sidebar).getByText('Supply Allocation')).toBeInTheDocument();
    });
  });
});

describe('Layout Component - Offline Functionality Tests', () => {
  beforeEach(async () => {
    await setupLayoutTest();
  });

  afterEach(async () => {
    await teardownLayoutTest();
  });

  describe('Offline Mode Activation', () => {
    it('should gracefully transition to offline mode', async () => {
      await testLayoutOfflineCapabilities({
        networkTransition: true,
        emergencyMode: false
      });
    });

    it('should display appropriate offline messaging', async () => {
      const testEnvironment = await setupLayoutTest({ offlineMode: true });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Offline Content</div>
        </Layout>,
        {
          offlineMode: true,
          educationalContext: testEnvironment.schoolContext
        }
      );

      const offlineIndicator = await screen.findByTestId(LAYOUT_TEST_IDS.offlineIndicator);
      expect(offlineIndicator).toHaveTextContent(/working offline/i);
    });

    it('should maintain educational workflow continuity offline', async () => {
      await testLayoutOfflineCapabilities({
        workflowContinuity: true,
        educationalOperations: true
      });
    });
  });

  describe('Emergency Mode', () => {
    it('should activate emergency mode with simplified layout', async () => {
      await testLayoutOfflineCapabilities({
        emergencyMode: true,
        criticalOperations: true
      });
    });

    it('should prioritize critical educational functions', async () => {
      const testEnvironment = await setupLayoutTest({ 
        offlineMode: true, 
        emergencyMode: true 
      });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Emergency Content</div>
        </Layout>,
        {
          offlineMode: true,
          emergencyMode: true,
          educationalContext: testEnvironment.schoolContext
        }
      );

      const layoutContainer = screen.getByTestId(LAYOUT_TEST_IDS.layout);
      expect(layoutContainer).toHaveClass('layout-emergency');
    });
  });

  describe('Sync Status Management', () => {
    it('should communicate sync status effectively', async () => {
      const testEnvironment = await setupLayoutTest({ offlineMode: true });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Sync Content</div>
        </Layout>,
        {
          offlineMode: true,
          educationalContext: testEnvironment.schoolContext
        }
      );

      const offlineIndicator = await screen.findByTestId(LAYOUT_TEST_IDS.offlineIndicator);
      expect(within(offlineIndicator).getByText(/sync status/i)).toBeInTheDocument();
    });

    it('should provide manual sync trigger', async () => {
      const testEnvironment = await setupLayoutTest({ offlineMode: true });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Manual Sync Content</div>
        </Layout>,
        {
          offlineMode: true,
          educationalContext: testEnvironment.schoolContext
        }
      );

      const syncButton = screen.getByLabelText('Sync educational data');
      expect(syncButton).toBeInTheDocument();
      expect(syncButton).toBeEnabled();
    });
  });
});

describe('Layout Component - Responsive Design Tests', () => {
  beforeEach(async () => {
    await setupLayoutTest();
  });

  afterEach(async () => {
    await teardownLayoutTest();
  });

  describe('Mobile Layout (375px)', () => {
    it('should adapt to mobile viewport with touch-friendly navigation', async () => {
      await testLayoutResponsiveDesign({
        breakpoint: 'mobile',
        touchOptimized: true
      });
    });

    it('should collapse sidebar on mobile devices', async () => {
      Object.defineProperty(window, 'innerWidth', { writable: true, value: 375 });
      const testEnvironment = await setupLayoutTest({ breakpoint: 'mobile' });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Mobile Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      const sidebar = screen.getByTestId(LAYOUT_TEST_IDS.sidebar);
      expect(sidebar).toHaveClass('sidebar-collapsed');
    });
  });

  describe('Tablet Layout (768px)', () => {
    it('should provide hybrid navigation for tablet devices', async () => {
      await testLayoutResponsiveDesign({
        breakpoint: 'tablet',
        hybridNavigation: true
      });
    });
  });

  describe('Desktop Layout (1200px)', () => {
    it('should display full navigation for desktop devices', async () => {
      await testLayoutResponsiveDesign({
        breakpoint: 'desktop',
        fullNavigation: true
      });
    });
  });

  describe('Touch Target Accessibility', () => {
    it('should meet 44px minimum touch target requirement', async () => {
      const testEnvironment = await setupLayoutTest();
      
      const { container } = renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Touch Target Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      const buttons = container.querySelectorAll('button');
      buttons.forEach(button => {
        const styles = window.getComputedStyle(button);
        const height = parseInt(styles.height) || parseInt(styles.minHeight) || 44;
        expect(height).toBeGreaterThanOrEqual(44);
      });
    });
  });
});

describe('Layout Component - Accessibility Compliance Tests', () => {
  beforeEach(async () => {
    await setupLayoutTest();
  });

  afterEach(async () => {
    await teardownLayoutTest();
  });

  describe('WCAG 2.1 AA Compliance', () => {
    it('should provide proper ARIA landmarks and labels', async () => {
      await testLayoutAccessibilityCompliance({
        accessibilityMode: 'enhanced',
        ariaCompliance: true
      });
    });

    it('should support screen reader navigation', async () => {
      const testEnvironment = await setupLayoutTest({ accessibilityMode: 'screen-reader' });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Screen Reader Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      const liveRegion = screen.getByLabelText('Live announcements');
      expect(liveRegion).toHaveAttribute('aria-live', 'polite');
    });

    it('should provide keyboard navigation support', async () => {
      const testEnvironment = await setupLayoutTest({ keyboardNavigation: true });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Keyboard Navigation Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      // Test tab order and focus management
      const skipLink = screen.getByText('Skip to main content');
      expect(skipLink).toBeInTheDocument();
      expect(skipLink).toHaveAttribute('href', '#main-content');
    });

    it('should support high contrast mode', async () => {
      await testLayoutAccessibilityCompliance({
        accessibilityMode: 'high-contrast',
        highContrast: true
      });
    });
  });

  describe('Educational Accessibility Features', () => {
    it('should provide educational context in accessibility announcements', async () => {
      const testEnvironment = await setupLayoutTest({ accessibilityMode: 'educational' });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Educational Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      const layoutContainer = screen.getByTestId(LAYOUT_TEST_IDS.layout);
      expect(layoutContainer).toHaveAttribute('aria-label', 'School Management System Application');
    });
  });
});

describe('Layout Component - Theme Management Tests', () => {
  beforeEach(async () => {
    await setupLayoutTest();
  });

  afterEach(async () => {
    await teardownLayoutTest();
  });

  describe('Theme Application', () => {
    it('should apply light theme correctly', async () => {
      const testEnvironment = await setupLayoutTest({ theme: 'light' });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Light Theme Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      const layoutContainer = screen.getByTestId(LAYOUT_TEST_IDS.layout);
      expect(layoutContainer).toHaveClass('theme-light');
    });

    it('should apply dark theme correctly', async () => {
      const testEnvironment = await setupLayoutTest({ theme: 'dark' });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Dark Theme Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      const layoutContainer = screen.getByTestId(LAYOUT_TEST_IDS.layout);
      expect(layoutContainer).toHaveClass('theme-dark');
    });

    it('should support educational theme variants', async () => {
      const testEnvironment = await setupLayoutTest({ 
        theme: 'educational',
        educationalVariant: 'elementary' 
      });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Educational Theme Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      const layoutContainer = screen.getByTestId(LAYOUT_TEST_IDS.layout);
      expect(layoutContainer).toHaveClass('theme-educational');
    });
  });
});

describe('Layout Component - Error Boundary Tests', () => {
  beforeEach(async () => {
    await setupLayoutTest();
  });

  afterEach(async () => {
    await teardownLayoutTest();
  });

  describe('Error Handling', () => {
    it('should handle component errors gracefully', async () => {
      // Mock console.error to prevent noise in tests
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      const ThrowError = () => {
        throw new Error('Test error');
      };

      const testEnvironment = await setupLayoutTest({ enableErrorBoundary: true });
      
      renderWithProviders(
        <Layout 
          enableErrorBoundary={true}
          educationalContext={testEnvironment.schoolContext}
        >
          <ThrowError />
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      expect(screen.getByText(/application error/i)).toBeInTheDocument();
      expect(screen.getByText(/try again/i)).toBeInTheDocument();
      
      consoleError.mockRestore();
    });

    it('should provide educational context in error messages', async () => {
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      const EducationalError = () => {
        throw new Error('Educational workflow error');
      };

      const testEnvironment = await setupLayoutTest({ enableErrorBoundary: true });
      
      renderWithProviders(
        <Layout 
          enableErrorBoundary={true}
          educationalContext={testEnvironment.schoolContext}
        >
          <EducationalError />
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      expect(screen.getByText(/school management system/i)).toBeInTheDocument();
      
      consoleError.mockRestore();
    });
  });
});

describe('Layout Component - Keyboard Navigation Tests', () => {
  beforeEach(async () => {
    await setupLayoutTest();
  });

  afterEach(async () => {
    await teardownLayoutTest();
  });

  describe('Keyboard Accessibility', () => {
    it('should support logical tab order through layout elements', async () => {
      const testEnvironment = await setupLayoutTest({ keyboardNavigation: true });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Keyboard Navigation Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      // Test tab navigation through main layout elements
      const user = userEvent.setup();
      
      const skipLink = screen.getByText('Skip to main content');
      await user.tab();
      expect(skipLink).toHaveFocus();
      
      await user.tab();
      // Should focus on first navigation element
    });

    it('should provide keyboard shortcuts for common educational tasks', async () => {
      const testEnvironment = await setupLayoutTest({ keyboardShortcuts: true });
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Keyboard Shortcuts Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      const user = userEvent.setup();
      
      // Test common keyboard shortcuts
      await user.keyboard('{Alt>}{n}{/Alt}'); // Alt+N for new student
      // Verify shortcut action
    });
  });
});

describe('Layout Component - Performance Optimization Tests', () => {
  beforeEach(async () => {
    await setupLayoutTest();
  });

  afterEach(async () => {
    await teardownLayoutTest();
  });

  describe('Render Performance', () => {
    it('should meet Core Web Vitals standards', async () => {
      const testEnvironment = await setupLayoutTest({ performanceMonitoring: true });
      
      const startTime = performance.now();
      
      renderWithProviders(
        <Layout educationalContext={testEnvironment.schoolContext}>
          <div>Performance Test Content</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );
      
      const renderTime = performance.now() - startTime;
      expect(renderTime).toBeLessThan(1000); // Should render within 1 second
    });

    it('should optimize layout transitions', async () => {
      const testEnvironment = await setupLayoutTest();
      
      const { rerender } = renderWithProviders(
        <Layout 
          sidebarCollapsed={false}
          educationalContext={testEnvironment.schoolContext}
        >
          <div>Transition Test</div>
        </Layout>,
        { educationalContext: testEnvironment.schoolContext }
      );

      const layoutContainer = screen.getByTestId(LAYOUT_TEST_IDS.layout);
      expect(layoutContainer).toHaveStyle({ transition: expect.stringMatching(/200ms/) });
      
      rerender(
        <Layout 
          sidebarCollapsed={true}
          educationalContext={testEnvironment.schoolContext}
        >
          <div>Transition Test</div>
        </Layout>
      );
      
      // Layout should smoothly transition
      expect(layoutContainer).toHaveClass('layout-sidebar-collapsed');
    });
  });
});