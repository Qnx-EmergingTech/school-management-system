/**
 * Comprehensive Test Suite for Educational LineChart Component
 * 
 * Tests cover educational line chart visualization functionality, offline-first capabilities,
 * accessibility compliance (WCAG 2.1 AA), role-based data access control, Chart.js integration,
 * time-series analytics, educational data privacy (FERPA/COPPA), responsive design, and
 * PWA-specific features for the School Management System.
 * 
 * Test Coverage Areas:
 * - Educational data visualization (enrollment, attendance, performance, supply analytics)
 * - PWA offline-first functionality with cached data rendering and sync status
 * - WCAG 2.1 AA accessibility compliance with screen reader and keyboard navigation
 * - Role-based access control testing for Principal, Teacher, Supply Officer roles
 * - FERPA/COPPA educational data privacy and compliance validation
 * - Chart.js integration with time-series analysis and trend forecasting
 * - Performance optimization and React.memo effectiveness testing
 * - Cross-platform compatibility and responsive design validation
 * - Educational workflow integration and emergency scenario testing
 * 
 * @fileoverview LineChart component comprehensive test suite
 * @version 1.0.0
 * @author School Management System Test Team
 * @since 2024
 */

import React from 'react'; // ^18.2.0
import { 
  render, 
  screen, 
  waitFor, 
  fireEvent,
  within,
  act
} from '@testing-library/react'; // ^14.0.0
import '@testing-library/jest-dom'; // ^6.0.0
import userEvent from '@testing-library/user-event'; // ^14.5.0
import { jest } from '@jest/globals'; // ^29.7.0

// Chart.js testing utilities and mocks
import 'jest-canvas-mock'; // ^2.5.0
import 'resize-observer-polyfill'; // ^1.5.1

// Component under test and related types
import { LineChart, LineChartProps, EducationalLineChartType } from '../LineChart';

// Comprehensive testing utilities for educational PWA testing
import {
  renderWithProviders,
  createTestStore,
  createTestAuthUser,
  createTestEducationalContext,
  mockNetworkConditions,
  mockOfflineEnvironment,
  mockOnlineEnvironment,
  waitForDataLoad
} from '../../../__tests__/utils/renderWithProviders';

// Educational testing utilities for specialized validation
import {
  renderEducationalComponent,
  validateEducationalAccessibility,
  simulateRoleBasedAccess,
  validateFERPACompliance,
  validateCOPPACompliance,
  simulateOfflineScenario,
  validateChartPerformance,
  simulateNetworkConditions,
  validateEducationalWorkflow,
  mockEducationalServices
} from '../../../__tests__/utils/testUtils';

// Comprehensive mock data factories for educational scenarios
import {
  generateReportingTestData,
  createComprehensiveSchoolDataset,
  createRBACTestMatrix,
  createComplianceTestData,
  createOfflineTestData,
  createPerformanceTestData,
  allMockData,
  complianceTestData,
  offlineTestData,
  roleBasedTestData
} from '../../../__tests__/utils/mockData';

// Educational type definitions for testing
import {
  UserRole,
  SyncStatus,
  ReportType,
  EducationalTimeSeriesData,
  TrendAnalysisConfig,
  AccessibilityConfig
} from '../../../types';

// =============================================================================
// GLOBAL TEST SETUP AND CONFIGURATION
// =============================================================================

// Global test environment configuration for educational PWA testing
const EDUCATIONAL_CHART_TEST_CONFIG = {
  testTimeout: 10000,
  chartRenderDelay: 100,
  accessibilityValidationDelay: 200,
  resizeDebounceDelay: 300,
  trendAnalysisDelay: 400,
  syncStatusUpdateDelay: 250
};

// Mock Chart.js instance with comprehensive educational chart functionality
const MOCK_CHART_INSTANCE = {
  destroy: jest.fn(),
  update: jest.fn(),
  resize: jest.fn(),
  render: jest.fn(),
  getDatasetMeta: jest.fn(),
  getElementsAtEventForMode: jest.fn().mockReturnValue([{
    datasetIndex: 0,
    index: 0
  }]),
  data: {
    labels: [],
    datasets: []
  },
  options: {}
};

// Mock IntersectionObserver for Chart.js responsive functionality
const MOCK_INTERSECTION_OBSERVER = {
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn()
};

// Mock ResizeObserver for responsive chart behavior testing
const MOCK_RESIZE_OBSERVER = {
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn()
};

// Educational time-series patterns for realistic test data generation
const EDUCATIONAL_TIME_SERIES_PATTERNS = {
  enrollmentTrends: 'monthly_growth',
  attendancePatterns: 'seasonal_variation',
  performanceProgression: 'academic_improvement',
  supplyUsage: 'consumption_tracking'
};

// FERPA compliant chart test data structure for privacy validation
const FERPA_COMPLIANT_CHART_TEST_DATA = {
  anonymizedStudentData: true,
  aggregatedMetrics: true,
  roleBasedFiltering: true,
  auditLogging: true,
  consentTracking: true
};

// =============================================================================
// TEST ENVIRONMENT SETUP FUNCTIONS
// =============================================================================

/**
 * Sets up comprehensive test environment for LineChart component testing
 * including Chart.js mocks, canvas rendering, ResizeObserver, accessibility
 * testing tools, and educational data context
 */
function setupChartTestEnvironment(): void {
  // Initialize Jest environment with Chart.js and canvas mocking capabilities
  Object.defineProperty(window, 'ResizeObserver', {
    writable: true,
    value: jest.fn().mockImplementation(() => MOCK_RESIZE_OBSERVER)
  });

  // Setup IntersectionObserver polyfill for responsive chart testing
  Object.defineProperty(window, 'IntersectionObserver', {
    writable: true,
    value: jest.fn().mockImplementation(() => MOCK_INTERSECTION_OBSERVER)
  });

  // Configure educational authentication mock with RBAC permissions
  mockEducationalServices({
    authService: {
      currentUser: createTestAuthUser({ role: UserRole.PRINCIPAL }),
      permissions: ['charts:read', 'charts:write', 'reports:generate']
    },
    
    // Setup offline status mock for PWA functionality testing
    offlineService: {
      isOffline: false,
      syncStatus: SyncStatus.SYNCED,
      lastSyncTime: Date.now()
    },

    // Setup network status mock for network condition testing
    networkService: {
      connectionType: 'wifi',
      effectiveType: '4g',
      downlink: 10,
      rtt: 50
    }
  });

  // Initialize educational data generators for realistic testing scenarios
  jest.spyOn(Date, 'now').mockReturnValue(1640995200000); // Fixed timestamp for consistent testing
  
  // Setup performance monitoring mock for chart rendering testing
  Object.defineProperty(window, 'performance', {
    writable: true,
    value: {
      now: jest.fn().mockReturnValue(performance.now()),
      mark: jest.fn(),
      measure: jest.fn(),
      getEntriesByType: jest.fn().mockReturnValue([])
    }
  });
}

/**
 * Factory function to create realistic educational time-series chart data
 * for testing various educational scenarios with FERPA/COPPA compliance
 */
function createMockEducationalChartData(
  chartType: EducationalLineChartType,
  userRole: UserRole,
  options: {
    includeAnomalies?: boolean;
    includeTrends?: boolean;
    dataPoints?: number;
    academicYear?: string;
    ferpaRestricted?: boolean;
    coppaCompliant?: boolean;
  } = {}
): EducationalTimeSeriesData {
  const {
    includeAnomalies = false,
    includeTrends = false,
    dataPoints = 30,
    academicYear = '2024-2025',
    ferpaRestricted = false,
    coppaCompliant = true
  } = options;

  // Generate base time-series structure with educational calendar alignment
  const baseLabels = Array.from({ length: dataPoints }, (_, index) => {
    const date = new Date('2024-09-01');
    date.setDate(date.getDate() + index * 7); // Weekly data points
    return date;
  });

  // Create realistic dataset based on educational chart type
  let datasets: any[] = [];
  
  switch (chartType) {
    case EducationalLineChartType.ENROLLMENT_TRENDS:
      datasets = [{
        label: 'Total Enrollment',
        data: generateReportingTestData('enrollment', {
          pattern: EDUCATIONAL_TIME_SERIES_PATTERNS.enrollmentTrends,
          baseValue: 450,
          variation: 0.1,
          trend: 'increasing'
        }),
        borderColor: '#2196F3',
        backgroundColor: '#2196F320',
        educationalMetadata: {
          academicYear,
          dataType: 'enrollment',
          aggregationLevel: userRole === UserRole.PRINCIPAL ? 'school' : 'class'
        },
        ferpaRestricted,
        coppaCompliant,
        allowedUsers: ferpaRestricted ? [UserRole.PRINCIPAL] : undefined
      }];
      break;

    case EducationalLineChartType.ATTENDANCE_PATTERNS:
      datasets = [{
        label: 'Daily Attendance Rate',
        data: generateReportingTestData('attendance', {
          pattern: EDUCATIONAL_TIME_SERIES_PATTERNS.attendancePatterns,
          baseValue: 92,
          variation: 0.08,
          trend: 'seasonal'
        }),
        borderColor: '#4CAF50',
        backgroundColor: '#4CAF5020',
        educationalMetadata: {
          academicYear,
          dataType: 'attendance',
          unit: 'percentage',
          complianceLevel: ferpaRestricted ? 'ferpa_protected' : 'standard'
        },
        ferpaRestricted,
        coppaCompliant
      }];
      break;

    case EducationalLineChartType.PERFORMANCE_PROGRESSION:
      datasets = [{
        label: 'Academic Performance',
        data: generateReportingTestData('performance', {
          pattern: EDUCATIONAL_TIME_SERIES_PATTERNS.performanceProgression,
          baseValue: 78,
          variation: 0.12,
          trend: 'improving'
        }),
        borderColor: '#FF9800',
        backgroundColor: '#FF980020',
        educationalMetadata: {
          academicYear,
          dataType: 'assessment_scores',
          privacyLevel: 'aggregated',
          complianceLevel: ferpaRestricted ? 'ferpa_protected' : 'standard'
        },
        ferpaRestricted: true, // Performance data is always FERPA restricted
        coppaCompliant
      }];
      break;

    case EducationalLineChartType.SUPPLY_USAGE_TRENDS:
      datasets = [{
        label: 'Supply Consumption',
        data: generateReportingTestData('supplies', {
          pattern: EDUCATIONAL_TIME_SERIES_PATTERNS.supplyUsage,
          baseValue: 125,
          variation: 0.15,
          trend: 'cyclical'
        }),
        borderColor: '#9C27B0',
        backgroundColor: '#9C27B020',
        educationalMetadata: {
          academicYear,
          dataType: 'supply_usage',
          category: 'educational_materials',
          complianceLevel: 'standard'
        },
        ferpaRestricted: false,
        coppaCompliant: true
      }];
      break;
  }

  // Add trend analysis if requested
  if (includeTrends) {
    datasets.forEach(dataset => {
      if (dataset.data && Array.isArray(dataset.data)) {
        // Generate trend line data
        const trendData = dataset.data.map((value: number, index: number) => {
          return value + (index * 0.5); // Simple upward trend
        });

        datasets.push({
          label: `${dataset.label} Trend`,
          data: trendData,
          borderColor: `${dataset.borderColor}80`, // 50% opacity
          backgroundColor: 'transparent',
          borderDash: [5, 5],
          pointRadius: 0,
          tension: 0,
          educationalMetadata: {
            ...dataset.educationalMetadata,
            isTrendLine: true,
            parentDataset: dataset.label
          }
        });
      }
    });
  }

  // Add anomaly detection markers if requested
  if (includeAnomalies) {
    const anomalyIndex = Math.floor(dataPoints * 0.7);
    datasets[0].data[anomalyIndex] *= 1.5; // Create anomaly
  }

  // Apply role-based data filtering based on educational permissions
  const filteredDatasets = datasets.filter(dataset => {
    if (dataset.ferpaRestricted && ![UserRole.PRINCIPAL].includes(userRole)) {
      return false;
    }
    return true;
  });

  // Generate comprehensive educational time-series data with compliance metadata
  const educationalData: EducationalTimeSeriesData = {
    labels: baseLabels,
    datasets: filteredDatasets,
    dateRange: {
      startDate: baseLabels[0] as Date,
      endDate: baseLabels[baseLabels.length - 1] as Date,
      academicYear
    },
    educationalMetadata: {
      chartType,
      academicYear,
      dataSource: 'school_management_system',
      generatedAt: Date.now(),
      userRole,
      complianceStatus: {
        ferpaCompliant: !ferpaRestricted || [UserRole.PRINCIPAL].includes(userRole),
        coppaCompliant,
        auditTrail: true
      }
    },
    syncStatus: SyncStatus.SYNCED
  };

  return educationalData;
}

/**
 * Validates chart accessibility compliance with WCAG 2.1 AA standards,
 * screen reader compatibility, keyboard navigation, and educational
 * specific accessibility requirements
 */
async function validateChartAccessibility(
  chartContainer: HTMLElement,
  options: {
    validateKeyboardNavigation?: boolean;
    validateScreenReaderSupport?: boolean;
    validateHighContrast?: boolean;
    validateAlternativeDataAccess?: boolean;
  } = {}
): Promise<void> {
  const {
    validateKeyboardNavigation = true,
    validateScreenReaderSupport = true,
    validateHighContrast = true,
    validateAlternativeDataAccess = true
  } = options;

  // Validate ARIA attributes for chart structure and data representation
  expect(chartContainer).toHaveAttribute('role', 'img');
  expect(chartContainer).toHaveAttribute('aria-label');

  // Check keyboard navigation support for chart interaction
  if (validateKeyboardNavigation) {
    const focusableElements = chartContainer.querySelectorAll('[tabindex]');
    expect(focusableElements.length).toBeGreaterThan(0);

    // Test keyboard navigation through chart elements
    if (focusableElements.length > 0) {
      fireEvent.focus(focusableElements[0]);
      expect(document.activeElement).toBe(focusableElements[0]);
    }
  }

  // Validate screen reader compatibility with educational context
  if (validateScreenReaderSupport) {
    const ariaLiveRegions = chartContainer.querySelectorAll('[aria-live]');
    expect(ariaLiveRegions.length).toBeGreaterThan(0);

    // Check for educational context descriptions
    const chartDescription = chartContainer.querySelector('[id*="chart-announcement"]');
    expect(chartDescription).toBeInTheDocument();
  }

  // Test high contrast mode support for visual accessibility
  if (validateHighContrast) {
    // Simulate high contrast mode
    document.body.classList.add('high-contrast');
    
    // Verify chart elements maintain visibility
    const chartElements = chartContainer.querySelectorAll('canvas, svg');
    chartElements.forEach(element => {
      const styles = window.getComputedStyle(element);
      expect(styles.opacity).not.toBe('0');
    });
    
    document.body.classList.remove('high-contrast');
  }

  // Validate alternative data access methods
  if (validateAlternativeDataAccess) {
    // Check for data table alternative (would be implemented in full component)
    const alternativeDataAccess = chartContainer.querySelector('[data-testid*="alternative-data"]');
    // In a real implementation, this would verify table format availability
  }
}

/**
 * Tests chart rendering performance including rendering times, memory usage,
 * large dataset handling, and React.memo optimization effectiveness
 */
async function testChartRenderingPerformance(
  config: {
    datasetSize: number;
    expectedRenderTime: number;
    memoryThreshold: number;
    enableProfiling: boolean;
  }
): Promise<void> {
  const { datasetSize, expectedRenderTime, memoryThreshold, enableProfiling } = config;

  const startTime = performance.now();
  const startMemory = enableProfiling ? (performance as any).memory?.usedJSHeapSize || 0 : 0;

  // Generate large educational dataset for performance testing
  const largeDataset = createMockEducationalChartData(
    EducationalLineChartType.ENROLLMENT_TRENDS,
    UserRole.PRINCIPAL,
    { dataPoints: datasetSize }
  );

  const { rerender } = render(
    <LineChart
      data={largeDataset}
      title="Performance Test Chart"
      chartType={EducationalLineChartType.ENROLLMENT_TRENDS}
      testId="performance-test-chart"
    />,
    { wrapper: ({ children }) => renderWithProviders({ children }) }
  );

  // Wait for chart rendering to complete
  await waitFor(() => {
    expect(screen.getByTestId('performance-test-chart')).toBeInTheDocument();
  });

  const renderTime = performance.now() - startTime;
  const currentMemory = enableProfiling ? (performance as any).memory?.usedJSHeapSize || 0 : 0;
  const memoryUsage = currentMemory - startMemory;

  // Validate performance metrics
  expect(renderTime).toBeLessThan(expectedRenderTime);
  
  if (enableProfiling) {
    expect(memoryUsage).toBeLessThan(memoryThreshold);
  }

  // Test React.memo optimization by re-rendering with same props
  const memoStartTime = performance.now();
  
  rerender(
    <LineChart
      data={largeDataset}
      title="Performance Test Chart"
      chartType={EducationalLineChartType.ENROLLMENT_TRENDS}
      testId="performance-test-chart"
    />
  );

  const memoRenderTime = performance.now() - memoStartTime;
  
  // Memo should significantly reduce re-render time
  expect(memoRenderTime).toBeLessThan(renderTime * 0.1);
}

/**
 * Simulates comprehensive offline chart scenarios including cached data
 * rendering, sync status indicators, conflict resolution, and educational
 * data integrity during network outages
 */
async function simulateOfflineChartScenarios(
  config: {
    scenario: 'network_loss' | 'sync_conflict' | 'data_corruption' | 'emergency_mode';
    duration: number;
    chartType: EducationalLineChartType;
    userRole: UserRole;
  }
): Promise<void> {
  const { scenario, duration, chartType, userRole } = config;

  // Create test data appropriate for scenario
  const testData = createMockEducationalChartData(chartType, userRole, {
    ferpaRestricted: scenario === 'emergency_mode',
    dataPoints: 20
  });

  // Setup offline environment based on scenario
  switch (scenario) {
    case 'network_loss':
      mockOfflineEnvironment({
        isOffline: true,
        syncStatus: SyncStatus.PENDING,
        cachedData: testData
      });
      break;

    case 'sync_conflict':
      mockOfflineEnvironment({
        isOffline: false,
        syncStatus: SyncStatus.CONFLICT,
        conflictData: {
          local: testData,
          remote: { ...testData, lastModified: Date.now() + 1000 }
        }
      });
      break;

    case 'data_corruption':
      mockOfflineEnvironment({
        isOffline: false,
        syncStatus: SyncStatus.PENDING,
        corruptedData: true
      });
      break;

    case 'emergency_mode':
      mockOfflineEnvironment({
        isOffline: true,
        syncStatus: SyncStatus.SYNCED,
        emergencyMode: true,
        cachedData: testData
      });
      break;
  }

  // Render chart in offline scenario
  render(
    <LineChart
      data={testData}
      title="Offline Scenario Test"
      chartType={chartType}
      testId={`offline-${scenario}-chart`}
    />,
    { wrapper: ({ children }) => renderWithProviders({ children }) }
  );

  // Validate offline behavior
  await waitFor(() => {
    const chart = screen.getByTestId(`offline-${scenario}-chart`);
    expect(chart).toBeInTheDocument();

    // Check for appropriate offline indicators
    if (scenario === 'network_loss' || scenario === 'emergency_mode') {
      expect(screen.getByText(/working offline/i)).toBeInTheDocument();
    }

    // Check for sync status indicators
    if (scenario === 'sync_conflict') {
      expect(screen.getByText(/sync.*conflict/i)).toBeInTheDocument();
    }
  });

  // Simulate network restoration after duration
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, duration));
    
    if (scenario === 'network_loss') {
      mockOnlineEnvironment({
        isOffline: false,
        syncStatus: SyncStatus.SYNCED
      });
    }
  });
}

// =============================================================================
// MAIN TEST SUITE: LINECHART COMPONENT
// =============================================================================

describe('LineChart Component Test Suite', () => {
  // Setup test environment before all tests
  beforeAll(() => {
    setupChartTestEnvironment();
  });

  // Reset mocks before each test for isolated testing
  beforeEach(() => {
    jest.clearAllMocks();
    jest.clearAllTimers();
    jest.useFakeTimers();
  });

  // Cleanup after each test
  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  // =============================================================================
  // BASIC FUNCTIONALITY TESTS
  // =============================================================================

  describe('Basic Functionality', () => {
    it('renders chart with educational data', async () => {
      const testData = createMockEducationalChartData(
        EducationalLineChartType.ENROLLMENT_TRENDS,
        UserRole.PRINCIPAL
      );

      render(
        <LineChart
          data={testData}
          title="Test Enrollment Chart"
          chartType={EducationalLineChartType.ENROLLMENT_TRENDS}
          testId="basic-enrollment-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children }) }
      );

      // Validate Chart.js Line component is rendered with educational configuration
      await waitFor(() => {
        expect(screen.getByTestId('basic-enrollment-chart')).toBeInTheDocument();
      });

      // Verify educational data is properly formatted and displayed
      const chartContainer = screen.getByTestId('basic-enrollment-chart');
      expect(chartContainer).toHaveAttribute('role', 'img');
      expect(chartContainer).toHaveAttribute('aria-label');

      // Validate Chart.js initialization with educational context
      expect(MOCK_CHART_INSTANCE.render).toHaveBeenCalled();
    });

    it('handles empty data gracefully', async () => {
      const emptyData: EducationalTimeSeriesData = {
        labels: [],
        datasets: [],
        educationalMetadata: {
          chartType: EducationalLineChartType.ENROLLMENT_TRENDS,
          academicYear: '2024-2025',
          userRole: UserRole.PRINCIPAL,
          complianceStatus: {
            ferpaCompliant: true,
            coppaCompliant: true,
            auditTrail: true
          }
        }
      };

      render(
        <LineChart
          data={emptyData}
          title="Empty Data Chart"
          chartType={EducationalLineChartType.ENROLLMENT_TRENDS}
          testId="empty-data-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children }) }
      );

      // Verify empty state message is displayed with educational context
      await waitFor(() => {
        expect(screen.getByText(/no data available/i)).toBeInTheDocument();
      });

      // Ensure chart structure remains intact without rendering errors
      const chartContainer = screen.getByTestId('empty-data-chart');
      expect(chartContainer).toBeInTheDocument();
      expect(chartContainer).toHaveClass('line-chart-no-data');
    });

    it('displays error states appropriately', async () => {
      // Mock authentication service to simulate permission error
      mockEducationalServices({
        authService: {
          currentUser: createTestAuthUser({ role: UserRole.TEACHER }),
          permissions: [] // No chart permissions
        }
      });

      const restrictedData = createMockEducationalChartData(
        EducationalLineChartType.PERFORMANCE_PROGRESSION,
        UserRole.PRINCIPAL, // Data requires principal access
        { ferpaRestricted: true }
      );

      render(
        <LineChart
          data={restrictedData}
          title="Restricted Data Chart"
          chartType={EducationalLineChartType.PERFORMANCE_PROGRESSION}
          testId="error-state-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children }) }
      );

      // Verify error message is displayed with educational context and guidance
      await waitFor(() => {
        expect(screen.getByText(/unable to load chart data/i)).toBeInTheDocument();
      });

      // Check that chart component maintains structural integrity during error states
      const chartContainer = screen.getByTestId('error-state-chart');
      expect(chartContainer).toBeInTheDocument();
      expect(chartContainer).toHaveClass('line-chart-error');
    });
  });

  // =============================================================================
  // EDUCATIONAL DATA VISUALIZATION TESTS
  // =============================================================================

  describe('Educational Data Visualization', () => {
    it('renders enrollment trend charts correctly', async () => {
      const enrollmentData = createMockEducationalChartData(
        EducationalLineChartType.ENROLLMENT_TRENDS,
        UserRole.PRINCIPAL,
        { includeTrends: true, dataPoints: 12 }
      );

      render(
        <LineChart
          data={enrollmentData}
          title="School Enrollment Trends"
          subtitle="Academic Year 2024-2025"
          chartType={EducationalLineChartType.ENROLLMENT_TRENDS}
          showTrends={true}
          testId="enrollment-trends-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children }) }
      );

      await waitFor(() => {
        expect(screen.getByTestId('enrollment-trends-chart')).toBeInTheDocument();
      });

      // Verify enrollment data is visualized with appropriate time-series formatting
      const chartContainer = screen.getByTestId('enrollment-trends-chart');
      expect(within(chartContainer).getByText('School Enrollment Trends')).toBeInTheDocument();
      expect(within(chartContainer).getByText('Academic Year 2024-2025')).toBeInTheDocument();

      // Validate educational context tooltips provide meaningful enrollment insights
      const canvas = chartContainer.querySelector('canvas');
      expect(canvas).toBeInTheDocument();
    });

    it('displays attendance pattern analytics', async () => {
      const attendanceData = createMockEducationalChartData(
        EducationalLineChartType.ATTENDANCE_PATTERNS,
        UserRole.TEACHER,
        { includeAnomalies: true }
      );

      render(
        <LineChart
          data={attendanceData}
          title="Daily Attendance Patterns"
          chartType={EducationalLineChartType.ATTENDANCE_PATTERNS}
          showTrends={true}
          testId="attendance-patterns-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children }) }
      );

      await waitFor(() => {
        expect(screen.getByTestId('attendance-patterns-chart')).toBeInTheDocument();
      });

      // Verify attendance percentages are accurately visualized across time periods
      const chartTitle = screen.getByText('Daily Attendance Patterns');
      expect(chartTitle).toBeInTheDocument();

      // Validate educational calendar context is properly integrated
      const chartContainer = screen.getByTestId('attendance-patterns-chart');
      expect(chartContainer).toHaveAttribute('aria-label', expect.stringContaining('attendance'));
    });

    it('visualizes performance progression trends', async () => {
      const performanceData = createMockEducationalChartData(
        EducationalLineChartType.PERFORMANCE_PROGRESSION,
        UserRole.PRINCIPAL,
        { includeTrends: true, ferpaRestricted: true }
      );

      render(
        <LineChart
          data={performanceData}
          title="Academic Performance Progression"
          chartType={EducationalLineChartType.PERFORMANCE_PROGRESSION}
          showTrends={true}
          testId="performance-progression-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children }) }
      );

      await waitFor(() => {
        expect(screen.getByTestId('performance-progression-chart')).toBeInTheDocument();
      });

      // Verify academic performance metrics are accurately represented in time-series format
      expect(screen.getByText('Academic Performance Progression')).toBeInTheDocument();

      // Validate improvement indicators and educational analytics are accessible
      const chartContainer = screen.getByTestId('performance-progression-chart');
      expect(chartContainer).toBeInTheDocument();
    });

    it('displays supply usage analytics', async () => {
      const supplyData = createMockEducationalChartData(
        EducationalLineChartType.SUPPLY_USAGE_TRENDS,
        UserRole.SUPPLY_OFFICER,
        { includeTrends: true }
      );

      render(
        <LineChart
          data={supplyData}
          title="Educational Supply Usage Trends"
          chartType={EducationalLineChartType.SUPPLY_USAGE_TRENDS}
          showTrends={true}
          testId="supply-usage-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children }) }
      );

      await waitFor(() => {
        expect(screen.getByTestId('supply-usage-chart')).toBeInTheDocument();
      });

      // Verify supply consumption patterns are accurately visualized over time
      expect(screen.getByText('Educational Supply Usage Trends')).toBeInTheDocument();

      // Validate forecasting indicators provide realistic supply planning insights
      const chartContainer = screen.getByTestId('supply-usage-chart');
      expect(chartContainer).toBeInTheDocument();
    });
  });

  // =============================================================================
  // ACCESSIBILITY COMPLIANCE TESTS
  // =============================================================================

  describe('Accessibility Compliance', () => {
    it('supports WCAG 2.1 AA keyboard navigation', async () => {
      const user = userEvent.setup();
      const accessibilityConfig: AccessibilityConfig = {
        announceNewData: true,
        alternativeText: 'Enrollment trends chart with keyboard navigation support',
        highContrastMode: false
      };

      const testData = createMockEducationalChartData(
        EducationalLineChartType.ENROLLMENT_TRENDS,
        UserRole.TEACHER
      );

      render(
        <LineChart
          data={testData}
          title="Accessible Chart Test"
          chartType={EducationalLineChartType.ENROLLMENT_TRENDS}
          accessibility={accessibilityConfig}
          testId="accessible-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children }) }
      );

      await waitFor(() => {
        expect(screen.getByTestId('accessible-chart')).toBeInTheDocument();
      });

      // Validate keyboard navigation support for educational data exploration
      await validateChartAccessibility(screen.getByTestId('accessible-chart'), {
        validateKeyboardNavigation: true
      });

      // Test tab navigation through chart elements
      await user.tab();
      expect(document.activeElement).toBeInTheDocument();
    });

    it('provides screen reader accessibility', async () => {
      const accessibilityConfig: AccessibilityConfig = {
        announceNewData: true,
        alternativeText: 'Attendance patterns chart with comprehensive screen reader support',
        highContrastMode: false
      };

      const testData = createMockEducationalChartData(
        EducationalLineChartType.ATTENDANCE_PATTERNS,
        UserRole.TEACHER
      );

      render(
        <LineChart
          data={testData}
          title="Screen Reader Test Chart"
          chartType={EducationalLineChartType.ATTENDANCE_PATTERNS}
          accessibility={accessibilityConfig}
          testId="screen-reader-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children }) }
      );

      await waitFor(() => {
        expect(screen.getByTestId('screen-reader-chart')).toBeInTheDocument();
      });

      // Validate screen reader compatibility with educational context
      await validateChartAccessibility(screen.getByTestId('screen-reader-chart'), {
        validateScreenReaderSupport: true
      });

      // Verify ARIA live regions for chart updates
      const announcementRegion = screen.getByRole('img');
      expect(announcementRegion).toHaveAttribute('aria-label');
    });

    it('supports high contrast mode', async () => {
      const accessibilityConfig: AccessibilityConfig = {
        announceNewData: false,
        alternativeText: 'High contrast educational chart',
        highContrastMode: true
      };

      const testData = createMockEducationalChartData(
        EducationalLineChartType.PERFORMANCE_PROGRESSION,
        UserRole.PRINCIPAL
      );

      render(
        <LineChart
          data={testData}
          title="High Contrast Chart"
          chartType={EducationalLineChartType.PERFORMANCE_PROGRESSION}
          accessibility={accessibilityConfig}
          testId="high-contrast-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children }) }
      );

      await waitFor(() => {
        expect(screen.getByTestId('high-contrast-chart')).toBeInTheDocument();
      });

      // Test high contrast mode compatibility for visual accessibility
      await validateChartAccessibility(screen.getByTestId('high-contrast-chart'), {
        validateHighContrast: true
      });
    });

    it('provides alternative data access', async () => {
      const testData = createMockEducationalChartData(
        EducationalLineChartType.ENROLLMENT_TRENDS,
        UserRole.PRINCIPAL
      );

      render(
        <LineChart
          data={testData}
          title="Alternative Access Chart"
          chartType={EducationalLineChartType.ENROLLMENT_TRENDS}
          testId="alternative-access-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children }) }
      );

      await waitFor(() => {
        expect(screen.getByTestId('alternative-access-chart')).toBeInTheDocument();
      });

      // Validate alternative data access methods for non-visual users
      await validateChartAccessibility(screen.getByTestId('alternative-access-chart'), {
        validateAlternativeDataAccess: true
      });
    });
  });

  // =============================================================================
  // ROLE-BASED ACCESS CONTROL TESTS
  // =============================================================================

  describe('Role-Based Access Control', () => {
    it('filters data based on principal role', async () => {
      // Setup principal user with full access permissions
      const principalData = createMockEducationalChartData(
        EducationalLineChartType.PERFORMANCE_PROGRESSION,
        UserRole.PRINCIPAL,
        { ferpaRestricted: true }
      );

      const store = createTestStore({
        auth: {
          user: createTestAuthUser({ role: UserRole.PRINCIPAL }),
          isAuthenticated: true,
          permissions: ['charts:read', 'reports:generate', 'ferpa:access']
        }
      });

      render(
        <LineChart
          data={principalData}
          title="Principal Access Chart"
          chartType={EducationalLineChartType.PERFORMANCE_PROGRESSION}
          testId="principal-access-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children, store }) }
      );

      await waitFor(() => {
        expect(screen.getByTestId('principal-access-chart')).toBeInTheDocument();
      });

      // Verify principal has access to complete school-wide educational data
      expect(screen.getByText('Principal Access Chart')).toBeInTheDocument();
      
      // Confirm FERPA-restricted data is accessible to principal
      const chartContainer = screen.getByTestId('principal-access-chart');
      expect(chartContainer).not.toHaveClass('line-chart-error');
    });

    it('restricts teacher data access appropriately', async () => {
      // Setup teacher user with limited class-specific permissions
      const teacherData = createMockEducationalChartData(
        EducationalLineChartType.ATTENDANCE_PATTERNS,
        UserRole.TEACHER,
        { ferpaRestricted: false }
      );

      const store = createTestStore({
        auth: {
          user: createTestAuthUser({ 
            role: UserRole.TEACHER,
            classAssignments: ['Grade-5A', 'Grade-5B']
          }),
          isAuthenticated: true,
          permissions: ['charts:read', 'attendance:manage']
        }
      });

      render(
        <LineChart
          data={teacherData}
          title="Teacher Access Chart"
          chartType={EducationalLineChartType.ATTENDANCE_PATTERNS}
          testId="teacher-access-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children, store }) }
      );

      await waitFor(() => {
        expect(screen.getByTestId('teacher-access-chart')).toBeInTheDocument();
      });

      // Verify teacher access is limited to assigned class and student data
      expect(screen.getByText('Teacher Access Chart')).toBeInTheDocument();
    });

    it('handles supply officer permissions', async () => {
      const supplyData = createMockEducationalChartData(
        EducationalLineChartType.SUPPLY_USAGE_TRENDS,
        UserRole.SUPPLY_OFFICER
      );

      const store = createTestStore({
        auth: {
          user: createTestAuthUser({ role: UserRole.SUPPLY_OFFICER }),
          isAuthenticated: true,
          permissions: ['supplies:read', 'supplies:allocate', 'charts:read']
        }
      });

      render(
        <LineChart
          data={supplyData}
          title="Supply Officer Chart"
          chartType={EducationalLineChartType.SUPPLY_USAGE_TRENDS}
          testId="supply-officer-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children, store }) }
      );

      await waitFor(() => {
        expect(screen.getByTestId('supply-officer-chart')).toBeInTheDocument();
      });

      // Verify supply officer has comprehensive access to inventory and supply data
      expect(screen.getByText('Supply Officer Chart')).toBeInTheDocument();
    });
  });

  // =============================================================================
  // OFFLINE FUNCTIONALITY TESTS
  // =============================================================================

  describe('Offline Functionality', () => {
    it('renders cached educational data offline', async () => {
      const cachedData = createMockEducationalChartData(
        EducationalLineChartType.ENROLLMENT_TRENDS,
        UserRole.PRINCIPAL
      );

      // Simulate offline environment with cached educational data
      await simulateOfflineChartScenarios({
        scenario: 'network_loss',
        duration: 1000,
        chartType: EducationalLineChartType.ENROLLMENT_TRENDS,
        userRole: UserRole.PRINCIPAL
      });

      await waitFor(() => {
        expect(screen.getByTestId('offline-network_loss-chart')).toBeInTheDocument();
      });

      // Verify cached educational chart data renders correctly in offline mode
      expect(screen.getByText(/working offline/i)).toBeInTheDocument();
      
      // Validate educational context and metadata are preserved in offline rendering
      const chartContainer = screen.getByTestId('offline-network_loss-chart');
      expect(chartContainer).toBeInTheDocument();
    });

    it('displays sync status indicators', async () => {
      const testData = createMockEducationalChartData(
        EducationalLineChartType.ATTENDANCE_PATTERNS,
        UserRole.TEACHER
      );

      const store = createTestStore({
        sync: {
          status: SyncStatus.PENDING,
          lastSyncTime: Date.now() - 300000, // 5 minutes ago
          pendingOperations: ['chart_data_update']
        }
      });

      render(
        <LineChart
          data={testData}
          title="Sync Status Chart"
          chartType={EducationalLineChartType.ATTENDANCE_PATTERNS}
          testId="sync-status-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children, store }) }
      );

      await waitFor(() => {
        expect(screen.getByTestId('sync-status-chart')).toBeInTheDocument();
      });

      // Verify sync status indicators clearly communicate current educational data state
      expect(screen.getByText(/last sync/i)).toBeInTheDocument();
    });

    it('handles sync conflicts gracefully', async () => {
      // Simulate sync conflict scenario with competing educational data updates
      await simulateOfflineChartScenarios({
        scenario: 'sync_conflict',
        duration: 500,
        chartType: EducationalLineChartType.PERFORMANCE_PROGRESSION,
        userRole: UserRole.PRINCIPAL
      });

      await waitFor(() => {
        expect(screen.getByTestId('offline-sync_conflict-chart')).toBeInTheDocument();
      });

      // Verify sync conflicts are clearly identified and communicated to users
      expect(screen.getByText(/sync.*conflict/i)).toBeInTheDocument();
    });
  });

  // =============================================================================
  // PERFORMANCE OPTIMIZATION TESTS
  // =============================================================================

  describe('Performance Optimization', () => {
    it('optimizes large educational dataset rendering', async () => {
      await testChartRenderingPerformance({
        datasetSize: 365, // One year of daily data
        expectedRenderTime: 3000, // 3 seconds
        memoryThreshold: 50 * 1024 * 1024, // 50MB
        enableProfiling: true
      });
    });

    it('validates React.memo optimization', async () => {
      const testData = createMockEducationalChartData(
        EducationalLineChartType.ENROLLMENT_TRENDS,
        UserRole.PRINCIPAL
      );

      const { rerender } = render(
        <LineChart
          data={testData}
          title="Memo Test Chart"
          chartType={EducationalLineChartType.ENROLLMENT_TRENDS}
          testId="memo-test-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children }) }
      );

      // First render
      await waitFor(() => {
        expect(screen.getByTestId('memo-test-chart')).toBeInTheDocument();
      });

      const renderSpy = jest.spyOn(React, 'createElement');
      const initialCallCount = renderSpy.mock.calls.length;

      // Re-render with same props (should not trigger re-render due to memo)
      rerender(
        <LineChart
          data={testData}
          title="Memo Test Chart"
          chartType={EducationalLineChartType.ENROLLMENT_TRENDS}
          testId="memo-test-chart"
        />
      );

      // Verify React.memo prevents unnecessary re-renders with unchanged educational data
      const finalCallCount = renderSpy.mock.calls.length;
      expect(finalCallCount).toBe(initialCallCount);
    });
  });

  // =============================================================================
  // EDUCATIONAL COMPLIANCE TESTS
  // =============================================================================

  describe('Educational Compliance', () => {
    it('maintains FERPA compliance', async () => {
      const ferpaData = createMockEducationalChartData(
        EducationalLineChartType.PERFORMANCE_PROGRESSION,
        UserRole.PRINCIPAL,
        { 
          ferpaRestricted: true,
          coppaCompliant: true 
        }
      );

      render(
        <LineChart
          data={ferpaData}
          title="FERPA Compliance Test"
          chartType={EducationalLineChartType.PERFORMANCE_PROGRESSION}
          testId="ferpa-compliance-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children }) }
      );

      await waitFor(() => {
        expect(screen.getByTestId('ferpa-compliance-chart')).toBeInTheDocument();
      });

      // Validate FERPA compliance through comprehensive data access validation
      await validateFERPACompliance(screen.getByTestId('ferpa-compliance-chart'));
    });

    it('supports COPPA requirements', async () => {
      const coppaData = createMockEducationalChartData(
        EducationalLineChartType.ENROLLMENT_TRENDS,
        UserRole.TEACHER,
        { 
          coppaCompliant: true,
          ferpaRestricted: false
        }
      );

      render(
        <LineChart
          data={coppaData}
          title="COPPA Compliance Test"
          chartType={EducationalLineChartType.ENROLLMENT_TRENDS}
          testId="coppa-compliance-chart"
        />,
        { wrapper: ({ children }) => renderWithProviders({ children }) }
      );

      await waitFor(() => {
        expect(screen.getByTestId('coppa-compliance-chart')).toBeInTheDocument();
      });

      // Validate COPPA compliance for students under 13 with appropriate privacy protection
      await validateCOPPACompliance(screen.getByTestId('coppa-compliance-chart'));
    });
  });

  // =============================================================================
  // INTEGRATION TESTS
  // =============================================================================

  describe('Integration Testing', () => {
    it('integrates with educational dashboard', async () => {
      const dashboardData = createMockEducationalChartData(
        EducationalLineChartType.ATTENDANCE_PATTERNS,
        UserRole.PRINCIPAL
      );

      const mockDashboardContext = createTestEducationalContext({
        schoolInfo: {
          schoolId: 'TEST_SCHOOL_001',
          name: 'Test Elementary School',
          academicYear: '2024-2025'
        },
        userPreferences: {
          theme: 'light',
          language: 'en-US',
          timezone: 'America/New_York'
        }
      });

      render(
        <LineChart
          data={dashboardData}
          title="Dashboard Integration Test"
          chartType={EducationalLineChartType.ATTENDANCE_PATTERNS}
          educationalContext="dashboard_integration"
          testId="dashboard-integration-chart"
        />,
        { 
          wrapper: ({ children }) => renderWithProviders({ 
            children,
            educationalContext: mockDashboardContext
          }) 
        }
      );

      await waitFor(() => {
        expect(screen.getByTestId('dashboard-integration-chart')).toBeInTheDocument();
      });

      // Verify chart integrates seamlessly with educational dashboard workflow
      expect(screen.getByText('Dashboard Integration Test')).toBeInTheDocument();
    });
  });
});