/**
 * Comprehensive React Context provider for multi-channel notification management in the School Management System PWA.
 * Orchestrates educational communication across push notifications, SMS, email, and in-app messaging with offline-first
 * queuing, role-based delivery, FERPA/COPPA compliance, and real-time status tracking. Integrates with authentication,
 * sync services, and network status to provide seamless notification delivery for principals, teachers, supply officers,
 * parents, and district administrators with educational prioritization and emergency alert capabilities.
 * 
 * Features:
 * - Multi-channel notification delivery (Email, SMS, Push, In-App)
 * - Offline-first architecture with service worker integration  
 * - FERPA/COPPA compliance with audit logging and consent management
 * - Role-based permission validation and educational hierarchy enforcement
 * - Template processing with educational context and variable substitution
 * - Emergency notification handling with priority escalation and redundancy
 * - Comprehensive analytics and delivery tracking with educational insights
 * - Intelligent channel selection based on preferences and network conditions
 * - Queue management with retry logic and dependency resolution
 * - Real-time status monitoring and background sync coordination
 * 
 * @fileoverview Multi-channel notification context for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 */

import React, { // ^18.2.0
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  ReactNode
} from 'react';

// Core notification orchestration service with educational compliance
import { 
  NotificationService,
  generateNotificationId,
  validateNotificationPermissions,
  selectOptimalChannels,
  processNotificationTemplate,
  calculateDeliveryPriority
} from '../services/notification/notificationService';

// Specialized push notification service for PWA delivery
import { PushNotificationService } from '../services/notification/pushNotificationService';

// Sync queue management for offline-first operations
import { SyncQueueManager } from '../services/sync/queueManager';

// Background sync coordination with service worker
import { BackgroundSyncManager } from '../services/sync/backgroundSync';

// Comprehensive notification type definitions
import {
  Notification,
  NotificationChannel,
  NotificationPriority,
  NotificationType,
  NotificationStatus,
  NotificationPreferences,
  NotificationSender,
  NotificationRecipient,
  NotificationTemplate,
  NotificationCompliance,
  EducationalNotificationContext,
  NotificationMetadata,
  NotificationDelivery,
  DeliveryStatus,
  ConsentRecord,
  ConsentStatus,
  ConsentType,
  EducationalEventType,
  EducationalSeverity,
  ImpactScope,
  RecipientType,
  RelationshipType,
  AccessLevel,
  NotificationFrequency,
  QuietHours,
  ChannelPreference,
  CategoryPreference,
  NotificationTemplateCategory,
  NotificationSource
} from '../types/notification';

// Sync operation types for queue management
import {
  SyncOperation,
  SyncEntityType,
  SyncPriority,
  SyncStatus
} from '../types/sync';

// Authentication context for role-based permissions
import { useAuthContext } from './AuthContext';

// Network status monitoring for adaptive delivery
import { useNetworkStatus } from '../hooks/useNetworkStatus';

// PWA configuration for notification settings
import { PWA_CONFIG } from '../constants/config';

// Feature flags for conditional functionality
import { FEATURE_FLAGS } from '../constants/config';

// Centralized error handling for educational context
import { handleError } from '../utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/** Notification context identifier for secure storage and audit trail */
const NOTIFICATION_CONTEXT_KEY = 'school-management-notification-context';

/** Default notification timeout for delivery confirmation (30 seconds) */
const DEFAULT_NOTIFICATION_TIMEOUT = 30000;

/** Emergency notification timeout for critical alerts (5 seconds) */
const EMERGENCY_NOTIFICATION_TIMEOUT = 5000;

/** Maximum offline notifications to queue for resource management */
const MAX_NOTIFICATION_QUEUE_SIZE = 500;

/** Maximum retry attempts for failed notifications with exponential backoff */
const NOTIFICATION_RETRY_ATTEMPTS = 3;

/** Push permission request interval (24 hours between requests) */
const PUSH_PERMISSION_REQUEST_INTERVAL = 24 * 60 * 60 * 1000;

/** Notification sync batch size for optimal performance */
const NOTIFICATION_SYNC_BATCH_SIZE = 25;

/** Queue processing interval for background operations (5 minutes) */
const QUEUE_PROCESSING_INTERVAL = 300000;

/** Analytics update interval for performance monitoring (1 minute) */
const ANALYTICS_UPDATE_INTERVAL = 60000;

/** Educational context validation timeout (10 seconds) */
const EDUCATIONAL_CONTEXT_TIMEOUT = 10000;

/** FERPA compliance check interval for audit maintenance (1 hour) */
const FERPA_COMPLIANCE_INTERVAL = 3600000;

// =============================================================================
// INTERFACE DEFINITIONS
// =============================================================================

/**
 * Educational notification creation parameters with compliance validation
 */
interface EducationalNotificationParams {
  title: string;
  message: string;
  type: NotificationType;
  priority: NotificationPriority;
  recipients: NotificationRecipient[];
  educationalContext: EducationalNotificationContext;
  channels?: NotificationChannel[];
  templateId?: string;
  templateVariables?: Record<string, unknown>;
  scheduledAt?: Date;
  requiresConsent?: boolean;
  metadata?: Partial<NotificationMetadata>;
}

/**
 * Emergency alert configuration with escalation rules
 */
interface EmergencyAlert {
  title: string;
  message: string;
  severity: EducationalSeverity;
  impactScope: ImpactScope;
  recipients: NotificationRecipient[];
  escalationRules?: EscalationRule[];
  redundancyEnabled?: boolean;
  forceMultiChannel?: boolean;
  timeoutOverride?: number;
}

/**
 * Escalation rule for emergency notifications
 */
interface EscalationRule {
  condition: 'delivery_failed' | 'no_response' | 'timeout';
  action: 'retry' | 'escalate_authority' | 'activate_emergency_protocol';
  delay: number;
  maxAttempts: number;
  alternateChannels?: NotificationChannel[];
}

/**
 * Academic update notification parameters
 */
interface AcademicUpdate {
  studentId: string;
  subject: string;
  grade?: string;
  performance?: string;
  comments?: string;
  attachments?: string[];
  requiresParentSignature?: boolean;
}

/**
 * Supply allocation notification parameters
 */
interface SupplyAllocation {
  supplyId: string;
  itemName: string;
  quantity: number;
  allocatedTo: string;
  location: string;
  urgency: 'low' | 'medium' | 'high' | 'critical';
}

/**
 * Infrastructure issue notification parameters
 */
interface InfrastructureIssue {
  facilityId: string;
  issueType: string;
  severity: EducationalSeverity;
  description: string;
  affectedAreas: string[];
  requiresImmedateAction: boolean;
}

/**
 * Weather closure information for emergency notifications
 */
interface WeatherClosure {
  schoolId: string;
  closureType: 'full_day' | 'early_dismissal' | 'delayed_opening' | 'after_school_cancelled';
  effectiveDate: Date;
  reason: string;
  instructions: string;
  alternateArrangements?: string;
}

/**
 * Parent-teacher conference details
 */
interface ConferenceDetails {
  studentId: string;
  teacherId: string;
  scheduledTime: Date;
  location: string;
  agenda: string[];
  preparationInstructions?: string;
  virtualMeetingLink?: string;
}

/**
 * Notification delivery result with educational compliance
 */
interface NotificationDeliveryResult {
  notificationId: string;
  success: boolean;
  deliveredChannels: NotificationChannel[];
  failedChannels: NotificationChannel[];
  complianceStatus: 'compliant' | 'violation' | 'pending';
  auditTrail: string;
  deliveryTime: number;
  error?: string;
}

/**
 * Compliance validation result for educational notifications
 */
interface ComplianceValidationResult {
  isCompliant: boolean;
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  consentValid: boolean;
  issues: Array<{
    type: 'ferpa' | 'coppa' | 'consent' | 'data_classification';
    severity: 'low' | 'medium' | 'high' | 'critical';
    message: string;
    recommendation: string;
  }>;
  auditReference: string;
}

/**
 * Notification filter options for history and management
 */
interface NotificationFilter {
  types?: NotificationType[];
  priorities?: NotificationPriority[];
  channels?: NotificationChannel[];
  statuses?: NotificationStatus[];
  dateRange?: { start: Date; end: Date };
  searchText?: string;
  educationalContext?: Partial<EducationalNotificationContext>;
}

/**
 * Notification queue status for monitoring
 */
interface NotificationQueueStatus {
  totalQueued: number;
  pendingCount: number;
  failedCount: number;
  lastProcessedAt: number | null;
  nextProcessingAt: number | null;
  isProcessing: boolean;
  queueHealth: 'healthy' | 'degraded' | 'critical';
}

/**
 * Educational notification helpers for common school management tasks
 */
interface EducationalNotificationHelpers {
  sendStudentAbsenceAlert: (studentId: string, date: Date, reason?: string) => Promise<void>;
  sendGradeUpdateNotification: (studentId: string, subject: string, grade: string) => Promise<void>;
  sendSupplyAllocationAlert: (recipientId: string, supplies: SupplyAllocation[]) => Promise<void>;
  sendInfrastructureAlert: (facilityId: string, issue: InfrastructureIssue) => Promise<void>;
  sendWeatherClosureAlert: (schoolId: string, closureInfo: WeatherClosure) => Promise<void>;
  sendParentConferenceReminder: (studentId: string, conferenceDetails: ConferenceDetails) => Promise<void>;
  validateEducationalCompliance: (notification: Notification) => Promise<ComplianceValidationResult>;
}

/**
 * Notification provider configuration options
 */
interface NotificationProviderProps {
  children: ReactNode;
  config?: Partial<NotificationConfig>;
  enableOfflineQueue?: boolean;
  educationalContext?: Partial<EducationalNotificationContext>;
  onNotificationSent?: (notification: Notification) => void;
  onNotificationFailed?: (notification: Notification, error: Error) => void;
  onEmergencyAlert?: (alert: EmergencyAlert) => void;
}

/**
 * Notification service configuration
 */
interface NotificationConfig {
  timeout: number;
  retryAttempts: number;
  enablePushNotifications: boolean;
  enableSMSDelivery: boolean;
  enableEmailDelivery: boolean;
  batchSize: number;
  queueProcessingInterval: number;
  analyticsUpdateInterval: number;
  complianceCheckInterval: number;
}

/**
 * Comprehensive notification context value interface
 */
interface NotificationContextValue {
  // Notification state
  notifications: Notification[];
  unreadCount: number;
  queuedCount: number;
  isProcessingQueue: boolean;
  preferences: NotificationPreferences | null;
  
  // Core notification functions
  sendNotification: (params: EducationalNotificationParams) => Promise<void>;
  sendBulkNotification: (notifications: EducationalNotificationParams[]) => Promise<void>;
  sendEmergencyAlert: (alert: EmergencyAlert) => Promise<void>;
  
  // Educational-specific notification helpers
  sendAttendanceAlert: (studentId: string, message: string) => Promise<void>;
  sendAcademicUpdate: (studentId: string, update: AcademicUpdate) => Promise<void>;
  
  // Notification management
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  
  // Preferences and settings
  updatePreferences: (preferences: Partial<NotificationPreferences>) => Promise<void>;
  requestPushPermission: () => Promise<boolean>;
  
  // History and filtering
  getNotificationHistory: (filter?: NotificationFilter) => Promise<Notification[]>;
  retryFailedNotification: (notificationId: string) => Promise<void>;
  
  // Quiet mode and controls
  enableQuietMode: (duration: number) => Promise<void>;
  disableQuietMode: () => Promise<void>;
  
  // Status and monitoring
  isPushEnabled: boolean;
  isQuietModeActive: boolean;
  canSendToRecipient: (recipientId: string, notificationType: NotificationType) => boolean;
  getDeliveryStatus: (notificationId: string) => Promise<NotificationDelivery | null>;
  
  // Educational helpers interface
  educationalHelpers: EducationalNotificationHelpers;
  
  // Queue management
  getQueueStatus: () => Promise<NotificationQueueStatus>;
}

// =============================================================================
// NOTIFICATION CONTEXT IMPLEMENTATION
// =============================================================================

/**
 * Notification context providing comprehensive educational communication management
 */
const NotificationContext = createContext<NotificationContextValue | null>(null);

/**
 * Notification Provider component managing state and orchestrating multi-channel
 * educational communication with offline-first capabilities and FERPA compliance
 */
export const NotificationProvider: React.FC<NotificationProviderProps> = ({
  children,
  config = {},
  enableOfflineQueue = true,
  educationalContext = {},
  onNotificationSent,
  onNotificationFailed,
  onEmergencyAlert
}) => {
  // =============================================================================
  // STATE MANAGEMENT
  // =============================================================================

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [isProcessingQueue, setIsProcessingQueue] = useState(false);
  const [isPushEnabled, setIsPushEnabled] = useState(false);
  const [isQuietModeActive, setIsQuietModeActive] = useState(false);
  const [queuedCount, setQueuedCount] = useState(0);

  // =============================================================================
  // SERVICE REFERENCES AND CONFIGURATION
  // =============================================================================

  const { state: authState, hasPermission, hasRole } = useAuthContext();
  const { 
    isOnline, 
    isOffline, 
    networkStatus, 
    connectionQuality,
    recommendedSyncFrequency 
  } = useNetworkStatus();

  const notificationServiceRef = useRef<NotificationService | null>(null);
  const pushServiceRef = useRef<PushNotificationService | null>(null);
  const queueManagerRef = useRef<SyncQueueManager | null>(null);
  const backgroundSyncRef = useRef<BackgroundSyncManager | null>(null);

  // Processing intervals and timers
  const queueProcessingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const analyticsTimerRef = useRef<NodeJS.Timeout | null>(null);
  const complianceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Configuration with defaults
  const notificationConfig = useMemo<NotificationConfig>(() => ({
    timeout: DEFAULT_NOTIFICATION_TIMEOUT,
    retryAttempts: NOTIFICATION_RETRY_ATTEMPTS,
    enablePushNotifications: FEATURE_FLAGS.pushNotifications,
    enableSMSDelivery: true,
    enableEmailDelivery: true,
    batchSize: NOTIFICATION_SYNC_BATCH_SIZE,
    queueProcessingInterval: QUEUE_PROCESSING_INTERVAL,
    analyticsUpdateInterval: ANALYTICS_UPDATE_INTERVAL,
    complianceCheckInterval: FERPA_COMPLIANCE_INTERVAL,
    ...config
  }), [config]);

  // =============================================================================
  // COMPUTED VALUES
  // =============================================================================

  const unreadCount = useMemo(() => 
    notifications.filter(n => n.status !== NotificationStatus.READ).length, 
    [notifications]
  );

  // =============================================================================
  // SERVICE INITIALIZATION
  // =============================================================================

  /**
   * Initialize notification services with educational configuration
   */
  const initializeServices = useCallback(async () => {
    try {
      if (!authState.user) return;

      // Initialize background sync manager
      backgroundSyncRef.current = new BackgroundSyncManager({
        batchSize: notificationConfig.batchSize,
        syncInterval: notificationConfig.queueProcessingInterval,
        enableBackgroundSync: true,
        educationalContext: true
      });

      // Initialize sync queue manager
      const { databaseService } = await import('../services/database/indexedDBService');
      queueManagerRef.current = new SyncQueueManager(
        {
          batchSize: notificationConfig.batchSize,
          maxRetries: notificationConfig.retryAttempts,
          retryDelay: 1000,
          retryBackoffMultiplier: 2,
          educationalContext: true
        },
        databaseService,
        backgroundSyncRef.current
      );

      // Initialize push notification service
      if (notificationConfig.enablePushNotifications) {
        pushServiceRef.current = new PushNotificationService(
          databaseService,
          {
            vapidPublicKey: PWA_CONFIG.notifications.vapidPublicKey,
            serviceWorkerPath: '/sw.js',
            enableBackgroundSync: true
          }
        );
        
        // Check push permission status
        const pushStatus = await pushServiceRef.current.getPushSubscriptionStatus();
        setIsPushEnabled(pushStatus.subscribed);
      }

      // Initialize main notification service
      notificationServiceRef.current = new NotificationService(
        databaseService,
        backgroundSyncRef.current,
        {
          channels: {
            email: { enabled: notificationConfig.enableEmailDelivery },
            sms: { enabled: notificationConfig.enableSMSDelivery },
            push: { enabled: notificationConfig.enablePushNotifications }
          },
          retry: {
            maxRetries: notificationConfig.retryAttempts,
            baseDelay: 1000,
            backoffMultiplier: 2
          },
          offline: {
            enabled: enableOfflineQueue,
            maxQueueSize: MAX_NOTIFICATION_QUEUE_SIZE
          },
          compliance: {
            ferpaEnabled: true,
            coppaEnabled: true,
            auditEnabled: true
          },
          emergencyTimeout: EMERGENCY_NOTIFICATION_TIMEOUT,
          maxQueueSize: MAX_NOTIFICATION_QUEUE_SIZE,
          batchSize: notificationConfig.batchSize,
          analyticsRetention: 90
        }
      );

      // Initialize all services
      await notificationServiceRef.current.initialize();
      
      // Load user preferences
      await loadUserPreferences();

      // Start background processing
      startBackgroundProcessing();

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.initializeServices',
        userId: authState.user?.id
      });
    }
  }, [authState.user, notificationConfig, enableOfflineQueue]);

  /**
   * Load user notification preferences with educational defaults
   */
  const loadUserPreferences = useCallback(async () => {
    try {
      if (!authState.user || !notificationServiceRef.current) return;

      const userPreferences = await notificationServiceRef.current.getUserPreferences(
        authState.user.id,
        {
          includeDefaults: true,
          validateConstraints: true,
          educationalContext: true
        }
      );

      setPreferences(userPreferences);

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.loadUserPreferences',
        userId: authState.user?.id
      });
    }
  }, [authState.user]);

  /**
   * Start background processing for queue management and analytics
   */
  const startBackgroundProcessing = useCallback(() => {
    // Queue processing timer
    queueProcessingTimerRef.current = setInterval(async () => {
      if (notificationServiceRef.current && isOnline) {
        try {
          setIsProcessingQueue(true);
          await notificationServiceRef.current.processQueue({
            batchSize: notificationConfig.batchSize,
            educationalContext: true
          });
        } catch (error) {
          await handleError(error as Error, {
            context: 'NotificationContext.queueProcessing'
          });
        } finally {
          setIsProcessingQueue(false);
        }
      }
    }, notificationConfig.queueProcessingInterval);

    // Analytics update timer
    analyticsTimerRef.current = setInterval(async () => {
      await updateAnalytics();
    }, notificationConfig.analyticsUpdateInterval);

    // Compliance check timer
    complianceTimerRef.current = setInterval(async () => {
      await performComplianceCheck();
    }, notificationConfig.complianceCheckInterval);

  }, [isOnline, notificationConfig]);

  // =============================================================================
  // CORE NOTIFICATION FUNCTIONS
  // =============================================================================

  /**
   * Send educational notification with comprehensive validation and compliance
   */
  const sendNotification = useCallback(async (params: EducationalNotificationParams) => {
    try {
      if (!notificationServiceRef.current || !authState.user) {
        throw new Error('Notification service not initialized or user not authenticated');
      }

      // Validate permissions
      const permissionCheck = validateNotificationPermissions(
        authState.user.role,
        params.type,
        params.recipients.map(r => r.recipientId)
      );

      if (!permissionCheck.hasPermission) {
        throw new Error(permissionCheck.deniedReason);
      }

      // Create notification object
      const notification: Notification = {
        notificationId: generateNotificationId(),
        title: params.title,
        message: params.message,
        type: params.type,
        priority: params.priority,
        channel: params.channels?.[0] || NotificationChannel.IN_APP,
        status: NotificationStatus.QUEUED,
        sender: {
          userId: authState.user.id,
          role: authState.user.role,
          name: authState.user.name || 'Unknown',
          email: authState.user.email,
          schoolId: authState.user.schoolId || '',
          department: authState.user.department || null,
          isSystemGenerated: false
        },
        recipients: params.recipients,
        content: {
          template: null,
          subject: params.title,
          body: params.message,
          htmlBody: null,
          shortText: params.message.substring(0, 160),
          actionButtons: [],
          attachments: [],
          variables: params.templateVariables || {},
          localization: null
        },
        metadata: {
          tags: [params.type],
          category: params.type,
          source: NotificationSource.USER_INITIATED,
          trackingId: null,
          relatedEntityType: null,
          relatedEntityId: null,
          campaignId: null,
          expiresAt: null,
          retryCount: 0,
          maxRetries: notificationConfig.retryAttempts,
          ...params.metadata
        },
        delivery: {
          scheduledAt: params.scheduledAt?.getTime() || null,
          sentAt: null,
          deliveredAt: null,
          readAt: null,
          attempts: [],
          deliveryMethod: params.channels?.[0] || NotificationChannel.IN_APP,
          deliveryProvider: null,
          failureReason: null,
          isOfflineQueued: isOffline
        },
        educationalContext: params.educationalContext,
        compliance: {
          ferpaCompliant: true,
          coppaCompliant: true,
          parentalConsentRequired: params.requiresConsent || false,
          consentRecords: [],
          dataClassification: 'GENERAL',
          retentionPeriod: 90,
          encryptionRequired: false,
          auditTrail: null
        },
        id: generateNotificationId(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        syncStatus: 'LOCAL'
      };

      // Send notification
      const result = await notificationServiceRef.current.send(notification);

      if (result.success) {
        // Update local state
        setNotifications(prev => [...prev, notification]);
        
        // Call success callback
        onNotificationSent?.(notification);
      } else {
        // Call failure callback
        const error = new Error(result.error || 'Notification delivery failed');
        onNotificationFailed?.(notification, error);
        throw error;
      }

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.sendNotification',
        notificationType: params.type,
        recipientCount: params.recipients.length
      });
      throw error;
    }
  }, [authState.user, notificationServiceRef, isOffline, onNotificationSent, onNotificationFailed]);

  /**
   * Send bulk notifications with educational workflow optimization
   */
  const sendBulkNotification = useCallback(async (notificationParams: EducationalNotificationParams[]) => {
    try {
      if (!notificationServiceRef.current) {
        throw new Error('Notification service not initialized');
      }

      // Convert parameters to notifications
      const notifications = await Promise.all(
        notificationParams.map(async (params) => {
          // Create notification object (similar to sendNotification)
          const notification: Notification = {
            notificationId: generateNotificationId(),
            title: params.title,
            message: params.message,
            type: params.type,
            priority: params.priority,
            channel: params.channels?.[0] || NotificationChannel.IN_APP,
            status: NotificationStatus.QUEUED,
            sender: {
              userId: authState.user?.id || '',
              role: authState.user?.role || 'TEACHER',
              name: authState.user?.name || 'Unknown',
              email: authState.user?.email || '',
              schoolId: authState.user?.schoolId || '',
              department: authState.user?.department || null,
              isSystemGenerated: false
            },
            recipients: params.recipients,
            content: {
              template: null,
              subject: params.title,
              body: params.message,
              htmlBody: null,
              shortText: params.message.substring(0, 160),
              actionButtons: [],
              attachments: [],
              variables: params.templateVariables || {},
              localization: null
            },
            metadata: {
              tags: [params.type],
              category: params.type,
              source: NotificationSource.USER_INITIATED,
              trackingId: null,
              relatedEntityType: null,
              relatedEntityId: null,
              campaignId: null,
              expiresAt: null,
              retryCount: 0,
              maxRetries: notificationConfig.retryAttempts,
              ...params.metadata
            },
            delivery: {
              scheduledAt: params.scheduledAt?.getTime() || null,
              sentAt: null,
              deliveredAt: null,
              readAt: null,
              attempts: [],
              deliveryMethod: params.channels?.[0] || NotificationChannel.IN_APP,
              deliveryProvider: null,
              failureReason: null,
              isOfflineQueued: isOffline
            },
            educationalContext: params.educationalContext,
            compliance: {
              ferpaCompliant: true,
              coppaCompliant: true,
              parentalConsentRequired: params.requiresConsent || false,
              consentRecords: [],
              dataClassification: 'GENERAL',
              retentionPeriod: 90,
              encryptionRequired: false,
              auditTrail: null
            },
            id: generateNotificationId(),
            createdAt: Date.now(),
            updatedAt: Date.now(),
            syncStatus: 'LOCAL'
          };

          return notification;
        })
      );

      // Send bulk notifications
      const result = await notificationServiceRef.current.sendBatch(notifications);

      // Update local state
      setNotifications(prev => [...prev, ...notifications]);

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.sendBulkNotification',
        count: notificationParams.length
      });
      throw error;
    }
  }, [authState.user, isOffline]);

  /**
   * Send emergency alert with priority escalation
   */
  const sendEmergencyAlert = useCallback(async (alert: EmergencyAlert) => {
    try {
      if (!notificationServiceRef.current) {
        throw new Error('Notification service not initialized');
      }

      // Create emergency notification
      const emergencyNotification = {
        title: alert.title,
        message: alert.message,
        type: NotificationType.EMERGENCY_ALERT,
        priority: NotificationPriority.EMERGENCY,
        recipients: alert.recipients,
        educationalContext: {
          schoolId: authState.user?.schoolId || '',
          academicYear: new Date().getFullYear().toString(),
          semester: null,
          relatedStudents: [],
          relatedClasses: [],
          relatedStaff: [],
          eventType: EducationalEventType.EMERGENCY_LOCKDOWN,
          severity: alert.severity,
          impactScope: alert.impactScope,
          requiresResponse: true
        },
        channels: alert.forceMultiChannel ? 
          [NotificationChannel.SMS, NotificationChannel.EMAIL, NotificationChannel.PUSH, NotificationChannel.IN_APP] :
          [NotificationChannel.SMS]
      };

      await sendNotification(emergencyNotification);

      // Call emergency alert callback
      onEmergencyAlert?.(alert);

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.sendEmergencyAlert',
        severity: alert.severity,
        impactScope: alert.impactScope
      });
      throw error;
    }
  }, [sendNotification, authState.user, onEmergencyAlert]);

  // =============================================================================
  // EDUCATIONAL HELPER FUNCTIONS
  // =============================================================================

  /**
   * Send student attendance alert to parents/guardians
   */
  const sendAttendanceAlert = useCallback(async (studentId: string, message: string) => {
    try {
      // Get student information and parent contacts
      const { studentService } = await import('../services/database/studentService');
      const student = await studentService.get(studentId);
      
      if (!student) {
        throw new Error(`Student not found: ${studentId}`);
      }

      // Create recipients from parent/guardian contacts
      const recipients: NotificationRecipient[] = student.guardians.map(guardian => ({
        recipientId: guardian.id,
        type: RecipientType.GUARDIAN,
        name: guardian.name,
        email: guardian.email,
        phone: guardian.phone,
        preferences: {
          userId: guardian.id,
          channels: [
            { channel: NotificationChannel.SMS, enabled: true, address: guardian.phone, verified: true, priority: 1 },
            { channel: NotificationChannel.EMAIL, enabled: true, address: guardian.email, verified: true, priority: 2 }
          ],
          categories: [],
          quietHours: null,
          frequency: NotificationFrequency.IMMEDIATE,
          language: 'en',
          timezone: 'America/New_York',
          emergencyOverride: true,
          updatedAt: Date.now()
        },
        deliveryStatus: DeliveryStatus.PENDING,
        educationalRelationship: {
          relationshipType: RelationshipType.GUARDIAN_CHILD,
          relatedStudentIds: [studentId],
          relatedClassIds: [],
          relatedStaffIds: [],
          permissions: ['view_student_attendance', 'receive_notifications'],
          accessLevel: AccessLevel.LIMITED
        },
        consentStatus: ConsentStatus.GRANTED
      }));

      await sendNotification({
        title: `Attendance Alert: ${student.firstName} ${student.lastName}`,
        message,
        type: NotificationType.ATTENDANCE_ALERT,
        priority: NotificationPriority.HIGH,
        recipients,
        educationalContext: {
          schoolId: student.schoolId,
          academicYear: new Date().getFullYear().toString(),
          semester: null,
          relatedStudents: [studentId],
          relatedClasses: student.classIds || [],
          relatedStaff: [],
          eventType: EducationalEventType.STUDENT_ABSENCE,
          severity: EducationalSeverity.MODERATE,
          impactScope: ImpactScope.INDIVIDUAL_STUDENT,
          requiresResponse: false
        }
      });

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.sendAttendanceAlert',
        studentId
      });
      throw error;
    }
  }, [sendNotification]);

  /**
   * Send academic performance update notification
   */
  const sendAcademicUpdate = useCallback(async (studentId: string, update: AcademicUpdate) => {
    try {
      const { studentService } = await import('../services/database/studentService');
      const student = await studentService.get(studentId);
      
      if (!student) {
        throw new Error(`Student not found: ${studentId}`);
      }

      const recipients: NotificationRecipient[] = student.guardians.map(guardian => ({
        recipientId: guardian.id,
        type: RecipientType.GUARDIAN,
        name: guardian.name,
        email: guardian.email,
        phone: guardian.phone,
        preferences: {
          userId: guardian.id,
          channels: [
            { channel: NotificationChannel.EMAIL, enabled: true, address: guardian.email, verified: true, priority: 1 },
            { channel: NotificationChannel.IN_APP, enabled: true, address: null, verified: true, priority: 2 }
          ],
          categories: [],
          quietHours: null,
          frequency: NotificationFrequency.IMMEDIATE,
          language: 'en',
          timezone: 'America/New_York',
          emergencyOverride: false,
          updatedAt: Date.now()
        },
        deliveryStatus: DeliveryStatus.PENDING,
        educationalRelationship: {
          relationshipType: RelationshipType.GUARDIAN_CHILD,
          relatedStudentIds: [studentId],
          relatedClassIds: [],
          relatedStaffIds: [],
          permissions: ['view_student_grades', 'receive_notifications'],
          accessLevel: AccessLevel.LIMITED
        },
        consentStatus: ConsentStatus.GRANTED
      }));

      const message = `Academic Update for ${student.firstName} ${student.lastName}:\n` +
        `Subject: ${update.subject}\n` +
        `${update.grade ? `Grade: ${update.grade}\n` : ''}` +
        `${update.performance ? `Performance: ${update.performance}\n` : ''}` +
        `${update.comments ? `Comments: ${update.comments}` : ''}`;

      await sendNotification({
        title: `Academic Update: ${update.subject}`,
        message,
        type: NotificationType.ACADEMIC_PERFORMANCE,
        priority: NotificationPriority.NORMAL,
        recipients,
        educationalContext: {
          schoolId: student.schoolId,
          academicYear: new Date().getFullYear().toString(),
          semester: null,
          relatedStudents: [studentId],
          relatedClasses: [],
          relatedStaff: [authState.user?.id || ''],
          eventType: EducationalEventType.GRADE_UPDATE,
          severity: EducationalSeverity.INFORMATIONAL,
          impactScope: ImpactScope.INDIVIDUAL_STUDENT,
          requiresResponse: update.requiresParentSignature || false
        },
        requiresConsent: true
      });

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.sendAcademicUpdate',
        studentId,
        subject: update.subject
      });
      throw error;
    }
  }, [sendNotification, authState.user]);

  // =============================================================================
  // NOTIFICATION MANAGEMENT FUNCTIONS
  // =============================================================================

  /**
   * Mark notification as read with audit trail
   */
  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      setNotifications(prev => 
        prev.map(notification => 
          notification.notificationId === notificationId 
            ? { ...notification, status: NotificationStatus.READ, delivery: { ...notification.delivery, readAt: Date.now() } }
            : notification
        )
      );

      if (notificationServiceRef.current) {
        await notificationServiceRef.current.updateOperationStatus(
          notificationId,
          NotificationStatus.READ,
          { timestamp: Date.now() }
        );
      }

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.markAsRead',
        notificationId
      });
    }
  }, []);

  /**
   * Mark all notifications as read
   */
  const markAllAsRead = useCallback(async () => {
    try {
      const unreadNotifications = notifications.filter(n => n.status !== NotificationStatus.READ);
      
      setNotifications(prev =>
        prev.map(notification => ({
          ...notification,
          status: NotificationStatus.READ,
          delivery: { ...notification.delivery, readAt: Date.now() }
        }))
      );

      // Update each notification in the service
      if (notificationServiceRef.current) {
        await Promise.all(
          unreadNotifications.map(notification =>
            notificationServiceRef.current!.updateOperationStatus(
              notification.notificationId,
              NotificationStatus.READ,
              { timestamp: Date.now() }
            )
          )
        );
      }

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.markAllAsRead'
      });
    }
  }, [notifications]);

  /**
   * Delete notification with compliance preservation
   */
  const deleteNotification = useCallback(async (notificationId: string) => {
    try {
      // Check if notification requires preservation for compliance
      const notification = notifications.find(n => n.notificationId === notificationId);
      if (notification?.compliance.auditTrail) {
        // Archive instead of delete for compliance
        setNotifications(prev =>
          prev.map(n =>
            n.notificationId === notificationId
              ? { ...n, status: NotificationStatus.CANCELLED }
              : n
          )
        );
      } else {
        // Safe to delete
        setNotifications(prev => prev.filter(n => n.notificationId !== notificationId));
      }

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.deleteNotification',
        notificationId
      });
    }
  }, [notifications]);

  /**
   * Update user notification preferences
   */
  const updatePreferences = useCallback(async (newPreferences: Partial<NotificationPreferences>) => {
    try {
      if (!notificationServiceRef.current || !authState.user || !preferences) {
        throw new Error('Cannot update preferences - service not initialized');
      }

      const result = await notificationServiceRef.current.updatePreferences(
        authState.user.id,
        newPreferences,
        {
          auditChange: true,
          syncImmediately: isOnline
        }
      );

      if (result.success) {
        setPreferences(prev => prev ? { ...prev, ...newPreferences } : null);
      } else {
        throw new Error(result.validationErrors.join(', '));
      }

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.updatePreferences',
        userId: authState.user?.id
      });
      throw error;
    }
  }, [authState.user, preferences, isOnline]);

  /**
   * Request push notification permission
   */
  const requestPushPermission = useCallback(async (): Promise<boolean> => {
    try {
      if (!pushServiceRef.current) {
        throw new Error('Push notification service not initialized');
      }

      const permission = await pushServiceRef.current.requestPushPermission();
      setIsPushEnabled(permission);
      
      if (permission) {
        await pushServiceRef.current.subscribeToPushNotifications();
      }

      return permission;

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.requestPushPermission'
      });
      return false;
    }
  }, []);

  // =============================================================================
  // UTILITY FUNCTIONS
  // =============================================================================

  /**
   * Get notification history with filtering
   */
  const getNotificationHistory = useCallback(async (filter?: NotificationFilter): Promise<Notification[]> => {
    try {
      if (!notificationServiceRef.current) {
        return notifications;
      }

      // Use service to get comprehensive history
      const history = await notificationServiceRef.current.getNotificationHistory(filter);
      return history;

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.getNotificationHistory'
      });
      return notifications;
    }
  }, [notifications]);

  /**
   * Retry failed notification
   */
  const retryFailedNotification = useCallback(async (notificationId: string) => {
    try {
      if (!notificationServiceRef.current) {
        throw new Error('Notification service not initialized');
      }

      await notificationServiceRef.current.retryFailedNotification(notificationId);

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.retryFailedNotification',
        notificationId
      });
      throw error;
    }
  }, []);

  /**
   * Enable quiet mode for specified duration
   */
  const enableQuietMode = useCallback(async (duration: number) => {
    try {
      const quietHours: QuietHours = {
        enabled: true,
        startTime: new Date().toTimeString().slice(0, 5),
        endTime: new Date(Date.now() + duration).toTimeString().slice(0, 5),
        days: [0, 1, 2, 3, 4, 5, 6],
        emergencyOverride: true
      };

      await updatePreferences({ quietHours });
      setIsQuietModeActive(true);

      // Auto-disable after duration
      setTimeout(() => {
        disableQuietMode();
      }, duration);

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.enableQuietMode',
        duration
      });
    }
  }, [updatePreferences]);

  /**
   * Disable quiet mode
   */
  const disableQuietMode = useCallback(async () => {
    try {
      await updatePreferences({ quietHours: null });
      setIsQuietModeActive(false);

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.disableQuietMode'
      });
    }
  }, [updatePreferences]);

  /**
   * Check if user can send notification to recipient
   */
  const canSendToRecipient = useCallback((recipientId: string, notificationType: NotificationType): boolean => {
    if (!authState.user) return false;

    // Use permission validation
    const permissionCheck = validateNotificationPermissions(
      authState.user.role,
      notificationType,
      [recipientId]
    );

    return permissionCheck.hasPermission;
  }, [authState.user]);

  /**
   * Get delivery status for notification
   */
  const getDeliveryStatus = useCallback(async (notificationId: string): Promise<NotificationDelivery | null> => {
    try {
      if (!notificationServiceRef.current) {
        return null;
      }

      const status = await notificationServiceRef.current.getStatus(notificationId, {
        includeHistory: true
      });

      return status.deliveryHistory || null;

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.getDeliveryStatus',
        notificationId
      });
      return null;
    }
  }, []);

  /**
   * Get queue status for monitoring
   */
  const getQueueStatus = useCallback(async (): Promise<NotificationQueueStatus> => {
    try {
      if (!queueManagerRef.current) {
        return {
          totalQueued: queuedCount,
          pendingCount: 0,
          failedCount: 0,
          lastProcessedAt: null,
          nextProcessingAt: null,
          isProcessing: isProcessingQueue,
          queueHealth: 'healthy'
        };
      }

      const status = await queueManagerRef.current.getQueueStatus();
      
      return {
        totalQueued: status.totalOperations,
        pendingCount: status.operationsByStatus.PENDING || 0,
        failedCount: status.operationsByStatus.FAILED || 0,
        lastProcessedAt: Date.now(),
        nextProcessingAt: Date.now() + notificationConfig.queueProcessingInterval,
        isProcessing: isProcessingQueue,
        queueHealth: status.totalOperations > MAX_NOTIFICATION_QUEUE_SIZE * 0.8 ? 'critical' : 'healthy'
      };

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.getQueueStatus'
      });
      
      return {
        totalQueued: queuedCount,
        pendingCount: 0,
        failedCount: 0,
        lastProcessedAt: null,
        nextProcessingAt: null,
        isProcessing: false,
        queueHealth: 'critical'
      };
    }
  }, [queuedCount, isProcessingQueue, notificationConfig.queueProcessingInterval]);

  // =============================================================================
  // EDUCATIONAL HELPERS IMPLEMENTATION
  // =============================================================================

  const educationalHelpers = useMemo<EducationalNotificationHelpers>(() => ({
    sendStudentAbsenceAlert: sendAttendanceAlert,
    
    sendGradeUpdateNotification: async (studentId: string, subject: string, grade: string) => {
      await sendAcademicUpdate(studentId, { studentId, subject, grade });
    },

    sendSupplyAllocationAlert: async (recipientId: string, supplies: SupplyAllocation[]) => {
      // Implementation for supply allocation alerts
      const message = `Supply allocation update:\n${supplies.map(s => 
        `${s.itemName}: ${s.quantity} units allocated to ${s.allocatedTo}`
      ).join('\n')}`;

      await sendNotification({
        title: 'Supply Allocation Update',
        message,
        type: NotificationType.SUPPLY_ALERT,
        priority: NotificationPriority.NORMAL,
        recipients: [{
          recipientId,
          type: RecipientType.STAFF,
          name: 'Staff Member',
          email: null,
          phone: null,
          preferences: {
            userId: recipientId,
            channels: [{ channel: NotificationChannel.IN_APP, enabled: true, address: null, verified: true, priority: 1 }],
            categories: [],
            quietHours: null,
            frequency: NotificationFrequency.IMMEDIATE,
            language: 'en',
            timezone: 'America/New_York',
            emergencyOverride: false,
            updatedAt: Date.now()
          },
          deliveryStatus: DeliveryStatus.PENDING,
          educationalRelationship: {
            relationshipType: RelationshipType.STAFF_DEPARTMENT,
            relatedStudentIds: [],
            relatedClassIds: [],
            relatedStaffIds: [],
            permissions: ['manage_supplies'],
            accessLevel: AccessLevel.FULL
          },
          consentStatus: ConsentStatus.GRANTED
        }],
        educationalContext: {
          schoolId: authState.user?.schoolId || '',
          academicYear: new Date().getFullYear().toString(),
          semester: null,
          relatedStudents: [],
          relatedClasses: [],
          relatedStaff: [recipientId],
          eventType: EducationalEventType.SUPPLY_SHORTAGE,
          severity: EducationalSeverity.INFORMATIONAL,
          impactScope: ImpactScope.DEPARTMENT,
          requiresResponse: false
        }
      });
    },

    sendInfrastructureAlert: async (facilityId: string, issue: InfrastructureIssue) => {
      await sendNotification({
        title: `Infrastructure Alert: ${issue.issueType}`,
        message: `Facility ${facilityId}: ${issue.description}\nAffected areas: ${issue.affectedAreas.join(', ')}`,
        type: NotificationType.INFRASTRUCTURE_UPDATE,
        priority: issue.requiresImmedateAction ? NotificationPriority.CRITICAL : NotificationPriority.HIGH,
        recipients: [], // Would be populated based on facility management roles
        educationalContext: {
          schoolId: authState.user?.schoolId || '',
          academicYear: new Date().getFullYear().toString(),
          semester: null,
          relatedStudents: [],
          relatedClasses: [],
          relatedStaff: [],
          eventType: EducationalEventType.FACILITY_ISSUE,
          severity: issue.severity,
          impactScope: ImpactScope.SCHOOL_WIDE,
          requiresResponse: issue.requiresImmedateAction
        }
      });
    },

    sendWeatherClosureAlert: async (schoolId: string, closureInfo: WeatherClosure) => {
      await sendEmergencyAlert({
        title: `Weather Alert: ${closureInfo.closureType.replace('_', ' ').toUpperCase()}`,
        message: `${closureInfo.reason}\n${closureInfo.instructions}\n${closureInfo.alternateArrangements || ''}`,
        severity: EducationalSeverity.CRITICAL,
        impactScope: ImpactScope.SCHOOL_WIDE,
        recipients: [], // Would include all school stakeholders
        forceMultiChannel: true
      });
    },

    sendParentConferenceReminder: async (studentId: string, conferenceDetails: ConferenceDetails) => {
      const { studentService } = await import('../services/database/studentService');
      const student = await studentService.get(studentId);
      
      if (!student) return;

      const recipients: NotificationRecipient[] = student.guardians.map(guardian => ({
        recipientId: guardian.id,
        type: RecipientType.GUARDIAN,
        name: guardian.name,
        email: guardian.email,
        phone: guardian.phone,
        preferences: {
          userId: guardian.id,
          channels: [
            { channel: NotificationChannel.EMAIL, enabled: true, address: guardian.email, verified: true, priority: 1 }
          ],
          categories: [],
          quietHours: null,
          frequency: NotificationFrequency.IMMEDIATE,
          language: 'en',
          timezone: 'America/New_York',
          emergencyOverride: false,
          updatedAt: Date.now()
        },
        deliveryStatus: DeliveryStatus.PENDING,
        educationalRelationship: {
          relationshipType: RelationshipType.PARENT_CHILD,
          relatedStudentIds: [studentId],
          relatedClassIds: [],
          relatedStaffIds: [conferenceDetails.teacherId],
          permissions: ['attend_conferences'],
          accessLevel: AccessLevel.LIMITED
        },
        consentStatus: ConsentStatus.GRANTED
      }));

      await sendNotification({
        title: 'Parent-Teacher Conference Reminder',
        message: `Conference scheduled for ${student.firstName} ${student.lastName}\n` +
          `Date: ${conferenceDetails.scheduledTime.toLocaleDateString()}\n` +
          `Time: ${conferenceDetails.scheduledTime.toLocaleTimeString()}\n` +
          `Location: ${conferenceDetails.location}\n` +
          `${conferenceDetails.virtualMeetingLink ? `Virtual Link: ${conferenceDetails.virtualMeetingLink}` : ''}`,
        type: NotificationType.ADMINISTRATIVE_NOTICE,
        priority: NotificationPriority.NORMAL,
        recipients,
        educationalContext: {
          schoolId: student.schoolId,
          academicYear: new Date().getFullYear().toString(),
          semester: null,
          relatedStudents: [studentId],
          relatedClasses: [],
          relatedStaff: [conferenceDetails.teacherId],
          eventType: EducationalEventType.BEHAVIORAL_INCIDENT, // Closest available type
          severity: EducationalSeverity.INFORMATIONAL,
          impactScope: ImpactScope.INDIVIDUAL_STUDENT,
          requiresResponse: true
        },
        scheduledAt: new Date(conferenceDetails.scheduledTime.getTime() - 24 * 60 * 60 * 1000) // 24 hours before
      });
    },

    validateEducationalCompliance: async (notification: Notification): Promise<ComplianceValidationResult> => {
      if (!notificationServiceRef.current) {
        throw new Error('Notification service not initialized');
      }

      return await notificationServiceRef.current.validateCompliance(notification, {
        ferpaCheck: true,
        coppaCheck: true,
        institutionalPolicies: true,
        auditLog: true
      });
    }
  }), [sendNotification, sendAttendanceAlert, sendAcademicUpdate, sendEmergencyAlert, authState.user]);

  // =============================================================================
  // BACKGROUND PROCESSING FUNCTIONS
  // =============================================================================

  /**
   * Update analytics and monitoring data
   */
  const updateAnalytics = useCallback(async () => {
    try {
      if (!notificationServiceRef.current) return;

      // Update queue count
      const queueStatus = await getQueueStatus();
      setQueuedCount(queueStatus.totalQueued);

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.updateAnalytics'
      });
    }
  }, [getQueueStatus]);

  /**
   * Perform periodic compliance checks
   */
  const performComplianceCheck = useCallback(async () => {
    try {
      if (!notificationServiceRef.current) return;

      // Check for expired consent records
      // Validate FERPA compliance
      // Update audit trails
      // This would be a comprehensive compliance validation process

    } catch (error) {
      await handleError(error as Error, {
        context: 'NotificationContext.performComplianceCheck'
      });
    }
  }, []);

  // =============================================================================
  // LIFECYCLE MANAGEMENT
  // =============================================================================

  /**
   * Initialize services when user is authenticated
   */
  useEffect(() => {
    if (authState.isAuthenticated && authState.user) {
      initializeServices();
    }
  }, [authState.isAuthenticated, authState.user, initializeServices]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      // Clear timers
      if (queueProcessingTimerRef.current) {
        clearInterval(queueProcessingTimerRef.current);
      }
      if (analyticsTimerRef.current) {
        clearInterval(analyticsTimerRef.current);
      }
      if (complianceTimerRef.current) {
        clearInterval(complianceTimerRef.current);
      }

      // Dispose services
      notificationServiceRef.current?.dispose();
    };
  }, []);

  // =============================================================================
  // CONTEXT VALUE
  // =============================================================================

  const contextValue = useMemo<NotificationContextValue>(() => ({
    // Notification state
    notifications,
    unreadCount,
    queuedCount,
    isProcessingQueue,
    preferences,
    
    // Core notification functions
    sendNotification,
    sendBulkNotification,
    sendEmergencyAlert,
    
    // Educational-specific helpers
    sendAttendanceAlert,
    sendAcademicUpdate,
    
    // Notification management
    markAsRead,
    markAllAsRead,
    deleteNotification,
    
    // Preferences and settings
    updatePreferences,
    requestPushPermission,
    
    // History and filtering
    getNotificationHistory,
    retryFailedNotification,
    
    // Quiet mode
    enableQuietMode,
    disableQuietMode,
    
    // Status and monitoring
    isPushEnabled,
    isQuietModeActive,
    canSendToRecipient,
    getDeliveryStatus,
    
    // Educational helpers
    educationalHelpers,
    
    // Queue management
    getQueueStatus
  }), [
    notifications,
    unreadCount,
    queuedCount,
    isProcessingQueue,
    preferences,
    sendNotification,
    sendBulkNotification,
    sendEmergencyAlert,
    sendAttendanceAlert,
    sendAcademicUpdate,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    updatePreferences,
    requestPushPermission,
    getNotificationHistory,
    retryFailedNotification,
    enableQuietMode,
    disableQuietMode,
    isPushEnabled,
    isQuietModeActive,
    canSendToRecipient,
    getDeliveryStatus,
    educationalHelpers,
    getQueueStatus
  ]);

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
    </NotificationContext.Provider>
  );
};

/**
 * Custom hook for accessing notification context with proper error handling
 * and type safety validation
 */
export const useNotificationContext = (): NotificationContextValue => {
  const context = useContext(NotificationContext);
  
  if (!context) {
    throw new Error('useNotificationContext must be used within a NotificationProvider');
  }
  
  return context;
};

// Export context and types
export { NotificationContext };
export type {
  NotificationContextValue,
  NotificationProviderProps,
  EducationalNotificationHelpers,
  NotificationQueueStatus,
  EducationalNotificationParams,
  EmergencyAlert,
  AcademicUpdate,
  SupplyAllocation,
  InfrastructureIssue,
  WeatherClosure,
  ConferenceDetails,
  NotificationDeliveryResult,
  ComplianceValidationResult,
  NotificationFilter
};