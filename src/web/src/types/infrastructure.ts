// Infrastructure and Facility Management Types for School Management System PWA
// Comprehensive TypeScript type definitions supporting offline-first operations,
// educational compliance, GPS tracking, photo documentation, and audit trails

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/**
 * Facility condition scale: 1 to 5 (1 = Poor, 2 = Fair, 3 = Good, 4 = Very Good, 5 = Excellent)
 */
export const FACILITY_CONDITION_SCALE = {
  MIN: 1,
  MAX: 5,
  POOR: 1,
  FAIR: 2,
  GOOD: 3,
  VERY_GOOD: 4,
  EXCELLENT: 5
} as const;

/**
 * Maintenance frequency in days
 */
export const MAINTENANCE_FREQUENCY_DAYS = {
  daily: 1,
  weekly: 7,
  monthly: 30,
  quarterly: 90,
  annually: 365
} as const;

/**
 * GPS coordinate precision: 6 decimal places for ~0.1 meter accuracy
 */
export const GPS_COORDINATE_PRECISION = 6;

/**
 * Maximum facility photo size in MB
 */
export const FACILITY_PHOTO_MAX_SIZE_MB = 10;

/**
 * Audit retention period in years
 */
export const AUDIT_RETENTION_YEARS = 7;

/**
 * Maximum facility capacity
 */
export const MAX_FACILITY_CAPACITY = 1000;

// =============================================================================
// BASE TYPES AND SYNC STATUS
// =============================================================================

/**
 * Synchronization status for offline-first operations
 * Localized to avoid circular dependencies with other modules
 */
export type SyncStatus = 'pending' | 'syncing' | 'synced' | 'failed' | 'conflict';

/**
 * Base entity interface for infrastructure entities with common database properties
 * and sync status tracking for offline-first PWA operations
 */
export interface BaseInfrastructureEntity {
  /** Record creation timestamp (Unix timestamp) */
  createdAt: number;
  /** Record last update timestamp (Unix timestamp) */
  updatedAt: number;
  /** Current synchronization status for offline operations */
  syncStatus: SyncStatus;
}

// =============================================================================
// FACILITY TYPES AND ENUMS
// =============================================================================

/**
 * Comprehensive enumeration of educational facility types for complete
 * school infrastructure categorization and management
 */
export enum FacilityType {
  CLASSROOM = 'classroom',
  LABORATORY = 'laboratory',
  LIBRARY = 'library',
  AUDITORIUM = 'auditorium',
  GYMNASIUM = 'gymnasium',
  CAFETERIA = 'cafeteria',
  RESTROOM = 'restroom',
  ADMINISTRATIVE_OFFICE = 'administrative_office',
  TEACHERS_LOUNGE = 'teachers_lounge',
  STORAGE_ROOM = 'storage_room',
  PLAYGROUND = 'playground',
  SPORTS_FIELD = 'sports_field',
  PARKING_LOT = 'parking_lot',
  MEDICAL_ROOM = 'medical_room',
  COMPUTER_LAB = 'computer_lab',
  ART_ROOM = 'art_room',
  MUSIC_ROOM = 'music_room',
  COUNSELOR_OFFICE = 'counselor_office',
  PRINCIPAL_OFFICE = 'principal_office',
  RECEPTION_AREA = 'reception_area',
  CORRIDOR = 'corridor',
  STAIRWAY = 'stairway',
  UTILITY_ROOM = 'utility_room',
  SECURITY_OFFICE = 'security_office',
  OTHER = 'other'
}

/**
 * Standardized facility condition rating scale for infrastructure condition
 * assessments and maintenance planning (1-5 numeric scale)
 */
export enum FacilityCondition {
  POOR = 1,
  FAIR = 2,
  GOOD = 3,
  VERY_GOOD = 4,
  EXCELLENT = 5
}

/**
 * Facility operational status for tracking availability and maintenance scheduling
 */
export enum FacilityStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  UNDER_CONSTRUCTION = 'under_construction',
  UNDER_MAINTENANCE = 'under_maintenance',
  UNDER_RENOVATION = 'under_renovation',
  TEMPORARILY_CLOSED = 'temporarily_closed',
  PERMANENTLY_CLOSED = 'permanently_closed',
  CONDEMNED = 'condemned',
  PENDING_INSPECTION = 'pending_inspection'
}

/**
 * Types of maintenance activities for comprehensive facility maintenance and asset management
 */
export enum MaintenanceType {
  ROUTINE = 'routine',
  PREVENTIVE = 'preventive',
  CORRECTIVE = 'corrective',
  EMERGENCY = 'emergency',
  RENOVATION = 'renovation',
  INSPECTION = 'inspection',
  CLEANING = 'cleaning',
  SAFETY_UPGRADE = 'safety_upgrade',
  ACCESSIBILITY_IMPROVEMENT = 'accessibility_improvement',
  HVAC_MAINTENANCE = 'hvac_maintenance',
  ELECTRICAL_WORK = 'electrical_work',
  PLUMBING_WORK = 'plumbing_work'
}

/**
 * Types of facility inspections for compliance monitoring and safety assurance
 */
export enum InspectionType {
  ROUTINE = 'routine',
  SAFETY = 'safety',
  FIRE_SAFETY = 'fire_safety',
  HEALTH = 'health',
  STRUCTURAL = 'structural',
  ELECTRICAL = 'electrical',
  PLUMBING = 'plumbing',
  HVAC = 'hvac',
  ACCESSIBILITY = 'accessibility',
  ENVIRONMENTAL = 'environmental',
  ANNUAL = 'annual',
  POST_INCIDENT = 'post_incident'
}

/**
 * Photo categories for organizing facility documentation and inspection records
 */
export enum PhotoCategory {
  GENERAL = 'general',
  CONDITION = 'condition',
  DAMAGE = 'damage',
  MAINTENANCE = 'maintenance',
  SAFETY_ISSUE = 'safety_issue',
  BEFORE_WORK = 'before_work',
  AFTER_WORK = 'after_work',
  INSPECTION = 'inspection',
  COMPLIANCE = 'compliance',
  ACCESSIBILITY = 'accessibility'
}

/**
 * Document type classification for organized facility documentation management
 */
export enum DocumentType {
  BLUEPRINT = 'blueprint',
  FLOOR_PLAN = 'floor_plan',
  INSPECTION_REPORT = 'inspection_report',
  MAINTENANCE_MANUAL = 'maintenance_manual',
  SAFETY_CERTIFICATE = 'safety_certificate',
  COMPLIANCE_DOCUMENT = 'compliance_document',
  WARRANTY = 'warranty',
  PERMIT = 'permit',
  CONTRACT = 'contract',
  INVOICE = 'invoice',
  OTHER = 'other'
}

/**
 * Audit action types for comprehensive facility transaction tracking and compliance
 */
export enum AuditAction {
  CREATED = 'created',
  UPDATED = 'updated',
  DELETED = 'deleted',
  CONDITION_ASSESSED = 'condition_assessed',
  MAINTENANCE_SCHEDULED = 'maintenance_scheduled',
  MAINTENANCE_COMPLETED = 'maintenance_completed',
  INSPECTION_PERFORMED = 'inspection_performed',
  STATUS_CHANGED = 'status_changed',
  PHOTO_ADDED = 'photo_added',
  DOCUMENT_ADDED = 'document_added',
  LOCATION_UPDATED = 'location_updated',
  ASSIGNMENT_CHANGED = 'assignment_changed'
}

/**
 * Facility system types for detailed component condition tracking and maintenance scheduling
 */
export enum FacilitySystem {
  ELECTRICAL = 'electrical',
  PLUMBING = 'plumbing',
  HVAC = 'hvac',
  LIGHTING = 'lighting',
  FIRE_SAFETY = 'fire_safety',
  SECURITY = 'security',
  COMMUNICATIONS = 'communications',
  STRUCTURAL = 'structural',
  ROOFING = 'roofing',
  FLOORING = 'flooring',
  WINDOWS = 'windows',
  DOORS = 'doors',
  ACCESSIBILITY = 'accessibility'
}

/**
 * Maintenance priority levels for resource allocation and scheduling
 */
export enum MaintenancePriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  URGENT = 'urgent',
  EMERGENCY = 'emergency'
}

/**
 * Assessment priority levels for condition evaluation scheduling
 */
export enum AssessmentPriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  CRITICAL = 'critical'
}

/**
 * Maintenance status for workflow tracking and scheduling management
 */
export enum MaintenanceStatus {
  SCHEDULED = 'scheduled',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  ON_HOLD = 'on_hold',
  OVERDUE = 'overdue',
  REQUIRES_APPROVAL = 'requires_approval'
}

/**
 * Inspection status enumeration for compliance tracking and certification
 */
export enum InspectionStatus {
  PASSED = 'passed',
  FAILED = 'failed',
  CONDITIONAL = 'conditional',
  REQUIRES_FOLLOW_UP = 'requires_follow_up',
  NOT_APPLICABLE = 'not_applicable'
}

// =============================================================================
// LOCATION AND GPS INTERFACES
// =============================================================================

/**
 * Facility address information for location identification and emergency response
 */
export interface FacilityAddress {
  /** Street address including number and street name */
  street: string;
  /** City name */
  city: string;
  /** State or province */
  state: string;
  /** Postal/ZIP code */
  zipCode: string;
  /** Country name */
  country: string;
  /** Regional subdivision (optional) */
  region: string | null;
}

/**
 * GPS coordinate data for precise facility location tracking with accuracy metadata
 * Supports 6 decimal places for ~0.1 meter accuracy
 */
export interface GPSCoordinates {
  /** Latitude coordinate (decimal degrees) */
  latitude: number;
  /** Longitude coordinate (decimal degrees) */
  longitude: number;
  /** Altitude in meters (optional) */
  altitude: number | null;
  /** GPS accuracy in meters (optional) */
  accuracy: number | null;
  /** Timestamp when coordinates were recorded */
  timestamp: number;
  /** Source of GPS data */
  source: 'gps' | 'network' | 'manual';
}

/**
 * Hierarchical location information for facility tracking with GPS precision
 * and verification timestamp for location accuracy
 */
export interface FacilityLocation {
  /** Building identifier or name */
  building: string;
  /** Floor level or designation (optional) */
  floor: string | null;
  /** Wing or section of building (optional) */
  wing: string | null;
  /** Room number or designation (optional) */
  room: string | null;
  /** Complete facility address */
  address: FacilityAddress;
  /** Precise GPS coordinates */
  gpsCoordinates: GPSCoordinates;
  /** Location description or additional context (optional) */
  description: string | null;
  /** Nearby landmarks for navigation assistance */
  landmarks: string[];
  /** Timestamp when location was last verified */
  lastVerified: number;
}

// =============================================================================
// FACILITY SPECIFICATIONS AND MEASUREMENTS
// =============================================================================

/**
 * Facility area measurement with standardized units
 */
export interface FacilityArea {
  /** Numeric area value */
  value: number;
  /** Unit of measurement */
  unit: 'sqft' | 'sqm' | 'acres';
}

/**
 * Facility dimensions for space planning and capacity management
 */
export interface FacilityDimensions {
  /** Length measurement */
  length: number;
  /** Width measurement */
  width: number;
  /** Height measurement (optional) */
  height: number | null;
  /** Unit of measurement */
  unit: 'ft' | 'm';
}

/**
 * Detailed technical specifications for facilities including physical properties
 * and construction details for comprehensive facility management
 */
export interface FacilitySpecifications {
  /** Total facility area (optional) */
  area: FacilityArea | null;
  /** Facility dimensions (optional) */
  dimensions: FacilityDimensions | null;
  /** Ceiling height in specified units (optional) */
  ceilingHeight: number | null;
  /** Year of construction (optional) */
  yearBuilt: number | null;
  /** Primary construction material (optional) */
  constructionMaterial: string | null;
  /** Roof type and material (optional) */
  roofType: string | null;
  /** Floor type and material (optional) */
  floorType: string | null;
  /** Wall construction type (optional) */
  wallType: string | null;
  /** Insulation type and rating (optional) */
  insulation: string | null;
  /** Ventilation system description (optional) */
  ventilation: string | null;
  /** Natural lighting availability */
  naturalLighting: boolean;
  /** Acoustic properties description (optional) */
  acoustics: string | null;
  /** Additional custom specifications */
  specifications: Record<string, any>;
}

/**
 * Facility capacity information for occupancy management and safety compliance
 * Supports different capacity types and current occupancy tracking
 */
export interface FacilityCapacity {
  /** Maximum legal occupancy limit */
  maxOccupancy: number;
  /** Standard operating capacity */
  standardCapacity: number;
  /** Current number of occupants */
  currentOccupancy: number;
  /** Type of capacity measurement */
  capacityType: 'seated' | 'standing' | 'mixed';
  /** Timestamp when occupancy was last updated */
  lastUpdated: number;
  /** Additional capacity notes (optional) */
  notes: string | null;
}

// =============================================================================
// CONDITION ASSESSMENT INTERFACES
// =============================================================================

/**
 * Individual system condition tracking within facilities for detailed maintenance planning
 */
export interface SystemCondition {
  /** Type of facility system being assessed */
  systemType: FacilitySystem;
  /** Current condition rating */
  condition: FacilityCondition;
  /** Assessment notes (optional) */
  notes: string | null;
  /** Timestamp of last maintenance (optional) */
  lastMaintenance: number | null;
  /** Scheduled next maintenance timestamp (optional) */
  nextMaintenance: number | null;
}

/**
 * Individual condition issues for detailed facility maintenance and safety tracking
 */
export interface ConditionIssue {
  /** Unique identifier for the issue */
  issueId: string;
  /** Detailed description of the issue */
  description: string;
  /** Affected facility system */
  systemType: FacilitySystem;
  /** Severity level of the issue */
  severity: 'minor' | 'moderate' | 'major' | 'critical';
  /** Whether issue poses safety risk */
  safetyRisk: boolean;
  /** Whether issue affects facility usability */
  affectsUsability: boolean;
  /** Timestamp when issue was reported */
  reportedAt: number;
  /** User who reported the issue */
  reportedBy: string;
  /** Timestamp when issue was resolved (optional) */
  resolvedAt: number | null;
  /** Resolution description (optional) */
  resolution: string | null;
  /** Photo documentation of the issue */
  photos: string[];
  /** Estimated cost to resolve (optional) */
  estimatedCost: number | null;
}

/**
 * Maintenance recommendations from condition assessments for proactive facility management
 */
export interface MaintenanceRecommendation {
  /** Unique identifier for the recommendation */
  recommendationId: string;
  /** Detailed description of recommended action */
  description: string;
  /** Affected facility system */
  systemType: FacilitySystem;
  /** Type of maintenance recommended */
  maintenanceType: MaintenanceType;
  /** Priority level for scheduling */
  priority: MaintenancePriority;
  /** Estimated cost (optional) */
  estimatedCost: number | null;
  /** Estimated duration in hours (optional) */
  estimatedDuration: number | null;
  /** Suggested completion date (optional) */
  suggestedDate: number | null;
  /** Whether specialist is required */
  requiresSpecialist: boolean;
  /** Type of specialist needed (optional) */
  specialistType: string | null;
  /** Additional notes (optional) */
  notes: string | null;
}

/**
 * Compliance status tracking for regulatory requirements and certification management
 */
export interface ComplianceStatus {
  /** Type of regulation or compliance requirement */
  regulationType: string;
  /** Current compliance status */
  status: InspectionStatus;
  /** Timestamp of last compliance check */
  lastCheck: number;
  /** Next scheduled compliance check (optional) */
  nextCheck: number | null;
  /** Compliance certificate number (optional) */
  certificateNumber: string | null;
  /** Certificate expiry date (optional) */
  expiryDate: number | null;
  /** Additional compliance notes (optional) */
  notes: string | null;
}

/**
 * Comprehensive condition assessment data for facility lifecycle management
 * and maintenance planning with compliance tracking
 */
export interface ConditionAssessment extends BaseInfrastructureEntity {
  /** Unique identifier for the assessment */
  assessmentId: string;
  /** Associated facility identifier */
  facilityId: string;
  /** Overall facility condition rating */
  overallCondition: FacilityCondition;
  /** Assessment date timestamp */
  assessmentDate: number;
  /** User who performed the assessment */
  assessedBy: string;
  /** Role/title of the assessor */
  assessorRole: string;
  /** Individual system condition assessments */
  systemConditions: SystemCondition[];
  /** Identified issues requiring attention */
  issues: ConditionIssue[];
  /** Maintenance recommendations */
  recommendations: MaintenanceRecommendation[];
  /** Photo documentation references */
  photos: string[];
  /** Assessment notes (optional) */
  notes: string | null;
  /** Next assessment due date (optional) */
  nextAssessmentDue: number | null;
  /** Estimated total cost for recommendations (optional) */
  estimatedCost: number | null;
  /** Assessment priority level */
  priority: AssessmentPriority;
  /** Compliance status for various requirements */
  compliance: ComplianceStatus[];
}

// =============================================================================
// MAINTENANCE INTERFACES
// =============================================================================

/**
 * Contractor information for external maintenance and construction work tracking
 */
export interface ContractorInfo {
  /** Unique contractor identifier */
  contractorId: string;
  /** Contractor company name */
  name: string;
  /** Primary contact information */
  contact: ContractorContact;
  /** Areas of specialization */
  specialization: string[];
  /** License number (optional) */
  licenseNumber: string | null;
  /** Insurance information (optional) */
  insuranceInfo: string | null;
  /** Performance rating (optional) */
  rating: number | null;
}

/**
 * Contractor contact information for maintenance coordination and emergency response
 */
export interface ContractorContact {
  /** Primary contact person */
  primaryContact: string;
  /** Email address */
  email: string;
  /** Primary phone number */
  phone: string;
  /** Emergency contact number (optional) */
  emergencyPhone: string | null;
  /** Business address */
  address: string;
}

/**
 * Detailed maintenance cost breakdown for budget tracking and financial management
 */
export interface MaintenanceCost {
  /** Labor cost component */
  laborCost: number;
  /** Materials cost component */
  materialCost: number;
  /** Equipment cost component (optional) */
  equipmentCost: number | null;
  /** External contractor cost (optional) */
  contractorCost: number | null;
  /** Total cost of maintenance */
  totalCost: number;
  /** Currency code */
  currency: string;
  /** Budget category (optional) */
  budgetCategory: string | null;
  /** Funding source (optional) */
  fundingSource: string | null;
}

/**
 * Parts used in maintenance activities for cost tracking and inventory management
 */
export interface MaintenancePart {
  /** Part name/description */
  partName: string;
  /** Manufacturer part number (optional) */
  partNumber: string | null;
  /** Part manufacturer (optional) */
  manufacturer: string | null;
  /** Quantity used */
  quantity: number;
  /** Unit cost (optional) */
  unitCost: number | null;
  /** Total cost for quantity (optional) */
  totalCost: number | null;
  /** Parts supplier (optional) */
  supplier: string | null;
  /** Warranty period in days (optional) */
  warrantyPeriod: number | null;
}

/**
 * Warranty information for maintenance work and parts replacement tracking
 */
export interface WarrantyInfo {
  /** Whether warranty applies */
  hasWarranty: boolean;
  /** Warranty period duration (optional) */
  warrantyPeriod: number | null;
  /** Warranty time unit */
  warrantyUnit: 'days' | 'months' | 'years';
  /** Warranty expiration timestamp (optional) */
  warrantyExpiry: number | null;
  /** Warranty provider (optional) */
  warrantyProvider: string | null;
  /** Warranty terms description (optional) */
  warrantyTerms: string | null;
  /** Warranty documentation reference (optional) */
  warrantyDocument: string | null;
}

/**
 * Comprehensive maintenance record for facility management with cost tracking,
 * condition improvement, and warranty information
 */
export interface MaintenanceRecord extends BaseInfrastructureEntity {
  /** Unique maintenance record identifier */
  maintenanceId: string;
  /** Associated facility identifier */
  facilityId: string;
  /** Associated work order identifier (optional) */
  workOrderId: string | null;
  /** Type of maintenance performed */
  type: MaintenanceType;
  /** Specific system maintained (optional) */
  systemType: FacilitySystem | null;
  /** Maintenance title/summary */
  title: string;
  /** Detailed description of work performed */
  description: string;
  /** Maintenance priority level */
  priority: MaintenancePriority;
  /** Scheduled start date (optional) */
  scheduledDate: number | null;
  /** Actual start date (optional) */
  startedDate: number | null;
  /** Completion date (optional) */
  completedDate: number | null;
  /** Current maintenance status */
  status: MaintenanceStatus;
  /** Assigned maintenance personnel (optional) */
  assignedTo: string | null;
  /** Person who performed the work (optional) */
  performedBy: string | null;
  /** External contractor information (optional) */
  contractor: ContractorInfo | null;
  /** Maintenance cost breakdown (optional) */
  cost: MaintenanceCost | null;
  /** Parts used in maintenance */
  partsUsed: MaintenancePart[];
  /** Facility condition before maintenance (optional) */
  conditionBefore: FacilityCondition | null;
  /** Facility condition after maintenance (optional) */
  conditionAfter: FacilityCondition | null;
  /** Photo documentation references */
  photos: string[];
  /** Document references */
  documents: string[];
  /** Maintenance notes (optional) */
  notes: string | null;
  /** Whether follow-up is required */
  followUpRequired: boolean;
  /** Follow-up date (optional) */
  followUpDate: number | null;
  /** Next scheduled maintenance date (optional) */
  nextMaintenanceDate: number | null;
  /** Warranty information (optional) */
  warrantyInfo: WarrantyInfo | null;
}

// =============================================================================
// INSPECTION INTERFACES
// =============================================================================

/**
 * Inspector information for compliance verification and certification tracking
 */
export interface InspectorInfo {
  /** Unique inspector identifier */
  inspectorId: string;
  /** Inspector full name */
  name: string;
  /** Inspector organization */
  organization: string;
  /** Professional certification (optional) */
  certification: string | null;
  /** License number (optional) */
  licenseNumber: string | null;
  /** Contact information */
  contact: InspectorContact;
  /** Areas of specialization */
  specializations: string[];
}

/**
 * Inspector contact information for follow-up and verification communications
 */
export interface InspectorContact {
  /** Email address */
  email: string;
  /** Phone number */
  phone: string;
  /** Business address (optional) */
  address: string | null;
}

/**
 * Individual system inspection results for detailed compliance tracking
 */
export interface InspectionResult {
  /** System being inspected */
  systemType: FacilitySystem;
  /** Inspection result status */
  status: InspectionStatus;
  /** Numeric score (optional) */
  score: number | null;
  /** Maximum possible score (optional) */
  maxScore: number | null;
  /** Inspection notes (optional) */
  notes: string | null;
  /** Photo documentation */
  photos: string[];
}

/**
 * Inspection violations for compliance tracking and correction management
 */
export interface Violation {
  /** Unique violation identifier */
  violationId: string;
  /** Violation code or reference */
  code: string;
  /** Violation description */
  description: string;
  /** Severity level */
  severity: 'minor' | 'major' | 'critical';
  /** Affected system */
  systemType: FacilitySystem;
  /** Whether correction is required */
  correctionRequired: boolean;
  /** Correction deadline (optional) */
  correctionDeadline: number | null;
  /** Date when corrected (optional) */
  correctedDate: number | null;
  /** Photo documentation */
  photos: string[];
  /** Monetary fine amount (optional) */
  fine: number | null;
}

/**
 * Comprehensive inspection record for compliance monitoring and safety assurance
 * with certification tracking
 */
export interface InspectionRecord extends BaseInfrastructureEntity {
  /** Unique inspection identifier */
  inspectionId: string;
  /** Associated facility identifier */
  facilityId: string;
  /** Type of inspection performed */
  type: InspectionType;
  /** Inspection title/summary */
  title: string;
  /** Inspection description (optional) */
  description: string | null;
  /** Date inspection was performed */
  inspectionDate: number;
  /** Inspector information */
  inspector: InspectorInfo;
  /** Individual inspection results */
  results: InspectionResult[];
  /** Overall inspection status */
  overallStatus: InspectionStatus;
  /** Compliance status tracking */
  compliance: ComplianceStatus[];
  /** Violations found during inspection */
  violations: Violation[];
  /** Inspector recommendations */
  recommendations: string[];
  /** Photo documentation references */
  photos: string[];
  /** Document references */
  documents: string[];
  /** Next scheduled inspection date (optional) */
  nextInspectionDate: number | null;
  /** Whether certificate was issued */
  certificateIssued: boolean;
  /** Certificate number (optional) */
  certificateNumber: string | null;
  /** Certificate validity period (optional) */
  validUntil: number | null;
  /** Inspection notes (optional) */
  notes: string | null;
}

// =============================================================================
// SAFETY AND ACCESSIBILITY INTERFACES
// =============================================================================

/**
 * Emergency exit information for safety compliance and emergency planning
 */
export interface EmergencyExit {
  /** Unique exit identifier */
  exitId: string;
  /** Exit location description */
  location: string;
  /** Exit width in meters */
  width: number;
  /** Whether exit is operational */
  isOperational: boolean;
  /** Last inspection timestamp */
  lastInspected: number;
  /** Inspection notes (optional) */
  notes: string | null;
}

/**
 * Safety equipment tracking for maintenance and compliance monitoring
 */
export interface SafetyEquipment {
  /** Unique equipment identifier */
  equipmentId: string;
  /** Equipment type */
  type: string;
  /** Equipment location */
  location: string;
  /** Installation date */
  installDate: number;
  /** Last inspection timestamp */
  lastInspected: number;
  /** Next scheduled inspection */
  nextInspection: number;
  /** Current operational status */
  status: 'operational' | 'needs_service' | 'out_of_order';
  /** Equipment notes (optional) */
  notes: string | null;
}

/**
 * Security equipment tracking for facility protection and monitoring
 */
export interface SecurityEquipment {
  /** Unique equipment identifier */
  equipmentId: string;
  /** Equipment type */
  type: string;
  /** Equipment location */
  location: string;
  /** Equipment model (optional) */
  model: string | null;
  /** Installation date */
  installDate: number;
  /** Current operational status */
  status: 'active' | 'inactive' | 'maintenance';
  /** Last maintenance date (optional) */
  lastMaintenance: number | null;
  /** Coverage area description (optional) */
  coverage: string | null;
}

/**
 * Hazardous area identification for safety management and risk mitigation
 */
export interface HazardousArea {
  /** Unique area identifier */
  areaId: string;
  /** Area location */
  location: string;
  /** Type of hazard */
  hazardType: string;
  /** Risk level assessment */
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  /** Access restrictions */
  accessRestrictions: string[];
  /** Required safety equipment */
  safetyEquipment: string[];
  /** Emergency procedures */
  emergencyProcedures: string[];
  /** Last risk assessment date */
  lastAssessment: number;
}

/**
 * Comprehensive safety information for emergency response and compliance requirements
 */
export interface SafetyInformation {
  /** Emergency exits in facility */
  emergencyExits: EmergencyExit[];
  /** Fire extinguishers and locations */
  fireExtinguishers: SafetyEquipment[];
  /** First aid kits and locations */
  firstAidKits: SafetyEquipment[];
  /** Smoke detectors and status */
  smokDetectors: SafetyEquipment[];
  /** Whether sprinkler system is present */
  sprinklerSystem: boolean;
  /** Security cameras and coverage */
  securityCameras: SecurityEquipment[];
  /** Alarm systems */
  alarmSystems: SecurityEquipment[];
  /** Hazardous areas requiring special attention */
  hazardousAreas: HazardousArea[];
  /** Safety protocols documentation */
  safetyProtocols: string[];
  /** Last safety inspection timestamp (optional) */
  lastSafetyInspection: number | null;
}

/**
 * Visual accessibility aid tracking for compliance and maintenance
 */
export interface VisualAid {
  /** Type of visual aid */
  type: string;
  /** Location of aid */
  location: string;
  /** Description of aid */
  description: string;
  /** Installation date */
  installDate: number;
  /** Current operational status */
  status: 'operational' | 'needs_service' | 'out_of_order';
}

/**
 * Hearing accessibility aid tracking for compliance and maintenance
 */
export interface HearingAid {
  /** Type of hearing aid */
  type: string;
  /** Location of aid */
  location: string;
  /** Description of aid */
  description: string;
  /** Installation date */
  installDate: number;
  /** Current operational status */
  status: 'operational' | 'needs_service' | 'out_of_order';
}

/**
 * Accessibility features tracking for ADA compliance and inclusive education support
 */
export interface AccessibilityFeatures {
  /** Whether facility is wheelchair accessible */
  wheelchairAccessible: boolean;
  /** Ramp access availability */
  rampAccess: boolean;
  /** Elevator access availability */
  elevatorAccess: boolean;
  /** Accessible restroom availability */
  accessibleRestrooms: boolean;
  /** Accessible parking availability */
  accessibleParking: boolean;
  /** Visual aids for visually impaired */
  visualAids: VisualAid[];
  /** Hearing aids for hearing impaired */
  hearingAids: HearingAid[];
  /** Braille signage availability */
  brailleSignage: boolean;
  /** Audio announcement system */
  audioAnnouncements: boolean;
  /** Last accessibility audit timestamp (optional) */
  lastAccessibilityAudit: number | null;
  /** ADA compliance level (optional) */
  complianceLevel: string | null;
}

// =============================================================================
// UTILITY SERVICES INTERFACES
// =============================================================================

/**
 * Individual utility connection information for operations and emergency response
 */
export interface UtilityConnection {
  /** Utility service provider */
  provider: string;
  /** Account number (optional) */
  accountNumber: string | null;
  /** Utility meter number (optional) */
  meterNumber: string | null;
  /** Service capacity (optional) */
  capacity: string | null;
  /** Installation date (optional) */
  installDate: number | null;
  /** Last inspection date (optional) */
  lastInspection: number | null;
  /** Current connection status */
  status: 'connected' | 'disconnected' | 'maintenance';
  /** Emergency shutoff location (optional) */
  emergencyShutoff: string | null;
}

/**
 * HVAC system information for maintenance scheduling and energy management
 */
export interface HVACSystem {
  /** HVAC system type */
  systemType: string;
  /** Manufacturer brand (optional) */
  brand: string | null;
  /** System model (optional) */
  model: string | null;
  /** Installation date */
  installDate: number;
  /** System capacity (optional) */
  capacity: string | null;
  /** Energy efficiency rating (optional) */
  energyRating: string | null;
  /** Last maintenance date (optional) */
  lastMaintenance: number | null;
  /** Maintenance schedule description (optional) */
  maintenanceSchedule: string | null;
  /** Last filter change date (optional) */
  filterChangeDate: number | null;
  /** Warranty expiry date (optional) */
  warrantyExpiry: number | null;
}

/**
 * Backup power system information for emergency preparedness and maintenance
 */
export interface BackupPower {
  /** Type of backup power system */
  type: 'generator' | 'battery' | 'ups' | 'solar';
  /** System capacity */
  capacity: string;
  /** Fuel type (optional) */
  fuelType: string | null;
  /** Runtime duration (optional) */
  runtime: string | null;
  /** Installation date */
  installDate: number;
  /** Last test date (optional) */
  lastTested: number | null;
  /** Testing schedule (optional) */
  testSchedule: string | null;
  /** Current operational status */
  status: 'operational' | 'needs_service' | 'out_of_order';
}

/**
 * Utility service tracking for facility operations and maintenance planning
 */
export interface UtilityServices {
  /** Electrical service connection */
  electricity: UtilityConnection;
  /** Water service connection */
  water: UtilityConnection;
  /** Sewer service connection */
  sewer: UtilityConnection;
  /** Gas service connection (optional) */
  gas: UtilityConnection | null;
  /** Internet service connection (optional) */
  internet: UtilityConnection | null;
  /** Phone service connection (optional) */
  phone: UtilityConnection | null;
  /** HVAC system information (optional) */
  hvac: HVACSystem | null;
  /** Backup power system (optional) */
  backupPower: BackupPower | null;
}

// =============================================================================
// PHOTO AND DOCUMENT MANAGEMENT
// =============================================================================

/**
 * Photo dimensions for display optimization and storage management
 */
export interface PhotoDimensions {
  /** Image width in pixels */
  width: number;
  /** Image height in pixels */
  height: number;
}

/**
 * Device information for photo capture context and quality assessment
 */
export interface DeviceInfo {
  /** Device model */
  model: string;
  /** Operating system */
  operatingSystem: string;
  /** Browser used for capture (optional) */
  browser: string | null;
  /** Camera specifications (optional) */
  cameraSpecs: string | null;
}

/**
 * Photo metadata for file management, compression optimization, and integrity verification
 */
export interface PhotoMetadata {
  /** File size in bytes */
  fileSize: number;
  /** Image dimensions */
  dimensions: PhotoDimensions;
  /** File format (JPEG, PNG, etc.) */
  format: string;
  /** Compression quality percentage (optional) */
  compression: number | null;
  /** Device information (optional) */
  deviceInfo: DeviceInfo | null;
  /** File integrity checksum */
  checksum: string;
}

/**
 * Photo documentation for facility condition tracking, maintenance verification,
 * and visual audit trails with GPS location and metadata
 */
export interface FacilityPhoto {
  /** Unique photo identifier */
  photoId: string;
  /** Original filename */
  filename: string;
  /** Photo URL for access */
  url: string;
  /** Thumbnail URL (optional) */
  thumbnailUrl: string | null;
  /** Photo caption (optional) */
  caption: string | null;
  /** Photo category for organization */
  category: PhotoCategory;
  /** Photo metadata */
  metadata: PhotoMetadata;
  /** User who took the photo */
  takenBy: string;
  /** Timestamp when photo was taken */
  takenAt: number;
  /** GPS location where photo was taken (optional) */
  gpsLocation: GPSCoordinates | null;
  /** Whether photo is public or private */
  isPublic: boolean;
  /** Related inspection ID (optional) */
  relatedInspection: string | null;
  /** Related maintenance ID (optional) */
  relatedMaintenance: string | null;
}

/**
 * Document management for facility blueprints, certificates, manuals, and compliance documentation
 */
export interface FacilityDocument {
  /** Unique document identifier */
  documentId: string;
  /** Original filename */
  filename: string;
  /** Document type classification */
  type: DocumentType;
  /** Document URL for access */
  url: string;
  /** File size in bytes */
  size: number;
  /** User who uploaded document */
  uploadedBy: string;
  /** Upload timestamp */
  uploadedAt: number;
  /** Document description (optional) */
  description: string | null;
  /** Whether document is public or private */
  isPublic: boolean;
  /** Document expiry date (optional) */
  expiryDate: number | null;
  /** Document version (optional) */
  version: string | null;
  /** Related inspection ID (optional) */
  relatedInspection: string | null;
  /** Related maintenance ID (optional) */
  relatedMaintenance: string | null;
}

// =============================================================================
// METADATA AND COMPLIANCE
// =============================================================================

/**
 * Compliance metadata for regulatory requirements and certification tracking
 */
export interface ComplianceMetadata {
  /** List of regulatory requirements */
  regulatoryRequirements: string[];
  /** Active certifications */
  certifications: string[];
  /** Operational restrictions */
  restrictions: string[];
  /** Last compliance check timestamp (optional) */
  lastComplianceCheck: number | null;
  /** Compliance notes (optional) */
  complianceNotes: string | null;
  /** ADA accessibility compliance status */
  accessibilityCompliance: boolean;
  /** Fire code compliance status */
  fireCodeCompliance: boolean;
  /** Health code compliance status */
  healthCodeCompliance: boolean;
}

/**
 * Extended metadata for facility tracking including identification codes,
 * compliance information, and sustainability tracking
 */
export interface FacilityMetadata {
  /** Official building code (optional) */
  buildingCode: string | null;
  /** Construction permit number (optional) */
  permitNumber: string | null;
  /** Zoning classification (optional) */
  zoneClassification: string | null;
  /** Property tax ID (optional) */
  propertyId: string | null;
  /** Architect information (optional) */
  architect: string | null;
  /** Construction contractor (optional) */
  contractor: string | null;
  /** Custom facility fields */
  customFields: Record<string, any>;
  /** Data import source (optional) */
  importSource: string | null;
  /** Last physical inspection timestamp (optional) */
  lastPhysicalInspection: number | null;
  /** Inspection frequency schedule (optional) */
  inspectionFrequency: 'weekly' | 'monthly' | 'quarterly' | 'annually' | null;
  /** Compliance metadata (optional) */
  compliance: ComplianceMetadata | null;
  /** Energy efficiency rating (optional) */
  energyRating: string | null;
  /** Sustainability features */
  sustainabilityFeatures: string[];
}

// =============================================================================
// AUDIT TRAIL INTERFACES
// =============================================================================

/**
 * Detailed field-level changes for comprehensive audit trail and data integrity verification
 */
export interface AuditChanges {
  /** Name of the changed field */
  fieldName: string;
  /** Previous value before change */
  oldValue: any;
  /** New value after change */
  newValue: any;
  /** Type of change operation */
  changeType: 'create' | 'update' | 'delete';
}

/**
 * Related entities in audit trails for comprehensive transaction context and accountability
 */
export interface RelatedEntity {
  /** Type of related entity */
  entityType: 'student' | 'staff' | 'class' | 'supply' | 'maintenance' | 'inspection';
  /** Unique identifier of related entity */
  entityId: string;
  /** Display name of related entity */
  entityName: string;
  /** Relationship description */
  relationship: string;
}

/**
 * Comprehensive audit entry for infrastructure transactions ensuring full accountability
 * and compliance tracking with safety and regulatory impact assessment
 */
export interface InfrastructureAuditEntry {
  /** Unique audit entry identifier */
  auditId: string;
  /** Associated facility identifier */
  facilityId: string;
  /** Type of action performed */
  action: AuditAction;
  /** User ID who performed the action */
  userId: string;
  /** Full name of user who performed the action */
  userName: string;
  /** Role of user who performed the action */
  userRole: string;
  /** Timestamp when action was performed */
  timestamp: number;
  /** Description of the action */
  description: string;
  /** Detailed field changes (optional) */
  changes: AuditChanges | null;
  /** IP address of user (optional) */
  ipAddress: string | null;
  /** Device information (optional) */
  deviceInfo: string | null;
  /** User session identifier */
  sessionId: string;
  /** Related entities affected by action */
  relatedEntities: RelatedEntity[];
  /** Whether action affects compliance */
  complianceImpact: boolean;
  /** Whether action affects safety */
  safetyImpact: boolean;
}

// =============================================================================
// MAIN INFRASTRUCTURE INTERFACE
// =============================================================================

/**
 * Comprehensive infrastructure facility entity for complete educational facility management
 * with condition tracking, maintenance history, and compliance documentation
 */
export interface Infrastructure extends BaseInfrastructureEntity {
  /** Unique facility identifier */
  facilityId: string;
  /** Facility name or designation */
  facilityName: string;
  /** Facility description (optional) */
  description: string | null;
  /** Type of facility */
  facilityType: FacilityType;
  /** Facility code or number (optional) */
  facilityCode: string | null;
  /** Complete location information */
  location: FacilityLocation;
  /** Technical specifications */
  specifications: FacilitySpecifications;
  /** Capacity information (optional) */
  capacity: FacilityCapacity | null;
  /** Current condition rating */
  condition: FacilityCondition;
  /** Latest condition assessment (optional) */
  conditionAssessment: ConditionAssessment | null;
  /** Complete maintenance history */
  maintenanceHistory: MaintenanceRecord[];
  /** Complete inspection history */
  inspectionHistory: InspectionRecord[];
  /** Photo documentation */
  photos: FacilityPhoto[];
  /** Document library */
  documents: FacilityDocument[];
  /** Safety information (optional) */
  safetyInformation: SafetyInformation | null;
  /** Accessibility features (optional) */
  accessibility: AccessibilityFeatures | null;
  /** Utility services */
  utilities: UtilityServices;
  /** Current operational status */
  status: FacilityStatus;
  /** Assigned responsible person (optional) */
  assignedTo: string | null;
  /** Facility tags for categorization */
  tags: string[];
  /** Extended metadata */
  metadata: FacilityMetadata;
  /** Complete audit trail */
  auditTrail: InfrastructureAuditEntry[];
}

// =============================================================================
// FILTER AND SUMMARY INTERFACES
// =============================================================================

/**
 * Capacity range filter for facility search by occupancy requirements
 */
export interface CapacityRange {
  /** Minimum capacity */
  min: number;
  /** Maximum capacity */
  max: number;
}

/**
 * Year range filter for facility search by construction date
 */
export interface YearRange {
  /** Minimum year */
  min: number;
  /** Maximum year */
  max: number;
}

/**
 * Date range filter for facility search by time-based criteria
 */
export interface DateRange {
  /** Start date timestamp */
  startDate: number;
  /** End date timestamp */
  endDate: number;
}

/**
 * Comprehensive filter interface for facility search and management
 * with educational-specific criteria
 */
export interface FacilityFilter {
  /** Filter by facility types */
  facilityTypes: FacilityType[];
  /** Filter by condition ratings */
  conditions: FacilityCondition[];
  /** Filter by operational statuses */
  statuses: FacilityStatus[];
  /** Filter by building names */
  buildings: string[];
  /** Filter by floor levels */
  floors: string[];
  /** Filter by capacity range (optional) */
  capacityRange: CapacityRange | null;
  /** Filter by construction year range (optional) */
  yearBuiltRange: YearRange | null;
  /** Filter by last inspection date range (optional) */
  lastInspectionRange: DateRange | null;
  /** Filter facilities with photos (optional) */
  hasPhotos: boolean | null;
  /** Filter facilities requiring accessibility (optional) */
  accessibilityRequired: boolean | null;
  /** Filter facilities with overdue maintenance (optional) */
  maintenanceOverdue: boolean | null;
  /** Filter by facility tags */
  tags: string[];
}

/**
 * Facility type summary for detailed infrastructure management analytics
 */
export interface FacilityTypeSummary {
  /** Facility type */
  facilityType: FacilityType;
  /** Count of facilities of this type */
  count: number;
  /** Total capacity across all facilities of this type */
  totalCapacity: number;
  /** Average condition rating */
  averageCondition: number;
  /** Utilization rate percentage */
  utilizationRate: number;
}

/**
 * Condition summary for infrastructure health monitoring and planning
 */
export interface ConditionSummary {
  /** Condition rating */
  condition: FacilityCondition;
  /** Number of facilities with this condition */
  count: number;
  /** Percentage of total facilities */
  percentage: number;
}

/**
 * Facility summary statistics for dashboard display and management reporting
 */
export interface FacilitySummary {
  /** Total number of facilities */
  totalFacilities: number;
  /** Summary by facility type */
  facilityTypeSummary: FacilityTypeSummary[];
  /** Summary by condition */
  conditionSummary: ConditionSummary[];
  /** Number of facilities with overdue maintenance */
  maintenanceOverdue: number;
  /** Number of facilities with overdue inspections */
  inspectionOverdue: number;
  /** Total capacity across all facilities */
  totalCapacity: number;
  /** Overall utilization rate percentage */
  utilizationRate: number;
  /** Timestamp when summary was last updated */
  lastUpdated: number;
}