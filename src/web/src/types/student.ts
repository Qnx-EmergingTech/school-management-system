/**
 * Comprehensive TypeScript type definitions for student data management in the offline-first School Management System PWA.
 * Defines student profiles, academic records, guardian information, enrollment workflows, and educational compliance (FERPA/COPPA)
 * with support for offline operations, role-based access control, and background synchronization. Includes types for student
 * lifecycle management, special education needs, demographic data, academic performance tracking, and educational data privacy
 * compliance with localized base entity properties to eliminate circular dependencies.
 *
 * @fileoverview Student data management types for educational PWA with comprehensive compliance and offline-first support
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// Import synchronization status types for offline-first operations and error handling
import { SyncStatus, ErrorSeverity } from './sync';

// Global configuration constants for student data management and educational compliance
export const COPPA_AGE_THRESHOLD = 13;
export const FERPA_RIGHTS_TRANSFER_AGE = 18;
export const MAX_GUARDIAN_COUNT = 4;
export const ACADEMIC_YEAR_FORMAT = "YYYY-YYYY";
export const STUDENT_ID_PREFIX = "STU";
export const DEFAULT_PHOTO_SIZE = 150; // pixels for student photo thumbnails
export const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024; // 10MB maximum document size
export const STUDENT_RECORD_RETENTION_YEARS = 7;
export const IMMUNIZATION_GRACE_PERIOD_DAYS = 30;
export const IEP_REVIEW_INTERVAL_DAYS = 365;
export const PLAN_504_REVIEW_INTERVAL_DAYS = 365;

/**
 * Base entity interface with common properties for database operations, sync tracking, and audit trails
 * in educational data management. Provides foundational properties for all student-related entities
 * with offline-first PWA support and comprehensive sync status tracking.
 */
export interface BaseEntity {
  // Audit trail timestamps using Unix timestamps for cross-platform compatibility
  createdAt: number;
  updatedAt: number;
  // Synchronization status for offline-first PWA operations with conflict resolution
  syncStatus: SyncStatus;
}

/**
 * Student enrollment status enumeration for lifecycle management and administrative tracking
 * with comprehensive status coverage for all educational scenarios and transitions.
 */
export enum StudentStatus {
  PENDING_ENROLLMENT = 'pending_enrollment',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
  TRANSFERRED = 'transferred',
  WITHDRAWN = 'withdrawn',
  GRADUATED = 'graduated',
  DECEASED = 'deceased'
}

/**
 * Educational grade level enumeration from pre-K through 12th grade for academic classification
 * and progression tracking with comprehensive coverage of educational levels.
 */
export enum GradeLevel {
  PREKINDERGARTEN = 'prekindergarten',
  KINDERGARTEN = 'kindergarten',
  GRADE_1 = 'grade_1',
  GRADE_2 = 'grade_2',
  GRADE_3 = 'grade_3',
  GRADE_4 = 'grade_4',
  GRADE_5 = 'grade_5',
  GRADE_6 = 'grade_6',
  GRADE_7 = 'grade_7',
  GRADE_8 = 'grade_8',
  GRADE_9 = 'grade_9',
  GRADE_10 = 'grade_10',
  GRADE_11 = 'grade_11',
  GRADE_12 = 'grade_12'
}

/**
 * Inclusive gender enumeration for demographic data collection with privacy options
 * supporting modern gender identity recognition and student privacy preferences.
 */
export enum Gender {
  MALE = 'male',
  FEMALE = 'female',
  OTHER = 'other',
  PREFER_NOT_TO_SAY = 'prefer_not_to_say'
}

/**
 * Standardized ethnicity categories for demographic reporting and educational compliance
 * following federal guidelines for educational data collection and reporting.
 */
export enum Ethnicity {
  AMERICAN_INDIAN_ALASKA_NATIVE = 'american_indian_alaska_native',
  ASIAN = 'asian',
  BLACK_AFRICAN_AMERICAN = 'black_african_american',
  HISPANIC_LATINO = 'hispanic_latino',
  NATIVE_HAWAIIAN_PACIFIC_ISLANDER = 'native_hawaiian_pacific_islander',
  WHITE = 'white',
  TWO_OR_MORE_RACES = 'two_or_more_races',
  PREFER_NOT_TO_SAY = 'prefer_not_to_say'
}

/**
 * Academic semester enumeration for school calendar and academic year tracking
 * with support for different school calendar systems and year-round schedules.
 */
export enum Semester {
  FALL = 'fall',
  SPRING = 'spring',
  SUMMER = 'summer',
  YEAR_ROUND = 'year_round'
}

/**
 * Academic promotion status for grade level progression tracking with comprehensive
 * status options for educational decision-making and student advancement.
 */
export enum PromotionStatus {
  PROMOTED = 'promoted',
  RETAINED = 'retained',
  PROMOTED_WITH_CONDITIONS = 'promoted_with_conditions',
  PENDING = 'pending'
}

/**
 * Enrollment type classification for tracking student entry methods and administrative
 * workflows with comprehensive enrollment scenario coverage.
 */
export enum EnrollmentType {
  NEW_ENROLLMENT = 'new_enrollment',
  TRANSFER = 'transfer',
  RE_ENROLLMENT = 're_enrollment',
  PROMOTION = 'promotion'
}

/**
 * Student residency status for enrollment eligibility and educational service determination
 * with compliance requirements for federal and state funding and programs.
 */
export enum ResidencyStatus {
  RESIDENT = 'resident',
  NON_RESIDENT = 'non_resident',
  HOMELESS = 'homeless',
  FOSTER_CARE = 'foster_care'
}

/**
 * Tuition and fee status for financial aid and lunch program eligibility with
 * comprehensive financial status tracking for educational programs and services.
 */
export enum TuitionStatus {
  FREE = 'free',
  REDUCED = 'reduced',
  PAID = 'paid',
  SCHOLARSHIP = 'scholarship'
}

/**
 * Guardian relationship types covering diverse family structures and legal guardianship
 * arrangements with comprehensive relationship classification for modern families.
 */
export enum GuardianRelationship {
  MOTHER = 'mother',
  FATHER = 'father',
  STEPMOTHER = 'stepmother',
  STEPFATHER = 'stepfather',
  GRANDMOTHER = 'grandmother',
  GRANDFATHER = 'grandfather',
  AUNT = 'aunt',
  UNCLE = 'uncle',
  GUARDIAN = 'guardian',
  FOSTER_PARENT = 'foster_parent',
  OTHER_RELATIVE = 'other_relative',
  OTHER = 'other'
}

/**
 * Preferred contact method enumeration for parent-school communication with
 * diverse communication channel support for effective family engagement.
 */
export enum ContactMethod {
  PHONE = 'phone',
  EMAIL = 'email',
  TEXT = 'text',
  MAIL = 'mail'
}

/**
 * Guardian authorization types for various student-related activities and decisions
 * with comprehensive permission management for school operations and student care.
 */
export enum AuthorizationType {
  PICKUP = 'pickup',
  EMERGENCY_CONTACT = 'emergency_contact',
  MEDICAL_DECISIONS = 'medical_decisions',
  EDUCATIONAL_DECISIONS = 'educational_decisions',
  FIELD_TRIPS = 'field_trips',
  RECORDS_ACCESS = 'records_access'
}

/**
 * Special education categories for IEP and 504 plan classification and service provision
 * following federal IDEA categories and educational service delivery models.
 */
export enum SpecialNeedsCategory {
  INTELLECTUAL_DISABILITY = 'intellectual_disability',
  LEARNING_DISABILITY = 'learning_disability',
  EMOTIONAL_BEHAVIORAL = 'emotional_behavioral',
  AUTISM_SPECTRUM = 'autism_spectrum',
  SPEECH_LANGUAGE = 'speech_language',
  HEARING_IMPAIRMENT = 'hearing_impairment',
  VISUAL_IMPAIRMENT = 'visual_impairment',
  PHYSICAL_DISABILITY = 'physical_disability',
  MULTIPLE_DISABILITIES = 'multiple_disabilities',
  OTHER = 'other'
}

/**
 * Document type classification for enrollment requirements and student record management
 * with comprehensive document categorization for administrative workflows.
 */
export enum DocumentType {
  BIRTH_CERTIFICATE = 'birth_certificate',
  IMMUNIZATION_RECORD = 'immunization_record',
  TRANSCRIPT = 'transcript',
  IEP_DOCUMENT = 'iep_document',
  MEDICAL_FORM = 'medical_form',
  ENROLLMENT_FORM = 'enrollment_form',
  GUARDIAN_AUTHORIZATION = 'guardian_authorization',
  PROOF_OF_RESIDENCY = 'proof_of_residency',
  OTHER = 'other'
}

/**
 * Document access levels for FERPA compliance and educational data privacy protection
 * with hierarchical access control for sensitive educational information.
 */
export enum DocumentAccessLevel {
  PUBLIC = 'public',
  SCHOOL_STAFF = 'school_staff',
  AUTHORIZED_PERSONNEL = 'authorized_personnel',
  GUARDIAN_ONLY = 'guardian_only',
  RESTRICTED = 'restricted'
}

/**
 * COPPA consent verification methods for parental consent tracking and compliance
 * with legal requirements for children's online privacy protection.
 */
export enum ConsentMethod {
  ELECTRONIC_SIGNATURE = 'electronic_signature',
  PHYSICAL_SIGNATURE = 'physical_signature',
  PHONE_VERIFICATION = 'phone_verification',
  EMAIL_VERIFICATION = 'email_verification',
  IN_PERSON = 'in_person'
}

/**
 * Bulk operation types for efficient batch processing of student records with
 * administrative workflows and comprehensive bulk operation support.
 */
export enum BulkOperationType {
  UPDATE_STATUS = 'update_status',
  UPDATE_GRADE_LEVEL = 'update_grade_level',
  UPDATE_CLASS_ASSIGNMENT = 'update_class_assignment',
  UPDATE_ACADEMIC_YEAR = 'update_academic_year',
  DELETE_STUDENTS = 'delete_students',
  EXPORT_DATA = 'export_data'
}

/**
 * School lunch program eligibility status for federal meal program compliance and billing
 * with comprehensive lunch program status tracking for nutrition services.
 */
export enum LunchEligibility {
  FREE = 'free',
  REDUCED = 'reduced',
  PAID = 'paid',
  NOT_APPLICABLE = 'not_applicable'
}

/**
 * Medical condition severity levels for health management and emergency response planning
 * with comprehensive severity classification for student health and safety.
 */
export enum MedicalSeverity {
  MILD = 'mild',
  MODERATE = 'moderate',
  SEVERE = 'severe',
  LIFE_THREATENING = 'life_threatening'
}

/**
 * Allergy severity classification for emergency response and safety protocol implementation
 * with detailed severity levels for student health and safety management.
 */
export enum AllergySeverity {
  MILD = 'mild',
  MODERATE = 'moderate',
  SEVERE = 'severe',
  ANAPHYLACTIC = 'anaphylactic'
}

/**
 * Educational accommodation types for special needs and learning differences support
 * with comprehensive accommodation categories for inclusive education.
 */
export enum AccommodationType {
  EXTENDED_TIME = 'extended_time',
  REDUCED_DISTRACTIONS = 'reduced_distractions',
  ALTERNATIVE_FORMAT = 'alternative_format',
  ASSISTIVE_TECHNOLOGY = 'assistive_technology',
  PREFERENTIAL_SEATING = 'preferential_seating',
  MODIFIED_ASSIGNMENTS = 'modified_assignments'
}

/**
 * Related services available for special education students under IDEA requirements
 * with comprehensive service delivery models for educational support.
 */
export enum RelatedServiceType {
  SPEECH_THERAPY = 'speech_therapy',
  OCCUPATIONAL_THERAPY = 'occupational_therapy',
  PHYSICAL_THERAPY = 'physical_therapy',
  COUNSELING = 'counseling',
  PSYCHOLOGICAL_SERVICES = 'psychological_services',
  TRANSPORTATION = 'transportation'
}

/**
 * Behavior record classification for disciplinary tracking and positive behavior support
 * with comprehensive behavior categorization for student development.
 */
export enum BehaviorType {
  POSITIVE = 'positive',
  MINOR_INFRACTION = 'minor_infraction',
  MAJOR_INFRACTION = 'major_infraction',
  SAFETY_CONCERN = 'safety_concern',
  ACADEMIC_CONCERN = 'academic_concern'
}

/**
 * Achievement categories for recognizing student accomplishments and positive behavior
 * with comprehensive recognition types for student motivation and engagement.
 */
export enum AchievementType {
  ACADEMIC_EXCELLENCE = 'academic_excellence',
  PERFECT_ATTENDANCE = 'perfect_attendance',
  CITIZENSHIP_AWARD = 'citizenship_award',
  ATHLETIC_ACHIEVEMENT = 'athletic_achievement',
  ARTS_RECOGNITION = 'arts_recognition',
  COMMUNITY_SERVICE = 'community_service'
}

/**
 * Request status tracking for FERPA access requests and administrative processes
 * with comprehensive status lifecycle management for compliance and workflow tracking.
 */
export enum RequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  DENIED = 'denied',
  COMPLETED = 'completed',
  EXPIRED = 'expired'
}

/**
 * Types of conflicts that can occur during student data synchronization with educational
 * context and comprehensive conflict classification for data integrity management.
 */
export enum StudentConflictType {
  DEMOGRAPHIC_INFO = 'demographic_info',
  GUARDIAN_INFO = 'guardian_info',
  MEDICAL_INFO = 'medical_info',
  ENROLLMENT_STATUS = 'enrollment_status',
  ACADEMIC_INFO = 'academic_info',
  SPECIAL_NEEDS = 'special_needs',
  DOCUMENT_VERIFICATION = 'document_verification'
}

/**
 * Conflict resolution strategies for educational data synchronization with domain-specific
 * priority rules and comprehensive resolution approaches for data consistency.
 */
export enum ConflictResolutionStrategy {
  LOCAL_WINS = 'local_wins',
  REMOTE_WINS = 'remote_wins',
  LAST_MODIFIED_WINS = 'last_modified_wins',
  MERGE_FIELDS = 'merge_fields',
  MANUAL_REVIEW = 'manual_review',
  EDUCATIONAL_PRIORITY = 'educational_priority'
}

/**
 * Address information for students and guardians with comprehensive location data
 * supporting diverse address formats and international addresses for inclusive enrollment.
 */
export interface Address {
  street: string;
  street2?: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  county?: string;
}

/**
 * Student photo information with URL management and academic year tracking for
 * comprehensive photo lifecycle management and student identification.
 */
export interface StudentPhoto {
  photoId: string;
  fileName: string;
  photoUrl: string;
  thumbnailUrl: string;
  uploadDate: Date;
  academicYear: string;
  isActive: boolean;
}

/**
 * Time range interface for scheduling and availability management with flexible
 * time representation for educational scheduling and communication preferences.
 */
export interface TimeRange {
  startTime: string; // HH:MM format
  endTime: string;   // HH:MM format
}

/**
 * Guardian availability hours for effective parent-school communication scheduling
 * with comprehensive availability tracking for optimal family engagement.
 */
export interface AvailabilityHours {
  morning?: TimeRange;
  afternoon?: TimeRange;
  evening?: TimeRange;
  weekends: boolean;
}

/**
 * Student locker assignment information for facility management and student services
 * with comprehensive locker tracking for school resource management.
 */
export interface LockerInfo {
  lockerNumber?: string;
  combination?: string;
  building?: string;
  floor?: string;
}

/**
 * Student transportation information for school bus services and pickup/dropoff management
 * with comprehensive transportation coordination for student safety and logistics.
 */
export interface TransportationInfo {
  requiresTransportation: boolean;
  busRoute?: string;
  busNumber?: string;
  pickupLocation?: string;
  dropoffLocation?: string;
  pickupTime?: string;  // HH:MM format
  dropoffTime?: string; // HH:MM format
}

/**
 * School lunch program participation and dietary accommodation information with
 * comprehensive nutrition services tracking for student health and federal compliance.
 */
export interface LunchProgramInfo {
  participates: boolean;
  eligibilityStatus: LunchEligibility;
  accountBalance: number;
  dietaryRestrictions: string[];
  allergies: string[];
}

/**
 * Previous school information for transcript requests and academic history tracking
 * with comprehensive school transition management for student records continuity.
 */
export interface PreviousSchoolInfo {
  schoolName: string;
  schoolDistrict?: string;
  address: Address;
  lastGradeCompleted: GradeLevel;
  attendanceStartDate: Date;
  attendanceEndDate: Date;
  contactPerson?: string;
  contactPhone?: string;
}

/**
 * Guardian contact information with preferences and availability for parent-school
 * communication with comprehensive contact management for effective family engagement.
 */
export interface GuardianContactInfo {
  primaryPhone: string;
  secondaryPhone?: string;
  email: string;
  alternateEmail?: string;
  preferredContactMethod: ContactMethod;
  communicationLanguage?: string;
  availabilityHours?: AvailabilityHours;
}

/**
 * Specific authorization levels for guardians regarding student activities and decisions
 * with comprehensive permission tracking for school operations and student care.
 */
export interface GuardianAuthorization {
  authorizationType: AuthorizationType;
  isAuthorized: boolean;
  notes?: string;
  expirationDate?: Date;
}

/**
 * Medical condition information for student health and safety management with
 * comprehensive medical tracking for emergency response and daily care coordination.
 */
export interface MedicalCondition {
  conditionName: string;
  severity: MedicalSeverity;
  description?: string;
  diagnosisDate?: Date;
  emergencyProcedure?: string;
}

/**
 * Allergy information for student safety and emergency response planning with
 * comprehensive allergy management for health and safety protocols.
 */
export interface Allergy {
  allergen: string;
  severity: AllergySeverity;
  reaction?: string;
  treatment?: string;
  epiPenRequired: boolean;
}

/**
 * Medication information for school health services and medication administration
 * with comprehensive medication tracking for student health and safety management.
 */
export interface Medication {
  medicationName: string;
  dosage: string;
  frequency: string;
  administrationTime: string[]; // Array of HH:MM times
  prescribingPhysician: string;
  startDate: Date;
  endDate?: Date;
  schoolAdministration: boolean;
}

/**
 * Immunization record information for health compliance and disease prevention
 * with comprehensive immunization tracking for public health and school safety.
 */
export interface Immunization {
  vaccineName: string;
  dateAdministered: Date;
  administeredBy: string;
  lotNumber?: string;
  expirationDate?: Date;
  isCompliant: boolean;
}

/**
 * Physician contact information for medical emergencies and health coordination
 * with comprehensive medical provider tracking for student health management.
 */
export interface PhysicianInfo {
  name: string;
  practice?: string;
  phone: string;
  address?: Address;
  isPrimary: boolean;
}

/**
 * Emergency medical information for crisis response and immediate medical care
 * with comprehensive emergency coordination for student health and safety.
 */
export interface EmergencyMedicalInfo {
  emergencyContact?: string;
  preferredHospital?: string;
  medicalAlert?: string;
  bloodType?: string;
  emergencyProcedures?: string;
}

/**
 * Health insurance information for medical billing and emergency care authorization
 * with comprehensive insurance tracking for healthcare coordination and billing.
 */
export interface HealthInsurance {
  providerName: string;
  policyNumber: string;
  groupNumber?: string;
  policyHolderName: string;
  effectiveDate: Date;
  expirationDate?: Date;
}

/**
 * Educational accommodation information for special needs and IEP implementation
 * with comprehensive accommodation tracking for inclusive education and compliance.
 */
export interface Accommodation {
  accommodationType: AccommodationType;
  description: string;
  implementation?: string;
  frequency?: string;
  environment?: string;
  isActive: boolean;
}

/**
 * Educational modification information for curriculum and assessment adjustments
 * with comprehensive modification tracking for personalized learning and IEP compliance.
 */
export interface Modification {
  modificationArea: string;
  description: string;
  implementation?: string;
  measurableGoals: string[];
  isActive: boolean;
}

/**
 * Related services information for special education support and therapeutic services
 * with comprehensive service delivery tracking for student support and IDEA compliance.
 */
export interface RelatedService {
  serviceType: RelatedServiceType;
  provider: string;
  frequency: string;
  duration: string;
  location?: string;
  startDate: Date;
  endDate?: Date;
}

/**
 * Behavior incident record for disciplinary tracking and intervention planning
 * with comprehensive behavior management for student development and school safety.
 */
export interface BehaviorRecord {
  incidentDate: Date;
  behaviorType: BehaviorType;
  description: string;
  location?: string;
  reportedBy: string;
  actionTaken?: string;
  followUpRequired: boolean;
}

/**
 * Student achievement and recognition record for positive behavior and academic success
 * tracking with comprehensive achievement management for student motivation.
 */
export interface Achievement {
  achievementType: AchievementType;
  title: string;
  description?: string;
  dateAchieved: Date;
  recognizedBy: string;
  academicYear: string;
}

/**
 * COPPA-compliant data usage agreement for educational data collection and processing
 * with comprehensive consent tracking for children's online privacy protection.
 */
export interface DataUsageAgreement {
  analyticsConsent: boolean;
  marketingConsent: boolean;
  researchConsent: boolean;
  dataRetentionPeriod: number; // In days
  parentNotificationRequired: boolean;
}

/**
 * Third-party data sharing configuration for COPPA compliance and educational partnerships
 * with comprehensive sharing control for student data privacy protection.
 */
export interface ThirdPartySharing {
  allowedThirdParties: string[];
  sharingPurpose: string;
  dataCategories: string[];
  parentApprovalRequired: boolean;
  optOutAvailable: boolean;
}

/**
 * FERPA student consent configuration for 18+ students controlling educational record access
 * with comprehensive consent management for adult student privacy rights.
 */
export interface FerpaStudentConsent {
  directoryInfoConsent: boolean;
  transcriptReleaseConsent: boolean;
  recommendationLetterConsent: boolean;
  collegeAdmissionConsent: boolean;
  parentAccessRestriction: boolean;
}

/**
 * FERPA disclosure authorization for specific third-party access to educational records
 * with comprehensive authorization tracking for compliance and audit requirements.
 */
export interface DisclosureAuthorization {
  authorizedParty: string;
  purpose: string;
  dataCategories: string[];
  authorizationDate: Date;
  expirationDate?: Date;
  isActive: boolean;
}

/**
 * FERPA access request tracking for educational record requests and compliance monitoring
 * with comprehensive request management for transparency and legal compliance.
 */
export interface AccessRequest {
  requestId: string;
  requestedBy: string;
  requestDate: Date;
  recordsRequested: string[];
  purpose: string;
  status: RequestStatus;
  responseDate?: Date;
}

/**
 * Date range interface for filtering and querying operations with temporal constraints
 * for comprehensive date-based filtering in educational data management.
 */
export interface DateRange {
  startDate: Date;
  endDate: Date;
}

/**
 * Validation error information for student data validation with field-specific error details
 * and comprehensive error tracking for data quality and user feedback.
 */
export interface ValidationError {
  field: string;
  message: string;
  code: string;
  severity: ErrorSeverity;
}

/**
 * Validation warning information for non-critical issues and improvement suggestions
 * with educational guidance for data quality and best practices.
 */
export interface ValidationWarning {
  field: string;
  message: string;
  suggestion?: string;
}

/**
 * Personal information interface containing demographics, identity, and contact details
 * with encrypted storage for sensitive data like SSN and comprehensive privacy protection.
 */
export interface PersonalInfo {
  firstName: string;
  middleName?: string;
  lastName: string;
  preferredName?: string;
  dateOfBirth: Date;
  age: number; // Calculated field for convenience
  gender: Gender;
  ethnicity?: Ethnicity;
  nationality?: string;
  primaryLanguage?: string;
  additionalLanguages?: string[];
  address: Address;
  studentPhoto?: StudentPhoto;
  // Encrypted sensitive fields - stored encrypted at rest
  ssn?: string; // Social Security Number - encrypted
  stateId?: string; // State ID number - encrypted
}

/**
 * Academic information including grade level, class assignments, school services,
 * and academic performance metrics with comprehensive educational data tracking.
 */
export interface AcademicInfo {
  gradeLevel: GradeLevel;
  academicYear: string; // Format: "YYYY-YYYY"
  semester?: Semester;
  currentClassId?: string;
  previousClassIds?: string[];
  schoolId: string;
  studentIdNumber: string; // School-assigned student ID
  locker?: LockerInfo;
  transportation?: TransportationInfo;
  lunchProgram?: LunchProgramInfo;
  gpa?: number;
  attendanceRate?: number; // Percentage
  promotionStatus: PromotionStatus;
}

/**
 * Enrollment-specific information including dates, type, residency, and transfer details
 * with comprehensive enrollment workflow tracking and administrative requirements.
 */
export interface EnrollmentInfo {
  applicationDate: Date;
  enrollmentDate: Date;
  expectedGraduationDate?: Date;
  enrollmentType: EnrollmentType;
  residencyStatus: ResidencyStatus;
  tuitionStatus: TuitionStatus;
  previousSchool?: PreviousSchoolInfo;
  transferReason?: string;
  enrollmentNotes?: string;
}

/**
 * Guardian/parent information including contact details, relationship, legal status,
 * and authorization levels for student-related activities with comprehensive family tracking.
 */
export interface Guardian {
  guardianId: string;
  firstName: string;
  lastName: string;
  relationship: GuardianRelationship;
  isPrimary: boolean;
  hasLegalCustody: boolean;
  canPickup: boolean;
  emergencyContact: boolean;
  contactInfo: GuardianContactInfo;
  address?: Address; // May differ from student address
  occupation?: string;
  employer?: string;
  workPhone?: string;
  authorizations: GuardianAuthorization[];
}

/**
 * Comprehensive medical information including conditions, allergies, medications,
 * and emergency medical details for student safety and health management.
 */
export interface MedicalInfo {
  medicalConditions: MedicalCondition[];
  allergies: Allergy[];
  medications: Medication[];
  immunizations: Immunization[];
  physicianInfo?: PhysicianInfo;
  emergencyMedicalInfo?: EmergencyMedicalInfo;
  healthInsurance?: HealthInsurance;
  specialMedicalNeeds?: string;
  lastPhysicalExam?: Date;
}

/**
 * Special education needs information including IEP, 504 plans, accommodations,
 * and specialized services for inclusive education and compliance requirements.
 */
export interface SpecialNeedsInfo {
  hasSpecialNeeds: boolean;
  category?: SpecialNeedsCategory;
  hasIep: boolean;
  iepStartDate?: Date;
  iepEndDate?: Date;
  has504Plan: boolean;
  plan504StartDate?: Date;
  accommodations: Accommodation[];
  modifications: Modification[];
  relatedServices: RelatedService[];
  specialEducationTeacher?: string;
  caseManager?: string;
}

/**
 * Historical academic records including previous schools, grades, attendance, and achievements
 * for comprehensive educational tracking and transcript management.
 */
export interface AcademicHistory {
  academicYear: string; // Format: "YYYY-YYYY"
  gradeLevel: GradeLevel;
  schoolName: string;
  schoolId: string;
  classId?: string;
  teacher?: string;
  gpa?: number;
  attendanceRate?: number; // Percentage
  behaviorRecords: BehaviorRecord[];
  achievements: Achievement[];
  promotionStatus: PromotionStatus;
}

/**
 * Student document management including enrollment documents, transcripts, medical records,
 * and verification status with comprehensive document lifecycle tracking.
 */
export interface StudentDocument {
  documentId: string;
  documentType: DocumentType;
  title: string;
  description?: string;
  fileName: string;
  fileSize: number; // Size in bytes
  mimeType: string;
  uploadDate: Date;
  uploadedBy: string;
  isRequired: boolean;
  isVerified: boolean;
  verificationDate?: Date;
  verifiedBy?: string;
  fileUrl: string;
  accessLevel: DocumentAccessLevel;
}

/**
 * COPPA compliance information for students under 13 including parental consent tracking
 * and data usage agreements for children's online privacy protection.
 */
export interface CoppaConsentInfo {
  hasConsent: boolean;
  consentDate?: Date;
  consentMethod?: ConsentMethod;
  parentGuardianId?: string;
  consentDocumentId?: string;
  dataUsageAgreement?: DataUsageAgreement;
  thirdPartySharing?: ThirdPartySharing;
  consentWithdrawalDate?: Date;
  consentRenewalDate?: Date;
}

/**
 * FERPA rights management including rights transfer at 18, parental access, directory
 * information opt-out, and disclosure authorizations for educational privacy compliance.
 */
export interface FerpaRightsInfo {
  rightsTransferred: boolean; // True when student turns 18
  transferDate?: Date;
  parentAccess: boolean;
  studentConsent?: FerpaStudentConsent;
  directoryInfoOptOut: boolean;
  disclosureAuthorizations: DisclosureAuthorization[];
  accessRequests: AccessRequest[];
}

/**
 * Filter interface for student search and querying with educational context and
 * compliance considerations for comprehensive student data management.
 */
export interface StudentFilter {
  gradeLevel?: GradeLevel[];
  status?: StudentStatus[];
  classId?: string;
  academicYear?: string;
  hasSpecialNeeds?: boolean;
  isUnder13?: boolean;
  transportationRequired?: boolean;
  lunchProgram?: boolean;
  searchText?: string; // Name, student ID, etc.
  enrollmentDateRange?: DateRange;
}

/**
 * Bulk operations interface for efficient batch processing of student records with
 * audit tracking and comprehensive bulk operation management.
 */
export interface StudentBulkOperation {
  operationType: BulkOperationType;
  studentIds: string[];
  data: Partial<Student>; // Data to apply in bulk operations
  performedBy: string;
  performedAt: Date;
  reason?: string;
  validateFirst: boolean;
}

/**
 * Validation result interface for student data validation with educational compliance
 * checking and comprehensive validation feedback for data quality.
 */
export interface StudentValidation {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  validationTimestamp: Date;
}

/**
 * Conflict resolution interface for handling sync conflicts in student data with educational
 * context and resolution tracking for data consistency and integrity.
 */
export interface StudentConflictData {
  conflictId: string;
  localStudent: Student;
  remoteStudent: Student;
  conflictType: StudentConflictType;
  conflictingFields: string[];
  resolutionStrategy: ConflictResolutionStrategy;
  detectedAt: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
  requiresManualReview: boolean;
}

/**
 * Main student entity interface extending BaseEntity with comprehensive educational data
 * including personal information, academic records, guardians, medical information, special needs,
 * compliance data, and enrollment lifecycle management for complete student data management.
 */
export interface Student extends BaseEntity {
  // Unique student identifier
  studentId: string;
  
  // Core student information
  personalInfo: PersonalInfo;
  academicInfo: AcademicInfo;
  enrollmentInfo: EnrollmentInfo;
  
  // Related entities
  guardians: Guardian[]; // Maximum of MAX_GUARDIAN_COUNT guardians
  medicalInfo?: MedicalInfo;
  specialNeeds?: SpecialNeedsInfo;
  academicHistory: AcademicHistory[];
  documents: StudentDocument[];
  
  // Compliance and privacy
  isUnder13: boolean; // Calculated based on date of birth for COPPA
  coppaConsent?: CoppaConsentInfo; // Required if isUnder13 is true
  ferpaRights: FerpaRightsInfo;
  
  // Status and lifecycle management
  status: StudentStatus;
  enrollmentDate: Date;
  withdrawalDate?: Date;
  graduationDate?: Date;
}