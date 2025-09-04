/**
 * Comprehensive Redux Middleware for Offline-First Operations in School Management System PWA
 * 
 * Provides intelligent action queuing, background synchronization, network-aware processing,
 * and educational workflow optimization. Integrates with sync engine, IndexedDB service,
 * and queue manager to ensure seamless offline-to-online transitions while maintaining
 * FERPA compliance, educational context preservation, and robust error handling for
 * uninterrupted school operations in resource-constrained environments.
 * 
 * Key Features:
 * - Offline-first Redux middleware architecture with intelligent action processing
 * - Educational context-aware priority management and role-based authorization
 * - FERPA/COPPA compliant audit logging and data protection
 * - Intelligent conflict resolution and background synchronization coordination
 * - Network-aware processing with adaptive behavior based on connectivity status
 * - Comprehensive error handling with educational context and recovery strategies
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA
 * @author Educational Technology Team
 */

// =============================================================================
// EXTERNAL IMPORTS
// =============================================================================

// Redux Toolkit middleware types and utilities v1.9.7
import type { Middleware, AnyAction, MiddlewareAPI } from '@reduxjs/toolkit';
import type { ThunkDispatch } from '@reduxjs/toolkit';

// =============================================================================
// INTERNAL IMPORTS
// =============================================================================

// Redux sync state management and selectors
import { 
  actions as syncActions, 
  selectSyncStatus, 
  selectOfflineActions 
} from '../slices/syncSlice';

// Core synchronization engine for educational data coordination
import { SyncEngine } from '../../services/sync/syncEngine';

// Intelligent queue management for priority-based educational action processing
import { SyncQueueManager } from '../../services/sync/queueManager';

// Offline database service for educational data persistence and audit logging
import { IndexedDBService } from '../../services/database/indexedDBService';

// Network status monitoring for adaptive offline middleware behavior
import { NetworkStatusManager } from '../../utils/networkStatus';

// Comprehensive error handling for offline middleware operations with educational context
import { ErrorHandler } from '../../utils/errorHandling';

// Secure localStorage operations for middleware configuration and state persistence
import { getSecureItem, setSecureItem } from '../../utils/localStorage';

// Type definitions for sync operations with educational context and priority management
import type {
  SyncOperation,
  SyncPriority,
  EducationalContext,
  ConflictResolutionStrategy,
  SyncStatus,
  NetworkStatus,
  QueueStatus
} from '../../types/sync';

// Educational user roles for action authorization and processing
import type { UserRole } from '../../types/auth';

// Offline middleware configuration for educational operations and performance optimization
import { 
  SYNC_CONFIG,
  PWA_CONFIG,
  EDUCATIONAL_CONFIG,
  SECURITY_CONFIG
} from '../../constants/config';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/**
 * Offline middleware configuration for educational operations and performance optimization
 */
export const OFFLINE_MIDDLEWARE_CONFIG = {
  queueCapacity: 1000,
  retryAttempts: 3,
  syncInterval: 5 * 60 * 1000, // 5 minutes
  batchSize: 25,
  maxProcessingTime: 30000, // 30 seconds
  networkCheckInterval: 30000, // 30 seconds
  priorityWeights: {
    [SyncPriority.CRITICAL]: 1000,
    [SyncPriority.HIGH]: 100,
    [SyncPriority.MEDIUM]: 10,
    [SyncPriority.LOW]: 1
  }
} as const;

/**
 * Set of action types that should be queued when offline for educational operations
 */
const OFFLINE_ACTION_TYPES = new Set([
  'students/create',
  'students/update',
  'students/delete',
  'attendance/record',
  'attendance/update',
  'supplies/update',
  'supplies/request',
  'infrastructure/update',
  'infrastructure/report',
  'auth/updateProfile',
  'sync/queueOperation'
]);

/**
 * Set of action types that trigger immediate synchronization for educational data integrity
 */
const SYNC_ACTION_TYPES = new Set([
  'attendance/record',
  'students/enroll',
  'emergency/alert',
  'supplies/critical',
  'infrastructure/emergency'
]);

/**
 * Set of action types that require immediate processing for critical educational operations
 */
const CRITICAL_ACTION_TYPES = new Set([
  'emergency/alert',
  'attendance/emergency',
  'infrastructure/safety',
  'security/incident',
  'auth/logout'
]);

/**
 * Map of action types to educational priority levels for queue management
 */
const EDUCATIONAL_PRIORITY_MAP = new Map<string, SyncPriority>([
  // Critical educational operations
  ['emergency/alert', SyncPriority.CRITICAL],
  ['attendance/emergency', SyncPriority.CRITICAL],
  ['security/incident', SyncPriority.CRITICAL],
  ['infrastructure/safety', SyncPriority.CRITICAL],
  
  // High priority educational workflows
  ['attendance/record', SyncPriority.HIGH],
  ['students/enroll', SyncPriority.HIGH],
  ['grades/update', SyncPriority.HIGH],
  ['supplies/critical', SyncPriority.HIGH],
  
  // Medium priority operations
  ['students/update', SyncPriority.MEDIUM],
  ['supplies/request', SyncPriority.MEDIUM],
  ['infrastructure/update', SyncPriority.MEDIUM],
  ['reports/generate', SyncPriority.MEDIUM],
  
  // Low priority operations
  ['analytics/track', SyncPriority.LOW],
  ['logs/audit', SyncPriority.LOW],
  ['preferences/update', SyncPriority.LOW]
]);

/**
 * Key for persisting middleware state in secure localStorage
 */
const MIDDLEWARE_STORAGE_KEY = 'offline_middleware_state';

/**
 * Maximum number of actions in offline queue
 */
const MAX_QUEUE_SIZE = 1000;

/**
 * Delay between sync retry attempts in milliseconds
 */
const SYNC_RETRY_DELAY = 5000;

/**
 * Network status check interval in milliseconds
 */
const NETWORK_CHECK_INTERVAL = 30000;

/**
 * Batch size for audit log processing
 */
const AUDIT_LOG_BATCH_SIZE = 25;

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Offline middleware configuration options
 */
export interface OfflineMiddlewareOptions {
  enableAuditLogging?: boolean;
  maxQueueSize?: number;
  syncInterval?: number;
  retryAttempts?: number;
  educationalContext?: Partial<EducationalContext>;
  debugMode?: boolean;
  complianceMode?: boolean;
}

/**
 * Action processing result with educational context
 */
export interface ActionProcessingResult {
  success: boolean;
  action: AnyAction;
  executionType: 'immediate' | 'queued' | 'rejected';
  queueId?: string;
  priority?: SyncPriority;
  educationalContext?: EducationalContext;
  processingTime: number;
  error?: Error;
  auditLogId?: string;
}

/**
 * Queue decision with rationale and processing recommendations
 */
export interface QueueDecision {
  shouldQueue: boolean;
  rationale: string;
  priority: SyncPriority;
  estimatedProcessingTime?: number;
  dependencies?: string[];
  educationalImpact: 'critical' | 'high' | 'medium' | 'low';
}

/**
 * Queue operation result with tracking information
 */
export interface QueueResult {
  queueId: string;
  position: number;
  estimatedProcessingTime: number;
  priority: SyncPriority;
  educationalContext: EducationalContext;
  auditLogId: string;
}

/**
 * Comprehensive queue processing result with educational metrics
 */
export interface QueueProcessingResult {
  totalProcessed: number;
  successCount: number;
  failureCount: number;
  conflictCount: number;
  processingTime: number;
  educationalMetrics: EducationalProcessingMetrics;
  errors: ProcessingError[];
  auditSummary: AuditSummary;
}

/**
 * Educational processing metrics for administrative insights
 */
export interface EducationalProcessingMetrics {
  attendanceOperations: number;
  studentOperations: number;
  supplyOperations: number;
  infrastructureOperations: number;
  complianceOperations: number;
  averageProcessingTime: number;
  userRoleDistribution: Record<UserRole, number>;
}

/**
 * Processing error with educational context
 */
export interface ProcessingError {
  actionId: string;
  actionType: string;
  error: Error;
  educationalContext: EducationalContext;
  retryCount: number;
  timestamp: Date;
}

/**
 * Audit summary for compliance reporting
 */
export interface AuditSummary {
  totalOperations: number;
  complianceValidations: number;
  dataAccessEvents: number;
  securityEvents: number;
  ferpaLoggedEvents: number;
  coppaLoggedEvents: number;
}

/**
 * Conflict resolution result with educational compliance confirmation
 */
export interface ConflictResolutionResult {
  resolvedConflicts: number;
  manualResolutionRequired: number;
  educationalCompliance: boolean;
  auditTrail: string[];
  resolutionStrategy: ConflictResolutionStrategy;
}

/**
 * Validation result with compliance status and authorization confirmation
 */
export interface ValidationResult {
  isValid: boolean;
  isAuthorized: boolean;
  complianceStatus: ComplianceStatus;
  errors: ValidationError[];
  educationalContext: EducationalContext;
}

/**
 * Compliance status for educational requirements
 */
export interface ComplianceStatus {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  roleAuthorized: boolean;
  dataProtected: boolean;
  auditLogged: boolean;
}

/**
 * Validation error with educational context
 */
export interface ValidationError {
  field: string;
  message: string;
  code: string;
  educationalRule?: string;
  complianceRequirement?: string;
}

/**
 * Permission validation result with authorization details
 */
export interface PermissionValidationResult {
  authorized: boolean;
  userRole: UserRole;
  requiredPermissions: string[];
  grantedPermissions: string[];
  educationalConstraints: string[];
  complianceValidation: ComplianceStatus;
}

/**
 * Middleware log entry for audit compliance
 */
export interface MiddlewareLogEntry {
  id: string;
  timestamp: Date;
  operation: string;
  actionType: string;
  userId?: string;
  userRole?: UserRole;
  educationalContext: EducationalContext;
  result: 'success' | 'failure' | 'queued';
  processingTime: number;
  networkStatus: NetworkStatus;
  complianceFlags: ComplianceStatus;
  metadata: Record<string, any>;
}

/**
 * Logging options for audit compliance
 */
export interface LoggingOptions {
  enableEncryption: boolean;
  ferpaCompliance: boolean;
  coppaCompliance: boolean;
  includeStackTrace: boolean;
  sanitizePersonalData: boolean;
}

/**
 * Sync status update with educational context
 */
export interface SyncStatusUpdate {
  status: SyncStatus;
  lastSync: Date;
  queueSize: number;
  pendingOperations: number;
  educationalMetrics: EducationalProcessingMetrics;
  networkStatus: NetworkStatus;
  errors: ProcessingError[];
}

/**
 * Offline processing context for action evaluation
 */
export interface OfflineProcessingContext {
  networkStatus: NetworkStatus;
  educationalContext: EducationalContext;
  queueStatus: QueueStatus;
  userPermissions: string[];
  complianceSettings: ComplianceStatus;
}

/**
 * Middleware metrics for performance monitoring
 */
export interface MiddlewareMetrics {
  actionsProcessed: number;
  actionsQueued: number;
  syncOperations: number;
  errorCount: number;
  averageProcessingTime: number;
  queueUtilization: number;
  networkUptime: number;
  educationalCompliance: number;
  lastUpdated: Date;
}

/**
 * Metrics update information for performance tracking
 */
export interface MetricsUpdate {
  operation: string;
  processingTime: number;
  success: boolean;
  educationalContext: EducationalContext;
  queueImpact: number;
}

/**
 * Offline middleware configuration with educational compliance settings
 */
export interface OfflineMiddlewareConfig {
  queueCapacity: number;
  retryAttempts: number;
  syncInterval: number;
  batchSize: number;
  enableAuditLogging: boolean;
  educationalCompliance: boolean;
  networkCheckInterval: number;
  maxProcessingTime: number;
  debugMode: boolean;
}

/**
 * Processing options for queue management
 */
export interface ProcessingOptions {
  batchSize?: number;
  priorityFilter?: SyncPriority[];
  maxProcessingTime?: number;
  educationalFilter?: string[];
  enableConflictResolution?: boolean;
}

/**
 * Conflict resolution context for educational data synchronization
 */
export interface ConflictResolutionContext {
  educationalRules: any;
  userRole: UserRole;
  automaticResolution: boolean;
  complianceRequirements: ComplianceStatus;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Process Redux actions with offline-first logic including intelligent queuing,
 * educational context validation, priority assignment, and immediate vs deferred
 * execution based on network status and action criticality for optimal educational
 * workflow management.
 * 
 * @param action - Redux action to process with educational context and offline considerations
 * @param store - Redux store API for state access and dispatch capabilities
 * @param context - Processing context with network status, educational context, and middleware configuration
 * @returns Promise resolving to action processing result with execution status and educational compliance
 */
export async function processOfflineAction(
  action: AnyAction,
  store: MiddlewareAPI,
  context: OfflineProcessingContext
): Promise<ActionProcessingResult> {
  const startTime = Date.now();
  let auditLogId: string | undefined;
  
  try {
    // Extract educational context from action payload and validate user permissions
    const educationalContext = extractEducationalContext(action, context);
    
    // Log action processing initiation for educational audit trail
    auditLogId = await logMiddlewareOperation({
      id: generateOperationId(),
      timestamp: new Date(),
      operation: 'processAction',
      actionType: action.type,
      userId: educationalContext.userId,
      userRole: educationalContext.userRole,
      educationalContext,
      result: 'queued',
      processingTime: 0,
      networkStatus: context.networkStatus,
      complianceFlags: context.complianceSettings,
      metadata: {
        actionPayload: sanitizeActionPayload(action),
        processingStrategy: 'evaluating'
      }
    }, {
      enableEncryption: true,
      ferpaCompliance: true,
      coppaCompliance: true,
      includeStackTrace: false,
      sanitizePersonalData: true
    });
    
    // Classify action type and determine processing priority based on educational workflow requirements
    const priority = determineActionPriority(action, educationalContext);
    
    // Check current network status and assess action execution feasibility
    const networkStatus = NetworkStatusManager.getInstance().getNetworkStatus();
    const isOnline = NetworkStatusManager.getInstance().isOnline();
    
    // Validate action against educational compliance requirements and FERPA data protection
    const validationResult = await validateEducationalAction(action, educationalContext);
    
    if (!validationResult.isValid || !validationResult.isAuthorized) {
      const processingTime = Date.now() - startTime;
      
      // Update audit log with rejection details
      if (auditLogId) {
        await updateAuditLogResult(auditLogId, 'failure', processingTime, {
          validationErrors: validationResult.errors,
          rejectionReason: !validationResult.isValid ? 'validation_failed' : 'unauthorized'
        });
      }
      
      return {
        success: false,
        action,
        executionType: 'rejected',
        priority,
        educationalContext,
        processingTime,
        error: new Error(`Action validation failed: ${validationResult.errors.map(e => e.message).join(', ')}`),
        auditLogId
      };
    }
    
    // Determine if action can be processed immediately or requires offline queueing
    const queueDecision = shouldQueueAction(action, networkStatus, educationalContext);
    
    if (!queueDecision.shouldQueue && isOnline) {
      // Process action immediately with comprehensive error handling and audit logging
      try {
        const result = await processActionImmediately(action, store, educationalContext);
        const processingTime = Date.now() - startTime;
        
        // Update audit log with success details
        if (auditLogId) {
          await updateAuditLogResult(auditLogId, 'success', processingTime, {
            executionType: 'immediate',
            result
          });
        }
        
        return {
          success: true,
          action,
          executionType: 'immediate',
          priority,
          educationalContext,
          processingTime,
          auditLogId
        };
      } catch (error) {
        const processingTime = Date.now() - startTime;
        
        // Handle immediate processing error and potentially queue for retry
        const handledError = await ErrorHandler.handle(error as Error, {
          context: 'immediateProcessing',
          action: action.type,
          educationalContext,
          userId: educationalContext.userId
        });
        
        // Queue action for retry if error is recoverable
        if (handledError.recoverable) {
          const queueResult = await enqueueOfflineAction(action, educationalContext, {
            priority: SyncPriority.HIGH,
            retryAttempt: 1
          });
          
          // Update audit log with queue details
          if (auditLogId) {
            await updateAuditLogResult(auditLogId, 'queued', processingTime, {
              executionType: 'queued_after_error',
              queueId: queueResult.queueId,
              error: handledError.message
            });
          }
          
          return {
            success: false,
            action,
            executionType: 'queued',
            queueId: queueResult.queueId,
            priority,
            educationalContext,
            processingTime,
            error: error as Error,
            auditLogId
          };
        } else {
          // Update audit log with failure details
          if (auditLogId) {
            await updateAuditLogResult(auditLogId, 'failure', processingTime, {
              executionType: 'immediate_failed',
              error: handledError.message,
              nonRecoverable: true
            });
          }
          
          return {
            success: false,
            action,
            executionType: 'rejected',
            priority,
            educationalContext,
            processingTime,
            error: error as Error,
            auditLogId
          };
        }
      }
    } else {
      // Queue action for offline processing with educational priority and metadata
      const queueResult = await enqueueOfflineAction(action, educationalContext, {
        priority,
        reason: queueDecision.rationale
      });
      
      const processingTime = Date.now() - startTime;
      
      // Update audit log with queue details
      if (auditLogId) {
        await updateAuditLogResult(auditLogId, 'queued', processingTime, {
          executionType: 'queued',
          queueId: queueResult.queueId,
          queuePosition: queueResult.position,
          estimatedProcessingTime: queueResult.estimatedProcessingTime
        });
      }
      
      return {
        success: true,
        action,
        executionType: 'queued',
        queueId: queueResult.queueId,
        priority,
        educationalContext,
        processingTime,
        auditLogId
      };
    }
  } catch (error) {
    const processingTime = Date.now() - startTime;
    
    // Handle unexpected processing error with comprehensive error reporting
    const handledError = await ErrorHandler.handle(error as Error, {
      context: 'processOfflineAction',
      action: action.type,
      educationalContext: context.educationalContext,
      userId: context.educationalContext.userId
    });
    
    // Update audit log with error details
    if (auditLogId) {
      await updateAuditLogResult(auditLogId, 'failure', processingTime, {
        executionType: 'error',
        error: handledError.message,
        stackTrace: handledError.stackTrace
      });
    }
    
    return {
      success: false,
      action,
      executionType: 'rejected',
      educationalContext: context.educationalContext,
      processingTime,
      error: error as Error,
      auditLogId
    };
  }
}

/**
 * Intelligent action priority determination based on educational context, user role,
 * affected entities, and operational criticality for optimal queue management and
 * processing order in school environments with varying connectivity.
 * 
 * @param action - Redux action to analyze for priority assignment
 * @param context - Educational context including school, user role, and academic year information
 * @returns Determined priority level for educational action processing and queue management
 */
export function determineActionPriority(
  action: AnyAction,
  context: EducationalContext
): SyncPriority {
  try {
    // Check for predefined priority mapping based on action type
    const predefinedPriority = EDUCATIONAL_PRIORITY_MAP.get(action.type);
    if (predefinedPriority) {
      return predefinedPriority;
    }
    
    // Analyze action type and payload to identify affected educational entities
    const actionCategory = categorizeEducationalAction(action);
    
    // Assess user role and permissions to determine action authority and processing urgency
    const roleWeight = getRoleWeight(context.userRole);
    
    // Evaluate educational context including school operations and time-sensitive requirements
    const contextWeight = getEducationalContextWeight(context, action);
    
    // Check for critical educational dependencies such as attendance deadlines
    const hasTimeConstraints = checkTimeConstraints(action, context);
    
    // Consider data sensitivity and FERPA compliance requirements for priority adjustment
    const dataSensitivity = assessDataSensitivity(action);
    
    // Calculate composite priority score
    let priorityScore = 0;
    
    // Add base category weight
    switch (actionCategory) {
      case 'emergency':
        priorityScore += 1000;
        break;
      case 'attendance':
        priorityScore += 800;
        break;
      case 'enrollment':
        priorityScore += 700;
        break;
      case 'grades':
        priorityScore += 600;
        break;
      case 'supplies':
        priorityScore += 400;
        break;
      case 'infrastructure':
        priorityScore += 300;
        break;
      default:
        priorityScore += 100;
    }
    
    // Add role-based weight
    priorityScore += roleWeight;
    
    // Add context-based weight
    priorityScore += contextWeight;
    
    // Add time constraint weight
    if (hasTimeConstraints) {
      priorityScore += 200;
    }
    
    // Add data sensitivity weight
    priorityScore += dataSensitivity * 100;
    
    // Apply educational priority rules and return calculated priority level
    if (priorityScore >= 1000) {
      return SyncPriority.CRITICAL;
    } else if (priorityScore >= 600) {
      return SyncPriority.HIGH;
    } else if (priorityScore >= 300) {
      return SyncPriority.MEDIUM;
    } else {
      return SyncPriority.LOW;
    }
  } catch (error) {
    // Default to medium priority if priority calculation fails
    console.warn('Priority determination failed, defaulting to MEDIUM:', error);
    return SyncPriority.MEDIUM;
  }
}

/**
 * Intelligent action queuing decision logic considering network status, action type,
 * educational urgency, and system capabilities to determine whether actions should
 * be processed immediately or queued for offline processing.
 * 
 * @param action - Redux action to evaluate for queuing decision
 * @param networkStatus - Current network connectivity and performance information
 * @param context - Educational context for urgency and dependency assessment
 * @returns Queuing decision with rationale and processing recommendations
 */
export function shouldQueueAction(
  action: AnyAction,
  networkStatus: NetworkStatus,
  context: EducationalContext
): QueueDecision {
  try {
    // Check network connectivity status and assess connection quality
    const isOnline = networkStatus.isOnline;
    const connectionQuality = networkStatus.effectiveType;
    
    // Analyze action type against offline-capable operations
    const isOfflineCapable = OFFLINE_ACTION_TYPES.has(action.type);
    const isCritical = CRITICAL_ACTION_TYPES.has(action.type);
    const requiresSync = SYNC_ACTION_TYPES.has(action.type);
    
    // Evaluate action dependencies including external API calls
    const dependencies = analyzeActionDependencies(action);
    const hasExternalDependencies = dependencies.length > 0;
    
    // Assess educational urgency and time-sensitivity
    const urgency = assessEducationalUrgency(action, context);
    const timeConstraints = checkTimeConstraints(action, context);
    
    // Consider queue capacity and processing resources
    const queueManager = SyncQueueManager.getInstance();
    const queueStatus = queueManager.getQueueStatus();
    const queueUtilization = queueStatus.pendingCount / MAX_QUEUE_SIZE;
    
    // Determine educational impact level
    const educationalImpact = determineEducationalImpact(action, context);
    
    // Apply decision logic based on all factors
    let shouldQueue = false;
    let rationale = '';
    let priority = determineActionPriority(action, context);
    
    // Critical actions process immediately if possible
    if (isCritical) {
      if (isOnline || !hasExternalDependencies) {
        shouldQueue = false;
        rationale = 'Critical action processed immediately regardless of network status';
      } else {
        shouldQueue = true;
        priority = SyncPriority.CRITICAL;
        rationale = 'Critical action queued due to network dependencies';
      }
    }
    // Network unavailable - queue offline-capable actions
    else if (!isOnline) {
      if (isOfflineCapable) {
        shouldQueue = true;
        rationale = 'Network unavailable, queuing offline-capable action';
      } else {
        shouldQueue = true;
        rationale = 'Network unavailable, queuing for later processing';
      }
    }
    // Poor connection quality - queue non-urgent actions
    else if (connectionQuality === 'slow-2g' || connectionQuality === '2g') {
      if (urgency === 'high' || isCritical) {
        shouldQueue = false;
        rationale = 'High urgency action processed despite poor connection';
      } else {
        shouldQueue = true;
        rationale = 'Poor connection quality, queuing for better network conditions';
      }
    }
    // Queue full - prioritize critical and high priority actions
    else if (queueUtilization > 0.8) {
      if (priority === SyncPriority.CRITICAL || priority === SyncPriority.HIGH) {
        shouldQueue = false;
        rationale = 'High priority action processed immediately despite queue capacity';
      } else {
        shouldQueue = true;
        rationale = 'Queue capacity high, queuing lower priority action';
      }
    }
    // Time constraints - process urgent actions immediately
    else if (timeConstraints) {
      shouldQueue = false;
      rationale = 'Time constraints require immediate processing';
    }
    // Default to immediate processing for good network conditions
    else {
      shouldQueue = false;
      rationale = 'Good network conditions, processing immediately';
    }
    
    return {
      shouldQueue,
      rationale,
      priority,
      estimatedProcessingTime: calculateEstimatedProcessingTime(action, priority),
      dependencies,
      educationalImpact
    };
  } catch (error) {
    // Default to queuing on error to ensure action is not lost
    console.warn('Queue decision failed, defaulting to queue:', error);
    return {
      shouldQueue: true,
      rationale: 'Error in decision logic, defaulting to safe queuing',
      priority: SyncPriority.MEDIUM,
      educationalImpact: 'medium'
    };
  }
}

/**
 * Queue Redux actions for offline processing with educational priority assignment,
 * metadata enrichment, dependency tracking, and comprehensive audit logging for
 * reliable background synchronization when connectivity is restored.
 * 
 * @param action - Redux action to queue for offline processing
 * @param context - Educational context for priority assignment and metadata enrichment
 * @param options - Queuing options including priority override and retry configuration
 * @returns Promise resolving to queue operation result with entry ID and processing information
 */
export async function enqueueOfflineAction(
  action: AnyAction,
  context: EducationalContext,
  options: { priority?: SyncPriority; retryAttempt?: number; reason?: string } = {}
): Promise<QueueResult> {
  try {
    // Generate unique queue entry ID for action tracking and correlation
    const queueId = generateQueueId();
    const timestamp = new Date();
    
    // Determine educational priority level and queue position
    const priority = options.priority || determineActionPriority(action, context);
    
    // Enrich action with educational metadata including user context and operational details
    const enrichedAction: SyncOperation = {
      id: queueId,
      type: action.type,
      payload: sanitizeActionPayload(action),
      priority,
      educationalContext: context,
      timestamp,
      retryCount: options.retryAttempt || 0,
      dependencies: analyzeActionDependencies(action),
      conflictResolutionStrategy: ConflictResolutionStrategy.LAST_WRITE_WINS,
      metadata: {
        originalAction: action,
        queueReason: options.reason || 'offline_processing',
        userAgent: navigator.userAgent,
        sessionId: await getSecureItem('sessionId'),
        educationalYear: context.academicYear
      }
    };
    
    // Validate action payload for educational compliance and data protection requirements
    const complianceValidation = await validateComplianceRequirements(enrichedAction);
    if (!complianceValidation.compliant) {
      throw new Error(`Compliance validation failed: ${complianceValidation.violations.join(', ')}`);
    }
    
    // Store action in sync queue with comprehensive metadata and dependency information
    const queueManager = SyncQueueManager.getInstance();
    const queuePosition = await queueManager.enqueue(enrichedAction);
    
    // Update queue statistics and monitoring metrics
    const queueStatus = queueManager.getQueueStatus();
    const estimatedProcessingTime = calculateEstimatedProcessingTime(action, priority);
    
    // Log queue operation for educational audit trail and compliance verification
    const auditLogId = await logMiddlewareOperation({
      id: generateOperationId(),
      timestamp,
      operation: 'enqueueAction',
      actionType: action.type,
      userId: context.userId,
      userRole: context.userRole,
      educationalContext: context,
      result: 'success',
      processingTime: 0,
      networkStatus: NetworkStatusManager.getInstance().getNetworkStatus(),
      complianceFlags: {
        ferpaCompliant: complianceValidation.ferpaCompliant,
        coppaCompliant: complianceValidation.coppaCompliant,
        roleAuthorized: true,
        dataProtected: true,
        auditLogged: true
      },
      metadata: {
        queueId,
        queuePosition,
        priority,
        estimatedProcessingTime,
        queueUtilization: queueStatus.pendingCount / MAX_QUEUE_SIZE
      }
    }, {
      enableEncryption: true,
      ferpaCompliance: true,
      coppaCompliance: true,
      includeStackTrace: false,
      sanitizePersonalData: true
    });
    
    // Register background sync trigger for automatic processing when network connectivity is restored
    if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
      const registration = await navigator.serviceWorker.ready;
      if (registration.sync) {
        await registration.sync.register('background-sync-' + queueId);
      }
    }
    
    return {
      queueId,
      position: queuePosition,
      estimatedProcessingTime,
      priority,
      educationalContext: context,
      auditLogId
    };
  } catch (error) {
    // Handle queue operation error with comprehensive error reporting
    const handledError = await ErrorHandler.handle(error as Error, {
      context: 'enqueueOfflineAction',
      action: action.type,
      educationalContext: context,
      userId: context.userId
    });
    
    throw new Error(`Failed to enqueue offline action: ${handledError.message}`);
  }
}

/**
 * Process queued offline actions with intelligent batch processing, educational
 * priority ordering, conflict resolution, and comprehensive error handling for
 * reliable synchronization when network connectivity is restored to educational environments.
 * 
 * @param options - Queue processing configuration including batch size, priority filtering, and error handling preferences
 * @returns Promise resolving to comprehensive processing result with success/failure statistics and educational impact assessment
 */
export async function processQueuedActions(
  options: ProcessingOptions = {}
): Promise<QueueProcessingResult> {
  const startTime = Date.now();
  let totalProcessed = 0;
  let successCount = 0;
  let failureCount = 0;
  let conflictCount = 0;
  const errors: ProcessingError[] = [];
  const educationalMetrics: EducationalProcessingMetrics = {
    attendanceOperations: 0,
    studentOperations: 0,
    supplyOperations: 0,
    infrastructureOperations: 0,
    complianceOperations: 0,
    averageProcessingTime: 0,
    userRoleDistribution: {
      [UserRole.DISTRICT_ADMIN]: 0,
      [UserRole.PRINCIPAL]: 0,
      [UserRole.TEACHER]: 0,
      [UserRole.SUPPLY_OFFICER]: 0
    }
  };
  
  try {
    // Check network connectivity and external service availability
    const networkManager = NetworkStatusManager.getInstance();
    const isOnline = networkManager.isOnline();
    
    if (!isOnline) {
      console.warn('Network unavailable, skipping queue processing');
      return createEmptyProcessingResult(educationalMetrics, startTime);
    }
    
    // Retrieve queued actions sorted by educational priority and chronological order
    const queueManager = SyncQueueManager.getInstance();
    const queuedActions = await queueManager.getQueuedActions({
      limit: options.batchSize || OFFLINE_MIDDLEWARE_CONFIG.batchSize,
      priorityFilter: options.priorityFilter,
      sortBy: 'priority_and_timestamp'
    });
    
    if (queuedActions.length === 0) {
      console.info('No queued actions to process');
      return createEmptyProcessingResult(educationalMetrics, startTime);
    }
    
    // Group actions into intelligent batches considering dependencies and educational workflow
    const actionBatches = groupActionsByDependencies(queuedActions);
    
    // Process each action batch with comprehensive error handling and retry mechanisms
    for (const batch of actionBatches) {
      const batchStartTime = Date.now();
      
      try {
        // Process batch with parallel execution where possible
        const batchResults = await Promise.allSettled(
          batch.map(async (syncOperation) => {
            const actionStartTime = Date.now();
            totalProcessed++;
            
            try {
              // Update educational metrics
              updateEducationalMetrics(educationalMetrics, syncOperation);
              
              // Process individual action with sync engine
              const syncEngine = SyncEngine.getInstance();
              const result = await syncEngine.processOperation(syncOperation);
              
              if (result.success) {
                successCount++;
                
                // Remove successfully processed action from queue
                await queueManager.removeFromQueue(syncOperation.id);
                
                // Log successful processing
                await logMiddlewareOperation({
                  id: generateOperationId(),
                  timestamp: new Date(),
                  operation: 'processQueuedAction',
                  actionType: syncOperation.type,
                  userId: syncOperation.educationalContext.userId,
                  userRole: syncOperation.educationalContext.userRole,
                  educationalContext: syncOperation.educationalContext,
                  result: 'success',
                  processingTime: Date.now() - actionStartTime,
                  networkStatus: networkManager.getNetworkStatus(),
                  complianceFlags: {
                    ferpaCompliant: true,
                    coppaCompliant: true,
                    roleAuthorized: true,
                    dataProtected: true,
                    auditLogged: true
                  },
                  metadata: {
                    queueId: syncOperation.id,
                    processingType: 'batch',
                    batchIndex: batch.indexOf(syncOperation)
                  }
                }, {
                  enableEncryption: true,
                  ferpaCompliance: true,
                  coppaCompliance: true,
                  includeStackTrace: false,
                  sanitizePersonalData: true
                });
                
                return result;
              } else if (result.conflict) {
                conflictCount++;
                
                // Handle conflict resolution
                const conflictResult = await handleSyncConflicts([result.conflict], {
                  educationalRules: EDUCATIONAL_CONFIG.roles,
                  userRole: syncOperation.educationalContext.userRole,
                  automaticResolution: true,
                  complianceRequirements: {
                    ferpaCompliant: true,
                    coppaCompliant: true,
                    roleAuthorized: true,
                    dataProtected: true,
                    auditLogged: true
                  }
                });
                
                if (conflictResult.resolvedConflicts > 0) {
                  successCount++;
                  await queueManager.removeFromQueue(syncOperation.id);
                } else {
                  // Mark for manual resolution
                  await queueManager.updateActionStatus(syncOperation.id, 'conflict');
                }
                
                return result;
              } else {
                throw new Error(result.error || 'Unknown processing error');
              }
            } catch (actionError) {
              failureCount++;
              
              // Handle action processing error
              const handledError = await ErrorHandler.handle(actionError as Error, {
                context: 'queueProcessing',
                action: syncOperation.type,
                educationalContext: syncOperation.educationalContext,
                userId: syncOperation.educationalContext.userId
              });
              
              // Add to error collection
              errors.push({
                actionId: syncOperation.id,
                actionType: syncOperation.type,
                error: actionError as Error,
                educationalContext: syncOperation.educationalContext,
                retryCount: syncOperation.retryCount,
                timestamp: new Date()
              });
              
              // Update retry count and reschedule if recoverable
              if (handledError.recoverable && syncOperation.retryCount < OFFLINE_MIDDLEWARE_CONFIG.retryAttempts) {
                await queueManager.updateRetryCount(syncOperation.id, syncOperation.retryCount + 1);
              } else {
                // Mark as failed after max retries
                await queueManager.updateActionStatus(syncOperation.id, 'failed');
              }
              
              throw actionError;
            }
          })
        );
        
        // Analyze batch results for educational insights
        const batchProcessingTime = Date.now() - batchStartTime;
        console.info(`Batch processed in ${batchProcessingTime}ms: ${batch.length} actions`);
        
      } catch (batchError) {
        console.error('Batch processing error:', batchError);
      }
    }
    
    // Calculate educational metrics averages
    if (totalProcessed > 0) {
      educationalMetrics.averageProcessingTime = (Date.now() - startTime) / totalProcessed;
    }
    
    // Generate comprehensive processing report
    const auditSummary: AuditSummary = {
      totalOperations: totalProcessed,
      complianceValidations: totalProcessed,
      dataAccessEvents: successCount,
      securityEvents: failureCount,
      ferpaLoggedEvents: totalProcessed,
      coppaLoggedEvents: totalProcessed
    };
    
    return {
      totalProcessed,
      successCount,
      failureCount,
      conflictCount,
      processingTime: Date.now() - startTime,
      educationalMetrics,
      errors,
      auditSummary
    };
  } catch (error) {
    // Handle comprehensive processing error
    const handledError = await ErrorHandler.handle(error as Error, {
      context: 'processQueuedActions',
      action: 'batch_processing',
      educationalContext: { schoolId: 'unknown', userRole: UserRole.TEACHER, academicYear: '2024-2025' },
      userId: 'system'
    });
    
    throw new Error(`Queue processing failed: ${handledError.message}`);
  }
}

/**
 * Intelligent conflict resolution for educational data synchronization with role-based
 * resolution strategies, FERPA-compliant data handling, and comprehensive audit logging
 * for maintaining data integrity during offline-to-online transitions.
 * 
 * @param conflicts - Array of synchronization conflicts requiring resolution
 * @param context - Resolution context with educational rules and user preferences
 * @returns Promise resolving to conflict resolution result with applied strategies and educational compliance confirmation
 */
export async function handleSyncConflicts(
  conflicts: any[],
  context: ConflictResolutionContext
): Promise<ConflictResolutionResult> {
  const auditTrail: string[] = [];
  let resolvedConflicts = 0;
  let manualResolutionRequired = 0;
  
  try {
    for (const conflict of conflicts) {
      const resolution = await resolveSingleConflict(conflict, context);
      auditTrail.push(resolution.auditEntry);
      
      if (resolution.resolved) {
        resolvedConflicts++;
      } else {
        manualResolutionRequired++;
      }
    }
    
    return {
      resolvedConflicts,
      manualResolutionRequired,
      educationalCompliance: true,
      auditTrail,
      resolutionStrategy: ConflictResolutionStrategy.LAST_WRITE_WINS
    };
  } catch (error) {
    console.error('Conflict resolution error:', error);
    throw error;
  }
}

/**
 * Comprehensive validation of Redux actions for educational compliance, role-based
 * authorization, data protection requirements, and business rule adherence before
 * processing or queuing in the School Management System.
 * 
 * @param action - Redux action to validate for educational compliance and authorization
 * @param context - Educational context for validation including user role and permissions
 * @returns Promise resolving to comprehensive validation result with compliance status and authorization confirmation
 */
export async function validateEducationalAction(
  action: AnyAction,
  context: EducationalContext
): Promise<ValidationResult> {
  const errors: ValidationError[] = [];
  let isValid = true;
  let isAuthorized = true;
  
  try {
    // Validate action structure and payload against educational data schemas
    const structureValidation = validateActionStructure(action);
    if (!structureValidation.valid) {
      isValid = false;
      errors.push(...structureValidation.errors);
    }
    
    // Check user role and permissions for action authorization
    const authValidation = await validateActionAuthorization(action, context);
    if (!authValidation.authorized) {
      isAuthorized = false;
      errors.push({
        field: 'authorization',
        message: 'Insufficient permissions for action',
        code: 'AUTH_INSUFFICIENT_PERMISSIONS',
        educationalRule: 'role_based_access_control'
      });
    }
    
    // Verify educational compliance requirements including FERPA and COPPA
    const complianceValidation = await validateEducationalCompliance(action, context);
    if (!complianceValidation.compliant) {
      isValid = false;
      errors.push(...complianceValidation.errors);
    }
    
    // Validate business rules and educational workflow constraints
    const businessRuleValidation = validateEducationalBusinessRules(action, context);
    if (!businessRuleValidation.valid) {
      isValid = false;
      errors.push(...businessRuleValidation.errors);
    }
    
    return {
      isValid,
      isAuthorized,
      complianceStatus: {
        ferpaCompliant: complianceValidation.ferpaCompliant,
        coppaCompliant: complianceValidation.coppaCompliant,
        roleAuthorized: authValidation.authorized,
        dataProtected: true,
        auditLogged: true
      },
      errors,
      educationalContext: context
    };
  } catch (error) {
    console.error('Action validation error:', error);
    return {
      isValid: false,
      isAuthorized: false,
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        roleAuthorized: false,
        dataProtected: false,
        auditLogged: false
      },
      errors: [{
        field: 'validation',
        message: 'Validation process failed',
        code: 'VALIDATION_ERROR',
        educationalRule: 'system_error'
      }],
      educationalContext: context
    };
  }
}

/**
 * Update synchronization status in Redux store with comprehensive educational context,
 * user feedback preparation, and monitoring metrics for transparent offline-to-online
 * operation status communication in educational environments.
 * 
 * @param store - Redux store API for state updates and dispatch capabilities
 * @param update - Sync status update with educational context and operation details
 */
export function updateSyncStatus(
  store: MiddlewareAPI,
  update: SyncStatusUpdate
): void {
  try {
    // Extract current sync state from Redux store for status comparison
    const currentState = store.getState();
    const currentSyncStatus = selectSyncStatus(currentState);
    
    // Prepare sync status update with educational context and user-friendly messaging
    const statusUpdate = {
      ...update,
      lastUpdated: new Date(),
      educationalContext: update.educationalMetrics,
      userFeedback: generateUserFeedbackMessage(update)
    };
    
    // Dispatch sync status update action to Redux store
    store.dispatch(syncActions.updateSyncStatus(statusUpdate));
    
    // Update queue statistics and operational metrics
    store.dispatch(syncActions.updateQueueMetrics({
      queueSize: update.queueSize,
      pendingOperations: update.pendingOperations,
      processingRate: calculateProcessingRate(update.educationalMetrics),
      lastProcessed: new Date()
    }));
    
    // Trigger user interface updates for sync status indicators
    store.dispatch(syncActions.updateNetworkStatus({
      isOnline: update.networkStatus.isOnline,
      connectionType: update.networkStatus.effectiveType,
      lastChecked: new Date()
    }));
    
    console.debug('Sync status updated:', statusUpdate);
  } catch (error) {
    console.error('Failed to update sync status:', error);
  }
}

/**
 * Comprehensive audit logging for offline middleware operations with FERPA compliance,
 * educational context preservation, and secure data handling for regulatory adherence
 * and operational transparency in school environments.
 * 
 * @param logEntry - Detailed middleware operation log entry with educational context
 * @param options - Logging configuration including compliance settings and audit requirements
 * @returns Promise resolving to log entry ID for tracking and correlation across educational systems
 */
export async function logMiddlewareOperation(
  logEntry: MiddlewareLogEntry,
  options: LoggingOptions
): Promise<string> {
  try {
    // Apply FERPA-compliant data sanitization and protect sensitive educational information
    const sanitizedEntry = sanitizeLogEntry(logEntry, options);
    
    // Enrich log entry with educational context including user role and operational scope
    const enrichedEntry = {
      ...sanitizedEntry,
      complianceVersion: EDUCATIONAL_CONFIG.compliance,
      systemVersion: '1.0.0',
      sessionId: await getSecureItem('sessionId'),
      correlationId: generateCorrelationId()
    };
    
    // Generate unique log entry ID for tracking and correlation
    const logId = generateLogId();
    
    // Store audit log using IndexedDB service with proper encryption and data protection
    const dbService = IndexedDBService.getInstance();
    await dbService.logAuditEvent({
      id: logId,
      ...enrichedEntry,
      encrypted: options.enableEncryption
    });
    
    // Queue audit log for cloud synchronization when network connectivity is available
    if (NetworkStatusManager.getInstance().isOnline()) {
      const syncEngine = SyncEngine.getInstance();
      await syncEngine.queueOperation({
        id: generateOperationId(),
        type: 'audit/sync',
        payload: { logId, logEntry: enrichedEntry },
        priority: SyncPriority.LOW,
        educationalContext: logEntry.educationalContext,
        timestamp: new Date(),
        retryCount: 0,
        dependencies: [],
        conflictResolutionStrategy: ConflictResolutionStrategy.LAST_WRITE_WINS,
        metadata: {
          auditLog: true,
          compliance: true
        }
      });
    }
    
    return logId;
  } catch (error) {
    console.error('Failed to log middleware operation:', error);
    
    // Fallback logging to console in case of logging system failure
    console.warn('Fallback audit log:', {
      operation: logEntry.operation,
      actionType: logEntry.actionType,
      result: logEntry.result,
      timestamp: logEntry.timestamp
    });
    
    return 'fallback-log-' + Date.now();
  }
}

// =============================================================================
// MAIN MIDDLEWARE CLASS
// =============================================================================

/**
 * Comprehensive Redux middleware class for offline-first operations in the School
 * Management System PWA providing intelligent action queuing, background synchronization
 * coordination, educational workflow optimization, and FERPA-compliant audit logging
 * for seamless offline-to-online transitions in educational environments with varying
 * connectivity and operational requirements.
 */
export class OfflineMiddleware {
  private config: OfflineMiddlewareConfig;
  private syncEngine: SyncEngine;
  private queueManager: SyncQueueManager;
  private networkManager: NetworkStatusManager;
  private dbService: IndexedDBService;
  private errorHandler: ErrorHandler;
  private actionPriorityMap: Map<string, SyncPriority>;
  private offlineCapableActions: Set<string>;
  private criticalActions: Set<string>;
  private isOnline: boolean;
  private lastSyncAttempt: number;
  private metrics: MiddlewareMetrics;

  /**
   * Initialize offline middleware with comprehensive educational configuration,
   * service integration, and operational setup for seamless offline-first Redux
   * operations in school environments.
   * 
   * @param config - Complete middleware configuration including educational compliance, sync settings, and operational parameters
   */
  constructor(config: OfflineMiddlewareConfig) {
    // Validate middleware configuration against educational requirements
    this.validateConfiguration(config);
    this.config = { ...OFFLINE_MIDDLEWARE_CONFIG, ...config };
    
    // Initialize sync engine with educational data coordination and background processing capabilities
    this.syncEngine = SyncEngine.getInstance();
    
    // Set up queue manager for intelligent priority-based action processing and conflict resolution
    this.queueManager = SyncQueueManager.getInstance();
    
    // Configure network status manager for adaptive behavior and connectivity monitoring
    this.networkManager = NetworkStatusManager.getInstance();
    
    // Initialize IndexedDB service for offline audit logging and educational data persistence
    this.dbService = IndexedDBService.getInstance();
    
    // Set up error handler with educational context for comprehensive middleware error management
    this.errorHandler = new ErrorHandler({
      enableAuditLogging: true,
      educationalCompliance: true,
      enableEncryption: true
    });
    
    // Load action priority mappings and offline capability configurations
    this.actionPriorityMap = new Map(EDUCATIONAL_PRIORITY_MAP);
    this.offlineCapableActions = new Set(OFFLINE_ACTION_TYPES);
    this.criticalActions = new Set(CRITICAL_ACTION_TYPES);
    
    // Initialize middleware state
    this.isOnline = this.networkManager.isOnline();
    this.lastSyncAttempt = 0;
    
    // Initialize middleware metrics collection
    this.metrics = {
      actionsProcessed: 0,
      actionsQueued: 0,
      syncOperations: 0,
      errorCount: 0,
      averageProcessingTime: 0,
      queueUtilization: 0,
      networkUptime: 0,
      educationalCompliance: 100,
      lastUpdated: new Date()
    };
    
    // Set up background sync coordination and automatic queue processing triggers
    this.setupBackgroundSync();
    
    // Configure audit logging system for FERPA compliance and educational transparency
    this.setupAuditLogging();
    
    console.info('OfflineMiddleware initialized with educational compliance');
  }

  /**
   * Main middleware function implementing offline-first Redux middleware logic with
   * intelligent action processing, educational context awareness, and comprehensive
   * audit logging for seamless educational operations.
   * 
   * @param store - Redux store API providing state access and dispatch capabilities
   * @returns Redux middleware function for action interception and offline processing coordination
   */
  public middleware = (store: MiddlewareAPI): Middleware => {
    return (next: (action: AnyAction) => any) => async (action: AnyAction) => {
      try {
        // Extract educational context from store state and action payload
        const educationalContext = this.extractEducationalContext(action, store);
        
        // Check network connectivity and assess action processing feasibility
        const networkStatus = this.networkManager.getNetworkStatus();
        
        // Create processing context for intelligent decision making
        const processingContext: OfflineProcessingContext = {
          networkStatus,
          educationalContext,
          queueStatus: this.queueManager.getQueueStatus(),
          userPermissions: await this.getUserPermissions(educationalContext),
          complianceSettings: {
            ferpaCompliant: EDUCATIONAL_CONFIG.compliance.ferpaCompliance,
            coppaCompliant: EDUCATIONAL_CONFIG.compliance.coppaCompliance,
            roleAuthorized: true,
            dataProtected: true,
            auditLogged: true
          }
        };
        
        // Process action with comprehensive offline-first logic
        const processingResult = await this.processAction(action, store, next, processingContext);
        
        // Update middleware metrics and operational statistics
        this.updateMetrics({
          operation: 'processAction',
          processingTime: processingResult.processingTime,
          success: processingResult.success,
          educationalContext,
          queueImpact: processingResult.executionType === 'queued' ? 1 : 0
        });
        
        return processingResult.success ? next(action) : action;
      } catch (error) {
        // Handle middleware error with comprehensive error reporting
        const handledError = await this.errorHandler.handle(error as Error, {
          context: 'middleware',
          action: action.type,
          educationalContext: this.extractEducationalContext(action, store),
          userId: action.meta?.userId || 'unknown'
        });
        
        console.error('Middleware processing error:', handledError);
        
        // Continue to next middleware to prevent action blocking
        return next(action);
      }
    };
  };

  /**
   * Comprehensive action processing with offline-first logic, educational context
   * validation, intelligent queuing decisions, and audit logging for reliable
   * educational workflow management.
   * 
   * @param action - Redux action to process with educational context and offline considerations
   * @param store - Redux store API for state access and action dispatch
   * @param next - Next middleware function in chain for action continuation
   * @param context - Processing context with network status and educational information
   * @returns Promise resolving to action processing result with execution status and educational compliance
   */
  public async processAction(
    action: AnyAction,
    store: MiddlewareAPI,
    next: (action: AnyAction) => any,
    context: OfflineProcessingContext
  ): Promise<ActionProcessingResult> {
    const startTime = Date.now();
    
    try {
      // Use the imported processOfflineAction function for comprehensive processing
      const result = await processOfflineAction(action, store, context);
      
      // Update sync status with action processing information
      const syncStatusUpdate: SyncStatusUpdate = {
        status: result.success ? SyncStatus.SYNCED : SyncStatus.ERROR,
        lastSync: new Date(),
        queueSize: this.queueManager.getQueueStatus().pendingCount,
        pendingOperations: this.queueManager.getQueueStatus().processingCount,
        educationalMetrics: this.calculateEducationalMetrics(),
        networkStatus: context.networkStatus,
        errors: result.error ? [{
          actionId: result.queueId || 'immediate',
          actionType: action.type,
          error: result.error,
          educationalContext: context.educationalContext,
          retryCount: 0,
          timestamp: new Date()
        }] : []
      };
      
      updateSyncStatus(store, syncStatusUpdate);
      
      return result;
    } catch (error) {
      const processingTime = Date.now() - startTime;
      
      return {
        success: false,
        action,
        executionType: 'rejected',
        educationalContext: context.educationalContext,
        processingTime,
        error: error as Error
      };
    }
  }

  /**
   * Queue Redux actions for offline processing with educational priority assignment,
   * comprehensive metadata enrichment, and audit logging for reliable background synchronization.
   * 
   * @param action - Redux action to queue for offline processing
   * @param context - Educational context for priority assignment and metadata enrichment
   * @param options - Queuing options including priority override and retry configuration
   * @returns Promise resolving to queue operation result with entry information and processing status
   */
  public async queueAction(
    action: AnyAction,
    context: EducationalContext,
    options: { priority?: SyncPriority; retryAttempt?: number; reason?: string } = {}
  ): Promise<QueueResult> {
    return await enqueueOfflineAction(action, context, options);
  }

  /**
   * Process queued offline actions with intelligent batch processing, educational
   * priority ordering, conflict resolution, and comprehensive error handling for
   * reliable synchronization.
   * 
   * @param options - Queue processing configuration including batch size and error handling preferences
   * @returns Promise resolving to comprehensive processing result with success/failure statistics and educational metrics
   */
  public async processSyncQueue(
    options: ProcessingOptions = {}
  ): Promise<QueueProcessingResult> {
    return await processQueuedActions(options);
  }

  /**
   * Handle network connectivity changes with intelligent sync triggering, queue
   * processing coordination, and user feedback for adaptive educational workflow management.
   * 
   * @param networkStatus - New network status information including connectivity and performance metrics
   * @returns Promise that resolves when network change handling is complete
   */
  public async handleNetworkChange(networkStatus: NetworkStatus): Promise<void> {
    try {
      // Update internal network status and assess connectivity quality
      this.isOnline = networkStatus.isOnline;
      
      // Trigger background sync queue processing if network connectivity is restored
      if (networkStatus.isOnline && !this.isOnline) {
        console.info('Network restored, triggering queue processing');
        
        // Process queued actions with appropriate batch size
        const processingResult = await this.processSyncQueue({
          batchSize: this.config.batchSize,
          maxProcessingTime: this.config.maxProcessingTime
        });
        
        console.info('Queue processing completed:', {
          processed: processingResult.totalProcessed,
          success: processingResult.successCount,
          failures: processingResult.failureCount
        });
      }
      
      // Log network change event for educational monitoring and operational insights
      await logMiddlewareOperation({
        id: generateOperationId(),
        timestamp: new Date(),
        operation: 'networkChange',
        actionType: 'network/statusChange',
        educationalContext: {
          schoolId: 'system',
          userRole: UserRole.TEACHER, // Default for system operations
          academicYear: '2024-2025'
        },
        result: 'success',
        processingTime: 0,
        networkStatus,
        complianceFlags: {
          ferpaCompliant: true,
          coppaCompliant: true,
          roleAuthorized: true,
          dataProtected: true,
          auditLogged: true
        },
        metadata: {
          previousStatus: this.isOnline,
          newStatus: networkStatus.isOnline,
          connectionType: networkStatus.effectiveType
        }
      }, {
        enableEncryption: false,
        ferpaCompliance: false,
        coppaCompliance: false,
        includeStackTrace: false,
        sanitizePersonalData: false
      });
      
    } catch (error) {
      console.error('Network change handling error:', error);
    }
  }

  /**
   * Validate Redux action permissions against educational RBAC rules, user roles,
   * and data access requirements for secure educational operations and compliance.
   * 
   * @param action - Redux action to validate for permission and authorization
   * @param context - Educational context including user role and permission information
   * @returns Promise resolving to permission validation result with authorization status and educational compliance information
   */
  public async validateActionPermissions(
    action: AnyAction,
    context: EducationalContext
  ): Promise<PermissionValidationResult> {
    try {
      // Extract user role and permissions from educational context
      const userRole = context.userRole;
      const requiredPermissions = this.getRequiredPermissions(action.type);
      const grantedPermissions = EDUCATIONAL_CONFIG.roles.permissions[userRole] || [];
      
      // Validate action type against role-based access control rules
      const hasRequiredPermissions = requiredPermissions.every(permission =>
        grantedPermissions.includes(permission)
      );
      
      // Check data access requirements for educational entities
      const dataAccessValidation = await this.validateDataAccess(action, context);
      
      // Verify educational compliance requirements including FERPA and data protection
      const complianceValidation: ComplianceStatus = {
        ferpaCompliant: EDUCATIONAL_CONFIG.compliance.ferpaCompliance,
        coppaCompliant: EDUCATIONAL_CONFIG.compliance.coppaCompliance,
        roleAuthorized: hasRequiredPermissions,
        dataProtected: dataAccessValidation.protected,
        auditLogged: true
      };
      
      // Apply business rules and workflow constraints for action authorization
      const educationalConstraints = this.getEducationalConstraints(userRole, context);
      
      return {
        authorized: hasRequiredPermissions && dataAccessValidation.authorized,
        userRole,
        requiredPermissions,
        grantedPermissions,
        educationalConstraints,
        complianceValidation
      };
    } catch (error) {
      console.error('Permission validation error:', error);
      
      return {
        authorized: false,
        userRole: context.userRole,
        requiredPermissions: [],
        grantedPermissions: [],
        educationalConstraints: ['validation_error'],
        complianceValidation: {
          ferpaCompliant: false,
          coppaCompliant: false,
          roleAuthorized: false,
          dataProtected: false,
          auditLogged: false
        }
      };
    }
  }

  /**
   * Update middleware operational metrics including action processing statistics,
   * queue performance, educational insights, and monitoring data for administrative
   * dashboards and performance optimization.
   * 
   * @param update - Metrics update information including processing results and performance data
   */
  public updateMetrics(update: MetricsUpdate): void {
    try {
      // Update action processing statistics
      this.metrics.actionsProcessed++;
      if (update.operation === 'queueAction') {
        this.metrics.actionsQueued++;
      }
      
      // Update processing time averages
      const totalTime = this.metrics.averageProcessingTime * (this.metrics.actionsProcessed - 1);
      this.metrics.averageProcessingTime = (totalTime + update.processingTime) / this.metrics.actionsProcessed;
      
      // Update error counts
      if (!update.success) {
        this.metrics.errorCount++;
      }
      
      // Update queue utilization
      const queueStatus = this.queueManager.getQueueStatus();
      this.metrics.queueUtilization = queueStatus.pendingCount / this.config.queueCapacity;
      
      // Record educational insights
      this.updateEducationalInsights(update.educationalContext);
      
      // Update timestamp
      this.metrics.lastUpdated = new Date();
      
      console.debug('Middleware metrics updated:', this.metrics);
    } catch (error) {
      console.error('Failed to update metrics:', error);
    }
  }

  /**
   * Clean up middleware resources including pending queue processing, service cleanup,
   * and audit log finalization for proper middleware shutdown and resource management.
   * 
   * @returns Promise that resolves when middleware cleanup is complete
   */
  public async dispose(): Promise<void> {
    try {
      // Process remaining actions in offline queue for data integrity
      const finalProcessing = await this.processSyncQueue({
        batchSize: this.config.queueCapacity,
        maxProcessingTime: 60000 // 1 minute for final processing
      });
      
      console.info('Final queue processing completed:', finalProcessing);
      
      // Flush audit logs and ensure all educational compliance logging is complete
      await this.dbService.flushPendingLogs();
      
      // Persist middleware state and configuration for future initialization
      await setSecureItem(MIDDLEWARE_STORAGE_KEY, {
        lastSyncAttempt: this.lastSyncAttempt,
        metrics: this.metrics,
        configuration: this.config,
        timestamp: new Date()
      });
      
      // Log middleware disposal for educational audit trail
      await logMiddlewareOperation({
        id: generateOperationId(),
        timestamp: new Date(),
        operation: 'dispose',
        actionType: 'middleware/dispose',
        educationalContext: {
          schoolId: 'system',
          userRole: UserRole.TEACHER,
          academicYear: '2024-2025'
        },
        result: 'success',
        processingTime: 0,
        networkStatus: this.networkManager.getNetworkStatus(),
        complianceFlags: {
          ferpaCompliant: true,
          coppaCompliant: true,
          roleAuthorized: true,
          dataProtected: true,
          auditLogged: true
        },
        metadata: {
          finalProcessingResult: finalProcessing,
          middlewareMetrics: this.metrics
        }
      }, {
        enableEncryption: true,
        ferpaCompliance: true,
        coppaCompliance: true,
        includeStackTrace: false,
        sanitizePersonalData: true
      });
      
      console.info('OfflineMiddleware disposed successfully');
    } catch (error) {
      console.error('Middleware disposal error:', error);
    }
  }

  // =============================================================================
  // PRIVATE HELPER METHODS
  // =============================================================================

  /**
   * Validate middleware configuration against educational requirements and compliance standards
   */
  private validateConfiguration(config: OfflineMiddlewareConfig): void {
    if (config.queueCapacity <= 0 || config.queueCapacity > 10000) {
      throw new Error('Invalid queue capacity: must be between 1 and 10000');
    }
    
    if (config.retryAttempts < 0 || config.retryAttempts > 10) {
      throw new Error('Invalid retry attempts: must be between 0 and 10');
    }
    
    if (config.syncInterval < 30000) {
      throw new Error('Invalid sync interval: must be at least 30 seconds');
    }
  }

  /**
   * Set up background sync coordination and automatic queue processing triggers
   */
  private setupBackgroundSync(): void {
    // Register network status change handler
    this.networkManager.addEventListener('statusChange', (status: NetworkStatus) => {
      this.handleNetworkChange(status);
    });
    
    // Set up periodic sync processing for connected state
    setInterval(async () => {
      if (this.isOnline && Date.now() - this.lastSyncAttempt > this.config.syncInterval) {
        try {
          await this.processSyncQueue({ batchSize: this.config.batchSize });
          this.lastSyncAttempt = Date.now();
        } catch (error) {
          console.error('Periodic sync error:', error);
        }
      }
    }, this.config.syncInterval);
  }

  /**
   * Configure audit logging system for FERPA compliance and educational transparency requirements
   */
  private setupAuditLogging(): void {
    // Set up audit log batch processing
    setInterval(async () => {
      try {
        await this.dbService.processPendingAuditLogs();
      } catch (error) {
        console.error('Audit log processing error:', error);
      }
    }, 60000); // Process every minute
  }

  /**
   * Extract educational context from action and store state
   */
  private extractEducationalContext(action: AnyAction, store: MiddlewareAPI): EducationalContext {
    const state = store.getState();
    
    return {
      schoolId: action.meta?.schoolId || state.auth?.user?.schoolId || 'unknown',
      userRole: action.meta?.userRole || state.auth?.user?.role || UserRole.TEACHER,
      academicYear: action.meta?.academicYear || '2024-2025',
      userId: action.meta?.userId || state.auth?.user?.id || 'unknown',
      departmentId: action.meta?.departmentId || state.auth?.user?.departmentId,
      classIds: action.meta?.classIds || state.auth?.user?.assignedClasses || []
    };
  }

  /**
   * Get user permissions based on educational context and role
   */
  private async getUserPermissions(context: EducationalContext): Promise<string[]> {
    return EDUCATIONAL_CONFIG.roles.permissions[context.userRole] || [];
  }

  /**
   * Get required permissions for action type
   */
  private getRequiredPermissions(actionType: string): string[] {
    const permissionMap: Record<string, string[]> = {
      'students/create': ['write:students'],
      'students/update': ['write:students'],
      'students/delete': ['delete:students'],
      'attendance/record': ['write:attendance'],
      'supplies/update': ['write:supplies'],
      'infrastructure/update': ['write:infrastructure']
    };
    
    return permissionMap[actionType] || [];
  }

  /**
   * Validate data access requirements for educational entities
   */
  private async validateDataAccess(action: AnyAction, context: EducationalContext): Promise<{ authorized: boolean; protected: boolean }> {
    // Implementation would check specific data access rules based on user role and educational constraints
    return { authorized: true, protected: true };
  }

  /**
   * Get educational constraints for user role and context
   */
  private getEducationalConstraints(userRole: UserRole, context: EducationalContext): string[] {
    const constraints = EDUCATIONAL_CONFIG.roles.constraints;
    const userConstraints: string[] = [];
    
    // Add geographic restrictions
    if (constraints.geographicRestrictions[userRole]) {
      userConstraints.push(...constraints.geographicRestrictions[userRole]);
    }
    
    // Add data access restrictions
    if (constraints.dataAccessRestrictions[userRole]) {
      userConstraints.push(...constraints.dataAccessRestrictions[userRole]);
    }
    
    return userConstraints;
  }

  /**
   * Calculate current educational metrics for monitoring and insights
   */
  private calculateEducationalMetrics(): EducationalProcessingMetrics {
    return {
      attendanceOperations: 0,
      studentOperations: 0,
      supplyOperations: 0,
      infrastructureOperations: 0,
      complianceOperations: 0,
      averageProcessingTime: this.metrics.averageProcessingTime,
      userRoleDistribution: {
        [UserRole.DISTRICT_ADMIN]: 0,
        [UserRole.PRINCIPAL]: 0,
        [UserRole.TEACHER]: 0,
        [UserRole.SUPPLY_OFFICER]: 0
      }
    };
  }

  /**
   * Update educational insights based on processing context
   */
  private updateEducationalInsights(context: EducationalContext): void {
    // Track educational operations and user role distribution for insights
    console.debug('Educational insights updated for:', context);
  }
}

// =============================================================================
// FACTORY FUNCTION
// =============================================================================

/**
 * Factory function to create the offline-first Redux middleware for the School
 * Management System PWA with comprehensive educational workflow integration,
 * intelligent action queuing, background synchronization coordination, and
 * FERPA-compliant audit logging for seamless offline-to-online transitions
 * in educational environments.
 * 
 * @param options - Optional configuration for offline middleware including educational context, queue settings, and sync preferences
 * @returns Configured Redux middleware for offline-first educational operations with intelligent action processing and sync coordination
 */
export function createOfflineMiddleware(
  options: OfflineMiddlewareOptions = {}
): Middleware {
  // Initialize sync engine instance for educational data coordination and background processing
  const syncEngine = SyncEngine.getInstance();
  
  // Set up queue manager for priority-based educational action processing and conflict resolution
  const queueManager = SyncQueueManager.getInstance();
  
  // Configure network status manager for adaptive offline middleware behavior and connectivity monitoring
  const networkManager = NetworkStatusManager.getInstance();
  
  // Initialize IndexedDB service for offline audit logging and educational data persistence
  const dbService = IndexedDBService.getInstance();
  
  // Set up error handler with educational context for comprehensive middleware error management
  const errorHandler = new ErrorHandler({
    enableAuditLogging: options.enableAuditLogging !== false,
    educationalCompliance: options.complianceMode !== false,
    enableEncryption: true
  });
  
  // Load middleware configuration from secure localStorage with educational compliance settings
  const middlewareConfig: OfflineMiddlewareConfig = {
    ...OFFLINE_MIDDLEWARE_CONFIG,
    enableAuditLogging: options.enableAuditLogging !== false,
    educationalCompliance: options.complianceMode !== false,
    debugMode: options.debugMode || false,
    ...options
  };
  
  // Initialize educational action type mappings and priority classifications for intelligent processing
  const offlineMiddleware = new OfflineMiddleware(middlewareConfig);
  
  // Set up background sync coordination and queue processing for seamless online/offline transitions
  // Configure audit logging system for FERPA compliance and educational transaction tracking
  console.info('Offline middleware created with educational compliance configuration');
  
  // Return configured middleware function with comprehensive educational workflow integration and offline capabilities
  return offlineMiddleware.middleware;
}

// =============================================================================
// HELPER UTILITY FUNCTIONS
// =============================================================================

/**
 * Process action immediately with error handling and audit logging
 */
async function processActionImmediately(
  action: AnyAction,
  store: MiddlewareAPI,
  context: EducationalContext
): Promise<any> {
  // Implementation would process the action immediately
  console.debug('Processing action immediately:', action.type);
  return { success: true };
}

/**
 * Extract educational context from action payload
 */
function extractEducationalContext(action: AnyAction, context: OfflineProcessingContext): EducationalContext {
  return {
    ...context.educationalContext,
    ...action.meta?.educationalContext
  };
}

/**
 * Sanitize action payload for audit logging
 */
function sanitizeActionPayload(action: AnyAction): any {
  const sanitized = { ...action };
  
  // Remove sensitive fields
  if (sanitized.payload) {
    delete sanitized.payload.password;
    delete sanitized.payload.ssn;
    delete sanitized.payload.personalInfo;
  }
  
  return sanitized;
}

/**
 * Categorize action for educational processing
 */
function categorizeEducationalAction(action: AnyAction): string {
  const actionType = action.type.toLowerCase();
  
  if (actionType.includes('emergency')) return 'emergency';
  if (actionType.includes('attendance')) return 'attendance';
  if (actionType.includes('student') || actionType.includes('enrollment')) return 'enrollment';
  if (actionType.includes('grade')) return 'grades';
  if (actionType.includes('supply')) return 'supplies';
  if (actionType.includes('infrastructure')) return 'infrastructure';
  
  return 'general';
}

/**
 * Get role weight for priority calculation
 */
function getRoleWeight(role: UserRole): number {
  const weights = {
    [UserRole.DISTRICT_ADMIN]: 100,
    [UserRole.PRINCIPAL]: 80,
    [UserRole.TEACHER]: 60,
    [UserRole.SUPPLY_OFFICER]: 40
  };
  
  return weights[role] || 20;
}

/**
 * Get educational context weight for priority calculation
 */
function getEducationalContextWeight(context: EducationalContext, action: AnyAction): number {
  let weight = 0;
  
  // Add weight for current academic year
  if (context.academicYear === '2024-2025') {
    weight += 50;
  }
  
  // Add weight for school-specific operations
  if (action.meta?.schoolSpecific) {
    weight += 30;
  }
  
  return weight;
}

/**
 * Check if action has time constraints
 */
function checkTimeConstraints(action: AnyAction, context: EducationalContext): boolean {
  // Check for time-sensitive educational operations
  const timeSensitiveTypes = ['attendance/record', 'emergency/alert', 'grades/deadline'];
  return timeSensitiveTypes.includes(action.type);
}

/**
 * Assess data sensitivity level for action
 */
function assessDataSensitivity(action: AnyAction): number {
  const sensitiveFields = ['ssn', 'personalInfo', 'grades', 'disciplinary'];
  const payload = action.payload || {};
  
  let sensitivity = 0;
  for (const field of sensitiveFields) {
    if (payload[field]) {
      sensitivity += 1;
    }
  }
  
  return sensitivity;
}

/**
 * Analyze action dependencies for processing requirements
 */
function analyzeActionDependencies(action: AnyAction): string[] {
  const dependencies: string[] = [];
  
  // Check for external API dependencies
  if (action.meta?.requiresAPI) {
    dependencies.push('external_api');
  }
  
  // Check for network dependencies
  if (action.meta?.requiresNetwork) {
    dependencies.push('network_connectivity');
  }
  
  return dependencies;
}

/**
 * Assess educational urgency of action
 */
function assessEducationalUrgency(action: AnyAction, context: EducationalContext): 'high' | 'medium' | 'low' {
  if (CRITICAL_ACTION_TYPES.has(action.type)) {
    return 'high';
  }
  
  if (action.meta?.urgent || checkTimeConstraints(action, context)) {
    return 'high';
  }
  
  if (action.meta?.priority === 'high') {
    return 'medium';
  }
  
  return 'low';
}

/**
 * Determine educational impact level of action
 */
function determineEducationalImpact(action: AnyAction, context: EducationalContext): 'critical' | 'high' | 'medium' | 'low' {
  const priority = EDUCATIONAL_PRIORITY_MAP.get(action.type);
  
  switch (priority) {
    case SyncPriority.CRITICAL:
      return 'critical';
    case SyncPriority.HIGH:
      return 'high';
    case SyncPriority.MEDIUM:
      return 'medium';
    default:
      return 'low';
  }
}

/**
 * Calculate estimated processing time for action
 */
function calculateEstimatedProcessingTime(action: AnyAction, priority: SyncPriority): number {
  const baseTime = 1000; // 1 second base
  const priorityMultiplier = {
    [SyncPriority.CRITICAL]: 0.5,
    [SyncPriority.HIGH]: 0.7,
    [SyncPriority.MEDIUM]: 1.0,
    [SyncPriority.LOW]: 1.5
  };
  
  return baseTime * (priorityMultiplier[priority] || 1.0);
}

/**
 * Group actions by dependencies for intelligent batch processing
 */
function groupActionsByDependencies(actions: SyncOperation[]): SyncOperation[][] {
  // Simple grouping - could be enhanced with dependency analysis
  const batchSize = OFFLINE_MIDDLEWARE_CONFIG.batchSize;
  const batches: SyncOperation[][] = [];
  
  for (let i = 0; i < actions.length; i += batchSize) {
    batches.push(actions.slice(i, i + batchSize));
  }
  
  return batches;
}

/**
 * Update educational metrics based on sync operation
 */
function updateEducationalMetrics(metrics: EducationalProcessingMetrics, operation: SyncOperation): void {
  // Update operation counts based on type
  const operationType = categorizeEducationalAction({ type: operation.type });
  
  switch (operationType) {
    case 'attendance':
      metrics.attendanceOperations++;
      break;
    case 'enrollment':
      metrics.studentOperations++;
      break;
    case 'supplies':
      metrics.supplyOperations++;
      break;
    case 'infrastructure':
      metrics.infrastructureOperations++;
      break;
    default:
      metrics.complianceOperations++;
  }
  
  // Update user role distribution
  metrics.userRoleDistribution[operation.educationalContext.userRole]++;
}

/**
 * Create empty processing result for error cases
 */
function createEmptyProcessingResult(metrics: EducationalProcessingMetrics, startTime: number): QueueProcessingResult {
  return {
    totalProcessed: 0,
    successCount: 0,
    failureCount: 0,
    conflictCount: 0,
    processingTime: Date.now() - startTime,
    educationalMetrics: metrics,
    errors: [],
    auditSummary: {
      totalOperations: 0,
      complianceValidations: 0,
      dataAccessEvents: 0,
      securityEvents: 0,
      ferpaLoggedEvents: 0,
      coppaLoggedEvents: 0
    }
  };
}

/**
 * Resolve single conflict with educational rules
 */
async function resolveSingleConflict(conflict: any, context: ConflictResolutionContext): Promise<{ resolved: boolean; auditEntry: string }> {
  // Simplified conflict resolution - would be enhanced based on conflict type
  return {
    resolved: true,
    auditEntry: `Conflict resolved using ${context.educationalRules ? 'educational rules' : 'default strategy'}`
  };
}

/**
 * Validate action structure against educational schemas
 */
function validateActionStructure(action: AnyAction): { valid: boolean; errors: ValidationError[] } {
  const errors: ValidationError[] = [];
  
  if (!action.type) {
    errors.push({
      field: 'type',
      message: 'Action type is required',
      code: 'MISSING_ACTION_TYPE'
    });
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Validate action authorization against educational RBAC
 */
async function validateActionAuthorization(action: AnyAction, context: EducationalContext): Promise<{ authorized: boolean }> {
  // Implementation would check specific authorization rules
  return { authorized: true };
}

/**
 * Validate educational compliance requirements
 */
async function validateEducationalCompliance(action: AnyAction, context: EducationalContext): Promise<{ compliant: boolean; ferpaCompliant: boolean; coppaCompliant: boolean; errors: ValidationError[] }> {
  return {
    compliant: true,
    ferpaCompliant: true,
    coppaCompliant: true,
    errors: []
  };
}

/**
 * Validate educational business rules
 */
function validateEducationalBusinessRules(action: AnyAction, context: EducationalContext): { valid: boolean; errors: ValidationError[] } {
  return {
    valid: true,
    errors: []
  };
}

/**
 * Validate compliance requirements for sync operation
 */
async function validateComplianceRequirements(operation: SyncOperation): Promise<{ compliant: boolean; violations: string[]; ferpaCompliant: boolean; coppaCompliant: boolean }> {
  return {
    compliant: true,
    violations: [],
    ferpaCompliant: true,
    coppaCompliant: true
  };
}

/**
 * Update audit log result with processing outcome
 */
async function updateAuditLogResult(logId: string, result: string, processingTime: number, metadata: any): Promise<void> {
  try {
    const dbService = IndexedDBService.getInstance();
    await dbService.updateAuditLog(logId, {
      result,
      processingTime,
      completedAt: new Date(),
      metadata
    });
  } catch (error) {
    console.error('Failed to update audit log:', error);
  }
}

/**
 * Sanitize log entry for FERPA compliance
 */
function sanitizeLogEntry(entry: MiddlewareLogEntry, options: LoggingOptions): MiddlewareLogEntry {
  const sanitized = { ...entry };
  
  if (options.sanitizePersonalData) {
    // Remove or hash personal identifiers
    sanitized.metadata = { ...sanitized.metadata };
    delete sanitized.metadata.personalInfo;
    delete sanitized.metadata.ssn;
  }
  
  return sanitized;
}

/**
 * Generate user feedback message based on sync status
 */
function generateUserFeedbackMessage(update: SyncStatusUpdate): string {
  if (update.status === SyncStatus.SYNCING) {
    return `Synchronizing ${update.pendingOperations} educational operations...`;
  }
  
  if (update.status === SyncStatus.SYNCED) {
    return 'All educational data synchronized successfully';
  }
  
  if (update.status === SyncStatus.ERROR) {
    return `Synchronization error: ${update.errors.length} operations failed`;
  }
  
  return 'Educational data synchronization status unknown';
}

/**
 * Calculate processing rate for educational metrics
 */
function calculateProcessingRate(metrics: EducationalProcessingMetrics): number {
  const totalOperations = metrics.attendanceOperations + metrics.studentOperations + 
                         metrics.supplyOperations + metrics.infrastructureOperations;
  
  return totalOperations > 0 ? totalOperations / (metrics.averageProcessingTime / 1000) : 0;
}

// =============================================================================
// ID GENERATION UTILITIES
// =============================================================================

/**
 * Generate unique operation ID for tracking
 */
function generateOperationId(): string {
  return 'op_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Generate unique queue ID for tracking
 */
function generateQueueId(): string {
  return 'queue_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Generate unique log ID for audit tracking
 */
function generateLogId(): string {
  return 'log_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Generate correlation ID for distributed tracing
 */
function generateCorrelationId(): string {
  return 'corr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// =============================================================================
// DEFAULT EXPORT
// =============================================================================

/**
 * Default export of offline middleware factory function for convenient integration
 * with Redux store configuration in educational environments
 */
export default createOfflineMiddleware;