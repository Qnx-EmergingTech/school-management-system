/**
 * Comprehensive Test Suite for Header Component of School Management System PWA
 * 
 * Tests responsive navigation, role-based access control, offline status indicators, theme switching,
 * user management, and educational context awareness. Validates PWA functionality, accessibility 
 * compliance, mobile-first design, authentication workflows, and FERPA/COPPA educational compliance 
 * in various network conditions and device contexts.
 * 
 * Features:
 * - Complete PWA app shell header testing with offline-first validation
 * - Role-based navigation testing for educational roles (Principal, Teacher, Supply Officer, District Admin)
 * - Offline status communication and sync progress indicator testing
 * - WCAG 2.1 AA accessibility compliance validation with screen reader support
 * - Mobile-first responsive design testing across educational device breakpoints
 * - Educational context awareness and FERPA/COPPA compliance validation
 * - Theme management with accessibility considerations
 * - Notification system integration for educational communications
 * - Service worker integration and PWA-specific functionality
 * 
 * @fileoverview Header component comprehensive test suite
 * @version 1.0.0
 * @compliance WCAG 2.1 AA, FERPA, COPPA
 * @offline-support Full offline-first testing scenarios
 */

// External testing framework imports with educational PWA optimizations
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'; // v14.0.0
import userEvent from '@testing-library/user-event'; // v14.5.0
import { expect } from '@testing-library/jest-dom'; // v6.0.0
import { jest } from 'jest'; // v29.7.0

// Internal component and utility imports for comprehensive educational testing
import { Header } from '../Header';
import { renderWithProviders } from '../../../__tests__/utils/renderWithProviders';
import { setupTestFramework, teardownTestFramework } from '../../../__tests__/setup/testSetup';
import { createTestUser } from '../../../__tests__/setup/testSetup';
import { setupOfflineTestEnvironment } from '../../../__tests__/utils/renderWithProviders';
import { mockStudentsDataset } from '../../../__tests__/fixtures/studentData';

// Type imports for educational role-based testing and authentication
import { UserRole } from '../../../types/auth';
import { BREAKPOINTS } from '../../../constants/config';

// Global test configuration constants for educational PWA testing
const MOCK_SCHOOL_CONTEXT = {
  schoolId: 'TEST_SCHOOL_001',
  schoolName: 'Test Elementary School',
  academicYear: '2024-2025',
  timeZone: 'America/New_York'
};

const HEADER_TEST_IDS = {
  header: 'header-component',
  logo: 'header-logo',
  userMenu: 'user-menu',
  mobileMenu: 'mobile-menu',
  offlineIndicator: 'offline-indicator',
  themeToggle: 'theme-toggle',
  notificationBell: 'notification-bell'
};

const ACCESSIBILITY_TEST_CONFIG = {
  ariaLabels: true,
  keyboardNavigation: true,
  screenReader: true,
  highContrast: true,
  focusManagement: true
};

const MOBILE_VIEWPORT = { width: 375, height: 667 };
const TABLET_VIEWPORT = { width: 768, height: 1024 };
const DESKTOP_VIEWPORT = { width: 1200, height: 800 };

// =============================================================================
// TEST SUITE SETUP AND UTILITIES
// =============================================================================

/**
 * Set up comprehensive test environment for Header component testing including educational context,
 * authentication state, offline capabilities, and responsive design testing with FERPA/COPPA compliance validation.
 */
async function setupHeaderTest(config: {
  userRole?: UserRole;
  isOffline?: boolean;
  viewport?: { width: number; height: number };
  themeMode?: 'light' | 'dark' | 'high-contrast';
  hasNotifications?: boolean;
  schoolContext?: typeof MOCK_SCHOOL_CONTEXT;
}): Promise<{
  user: any;
  mockUser: any;
  container: HTMLElement;
  rerender: any;
}> {
  // Initialize comprehensive test framework with PWA-specific configuration
  await setupTestFramework();
  
  // Create authenticated test user with specified educational role and permissions
  const mockUser = createTestUser({
    role: config.userRole || UserRole.TEACHER,
    schoolId: config.schoolContext?.schoolId || MOCK_SCHOOL_CONTEXT.schoolId,
    permissions: []
  });
  
  // Configure offline test environment if specified
  if (config.isOffline) {
    await setupOfflineTestEnvironment({
      isOnline: false,
      syncQueueSize: 5,
      lastSyncTime: Date.now() - (30 * 60 * 1000) // 30 minutes ago
    });
  }
  
  // Set up viewport for responsive design testing
  if (config.viewport) {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: config.viewport.width
    });
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: config.viewport.height
    });
    window.dispatchEvent(new Event('resize'));
  }
  
  // Configure theme context with accessibility settings
  const themeConfig = {
    mode: config.themeMode || 'light',
    accessibility: ACCESSIBILITY_TEST_CONFIG,
    educationalContext: true
  };
  
  // Set up notification context with educational communication systems
  const notificationConfig = {
    hasUnread: config.hasNotifications || false,
    unreadCount: config.hasNotifications ? Math.floor(Math.random() * 10) + 1 : 0,
    types: ['attendance', 'parent-communication', 'emergency', 'system']
  };
  
  // Render Header component with comprehensive provider setup
  const { container, rerender } = renderWithProviders(
    <Header />,
    {
      preloadedState: {
        auth: {
          user: mockUser,
          isAuthenticated: true,
          token: 'mock-jwt-token',
          permissions: mockUser.permissions
        },
        theme: themeConfig,
        offline: {
          isOnline: !config.isOffline,
          syncStatus: config.isOffline ? 'pending' : 'synced',
          queuedOperations: config.isOffline ? 5 : 0
        },
        notifications: notificationConfig
      },
      initialRoute: '/dashboard',
      schoolContext: config.schoolContext || MOCK_SCHOOL_CONTEXT
    }
  );
  
  // Set up user interaction utilities
  const user = userEvent.setup();
  
  return { user, mockUser, container, rerender };
}

/**
 * Clean up header test environment including all mocks, test data, and browser API restoration
 * after comprehensive testing completion.
 */
async function teardownHeaderTest(): Promise<void> {
  // Clear all educational test data and user sessions from mock providers
  jest.clearAllMocks();
  
  // Reset authentication state and clear role-based permissions
  localStorage.clear();
  sessionStorage.clear();
  
  // Restore browser APIs and PWA service worker mocks to original state
  Object.defineProperty(navigator, 'onLine', {
    writable: true,
    configurable: true,
    value: true
  });
  
  // Reset responsive design viewport and breakpoint mocking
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
  
  // Complete comprehensive test framework cleanup and environment reset
  await teardownTestFramework();
}

// =============================================================================
// MAIN TEST SUITE - HEADER COMPONENT
// =============================================================================

describe('Header Component - Comprehensive PWA Educational Testing', () => {
  // Global test setup and cleanup for consistent educational testing environment
  beforeEach(async () => {
    // Initialize test framework for each test with clean state
    jest.clearAllMocks();
    
    // Setup educational context and compliance mocks
    global.console.warn = jest.fn();
    global.console.error = jest.fn();
  });
  
  afterEach(async () => {
    // Clean up test environment after each test
    await teardownHeaderTest();
  });

  // =============================================================================
  // AUTHENTICATION FUNCTIONALITY TESTS
  // =============================================================================

  describe('Header Component - Authentication Tests', () => {
    /**
     * Test comprehensive authentication functionality in header including login/logout workflows,
     * user profile display, role-based access control, and educational session management with FERPA compliance.
     */
    async function testHeaderAuthentication(scenario: {
      userRole: UserRole;
      sessionState: 'active' | 'expired' | 'invalid';
      educationalContext: typeof MOCK_SCHOOL_CONTEXT;
    }): Promise<void> {
      // Render header component with authenticated user and educational role context
      const { user, mockUser } = await setupHeaderTest({
        userRole: scenario.userRole,
        schoolContext: scenario.educationalContext
      });
      
      // Verify header component renders with proper structure
      const headerElement = screen.getByTestId(HEADER_TEST_IDS.header);
      expect(headerElement).toBeInTheDocument();
      expect(headerElement).toHaveAttribute('role', 'banner');
      
      // Verify user profile display with appropriate educational role information and school context
      const userMenu = screen.getByTestId(HEADER_TEST_IDS.userMenu);
      expect(userMenu).toBeInTheDocument();
      
      // Click user menu to open dropdown
      await user.click(userMenu);
      
      // Verify user information display with educational context
      expect(screen.getByText(mockUser.firstName)).toBeInTheDocument();
      expect(screen.getByText(mockUser.lastName)).toBeInTheDocument();
      expect(screen.getByText(mockUser.role)).toBeInTheDocument();
      expect(screen.getByText(scenario.educationalContext.schoolName)).toBeInTheDocument();
      
      // Test user menu functionality with role-based options and permissions validation
      const profileOption = screen.getByRole('menuitem', { name: /profile/i });
      expect(profileOption).toBeInTheDocument();
      
      const settingsOption = screen.getByRole('menuitem', { name: /settings/i });
      expect(settingsOption).toBeInTheDocument();
      
      // Verify role-specific menu items
      if (scenario.userRole === UserRole.PRINCIPAL || scenario.userRole === UserRole.DISTRICT_ADMIN) {
        expect(screen.getByRole('menuitem', { name: /admin/i })).toBeInTheDocument();
      }
      
      // Test logout functionality
      const logoutOption = screen.getByRole('menuitem', { name: /logout/i });
      expect(logoutOption).toBeInTheDocument();
      
      // Validate logout workflow with educational session cleanup and audit logging
      await user.click(logoutOption);
      
      // Verify logout confirmation dialog
      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /confirm logout/i })).toBeInTheDocument();
      });
      
      const confirmLogout = screen.getByRole('button', { name: /confirm/i });
      await user.click(confirmLogout);
      
      // Verify session cleanup and redirect
      await waitFor(() => {
        expect(window.location.pathname).toBe('/login');
      });
    }

    it('should display authenticated user information for Principal role', async () => {
      await testHeaderAuthentication({
        userRole: UserRole.PRINCIPAL,
        sessionState: 'active',
        educationalContext: MOCK_SCHOOL_CONTEXT
      });
    });

    it('should display authenticated user information for Teacher role', async () => {
      await testHeaderAuthentication({
        userRole: UserRole.TEACHER,
        sessionState: 'active',
        educationalContext: MOCK_SCHOOL_CONTEXT
      });
    });

    it('should handle session timeout with educational grace periods', async () => {
      const { user } = await setupHeaderTest({
        userRole: UserRole.TEACHER
      });
      
      // Simulate session timeout
      const sessionExpiredEvent = new CustomEvent('session-expired', {
        detail: { gracePeriod: 300000 } // 5 minutes
      });
      window.dispatchEvent(sessionExpiredEvent);
      
      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /session expiring/i })).toBeInTheDocument();
      });
      
      // Test session extension
      const extendButton = screen.getByRole('button', { name: /extend session/i });
      await user.click(extendButton);
      
      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: /session expiring/i })).not.toBeInTheDocument();
      });
    });

    it('should validate FERPA compliance in user information display', async () => {
      await setupHeaderTest({
        userRole: UserRole.TEACHER
      });
      
      const userMenu = screen.getByTestId(HEADER_TEST_IDS.userMenu);
      await userEvent.click(userMenu);
      
      // Verify that sensitive student information is not displayed in header
      expect(screen.queryByText(/student/i)).not.toBeInTheDocument();
      
      // Verify proper data access logging
      expect(global.console.log).toHaveBeenCalledWith(
        expect.stringContaining('User menu accessed')
      );
    });
  });

  // =============================================================================
  // RESPONSIVE DESIGN TESTS
  // =============================================================================

  describe('Header Component - Responsive Design Tests', () => {
    /**
     * Test mobile-first responsive design implementation across educational device breakpoints
     * including touch navigation, hamburger menu functionality, and adaptive layout optimization.
     */
    async function testHeaderResponsiveDesign(config: {
      viewport: { width: number; height: number };
      deviceType: 'mobile' | 'tablet' | 'desktop';
      touchEnabled: boolean;
    }): Promise<void> {
      const { user } = await setupHeaderTest({
        viewport: config.viewport,
        userRole: UserRole.TEACHER
      });
      
      const headerElement = screen.getByTestId(HEADER_TEST_IDS.header);
      
      if (config.deviceType === 'mobile') {
        // Test mobile viewport with hamburger menu and touch-friendly navigation
        const mobileMenu = screen.getByTestId(HEADER_TEST_IDS.mobileMenu);
        expect(mobileMenu).toBeInTheDocument();
        
        // Verify hamburger menu button is visible and accessible
        const hamburgerButton = within(mobileMenu).getByRole('button', { name: /menu/i });
        expect(hamburgerButton).toBeInTheDocument();
        expect(hamburgerButton).toHaveAttribute('aria-expanded', 'false');
        
        // Test hamburger menu functionality
        await user.click(hamburgerButton);
        
        await waitFor(() => {
          expect(hamburgerButton).toHaveAttribute('aria-expanded', 'true');
        });
        
        // Verify mobile menu slides out
        const navigationMenu = screen.getByRole('navigation', { name: /main navigation/i });
        expect(navigationMenu).toBeVisible();
        
        // Test touch target sizes meet educational accessibility standards (44px minimum)
        const menuItems = screen.getAllByRole('menuitem');
        menuItems.forEach(item => {
          const rect = item.getBoundingClientRect();
          expect(Math.min(rect.width, rect.height)).toBeGreaterThanOrEqual(44);
        });
        
      } else if (config.deviceType === 'tablet') {
        // Validate tablet viewport with hybrid navigation
        expect(headerElement).toHaveClass('tablet-layout');
        
        // Verify tablet-optimized navigation
        const navigationItems = screen.getAllByRole('link');
        expect(navigationItems.length).toBeGreaterThan(3);
        
      } else {
        // Test desktop viewport with full navigation bar
        expect(headerElement).toHaveClass('desktop-layout');
        
        // Verify full desktop navigation is visible
        const desktopNav = screen.getByRole('navigation', { name: /main navigation/i });
        expect(desktopNav).toBeVisible();
        
        // Verify all navigation items are displayed
        expect(screen.getByRole('link', { name: /dashboard/i })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /students/i })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /attendance/i })).toBeInTheDocument();
      }
      
      // Test responsive typography and educational logo display
      const logo = screen.getByTestId(HEADER_TEST_IDS.logo);
      expect(logo).toBeInTheDocument();
      
      const logoImage = within(logo).getByRole('img');
      expect(logoImage).toHaveAttribute('alt', expect.stringContaining('school'));
    }

    it('should adapt to mobile viewport (375px) with hamburger menu', async () => {
      await testHeaderResponsiveDesign({
        viewport: MOBILE_VIEWPORT,
        deviceType: 'mobile',
        touchEnabled: true
      });
    });

    it('should adapt to tablet viewport (768px) with hybrid navigation', async () => {
      await testHeaderResponsiveDesign({
        viewport: TABLET_VIEWPORT,
        deviceType: 'tablet',
        touchEnabled: true
      });
    });

    it('should adapt to desktop viewport (1200px) with full navigation', async () => {
      await testHeaderResponsiveDesign({
        viewport: DESKTOP_VIEWPORT,
        deviceType: 'desktop',
        touchEnabled: false
      });
    });

    it('should handle orientation changes with educational workflow continuity', async () => {
      const { rerender } = await setupHeaderTest({
        viewport: MOBILE_VIEWPORT
      });
      
      // Initial portrait orientation
      expect(screen.getByTestId(HEADER_TEST_IDS.mobileMenu)).toBeInTheDocument();
      
      // Simulate orientation change to landscape
      Object.defineProperty(window, 'innerWidth', { value: 667 });
      Object.defineProperty(window, 'innerHeight', { value: 375 });
      window.dispatchEvent(new Event('orientationchange'));
      
      // Rerender and verify adaptation
      rerender(<Header />);
      
      await waitFor(() => {
        expect(screen.getByTestId(HEADER_TEST_IDS.header)).toHaveClass('landscape');
      });
    });

    it('should maintain educational content readability across breakpoints', async () => {
      const viewports = [MOBILE_VIEWPORT, TABLET_VIEWPORT, DESKTOP_VIEWPORT];
      
      for (const viewport of viewports) {
        const { container } = await setupHeaderTest({ viewport });
        
        // Verify minimum font sizes for educational content
        const textElements = container.querySelectorAll('*');
        textElements.forEach(element => {
          const styles = window.getComputedStyle(element);
          const fontSize = parseFloat(styles.fontSize);
          if (fontSize > 0) {
            expect(fontSize).toBeGreaterThanOrEqual(14); // Minimum educational readability
          }
        });
        
        await teardownHeaderTest();
      }
    });
  });

  // =============================================================================
  // OFFLINE FUNCTIONALITY TESTS
  // =============================================================================

  describe('Header Component - Offline Functionality Tests', () => {
    /**
     * Test comprehensive offline-first functionality including network status indicators,
     * sync progress display, manual sync triggers, and educational workflow continuity.
     */
    async function testHeaderOfflineCapabilities(scenario: {
      networkCondition: 'online' | 'offline' | 'poor-connection';
      syncStatus: 'synced' | 'pending' | 'conflict' | 'error';
      queuedOperations: number;
    }): Promise<void> {
      const { user } = await setupHeaderTest({
        isOffline: scenario.networkCondition !== 'online',
        userRole: UserRole.PRINCIPAL
      });
      
      if (scenario.networkCondition === 'offline') {
        // Simulate network disconnection and verify offline indicator display
        Object.defineProperty(navigator, 'onLine', { value: false, writable: true });
        window.dispatchEvent(new Event('offline'));
        
        await waitFor(() => {
          const offlineIndicator = screen.getByTestId(HEADER_TEST_IDS.offlineIndicator);
          expect(offlineIndicator).toBeInTheDocument();
          expect(offlineIndicator).toHaveTextContent(/offline/i);
          expect(offlineIndicator).toHaveAttribute('aria-label', expect.stringContaining('offline'));
        });
        
        // Verify offline educational messaging
        expect(screen.getByText(/continuing school operations offline/i)).toBeInTheDocument();
        
        // Test sync status indicator with progress display
        if (scenario.queuedOperations > 0) {
          expect(screen.getByText(new RegExp(`${scenario.queuedOperations}.*operations.*pending`, 'i'))).toBeInTheDocument();
        }
        
        // Test manual sync trigger functionality
        const syncButton = screen.getByRole('button', { name: /sync now/i });
        expect(syncButton).toBeInTheDocument();
        expect(syncButton).toBeDisabled(); // Should be disabled when offline
        
      } else if (scenario.networkCondition === 'poor-connection') {
        // Test poor connection handling
        const connectionIndicator = screen.getByTestId('connection-quality');
        expect(connectionIndicator).toHaveTextContent(/slow connection/i);
        
      } else {
        // Test online status
        const onlineIndicator = screen.queryByTestId(HEADER_TEST_IDS.offlineIndicator);
        expect(onlineIndicator).not.toBeInTheDocument();
      }
      
      // Test sync conflict indicator
      if (scenario.syncStatus === 'conflict') {
        const conflictIndicator = screen.getByTestId('sync-conflict');
        expect(conflictIndicator).toBeInTheDocument();
        expect(conflictIndicator).toHaveAttribute('aria-label', expect.stringContaining('conflicts'));
        
        // Test conflict resolution guidance
        await user.click(conflictIndicator);
        expect(screen.getByText(/resolve conflicts/i)).toBeInTheDocument();
      }
    }

    it('should display offline indicator with educational messaging when disconnected', async () => {
      await testHeaderOfflineCapabilities({
        networkCondition: 'offline',
        syncStatus: 'pending',
        queuedOperations: 5
      });
    });

    it('should show sync progress with educational context awareness', async () => {
      await testHeaderOfflineCapabilities({
        networkCondition: 'offline',
        syncStatus: 'pending',
        queuedOperations: 12
      });
    });

    it('should handle network restoration with automatic sync resumption', async () => {
      const { user } = await setupHeaderTest({
        isOffline: true,
        userRole: UserRole.TEACHER
      });
      
      // Start offline
      expect(screen.getByTestId(HEADER_TEST_IDS.offlineIndicator)).toBeInTheDocument();
      
      // Simulate network restoration
      Object.defineProperty(navigator, 'onLine', { value: true, writable: true });
      window.dispatchEvent(new Event('online'));
      
      // Verify sync resumption
      await waitFor(() => {
        expect(screen.getByTestId('sync-progress')).toBeInTheDocument();
      });
      
      await waitFor(() => {
        expect(screen.queryByTestId(HEADER_TEST_IDS.offlineIndicator)).not.toBeInTheDocument();
      }, { timeout: 5000 });
    });

    it('should activate emergency mode for critical educational operations', async () => {
      const { user } = await setupHeaderTest({
        isOffline: true,
        userRole: UserRole.PRINCIPAL
      });
      
      // Simulate emergency mode activation
      const emergencyEvent = new CustomEvent('emergency-mode', {
        detail: { type: 'severe-weather', priority: 'critical' }
      });
      window.dispatchEvent(emergencyEvent);
      
      await waitFor(() => {
        expect(screen.getByTestId('emergency-mode-indicator')).toBeInTheDocument();
      });
      
      // Verify emergency operations are highlighted
      expect(screen.getByText(/emergency operations active/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /emergency notifications/i })).toBeInTheDocument();
    });

    it('should maintain 30-day offline operation capability', async () => {
      await setupHeaderTest({
        isOffline: true,
        userRole: UserRole.SUPPLY_OFFICER
      });
      
      // Simulate extended offline period (30 days)
      const extendedOfflineData = {
        offlineDuration: 30 * 24 * 60 * 60 * 1000, // 30 days in milliseconds
        queuedOperations: 247,
        lastSyncAttempt: Date.now() - (30 * 24 * 60 * 60 * 1000)
      };
      
      // Verify system continues to function
      expect(screen.getByTestId(HEADER_TEST_IDS.header)).toBeInTheDocument();
      expect(screen.getByText(/30 days offline/i)).toBeInTheDocument();
      expect(screen.getByText(/247.*operations.*queued/i)).toBeInTheDocument();
    });
  });

  // =============================================================================
  // ACCESSIBILITY COMPLIANCE TESTS
  // =============================================================================

  describe('Header Component - Accessibility Tests', () => {
    /**
     * Test comprehensive accessibility compliance including WCAG 2.1 AA validation, screen reader support,
     * keyboard navigation, high contrast mode, and educational context announcements.
     */
    async function testHeaderAccessibility(config: {
      assistiveTechnology: 'screen-reader' | 'keyboard' | 'voice-control';
      visualMode: 'normal' | 'high-contrast' | 'dark';
      fontSize: 'normal' | 'large' | 'extra-large';
    }): Promise<void> {
      const { user } = await setupHeaderTest({
        themeMode: config.visualMode === 'high-contrast' ? 'high-contrast' : config.visualMode,
        userRole: UserRole.TEACHER
      });
      
      const headerElement = screen.getByTestId(HEADER_TEST_IDS.header);
      
      // Test screen reader navigation with proper ARIA labels
      if (config.assistiveTechnology === 'screen-reader') {
        // Verify proper landmark roles
        expect(headerElement).toHaveAttribute('role', 'banner');
        
        // Test navigation landmarks
        const navigation = screen.getByRole('navigation', { name: /main navigation/i });
        expect(navigation).toBeInTheDocument();
        
        // Verify ARIA labels for educational context
        const logo = screen.getByTestId(HEADER_TEST_IDS.logo);
        expect(logo).toHaveAttribute('aria-label', expect.stringContaining('school'));
        
        // Test user menu accessibility
        const userMenu = screen.getByTestId(HEADER_TEST_IDS.userMenu);
        expect(userMenu).toHaveAttribute('aria-haspopup', 'menu');
        expect(userMenu).toHaveAttribute('aria-expanded', 'false');
        
        await user.click(userMenu);
        await waitFor(() => {
          expect(userMenu).toHaveAttribute('aria-expanded', 'true');
        });
        
        // Verify menu items have proper roles and labels
        const menuItems = screen.getAllByRole('menuitem');
        menuItems.forEach(item => {
          expect(item).toHaveAttribute('role', 'menuitem');
          expect(item).toHaveAccessibleName();
        });
      }
      
      // Test keyboard navigation with logical tab order
      if (config.assistiveTechnology === 'keyboard') {
        // Test tab navigation through header elements
        const focusableElements = [
          screen.getByTestId(HEADER_TEST_IDS.logo),
          screen.getByRole('link', { name: /dashboard/i }),
          screen.getByTestId(HEADER_TEST_IDS.themeToggle),
          screen.getByTestId(HEADER_TEST_IDS.notificationBell),
          screen.getByTestId(HEADER_TEST_IDS.userMenu)
        ];
        
        // Verify logical tab order
        focusableElements[0].focus();
        expect(focusableElements[0]).toHaveFocus();
        
        for (let i = 1; i < focusableElements.length; i++) {
          await user.tab();
          expect(focusableElements[i]).toHaveFocus();
        }
        
        // Test keyboard activation of user menu
        const userMenu = screen.getByTestId(HEADER_TEST_IDS.userMenu);
        userMenu.focus();
        await user.keyboard('{Enter}');
        
        await waitFor(() => {
          expect(screen.getByRole('menu')).toBeInTheDocument();
        });
        
        // Test arrow key navigation in menu
        await user.keyboard('{ArrowDown}');
        const firstMenuItem = screen.getAllByRole('menuitem')[0];
        expect(firstMenuItem).toHaveFocus();
      }
      
      // Test high contrast mode with 4.5:1 minimum contrast ratio
      if (config.visualMode === 'high-contrast') {
        const computedStyles = window.getComputedStyle(headerElement);
        const backgroundColor = computedStyles.backgroundColor;
        const textColor = computedStyles.color;
        
        // Verify high contrast colors are applied
        expect(backgroundColor).toBe('rgb(0, 0, 0)'); // Black background
        expect(textColor).toBe('rgb(255, 255, 255)'); // White text
      }
      
      // Test focus management with visible focus indicators
      const focusableElements = screen.getAllByRole('button');
      for (const element of focusableElements) {
        element.focus();
        expect(element).toHaveFocus();
        
        const styles = window.getComputedStyle(element);
        // Verify focus indicator is visible
        expect(styles.outline).not.toBe('none');
        expect(styles.outlineWidth).not.toBe('0px');
      }
    }

    it('should support screen reader navigation with educational context announcements', async () => {
      await testHeaderAccessibility({
        assistiveTechnology: 'screen-reader',
        visualMode: 'normal',
        fontSize: 'normal'
      });
    });

    it('should provide keyboard navigation with logical tab order', async () => {
      await testHeaderAccessibility({
        assistiveTechnology: 'keyboard',
        visualMode: 'normal',
        fontSize: 'normal'
      });
    });

    it('should support high contrast mode with 4.5:1 contrast ratio', async () => {
      await testHeaderAccessibility({
        assistiveTechnology: 'screen-reader',
        visualMode: 'high-contrast',
        fontSize: 'normal'
      });
    });

    it('should maintain accessibility with 200% font scaling', async () => {
      // Simulate 200% font scaling
      document.documentElement.style.fontSize = '32px'; // 200% of 16px
      
      await setupHeaderTest({
        userRole: UserRole.PRINCIPAL
      });
      
      const headerElement = screen.getByTestId(HEADER_TEST_IDS.header);
      
      // Verify header maintains structure with larger fonts
      expect(headerElement).toBeInTheDocument();
      
      // Verify text remains readable and doesn't overflow
      const textElements = headerElement.querySelectorAll('*');
      textElements.forEach(element => {
        const styles = window.getComputedStyle(element);
        expect(styles.overflow).not.toBe('hidden');
      });
      
      // Reset font size
      document.documentElement.style.fontSize = '16px';
    });

    it('should provide color-independent information display', async () => {
      await setupHeaderTest({
        isOffline: true,
        userRole: UserRole.TEACHER
      });
      
      // Verify offline status is communicated through multiple channels
      const offlineIndicator = screen.getByTestId(HEADER_TEST_IDS.offlineIndicator);
      
      // Should have text content
      expect(offlineIndicator).toHaveTextContent(/offline/i);
      
      // Should have ARIA label
      expect(offlineIndicator).toHaveAttribute('aria-label', expect.stringContaining('offline'));
      
      // Should have visual icon or symbol beyond color
      expect(offlineIndicator).toHaveAttribute('aria-describedby');
    });
  });

  // =============================================================================
  // ROLE-BASED ACCESS CONTROL TESTS
  // =============================================================================

  describe('Header Component - Role-Based Access Tests', () => {
    /**
     * Test role-based access control implementation for educational roles including
     * District Admin, Principal, Teacher, and Supply Officer with appropriate navigation customization.
     */
    async function testHeaderRoleBasedAccess(scenario: {
      userRole: UserRole;
      expectedNavigation: string[];
      restrictedFeatures: string[];
      permissionLevel: 'full' | 'limited' | 'restricted';
    }): Promise<void> {
      const { user } = await setupHeaderTest({
        userRole: scenario.userRole
      });
      
      // Test role-based navigation customization
      scenario.expectedNavigation.forEach(navItem => {
        expect(screen.getByRole('link', { name: new RegExp(navItem, 'i') })).toBeInTheDocument();
      });
      
      // Verify restricted features are not accessible
      scenario.restrictedFeatures.forEach(feature => {
        expect(screen.queryByRole('link', { name: new RegExp(feature, 'i') })).not.toBeInTheDocument();
      });
      
      // Test user menu with role-specific options
      const userMenu = screen.getByTestId(HEADER_TEST_IDS.userMenu);
      await user.click(userMenu);
      
      // Verify role-based menu customization
      if (scenario.userRole === UserRole.DISTRICT_ADMIN) {
        expect(screen.getByRole('menuitem', { name: /district oversight/i })).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: /multi-school reports/i })).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: /policy management/i })).toBeInTheDocument();
      } else if (scenario.userRole === UserRole.PRINCIPAL) {
        expect(screen.getByRole('menuitem', { name: /school administration/i })).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: /staff management/i })).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: /enrollment/i })).toBeInTheDocument();
      } else if (scenario.userRole === UserRole.TEACHER) {
        expect(screen.getByRole('menuitem', { name: /my classes/i })).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: /gradebook/i })).toBeInTheDocument();
        expect(screen.queryByRole('menuitem', { name: /administration/i })).not.toBeInTheDocument();
      } else if (scenario.userRole === UserRole.SUPPLY_OFFICER) {
        expect(screen.getByRole('menuitem', { name: /inventory/i })).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: /supply requests/i })).toBeInTheDocument();
        expect(screen.queryByRole('menuitem', { name: /student records/i })).not.toBeInTheDocument();
      }
    }

    it('should provide full system access for District Admin role', async () => {
      await testHeaderRoleBasedAccess({
        userRole: UserRole.DISTRICT_ADMIN,
        expectedNavigation: ['dashboard', 'schools', 'reports', 'administration'],
        restrictedFeatures: [],
        permissionLevel: 'full'
      });
    });

    it('should show school-wide management navigation for Principal role', async () => {
      await testHeaderRoleBasedAccess({
        userRole: UserRole.PRINCIPAL,
        expectedNavigation: ['dashboard', 'students', 'staff', 'reports'],
        restrictedFeatures: ['district-settings', 'multi-school'],
        permissionLevel: 'full'
      });
    });

    it('should display classroom-focused navigation for Teacher role', async () => {
      await testHeaderRoleBasedAccess({
        userRole: UserRole.TEACHER,
        expectedNavigation: ['dashboard', 'my-classes', 'students', 'attendance'],
        restrictedFeatures: ['administration', 'staff-management', 'enrollment'],
        permissionLevel: 'limited'
      });
    });

    it('should show inventory-centric navigation for Supply Officer role', async () => {
      await testHeaderRoleBasedAccess({
        userRole: UserRole.SUPPLY_OFFICER,
        expectedNavigation: ['dashboard', 'inventory', 'supplies', 'reports'],
        restrictedFeatures: ['student-records', 'staff-management', 'enrollment'],
        permissionLevel: 'limited'
      });
    });

    it('should handle role transition with dynamic navigation updates', async () => {
      const { mockUser, rerender } = await setupHeaderTest({
        userRole: UserRole.TEACHER
      });
      
      // Initial teacher navigation
      expect(screen.getByRole('link', { name: /my classes/i })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /administration/i })).not.toBeInTheDocument();
      
      // Simulate role change to Principal
      const updatedUser = { ...mockUser, role: UserRole.PRINCIPAL };
      
      rerender(
        renderWithProviders(<Header />, {
          preloadedState: {
            auth: {
              user: updatedUser,
              isAuthenticated: true
            }
          }
        }).container
      );
      
      // Verify navigation updates for new role
      await waitFor(() => {
        expect(screen.getByRole('link', { name: /administration/i })).toBeInTheDocument();
      });
    });

    it('should validate RBAC compliance with educational access control', async () => {
      await setupHeaderTest({
        userRole: UserRole.TEACHER
      });
      
      // Attempt to access restricted administrative function
      const adminAttempt = new CustomEvent('unauthorized-access', {
        detail: { 
          resource: 'administration',
          user: UserRole.TEACHER,
          requiredRole: UserRole.PRINCIPAL
        }
      });
      window.dispatchEvent(adminAttempt);
      
      // Verify access is denied and logged
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/access denied/i);
      });
      
      expect(global.console.warn).toHaveBeenCalledWith(
        expect.stringContaining('Unauthorized access attempt')
      );
    });
  });

  // =============================================================================
  // THEME MANAGEMENT TESTS
  // =============================================================================

  describe('Header Component - Theme Management Tests', () => {
    /**
     * Test comprehensive theme management including light/dark mode switching, high contrast
     * accessibility mode, educational theme variants, and design system compliance.
     */
    async function testHeaderThemeManagement(config: {
      initialTheme: 'light' | 'dark' | 'high-contrast';
      targetTheme: 'light' | 'dark' | 'high-contrast';
      accessibilityMode: boolean;
      educationalVariant: 'elementary' | 'middle' | 'high' | 'general';
    }): Promise<void> {
      const { user } = await setupHeaderTest({
        themeMode: config.initialTheme,
        userRole: UserRole.TEACHER
      });
      
      const themeToggle = screen.getByTestId(HEADER_TEST_IDS.themeToggle);
      expect(themeToggle).toBeInTheDocument();
      
      // Test theme toggle functionality
      await user.click(themeToggle);
      
      // Verify theme selection menu
      const themeMenu = screen.getByRole('menu', { name: /theme options/i });
      expect(themeMenu).toBeInTheDocument();
      
      // Test theme switching
      const targetThemeOption = screen.getByRole('menuitem', { 
        name: new RegExp(config.targetTheme.replace('-', ' '), 'i') 
      });
      await user.click(targetThemeOption);
      
      // Verify theme change with smooth transitions
      await waitFor(() => {
        const headerElement = screen.getByTestId(HEADER_TEST_IDS.header);
        expect(headerElement).toHaveClass(`theme-${config.targetTheme}`);
      });
      
      // Test high contrast mode for accessibility compliance
      if (config.targetTheme === 'high-contrast') {
        const headerElement = screen.getByTestId(HEADER_TEST_IDS.header);
        const styles = window.getComputedStyle(headerElement);
        
        // Verify high contrast colors
        expect(styles.backgroundColor).toMatch(/rgb\(0, 0, 0\)/);
        expect(styles.color).toMatch(/rgb\(255, 255, 255\)/);
      }
      
      // Test educational theme variant application
      if (config.educationalVariant !== 'general') {
        const headerElement = screen.getByTestId(HEADER_TEST_IDS.header);
        expect(headerElement).toHaveClass(`education-${config.educationalVariant}`);
      }
      
      // Verify theme persistence across browser sessions
      expect(localStorage.getItem('theme-preference')).toBe(config.targetTheme);
    }

    it('should toggle between light and dark themes with smooth transitions', async () => {
      await testHeaderThemeManagement({
        initialTheme: 'light',
        targetTheme: 'dark',
        accessibilityMode: false,
        educationalVariant: 'general'
      });
    });

    it('should support high contrast mode for accessibility compliance', async () => {
      await testHeaderThemeManagement({
        initialTheme: 'light',
        targetTheme: 'high-contrast',
        accessibilityMode: true,
        educationalVariant: 'general'
      });
    });

    it('should apply educational theme variants for different school levels', async () => {
      await testHeaderThemeManagement({
        initialTheme: 'light',
        targetTheme: 'light',
        accessibilityMode: false,
        educationalVariant: 'elementary'
      });
    });

    it('should persist theme preferences across PWA sessions', async () => {
      // Set initial theme preference
      localStorage.setItem('theme-preference', 'dark');
      
      await setupHeaderTest({
        userRole: UserRole.PRINCIPAL
      });
      
      // Verify theme is restored from localStorage
      const headerElement = screen.getByTestId(HEADER_TEST_IDS.header);
      expect(headerElement).toHaveClass('theme-dark');
    });

    it('should announce theme changes to assistive technologies', async () => {
      const { user } = await setupHeaderTest({
        themeMode: 'light',
        userRole: UserRole.TEACHER
      });
      
      const themeToggle = screen.getByTestId(HEADER_TEST_IDS.themeToggle);
      await user.click(themeToggle);
      
      const darkThemeOption = screen.getByRole('menuitem', { name: /dark theme/i });
      await user.click(darkThemeOption);
      
      // Verify ARIA live region announces theme change
      await waitFor(() => {
        const announcement = screen.getByRole('status', { name: /theme changed/i });
        expect(announcement).toHaveTextContent(/switched to dark theme/i);
      });
    });
  });

  // =============================================================================
  // NOTIFICATION SYSTEM TESTS
  // =============================================================================

  describe('Header Component - Notification System Tests', () => {
    /**
     * Test educational notification system integration including parent-teacher alerts,
     * emergency communications, and role-based notification filtering.
     */
    async function testHeaderNotificationSystem(scenario: {
      notificationTypes: string[];
      priorityLevel: 'low' | 'medium' | 'high' | 'emergency';
      userRole: UserRole;
      unreadCount: number;
    }): Promise<void> {
      const { user } = await setupHeaderTest({
        userRole: scenario.userRole,
        hasNotifications: scenario.unreadCount > 0
      });
      
      const notificationBell = screen.getByTestId(HEADER_TEST_IDS.notificationBell);
      expect(notificationBell).toBeInTheDocument();
      
      // Test notification bell display with unread count
      if (scenario.unreadCount > 0) {
        const badge = within(notificationBell).getByText(scenario.unreadCount.toString());
        expect(badge).toBeInTheDocument();
        expect(badge).toHaveAttribute('aria-label', `${scenario.unreadCount} unread notifications`);
      }
      
      // Test notification panel opening
      await user.click(notificationBell);
      
      const notificationPanel = screen.getByRole('dialog', { name: /notifications/i });
      expect(notificationPanel).toBeInTheDocument();
      
      // Test role-based notification filtering
      const notifications = screen.getAllByRole('listitem');
      
      if (scenario.userRole === UserRole.PRINCIPAL) {
        expect(screen.getByText(/emergency drill scheduled/i)).toBeInTheDocument();
        expect(screen.getByText(/budget approval required/i)).toBeInTheDocument();
      } else if (scenario.userRole === UserRole.TEACHER) {
        expect(screen.getByText(/parent conference request/i)).toBeInTheDocument();
        expect(screen.getByText(/student absent/i)).toBeInTheDocument();
        expect(screen.queryByText(/budget approval/i)).not.toBeInTheDocument();
      }
      
      // Test emergency notification highlighting
      if (scenario.priorityLevel === 'emergency') {
        const emergencyNotification = screen.getByRole('listitem', { 
          name: /emergency/i 
        });
        expect(emergencyNotification).toHaveClass('emergency-priority');
        expect(emergencyNotification).toHaveAttribute('aria-label', 
          expect.stringContaining('emergency')
        );
      }
      
      // Test notification interaction
      const firstNotification = notifications[0];
      await user.click(firstNotification);
      
      // Verify notification details are displayed
      expect(screen.getByRole('dialog', { name: /notification details/i })).toBeInTheDocument();
    }

    it('should display notification count for Principal with administrative alerts', async () => {
      await testHeaderNotificationSystem({
        notificationTypes: ['emergency', 'administrative', 'parent-communication'],
        priorityLevel: 'high',
        userRole: UserRole.PRINCIPAL,
        unreadCount: 7
      });
    });

    it('should filter notifications by role for Teacher', async () => {
      await testHeaderNotificationSystem({
        notificationTypes: ['parent-communication', 'student-absence', 'system'],
        priorityLevel: 'medium',
        userRole: UserRole.TEACHER,
        unreadCount: 3
      });
    });

    it('should highlight emergency notifications with crisis communication', async () => {
      await testHeaderNotificationSystem({
        notificationTypes: ['emergency'],
        priorityLevel: 'emergency',
        userRole: UserRole.PRINCIPAL,
        unreadCount: 1
      });
    });

    it('should persist notifications during offline periods', async () => {
      await setupHeaderTest({
        isOffline: true,
        userRole: UserRole.TEACHER,
        hasNotifications: true
      });
      
      // Verify notifications are still accessible offline
      const notificationBell = screen.getByTestId(HEADER_TEST_IDS.notificationBell);
      expect(notificationBell).toBeInTheDocument();
      
      const badge = within(notificationBell).getByText('3');
      expect(badge).toBeInTheDocument();
      
      // Test offline notification queue
      const user = userEvent.setup();
      await user.click(notificationBell);
      
      expect(screen.getByText(/offline - notifications will sync when online/i)).toBeInTheDocument();
    });

    it('should support notification accessibility with screen reader announcements', async () => {
      await setupHeaderTest({
        userRole: UserRole.PRINCIPAL,
        hasNotifications: true
      });
      
      // Simulate new emergency notification arriving
      const emergencyEvent = new CustomEvent('new-notification', {
        detail: {
          type: 'emergency',
          message: 'Severe weather alert - Early dismissal',
          priority: 'emergency'
        }
      });
      window.dispatchEvent(emergencyEvent);
      
      // Verify ARIA live region announces new notification
      await waitFor(() => {
        const announcement = screen.getByRole('alert');
        expect(announcement).toHaveTextContent(/new emergency notification/i);
      });
    });
  });

  // =============================================================================
  // PWA INTEGRATION TESTS
  // =============================================================================

  describe('Header Component - PWA Integration Tests', () => {
    /**
     * Test Progressive Web Application integration including installation prompts,
     * app-like behavior, service worker status, and PWA-specific educational features.
     */
    async function testHeaderPWAIntegration(config: {
      installationState: 'not-installed' | 'installable' | 'installed';
      serviceWorkerStatus: 'active' | 'inactive' | 'updating';
      standaloneMode: boolean;
      educationalFeatures: string[];
    }): Promise<void> {
      const { user } = await setupHeaderTest({
        userRole: UserRole.PRINCIPAL
      });
      
      // Mock PWA installation state
      if (config.installationState === 'installable') {
        const beforeInstallPromptEvent = new Event('beforeinstallprompt');
        window.dispatchEvent(beforeInstallPromptEvent);
        
        await waitFor(() => {
          const installPrompt = screen.getByRole('button', { name: /install app/i });
          expect(installPrompt).toBeInTheDocument();
        });
      }
      
      // Test service worker status indicator
      const swStatus = screen.getByTestId('service-worker-status');
      expect(swStatus).toBeInTheDocument();
      
      if (config.serviceWorkerStatus === 'updating') {
        expect(swStatus).toHaveTextContent(/updating/i);
        expect(swStatus).toHaveClass('updating');
      } else if (config.serviceWorkerStatus === 'active') {
        expect(swStatus).toHaveTextContent(/ready/i);
        expect(swStatus).toHaveClass('active');
      }
      
      // Test PWA standalone mode header adaptation
      if (config.standaloneMode) {
        const headerElement = screen.getByTestId(HEADER_TEST_IDS.header);
        expect(headerElement).toHaveClass('pwa-standalone');
        
        // Verify native app-like appearance
        expect(headerElement).toHaveStyle({
          paddingTop: expect.stringMatching(/env\(safe-area-inset-top\)/)
        });
      }
      
      // Test background sync status
      const syncIndicator = screen.getByTestId('background-sync-status');
      expect(syncIndicator).toBeInTheDocument();
      
      // Test educational PWA features
      config.educationalFeatures.forEach(feature => {
        const featureElement = screen.getByTestId(`pwa-${feature}`);
        expect(featureElement).toBeInTheDocument();
      });
    }

    it('should display installation prompt with educational context', async () => {
      await testHeaderPWAIntegration({
        installationState: 'installable',
        serviceWorkerStatus: 'active',
        standaloneMode: false,
        educationalFeatures: ['offline-ready', 'push-notifications']
      });
    });

    it('should adapt header for PWA standalone mode', async () => {
      // Mock standalone mode
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: jest.fn().mockImplementation(query => ({
          matches: query === '(display-mode: standalone)',
          media: query,
          onchange: null,
          addListener: jest.fn(),
          removeListener: jest.fn(),
          addEventListener: jest.fn(),
          removeEventListener: jest.fn(),
          dispatchEvent: jest.fn(),
        })),
      });
      
      await testHeaderPWAIntegration({
        installationState: 'installed',
        serviceWorkerStatus: 'active',
        standaloneMode: true,
        educationalFeatures: ['native-appearance', 'safe-area-support']
      });
    });

    it('should show service worker update notifications', async () => {
      await setupHeaderTest({
        userRole: UserRole.TEACHER
      });
      
      // Simulate service worker update
      const swUpdateEvent = new CustomEvent('sw-update-available', {
        detail: { newVersion: '2.1.0', currentVersion: '2.0.5' }
      });
      window.dispatchEvent(swUpdateEvent);
      
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /update available/i })).toBeInTheDocument();
      });
      
      const updateButton = screen.getByRole('button', { name: /update available/i });
      const user = userEvent.setup();
      await user.click(updateButton);
      
      // Verify update confirmation
      expect(screen.getByRole('dialog', { name: /update app/i })).toBeInTheDocument();
    });

    it('should handle PWA performance metrics and optimization', async () => {
      await setupHeaderTest({
        userRole: UserRole.SUPPLY_OFFICER
      });
      
      // Mock PWA performance metrics
      const performanceMetrics = {
        cacheHitRatio: 0.92,
        offlineCapability: true,
        loadTime: 1.2,
        interactionTime: 0.8
      };
      
      // Simulate performance monitoring
      const metricsEvent = new CustomEvent('pwa-metrics', {
        detail: performanceMetrics
      });
      window.dispatchEvent(metricsEvent);
      
      // Verify performance indicators in header
      const perfIndicator = screen.getByTestId('performance-indicator');
      expect(perfIndicator).toHaveAttribute('aria-label', 
        expect.stringContaining('92% cache performance')
      );
    });

    it('should validate PWA compliance scoring with educational requirements', async () => {
      await setupHeaderTest({
        userRole: UserRole.DISTRICT_ADMIN
      });
      
      // Mock PWA compliance audit
      const complianceData = {
        lighthouse: {
          performance: 95,
          accessibility: 98,
          bestPractices: 92,
          seo: 90,
          pwa: 100
        },
        educationalCompliance: {
          ferpa: true,
          coppa: true,
          accessibility: true,
          offlineCapability: true
        }
      };
      
      // Verify compliance indicators
      const complianceIndicator = screen.getByTestId('compliance-indicator');
      expect(complianceIndicator).toBeInTheDocument();
      expect(complianceIndicator).toHaveAttribute('aria-label', 
        expect.stringContaining('PWA compliance: 100%')
      );
    });
  });
});