/**
 * Comprehensive TypeScript type definitions for the multi-channel notification system in the School Management System PWA.
 * Implements educational-specific notification types with offline-first queuing, role-based delivery, FERPA/COPPA compliance,
 * and multi-stakeholder communication including students, parents, guardians, and staff. Supports push notifications, SMS,
 * email, and in-app messaging with template management, delivery tracking, and educational context prioritization.
 * 
 * Features:
 * - Multi-channel delivery (SMS, Email, Push, In-App, System)
 * - Educational notification types (attendance, academic, emergency, administrative, supply, infrastructure, compliance)
 * - Role-based targeting with permission validation
 * - FERPA/COPPA compliance with consent management
 * - Offline-first queuing with background synchronization
 * - Template management with variable substitution and localization
 * - Delivery tracking with comprehensive status and retry logic
 * - Educational context with school hierarchy and academic information
 * - Emergency notifications with priority escalation
 * - Parent-teacher communication with preferences and scheduling
 *
 * @fileoverview Multi-channel notification system types for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// Import internal dependencies for user roles, authentication, educational entities, and synchronization
import { UserRole, AuthUser, NotificationPreferences } from './auth'; // v1.0.0 - Educational user roles and authentication
import { BaseEntity, SyncStatus } from './database'; // v1.0.0 - Database entity base and sync status
import { Student, Guardian } from './student'; // v1.0.0 - Student and guardian information
import { Staff } from './staff'; // v1.0.0 - Staff information and contact details

// Global notification system configuration constants for educational environments
export const NOTIFICATION_PRIORITIES = ['emergency', 'critical', 'high', 'normal', 'low'] as const;
export const NOTIFICATION_CHANNELS = ['email', 'sms', 'push', 'in_app', 'system'] as const;
export const EDUCATIONAL_NOTIFICATION_TYPES = ['attendance', 'academic', 'emergency', 'administrative', 'supply', 'infrastructure', 'compliance'] as const;
export const MAX_NOTIFICATION_RETRIES = 3;
export const NOTIFICATION_QUEUE_BATCH_SIZE = 50;
export const EMERGENCY_NOTIFICATION_TIMEOUT_MS = 30000; // 30 seconds for emergency notifications

/**
 * Educational notification type enumeration covering all aspects of school management communication and alerts
 * with specialized categories for different educational workflows and stakeholder needs.
 */
export enum NotificationType {
  // Attendance and student presence notifications
  ATTENDANCE_ALERT = 'attendance_alert', // Student absence or tardiness notifications
  
  // Academic performance and educational progress
  ACADEMIC_PERFORMANCE = 'academic_performance', // Grade updates, progress reports, academic achievements
  
  // Emergency and safety communications
  EMERGENCY_ALERT = 'emergency_alert', // Emergency lockdowns, weather alerts, safety incidents
  
  // Administrative and operational notices
  ADMINISTRATIVE_NOTICE = 'administrative_notice', // School policies, calendar changes, announcements
  
  // Supply and resource management
  SUPPLY_ALERT = 'supply_alert', // Low inventory, supply requests, allocation updates
  
  // Infrastructure and facility management
  INFRASTRUCTURE_UPDATE = 'infrastructure_update', // Facility maintenance, repairs, condition updates
  
  // Compliance and regulatory notifications
  COMPLIANCE_REMINDER = 'compliance_reminder', // FERPA consent, certification renewals, audit requirements
  
  // Report generation and distribution
  REPORT_DELIVERY = 'report_delivery', // Academic reports, progress cards, transcript delivery
  
  // System maintenance and technical updates
  SYSTEM_MAINTENANCE = 'system_maintenance' // System downtime, updates, technical notifications
}

/**
 * Notification priority levels for educational context with emergency and critical alert support
 * enabling appropriate escalation and delivery urgency based on educational impact.
 */
export enum NotificationPriority {
  EMERGENCY = 'emergency', // Immediate safety or security issues requiring instant attention
  CRITICAL = 'critical', // Urgent educational matters requiring rapid response
  HIGH = 'high', // Important notifications requiring timely attention
  NORMAL = 'normal', // Standard educational communications
  LOW = 'low' // Non-urgent informational notifications
}

/**
 * Multi-channel notification delivery options for comprehensive educational stakeholder communication
 * supporting various communication preferences and technological capabilities.
 */
export enum NotificationChannel {
  EMAIL = 'email', // Email delivery for detailed communications and formal notices
  SMS = 'sms', // SMS text messages for urgent and brief notifications
  PUSH = 'push', // Push notifications for mobile app users
  IN_APP = 'in_app', // In-application notifications within the PWA
  SYSTEM = 'system' // System-level notifications for administrative purposes
}

/**
 * Comprehensive notification status tracking for delivery confirmation and failure management
 * with detailed status lifecycle for offline-first and multi-channel delivery scenarios.
 */
export enum NotificationStatus {
  DRAFT = 'draft', // Notification created but not yet sent
  QUEUED = 'queued', // Notification queued for delivery
  SENDING = 'sending', // Notification currently being sent
  SENT = 'sent', // Notification successfully sent to delivery service
  DELIVERED = 'delivered', // Notification delivered to recipient device/inbox
  READ = 'read', // Notification opened/read by recipient
  FAILED = 'failed', // Notification delivery failed
  EXPIRED = 'expired', // Notification expired before delivery
  CANCELLED = 'cancelled' // Notification cancelled before delivery
}

/**
 * Educational recipient types for appropriate notification targeting and compliance management
 * supporting diverse educational stakeholder roles and relationships.
 */
export enum RecipientType {
  STUDENT = 'student', // Student recipients for academic and attendance notifications
  PARENT = 'parent', // Parent recipients for family communication
  GUARDIAN = 'guardian', // Guardian recipients with legal responsibility
  TEACHER = 'teacher', // Teacher recipients for educational coordination
  STAFF = 'staff', // School staff recipients for operational communication
  PRINCIPAL = 'principal', // Principal recipients for administrative oversight
  DISTRICT_ADMIN = 'district_admin', // District administrator recipients
  EXTERNAL = 'external' // External recipients (vendors, emergency services)
}

/**
 * Individual recipient delivery status tracking for notification delivery confirmation and failure analysis
 * providing granular delivery monitoring for multi-recipient notifications.
 */
export enum DeliveryStatus {
  PENDING = 'pending', // Delivery pending for this recipient
  SENT = 'sent', // Notification sent to this recipient
  DELIVERED = 'delivered', // Notification delivered to this recipient
  READ = 'read', // Notification read by this recipient
  BOUNCED = 'bounced', // Delivery bounced (invalid address/number)
  FAILED = 'failed', // Delivery failed for this recipient
  OPTED_OUT = 'opted_out' // Recipient has opted out of notifications
}

/**
 * Template categorization for educational notification organization and management
 * enabling efficient template management and appropriate content for different educational scenarios.
 */
export enum NotificationTemplateCategory {
  ATTENDANCE = 'attendance', // Attendance-related notification templates
  ACADEMIC = 'academic', // Academic performance and educational templates
  EMERGENCY = 'emergency', // Emergency and safety notification templates
  ADMINISTRATIVE = 'administrative', // Administrative and policy notification templates
  SUPPLY = 'supply', // Supply and resource management templates
  INFRASTRUCTURE = 'infrastructure', // Infrastructure and facility templates
  COMPLIANCE = 'compliance', // Compliance and regulatory templates
  REPORT = 'report' // Report delivery and academic communication templates
}

/**
 * Notification action types for interactive educational communication and user engagement
 * enabling recipients to take appropriate actions directly from notifications.
 */
export enum ActionType {
  LINK = 'link', // Navigate to external or internal link
  BUTTON = 'button', // Interactive button action
  REPLY = 'reply', // Reply to the notification or sender
  CONFIRM = 'confirm', // Confirm receipt or acknowledge notification
  DISMISS = 'dismiss' // Dismiss or mark notification as handled
}

/**
 * Educational attachment categorization for proper document classification and access control
 * supporting secure document distribution and appropriate access management.
 */
export enum AttachmentCategory {
  REPORT = 'report', // Academic reports, progress cards, transcripts
  FORM = 'form', // Forms requiring completion or signature
  DOCUMENT = 'document', // General documents and notices
  IMAGE = 'image', // Photos and visual documentation
  CERTIFICATE = 'certificate', // Certificates and credentials
  POLICY = 'policy' // Policies, procedures, and guidelines
}

/**
 * Notification source identification for audit trail and automated notification management
 * tracking the origin and context of notifications for accountability and debugging.
 */
export enum NotificationSource {
  USER_INITIATED = 'user_initiated', // Manually created by a user
  SYSTEM_AUTOMATED = 'system_automated', // Automatically generated by system rules
  SCHEDULED = 'scheduled', // Scheduled notification delivery
  TRIGGER_BASED = 'trigger_based', // Triggered by specific events or conditions
  EXTERNAL_API = 'external_api', // Initiated by external system integration
  EMERGENCY_SYSTEM = 'emergency_system' // Generated by emergency response systems
}

/**
 * Educational event types for context-specific notification handling and prioritization
 * providing educational context for appropriate notification routing and escalation.
 */
export enum EducationalEventType {
  STUDENT_ABSENCE = 'student_absence', // Student absence or tardiness
  GRADE_UPDATE = 'grade_update', // Academic grade or progress update
  BEHAVIORAL_INCIDENT = 'behavioral_incident', // Disciplinary or behavioral issue
  MEDICAL_ALERT = 'medical_alert', // Medical emergency or health concern
  EMERGENCY_LOCKDOWN = 'emergency_lockdown', // School emergency lockdown
  WEATHER_CLOSURE = 'weather_closure', // Weather-related school closure
  SUPPLY_SHORTAGE = 'supply_shortage', // Critical supply shortage
  FACILITY_ISSUE = 'facility_issue', // Infrastructure or facility problem
  POLICY_UPDATE = 'policy_update' // Policy or procedure change
}

/**
 * Educational severity levels for appropriate notification prioritization and response urgency
 * enabling proper escalation and response protocols based on educational impact.
 */
export enum EducationalSeverity {
  INFORMATIONAL = 'informational', // General information, no action required
  MINOR = 'minor', // Minor issue, optional action
  MODERATE = 'moderate', // Moderate issue requiring attention
  SERIOUS = 'serious', // Serious issue requiring prompt action
  CRITICAL = 'critical', // Critical issue requiring immediate action
  EMERGENCY = 'emergency' // Emergency requiring immediate response
}

/**
 * Impact scope for educational notifications to determine appropriate distribution and escalation
 * supporting targeted communication and appropriate stakeholder notification.
 */
export enum ImpactScope {
  INDIVIDUAL_STUDENT = 'individual_student', // Affects single student
  CLASS_LEVEL = 'class_level', // Affects entire class
  GRADE_LEVEL = 'grade_level', // Affects entire grade level
  DEPARTMENT = 'department', // Affects specific department
  SCHOOL_WIDE = 'school_wide', // Affects entire school
  DISTRICT_WIDE = 'district_wide' // Affects entire school district
}

/**
 * Consent types for different notification categories ensuring appropriate permission management
 * supporting COPPA and FERPA compliance with granular consent controls.
 */
export enum ConsentType {
  COMMUNICATION = 'communication', // General communication consent
  ACADEMIC_UPDATES = 'academic_updates', // Academic progress and performance updates
  EMERGENCY_CONTACT = 'emergency_contact', // Emergency and safety notifications
  MARKETING = 'marketing', // Marketing and promotional communications
  DATA_SHARING = 'data_sharing' // Data sharing with third parties
}

/**
 * Consent status tracking for ongoing compliance management and communication permission validation
 * ensuring appropriate consent management throughout the notification lifecycle.
 */
export enum ConsentStatus {
  GRANTED = 'granted', // Consent has been granted
  PENDING = 'pending', // Consent request pending approval
  DENIED = 'denied', // Consent has been denied
  REVOKED = 'revoked', // Previously granted consent has been revoked
  EXPIRED = 'expired' // Consent has expired and needs renewal
}

/**
 * Educational relationship types for appropriate notification targeting and permission management
 * supporting complex educational hierarchies and stakeholder relationships.
 */
export enum RelationshipType {
  PARENT_CHILD = 'parent_child', // Parent-child relationship
  GUARDIAN_CHILD = 'guardian_child', // Guardian-child relationship
  TEACHER_STUDENT = 'teacher_student', // Teacher-student relationship
  TEACHER_CLASS = 'teacher_class', // Teacher-class assignment
  PRINCIPAL_SCHOOL = 'principal_school', // Principal-school oversight
  STAFF_DEPARTMENT = 'staff_department', // Staff-department assignment
  ADMIN_DISTRICT = 'admin_district' // Administrator-district relationship
}

/**
 * Access levels for educational notification delivery based on recipient relationship and permissions
 * supporting role-based access control and appropriate information sharing.
 */
export enum AccessLevel {
  FULL = 'full', // Full access to all information
  LIMITED = 'limited', // Limited access to basic information
  VIEW_ONLY = 'view_only', // Read-only access to information
  EMERGENCY_ONLY = 'emergency_only' // Access only to emergency notifications
}

/**
 * Queue processing status tracking for notification batch management and offline operation support
 * enabling efficient batch processing and monitoring of notification queues.
 */
export enum QueueStatus {
  PENDING = 'pending', // Queue waiting to be processed
  PROCESSING = 'processing', // Queue currently being processed
  COMPLETED = 'completed', // Queue processing completed successfully
  FAILED = 'failed', // Queue processing failed
  CANCELLED = 'cancelled', // Queue processing cancelled
  OFFLINE_QUEUED = 'offline_queued' // Queue held for offline processing
}

/**
 * Notification frequency options for user preference and communication optimization
 * supporting personalized communication preferences and reducing notification fatigue.
 */
export enum NotificationFrequency {
  IMMEDIATE = 'immediate', // Immediate delivery for each notification
  BATCHED_HOURLY = 'batched_hourly', // Batched delivery every hour
  BATCHED_DAILY = 'batched_daily', // Batched delivery daily
  WEEKLY_DIGEST = 'weekly_digest' // Weekly digest summary
}

/**
 * Variable types for template content validation and formatting
 * supporting dynamic content generation with proper type safety and validation.
 */
export enum VariableType {
  STRING = 'string', // Text string variable
  NUMBER = 'number', // Numeric variable
  DATE = 'date', // Date/time variable
  BOOLEAN = 'boolean', // Boolean true/false variable
  LIST = 'list', // List/array variable
  URL = 'url' // URL/link variable
}

/**
 * Notification sender information with educational role context and system-generated notification support
 * providing complete sender identification and authorization for educational communications.
 */
export interface NotificationSender {
  userId: string; // Unique identifier for the sending user
  role: UserRole; // Educational role of the sender (DISTRICT_ADMIN, PRINCIPAL, TEACHER, SUPPLY_OFFICER)
  name: string; // Display name of the sender
  email: string; // Email address of the sender
  schoolId: string; // School identifier for the sender
  department: string | null; // Department or division of the sender
  isSystemGenerated: boolean; // Whether this is a system-generated notification
}

/**
 * Notification recipient with educational relationship context, delivery preferences, and consent management for COPPA compliance
 * supporting comprehensive recipient management with educational context and compliance requirements.
 */
export interface NotificationRecipient {
  recipientId: string; // Unique identifier for the recipient
  type: RecipientType; // Type of recipient (STUDENT, PARENT, GUARDIAN, TEACHER, etc.)
  name: string; // Display name of the recipient
  email: string | null; // Email address for email delivery
  phone: string | null; // Phone number for SMS delivery
  preferences: NotificationPreferences; // User notification preferences and channel settings
  deliveryStatus: DeliveryStatus; // Current delivery status for this recipient
  educationalRelationship: EducationalRelationship; // Educational relationship context
  consentStatus: ConsentStatus; // Consent status for notification delivery
}

/**
 * Rich notification content with template support, actions, attachments, and localization for educational context
 * providing comprehensive content management with educational-specific features and accessibility.
 */
export interface NotificationContent {
  template: NotificationTemplate | null; // Associated notification template
  subject: string; // Notification subject/title
  body: string; // Main notification content/message
  htmlBody: string | null; // Rich HTML version of the message
  shortText: string | null; // Abbreviated version for SMS/push notifications
  actionButtons: NotificationAction[]; // Interactive action buttons
  attachments: NotificationAttachment[]; // File attachments and documents
  variables: Record<string, unknown>; // Template variables for dynamic content
  localization: NotificationLocalization | null; // Localization and language settings
}

/**
 * Notification template configuration for reusable educational communication patterns with variable substitution
 * supporting standardized communication templates with educational context and customization.
 */
export interface NotificationTemplate {
  templateId: string; // Unique template identifier
  name: string; // Human-readable template name
  category: NotificationTemplateCategory; // Template category classification
  subjectTemplate: string; // Subject line template with variable placeholders
  bodyTemplate: string; // Message body template with variable placeholders
  htmlTemplate: string | null; // Rich HTML template with variable placeholders
  variables: TemplateVariable[]; // Available template variables and validation
  isSystem: boolean; // Whether this is a system-provided template
  isActive: boolean; // Whether template is currently active and available
  channels: NotificationChannel[]; // Supported delivery channels for this template
  educationalContext: TemplateEducationalContext; // Educational context and applicability
}

/**
 * Interactive notification actions with educational permission validation and authentication requirements
 * enabling recipients to take appropriate actions while maintaining security and compliance.
 */
export interface NotificationAction {
  actionId: string; // Unique action identifier
  label: string; // Display label for the action
  type: ActionType; // Type of action (LINK, BUTTON, REPLY, CONFIRM, DISMISS)
  url: string | null; // Target URL for link actions
  icon: string | null; // Icon identifier or URL for visual enhancement
  isPrimary: boolean; // Whether this is the primary action
  requiresAuth: boolean; // Whether action requires authentication
  educationalPermission: string | null; // Required educational permission for action
}

/**
 * Notification attachments with educational categorization and secure access control for sensitive documents
 * supporting secure document distribution with appropriate access controls and categorization.
 */
export interface NotificationAttachment {
  attachmentId: string; // Unique attachment identifier
  fileName: string; // Original filename of the attachment
  fileType: string; // MIME type of the file
  fileSize: number; // File size in bytes
  url: string; // URL or path to the attachment file
  isSecure: boolean; // Whether attachment requires secure access
  educationalCategory: AttachmentCategory; // Educational category of the attachment
  accessPermissions: string[]; // Required permissions to access attachment
}

/**
 * Notification metadata for tracking, categorization, expiration, and retry management in educational context
 * providing comprehensive metadata management for notification lifecycle and compliance.
 */
export interface NotificationMetadata {
  tags: string[]; // Classification tags for organization and filtering
  category: string | null; // Additional category classification
  source: NotificationSource; // Source of the notification
  trackingId: string | null; // External tracking identifier
  relatedEntityType: string | null; // Type of related educational entity
  relatedEntityId: string | null; // ID of related educational entity
  campaignId: string | null; // Campaign or batch identifier
  expiresAt: number | null; // Expiration timestamp (Unix timestamp)
  retryCount: number; // Number of delivery retry attempts made
  maxRetries: number; // Maximum number of retry attempts allowed
}

/**
 * Comprehensive delivery tracking with attempt history, timing information, and offline queue management
 * providing detailed delivery monitoring and troubleshooting capabilities.
 */
export interface NotificationDelivery {
  scheduledAt: number | null; // Scheduled delivery timestamp (Unix timestamp)
  sentAt: number | null; // Actual send timestamp (Unix timestamp)
  deliveredAt: number | null; // Delivery confirmation timestamp (Unix timestamp)
  readAt: number | null; // Read/open timestamp (Unix timestamp)
  attempts: DeliveryAttempt[]; // Detailed delivery attempt history
  deliveryMethod: NotificationChannel; // Channel used for delivery
  deliveryProvider: string | null; // External delivery service provider
  failureReason: string | null; // Reason for delivery failure
  isOfflineQueued: boolean; // Whether notification is queued for offline delivery
}

/**
 * Individual delivery attempt tracking for failure analysis and retry optimization
 * providing granular delivery attempt information for debugging and optimization.
 */
export interface DeliveryAttempt {
  attemptId: string; // Unique attempt identifier
  attemptNumber: number; // Sequential attempt number
  attemptedAt: number; // Attempt timestamp (Unix timestamp)
  status: DeliveryStatus; // Status of this delivery attempt
  errorCode: string | null; // Error code if attempt failed
  errorMessage: string | null; // Human-readable error message
  provider: string | null; // Delivery service provider for this attempt
  providerResponse: Record<string, unknown>; // Raw response from delivery provider
}

/**
 * Educational context for notifications including academic scope, impact assessment, and relationship tracking
 * providing comprehensive educational context for appropriate notification handling and compliance.
 */
export interface EducationalNotificationContext {
  schoolId: string; // School identifier for notification context
  academicYear: string; // Academic year for temporal context
  semester: string | null; // Semester or term for academic context
  relatedStudents: string[]; // Student IDs related to this notification
  relatedClasses: string[]; // Class IDs related to this notification
  relatedStaff: string[]; // Staff IDs related to this notification
  eventType: EducationalEventType; // Type of educational event triggering notification
  severity: EducationalSeverity; // Severity level of the educational event
  impactScope: ImpactScope; // Scope of impact for notification distribution
  requiresResponse: boolean; // Whether notification requires recipient response
}

/**
 * Educational compliance tracking for FERPA and COPPA requirements with consent management and audit trails
 * ensuring comprehensive compliance monitoring and documentation for educational notifications.
 */
export interface NotificationCompliance {
  ferpaCompliant: boolean; // Whether notification meets FERPA requirements
  coppaCompliant: boolean; // Whether notification meets COPPA requirements
  parentalConsentRequired: boolean; // Whether parental consent is required
  consentRecords: ConsentRecord[]; // Associated consent records
  dataClassification: string; // Data sensitivity classification
  retentionPeriod: number; // Data retention period in days
  encryptionRequired: boolean; // Whether encryption is required
  auditTrail: string | null; // Audit trail reference or identifier
}

/**
 * Detailed consent tracking for COPPA compliance with guardian approval and revocation management
 * supporting comprehensive consent management for educational notifications involving minors.
 */
export interface ConsentRecord {
  consentId: string; // Unique consent record identifier
  studentId: string; // Student ID associated with consent
  guardianId: string; // Guardian ID who provided consent
  consentType: ConsentType; // Type of consent granted
  status: ConsentStatus; // Current status of consent
  grantedAt: number | null; // Consent granted timestamp (Unix timestamp)
  expiresAt: number | null; // Consent expiration timestamp (Unix timestamp)
  revokedAt: number | null; // Consent revocation timestamp (Unix timestamp)
  ipAddress: string | null; // IP address when consent was granted
  userAgent: string | null; // User agent when consent was granted
}

/**
 * Educational relationship context for notification targeting and permission validation based on school hierarchy
 * supporting complex educational relationships and appropriate communication permissions.
 */
export interface EducationalRelationship {
  relationshipType: RelationshipType; // Type of educational relationship
  relatedStudentIds: string[]; // Student IDs related through this relationship
  relatedClassIds: string[]; // Class IDs related through this relationship
  relatedStaffIds: string[]; // Staff IDs related through this relationship
  permissions: string[]; // Permissions granted through this relationship
  accessLevel: AccessLevel; // Access level for notification delivery
}

/**
 * Notification queue management for batch processing, offline handling, and priority-based delivery in educational environments
 * supporting efficient queue management with educational context and priority handling.
 */
export interface NotificationQueue {
  queueId: string; // Unique queue identifier
  notificationIds: string[]; // Array of notification IDs in this queue
  priority: NotificationPriority; // Queue processing priority
  status: QueueStatus; // Current queue processing status
  batchSize: number; // Number of notifications to process in each batch
  scheduledAt: number | null; // Scheduled processing timestamp (Unix timestamp)
  processingStartedAt: number | null; // Processing start timestamp (Unix timestamp)
  completedAt: number | null; // Processing completion timestamp (Unix timestamp)
  retryCount: number; // Number of retry attempts for this queue
  maxRetries: number; // Maximum number of retry attempts allowed
  isOfflineQueue: boolean; // Whether this is an offline processing queue
  educationalContext: EducationalNotificationContext; // Educational context for the queue
}

/**
 * Comprehensive user notification preferences with channel selection, timing controls, and emergency override settings
 * supporting personalized notification management with educational context and emergency provisions.
 */
export interface NotificationPreferences {
  userId: string; // User ID for these preferences
  channels: ChannelPreference[]; // Channel-specific preferences
  categories: CategoryPreference[]; // Category-specific preferences
  quietHours: QuietHours | null; // Quiet hours configuration
  frequency: NotificationFrequency; // Notification delivery frequency
  language: string; // Preferred language for notifications
  timezone: string; // Timezone for notification scheduling
  emergencyOverride: boolean; // Whether emergency notifications override quiet hours
  updatedAt: number; // Last update timestamp (Unix timestamp)
}

/**
 * Individual channel preference configuration with verification status and priority ordering
 * supporting channel-specific preference management with delivery verification.
 */
export interface ChannelPreference {
  channel: NotificationChannel; // Notification channel
  enabled: boolean; // Whether channel is enabled for delivery
  address: string | null; // Delivery address (email, phone) for the channel
  verified: boolean; // Whether delivery address has been verified
  priority: number; // Priority order for channel selection (1 = highest)
}

/**
 * Category-specific notification preferences with channel selection and priority filtering
 * supporting fine-grained notification control by educational category and priority.
 */
export interface CategoryPreference {
  category: NotificationTemplateCategory; // Notification category
  enabled: boolean; // Whether category is enabled for delivery
  channels: NotificationChannel[]; // Enabled channels for this category
  minimumPriority: NotificationPriority; // Minimum priority level to deliver
}

/**
 * Quiet hours configuration with emergency override for appropriate notification timing
 * supporting work-life balance while ensuring emergency notifications are delivered.
 */
export interface QuietHours {
  enabled: boolean; // Whether quiet hours are enabled
  startTime: string; // Start time in HH:MM format
  endTime: string; // End time in HH:MM format
  days: number[]; // Days of week when quiet hours apply (0=Sunday, 6=Saturday)
  emergencyOverride: boolean; // Whether emergency notifications override quiet hours
}

/**
 * Localization configuration for multi-language educational notification support
 * supporting internationalization and accessibility for diverse educational communities.
 */
export interface NotificationLocalization {
  language: string; // Language code (e.g., 'en', 'es', 'fr')
  region: string | null; // Region code for regional variations
  translations: Record<string, string>; // Translation key-value pairs
  dateFormat: string; // Preferred date format for this locale
  timeFormat: string; // Preferred time format (12/24 hour)
  numberFormat: string; // Number formatting preference
}

/**
 * Template variable definition for dynamic content generation in educational notifications
 * supporting type-safe variable substitution with validation and default values.
 */
export interface TemplateVariable {
  name: string; // Variable name for template substitution
  type: VariableType; // Data type of the variable
  description: string; // Human-readable description of the variable
  required: boolean; // Whether variable is required for template
  defaultValue: string | null; // Default value if variable is not provided
  validation: VariableValidation | null; // Validation rules for the variable
}

/**
 * Validation rules for template variables to ensure proper content generation
 * supporting data validation and content quality control for educational notifications.
 */
export interface VariableValidation {
  pattern: string | null; // Regular expression pattern for validation
  minLength: number | null; // Minimum string length
  maxLength: number | null; // Maximum string length
  allowedValues: string[] | null; // List of allowed values (enum-like validation)
}

/**
 * Educational context for notification templates defining applicability and compliance requirements
 * supporting template management with educational context and compliance considerations.
 */
export interface TemplateEducationalContext {
  applicableRoles: UserRole[]; // User roles that can use this template
  schoolTypes: string[]; // Types of schools where template applies
  gradeLevels: string[]; // Grade levels where template is applicable
  departments: string[]; // Departments where template can be used
  complianceRequirements: string[]; // Compliance requirements for template usage
}

/**
 * Push notification subscription management for PWA notification delivery
 * supporting push notification delivery with subscription lifecycle management.
 */
export interface PushSubscription {
  subscriptionId: string; // Unique subscription identifier
  userId: string; // User ID associated with subscription
  endpoint: string; // Push service endpoint URL
  keys: PushKeys; // Encryption keys for push notifications
  deviceInfo: DeviceInfo; // Device information for compatibility
  isActive: boolean; // Whether subscription is active
  createdAt: number; // Subscription creation timestamp (Unix timestamp)
  lastUsed: number | null; // Last successful push timestamp (Unix timestamp)
}

/**
 * Push notification encryption keys for secure PWA notification delivery
 * supporting end-to-end encryption for push notifications with secure key management.
 */
export interface PushKeys {
  p256dh: string; // P-256 Diffie-Hellman public key for encryption
  auth: string; // Authentication secret for push encryption
}

/**
 * Device information for push notification compatibility and delivery optimization
 * supporting device-aware notification delivery and compatibility management.
 */
export interface DeviceInfo {
  userAgent: string; // Browser user agent string
  platform: string; // Operating system platform
  deviceType: string; // Device type (mobile, tablet, desktop)
  browserName: string; // Browser name and version
  browserVersion: string; // Browser version number
}

/**
 * Comprehensive notification filtering for administrative management and user notification history
 * supporting advanced filtering and search capabilities for notification management.
 */
export interface NotificationFilter {
  types: NotificationType[] | null; // Filter by notification types
  priorities: NotificationPriority[] | null; // Filter by priority levels
  channels: NotificationChannel[] | null; // Filter by delivery channels
  statuses: NotificationStatus[] | null; // Filter by notification statuses
  senders: string[] | null; // Filter by sender user IDs
  recipients: string[] | null; // Filter by recipient IDs
  dateRange: DateRange | null; // Filter by date range
  schoolIds: string[] | null; // Filter by school identifiers
  searchText: string | null; // Text search across notification content
}

/**
 * Date range configuration for time-based notification filtering and scheduling
 * supporting temporal filtering and scheduling operations for notifications.
 */
export interface DateRange {
  startDate: Date; // Start date of the range
  endDate: Date; // End date of the range
}

/**
 * Core notification entity with comprehensive educational context, multi-channel delivery, compliance tracking, and offline-first capabilities
 * serving as the primary notification entity with complete educational context and delivery management.
 */
export interface Notification extends BaseEntity {
  notificationId: string; // Unique notification identifier
  title: string; // Notification title/subject
  message: string; // Main notification message
  type: NotificationType; // Educational notification type
  priority: NotificationPriority; // Notification priority level
  channel: NotificationChannel; // Primary delivery channel
  status: NotificationStatus; // Current notification status
  sender: NotificationSender; // Notification sender information
  recipients: NotificationRecipient[]; // Array of notification recipients
  content: NotificationContent; // Rich notification content and attachments
  metadata: NotificationMetadata; // Notification metadata and tracking information
  delivery: NotificationDelivery; // Delivery tracking and history
  educationalContext: EducationalNotificationContext; // Educational context and relationships
  compliance: NotificationCompliance; // FERPA/COPPA compliance information
  // Inherited from BaseEntity: createdAt, updatedAt, syncStatus
}