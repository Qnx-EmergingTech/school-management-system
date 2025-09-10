// ===================================================================
// COMPREHENSIVE SUPPLY CHAIN AND INVENTORY MANAGEMENT TYPES
// ===================================================================
// TypeScript type definitions for supply chain and inventory management
// in the School Management System Progressive Web Application (PWA).
// 
// This file implements comprehensive supply lifecycle tracking from receipt
// to disposal, allocation management to students/classes/facilities,
// asset lifecycle monitoring, and audit trail maintenance.
//
// Supports offline-first operations with conflict resolution, photo
// documentation for condition assessment, and educational compliance
// requirements for complete educational resource management.
// ===================================================================

// Global Constants for Supply Management
// Supply condition rating scale (1 = Poor, 2 = Fair, 3 = Good, 4 = Very Good, 5 = Excellent)
export const SUPPLY_CONDITION_SCALE = {
  MIN: 1,
  MAX: 5,
  LABELS: {
    1: 'Poor',
    2: 'Fair', 
    3: 'Good',
    4: 'Very Good',
    5: 'Excellent'
  }
} as const;

// Business Constants
export const ALLOCATION_RETENTION_DAYS = 1095; // 3 years retention for allocation records
export const PHOTO_MAX_SIZE_MB = 10; // Maximum photo size in megabytes
export const AUDIT_RETENTION_YEARS = 7; // 7 years audit trail retention for compliance
export const MAX_ALLOCATION_QUANTITY = 1000; // Maximum quantity per single allocation
export const SUPPLY_ID_PREFIX = 'SUP'; // Unique identifier prefix for supplies
export const ALLOCATION_ID_PREFIX = 'ALLOC'; // Unique identifier prefix for allocations

// ===================================================================
// CORE SYNCHRONIZATION AND BASE TYPES
// ===================================================================

/**
 * Synchronization status tracking for offline-first operations
 * Localized to avoid circular dependencies with other system modules
 */
export type SyncStatus = 'pending' | 'syncing' | 'synced' | 'failed' | 'conflict';

/**
 * Base entity interface for supply entities with common database properties
 * Provides standardized timestamp tracking and sync status for all supply entities
 */
export interface BaseSupplyEntity {
  /** Record creation timestamp in Unix milliseconds */
  createdAt: number;
  
  /** Last modification timestamp in Unix milliseconds */
  updatedAt: number;
  
  /** Current synchronization status for offline-first operations */
  syncStatus: SyncStatus;
}

// ===================================================================
// SUPPLY CATEGORIZATION AND STATUS ENUMS
// ===================================================================

/**
 * Comprehensive enumeration of educational supply categories
 * Covers all major resource types found in educational institutions
 */
export enum SupplyCategory {
  CLASSROOM_SUPPLIES = 'classroom_supplies',
  TEXTBOOKS = 'textbooks',
  TECHNOLOGY_EQUIPMENT = 'technology_equipment',
  LABORATORY_EQUIPMENT = 'laboratory_equipment',
  SPORTS_EQUIPMENT = 'sports_equipment',
  ART_SUPPLIES = 'art_supplies',
  MUSIC_INSTRUMENTS = 'music_instruments',
  FURNITURE = 'furniture',
  CLEANING_SUPPLIES = 'cleaning_supplies',
  MAINTENANCE_SUPPLIES = 'maintenance_supplies',
  SAFETY_EQUIPMENT = 'safety_equipment',
  MEDICAL_SUPPLIES = 'medical_supplies',
  OFFICE_SUPPLIES = 'office_supplies',
  FOOD_SERVICE = 'food_service',
  TRANSPORTATION = 'transportation',
  OTHER = 'other'
}

/**
 * Standardized supply condition rating scale (1-5)
 * Used for asset condition assessments and lifecycle management
 */
export enum ConditionStatus {
  POOR = 1,
  FAIR = 2,
  GOOD = 3,
  VERY_GOOD = 4,
  EXCELLENT = 5
}

/**
 * Supply availability status for inventory management
 * Tracks current state and availability for allocation
 */
export enum SupplyStatus {
  AVAILABLE = 'available',
  ALLOCATED = 'allocated',
  IN_USE = 'in_use',
  UNDER_MAINTENANCE = 'under_maintenance',
  DAMAGED = 'damaged',
  LOST = 'lost',
  STOLEN = 'stolen',
  DISPOSED = 'disposed',
  RESERVED = 'reserved',
  OUT_OF_STOCK = 'out_of_stock'
}

/**
 * Allocation status for tracking supply distribution lifecycle
 * Manages the complete allocation workflow from request to return
 */
export enum AllocationStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  ALLOCATED = 'allocated',
  RETURNED = 'returned',
  OVERDUE = 'overdue',
  LOST = 'lost',
  DAMAGED = 'damaged'
}

/**
 * Types of supply allocations for different educational entities
 * Supports various allocation scenarios and use cases
 */
export enum AllocationType {
  STUDENT = 'student',
  CLASS = 'class',
  TEACHER = 'teacher',
  FACILITY = 'facility',
  DEPARTMENT = 'department',
  EVENT = 'event',
  TEMPORARY = 'temporary',
  PERMANENT = 'permanent'
}

/**
 * Audit action types for comprehensive transaction tracking
 * Ensures complete accountability and compliance documentation
 */
export enum AuditAction {
  CREATED = 'created',
  UPDATED = 'updated',
  DELETED = 'deleted',
  ALLOCATED = 'allocated',
  RETURNED = 'returned',
  CONDITION_ASSESSED = 'condition_assessed',
  MAINTENANCE_PERFORMED = 'maintenance_performed',
  STATUS_CHANGED = 'status_changed',
  LOCATION_CHANGED = 'location_changed',
  PHOTO_ADDED = 'photo_added',
  DOCUMENT_ADDED = 'document_added',
  DISPOSED = 'disposed'
}

// ===================================================================
// SUPPLY QUANTITY AND LOCATION MANAGEMENT
// ===================================================================

/**
 * Supply quantity tracking with availability and reorder management
 * Provides comprehensive inventory control with automated reorder points
 */
export interface SupplyQuantity {
  /** Current available quantity for allocation */
  available: number;
  
  /** Currently allocated quantity to various entities */
  allocated: number;
  
  /** Total quantity owned (available + allocated + unavailable) */
  total: number;
  
  /** Minimum stock level threshold for reorder alerts */
  minimum: number | null;
  
  /** Maximum stock level for storage capacity planning */
  maximum: number | null;
  
  /** Automated reorder point trigger level */
  reorderPoint: number | null;
  
  /** Timestamp of last quantity update in Unix milliseconds */
  lastUpdated: number;
}

/**
 * GPS coordinate data for precise supply location tracking
 * Includes accuracy metadata and source information for reliability
 */
export interface GPSCoordinates {
  /** Latitude coordinate in decimal degrees */
  latitude: number;
  
  /** Longitude coordinate in decimal degrees */
  longitude: number;
  
  /** Altitude in meters above sea level */
  altitude: number | null;
  
  /** GPS accuracy radius in meters */
  accuracy: number | null;
  
  /** Timestamp when coordinates were captured */
  timestamp: number;
  
  /** Source of GPS coordinates for quality assessment */
  source: 'gps' | 'network' | 'manual';
}

/**
 * Hierarchical location information with GPS precision
 * Provides flexible location tracking from facility level to specific shelf
 */
export interface SupplyLocation {
  /** Facility identifier for integration with facility management */
  facilityId: string | null;
  
  /** Building name or identifier */
  building: string;
  
  /** Floor designation within the building */
  floor: string | null;
  
  /** Room number or identifier */
  room: string | null;
  
  /** Specific shelf or storage location */
  shelf: string | null;
  
  /** Human-readable location description */
  description: string | null;
  
  /** Precise GPS coordinates for exact location tracking */
  gpsCoordinates: GPSCoordinates | null;
  
  /** Timestamp of last location verification */
  lastVerified: number;
}

// ===================================================================
// ALLOCATION AND RESPONSIBILITY MANAGEMENT
// ===================================================================

/**
 * Contact information for allocation recipients and responsible parties
 * Ensures proper communication channels for supply accountability
 */
export interface ContactInfo {
  /** Primary contact person name */
  primaryContact: string;
  
  /** Email address for digital communications */
  email: string | null;
  
  /** Phone number for direct contact */
  phone: string | null;
  
  /** Emergency contact information */
  emergencyContact: string | null;
}

/**
 * Responsibility and liability information for allocation accountability
 * Manages asset protection and liability agreements
 */
export interface ResponsibilityInfo {
  /** Name of person responsible for allocated supplies */
  responsiblePerson: string;
  
  /** Role or title of responsible person */
  responsibleRole: string;
  
  /** Monetary liability amount for loss or damage */
  liabilityAmount: number | null;
  
  /** Whether items are covered by insurance */
  insuranceCoverage: boolean;
  
  /** Whether responsibility agreement has been signed */
  signedAgreement: boolean;
  
  /** Date when agreement was signed */
  agreementDate: number | null;
}

/**
 * Allocation target information with contact and responsibility details
 * Comprehensive recipient tracking for supply distribution
 */
export interface AllocationTarget {
  /** Unique identifier for the entity receiving supplies */
  entityId: string;
  
  /** Type of entity (student, class, staff, facility, department) */
  entityType: 'student' | 'class' | 'staff' | 'facility' | 'department';
  
  /** Human-readable name of the entity */
  entityName: string;
  
  /** Contact information for the entity or responsible party */
  contactInfo: ContactInfo | null;
  
  /** Responsibility and liability information */
  responsibility: ResponsibilityInfo | null;
}

/**
 * Extended metadata for allocation tracking
 * Includes priority, cost allocation, and project management details
 */
export interface AllocationMetadata {
  /** Priority level for allocation processing */
  priority: 'low' | 'normal' | 'high' | 'urgent';
  
  /** Categorization tags for allocation */
  tags: string[];
  
  /** Custom fields for additional metadata */
  customFields: Record<string, any>;
  
  /** Cost associated with allocation */
  cost: number | null;
  
  /** Budget code for financial tracking */
  budgetCode: string | null;
  
  /** Project code for project-based allocations */
  projectCode: string | null;
}

/**
 * Comprehensive allocation record for supply distribution tracking
 * Manages complete allocation workflow with approval and return processes
 */
export interface AllocationRecord extends BaseSupplyEntity {
  /** Unique allocation identifier */
  allocationId: string;
  
  /** Reference to the allocated supply */
  supplyId: string;
  
  /** Type of allocation (student, class, etc.) */
  allocationType: AllocationType;
  
  /** Target entity receiving the allocation */
  allocatedTo: AllocationTarget;
  
  /** Quantity of supplies allocated */
  quantity: number;
  
  /** Purpose or reason for allocation */
  purpose: string;
  
  /** Current status of the allocation */
  status: AllocationStatus;
  
  /** User who created the allocation */
  allocatedBy: string;
  
  /** Date when allocation was made */
  allocationDate: number;
  
  /** Expected return date for temporary allocations */
  expectedReturnDate: number | null;
  
  /** Actual return date when supplies are returned */
  actualReturnDate: number | null;
  
  /** Condition of supplies upon return */
  returnCondition: ConditionStatus | null;
  
  /** User who approved the allocation */
  approvedBy: string | null;
  
  /** Date when allocation was approved */
  approvalDate: number | null;
  
  /** Additional notes or comments */
  notes: string | null;
  
  /** Photos documenting the allocation */
  photos: string[];
  
  /** Extended metadata for allocation */
  metadata: AllocationMetadata | null;
}

// ===================================================================
// SUPPLIER AND PROCUREMENT MANAGEMENT
// ===================================================================

/**
 * Supplier contact information for vendor communication
 * Maintains comprehensive supplier communication channels
 */
export interface SupplierContact {
  /** Primary contact person at supplier */
  primaryContact: string;
  
  /** Business email address */
  email: string;
  
  /** Business phone number */
  phone: string;
  
  /** Emergency contact number */
  emergencyPhone: string | null;
  
  /** Supplier website URL */
  website: string | null;
}

/**
 * Supplier address information for shipping and invoicing
 * Complete address details for vendor management
 */
export interface SupplierAddress {
  /** Street address */
  street: string;
  
  /** City name */
  city: string;
  
  /** State or province */
  state: string;
  
  /** ZIP or postal code */
  zipCode: string;
  
  /** Country name */
  country: string;
  
  /** Regional designation */
  region: string | null;
}

/**
 * Warranty information for supply lifecycle management
 * Tracks warranty coverage and terms for cost optimization
 */
export interface WarrantyInfo {
  /** Whether item has warranty coverage */
  hasWarranty: boolean;
  
  /** Warranty period duration */
  warrantyPeriod: number | null;
  
  /** Unit of warranty period (days, months, years) */
  warrantyUnit: 'days' | 'months' | 'years';
  
  /** Warranty expiration timestamp */
  warrantyExpiry: number | null;
  
  /** Company or entity providing warranty */
  warrantyProvider: string | null;
  
  /** Warranty terms and conditions */
  warrantyTerms: string | null;
  
  /** Reference to warranty document */
  warrantyDocument: string | null;
}

/**
 * Supplier information for vendor management
 * Comprehensive supplier tracking with ratings and warranty systems
 */
export interface SupplierInfo {
  /** Unique supplier identifier */
  supplierId: string;
  
  /** Supplier company name */
  name: string;
  
  /** Supplier contact information */
  contact: SupplierContact;
  
  /** Supplier address information */
  address: SupplierAddress;
  
  /** Business license number */
  businessLicense: string | null;
  
  /** Tax identification number */
  taxId: string | null;
  
  /** Payment terms and conditions */
  paymentTerms: string | null;
  
  /** Warranty information provided by supplier */
  warranty: WarrantyInfo | null;
  
  /** Supplier performance rating (1-5 scale) */
  rating: number | null;
}

/**
 * Procurement information for cost tracking and financial compliance
 * Manages complete procurement lifecycle and budget tracking
 */
export interface ProcurementInfo {
  /** Purchase order reference number */
  purchaseOrderId: string | null;
  
  /** Invoice number from supplier */
  invoiceNumber: string | null;
  
  /** Date when purchase was made */
  purchaseDate: number;
  
  /** Date when supplies were received */
  receivedDate: number | null;
  
  /** Cost per unit of supply */
  unitCost: number | null;
  
  /** Total cost for all units */
  totalCost: number | null;
  
  /** Currency code for cost amounts */
  currency: string;
  
  /** Source of funding for purchase */
  fundingSource: string | null;
  
  /** Budget category for financial tracking */
  budgetCategory: string | null;
  
  /** User who approved the procurement */
  approvedBy: string | null;
  
  /** User who handled the procurement process */
  procuredBy: string;
}

// ===================================================================
// TECHNICAL SPECIFICATIONS AND REQUIREMENTS
// ===================================================================

/**
 * Supply dimensions for storage planning and space management
 * Physical measurements for storage optimization
 */
export interface SupplyDimensions {
  /** Length measurement */
  length: number;
  
  /** Width measurement */
  width: number;
  
  /** Height measurement */
  height: number | null;
  
  /** Unit of measurement for dimensions */
  unit: 'in' | 'cm' | 'mm' | 'ft' | 'm';
}

/**
 * Supply weight measurement for shipping and handling
 * Weight information for logistics and handling requirements
 */
export interface SupplyWeight {
  /** Weight value */
  value: number;
  
  /** Unit of weight measurement */
  unit: 'oz' | 'lb' | 'g' | 'kg';
}

/**
 * Power requirements for electrical equipment and technology
 * Electrical specifications for equipment setup and maintenance
 */
export interface PowerRequirements {
  /** Operating voltage requirement */
  voltage: number | null;
  
  /** Operating amperage requirement */
  amperage: number | null;
  
  /** Power consumption in watts */
  wattage: number | null;
  
  /** Operating frequency requirement */
  frequency: number | null;
  
  /** Battery life specification */
  batteryLife: string | null;
  
  /** Charging method description */
  chargingMethod: string | null;
}

/**
 * Temperature range specifications for storage and operation
 * Environmental requirements for proper supply storage
 */
export interface TemperatureRange {
  /** Minimum temperature */
  min: number;
  
  /** Maximum temperature */
  max: number;
  
  /** Temperature unit (Fahrenheit or Celsius) */
  unit: 'F' | 'C';
}

/**
 * Humidity range specifications for supply preservation
 * Environmental requirements for optimal storage conditions
 */
export interface HumidityRange {
  /** Minimum humidity percentage */
  min: number;
  
  /** Maximum humidity percentage */
  max: number;
  
  /** Humidity unit (always percentage) */
  unit: '%';
}

/**
 * Operating and storage conditions for proper supply management
 * Environmental requirements and safety considerations
 */
export interface OperatingConditions {
  /** Safe operating temperature range */
  temperatureRange: TemperatureRange | null;
  
  /** Safe operating humidity range */
  humidityRange: HumidityRange | null;
  
  /** Storage condition requirements */
  storageConditions: string | null;
  
  /** Special handling instructions */
  handlingInstructions: string | null;
  
  /** Hazardous material classification */
  hazardousClassification: string | null;
}

/**
 * Detailed technical specifications for supplies
 * Comprehensive technical information including physical properties and safety
 */
export interface SupplySpecifications {
  /** Physical dimensions of the supply */
  dimensions: SupplyDimensions | null;
  
  /** Weight information for logistics */
  weight: SupplyWeight | null;
  
  /** Material composition */
  material: string | null;
  
  /** Color specification */
  color: string | null;
  
  /** Power requirements for electrical items */
  powerRequirements: PowerRequirements | null;
  
  /** Operating and storage conditions */
  operatingConditions: OperatingConditions | null;
  
  /** Safety rating or certification level */
  safetyRating: string | null;
  
  /** List of safety and compliance certifications */
  certifications: string[];
  
  /** Additional technical specifications */
  specifications: Record<string, any>;
}

// ===================================================================
// ASSET LIFECYCLE MANAGEMENT
// ===================================================================

/**
 * Asset lifecycle tracking for depreciation and disposal management
 * Complete financial and operational lifecycle monitoring
 */
export interface AssetLifecycle {
  /** Date when asset was acquired */
  acquisitionDate: number;
  
  /** Date when asset was put into service */
  deploymentDate: number | null;
  
  /** Expected useful life in months */
  expectedLife: number | null;
  
  /** Depreciation calculation method */
  depreciationMethod: 'straight_line' | 'declining_balance' | 'sum_of_years' | 'none';
  
  /** Annual depreciation rate as percentage */
  depreciationRate: number | null;
  
  /** Current calculated value */
  currentValue: number | null;
  
  /** Expected residual value at end of life */
  residualValue: number | null;
  
  /** Date when asset was disposed */
  disposalDate: number | null;
  
  /** Method of disposal */
  disposalMethod: string | null;
  
  /** Value recovered from disposal */
  disposalValue: number | null;
}

/**
 * Types of maintenance activities for supply upkeep
 * Classification of maintenance work for scheduling and cost tracking
 */
export enum MaintenanceType {
  ROUTINE = 'routine',
  PREVENTIVE = 'preventive',
  CORRECTIVE = 'corrective',
  EMERGENCY = 'emergency',
  CALIBRATION = 'calibration',
  CLEANING = 'cleaning',
  REPAIR = 'repair',
  REPLACEMENT = 'replacement'
}

/**
 * Parts used in maintenance activities
 * Detailed tracking of replacement parts and costs
 */
export interface MaintenancePart {
  /** Name of the replacement part */
  partName: string;
  
  /** Manufacturer part number */
  partNumber: string | null;
  
  /** Part manufacturer */
  manufacturer: string | null;
  
  /** Quantity of parts used */
  quantity: number;
  
  /** Cost per unit of part */
  unitCost: number | null;
  
  /** Total cost for all parts used */
  totalCost: number | null;
  
  /** Supplier who provided the part */
  supplier: string | null;
  
  /** Warranty period for the part in days */
  warrantyPeriod: number | null;
}

/**
 * Maintenance record for supply upkeep and condition improvement
 * Complete maintenance history tracking for lifecycle management
 */
export interface SupplyMaintenanceRecord {
  /** Unique maintenance record identifier */
  maintenanceId: string;
  
  /** Reference to the maintained supply */
  supplyId: string;
  
  /** Type of maintenance performed */
  type: MaintenanceType;
  
  /** Description of maintenance work performed */
  description: string;
  
  /** Person who performed the maintenance */
  performedBy: string;
  
  /** Date when maintenance was performed */
  performedDate: number;
  
  /** Total cost of maintenance work */
  cost: number | null;
  
  /** List of parts used in maintenance */
  partsUsed: MaintenancePart[];
  
  /** Condition before maintenance work */
  conditionBefore: ConditionStatus;
  
  /** Condition after maintenance work */
  conditionAfter: ConditionStatus;
  
  /** Photos documenting maintenance work */
  photos: string[];
  
  /** Additional notes about maintenance */
  notes: string | null;
  
  /** Scheduled date for next maintenance */
  nextMaintenanceDate: number | null;
}

// ===================================================================
// PHOTO AND DOCUMENT MANAGEMENT
// ===================================================================

/**
 * Photo categories for organizing supply documentation
 * Systematic classification of visual documentation
 */
export enum PhotoCategory {
  GENERAL = 'general',
  CONDITION = 'condition',
  DAMAGE = 'damage',
  ALLOCATION = 'allocation',
  RETURN = 'return',
  MAINTENANCE = 'maintenance',
  RECEIPT = 'receipt',
  DISPOSAL = 'disposal',
  SERIAL_NUMBER = 'serial_number',
  BARCODE = 'barcode'
}

/**
 * Photo dimensions for display optimization
 * Image size information for efficient display and storage
 */
export interface PhotoDimensions {
  /** Image width in pixels */
  width: number;
  
  /** Image height in pixels */
  height: number;
}

/**
 * Device information for photo capture context
 * Context about the device used for photo capture
 */
export interface DeviceInfo {
  /** Device model name */
  model: string;
  
  /** Operating system information */
  operatingSystem: string;
  
  /** Browser used for capture */
  browser: string | null;
  
  /** Camera specifications */
  cameraSpecs: string | null;
}

/**
 * Photo metadata for file management and integrity verification
 * Technical details about photo files for optimization and validation
 */
export interface PhotoMetadata {
  /** File size in bytes */
  fileSize: number;
  
  /** Image dimensions */
  dimensions: PhotoDimensions;
  
  /** Image file format */
  format: string;
  
  /** Compression ratio applied */
  compression: number | null;
  
  /** Information about capture device */
  deviceInfo: DeviceInfo | null;
  
  /** File integrity checksum */
  checksum: string;
}

/**
 * Photo documentation for supply condition tracking and audit trails
 * Comprehensive visual documentation with metadata and categorization
 */
export interface SupplyPhoto {
  /** Unique photo identifier */
  photoId: string;
  
  /** Original filename */
  filename: string;
  
  /** URL for photo access */
  url: string;
  
  /** URL for optimized thumbnail */
  thumbnailUrl: string | null;
  
  /** Descriptive caption for photo */
  caption: string | null;
  
  /** Category of photo for organization */
  category: PhotoCategory;
  
  /** Technical metadata about photo */
  metadata: PhotoMetadata;
  
  /** User who took the photo */
  takenBy: string;
  
  /** Timestamp when photo was taken */
  takenAt: number;
  
  /** GPS location where photo was taken */
  gpsLocation: GPSCoordinates | null;
  
  /** Whether photo is publicly viewable */
  isPublic: boolean;
  
  /** Related allocation record if applicable */
  relatedAllocation: string | null;
  
  /** Related maintenance record if applicable */
  relatedMaintenance: string | null;
}

/**
 * Document type classification for organized management
 * Systematic categorization of supply-related documents
 */
export enum DocumentType {
  MANUAL = 'manual',
  WARRANTY = 'warranty',
  INVOICE = 'invoice',
  RECEIPT = 'receipt',
  CERTIFICATE = 'certificate',
  SPECIFICATIONS = 'specifications',
  SAFETY_DATA_SHEET = 'safety_data_sheet',
  CONTRACT = 'contract',
  ALLOCATION_AGREEMENT = 'allocation_agreement',
  DISPOSAL_CERTIFICATE = 'disposal_certificate',
  OTHER = 'other'
}

/**
 * Document management for supply manuals, warranties, and certificates
 * Comprehensive document tracking with versioning and expiration management
 */
export interface SupplyDocument {
  /** Unique document identifier */
  documentId: string;
  
  /** Original filename */
  filename: string;
  
  /** Type of document */
  type: DocumentType;
  
  /** URL for document access */
  url: string;
  
  /** File size in bytes */
  size: number;
  
  /** User who uploaded the document */
  uploadedBy: string;
  
  /** Timestamp when document was uploaded */
  uploadedAt: number;
  
  /** Description of document contents */
  description: string | null;
  
  /** Whether document is publicly accessible */
  isPublic: boolean;
  
  /** Document expiration date */
  expiryDate: number | null;
  
  /** Document version identifier */
  version: string | null;
  
  /** Related allocation record */
  relatedAllocation: string | null;
  
  /** Related maintenance record */
  relatedMaintenance: string | null;
}

// ===================================================================
// SUPPLY METADATA AND COMPLIANCE
// ===================================================================

/**
 * Compliance metadata for regulatory requirements
 * Tracking of regulatory compliance and certification requirements
 */
export interface ComplianceMetadata {
  /** List of regulatory requirements that apply */
  regulatoryRequirements: string[];
  
  /** List of certifications held */
  certifications: string[];
  
  /** List of usage restrictions */
  restrictions: string[];
  
  /** Date of last compliance verification */
  lastComplianceCheck: number | null;
  
  /** Notes about compliance status */
  complianceNotes: string | null;
  
  /** Safety compliance status */
  safetyCompliance: boolean;
  
  /** Environmental compliance status */
  environmentalCompliance: boolean;
  
  /** Educational compliance status */
  educationalCompliance: boolean;
}

/**
 * Extended metadata for supply tracking
 * Additional supply information including criticality and educational context
 */
export interface SupplyMetadata {
  /** Criticality level for business operations */
  criticality: 'low' | 'medium' | 'high' | 'critical';
  
  /** Whether supply is classified as hazardous */
  hazardous: boolean;
  
  /** Whether supply is recyclable */
  recyclable: boolean;
  
  /** Whether supply has expiration date */
  perishable: boolean;
  
  /** Expiration date for perishable items */
  expiryDate: number | null;
  
  /** Manufacturing batch number */
  batchNumber: string | null;
  
  /** Custom fields for additional metadata */
  customFields: Record<string, any>;
  
  /** Source system for imported data */
  importSource: string | null;
  
  /** Date of last physical inventory check */
  lastInventoryCheck: number | null;
  
  /** Recommended inventory check frequency */
  inventoryFrequency: 'weekly' | 'monthly' | 'quarterly' | 'annually' | null;
  
  /** Compliance and regulatory information */
  compliance: ComplianceMetadata | null;
  
  /** Educational value description */
  educationalValue: string | null;
  
  /** Subject areas where supply is used */
  subjectAreas: string[];
  
  /** Grade levels appropriate for this supply */
  gradeLevels: string[];
}

// ===================================================================
// AUDIT TRAIL AND ACCOUNTABILITY
// ===================================================================

/**
 * Detailed field-level changes for audit trails
 * Precise tracking of what changed in each transaction
 */
export interface AuditChanges {
  /** Name of the field that changed */
  fieldName: string;
  
  /** Previous value before change */
  oldValue: any;
  
  /** New value after change */
  newValue: any;
  
  /** Type of change operation */
  changeType: 'create' | 'update' | 'delete';
}

/**
 * Related entities in audit trails for comprehensive context
 * Links audit entries to related system entities
 */
export interface RelatedEntity {
  /** Type of related entity */
  entityType: 'student' | 'staff' | 'class' | 'facility' | 'allocation' | 'maintenance';
  
  /** Unique identifier of related entity */
  entityId: string;
  
  /** Human-readable name of related entity */
  entityName: string;
  
  /** Description of relationship */
  relationship: string;
}

/**
 * Comprehensive audit entry for supply transactions
 * Complete accountability tracking with cost impact assessment
 */
export interface SupplyAuditEntry {
  /** Unique audit entry identifier */
  auditId: string;
  
  /** Supply being audited */
  supplyId: string;
  
  /** Type of action performed */
  action: AuditAction;
  
  /** User who performed the action */
  userId: string;
  
  /** Name of user who performed action */
  userName: string;
  
  /** Role of user who performed action */
  userRole: string;
  
  /** Timestamp when action occurred */
  timestamp: number;
  
  /** Description of action performed */
  description: string;
  
  /** Detailed field-level changes */
  changes: AuditChanges | null;
  
  /** IP address of user when action was performed */
  ipAddress: string | null;
  
  /** Device information for action context */
  deviceInfo: string | null;
  
  /** Session identifier for action tracking */
  sessionId: string;
  
  /** Related entities affected by action */
  relatedEntities: RelatedEntity[];
  
  /** Whether action affects compliance requirements */
  complianceImpact: boolean;
  
  /** Financial impact of action */
  costImpact: number | null;
}

// ===================================================================
// MAIN SUPPLY INTERFACE
// ===================================================================

/**
 * Comprehensive supply entity for complete educational supply chain management
 * Central interface containing all supply information, allocation tracking,
 * lifecycle monitoring, and compliance documentation
 */
export interface Supply extends BaseSupplyEntity {
  /** Unique supply identifier with SUP prefix */
  supplyId: string;
  
  /** Human-readable item name */
  itemName: string;
  
  /** Detailed description of the supply */
  description: string | null;
  
  /** Supply category for organization */
  category: SupplyCategory;
  
  /** More specific subcategory within main category */
  subcategory: string | null;
  
  /** Brand or manufacturer name */
  brand: string | null;
  
  /** Model number or identifier */
  model: string | null;
  
  /** Serial number for unique identification */
  serialNumber: string | null;
  
  /** Barcode for quick identification */
  barcode: string | null;
  
  /** Quantity information and tracking */
  quantity: SupplyQuantity;
  
  /** Unit of measurement for quantities */
  unit: string;
  
  /** Current condition assessment */
  condition: ConditionStatus;
  
  /** Current location information */
  location: SupplyLocation;
  
  /** Supplier information */
  supplier: SupplierInfo | null;
  
  /** Procurement and cost information */
  procurement: ProcurementInfo;
  
  /** Technical specifications */
  specifications: SupplySpecifications | null;
  
  /** History of all allocations */
  allocations: AllocationRecord[];
  
  /** Maintenance history and records */
  maintenanceHistory: SupplyMaintenanceRecord[];
  
  /** Photo documentation */
  photos: SupplyPhoto[];
  
  /** Document attachments */
  documents: SupplyDocument[];
  
  /** Current availability status */
  status: SupplyStatus;
  
  /** Asset lifecycle information */
  lifecycle: AssetLifecycle;
  
  /** Categorization tags */
  tags: string[];
  
  /** Extended metadata */
  metadata: SupplyMetadata;
  
  /** Complete audit trail */
  auditTrail: SupplyAuditEntry[];
}

// ===================================================================
// SEARCH AND FILTERING
// ===================================================================

/**
 * Cost range filter for budget-based supply search
 * Financial filtering for procurement and budget management
 */
export interface CostRange {
  /** Minimum cost amount */
  min: number;
  
  /** Maximum cost amount */
  max: number;
  
  /** Currency code for cost amounts */
  currency: string;
}

/**
 * Date range filter for time-based supply search
 * Temporal filtering for historical and time-based queries
 */
export interface DateRange {
  /** Start date timestamp */
  startDate: number;
  
  /** End date timestamp */
  endDate: number;
}

/**
 * Comprehensive filter interface for supply search
 * Advanced filtering with educational-specific criteria
 */
export interface SupplyFilter {
  /** Filter by supply categories */
  categories: SupplyCategory[];
  
  /** Filter by condition statuses */
  conditions: ConditionStatus[];
  
  /** Filter by supply statuses */
  statuses: SupplyStatus[];
  
  /** Filter by location names */
  locations: string[];
  
  /** Filter by supplier names */
  suppliers: string[];
  
  /** Filter by cost range */
  costRange: CostRange | null;
  
  /** Filter by purchase date range */
  purchaseDateRange: DateRange | null;
  
  /** Filter by warranty status */
  warrantyStatus: 'active' | 'expired' | 'none' | null;
  
  /** Filter by photo availability */
  hasPhotos: boolean | null;
  
  /** Filter by maintenance needs */
  needsMaintenance: boolean | null;
  
  /** Filter by allocation status */
  isAllocated: boolean | null;
  
  /** Filter by tags */
  tags: string[];
  
  /** Filter by educational areas */
  educationalAreas: string[];
  
  /** Filter by grade levels */
  gradeLevels: string[];
}

// ===================================================================
// REQUEST AND WORKFLOW MANAGEMENT
// ===================================================================

/**
 * Individual item details within supply requests
 * Specific item information for procurement planning
 */
export interface RequestedItem {
  /** Name of requested item */
  itemName: string;
  
  /** Description of requested item */
  description: string | null;
  
  /** Category of requested item */
  category: SupplyCategory;
  
  /** Quantity requested */
  quantity: number;
  
  /** Unit of measurement */
  unit: string;
  
  /** Technical specifications needed */
  specifications: string | null;
  
  /** Estimated cost for budgeting */
  estimatedCost: number | null;
  
  /** Preferred supplier */
  preferredSupplier: string | null;
  
  /** Alternative acceptable items */
  alternatives: string[];
}

/**
 * Request status for tracking supply request lifecycle
 * Workflow status management for procurement processes
 */
export enum RequestStatus {
  PENDING = 'pending',
  UNDER_REVIEW = 'under_review',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  PARTIALLY_FULFILLED = 'partially_fulfilled',
  FULFILLED = 'fulfilled',
  CANCELLED = 'cancelled',
  ON_HOLD = 'on_hold'
}

/**
 * Supply request management for procurement workflow
 * Complete request lifecycle from initiation to fulfillment
 */
export interface SupplyRequest extends BaseSupplyEntity {
  /** Unique request identifier */
  requestId: string;
  
  /** User who submitted the request */
  requestedBy: string;
  
  /** Entity the request is for */
  requestedFor: AllocationTarget;
  
  /** List of requested items */
  items: RequestedItem[];
  
  /** Priority level of request */
  priority: 'low' | 'normal' | 'high' | 'urgent';
  
  /** Purpose of requested supplies */
  purpose: string;
  
  /** Justification for request */
  justification: string | null;
  
  /** Date request was submitted */
  requestDate: number;
  
  /** Date supplies are needed by */
  requiredDate: number | null;
  
  /** Current status of request */
  status: RequestStatus;
  
  /** User who approved request */
  approvedBy: string | null;
  
  /** Date request was approved */
  approvalDate: number | null;
  
  /** User who fulfilled request */
  fulfilledBy: string | null;
  
  /** Date request was fulfilled */
  fulfillmentDate: number | null;
  
  /** Additional notes */
  notes: string | null;
}

// ===================================================================
// REPORTING AND ANALYTICS
// ===================================================================

/**
 * Types of inventory reports for different management needs
 * Classification of reports for various stakeholder requirements
 */
export enum ReportType {
  INVENTORY_STATUS = 'inventory_status',
  ALLOCATION_SUMMARY = 'allocation_summary',
  COST_ANALYSIS = 'cost_analysis',
  MAINTENANCE_REPORT = 'maintenance_report',
  USAGE_ANALYTICS = 'usage_analytics',
  COMPLIANCE_AUDIT = 'compliance_audit',
  DISPOSAL_REPORT = 'disposal_report'
}

/**
 * Report period definition for inventory analysis
 * Time period specifications for trending and analysis
 */
export interface ReportPeriod {
  /** Start date of report period */
  startDate: number;
  
  /** End date of report period */
  endDate: number;
  
  /** Frequency of report generation */
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annually' | 'custom';
}

/**
 * Overall inventory summary statistics
 * High-level metrics for dashboard display
 */
export interface InventorySummary {
  /** Total number of supply items */
  totalItems: number;
  
  /** Total monetary value of inventory */
  totalValue: number;
  
  /** Total number of allocated items */
  totalAllocated: number;
  
  /** Total number of available items */
  totalAvailable: number;
  
  /** Number of items needing maintenance */
  needingMaintenance: number;
  
  /** Number of items below reorder point */
  lowStockItems: number;
  
  /** Number of overdue return items */
  overdueReturns: number;
  
  /** Timestamp of last summary update */
  lastUpdated: number;
}

/**
 * Category-based summary for detailed analytics
 * Supply category analysis for management insights
 */
export interface CategorySummary {
  /** Supply category */
  category: SupplyCategory;
  
  /** Number of items in category */
  itemCount: number;
  
  /** Total value of category */
  totalValue: number;
  
  /** Percentage of items allocated */
  allocationRate: number;
  
  /** Average condition score */
  averageCondition: number;
  
  /** Number of items needing maintenance */
  maintenanceNeeded: number;
}

/**
 * Location-based summary for storage optimization
 * Location analysis for space management and utilization
 */
export interface LocationSummary {
  /** Location identifier */
  location: string;
  
  /** Number of items at location */
  itemCount: number;
  
  /** Utilization rate of location */
  utilization: number;
  
  /** Storage capacity of location */
  capacity: number | null;
  
  /** Access frequency to location */
  accessFrequency: number;
}

/**
 * Low stock item identification for reorder planning
 * Critical inventory management for supply continuity
 */
export interface LowStockItem {
  /** Supply identifier */
  supplyId: string;
  
  /** Item name */
  itemName: string;
  
  /** Current quantity available */
  currentQuantity: number;
  
  /** Reorder point threshold */
  reorderPoint: number;
  
  /** Recommended order quantity */
  recommendedOrder: number;
  
  /** Date of last usage */
  lastUsage: number;
  
  /** Priority level for reordering */
  priority: 'low' | 'medium' | 'high' | 'critical';
}

/**
 * Allocation type summary for usage pattern analysis
 * Analysis of allocation patterns by type
 */
export interface AllocationTypeSummary {
  /** Type of allocation */
  allocationType: AllocationType;
  
  /** Count of allocations */
  count: number;
  
  /** Percentage of total allocations */
  percentage: number;
  
  /** Average duration of allocations */
  averageDuration: number;
}

/**
 * Top allocated items for usage analysis
 * Most frequently allocated supplies for planning
 */
export interface TopAllocatedItem {
  /** Supply identifier */
  supplyId: string;
  
  /** Item name */
  itemName: string;
  
  /** Number of times allocated */
  allocationCount: number;
  
  /** Utilization rate */
  utilization: number;
}

/**
 * Allocation summary statistics for usage analysis
 * Comprehensive allocation analytics for planning
 */
export interface AllocationSummary {
  /** Total number of allocations */
  totalAllocations: number;
  
  /** Currently active allocations */
  activeAllocations: number;
  
  /** Number of overdue returns */
  overdueReturns: number;
  
  /** Allocation breakdown by type */
  allocationsByType: AllocationTypeSummary[];
  
  /** Most frequently allocated items */
  topAllocatedItems: TopAllocatedItem[];
  
  /** Rate of successful returns */
  returnRate: number;
  
  /** Rate of damage upon return */
  damageRate: number;
}

/**
 * Maintenance alerts for proactive supply upkeep
 * Early warning system for maintenance needs
 */
export interface MaintenanceAlert {
  /** Supply identifier */
  supplyId: string;
  
  /** Item name */
  itemName: string;
  
  /** Type of alert */
  alertType: 'overdue' | 'due_soon' | 'condition_poor' | 'warranty_expiring';
  
  /** Priority of alert */
  priority: 'low' | 'medium' | 'high' | 'critical';
  
  /** Date of last maintenance */
  lastMaintenance: number | null;
  
  /** Date maintenance is due */
  nextDue: number | null;
  
  /** Estimated cost of maintenance */
  estimatedCost: number | null;
}

/**
 * Category-based cost breakdown for budget analysis
 * Financial analysis by supply category
 */
export interface CategoryCost {
  /** Supply category */
  category: SupplyCategory;
  
  /** Total cost for category */
  totalCost: number;
  
  /** Percentage of total budget */
  percentage: number;
  
  /** Average cost per unit */
  costPerUnit: number;
}

/**
 * Cost trend analysis for budget forecasting
 * Historical cost trends for financial planning
 */
export interface CostTrend {
  /** Time period identifier */
  period: string;
  
  /** Total cost for period */
  cost: number;
  
  /** Change from previous period */
  change: number;
  
  /** Percentage change from previous period */
  changePercentage: number;
}

/**
 * Efficiency metrics for performance measurement
 * Key performance indicators for supply management
 */
export interface EfficiencyMetric {
  /** Name of metric */
  metricName: string;
  
  /** Metric value */
  value: number;
  
  /** Unit of measurement */
  unit: string;
  
  /** Benchmark value for comparison */
  benchmark: number | null;
  
  /** Trend direction */
  trend: 'improving' | 'stable' | 'declining';
}

/**
 * Cost analysis for budget planning and financial management
 * Comprehensive financial analysis of supply operations
 */
export interface CostAnalysis {
  /** Total procurement cost */
  totalProcurementCost: number;
  
  /** Total maintenance cost */
  totalMaintenanceCost: number;
  
  /** Total disposal cost */
  totalDisposalCost: number;
  
  /** Cost breakdown by category */
  costPerCategory: CategoryCost[];
  
  /** Historical cost trends */
  costTrends: CostTrend[];
  
  /** Budget utilization percentage */
  budgetUtilization: number;
  
  /** Efficiency metrics */
  costEfficiencyMetrics: EfficiencyMetric[];
}

/**
 * Comprehensive inventory report for supply management analytics
 * Complete reporting interface for management decision-making
 */
export interface InventoryReport {
  /** Unique report identifier */
  reportId: string;
  
  /** Date report was generated */
  reportDate: number;
  
  /** User who generated report */
  reportedBy: string;
  
  /** Type of report */
  reportType: ReportType;
  
  /** Time period covered by report */
  period: ReportPeriod;
  
  /** Overall inventory summary */
  summary: InventorySummary;
  
  /** Summary by category */
  categorySummaries: CategorySummary[];
  
  /** Summary by location */
  locationSummaries: LocationSummary[];
  
  /** Items requiring reorder */
  lowStockItems: LowStockItem[];
  
  /** Allocation analysis */
  allocationSummary: AllocationSummary;
  
  /** Maintenance alerts */
  maintenanceNeeded: MaintenanceAlert[];
  
  /** Cost analysis */
  costAnalysis: CostAnalysis | null;
  
  /** Recommendations for action */
  recommendations: string[];
  
  /** Attached files or documents */
  attachments: string[];
}

// ===================================================================
// OFFLINE-FIRST CONFLICT RESOLUTION
// ===================================================================

/**
 * Types of conflicts that can occur during synchronization
 * Classification of data conflicts in offline-first operations
 */
export enum ConflictType {
  QUANTITY_MISMATCH = 'quantity_mismatch',
  ALLOCATION_CONFLICT = 'allocation_conflict',
  CONDITION_DIFFERENCE = 'condition_difference',
  STATUS_CHANGE = 'status_change',
  LOCATION_CONFLICT = 'location_conflict',
  MAINTENANCE_RECORD = 'maintenance_record',
  DISPOSAL_STATUS = 'disposal_status',
  METADATA_CHANGE = 'metadata_change'
}

/**
 * Conflict resolution strategies with educational priority rules
 * Strategies for resolving data conflicts during synchronization
 */
export enum ConflictResolutionStrategy {
  MANUAL_REVIEW = 'manual_review',
  SUPPLY_OFFICER_PRIORITY = 'supply_officer_priority',
  QUANTITY_BASED = 'quantity_based',
  TIMESTAMP_BASED = 'timestamp_based',
  CONDITION_BASED = 'condition_based',
  PRINCIPAL_REVIEW = 'principal_review',
  LATEST_WINS = 'latest_wins'
}

/**
 * Conflict data for supply synchronization and resolution
 * Management of conflicts in offline-first operations
 */
export interface SupplyConflictData {
  /** Unique conflict identifier */
  conflictId: string;
  
  /** Supply involved in conflict */
  supplyId: string;
  
  /** Type of conflict detected */
  conflictType: ConflictType;
  
  /** Local data version */
  localData: Partial<Supply>;
  
  /** Remote data version */
  remoteData: Partial<Supply>;
  
  /** When conflict was detected */
  detectedAt: number;
  
  /** Strategy for resolving conflict */
  resolutionStrategy: ConflictResolutionStrategy;
  
  /** When conflict was resolved */
  resolvedAt: number | null;
  
  /** Who resolved the conflict */
  resolvedBy: string | null;
  
  /** Notes about resolution */
  resolutionNotes: string | null;
}

// ===================================================================
// DATA VALIDATION
// ===================================================================

/**
 * Validation error information with field-specific details
 * Detailed error reporting for supply data validation
 */
export interface ValidationError {
  /** Field that has validation error */
  field: string;
  
  /** Error message */
  message: string;
  
  /** Error code for programmatic handling */
  code: string;
  
  /** Severity of error */
  severity: 'info' | 'warning' | 'error' | 'critical';
  
  /** Suggested fix for error */
  suggestion: string | null;
}

/**
 * Validation warning information for non-critical issues
 * Warning system for supply data quality improvement
 */
export interface ValidationWarning {
  /** Field that has warning */
  field: string;
  
  /** Warning message */
  message: string;
  
  /** Suggestion for improvement */
  suggestion: string | null;
  
  /** Impact level of warning */
  impact: 'cosmetic' | 'minor' | 'moderate' | 'significant';
}

/**
 * Supply data validation results for data integrity assurance
 * Complete validation feedback for supply data quality
 */
export interface SupplyValidation {
  /** Whether supply data is valid */
  isValid: boolean;
  
  /** List of validation errors */
  errors: ValidationError[];
  
  /** List of validation warnings */
  warnings: ValidationWarning[];
  
  /** When validation was performed */
  validatedAt: number;
  
  /** Who performed validation */
  validatedBy: string;
}

// ===================================================================
// EXPORTED TYPE ALIASES AND UTILITIES
// ===================================================================

// Export all enums and interfaces for comprehensive supply chain management
// This provides a complete type system for offline-first supply management
// with educational institution-specific requirements and compliance features