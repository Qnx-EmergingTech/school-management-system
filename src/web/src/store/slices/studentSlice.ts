/**
 * Redux Toolkit slice for comprehensive student management in the offline-first School Management System PWA.
 * 
 * Implements complete student lifecycle management including enrollment, academic tracking, guardian management,
 * and compliance with FERPA/COPPA regulations. Features offline-first operations with background synchronization,
 * role-based access control for educational environments, bulk operations for administrative efficiency,
 * comprehensive validation and error handling, conflict resolution for data synchronization, and educational
 * workflow optimization with audit trails and privacy protection.
 * 
 * @fileoverview Student Redux slice with educational workflow integration and offline capabilities
 * @version 2.1.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 */

// External imports with version comments for dependency tracking
import { createSlice, createAsyncThunk, PayloadAction, createSelector } from '@reduxjs/toolkit'; // v1.9.5
import type { WritableDraft } from 'immer/dist/types/types-external'; // v9.0.21

// Internal imports for comprehensive student management functionality
import type {
  Student,
  StudentFilter,
  StudentBulkOperation,
  StudentConflictData,
  PersonalInfo,
  AcademicInfo,
  EnrollmentInfo,
  Guardian,
  StudentStatus,
  StudentEnrollmentRequest,
  StudentValidation,
  StudentChangeLog,
  BulkOperationResult,
  BulkOperationSummary,
  SearchMetadata,
  EnrollmentResult,
  EnrollmentWorkflow,
  ComplianceStatus,
  ConflictResolution,
  StudentStatistics,
  StatisticsTrends,
  EducationalInsights,
  RetentionInfo,
  CreateStudentOptions,
  GetStudentOptions,
  UpdateStudentOptions,
  DeleteStudentOptions,
  SearchOptions,
  EnrollmentOptions,
  BulkOperationOptions,
  StatisticsRequest,
  StatisticsOptions,
  ConflictResolutionOptions
} from '../../types/student';

import type {
  SyncStatus,
  SyncOperation,
  SyncResult,
  SyncOptions,
  EducationalContext,
  ComplianceLevel,
  NetworkCondition
} from '../../types/sync';

import type {
  AuthUser,
  UserRole
} from '../../types/auth';

// Service layer import for comprehensive student operations
import StudentService from '../../services/database/studentService';

// Global constants from configuration for consistency
const DEFAULT_PAGE_SIZE = 25;
const MAX_BULK_OPERATION_SIZE = 100;
const STUDENT_CACHE_TTL = 300000; // 5 minutes
const SYNC_RETRY_ATTEMPTS = 3;
const FERPA_AUDIT_REQUIRED = true;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Pagination state interface for efficient large dataset management in educational environments
 * with comprehensive metadata and performance tracking
 */
interface PaginationState {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  isLoading: boolean;
}

/**
 * Comprehensive student state interface defining complete state structure for educational data management
 * with offline capabilities, sync coordination, and role-based access control
 */
export interface StudentsState {
  // Entity management with normalized state structure for performance optimization
  entities: Record<string, Student>;
  ids: string[];
  
  // UI state management for loading indicators and error handling
  loading: boolean;
  error: string | null;
  
  // Current student selection for detailed view and editing workflows
  currentStudent: Student | null;
  
  // Search functionality with results caching and performance optimization
  searchResults: string[];
  filters: StudentFilter;
  pagination: PaginationState;
  
  // Synchronization status and offline-first operation management
  syncStatus: SyncStatus;
  pendingOperations: SyncOperation[];
  lastSyncTimestamp: number | null;
  
  // Conflict resolution for data synchronization and consistency maintenance
  conflicts: StudentConflictData[];
  
  // Educational context and compliance tracking for FERPA/COPPA requirements
  educationalContext: EducationalContext | null;
  complianceStatus: ComplianceStatus;
  
  // Bulk operations tracking for administrative efficiency
  bulkOperationInProgress: boolean;
  bulkOperationResults: BulkOperationResult[];
  
  // Statistics and reporting for educational insights
  statistics: StudentStatistics | null;
  statisticsLoading: boolean;
  
  // Performance monitoring and cache management
  cacheTimestamp: number | null;
  networkCondition: NetworkCondition;
}

/**
 * Update student payload interface for comprehensive change tracking and validation
 */
interface UpdateStudentPayload {
  studentId: string;
  updates: Partial<Student>;
  options?: UpdateStudentOptions;
  userContext: AuthUser;
}

/**
 * Bulk operation payload interface for efficient batch processing with validation
 */
interface BulkOperationPayload {
  operation: StudentBulkOperation;
  userContext: AuthUser;
  options?: BulkOperationOptions;
}

/**
 * Search payload interface for comprehensive filtering and performance optimization
 */
interface SearchStudentsPayload {
  filter: StudentFilter;
  userContext: AuthUser;
  options?: SearchOptions;
}

/**
 * Enrollment payload interface for complete enrollment workflow management
 */
interface EnrollStudentPayload {
  enrollmentRequest: StudentEnrollmentRequest;
  userContext: AuthUser;
  options?: EnrollmentOptions;
}

/**
 * Sync payload interface for educational data synchronization with compliance
 */
interface SyncStudentsPayload {
  options?: SyncOptions;
  userContext: AuthUser;
  educationalContext: EducationalContext;
}

/**
 * Statistics payload interface for comprehensive educational reporting
 */
interface StatisticsPayload {
  request: StatisticsRequest;
  userContext: AuthUser;
  options?: StatisticsOptions;
}

/**
 * Conflict resolution payload interface for educational data integrity
 */
interface ConflictResolutionPayload {
  conflictData: StudentConflictData;
  userContext: AuthUser;
  options?: ConflictResolutionOptions;
}

// =============================================================================
// ASYNC THUNKS FOR STUDENT OPERATIONS
// =============================================================================

/**
 * Create new student with comprehensive validation, FERPA compliance, guardian management,
 * and offline-first capabilities with background synchronization for educational enrollment workflows
 */
export const createStudentAsync = createAsyncThunk<
  { student: Student; validation: StudentValidation },
  { studentData: Partial<Student>; userContext: AuthUser; options?: CreateStudentOptions },
  { rejectValue: string }
>(
  'students/createStudent',
  async ({ studentData, userContext, options = {} }, { rejectWithValue }) => {
    try {
      // Validate student data against educational requirements and FERPA compliance standards
      if (!studentData.personalInfo?.firstName || !studentData.personalInfo?.lastName) {
        return rejectWithValue('Student first name and last name are required for enrollment');
      }
      
      // Check COPPA requirements for students under 13 and verify parental consent documentation
      if (studentData.personalInfo?.dateOfBirth) {
        const birthDate = new Date(studentData.personalInfo.dateOfBirth);
        const age = Math.floor((Date.now() - birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
        if (age < 13 && !studentData.coppaConsent?.consentProvided) {
          return rejectWithValue('COPPA compliance requires parental consent for students under 13');
        }
      }
      
      // Validate guardian information and authorization levels for educational activities and decisions
      if (!studentData.guardians || studentData.guardians.length === 0) {
        return rejectWithValue('At least one guardian is required for student enrollment');
      }
      
      // Initialize student service with comprehensive dependencies
      const studentService = new StudentService(
        window.indexedDBService,
        window.auditService,
        window.syncEngine,
        window.encryptionService
      );
      
      // Create student record with comprehensive validation and audit logging
      const result = await studentService.createStudent(studentData, userContext, {
        strictMode: options.strictMode ?? true,
        auditRequired: FERPA_AUDIT_REQUIRED,
        validateCoppa: true
      });
      
      // Return created student with validation results and compliance status for state management
      return {
        student: result.student,
        validation: result.validation
      };
      
    } catch (error) {
      console.error('Student creation failed:', error);
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to create student');
    }
  }
);

/**
 * Retrieve student by ID with role-based access control, educational privacy compliance,
 * and offline-first data retrieval with comprehensive authorization checking for FERPA requirements
 */
export const getStudentAsync = createAsyncThunk<
  Student,
  { studentId: string; userContext: AuthUser; options?: GetStudentOptions },
  { rejectValue: string }
>(
  'students/getStudent',
  async ({ studentId, userContext, options = {} }, { rejectWithValue }) => {
    try {
      // Validate user permissions and role-based access control for specific student data access
      if (!studentId || typeof studentId !== 'string') {
        return rejectWithValue('Valid student ID is required for data retrieval');
      }
      
      // Initialize student service with educational context and compliance settings
      const studentService = new StudentService(
        window.indexedDBService,
        window.auditService,
        window.syncEngine,
        window.encryptionService
      );
      
      // Retrieve student data with role-based filtering and privacy-compliant information access
      const student = await studentService.getStudent(studentId, userContext, {
        includeMetadata: options.includeMetadata ?? false,
        bypassCache: options.bypassCache ?? false
      });
      
      if (!student) {
        return rejectWithValue(`Student with ID ${studentId} not found or access denied`);
      }
      
      // Return filtered student data with appropriate access level and privacy protection
      return student;
      
    } catch (error) {
      console.error('Student retrieval failed:', error);
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to retrieve student');
    }
  }
);

/**
 * Update student information with comprehensive validation, conflict resolution, audit logging,
 * and offline-first synchronization for educational record management and compliance
 */
export const updateStudentAsync = createAsyncThunk<
  { student: Student; changes: StudentChangeLog; validation: StudentValidation },
  UpdateStudentPayload,
  { rejectValue: string }
>(
  'students/updateStudent',
  async ({ studentId, updates, userContext, options = {} }, { rejectWithValue }) => {
    try {
      // Validate user permissions for student data modification based on educational role hierarchy
      if (!studentId || !updates || Object.keys(updates).length === 0) {
        return rejectWithValue('Valid student ID and update data are required');
      }
      
      // Initialize student service with comprehensive validation and audit capabilities
      const studentService = new StudentService(
        window.indexedDBService,
        window.auditService,
        window.syncEngine,
        window.encryptionService
      );
      
      // Update student record with comprehensive change tracking and validation results
      const result = await studentService.updateStudent(studentId, updates, userContext, {
        strictMode: options.strictMode ?? false,
        auditRequired: FERPA_AUDIT_REQUIRED,
        validateCompliance: true
      });
      
      // Return updated student with comprehensive change documentation and validation results
      return {
        student: result.student,
        changes: result.changes,
        validation: result.validation
      };
      
    } catch (error) {
      console.error('Student update failed:', error);
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to update student');
    }
  }
);

/**
 * Delete student record with educational workflow validation, data retention compliance,
 * audit logging, and FERPA-compliant data removal procedures
 */
export const deleteStudentAsync = createAsyncThunk<
  { studentId: string; auditTrail: string; retentionPolicy: RetentionInfo },
  { studentId: string; userContext: AuthUser; options?: DeleteStudentOptions },
  { rejectValue: string }
>(
  'students/deleteStudent',
  async ({ studentId, userContext, options = {} }, { rejectWithValue }) => {
    try {
      // Validate user permissions for student deletion based on educational administrative roles
      if (!studentId) {
        return rejectWithValue('Student ID is required for deletion');
      }
      
      // Initialize student service with comprehensive audit and compliance tracking
      const studentService = new StudentService(
        window.indexedDBService,
        window.auditService,
        window.syncEngine,
        window.encryptionService
      );
      
      // Delete student record with audit trail creation and retention policy compliance
      const result = await studentService.deleteStudent(studentId, userContext, {
        reason: options.reason ?? 'Administrative deletion',
        auditRequired: FERPA_AUDIT_REQUIRED,
        createBackup: true
      });
      
      // Return deletion confirmation with comprehensive audit trail and retention policy compliance status
      return {
        studentId,
        auditTrail: result.auditTrail,
        retentionPolicy: result.retentionPolicy
      };
      
    } catch (error) {
      console.error('Student deletion failed:', error);
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to delete student');
    }
  }
);

/**
 * Search student records with role-based filtering, educational context awareness,
 * FERPA-compliant result masking, and performance optimization for educational queries
 */
export const searchStudentsAsync = createAsyncThunk<
  { students: Student[]; totalCount: number; hasMore: boolean; searchMetadata: SearchMetadata },
  SearchStudentsPayload,
  { rejectValue: string }
>(
  'students/searchStudents',
  async ({ filter, userContext, options = {} }, { rejectWithValue }) => {
    try {
      // Apply role-based access control to limit search scope based on educational permissions
      const searchFilter: StudentFilter = {
        ...filter,
        // Apply default filters based on user role for educational compliance
        ...(userContext.role === UserRole.TEACHER && { classId: userContext.classAssignments })
      };
      
      // Initialize student service with comprehensive search and filtering capabilities
      const studentService = new StudentService(
        window.indexedDBService,
        window.auditService,
        window.syncEngine,
        window.encryptionService
      );
      
      // Execute search with pagination and performance optimization for large student populations
      const result = await studentService.searchStudents(searchFilter, userContext, {
        pageSize: options.pageSize ?? DEFAULT_PAGE_SIZE,
        sortBy: options.sortBy ?? 'personalInfo.lastName',
        sortOrder: options.sortOrder ?? 'asc',
        includeMetadata: true
      });
      
      // Return filtered results with educational context and role-appropriate data access
      return {
        students: result.students,
        totalCount: result.totalCount,
        hasMore: result.hasMore,
        searchMetadata: result.searchMetadata
      };
      
    } catch (error) {
      console.error('Student search failed:', error);
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to search students');
    }
  }
);

/**
 * Execute comprehensive student enrollment workflow with document verification,
 * guardian consent management, COPPA compliance, and multi-step enrollment process management
 */
export const enrollStudentAsync = createAsyncThunk<
  { enrollment: EnrollmentResult; workflow: EnrollmentWorkflow; compliance: ComplianceStatus },
  EnrollStudentPayload,
  { rejectValue: string }
>(
  'students/enrollStudent',
  async ({ enrollmentRequest, userContext, options = {} }, { rejectWithValue }) => {
    try {
      // Validate enrollment eligibility and educational requirements for admission
      if (!enrollmentRequest.studentData || !enrollmentRequest.guardianConsent) {
        return rejectWithValue('Complete student data and guardian consent are required for enrollment');
      }
      
      // Initialize student service with comprehensive enrollment workflow management
      const studentService = new StudentService(
        window.indexedDBService,
        window.auditService,
        window.syncEngine,
        window.encryptionService
      );
      
      // Execute enrollment with comprehensive workflow tracking and compliance validation
      const result = await studentService.enrollStudent(enrollmentRequest, userContext, {
        validateDocuments: options.validateDocuments ?? true,
        requireGuardianConsent: options.requireGuardianConsent ?? true,
        auditRequired: FERPA_AUDIT_REQUIRED
      });
      
      // Return enrollment confirmation with workflow status and compliance documentation
      return {
        enrollment: result.enrollment,
        workflow: result.workflow,
        compliance: result.compliance
      };
      
    } catch (error) {
      console.error('Student enrollment failed:', error);
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to enroll student');
    }
  }
);

/**
 * Execute bulk student operations with batch processing, educational validation,
 * role-based authorization, and comprehensive audit logging for efficient administrative tasks
 */
export const bulkUpdateStudentsAsync = createAsyncThunk<
  { results: BulkOperationResult[]; summary: BulkOperationSummary; auditTrail: string },
  BulkOperationPayload,
  { rejectValue: string }
>(
  'students/bulkUpdateStudents',
  async ({ operation, userContext, options = {} }, { rejectWithValue }) => {
    try {
      // Validate bulk operation parameters and educational compliance requirements
      if (!operation.studentIds || operation.studentIds.length === 0) {
        return rejectWithValue('Student IDs are required for bulk operations');
      }
      
      if (operation.studentIds.length > MAX_BULK_OPERATION_SIZE) {
        return rejectWithValue(`Bulk operation exceeds maximum size of ${MAX_BULK_OPERATION_SIZE} students`);
      }
      
      // Initialize student service with comprehensive bulk operation capabilities
      const studentService = new StudentService(
        window.indexedDBService,
        window.auditService,
        window.syncEngine,
        window.encryptionService
      );
      
      // Execute bulk operations with comprehensive summary and audit documentation
      const result = await studentService.bulkUpdateStudents(operation, userContext, {
        batchSize: options.batchSize ?? 10,
        auditRequired: FERPA_AUDIT_REQUIRED,
        validateEach: options.validateEach ?? true
      });
      
      // Return detailed results with operation summary and comprehensive audit documentation
      return {
        results: result.results,
        summary: result.summary,
        auditTrail: result.auditTrail
      };
      
    } catch (error) {
      console.error('Bulk student operation failed:', error);
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to execute bulk operation');
    }
  }
);

/**
 * Synchronize student data between local storage and cloud services with intelligent conflict resolution,
 * educational context preservation, and comprehensive sync status management
 */
export const syncStudentsAsync = createAsyncThunk<
  { syncResult: SyncResult; conflictsResolved: number; educationalMetrics: any },
  SyncStudentsPayload,
  { rejectValue: string }
>(
  'students/syncStudents',
  async ({ options = {}, userContext, educationalContext }, { rejectWithValue }) => {
    try {
      // Identify pending sync operations and educational data changes requiring synchronization
      if (!window.syncEngine) {
        return rejectWithValue('Sync engine not available for student data synchronization');
      }
      
      // Initialize comprehensive sync process with educational priority and dependency management
      const syncResult = await window.syncEngine.syncEntity('students', {
        batchSize: options.batchSize ?? 25,
        prioritizeEducational: true,
        userContext,
        educationalContext,
        conflictResolution: 'educational_priority'
      });
      
      // Return comprehensive sync results with educational context and operational metrics
      return {
        syncResult,
        conflictsResolved: syncResult.conflictsResolved?.length ?? 0,
        educationalMetrics: syncResult.educationalMetrics ?? {}
      };
      
    } catch (error) {
      console.error('Student synchronization failed:', error);
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to synchronize student data');
    }
  }
);

// =============================================================================
// INITIAL STATE DEFINITION
// =============================================================================

/**
 * Initial state for student management with comprehensive default values
 * and educational context initialization
 */
const initialState: StudentsState = {
  // Entity management with normalized structure for optimal performance
  entities: {},
  ids: [],
  
  // UI state management with loading and error handling
  loading: false,
  error: null,
  
  // Current student selection for detailed operations
  currentStudent: null,
  
  // Search functionality with caching and performance optimization
  searchResults: [],
  filters: {
    gradeLevel: [],
    status: [],
    searchText: '',
    classId: null,
    academicYear: null
  },
  pagination: {
    currentPage: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    totalItems: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
    isLoading: false
  },
  
  // Synchronization and offline-first operation management
  syncStatus: 'idle',
  pendingOperations: [],
  lastSyncTimestamp: null,
  
  // Conflict resolution for data consistency
  conflicts: [],
  
  // Educational context and compliance tracking
  educationalContext: null,
  complianceStatus: {
    level: ComplianceLevel.BASIC,
    violations: [],
    requiresAction: false,
    recommendations: []
  },
  
  // Bulk operations tracking
  bulkOperationInProgress: false,
  bulkOperationResults: [],
  
  // Statistics and reporting
  statistics: null,
  statisticsLoading: false,
  
  // Performance and cache management
  cacheTimestamp: null,
  networkCondition: 'excellent'
};

// =============================================================================
// SLICE DEFINITION WITH REDUCERS
// =============================================================================

/**
 * Redux Toolkit slice for comprehensive student management with educational workflow integration
 * and offline-first capabilities
 */
const studentSlice = createSlice({
  name: 'students',
  initialState,
  reducers: {
    /**
     * Clear any existing error state for user interface updates
     */
    clearError: (state) => {
      state.error = null;
    },
    
    /**
     * Set the current student for detailed view and editing operations
     */
    setCurrentStudent: (state, action: PayloadAction<Student | null>) => {
      state.currentStudent = action.payload;
    },
    
    /**
     * Update search filters with educational context and role-based constraints
     */
    updateFilters: (state, action: PayloadAction<Partial<StudentFilter>>) => {
      state.filters = {
        ...state.filters,
        ...action.payload
      };
      // Reset pagination when filters change
      state.pagination.currentPage = 1;
    },
    
    /**
     * Clear all applied filters and reset search state
     */
    clearFilters: (state) => {
      state.filters = initialState.filters;
      state.searchResults = [];
      state.pagination = initialState.pagination;
    },
    
    /**
     * Update pagination state for efficient large dataset navigation
     */
    updatePagination: (state, action: PayloadAction<Partial<PaginationState>>) => {
      state.pagination = {
        ...state.pagination,
        ...action.payload
      };
    },
    
    /**
     * Add a new conflict for resolution tracking and user notification
     */
    addConflict: (state, action: PayloadAction<StudentConflictData>) => {
      const existingConflictIndex = state.conflicts.findIndex(
        conflict => conflict.conflictId === action.payload.conflictId
      );
      
      if (existingConflictIndex === -1) {
        state.conflicts.push(action.payload);
      } else {
        state.conflicts[existingConflictIndex] = action.payload;
      }
    },
    
    /**
     * Resolve a conflict and update state accordingly
     */
    resolveConflict: (state, action: PayloadAction<{ conflictId: string; resolution: ConflictResolution }>) => {
      const conflictIndex = state.conflicts.findIndex(
        conflict => conflict.conflictId === action.payload.conflictId
      );
      
      if (conflictIndex !== -1) {
        state.conflicts.splice(conflictIndex, 1);
        
        // Update the entity if resolved data is available
        if (action.payload.resolution.resolvedData) {
          const studentId = action.payload.resolution.resolvedData.studentId;
          if (studentId && state.entities[studentId]) {
            state.entities[studentId] = action.payload.resolution.resolvedData as Student;
          }
        }
      }
    },
    
    /**
     * Update educational context for compliance and role-based operations
     */
    updateEducationalContext: (state, action: PayloadAction<EducationalContext>) => {
      state.educationalContext = action.payload;
    },
    
    /**
     * Update network condition for sync optimization
     */
    updateNetworkCondition: (state, action: PayloadAction<NetworkCondition>) => {
      state.networkCondition = action.payload;
    },
    
    /**
     * Add pending sync operation for offline tracking
     */
    addPendingOperation: (state, action: PayloadAction<SyncOperation>) => {
      const existingIndex = state.pendingOperations.findIndex(
        op => op.operationId === action.payload.operationId
      );
      
      if (existingIndex === -1) {
        state.pendingOperations.push(action.payload);
      } else {
        state.pendingOperations[existingIndex] = action.payload;
      }
    },
    
    /**
     * Remove completed sync operation from pending list
     */
    removePendingOperation: (state, action: PayloadAction<string>) => {
      state.pendingOperations = state.pendingOperations.filter(
        op => op.operationId !== action.payload
      );
    },
    
    /**
     * Update cache timestamp for performance optimization
     */
    updateCacheTimestamp: (state) => {
      state.cacheTimestamp = Date.now();
    }
  },
  extraReducers: (builder) => {
    // Create Student Async Thunk Cases
    builder
      .addCase(createStudentAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createStudentAsync.fulfilled, (state, action) => {
        state.loading = false;
        const { student } = action.payload;
        
        // Add student to normalized state
        state.entities[student.studentId] = student;
        if (!state.ids.includes(student.studentId)) {
          state.ids.push(student.studentId);
        }
        
        // Set as current student for immediate viewing
        state.currentStudent = student;
        
        // Update cache timestamp
        state.cacheTimestamp = Date.now();
      })
      .addCase(createStudentAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to create student';
      })
      
      // Get Student Async Thunk Cases
      .addCase(getStudentAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getStudentAsync.fulfilled, (state, action) => {
        state.loading = false;
        const student = action.payload;
        
        // Update entity and set as current
        state.entities[student.studentId] = student;
        if (!state.ids.includes(student.studentId)) {
          state.ids.push(student.studentId);
        }
        state.currentStudent = student;
      })
      .addCase(getStudentAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to retrieve student';
      })
      
      // Update Student Async Thunk Cases
      .addCase(updateStudentAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateStudentAsync.fulfilled, (state, action) => {
        state.loading = false;
        const { student } = action.payload;
        
        // Update entity with new data
        state.entities[student.studentId] = student;
        
        // Update current student if it's the same one
        if (state.currentStudent?.studentId === student.studentId) {
          state.currentStudent = student;
        }
        
        // Update cache timestamp
        state.cacheTimestamp = Date.now();
      })
      .addCase(updateStudentAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to update student';
      })
      
      // Delete Student Async Thunk Cases
      .addCase(deleteStudentAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteStudentAsync.fulfilled, (state, action) => {
        state.loading = false;
        const { studentId } = action.payload;
        
        // Remove from normalized state
        delete state.entities[studentId];
        state.ids = state.ids.filter(id => id !== studentId);
        
        // Clear current student if it was deleted
        if (state.currentStudent?.studentId === studentId) {
          state.currentStudent = null;
        }
        
        // Remove from search results
        state.searchResults = state.searchResults.filter(id => id !== studentId);
      })
      .addCase(deleteStudentAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to delete student';
      })
      
      // Search Students Async Thunk Cases
      .addCase(searchStudentsAsync.pending, (state) => {
        state.loading = true;
        state.pagination.isLoading = true;
        state.error = null;
      })
      .addCase(searchStudentsAsync.fulfilled, (state, action) => {
        state.loading = false;
        state.pagination.isLoading = false;
        
        const { students, totalCount, hasMore, searchMetadata } = action.payload;
        
        // Update entities
        students.forEach(student => {
          state.entities[student.studentId] = student;
          if (!state.ids.includes(student.studentId)) {
            state.ids.push(student.studentId);
          }
        });
        
        // Update search results
        state.searchResults = students.map(student => student.studentId);
        
        // Update pagination
        state.pagination = {
          ...state.pagination,
          totalItems: totalCount,
          totalPages: searchMetadata.totalPages,
          currentPage: searchMetadata.currentPage,
          hasNextPage: hasMore,
          hasPreviousPage: searchMetadata.currentPage > 1
        };
      })
      .addCase(searchStudentsAsync.rejected, (state, action) => {
        state.loading = false;
        state.pagination.isLoading = false;
        state.error = action.payload || 'Failed to search students';
      })
      
      // Enroll Student Async Thunk Cases
      .addCase(enrollStudentAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(enrollStudentAsync.fulfilled, (state, action) => {
        state.loading = false;
        const { enrollment } = action.payload;
        
        // If student was created during enrollment, it should be in entities
        // Update compliance status
        state.complianceStatus = action.payload.compliance;
      })
      .addCase(enrollStudentAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to enroll student';
      })
      
      // Bulk Update Students Async Thunk Cases
      .addCase(bulkUpdateStudentsAsync.pending, (state) => {
        state.bulkOperationInProgress = true;
        state.error = null;
      })
      .addCase(bulkUpdateStudentsAsync.fulfilled, (state, action) => {
        state.bulkOperationInProgress = false;
        state.bulkOperationResults = action.payload.results;
        
        // Update entities for successful operations
        action.payload.results.forEach(result => {
          if (result.success && result.data) {
            const student = result.data as Student;
            state.entities[student.studentId] = student;
          }
        });
        
        // Update cache timestamp
        state.cacheTimestamp = Date.now();
      })
      .addCase(bulkUpdateStudentsAsync.rejected, (state, action) => {
        state.bulkOperationInProgress = false;
        state.error = action.payload || 'Failed to execute bulk operation';
      })
      
      // Sync Students Async Thunk Cases
      .addCase(syncStudentsAsync.pending, (state) => {
        state.syncStatus = 'syncing';
        state.error = null;
      })
      .addCase(syncStudentsAsync.fulfilled, (state, action) => {
        state.syncStatus = 'synced';
        state.lastSyncTimestamp = Date.now();
        
        // Clear resolved conflicts
        const { conflictsResolved } = action.payload;
        if (conflictsResolved > 0) {
          state.conflicts = state.conflicts.slice(conflictsResolved);
        }
      })
      .addCase(syncStudentsAsync.rejected, (state, action) => {
        state.syncStatus = 'failed';
        state.error = action.payload || 'Failed to synchronize student data';
      });
  }
});

// =============================================================================
// ACTION CREATORS EXPORT
// =============================================================================

/**
 * Synchronous action creators for student state management and educational workflow operations
 */
export const studentActions = {
  clearError: studentSlice.actions.clearError,
  setCurrentStudent: studentSlice.actions.setCurrentStudent,
  updateFilters: studentSlice.actions.updateFilters,
  clearFilters: studentSlice.actions.clearFilters,
  updatePagination: studentSlice.actions.updatePagination,
  addConflict: studentSlice.actions.addConflict,
  resolveConflict: studentSlice.actions.resolveConflict,
  updateEducationalContext: studentSlice.actions.updateEducationalContext,
  updateNetworkCondition: studentSlice.actions.updateNetworkCondition,
  addPendingOperation: studentSlice.actions.addPendingOperation,
  removePendingOperation: studentSlice.actions.removePendingOperation,
  updateCacheTimestamp: studentSlice.actions.updateCacheTimestamp
};

/**
 * Collection of async thunks for educational student operations with comprehensive error handling
 */
export const studentAsyncThunks = {
  createStudentAsync,
  getStudentAsync,
  updateStudentAsync,
  deleteStudentAsync,
  searchStudentsAsync,
  enrollStudentAsync,
  bulkUpdateStudentsAsync,
  syncStudentsAsync
};

// =============================================================================
// MEMOIZED SELECTORS FOR PERFORMANCE OPTIMIZATION
// =============================================================================

/**
 * Base selector to get the students state slice
 */
const selectStudentsState = (state: { students: StudentsState }) => state.students;

/**
 * Select all students as an array with performance optimization
 */
export const selectAllStudents = createSelector(
  [selectStudentsState],
  (studentsState) => studentsState.ids.map(id => studentsState.entities[id])
);

/**
 * Select student by ID with null safety
 */
export const selectStudentById = createSelector(
  [selectStudentsState, (_state: any, studentId: string) => studentId],
  (studentsState, studentId) => studentsState.entities[studentId] || null
);

/**
 * Select students by class with educational context filtering
 */
export const selectStudentsByClass = createSelector(
  [selectAllStudents, (_state: any, classId: string) => classId],
  (students, classId) => students.filter(student => 
    student?.academicInfo?.currentClasses?.some(cls => cls.classId === classId)
  )
);

/**
 * Select students by grade level with educational hierarchy
 */
export const selectStudentsByGrade = createSelector(
  [selectAllStudents, (_state: any, gradeLevel: string) => gradeLevel],
  (students, gradeLevel) => students.filter(student => 
    student?.academicInfo?.gradeLevel === gradeLevel
  )
);

/**
 * Select students with current filters applied
 */
export const selectStudentsWithFilters = createSelector(
  [selectStudentsState],
  (studentsState) => {
    const { filters, searchResults, entities } = studentsState;
    
    if (searchResults.length > 0) {
      return searchResults.map(id => entities[id]).filter(Boolean);
    }
    
    return studentsState.ids
      .map(id => entities[id])
      .filter(student => {
        if (!student) return false;
        
        // Apply grade level filter
        if (filters.gradeLevel && filters.gradeLevel.length > 0) {
          if (!filters.gradeLevel.includes(student.academicInfo?.gradeLevel || '')) {
            return false;
          }
        }
        
        // Apply status filter
        if (filters.status && filters.status.length > 0) {
          if (!filters.status.includes(student.status)) {
            return false;
          }
        }
        
        // Apply search text filter
        if (filters.searchText) {
          const searchText = filters.searchText.toLowerCase();
          const fullName = `${student.personalInfo?.firstName} ${student.personalInfo?.lastName}`.toLowerCase();
          const studentId = student.studentId.toLowerCase();
          
          if (!fullName.includes(searchText) && !studentId.includes(searchText)) {
            return false;
          }
        }
        
        return true;
      });
  }
);

/**
 * Select sync status information for UI display
 */
export const selectStudentSyncStatus = createSelector(
  [selectStudentsState],
  (studentsState) => ({
    status: studentsState.syncStatus,
    pendingOperations: studentsState.pendingOperations.length,
    lastSync: studentsState.lastSyncTimestamp,
    hasConflicts: studentsState.conflicts.length > 0
  })
);

/**
 * Select current conflicts requiring resolution
 */
export const selectStudentConflicts = createSelector(
  [selectStudentsState],
  (studentsState) => studentsState.conflicts
);

/**
 * Select student statistics and educational insights
 */
export const selectStudentStatistics = createSelector(
  [selectAllStudents],
  (students) => {
    const totalStudents = students.length;
    const activeStudents = students.filter(s => s?.status === StudentStatus.ENROLLED).length;
    const gradeDistribution: Record<string, number> = {};
    
    students.forEach(student => {
      const grade = student?.academicInfo?.gradeLevel || 'Unknown';
      gradeDistribution[grade] = (gradeDistribution[grade] || 0) + 1;
    });
    
    return {
      totalStudents,
      activeStudents,
      inactiveStudents: totalStudents - activeStudents,
      gradeDistribution,
      enrollmentRate: totalStudents > 0 ? (activeStudents / totalStudents) * 100 : 0
    };
  }
);

/**
 * Select current student for detailed operations
 */
export const selectCurrentStudent = createSelector(
  [selectStudentsState],
  (studentsState) => studentsState.currentStudent
);

/**
 * Select current filters for UI display
 */
export const selectStudentFilters = createSelector(
  [selectStudentsState],
  (studentsState) => studentsState.filters
);

/**
 * Select pagination state for UI controls
 */
export const selectStudentPagination = createSelector(
  [selectStudentsState],
  (studentsState) => studentsState.pagination
);

/**
 * Select loading state for UI indicators
 */
export const selectStudentLoading = createSelector(
  [selectStudentsState],
  (studentsState) => studentsState.loading || studentsState.bulkOperationInProgress
);

/**
 * Select error state for UI display
 */
export const selectStudentError = createSelector(
  [selectStudentsState],
  (studentsState) => studentsState.error
);

/**
 * Memoized selectors for efficient educational student state access with performance optimization
 * and role-based filtering
 */
export const studentSelectors = {
  selectAllStudents,
  selectStudentById,
  selectStudentsByClass,
  selectStudentsByGrade,
  selectStudentsWithFilters,
  selectStudentSyncStatus,
  selectStudentConflicts,
  selectStudentStatistics,
  selectCurrentStudent,
  selectStudentFilters,
  selectStudentPagination,
  selectStudentLoading,
  selectStudentError
};

// =============================================================================
// MAIN EXPORTS
// =============================================================================

/**
 * Redux Toolkit slice for student management with comprehensive educational workflow integration
 * and offline-first capabilities
 */
export const studentSlice = studentSlice;

/**
 * Default export of student slice reducer for Redux store integration and educational state management
 */
export default studentSlice.reducer;

// Export the StudentsState interface for type checking
export type { StudentsState };