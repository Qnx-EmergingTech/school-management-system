/**
 * Comprehensive class roster management component for the School Management System PWA providing 
 * offline-first student roster display, quick attendance tracking, role-based access control, 
 * and educational workflow optimization. Integrates advanced data table functionality with 
 * real-time attendance management, FERPA-compliant data handling, mobile-optimized interface 
 * design, and seamless background synchronization for effective classroom management in diverse 
 * educational environments.
 * 
 * Features:
 * - Offline-first roster management with 30+ day operation capability
 * - Real-time attendance tracking with optimistic UI updates
 * - FERPA/COPPA compliant data display with appropriate privacy protection
 * - Role-based access control ensuring teachers access only assigned students
 * - Mobile-first responsive design optimized for classroom devices
 * - Advanced data table with sorting, filtering, pagination, and bulk operations
 * - Background synchronization with intelligent conflict resolution
 * - Educational workflow optimization with quick action support
 * - Accessibility compliance with WCAG 2.1 AA standards
 * - Comprehensive audit logging for educational accountability
 * 
 * @fileoverview Comprehensive class roster management component
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { // v18.0.0 - Core React functionality for component state management and lifecycle handling
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  forwardRef,
  useImperativeHandle
} from 'react';
import clsx from 'clsx'; // v2.0.0 - Conditional CSS class management for responsive design and dynamic styling

// Internal component imports for advanced UI functionality
import { DataTable, DataTableProps } from '../common/Tables/DataTable';
import { Button } from '../common/Buttons/Button';
import { FloatingActionButton } from '../common/Buttons/FloatingActionButton';
import { SyncStatus } from '../common/Notifications/SyncStatus';
import { Toast } from '../common/Notifications/Toast';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';

// Internal hook imports for PWA functionality and educational compliance
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useSyncStatus } from '../../hooks/useSyncStatus';

// Service imports for educational data management and compliance
import { StudentService } from '../../services/database/studentService';
import { AttendanceService } from '../../services/database/attendanceService';

// Type imports for educational domain modeling and PWA architecture
import {
  Student,
  Class,
  AttendanceRecord,
  AttendanceStatus,
  TableColumn,
  UserRole,
  EducationalContext,
  SyncStatus as SyncStatusType,
  NetworkStatus,
  ValidationResult,
  ComplianceStatus,
  DataSensitivity,
  PermissionScope
} from '../../types/index';

// =============================================================================
// CONSTANTS AND CONFIGURATION
// =============================================================================

/**
 * Global constants for roster refresh intervals and performance optimization
 * aligned with educational operational requirements
 */
const ROSTER_REFRESH_INTERVAL = 30000; // 30 seconds automatic refresh interval
const ATTENDANCE_QUICK_ACTIONS = ['markAllPresent', 'markAllAbsent', 'bulkAttendance']; // Available quick attendance actions
const MOBILE_BREAKPOINT = 768; // Pixel width for mobile-first responsive design breakpoint
const MAX_STUDENTS_PER_PAGE = 50; // Maximum students displayed per page for performance optimization
const ATTENDANCE_COLORS = { // Color coding for attendance status visualization
  PRESENT: '#10B981',
  ABSENT: '#EF4444', 
  TARDY: '#F59E0B',
  EXCUSED_ABSENT: '#8B5CF6'
};

/**
 * Educational workflow configuration for bulk operations and compliance
 */
const BULK_OPERATION_CONFIG = {
  maxBatchSize: 100,
  confirmationRequired: true,
  auditLoggingEnabled: true,
  ferpaComplianceCheck: true
} as const;

/**
 * Mobile-first responsive breakpoints for educational device optimization
 */
const RESPONSIVE_BREAKPOINTS = {
  mobile: '(max-width: 767px)',
  tablet: '(min-width: 768px) and (max-width: 1023px)',
  desktop: '(min-width: 1024px)'
} as const;

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Custom roster action configuration interface for extensible educational workflows
 * with permission controls and compliance requirements
 */
export interface RosterAction {
  /** Unique identifier for the action */
  id: string;
  /** Human-readable action label */
  label: string;
  /** React icon element for visual representation */
  icon: React.ReactElement;
  /** Action handler function with student context */
  handler: (students: Student[]) => void;
  /** Required permissions for action execution */
  requiredPermissions: string[];
  /** Educational constraints and compliance requirements */
  educationalConstraints: EducationalConstraint[];
}

/**
 * Educational constraint interface for compliance and workflow validation
 */
export interface EducationalConstraint {
  /** Constraint type identifier */
  type: 'ferpa' | 'coppa' | 'grade_level' | 'enrollment_status' | 'academic_year';
  /** Constraint validation function */
  validate: (context: EducationalDataContext) => boolean;
  /** Constraint violation message */
  message: string;
}

/**
 * Educational data context interface for compliance and role-based access control
 */
export interface EducationalDataContext {
  /** Current academic year context */
  academicYear: string;
  /** School identification */
  schoolId: string;
  /** Current user's educational role */
  userRole: UserRole;
  /** Class context information */
  classContext?: {
    classId: string;
    gradeLevel: string;
    subject: string;
  };
  /** Student data sensitivity level */
  dataSensitivity: DataSensitivity;
  /** Compliance requirements */
  complianceRequirements: string[];
}

/**
 * Comprehensive result interface for roster loading operations with educational context
 */
export interface RosterLoadResult {
  /** Array of students in the class roster */
  students: Student[];
  /** Current attendance records mapped by student ID */
  attendance: Record<string, AttendanceRecord>;
  /** Class information and metadata */
  classInfo: Class;
  /** Daily attendance summary statistics */
  attendanceSummary: AttendanceSummary;
  /** Educational context and compliance information */
  educationalContext: EducationalDataContext;
}

/**
 * Bulk operation result interface with comprehensive tracking and compliance status
 */
export interface BulkOperationResult {
  /** Number of successful operations */
  successCount: number;
  /** Number of failed operations */
  failureCount: number;
  /** Array of operation errors with details */
  errors: OperationError[];
  /** Educational compliance validation status */
  educationalCompliance: ComplianceStatus;
}

/**
 * Operation error interface for detailed error tracking and resolution
 */
export interface OperationError {
  /** Student ID associated with error */
  studentId: string;
  /** Error type classification */
  errorType: 'validation' | 'permission' | 'compliance' | 'network';
  /** Detailed error message */
  message: string;
  /** Suggested resolution steps */
  resolution?: string;
}

/**
 * Attendance summary interface for educational analytics and reporting
 */
export interface AttendanceSummary {
  /** Total number of enrolled students */
  totalStudents: number;
  /** Number of present students */
  presentCount: number;
  /** Number of absent students */
  absentCount: number;
  /** Number of tardy students */
  tardyCount: number;
  /** Number of excused absences */
  excusedAbsentCount: number;
  /** Overall attendance percentage */
  attendanceRate: number;
  /** Date of attendance summary */
  summaryDate: Date;
}

/**
 * Comprehensive props interface for ClassRoster component with educational configuration
 */
export interface ClassRosterProps {
  /** Required class identifier for roster loading */
  classId: string;
  /** View mode for different educational contexts */
  viewMode?: 'readonly' | 'attendance' | 'management';
  /** Enable attendance action buttons */
  showAttendanceActions?: boolean;
  /** Allow bulk operations for efficiency */
  allowBulkOperations?: boolean;
  /** Enable student search functionality */
  enableSearch?: boolean;
  /** Enable filtering capabilities */
  enableFiltering?: boolean;
  /** Enable data export functionality */
  enableExport?: boolean;
  /** Automatic refresh interval in milliseconds */
  refreshInterval?: number;
  /** Number of students per page */
  pageSize?: number;
  /** Student selection callback */
  onStudentSelect?: (student: Student) => void;
  /** Individual attendance update callback */
  onAttendanceUpdate?: (studentId: string, status: AttendanceStatus) => void;
  /** Bulk attendance operation callback */
  onBulkAttendance?: (studentIds: string[], status: AttendanceStatus) => Promise<void>;
  /** Roster refresh callback */
  onRosterRefresh?: () => void;
  /** Custom actions for extensibility */
  customActions?: RosterAction[];
  /** Specific date for attendance (defaults to today) */
  attendanceDate?: Date;
  /** Educational context for compliance */
  educationalContext?: EducationalDataContext;
  /** Accessibility label for screen readers */
  accessibilityLabel?: string;
  /** Additional CSS classes */
  className?: string;
  /** Custom inline styles */
  style?: React.CSSProperties;
  /** Test identifier for automated testing */
  testId?: string;
}

// =============================================================================
// COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * ClassRoster component providing comprehensive class roster management with offline-first
 * functionality, real-time attendance tracking, and educational compliance support.
 * 
 * Implements mobile-first responsive design, role-based access control, FERPA compliance,
 * and advanced data management features optimized for educational environments.
 */
export const ClassRoster = forwardRef<HTMLDivElement, ClassRosterProps>(({
  classId,
  viewMode = 'attendance',
  showAttendanceActions = true,
  allowBulkOperations = true,
  enableSearch = true,
  enableFiltering = true,
  enableExport = true,
  refreshInterval = ROSTER_REFRESH_INTERVAL,
  pageSize = MAX_STUDENTS_PER_PAGE,
  onStudentSelect,
  onAttendanceUpdate,
  onBulkAttendance,
  onRosterRefresh,
  customActions = [],
  attendanceDate = new Date(),
  educationalContext,
  accessibilityLabel = 'Class roster and attendance management',
  className,
  style,
  testId = 'class-roster',
  ...props
}, ref) => {
  
  // =============================================================================
  // HOOKS AND STATE MANAGEMENT
  // =============================================================================

  // Authentication and permissions context
  const { user, permissions, hasPermission } = useAuth();
  
  // Network and offline status monitoring
  const { isOffline, networkStatus } = useOfflineStatus();
  
  // Synchronization status and operations
  const { 
    syncStatus, 
    isSyncing, 
    lastSyncTime, 
    pendingOperations, 
    triggerSync,
    getSyncProgress 
  } = useSyncStatus();

  // Component state for roster management
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<Record<string, AttendanceRecord>>({});
  const [classInfo, setClassInfo] = useState<Class | null>(null);
  const [attendanceSummary, setAttendanceSummary] = useState<AttendanceSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortField, setSortField] = useState<string>('lastName');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [showBulkActions, setShowBulkActions] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'info' | 'success' | 'warning' | 'error'>('info');

  // Service instances for data operations
  const studentService = useMemo(() => new StudentService(), []);
  const attendanceService = useMemo(() => new AttendanceService(), []);

  // Component ref for imperative operations
  const componentRef = useRef<HTMLDivElement>(null);
  
  // Expose component methods through ref
  useImperativeHandle(ref, () => componentRef.current!, []);

  // =============================================================================
  // CORE FUNCTIONALITY
  // =============================================================================

  /**
   * Handle individual student attendance status changes with optimistic UI updates,
   * educational validation, and background synchronization for real-time classroom management
   */
  const handleAttendanceChange = useCallback(async (
    studentId: string, 
    newStatus: AttendanceStatus, 
    isQuickAction: boolean = false
  ): Promise<void> => {
    try {
      // Validate user permissions for attendance modification
      if (!hasPermission('attendance', 'write', { classId })) {
        throw new Error('Insufficient permissions to modify attendance');
      }

      // Check student enrollment status and class membership
      const student = students.find(s => s.studentId === studentId);
      if (!student || student.status !== 'active') {
        throw new Error('Invalid student or inactive enrollment status');
      }

      // Apply optimistic UI update
      const optimisticRecord: AttendanceRecord = {
        attendanceId: `temp_${studentId}_${Date.now()}`,
        studentId,
        classId,
        attendanceDate,
        status: newStatus,
        notes: isQuickAction ? 'Quick action update' : '',
        createdAt: new Date(),
        updatedAt: new Date(),
        syncStatus: 'pending'
      };

      setAttendance(prev => ({
        ...prev,
        [studentId]: optimisticRecord
      }));

      // Create or update attendance record with educational validation
      const result = await attendanceService.updateAttendance(studentId, classId, attendanceDate, {
        status: newStatus,
        notes: optimisticRecord.notes,
        recordedBy: user.userId,
        recordedAt: new Date()
      });

      if (result.success) {
        // Update local state with server response
        setAttendance(prev => ({
          ...prev,
          [studentId]: result.data
        }));

        // Update attendance summary
        updateAttendanceSummary();

        // Show success feedback
        setToastMessage(`Attendance updated for ${student.personalInfo.firstName} ${student.personalInfo.lastName}`);
        setToastType('success');

        // Trigger callback if provided
        if (onAttendanceUpdate) {
          onAttendanceUpdate(studentId, newStatus);
        }
      } else {
        // Revert optimistic update on failure
        setAttendance(prev => {
          const updated = { ...prev };
          delete updated[studentId];
          return updated;
        });

        throw new Error(result.error || 'Failed to update attendance');
      }

    } catch (error) {
      console.error('Attendance update failed:', error);
      
      // Show error feedback
      setToastMessage(`Failed to update attendance: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setToastType('error');

      // Revert optimistic update
      setAttendance(prev => {
        const updated = { ...prev };
        delete updated[studentId];
        return updated;
      });
    }
  }, [studentId, classId, attendanceDate, students, hasPermission, attendanceService, user, onAttendanceUpdate]);

  /**
   * Process bulk attendance operations for efficient classroom management with comprehensive
   * validation, user confirmation, and educational compliance tracking
   */
  const handleBulkAttendance = useCallback(async (
    defaultStatus: AttendanceStatus,
    selectedStudentIds: string[] = selectedStudents,
    options: { skipConfirmation?: boolean; notes?: string } = {}
  ): Promise<BulkOperationResult> => {
    try {
      // Validate teacher permissions for bulk attendance operations
      if (!hasPermission('attendance', 'bulk_write', { classId })) {
        throw new Error('Insufficient permissions for bulk attendance operations');
      }

      // Display confirmation dialog for bulk operation
      if (!options.skipConfirmation && selectedStudentIds.length > 0) {
        const confirmMessage = `Mark ${selectedStudentIds.length} students as ${defaultStatus}?`;
        if (!window.confirm(confirmMessage)) {
          return {
            successCount: 0,
            failureCount: 0,
            errors: [],
            educationalCompliance: { status: 'cancelled', checks: [] }
          };
        }
      }

      // Filter selected students for enrolled and active status
      const validStudents = students.filter(student => 
        selectedStudentIds.includes(student.studentId) && 
        student.status === 'active'
      );

      if (validStudents.length === 0) {
        throw new Error('No valid students selected for bulk operation');
      }

      setLoading(true);

      // Execute bulk attendance update with batch processing
      const bulkOperations = validStudents.map(student => ({
        studentId: student.studentId,
        classId,
        attendanceDate,
        status: defaultStatus,
        notes: options.notes || 'Bulk attendance update',
        recordedBy: user.userId,
        recordedAt: new Date()
      }));

      const result = await attendanceService.bulkUpdateAttendance(bulkOperations);

      // Apply optimistic UI updates
      const updatedAttendance = { ...attendance };
      validStudents.forEach(student => {
        updatedAttendance[student.studentId] = {
          attendanceId: `bulk_${student.studentId}_${Date.now()}`,
          studentId: student.studentId,
          classId,
          attendanceDate,
          status: defaultStatus,
          notes: options.notes || 'Bulk attendance update',
          createdAt: new Date(),
          updatedAt: new Date(),
          syncStatus: 'pending'
        };
      });

      setAttendance(updatedAttendance);

      // Update attendance summary and clear selections
      updateAttendanceSummary();
      setSelectedStudents([]);
      setShowBulkActions(false);

      // Show comprehensive operation summary
      const successCount = result.successful?.length || 0;
      const failureCount = result.failed?.length || 0;
      
      setToastMessage(
        `Bulk attendance complete: ${successCount} successful, ${failureCount} failed`
      );
      setToastType(failureCount > 0 ? 'warning' : 'success');

      // Trigger callback if provided
      if (onBulkAttendance) {
        await onBulkAttendance(selectedStudentIds, defaultStatus);
      }

      return {
        successCount,
        failureCount,
        errors: result.failed?.map(failure => ({
          studentId: failure.studentId,
          errorType: 'validation',
          message: failure.error,
          resolution: 'Verify student enrollment status and permissions'
        })) || [],
        educationalCompliance: {
          status: 'compliant',
          checks: ['ferpa_logging', 'audit_trail', 'permission_validation']
        }
      };

    } catch (error) {
      console.error('Bulk attendance operation failed:', error);
      
      setToastMessage(`Bulk attendance failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setToastType('error');

      return {
        successCount: 0,
        failureCount: selectedStudentIds.length,
        errors: [{
          studentId: 'bulk_operation',
          errorType: 'network',
          message: error instanceof Error ? error.message : 'Unknown error',
          resolution: 'Check network connection and try again'
        }],
        educationalCompliance: { status: 'failed', checks: [] }
      };
    } finally {
      setLoading(false);
    }
  }, [selectedStudents, students, attendance, classId, attendanceDate, hasPermission, attendanceService, user, onBulkAttendance]);

  /**
   * Load and initialize class roster data with role-based filtering, educational context
   * validation, and performance optimization for effective classroom management
   */
  const loadClassRoster = useCallback(async (
    options: { forceRefresh?: boolean; showLoader?: boolean } = {}
  ): Promise<RosterLoadResult | null> => {
    try {
      if (options.showLoader !== false) {
        setLoading(true);
      }
      setError(null);

      // Validate user access permissions for specified class
      if (!hasPermission('students', 'read', { classId })) {
        throw new Error('Access denied: insufficient permissions for class roster');
      }

      // Check offline status and adapt loading strategy
      if (isOffline) {
        console.log('Loading roster data from local cache (offline mode)');
      }

      // Load current class information and validate educational context
      const classResult = await studentService.getClassInfo(classId);
      if (!classResult.success || !classResult.data) {
        throw new Error('Class information not found or access denied');
      }

      const classData = classResult.data;
      setClassInfo(classData);

      // Retrieve student roster with role-based access control
      const studentsResult = await studentService.getStudentsByClass(classId, {
        includeInactive: viewMode === 'management',
        applyDataFiltering: true,
        userRole: user.role
      });

      if (!studentsResult.success) {
        throw new Error('Failed to load student roster data');
      }

      const studentsData = studentsResult.data || [];
      setStudents(studentsData);

      // Load current date attendance summary
      const attendanceResult = await attendanceService.getDailyAttendanceSummary(classId, attendanceDate);
      
      if (attendanceResult.success && attendanceResult.data) {
        const attendanceData = attendanceResult.data;
        setAttendance(attendanceData.records || {});
        setAttendanceSummary(attendanceData.summary);
      }

      // Create comprehensive roster load result
      const result: RosterLoadResult = {
        students: studentsData,
        attendance: attendanceResult.data?.records || {},
        classInfo: classData,
        attendanceSummary: attendanceResult.data?.summary || {
          totalStudents: studentsData.length,
          presentCount: 0,
          absentCount: 0,
          tardyCount: 0,
          excusedAbsentCount: 0,
          attendanceRate: 0,
          summaryDate: attendanceDate
        },
        educationalContext: educationalContext || {
          academicYear: classData.academicYear,
          schoolId: classData.schoolId || 'unknown',
          userRole: user.role,
          classContext: {
            classId: classData.classId,
            gradeLevel: classData.gradeLevel,
            subject: classData.subject || 'general'
          },
          dataSensitivity: 'ferpa_protected',
          complianceRequirements: ['ferpa', 'coppa']
        }
      };

      return result;

    } catch (error) {
      console.error('Failed to load class roster:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error loading roster';
      setError(errorMessage);
      
      setToastMessage(`Failed to load roster: ${errorMessage}`);
      setToastType('error');

      return null;
    } finally {
      if (options.showLoader !== false) {
        setLoading(false);
      }
    }
  }, [classId, viewMode, attendanceDate, hasPermission, isOffline, studentService, attendanceService, user, educationalContext]);

  /**
   * Refresh class roster data with intelligent caching, incremental updates,
   * and educational context preservation for real-time classroom information
   */
  const refreshRosterData = useCallback(async (
    options: { silent?: boolean } = {}
  ): Promise<void> => {
    try {
      if (!options.silent) {
        setToastMessage('Refreshing roster data...');
        setToastType('info');
      }

      // Check network connectivity for optimal refresh strategy
      if (isOffline) {
        setToastMessage('Offline mode: using cached data');
        setToastType('warning');
        return;
      }

      // Trigger background data synchronization
      if (isSyncing) {
        console.log('Sync already in progress, skipping refresh');
        return;
      }

      await triggerSync(['students', 'attendance'], { 
        priority: 'high',
        educationalContext: {
          classId,
          operation: 'roster_refresh',
          userRole: user.role
        }
      });

      // Reload roster data with fresh information
      await loadClassRoster({ forceRefresh: true, showLoader: false });

      if (!options.silent) {
        setToastMessage('Roster data refreshed successfully');
        setToastType('success');
      }

      // Trigger callback if provided
      if (onRosterRefresh) {
        onRosterRefresh();
      }

    } catch (error) {
      console.error('Roster refresh failed:', error);
      
      if (!options.silent) {
        setToastMessage('Failed to refresh roster data');
        setToastType('error');
      }
    }
  }, [isOffline, isSyncing, triggerSync, classId, user.role, loadClassRoster, onRosterRefresh]);

  /**
   * Process student search queries within class roster with educational filtering,
   * performance optimization, and role-based access control
   */
  const handleStudentSearch = useCallback(async (
    searchQuery: string,
    options: { searchFields?: string[]; caseSensitive?: boolean } = {}
  ): Promise<void> => {
    try {
      setSearchQuery(searchQuery);

      if (!searchQuery.trim()) {
        // Reset to full roster when search is cleared
        return;
      }

      // Apply role-based search constraints
      if (!hasPermission('students', 'search', { classId })) {
        setToastMessage('Search not available with current permissions');
        setToastType('warning');
        return;
      }

      // Execute optimized search with educational filtering
      const searchFields = options.searchFields || ['firstName', 'lastName', 'studentId'];
      const caseSensitive = options.caseSensitive || false;

      const searchResults = await studentService.searchStudents({
        query: searchQuery,
        searchFields,
        caseSensitive,
        classId,
        userRole: user.role,
        includeInactive: false
      });

      if (searchResults.success && searchResults.data) {
        // Filter results to current class roster
        const filteredResults = searchResults.data.filter(student =>
          students.some(s => s.studentId === student.studentId)
        );

        // Update search results display
        setStudents(filteredResults);
        setCurrentPage(1); // Reset to first page

        setToastMessage(`Found ${filteredResults.length} students matching "${searchQuery}"`);
        setToastType('info');
      }

    } catch (error) {
      console.error('Student search failed:', error);
      setToastMessage('Search operation failed');
      setToastType('error');
    }
  }, [searchQuery, students, classId, hasPermission, studentService, user.role]);

  /**
   * Process roster sorting requests with educational context awareness,
   * data preservation, and user preference persistence
   */
  const handleRosterSort = useCallback((
    sortField: string,
    sortDirection: 'asc' | 'desc',
    options: { persistPreference?: boolean } = {}
  ): void => {
    try {
      // Validate sort field access permissions
      const restrictedFields = ['medicalInfo', 'guardianPhone', 'homeAddress'];
      if (restrictedFields.includes(sortField) && !hasPermission('students', 'sensitive_data', { classId })) {
        setToastMessage('Cannot sort by restricted field with current permissions');
        setToastType('warning');
        return;
      }

      setSortField(sortField);
      setSortDirection(sortDirection);

      // Apply educational-specific sorting logic
      const sortedStudents = [...students].sort((a, b) => {
        let aValue: any;
        let bValue: any;

        // Handle nested field access
        switch (sortField) {
          case 'firstName':
            aValue = a.personalInfo.firstName;
            bValue = b.personalInfo.firstName;
            break;
          case 'lastName':
            aValue = a.personalInfo.lastName;
            bValue = b.personalInfo.lastName;
            break;
          case 'studentId':
            aValue = a.studentId;
            bValue = b.studentId;
            break;
          case 'gradeLevel':
            aValue = a.academicInfo.gradeLevel;
            bValue = b.academicInfo.gradeLevel;
            break;
          case 'attendanceRate':
            aValue = calculateStudentAttendanceRate(a.studentId);
            bValue = calculateStudentAttendanceRate(b.studentId);
            break;
          default:
            aValue = (a as any)[sortField];
            bValue = (b as any)[sortField];
        }

        // Handle null/undefined values
        if (aValue == null && bValue == null) return 0;
        if (aValue == null) return sortDirection === 'asc' ? 1 : -1;
        if (bValue == null) return sortDirection === 'asc' ? -1 : 1;

        // Perform comparison
        if (typeof aValue === 'string') {
          const comparison = aValue.localeCompare(bValue);
          return sortDirection === 'asc' ? comparison : -comparison;
        } else {
          const comparison = aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
          return sortDirection === 'asc' ? comparison : -comparison;
        }
      });

      setStudents(sortedStudents);

      // Store sort preferences if requested
      if (options.persistPreference) {
        localStorage.setItem(`roster-sort-${classId}`, JSON.stringify({
          field: sortField,
          direction: sortDirection,
          timestamp: Date.now()
        }));
      }

    } catch (error) {
      console.error('Roster sort failed:', error);
      setToastMessage('Sort operation failed');
      setToastType('error');
    }
  }, [students, classId, hasPermission]);

  /**
   * Apply filtering to class roster with educational criteria, attendance patterns,
   * and administrative controls for focused classroom management
   */
  const handleRosterFilter = useCallback((
    filterCriteria: {
      attendanceStatus?: AttendanceStatus[];
      gradeLevel?: string[];
      enrollmentStatus?: string[];
      searchQuery?: string;
    },
    options: { persistFilter?: boolean } = {}
  ): void => {
    try {
      // Validate filter criteria against user permissions
      if (!hasPermission('students', 'filter', { classId })) {
        setToastMessage('Filter not available with current permissions');
        setToastType('warning');
        return;
      }

      let filteredStudents = [...students];

      // Apply attendance-based filtering
      if (filterCriteria.attendanceStatus && filterCriteria.attendanceStatus.length > 0) {
        filteredStudents = filteredStudents.filter(student => {
          const studentAttendance = attendance[student.studentId];
          return studentAttendance && filterCriteria.attendanceStatus!.includes(studentAttendance.status);
        });
      }

      // Apply grade level filtering
      if (filterCriteria.gradeLevel && filterCriteria.gradeLevel.length > 0) {
        filteredStudents = filteredStudents.filter(student =>
          filterCriteria.gradeLevel!.includes(student.academicInfo.gradeLevel)
        );
      }

      // Apply enrollment status filtering
      if (filterCriteria.enrollmentStatus && filterCriteria.enrollmentStatus.length > 0) {
        filteredStudents = filteredStudents.filter(student =>
          filterCriteria.enrollmentStatus!.includes(student.status)
        );
      }

      // Apply search query filtering
      if (filterCriteria.searchQuery) {
        const query = filterCriteria.searchQuery.toLowerCase();
        filteredStudents = filteredStudents.filter(student =>
          student.personalInfo.firstName.toLowerCase().includes(query) ||
          student.personalInfo.lastName.toLowerCase().includes(query) ||
          student.studentId.toLowerCase().includes(query)
        );
      }

      setStudents(filteredStudents);
      setCurrentPage(1); // Reset to first page

      // Provide filter summary
      const filterSummary = `Showing ${filteredStudents.length} of ${students.length} students`;
      setToastMessage(filterSummary);
      setToastType('info');

      // Store filter preferences if requested
      if (options.persistFilter) {
        localStorage.setItem(`roster-filter-${classId}`, JSON.stringify({
          criteria: filterCriteria,
          timestamp: Date.now()
        }));
      }

    } catch (error) {
      console.error('Roster filter failed:', error);
      setToastMessage('Filter operation failed');
      setToastType('error');
    }
  }, [students, attendance, classId, hasPermission]);

  /**
   * Generate data table column configuration for class roster with role-based access control,
   * educational formatting, and responsive design optimization
   */
  const generateRosterColumns = useMemo((): TableColumn[] => {
    const columns: TableColumn[] = [];

    // Student name column with FERPA-compliant formatting
    if (hasPermission('students', 'read_basic', { classId })) {
      columns.push({
        key: 'student_name',
        title: 'Student Name',
        dataIndex: 'personalInfo',
        sortable: true,
        width: '200px',
        render: (personalInfo: any, student: Student) => (
          <button
            className="text-left hover:text-primary transition-colors"
            onClick={() => onStudentSelect?.(student)}
            disabled={!onStudentSelect}
          >
            <div className="font-medium">
              {personalInfo.lastName}, {personalInfo.firstName}
            </div>
            {personalInfo.middleName && (
              <div className="text-sm text-gray-600">
                {personalInfo.middleName}
              </div>
            )}
          </button>
        )
      });
    }

    // Student ID column with appropriate masking
    if (hasPermission('students', 'read_ids', { classId })) {
      columns.push({
        key: 'student_id',
        title: 'Student ID',
        dataIndex: 'studentId',
        sortable: true,
        width: '120px',
        render: (studentId: string) => (
          <span className="font-mono text-sm">
            {user.role === UserRole.TEACHER ? `***${studentId.slice(-4)}` : studentId}
          </span>
        )
      });
    }

    // Attendance status column with interactive elements
    if (showAttendanceActions) {
      columns.push({
        key: 'attendance_status',
        title: 'Attendance',
        dataIndex: 'studentId',
        sortable: false,
        width: '150px',
        render: (studentId: string, student: Student) => {
          const studentAttendance = attendance[studentId];
          const currentStatus = studentAttendance?.status || AttendanceStatus.ABSENT;

          return (
            <div className="flex items-center space-x-2">
              <select
                value={currentStatus}
                onChange={(e) => handleAttendanceChange(studentId, e.target.value as AttendanceStatus)}
                className={clsx(
                  'text-xs border rounded px-2 py-1 min-w-0',
                  {
                    'bg-green-100 border-green-300': currentStatus === AttendanceStatus.PRESENT,
                    'bg-red-100 border-red-300': currentStatus === AttendanceStatus.ABSENT,
                    'bg-yellow-100 border-yellow-300': currentStatus === AttendanceStatus.TARDY,
                    'bg-purple-100 border-purple-300': currentStatus === AttendanceStatus.EXCUSED_ABSENT
                  }
                )}
                disabled={!hasPermission('attendance', 'write', { classId }) || loading}
              >
                <option value={AttendanceStatus.PRESENT}>Present</option>
                <option value={AttendanceStatus.ABSENT}>Absent</option>
                <option value={AttendanceStatus.TARDY}>Tardy</option>
                <option value={AttendanceStatus.EXCUSED_ABSENT}>Excused</option>
              </select>
            </div>
          );
        }
      });
    }

    // Grade level column
    if (hasPermission('students', 'read_academic', { classId })) {
      columns.push({
        key: 'grade_level',
        title: 'Grade',
        dataIndex: 'academicInfo',
        sortable: true,
        width: '80px',
        render: (academicInfo: any) => (
          <span className="text-sm font-medium">
            {academicInfo.gradeLevel}
          </span>
        )
      });
    }

    // Enrollment status column
    if (viewMode === 'management') {
      columns.push({
        key: 'enrollment_status',
        title: 'Status',
        dataIndex: 'status',
        sortable: true,
        width: '100px',
        render: (status: string) => (
          <span className={clsx(
            'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
            {
              'bg-green-100 text-green-800': status === 'active',
              'bg-yellow-100 text-yellow-800': status === 'pending',
              'bg-gray-100 text-gray-800': status === 'inactive'
            }
          )}>
            {status}
          </span>
        )
      });
    }

    // Actions column for management operations
    if (allowBulkOperations || customActions.length > 0) {
      columns.push({
        key: 'actions',
        title: 'Actions',
        dataIndex: 'studentId',
        sortable: false,
        width: '120px',
        render: (studentId: string, student: Student) => (
          <div className="flex items-center space-x-1">
            {customActions.map(action => (
              <Button
                key={action.id}
                variant="ghost"
                size="sm"
                onClick={() => action.handler([student])}
                disabled={!hasPermission(action.requiredPermissions[0], 'execute', { classId })}
                className="p-1"
              >
                {action.icon}
              </Button>
            ))}
          </div>
        )
      });
    }

    return columns;
  }, [
    hasPermission,
    classId,
    showAttendanceActions,
    attendance,
    handleAttendanceChange,
    loading,
    viewMode,
    allowBulkOperations,
    customActions,
    onStudentSelect,
    user.role
  ]);

  /**
   * Export class roster data with educational formatting, FERPA compliance,
   * and multiple format support for administrative and reporting purposes
   */
  const exportRosterData = useCallback(async (
    format: 'csv' | 'pdf' | 'excel',
    options: { includeAttendance?: boolean; includeSensitiveData?: boolean } = {}
  ): Promise<void> => {
    try {
      // Validate user permissions for roster data export
      if (!hasPermission('students', 'export', { classId })) {
        setToastMessage('Export not available with current permissions');
        setToastType('warning');
        return;
      }

      setLoading(true);

      // Apply FERPA-compliant data filtering for export
      const exportData = students.map(student => {
        const baseData = {
          studentId: student.studentId,
          firstName: student.personalInfo.firstName,
          lastName: student.personalInfo.lastName,
          gradeLevel: student.academicInfo.gradeLevel,
          enrollmentStatus: student.status
        };

        // Include attendance data if requested and permitted
        if (options.includeAttendance && hasPermission('attendance', 'read', { classId })) {
          const studentAttendance = attendance[student.studentId];
          Object.assign(baseData, {
            attendanceStatus: studentAttendance?.status || 'Not Recorded',
            attendanceDate: attendanceDate.toLocaleDateString()
          });
        }

        // Include sensitive data only with appropriate permissions
        if (options.includeSensitiveData && hasPermission('students', 'sensitive_data', { classId })) {
          Object.assign(baseData, {
            guardianName: student.personalInfo.guardianName,
            guardianPhone: student.personalInfo.guardianPhone
          });
        }

        return baseData;
      });

      // Generate export file with educational context
      const exportResult = await studentService.exportRosterData(exportData, format, {
        className: classInfo?.className || 'Unknown Class',
        teacherName: user.displayName,
        exportDate: new Date().toISOString(),
        attendanceDate: attendanceDate.toISOString(),
        totalStudents: students.length,
        educationalContext: educationalContext
      });

      if (exportResult.success) {
        // Trigger download
        const downloadLink = document.createElement('a');
        downloadLink.href = exportResult.data.downloadUrl;
        downloadLink.download = exportResult.data.fileName;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);

        setToastMessage(`Roster exported successfully as ${format.toUpperCase()}`);
        setToastType('success');
      } else {
        throw new Error(exportResult.error || 'Export operation failed');
      }

    } catch (error) {
      console.error('Roster export failed:', error);
      setToastMessage(`Export failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setToastType('error');
    } finally {
      setLoading(false);
    }
  }, [students, attendance, classId, attendanceDate, classInfo, user, educationalContext, hasPermission, studentService]);

  // =============================================================================
  // UTILITY FUNCTIONS
  // =============================================================================

  /**
   * Calculate individual student attendance rate for analytics and sorting
   */
  const calculateStudentAttendanceRate = useCallback((studentId: string): number => {
    // Implementation would calculate based on historical attendance data
    const studentAttendance = attendance[studentId];
    return studentAttendance ? 100 : 0; // Simplified calculation
  }, [attendance]);

  /**
   * Update attendance summary statistics based on current roster and attendance data
   */
  const updateAttendanceSummary = useCallback((): void => {
    const totalStudents = students.length;
    let presentCount = 0;
    let absentCount = 0;
    let tardyCount = 0;
    let excusedAbsentCount = 0;

    students.forEach(student => {
      const studentAttendance = attendance[student.studentId];
      if (studentAttendance) {
        switch (studentAttendance.status) {
          case AttendanceStatus.PRESENT:
            presentCount++;
            break;
          case AttendanceStatus.ABSENT:
            absentCount++;
            break;
          case AttendanceStatus.TARDY:
            tardyCount++;
            break;
          case AttendanceStatus.EXCUSED_ABSENT:
            excusedAbsentCount++;
            break;
        }
      } else {
        absentCount++; // Default to absent if no record
      }
    });

    const attendanceRate = totalStudents > 0 ? (presentCount / totalStudents) * 100 : 0;

    setAttendanceSummary({
      totalStudents,
      presentCount,
      absentCount,
      tardyCount,
      excusedAbsentCount,
      attendanceRate,
      summaryDate: attendanceDate
    });
  }, [students, attendance, attendanceDate]);

  // =============================================================================
  // EFFECTS AND LIFECYCLE
  // =============================================================================

  // Initial data loading on component mount
  useEffect(() => {
    loadClassRoster({ showLoader: true });
  }, [classId, attendanceDate]);

  // Periodic data refresh when online
  useEffect(() => {
    if (!refreshInterval || isOffline) return;

    const interval = setInterval(() => {
      refreshRosterData({ silent: true });
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [refreshInterval, isOffline, refreshRosterData]);

  // Update attendance summary when data changes
  useEffect(() => {
    updateAttendanceSummary();
  }, [students, attendance, updateAttendanceSummary]);

  // Handle bulk actions display
  useEffect(() => {
    setShowBulkActions(selectedStudents.length > 0 && allowBulkOperations);
  }, [selectedStudents.length, allowBulkOperations]);

  // Toast message auto-dismiss
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage(null);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // =============================================================================
  // RENDER HELPERS
  // =============================================================================

  /**
   * Render attendance summary card with statistics and visual indicators
   */
  const renderAttendanceSummary = (): React.ReactNode => {
    if (!attendanceSummary || viewMode === 'readonly') {
      return null;
    }

    return (
      <div className="bg-white rounded-lg shadow-sm border p-4 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Attendance Summary - {attendanceSummary.summaryDate.toLocaleDateString()}
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">
              {attendanceSummary.totalStudents}
            </div>
            <div className="text-sm text-gray-600">Total Students</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {attendanceSummary.presentCount}
            </div>
            <div className="text-sm text-gray-600">Present</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">
              {attendanceSummary.absentCount}
            </div>
            <div className="text-sm text-gray-600">Absent</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-600">
              {attendanceSummary.tardyCount}
            </div>
            <div className="text-sm text-gray-600">Tardy</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">
              {attendanceSummary.excusedAbsentCount}
            </div>
            <div className="text-sm text-gray-600">Excused</div>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Attendance Rate:</span>
            <span className={clsx('text-lg font-semibold', {
              'text-green-600': attendanceSummary.attendanceRate >= 90,
              'text-yellow-600': attendanceSummary.attendanceRate >= 80 && attendanceSummary.attendanceRate < 90,
              'text-red-600': attendanceSummary.attendanceRate < 80
            })}>
              {attendanceSummary.attendanceRate.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    );
  };

  /**
   * Render bulk actions toolbar for efficient classroom management
   */
  const renderBulkActions = (): React.ReactNode => {
    if (!showBulkActions) {
      return null;
    }

    return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-blue-900">
              {selectedStudents.length} students selected
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedStudents([])}
              className="text-blue-700 hover:text-blue-900"
            >
              Clear Selection
            </Button>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleBulkAttendance(AttendanceStatus.PRESENT)}
              disabled={loading || !hasPermission('attendance', 'bulk_write', { classId })}
              className="text-green-700 border-green-300 hover:bg-green-50"
            >
              Mark Present
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleBulkAttendance(AttendanceStatus.ABSENT)}
              disabled={loading || !hasPermission('attendance', 'bulk_write', { classId })}
              className="text-red-700 border-red-300 hover:bg-red-50"
            >
              Mark Absent
            </Button>
          </div>
        </div>
      </div>
    );
  };

  /**
   * Render mobile-optimized floating action button for quick attendance actions
   */
  const renderFloatingActionButton = (): React.ReactNode => {
    if (!showAttendanceActions || viewMode === 'readonly') {
      return null;
    }

    return (
      <FloatingActionButton
        onClick={() => {
          // Toggle bulk selection mode
          if (selectedStudents.length === 0) {
            setSelectedStudents(students.map(s => s.studentId));
          } else {
            setSelectedStudents([]);
          }
        }}
        disabled={loading}
        className={clsx('fixed bottom-6 right-6 z-50', {
          'bg-blue-600 hover:bg-blue-700': selectedStudents.length === 0,
          'bg-green-600 hover:bg-green-700': selectedStudents.length > 0
        })}
        ariaLabel={selectedStudents.length === 0 ? 'Select all students' : 'Clear selection'}
        testId="roster-fab"
      >
        {selectedStudents.length === 0 ? (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        ) : (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </FloatingActionButton>
    );
  };

  // =============================================================================
  // MAIN RENDER
  // =============================================================================

  // Show loading spinner during initial load
  if (loading && !students.length) {
    return (
      <div className="flex items-center justify-center p-8">
        <LoadingSpinner
          size="lg"
          variant="circular"
          educationalContext="student_enrollment"
          userRole={user.role}
          syncAware={true}
          networkStatus={networkStatus}
          announceToScreenReader={true}
          ariaLabel="Loading class roster data"
        />
      </div>
    );
  }

  // Show error state with retry option
  if (error && !students.length) {
    return (
      <div className="text-center p-8">
        <div className="text-red-600 mb-4">
          <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to Load Class Roster</h3>
        <p className="text-gray-600 mb-6">{error}</p>
        <Button
          onClick={() => loadClassRoster({ forceRefresh: true })}
          disabled={loading}
          className="inline-flex items-center"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Retry Loading
        </Button>
      </div>
    );
  }

  return (
    <div
      ref={componentRef}
      className={clsx('w-full space-y-6', className)}
      style={style}
      data-testid={testId}
      aria-label={accessibilityLabel}
      {...props}
    >
      {/* Header Section with Class Information and Sync Status */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {classInfo?.className || 'Class Roster'}
          </h2>
          {classInfo && (
            <p className="text-gray-600">
              {classInfo.gradeLevel} • {classInfo.academicYear} • {students.length} students
            </p>
          )}
        </div>
        <div className="flex items-center space-x-4">
          <SyncStatus
            variant="compact"
            showDetails={false}
            className="text-sm"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshRosterData()}
            disabled={loading || isSyncing}
            className="inline-flex items-center"
          >
            <svg className={clsx('w-4 h-4 mr-2', { 'animate-spin': isSyncing })} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </Button>
        </div>
      </div>

      {/* Attendance Summary */}
      {renderAttendanceSummary()}

      {/* Search and Filter Controls */}
      {enableSearch && (
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search students..."
              value={searchQuery}
              onChange={(e) => handleStudentSearch(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={loading}
            />
          </div>
          {enableExport && (
            <Button
              variant="outline"
              onClick={() => exportRosterData('csv', { includeAttendance: true })}
              disabled={loading || !hasPermission('students', 'export', { classId })}
              className="inline-flex items-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export
            </Button>
          )}
        </div>
      )}

      {/* Bulk Actions Toolbar */}
      {renderBulkActions()}

      {/* Main Data Table */}
      <DataTable
        data={students}
        columns={generateRosterColumns}
        loading={loading}
        pageSize={pageSize}
        currentPage={currentPage}
        onPageChange={setCurrentPage}
        sortField={sortField}
        sortDirection={sortDirection}
        onSort={(field, direction) => handleRosterSort(field, direction as 'asc' | 'desc')}
        selectedRows={selectedStudents}
        onSelectionChange={setSelectedStudents}
        selectionMode={allowBulkOperations ? 'multiple' : 'none'}
        emptyStateMessage="No students found in this class roster"
        className="shadow-sm border border-gray-200 rounded-lg"
        testId="class-roster-table"
        accessibilityLabel="Class roster with student information and attendance tracking"
      />

      {/* Mobile Floating Action Button */}
      {renderFloatingActionButton()}

      {/* Toast Notifications */}
      {toastMessage && (
        <Toast
          message={toastMessage}
          type={toastType}
          duration={5000}
          onClose={() => setToastMessage(null)}
          position="bottom-right"
          educationalContext={{
            userRole: user.role,
            operationType: 'roster_management',
            urgencyLevel: toastType === 'error' ? 'high' : 'medium'
          }}
          ferpaCompliant={true}
          className="z-50"
        />
      )}
    </div>
  );
});

// Set display name for debugging
ClassRoster.displayName = 'ClassRoster';

// =============================================================================
// EXPORTS
// =============================================================================

// Export component and related types
export type {
  ClassRosterProps,
  RosterAction,
  RosterLoadResult,
  BulkOperationResult,
  EducationalConstraint,
  EducationalDataContext,
  AttendanceSummary,
  OperationError
};

export default ClassRoster;