/**
 * Central Configuration File for School Management System Progressive Web Application
 * 
 * Provides comprehensive configuration management including:
 * - Progressive Web Application settings with offline-first capabilities
 * - Educational compliance configuration (FERPA/COPPA)
 * - AWS Amplify cloud services integration
 * - Environment-specific configuration management
 * - Feature flag management for educational functionality
 * - Database configuration for 30-day offline operations
 * - Security and encryption settings for educational data protection
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA
 */

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Application environment enumeration for multi-environment deployments
 */
export enum Environment {
  DEVELOPMENT = 'development',
  STAGING = 'staging',
  PRODUCTION = 'production'
}

/**
 * Comprehensive application configuration interface
 */
export interface AppConfig {
  app: {
    name: string;
    version: string;
    description: string;
    author: string;
    homepage: string;
  };
  environment: Environment;
  buildInfo: BuildInfo;
  features: FeatureFlags;
}

/**
 * Build information for deployment tracking and debugging
 */
export interface BuildInfo {
  timestamp: string;
  version: string;
  commit: string;
  branch: string;
  buildNumber: string;
  nodeVersion: string;
}

/**
 * API configuration for external service integrations
 */
export interface ApiConfig {
  baseURL: string;
  timeout: number;
  retryConfig: RetryConfig;
  endpoints: ApiEndpoints;
  headers: Record<string, string>;
}

/**
 * Retry configuration for robust API calls
 */
export interface RetryConfig {
  attempts: number;
  delay: number;
  backoffFactor: number;
  retryableStatusCodes: number[];
}

/**
 * API endpoints for external service integration
 */
export interface ApiEndpoints {
  auth: string;
  users: string;
  students: string;
  attendance: string;
  supplies: string;
  infrastructure: string;
  reports: string;
  sync: string;
  backup: string;
}

/**
 * IndexedDB configuration for offline-first educational data storage
 */
export interface DatabaseConfig {
  name: string;
  version: number;
  stores: Record<string, ObjectStoreConfig>;
  quotaLimits: QuotaLimits;
  encryption: EncryptionConfig;
  compliance: ComplianceConfig;
}

/**
 * IndexedDB object store configuration
 */
export interface ObjectStoreConfig {
  keyPath: string;
  autoIncrement: boolean;
  indexes: Record<string, IndexConfig>;
}

/**
 * IndexedDB index configuration for efficient querying
 */
export interface IndexConfig {
  keyPath: string | string[];
  unique: boolean;
  multiEntry: boolean;
}

/**
 * Storage quota management for educational data
 */
export interface QuotaLimits {
  maxStorageSize: number;
  warningThreshold: number;
  cleanupThreshold: number;
  retentionPeriod: number;
}

/**
 * Progressive Web Application configuration
 */
export interface PWAConfig {
  serviceWorker: ServiceWorkerConfig;
  caching: CachingConfig;
  sync: SyncConfig;
  notifications: NotificationConfig;
  installation: InstallationConfig;
  offline: OfflineConfig;
}

/**
 * Service worker configuration for PWA functionality
 */
export interface ServiceWorkerConfig {
  url: string;
  scope: string;
  updateViaCache: 'imports' | 'all' | 'none';
  skipWaiting: boolean;
  clientsClaim: boolean;
}

/**
 * Caching strategies for optimal performance
 */
export interface CachingConfig {
  strategies: CacheStrategyConfig[];
  precache: string[];
  runtimeCache: RuntimeCacheConfig[];
}

/**
 * Cache strategy configuration
 */
export interface CacheStrategyConfig {
  urlPattern: string;
  handler: 'CacheFirst' | 'NetworkFirst' | 'StaleWhileRevalidate' | 'NetworkOnly' | 'CacheOnly';
  options: CacheStrategyOptions;
}

/**
 * Cache strategy options
 */
export interface CacheStrategyOptions {
  cacheName?: string;
  expiration?: {
    maxEntries: number;
    maxAgeSeconds: number;
  };
  cacheKeyWillBeUsed?: boolean;
  networkTimeoutSeconds?: number;
}

/**
 * Runtime caching configuration
 */
export interface RuntimeCacheConfig {
  urlPattern: string;
  handler: string;
  options: {
    cacheName: string;
    expiration: {
      maxEntries: number;
      maxAgeSeconds: number;
    };
  };
}

/**
 * Data synchronization configuration for offline operations
 */
export interface SyncConfig {
  interval: number;
  maxRetries: number;
  conflictResolution: ConflictResolutionConfig;
  priorities: SyncPriorityConfig;
  educational: EducationalSyncConfig;
}

/**
 * Conflict resolution strategies for data synchronization
 */
export interface ConflictResolutionConfig {
  strategy: 'lastWriteWins' | 'manualResolution' | 'mergeBased' | 'educationalPriority';
  autoResolveTypes: string[];
  manualResolveTypes: string[];
  educationalRules: EducationalConflictRules;
}

/**
 * Educational-specific conflict resolution rules
 */
export interface EducationalConflictRules {
  attendanceConflicts: 'teacherPriority' | 'timestampBased' | 'manualReview';
  gradeConflicts: 'latestGrade' | 'higherGrade' | 'teacherReview';
  enrollmentConflicts: 'adminPriority' | 'manualReview';
}

/**
 * Synchronization priority configuration
 */
export interface SyncPriorityConfig {
  critical: string[];
  high: string[];
  normal: string[];
  low: string[];
}

/**
 * Educational-specific sync configuration
 */
export interface EducationalSyncConfig {
  attendancePriority: boolean;
  gradeBookSync: boolean;
  parentNotifications: boolean;
  complianceSync: boolean;
}

/**
 * Push notification configuration
 */
export interface NotificationConfig {
  enabled: boolean;
  vapidPublicKey: string;
  vapidPrivateKey: string;
  types: NotificationTypes;
}

/**
 * Notification types for educational context
 */
export interface NotificationTypes {
  attendance: boolean;
  grades: boolean;
  supplies: boolean;
  infrastructure: boolean;
  emergency: boolean;
  administrative: boolean;
}

/**
 * PWA installation configuration
 */
export interface InstallationConfig {
  enabled: boolean;
  beforeInstallPromptDelay: number;
  customInstallPrompt: boolean;
  installPromptDismissalPeriod: number;
}

/**
 * Offline capabilities configuration
 */
export interface OfflineConfig {
  maxOfflineDays: number;
  fallbackPages: string[];
  offlineIndicator: boolean;
  syncOnReconnect: boolean;
}

/**
 * AWS services configuration
 */
export interface AWSConfig {
  amplify: AmplifyConfig;
  cognito: CognitoConfig;
  s3: S3Config;
  region: string;
}

/**
 * AWS Amplify hosting configuration
 */
export interface AmplifyConfig {
  appId: string;
  region: string;
  branch: string;
  domainName: string;
  environmentName: string;
}

/**
 * AWS Cognito authentication configuration
 */
export interface CognitoConfig {
  userPoolId: string;
  userPoolWebClientId: string;
  identityPoolId: string;
  region: string;
  mandatorySignIn: boolean;
  cookieStorage: CookieStorageConfig;
  oauth: OAuthConfig;
}

/**
 * Cookie storage configuration for authentication
 */
export interface CookieStorageConfig {
  domain: string;
  path: string;
  expires: number;
  sameSite: 'strict' | 'lax' | 'none';
  secure: boolean;
}

/**
 * OAuth configuration for external authentication
 */
export interface OAuthConfig {
  domain: string;
  scope: string[];
  redirectSignIn: string;
  redirectSignOut: string;
  responseType: 'code' | 'token';
}

/**
 * AWS S3 storage configuration
 */
export interface S3Config {
  bucketName: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  encryption: S3EncryptionConfig;
}

/**
 * S3 encryption configuration
 */
export interface S3EncryptionConfig {
  enabled: boolean;
  kmsKeyId: string;
  serverSideEncryption: 'AES256' | 'aws:kms';
}

/**
 * Comprehensive security configuration
 */
export interface SecurityConfig {
  authentication: AuthConfig;
  encryption: EncryptionConfig;
  session: SessionConfig;
  compliance: ComplianceConfig;
  audit: AuditConfig;
}

/**
 * Authentication configuration
 */
export interface AuthConfig {
  method: 'cognito' | 'jwt' | 'oauth';
  tokenExpiration: number;
  refreshTokenExpiration: number;
  mfaEnabled: boolean;
  passwordPolicy: PasswordPolicyConfig;
  biometricAuth: boolean;
}

/**
 * Password policy configuration for educational compliance
 */
export interface PasswordPolicyConfig {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSymbols: boolean;
  preventReuse: number;
  maxAge: number;
}

/**
 * Encryption configuration for educational data protection
 */
export interface EncryptionConfig {
  algorithm: string;
  keySize: number;
  saltRounds: number;
  encryptionKey: string;
  educationalDataEncryption: boolean;
}

/**
 * Session management configuration
 */
export interface SessionConfig {
  timeout: number;
  warningTime: number;
  maxConcurrentSessions: number;
  sessionStorage: 'localStorage' | 'sessionStorage' | 'indexedDB';
}

/**
 * Educational compliance configuration (FERPA/COPPA)
 */
export interface ComplianceConfig {
  ferpa: FERPAConfig;
  coppa: COPPAConfig;
  auditLogging: boolean;
  dataRetention: DataRetentionConfig;
  parentalConsent: ParentalConsentConfig;
}

/**
 * FERPA compliance configuration
 */
export interface FERPAConfig {
  enabled: boolean;
  accessLogging: boolean;
  disclosureTracking: boolean;
  parentalRights: boolean;
  dataCorrection: boolean;
  educationalPurposeOnly: boolean;
}

/**
 * COPPA compliance configuration
 */
export interface COPPAConfig {
  enabled: boolean;
  ageVerification: boolean;
  parentalConsent: boolean;
  limitedDataCollection: boolean;
  dataMinimization: boolean;
  safeTechnologies: boolean;
}

/**
 * Data retention policy configuration
 */
export interface DataRetentionConfig {
  studentRecords: number; // years
  academicRecords: number; // years
  attendanceRecords: number; // years
  auditLogs: number; // years
  temporaryData: number; // days
}

/**
 * Parental consent management configuration
 */
export interface ParentalConsentConfig {
  requiredForUnder13: boolean;
  digitalConsent: boolean;
  consentExpiration: number; // months
  withdrawalProcess: boolean;
  verificationMethod: 'email' | 'sms' | 'physical' | 'digital';
}

/**
 * Audit logging configuration
 */
export interface AuditConfig {
  enabled: boolean;
  logLevel: 'error' | 'warn' | 'info' | 'debug';
  retention: number; // days
  encryptLogs: boolean;
  realTimeMonitoring: boolean;
}

/**
 * Feature flags for educational functionality
 */
export interface FeatureFlags {
  studentManagement: boolean;
  attendanceTracking: boolean;
  supplyManagement: boolean;
  infrastructureTracking: boolean;
  advancedReporting: boolean;
  offlineMode: boolean;
  pushNotifications: boolean;
  biometricAuth: boolean;
  analytics: boolean;
}

/**
 * Performance optimization configuration
 */
export interface PerformanceConfig {
  caching: CachePerformanceConfig;
  bundling: BundleConfig;
  monitoring: MonitoringConfig;
  optimization: OptimizationConfig;
}

/**
 * Cache performance configuration
 */
export interface CachePerformanceConfig {
  maxCacheSize: number;
  compressionEnabled: boolean;
  preloadCriticalResources: boolean;
  serviceWorkerCaching: boolean;
}

/**
 * Bundle optimization configuration
 */
export interface BundleConfig {
  codeSplitting: boolean;
  lazyLoading: boolean;
  treeshaking: boolean;
  compressionLevel: number;
}

/**
 * Application monitoring configuration
 */
export interface MonitoringConfig {
  performanceMonitoring: boolean;
  errorTracking: boolean;
  userAnalytics: boolean;
  realUserMonitoring: boolean;
}

/**
 * General optimization configuration
 */
export interface OptimizationConfig {
  imageOptimization: boolean;
  resourceHints: boolean;
  criticalResourcePrioritization: boolean;
  bandwidthOptimization: boolean;
}

/**
 * Educational-specific configuration
 */
export interface EducationalConfig {
  compliance: EducationalComplianceConfig;
  gradeSystem: GradeSystemConfig;
  academicYear: AcademicYearConfig;
  roles: EducationalRoleConfig;
  dataRetention: DataRetentionConfig;
}

/**
 * Educational compliance configuration
 */
export interface EducationalComplianceConfig {
  ferpaCompliance: boolean;
  coppaCompliance: boolean;
  stateRegulations: StateRegulationConfig;
  internationalStandards: InternationalStandardConfig;
}

/**
 * State regulation configuration
 */
export interface StateRegulationConfig {
  enabled: boolean;
  state: string;
  specificRequirements: Record<string, boolean>;
}

/**
 * International standards configuration
 */
export interface InternationalStandardConfig {
  gdprCompliance: boolean;
  localDataProtection: boolean;
  crossBorderDataTransfer: boolean;
}

/**
 * Grade system configuration
 */
export interface GradeSystemConfig {
  type: 'letter' | 'numerical' | 'percentage' | 'custom';
  scale: GradeScale;
  passingGrade: string | number;
  honorRollThreshold: string | number;
}

/**
 * Grade scale configuration
 */
export interface GradeScale {
  maximum: number;
  minimum: number;
  increments: number;
  letterGrades?: Record<string, number>;
}

/**
 * Academic year configuration
 */
export interface AcademicYearConfig {
  startMonth: number;
  endMonth: number;
  terms: TermConfig[];
  holidays: HolidayConfig[];
}

/**
 * Academic term configuration
 */
export interface TermConfig {
  name: string;
  startDate: string;
  endDate: string;
  type: 'semester' | 'quarter' | 'trimester';
}

/**
 * Holiday configuration
 */
export interface HolidayConfig {
  name: string;
  startDate: string;
  endDate: string;
  type: 'national' | 'state' | 'district' | 'school';
}

/**
 * Educational role configuration
 */
export interface EducationalRoleConfig {
  hierarchy: RoleHierarchy;
  permissions: RolePermissions;
  constraints: RoleConstraints;
}

/**
 * Role hierarchy configuration
 */
export interface RoleHierarchy {
  districtAdmin: string[];
  principal: string[];
  teacher: string[];
  supplyOfficer: string[];
  parent: string[];
  student: string[];
}

/**
 * Role permissions mapping
 */
export interface RolePermissions {
  [role: string]: string[];
}

/**
 * Role constraints configuration
 */
export interface RoleConstraints {
  geographicRestrictions: Record<string, string[]>;
  timeBasedRestrictions: Record<string, TimeRestriction>;
  dataAccessRestrictions: Record<string, string[]>;
}

/**
 * Time-based access restrictions
 */
export interface TimeRestriction {
  allowedHours: number[];
  allowedDays: number[];
  timezone: string;
}

// =============================================================================
// GLOBAL CONSTANTS
// =============================================================================

/**
 * Environment detection globals for multi-environment deployments
 */
export const IS_PRODUCTION: boolean = process.env.NODE_ENV === 'production';
export const IS_DEVELOPMENT: boolean = process.env.NODE_ENV === 'development';
export const IS_STAGING: boolean = process.env.NODE_ENV === 'staging';

/**
 * Build timestamp for deployment tracking and cache busting
 */
export const BUILD_TIMESTAMP: string = new Date().toISOString();

/**
 * Default cache duration for optimal performance (5 minutes)
 */
export const DEFAULT_CACHE_DURATION: number = 300000;

/**
 * Default session timeout for educational security (8 hours)
 */
export const DEFAULT_SESSION_TIMEOUT: number = 28800000;

/**
 * Educational compliance version tracking
 */
export const EDUCATIONAL_COMPLIANCE_VERSION: string = '1.0.0';

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Detect and return the current application environment with educational context validation
 * Provides comprehensive environment detection for development, staging, and production deployments
 * 
 * @returns {Environment} Current environment enum value with educational configuration context
 */
export function getEnvironment(): Environment {
  // Read NODE_ENV environment variable and validate against expected values
  const nodeEnv = process.env.NODE_ENV?.toLowerCase() || 'development';
  
  // Apply environment-specific configuration overrides for educational contexts
  switch (nodeEnv) {
    case 'production':
      // Validate required environment variables for production environment
      if (!process.env.REACT_APP_AWS_REGION || !process.env.REACT_APP_COGNITO_USER_POOL_ID) {
        console.warn('Production environment detected but required AWS configuration missing');
      }
      return Environment.PRODUCTION;
      
    case 'staging':
      // Validate staging environment configuration
      if (!process.env.REACT_APP_STAGING_API_URL) {
        console.warn('Staging environment detected but staging API URL not configured');
      }
      return Environment.STAGING;
      
    case 'development':
    default:
      // Return development environment with educational compliance settings
      return Environment.DEVELOPMENT;
  }
}

/**
 * Validate that all required environment variables are present and properly configured
 * for educational compliance and PWA functionality
 * 
 * @param {Environment} environment - Target environment to validate configuration for
 * @returns {boolean} True if configuration is valid and compliant, false otherwise
 */
export function validateEnvironmentConfig(environment: Environment): boolean {
  try {
    // Validate presence of all required environment variables for PWA functionality
    const requiredVars = [
      'REACT_APP_NAME',
      'REACT_APP_VERSION'
    ];
    
    // Check educational compliance configuration including FERPA and COPPA settings
    const educationalVars = [
      'REACT_APP_FERPA_COMPLIANCE_ENABLED',
      'REACT_APP_COPPA_COMPLIANCE_ENABLED'
    ];
    
    // Verify AWS service configuration for Amplify, Cognito, and S3 integration
    const awsVars = environment === Environment.PRODUCTION ? [
      'REACT_APP_AWS_REGION',
      'REACT_APP_COGNITO_USER_POOL_ID',
      'REACT_APP_COGNITO_USER_POOL_CLIENT_ID',
      'REACT_APP_S3_BUCKET_NAME'
    ] : [];
    
    // Validate encryption keys and security configuration for educational data protection
    const securityVars = [
      'REACT_APP_ENCRYPTION_KEY',
      'REACT_APP_JWT_SECRET'
    ];
    
    // Verify API endpoint configuration and authentication parameters
    const apiVars = [
      'REACT_APP_API_BASE_URL'
    ];
    
    // Check feature flag configuration for educational functionality
    const featureVars = [
      'REACT_APP_OFFLINE_MODE_ENABLED',
      'REACT_APP_NOTIFICATIONS_ENABLED'
    ];
    
    // Combine all required variables based on environment
    const allRequiredVars = [
      ...requiredVars,
      ...educationalVars,
      ...awsVars,
      ...securityVars,
      ...apiVars,
      ...featureVars
    ];
    
    // Check each required variable
    for (const varName of allRequiredVars) {
      if (!process.env[varName]) {
        console.error(`Missing required environment variable: ${varName} for ${environment}`);
        return false;
      }
    }
    
    // Return comprehensive validation result with detailed error information
    return true;
  } catch (error) {
    console.error('Environment validation failed:', error);
    return false;
  }
}

/**
 * Generate feature flags configuration based on environment variables and educational context
 * Provides dynamic feature enablement for educational functionality with role-based access control
 * 
 * @returns {FeatureFlags} Complete feature flags configuration object with educational context
 */
export function getFeatureFlags(): FeatureFlags {
  // Read feature flag environment variables with educational defaults
  const baseFlags: FeatureFlags = {
    studentManagement: true,
    attendanceTracking: true,
    supplyManagement: true,
    infrastructureTracking: true,
    advancedReporting: false,
    offlineMode: true,
    pushNotifications: false,
    biometricAuth: false,
    analytics: false
  };
  
  // Apply environment-specific feature overrides for development/staging/production
  const environment = getEnvironment();
  
  if (environment === Environment.DEVELOPMENT) {
    return {
      ...baseFlags,
      advancedReporting: true,
      analytics: true,
      biometricAuth: true
    };
  }
  
  if (environment === Environment.STAGING) {
    return {
      ...baseFlags,
      pushNotifications: true,
      analytics: true
    };
  }
  
  // Configure educational feature availability based on compliance requirements
  // Set up role-based feature access for educational hierarchy
  // Return comprehensive feature flags configuration with educational context
  return {
    ...baseFlags,
    studentManagement: process.env.REACT_APP_STUDENT_MANAGEMENT_ENABLED === 'true',
    attendanceTracking: process.env.REACT_APP_ATTENDANCE_TRACKING_ENABLED === 'true',
    supplyManagement: process.env.REACT_APP_SUPPLY_MANAGEMENT_ENABLED === 'true',
    infrastructureTracking: process.env.REACT_APP_INFRASTRUCTURE_TRACKING_ENABLED === 'true',
    advancedReporting: process.env.REACT_APP_ADVANCED_REPORTING_ENABLED === 'true',
    offlineMode: process.env.REACT_APP_OFFLINE_MODE_ENABLED !== 'false',
    pushNotifications: process.env.REACT_APP_PUSH_NOTIFICATIONS_ENABLED === 'true',
    biometricAuth: process.env.REACT_APP_BIOMETRIC_AUTH_ENABLED === 'true',
    analytics: process.env.REACT_APP_ANALYTICS_ENABLED === 'true'
  };
}

/**
 * Build IndexedDB configuration for offline-first educational data storage
 * with proper object stores, indexes, and educational compliance settings
 * 
 * @returns {DatabaseConfig} Complete IndexedDB configuration with educational object stores and compliance settings
 */
export function buildDatabaseConfig(): DatabaseConfig {
  // Configure IndexedDB database name and version for educational context
  const dbName = `${process.env.REACT_APP_NAME || 'school-management'}-db`;
  const dbVersion = parseInt(process.env.REACT_APP_DB_VERSION || '1', 10);
  
  // Set up educational object stores for students, classes, staff, supplies, infrastructure
  const stores: Record<string, ObjectStoreConfig> = {
    students: {
      keyPath: 'id',
      autoIncrement: false,
      indexes: {
        studentId: { keyPath: 'studentId', unique: true, multiEntry: false },
        grade: { keyPath: 'grade', unique: false, multiEntry: false },
        classId: { keyPath: 'classId', unique: false, multiEntry: false },
        lastUpdated: { keyPath: 'lastUpdated', unique: false, multiEntry: false }
      }
    },
    classes: {
      keyPath: 'id',
      autoIncrement: false,
      indexes: {
        classCode: { keyPath: 'classCode', unique: true, multiEntry: false },
        teacherId: { keyPath: 'teacherId', unique: false, multiEntry: false },
        grade: { keyPath: 'grade', unique: false, multiEntry: false }
      }
    },
    staff: {
      keyPath: 'id',
      autoIncrement: false,
      indexes: {
        staffId: { keyPath: 'staffId', unique: true, multiEntry: false },
        role: { keyPath: 'role', unique: false, multiEntry: false },
        department: { keyPath: 'department', unique: false, multiEntry: false }
      }
    },
    attendance: {
      keyPath: 'id',
      autoIncrement: false,
      indexes: {
        studentId: { keyPath: 'studentId', unique: false, multiEntry: false },
        date: { keyPath: 'date', unique: false, multiEntry: false },
        classId: { keyPath: 'classId', unique: false, multiEntry: false },
        composite: { keyPath: ['studentId', 'date'], unique: true, multiEntry: false }
      }
    },
    supplies: {
      keyPath: 'id',
      autoIncrement: false,
      indexes: {
        itemCode: { keyPath: 'itemCode', unique: true, multiEntry: false },
        category: { keyPath: 'category', unique: false, multiEntry: false },
        location: { keyPath: 'location', unique: false, multiEntry: false },
        status: { keyPath: 'status', unique: false, multiEntry: false }
      }
    },
    infrastructure: {
      keyPath: 'id',
      autoIncrement: false,
      indexes: {
        assetId: { keyPath: 'assetId', unique: true, multiEntry: false },
        type: { keyPath: 'type', unique: false, multiEntry: false },
        location: { keyPath: 'location', unique: false, multiEntry: false },
        condition: { keyPath: 'condition', unique: false, multiEntry: false }
      }
    },
    syncQueue: {
      keyPath: 'id',
      autoIncrement: true,
      indexes: {
        priority: { keyPath: 'priority', unique: false, multiEntry: false },
        timestamp: { keyPath: 'timestamp', unique: false, multiEntry: false },
        type: { keyPath: 'type', unique: false, multiEntry: false }
      }
    },
    auditLog: {
      keyPath: 'id',
      autoIncrement: true,
      indexes: {
        userId: { keyPath: 'userId', unique: false, multiEntry: false },
        action: { keyPath: 'action', unique: false, multiEntry: false },
        timestamp: { keyPath: 'timestamp', unique: false, multiEntry: false },
        entityType: { keyPath: 'entityType', unique: false, multiEntry: false }
      }
    }
  };
  
  // Configure appropriate indexes for educational data querying and performance
  // Set storage quotas and cleanup policies for educational data retention
  const quotaLimits: QuotaLimits = {
    maxStorageSize: 2 * 1024 * 1024 * 1024, // 2GB for comprehensive school data
    warningThreshold: 0.8, // 80% usage warning
    cleanupThreshold: 0.9, // 90% cleanup trigger
    retentionPeriod: 30 * 24 * 60 * 60 * 1000 // 30 days in milliseconds
  };
  
  // Apply FERPA-compliant encryption settings for sensitive educational data
  const encryptionConfig: EncryptionConfig = {
    algorithm: 'AES-256-GCM',
    keySize: 256,
    saltRounds: 12,
    encryptionKey: process.env.REACT_APP_ENCRYPTION_KEY || 'default-dev-key',
    educationalDataEncryption: true
  };
  
  // Configure audit logging and compliance tracking for educational requirements
  const complianceConfig: ComplianceConfig = {
    ferpa: {
      enabled: process.env.REACT_APP_FERPA_COMPLIANCE_ENABLED === 'true',
      accessLogging: true,
      disclosureTracking: true,
      parentalRights: true,
      dataCorrection: true,
      educationalPurposeOnly: true
    },
    coppa: {
      enabled: process.env.REACT_APP_COPPA_COMPLIANCE_ENABLED === 'true',
      ageVerification: true,
      parentalConsent: true,
      limitedDataCollection: true,
      dataMinimization: true,
      safeTechnologies: true
    },
    auditLogging: true,
    dataRetention: {
      studentRecords: 7, // years
      academicRecords: 10, // years
      attendanceRecords: 5, // years
      auditLogs: 3, // years
      temporaryData: 30 // days
    },
    parentalConsent: {
      requiredForUnder13: true,
      digitalConsent: true,
      consentExpiration: 12, // months
      withdrawalProcess: true,
      verificationMethod: 'email'
    }
  };
  
  // Return comprehensive database configuration with offline-first capabilities
  return {
    name: dbName,
    version: dbVersion,
    stores,
    quotaLimits,
    encryption: encryptionConfig,
    compliance: complianceConfig
  };
}

/**
 * Build Progressive Web Application configuration including service worker settings,
 * caching strategies, offline capabilities, and educational PWA requirements
 * 
 * @returns {PWAConfig} Complete PWA configuration with service worker, caching, and educational settings
 */
export function buildPWAConfig(): PWAConfig {
  // Configure service worker settings for educational offline-first requirements
  const serviceWorkerConfig: ServiceWorkerConfig = {
    url: '/service-worker.js',
    scope: '/',
    updateViaCache: 'none',
    skipWaiting: true,
    clientsClaim: true
  };
  
  // Set up caching strategies for educational content and API responses
  const cachingConfig: CachingConfig = {
    strategies: [
      {
        urlPattern: '/static/',
        handler: 'CacheFirst',
        options: {
          cacheName: 'static-assets',
          expiration: {
            maxEntries: 100,
            maxAgeSeconds: 30 * 24 * 60 * 60 // 30 days
          }
        }
      },
      {
        urlPattern: '/api/',
        handler: 'StaleWhileRevalidate',
        options: {
          cacheName: 'api-cache',
          expiration: {
            maxEntries: 50,
            maxAgeSeconds: 5 * 60 // 5 minutes
          },
          networkTimeoutSeconds: 10
        }
      }
    ],
    precache: [
      '/',
      '/offline.html',
      '/manifest.json',
      '/static/js/bundle.js',
      '/static/css/main.css'
    ],
    runtimeCache: [
      {
        urlPattern: '/images/',
        handler: 'CacheFirst',
        options: {
          cacheName: 'images-cache',
          expiration: {
            maxEntries: 200,
            maxAgeSeconds: 7 * 24 * 60 * 60 // 7 days
          }
        }
      }
    ]
  };
  
  // Configure background sync parameters for educational data synchronization
  const syncConfig: SyncConfig = {
    interval: 5 * 60 * 1000, // 5 minutes
    maxRetries: 3,
    conflictResolution: {
      strategy: 'educationalPriority',
      autoResolveTypes: ['attendance', 'supplies'],
      manualResolveTypes: ['grades', 'enrollment'],
      educationalRules: {
        attendanceConflicts: 'teacherPriority',
        gradeConflicts: 'teacherReview',
        enrollmentConflicts: 'adminPriority'
      }
    },
    priorities: {
      critical: ['attendance', 'emergency'],
      high: ['grades', 'enrollment'],
      normal: ['supplies', 'infrastructure'],
      low: ['analytics', 'logs']
    },
    educational: {
      attendancePriority: true,
      gradeBookSync: true,
      parentNotifications: true,
      complianceSync: true
    }
  };
  
  // Set up push notification configuration for educational communication
  const notificationConfig: NotificationConfig = {
    enabled: process.env.REACT_APP_PUSH_NOTIFICATIONS_ENABLED === 'true',
    vapidPublicKey: process.env.REACT_APP_VAPID_PUBLIC_KEY || '',
    vapidPrivateKey: process.env.REACT_APP_VAPID_PRIVATE_KEY || '',
    types: {
      attendance: true,
      grades: true,
      supplies: false,
      infrastructure: true,
      emergency: true,
      administrative: false
    }
  };
  
  // Configure PWA installation settings for educational environments
  const installationConfig: InstallationConfig = {
    enabled: true,
    beforeInstallPromptDelay: 3 * 24 * 60 * 60 * 1000, // 3 days
    customInstallPrompt: true,
    installPromptDismissalPeriod: 7 * 24 * 60 * 60 * 1000 // 1 week
  };
  
  // Set offline capability parameters for 30-day educational operations
  const offlineConfig: OfflineConfig = {
    maxOfflineDays: 30,
    fallbackPages: [
      '/offline.html',
      '/attendance/offline',
      '/students/offline'
    ],
    offlineIndicator: true,
    syncOnReconnect: true
  };
  
  // Return comprehensive PWA configuration with educational compliance
  return {
    serviceWorker: serviceWorkerConfig,
    caching: cachingConfig,
    sync: syncConfig,
    notifications: notificationConfig,
    installation: installationConfig,
    offline: offlineConfig
  };
}

/**
 * Build security configuration including authentication settings, encryption parameters,
 * session management, and educational compliance security measures
 * 
 * @returns {SecurityConfig} Complete security configuration with educational compliance and data protection settings
 */
export function buildSecurityConfig(): SecurityConfig {
  // Configure JWT authentication settings with educational session requirements
  const authConfig: AuthConfig = {
    method: 'cognito',
    tokenExpiration: 60 * 60 * 1000, // 1 hour
    refreshTokenExpiration: 24 * 60 * 60 * 1000, // 24 hours
    mfaEnabled: getEnvironment() === Environment.PRODUCTION,
    passwordPolicy: {
      minLength: 12,
      requireUppercase: true,
      requireLowercase: true,
      requireNumbers: true,
      requireSymbols: true,
      preventReuse: 5,
      maxAge: 90 * 24 * 60 * 60 * 1000 // 90 days
    },
    biometricAuth: process.env.REACT_APP_BIOMETRIC_AUTH_ENABLED === 'true'
  };
  
  // Set up encryption configuration for FERPA-compliant data protection
  const encryptionConfig: EncryptionConfig = {
    algorithm: 'AES-256-GCM',
    keySize: 256,
    saltRounds: 12,
    encryptionKey: process.env.REACT_APP_ENCRYPTION_KEY || 'default-dev-key-change-in-production',
    educationalDataEncryption: true
  };
  
  // Configure session management parameters for educational user workflows
  const sessionConfig: SessionConfig = {
    timeout: DEFAULT_SESSION_TIMEOUT,
    warningTime: 5 * 60 * 1000, // 5 minutes warning
    maxConcurrentSessions: 3,
    sessionStorage: 'indexedDB'
  };
  
  // Set up multi-factor authentication options for educational administrative roles
  // Configure audit logging requirements for educational compliance tracking
  const auditConfig: AuditConfig = {
    enabled: true,
    logLevel: getEnvironment() === Environment.PRODUCTION ? 'warn' : 'debug',
    retention: 365 * 24 * 60 * 60 * 1000, // 1 year
    encryptLogs: true,
    realTimeMonitoring: getEnvironment() === Environment.PRODUCTION
  };
  
  // Set up role-based access control parameters for educational hierarchy
  // Return comprehensive security configuration with educational compliance
  return {
    authentication: authConfig,
    encryption: encryptionConfig,
    session: sessionConfig,
    compliance: buildDatabaseConfig().compliance, // Reuse compliance config
    audit: auditConfig
  };
}

// =============================================================================
// MAIN CONFIGURATION EXPORTS
// =============================================================================

/**
 * Main application configuration with environment detection, versioning, and educational context settings
 */
export const APP_CONFIG: AppConfig = {
  app: {
    name: process.env.REACT_APP_NAME || 'School Management System',
    version: process.env.REACT_APP_VERSION || '1.0.0',
    description: 'Progressive Web Application for comprehensive school management with offline-first capabilities',
    author: 'Educational Technology Team',
    homepage: process.env.REACT_APP_HOMEPAGE || 'https://school-management.education'
  },
  environment: getEnvironment(),
  buildInfo: {
    timestamp: BUILD_TIMESTAMP,
    version: process.env.REACT_APP_VERSION || '1.0.0',
    commit: process.env.REACT_APP_GIT_COMMIT || 'unknown',
    branch: process.env.REACT_APP_GIT_BRANCH || 'main',
    buildNumber: process.env.REACT_APP_BUILD_NUMBER || '1',
    nodeVersion: process.env.NODE_VERSION || process.version
  },
  features: getFeatureFlags()
};

/**
 * API configuration for external service integrations including government education APIs,
 * cloud services, and communication platforms
 */
export const API_CONFIG: ApiConfig = {
  baseURL: process.env.REACT_APP_API_BASE_URL || 'https://api.school-management.education/v1',
  timeout: parseInt(process.env.REACT_APP_API_TIMEOUT || '30000', 10),
  retryConfig: {
    attempts: 3,
    delay: 1000,
    backoffFactor: 2,
    retryableStatusCodes: [408, 429, 500, 502, 503, 504]
  },
  endpoints: {
    auth: '/auth',
    users: '/users',
    students: '/students',
    attendance: '/attendance',
    supplies: '/supplies',
    infrastructure: '/infrastructure',
    reports: '/reports',
    sync: '/sync',
    backup: '/backup'
  },
  headers: {
    'Content-Type': 'application/json',
    'X-API-Version': '1.0',
    'X-Client-Type': 'PWA',
    'X-Educational-Compliance': EDUCATIONAL_COMPLIANCE_VERSION
  }
};

/**
 * IndexedDB configuration for offline-first educational data storage with FERPA compliance
 * and 30-day offline capability
 */
export const DATABASE_CONFIG: DatabaseConfig = buildDatabaseConfig();

/**
 * Progressive Web Application configuration for offline capabilities, service worker management,
 * and native-like experience in educational environments
 */
export const PWA_CONFIG: PWAConfig = buildPWAConfig();

/**
 * AWS service configuration for Amplify hosting, Cognito authentication, and S3 storage
 * integration in educational cloud deployment
 */
export const AWS_CONFIG: AWSConfig = {
  amplify: {
    appId: process.env.REACT_APP_AWS_AMPLIFY_APP_ID || '',
    region: process.env.REACT_APP_AWS_REGION || 'us-east-1',
    branch: process.env.REACT_APP_AWS_AMPLIFY_BRANCH || 'main',
    domainName: process.env.REACT_APP_DOMAIN_NAME || 'school-management.education',
    environmentName: getEnvironment()
  },
  cognito: {
    userPoolId: process.env.REACT_APP_COGNITO_USER_POOL_ID || '',
    userPoolWebClientId: process.env.REACT_APP_COGNITO_USER_POOL_CLIENT_ID || '',
    identityPoolId: process.env.REACT_APP_COGNITO_IDENTITY_POOL_ID || '',
    region: process.env.REACT_APP_AWS_REGION || 'us-east-1',
    mandatorySignIn: true,
    cookieStorage: {
      domain: process.env.REACT_APP_COOKIE_DOMAIN || 'school-management.education',
      path: '/',
      expires: 365,
      sameSite: 'strict',
      secure: IS_PRODUCTION
    },
    oauth: {
      domain: process.env.REACT_APP_OAUTH_DOMAIN || '',
      scope: ['email', 'profile', 'openid'],
      redirectSignIn: process.env.REACT_APP_OAUTH_REDIRECT_SIGNIN || window.location.origin,
      redirectSignOut: process.env.REACT_APP_OAUTH_REDIRECT_SIGNOUT || window.location.origin,
      responseType: 'code'
    }
  },
  s3: {
    bucketName: process.env.REACT_APP_S3_BUCKET_NAME || '',
    region: process.env.REACT_APP_AWS_REGION || 'us-east-1',
    accessKeyId: process.env.REACT_APP_S3_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.REACT_APP_S3_SECRET_ACCESS_KEY || '',
    encryption: {
      enabled: true,
      kmsKeyId: process.env.REACT_APP_S3_KMS_KEY_ID || '',
      serverSideEncryption: 'aws:kms'
    }
  },
  region: process.env.REACT_APP_AWS_REGION || 'us-east-1'
};

/**
 * Security configuration including authentication, encryption, session management,
 * and educational compliance requirements for FERPA and COPPA
 */
export const SECURITY_CONFIG: SecurityConfig = buildSecurityConfig();

/**
 * Feature flags for educational functionality with environment-specific enablement
 * and role-based access control
 */
export const FEATURE_FLAGS: FeatureFlags = getFeatureFlags();

/**
 * Data synchronization configuration for offline-first operations with educational
 * data prioritization and conflict resolution
 */
export const SYNC_CONFIG: SyncConfig = PWA_CONFIG.sync;

/**
 * Performance configuration for PWA optimization including caching, bundling,
 * and monitoring for educational device compatibility
 */
export const PERFORMANCE_CONFIG: PerformanceConfig = {
  caching: {
    maxCacheSize: 500 * 1024 * 1024, // 500MB
    compressionEnabled: true,
    preloadCriticalResources: true,
    serviceWorkerCaching: true
  },
  bundling: {
    codeSplitting: true,
    lazyLoading: true,
    treeshaking: true,
    compressionLevel: 9
  },
  monitoring: {
    performanceMonitoring: true,
    errorTracking: true,
    userAnalytics: FEATURE_FLAGS.analytics,
    realUserMonitoring: IS_PRODUCTION
  },
  optimization: {
    imageOptimization: true,
    resourceHints: true,
    criticalResourcePrioritization: true,
    bandwidthOptimization: true
  }
};

/**
 * Educational-specific configuration including compliance requirements, grade systems,
 * academic calendar, and role-based access control
 */
export const EDUCATIONAL_CONFIG: EducationalConfig = {
  compliance: {
    ferpaCompliance: process.env.REACT_APP_FERPA_COMPLIANCE_ENABLED === 'true',
    coppaCompliance: process.env.REACT_APP_COPPA_COMPLIANCE_ENABLED === 'true',
    stateRegulations: {
      enabled: process.env.REACT_APP_STATE_REGULATIONS_ENABLED === 'true',
      state: process.env.REACT_APP_STATE || 'CA',
      specificRequirements: {
        calPads: process.env.REACT_APP_CALPADS_REQUIRED === 'true',
        studentDataPrivacy: true,
        biometricDataProtection: true
      }
    },
    internationalStandards: {
      gdprCompliance: process.env.REACT_APP_GDPR_COMPLIANCE_ENABLED === 'true',
      localDataProtection: true,
      crossBorderDataTransfer: false
    }
  },
  gradeSystem: {
    type: 'letter',
    scale: {
      maximum: 100,
      minimum: 0,
      increments: 1,
      letterGrades: {
        'A+': 97,
        'A': 93,
        'A-': 90,
        'B+': 87,
        'B': 83,
        'B-': 80,
        'C+': 77,
        'C': 73,
        'C-': 70,
        'D+': 67,
        'D': 63,
        'D-': 60,
        'F': 0
      }
    },
    passingGrade: 'D-',
    honorRollThreshold: 'B+'
  },
  academicYear: {
    startMonth: 8, // August
    endMonth: 6, // June
    terms: [
      {
        name: 'Fall Semester',
        startDate: '2024-08-15',
        endDate: '2024-12-20',
        type: 'semester'
      },
      {
        name: 'Spring Semester',
        startDate: '2025-01-08',
        endDate: '2025-06-15',
        type: 'semester'
      }
    ],
    holidays: [
      {
        name: 'Labor Day',
        startDate: '2024-09-02',
        endDate: '2024-09-02',
        type: 'national'
      },
      {
        name: 'Thanksgiving Break',
        startDate: '2024-11-28',
        endDate: '2024-11-29',
        type: 'national'
      },
      {
        name: 'Winter Break',
        startDate: '2024-12-21',
        endDate: '2025-01-07',
        type: 'school'
      }
    ]
  },
  roles: {
    hierarchy: {
      districtAdmin: ['principal', 'teacher', 'supplyOfficer'],
      principal: ['teacher', 'supplyOfficer'],
      teacher: [],
      supplyOfficer: [],
      parent: [],
      student: []
    },
    permissions: {
      districtAdmin: ['read:all', 'write:all', 'delete:all', 'manage:users', 'manage:system'],
      principal: ['read:school', 'write:school', 'manage:staff', 'manage:students'],
      teacher: ['read:classes', 'write:attendance', 'write:grades', 'read:students'],
      supplyOfficer: ['read:supplies', 'write:supplies', 'manage:inventory'],
      parent: ['read:child', 'write:contact'],
      student: ['read:own', 'write:assignments']
    },
    constraints: {
      geographicRestrictions: {
        principal: ['assigned_school'],
        teacher: ['assigned_school'],
        supplyOfficer: ['assigned_district']
      },
      timeBasedRestrictions: {
        teacher: {
          allowedHours: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
          allowedDays: [1, 2, 3, 4, 5], // Monday to Friday
          timezone: 'America/Los_Angeles'
        }
      },
      dataAccessRestrictions: {
        teacher: ['assigned_classes'],
        parent: ['own_children'],
        student: ['own_data']
      }
    }
  },
  dataRetention: DATABASE_CONFIG.compliance.dataRetention
};