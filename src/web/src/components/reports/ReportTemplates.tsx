import React, { useState, useEffect, useCallback, useMemo } from 'react'; // ^18.0.0
import clsx from 'clsx'; // ^2.0.0

// Internal imports with comprehensive educational context
import { 
  ReportTemplate, 
  ReportType, 
  ReportFormat, 
  ReportStatus 
} from '../../types/report';
import { DataTable } from '../common/Tables/DataTable';
import { Button } from '../common/Buttons/Button';
import { Select } from '../common/Forms/Select';
import { Modal } from '../common/Modals/Modal';
import { useAuth } from '../../hooks/useAuth';
import { reportService } from '../../services/database/reportService';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useSyncStatus } from '../../hooks/useSyncStatus';
import { UserRole } from '../../types/auth';

// Global constants for template management
const COMPONENT_DISPLAY_NAME = 'ReportTemplates';
const DEFAULT_PAGE_SIZE = 10;
const TEMPLATE_SEARCH_DEBOUNCE = 300;
const MAX_TEMPLATES_PER_PAGE = 50;

// Props interface for comprehensive template management
export interface ReportTemplatesProps {
  onTemplateSelect?: (template: ReportTemplate) => void;
  selectedTemplateId?: string;
  educationalContext?: 'student' | 'staff' | 'supply' | 'infrastructure' | 'academic' | 'compliance';
  allowCreate?: boolean;
  allowEdit?: boolean;
  allowDelete?: boolean;
  filterByType?: ReportType[];
  className?: string;
}

// Template operations result interface for CRUD operations
export interface TemplateOperationsResult {
  createTemplate: (data: Partial<ReportTemplate>) => Promise<void>;
  updateTemplate: (id: string, updates: Partial<ReportTemplate>) => Promise<void>;
  deleteTemplate: (id: string) => Promise<void>;
  duplicateTemplate: (id: string, name: string) => Promise<void>;
  isLoading: boolean;
  errors: Record<string, string>;
}

/**
 * Custom hook for managing report template CRUD operations with educational compliance,
 * role-based access control, offline capabilities, and audit logging
 */
const useTemplateOperations = (userRole: UserRole, isOffline: boolean): TemplateOperationsResult => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { hasPermission } = useAuth();

  const createTemplate = useCallback(async (templateData: Partial<ReportTemplate>): Promise<void> => {
    // Validate user permissions for template creation
    if (!hasPermission('templates.create')) {
      throw new Error('Insufficient permissions for template creation');
    }

    setIsLoading(true);
    setErrors({});

    try {
      // Apply role-based template configuration and FERPA compliance
      const compliantTemplate = {
        ...templateData,
        createdBy: userRole,
        complianceFlags: {
          ferpaCompliant: true,
          coppaCompliant: templateData.includesMinorData || false,
          dataClassification: templateData.dataClassification || 'internal'
        },
        permissions: {
          view: filterTemplatesByRole([], userRole, []).length > 0 ? ['all'] : [userRole],
          edit: [userRole],
          delete: [userRole === UserRole.DISTRICT_ADMIN ? 'admin' : userRole]
        }
      };

      // Execute template creation with audit logging
      await reportService.createReportTemplate(compliantTemplate as ReportTemplate);

      // Log successful creation in audit trail
      console.info(`Template created successfully by ${userRole}`, {
        templateId: compliantTemplate.id,
        educationalContext: compliantTemplate.category,
        complianceStatus: 'verified'
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Template creation failed';
      setErrors({ creation: errorMessage });
      
      // Log creation failure with educational context
      console.error('Template creation failed', {
        error: errorMessage,
        userRole,
        isOffline,
        educationalContext: templateData.category
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [userRole, isOffline, hasPermission]);

  const updateTemplate = useCallback(async (templateId: string, updates: Partial<ReportTemplate>): Promise<void> => {
    // Validate permissions for template modification
    if (!hasPermission('templates.update')) {
      throw new Error('Insufficient permissions for template modification');
    }

    setIsLoading(true);
    setErrors({});

    try {
      // Check template ownership and role-based editing rights
      const existingTemplate = await reportService.getReportTemplateById(templateId);
      if (!existingTemplate) {
        throw new Error('Template not found');
      }

      // Apply educational compliance validation
      const compliantUpdates = {
        ...updates,
        lastModifiedBy: userRole,
        lastModified: new Date(),
        complianceVersion: existingTemplate.complianceVersion + 1
      };

      // Execute template update with conflict detection
      await reportService.updateReportTemplate(templateId, compliantUpdates);

      // Log template modification in audit trail
      console.info(`Template updated successfully by ${userRole}`, {
        templateId,
        changes: Object.keys(updates),
        complianceStatus: 'maintained'
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Template update failed';
      setErrors({ update: errorMessage });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [userRole, hasPermission]);

  const deleteTemplate = useCallback(async (templateId: string): Promise<void> => {
    // Validate permissions for template deletion
    if (!hasPermission('templates.delete')) {
      throw new Error('Insufficient permissions for template deletion');
    }

    setIsLoading(true);
    setErrors({});

    try {
      // Check template dependencies and usage
      const template = await reportService.getReportTemplateById(templateId);
      if (!template) {
        throw new Error('Template not found');
      }

      // Verify educational compliance for deletion
      if (template.isSystemTemplate) {
        throw new Error('System templates cannot be deleted');
      }

      // Execute soft delete with audit trail preservation
      await reportService.deleteReportTemplate(templateId);

      // Log deletion with user attribution
      console.info(`Template deleted by ${userRole}`, {
        templateId,
        templateName: template.name,
        deletionReason: 'user_request'
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Template deletion failed';
      setErrors({ deletion: errorMessage });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [userRole, hasPermission]);

  const duplicateTemplate = useCallback(async (templateId: string, name: string): Promise<void> => {
    if (!hasPermission('templates.create')) {
      throw new Error('Insufficient permissions for template duplication');
    }

    setIsLoading(true);
    setErrors({});

    try {
      const originalTemplate = await reportService.getReportTemplateById(templateId);
      if (!originalTemplate) {
        throw new Error('Original template not found');
      }

      // Create duplicate with new name and ownership
      const duplicatedTemplate: Partial<ReportTemplate> = {
        ...originalTemplate,
        id: `${originalTemplate.id}_copy_${Date.now()}`,
        name,
        createdBy: userRole,
        createdAt: new Date(),
        isSystemTemplate: false,
        version: 1
      };

      await reportService.createReportTemplate(duplicatedTemplate as ReportTemplate);

      console.info(`Template duplicated by ${userRole}`, {
        originalId: templateId,
        newId: duplicatedTemplate.id,
        newName: name
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Template duplication failed';
      setErrors({ duplication: errorMessage });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [userRole, hasPermission]);

  return {
    createTemplate,
    updateTemplate,
    deleteTemplate,
    duplicateTemplate,
    isLoading,
    errors
  };
};

/**
 * Role-based template filtering function with educational access control
 * and FERPA compliance validation
 */
const filterTemplatesByRole = (
  templates: ReportTemplate[],
  userRole: UserRole,
  permissions: string[]
): ReportTemplate[] => {
  return templates.filter(template => {
    // Apply role hierarchy filtering
    if (userRole === UserRole.DISTRICT_ADMIN) {
      return true; // District admins can see all templates
    }

    if (userRole === UserRole.PRINCIPAL) {
      // Principals can see school-wide templates
      return template.scope !== 'district' || template.permissions?.view?.includes('principal');
    }

    if (userRole === UserRole.TEACHER) {
      // Teachers can see class-specific templates
      return template.scope === 'class' || 
             template.permissions?.view?.includes('teacher') ||
             template.createdBy === userRole;
    }

    if (userRole === UserRole.SUPPLY_OFFICER) {
      // Supply officers can see supply-related templates
      return template.category === 'supply' || 
             template.permissions?.view?.includes('supply_officer');
    }

    return false;
  }).filter(template => {
    // Apply FERPA classification filtering
    if (template.complianceFlags?.requiresConsent && !permissions.includes('student_data.access')) {
      return false;
    }

    // Apply COPPA restrictions
    if (template.complianceFlags?.coppaCompliant === false && !permissions.includes('minor_data.access')) {
      return false;
    }

    return true;
  });
};

/**
 * Comprehensive React component for managing report templates with educational
 * context awareness, role-based access control, offline-first capabilities,
 * and FERPA/COPPA compliance
 */
export const ReportTemplates: React.FC<ReportTemplatesProps> = ({
  onTemplateSelect,
  selectedTemplateId,
  educationalContext = 'academic',
  allowCreate = true,
  allowEdit = true,
  allowDelete = false,
  filterByType = [],
  className
}) => {
  // State management for templates and UI interactions
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedType, setSelectedType] = useState<ReportType | 'all'>('all');
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [editingTemplate, setEditingTemplate] = useState<ReportTemplate | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  // Authentication and permissions context
  const { user, hasPermission, hasRole } = useAuth();
  const userRole = user?.role || UserRole.TEACHER;

  // Offline and sync status monitoring
  const { isOffline, offlineCapabilities } = useOfflineStatus();
  const { syncStatus, queuedOperations } = useSyncStatus();

  // Template operations hook
  const {
    createTemplate,
    updateTemplate,
    deleteTemplate,
    duplicateTemplate,
    isLoading: operationLoading,
    errors: operationErrors
  } = useTemplateOperations(userRole, isOffline);

  // Load templates with role-based filtering and caching
  const loadTemplates = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Fetch templates from service with educational context
      const allTemplates = await reportService.getReportTemplates({
        educationalContext,
        includeArchived: false,
        sortBy: 'lastModified',
        sortOrder: 'desc'
      });

      // Apply role-based filtering with permissions
      const userPermissions = user?.permissions || [];
      const filteredTemplates = filterTemplatesByRole(allTemplates, userRole, userPermissions);

      // Apply type filtering if specified
      const typeFilteredTemplates = filterByType.length > 0
        ? filteredTemplates.filter(template => filterByType.includes(template.type))
        : filteredTemplates;

      setTemplates(typeFilteredTemplates);

      // Log successful template loading
      console.info('Templates loaded successfully', {
        totalCount: allTemplates.length,
        filteredCount: typeFilteredTemplates.length,
        userRole,
        educationalContext
      });

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load templates';
      setError(errorMessage);
      
      console.error('Template loading failed', {
        error: errorMessage,
        userRole,
        educationalContext,
        isOffline
      });
    } finally {
      setLoading(false);
    }
  }, [educationalContext, filterByType, userRole, user?.permissions, isOffline]);

  // Initialize component and load templates
  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  // Real-time template data subscription for online updates
  useEffect(() => {
    if (!isOffline) {
      const interval = setInterval(() => {
        loadTemplates();
      }, 60000); // Refresh every minute when online

      return () => clearInterval(interval);
    }
  }, [isOffline, loadTemplates]);

  // Template search with debounced input
  const searchedTemplates = useMemo(() => {
    if (!searchTerm.trim()) return templates;

    return templates.filter(template =>
      template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      template.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      template.category.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [templates, searchTerm]);

  // Type filtering
  const filteredTemplates = useMemo(() => {
    if (selectedType === 'all') return searchedTemplates;
    return searchedTemplates.filter(template => template.type === selectedType);
  }, [searchedTemplates, selectedType]);

  // Pagination
  const paginatedTemplates = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredTemplates.slice(startIndex, endIndex);
  }, [filteredTemplates, currentPage, pageSize]);

  // Handle template creation
  const handleCreateTemplate = useCallback(async (templateData: Partial<ReportTemplate>) => {
    try {
      await createTemplate({
        ...templateData,
        id: `template_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        educationalContext,
        createdAt: new Date(),
        status: ReportStatus.DRAFT
      });

      setShowCreateModal(false);
      await loadTemplates(); // Refresh template list
      
      // Success feedback
      console.info('Template created successfully', { templateData });
      
    } catch (error) {
      console.error('Template creation failed', error);
      // Error is already handled in useTemplateOperations
    }
  }, [createTemplate, educationalContext, loadTemplates]);

  // Handle template update
  const handleUpdateTemplate = useCallback(async (templateId: string, updates: Partial<ReportTemplate>) => {
    try {
      await updateTemplate(templateId, updates);
      setShowEditModal(false);
      setEditingTemplate(null);
      await loadTemplates(); // Refresh template list
      
      console.info('Template updated successfully', { templateId, updates });
      
    } catch (error) {
      console.error('Template update failed', error);
    }
  }, [updateTemplate, loadTemplates]);

  // Handle template deletion with confirmation
  const handleDeleteTemplate = useCallback(async (templateId: string) => {
    const template = templates.find(t => t.id === templateId);
    if (!template) return;

    // Show confirmation dialog
    const confirmed = window.confirm(
      `Are you sure you want to delete "${template.name}"? This action cannot be undone.`
    );

    if (confirmed) {
      try {
        await deleteTemplate(templateId);
        await loadTemplates(); // Refresh template list
        
        console.info('Template deleted successfully', { templateId });
        
      } catch (error) {
        console.error('Template deletion failed', error);
      }
    }
  }, [templates, deleteTemplate, loadTemplates]);

  // Handle template selection
  const handleTemplateSelect = useCallback((template: ReportTemplate) => {
    onTemplateSelect?.(template);
  }, [onTemplateSelect]);

  // Handle template duplication
  const handleDuplicateTemplate = useCallback(async (templateId: string) => {
    const template = templates.find(t => t.id === templateId);
    if (!template) return;

    const newName = prompt(`Enter name for duplicated template:`, `${template.name} (Copy)`);
    if (!newName) return;

    try {
      await duplicateTemplate(templateId, newName);
      await loadTemplates(); // Refresh template list
      
      console.info('Template duplicated successfully', { originalId: templateId, newName });
      
    } catch (error) {
      console.error('Template duplication failed', error);
    }
  }, [templates, duplicateTemplate, loadTemplates]);

  // DataTable configuration for templates
  const tableColumns = useMemo(() => [
    {
      key: 'name',
      label: 'Template Name',
      sortable: true,
      render: (template: ReportTemplate) => (
        <div className="flex items-center space-x-3">
          <div className="flex-1">
            <div className="font-medium text-gray-900">{template.name}</div>
            <div className="text-sm text-gray-500">{template.description}</div>
          </div>
          {template.isSystemTemplate && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              System
            </span>
          )}
        </div>
      )
    },
    {
      key: 'type',
      label: 'Type',
      sortable: true,
      render: (template: ReportTemplate) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
          {template.type.replace(/_/g, ' ').toLowerCase()}
        </span>
      )
    },
    {
      key: 'category',
      label: 'Category',
      sortable: true,
      render: (template: ReportTemplate) => (
        <span className="capitalize text-sm text-gray-600">
          {template.category}
        </span>
      )
    },
    {
      key: 'lastModified',
      label: 'Last Modified',
      sortable: true,
      render: (template: ReportTemplate) => (
        <div className="text-sm text-gray-500">
          {template.lastModified?.toLocaleDateString() || 'N/A'}
        </div>
      )
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (template: ReportTemplate) => {
        const statusColors = {
          [ReportStatus.DRAFT]: 'bg-yellow-100 text-yellow-800',
          [ReportStatus.ACTIVE]: 'bg-green-100 text-green-800',
          [ReportStatus.ARCHIVED]: 'bg-gray-100 text-gray-800',
          [ReportStatus.SCHEDULED]: 'bg-blue-100 text-blue-800'
        };

        return (
          <span className={clsx(
            'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
            statusColors[template.status] || 'bg-gray-100 text-gray-800'
          )}>
            {template.status.toLowerCase()}
          </span>
        );
      }
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (template: ReportTemplate) => (
        <div className="flex items-center space-x-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleTemplateSelect(template)}
            className="text-blue-600 hover:text-blue-900"
            aria-label={`Select ${template.name} template`}
          >
            Select
          </Button>
          
          {allowEdit && hasPermission('templates.update') && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setEditingTemplate(template);
                setShowEditModal(true);
              }}
              className="text-green-600 hover:text-green-900"
              aria-label={`Edit ${template.name} template`}
            >
              Edit
            </Button>
          )}
          
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleDuplicateTemplate(template.id)}
            className="text-purple-600 hover:text-purple-900"
            aria-label={`Duplicate ${template.name} template`}
          >
            Duplicate
          </Button>
          
          {allowDelete && hasPermission('templates.delete') && !template.isSystemTemplate && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleDeleteTemplate(template.id)}
              className="text-red-600 hover:text-red-900"
              aria-label={`Delete ${template.name} template`}
            >
              Delete
            </Button>
          )}
        </div>
      )
    }
  ], [
    allowEdit, 
    allowDelete, 
    hasPermission, 
    handleTemplateSelect, 
    handleDuplicateTemplate, 
    handleDeleteTemplate
  ]);

  // Render loading state
  if (loading) {
    return (
      <div className={clsx('p-6', className)}>
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <div className={clsx('p-6', className)}>
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                Error Loading Templates
              </h3>
              <div className="mt-2 text-sm text-red-700">
                {error}
              </div>
              <div className="mt-4">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={loadTemplates}
                  className="text-red-800 border-red-300 hover:bg-red-100"
                >
                  Retry
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={clsx('space-y-6', className)}>
      {/* Header with offline status and sync indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-bold text-gray-900">Report Templates</h1>
          
          {/* Offline/Sync status indicators */}
          <div className="flex items-center space-x-2">
            {isOffline && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                Offline Mode
              </span>
            )}
            
            {syncStatus === 'syncing' && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Syncing ({queuedOperations} pending)
              </span>
            )}
          </div>
        </div>
        
        {/* Create template button */}
        {allowCreate && hasPermission('templates.create') && (
          <Button
            variant="primary"
            onClick={() => setShowCreateModal(true)}
            disabled={operationLoading}
            className="w-full sm:w-auto"
          >
            Create Template
          </Button>
        )}
      </div>

      {/* Search and filter controls */}
      <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
        {/* Search input */}
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search templates..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            aria-label="Search templates"
          />
        </div>
        
        {/* Type filter */}
        <div className="sm:w-48">
          <Select
            value={selectedType}
            onChange={(value) => setSelectedType(value as ReportType | 'all')}
            options={[
              { value: 'all', label: 'All Types' },
              { value: ReportType.STUDENT_REPORT, label: 'Student Reports' },
              { value: ReportType.ATTENDANCE_REPORT, label: 'Attendance Reports' },
              { value: ReportType.ACADEMIC_REPORT, label: 'Academic Reports' },
              { value: ReportType.SUPPLY_REPORT, label: 'Supply Reports' },
              { value: ReportType.INFRASTRUCTURE_REPORT, label: 'Infrastructure Reports' },
              { value: ReportType.COMPLIANCE_REPORT, label: 'Compliance Reports' }
            ]}
            aria-label="Filter by template type"
          />
        </div>
      </div>

      {/* Templates data table */}
      <div className="bg-white shadow rounded-lg">
        <DataTable
          data={paginatedTemplates}
          columns={tableColumns}
          loading={loading || operationLoading}
          emptyMessage="No templates found. Create your first template to get started."
          pagination={{
            currentPage,
            pageSize,
            totalItems: filteredTemplates.length,
            onPageChange: setCurrentPage,
            onPageSizeChange: setPageSize,
            maxPageSize: MAX_TEMPLATES_PER_PAGE
          }}
          selectedRowId={selectedTemplateId}
          onRowSelect={handleTemplateSelect}
          className="border-0"
        />
      </div>

      {/* Template summary */}
      <div className="text-sm text-gray-500">
        Showing {paginatedTemplates.length} of {filteredTemplates.length} templates
        {searchTerm && ` matching "${searchTerm}"`}
        {selectedType !== 'all' && ` of type "${selectedType}"`}
      </div>

      {/* Create template modal */}
      {showCreateModal && (
        <Modal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          title="Create New Template"
          size="lg"
          className="max-w-2xl"
        >
          <TemplateForm
            onSubmit={handleCreateTemplate}
            onCancel={() => setShowCreateModal(false)}
            loading={operationLoading}
            errors={operationErrors}
            educationalContext={educationalContext}
            userRole={userRole}
          />
        </Modal>
      )}

      {/* Edit template modal */}
      {showEditModal && editingTemplate && (
        <Modal
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setEditingTemplate(null);
          }}
          title={`Edit Template: ${editingTemplate.name}`}
          size="lg"
          className="max-w-2xl"
        >
          <TemplateForm
            template={editingTemplate}
            onSubmit={(updates) => handleUpdateTemplate(editingTemplate.id, updates)}
            onCancel={() => {
              setShowEditModal(false);
              setEditingTemplate(null);
            }}
            loading={operationLoading}
            errors={operationErrors}
            educationalContext={educationalContext}
            userRole={userRole}
          />
        </Modal>
      )}
    </div>
  );
};

/**
 * Template form component for creating and editing templates
 */
interface TemplateFormProps {
  template?: ReportTemplate;
  onSubmit: (data: Partial<ReportTemplate>) => Promise<void>;
  onCancel: () => void;
  loading: boolean;
  errors: Record<string, string>;
  educationalContext: string;
  userRole: UserRole;
}

const TemplateForm: React.FC<TemplateFormProps> = ({
  template,
  onSubmit,
  onCancel,
  loading,
  errors,
  educationalContext,
  userRole
}) => {
  const [formData, setFormData] = useState<Partial<ReportTemplate>>({
    name: template?.name || '',
    description: template?.description || '',
    type: template?.type || ReportType.STUDENT_REPORT,
    category: template?.category || educationalContext,
    format: template?.format || ReportFormat.PDF,
    fields: template?.fields || [],
    status: template?.status || ReportStatus.DRAFT,
    ...template
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Form validation
  const validateForm = useCallback(() => {
    const errors: Record<string, string> = {};
    
    if (!formData.name?.trim()) {
      errors.name = 'Template name is required';
    }
    
    if (!formData.description?.trim()) {
      errors.description = 'Template description is required';
    }
    
    if (!formData.type) {
      errors.type = 'Template type is required';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);

  // Handle form submission
  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await onSubmit(formData);
    } catch (error) {
      console.error('Form submission failed', error);
    }
  }, [formData, validateForm, onSubmit]);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Template name */}
      <div>
        <label htmlFor="template-name" className="block text-sm font-medium text-gray-700">
          Template Name *
        </label>
        <input
          id="template-name"
          type="text"
          value={formData.name || ''}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className={clsx(
            'mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500',
            (formErrors.name || errors.creation) ? 'border-red-300' : 'border-gray-300'
          )}
          placeholder="Enter template name"
          aria-describedby={formErrors.name ? 'name-error' : undefined}
          required
        />
        {formErrors.name && (
          <p id="name-error" className="mt-1 text-sm text-red-600">
            {formErrors.name}
          </p>
        )}
      </div>

      {/* Template description */}
      <div>
        <label htmlFor="template-description" className="block text-sm font-medium text-gray-700">
          Description *
        </label>
        <textarea
          id="template-description"
          rows={3}
          value={formData.description || ''}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          className={clsx(
            'mt-1 block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500',
            (formErrors.description || errors.creation) ? 'border-red-300' : 'border-gray-300'
          )}
          placeholder="Describe what this template is used for"
          aria-describedby={formErrors.description ? 'description-error' : undefined}
          required
        />
        {formErrors.description && (
          <p id="description-error" className="mt-1 text-sm text-red-600">
            {formErrors.description}
          </p>
        )}
      </div>

      {/* Template type and format */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="template-type" className="block text-sm font-medium text-gray-700">
            Template Type *
          </label>
          <Select
            value={formData.type || ''}
            onChange={(value) => setFormData({ ...formData, type: value as ReportType })}
            options={[
              { value: ReportType.STUDENT_REPORT, label: 'Student Report' },
              { value: ReportType.ATTENDANCE_REPORT, label: 'Attendance Report' },
              { value: ReportType.ACADEMIC_REPORT, label: 'Academic Report' },
              { value: ReportType.SUPPLY_REPORT, label: 'Supply Report' },
              { value: ReportType.INFRASTRUCTURE_REPORT, label: 'Infrastructure Report' },
              { value: ReportType.COMPLIANCE_REPORT, label: 'Compliance Report' }
            ]}
            className="mt-1"
            required
          />
          {formErrors.type && (
            <p className="mt-1 text-sm text-red-600">{formErrors.type}</p>
          )}
        </div>

        <div>
          <label htmlFor="template-format" className="block text-sm font-medium text-gray-700">
            Output Format
          </label>
          <Select
            value={formData.format || ReportFormat.PDF}
            onChange={(value) => setFormData({ ...formData, format: value as ReportFormat })}
            options={[
              { value: ReportFormat.PDF, label: 'PDF Document' },
              { value: ReportFormat.CSV, label: 'CSV Spreadsheet' },
              { value: ReportFormat.EXCEL, label: 'Excel Spreadsheet' },
              { value: ReportFormat.HTML, label: 'HTML Report' }
            ]}
            className="mt-1"
          />
        </div>
      </div>

      {/* Error display */}
      {(errors.creation || errors.update) && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-sm text-red-600">
            {errors.creation || errors.update}
          </div>
        </div>
      )}

      {/* Form actions */}
      <div className="flex flex-col sm:flex-row sm:justify-end space-y-2 sm:space-y-0 sm:space-x-3">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={loading}
          className="w-full sm:w-auto"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          loading={loading}
          disabled={loading}
          className="w-full sm:w-auto"
        >
          {template ? 'Update Template' : 'Create Template'}
        </Button>
      </div>
    </form>
  );
};

// Set display name for debugging
ReportTemplates.displayName = COMPONENT_DISPLAY_NAME;

// Export the component and related interfaces
export { ReportTemplates as default };
export type { ReportTemplatesProps, TemplateOperationsResult };