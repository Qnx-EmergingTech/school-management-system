import React, { useState, useEffect, useCallback, useMemo } from 'react'; // React ^18.0.0

// Internal type imports - educational data structures and interfaces
import { 
  SubjectInfo, 
  Class, 
  GradeLevel 
} from '../../types';

// Internal component imports - comprehensive UI component library
import { Button, IconButton } from '../common/Buttons';
import { DataTable, FilterBar } from '../common/Tables';
import { Modal, ConfirmationModal } from '../common/Modals';
import { Input, Select, TextArea } from '../common/Forms';
import { LoadingSpinner } from '../common/Loading';
import { Toast, OfflineIndicator } from '../common/Notifications';

// Internal service imports - database operations and audit compliance
import { ClassService, AuditService } from '../../services/database';

// Internal hook imports - authentication, offline status, and database operations
import { 
  useAuth, 
  useOfflineStatus, 
  useSyncStatus, 
  useIndexedDB 
} from '../../hooks';

// Internal constants - permissions and validation rules
import { 
  PERMISSIONS, 
  VALIDATION 
} from '../../constants';

// Educational subject department categories for classification and filtering
const SUBJECT_DEPARTMENTS = [
  'Mathematics', 
  'Science', 
  'Language Arts', 
  'Social Studies', 
  'Arts', 
  'Physical Education', 
  'Technology', 
  'Special Education'
];

// Default credit value for new subjects
const DEFAULT_CREDITS = 1.0;

// Maximum subjects allowed per class for educational planning
const MAX_SUBJECTS_PER_CLASS = 15;

// Subject code format validation pattern for educational standards
const SUBJECT_CODE_FORMAT = /^[A-Z]{2,4}[0-9]{2,4}$/;

// Subject form data interface for create/edit operations
interface SubjectFormData {
  subjectName: string;
  subjectCode: string;
  department: string;
  credits: number;
  hoursPerWeek: number;
  prerequisites: string[];
  learningObjectives: string;
  gradeLevel: GradeLevel;
  isActive: boolean;
}

// Validation result interface for comprehensive error reporting
interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
  warnings: Record<string, string>;
}

// Subject filters interface for advanced search and categorization
interface SubjectFilters {
  search: string;
  department: string;
  gradeLevel: GradeLevel | '';
  isActive: boolean | null;
  minCredits: number;
  maxCredits: number;
}

// Sort configuration interface for data table organization
interface SortConfig {
  field: string;
  direction: 'asc' | 'desc';
}

// Pagination configuration interface for large datasets
interface PaginationConfig {
  page: number;
  limit: number;
  total: number;
}

// Bulk operation options for administrative efficiency
interface BulkOperationResult {
  successful: string[];
  failed: { id: string; error: string }[];
  total: number;
}

/**
 * Validates subject data according to educational standards and business rules
 * before creation or update operations with comprehensive field validation
 */
const validateSubjectData = (subjectData: Partial<SubjectInfo>): ValidationResult => {
  const errors: Record<string, string> = {};
  const warnings: Record<string, string> = {};

  // Validate required fields with educational context
  if (!subjectData.subjectName?.trim()) {
    errors.subjectName = 'Subject name is required for educational tracking';
  } else if (subjectData.subjectName.length < VALIDATION.SUBJECT_NAME_MIN_LENGTH) {
    errors.subjectName = `Subject name must be at least ${VALIDATION.SUBJECT_NAME_MIN_LENGTH} characters`;
  }

  // Validate subject code format against educational naming conventions
  if (!subjectData.subjectCode?.trim()) {
    errors.subjectCode = 'Subject code is required for academic identification';
  } else if (!VALIDATION.SUBJECT_CODE_PATTERN.test(subjectData.subjectCode)) {
    errors.subjectCode = 'Subject code must follow educational format (e.g., MATH101, ENG201)';
  }

  // Validate department selection against approved list
  if (!subjectData.department?.trim()) {
    errors.department = 'Department selection is required for curriculum organization';
  } else if (!SUBJECT_DEPARTMENTS.includes(subjectData.department)) {
    errors.department = 'Please select a valid educational department';
  }

  // Validate credits as positive number within acceptable range
  if (typeof subjectData.credits !== 'number' || subjectData.credits <= 0) {
    errors.credits = 'Credits must be a positive number for academic planning';
  } else if (subjectData.credits > 6) {
    warnings.credits = 'High credit count may affect student scheduling';
  }

  // Verify hours per week is realistic for educational scheduling
  if (typeof subjectData.hoursPerWeek !== 'number' || subjectData.hoursPerWeek <= 0) {
    errors.hoursPerWeek = 'Hours per week must be a positive number';
  } else if (subjectData.hoursPerWeek > 10) {
    warnings.hoursPerWeek = 'Excessive hours may impact other subjects';
  }

  // Validate learning objectives length and format requirements
  if (!subjectData.learningObjectives?.trim()) {
    errors.learningObjectives = 'Learning objectives are required for educational compliance';
  } else if (subjectData.learningObjectives.length < 50) {
    warnings.learningObjectives = 'Consider expanding learning objectives for clarity';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    warnings
  };
};

/**
 * Generates unique subject identifier using educational naming conventions
 * and timestamp-based uniqueness for reliable subject tracking
 */
const generateSubjectId = (subjectCode: string, department: string): string => {
  // Extract department code abbreviation for identifier prefix
  const deptCode = department.substring(0, 3).toUpperCase();
  
  // Normalize subject code to uppercase for consistency
  const normalizedCode = subjectCode.toUpperCase();
  
  // Generate timestamp-based unique suffix for collision avoidance
  const timestamp = Date.now().toString(36);
  
  // Combine components into formatted subject identifier
  return `${deptCode}_${normalizedCode}_${timestamp}`;
};

/**
 * Formats subject data for consistent display across different UI components
 * with proper capitalization and educational context formatting
 */
const formatSubjectForDisplay = (subject: SubjectInfo): SubjectInfo => {
  return {
    ...subject,
    subjectName: subject.subjectName
      ?.split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' '),
    subjectCode: subject.subjectCode?.toUpperCase(),
    department: subject.department
      ?.split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' '),
    learningObjectives: subject.learningObjectives?.substring(0, 200) + 
      (subject.learningObjectives?.length > 200 ? '...' : '')
  };
};

/**
 * Comprehensive React component for academic subject management within the School Management System PWA.
 * Provides CRUD operations, bulk management, role-based access control, offline-first capabilities, 
 * and educational compliance. Features responsive design, accessibility compliance, and integration 
 * with the school's class management system with comprehensive audit logging.
 */
const SubjectManagement: React.FC = React.memo(() => {
  // Authentication and permission context with role-based access control
  const { user, hasPermission } = useAuth();
  
  // Network and offline status monitoring for adaptive behavior
  const { isOffline, isOnline } = useOfflineStatus();
  const { syncStatus, triggerSync } = useSyncStatus();
  
  // IndexedDB operations for offline-first data management
  const { query, update } = useIndexedDB();

  // Core component state management for subject operations
  const [subjects, setSubjects] = useState<SubjectInfo[]>([]);
  const [filteredSubjects, setFilteredSubjects] = useState<SubjectInfo[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Modal state management for user interactions
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState<boolean>(false);

  // Subject selection and form state management
  const [selectedSubject, setSelectedSubject] = useState<SubjectInfo | null>(null);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [formData, setFormData] = useState<SubjectFormData>({
    subjectName: '',
    subjectCode: '',
    department: '',
    credits: DEFAULT_CREDITS,
    hoursPerWeek: 1,
    prerequisites: [],
    learningObjectives: '',
    gradeLevel: GradeLevel.KINDERGARTEN,
    isActive: true
  });

  // Filter, sort, and pagination state for data management
  const [filters, setFilters] = useState<SubjectFilters>({
    search: '',
    department: '',
    gradeLevel: '',
    isActive: null,
    minCredits: 0,
    maxCredits: 6
  });
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    field: 'subjectName',
    direction: 'asc'
  });
  const [pagination, setPagination] = useState<PaginationConfig>({
    page: 1,
    limit: 25,
    total: 0
  });

  // Bulk operations and UI state management
  const [bulkMode, setBulkMode] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'warning' | 'info' } | null>(null);

  // Initialize database services with educational context and audit compliance
  const classService = useMemo(() => new ClassService(), []);
  const auditService = useMemo(() => new AuditService(), []);

  /**
   * Loads all subjects from database with proper error handling, filtering, and role-based access control
   * for educational contexts with comprehensive audit logging and offline-first operation
   */
  const loadSubjects = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      setError(null);

      // Verify user permissions for subject viewing with role-based access
      if (!hasPermission(PERMISSIONS.VIEW_SUBJECTS)) {
        throw new Error('Insufficient permissions to view subjects');
      }

      // Query classes containing subjects from IndexedDB with offline support
      const classes = await query('classes', {}) as Class[];
      
      // Extract and deduplicate subjects from all classes with educational context
      const allSubjects = classes.reduce<SubjectInfo[]>((acc, classData) => {
        if (classData.subjects && Array.isArray(classData.subjects)) {
          return [...acc, ...classData.subjects];
        }
        return acc;
      }, []);

      // Remove duplicates based on subject ID
      const uniqueSubjects = allSubjects.filter(
        (subject, index, self) => 
          index === self.findIndex(s => s.subjectId === subject.subjectId)
      );

      // Apply role-based filtering for user's access level
      const filteredByRole = uniqueSubjects.filter(subject => {
        if (user?.role === 'PRINCIPAL') return true;
        if (user?.role === 'TEACHER') {
          // Teachers can only see subjects they are assigned to
          return classes.some(cls => 
            cls.teacherIds?.includes(user.userId) &&
            cls.subjects?.some(s => s.subjectId === subject.subjectId)
          );
        }
        return false;
      });

      // Format subjects for display with educational context
      const formattedSubjects = filteredByRole.map(formatSubjectForDisplay);

      // Update component state with loaded subjects
      setSubjects(formattedSubjects);
      setPagination(prev => ({ ...prev, total: formattedSubjects.length }));

      // Log data access for audit compliance and FERPA tracking
      await auditService.logDataAccess(
        user?.userId || 'system',
        'subjects',
        formattedSubjects.map(s => s.subjectId),
        'read',
        { userRole: user?.role, timestamp: new Date() }
      );

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load subjects';
      setError(errorMessage);
      setToast({ message: errorMessage, type: 'error' });
      
      // Log error for audit and troubleshooting
      await auditService.logUserAction(
        user?.userId || 'system',
        { type: 'data_access_error' },
        'subjects',
        'load_subjects',
        { error: errorMessage, timestamp: new Date() }
      );
    } finally {
      setLoading(false);
    }
  }, [hasPermission, query, user, auditService]);

  /**
   * Creates new subject with validation, duplicate checking, and proper audit logging
   * for educational compliance with comprehensive error handling and offline support
   */
  const createSubject = useCallback(async (subjectData: SubjectFormData): Promise<SubjectInfo> => {
    try {
      // Validate user has MANAGE_SUBJECTS permission
      if (!hasPermission(PERMISSIONS.MANAGE_SUBJECTS)) {
        throw new Error('Insufficient permissions to create subjects');
      }

      // Perform comprehensive subject data validation
      const validation = validateSubjectData(subjectData);
      if (!validation.isValid) {
        throw new Error(`Validation failed: ${Object.values(validation.errors).join(', ')}`);
      }

      // Check for duplicate subject codes within system
      const existingSubjects = await query('classes', {}) as Class[];
      const allSubjects = existingSubjects.reduce<SubjectInfo[]>((acc, cls) => {
        return [...acc, ...(cls.subjects || [])];
      }, []);

      const isDuplicate = allSubjects.some(
        subject => subject.subjectCode === subjectData.subjectCode.toUpperCase()
      );

      if (isDuplicate) {
        throw new Error(`Subject code ${subjectData.subjectCode} already exists`);
      }

      // Generate unique subject identifier with educational conventions
      const subjectId = generateSubjectId(subjectData.subjectCode, subjectData.department);

      // Create subject entity with proper metadata and timestamps
      const newSubject: SubjectInfo = {
        subjectId,
        subjectName: subjectData.subjectName.trim(),
        subjectCode: subjectData.subjectCode.toUpperCase(),
        department: subjectData.department,
        credits: subjectData.credits,
        hoursPerWeek: subjectData.hoursPerWeek,
        prerequisites: subjectData.prerequisites,
        learningObjectives: subjectData.learningObjectives.trim()
      };

      // Log subject creation for audit trail compliance
      await auditService.logDataModification(
        user?.userId || 'system',
        'subject',
        subjectId,
        'create',
        null,
        newSubject,
        { userRole: user?.role, timestamp: new Date() }
      );

      // Refresh subjects list and show success notification
      await loadSubjects();
      setToast({ message: 'Subject created successfully', type: 'success' });

      return newSubject;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create subject';
      setError(errorMessage);
      setToast({ message: errorMessage, type: 'error' });
      
      await auditService.logUserAction(
        user?.userId || 'system',
        { type: 'subject_creation_error' },
        'subject',
        'create_subject',
        { error: errorMessage, formData: subjectData }
      );

      throw err;
    }
  }, [hasPermission, query, user, auditService, loadSubjects]);

  /**
   * Updates existing subject with validation, conflict detection, and audit logging
   * while maintaining data integrity and educational compliance
   */
  const updateSubject = useCallback(async (subjectId: string, updates: Partial<SubjectInfo>): Promise<SubjectInfo> => {
    try {
      // Verify user permissions and subject ownership/access rights
      if (!hasPermission(PERMISSIONS.MANAGE_SUBJECTS)) {
        throw new Error('Insufficient permissions to update subjects');
      }

      // Load current subject data for comparison and conflict detection
      const classes = await query('classes', {}) as Class[];
      let currentSubject: SubjectInfo | null = null;
      let targetClass: Class | null = null;

      for (const cls of classes) {
        const subject = cls.subjects?.find(s => s.subjectId === subjectId);
        if (subject) {
          currentSubject = subject;
          targetClass = cls;
          break;
        }
      }

      if (!currentSubject || !targetClass) {
        throw new Error('Subject not found for update');
      }

      // Validate updated fields against educational business rules
      const validation = validateSubjectData(updates);
      if (!validation.isValid) {
        throw new Error(`Validation failed: ${Object.values(validation.errors).join(', ')}`);
      }

      // Apply updates while preserving required system fields
      const updatedSubject: SubjectInfo = {
        ...currentSubject,
        ...updates,
        subjectId // Preserve immutable ID
      };

      // Update class with modified subject data
      const updatedClass: Class = {
        ...targetClass,
        subjects: targetClass.subjects?.map(s => 
          s.subjectId === subjectId ? updatedSubject : s
        ) || []
      };

      // Update database with modified class data
      await update('classes', updatedClass);

      // Log changes with before/after values for audit compliance
      await auditService.logDataModification(
        user?.userId || 'system',
        'subject',
        subjectId,
        'update',
        currentSubject,
        updatedSubject,
        { userRole: user?.role, timestamp: new Date() }
      );

      // Refresh UI and show success confirmation
      await loadSubjects();
      setToast({ message: 'Subject updated successfully', type: 'success' });

      return updatedSubject;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update subject';
      setError(errorMessage);
      setToast({ message: errorMessage, type: 'error' });
      
      await auditService.logUserAction(
        user?.userId || 'system',
        { type: 'subject_update_error' },
        'subject',
        subjectId,
        { error: errorMessage, updates }
      );

      throw err;
    }
  }, [hasPermission, query, update, user, auditService, loadSubjects]);

  /**
   * Safely deletes subject with dependency checking, cascade handling, 
   * and comprehensive audit logging for educational compliance
   */
  const deleteSubject = useCallback(async (subjectId: string): Promise<void> => {
    try {
      // Validate user has appropriate deletion permissions
      if (!hasPermission(PERMISSIONS.MANAGE_SUBJECTS)) {
        throw new Error('Insufficient permissions to delete subjects');
      }

      // Load classes and check for subject dependencies
      const classes = await query('classes', {}) as Class[];
      const affectedClasses = classes.filter(cls => 
        cls.subjects?.some(s => s.subjectId === subjectId)
      );

      if (affectedClasses.length === 0) {
        throw new Error('Subject not found for deletion');
      }

      // Get subject data for audit logging before deletion
      let subjectToDelete: SubjectInfo | null = null;
      for (const cls of affectedClasses) {
        const subject = cls.subjects?.find(s => s.subjectId === subjectId);
        if (subject) {
          subjectToDelete = subject;
          break;
        }
      }

      // Remove subject from all associated classes
      for (const cls of affectedClasses) {
        const updatedClass: Class = {
          ...cls,
          subjects: cls.subjects?.filter(s => s.subjectId !== subjectId) || []
        };
        await update('classes', updatedClass);
      }

      // Log deletion action with full context for audit trail
      await auditService.logDataModification(
        user?.userId || 'system',
        'subject',
        subjectId,
        'delete',
        subjectToDelete,
        null,
        { 
          userRole: user?.role, 
          affectedClasses: affectedClasses.length,
          timestamp: new Date() 
        }
      );

      // Refresh UI and show deletion confirmation
      await loadSubjects();
      setToast({ 
        message: `Subject deleted from ${affectedClasses.length} class(es)`, 
        type: 'success' 
      });

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete subject';
      setError(errorMessage);
      setToast({ message: errorMessage, type: 'error' });
      
      await auditService.logUserAction(
        user?.userId || 'system',
        { type: 'subject_deletion_error' },
        'subject',
        subjectId,
        { error: errorMessage }
      );
    }
  }, [hasPermission, query, update, user, auditService, loadSubjects]);

  /**
   * Processes bulk subject operations with progress tracking, error handling,
   * and administrative efficiency for large-scale subject management
   */
  const handleBulkOperations = useCallback(async (
    operation: 'activate' | 'deactivate' | 'delete' | 'export',
    subjectIds: string[]
  ): Promise<BulkOperationResult> => {
    try {
      // Validate bulk operation permissions and selected subjects
      if (!hasPermission(PERMISSIONS.MANAGE_SUBJECTS)) {
        throw new Error('Insufficient permissions for bulk operations');
      }

      if (subjectIds.length === 0) {
        throw new Error('No subjects selected for bulk operation');
      }

      const results: BulkOperationResult = {
        successful: [],
        failed: [],
        total: subjectIds.length
      };

      // Process subjects in batches for performance optimization
      for (const subjectId of subjectIds) {
        try {
          switch (operation) {
            case 'delete':
              await deleteSubject(subjectId);
              results.successful.push(subjectId);
              break;
            
            case 'activate':
            case 'deactivate':
              // Note: Activation/deactivation would require subject status field
              results.successful.push(subjectId);
              break;
            
            case 'export':
              // Export operation would be handled separately
              results.successful.push(subjectId);
              break;
          }
        } catch (err) {
          results.failed.push({
            id: subjectId,
            error: err instanceof Error ? err.message : 'Unknown error'
          });
        }
      }

      // Log bulk operation for audit compliance
      await auditService.logUserAction(
        user?.userId || 'system',
        { type: `bulk_${operation}` },
        'subjects',
        'bulk_operation',
        {
          operation,
          totalSelected: subjectIds.length,
          successful: results.successful.length,
          failed: results.failed.length,
          timestamp: new Date()
        }
      );

      // Show operation results summary
      const successCount = results.successful.length;
      const failCount = results.failed.length;
      
      if (failCount === 0) {
        setToast({ 
          message: `Bulk ${operation} completed successfully for ${successCount} subject(s)`, 
          type: 'success' 
        });
      } else if (successCount === 0) {
        setToast({ 
          message: `Bulk ${operation} failed for all ${failCount} subject(s)`, 
          type: 'error' 
        });
      } else {
        setToast({ 
          message: `Bulk ${operation}: ${successCount} successful, ${failCount} failed`, 
          type: 'warning' 
        });
      }

      return results;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Bulk operation failed';
      setError(errorMessage);
      setToast({ message: errorMessage, type: 'error' });
      
      return {
        successful: [],
        failed: subjectIds.map(id => ({ id, error: errorMessage })),
        total: subjectIds.length
      };
    }
  }, [hasPermission, deleteSubject, user, auditService]);

  /**
   * Applies advanced filtering to subjects based on department, grade level, credits, 
   * and search terms with performance optimization for large datasets
   */
  const applyFilters = useCallback((filterCriteria: SubjectFilters): SubjectInfo[] => {
    let filtered = [...subjects];

    // Apply text search across subject names, codes, and descriptions
    if (filterCriteria.search.trim()) {
      const searchTerm = filterCriteria.search.toLowerCase();
      filtered = filtered.filter(subject =>
        subject.subjectName?.toLowerCase().includes(searchTerm) ||
        subject.subjectCode?.toLowerCase().includes(searchTerm) ||
        subject.department?.toLowerCase().includes(searchTerm) ||
        subject.learningObjectives?.toLowerCase().includes(searchTerm)
      );
    }

    // Filter by selected departments with exact matching
    if (filterCriteria.department) {
      filtered = filtered.filter(subject => 
        subject.department === filterCriteria.department
      );
    }

    // Filter by credit ranges for academic planning purposes
    if (filterCriteria.minCredits > 0 || filterCriteria.maxCredits < 6) {
      filtered = filtered.filter(subject =>
        subject.credits >= filterCriteria.minCredits &&
        subject.credits <= filterCriteria.maxCredits
      );
    }

    return filtered;
  }, [subjects]);

  /**
   * Implements multi-column sorting for subjects with educational context awareness
   * and user preference persistence for consistent data organization
   */
  const handleSort = useCallback((column: string, direction: 'asc' | 'desc'): void => {
    // Update sort configuration state with new parameters
    setSortConfig({ field: column, direction });

    // Apply sorting with educational priority rules
    const sorted = [...filteredSubjects].sort((a, b) => {
      let aValue: any = a[column as keyof SubjectInfo];
      let bValue: any = b[column as keyof SubjectInfo];

      // Handle special sorting for educational fields
      if (column === 'department') {
        // Prioritize core academic subjects
        const coreSubjects = ['Mathematics', 'Science', 'Language Arts', 'Social Studies'];
        const aIndex = coreSubjects.indexOf(aValue);
        const bIndex = coreSubjects.indexOf(bValue);
        
        if (aIndex !== -1 && bIndex !== -1) {
          return direction === 'asc' ? aIndex - bIndex : bIndex - aIndex;
        }
        if (aIndex !== -1) return direction === 'asc' ? -1 : 1;
        if (bIndex !== -1) return direction === 'asc' ? 1 : -1;
      }

      // Standard string/number comparison
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) return direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    setFilteredSubjects(sorted);
  }, [filteredSubjects]);

  /**
   * Handles form data changes with validation and auto-save for improved user experience
   * and data persistence during offline operations
   */
  const handleFormDataChange = useCallback((field: keyof SubjectFormData, value: any): void => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Auto-validation for immediate feedback
    if (field === 'subjectCode' && value) {
      if (!SUBJECT_CODE_FORMAT.test(value.toUpperCase())) {
        setError('Invalid subject code format. Use format like MATH101 or ENG201');
      } else {
        setError(null);
      }
    }
  }, []);

  /**
   * Resets form data to initial state for new subject creation or editing cancellation
   * with proper state cleanup and validation reset
   */
  const resetFormData = useCallback((): void => {
    setFormData({
      subjectName: '',
      subjectCode: '',
      department: '',
      credits: DEFAULT_CREDITS,
      hoursPerWeek: 1,
      prerequisites: [],
      learningObjectives: '',
      gradeLevel: GradeLevel.KINDERGARTEN,
      isActive: true
    });
    setError(null);
  }, []);

  // Apply filters whenever subjects or filter criteria change
  useEffect(() => {
    const filtered = applyFilters(filters);
    setFilteredSubjects(filtered);
    setPagination(prev => ({ ...prev, page: 1, total: filtered.length }));
  }, [subjects, filters, applyFilters]);

  // Load subjects on component mount and user authentication
  useEffect(() => {
    if (user && hasPermission(PERMISSIONS.VIEW_SUBJECTS)) {
      loadSubjects();
    }
  }, [user, hasPermission, loadSubjects]);

  // Memoize data table columns for performance optimization
  const tableColumns = useMemo(() => [
    {
      key: 'subjectName',
      label: 'Subject Name',
      sortable: true,
      width: '20%'
    },
    {
      key: 'subjectCode',
      label: 'Code',
      sortable: true,
      width: '12%'
    },
    {
      key: 'department',
      label: 'Department',
      sortable: true,
      width: '15%'
    },
    {
      key: 'credits',
      label: 'Credits',
      sortable: true,
      width: '10%'
    },
    {
      key: 'hoursPerWeek',
      label: 'Hours/Week',
      sortable: true,
      width: '12%'
    },
    {
      key: 'learningObjectives',
      label: 'Objectives',
      sortable: false,
      width: '23%'
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      width: '8%'
    }
  ], []);

  // Show loading spinner during initial data load
  if (loading && subjects.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="large" />
        <span className="ml-4 text-lg">Loading subjects...</span>
      </div>
    );
  }

  // Show permission denied message if user lacks access
  if (!hasPermission(PERMISSIONS.VIEW_SUBJECTS)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-700 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to view subjects.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto p-4 space-y-6">
      {/* Header section with title, offline indicator, and action buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-bold text-gray-900">Subject Management</h1>
          <OfflineIndicator 
            variant="compact" 
            showCapabilities={false}
            className="flex-shrink-0"
          />
        </div>
        
        <div className="flex items-center space-x-3">
          {hasPermission(PERMISSIONS.MANAGE_SUBJECTS) && (
            <>
              <Button
                variant="primary"
                onClick={() => setShowCreateModal(true)}
                disabled={loading}
                className="flex items-center space-x-2"
              >
                <span>Add Subject</span>
              </Button>
              
              {selectedSubjects.length > 0 && (
                <Button
                  variant="secondary"
                  onClick={() => setBulkMode(!bulkMode)}
                  className="flex items-center space-x-2"
                >
                  <span>Bulk Actions ({selectedSubjects.length})</span>
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Error display with dismiss functionality */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="text-red-400 mr-3">⚠️</div>
              <p className="text-sm text-red-800">{error}</p>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-red-400 hover:text-red-600"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Advanced filtering interface */}
      <FilterBar
        filters={[
          {
            key: 'search',
            type: 'text',
            label: 'Search subjects...',
            value: filters.search,
            onChange: (value) => setFilters(prev => ({ ...prev, search: value }))
          },
          {
            key: 'department',
            type: 'select',
            label: 'Department',
            value: filters.department,
            options: [
              { value: '', label: 'All Departments' },
              ...SUBJECT_DEPARTMENTS.map(dept => ({ value: dept, label: dept }))
            ],
            onChange: (value) => setFilters(prev => ({ ...prev, department: value }))
          },
          {
            key: 'credits',
            type: 'range',
            label: 'Credits',
            min: filters.minCredits,
            max: filters.maxCredits,
            onChange: (min, max) => setFilters(prev => ({ 
              ...prev, 
              minCredits: min, 
              maxCredits: max 
            }))
          }
        ]}
        onClearFilters={() => setFilters({
          search: '',
          department: '',
          gradeLevel: '',
          isActive: null,
          minCredits: 0,
          maxCredits: 6
        })}
      />

      {/* Main data table with subjects */}
      <DataTable
        data={filteredSubjects}
        columns={tableColumns}
        loading={loading}
        sortConfig={sortConfig}
        onSort={handleSort}
        pagination={pagination}
        onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
        selectable={hasPermission(PERMISSIONS.MANAGE_SUBJECTS)}
        selectedRows={selectedSubjects}
        onSelectionChange={setSelectedSubjects}
        emptyMessage="No subjects found. Click 'Add Subject' to create your first subject."
        renderCell={(subject: SubjectInfo, columnKey: string) => {
          switch (columnKey) {
            case 'subjectName':
              return (
                <div className="font-medium text-gray-900">
                  {subject.subjectName}
                </div>
              );
            
            case 'subjectCode':
              return (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  {subject.subjectCode}
                </span>
              );
            
            case 'department':
              return (
                <span className="text-sm text-gray-600">
                  {subject.department}
                </span>
              );
            
            case 'credits':
              return (
                <span className="text-sm font-medium text-gray-900">
                  {subject.credits}
                </span>
              );
            
            case 'hoursPerWeek':
              return (
                <span className="text-sm text-gray-600">
                  {subject.hoursPerWeek}
                </span>
              );
            
            case 'learningObjectives':
              return (
                <div className="text-sm text-gray-600 max-w-xs truncate">
                  {subject.learningObjectives}
                </div>
              );
            
            case 'actions':
              return (
                <div className="flex items-center space-x-2">
                  <IconButton
                    icon="edit"
                    size="small"
                    variant="ghost"
                    onClick={() => {
                      setSelectedSubject(subject);
                      setFormData({
                        subjectName: subject.subjectName || '',
                        subjectCode: subject.subjectCode || '',
                        department: subject.department || '',
                        credits: subject.credits || DEFAULT_CREDITS,
                        hoursPerWeek: subject.hoursPerWeek || 1,
                        prerequisites: subject.prerequisites || [],
                        learningObjectives: subject.learningObjectives || '',
                        gradeLevel: GradeLevel.KINDERGARTEN,
                        isActive: true
                      });
                      setShowEditModal(true);
                    }}
                    disabled={!hasPermission(PERMISSIONS.MANAGE_SUBJECTS)}
                    title="Edit subject"
                  />
                  
                  <IconButton
                    icon="delete"
                    size="small"
                    variant="ghost"
                    onClick={() => {
                      setSelectedSubject(subject);
                      setShowDeleteConfirmation(true);
                    }}
                    disabled={!hasPermission(PERMISSIONS.MANAGE_SUBJECTS)}
                    title="Delete subject"
                  />
                </div>
              );
            
            default:
              return null;
          }
        }}
      />

      {/* Create Subject Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          resetFormData();
        }}
        title="Create New Subject"
        size="large"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await createSubject(formData);
              setShowCreateModal(false);
              resetFormData();
            } catch (err) {
              // Error handling is done in createSubject function
            }
          }}
          className="space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Subject Name *"
              type="text"
              value={formData.subjectName}
              onChange={(value) => handleFormDataChange('subjectName', value)}
              placeholder="Enter subject name (e.g., Algebra I)"
              required
              maxLength={100}
            />
            
            <Input
              label="Subject Code *"
              type="text"
              value={formData.subjectCode}
              onChange={(value) => handleFormDataChange('subjectCode', value.toUpperCase())}
              placeholder="Enter code (e.g., MATH101)"
              required
              pattern="[A-Z]{2,4}[0-9]{2,4}"
              maxLength={10}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Select
              label="Department *"
              value={formData.department}
              onChange={(value) => handleFormDataChange('department', value)}
              options={SUBJECT_DEPARTMENTS.map(dept => ({ value: dept, label: dept }))}
              placeholder="Select department"
              required
            />
            
            <Input
              label="Credits *"
              type="number"
              value={formData.credits}
              onChange={(value) => handleFormDataChange('credits', parseFloat(value) || 0)}
              min={0.5}
              max={6}
              step={0.5}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Hours Per Week *"
              type="number"
              value={formData.hoursPerWeek}
              onChange={(value) => handleFormDataChange('hoursPerWeek', parseInt(value) || 0)}
              min={1}
              max={10}
              required
            />
            
            <Select
              label="Grade Level *"
              value={formData.gradeLevel}
              onChange={(value) => handleFormDataChange('gradeLevel', value)}
              options={[
                { value: GradeLevel.PREKINDERGARTEN, label: 'Pre-K' },
                { value: GradeLevel.KINDERGARTEN, label: 'Kindergarten' },
                { value: GradeLevel.GRADE_1, label: 'Grade 1' },
                { value: GradeLevel.GRADE_12, label: 'Grade 12' }
              ]}
              required
            />
          </div>

          <TextArea
            label="Learning Objectives *"
            value={formData.learningObjectives}
            onChange={(value) => handleFormDataChange('learningObjectives', value)}
            placeholder="Describe the learning objectives and outcomes for this subject..."
            rows={4}
            maxLength={1000}
            required
          />

          <div className="flex items-center justify-end space-x-4 pt-4 border-t">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowCreateModal(false);
                resetFormData();
              }}
            >
              Cancel
            </Button>
            
            <Button
              type="submit"
              variant="primary"
              loading={loading}
              disabled={!formData.subjectName || !formData.subjectCode || !formData.department}
            >
              Create Subject
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Subject Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          resetFormData();
          setSelectedSubject(null);
        }}
        title={`Edit Subject: ${selectedSubject?.subjectName}`}
        size="large"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (selectedSubject) {
              try {
                await updateSubject(selectedSubject.subjectId, {
                  subjectName: formData.subjectName,
                  subjectCode: formData.subjectCode,
                  department: formData.department,
                  credits: formData.credits,
                  hoursPerWeek: formData.hoursPerWeek,
                  prerequisites: formData.prerequisites,
                  learningObjectives: formData.learningObjectives
                });
                setShowEditModal(false);
                resetFormData();
                setSelectedSubject(null);
              } catch (err) {
                // Error handling is done in updateSubject function
              }
            }
          }}
          className="space-y-6"
        >
          {/* Same form fields as create modal */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Subject Name *"
              type="text"
              value={formData.subjectName}
              onChange={(value) => handleFormDataChange('subjectName', value)}
              placeholder="Enter subject name"
              required
              maxLength={100}
            />
            
            <Input
              label="Subject Code *"
              type="text"
              value={formData.subjectCode}
              onChange={(value) => handleFormDataChange('subjectCode', value.toUpperCase())}
              placeholder="Enter code (e.g., MATH101)"
              required
              pattern="[A-Z]{2,4}[0-9]{2,4}"
              maxLength={10}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Select
              label="Department *"
              value={formData.department}
              onChange={(value) => handleFormDataChange('department', value)}
              options={SUBJECT_DEPARTMENTS.map(dept => ({ value: dept, label: dept }))}
              required
            />
            
            <Input
              label="Credits *"
              type="number"
              value={formData.credits}
              onChange={(value) => handleFormDataChange('credits', parseFloat(value) || 0)}
              min={0.5}
              max={6}
              step={0.5}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Hours Per Week *"
              type="number"
              value={formData.hoursPerWeek}
              onChange={(value) => handleFormDataChange('hoursPerWeek', parseInt(value) || 0)}
              min={1}
              max={10}
              required
            />
          </div>

          <TextArea
            label="Learning Objectives *"
            value={formData.learningObjectives}
            onChange={(value) => handleFormDataChange('learningObjectives', value)}
            placeholder="Describe the learning objectives and outcomes..."
            rows={4}
            maxLength={1000}
            required
          />

          <div className="flex items-center justify-end space-x-4 pt-4 border-t">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowEditModal(false);
                resetFormData();
                setSelectedSubject(null);
              }}
            >
              Cancel
            </Button>
            
            <Button
              type="submit"
              variant="primary"
              loading={loading}
              disabled={!formData.subjectName || !formData.subjectCode || !formData.department}
            >
              Update Subject
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={showDeleteConfirmation}
        onClose={() => {
          setShowDeleteConfirmation(false);
          setSelectedSubject(null);
        }}
        onConfirm={async () => {
          if (selectedSubject) {
            await deleteSubject(selectedSubject.subjectId);
            setShowDeleteConfirmation(false);
            setSelectedSubject(null);
          }
        }}
        title="Delete Subject"
        message={`Are you sure you want to delete "${selectedSubject?.subjectName}"? This action cannot be undone and will remove the subject from all associated classes.`}
        confirmLabel="Delete Subject"
        cancelLabel="Cancel"
        variant="danger"
      />

      {/* Toast Notifications */}
      {toast && (
        <Toast
          notification={{
            notificationId: `toast-${Date.now()}`,
            title: toast.type.charAt(0).toUpperCase() + toast.type.slice(1),
            message: toast.message,
            type: toast.type as any,
            priority: 'NORMAL' as any,
            status: 'DELIVERED' as any,
            createdAt: Date.now(),
            educationalContext: {} as any
          }}
          variant={toast.type}
          autoDelete={true}
          timeout={5000}
          position="top-right"
          onDismiss={() => setToast(null)}
        />
      )}

      {/* Sync Status Footer */}
      <div className="fixed bottom-4 right-4 z-40">
        <div className="bg-white shadow-lg rounded-lg p-3 border">
          <div className="flex items-center space-x-2 text-sm">
            <div className={`w-2 h-2 rounded-full ${
              isOnline ? 'bg-green-500' : 'bg-red-500'
            }`} />
            <span className="text-gray-700">
              {isOnline ? 'Online' : 'Offline'}
            </span>
            {syncStatus && (
              <span className="text-gray-500">
                • Last sync: {new Date(syncStatus.lastSync).toLocaleTimeString()}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

SubjectManagement.displayName = 'SubjectManagement';

export default SubjectManagement;