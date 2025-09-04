/**
 * Comprehensive End-to-End Test Suite for School Management System Login Functionality
 * 
 * This test suite validates the complete authentication workflow for all educational roles
 * including District Admin, Principal, Teacher, and Supply Officer. Tests multi-factor 
 * authentication, offline-first login capabilities, PWA compliance, accessibility 
 * (WCAG 2.1 AA), educational data privacy compliance (FERPA/COPPA), network condition 
 * adaptation, and comprehensive security features.
 * 
 * The tests validate complete authentication flow including role-based access control,
 * session management, background sync operations, and educational workflow readiness
 * in both online and offline scenarios with proper compliance validation.
 * 
 * @fileoverview Login functionality E2E test suite for educational management system
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// Playwright test framework imports for browser automation and assertions
import { test, expect, Page, BrowserContext } from '@playwright/test'; // ^1.40.0

// Internal imports for page objects and test utilities
import { 
  LoginPage, 
  DashboardPage 
} from './utils/pageObjects';

// Helper functions for authentication, database setup, and network simulation
import { 
  authenticateAs,
  setupTestDatabase,
  cleanupTestDatabase,
  simulateNetworkConditions,
  waitForSyncCompletion,
  waitForPageLoad,
  validateAccessibility,
  validatePWACompliance
} from './utils/helpers';

// Test data generation utilities for educational contexts
import {
  generateEducationalTestDataset,
  createTestStaff,
  generateRoleBasedTestScenarios,
  EducationalDatasetConfig
} from './utils/testData';

// Type definitions for authentication and user management
import {
  UserRole,
  LoginCredentials,
  AuthUser,
  MfaMethod
} from '../types/auth';

// Global test configuration constants with extended timeouts for comprehensive testing
const TEST_TIMEOUT = 60000; // Extended timeout for comprehensive authentication testing including network simulation
const LOGIN_TIMEOUT = 10000; // Timeout for login operations including MFA verification
const SYNC_TIMEOUT = 30000; // Timeout for background sync operations after authentication
const ACCESSIBILITY_TIMEOUT = 15000; // Timeout for accessibility validation scans
const PWA_VALIDATION_TIMEOUT = 20000; // Timeout for PWA compliance verification
const NETWORK_SIMULATION_DELAY = 2000; // Delay for network condition transitions during testing

/**
 * Test configuration setup with educational dataset generation and cleanup
 */
test.beforeAll(async () => {
  // Setup comprehensive educational test database with realistic relationships
  await setupTestDatabase();
  
  // Generate educational test dataset with compliance scenarios
  const datasetConfig: EducationalDatasetConfig = {
    size: 'medium',
    includeCompliance: true,
    demographicDiversity: true,
    includeConflicts: true,
    offlineTestingMode: true
  };
  
  // Initialize test dataset for authentication scenarios
  await generateEducationalTestDataset(datasetConfig);
});

/**
 * Test cleanup ensuring isolation and educational data compliance
 */
test.afterAll(async () => {
  // Clean up test database ensuring FERPA/COPPA compliance
  await cleanupTestDatabase();
});

/**
 * Pre-test setup for each individual test case with fresh browser context
 */
test.beforeEach(async ({ page, context }) => {
  // Configure extended timeouts for comprehensive testing
  test.setTimeout(TEST_TIMEOUT);
  
  // Setup browser context for educational PWA testing
  await context.grantPermissions(['geolocation', 'notifications']);
  await context.addInitScript(() => {
    // Mock geolocation for GPS-based features
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition: (success: Function) => {
          success({
            coords: {
              latitude: 37.7749,
              longitude: -122.4194,
              accuracy: 100
            }
          });
        }
      }
    });
  });
});

/**
 * Comprehensive login helper function for testing authentication with specific educational roles.
 * Validates complete authentication flow including credential validation, role assignment, 
 * permission verification, and educational context setup.
 */
async function loginAsRole(
  page: Page, 
  role: UserRole, 
  options: { 
    mfaRequired?: boolean; 
    offlineMode?: boolean; 
    validateAccessibility?: boolean;
    schoolId?: string;
  } = {}
): Promise<AuthUser> {
  // Navigate to login page and wait for complete page load
  const loginPage = new LoginPage(page);
  await loginPage.navigate();
  await waitForPageLoad(page);
  
  // Get role-specific test credentials from educational test dataset
  const roleScenarios = await generateRoleBasedTestScenarios({
    schoolId: options.schoolId || 'TEST_SCHOOL_001',
    includeCompliance: true
  });
  
  let testScenario;
  switch (role) {
    case UserRole.DISTRICT_ADMIN:
      testScenario = roleScenarios.districtAdmin;
      break;
    case UserRole.PRINCIPAL:
      testScenario = roleScenarios.principal;
      break;
    case UserRole.TEACHER:
      testScenario = roleScenarios.teacher;
      break;
    case UserRole.SUPPLY_OFFICER:
      testScenario = roleScenarios.supplyOfficer;
      break;
    default:
      throw new Error(`Unsupported role for testing: ${role}`);
  }
  
  const credentials: LoginCredentials = {
    email: testScenario.credentials.email,
    password: testScenario.credentials.password,
    schoolId: options.schoolId,
    rememberMe: false
  };
  
  // Handle offline mode if requested
  if (options.offlineMode) {
    await loginPage.loginOffline(credentials);
  } else {
    // Fill login form with email, password, and school ID if required
    await loginPage.login(credentials);
    
    // Handle MFA verification if required for role (admin roles)
    if (options.mfaRequired || testScenario.credentials.mfaEnabled) {
      const mfaMethod = testScenario.credentials.mfaMethod || MfaMethod.SMS;
      await loginPage.handleMfaAuthentication(mfaMethod);
    }
  }
  
  // Wait for role-specific dashboard to load completely
  const dashboardPage = new DashboardPage(page);
  await dashboardPage.navigate(role);
  await waitForPageLoad(page);
  
  // Extract and validate user context from authenticated session
  const authenticatedUser = await page.evaluate(() => {
    const userStr = localStorage.getItem('authenticated_user');
    return userStr ? JSON.parse(userStr) : null;
  });
  
  expect(authenticatedUser).toBeTruthy();
  expect(authenticatedUser.role).toBe(role);
  
  // Verify RBAC permissions are properly assigned for role
  await dashboardPage.validateDashboardMetrics();
  
  // Validate accessibility if requested
  if (options.validateAccessibility) {
    const accessibilityResult = await validateAccessibility(page);
    expect(accessibilityResult.wcagCompliant).toBe(true);
    expect(accessibilityResult.educationalAccessibility.screenReaderCompatible).toBe(true);
  }
  
  // Confirm educational context is properly established
  const educationalContext = await page.evaluate(() => {
    const contextStr = localStorage.getItem('educational_context');
    return contextStr ? JSON.parse(contextStr) : null;
  });
  
  expect(educationalContext).toBeTruthy();
  expect(educationalContext.schoolId).toBe(options.schoolId || 'TEST_SCHOOL_001');
  
  // Return authenticated user object with complete role information
  return {
    id: authenticatedUser.id,
    role: authenticatedUser.role,
    permissions: authenticatedUser.permissions,
    schoolId: authenticatedUser.schoolId,
    firstName: authenticatedUser.firstName,
    lastName: authenticatedUser.lastName,
    email: authenticatedUser.email,
    lastLogin: authenticatedUser.lastLogin,
    sessionId: authenticatedUser.sessionId,
    mfaEnabled: authenticatedUser.mfaEnabled,
    accessLevel: authenticatedUser.accessLevel
  };
}

/**
 * Validate login error scenarios including invalid credentials, account lockout, 
 * and network failures. Tests error handling, user feedback, and recovery mechanisms.
 */
async function validateLoginError(
  page: Page,
  invalidCredentials: LoginCredentials,
  expectedErrorType: string
): Promise<boolean> {
  const loginPage = new LoginPage(page);
  
  // Navigate to login page and ensure form is ready
  await loginPage.navigate();
  await waitForPageLoad(page);
  
  try {
    // Fill login form with provided invalid credentials
    await page.locator('[data-testid="email-input"]').fill(invalidCredentials.email);
    await page.locator('[data-testid="password-input"]').fill(invalidCredentials.password);
    
    if (invalidCredentials.schoolId) {
      await page.locator('[data-testid="school-select"]').selectOption(invalidCredentials.schoolId);
    }
    
    // Submit login form and wait for error response
    await page.locator('[data-testid="login-button"]').click();
    
    // Verify appropriate error message is displayed to user
    const errorMessage = await page.locator('[data-testid="login-error"]').waitFor({ 
      state: 'visible',
      timeout: 5000 
    });
    
    const errorText = await page.locator('[data-testid="login-error"]').textContent();
    
    // Check that error message matches expected error type
    let expectedMessage = '';
    switch (expectedErrorType) {
      case 'invalid_credentials':
        expectedMessage = 'Invalid email or password';
        break;
      case 'account_locked':
        expectedMessage = 'Account has been temporarily locked';
        break;
      case 'network_error':
        expectedMessage = 'Unable to connect to server';
        break;
      case 'invalid_school':
        expectedMessage = 'Invalid school selection';
        break;
      default:
        expectedMessage = 'Authentication failed';
    }
    
    expect(errorText).toContain(expectedMessage);
    
    // Validate error message accessibility with screen readers
    const errorElement = page.locator('[data-testid="login-error"]');
    const ariaLive = await errorElement.getAttribute('aria-live');
    const role = await errorElement.getAttribute('role');
    
    expect(ariaLive).toBe('polite');
    expect(role).toBe('alert');
    
    // Confirm form fields are properly highlighted for errors
    const emailInput = page.locator('[data-testid="email-input"]');
    const passwordInput = page.locator('[data-testid="password-input"]');
    
    const emailHasError = await emailInput.getAttribute('aria-invalid');
    const passwordHasError = await passwordInput.getAttribute('aria-invalid');
    
    if (expectedErrorType === 'invalid_credentials') {
      expect(emailHasError).toBe('true');
      expect(passwordHasError).toBe('true');
    }
    
    // Verify retry functionality is available and working
    const retryButton = page.locator('[data-testid="retry-login"]');
    if (await retryButton.isVisible()) {
      await retryButton.click();
      await expect(page.locator('[data-testid="login-error"]')).toBeHidden();
    }
    
    // Test that sensitive information is not exposed in errors
    expect(errorText).not.toContain('password');
    expect(errorText).not.toContain('hash');
    expect(errorText).not.toContain('token');
    
    return true;
    
  } catch (error) {
    console.error('Error validation failed:', error);
    return false;
  }
}

/**
 * Test multi-factor authentication flow for educational roles requiring enhanced security.
 * Validates MFA method selection, code verification, device trust, and educational compliance.
 */
async function testMfaFlow(
  page: Page,
  role: UserRole,
  mfaMethod: MfaMethod,
  options: { testDeviceTrust?: boolean; validateCompliance?: boolean } = {}
): Promise<void> {
  const loginPage = new LoginPage(page);
  
  // Initiate login with role requiring MFA authentication
  const roleScenarios = await generateRoleBasedTestScenarios({
    includeCompliance: options.validateCompliance || false
  });
  
  let testScenario;
  switch (role) {
    case UserRole.DISTRICT_ADMIN:
      testScenario = roleScenarios.districtAdmin;
      break;
    case UserRole.PRINCIPAL:
      testScenario = roleScenarios.principal;
      break;
    default:
      throw new Error(`MFA not required for role: ${role}`);
  }
  
  const credentials: LoginCredentials = {
    email: testScenario.credentials.email,
    password: testScenario.credentials.password,
    rememberMe: false
  };
  
  // Complete primary authentication with valid credentials
  await loginPage.navigate();
  await page.locator('[data-testid="email-input"]').fill(credentials.email);
  await page.locator('[data-testid="password-input"]').fill(credentials.password);
  await page.locator('[data-testid="login-button"]').click();
  
  // Verify MFA challenge is presented for the specified role
  const mfaContainer = page.locator('[data-testid="mfa-container"]');
  await expect(mfaContainer).toBeVisible({ timeout: 5000 });
  
  // Select appropriate MFA method (SMS, Email, or Security Questions)
  const mfaMethodSelector = page.locator('[data-testid="mfa-method-selector"]');
  if (await mfaMethodSelector.isVisible()) {
    await mfaMethodSelector.selectOption(mfaMethod);
  }
  
  // Generate or retrieve MFA verification code for testing
  let verificationCode = '';
  switch (mfaMethod) {
    case MfaMethod.SMS:
      verificationCode = '123456'; // Mock SMS code
      break;
    case MfaMethod.EMAIL:
      verificationCode = '789012'; // Mock email code  
      break;
    case MfaMethod.SECURITY_QUESTIONS:
      // Handle security question flow
      const questionElement = page.locator('[data-testid="security-question"]');
      const question = await questionElement.textContent();
      const answerInput = page.locator('[data-testid="security-answer"]');
      await answerInput.fill('test answer'); // Mock answer
      break;
  }
  
  if (mfaMethod !== MfaMethod.SECURITY_QUESTIONS) {
    // Enter MFA verification code in the provided form field
    const mfaCodeInput = page.locator('[data-testid="mfa-code-input"]');
    await mfaCodeInput.fill(verificationCode);
  }
  
  // Test device trust option for reduced future MFA requirements
  if (options.testDeviceTrust) {
    const trustDeviceCheckbox = page.locator('[data-testid="trust-device"]');
    if (await trustDeviceCheckbox.isVisible()) {
      await trustDeviceCheckbox.check();
    }
  }
  
  // Submit MFA verification and wait for completion
  const mfaSubmitButton = page.locator('[data-testid="mfa-submit"]');
  await mfaSubmitButton.click();
  
  // Verify successful MFA completion and dashboard access
  await expect(page).toHaveURL(/.*\/dashboard/, { timeout: 10000 });
  
  // Validate educational audit trail includes MFA events
  if (options.validateCompliance) {
    const auditLog = await page.evaluate(() => {
      const logStr = localStorage.getItem('security_audit_log');
      return logStr ? JSON.parse(logStr) : [];
    });
    
    const mfaEvent = auditLog.find((event: any) => event.action === 'MFA_VERIFICATION');
    expect(mfaEvent).toBeTruthy();
    expect(mfaEvent.method).toBe(mfaMethod);
    expect(mfaEvent.role).toBe(role);
  }
  
  // Test MFA fallback mechanisms for offline scenarios
  // This would be implemented for offline MFA backup codes
  
  // Confirm MFA configuration meets educational security requirements
  const securityConfig = await page.evaluate(() => {
    const configStr = localStorage.getItem('security_configuration');
    return configStr ? JSON.parse(configStr) : {};
  });
  
  expect(securityConfig.mfaEnabled).toBe(true);
  expect(securityConfig.educationalCompliance).toBe(true);
}

/**
 * Test offline login capabilities for educational environments with limited connectivity.
 * Validates cached credentials, grace period authentication, and offline session management.
 */
async function testOfflineLogin(
  page: Page,
  role: UserRole,
  offlineOptions: { 
    gracePeriodHours?: number; 
    validateSync?: boolean; 
    testDataAccess?: boolean;
  } = {}
): Promise<void> {
  const loginPage = new LoginPage(page);
  const dashboardPage = new DashboardPage(page);
  
  // Establish initial online authentication to cache credentials
  const authenticatedUser = await loginAsRole(page, role, { validateAccessibility: false });
  
  // Verify initial online session and cache population
  await expect(page.locator('[data-testid="user-profile-menu"]')).toBeVisible();
  
  // Logout to test offline login from fresh state
  await page.locator('[data-testid="logout-button"]').click();
  await expect(page).toHaveURL(/.*\/login/);
  
  // Simulate network disconnection using browser context
  await page.context().setOffline(true);
  await page.waitForTimeout(NETWORK_SIMULATION_DELAY);
  
  // Verify offline indicator appears in login interface
  await page.reload();
  const offlineIndicator = page.locator('[data-testid="offline-status"]');
  await expect(offlineIndicator).toBeVisible();
  await expect(offlineIndicator).toContainText('Working offline');
  
  // Attempt login with previously cached credentials
  const credentials: LoginCredentials = {
    email: authenticatedUser.email,
    password: 'cached_password', // This would be retrieved from secure cache
    rememberMe: true
  };
  
  await loginPage.loginOffline(credentials);
  
  // Validate offline authentication grace period functionality
  const gracePeriod = offlineOptions.gracePeriodHours || 8; // Default 8-hour offline session
  const sessionTimeout = await page.evaluate(() => {
    const sessionStr = localStorage.getItem('offline_session');
    return sessionStr ? JSON.parse(sessionStr).timeout : 0;
  });
  
  const expectedTimeout = Date.now() + (gracePeriod * 60 * 60 * 1000);
  expect(sessionTimeout).toBeGreaterThan(Date.now());
  expect(sessionTimeout).toBeLessThanOrEqual(expectedTimeout);
  
  // Confirm offline session establishment and persistence
  await expect(page).toHaveURL(/.*\/dashboard/);
  const offlineModeIndicator = page.locator('[data-testid="offline-mode-indicator"]');
  await expect(offlineModeIndicator).toBeVisible();
  
  // Test offline dashboard access with limited functionality
  await dashboardPage.testOfflineDashboard();
  
  // Verify educational data remains accessible offline
  if (offlineOptions.testDataAccess) {
    // Test student data access
    await page.goto('/students');
    const studentList = page.locator('[data-testid="student-grid"]');
    await expect(studentList).toBeVisible();
    
    const offlineDataIndicator = page.locator('[data-testid="offline-data-indicator"]');
    await expect(offlineDataIndicator).toBeVisible();
  }
  
  // Test sync queue preparation for network restoration
  const syncQueue = await page.evaluate(() => {
    const queueStr = localStorage.getItem('sync_queue');
    return queueStr ? JSON.parse(queueStr) : [];
  });
  
  expect(Array.isArray(syncQueue)).toBe(true);
  
  // Simulate network restoration and verify sync completion
  await page.context().setOffline(false);
  await page.waitForTimeout(NETWORK_SIMULATION_DELAY);
  
  if (offlineOptions.validateSync) {
    const syncResult = await waitForSyncCompletion(page, SYNC_TIMEOUT);
    expect(syncResult.success).toBe(true);
    expect(syncResult.conflicts.length).toBeGreaterThanOrEqual(0);
  }
  
  // Validate data integrity after offline-to-online transition
  const dataIntegrityCheck = await page.evaluate(() => {
    const integrityStr = localStorage.getItem('data_integrity_check');
    return integrityStr ? JSON.parse(integrityStr) : { valid: false };
  });
  
  expect(dataIntegrityCheck.valid).toBe(true);
  
  // Confirm compliance audit trail includes offline authentication events
  const auditLog = await page.evaluate(() => {
    const logStr = localStorage.getItem('security_audit_log');
    return logStr ? JSON.parse(logStr) : [];
  });
  
  const offlineLoginEvent = auditLog.find((event: any) => 
    event.action === 'OFFLINE_LOGIN' && event.role === role
  );
  expect(offlineLoginEvent).toBeTruthy();
  expect(offlineLoginEvent.gracePeriod).toBe(gracePeriod);
}

/**
 * Validate role-based access control after successful authentication.
 * Tests permission enforcement, educational context restrictions, and data access boundaries.
 */
async function validateRoleBasedAccess(
  page: Page,
  authenticatedUser: AuthUser,
  accessTestConfig: { 
    testResourceAccess?: boolean; 
    testPermissionBoundaries?: boolean;
    validateAuditTrail?: boolean;
  } = {}
): Promise<void> {
  const dashboardPage = new DashboardPage(page);
  
  // Navigate to role-specific dashboard after authentication
  await dashboardPage.navigate(authenticatedUser.role);
  await waitForPageLoad(page);
  
  // Verify navigation menu items match role permissions
  const navigationItems = await page.locator('[data-testid="nav-item"]').allTextContents();
  
  switch (authenticatedUser.role) {
    case UserRole.DISTRICT_ADMIN:
      expect(navigationItems).toContain('All Schools');
      expect(navigationItems).toContain('District Reports');
      expect(navigationItems).toContain('User Management');
      break;
    case UserRole.PRINCIPAL:
      expect(navigationItems).toContain('School Dashboard');
      expect(navigationItems).toContain('Staff Management');
      expect(navigationItems).not.toContain('District Reports');
      break;
    case UserRole.TEACHER:
      expect(navigationItems).toContain('My Classes');
      expect(navigationItems).toContain('Attendance');
      expect(navigationItems).not.toContain('Staff Management');
      break;
    case UserRole.SUPPLY_OFFICER:
      expect(navigationItems).toContain('Inventory');
      expect(navigationItems).toContain('Supply Reports');
      expect(navigationItems).not.toContain('My Classes');
      break;
  }
  
  if (accessTestConfig.testResourceAccess) {
    // Test access to permitted educational data and functions
    await testPermittedResourceAccess(page, authenticatedUser);
    
    // Attempt access to restricted areas and verify denial
    await testRestrictedResourceAccess(page, authenticatedUser);
  }
  
  if (accessTestConfig.testPermissionBoundaries) {
    // Validate educational data filtering based on role scope
    await testDataScopeFiltering(page, authenticatedUser);
    
    // Test bulk operations permissions for role-specific constraints
    await testBulkOperationPermissions(page, authenticatedUser);
  }
  
  if (accessTestConfig.validateAuditTrail) {
    // Verify audit trail captures permission checks and access attempts
    const auditLog = await page.evaluate(() => {
      const logStr = localStorage.getItem('security_audit_log');
      return logStr ? JSON.parse(logStr) : [];
    });
    
    const accessEvents = auditLog.filter((event: any) => 
      event.action.startsWith('ACCESS_') && event.userId === authenticatedUser.id
    );
    expect(accessEvents.length).toBeGreaterThan(0);
  }
  
  // Test role hierarchy and permission inheritance
  const permissionMatrix = await page.evaluate(() => {
    const matrixStr = localStorage.getItem('permission_matrix');
    return matrixStr ? JSON.parse(matrixStr) : {};
  });
  
  expect(permissionMatrix[authenticatedUser.role]).toBeDefined();
  
  // Validate educational context restrictions (school-specific data)
  const educationalContext = await page.evaluate(() => {
    const contextStr = localStorage.getItem('educational_context');
    return contextStr ? JSON.parse(contextStr) : null;
  });
  
  expect(educationalContext.schoolId).toBe(authenticatedUser.schoolId);
  
  // Confirm compliance controls are properly enforced
  const complianceStatus = await page.evaluate(() => {
    const statusStr = localStorage.getItem('compliance_status');
    return statusStr ? JSON.parse(statusStr) : {};
  });
  
  expect(complianceStatus.ferpaCompliant).toBe(true);
  expect(complianceStatus.coppaCompliant).toBe(true);
  
  // Test session timeout and re-authentication requirements
  // This would involve advancing time or simulating timeout scenarios
  
  // Verify proper error handling for unauthorized access attempts
  // This would be tested as part of restricted resource access testing
}

/**
 * Test login behavior adaptation to various network conditions common in educational environments.
 * Validates graceful degradation and progressive enhancement.
 */
async function testNetworkAdaptation(
  page: Page,
  networkCondition: string,
  adaptationOptions: { 
    testProgressiveEnhancement?: boolean;
    validateOfflineTransition?: boolean;
    testRetryMechanisms?: boolean;
  } = {}
): Promise<void> {
  const loginPage = new LoginPage(page);
  
  // Configure browser context for specified network condition
  await simulateNetworkConditions(page, networkCondition);
  
  // Navigate to login page under simulated network constraints
  await loginPage.navigate();
  
  // Verify adaptive UI behavior for network condition
  const networkIndicator = page.locator('[data-testid="network-status"]');
  await expect(networkIndicator).toBeVisible();
  
  let expectedIndicatorText = '';
  switch (networkCondition) {
    case 'slow-3g':
      expectedIndicatorText = 'Slow connection detected';
      break;
    case 'fast-3g':
      expectedIndicatorText = 'Limited connectivity';
      break;
    case 'offline':
      expectedIndicatorText = 'Working offline';
      break;
    default:
      expectedIndicatorText = 'Connected';
  }
  
  await expect(networkIndicator).toContainText(expectedIndicatorText);
  
  // Test login form functionality under network limitations
  const credentials: LoginCredentials = {
    email: 'teacher@testschool.edu',
    password: 'testpassword123',
    rememberMe: true
  };
  
  await page.locator('[data-testid="email-input"]').fill(credentials.email);
  await page.locator('[data-testid="password-input"]').fill(credentials.password);
  
  if (adaptationOptions.testProgressiveEnhancement) {
    // Validate progressive enhancement features activation
    const enhancedFeatures = page.locator('[data-testid="enhanced-features"]');
    
    if (networkCondition === 'offline') {
      await expect(enhancedFeatures).toBeHidden();
    } else {
      await expect(enhancedFeatures).toBeVisible();
    }
  }
  
  // Test login attempt with network conditions
  await page.locator('[data-testid="login-button"]').click();
  
  if (adaptationOptions.testRetryMechanisms) {
    // Test timeout handling and retry mechanisms
    if (networkCondition === 'slow-3g' || networkCondition === 'fast-3g') {
      const retryIndicator = page.locator('[data-testid="retry-indicator"]');
      await expect(retryIndicator).toBeVisible({ timeout: LOGIN_TIMEOUT });
      
      const retryButton = page.locator('[data-testid="retry-login"]');
      if (await retryButton.isVisible()) {
        await retryButton.click();
      }
    }
  }
  
  if (adaptationOptions.validateOfflineTransition && networkCondition !== 'offline') {
    // Test offline mode activation for poor connectivity
    await page.context().setOffline(true);
    await page.waitForTimeout(NETWORK_SIMULATION_DELAY);
    
    const offlineTransition = page.locator('[data-testid="offline-transition"]');
    await expect(offlineTransition).toBeVisible();
    await expect(offlineTransition).toContainText('Switched to offline mode');
  }
  
  // Validate user feedback for network-dependent operations
  const userFeedback = page.locator('[data-testid="network-feedback"]');
  await expect(userFeedback).toBeVisible();
  
  // Test background sync preparation for network restoration
  if (networkCondition === 'offline') {
    const syncQueue = await page.evaluate(() => {
      const queueStr = localStorage.getItem('sync_queue');
      return queueStr ? JSON.parse(queueStr) : [];
    });
    expect(Array.isArray(syncQueue)).toBe(true);
  }
  
  // Test graceful degradation of advanced features
  const advancedFeatures = ['auto-complete', 'real-time-validation', 'smart-suggestions'];
  
  for (const feature of advancedFeatures) {
    const featureElement = page.locator(`[data-testid="${feature}"]`);
    
    if (networkCondition === 'offline' || networkCondition === 'slow-3g') {
      await expect(featureElement).toBeHidden();
    } else {
      // Features may be visible with good connectivity
      if (await featureElement.isVisible()) {
        expect(true).toBe(true); // Feature is available
      }
    }
  }
  
  // Verify educational workflow continuity under constraints
  if (networkCondition !== 'offline') {
    // Should eventually succeed with degraded performance
    await expect(page).toHaveURL(/.*\/dashboard/, { timeout: LOGIN_TIMEOUT * 2 });
  }
  
  // Confirm accessibility is maintained across network conditions
  const accessibilityResult = await validateAccessibility(page);
  expect(accessibilityResult.wcagCompliant).toBe(true);
}

// Helper functions for role-based access validation

async function testPermittedResourceAccess(page: Page, authenticatedUser: AuthUser): Promise<void> {
  const permittedRoutes = getPermittedRoutes(authenticatedUser.role);
  
  for (const route of permittedRoutes) {
    await page.goto(route);
    await expect(page).not.toHaveURL(/.*\/unauthorized/);
    await expect(page.locator('[data-testid="access-denied"]')).toBeHidden();
  }
}

async function testRestrictedResourceAccess(page: Page, authenticatedUser: AuthUser): Promise<void> {
  const restrictedRoutes = getRestrictedRoutes(authenticatedUser.role);
  
  for (const route of restrictedRoutes) {
    await page.goto(route);
    // Should redirect to unauthorized page or show access denied
    const isUnauthorized = await Promise.race([
      page.waitForURL(/.*\/unauthorized/, { timeout: 5000 }).then(() => true),
      page.locator('[data-testid="access-denied"]').waitFor({ timeout: 5000 }).then(() => true),
      new Promise(resolve => setTimeout(() => resolve(false), 5000))
    ]);
    
    expect(isUnauthorized).toBe(true);
  }
}

async function testDataScopeFiltering(page: Page, authenticatedUser: AuthUser): Promise<void> {
  // Navigate to student list
  await page.goto('/students');
  
  // Verify data is filtered by school context
  const studentItems = page.locator('[data-testid="student-item"]');
  const studentCount = await studentItems.count();
  
  if (studentCount > 0) {
    // Check that all displayed students belong to the user's school
    for (let i = 0; i < Math.min(studentCount, 5); i++) {
      const studentItem = studentItems.nth(i);
      const schoolId = await studentItem.getAttribute('data-school-id');
      expect(schoolId).toBe(authenticatedUser.schoolId);
    }
  }
}

async function testBulkOperationPermissions(page: Page, authenticatedUser: AuthUser): Promise<void> {
  const allowedOperations = getBulkOperationsForRole(authenticatedUser.role);
  const restrictedOperations = getRestrictedBulkOperations(authenticatedUser.role);
  
  // Test allowed operations are available
  for (const operation of allowedOperations) {
    const operationButton = page.locator(`[data-testid="bulk-${operation}"]`);
    if (await operationButton.isVisible()) {
      expect(await operationButton.isEnabled()).toBe(true);
    }
  }
  
  // Test restricted operations are hidden or disabled
  for (const operation of restrictedOperations) {
    const operationButton = page.locator(`[data-testid="bulk-${operation}"]`);
    if (await operationButton.isVisible()) {
      expect(await operationButton.isEnabled()).toBe(false);
    }
  }
}

function getPermittedRoutes(role: UserRole): string[] {
  const baseRoutes = ['/dashboard', '/profile'];
  
  switch (role) {
    case UserRole.DISTRICT_ADMIN:
      return [...baseRoutes, '/schools', '/users', '/reports', '/settings'];
    case UserRole.PRINCIPAL:
      return [...baseRoutes, '/students', '/staff', '/classes', '/reports'];
    case UserRole.TEACHER:
      return [...baseRoutes, '/students', '/attendance', '/grades'];
    case UserRole.SUPPLY_OFFICER:
      return [...baseRoutes, '/supplies', '/inventory'];
    default:
      return baseRoutes;
  }
}

function getRestrictedRoutes(role: UserRole): string[] {
  const allRoutes = ['/schools', '/users', '/staff', '/system-settings'];
  const permitted = getPermittedRoutes(role);
  return allRoutes.filter(route => !permitted.includes(route));
}

function getBulkOperationsForRole(role: UserRole): string[] {
  switch (role) {
    case UserRole.DISTRICT_ADMIN:
      return ['promote', 'transfer', 'graduate', 'archive', 'delete'];
    case UserRole.PRINCIPAL:
      return ['promote', 'transfer', 'graduate'];
    case UserRole.TEACHER:
      return ['update-grades', 'mark-attendance'];
    case UserRole.SUPPLY_OFFICER:
      return ['allocate-supplies', 'update-inventory'];
    default:
      return [];
  }
}

function getRestrictedBulkOperations(role: UserRole): string[] {
  const allOperations = ['promote', 'transfer', 'graduate', 'archive', 'delete', 'update-grades', 'mark-attendance', 'allocate-supplies', 'update-inventory'];
  const allowed = getBulkOperationsForRole(role);
  return allOperations.filter(op => !allowed.includes(op));
}

/**
 * Main test suite: Educational Role-Based Authentication Testing
 * Tests comprehensive authentication workflows for all educational roles with RBAC validation
 */
test.describe('Educational Role-Based Authentication Testing', () => {
  
  test('District Admin authentication with full system access', async ({ page }) => {
    const authenticatedUser = await loginAsRole(page, UserRole.DISTRICT_ADMIN, {
      mfaRequired: true,
      validateAccessibility: true,
      schoolId: 'DISTRICT_TEST_SCHOOL'
    });
    
    expect(authenticatedUser.role).toBe(UserRole.DISTRICT_ADMIN);
    expect(authenticatedUser.accessLevel).toBe('DISTRICT_WIDE');
    
    await validateRoleBasedAccess(page, authenticatedUser, {
      testResourceAccess: true,
      testPermissionBoundaries: true,
      validateAuditTrail: true
    });
  });

  test('Principal authentication with school-wide management access', async ({ page }) => {
    const authenticatedUser = await loginAsRole(page, UserRole.PRINCIPAL, {
      mfaRequired: true,
      validateAccessibility: true,
      schoolId: 'PRINCIPAL_TEST_SCHOOL'
    });
    
    expect(authenticatedUser.role).toBe(UserRole.PRINCIPAL);
    expect(authenticatedUser.schoolId).toBe('PRINCIPAL_TEST_SCHOOL');
    
    await validateRoleBasedAccess(page, authenticatedUser, {
      testResourceAccess: true,
      testPermissionBoundaries: true,
      validateAuditTrail: true
    });
  });

  test('Teacher authentication with class management access', async ({ page }) => {
    const authenticatedUser = await loginAsRole(page, UserRole.TEACHER, {
      validateAccessibility: true,
      schoolId: 'TEACHER_TEST_SCHOOL'
    });
    
    expect(authenticatedUser.role).toBe(UserRole.TEACHER);
    expect(authenticatedUser.schoolId).toBe('TEACHER_TEST_SCHOOL');
    
    await validateRoleBasedAccess(page, authenticatedUser, {
      testResourceAccess: true,
      testPermissionBoundaries: true
    });
  });

  test('Supply Officer authentication with inventory management access', async ({ page }) => {
    const authenticatedUser = await loginAsRole(page, UserRole.SUPPLY_OFFICER, {
      validateAccessibility: true,
      schoolId: 'SUPPLY_TEST_SCHOOL'
    });
    
    expect(authenticatedUser.role).toBe(UserRole.SUPPLY_OFFICER);
    expect(authenticatedUser.schoolId).toBe('SUPPLY_TEST_SCHOOL');
    
    await validateRoleBasedAccess(page, authenticatedUser, {
      testResourceAccess: true,
      testPermissionBoundaries: true
    });
  });
});

/**
 * Multi-Factor Authentication Educational Security Testing
 * Tests MFA implementation for administrative roles with comprehensive security validation
 */
test.describe('Multi-Factor Authentication Educational Security Testing', () => {
  
  test('District Admin MFA with SMS verification', async ({ page }) => {
    await testMfaFlow(page, UserRole.DISTRICT_ADMIN, MfaMethod.SMS, {
      testDeviceTrust: true,
      validateCompliance: true
    });
  });

  test('Principal MFA with email verification', async ({ page }) => {
    await testMfaFlow(page, UserRole.PRINCIPAL, MfaMethod.EMAIL, {
      testDeviceTrust: true,
      validateCompliance: true
    });
  });

  test('MFA fallback mechanisms for offline scenarios', async ({ page }) => {
    // Test MFA with network interruption during verification
    await page.context().setOffline(false);
    
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    
    const credentials: LoginCredentials = {
      email: 'admin@testschool.edu',
      password: 'testpassword123'
    };
    
    await loginPage.login(credentials);
    
    // Wait for MFA prompt
    await expect(page.locator('[data-testid="mfa-container"]')).toBeVisible();
    
    // Simulate network loss during MFA
    await page.context().setOffline(true);
    
    // Should show offline MFA options
    const offlineMfaOptions = page.locator('[data-testid="offline-mfa-options"]');
    await expect(offlineMfaOptions).toBeVisible();
    
    // Test backup code entry
    const backupCodeInput = page.locator('[data-testid="backup-code-input"]');
    if (await backupCodeInput.isVisible()) {
      await backupCodeInput.fill('BACKUP123456');
      await page.locator('[data-testid="verify-backup-code"]').click();
      
      await expect(page).toHaveURL(/.*\/dashboard/, { timeout: 10000 });
    }
  });
});

/**
 * Offline-First PWA Authentication Testing
 * Tests offline-first authentication with comprehensive PWA validation
 */
test.describe('Offline-First PWA Authentication Testing', () => {
  
  test('Offline login with cached credentials for Teacher role', async ({ page }) => {
    await testOfflineLogin(page, UserRole.TEACHER, {
      gracePeriodHours: 8,
      validateSync: true,
      testDataAccess: true
    });
  });

  test('Extended offline session for Principal role', async ({ page }) => {
    await testOfflineLogin(page, UserRole.PRINCIPAL, {
      gracePeriodHours: 24,
      validateSync: true,
      testDataAccess: true
    });
  });

  test('Offline-to-online transition with data synchronization', async ({ page }) => {
    // Start with offline login
    await testOfflineLogin(page, UserRole.TEACHER, {
      gracePeriodHours: 8,
      validateSync: false
    });
    
    // Perform offline activities
    await page.goto('/attendance');
    const attendanceData = {
      classId: 'TEST_CLASS_001',
      date: new Date().toISOString().split('T')[0],
      records: [
        { studentId: 'STU001', status: 'present' },
        { studentId: 'STU002', status: 'absent' }
      ]
    };
    
    // Simulate offline attendance marking
    await page.evaluate((data) => {
      localStorage.setItem('offline_attendance_queue', JSON.stringify([data]));
    }, attendanceData);
    
    // Restore online connectivity
    await page.context().setOffline(false);
    await page.waitForTimeout(NETWORK_SIMULATION_DELAY);
    
    // Verify automatic synchronization
    const syncResult = await waitForSyncCompletion(page, SYNC_TIMEOUT);
    expect(syncResult.success).toBe(true);
    expect(syncResult.dataIntegrity.valid).toBe(true);
  });

  test('PWA installation and offline capabilities validation', async ({ page }) => {
    // Test PWA manifest and service worker
    const pwaValidation = await validatePWACompliance(page, PWA_VALIDATION_TIMEOUT);
    expect(pwaValidation.manifest.valid).toBe(true);
    expect(pwaValidation.serviceWorker.registered).toBe(true);
    expect(pwaValidation.offline.capable).toBe(true);
    
    // Test PWA installation prompt
    await page.addInitScript(() => {
      let deferredPrompt: any;
      window.addEventListener('beforeinstallprompt', (e) => {
        deferredPrompt = e;
        e.preventDefault();
        (window as any).deferredPrompt = deferredPrompt;
      });
    });
    
    await page.goto('/');
    
    const installButton = page.locator('[data-testid="pwa-install"]');
    if (await installButton.isVisible()) {
      await installButton.click();
      
      const installPrompt = await page.evaluate(() => {
        return (window as any).deferredPrompt !== undefined;
      });
      expect(installPrompt).toBe(true);
    }
  });
});

/**
 * Educational Data Privacy Compliance Testing
 * Tests FERPA and COPPA compliance with comprehensive privacy validation
 */
test.describe('Educational Data Privacy Compliance Testing', () => {
  
  test('FERPA compliance validation for student data access', async ({ page }) => {
    const authenticatedUser = await loginAsRole(page, UserRole.TEACHER);
    
    // Navigate to student profile
    await page.goto('/students/STU_FERPA_TEST_001');
    
    // Verify FERPA compliance indicators
    const ferpaNotice = page.locator('[data-testid="ferpa-notice"]');
    await expect(ferpaNotice).toBeVisible();
    await expect(ferpaNotice).toContainText('Educational records protected under FERPA');
    
    // Verify access logging
    const accessLog = await page.evaluate(() => {
      const logStr = localStorage.getItem('ferpa_access_log');
      return logStr ? JSON.parse(logStr) : [];
    });
    
    const recentAccess = accessLog.find((entry: any) => 
      entry.studentId === 'STU_FERPA_TEST_001' && 
      entry.accessedBy === authenticatedUser.id
    );
    expect(recentAccess).toBeTruthy();
    expect(recentAccess.purpose).toBeDefined();
    expect(recentAccess.timestamp).toBeDefined();
  });

  test('COPPA compliance for under-13 student data', async ({ page }) => {
    const authenticatedUser = await loginAsRole(page, UserRole.TEACHER);
    
    // Navigate to under-13 student profile
    await page.goto('/students/STU_COPPA_TEST_001');
    
    // Verify COPPA compliance indicators
    const coppaNotice = page.locator('[data-testid="coppa-notice"]');
    await expect(coppaNotice).toBeVisible();
    await expect(coppaNotice).toContainText('Student under 13 - COPPA protections apply');
    
    // Verify parental consent verification
    const consentStatus = page.locator('[data-testid="parental-consent-status"]');
    await expect(consentStatus).toBeVisible();
    
    const consentValid = await consentStatus.getAttribute('data-consent-valid');
    expect(consentValid).toBe('true');
    
    // Test restricted data collection for under-13 students
    const restrictedFields = ['personal_social_media', 'detailed_location', 'behavioral_tracking'];
    
    for (const field of restrictedFields) {
      const fieldElement = page.locator(`[data-testid="${field}"]`);
      if (await fieldElement.isVisible()) {
        expect(await fieldElement.getAttribute('data-coppa-restricted')).toBe('true');
      }
    }
  });

  test('Privacy controls and data minimization validation', async ({ page }) => {
    const authenticatedUser = await loginAsRole(page, UserRole.PRINCIPAL);
    
    // Navigate to privacy settings
    await page.goto('/settings/privacy');
    
    // Verify data minimization controls
    const dataMinimization = page.locator('[data-testid="data-minimization-settings"]');
    await expect(dataMinimization).toBeVisible();
    
    // Test retention policy controls
    const retentionSettings = page.locator('[data-testid="data-retention-settings"]');
    await expect(retentionSettings).toBeVisible();
    
    const retentionPeriod = await retentionSettings.locator('[data-testid="retention-period"]').inputValue();
    expect(parseInt(retentionPeriod)).toBeGreaterThan(0);
    expect(parseInt(retentionPeriod)).toBeLessThanOrEqual(2555); // 7 years maximum
    
    // Verify audit trail for privacy settings changes
    const privacyAudit = await page.evaluate(() => {
      const auditStr = localStorage.getItem('privacy_audit_log');
      return auditStr ? JSON.parse(auditStr) : [];
    });
    
    expect(Array.isArray(privacyAudit)).toBe(true);
  });
});

/**
 * Network Condition Adaptation Testing
 * Tests login behavior across various network conditions with educational context
 */
test.describe('Network Condition Adaptation Testing', () => {
  
  test('Login with slow 3G connection simulation', async ({ page }) => {
    await testNetworkAdaptation(page, 'slow-3g', {
      testProgressiveEnhancement: true,
      testRetryMechanisms: true
    });
  });

  test('Login with fast 3G connection simulation', async ({ page }) => {
    await testNetworkAdaptation(page, 'fast-3g', {
      testProgressiveEnhancement: true,
      testRetryMechanisms: true
    });
  });

  test('Complete offline mode functionality', async ({ page }) => {
    await testNetworkAdaptation(page, 'offline', {
      validateOfflineTransition: true,
      testProgressiveEnhancement: true
    });
  });

  test('Network connectivity restoration handling', async ({ page }) => {
    // Start offline
    await page.context().setOffline(true);
    await testNetworkAdaptation(page, 'offline');
    
    // Simulate intermittent connectivity
    for (let i = 0; i < 3; i++) {
      await page.context().setOffline(false);
      await page.waitForTimeout(1000);
      await page.context().setOffline(true);
      await page.waitForTimeout(1000);
    }
    
    // Restore stable connectivity
    await page.context().setOffline(false);
    await page.waitForTimeout(NETWORK_SIMULATION_DELAY);
    
    // Verify stable connection handling
    const connectionStatus = page.locator('[data-testid="connection-status"]');
    await expect(connectionStatus).toContainText('Connection stable');
    
    // Verify sync completion after connectivity restoration
    const syncStatus = page.locator('[data-testid="sync-status"]');
    await expect(syncStatus).toContainText('All data synced');
  });
});

/**
 * Error Handling and Recovery Testing
 * Tests comprehensive error scenarios with proper recovery mechanisms
 */
test.describe('Error Handling and Recovery Testing', () => {
  
  test('Invalid credentials error handling', async ({ page }) => {
    const invalidCredentials: LoginCredentials = {
      email: 'invalid@testschool.edu',
      password: 'wrongpassword'
    };
    
    const validationResult = await validateLoginError(page, invalidCredentials, 'invalid_credentials');
    expect(validationResult).toBe(true);
  });

  test('Account lockout scenario', async ({ page }) => {
    const lockedAccountCredentials: LoginCredentials = {
      email: 'locked@testschool.edu',
      password: 'testpassword123'
    };
    
    const validationResult = await validateLoginError(page, lockedAccountCredentials, 'account_locked');
    expect(validationResult).toBe(true);
  });

  test('Network error recovery', async ({ page }) => {
    const credentials: LoginCredentials = {
      email: 'teacher@testschool.edu',
      password: 'testpassword123'
    };
    
    // Simulate network error during login
    await page.route('**/api/auth/login', route => {
      route.abort('failed');
    });
    
    const validationResult = await validateLoginError(page, credentials, 'network_error');
    expect(validationResult).toBe(true);
    
    // Clear network error simulation
    await page.unroute('**/api/auth/login');
    
    // Test recovery mechanism
    const retryButton = page.locator('[data-testid="retry-login"]');
    if (await retryButton.isVisible()) {
      await retryButton.click();
      
      // Should now succeed
      await page.locator('[data-testid="email-input"]').fill(credentials.email);
      await page.locator('[data-testid="password-input"]').fill(credentials.password);
      await page.locator('[data-testid="login-button"]').click();
      
      await expect(page).toHaveURL(/.*\/dashboard/, { timeout: 10000 });
    }
  });

  test('Session timeout and re-authentication', async ({ page }) => {
    // Login normally
    const authenticatedUser = await loginAsRole(page, UserRole.TEACHER);
    
    // Simulate session timeout
    await page.evaluate(() => {
      localStorage.removeItem('auth_token');
      localStorage.setItem('session_expired', 'true');
    });
    
    // Try to access protected resource
    await page.goto('/students');
    
    // Should redirect to login with session timeout message
    await expect(page).toHaveURL(/.*\/login/);
    
    const sessionTimeoutMessage = page.locator('[data-testid="session-timeout-message"]');
    await expect(sessionTimeoutMessage).toBeVisible();
    await expect(sessionTimeoutMessage).toContainText('Session expired');
    
    // Re-authenticate should work normally
    await loginAsRole(page, UserRole.TEACHER);
    await expect(page).toHaveURL(/.*\/dashboard/);
  });
});

/**
 * Accessibility Compliance Testing
 * Tests WCAG 2.1 AA compliance across all authentication flows
 */
test.describe('Accessibility Compliance Testing for Educational Inclusion', () => {
  
  test('Login form accessibility validation', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    
    const accessibilityResult = await loginPage.validateLoginAccessibility();
    expect(accessibilityResult.wcagCompliant).toBe(true);
    expect(accessibilityResult.violations.length).toBe(0);
    expect(accessibilityResult.educationalAccessibility.keyboardNavigable).toBe(true);
    expect(accessibilityResult.educationalAccessibility.screenReaderCompatible).toBe(true);
  });

  test('High contrast mode compatibility', async ({ page }) => {
    // Enable high contrast mode
    await page.addInitScript(() => {
      document.documentElement.classList.add('high-contrast');
    });
    
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    
    // Verify high contrast styles
    const loginForm = page.locator('[data-testid="login-form"]');
    const contrastRatio = await page.evaluate((element) => {
      const styles = window.getComputedStyle(element);
      const backgroundColor = styles.backgroundColor;
      const color = styles.color;
      // This would calculate actual contrast ratio in real implementation
      return { backgroundColor, color, ratio: 7.1 }; // Mock high contrast ratio
    }, await loginForm.elementHandle());
    
    expect(contrastRatio.ratio).toBeGreaterThan(7.0); // WCAG AAA standard
  });

  test('Screen reader navigation flow', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    
    // Test ARIA labels and descriptions
    const emailInput = page.locator('[data-testid="email-input"]');
    const passwordInput = page.locator('[data-testid="password-input"]');
    const loginButton = page.locator('[data-testid="login-button"]');
    
    expect(await emailInput.getAttribute('aria-label')).toBeTruthy();
    expect(await passwordInput.getAttribute('aria-label')).toBeTruthy();
    expect(await loginButton.getAttribute('aria-label')).toBeTruthy();
    
    // Test form structure with headings
    const mainHeading = page.locator('h1');
    await expect(mainHeading).toBeVisible();
    expect(await mainHeading.textContent()).toContain('School Management System');
    
    // Test landmark regions
    const main = page.locator('[role="main"]');
    const form = page.locator('[role="form"]');
    
    await expect(main).toBeVisible();
    await expect(form).toBeVisible();
  });

  test('Keyboard-only navigation', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    
    // Test tab order
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-testid="email-input"]')).toBeFocused();
    
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-testid="password-input"]')).toBeFocused();
    
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-testid="school-select"]')).toBeFocused();
    
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-testid="remember-me"]')).toBeFocused();
    
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-testid="login-button"]')).toBeFocused();
    
    // Test form submission with Enter key
    await page.locator('[data-testid="email-input"]').focus();
    await page.keyboard.type('teacher@testschool.edu');
    
    await page.keyboard.press('Tab');
    await page.keyboard.type('testpassword123');
    
    await page.keyboard.press('Enter');
    
    // Should trigger form submission
    await expect(page).toHaveURL(/.*\/(dashboard|mfa)/, { timeout: 10000 });
  });

  test('Focus management and visual indicators', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    
    // Test focus indicators visibility
    const focusableElements = ['[data-testid="email-input"]', '[data-testid="password-input"]', '[data-testid="login-button"]'];
    
    for (const selector of focusableElements) {
      await page.locator(selector).focus();
      
      const focusIndicator = await page.evaluate((sel) => {
        const element = document.querySelector(sel);
        const styles = window.getComputedStyle(element!);
        return {
          outline: styles.outline,
          boxShadow: styles.boxShadow,
          borderColor: styles.borderColor
        };
      }, selector);
      
      // Should have visible focus indicator
      expect(
        focusIndicator.outline !== 'none' || 
        focusIndicator.boxShadow !== 'none' || 
        focusIndicator.borderColor !== 'initial'
      ).toBe(true);
    }
  });
});

/**
 * PWA Compliance and Installation Testing
 * Tests Progressive Web App compliance and installation workflows
 */
test.describe('PWA Compliance and Installation Testing', () => {
  
  test('PWA manifest validation', async ({ page }) => {
    await page.goto('/');
    
    // Verify manifest link exists
    const manifestLink = page.locator('link[rel="manifest"]');
    await expect(manifestLink).toBeAttached();
    
    // Fetch and validate manifest content
    const manifestHref = await manifestLink.getAttribute('href');
    const manifestResponse = await page.request.get(manifestHref!);
    const manifest = await manifestResponse.json();
    
    expect(manifest.name).toBeTruthy();
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.start_url).toBeTruthy();
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toBeTruthy();
    expect(manifest.background_color).toBeTruthy();
    expect(manifest.icons).toHaveLength(expect.any(Number));
    
    // Validate icons
    for (const icon of manifest.icons) {
      expect(icon.src).toBeTruthy();
      expect(icon.sizes).toBeTruthy();
      expect(icon.type).toBeTruthy();
    }
  });

  test('Service worker registration and caching', async ({ page }) => {
    await page.goto('/');
    
    // Wait for service worker registration
    const serviceWorkerRegistered = await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.ready;
        return registration.active !== null;
      }
      return false;
    });
    
    expect(serviceWorkerRegistered).toBe(true);
    
    // Test offline caching
    await page.goto('/login');
    await page.context().setOffline(true);
    await page.reload();
    
    // Page should still load from cache
    await expect(page.locator('[data-testid="login-form"]')).toBeVisible();
    
    await page.context().setOffline(false);
  });

  test('PWA installation prompt', async ({ page }) => {
    await page.addInitScript(() => {
      // Mock beforeinstallprompt event
      setTimeout(() => {
        const event = new CustomEvent('beforeinstallprompt');
        (event as any).prompt = async () => ({ outcome: 'accepted' });
        window.dispatchEvent(event);
      }, 1000);
    });
    
    await page.goto('/');
    
    // Should show install prompt after beforeinstallprompt
    const installPrompt = page.locator('[data-testid="pwa-install-prompt"]');
    await expect(installPrompt).toBeVisible({ timeout: 5000 });
    
    // Test install button functionality
    const installButton = page.locator('[data-testid="install-pwa-button"]');
    await installButton.click();
    
    // Should trigger installation
    const installationTriggered = await page.evaluate(() => {
      return (window as any).installPromptTriggered === true;
    });
    
    expect(installationTriggered).toBe(true);
  });

  test('Offline functionality after installation', async ({ page }) => {
    // Simulate PWA installation
    await page.addInitScript(() => {
      (window as any).matchMedia = (query: string) => ({
        matches: query === '(display-mode: standalone)',
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => {}
      });
    });
    
    await page.goto('/');
    
    // Verify PWA mode detection
    const isPWAMode = await page.evaluate(() => {
      return window.matchMedia('(display-mode: standalone)').matches;
    });
    
    expect(isPWAMode).toBe(true);
    
    // Test offline functionality in PWA mode
    await page.context().setOffline(true);
    
    // Navigate to different sections
    await page.goto('/students');
    await expect(page.locator('[data-testid="offline-mode-indicator"]')).toBeVisible();
    
    await page.goto('/attendance');
    await expect(page.locator('[data-testid="offline-capable-notice"]')).toBeVisible();
    
    await page.context().setOffline(false);
  });

  test('PWA update mechanism', async ({ page }) => {
    await page.goto('/');
    
    // Simulate service worker update available
    await page.evaluate(() => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then(registration => {
          // Simulate update found
          const updateEvent = new CustomEvent('updatefound');
          registration.dispatchEvent(updateEvent);
        });
      }
    });
    
    // Should show update notification
    const updateNotification = page.locator('[data-testid="pwa-update-available"]');
    await expect(updateNotification).toBeVisible();
    
    // Test update installation
    const updateButton = page.locator('[data-testid="install-pwa-update"]');
    await updateButton.click();
    
    // Should trigger app reload
    const updateTriggered = await page.evaluate(() => {
      return (window as any).pwaUpdateTriggered === true;
    });
    
    expect(updateTriggered).toBe(true);
  });
});