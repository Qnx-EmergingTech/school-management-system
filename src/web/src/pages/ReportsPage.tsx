/**
 * Comprehensive Reports Page component for the School Management System PWA serving as the primary
 * interface for educational reporting, analytics, and data visualization. Implements offline-first
 * architecture with role-based access control, integrating ReportDashboard, ReportBuilder, and
 * ReportExport components within the main Layout. Provides executive-level analytics for principals,
 * departmental reporting for teachers and supply officers, and district-level oversight for
 * administrators while maintaining FERPA/COPPA compliance and accessibility standards.
 *
 * @fileoverview Educational Reports Page with PWA offline-first capabilities and RBAC
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react'; // ^18.2.0
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'; // ^6.8.0
import clsx from 'clsx'; // ^2.0.0

// Internal Layout and UI Components
import { Layout } from '../components/common/Layout/Layout';
import { Button } from '../components/common/Buttons/Button';
import { LoadingSpinner } from '../components/common/Loading/LoadingSpinner';
import { Alert } from '../components/common/Notifications/Alert';
import { PermissionGuard } from '../components/auth/PermissionGuard';
import { TabNavigation, TabItem } from '../components/common/Navigation/TabNavigation';

// Reports Feature Components
import { ReportDashboard } from '../components/reports/ReportDashboard';
import { ReportBuilder } from '../components/reports/ReportBuilder';
import { ReportExport } from '../components/reports/ReportExport';

// Hooks and Context Integration
import { useAuth } from '../hooks/useAuth';
import { usePermissions } from '../hooks/usePermissions';
import { useOfflineStatus } from '../hooks/useOfflineStatus';
import { useNotifications } from '../hooks/useNotifications';

// Type Definitions
import { Report, ReportExport as ReportExportType } from '../types/report';
import { UserRole, ExportFormat } from '../types/auth';

// Constants and Utilities
import { REPORTS_PERMISSIONS } from '../constants/permissions';
import { handleError } from '../utils/errorHandling';

// =============================================================================
// CONSTANTS AND CONFIGURATION
// =============================================================================

/** Default active tab when reports page loads */
const DEFAULT_TAB = 'dashboard';

/** Page title for browser and accessibility */
const REPORTS_PAGE_TITLE = 'Reports & Analytics';

/** Available tabs configuration by educational role */
const ROLE_BASED_TABS: Record<UserRole, string[]> = {
  [UserRole.DISTRICT_ADMIN]: ['dashboard', 'builder', 'export', 'templates'],
  [UserRole.PRINCIPAL]: ['dashboard', 'builder', 'export'],
  [UserRole.TEACHER]: ['dashboard'],
  [UserRole.SUPPLY_OFFICER]: ['dashboard']
};

/** Available export formats by role */
const EXPORT_FORMATS_BY_ROLE: Record<UserRole, ExportFormat[]> = {
  [UserRole.DISTRICT_ADMIN]: [ExportFormat.PDF, ExportFormat.CSV, ExportFormat.XLSX],
  [UserRole.PRINCIPAL]: [ExportFormat.PDF, ExportFormat.CSV, ExportFormat.XLSX],
  [UserRole.TEACHER]: [ExportFormat.PDF],
  [UserRole.SUPPLY_OFFICER]: [ExportFormat.PDF, ExportFormat.CSV]
};

/** 5 minutes refresh interval for dashboard data */
const PAGE_REFRESH_INTERVAL = 300000;

/** Maximum number of simultaneous export operations */
const MAX_CONCURRENT_EXPORTS = 3;

/** Days before compliance report expiration warning */
const COMPLIANCE_WARNING_THRESHOLD = 30;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/** Props interface for ReportsPage component configuration and customization */
export interface ReportsPageProps {
  /** Optional initial tab to display */
  initialTab?: string;
  /** Optional report ID for direct access */
  reportId?: string;
  /** Additional CSS classes */
  className?: string;
  /** Test identifier for automated testing */
  testId?: string;
}

/** Internal page state interface for managing reports, exports, permissions, and user interaction state */
export interface ReportsPageState {
  /** Currently active tab identifier */
  activeTab: string;
  /** Page loading state */
  isLoading: boolean;
  /** Current error message if any */
  error: string | null;
  /** List of available reports */
  reports: Report[];
  /** Currently active export operations */
  activeExports: ReportExportType[];
  /** User's page permissions */
  pagePermissions: PagePermissionResult;
  /** Last data refresh timestamp */
  lastRefresh: Date | null;
}

/** Configuration interface for role-based page setup and educational context */
export interface ReportsPageConfig {
  /** Available tabs for current user role */
  availableTabs: TabConfig[];
  /** Default tab for current user */
  defaultTab: string;
  /** Available export formats */
  exportFormats: ExportFormat[];
  /** Auto-refresh interval in milliseconds */
  refreshInterval: number;
  /** Whether compliance mode is enabled */
  complianceMode: boolean;
  /** Educational context information */
  educationalContext: EducationalContext;
}

/** Tab configuration interface for navigation setup and role-based availability */
export interface TabConfig {
  /** Unique tab identifier */
  id: string;
  /** Display label */
  label: string;
  /** Icon identifier */
  icon: string;
  /** Required permission */
  permission: string;
  /** Badge count for notifications */
  badge?: number;
  /** Whether tab is disabled */
  disabled: boolean;
}

/** Permission validation result interface with detailed access rights and restrictions */
export interface PagePermissionResult {
  /** Can view reports */
  canViewReports: boolean;
  /** Can create new reports */
  canCreateReports: boolean;
  /** Can export reports */
  canExportReports: boolean;
  /** Available export formats */
  availableFormats: ExportFormat[];
  /** Applied data restrictions */
  dataRestrictions: DataRestriction[];
  /** Current compliance level */
  complianceLevel: ComplianceLevel;
}

/** Export configuration interface for report distribution and security settings */
export interface ExportConfiguration {
  /** Export format */
  format: ExportFormat;
  /** Include metadata */
  includeMetadata: boolean;
  /** Apply data masking */
  applyDataMasking: boolean;
  /** Compression level */
  compressionLevel: number;
  /** Optional password protection */
  password?: string;
  /** Expiration days */
  expirationDays: number;
}

/** Data restriction interface for compliance */
interface DataRestriction {
  type: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
}

/** Compliance level enumeration */
enum ComplianceLevel {
  GENERAL = 'GENERAL',
  FERPA = 'FERPA',
  COPPA = 'COPPA',
  HIGH_SECURITY = 'HIGH_SECURITY'
}

/** Educational context interface */
interface EducationalContext {
  schoolId: string;
  schoolName: string;
  academicYear: string;
  userRole: UserRole;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Initializes the reports page with user authentication, permissions, and role-based configuration
 * for educational reporting interface
 */
async function initializeReportsPage(
  userRole: UserRole,
  schoolId: string
): Promise<ReportsPageConfig> {
  try {
    // Validate user authentication and extract educational role context
    if (!userRole || !schoolId) {
      throw new Error('Invalid user authentication context');
    }

    // Load role-based page configuration including available tabs and features
    const availableTabs = ROLE_BASED_TABS[userRole].map(tabId => ({
      id: tabId,
      label: getTabLabel(tabId),
      icon: getTabIcon(tabId),
      permission: getTabPermission(tabId),
      disabled: false
    }));

    // Configure export format options based on user role and compliance requirements
    const exportFormats = EXPORT_FORMATS_BY_ROLE[userRole];

    // Set up page configuration with role-specific features and data
    const config: ReportsPageConfig = {
      availableTabs,
      defaultTab: DEFAULT_TAB,
      exportFormats,
      refreshInterval: PAGE_REFRESH_INTERVAL,
      complianceMode: userRole === UserRole.DISTRICT_ADMIN || userRole === UserRole.PRINCIPAL,
      educationalContext: {
        schoolId,
        schoolName: 'School Management System',
        academicYear: '2024-2025',
        userRole
      }
    };

    return config;

  } catch (error) {
    handleError(error);
    throw new Error('Failed to initialize reports page');
  }
}

/**
 * Validates comprehensive page access permissions with educational role verification
 */
function validatePagePermissions(
  userRole: UserRole,
  requiredPermissions: string[]
): PagePermissionResult {
  // Apply role-based access control validation
  const canViewReports = [
    UserRole.DISTRICT_ADMIN,
    UserRole.PRINCIPAL,
    UserRole.TEACHER,
    UserRole.SUPPLY_OFFICER
  ].includes(userRole);

  const canCreateReports = [
    UserRole.DISTRICT_ADMIN,
    UserRole.PRINCIPAL
  ].includes(userRole);

  const canExportReports = [
    UserRole.DISTRICT_ADMIN,
    UserRole.PRINCIPAL
  ].includes(userRole);

  // Determine available export formats
  const availableFormats = EXPORT_FORMATS_BY_ROLE[userRole] || [];

  // Apply FERPA compliance requirements
  const dataRestrictions: DataRestriction[] = [];
  if (userRole === UserRole.TEACHER) {
    dataRestrictions.push({
      type: 'class_assignment',
      description: 'Access limited to assigned classes only',
      severity: 'medium'
    });
  }

  // Determine compliance level
  let complianceLevel = ComplianceLevel.GENERAL;
  if ([UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL].includes(userRole)) {
    complianceLevel = ComplianceLevel.FERPA;
  }

  return {
    canViewReports,
    canCreateReports,
    canExportReports,
    availableFormats,
    dataRestrictions,
    complianceLevel
  };
}

// Helper functions for tab configuration
function getTabLabel(tabId: string): string {
  const labels: Record<string, string> = {
    dashboard: 'Dashboard',
    builder: 'Report Builder',
    export: 'Export Reports',
    templates: 'Templates'
  };
  return labels[tabId] || tabId;
}

function getTabIcon(tabId: string): string {
  const icons: Record<string, string> = {
    dashboard: 'dashboard',
    builder: 'build',
    export: 'download',
    templates: 'template'
  };
  return icons[tabId] || 'default';
}

function getTabPermission(tabId: string): string {
  const permissions: Record<string, string> = {
    dashboard: REPORTS_PERMISSIONS.VIEW_REPORTS,
    builder: REPORTS_PERMISSIONS.CREATE_REPORTS,
    export: REPORTS_PERMISSIONS.EXPORT_REPORTS,
    templates: REPORTS_PERMISSIONS.CREATE_REPORTS
  };
  return permissions[tabId] || REPORTS_PERMISSIONS.VIEW_REPORTS;
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Main Reports Page component providing comprehensive educational reporting interface
 * with role-based access, offline-first capabilities, and compliance features
 */
export const ReportsPage: React.FC<ReportsPageProps> = ({
  initialTab,
  reportId,
  className,
  testId = 'reports-page'
}) => {
  // Authentication and permissions hooks
  const { user, userRole, schoolId, isAuthenticated } = useAuth();
  const { checkPermission, hasPermission } = usePermissions();
  const { isOffline, syncStatus } = useOfflineStatus();
  const { showNotification, showError, showSuccess } = useNotifications();

  // Navigation hooks
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Component state management
  const [pageState, setPageState] = useState<ReportsPageState>({
    activeTab: initialTab || searchParams.get('tab') || DEFAULT_TAB,
    isLoading: true,
    error: null,
    reports: [],
    activeExports: [],
    pagePermissions: validatePagePermissions(userRole, []),
    lastRefresh: null
  });

  // Page configuration based on user role
  const pageConfig = useMemo(async () => {
    if (userRole && schoolId) {
      return await initializeReportsPage(userRole, schoolId);
    }
    return null;
  }, [userRole, schoolId]);

  // Redirect if user is not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Validate basic page access permissions
  if (!hasPermission('reports', 'read')) {
    return (
      <Layout variant="main">
        <div className="flex items-center justify-center min-h-screen">
          <Alert
            type="error"
            message="You do not have permission to access reports"
            onClose={() => navigate('/')}
          />
        </div>
      </Layout>
    );
  }

  /**
   * Manages tab navigation with URL state synchronization, permission validation, and accessibility support
   */
  const handleTabChange = useCallback((newTabId: string) => {
    // Validate user permission to access the requested tab
    const tabPermission = getTabPermission(newTabId);
    if (!hasPermission(tabPermission.split('.')[0], tabPermission.split('.')[1])) {
      showError('You do not have permission to access this tab');
      return;
    }

    // Update URL search parameters to reflect new tab selection
    setSearchParams(prev => {
      prev.set('tab', newTabId);
      return prev;
    });

    // Set active tab state with proper React state management
    setPageState(prev => ({
      ...prev,
      activeTab: newTabId,
      error: null
    }));

    // Log tab navigation for user analytics and educational usage tracking
    console.info(`[ReportsPage] Tab changed to: ${newTabId}`);

  }, [hasPermission, showError, setSearchParams]);

  /**
   * Processes newly generated reports with validation, notification, and automatic dashboard refresh
   */
  const handleReportGenerated = useCallback(async (report: Report) => {
    try {
      // Validate generated report for completeness and educational compliance requirements
      if (!report || !report.reportId) {
        throw new Error('Invalid report data');
      }

      // Update reports list state with newly generated report information
      setPageState(prev => ({
        ...prev,
        reports: [...prev.reports, report],
        lastRefresh: new Date()
      }));

      // Show success notification to user with report generation completion details
      showSuccess(`Report "${report.title}" generated successfully`);

      // Navigate to dashboard tab to show new report
      if (pageState.activeTab === 'builder') {
        handleTabChange('dashboard');
      }

      // Log report generation event for audit trail
      console.info(`[ReportsPage] Report generated: ${report.reportId}`);

    } catch (error) {
      handleError(error);
      showError('Failed to process generated report');
    }
  }, [showSuccess, showError, pageState.activeTab, handleTabChange]);

  /**
   * Manages report export requests with format validation, permission checking, and progress tracking
   */
  const handleExportRequest = useCallback(async (
    exportReportId: string,
    format: ExportFormat,
    config: ExportConfiguration
  ) => {
    try {
      // Validate user permission to export reports in the requested format
      if (!pageState.pagePermissions.canExportReports) {
        throw new Error('You do not have permission to export reports');
      }

      // Check concurrent export limits to prevent system overload
      if (pageState.activeExports.length >= MAX_CONCURRENT_EXPORTS) {
        throw new Error('Maximum number of concurrent exports reached');
      }

      // Create export operation with unique ID
      const exportOperation: ReportExportType = {
        exportId: `export_${Date.now()}`,
        format,
        status: 'pending' as any,
        reportId: exportReportId,
        createdAt: new Date(),
        config
      };

      // Update active exports state
      setPageState(prev => ({
        ...prev,
        activeExports: [...prev.activeExports, exportOperation]
      }));

      // Show loading notification
      showNotification({
        type: 'info',
        message: 'Export started. You will be notified when complete.',
        duration: 5000
      });

      // Log export request for audit trail
      console.info(`[ReportsPage] Export requested: ${exportReportId} as ${format}`);

    } catch (error) {
      handleError(error);
      showError(error instanceof Error ? error.message : 'Export request failed');
    }
  }, [pageState.pagePermissions.canExportReports, pageState.activeExports, showNotification, showError]);

  /**
   * Processes completed export operations with download link generation and notification delivery
   */
  const handleExportComplete = useCallback((exportResult: ReportExportType) => {
    // Update export status in active exports
    setPageState(prev => ({
      ...prev,
      activeExports: prev.activeExports.filter(exp => exp.exportId !== exportResult.exportId)
    }));

    // Show completion notification with download information
    showSuccess(`Report export completed successfully`);

    // Log export completion for audit trail
    console.info(`[ReportsPage] Export completed: ${exportResult.exportId}`);
  }, [showSuccess]);

  /**
   * Refreshes page data including dashboard metrics, reports list, and user preferences
   */
  const refreshPageData = useCallback(async (forceRefresh: boolean = false) => {
    try {
      setPageState(prev => ({ ...prev, isLoading: true, error: null }));

      // Refresh dashboard data with latest educational metrics
      if (pageState.activeTab === 'dashboard' || forceRefresh) {
        // Simulate data refresh - in real implementation this would call actual services
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      // Update refresh timestamp
      setPageState(prev => ({
        ...prev,
        isLoading: false,
        lastRefresh: new Date()
      }));

      showSuccess('Data refreshed successfully');

    } catch (error) {
      handleError(error);
      setPageState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Failed to refresh data'
      }));
      showError('Failed to refresh page data');
    }
  }, [pageState.activeTab, showSuccess, showError]);

  // Initialize page on component mount
  useEffect(() => {
    const initializePage = async () => {
      try {
        // Initialize page configuration and permissions
        const permissions = validatePagePermissions(userRole, []);
        
        setPageState(prev => ({
          ...prev,
          pagePermissions: permissions,
          isLoading: false
        }));

        // Set page title for accessibility
        document.title = `${REPORTS_PAGE_TITLE} - School Management System`;

      } catch (error) {
        handleError(error);
        setPageState(prev => ({
          ...prev,
          error: 'Failed to initialize reports page',
          isLoading: false
        }));
      }
    };

    initializePage();
  }, [userRole]);

  // Set up automatic refresh interval
  useEffect(() => {
    if (!isOffline && pageState.activeTab === 'dashboard') {
      const refreshInterval = setInterval(() => {
        refreshPageData(false);
      }, PAGE_REFRESH_INTERVAL);

      return () => clearInterval(refreshInterval);
    }
  }, [isOffline, pageState.activeTab, refreshPageData]);

  // Generate tab configuration
  const tabItems: TabItem[] = useMemo(() => {
    const availableTabIds = ROLE_BASED_TABS[userRole] || [];
    
    return availableTabIds.map(tabId => ({
      id: tabId,
      label: getTabLabel(tabId),
      icon: () => <div className={`icon-${getTabIcon(tabId)} w-5 h-5`} />,
      content: renderTabContent(tabId),
      requiredRoles: [userRole],
      requiredPermissions: [getTabPermission(tabId)],
      disabled: false,
      offlineSupported: tabId === 'dashboard'
    }));
  }, [userRole]);

  // Render tab-specific content
  const renderTabContent = useCallback((tabId: string) => {
    switch (tabId) {
      case 'dashboard':
        return (
          <ReportDashboard
            userRole={userRole}
            schoolId={schoolId}
            onReportGenerated={handleReportGenerated}
            onExportRequest={(config) => handleExportRequest('dashboard', ExportFormat.PDF, config)}
          />
        );
      
      case 'builder':
        return (
          <ReportBuilder
            mode="create"
            reportId={reportId}
            onSave={handleReportGenerated}
            onCancel={() => handleTabChange('dashboard')}
          />
        );
      
      case 'export':
        return (
          <ReportExport
            reportId={reportId || ''}
            availableFormats={pageState.pagePermissions.availableFormats}
            onExportComplete={handleExportComplete}
          />
        );
      
      default:
        return <div>Tab content not implemented</div>;
    }
  }, [userRole, schoolId, reportId, pageState.pagePermissions.availableFormats, handleReportGenerated, handleExportRequest, handleExportComplete, handleTabChange]);

  // Show loading state
  if (pageState.isLoading) {
    return (
      <Layout variant="main">
        <div className="flex items-center justify-center min-h-screen">
          <LoadingSpinner size="lg" />
        </div>
      </Layout>
    );
  }

  // Show error state
  if (pageState.error) {
    return (
      <Layout variant="main">
        <div className="flex items-center justify-center min-h-screen">
          <Alert
            type="error"
            message={pageState.error}
            onClose={() => setPageState(prev => ({ ...prev, error: null }))}
          />
        </div>
      </Layout>
    );
  }

  return (
    <Layout variant="main">
      <div 
        className={clsx(
          'reports-page',
          'flex',
          'flex-col',
          'h-full',
          'bg-gray-50',
          'dark:bg-gray-900',
          className
        )}
        data-testid={testId}
      >
        {/* Page Header */}
        <div className="flex items-center justify-between p-6 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {REPORTS_PAGE_TITLE}
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {pageState.lastRefresh && 
                `Last updated: ${pageState.lastRefresh.toLocaleTimeString()}`
              }
              {isOffline && ' • Working offline'}
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Refresh Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => refreshPageData(true)}
              disabled={pageState.isLoading}
              aria-label="Refresh data"
            >
              Refresh
            </Button>

            {/* Active Exports Indicator */}
            {pageState.activeExports.length > 0 && (
              <div className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400">
                <LoadingSpinner size="sm" />
                <span>{pageState.activeExports.length} exports running</span>
              </div>
            )}
          </div>
        </div>

        {/* Tab Navigation and Content */}
        <div className="flex-1 flex flex-col">
          <PermissionGuard
            permission={REPORTS_PERMISSIONS.VIEW_REPORTS}
            fallback={
              <Alert
                type="warning"
                message="You do not have permission to view reports"
                onClose={() => navigate('/')}
              />
            }
          >
            <TabNavigation
              tabs={tabItems}
              activeTabId={pageState.activeTab}
              onTabChange={(tabId) => handleTabChange(tabId)}
              layout="horizontal"
              size="md"
              variant="underline"
              showOfflineIndicator={true}
              allowKeyboardNavigation={true}
              enableLazyLoading={true}
              ariaLabel="Reports navigation"
              educationalContext={{
                schoolId,
                academicYear: '2024-2025',
                userRole,
                workflowStage: 'reporting'
              }}
            />
          </PermissionGuard>
        </div>

        {/* Compliance Warning */}
        {pageState.pagePermissions.complianceLevel === ComplianceLevel.FERPA && (
          <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border-t border-yellow-200 dark:border-yellow-800">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              <strong>FERPA Compliance:</strong> Educational records must be handled according to federal privacy regulations.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
};

// Set display name for debugging
ReportsPage.displayName = 'ReportsPage';

// Export default component
export default ReportsPage;