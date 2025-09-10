/**
 * Comprehensive Redux Toolkit slice for notification state management in the School Management System PWA.
 * 
 * Orchestrates multi-channel educational communication (email, SMS, push, in-app) with offline-first architecture,
 * role-based access control, FERPA/COPPA compliance, and seamless integration with notification services.
 * Manages notification delivery, preferences, queuing, emergency alerts, and educational stakeholder communication
 * with background synchronization and conflict resolution for uninterrupted school operations.
 * 
 * Features:
 * - Multi-channel notification delivery with priority-based routing
 * - Offline-first queuing with background synchronization
 * - RBAC enforcement with educational role permissions
 * - FERPA/COPPA compliant audit logging and data protection
 * - Emergency alert system with immediate delivery
 * - Bulk notification processing with batch optimization
 * - Comprehensive notification filtering and search
 * - Real-time notification status tracking
 * - Educational context-aware notification management
 * - Conflict resolution for offline-online transitions
 * 
 * @fileoverview Redux notification slice for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// External imports - Redux Toolkit v1.9.5
import { 
  createSlice, 
  createAsyncThunk, 
  PayloadAction, 
  createSelector 
} from '@reduxjs/toolkit';

// Internal type imports - Notification system types
import {
  Notification,
  NotificationType,
  NotificationPriority,
  NotificationStatus,
  NotificationChannel,
  NotificationPreferences,
  NotificationQueue,
  NotificationFilter,
  NotificationSender,
  NotificationRecipient,
  NotificationContent,
  NotificationMetadata,
  NotificationDelivery,
  EducationalNotificationContext,
  NotificationCompliance,
  RecipientType,
  DeliveryStatus,
  NotificationSource,
  EducationalEventType,
  EducationalSeverity,
  ImpactScope,
  QueueStatus,
  NotificationFrequency
} from '../../types/notification';

// Synchronization types for offline-first operations
import { 
  SyncStatus, 
  NetworkCondition,
  SyncOperation,
  SyncResult,
  ConflictResolution
} from '../../types/sync';

// Authentication types for RBAC integration
import { 
  AuthUser, 
  UserRole, 
  Permission, 
  AuditAction,
  ComplianceLevel 
} from '../../types/auth';

// Core services for notification operations
import { ErrorHandler } from '../../utils/errorHandling';
import { NotificationService } from '../../services/notification/notificationService';
import { IndexedDBService } from '../../services/database/indexedDBService';

// Global configuration constants for notification slice
const INITIAL_NOTIFICATION_STATE = {
  notifications: [],
  filteredNotifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,
  preferences: null,
  syncStatus: 'idle' as SyncStatus,
  queuedNotifications: [],
  lastSyncTime: null,
  networkStatus: 'offline' as NetworkCondition,
  filters: {
    types: [],
    priorities: [],
    channels: [],
    statuses: [],
    senders: [],
    recipients: [],
    searchText: '',
    dateRange: null,
    schoolIds: []
  },
  permissions: {
    canSend: false,
    canSendEmergency: false,
    canAccessHistory: false,
    canManagePreferences: false,
    canViewAllNotifications: false
  }
};

const NOTIFICATION_SLICE_NAME = 'notifications';
const MAX_NOTIFICATIONS_IN_STATE = 1000;
const NOTIFICATION_CACHE_TTL = 300000; // 5 minutes cache TTL
const EMERGENCY_NOTIFICATION_TIMEOUT = 30000; // 30 seconds emergency timeout
const NOTIFICATION_RETRY_ATTEMPTS = 3;
const BULK_NOTIFICATION_BATCH_SIZE = 50;

/**
 * Notification state interface defining the complete structure for educational notification management
 * with offline capabilities, filtering, permissions, and synchronization status.
 */
export interface NotificationState {
  notifications: Notification[]; // All loaded notifications
  filteredNotifications: Notification[]; // Filtered notifications based on current filters
  unreadCount: number; // Count of unread notifications
  isLoading: boolean; // Loading state for notification operations
  error: string | null; // Last error message
  preferences: NotificationPreferences | null; // User notification preferences
  permissions: NotificationPermissions; // User notification permissions
  filters: NotificationFilter; // Current filter settings
  syncStatus: SyncStatus; // Synchronization status
  queuedNotifications: Notification[]; // Notifications queued for offline delivery
  lastSyncTime: number | null; // Last successful synchronization timestamp
  networkStatus: NetworkCondition; // Current network connectivity status
}

/**
 * Notification permission interface for role-based access control in educational context
 * with granular permission management for different notification operations.
 */
export interface NotificationPermissions {
  canSend: boolean; // Permission to send notifications
  canSendEmergency: boolean; // Permission to send emergency alerts
  canAccessHistory: boolean; // Permission to access notification history
  canManagePreferences: boolean; // Permission to manage notification preferences
  canViewAllNotifications: boolean; // Permission to view all notifications (admin)
}

/**
 * Notification input interface for creating new notifications with validation and educational context
 * supporting comprehensive notification creation with compliance requirements.
 */
export interface NotificationInput {
  title: string; // Notification title
  message: string; // Notification message
  type: NotificationType; // Educational notification type
  priority: NotificationPriority; // Notification priority level
  channels: NotificationChannel[]; // Delivery channels
  recipients: NotificationRecipient[]; // Target recipients
  content?: Partial<NotificationContent>; // Optional rich content
  educationalContext?: Partial<EducationalNotificationContext>; // Educational context
  scheduledAt?: number; // Optional scheduled delivery timestamp
  expiresAt?: number; // Optional expiration timestamp
}

/**
 * Emergency alert input interface for critical educational communications with enhanced
 * urgency and immediate delivery requirements.
 */
export interface EmergencyAlertInput {
  title: string; // Emergency alert title
  message: string; // Emergency alert message
  severity: EducationalSeverity; // Emergency severity level
  impactScope: ImpactScope; // Scope of emergency impact
  targetAudience: RecipientType[]; // Target audience types
  channels: NotificationChannel[]; // Emergency delivery channels
  schoolIds: string[]; // Schools affected by emergency
  requiresConfirmation: boolean; // Whether recipients must confirm receipt
}

/**
 * Notification result interface for tracking delivery status and providing feedback
 * on notification operations with comprehensive delivery information.
 */
export interface NotificationResult {
  notificationId: string; // Created notification ID
  status: NotificationStatus; // Delivery status
  deliveryDetails: Record<string, DeliveryStatus>; // Channel-specific delivery status
  queuedForOffline: boolean; // Whether notification was queued for offline delivery
  estimatedDelivery?: number; // Estimated delivery timestamp
  error?: string; // Error message if delivery failed
}

/**
 * Notification load options interface for configuring notification retrieval with filtering,
 * pagination, and educational context for role-based access control.
 */
export interface NotificationLoadOptions {
  filters?: Partial<NotificationFilter>; // Optional filters to apply
  limit?: number; // Maximum number of notifications to load
  offset?: number; // Pagination offset
  includeRead?: boolean; // Whether to include read notifications
  educationalContext?: string; // Educational context filter
}

/**
 * Async thunk for sending individual notifications with educational compliance validation,
 * role-based access control, multi-channel delivery, and offline queuing for seamless
 * notification delivery in school management environments.
 */
export const sendNotificationAsync = createAsyncThunk<
  NotificationResult,
  NotificationInput,
  {
    state: { notifications: NotificationState; auth: { user: AuthUser | null } };
    rejectValue: string;
  }
>(
  'notifications/send',
  async (notificationData: NotificationInput, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      const currentUser = state.auth.user;

      // Validate user permissions for notification type and recipients using RBAC validation
      if (!currentUser) {
        return rejectWithValue('User not authenticated');
      }

      const hasPermission = await validateNotificationPermissions(
        currentUser.role,
        notificationData.type,
        notificationData.recipients
      );

      if (!hasPermission) {
        await ErrorHandler.handleError(new Error('Insufficient permissions'), {
          operation: 'sendNotification',
          userId: currentUser.id,
          notificationType: notificationData.type
        });
        return rejectWithValue('Insufficient permissions to send this notification');
      }

      // Perform FERPA and COPPA compliance checks for educational data and student information
      const complianceCheck = await validateEducationalCompliance(notificationData, currentUser);
      if (!complianceCheck.isCompliant) {
        return rejectWithValue(`Compliance violation: ${complianceCheck.violations.join(', ')}`);
      }

      // Check network status and determine delivery strategy (immediate or queue for offline)
      const networkStatus = state.notifications.networkStatus;
      const isOffline = networkStatus === NetworkCondition.OFFLINE;

      // Initialize notification service with educational context and multi-channel configuration
      const notificationService = new NotificationService();

      // Create notification object with complete metadata
      const notification: Notification = {
        notificationId: generateNotificationId(),
        title: notificationData.title,
        message: notificationData.message,
        type: notificationData.type,
        priority: notificationData.priority,
        channel: notificationData.channels[0], // Primary channel
        status: isOffline ? NotificationStatus.QUEUED : NotificationStatus.DRAFT,
        sender: {
          userId: currentUser.id,
          role: currentUser.role,
          name: `${currentUser.firstName} ${currentUser.lastName}`,
          email: currentUser.email,
          schoolId: currentUser.schoolId,
          department: null,
          isSystemGenerated: false
        },
        recipients: notificationData.recipients,
        content: {
          template: null,
          subject: notificationData.title,
          body: notificationData.message,
          htmlBody: null,
          shortText: null,
          actionButtons: [],
          attachments: [],
          variables: {},
          localization: null
        },
        metadata: {
          tags: [],
          category: notificationData.type,
          source: NotificationSource.USER_INITIATED,
          trackingId: null,
          relatedEntityType: null,
          relatedEntityId: null,
          campaignId: null,
          expiresAt: notificationData.expiresAt || null,
          retryCount: 0,
          maxRetries: NOTIFICATION_RETRY_ATTEMPTS
        },
        delivery: {
          scheduledAt: notificationData.scheduledAt || null,
          sentAt: null,
          deliveredAt: null,
          readAt: null,
          attempts: [],
          deliveryMethod: notificationData.channels[0],
          deliveryProvider: null,
          failureReason: null,
          isOfflineQueued: isOffline
        },
        educationalContext: notificationData.educationalContext || {
          schoolId: currentUser.schoolId,
          academicYear: getCurrentAcademicYear(),
          semester: null,
          relatedStudents: [],
          relatedClasses: [],
          relatedStaff: [],
          eventType: EducationalEventType.ADMINISTRATIVE_NOTICE,
          severity: EducationalSeverity.INFORMATIONAL,
          impactScope: ImpactScope.INDIVIDUAL_STUDENT,
          requiresResponse: false
        },
        compliance: {
          ferpaCompliant: complianceCheck.ferpaCompliant,
          coppaCompliant: complianceCheck.coppaCompliant,
          parentalConsentRequired: complianceCheck.parentalConsentRequired,
          consentRecords: complianceCheck.consentRecords,
          dataClassification: 'EDUCATIONAL',
          retentionPeriod: 365,
          encryptionRequired: true,
          auditTrail: `notification-${Date.now()}`
        },
        createdAt: Date.now(),
        updatedAt: Date.now(),
        syncStatus: isOffline ? 'pending' : 'synced'
      };

      // Process notification through service layer with error handling and retry logic
      let deliveryResult: NotificationResult;

      if (isOffline) {
        // Handle offline scenarios by queuing notification for background synchronization
        const indexedDBService = IndexedDBService.getInstance();
        await indexedDBService.create('notifications', notification, {
          userId: currentUser.id,
          encryptSensitive: true
        });

        deliveryResult = {
          notificationId: notification.notificationId,
          status: NotificationStatus.QUEUED,
          deliveryDetails: {},
          queuedForOffline: true,
          estimatedDelivery: Date.now() + 60000 // Estimate 1 minute when back online
        };
      } else {
        // Process immediate delivery when online
        deliveryResult = await notificationService.send(notification);
        
        // Update notification status based on delivery result
        notification.status = deliveryResult.status;
        notification.delivery.sentAt = Date.now();
        notification.updatedAt = Date.now();
      }

      // Update notification state with delivery status and tracking information
      return deliveryResult;

    } catch (error) {
      // Comprehensive error handling with educational context
      await ErrorHandler.handleError(error as Error, {
        operation: 'sendNotification',
        notificationType: notificationData.type,
        recipientCount: notificationData.recipients.length,
        priority: notificationData.priority
      });

      return rejectWithValue(
        error instanceof Error ? error.message : 'Unknown error occurred while sending notification'
      );
    }
  }
);

/**
 * Async thunk for sending bulk notifications with batch processing, educational compliance validation,
 * priority-based delivery, and comprehensive error handling for school-wide communication campaigns.
 */
export const sendBulkNotificationAsync = createAsyncThunk<
  NotificationResult[],
  NotificationInput[],
  {
    state: { notifications: NotificationState; auth: { user: AuthUser | null } };
    rejectValue: string;
  }
>(
  'notifications/sendBulk',
  async (notifications: NotificationInput[], { getState, rejectWithValue }) => {
    try {
      const state = getState();
      const currentUser = state.auth.user;

      if (!currentUser) {
        return rejectWithValue('User not authenticated');
      }

      // Validate bulk notification permissions and educational compliance for all notifications
      const bulkPermissionCheck = await validateBulkNotificationPermissions(
        currentUser.role,
        notifications
      );

      if (!bulkPermissionCheck.isValid) {
        return rejectWithValue(`Bulk notification permission denied: ${bulkPermissionCheck.reason}`);
      }

      // Organize notifications by priority and delivery urgency for optimal processing
      const sortedNotifications = notifications.sort((a, b) => {
        const priorityOrder = {
          [NotificationPriority.EMERGENCY]: 1,
          [NotificationPriority.CRITICAL]: 2,
          [NotificationPriority.HIGH]: 3,
          [NotificationPriority.NORMAL]: 4,
          [NotificationPriority.LOW]: 5
        };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      });

      // Check network status and determine bulk delivery strategy with offline handling
      const networkStatus = state.notifications.networkStatus;
      const isOffline = networkStatus === NetworkCondition.OFFLINE;

      const notificationService = new NotificationService();
      const results: NotificationResult[] = [];

      // Process notifications in batches using notification service bulk capabilities
      const batchSize = BULK_NOTIFICATION_BATCH_SIZE;
      for (let i = 0; i < sortedNotifications.length; i += batchSize) {
        const batch = sortedNotifications.slice(i, i + batchSize);
        
        try {
          // Track individual notification delivery status and aggregate results
          const batchResults = await notificationService.sendBatch(
            batch.map(input => createNotificationFromInput(input, currentUser))
          );
          results.push(...batchResults);
        } catch (batchError) {
          // Handle partial failures with detailed error reporting and retry mechanisms
          console.error(`Batch ${i / batchSize + 1} failed:`, batchError);
          
          // Process individually for better error tracking
          for (const input of batch) {
            try {
              const notification = createNotificationFromInput(input, currentUser);
              if (isOffline) {
                // Update state with bulk delivery results and queue failed notifications for retry
                await queueNotificationForOffline(notification);
                results.push({
                  notificationId: notification.notificationId,
                  status: NotificationStatus.QUEUED,
                  deliveryDetails: {},
                  queuedForOffline: true
                });
              } else {
                const result = await notificationService.send(notification);
                results.push(result);
              }
            } catch (individualError) {
              results.push({
                notificationId: generateNotificationId(),
                status: NotificationStatus.FAILED,
                deliveryDetails: {},
                queuedForOffline: false,
                error: individualError instanceof Error ? individualError.message : 'Unknown error'
              });
            }
          }
        }
      }

      // Return comprehensive bulk delivery results with individual notification tracking
      return results;

    } catch (error) {
      await ErrorHandler.handleError(error as Error, {
        operation: 'sendBulkNotification',
        notificationCount: notifications.length
      });

      return rejectWithValue(
        error instanceof Error ? error.message : 'Unknown error occurred during bulk notification'
      );
    }
  }
);

/**
 * Async thunk for sending emergency notifications with highest priority delivery, immediate
 * multi-channel broadcasting, educational safety compliance, and bypass of normal permission
 * restrictions for critical school safety communications.
 */
export const sendEmergencyAlertAsync = createAsyncThunk<
  NotificationResult,
  EmergencyAlertInput,
  {
    state: { notifications: NotificationState; auth: { user: AuthUser | null } };
    rejectValue: string;
  }
>(
  'notifications/sendEmergency',
  async (alertData: EmergencyAlertInput, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      const currentUser = state.auth.user;

      if (!currentUser) {
        return rejectWithValue('User not authenticated');
      }

      // Validate emergency alert permissions and educational safety authorization levels
      const emergencyPermission = await validateEmergencyPermissions(currentUser.role, alertData.severity);
      if (!emergencyPermission) {
        return rejectWithValue('Insufficient permissions for emergency alert');
      }

      // Bypass normal notification preferences for emergency override delivery
      const emergencyRecipients = await determineEmergencyRecipients(
        alertData.targetAudience,
        alertData.schoolIds,
        alertData.impactScope
      );

      // Determine target audience based on emergency severity and school safety protocols
      const notification: Notification = {
        notificationId: generateNotificationId(),
        title: `🚨 EMERGENCY: ${alertData.title}`,
        message: alertData.message,
        type: NotificationType.EMERGENCY_ALERT,
        priority: NotificationPriority.EMERGENCY,
        channel: NotificationChannel.PUSH, // Primary emergency channel
        status: NotificationStatus.SENDING,
        sender: {
          userId: currentUser.id,
          role: currentUser.role,
          name: `${currentUser.firstName} ${currentUser.lastName}`,
          email: currentUser.email,
          schoolId: currentUser.schoolId,
          department: 'Emergency Response',
          isSystemGenerated: false
        },
        recipients: emergencyRecipients,
        content: {
          template: null,
          subject: `EMERGENCY ALERT: ${alertData.title}`,
          body: alertData.message,
          htmlBody: `<h1 style="color: red;">🚨 EMERGENCY ALERT</h1><p>${alertData.message}</p>`,
          shortText: `EMERGENCY: ${alertData.message.substring(0, 100)}...`,
          actionButtons: alertData.requiresConfirmation ? [{
            actionId: 'confirm-receipt',
            label: 'Confirm Receipt',
            type: 'confirm' as any,
            url: null,
            icon: 'check',
            isPrimary: true,
            requiresAuth: false,
            educationalPermission: null
          }] : [],
          attachments: [],
          variables: {},
          localization: null
        },
        metadata: {
          tags: ['emergency', 'safety', alertData.severity],
          category: 'emergency',
          source: NotificationSource.EMERGENCY_SYSTEM,
          trackingId: `emergency-${Date.now()}`,
          relatedEntityType: 'emergency_alert',
          relatedEntityId: null,
          campaignId: null,
          expiresAt: Date.now() + (24 * 60 * 60 * 1000), // 24 hours expiry
          retryCount: 0,
          maxRetries: 5 // More retries for emergency alerts
        },
        delivery: {
          scheduledAt: null,
          sentAt: null,
          deliveredAt: null,
          readAt: null,
          attempts: [],
          deliveryMethod: NotificationChannel.PUSH,
          deliveryProvider: null,
          failureReason: null,
          isOfflineQueued: false
        },
        educationalContext: {
          schoolId: alertData.schoolIds[0] || currentUser.schoolId,
          academicYear: getCurrentAcademicYear(),
          semester: null,
          relatedStudents: [],
          relatedClasses: [],
          relatedStaff: [],
          eventType: EducationalEventType.EMERGENCY_LOCKDOWN,
          severity: alertData.severity,
          impactScope: alertData.impactScope,
          requiresResponse: alertData.requiresConfirmation
        },
        compliance: {
          ferpaCompliant: true,
          coppaCompliant: true,
          parentalConsentRequired: false, // Emergency override
          consentRecords: [],
          dataClassification: 'EMERGENCY',
          retentionPeriod: 2555, // 7 years for emergency records
          encryptionRequired: true,
          auditTrail: `emergency-${Date.now()}`
        },
        createdAt: Date.now(),
        updatedAt: Date.now(),
        syncStatus: 'synced'
      };

      // Initiate immediate multi-channel delivery with highest priority processing
      const notificationService = new NotificationService();
      const result = await Promise.race([
        notificationService.send(notification),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Emergency notification timeout')), EMERGENCY_NOTIFICATION_TIMEOUT)
        )
      ]);

      // Monitor delivery status in real-time with immediate feedback and confirmation
      notification.status = result.status;
      notification.delivery.sentAt = Date.now();

      // Log emergency notification for educational compliance and safety audit requirements
      await logEmergencyNotification(notification, currentUser);

      // Return emergency delivery confirmation with comprehensive channel delivery status
      return result;

    } catch (error) {
      await ErrorHandler.handleError(error as Error, {
        operation: 'sendEmergencyAlert',
        severity: alertData.severity,
        impactScope: alertData.impactScope,
        schoolCount: alertData.schoolIds.length
      });

      return rejectWithValue(
        error instanceof Error ? error.message : 'Emergency alert failed'
      );
    }
  }
);

/**
 * Async thunk for loading notifications from local storage and remote sources with intelligent
 * caching, offline-first data retrieval, educational filtering, and role-based access control
 * for comprehensive notification history management.
 */
export const loadNotificationsAsync = createAsyncThunk<
  Notification[],
  NotificationLoadOptions,
  {
    state: { notifications: NotificationState; auth: { user: AuthUser | null } };
    rejectValue: string;
  }
>(
  'notifications/load',
  async (options: NotificationLoadOptions = {}, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      const currentUser = state.auth.user;

      if (!currentUser) {
        return rejectWithValue('User not authenticated');
      }

      // Load notifications from IndexedDB with role-based filtering and educational context
      const indexedDBService = IndexedDBService.getInstance();
      
      // Apply user permissions and access control for notification visibility
      const canViewAll = await hasPermission(currentUser.role, 'notifications', PermissionAction.READ);
      const userFilters = canViewAll ? {} : { recipients: [currentUser.id] };

      // Check network status and attempt remote notification synchronization if available
      const networkStatus = state.notifications.networkStatus;
      const shouldSyncRemote = networkStatus === NetworkCondition.ONLINE && 
                              (Date.now() - (state.notifications.lastSyncTime || 0)) > NOTIFICATION_CACHE_TTL;

      let notifications: Notification[] = [];

      // Load from local IndexedDB first (offline-first approach)
      notifications = await indexedDBService.getAll<Notification>('notifications', {
        filters: [
          ...Object.entries(userFilters).map(([field, value]) => ({
            field,
            value,
            operator: 'equals'
          })),
          ...(options.filters?.types ? [{
            field: 'type',
            value: options.filters.types,
            operator: 'in'
          }] : []),
          ...(options.filters?.priorities ? [{
            field: 'priority',
            value: options.filters.priorities,
            operator: 'in'
          }] : [])
        ],
        sort: [{ field: 'createdAt', direction: 'desc' }],
        pagination: { 
          offset: options.offset || 0, 
          limit: options.limit || MAX_NOTIFICATIONS_IN_STATE 
        },
        userRole: currentUser.role,
        userId: currentUser.id
      });

      // Merge local and remote notifications with conflict resolution and deduplication
      if (shouldSyncRemote) {
        try {
          const remoteNotifications = await fetchRemoteNotifications(currentUser, options);
          notifications = mergeNotificationsWithConflictResolution(notifications, remoteNotifications);
        } catch (syncError) {
          console.warn('Remote sync failed, using local data:', syncError);
        }
      }

      // Apply user-defined filters and search criteria with educational categorization
      const filteredNotifications = applyNotificationFilters(
        notifications,
        state.notifications.filters,
        currentUser
      );

      // Sort notifications by priority, timestamp, and educational relevance
      const sortedNotifications = sortNotificationsByRelevance(filteredNotifications, currentUser);

      // Return processed notification array with comprehensive educational metadata
      return sortedNotifications;

    } catch (error) {
      await ErrorHandler.handleError(error as Error, {
        operation: 'loadNotifications',
        userRole: currentUser?.role
      });

      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to load notifications'
      );
    }
  }
);

/**
 * Async thunk for updating user notification preferences with educational role validation,
 * institutional policy compliance, FERPA/COPPA considerations, and seamless preference
 * synchronization across devices.
 */
export const updateNotificationPreferencesAsync = createAsyncThunk<
  NotificationPreferences,
  Partial<NotificationPreferences>,
  {
    state: { notifications: NotificationState; auth: { user: AuthUser | null } };
    rejectValue: string;
  }
>(
  'notifications/updatePreferences',
  async (preferences: Partial<NotificationPreferences>, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      const currentUser = state.auth.user;

      if (!currentUser) {
        return rejectWithValue('User not authenticated');
      }

      // Validate preference updates against educational role permissions and institutional policies
      const preferenceValidation = await validatePreferenceUpdates(
        preferences,
        currentUser.role,
        state.notifications.preferences
      );

      if (!preferenceValidation.isValid) {
        return rejectWithValue(`Invalid preference update: ${preferenceValidation.errors.join(', ')}`);
      }

      // Check FERPA and COPPA compliance for preference changes affecting student communications
      const complianceCheck = await validatePreferenceCompliance(preferences, currentUser);
      if (!complianceCheck.isCompliant) {
        return rejectWithValue(`Compliance violation: ${complianceCheck.violations.join(', ')}`);
      }

      // Merge with existing preferences
      const currentPreferences = state.notifications.preferences || getDefaultPreferences(currentUser);
      const updatedPreferences: NotificationPreferences = {
        ...currentPreferences,
        ...preferences,
        userId: currentUser.id,
        updatedAt: Date.now()
      };

      // Update local preference storage with educational context and validation
      const indexedDBService = IndexedDBService.getInstance();
      await indexedDBService.update('user_preferences', currentUser.id, {
        notificationPreferences: updatedPreferences
      }, {
        userId: currentUser.id,
        userRole: currentUser.role
      });

      // Synchronize preferences with remote storage for multi-device consistency
      if (state.notifications.networkStatus === NetworkCondition.ONLINE) {
        try {
          await synchronizePreferencesRemote(updatedPreferences, currentUser);
        } catch (syncError) {
          console.warn('Preference sync to remote failed:', syncError);
          // Continue with local update, will sync later
        }
      }

      // Log preference changes for educational audit and compliance requirements
      await logPreferenceChange(currentUser, preferences, updatedPreferences);

      // Return updated preferences with validation status and educational compliance confirmation
      return updatedPreferences;

    } catch (error) {
      await ErrorHandler.handleError(error as Error, {
        operation: 'updateNotificationPreferences',
        userId: currentUser?.id
      });

      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to update notification preferences'
      );
    }
  }
);

/**
 * Async thunk for marking notifications as read with educational audit logging, state
 * synchronization, and comprehensive tracking for compliance and user interaction analytics.
 */
export const markNotificationAsReadAsync = createAsyncThunk<
  void,
  string,
  {
    state: { notifications: NotificationState; auth: { user: AuthUser | null } };
    rejectValue: string;
  }
>(
  'notifications/markAsRead',
  async (notificationId: string, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      const currentUser = state.auth.user;

      if (!currentUser) {
        return rejectWithValue('User not authenticated');
      }

      // Validate notification access permissions for the requesting user
      const notification = state.notifications.notifications.find(n => n.notificationId === notificationId);
      if (!notification) {
        return rejectWithValue('Notification not found');
      }

      const hasAccess = await validateNotificationAccess(notification, currentUser);
      if (!hasAccess) {
        return rejectWithValue('Insufficient permissions to mark notification as read');
      }

      // Update notification read status in local IndexedDB storage
      const indexedDBService = IndexedDBService.getInstance();
      await indexedDBService.update('notifications', notificationId, {
        status: NotificationStatus.READ,
        delivery: {
          ...notification.delivery,
          readAt: Date.now()
        },
        updatedAt: Date.now(),
        syncStatus: 'pending'
      }, {
        userId: currentUser.id,
        userRole: currentUser.role
      });

      // Log read action for educational audit trail and compliance tracking
      await logNotificationInteraction(notification, currentUser, 'READ');

      // Queue read status update for background synchronization when online
      if (state.notifications.networkStatus === NetworkCondition.ONLINE) {
        try {
          await synchronizeReadStatus(notificationId, currentUser);
        } catch (syncError) {
          console.warn('Read status sync failed, will retry later:', syncError);
        }
      }

      // Handle offline scenarios with local state updates and sync queue management - handled by reducers

    } catch (error) {
      await ErrorHandler.handleError(error as Error, {
        operation: 'markNotificationAsRead',
        notificationId,
        userId: currentUser?.id
      });

      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to mark notification as read'
      );
    }
  }
);

/**
 * Async thunk for deleting notifications with educational audit requirements, role-based
 * deletion permissions, comprehensive logging, and state cleanup for proper notification
 * lifecycle management.
 */
export const deleteNotificationAsync = createAsyncThunk<
  void,
  string,
  {
    state: { notifications: NotificationState; auth: { user: AuthUser | null } };
    rejectValue: string;
  }
>(
  'notifications/delete',
  async (notificationId: string, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      const currentUser = state.auth.user;

      if (!currentUser) {
        return rejectWithValue('User not authenticated');
      }

      // Validate deletion permissions based on user role and notification ownership
      const notification = state.notifications.notifications.find(n => n.notificationId === notificationId);
      if (!notification) {
        return rejectWithValue('Notification not found');
      }

      const canDelete = await validateDeletionPermissions(notification, currentUser);
      if (!canDelete) {
        return rejectWithValue('Insufficient permissions to delete notification');
      }

      // Check educational compliance requirements for notification retention policies
      const retentionCheck = await checkNotificationRetentionPolicy(notification);
      if (!retentionCheck.canDelete) {
        return rejectWithValue(`Cannot delete: ${retentionCheck.reason}`);
      }

      // Remove notification from local IndexedDB storage with audit trail creation
      const indexedDBService = IndexedDBService.getInstance();
      await indexedDBService.delete('notifications', notificationId, {
        userId: currentUser.id,
        userRole: currentUser.role,
        softDelete: shouldUseSoftDelete(notification)
      });

      // Log deletion action for educational audit and compliance tracking
      await logNotificationDeletion(notification, currentUser);

      // Queue deletion operation for background synchronization with remote storage
      if (state.notifications.networkStatus === NetworkCondition.ONLINE) {
        try {
          await synchronizeNotificationDeletion(notificationId, currentUser);
        } catch (syncError) {
          console.warn('Deletion sync failed, will retry later:', syncError);
        }
      }

      // Clean up related notification data and update unread count calculations - handled by reducers

    } catch (error) {
      await ErrorHandler.handleError(error as Error, {
        operation: 'deleteNotification',
        notificationId,
        userId: currentUser?.id
      });

      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to delete notification'
      );
    }
  }
);

/**
 * Async thunk for synchronizing notifications with remote storage including conflict resolution,
 * educational compliance validation, offline queue processing, and comprehensive state reconciliation.
 */
export const syncNotificationsAsync = createAsyncThunk<
  SyncResult,
  boolean | undefined,
  {
    state: { notifications: NotificationState; auth: { user: AuthUser | null } };
    rejectValue: string;
  }
>(
  'notifications/sync',
  async (forceSync: boolean = false, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      const currentUser = state.auth.user;

      if (!currentUser) {
        return rejectWithValue('User not authenticated');
      }

      // Check network status and synchronization requirements for educational data
      const networkStatus = state.notifications.networkStatus;
      if (networkStatus === NetworkCondition.OFFLINE && !forceSync) {
        return rejectWithValue('Cannot sync while offline');
      }

      const indexedDBService = IndexedDBService.getInstance();
      const notificationService = new NotificationService();

      // Process offline notification queue with priority-based delivery ordering
      const queuedNotifications = state.notifications.queuedNotifications.sort((a, b) => {
        const priorityOrder = {
          [NotificationPriority.EMERGENCY]: 1,
          [NotificationPriority.CRITICAL]: 2,
          [NotificationPriority.HIGH]: 3,
          [NotificationPriority.NORMAL]: 4,
          [NotificationPriority.LOW]: 5
        };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      });

      let processedCount = 0;
      let successCount = 0;
      let failureCount = 0;
      const conflicts: any[] = [];

      // Process queued notifications
      for (const queuedNotification of queuedNotifications) {
        try {
          processedCount++;

          // Validate educational compliance for all synchronized notifications
          const complianceCheck = await validateNotificationCompliance(queuedNotification);
          if (!complianceCheck.isCompliant) {
            console.warn(`Skipping non-compliant notification: ${queuedNotification.notificationId}`);
            failureCount++;
            continue;
          }

          // Send queued notification
          const result = await notificationService.send(queuedNotification);
          
          if (result.status === NotificationStatus.SENT || result.status === NotificationStatus.DELIVERED) {
            successCount++;
            
            // Update local notification status
            await indexedDBService.update('notifications', queuedNotification.notificationId, {
              status: result.status,
              delivery: {
                ...queuedNotification.delivery,
                sentAt: Date.now()
              },
              syncStatus: 'synced',
              updatedAt: Date.now()
            });
          } else {
            failureCount++;
          }
        } catch (error) {
          failureCount++;
          console.error(`Failed to sync notification ${queuedNotification.notificationId}:`, error);
        }
      }

      // Synchronize local notifications with remote storage using conflict resolution
      const localNotifications = await indexedDBService.getAll<Notification>('notifications', {
        filters: [{ field: 'syncStatus', value: 'pending', operator: 'equals' }],
        userRole: currentUser.role,
        userId: currentUser.id
      });

      // Merge remote notifications with local state using intelligent conflict resolution
      for (const localNotification of localNotifications) {
        try {
          const remoteResult = await synchronizeNotificationRemote(localNotification, currentUser);
          if (remoteResult.hasConflict) {
            conflicts.push({
              notificationId: localNotification.notificationId,
              conflictType: 'data_conflict',
              resolution: remoteResult.resolution
            });
          }
          successCount++;
        } catch (error) {
          failureCount++;
          console.error(`Remote sync failed for ${localNotification.notificationId}:`, error);
        }
      }

      // Log synchronization results for educational audit and performance tracking
      await logSyncOperation(currentUser, {
        processedCount,
        successCount,
        failureCount,
        conflictCount: conflicts.length
      });

      // Return comprehensive sync result with status, conflicts, and compliance information
      const syncResult: SyncResult = {
        success: failureCount === 0,
        processedCount,
        successCount,
        failureCount,
        conflicts,
        timestamp: Date.now(),
        duration: Date.now() - state.notifications.lastSyncTime || 0,
        networkCondition: networkStatus
      };

      return syncResult;

    } catch (error) {
      await ErrorHandler.handleError(error as Error, {
        operation: 'syncNotifications',
        forceSync,
        userId: currentUser?.id
      });

      return rejectWithValue(
        error instanceof Error ? error.message : 'Notification synchronization failed'
      );
    }
  }
);

/**
 * Main notification slice with comprehensive reducers, actions, and educational state management
 * for Redux store integration with offline-first capabilities and compliance tracking.
 */
export const notificationSlice = createSlice({
  name: NOTIFICATION_SLICE_NAME,
  initialState: INITIAL_NOTIFICATION_STATE as NotificationState,
  reducers: {
    // Notification management actions
    setNotifications: (state, action: PayloadAction<Notification[]>) => {
      state.notifications = action.payload;
      state.filteredNotifications = applyCurrentFilters(action.payload, state.filters);
      state.unreadCount = calculateUnreadCount(action.payload);
    },

    addNotification: (state, action: PayloadAction<Notification>) => {
      // Add new notification while maintaining sort order and size limits
      state.notifications.unshift(action.payload);
      
      // Maintain maximum notifications in state for performance
      if (state.notifications.length > MAX_NOTIFICATIONS_IN_STATE) {
        state.notifications = state.notifications.slice(0, MAX_NOTIFICATIONS_IN_STATE);
      }
      
      state.filteredNotifications = applyCurrentFilters(state.notifications, state.filters);
      state.unreadCount = calculateUnreadCount(state.notifications);
    },

    updateNotification: (state, action: PayloadAction<{ id: string; updates: Partial<Notification> }>) => {
      const { id, updates } = action.payload;
      const index = state.notifications.findIndex(n => n.notificationId === id);
      
      if (index !== -1) {
        state.notifications[index] = { ...state.notifications[index], ...updates, updatedAt: Date.now() };
        state.filteredNotifications = applyCurrentFilters(state.notifications, state.filters);
        state.unreadCount = calculateUnreadCount(state.notifications);
      }
    },

    removeNotification: (state, action: PayloadAction<string>) => {
      const notificationId = action.payload;
      state.notifications = state.notifications.filter(n => n.notificationId !== notificationId);
      state.filteredNotifications = state.filteredNotifications.filter(n => n.notificationId !== notificationId);
      state.unreadCount = calculateUnreadCount(state.notifications);
    },

    // Preference management actions
    setPreferences: (state, action: PayloadAction<NotificationPreferences>) => {
      state.preferences = action.payload;
    },

    // Filter management actions
    setFilters: (state, action: PayloadAction<Partial<NotificationFilter>>) => {
      state.filters = { ...state.filters, ...action.payload };
      state.filteredNotifications = applyCurrentFilters(state.notifications, state.filters);
    },

    clearFilters: (state) => {
      state.filters = {
        types: [],
        priorities: [],
        channels: [],
        statuses: [],
        senders: [],
        recipients: [],
        searchText: '',
        dateRange: null,
        schoolIds: []
      };
      state.filteredNotifications = state.notifications;
    },

    // Loading and error state actions
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },

    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.isLoading = false;
    },

    clearError: (state) => {
      state.error = null;
    },

    // Network and sync status actions
    setNetworkStatus: (state, action: PayloadAction<NetworkCondition>) => {
      state.networkStatus = action.payload;
      
      // Trigger sync when coming back online
      if (action.payload === NetworkCondition.ONLINE && state.queuedNotifications.length > 0) {
        state.syncStatus = 'pending';
      }
    },

    setSyncStatus: (state, action: PayloadAction<SyncStatus>) => {
      state.syncStatus = action.payload;
      
      if (action.payload === 'synced') {
        state.lastSyncTime = Date.now();
      }
    },

    // Queue management actions
    addToQueue: (state, action: PayloadAction<Notification>) => {
      state.queuedNotifications.push(action.payload);
    },

    removeFromQueue: (state, action: PayloadAction<string>) => {
      state.queuedNotifications = state.queuedNotifications.filter(
        n => n.notificationId !== action.payload
      );
    },

    clearQueue: (state) => {
      state.queuedNotifications = [];
    },

    // Utility actions
    updateUnreadCount: (state) => {
      state.unreadCount = calculateUnreadCount(state.notifications);
    },

    setPermissions: (state, action: PayloadAction<NotificationPermissions>) => {
      state.permissions = action.payload;
    }
  },

  // Extra reducers for async thunk handling
  extraReducers: (builder) => {
    // Send notification async thunk
    builder
      .addCase(sendNotificationAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(sendNotificationAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        const result = action.payload;
        
        // Find and update notification in state
        const notificationIndex = state.notifications.findIndex(
          n => n.notificationId === result.notificationId
        );
        
        if (notificationIndex !== -1) {
          state.notifications[notificationIndex].status = result.status;
          if (!result.queuedForOffline) {
            state.notifications[notificationIndex].syncStatus = 'synced';
          }
        }
        
        state.filteredNotifications = applyCurrentFilters(state.notifications, state.filters);
      })
      .addCase(sendNotificationAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Failed to send notification';
      });

    // Send bulk notification async thunk
    builder
      .addCase(sendBulkNotificationAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(sendBulkNotificationAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        const results = action.payload;
        
        // Update notification statuses based on bulk results
        results.forEach(result => {
          const notificationIndex = state.notifications.findIndex(
            n => n.notificationId === result.notificationId
          );
          
          if (notificationIndex !== -1) {
            state.notifications[notificationIndex].status = result.status;
            if (!result.queuedForOffline) {
              state.notifications[notificationIndex].syncStatus = 'synced';
            }
          }
        });
        
        state.filteredNotifications = applyCurrentFilters(state.notifications, state.filters);
      })
      .addCase(sendBulkNotificationAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Failed to send bulk notifications';
      });

    // Send emergency alert async thunk
    builder
      .addCase(sendEmergencyAlertAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(sendEmergencyAlertAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        const result = action.payload;
        
        // Emergency notifications get highest priority in state
        const emergencyNotification = state.notifications.find(
          n => n.notificationId === result.notificationId
        );
        
        if (emergencyNotification) {
          emergencyNotification.status = result.status;
          emergencyNotification.syncStatus = 'synced';
          
          // Move emergency notification to front of array
          state.notifications = [
            emergencyNotification,
            ...state.notifications.filter(n => n.notificationId !== result.notificationId)
          ];
        }
        
        state.filteredNotifications = applyCurrentFilters(state.notifications, state.filters);
      })
      .addCase(sendEmergencyAlertAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Failed to send emergency alert';
      });

    // Load notifications async thunk
    builder
      .addCase(loadNotificationsAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loadNotificationsAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        state.notifications = action.payload;
        state.filteredNotifications = applyCurrentFilters(action.payload, state.filters);
        state.unreadCount = calculateUnreadCount(action.payload);
        state.lastSyncTime = Date.now();
      })
      .addCase(loadNotificationsAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Failed to load notifications';
      });

    // Update preferences async thunk
    builder
      .addCase(updateNotificationPreferencesAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateNotificationPreferencesAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        state.preferences = action.payload;
      })
      .addCase(updateNotificationPreferencesAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Failed to update preferences';
      });

    // Mark as read async thunk
    builder
      .addCase(markNotificationAsReadAsync.fulfilled, (state, action) => {
        const notificationId = action.meta.arg;
        const notificationIndex = state.notifications.findIndex(
          n => n.notificationId === notificationId
        );
        
        if (notificationIndex !== -1) {
          state.notifications[notificationIndex].status = NotificationStatus.READ;
          state.notifications[notificationIndex].delivery.readAt = Date.now();
          state.notifications[notificationIndex].updatedAt = Date.now();
        }
        
        state.unreadCount = calculateUnreadCount(state.notifications);
        state.filteredNotifications = applyCurrentFilters(state.notifications, state.filters);
      })
      .addCase(markNotificationAsReadAsync.rejected, (state, action) => {
        state.error = action.payload || 'Failed to mark notification as read';
      });

    // Delete notification async thunk
    builder
      .addCase(deleteNotificationAsync.fulfilled, (state, action) => {
        const notificationId = action.meta.arg;
        state.notifications = state.notifications.filter(
          n => n.notificationId !== notificationId
        );
        state.filteredNotifications = state.filteredNotifications.filter(
          n => n.notificationId !== notificationId
        );
        state.unreadCount = calculateUnreadCount(state.notifications);
      })
      .addCase(deleteNotificationAsync.rejected, (state, action) => {
        state.error = action.payload || 'Failed to delete notification';
      });

    // Sync notifications async thunk
    builder
      .addCase(syncNotificationsAsync.pending, (state) => {
        state.syncStatus = 'syncing';
        state.error = null;
      })
      .addCase(syncNotificationsAsync.fulfilled, (state, action) => {
        const result = action.payload;
        state.syncStatus = result.success ? 'synced' : 'failed';
        state.lastSyncTime = Date.now();
        
        if (result.success) {
          // Clear queued notifications that were successfully processed
          state.queuedNotifications = state.queuedNotifications.filter(
            notification => !result.conflicts.some(
              conflict => conflict.notificationId === notification.notificationId
            )
          );
        }
      })
      .addCase(syncNotificationsAsync.rejected, (state, action) => {
        state.syncStatus = 'failed';
        state.error = action.payload || 'Synchronization failed';
      });
  }
});

// Memoized selectors for efficient notification state access with educational filtering
// and role-based visibility using state parameter directly without circular dependency

/**
 * Select all notifications from state with role-based filtering
 */
export const selectAllNotifications = createSelector(
  [(state: { notifications: NotificationState }) => state.notifications.notifications],
  (notifications) => notifications
);

/**
 * Select filtered notifications based on current filter settings
 */
export const selectFilteredNotifications = createSelector(
  [(state: { notifications: NotificationState }) => state.notifications.filteredNotifications],
  (filteredNotifications) => filteredNotifications
);

/**
 * Select unread notifications with educational priority ordering
 */
export const selectUnreadNotifications = createSelector(
  [selectAllNotifications],
  (notifications) => notifications.filter(n => 
    n.status !== NotificationStatus.READ && 
    n.status !== NotificationStatus.CANCELLED
  )
);

/**
 * Select unread notification count for badge display
 */
export const selectUnreadCount = createSelector(
  [(state: { notifications: NotificationState }) => state.notifications.unreadCount],
  (unreadCount) => unreadCount
);

/**
 * Select notifications by type with educational categorization
 */
export const selectNotificationsByType = createSelector(
  [selectAllNotifications, (state: any, type: NotificationType) => type],
  (notifications, type) => notifications.filter(n => n.type === type)
);

/**
 * Select notifications by priority with urgency ordering
 */
export const selectNotificationsByPriority = createSelector(
  [selectAllNotifications, (state: any, priority: NotificationPriority) => priority],
  (notifications, priority) => notifications.filter(n => n.priority === priority)
);

/**
 * Select emergency notifications for crisis management
 */
export const selectEmergencyNotifications = createSelector(
  [selectAllNotifications],
  (notifications) => notifications.filter(n => 
    n.priority === NotificationPriority.EMERGENCY &&
    n.type === NotificationType.EMERGENCY_ALERT
  )
);

/**
 * Select user notification preferences
 */
export const selectNotificationPreferences = createSelector(
  [(state: { notifications: NotificationState }) => state.notifications.preferences],
  (preferences) => preferences
);

/**
 * Select user notification permissions for UI control
 */
export const selectNotificationPermissions = createSelector(
  [(state: { notifications: NotificationState }) => state.notifications.permissions],
  (permissions) => permissions
);

/**
 * Select synchronization status for offline indicator
 */
export const selectSyncStatus = createSelector(
  [(state: { notifications: NotificationState }) => state.notifications.syncStatus],
  (syncStatus) => syncStatus
);

/**
 * Select queued notifications for offline processing
 */
export const selectQueuedNotifications = createSelector(
  [(state: { notifications: NotificationState }) => state.notifications.queuedNotifications],
  (queuedNotifications) => queuedNotifications
);

/**
 * Select current notification filters
 */
export const selectNotificationFilters = createSelector(
  [(state: { notifications: NotificationState }) => state.notifications.filters],
  (filters) => filters
);

/**
 * Select network status for connectivity indicator
 */
export const selectNetworkStatus = createSelector(
  [(state: { notifications: NotificationState }) => state.notifications.networkStatus],
  (networkStatus) => networkStatus
);

// Extract actions and async thunks for export
export const notificationActions = notificationSlice.actions;

export const notificationAsyncThunks = {
  sendNotificationAsync,
  sendBulkNotificationAsync,
  sendEmergencyAlertAsync,
  loadNotificationsAsync,
  updateNotificationPreferencesAsync,
  markNotificationAsReadAsync,
  deleteNotificationAsync,
  syncNotificationsAsync
};

export const notificationSelectors = {
  selectAllNotifications,
  selectFilteredNotifications,
  selectUnreadNotifications,
  selectUnreadCount,
  selectNotificationsByType,
  selectNotificationsByPriority,
  selectEmergencyNotifications,
  selectNotificationPreferences,
  selectNotificationPermissions,
  selectSyncStatus,
  selectQueuedNotifications,
  selectNotificationFilters,
  selectNetworkStatus
};

// Helper functions for notification processing and validation

/**
 * Generate unique notification ID with timestamp and randomization
 */
function generateNotificationId(): string {
  return `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Get current academic year for educational context
 */
function getCurrentAcademicYear(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  
  // Academic year starts in August (month 7)
  return month >= 7 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
}

/**
 * Validate notification permissions based on user role and notification context
 */
async function validateNotificationPermissions(
  userRole: UserRole,
  notificationType: NotificationType,
  recipients: NotificationRecipient[]
): Promise<boolean> {
  // RBAC permission matrix for educational notifications
  const permissionMatrix: Record<UserRole, Record<NotificationType, boolean>> = {
    [UserRole.DISTRICT_ADMIN]: {
      [NotificationType.ATTENDANCE_ALERT]: true,
      [NotificationType.ACADEMIC_PERFORMANCE]: true,
      [NotificationType.EMERGENCY_ALERT]: true,
      [NotificationType.ADMINISTRATIVE_NOTICE]: true,
      [NotificationType.SUPPLY_ALERT]: true,
      [NotificationType.INFRASTRUCTURE_UPDATE]: true,
      [NotificationType.COMPLIANCE_REMINDER]: true,
      [NotificationType.REPORT_DELIVERY]: true,
      [NotificationType.SYSTEM_MAINTENANCE]: true
    },
    [UserRole.PRINCIPAL]: {
      [NotificationType.ATTENDANCE_ALERT]: true,
      [NotificationType.ACADEMIC_PERFORMANCE]: true,
      [NotificationType.EMERGENCY_ALERT]: true,
      [NotificationType.ADMINISTRATIVE_NOTICE]: true,
      [NotificationType.SUPPLY_ALERT]: true,
      [NotificationType.INFRASTRUCTURE_UPDATE]: true,
      [NotificationType.COMPLIANCE_REMINDER]: false,
      [NotificationType.REPORT_DELIVERY]: true,
      [NotificationType.SYSTEM_MAINTENANCE]: false
    },
    [UserRole.TEACHER]: {
      [NotificationType.ATTENDANCE_ALERT]: true,
      [NotificationType.ACADEMIC_PERFORMANCE]: true,
      [NotificationType.EMERGENCY_ALERT]: false,
      [NotificationType.ADMINISTRATIVE_NOTICE]: false,
      [NotificationType.SUPPLY_ALERT]: false,
      [NotificationType.INFRASTRUCTURE_UPDATE]: false,
      [NotificationType.COMPLIANCE_REMINDER]: false,
      [NotificationType.REPORT_DELIVERY]: true,
      [NotificationType.SYSTEM_MAINTENANCE]: false
    },
    [UserRole.SUPPLY_OFFICER]: {
      [NotificationType.ATTENDANCE_ALERT]: false,
      [NotificationType.ACADEMIC_PERFORMANCE]: false,
      [NotificationType.EMERGENCY_ALERT]: false,
      [NotificationType.ADMINISTRATIVE_NOTICE]: false,
      [NotificationType.SUPPLY_ALERT]: true,
      [NotificationType.INFRASTRUCTURE_UPDATE]: true,
      [NotificationType.COMPLIANCE_REMINDER]: false,
      [NotificationType.REPORT_DELIVERY]: false,
      [NotificationType.SYSTEM_MAINTENANCE]: false
    }
  };

  return permissionMatrix[userRole]?.[notificationType] || false;
}

/**
 * Validate educational compliance for notifications with FERPA/COPPA requirements
 */
async function validateEducationalCompliance(
  notificationData: NotificationInput,
  user: AuthUser
): Promise<{
  isCompliant: boolean;
  violations: string[];
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  parentalConsentRequired: boolean;
  consentRecords: any[];
}> {
  const violations: string[] = [];
  let ferpaCompliant = true;
  let coppaCompliant = true;
  let parentalConsentRequired = false;

  // Check for student data in recipients
  const hasStudentRecipients = notificationData.recipients.some(
    r => r.type === RecipientType.STUDENT
  );

  if (hasStudentRecipients) {
    // FERPA compliance check
    if (!user.permissions.some(p => p.resource === 'student_data' && p.action === 'share')) {
      violations.push('FERPA: User lacks permission to share student data');
      ferpaCompliant = false;
    }

    // COPPA compliance check for students under 13
    const hasMinorRecipients = await checkForMinorRecipients(notificationData.recipients);
    if (hasMinorRecipients) {
      parentalConsentRequired = true;
      const consentVerified = await verifyParentalConsent(notificationData.recipients);
      if (!consentVerified) {
        violations.push('COPPA: Parental consent required for students under 13');
        coppaCompliant = false;
      }
    }
  }

  return {
    isCompliant: violations.length === 0,
    violations,
    ferpaCompliant,
    coppaCompliant,
    parentalConsentRequired,
    consentRecords: [] // Would populate with actual consent records
  };
}

/**
 * Create notification object from input data with complete educational context
 */
function createNotificationFromInput(input: NotificationInput, user: AuthUser): Notification {
  return {
    notificationId: generateNotificationId(),
    title: input.title,
    message: input.message,
    type: input.type,
    priority: input.priority,
    channel: input.channels[0],
    status: NotificationStatus.DRAFT,
    sender: {
      userId: user.id,
      role: user.role,
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
      schoolId: user.schoolId,
      department: null,
      isSystemGenerated: false
    },
    recipients: input.recipients,
    content: input.content || {
      template: null,
      subject: input.title,
      body: input.message,
      htmlBody: null,
      shortText: null,
      actionButtons: [],
      attachments: [],
      variables: {},
      localization: null
    },
    metadata: {
      tags: [],
      category: input.type,
      source: NotificationSource.USER_INITIATED,
      trackingId: null,
      relatedEntityType: null,
      relatedEntityId: null,
      campaignId: null,
      expiresAt: input.expiresAt || null,
      retryCount: 0,
      maxRetries: NOTIFICATION_RETRY_ATTEMPTS
    },
    delivery: {
      scheduledAt: input.scheduledAt || null,
      sentAt: null,
      deliveredAt: null,
      readAt: null,
      attempts: [],
      deliveryMethod: input.channels[0],
      deliveryProvider: null,
      failureReason: null,
      isOfflineQueued: false
    },
    educationalContext: input.educationalContext || {
      schoolId: user.schoolId,
      academicYear: getCurrentAcademicYear(),
      semester: null,
      relatedStudents: [],
      relatedClasses: [],
      relatedStaff: [],
      eventType: EducationalEventType.ADMINISTRATIVE_NOTICE,
      severity: EducationalSeverity.INFORMATIONAL,
      impactScope: ImpactScope.INDIVIDUAL_STUDENT,
      requiresResponse: false
    },
    compliance: {
      ferpaCompliant: true,
      coppaCompliant: true,
      parentalConsentRequired: false,
      consentRecords: [],
      dataClassification: 'EDUCATIONAL',
      retentionPeriod: 365,
      encryptionRequired: true,
      auditTrail: `notification-${Date.now()}`
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
    syncStatus: 'pending'
  };
}

/**
 * Apply notification filters to notification array
 */
function applyCurrentFilters(notifications: Notification[], filters: NotificationFilter): Notification[] {
  let filtered = [...notifications];

  // Filter by types
  if (filters.types && filters.types.length > 0) {
    filtered = filtered.filter(n => filters.types!.includes(n.type));
  }

  // Filter by priorities
  if (filters.priorities && filters.priorities.length > 0) {
    filtered = filtered.filter(n => filters.priorities!.includes(n.priority));
  }

  // Filter by channels
  if (filters.channels && filters.channels.length > 0) {
    filtered = filtered.filter(n => filters.channels!.includes(n.channel));
  }

  // Filter by statuses
  if (filters.statuses && filters.statuses.length > 0) {
    filtered = filtered.filter(n => filters.statuses!.includes(n.status));
  }

  // Filter by search text
  if (filters.searchText && filters.searchText.trim() !== '') {
    const searchTerm = filters.searchText.toLowerCase();
    filtered = filtered.filter(n => 
      n.title.toLowerCase().includes(searchTerm) ||
      n.message.toLowerCase().includes(searchTerm) ||
      n.sender.name.toLowerCase().includes(searchTerm)
    );
  }

  // Filter by school IDs
  if (filters.schoolIds && filters.schoolIds.length > 0) {
    filtered = filtered.filter(n => 
      filters.schoolIds!.includes(n.educationalContext.schoolId)
    );
  }

  return filtered;
}

/**
 * Calculate unread notification count
 */
function calculateUnreadCount(notifications: Notification[]): number {
  return notifications.filter(n => 
    n.status !== NotificationStatus.READ && 
    n.status !== NotificationStatus.CANCELLED
  ).length;
}

/**
 * Apply notification filters with educational context and user permissions
 */
function applyNotificationFilters(
  notifications: Notification[],
  filters: NotificationFilter,
  user: AuthUser
): Notification[] {
  return applyCurrentFilters(notifications, filters);
}

/**
 * Sort notifications by educational relevance and priority
 */
function sortNotificationsByRelevance(notifications: Notification[], user: AuthUser): Notification[] {
  return notifications.sort((a, b) => {
    // Emergency notifications first
    if (a.priority === NotificationPriority.EMERGENCY && b.priority !== NotificationPriority.EMERGENCY) {
      return -1;
    }
    if (b.priority === NotificationPriority.EMERGENCY && a.priority !== NotificationPriority.EMERGENCY) {
      return 1;
    }

    // Then by priority level
    const priorityOrder = {
      [NotificationPriority.EMERGENCY]: 1,
      [NotificationPriority.CRITICAL]: 2,
      [NotificationPriority.HIGH]: 3,
      [NotificationPriority.NORMAL]: 4,
      [NotificationPriority.LOW]: 5
    };

    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
    if (priorityDiff !== 0) return priorityDiff;

    // Finally by timestamp (newest first)
    return b.createdAt - a.createdAt;
  });
}

// Additional helper functions for compliance and validation

async function validateBulkNotificationPermissions(
  userRole: UserRole,
  notifications: NotificationInput[]
): Promise<{ isValid: boolean; reason?: string }> {
  // Only admins and principals can send bulk notifications
  if (![UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL].includes(userRole)) {
    return { isValid: false, reason: 'Bulk notifications require administrative permissions' };
  }

  return { isValid: true };
}

async function validateEmergencyPermissions(userRole: UserRole, severity: EducationalSeverity): Promise<boolean> {
  // Only principals and district admins can send emergency alerts
  return [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN].includes(userRole);
}

async function determineEmergencyRecipients(
  targetAudience: RecipientType[],
  schoolIds: string[],
  impactScope: ImpactScope
): Promise<NotificationRecipient[]> {
  // Emergency recipient determination logic
  return []; // Placeholder - would implement actual recipient lookup
}

async function validateNotificationAccess(notification: Notification, user: AuthUser): Promise<boolean> {
  // Check if user can access this notification
  return notification.recipients.some(r => r.recipientId === user.id) ||
         notification.sender.userId === user.id ||
         [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN].includes(user.role);
}

async function validateDeletionPermissions(notification: Notification, user: AuthUser): Promise<boolean> {
  // Users can delete their own sent notifications or admins can delete any
  return notification.sender.userId === user.id ||
         [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN].includes(user.role);
}

async function checkNotificationRetentionPolicy(notification: Notification): Promise<{ canDelete: boolean; reason?: string }> {
  // Emergency notifications have longer retention requirements
  if (notification.type === NotificationType.EMERGENCY_ALERT) {
    const sevenYears = 7 * 365 * 24 * 60 * 60 * 1000;
    if (Date.now() - notification.createdAt < sevenYears) {
      return { canDelete: false, reason: 'Emergency notifications must be retained for 7 years' };
    }
  }

  return { canDelete: true };
}

function shouldUseSoftDelete(notification: Notification): boolean {
  // Use soft delete for important notification types
  return [
    NotificationType.EMERGENCY_ALERT,
    NotificationType.COMPLIANCE_REMINDER,
    NotificationType.ACADEMIC_PERFORMANCE
  ].includes(notification.type);
}

async function validatePreferenceUpdates(
  preferences: Partial<NotificationPreferences>,
  userRole: UserRole,
  currentPreferences: NotificationPreferences | null
): Promise<{ isValid: boolean; errors: string[] }> {
  const errors: string[] = [];

  // Validate that emergency notifications cannot be disabled by non-admins
  if (preferences.quietHours && userRole !== UserRole.DISTRICT_ADMIN) {
    if (preferences.quietHours.emergencyOverride === false) {
      errors.push('Emergency override cannot be disabled');
    }
  }

  return { isValid: errors.length === 0, errors };
}

async function validatePreferenceCompliance(
  preferences: Partial<NotificationPreferences>,
  user: AuthUser
): Promise<{ isCompliant: boolean; violations: string[] }> {
  // Placeholder for FERPA/COPPA preference compliance validation
  return { isCompliant: true, violations: [] };
}

function getDefaultPreferences(user: AuthUser): NotificationPreferences {
  return {
    userId: user.id,
    channels: [
      { channel: NotificationChannel.EMAIL, enabled: true, address: user.email, verified: true, priority: 1 },
      { channel: NotificationChannel.PUSH, enabled: true, address: null, verified: false, priority: 2 },
      { channel: NotificationChannel.SMS, enabled: false, address: null, verified: false, priority: 3 },
      { channel: NotificationChannel.IN_APP, enabled: true, address: null, verified: true, priority: 4 }
    ],
    categories: [],
    quietHours: null,
    frequency: NotificationFrequency.IMMEDIATE,
    language: 'en',
    timezone: 'America/New_York',
    emergencyOverride: true,
    updatedAt: Date.now()
  };
}

async function queueNotificationForOffline(notification: Notification): Promise<void> {
  const indexedDBService = IndexedDBService.getInstance();
  await indexedDBService.create('notification_queue', {
    queueId: generateNotificationId(),
    notificationIds: [notification.notificationId],
    priority: notification.priority,
    status: QueueStatus.OFFLINE_QUEUED,
    batchSize: 1,
    scheduledAt: null,
    processingStartedAt: null,
    completedAt: null,
    retryCount: 0,
    maxRetries: NOTIFICATION_RETRY_ATTEMPTS,
    isOfflineQueue: true,
    educationalContext: notification.educationalContext
  });
}

async function mergeNotificationsWithConflictResolution(
  localNotifications: Notification[],
  remoteNotifications: Notification[]
): Promise<Notification[]> {
  // Implement conflict resolution logic
  const mergedMap = new Map<string, Notification>();

  // Add local notifications first
  localNotifications.forEach(n => mergedMap.set(n.notificationId, n));

  // Merge remote notifications with conflict resolution
  remoteNotifications.forEach(remote => {
    const local = mergedMap.get(remote.notificationId);
    if (!local) {
      mergedMap.set(remote.notificationId, remote);
    } else {
      // Resolve conflict - newest wins for most fields
      const resolved = {
        ...local,
        ...remote,
        updatedAt: Math.max(local.updatedAt, remote.updatedAt),
        syncStatus: 'synced' as const
      };
      mergedMap.set(remote.notificationId, resolved);
    }
  });

  return Array.from(mergedMap.values());
}

// Placeholder helper functions for educational compliance and operations

async function checkForMinorRecipients(recipients: NotificationRecipient[]): Promise<boolean> {
  return false; // Placeholder
}

async function verifyParentalConsent(recipients: NotificationRecipient[]): Promise<boolean> {
  return true; // Placeholder
}

async function hasPermission(userRole: UserRole, resource: string, action: any): Promise<boolean> {
  return true; // Placeholder
}

async function fetchRemoteNotifications(user: AuthUser, options: NotificationLoadOptions): Promise<Notification[]> {
  return []; // Placeholder
}

async function logEmergencyNotification(notification: Notification, user: AuthUser): Promise<void> {
  // Placeholder
}

async function logPreferenceChange(user: AuthUser, oldPrefs: any, newPrefs: NotificationPreferences): Promise<void> {
  // Placeholder
}

async function synchronizePreferencesRemote(preferences: NotificationPreferences, user: AuthUser): Promise<void> {
  // Placeholder
}

async function logNotificationInteraction(notification: Notification, user: AuthUser, action: string): Promise<void> {
  // Placeholder
}

async function synchronizeReadStatus(notificationId: string, user: AuthUser): Promise<void> {
  // Placeholder
}

async function logNotificationDeletion(notification: Notification, user: AuthUser): Promise<void> {
  // Placeholder
}

async function synchronizeNotificationDeletion(notificationId: string, user: AuthUser): Promise<void> {
  // Placeholder
}

async function validateNotificationCompliance(notification: Notification): Promise<{ isCompliant: boolean }> {
  return { isCompliant: true }; // Placeholder
}

async function synchronizeNotificationRemote(notification: Notification, user: AuthUser): Promise<{ hasConflict: boolean; resolution?: any }> {
  return { hasConflict: false }; // Placeholder
}

async function logSyncOperation(user: AuthUser, stats: any): Promise<void> {
  // Placeholder
}

// Default export of notification reducer for Redux store integration
export default notificationSlice.reducer;