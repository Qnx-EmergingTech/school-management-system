/**
 * Comprehensive API Mocking Suite for School Management System PWA Testing Infrastructure
 * 
 * Provides realistic mock implementations for all API services including student management,
 * staff operations, supply chain, infrastructure, and core API client functionality. 
 * Implements offline-first testing scenarios, educational data compliance validation,
 * sync conflict resolution, role-based access control testing, and comprehensive error
 * simulation for reliable PWA testing across diverse network conditions and educational workflows.
 * 
 * Features:
 * - Complete API service mocks with educational compliance (FERPA/COPPA)
 * - Realistic network delays and error injection for authentic testing environments
 * - Offline-first PWA testing with sync conflict generation and resolution scenarios
 * - Role-based access control testing with educational RBAC enforcement
 * - Comprehensive error simulation with educational context and recovery guidance
 * - Pre-configured test scenarios for diverse educational workflows and use cases
 * - Educational data privacy compliance validation and audit trail simulation
 * - Background sync testing and offline queue management for PWA validation
 * 
 * @fileoverview Comprehensive API mocking suite for educational PWA testing
 * @version 1.0.0
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 * @offline-first Full offline-first testing scenarios with sync conflict resolution
 */

// =============================================================================
// IMPORTS AND DEPENDENCIES
// =============================================================================

// Vitest mocking utilities for creating mock implementations and spy functions
import { vi } from 'vitest'; // ^1.0.0

// Core API client for HTTP communication with offline-first capabilities
import { ApiClient } from '../../services/api/apiClient';

// Student API service class for student data management operations
import { StudentApi } from '../../services/api/studentApi';

// Staff API service class for staff management and role assignment operations
import { StaffApiService } from '../../services/api/staffApi';

// Supply API service class for supply chain and inventory management operations
import { SupplyApi } from '../../services/api/supplyApi';

// Infrastructure API service class for facility management and maintenance operations
import { InfrastructureApiService } from '../../services/api/infrastructureApi';

// API types and interfaces for request/response structure
import {
  ApiRequest,
  ApiResponse,
  ApiError,
  HttpMethod,
  CacheType,
  EducationalPriority,
  ComplianceImpact,
  FilterOperator,
  SortDirection,
  PaginationInfo,
  ResponseMetadata,
  RetryConfig,
  RequestMetrics,
  BatchOptions,
  SyncApiRequest,
  SyncResult,
  ConflictResolution,
  ComplianceInfo,
  AuthenticatedRequest,
  CacheStrategy,
  QueueProcessingResult,
  ProcessQueueOptions,
  MetricsQuery
} from '../../types/api';

// Authentication and authorization types for RBAC testing
import { UserRole, AuthToken } from '../../types/auth';

// Synchronization types for offline-first testing scenarios
import { SyncStatus, ConflictType } from '../../types/sync';

// Educational entity types for comprehensive data modeling
import { Student } from '../../types/student';
import { Staff } from '../../types/staff';
import { Supply } from '../../types/supply';
import { Infrastructure } from '../../types/infrastructure';

// Test fixture data for realistic educational scenarios
import {
  createMockStudent,
  mockStudentsDataset,
  mockStudentConflictDemographic
} from '../fixtures/studentData';

import { mockStaffDataset } from '../fixtures/staffData';
import { mockSupplyDataset } from '../fixtures/supplyData';
import { mockInfrastructureDataset } from '../fixtures/infrastructureData';

// =============================================================================
// GLOBAL MOCK CONFIGURATION CONSTANTS
// =============================================================================

/** Default mock API response delay in milliseconds for realistic testing */
const MOCK_API_DELAY = 100;

/** 5% error rate for mock API calls to simulate real-world failures */
const MOCK_ERROR_RATE = 0.05;

/** Global flag to simulate offline mode for testing */
let MOCK_NETWORK_OFFLINE = false;

/** Global flag to enable sync conflict scenarios in mock responses */
let MOCK_SYNC_CONFLICTS = false;

/** Enable role-based access control validation in mock APIs */
const MOCK_RBAC_ENFORCEMENT = true;

/** Enable educational compliance validation in mock responses */
const MOCK_COMPLIANCE_VALIDATION = true;

// =============================================================================
// UTILITY FUNCTIONS FOR MOCK INFRASTRUCTURE
// =============================================================================

/**
 * Factory function to create standardized mock API response objects with educational metadata,
 * compliance information, and realistic response structure for comprehensive testing scenarios.
 * 
 * @param data - Response data payload of generic type T
 * @param overrides - Optional response property overrides for customization
 * @returns Complete mock API response with educational compliance metadata and realistic structure
 */
export function createMockApiResponse<T>(
  data: T,
  overrides: Partial<ApiResponse<T>> = {}
): ApiResponse<T> {
  // Generate unique request ID for correlation tracking and audit trail
  const requestId = `REQ_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Create response metadata with timestamp, processing time, and educational context
  const metadata: ResponseMetadata = {
    timestamp: new Date().toISOString(),
    requestId,
    processingTime: Math.floor(Math.random() * 50) + 10, // 10-60ms processing time
    version: '1.0.0',
    educationalContext: true,
    complianceLevel: 'ferpa_coppa_compliant',
    cacheInfo: {
      cached: false,
      cacheKey: `cache_${requestId}`,
      ttl: 300000, // 5 minutes
      lastModified: new Date().toISOString()
    },
    syncInfo: {
      syncId: `SYNC_${Date.now()}`,
      lastSync: new Date().toISOString(),
      nextSync: new Date(Date.now() + 300000).toISOString(), // Next sync in 5 minutes
      syncStatus: SyncStatus.SYNCED,
      conflictCount: 0
    },
    auditTrail: {
      userId: 'MOCK_USER',
      action: 'api_request',
      timestamp: new Date().toISOString(),
      ipAddress: '127.0.0.1',
      userAgent: 'MockTestAgent/1.0'
    }
  };

  // Apply educational compliance information including FERPA and COPPA status
  if (MOCK_COMPLIANCE_VALIDATION) {
    metadata.complianceInfo = {
      ferpaStatus: 'compliant',
      coppaApplicable: false,
      dataClassification: 'educational_record',
      accessLevel: 'authorized_personnel',
      retentionPolicy: '7_years',
      encryptionStatus: 'encrypted_at_rest',
      auditRequired: true
    };
  }

  // Add cache information and sync status for offline-first testing
  if (Math.random() > 0.7) {
    metadata.cacheInfo.cached = true;
    metadata.cacheInfo.cacheAge = Math.floor(Math.random() * 60000); // Up to 1 minute cache age
  }

  // Include audit trail and access logging for educational compliance
  const baseResponse: ApiResponse<T> = {
    success: true,
    data,
    error: null,
    metadata
  };

  // Apply any custom overrides while maintaining response structure integrity
  return { ...baseResponse, ...overrides };
}

/**
 * Factory function to create realistic API error objects with educational context,
 * compliance implications, and actionable recovery guidance for comprehensive error testing scenarios.
 * 
 * @param statusCode - HTTP status code for the error condition
 * @param message - Human-readable error message with educational context
 * @param overrides - Optional error property overrides for customization
 * @returns Complete mock API error with educational context and recovery guidance
 */
export function createMockApiError(
  statusCode: number,
  message: string,
  overrides: Partial<ApiError> = {}
): ApiError {
  // Generate appropriate error code based on status code and educational context
  let errorCode = 'UNKNOWN_ERROR';
  let educationalContext: any = {};
  
  switch (statusCode) {
    case 400:
      errorCode = 'VALIDATION_ERROR';
      educationalContext = {
        affectedEntityTypes: ['student', 'academic_record'],
        complianceImpact: ComplianceImpact.LOW,
        requiresManualReview: false
      };
      break;
    case 401:
      errorCode = 'AUTHENTICATION_ERROR';
      educationalContext = {
        affectedEntityTypes: ['user_session'],
        complianceImpact: ComplianceImpact.HIGH,
        requiresManualReview: true,
        securityImplications: true
      };
      break;
    case 403:
      errorCode = 'AUTHORIZATION_ERROR';
      educationalContext = {
        affectedEntityTypes: ['protected_educational_record'],
        complianceImpact: ComplianceImpact.HIGH,
        requiresManualReview: true,
        ferpaViolation: false
      };
      break;
    case 404:
      errorCode = 'RESOURCE_NOT_FOUND';
      educationalContext = {
        affectedEntityTypes: ['educational_resource'],
        complianceImpact: ComplianceImpact.LOW,
        requiresManualReview: false
      };
      break;
    case 409:
      errorCode = 'CONFLICT_ERROR';
      educationalContext = {
        affectedEntityTypes: ['student_enrollment', 'class_assignment'],
        complianceImpact: ComplianceImpact.MEDIUM,
        requiresManualReview: true,
        syncConflict: true
      };
      break;
    case 500:
      errorCode = 'INTERNAL_SERVER_ERROR';
      educationalContext = {
        affectedEntityTypes: ['system_operation'],
        complianceImpact: ComplianceImpact.HIGH,
        requiresManualReview: true,
        systemCritical: true
      };
      break;
  }

  // Create educational error context with affected entity types and compliance impact
  const baseError: ApiError = {
    code: errorCode,
    message,
    statusCode,
    timestamp: new Date().toISOString(),
    requestId: `ERR_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    educationalContext,
    details: {
      originalError: message,
      stackTrace: null, // In production, this would contain actual stack trace
      context: 'mock_testing_environment'
    }
  };

  // Determine retry eligibility based on error type and educational operations
  baseError.retryable = [409, 500, 502, 503, 504].includes(statusCode);
  
  // Add field-specific error details for validation and business rule violations
  if (statusCode === 400) {
    baseError.fieldErrors = {
      general: [message],
      validationRules: ['Required field validation', 'Educational data format validation']
    };
  }

  // Include educational compliance implications and regulatory considerations
  if (MOCK_COMPLIANCE_VALIDATION) {
    baseError.complianceNotes = [
      'Error logged for educational compliance audit',
      'Access attempt recorded per FERPA requirements'
    ];
    
    if ([401, 403].includes(statusCode)) {
      baseError.complianceNotes.push('Security incident logged for administrative review');
    }
  }

  // Apply recovery guidance and recommended actions for educational workflows
  const recoveryActions = {
    400: ['Validate input data', 'Check required fields', 'Review educational data format'],
    401: ['Re-authenticate user', 'Check session validity', 'Contact IT support'],
    403: ['Contact administrator for permissions', 'Review role assignments', 'Check educational access rights'],
    404: ['Verify resource exists', 'Check spelling and formatting', 'Contact support if persistent'],
    409: ['Review conflicting data', 'Manual resolution required', 'Contact administrator'],
    500: ['Retry operation', 'Contact technical support', 'Check system status']
  };

  baseError.recoveryActions = recoveryActions[statusCode as keyof typeof recoveryActions] || ['Contact support'];

  // Set error timestamp and correlation tracking for audit requirements
  baseError.correlationId = `CORR_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Return complete mock API error with actionable information and educational context
  return { ...baseError, ...overrides };
}

/**
 * Simulate realistic network delays for API responses based on operation type, data size,
 * and network conditions to create authentic testing environments for offline-first PWA validation.
 * 
 * @param operationType - Type of API operation (read, write, bulk, sync) for delay calculation
 * @param dataSize - Size of request/response data in bytes for latency simulation
 * @returns Promise that resolves after calculated network delay
 */
export async function simulateNetworkDelay(
  operationType: string = 'read',
  dataSize: number = 1000
): Promise<void> {
  // Return immediately if offline mode is enabled
  if (MOCK_NETWORK_OFFLINE) {
    throw new Error('Network unavailable - offline mode enabled');
  }

  // Calculate base delay based on operation type and complexity
  let baseDelay = MOCK_API_DELAY;
  
  switch (operationType) {
    case 'read':
      baseDelay = Math.floor(Math.random() * 50) + 25; // 25-75ms
      break;
    case 'write':
      baseDelay = Math.floor(Math.random() * 100) + 50; // 50-150ms
      break;
    case 'bulk':
      baseDelay = Math.floor(Math.random() * 300) + 200; // 200-500ms
      break;
    case 'sync':
      baseDelay = Math.floor(Math.random() * 200) + 100; // 100-300ms
      break;
    case 'government_api':
      baseDelay = Math.floor(Math.random() * 2000) + 1000; // 1-3 seconds for external APIs
      break;
  }

  // Apply data size multiplier for realistic bandwidth simulation
  const dataSizeMultiplier = Math.max(1, Math.floor(dataSize / 10000)); // 1ms per 10KB
  baseDelay += dataSizeMultiplier;

  // Add random variance to simulate real-world network conditions
  const variance = Math.floor(Math.random() * 20) - 10; // ±10ms variance
  const finalDelay = Math.max(10, baseDelay + variance);

  // Apply educational environment considerations (rural connectivity, device limitations)
  const educationalEnvironmentDelay = Math.random() > 0.8 ? Math.floor(Math.random() * 50) : 0;
  const totalDelay = finalDelay + educationalEnvironmentDelay;

  // Use setTimeout to create authentic async delay experience
  return new Promise(resolve => setTimeout(resolve, totalDelay));
}

/**
 * Validate user permissions for mock API operations based on educational roles,
 * resource access patterns, and RBAC enforcement to ensure realistic permission testing scenarios.
 * 
 * @param userRole - User role for permission validation (Principal, Teacher, etc.)
 * @param operation - API operation being performed for permission checking
 * @param resourceType - Type of educational resource being accessed
 * @returns True if user has permission for the requested operation
 */
export function validateMockPermissions(
  userRole: UserRole,
  operation: string,
  resourceType: string
): boolean {
  // Return true if RBAC enforcement is disabled in mock configuration
  if (!MOCK_RBAC_ENFORCEMENT) {
    return true;
  }

  // Load role-based permissions matrix for educational operations
  const permissionsMatrix: Record<UserRole, Record<string, string[]>> = {
    [UserRole.DISTRICT_ADMIN]: {
      students: ['create', 'read', 'update', 'delete', 'bulk_create', 'bulk_update', 'export', 'sync'],
      staff: ['create', 'read', 'update', 'delete', 'assign_role', 'bulk_update', 'export'],
      supplies: ['create', 'read', 'update', 'delete', 'allocate', 'report', 'bulk_update'],
      infrastructure: ['create', 'read', 'update', 'delete', 'assess', 'maintain', 'report']
    },
    [UserRole.PRINCIPAL]: {
      students: ['create', 'read', 'update', 'export', 'sync'],
      staff: ['read', 'update', 'assign_role', 'export'],
      supplies: ['read', 'allocate', 'report'],
      infrastructure: ['read', 'assess', 'maintain', 'report']
    },
    [UserRole.TEACHER]: {
      students: ['read', 'update'], // Limited to assigned classes
      staff: ['read'], // Limited to school directory
      supplies: ['read'],
      infrastructure: ['read']
    },
    [UserRole.SUPPLY_OFFICER]: {
      students: [],
      staff: ['read'],
      supplies: ['create', 'read', 'update', 'allocate', 'report', 'bulk_update'],
      infrastructure: ['read']
    }
  };

  // Validate resource-specific access rules based on user role
  const rolePermissions = permissionsMatrix[userRole];
  if (!rolePermissions || !rolePermissions[resourceType]) {
    return false;
  }

  const allowedOperations = rolePermissions[resourceType];
  const hasPermission = allowedOperations.includes(operation);

  // Apply educational context constraints (school-level, class-level access)
  if (hasPermission && userRole === UserRole.TEACHER) {
    // Teachers have additional constraints - they can only access their assigned students
    if (resourceType === 'students' && ['read', 'update'].includes(operation)) {
      // In a real system, this would check class assignments
      return Math.random() > 0.2; // 80% chance teacher has access to the student
    }
  }

  // Check for special educational permissions (FERPA access, medical information)
  if (hasPermission && operation.includes('medical') && userRole !== UserRole.DISTRICT_ADMIN) {
    return false; // Only district admins can access medical information
  }

  // Apply time-based or context-dependent permission restrictions
  const currentHour = new Date().getHours();
  if (operation === 'export' && currentHour < 6 || currentHour > 22) {
    return userRole === UserRole.DISTRICT_ADMIN; // Only admins can export outside business hours
  }

  // Return permission validation result with educational compliance consideration
  return hasPermission;
}

/**
 * Generate realistic sync conflict scenarios for offline-first testing including demographic conflicts,
 * enrollment changes, and educational data inconsistencies with resolution strategies.
 * 
 * @param localData - Local version of data that conflicts with remote
 * @param remoteData - Remote version of data creating conflict
 * @param conflictType - Type of conflict (demographic, enrollment, guardian, etc.)
 * @returns Generated conflict scenario with resolution metadata and educational context
 */
export function generateMockSyncConflict(
  localData: any,
  remoteData: any,
  conflictType: string
): ConflictResolution {
  // Generate unique conflict identifier for tracking
  const conflictId = `CONFLICT_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Analyze data differences between local and remote versions
  const differences: string[] = [];
  const conflictFields: string[] = [];
  
  // Simple field comparison for demonstration (would be more sophisticated in production)
  Object.keys(localData).forEach(key => {
    if (localData[key] !== remoteData[key]) {
      differences.push(`${key}: local="${localData[key]}" vs remote="${remoteData[key]}"`);
      conflictFields.push(key);
    }
  });

  // Classify conflict type and severity based on educational impact
  let severity: 'low' | 'medium' | 'high' = 'medium';
  let resolutionStrategy: string = 'manual_review';
  let educationalPriority = EducationalPriority.MEDIUM;

  switch (conflictType) {
    case 'demographic':
      severity = 'low';
      resolutionStrategy = 'last_write_wins';
      educationalPriority = EducationalPriority.LOW;
      break;
    case 'enrollment':
      severity = 'high';
      resolutionStrategy = 'administrative_override';
      educationalPriority = EducationalPriority.HIGH;
      break;
    case 'guardian':
      severity = 'medium';
      resolutionStrategy = 'merge_changes';
      educationalPriority = EducationalPriority.MEDIUM;
      break;
    case 'medical':
      severity = 'high';
      resolutionStrategy = 'manual_review';
      educationalPriority = EducationalPriority.CRITICAL;
      break;
  }

  // Generate conflict metadata with timestamps and user attribution
  const conflictResolution: ConflictResolution = {
    conflictId,
    conflictType,
    severity,
    detectedAt: new Date().toISOString(),
    localVersion: {
      data: localData,
      timestamp: localData.updatedAt || Date.now() - 60000, // 1 minute ago
      userId: 'LOCAL_USER'
    },
    remoteVersion: {
      data: remoteData,
      timestamp: remoteData.updatedAt || Date.now(),
      userId: 'REMOTE_USER'
    },
    conflictingFields,
    differences,
    resolutionStrategy,
    educationalPriority,
    requiresManualReview: ['manual_review', 'administrative_override'].includes(resolutionStrategy),
    educationalContext: {
      affectedStudents: conflictType === 'enrollment' ? 1 : 0,
      affectedClasses: conflictType === 'enrollment' ? 1 : 0,
      complianceImpact: severity === 'high' ? ComplianceImpact.HIGH : ComplianceImpact.LOW,
      ferpaImplications: ['medical', 'academic'].includes(conflictType)
    }
  };

  // Apply educational conflict resolution rules and priorities
  if (conflictType === 'medical' || conflictType === 'enrollment') {
    conflictResolution.recommendedAction = 'Contact school administrator for immediate resolution';
    conflictResolution.escalationRequired = true;
  } else {
    conflictResolution.recommendedAction = 'Review changes and apply appropriate resolution';
    conflictResolution.escalationRequired = false;
  }

  // Include manual review requirements for complex educational conflicts
  if (conflictResolution.requiresManualReview) {
    conflictResolution.reviewInstructions = [
      'Compare local and remote versions carefully',
      'Consider educational impact and compliance requirements',
      'Document resolution decision for audit trail',
      'Notify affected parties if necessary'
    ];
  }

  // Return comprehensive conflict scenario with resolution guidance
  return conflictResolution;
}

/**
 * Apply educational compliance validation and metadata to mock API responses including
 * FERPA status, COPPA requirements, and audit trail information for comprehensive compliance testing.
 * 
 * @param data - Data object to apply compliance validation to
 * @param userRole - User role for compliance context and access validation
 * @returns Educational compliance information with FERPA, COPPA status and audit details
 */
export function mockEducationalCompliance(
  data: any,
  userRole: UserRole
): ComplianceInfo {
  // Return minimal compliance info if validation is disabled
  if (!MOCK_COMPLIANCE_VALIDATION) {
    return {
      ferpaStatus: 'not_validated',
      coppaApplicable: false,
      dataClassification: 'unclassified',
      accessLevel: 'unrestricted',
      retentionPolicy: 'default',
      encryptionStatus: 'unencrypted',
      auditRequired: false
    };
  }

  // Analyze data for educational privacy requirements and sensitivity
  const containsPII = data.personalInfo || data.contactInfo || data.medicalInfo;
  const containsEducationalRecords = data.academicInfo || data.grades || data.attendance;
  const isStudentData = data.studentId !== undefined;
  const isUnder13 = data.isUnder13 || (data.personalInfo?.age && data.personalInfo.age < 13);

  // Apply FERPA compliance checks based on educational record types
  let ferpaStatus: string = 'compliant';
  if (containsEducationalRecords) {
    // Validate FERPA access based on user role
    if (userRole === UserRole.TEACHER && !validateMockPermissions(userRole, 'read', 'students')) {
      ferpaStatus = 'access_restricted';
    }
  }

  // Validate COPPA requirements for students under 13 years old
  const coppaApplicable = isStudentData && isUnder13;
  let coppaStatus = 'not_applicable';
  if (coppaApplicable) {
    coppaStatus = data.coppaConsent?.hasConsent ? 'compliant' : 'violation';
  }

  // Generate audit trail information for educational compliance tracking
  const auditTrail = {
    accessTime: new Date().toISOString(),
    accessedBy: userRole,
    accessReason: 'mock_testing',
    dataAccessed: Object.keys(data).join(', '),
    complianceChecked: true
  };

  // Apply data classification based on educational sensitivity levels
  let dataClassification = 'public';
  let accessLevel = 'unrestricted';
  
  if (containsPII) {
    dataClassification = 'confidential';
    accessLevel = 'authorized_personnel';
  }
  
  if (data.medicalInfo || data.specialNeeds) {
    dataClassification = 'highly_confidential';
    accessLevel = 'limited_personnel';
  }

  // Include encryption status and access control metadata
  const encryptionRequired = ['confidential', 'highly_confidential'].includes(dataClassification);
  
  // Return comprehensive compliance information for mock response
  const complianceInfo: ComplianceInfo = {
    ferpaStatus,
    coppaApplicable,
    coppaStatus: coppaApplicable ? coppaStatus : undefined,
    dataClassification,
    accessLevel,
    retentionPolicy: isStudentData ? '7_years' : '5_years',
    encryptionStatus: encryptionRequired ? 'encrypted_at_rest' : 'unencrypted',
    auditRequired: containsEducationalRecords || containsPII,
    auditTrail,
    complianceNotes: [
      `FERPA status: ${ferpaStatus}`,
      coppaApplicable ? `COPPA applicable: ${coppaStatus}` : 'COPPA not applicable',
      `Data classification: ${dataClassification}`,
      `Access level: ${accessLevel}`
    ]
  };

  return complianceInfo;
}

// =============================================================================
// MOCK API CLIENT IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive mock implementation of the ApiClient class providing realistic HTTP communication
 * simulation, offline-first behavior testing, educational compliance validation, and comprehensive
 * error scenarios for PWA testing. Implements all ApiClient methods with educational context and
 * realistic response patterns.
 */
export class MockApiClient {
  private config: any;
  private mockData: Map<string, any>;
  private requestLog: ApiRequest[];
  private responseCache: Map<string, any>;
  private isOffline: boolean;
  private requestCount: number;
  private authToken: string | null;

  /**
   * Initialize mock API client with comprehensive testing configuration, educational compliance
   * settings, and realistic behavior simulation for reliable PWA testing scenarios.
   * 
   * @param config - Complete mock configuration including error rates, delays, compliance validation, and educational testing scenarios
   */
  constructor(config: any = {}) {
    // Store mock configuration with educational testing parameters and compliance settings
    this.config = {
      errorRate: config.errorRate || MOCK_ERROR_RATE,
      delay: config.delay || MOCK_API_DELAY,
      offlineMode: config.offlineMode || false,
      rbacEnforcement: config.rbacEnforcement !== undefined ? config.rbacEnforcement : MOCK_RBAC_ENFORCEMENT,
      complianceValidation: config.complianceValidation !== undefined ? config.complianceValidation : MOCK_COMPLIANCE_VALIDATION,
      ...config
    };

    // Initialize mock data store with realistic educational data from test fixtures
    this.mockData = new Map();
    this.populateMockData();

    // Set up request logging for verification and debugging of test scenarios
    this.requestLog = [];

    // Configure response cache simulation for testing offline-first behavior
    this.responseCache = new Map();

    // Initialize offline status simulation for network condition testing
    this.isOffline = this.config.offlineMode || MOCK_NETWORK_OFFLINE;

    // Set up error rate simulation for realistic failure scenario testing
    this.requestCount = 0;

    // Initialize authentication token for role-based testing
    this.authToken = null;

    console.log('MockApiClient initialized with educational compliance settings');
  }

  /**
   * Mock implementation of the primary HTTP request method with comprehensive offline-first simulation,
   * educational compliance validation, error injection, and realistic response patterns for thorough API testing.
   * 
   * @param request - Complete API request configuration for mock processing and response generation
   * @returns Mock API response with educational validation, compliance metadata, and realistic structure
   */
  async request<T>(request: ApiRequest): Promise<ApiResponse<T>> {
    // Log API request for test verification and debugging analysis
    this.requestLog.push({ ...request, timestamp: Date.now() });
    this.requestCount++;

    // Validate request structure and educational compliance requirements
    if (!request.method || !request.endpoint) {
      return createMockApiResponse<T>(
        null as T,
        {
          success: false,
          error: createMockApiError(400, 'Invalid request structure: method and endpoint required')
        }
      );
    }

    // Check mock offline status and apply offline-first behavior simulation
    if (this.isOffline) {
      throw new Error('Network request failed: Device is offline');
    }

    // Apply permission validation based on user role and educational RBAC rules
    const resourceType = this.extractResourceType(request.endpoint);
    const operation = this.mapMethodToOperation(request.method);
    
    if (this.config.rbacEnforcement && this.authToken) {
      const userRole = this.extractUserRoleFromToken(this.authToken);
      
      if (!validateMockPermissions(userRole, operation, resourceType)) {
        await simulateNetworkDelay(operation, JSON.stringify(request.data).length);
        return createMockApiResponse<T>(
          null as T,
          {
            success: false,
            error: createMockApiError(403, `Access denied: Insufficient permissions for ${operation} on ${resourceType}`)
          }
        );
      }
    }

    // Simulate network delay based on operation type and data size
    await simulateNetworkDelay(operation, JSON.stringify(request.data || {}).length);

    // Inject errors based on configured error rate and scenario testing
    if (Math.random() < this.config.errorRate) {
      const errorCodes = [400, 401, 403, 404, 409, 500, 502, 503];
      const statusCode = errorCodes[Math.floor(Math.random() * errorCodes.length)];
      const errorMessage = this.generateContextualErrorMessage(statusCode, resourceType, operation);
      
      return createMockApiResponse<T>(
        null as T,
        {
          success: false,
          error: createMockApiError(statusCode, errorMessage)
        }
      );
    }

    // Process request against mock data store with educational business rules
    const responseData = await this.processRequest<T>(request);

    // Apply educational compliance validation and metadata enrichment
    let complianceInfo: ComplianceInfo | undefined;
    if (this.config.complianceValidation && responseData) {
      const userRole = this.authToken ? this.extractUserRoleFromToken(this.authToken) : UserRole.DISTRICT_ADMIN;
      complianceInfo = mockEducationalCompliance(responseData, userRole);
    }

    // Generate realistic mock response with educational context and audit information
    const response = createMockApiResponse(responseData, {
      metadata: {
        ...createMockApiResponse(null).metadata,
        complianceInfo
      }
    });

    // Update response cache and sync status for offline-first testing
    if (request.cacheStrategy) {
      const cacheKey = this.generateCacheKey(request);
      this.responseCache.set(cacheKey, {
        data: responseData,
        timestamp: Date.now(),
        ttl: request.cacheStrategy.ttl || 300000
      });
    }

    // Return comprehensive mock API response with educational compliance metadata
    return response;
  }

  /**
   * Mock HTTP GET request with realistic data retrieval, caching simulation,
   * educational compliance validation, and comprehensive response generation for read operation testing.
   */
  async get<T>(endpoint: string, options: any = {}): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: HttpMethod.GET,
      endpoint,
      data: null,
      headers: options.headers || {},
      cacheStrategy: options.cacheStrategy
    });
  }

  /**
   * Mock HTTP POST request with data validation, educational compliance checking,
   * creation simulation, and comprehensive response generation for write operation testing.
   */
  async post<T>(endpoint: string, data: any, options: any = {}): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: HttpMethod.POST,
      endpoint,
      data,
      headers: options.headers || {},
      cacheStrategy: options.cacheStrategy
    });
  }

  /**
   * Mock HTTP PUT request with complete resource replacement, conflict detection,
   * educational validation, and comprehensive update simulation for modification testing.
   */
  async put<T>(endpoint: string, data: any, options: any = {}): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: HttpMethod.PUT,
      endpoint,
      data,
      headers: options.headers || {},
      cacheStrategy: options.cacheStrategy
    });
  }

  /**
   * Mock HTTP PATCH request with partial updates, field-level validation,
   * educational compliance checking, and incremental modification simulation for targeted update testing.
   */
  async patch<T>(endpoint: string, data: any, options: any = {}): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: HttpMethod.PATCH,
      endpoint,
      data,
      headers: options.headers || {},
      cacheStrategy: options.cacheStrategy
    });
  }

  /**
   * Mock HTTP DELETE request with cascade handling, educational compliance validation,
   * safety checks, and comprehensive deletion simulation for removal operation testing.
   */
  async delete<T>(endpoint: string, options: any = {}): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: HttpMethod.DELETE,
      endpoint,
      data: null,
      headers: options.headers || {},
      cacheStrategy: options.cacheStrategy
    });
  }

  /**
   * Mock batch request processing with transaction simulation, educational workflow optimization,
   * error handling, and comprehensive bulk operation testing for performance validation.
   */
  async batch<T>(requests: ApiRequest[], options: BatchOptions = {}): Promise<ApiResponse<T[]>> {
    const results: T[] = [];
    const errors: any[] = [];
    
    // Process each request in the batch
    for (const request of requests) {
      try {
        const result = await this.request<T>(request);
        if (result.success && result.data) {
          results.push(result.data);
        } else if (result.error) {
          errors.push({ request: request.endpoint, error: result.error });
        }
      } catch (error) {
        errors.push({ request: request.endpoint, error: String(error) });
      }
    }

    // Return batch results with transaction status
    return createMockApiResponse(results, {
      metadata: {
        ...createMockApiResponse(null).metadata,
        batchInfo: {
          totalRequests: requests.length,
          successfulRequests: results.length,
          failedRequests: errors.length,
          errors: errors
        }
      }
    });
  }

  /**
   * Mock synchronization request processing with conflict generation, educational priority handling,
   * resolution simulation, and comprehensive offline-first testing for sync validation.
   */
  async sync<T>(syncRequest: SyncApiRequest): Promise<ApiResponse<SyncResult[]>> {
    const syncResults: SyncResult[] = [];
    
    // Process each sync operation
    for (const operation of syncRequest.operations) {
      const syncResult: SyncResult = {
        operationId: operation.id || `SYNC_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        status: SyncStatus.SYNCED,
        data: operation.data,
        conflicts: []
      };

      // Generate sync conflicts if enabled for testing
      if (MOCK_SYNC_CONFLICTS && Math.random() < 0.2) { // 20% chance of conflict
        const conflict = generateMockSyncConflict(
          operation.data,
          { ...operation.data, updatedAt: Date.now() + 1000 },
          'demographic'
        );
        
        syncResult.status = SyncStatus.CONFLICT;
        syncResult.conflicts.push(conflict);
      }

      syncResults.push(syncResult);
    }

    return createMockApiResponse(syncResults);
  }

  /**
   * Mock authentication token setting with validation, educational context extraction,
   * role assignment, and permission configuration for RBAC testing scenarios.
   */
  setAuthToken(token: string): void {
    this.authToken = token;
    console.log('MockApiClient: Auth token set for RBAC testing');
  }

  /**
   * Mock authentication token clearing with secure cleanup, session termination simulation,
   * and permission reset for logout and security testing scenarios.
   */
  clearAuthToken(): void {
    this.authToken = null;
    console.log('MockApiClient: Auth token cleared');
  }

  /**
   * Mock request metrics retrieval with performance analytics, educational insights,
   * operational statistics, and comprehensive testing metrics for monitoring validation.
   */
  getRequestMetrics(query?: MetricsQuery): RequestMetrics {
    return {
      totalRequests: this.requestCount,
      successfulRequests: Math.floor(this.requestCount * (1 - this.config.errorRate)),
      failedRequests: Math.floor(this.requestCount * this.config.errorRate),
      averageResponseTime: this.config.delay + Math.random() * 50,
      cacheHitRate: Math.random() * 0.6 + 0.3, // 30-90% cache hit rate
      offlineOperations: this.isOffline ? Math.floor(this.requestCount * 0.3) : 0,
      complianceValidations: this.config.complianceValidation ? this.requestCount : 0,
      rbacValidations: this.config.rbacEnforcement ? this.requestCount : 0
    };
  }

  /**
   * Mock offline request queue processing with educational priority handling,
   * conflict simulation, and comprehensive queue management for offline-first testing validation.
   */
  async processOfflineQueue(options: ProcessQueueOptions = {}): Promise<QueueProcessingResult> {
    const queueSize = Math.floor(Math.random() * 20) + 5; // 5-25 queued operations
    const processed = Math.floor(queueSize * 0.8); // 80% success rate
    const failed = queueSize - processed;
    
    return {
      totalOperations: queueSize,
      processedSuccessfully: processed,
      failed: failed,
      conflicts: Math.floor(processed * 0.1), // 10% conflict rate
      processingTime: Math.random() * 5000 + 1000, // 1-6 seconds
      networkStatus: this.isOffline ? 'offline' : 'online',
      educationalPriorityOperations: Math.floor(processed * 0.3)
    };
  }

  // =============================================================================
  // PRIVATE HELPER METHODS
  // =============================================================================

  /**
   * Populate mock data store with realistic educational data
   */
  private populateMockData(): void {
    this.mockData.set('students', mockStudentsDataset);
    this.mockData.set('staff', mockStaffDataset);
    this.mockData.set('supplies', mockSupplyDataset);
    this.mockData.set('infrastructure', mockInfrastructureDataset);
  }

  /**
   * Process individual API request and generate appropriate response
   */
  private async processRequest<T>(request: ApiRequest): Promise<T> {
    const resourceType = this.extractResourceType(request.endpoint);
    const resourceData = this.mockData.get(resourceType) || [];
    
    switch (request.method) {
      case HttpMethod.GET:
        return this.handleGetRequest<T>(request, resourceData);
      case HttpMethod.POST:
        return this.handlePostRequest<T>(request, resourceData);
      case HttpMethod.PUT:
      case HttpMethod.PATCH:
        return this.handleUpdateRequest<T>(request, resourceData);
      case HttpMethod.DELETE:
        return this.handleDeleteRequest<T>(request, resourceData);
      default:
        throw new Error(`Unsupported HTTP method: ${request.method}`);
    }
  }

  /**
   * Handle GET request processing
   */
  private handleGetRequest<T>(request: ApiRequest, resourceData: any[]): T {
    // Extract ID from endpoint if present
    const id = this.extractIdFromEndpoint(request.endpoint);
    
    if (id) {
      // Return specific resource
      const item = resourceData.find((item: any) => 
        item.id === id || item.studentId === id || item.staffId === id || item.supplyId === id || item.facilityId === id
      );
      return item as T;
    } else {
      // Return list of resources (potentially filtered)
      return resourceData.slice(0, 20) as T; // Limit to 20 for testing
    }
  }

  /**
   * Handle POST request processing (create)
   */
  private handlePostRequest<T>(request: ApiRequest, resourceData: any[]): T {
    const newId = `MOCK_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newItem = {
      ...request.data,
      id: newId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: SyncStatus.SYNCED
    };
    
    resourceData.push(newItem);
    return newItem as T;
  }

  /**
   * Handle PUT/PATCH request processing (update)
   */
  private handleUpdateRequest<T>(request: ApiRequest, resourceData: any[]): T {
    const id = this.extractIdFromEndpoint(request.endpoint);
    const existingItemIndex = resourceData.findIndex((item: any) => 
      item.id === id || item.studentId === id || item.staffId === id || item.supplyId === id || item.facilityId === id
    );
    
    if (existingItemIndex !== -1) {
      const updatedItem = {
        ...resourceData[existingItemIndex],
        ...request.data,
        updatedAt: Date.now()
      };
      resourceData[existingItemIndex] = updatedItem;
      return updatedItem as T;
    } else {
      throw new Error('Resource not found for update');
    }
  }

  /**
   * Handle DELETE request processing
   */
  private handleDeleteRequest<T>(request: ApiRequest, resourceData: any[]): T {
    const id = this.extractIdFromEndpoint(request.endpoint);
    const itemIndex = resourceData.findIndex((item: any) => 
      item.id === id || item.studentId === id || item.staffId === id || item.supplyId === id || item.facilityId === id
    );
    
    if (itemIndex !== -1) {
      const deletedItem = resourceData.splice(itemIndex, 1)[0];
      return { success: true, deletedId: id } as T;
    } else {
      throw new Error('Resource not found for deletion');
    }
  }

  /**
   * Extract resource type from API endpoint
   */
  private extractResourceType(endpoint: string): string {
    const pathParts = endpoint.split('/').filter(part => part.length > 0);
    if (pathParts.length > 0) {
      const resource = pathParts[0];
      // Map API endpoints to resource types
      if (resource.includes('student')) return 'students';
      if (resource.includes('staff')) return 'staff';
      if (resource.includes('supply') || resource.includes('supplies')) return 'supplies';
      if (resource.includes('infrastructure') || resource.includes('facilities')) return 'infrastructure';
    }
    return 'unknown';
  }

  /**
   * Extract ID from API endpoint
   */
  private extractIdFromEndpoint(endpoint: string): string | null {
    const pathParts = endpoint.split('/').filter(part => part.length > 0);
    // Look for ID-like patterns (alphanumeric, potentially with prefixes)
    for (const part of pathParts) {
      if (/^[A-Z]{3}\d+$/.test(part) || /^[a-f0-9-]{36}$/.test(part) || /^\d+$/.test(part)) {
        return part;
      }
    }
    return null;
  }

  /**
   * Map HTTP method to operation type for permission checking
   */
  private mapMethodToOperation(method: HttpMethod): string {
    switch (method) {
      case HttpMethod.GET: return 'read';
      case HttpMethod.POST: return 'create';
      case HttpMethod.PUT: return 'update';
      case HttpMethod.PATCH: return 'update';
      case HttpMethod.DELETE: return 'delete';
      default: return 'unknown';
    }
  }

  /**
   * Extract user role from auth token (simplified for mocking)
   */
  private extractUserRoleFromToken(token: string): UserRole {
    // In a real implementation, this would decode JWT and extract role
    // For mocking, we'll use a simple pattern
    if (token.includes('DISTRICT_ADMIN')) return UserRole.DISTRICT_ADMIN;
    if (token.includes('PRINCIPAL')) return UserRole.PRINCIPAL;
    if (token.includes('TEACHER')) return UserRole.TEACHER;
    if (token.includes('SUPPLY_OFFICER')) return UserRole.SUPPLY_OFFICER;
    return UserRole.TEACHER; // Default for testing
  }

  /**
   * Generate contextual error message based on status code and resource type
   */
  private generateContextualErrorMessage(statusCode: number, resourceType: string, operation: string): string {
    const errorMessages = {
      400: `Invalid ${resourceType} data for ${operation} operation`,
      401: `Authentication required for ${resourceType} ${operation}`,
      403: `Access denied to ${resourceType} ${operation} - insufficient permissions`,
      404: `${resourceType} resource not found`,
      409: `Conflict in ${resourceType} data - manual resolution required`,
      500: `Internal server error during ${resourceType} ${operation}`,
      502: `Gateway error accessing ${resourceType} service`,
      503: `${resourceType} service temporarily unavailable`
    };
    
    return errorMessages[statusCode as keyof typeof errorMessages] || `Unknown error occurred`;
  }

  /**
   * Generate cache key for request
   */
  private generateCacheKey(request: ApiRequest): string {
    return `${request.method}_${request.endpoint}_${JSON.stringify(request.data || {})}`;
  }

  /**
   * Set offline mode for testing
   */
  public setOfflineMode(offline: boolean): void {
    this.isOffline = offline;
    MOCK_NETWORK_OFFLINE = offline;
  }

  /**
   * Enable or disable sync conflicts for testing
   */
  public setSyncConflicts(enabled: boolean): void {
    MOCK_SYNC_CONFLICTS = enabled;
  }

  /**
   * Get current request log for testing verification
   */
  public getRequestLog(): ApiRequest[] {
    return [...this.requestLog];
  }

  /**
   * Clear request log and reset counters
   */
  public clearRequestLog(): void {
    this.requestLog = [];
    this.requestCount = 0;
  }
}

// =============================================================================
// MOCK API SERVICE IMPLEMENTATIONS
// =============================================================================

/**
 * Mock Student API implementation with comprehensive educational compliance and testing scenarios
 */
export class MockStudentApi {
  private mockApiClient: MockApiClient;
  private mockStudents: Student[];

  constructor(mockApiClient: MockApiClient) {
    this.mockApiClient = mockApiClient;
    this.mockStudents = [...mockStudentsDataset];
  }

  async createStudent(studentData: Omit<Student, 'studentId' | 'createdAt' | 'updatedAt'>, userRole: UserRole): Promise<ApiResponse<Student>> {
    const newStudent = createMockStudent(studentData);
    this.mockStudents.push(newStudent);
    return createMockApiResponse(newStudent);
  }

  async getStudent(studentId: string, userRole: UserRole): Promise<ApiResponse<Student | null>> {
    const student = this.mockStudents.find(s => s.studentId === studentId);
    return createMockApiResponse(student || null);
  }

  async searchStudents(query: any, userRole: UserRole): Promise<ApiResponse<Student[]>> {
    // Simple search implementation for testing
    let results = this.mockStudents;
    
    if (query.searchText) {
      results = results.filter(student => 
        student.personalInfo.firstName.toLowerCase().includes(query.searchText.toLowerCase()) ||
        student.personalInfo.lastName.toLowerCase().includes(query.searchText.toLowerCase())
      );
    }
    
    if (query.gradeLevel) {
      results = results.filter(student => 
        student.academicInfo.gradeLevel === query.gradeLevel
      );
    }
    
    return createMockApiResponse(results.slice(0, 20)); // Limit results for testing
  }

  async bulkCreateStudents(studentsData: Partial<Student>[], userRole: UserRole): Promise<ApiResponse<{ successful: Student[]; failed: any[] }>> {
    const successful: Student[] = [];
    const failed: any[] = [];
    
    studentsData.forEach((studentData, index) => {
      try {
        const newStudent = createMockStudent(studentData);
        this.mockStudents.push(newStudent);
        successful.push(newStudent);
      } catch (error) {
        failed.push({ index, data: studentData, error: String(error) });
      }
    });
    
    return createMockApiResponse({ successful, failed });
  }

  async syncStudentData(syncRequest: any, userRole: UserRole): Promise<ApiResponse<SyncResult[]>> {
    return this.mockApiClient.sync(syncRequest);
  }
}

/**
 * Mock Staff API implementation with role-based access control and professional development tracking
 */
export class MockStaffApiService {
  private mockApiClient: MockApiClient;
  private mockStaff: Staff[];

  constructor(mockApiClient: MockApiClient) {
    this.mockApiClient = mockApiClient;
    this.mockStaff = [...mockStaffDataset];
  }

  async createStaff(staffData: Omit<Staff, 'staffId' | 'createdAt' | 'updatedAt'>, userRole: UserRole): Promise<ApiResponse<Staff>> {
    const newStaff: Staff = {
      ...staffData,
      staffId: `STF_${Date.now()}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: SyncStatus.SYNCED
    } as Staff;
    
    this.mockStaff.push(newStaff);
    return createMockApiResponse(newStaff);
  }

  async getStaffById(staffId: string, userRole: UserRole): Promise<ApiResponse<Staff | null>> {
    const staff = this.mockStaff.find(s => s.staffId === staffId);
    return createMockApiResponse(staff || null);
  }

  async assignRole(staffId: string, newRole: UserRole, userRole: UserRole): Promise<ApiResponse<Staff>> {
    const staffIndex = this.mockStaff.findIndex(s => s.staffId === staffId);
    if (staffIndex === -1) {
      return createMockApiResponse(null, {
        success: false,
        error: createMockApiError(404, 'Staff member not found')
      });
    }
    
    this.mockStaff[staffIndex].employmentInfo.primaryRole = newRole;
    this.mockStaff[staffIndex].updatedAt = Date.now();
    
    return createMockApiResponse(this.mockStaff[staffIndex]);
  }

  async getStaffDirectory(query: any, userRole: UserRole): Promise<ApiResponse<Staff[]>> {
    let results = this.mockStaff;
    
    if (query.department) {
      results = results.filter(staff => 
        staff.employmentInfo.department === query.department
      );
    }
    
    if (query.role) {
      results = results.filter(staff => 
        staff.employmentInfo.primaryRole === query.role
      );
    }
    
    return createMockApiResponse(results.slice(0, 20));
  }
}

/**
 * Mock Supply API implementation with inventory tracking and allocation management
 */
export class MockSupplyApi {
  private mockApiClient: MockApiClient;
  private mockSupplies: Supply[];

  constructor(mockApiClient: MockApiClient) {
    this.mockApiClient = mockApiClient;
    this.mockSupplies = [...mockSupplyDataset];
  }

  async createSupply(supplyData: Omit<Supply, 'supplyId' | 'createdAt' | 'updatedAt'>, userRole: UserRole): Promise<ApiResponse<Supply>> {
    const newSupply: Supply = {
      ...supplyData,
      supplyId: `SUP_${Date.now()}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: SyncStatus.SYNCED
    } as Supply;
    
    this.mockSupplies.push(newSupply);
    return createMockApiResponse(newSupply);
  }

  async getSupply(supplyId: string, userRole: UserRole): Promise<ApiResponse<Supply | null>> {
    const supply = this.mockSupplies.find(s => s.supplyId === supplyId);
    return createMockApiResponse(supply || null);
  }

  async allocateSupply(supplyId: string, allocationData: any, userRole: UserRole): Promise<ApiResponse<any>> {
    const supply = this.mockSupplies.find(s => s.supplyId === supplyId);
    if (!supply) {
      return createMockApiResponse(null, {
        success: false,
        error: createMockApiError(404, 'Supply not found')
      });
    }
    
    // Mock allocation logic
    const allocation = {
      allocationId: `ALLOC_${Date.now()}`,
      supplyId,
      allocatedTo: allocationData.allocatedTo,
      quantity: allocationData.quantity,
      allocationDate: new Date().toISOString(),
      allocatedBy: userRole
    };
    
    return createMockApiResponse(allocation);
  }

  async getInventoryReport(query: any, userRole: UserRole): Promise<ApiResponse<any>> {
    const report = {
      reportId: `RPT_${Date.now()}`,
      generatedAt: new Date().toISOString(),
      totalItems: this.mockSupplies.length,
      categories: this.mockSupplies.reduce((acc, supply) => {
        acc[supply.category] = (acc[supply.category] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      lowStockItems: this.mockSupplies.filter(supply => supply.quantity < 10),
      totalValue: this.mockSupplies.reduce((sum, supply) => sum + (supply.quantity * (supply.unitPrice || 0)), 0)
    };
    
    return createMockApiResponse(report);
  }
}

/**
 * Mock Infrastructure API implementation with facility management and condition assessment
 */
export class MockInfrastructureApiService {
  private mockApiClient: MockApiClient;
  private mockFacilities: Infrastructure[];

  constructor(mockApiClient: MockApiClient) {
    this.mockApiClient = mockApiClient;
    this.mockFacilities = [...mockInfrastructureDataset];
  }

  async getAllFacilities(filter: any = {}, userRole: UserRole): Promise<ApiResponse<Infrastructure[]>> {
    let results = this.mockFacilities;
    
    if (filter.facilityType) {
      results = results.filter(facility => 
        facility.facilityType === filter.facilityType
      );
    }
    
    if (filter.condition) {
      results = results.filter(facility => 
        facility.condition === filter.condition
      );
    }
    
    return createMockApiResponse(results);
  }

  async createFacility(facilityData: Omit<Infrastructure, 'facilityId' | 'createdAt' | 'updatedAt'>, photos: File[], userRole: UserRole): Promise<ApiResponse<Infrastructure>> {
    const newFacility: Infrastructure = {
      ...facilityData,
      facilityId: `FAC_${Date.now()}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: SyncStatus.SYNCED
    } as Infrastructure;
    
    this.mockFacilities.push(newFacility);
    return createMockApiResponse(newFacility);
  }

  async updateConditionAssessment(facilityId: string, conditionData: any, conditionPhotos: File[], userRole: UserRole): Promise<ApiResponse<any>> {
    const facility = this.mockFacilities.find(f => f.facilityId === facilityId);
    if (!facility) {
      return createMockApiResponse(null, {
        success: false,
        error: createMockApiError(404, 'Facility not found')
      });
    }
    
    const assessment = {
      assessmentId: `ASSESS_${Date.now()}`,
      facilityId,
      condition: conditionData.condition,
      assessmentDate: new Date().toISOString(),
      assessedBy: userRole,
      notes: conditionData.notes || '',
      photos: conditionPhotos.map((photo, index) => ({
        photoId: `PHOTO_${Date.now()}_${index}`,
        fileName: photo.name,
        uploadDate: new Date().toISOString()
      }))
    };
    
    facility.condition = conditionData.condition;
    facility.updatedAt = Date.now();
    
    return createMockApiResponse(assessment);
  }

  async addMaintenanceRecord(facilityId: string, maintenanceData: any, maintenancePhotos: File[], userRole: UserRole): Promise<ApiResponse<any>> {
    const facility = this.mockFacilities.find(f => f.facilityId === facilityId);
    if (!facility) {
      return createMockApiResponse(null, {
        success: false,
        error: createMockApiError(404, 'Facility not found')
      });
    }
    
    const maintenanceRecord = {
      recordId: `MAINT_${Date.now()}`,
      facilityId,
      workType: maintenanceData.workType,
      description: maintenanceData.description,
      completedDate: new Date().toISOString(),
      performedBy: maintenanceData.performedBy || userRole,
      cost: maintenanceData.cost || 0,
      photos: maintenancePhotos.map((photo, index) => ({
        photoId: `PHOTO_${Date.now()}_${index}`,
        fileName: photo.name,
        uploadDate: new Date().toISOString()
      }))
    };
    
    return createMockApiResponse(maintenanceRecord);
  }
}

// =============================================================================
// PRE-CONFIGURED MOCK API CLIENT INSTANCES AND TEST SCENARIOS
// =============================================================================

/**
 * Pre-configured mock API client instances for different testing scenarios and educational contexts
 */
export const mockApiClients = {
  default: new MockApiClient(),
  
  highErrorRate: new MockApiClient({
    errorRate: 0.3, // 30% error rate for stress testing
    delay: 200
  }),
  
  offline: new MockApiClient({
    offlineMode: true,
    errorRate: 0.1
  }),
  
  slowNetwork: new MockApiClient({
    delay: 2000, // 2 second delays for slow network testing
    errorRate: 0.15
  }),
  
  rbacStrict: new MockApiClient({
    rbacEnforcement: true,
    complianceValidation: true,
    errorRate: 0.05
  }),
  
  complianceOnly: new MockApiClient({
    rbacEnforcement: false,
    complianceValidation: true,
    errorRate: 0.02
  })
};

/**
 * Comprehensive collection of testing scenarios for educational workflows,
 * compliance validation, and offline-first operations
 */
export const mockTestScenarios = {
  // Student management scenarios
  studentEnrollment: {
    name: 'Student Enrollment Workflow',
    description: 'Complete student enrollment with COPPA compliance',
    mockData: {
      student: createMockStudent({ isUnder13: true }),
      expectedCompliance: ['COPPA', 'FERPA'],
      requiredPermissions: ['students.create']
    }
  },
  
  studentBulkImport: {
    name: 'Bulk Student Import',
    description: 'Import multiple students with validation and compliance',
    mockData: {
      students: Array(50).fill(null).map(() => createMockStudent()),
      expectedValidation: true,
      expectedCompliance: ['FERPA']
    }
  },
  
  studentSyncConflict: {
    name: 'Student Data Sync Conflict',
    description: 'Sync conflict resolution for student demographic data',
    mockData: {
      conflict: mockStudentConflictDemographic,
      resolutionStrategy: 'manual_review',
      educationalPriority: 'high'
    }
  },
  
  // Staff management scenarios
  staffRoleAssignment: {
    name: 'Staff Role Assignment',
    description: 'Assign educational roles with RBAC validation',
    mockData: {
      targetRole: UserRole.TEACHER,
      requiredPermissions: ['staff.assign_role'],
      expectedValidation: true
    }
  },
  
  // Offline-first scenarios
  offlineOperations: {
    name: 'Offline Operations Queue',
    description: 'Queue and process offline operations for PWA',
    mockData: {
      queuedOperations: 15,
      syncConflicts: 2,
      priorityOperations: 5
    }
  },
  
  // Compliance testing scenarios
  ferpaCompliance: {
    name: 'FERPA Compliance Validation',
    description: 'Educational record access with FERPA compliance',
    mockData: {
      recordType: 'educational',
      accessLevel: 'authorized_personnel',
      auditRequired: true
    }
  },
  
  coppaCompliance: {
    name: 'COPPA Compliance Validation',
    description: 'Child privacy protection under COPPA',
    mockData: {
      studentAge: 10,
      parentalConsent: true,
      dataMinimization: true
    }
  }
};

// =============================================================================
// SETUP AND TEARDOWN UTILITIES
// =============================================================================

/**
 * Test setup function for configuring comprehensive API mocks with educational
 * compliance and realistic behavior
 */
export function setupApiMocks(scenario: string = 'default'): {
  mockApiClient: MockApiClient;
  mockStudentApi: MockStudentApi;
  mockStaffApi: MockStaffApiService;
  mockSupplyApi: MockSupplyApi;
  mockInfrastructureApi: MockInfrastructureApiService;
} {
  const mockApiClient = mockApiClients[scenario as keyof typeof mockApiClients] || mockApiClients.default;
  
  // Reset mock state
  mockApiClient.clearRequestLog();
  
  // Create service instances
  const mockStudentApi = new MockStudentApi(mockApiClient);
  const mockStaffApi = new MockStaffApiService(mockApiClient);
  const mockSupplyApi = new MockSupplyApi(mockApiClient);
  const mockInfrastructureApi = new MockInfrastructureApiService(mockApiClient);
  
  console.log(`API mocks setup complete for scenario: ${scenario}`);
  
  return {
    mockApiClient,
    mockStudentApi,
    mockStaffApi,
    mockSupplyApi,
    mockInfrastructureApi
  };
}

/**
 * Test teardown function for cleaning up API mocks and resetting test environment state
 */
export function teardownApiMocks(): void {
  // Reset global configuration
  MOCK_NETWORK_OFFLINE = false;
  MOCK_SYNC_CONFLICTS = false;
  
  // Clear any mock timers if using vi.useFakeTimers()
  vi.clearAllTimers();
  
  // Reset all mocks
  vi.resetAllMocks();
  
  console.log('API mocks teardown complete');
}

// Export all mock implementations and utilities
export {
  MockApiClient,
  MockStudentApi,
  MockStaffApiService,
  MockSupplyApi,
  MockInfrastructureApiService
};