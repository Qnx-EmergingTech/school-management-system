import { test, expect, Page } from '@playwright/test'; // ^1.40.0
import {
  authenticateAs,
  setupTestDatabase,
  cleanupTestDatabase,
  simulateNetworkConditions,
  waitForSyncCompletion,
  captureTestPhoto,
  generateGPSCoordinates,
  validateAccessibility
} from './utils/helpers';
import { SupplyManagementPage } from './utils/pageObjects';
import {
  createTestSupply,
  generateEducationalTestDataset,
  createConflictScenario
} from './utils/testData';
import {
  Supply,
  SupplyCategory,
  ConditionStatus,
  SupplyStatus,
  AllocationType
} from '../types/supply';

// Global test configuration constants for educational supply management
const SUPPLY_TEST_TIMEOUT = 30000;
const PHOTO_UPLOAD_TIMEOUT = 15000;
const ALLOCATION_WORKFLOW_TIMEOUT = 20000;
const SYNC_VALIDATION_TIMEOUT = 45000;
const INVENTORY_REPORT_TIMEOUT = 25000;
const TEST_SUPPLY_PREFIX = 'E2E_SUP_';
const TEST_ALLOCATION_PREFIX = 'E2E_ALLOC_';
const GPS_TEST_COORDINATES = { latitude: 40.7128, longitude: -74.006, accuracy: 5 };
const DEFAULT_SUPPLY_QUANTITY = { available: 10, allocated: 0, total: 10, minimum: 2, reorderPoint: 5 };
const EDUCATIONAL_CATEGORIES = ['CLASSROOM_SUPPLIES', 'TEXTBOOKS', 'TECHNOLOGY_EQUIPMENT', 'LABORATORY_EQUIPMENT'];

test.describe('Supply Management E2E Test Suite', () => {
  let page: Page;
  let supplyPage: SupplyManagementPage;

  test.beforeEach(async ({ browser }) => {
    // Initialize browser page with PWA context
    page = await browser.newPage();
    supplyPage = new SupplyManagementPage(page);
    
    // Setup comprehensive test database with educational fixtures
    await setupTestDatabase();
    
    // Generate educational test dataset with interconnected entities
    const testDataset = await generateEducationalTestDataset({
      schoolCount: 1,
      studentCount: 50,
      staffCount: 10,
      classCount: 5,
      supplyCount: 100,
      facilitiesCount: 20
    });

    // Navigate to application and verify PWA installation
    await page.goto('/');
    await expect(page.locator('[data-testid="pwa-ready"]')).toBeVisible();
    
    // Validate accessibility compliance for inclusive educational access
    await validateAccessibility(page, 'WCAG_AA');
  });

  test.afterEach(async () => {
    // Comprehensive cleanup ensuring test isolation
    await cleanupTestDatabase();
    await page.close();
  });

  test.describe('Supply Receipt and Documentation', () => {
    /**
     * Test complete supply receipt workflow including item registration, photo documentation,
     * GPS location tracking, and condition assessment with proper audit trail creation
     */
    test('should complete comprehensive supply receipt and documentation workflow', async () => {
      test.setTimeout(SUPPLY_TEST_TIMEOUT);

      // Authenticate as Supply Officer with full inventory management permissions
      await authenticateAs(page, 'supply_officer');
      await expect(page.locator('[data-testid="dashboard-supply-officer"]')).toBeVisible();

      // Navigate to supply management interface and verify page load
      await supplyPage.navigateToSupplyManagement();
      await expect(page.locator('[data-testid="supply-management-page"]')).toBeVisible();

      // Start supply receipt workflow
      await supplyPage.addNewSupply();
      await expect(page.locator('[data-testid="supply-receipt-form"]')).toBeVisible();

      // Create comprehensive test supply data for educational context
      const testSupply = await createTestSupply({
        category: SupplyCategory.TECHNOLOGY_EQUIPMENT,
        itemName: 'Educational Tablet Set',
        quantity: DEFAULT_SUPPLY_QUANTITY,
        condition: ConditionStatus.EXCELLENT,
        educationalValue: 'Interactive learning tool for digital literacy',
        subjectAreas: ['Mathematics', 'Science', 'Reading'],
        gradeLevels: ['3', '4', '5']
      });

      // Fill in comprehensive supply details with validation
      await page.fill('[data-testid="supply-name"]', testSupply.itemName);
      await page.selectOption('[data-testid="supply-category"]', testSupply.category);
      await page.fill('[data-testid="supply-description"]', testSupply.description || '');
      await page.fill('[data-testid="supply-quantity"]', testSupply.quantity.total.toString());
      await page.selectOption('[data-testid="supply-unit"]', 'units');

      // Set educational category and context
      await page.selectOption('[data-testid="educational-category"]', 'TECHNOLOGY_EQUIPMENT');
      await page.fill('[data-testid="educational-value"]', testSupply.metadata?.educationalValue || '');
      
      // Add subject areas and grade levels for educational alignment
      for (const subject of testSupply.metadata?.subjectAreas || []) {
        await page.click(`[data-testid="subject-${subject}"]`);
      }

      // Capture condition assessment photos with metadata
      await captureTestPhoto(page, 'condition_assessment', {
        category: 'condition',
        gpsCoordinates: GPS_TEST_COORDINATES,
        educationalContext: 'Initial receipt documentation'
      });

      await page.waitForTimeout(PHOTO_UPLOAD_TIMEOUT);
      await expect(page.locator('[data-testid="photo-uploaded"]')).toBeVisible();

      // Generate and set GPS coordinates for location tracking
      const gpsCoordinates = await generateGPSCoordinates({
        latitude: GPS_TEST_COORDINATES.latitude,
        longitude: GPS_TEST_COORDINATES.longitude,
        accuracy: GPS_TEST_COORDINATES.accuracy
      });

      await page.fill('[data-testid="gps-latitude"]', gpsCoordinates.latitude.toString());
      await page.fill('[data-testid="gps-longitude"]', gpsCoordinates.longitude.toString());

      // Set comprehensive supplier information
      await page.fill('[data-testid="supplier-name"]', 'Educational Technology Solutions Inc.');
      await page.fill('[data-testid="supplier-contact"]', 'orders@edtech.com');
      await page.fill('[data-testid="purchase-order"]', `PO-${Date.now()}`);
      await page.fill('[data-testid="unit-cost"]', '299.99');

      // Set condition assessment and quality rating
      await page.selectOption('[data-testid="condition-rating"]', ConditionStatus.EXCELLENT.toString());
      await page.fill('[data-testid="condition-notes"]', 'New educational tablets in excellent condition, ready for classroom deployment');

      // Review and submit supply receipt form with comprehensive validation
      await page.click('[data-testid="review-supply-data"]');
      await expect(page.locator('[data-testid="supply-summary"]')).toContainText(testSupply.itemName);
      await expect(page.locator('[data-testid="educational-context"]')).toContainText('TECHNOLOGY_EQUIPMENT');

      await page.click('[data-testid="submit-supply-receipt"]');
      
      // Verify success message and supply creation
      await expect(page.locator('[data-testid="success-message"]')).toContainText('Supply received and documented successfully');

      // Verify supply appears in inventory with correct status and metadata
      await supplyPage.searchSupplies(testSupply.itemName);
      await expect(page.locator('[data-testid="supply-list"]')).toContainText(testSupply.itemName);
      await expect(page.locator('[data-testid="supply-status"]')).toContainText('AVAILABLE');
      await expect(page.locator('[data-testid="educational-category"]')).toContainText('TECHNOLOGY_EQUIPMENT');

      // Validate comprehensive audit trail creation
      await page.click('[data-testid="view-audit-trail"]');
      await expect(page.locator('[data-testid="audit-entry"]')).toContainText('Supply created');
      await expect(page.locator('[data-testid="audit-user"]')).toContainText('supply_officer');
      await expect(page.locator('[data-testid="audit-timestamp"]')).toBeVisible();

      // Verify photo documentation with proper metadata storage
      await page.click('[data-testid="view-photos"]');
      await expect(page.locator('[data-testid="photo-gallery"]')).toBeVisible();
      await expect(page.locator('[data-testid="photo-metadata"]')).toContainText('condition_assessment');

      // Validate GPS coordinates saved correctly for location tracking
      await page.click('[data-testid="view-location"]');
      await expect(page.locator('[data-testid="gps-coordinates"]')).toContainText(gpsCoordinates.latitude.toString());
      await expect(page.locator('[data-testid="location-accuracy"]')).toContainText(GPS_TEST_COORDINATES.accuracy.toString());

      // Confirm educational compliance requirements are met
      await expect(page.locator('[data-testid="educational-compliance"]')).toContainText('Compliant');
      await expect(page.locator('[data-testid="subject-alignment"]')).toContainText('Mathematics, Science, Reading');

      // Verify unique supply ID generation with proper prefix
      const supplyId = await page.locator('[data-testid="supply-id"]').textContent();
      expect(supplyId).toMatch(new RegExp(`^${TEST_SUPPLY_PREFIX}`));
    });
  });

  test.describe('Supply Allocation Management', () => {
    /**
     * Test comprehensive supply allocation workflow to individual students including
     * approval process, allocation tracking, photo documentation, and return management
     */
    test('should complete student allocation workflow with full approval process', async () => {
      test.setTimeout(ALLOCATION_WORKFLOW_TIMEOUT);

      // Setup pre-existing supply for allocation testing
      const testSupply = await createTestSupply({
        category: SupplyCategory.TEXTBOOKS,
        itemName: 'Grade 5 Mathematics Textbook',
        quantity: { available: 20, allocated: 5, total: 25, minimum: 5, reorderPoint: 10 },
        status: SupplyStatus.AVAILABLE,
        educationalValue: 'Core curriculum textbook for mathematics instruction'
      });

      // Authenticate as Supply Officer
      await authenticateAs(page, 'supply_officer');
      await supplyPage.navigateToSupplyManagement();

      // Locate and select test supply for allocation
      await supplyPage.searchSupplies(testSupply.itemName);
      await page.click(`[data-testid="supply-${testSupply.supplyId}"]`);
      await expect(page.locator('[data-testid="supply-details"]')).toBeVisible();

      // Verify supply status shows AVAILABLE for allocation
      await expect(page.locator('[data-testid="supply-status"]')).toContainText('AVAILABLE');
      await expect(page.locator('[data-testid="available-quantity"]')).toContainText('20');

      // Start allocation workflow to student
      await supplyPage.allocateSupply();
      await expect(page.locator('[data-testid="allocation-form"]')).toBeVisible();

      // Select allocation type as STUDENT from dropdown
      await page.selectOption('[data-testid="allocation-type"]', AllocationType.STUDENT);
      await expect(page.locator('[data-testid="student-search"]')).toBeVisible();

      // Search for and select target student from educational database
      await page.fill('[data-testid="student-search-input"]', 'John Doe');
      await page.click('[data-testid="search-students"]');
      await page.waitForSelector('[data-testid="student-results"]');
      await page.click('[data-testid="select-student-STU001"]');

      // Verify student selection with educational context
      await expect(page.locator('[data-testid="selected-student"]')).toContainText('John Doe');
      await expect(page.locator('[data-testid="student-grade"]')).toContainText('Grade 5');
      await expect(page.locator('[data-testid="student-class"]')).toContainText('5A');

      // Specify allocation quantity within available supply limits
      await page.fill('[data-testid="allocation-quantity"]', '1');
      await page.selectOption('[data-testid="allocation-duration"]', 'academic_year');

      // Set allocation purpose and educational context
      await page.fill('[data-testid="allocation-purpose"]', 'Mathematics curriculum - academic year textbook assignment');
      await page.selectOption('[data-testid="educational-priority"]', 'high');

      // Capture pre-allocation photos for condition documentation
      await captureTestPhoto(page, 'pre_allocation', {
        category: 'allocation',
        studentId: 'STU001',
        educationalContext: 'Textbook allocation to Grade 5 student'
      });

      // Set expected return date for academic year allocation
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      await page.fill('[data-testid="expected-return-date"]', nextYear.toISOString().split('T')[0]);

      // Add allocation notes and special instructions
      await page.fill('[data-testid="allocation-notes"]', 'Student responsible for textbook care throughout academic year. Parent contact: jane.doe@email.com');

      // Submit allocation request for approval workflow
      await page.click('[data-testid="submit-allocation-request"]');
      await expect(page.locator('[data-testid="allocation-pending"]')).toContainText('Allocation request submitted for approval');

      // Verify allocation shows PENDING status awaiting approval
      await page.click('[data-testid="allocation-status-tab"]');
      await expect(page.locator('[data-testid="allocation-status"]')).toContainText('PENDING');
      await expect(page.locator('[data-testid="approval-required"]')).toBeVisible();

      // Switch to Principal role to approve allocation request
      await authenticateAs(page, 'principal');
      await page.click('[data-testid="pending-approvals"]');
      await expect(page.locator('[data-testid="approval-queue"]')).toBeVisible();

      // Locate and review allocation request
      await page.click(`[data-testid="allocation-${testSupply.supplyId}-STU001"]`);
      await expect(page.locator('[data-testid="allocation-review"]')).toBeVisible();

      // Review allocation details and educational justification
      await expect(page.locator('[data-testid="review-student"]')).toContainText('John Doe');
      await expect(page.locator('[data-testid="review-supply"]')).toContainText(testSupply.itemName);
      await expect(page.locator('[data-testid="review-purpose"]')).toContainText('Mathematics curriculum');

      // Approve allocation with principal authorization
      await page.fill('[data-testid="approval-comments"]', 'Approved for academic year mathematics curriculum. Student has good academic standing.');
      await page.click('[data-testid="approve-allocation"]');
      await expect(page.locator('[data-testid="approval-success"]')).toContainText('Allocation approved successfully');

      // Verify allocation status changes to APPROVED
      await expect(page.locator('[data-testid="allocation-status"]')).toContainText('APPROVED');
      await expect(page.locator('[data-testid="approved-by"]')).toContainText('principal');

      // Complete allocation process and update inventory
      await page.click('[data-testid="complete-allocation"]');
      await expect(page.locator('[data-testid="allocation-complete"]')).toContainText('Allocation completed successfully');

      // Validate student record shows allocated supply item
      await page.click('[data-testid="student-profile-STU001"]');
      await expect(page.locator('[data-testid="allocated-supplies"]')).toContainText(testSupply.itemName);
      await expect(page.locator('[data-testid="allocation-date"]')).toBeVisible();

      // Confirm supply quantity updated correctly in inventory
      await supplyPage.navigateToSupplyManagement();
      await supplyPage.searchSupplies(testSupply.itemName);
      await expect(page.locator('[data-testid="available-quantity"]')).toContainText('19'); // Reduced by 1
      await expect(page.locator('[data-testid="allocated-quantity"]')).toContainText('6'); // Increased by 1

      // Check comprehensive allocation audit trail for accountability
      await page.click('[data-testid="view-allocation-audit"]');
      await expect(page.locator('[data-testid="audit-allocation-created"]')).toBeVisible();
      await expect(page.locator('[data-testid="audit-allocation-approved"]')).toBeVisible();
      await expect(page.locator('[data-testid="audit-allocation-completed"]')).toBeVisible();

      // Verify allocation appears in active allocations management list
      await page.click('[data-testid="active-allocations"]');
      await expect(page.locator('[data-testid="active-allocation-list"]')).toContainText(testSupply.itemName);
      await expect(page.locator('[data-testid="allocation-student"]')).toContainText('John Doe');
      await expect(page.locator('[data-testid="expected-return"]')).toBeVisible();
    });

    /**
     * Test supply allocation workflow to entire classes including bulk allocation
     * management, teacher notification, and educational resource optimization
     */
    test('should complete class allocation workflow with bulk management', async () => {
      test.setTimeout(ALLOCATION_WORKFLOW_TIMEOUT);

      // Setup bulk supplies for class allocation
      const testSupply = await createTestSupply({
        category: SupplyCategory.CLASSROOM_SUPPLIES,
        itemName: 'Scientific Calculator Set',
        quantity: { available: 50, allocated: 0, total: 50, minimum: 10, reorderPoint: 15 },
        status: SupplyStatus.AVAILABLE,
        educationalValue: 'Essential mathematics tool for advanced calculations'
      });

      await authenticateAs(page, 'supply_officer');
      await supplyPage.navigateToSupplyManagement();

      // Navigate to supply and verify sufficient quantity for class allocation
      await supplyPage.searchSupplies(testSupply.itemName);
      await page.click(`[data-testid="supply-${testSupply.supplyId}"]`);
      await expect(page.locator('[data-testid="available-quantity"]')).toContainText('50');

      // Initiate class allocation workflow
      await page.click('[data-testid="allocate-to-class"]');
      await expect(page.locator('[data-testid="class-allocation-form"]')).toBeVisible();

      // Select target class from educational class listing
      await page.selectOption('[data-testid="class-selector"]', 'CLS001'); // Grade 5A
      await expect(page.locator('[data-testid="class-details"]')).toContainText('Grade 5A');
      await expect(page.locator('[data-testid="class-size"]')).toContainText('25 students');
      await expect(page.locator('[data-testid="class-teacher"]')).toContainText('Mrs. Johnson');

      // Specify allocation quantity for class (25 calculators for 25 students)
      await page.fill('[data-testid="class-allocation-quantity"]', '25');
      await page.selectOption('[data-testid="allocation-basis"]', 'one_per_student');

      // Set educational purpose and curriculum alignment
      await page.fill('[data-testid="educational-purpose"]', 'Advanced mathematics curriculum - scientific notation and complex calculations');
      await page.selectOption('[data-testid="curriculum-alignment"]', 'mathematics');
      await page.selectOption('[data-testid="grade-level"]', '5');

      // Choose allocation duration for semester-long assignment
      await page.selectOption('[data-testid="allocation-duration"]', 'semester');
      const semesterEnd = new Date();
      semesterEnd.setMonth(semesterEnd.getMonth() + 4);
      await page.fill('[data-testid="return-date"]', semesterEnd.toISOString().split('T')[0]);

      // Configure teacher notification settings
      await page.check('[data-testid="notify-teacher"]');
      await page.check('[data-testid="notify-students"]');
      await page.fill('[data-testid="teacher-instructions"]', 'Please distribute calculators during next mathematics class. Students are responsible for care and return.');

      // Capture allocation photos for educational documentation
      await captureTestPhoto(page, 'class_allocation', {
        category: 'allocation',
        classId: 'CLS001',
        educationalContext: 'Bulk calculator allocation to Grade 5A mathematics class'
      });

      // Set class-specific usage instructions and guidelines
      await page.fill('[data-testid="usage-guidelines']', 'Calculators to be used only during mathematics instruction. Keep in desk during class, return to storage cart after use.');
      await page.fill('[data-testid="care-instructions']', 'Handle with care, keep clean and dry, report any damage immediately to teacher.');

      // Submit class allocation request for principal approval
      await page.click('[data-testid="submit-class-allocation"]');
      await expect(page.locator('[data-testid="class-allocation-submitted"]')).toContainText('Class allocation request submitted for approval');

      // Verify allocation request appears in approval queue
      await page.click('[data-testid="pending-approvals"]');
      await expect(page.locator('[data-testid="class-approval-queue"]')).toContainText('Grade 5A - Scientific Calculator Set');

      // Switch to Principal role to review and approve class allocation
      await authenticateAs(page, 'principal');
      await page.click('[data-testid="class-approvals"]');
      await page.click(`[data-testid="class-allocation-CLS001"]`);

      // Review class allocation details and educational justification
      await expect(page.locator('[data-testid="allocation-class"]')).toContainText('Grade 5A');
      await expect(page.locator('[data-testid="allocation-supply"]')).toContainText('Scientific Calculator Set');
      await expect(page.locator('[data-testid="curriculum-purpose"]')).toContainText('Advanced mathematics curriculum');

      // Approve allocation with educational justification
      await page.fill('[data-testid="principal-approval-notes"]', 'Approved for Grade 5 advanced mathematics curriculum. Aligns with state standards for scientific notation instruction.');
      await page.click('[data-testid="approve-class-allocation"]');

      // Confirm allocation processed and notifications sent
      await expect(page.locator('[data-testid="class-allocation-approved"]')).toContainText('Class allocation approved and processed');
      await expect(page.locator('[data-testid="teacher-notified"]')).toContainText('Teacher notification sent');

      // Validate class roster shows allocated supply items for all students
      await page.click('[data-testid="class-roster-CLS001"]');
      const studentRows = page.locator('[data-testid="student-row"]');
      const studentCount = await studentRows.count();
      expect(studentCount).toBe(25);

      // Verify each student has calculator allocation
      for (let i = 0; i < studentCount; i++) {
        await expect(studentRows.nth(i).locator('[data-testid="allocated-calculator"]')).toContainText('Scientific Calculator');
      }

      // Check teacher receives allocation notification with instructions
      await page.click('[data-testid="teacher-notifications"]');
      await expect(page.locator('[data-testid="allocation-notification"]')).toContainText('25 Scientific Calculators allocated to Grade 5A');
      await expect(page.locator('[data-testid="distribution-instructions"]')).toContainText('Please distribute calculators during next mathematics class');

      // Verify supply inventory updated for class allocation
      await supplyPage.navigateToSupplyManagement();
      await supplyPage.searchSupplies(testSupply.itemName);
      await expect(page.locator('[data-testid="available-quantity"]')).toContainText('25'); // Reduced by 25
      await expect(page.locator('[data-testid="allocated-quantity"]')).toContainText('25'); // Increased by 25

      // Validate comprehensive allocation tracking for educational accountability
      await page.click('[data-testid="allocation-tracking"]');
      await expect(page.locator('[data-testid="class-allocation-record"]')).toContainText('Grade 5A');
      await expect(page.locator('[data-testid="allocation-count"]')).toContainText('25 units');
      await expect(page.locator('[data-testid="expected-returns"]')).toContainText(semesterEnd.toLocaleDateString());

      // Confirm allocation appears in class management interface
      await page.click('[data-testid="class-management-CLS001"]');
      await expect(page.locator('[data-testid="current-allocations"]')).toContainText('Scientific Calculator Set');
      await expect(page.locator('[data-testid="allocation-status"]')).toContainText('Active');
    });
  });

  test.describe('Supply Condition Assessment', () => {
    /**
     * Test comprehensive supply condition assessment workflow including detailed inspection,
     * photo documentation, condition rating updates, and maintenance scheduling
     */
    test('should complete detailed supply condition assessment workflow', async () => {
      test.setTimeout(SUPPLY_TEST_TIMEOUT);

      // Setup existing supply for condition assessment
      const testSupply = await createTestSupply({
        category: SupplyCategory.TECHNOLOGY_EQUIPMENT,
        itemName: 'Interactive Whiteboard',
        condition: ConditionStatus.GOOD,
        status: SupplyStatus.IN_USE,
        lastMaintenanceDate: Date.now() - (90 * 24 * 60 * 60 * 1000) // 90 days ago
      });

      await authenticateAs(page, 'supply_officer');
      await supplyPage.navigateToSupplyManagement();

      // Navigate to supply details for condition assessment
      await supplyPage.searchSupplies(testSupply.itemName);
      await page.click(`[data-testid="supply-${testSupply.supplyId}"]`);
      await expect(page.locator('[data-testid="supply-details"]')).toBeVisible();

      // Initiate condition assessment workflow
      await page.click('[data-testid="assess-condition"]');
      await expect(page.locator('[data-testid="condition-assessment-form"]')).toBeVisible();

      // Review current condition rating and assessment history
      await expect(page.locator('[data-testid="current-condition"]')).toContainText('Good');
      await expect(page.locator('[data-testid="last-assessment"]')).toBeVisible();
      await expect(page.locator('[data-testid="assessment-history"]')).toBeVisible();

      // Capture multiple photos from different angles for comprehensive documentation
      const photoCategories = ['general', 'screen_condition', 'mount_hardware', 'cable_connections'];
      for (const category of photoCategories) {
        await captureTestPhoto(page, `condition_${category}`, {
          category: 'condition',
          angle: category,
          educationalContext: 'Detailed condition assessment documentation'
        });
        await page.waitForTimeout(2000); // Allow photo processing
      }

      await expect(page.locator('[data-testid="photos-captured"]')).toContainText('4 photos captured');

      // Perform detailed visual inspection checklist
      const inspectionItems = [
        'screen_clarity',
        'touch_responsiveness',
        'mount_stability',
        'cable_integrity',
        'software_functionality'
      ];

      for (const item of inspectionItems) {
        await page.click(`[data-testid="inspect-${item}"]`);
        await page.selectOption(`[data-testid="${item}-status"]`, 'good');
      }

      // Rate overall condition using standardized 1-5 scale assessment
      await page.selectOption('[data-testid="condition-rating"]', ConditionStatus.VERY_GOOD.toString());
      await expect(page.locator('[data-testid="rating-description"]')).toContainText('Very Good');

      // Document specific findings and observations
      await page.fill('[data-testid="condition-notes"]', `
        Comprehensive assessment findings:
        - Screen clarity: Excellent, no dead pixels or scratches
        - Touch functionality: Responsive across entire surface
        - Mount: Secure and stable, slight wear on adjustment mechanism
        - Cables: All connections secure, some minor wear on power cord
        - Software: Latest firmware, all features functional
        - Overall: Very good condition with minor preventive maintenance needed
      `);

      // Identify maintenance needs and safety considerations
      await page.check('[data-testid="maintenance-recommended"]');
      await page.selectOption('[data-testid="maintenance-priority"]', 'low');
      await page.fill('[data-testid="maintenance-notes"]', 'Recommend cleaning adjustment mechanism and inspecting power cord during next scheduled maintenance');

      // Check for safety concerns or compliance issues
      await page.click('[data-testid="safety-assessment"]');
      await expect(page.locator('[data-testid="safety-checklist"]')).toBeVisible();
      await page.check('[data-testid="electrical-safety-ok"]');
      await page.check('[data-testid="mounting-secure"]');
      await page.check('[data-testid="no-sharp-edges"]');

      // Set maintenance recommendations and scheduling
      const nextMaintenanceDate = new Date();
      nextMaintenanceDate.setMonth(nextMaintenanceDate.getMonth() + 6);
      await page.fill('[data-testid="next-maintenance-date"]', nextMaintenanceDate.toISOString().split('T')[0]);
      await page.selectOption('[data-testid="maintenance-type"]', 'preventive');

      // Update condition status in supply record
      await page.click('[data-testid="update-condition-status"]');
      await expect(page.locator('[data-testid="condition-updated"]')).toContainText('Condition status updated to Very Good');

      // Generate comprehensive condition assessment report
      await page.click('[data-testid="generate-assessment-report"]');
      await expect(page.locator('[data-testid="report-generated"]')).toBeVisible();

      // Save photos with appropriate metadata and categorization tags
      await page.click('[data-testid="save-assessment"]');
      await expect(page.locator('[data-testid="assessment-saved"]')).toContainText('Condition assessment saved successfully');

      // Update supply lifecycle tracking information
      await expect(page.locator('[data-testid="lifecycle-updated"]')).toBeVisible();
      await expect(page.locator('[data-testid="current-value"]')).toBeVisible();

      // Verify condition history shows new assessment entry
      await page.click('[data-testid="condition-history"]');
      await expect(page.locator('[data-testid="latest-assessment"]')).toContainText('Very Good');
      await expect(page.locator('[data-testid="assessment-date"]')).toContainText(new Date().toLocaleDateString());
      await expect(page.locator('[data-testid="assessed-by"]')).toContainText('supply_officer');

      // Check if maintenance alerts generated for preventive care
      await page.click('[data-testid="maintenance-alerts"]');
      await expect(page.locator('[data-testid="preventive-maintenance-scheduled"]')).toContainText('Preventive maintenance scheduled');
      await expect(page.locator('[data-testid="maintenance-due-date"]')).toContainText(nextMaintenanceDate.toLocaleDateString());

      // Validate condition changes trigger appropriate workflows
      await page.click('[data-testid="workflow-triggers"]');
      await expect(page.locator('[data-testid="condition-improvement"]')).toContainText('Condition improved from Good to Very Good');
      await expect(page.locator('[data-testid="maintenance-workflow"]')).toContainText('Preventive maintenance workflow initiated');

      // Confirm comprehensive audit trail updated with assessment details
      await page.click('[data-testid="audit-trail"]');
      await expect(page.locator('[data-testid="condition-assessment-audit"]')).toContainText('Condition assessed');
      await expect(page.locator('[data-testid="condition-change-audit"]')).toContainText('Condition updated: Good → Very Good');
      await expect(page.locator('[data-testid="maintenance-scheduled-audit"]')).toContainText('Maintenance scheduled');

      // Update supply availability based on condition assessment
      await expect(page.locator('[data-testid="supply-status"]')).toContainText('IN_USE');
      await expect(page.locator('[data-testid="availability-note"]')).toContainText('Available for continued educational use');

      // Verify educational compliance maintained for asset condition
      await page.click('[data-testid="educational-compliance"]');
      await expect(page.locator('[data-testid="safety-compliance"]')).toContainText('Compliant');
      await expect(page.locator('[data-testid="educational-standards"]')).toContainText('Meets educational technology standards');
    });
  });

  test.describe('Inventory Tracking and Reporting', () => {
    /**
     * Test comprehensive inventory tracking and reporting capabilities including
     * real-time status, low stock alerts, and educational resource analytics
     */
    test('should generate comprehensive inventory reports with educational analytics', async () => {
      test.setTimeout(INVENTORY_REPORT_TIMEOUT);

      await authenticateAs(page, 'supply_officer');
      await supplyPage.navigateToSupplyManagement();

      // Navigate to inventory dashboard and verify data load
      await page.click('[data-testid="inventory-dashboard"]');
      await expect(page.locator('[data-testid="dashboard-loading"]')).not.toBeVisible();
      await expect(page.locator('[data-testid="inventory-overview"]')).toBeVisible();

      // Review overall inventory summary statistics and metrics
      await expect(page.locator('[data-testid="total-supplies"]')).toBeVisible();
      await expect(page.locator('[data-testid="total-value"]')).toBeVisible();
      await expect(page.locator('[data-testid="allocation-rate"]')).toBeVisible();
      await expect(page.locator('[data-testid="available-supplies"]')).toBeVisible();

      // Check low stock alerts and reorder recommendations
      await page.click('[data-testid="low-stock-alerts"]');
      await expect(page.locator('[data-testid="alert-count"]')).toBeVisible();
      
      if (await page.locator('[data-testid="low-stock-item"]').count() > 0) {
        await expect(page.locator('[data-testid="reorder-recommendation"]')).toBeVisible();
        await expect(page.locator('[data-testid="suggested-quantity"]')).toBeVisible();
      }

      // Filter inventory by educational categories and locations
      await page.selectOption('[data-testid="category-filter"]', 'CLASSROOM_SUPPLIES');
      await page.waitForSelector('[data-testid="filtered-results"]');
      await expect(page.locator('[data-testid="category-summary"]')).toContainText('CLASSROOM_SUPPLIES');

      await page.selectOption('[data-testid="location-filter"]', 'Main Building');
      await expect(page.locator('[data-testid="location-summary"]')).toContainText('Main Building');

      // Generate comprehensive allocation report for current academic period
      await page.click('[data-testid="generate-allocation-report"]');
      await page.selectOption('[data-testid="report-period"]', 'current_academic_year');
      await page.click('[data-testid="generate-report"]');
      
      await page.waitForSelector('[data-testid="allocation-report"]', { timeout: INVENTORY_REPORT_TIMEOUT });
      await expect(page.locator('[data-testid="report-title"]')).toContainText('Allocation Report - Academic Year');

      // Review supply utilization rates by category and location
      await expect(page.locator('[data-testid="utilization-by-category"]')).toBeVisible();
      await expect(page.locator('[data-testid="technology-utilization"]')).toBeVisible();
      await expect(page.locator('[data-testid="textbook-utilization"]')).toBeVisible();
      await expect(page.locator('[data-testid="classroom-supplies-utilization"]')).toBeVisible();

      // Check maintenance alerts and condition reports
      await page.click('[data-testid="maintenance-summary"]');
      await expect(page.locator('[data-testid="maintenance-due"]')).toBeVisible();
      await expect(page.locator('[data-testid="condition-distribution"]')).toBeVisible();
      
      // Verify condition breakdown chart
      const conditionLabels = ['Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];
      for (const label of conditionLabels) {
        await expect(page.locator(`[data-testid="condition-${label.toLowerCase().replace(' ', '-')}"]`)).toBeVisible();
      }

      // Generate cost analysis report for budget planning
      await page.click('[data-testid="cost-analysis"]');
      await expect(page.locator('[data-testid="total-procurement-cost"]')).toBeVisible();
      await expect(page.locator('[data-testid="cost-per-category"]')).toBeVisible();
      await expect(page.locator('[data-testid="budget-utilization"]')).toBeVisible();

      // Export inventory data in CSV format for external analysis
      await page.click('[data-testid="export-data"]');
      await page.selectOption('[data-testid="export-format"]', 'csv');
      await page.click('[data-testid="download-export"]');
      
      // Verify download initiation
      const downloadPromise = page.waitForEvent('download');
      await downloadPromise;

      // Create custom report with educational-specific filters
      await page.click('[data-testid="custom-report"]');
      await page.check('[data-testid="include-educational-value"]');
      await page.check('[data-testid="include-subject-areas"]');
      await page.check('[data-testid="include-grade-levels"]');
      await page.selectOption('[data-testid="report-audience"]', 'principal');

      await page.click('[data-testid="generate-custom-report"]');
      await expect(page.locator('[data-testid="custom-report-generated"]')).toBeVisible();

      // Validate report accuracy against individual supply records
      await page.click('[data-testid="validate-report-data"]');
      await expect(page.locator('[data-testid="data-validation"]')).toContainText('Report data validated successfully');

      // Check allocation summaries by student, class, and facility
      await page.click('[data-testid="allocation-breakdown"]');
      await expect(page.locator('[data-testid="student-allocations"]')).toBeVisible();
      await expect(page.locator('[data-testid="class-allocations"]')).toBeVisible();
      await expect(page.locator('[data-testid="facility-allocations"]')).toBeVisible();

      // Review supply lifecycle analytics and trends
      await page.click('[data-testid="lifecycle-analytics"]');
      await expect(page.locator('[data-testid="acquisition-trends"]')).toBeVisible();
      await expect(page.locator('[data-testid="utilization-trends"]')).toBeVisible();
      await expect(page.locator('[data-testid="disposal-trends"]')).toBeVisible();

      // Generate educational compliance report for audit requirements
      await page.click('[data-testid="compliance-report"]');
      await expect(page.locator('[data-testid="safety-compliance-rate"]')).toBeVisible();
      await expect(page.locator('[data-testid="educational-standards-compliance"]')).toBeVisible();
      await expect(page.locator('[data-testid="audit-trail-completeness"]')).toBeVisible();

      // Verify report export functionality and file integrity
      await page.click('[data-testid="export-compliance-report"]');
      await page.selectOption('[data-testid="export-format"]', 'pdf');
      const complianceDownload = page.waitForEvent('download');
      await page.click('[data-testid="download-compliance-report"]');
      await complianceDownload;

      // Check automated alert system for low stock conditions
      await page.click('[data-testid="alert-settings"]');
      await expect(page.locator('[data-testid="low-stock-threshold"]')).toBeVisible();
      await expect(page.locator('[data-testid="alert-recipients"]')).toBeVisible();
      await expect(page.locator('[data-testid="alert-frequency"]')).toBeVisible();

      // Validate report scheduling and distribution features
      await page.click('[data-testid="scheduled-reports"]');
      await page.selectOption('[data-testid="report-frequency"]', 'weekly');
      await page.fill('[data-testid="report-recipients"]', 'principal@school.edu, superintendent@district.edu');
      await page.click('[data-testid="schedule-report"]');
      await expect(page.locator('[data-testid="report-scheduled"]')).toContainText('Weekly inventory report scheduled');

      // Confirm report data reflects real-time inventory changes
      await page.click('[data-testid="real-time-data"]');
      await expect(page.locator('[data-testid="last-updated"]')).toContainText('Last updated:');
      await expect(page.locator('[data-testid="data-freshness"]')).toContainText('Real-time');

      // Test report accessibility compliance for inclusive access
      await validateAccessibility(page.locator('[data-testid="inventory-report"]'), 'WCAG_AA');

      // Verify educational context maintained in all reports
      await expect(page.locator('[data-testid="educational-context-header"]')).toContainText('Educational Resource Management');
      await expect(page.locator('[data-testid="academic-year"]')).toBeVisible();
      await expect(page.locator('[data-testid="curriculum-alignment"]')).toBeVisible();
    });
  });

  test.describe('Offline-First Operations', () => {
    /**
     * Test complete offline-first supply management operations including offline supply entry,
     * allocation tracking, photo documentation, and background synchronization with conflict resolution
     */
    test('should handle comprehensive offline supply management with sync resolution', async () => {
      test.setTimeout(SYNC_VALIDATION_TIMEOUT);

      await authenticateAs(page, 'supply_officer');
      await supplyPage.navigateToSupplyManagement();

      // Verify initial online state and sync status
      await expect(page.locator('[data-testid="online-indicator"]')).toBeVisible();
      await expect(page.locator('[data-testid="sync-status"]')).toContainText('Synced');

      // Simulate network outage for comprehensive offline testing
      await simulateNetworkConditions(page, 'offline');
      
      // Verify offline indicator appears in supply management interface
      await expect(page.locator('[data-testid="offline-indicator"]')).toBeVisible();
      await expect(page.locator('[data-testid="offline-mode-message"]')).toContainText('Operating in offline mode');

      // Add new supply item while operating in offline mode
      await supplyPage.addNewSupply();
      await expect(page.locator('[data-testid="offline-supply-form"]')).toBeVisible();

      const offlineSupply = await createTestSupply({
        category: SupplyCategory.ART_SUPPLIES,
        itemName: 'Watercolor Paint Set - Offline Entry',
        quantity: DEFAULT_SUPPLY_QUANTITY,
        condition: ConditionStatus.EXCELLENT
      });

      // Fill supply details with offline validation
      await page.fill('[data-testid="supply-name"]', offlineSupply.itemName);
      await page.selectOption('[data-testid="supply-category"]', offlineSupply.category);
      await page.fill('[data-testid="supply-quantity"]', offlineSupply.quantity.total.toString());
      await page.fill('[data-testid="unit-cost"]', '24.99');

      // Capture supply photos and store locally for offline operation
      await captureTestPhoto(page, 'offline_receipt', {
        category: 'receipt',
        offlineMode: true,
        educationalContext: 'Art supplies received during network outage'
      });
      await expect(page.locator('[data-testid="photo-stored-locally"]')).toBeVisible();

      // Submit supply with offline confirmation
      await page.click('[data-testid="save-supply-offline"]');
      await expect(page.locator('[data-testid="offline-save-confirmation"]')).toContainText('Supply saved locally. Will sync when online.');

      // Allocate supplies to students while offline
      await page.click(`[data-testid="allocate-offline"]`);
      await page.selectOption('[data-testid="allocation-type"]', AllocationType.STUDENT);
      await page.fill('[data-testid="student-search"]', 'Jane Smith');
      await page.click('[data-testid="select-cached-student"]');
      await page.fill('[data-testid="allocation-quantity"]', '1');
      await page.fill('[data-testid="allocation-purpose"]', 'Art class project - watercolor painting');

      await page.click('[data-testid="save-allocation-offline"]');
      await expect(page.locator('[data-testid="offline-allocation-saved"]')).toContainText('Allocation queued for sync');

      // Update supply conditions and status changes offline
      const existingSupplyId = 'SUP001';
      await page.click(`[data-testid="supply-${existingSupplyId}"]`);
      await page.click('[data-testid="update-condition-offline"]');
      await page.selectOption('[data-testid="new-condition"]', ConditionStatus.GOOD.toString());
      await page.fill('[data-testid="condition-notes"]', 'Condition updated during offline inspection');
      await page.click('[data-testid="save-condition-offline"]');

      // Verify all operations stored locally in IndexedDB
      await page.click('[data-testid="offline-operations"]');
      await expect(page.locator('[data-testid="pending-supplies"]')).toContainText('1 supply pending sync');
      await expect(page.locator('[data-testid="pending-allocations"]')).toContainText('1 allocation pending sync');
      await expect(page.locator('[data-testid="pending-updates"]')).toContainText('1 condition update pending sync');

      // Check offline operation confirmation messages displayed
      await expect(page.locator('[data-testid="offline-operations-count"]')).toContainText('3 operations queued');
      await expect(page.locator('[data-testid="sync-when-online"]')).toContainText('Operations will sync automatically when connection is restored');

      // Validate sync queue shows pending operations with proper metadata
      await page.click('[data-testid="view-sync-queue"]');
      await expect(page.locator('[data-testid="queue-supply-creation"]')).toContainText(offlineSupply.itemName);
      await expect(page.locator('[data-testid="queue-allocation"]')).toContainText('Jane Smith');
      await expect(page.locator('[data-testid="queue-condition-update"]')).toContainText(existingSupplyId);

      // Restore network connectivity for synchronization testing
      await simulateNetworkConditions(page, 'online');
      await expect(page.locator('[data-testid="online-indicator"]')).toBeVisible();
      await expect(page.locator('[data-testid="sync-starting"]')).toContainText('Synchronizing offline changes...');

      // Monitor background sync process for supply data
      await waitForSyncCompletion(page, {
        timeout: SYNC_VALIDATION_TIMEOUT,
        operations: ['supply_creation', 'allocation', 'condition_update']
      });

      // Wait for sync completion with proper status indicators
      await expect(page.locator('[data-testid="sync-complete"]')).toBeVisible();
      await expect(page.locator('[data-testid="sync-success-count"]')).toContainText('3 operations synced');

      // Verify all offline operations synchronized successfully
      await page.click('[data-testid="sync-results"]');
      await expect(page.locator('[data-testid="supply-sync-success"]')).toContainText(`${offlineSupply.itemName} - Created`);
      await expect(page.locator('[data-testid="allocation-sync-success"]')).toContainText('Jane Smith - Allocated');
      await expect(page.locator('[data-testid="condition-sync-success"]')).toContainText(`${existingSupplyId} - Updated`);

      // Check for any sync conflicts requiring resolution
      await page.click('[data-testid="conflict-resolution"]');
      
      if (await page.locator('[data-testid="sync-conflicts"]').isVisible()) {
        // Test conflict resolution for competing supply changes
        await expect(page.locator('[data-testid="conflict-item"]')).toBeVisible();
        
        // Create and resolve a test conflict scenario
        const conflictData = await createConflictScenario({
          type: 'quantity_mismatch',
          supplyId: existingSupplyId,
          localValue: 15,
          remoteValue: 12,
          conflictField: 'available_quantity'
        });

        await page.click('[data-testid="resolve-conflict"]');
        await page.selectOption('[data-testid="resolution-strategy"]', 'supply_officer_priority');
        await page.fill('[data-testid="resolution-notes"]', 'Local count verified through physical inspection during offline period');
        await page.click('[data-testid="apply-resolution"]');

        // Validate educational priority rules applied to conflicts
        await expect(page.locator('[data-testid="conflict-resolved"]')).toContainText('Conflict resolved using supply officer priority');
        await expect(page.locator('[data-testid="educational-priority"]')).toContainText('Educational continuity maintained');
      }

      // Confirm comprehensive audit trail maintained through offline operations
      await page.click('[data-testid="offline-audit-trail"]');
      await expect(page.locator('[data-testid="offline-operation-audit"]')).toContainText('Offline operations logged');
      await expect(page.locator('[data-testid="sync-audit"]')).toContainText('Synchronization completed');
      await expect(page.locator('[data-testid="conflict-audit"]')).toBeVisible();

      // Verify photo uploads completed after connectivity restored
      await page.click('[data-testid="photo-sync-status"]');
      await expect(page.locator('[data-testid="photos-uploaded"]')).toContainText('Offline photos uploaded successfully');
      await expect(page.locator('[data-testid="photo-metadata-synced"]')).toBeVisible();

      // Check allocation notifications sent after sync completion
      await page.click('[data-testid="post-sync-notifications"]');
      await expect(page.locator('[data-testid="student-notified"]')).toContainText('Jane Smith notified of art supply allocation');
      await expect(page.locator('[data-testid="teacher-notified"]')).toContainText('Art teacher notified of new supplies');

      // Validate data integrity after offline-online transition
      await supplyPage.searchSupplies(offlineSupply.itemName);
      await expect(page.locator('[data-testid="supply-list"]')).toContainText(offlineSupply.itemName);
      await expect(page.locator('[data-testid="sync-integrity"]')).toContainText('Data integrity verified');

      // Verify supply allocation completed successfully
      await page.click('[data-testid="student-profile-jane-smith"]');
      await expect(page.locator('[data-testid="allocated-supplies"]')).toContainText('Watercolor Paint Set');
      await expect(page.locator('[data-testid="offline-allocation-complete"]')).toBeVisible();

      // Confirm educational continuity maintained throughout offline period
      await expect(page.locator('[data-testid="educational-operations-uninterrupted"]')).toContainText('Educational operations continued uninterrupted during offline period');
    });
  });

  test.describe('Role-Based Access Control', () => {
    /**
     * Test comprehensive role-based access control for supply management including
     * Supply Officer full access, Principal oversight, and proper permission enforcement
     */
    test('should enforce proper role-based permissions for educational supply workflows', async () => {
      test.setTimeout(SUPPLY_TEST_TIMEOUT);

      // Test Supply Officer role with full inventory management access
      await authenticateAs(page, 'supply_officer');
      await supplyPage.navigateToSupplyManagement();

      // Verify Supply Officer can add, edit, and allocate supplies
      await expect(page.locator('[data-testid="add-supply"]')).toBeVisible();
      await expect(page.locator('[data-testid="edit-supply"]')).toBeVisible();
      await expect(page.locator('[data-testid="allocate-supply"]')).toBeVisible();
      await expect(page.locator('[data-testid="manage-inventory"]')).toBeVisible();

      // Confirm Supply Officer access to all supply categories
      const supplyCategories = Object.values(SupplyCategory);
      for (const category of supplyCategories) {
        await page.selectOption('[data-testid="category-filter"]', category);
        await expect(page.locator('[data-testid="category-accessible"]')).toBeVisible();
      }

      // Test Supply Officer permissions for maintenance and disposal
      await page.click('[data-testid="maintenance-management"]');
      await expect(page.locator('[data-testid="schedule-maintenance"]')).toBeVisible();
      await expect(page.locator('[data-testid="dispose-supply"]')).toBeVisible();

      // Test Principal role with oversight and approval capabilities
      await authenticateAs(page, 'principal');
      await supplyPage.navigateToSupplyManagement();

      // Verify Principal can approve allocations and access reports
      await expect(page.locator('[data-testid="pending-approvals"]')).toBeVisible();
      await expect(page.locator('[data-testid="supply-reports"]')).toBeVisible();
      await expect(page.locator('[data-testid="budget-overview"]')).toBeVisible();

      // Confirm Principal visibility into all supply operations
      await page.click('[data-testid="supply-overview"]');
      await expect(page.locator('[data-testid="total-inventory-value"]')).toBeVisible();
      await expect(page.locator('[data-testid="allocation-summary"]')).toBeVisible();
      await expect(page.locator('[data-testid="maintenance-overview"]')).toBeVisible();

      // Test Principal approval workflow
      await page.click('[data-testid="allocation-approvals"]');
      await expect(page.locator('[data-testid="pending-requests"]')).toBeVisible();
      await expect(page.locator('[data-testid="approve-button"]')).toBeVisible();
      await expect(page.locator('[data-testid="reject-button"]')).toBeVisible();

      // Test Teacher role with read-only access to assigned supplies
      await authenticateAs(page, 'teacher');
      await supplyPage.navigateToSupplyManagement();

      // Verify Teacher can view supplies allocated to their classes
      await expect(page.locator('[data-testid="my-class-supplies"]')).toBeVisible();
      await expect(page.locator('[data-testid="class-5a-supplies"]')).toBeVisible();

      // Confirm Teacher cannot modify supply inventory or allocations
      await expect(page.locator('[data-testid="add-supply"]')).not.toBeVisible();
      await expect(page.locator('[data-testid="edit-supply"]')).not.toBeVisible();
      await expect(page.locator('[data-testid="allocate-supply"]')).not.toBeVisible();

      // Verify Teacher access is limited to educational viewing
      await page.click('[data-testid="supply-item"]');
      await expect(page.locator('[data-testid="supply-details"]')).toBeVisible();
      await expect(page.locator('[data-testid="educational-context"]')).toBeVisible();
      await expect(page.locator('[data-testid="edit-actions"]')).not.toBeVisible();

      // Test Teacher can request supplies for their classes
      await expect(page.locator('[data-testid="request-supplies"]')).toBeVisible();
      await page.click('[data-testid="request-supplies"]');
      await expect(page.locator('[data-testid="supply-request-form"]')).toBeVisible();

      // Test District Admin role with multi-school supply access
      await authenticateAs(page, 'district_admin');
      await supplyPage.navigateToSupplyManagement();

      // Verify District Admin can access multiple schools
      await expect(page.locator('[data-testid="school-selector"]')).toBeVisible();
      await page.selectOption('[data-testid="school-selector"]', 'elementary_school_1');
      await expect(page.locator('[data-testid="school-inventory"]')).toBeVisible();

      await page.selectOption('[data-testid="school-selector"]', 'middle_school_1');
      await expect(page.locator('[data-testid="school-inventory"]')).toBeVisible();

      // Test District Admin comprehensive reporting
      await page.click('[data-testid="district-reports"]');
      await expect(page.locator('[data-testid="district-wide-inventory"]')).toBeVisible();
      await expect(page.locator('[data-testid="budget-comparison"]')).toBeVisible();
      await expect(page.locator('[data-testid="utilization-analysis"]')).toBeVisible();

      // Verify role-based menu options and interface adaptations
      await authenticateAs(page, 'supply_officer');
      await expect(page.locator('[data-testid="inventory-management-menu"]')).toBeVisible();
      await expect(page.locator('[data-testid="maintenance-menu"]')).toBeVisible();
      await expect(page.locator('[data-testid="reporting-menu"]')).toBeVisible();

      await authenticateAs(page, 'teacher');
      await expect(page.locator('[data-testid="inventory-management-menu"]')).not.toBeVisible();
      await expect(page.locator('[data-testid="my-supplies-menu"]')).toBeVisible();
      await expect(page.locator('[data-testid="request-menu"]')).toBeVisible();

      // Test permission enforcement for unauthorized actions
      await authenticateAs(page, 'teacher');
      
      // Attempt unauthorized supply creation
      await page.goto('/supplies/add', { waitUntil: 'load' });
      await expect(page.locator('[data-testid="access-denied"]')).toBeVisible();
      await expect(page.locator('[data-testid="permission-error"]')).toContainText('Insufficient permissions');

      // Verify proper error messages for access denied scenarios
      await expect(page.locator('[data-testid="error-message"]')).toContainText('Teachers can view but not modify supply inventory');
      await expect(page.locator('[data-testid="contact-admin"]')).toContainText('Contact your supply officer for assistance');

      // Test role transition and permission updates
      await authenticateAs(page, 'supply_officer');
      await supplyPage.navigateToSupplyManagement();
      await expect(page.locator('[data-testid="full-access-confirmed"]')).toBeVisible();

      // Confirm comprehensive audit trail captures role-based action attribution
      await page.click('[data-testid="audit-trail"]');
      await expect(page.locator('[data-testid="user-role-logged"]')).toContainText('supply_officer');
      await expect(page.locator('[data-testid="permission-level"]')).toContainText('full_access');

      // Validate educational workflow permissions maintained
      await expect(page.locator('[data-testid="educational-workflow-permissions"]')).toBeVisible();
      await expect(page.locator('[data-testid="curriculum-alignment-access"]')).toBeVisible();

      // Test emergency access scenarios for crisis management
      await page.click('[data-testid="emergency-access"]');
      await expect(page.locator('[data-testid="emergency-protocols"]')).toBeVisible();
      await expect(page.locator('[data-testid="crisis-supply-access"]')).toBeVisible();

      // Verify role-based data filtering and visibility
      await authenticateAs(page, 'teacher');
      await page.click('[data-testid="student-allocations"]');
      await expect(page.locator('[data-testid="my-students-only"]')).toBeVisible();
      await expect(page.locator('[data-testid="other-class-supplies"]')).not.toBeVisible();

      // Confirm compliance requirements met for each role
      await page.click('[data-testid="role-compliance"]');
      await expect(page.locator('[data-testid="ferpa-compliance"]')).toContainText('Teacher access complies with FERPA student privacy requirements');
      await expect(page.locator('[data-testid="data-access-logged"]')).toContainText('All data access logged for audit compliance');

      // Test cross-role collaboration workflows for supply management
      await authenticateAs(page, 'teacher');
      await page.click('[data-testid="request-supplies"]');
      await page.fill('[data-testid="supply-request"]', 'Need 30 calculators for Grade 5 mathematics unit');
      await page.click('[data-testid="submit-request"]');

      await authenticateAs(page, 'supply_officer');
      await page.click('[data-testid="pending-requests"]');
      await expect(page.locator('[data-testid="teacher-request"]')).toContainText('30 calculators');
      await page.click('[data-testid="approve-request"]');

      // Verify collaborative workflow maintains proper permissions
      await expect(page.locator('[data-testid="collaboration-audit"]')).toContainText('Cross-role collaboration logged');
      await expect(page.locator('[data-testid="permission-maintained"]')).toContainText('Role permissions maintained throughout workflow');
    });
  });

  test.describe('Supply Lifecycle Management', () => {
    /**
     * Test complete supply lifecycle management from procurement to disposal including
     * maintenance scheduling, depreciation tracking, and educational asset optimization
     */
    test('should manage complete supply lifecycle with educational optimization', async () => {
      test.setTimeout(SUPPLY_TEST_TIMEOUT);

      await authenticateAs(page, 'supply_officer');
      await supplyPage.navigateToSupplyManagement();

      // Create new supply with comprehensive lifecycle tracking
      await supplyPage.addNewSupply();
      
      const lifecycleSupply = await createTestSupply({
        category: SupplyCategory.TECHNOLOGY_EQUIPMENT,
        itemName: 'Smart Interactive Display',
        quantity: { available: 1, allocated: 0, total: 1, minimum: 1, reorderPoint: 1 },
        procurement: {
          purchaseDate: Date.now(),
          unitCost: 2499.99,
          totalCost: 2499.99,
          purchaseOrderId: 'PO-2024-001',
          supplier: 'Educational Technology Solutions'
        },
        expectedLife: 84, // 7 years in months
        depreciationMethod: 'straight_line'
      });

      // Set up initial lifecycle tracking with acquisition details
      await page.fill('[data-testid="supply-name"]', lifecycleSupply.itemName);
      await page.selectOption('[data-testid="supply-category"]', lifecycleSupply.category);
      await page.fill('[data-testid="purchase-cost"]', '2499.99');
      await page.fill('[data-testid="purchase-order"]', 'PO-2024-001');

      // Configure lifecycle parameters
      await page.fill('[data-testid="expected-life-years"]', '7');
      await page.selectOption('[data-testid="depreciation-method"]', 'straight_line');
      await page.fill('[data-testid="residual-value"]', '200.00');

      // Set warranty information and expiration tracking
      await page.check('[data-testid="has-warranty"]');
      await page.fill('[data-testid="warranty-period"]', '3');
      await page.selectOption('[data-testid="warranty-unit"]', 'years');
      await page.fill('[data-testid="warranty-provider"]', 'Educational Technology Solutions');

      // Schedule routine maintenance based on supply type
      await page.selectOption('[data-testid="maintenance-schedule"]', 'quarterly');
      await page.fill('[data-testid="maintenance-notes"]', 'Quarterly cleaning and calibration, annual professional servicing');

      const nextMaintenanceDate = new Date();
      nextMaintenanceDate.setMonth(nextMaintenanceDate.getMonth() + 3);
      await page.fill('[data-testid="next-maintenance"]', nextMaintenanceDate.toISOString().split('T')[0]);

      await page.click('[data-testid="save-supply-lifecycle"]');
      await expect(page.locator('[data-testid="lifecycle-created"]')).toContainText('Supply lifecycle tracking initialized');

      // Track supply deployment to educational facilities
      await page.click('[data-testid="deploy-supply"]');
      await page.selectOption('[data-testid="deployment-location"]', 'classroom_5a');
      await page.fill('[data-testid="deployment-purpose"]', 'Grade 5 interactive mathematics and science instruction');
      await page.fill('[data-testid="responsible-teacher"]', 'Mrs. Johnson');

      const deploymentDate = new Date();
      await page.fill('[data-testid="deployment-date"]', deploymentDate.toISOString().split('T')[0]);
      await page.click('[data-testid="confirm-deployment"]');

      await expect(page.locator('[data-testid="deployment-recorded"]')).toContainText('Supply deployed successfully');

      // Monitor supply utilization rates and educational impact
      await page.click('[data-testid="utilization-tracking"]');
      await expect(page.locator('[data-testid="daily-usage-hours"]')).toBeVisible();
      await expect(page.locator('[data-testid="educational-sessions"]')).toBeVisible();
      await expect(page.locator('[data-testid="student-interaction-count"]')).toBeVisible();

      // Simulate utilization data entry
      await page.fill('[data-testid="weekly-usage-hours"]', '25');
      await page.fill('[data-testid="classes-served"]', '5');
      await page.fill('[data-testid="students-benefited"]', '125');
      await page.click('[data-testid="update-utilization"]');

      // Update condition assessments throughout lifecycle
      await page.click('[data-testid="condition-assessment"]');
      await page.selectOption('[data-testid="current-condition"]', ConditionStatus.VERY_GOOD.toString());
      await page.fill('[data-testid="condition-notes"]', 'Excellent condition after 6 months of classroom use. Minor wear on mounting brackets.');
      
      await captureTestPhoto(page, 'lifecycle_assessment', {
        category: 'condition',
        lifecycleStage: 'mid_life',
        educationalContext: 'Regular condition assessment during active educational use'
      });

      await page.click('[data-testid="save-condition-update"]');

      // Manage maintenance records and cost tracking
      await page.click('[data-testid="maintenance-history"]');
      await page.click('[data-testid="add-maintenance-record"]');
      
      await page.selectOption('[data-testid="maintenance-type"]', 'preventive');
      await page.fill('[data-testid="maintenance-description"]', 'Quarterly cleaning, calibration check, software updates');
      await page.fill('[data-testid="performed-by"]', 'Tech Services Team');
      await page.fill('[data-testid="maintenance-cost"]', '75.00');
      
      await page.fill('[data-testid="parts-used"]', 'Screen cleaning kit, calibration tools');
      await page.selectOption('[data-testid="condition-after"]', ConditionStatus.EXCELLENT.toString());
      
      await page.click('[data-testid="save-maintenance-record"]');
      await expect(page.locator('[data-testid="maintenance-recorded"]')).toContainText('Maintenance record saved');

      // Handle warranty claims and replacement procedures
      await page.click('[data-testid="warranty-management"]');
      await expect(page.locator('[data-testid="warranty-status"]')).toContainText('Active');
      await expect(page.locator('[data-testid="warranty-expiry"]')).toBeVisible();

      // Simulate warranty claim process
      await page.click('[data-testid="file-warranty-claim"]');
      await page.fill('[data-testid="issue-description"]', 'Intermittent touch response in lower right corner');
      await page.selectOption('[data-testid="claim-type"]', 'repair');
      await page.fill('[data-testid="claim-reference"]', 'WC-2024-001');
      await page.click('[data-testid="submit-warranty-claim"]');

      // Track educational effectiveness and learning outcomes
      await page.click('[data-testid="educational-impact"]');
      await page.fill('[data-testid="learning-outcomes"]', 'Increased student engagement in mathematics by 35%, improved collaborative learning');
      await page.fill('[data-testid="teacher-feedback"]', 'Transformative tool for visual learning and student interaction');
      await page.selectOption('[data-testid="curriculum-alignment"]', 'excellent');
      await page.click('[data-testid="save-educational-impact"]');

      // Calculate current value using depreciation methods
      await page.click('[data-testid="financial-tracking"]');
      await expect(page.locator('[data-testid="original-cost"]')).toContainText('$2,499.99');
      await expect(page.locator('[data-testid="current-value"]')).toBeVisible();
      await expect(page.locator('[data-testid="depreciation-to-date"]')).toBeVisible();
      await expect(page.locator('[data-testid="remaining-life"]')).toBeVisible();

      // Monitor for end-of-life indicators and replacement needs
      await page.click('[data-testid="lifecycle-status"]');
      await expect(page.locator('[data-testid="lifecycle-stage"]')).toContainText('Active Use');
      await expect(page.locator('[data-testid="replacement-timeline"]')).toBeVisible();
      await expect(page.locator('[data-testid="budget-planning"]')).toBeVisible();

      // Simulate end-of-life scenario and initiate disposal process
      // Fast-forward lifecycle for testing purposes
      await page.click('[data-testid="simulate-end-of-life"]');
      await expect(page.locator('[data-testid="end-of-life-alert"]')).toContainText('Supply has reached end of useful life');

      // Initiate disposal process with proper documentation
      await page.click('[data-testid="initiate-disposal"]');
      await page.selectOption('[data-testid="disposal-method"]', 'educational_donation');
      await page.fill('[data-testid="disposal-reason"]', 'Replaced with newer technology, still functional for basic educational use');
      await page.fill('[data-testid="disposal-destination"]', 'Local Community College Technology Program');

      // Generate comprehensive lifecycle cost analysis
      await page.click('[data-testid="generate-lifecycle-report"]');
      await expect(page.locator('[data-testid="total-cost-ownership"]')).toBeVisible();
      await expect(page.locator('[data-testid="cost-per-student-served"]')).toBeVisible();
      await expect(page.locator('[data-testid="educational-roi"]')).toBeVisible();

      // Update asset register with disposal information
      await page.fill('[data-testid="disposal-date"]', new Date().toISOString().split('T')[0]);
      await page.fill('[data-testid="disposal-value"]', '150.00');
      await page.click('[data-testid="complete-disposal"]');

      await expect(page.locator('[data-testid="disposal-completed"]')).toContainText('Supply disposal completed and recorded');

      // Complete disposal certificate and compliance documentation
      await page.click('[data-testid="generate-disposal-certificate"]');
      await expect(page.locator('[data-testid="disposal-certificate"]')).toBeVisible();
      await expect(page.locator('[data-testid="environmental-compliance"]')).toContainText('Disposal meets environmental standards');

      // Archive lifecycle data for educational analytics
      await page.click('[data-testid="archive-lifecycle-data"]');
      await expect(page.locator('[data-testid="data-archived"]')).toContainText('Lifecycle data archived for future analysis');

      // Validate cost-effectiveness analysis for future procurement
      await page.click('[data-testid="cost-effectiveness-analysis"]');
      await expect(page.locator('[data-testid="cost-per-year"]')).toBeVisible();
      await expect(page.locator('[data-testid="utilization-efficiency"]')).toBeVisible();
      await expect(page.locator('[data-testid="educational-value-score"]')).toBeVisible();

      // Confirm educational impact assessment completed
      await expect(page.locator('[data-testid="educational-impact-score"]')).toContainText('High Impact');
      await expect(page.locator('[data-testid="recommendation"]')).toContainText('Recommend similar technology for future procurement');
      await expect(page.locator('[data-testid="lessons-learned"]')).toBeVisible();
    });
  });

  test.describe('Compliance and Audit Testing', () => {
    /**
     * Test comprehensive supply compliance and audit capabilities including regulatory
     * compliance tracking, educational audit requirements, and complete audit trail validation
     */
    test('should maintain comprehensive compliance and audit trail for educational governance', async () => {
      test.setTimeout(SUPPLY_TEST_TIMEOUT);

      await authenticateAs(page, 'supply_officer');
      await supplyPage.navigateToSupplyManagement();

      // Generate comprehensive audit report for compliance review
      await page.click('[data-testid="audit-compliance"]');
      await page.click('[data-testid="generate-audit-report"]');
      
      const reportPeriod = {
        startDate: new Date(Date.now() - (90 * 24 * 60 * 60 * 1000)), // 90 days ago
        endDate: new Date()
      };
      
      await page.fill('[data-testid="audit-start-date"]', reportPeriod.startDate.toISOString().split('T')[0]);
      await page.fill('[data-testid="audit-end-date"]', reportPeriod.endDate.toISOString().split('T')[0]);
      await page.click('[data-testid="generate-comprehensive-audit"]');

      await expect(page.locator('[data-testid="audit-report-generated"]')).toBeVisible();

      // Verify all supply transactions included in audit trail
      await page.click('[data-testid="transaction-audit"]');
      await expect(page.locator('[data-testid="total-transactions"]')).toBeVisible();
      await expect(page.locator('[data-testid="supply-creations"]')).toBeVisible();
      await expect(page.locator('[data-testid="allocations"]')).toBeVisible();
      await expect(page.locator('[data-testid="condition-updates"]')).toBeVisible();
      await expect(page.locator('[data-testid="maintenance-records"]')).toBeVisible();

      // Check user attribution and timestamp accuracy
      await page.click('[data-testid="user-attribution"]');
      const auditEntries = page.locator('[data-testid="audit-entry"]');
      const entryCount = await auditEntries.count();
      
      for (let i = 0; i < Math.min(entryCount, 10); i++) { // Check first 10 entries
        const entry = auditEntries.nth(i);
        await expect(entry.locator('[data-testid="user-id"]')).toBeVisible();
        await expect(entry.locator('[data-testid="user-role"]')).toBeVisible();
        await expect(entry.locator('[data-testid="timestamp"]')).toBeVisible();
        await expect(entry.locator('[data-testid="action-details"]')).toBeVisible();
      }

      // Validate cost tracking and budget compliance
      await page.click('[data-testid="financial-audit"]');
      await expect(page.locator('[data-testid="total-procurement-costs"]')).toBeVisible();
      await expect(page.locator('[data-testid="budget-allocation"]')).toBeVisible();
      await expect(page.locator('[data-testid="cost-per-category"]')).toBeVisible();
      await expect(page.locator('[data-testid="budget-variance"]')).toBeVisible();

      // Review allocation accountability and authorization records
      await page.click('[data-testid="allocation-audit"]');
      await expect(page.locator('[data-testid="allocation-approvals"]')).toBeVisible();
      await expect(page.locator('[data-testid="approval-chain"]')).toBeVisible();
      await expect(page.locator('[data-testid="allocation-returns"]')).toBeVisible();
      await expect(page.locator('[data-testid="overdue-items"]')).toBeVisible();

      // Test compliance reporting for educational regulations
      await page.click('[data-testid="educational-compliance"]');
      await expect(page.locator('[data-testid="ferpa-compliance"]')).toContainText('Compliant');
      await expect(page.locator('[data-testid="student-privacy"]')).toContainText('Protected');
      await expect(page.locator('[data-testid="data-access-controls"]')).toContainText('Implemented');

      // Verify safety compliance for hazardous materials
      await page.click('[data-testid="safety-compliance"]');
      await page.selectOption('[data-testid="filter-hazardous"]', 'hazardous_only');
      
      if (await page.locator('[data-testid="hazardous-supplies"]').count() > 0) {
        await expect(page.locator('[data-testid="safety-certifications"]')).toBeVisible();
        await expect(page.locator('[data-testid="handling-procedures"]')).toBeVisible();
        await expect(page.locator('[data-testid="storage-compliance"]')).toBeVisible();
        await expect(page.locator('[data-testid="disposal-procedures"]')).toBeVisible();
      }

      // Check environmental compliance for disposal procedures
      await page.click('[data-testid="environmental-compliance"]');
      await expect(page.locator('[data-testid="disposal-methods"]')).toBeVisible();
      await expect(page.locator('[data-testid="recycling-records"]')).toBeVisible();
      await expect(page.locator('[data-testid="environmental-certifications"]')).toBeVisible();

      // Validate educational compliance for curriculum materials
      await page.click('[data-testid="curriculum-compliance"]');
      await expect(page.locator('[data-testid="educational-standards"]')).toBeVisible();
      await expect(page.locator('[data-testid="age-appropriate-materials"]')).toBeVisible();
      await expect(page.locator('[data-testid="curriculum-alignment"]')).toBeVisible();
      await expect(page.locator('[data-testid="accessibility-compliance"]')).toBeVisible();

      // Review procurement compliance and vendor management
      await page.click('[data-testid="procurement-compliance"]');
      await expect(page.locator('[data-testid="vendor-certifications"]')).toBeVisible();
      await expect(page.locator('[data-testid="purchase-order-audit"]')).toBeVisible();
      await expect(page.locator('[data-testid="competitive-bidding"]')).toBeVisible();
      await expect(page.locator('[data-testid="contract-compliance"]')).toBeVisible();

      // Test audit trail immutability and integrity
      await page.click('[data-testid="audit-integrity"]');
      await expect(page.locator('[data-testid="hash-verification"]')).toContainText('Verified');
      await expect(page.locator('[data-testid="tampering-check"]')).toContainText('No tampering detected');
      await expect(page.locator('[data-testid="blockchain-hash"]')).toBeVisible();

      // Verify role-based access logging and accountability
      await page.click('[data-testid="access-audit"]');
      await expect(page.locator('[data-testid="login-records"]')).toBeVisible();
      await expect(page.locator('[data-testid="permission-changes"]')).toBeVisible();
      await expect(page.locator('[data-testid="unauthorized-attempts"]')).toBeVisible();

      // Check photo documentation compliance and retention
      await page.click('[data-testid="photo-compliance"]');
      await expect(page.locator('[data-testid="photo-metadata"]')).toBeVisible();
      await expect(page.locator('[data-testid="storage-compliance"]')).toContainText('Cloud storage encrypted');
      await expect(page.locator('[data-testid="retention-policy"]')).toContainText('7 years');
      await expect(page.locator('[data-testid="privacy-compliance"]')).toBeVisible();

      // Validate GPS location tracking for accountability
      await page.click('[data-testid="location-audit"]');
      await expect(page.locator('[data-testid="gps-accuracy"]')).toBeVisible();
      await expect(page.locator('[data-testid="location-history"]')).toBeVisible();
      await expect(page.locator('[data-testid="movement-tracking"]')).toBeVisible();

      // Review maintenance compliance and safety records
      await page.click('[data-testid="maintenance-compliance"]');
      await expect(page.locator('[data-testid="scheduled-maintenance"]')).toBeVisible();
      await expect(page.locator('[data-testid="overdue-maintenance"]')).toBeVisible();
      await expect(page.locator('[data-testid="safety-inspections"]')).toBeVisible();
      await expect(page.locator('[data-testid="certification-renewals"]')).toBeVisible();

      // Test disposal compliance and certificate generation
      await page.click('[data-testid="disposal-compliance"]');
      await expect(page.locator('[data-testid="disposal-certificates"]')).toBeVisible();
      await expect(page.locator('[data-testid="environmental-impact"]')).toBeVisible();
      await expect(page.locator('[data-testid="data-destruction"]')).toContainText('Secure data wiping completed');

      // Verify budget allocation and expenditure tracking
      await page.click('[data-testid="budget-compliance"]');
      await expect(page.locator('[data-testid="budget-categories"]')).toBeVisible();
      await expect(page.locator('[data-testid="spending-limits"]')).toBeVisible();
      await expect(page.locator('[data-testid="approval-thresholds"]')).toBeVisible();
      await expect(page.locator('[data-testid="variance-analysis"]')).toBeVisible();

      // Check educational impact measurement and reporting
      await page.click('[data-testid="impact-compliance"]');
      await expect(page.locator('[data-testid="learning-outcomes"]')).toBeVisible();
      await expect(page.locator('[data-testid="utilization-metrics"]')).toBeVisible();
      await expect(page.locator('[data-testid="student-benefits"]')).toBeVisible();
      await expect(page.locator('[data-testid="roi-analysis"]')).toBeVisible();

      // Validate data retention policies and compliance
      await page.click('[data-testid="data-retention"]');
      await expect(page.locator('[data-testid="retention-schedule"]')).toBeVisible();
      await expect(page.locator('[data-testid="automated-deletion"]')).toBeVisible();
      await expect(page.locator('[data-testid="archive-policies"]')).toBeVisible();
      await expect(page.locator('[data-testid="legal-hold"]')).toBeVisible();

      // Confirm audit readiness and regulatory compliance
      await page.click('[data-testid="compliance-summary"]');
      await expect(page.locator('[data-testid="overall-compliance-score"]')).toBeVisible();
      await expect(page.locator('[data-testid="compliance-gaps"]')).toBeVisible();
      await expect(page.locator('[data-testid="remediation-plan"]')).toBeVisible();
      await expect(page.locator('[data-testid="audit-readiness"]')).toContainText('Audit Ready');

      // Generate and export comprehensive compliance report
      await page.click('[data-testid="export-compliance-report"]');
      await page.selectOption('[data-testid="export-format"]', 'pdf');
      await page.check('[data-testid="include-supporting-docs"]');
      await page.click('[data-testid="generate-export"]');

      const downloadPromise = page.waitForEvent('download');
      await downloadPromise;

      // Verify report contains all required compliance elements
      await expect(page.locator('[data-testid="export-complete"]')).toContainText('Compliance report exported successfully');
      await expect(page.locator('[data-testid="report-integrity"]')).toContainText('Report integrity verified');

      // Confirm regulatory compliance certification
      await expect(page.locator('[data-testid="ferpa-certified"]')).toBeVisible();
      await expect(page.locator('[data-testid="safety-certified"]')).toBeVisible();
      await expect(page.locator('[data-testid="educational-standards-met"]')).toBeVisible();
      await expect(page.locator('[data-testid="audit-trail-complete"]')).toContainText('Complete and immutable');
    });
  });
});

/**
 * Helper function implementations for supply chain E2E testing workflows
 */

/**
 * Test complete supply receipt workflow including item registration, photo documentation,
 * GPS location tracking, and condition assessment with audit trail creation
 */
async function supplyReceiptAndDocumentationWorkflow(
  page: Page,
  supplyPage: SupplyManagementPage,
  supplyData: Partial<Supply>
): Promise<void> {
  // Navigate to supply management and verify page accessibility
  await supplyPage.navigateToSupplyManagement();
  await validateAccessibility(page, 'WCAG_AA');
  
  // Authenticate with proper permissions
  await authenticateAs(page, 'supply_officer');
  
  // Start supply receipt process
  await supplyPage.addNewSupply();
  
  // Complete comprehensive supply documentation
  await page.fill('[data-testid="supply-name"]', supplyData.itemName || 'Test Supply');
  await page.selectOption('[data-testid="supply-category"]', supplyData.category || SupplyCategory.CLASSROOM_SUPPLIES);
  
  // Capture and upload condition photos
  await captureTestPhoto(page, 'condition_documentation');
  
  // Set GPS location for tracking
  const gpsCoords = await generateGPSCoordinates(GPS_TEST_COORDINATES);
  await page.fill('[data-testid="gps-latitude"]', gpsCoords.latitude.toString());
  
  // Submit and verify supply creation
  await page.click('[data-testid="submit-supply"]');
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
}

/**
 * Test supply allocation to student with comprehensive approval workflow
 */
async function supplyAllocationToStudentWorkflow(
  page: Page,
  supplyPage: SupplyManagementPage,
  supplyId: string,
  studentId: string
): Promise<void> {
  // Navigate to supply and initiate allocation
  await supplyPage.searchSupplies(supplyId);
  await page.click(`[data-testid="supply-${supplyId}"]`);
  await supplyPage.allocateSupply();
  
  // Configure student allocation
  await page.selectOption('[data-testid="allocation-type"]', AllocationType.STUDENT);
  await page.fill('[data-testid="student-search"]', studentId);
  await page.click('[data-testid="select-student"]');
  
  // Set allocation parameters and submit
  await page.fill('[data-testid="allocation-quantity"]', '1');
  await page.fill('[data-testid="allocation-purpose"]', 'Academic assignment');
  await page.click('[data-testid="submit-allocation"]');
  
  // Process approval workflow
  await authenticateAs(page, 'principal');
  await page.click('[data-testid="approve-allocation"]');
  
  // Verify allocation completion
  await expect(page.locator('[data-testid="allocation-complete"]')).toBeVisible();
}

/**
 * Test supply allocation to class with bulk management
 */
async function supplyAllocationToClassWorkflow(
  page: Page,
  supplyPage: SupplyManagementPage,
  supplyId: string,
  classId: string
): Promise<void> {
  // Navigate to supply and start class allocation
  await supplyPage.searchSupplies(supplyId);
  await page.click(`[data-testid="supply-${supplyId}"]`);
  await page.click('[data-testid="allocate-to-class"]');
  
  // Configure class allocation with educational context
  await page.selectOption('[data-testid="class-selector"]', classId);
  await page.fill('[data-testid="educational-purpose"]', 'Curriculum-based class allocation');
  await page.check('[data-testid="notify-teacher"]');
  
  // Submit and approve allocation
  await page.click('[data-testid="submit-class-allocation"]');
  await authenticateAs(page, 'principal');
  await page.click('[data-testid="approve-class-allocation"]');
  
  // Verify class allocation completion
  await expect(page.locator('[data-testid="class-allocation-complete"]')).toBeVisible();
}

/**
 * Test comprehensive supply condition assessment with maintenance scheduling
 */
async function supplyConditionAssessmentWorkflow(
  page: Page,
  supplyPage: SupplyManagementPage,
  supplyId: string
): Promise<void> {
  // Navigate to supply details
  await supplyPage.searchSupplies(supplyId);
  await page.click(`[data-testid="supply-${supplyId}"]`);
  
  // Start condition assessment
  await page.click('[data-testid="assess-condition"]');
  
  // Perform comprehensive assessment
  await captureTestPhoto(page, 'condition_assessment');
  await page.selectOption('[data-testid="condition-rating"]', ConditionStatus.VERY_GOOD.toString());
  await page.fill('[data-testid="condition-notes"]', 'Detailed condition assessment completed');
  
  // Schedule maintenance if needed
  await page.check('[data-testid="schedule-maintenance"]');
  const nextMaintenance = new Date();
  nextMaintenance.setMonth(nextMaintenance.getMonth() + 6);
  await page.fill('[data-testid="next-maintenance-date"]', nextMaintenance.toISOString().split('T')[0]);
  
  // Save assessment
  await page.click('[data-testid="save-assessment"]');
  await expect(page.locator('[data-testid="assessment-saved"]')).toBeVisible();
}

/**
 * Test inventory tracking and comprehensive reporting
 */
async function inventoryTrackingAndReportingWorkflow(
  page: Page,
  supplyPage: SupplyManagementPage
): Promise<void> {
  // Navigate to inventory dashboard
  await page.click('[data-testid="inventory-dashboard"]');
  await expect(page.locator('[data-testid="dashboard-loaded"]')).toBeVisible();
  
  // Generate comprehensive reports
  await supplyPage.generateInventoryReport();
  await expect(page.locator('[data-testid="report-generated"]')).toBeVisible();
  
  // Validate educational analytics
  await expect(page.locator('[data-testid="educational-metrics"]')).toBeVisible();
  await expect(page.locator('[data-testid="utilization-analysis"]')).toBeVisible();
  
  // Export reports for stakeholders
  await page.click('[data-testid="export-report"]');
  const downloadPromise = page.waitForEvent('download');
  await downloadPromise;
}

/**
 * Test offline supply management with synchronization
 */
async function offlineSupplyManagementWorkflow(
  page: Page,
  supplyPage: SupplyManagementPage
): Promise<void> {
  // Simulate offline conditions
  await simulateNetworkConditions(page, 'offline');
  await expect(page.locator('[data-testid="offline-indicator"]')).toBeVisible();
  
  // Perform offline operations
  await supplyPage.addNewSupply();
  await page.fill('[data-testid="supply-name"]', 'Offline Test Supply');
  await page.click('[data-testid="save-offline"]');
  await expect(page.locator('[data-testid="offline-saved"]')).toBeVisible();
  
  // Restore connectivity and sync
  await simulateNetworkConditions(page, 'online');
  await waitForSyncCompletion(page);
  await expect(page.locator('[data-testid="sync-complete"]')).toBeVisible();
}

/**
 * Test role-based access control across all supply management functions
 */
async function roleBasedSupplyAccessControl(
  page: Page,
  supplyPage: SupplyManagementPage
): Promise<void> {
  // Test Supply Officer permissions
  await authenticateAs(page, 'supply_officer');
  await expect(page.locator('[data-testid="full-access"]')).toBeVisible();
  
  // Test Principal permissions  
  await authenticateAs(page, 'principal');
  await expect(page.locator('[data-testid="oversight-access"]')).toBeVisible();
  
  // Test Teacher permissions
  await authenticateAs(page, 'teacher');
  await expect(page.locator('[data-testid="limited-access"]')).toBeVisible();
  await expect(page.locator('[data-testid="add-supply"]')).not.toBeVisible();
}

/**
 * Test complete supply lifecycle from procurement to disposal
 */
async function supplyLifecycleManagementWorkflow(
  page: Page,
  supplyPage: SupplyManagementPage,
  testSupply: Supply
): Promise<void> {
  // Create supply with lifecycle tracking
  await supplyPage.addNewSupply();
  await page.fill('[data-testid="supply-name"]', testSupply.itemName);
  await page.fill('[data-testid="expected-life"]', '7');
  await page.selectOption('[data-testid="depreciation-method"]', 'straight_line');
  
  // Track throughout lifecycle
  await page.click('[data-testid="deploy-supply"]');
  await page.click('[data-testid="schedule-maintenance"]');
  
  // Simulate end-of-life and disposal
  await page.click('[data-testid="initiate-disposal"]');
  await page.selectOption('[data-testid="disposal-method"]', 'donation');
  await page.click('[data-testid="complete-disposal"]');
  
  await expect(page.locator('[data-testid="lifecycle-complete"]')).toBeVisible();
}

/**
 * Test comprehensive compliance and audit trail functionality
 */
async function supplyComplianceAndAuditWorkflow(
  page: Page,
  supplyPage: SupplyManagementPage
): Promise<void> {
  // Generate comprehensive audit report
  await page.click('[data-testid="compliance-audit"]');
  await page.click('[data-testid="generate-audit-report"]');
  
  // Validate compliance across all areas
  await expect(page.locator('[data-testid="ferpa-compliance"]')).toContainText('Compliant');
  await expect(page.locator('[data-testid="safety-compliance"]')).toContainText('Compliant');
  await expect(page.locator('[data-testid="audit-trail-complete"]')).toBeVisible();
  
  // Export compliance documentation
  await page.click('[data-testid="export-compliance"]');
  const downloadPromise = page.waitForEvent('download');
  await downloadPromise;
}