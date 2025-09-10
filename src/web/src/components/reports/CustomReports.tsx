/**
 * Comprehensive CustomReports React component for the School Management System PWA
 * 
 * Provides a complete interface for managing custom educational reports with role-based access control,
 * offline-first functionality, and educational compliance (FERPA/COPPA). Features an advanced data table
 * for report listing, integrated report builder for creation/editing, export capabilities for multiple
 * formats, and modal-based interactions for enhanced user experience.
 * 
 * Key Features:
 * - Advanced data table with sorting, filtering, pagination, and bulk operations
 * - Real-time search with debouncing and offline-first search capabilities
 * - Modal-based report builder integration with wizard-style configuration
 * - Multi-format export (PDF, CSV) with educational compliance and privacy protection
 * - Role-based access control with FERPA/COPPA permission validation
 * - Offline-first architecture with background synchronization and conflict resolution
 * - Comprehensive audit logging for compliance tracking and regulatory requirements
 * - Responsive design with mobile-first approach and accessibility compliance (WCAG 2.1 AA)
 * - Educational context awareness with school-specific branding and data protection
 * - Performance optimized with virtual scrolling, caching, and smart loading
 * 
 * @fileoverview Custom reports management component for educational institutions
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0 - Core React functionality for component creation
  useState,
  useEffect,
  useCallback,
  useMemo,
  memo
} from 'react';
import clsx from 'clsx'; // ^2.0.0 - Conditional CSS class composition for dynamic styling

// Internal service imports for comprehensive report management
import * as reportService from '../../services/database/reportService';

// Type imports for comprehensive type safety and educational context
import {
  Report,
  ReportType,
  ReportStatus,
  ReportPermissions,
  ReportFilter,
  ReportSortOption
} from '../../types/report';

// Component imports for advanced data visualization and user interaction
import { DataTable, BulkAction, RowAction, EducationalDataContext } from '../common/Tables/DataTable';
import { ReportBuilder } from './ReportBuilder';
import { ReportExport } from './ReportExport';
import { Modal } from '../common/Modals/Modal';
import { Button } from '../common/Buttons/Button';
import { Card } from '../common/Cards/Card';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';

// Hook imports for educational functionality and PWA capabilities
import { useAuth } from '../../hooks/useAuth';
import { usePermissions } from '../../hooks/usePermissions';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Utility imports for data handling and educational compliance
import { formatDateTime } from '../../utils/dateTime';
import { handleError } from '../../utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Default number of reports displayed per page in the data table */
const REPORTS_PER_PAGE = 25;

/** Debounce delay in milliseconds for report search functionality */
const SEARCH_DEBOUNCE_DELAY = 300;

/** Actions requiring user confirmation for educational compliance */
const BULK_ACTION_CONFIRMATION_TYPES = ['delete', 'export', 'schedule'];

/** Educational permission matrix for custom report operations based on user roles */
const CUSTOM_REPORT_PERMISSIONS = {
  create: ['PRINCIPAL', 'DISTRICT_ADMIN'],
  edit: ['PRINCIPAL', 'DISTRICT_ADMIN', 'REPORT_CREATOR'],
  delete: ['PRINCIPAL', 'DISTRICT_ADMIN', 'REPORT_CREATOR'],
  view: ['PRINCIPAL', 'DISTRICT_ADMIN', 'TEACHER', 'SUPPLY_OFFICER'],
  export: ['PRINCIPAL', 'DISTRICT_ADMIN', 'TEACHER'],
  schedule: ['PRINCIPAL', 'DISTRICT_ADMIN']
};

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Educational context interface for custom reports with compliance and access control
 */
export interface EducationalContext {
  /** Current school identifier for multi-school district filtering */
  schoolId: string;
  /** District identifier for district-level operations */
  districtId?: string;
  /** Current academic year for temporal filtering and compliance */
  academicYear: string;
  /** Current user's educational role for permission-based filtering */
  userRole: string;
  /** Data classification level for FERPA/COPPA compliance */
  dataClassification: 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED';
  /** Compliance requirements for educational data protection */
  complianceRequirements: ('FERPA' | 'COPPA' | 'GDPR')[];
  /** Educational institution type for specialized functionality */
  institutionType: 'elementary' | 'middle' | 'high' | 'district';
}

/**
 * Report filters interface for comprehensive data filtering with educational context
 */
export interface ReportFilters {
  /** Report type filter for categorizing custom reports */
  type?: ReportType[];
  /** Report status filter for tracking report lifecycle */
  status?: ReportStatus[];
  /** Date range filter for temporal report analysis */
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
  /** Report creator filter for ownership-based filtering */
  createdBy?: string[];
  /** Tag-based filter for organizational categorization */
  tags?: string[];
  /** Academic year filter for educational calendar integration */
  academicYear?: string[];
}

/**
 * Component props interface for CustomReports with comprehensive configuration options
 */
export interface CustomReportsProps {
  /** Additional CSS classes for component styling customization */
  className?: string;
  /** Educational context for compliance, permissions, and institutional settings */
  educationalContext: EducationalContext;
  /** Controls visibility of create new report button based on permissions */
  showCreateButton?: boolean;
  /** Enables bulk operations functionality with compliance validation */
  enableBulkActions?: boolean;
  /** Enables search functionality with debounced input and offline support */
  enableSearch?: boolean;
  /** Enables filtering capabilities with educational context awareness */
  enableFiltering?: boolean;
  /** Enables export functionality with multi-format support and compliance */
  enableExport?: boolean;
  /** Callback triggered when a new report is successfully created */
  onReportCreated?: (report: Report) => void;
  /** Callback triggered when an existing report is successfully updated */
  onReportUpdated?: (report: Report) => void;
  /** Callback triggered when a report is successfully deleted */
  onReportDeleted?: (reportId: string) => void;
  /** Callback triggered when a report is successfully generated */
  onReportGenerated?: (report: Report, result: any) => void;
  /** Initial filter configuration for pre-filtered report views */
  initialFilters?: ReportFilters;
  /** Number of reports displayed per page with performance optimization */
  pageSize?: number;
  /** Maximum number of reports to display for performance management */
  maxReports?: number;
  /** Educational compliance mode for data protection requirements */
  complianceMode: 'strict' | 'standard' | 'minimal';
  /** Enables offline-first functionality for PWA capabilities */
  offlineCapable?: boolean;
  /** Shows offline status indicator for user awareness */
  showOfflineIndicator?: boolean;
  /** Accessibility label for screen reader support */
  accessibilityLabel?: string;
  /** Test identifier for automated testing and quality assurance */
  testId?: string;
}

// =============================================================================
// UTILITY FUNCTIONS AND HELPERS
// =============================================================================

/**
 * Generates table column configuration for custom reports with role-based visibility,
 * educational compliance features, and accessibility support
 */
function getTableColumns(
  userRole: string,
  isOffline: boolean,
  permissions: any,
  educationalContext: EducationalContext
) {
  const columns = [
    {
      key: 'title',
      label: 'Report Title',
      sortable: true,
      filterable: true,
      dataType: 'text',
      width: '200px',
      minWidth: '150px',
      requiredPermissions: ['reports:view'],
      educationalConstraints: []
    },
    {
      key: 'type',
      label: 'Type',
      sortable: true,
      filterable: true,
      dataType: 'enum',
      width: '120px',
      requiredPermissions: ['reports:view'],
      educationalConstraints: []
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      filterable: true,
      dataType: 'enum',
      width: '100px',
      requiredPermissions: ['reports:view'],
      educationalConstraints: []
    },
    {
      key: 'createdBy',
      label: 'Created By',
      sortable: true,
      filterable: true,
      dataType: 'text',
      width: '150px',
      requiredPermissions: ['reports:view'],
      educationalConstraints: [],
      sensitive: educationalContext.complianceMode === 'strict'
    },
    {
      key: 'createdAt',
      label: 'Created Date',
      sortable: true,
      filterable: true,
      dataType: 'date',
      width: '130px',
      requiredPermissions: ['reports:view'],
      educationalConstraints: []
    },
    {
      key: 'updatedAt',
      label: 'Last Updated',
      sortable: true,
      filterable: true,
      dataType: 'date',
      width: '130px',
      requiredPermissions: ['reports:view'],
      educationalConstraints: []
    }
  ];

  // Add conditional columns based on permissions and educational context
  if (permissions.includes('reports:manage') && !isOffline) {
    columns.push({
      key: 'syncStatus',
      label: 'Sync Status',
      sortable: false,
      filterable: true,
      dataType: 'enum',
      width: '100px',
      requiredPermissions: ['reports:manage'],
      educationalConstraints: []
    });
  }

  return columns;
}

/**
 * Generates contextual action buttons for report rows with role-based permissions,
 * educational compliance validation, and offline-first support
 */
function generateReportActions(
  report: Report,
  userRole: string,
  permissions: any,
  isOffline: boolean,
  educationalContext: EducationalContext
): RowAction[] {
  const actions: RowAction[] = [];

  // View action - available to all users with view permission
  if (permissions.includes('reports:view')) {
    actions.push({
      id: 'view',
      label: 'View Report',
      icon: <span>👁️</span>,
      variant: 'primary',
      isVisible: () => true,
      isDisabled: () => false,
      requiredPermissions: ['reports:view'],
      educationalConstraints: []
    });
  }

  // Edit action - available to report creators and administrators
  if (permissions.includes('reports:edit') && 
      (report.createdBy === userRole || CUSTOM_REPORT_PERMISSIONS.edit.includes(userRole))) {
    actions.push({
      id: 'edit',
      label: 'Edit Report',
      icon: <span>✏️</span>,
      variant: 'secondary',
      isVisible: () => report.status !== ReportStatus.GENERATING,
      isDisabled: () => report.status === ReportStatus.GENERATING,
      requiredPermissions: ['reports:edit'],
      educationalConstraints: [
        {
          type: 'FERPA',
          description: 'Educational record modification requires legitimate interest',
          validator: (data: any, role: string) => CUSTOM_REPORT_PERMISSIONS.edit.includes(role),
          priority: 'high'
        }
      ]
    });
  }

  // Export action - available based on role and report completion
  if (permissions.includes('reports:export') && report.status === ReportStatus.COMPLETED) {
    actions.push({
      id: 'export',
      label: 'Export Report',
      icon: <span>📄</span>,
      variant: 'secondary',
      isVisible: () => report.status === ReportStatus.COMPLETED,
      isDisabled: () => isOffline && educationalContext.complianceMode === 'strict',
      requiredPermissions: ['reports:export'],
      educationalConstraints: [
        {
          type: 'FERPA',
          description: 'Data export requires educational compliance validation',
          validator: (data: any, role: string) => CUSTOM_REPORT_PERMISSIONS.export.includes(role),
          priority: 'critical'
        }
      ]
    });
  }

  // Generate action - available for draft reports
  if (permissions.includes('reports:generate') && report.status === ReportStatus.DRAFT) {
    actions.push({
      id: 'generate',
      label: 'Generate Report',
      icon: <span>▶️</span>,
      variant: 'primary',
      isVisible: () => report.status === ReportStatus.DRAFT,
      isDisabled: () => false,
      requiredPermissions: ['reports:generate'],
      educationalConstraints: []
    });
  }

  // Delete action - available to creators and administrators with confirmation
  if (permissions.includes('reports:delete') && 
      (report.createdBy === userRole || CUSTOM_REPORT_PERMISSIONS.delete.includes(userRole))) {
    actions.push({
      id: 'delete',
      label: 'Delete Report',
      icon: <span>🗑️</span>,
      variant: 'destructive',
      isVisible: () => true,
      isDisabled: () => report.status === ReportStatus.GENERATING,
      requiredPermissions: ['reports:delete'],
      educationalConstraints: [
        {
          type: 'FERPA',
          description: 'Educational record deletion requires compliance validation',
          validator: (data: any, role: string) => CUSTOM_REPORT_PERMISSIONS.delete.includes(role),
          priority: 'critical'
        }
      ]
    });
  }

  return actions;
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Comprehensive CustomReports component providing complete interface for managing
 * custom educational reports with offline-first functionality, educational compliance,
 * and advanced data management capabilities
 */
export const CustomReports = memo<CustomReportsProps>(({
  className,
  educationalContext,
  showCreateButton = true,
  enableBulkActions = true,
  enableSearch = true,
  enableFiltering = true,
  enableExport = true,
  onReportCreated,
  onReportUpdated,
  onReportDeleted,
  onReportGenerated,
  initialFilters,
  pageSize = REPORTS_PER_PAGE,
  maxReports,
  complianceMode = 'standard',
  offlineCapable = true,
  showOfflineIndicator = true,
  accessibilityLabel = 'Custom Reports Management',
  testId = 'custom-reports'
}) => {
  // Authentication and permission management with educational context
  const { user, hasPermission, hasRole } = useAuth();
  const { checkPermission, checkDataAccess } = usePermissions();
  
  // Offline status monitoring for adaptive functionality
  const { isOffline, syncStatus, lastSyncTime } = useOfflineStatus();

  // Component state management for comprehensive functionality
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Search and filtering state with educational context
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<ReportFilters>(initialFilters || {});
  const [sortConfig, setSortConfig] = useState<ReportSortOption[]>([
    { field: 'updatedAt', direction: 'desc', priority: 1 }
  ]);
  
  // Pagination state with performance optimization
  const [currentPage, setCurrentPage] = useState(1);
  const [totalReports, setTotalReports] = useState(0);
  
  // Modal state management for user interactions
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  
  // Selection state for bulk operations
  const [selectedReportIds, setSelectedReportIds] = useState<string[]>([]);
  
  // Auto-refresh timer for real-time updates
  const [lastRefresh, setLastRefresh] = useState(Date.now());

  // =============================================================================
  // COMPUTED VALUES AND MEMOIZED FUNCTIONS
  // =============================================================================

  // Memoized permission checks for performance optimization
  const permissions = useMemo(() => ({
    canCreate: hasPermission('reports', 'create') && CUSTOM_REPORT_PERMISSIONS.create.includes(user?.role || ''),
    canEdit: hasPermission('reports', 'edit'),
    canDelete: hasPermission('reports', 'delete'),
    canView: hasPermission('reports', 'view'),
    canExport: hasPermission('reports', 'export') && CUSTOM_REPORT_PERMISSIONS.export.includes(user?.role || ''),
    canBulkSelect: hasPermission('reports', 'bulk_operations')
  }), [hasPermission, user?.role]);

  // Memoized table columns configuration with educational context
  const tableColumns = useMemo(() => 
    getTableColumns(user?.role || '', isOffline, Object.keys(permissions), educationalContext),
    [user?.role, isOffline, permissions, educationalContext]
  );

  // Memoized bulk actions configuration with compliance validation
  const bulkActions = useMemo((): BulkAction[] => {
    const actions: BulkAction[] = [];

    if (enableBulkActions && permissions.canDelete) {
      actions.push({
        id: 'bulk-delete',
        label: 'Delete Selected',
        icon: <span>🗑️</span>,
        variant: 'destructive',
        requiresConfirmation: true,
        confirmationMessage: 'Are you sure you want to delete the selected reports? This action cannot be undone and requires educational compliance validation.',
        requiredPermissions: ['reports:delete'],
        educationalConstraints: [
          {
            type: 'FERPA',
            description: 'Bulk deletion requires administrative approval for educational records',
            validator: (data: any, role: string) => CUSTOM_REPORT_PERMISSIONS.delete.includes(role),
            priority: 'critical'
          }
        ]
      });
    }

    if (enableBulkActions && permissions.canExport) {
      actions.push({
        id: 'bulk-export',
        label: 'Export Selected',
        icon: <span>📄</span>,
        variant: 'secondary',
        requiresConfirmation: true,
        confirmationMessage: 'Export selected reports with educational compliance protection?',
        requiredPermissions: ['reports:export'],
        educationalConstraints: [
          {
            type: 'FERPA',
            description: 'Bulk export requires data protection compliance',
            validator: (data: any, role: string) => CUSTOM_REPORT_PERMISSIONS.export.includes(role),
            priority: 'high'
          }
        ]
      });
    }

    return actions;
  }, [enableBulkActions, permissions.canDelete, permissions.canExport]);

  // Educational data context for table component
  const educationalDataContext: EducationalDataContext = useMemo(() => ({
    dataType: 'reports',
    schoolId: educationalContext.schoolId,
    academicYear: educationalContext.academicYear,
    complianceRequirements: educationalContext.complianceRequirements,
    userRole: user?.role || '',
    accessLevel: permissions.canEdit ? 'write' : 'read'
  }), [educationalContext, user?.role, permissions.canEdit]);

  // =============================================================================
  // EVENT HANDLERS AND OPERATIONS
  // =============================================================================

  /**
   * Loads custom reports with role-based filtering, educational compliance,
   * and offline-first data access from IndexedDB
   */
  const loadCustomReports = useCallback(async (
    searchQuery?: string,
    filterConfig?: ReportFilters,
    sortOptions?: ReportSortOption[],
    page: number = 1,
    size: number = pageSize
  ) => {
    try {
      setIsLoading(true);
      setError(null);

      // Validate user permissions for accessing custom reports
      if (!permissions.canView) {
        throw new Error('Insufficient permissions to view custom reports');
      }

      // Build query parameters with educational context and compliance
      const queryParams = {
        schoolId: educationalContext.schoolId,
        academicYear: educationalContext.academicYear,
        userRole: user?.role || '',
        search: searchQuery || searchTerm,
        filters: filterConfig || filters,
        sort: sortOptions || sortConfig,
        page,
        pageSize: size,
        complianceLevel: educationalContext.complianceRequirements,
        maxReports: maxReports
      };

      // Query reports from service with offline-first access
      const response = await reportService.getUserReports(queryParams);

      // Apply additional FERPA/COPPA compliance filtering
      const filteredReports = response.reports.filter((report: Report) => {
        // Check data access permissions based on user role and report ownership
        if (complianceMode === 'strict') {
          return checkDataAccess('reports', report.id, {
            createdBy: report.createdBy,
            schoolId: report.metadata?.schoolId,
            dataClassification: report.metadata?.compliance?.dataClassification
          });
        }
        return true;
      });

      // Update component state with filtered and sorted reports
      setReports(filteredReports);
      setTotalReports(response.totalCount);
      setLastRefresh(Date.now());

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load custom reports';
      setError(errorMessage);
      handleError(error as Error, {
        context: 'CustomReports.loadCustomReports',
        additionalInfo: {
          schoolId: educationalContext.schoolId,
          userRole: user?.role,
          searchQuery,
          filterConfig
        }
      });
    } finally {
      setIsLoading(false);
    }
  }, [
    searchTerm,
    filters,
    sortConfig,
    pageSize,
    permissions.canView,
    educationalContext,
    user?.role,
    maxReports,
    complianceMode,
    checkDataAccess
  ]);

  /**
   * Initiates custom report creation workflow with educational context
   * and user permissions validation
   */
  const handleCreateReport = useCallback(() => {
    // Validate user permissions for creating custom reports
    if (!permissions.canCreate) {
      setError('You do not have permission to create custom reports');
      return;
    }

    // Check offline status and inform user of capabilities
    if (isOffline && !offlineCapable) {
      setError('Report creation is not available while offline');
      return;
    }

    // Open report builder modal with educational context
    setSelectedReport(null);
    setIsCreateModalOpen(true);

    // Track report creation initiation for educational analytics
    if (window.gtag) {
      window.gtag('event', 'report_creation_initiated', {
        event_category: 'reports',
        school_id: educationalContext.schoolId,
        user_role: user?.role,
        is_offline: isOffline
      });
    }
  }, [permissions.canCreate, isOffline, offlineCapable, educationalContext.schoolId, user?.role]);

  /**
   * Opens existing report in ReportBuilder for editing with permission validation
   * and educational compliance checks
   */
  const handleEditReport = useCallback((report: Report) => {
    // Validate user permissions for editing the specific report
    const canEditReport = permissions.canEdit && 
      (report.createdBy === user?.id || CUSTOM_REPORT_PERMISSIONS.edit.includes(user?.role || ''));

    if (!canEditReport) {
      setError('You do not have permission to edit this report');
      return;
    }

    // Check report status for editability
    if (report.status === ReportStatus.GENERATING) {
      setError('Cannot edit report while it is being generated');
      return;
    }

    // Apply educational compliance checks
    if (complianceMode === 'strict' && report.metadata?.compliance?.dataClassification === 'RESTRICTED') {
      if (!CUSTOM_REPORT_PERMISSIONS.edit.includes(user?.role || '')) {
        setError('Insufficient permissions to edit restricted educational data');
        return;
      }
    }

    // Set selected report and open edit modal
    setSelectedReport(report);
    setIsEditModalOpen(true);

    // Track report edit initiation for audit trail
    if (window.gtag) {
      window.gtag('event', 'report_edit_initiated', {
        event_category: 'reports',
        report_id: report.id,
        report_type: report.type,
        school_id: educationalContext.schoolId,
        user_role: user?.role
      });
    }
  }, [permissions.canEdit, user?.id, user?.role, complianceMode, educationalContext.schoolId]);

  /**
   * Manages custom report deletion with confirmation, permission validation,
   * and educational audit trail compliance
   */
  const handleDeleteReport = useCallback(async (reportId: string, report?: Report) => {
    try {
      const reportToDelete = report || reports.find(r => r.id === reportId);
      if (!reportToDelete) {
        throw new Error('Report not found');
      }

      // Validate user permissions for deleting the specific report
      const canDeleteReport = permissions.canDelete && 
        (reportToDelete.createdBy === user?.id || CUSTOM_REPORT_PERMISSIONS.delete.includes(user?.role || ''));

      if (!canDeleteReport) {
        throw new Error('You do not have permission to delete this report');
      }

      // Display confirmation dialog with compliance information
      const confirmed = window.confirm(
        `Are you sure you want to delete "${reportToDelete.title}"?\n\n` +
        'This action cannot be undone and will be logged for educational compliance audit purposes.\n\n' +
        (reportToDelete.metadata?.compliance?.auditRequired ? 
          'Note: This report deletion requires audit trail documentation.' : '')
      );

      if (!confirmed) return;

      // Check for dependencies and scheduled operations
      const dependencies = await reportService.checkReportDependencies(reportId);
      if (dependencies.hasDependencies && dependencies.dependencies.length > 0) {
        const confirmCascade = window.confirm(
          `This report has ${dependencies.dependencies.length} dependent items. ` +
          'Deleting it will affect: ' + dependencies.dependencies.join(', ') + 
          '\n\nContinue with deletion?'
        );
        if (!confirmCascade) return;
      }

      // Execute deletion with audit logging
      await reportService.deleteReport(reportId, {
        reason: 'User requested deletion',
        cascadeDelete: dependencies.hasDependencies,
        auditContext: {
          userId: user?.id,
          userRole: user?.role,
          schoolId: educationalContext.schoolId,
          timestamp: new Date().toISOString(),
          complianceLevel: complianceMode
        }
      });

      // Update local state
      setReports(prev => prev.filter(r => r.id !== reportId));
      setSelectedReportIds(prev => prev.filter(id => id !== reportId));
      setTotalReports(prev => Math.max(0, prev - 1));

      // Notify parent component
      onReportDeleted?.(reportId);

      // Display success message
      if (window.alert) {
        window.alert(`Report "${reportToDelete.title}" has been successfully deleted.`);
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete report';
      setError(errorMessage);
      handleError(error as Error, {
        context: 'CustomReports.handleDeleteReport',
        additionalInfo: {
          reportId,
          schoolId: educationalContext.schoolId,
          userRole: user?.role
        }
      });
    }
  }, [reports, permissions.canDelete, user?.id, user?.role, complianceMode, educationalContext.schoolId, onReportDeleted]);

  /**
   * Processes bulk operations with confirmation, permission validation,
   * and educational compliance requirements
   */
  const handleBulkAction = useCallback(async (actionType: string, selectedIds: string[]) => {
    try {
      if (selectedIds.length === 0) {
        setError('No reports selected for bulk operation');
        return;
      }

      // Validate bulk operation permissions
      if (!permissions.canBulkSelect) {
        throw new Error('You do not have permission for bulk operations');
      }

      // Get selected reports for validation
      const selectedReports = reports.filter(r => selectedIds.includes(r.id));
      
      // Apply educational compliance validation
      for (const report of selectedReports) {
        if (complianceMode === 'strict' && report.metadata?.compliance?.dataClassification === 'RESTRICTED') {
          const hasPermission = CUSTOM_REPORT_PERMISSIONS[actionType as keyof typeof CUSTOM_REPORT_PERMISSIONS]
            ?.includes(user?.role || '');
          if (!hasPermission) {
            throw new Error(`Insufficient permissions for bulk ${actionType} on restricted educational data`);
          }
        }
      }

      switch (actionType) {
        case 'bulk-delete':
          // Process bulk deletion with confirmation
          const deleteConfirmed = window.confirm(
            `Delete ${selectedIds.length} selected report(s)?\n\n` +
            'This action cannot be undone and will be logged for compliance audit purposes.'
          );
          
          if (deleteConfirmed) {
            let successCount = 0;
            let errorCount = 0;
            
            for (const reportId of selectedIds) {
              try {
                await reportService.deleteReport(reportId, {
                  reason: 'Bulk deletion operation',
                  auditContext: {
                    userId: user?.id,
                    userRole: user?.role,
                    schoolId: educationalContext.schoolId,
                    operation: 'bulk_delete',
                    timestamp: new Date().toISOString()
                  }
                });
                successCount++;
              } catch (error) {
                errorCount++;
                console.error(`Failed to delete report ${reportId}:`, error);
              }
            }

            // Update UI state
            setReports(prev => prev.filter(r => !selectedIds.includes(r.id)));
            setSelectedReportIds([]);
            setTotalReports(prev => Math.max(0, prev - successCount));

            // Show operation summary
            if (window.alert) {
              window.alert(
                `Bulk deletion completed.\n` +
                `Successfully deleted: ${successCount} report(s)\n` +
                (errorCount > 0 ? `Failed to delete: ${errorCount} report(s)` : '')
              );
            }
          }
          break;

        case 'bulk-export':
          // Process bulk export with compliance protection
          const exportConfirmed = window.confirm(
            `Export ${selectedIds.length} selected report(s) with educational compliance protection?`
          );
          
          if (exportConfirmed) {
            setSelectedReport({ id: 'bulk-export', title: 'Bulk Export' } as Report);
            setIsExportModalOpen(true);
          }
          break;

        default:
          throw new Error(`Unknown bulk action: ${actionType}`);
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Bulk operation failed';
      setError(errorMessage);
      handleError(error as Error, {
        context: 'CustomReports.handleBulkAction',
        additionalInfo: {
          actionType,
          selectedIds,
          schoolId: educationalContext.schoolId,
          userRole: user?.role
        }
      });
    }
  }, [
    reports,
    permissions.canBulkSelect,
    complianceMode,
    user?.id,
    user?.role,
    educationalContext.schoolId
  ]);

  /**
   * Triggers custom report generation with real-time progress tracking
   * and educational compliance validation
   */
  const handleReportGeneration = useCallback(async (report: Report) => {
    try {
      if (!permissions.canView) {
        throw new Error('Insufficient permissions to generate reports');
      }

      if (report.status !== ReportStatus.DRAFT) {
        throw new Error('Only draft reports can be generated');
      }

      // Update report status to generating
      const updatedReport = { ...report, status: ReportStatus.GENERATING };
      setReports(prev => prev.map(r => r.id === report.id ? updatedReport : r));

      // Generate report with educational context and compliance
      const result = await reportService.generateReport(report.id, {
        educationalContext: {
          schoolId: educationalContext.schoolId,
          academicYear: educationalContext.academicYear,
          complianceLevel: complianceMode,
          auditRequired: true
        },
        complianceMode,
        auditTrail: {
          userId: user?.id,
          userRole: user?.role,
          timestamp: new Date().toISOString(),
          operation: 'report_generation'
        }
      });

      // Update report status to completed
      const completedReport = { 
        ...report, 
        status: ReportStatus.COMPLETED,
        updatedAt: Date.now()
      };
      setReports(prev => prev.map(r => r.id === report.id ? completedReport : r));

      // Notify parent component
      onReportGenerated?.(completedReport, result);

      // Show success message
      if (window.alert) {
        window.alert(`Report "${report.title}" has been successfully generated.`);
      }

    } catch (error) {
      // Update report status to failed
      const failedReport = { 
        ...report, 
        status: ReportStatus.FAILED,
        updatedAt: Date.now()
      };
      setReports(prev => prev.map(r => r.id === report.id ? failedReport : r));

      const errorMessage = error instanceof Error ? error.message : 'Report generation failed';
      setError(errorMessage);
      handleError(error as Error, {
        context: 'CustomReports.handleReportGeneration',
        additionalInfo: {
          reportId: report.id,
          reportType: report.type,
          schoolId: educationalContext.schoolId,
          userRole: user?.role
        }
      });
    }
  }, [
    permissions.canView,
    educationalContext,
    complianceMode,
    user?.id,
    user?.role,
    onReportGenerated
  ]);

  /**
   * Implements debounced search functionality with educational context awareness
   * and offline-first search capabilities
   */
  const handleSearch = useCallback((searchQuery: string) => {
    setSearchTerm(searchQuery);
    setCurrentPage(1); // Reset to first page when searching
    
    // Debounce search to prevent excessive API calls
    const timeoutId = setTimeout(() => {
      loadCustomReports(searchQuery, filters, sortConfig, 1, pageSize);
    }, SEARCH_DEBOUNCE_DELAY);

    return () => clearTimeout(timeoutId);
  }, [filters, sortConfig, pageSize, loadCustomReports]);

  /**
   * Manages data table sorting with educational context and persistent preferences
   */
  const handleTableSort = useCallback((columnKey: string, direction: 'asc' | 'desc') => {
    // Validate sorting permissions
    const column = tableColumns.find(col => col.key === columnKey);
    if (!column || !column.sortable) return;

    // Update sort configuration
    const newSortConfig = [{ field: columnKey, direction, priority: 1 }];
    setSortConfig(newSortConfig);
    setCurrentPage(1); // Reset to first page when sorting

    // Persist sort preferences to local storage
    try {
      localStorage.setItem(
        `custom_reports_sort_${educationalContext.schoolId}`,
        JSON.stringify(newSortConfig)
      );
    } catch (error) {
      console.warn('Failed to persist sort preferences:', error);
    }

    // Reload data with new sort configuration
    loadCustomReports(searchTerm, filters, newSortConfig, 1, pageSize);
  }, [tableColumns, educationalContext.schoolId, searchTerm, filters, pageSize, loadCustomReports]);

  /**
   * Handles filter changes with educational context validation
   */
  const handleTableFilter = useCallback((filterConfig: any) => {
    setFilters(filterConfig);
    setCurrentPage(1); // Reset to first page when filtering
    
    // Reload data with new filter configuration
    loadCustomReports(searchTerm, filterConfig, sortConfig, 1, pageSize);
  }, [searchTerm, sortConfig, pageSize, loadCustomReports]);

  /**
   * Handles page changes with validation and focus management
   */
  const handlePageChange = useCallback((newPage: number) => {
    if (newPage < 1 || newPage > Math.ceil(totalReports / pageSize)) return;
    
    setCurrentPage(newPage);
    loadCustomReports(searchTerm, filters, sortConfig, newPage, pageSize);
  }, [totalReports, pageSize, searchTerm, filters, sortConfig, loadCustomReports]);

  /**
   * Handles selection changes for bulk operations
   */
  const handleSelectionChange = useCallback((selectedIds: string[]) => {
    setSelectedReportIds(selectedIds);
  }, []);

  /**
   * Handles row actions (view, edit, delete, etc.)
   */
  const handleRowAction = useCallback(async (actionId: string, rowData: Report) => {
    switch (actionId) {
      case 'view':
        // Implement report viewing logic
        console.log('View report:', rowData.id);
        break;
      case 'edit':
        handleEditReport(rowData);
        break;
      case 'delete':
        await handleDeleteReport(rowData.id, rowData);
        break;
      case 'export':
        setSelectedReport(rowData);
        setIsExportModalOpen(true);
        break;
      case 'generate':
        await handleReportGeneration(rowData);
        break;
      default:
        console.warn('Unknown row action:', actionId);
    }
  }, [handleEditReport, handleDeleteReport, handleReportGeneration]);

  // =============================================================================
  // EFFECTS AND LIFECYCLE
  // =============================================================================

  // Load reports on component mount and dependency changes
  useEffect(() => {
    loadCustomReports();
  }, [loadCustomReports]);

  // Auto-refresh reports periodically when online
  useEffect(() => {
    if (!isOffline) {
      const refreshInterval = setInterval(() => {
        loadCustomReports();
      }, 300000); // Refresh every 5 minutes

      return () => clearInterval(refreshInterval);
    }
  }, [isOffline, loadCustomReports]);

  // Handle report creation completion
  const handleReportCreated = useCallback(async (newReport: Report) => {
    setIsCreateModalOpen(false);
    await loadCustomReports(); // Refresh list
    onReportCreated?.(newReport);
  }, [loadCustomReports, onReportCreated]);

  // Handle report update completion
  const handleReportUpdated = useCallback(async (updatedReport: Report) => {
    setIsEditModalOpen(false);
    setSelectedReport(null);
    await loadCustomReports(); // Refresh list
    onReportUpdated?.(updatedReport);
  }, [loadCustomReports, onReportUpdated]);

  // Handle export completion
  const handleExportComplete = useCallback(() => {
    setIsExportModalOpen(false);
    setSelectedReport(null);
  }, []);

  // Generate row actions for each report
  const generateRowActions = useCallback((report: Report) => {
    return generateReportActions(
      report,
      user?.role || '',
      Object.keys(permissions),
      isOffline,
      educationalContext
    );
  }, [user?.role, permissions, isOffline, educationalContext]);

  // =============================================================================
  // RENDER COMPONENT
  // =============================================================================

  return (
    <Card 
      className={clsx(
        'custom-reports-container',
        'min-h-[600px]',
        className
      )}
      data-testid={testId}
    >
      {/* Header Section */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Custom Reports
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Manage and generate custom educational reports for {educationalContext.academicYear}
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Offline Status Indicator */}
          {showOfflineIndicator && isOffline && (
            <div className="flex items-center gap-2 px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm">
              <span>🔄</span>
              <span>Working Offline</span>
            </div>
          )}

          {/* Last Sync Indicator */}
          {lastSyncTime && (
            <div className="text-xs text-gray-500">
              Last sync: {formatDateTime(new Date(lastSyncTime))}
            </div>
          )}

          {/* Create Report Button */}
          {showCreateButton && permissions.canCreate && (
            <Button
              variant="primary"
              onClick={handleCreateReport}
              disabled={isLoading}
              testId="create-report-button"
            >
              <span className="mr-2">➕</span>
              Create Report
            </Button>
          )}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center text-red-800">
            <span className="mr-2">⚠️</span>
            <span className="font-medium">Error:</span>
          </div>
          <p className="text-red-700 mt-1">{error}</p>
          <button
            onClick={() => setError(null)}
            className="mt-2 text-red-600 hover:text-red-800 text-sm underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Data Table */}
      <DataTable
        data={reports}
        columns={tableColumns}
        loading={isLoading}
        error={error}
        
        // Pagination configuration
        pageSize={pageSize}
        currentPage={currentPage}
        totalItems={totalReports}
        onPageChange={handlePageChange}
        
        // Sorting and filtering
        enableSorting={true}
        enableFiltering={enableFiltering}
        enablePagination={true}
        onSort={handleTableSort}
        onFilter={handleTableFilter}
        
        // Selection and actions
        enableSelection={enableBulkActions}
        selectedRows={selectedReportIds}
        onSelectionChange={handleSelectionChange}
        bulkActions={bulkActions}
        onBulkAction={handleBulkAction}
        rowActions={reports.map(generateRowActions)}
        onRowAction={handleRowAction}
        
        // Export functionality
        enableExport={enableExport}
        
        // Educational context and compliance
        educationalContext={educationalDataContext}
        complianceMode={complianceMode}
        
        // Empty state configuration
        emptyStateMessage="No custom reports found. Create your first report to get started."
        emptyStateIcon={<span className="text-4xl">📊</span>}
        
        // Accessibility and testing
        accessibilityLabel={accessibilityLabel}
        accessibilityDescription="Table displaying custom educational reports with sorting, filtering, and bulk operations"
        testId={`${testId}-table`}
        
        // Display options
        stickyHeader={true}
        virtualScrolling={reports.length > 100}
      />

      {/* Create Report Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create Custom Report"
        size="xl"
        educationalContext={educationalContext}
      >
        <ReportBuilder
          onReportCreate={handleReportCreated}
          onCancel={() => setIsCreateModalOpen(false)}
          educationalContext={educationalContext}
          isEditing={false}
        />
      </Modal>

      {/* Edit Report Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedReport(null);
        }}
        title="Edit Custom Report"
        size="xl"
        educationalContext={educationalContext}
      >
        {selectedReport && (
          <ReportBuilder
            onReportCreate={handleReportUpdated}
            onCancel={() => {
              setIsEditModalOpen(false);
              setSelectedReport(null);
            }}
            initialData={selectedReport}
            educationalContext={educationalContext}
            isEditing={true}
          />
        )}
      </Modal>

      {/* Export Report Modal */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={handleExportComplete}
        title="Export Report"
        size="lg"
        educationalContext={educationalContext}
      >
        {selectedReport && (
          <ReportExport
            report={selectedReport}
            onExportComplete={handleExportComplete}
            educationalContext={{
              schoolId: educationalContext.schoolId,
              academicYear: educationalContext.academicYear,
              complianceLevel: complianceMode,
              userRole: user?.role || ''
            }}
            offlineCapable={offlineCapable}
          />
        )}
      </Modal>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center rounded-lg">
          <LoadingSpinner
            size="lg"
            text="Loading custom reports..."
            educationalContext="report_management"
          />
        </div>
      )}
    </Card>
  );
});

// Set display name for debugging
CustomReports.displayName = 'CustomReports';

// =============================================================================
// EXPORTS
// =============================================================================

export default CustomReports;

export type {
  CustomReportsProps,
  EducationalContext,
  ReportFilters
};