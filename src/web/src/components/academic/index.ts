/**
 * Central Export Index for Academic Management Components
 * 
 * Comprehensive barrel export file for the School Management System PWA academic components.
 * Provides centralized access to class management, student roster, academic calendar, performance 
 * tracking, subject management, grade management, and curriculum tracking components with their 
 * associated types, interfaces, and hooks.
 * 
 * Implements offline-first architecture, role-based access control, FERPA/COPPA compliance, and 
 * full accessibility features for diverse educational environments. Optimized for educational 
 * workflows and supports 30-day offline operation with intelligent synchronization.
 * 
 * @fileoverview Academic Components Barrel Export Index
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 * @accessibility WCAG 2.1 AA compliant with screen reader support
 * @offline-first Supports 30-day offline operation with intelligent sync
 * @performance Optimized for low-end devices and limited bandwidth
 */

// =============================================================================
// ACADEMIC CALENDAR EXPORTS
// =============================================================================

// Main Academic Calendar component with comprehensive educational scheduling
export { 
  default as AcademicCalendar,
  AcademicCalendar as AcademicCalendarComponent 
} from './AcademicCalendar';

// Academic Calendar Types and Interfaces
export type {
  AcademicCalendarProps,
  AcademicCalendarViewType,
  AcademicEvent,
  AcademicEventFilter,
  AcademicCalendarGrid,
  CurriculumMilestone
} from './AcademicCalendar';

// Academic Calendar Enums and Constants
export {
  AcademicEventType,
  ACADEMIC_CALENDAR_VIEW_TYPES
} from './AcademicCalendar';

// Academic Calendar Utility Functions
export {
  generateAcademicCalendarGrid,
  getAcademicEventsForDate,
  handleAcademicCalendarNavigation
} from './AcademicCalendar';

// =============================================================================
// CLASS MANAGEMENT EXPORTS
// =============================================================================

// Main Class Management orchestration component
export { 
  default as ClassManagement,
  ClassManagement as ClassManagementComponent 
} from './ClassManagement';

// Class Management Types and Interfaces
export type {
  ClassManagementProps,
  TabPermissions,
  BulkOperationType,
  ClassManagementTab
} from './ClassManagement';

// =============================================================================
// CLASS DETAIL EXPORTS
// =============================================================================

// Class Detail component with roster management and performance metrics
export { 
  default as ClassDetail,
  ClassDetail as ClassDetailComponent 
} from './ClassDetail';

// Class Detail Types and Interfaces
export type {
  ClassDetailProps
} from './ClassDetail';

// =============================================================================
// CLASS FORM EXPORTS
// =============================================================================

// Class creation and editing form with validation
export { 
  default as ClassForm,
  ClassForm as ClassFormComponent 
} from './ClassForm';

// Class Form Types and Interfaces
export type {
  ClassFormProps,
  ClassFormMode,
  ClassFormData
} from './ClassForm';

// =============================================================================
// CLASS LIST EXPORTS
// =============================================================================

// Class listing component with filtering and pagination
export { 
  default as ClassList,
  ClassList as ClassListComponent 
} from './ClassList';

// Class List Types and Interfaces
export type {
  ClassListProps
} from './ClassList';

// =============================================================================
// CLASS ROSTER EXPORTS
// =============================================================================

// Class roster management component
export { 
  default as ClassRoster,
  ClassRoster as ClassRosterComponent 
} from './ClassRoster';

// Class Roster Types and Interfaces
export type {
  ClassRosterProps
} from './ClassRoster';

// =============================================================================
// CURRICULUM TRACKING EXPORTS
// =============================================================================

// Curriculum tracking and standards alignment component
export { 
  default as CurriculumTracking,
  CurriculumTracking as CurriculumTrackingComponent 
} from './CurriculumTracking';

// Curriculum Tracking Types and Interfaces
export type {
  CurriculumTrackingProps
} from './CurriculumTracking';

// =============================================================================
// GRADE MANAGEMENT EXPORTS
// =============================================================================

// Grade management component with offline-first architecture
export { 
  default as GradeManagement,
  GradeManagement as GradeManagementComponent 
} from './GradeManagement';

// Grade Management Types and Interfaces
export type {
  GradeManagementProps,
  ClassGradeData,
  StudentGradeRecord,
  GradeEntry
} from './GradeManagement';

// =============================================================================
// PERFORMANCE TRACKING EXPORTS
// =============================================================================

// Performance tracking component with analytics and visualization
export { 
  default as PerformanceTracking,
  PerformanceTracking as PerformanceTrackingComponent 
} from './PerformanceTracking';

// Performance Tracking Types and Interfaces
export type {
  PerformanceTrackingProps,
  PerformanceMetric,
  PerformanceDataResult,
  PerformanceMetricsSummary,
  PerformanceCategory,
  ExportFormat,
  AccessLevel,
  TrendDirection
} from './PerformanceTracking';

// Performance Tracking Custom Hooks
export {
  usePerformanceData
} from './PerformanceTracking';

// =============================================================================
// SUBJECT MANAGEMENT EXPORTS
// =============================================================================

// Subject management component for CRUD operations
export { 
  default as SubjectManagement,
  SubjectManagement as SubjectManagementComponent 
} from './SubjectManagement';

// Subject Management Types and Interfaces
export type {
  SubjectManagementProps
} from './SubjectManagement';

// =============================================================================
// ACADEMIC COMPONENT REGISTRY AND METADATA
// =============================================================================

/**
 * Registry of available academic components for dynamic loading and management
 */
export const ACADEMIC_COMPONENTS = {
  classManagement: 'ClassManagement',
  classRoster: 'ClassRoster',
  academicCalendar: 'AcademicCalendar',
  performanceTracking: 'PerformanceTracking',
  subjectManagement: 'SubjectManagement',
  gradeManagement: 'GradeManagement',
  curriculumTracking: 'CurriculumTracking'
} as const;

/**
 * Categorization of academic components by functional type for organizational structure
 */
export const ACADEMIC_COMPONENT_TYPES = {
  orchestration: ['ClassManagement'],
  forms: ['ClassForm'],
  lists: ['ClassList'],
  details: ['ClassDetail', 'ClassRoster'],
  analytics: ['PerformanceTracking'],
  management: ['SubjectManagement', 'GradeManagement'],
  calendar: ['AcademicCalendar'],
  curriculum: ['CurriculumTracking']
} as const;

/**
 * Registry of props interfaces for type safety and development tooling
 */
export const ACADEMIC_PROPS_INTERFACES = {
  ClassManagementProps: 'ClassManagementProps',
  ClassFormProps: 'ClassFormProps',
  ClassRosterProps: 'ClassRosterProps',
  PerformanceTrackingProps: 'PerformanceTrackingProps',
  GradeManagementProps: 'GradeManagementProps',
  SubjectManagementProps: 'SubjectManagementProps'
} as const;

// =============================================================================
// CONVENIENCE RE-EXPORTS FOR COMMON PATTERNS
// =============================================================================

/**
 * Commonly used academic components grouped for convenient importing
 */
export const AcademicManagementComponents = {
  ClassManagement,
  ClassForm,
  ClassList,
  ClassDetail,
  ClassRoster
} as const;

/**
 * Analytics and tracking components for performance monitoring
 */
export const AcademicAnalyticsComponents = {
  PerformanceTracking,
  AcademicCalendar
} as const;

/**
 * Administrative components for educational data management
 */
export const AcademicAdministrationComponents = {
  SubjectManagement,
  GradeManagement,
  CurriculumTracking
} as const;

// =============================================================================
// TYPE UTILITIES FOR ACADEMIC COMPONENTS
// =============================================================================

/**
 * Union type of all available academic component names
 */
export type AcademicComponentName = keyof typeof ACADEMIC_COMPONENTS;

/**
 * Union type of all academic component categories
 */
export type AcademicComponentCategory = keyof typeof ACADEMIC_COMPONENT_TYPES;

/**
 * Union type of all academic props interface names
 */
export type AcademicPropsInterface = keyof typeof ACADEMIC_PROPS_INTERFACES;

/**
 * Generic type for academic component props validation
 */
export type AcademicComponentProps<T extends AcademicComponentName> = 
  T extends 'classManagement' ? ClassManagementProps :
  T extends 'classRoster' ? ClassRosterProps :
  T extends 'academicCalendar' ? AcademicCalendarProps :
  T extends 'performanceTracking' ? PerformanceTrackingProps :
  T extends 'subjectManagement' ? SubjectManagementProps :
  T extends 'gradeManagement' ? GradeManagementProps :
  T extends 'curriculumTracking' ? CurriculumTrackingProps :
  never;

// =============================================================================
// EDUCATIONAL CONTEXT AND COMPLIANCE METADATA
// =============================================================================

/**
 * Educational compliance levels supported by academic components
 */
export const EDUCATIONAL_COMPLIANCE_LEVELS = {
  FERPA: 'FERPA',
  COPPA: 'COPPA',
  STANDARD: 'STANDARD'
} as const;

/**
 * Educational user roles for role-based access control
 */
export const EDUCATIONAL_USER_ROLES = {
  DISTRICT_ADMIN: 'district_admin',
  PRINCIPAL: 'principal',
  TEACHER: 'teacher',
  SUPPLY_OFFICER: 'supply_officer'
} as const;

/**
 * Offline operation capabilities of academic components
 */
export const OFFLINE_CAPABILITIES = {
  FULL_OFFLINE: 'full_offline',
  PARTIAL_OFFLINE: 'partial_offline',
  ONLINE_ONLY: 'online_only'
} as const;

/**
 * Academic workflow types for educational context
 */
export const ACADEMIC_WORKFLOW_TYPES = {
  CLASS_MANAGEMENT: 'class_management',
  STUDENT_TRACKING: 'student_tracking',
  PERFORMANCE_ANALYSIS: 'performance_analysis',
  CURRICULUM_PLANNING: 'curriculum_planning',
  ASSESSMENT_MANAGEMENT: 'assessment_management'
} as const;

// =============================================================================
// COMPONENT METADATA FOR DOCUMENTATION AND TOOLING
// =============================================================================

/**
 * Metadata for each academic component including capabilities and requirements
 */
export const ACADEMIC_COMPONENT_METADATA = {
  ClassManagement: {
    category: 'orchestration',
    offlineCapability: OFFLINE_CAPABILITIES.FULL_OFFLINE,
    complianceLevel: EDUCATIONAL_COMPLIANCE_LEVELS.FERPA,
    minUserRole: EDUCATIONAL_USER_ROLES.TEACHER,
    workflowType: ACADEMIC_WORKFLOW_TYPES.CLASS_MANAGEMENT,
    features: ['role-based-access', 'offline-first', 'accessibility', 'educational-compliance']
  },
  AcademicCalendar: {
    category: 'calendar',
    offlineCapability: OFFLINE_CAPABILITIES.FULL_OFFLINE,
    complianceLevel: EDUCATIONAL_COMPLIANCE_LEVELS.STANDARD,
    minUserRole: EDUCATIONAL_USER_ROLES.TEACHER,
    workflowType: ACADEMIC_WORKFLOW_TYPES.CURRICULUM_PLANNING,
    features: ['calendar-views', 'event-management', 'educational-context', 'mobile-responsive']
  },
  PerformanceTracking: {
    category: 'analytics',
    offlineCapability: OFFLINE_CAPABILITIES.PARTIAL_OFFLINE,
    complianceLevel: EDUCATIONAL_COMPLIANCE_LEVELS.FERPA,
    minUserRole: EDUCATIONAL_USER_ROLES.TEACHER,
    workflowType: ACADEMIC_WORKFLOW_TYPES.PERFORMANCE_ANALYSIS,
    features: ['data-visualization', 'privacy-protection', 'export-capabilities', 'trend-analysis']
  },
  GradeManagement: {
    category: 'management',
    offlineCapability: OFFLINE_CAPABILITIES.FULL_OFFLINE,
    complianceLevel: EDUCATIONAL_COMPLIANCE_LEVELS.FERPA,
    minUserRole: EDUCATIONAL_USER_ROLES.TEACHER,
    workflowType: ACADEMIC_WORKFLOW_TYPES.ASSESSMENT_MANAGEMENT,
    features: ['grade-calculations', 'bulk-operations', 'data-validation', 'parent-notifications']
  }
} as const;

// =============================================================================
// VERSION INFORMATION AND BUILD METADATA
// =============================================================================

/**
 * Version information for academic components package
 */
export const ACADEMIC_COMPONENTS_VERSION = '1.0.0';

/**
 * Build timestamp for cache invalidation and debugging
 */
export const ACADEMIC_COMPONENTS_BUILD_TIME = new Date().toISOString();

/**
 * Feature flags for gradual rollout and A/B testing
 */
export const ACADEMIC_FEATURE_FLAGS = {
  ENHANCED_ANALYTICS: true,
  PREDICTIVE_MODELING: false,
  ADVANCED_REPORTING: true,
  REAL_TIME_COLLABORATION: false
} as const;

// =============================================================================
// DEFAULT EXPORT FOR CONVENIENCE
// =============================================================================

/**
 * Default export containing all academic components for convenient access
 */
export default {
  // Components
  AcademicCalendar,
  ClassManagement,
  ClassDetail,
  ClassForm,
  ClassList,
  ClassRoster,
  CurriculumTracking,
  GradeManagement,
  PerformanceTracking,
  SubjectManagement,
  
  // Hooks
  usePerformanceData,
  
  // Constants and Metadata
  ACADEMIC_COMPONENTS,
  ACADEMIC_COMPONENT_TYPES,
  ACADEMIC_PROPS_INTERFACES,
  ACADEMIC_COMPONENT_METADATA,
  
  // Version Information
  version: ACADEMIC_COMPONENTS_VERSION,
  buildTime: ACADEMIC_COMPONENTS_BUILD_TIME,
  featureFlags: ACADEMIC_FEATURE_FLAGS
} as const;