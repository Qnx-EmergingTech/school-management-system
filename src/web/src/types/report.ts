// Comprehensive TypeScript type definitions for report generation, management, and distribution
// in the offline-first School Management System PWA with FERPA/COPPA compliance

import { Student, StudentStatus, GradeLevel } from './student';
import { AttendanceRecord, AttendanceReport, AttendanceStatus } from './attendance';
import { Staff, PerformanceEvaluation, StaffRole } from './staff';
import { SupplyRequest, InventorySummary, SupplyCategory } from './supply';
import { Infrastructure, MaintenanceRecord, ConditionRating } from './infrastructure';
import { Class, CurriculumUnit, ClassStatus } from './class';
import { Notification, NotificationTemplate, NotificationChannel } from './notification';
import { AuthUser, UserRole, Permission } from './auth';
import { SyncStatus } from './sync';

// Global constants for report management
export const REPORT_CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours cache duration for generated reports
export const MAX_REPORT_EXPORT_SIZE = 50 * 1024 * 1024; // 50MB maximum file size for report exports
export const AUTOMATED_REPORT_BATCH_SIZE = 1000; // Maximum records per automated report batch
export const REPORT_RETENTION_PERIOD = 365 * 24 * 60 * 60 * 1000; // 1 year retention for generated reports

/**
 * Enumeration of available report types covering all educational domains and administrative functions
 * Supports comprehensive school management reporting across multiple operational areas
 */
export enum ReportType {
  ENROLLMENT_SUMMARY = 'enrollment_summary',
  ATTENDANCE_REPORT = 'attendance_report', 
  ACADEMIC_PERFORMANCE = 'academic_performance',
  STAFF_PERFORMANCE = 'staff_performance',
  SUPPLY_INVENTORY = 'supply_inventory',
  INFRASTRUCTURE_STATUS = 'infrastructure_status',
  COMPLIANCE_AUDIT = 'compliance_audit',
  FINANCIAL_SUMMARY = 'financial_summary',
  CUSTOM_REPORT = 'custom_report'
}

/**
 * Supported export formats for report generation and distribution
 * Covers common educational reporting requirements and accessibility needs
 */
export enum ReportFormat {
  PDF = 'pdf',
  CSV = 'csv',
  EXCEL = 'excel',
  JSON = 'json',
  HTML = 'html'
}

/**
 * Report generation and lifecycle status enumeration for tracking and management
 * Enables comprehensive workflow management and user notification
 */
export enum ReportStatus {
  DRAFT = 'draft',
  GENERATING = 'generating',
  COMPLETED = 'completed',
  FAILED = 'failed',
  SCHEDULED = 'scheduled',
  EXPIRED = 'expired'
}

/**
 * Report generation frequency for automated scheduling and recurring reports
 * Supports flexible scheduling patterns for various educational reporting needs
 */
export enum ReportFrequency {
  ONE_TIME = 'one_time',
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  ANNUALLY = 'annually'
}

/**
 * Filter operator enumeration for flexible data filtering and query operations
 * Enables complex data analysis and targeted reporting capabilities
 */
export enum FilterOperator {
  EQUALS = 'equals',
  NOT_EQUALS = 'not_equals',
  GREATER_THAN = 'greater_than',
  LESS_THAN = 'less_than',
  CONTAINS = 'contains',
  IN = 'in',
  BETWEEN = 'between',
  IS_NULL = 'is_null'
}

/**
 * Filter data type enumeration for type-safe filtering operations
 * Ensures proper data handling across different educational data types
 */
export enum FilterDataType {
  STRING = 'string',
  NUMBER = 'number',
  DATE = 'date',
  BOOLEAN = 'boolean',
  ENUM = 'enum'
}

/**
 * Filter condition enumeration for combining multiple filter criteria
 * Enables complex query logic for comprehensive educational data analysis
 */
export enum FilterCondition {
  AND = 'and',
  OR = 'or'
}

/**
 * Sort direction enumeration for data ordering in educational reports
 */
export enum SortDirection {
  ASC = 'asc',
  DESC = 'desc'
}

/**
 * Page orientation enumeration for report layout configuration
 */
export enum PageOrientation {
  PORTRAIT = 'portrait',
  LANDSCAPE = 'landscape'
}

/**
 * Page size enumeration for report formatting and printing requirements
 */
export enum PageSize {
  A4 = 'a4',
  LETTER = 'letter',
  LEGAL = 'legal',
  TABLOID = 'tabloid'
}

/**
 * Report section type enumeration for modular report structure
 * Enables flexible report composition and educational content organization
 */
export enum SectionType {
  TITLE = 'title',
  SUMMARY = 'summary',
  TABLE = 'table',
  CHART = 'chart',
  TEXT = 'text',
  IMAGE = 'image',
  PAGE_BREAK = 'page_break'
}

/**
 * Report theme enumeration for visual styling and school branding consistency
 */
export enum ReportTheme {
  PROFESSIONAL = 'professional',
  EDUCATIONAL = 'educational',
  MODERN = 'modern',
  CLASSIC = 'classic',
  CUSTOM = 'custom'
}

/**
 * Aggregation function enumeration for statistical calculations
 * Supports comprehensive educational data analysis and KPI computation
 */
export enum AggregationFunction {
  COUNT = 'count',
  SUM = 'sum',
  AVERAGE = 'average',
  MIN = 'min',
  MAX = 'max',
  PERCENTAGE = 'percentage'
}

/**
 * Chart type enumeration for data visualization in educational reports
 */
export enum ChartType {
  BAR = 'bar',
  LINE = 'line',
  PIE = 'pie',
  DOUGHNUT = 'doughnut',
  AREA = 'area',
  SCATTER = 'scatter'
}

/**
 * Data classification enumeration for educational data protection and FERPA compliance
 */
export enum DataClassification {
  PUBLIC = 'public',
  INTERNAL = 'internal',
  CONFIDENTIAL = 'confidential',
  RESTRICTED = 'restricted'
}

/**
 * Restriction type enumeration for educational data privacy protection
 * Implements FERPA/COPPA compliance through data access controls
 */
export enum RestrictionType {
  HIDDEN = 'hidden',
  MASKED = 'masked',
  AGGREGATED_ONLY = 'aggregated_only',
  REDACTED = 'redacted'
}

/**
 * Content alignment enumeration for report layouts
 */
export enum Alignment {
  LEFT = 'left',
  CENTER = 'center',
  RIGHT = 'right'
}

/**
 * Trend direction enumeration for educational performance metrics
 */
export enum TrendDirection {
  UP = 'up',
  DOWN = 'down',
  STABLE = 'stable'
}

/**
 * Report conflict type enumeration for sync conflict categorization
 * Supports offline-first report management and synchronization
 */
export enum ReportConflictType {
  TEMPLATE_MODIFICATION = 'template_modification',
  PARAMETER_CHANGES = 'parameter_changes',
  PERMISSION_UPDATES = 'permission_updates',
  SCHEDULE_CONFLICTS = 'schedule_conflicts',
  DATA_INCONSISTENCY = 'data_inconsistency'
}

/**
 * Conflict resolution strategy enumeration for educational report synchronization
 */
export enum ConflictResolutionStrategy {
  LOCAL_WINS = 'local_wins',
  REMOTE_WINS = 'remote_wins',
  LAST_MODIFIED_WINS = 'last_modified_wins',
  MERGE_FIELDS = 'merge_fields',
  MANUAL_REVIEW = 'manual_review'
}

/**
 * Compliance status enumeration for educational data protection requirements
 */
export enum ComplianceStatus {
  COMPLIANT = 'compliant',
  NON_COMPLIANT = 'non_compliant',
  WARNING = 'warning',
  NOT_APPLICABLE = 'not_applicable'
}

/**
 * Date range interface for temporal filtering in educational reports
 */
export interface DateRange {
  startDate: Date;
  endDate: Date;
}

/**
 * Data restriction interface for FERPA compliance and educational data privacy
 */
export interface DataRestriction {
  field: string;
  restriction: RestrictionType;
  reason: string;
}

/**
 * Page margins interface for report layout configuration
 */
export interface PageMargins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * Report header and footer configuration interface
 * Supports educational report branding and information display
 */
export interface ReportHeaderFooter {
  content: string;
  includeDate: boolean;
  includePageNumber: boolean;
  includeLogo: boolean;
}

/**
 * Report logo interface for school branding and visual identity
 */
export interface ReportLogo {
  url: string;
  width: number;
  height: number;
  alignment: Alignment;
}

/**
 * Report image interface with accessibility support for educational reports
 */
export interface ReportImage {
  url: string;
  alt: string;
  width: number;
  height: number;
}

/**
 * Chart dataset interface for data series configuration in educational visualizations
 */
export interface ChartDataset {
  label: string;
  data: number[];
  backgroundColor: string;
  borderColor: string;
}

/**
 * Chart data interface for visualization data structure
 */
export interface ChartData {
  labels: string[];
  datasets: ChartDataset[];
}

/**
 * Chart legend configuration interface for report chart readability
 */
export interface ChartLegend {
  display: boolean;
  position: string;
}

/**
 * Chart title configuration interface for educational report charts
 */
export interface ChartTitle {
  display: boolean;
  text: string;
  fontSize: number;
}

/**
 * Chart configuration options interface for customizable data visualization
 */
export interface ChartOptions {
  responsive: boolean;
  legend: ChartLegend;
  title: ChartTitle;
  colors: string[];
}

/**
 * Chart position interface for precise chart placement in report layouts
 */
export interface ChartPosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Section content interface for flexible report content types
 * Supports various educational content including text, data, charts, and images
 */
export interface SectionContent {
  text?: string;
  data?: any[];
  chart?: ReportChart;
  image?: ReportImage;
}

/**
 * Key metric interface for educational performance indicators and dashboard metrics
 */
export interface KeyMetric {
  name: string;
  value: number;
  unit: string;
  trend: TrendDirection;
  target?: number;
}

/**
 * Delivery preferences interface for personalized report distribution
 */
export interface DeliveryPreferences {
  channels: NotificationChannel[];
  format: ReportFormat;
  frequency: ReportFrequency;
  encryptionRequired: boolean;
}

/**
 * Validation error interface for educational report validation
 */
export interface ValidationError {
  field: string;
  message: string;
  code: string;
  severity: string;
}

/**
 * Validation warning interface for educational report optimization
 */
export interface ValidationWarning {
  field: string;
  message: string;
  suggestion: string;
}

/**
 * Compliance check interface for FERPA/COPPA validation and requirements
 */
export interface ComplianceCheck {
  rule: string;
  status: ComplianceStatus;
  description: string;
  remediation?: string;
}

/**
 * Report filter interface for data filtering with flexible operators and conditions
 */
export interface ReportFilter {
  field: string;
  operator: FilterOperator;
  value: any;
  dataType: FilterDataType;
  condition?: FilterCondition;
}

/**
 * Report sorting configuration interface for data ordering
 */
export interface ReportSortOption {
  field: string;
  direction: SortDirection;
  priority: number;
}

/**
 * Report generation parameters interface for data filtering, grouping, and customization
 * Provides comprehensive control over report scope and presentation
 */
export interface ReportParameters {
  dateRange: DateRange;
  schoolIds?: string[];
  classIds?: string[];
  studentIds?: string[];
  staffIds?: string[];
  gradeLevels?: GradeLevel[];
  filters?: ReportFilter[];
  groupBy?: string[];
  sortBy?: ReportSortOption[];
  includeArchived?: boolean;
  customFields?: Record<string, any>;
}

/**
 * Report layout configuration interface for page setup and educational formatting
 */
export interface ReportLayout {
  orientation: PageOrientation;
  pageSize: PageSize;
  margins: PageMargins;
  header?: ReportHeaderFooter;
  footer?: ReportHeaderFooter;
  columnsPerPage?: number;
  includePageNumbers: boolean;
}

/**
 * Report styling interface for visual customization with school branding
 */
export interface ReportStyling {
  theme: ReportTheme;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  fontSize: number;
  logo?: ReportLogo;
  customCss?: string;
}

/**
 * Report section interface for modular report structure with role-based visibility
 */
export interface ReportSection {
  id: string;
  title: string;
  type: SectionType;
  order: number;
  content: SectionContent;
  isVisible: boolean;
  permissions?: UserRole[];
}

/**
 * Report template interface for reusable report layouts with access control
 * Enables standardized reporting across educational institutions
 */
export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  type: ReportType;
  layout: ReportLayout;
  sections: ReportSection[];
  styling: ReportStyling;
  isDefault: boolean;
  isCustomizable: boolean;
  accessLevel: UserRole[];
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

/**
 * Report aggregation interface for statistical calculations in educational data
 */
export interface ReportAggregation {
  field: string;
  function: AggregationFunction;
  value: number;
  label: string;
  groupBy?: string;
}

/**
 * Report chart interface for data visualization in educational reports
 */
export interface ReportChart {
  id: string;
  title: string;
  type: ChartType;
  data: ChartData;
  options: ChartOptions;
  position?: ChartPosition;
}

/**
 * Report summary interface with key educational metrics and insights
 * Provides executive-level overview for educational stakeholders
 */
export interface ReportSummary {
  totalStudents?: number;
  totalStaff?: number;
  totalClasses?: number;
  attendanceRate?: number;
  keyMetrics: KeyMetric[];
  highlights: string[];
  concerns: string[];
}

/**
 * Report data container with records, aggregations, visualizations, and metadata
 * Comprehensive data structure for educational reporting requirements
 */
export interface ReportData {
  records: Record<string, any>[];
  aggregations: ReportAggregation[];
  charts: ReportChart[];
  summary: ReportSummary;
  totalRecords: number;
  generatedAt: number;
  dataSource: string;
  lastUpdated: number;
}

/**
 * Report compliance interface for educational data protection requirements
 * Implements FERPA/COPPA compliance tracking and audit capabilities
 */
export interface ReportCompliance {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  dataClassification: DataClassification;
  accessRestrictions: string[];
  retentionPeriod: number;
  auditRequired: boolean;
}

/**
 * Report metadata interface with file information, expiration, and compliance tracking
 */
export interface ReportMetadata {
  version: string;
  fileSize?: number;
  fileName?: string;
  filePath?: string;
  generationTime: number;
  expiresAt?: number;
  tags: string[];
  schoolYear?: string;
  compliance: ReportCompliance;
}

/**
 * Report permissions interface for role-based access control with FERPA compliance
 * Implements granular permission system for educational data protection
 */
export interface ReportPermissions {
  canView: UserRole[];
  canEdit: UserRole[];
  canDelete: UserRole[];
  canShare: UserRole[];
  canExport: UserRole[];
  specificUsers?: string[];
  dataRestrictions: DataRestriction[];
  ferpaCompliant: boolean;
}

/**
 * Report scheduling interface for automated report generation
 * Supports flexible timing and recurrence options for educational reporting
 */
export interface ReportSchedule {
  frequency: ReportFrequency;
  startDate?: Date;
  endDate?: Date;
  time?: string;
  timezone?: string;
  daysOfWeek?: number[];
  monthlyDay?: number;
  isActive: boolean;
  lastRun?: Date;
  nextRun?: Date;
}

/**
 * Report recipient interface for targeted distribution with permissions
 */
export interface ReportRecipient {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  permissions: Permission[];
  deliveryPreferences: DeliveryPreferences;
}

/**
 * Report distribution interface for multi-channel delivery with encryption
 * Supports secure educational compliance requirements
 */
export interface ReportDistribution {
  channels: NotificationChannel[];
  recipients: ReportRecipient[];
  template?: NotificationTemplate;
  autoDistribute: boolean;
  requireConfirmation: boolean;
  encryptionRequired: boolean;
  accessExpiration?: number;
}

/**
 * Report conflict resolution interface for handling sync conflicts
 * Supports offline-first educational reporting with comprehensive conflict management
 */
export interface ReportConflictData {
  conflictId: string;
  localReport: Report;
  remoteReport: Report;
  conflictType: ReportConflictType;
  conflictingFields: string[];
  resolutionStrategy: ConflictResolutionStrategy;
  detectedAt: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
}

/**
 * Report validation interface for educational compliance checking
 */
export interface ReportValidation {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  complianceChecks: ComplianceCheck[];
  validationTimestamp: Date;
}

/**
 * Main report entity interface with comprehensive configuration, data, scheduling, and distribution
 * Central interface for educational reporting system with offline-first capabilities
 */
export interface Report {
  id: string;
  title: string;
  description: string;
  type: ReportType;
  format: ReportFormat;
  status: ReportStatus;
  parameters: ReportParameters;
  template: ReportTemplate;
  data?: ReportData;
  metadata: ReportMetadata;
  permissions: ReportPermissions;
  schedule?: ReportSchedule;
  distribution?: ReportDistribution;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
  syncStatus: SyncStatus;
}

// Type guards for runtime type checking and validation
export function isReportType(value: string): value is ReportType {
  return Object.values(ReportType).includes(value as ReportType);
}

export function isReportFormat(value: string): value is ReportFormat {
  return Object.values(ReportFormat).includes(value as ReportFormat);
}

export function isReportStatus(value: string): value is ReportStatus {
  return Object.values(ReportStatus).includes(value as ReportStatus);
}

export function isValidDateRange(dateRange: DateRange): boolean {
  return dateRange.startDate <= dateRange.endDate;
}

export function isFerpaCompliant(permissions: ReportPermissions): boolean {
  return permissions.ferpaCompliant && permissions.dataRestrictions.length >= 0;
}

// Utility types for educational reporting context
export type ReportFieldName = keyof Student | keyof Staff | keyof Class | keyof AttendanceRecord;
export type EducationalEntity = Student | Staff | Class | AttendanceRecord | SupplyRequest | Infrastructure;
export type ReportableData = EducationalEntity[];
export type ReportExportData = Record<string, any>[];

// Advanced type unions for comprehensive educational reporting
export type ReportContent = ReportData | ReportTemplate | ReportParameters;
export type ReportConfiguration = ReportLayout | ReportStyling | ReportPermissions;
export type ReportDelivery = ReportDistribution | ReportSchedule | NotificationChannel[];
export type ComplianceRequirement = ReportCompliance | DataRestriction[] | Permission[];

// Default configurations for educational reporting
export const DEFAULT_REPORT_PERMISSIONS: ReportPermissions = {
  canView: [UserRole.PRINCIPAL, UserRole.TEACHER],
  canEdit: [UserRole.PRINCIPAL],
  canDelete: [UserRole.PRINCIPAL],
  canShare: [UserRole.PRINCIPAL],
  canExport: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN],
  specificUsers: [],
  dataRestrictions: [],
  ferpaCompliant: true
};

export const DEFAULT_REPORT_COMPLIANCE: ReportCompliance = {
  ferpaCompliant: true,
  coppaCompliant: true,
  dataClassification: DataClassification.INTERNAL,
  accessRestrictions: [],
  retentionPeriod: REPORT_RETENTION_PERIOD,
  auditRequired: true
};

export const DEFAULT_REPORT_LAYOUT: ReportLayout = {
  orientation: PageOrientation.PORTRAIT,
  pageSize: PageSize.A4,
  margins: { top: 72, right: 72, bottom: 72, left: 72 },
  includePageNumbers: true
};

// Educational reporting utility functions
export function createReportId(): string {
  return `RPT_${Date.now()}_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
}

export function calculateReportExpiration(retentionPeriod: number): number {
  return Date.now() + retentionPeriod;
}

export function validateEducationalCompliance(report: Report): ComplianceCheck[] {
  const checks: ComplianceCheck[] = [];
  
  // FERPA compliance check
  if (!report.permissions.ferpaCompliant) {
    checks.push({
      rule: 'FERPA_COMPLIANCE',
      status: ComplianceStatus.NON_COMPLIANT,
      description: 'Report does not meet FERPA compliance requirements',
      remediation: 'Enable FERPA compliance and add appropriate data restrictions'
    });
  }
  
  // Data classification check
  if (report.metadata.compliance.dataClassification === DataClassification.RESTRICTED && 
      !report.distribution?.encryptionRequired) {
    checks.push({
      rule: 'ENCRYPTION_REQUIRED',
      status: ComplianceStatus.WARNING,
      description: 'Restricted data should require encryption for distribution',
      remediation: 'Enable encryption requirement for distribution'
    });
  }
  
  return checks;
}

// Educational context type definitions for specialized reporting
export interface EducationalReportContext {
  schoolId: string;
  academicYear: string;
  reportingPeriod: string;
  gradeLevels: GradeLevel[];
  departments: string[];
  complianceLevel: DataClassification;
  auditTrailRequired: boolean;
}

export interface StudentProgressReport extends Report {
  studentId: string;
  academicPeriod: string;
  gradeLevel: GradeLevel;
  subjects: string[];
  attendanceRate: number;
  academicStanding: string;
  parentNotificationRequired: boolean;
}

export interface StaffPerformanceReport extends Report {
  staffId: string;
  evaluationPeriod: string;
  department: string;
  performanceMetrics: KeyMetric[];
  professionalDevelopment: string[];
  recommendationsRequired: boolean;
}

export interface ComplianceAuditReport extends Report {
  auditType: string;
  complianceFramework: string[];
  auditFindings: ComplianceCheck[];
  remediationPlan: string[];
  followUpRequired: boolean;
  regulatoryDeadline?: Date;
}

// Export all types for comprehensive educational reporting system
export default {
  Report,
  ReportType,
  ReportFormat,
  ReportStatus,
  ReportFrequency,
  ReportParameters,
  ReportTemplate,
  ReportData,
  ReportMetadata,
  ReportPermissions,
  ReportSchedule,
  ReportDistribution,
  ReportCompliance,
  EducationalReportContext,
  StudentProgressReport,
  StaffPerformanceReport,
  ComplianceAuditReport
};