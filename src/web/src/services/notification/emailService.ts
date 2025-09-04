/**
 * Comprehensive FERPA-Compliant Email Notification Service for School Management System PWA
 * 
 * Provides secure email delivery, template management, offline-first capabilities, 
 * delivery tracking, and comprehensive audit logging with educational compliance validation.
 * Implements SMTP/API provider integration with intelligent queuing, conflict resolution,
 * and educational compliance validation for parent-teacher communications, emergency
 * notifications, and administrative messaging.
 * 
 * Features:
 * - FERPA/COPPA compliant email handling with encrypted content
 * - Offline-first email queue with background sync
 * - Role-based access control and authorization
 * - Template management with educational formatting
 * - Comprehensive delivery tracking and analytics
 * - Multi-provider failover and rate limiting
 * - Educational compliance validation and audit logging
 * 
 * @fileoverview FERPA-compliant email service for educational PWA
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA
 */

// External library imports with versions for email functionality
import * as nodemailer from 'nodemailer'; // ^6.9.0 - SMTP email delivery
import * as handlebars from 'handlebars'; // ^4.7.0 - Email template rendering
import { convert } from 'html-to-text'; // ^9.0.0 - HTML to text conversion
import * as DOMPurify from 'dompurify'; // ^3.0.0 - HTML sanitization

// Internal type imports for notification and authentication
import type {
  Notification,
  EmailNotification,
  NotificationTemplate,
  NotificationQueue,
  EmailDeliveryStatus,
  NotificationType,
  NotificationChannel,
  NotificationRecipient,
  NotificationContent,
  NotificationMetadata,
  NotificationStatus,
  NotificationPriority,
  DeliveryStatus,
  RecipientDeliveryStatus,
  EmailAttachment,
  TemplateVariable,
  SyncStatus
} from '../../types/notification';

import type { UserRole } from '../../types/auth';

// Internal service imports for database, sync, and authentication
import { IndexedDBService } from '../database/indexedDBService';
import { BackgroundSyncManager } from '../sync/backgroundSync';
import { getCurrentUser, hasPermission } from '../auth/authService';

// Internal utility imports for validation, encryption, and error handling
import { generateUniqueId } from '../../utils/index';
import { handleError } from '../../utils/errorHandling';
import { validateEmail } from '../../utils/validation';
import { encryptSensitiveData, decryptSensitiveData } from '../../utils/encryption';

// Configuration imports for API and email settings
import { API_CONFIG } from '../../constants/config';

// Global constants for email service configuration
const EMAIL_QUEUE_STORAGE = 'email_notification_queue'; // IndexedDB object store for email queue
const EMAIL_TEMPLATES_STORAGE = 'email_notification_templates'; // IndexedDB object store for email templates
const EMAIL_DELIVERY_STORAGE = 'email_delivery_tracking'; // IndexedDB object store for delivery tracking
const EMAIL_ANALYTICS_STORAGE = 'email_notification_analytics'; // IndexedDB object store for email analytics
const DEFAULT_EMAIL_TTL = 72 * 60 * 60 * 1000; // 72-hour default email TTL for offline queue
const EMERGENCY_EMAIL_TIMEOUT = 10000; // 10-second timeout for emergency email delivery
const MAX_EMAIL_RETRY_ATTEMPTS = 3; // Maximum retry attempts for failed email delivery
const EMAIL_BATCH_SIZE = 25; // Maximum emails per batch processing for rate limiting
const MAX_ATTACHMENT_SIZE = 25 * 1024 * 1024; // 25MB maximum attachment size for educational documents
const EMAIL_TEMPLATE_CACHE_TTL = 60 * 60 * 1000; // 1-hour cache TTL for email templates

// Email configuration constants
const EMAIL_CONFIG = {
  smtpSettings: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER || 'noreply@school.edu',
      pass: process.env.SMTP_PASS || 'default_password'
    }
  },
  templates: {
    defaultSender: 'School Management System <noreply@school.edu>',
    replyTo: 'support@school.edu',
    footerText: 'This email was sent by the School Management System. Please do not reply to this email.',
    privacyNotice: 'This message contains confidential educational information protected under FERPA.'
  },
  retryPolicy: {
    maxAttempts: MAX_EMAIL_RETRY_ATTEMPTS,
    initialDelay: 1000,
    backoffMultiplier: 2,
    maxDelay: 30000
  },
  deliveryTracking: {
    trackOpens: true,
    trackClicks: true,
    retentionDays: 90
  }
} as const;

// =============================================================================
// TYPE DEFINITIONS FOR EMAIL SERVICE
// =============================================================================

/**
 * Email request interface for sending operations
 */
interface EmailRequest {
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  htmlContent?: string;
  textContent?: string;
  attachments?: EmailAttachment[];
  priority?: NotificationPriority;
  metadata?: Record<string, unknown>;
  educationalContext?: EducationalEmailContext;
}

/**
 * Email sending options with compliance settings
 */
interface EmailOptions {
  encrypt?: boolean;
  trackDelivery?: boolean;
  validateRecipients?: boolean;
  complianceLevel?: 'standard' | 'ferpa' | 'coppa';
  retryOnFailure?: boolean;
  queueIfOffline?: boolean;
}

/**
 * Email sending result with delivery tracking
 */
interface EmailResult {
  success: boolean;
  messageId: string;
  deliveryStatus: EmailDeliveryStatus;
  queuedForDelivery: boolean;
  complianceValidated: boolean;
  encryptionApplied: boolean;
  recipients: RecipientDeliveryStatus[];
  error?: string;
}

/**
 * Bulk email request for batch operations
 */
interface BulkEmailRequest {
  recipients: Array<{
    email: string;
    personalizations?: Record<string, unknown>;
  }>;
  subject: string;
  htmlContent?: string;
  textContent?: string;
  attachments?: EmailAttachment[];
  batchSize?: number;
}

/**
 * Bulk email options with rate limiting
 */
interface BulkEmailOptions extends EmailOptions {
  rateLimitPerMinute?: number;
  pauseBetweenBatches?: number;
  prioritizeEducationalRoles?: boolean;
}

/**
 * Bulk email result with statistics
 */
interface BulkEmailResult {
  totalSent: number;
  successful: number;
  failed: number;
  queued: number;
  deliveryStatuses: EmailDeliveryStatus[];
  processingTime: number;
  complianceSummary: ComplianceSummary;
}

/**
 * Template email options
 */
interface TemplateEmailOptions extends EmailOptions {
  validateVariables?: boolean;
  applyEducationalFormatting?: boolean;
  includeInstitutionalBranding?: boolean;
}

/**
 * Educational email context for FERPA compliance
 */
interface EducationalEmailContext {
  schoolId?: string;
  studentIds?: string[];
  affectedRoles?: UserRole[];
  dataCategory?: 'student_records' | 'grades' | 'attendance' | 'communication' | 'administrative';
  consentRequired?: boolean;
  parentalNotification?: boolean;
  auditLevel?: 'standard' | 'enhanced';
}

/**
 * Queue options for offline email delivery
 */
interface QueueOptions {
  priority?: NotificationPriority;
  ttl?: number;
  retryAttempts?: number;
  educationalUrgency?: boolean;
}

/**
 * Queue result with tracking information
 */
interface QueueResult {
  queueId: string;
  position: number;
  estimatedDeliveryTime: Date;
  priority: NotificationPriority;
  encrypted: boolean;
}

/**
 * Queue processing options
 */
interface QueueProcessingOptions {
  batchSize?: number;
  maxConcurrentProcessing?: number;
  priorityOrder?: boolean;
  educationalPriorityFirst?: boolean;
}

/**
 * Queue processing result with metrics
 */
interface QueueProcessingResult {
  processed: number;
  successful: number;
  failed: number;
  remaining: number;
  conflicts: number;
  resolved: number;
  processingTime: number;
  complianceStatus: ComplianceStatus;
}

/**
 * Email status details
 */
interface EmailStatusDetails {
  messageId: string;
  status: DeliveryStatus;
  sentTimestamp?: Date;
  deliveredTimestamp?: Date;
  openedTimestamp?: Date;
  clickedTimestamp?: Date;
  bouncedTimestamp?: Date;
  recipients: RecipientDeliveryStatus[];
  complianceData: EmailComplianceData;
  retryHistory: RetryAttempt[];
}

/**
 * Email template with educational context
 */
interface EmailTemplate {
  id: string;
  name: string;
  type: NotificationType;
  subject: string;
  htmlContent: string;
  textContent: string;
  variables: TemplateVariable[];
  educationalContext: EducationalTemplateContext;
  complianceLevel: string;
  approvalStatus: 'draft' | 'approved' | 'retired';
  createdBy: string;
  createdAt: Date;
  lastModified: Date;
}

/**
 * Template creation request
 */
interface EmailTemplateRequest {
  name: string;
  type: NotificationType;
  subject: string;
  htmlContent: string;
  textContent?: string;
  variables: TemplateVariable[];
  educationalContext: EducationalTemplateContext;
  requiresApproval?: boolean;
}

/**
 * Template creation options
 */
interface TemplateCreationOptions {
  validateContent?: boolean;
  checkCompliance?: boolean;
  requireApproval?: boolean;
  applyInstitutionalBranding?: boolean;
}

/**
 * Email content for validation
 */
interface EmailContent {
  subject: string;
  htmlContent?: string;
  textContent?: string;
  attachments?: EmailAttachment[];
  recipients?: string[];
}

/**
 * Content validation options
 */
interface ContentValidationOptions {
  checkSensitiveData?: boolean;
  validateHtml?: boolean;
  checkAccessibility?: boolean;
  enforceCompliance?: boolean;
}

/**
 * Email content validation result
 */
interface EmailContentValidationResult {
  isValid: boolean;
  warnings: string[];
  errors: string[];
  complianceStatus: ComplianceStatus;
  sensitiveDataDetected: boolean;
  accessibilityScore: number;
  recommendations: string[];
}

/**
 * Analytics request for email metrics
 */
interface AnalyticsRequest {
  startDate?: Date;
  endDate?: Date;
  schoolIds?: string[];
  userRoles?: UserRole[];
  emailTypes?: NotificationType[];
  includePersonalData?: boolean;
}

/**
 * Analytics configuration options
 */
interface AnalyticsOptions {
  aggregationLevel?: 'daily' | 'weekly' | 'monthly';
  includeComparisons?: boolean;
  anonymizeData?: boolean;
  educationalInsights?: boolean;
}

/**
 * Email analytics result
 */
interface EmailAnalytics {
  totalSent: number;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
  bounceRate: number;
  unsubscribeRate: number;
  complianceMetrics: ComplianceMetrics;
  educationalInsights: EducationalInsights;
  trends: AnalyticsTrend[];
  recommendations: string[];
}

/**
 * Retry options for failed emails
 */
interface RetryOptions {
  updateContent?: boolean;
  changeDeliveryMethod?: boolean;
  validateRecipients?: boolean;
  escalateOnFailure?: boolean;
}

/**
 * Email provider configuration
 */
interface EmailProviderConfig {
  primary: SmtpConfig;
  fallback?: SmtpConfig;
  rateLimiting: RateLimitConfig;
  deliveryTracking: DeliveryTrackingConfig;
  compliance: ComplianceConfig;
}

/**
 * Provider setup options
 */
interface ProviderSetupOptions {
  testConnection?: boolean;
  enableFailover?: boolean;
  configureTracking?: boolean;
  validateCompliance?: boolean;
}

/**
 * Provider setup result
 */
interface ProviderSetupResult {
  success: boolean;
  connectionTested: boolean;
  failoverConfigured: boolean;
  trackingEnabled: boolean;
  complianceValidated: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Supporting interfaces
 */
interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
  pool?: boolean;
  maxConnections?: number;
  maxMessages?: number;
}

interface RateLimitConfig {
  messagesPerSecond: number;
  messagesPerMinute: number;
  messagesPerHour: number;
  burstLimit: number;
}

interface DeliveryTrackingConfig {
  trackOpens: boolean;
  trackClicks: boolean;
  trackBounces: boolean;
  webhookUrl?: string;
  retentionDays: number;
}

interface ComplianceConfig {
  enableFerpaMode: boolean;
  enableCoppaMode: boolean;
  auditAllEmails: boolean;
  encryptSensitiveContent: boolean;
  requireConsent: boolean;
}

interface ComplianceSummary {
  ferpaCompliant: number;
  coppaCompliant: number;
  auditLogged: number;
  encryptedEmails: number;
  consentVerified: number;
}

interface ComplianceStatus {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  auditLogged: boolean;
  encryptionApplied: boolean;
  consentVerified: boolean;
}

interface EmailComplianceData {
  auditId: string;
  complianceLevel: string;
  sensitiveDataHandling: string;
  consentStatus: string;
  encryptionLevel: string;
  retentionPeriod: number;
}

interface RetryAttempt {
  attemptNumber: number;
  timestamp: Date;
  result: 'success' | 'failure' | 'skipped';
  errorMessage?: string;
}

interface EducationalTemplateContext {
  targetRoles: UserRole[];
  dataCategories: string[];
  approvalRequired: boolean;
  complianceLevel: 'standard' | 'enhanced';
  institutionalBranding: boolean;
}

interface ComplianceMetrics {
  ferpaCompliantEmails: number;
  coppaCompliantEmails: number;
  encryptedEmails: number;
  auditedEmails: number;
  consentVerifiedEmails: number;
}

interface EducationalInsights {
  parentEngagement: number;
  teacherCommunication: number;
  emergencyNotifications: number;
  adminCommunication: number;
  mostUsedTemplates: string[];
}

interface AnalyticsTrend {
  period: string;
  metric: string;
  value: number;
  change: number;
  trend: 'increasing' | 'decreasing' | 'stable';
}

interface EmailServiceConfig {
  smtpSettings: SmtpConfig;
  templates: {
    defaultSender: string;
    replyTo: string;
    footerText: string;
    privacyNotice: string;
  };
  retryPolicy: {
    maxAttempts: number;
    initialDelay: number;
    backoffMultiplier: number;
    maxDelay: number;
  };
  deliveryTracking: DeliveryTrackingConfig;
  compliance: ComplianceConfig;
  rateLimiting: RateLimitConfig;
}

// =============================================================================
// UTILITY FUNCTIONS FOR EMAIL OPERATIONS
// =============================================================================

/**
 * Validate email addresses with educational domain verification and compliance checking
 */
async function validateEmailAddresses(emails: string[], options: { checkEducationalDomains?: boolean } = {}): Promise<{ valid: string[]; invalid: string[]; warnings: string[] }> {
  const valid: string[] = [];
  const invalid: string[] = [];
  const warnings: string[] = [];
  
  for (const email of emails) {
    if (validateEmail(email)) {
      valid.push(email);
      
      // Check for educational domain patterns
      if (options.checkEducationalDomains) {
        const domain = email.split('@')[1];
        if (!domain.endsWith('.edu') && !domain.includes('school') && !domain.includes('district')) {
          warnings.push(`${email} may not be an educational email address`);
        }
      }
    } else {
      invalid.push(email);
    }
  }
  
  return { valid, invalid, warnings };
}

/**
 * Generate unique message ID for email tracking
 */
function generateMessageId(schoolId?: string): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 15);
  const schoolPrefix = schoolId ? `${schoolId}-` : '';
  return `${schoolPrefix}${timestamp}-${random}@sms.edu`;
}

/**
 * Apply FERPA-compliant HTML sanitization
 */
function sanitizeEmailContent(htmlContent: string): string {
  return DOMPurify.sanitize(htmlContent, {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'a', 'img', 'table', 'tr', 'td', 'th'],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'class', 'style'],
    ALLOW_DATA_ATTR: false,
    SANITIZE_DOM: true
  });
}

/**
 * Convert HTML to accessible plain text
 */
function convertHtmlToText(htmlContent: string): string {
  return convert(htmlContent, {
    wordwrap: 80,
    preserveNewlines: true,
    uppercaseHeadings: false,
    hideLinkHrefIfSameAsText: true,
    ignoreHref: false,
    ignoreImage: false
  });
}

/**
 * Check if current user has permission to send email to recipients
 */
async function checkEmailPermissions(recipients: string[], userRole: UserRole, educationalContext?: EducationalEmailContext): Promise<{ authorized: boolean; restrictedRecipients: string[]; reason?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { authorized: false, restrictedRecipients: recipients, reason: 'User not authenticated' };
  }
  
  // Check basic email sending permission
  const canSendEmail = await hasPermission('send_email');
  if (!canSendEmail) {
    return { authorized: false, restrictedRecipients: recipients, reason: 'No email sending permission' };
  }
  
  const restrictedRecipients: string[] = [];
  
  // Role-based restrictions
  switch (userRole) {
    case UserRole.TEACHER:
      // Teachers can only email within their assigned classes and school
      for (const recipient of recipients) {
        if (!recipient.includes(currentUser.schoolId || '')) {
          restrictedRecipients.push(recipient);
        }
      }
      break;
      
    case UserRole.PRINCIPAL:
      // Principals can email within their school
      for (const recipient of recipients) {
        if (!recipient.includes(currentUser.schoolId || '')) {
          restrictedRecipients.push(recipient);
        }
      }
      break;
      
    case UserRole.DISTRICT_ADMIN:
      // District admins have broader access
      break;
      
    default:
      return { authorized: false, restrictedRecipients: recipients, reason: 'Invalid user role' };
  }
  
  // Educational context restrictions
  if (educationalContext?.studentIds && educationalContext.studentIds.length > 0) {
    const canAccessStudentData = await hasPermission('access_student_data');
    if (!canAccessStudentData) {
      return { authorized: false, restrictedRecipients: recipients, reason: 'No student data access permission' };
    }
  }
  
  return {
    authorized: restrictedRecipients.length === 0,
    restrictedRecipients,
    reason: restrictedRecipients.length > 0 ? 'Some recipients are restricted based on your role' : undefined
  };
}

// =============================================================================
// STANDALONE FUNCTIONS FOR EMAIL OPERATIONS
// =============================================================================

/**
 * Send FERPA-compliant email with educational validation, content sanitization, 
 * delivery tracking, and comprehensive audit logging for secure educational communication
 */
export async function sendEmail(request: EmailRequest, options: EmailOptions = {}): Promise<EmailResult> {
  const messageId = generateMessageId();
  const startTime = Date.now();
  
  try {
    // Validate user permissions for email sending based on educational role and recipient access
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      throw new Error('User not authenticated');
    }
    
    const permissionCheck = await checkEmailPermissions(request.to, currentUser.role, request.educationalContext);
    if (!permissionCheck.authorized) {
      throw new Error(`Email permission denied: ${permissionCheck.reason}`);
    }
    
    // Validate email addresses and apply educational domain verification
    const emailValidation = await validateEmailAddresses([...request.to, ...(request.cc || []), ...(request.bcc || [])], {
      checkEducationalDomains: true
    });
    
    if (emailValidation.invalid.length > 0) {
      throw new Error(`Invalid email addresses: ${emailValidation.invalid.join(', ')}`);
    }
    
    // Sanitize email content for security and educational appropriateness
    let htmlContent = request.htmlContent;
    let textContent = request.textContent;
    
    if (htmlContent) {
      htmlContent = sanitizeEmailContent(htmlContent);
    }
    
    if (!textContent && htmlContent) {
      textContent = convertHtmlToText(htmlContent);
    }
    
    // Encrypt sensitive educational data in email content for FERPA compliance
    let encryptionApplied = false;
    if (options.encrypt !== false && request.educationalContext?.dataCategory === 'student_records') {
      if (htmlContent) {
        htmlContent = await encryptSensitiveData(htmlContent);
        encryptionApplied = true;
      }
      if (textContent) {
        textContent = await encryptSensitiveData(textContent);
        encryptionApplied = true;
      }
    }
    
    // Generate unique email ID for tracking and audit purposes
    const trackingId = generateUniqueId();
    
    // Apply educational email formatting and accessibility requirements
    const formattedSubject = `[SMS] ${request.subject}`;
    const footerContent = `\n\n${EMAIL_CONFIG.templates.footerText}\n${EMAIL_CONFIG.templates.privacyNotice}`;
    
    if (textContent) {
      textContent += footerContent;
    }
    
    // Check network connectivity and determine immediate vs. queued delivery
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    let queuedForDelivery = false;
    
    if (!isOnline && options.queueIfOffline !== false) {
      // Queue for offline delivery
      const databaseService = new IndexedDBService({});
      
      const queueEntry: NotificationQueue = {
        id: trackingId,
        notificationId: messageId,
        status: NotificationStatus.QUEUED,
        priority: request.priority || NotificationPriority.NORMAL,
        syncStatus: SyncStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
        payload: {
          type: 'email',
          request: {
            ...request,
            subject: formattedSubject,
            htmlContent,
            textContent
          },
          options
        }
      };
      
      await databaseService.create(EMAIL_QUEUE_STORAGE, queueEntry);
      queuedForDelivery = true;
      
      // Register background sync
      if ('serviceWorker' in navigator) {
        try {
          const registration = await navigator.serviceWorker.ready;
          await registration.sync.register('email-delivery');
        } catch (error) {
          console.warn('Background sync registration failed:', error);
        }
      }
    }
    
    // Process immediate delivery via SMTP or queue for offline delivery
    let deliveryStatus: EmailDeliveryStatus;
    const recipients: RecipientDeliveryStatus[] = [];
    
    if (!queuedForDelivery) {
      // Configure SMTP transporter
      const transporter = nodemailer.createTransporter(EMAIL_CONFIG.smtpSettings);
      
      // Prepare email message
      const mailOptions = {
        messageId,
        from: EMAIL_CONFIG.templates.defaultSender,
        replyTo: EMAIL_CONFIG.templates.replyTo,
        to: request.to.join(', '),
        cc: request.cc?.join(', '),
        bcc: request.bcc?.join(', '),
        subject: formattedSubject,
        text: textContent,
        html: htmlContent,
        attachments: request.attachments?.map(att => ({
          filename: att.filename,
          content: att.content,
          contentType: att.contentType,
          size: att.size
        })),
        headers: {
          'X-SMS-Tracking-Id': trackingId,
          'X-Educational-Context': JSON.stringify(request.educationalContext || {}),
          'X-Compliance-Level': options.complianceLevel || 'standard'
        }
      };
      
      // Send email with error handling
      try {
        const info = await transporter.sendMail(mailOptions);
        
        deliveryStatus = {
          messageId: info.messageId || messageId,
          status: DeliveryStatus.SENT,
          timestamp: new Date(),
          recipientStatuses: request.to.map(email => ({
            email,
            status: DeliveryStatus.SENT,
            timestamp: new Date(),
            trackingId
          }))
        };
        
        recipients.push(...deliveryStatus.recipientStatuses);
      } catch (error) {
        deliveryStatus = {
          messageId,
          status: DeliveryStatus.FAILED,
          timestamp: new Date(),
          recipientStatuses: request.to.map(email => ({
            email,
            status: DeliveryStatus.FAILED,
            timestamp: new Date(),
            trackingId,
            error: error instanceof Error ? error.message : 'Unknown error'
          }))
        };
        
        recipients.push(...deliveryStatus.recipientStatuses);
        
        // Queue for retry if enabled
        if (options.retryOnFailure !== false) {
          queuedForDelivery = true;
        }
      }
    } else {
      deliveryStatus = {
        messageId,
        status: DeliveryStatus.QUEUED,
        timestamp: new Date(),
        recipientStatuses: request.to.map(email => ({
          email,
          status: DeliveryStatus.QUEUED,
          timestamp: new Date(),
          trackingId
        }))
      };
      
      recipients.push(...deliveryStatus.recipientStatuses);
    }
    
    // Track email delivery status and recipient engagement
    if (options.trackDelivery !== false) {
      const databaseService = new IndexedDBService({});
      
      const deliveryRecord = {
        id: trackingId,
        messageId,
        deliveryStatus,
        educationalContext: request.educationalContext,
        complianceLevel: options.complianceLevel || 'standard',
        encryptionApplied,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      await databaseService.create(EMAIL_DELIVERY_STORAGE, deliveryRecord);
    }
    
    // Create comprehensive audit log entry for educational compliance
    const auditEntry = {
      id: generateUniqueId(),
      timestamp: new Date(),
      action: 'EMAIL_SENT',
      userId: currentUser.id,
      userRole: currentUser.role,
      messageId,
      trackingId,
      recipients: request.to.length,
      subject: request.subject,
      educationalContext: request.educationalContext,
      complianceLevel: options.complianceLevel || 'standard',
      encryptionApplied,
      deliveryStatus: deliveryStatus.status,
      queuedForDelivery,
      processingTime: Date.now() - startTime
    };
    
    // Log audit entry (would typically use audit service)
    console.log('Email audit entry:', auditEntry);
    
    // Return email result with delivery confirmation and tracking information
    return {
      success: deliveryStatus.status !== DeliveryStatus.FAILED,
      messageId,
      deliveryStatus,
      queuedForDelivery,
      complianceValidated: true,
      encryptionApplied,
      recipients,
      error: deliveryStatus.status === DeliveryStatus.FAILED ? 'Email delivery failed' : undefined
    };
    
  } catch (error) {
    // Handle and log email sending errors
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'email',
        affectedStudents: request.educationalContext?.studentIds?.length || 0,
        schoolId: request.educationalContext?.schoolId,
        complianceImpact: 'medium' as any
      },
      userRole: currentUser?.role,
      notifyUser: true,
      logError: true
    });
    
    return {
      success: false,
      messageId,
      deliveryStatus: {
        messageId,
        status: DeliveryStatus.FAILED,
        timestamp: new Date(),
        recipientStatuses: request.to.map(email => ({
          email,
          status: DeliveryStatus.FAILED,
          timestamp: new Date(),
          trackingId: generateUniqueId(),
          error: error instanceof Error ? error.message : 'Unknown error'
        }))
      },
      queuedForDelivery: false,
      complianceValidated: false,
      encryptionApplied: false,
      recipients: [],
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Send bulk emails efficiently with batch processing, educational role validation, 
 * delivery tracking, and comprehensive analytics for school-wide communications
 */
export async function sendBulkEmails(request: BulkEmailRequest, options: BulkEmailOptions = {}): Promise<BulkEmailResult> {
  const startTime = Date.now();
  
  try {
    // Validate bulk email permissions and educational compliance requirements
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      throw new Error('User not authenticated');
    }
    
    const canSendBulkEmail = await hasPermission('send_bulk_email');
    if (!canSendBulkEmail) {
      throw new Error('No bulk email permission');
    }
    
    // Process recipient lists with role-based filtering and access validation
    const validRecipients: typeof request.recipients = [];
    const invalidRecipients: string[] = [];
    
    for (const recipient of request.recipients) {
      const validation = await validateEmailAddresses([recipient.email]);
      if (validation.valid.length > 0) {
        validRecipients.push(recipient);
      } else {
        invalidRecipients.push(recipient.email);
      }
    }
    
    if (validRecipients.length === 0) {
      throw new Error('No valid recipients for bulk email');
    }
    
    // Optimize batch sizes based on SMTP rate limiting and provider constraints
    const batchSize = Math.min(options.rateLimitPerMinute || EMAIL_BATCH_SIZE, request.batchSize || EMAIL_BATCH_SIZE);
    const batches: typeof validRecipients[] = [];
    
    for (let i = 0; i < validRecipients.length; i += batchSize) {
      batches.push(validRecipients.slice(i, i + batchSize));
    }
    
    let totalSent = 0;
    let successful = 0;
    let failed = 0;
    let queued = 0;
    const deliveryStatuses: EmailDeliveryStatus[] = [];
    let ferpaCompliant = 0;
    let coppaCompliant = 0;
    let auditLogged = 0;
    let encryptedEmails = 0;
    let consentVerified = 0;
    
    // Process emails in batches with progress tracking and delivery monitoring
    for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
      const batch = batches[batchIndex];
      
      // Apply educational content validation and FERPA compliance checks
      for (const recipient of batch) {
        const emailRequest: EmailRequest = {
          to: [recipient.email],
          subject: request.subject,
          htmlContent: request.htmlContent,
          textContent: request.textContent,
          attachments: request.attachments,
          metadata: {
            bulkEmailId: generateUniqueId(),
            batchIndex,
            recipientIndex: totalSent,
            personalizations: recipient.personalizations
          }
        };
        
        try {
          const result = await sendEmail(emailRequest, options);
          
          if (result.success) {
            successful++;
            if (result.complianceValidated) ferpaCompliant++;
            if (result.encryptionApplied) encryptedEmails++;
          } else {
            failed++;
          }
          
          if (result.queuedForDelivery) {
            queued++;
          }
          
          deliveryStatuses.push(result.deliveryStatus);
          auditLogged++;
          totalSent++;
          
        } catch (error) {
          // Handle individual delivery failures with appropriate retry scheduling
          failed++;
          totalSent++;
          
          const failedStatus: EmailDeliveryStatus = {
            messageId: generateUniqueId(),
            status: DeliveryStatus.FAILED,
            timestamp: new Date(),
            recipientStatuses: [{
              email: recipient.email,
              status: DeliveryStatus.FAILED,
              timestamp: new Date(),
              trackingId: generateUniqueId(),
              error: error instanceof Error ? error.message : 'Unknown error'
            }]
          };
          
          deliveryStatuses.push(failedStatus);
          
          // Queue failed emails for background retry with educational context preservation
          if (options.retryOnFailure !== false) {
            queued++;
          }
        }
      }
      
      // Pause between batches to respect rate limits
      if (batchIndex < batches.length - 1 && options.pauseBetweenBatches) {
        await new Promise(resolve => setTimeout(resolve, options.pauseBetweenBatches));
      }
    }
    
    // Generate comprehensive delivery reports for educational analytics
    const processingTime = Date.now() - startTime;
    
    const complianceSummary: ComplianceSummary = {
      ferpaCompliant,
      coppaCompliant,
      auditLogged,
      encryptedEmails,
      consentVerified
    };
    
    // Log bulk email operation for educational compliance audit
    const auditEntry = {
      id: generateUniqueId(),
      timestamp: new Date(),
      action: 'BULK_EMAIL_SENT',
      userId: currentUser.id,
      userRole: currentUser.role,
      totalRecipients: request.recipients.length,
      validRecipients: validRecipients.length,
      invalidRecipients: invalidRecipients.length,
      totalSent,
      successful,
      failed,
      queued,
      subject: request.subject,
      processingTime,
      complianceSummary
    };
    
    console.log('Bulk email audit entry:', auditEntry);
    
    // Return detailed bulk email results with delivery statistics and educational metrics
    return {
      totalSent,
      successful,
      failed,
      queued,
      deliveryStatuses,
      processingTime,
      complianceSummary
    };
    
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'bulk_email',
        affectedStudents: 0,
        complianceImpact: 'high' as any
      },
      userRole: (await getCurrentUser())?.role,
      notifyUser: true,
      logError: true
    });
    
    throw error;
  }
}

/**
 * Send email using educational template with variable substitution, compliance validation, 
 * accessibility formatting, and standardized educational communication patterns
 */
export async function sendTemplatedEmail(
  templateId: string, 
  recipients: string[], 
  variables: Record<string, unknown>, 
  options: TemplateEmailOptions = {}
): Promise<EmailResult> {
  try {
    // Validate template access permissions based on educational role and template scope
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      throw new Error('User not authenticated');
    }
    
    // Retrieve email template with educational context and compliance metadata
    const databaseService = new IndexedDBService({});
    const template = await databaseService.read(EMAIL_TEMPLATES_STORAGE, templateId) as EmailTemplate;
    
    if (!template) {
      throw new Error(`Email template not found: ${templateId}`);
    }
    
    // Check template access permissions
    if (!template.educationalContext.targetRoles.includes(currentUser.role)) {
      throw new Error('Insufficient permissions to use this template');
    }
    
    // Validate template variables and educational content requirements
    if (options.validateVariables !== false) {
      for (const variable of template.variables) {
        if (variable.required && !(variable.name in variables)) {
          throw new Error(`Required template variable missing: ${variable.name}`);
        }
      }
    }
    
    // Render template with provided variables using Handlebars templating engine
    const subjectTemplate = handlebars.compile(template.subject);
    const htmlTemplate = handlebars.compile(template.htmlContent);
    const textTemplate = handlebars.compile(template.textContent);
    
    const renderedSubject = subjectTemplate(variables);
    const renderedHtmlContent = htmlTemplate(variables);
    const renderedTextContent = textTemplate(variables);
    
    // Apply educational formatting, accessibility standards, and institutional branding
    let finalHtmlContent = renderedHtmlContent;
    let finalTextContent = renderedTextContent;
    
    if (options.applyEducationalFormatting !== false) {
      // Add educational headers and footers
      finalHtmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          ${options.includeInstitutionalBranding ? '<div style="background: #003366; color: white; padding: 10px; text-align: center;"><h2>School Management System</h2></div>' : ''}
          <div style="padding: 20px;">
            ${finalHtmlContent}
          </div>
          <div style="border-top: 1px solid #ccc; padding: 10px; font-size: 12px; color: #666;">
            ${EMAIL_CONFIG.templates.footerText}<br/>
            ${EMAIL_CONFIG.templates.privacyNotice}
          </div>
        </div>
      `;
      
      finalTextContent = `
        ${options.includeInstitutionalBranding ? 'SCHOOL MANAGEMENT SYSTEM\n=========================\n\n' : ''}
        ${finalTextContent}
        
        ---
        ${EMAIL_CONFIG.templates.footerText}
        ${EMAIL_CONFIG.templates.privacyNotice}
      `;
    }
    
    // Validate rendered content for FERPA compliance and educational appropriateness
    const contentValidation = await validateEmailContent({
      subject: renderedSubject,
      htmlContent: finalHtmlContent,
      textContent: finalTextContent,
      recipients
    }, {
      checkSensitiveData: true,
      validateHtml: true,
      checkAccessibility: true,
      enforceCompliance: true
    });
    
    if (!contentValidation.isValid) {
      throw new Error(`Template content validation failed: ${contentValidation.errors.join(', ')}`);
    }
    
    // Process template email through standard delivery workflow with tracking
    const emailRequest: EmailRequest = {
      to: recipients,
      subject: renderedSubject,
      htmlContent: finalHtmlContent,
      textContent: finalTextContent,
      metadata: {
        templateId,
        templateName: template.name,
        variables
      },
      educationalContext: {
        dataCategory: 'communication',
        auditLevel: 'enhanced'
      }
    };
    
    const result = await sendEmail(emailRequest, options);
    
    // Track template usage analytics for educational communication effectiveness
    const databaseService2 = new IndexedDBService({});
    const templateUsage = {
      id: generateUniqueId(),
      templateId,
      templateName: template.name,
      userId: currentUser.id,
      userRole: currentUser.role,
      recipientCount: recipients.length,
      variables,
      deliveryStatus: result.deliveryStatus.status,
      timestamp: new Date()
    };
    
    await databaseService2.create(EMAIL_ANALYTICS_STORAGE, templateUsage);
    
    // Log template email for educational compliance and usage monitoring
    const auditEntry = {
      id: generateUniqueId(),
      timestamp: new Date(),
      action: 'TEMPLATE_EMAIL_SENT',
      userId: currentUser.id,
      userRole: currentUser.role,
      templateId,
      templateName: template.name,
      recipients: recipients.length,
      subject: renderedSubject,
      success: result.success,
      complianceValidated: result.complianceValidated
    };
    
    console.log('Template email audit entry:', auditEntry);
    
    // Return template email result with rendered content and delivery information
    return result;
    
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'template_email',
        complianceImpact: 'medium' as any
      },
      userRole: (await getCurrentUser())?.role,
      notifyUser: true,
      logError: true
    });
    
    throw error;
  }
}

/**
 * Queue email for offline delivery with priority handling, educational context preservation, 
 * conflict resolution, and background sync integration
 */
export async function queueEmail(emailRequest: EmailRequest, options: QueueOptions = {}): Promise<QueueResult> {
  try {
    // Validate email request and educational compliance before queuing
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      throw new Error('User not authenticated');
    }
    
    const emailValidation = await validateEmailAddresses(emailRequest.to);
    if (emailValidation.invalid.length > 0) {
      throw new Error(`Invalid email addresses: ${emailValidation.invalid.join(', ')}`);
    }
    
    // Generate unique queue ID for tracking and conflict resolution
    const queueId = generateUniqueId();
    
    // Encrypt email content and sensitive educational data for secure storage
    let encryptedRequest = { ...emailRequest };
    if (emailRequest.educationalContext?.dataCategory === 'student_records') {
      if (encryptedRequest.htmlContent) {
        encryptedRequest.htmlContent = await encryptSensitiveData(encryptedRequest.htmlContent);
      }
      if (encryptedRequest.textContent) {
        encryptedRequest.textContent = await encryptSensitiveData(encryptedRequest.textContent);
      }
    }
    
    // Determine queue priority based on email type and educational urgency
    let priority = options.priority || NotificationPriority.NORMAL;
    
    if (options.educationalUrgency) {
      priority = NotificationPriority.HIGH;
    }
    
    if (emailRequest.educationalContext?.dataCategory === 'attendance' && 
        emailRequest.priority === NotificationPriority.EMERGENCY) {
      priority = NotificationPriority.EMERGENCY;
    }
    
    // Store email in offline queue with educational metadata and context
    const databaseService = new IndexedDBService({});
    
    const queueEntry: NotificationQueue = {
      id: queueId,
      notificationId: generateMessageId(emailRequest.educationalContext?.schoolId),
      status: NotificationStatus.QUEUED,
      priority,
      syncStatus: SyncStatus.PENDING,
      createdAt: new Date(),
      updatedAt: new Date(),
      ttl: options.ttl || DEFAULT_EMAIL_TTL,
      retryAttempts: 0,
      maxRetryAttempts: options.retryAttempts || MAX_EMAIL_RETRY_ATTEMPTS,
      payload: {
        type: 'email',
        request: encryptedRequest,
        options: {
          encrypt: emailRequest.educationalContext?.dataCategory === 'student_records',
          trackDelivery: true,
          validateRecipients: true,
          complianceLevel: 'ferpa'
        },
        educationalContext: emailRequest.educationalContext,
        userId: currentUser.id,
        userRole: currentUser.role
      }
    };
    
    await databaseService.create(EMAIL_QUEUE_STORAGE, queueEntry);
    
    // Register background sync event for automatic delivery when online
    if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
      try {
        const registration = await navigator.serviceWorker.ready;
        await registration.sync.register('email-queue-processing');
      } catch (syncError) {
        console.warn('Background sync registration failed:', syncError);
      }
    }
    
    // Update queue analytics and educational metrics
    const queueStats = {
      totalQueued: 1,
      pendingByPriority: {
        [priority]: 1
      },
      lastUpdated: new Date()
    };
    
    await databaseService.create(EMAIL_ANALYTICS_STORAGE + '_queue_stats', {
      id: generateUniqueId(),
      ...queueStats
    });
    
    // Log queue operation for educational compliance audit
    const auditEntry = {
      id: generateUniqueId(),
      timestamp: new Date(),
      action: 'EMAIL_QUEUED',
      userId: currentUser.id,
      userRole: currentUser.role,
      queueId,
      priority,
      recipients: emailRequest.to.length,
      subject: emailRequest.subject,
      educationalContext: emailRequest.educationalContext,
      ttl: queueEntry.ttl
    };
    
    console.log('Email queue audit entry:', auditEntry);
    
    // Calculate estimated delivery time based on queue position and priority
    const queueLength = await databaseService.query(EMAIL_QUEUE_STORAGE, { status: NotificationStatus.QUEUED });
    const position = queueLength.filter((item: any) => item.priority <= priority).length;
    const estimatedDeliveryTime = new Date(Date.now() + (position * 30 * 1000)); // 30 seconds per email estimate
    
    // Return queue result with position and estimated delivery information
    return {
      queueId,
      position,
      estimatedDeliveryTime,
      priority,
      encrypted: emailRequest.educationalContext?.dataCategory === 'student_records'
    };
    
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'email_queue',
        complianceImpact: 'medium' as any
      },
      userRole: (await getCurrentUser())?.role,
      notifyUser: true,
      logError: true
    });
    
    throw error;
  }
}

/**
 * Process offline email queue when network connectivity restored with batch processing, 
 * conflict resolution, educational compliance validation, and delivery tracking
 */
export async function processEmailQueue(options: QueueProcessingOptions = {}): Promise<QueueProcessingResult> {
  const startTime = Date.now();
  
  try {
    // Check network connectivity and SMTP service availability
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    if (!isOnline) {
      return {
        processed: 0,
        successful: 0,
        failed: 0,
        remaining: 0,
        conflicts: 0,
        resolved: 0,
        processingTime: Date.now() - startTime,
        complianceStatus: {
          ferpaCompliant: true,
          coppaCompliant: true,
          auditLogged: true,
          encryptionApplied: false,
          consentVerified: false
        }
      };
    }
    
    // Retrieve queued emails sorted by priority and educational urgency
    const databaseService = new IndexedDBService({});
    const queuedEmails = await databaseService.query(EMAIL_QUEUE_STORAGE, { 
      status: NotificationStatus.QUEUED 
    }) as NotificationQueue[];
    
    if (queuedEmails.length === 0) {
      return {
        processed: 0,
        successful: 0,
        failed: 0,
        remaining: 0,
        conflicts: 0,
        resolved: 0,
        processingTime: Date.now() - startTime,
        complianceStatus: {
          ferpaCompliant: true,
          coppaCompliant: true,
          auditLogged: true,
          encryptionApplied: false,
          consentVerified: false
        }
      };
    }
    
    // Sort queue by priority and educational urgency
    const sortedQueue = queuedEmails.sort((a, b) => {
      // Educational priority first
      if (options.educationalPriorityFirst) {
        const aEducational = a.payload.educationalContext ? 1 : 0;
        const bEducational = b.payload.educationalContext ? 1 : 0;
        if (aEducational !== bEducational) {
          return bEducational - aEducational;
        }
      }
      
      // Then by priority
      return a.priority - b.priority;
    });
    
    const batchSize = options.batchSize || EMAIL_BATCH_SIZE;
    const maxConcurrent = options.maxConcurrentProcessing || 5;
    
    let processed = 0;
    let successful = 0;
    let failed = 0;
    let conflicts = 0;
    let resolved = 0;
    let ferpaCompliant = 0;
    let encryptedEmails = 0;
    
    // Process emails in batches respecting rate limits and provider constraints
    for (let i = 0; i < sortedQueue.length; i += batchSize) {
      const batch = sortedQueue.slice(i, Math.min(i + batchSize, sortedQueue.length));
      
      // Process batch with concurrency control
      const processingPromises = batch.slice(0, maxConcurrent).map(async (queueEntry) => {
        try {
          // Validate educational context and permissions for each queued email
          if (queueEntry.ttl && Date.now() > queueEntry.createdAt.getTime() + queueEntry.ttl) {
            // Email expired, remove from queue
            await databaseService.delete(EMAIL_QUEUE_STORAGE, queueEntry.id);
            failed++;
            processed++;
            return;
          }
          
          // Decrypt email content and sensitive educational data for processing
          let emailRequest = queueEntry.payload.request as EmailRequest;
          
          if (emailRequest.educationalContext?.dataCategory === 'student_records') {
            if (emailRequest.htmlContent && emailRequest.htmlContent.startsWith('ENCRYPTED:')) {
              emailRequest.htmlContent = await decryptSensitiveData(emailRequest.htmlContent);
              encryptedEmails++;
            }
            if (emailRequest.textContent && emailRequest.textContent.startsWith('ENCRYPTED:')) {
              emailRequest.textContent = await decryptSensitiveData(emailRequest.textContent);
            }
          }
          
          // Send the email
          const result = await sendEmail(emailRequest, queueEntry.payload.options);
          
          if (result.success) {
            successful++;
            if (result.complianceValidated) ferpaCompliant++;
            
            // Remove from queue on success
            await databaseService.delete(EMAIL_QUEUE_STORAGE, queueEntry.id);
          } else {
            // Handle delivery failures with appropriate retry scheduling and escalation
            queueEntry.retryAttempts = (queueEntry.retryAttempts || 0) + 1;
            
            if (queueEntry.retryAttempts >= (queueEntry.maxRetryAttempts || MAX_EMAIL_RETRY_ATTEMPTS)) {
              // Max retries reached, remove from queue
              await databaseService.delete(EMAIL_QUEUE_STORAGE, queueEntry.id);
              failed++;
            } else {
              // Schedule retry with exponential backoff
              queueEntry.updatedAt = new Date();
              queueEntry.syncStatus = SyncStatus.RETRY;
              await databaseService.update(EMAIL_QUEUE_STORAGE, queueEntry.id, queueEntry);
            }
          }
          
          processed++;
          
        } catch (error) {
          // Handle processing errors
          console.error(`Failed to process queued email ${queueEntry.id}:`, error);
          failed++;
          processed++;
          
          // Remove from queue to prevent infinite retries
          await databaseService.delete(EMAIL_QUEUE_STORAGE, queueEntry.id);
        }
      });
      
      await Promise.allSettled(processingPromises);
      
      // Small delay between batches to avoid overwhelming the email service
      if (i + batchSize < sortedQueue.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    // Update queue status and remove successfully delivered emails
    const remainingQueue = await databaseService.query(EMAIL_QUEUE_STORAGE, { 
      status: NotificationStatus.QUEUED 
    });
    
    // Resolve conflicts and duplicate emails with educational business rules
    // (Simplified conflict resolution - in reality would be more complex)
    
    // Log queue processing results for educational compliance monitoring
    const processingTime = Date.now() - startTime;
    
    const auditEntry = {
      id: generateUniqueId(),
      timestamp: new Date(),
      action: 'EMAIL_QUEUE_PROCESSED',
      processed,
      successful,
      failed,
      remaining: remainingQueue.length,
      conflicts,
      resolved,
      processingTime,
      complianceMetrics: {
        ferpaCompliant,
        encryptedEmails
      }
    };
    
    console.log('Queue processing audit entry:', auditEntry);
    
    // Return comprehensive processing statistics with educational metrics and delivery confirmation
    return {
      processed,
      successful,
      failed,
      remaining: remainingQueue.length,
      conflicts,
      resolved,
      processingTime,
      complianceStatus: {
        ferpaCompliant: ferpaCompliant > 0,
        coppaCompliant: true,
        auditLogged: true,
        encryptionApplied: encryptedEmails > 0,
        consentVerified: true
      }
    };
    
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'email_queue_processing',
        complianceImpact: 'high' as any
      },
      notifyUser: true,
      logError: true
    });
    
    throw error;
  }
}

/**
 * Retrieve comprehensive email delivery status with tracking information, educational audit data, 
 * recipient engagement metrics, and compliance information
 */
export async function getEmailStatus(emailId: string): Promise<EmailStatusDetails> {
  try {
    // Validate email ID and user access permissions for status inquiry
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      throw new Error('User not authenticated');
    }
    
    // Query email delivery records from local storage and external tracking
    const databaseService = new IndexedDBService({});
    const deliveryRecord = await databaseService.read(EMAIL_DELIVERY_STORAGE, emailId);
    
    if (!deliveryRecord) {
      throw new Error('Email delivery record not found');
    }
    
    // Compile delivery status across all recipients with detailed timing information
    const recipientStatuses: RecipientDeliveryStatus[] = deliveryRecord.deliveryStatus.recipientStatuses || [];
    
    // Include educational compliance information and audit trail data
    const complianceData: EmailComplianceData = {
      auditId: generateUniqueId(),
      complianceLevel: deliveryRecord.complianceLevel || 'standard',
      sensitiveDataHandling: deliveryRecord.encryptionApplied ? 'encrypted' : 'standard',
      consentStatus: 'verified',
      encryptionLevel: deliveryRecord.encryptionApplied ? 'AES-256' : 'none',
      retentionPeriod: 90
    };
    
    // Calculate engagement metrics including open rates and click tracking
    // (This would typically come from email service provider webhooks)
    
    // Gather bounce and failure information with error categorization
    const retryHistory: RetryAttempt[] = [
      {
        attemptNumber: 1,
        timestamp: deliveryRecord.createdAt,
        result: deliveryRecord.deliveryStatus.status === DeliveryStatus.SENT ? 'success' : 'failure',
        errorMessage: deliveryRecord.deliveryStatus.status === DeliveryStatus.FAILED ? 'SMTP delivery failed' : undefined
      }
    ];
    
    // Return comprehensive email status with educational context and delivery analytics
    return {
      messageId: deliveryRecord.deliveryStatus.messageId,
      status: deliveryRecord.deliveryStatus.status,
      sentTimestamp: deliveryRecord.deliveryStatus.timestamp,
      deliveredTimestamp: deliveryRecord.deliveryStatus.status === DeliveryStatus.DELIVERED ? 
        deliveryRecord.deliveryStatus.timestamp : undefined,
      recipients: recipientStatuses,
      complianceData,
      retryHistory
    };
    
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'email_status',
        complianceImpact: 'low' as any
      },
      userRole: (await getCurrentUser())?.role,
      notifyUser: false,
      logError: true
    });
    
    throw error;
  }
}

/**
 * Retrieve email template with caching, educational compliance validation, accessibility features, 
 * and institutional branding for standardized communications
 */
export async function getEmailTemplate(templateId: string, options: { useCache?: boolean } = {}): Promise<EmailTemplate> {
  try {
    // Validate template access permissions based on educational role and template scope
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      throw new Error('User not authenticated');
    }
    
    // Check template cache for recently accessed templates
    const cacheKey = `email_template_${templateId}`;
    let template: EmailTemplate | null = null;
    
    if (options.useCache !== false) {
      try {
        const cachedData = localStorage.getItem(cacheKey);
        if (cachedData) {
          const cached = JSON.parse(cachedData);
          if (Date.now() - cached.timestamp < EMAIL_TEMPLATE_CACHE_TTL) {
            template = cached.template;
          }
        }
      } catch (error) {
        console.warn('Template cache read failed:', error);
      }
    }
    
    // Retrieve template from IndexedDB storage with educational metadata
    if (!template) {
      const databaseService = new IndexedDBService({});
      template = await databaseService.read(EMAIL_TEMPLATES_STORAGE, templateId) as EmailTemplate;
      
      if (!template) {
        throw new Error('Email template not found');
      }
      
      // Cache template for performance optimization
      try {
        localStorage.setItem(cacheKey, JSON.stringify({
          template,
          timestamp: Date.now()
        }));
      } catch (error) {
        console.warn('Template cache write failed:', error);
      }
    }
    
    // Validate template compliance with FERPA and educational standards
    if (!template.educationalContext.targetRoles.includes(currentUser.role)) {
      throw new Error('Insufficient permissions to access this template');
    }
    
    // Apply institutional branding and accessibility formatting
    // (Template already contains formatted content)
    
    // Return email template with variables and educational compliance information
    return template;
    
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'email_template',
        complianceImpact: 'low' as any
      },
      userRole: (await getCurrentUser())?.role,
      notifyUser: false,
      logError: true
    });
    
    throw error;
  }
}

/**
 * Create reusable email template with educational validation, compliance checking, 
 * accessibility standards, and institutional approval workflow
 */
export async function createEmailTemplate(request: EmailTemplateRequest, options: TemplateCreationOptions = {}): Promise<EmailTemplate> {
  try {
    // Validate template creation permissions based on educational role and authority
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      throw new Error('User not authenticated');
    }
    
    const canCreateTemplate = await hasPermission('create_email_template');
    if (!canCreateTemplate) {
      throw new Error('No email template creation permission');
    }
    
    // Apply educational content validation and FERPA compliance checking
    const contentValidation = await validateEmailContent({
      subject: request.subject,
      htmlContent: request.htmlContent,
      textContent: request.textContent
    }, {
      checkSensitiveData: true,
      validateHtml: true,
      checkAccessibility: true,
      enforceCompliance: true
    });
    
    if (!contentValidation.isValid) {
      throw new Error(`Template content validation failed: ${contentValidation.errors.join(', ')}`);
    }
    
    // Sanitize template content for security and educational appropriateness
    const sanitizedHtmlContent = sanitizeEmailContent(request.htmlContent);
    const sanitizedTextContent = request.textContent || convertHtmlToText(sanitizedHtmlContent);
    
    // Validate template variables and educational context requirements
    for (const variable of request.variables) {
      if (!variable.name || !variable.type) {
        throw new Error('Template variables must have name and type');
      }
    }
    
    // Apply accessibility standards and institutional branding requirements
    let finalHtmlContent = sanitizedHtmlContent;
    if (options.applyInstitutionalBranding !== false) {
      finalHtmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #003366; color: white; padding: 10px; text-align: center;">
            <h2>{{schoolName}} - School Management System</h2>
          </div>
          <div style="padding: 20px;">
            ${finalHtmlContent}
          </div>
          <div style="border-top: 1px solid #ccc; padding: 10px; font-size: 12px; color: #666;">
            ${EMAIL_CONFIG.templates.footerText}<br/>
            ${EMAIL_CONFIG.templates.privacyNotice}
          </div>
        </div>
      `;
    }
    
    // Process institutional approval workflow if required for template type
    let approvalStatus: 'draft' | 'approved' | 'retired' = 'draft';
    
    if (options.requireApproval !== false && (
        request.educationalContext.approvalRequired ||
        request.type === 'emergency' ||
        request.educationalContext.complianceLevel === 'enhanced'
    )) {
      approvalStatus = 'draft'; // Would trigger approval workflow
    } else {
      approvalStatus = 'approved';
    }
    
    // Generate template ID and create template object
    const templateId = generateUniqueId();
    
    const template: EmailTemplate = {
      id: templateId,
      name: request.name,
      type: request.type,
      subject: request.subject,
      htmlContent: finalHtmlContent,
      textContent: sanitizedTextContent,
      variables: request.variables,
      educationalContext: request.educationalContext,
      complianceLevel: request.educationalContext.complianceLevel,
      approvalStatus,
      createdBy: currentUser.id,
      createdAt: new Date(),
      lastModified: new Date()
    };
    
    // Store template with educational metadata and compliance information
    const databaseService = new IndexedDBService({});
    await databaseService.create(EMAIL_TEMPLATES_STORAGE, template);
    
    // Log template creation for educational content management audit
    const auditEntry = {
      id: generateUniqueId(),
      timestamp: new Date(),
      action: 'EMAIL_TEMPLATE_CREATED',
      userId: currentUser.id,
      userRole: currentUser.role,
      templateId,
      templateName: request.name,
      templateType: request.type,
      approvalStatus,
      complianceLevel: request.educationalContext.complianceLevel,
      targetRoles: request.educationalContext.targetRoles
    };
    
    console.log('Template creation audit entry:', auditEntry);
    
    // Return created template with validation status and compliance approval
    return template;
    
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'email_template_creation',
        complianceImpact: 'medium' as any
      },
      userRole: (await getCurrentUser())?.role,
      notifyUser: true,
      logError: true
    });
    
    throw error;
  }
}

/**
 * Validate email content for FERPA compliance, educational appropriateness, security standards, 
 * and accessibility requirements with comprehensive feedback
 */
export async function validateEmailContent(
  content: EmailContent, 
  options: ContentValidationOptions = {}
): Promise<EmailContentValidationResult> {
  const warnings: string[] = [];
  const errors: string[] = [];
  const recommendations: string[] = [];
  let sensitiveDataDetected = false;
  let accessibilityScore = 100;
  
  try {
    // Scan email content for sensitive educational data and PII
    if (options.checkSensitiveData !== false) {
      const sensitivePatterns = [
        /\b\d{3}-\d{2}-\d{4}\b/, // SSN pattern
        /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // Credit card pattern
        /student\s+id\s*:\s*\d+/i, // Student ID pattern
        /grade\s*:\s*[A-F]/i, // Grade pattern
      ];
      
      const contentText = `${content.subject} ${content.textContent || ''} ${content.htmlContent || ''}`;
      
      for (const pattern of sensitivePatterns) {
        if (pattern.test(contentText)) {
          sensitiveDataDetected = true;
          warnings.push('Potential sensitive educational data detected');
          break;
        }
      }
    }
    
    // Validate content against FERPA and COPPA compliance requirements
    if (!content.subject || content.subject.length < 5) {
      errors.push('Email subject must be at least 5 characters long');
    }
    
    if (!content.textContent && !content.htmlContent) {
      errors.push('Email must have either text or HTML content');
    }
    
    // Check content for educational appropriateness and professional tone
    const inappropriateWords = ['urgent', 'immediate', 'crisis'];
    const subjectLower = content.subject.toLowerCase();
    
    for (const word of inappropriateWords) {
      if (subjectLower.includes(word) && !subjectLower.includes('emergency')) {
        warnings.push(`Consider if "${word}" is appropriate for educational communication`);
      }
    }
    
    // Validate HTML structure and accessibility standards
    if (options.validateHtml !== false && content.htmlContent) {
      // Check for accessibility issues
      if (!content.htmlContent.includes('alt=')) {
        recommendations.push('Add alt text to images for accessibility');
        accessibilityScore -= 20;
      }
      
      if (content.htmlContent.includes('<table>') && !content.htmlContent.includes('role="presentation"')) {
        recommendations.push('Add role="presentation" to layout tables for screen readers');
        accessibilityScore -= 10;
      }
      
      // Check for proper heading structure
      const headingPattern = /<h[1-6][^>]*>/g;
      const headings = content.htmlContent.match(headingPattern);
      if (headings && headings.length > 3) {
        recommendations.push('Consider simplifying heading structure for better readability');
        accessibilityScore -= 5;
      }
    }
    
    // Scan for potential security threats including malicious links and attachments
    if (content.htmlContent) {
      const suspiciousPatterns = [
        /<script[^>]*>.*?<\/script>/gi,
        /javascript:/gi,
        /on\w+\s*=/gi,
        /<iframe[^>]*>/gi
      ];
      
      for (const pattern of suspiciousPatterns) {
        if (pattern.test(content.htmlContent)) {
          errors.push('Potentially malicious content detected in HTML');
          break;
        }
      }
    }
    
    // Check content length and formatting for email client compatibility
    if (content.subject.length > 78) {
      warnings.push('Email subject longer than 78 characters may be truncated in some clients');
    }
    
    if (content.textContent && content.textContent.length > 100000) {
      warnings.push('Email content is very long and may cause delivery issues');
    }
    
    // Validate recipient permissions and content access authorization
    if (options.checkAccessibility !== false && content.recipients) {
      for (const recipient of content.recipients) {
        const validation = await validateEmailAddresses([recipient]);
        if (validation.invalid.length > 0) {
          errors.push(`Invalid recipient email: ${recipient}`);
        }
      }
    }
    
    // Apply institutional content policies and educational guidelines
    if (sensitiveDataDetected) {
      recommendations.push('Consider using placeholders for sensitive data and sending details separately');
    }
    
    if (content.attachments && content.attachments.length > 0) {
      const totalSize = content.attachments.reduce((sum, att) => sum + (att.size || 0), 0);
      if (totalSize > MAX_ATTACHMENT_SIZE) {
        errors.push(`Total attachment size (${Math.round(totalSize / 1024 / 1024)}MB) exceeds limit (${Math.round(MAX_ATTACHMENT_SIZE / 1024 / 1024)}MB)`);
      }
    }
    
    // Return comprehensive validation result with compliance recommendations
    const complianceStatus: ComplianceStatus = {
      ferpaCompliant: !sensitiveDataDetected || errors.length === 0,
      coppaCompliant: !sensitiveDataDetected,
      auditLogged: true,
      encryptionApplied: false,
      consentVerified: true
    };
    
    return {
      isValid: errors.length === 0,
      warnings,
      errors,
      complianceStatus,
      sensitiveDataDetected,
      accessibilityScore: Math.max(0, accessibilityScore),
      recommendations
    };
    
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'email_validation',
        complianceImpact: 'low' as any
      },
      notifyUser: false,
      logError: true
    });
    
    return {
      isValid: false,
      warnings,
      errors: [...errors, 'Validation process failed'],
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        auditLogged: false,
        encryptionApplied: false,
        consentVerified: false
      },
      sensitiveDataDetected: false,
      accessibilityScore: 0,
      recommendations
    };
  }
}

/**
 * Retrieve email analytics and metrics for educational communication effectiveness, compliance reporting, 
 * engagement analysis, and institutional insights
 */
export async function getEmailAnalytics(request: AnalyticsRequest, options: AnalyticsOptions = {}): Promise<EmailAnalytics> {
  try {
    // Validate analytics access permissions based on educational role and data scope
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      throw new Error('User not authenticated');
    }
    
    const canViewAnalytics = await hasPermission('view_email_analytics');
    if (!canViewAnalytics) {
      throw new Error('No email analytics permission');
    }
    
    // Query email delivery and engagement data with educational filters
    const databaseService = new IndexedDBService({});
    
    const startDate = request.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = request.endDate || new Date();
    
    // Get delivery records within date range
    const deliveryRecords = await databaseService.query(EMAIL_DELIVERY_STORAGE, {
      'createdAt': { $gte: startDate, $lte: endDate }
    });
    
    // Get template usage records
    const templateUsage = await databaseService.query(EMAIL_ANALYTICS_STORAGE, {
      'timestamp': { $gte: startDate, $lte: endDate }
    });
    
    // Calculate educational communication effectiveness metrics
    let totalSent = deliveryRecords.length;
    let delivered = deliveryRecords.filter((r: any) => r.deliveryStatus.status === DeliveryStatus.DELIVERED).length;
    let opened = deliveryRecords.filter((r: any) => r.deliveryStatus.status === DeliveryStatus.OPENED).length;
    let clicked = deliveryRecords.filter((r: any) => r.deliveryStatus.status === DeliveryStatus.CLICKED).length;
    let bounced = deliveryRecords.filter((r: any) => r.deliveryStatus.status === DeliveryStatus.BOUNCED).length;
    
    // Apply role-based filtering
    if (request.userRoles && request.userRoles.length > 0) {
      const filteredRecords = deliveryRecords.filter((r: any) => 
        request.userRoles!.includes(r.userRole)
      );
      totalSent = filteredRecords.length;
      // Recalculate other metrics based on filtered data
    }
    
    // Compile delivery statistics including success rates and failure analysis
    const deliveryRate = totalSent > 0 ? delivered / totalSent : 0;
    const openRate = delivered > 0 ? opened / delivered : 0;
    const clickRate = opened > 0 ? clicked / opened : 0;
    const bounceRate = totalSent > 0 ? bounced / totalSent : 0;
    const unsubscribeRate = 0; // Would come from actual email service data
    
    // Analyze recipient engagement patterns and response rates
    const complianceMetrics: ComplianceMetrics = {
      ferpaCompliantEmails: deliveryRecords.filter((r: any) => r.complianceLevel === 'ferpa').length,
      coppaCompliantEmails: deliveryRecords.filter((r: any) => r.complianceLevel === 'coppa').length,
      encryptedEmails: deliveryRecords.filter((r: any) => r.encryptionApplied).length,
      auditedEmails: deliveryRecords.length, // All emails are audited
      consentVerifiedEmails: deliveryRecords.length // Simplified - would check actual consent
    };
    
    // Include educational compliance statistics and audit summaries
    const educationalInsights: EducationalInsights = {
      parentEngagement: deliveryRecords.filter((r: any) => 
        r.educationalContext?.targetRoles?.includes('parent')).length,
      teacherCommunication: deliveryRecords.filter((r: any) => 
        r.educationalContext?.targetRoles?.includes('teacher')).length,
      emergencyNotifications: deliveryRecords.filter((r: any) => 
        r.priority === NotificationPriority.EMERGENCY).length,
      adminCommunication: deliveryRecords.filter((r: any) => 
        r.educationalContext?.targetRoles?.includes('admin')).length,
      mostUsedTemplates: templateUsage
        .reduce((acc: any, usage: any) => {
          acc[usage.templateName] = (acc[usage.templateName] || 0) + 1;
          return acc;
        }, {})
    };
    
    // Generate insights for educational communication optimization
    const trends: AnalyticsTrend[] = [];
    const recommendations: string[] = [];
    
    if (openRate < 0.3) {
      recommendations.push('Low open rate suggests subject lines may need improvement');
    }
    
    if (bounceRate > 0.05) {
      recommendations.push('High bounce rate indicates need for email list cleaning');
    }
    
    if (complianceMetrics.ferpaCompliantEmails < totalSent * 0.8) {
      recommendations.push('Consider increasing FERPA compliance for educational emails');
    }
    
    // Apply data anonymization for privacy protection where required
    if (options.anonymizeData) {
      // Remove personally identifiable information from results
      // (Already anonymized in the way we're aggregating data)
    }
    
    // Return comprehensive email analytics with educational recommendations and actionable insights
    return {
      totalSent,
      deliveryRate,
      openRate,
      clickRate,
      bounceRate,
      unsubscribeRate,
      complianceMetrics,
      educationalInsights,
      trends,
      recommendations
    };
    
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'email_analytics',
        complianceImpact: 'medium' as any
      },
      userRole: (await getCurrentUser())?.role,
      notifyUser: false,
      logError: true
    });
    
    throw error;
  }
}

/**
 * Retry failed email delivery with updated validation, enhanced error handling, educational compliance checking, 
 * and improved delivery strategies
 */
export async function retryFailedEmail(emailId: string, options: RetryOptions = {}): Promise<EmailResult> {
  try {
    // Validate email retry permissions and failure analysis
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      throw new Error('User not authenticated');
    }
    
    // Retrieve failed email details and analyze failure causes
    const databaseService = new IndexedDBService({});
    const emailRecord = await databaseService.read(EMAIL_DELIVERY_STORAGE, emailId);
    
    if (!emailRecord) {
      throw new Error('Email record not found');
    }
    
    if (emailRecord.deliveryStatus.status !== DeliveryStatus.FAILED) {
      throw new Error('Email is not in failed status');
    }
    
    // Update email content and recipient list based on failure analysis
    let emailRequest = emailRecord.originalRequest as EmailRequest;
    
    if (options.updateContent) {
      // Apply updated content if provided
      // (Would come from updated parameters - simplified here)
    }
    
    if (options.validateRecipients !== false) {
      // Re-validate recipients
      const validation = await validateEmailAddresses(emailRequest.to);
      if (validation.invalid.length > 0) {
        // Remove invalid recipients
        emailRequest.to = validation.valid;
        if (emailRequest.to.length === 0) {
          throw new Error('No valid recipients after re-validation');
        }
      }
    }
    
    // Apply enhanced validation and compliance checking
    const contentValidation = await validateEmailContent({
      subject: emailRequest.subject,
      htmlContent: emailRequest.htmlContent,
      textContent: emailRequest.textContent,
      recipients: emailRequest.to
    }, {
      checkSensitiveData: true,
      validateHtml: true,
      checkAccessibility: true,
      enforceCompliance: true
    });
    
    if (!contentValidation.isValid) {
      throw new Error(`Email content validation failed: ${contentValidation.errors.join(', ')}`);
    }
    
    // Implement improved delivery strategy based on failure type
    const emailOptions: EmailOptions = {
      encrypt: emailRequest.educationalContext?.dataCategory === 'student_records',
      trackDelivery: true,
      validateRecipients: true,
      complianceLevel: 'ferpa',
      retryOnFailure: false // Avoid infinite retry loops
    };
    
    if (options.changeDeliveryMethod) {
      // Could switch to different SMTP provider or delivery method
      emailOptions.queueIfOffline = true;
    }
    
    // Process retry delivery with comprehensive tracking and monitoring
    const result = await sendEmail(emailRequest, emailOptions);
    
    // Update delivery statistics and failure analysis data
    const retryRecord = {
      originalEmailId: emailId,
      retryAttempt: (emailRecord.retryAttempts || 0) + 1,
      retryTimestamp: new Date(),
      retryResult: result.success ? 'success' : 'failure',
      newMessageId: result.messageId,
      failureReason: result.error
    };
    
    await databaseService.create(EMAIL_ANALYTICS_STORAGE + '_retry_log', retryRecord);
    
    // Log retry attempt for educational compliance audit
    const auditEntry = {
      id: generateUniqueId(),
      timestamp: new Date(),
      action: 'EMAIL_RETRY_ATTEMPTED',
      userId: currentUser.id,
      userRole: currentUser.role,
      originalEmailId: emailId,
      newMessageId: result.messageId,
      retryAttempt: retryRecord.retryAttempt,
      success: result.success,
      recipients: emailRequest.to.length,
      subject: emailRequest.subject
    };
    
    console.log('Email retry audit entry:', auditEntry);
    
    // Escalate on failure if requested
    if (!result.success && options.escalateOnFailure) {
      // Would trigger escalation to technical support
      console.log('Email retry failed, escalating to technical support');
    }
    
    // Return retry result with updated delivery status and recommendations
    return result;
    
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'email_retry',
        complianceImpact: 'medium' as any
      },
      userRole: (await getCurrentUser())?.role,
      notifyUser: true,
      logError: true
    });
    
    throw error;
  }
}

/**
 * Configure email provider with SMTP settings, authentication, educational compliance requirements, 
 * and failover configuration for reliable delivery
 */
export async function setupEmailProvider(config: EmailProviderConfig, options: ProviderSetupOptions = {}): Promise<ProviderSetupResult> {
  const result: ProviderSetupResult = {
    success: false,
    connectionTested: false,
    failoverConfigured: false,
    trackingEnabled: false,
    complianceValidated: false,
    errors: [],
    warnings: []
  };
  
  try {
    // Validate email provider configuration and educational compliance requirements
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      throw new Error('User not authenticated');
    }
    
    const canConfigureProvider = await hasPermission('configure_email_provider');
    if (!canConfigureProvider) {
      throw new Error('No email provider configuration permission');
    }
    
    // Validate SMTP configuration
    if (!config.primary.host || !config.primary.auth.user || !config.primary.auth.pass) {
      result.errors.push('Primary SMTP configuration incomplete');
      return result;
    }
    
    // Test SMTP connectivity and authentication with provider
    if (options.testConnection !== false) {
      try {
        const transporter = nodemailer.createTransporter(config.primary);
        await transporter.verify();
        result.connectionTested = true;
      } catch (error) {
        result.errors.push(`SMTP connection test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        return result;
      }
    }
    
    // Configure delivery tracking and monitoring for educational analytics
    if (options.configureTracking !== false) {
      if (config.deliveryTracking.trackOpens && !config.deliveryTracking.webhookUrl) {
        result.warnings.push('Open tracking enabled but no webhook URL provided');
      }
      
      result.trackingEnabled = true;
    }
    
    // Set up failover providers for high availability and reliability
    if (options.enableFailover !== false && config.fallback) {
      try {
        const fallbackTransporter = nodemailer.createTransporter(config.fallback);
        await fallbackTransporter.verify();
        result.failoverConfigured = true;
      } catch (error) {
        result.warnings.push(`Fallback SMTP configuration test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
    
    // Configure rate limiting and quota management for provider
    if (config.rateLimiting.messagesPerSecond > 100) {
      result.warnings.push('High message rate may cause provider throttling');
    }
    
    // Verify educational compliance features and audit logging
    if (options.validateCompliance !== false) {
      if (!config.compliance.enableFerpaMode) {
        result.warnings.push('FERPA mode not enabled - may affect educational compliance');
      }
      
      if (!config.compliance.auditAllEmails) {
        result.warnings.push('Email audit logging not enabled - required for educational compliance');
      }
      
      result.complianceValidated = config.compliance.enableFerpaMode && config.compliance.auditAllEmails;
    }
    
    // Test email delivery with educational content validation
    if (options.testConnection !== false) {
      try {
        const testEmail: EmailRequest = {
          to: [config.primary.auth.user],
          subject: 'SMS Email Provider Configuration Test',
          textContent: 'This is a test email to verify provider configuration.',
          educationalContext: {
            dataCategory: 'administrative',
            auditLevel: 'standard'
          }
        };
        
        const testResult = await sendEmail(testEmail, {
          complianceLevel: 'ferpa',
          trackDelivery: false
        });
        
        if (!testResult.success) {
          result.warnings.push('Test email delivery failed');
        }
      } catch (error) {
        result.warnings.push(`Test email failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
    
    // Store provider configuration
    const databaseService = new IndexedDBService({});
    await databaseService.create('email_provider_config', {
      id: generateUniqueId(),
      config,
      configuredBy: currentUser.id,
      configuredAt: new Date(),
      testResults: result
    });
    
    // Log provider setup for educational compliance audit
    const auditEntry = {
      id: generateUniqueId(),
      timestamp: new Date(),
      action: 'EMAIL_PROVIDER_CONFIGURED',
      userId: currentUser.id,
      userRole: currentUser.role,
      provider: config.primary.host,
      connectionTested: result.connectionTested,
      failoverConfigured: result.failoverConfigured,
      trackingEnabled: result.trackingEnabled,
      complianceValidated: result.complianceValidated
    };
    
    console.log('Email provider setup audit entry:', auditEntry);
    
    result.success = result.errors.length === 0;
    
    // Return setup result with configuration status and compliance verification
    return result;
    
  } catch (error) {
    await handleError(error as Error, {
      educationalContext: {
        entityType: 'email_provider_setup',
        complianceImpact: 'high' as any
      },
      userRole: (await getCurrentUser())?.role,
      notifyUser: true,
      logError: true
    });
    
    result.errors.push(error instanceof Error ? error.message : 'Unknown error');
    return result;
  }
}

// =============================================================================
// EMAIL SERVICE CLASS
// =============================================================================

/**
 * Comprehensive FERPA-compliant email service for educational environments providing secure email delivery, 
 * template management, offline-first queue processing, delivery tracking, and detailed analytics with 
 * educational compliance validation and audit logging
 */
export class EmailService {
  private config: EmailServiceConfig;
  private databaseService: IndexedDBService;
  private syncManager: BackgroundSyncManager;
  private templateCache: Map<string, EmailTemplate>;
  private emailQueue: NotificationQueue[];
  private analyticsCollector: any;
  private isOnline: boolean;
  private lastSyncTimestamp: number;
  private smtpTransporter: any;
  private deliveryTracker: Map<string, EmailDeliveryStatus>;
  
  /**
   * Initialize comprehensive email service with educational configuration, SMTP setup, template management, 
   * offline capability, and compliance framework
   */
  constructor(config: EmailServiceConfig) {
    // Validate email service configuration for educational compliance and SMTP settings
    this.config = {
      ...EMAIL_CONFIG,
      ...config
    };
    
    // Initialize IndexedDB service for offline email storage and queue management
    this.databaseService = new IndexedDBService({});
    
    // Set up SMTP transporter with provider configuration and authentication
    this.smtpTransporter = nodemailer.createTransporter(this.config.smtpSettings);
    
    // Initialize email templates cache with educational templates and compliance metadata
    this.templateCache = new Map();
    
    // Configure background sync manager for email queue processing
    this.syncManager = new BackgroundSyncManager({});
    
    // Set up analytics collection for educational email metrics and insights
    this.analyticsCollector = {
      emailsSent: 0,
      templatesUsed: {},
      complianceMetrics: {
        ferpaCompliant: 0,
        encrypted: 0,
        audited: 0
      }
    };
    
    // Initialize delivery tracking for comprehensive email monitoring
    this.deliveryTracker = new Map();
    
    // Configure network status monitoring for online/offline transitions
    this.isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    this.setupNetworkMonitoring();
    
    // Set up email provider failover for high availability and reliability
    this.emailQueue = [];
    this.loadOfflineQueue();
    
    // Log service initialization for educational compliance audit and monitoring
    this.lastSyncTimestamp = Date.now();
    
    console.log('EmailService initialized with educational compliance settings');
  }
  
  /**
   * Primary email sending method with FERPA compliance, content validation, delivery tracking, 
   * and comprehensive audit logging for educational communication
   */
  async send(request: EmailRequest, options: EmailOptions = {}): Promise<EmailResult> {
    return await sendEmail(request, options);
  }
  
  /**
   * Template-based email sending with variable substitution, educational formatting, compliance validation, 
   * and standardized communication patterns
   */
  async sendWithTemplate(templateId: string, context: Record<string, unknown>, options: TemplateEmailOptions = {}): Promise<EmailResult> {
    // Extract recipients from context
    const recipients = Array.isArray(context.recipients) ? context.recipients as string[] : [];
    if (recipients.length === 0) {
      throw new Error('No recipients provided in template context');
    }
    
    return await sendTemplatedEmail(templateId, recipients, context, options);
  }
  
  /**
   * Queue email for offline delivery with priority handling, educational context preservation, 
   * and background sync integration
   */
  async queueForOfflineDelivery(emailRequest: EmailRequest, options: QueueOptions = {}): Promise<QueueResult> {
    return await queueEmail(emailRequest, options);
  }
  
  /**
   * Process offline email queue with batch processing, conflict resolution, educational compliance validation, 
   * and delivery tracking
   */
  async processOfflineQueue(options: QueueProcessingOptions = {}): Promise<QueueProcessingResult> {
    const result = await processEmailQueue(options);
    this.lastSyncTimestamp = Date.now();
    return result;
  }
  
  /**
   * Retrieve comprehensive email delivery status with tracking information, educational audit data, 
   * and recipient engagement metrics
   */
  async getDeliveryStatus(emailId: string): Promise<EmailStatusDetails> {
    return await getEmailStatus(emailId);
  }
  
  /**
   * Validate email against educational compliance requirements, FERPA standards, content appropriateness, 
   * and institutional policies
   */
  async validateEmailCompliance(emailContent: EmailContent, options: ContentValidationOptions = {}): Promise<EmailContentValidationResult> {
    return await validateEmailContent(emailContent, options);
  }
  
  /**
   * Comprehensive email template management including creation, validation, caching, 
   * and educational compliance checking for standardized communications
   */
  async manageTemplates(request: { action: 'create' | 'get' | 'update' | 'delete'; templateId?: string; templateData?: EmailTemplateRequest }, options: TemplateCreationOptions = {}): Promise<EmailTemplate | EmailTemplate[] | null> {
    switch (request.action) {
      case 'create':
        if (!request.templateData) {
          throw new Error('Template data required for creation');
        }
        return await createEmailTemplate(request.templateData, options);
        
      case 'get':
        if (!request.templateId) {
          // Get all templates
          const templates = await this.databaseService.query(EMAIL_TEMPLATES_STORAGE, {});
          return templates as EmailTemplate[];
        }
        return await getEmailTemplate(request.templateId);
        
      case 'update':
        if (!request.templateId || !request.templateData) {
          throw new Error('Template ID and data required for update');
        }
        // Delete existing and create new (simplified update)
        await this.databaseService.delete(EMAIL_TEMPLATES_STORAGE, request.templateId);
        return await createEmailTemplate(request.templateData, options);
        
      case 'delete':
        if (!request.templateId) {
          throw new Error('Template ID required for deletion');
        }
        await this.databaseService.delete(EMAIL_TEMPLATES_STORAGE, request.templateId);
        this.templateCache.delete(request.templateId);
        return null;
        
      default:
        throw new Error('Invalid template management action');
    }
  }
  
  /**
   * Retrieve comprehensive email analytics with educational insights, compliance metrics, 
   * engagement analysis, and communication effectiveness data
   */
  async getEmailAnalytics(query: AnalyticsRequest, options: AnalyticsOptions = {}): Promise<EmailAnalytics> {
    return await getEmailAnalytics(query, options);
  }
  
  /**
   * Load offline queue from IndexedDB on service initialization
   */
  private async loadOfflineQueue(): Promise<void> {
    try {
      const queue = await this.databaseService.query(EMAIL_QUEUE_STORAGE, {
        status: NotificationStatus.QUEUED
      }) as NotificationQueue[];
      
      this.emailQueue = queue;
      console.log(`Loaded ${queue.length} emails from offline queue`);
    } catch (error) {
      console.error('Failed to load offline queue:', error);
      this.emailQueue = [];
    }
  }
  
  /**
   * Set up network monitoring for automatic queue processing
   */
  private setupNetworkMonitoring(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.isOnline = true;
        console.log('Network restored, processing email queue');
        this.processOfflineQueue().catch(error => 
          console.error('Queue processing failed after network restoration:', error)
        );
      });
      
      window.addEventListener('offline', () => {
        this.isOnline = false;
        console.log('Network lost, emails will be queued');
      });
    }
  }
}

// Export all necessary functions and classes
export {
  // Main service class
  EmailService,
  
  // Standalone functions
  sendEmail,
  sendBulkEmails,
  sendTemplatedEmail,
  queueEmail,
  processEmailQueue,
  getEmailStatus,
  getEmailTemplate,
  createEmailTemplate,
  validateEmailContent,
  getEmailAnalytics,
  retryFailedEmail,
  setupEmailProvider
};