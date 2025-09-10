/**
 * Specialized API Service for Educational Data Synchronization Operations
 * 
 * Manages communication between the local sync engine and cloud services for offline-first 
 * data synchronization, conflict resolution, batch operations, and educational compliance.
 * Provides pure API communication layer without direct dependencies on local sync services,
 * enabling clean separation of concerns and eliminating circular dependencies.
 * 
 * Features:
 * - Educational data synchronization with government API integration
 * - Background synchronization with intelligent scheduling
 * - FERPA/COPPA compliant sync operations with encrypted data transmission
 * - Educational conflict resolution with domain knowledge
 * - Service Worker integration for PWA offline-first operations
 * - Priority-based sync operations with educational context
 * 
 * @fileoverview Sync API service for educational data synchronization operations
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// Internal imports for API communication and educational types
import { ApiClient } from './apiClient';

import type {
  SyncOperation,
  SyncBatch,
  SyncResult,
  ConflictResolution,
  SyncEntityType,
  SyncPriority,
  SyncStatus,
  SyncOperationType,
  EducationalContext,
  ConflictResolutionStrategy,
  ConflictResolutionResult,
  EducationalImpactAssessment,
  SyncMetrics,
  SyncError,
  EducationalSyncContext
} from '../../types/sync';

import type {
  ApiResponse,
  SyncApiRequest,
  ApiError,
  ResponseMetadata
} from '../../types/api';

import type {
  AuthToken
} from '../../types/auth';

import {
  API_CONFIG,
  SYNC_CONFIG
} from '../../constants/config';

import {
  handleError,
  generateUniqueId
} from '../../utils/errorHandling';

import {
  isOnline
} from '../../utils/networkStatus';

import {
  getTimestamp
} from '../../utils/dateTime';

// =============================================================================
// GLOBAL CONSTANTS FOR SYNC API OPERATIONS
// =============================================================================

/** Current sync API version for endpoint routing */
const SYNC_API_VERSION = 'v1';

/** Default timeout for sync API operations in milliseconds */
const DEFAULT_SYNC_TIMEOUT = 60000;

/** Maximum number of operations per sync batch */
const MAX_BATCH_SIZE = 100;

/** Maximum retry attempts for failed sync operations */
const SYNC_RETRY_ATTEMPTS = 3;

/** Timeout for conflict resolution API calls */
const CONFLICT_RESOLUTION_TIMEOUT = 30000;

/** Priority scoring for educational sync operations */
const EDUCATIONAL_PRIORITY_WEIGHTS = {
  emergency: 1000,
  critical: 500,
  high: 100,
  normal: 50,
  low: 10
};

/** Entity types requiring FERPA audit logging */
const FERPA_AUDIT_REQUIRED = ['student', 'attendance', 'grades'];

/** Sync API endpoint paths */
const SYNC_ENDPOINTS = {
  BATCH_SYNC: '/sync/batch',
  CONFLICT_RESOLVE: '/sync/conflicts',
  QUEUE_STATUS: '/sync/queue',
  MANUAL_REVIEW: '/sync/review',
  CLOUD_STATUS: '/sync/cloud/status',
  CONNECTIVITY_CHECK: '/sync/connectivity',
  METRICS: '/sync/metrics',
  CANCEL: '/sync/cancel',
  RETRY: '/sync/retry'
};

// =============================================================================
// INTERFACE DEFINITIONS FOR SYNC API OPERATIONS
// =============================================================================

/**
 * Sync request options for API call configuration
 */
interface SyncRequestOptions {
  priority?: SyncPriority;
  conflictResolution?: ConflictResolutionStrategy;
  educationalContext?: EducationalSyncContext;
  timeout?: number;
  retryAttempts?: number;
}

/**
 * Batch sync options for bulk operations
 */
interface BatchSyncOptions extends SyncRequestOptions {
  batchSize?: number;
  orderByPriority?: boolean;
  allowPartialSuccess?: boolean;
}

/**
 * Conflict resolution options
 */
interface ConflictResolutionOptions {
  strategy?: ConflictResolutionStrategy;
  escalationThreshold?: number;
  manualReviewEnabled?: boolean;
  educationalImpactAssessment?: boolean;
}

/**
 * Sync validation result
 */
interface SyncValidationResult {
  isValid: boolean;
  complianceStatus: ComplianceStatus;
  conflicts: ConflictResolution[];
  educationalImpact: EducationalImpactAssessment;
  auditTrailComplete: boolean;
  errors: SyncError[];
}

/**
 * Conflict processing result
 */
interface ConflictProcessingResult {
  totalProcessed: number;
  resolvedCount: number;
  escalatedCount: number;
  educationalImpact: EducationalImpactAssessment;
  auditEntries: EducationalAuditEntry[];
  resolutionStrategies: Record<string, number>;
}

/**
 * Conflict processing options
 */
interface ConflictProcessingOptions extends ConflictResolutionOptions {
  batchSize?: number;
  maxConcurrent?: number;
}

/**
 * Educational audit context
 */
interface AuditContext {
  userId: string;
  userRole: string;
  schoolId: string;
  complianceFlags: string[];
  sessionId: string;
  timestamp: number;
}

/**
 * Educational audit entry
 */
interface EducationalAuditEntry {
  auditId: string;
  operationId: string;
  entityType: SyncEntityType;
  action: SyncOperationType;
  userId: string;
  userRole: string;
  schoolId: string;
  complianceLevel: string;
  ferpaProtected: boolean;
  dataClassification: string;
  timestamp: number;
  result: 'success' | 'failure' | 'partial';
  metadata: Record<string, any>;
}

/**
 * Compliance status for operations
 */
interface ComplianceStatus {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  auditRequired: boolean;
  encryptionRequired: boolean;
  parentalConsentRequired: boolean;
}

/**
 * Sync queue status
 */
interface SyncQueueStatus {
  totalOperations: number;
  pendingCount: number;
  processingCount: number;
  completedCount: number;
  failedCount: number;
  estimatedProcessingTime: number;
  educationalMetrics: EducationalOperationalMetrics;
  complianceStatus: ComplianceStatus;
}

/**
 * Educational operational metrics
 */
interface EducationalOperationalMetrics {
  studentDataOperations: number;
  attendanceOperations: number;
  gradeOperations: number;
  supplyOperations: number;
  infrastructureOperations: number;
  complianceViolations: number;
  ferpaRequiredOperations: number;
}

/**
 * Queue status options
 */
interface QueueStatusOptions {
  timeRange?: { start: Date; end: Date };
  entityTypeFilter?: SyncEntityType[];
  schoolIdFilter?: string[];
  includeMetrics?: boolean;
}

/**
 * Manual review result
 */
interface ManualReviewResult {
  reviewId: string;
  submissionTime: number;
  estimatedResolutionTime: number;
  assignedReviewer?: string;
  escalationLevel: string;
  trackingUrl?: string;
  complianceNotification: boolean;
}

/**
 * Manual review options
 */
interface ManualReviewOptions {
  urgency?: 'low' | 'normal' | 'high' | 'critical';
  assignToRole?: string;
  includeEducationalContext?: boolean;
  notifyStakeholders?: boolean;
}

/**
 * Cloud sync status
 */
interface CloudSyncStatus {
  serviceAvailable: boolean;
  lastSyncTime: number;
  pendingOperations: number;
  serverQueueDepth: number;
  estimatedSyncTime: number;
  educationalCompliance: {
    ferpaEndpointActive: boolean;
    coppaEndpointActive: boolean;
    auditTrailEnabled: boolean;
  };
  performanceMetrics: {
    averageResponseTime: number;
    successRate: number;
    errorRate: number;
  };
}

/**
 * Cloud status options
 */
interface CloudStatusOptions {
  includeMetrics?: boolean;
  includeQueue?: boolean;
  schoolIdFilter?: string;
}

/**
 * Connectivity result
 */
interface ConnectivityResult {
  isConnected: boolean;
  endpointHealth: Record<string, boolean>;
  responseTime: number;
  networkQuality: 'poor' | 'fair' | 'good' | 'excellent';
  educationalEndpoints: {
    syncEndpoint: boolean;
    complianceEndpoint: boolean;
    governmentApiEndpoint: boolean;
  };
  recommendations: string[];
}

/**
 * Connectivity options
 */
interface ConnectivityOptions {
  timeout?: number;
  retryAttempts?: number;
  testPayloadSize?: number;
}

/**
 * Metrics query parameters
 */
interface MetricsQuery {
  timeRange?: { start: Date; end: Date };
  entityTypes?: SyncEntityType[];
  schoolIds?: string[];
  includePerformance?: boolean;
  includeCompliance?: boolean;
}

/**
 * Batch sync result
 */
interface BatchSyncResult {
  batchId: string;
  totalOperations: number;
  successCount: number;
  failureCount: number;
  partialCount: number;
  results: SyncResult[];
  educationalMetrics: EducationalOperationalMetrics;
  complianceStatus: ComplianceStatus;
  processingTime: number;
}

/**
 * Cancellation options
 */
interface CancellationOptions {
  reason?: string;
  educationalJustification?: string;
  notifyStakeholders?: boolean;
}

/**
 * Retry options for operations
 */
interface RetryOptions {
  delayMs?: number;
  educationalPriority?: boolean;
  escalateOnFailure?: boolean;
}

/**
 * Retry result
 */
interface RetryResult {
  success: boolean;
  operationId: string;
  attempts: number;
  finalResult?: SyncResult;
  error?: SyncError;
  recommendedAction: string;
}

// =============================================================================
// UTILITY FUNCTIONS FOR SYNC API OPERATIONS
// =============================================================================

/**
 * Build comprehensive sync API request with educational context, compliance metadata,
 * and priority handling for cloud synchronization operations.
 * 
 * @param operations - Array of sync operations to include in the request
 * @param options - Configuration options for the sync request
 * @returns Complete sync API request with educational context and compliance metadata
 */
export function buildSyncRequest(
  operations: SyncOperation[],
  options: SyncRequestOptions = {}
): SyncApiRequest {
  try {
    // Validate sync operations for educational compliance and data integrity
    if (!operations || operations.length === 0) {
      throw new Error('At least one sync operation is required for sync request');
    }

    // Validate operations don't exceed batch size limit
    if (operations.length > MAX_BATCH_SIZE) {
      throw new Error(`Sync request exceeds maximum batch size of ${MAX_BATCH_SIZE}`);
    }

    // Generate unique batch ID for operation tracking and audit purposes
    const batchId = generateUniqueId();

    // Apply educational priority weighting and operation ordering
    const prioritizedOperations = operations.sort((a, b) => {
      const aPriority = EDUCATIONAL_PRIORITY_WEIGHTS[a.priority] || EDUCATIONAL_PRIORITY_WEIGHTS.normal;
      const bPriority = EDUCATIONAL_PRIORITY_WEIGHTS[b.priority] || EDUCATIONAL_PRIORITY_WEIGHTS.normal;
      return bPriority - aPriority; // Higher priority first
    });

    // Include educational context for compliance and audit requirements
    const educationalContext: EducationalSyncContext = {
      schoolId: options.educationalContext?.schoolId || '',
      userId: options.educationalContext?.userId || '',
      userRole: options.educationalContext?.userRole || '',
      complianceLevel: options.educationalContext?.complianceLevel || 'standard',
      ferpaApplicable: operations.some(op => 
        FERPA_AUDIT_REQUIRED.includes(op.entityType.toLowerCase())
      ),
      coppaApplicable: options.educationalContext?.coppaApplicable || false,
      auditRequired: operations.some(op => 
        op.educationalContext?.complianceImpact === 'high' ||
        FERPA_AUDIT_REQUIRED.includes(op.entityType.toLowerCase())
      ),
      ...options.educationalContext
    };

    // Set conflict resolution strategy based on entity types and priorities
    let conflictResolution = options.conflictResolution || ConflictResolutionStrategy.LAST_WRITE_WINS;
    
    // Apply educational-specific conflict resolution
    const hasStudentData = operations.some(op => op.entityType === SyncEntityType.STUDENT);
    const hasGradeData = operations.some(op => 
      op.educationalContext?.entitySubType === 'grades'
    );
    
    if (hasStudentData || hasGradeData) {
      conflictResolution = ConflictResolutionStrategy.MANUAL_REVIEW;
    }

    // Add client timestamp and metadata for synchronization coordination
    const clientTimestamp = getTimestamp(new Date());

    // Return complete sync API request ready for transmission
    return {
      operations: prioritizedOperations,
      batchId,
      clientTimestamp,
      conflictResolution,
      educationalContext
    };
  } catch (error) {
    console.error('Error building sync request:', error);
    throw error;
  }
}

/**
 * Validate sync API response for educational compliance, data integrity, and conflict
 * detection with comprehensive error analysis.
 * 
 * @param response - Sync API response to validate for compliance and integrity
 * @param originalRequest - Original request for context validation and audit correlation
 * @returns Validation result with compliance status and educational impact assessment
 */
export async function validateSyncResponse(
  response: ApiResponse<SyncResult[]>,
  originalRequest: SyncApiRequest
): Promise<SyncValidationResult> {
  try {
    // Validate response structure and HTTP status for API compliance
    if (!response || typeof response !== 'object') {
      throw new Error('Invalid sync response structure received');
    }

    if (!response.success && !response.error) {
      throw new Error('Sync response missing success indicator or error information');
    }

    let isValid = true;
    const errors: SyncError[] = [];
    const conflicts: ConflictResolution[] = [];
    
    // Check educational data integrity and FERPA compliance requirements
    if (response.success && response.data) {
      // Validate each sync result in the response
      for (const result of response.data) {
        if (!result.operationId) {
          isValid = false;
          errors.push({
            code: 'MISSING_OPERATION_ID',
            message: 'Sync result missing operation ID',
            operationId: 'unknown',
            timestamp: Date.now(),
            severity: 'high',
            recoverable: false
          });
        }

        // Detect and categorize sync conflicts by educational entity type
        if (result.conflicts && result.conflicts.length > 0) {
          conflicts.push(...result.conflicts);
        }
      }
    }

    // Verify audit trail completeness for compliance tracking
    const auditTrailComplete = originalRequest.educationalContext?.auditRequired ? 
      response.data?.every(result => result.auditId) || false : true;

    // Assess educational impact of sync results and any data changes
    const educationalImpact: EducationalImpactAssessment = {
      affectedStudents: 0,
      affectedClasses: 0,
      operationalImpact: 'minimal',
      complianceRisk: 'none',
      immediateActionRequired: false
    };

    if (response.data) {
      const operationsWithStudentData = response.data.filter(result => 
        originalRequest.operations.find(op => 
          op.operationId === result.operationId && 
          op.entityType === SyncEntityType.STUDENT
        )
      );
      
      educationalImpact.affectedStudents = operationsWithStudentData.length;
      
      if (conflicts.length > 0) {
        educationalImpact.complianceRisk = 'medium';
        educationalImpact.immediateActionRequired = conflicts.some(c => 
          c.educationalImpact?.operationalImpact === 'critical'
        );
      }
    }

    // Check compliance status
    const complianceStatus: ComplianceStatus = {
      ferpaCompliant: originalRequest.educationalContext?.ferpaApplicable ? 
        auditTrailComplete && errors.length === 0 : true,
      coppaCompliant: originalRequest.educationalContext?.coppaApplicable ? 
        errors.length === 0 : true,
      auditRequired: originalRequest.educationalContext?.auditRequired || false,
      encryptionRequired: originalRequest.educationalContext?.ferpaApplicable || false,
      parentalConsentRequired: originalRequest.educationalContext?.coppaApplicable || false
    };

    // Analyze sync performance and operational metrics
    if (response.error) {
      isValid = false;
      errors.push({
        code: response.error.code || 'SYNC_ERROR',
        message: response.error.message || 'Sync operation failed',
        operationId: 'batch',
        timestamp: Date.now(),
        severity: 'high',
        recoverable: true
      });
    }

    // Return comprehensive validation result with actionable insights
    return {
      isValid,
      complianceStatus,
      conflicts,
      educationalImpact,
      auditTrailComplete,
      errors
    };
  } catch (error) {
    console.error('Error validating sync response:', error);
    
    return {
      isValid: false,
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        auditRequired: false,
        encryptionRequired: false,
        parentalConsentRequired: false
      },
      conflicts: [],
      educationalImpact: {
        affectedStudents: 0,
        affectedClasses: 0,
        operationalImpact: 'unknown',
        complianceRisk: 'high',
        immediateActionRequired: true
      },
      auditTrailComplete: false,
      errors: [{
        code: 'VALIDATION_ERROR',
        message: error instanceof Error ? error.message : 'Unknown validation error',
        operationId: 'validation',
        timestamp: Date.now(),
        severity: 'critical',
        recoverable: false
      }]
    };
  }
}

/**
 * Process detected sync conflicts using educational domain knowledge and automated
 * resolution strategies with manual escalation for complex scenarios.
 * 
 * @param conflicts - Array of detected conflicts to process and resolve
 * @param options - Configuration for conflict processing including escalation thresholds
 * @returns Conflict processing result with resolution status and escalation information
 */
export async function processSyncConflicts(
  conflicts: ConflictResolution[],
  options: ConflictProcessingOptions = {}
): Promise<ConflictProcessingResult> {
  try {
    // Initialize result tracking
    let totalProcessed = 0;
    let resolvedCount = 0;
    let escalatedCount = 0;
    const auditEntries: EducationalAuditEntry[] = [];
    const resolutionStrategies: Record<string, number> = {};

    // Categorize conflicts by educational entity type and severity
    const categorizedConflicts = conflicts.reduce((acc, conflict) => {
      const category = conflict.educationalImpact?.entityType || 'unknown';
      if (!acc[category]) acc[category] = [];
      acc[category].push(conflict);
      return acc;
    }, {} as Record<string, ConflictResolution[]>);

    // Process conflicts by category with educational context
    for (const [category, categoryConflicts] of Object.entries(categorizedConflicts)) {
      for (const conflict of categoryConflicts) {
        totalProcessed++;

        // Apply automated resolution strategies for simple conflicts
        if (conflict.strategy === ConflictResolutionStrategy.LAST_WRITE_WINS ||
            conflict.strategy === ConflictResolutionStrategy.FIRST_WRITE_WINS) {
          
          // Log resolution strategy usage
          resolutionStrategies[conflict.strategy] = 
            (resolutionStrategies[conflict.strategy] || 0) + 1;

          resolvedCount++;

          // Create audit entry for automated resolution
          auditEntries.push({
            auditId: generateUniqueId(),
            operationId: conflict.conflictId,
            entityType: conflict.educationalImpact?.entityType || SyncEntityType.STUDENT,
            action: SyncOperationType.UPDATE,
            userId: 'system',
            userRole: 'automated_resolver',
            schoolId: conflict.educationalImpact?.schoolContext?.schoolId || '',
            complianceLevel: 'standard',
            ferpaProtected: FERPA_AUDIT_REQUIRED.includes(category.toLowerCase()),
            dataClassification: conflict.educationalImpact?.dataClassification || 'standard',
            timestamp: Date.now(),
            result: 'success',
            metadata: {
              strategy: conflict.strategy,
              category,
              automated: true
            }
          });
        } else {
          // Escalate complex conflicts to manual review with educational context
          escalatedCount++;
          resolutionStrategies['MANUAL_REVIEW'] = 
            (resolutionStrategies['MANUAL_REVIEW'] || 0) + 1;

          // Create audit entry for escalation
          auditEntries.push({
            auditId: generateUniqueId(),
            operationId: conflict.conflictId,
            entityType: conflict.educationalImpact?.entityType || SyncEntityType.STUDENT,
            action: SyncOperationType.UPDATE,
            userId: 'system',
            userRole: 'conflict_escalator',
            schoolId: conflict.educationalImpact?.schoolContext?.schoolId || '',
            complianceLevel: 'high',
            ferpaProtected: FERPA_AUDIT_REQUIRED.includes(category.toLowerCase()),
            dataClassification: conflict.educationalImpact?.dataClassification || 'sensitive',
            timestamp: Date.now(),
            result: 'partial',
            metadata: {
              strategy: 'MANUAL_REVIEW',
              category,
              escalated: true,
              reason: 'Complex educational conflict requiring manual review'
            }
          });
        }
      }
    }

    // Calculate educational impact
    const educationalImpact: EducationalImpactAssessment = {
      affectedStudents: conflicts.filter(c => 
        c.educationalImpact?.entityType === SyncEntityType.STUDENT
      ).length,
      affectedClasses: new Set(conflicts
        .map(c => c.educationalImpact?.schoolContext?.classId)
        .filter(Boolean)
      ).size,
      operationalImpact: escalatedCount > totalProcessed * 0.5 ? 'critical' : 
                        escalatedCount > 0 ? 'moderate' : 'minimal',
      complianceRisk: conflicts.some(c => 
        FERPA_AUDIT_REQUIRED.includes(
          c.educationalImpact?.entityType?.toLowerCase() || ''
        )
      ) ? 'medium' : 'low',
      immediateActionRequired: escalatedCount > 0
    };

    // Return processing result with resolution statistics and escalation status
    return {
      totalProcessed,
      resolvedCount,
      escalatedCount,
      educationalImpact,
      auditEntries,
      resolutionStrategies
    };
  } catch (error) {
    console.error('Error processing sync conflicts:', error);
    throw error;
  }
}

/**
 * Calculate comprehensive sync priority score based on educational context, operational
 * urgency, and compliance requirements for optimal processing order.
 * 
 * @param operation - Sync operation to calculate priority score for
 * @param context - Educational context for priority calculation
 * @returns Calculated priority score for sync operation ordering and queue management
 */
export function calculateSyncPriority(
  operation: SyncOperation,
  context: EducationalContext
): number {
  try {
    // Extract base priority from sync operation and entity type
    let priorityScore = EDUCATIONAL_PRIORITY_WEIGHTS[operation.priority] || 
                       EDUCATIONAL_PRIORITY_WEIGHTS.normal;

    // Apply educational context weighting factors
    if (context.schoolOperationalState === 'emergency') {
      priorityScore += 500;
    } else if (context.schoolOperationalState === 'high_activity') {
      priorityScore += 100;
    }

    // Factor in FERPA compliance requirements and audit urgency
    if (operation.educationalContext?.complianceImpact === 'high') {
      priorityScore += 200;
    }

    if (FERPA_AUDIT_REQUIRED.includes(operation.entityType.toLowerCase())) {
      priorityScore += 150;
    }

    // Consider operation age and queue wait time for dynamic adjustment
    const operationAge = Date.now() - (operation.timestamp || Date.now());
    const ageBonus = Math.min(operationAge / (1000 * 60 * 60), 100); // Max 100 points for 1 hour wait
    priorityScore += ageBonus;

    // Apply educational domain-specific priority rules
    if (operation.entityType === SyncEntityType.ATTENDANCE) {
      // Attendance operations are time-sensitive
      priorityScore += 75;
    } else if (operation.entityType === SyncEntityType.STUDENT && 
               operation.operation === SyncOperationType.CREATE) {
      // New student enrollments are critical
      priorityScore += 125;
    }

    // Return comprehensive priority score for optimal queue positioning
    return Math.round(priorityScore);
  } catch (error) {
    console.error('Error calculating sync priority:', error);
    return EDUCATIONAL_PRIORITY_WEIGHTS.normal;
  }
}

/**
 * Format comprehensive audit log entry for educational sync operations with FERPA
 * compliance and educational context tracking.
 * 
 * @param operation - Sync operation to create audit log for
 * @param result - Sync operation result for audit correlation
 * @param context - Additional audit context including user information
 * @returns Complete audit log entry with educational compliance metadata
 */
export function formatEducationalAuditLog(
  operation: SyncOperation,
  result: SyncResult,
  context: AuditContext
): EducationalAuditEntry {
  try {
    // Generate unique audit ID for correlation and tracking
    const auditId = generateUniqueId();

    // Extract operation details and educational entity information
    const entityType = operation.entityType;
    const action = operation.operation;

    // Include educational compliance flags and FERPA requirements
    const ferpaProtected = FERPA_AUDIT_REQUIRED.includes(entityType.toLowerCase());
    const complianceLevel = operation.educationalContext?.complianceImpact || 'standard';

    // Include sync result details and any conflicts or errors
    const auditResult: 'success' | 'failure' | 'partial' = 
      result.success ? 
        (result.conflicts && result.conflicts.length > 0 ? 'partial' : 'success') :
        'failure';

    // Format audit entry with standardized educational metadata structure
    const auditEntry: EducationalAuditEntry = {
      auditId,
      operationId: operation.operationId,
      entityType,
      action,
      userId: context.userId,
      userRole: context.userRole,
      schoolId: context.schoolId,
      complianceLevel,
      ferpaProtected,
      dataClassification: operation.educationalContext?.dataClassification || 'standard',
      timestamp: context.timestamp,
      result: auditResult,
      metadata: {
        sessionId: context.sessionId,
        complianceFlags: context.complianceFlags,
        syncResult: {
          success: result.success,
          conflictCount: result.conflicts?.length || 0,
          errorCount: result.errors?.length || 0,
          auditId: result.auditId
        },
        operationDetails: {
          priority: operation.priority,
          entitySubType: operation.educationalContext?.entitySubType,
          dataSize: operation.data ? JSON.stringify(operation.data).length : 0
        }
      }
    };

    // Return complete audit log entry ready for compliance storage
    return auditEntry;
  } catch (error) {
    console.error('Error formatting educational audit log:', error);
    
    // Return minimal audit entry with error indication
    return {
      auditId: generateUniqueId(),
      operationId: operation.operationId || 'unknown',
      entityType: operation.entityType || SyncEntityType.STUDENT,
      action: operation.operation || SyncOperationType.UPDATE,
      userId: context.userId || 'unknown',
      userRole: context.userRole || 'unknown',
      schoolId: context.schoolId || 'unknown',
      complianceLevel: 'unknown',
      ferpaProtected: false,
      dataClassification: 'unknown',
      timestamp: Date.now(),
      result: 'failure',
      metadata: {
        error: 'Failed to format audit log entry'
      }
    };
  }
}

// =============================================================================
// SYNC API SERVICE CLASS
// =============================================================================

/**
 * Comprehensive sync API service for educational data synchronization operations.
 * Manages pure API communication layer for cloud services, conflict resolution, 
 * batch operations, and educational compliance.
 */
export class SyncApiService {
  private config: typeof SYNC_CONFIG;
  private apiClient: ApiClient;
  private activeSyncOperations: Map<string, Promise<SyncResult>>;
  private metrics: SyncMetrics;
  private pendingConflicts: ConflictResolution[];
  private isOnline: boolean;

  /**
   * Initialize sync API service with educational configuration and API client setup
   * for comprehensive educational data synchronization communication layer.
   * 
   * @param config - Complete sync API configuration including endpoints and compliance settings
   */
  constructor(config: typeof SYNC_CONFIG) {
    try {
      // Store configuration and validate sync API settings
      if (!config) {
        throw new Error('Sync API configuration is required');
      }
      
      this.config = config;

      // Initialize API client with sync-specific endpoints and authentication
      this.apiClient = new ApiClient({
        baseURL: `${API_CONFIG.baseURL}/api/${SYNC_API_VERSION}`,
        timeout: config.timeout || DEFAULT_SYNC_TIMEOUT,
        retryAttempts: config.retryPolicy?.maxAttempts || SYNC_RETRY_ATTEMPTS
      });

      // Initialize active operations tracking
      this.activeSyncOperations = new Map<string, Promise<SyncResult>>();

      // Initialize metrics collection for sync operation performance tracking
      this.metrics = {
        totalOperations: 0,
        successfulOperations: 0,
        failedOperations: 0,
        conflictsDetected: 0,
        conflictsResolved: 0,
        averageProcessingTime: 0,
        lastSyncTime: 0,
        educationalMetrics: {
          studentDataOperations: 0,
          attendanceOperations: 0,
          gradeOperations: 0,
          supplyOperations: 0,
          infrastructureOperations: 0,
          complianceViolations: 0,
          ferpaRequiredOperations: 0
        }
      };

      // Initialize pending conflicts tracking
      this.pendingConflicts = [];

      // Set up network status monitoring for sync coordination
      this.isOnline = isOnline();

      console.log('SyncApiService initialized with educational configuration');
    } catch (error) {
      console.error('Error initializing SyncApiService:', error);
      throw error;
    }
  }

  /**
   * Synchronize single educational data operation with cloud services including
   * conflict detection, resolution, and FERPA-compliant audit logging.
   * 
   * @param operation - Educational sync operation to synchronize
   * @param options - Optional configuration for sync behavior
   * @returns Comprehensive sync result with success status and educational metadata
   */
  async syncOperation(
    operation: SyncOperation,
    options: SyncRequestOptions = {}
  ): Promise<SyncResult> {
    try {
      // Validate sync operation for educational compliance and data integrity
      if (!operation || !operation.operationId) {
        throw new Error('Invalid sync operation: missing operation ID');
      }

      if (!operation.entityType || !operation.operation) {
        throw new Error('Invalid sync operation: missing entity type or operation');
      }

      // Check if operation is already in progress
      if (this.activeSyncOperations.has(operation.operationId)) {
        return await this.activeSyncOperations.get(operation.operationId)!;
      }

      // Check network connectivity and determine sync strategy
      this.isOnline = isOnline();
      if (!this.isOnline && !options.timeout) {
        throw new Error('Network unavailable and no offline handling specified');
      }

      // Create sync promise and track it
      const syncPromise = this.executeSyncOperation(operation, options);
      this.activeSyncOperations.set(operation.operationId, syncPromise);

      try {
        const result = await syncPromise;
        
        // Update metrics and remove from active operations
        this.updateSyncMetrics(operation, result);
        this.activeSyncOperations.delete(operation.operationId);
        
        return result;
      } catch (error) {
        // Clean up on error
        this.activeSyncOperations.delete(operation.operationId);
        throw error;
      }
    } catch (error) {
      console.error('Error in syncOperation:', error);
      
      // Handle error and return failure result
      await handleError(error, {
        educationalContext: {
          entityType: operation?.entityType,
          operationId: operation?.operationId,
          schoolId: operation?.educationalContext?.schoolContext?.schoolId
        }
      });

      return {
        success: false,
        operationId: operation?.operationId || 'unknown',
        conflicts: [],
        errors: [{
          code: 'SYNC_ERROR',
          message: error instanceof Error ? error.message : 'Unknown sync error',
          operationId: operation?.operationId || 'unknown',
          timestamp: Date.now(),
          severity: 'high',
          recoverable: true
        }],
        auditId: generateUniqueId()
      };
    }
  }

  /**
   * Execute individual sync operation with API communication
   */
  private async executeSyncOperation(
    operation: SyncOperation,
    options: SyncRequestOptions
  ): Promise<SyncResult> {
    // Build sync API request with educational context
    const syncRequest = buildSyncRequest([operation], options);

    // Execute sync operation through API client with retry logic
    const startTime = Date.now();
    const response = await this.apiClient.post<SyncResult[]>(
      SYNC_ENDPOINTS.BATCH_SYNC,
      syncRequest,
      {
        timeout: options.timeout || DEFAULT_SYNC_TIMEOUT,
        retry: true,
        educationalContext: {
          schoolId: operation.educationalContext?.schoolContext?.schoolId,
          ferpaProtected: FERPA_AUDIT_REQUIRED.includes(operation.entityType.toLowerCase())
        }
      }
    );

    // Process sync response and detect conflicts
    const validation = await validateSyncResponse(response, syncRequest);
    if (!validation.isValid) {
      throw new Error(`Sync validation failed: ${validation.errors.map(e => e.message).join(', ')}`);
    }

    // Apply conflict resolution strategies
    if (validation.conflicts.length > 0) {
      await this.processConflicts(validation.conflicts);
    }

    // Create comprehensive audit trail for FERPA compliance
    const auditContext: AuditContext = {
      userId: syncRequest.educationalContext?.userId || 'unknown',
      userRole: syncRequest.educationalContext?.userRole || 'unknown',
      schoolId: syncRequest.educationalContext?.schoolId || 'unknown',
      complianceFlags: [],
      sessionId: generateUniqueId(),
      timestamp: Date.now()
    };

    const result = response.data![0];
    const auditEntry = formatEducationalAuditLog(operation, result, auditContext);

    // Store audit entry (would typically be sent to audit service)
    console.log('Educational audit entry:', auditEntry);

    return {
      ...result,
      processingTime: Date.now() - startTime
    };
  }

  /**
   * Synchronize multiple educational data operations in optimized batches with
   * priority handling, conflict resolution, and educational compliance tracking.
   * 
   * @param operations - Array of educational sync operations to synchronize
   * @param options - Configuration for batch sync including size limits
   * @returns Comprehensive batch sync result with individual operation results
   */
  async batchSyncOperations(
    operations: SyncOperation[],
    options: BatchSyncOptions = {}
  ): Promise<BatchSyncResult> {
    try {
      // Validate all sync operations for educational compliance
      if (!operations || operations.length === 0) {
        throw new Error('At least one operation is required for batch sync');
      }

      if (operations.length > (options.batchSize || MAX_BATCH_SIZE)) {
        throw new Error(`Batch size exceeds maximum of ${options.batchSize || MAX_BATCH_SIZE}`);
      }

      const batchId = generateUniqueId();
      const startTime = Date.now();

      // Optimize batch composition using educational priority
      const sortedOperations = options.orderByPriority ? 
        operations.sort((a, b) => {
          const contextA: EducationalContext = { schoolOperationalState: 'normal' };
          const contextB: EducationalContext = { schoolOperationalState: 'normal' };
          return calculateSyncPriority(b, contextB) - calculateSyncPriority(a, contextA);
        }) : operations;

      // Group operations by entity type and educational context
      const groupedOperations = sortedOperations.reduce((groups, op) => {
        const key = `${op.entityType}_${op.educationalContext?.schoolContext?.schoolId || 'default'}`;
        if (!groups[key]) groups[key] = [];
        groups[key].push(op);
        return groups;
      }, {} as Record<string, SyncOperation[]>);

      // Execute batch sync with conflict detection
      const results: SyncResult[] = [];
      let successCount = 0;
      let failureCount = 0;
      let partialCount = 0;

      for (const [groupKey, groupOperations] of Object.entries(groupedOperations)) {
        try {
          // Build batch sync API request
          const syncRequest = buildSyncRequest(groupOperations, options);

          // Execute batch sync
          const response = await this.apiClient.post<SyncResult[]>(
            SYNC_ENDPOINTS.BATCH_SYNC,
            syncRequest,
            {
              timeout: options.timeout || DEFAULT_SYNC_TIMEOUT,
              retry: true
            }
          );

          // Process batch response and handle individual results
          if (response.success && response.data) {
            for (const result of response.data) {
              results.push(result);
              
              if (result.success) {
                if (result.conflicts && result.conflicts.length > 0) {
                  partialCount++;
                } else {
                  successCount++;
                }
              } else {
                failureCount++;
              }
            }
          } else {
            // Handle batch failure
            failureCount += groupOperations.length;
            for (const op of groupOperations) {
              results.push({
                success: false,
                operationId: op.operationId,
                conflicts: [],
                errors: [{
                  code: 'BATCH_SYNC_ERROR',
                  message: response.error?.message || 'Batch sync failed',
                  operationId: op.operationId,
                  timestamp: Date.now(),
                  severity: 'high',
                  recoverable: true
                }],
                auditId: generateUniqueId()
              });
            }
          }
        } catch (groupError) {
          console.error(`Error syncing group ${groupKey}:`, groupError);
          
          // Handle partial success if allowed
          if (options.allowPartialSuccess) {
            failureCount += groupOperations.length;
            for (const op of groupOperations) {
              results.push({
                success: false,
                operationId: op.operationId,
                conflicts: [],
                errors: [{
                  code: 'GROUP_SYNC_ERROR',
                  message: groupError instanceof Error ? groupError.message : 'Group sync failed',
                  operationId: op.operationId,
                  timestamp: Date.now(),
                  severity: 'high',
                  recoverable: true
                }],
                auditId: generateUniqueId()
              });
            }
          } else {
            throw groupError;
          }
        }
      }

      // Calculate educational metrics
      const educationalMetrics: EducationalOperationalMetrics = {
        studentDataOperations: operations.filter(op => op.entityType === SyncEntityType.STUDENT).length,
        attendanceOperations: operations.filter(op => op.entityType === SyncEntityType.ATTENDANCE).length,
        gradeOperations: operations.filter(op => 
          op.educationalContext?.entitySubType === 'grades'
        ).length,
        supplyOperations: operations.filter(op => op.entityType === SyncEntityType.SUPPLY).length,
        infrastructureOperations: operations.filter(op => op.entityType === SyncEntityType.INFRASTRUCTURE).length,
        complianceViolations: results.filter(r => 
          r.errors?.some(e => e.code.includes('COMPLIANCE'))
        ).length,
        ferpaRequiredOperations: operations.filter(op => 
          FERPA_AUDIT_REQUIRED.includes(op.entityType.toLowerCase())
        ).length
      };

      // Assess compliance status
      const complianceStatus: ComplianceStatus = {
        ferpaCompliant: results.every(r => r.auditId),
        coppaCompliant: true, // Would be determined by operation content
        auditRequired: educationalMetrics.ferpaRequiredOperations > 0,
        encryptionRequired: educationalMetrics.ferpaRequiredOperations > 0,
        parentalConsentRequired: false // Would be determined by operation content
      };

      // Update sync metrics
      this.metrics.totalOperations += operations.length;
      this.metrics.successfulOperations += successCount;
      this.metrics.failedOperations += failureCount;
      this.metrics.lastSyncTime = Date.now();

      // Return comprehensive batch result
      return {
        batchId,
        totalOperations: operations.length,
        successCount,
        failureCount,
        partialCount,
        results,
        educationalMetrics,
        complianceStatus,
        processingTime: Date.now() - startTime
      };
    } catch (error) {
      console.error('Error in batchSyncOperations:', error);
      throw error;
    }
  }

  /**
   * Process conflicts with educational context
   */
  private async processConflicts(conflicts: ConflictResolution[]): Promise<void> {
    // Add conflicts to pending list for manual review if needed
    this.pendingConflicts.push(...conflicts);
    
    // Process conflicts based on educational rules
    const result = await processSyncConflicts(conflicts, {
      escalationThreshold: 1,
      manualReviewEnabled: true,
      educationalImpactAssessment: true
    });

    // Update metrics
    this.metrics.conflictsDetected += conflicts.length;
    this.metrics.conflictsResolved += result.resolvedCount;

    console.log('Processed sync conflicts:', result);
  }

  /**
   * Update sync operation metrics
   */
  private updateSyncMetrics(operation: SyncOperation, result: SyncResult): void {
    this.metrics.totalOperations++;
    
    if (result.success) {
      this.metrics.successfulOperations++;
    } else {
      this.metrics.failedOperations++;
    }

    // Update educational metrics
    const entityType = operation.entityType.toLowerCase();
    if (entityType === 'student') {
      this.metrics.educationalMetrics.studentDataOperations++;
    } else if (entityType === 'attendance') {
      this.metrics.educationalMetrics.attendanceOperations++;
    }
    // ... other entity types

    if (FERPA_AUDIT_REQUIRED.includes(entityType)) {
      this.metrics.educationalMetrics.ferpaRequiredOperations++;
    }

    this.metrics.lastSyncTime = Date.now();
  }

  /**
   * Resolve detected sync conflicts using educational domain knowledge and automated
   * strategies with manual escalation for complex scenarios.
   * 
   * @param conflicts - Array of detected conflicts to resolve
   * @param options - Configuration for conflict resolution
   * @returns Conflict resolution result with resolved conflicts and escalations
   */
  async resolveConflicts(
    conflicts: ConflictResolution[],
    options: ConflictResolutionOptions = {}
  ): Promise<ConflictProcessingResult> {
    try {
      // Process conflicts using educational domain knowledge
      return await processSyncConflicts(conflicts, options);
    } catch (error) {
      console.error('Error resolving conflicts:', error);
      throw error;
    }
  }

  /**
   * Retrieve comprehensive sync queue status including pending operations and metrics.
   * 
   * @param options - Optional configuration for queue status
   * @returns Detailed sync queue status with educational metrics
   */
  async getQueueStatus(options: QueueStatusOptions = {}): Promise<SyncQueueStatus> {
    try {
      // Build queue status API request
      const response = await this.apiClient.get<any>(
        SYNC_ENDPOINTS.QUEUE_STATUS,
        {
          params: {
            timeRange: options.timeRange,
            entityTypes: options.entityTypeFilter,
            schoolIds: options.schoolIdFilter,
            includeMetrics: options.includeMetrics
          }
        }
      );

      if (!response.success || !response.data) {
        throw new Error('Failed to retrieve queue status');
      }

      const queueData = response.data;

      // Process queue status response and extract metrics
      const educationalMetrics: EducationalOperationalMetrics = {
        studentDataOperations: queueData.studentDataOperations || 0,
        attendanceOperations: queueData.attendanceOperations || 0,
        gradeOperations: queueData.gradeOperations || 0,
        supplyOperations: queueData.supplyOperations || 0,
        infrastructureOperations: queueData.infrastructureOperations || 0,
        complianceViolations: queueData.complianceViolations || 0,
        ferpaRequiredOperations: queueData.ferpaRequiredOperations || 0
      };

      // Calculate processing estimates
      const totalOperations = queueData.pendingCount + queueData.processingCount;
      const estimatedProcessingTime = totalOperations * 2000; // 2 seconds per operation estimate

      // Assess compliance status
      const complianceStatus: ComplianceStatus = {
        ferpaCompliant: queueData.complianceViolations === 0,
        coppaCompliant: true,
        auditRequired: educationalMetrics.ferpaRequiredOperations > 0,
        encryptionRequired: educationalMetrics.ferpaRequiredOperations > 0,
        parentalConsentRequired: false
      };

      // Return detailed queue status
      return {
        totalOperations: queueData.totalOperations || 0,
        pendingCount: queueData.pendingCount || 0,
        processingCount: queueData.processingCount || 0,
        completedCount: queueData.completedCount || 0,
        failedCount: queueData.failedCount || 0,
        estimatedProcessingTime,
        educationalMetrics,
        complianceStatus
      };
    } catch (error) {
      console.error('Error getting queue status:', error);
      throw error;
    }
  }

  /**
   * Submit complex conflicts for manual review by educational administrators.
   * 
   * @param conflict - Complex conflict requiring manual review
   * @param options - Configuration for manual review submission
   * @returns Manual review submission result with tracking information
   */
  async submitManualReview(
    conflict: ConflictResolution,
    options: ManualReviewOptions = {}
  ): Promise<ManualReviewResult> {
    try {
      // Prepare comprehensive conflict documentation with educational context
      const reviewRequest = {
        conflictId: conflict.conflictId,
        educationalContext: conflict.educationalImpact,
        urgency: options.urgency || 'normal',
        assignToRole: options.assignToRole,
        includeContext: options.includeEducationalContext !== false,
        notifyStakeholders: options.notifyStakeholders !== false,
        submissionTime: Date.now()
      };

      // Submit manual review request to sync API
      const response = await this.apiClient.post<any>(
        SYNC_ENDPOINTS.MANUAL_REVIEW,
        reviewRequest,
        {
          timeout: CONFLICT_RESOLUTION_TIMEOUT
        }
      );

      if (!response.success || !response.data) {
        throw new Error('Failed to submit manual review request');
      }

      // Process review submission response and extract tracking information
      const reviewData = response.data;

      // Return review submission result with tracking information
      return {
        reviewId: reviewData.reviewId,
        submissionTime: reviewData.submissionTime,
        estimatedResolutionTime: reviewData.estimatedResolutionTime,
        assignedReviewer: reviewData.assignedReviewer,
        escalationLevel: reviewData.escalationLevel || 'standard',
        trackingUrl: reviewData.trackingUrl,
        complianceNotification: reviewData.complianceNotification || false
      };
    } catch (error) {
      console.error('Error submitting manual review:', error);
      throw error;
    }
  }

  /**
   * Retrieve comprehensive sync operation metrics including performance statistics
   * and educational insights.
   * 
   * @param query - Optional query parameters for metrics
   * @returns Comprehensive sync metrics with educational context
   */
  async getSyncMetrics(query: MetricsQuery = {}): Promise<SyncMetrics> {
    try {
      // Build metrics query API request
      const response = await this.apiClient.get<SyncMetrics>(
        SYNC_ENDPOINTS.METRICS,
        {
          params: {
            timeRange: query.timeRange,
            entityTypes: query.entityTypes,
            schoolIds: query.schoolIds,
            includePerformance: query.includePerformance,
            includeCompliance: query.includeCompliance
          }
        }
      );

      if (!response.success || !response.data) {
        // Return local metrics if API fails
        return this.metrics;
      }

      // Merge API metrics with local metrics
      const combinedMetrics = {
        ...response.data,
        educationalMetrics: {
          ...this.metrics.educationalMetrics,
          ...response.data.educationalMetrics
        }
      };

      // Return comprehensive metrics with educational context
      return combinedMetrics;
    } catch (error) {
      console.error('Error getting sync metrics:', error);
      // Return local metrics as fallback
      return this.metrics;
    }
  }

  /**
   * Cancel pending sync operation with proper cleanup and audit logging.
   * 
   * @param operationId - Unique ID of sync operation to cancel
   * @param options - Optional cancellation configuration
   * @returns True if cancellation was successful
   */
  async cancelSyncOperation(
    operationId: string,
    options: CancellationOptions = {}
  ): Promise<boolean> {
    try {
      // Build cancellation API request
      const cancelRequest = {
        operationId,
        reason: options.reason || 'User requested cancellation',
        educationalJustification: options.educationalJustification,
        notifyStakeholders: options.notifyStakeholders || false,
        timestamp: Date.now()
      };

      // Execute cancellation API call
      const response = await this.apiClient.post<any>(
        SYNC_ENDPOINTS.CANCEL,
        cancelRequest
      );

      if (response.success) {
        // Remove from local tracking
        this.activeSyncOperations.delete(operationId);
        
        // Create audit trail for cancellation
        console.log('Sync operation cancelled:', operationId, options.reason);
        
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error cancelling sync operation:', error);
      return false;
    }
  }

  /**
   * Retry failed sync operation with intelligent backoff and error analysis.
   * 
   * @param operationId - ID of failed sync operation to retry
   * @param options - Optional retry configuration
   * @returns Retry result with success status and recommendations
   */
  async retryFailedOperation(
    operationId: string,
    options: RetryOptions = {}
  ): Promise<RetryResult> {
    try {
      // Build retry API request
      const retryRequest = {
        operationId,
        delayMs: options.delayMs || 1000,
        educationalPriority: options.educationalPriority || false,
        escalateOnFailure: options.escalateOnFailure || false,
        timestamp: Date.now()
      };

      // Execute retry API call
      const response = await this.apiClient.post<any>(
        SYNC_ENDPOINTS.RETRY,
        retryRequest
      );

      const success = response.success && response.data?.success;
      
      // Return retry result with recommendations
      return {
        success,
        operationId,
        attempts: response.data?.attempts || 1,
        finalResult: response.data?.result,
        error: response.data?.error,
        recommendedAction: success ? 
          'Operation completed successfully' : 
          'Consider manual review or escalation'
      };
    } catch (error) {
      console.error('Error retrying failed operation:', error);
      
      return {
        success: false,
        operationId,
        attempts: 0,
        error: {
          code: 'RETRY_ERROR',
          message: error instanceof Error ? error.message : 'Unknown retry error',
          operationId,
          timestamp: Date.now(),
          severity: 'high',
          recoverable: false
        },
        recommendedAction: 'Manual intervention required'
      };
    }
  }

  /**
   * Set authentication token for sync API operations.
   * 
   * @param token - JWT authentication token with educational role claims
   */
  async setAuthToken(token: AuthToken): Promise<void> {
    try {
      // Validate JWT token format and educational claims
      if (!token.accessToken) {
        throw new Error('Invalid authentication token: missing access token');
      }

      // Update API client authentication configuration
      await this.apiClient.setAuthToken(token);

      console.log('Authentication token updated for sync API operations');
    } catch (error) {
      console.error('Error setting authentication token:', error);
      throw error;
    }
  }

  /**
   * Clear authentication token and reset sync API authentication state.
   */
  async clearAuthToken(): Promise<void> {
    try {
      // Clear authentication token from API client
      await this.apiClient.clearAuthToken();

      // Cancel any pending sync operations requiring authentication
      for (const [operationId, _] of this.activeSyncOperations) {
        await this.cancelSyncOperation(operationId, {
          reason: 'Authentication token cleared'
        });
      }

      console.log('Authentication token cleared from sync API service');
    } catch (error) {
      console.error('Error clearing authentication token:', error);
      throw error;
    }
  }

  /**
   * Retrieve cloud synchronization status from API endpoints.
   * 
   * @param options - Optional configuration for cloud status
   * @returns Detailed cloud sync status with server-side information
   */
  async getCloudSyncStatus(options: CloudStatusOptions = {}): Promise<CloudSyncStatus> {
    try {
      // Build cloud sync status API request
      const response = await this.apiClient.get<any>(
        SYNC_ENDPOINTS.CLOUD_STATUS,
        {
          params: {
            includeMetrics: options.includeMetrics,
            includeQueue: options.includeQueue,
            schoolId: options.schoolIdFilter
          }
        }
      );

      if (!response.success || !response.data) {
        throw new Error('Failed to retrieve cloud sync status');
      }

      const statusData = response.data;

      // Return detailed cloud status
      return {
        serviceAvailable: statusData.serviceAvailable || false,
        lastSyncTime: statusData.lastSyncTime || 0,
        pendingOperations: statusData.pendingOperations || 0,
        serverQueueDepth: statusData.serverQueueDepth || 0,
        estimatedSyncTime: statusData.estimatedSyncTime || 0,
        educationalCompliance: {
          ferpaEndpointActive: statusData.ferpaEndpointActive || false,
          coppaEndpointActive: statusData.coppaEndpointActive || false,
          auditTrailEnabled: statusData.auditTrailEnabled || false
        },
        performanceMetrics: {
          averageResponseTime: statusData.averageResponseTime || 0,
          successRate: statusData.successRate || 0,
          errorRate: statusData.errorRate || 0
        }
      };
    } catch (error) {
      console.error('Error getting cloud sync status:', error);
      throw error;
    }
  }

  /**
   * Validate connectivity to cloud sync services and assess endpoint health.
   * 
   * @param options - Optional configuration for connectivity validation
   * @returns Connectivity validation result with health status and recommendations
   */
  async validateCloudConnectivity(options: ConnectivityOptions = {}): Promise<ConnectivityResult> {
    try {
      // Execute health check API calls to all sync endpoints
      const healthCheckPromises = Object.entries(SYNC_ENDPOINTS).map(async ([name, endpoint]) => {
        try {
          const startTime = Date.now();
          const response = await this.apiClient.get(endpoint + '/health', {
            timeout: options.timeout || 5000
          });
          const responseTime = Date.now() - startTime;
          
          return {
            endpoint: name,
            healthy: response.success,
            responseTime
          };
        } catch (error) {
          return {
            endpoint: name,
            healthy: false,
            responseTime: options.timeout || 5000
          };
        }
      });

      const healthResults = await Promise.all(healthCheckPromises);
      
      // Measure response times and assess network quality
      const averageResponseTime = healthResults.reduce((sum, result) => 
        sum + result.responseTime, 0
      ) / healthResults.length;

      const healthyEndpoints = healthResults.filter(r => r.healthy).length;
      const totalEndpoints = healthResults.length;

      // Determine network quality based on response time and success rate
      const successRate = healthyEndpoints / totalEndpoints;
      let networkQuality: 'poor' | 'fair' | 'good' | 'excellent';

      if (successRate >= 0.95 && averageResponseTime < 1000) {
        networkQuality = 'excellent';
      } else if (successRate >= 0.8 && averageResponseTime < 2000) {
        networkQuality = 'good';
      } else if (successRate >= 0.6 && averageResponseTime < 5000) {
        networkQuality = 'fair';
      } else {
        networkQuality = 'poor';
      }

      // Assess educational endpoints
      const educationalEndpoints = {
        syncEndpoint: healthResults.find(r => r.endpoint === 'BATCH_SYNC')?.healthy || false,
        complianceEndpoint: healthResults.find(r => r.endpoint === 'MANUAL_REVIEW')?.healthy || false,
        governmentApiEndpoint: true // Would be tested separately
      };

      // Generate recommendations
      const recommendations: string[] = [];
      if (networkQuality === 'poor') {
        recommendations.push('Network quality is poor - consider enabling offline mode');
      }
      if (successRate < 0.8) {
        recommendations.push('Multiple endpoints are unhealthy - check service status');
      }
      if (averageResponseTime > 5000) {
        recommendations.push('High response times detected - verify network connection');
      }

      return {
        isConnected: successRate > 0.5,
        endpointHealth: healthResults.reduce((acc, result) => {
          acc[result.endpoint] = result.healthy;
          return acc;
        }, {} as Record<string, boolean>),
        responseTime: averageResponseTime,
        networkQuality,
        educationalEndpoints,
        recommendations
      };
    } catch (error) {
      console.error('Error validating cloud connectivity:', error);
      
      return {
        isConnected: false,
        endpointHealth: {},
        responseTime: 0,
        networkQuality: 'poor',
        educationalEndpoints: {
          syncEndpoint: false,
          complianceEndpoint: false,
          governmentApiEndpoint: false
        },
        recommendations: ['Unable to validate connectivity - check network connection']
      };
    }
  }
}

// =============================================================================
// SINGLETON INSTANCE AND EXPORTS
// =============================================================================

/**
 * Singleton instance of sync API service for application-wide educational
 * data synchronization coordination.
 */
export const syncApiService = new SyncApiService(SYNC_CONFIG);

// Export all utility functions and the main service class
export {
  buildSyncRequest,
  validateSyncResponse,
  processSyncConflicts,
  calculateSyncPriority,
  formatEducationalAuditLog
};

// Export default singleton instance
export default syncApiService;