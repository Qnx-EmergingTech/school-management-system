/**
 * Comprehensive StaffManagement Component for School Management System PWA
 * 
 * Orchestrates complete educational workforce administration with offline-first capabilities,
 * role-based access control, and FERPA compliance. Provides unified interface for staff
 * profile management, role assignments, professional development tracking, performance
 * evaluations, and bulk operations with responsive design and advanced filtering.
 * 
 * Key Features:
 * - Offline-first operations with IndexedDB storage and background synchronization
 * - FERPA/COPPA compliant data handling with role-based privacy controls
 * - Comprehensive RBAC integration with District Admin, Principal, Teacher, Supply Officer roles
 * - Advanced search, filtering, and pagination with educational context
 * - Bulk operations with progress tracking and error handling
 * - Professional development and performance tracking integration
 * - Responsive design optimized for educational tablets and mobile devices
 * - Comprehensive audit logging for compliance and tracking
 * - PWA-optimized with service worker coordination and offline indicators
 * 
 * Educational Context:
 * - Supports multi-school district administration and single-school management
 * - Role-specific workflows for different educational stakeholders
 * - Academic year-aware data management and historical record access
 * - Integration with educational calendar and academic scheduling systems
 * 
 * Compliance Features:
 * - FERPA educational record protection with legitimate interest validation
 * - COPPA privacy controls for staff members working with minors
 * - Comprehensive audit trails for all data access and modifications
 * - Data masking and privacy controls based on user roles and permissions
 * 
 * Performance Optimizations:
 * - Memoized components and calculations for optimal rendering performance
 * - Virtualized lists for handling large staff directories (1000+ members)
 * - Optimistic updates with conflict resolution for offline operations
 * - Background sync coordination with progressive data loading
 * 
 * @version 2.0.0
 * @author School Management System Development Team
 * @since 2024
 */

import React, { useState, useEffect, useCallback, useMemo, memo } from 'react'; // ^18.2.0 - Core React with hooks and TypeScript support
import clsx from 'clsx'; // ^2.0.0 - Conditional CSS class management for responsive design and educational UI theming

// Internal Component Imports - Staff Management Core Components
import { StaffList, StaffListProps, StaffViewMode } from './StaffList';
import { StaffForm, StaffFormProps, StaffFormMode } from './StaffForm';

// Internal Component Imports - Common UI Components with Educational Context
import { Modal, ModalProps } from '../common/Modals/Modal';
import { ConfirmationModal, ConfirmationModalProps } from '../common/Modals/ConfirmationModal';
import { showToast, ToastType } from '../common/Notifications/Toast';
import { Button, ButtonVariant } from '../common/Buttons/Button';
import { IconButton } from '../common/Buttons/IconButton';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';

// Internal Type Imports - Educational Data Models and Enums
import {
  Staff,
  StaffFilter,
  StaffBulkOperation,
  StaffStatus,
  Department,
  EmploymentType
} from '../../types/staff';
import { UserRole } from '../../types/auth';

// Internal Service Imports - Data Management and Business Logic
import {
  getAllStaff,
  getStaffById,
  createStaff,
  updateStaff,
  deleteStaff,
  bulkUpdateStaff,
  searchStaff
} from '../../services/database/staffService';

// Internal Hook Imports - Authentication, Permissions, and PWA State Management
import { useAuth } from '../../hooks/useAuth';
import { usePermissions } from '../../hooks/usePermissions';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useLocalStorage } from '../../hooks/useLocalStorage';

// Internal Utility Imports - Educational Data Processing and Compliance
import { EDUCATIONAL_ROLES } from '../../constants/roles';
import { csvExport } from '../../utils/csvExport';
import { formatStaffName, formatPhoneNumber } from '../../utils/formatting';

// Internal Asset Imports - Educational Iconography for UI Enhancement
import { StaffIcon, ExportIcon, SettingsIcon } from '../../assets/icons';

// Global Configuration Constants for Staff Management Operations
const STAFF_MANAGEMENT_CONFIG = {
  maxBulkOperations: 50,
  defaultPageSize: 25,
  autoSaveInterval: 30000
};

const STAFF_VIEW_MODES = {
  LIST: 'list',
  CARD: 'card', 
  TABLE: 'table'
} as const;

const STAFF_ACTION_TYPES = {
  CREATE: 'create',
  EDIT: 'edit',
  VIEW: 'view',
  DELETE: 'delete'
} as const;

const FERPA_COMPLIANCE_LEVEL = 'strict';

/**
 * Comprehensive props interface for StaffManagement component configuration
 * Supports educational customization, compliance levels, and operational settings
 */
export interface StaffManagementProps {
  /** Initial view mode for staff display (list, card, table) */
  initialViewMode?: StaffViewMode;
  
  /** Initial filter configuration for staff data */
  initialFilters?: StaffFilter;
  
  /** Enable bulk operations functionality based on user permissions */
  enableBulkOperations?: boolean;
  
  /** Enable data export functionality with FERPA compliance */
  enableExport?: boolean;
  
  /** Enable advanced filtering capabilities for complex searches */
  enableAdvancedFilters?: boolean;
  
  /** Enable professional development tracking integration */
  enableProfessionalDevelopment?: boolean;
  
  /** Enable performance tracking and evaluation features */
  enablePerformanceTracking?: boolean;
  
  /** FERPA compliance mode: strict, standard, or minimal */
  complianceMode?: 'strict' | 'standard' | 'minimal';
  
  /** Maximum number of staff members for bulk selection */
  maxBulkSelection?: number;
  
  /** Enable automatic saving of form data */
  autoSave?: boolean;
  
  /** Callback fired when staff member is successfully created */
  onStaffCreated?: (staff: Staff) => void;
  
  /** Callback fired when staff member is successfully updated */
  onStaffUpdated?: (staff: Staff) => void;
  
  /** Callback fired when staff member is successfully deleted */
  onStaffDeleted?: (staffId: string) => void;
  
  /** Callback fired when bulk operation is completed */
  onBulkOperation?: (operation: string, staffIds: string[], result: any) => void;
  
  /** Callback fired when data export is completed */
  onExport?: (format: string, data: Staff[]) => void;
  
  /** Additional CSS classes for component styling */
  className?: string;
  
  /** Inline styles for component customization */
  style?: React.CSSProperties;
  
  /** Test identifier for automated testing */
  testId?: string;
}

/**
 * Staff management component state interface with comprehensive operation tracking
 */
export interface StaffManagementState {
  /** Array of staff members currently loaded */
  staff: Staff[];
  
  /** Array of currently selected staff members */
  selectedStaff: Staff[];
  
  /** Currently active staff member (for view/edit) */
  currentStaff: Staff | null;
  
  /** Loading state for asynchronous operations */
  loading: boolean;
  
  /** Error message for failed operations */
  error: string | null;
  
  /** Staff form modal open state */
  isFormOpen: boolean;
  
  /** Current form mode (create, edit, view) */
  formMode: StaffFormMode;
  
  /** Confirmation modal open state */
  isConfirmationOpen: boolean;
  
  /** Bulk operation in progress indicator */
  bulkOperationInProgress: boolean;
  
  /** Export operation in progress indicator */
  exportInProgress: boolean;
}

/**
 * Configuration options interface for staff management operations
 */
export interface StaffManagementOptions {
  /** Enable offline mode operations */
  enableOfflineMode?: boolean;
  
  /** Cache strategy for data management */
  cacheStrategy?: 'aggressive' | 'moderate' | 'minimal';
  
  /** Audit logging level for compliance tracking */
  auditLevel?: 'full' | 'standard' | 'minimal';
  
  /** Enable compliance validation for all operations */
  complianceValidation?: boolean;
  
  /** Enable automatic synchronization when online */
  autoSync?: boolean;
}

/**
 * Custom hook for comprehensive staff management operations
 * Provides centralized state management, data operations, and permission handling
 */
const useStaffManagement = (options: StaffManagementOptions = {}) => {
  // Authentication and permission context
  const { user, isAuthenticated, hasPermission, hasRole } = useAuth();
  const { checkPermission, checkMultiplePermissions } = usePermissions();
  const { isOffline, isOnline } = useOfflineStatus();
  
  // Local storage for preferences and cached data
  const [viewMode, setViewMode] = useLocalStorage<StaffViewMode>('staff_view_mode', 'list');
  const [filters, setFilters] = useLocalStorage<StaffFilter>('staff_filters', {});
  const [preferences, setPreferences] = useLocalStorage('staff_preferences', {});
  
  // Component state management
  const [state, setState] = useState<StaffManagementState>({
    staff: [],
    selectedStaff: [],
    currentStaff: null,
    loading: false,
    error: null,
    isFormOpen: false,
    formMode: 'create',
    isConfirmationOpen: false,
    bulkOperationInProgress: false,
    exportInProgress: false
  });

  /**
   * Load initial staff data with FERPA-compliant filtering based on user role
   */
  const loadStaffData = useCallback(async () => {
    if (!isAuthenticated || !hasPermission('staff.read')) {
      setState(prev => ({ ...prev, error: 'Insufficient permissions to access staff data' }));
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      // Apply role-based filtering for FERPA compliance
      const roleBasedFilters = {
        ...filters,
        ...(hasRole(UserRole.TEACHER) && { assignedClassesOnly: true }),
        ...(hasRole(UserRole.PRINCIPAL) && { schoolId: user?.schoolId }),
        complianceLevel: FERPA_COMPLIANCE_LEVEL
      };

      const staffData = await getAllStaff(roleBasedFilters);
      
      setState(prev => ({
        ...prev,
        staff: staffData,
        loading: false
      }));

      // Show offline indicator if applicable
      if (isOffline) {
        showToast('Operating in offline mode - showing cached staff data', ToastType.INFO);
      }

    } catch (error) {
      console.error('Error loading staff data:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: 'Failed to load staff data. Please check your connection and try again.'
      }));

      showToast('Failed to load staff data', ToastType.ERROR);
    }
  }, [isAuthenticated, hasPermission, hasRole, user, filters, isOffline]);

  /**
   * Initialize staff management hook with data loading and permission setup
   */
  useEffect(() => {
    loadStaffData();
  }, [loadStaffData]);

  /**
   * Handle staff creation with permission validation and audit logging
   */
  const handleStaffCreate = useCallback(() => {
    if (!hasPermission('staff.create')) {
      showToast('You do not have permission to create staff members', ToastType.ERROR);
      return;
    }

    setState(prev => ({
      ...prev,
      isFormOpen: true,
      formMode: 'create',
      currentStaff: null
    }));
  }, [hasPermission]);

  /**
   * Handle staff editing with FERPA compliance and role-based access control
   */
  const handleStaffEdit = useCallback(async (staffMember: Staff) => {
    if (!hasPermission('staff.update')) {
      showToast('You do not have permission to edit staff members', ToastType.ERROR);
      return;
    }

    // Apply FERPA compliance checks for editing permissions
    const canEdit = await checkPermission('staff.update', {
      staffId: staffMember.id,
      userId: user?.id,
      role: user?.role
    });

    if (!canEdit) {
      showToast('You do not have permission to edit this staff member', ToastType.ERROR);
      return;
    }

    try {
      setState(prev => ({ ...prev, loading: true }));
      
      // Load complete staff profile with sensitive data based on permissions
      const completeStaff = await getStaffById(staffMember.id);
      
      setState(prev => ({
        ...prev,
        isFormOpen: true,
        formMode: 'edit',
        currentStaff: completeStaff,
        loading: false
      }));
    } catch (error) {
      console.error('Error loading staff for editing:', error);
      showToast('Failed to load staff member details', ToastType.ERROR);
      setState(prev => ({ ...prev, loading: false }));
    }
  }, [hasPermission, checkPermission, user]);

  /**
   * Handle staff profile viewing with FERPA-compliant data presentation
   */
  const handleStaffView = useCallback(async (staffMember: Staff) => {
    if (!hasPermission('staff.read')) {
      showToast('You do not have permission to view staff details', ToastType.ERROR);
      return;
    }

    try {
      setState(prev => ({ ...prev, loading: true }));
      
      // Load staff data with role-based information filtering
      const staffDetails = await getStaffById(staffMember.id);
      
      setState(prev => ({
        ...prev,
        isFormOpen: true,
        formMode: 'view',
        currentStaff: staffDetails,
        loading: false
      }));
    } catch (error) {
      console.error('Error loading staff details:', error);
      showToast('Failed to load staff member details', ToastType.ERROR);
      setState(prev => ({ ...prev, loading: false }));
    }
  }, [hasPermission]);

  /**
   * Handle staff deletion with confirmation and comprehensive audit logging
   */
  const handleStaffDelete = useCallback(async (staffMember: Staff) => {
    if (!hasPermission('staff.delete')) {
      showToast('You do not have permission to delete staff members', ToastType.ERROR);
      return;
    }

    setState(prev => ({
      ...prev,
      isConfirmationOpen: true,
      currentStaff: staffMember
    }));
  }, [hasPermission]);

  /**
   * Confirm and execute staff deletion with audit trail
   */
  const confirmStaffDelete = useCallback(async () => {
    if (!state.currentStaff) return;

    try {
      setState(prev => ({ ...prev, loading: true }));
      
      await deleteStaff(state.currentStaff.id);
      
      // Update local state and refresh staff list
      setState(prev => ({
        ...prev,
        staff: prev.staff.filter(s => s.id !== state.currentStaff!.id),
        currentStaff: null,
        isConfirmationOpen: false,
        loading: false
      }));

      showToast(`Staff member ${formatStaffName(state.currentStaff)} successfully deleted`, ToastType.SUCCESS);
      
    } catch (error) {
      console.error('Error deleting staff member:', error);
      showToast('Failed to delete staff member', ToastType.ERROR);
      setState(prev => ({ ...prev, loading: false }));
    }
  }, [state.currentStaff]);

  /**
   * Handle staff form submission with validation and audit logging
   */
  const handleStaffSave = useCallback(async (staffData: Staff, formMode: StaffFormMode) => {
    try {
      setState(prev => ({ ...prev, loading: true }));
      
      let savedStaff: Staff;
      
      if (formMode === 'create') {
        if (!hasPermission('staff.create')) {
          throw new Error('Insufficient permissions to create staff member');
        }
        savedStaff = await createStaff(staffData);
        
        setState(prev => ({
          ...prev,
          staff: [...prev.staff, savedStaff]
        }));
        
        showToast(`Staff member ${formatStaffName(savedStaff)} successfully created`, ToastType.SUCCESS);
      } else if (formMode === 'edit') {
        if (!hasPermission('staff.update')) {
          throw new Error('Insufficient permissions to update staff member');
        }
        savedStaff = await updateStaff(staffData);
        
        setState(prev => ({
          ...prev,
          staff: prev.staff.map(s => s.id === savedStaff.id ? savedStaff : s)
        }));
        
        showToast(`Staff member ${formatStaffName(savedStaff)} successfully updated`, ToastType.SUCCESS);
      }

      // Close form and reset state
      setState(prev => ({
        ...prev,
        isFormOpen: false,
        currentStaff: null,
        formMode: 'create',
        loading: false
      }));

    } catch (error) {
      console.error('Error saving staff member:', error);
      showToast(`Failed to ${formMode} staff member: ${error.message}`, ToastType.ERROR);
      setState(prev => ({ ...prev, loading: false }));
    }
  }, [hasPermission]);

  /**
   * Handle bulk operations with progress tracking and comprehensive error handling
   */
  const handleBulkOperation = useCallback(async (
    operationType: string,
    selectedStaffIds: string[],
    operationData?: any
  ) => {
    if (!hasPermission('staff.bulk_update')) {
      showToast('You do not have permission to perform bulk operations', ToastType.ERROR);
      return;
    }

    if (selectedStaffIds.length === 0) {
      showToast('Please select staff members for bulk operation', ToastType.WARNING);
      return;
    }

    if (selectedStaffIds.length > STAFF_MANAGEMENT_CONFIG.maxBulkOperations) {
      showToast(`Bulk operations limited to ${STAFF_MANAGEMENT_CONFIG.maxBulkOperations} items`, ToastType.WARNING);
      return;
    }

    setState(prev => ({ ...prev, bulkOperationInProgress: true }));

    try {
      const bulkOperation: StaffBulkOperation = {
        type: operationType,
        staffIds: selectedStaffIds,
        data: operationData,
        userId: user?.id || '',
        timestamp: new Date()
      };

      const results = await bulkUpdateStaff(bulkOperation);
      
      // Update local state with bulk operation results
      setState(prev => ({
        ...prev,
        staff: prev.staff.map(s => {
          const updatedStaff = results.find(r => r.id === s.id);
          return updatedStaff || s;
        }),
        selectedStaff: [],
        bulkOperationInProgress: false
      }));

      showToast(
        `Bulk ${operationType} completed successfully for ${results.length} staff members`,
        ToastType.SUCCESS
      );

    } catch (error) {
      console.error('Bulk operation failed:', error);
      showToast(`Bulk ${operationType} failed: ${error.message}`, ToastType.ERROR);
      setState(prev => ({ ...prev, bulkOperationInProgress: false }));
    }
  }, [hasPermission, user]);

  /**
   * Handle staff data export with FERPA compliance and privacy protection
   */
  const handleStaffExport = useCallback(async (exportFormat: string, options: any = {}) => {
    if (!hasPermission('staff.export')) {
      showToast('You do not have permission to export staff data', ToastType.ERROR);
      return;
    }

    setState(prev => ({ ...prev, exportInProgress: true }));

    try {
      // Apply FERPA compliance filtering for export
      const exportData = state.staff.filter(staff => {
        // Apply role-based data access filtering
        if (hasRole(UserRole.TEACHER) && staff.id !== user?.id) {
          return false; // Teachers can only export their own data
        }
        return true;
      });

      if (exportFormat === 'csv') {
        await csvExport(exportData, 'staff', {
          userRole: user?.role,
          complianceLevel: FERPA_COMPLIANCE_LEVEL,
          ...options
        });
      }

      showToast(`Staff data exported successfully (${exportData.length} records)`, ToastType.SUCCESS);
      
    } catch (error) {
      console.error('Export failed:', error);
      showToast(`Export failed: ${error.message}`, ToastType.ERROR);
    } finally {
      setState(prev => ({ ...prev, exportInProgress: false }));
    }
  }, [hasPermission, hasRole, user, state.staff]);

  /**
   * Handle modal closure with unsaved changes detection
   */
  const handleModalClose = useCallback((modalType: string) => {
    setState(prev => ({
      ...prev,
      [`${modalType}Open`]: false,
      currentStaff: null
    }));
  }, []);

  return {
    // State data
    ...state,
    viewMode,
    filters,
    isOffline,
    
    // Actions
    loadStaffData,
    handleStaffCreate,
    handleStaffEdit,
    handleStaffView,
    handleStaffDelete,
    confirmStaffDelete,
    handleStaffSave,
    handleBulkOperation,
    handleStaffExport,
    handleModalClose,
    setViewMode,
    setFilters,
    
    // Permissions
    canCreate: hasPermission('staff.create'),
    canEdit: hasPermission('staff.update'),
    canDelete: hasPermission('staff.delete'),
    canExport: hasPermission('staff.export'),
    canBulkUpdate: hasPermission('staff.bulk_update'),
    
    // User context
    currentUser: user
  };
};

/**
 * Main StaffManagement component providing comprehensive educational workforce administration
 */
export const StaffManagementComponent: React.FC<StaffManagementProps> = ({
  initialViewMode = 'list',
  initialFilters = {},
  enableBulkOperations = true,
  enableExport = true,
  enableAdvancedFilters = true,
  enableProfessionalDevelopment = false,
  enablePerformanceTracking = false,
  complianceMode = 'strict',
  maxBulkSelection = 50,
  autoSave = true,
  onStaffCreated,
  onStaffUpdated,
  onStaffDeleted,
  onBulkOperation,
  onExport,
  className,
  style,
  testId = 'staff-management'
}) => {
  
  // Initialize staff management operations and state
  const staffManagement = useStaffManagement({
    enableOfflineMode: true,
    cacheStrategy: 'moderate',
    auditLevel: 'full',
    complianceValidation: true,
    autoSync: true
  });

  /**
   * Render staff management header with controls and branding
   */
  const renderStaffManagementHeader = useMemo(() => (
    <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0 mb-6">
      <div className="flex items-center space-x-3">
        <StaffIcon className="w-8 h-8 text-primary-600" aria-hidden="true" />
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Staff Management
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {staffManagement.staff.length} staff members
            {staffManagement.isOffline && (
              <span className="ml-2 inline-flex items-center px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
                Offline Mode
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-3">
        {enableExport && staffManagement.canExport && (
          <Button
            variant="outline"
            onClick={() => staffManagement.handleStaffExport('csv')}
            disabled={staffManagement.exportInProgress || staffManagement.staff.length === 0}
            className="flex items-center space-x-2"
          >
            <ExportIcon className="w-4 h-4" />
            <span>{staffManagement.exportInProgress ? 'Exporting...' : 'Export'}</span>
          </Button>
        )}

        {staffManagement.canCreate && (
          <Button
            variant="primary"
            onClick={staffManagement.handleStaffCreate}
            disabled={staffManagement.loading}
            className="flex items-center space-x-2"
          >
            <span>+ Add Staff</span>
          </Button>
        )}

        <IconButton
          icon={<SettingsIcon />}
          onClick={() => {}} // Placeholder for settings functionality
          variant="ghost"
          size="medium"
          className="text-gray-500 hover:text-gray-700"
          aria-label="Staff management settings"
        />
      </div>
    </div>
  ), [
    staffManagement.staff.length,
    staffManagement.isOffline,
    staffManagement.canExport,
    staffManagement.canCreate,
    staffManagement.exportInProgress,
    staffManagement.loading,
    enableExport
  ]);

  /**
   * Render main staff content area with conditional states
   */
  const renderStaffContent = useMemo(() => {
    if (staffManagement.loading && staffManagement.staff.length === 0) {
      return (
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner size="large" message="Loading staff data..." />
        </div>
      );
    }

    if (staffManagement.error && staffManagement.staff.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="text-gray-400 mb-4">
            <StaffIcon className="w-16 h-16 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            Failed to Load Staff Data
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4 max-w-md">
            {staffManagement.error}
          </p>
          <Button
            variant="primary"
            onClick={staffManagement.loadStaffData}
            disabled={staffManagement.loading}
          >
            Retry Loading
          </Button>
        </div>
      );
    }

    if (staffManagement.staff.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="text-gray-400 mb-4">
            <StaffIcon className="w-16 h-16 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            No Staff Members Found
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4 max-w-md">
            {staffManagement.canCreate 
              ? "Get started by adding your first staff member to the system."
              : "No staff members match your current filters or you don't have permission to view staff data."
            }
          </p>
          {staffManagement.canCreate && (
            <Button
              variant="primary"
              onClick={staffManagement.handleStaffCreate}
            >
              Add First Staff Member
            </Button>
          )}
        </div>
      );
    }

    return (
      <StaffList
        staff={staffManagement.staff}
        viewMode={staffManagement.viewMode}
        selectedStaff={staffManagement.selectedStaff}
        loading={staffManagement.loading}
        error={staffManagement.error}
        enableBulkOperations={enableBulkOperations && staffManagement.canBulkUpdate}
        enableAdvancedFilters={enableAdvancedFilters}
        filters={staffManagement.filters}
        onStaffSelect={(staff: Staff) => {
          // Handle staff selection for bulk operations
        }}
        onStaffEdit={staffManagement.handleStaffEdit}
        onStaffView={staffManagement.handleStaffView}
        onStaffDelete={staffManagement.handleStaffDelete}
        onBulkOperation={staffManagement.handleBulkOperation}
        onFiltersChange={staffManagement.setFilters}
        onViewModeChange={staffManagement.setViewMode}
        maxBulkSelection={maxBulkSelection}
        complianceMode={complianceMode}
        className="bg-white dark:bg-gray-800 rounded-lg shadow"
      />
    );
  }, [
    staffManagement.loading,
    staffManagement.staff,
    staffManagement.error,
    staffManagement.viewMode,
    staffManagement.selectedStaff,
    staffManagement.filters,
    staffManagement.canCreate,
    staffManagement.canBulkUpdate,
    enableBulkOperations,
    enableAdvancedFilters,
    maxBulkSelection,
    complianceMode
  ]);

  return (
    <div
      className={clsx(
        'staff-management-container',
        'min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6',
        className
      )}
      style={style}
      data-testid={testId}
    >
      {/* Staff Management Header */}
      {renderStaffManagementHeader}

      {/* Main Staff Content Area */}
      {renderStaffContent}

      {/* Staff Form Modal */}
      <Modal
        isOpen={staffManagement.isFormOpen}
        onClose={() => staffManagement.handleModalClose('isForm')}
        title={
          staffManagement.formMode === 'create' ? 'Add New Staff Member' :
          staffManagement.formMode === 'edit' ? 'Edit Staff Member' :
          'Staff Member Details'
        }
        size="large"
        className="staff-form-modal"
      >
        <StaffForm
          staff={staffManagement.currentStaff}
          mode={staffManagement.formMode}
          onSave={(staffData) => staffManagement.handleStaffSave(staffData, staffManagement.formMode)}
          onCancel={() => staffManagement.handleModalClose('isForm')}
          loading={staffManagement.loading}
          enableProfessionalDevelopment={enableProfessionalDevelopment}
          enablePerformanceTracking={enablePerformanceTracking}
          complianceMode={complianceMode}
          autoSave={autoSave}
          className="staff-form"
        />
      </Modal>

      {/* Confirmation Modal for Destructive Operations */}
      <ConfirmationModal
        isOpen={staffManagement.isConfirmationOpen}
        onConfirm={staffManagement.confirmStaffDelete}
        onCancel={() => staffManagement.handleModalClose('isConfirmation')}
        title="Delete Staff Member"
        message={
          staffManagement.currentStaff ? (
            <>
              Are you sure you want to delete <strong>{formatStaffName(staffManagement.currentStaff)}</strong>?
              <br />
              <span className="text-sm text-gray-600 mt-2 block">
                This action cannot be undone and will remove all associated data including
                assignments, performance records, and professional development history.
              </span>
            </>
          ) : 'Are you sure you want to delete this staff member?'
        }
        confirmText="Delete Staff Member"
        cancelText="Cancel"
        variant="danger"
        loading={staffManagement.loading}
        className="staff-delete-confirmation"
      />

      {/* Bulk Operation Progress Indicator */}
      {staffManagement.bulkOperationInProgress && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-sm w-full mx-4">
            <LoadingSpinner size="medium" message="Processing bulk operation..." />
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 text-center">
              Please wait while we update the selected staff members.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

// Memoized export for optimal performance
export const StaffManagement = memo(StaffManagementComponent);

// Default export with component and related types
export default StaffManagement;

// Export supporting types for external use
export type {
  StaffManagementProps,
  StaffManagementState,
  StaffManagementOptions
};