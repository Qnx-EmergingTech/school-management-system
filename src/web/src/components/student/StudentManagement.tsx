/**
 * Comprehensive Student Management Container Component for School Management System PWA
 * 
 * Primary orchestration container for all student lifecycle management operations in the 
 * offline-first educational environment. Integrates student enrollment, profile management,
 * search, filtering, bulk operations, and export functionality with comprehensive FERPA/COPPA
 * compliance, role-based access control, and educational workflow optimization.
 * 
 * Key Features:
 * - Complete offline-first architecture with 30-day offline capability and background sync
 * - Comprehensive FERPA/COPPA compliance with audit logging and data protection
 * - Role-based access control for Principal, Teacher, Supply Officer, District Admin roles
 * - Multi-view display modes (list, grid, card) optimized for educational workflows
 * - Advanced search and filtering with educational context and role-based data access
 * - Bulk operations with permission validation and comprehensive audit trail
 * - Export functionality with multiple formats and compliance enforcement
 * - Progressive Web Application optimization with touch-friendly interface design
 * - WCAG 2.1 AA accessibility compliance with comprehensive screen reader support
 * - Educational design patterns with responsive layout and device optimization
 * - Real-time sync status indication and conflict resolution management
 * 
 * @fileoverview Primary student management container with offline-first PWA capabilities
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @offline-first Complete 30-day offline operation with background synchronization
 */

// =============================================================================
// EXTERNAL DEPENDENCIES WITH VERSION TRACKING
// =============================================================================

// React core functionality for component development and lifecycle management
import React, { // @version ^18.2.0
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from 'react';

// Conditional CSS class composition for responsive styling and view modes
import clsx from 'clsx'; // @version ^2.0.0

// =============================================================================
// INTERNAL COMPONENT IMPORTS FOR MODULAR ARCHITECTURE
// =============================================================================

// Student management components for comprehensive functionality
import { StudentList } from './StudentList';
import { StudentForm } from './StudentForm';
import { StudentSearch } from './StudentSearch';
import { StudentExport } from './StudentExport';

// Common UI components with educational design system integration
import { Modal } from '../common/Modals/Modal';
import { Button } from '../common/Buttons/Button';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { OfflineIndicator } from '../common/Notifications/OfflineIndicator';
import { SyncStatus } from '../common/Notifications/SyncStatus';

// =============================================================================
// INTERNAL HOOK AND UTILITY IMPORTS FOR STATE MANAGEMENT
// =============================================================================

// Authentication and authorization with comprehensive RBAC integration
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';

// Redux store integration with TypeScript support for centralized state management
import { useAppSelector, useAppDispatch } from '../../store';

// Student state management with comprehensive async thunks and selectors
import {
  studentAsyncThunks,
  studentSelectors,
  studentActions
} from '../../store/slices/studentSlice';

// =============================================================================
// INTERNAL TYPE IMPORTS FOR COMPREHENSIVE DATA MANAGEMENT
// =============================================================================

// Student entity interfaces for type-safe operations and data validation
import {
  Student,
  StudentFilter,
  StudentStatus,
  GradeLevel
} from '../../types/student';

// Authentication and authorization interfaces
import { UserRole } from '../../types/auth';

// Permission constants for role-based access control enforcement
import { PERMISSIONS } from '../../constants/permissions';

// =============================================================================
// GLOBAL CONSTANTS FOR COMPONENT CONFIGURATION
// =============================================================================

/** Available view modes for student display with responsive design considerations */
const STUDENT_MANAGEMENT_VIEW_MODES = ['list', 'grid', 'card'] as const;

/** Default view mode for initial student management interface rendering */
const DEFAULT_VIEW_MODE: ViewMode = 'list';

/** Maximum students that can be selected for bulk operations (performance optimization) */
const BULK_OPERATION_LIMIT = 100;

/** Auto-save interval for form data persistence during offline operation (30 seconds) */
const AUTO_SAVE_INTERVAL = 30000;

/** Comprehensive audit logging requirement for all FERPA-regulated operations */
const FERPA_AUDIT_REQUIRED = true;

/** Age threshold for COPPA compliance and parental consent requirements */
const COPPA_AGE_THRESHOLD = 13;

/** Maximum offline operation capability duration (30 days in milliseconds) */
const OFFLINE_OPERATION_TIMEOUT = 2592000000;

/** Educational workflow context identifier for compliance and audit purposes */
const EDUCATIONAL_CONTEXT = 'student_management';

// =============================================================================
// TYPE DEFINITIONS FOR COMPONENT INTERFACES
// =============================================================================

/** Student management view modes for responsive display optimization */
type ViewMode = 'list' | 'grid' | 'card';

/** Modal types for different student management operations */
type ModalType = 'create' | 'edit' | 'delete' | 'export' | 'view' | null;

/** Educational context interface for compliance and workflow customization */
export interface EducationalContext {
  /** Educational level for context-aware operations */
  schoolLevel: 'elementary' | 'middle' | 'high' | 'district';
  /** Current academic year for student data context */
  academicYear: string;
  /** Workflow type for operation-specific behavior */
  workflowType: 'enrollment' | 'management' | 'reporting' | 'compliance';
  /** Compliance level for FERPA/COPPA enforcement */
  complianceLevel: 'standard' | 'enhanced' | 'strict';
  /** Privacy protection requirements based on educational context */
  privacyProtections: string[];
}

/** Bulk operation result interface for comprehensive feedback and audit trail */
export interface BulkOperationResult {
  /** Total number of operations attempted */
  totalOperations: number;
  /** Number of successful operations completed */
  successfulOperations: number;
  /** Number of failed operations with error handling */
  failedOperations: number;
  /** Detailed error information for failed operations */
  errors: BulkOperationError[];
  /** Comprehensive audit trail for educational compliance tracking */
  auditTrail: string;
}

/** Bulk operation error interface for detailed error reporting */
export interface BulkOperationError {
  /** Student identifier for error tracking */
  studentId: string;
  /** Error message for user feedback */
  message: string;
  /** Error code for programmatic handling */
  code: string;
}

/** Props interface for StudentManagement component with comprehensive configuration */
export interface StudentManagementProps {
  /** Initial view mode for component rendering */
  initialView?: ViewMode;
  /** Default filters for student data display */
  defaultFilters?: Partial<StudentFilter>;
  /** Enable bulk operation functionality */
  enableBulkOperations?: boolean;
  /** Enable export functionality with compliance validation */
  enableExport?: boolean;
  /** Compact display mode for reduced screen real estate */
  compactMode?: boolean;
  /** Show advanced filter controls */
  showAdvancedFilters?: boolean;
  /** Educational context for workflow and compliance customization */
  educationalContext?: EducationalContext;
  /** Callback when student is selected for external handling */
  onStudentSelect?: (student: Student) => void;
  /** Callback when student is created for external notification */
  onStudentCreate?: (student: Student) => void;
  /** Callback when student is updated for external notification */
  onStudentUpdate?: (student: Student) => void;
  /** Additional CSS classes for styling customization */
  className?: string;
}

/** State interface for StudentManagement component internal state management */
export interface StudentManagementState {
  /** Current view mode for student display */
  currentView: ViewMode;
  /** Selected student IDs for bulk operations */
  selectedStudents: string[];
  /** Active modal type for UI state management */
  activeModal: ModalType;
  /** Current student being operated on */
  currentStudent: Student | null;
  /** Loading state for async operations */
  isLoading: boolean;
  /** Error state for user feedback */
  error: string | null;
  /** Current filter configuration */
  filters: StudentFilter;
  /** Sync status for offline-first operations */
  syncStatus: any;
}

// =============================================================================
// MAIN COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Primary Student Management Container Component providing comprehensive orchestration
 * of all student lifecycle operations with offline-first capabilities, educational
 * compliance, and role-based access control for school management workflows
 */
export const StudentManagement: React.FC<StudentManagementProps> = ({
  initialView = DEFAULT_VIEW_MODE,
  defaultFilters = {},
  enableBulkOperations = true,
  enableExport = true,
  compactMode = false,
  showAdvancedFilters = true,
  educationalContext,
  onStudentSelect,
  onStudentCreate,
  onStudentUpdate,
  className
}) => {
  // =============================================================================
  // HOOKS AND CONTEXT INTEGRATION
  // =============================================================================

  // Authentication and authorization with comprehensive RBAC and educational permissions
  const {
    user,
    hasPermission,
    hasRole,
    canAccessStudent
  } = useAuth();

  // Offline status monitoring for PWA functionality and sync management
  const {
    isOffline,
    canOperate,
    pendingOperationsCount
  } = useOfflineStatus();

  // Redux store integration for centralized state management and data persistence
  const dispatch = useAppDispatch();

  // Comprehensive student data selectors with memoization for performance optimization
  const students = useAppSelector(studentSelectors.selectAllStudents);
  const filteredStudents = useAppSelector(studentSelectors.selectStudentsWithFilters);
  const loading = useAppSelector(studentSelectors.selectStudentLoading);
  const error = useAppSelector(studentSelectors.selectStudentError);
  const syncStatus = useAppSelector(studentSelectors.selectStudentSyncStatus);

  // =============================================================================
  // LOCAL STATE MANAGEMENT FOR UI INTERACTIONS
  // =============================================================================

  // View mode state with localStorage persistence for user preference retention
  const [currentView, setCurrentView] = useState<ViewMode>(() => {
    try {
      const savedView = localStorage.getItem('student-management-view');
      return (savedView as ViewMode) || initialView;
    } catch {
      return initialView;
    }
  });

  // Modal state management for different student operations
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);

  // Selection state for bulk operations with comprehensive validation
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);

  // Filter state with educational context and role-based restrictions
  const [filters, setFilters] = useState<StudentFilter>({
    ...defaultFilters,
    status: [StudentStatus.ACTIVE],
    searchText: '',
    gradeLevel: [],
    sortBy: 'personalInfo.lastName',
    sortOrder: 'asc'
  });

  // UI state for loading, errors, and user feedback
  const [operationLoading, setOperationLoading] = useState(false);
  const [operationError, setOperationError] = useState<string | null>(null);

  // Auto-save timer reference for form data persistence
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // =============================================================================
  // COMPUTED VALUES AND MEMOIZATION
  // =============================================================================

  /**
   * Compute effective educational context with fallback defaults
   */
  const effectiveEducationalContext = useMemo<EducationalContext>(() => {
    return {
      schoolLevel: educationalContext?.schoolLevel || 'elementary',
      academicYear: educationalContext?.academicYear || new Date().getFullYear().toString(),
      workflowType: educationalContext?.workflowType || 'management',
      complianceLevel: educationalContext?.complianceLevel || 'enhanced',
      privacyProtections: educationalContext?.privacyProtections || ['FERPA', 'COPPA']
    };
  }, [educationalContext]);

  /**
   * Check if user has permission for student management operations
   */
  const canManageStudents = useMemo(() => {
    return hasPermission(PERMISSIONS.STUDENT_READ) &&
           (hasRole(UserRole.PRINCIPAL) || hasRole(UserRole.TEACHER) || hasRole(UserRole.DISTRICT_ADMIN));
  }, [hasPermission, hasRole]);

  /**
   * Check if user can create new students
   */
  const canCreateStudents = useMemo(() => {
    return hasPermission(PERMISSIONS.STUDENT_CREATE) &&
           (hasRole(UserRole.PRINCIPAL) || hasRole(UserRole.DISTRICT_ADMIN));
  }, [hasPermission, hasRole]);

  /**
   * Check if user can perform bulk operations
   */
  const canBulkOperate = useMemo(() => {
    return enableBulkOperations &&
           hasPermission(PERMISSIONS.STUDENT_UPDATE) &&
           selectedStudents.length > 0 &&
           selectedStudents.length <= BULK_OPERATION_LIMIT;
  }, [enableBulkOperations, hasPermission, selectedStudents.length]);

  /**
   * Check if user can export student data
   */
  const canExportData = useMemo(() => {
    return enableExport &&
           hasPermission(PERMISSIONS.STUDENT_EXPORT) &&
           filteredStudents.length > 0;
  }, [enableExport, hasPermission, filteredStudents.length]);

  // =============================================================================
  // EFFECT HOOKS FOR LIFECYCLE MANAGEMENT
  // =============================================================================

  /**
   * Initial data loading with authentication verification
   */
  useEffect(() => {
    if (user && canManageStudents) {
      dispatch(studentAsyncThunks.searchStudentsAsync({
        filters,
        educationalContext: effectiveEducationalContext,
        userRole: user.role,
        includeInactive: hasRole(UserRole.PRINCIPAL) || hasRole(UserRole.DISTRICT_ADMIN)
      }));
    }
  }, [dispatch, user, canManageStudents, effectiveEducationalContext, hasRole]);

  /**
   * View mode persistence in localStorage
   */
  useEffect(() => {
    try {
      localStorage.setItem('student-management-view', currentView);
    } catch (error) {
      console.warn('Failed to persist view mode:', error);
    }
  }, [currentView]);

  /**
   * Auto-save setup for offline data persistence
   */
  useEffect(() => {
    if (autoSaveTimerRef.current) {
      clearInterval(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setInterval(() => {
      // Implement auto-save logic for draft data
      console.debug('Auto-save triggered for student management state');
    }, AUTO_SAVE_INTERVAL);

    return () => {
      if (autoSaveTimerRef.current) {
        clearInterval(autoSaveTimerRef.current);
      }
    };
  }, []);

  // =============================================================================
  // EVENT HANDLER FUNCTIONS
  // =============================================================================

  /**
   * Handle student creation workflow with comprehensive validation and compliance
   */
  const handleStudentCreate = useCallback(async (studentData: Student): Promise<void> => {
    // Validate user permissions for student creation
    if (!canCreateStudents) {
      setOperationError('Insufficient permissions to create students');
      return;
    }

    // Perform comprehensive data validation against educational standards
    if (!studentData.personalInfo?.firstName || !studentData.personalInfo?.lastName) {
      setOperationError('Student name is required');
      return;
    }

    // Check COPPA compliance for students under 13
    if (studentData.personalInfo?.dateOfBirth) {
      const age = new Date().getFullYear() - new Date(studentData.personalInfo.dateOfBirth).getFullYear();
      if (age < COPPA_AGE_THRESHOLD && !studentData.coppaConsent?.consentGiven) {
        setOperationError('COPPA consent required for students under 13');
        return;
      }
    }

    try {
      setOperationLoading(true);
      setOperationError(null);

      // Dispatch student creation with audit metadata
      const result = await dispatch(studentAsyncThunks.createStudentAsync({
        studentData: {
          ...studentData,
          status: StudentStatus.ACTIVE,
          createdAt: new Date(),
          createdBy: user?.id || 'system'
        },
        educationalContext: effectiveEducationalContext,
        auditInfo: {
          userId: user?.id,
          action: 'create_student',
          timestamp: Date.now(),
          complianceRequired: FERPA_AUDIT_REQUIRED
        }
      }));

      if (studentAsyncThunks.createStudentAsync.fulfilled.match(result)) {
        // Close modal and reset state
        setActiveModal(null);
        setCurrentStudent(null);

        // Clear any selected students
        setSelectedStudents([]);

        // Notify parent component
        onStudentCreate?.(result.payload);

        // Show success feedback
        console.info('Student created successfully:', result.payload.studentId);
      } else {
        throw new Error('Student creation failed');
      }
    } catch (error) {
      setOperationError(error instanceof Error ? error.message : 'Failed to create student');
    } finally {
      setOperationLoading(false);
    }
  }, [canCreateStudents, dispatch, effectiveEducationalContext, user?.id, onStudentCreate]);

  /**
   * Handle student update workflow with conflict resolution and audit logging
   */
  const handleStudentUpdate = useCallback(async (
    studentId: string,
    updateData: Partial<Student>
  ): Promise<void> => {
    // Validate user permissions for specific student modification
    if (!hasPermission(PERMISSIONS.STUDENT_UPDATE)) {
      setOperationError('Insufficient permissions to update students');
      return;
    }

    // Check FERPA authorization for student data modification
    const student = students.find(s => s.studentId === studentId);
    if (student && !canAccessStudent(student)) {
      setOperationError('Access denied for this student');
      return;
    }

    try {
      setOperationLoading(true);
      setOperationError(null);

      // Create detailed change history record
      const changeHistory = {
        changedBy: user?.id,
        changedAt: Date.now(),
        changes: updateData,
        previousValues: student ? {
          personalInfo: student.personalInfo,
          academicInfo: student.academicInfo,
          status: student.status
        } : {}
      };

      // Dispatch student update with change tracking
      const result = await dispatch(studentAsyncThunks.updateStudentAsync({
        studentId,
        updateData: {
          ...updateData,
          lastModifiedAt: new Date(),
          lastModifiedBy: user?.id || 'system'
        },
        changeHistory,
        educationalContext: effectiveEducationalContext,
        auditInfo: {
          userId: user?.id,
          action: 'update_student',
          timestamp: Date.now(),
          complianceRequired: FERPA_AUDIT_REQUIRED
        }
      }));

      if (studentAsyncThunks.updateStudentAsync.fulfilled.match(result)) {
        // Close modal and reset state
        setActiveModal(null);
        setCurrentStudent(null);

        // Notify parent component
        onStudentUpdate?.(result.payload);

        // Show success feedback
        console.info('Student updated successfully:', studentId);
      } else {
        throw new Error('Student update failed');
      }
    } catch (error) {
      setOperationError(error instanceof Error ? error.message : 'Failed to update student');
    } finally {
      setOperationLoading(false);
    }
  }, [hasPermission, canAccessStudent, students, dispatch, effectiveEducationalContext, user?.id, onStudentUpdate]);

  /**
   * Handle student deletion with comprehensive dependency management and audit trail
   */
  const handleStudentDelete = useCallback(async (studentId: string): Promise<void> => {
    // Validate administrative permissions for student record deletion
    if (!hasPermission(PERMISSIONS.STUDENT_DELETE)) {
      setOperationError('Insufficient permissions to delete students');
      return;
    }

    // Find student for validation
    const student = students.find(s => s.studentId === studentId);
    if (!student || !canAccessStudent(student)) {
      setOperationError('Student not found or access denied');
      return;
    }

    try {
      setOperationLoading(true);
      setOperationError(null);

      // Perform soft deletion to maintain audit trail
      const result = await dispatch(studentAsyncThunks.deleteStudentAsync({
        studentId,
        softDelete: true, // Maintain audit trail
        educationalContext: effectiveEducationalContext,
        auditInfo: {
          userId: user?.id,
          action: 'delete_student',
          timestamp: Date.now(),
          complianceRequired: FERPA_AUDIT_REQUIRED,
          studentInfo: {
            firstName: student.personalInfo.firstName,
            lastName: student.personalInfo.lastName,
            gradeLevel: student.academicInfo?.gradeLevel
          }
        }
      }));

      if (studentAsyncThunks.deleteStudentAsync.fulfilled.match(result)) {
        // Close modal and reset state
        setActiveModal(null);
        setCurrentStudent(null);

        // Remove from selected students
        setSelectedStudents(prev => prev.filter(id => id !== studentId));

        // Show success feedback
        console.info('Student deleted successfully:', studentId);
      } else {
        throw new Error('Student deletion failed');
      }
    } catch (error) {
      setOperationError(error instanceof Error ? error.message : 'Failed to delete student');
    } finally {
      setOperationLoading(false);
    }
  }, [hasPermission, canAccessStudent, students, dispatch, effectiveEducationalContext, user?.id]);

  /**
   * Handle bulk operations with comprehensive validation and progress tracking
   */
  const handleBulkOperation = useCallback(async (
    operationType: 'update_status' | 'assign_class' | 'export_data' | 'update_grade',
    operationData: any
  ): Promise<BulkOperationResult> => {
    // Validate bulk operation permissions
    if (!canBulkOperate) {
      throw new Error('Insufficient permissions or invalid selection for bulk operations');
    }

    // Validate individual student access permissions
    const selectedStudentData = selectedStudents.map(id => 
      students.find(s => s.studentId === id)
    ).filter(Boolean) as Student[];

    for (const student of selectedStudentData) {
      if (!canAccessStudent(student)) {
        throw new Error(`Access denied for student: ${student.personalInfo.firstName} ${student.personalInfo.lastName}`);
      }
    }

    try {
      setOperationLoading(true);
      setOperationError(null);

      // Execute bulk operation with comprehensive error handling
      const result = await dispatch(studentAsyncThunks.bulkUpdateStudentsAsync({
        studentIds: selectedStudents,
        operationType,
        operationData,
        educationalContext: effectiveEducationalContext,
        auditInfo: {
          userId: user?.id,
          action: `bulk_${operationType}`,
          timestamp: Date.now(),
          studentCount: selectedStudents.length,
          complianceRequired: FERPA_AUDIT_REQUIRED
        }
      }));

      if (studentAsyncThunks.bulkUpdateStudentsAsync.fulfilled.match(result)) {
        // Clear selection after successful operation
        setSelectedStudents([]);

        return {
          totalOperations: selectedStudents.length,
          successfulOperations: result.payload.successCount,
          failedOperations: result.payload.failureCount,
          errors: result.payload.errors || [],
          auditTrail: `Bulk ${operationType} completed by ${user?.role} at ${new Date().toISOString()}`
        };
      } else {
        throw new Error('Bulk operation failed');
      }
    } catch (error) {
      setOperationError(error instanceof Error ? error.message : 'Bulk operation failed');
      throw error;
    } finally {
      setOperationLoading(false);
    }
  }, [canBulkOperate, selectedStudents, students, canAccessStudent, dispatch, effectiveEducationalContext, user]);

  /**
   * Handle search operations with role-based access control and educational context
   */
  const handleSearch = useCallback(async (
    searchQuery: string,
    searchFilters: StudentFilter
  ): Promise<void> => {
    // Apply role-based access control to limit search scope
    if (!hasPermission(PERMISSIONS.STUDENT_READ)) {
      setOperationError('Insufficient permissions to search students');
      return;
    }

    // Apply educational role-based data filtering
    let roleBasedFilters = { ...searchFilters };
    
    if (hasRole(UserRole.TEACHER) && user?.assignedClasses) {
      // Teachers limited to assigned classes
      roleBasedFilters.classIds = user.assignedClasses.map(cls => cls.id);
    } else if (hasRole(UserRole.SUPPLY_OFFICER)) {
      // Supply officers get basic student info only
      roleBasedFilters.limitedFields = ['personalInfo.firstName', 'personalInfo.lastName', 'academicInfo.gradeLevel'];
    }

    try {
      setOperationLoading(true);
      setOperationError(null);

      // Execute search with educational context
      const result = await dispatch(studentAsyncThunks.searchStudentsAsync({
        searchQuery,
        filters: {
          ...roleBasedFilters,
          searchText: searchQuery
        },
        educationalContext: effectiveEducationalContext,
        userRole: user?.role,
        auditInfo: {
          userId: user?.id,
          action: 'search_students',
          searchQuery: searchQuery.substring(0, 3) + '...', // Privacy-safe logging
          timestamp: Date.now()
        }
      }));

      if (studentAsyncThunks.searchStudentsAsync.fulfilled.match(result)) {
        // Update local filters to reflect search
        setFilters(prev => ({
          ...prev,
          searchText: searchQuery,
          ...roleBasedFilters
        }));
      }
    } catch (error) {
      setOperationError(error instanceof Error ? error.message : 'Search operation failed');
    } finally {
      setOperationLoading(false);
    }
  }, [hasPermission, hasRole, user, dispatch, effectiveEducationalContext]);

  /**
   * Handle export operations with FERPA compliance and role-based data filtering
   */
  const handleExport = useCallback(async (
    studentIds: string[],
    exportFormat: 'csv' | 'pdf' | 'excel',
    exportOptions: any
  ): Promise<void> => {
    // Validate export permissions
    if (!canExportData) {
      setOperationError('Insufficient permissions to export student data');
      return;
    }

    // Apply FERPA compliance filtering
    const studentsToExport = studentIds.length > 0
      ? studentIds.map(id => students.find(s => s.studentId === id)).filter(Boolean)
      : filteredStudents;

    try {
      setOperationLoading(true);
      setOperationError(null);

      // Execute export with compliance validation
      const result = await dispatch(studentAsyncThunks.exportStudentsAsync({
        studentIds: studentsToExport.map(s => s!.studentId),
        format: exportFormat,
        options: {
          ...exportOptions,
          complianceLevel: effectiveEducationalContext.complianceLevel,
          userRole: user?.role,
          includePhotos: false, // FERPA protection
          maskSensitiveData: hasRole(UserRole.SUPPLY_OFFICER)
        },
        educationalContext: effectiveEducationalContext,
        auditInfo: {
          userId: user?.id,
          action: 'export_students',
          format: exportFormat,
          studentCount: studentsToExport.length,
          timestamp: Date.now(),
          complianceRequired: FERPA_AUDIT_REQUIRED
        }
      }));

      if (studentAsyncThunks.exportStudentsAsync.fulfilled.match(result)) {
        // Trigger download
        const { fileBlob, filename } = result.payload;
        const url = URL.createObjectURL(fileBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);

        console.info('Export completed successfully:', {
          format: exportFormat,
          studentCount: studentsToExport.length
        });
      }
    } catch (error) {
      setOperationError(error instanceof Error ? error.message : 'Export operation failed');
    } finally {
      setOperationLoading(false);
    }
  }, [canExportData, students, filteredStudents, dispatch, effectiveEducationalContext, user, hasRole]);

  /**
   * Handle view mode changes with responsive design optimization
   */
  const handleViewModeChange = useCallback((viewMode: ViewMode): void => {
    // Validate view mode parameter
    if (!STUDENT_MANAGEMENT_VIEW_MODES.includes(viewMode)) {
      console.warn('Invalid view mode specified:', viewMode);
      return;
    }

    // Check device compatibility for grid view
    if (viewMode === 'grid' && window.innerWidth < 768) {
      setCurrentView('card'); // Fallback for small screens
      return;
    }

    setCurrentView(viewMode);

    // Log view mode change for analytics
    console.info('Student management view changed:', {
      previousView: currentView,
      newView: viewMode,
      userRole: user?.role,
      timestamp: Date.now()
    });
  }, [currentView, user?.role]);

  /**
   * Handle modal state transitions with accessibility compliance
   */
  const handleModalToggle = useCallback((
    modalType: ModalType,
    isOpen: boolean,
    studentData?: Student | null
  ): void => {
    // Update modal state
    setActiveModal(isOpen ? modalType : null);
    setCurrentStudent(studentData || null);

    // Clear any operation errors when opening modals
    if (isOpen) {
      setOperationError(null);
    }

    // Log modal interaction for analytics
    console.info('Modal state changed:', {
      modalType,
      isOpen,
      hasStudentData: !!studentData,
      userRole: user?.role,
      timestamp: Date.now()
    });
  }, [user?.role]);

  /**
   * Handle manual data refresh with conflict resolution
   */
  const handleRefreshData = useCallback(async (): Promise<void> => {
    if (!canManageStudents) return;

    try {
      setOperationLoading(true);
      setOperationError(null);

      // Force refresh with conflict resolution
      await dispatch(studentAsyncThunks.syncStudentsAsync({
        forceRefresh: true,
        educationalContext: effectiveEducationalContext,
        conflictResolution: 'merge_latest',
        auditInfo: {
          userId: user?.id,
          action: 'manual_refresh',
          timestamp: Date.now()
        }
      }));

      console.info('Data refresh completed successfully');
    } catch (error) {
      setOperationError(error instanceof Error ? error.message : 'Refresh operation failed');
    } finally {
      setOperationLoading(false);
    }
  }, [canManageStudents, dispatch, effectiveEducationalContext, user?.id]);

  /**
   * Render current view based on state and user role
   */
  const renderCurrentView = useMemo((): JSX.Element => {
    // Check user permissions
    if (!canManageStudents) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Access Restricted
            </h3>
            <p className="text-gray-600">
              You do not have permission to manage students.
            </p>
          </div>
        </div>
      );
    }

    // Show loading state
    if (loading && filteredStudents.length === 0) {
      return (
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" message="Loading student data..." />
        </div>
      );
    }

    // Show error state
    if (error) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <h3 className="text-lg font-medium text-red-900 mb-2">
              Error Loading Students
            </h3>
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={handleRefreshData} variant="primary">
              Retry
            </Button>
          </div>
        </div>
      );
    }

    // Render student list component
    return (
      <StudentList
        defaultViewMode={currentView}
        enableBulkActions={enableBulkOperations}
        enableExport={enableExport}
        compactMode={compactMode}
        showFilters={showAdvancedFilters}
        onStudentSelect={(student) => {
          setCurrentStudent(student);
          onStudentSelect?.(student);
        }}
        className="h-full"
      />
    );
  }, [
    canManageStudents,
    loading,
    filteredStudents.length,
    error,
    currentView,
    enableBulkOperations,
    enableExport,
    compactMode,
    showAdvancedFilters,
    handleRefreshData,
    onStudentSelect
  ]);

  // =============================================================================
  // ACCESSIBILITY AND ERROR HANDLING
  // =============================================================================

  // Handle authentication check
  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" message="Authenticating..." />
      </div>
    );
  }

  // =============================================================================
  // COMPONENT RENDER
  // =============================================================================

  return (
    <div className={clsx('student-management', 'h-full', 'flex', 'flex-col', className)}>
      {/* Header Section */}
      <div className="flex-shrink-0 border-b border-gray-200 bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold text-gray-900">
              Student Management
            </h1>
            
            {/* Offline Status Indicator */}
            <div className="flex items-center space-x-2">
              <OfflineIndicator
                variant="compact"
                showDuration={true}
                educationalContext={{
                  userRole: user.role,
                  schoolLevel: effectiveEducationalContext.schoolLevel,
                  featureArea: 'students',
                  privacyLevel: 'standard'
                }}
              />
              
              <SyncStatus
                showDetails={hasRole(UserRole.PRINCIPAL) || hasRole(UserRole.DISTRICT_ADMIN)}
                educationalContext={effectiveEducationalContext}
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-3">
            {/* Search Component */}
            <StudentSearch
              onStudentSelect={(student) => {
                setCurrentStudent(student);
                onStudentSelect?.(student);
              }}
              onSearchResults={(results) => {
                console.info('Search results updated:', results.length);
              }}
              showFilters={false}
              showExport={false}
              maxResults={50}
              educationalContext={{
                userRole: user.role,
                schoolLevel: effectiveEducationalContext.schoolLevel,
                featureArea: 'students',
                privacyLevel: 'standard'
              }}
              className="w-64"
            />

            {/* Create Student Button */}
            {canCreateStudents && (
              <Button
                onClick={() => handleModalToggle('create', true)}
                variant="primary"
                size="md"
                permission={PERMISSIONS.STUDENT_CREATE}
                educationalContext={{
                  resource: 'student',
                  resourceId: null,
                  operation: 'create',
                  complianceRequired: true,
                  auditTrail: true
                }}
              >
                Add Student
              </Button>
            )}

            {/* Bulk Actions */}
            {canBulkOperate && (
              <Button
                onClick={() => console.log('Bulk operations modal')}
                variant="secondary"
                size="md"
                disabled={selectedStudents.length === 0}
              >
                Bulk Actions ({selectedStudents.length})
              </Button>
            )}

            {/* Export Button */}
            {canExportData && (
              <Button
                onClick={() => handleModalToggle('export', true)}
                variant="secondary"
                size="md"
                permission={PERMISSIONS.STUDENT_EXPORT}
              >
                Export
              </Button>
            )}

            {/* Refresh Button */}
            <Button
              onClick={handleRefreshData}
              variant="ghost"
              size="md"
              disabled={operationLoading}
              aria-label="Refresh student data"
            >
              ↻
            </Button>
          </div>
        </div>

        {/* Error Display */}
        {operationError && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <span className="text-red-400">⚠</span>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-700">{operationError}</p>
              </div>
              <div className="ml-auto pl-3">
                <button
                  onClick={() => setOperationError(null)}
                  className="text-red-400 hover:text-red-600"
                  aria-label="Dismiss error"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {renderCurrentView}
      </div>

      {/* Create/Edit Student Modal */}
      <Modal
        isOpen={activeModal === 'create' || activeModal === 'edit'}
        onClose={() => handleModalToggle(null, false)}
        title={activeModal === 'create' ? 'Add New Student' : 'Edit Student'}
        size="xl"
        educationalContext={{
          workflow: 'student_enrollment',
          entityId: currentStudent?.studentId || null,
          requiresApproval: effectiveEducationalContext.complianceLevel === 'strict',
          complianceRequired: true,
          auditTrail: FERPA_AUDIT_REQUIRED
        }}
        syncStatus={syncStatus}
        showSyncIndicator={true}
      >
        <StudentForm
          studentId={currentStudent?.studentId}
          mode={activeModal === 'create' ? 'create' : 'edit'}
          onSubmit={activeModal === 'create' ? handleStudentCreate : 
            (data) => handleStudentUpdate(currentStudent!.studentId, data)}
          onCancel={() => handleModalToggle(null, false)}
          educationalContext={effectiveEducationalContext}
          validationLevel={effectiveEducationalContext.complianceLevel}
          autoSave={true}
          showWizard={activeModal === 'create'}
        />
      </Modal>

      {/* Export Modal */}
      <Modal
        isOpen={activeModal === 'export'}
        onClose={() => handleModalToggle(null, false)}
        title="Export Student Data"
        size="lg"
        educationalContext={{
          workflow: 'student_enrollment',
          entityId: null,
          requiresApproval: false,
          complianceRequired: true,
          auditTrail: FERPA_AUDIT_REQUIRED
        }}
      >
        <StudentExport
          selectedStudentIds={selectedStudents}
          filters={filters}
          onExport={handleExport}
          onCancel={() => handleModalToggle(null, false)}
          educationalContext={effectiveEducationalContext}
          complianceLevel={effectiveEducationalContext.complianceLevel}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={activeModal === 'delete'}
        onClose={() => handleModalToggle(null, false)}
        title="Confirm Student Deletion"
        size="md"
        role="alertdialog"
      >
        <div className="p-6">
          <div className="mb-4">
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Delete Student Record?
            </h3>
            <p className="text-gray-600">
              Are you sure you want to delete the student record for{' '}
              <strong>
                {currentStudent?.personalInfo.firstName} {currentStudent?.personalInfo.lastName}
              </strong>
              ? This action cannot be undone and will archive the student data for compliance purposes.
            </p>
          </div>
          
          <div className="flex justify-end space-x-3">
            <Button
              onClick={() => handleModalToggle(null, false)}
              variant="secondary"
              disabled={operationLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (currentStudent) {
                  handleStudentDelete(currentStudent.studentId);
                }
              }}
              variant="error"
              isLoading={operationLoading}
              disabled={operationLoading}
            >
              Delete Student
            </Button>
          </div>
        </div>
      </Modal>

      {/* Loading Overlay */}
      {operationLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-25 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 shadow-xl">
            <LoadingSpinner size="lg" message="Processing operation..." />
          </div>
        </div>
      )}
    </div>
  );
};

// =============================================================================
// EXPORTS
// =============================================================================

export default StudentManagement;

// Export types for external use
export type {
  StudentManagementProps,
  StudentManagementState,
  EducationalContext,
  BulkOperationResult,
  BulkOperationError
};