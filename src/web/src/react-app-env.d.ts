/// <reference types="react-scripts" />

/**
 * TypeScript Ambient Module Declarations for School Management System PWA
 * 
 * Provides comprehensive type safety for educational Progressive Web Application environment,
 * extending React types with service worker APIs, IndexedDB interfaces, educational domain globals,
 * environment variables, and browser API augmentations for offline-first educational operations.
 * 
 * Features:
 * - 30-day offline capability with robust data synchronization
 * - FERPA/COPPA compliance with educational data protection
 * - Role-based access control (RBAC) type enforcement
 * - Progressive Web App specific type declarations
 * - Educational domain type extensions and global utilities
 * - Service Worker and Background Sync type augmentations
 * - IndexedDB educational data structure declarations
 * - Browser API extensions for educational device capabilities
 * 
 * @fileoverview Ambient declarations for educational PWA TypeScript environment
 * @version 1.0.0
 * @author School Management System Development Team
 * @since 2024
 */

// =============================================================================
// EDUCATIONAL PWA GLOBAL CONSTANTS
// =============================================================================

declare const EDUCATIONAL_PWA_VERSION: '1.0.0';
declare const OFFLINE_CAPABILITY_DAYS: 30;

// =============================================================================
// NODE.JS PROCESS ENVIRONMENT INTERFACE EXTENSION
// =============================================================================

declare namespace NodeJS {
  interface ProcessEnv {
    // Core Application Settings
    readonly NODE_ENV: 'development' | 'test' | 'production';
    readonly REACT_APP_VERSION?: string;
    readonly REACT_APP_BUILD_TIMESTAMP?: string;
    readonly REACT_APP_NAME?: string;
    readonly REACT_APP_DESCRIPTION?: string;

    // Progressive Web Application Configuration
    readonly REACT_APP_PWA_MODE?: string;
    readonly REACT_APP_OFFLINE_DURATION?: string;
    readonly REACT_APP_SERVICE_WORKER_ENABLED?: string;
    readonly REACT_APP_BACKGROUND_SYNC_ENABLED?: string;
    readonly REACT_APP_PUSH_NOTIFICATIONS_ENABLED?: string;
    readonly REACT_APP_INSTALL_PROMPT_ENABLED?: string;
    readonly REACT_APP_CACHE_STRATEGY?: 'cache-first' | 'network-first' | 'stale-while-revalidate';
    readonly REACT_APP_CACHE_MAX_SIZE?: string;
    readonly REACT_APP_SYNC_INTERVAL?: string;
    readonly REACT_APP_MAX_OFFLINE_QUEUE_SIZE?: string;

    // API Configuration
    readonly REACT_APP_API_URL: string;
    readonly REACT_APP_API_TIMEOUT?: string;
    readonly REACT_APP_API_RETRY_ATTEMPTS?: string;
    readonly REACT_APP_API_RETRY_DELAY?: string;
    readonly REACT_APP_API_BASE_PATH?: string;
    readonly REACT_APP_WEBSOCKET_URL?: string;
    readonly REACT_APP_CDN_URL?: string;
    readonly REACT_APP_UPLOAD_URL?: string;

    // AWS Cloud Services Configuration
    readonly REACT_APP_AWS_REGION: string;
    readonly REACT_APP_AWS_COGNITO_USER_POOL_ID: string;
    readonly REACT_APP_AWS_COGNITO_APP_CLIENT_ID?: string;
    readonly REACT_APP_AWS_S3_BUCKET?: string;
    readonly REACT_APP_AWS_S3_REGION?: string;
    readonly REACT_APP_AWS_CLOUDFRONT_DOMAIN?: string;
    readonly REACT_APP_AWS_AMPLIFY_APP_ID: string;
    readonly REACT_APP_AWS_PINPOINT_APP_ID?: string;

    // Database Configuration
    readonly REACT_APP_DATABASE_NAME?: string;
    readonly REACT_APP_DATABASE_VERSION?: string;
    readonly REACT_APP_ENCRYPTION_ENABLED?: string;
    readonly REACT_APP_ENCRYPTION_ALGORITHM?: string;
    readonly REACT_APP_ENCRYPTION_KEY_LENGTH?: string;
    readonly REACT_APP_AUDIT_LOGGING_ENABLED?: string;
    readonly REACT_APP_DATA_RETENTION_DAYS?: string;
    readonly REACT_APP_STORAGE_QUOTA_MB?: string;
    readonly REACT_APP_BACKUP_ENABLED?: string;
    readonly REACT_APP_BACKUP_INTERVAL?: string;

    // Educational Compliance Configuration
    readonly REACT_APP_FERPA_COMPLIANCE_ENABLED: string;
    readonly REACT_APP_COPPA_COMPLIANCE_ENABLED: string;
    readonly REACT_APP_GDPR_COMPLIANCE_ENABLED?: string;
    readonly REACT_APP_EDUCATIONAL_ROLE_ENFORCEMENT?: string;
    readonly REACT_APP_STUDENT_DATA_ENCRYPTION?: string;
    readonly REACT_APP_PARENTAL_CONSENT_REQUIRED?: string;
    readonly REACT_APP_DATA_ANONYMIZATION_ENABLED?: string;
    readonly REACT_APP_AUDIT_TRAIL_MANDATORY?: string;
    readonly REACT_APP_COMPLIANCE_REPORTING_ENABLED?: string;
    readonly REACT_APP_CONSENT_AGE_THRESHOLD?: string;

    // Security Configuration
    readonly REACT_APP_JWT_SECRET: string;
    readonly REACT_APP_JWT_EXPIRY?: string;
    readonly REACT_APP_SESSION_TIMEOUT?: string;
    readonly REACT_APP_TOKEN_REFRESH_INTERVAL?: string;
    readonly REACT_APP_MFA_ENABLED?: string;
    readonly REACT_APP_BIOMETRIC_AUTH_ENABLED?: string;
    readonly REACT_APP_PASSWORD_MIN_LENGTH?: string;
    readonly REACT_APP_PASSWORD_COMPLEXITY_REQUIRED?: string;
    readonly REACT_APP_CSRF_PROTECTION_ENABLED?: string;
    readonly REACT_APP_XSS_PROTECTION_ENABLED?: string;

    // Feature Flags
    readonly REACT_APP_FEATURE_STUDENT_MANAGEMENT?: string;
    readonly REACT_APP_FEATURE_ATTENDANCE_TRACKING?: string;
    readonly REACT_APP_FEATURE_SUPPLY_MANAGEMENT?: string;
    readonly REACT_APP_FEATURE_INFRASTRUCTURE_TRACKING?: string;
    readonly REACT_APP_FEATURE_ADVANCED_REPORTING?: string;
    readonly REACT_APP_FEATURE_OFFLINE_MODE?: string;
    readonly REACT_APP_FEATURE_PUSH_NOTIFICATIONS?: string;
    readonly REACT_APP_FEATURE_BIOMETRIC_AUTH?: string;
    readonly REACT_APP_FEATURE_ANALYTICS?: string;
    readonly REACT_APP_FEATURE_EXPORT_DATA?: string;
    readonly REACT_APP_FEATURE_BULK_OPERATIONS?: string;
    readonly REACT_APP_FEATURE_PHOTO_CAPTURE?: string;

    // Analytics and Monitoring
    readonly REACT_APP_ENABLE_ANALYTICS?: string;
    readonly REACT_APP_GOOGLE_ANALYTICS_ID?: string;
    readonly REACT_APP_SENTRY_DSN?: string;
    readonly REACT_APP_PERFORMANCE_MONITORING?: string;
    readonly REACT_APP_ERROR_TRACKING_ENABLED?: string;
    readonly REACT_APP_LIGHTHOUSE_CI_ENABLED?: string;
    readonly REACT_APP_WEB_VITALS_ENABLED?: string;
    readonly REACT_APP_ACCESSIBILITY_MONITORING?: string;
    readonly REACT_APP_USAGE_ANALYTICS_ENABLED?: string;

    // Educational Context Configuration
    readonly REACT_APP_EDUCATIONAL_COMPLIANCE?: string;
    readonly REACT_APP_ACADEMIC_YEAR_START?: string;
    readonly REACT_APP_ACADEMIC_YEAR_END?: string;
    readonly REACT_APP_SCHOOL_TIMEZONE?: string;
    readonly REACT_APP_GRADING_PERIODS?: string;
    readonly REACT_APP_MAX_STUDENTS_PER_CLASS?: string;
    readonly REACT_APP_ATTENDANCE_GRACE_PERIOD?: string;
    readonly REACT_APP_PARENT_PORTAL_ENABLED?: string;
    readonly REACT_APP_TEACHER_DASHBOARD_ENABLED?: string;
    readonly REACT_APP_PRINCIPAL_REPORTS_ENABLED?: string;
    readonly REACT_APP_DISTRICT_ANALYTICS_ENABLED?: string;

    // Encryption Key (Backend Only - Not Accessible to Client)
    readonly REACT_APP_ENCRYPTION_KEY?: string;
  }
}

// =============================================================================
// EDUCATIONAL SYNC MANAGER INTERFACE
// =============================================================================

interface EducationalSyncManager {
  /**
   * Synchronizes student enrollment and academic data with conflict resolution
   * Handles FERPA-compliant student information with educational business rules
   */
  syncStudentData(data: any[]): Promise<SyncResult>;

  /**
   * Synchronizes attendance records with educational compliance validation
   * Ensures attendance data integrity and reporting compliance
   */
  syncAttendanceData(data: any[]): Promise<SyncResult>;

  /**
   * Synchronizes supply chain and inventory data with photo documentation
   * Manages educational resource allocation and asset tracking
   */
  syncSupplyData(data: any[]): Promise<SyncResult>;

  /**
   * Handles educational data synchronization conflicts with business rules
   * Applies educational domain-specific conflict resolution strategies
   */
  handleConflicts(conflicts: ConflictResolution[]): Promise<void>;

  /**
   * Performs comprehensive educational data validation
   * Validates compliance with FERPA, COPPA, and educational standards
   */
  validateEducationalData(data: any): Promise<EducationalValidationResult>;

  /**
   * Manages educational workflow synchronization
   * Handles enrollment processes, grade reporting, and administrative workflows
   */
  syncEducationalWorkflows(workflows: EducationalWorkflow[]): Promise<void>;
}

// =============================================================================
// EDUCATIONAL SYNCHRONIZATION TYPES
// =============================================================================

interface SyncResult {
  success: boolean;
  conflictsResolved: number;
  recordsProcessed: number;
  errors: SyncError[];
  warnings: SyncWarning[];
  complianceStatus: ComplianceStatus;
  educationalImpact: EducationalImpactAssessment;
}

interface ConflictResolution {
  conflictType: ConflictType;
  resolutionStrategy: ConflictResolutionStrategy;
  originalData: any;
  conflictingData: any;
  resolvedData: any;
  educationalContext: EducationalContext;
}

interface SyncError {
  code: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  educationalImpact: EducationalImpactLevel;
  complianceImplications: ComplianceImplication[];
}

interface SyncWarning {
  code: string;
  message: string;
  recommendation: string;
  educationalGuidance: string;
}

interface ComplianceStatus {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  auditTrailComplete: boolean;
  parentalConsentValid: boolean;
  encryptionApplied: boolean;
}

interface EducationalImpactAssessment {
  studentDataImpact: 'none' | 'minimal' | 'moderate' | 'significant';
  attendanceReportingImpact: 'none' | 'minimal' | 'moderate' | 'significant';
  supplyChainImpact: 'none' | 'minimal' | 'moderate' | 'significant';
  complianceRisk: 'low' | 'medium' | 'high' | 'critical';
}

interface EducationalContext {
  schoolId: string;
  academicYear: string;
  gradeLevel?: string;
  className?: string;
  userId: string;
  userRole: UserRole;
  complianceFlags: ComplianceFlag[];
}

interface EducationalWorkflow {
  workflowType: 'enrollment' | 'attendance' | 'grading' | 'supply_request' | 'infrastructure_maintenance';
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  educationalContext: EducationalContext;
  data: any;
}

interface EducationalValidationResult {
  isValid: boolean;
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  violations: ValidationViolation[];
  warnings: ValidationWarning[];
  recommendations: string[];
}

interface ValidationViolation {
  field: string;
  violationType: 'required' | 'format' | 'compliance' | 'business_rule';
  message: string;
  severity: 'error' | 'warning';
  educationalGuidance: string;
}

interface ValidationWarning {
  field: string;
  message: string;
  recommendation: string;
  complianceNote: string;
}

type ConflictType = 'data_mismatch' | 'timestamp_conflict' | 'permission_denied' | 'compliance_violation';
type ConflictResolutionStrategy = 'server_wins' | 'client_wins' | 'merge' | 'manual_review' | 'educational_priority';
type EducationalImpactLevel = 'none' | 'student_specific' | 'classroom_wide' | 'school_wide' | 'district_wide';
type ComplianceImplication = 'ferpa_violation' | 'coppa_violation' | 'audit_required' | 'parental_notification';
type ComplianceFlag = 'under_13' | 'special_needs' | 'parental_consent_required' | 'directory_opt_out';
type UserRole = 'DISTRICT_ADMIN' | 'PRINCIPAL' | 'TEACHER' | 'SUPPLY_OFFICER' | 'PARENT' | 'STUDENT';

// =============================================================================
// WINDOW INTERFACE EXTENSION
// =============================================================================

declare interface Window {
  /**
   * Educational PWA global configuration and utilities
   * Provides access to school management system globals and educational constants
   */
  educationalPWA?: EducationalPWAGlobals;

  /**
   * Service worker registration for offline-first PWA capabilities
   * Enables background sync, push notifications, and caching strategies
   */
  serviceWorkerRegistration?: ServiceWorkerRegistration;

  /**
   * IndexedDB factory for educational data storage
   * Provides persistent storage for student, attendance, supply, and infrastructure data
   */
  readonly indexedDB: IDBFactory;

  /**
   * Cache storage for PWA asset and API response caching
   * Enables offline-first operation with strategic resource caching
   */
  readonly caches: CacheStorage;

  /**
   * Webkit file system for educational file storage (Safari compatibility)
   * Provides access to device file system for educational document storage
   */
  webkitRequestFileSystem?: (type: number, size: number, 
    successCallback: (fs: any) => void, errorCallback?: (err: any) => void) => void;

  /**
   * Device motion events for educational mobile interactions
   * Enables device orientation and motion detection for educational activities
   */
  DeviceMotionEvent?: typeof DeviceMotionEvent;

  /**
   * Device orientation events for educational tablet interactions
   * Supports educational activities that require device orientation awareness
   */
  DeviceOrientationEvent?: typeof DeviceOrientationEvent;

  /**
   * Educational PWA installation prompt event
   * Handles PWA installation prompts with educational context
   */
  onbeforeinstallprompt?: (event: BeforeInstallPromptEvent) => void;

  /**
   * Educational app state change event
   * Handles visibility changes for educational session management
   */
  onvisibilitychange?: (event: Event) => void;
}

// =============================================================================
// NAVIGATOR INTERFACE EXTENSION
// =============================================================================

declare interface Navigator {
  /**
   * Service worker container for PWA functionality
   * Enables service worker registration and messaging for offline-first operation
   */
  readonly serviceWorker: ServiceWorkerContainer;

  /**
   * Storage manager for PWA storage quota management
   * Manages IndexedDB and Cache API storage quotas for educational data
   */
  storage?: StorageManager;

  /**
   * Permissions API for educational device access
   * Manages permissions for camera, location, notifications, and other device features
   */
  permissions?: Permissions;

  /**
   * Web Share API for educational content sharing
   * Enables sharing of educational documents, reports, and student information
   */
  share?: (data: ShareData) => Promise<void>;

  /**
   * Wake Lock API for educational session continuity
   * Prevents screen sleep during educational activities and assessments
   */
  wakeLock?: WakeLock;

  /**
   * Media capture for educational photo documentation
   * Enables camera access for student photos, supply documentation, and facility images
   */
  getUserMedia?: (constraints: MediaStreamConstraints) => Promise<MediaStream>;

  /**
   * Geolocation API for educational facility tracking
   * Provides location services for supply delivery, field trips, and facility management
   */
  geolocation: Geolocation;

  /**
   * Online/offline status detection for PWA connectivity management
   * Enables offline-first strategies and sync scheduling
   */
  readonly onLine: boolean;

  /**
   * Network information for educational PWA optimization
   * Provides network speed and data usage optimization for schools with limited bandwidth
   */
  connection?: NetworkInformation;

  /**
   * Clipboard API for educational content management
   * Enables copy/paste functionality for educational forms and data entry
   */
  clipboard?: Clipboard;
}

// =============================================================================
// SERVICE WORKER GLOBAL SCOPE EXTENSION
// =============================================================================

declare interface ServiceWorkerGlobalScope {
  /**
   * Educational data synchronization manager for offline-first operations
   * Handles background sync of student, attendance, supply, and infrastructure data
   */
  educationalSync?: EducationalSyncManager;

  /**
   * Cache storage available in service worker context
   * Provides access to PWA caching strategies from service worker
   */
  readonly caches: CacheStorage;

  /**
   * IndexedDB factory available in service worker context
   * Enables direct database operations from service worker for background sync
   */
  readonly indexedDB: IDBFactory;

  /**
   * Service worker registration in global scope
   * Provides access to registration details and update mechanisms
   */
  readonly registration: ServiceWorkerRegistration;

  /**
   * Educational background sync event handler
   * Processes queued educational data operations when network connectivity is restored
   */
  onbackgroundsync?: (event: BackgroundSyncEvent) => void;

  /**
   * Educational push notification handler
   * Processes educational notifications for attendance alerts, grade updates, and emergencies
   */
  onpush?: (event: PushEvent) => void;

  /**
   * Educational fetch event handler
   * Intercepts network requests and provides offline-first responses for educational data
   */
  onfetch?: (event: FetchEvent) => void;

  /**
   * Educational service worker installation handler
   * Sets up educational PWA caching strategies and database initialization
   */
  oninstall?: (event: ExtendableEvent) => void;

  /**
   * Educational service worker activation handler
   * Manages cache cleanup and educational data migration during PWA updates
   */
  onactivate?: (event: ExtendableEvent) => void;
}

// =============================================================================
// EDUCATIONAL PWA GLOBALS NAMESPACE
// =============================================================================

declare namespace EducationalPWAGlobals {
  /**
   * Educational PWA application version for compatibility validation
   */
  const version: '1.0.0';

  /**
   * Maximum offline operation duration in days (30 days for educational continuity)
   */
  const offlineCapabilityDays: 30;

  /**
   * FERPA compliance status indicator for educational data protection
   */
  const ferpaCompliant: true;

  /**
   * COPPA compliance status indicator for children's data protection
   */
  const coppaCompliant: true;

  /**
   * Supported educational user roles for role-based access control
   */
  const supportedRoles: readonly ['DISTRICT_ADMIN', 'PRINCIPAL', 'TEACHER', 'SUPPLY_OFFICER'];

  /**
   * Supported educational grade levels for academic management
   */
  const supportedGrades: readonly [
    'PREKINDERGARTEN', 'KINDERGARTEN', 'GRADE_1', 'GRADE_2', 'GRADE_3', 'GRADE_4',
    'GRADE_5', 'GRADE_6', 'GRADE_7', 'GRADE_8', 'GRADE_9', 'GRADE_10', 'GRADE_11', 'GRADE_12'
  ];

  /**
   * Educational attendance codes for compliance reporting
   */
  const attendanceCodes: readonly ['P', 'A', 'T', 'EA', 'ET', 'ED'];

  /**
   * Educational academic subjects for curriculum management
   */
  const academicSubjects: readonly [
    'MATHEMATICS', 'ENGLISH_LANGUAGE_ARTS', 'SCIENCE', 'SOCIAL_STUDIES',
    'PHYSICAL_EDUCATION', 'ART', 'MUSIC', 'FOREIGN_LANGUAGE', 'TECHNOLOGY', 'CAREER_EDUCATION'
  ];

  /**
   * Educational supply categories for inventory management
   */
  const supplyCategories: readonly [
    'CLASSROOM_SUPPLIES', 'TECHNOLOGY', 'FURNITURE', 'TEXTBOOKS',
    'MAINTENANCE_SUPPLIES', 'OFFICE_SUPPLIES', 'SAFETY_EQUIPMENT'
  ];

  /**
   * Educational facility types for infrastructure management
   */
  const facilityTypes: readonly [
    'CLASSROOM', 'LIBRARY', 'GYMNASIUM', 'CAFETERIA', 'OFFICE',
    'LABORATORY', 'AUDITORIUM', 'PLAYGROUND', 'PARKING'
  ];
}

// =============================================================================
// EXTENDED SHARE DATA INTERFACE
// =============================================================================

interface ShareData {
  /**
   * Educational content title for sharing
   */
  title?: string;

  /**
   * Educational content text description for sharing
   */
  text?: string;

  /**
   * Educational content URL for sharing
   */
  url?: string;

  /**
   * Educational files for sharing (reports, photos, documents)
   */
  files?: File[];
}

// =============================================================================
// WAKE LOCK INTERFACE FOR EDUCATIONAL SESSION CONTINUITY
// =============================================================================

interface WakeLock {
  /**
   * Request screen wake lock for educational activities
   * Prevents screen sleep during student assessments and data entry
   */
  request(type: 'screen'): Promise<WakeLockSentinel>;
}

interface WakeLockSentinel {
  readonly type: 'screen';
  release(): Promise<void>;
  addEventListener(type: 'release', listener: (event: Event) => void): void;
  removeEventListener(type: 'release', listener: (event: Event) => void): void;
}

// =============================================================================
// PWA INSTALLATION EVENT INTERFACE
// =============================================================================

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

// =============================================================================
// BACKGROUND SYNC EVENT INTERFACE
// =============================================================================

interface BackgroundSyncEvent extends ExtendableEvent {
  readonly tag: string;
  readonly lastChance: boolean;
}

// =============================================================================
// NETWORK INFORMATION INTERFACE
// =============================================================================

interface NetworkInformation extends EventTarget {
  readonly type?: 'bluetooth' | 'cellular' | 'ethernet' | 'none' | 'other' | 'unknown' | 'wifi' | 'wimax';
  readonly effectiveType?: '2g' | '3g' | '4g' | 'slow-2g';
  readonly downlink?: number;
  readonly downlinkMax?: number;
  readonly rtt?: number;
  readonly saveData?: boolean;
  onchange?: ((this: NetworkInformation, ev: Event) => any) | null;
}

// =============================================================================
// FERPA COMPLIANT DATA INTERFACE
// =============================================================================

interface FERPACompliantData {
  /**
   * Indicates if educational data is encrypted for FERPA compliance
   */
  encrypted: boolean;

  /**
   * Indicates if educational data access is logged for audit trails
   */
  accessLogged: boolean;

  /**
   * Indicates if parental consent is obtained for educational data use
   */
  parentalConsent: boolean;

  /**
   * Educational directory information opt-out status
   */
  directoryOptOut?: boolean;

  /**
   * Educational data retention period in compliance with FERPA
   */
  retentionPeriod: number;

  /**
   * Educational data classification level for access control
   */
  dataClassification: 'public' | 'directory' | 'educational_records' | 'confidential';
}

// =============================================================================
// COPPA COMPLIANT DATA INTERFACE
// =============================================================================

interface COPPACompliantData {
  /**
   * Indicates if student age is verified for COPPA compliance
   */
  ageVerified: boolean;

  /**
   * Indicates if verifiable parental consent is obtained for children under 13
   */
  parentalConsent: boolean;

  /**
   * Indicates if data collection is minimized for children's privacy protection
   */
  dataMinimized: boolean;

  /**
   * Parental access and control provisions for children's data
   */
  parentalAccess?: boolean;

  /**
   * Third-party data sharing restrictions for children's data
   */
  thirdPartySharing?: boolean;

  /**
   * Marketing and behavioral advertising restrictions for children
   */
  marketingOptOut?: boolean;
}

// =============================================================================
// EDUCATIONAL PWA CACHE STORAGE EXTENSIONS
// =============================================================================

interface CacheStorage {
  /**
   * Add educational assets to cache with optimized strategies
   * Implements educational-specific caching for student photos, reports, and documents
   */
  addEducationalAssets?(assets: string[]): Promise<void>;

  /**
   * Educational cache cleanup with compliance considerations
   * Removes expired educational data while maintaining audit trails
   */
  cleanupEducationalCache?(): Promise<void>;
}

// =============================================================================
// EDUCATIONAL INDEXED DB EXTENSIONS
// =============================================================================

interface IDBFactory {
  /**
   * Opens educational database with compliance and encryption support
   * Provides FERPA-compliant database access with audit logging
   */
  openEducationalDB?(name: string, version?: number): Promise<IDBDatabase>;
}

// =============================================================================
// EDUCATIONAL NOTIFICATION EXTENSIONS
// =============================================================================

interface Notification {
  /**
   * Educational context for notification routing and handling
   * Provides school-specific notification metadata and compliance tracking
   */
  educationalContext?: {
    type: 'attendance' | 'enrollment' | 'emergency' | 'system';
    schoolId?: string;
    classId?: string;
    studentId?: string;
    urgencyLevel?: 'low' | 'medium' | 'high' | 'critical';
    complianceRequired?: boolean;
    parentalNotification?: boolean;
  };
}

// =============================================================================
// EDUCATIONAL PWA FETCH API EXTENSIONS
// =============================================================================

declare function fetch(
  input: RequestInfo | URL,
  init?: RequestInit & {
    /**
     * Educational offline handling configuration
     */
    offlineFirst?: boolean;
    /**
     * Educational data encryption for API requests
     */
    encryptEducationalData?: boolean;
    /**
     * Educational sync queue integration for offline requests
     */
    addToSyncQueue?: boolean;
    /**
     * Educational compliance headers for FERPA/COPPA
     */
    complianceHeaders?: Record<string, string>;
  }
): Promise<Response>;

// =============================================================================
// EDUCATIONAL GEOLOCATION EXTENSIONS
// =============================================================================

interface Geolocation {
  /**
   * Educational facility GPS tracking for supply delivery and field trips
   */
  getEducationalPosition?(
    successCallback: (position: GeolocationPosition & { educationalFacility?: string }) => void,
    errorCallback?: (error: GeolocationPositionError) => void,
    options?: PositionOptions & { facilityTracking?: boolean }
  ): void;
}

// =============================================================================
// TYPE DECLARATIONS FOR EDUCATIONAL PWA MODULES
// =============================================================================

declare module '*.module.css' {
  const classes: { [key: string]: string };
  export default classes;
}

declare module '*.module.scss' {
  const classes: { [key: string]: string };
  export default classes;
}

declare module '*.worker.ts' {
  class WebpackWorker extends Worker {
    constructor();
  }
  export default WebpackWorker;
}

// =============================================================================
// EDUCATIONAL PWA WEB APP MANIFEST INTERFACE
// =============================================================================

interface WebAppManifest {
  name: string;
  short_name: string;
  description: string;
  start_url: string;
  scope: string;
  display: 'fullscreen' | 'standalone' | 'minimal-ui' | 'browser';
  orientation: 'portrait' | 'landscape' | 'portrait-primary' | 'landscape-primary';
  theme_color: string;
  background_color: string;
  icons: Array<{
    src: string;
    sizes: string;
    type: string;
    purpose?: 'any' | 'maskable' | 'monochrome';
  }>;
  shortcuts?: Array<{
    name: string;
    short_name?: string;
    description: string;
    url: string;
    icons?: Array<{
      src: string;
      sizes: string;
      type: string;
    }>;
  }>;
  categories?: string[];
  screenshots?: Array<{
    src: string;
    sizes: string;
    type: string;
    platform?: 'narrow' | 'wide';
    label?: string;
  }>;
}

// =============================================================================
// EDUCATIONAL PWA GLOBAL TYPE AUGMENTATIONS
// =============================================================================

declare global {
  /**
   * Educational PWA service worker message types for background operations
   */
  type EducationalSWMessage = {
    type: 'SYNC_STUDENTS' | 'SYNC_ATTENDANCE' | 'SYNC_SUPPLIES' | 'SYNC_INFRASTRUCTURE' | 
          'CACHE_EDUCATIONAL_ASSETS' | 'VALIDATE_COMPLIANCE' | 'AUDIT_ACCESS';
    payload?: any;
    timestamp: number;
    educationalContext: EducationalContext;
  };

  /**
   * Educational PWA IndexedDB schema for school management data
   */
  interface EducationalIndexedDBSchema {
    students: any;
    classes: any;
    staff: any;
    attendance: any;
    supplies: any;
    infrastructure: any;
    notifications: any;
    audit_logs: any;
    sync_queue: any;
    educational_settings: any;
    compliance_records: any;
    parent_portal: any;
  }

  /**
   * Educational PWA storage events for data synchronization
   */
  interface EducationalStorageEvent extends Event {
    readonly educationalData: boolean;
    readonly complianceRequired: boolean;
    readonly ferpaProtected: boolean;
    readonly coppaApplicable: boolean;
  }

  /**
   * Educational PWA offline status with educational context
   */
  interface EducationalOfflineStatus {
    isOnline: boolean;
    lastSyncTime: number;
    queuedOperations: number;
    offlineDuration: number;
    educationalDataIntegrity: boolean;
    complianceStatus: ComplianceStatus;
  }

  namespace JSX {
    interface IntrinsicElements {
      'educational-pwa-component': any;
    }
  }
}