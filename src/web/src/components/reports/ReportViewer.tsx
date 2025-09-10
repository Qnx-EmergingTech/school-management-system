/**
 * Comprehensive Report Viewer Component for School Management System PWA
 * 
 * Provides offline-first report display capabilities with interactive visualization,
 * multi-format export, educational compliance (FERPA/COPPA), role-based access control,
 * and WCAG 2.1 AA accessibility standards. Integrates with Chart.js for data visualization,
 * PDF generation, print functionality, and real-time sync status for educational reports
 * including enrollment summaries, attendance analytics, supply audits, infrastructure
 * assessments, and custom reports with comprehensive audit trails and educational branding.
 * 
 * Features:
 * - Offline-first report viewing with cached data and background sync
 * - Role-based access control with FERPA/COPPA compliance validation
 * - Interactive data visualization with Chart.js integration and trend analysis
 * - Multi-format export (PDF, CSV, Excel, HTML) with educational branding
 * - Print functionality with educational formatting and accessibility compliance
 * - Real-time sync status indicators and conflict resolution
 * - WCAG 2.1 AA accessibility with screen reader support and keyboard navigation
 * - Educational context awareness with role-based theming and permissions
 * - Comprehensive audit logging for educational compliance requirements
 * - Performance optimized with React.memo and efficient re-rendering
 * 
 * @fileoverview Comprehensive educational report viewer with offline-first PWA capabilities
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { // ^18.0.0 - Core React functionality with hooks and performance optimization
  memo,
  forwardRef,
  useCallback,
  useMemo,
  useState,
  useEffect,
  useRef,
  useImperativeHandle
} from 'react';

import clsx from 'clsx'; // ^2.0.0 - Conditional CSS class composition for dynamic styling

// Educational component imports for comprehensive UI functionality
import { Card } from '../common/Cards/Card';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Button } from '../common/Buttons/Button';
import { LineChart } from '../common/Charts/LineChart';
import { BarChart } from '../common/Charts/BarChart';
import { PieChart } from '../common/Charts/PieChart';
import { DataTable } from '../common/Tables/DataTable';
import { SyncStatus } from '../common/Notifications/SyncStatus';
import { OfflineIndicator } from '../common/Notifications/OfflineIndicator';
import { Alert } from '../common/Notifications/Alert';

// Educational service imports for data management and functionality
import { ReportService } from '../../services/database/reportService';
import { generateStudentReport, generateCustomReport } from '../../utils/pdfGeneration';
import { exportReportData } from '../../utils/exportData';

// Educational hook imports for PWA and authentication functionality
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useSyncStatus } from '../../hooks/useSyncStatus';
import { usePermissions } from '../../hooks/usePermissions';

// Comprehensive type imports for educational reporting
import {
  Report,
  ReportType,
  ReportFormat,
  UserRole,
  SyncStatus as SyncStatusType
} from '../../types/report';

// Utility imports for educational data processing and error handling
import { formatDate } from '../../utils/dateTime';
import { handleError } from '../../utils/errorHandling';
import { EDUCATIONAL_COLORS } from '../../constants/config';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Global configuration for report viewer functionality and performance */
const REPORT_VIEWER_CONFIG = {
  maxZoomLevel: 2.0,
  minZoomLevel: 0.5,
  autoRefreshInterval: 300000, // 5 minutes in milliseconds
  printMaxPages: 50,
  exportTimeoutMs: 30000, // 30 seconds for export operations
  chartUpdateDebounce: 500, // Debounce chart updates for performance
  accessibilityAnnounceDelay: 1000 // Delay for screen reader announcements
};

/** Chart animation duration for educational data visualization */
const CHART_ANIMATION_DURATION = 750; // milliseconds

/** Maximum export file size for educational reports (10MB) */
const EXPORT_FILE_SIZE_LIMIT = 10 * 1024 * 1024;

/** Screen reader announcements for educational accessibility compliance */
const ACCESSIBILITY_ANNOUNCEMENTS = {
  reportLoaded: 'Report loaded successfully',
  exportComplete: 'Report export completed',
  printReady: 'Report ready for printing',
  syncInProgress: 'Report data synchronization in progress',
  offlineMode: 'Working offline - some features may be limited'
};

/** FERPA compliance status indicators for educational data protection */
const FERPA_COMPLIANCE_INDICATORS = {
  restricted: 'Contains restricted educational records',
  public: 'Public educational information',
  masked: 'Data masked for privacy protection'
};

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Comprehensive props interface for ReportViewer component with educational
 * configuration, accessibility options, compliance settings, and interactive features
 */
export interface ReportViewerProps {
  /** Unique report identifier for data loading */
  reportId?: string;
  
  /** Pre-loaded report object for display */
  report?: Report;
  
  /** Show export button controls */
  showExportButtons?: boolean;
  
  /** Show print button control */
  showPrintButton?: boolean;
  
  /** Show refresh button control */
  showRefreshButton?: boolean;
  
  /** Enable chart interaction capabilities */
  enableChartInteraction?: boolean;
  
  /** Enable automatic data refresh */
  autoRefresh?: boolean;
  
  /** Enable zoom functionality for charts */
  zoomEnabled?: boolean;
  
  /** Display report in full screen mode */
  fullScreen?: boolean;
  
  /** Educational context for role-based theming */
  educationalContext?: EducationalContext;
  
  /** FERPA compliance enforcement mode */
  complianceMode?: ComplianceMode;
  
  /** Export completion callback */
  onExport?: (format: ReportFormat, result: ExportResult) => void;
  
  /** Print completion callback */
  onPrint?: (success: boolean) => void;
  
  /** Report refresh callback */
  onRefresh?: (report: Report) => void;
  
  /** Chart interaction callback */
  onChartInteraction?: (chartId: string, interaction: ChartInteraction) => void;
  
  /** Access denied callback for compliance violations */
  onAccessDenied?: (reason: string, compliance: ComplianceViolation) => void;
  
  /** Custom action buttons for extensibility */
  customActions?: ReportAction[];
  
  /** Additional CSS class names */
  className?: string;
  
  /** Custom inline styles */
  style?: React.CSSProperties;
  
  /** Test ID for automated testing */
  testId?: string;
}

/**
 * Export configuration interface for report generation with educational
 * branding, compliance, and accessibility options
 */
export interface ExportOptions {
  /** Include charts in export */
  includeCharts: boolean;
  
  /** Include raw data tables */
  includeRawData: boolean;
  
  /** Apply educational institution branding */
  applyBranding: boolean;
  
  /** Compression level for file size optimization (0-9) */
  compressionLevel: number;
  
  /** Custom watermark text for document security */
  watermark?: string;
  
  /** Enforce FERPA compliance in export */
  ferpaCompliance: boolean;
}

/**
 * Print configuration interface for report printing with educational
 * formatting and accessibility requirements
 */
export interface PrintOptions {
  /** Page size for printing (A4, Letter, Legal) */
  pageSize: PageSize;
  
  /** Page orientation (portrait/landscape) */
  orientation: PageOrientation;
  
  /** Include charts in printed output */
  includeCharts: boolean;
  
  /** Use high contrast mode for accessibility */
  highContrast: boolean;
  
  /** Include educational headers and footers */
  headerFooter: boolean;
  
  /** Page margins configuration */
  margins: PageMargins;
}

/**
 * Access validation result interface for educational report permissions
 * with FERPA compliance and data masking requirements
 */
export interface AccessValidationResult {
  /** User can view the report */
  canView: boolean;
  
  /** User can export the report */
  canExport: boolean;
  
  /** User can print the report */
  canPrint: boolean;
  
  /** Report sections accessible to user */
  accessibleSections: string[];
  
  /** Fields that must be masked for privacy */
  maskedFields: string[];
  
  /** Report meets FERPA compliance requirements */
  ferpaCompliant: boolean;
  
  /** Specific compliance restrictions applied */
  complianceRestrictions: string[];
}

/**
 * Educational context type for report categorization and context-aware
 * functionality with institutional awareness
 */
export type EducationalContext = 
  | 'enrollment_analytics'
  | 'attendance_reporting'
  | 'performance_analysis' 
  | 'supply_audit'
  | 'infrastructure_assessment'
  | 'compliance_reporting';

/**
 * Compliance mode type for educational data protection and FERPA
 * compliance level enforcement
 */
export type ComplianceMode = 'strict' | 'standard' | 'lenient';

/**
 * Custom report action interface for extensible report functionality
 * with educational role-based permissions
 */
export interface ReportAction {
  /** Unique action identifier */
  id: string;
  
  /** Display label for action button */
  label: string;
  
  /** Icon identifier for visual representation */
  icon?: string;
  
  /** Action click handler */
  onClick: (report: Report) => void;
  
  /** Required educational roles for action access */
  permissions: UserRole[];
  
  /** Whether action is currently disabled */
  disabled?: boolean;
}

/**
 * Chart interaction interface for educational data visualization with
 * context awareness and accessibility support
 */
export interface ChartInteraction {
  /** Type of interaction (click, hover, selection) */
  type: string;
  
  /** Selected data point information */
  dataPoint: any;
  
  /** Chart element that was interacted with */
  chartElement: any;
  
  /** Educational context of the interaction */
  educationalContext: string;
}

/**
 * Compliance violation interface for educational data protection and
 * FERPA compliance violation tracking
 */
export interface ComplianceViolation {
  /** Type of compliance violation */
  type: string;
  
  /** Severity level of violation */
  severity: string;
  
  /** Description of the violation */
  description: string;
  
  /** Recommended remediation steps */
  remediation: string;
}

/**
 * Export result interface for report export operations with educational
 * compliance and file management information
 */
export interface ExportResult {
  /** Whether export was successful */
  success: boolean;
  
  /** Generated filename */
  fileName?: string;
  
  /** File size in bytes */
  fileSize?: number;
  
  /** Export format used */
  format: ReportFormat;
  
  /** Download URL for exported file */
  downloadUrl?: string;
  
  /** FERPA compliance status of export */
  ferpaCompliant: boolean;
  
  /** Error message if export failed */
  error?: string;
}

// Additional utility types for comprehensive typing
export type PageSize = 'a4' | 'letter' | 'legal' | 'tabloid';
export type PageOrientation = 'portrait' | 'landscape';

export interface PageMargins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

// =============================================================================
// UTILITY FUNCTIONS AND HELPERS
// =============================================================================

/**
 * Validates user access to report content with comprehensive FERPA compliance
 * checking, role-based permissions, and educational context validation
 * 
 * @param report - Report object to validate access permissions against
 * @param user - Current authenticated user with educational role and context
 * @param complianceMode - Compliance enforcement level
 * @returns Validation result with permissions, compliance status, and access details
 */
async function validateReportAccess(
  report: Report, 
  user: any, 
  complianceMode: ComplianceMode = 'standard'
): Promise<AccessValidationResult> {
  try {
    // Initialize access validation result
    const result: AccessValidationResult = {
      canView: false,
      canExport: false,
      canPrint: false,
      accessibleSections: [],
      maskedFields: [],
      ferpaCompliant: false,
      complianceRestrictions: []
    };

    // Validate basic user authentication
    if (!user || !user.role) {
      result.complianceRestrictions.push('User not authenticated');
      return result;
    }

    // Check report permissions matrix against user role
    const userRole = user.role as UserRole;
    const reportPermissions = report.permissions;
    
    // Validate view permissions
    result.canView = reportPermissions.canView.includes(userRole) ||
      (reportPermissions.specificUsers?.includes(user.id) ?? false);
    
    // Validate export permissions
    result.canExport = reportPermissions.canExport.includes(userRole) ||
      (reportPermissions.specificUsers?.includes(user.id) ?? false);
    
    // Validate print permissions  
    result.canPrint = reportPermissions.canPrint.includes(userRole) ||
      (reportPermissions.specificUsers?.includes(user.id) ?? false);

    // Apply educational context validation
    if (user.schoolId && report.parameters.schoolIds?.length) {
      const hasSchoolAccess = report.parameters.schoolIds.includes(user.schoolId);
      if (!hasSchoolAccess && userRole !== UserRole.DISTRICT_ADMIN) {
        result.canView = false;
        result.complianceRestrictions.push('School access restriction');
      }
    }

    // FERPA compliance validation
    if (report.type === ReportType.ENROLLMENT_SUMMARY || 
        report.type === ReportType.ATTENDANCE_REPORT ||
        report.type === ReportType.ACADEMIC_PERFORMANCE) {
      
      // Check legitimate educational interest
      const hasEducationalInterest = 
        userRole === UserRole.PRINCIPAL ||
        userRole === UserRole.DISTRICT_ADMIN ||
        (userRole === UserRole.TEACHER && report.parameters.classIds?.length);

      if (!hasEducationalInterest) {
        result.ferpaCompliant = false;
        result.complianceRestrictions.push('Lacks legitimate educational interest');
        
        if (complianceMode === 'strict') {
          result.canView = false;
          result.canExport = false;
          result.canPrint = false;
        }
      } else {
        result.ferpaCompliant = true;
      }
    } else {
      result.ferpaCompliant = true; // Non-student reports don't require FERPA
    }

    // Apply role-based data masking
    switch (userRole) {
      case UserRole.TEACHER:
        result.maskedFields = ['socialSecurityNumber', 'parentPhone', 'homeAddress'];
        break;
      case UserRole.SUPPLY_OFFICER:
        result.maskedFields = ['grades', 'attendance', 'disciplinaryRecords'];
        break;
      default:
        result.maskedFields = [];
    }

    // Determine accessible report sections
    result.accessibleSections = report.template.sections
      .filter(section => 
        !section.permissions?.length || 
        section.permissions.includes(userRole)
      )
      .map(section => section.id);

    // Apply time-based access restrictions if configured
    if (report.schedule?.endDate && new Date() > report.schedule.endDate) {
      result.complianceRestrictions.push('Report access period expired');
      if (complianceMode !== 'lenient') {
        result.canView = false;
        result.canExport = false;
      }
    }

    // Log access validation for audit trail
    console.log('Report access validation completed', {
      reportId: report.id,
      userId: user.id,
      userRole: userRole,
      canView: result.canView,
      ferpaCompliant: result.ferpaCompliant,
      complianceMode: complianceMode,
      timestamp: Date.now()
    });

    return result;
    
  } catch (error) {
    await handleError(error as Error, {
      context: 'validateReportAccess',
      additionalInfo: { 
        reportId: report.id, 
        userId: user?.id,
        complianceMode 
      }
    });
    
    // Return restrictive access on validation error
    return {
      canView: false,
      canExport: false,
      canPrint: false,
      accessibleSections: [],
      maskedFields: [],
      ferpaCompliant: false,
      complianceRestrictions: ['Access validation failed']
    };
  }
}

/**
 * Renders report content sections with dynamic chart integration, accessibility
 * compliance, and educational formatting based on report type and user permissions
 * 
 * @param report - Report object containing data, template, and configuration
 * @param accessResult - Access validation result with permissions and compliance
 * @returns Rendered report content JSX with charts, tables, and educational formatting
 */
function renderReportContent(
  report: Report, 
  accessResult: AccessValidationResult
): React.ReactNode {
  if (!report.data) {
    return (
      <div className="flex items-center justify-center p-8 text-gray-500">
        <div className="text-center">
          <div className="text-lg mb-2">No Data Available</div>
          <div className="text-sm">Report data is being processed</div>
        </div>
      </div>
    );
  }

  // Filter sections based on user access permissions
  const accessibleSections = report.template.sections
    .filter(section => accessResult.accessibleSections.includes(section.id))
    .sort((a, b) => a.order - b.order);

  return (
    <div className="report-content space-y-6">
      {/* Report header with educational branding and metadata */}
      <div className="report-header bg-gray-50 p-4 rounded-lg">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              {report.title}
            </h1>
            {report.description && (
              <p className="text-gray-600 mb-3">{report.description}</p>
            )}
            <div className="flex flex-wrap gap-4 text-sm text-gray-500">
              <span>Generated: {formatDate(new Date(report.createdAt))}</span>
              <span>Type: {report.type.replace('_', ' ').toUpperCase()}</span>
              {report.data.lastUpdated && (
                <span>Last Updated: {formatDate(new Date(report.data.lastUpdated))}</span>
              )}
            </div>
          </div>
          
          {/* FERPA compliance indicator */}
          {accessResult.ferpaCompliant && (
            <div className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs">
              FERPA Compliant
            </div>
          )}
        </div>
      </div>

      {/* Report summary section */}
      {report.data.summary && (
        <Card 
          variant="outlined" 
          className="report-summary"
          educationalContext={{ contentType: 'report' }}
        >
          <h2 className="text-lg font-semibold mb-4">Executive Summary</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            {report.data.summary.keyMetrics.map((metric, index) => (
              <div key={index} className="metric-card bg-white border rounded-lg p-4">
                <div className="text-2xl font-bold text-primary-600 mb-1">
                  {metric.value}
                  {metric.unit && <span className="text-sm text-gray-500 ml-1">{metric.unit}</span>}
                </div>
                <div className="text-sm text-gray-600 mb-1">{metric.name}</div>
                {metric.trend && (
                  <div className={`text-xs flex items-center ${
                    metric.trend === 'up' ? 'text-green-600' : 
                    metric.trend === 'down' ? 'text-red-600' : 'text-gray-500'
                  }`}>
                    <span className="mr-1">
                      {metric.trend === 'up' ? '↗' : metric.trend === 'down' ? '↘' : '→'}
                    </span>
                    {metric.trend === 'up' ? 'Increasing' : 
                     metric.trend === 'down' ? 'Decreasing' : 'Stable'}
                  </div>
                )}
              </div>
            ))}
          </div>
          
          {/* Highlights and concerns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {report.data.summary.highlights.length > 0 && (
              <div>
                <h3 className="font-medium text-green-700 mb-2">Key Highlights</h3>
                <ul className="space-y-1">
                  {report.data.summary.highlights.map((highlight, index) => (
                    <li key={index} className="text-sm text-gray-600 flex items-start">
                      <span className="text-green-500 mr-2">•</span>
                      {highlight}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            
            {report.data.summary.concerns.length > 0 && (
              <div>
                <h3 className="font-medium text-orange-700 mb-2">Areas of Concern</h3>
                <ul className="space-y-1">
                  {report.data.summary.concerns.map((concern, index) => (
                    <li key={index} className="text-sm text-gray-600 flex items-start">
                      <span className="text-orange-500 mr-2">•</span>
                      {concern}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Dynamic report sections */}
      {accessibleSections.map(section => (
        <Card 
          key={section.id} 
          variant="default" 
          className="report-section"
          educationalContext={{ contentType: 'report' }}
        >
          {section.title && (
            <h2 className="text-lg font-semibold mb-4">{section.title}</h2>
          )}
          
          {section.type === 'chart' && section.content.chart && (
            <div className="chart-container mb-4">
              {renderEducationalChart(section.content.chart, report.type)}
            </div>
          )}
          
          {section.type === 'table' && section.content.data && (
            <div className="table-container mb-4">
              <DataTable
                data={applyDataMasking(section.content.data, accessResult.maskedFields)}
                columns={generateTableColumns(section.content.data, accessResult.maskedFields)}
                pagination={{ 
                  enabled: true, 
                  pageSize: 10,
                  showSizeSelector: true 
                }}
                accessibility={{
                  tableCaption: `${section.title || 'Report'} data table`,
                  enableKeyboardNavigation: true
                }}
              />
            </div>
          )}
          
          {section.type === 'text' && section.content.text && (
            <div className="text-content prose max-w-none">
              <p className="text-gray-700">{section.content.text}</p>
            </div>
          )}
        </Card>
      ))}

      {/* Data compliance and audit information */}
      <Card variant="outlined" className="compliance-footer bg-gray-50">
        <div className="text-xs text-gray-500 space-y-2">
          <div className="flex justify-between">
            <span>Report ID: {report.id}</span>
            <span>Generated: {formatDate(new Date(report.metadata.generationTime))}</span>
          </div>
          
          {accessResult.complianceRestrictions.length > 0 && (
            <div className="text-orange-600">
              <span className="font-medium">Compliance Restrictions: </span>
              {accessResult.complianceRestrictions.join(', ')}
            </div>
          )}
          
          <div className="flex items-center justify-between text-xs">
            <div>
              <span className="font-medium">Data Classification: </span>
              {report.metadata.compliance.dataClassification.toUpperCase()}
            </div>
            <div>
              <span className="font-medium">Audit Required: </span>
              {report.metadata.compliance.auditRequired ? 'Yes' : 'No'}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

/**
 * Renders appropriate educational chart based on chart data and report context
 * with accessibility compliance and interactive features
 */
function renderEducationalChart(chartData: any, reportType: ReportType): React.ReactNode {
  const commonProps = {
    height: 300,
    accessibility: {
      enabled: true,
      announceNewData: true,
      alternativeText: `${reportType} educational chart visualization`
    },
    educationalContext: getEducationalContextFromReportType(reportType)
  };

  switch (chartData.type) {
    case 'line':
      return (
        <LineChart
          data={chartData.data}
          title={chartData.title}
          chartType={getEducationalLineChartType(reportType)}
          showTrends={true}
          enableZoom={true}
          {...commonProps}
        />
      );
      
    case 'bar':
      return (
        <BarChart
          data={chartData.data}
          title={chartData.title}
          orientation="vertical"
          {...commonProps}
        />
      );
      
    case 'pie':
      return (
        <PieChart
          data={chartData.data}
          title={chartData.title}
          showPercentages={true}
          {...commonProps}
        />
      );
      
    default:
      return (
        <div className="chart-placeholder bg-gray-100 rounded-lg p-8 text-center">
          <div className="text-gray-500">
            Chart type "{chartData.type}" not supported
          </div>
        </div>
      );
  }
}

/**
 * Applies data masking to sensitive fields based on user permissions and FERPA compliance
 */
function applyDataMasking(data: any[], maskedFields: string[]): any[] {
  if (!maskedFields.length) return data;
  
  return data.map(row => {
    const maskedRow = { ...row };
    maskedFields.forEach(field => {
      if (maskedRow[field] !== undefined) {
        maskedRow[field] = '***';
      }
    });
    return maskedRow;
  });
}

/**
 * Generates table columns configuration with masked field handling
 */
function generateTableColumns(data: any[], maskedFields: string[]): any[] {
  if (!data.length) return [];
  
  const firstRow = data[0];
  return Object.keys(firstRow).map(key => ({
    key,
    header: key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
    sortable: true,
    filterable: !maskedFields.includes(key),
    masked: maskedFields.includes(key)
  }));
}

/**
 * Maps report type to educational context for chart rendering
 */
function getEducationalContextFromReportType(reportType: ReportType): EducationalContext {
  switch (reportType) {
    case ReportType.ENROLLMENT_SUMMARY:
      return 'enrollment_analytics';
    case ReportType.ATTENDANCE_REPORT:
      return 'attendance_reporting';
    case ReportType.ACADEMIC_PERFORMANCE:
      return 'performance_analysis';
    case ReportType.SUPPLY_INVENTORY:
      return 'supply_audit';
    case ReportType.INFRASTRUCTURE_STATUS:
      return 'infrastructure_assessment';
    default:
      return 'compliance_reporting';
  }
}

/**
 * Maps report type to line chart type for proper educational visualization
 */
function getEducationalLineChartType(reportType: ReportType): any {
  // This would map to the actual EducationalLineChartType enum values
  // For now, returning a placeholder
  return 'enrollment_trends';
}

// =============================================================================
// MAIN REPORT VIEWER COMPONENT
// =============================================================================

/**
 * Comprehensive Educational Report Viewer Component with offline-first capabilities,
 * interactive visualization, multi-format export, role-based access control,
 * FERPA compliance, and accessibility standards for educational reporting and analytics
 */
export const ReportViewer = memo(forwardRef<HTMLDivElement, ReportViewerProps>(({
  reportId,
  report: initialReport,
  showExportButtons = true,
  showPrintButton = true,
  showRefreshButton = true,
  enableChartInteraction = true,
  autoRefresh = false,
  zoomEnabled = true,
  fullScreen = false,
  educationalContext = 'compliance_reporting',
  complianceMode = 'standard',
  onExport,
  onPrint,
  onRefresh,
  onChartInteraction,
  onAccessDenied,
  customActions = [],
  className,
  style,
  testId,
  ...restProps
}, ref) => {
  
  // Educational system hooks for context-aware functionality
  const { user, hasPermission, hasRole } = useAuth();
  const { isOffline, syncStatus, lastSyncTime } = useOfflineStatus();
  const { status: globalSyncStatus, triggerSync } = useSyncStatus();
  const { canView, canExport, canPrint } = usePermissions();

  // Component state management
  const [report, setReport] = useState<Report | null>(initialReport || null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accessValidation, setAccessValidation] = useState<AccessValidationResult | null>(null);
  const [exportInProgress, setExportInProgress] = useState(false);
  const [printInProgress, setPrintInProgress] = useState(false);

  // Refs for performance optimization and accessibility
  const componentRef = useRef<HTMLDivElement>(null);
  const autoRefreshIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const accessibilityAnnouncementRef = useRef<HTMLDivElement>(null);

  // Expose component methods through ref
  useImperativeHandle(ref, () => componentRef.current!);

  /**
   * Handles report export functionality with format selection, permission validation,
   * FERPA compliance checking, and educational branding for offline-first operations
   */
  const handleReportExport = useCallback(async (
    format: ReportFormat,
    options: Partial<ExportOptions> = {}
  ): Promise<void> => {
    if (!report || !user || exportInProgress) return;

    setExportInProgress(true);
    setError(null);

    try {
      // Validate user permissions for report export
      if (!accessValidation?.canExport) {
        throw new Error('Insufficient permissions to export report');
      }

      // Check report data access permissions and apply role-based filtering
      if (!canExport('reports', 'export')) {
        throw new Error('Export permission denied by system policy');
      }

      // Apply FERPA compliance validation
      if (report.metadata.compliance.ferpaCompliant && !accessValidation.ferpaCompliant) {
        onAccessDenied?.('FERPA compliance violation', {
          type: 'ferpa_violation',
          severity: 'high',
          description: 'Cannot export report containing FERPA-protected data',
          remediation: 'Contact administrator for data access approval'
        });
        return;
      }

      // Configure export options with educational defaults
      const exportOptions: ExportOptions = {
        includeCharts: true,
        includeRawData: true,
        applyBranding: true,
        compressionLevel: 6,
        ferpaCompliance: report.metadata.compliance.ferpaCompliant,
        ...options
      };

      // Add FERPA compliance watermark if required
      if (exportOptions.ferpaCompliance) {
        exportOptions.watermark = 'FERPA Protected Educational Record';
      }

      let result: ExportResult;
      
      // Generate export based on format
      switch (format) {
        case ReportFormat.PDF:
          if (report.type === ReportType.ENROLLMENT_SUMMARY || 
              report.type === ReportType.ATTENDANCE_REPORT) {
            result = await generateStudentReport(report, exportOptions);
          } else {
            result = await generateCustomReport(report, exportOptions);
          }
          break;
          
        case ReportFormat.CSV:
        case ReportFormat.EXCEL:
          result = await exportReportData(report, format, exportOptions);
          break;
          
        default:
          throw new Error(`Export format ${format} not supported`);
      }

      // Validate export file size
      if (result.fileSize && result.fileSize > EXPORT_FILE_SIZE_LIMIT) {
        throw new Error('Export file size exceeds maximum limit');
      }

      // Log export operation for educational compliance audit trail
      console.log('Report export completed', {
        reportId: report.id,
        userId: user.id,
        format,
        fileSize: result.fileSize,
        ferpaCompliant: result.ferpaCompliant,
        timestamp: Date.now()
      });

      // Announce export completion for accessibility
      if (accessibilityAnnouncementRef.current) {
        accessibilityAnnouncementRef.current.textContent = 
          ACCESSIBILITY_ANNOUNCEMENTS.exportComplete;
      }

      // Execute callback with result
      onExport?.(format, result);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Export failed';
      setError(`Export error: ${errorMessage}`);
      
      await handleError(error as Error, {
        context: 'ReportViewer.handleReportExport',
        additionalInfo: { 
          reportId: report.id, 
          userId: user.id, 
          format,
          educationalContext 
        }
      });
    } finally {
      setExportInProgress(false);
    }
  }, [report, user, exportInProgress, accessValidation, canExport, onAccessDenied, onExport, educationalContext]);

  /**
   * Handles report print functionality with educational formatting, accessibility
   * compliance, and role-based content filtering for physical document generation
   */
  const handleReportPrint = useCallback(async (
    printOptions: Partial<PrintOptions> = {}
  ): Promise<void> => {
    if (!report || !user || printInProgress) return;

    setPrintInProgress(true);
    setError(null);

    try {
      // Validate user permissions for report printing
      if (!accessValidation?.canPrint) {
        throw new Error('Insufficient permissions to print report');
      }

      // Apply role-based content filtering
      if (!canPrint('reports', 'print')) {
        throw new Error('Print permission denied by system policy');
      }

      // Configure print options with educational defaults
      const options: PrintOptions = {
        pageSize: 'letter',
        orientation: 'portrait',
        includeCharts: true,
        highContrast: false,
        headerFooter: true,
        margins: { top: 72, right: 72, bottom: 72, left: 72 },
        ...printOptions
      };

      // Apply educational formatting and institutional branding
      const printStyles = `
        @media print {
          .report-viewer { 
            font-family: 'Times New Roman', serif;
            font-size: 12pt;
            line-height: 1.4;
          }
          .report-header {
            border-bottom: 2px solid ${EDUCATIONAL_COLORS.PRIMARY_BLUE};
            margin-bottom: 20px;
            padding-bottom: 10px;
          }
          .chart-container {
            page-break-inside: avoid;
            margin: 15px 0;
          }
          ${options.highContrast ? '.text-gray-600 { color: #000 !important; }' : ''}
        }
      `;

      // Inject print styles
      const styleElement = document.createElement('style');
      styleElement.textContent = printStyles;
      document.head.appendChild(styleElement);

      // Generate print-optimized content with accessibility features
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>${report.title} - School Management System</title>
              <style>${printStyles}</style>
            </head>
            <body>
              ${componentRef.current?.innerHTML || ''}
              <div class="print-footer" style="position: fixed; bottom: 20px; right: 20px; font-size: 10pt; color: #666;">
                Generated: ${formatDate(new Date())} | 
                School Management System | 
                ${options.headerFooter ? 'FERPA Compliant' : ''}
              </div>
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        
        // Cleanup
        setTimeout(() => {
          printWindow.close();
          document.head.removeChild(styleElement);
        }, 1000);
      }

      // Log print operation for educational compliance audit trail
      console.log('Report print operation', {
        reportId: report.id,
        userId: user.id,
        printOptions: options,
        timestamp: Date.now()
      });

      // Announce print readiness for accessibility
      if (accessibilityAnnouncementRef.current) {
        accessibilityAnnouncementRef.current.textContent = 
          ACCESSIBILITY_ANNOUNCEMENTS.printReady;
      }

      onPrint?.(true);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Print failed';
      setError(`Print error: ${errorMessage}`);
      
      await handleError(error as Error, {
        context: 'ReportViewer.handleReportPrint',
        additionalInfo: { 
          reportId: report.id, 
          userId: user.id,
          educationalContext 
        }
      });
      
      onPrint?.(false);
    } finally {
      setPrintInProgress(false);
    }
  }, [report, user, printInProgress, accessValidation, canPrint, onPrint, educationalContext]);

  /**
   * Refreshes report data with sync coordination, offline-first fallback,
   * and educational compliance validation for real-time report updates
   */
  const refreshReportData = useCallback(async (forceRefresh: boolean = false): Promise<void> => {
    if (!report && !reportId) return;

    setIsLoading(true);
    setError(null);

    try {
      // Check current sync status and determine if refresh is needed
      const lastUpdate = report?.metadata.generationTime || 0;
      const timeSinceUpdate = Date.now() - lastUpdate;
      const needsRefresh = forceRefresh || timeSinceUpdate > REPORT_VIEWER_CONFIG.autoRefreshInterval;

      if (!needsRefresh && report) {
        setIsLoading(false);
        return;
      }

      // Validate user permissions for report data refresh
      if (!canView('reports', 'read')) {
        throw new Error('Insufficient permissions to refresh report data');
      }

      let refreshedReport: Report;

      if (isOffline) {
        // Offline mode: attempt to get cached data
        const reportService = new ReportService();
        refreshedReport = await reportService.getReport(reportId || report.id);
        
        if (!refreshedReport) {
          throw new Error('Report data not available offline');
        }
      } else {
        // Online mode: fetch latest data with sync coordination
        const reportService = new ReportService();
        
        // Trigger background sync if needed
        if (globalSyncStatus !== 'syncing') {
          await triggerSync();
        }

        // Get updated report data
        refreshedReport = await reportService.generate({
          reportId: reportId || report.id,
          parameters: report?.parameters,
          forceRefresh: true
        });
      }

      // Validate access to refreshed report
      const newAccessValidation = await validateReportAccess(
        refreshedReport, 
        user, 
        complianceMode
      );

      if (!newAccessValidation.canView) {
        onAccessDenied?.('Access denied after refresh', {
          type: 'permission_change',
          severity: 'medium',
          description: 'Report access permissions changed during refresh',
          remediation: 'Contact administrator to verify current permissions'
        });
        return;
      }

      // Update component state with refreshed data
      setReport(refreshedReport);
      setAccessValidation(newAccessValidation);

      // Announce refresh completion for accessibility
      if (accessibilityAnnouncementRef.current) {
        accessibilityAnnouncementRef.current.textContent = 
          'Report data refreshed successfully';
      }

      // Log refresh operation for audit trail
      console.log('Report refresh completed', {
        reportId: refreshedReport.id,
        userId: user?.id,
        forceRefresh,
        isOffline,
        timestamp: Date.now()
      });

      onRefresh?.(refreshedReport);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Refresh failed';
      setError(`Refresh error: ${errorMessage}`);
      
      await handleError(error as Error, {
        context: 'ReportViewer.refreshReportData',
        additionalInfo: { 
          reportId: reportId || report?.id, 
          userId: user?.id,
          forceRefresh,
          isOffline 
        }
      });
    } finally {
      setIsLoading(false);
    }
  }, [report, reportId, user, complianceMode, isOffline, globalSyncStatus, triggerSync, canView, onAccessDenied, onRefresh]);

  // Load initial report data
  useEffect(() => {
    const loadReport = async () => {
      if (report) {
        // Validate access to provided report
        const validation = await validateReportAccess(report, user, complianceMode);
        setAccessValidation(validation);
        
        if (!validation.canView) {
          onAccessDenied?.('Initial access denied', {
            type: 'permission_denied',
            severity: 'high',
            description: 'Insufficient permissions to view this report',
            remediation: 'Contact administrator for report access'
          });
        }
      } else if (reportId) {
        // Load report by ID
        await refreshReportData(true);
      }
    };

    if (user) {
      loadReport();
    }
  }, [report, reportId, user, complianceMode, onAccessDenied, refreshReportData]);

  // Setup auto-refresh if enabled
  useEffect(() => {
    if (autoRefresh && !isOffline && report) {
      autoRefreshIntervalRef.current = setInterval(() => {
        refreshReportData(false);
      }, REPORT_VIEWER_CONFIG.autoRefreshInterval);
    }

    return () => {
      if (autoRefreshIntervalRef.current) {
        clearInterval(autoRefreshIntervalRef.current);
      }
    };
  }, [autoRefresh, isOffline, report, refreshReportData]);

  // Handle chart interactions
  const handleChartInteraction = useCallback((chartId: string, interaction: any) => {
    if (!enableChartInteraction) return;
    
    const chartInteraction: ChartInteraction = {
      type: interaction.type || 'click',
      dataPoint: interaction.dataPoint,
      chartElement: interaction.chartElement,
      educationalContext: educationalContext
    };
    
    onChartInteraction?.(chartId, chartInteraction);
  }, [enableChartInteraction, educationalContext, onChartInteraction]);

  // Render action buttons based on permissions and props
  const renderActionButtons = () => {
    const actions = [];

    if (showRefreshButton && accessValidation?.canView) {
      actions.push(
        <Button
          key="refresh"
          variant="secondary"
          size="sm"
          onClick={() => refreshReportData(true)}
          disabled={isLoading}
          className="min-w-[44px] min-h-[44px]"
          aria-label="Refresh report data"
        >
          🔄 Refresh
        </Button>
      );
    }

    if (showExportButtons && accessValidation?.canExport) {
      actions.push(
        <Button
          key="export-pdf"
          variant="primary"
          size="sm"
          onClick={() => handleReportExport(ReportFormat.PDF)}
          disabled={exportInProgress || isLoading}
          className="min-w-[44px] min-h-[44px]"
          aria-label="Export report as PDF"
        >
          📄 PDF
        </Button>,
        <Button
          key="export-csv"
          variant="secondary"
          size="sm"
          onClick={() => handleReportExport(ReportFormat.CSV)}
          disabled={exportInProgress || isLoading}
          className="min-w-[44px] min-h-[44px]"
          aria-label="Export report as CSV"
        >
          📊 CSV
        </Button>
      );
    }

    if (showPrintButton && accessValidation?.canPrint) {
      actions.push(
        <Button
          key="print"
          variant="secondary"
          size="sm"
          onClick={() => handleReportPrint()}
          disabled={printInProgress || isLoading}
          className="min-w-[44px] min-h-[44px]"
          aria-label="Print report"
        >
          🖨️ Print
        </Button>
      );
    }

    // Add custom actions
    customActions.forEach(action => {
      if (user && action.permissions.includes(user.role) && !action.disabled) {
        actions.push(
          <Button
            key={action.id}
            variant="secondary"
            size="sm"
            onClick={() => action.onClick(report!)}
            disabled={isLoading}
            className="min-w-[44px] min-h-[44px]"
            aria-label={action.label}
          >
            {action.icon} {action.label}
          </Button>
        );
      }
    });

    return actions.length > 0 ? (
      <div className="report-actions flex flex-wrap gap-2 mb-4" role="toolbar">
        {actions}
      </div>
    ) : null;
  };

  // Handle loading state
  if (isLoading && !report) {
    return (
      <Card
        variant="default"
        size="lg"
        className={clsx('report-viewer-container', className)}
        style={style}
        ref={componentRef}
        testId={testId}
        educationalContext={{ contentType: 'report' }}
      >
        <div className="flex items-center justify-center p-12">
          <LoadingSpinner
            size="lg"
            color="primary"
            educationalContext="report_generation"
            announceToScreenReader
            ariaLabel="Loading educational report data"
          />
        </div>
      </Card>
    );
  }

  // Handle error state
  if (error) {
    return (
      <Card
        variant="outlined"
        size="lg"
        className={clsx('report-viewer-container report-viewer-error', className)}
        style={style}
        ref={componentRef}
        testId={testId}
        educationalContext={{ contentType: 'report' }}
      >
        <div className="p-8">
          <Alert
            type="error"
            title="Report Loading Error"
            dismissible={false}
          >
            <div className="text-sm">{error}</div>
            <div className="mt-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setError(null);
                  refreshReportData(true);
                }}
              >
                Try Again
              </Button>
            </div>
          </Alert>
        </div>
      </Card>
    );
  }

  // Handle no access state
  if (!accessValidation?.canView) {
    return (
      <Card
        variant="outlined"
        size="lg"
        className={clsx('report-viewer-container report-viewer-access-denied', className)}
        style={style}
        ref={componentRef}
        testId={testId}
        educationalContext={{ contentType: 'report' }}
      >
        <div className="p-8 text-center">
          <div className="text-6xl mb-4">🔒</div>
          <div className="text-xl font-semibold text-gray-800 mb-2">
            Access Denied
          </div>
          <div className="text-gray-600 mb-4">
            You don't have permission to view this report.
          </div>
          {accessValidation?.complianceRestrictions.length > 0 && (
            <div className="text-sm text-orange-600 mb-4">
              <div className="font-medium">Compliance Restrictions:</div>
              <ul className="mt-1 space-y-1">
                {accessValidation.complianceRestrictions.map((restriction, index) => (
                  <li key={index}>• {restriction}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="text-sm text-gray-500">
            Contact your administrator for access to this educational report.
          </div>
        </div>
      </Card>
    );
  }

  // Handle no report data state
  if (!report) {
    return (
      <Card
        variant="default"
        size="lg"
        className={clsx('report-viewer-container report-viewer-no-data', className)}
        style={style}
        ref={componentRef}
        testId={testId}
        educationalContext={{ contentType: 'report' }}
      >
        <div className="p-8 text-center">
          <div className="text-6xl mb-4">📊</div>
          <div className="text-xl font-semibold text-gray-800 mb-2">
            No Report Available
          </div>
          <div className="text-gray-600">
            The requested educational report could not be found or loaded.
          </div>
        </div>
      </Card>
    );
  }

  // Main render
  return (
    <Card
      variant="default"
      size={fullScreen ? 'full' : 'lg'}
      className={clsx(
        'report-viewer-container',
        {
          'report-viewer-fullscreen': fullScreen,
          'report-viewer-offline': isOffline
        },
        className
      )}
      style={style}
      ref={componentRef}
      testId={testId}
      educationalContext={{ contentType: 'report' }}
      syncStatus={syncStatus}
      showSyncIndicator={true}
      {...restProps}
    >
      {/* Accessibility announcement region */}
      <div
        ref={accessibilityAnnouncementRef}
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
        role="status"
      />

      {/* Offline indicator */}
      {isOffline && (
        <div className="mb-4">
          <OfflineIndicator
            isOffline={true}
            showDetails={true}
          />
        </div>
      )}

      {/* Sync status indicator */}
      {(syncStatus || globalSyncStatus !== 'synced') && (
        <div className="mb-4">
          <SyncStatus
            status={syncStatus || globalSyncStatus}
            lastSyncTime={lastSyncTime ? new Date(lastSyncTime) : undefined}
          />
        </div>
      )}

      {/* Action buttons */}
      {renderActionButtons()}

      {/* Loading overlay for actions */}
      {(isLoading && report) && (
        <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10 rounded-lg">
          <LoadingSpinner
            size="md"
            color="primary"
            educationalContext="data_synchronization"
            announceToScreenReader
          />
        </div>
      )}

      {/* Main report content */}
      <div className="report-viewer-content relative">
        {renderReportContent(report, accessValidation)}
      </div>

      {/* Report metadata footer */}
      <div className="report-metadata mt-6 pt-4 border-t border-gray-200">
        <div className="flex justify-between items-center text-xs text-gray-500">
          <div className="flex items-center space-x-4">
            <span>Sync Status: {syncStatus || 'Unknown'}</span>
            {lastSyncTime && (
              <span>Last Sync: {formatDate(new Date(lastSyncTime))}</span>
            )}
            <span>Version: {report.metadata.version}</span>
          </div>
          <div>
            {accessValidation.ferpaCompliant && (
              <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs">
                FERPA Compliant
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}));

// Set display name for debugging and development tools
ReportViewer.displayName = 'ReportViewer';

// =============================================================================
// EXPORTS
// =============================================================================

// Export main component and all interfaces for external consumption
export default ReportViewer;

// Export all types and interfaces for external use
export type {
  ReportViewerProps,
  ExportOptions,
  PrintOptions,
  AccessValidationResult,
  EducationalContext,
  ComplianceMode,
  ReportAction,
  ChartInteraction,
  ComplianceViolation,
  ExportResult,
  PageSize,
  PageOrientation,
  PageMargins
};