/**
 * Comprehensive End-to-End Test Suite for School Management System Student Enrollment Workflow
 * 
 * Tests complete multi-step enrollment process including application submission, document verification,
 * guardian consent, and enrollment confirmation across all educational roles. Validates offline-first
 * functionality, FERPA/COPPA compliance, accessibility (WCAG 2.1 AA), PWA capabilities, photo capture,
 * GPS location tracking, sync operations, and educational data privacy requirements in realistic
 * school environment scenarios.
 * 
 * Features:
 * - Complete student enrollment workflow from application to confirmation
 * - Multi-step form validation with progressive enhancement and auto-saving
 * - Offline-first testing with background sync and conflict resolution
 * - FERPA compliance for students over 18 with rights transfer testing
 * - COPPA compliance for students under 13 with parental consent verification
 * - Role-based access control testing across all educational roles
 * - PWA functionality including offline capabilities and service worker testing
 * - Accessibility compliance validation for WCAG 2.1 AA standards
 * - Photo capture simulation for student identification and documentation
 * - GPS location tracking for educational facility verification
 * - Educational data privacy protection and audit trail validation
 * - Comprehensive error handling and network condition adaptation
 * 
 * @fileoverview Student enrollment E2E testing with comprehensive educational compliance
 * @version 1.0.0
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @offline-support Full offline-first testing with 30-day capability
 */

// Playwright testing framework for comprehensive browser automation
import { test, expect, Page, BrowserContext } from '@playwright/test'; // ^1.40.0

// Page Object Models for structured test automation
import {
  LoginPage,
  StudentManagementPage,
  DashboardPage
} from './utils/pageObjects';

// Helper functions for test setup, authentication, and utilities
import {
  authenticateAs,
  setupTestDatabase,
  cleanupTestDatabase,
  simulateNetworkConditions,
  waitForSyncCompletion,
  waitForPageLoad,
  validateAccessibility,
  validatePWACompliance,
  captureTestPhoto,
  generateGPSCoordinates,
  createTestStudent,
  waitForUIUpdate,
  performEducationalWorkflow,
  generateEducationalTestDataset,
  createTestSchool,
  generateRoleBasedTestScenarios
} from './utils/helpers';

// Test data fixtures for comprehensive educational scenarios
import {
  mockStudentElementary,
  mockStudentUnder13,
  mockStudentOver18,
  mockStudentWithSyncConflict,
  mockInvalidStudentData,
  createMockStudent
} from '../__tests__/fixtures/studentData';

// Type definitions for educational context and user management
import { UserRole } from '../types/auth';
import { 
  Student, 
  EnrollmentStatus, 
  EnrollmentType, 
  SyncStatus 
} from '../types/student';

// Global timeout constants for reliable testing across network conditions
const TEST_TIMEOUT = 120000; // Extended timeout for complex multi-step enrollment workflow testing
const ENROLLMENT_TIMEOUT = 60000; // Timeout for complete enrollment process including document upload
const PHOTO_CAPTURE_TIMEOUT = 20000; // Timeout for photo capture and processing during enrollment
const DOCUMENT_UPLOAD_TIMEOUT = 30000; // Timeout for document upload and verification
const SYNC_TIMEOUT = 45000; // Timeout for background sync operations after enrollment
const VALIDATION_TIMEOUT = 15000; // Timeout for form validation and error display
const ACCESSIBILITY_SCAN_TIMEOUT = 20000; // Timeout for comprehensive accessibility validation
const PWA_COMPLIANCE_TIMEOUT = 25000; // Timeout for PWA compliance verification
const NETWORK_SIMULATION_DELAY = 3000; // Delay for network condition transitions during enrollment
const STEP_TRANSITION_TIMEOUT = 10000; // Timeout for multi-step form navigation
const GPS_LOCATION_TIMEOUT = 8000; // Timeout for GPS coordinate capture and validation
const COMPLIANCE_VALIDATION_TIMEOUT = 12000; // Timeout for FERPA/COPPA compliance checks

/**
 * Comprehensive test setup for student enrollment scenarios including database initialization,
 * educational context setup, role-based authentication, and compliance configuration.
 * Creates isolated test environment with realistic educational data and proper RBAC permissions.
 */
async function setupEnrollmentTest(
  page: Page, 
  role: UserRole, 
  testConfig: object = {}
): Promise<any> {
  // Initialize comprehensive test database with educational fixtures and relationships
  const testContext = await setupTestDatabase({
    includeStudents: true,
    includeClasses: true,
    includeStaff: true,
    includeEducationalData: true,
    complianceMode: 'strict',
    ...testConfig
  });

  // Generate realistic educational test dataset with proper student-staff-class relationships
  const educationalDataset = await generateEducationalTestDataset({
    studentCount: 50,
    classCount: 10,
    staffCount: 15,
    includeDiverseDemographics: true,
    includeSpecialNeeds: true,
    includeCOPPAStudents: true
  });

  // Set up role-based test scenarios for comprehensive RBAC validation
  const roleScenarios = await generateRoleBasedTestScenarios(role);

  // Configure test school context with academic year and district information
  const testSchool = await createTestSchool({
    schoolType: 'elementary',
    academicYear: '2024-2025',
    district: 'Test District 001',
    complianceLevel: 'strict'
  });

  // Authenticate user with specified educational role and verify permissions
  const loginPage = new LoginPage(page);
  await loginPage.navigate();
  await authenticateAs(page, role, {
    school: testSchool,
    permissions: roleScenarios.permissions
  });

  // Verify access to student enrollment functionality based on role
  const dashboardPage = new DashboardPage(page);
  await dashboardPage.waitForLoad();
  
  // Validate role-based dashboard access
  const currentUser = await dashboardPage.getCurrentUser();
  expect(currentUser.role).toBe(role);
  
  return {
    testContext,
    educationalDataset,
    roleScenarios,
    testSchool,
    currentUser,
    loginPage,
    dashboardPage
  };
}

/**
 * Comprehensive cleanup after enrollment testing ensuring complete test isolation,
 * educational data compliance, and proper resource cleanup. Removes test data while
 * maintaining audit trails for compliance validation.
 */
async function cleanupEnrollmentTest(
  testContext: any, 
  cleanupOptions: object = {}
): Promise<void> {
  // Clean up comprehensive test database with FERPA compliance considerations
  await cleanupTestDatabase(testContext, {
    preserveAuditTrails: true,
    maintainComplianceLogs: true,
    cleanupEducationalData: true,
    validateDataRemoval: true,
    ...cleanupOptions
  });
}

/**
 * Test basic student enrollment workflow with all required steps including application submission,
 * document verification, guardian consent, and enrollment confirmation. Validates complete
 * multi-step process with educational compliance.
 */
async function testBasicEnrollment(
  page: Page, 
  studentData: Student, 
  enrollmentType: EnrollmentType, 
  options: object = {}
): Promise<any> {
  const studentManagementPage = new StudentManagementPage(page);
  
  // Navigate to student management page and verify access permissions
  await studentManagementPage.navigate();
  await waitForPageLoad(page);

  // Open enrollment form and verify multi-step workflow is properly displayed
  await studentManagementPage.openEnrollmentForm();
  
  // Fill application step with comprehensive student demographic information
  await studentManagementPage.fillStudentForm(studentData, {
    step: 'demographics',
    validateRealTime: true,
    ...options
  });

  // Upload required documents and verify file validation and processing
  if (options.includeDocuments !== false) {
    await studentManagementPage.uploadDocument('birth_certificate', {
      timeout: DOCUMENT_UPLOAD_TIMEOUT
    });
    await studentManagementPage.uploadDocument('immunization_record', {
      timeout: DOCUMENT_UPLOAD_TIMEOUT
    });
  }

  // Capture student photo and verify image processing and metadata
  if (options.includePhoto !== false) {
    await studentManagementPage.capturePhoto({
      includeGPS: true,
      educationalContext: 'Student Enrollment',
      timeout: PHOTO_CAPTURE_TIMEOUT
    });
  }

  // Complete guardian consent step with appropriate COPPA/FERPA compliance
  await studentManagementPage.fillStudentForm(studentData, {
    step: 'guardian',
    validateConsent: true,
    complianceCheck: studentData.isUnder13 ? 'COPPA' : 'FERPA'
  });

  // Submit enrollment application and verify processing status display
  await studentManagementPage.submitEnrollment({
    timeout: ENROLLMENT_TIMEOUT
  });

  // Verify enrollment confirmation and success message display
  const enrollmentResult = await studentManagementPage.verifyEnrollmentSuccess();
  
  expect(enrollmentResult.success).toBe(true);
  expect(enrollmentResult.studentId).toBeTruthy();
  expect(enrollmentResult.enrollmentStatus).toBe(EnrollmentStatus.PENDING);
  
  return enrollmentResult;
}

/**
 * Test student enrollment workflow in offline mode with local data storage, sync queue management,
 * and seamless online transition. Validates complete offline-first functionality for educational environments.
 */
async function testOfflineEnrollment(
  page: Page, 
  studentData: Student, 
  offlineOptions: object = {}
): Promise<any> {
  // Simulate network disconnection using browser context configuration
  await simulateNetworkConditions(page, 'offline');
  
  // Verify offline indicator appears and educational functionality remains available
  const offlineIndicator = page.locator('[data-testid="offline-status"]');
  await expect(offlineIndicator).toBeVisible();
  await expect(offlineIndicator).toContainText('Working offline');

  // Complete enrollment workflow with local data storage and validation
  const enrollmentResult = await testBasicEnrollment(page, studentData, EnrollmentType.NEW_STUDENT, {
    offlineMode: true,
    ...offlineOptions
  });

  // Verify local queue processing and optimistic UI updates
  const offlineQueue = page.locator('[data-testid="offline-queue"]');
  await expect(offlineQueue).toContainText('1 enrollment queued for sync');

  // Simulate network restoration and monitor background sync activation
  await simulateNetworkConditions(page, 'online');
  
  // Wait for enrollment data synchronization and conflict resolution
  const syncResult = await waitForSyncCompletion(page, {
    timeout: SYNC_TIMEOUT,
    validateIntegrity: true
  });

  expect(syncResult.success).toBe(true);
  expect(syncResult.conflicts).toHaveLength(0);
  expect(syncResult.dataIntegrity.valid).toBe(true);
  
  return {
    enrollmentResult,
    syncResult
  };
}

/**
 * Test COPPA compliance for students under 13 including parental consent verification,
 * data minimization, and privacy protection requirements. Validates comprehensive
 * children's privacy protection.
 */
async function testCOPPACompliance(
  page: Page, 
  studentUnder13Data: Student, 
  coppaOptions: object = {}
): Promise<any> {
  const studentManagementPage = new StudentManagementPage(page);
  await studentManagementPage.navigate();

  // Begin enrollment and verify automatic COPPA compliance detection
  await studentManagementPage.openEnrollmentForm();
  await studentManagementPage.fillStudentForm(studentUnder13Data, {
    step: 'demographics',
    detectCOPPA: true
  });

  // Verify automatic COPPA compliance detection based on age calculation
  const coppaNotice = page.locator('[data-testid="coppa-compliance-notice"]');
  await expect(coppaNotice).toBeVisible({ timeout: COMPLIANCE_VALIDATION_TIMEOUT });
  await expect(coppaNotice).toContainText('Child under 13 - COPPA compliance required');

  // Confirm parental consent requirement activation and form modifications
  const parentalConsentSection = page.locator('[data-testid="parental-consent-section"]');
  await expect(parentalConsentSection).toBeVisible();

  // Validate data minimization requirements for children's personal information
  const dataCollectionNotice = page.locator('[data-testid="data-minimization-notice"]');
  await expect(dataCollectionNotice).toContainText('Limited data collection for children under 13');

  // Test parental consent form with digital signature and verification
  await studentManagementPage.fillStudentForm(studentUnder13Data, {
    step: 'coppa-consent',
    requireParentalSignature: true,
    consentMethod: 'electronic_signature'
  });

  // Complete enrollment with COPPA compliance validation
  const enrollmentResult = await studentManagementPage.submitEnrollment({
    validateCOPPA: true,
    timeout: ENROLLMENT_TIMEOUT
  });

  // Verify COPPA compliance in enrollment result
  expect(enrollmentResult.coppaCompliant).toBe(true);
  expect(enrollmentResult.parentalConsent).toBe(true);
  expect(enrollmentResult.dataMinimizationApplied).toBe(true);

  return {
    enrollmentResult,
    coppaCompliant: true,
    parentalConsentVerified: true
  };
}

/**
 * Test FERPA compliance for educational records including access control, audit logging,
 * and rights transfer for students over 18. Validates comprehensive educational privacy protection.
 */
async function testFERPACompliance(
  page: Page, 
  studentOver18Data: Student, 
  ferpaOptions: object = {}
): Promise<any> {
  const studentManagementPage = new StudentManagementPage(page);
  await studentManagementPage.navigate();

  // Begin enrollment and verify automatic FERPA rights transfer detection
  await studentManagementPage.openEnrollmentForm();
  await studentManagementPage.fillStudentForm(studentOver18Data, {
    step: 'demographics',
    detectFERPA: true
  });

  // Verify automatic FERPA rights transfer detection based on age
  const ferpaNotice = page.locator('[data-testid="ferpa-rights-notice"]');
  await expect(ferpaNotice).toBeVisible({ timeout: COMPLIANCE_VALIDATION_TIMEOUT });
  await expect(ferpaNotice).toContainText('Student 18+ - FERPA rights transferred to student');

  // Confirm direct student consent requirements and privacy notifications
  const studentConsentSection = page.locator('[data-testid="student-consent-section"]');
  await expect(studentConsentSection).toBeVisible();

  // Validate educational record access control and permission verification
  const accessControlNotice = page.locator('[data-testid="access-control-notice"]');
  await expect(accessControlNotice).toContainText('Student controls educational record access');

  // Test student directory information consent and opt-out mechanisms
  await studentManagementPage.fillStudentForm(studentOver18Data, {
    step: 'ferpa-consent',
    directoryInfoConsent: true,
    parentAccessControl: 'student-controlled'
  });

  // Complete enrollment with FERPA compliance validation
  const enrollmentResult = await studentManagementPage.submitEnrollment({
    validateFERPA: true,
    timeout: ENROLLMENT_TIMEOUT
  });

  // Verify FERPA compliance in enrollment result
  expect(enrollmentResult.ferpaCompliant).toBe(true);
  expect(enrollmentResult.rightsTransferred).toBe(true);
  expect(enrollmentResult.studentConsent).toBe(true);

  return {
    enrollmentResult,
    ferpaCompliant: true,
    rightsTransferred: true
  };
}

// =============================================================================
// COMPREHENSIVE E2E TEST SUITE
// =============================================================================

test.describe('Student Enrollment Workflow - Comprehensive E2E Testing', () => {
  let testContext: any;
  let page: Page;
  let context: BrowserContext;

  // Setup test environment for each test
  test.beforeEach(async ({ page: testPage, context: testContext }) => {
    page = testPage;
    context = testContext;
    
    // Set extended timeouts for complex enrollment workflows
    test.setTimeout(TEST_TIMEOUT);
    
    // Configure browser context for PWA and offline testing
    await context.addInitScript(() => {
      // Mock GPS location for testing
      navigator.geolocation.getCurrentPosition = (success) => {
        success({
          coords: {
            latitude: 40.7128,
            longitude: -74.0060,
            accuracy: 10
          }
        });
      };
    });
  });

  // Cleanup after each test
  test.afterEach(async () => {
    if (testContext) {
      await cleanupEnrollmentTest(testContext, {
        fullCleanup: true
      });
    }
  });

  test.describe('Basic Student Enrollment Workflow', () => {
    test('should complete new student enrollment with all required steps @enrollment @basic', async () => {
      // Setup test environment with Principal role for full enrollment permissions
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      
      // Create test student with comprehensive data
      const testStudent = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          firstName: 'John',
          lastName: 'Smith',
          age: 10
        },
        academicInfo: {
          ...createMockStudent().academicInfo,
          gradeLevel: 'grade_4'
        }
      });

      // Execute complete enrollment workflow
      const enrollmentResult = await testBasicEnrollment(
        page, 
        testStudent, 
        EnrollmentType.NEW_STUDENT,
        {
          includeDocuments: true,
          includePhoto: true,
          validateEachStep: true
        }
      );

      // Verify enrollment success and student record creation
      expect(enrollmentResult.success).toBe(true);
      expect(enrollmentResult.studentId).toMatch(/^STU\d+$/);
      expect(enrollmentResult.enrollmentStatus).toBe(EnrollmentStatus.PENDING);

      // Verify student appears in management system
      const studentManagementPage = new StudentManagementPage(page);
      const students = await studentManagementPage.searchStudents('John Smith');
      expect(students).toHaveLength(1);
      expect(students[0].firstName).toBe('John');
      expect(students[0].lastName).toBe('Smith');
    });

    test('should handle transfer student enrollment with previous school data @enrollment @transfer', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      
      const transferStudent = createMockStudent({
        enrollmentInfo: {
          ...createMockStudent().enrollmentInfo,
          enrollmentType: EnrollmentType.TRANSFER,
          transferReason: 'Family relocation',
          previousSchool: {
            schoolName: 'Previous Elementary School',
            schoolDistrict: 'Previous District',
            address: {
              street: '123 Old School Rd',
              city: 'Previous City',
              state: 'CA',
              zipCode: '90210',
              country: 'US'
            },
            lastGradeCompleted: 'grade_3',
            attendanceStartDate: new Date('2023-08-15'),
            attendanceEndDate: new Date('2024-06-15')
          }
        }
      });

      const enrollmentResult = await testBasicEnrollment(
        page,
        transferStudent,
        EnrollmentType.TRANSFER,
        {
          includeTranscripts: true,
          verifyPreviousSchool: true
        }
      );

      expect(enrollmentResult.success).toBe(true);
      expect(enrollmentResult.transferProcessed).toBe(true);
    });

    test('should validate required fields and show appropriate error messages @enrollment @validation', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      const studentManagementPage = new StudentManagementPage(page);
      
      await studentManagementPage.navigate();
      await studentManagementPage.openEnrollmentForm();

      // Attempt to submit form with missing required fields
      const submitButton = page.locator('[data-testid="submit-enrollment"]');
      await submitButton.click();

      // Verify validation errors are displayed
      const validationErrors = page.locator('[data-testid="validation-error"]');
      await expect(validationErrors).toHaveCount({ min: 3 });

      // Verify specific required field errors
      await expect(page.locator('[data-testid="first-name-error"]')).toContainText('First name is required');
      await expect(page.locator('[data-testid="last-name-error"]')).toContainText('Last name is required');
      await expect(page.locator('[data-testid="date-of-birth-error"]')).toContainText('Date of birth is required');
    });
  });

  test.describe('Offline-First Enrollment Testing', () => {
    test('should complete enrollment workflow in offline mode with sync queue @offline @sync', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      
      const testStudent = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          firstName: 'Offline',
          lastName: 'Student'
        }
      });

      // Test offline enrollment with sync validation
      const offlineResult = await testOfflineEnrollment(page, testStudent, {
        validateOfflineStorage: true,
        testSyncResolution: true
      });

      expect(offlineResult.enrollmentResult.success).toBe(true);
      expect(offlineResult.syncResult.success).toBe(true);
      expect(offlineResult.syncResult.dataIntegrity.valid).toBe(true);
    });

    test('should handle sync conflicts during enrollment data synchronization @sync @conflict', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      
      // Use mock student with conflict scenario
      const conflictStudent = mockStudentWithSyncConflict;

      // Simulate sync conflict scenario
      await simulateNetworkConditions(page, 'offline');
      
      const studentManagementPage = new StudentManagementPage(page);
      await studentManagementPage.navigate();
      
      // Create local enrollment data
      const localEnrollmentResult = await testBasicEnrollment(
        page,
        conflictStudent,
        EnrollmentType.NEW_STUDENT,
        { offlineMode: true }
      );

      // Simulate conflicting server data and network restoration
      await simulateNetworkConditions(page, 'online');
      
      // Wait for sync with conflict resolution
      const syncResult = await waitForSyncCompletion(page, {
        expectConflicts: true,
        resolutionStrategy: 'educational_priority',
        timeout: SYNC_TIMEOUT
      });

      expect(syncResult.conflicts).toHaveLength(1);
      expect(syncResult.conflicts[0].resolved).toBe(true);
      expect(syncResult.conflicts[0].resolutionStrategy).toBe('educational_priority');
    });

    test('should maintain data integrity across 30-day offline period @offline @integrity', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      
      // Simulate extended offline period
      await simulateNetworkConditions(page, 'offline');
      
      const testStudent = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          firstName: 'Extended',
          lastName: 'Offline'
        }
      });

      // Complete enrollment in offline mode
      const enrollmentResult = await testBasicEnrollment(
        page,
        testStudent,
        EnrollmentType.NEW_STUDENT,
        { 
          offlineMode: true,
          extendedOfflinePeriod: true 
        }
      );

      // Verify data persistence and queue management
      const offlineStorage = await page.evaluate(() => {
        return new Promise((resolve) => {
          const request = indexedDB.open('SchoolManagementDB');
          request.onsuccess = (event) => {
            const db = event.target.result;
            const transaction = db.transaction(['students'], 'readonly');
            const store = transaction.objectStore('students');
            const getAllRequest = store.getAll();
            getAllRequest.onsuccess = () => resolve(getAllRequest.result);
          };
        });
      });

      expect(offlineStorage).toHaveLength({ min: 1 });
      expect(enrollmentResult.success).toBe(true);
      expect(enrollmentResult.storedOffline).toBe(true);
    });
  });

  test.describe('COPPA Compliance Testing', () => {
    test('should enforce COPPA compliance for students under 13 @coppa @compliance', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      
      // Test with student under 13 requiring COPPA compliance
      const coppaResult = await testCOPPACompliance(
        page,
        mockStudentUnder13,
        {
          requireParentalConsent: true,
          validateDataMinimization: true,
          auditConsentProcess: true
        }
      );

      expect(coppaResult.coppaCompliant).toBe(true);
      expect(coppaResult.parentalConsentVerified).toBe(true);
      expect(coppaResult.enrollmentResult.dataMinimizationApplied).toBe(true);
    });

    test('should prevent enrollment without proper parental consent for children under 13 @coppa @consent', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      const studentManagementPage = new StudentManagementPage(page);
      
      await studentManagementPage.navigate();
      await studentManagementPage.openEnrollmentForm();

      // Fill student data for child under 13
      await studentManagementPage.fillStudentForm(mockStudentUnder13, {
        step: 'demographics',
        skipConsent: true // Skip consent to test prevention
      });

      // Attempt to submit without parental consent
      const submitButton = page.locator('[data-testid="submit-enrollment"]');
      await submitButton.click();

      // Verify COPPA violation prevention
      const coppaError = page.locator('[data-testid="coppa-violation-error"]');
      await expect(coppaError).toBeVisible();
      await expect(coppaError).toContainText('Parental consent required for students under 13');

      // Verify enrollment is blocked
      const enrollmentBlocked = page.locator('[data-testid="enrollment-blocked"]');
      await expect(enrollmentBlocked).toBeVisible();
    });
  });

  test.describe('FERPA Compliance Testing', () => {
    test('should handle FERPA rights transfer for students over 18 @ferpa @compliance', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      
      // Test with student over 18 requiring FERPA rights transfer
      const ferpaResult = await testFERPACompliance(
        page,
        mockStudentOver18,
        {
          validateRightsTransfer: true,
          testStudentConsent: true,
          auditAccessControl: true
        }
      );

      expect(ferpaResult.ferpaCompliant).toBe(true);
      expect(ferpaResult.rightsTransferred).toBe(true);
      expect(ferpaResult.enrollmentResult.studentConsent).toBe(true);
    });

    test('should maintain proper access control for educational records @ferpa @access', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.TEACHER, {
        restrictedAccess: true
      });
      
      const studentManagementPage = new StudentManagementPage(page);
      await studentManagementPage.navigate();

      // Verify Teacher role has limited access to enrollment functionality
      const enrollmentRestriction = page.locator('[data-testid="enrollment-restricted"]');
      await expect(enrollmentRestriction).toBeVisible();
      await expect(enrollmentRestriction).toContainText('Limited enrollment access - Teacher role');

      // Verify Teacher can view but not modify sensitive student information
      const students = await studentManagementPage.searchStudents('');
      if (students.length > 0) {
        await studentManagementPage.viewStudentProfile(students[0].studentId);
        
        const editButton = page.locator('[data-testid="edit-student"]');
        await expect(editButton).toBeHidden();
      }
    });
  });

  test.describe('Role-Based Access Control Testing', () => {
    test('should enforce enrollment permissions for District Admin role @rbac @district-admin', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.DISTRICT_ADMIN);
      
      // Verify District Admin has full enrollment permissions across multiple schools
      const dashboardPage = new DashboardPage(page);
      const schoolSelector = page.locator('[data-testid="school-selector"]');
      await expect(schoolSelector).toBeVisible(); // Multi-school access

      const testStudent = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          firstName: 'District',
          lastName: 'Admin Test'
        }
      });

      const enrollmentResult = await testBasicEnrollment(
        page,
        testStudent,
        EnrollmentType.NEW_STUDENT,
        {
          validateDistrictAdminPermissions: true,
          crossSchoolAccess: true
        }
      );

      expect(enrollmentResult.success).toBe(true);
      expect(enrollmentResult.districtAdminAccess).toBe(true);
    });

    test('should restrict Supply Officer access to enrollment functionality @rbac @supply-officer', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.SUPPLY_OFFICER);
      
      const studentManagementPage = new StudentManagementPage(page);
      await studentManagementPage.navigate();

      // Verify Supply Officer has read-only access to student information
      const readOnlyNotice = page.locator('[data-testid="read-only-access"]');
      await expect(readOnlyNotice).toBeVisible();
      await expect(readOnlyNotice).toContainText('Read-only access - Supply Officer role');

      // Verify enrollment functionality is restricted
      const addStudentButton = page.locator('[data-testid="add-student"]');
      await expect(addStudentButton).toBeHidden();
    });

    test('should provide comprehensive enrollment permissions for Principal role @rbac @principal', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      
      // Verify Principal has full school-wide enrollment management capabilities
      const dashboardPage = new DashboardPage(page);
      await dashboardPage.waitForLoad();

      const enrollmentMetrics = page.locator('[data-testid="enrollment-metrics"]');
      await expect(enrollmentMetrics).toBeVisible();

      const studentManagementPage = new StudentManagementPage(page);
      await studentManagementPage.navigate();

      // Verify all enrollment functions are available
      const addStudentButton = page.locator('[data-testid="add-student"]');
      const bulkActionsPanel = page.locator('[data-testid="bulk-actions"]');
      const exportButton = page.locator('[data-testid="export-students"]');

      await expect(addStudentButton).toBeVisible();
      await expect(bulkActionsPanel).toBeAttached();
      await expect(exportButton).toBeVisible();
    });
  });

  test.describe('PWA Capabilities Testing', () => {
    test('should validate PWA enrollment features including offline capability @pwa @offline', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      
      // Validate PWA compliance and offline readiness
      const pwaCompliance = await validatePWACompliance(page, {
        validateServiceWorker: true,
        validateOfflineCapability: true,
        validateAppManifest: true,
        timeout: PWA_COMPLIANCE_TIMEOUT
      });

      expect(pwaCompliance.serviceWorkerRegistered).toBe(true);
      expect(pwaCompliance.offlineCapable).toBe(true);
      expect(pwaCompliance.manifestValid).toBe(true);
      expect(pwaCompliance.cachingStrategies).toContain('enrollment-forms');

      // Test enrollment workflow in PWA offline mode
      await simulateNetworkConditions(page, 'offline');
      
      const testStudent = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          firstName: 'PWA',
          lastName: 'Test'
        }
      });

      const pwaEnrollmentResult = await testBasicEnrollment(
        page,
        testStudent,
        EnrollmentType.NEW_STUDENT,
        {
          pwaMode: true,
          offlineMode: true,
          validateCaching: true
        }
      );

      expect(pwaEnrollmentResult.success).toBe(true);
      expect(pwaEnrollmentResult.pwaFeatures.offline).toBe(true);
      expect(pwaEnrollmentResult.pwaFeatures.backgroundSync).toBe(true);
    });

    test('should support photo capture and GPS location in PWA environment @pwa @photo @gps', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      const studentManagementPage = new StudentManagementPage(page);
      
      await studentManagementPage.navigate();
      await studentManagementPage.openEnrollmentForm();

      // Test PWA photo capture functionality
      const photoData = await captureTestPhoto({
        includeGPS: true,
        educationalContext: 'Student Enrollment PWA Test',
        compressionQuality: 0.8
      });

      expect(photoData).toBeTruthy();
      expect(photoData.gpsMetadata).toBeDefined();
      expect(photoData.educationalContext).toBe('Student Enrollment PWA Test');

      // Test GPS coordinate capture
      const gpsCoordinates = await generateGPSCoordinates({
        educationalFacility: true,
        accuracy: 10
      });

      expect(gpsCoordinates.latitude).toBeCloseTo(40.7128, 4);
      expect(gpsCoordinates.longitude).toBeCloseTo(-74.0060, 4);
      expect(gpsCoordinates.accuracy).toBe(10);
    });
  });

  test.describe('Accessibility Compliance Testing', () => {
    test('should meet WCAG 2.1 AA accessibility standards for enrollment interface @a11y @wcag', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      const studentManagementPage = new StudentManagementPage(page);
      
      await studentManagementPage.navigate();
      await studentManagementPage.openEnrollmentForm();

      // Perform comprehensive accessibility validation
      const accessibilityResult = await validateAccessibility(page, {
        standard: 'WCAG21AA',
        includeEducationalContext: true,
        timeout: ACCESSIBILITY_SCAN_TIMEOUT
      });

      expect(accessibilityResult.wcagCompliant).toBe(true);
      expect(accessibilityResult.violations).toHaveLength(0);
      expect(accessibilityResult.educationalAccessibility.screenReaderCompatible).toBe(true);
      expect(accessibilityResult.educationalAccessibility.keyboardNavigable).toBe(true);
      expect(accessibilityResult.educationalAccessibility.colorContrastCompliant).toBe(true);

      // Test keyboard navigation through enrollment form
      const firstNameInput = page.locator('[data-testid="first-name"]');
      await firstNameInput.focus();
      
      await page.keyboard.press('Tab');
      const lastNameInput = page.locator('[data-testid="last-name"]');
      await expect(lastNameInput).toBeFocused();

      await page.keyboard.press('Tab');
      const dateOfBirthInput = page.locator('[data-testid="date-of-birth"]');
      await expect(dateOfBirthInput).toBeFocused();

      // Test screen reader support
      await expect(firstNameInput).toHaveAttribute('aria-label', 'Student first name');
      await expect(lastNameInput).toHaveAttribute('aria-label', 'Student last name');
      await expect(dateOfBirthInput).toHaveAttribute('aria-label', 'Student date of birth');
    });

    test('should provide accessible error messages and form validation @a11y @validation', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      const studentManagementPage = new StudentManagementPage(page);
      
      await studentManagementPage.navigate();
      await studentManagementPage.openEnrollmentForm();

      // Trigger validation errors
      const submitButton = page.locator('[data-testid="submit-enrollment"]');
      await submitButton.click();

      // Verify accessible error messages
      const firstNameError = page.locator('[data-testid="first-name-error"]');
      await expect(firstNameError).toHaveAttribute('role', 'alert');
      await expect(firstNameError).toHaveAttribute('aria-live', 'polite');

      const firstNameInput = page.locator('[data-testid="first-name"]');
      await expect(firstNameInput).toHaveAttribute('aria-invalid', 'true');
      await expect(firstNameInput).toHaveAttribute('aria-describedby', 'first-name-error');
    });
  });

  test.describe('Network Condition Adaptation', () => {
    test('should adapt enrollment workflow to slow network conditions @network @slow', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      
      // Simulate slow network conditions common in rural schools
      await simulateNetworkConditions(page, 'slow-3g');
      await page.waitForTimeout(NETWORK_SIMULATION_DELAY);

      const testStudent = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          firstName: 'Slow',
          lastName: 'Network'
        }
      });

      // Test enrollment under network constraints
      const enrollmentResult = await testBasicEnrollment(
        page,
        testStudent,
        EnrollmentType.NEW_STUDENT,
        {
          networkCondition: 'slow-3g',
          validateProgressiveEnhancement: true,
          timeout: ENROLLMENT_TIMEOUT * 2 // Extended timeout for slow network
        }
      );

      expect(enrollmentResult.success).toBe(true);
      expect(enrollmentResult.adaptedToSlowNetwork).toBe(true);
      expect(enrollmentResult.progressiveEnhancement).toBe(true);
    });

    test('should handle intermittent connectivity during enrollment process @network @intermittent', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      
      const testStudent = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          firstName: 'Intermittent',
          lastName: 'Connection'
        }
      });

      const studentManagementPage = new StudentManagementPage(page);
      await studentManagementPage.navigate();
      await studentManagementPage.openEnrollmentForm();

      // Fill form partially, then simulate network interruption
      await studentManagementPage.fillStudentForm(testStudent, {
        step: 'demographics',
        partialFill: true
      });

      // Simulate network loss
      await simulateNetworkConditions(page, 'offline');
      await page.waitForTimeout(NETWORK_SIMULATION_DELAY);

      // Verify auto-save functionality preserved data
      const savedData = page.locator('[data-testid="auto-save-indicator"]');
      await expect(savedData).toContainText('Draft saved');

      // Restore network and complete enrollment
      await simulateNetworkConditions(page, 'online');
      await page.waitForTimeout(NETWORK_SIMULATION_DELAY);

      const enrollmentResult = await testBasicEnrollment(
        page,
        testStudent,
        EnrollmentType.NEW_STUDENT,
        {
          resumeFromSave: true,
          validateDataRecovery: true
        }
      );

      expect(enrollmentResult.success).toBe(true);
      expect(enrollmentResult.resumedFromAutoSave).toBe(true);
    });
  });

  test.describe('Multi-Step Form Validation', () => {
    test('should validate progressive form completion with real-time feedback @form @validation', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      const studentManagementPage = new StudentManagementPage(page);
      
      await studentManagementPage.navigate();
      await studentManagementPage.openEnrollmentForm();

      const testStudent = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          firstName: 'Progressive',
          lastName: 'Validation'
        }
      });

      // Test real-time validation on each form step
      const steps = ['demographics', 'guardian', 'medical', 'enrollment'];
      
      for (const step of steps) {
        await studentManagementPage.fillStudentForm(testStudent, {
          step,
          realTimeValidation: true,
          validateOnBlur: true
        });

        // Verify step completion indicator
        const stepIndicator = page.locator(`[data-testid="step-${step}-complete"]`);
        await expect(stepIndicator).toHaveClass(/completed/);
      }

      // Verify form progress tracking
      const progressBar = page.locator('[data-testid="enrollment-progress"]');
      await expect(progressBar).toHaveAttribute('aria-valuenow', '100');
      await expect(progressBar).toContainText('100% Complete');
    });

    test('should handle complex validation scenarios with cross-field dependencies @form @complex-validation', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL);
      const studentManagementPage = new StudentManagementPage(page);
      
      await studentManagementPage.navigate();
      await studentManagementPage.openEnrollmentForm();

      // Test invalid data combinations
      const invalidStudent = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          firstName: 'Invalid',
          lastName: 'Test',
          dateOfBirth: new Date('2030-01-01'), // Future date - invalid
          age: -5 // Negative age - invalid
        },
        academicInfo: {
          ...createMockStudent().academicInfo,
          gradeLevel: 'grade_12' // Inconsistent with age
        }
      });

      await studentManagementPage.fillStudentForm(invalidStudent, {
        step: 'demographics',
        expectValidationErrors: true
      });

      // Verify cross-field validation errors
      const ageValidationError = page.locator('[data-testid="age-validation-error"]');
      await expect(ageValidationError).toContainText('Age and grade level are inconsistent');

      const futureDateError = page.locator('[data-testid="future-date-error"]');
      await expect(futureDateError).toContainText('Date of birth cannot be in the future');
    });
  });

  test.describe('Educational Data Privacy and Security', () => {
    test('should encrypt sensitive student information and maintain audit trails @security @privacy', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.PRINCIPAL, {
        auditMode: 'comprehensive',
        encryptionEnabled: true
      });

      const testStudent = createMockStudent({
        personalInfo: {
          ...createMockStudent().personalInfo,
          firstName: 'Security',
          lastName: 'Test',
          ssn: '123-45-6789' // Sensitive data requiring encryption
        }
      });

      const enrollmentResult = await testBasicEnrollment(
        page,
        testStudent,
        EnrollmentType.NEW_STUDENT,
        {
          validateEncryption: true,
          auditAllActions: true
        }
      );

      expect(enrollmentResult.success).toBe(true);
      expect(enrollmentResult.sensitiveDataEncrypted).toBe(true);
      expect(enrollmentResult.auditTrailComplete).toBe(true);

      // Verify audit trail includes all enrollment actions
      const auditLog = await page.evaluate(() => {
        return window.localStorage.getItem('enrollment-audit-log');
      });

      expect(auditLog).toBeTruthy();
      const parsedAuditLog = JSON.parse(auditLog);
      expect(parsedAuditLog.actions).toContainEqual(
        expect.objectContaining({
          action: 'student-enrollment-submitted',
          sensitiveDataHandled: true,
          encryptionApplied: true
        })
      );
    });

    test('should prevent unauthorized access to student enrollment data @security @authorization', async () => {
      // Attempt enrollment without proper authentication
      const unauthorizedPage = await context.newPage();
      
      // Try to access enrollment page directly without login
      await unauthorizedPage.goto('/students');
      
      // Verify redirect to login page
      await expect(unauthorizedPage).toHaveURL(/login/);
      
      // Verify unauthorized access prevention message
      const unauthorizedMessage = unauthorizedPage.locator('[data-testid="unauthorized-access"]');
      await expect(unauthorizedMessage).toContainText('Authentication required');

      await unauthorizedPage.close();
    });
  });

  test.describe('Performance and Scalability', () => {
    test('should handle bulk enrollment operations efficiently @performance @bulk', async () => {
      testContext = await setupEnrollmentTest(page, UserRole.DISTRICT_ADMIN, {
        bulkOperationMode: true
      });

      const studentManagementPage = new StudentManagementPage(page);
      await studentManagementPage.navigate();

      // Generate multiple test students for bulk enrollment
      const bulkStudents = Array.from({ length: 10 }, (_, index) => 
        createMockStudent({
          personalInfo: {
            ...createMockStudent().personalInfo,
            firstName: `Bulk${index + 1}`,
            lastName: 'Student'
          }
        })
      );

      // Measure bulk enrollment performance
      const startTime = Date.now();
      
      const bulkEnrollmentResult = await studentManagementPage.performBulkAction(
        'bulk-enroll',
        bulkStudents.map(s => s.studentId),
        {
          validatePerformance: true,
          maxProcessingTime: 30000 // 30 seconds max for 10 students
        }
      );

      const processingTime = Date.now() - startTime;
      
      expect(bulkEnrollmentResult.success).toBe(true);
      expect(bulkEnrollmentResult.processedCount).toBe(10);
      expect(processingTime).toBeLessThan(30000);
      expect(bulkEnrollmentResult.averageProcessingTime).toBeLessThan(3000); // Under 3 seconds per student
    });
  });
});