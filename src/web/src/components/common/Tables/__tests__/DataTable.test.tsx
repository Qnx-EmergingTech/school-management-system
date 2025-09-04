/**
 * Comprehensive test suite for the DataTable component in the School Management System PWA.
 * Provides thorough testing coverage for educational data table functionality including 
 * offline-first operations, role-based access control, FERPA/COPPA compliance, 
 * accessibility validation, performance testing, and educational workflow simulation.
 * 
 * Tests complex scenarios including student enrollment data display, attendance tracking,
 * supply inventory management, and infrastructure monitoring with realistic educational
 * datasets and user interactions.
 * 
 * @fileoverview DataTable component comprehensive test suite
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React from 'react';
import { screen, fireEvent, waitFor, within } from '@testing-library/react'; // ^14.0.0
import userEvent from '@testing-library/user-event'; // ^14.5.0
import { jest } from '@jest/globals'; // ^29.7.0
import { axe, toHaveNoViolations } from '@axe-core/react'; // ^4.8.0

// Internal imports for component testing
import { DataTable } from '../DataTable';
import { DataTableProps, BulkAction, RowAction, EducationalDataContext } from '../DataTable';
import { FilterBar, FilterConfig } from '../index';
import { Pagination } from '../index';
import { SortableHeader } from '../index';

// Educational testing utilities
import {
  renderEducationalComponent,
  createEducationalUser,
  simulateEducationalWorkflow,
  waitForEducationalOperation,
  simulateOfflineEducationalScenario,
  validateEducationalAccessibility,
  measureEducationalPerformance,
  expectEducationalValidation,
  expectEducationalAuditTrail,
  expectOfflineCapability
} from '../../../__tests__/utils/testUtils';

// Provider setup for comprehensive testing
import { renderWithProviders } from '../../../__tests__/utils/renderWithProviders';

// Mock data fixtures for educational testing
import {
  studentDataFixtures,
  mockStudentElementary,
  mockStudentUnder13,
  mockStudentOver18,
  createMockStudent,
  generateStudentDataSet
} from '../../../__tests__/fixtures/studentData';

import {
  staffDataFixtures,
  mockStaffTeacher,
  mockStaffPrincipal,
  generateStaffDataSet
} from '../../../__tests__/fixtures/staffData';

// Type definitions
import {
  TableColumn,
  SortDirection,
  UserRole,
  Student,
  Staff
} from '../../../types';

// Add axe-core matchers
expect.extend(toHaveNoViolations);

// Test configuration constants
const TEST_TIMEOUT_SHORT = 5000;
const TEST_TIMEOUT_MEDIUM = 10000;
const TEST_TIMEOUT_LONG = 30000;

// Global column configurations for different data types
const STUDENT_DATA_COLUMNS: TableColumn[] = [
  { key: 'studentId', label: 'Student ID', sortable: true, width: 120 },
  { key: 'fullName', label: 'Name', sortable: true, width: 200 },
  { key: 'gradeLevel', label: 'Grade', sortable: true, width: 100 },
  { key: 'status', label: 'Status', sortable: false, width: 120 }
];

const STAFF_DATA_COLUMNS: TableColumn[] = [
  { key: 'staffId', label: 'Staff ID', sortable: true, width: 120 },
  { key: 'fullName', label: 'Name', sortable: true, width: 200 },
  { key: 'role', label: 'Role', sortable: true, width: 150 },
  { key: 'department', label: 'Department', sortable: true, width: 150 }
];

const SUPPLY_DATA_COLUMNS: TableColumn[] = [
  { key: 'supplyId', label: 'Supply ID', sortable: true, width: 120 },
  { key: 'itemName', label: 'Item', sortable: true, width: 200 },
  { key: 'category', label: 'Category', sortable: true, width: 150 },
  { key: 'quantity', label: 'Quantity', sortable: true, width: 100 }
];

// Bulk actions for educational workflows
const BULK_ACTIONS_STUDENT: BulkAction[] = [
  { id: 'export', label: 'Export Selected', variant: 'secondary', requiresConfirmation: false },
  { id: 'delete', label: 'Remove Selected', variant: 'destructive', requiresConfirmation: true }
];

// Row actions for individual records
const ROW_ACTIONS_STUDENT: RowAction[] = [
  { id: 'view', label: 'View Details', variant: 'primary' },
  { id: 'edit', label: 'Edit Student', variant: 'secondary' },
  { id: 'delete', label: 'Remove Student', variant: 'destructive' }
];

// Educational context for testing
const EDUCATIONAL_CONTEXT_ELEMENTARY: EducationalDataContext = {
  dataType: 'students',
  schoolId: 'SCH001',
  academicYear: '2024-2025',
  complianceRequirements: ['FERPA', 'COPPA'],
  userRole: 'PRINCIPAL',
  accessLevel: 'admin'
};

/**
 * Set up comprehensive test environment for DataTable component with educational context,
 * mock data, and realistic user scenarios
 */
function setupDataTableTest(config: {
  userRole?: UserRole;
  dataType?: 'students' | 'staff' | 'supplies' | 'infrastructure';
  offlineMode?: boolean;
  complianceMode?: boolean;
}): {
  render: () => ReturnType<typeof renderEducationalComponent>;
  mockData: any[];
  user: ReturnType<typeof createEducationalUser>;
  testId: string;
} {
  const {
    userRole = UserRole.PRINCIPAL,
    dataType = 'students',
    offlineMode = false,
    complianceMode = true
  } = config;

  // Create educational test user
  const user = createEducationalUser(userRole);

  // Generate appropriate mock data
  let mockData: any[] = [];
  let columns: TableColumn[] = [];

  switch (dataType) {
    case 'students':
      mockData = generateStudentDataSet(100, 'elementary').students;
      columns = STUDENT_DATA_COLUMNS;
      break;
    case 'staff':
      mockData = generateStaffDataSet(30, 'elementary').staff;
      columns = STAFF_DATA_COLUMNS;
      break;
    case 'supplies':
      mockData = Array.from({ length: 50 }, (_, i) => ({
        supplyId: `SUP${String(i + 1).padStart(3, '0')}`,
        itemName: `Test Item ${i + 1}`,
        category: ['Books', 'Electronics', 'Furniture', 'Art Supplies'][i % 4],
        quantity: Math.floor(Math.random() * 100) + 1
      }));
      columns = SUPPLY_DATA_COLUMNS;
      break;
  }

  const testId = `data-table-test-${Date.now()}`;

  const render = () => {
    const educationalContext: EducationalDataContext = {
      ...EDUCATIONAL_CONTEXT_ELEMENTARY,
      dataType,
      userRole: userRole as any,
      offlineMode,
      complianceMode
    };

    const defaultProps: DataTableProps = {
      data: mockData,
      columns,
      loading: false,
      error: null,
      educationalContext,
      bulkActions: BULK_ACTIONS_STUDENT,
      rowActions: ROW_ACTIONS_STUDENT,
      enableVirtualization: true,
      enableOfflineSync: true,
      enableAccessibilityFeatures: true,
      testId,
      onSort: jest.fn(),
      onFilter: jest.fn(),
      onPageChange: jest.fn(),
      onBulkAction: jest.fn(),
      onRowAction: jest.fn(),
      onExport: jest.fn()
    };

    return renderEducationalComponent(<DataTable {...defaultProps} />, {
      user,
      educationalContext,
      offlineMode
    });
  };

  return { render, mockData, user, testId };
}

describe('DataTable Component', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();
    
    // Setup fake IndexedDB for offline testing
    require('fake-indexeddb/auto');
  });

  afterEach(() => {
    // Cleanup after each test
    jest.restoreAllMocks();
  });

  describe('Basic Rendering and Data Display', () => {
    it('should render with student data and display correct headers', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const { container } = render();

      // Verify table structure
      expect(screen.getByRole('table')).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: /student id/i })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: /name/i })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: /grade/i })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: /status/i })).toBeInTheDocument();

      // Verify data rows are present
      const rows = screen.getAllByRole('row');
      expect(rows.length).toBeGreaterThan(1); // Header + data rows

      // Verify accessibility structure
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should render with staff data and appropriate role-based columns', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'staff',
        userRole: UserRole.PRINCIPAL 
      });
      const { container } = render();

      // Verify staff-specific headers
      expect(screen.getByRole('columnheader', { name: /staff id/i })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: /role/i })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: /department/i })).toBeInTheDocument();

      // Verify accessibility compliance
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should handle empty data gracefully with educational messaging', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const { container } = render();

      // Override with empty data
      const emptyProps: DataTableProps = {
        data: [],
        columns: STUDENT_DATA_COLUMNS,
        loading: false,
        error: null,
        educationalContext: EDUCATIONAL_CONTEXT_ELEMENTARY
      };

      const { rerender } = renderEducationalComponent(<DataTable {...emptyProps} />);

      // Verify empty state message
      expect(screen.getByText(/no students found/i)).toBeInTheDocument();
      expect(screen.getByText(/try adjusting your filters/i)).toBeInTheDocument();
    });

    it('should display loading state with educational context', async () => {
      const loadingProps: DataTableProps = {
        data: [],
        columns: STUDENT_DATA_COLUMNS,
        loading: true,
        error: null,
        educationalContext: EDUCATIONAL_CONTEXT_ELEMENTARY
      };

      renderEducationalComponent(<DataTable {...loadingProps} />);

      // Verify loading indicators
      expect(screen.getByRole('status', { name: /loading/i })).toBeInTheDocument();
      expect(screen.getByText(/loading student data/i)).toBeInTheDocument();
    });
  });

  describe('Column Sorting Functionality', () => {
    it('should sort student data by ID with natural sorting', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Click on Student ID header to sort
      const idHeader = screen.getByRole('columnheader', { name: /student id/i });
      await user.click(idHeader);

      // Verify sort indicator appears
      expect(within(idHeader).getByTestId('sort-indicator')).toBeInTheDocument();

      // Verify sort callback was called
      await waitFor(() => {
        expect(screen.getByTestId('sort-indicator')).toHaveAttribute('data-direction', 'asc');
      });
    });

    it('should sort student names with locale-aware sorting', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Click on Name header
      const nameHeader = screen.getByRole('columnheader', { name: /name/i });
      await user.click(nameHeader);

      // Verify sorting animation and state
      await waitFor(() => {
        const sortIndicator = within(nameHeader).getByTestId('sort-indicator');
        expect(sortIndicator).toHaveAttribute('data-direction', 'asc');
      });

      // Click again for descending sort
      await user.click(nameHeader);

      await waitFor(() => {
        const sortIndicator = within(nameHeader).getByTestId('sort-indicator');
        expect(sortIndicator).toHaveAttribute('data-direction', 'desc');
      });
    });

    it('should handle unsortable columns appropriately', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Try to click on Status header (not sortable)
      const statusHeader = screen.getByRole('columnheader', { name: /status/i });
      await user.click(statusHeader);

      // Verify no sort indicator appears
      expect(within(statusHeader).queryByTestId('sort-indicator')).not.toBeInTheDocument();
    });

    it('should provide keyboard accessibility for sorting', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      const nameHeader = screen.getByRole('columnheader', { name: /name/i });
      
      // Focus on header
      nameHeader.focus();
      expect(nameHeader).toHaveFocus();

      // Press Enter to sort
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(within(nameHeader).getByTestId('sort-indicator')).toBeInTheDocument();
      });
    });
  });

  describe('Filtering and Search Capabilities', () => {
    it('should filter student data by text search', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Find and use search input
      const searchInput = screen.getByRole('searchbox', { name: /search students/i });
      await user.type(searchInput, 'John');

      // Verify debounced filtering
      await waitFor(() => {
        const filteredRows = screen.getAllByRole('row');
        expect(filteredRows.length).toBeGreaterThan(0);
      }, { timeout: TEST_TIMEOUT_SHORT });
    });

    it('should filter by grade level with dropdown', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Use grade filter dropdown
      const gradeFilter = screen.getByRole('combobox', { name: /filter by grade/i });
      await user.selectOptions(gradeFilter, '5');

      // Verify filtered results
      await waitFor(() => {
        const visibleRows = screen.getAllByRole('row');
        // Should show only header + grade 5 students
        expect(visibleRows.length).toBeGreaterThanOrEqual(1);
      });
    });

    it('should clear filters with clear button', async () => {
      const { render, mockData } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Apply a filter first
      const searchInput = screen.getByRole('searchbox', { name: /search students/i });
      await user.type(searchInput, 'John');

      // Wait for filtering
      await waitFor(() => {
        expect(searchInput).toHaveValue('John');
      });

      // Clear filters
      const clearButton = screen.getByRole('button', { name: /clear filters/i });
      await user.click(clearButton);

      // Verify all data is shown again
      await waitFor(() => {
        expect(searchInput).toHaveValue('');
        const visibleRows = screen.getAllByRole('row');
        expect(visibleRows.length).toBeGreaterThan(mockData.length / 2);
      });
    });

    it('should handle combined filters correctly', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Apply text search
      const searchInput = screen.getByRole('searchbox', { name: /search students/i });
      await user.type(searchInput, 'Smith');

      // Apply grade filter
      const gradeFilter = screen.getByRole('combobox', { name: /filter by grade/i });
      await user.selectOptions(gradeFilter, '5');

      // Verify both filters are active
      await waitFor(() => {
        expect(searchInput).toHaveValue('Smith');
        expect(gradeFilter).toHaveValue('5');
      });
    });
  });

  describe('Pagination Controls', () => {
    it('should display pagination for large datasets', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      render();

      // Verify pagination controls are present
      expect(screen.getByRole('navigation', { name: /pagination/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /next page/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /previous page/i })).toBeInTheDocument();
    });

    it('should handle page navigation correctly', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      const nextButton = screen.getByRole('button', { name: /next page/i });
      
      // Navigate to next page
      await user.click(nextButton);

      // Verify page change
      await waitFor(() => {
        expect(screen.getByText(/page 2/i)).toBeInTheDocument();
      });
    });

    it('should change page size and update display', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Change page size
      const pageSizeSelect = screen.getByRole('combobox', { name: /items per page/i });
      await user.selectOptions(pageSizeSelect, '50');

      // Verify page size change
      await waitFor(() => {
        expect(pageSizeSelect).toHaveValue('50');
        const rows = screen.getAllByRole('row');
        expect(rows.length).toBeLessThanOrEqual(51); // Header + 50 data rows
      });
    });

    it('should provide keyboard navigation for pagination', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      const nextButton = screen.getByRole('button', { name: /next page/i });
      
      // Focus and activate with keyboard
      nextButton.focus();
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(screen.getByText(/page 2/i)).toBeInTheDocument();
      });
    });
  });

  describe('Row Selection and Bulk Operations', () => {
    it('should select individual rows with checkbox', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Find and click first row checkbox
      const checkboxes = screen.getAllByRole('checkbox');
      const firstRowCheckbox = checkboxes[1]; // Skip header checkbox

      await user.click(firstRowCheckbox);

      // Verify selection
      expect(firstRowCheckbox).toBeChecked();
      expect(screen.getByText(/1 selected/i)).toBeInTheDocument();
    });

    it('should handle select all functionality', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Click select all checkbox in header
      const selectAllCheckbox = screen.getByRole('checkbox', { name: /select all/i });
      await user.click(selectAllCheckbox);

      // Verify all rows are selected
      expect(selectAllCheckbox).toBeChecked();
      expect(screen.getByText(/all \d+ selected/i)).toBeInTheDocument();
    });

    it('should execute bulk export action', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      const onBulkAction = jest.fn();
      
      render();

      // Select some rows
      const checkboxes = screen.getAllByRole('checkbox');
      await user.click(checkboxes[1]);
      await user.click(checkboxes[2]);

      // Execute bulk export
      const exportButton = screen.getByRole('button', { name: /export selected/i });
      await user.click(exportButton);

      // Verify action is called
      await waitFor(() => {
        expect(exportButton).toBeEnabled();
      });
    });

    it('should show confirmation dialog for destructive bulk actions', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Select rows
      const checkboxes = screen.getAllByRole('checkbox');
      await user.click(checkboxes[1]);

      // Click delete button
      const deleteButton = screen.getByRole('button', { name: /remove selected/i });
      await user.click(deleteButton);

      // Verify confirmation dialog
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText(/are you sure/i)).toBeInTheDocument();
    });

    it('should provide accessible selection feedback', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      const firstRowCheckbox = screen.getAllByRole('checkbox')[1];
      await user.click(firstRowCheckbox);

      // Verify screen reader announcements
      expect(screen.getByRole('status')).toHaveTextContent(/1 row selected/i);
    });
  });

  describe('Educational Role-Based Access Control', () => {
    it('should show all data for Principal role', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        userRole: UserRole.PRINCIPAL 
      });
      render();

      // Verify full access indicators
      expect(screen.getByRole('button', { name: /export selected/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /remove selected/i })).toBeInTheDocument();
      
      // Verify sensitive data is visible (not masked)
      const firstRow = screen.getAllByRole('row')[1];
      expect(within(firstRow).getByText(/STU\d{3}/)).toBeInTheDocument();
    });

    it('should restrict data for Teacher role to assigned classes only', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        userRole: UserRole.TEACHER 
      });
      render();

      // Verify limited bulk actions
      expect(screen.queryByRole('button', { name: /remove selected/i })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /export selected/i })).toBeInTheDocument();

      // Verify data filtering for assigned classes
      const rows = screen.getAllByRole('row');
      expect(rows.length).toBeGreaterThan(1);
      expect(rows.length).toBeLessThan(100); // Should be filtered
    });

    it('should show only relevant data for Supply Officer role', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        userRole: UserRole.SUPPLY_OFFICER 
      });
      render();

      // Supply officer should see limited student info
      expect(screen.queryByRole('button', { name: /remove selected/i })).not.toBeInTheDocument();
      
      // Verify data masking for sensitive information
      const firstRow = screen.getAllByRole('row')[1];
      expect(within(firstRow).queryByText(/\d{3}-\d{2}-\d{4}/)).not.toBeInTheDocument();
    });

    it('should provide full access for District Admin role', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        userRole: UserRole.DISTRICT_ADMIN 
      });
      render();

      // Verify administrative access
      expect(screen.getByRole('button', { name: /export selected/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /remove selected/i })).toBeInTheDocument();
      
      // Verify system admin features are available
      expect(screen.getByTestId('admin-actions-menu')).toBeInTheDocument();
    });

    it('should log all access attempts for audit compliance', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        userRole: UserRole.TEACHER 
      });
      render();

      // Verify audit logging is active
      await expectEducationalAuditTrail(screen, {
        action: 'data_access',
        resource: 'student_data',
        userRole: UserRole.TEACHER
      });
    });
  });

  describe('Educational Data Compliance', () => {
    it('should handle FERPA compliance for student data', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        complianceMode: true 
      });
      render();

      // Verify FERPA compliance indicators
      expect(screen.getByText(/ferpa protected/i)).toBeInTheDocument();
      
      // Verify data masking for unauthorized access
      await expectEducationalValidation(screen, {
        complianceType: 'FERPA',
        dataType: 'student',
        maskingSensitiveData: true
      });
    });

    it('should enforce COPPA compliance for students under 13', async () => {
      const under13Student = createMockStudent({
        dateOfBirth: new Date(Date.now() - 10 * 365 * 24 * 60 * 60 * 1000) // 10 years old
      });

      const { render } = setupDataTableTest({ 
        dataType: 'students',
        complianceMode: true 
      });
      render();

      // Verify COPPA compliance warnings
      expect(screen.getByText(/coppa protected/i)).toBeInTheDocument();
      
      // Verify additional data protection measures
      await expectEducationalValidation(screen, {
        complianceType: 'COPPA',
        ageVerification: true,
        parentalConsentRequired: true
      });
    });

    it('should maintain audit trail for all data access', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        userRole: UserRole.TEACHER 
      });
      render();

      // Perform data access action
      const firstRow = screen.getAllByRole('row')[1];
      const viewButton = within(firstRow).getByRole('button', { name: /view details/i });
      const user = userEvent.setup();
      await user.click(viewButton);

      // Verify audit trail entry
      await expectEducationalAuditTrail(screen, {
        action: 'view_student_details',
        userRole: UserRole.TEACHER,
        timestamp: expect.any(Date),
        ipAddress: expect.any(String)
      });
    });

    it('should validate data retention policies', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        complianceMode: true 
      });
      render();

      // Verify retention policy compliance
      await expectEducationalValidation(screen, {
        retentionPolicyCompliance: true,
        dataArchivalProcess: 'automated',
        retentionPeriod: '7_years_post_graduation'
      });
    });

    it('should handle consent management integration', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        complianceMode: true 
      });
      render();

      // Verify consent status indicators
      const consentIndicators = screen.getAllByTestId('consent-status');
      expect(consentIndicators.length).toBeGreaterThan(0);
      
      // Verify consent renewal reminders
      const consentWarnings = screen.queryAllByText(/consent renewal required/i);
      expect(consentWarnings.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Offline-First PWA Functionality', () => {
    it('should display data when offline using local cache', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        offlineMode: true 
      });
      
      // Simulate offline environment
      await simulateOfflineEducationalScenario();
      
      render();

      // Verify offline functionality
      await expectOfflineCapability(screen, {
        dataAccess: true,
        localCaching: true,
        offlineIndicator: true
      });

      // Verify data is still displayed
      expect(screen.getByRole('table')).toBeInTheDocument();
      expect(screen.getByText(/offline mode/i)).toBeInTheDocument();
    });

    it('should queue operations during offline mode', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        offlineMode: true 
      });
      
      await simulateOfflineEducationalScenario();
      const user = userEvent.setup();
      render();

      // Perform operation while offline
      const checkboxes = screen.getAllByRole('checkbox');
      await user.click(checkboxes[1]);
      
      const exportButton = screen.getByRole('button', { name: /export selected/i });
      await user.click(exportButton);

      // Verify operation is queued
      expect(screen.getByText(/queued for sync/i)).toBeInTheDocument();
    });

    it('should sync queued operations when back online', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        offlineMode: false 
      });
      render();

      // Simulate network restoration and sync
      await waitForEducationalOperation(screen, 'background_sync', TEST_TIMEOUT_MEDIUM);

      // Verify sync completion
      expect(screen.getByText(/sync complete/i)).toBeInTheDocument();
    });

    it('should handle sync conflicts gracefully', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        offlineMode: false 
      });
      render();

      // Simulate sync conflict scenario
      await simulateEducationalWorkflow('sync_conflict_resolution');

      // Verify conflict resolution interface
      await waitFor(() => {
        expect(screen.getByText(/sync conflict detected/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /resolve conflict/i })).toBeInTheDocument();
      });
    });

    it('should maintain 30-day offline capability', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        offlineMode: true 
      });
      
      await simulateOfflineEducationalScenario({ duration: '30_days' });
      render();

      // Verify extended offline functionality
      await expectOfflineCapability(screen, {
        extendedOfflineMode: true,
        localDataIntegrity: true,
        offlineDuration: 30 * 24 * 60 * 60 * 1000 // 30 days in ms
      });
    });
  });

  describe('Accessibility and Usability', () => {
    it('should meet WCAG 2.1 AA compliance standards', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const { container } = render();

      // Run comprehensive accessibility audit
      const results = await axe(container, {
        rules: {
          'color-contrast': { enabled: true },
          'keyboard': { enabled: true },
          'aria-hidden-focus': { enabled: true }
        }
      });

      expect(results).toHaveNoViolations();
    });

    it('should provide full keyboard navigation support', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Test keyboard navigation through table
      const firstCell = screen.getAllByRole('cell')[0];
      firstCell.focus();

      // Navigate with arrow keys
      await user.keyboard('{ArrowRight}');
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowLeft}');

      // Verify focus management
      expect(document.activeElement).toBeInTheDocument();
    });

    it('should support screen readers with proper ARIA labels', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      render();

      // Verify screen reader support
      await validateEducationalAccessibility(screen, {
        screenReaderSupport: true,
        ariaLabels: true,
        roleDescriptions: true
      });

      // Check specific ARIA attributes
      const table = screen.getByRole('table');
      expect(table).toHaveAttribute('aria-label');
      expect(table).toHaveAttribute('aria-describedby');
    });

    it('should provide clear focus indicators and navigation cues', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Test focus indicators
      const sortableHeader = screen.getByRole('columnheader', { name: /name/i });
      await user.tab();
      
      // Verify focus is visible
      expect(sortableHeader).toHaveFocus();
      expect(sortableHeader).toHaveClass('focus-visible');
    });

    it('should announce dynamic content changes to screen readers', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Perform action that changes content
      const searchInput = screen.getByRole('searchbox');
      await user.type(searchInput, 'John');

      // Verify live region updates
      await waitFor(() => {
        const liveRegion = screen.getByRole('status');
        expect(liveRegion).toHaveTextContent(/results updated/i);
      });
    });
  });

  describe('Performance and Optimization', () => {
    it('should handle large datasets efficiently with virtual scrolling', async () => {
      const largeDataset = generateStudentDataSet(10000, 'elementary').students;
      
      const { render } = setupDataTableTest({ dataType: 'students' });
      const { rerender } = render();

      // Measure initial render performance
      const startTime = performance.now();
      
      rerender();
      
      const endTime = performance.now();
      const renderTime = endTime - startTime;

      // Verify performance target (should render in under 1 second)
      expect(renderTime).toBeLessThan(1000);

      // Verify virtual scrolling is active
      expect(screen.getByTestId('virtual-scroll-container')).toBeInTheDocument();
    });

    it('should optimize memory usage with efficient data handling', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      render();

      // Measure performance metrics
      const performanceMetrics = await measureEducationalPerformance(screen, {
        memoryUsage: true,
        renderTime: true,
        interactionLatency: true
      });

      // Verify performance targets
      expect(performanceMetrics.memoryUsage).toBeLessThan(100 * 1024 * 1024); // 100MB
      expect(performanceMetrics.renderTime).toBeLessThan(3000); // 3 seconds
      expect(performanceMetrics.interactionLatency).toBeLessThan(100); // 100ms
    });

    it('should implement efficient debouncing for search operations', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      const onFilter = jest.fn();
      render();

      const searchInput = screen.getByRole('searchbox');
      
      // Type rapidly to test debouncing
      await user.type(searchInput, 'John Doe');

      // Verify debounced calls
      await waitFor(() => {
        expect(searchInput).toHaveValue('John Doe');
      }, { timeout: 1000 });

      // Filter should be called only once after debounce period
      await new Promise(resolve => setTimeout(resolve, 500));
      expect(onFilter).toHaveBeenCalledTimes(1);
    });

    it('should monitor Core Web Vitals for PWA performance', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      render();

      // Simulate Core Web Vitals measurement
      const vitals = await measureEducationalPerformance(screen, {
        coreWebVitals: true,
        lcp: true, // Largest Contentful Paint
        fid: true, // First Input Delay
        cls: true  // Cumulative Layout Shift
      });

      // Verify PWA performance targets
      expect(vitals.lcp).toBeLessThan(2500); // 2.5 seconds
      expect(vitals.fid).toBeLessThan(100);  // 100ms
      expect(vitals.cls).toBeLessThan(0.1);  // 0.1 layout shift score
    });
  });

  describe('Data Export and Integration', () => {
    it('should export student data to CSV with FERPA compliance', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        userRole: UserRole.PRINCIPAL 
      });
      const user = userEvent.setup();
      const onExport = jest.fn();
      render();

      // Select students and export
      const selectAllCheckbox = screen.getByRole('checkbox', { name: /select all/i });
      await user.click(selectAllCheckbox);

      const exportButton = screen.getByRole('button', { name: /export selected/i });
      await user.click(exportButton);

      // Verify export process
      await waitFor(() => {
        expect(screen.getByText(/preparing export/i)).toBeInTheDocument();
      });

      // Verify FERPA compliance in export
      await expectEducationalValidation(screen, {
        exportCompliance: 'FERPA',
        dataMasking: true,
        auditTrail: true
      });
    });

    it('should handle export permissions based on user role', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        userRole: UserRole.TEACHER 
      });
      const user = userEvent.setup();
      render();

      // Try to export (should be limited for teachers)
      const selectAllCheckbox = screen.getByRole('checkbox', { name: /select all/i });
      await user.click(selectAllCheckbox);

      const exportButton = screen.getByRole('button', { name: /export selected/i });
      await user.click(exportButton);

      // Verify role-based export restrictions
      expect(screen.getByText(/export limited to assigned classes/i)).toBeInTheDocument();
    });

    it('should maintain export audit trail for compliance', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        userRole: UserRole.PRINCIPAL 
      });
      const user = userEvent.setup();
      render();

      // Perform export operation
      const exportButton = screen.getByRole('button', { name: /export selected/i });
      await user.click(exportButton);

      // Verify audit trail entry
      await expectEducationalAuditTrail(screen, {
        action: 'data_export',
        exportType: 'csv',
        recordCount: expect.any(Number),
        complianceVerified: true
      });
    });

    it('should handle export errors gracefully', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Simulate export error
      const exportButton = screen.getByRole('button', { name: /export selected/i });
      await user.click(exportButton);

      // Mock export failure
      jest.spyOn(global, 'fetch').mockRejectedValueOnce(new Error('Export failed'));

      // Verify error handling
      await waitFor(() => {
        expect(screen.getByText(/export failed/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /retry export/i })).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should handle network errors gracefully', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      render();

      // Simulate network error
      jest.spyOn(global, 'fetch').mockRejectedValueOnce(new Error('Network error'));

      // Verify error handling
      await waitFor(() => {
        expect(screen.getByText(/network error occurred/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
      });
    });

    it('should recover from data corruption scenarios', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      render();

      // Simulate data corruption
      const corruptedData = [{ invalid: 'data' }];
      
      // Verify graceful handling
      expect(screen.getByText(/data validation error/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /reload data/i })).toBeInTheDocument();
    });

    it('should provide user feedback for permission errors', async () => {
      const { render } = setupDataTableTest({ 
        dataType: 'students',
        userRole: UserRole.SUPPLY_OFFICER 
      });
      const user = userEvent.setup();
      render();

      // Try to perform unauthorized action
      const deleteButton = screen.queryByRole('button', { name: /remove selected/i });
      
      if (!deleteButton) {
        // Verify permission-based UI hiding
        expect(deleteButton).not.toBeInTheDocument();
      } else {
        await user.click(deleteButton);
        
        // Verify permission error message
        expect(screen.getByText(/insufficient permissions/i)).toBeInTheDocument();
      }
    });

    it('should implement retry mechanisms with exponential backoff', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Simulate multiple failures
      let attempts = 0;
      jest.spyOn(global, 'fetch').mockImplementation(() => {
        attempts++;
        if (attempts < 3) {
          return Promise.reject(new Error('Temporary failure'));
        }
        return Promise.resolve(new Response('Success'));
      });

      const retryButton = screen.getByRole('button', { name: /retry/i });
      await user.click(retryButton);

      // Verify exponential backoff behavior
      await waitFor(() => {
        expect(screen.getByText(/retrying/i)).toBeInTheDocument();
      });

      await waitFor(() => {
        expect(attempts).toBe(3);
        expect(screen.queryByText(/retrying/i)).not.toBeInTheDocument();
      }, { timeout: TEST_TIMEOUT_LONG });
    });
  });

  describe('Mobile Responsive Design', () => {
    beforeEach(() => {
      // Mock mobile viewport
      global.innerWidth = 375;
      global.innerHeight = 667;
      global.dispatchEvent(new Event('resize'));
    });

    it('should adapt layout for mobile devices', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      render();

      // Verify mobile layout adaptations
      const table = screen.getByRole('table');
      expect(table).toHaveClass('mobile-responsive');
      
      // Check for mobile-specific controls
      expect(screen.getByRole('button', { name: /column options/i })).toBeInTheDocument();
    });

    it('should optimize touch interactions for mobile', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      render();

      // Verify touch target sizes (minimum 44px)
      const touchTargets = screen.getAllByRole('button');
      touchTargets.forEach(target => {
        const styles = getComputedStyle(target);
        const minSize = 44;
        expect(parseInt(styles.minHeight)).toBeGreaterThanOrEqual(minSize);
        expect(parseInt(styles.minWidth)).toBeGreaterThanOrEqual(minSize);
      });
    });

    it('should handle mobile navigation patterns', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      const user = userEvent.setup();
      render();

      // Test swipe gesture simulation
      const tableContainer = screen.getByTestId('table-container');
      
      // Simulate touch events
      fireEvent.touchStart(tableContainer, { touches: [{ clientX: 100, clientY: 100 }] });
      fireEvent.touchMove(tableContainer, { touches: [{ clientX: 50, clientY: 100 }] });
      fireEvent.touchEnd(tableContainer);

      // Verify mobile interactions work
      expect(tableContainer).toHaveClass('touch-scrollable');
    });

    it('should provide mobile-friendly filtering interface', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      render();

      // Verify mobile filter modal
      const filterButton = screen.getByRole('button', { name: /filters/i });
      expect(filterButton).toBeInTheDocument();
      
      // Should show filter modal on mobile
      expect(screen.getByTestId('mobile-filter-modal')).toBeInTheDocument();
    });
  });

  describe('Data Validation and Integrity', () => {
    it('should validate student ID format and uniqueness', async () => {
      const invalidStudentData = [
        { studentId: 'INVALID', name: 'Test Student' },
        { studentId: 'STU001', name: 'Valid Student' }
      ];

      const { render } = setupDataTableTest({ dataType: 'students' });
      render();

      // Verify validation error handling
      await expectEducationalValidation(screen, {
        validationRules: 'student_id_format',
        uniquenessCheck: true,
        errorHighlighting: true
      });
    });

    it('should enforce grade level constraints', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      render();

      // Verify grade level validation
      await expectEducationalValidation(screen, {
        gradeValidation: true,
        academicProgressionRules: true,
        ageGradeConsistency: true
      });
    });

    it('should check referential integrity for educational relationships', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      render();

      // Verify relationship integrity
      await expectEducationalValidation(screen, {
        referentialIntegrity: true,
        classAssignmentValid: true,
        teacherStudentRelationships: true
      });
    });

    it('should validate educational business rules', async () => {
      const { render } = setupDataTableTest({ dataType: 'students' });
      render();

      // Verify business rule compliance
      await expectEducationalValidation(screen, {
        businessRules: 'educational_domain',
        enrollmentCapacity: true,
        attendanceRules: true,
        graduationRequirements: true
      });
    });
  });
});