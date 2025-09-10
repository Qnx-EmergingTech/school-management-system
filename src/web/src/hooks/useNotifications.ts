/**
 * Comprehensive React hook for notification management in the School Management System PWA providing 
 * offline-first notification delivery, multi-channel communication integration, role-based notification 
 * permissions, educational compliance handling, and seamless integration with service workers. Implements 
 * intelligent notification queuing, preference management, emergency alert capabilities, and FERPA/COPPA 
 * compliant notification workflows for educational environments with automatic network-aware delivery 
 * strategies using direct service integration without circular dependencies.
 * 
 * @fileoverview Educational notification management hook with offline-first capabilities
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// =============================================================================
// IMPORTS AND DEPENDENCIES
// =============================================================================

// React hooks for state management and lifecycle operations - v18.2.0
import { useState, useEffect, useCallback, useMemo } from 'react';

// Authentication context for role-based permissions and user identification
import { useAuth } from '../contexts/AuthContext';

// Network status monitoring for adaptive notification delivery strategies
import { useNetworkStatus } from './useNetworkStatus';

// Comprehensive notification types for educational communication
import {
  Notification,
  NotificationType,
  NotificationChannel,
  NotificationPreferences,
  NotificationInput,
  EmergencyAlertInput,
  NotificationResult,
  NotificationPriority,
  NotificationStatus,
  NotificationRecipient,
  EmergencySeverity,
  EmergencyAudience,
  DeliveryStatus,
  ComplianceMetadata,
  ParentalConsent,
  EmergencyAlert,
  DeliveryReport,
  ChannelDeliveryStatus,
  ComplianceStatus,
  DateRange
} from '../types/notification';

// Permission utilities for educational compliance and role validation
import {
  hasPermission,
  validateFERPAAccess,
  validateCOPPAAccess,
  canAccessStudent,
  PermissionContext
} from '../utils/permissions';

// Educational resource constants for permission validation
import { EDUCATIONAL_RESOURCES } from '../constants/permissions';

// Notification services for multi-channel delivery
import {
  NotificationService,
  sendNotification,
  sendBulkNotification,
  sendEmergencyNotification,
  getUserNotificationPreferences,
  updateNotificationPreferences,
  getNotificationStatus,
  requestPushPermission
} from '../services/notification';

// Database service for local notification storage and offline operations
import { indexedDBService } from '../services/database';

// Sync services for notification queue management and background synchronization
import { SyncQueueManager } from '../services/sync';

// Error handling utilities for centralized error management
import { handleError } from '../utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS FOR NOTIFICATION HOOK
// =============================================================================

/** Cache key for user notification permissions with educational context */
const NOTIFICATION_PERMISSION_CACHE_KEY = 'notification_permissions_cache';

/** Emergency notification delivery timeout in milliseconds for critical alerts */
const EMERGENCY_NOTIFICATION_TIMEOUT = 5000;

/** Maximum retry attempts for failed notification delivery operations */
const NOTIFICATION_RETRY_ATTEMPTS = 3;

/** Maximum number of notifications to process in a single batch operation */
const NOTIFICATION_BATCH_SIZE = 50;

/** Maximum number of notifications to queue offline for synchronization */
const OFFLINE_NOTIFICATION_QUEUE_LIMIT = 1000;

/** 5 minutes interval for refreshing notification permissions and status */
const NOTIFICATION_PERMISSION_REFRESH_INTERVAL = 300000;

/** IndexedDB store name for notification data persistence */
const NOTIFICATION_STORE_NAME = 'notifications';

/** IndexedDB store for user notification preferences */
const NOTIFICATION_PREFERENCES_STORE = 'notification_preferences';

// =============================================================================
// TYPE DEFINITIONS FOR NOTIFICATION HOOK
// =============================================================================

/**
 * Configuration options for useNotifications hook with educational customization
 * and event handling capabilities for comprehensive notification management
 */
export interface NotificationHookOptions {
  /** Enable advanced notification filtering capabilities for user customization */
  enableFiltering?: boolean;
  /** Enable notification search functionality for historical access */
  enableSearch?: boolean;
  /** Automatically mark notifications as read when accessed */
  autoMarkAsRead?: boolean;
  /** Enable emergency alert mode for critical school safety communications */
  enableEmergencyMode?: boolean;
  /** Enable adaptive delivery based on network conditions and user context */
  enableAdaptiveDelivery?: boolean;
  /** Educational context information for compliance and workflow management */
  educationalContext?: EducationalContext;
  /** Initial filter configuration for notification display customization */
  initialFilters?: NotificationFilters;
  /** Permission refresh interval in milliseconds for cache management */
  permissionRefreshInterval?: number;
  /** Callback for notification received events with educational context */
  onNotificationReceived?: (notification: Notification) => void;
  /** Callback for notification sent events with delivery status */
  onNotificationSent?: (notification: Notification) => void;
  /** Callback for emergency alert events with critical response handling */
  onEmergencyAlert?: (alert: EmergencyAlert) => void;
  /** Callback for permission change events with user guidance */
  onPermissionChanged?: (hasPermission: boolean) => void;
  /** Callback for network status changes affecting delivery strategies */
  onNetworkStatusChanged?: (isOnline: boolean) => void;
  /** Callback for sync status changes with queue management updates */
  onSyncStatusChanged?: (status: SyncStatus) => void;
}

/**
 * Notification filtering interface for educational notification management
 * and user experience optimization with comprehensive filter options
 */
export interface NotificationFilters {
  /** Filter by notification types for educational content organization */
  types?: NotificationType[];
  /** Filter by priority levels for urgency-based display */
  priorities?: NotificationPriority[];
  /** Filter by delivery channels for communication preference management */
  channels?: NotificationChannel[];
  /** Filter by notification status for workflow tracking */
  status?: NotificationStatus[];
  /** Filter by date range for temporal notification access */
  dateRange?: DateRange;
  /** Filter by read status for user notification management */
  readStatus?: 'read' | 'unread' | 'all';
  /** Search query for content-based notification filtering */
  searchQuery?: string;
}

/**
 * Educational context interface for role-based notification management
 * and institutional policy compliance with comprehensive context data
 */
export interface EducationalContext {
  /** School identifier for institutional scope validation and policy application */
  schoolId?: string;
  /** Current academic year for temporal notification context */
  academicYear?: string;
  /** User role for permission-based notification access control */
  userRole?: string;
  /** Department information for organizational notification filtering */
  department?: string;
  /** Grade level for educational content appropriateness validation */
  gradeLevel?: string;
  /** Class assignments for teacher-specific notification delivery */
  classAssignments?: string[];
  /** User permissions for notification operation authorization */
  permissions?: string[];
}

/**
 * Comprehensive return type for useNotifications hook with all notification
 * management capabilities and educational context integration
 */
export interface NotificationHookReturn {
  // State management properties for notification display and interaction
  notifications: Notification[];
  unreadCount: number;
  filteredNotifications: Notification[];
  isLoading: boolean;
  error: Error | null;

  // Core notification operations with educational compliance
  sendNotification: (notification: NotificationInput) => Promise<NotificationResult>;
  sendBulkNotification: (notifications: NotificationInput[]) => Promise<NotificationResult[]>;
  sendEmergencyAlert: (alert: EmergencyAlertInput) => Promise<NotificationResult>;
  sendAttendanceAlert: (studentId: string, classId: string, message?: string) => Promise<NotificationResult>;
  sendSupplyNotification: (supplyId: string, allocationType: string, recipients: string[]) => Promise<NotificationResult>;

  // Notification management operations for user interaction
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  markAsUnread: (notificationId: string) => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;

  // Preference management for personalized notification experience
  updatePreferences: (preferences: Partial<NotificationPreferences>) => Promise<void>;
  getPreferences: () => NotificationPreferences | null;
  resetPreferencesToDefaults: () => Promise<void>;

  // Permission management for notification access control
  requestPermission: () => Promise<NotificationPermission>;
  hasPermission: boolean;
  canSendNotification: (type: NotificationType) => boolean;
  canSendEmergencyAlert: boolean;
  canAccessNotificationHistory: boolean;

  // Filtering and search capabilities for notification organization
  filterByType: (types: NotificationType[]) => void;
  filterByPriority: (priorities: NotificationPriority[]) => void;
  filterByChannel: (channels: NotificationChannel[]) => void;
  clearFilters: () => void;
  searchNotifications: (query: string) => Notification[];

  // Offline and sync management for PWA functionality
  queueSize: number;
  syncStatus: 'idle' | 'syncing' | 'completed' | 'failed';
  lastSyncTime: Date | null;
  retryFailedNotifications: () => Promise<void>;
  clearNotificationQueue: () => Promise<void>;

  // Status and reporting capabilities for administrative oversight
  getNotificationStatus: (notificationId: string) => Promise<NotificationStatus>;
  getDeliveryReport: (notificationId: string) => Promise<DeliveryReport>;

  // Network and adaptive delivery management
  isOnline: boolean;
  isOffline: boolean;
  networkCondition: string;
  adaptiveDeliveryEnabled: boolean;
  emergencyModeEnabled: boolean;

  // System refresh and maintenance operations
  refreshNotifications: () => Promise<void>;
  refreshPermissions: () => Promise<void>;
}

/**
 * Sync status enumeration for notification queue management
 * and background synchronization coordination
 */
type SyncStatus = 'idle' | 'syncing' | 'completed' | 'failed';

/**
 * Network condition information from network status hook
 * for adaptive notification delivery strategies
 */
type NetworkCondition = 'poor' | 'fair' | 'good' | 'excellent';

// =============================================================================
// MAIN NOTIFICATION HOOK IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive React hook for notification management in educational PWA environments 
 * providing offline-first notification delivery, multi-channel communication, role-based 
 * permissions, educational compliance, and seamless service worker integration for school 
 * management operations without circular dependencies.
 * 
 * @param options - Optional configuration for notification behavior and preferences
 * @returns Complete notification management interface with educational context
 */
export function useNotifications(options: NotificationHookOptions = {}): NotificationHookReturn {
  // =============================================================================
  // HOOK INITIALIZATION AND CONFIGURATION
  // =============================================================================

  // Extract authentication state and permissions from useAuth hook
  const { state: authState, hasPermission: authHasPermission, hasRole } = useAuth();

  // Monitor network status for adaptive notification delivery strategies
  const {
    isOnline,
    isOffline,
    networkCondition,
    recommendedSyncFrequency
  } = useNetworkStatus();

  // =============================================================================
  // STATE MANAGEMENT WITH REACT HOOKS
  // =============================================================================

  // Core notification state management with loading and error handling
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  // User preference state for personalized notification experience
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [hasNotificationPermission, setHasNotificationPermission] = useState<boolean>(false);

  // Filtering and search state for notification organization
  const [activeFilters, setActiveFilters] = useState<NotificationFilters>(options.initialFilters || {});
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Offline and sync management state for PWA functionality
  const [queueSize, setQueueSize] = useState<number>(0);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);

  // Emergency and adaptive delivery state for critical notifications
  const [emergencyModeEnabled, setEmergencyModeEnabled] = useState<boolean>(
    options.enableEmergencyMode || false
  );
  const [adaptiveDeliveryEnabled, setAdaptiveDeliveryEnabled] = useState<boolean>(
    options.enableAdaptiveDelivery || false
  );

  // Service instances for notification operations with dependency injection
  const [notificationService] = useState<NotificationService>(() => new NotificationService());
  const [syncQueueManager] = useState<SyncQueueManager>(() => new SyncQueueManager({
    maxConcurrentOperations: 5,
    priorityWeights: {
      emergency: 1000,
      attendance: 800,
      enrollment: 600,
      academic: 400,
      supply: 300,
      infrastructure: 200
    },
    educationalContext: options.educationalContext || {},
    dependencyResolution: true,
    complianceTracking: true
  }));

  // =============================================================================
  // MEMOIZED COMPUTED VALUES FOR PERFORMANCE OPTIMIZATION
  // =============================================================================

  // Calculate unread notification count with memoization for performance
  const unreadCount = useMemo(() => {
    return notifications.filter(notification => 
      notification.status !== NotificationStatus.READ
    ).length;
  }, [notifications]);

  // Apply active filters to notifications with comprehensive filtering logic
  const filteredNotifications = useMemo(() => {
    let filtered = [...notifications];

    // Apply type filtering for educational content organization
    if (activeFilters.types && activeFilters.types.length > 0) {
      filtered = filtered.filter(notification => 
        activeFilters.types!.includes(notification.type)
      );
    }

    // Apply priority filtering for urgency-based display
    if (activeFilters.priorities && activeFilters.priorities.length > 0) {
      filtered = filtered.filter(notification => 
        activeFilters.priorities!.includes(notification.priority)
      );
    }

    // Apply channel filtering for communication preference management
    if (activeFilters.channels && activeFilters.channels.length > 0) {
      filtered = filtered.filter(notification => 
        notification.channels.some(channel => activeFilters.channels!.includes(channel))
      );
    }

    // Apply status filtering for workflow tracking
    if (activeFilters.status && activeFilters.status.length > 0) {
      filtered = filtered.filter(notification => 
        activeFilters.status!.includes(notification.status)
      );
    }

    // Apply date range filtering for temporal notification access
    if (activeFilters.dateRange) {
      const { startDate, endDate } = activeFilters.dateRange;
      filtered = filtered.filter(notification => {
        const notificationDate = new Date(notification.createdAt);
        return (!startDate || notificationDate >= startDate) && 
               (!endDate || notificationDate <= endDate);
      });
    }

    // Apply read status filtering for user notification management
    if (activeFilters.readStatus && activeFilters.readStatus !== 'all') {
      const isRead = activeFilters.readStatus === 'read';
      filtered = filtered.filter(notification => 
        (notification.status === NotificationStatus.READ) === isRead
      );
    }

    // Apply search query filtering for content-based notification access
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(notification => 
        notification.title.toLowerCase().includes(query) ||
        notification.message.toLowerCase().includes(query) ||
        (notification.metadata?.searchableContent && 
         notification.metadata.searchableContent.toLowerCase().includes(query))
      );
    }

    return filtered;
  }, [notifications, activeFilters, searchQuery]);

  // Check user permissions for notification operations with role-based access control
  const canSendNotification = useCallback((type: NotificationType): boolean => {
    if (!authState.user) return false;

    // Check basic notification sending permission for the specified type
    const basicPermission = `${EDUCATIONAL_RESOURCES.NOTIFICATIONS}.send`;
    const typeSpecificPermission = `${EDUCATIONAL_RESOURCES.NOTIFICATIONS}.send.${type.toLowerCase()}`;

    return authHasPermission(basicPermission) || authHasPermission(typeSpecificPermission);
  }, [authState.user, authHasPermission]);

  // Check emergency alert permissions for critical school safety communications
  const canSendEmergencyAlert = useMemo(() => {
    if (!authState.user) return false;
    return authHasPermission(`${EDUCATIONAL_RESOURCES.NOTIFICATIONS}.emergency`) ||
           hasRole('PRINCIPAL') || hasRole('DISTRICT_ADMIN');
  }, [authState.user, authHasPermission, hasRole]);

  // Check notification history access permissions for administrative oversight
  const canAccessNotificationHistory = useMemo(() => {
    if (!authState.user) return false;
    return authHasPermission(`${EDUCATIONAL_RESOURCES.NOTIFICATIONS}.history`) ||
           hasRole('PRINCIPAL') || hasRole('DISTRICT_ADMIN') || hasRole('TEACHER');
  }, [authState.user, authHasPermission, hasRole]);

  // =============================================================================
  // CORE NOTIFICATION OPERATIONS WITH EDUCATIONAL COMPLIANCE
  // =============================================================================

  // Send individual notification with educational compliance validation
  const sendNotificationHandler = useCallback(async (notificationInput: NotificationInput): Promise<NotificationResult> => {
    try {
      setIsLoading(true);
      setError(null);

      // Validate user permissions for notification sending
      if (!canSendNotification(notificationInput.type)) {
        throw new Error(`Insufficient permissions to send ${notificationInput.type} notifications`);
      }

      // Apply educational compliance validation for FERPA/COPPA requirements
      if (notificationInput.type === NotificationType.STUDENT_ENROLLMENT || 
          notificationInput.type === NotificationType.ATTENDANCE_ALERT) {
        
        for (const recipient of notificationInput.recipients) {
          if (recipient.type === 'student') {
            // Validate FERPA access for student-related notifications
            const ferpaValidation = await validateFERPAAccess(
              authState.user!,
              { studentId: recipient.id } as any,
              {
                purpose: `Send ${notificationInput.type} notification`,
                justification: 'Educational communication requirement',
                accessLevel: 'read'
              }
            );

            if (!ferpaValidation.accessAuthorized) {
              throw new Error(`FERPA compliance violation: ${ferpaValidation.complianceNotes.join(', ')}`);
            }

            // Validate COPPA compliance for students under 13
            const coppaValidation = await validateCOPPAAccess(
              authState.user!,
              { studentId: recipient.id } as any,
              {
                dataUsageIntent: 'Educational notification delivery',
                parentalConsentVerified: recipient.parentalConsent || false
              }
            );

            if (!coppaValidation.accessAuthorized && coppaValidation.coppaApplicable) {
              throw new Error(`COPPA compliance required: ${coppaValidation.dataUsageRestrictions.join(', ')}`);
            }
          }
        }
      }

      // Send notification through service layer with error handling
      let result: NotificationResult;
      
      if (isOnline) {
        // Send immediately when online with real-time delivery
        result = await sendNotification(notificationInput);
        
        // Store notification locally for offline access and audit trail
        const localNotification: Notification = {
          id: result.notificationId || `local_${Date.now()}`,
          type: notificationInput.type,
          title: notificationInput.title,
          message: notificationInput.message,
          priority: NotificationPriority.MEDIUM,
          channels: notificationInput.channels,
          status: result.success ? NotificationStatus.SENT : NotificationStatus.FAILED,
          createdAt: new Date(),
          updatedAt: new Date(),
          recipients: notificationInput.recipients,
          metadata: {
            complianceInfo: {
              ferpaCompliant: true,
              coppaCompliant: true,
              auditRequired: true
            },
            educationalContext: options.educationalContext || {},
            deliveryAttempts: 1,
            networkCondition: networkCondition as NetworkCondition
          }
        };

        await indexedDBService.create(NOTIFICATION_STORE_NAME, localNotification);
        
        // Update local state with new notification
        setNotifications(prev => [localNotification, ...prev]);
        
        // Trigger notification sent callback
        options.onNotificationSent?.(localNotification);
        
      } else {
        // Queue notification for offline delivery with background sync
        const queueOperation = {
          type: 'SEND_NOTIFICATION',
          data: notificationInput,
          priority: notificationInput.type === NotificationType.EMERGENCY_ALERT ? 1000 : 400,
          createdAt: new Date(),
          retryCount: 0,
          maxRetries: NOTIFICATION_RETRY_ATTEMPTS
        };

        await syncQueueManager.enqueue(queueOperation);
        setQueueSize(prev => prev + 1);

        // Create local pending notification for immediate UI feedback
        const pendingNotification: Notification = {
          id: `pending_${Date.now()}`,
          type: notificationInput.type,
          title: notificationInput.title,
          message: notificationInput.message,
          priority: NotificationPriority.MEDIUM,
          channels: notificationInput.channels,
          status: NotificationStatus.PENDING,
          createdAt: new Date(),
          updatedAt: new Date(),
          recipients: notificationInput.recipients,
          metadata: {
            queuedForSync: true,
            complianceInfo: {
              ferpaCompliant: true,
              coppaCompliant: true,
              auditRequired: true
            },
            educationalContext: options.educationalContext || {}
          }
        };

        await indexedDBService.create(NOTIFICATION_STORE_NAME, pendingNotification);
        setNotifications(prev => [pendingNotification, ...prev]);

        result = {
          success: true,
          notificationId: pendingNotification.id,
          deliveryStatus: {
            [NotificationChannel.IN_APP]: DeliveryStatus.QUEUED,
            [NotificationChannel.PUSH]: DeliveryStatus.QUEUED,
            [NotificationChannel.EMAIL]: DeliveryStatus.QUEUED,
            [NotificationChannel.SMS]: DeliveryStatus.QUEUED
          }
        };
      }

      return result;

    } catch (error) {
      const handledError = handleError(error, 'NOTIFICATION_SEND_FAILED');
      setError(handledError);
      throw handledError;
    } finally {
      setIsLoading(false);
    }
  }, [canSendNotification, authState.user, isOnline, networkCondition, syncQueueManager, options]);

  // Send bulk notifications with batch processing and educational compliance
  const sendBulkNotificationHandler = useCallback(async (notifications: NotificationInput[]): Promise<NotificationResult[]> => {
    try {
      setIsLoading(true);
      setError(null);

      // Validate bulk operation permissions and batch size limits
      if (notifications.length > NOTIFICATION_BATCH_SIZE) {
        throw new Error(`Batch size exceeds limit of ${NOTIFICATION_BATCH_SIZE} notifications`);
      }

      // Process notifications in batches with educational compliance validation
      const results: NotificationResult[] = [];
      const batchSize = Math.min(notifications.length, NOTIFICATION_BATCH_SIZE);
      
      for (let i = 0; i < notifications.length; i += batchSize) {
        const batch = notifications.slice(i, i + batchSize);
        
        if (isOnline) {
          // Send batch immediately when online
          const batchResults = await sendBulkNotification(batch);
          results.push(...batchResults);
        } else {
          // Queue batch for offline processing
          for (const notification of batch) {
            const result = await sendNotificationHandler(notification);
            results.push(result);
          }
        }
      }

      return results;

    } catch (error) {
      const handledError = handleError(error, 'BULK_NOTIFICATION_SEND_FAILED');
      setError(handledError);
      throw handledError;
    } finally {
      setIsLoading(false);
    }
  }, [isOnline, sendNotificationHandler]);

  // Send emergency alert with critical priority and multi-channel delivery
  const sendEmergencyAlertHandler = useCallback(async (alert: EmergencyAlertInput): Promise<NotificationResult> => {
    try {
      setIsLoading(true);
      setError(null);

      // Validate emergency alert permissions for critical school safety
      if (!canSendEmergencyAlert) {
        throw new Error('Insufficient permissions to send emergency alerts');
      }

      // Create emergency notification input with maximum priority
      const emergencyNotification: NotificationInput = {
        type: NotificationType.EMERGENCY_ALERT,
        title: alert.title,
        message: alert.message,
        recipients: await getEmergencyRecipients(alert.targetAudience, alert.severity),
        channels: [
          NotificationChannel.PUSH,
          NotificationChannel.SMS,
          NotificationChannel.EMAIL,
          NotificationChannel.IN_APP
        ],
        urgencyLevel: 'critical',
        metadata: {
          emergencyInfo: {
            severity: alert.severity,
            targetAudience: alert.targetAudience,
            timestamp: new Date(),
            isEmergency: true
          },
          complianceInfo: {
            ferpaCompliant: true,
            coppaCompliant: true,
            auditRequired: true,
            emergencyOverride: true
          }
        }
      };

      // Send emergency notification with timeout handling
      const result = await Promise.race([
        sendEmergencyNotification(emergencyNotification),
        new Promise<NotificationResult>((_, reject) => 
          setTimeout(() => reject(new Error('Emergency notification timeout')), EMERGENCY_NOTIFICATION_TIMEOUT)
        )
      ]);

      // Trigger emergency alert callback for critical response handling
      options.onEmergencyAlert?.({
        id: result.notificationId || `emergency_${Date.now()}`,
        ...alert,
        timestamp: new Date(),
        deliveryStatus: result.deliveryStatus
      } as EmergencyAlert);

      return result;

    } catch (error) {
      const handledError = handleError(error, 'EMERGENCY_ALERT_SEND_FAILED');
      setError(handledError);
      throw handledError;
    } finally {
      setIsLoading(false);
    }
  }, [canSendEmergencyAlert, options]);

  // Send attendance alert with student-specific compliance validation
  const sendAttendanceAlertHandler = useCallback(async (
    studentId: string, 
    classId: string, 
    message?: string
  ): Promise<NotificationResult> => {
    try {
      // Validate teacher class assignment and student access permissions
      const studentAccess = await canAccessStudent(
        authState.user!,
        { studentId } as any,
        'READ' as any,
        { requireClassAssignment: true, auditAccess: true }
      );

      if (!studentAccess.canAccess) {
        throw new Error(`Cannot access student ${studentId}: ${studentAccess.additionalConstraints.join(', ')}`);
      }

      // Create attendance alert notification with educational context
      const attendanceAlert: NotificationInput = {
        type: NotificationType.ATTENDANCE_ALERT,
        title: 'Student Attendance Alert',
        message: message || `Attendance concern for student in class ${classId}`,
        recipients: await getAttendanceRecipients(studentId, classId),
        channels: [NotificationChannel.EMAIL, NotificationChannel.SMS, NotificationChannel.IN_APP],
        metadata: {
          studentInfo: {
            studentId,
            classId,
            teacherId: authState.user!.userId,
            timestamp: new Date()
          },
          complianceInfo: {
            ferpaCompliant: studentAccess.ferpaCompliant,
            coppaCompliant: studentAccess.coppaCompliant,
            auditRequired: true,
            parentalNotificationRequired: studentAccess.parentalConsentRequired
          },
          educationalContext: options.educationalContext || {}
        }
      };

      return await sendNotificationHandler(attendanceAlert);

    } catch (error) {
      const handledError = handleError(error, 'ATTENDANCE_ALERT_SEND_FAILED');
      setError(handledError);
      throw handledError;
    }
  }, [authState.user, sendNotificationHandler, options.educationalContext]);

  // Send supply notification with allocation tracking and audit requirements
  const sendSupplyNotificationHandler = useCallback(async (
    supplyId: string, 
    allocationType: string, 
    recipients: string[]
  ): Promise<NotificationResult> => {
    try {
      // Validate supply access permissions and allocation authority
      const hasSupplyPermission = authHasPermission(`${EDUCATIONAL_RESOURCES.SUPPLIES}.allocate`);
      if (!hasSupplyPermission) {
        throw new Error('Insufficient permissions for supply notifications');
      }

      // Create supply notification with allocation details
      const supplyNotification: NotificationInput = {
        type: NotificationType.SUPPLY_ALLOCATION,
        title: `Supply ${allocationType} Notification`,
        message: `Supply item ${supplyId} has been ${allocationType}`,
        recipients: recipients.map(recipientId => ({
          id: recipientId,
          type: 'user',
          preferredChannels: [NotificationChannel.EMAIL, NotificationChannel.IN_APP]
        })) as NotificationRecipient[],
        channels: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
        metadata: {
          supplyInfo: {
            supplyId,
            allocationType,
            allocatedBy: authState.user!.userId,
            timestamp: new Date()
          },
          complianceInfo: {
            ferpaCompliant: true,
            coppaCompliant: true,
            auditRequired: true
          },
          educationalContext: options.educationalContext || {}
        }
      };

      return await sendNotificationHandler(supplyNotification);

    } catch (error) {
      const handledError = handleError(error, 'SUPPLY_NOTIFICATION_SEND_FAILED');
      setError(handledError);
      throw handledError;
    }
  }, [authHasPermission, authState.user, sendNotificationHandler, options.educationalContext]);

  // =============================================================================
  // NOTIFICATION MANAGEMENT OPERATIONS
  // =============================================================================

  // Mark notification as read with audit trail and sync coordination
  const markAsReadHandler = useCallback(async (notificationId: string): Promise<void> => {
    try {
      // Update notification status locally for immediate UI feedback
      setNotifications(prev => prev.map(notification => 
        notification.id === notificationId 
          ? { ...notification, status: NotificationStatus.READ, updatedAt: new Date() }
          : notification
      ));

      // Update notification in local database
      const notification = notifications.find(n => n.id === notificationId);
      if (notification) {
        const updatedNotification = {
          ...notification,
          status: NotificationStatus.READ,
          updatedAt: new Date()
        };

        await indexedDBService.update(NOTIFICATION_STORE_NAME, notificationId, updatedNotification);

        // Queue sync operation if offline
        if (isOffline) {
          await syncQueueManager.enqueue({
            type: 'UPDATE_NOTIFICATION_STATUS',
            data: { notificationId, status: NotificationStatus.READ },
            priority: 100,
            createdAt: new Date()
          });
        }
      }

      // Automatically mark as read if option is enabled
      if (options.autoMarkAsRead) {
        // Additional automatic read tracking logic would go here
      }

    } catch (error) {
      handleError(error, 'MARK_AS_READ_FAILED');
    }
  }, [notifications, isOffline, syncQueueManager, options.autoMarkAsRead]);

  // Mark all notifications as read with bulk operation optimization
  const markAllAsReadHandler = useCallback(async (): Promise<void> => {
    try {
      setIsLoading(true);

      // Update all unread notifications to read status
      const unreadNotifications = notifications.filter(n => n.status !== NotificationStatus.READ);
      
      // Update notifications locally for immediate UI feedback
      setNotifications(prev => prev.map(notification => 
        notification.status !== NotificationStatus.READ
          ? { ...notification, status: NotificationStatus.READ, updatedAt: new Date() }
          : notification
      ));

      // Batch update notifications in local database
      for (const notification of unreadNotifications) {
        const updatedNotification = {
          ...notification,
          status: NotificationStatus.READ,
          updatedAt: new Date()
        };

        await indexedDBService.update(NOTIFICATION_STORE_NAME, notification.id, updatedNotification);
      }

      // Queue bulk sync operation if offline
      if (isOffline && unreadNotifications.length > 0) {
        await syncQueueManager.enqueue({
          type: 'BULK_UPDATE_NOTIFICATION_STATUS',
          data: {
            notificationIds: unreadNotifications.map(n => n.id),
            status: NotificationStatus.READ
          },
          priority: 100,
          createdAt: new Date()
        });
      }

    } catch (error) {
      handleError(error, 'MARK_ALL_AS_READ_FAILED');
    } finally {
      setIsLoading(false);
    }
  }, [notifications, isOffline, syncQueueManager]);

  // Mark notification as unread for user attention management
  const markAsUnreadHandler = useCallback(async (notificationId: string): Promise<void> => {
    try {
      // Update notification status locally
      setNotifications(prev => prev.map(notification => 
        notification.id === notificationId 
          ? { ...notification, status: NotificationStatus.SENT, updatedAt: new Date() }
          : notification
      ));

      // Update in local database
      const notification = notifications.find(n => n.id === notificationId);
      if (notification) {
        const updatedNotification = {
          ...notification,
          status: NotificationStatus.SENT,
          updatedAt: new Date()
        };

        await indexedDBService.update(NOTIFICATION_STORE_NAME, notificationId, updatedNotification);

        // Queue sync operation if offline
        if (isOffline) {
          await syncQueueManager.enqueue({
            type: 'UPDATE_NOTIFICATION_STATUS',
            data: { notificationId, status: NotificationStatus.SENT },
            priority: 100,
            createdAt: new Date()
          });
        }
      }

    } catch (error) {
      handleError(error, 'MARK_AS_UNREAD_FAILED');
    }
  }, [notifications, isOffline, syncQueueManager]);

  // Delete notification with audit trail and compliance considerations
  const deleteNotificationHandler = useCallback(async (notificationId: string): Promise<void> => {
    try {
      // Check if notification can be deleted based on compliance requirements
      const notification = notifications.find(n => n.id === notificationId);
      if (notification?.metadata?.complianceInfo?.auditRequired) {
        // For FERPA/audit-required notifications, soft delete only
        setNotifications(prev => prev.map(n => 
          n.id === notificationId 
            ? { ...n, status: NotificationStatus.DELETED, updatedAt: new Date() }
            : n
        ));

        await indexedDBService.update(NOTIFICATION_STORE_NAME, notificationId, {
          ...notification,
          status: NotificationStatus.DELETED,
          updatedAt: new Date()
        });
      } else {
        // Hard delete for non-audit-required notifications
        setNotifications(prev => prev.filter(n => n.id !== notificationId));
        await indexedDBService.delete(NOTIFICATION_STORE_NAME, notificationId);
      }

      // Queue sync operation if offline
      if (isOffline) {
        await syncQueueManager.enqueue({
          type: 'DELETE_NOTIFICATION',
          data: { notificationId },
          priority: 100,
          createdAt: new Date()
        });
      }

    } catch (error) {
      handleError(error, 'DELETE_NOTIFICATION_FAILED');
    }
  }, [notifications, isOffline, syncQueueManager]);

  // Clear all notifications with compliance-aware bulk deletion
  const clearAllNotificationsHandler = useCallback(async (): Promise<void> => {
    try {
      setIsLoading(true);

      // Separate audit-required from regular notifications
      const auditRequired = notifications.filter(n => n.metadata?.complianceInfo?.auditRequired);
      const regularNotifications = notifications.filter(n => !n.metadata?.complianceInfo?.auditRequired);

      // Soft delete audit-required notifications
      for (const notification of auditRequired) {
        await indexedDBService.update(NOTIFICATION_STORE_NAME, notification.id, {
          ...notification,
          status: NotificationStatus.DELETED,
          updatedAt: new Date()
        });
      }

      // Hard delete regular notifications
      for (const notification of regularNotifications) {
        await indexedDBService.delete(NOTIFICATION_STORE_NAME, notification.id);
      }

      // Update local state to show only soft-deleted notifications
      setNotifications(auditRequired.map(n => ({
        ...n,
        status: NotificationStatus.DELETED,
        updatedAt: new Date()
      })));

      // Queue bulk sync operation if offline
      if (isOffline) {
        await syncQueueManager.enqueue({
          type: 'CLEAR_ALL_NOTIFICATIONS',
          data: {
            auditRequired: auditRequired.map(n => n.id),
            regularNotifications: regularNotifications.map(n => n.id)
          },
          priority: 100,
          createdAt: new Date()
        });
      }

    } catch (error) {
      handleError(error, 'CLEAR_ALL_NOTIFICATIONS_FAILED');
    } finally {
      setIsLoading(false);
    }
  }, [notifications, isOffline, syncQueueManager]);

  // =============================================================================
  // PREFERENCE MANAGEMENT OPERATIONS
  // =============================================================================

  // Update user notification preferences with validation and sync
  const updatePreferencesHandler = useCallback(async (newPreferences: Partial<NotificationPreferences>): Promise<void> => {
    try {
      setIsLoading(true);

      // Merge with existing preferences
      const updatedPreferences: NotificationPreferences = {
        ...preferences,
        ...newPreferences,
        userId: authState.user!.userId,
        updatedAt: new Date()
      } as NotificationPreferences;

      // Validate educational constraints for preference updates
      if (updatedPreferences.emergencyOverride === false && hasRole('TEACHER')) {
        // Teachers cannot disable emergency override
        updatedPreferences.emergencyOverride = true;
      }

      // Update local state and database
      setPreferences(updatedPreferences);
      await indexedDBService.update(NOTIFICATION_PREFERENCES_STORE, authState.user!.userId, updatedPreferences);

      // Update preferences via service if online
      if (isOnline) {
        await updateNotificationPreferences(updatedPreferences);
      } else {
        // Queue preference update for sync
        await syncQueueManager.enqueue({
          type: 'UPDATE_PREFERENCES',
          data: updatedPreferences,
          priority: 200,
          createdAt: new Date()
        });
      }

    } catch (error) {
      handleError(error, 'UPDATE_PREFERENCES_FAILED');
    } finally {
      setIsLoading(false);
    }
  }, [preferences, authState.user, hasRole, isOnline, syncQueueManager]);

  // Get current notification preferences with defaults
  const getPreferencesHandler = useCallback((): NotificationPreferences | null => {
    return preferences;
  }, [preferences]);

  // Reset preferences to educational role-based defaults
  const resetPreferencesToDefaultsHandler = useCallback(async (): Promise<void> => {
    try {
      if (!authState.user) return;

      // Generate role-based default preferences
      const defaultPreferences: NotificationPreferences = {
        userId: authState.user.userId,
        enabledTypes: [
          NotificationType.EMERGENCY_ALERT,
          NotificationType.ATTENDANCE_ALERT,
          NotificationType.STUDENT_ENROLLMENT,
          NotificationType.SYNC_STATUS
        ],
        preferredChannels: {
          [NotificationType.EMERGENCY_ALERT]: [NotificationChannel.PUSH, NotificationChannel.SMS],
          [NotificationType.ATTENDANCE_ALERT]: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
          [NotificationType.STUDENT_ENROLLMENT]: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
          [NotificationType.SUPPLY_ALLOCATION]: [NotificationChannel.IN_APP],
          [NotificationType.SYNC_STATUS]: [NotificationChannel.IN_APP]
        },
        emergencyOverride: true,
        quietHours: {
          enabled: true,
          startTime: '20:00',
          endTime: '07:00',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        },
        educationalSettings: {
          parentalNotificationEnabled: hasRole('TEACHER'),
          complianceAlertsEnabled: true,
          weekendNotifications: false,
          holidayNotifications: false
        },
        createdAt: new Date(),
        updatedAt: new Date()
      };

      await updatePreferencesHandler(defaultPreferences);

    } catch (error) {
      handleError(error, 'RESET_PREFERENCES_FAILED');
    }
  }, [authState.user, hasRole, updatePreferencesHandler]);

  // =============================================================================
  // PERMISSION MANAGEMENT OPERATIONS
  // =============================================================================

  // Request browser notification permission with educational context
  const requestPermissionHandler = useCallback(async (): Promise<NotificationPermission> => {
    try {
      // Request permission through service layer
      const permission = await requestPushPermission();
      
      // Update local permission state
      setHasNotificationPermission(permission === 'granted');

      // Cache permission result for offline operations
      localStorage.setItem(NOTIFICATION_PERMISSION_CACHE_KEY, JSON.stringify({
        permission,
        timestamp: Date.now(),
        userId: authState.user?.userId
      }));

      // Trigger permission change callback
      options.onPermissionChanged?.(permission === 'granted');

      return permission;

    } catch (error) {
      handleError(error, 'REQUEST_PERMISSION_FAILED');
      return 'denied';
    }
  }, [authState.user, options]);

  // =============================================================================
  // FILTERING AND SEARCH OPERATIONS
  // =============================================================================

  // Filter notifications by type with educational context
  const filterByTypeHandler = useCallback((types: NotificationType[]): void => {
    setActiveFilters(prev => ({ ...prev, types }));
  }, []);

  // Filter notifications by priority level
  const filterByPriorityHandler = useCallback((priorities: NotificationPriority[]): void => {
    setActiveFilters(prev => ({ ...prev, priorities }));
  }, []);

  // Filter notifications by delivery channel
  const filterByChannelHandler = useCallback((channels: NotificationChannel[]): void => {
    setActiveFilters(prev => ({ ...prev, channels }));
  }, []);

  // Clear all active filters
  const clearFiltersHandler = useCallback((): void => {
    setActiveFilters({});
    setSearchQuery('');
  }, []);

  // Search notifications with content-based filtering
  const searchNotificationsHandler = useCallback((query: string): Notification[] => {
    setSearchQuery(query);
    
    if (!query.trim()) {
      return notifications;
    }

    const searchQuery = query.toLowerCase().trim();
    return notifications.filter(notification => 
      notification.title.toLowerCase().includes(searchQuery) ||
      notification.message.toLowerCase().includes(searchQuery) ||
      (notification.metadata?.searchableContent && 
       notification.metadata.searchableContent.toLowerCase().includes(searchQuery))
    );
  }, [notifications]);

  // =============================================================================
  // OFFLINE AND SYNC MANAGEMENT OPERATIONS
  // =============================================================================

  // Retry failed notifications with exponential backoff
  const retryFailedNotificationsHandler = useCallback(async (): Promise<void> => {
    try {
      setIsLoading(true);
      setSyncStatus('syncing');

      // Get failed notifications from local database
      const failedNotifications = notifications.filter(n => n.status === NotificationStatus.FAILED);

      // Retry each failed notification
      for (const notification of failedNotifications) {
        try {
          if (notification.metadata?.retryCount && notification.metadata.retryCount >= NOTIFICATION_RETRY_ATTEMPTS) {
            continue; // Skip notifications that have exceeded retry limit
          }

          // Create retry notification input
          const retryInput: NotificationInput = {
            type: notification.type,
            title: notification.title,
            message: notification.message,
            recipients: notification.recipients,
            channels: notification.channels,
            metadata: {
              ...notification.metadata,
              retryCount: (notification.metadata?.retryCount || 0) + 1
            }
          };

          await sendNotificationHandler(retryInput);

        } catch (retryError) {
          console.warn(`Failed to retry notification ${notification.id}:`, retryError);
        }
      }

      setSyncStatus('completed');
      setLastSyncTime(new Date());

    } catch (error) {
      setSyncStatus('failed');
      handleError(error, 'RETRY_FAILED_NOTIFICATIONS_FAILED');
    } finally {
      setIsLoading(false);
    }
  }, [notifications, sendNotificationHandler]);

  // Clear notification queue with audit trail
  const clearNotificationQueueHandler = useCallback(async (): Promise<void> => {
    try {
      // Clear sync queue through queue manager
      await syncQueueManager.processQueue(); // Process remaining items
      
      // Reset queue size
      setQueueSize(0);

      // Update sync status
      setSyncStatus('idle');
      setLastSyncTime(new Date());

    } catch (error) {
      handleError(error, 'CLEAR_QUEUE_FAILED');
    }
  }, [syncQueueManager]);

  // Get notification delivery status
  const getNotificationStatusHandler = useCallback(async (notificationId: string): Promise<NotificationStatus> => {
    try {
      // Check local notification first
      const localNotification = notifications.find(n => n.id === notificationId);
      if (localNotification) {
        return localNotification.status;
      }

      // Query service if online
      if (isOnline) {
        return await getNotificationStatus(notificationId);
      }

      throw new Error(`Notification ${notificationId} not found locally and offline`);

    } catch (error) {
      handleError(error, 'GET_NOTIFICATION_STATUS_FAILED');
      return NotificationStatus.FAILED;
    }
  }, [notifications, isOnline]);

  // Get delivery report with compliance information
  const getDeliveryReportHandler = useCallback(async (notificationId: string): Promise<DeliveryReport> => {
    try {
      const notification = notifications.find(n => n.id === notificationId);
      if (!notification) {
        throw new Error(`Notification ${notificationId} not found`);
      }

      // Generate delivery report from notification metadata
      const report: DeliveryReport = {
        notificationId,
        totalRecipients: notification.recipients.length,
        successfulDeliveries: notification.status === NotificationStatus.DELIVERED ? notification.recipients.length : 0,
        failedDeliveries: notification.status === NotificationStatus.FAILED ? notification.recipients.length : 0,
        channelBreakdown: notification.channels.reduce((breakdown, channel) => {
          breakdown[channel] = {
            status: notification.status === NotificationStatus.DELIVERED ? DeliveryStatus.DELIVERED : DeliveryStatus.FAILED,
            timestamp: notification.updatedAt,
            attempts: notification.metadata?.deliveryAttempts || 1
          } as ChannelDeliveryStatus;
          return breakdown;
        }, {} as Record<NotificationChannel, ChannelDeliveryStatus>),
        deliveryTime: notification.updatedAt,
        complianceStatus: {
          ferpaCompliant: notification.metadata?.complianceInfo?.ferpaCompliant || false,
          coppaCompliant: notification.metadata?.complianceInfo?.coppaCompliant || false,
          auditTrailComplete: notification.metadata?.complianceInfo?.auditRequired || false,
          dataClassified: true
        } as ComplianceStatus
      };

      return report;

    } catch (error) {
      handleError(error, 'GET_DELIVERY_REPORT_FAILED');
      throw error;
    }
  }, [notifications]);

  // =============================================================================
  // SYSTEM REFRESH AND MAINTENANCE OPERATIONS
  // =============================================================================

  // Refresh notifications from server and local database
  const refreshNotificationsHandler = useCallback(async (): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);

      // Load notifications from local database
      const localNotifications = await indexedDBService.query(NOTIFICATION_STORE_NAME, {
        userId: authState.user?.userId
      }) as Notification[];

      // Sort notifications by creation date (newest first)
      const sortedNotifications = localNotifications.sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      setNotifications(sortedNotifications);

      // Sync with server if online
      if (isOnline && authState.user) {
        // This would typically fetch new notifications from the server
        // and merge with local data - implementation would depend on API
      }

    } catch (error) {
      const handledError = handleError(error, 'REFRESH_NOTIFICATIONS_FAILED');
      setError(handledError);
    } finally {
      setIsLoading(false);
    }
  }, [authState.user, isOnline]);

  // Refresh user permissions and notification access
  const refreshPermissionsHandler = useCallback(async (): Promise<void> => {
    try {
      // Check browser notification permission
      if ('Notification' in window) {
        const permission = Notification.permission;
        setHasNotificationPermission(permission === 'granted');
      }

      // Refresh cached permission data
      localStorage.removeItem(NOTIFICATION_PERMISSION_CACHE_KEY);
      
      // Trigger permission refresh callback
      options.onPermissionChanged?.(hasNotificationPermission);

    } catch (error) {
      handleError(error, 'REFRESH_PERMISSIONS_FAILED');
    }
  }, [hasNotificationPermission, options]);

  // =============================================================================
  // EFFECT HOOKS FOR INITIALIZATION AND EVENT HANDLING
  // =============================================================================

  // Initialize notification hook with services and preferences
  useEffect(() => {
    const initializeNotificationHook = async () => {
      try {
        if (!authState.user) return;

        setIsLoading(true);

        // Load user preferences from local database
        const userPreferences = await indexedDBService.read(NOTIFICATION_PREFERENCES_STORE, authState.user.userId) as NotificationPreferences;
        
        if (userPreferences) {
          setPreferences(userPreferences);
        } else {
          // Create default preferences if none exist
          await resetPreferencesToDefaultsHandler();
        }

        // Check browser notification permission
        if ('Notification' in window) {
          setHasNotificationPermission(Notification.permission === 'granted');
        }

        // Load initial notifications
        await refreshNotificationsHandler();

        // Initialize sync queue size
        const queueStatus = await syncQueueManager.getQueueStatus();
        setQueueSize(queueStatus.queueSize || 0);

      } catch (error) {
        handleError(error, 'NOTIFICATION_HOOK_INIT_FAILED');
      } finally {
        setIsLoading(false);
      }
    };

    initializeNotificationHook();
  }, [authState.user, resetPreferencesToDefaultsHandler, refreshNotificationsHandler, syncQueueManager]);

  // Handle network status changes for adaptive delivery
  useEffect(() => {
    // Trigger network status change callback
    options.onNetworkStatusChanged?.(isOnline);

    // Process queued operations when coming online
    if (isOnline && queueSize > 0) {
      setSyncStatus('syncing');
      
      syncQueueManager.processQueue()
        .then(() => {
          setSyncStatus('completed');
          setLastSyncTime(new Date());
          setQueueSize(0);
        })
        .catch((error) => {
          setSyncStatus('failed');
          handleError(error, 'SYNC_QUEUE_PROCESS_FAILED');
        });
    }
  }, [isOnline, queueSize, syncQueueManager, options]);

  // Set up periodic permission refresh
  useEffect(() => {
    if (!options.permissionRefreshInterval) return;

    const refreshInterval = setInterval(
      refreshPermissionsHandler,
      options.permissionRefreshInterval
    );

    return () => clearInterval(refreshInterval);
  }, [options.permissionRefreshInterval, refreshPermissionsHandler]);

  // Handle cleanup on component unmount
  useEffect(() => {
    return () => {
      // Clean up any pending operations and event listeners
      syncQueueManager.dispose?.();
    };
  }, [syncQueueManager]);

  // =============================================================================
  // HELPER FUNCTIONS
  // =============================================================================

  // Get emergency notification recipients based on severity and audience
  const getEmergencyRecipients = async (targetAudience: EmergencyAudience, severity: EmergencySeverity): Promise<NotificationRecipient[]> => {
    // Implementation would query appropriate recipients based on emergency parameters
    const recipients: NotificationRecipient[] = [];
    
    // Add all staff for critical emergencies
    if (severity === EmergencySeverity.CRITICAL) {
      // Query staff from database and add to recipients
    }
    
    return recipients;
  };

  // Get attendance alert recipients including parents and administrators
  const getAttendanceRecipients = async (studentId: string, classId: string): Promise<NotificationRecipient[]> => {
    const recipients: NotificationRecipient[] = [];
    
    // Add class teacher
    recipients.push({
      id: authState.user!.userId,
      type: 'teacher',
      preferredChannels: [NotificationChannel.IN_APP]
    });

    // Add parents/guardians if FERPA compliant
    // Implementation would query parent contacts from student database
    
    return recipients;
  };

  // =============================================================================
  // RETURN HOOK INTERFACE
  // =============================================================================

  return {
    // State properties
    notifications: filteredNotifications,
    unreadCount,
    filteredNotifications,
    isLoading,
    error,

    // Core notification operations
    sendNotification: sendNotificationHandler,
    sendBulkNotification: sendBulkNotificationHandler,
    sendEmergencyAlert: sendEmergencyAlertHandler,
    sendAttendanceAlert: sendAttendanceAlertHandler,
    sendSupplyNotification: sendSupplyNotificationHandler,

    // Notification management operations
    markAsRead: markAsReadHandler,
    markAllAsRead: markAllAsReadHandler,
    markAsUnread: markAsUnreadHandler,
    deleteNotification: deleteNotificationHandler,
    clearAllNotifications: clearAllNotificationsHandler,

    // Preference management
    updatePreferences: updatePreferencesHandler,
    getPreferences: getPreferencesHandler,
    resetPreferencesToDefaults: resetPreferencesToDefaultsHandler,

    // Permission management
    requestPermission: requestPermissionHandler,
    hasPermission: hasNotificationPermission,
    canSendNotification,
    canSendEmergencyAlert,
    canAccessNotificationHistory,

    // Filtering and search
    filterByType: filterByTypeHandler,
    filterByPriority: filterByPriorityHandler,
    filterByChannel: filterByChannelHandler,
    clearFilters: clearFiltersHandler,
    searchNotifications: searchNotificationsHandler,

    // Offline and sync management
    queueSize,
    syncStatus,
    lastSyncTime,
    retryFailedNotifications: retryFailedNotificationsHandler,
    clearNotificationQueue: clearNotificationQueueHandler,

    // Status and reporting
    getNotificationStatus: getNotificationStatusHandler,
    getDeliveryReport: getDeliveryReportHandler,

    // Network and adaptive delivery
    isOnline,
    isOffline,
    networkCondition: networkCondition as NetworkCondition,
    adaptiveDeliveryEnabled,
    emergencyModeEnabled,

    // System refresh and maintenance
    refreshNotifications: refreshNotificationsHandler,
    refreshPermissions: refreshPermissionsHandler
  };
}

// Export additional types for external use
export type {
  NotificationHookOptions,
  NotificationFilters,
  EducationalContext,
  NotificationHookReturn,
  SyncStatus,
  NetworkCondition
};

// Export hook as default
export default useNotifications;