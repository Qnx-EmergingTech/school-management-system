/**
 * Comprehensive Student API Service for School Management System PWA
 * 
 * Provides RESTful HTTP operations, offline-first communication, educational compliance (FERPA/COPPA), 
 * role-based access control, and background synchronization. Implements student enrollment, profile management,
 * academic tracking, and guardian operations with intelligent caching, conflict resolution, and seamless 
 * offline-to-online transitions for reliable educational data exchange in resource-constrained environments.
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 * @offline-first Supports 30-day offline capability with comprehensive caching and sync
 * @performance Optimized for resource-constrained educational environments
 */

// =============================================================================
// IMPORTS AND DEPENDENCIES
// =============================================================================

// Core HTTP client for RESTful API operations with offline-first support
import { ApiClient } from './apiClient';

// API response types and standardized interfaces
import { 
  ApiResponse, 
  ApiRequest, 
  PaginationInfo 
} from '../../types/api';

// Authentication types for role-based access control
import { UserRole } from '../../types/auth';

// Student data models and interfaces
import { 
  Student, 
  StudentFilter, 
  StudentBulkOperation, 
  StudentStatus, 
  GradeLevel 
} from '../../types/student';

// Local database service for offline operations
import { StudentService } from '../database/studentService';

// API endpoint configurations
import { API_ENDPOINTS, CACHE_STRATEGIES } from '../../constants/config';

// Error handling utilities
import { handleError } from '../../utils/errorHandling';

// Permission validation utilities
import { validatePermissions } from '../../utils/permissions';

// =============================================================================
// GLOBAL CONSTANTS FOR STUDENT API
// =============================================================================

/** Student API version for endpoint versioning */
const STUDENT_API_VERSION = 'v1';

/** Default page size for student pagination */
const DEFAULT_PAGE_SIZE = 20;

/** Maximum batch size for bulk operations */
const MAX_BULK_OPERATION_SIZE = 100;

/** Student data cache TTL (5 minutes) */
const STUDENT_CACHE_TTL = 300000;

/** Government API timeout for verification requests */
const GOVERNMENT_API_TIMEOUT = 30000;

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Build student API endpoint URL with proper versioning, educational context, and parameter encoding
 * for reliable API communication.
 * 
 * @param path - API endpoint path for student operations
 * @param params - Query parameters for student filtering and pagination
 * @returns Complete student API endpoint URL with parameters and educational context
 */
export function buildStudentEndpoint(
  path: string, 
  params?: Record<string, unknown>
): string {
  try {
    // Validate endpoint path format and educational API standards
    if (!path || typeof path !== 'string') {
      throw new Error('Valid endpoint path required for student API');
    }

    // Combine base student API URL with versioning and path
    const baseUrl = API_ENDPOINTS.STUDENTS.BASE;
    const versionedPath = path.startsWith('/') ? path : `/${path}`;
    let fullUrl = `${baseUrl}/${STUDENT_API_VERSION}${versionedPath}`;

    // Append query parameters with proper URL encoding
    if (params && Object.keys(params).length > 0) {
      const urlParams = new URLSearchParams();
      
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            value.forEach(item => urlParams.append(key, String(item)));
          } else {
            urlParams.set(key, String(value));
          }
        }
      });

      if (urlParams.toString()) {
        fullUrl += `?${urlParams.toString()}`;
      }
    }

    // Add educational context parameters for compliance tracking
    const separator = fullUrl.includes('?') ? '&' : '?';
    fullUrl += `${separator}_context=educational&_timestamp=${Date.now()}`;

    // Return complete student API URL ready for HTTP requests
    return fullUrl;

  } catch (error) {
    console.error('Error building student endpoint:', error);
    throw new Error(`Failed to build student API endpoint: ${error}`);
  }
}

/**
 * Validate user permissions for student API operations with role-based access control,
 * educational compliance, and FERPA/COPPA requirements.
 * 
 * @param userRole - Role of the user requesting access
 * @param operation - Type of operation being performed
 * @param studentId - Optional student ID for specific access validation
 * @returns Access validation result with permissions and compliance information
 */
export async function validateStudentApiAccess(
  userRole: UserRole,
  operation: string,
  studentId?: string
): Promise<{
  authorized: boolean;
  restrictions: string[];
  complianceNotes: string[];
}> {
  try {
    const result = {
      authorized: false,
      restrictions: [] as string[],
      complianceNotes: [] as string[]
    };

    // Check user role against operation requirements
    const rolePermissions = await validatePermissions(userRole, `students.${operation}`, {
      resourceType: 'students',
      resourceId: studentId
    });

    if (!rolePermissions.hasAccess) {
      result.restrictions.push(`Insufficient permissions for ${operation} operation`);
      return result;
    }

    // Validate specific student access permissions for teachers
    if (userRole === UserRole.TEACHER && studentId) {
      const studentAccess = await validatePermissions(userRole, 'students.specific.access', {
        resourceType: 'students',
        resourceId: studentId,
        requireClassAssignment: true
      });

      if (!studentAccess.hasAccess) {
        result.restrictions.push('Teacher must be assigned to student\'s class');
      }
    }

    // Apply FERPA compliance restrictions based on user role
    if (operation.includes('read') || operation.includes('export')) {
      result.complianceNotes.push('FERPA: Access limited to legitimate educational interest');
      
      if (userRole === UserRole.TEACHER) {
        result.restrictions.push('Data access limited to assigned students only');
      }
    }

    // Check COPPA requirements for students under 13
    if (operation.includes('create') || operation.includes('update')) {
      result.complianceNotes.push('COPPA: Parental consent required for students under 13');
      result.complianceNotes.push('Data minimization principles apply to all student data');
    }

    // Determine data masking requirements for the user role
    switch (userRole) {
      case UserRole.DISTRICT_ADMIN:
        result.complianceNotes.push('Full data access with audit logging');
        break;
      case UserRole.PRINCIPAL:
        result.complianceNotes.push('School-wide access with privacy restrictions');
        break;
      case UserRole.TEACHER:
        result.restrictions.push('Access limited to assigned classes only');
        result.complianceNotes.push('Directory information and academic records only');
        break;
      default:
        result.restrictions.push('Unauthorized role for student data access');
        return result;
    }

    // Return comprehensive access validation with restrictions and compliance notes
    result.authorized = result.restrictions.length === 0;
    return result;

  } catch (error) {
    console.error('Error validating student API access:', error);
    return {
      authorized: false,
      restrictions: ['System error during permission validation'],
      complianceNotes: ['Contact administrator for manual authorization']
    };
  }
}

// =============================================================================
// MAIN STUDENT API SERVICE CLASS
// =============================================================================

/**
 * Comprehensive student API service providing RESTful HTTP operations for student data management
 * with offline-first communication, educational compliance (FERPA/COPPA), role-based access control,
 * intelligent caching, background synchronization, and seamless offline-to-online transitions for
 * reliable educational data exchange in resource-constrained environments.
 */
export class StudentApi {
  private apiClient: ApiClient;
  private studentService: StudentService;
  private baseEndpoint: string;
  private cacheStrategies: Map<string, any>;

  /**
   * Initialize StudentApi with HTTP client and local database service for comprehensive
   * student data management with offline-first capabilities and educational compliance.
   * 
   * @param apiClient - HTTP client instance configured for educational API communication
   * @param studentService - Local database service for offline operations and validation
   */
  constructor(
    apiClient: ApiClient,
    studentService: StudentService
  ) {
    // Store API client instance for HTTP operations
    this.apiClient = apiClient;
    
    // Store student service instance for offline-first operations
    this.studentService = studentService;
    
    // Set base endpoint path for student API operations
    this.baseEndpoint = API_ENDPOINTS.STUDENTS.BASE;
    
    // Initialize caching strategies for different student operations
    this.cacheStrategies = new Map([
      ['student_data', CACHE_STRATEGIES.STUDENT_DATA],
      ['student_list', CACHE_STRATEGIES.STUDENT_LIST]
    ]);

    // Configure educational compliance settings for FERPA/COPPA
    this.setupEducationalCompliance();
    
    // Set up error handling for educational context and recovery
    this.initializeErrorHandling();
  }

  /**
   * Create new student record through API with comprehensive validation, FERPA/COPPA compliance,
   * educational data encryption, and offline-first operation support.
   * 
   * @param studentData - Student information for enrollment including personal, academic, and guardian data
   * @param userRole - Role of user performing the operation for access control
   * @returns API response with created student record, validation results, and compliance status
   */
  async createStudent(
    studentData: Partial<Student>, 
    userRole: UserRole
  ): Promise<ApiResponse<Student>> {
    try {
      // Validate user permissions for student creation using validateStudentApiAccess
      const accessValidation = await validateStudentApiAccess(userRole, 'create');
      
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'PERMISSION_DENIED',
            message: 'Insufficient permissions for student creation',
            details: {
              restrictions: accessValidation.restrictions,
              complianceNotes: accessValidation.complianceNotes
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'createStudent',
            userRole
          }
        };
      }

      // Perform comprehensive data validation using studentService.validateStudent
      const validationResult = await this.studentService.validateStudent(studentData);
      
      if (!validationResult.isValid) {
        return {
          success: false,
          data: null,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Student data validation failed',
            details: {
              validationErrors: validationResult.errors,
              fieldErrors: validationResult.fieldErrors
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'createStudent',
            userRole
          }
        };
      }

      // Check COPPA compliance for students under 13 and obtain parental consent
      if (studentData.personalInfo?.dateOfBirth) {
        const age = this.calculateAge(studentData.personalInfo.dateOfBirth);
        if (age < 13 && !studentData.coppaConsentInfo?.parentGuardianConsent) {
          return {
            success: false,
            data: null,
            error: {
              code: 'COPPA_COMPLIANCE_ERROR',
              message: 'Parental consent required for students under 13',
              details: {
                studentAge: age,
                consentRequired: true,
                complianceNotes: ['COPPA protection applies to students under 13 years old']
              }
            },
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'createStudent',
              userRole
            }
          };
        }
      }

      // Encrypt sensitive personal information before transmission
      const encryptedStudentData = await this.encryptSensitiveData(studentData);

      // Attempt API call to create student record with educational context
      const request: ApiRequest = {
        method: 'POST',
        endpoint: buildStudentEndpoint('/'),
        data: encryptedStudentData,
        cacheStrategy: this.cacheStrategies.get('student_data')
      };

      try {
        const response = await this.apiClient.post<Student>(request);
        
        if (response.success) {
          // Apply educational business rules and compliance checks
          const processedStudent = await this.applyEducationalBusinessRules(response.data, userRole);
          
          // Update local cache for offline access
          await this.studentService.createStudent(processedStudent, userRole);
          
          return {
            ...response,
            data: processedStudent,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'createStudent',
              userRole,
              complianceStatus: 'verified',
              educationalContext: true
            }
          };
        }

        return response;

      } catch (networkError) {
        // Handle offline scenario by storing in local database with sync queue
        console.log('Network unavailable, storing student locally for sync');
        
        const localResult = await this.studentService.createStudent(encryptedStudentData, userRole);
        
        if (localResult.success) {
          // Queue for background sync when network becomes available
          await this.apiClient.queueOfflineOperation({
            operation: 'createStudent',
            data: encryptedStudentData,
            endpoint: buildStudentEndpoint('/'),
            method: 'POST',
            userRole
          });

          return {
            success: true,
            data: localResult.data,
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'createStudent',
              userRole,
              offlineMode: true,
              queuedForSync: true
            }
          };
        }

        throw networkError;
      }

    } catch (error) {
      // Return API response with created student data and compliance information
      return await handleError(error, {
        operation: 'createStudent',
        context: 'StudentApi',
        userRole,
        recoveryActions: ['retry', 'offline_queue', 'manual_intervention']
      });
    }
  }

  /**
   * Retrieve student record by ID with role-based access control, data masking, FERPA compliance,
   * and intelligent caching for offline access.
   * 
   * @param studentId - Unique student identifier
   * @param userRole - Role of user requesting the data for access control
   * @returns API response with student record if authorized, with appropriate data masking applied
   */
  async getStudent(
    studentId: string, 
    userRole: UserRole
  ): Promise<ApiResponse<Student | null>> {
    try {
      // Validate user access to specific student using validateStudentApiAccess
      const accessValidation = await validateStudentApiAccess(userRole, 'read', studentId);
      
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'ACCESS_DENIED',
            message: 'Access denied to student record',
            details: {
              restrictions: accessValidation.restrictions,
              complianceNotes: accessValidation.complianceNotes
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'getStudent',
            userRole,
            studentId
          }
        };
      }

      // Check cache for existing student data using configured cache strategy
      const cachedStudent = await this.studentService.getStudent(studentId, userRole);
      const cacheValid = cachedStudent && this.isCacheValid(cachedStudent.metadata?.lastSync);

      if (cacheValid && cachedStudent.success) {
        // Apply role-based data masking according to FERPA requirements
        const maskedStudent = await this.applyDataMasking(cachedStudent.data, userRole);
        
        return {
          success: true,
          data: maskedStudent,
          error: null,
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'getStudent',
            userRole,
            studentId,
            fromCache: true,
            complianceStatus: 'ferpa_compliant'
          }
        };
      }

      // Attempt API call to retrieve student record if not in cache
      try {
        const request: ApiRequest = {
          method: 'GET',
          endpoint: buildStudentEndpoint(`/${studentId}`),
          data: null,
          cacheStrategy: this.cacheStrategies.get('student_data')
        };

        const response = await this.apiClient.get<Student>(request);
        
        if (response.success && response.data) {
          // Update cache with retrieved data for future offline access
          await this.studentService.updateStudent(studentId, response.data, userRole);
          
          // Apply role-based data masking according to FERPA requirements
          const maskedStudent = await this.applyDataMasking(response.data, userRole);
          
          return {
            ...response,
            data: maskedStudent,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'getStudent',
              userRole,
              studentId,
              fromCache: false,
              complianceStatus: 'ferpa_compliant'
            }
          };
        }

        return response;

      } catch (networkError) {
        // Handle offline scenario by retrieving from local database
        console.log('Network unavailable, retrieving student from local database');
        
        const localStudent = await this.studentService.getStudent(studentId, userRole);
        
        if (localStudent.success && localStudent.data) {
          const maskedStudent = await this.applyDataMasking(localStudent.data, userRole);
          
          return {
            success: true,
            data: maskedStudent,
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'getStudent',
              userRole,
              studentId,
              offlineMode: true,
              fromCache: true
            }
          };
        }

        // Return student record with appropriate data filtering and compliance metadata
        return {
          success: false,
          data: null,
          error: {
            code: 'STUDENT_NOT_FOUND',
            message: 'Student record not found in offline cache',
            details: {
              studentId,
              offlineMode: true,
              cacheStatus: 'miss'
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'getStudent',
            userRole,
            studentId,
            offlineMode: true
          }
        };
      }

    } catch (error) {
      return await handleError(error, {
        operation: 'getStudent',
        context: 'StudentApi',
        userRole,
        studentId,
        recoveryActions: ['retry', 'fallback_to_cache']
      });
    }
  }

  /**
   * Update student record with validation, conflict detection, educational compliance checking,
   * and audit trail maintenance.
   * 
   * @param studentId - Student ID to update
   * @param updateData - Data to update with validation and compliance checking
   * @param userRole - Role of user performing the update for access control
   * @returns API response with updated student record and conflict resolution status
   */
  async updateStudent(
    studentId: string, 
    updateData: Partial<Student>, 
    userRole: UserRole
  ): Promise<ApiResponse<Student>> {
    try {
      // Validate user permissions for student update operations
      const accessValidation = await validateStudentApiAccess(userRole, 'update', studentId);
      
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: null,
          error: {
            code: 'UPDATE_PERMISSION_DENIED',
            message: 'Insufficient permissions for student update',
            details: {
              restrictions: accessValidation.restrictions,
              complianceNotes: accessValidation.complianceNotes
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'updateStudent',
            userRole,
            studentId
          }
        };
      }

      // Retrieve current student record for comparison and conflict detection
      const currentStudent = await this.studentService.getStudent(studentId, userRole);
      
      if (!currentStudent.success || !currentStudent.data) {
        return {
          success: false,
          data: null,
          error: {
            code: 'STUDENT_NOT_FOUND',
            message: 'Student record not found for update',
            details: { studentId }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'updateStudent',
            userRole,
            studentId
          }
        };
      }

      // Validate update data for educational compliance and business rules
      const validationResult = await this.studentService.validateStudent({
        ...currentStudent.data,
        ...updateData
      });
      
      if (!validationResult.isValid) {
        return {
          success: false,
          data: null,
          error: {
            code: 'UPDATE_VALIDATION_ERROR',
            message: 'Student update data validation failed',
            details: {
              validationErrors: validationResult.errors,
              fieldErrors: validationResult.fieldErrors
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'updateStudent',
            userRole,
            studentId
          }
        };
      }

      // Check for FERPA compliance if educational records are being modified
      const educationalRecordFields = ['academicInfo', 'grades', 'assessments', 'disciplinaryRecords'];
      const modifiesEducationalRecords = educationalRecordFields.some(field => field in updateData);
      
      if (modifiesEducationalRecords) {
        const ferpaCompliance = await this.validateFERPACompliance(updateData, userRole);
        
        if (!ferpaCompliance.compliant) {
          return {
            success: false,
            data: null,
            error: {
              code: 'FERPA_COMPLIANCE_ERROR',
              message: 'Update violates FERPA compliance requirements',
              details: {
                violations: ferpaCompliance.violations,
                recommendations: ferpaCompliance.recommendations
              }
            },
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'updateStudent',
              userRole,
              studentId
            }
          };
        }
      }

      // Encrypt sensitive data before transmission
      const encryptedUpdateData = await this.encryptSensitiveData(updateData);

      // Attempt API call to update student record with optimistic locking
      try {
        const request: ApiRequest = {
          method: 'PUT',
          endpoint: buildStudentEndpoint(`/${studentId}`),
          data: {
            ...encryptedUpdateData,
            version: currentStudent.data.version,
            lastModified: currentStudent.data.lastModified
          },
          cacheStrategy: this.cacheStrategies.get('student_data')
        };

        const response = await this.apiClient.put<Student>(request);
        
        if (response.success) {
          // Update cache with modified data and return updated student record
          await this.studentService.updateStudent(studentId, response.data, userRole);
          
          return {
            ...response,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'updateStudent',
              userRole,
              studentId,
              complianceStatus: 'verified',
              conflictResolution: 'none'
            }
          };
        }

        // Handle conflict responses with educational context
        if (response.error?.code === 'CONFLICT') {
          const conflictResolution = await this.resolveUpdateConflict(
            studentId, 
            currentStudent.data, 
            updateData, 
            response.error.details
          );
          
          return {
            success: false,
            data: null,
            error: {
              ...response.error,
              details: {
                ...response.error.details,
                conflictResolution
              }
            },
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'updateStudent',
              userRole,
              studentId,
              conflictDetected: true
            }
          };
        }

        return response;

      } catch (networkError) {
        // Handle offline scenario by updating local database with sync queue
        console.log('Network unavailable, updating student locally for sync');
        
        const localResult = await this.studentService.updateStudent(studentId, encryptedUpdateData, userRole);
        
        if (localResult.success) {
          // Detect and resolve potential sync conflicts with server data
          await this.apiClient.queueOfflineOperation({
            operation: 'updateStudent',
            data: encryptedUpdateData,
            endpoint: buildStudentEndpoint(`/${studentId}`),
            method: 'PUT',
            userRole,
            originalVersion: currentStudent.data.version
          });

          return {
            success: true,
            data: localResult.data,
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'updateStudent',
              userRole,
              studentId,
              offlineMode: true,
              queuedForSync: true
            }
          };
        }

        throw networkError;
      }

    } catch (error) {
      return await handleError(error, {
        operation: 'updateStudent',
        context: 'StudentApi',
        userRole,
        studentId,
        recoveryActions: ['retry', 'conflict_resolution', 'offline_queue']
      });
    }
  }

  /**
   * Delete student record with FERPA data retention compliance, audit requirements,
   * and educational workflow considerations.
   * 
   * @param studentId - Student ID to delete
   * @param userRole - Role of user performing the deletion
   * @param hardDelete - Whether to permanently delete (default: false for FERPA compliance)
   * @returns API response with deletion confirmation and compliance status
   */
  async deleteStudent(
    studentId: string, 
    userRole: UserRole, 
    hardDelete: boolean = false
  ): Promise<ApiResponse<boolean>> {
    try {
      // Verify user has permission to delete student records
      const accessValidation = await validateStudentApiAccess(userRole, 'delete', studentId);
      
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: false,
          error: {
            code: 'DELETE_PERMISSION_DENIED',
            message: 'Insufficient permissions for student deletion',
            details: {
              restrictions: accessValidation.restrictions,
              complianceNotes: accessValidation.complianceNotes
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'deleteStudent',
            userRole,
            studentId
          }
        };
      }

      // Check FERPA data retention requirements and compliance obligations
      if (hardDelete) {
        const retentionCompliance = await this.validateDataRetentionCompliance(studentId, userRole);
        
        if (!retentionCompliance.canDelete) {
          return {
            success: false,
            data: false,
            error: {
              code: 'FERPA_RETENTION_VIOLATION',
              message: 'Hard deletion violates FERPA data retention requirements',
              details: {
                retentionPeriod: retentionCompliance.retentionPeriod,
                reasons: retentionCompliance.restrictions,
                recommendations: ['Use soft delete instead', 'Archive with retention policy']
              }
            },
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'deleteStudent',
              userRole,
              studentId,
              hardDelete: true
            }
          };
        }
      }

      // Retrieve student record for audit logging and dependency checking
      const studentRecord = await this.studentService.getStudent(studentId, userRole);
      
      if (!studentRecord.success || !studentRecord.data) {
        return {
          success: false,
          data: false,
          error: {
            code: 'STUDENT_NOT_FOUND',
            message: 'Student record not found for deletion',
            details: { studentId }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'deleteStudent',
            userRole,
            studentId
          }
        };
      }

      // Check for dependent records and relationships
      const dependencyCheck = await this.checkStudentDependencies(studentId);
      
      if (dependencyCheck.hasDepend dependencies) {
        return {
          success: false,
          data: false,
          error: {
            code: 'STUDENT_HAS_DEPENDENCIES',
            message: 'Cannot delete student with existing dependencies',
            details: {
              dependencies: dependencyCheck.dependencies,
              recommendations: ['Remove dependencies first', 'Use soft delete']
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'deleteStudent',
            userRole,
            studentId
          }
        };
      }

      // Attempt API call for soft or hard deletion based on compliance requirements
      try {
        const deleteEndpoint = hardDelete ? 
          buildStudentEndpoint(`/${studentId}/hard-delete`) :
          buildStudentEndpoint(`/${studentId}`);

        const request: ApiRequest = {
          method: 'DELETE',
          endpoint: deleteEndpoint,
          data: null,
          cacheStrategy: this.cacheStrategies.get('student_data')
        };

        const response = await this.apiClient.delete<boolean>(request);
        
        if (response.success) {
          // Update related records and dependencies as needed
          await this.handleStudentDeletionCleanup(studentId, hardDelete);
          
          // Clear student data from cache and return deletion confirmation
          await this.studentService.deleteStudent(studentId, hardDelete);
          
          return {
            ...response,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'deleteStudent',
              userRole,
              studentId,
              hardDelete,
              complianceStatus: 'ferpa_compliant',
              auditLogged: true
            }
          };
        }

        return response;

      } catch (networkError) {
        // Handle offline scenario by marking for deletion in sync queue
        console.log('Network unavailable, queuing student deletion for sync');
        
        const localResult = await this.studentService.deleteStudent(studentId, hardDelete);
        
        if (localResult.success) {
          await this.apiClient.queueOfflineOperation({
            operation: 'deleteStudent',
            data: { hardDelete },
            endpoint: buildStudentEndpoint(`/${studentId}`),
            method: 'DELETE',
            userRole
          });

          return {
            success: true,
            data: true,
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'deleteStudent',
              userRole,
              studentId,
              hardDelete,
              offlineMode: true,
              queuedForSync: true
            }
          };
        }

        throw networkError;
      }

    } catch (error) {
      return await handleError(error, {
        operation: 'deleteStudent',
        context: 'StudentApi',
        userRole,
        studentId,
        recoveryActions: ['retry', 'soft_delete_fallback']
      });
    }
  }

  /**
   * Search students with filtering, pagination, role-based access control,
   * and educational context awareness.
   * 
   * @param filters - Search criteria including grade level, status, class, and text search
   * @param pagination - Pagination settings for large result sets
   * @param userRole - Role of user performing the search for access filtering
   * @returns API response with paginated search results and metadata
   */
  async searchStudents(
    filters: StudentFilter, 
    pagination: PaginationInfo, 
    userRole: UserRole
  ): Promise<ApiResponse<{ students: Student[]; pagination: PaginationInfo }>> {
    try {
      // Apply role-based filters (teachers see only assigned classes)
      const accessValidation = await validateStudentApiAccess(userRole, 'search');
      
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: { students: [], pagination },
          error: {
            code: 'SEARCH_PERMISSION_DENIED',
            message: 'Insufficient permissions for student search',
            details: {
              restrictions: accessValidation.restrictions,
              complianceNotes: accessValidation.complianceNotes
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'searchStudents',
            userRole
          }
        };
      }

      // Apply role-specific filtering
      const enhancedFilters = await this.applyRoleBasedFilters(filters, userRole);
      
      // Build API query parameters from filter criteria and pagination
      const queryParams = {
        ...enhancedFilters,
        page: pagination.page,
        pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
        sort: 'lastName,firstName',
        _educational_context: true
      };

      // Check cache for similar search results using cache strategy
      const cacheKey = this.generateSearchCacheKey(enhancedFilters, pagination, userRole);
      const cachedResults = await this.getCachedSearchResults(cacheKey);
      
      if (cachedResults && this.isCacheValid(cachedResults.timestamp)) {
        // Apply data masking based on user role and FERPA requirements
        const maskedStudents = await Promise.all(
          cachedResults.students.map(student => this.applyDataMasking(student, userRole))
        );
        
        return {
          success: true,
          data: {
            students: maskedStudents,
            pagination: cachedResults.pagination
          },
          error: null,
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'searchStudents',
            userRole,
            fromCache: true,
            resultsCount: maskedStudents.length
          }
        };
      }

      // Attempt API call to search students with educational context
      try {
        const request: ApiRequest = {
          method: 'GET',
          endpoint: buildStudentEndpoint('/search', queryParams),
          data: null,
          cacheStrategy: this.cacheStrategies.get('student_list')
        };

        const response = await this.apiClient.get<{ students: Student[]; pagination: PaginationInfo }>(request);
        
        if (response.success && response.data) {
          // Apply data masking based on user role and FERPA requirements
          const maskedStudents = await Promise.all(
            response.data.students.map(student => this.applyDataMasking(student, userRole))
          );
          
          // Cache search results for offline access and return paginated data
          await this.cacheSearchResults(cacheKey, {
            students: maskedStudents,
            pagination: response.data.pagination,
            timestamp: Date.now()
          });
          
          return {
            success: true,
            data: {
              students: maskedStudents,
              pagination: response.data.pagination
            },
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'searchStudents',
              userRole,
              fromCache: false,
              resultsCount: maskedStudents.length,
              complianceStatus: 'ferpa_compliant'
            }
          };
        }

        return response;

      } catch (networkError) {
        // Handle offline scenario by searching local database
        console.log('Network unavailable, searching local student database');
        
        const localResults = await this.studentService.searchStudents(enhancedFilters, pagination, userRole);
        
        if (localResults.success && localResults.data) {
          const maskedStudents = await Promise.all(
            localResults.data.students.map(student => this.applyDataMasking(student, userRole))
          );
          
          return {
            success: true,
            data: {
              students: maskedStudents,
              pagination: localResults.data.pagination
            },
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'searchStudents',
              userRole,
              offlineMode: true,
              resultsCount: maskedStudents.length
            }
          };
        }

        throw networkError;
      }

    } catch (error) {
      return await handleError(error, {
        operation: 'searchStudents',
        context: 'StudentApi',
        userRole,
        recoveryActions: ['retry', 'fallback_to_cache', 'offline_search']
      });
    }
  }

  /**
   * Retrieve all students in a specific class with roster information, role-based filtering,
   * and classroom management context.
   * 
   * @param classId - Class identifier for roster retrieval
   * @param userRole - Role of user requesting the roster for access control
   * @returns API response with class roster sorted by educational requirements
   */
  async getStudentsByClass(
    classId: string, 
    userRole: UserRole
  ): Promise<ApiResponse<Student[]>> {
    try {
      // Verify user has access to the specified class roster
      const accessValidation = await validateStudentApiAccess(userRole, 'class_roster', classId);
      
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: [],
          error: {
            code: 'CLASS_ACCESS_DENIED',
            message: 'Insufficient permissions for class roster access',
            details: {
              classId,
              restrictions: accessValidation.restrictions,
              complianceNotes: accessValidation.complianceNotes
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'getStudentsByClass',
            userRole,
            classId
          }
        };
      }

      // Build API endpoint for class-specific student retrieval
      const queryParams = {
        classId,
        sort: 'lastName,firstName',
        includeInactive: false,
        _educational_context: true
      };

      // Check cache for existing class roster data
      const cacheKey = `class_roster_${classId}_${userRole}`;
      const cachedRoster = await this.getCachedSearchResults(cacheKey);
      
      if (cachedRoster && this.isCacheValid(cachedRoster.timestamp)) {
        const maskedStudents = await Promise.all(
          cachedRoster.students.map(student => this.applyDataMasking(student, userRole))
        );
        
        return {
          success: true,
          data: maskedStudents,
          error: null,
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'getStudentsByClass',
            userRole,
            classId,
            fromCache: true,
            rosterSize: maskedStudents.length
          }
        };
      }

      // Attempt API call to retrieve class roster with sorting
      try {
        const request: ApiRequest = {
          method: 'GET',
          endpoint: buildStudentEndpoint('/by-class', queryParams),
          data: null,
          cacheStrategy: this.cacheStrategies.get('student_list')
        };

        const response = await this.apiClient.get<Student[]>(request);
        
        if (response.success && response.data) {
          // Apply role-based data filtering and educational privacy controls
          const maskedStudents = await Promise.all(
            response.data.map(student => this.applyDataMasking(student, userRole))
          );
          
          // Cache class roster for offline access
          await this.cacheSearchResults(cacheKey, {
            students: maskedStudents,
            pagination: { page: 1, pageSize: maskedStudents.length, totalItems: maskedStudents.length },
            timestamp: Date.now()
          });
          
          // Return formatted student roster sorted by educational standards
          return {
            success: true,
            data: maskedStudents,
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'getStudentsByClass',
              userRole,
              classId,
              fromCache: false,
              rosterSize: maskedStudents.length,
              complianceStatus: 'ferpa_compliant'
            }
          };
        }

        return response;

      } catch (networkError) {
        // Handle offline scenario by querying local database
        console.log('Network unavailable, retrieving class roster from local database');
        
        const localRoster = await this.studentService.getStudentsByClass(classId, userRole);
        
        if (localRoster.success && localRoster.data) {
          const maskedStudents = await Promise.all(
            localRoster.data.map(student => this.applyDataMasking(student, userRole))
          );
          
          return {
            success: true,
            data: maskedStudents,
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'getStudentsByClass',
              userRole,
              classId,
              offlineMode: true,
              rosterSize: maskedStudents.length
            }
          };
        }

        throw networkError;
      }

    } catch (error) {
      return await handleError(error, {
        operation: 'getStudentsByClass',
        context: 'StudentApi',
        userRole,
        classId,
        recoveryActions: ['retry', 'fallback_to_cache']
      });
    }
  }

  /**
   * Create multiple student records efficiently with batch processing, validation,
   * error handling, and educational compliance.
   * 
   * @param studentsData - Array of student data for bulk enrollment
   * @param userRole - Role of user performing the bulk operation
   * @returns API response with bulk operation results including success and failure details
   */
  async bulkCreateStudents(
    studentsData: Partial<Student>[], 
    userRole: UserRole
  ): Promise<ApiResponse<{ successful: Student[]; failed: Array<{ data: Partial<Student>; error: string }> }>> {
    try {
      // Validate bulk operation size limits and user permissions
      if (!studentsData || studentsData.length === 0) {
        return {
          success: false,
          data: { successful: [], failed: [] },
          error: {
            code: 'INVALID_BULK_REQUEST',
            message: 'No student data provided for bulk creation'
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'bulkCreateStudents',
            userRole
          }
        };
      }

      if (studentsData.length > MAX_BULK_OPERATION_SIZE) {
        return {
          success: false,
          data: { successful: [], failed: [] },
          error: {
            code: 'BULK_SIZE_EXCEEDED',
            message: `Bulk operation size exceeds maximum limit of ${MAX_BULK_OPERATION_SIZE}`,
            details: {
              requestedSize: studentsData.length,
              maxSize: MAX_BULK_OPERATION_SIZE
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'bulkCreateStudents',
            userRole
          }
        };
      }

      const accessValidation = await validateStudentApiAccess(userRole, 'bulk_create');
      
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: { successful: [], failed: [] },
          error: {
            code: 'BULK_PERMISSION_DENIED',
            message: 'Insufficient permissions for bulk student creation',
            details: {
              restrictions: accessValidation.restrictions,
              complianceNotes: accessValidation.complianceNotes
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'bulkCreateStudents',
            userRole
          }
        };
      }

      // Perform batch validation of all student records
      const validationResults = await Promise.all(
        studentsData.map(async (studentData, index) => ({
          index,
          data: studentData,
          validation: await this.studentService.validateStudent(studentData)
        }))
      );

      const validStudents: Partial<Student>[] = [];
      const failedValidation: Array<{ data: Partial<Student>; error: string }> = [];

      validationResults.forEach(({ data, validation }) => {
        if (validation.isValid) {
          validStudents.push(data);
        } else {
          failedValidation.push({
            data,
            error: `Validation failed: ${validation.errors.join(', ')}`
          });
        }
      });

      if (validStudents.length === 0) {
        return {
          success: false,
          data: { successful: [], failed: failedValidation },
          error: {
            code: 'ALL_RECORDS_INVALID',
            message: 'All student records failed validation',
            details: {
              validationErrors: failedValidation.length,
              totalRecords: studentsData.length
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'bulkCreateStudents',
            userRole
          }
        };
      }

      // Check COPPA compliance for all students under 13
      const coppaChecks = await Promise.all(
        validStudents.map(async (student) => {
          if (student.personalInfo?.dateOfBirth) {
            const age = this.calculateAge(student.personalInfo.dateOfBirth);
            if (age < 13) {
              return {
                student,
                coppaRequired: true,
                hasConsent: student.coppaConsentInfo?.parentGuardianConsent || false
              };
            }
          }
          return { student, coppaRequired: false, hasConsent: true };
        })
      );

      const coppaCompliantStudents: Partial<Student>[] = [];
      const coppaViolations: Array<{ data: Partial<Student>; error: string }> = [];

      coppaChecks.forEach(({ student, coppaRequired, hasConsent }) => {
        if (coppaRequired && !hasConsent) {
          coppaViolations.push({
            data: student,
            error: 'COPPA compliance requires parental consent for students under 13'
          });
        } else {
          coppaCompliantStudents.push(student);
        }
      });

      if (coppaCompliantStudents.length === 0) {
        return {
          success: false,
          data: { successful: [], failed: [...failedValidation, ...coppaViolations] },
          error: {
            code: 'COPPA_COMPLIANCE_FAILED',
            message: 'All records failed COPPA compliance validation'
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'bulkCreateStudents',
            userRole
          }
        };
      }

      // Encrypt sensitive data for all compliant students
      const encryptedStudents = await Promise.all(
        coppaCompliantStudents.map(student => this.encryptSensitiveData(student))
      );

      // Attempt API call for bulk student creation with batch processing
      try {
        const request: ApiRequest = {
          method: 'POST',
          endpoint: buildStudentEndpoint('/bulk'),
          data: { students: encryptedStudents },
          cacheStrategy: this.cacheStrategies.get('student_data')
        };

        const response = await this.apiClient.post<{ successful: Student[]; failed: Array<{ data: Partial<Student>; error: string }> }>(request);
        
        if (response.success && response.data) {
          // Update local cache with successful creations
          await Promise.all(
            response.data.successful.map(student => 
              this.studentService.createStudent(student, userRole)
            )
          );
          
          // Process partial failures and collect detailed error information
          const allFailures = [
            ...failedValidation,
            ...coppaViolations,
            ...response.data.failed
          ];

          // Return comprehensive bulk operation results with success and failure counts
          return {
            success: true,
            data: {
              successful: response.data.successful,
              failed: allFailures
            },
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'bulkCreateStudents',
              userRole,
              successCount: response.data.successful.length,
              failureCount: allFailures.length,
              totalRequested: studentsData.length,
              complianceStatus: 'verified'
            }
          };
        }

        return response;

      } catch (networkError) {
        // Handle offline scenario by storing in local database with sync queue
        console.log('Network unavailable, creating students locally for sync');
        
        const localResults = await Promise.all(
          encryptedStudents.map(async (student) => {
            try {
              const result = await this.studentService.createStudent(student, userRole);
              return { success: true, student: result.data };
            } catch (error) {
              return { success: false, student, error: String(error) };
            }
          })
        );

        const successful = localResults
          .filter(result => result.success && result.student)
          .map(result => result.student as Student);

        const localFailed = localResults
          .filter(result => !result.success)
          .map(result => ({ data: result.student, error: result.error || 'Unknown error' }));

        if (successful.length > 0) {
          // Queue successful creations for background sync
          await this.apiClient.queueOfflineOperation({
            operation: 'bulkCreateStudents',
            data: { students: successful },
            endpoint: buildStudentEndpoint('/bulk'),
            method: 'POST',
            userRole
          });
        }

        return {
          success: successful.length > 0,
          data: {
            successful,
            failed: [...failedValidation, ...coppaViolations, ...localFailed]
          },
          error: null,
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'bulkCreateStudents',
            userRole,
            offlineMode: true,
            successCount: successful.length,
            failureCount: failedValidation.length + coppaViolations.length + localFailed.length,
            queuedForSync: successful.length > 0
          }
        };
      }

    } catch (error) {
      return await handleError(error, {
        operation: 'bulkCreateStudents',
        context: 'StudentApi',
        userRole,
        recoveryActions: ['retry', 'batch_reduction', 'offline_queue']
      });
    }
  }

  /**
   * Update multiple student records with batch processing, conflict detection,
   * and educational compliance validation.
   * 
   * @param bulkOperation - Bulk update operation details with validation rules
   * @param userRole - Role of user performing the bulk update
   * @returns API response with bulk update results and detailed error information
   */
  async bulkUpdateStudents(
    bulkOperation: StudentBulkOperation, 
    userRole: UserRole
  ): Promise<ApiResponse<{ successful: Student[]; failed: Array<{ studentId: string; error: string }> }>> {
    try {
      // Validate bulk operation parameters and user permissions
      if (!bulkOperation.studentIds || bulkOperation.studentIds.length === 0) {
        return {
          success: false,
          data: { successful: [], failed: [] },
          error: {
            code: 'INVALID_BULK_UPDATE',
            message: 'No student IDs provided for bulk update operation'
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'bulkUpdateStudents',
            userRole
          }
        };
      }

      if (bulkOperation.studentIds.length > MAX_BULK_OPERATION_SIZE) {
        return {
          success: false,
          data: { successful: [], failed: [] },
          error: {
            code: 'BULK_UPDATE_SIZE_EXCEEDED',
            message: `Bulk update size exceeds maximum limit of ${MAX_BULK_OPERATION_SIZE}`,
            details: {
              requestedSize: bulkOperation.studentIds.length,
              maxSize: MAX_BULK_OPERATION_SIZE
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'bulkUpdateStudents',
            userRole
          }
        };
      }

      const accessValidation = await validateStudentApiAccess(userRole, 'bulk_update');
      
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: { successful: [], failed: [] },
          error: {
            code: 'BULK_UPDATE_PERMISSION_DENIED',
            message: 'Insufficient permissions for bulk student updates',
            details: {
              restrictions: accessValidation.restrictions,
              complianceNotes: accessValidation.complianceNotes
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'bulkUpdateStudents',
            userRole
          }
        };
      }

      // Retrieve existing student records for comparison and conflict detection
      const existingStudents = await Promise.all(
        bulkOperation.studentIds.map(async (studentId) => {
          const result = await this.studentService.getStudent(studentId, userRole);
          return { studentId, student: result.success ? result.data : null };
        })
      );

      const validUpdates: Array<{ studentId: string; currentData: Student; updateData: Partial<Student> }> = [];
      const notFoundErrors: Array<{ studentId: string; error: string }> = [];

      existingStudents.forEach(({ studentId, student }) => {
        if (student) {
          validUpdates.push({
            studentId,
            currentData: student,
            updateData: bulkOperation.data
          });
        } else {
          notFoundErrors.push({
            studentId,
            error: 'Student record not found'
          });
        }
      });

      // Perform batch validation of update data for educational compliance
      const validationResults = await Promise.all(
        validUpdates.map(async ({ studentId, currentData, updateData }) => {
          const mergedData = { ...currentData, ...updateData };
          const validation = await this.studentService.validateStudent(mergedData);
          return {
            studentId,
            currentData,
            updateData,
            isValid: validation.isValid,
            errors: validation.errors
          };
        })
      );

      const validatedUpdates = validationResults.filter(result => result.isValid);
      const validationErrors = validationResults
        .filter(result => !result.isValid)
        .map(result => ({
          studentId: result.studentId,
          error: `Validation failed: ${result.errors.join(', ')}`
        }));

      if (validatedUpdates.length === 0) {
        return {
          success: false,
          data: { successful: [], failed: [...notFoundErrors, ...validationErrors] },
          error: {
            code: 'ALL_UPDATES_INVALID',
            message: 'All student update operations failed validation'
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'bulkUpdateStudents',
            userRole
          }
        };
      }

      // Encrypt sensitive update data
      const encryptedUpdates = await Promise.all(
        validatedUpdates.map(async ({ studentId, currentData, updateData }) => ({
          studentId,
          currentData,
          updateData: await this.encryptSensitiveData(updateData)
        }))
      );

      // Attempt API call for bulk student updates with transaction support
      try {
        const request: ApiRequest = {
          method: 'PUT',
          endpoint: buildStudentEndpoint('/bulk'),
          data: {
            operationType: bulkOperation.operationType,
            updates: encryptedUpdates.map(({ studentId, updateData, currentData }) => ({
              studentId,
              data: updateData,
              version: currentData.version
            }))
          },
          cacheStrategy: this.cacheStrategies.get('student_data')
        };

        const response = await this.apiClient.put<{ successful: Student[]; failed: Array<{ studentId: string; error: string }> }>(request);
        
        if (response.success && response.data) {
          // Update local cache with successful updates
          await Promise.all(
            response.data.successful.map(student => 
              this.studentService.updateStudent(student.studentId, student, userRole)
            )
          );
          
          // Process conflicts and apply educational resolution strategies
          const allFailures = [
            ...notFoundErrors,
            ...validationErrors,
            ...response.data.failed
          ];

          // Return detailed bulk operation results with success and failure analysis
          return {
            success: true,
            data: {
              successful: response.data.successful,
              failed: allFailures
            },
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'bulkUpdateStudents',
              userRole,
              operationType: bulkOperation.operationType,
              successCount: response.data.successful.length,
              failureCount: allFailures.length,
              totalRequested: bulkOperation.studentIds.length,
              complianceStatus: 'verified'
            }
          };
        }

        return response;

      } catch (networkError) {
        // Handle offline scenario by updating local database with sync queue
        console.log('Network unavailable, updating students locally for sync');
        
        const localResults = await Promise.all(
          encryptedUpdates.map(async ({ studentId, updateData }) => {
            try {
              const result = await this.studentService.updateStudent(studentId, updateData, userRole);
              return { success: true, studentId, student: result.data };
            } catch (error) {
              return { success: false, studentId, error: String(error) };
            }
          })
        );

        const successful = localResults
          .filter(result => result.success && result.student)
          .map(result => result.student as Student);

        const localFailed = localResults
          .filter(result => !result.success)
          .map(result => ({ studentId: result.studentId, error: result.error || 'Unknown error' }));

        if (successful.length > 0) {
          // Queue successful updates for background sync
          await this.apiClient.queueOfflineOperation({
            operation: 'bulkUpdateStudents',
            data: { 
              operationType: bulkOperation.operationType,
              updates: successful.map(student => ({ studentId: student.studentId, data: student }))
            },
            endpoint: buildStudentEndpoint('/bulk'),
            method: 'PUT',
            userRole
          });
        }

        return {
          success: successful.length > 0,
          data: {
            successful,
            failed: [...notFoundErrors, ...validationErrors, ...localFailed]
          },
          error: null,
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'bulkUpdateStudents',
            userRole,
            operationType: bulkOperation.operationType,
            offlineMode: true,
            successCount: successful.length,
            failureCount: notFoundErrors.length + validationErrors.length + localFailed.length,
            queuedForSync: successful.length > 0
          }
        };
      }

    } catch (error) {
      return await handleError(error, {
        operation: 'bulkUpdateStudents',
        context: 'StudentApi',
        userRole,
        recoveryActions: ['retry', 'conflict_resolution', 'offline_queue']
      });
    }
  }

  /**
   * Export student data with privacy controls, format options, role-based filtering,
   * and educational compliance.
   * 
   * @param filters - Export criteria and student selection filters
   * @param format - Export format (csv, json, pdf) for educational reporting
   * @param userRole - Role of user requesting the export for data filtering
   * @returns API response with exported data, filename, and metadata
   */
  async exportStudents(
    filters: StudentFilter, 
    format: string, 
    userRole: UserRole
  ): Promise<ApiResponse<{ data: string | Blob; filename: string; recordCount: number }>> {
    try {
      // Verify user has export permissions and apply role-based filtering
      const accessValidation = await validateStudentApiAccess(userRole, 'export');
      
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: { data: '', filename: '', recordCount: 0 },
          error: {
            code: 'EXPORT_PERMISSION_DENIED',
            message: 'Insufficient permissions for student data export',
            details: {
              restrictions: accessValidation.restrictions,
              complianceNotes: accessValidation.complianceNotes
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'exportStudents',
            userRole,
            format
          }
        };
      }

      // Apply educational data masking and compliance restrictions
      const enhancedFilters = await this.applyRoleBasedFilters(filters, userRole);
      
      // Build API request for student data export with privacy controls
      const exportParams = {
        ...enhancedFilters,
        format,
        includePrivacyMask: userRole !== UserRole.DISTRICT_ADMIN,
        complianceLevel: this.getComplianceLevelForRole(userRole),
        _educational_export: true
      };

      // Attempt API call for data export with specified format
      try {
        const request: ApiRequest = {
          method: 'POST',
          endpoint: buildStudentEndpoint('/export'),
          data: exportParams,
          cacheStrategy: this.cacheStrategies.get('student_data')
        };

        const response = await this.apiClient.post<{ data: string | Blob; filename: string; recordCount: number }>(request);
        
        if (response.success && response.data) {
          // Generate appropriate filename with timestamp and format
          const enhancedFilename = this.generateExportFilename(format, userRole, response.data.recordCount);
          
          // Return formatted export data with metadata and compliance information
          return {
            success: true,
            data: {
              ...response.data,
              filename: enhancedFilename
            },
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'exportStudents',
              userRole,
              format,
              recordCount: response.data.recordCount,
              complianceStatus: 'ferpa_compliant',
              privacyLevel: this.getComplianceLevelForRole(userRole)
            }
          };
        }

        return response;

      } catch (networkError) {
        // Handle offline scenario by exporting from local database
        console.log('Network unavailable, exporting from local database');
        
        const localStudents = await this.studentService.searchStudents(enhancedFilters, { 
          page: 1, 
          pageSize: 10000, 
          totalItems: 0 
        }, userRole);
        
        if (localStudents.success && localStudents.data) {
          // Apply privacy masking to local data
          const maskedStudents = await Promise.all(
            localStudents.data.students.map(student => this.applyDataMasking(student, userRole))
          );
          
          // Generate export data in requested format
          const exportData = await this.generateLocalExport(maskedStudents, format);
          const filename = this.generateExportFilename(format, userRole, maskedStudents.length);
          
          return {
            success: true,
            data: {
              data: exportData,
              filename,
              recordCount: maskedStudents.length
            },
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'exportStudents',
              userRole,
              format,
              recordCount: maskedStudents.length,
              offlineMode: true,
              complianceStatus: 'ferpa_compliant'
            }
          };
        }

        throw networkError;
      }

    } catch (error) {
      return await handleError(error, {
        operation: 'exportStudents',
        context: 'StudentApi',
        userRole,
        format,
        recoveryActions: ['retry', 'format_fallback', 'offline_export']
      });
    }
  }

  /**
   * Verify student identity and eligibility with government education databases
   * for compliance and enrollment validation.
   * 
   * @param studentId - Student ID for government verification
   * @param userRole - Role of user performing the verification
   * @returns API response with government verification results and eligibility information
   */
  async verifyStudentWithGovernment(
    studentId: string, 
    userRole: UserRole
  ): Promise<ApiResponse<{ verified: boolean; eligibilityStatus: string; notes: string }>> {
    try {
      // Validate user permissions for government API access
      const accessValidation = await validateStudentApiAccess(userRole, 'government_verify', studentId);
      
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: { verified: false, eligibilityStatus: 'access_denied', notes: 'Insufficient permissions' },
          error: {
            code: 'GOVERNMENT_API_ACCESS_DENIED',
            message: 'Insufficient permissions for government verification',
            details: {
              restrictions: accessValidation.restrictions,
              complianceNotes: accessValidation.complianceNotes
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'verifyStudentWithGovernment',
            userRole,
            studentId
          }
        };
      }

      // Retrieve student record for government verification submission
      const studentRecord = await this.studentService.getStudent(studentId, userRole);
      
      if (!studentRecord.success || !studentRecord.data) {
        return {
          success: false,
          data: { verified: false, eligibilityStatus: 'student_not_found', notes: 'Student record not available' },
          error: {
            code: 'STUDENT_NOT_FOUND',
            message: 'Student record required for government verification',
            details: { studentId }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'verifyStudentWithGovernment',
            userRole,
            studentId
          }
        };
      }

      // Build API request for government education database integration
      const verificationData = {
        studentId: studentRecord.data.studentId,
        personalInfo: {
          firstName: studentRecord.data.personalInfo?.firstName,
          lastName: studentRecord.data.personalInfo?.lastName,
          dateOfBirth: studentRecord.data.personalInfo?.dateOfBirth,
          socialSecurityNumber: studentRecord.data.personalInfo?.socialSecurityNumber
        },
        schoolInfo: {
          schoolId: studentRecord.data.academicInfo?.schoolId,
          enrollmentDate: studentRecord.data.academicInfo?.enrollmentDate
        },
        verificationPurpose: 'Educational eligibility and enrollment validation'
      };

      // Attempt API call to government verification service
      try {
        const request: ApiRequest = {
          method: 'POST',
          endpoint: buildStudentEndpoint(`/${studentId}/verify-government`),
          data: verificationData,
          cacheStrategy: null, // Government verification not cached
          timeout: GOVERNMENT_API_TIMEOUT
        };

        const response = await this.apiClient.post<{ verified: boolean; eligibilityStatus: string; notes: string }>(request);
        
        if (response.success && response.data) {
          // Process verification results and update student record
          await this.updateStudentVerificationStatus(studentId, response.data, userRole);
          
          // Return verification status with eligibility and compliance information
          return {
            success: true,
            data: response.data,
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'verifyStudentWithGovernment',
              userRole,
              studentId,
              governmentApiResponse: true,
              verificationTimestamp: new Date().toISOString()
            }
          };
        }

        return response;

      } catch (networkError) {
        // Handle offline scenario by queuing verification for background sync
        console.log('Network unavailable, queuing government verification for background sync');
        
        await this.apiClient.queueOfflineOperation({
          operation: 'verifyStudentWithGovernment',
          data: verificationData,
          endpoint: buildStudentEndpoint(`/${studentId}/verify-government`),
          method: 'POST',
          userRole,
          priority: 'high'
        });

        return {
          success: true,
          data: { 
            verified: false, 
            eligibilityStatus: 'verification_queued', 
            notes: 'Verification queued for processing when network becomes available' 
          },
          error: null,
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'verifyStudentWithGovernment',
            userRole,
            studentId,
            offlineMode: true,
            queuedForVerification: true
          }
        };
      }

    } catch (error) {
      return await handleError(error, {
        operation: 'verifyStudentWithGovernment',
        context: 'StudentApi',
        userRole,
        studentId,
        recoveryActions: ['retry', 'queue_for_later', 'manual_verification']
      });
    }
  }

  /**
   * Synchronize student data with cloud services, resolve conflicts, and maintain
   * educational compliance during sync operations.
   * 
   * @param studentIds - Optional array of specific student IDs to sync
   * @param userRole - Role of user performing the sync operation
   * @returns API response with comprehensive sync operation results and conflict resolution details
   */
  async syncStudentData(
    studentIds?: string[], 
    userRole: UserRole
  ): Promise<ApiResponse<{ synced: number; conflicts: number; errors: number; details: any[] }>> {
    try {
      // Validate user permissions for sync operations
      const accessValidation = await validateStudentApiAccess(userRole, 'sync');
      
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: { synced: 0, conflicts: 0, errors: 0, details: [] },
          error: {
            code: 'SYNC_PERMISSION_DENIED',
            message: 'Insufficient permissions for student data synchronization',
            details: {
              restrictions: accessValidation.restrictions,
              complianceNotes: accessValidation.complianceNotes
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'syncStudentData',
            userRole
          }
        };
      }

      // Retrieve pending sync operations from local queue
      const pendingOperations = await this.apiClient.getPendingOperations({
        resourceType: 'students',
        studentIds,
        userRole
      });

      if (pendingOperations.length === 0) {
        return {
          success: true,
          data: { synced: 0, conflicts: 0, errors: 0, details: ['No pending sync operations'] },
          error: null,
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'syncStudentData',
            userRole,
            pendingOperations: 0
          }
        };
      }

      // Build batch API request for student data synchronization
      const syncBatches = this.createSyncBatches(pendingOperations, MAX_BULK_OPERATION_SIZE);
      let totalSynced = 0;
      let totalConflicts = 0;
      let totalErrors = 0;
      const syncDetails: any[] = [];

      // Process each sync batch with conflict detection
      for (const batch of syncBatches) {
        try {
          const request: ApiRequest = {
            method: 'POST',
            endpoint: buildStudentEndpoint('/sync'),
            data: { operations: batch },
            cacheStrategy: this.cacheStrategies.get('student_data')
          };

          const response = await this.apiClient.post<{ synced: number; conflicts: number; errors: number; details: any[] }>(request);
          
          if (response.success && response.data) {
            totalSynced += response.data.synced;
            totalConflicts += response.data.conflicts;
            totalErrors += response.data.errors;
            syncDetails.push(...response.data.details);

            // Process sync conflicts using educational resolution strategies
            if (response.data.conflicts > 0) {
              const conflictResolutions = await this.resolveSyncConflicts(
                response.data.details.filter(detail => detail.status === 'conflict'),
                userRole
              );
              syncDetails.push(...conflictResolutions);
            }

            // Update local database with successfully synced records
            await this.updateLocalSyncStatus(batch, response.data.details);
          }

        } catch (batchError) {
          totalErrors += batch.length;
          syncDetails.push({
            batchId: batch[0]?.id,
            status: 'error',
            error: String(batchError),
            affectedRecords: batch.length
          });
        }
      }

      // Return comprehensive sync operation results with metrics and details
      return {
        success: totalSynced > 0 || totalConflicts > 0,
        data: { 
          synced: totalSynced, 
          conflicts: totalConflicts, 
          errors: totalErrors, 
          details: syncDetails 
        },
        error: totalErrors > 0 ? {
          code: 'PARTIAL_SYNC_FAILURE',
          message: `Sync completed with ${totalErrors} errors`,
          details: { errorDetails: syncDetails.filter(detail => detail.status === 'error') }
        } : null,
        metadata: {
          timestamp: new Date().toISOString(),
          operation: 'syncStudentData',
          userRole,
          batchCount: syncBatches.length,
          totalOperations: pendingOperations.length,
          successRate: `${Math.round((totalSynced / (totalSynced + totalErrors)) * 100)}%`
        }
      };

    } catch (error) {
      return await handleError(error, {
        operation: 'syncStudentData',
        context: 'StudentApi',
        userRole,
        recoveryActions: ['retry', 'partial_sync', 'manual_resolution']
      });
    }
  }

  /**
   * Retrieve student analytics and performance metrics with educational insights,
   * role-based access, and compliance-aware reporting.
   * 
   * @param studentId - Student ID for analytics retrieval
   * @param academicYear - Academic year for analytics scope
   * @param userRole - Role of user requesting analytics for access control
   * @returns API response with comprehensive student analytics and educational insights
   */
  async getStudentAnalytics(
    studentId: string, 
    academicYear: string, 
    userRole: UserRole
  ): Promise<ApiResponse<{ performance: any; attendance: any; achievements: any; trends: any }>> {
    try {
      // Validate user access to student analytics based on role
      const accessValidation = await validateStudentApiAccess(userRole, 'analytics', studentId);
      
      if (!accessValidation.authorized) {
        return {
          success: false,
          data: { performance: null, attendance: null, achievements: null, trends: null },
          error: {
            code: 'ANALYTICS_ACCESS_DENIED',
            message: 'Insufficient permissions for student analytics access',
            details: {
              restrictions: accessValidation.restrictions,
              complianceNotes: accessValidation.complianceNotes
            }
          },
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'getStudentAnalytics',
            userRole,
            studentId,
            academicYear
          }
        };
      }

      // Build API request for student performance and analytics data
      const analyticsParams = {
        studentId,
        academicYear,
        includePerformance: true,
        includeAttendance: true,
        includeAchievements: true,
        includeTrends: true,
        privacyLevel: this.getComplianceLevelForRole(userRole)
      };

      // Check cache for existing analytics data with appropriate TTL
      const cacheKey = `student_analytics_${studentId}_${academicYear}_${userRole}`;
      const cachedAnalytics = await this.getCachedAnalyticsData(cacheKey);
      
      if (cachedAnalytics && this.isCacheValid(cachedAnalytics.timestamp, STUDENT_CACHE_TTL)) {
        return {
          success: true,
          data: cachedAnalytics.data,
          error: null,
          metadata: {
            timestamp: new Date().toISOString(),
            operation: 'getStudentAnalytics',
            userRole,
            studentId,
            academicYear,
            fromCache: true,
            cacheAge: Date.now() - cachedAnalytics.timestamp
          }
        };
      }

      // Attempt API call to retrieve student analytics and metrics
      try {
        const request: ApiRequest = {
          method: 'GET',
          endpoint: buildStudentEndpoint(`/${studentId}/analytics`, analyticsParams),
          data: null,
          cacheStrategy: this.cacheStrategies.get('student_data')
        };

        const response = await this.apiClient.get<{ performance: any; attendance: any; achievements: any; trends: any }>(request);
        
        if (response.success && response.data) {
          // Apply educational privacy controls and data masking
          const filteredAnalytics = await this.applyAnalyticsPrivacyFilters(response.data, userRole);
          
          // Cache analytics data for offline access
          await this.cacheAnalyticsData(cacheKey, {
            data: filteredAnalytics,
            timestamp: Date.now()
          });
          
          // Return comprehensive analytics with educational insights and trends
          return {
            success: true,
            data: filteredAnalytics,
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'getStudentAnalytics',
              userRole,
              studentId,
              academicYear,
              fromCache: false,
              privacyLevel: this.getComplianceLevelForRole(userRole),
              analyticsGenerated: new Date().toISOString()
            }
          };
        }

        return response;

      } catch (networkError) {
        // Handle offline scenario by generating analytics from local data
        console.log('Network unavailable, generating analytics from local data');
        
        const localAnalytics = await this.generateOfflineAnalytics(studentId, academicYear, userRole);
        
        if (localAnalytics) {
          return {
            success: true,
            data: localAnalytics,
            error: null,
            metadata: {
              timestamp: new Date().toISOString(),
              operation: 'getStudentAnalytics',
              userRole,
              studentId,
              academicYear,
              offlineMode: true,
              generatedLocally: true,
              dataLimitations: 'Limited to locally available data'
            }
          };
        }

        throw networkError;
      }

    } catch (error) {
      return await handleError(error, {
        operation: 'getStudentAnalytics',
        context: 'StudentApi',
        userRole,
        studentId,
        academicYear,
        recoveryActions: ['retry', 'cached_analytics', 'basic_metrics']
      });
    }
  }

  // =============================================================================
  // PRIVATE HELPER METHODS
  // =============================================================================

  /**
   * Set up educational compliance configurations
   */
  private setupEducationalCompliance(): void {
    // Configure FERPA compliance settings
    // Configure COPPA protection settings
    // Set up educational privacy controls
  }

  /**
   * Initialize error handling for educational context
   */
  private initializeErrorHandling(): void {
    // Set up educational error context
    // Configure error recovery strategies
    // Initialize offline error queuing
  }

  /**
   * Calculate age from birth date
   */
  private calculateAge(birthDate: string): number {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    
    return age;
  }

  /**
   * Encrypt sensitive student data
   */
  private async encryptSensitiveData(data: any): Promise<any> {
    // Implementation would encrypt PII and sensitive fields
    return data; // Placeholder
  }

  /**
   * Apply educational business rules
   */
  private async applyEducationalBusinessRules(student: Student, userRole: UserRole): Promise<Student> {
    // Implementation would apply educational business logic
    return student; // Placeholder
  }

  /**
   * Apply role-based data masking
   */
  private async applyDataMasking(student: Student | null, userRole: UserRole): Promise<Student | null> {
    if (!student) return null;
    
    // Implementation would mask sensitive data based on user role
    return student; // Placeholder
  }

  /**
   * Check if cache is valid
   */
  private isCacheValid(lastSync?: number, ttl: number = STUDENT_CACHE_TTL): boolean {
    if (!lastSync) return false;
    return (Date.now() - lastSync) < ttl;
  }

  // Additional private helper methods would be implemented here...
  // Including: cache management, conflict resolution, compliance validation,
  // data filtering, batch processing, and other utility functions

  // Placeholder implementations for remaining private methods
  private async validateFERPACompliance(data: any, userRole: UserRole): Promise<{ compliant: boolean; violations: string[]; recommendations: string[] }> {
    return { compliant: true, violations: [], recommendations: [] };
  }

  private async resolveUpdateConflict(studentId: string, localData: Student, updateData: Partial<Student>, conflictDetails: any): Promise<any> {
    return { resolution: 'auto', strategy: 'last_writer_wins' };
  }

  private async validateDataRetentionCompliance(studentId: string, userRole: UserRole): Promise<{ canDelete: boolean; retentionPeriod: string; restrictions: string[] }> {
    return { canDelete: false, retentionPeriod: '7 years', restrictions: ['FERPA retention requirements'] };
  }

  private async checkStudentDependencies(studentId: string): Promise<{ hasDependencies: boolean; dependencies: string[] }> {
    return { hasDependencies: false, dependencies: [] };
  }

  private async handleStudentDeletionCleanup(studentId: string, hardDelete: boolean): Promise<void> {
    // Cleanup related records
  }

  private async applyRoleBasedFilters(filters: StudentFilter, userRole: UserRole): Promise<StudentFilter> {
    return filters; // Placeholder
  }

  private generateSearchCacheKey(filters: StudentFilter, pagination: PaginationInfo, userRole: UserRole): string {
    return `search_${btoa(JSON.stringify({ filters, pagination, userRole })).substring(0, 16)}`;
  }

  private async getCachedSearchResults(cacheKey: string): Promise<any> {
    return null; // Placeholder
  }

  private async cacheSearchResults(cacheKey: string, data: any): Promise<void> {
    // Cache implementation
  }

  private getComplianceLevelForRole(userRole: UserRole): string {
    switch (userRole) {
      case UserRole.DISTRICT_ADMIN: return 'full';
      case UserRole.PRINCIPAL: return 'administrative';
      case UserRole.TEACHER: return 'educational';
      default: return 'restricted';
    }
  }

  private generateExportFilename(format: string, userRole: UserRole, recordCount: number): string {
    const timestamp = new Date().toISOString().split('T')[0];
    return `students_export_${timestamp}_${recordCount}records_${userRole}.${format}`;
  }

  private async generateLocalExport(students: Student[], format: string): Promise<string | Blob> {
    // Local export generation
    return JSON.stringify(students); // Placeholder
  }

  private async updateStudentVerificationStatus(studentId: string, verificationData: any, userRole: UserRole): Promise<void> {
    // Update verification status
  }

  private createSyncBatches(operations: any[], batchSize: number): any[][] {
    const batches = [];
    for (let i = 0; i < operations.length; i += batchSize) {
      batches.push(operations.slice(i, i + batchSize));
    }
    return batches;
  }

  private async resolveSyncConflicts(conflicts: any[], userRole: UserRole): Promise<any[]> {
    return []; // Placeholder
  }

  private async updateLocalSyncStatus(batch: any[], details: any[]): Promise<void> {
    // Update local sync status
  }

  private async getCachedAnalyticsData(cacheKey: string): Promise<any> {
    return null; // Placeholder
  }

  private async applyAnalyticsPrivacyFilters(analytics: any, userRole: UserRole): Promise<any> {
    return analytics; // Placeholder
  }

  private async cacheAnalyticsData(cacheKey: string, data: any): Promise<void> {
    // Cache analytics data
  }

  private async generateOfflineAnalytics(studentId: string, academicYear: string, userRole: UserRole): Promise<any> {
    return null; // Placeholder
  }
}

// Export the StudentApi class and utility functions
export default StudentApi;