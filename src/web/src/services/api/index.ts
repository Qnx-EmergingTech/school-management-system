/**
 * Centralized API Service Exports for School Management System PWA
 * 
 * Comprehensive barrel file providing unified exports for all API service classes, utility functions, 
 * and singleton instances for student management, staff administration, supply chain operations, 
 * infrastructure management, synchronization services, and core API client functionality. 
 * 
 * Enables clean imports throughout the application while maintaining offline-first capabilities, 
 * educational compliance (FERPA/COPPA), and progressive web application architecture.
 * 
 * Features:
 * - Centralized API service architecture with unified export patterns
 * - Progressive Web Application API structure with TypeScript safety
 * - Educational module organization for comprehensive school operations
 * - Offline-first API integration with synchronization support
 * - Comprehensive error handling and educational compliance logging
 * - Role-based access control integration across all service layers
 * 
 * @fileoverview Centralized API service exports with educational compliance
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** API Service version for compatibility tracking and endpoint routing */
export const API_SERVICE_VERSION = '1.0.0';

/** Default timeout for API operations in milliseconds with educational context optimization */
export const DEFAULT_API_TIMEOUT = 30000;

/** Educational context identifier for API operations and compliance tracking */
export const EDUCATIONAL_API_CONTEXT = 'school-management';

// =============================================================================
// CORE API CLIENT EXPORTS
// =============================================================================

/**
 * Core API client class for HTTP communication with offline-first capabilities, 
 * JWT authentication, educational compliance (FERPA/COPPA), caching strategies, 
 * background synchronization, and comprehensive error handling for PWA operations.
 */
export { 
  ApiClient 
} from './apiClient';

/**
 * URL building utility for API endpoints with educational context, parameter validation, 
 * route construction, and compliance metadata for consistent endpoint management.
 */
export { 
  buildApiUrl 
} from './apiClient';

/**
 * HTTP header preparation function with JWT authentication, educational compliance metadata, 
 * FERPA audit headers, request correlation IDs, and browser compatibility headers.
 */
export { 
  prepareRequestHeaders 
} from './apiClient';

/**
 * API response validation function with educational compliance checking, data integrity 
 * verification, FERPA audit validation, error classification, and response metadata processing.
 */
export { 
  validateApiResponse 
} from './apiClient';

// =============================================================================
// STUDENT MANAGEMENT API EXPORTS
// =============================================================================

/**
 * Student management API service class providing comprehensive CRUD operations, search capabilities, 
 * FERPA-compliant data handling, offline-first storage integration, attendance tracking, grade 
 * management, and parent/guardian communication with educational compliance validation.
 */
export { 
  StudentApi 
} from './studentApi';

/**
 * Student API endpoint URL building utility with parameter validation, FERPA compliance routing, 
 * search query construction, and educational context integration for consistent student data access.
 */
export { 
  buildStudentEndpoint 
} from './studentApi';

/**
 * Student API access validation with FERPA compliance checking, role-based permissions, 
 * educational hierarchy verification, data classification validation, and audit trail creation.
 */
export { 
  validateStudentApiAccess 
} from './studentApi';

// =============================================================================
// STAFF MANAGEMENT API EXPORTS
// =============================================================================

/**
 * Staff management API service class providing comprehensive personnel operations including CRUD 
 * operations, role assignments, professional development tracking, performance management, 
 * educational compliance, and administrative workflow integration.
 */
export { 
  StaffApiService 
} from './staffApi';

// =============================================================================
// SUPPLY CHAIN MANAGEMENT API EXPORTS
// =============================================================================

/**
 * Supply chain API service class for comprehensive educational resource management including 
 * inventory tracking, procurement workflows, allocation management, cost tracking, vendor 
 * management, and educational compliance for school supply operations.
 */
export { 
  SupplyApi 
} from './supplyApi';

/**
 * Supply API endpoint URL building utility with parameter validation, inventory categorization, 
 * search query construction, and educational context integration for consistent supply data access.
 */
export { 
  buildSupplyEndpoint 
} from './supplyApi';

/**
 * Supply API access validation with role-based permissions, procurement workflow validation, 
 * budget constraint checking, educational compliance verification, and audit trail creation.
 */
export { 
  validateSupplyApiAccess 
} from './supplyApi';

// =============================================================================
// INFRASTRUCTURE MANAGEMENT API EXPORTS
// =============================================================================

/**
 * Infrastructure management API service class providing comprehensive facility operations including 
 * facility cataloging, condition assessment tracking, maintenance coordination, GPS location management, 
 * photo documentation, educational compliance, and asset lifecycle management.
 */
export { 
  InfrastructureApiService 
} from './infrastructureApi';

/**
 * Facility data validation function for educational compliance, required fields verification, 
 * GPS coordinate validation, business rule adherence, and comprehensive error reporting 
 * before infrastructure API operations.
 */
export { 
  validateFacilityData 
} from './infrastructureApi';

/**
 * Facility condition score calculation utility based on assessment criteria, maintenance history, 
 * inspection records, educational safety standards, and operational impact analysis for 
 * comprehensive facility condition management.
 */
export { 
  calculateConditionScore 
} from './infrastructureApi';

// =============================================================================
// SYNCHRONIZATION API EXPORTS
// =============================================================================

/**
 * Synchronization API service class for educational data synchronization operations with cloud services, 
 * conflict resolution, batch operations, FERPA/COPPA compliance, priority-based processing, 
 * and offline-first data consistency management.
 */
export { 
  SyncApiService 
} from './syncApi';

/**
 * Default singleton instance of SyncApiService for immediate application-wide educational 
 * data synchronization coordination, conflict resolution, and compliance management.
 */
export { 
  syncApiService 
} from './syncApi';

/**
 * Sync request building utility for educational data operations with compliance metadata, 
 * priority handling, conflict resolution configuration, and comprehensive audit trail 
 * preparation for cloud synchronization operations.
 */
export { 
  buildSyncRequest 
} from './syncApi';

/**
 * Sync response validation with educational compliance checking, conflict detection, 
 * data integrity verification, audit trail validation, and educational impact assessment 
 * for comprehensive synchronization result processing.
 */
export { 
  validateSyncResponse 
} from './syncApi';

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES (RE-EXPORTS)
// =============================================================================

/**
 * Re-export commonly used API types for application-wide consistency
 * These types are used across multiple API services and provide 
 * standardized interfaces for educational data operations.
 */

// Core API response and request types
export type {
  ApiResponse,
  ApiError,
  ResponseMetadata,
  RequestOptions,
  EducationalContext,
  ComplianceStatus
} from '../types/api';

// Authentication and authorization types
export type {
  AuthToken,
  UserRole,
  Permission,
  AccessLevel
} from '../types/auth';

// Synchronization operation types
export type {
  SyncOperation,
  SyncResult,
  SyncBatch,
  ConflictResolution,
  SyncEntityType,
  SyncPriority,
  SyncStatus
} from '../types/sync';

// Student management types
export type {
  Student,
  StudentFilter,
  StudentCreateRequest,
  StudentUpdateRequest,
  AttendanceRecord,
  GradeRecord
} from '../types/student';

// Staff management types
export type {
  Staff,
  StaffRole,
  StaffAssignment,
  ProfessionalDevelopment,
  StaffFilter
} from '../types/staff';

// Supply chain management types
export type {
  Supply,
  SupplyCategory,
  SupplyOrder,
  SupplyAllocation,
  SupplyFilter,
  InventoryItem
} from '../types/supply';

// Infrastructure management types
export type {
  Infrastructure,
  FacilityType,
  FacilityCondition,
  MaintenanceRecord,
  InspectionRecord,
  FacilityPhoto,
  FacilityFilter
} from '../types/infrastructure';

// =============================================================================
// UTILITY FUNCTIONS FOR API OPERATIONS
// =============================================================================

/**
 * Validate educational context for API operations including FERPA compliance,
 * role-based access control, school hierarchy verification, and audit requirements.
 * 
 * @param context - Educational context to validate
 * @returns Validation result with compliance status and recommendations
 */
export function validateEducationalContext(context: EducationalContext): {
  isValid: boolean;
  complianceStatus: ComplianceStatus;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate required educational context fields
  if (!context.schoolId || context.schoolId.trim().length === 0) {
    errors.push('School ID is required for educational API operations');
  }

  if (!context.userId || context.userId.trim().length === 0) {
    errors.push('User ID is required for audit trail and compliance');
  }

  if (!context.userRole || context.userRole.trim().length === 0) {
    errors.push('User role is required for access control validation');
  }

  // Validate FERPA compliance requirements
  let ferpaCompliant = true;
  if (context.ferpaApplicable) {
    if (!context.complianceLevel || context.complianceLevel === 'none') {
      ferpaCompliant = false;
      errors.push('FERPA compliance level must be specified for student data operations');
    }
    
    if (!context.auditRequired) {
      warnings.push('Audit trail is recommended for FERPA-applicable operations');
    }
  }

  // Check educational operational context
  if (context.schoolOperationalState && 
      !['normal', 'high_activity', 'emergency', 'maintenance'].includes(context.schoolOperationalState)) {
    warnings.push('Invalid school operational state - defaulting to normal');
  }

  // Return comprehensive validation result
  return {
    isValid: errors.length === 0,
    complianceStatus: {
      ferpaCompliant,
      coppaCompliant: context.coppaApplicable !== true || context.parentalConsentVerified === true,
      auditRequired: context.auditRequired || context.ferpaApplicable,
      encryptionRequired: context.ferpaApplicable || context.sensitiveDataPresent,
      parentalConsentRequired: context.coppaApplicable || false
    },
    errors,
    warnings
  };
}

/**
 * Format API error for educational compliance and user-friendly display with 
 * FERPA-safe error messages, operation context, and recommended actions.
 * 
 * @param error - API error to format
 * @param context - Educational context for error formatting
 * @returns Formatted error with educational compliance and user guidance
 */
export function formatEducationalApiError(
  error: ApiError,
  context?: EducationalContext
): {
  message: string;
  displayMessage: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  actionable: boolean;
  recommendations: string[];
  complianceSafe: boolean;
} {
  // Generate user-friendly error messages that comply with FERPA
  let displayMessage = 'An error occurred during the operation. Please try again or contact support.';
  let complianceSafe = true;
  const recommendations: string[] = [];

  // Classify error severity based on educational impact
  let severity: 'low' | 'medium' | 'high' | 'critical' = 'medium';
  
  if (error.code.includes('FERPA') || error.code.includes('COMPLIANCE')) {
    severity = 'critical';
    displayMessage = 'A compliance-related error occurred. Please contact your administrator.';
    recommendations.push('Contact educational compliance officer');
    recommendations.push('Review data access permissions');
  } else if (error.code.includes('AUTH') || error.code.includes('PERMISSION')) {
    severity = 'high';
    displayMessage = 'You do not have permission to perform this operation.';
    recommendations.push('Contact your administrator for access');
    recommendations.push('Verify your role assignments');
  } else if (error.code.includes('NETWORK') || error.code.includes('TIMEOUT')) {
    severity = 'medium';
    displayMessage = 'Network connectivity issue. Please check your connection and try again.';
    recommendations.push('Check internet connection');
    recommendations.push('Try again in a few moments');
  } else if (error.code.includes('VALIDATION')) {
    severity = 'low';
    displayMessage = 'Please check your input and try again.';
    recommendations.push('Review form data for errors');
    recommendations.push('Ensure all required fields are completed');
  }

  // Ensure FERPA compliance in error messages
  if (context?.ferpaApplicable && error.message.includes('student')) {
    displayMessage = 'An error occurred while processing educational data. Please contact support.';
    complianceSafe = false; // Original message may contain sensitive data
  }

  return {
    message: error.message,
    displayMessage,
    severity,
    actionable: recommendations.length > 0,
    recommendations,
    complianceSafe
  };
}

/**
 * Create standardized request options for API operations with educational context,
 * timeout settings, retry configuration, and compliance requirements.
 * 
 * @param context - Educational context for the request
 * @param overrides - Optional configuration overrides
 * @returns Complete request options with educational defaults
 */
export function createEducationalRequestOptions(
  context: EducationalContext,
  overrides: Partial<RequestOptions> = {}
): RequestOptions {
  // Validate educational context
  const validation = validateEducationalContext(context);
  if (!validation.isValid) {
    console.warn('Educational context validation failed:', validation.errors);
  }

  // Calculate appropriate timeout based on operation type and priority
  let timeout = DEFAULT_API_TIMEOUT;
  if (context.operationType === 'emergency') {
    timeout = 10000; // Shorter timeout for emergency operations
  } else if (context.operationType === 'batch') {
    timeout = 60000; // Longer timeout for batch operations
  }

  // Determine retry attempts based on educational criticality
  let retryAttempts = 3;
  if (context.ferpaApplicable || context.coppaApplicable) {
    retryAttempts = 1; // Fewer retries for compliance-sensitive operations
  }

  // Set caching strategy based on data sensitivity
  let cacheStrategy: 'cache-first' | 'network-first' | 'no-cache' = 'network-first';
  if (context.ferpaApplicable) {
    cacheStrategy = 'no-cache'; // No caching for FERPA-protected data
  } else if (context.dataClassification === 'public') {
    cacheStrategy = 'cache-first'; // Aggressive caching for public data
  }

  // Return comprehensive request options
  return {
    timeout,
    retryAttempts,
    cacheStrategy,
    priority: context.operationPriority || 'normal',
    educationalContext: context,
    complianceRequired: validation.complianceStatus.ferpaCompliant || validation.complianceStatus.coppaCompliant,
    auditRequired: validation.complianceStatus.auditRequired,
    ...overrides
  };
}

/**
 * Generate correlation ID for API request tracking and audit trail correlation
 * with educational context and timestamp information.
 * 
 * @param context - Educational context for correlation ID generation
 * @returns Unique correlation ID with educational metadata
 */
export function generateEducationalCorrelationId(context?: EducationalContext): string {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  const schoolPrefix = context?.schoolId ? context.schoolId.substring(0, 4).toUpperCase() : 'SCHM';
  
  return `${schoolPrefix}_${timestamp}_${randomSuffix}`;
}

// =============================================================================
// DEFAULT EXPORTS AND CONVENIENCE INSTANCES
// =============================================================================

/**
 * Default export providing the most commonly used API service for quick imports.
 * Exports the core ApiClient class as the primary interface for HTTP operations.
 */
export default ApiClient;

// =============================================================================
// MODULE INITIALIZATION AND HEALTH CHECK
// =============================================================================

/**
 * Initialize API services and perform basic health checks for educational
 * compliance and service availability validation.
 */
export async function initializeApiServices(): Promise<{
  initialized: boolean;
  services: Record<string, boolean>;
  errors: string[];
}> {
  const services: Record<string, boolean> = {};
  const errors: string[] = [];

  try {
    // Check core API client availability
    try {
      const apiClient = new ApiClient();
      services.apiClient = true;
    } catch (error) {
      services.apiClient = false;
      errors.push('Failed to initialize API client');
    }

    // Check sync service availability
    try {
      services.syncService = syncApiService !== undefined;
    } catch (error) {
      services.syncService = false;
      errors.push('Failed to initialize sync service');
    }

    // Validate educational compliance configuration
    try {
      const testContext: EducationalContext = {
        schoolId: 'test',
        userId: 'test',
        userRole: 'administrator',
        operationType: 'read',
        ferpaApplicable: false,
        coppaApplicable: false
      };
      
      const validation = validateEducationalContext(testContext);
      services.complianceValidation = validation.isValid;
    } catch (error) {
      services.complianceValidation = false;
      errors.push('Failed to validate compliance configuration');
    }

    console.log(`API Services initialized - Version ${API_SERVICE_VERSION}`);
    console.log('Service availability:', services);

    return {
      initialized: errors.length === 0,
      services,
      errors
    };
  } catch (error) {
    console.error('Critical error during API service initialization:', error);
    return {
      initialized: false,
      services: {},
      errors: ['Critical initialization failure']
    };
  }
}

// Automatically initialize services when module is imported
initializeApiServices().then(result => {
  if (!result.initialized) {
    console.warn('API services initialization completed with warnings:', result.errors);
  }
}).catch(error => {
  console.error('Failed to initialize API services:', error);
});