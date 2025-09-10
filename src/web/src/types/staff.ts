/**
 * Comprehensive TypeScript type definitions for staff and human resources management in the offline-first School Management System PWA.
 * Defines staff profiles, role assignments, professional development tracking, subject assignments, performance evaluations, and educational
 * workforce management with FERPA compliance, role-based access control, and offline synchronization support. Implements sophisticated
 * HR management types supporting educational hierarchies, professional development workflows, and comprehensive staff lifecycle management
 * from recruitment through retirement with audit trails and compliance tracking.
 *
 * @fileoverview Staff and HR management types for educational PWA system
 * @version 1.0.0
 * @author School Management System Team  
 * @since 2024
 */

// Import dependencies for role-based access control, synchronization, and validation
import { UserRole, Permission } from './auth';
import { SyncStatus } from './sync';
import { STAFF_VALIDATION } from '../constants/validation';

// Global constants for staff management system constraints and business rules
export const MAX_SUBJECT_ASSIGNMENTS = 10; // Maximum number of subjects a teacher can be assigned
export const MAX_CLASS_ASSIGNMENTS = 8; // Maximum number of classes a teacher can manage
export const STAFF_ID_PREFIX = "STF"; // Prefix for staff identification numbers
export const MIN_EMPLOYMENT_AGE = 18; // Minimum age for employment in educational institutions
export const RETIREMENT_AGE = 67; // Standard retirement age for educational staff

/**
 * Base entity interface for all staff-related entities providing common properties for offline-first
 * PWA operations including creation timestamps, update tracking, and synchronization status management.
 */
export interface BaseStaffEntity {
  createdAt: number; // Unix timestamp of entity creation
  updatedAt: number; // Unix timestamp of last modification for change tracking
  syncStatus: SyncStatus; // Current synchronization status for offline-first operations
}

/**
 * Main staff entity interface extending BaseStaffEntity for comprehensive staff management with offline support,
 * role assignments, and educational compliance. Integrates all aspects of staff lifecycle management including
 * personal information, employment details, role assignments, professional development, and performance tracking.
 */
export interface Staff extends BaseStaffEntity {
  staffId: string; // Unique staff identifier with STF prefix following educational standards
  personalInfo: StaffPersonalInfo; // Complete personal and demographic information
  employmentInfo: EmploymentInfo; // Employment contract, compensation, and organizational details
  contactInfo: StaffContactInfo; // Multiple contact methods and communication preferences
  roleAssignments: RoleAssignment[]; // Current and historical role assignments with RBAC integration
  subjectAssignments: SubjectAssignment[]; // Teaching subjects and qualifications tracking
  classAssignments: ClassAssignment[]; // Current class assignments and responsibilities
  qualifications: Qualification[]; // Educational degrees, certifications, and professional credentials
  professionalDevelopment: ProfessionalDevelopment[]; // Training history and continuing education
  performanceEvaluations: PerformanceEvaluation[]; // Performance reviews and goal tracking
  emergencyContacts: EmergencyContact[]; // Emergency contact information for crisis response
  documents: StaffDocument[]; // Digital document storage and management
  permissions: Permission[]; // Current effective permissions from role assignments
  status: StaffStatus; // Current employment and availability status
  isActive: boolean; // Quick status check for active employment
}

/**
 * Personal information interface for staff demographics, identity, and contact details with encrypted storage
 * for sensitive data and comprehensive demographic tracking for educational reporting and compliance requirements.
 */
export interface StaffPersonalInfo {
  firstName: string; // Legal first name following STAFF_VALIDATION.NAME constraints
  middleName: string | null; // Optional middle name or initial
  lastName: string; // Legal surname for official documentation
  preferredName: string | null; // Preferred name for daily use and communication
  title: string | null; // Professional title (Dr., Mr., Ms., etc.)
  dateOfBirth: Date; // Birth date for age verification and benefit eligibility
  gender: Gender; // Gender identity for demographic reporting and compliance
  nationality: string; // Citizenship for work authorization verification
  primaryLanguage: string; // Native language for communication preferences
  additionalLanguages: string[]; // Secondary languages for multilingual educational environments
  address: Address; // Primary residence address for official correspondence
  staffPhoto: StaffPhoto | null; // Professional photo for identification and yearbook
  ssn: string | null; // Social Security Number (encrypted) for payroll and benefits
  taxId: string | null; // Tax identification number for payroll processing
}

/**
 * Employment information including contract details, role assignments, compensation, and organizational hierarchy
 * for comprehensive HR management with support for various employment types and educational career progressions.
 */
export interface EmploymentInfo {
  employeeId: string; // Unique employee identifier following STAFF_VALIDATION.EMPLOYEE_ID format
  hireDate: Date; // Initial hire date for tenure and benefit calculations
  startDate: Date; // Current position start date for role-specific tracking
  endDate: Date | null; // Employment end date (null for active employees)
  employmentType: EmploymentType; // Full-time, part-time, substitute, contractor classification
  contractType: ContractType; // Permanent, fixed-term, probationary contract classification
  department: Department; // Educational department assignment for organizational structure
  primaryRole: UserRole; // Primary role for RBAC and permission assignment
  jobTitle: string; // Official job title for HR records and organizational charts
  workload: number; // Percentage of full-time equivalent (0.0-1.0) for scheduling
  salary: SalaryInfo; // Comprehensive compensation information with encryption
  benefits: BenefitsInfo; // Benefits package details and eligibility
  schedule: StaffSchedule; // Work schedule and time management information
  supervisor: string | null; // Supervisor staff ID for organizational hierarchy
  directReports: string[]; // Array of staff IDs reporting to this staff member
}

/**
 * Contact information for staff communication including multiple contact methods and availability preferences
 * for educational coordination, emergency response, and professional communication management.
 */
export interface StaffContactInfo {
  primaryPhone: string; // Primary phone number following STAFF_VALIDATION.PHONE format
  secondaryPhone: string | null; // Secondary phone number for additional contact options
  workPhone: string | null; // Work phone number with optional extension
  email: string; // Primary email address following STAFF_VALIDATION.EMAIL validation
  workEmail: string | null; // Official work email address for professional communication
  alternateEmail: string | null; // Alternative email for backup communication
  preferredContactMethod: ContactMethod; // Preferred method for routine communications
  availabilityHours: AvailabilityHours; // Available hours for contact and meetings
  communicationLanguage: string; // Preferred language for professional communication
}

/**
 * Role assignment tracking for staff with effective dates, permissions, and constraints for RBAC implementation
 * in educational environments with support for temporary assignments and role transitions.
 */
export interface RoleAssignment {
  assignmentId: string; // Unique identifier for this role assignment
  role: UserRole; // Assigned role from educational hierarchy (DISTRICT_ADMIN, PRINCIPAL, TEACHER, SUPPLY_OFFICER)
  effectiveDate: Date; // Date when role assignment becomes active
  expirationDate: Date | null; // Date when role assignment expires (null for permanent)
  isPrimary: boolean; // Whether this is the primary role for permission resolution
  assignedBy: string; // Staff ID of person who made the assignment
  scope: RoleScope; // Scope limitations for the role (specific schools, departments, classes)
  permissions: Permission[]; // Specific permissions granted through this role assignment
  constraints: RoleConstraint[]; // Additional constraints or limitations on the role
  isActive: boolean; // Whether the role assignment is currently active
}

/**
 * Subject assignment tracking for teachers including qualifications, workload, and certification requirements
 * for educational planning, compliance verification, and resource allocation management.
 */
export interface SubjectAssignment {
  assignmentId: string; // Unique identifier for this subject assignment
  subjectId: string; // Reference to subject entity in the educational system
  subjectName: string; // Human-readable subject name (Mathematics, English, Science)
  subjectCode: string; // Official subject code for transcripts and scheduling
  gradeLevel: string; // Grade level for this subject assignment (K, 1-12)
  academicYear: string; // Academic year for temporal assignment tracking
  semester: string | null; // Semester specification (Fall, Spring, Summer)
  qualificationLevel: QualificationLevel; // Required qualification level for this assignment
  certificationRequired: boolean; // Whether specific certification is required
  workload: number; // Percentage of total workload allocated to this subject
  isActive: boolean; // Whether the assignment is currently active
}

/**
 * Class assignment tracking for teachers and staff including role definition, location, and student count
 * for educational management, scheduling, and resource allocation planning.
 */
export interface ClassAssignment {
  assignmentId: string; // Unique identifier for this class assignment
  classId: string; // Reference to class entity in the educational system
  className: string; // Human-readable class name or identifier
  role: ClassRole; // Role in the class (PRIMARY_TEACHER, ASSISTANT_TEACHER, CO_TEACHER)
  academicYear: string; // Academic year for temporal tracking
  semester: string | null; // Semester specification for assignment period
  assignmentDate: Date; // Date when assignment was made
  endDate: Date | null; // Assignment end date (null for ongoing assignments)
  classroomLocation: string | null; // Physical classroom location identifier
  studentCount: number; // Current number of students in the class
  isActive: boolean; // Whether the assignment is currently active
}

/**
 * Educational qualifications and certifications tracking for staff including degrees, licenses, and professional
 * certifications with verification status, expiration tracking, and renewal management.
 */
export interface Qualification {
  qualificationId: string; // Unique identifier for this qualification record
  type: QualificationType; // Type of qualification (DEGREE, CERTIFICATION, LICENSE)
  title: string; // Official title of the qualification or certification
  institution: string; // Issuing institution or organization name
  fieldOfStudy: string; // Academic field or specialization area
  level: QualificationLevel; // Educational level (BACHELOR, MASTER, DOCTORAL, etc.)
  dateObtained: Date; // Date the qualification was obtained or awarded
  expirationDate: Date | null; // Expiration date for renewable certifications
  certificationNumber: string | null; // Official certification or license number
  issuingAuthority: string | null; // Authority that issued the qualification
  isVerified: boolean; // Whether the qualification has been verified
  verificationDate: Date | null; // Date of last verification check
  isActive: boolean; // Whether the qualification is currently valid
}

/**
 * Professional development tracking including training, workshops, conferences, and continuing education
 * for staff career progression and compliance with educational certification requirements.
 */
export interface ProfessionalDevelopment {
  developmentId: string; // Unique identifier for this development activity
  type: ProfessionalDevelopmentType; // Type of development (WORKSHOP, CONFERENCE, ONLINE_COURSE)
  title: string; // Title of the development activity or program
  description: string; // Detailed description of the development content
  provider: string; // Organization or institution providing the development
  startDate: Date; // Start date of the development activity
  endDate: Date | null; // End date of the activity (null for ongoing)
  duration: number; // Duration in hours for certification credit
  status: DevelopmentStatus; // Current status (PLANNED, IN_PROGRESS, COMPLETED)
  creditsEarned: number; // Professional development credits or hours earned
  certificateEarned: boolean; // Whether a certificate was earned upon completion
  cost: number; // Cost of the development activity for budget tracking
  fundingSource: string | null; // Source of funding (school, personal, grant)
  isRequired: boolean; // Whether this development is required for certification
}

/**
 * Performance evaluation tracking including ratings, goals, feedback, and development planning
 * for educational staff performance management and professional growth tracking.
 */
export interface PerformanceEvaluation {
  evaluationId: string; // Unique identifier for this evaluation cycle
  evaluationType: EvaluationType; // Type of evaluation (ANNUAL, PROBATIONARY, MID_YEAR)
  evaluationPeriod: EvaluationPeriod; // Time period covered by this evaluation
  evaluationDate: Date; // Date when the evaluation was conducted
  evaluatedBy: string; // Staff ID of the evaluator (supervisor or administrator)
  overallRating: PerformanceRating; // Overall performance rating for this evaluation
  criteria: EvaluationCriteria[]; // Detailed criteria and ratings for different areas
  goals: PerformanceGoal[]; // Performance goals set during this evaluation
  strengths: string[]; // Identified strengths and positive performance areas
  areasForImprovement: string[]; // Areas identified for improvement and growth
  developmentPlan: string | null; // Professional development plan and recommendations
  comments: string | null; // Evaluator comments and detailed feedback
  staffComments: string | null; // Staff member's response and self-assessment
  signedByEvaluator: boolean; // Whether evaluator has signed off on the evaluation
  signedByStaff: boolean; // Whether staff member has acknowledged the evaluation
  followUpRequired: boolean; // Whether follow-up evaluation is required
  followUpDate: Date | null; // Date scheduled for follow-up evaluation
}

/**
 * Emergency contact information for staff safety and crisis response with multiple contact methods
 * and relationship tracking for comprehensive emergency preparedness.
 */
export interface EmergencyContact {
  contactId: string; // Unique identifier for this emergency contact
  firstName: string; // Emergency contact's first name
  lastName: string; // Emergency contact's last name
  relationship: EmergencyContactRelationship; // Relationship to staff member
  isPrimary: boolean; // Whether this is the primary emergency contact
  phoneNumber: string; // Primary phone number for emergency contact
  alternatePhone: string | null; // Secondary phone number for backup contact
  email: string | null; // Email address for emergency communication
  address: Address | null; // Physical address of emergency contact
  notes: string | null; // Additional notes or special instructions
}

/**
 * Staff document management including employment documents, certifications, evaluations, and verification status
 * with access control, version tracking, and compliance documentation management.
 */
export interface StaffDocument {
  documentId: string; // Unique identifier for this document
  documentType: StaffDocumentType; // Type of document (RESUME, CONTRACT, CERTIFICATE)
  title: string; // Human-readable document title
  description: string | null; // Optional description of document contents
  fileName: string; // Original filename for user reference
  fileSize: number; // File size in bytes for storage management
  mimeType: string; // MIME type for proper file handling
  uploadDate: Date; // Date when document was uploaded to system
  uploadedBy: string; // Staff ID of person who uploaded the document
  isRequired: boolean; // Whether this document is required for employment
  isVerified: boolean; // Whether document has been verified by HR
  verificationDate: Date | null; // Date of document verification
  verifiedBy: string | null; // Staff ID of person who verified the document
  expirationDate: Date | null; // Expiration date for time-sensitive documents
  fileUrl: string | null; // URL or path to the document file
  accessLevel: DocumentAccessLevel; // Access control level for document security
}

/**
 * Staff employment status enumeration for lifecycle management and administrative tracking
 * in educational institutions with comprehensive status tracking.
 */
export enum StaffStatus {
  ACTIVE = 'ACTIVE', // Currently employed and working
  INACTIVE = 'INACTIVE', // Temporarily not working (unpaid leave)
  ON_LEAVE = 'ON_LEAVE', // Authorized leave of absence
  SUSPENDED = 'SUSPENDED', // Disciplinary suspension
  TERMINATED = 'TERMINATED', // Employment terminated
  RETIRED = 'RETIRED', // Retired from educational service
  RESIGNED = 'RESIGNED' // Voluntary resignation from position
}

/**
 * Employment type classification for different working arrangements in educational institutions
 * supporting various staffing models and contract arrangements.
 */
export enum EmploymentType {
  FULL_TIME = 'FULL_TIME', // Standard full-time employment
  PART_TIME = 'PART_TIME', // Part-time employment with reduced hours
  TEMPORARY = 'TEMPORARY', // Temporary employment for specific period
  SUBSTITUTE = 'SUBSTITUTE', // Substitute teacher or staff
  CONTRACTOR = 'CONTRACTOR', // Independent contractor services
  VOLUNTEER = 'VOLUNTEER' // Volunteer service position
}

/**
 * Contract type enumeration for different employment agreement structures in educational settings
 * providing flexibility for various institutional needs and employment arrangements.
 */
export enum ContractType {
  PERMANENT = 'PERMANENT', // Permanent employment contract
  FIXED_TERM = 'FIXED_TERM', // Fixed-term contract with specific end date
  PROBATIONARY = 'PROBATIONARY', // Probationary period contract
  RENEWABLE = 'RENEWABLE', // Contract subject to renewal
  SEASONAL = 'SEASONAL' // Seasonal employment contract
}

/**
 * Educational department classification for organizational structure and administrative management
 * supporting comprehensive school organizational hierarchies and reporting structures.
 */
export enum Department {
  ADMINISTRATION = 'ADMINISTRATION', // School administration and leadership
  ELEMENTARY = 'ELEMENTARY', // Elementary education department
  MIDDLE_SCHOOL = 'MIDDLE_SCHOOL', // Middle school education department
  HIGH_SCHOOL = 'HIGH_SCHOOL', // High school education department
  SPECIAL_EDUCATION = 'SPECIAL_EDUCATION', // Special education services
  SUPPORT_SERVICES = 'SUPPORT_SERVICES', // Student support services
  MAINTENANCE = 'MAINTENANCE', // Facilities maintenance department
  FOOD_SERVICES = 'FOOD_SERVICES', // Cafeteria and nutrition services
  TRANSPORTATION = 'TRANSPORTATION', // School transportation services
  HEALTH_SERVICES = 'HEALTH_SERVICES' // School nursing and health services
}

/**
 * Class assignment role enumeration for different teaching and support responsibilities
 * in educational settings with clear role definitions and responsibilities.
 */
export enum ClassRole {
  PRIMARY_TEACHER = 'PRIMARY_TEACHER', // Main teacher responsible for the class
  ASSISTANT_TEACHER = 'ASSISTANT_TEACHER', // Teaching assistant or aide
  CO_TEACHER = 'CO_TEACHER', // Co-teaching arrangement with shared responsibility
  SUBSTITUTE_TEACHER = 'SUBSTITUTE_TEACHER', // Temporary substitute teacher
  SUPPORT_STAFF = 'SUPPORT_STAFF', // Support staff assigned to class
  SPECIALIST = 'SPECIALIST' // Subject specialist or specialized instructor
}

/**
 * Qualification type classification for educational credentials and professional certifications
 * supporting comprehensive credential tracking and verification processes.
 */
export enum QualificationType {
  DEGREE = 'DEGREE', // Academic degree (Bachelor's, Master's, Doctoral)
  CERTIFICATION = 'CERTIFICATION', // Professional certification
  LICENSE = 'LICENSE', // Professional license (teaching, nursing)
  DIPLOMA = 'DIPLOMA', // Diploma or certificate program
  PROFESSIONAL_DEVELOPMENT = 'PROFESSIONAL_DEVELOPMENT', // Professional development certificate
  TRAINING_CERTIFICATE = 'TRAINING_CERTIFICATE' // Training completion certificate
}

/**
 * Educational qualification level enumeration for academic degree and certification classification
 * supporting proper credentialing and qualification verification processes.
 */
export enum QualificationLevel {
  HIGH_SCHOOL = 'HIGH_SCHOOL', // High school diploma or equivalent
  ASSOCIATE = 'ASSOCIATE', // Associate degree (2-year degree)
  BACHELOR = 'BACHELOR', // Bachelor's degree (4-year degree)
  MASTER = 'MASTER', // Master's degree (graduate degree)
  DOCTORAL = 'DOCTORAL', // Doctoral degree (PhD, Ed.D, etc.)
  SPECIALIST = 'SPECIALIST', // Specialist degree (Ed.S)
  PROFESSIONAL = 'PROFESSIONAL' // Professional degree (JD, MD, etc.)
}

/**
 * Professional development activity types for educational staff growth and compliance requirements
 * supporting comprehensive professional learning and certification maintenance.
 */
export enum ProfessionalDevelopmentType {
  WORKSHOP = 'WORKSHOP', // Professional development workshop
  CONFERENCE = 'CONFERENCE', // Educational conference or convention
  SEMINAR = 'SEMINAR', // Professional seminar or symposium
  ONLINE_COURSE = 'ONLINE_COURSE', // Online learning course or module
  CERTIFICATION_PROGRAM = 'CERTIFICATION_PROGRAM', // Certification program
  MENTORING = 'MENTORING', // Mentoring or coaching program
  PEER_OBSERVATION = 'PEER_OBSERVATION', // Peer observation and feedback
  GRADUATE_COURSE = 'GRADUATE_COURSE' // University graduate course for credit
}

/**
 * Professional development status tracking for completion monitoring and compliance reporting
 * ensuring proper tracking of continuing education requirements.
 */
export enum DevelopmentStatus {
  PLANNED = 'PLANNED', // Development activity planned but not started
  REGISTERED = 'REGISTERED', // Registered for the development activity
  IN_PROGRESS = 'IN_PROGRESS', // Currently participating in development
  COMPLETED = 'COMPLETED', // Successfully completed development activity
  CANCELLED = 'CANCELLED', // Development activity was cancelled
  DEFERRED = 'DEFERRED' // Development activity postponed to later date
}

/**
 * Performance evaluation type classification for different assessment purposes and schedules
 * supporting comprehensive performance management in educational environments.
 */
export enum EvaluationType {
  ANNUAL = 'ANNUAL', // Annual performance evaluation
  PROBATIONARY = 'PROBATIONARY', // Probationary period evaluation
  MID_YEAR = 'MID_YEAR', // Mid-year performance check
  FORMAL_OBSERVATION = 'FORMAL_OBSERVATION', // Formal classroom observation
  INFORMAL_OBSERVATION = 'INFORMAL_OBSERVATION', // Informal observation and feedback
  GOAL_SETTING = 'GOAL_SETTING', // Goal-setting conference
  IMPROVEMENT_PLAN = 'IMPROVEMENT_PLAN' // Performance improvement plan evaluation
}

/**
 * Evaluation period enumeration for scheduled performance assessment cycles
 * providing temporal context for performance evaluations and tracking.
 */
export enum EvaluationPeriod {
  FIRST_QUARTER = 'FIRST_QUARTER', // First quarter of academic year
  SECOND_QUARTER = 'SECOND_QUARTER', // Second quarter of academic year
  THIRD_QUARTER = 'THIRD_QUARTER', // Third quarter of academic year
  FOURTH_QUARTER = 'FOURTH_QUARTER', // Fourth quarter of academic year
  SEMESTER_1 = 'SEMESTER_1', // First semester evaluation
  SEMESTER_2 = 'SEMESTER_2', // Second semester evaluation
  ANNUAL = 'ANNUAL' // Full academic year evaluation
}

/**
 * Performance rating scale for staff evaluation and professional development planning
 * providing standardized assessment criteria across educational institutions.
 */
export enum PerformanceRating {
  OUTSTANDING = 'OUTSTANDING', // Exceeds expectations significantly
  EXCEEDS_EXPECTATIONS = 'EXCEEDS_EXPECTATIONS', // Performs above expected level
  MEETS_EXPECTATIONS = 'MEETS_EXPECTATIONS', // Performs at expected level
  BELOW_EXPECTATIONS = 'BELOW_EXPECTATIONS', // Performs below expected level
  UNSATISFACTORY = 'UNSATISFACTORY' // Fails to meet basic expectations
}

/**
 * Emergency contact relationship enumeration for crisis response and staff safety protocols
 * supporting comprehensive emergency preparedness and contact management.
 */
export enum EmergencyContactRelationship {
  SPOUSE = 'SPOUSE', // Married partner
  PARTNER = 'PARTNER', // Domestic partner or significant other
  PARENT = 'PARENT', // Parent or guardian
  SIBLING = 'SIBLING', // Brother or sister
  CHILD = 'CHILD', // Son or daughter
  FRIEND = 'FRIEND', // Close friend
  OTHER_RELATIVE = 'OTHER_RELATIVE', // Other family member
  OTHER = 'OTHER' // Other relationship not listed
}

/**
 * Staff document type classification for HR record management and compliance documentation
 * supporting comprehensive document organization and access control.
 */
export enum StaffDocumentType {
  RESUME = 'RESUME', // Resume or curriculum vitae
  EMPLOYMENT_CONTRACT = 'EMPLOYMENT_CONTRACT', // Employment contract and agreements
  TEACHING_CERTIFICATE = 'TEACHING_CERTIFICATE', // Teaching license or certificate
  DEGREE_TRANSCRIPT = 'DEGREE_TRANSCRIPT', // Academic transcripts and degrees
  BACKGROUND_CHECK = 'BACKGROUND_CHECK', // Background check and clearances
  PERFORMANCE_EVALUATION = 'PERFORMANCE_EVALUATION', // Performance evaluation documents
  PROFESSIONAL_DEVELOPMENT_CERTIFICATE = 'PROFESSIONAL_DEVELOPMENT_CERTIFICATE', // Training certificates
  IDENTIFICATION_DOCUMENT = 'IDENTIFICATION_DOCUMENT', // ID documents and verification
  EMERGENCY_CONTACT_FORM = 'EMERGENCY_CONTACT_FORM', // Emergency contact information
  OTHER = 'OTHER' // Other document types not specified
}

/**
 * Filter interface for staff search and querying with educational context and administrative requirements
 * providing comprehensive search and filtering capabilities for staff management.
 */
export interface StaffFilter {
  role?: UserRole[]; // Filter by staff roles (multiple selection supported)
  department?: Department[]; // Filter by department assignment
  status?: StaffStatus[]; // Filter by employment status
  employmentType?: EmploymentType[]; // Filter by employment type
  qualificationLevel?: QualificationLevel[]; // Filter by education level
  hireDate?: DateRange; // Filter by hire date range
  searchText?: string; // General text search across name and basic info
  hasSubjectAssignment?: string; // Filter by specific subject assignment
}

/**
 * Bulk operations interface for efficient batch processing of staff records with audit tracking
 * and validation supporting large-scale administrative operations.
 */
export interface StaffBulkOperation {
  operationType: StaffBulkOperationType; // Type of bulk operation to perform
  staffIds: string[]; // Array of staff IDs to include in operation
  data: Partial<Staff>; // Data to apply to selected staff (for updates)
  performedBy: string; // Staff ID of person performing the operation
  performedAt: Date; // Timestamp when operation was performed
  reason: string | null; // Reason or justification for the bulk operation
  validateFirst: boolean; // Whether to validate data before applying changes
}

/**
 * Validation result interface for staff data validation with educational qualification and certification
 * compliance checking providing comprehensive validation feedback and error reporting.
 */
export interface StaffValidation {
  isValid: boolean; // Overall validation status
  errors: StaffValidationError[]; // Array of validation errors found
  warnings: StaffValidationWarning[]; // Array of validation warnings
  qualificationCompliant: boolean; // Whether qualifications meet requirements
  certificationCurrent: boolean; // Whether certifications are current and valid
  validationTimestamp: Date; // When validation was performed
}

/**
 * Conflict resolution interface for handling sync conflicts in staff data with educational context
 * and resolution tracking supporting offline-first synchronization processes.
 */
export interface StaffConflictData {
  conflictId: string; // Unique identifier for this conflict instance
  localStaff: Staff; // Local version of staff data
  remoteStaff: Staff; // Remote/server version of staff data
  conflictType: StaffConflictType; // Type of conflict detected
  conflictingFields: string[]; // Specific fields that have conflicts
  resolutionStrategy: ConflictResolutionStrategy; // Strategy for resolving conflict
  detectedAt: Date; // When conflict was detected
  resolvedAt: Date | null; // When conflict was resolved (null if unresolved)
  resolvedBy: string | null; // Staff ID of person who resolved conflict
  requiresManualReview: boolean; // Whether manual review is required
}

/**
 * Address information for staff contact details and emergency contact locations
 * supporting comprehensive contact management and emergency response procedures.
 */
export interface Address {
  street: string; // Street address line 1
  street2: string | null; // Street address line 2 (apartment, suite, etc.)
  city: string; // City name
  state: string; // State or province
  zipCode: string; // ZIP or postal code
  country: string; // Country name or code
  county: string | null; // County name for additional location context
}

/**
 * Staff photo information with URL management and academic year tracking for identification purposes
 * supporting photo management and yearbook integration.
 */
export interface StaffPhoto {
  photoId: string; // Unique identifier for this photo
  fileName: string; // Original filename of the photo
  photoUrl: string; // URL or path to the full-size photo
  thumbnailUrl: string; // URL or path to thumbnail version
  uploadDate: Date; // When photo was uploaded to system
  academicYear: string; // Academic year for photo organization
  isActive: boolean; // Whether this is the current active photo
}

/**
 * Inclusive gender enumeration for demographic data collection with privacy options
 * for staff profiles supporting comprehensive demographic tracking and reporting.
 */
export enum Gender {
  MALE = 'MALE', // Male gender identity
  FEMALE = 'FEMALE', // Female gender identity
  OTHER = 'OTHER', // Other gender identity
  PREFER_NOT_TO_SAY = 'PREFER_NOT_TO_SAY' // Prefers not to disclose gender
}

/**
 * Preferred contact method enumeration for staff communication and emergency contact preferences
 * supporting flexible communication strategies and emergency response protocols.
 */
export enum ContactMethod {
  PHONE = 'PHONE', // Prefer phone communication
  EMAIL = 'EMAIL', // Prefer email communication
  TEXT = 'TEXT', // Prefer text message communication
  MAIL = 'MAIL' // Prefer postal mail communication
}

/**
 * Staff availability hours for scheduling and communication purposes in educational coordination
 * supporting flexible scheduling and communication management.
 */
export interface AvailabilityHours {
  morning: TimeRange | null; // Morning availability window
  afternoon: TimeRange | null; // Afternoon availability window
  evening: TimeRange | null; // Evening availability window
  weekends: boolean; // Whether available for weekend contact
}

/**
 * Time range interface for scheduling and availability management in educational settings
 * supporting flexible time-based scheduling and availability tracking.
 */
export interface TimeRange {
  startTime: string; // Start time in HH:MM format
  endTime: string; // End time in HH:MM format
}

/**
 * Date range interface for filtering and querying operations with temporal constraints
 * in staff management supporting time-based queries and reporting.
 */
export interface DateRange {
  startDate: Date; // Start date of the range
  endDate: Date; // End date of the range
}

/**
 * Role scope definition for limiting staff permissions to specific schools, departments, classes, or subjects
 * in educational RBAC supporting fine-grained access control and organizational boundaries.
 */
export interface RoleScope {
  schoolIds: string[]; // Schools where role applies (empty array = all schools)
  departmentIds: string[]; // Departments where role applies
  classIds: string[]; // Specific classes where role applies
  subjectIds: string[]; // Specific subjects where role applies
  isGlobal: boolean; // Whether role applies globally without restrictions
}

/**
 * Role constraint definition for additional limitations on staff permissions and access control
 * supporting complex business rules and compliance requirements in educational environments.
 */
export interface RoleConstraint {
  constraintType: RoleConstraintType; // Type of constraint being applied
  description: string; // Human-readable description of the constraint
  parameters: Record<string, unknown>; // Constraint-specific parameters and values
  isActive: boolean; // Whether constraint is currently enforced
}

/**
 * Role constraint type enumeration for different types of access limitations in educational environments
 * supporting comprehensive access control and compliance management.
 */
export enum RoleConstraintType {
  TIME_BASED = 'TIME_BASED', // Time-based access restrictions (work hours, academic calendar)
  LOCATION_BASED = 'LOCATION_BASED', // Location-based restrictions (specific buildings, rooms)
  DATA_SENSITIVITY = 'DATA_SENSITIVITY', // Data sensitivity level restrictions (FERPA compliance)
  WORKFLOW_BASED = 'WORKFLOW_BASED' // Workflow or process-based restrictions
}

/**
 * Salary information for staff compensation tracking and HR management in educational institutions
 * supporting comprehensive payroll and benefits administration.
 */
export interface SalaryInfo {
  amount: number; // Salary amount in local currency
  currency: string; // Currency code (USD, EUR, etc.)
  frequency: PayFrequency; // Payment frequency (monthly, biweekly, etc.)
  effectiveDate: Date; // Date when salary became effective
  salaryGrade: string | null; // Salary grade or step level
  stepLevel: number | null; // Step level within salary grade
}

/**
 * Benefits information for staff compensation packages and HR benefits administration
 * supporting comprehensive benefits management and enrollment tracking.
 */
export interface BenefitsInfo {
  healthInsurance: boolean; // Health insurance coverage eligibility
  dentalInsurance: boolean; // Dental insurance coverage eligibility
  visionInsurance: boolean; // Vision insurance coverage eligibility
  retirementPlan: boolean; // Retirement plan participation eligibility
  lifeInsurance: boolean; // Life insurance coverage eligibility
  paidTimeOff: number; // Annual paid time off days
  sickLeave: number; // Annual sick leave days
  personalLeave: number; // Annual personal leave days
  professionalDevelopmentFund: number; // Annual professional development budget
}

/**
 * Staff work schedule information for time management and payroll administration in educational settings
 * supporting flexible scheduling and time tracking requirements.
 */
export interface StaffSchedule {
  workDays: WorkDay[]; // Individual work day configurations
  totalHoursPerWeek: number; // Total scheduled hours per week
  scheduleType: ScheduleType; // Type of schedule arrangement
  effectiveDate: Date; // Date when schedule becomes effective
  isFlexible: boolean; // Whether schedule allows flexibility
}

/**
 * Individual work day configuration for staff scheduling and time tracking in educational institutions
 * supporting detailed schedule management and payroll calculations.
 */
export interface WorkDay {
  dayOfWeek: DayOfWeek; // Day of the week for this configuration
  startTime: string; // Work start time in HH:MM format
  endTime: string; // Work end time in HH:MM format
  breakTime: number; // Total break time in minutes
  isWorkDay: boolean; // Whether this is a scheduled work day
}

/**
 * Performance evaluation criteria for detailed assessment of staff performance in multiple educational
 * competency areas supporting comprehensive performance management and professional development.
 */
export interface EvaluationCriteria {
  criteriaId: string; // Unique identifier for this evaluation criteria
  category: EvaluationCategory; // Category of evaluation (teaching, collaboration, etc.)
  description: string; // Detailed description of the criteria
  rating: PerformanceRating; // Rating assigned for this criteria
  weight: number; // Weight of this criteria in overall evaluation (0.0-1.0)
  comments: string | null; // Evaluator comments for this criteria
  evidence: string[]; // Evidence or examples supporting the rating
}

/**
 * Performance goal setting and tracking for staff professional development and achievement monitoring
 * supporting goal-oriented performance management and career development planning.
 */
export interface PerformanceGoal {
  goalId: string; // Unique identifier for this performance goal
  title: string; // Brief title describing the goal
  description: string; // Detailed description of the goal
  category: GoalCategory; // Category of goal (instructional, professional development, etc.)
  targetDate: Date; // Target completion date for the goal
  status: GoalStatus; // Current status of goal progress
  progress: number; // Progress percentage (0-100)
  measurementCriteria: string; // How success will be measured
  supportNeeded: string | null; // Support or resources needed to achieve goal
}

/**
 * Document access level enumeration for staff document security and privacy protection
 * in educational HR management supporting comprehensive document access control.
 */
export enum DocumentAccessLevel {
  PUBLIC = 'PUBLIC', // Publicly accessible within organization
  STAFF_ONLY = 'STAFF_ONLY', // Accessible only to staff member and supervisors
  HR_ONLY = 'HR_ONLY', // Restricted to HR department access
  ADMINISTRATION_ONLY = 'ADMINISTRATION_ONLY', // Administrative access only
  CONFIDENTIAL = 'CONFIDENTIAL' // Highest security level with limited access
}

/**
 * Pay frequency enumeration for salary payment schedules in educational payroll management
 * supporting various payroll cycles and payment arrangements.
 */
export enum PayFrequency {
  WEEKLY = 'WEEKLY', // Weekly pay schedule
  BIWEEKLY = 'BIWEEKLY', // Biweekly (every two weeks) pay schedule
  MONTHLY = 'MONTHLY', // Monthly pay schedule
  QUARTERLY = 'QUARTERLY', // Quarterly pay schedule
  ANNUALLY = 'ANNUALLY' // Annual pay schedule (typically for contractors)
}

/**
 * Schedule type enumeration for different work arrangement patterns in educational institutions
 * supporting flexible staffing models and work arrangements.
 */
export enum ScheduleType {
  FIXED = 'FIXED', // Fixed schedule with consistent hours
  FLEXIBLE = 'FLEXIBLE', // Flexible schedule with core hours
  ROTATING = 'ROTATING', // Rotating schedule with varying shifts
  SEASONAL = 'SEASONAL' // Seasonal schedule varying by academic calendar
}

/**
 * Days of the week enumeration for scheduling and calendar management in educational institutions
 * supporting comprehensive schedule planning and time management.
 */
export enum DayOfWeek {
  MONDAY = 'MONDAY', // Monday
  TUESDAY = 'TUESDAY', // Tuesday
  WEDNESDAY = 'WEDNESDAY', // Wednesday
  THURSDAY = 'THURSDAY', // Thursday
  FRIDAY = 'FRIDAY', // Friday
  SATURDAY = 'SATURDAY', // Saturday
  SUNDAY = 'SUNDAY' // Sunday
}

/**
 * Evaluation category enumeration for comprehensive assessment of educational staff performance
 * in key competency areas supporting structured performance evaluation processes.
 */
export enum EvaluationCategory {
  TEACHING_EFFECTIVENESS = 'TEACHING_EFFECTIVENESS', // Effectiveness in teaching and instruction
  CLASSROOM_MANAGEMENT = 'CLASSROOM_MANAGEMENT', // Classroom management and discipline
  STUDENT_ENGAGEMENT = 'STUDENT_ENGAGEMENT', // Ability to engage and motivate students
  CURRICULUM_KNOWLEDGE = 'CURRICULUM_KNOWLEDGE', // Knowledge of curriculum and subject matter
  PROFESSIONAL_GROWTH = 'PROFESSIONAL_GROWTH', // Commitment to professional development
  COLLABORATION = 'COLLABORATION', // Collaboration with colleagues and parents
  COMMUNICATION = 'COMMUNICATION', // Communication skills and effectiveness
  ADMINISTRATIVE_DUTIES = 'ADMINISTRATIVE_DUTIES' // Administrative and non-teaching responsibilities
}

/**
 * Goal category enumeration for organizing staff performance goals by educational focus areas
 * and professional development themes supporting structured goal management.
 */
export enum GoalCategory {
  INSTRUCTIONAL_IMPROVEMENT = 'INSTRUCTIONAL_IMPROVEMENT', // Improving teaching and instruction methods
  STUDENT_ACHIEVEMENT = 'STUDENT_ACHIEVEMENT', // Goals focused on student outcomes
  PROFESSIONAL_DEVELOPMENT = 'PROFESSIONAL_DEVELOPMENT', // Personal professional growth goals
  CURRICULUM_DEVELOPMENT = 'CURRICULUM_DEVELOPMENT', // Curriculum and program development
  LEADERSHIP = 'LEADERSHIP', // Leadership and mentoring goals
  TECHNOLOGY_INTEGRATION = 'TECHNOLOGY_INTEGRATION', // Educational technology adoption
  COMMUNITY_ENGAGEMENT = 'COMMUNITY_ENGAGEMENT' // Community and parent engagement
}

/**
 * Goal status enumeration for tracking progress and completion of staff performance goals
 * and development objectives supporting comprehensive goal monitoring.
 */
export enum GoalStatus {
  NOT_STARTED = 'NOT_STARTED', // Goal has not been started yet
  IN_PROGRESS = 'IN_PROGRESS', // Goal is currently being worked on
  COMPLETED = 'COMPLETED', // Goal has been successfully completed
  ON_HOLD = 'ON_HOLD', // Goal is temporarily paused
  CANCELLED = 'CANCELLED', // Goal has been cancelled or abandoned
  OVERDUE = 'OVERDUE' // Goal is past its target completion date
}

/**
 * Bulk operation type enumeration for efficient batch processing of staff records
 * with common administrative workflows supporting large-scale staff management.
 */
export enum StaffBulkOperationType {
  UPDATE_STATUS = 'UPDATE_STATUS', // Bulk update employment status
  UPDATE_ROLE = 'UPDATE_ROLE', // Bulk update staff roles
  UPDATE_DEPARTMENT = 'UPDATE_DEPARTMENT', // Bulk update department assignments
  ASSIGN_SUBJECTS = 'ASSIGN_SUBJECTS', // Bulk assign subjects to teachers
  ASSIGN_CLASSES = 'ASSIGN_CLASSES', // Bulk assign classes to staff
  UPDATE_SCHEDULE = 'UPDATE_SCHEDULE', // Bulk update work schedules
  DEACTIVATE_STAFF = 'DEACTIVATE_STAFF', // Bulk deactivate staff accounts
  EXPORT_DATA = 'EXPORT_DATA' // Export staff data in bulk
}

/**
 * Staff conflict type enumeration for categorizing sync conflicts during staff data synchronization
 * in offline-first architecture supporting comprehensive conflict management.
 */
export enum StaffConflictType {
  PERSONAL_INFO = 'PERSONAL_INFO', // Conflicts in personal information
  EMPLOYMENT_INFO = 'EMPLOYMENT_INFO', // Conflicts in employment details
  ROLE_ASSIGNMENT = 'ROLE_ASSIGNMENT', // Conflicts in role assignments
  SUBJECT_ASSIGNMENT = 'SUBJECT_ASSIGNMENT', // Conflicts in subject assignments
  CLASS_ASSIGNMENT = 'CLASS_ASSIGNMENT', // Conflicts in class assignments
  QUALIFICATION_INFO = 'QUALIFICATION_INFO', // Conflicts in qualification data
  PERFORMANCE_DATA = 'PERFORMANCE_DATA' // Conflicts in performance evaluation data
}

/**
 * Conflict resolution strategy enumeration for handling staff data synchronization conflicts
 * with educational administrative priority rules supporting automated conflict resolution.
 */
export enum ConflictResolutionStrategy {
  LOCAL_WINS = 'LOCAL_WINS', // Local changes take precedence
  REMOTE_WINS = 'REMOTE_WINS', // Remote/server changes take precedence
  LAST_MODIFIED_WINS = 'LAST_MODIFIED_WINS', // Most recently modified version wins
  MERGE_FIELDS = 'MERGE_FIELDS', // Attempt to merge non-conflicting fields
  MANUAL_REVIEW = 'MANUAL_REVIEW', // Require manual review and resolution
  ADMINISTRATIVE_PRIORITY = 'ADMINISTRATIVE_PRIORITY' // Use administrative priority rules
}

/**
 * Staff validation error information for detailed field-specific error reporting in staff data
 * validation and form submission supporting comprehensive error handling.
 */
export interface StaffValidationError {
  field: string; // Field name where error occurred
  message: string; // Human-readable error message
  code: string; // Error code for programmatic handling
  severity: ErrorSeverity; // Severity level of the error
}

/**
 * Staff validation warning information for non-critical issues and improvement suggestions
 * in staff data management supporting proactive data quality management.
 */
export interface StaffValidationWarning {
  field: string; // Field name where warning applies
  message: string; // Human-readable warning message
  suggestion: string; // Suggested improvement or correction
}

/**
 * Error severity enumeration for validation error classification and handling prioritization
 * in staff data management supporting structured error handling processes.
 */
export enum ErrorSeverity {
  INFO = 'INFO', // Informational message
  WARNING = 'WARNING', // Warning that should be addressed
  ERROR = 'ERROR', // Error that prevents operation
  CRITICAL = 'CRITICAL', // Critical error requiring immediate attention
  FATAL = 'FATAL' // Fatal error that stops all operations
}