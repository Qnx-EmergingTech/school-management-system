/**
 * ===================================================================
 * COMPREHENSIVE SUPPLY CHAIN TEST FIXTURE DATA
 * ===================================================================
 * 
 * Comprehensive test fixture data for supply chain and inventory management testing 
 * in the School Management System PWA. Provides realistic mock supply data including 
 * diverse educational supply categories, allocation scenarios, asset lifecycle tracking, 
 * condition assessments, photo documentation, GPS location data, and audit trails.
 * 
 * Supports offline-first testing, sync conflict resolution, educational workflow 
 * validation, and compliance testing with comprehensive coverage of supply management 
 * from procurement to disposal.
 * 
 * Features:
 * - Educational supply categorization with realistic inventory data
 * - FERPA-compliant audit trail generation with user tracking
 * - GPS location tracking for facility-based supply management
 * - Photo documentation metadata with educational context
 * - Asset lifecycle management with depreciation tracking
 * - Allocation workflow testing with approval processes
 * - Sync conflict scenarios for offline-first PWA testing
 * - Validation error scenarios for robust error handling
 * - Comprehensive dataset generation for performance testing
 * - Educational compliance testing with role-based access
 * 
 * @fileoverview Supply chain test fixtures for educational inventory management
 * @version 1.0.0
 * @compliance FERPA, Educational Data Protection
 * @offline-support Full offline-first testing capabilities
 */

// ===================================================================
// IMPORTS AND DEPENDENCIES
// ===================================================================

// Supply management type imports for comprehensive test data modeling
import type {
  Supply,
  SupplyCategory,
  SupplyStatus,
  ConditionStatus,
  AllocationRecord,
  AllocationType,
  AllocationStatus,
  AllocationTarget,
  SupplyConflictData,
  ConflictType,
  SupplyValidation,
  SupplyQuantity,
  SupplyLocation,
  SupplierInfo,
  ProcurementInfo,
  SupplySpecifications,
  AssetLifecycle,
  SupplyPhoto,
  SupplyDocument,
  SupplyMetadata,
  SupplyAuditEntry,
  AuditAction,
  SupplyMaintenanceRecord,
  MaintenanceType,
  PhotoCategory,
  DocumentType,
  GPSCoordinates,
  ComplianceMetadata
} from '../../types/supply';

// Synchronization types for offline-first testing scenarios
import type {
  SyncStatus
} from '../../types/sync';

// Validation constants for realistic test data boundaries
import {
  SUPPLY_VALIDATION
} from '../../constants/validation';

// Utility functions for test data generation and formatting
import { generateId } from '../../utils/formatting';
import { formatDateTime } from '../../utils/dateTime';

// ===================================================================
// GLOBAL TEST CONFIGURATION CONSTANTS
// ===================================================================

/** Mock school identifier for consistent test data context */
const MOCK_SCHOOL_ID = 'TEST_SCHOOL_001';

/** Academic year for test data consistency across educational workflows */
const MOCK_ACADEMIC_YEAR = '2024-2025';

/** Supply ID prefix for educational institution identification standards */
const SUPPLY_ID_PREFIX = 'SUP';

/** Allocation ID prefix for tracking and accountability systems */
const ALLOCATION_ID_PREFIX = 'ALLOC';

/** Audit ID prefix for compliance and accountability tracking */
const AUDIT_ID_PREFIX = 'AUD';

/** Mock user IDs for realistic test scenario user interactions */
const MOCK_USER_IDS = ['USR001', 'USR002', 'USR003', 'USR004', 'USR005'];

/** Mock facility IDs for location-based supply management testing */
const MOCK_FACILITY_IDS = ['FAC001', 'FAC002', 'FAC003', 'FAC004', 'FAC005'];

/** Mock GPS coordinates for realistic facility location testing */
const MOCK_GPS_COORDINATES = {
  latitude: 40.7128,
  longitude: -74.0060,
  accuracy: 5
};

/** Default photo URL template for supply documentation testing */
const DEFAULT_PHOTO_URL = 'https://example.com/photos/';

/** Default thumbnail URL template for optimized image display testing */
const DEFAULT_THUMBNAIL_URL = 'https://example.com/thumbnails/';

// ===================================================================
// FACTORY FUNCTIONS FOR TEST DATA GENERATION
// ===================================================================

/**
 * Factory function to create a mock Supply object with realistic educational supply data,
 * photo documentation, GPS location tracking, and customizable overrides for comprehensive 
 * testing scenarios including educational compliance and asset lifecycle management.
 * 
 * @param overrides - Partial Supply object for test-specific customization
 * @returns Complete Supply object with realistic educational context and compliance data
 */
export function createMockSupply(overrides: Partial<Supply> = {}): Supply {
  // Generate unique supply ID with educational format (SUP + sequential number)
  const supplyId = overrides.supplyId || `${SUPPLY_ID_PREFIX}${generateId()}`;
  
  // Set current timestamp for realistic audit trail and lifecycle tracking
  const currentTimestamp = Date.now();
  
  // Create realistic supply item name and description based on category
  const defaultCategory = overrides.category || SupplyCategory.CLASSROOM_SUPPLIES;
  const itemNameMap: Record<SupplyCategory, string> = {
    [SupplyCategory.CLASSROOM_SUPPLIES]: 'Premium Student Pencil Set',
    [SupplyCategory.TEXTBOOKS]: 'Elementary Mathematics Textbook Grade 3',
    [SupplyCategory.TECHNOLOGY_EQUIPMENT]: 'Educational Tablet - 10 inch Display',
    [SupplyCategory.LABORATORY_EQUIPMENT]: 'Student Microscope - 400x Magnification',
    [SupplyCategory.SPORTS_EQUIPMENT]: 'Basketball - Official Size 7',
    [SupplyCategory.ART_SUPPLIES]: 'Watercolor Paint Set - 24 Colors',
    [SupplyCategory.MUSIC_INSTRUMENTS]: 'Student Acoustic Guitar - 3/4 Size',
    [SupplyCategory.FURNITURE]: 'Student Desk with Storage Compartment',
    [SupplyCategory.SAFETY_EQUIPMENT]: 'Emergency First Aid Kit - Classroom',
    [SupplyCategory.MEDICAL_SUPPLIES]: 'Digital Thermometer - Non-Contact',
    [SupplyCategory.CLEANING_SUPPLIES]: 'Disinfectant Spray - Educational Safe',
    [SupplyCategory.MAINTENANCE_SUPPLIES]: 'HVAC Filter - Classroom Air Quality',
    [SupplyCategory.OFFICE_SUPPLIES]: 'Copy Paper - Letter Size 500 Sheets',
    [SupplyCategory.FOOD_SERVICE]: 'Disposable Lunch Tray - Eco-Friendly',
    [SupplyCategory.TRANSPORTATION]: 'School Bus Safety Cone - Reflective',
    [SupplyCategory.OTHER]: 'General Educational Supply Item'
  };
  
  // Initialize supply quantity with available, allocated, and total tracking
  const defaultQuantity: SupplyQuantity = {
    available: 25,
    allocated: 5,
    total: 30,
    minimum: 10,
    maximum: 100,
    reorderPoint: 15,
    lastUpdated: currentTimestamp
  };
  
  // Set realistic condition status based on supply age and usage patterns
  const defaultCondition = overrides.condition || ConditionStatus.GOOD;
  
  // Create supply location with GPS coordinates and facility association
  const defaultLocation: SupplyLocation = {
    facilityId: MOCK_FACILITY_IDS[0],
    building: 'Main Academic Building',
    floor: '2nd Floor',
    room: 'Room 201',
    shelf: 'Storage Cabinet A-3',
    description: 'Classroom supply storage area with climate control',
    gpsCoordinates: {
      latitude: MOCK_GPS_COORDINATES.latitude,
      longitude: MOCK_GPS_COORDINATES.longitude,
      altitude: 100.5,
      accuracy: MOCK_GPS_COORDINATES.accuracy,
      timestamp: currentTimestamp,
      source: 'gps'
    } as GPSCoordinates,
    lastVerified: currentTimestamp
  };
  
  // Generate realistic supplier information and procurement details
  const defaultSupplier: SupplierInfo = {
    supplierId: `SUPP${generateId()}`,
    name: 'Educational Resources Supply Company',
    contact: {
      primaryContact: 'Sarah Johnson',
      email: 'sarah.johnson@eduresources.com',
      phone: '+1-555-0123',
      emergencyPhone: '+1-555-0124',
      website: 'https://www.eduresources.com'
    },
    address: {
      street: '123 Education Way',
      city: 'Learning City',
      state: 'NY',
      zipCode: '12345',
      country: 'United States',
      region: 'Northeast'
    },
    businessLicense: 'BL-ED-2024-001',
    taxId: '12-3456789',
    paymentTerms: 'NET 30 days from invoice date',
    warranty: {
      hasWarranty: true,
      warrantyPeriod: 12,
      warrantyUnit: 'months',
      warrantyExpiry: currentTimestamp + (365 * 24 * 60 * 60 * 1000),
      warrantyProvider: 'Educational Resources Supply Company',
      warrantyTerms: 'Full replacement warranty for manufacturing defects',
      warrantyDocument: 'warranty_doc_001.pdf'
    },
    rating: 4.5
  };
  
  // Create procurement information with budget and compliance tracking
  const defaultProcurement: ProcurementInfo = {
    purchaseOrderId: `PO${generateId()}`,
    invoiceNumber: `INV${generateId()}`,
    purchaseDate: currentTimestamp - (30 * 24 * 60 * 60 * 1000), // 30 days ago
    receivedDate: currentTimestamp - (25 * 24 * 60 * 60 * 1000), // 25 days ago
    unitCost: 15.99,
    totalCost: 479.70, // 30 units * $15.99
    currency: 'USD',
    fundingSource: 'General Education Fund',
    budgetCategory: 'Classroom Supplies',
    approvedBy: MOCK_USER_IDS[1],
    procuredBy: MOCK_USER_IDS[2]
  };
  
  // Add supply specifications including dimensions, weight, and technical details
  const defaultSpecifications: SupplySpecifications = {
    dimensions: {
      length: 7.5,
      width: 0.3,
      height: null,
      unit: 'in'
    },
    weight: {
      value: 0.2,
      unit: 'oz'
    },
    material: 'Cedar wood with graphite core',
    color: 'Yellow with blue eraser',
    powerRequirements: null,
    operatingConditions: {
      temperatureRange: {
        min: 32,
        max: 100,
        unit: 'F'
      },
      humidityRange: {
        min: 20,
        max: 80,
        unit: '%'
      },
      storageConditions: 'Store in dry environment away from moisture',
      handlingInstructions: 'Handle with care to prevent tip breakage',
      hazardousClassification: null
    },
    safetyRating: 'CPSIA Compliant - Safe for children 3+',
    certifications: ['CPSIA', 'ASTM D4236', 'Non-Toxic'],
    specifications: {
      hardness: '2HB',
      eraserType: 'Latex-free synthetic rubber',
      ferruleType: 'Crimped aluminum band'
    }
  };
  
  // Create photo documentation with metadata and educational context
  const defaultPhotos: SupplyPhoto[] = [
    {
      photoId: `PHOTO${generateId()}`,
      filename: `supply_${supplyId}_main.jpg`,
      url: `${DEFAULT_PHOTO_URL}supply_${supplyId}_main.jpg`,
      thumbnailUrl: `${DEFAULT_THUMBNAIL_URL}supply_${supplyId}_main_thumb.jpg`,
      caption: 'Main product image showing classroom supply in packaging',
      category: PhotoCategory.GENERAL,
      metadata: {
        fileSize: 2048576, // 2MB
        dimensions: {
          width: 1920,
          height: 1080
        },
        format: 'JPEG',
        compression: 85,
        deviceInfo: {
          model: 'iPhone 13',
          operatingSystem: 'iOS 16.0',
          browser: 'Safari',
          cameraSpecs: '12MP Wide Camera'
        },
        checksum: 'sha256:abcd1234567890ef'
      },
      takenBy: MOCK_USER_IDS[0],
      takenAt: currentTimestamp - (20 * 24 * 60 * 60 * 1000),
      gpsLocation: defaultLocation.gpsCoordinates,
      isPublic: true,
      relatedAllocation: null,
      relatedMaintenance: null
    }
  ];
  
  // Generate asset lifecycle information including acquisition and depreciation
  const defaultLifecycle: AssetLifecycle = {
    acquisitionDate: currentTimestamp - (30 * 24 * 60 * 60 * 1000),
    deploymentDate: currentTimestamp - (25 * 24 * 60 * 60 * 1000),
    expectedLife: 36, // 3 years in months
    depreciationMethod: 'straight_line',
    depreciationRate: 33.33, // 3-year straight line
    currentValue: 319.80, // 2/3 of original value
    residualValue: 47.97, // 10% of original cost
    disposalDate: null,
    disposalMethod: null,
    disposalValue: null
  };
  
  // Add educational metadata including subject areas and grade levels
  const defaultMetadata: SupplyMetadata = {
    criticality: 'medium',
    hazardous: false,
    recyclable: true,
    perishable: false,
    expiryDate: null,
    batchNumber: `BATCH${generateId()}`,
    customFields: {
      educationalStandard: 'Common Core Mathematics',
      ageAppropriate: '6-12 years',
      skillLevel: 'Elementary',
      safetyTested: true,
      multiLanguageSupport: true
    },
    importSource: null,
    lastInventoryCheck: currentTimestamp - (7 * 24 * 60 * 60 * 1000),
    inventoryFrequency: 'monthly',
    compliance: {
      regulatoryRequirements: ['CPSIA', 'FERPA Educational Use'],
      certifications: ['Non-Toxic', 'Child Safe'],
      restrictions: ['Adult supervision recommended for children under 6'],
      lastComplianceCheck: currentTimestamp - (30 * 24 * 60 * 60 * 1000),
      complianceNotes: 'Compliant with all educational safety standards',
      safetyCompliance: true,
      environmentalCompliance: true,
      educationalCompliance: true
    },
    educationalValue: 'Essential tool for developing fine motor skills and mathematical understanding',
    subjectAreas: ['Mathematics', 'Language Arts', 'Art'],
    gradeLevels: ['K', '1', '2', '3', '4', '5']
  };
  
  // Create initial audit trail entry for supply creation
  const defaultAuditTrail: SupplyAuditEntry[] = [
    {
      auditId: `${AUDIT_ID_PREFIX}${generateId()}`,
      supplyId: supplyId,
      action: AuditAction.CREATED,
      userId: MOCK_USER_IDS[2],
      userName: 'Supply Officer Johnson',
      userRole: 'supply_officer',
      timestamp: currentTimestamp - (30 * 24 * 60 * 60 * 1000),
      description: 'Initial supply entry created during procurement process',
      changes: {
        fieldName: 'supply_record',
        oldValue: null,
        newValue: 'New supply record created',
        changeType: 'create'
      },
      ipAddress: '192.168.1.100',
      deviceInfo: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/91.0',
      sessionId: `SESSION${generateId()}`,
      relatedEntities: [
        {
          entityType: 'staff',
          entityId: MOCK_USER_IDS[2],
          entityName: 'Supply Officer Johnson',
          relationship: 'created_by'
        }
      ],
      complianceImpact: false,
      costImpact: defaultProcurement.totalCost
    }
  ];
  
  // Create the complete Supply object with all educational context
  const mockSupply: Supply = {
    // Core identification and metadata
    supplyId,
    itemName: itemNameMap[defaultCategory],
    description: `High-quality educational supply designed for classroom use. Meets all safety standards for educational environments and supports diverse learning activities.`,
    category: defaultCategory,
    subcategory: 'Writing Instruments',
    brand: 'EduSupply Pro',
    model: 'ES-2024-01',
    serialNumber: `SN${generateId()}`,
    barcode: `UPC${generateId()}`,
    
    // Quantity and inventory management
    quantity: defaultQuantity,
    unit: 'pieces',
    
    // Condition and status tracking
    condition: defaultCondition,
    status: SupplyStatus.AVAILABLE,
    
    // Location and facility management
    location: defaultLocation,
    
    // Supplier and procurement information
    supplier: defaultSupplier,
    procurement: defaultProcurement,
    specifications: defaultSpecifications,
    
    // Allocation and usage tracking
    allocations: [],
    maintenanceHistory: [],
    
    // Documentation and media
    photos: defaultPhotos,
    documents: [],
    
    // Asset lifecycle and financial tracking
    lifecycle: defaultLifecycle,
    
    // Categorization and searchability
    tags: ['classroom', 'writing', 'student-supplies', 'basic-needs'],
    
    // Extended metadata for educational context
    metadata: defaultMetadata,
    
    // Compliance and accountability
    auditTrail: defaultAuditTrail,
    
    // BaseEntity properties for database operations
    createdAt: currentTimestamp - (30 * 24 * 60 * 60 * 1000),
    updatedAt: currentTimestamp,
    syncStatus: 'synced' as SyncStatus,
    
    // Apply any test-specific overrides to supply data
    ...overrides
  };
  
  // Validate complete supply object for educational compliance and data integrity
  // This ensures all test data meets business requirements and validation rules
  if (mockSupply.quantity.total < 0) {
    mockSupply.quantity.total = 0;
    mockSupply.quantity.available = 0;
    mockSupply.quantity.allocated = 0;
  }
  
  return mockSupply;
}

/**
 * Factory function to create a realistic AllocationRecord object with recipient information, 
 * tracking details, and educational context for testing allocation management functionality
 * including approval workflows, return tracking, and educational compliance.
 * 
 * @param overrides - Partial AllocationRecord object for test-specific customization
 * @returns Complete AllocationRecord object with recipient details and educational workflow data
 */
export function createMockAllocation(overrides: Partial<AllocationRecord> = {}): AllocationRecord {
  // Generate unique allocation ID with consistent format
  const allocationId = overrides.allocationId || `${ALLOCATION_ID_PREFIX}${generateId()}`;
  
  // Set current timestamp for realistic allocation tracking
  const currentTimestamp = Date.now();
  
  // Set supply ID reference for allocation tracking
  const supplyId = overrides.supplyId || `${SUPPLY_ID_PREFIX}${generateId()}`;
  
  // Define allocation type (student, class, teacher, facility, department)
  const allocationType = overrides.allocationType || AllocationType.STUDENT;
  
  // Create allocation target with recipient entity information
  const defaultTarget: AllocationTarget = {
    entityId: `STU${generateId()}`,
    entityType: 'student',
    entityName: 'Emily Rodriguez',
    contactInfo: {
      primaryContact: 'Maria Rodriguez',
      email: 'maria.rodriguez@email.com',
      phone: '+1-555-0156',
      emergencyContact: '+1-555-0157'
    },
    responsibility: {
      responsiblePerson: 'Emily Rodriguez',
      responsibleRole: 'Student',
      liabilityAmount: 25.00,
      insuranceCoverage: false,
      signedAgreement: true,
      agreementDate: currentTimestamp - (1 * 24 * 60 * 60 * 1000)
    }
  };
  
  // Set allocation quantity with validation against supply availability
  const quantity = overrides.quantity || 2;
  
  // Define allocation purpose and educational justification
  const purpose = overrides.purpose || 'Mathematics class assignments and homework completion';
  
  // Set allocation status based on workflow stage
  const allocationStatus = overrides.status || AllocationStatus.ALLOCATED;
  
  // Add allocating user information and timestamp
  const allocatedBy = overrides.allocatedBy || MOCK_USER_IDS[1];
  const allocationDate = overrides.allocationDate || (currentTimestamp - (5 * 24 * 60 * 60 * 1000));
  
  // Include expected and actual return dates for tracking
  const expectedReturnDate = overrides.expectedReturnDate || (currentTimestamp + (14 * 24 * 60 * 60 * 1000));
  const actualReturnDate = overrides.actualReturnDate || null;
  
  // Add approval workflow information if required
  const approvedBy = overrides.approvedBy || MOCK_USER_IDS[0];
  const approvalDate = overrides.approvalDate || (currentTimestamp - (4 * 24 * 60 * 60 * 1000));
  
  // Create allocation notes and educational context
  const notes = overrides.notes || 'Student requires pencils for daily mathematics assignments. Parent informed of responsibility for care and return.';
  
  // Create allocation metadata with educational context
  const metadata = {
    priority: 'normal' as const,
    tags: ['student-allocation', 'classroom-supplies', 'temporary'],
    customFields: {
      gradeLevel: '3rd Grade',
      teacher: 'Ms. Smith',
      classroom: 'Room 201',
      subject: 'Mathematics',
      academicYear: MOCK_ACADEMIC_YEAR
    },
    cost: null,
    budgetCode: null,
    projectCode: null
  };
  
  // Create the complete AllocationRecord object
  const mockAllocation: AllocationRecord = {
    // Core allocation identification
    allocationId,
    supplyId,
    allocationType,
    allocatedTo: defaultTarget,
    
    // Allocation details and tracking
    quantity,
    purpose,
    status: allocationStatus,
    
    // User and date tracking
    allocatedBy,
    allocationDate,
    expectedReturnDate,
    actualReturnDate,
    
    // Approval workflow
    approvedBy,
    approvalDate,
    
    // Condition tracking
    returnCondition: null,
    
    // Documentation and notes
    notes,
    photos: [],
    metadata,
    
    // BaseEntity properties for database operations
    createdAt: allocationDate,
    updatedAt: currentTimestamp,
    syncStatus: 'synced' as SyncStatus,
    
    // Apply any test-specific overrides to allocation data
    ...overrides
  };
  
  // Validate allocation object for educational workflow compliance
  if (mockAllocation.quantity <= 0) {
    mockAllocation.quantity = 1;
  }
  
  return mockAllocation;
}

/**
 * Factory function specifically for creating technology equipment supplies with technical 
 * specifications, warranty information, and power requirements for testing high-value 
 * educational technology asset management and compliance tracking.
 * 
 * @param overrides - Partial Supply object for test-specific customization
 * @returns Technology supply object with technical specifications and warranty data
 */
export function createMockSupplyTechnology(overrides: Partial<Supply> = {}): Supply {
  // Generate technology supply with TECHNOLOGY_EQUIPMENT category
  const baseSupply = createMockSupply({
    category: SupplyCategory.TECHNOLOGY_EQUIPMENT,
    itemName: 'Student iPad - 10.9" Wi-Fi 64GB',
    description: 'Educational tablet designed for classroom learning with robust parental controls and educational app compatibility.',
    brand: 'Apple',
    model: 'iPad Air (5th generation)',
    serialNumber: `IPAD${generateId()}`,
    quantity: {
      available: 20,
      allocated: 10,
      total: 30,
      minimum: 5,
      maximum: 50,
      reorderPoint: 8,
      lastUpdated: Date.now()
    },
    condition: ConditionStatus.EXCELLENT,
    ...overrides
  });
  
  // Add detailed technical specifications including model and serial number
  baseSupply.specifications = {
    dimensions: {
      length: 9.74,
      width: 7.02,
      height: 0.24,
      unit: 'in'
    },
    weight: {
      value: 1.02,
      unit: 'lb'
    },
    material: 'Aluminum body with glass screen',
    color: 'Space Gray',
    
    // Include power requirements and battery information
    powerRequirements: {
      voltage: 5,
      amperage: 2,
      wattage: 20,
      frequency: null,
      batteryLife: '10 hours typical use',
      chargingMethod: 'USB-C to USB-C cable or wireless charging'
    },
    
    // Add operating conditions and environmental requirements
    operatingConditions: {
      temperatureRange: {
        min: 32,
        max: 95,
        unit: 'F'
      },
      humidityRange: {
        min: 5,
        max: 95,
        unit: '%'
      },
      storageConditions: 'Store in protective case when not in use. Avoid extreme temperatures.',
      handlingInstructions: 'Handle with care. Use screen protectors. Charge regularly.',
      hazardousClassification: null
    },
    
    // Include safety certifications and compliance standards
    safetyRating: 'FCC Certified, ENERGY STAR Qualified',
    certifications: ['FCC', 'CE', 'ENERGY STAR', 'RoHS', 'WEEE'],
    specifications: {
      processor: 'Apple M1 chip',
      memory: '8GB unified memory',
      storage: '64GB',
      display: '10.9-inch Liquid Retina display',
      camera: '12MP Ultra Wide front camera, 12MP Wide back camera',
      connectivity: '802.11ax Wi-Fi 6, Bluetooth 5.0',
      sensors: 'Touch ID, three-axis gyro, accelerometer, ambient light sensor',
      operatingSystem: 'iPadOS 17',
      educationalApps: 'Compatible with Apple School Manager and classroom apps'
    }
  };
  
  // Set warranty information with provider and expiry dates
  if (baseSupply.supplier?.warranty) {
    baseSupply.supplier.warranty = {
      hasWarranty: true,
      warrantyPeriod: 24,
      warrantyUnit: 'months',
      warrantyExpiry: Date.now() + (24 * 30 * 24 * 60 * 60 * 1000), // 24 months
      warrantyProvider: 'Apple Inc.',
      warrantyTerms: 'Limited warranty covering manufacturing defects. AppleCare+ available for accidental damage.',
      warrantyDocument: 'apple_warranty_ipad_2024.pdf'
    };
  }
  
  // Add maintenance schedule and calibration requirements
  baseSupply.maintenanceHistory = [];
  
  // Apply enhanced audit requirements for technology equipment
  const technologyAuditEntry: SupplyAuditEntry = {
    auditId: `${AUDIT_ID_PREFIX}${generateId()}`,
    supplyId: baseSupply.supplyId,
    action: AuditAction.CREATED,
    userId: MOCK_USER_IDS[3],
    userName: 'Technology Coordinator',
    userRole: 'it_support',
    timestamp: Date.now() - (10 * 24 * 60 * 60 * 1000),
    description: 'High-value technology equipment registered with enhanced security tracking',
    changes: {
      fieldName: 'technology_asset',
      oldValue: null,
      newValue: 'Technology asset created with enhanced tracking',
      changeType: 'create'
    },
    ipAddress: '192.168.1.105',
    deviceInfo: 'Educational Technology Management System',
    sessionId: `SESSION${generateId()}`,
    relatedEntities: [
      {
        entityType: 'staff',
        entityId: MOCK_USER_IDS[3],
        entityName: 'Technology Coordinator',
        relationship: 'technology_manager'
      }
    ],
    complianceImpact: true,
    costImpact: baseSupply.procurement.totalCost
  };
  
  baseSupply.auditTrail.push(technologyAuditEntry);
  
  // Update metadata for technology-specific educational context
  if (baseSupply.metadata) {
    baseSupply.metadata.criticality = 'high';
    baseSupply.metadata.customFields = {
      ...baseSupply.metadata.customFields,
      deviceType: 'tablet',
      managementProfile: 'Apple School Manager',
      restrictedApps: true,
      parentalControls: true,
      assetTag: `TECH${generateId()}`,
      insuranceRequired: true,
      replacementCost: 429.00
    };
    baseSupply.metadata.subjectAreas = ['All Subjects', 'Digital Literacy', 'STEM'];
    baseSupply.metadata.gradeLevels = ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
  }
  
  // Validate technology-specific compliance requirements are met
  return baseSupply;
}

/**
 * Factory function for creating supplies with low stock levels for testing inventory alerts 
 * and procurement workflows including reorder point triggers, supplier notifications, and 
 * educational impact assessments for continuous learning support.
 * 
 * @param overrides - Partial Supply object for test-specific customization
 * @returns Supply object with low stock quantity for testing alert and procurement systems
 */
export function createMockSupplyLowStock(overrides: Partial<Supply> = {}): Supply {
  // Generate supply with quantity below reorder point threshold
  const baseSupply = createMockSupply({
    itemName: 'Copy Paper - Letter Size 500 Sheets',
    category: SupplyCategory.OFFICE_SUPPLIES,
    quantity: {
      available: 3,
      allocated: 2,
      total: 5,
      minimum: 10,
      maximum: 100,
      reorderPoint: 15,
      lastUpdated: Date.now()
    },
    status: SupplyStatus.OUT_OF_STOCK,
    ...overrides
  });
  
  // Set appropriate reorder point and maximum quantity levels
  const urgentQuantity: SupplyQuantity = {
    available: 3,
    allocated: 2,
    total: 5,
    minimum: 10,
    maximum: 100,
    reorderPoint: 15,
    lastUpdated: Date.now()
  };
  
  baseSupply.quantity = urgentQuantity;
  
  // Add procurement recommendations and supplier information
  if (baseSupply.supplier) {
    baseSupply.supplier.name = 'Reliable Office Supplies Inc.';
    baseSupply.supplier.rating = 4.8;
    baseSupply.supplier.contact.primaryContact = 'David Chen';
    baseSupply.supplier.contact.email = 'david.chen@reliableoffice.com';
    baseSupply.supplier.paymentTerms = 'NET 15 days - expedited delivery available';
  }
  
  // Include usage history and consumption patterns
  if (baseSupply.metadata) {
    baseSupply.metadata.customFields = {
      ...baseSupply.metadata.customFields,
      averageMonthlyUsage: 25,
      lastOrderDate: Date.now() - (45 * 24 * 60 * 60 * 1000),
      lastOrderQuantity: 50,
      leadTimeDays: 3,
      expeditedDeliveryAvailable: true,
      criticalSupply: true,
      usageTrend: 'increasing',
      seasonalDemand: 'high during back-to-school'
    };
    
    // Set priority level for procurement planning
    baseSupply.metadata.criticality = 'critical';
    
    // Add educational impact assessment for low stock situation
    baseSupply.metadata.educationalValue = 'Essential for daily classroom operations, assignments, and communication with parents';
  }
  
  // Create alert metadata for notification systems
  const lowStockAuditEntry: SupplyAuditEntry = {
    auditId: `${AUDIT_ID_PREFIX}${generateId()}`,
    supplyId: baseSupply.supplyId,
    action: AuditAction.STATUS_CHANGED,
    userId: 'SYSTEM_AUTO',
    userName: 'Automated Inventory System',
    userRole: 'system',
    timestamp: Date.now(),
    description: 'Supply quantity dropped below reorder point - urgent procurement required',
    changes: {
      fieldName: 'status',
      oldValue: 'AVAILABLE',
      newValue: 'OUT_OF_STOCK',
      changeType: 'update'
    },
    ipAddress: null,
    deviceInfo: 'Inventory Management System',
    sessionId: `AUTO_SESSION${generateId()}`,
    relatedEntities: [
      {
        entityType: 'facility',
        entityId: MOCK_FACILITY_IDS[0],
        entityName: 'Main Academic Building',
        relationship: 'location_affected'
      }
    ],
    complianceImpact: false,
    costImpact: null
  };
  
  baseSupply.auditTrail.push(lowStockAuditEntry);
  
  // Apply low stock status and inventory management flags
  baseSupply.tags.push('low-stock', 'urgent-reorder', 'critical-supply');
  
  // Validate low stock scenario for realistic test conditions
  return baseSupply;
}

/**
 * Factory function to create SupplyConflictData for testing sync conflict resolution in 
 * offline-first scenarios with various conflict types including quantity mismatches, 
 * allocation conflicts, and condition differences with educational priority resolution.
 * 
 * @param localSupply - Local version of supply data for conflict comparison
 * @param remoteSupply - Remote version of supply data for conflict comparison
 * @param conflictType - Type of sync conflict to simulate
 * @returns Complete conflict scenario for testing sync resolution mechanisms
 */
export function createConflictScenario(
  localSupply: Supply,
  remoteSupply: Supply,
  conflictType: ConflictType
): SupplyConflictData {
  // Generate unique conflict ID for tracking resolution
  const conflictId = `CONFLICT${generateId()}`;
  
  // Set local and remote supply data for comparison
  const currentTimestamp = Date.now();
  
  // Classify conflict type (quantity, allocation, condition, status, location)
  let localData: Partial<Supply> = {};
  let remoteData: Partial<Supply> = {};
  
  // Determine conflicting fields and data differences based on conflict type
  switch (conflictType) {
    case ConflictType.QUANTITY_MISMATCH:
      localData = {
        quantity: {
          ...localSupply.quantity,
          available: 15,
          total: 20
        },
        updatedAt: currentTimestamp - (60000) // 1 minute ago
      };
      remoteData = {
        quantity: {
          ...remoteSupply.quantity,
          available: 18,
          total: 25
        },
        updatedAt: currentTimestamp - (30000) // 30 seconds ago
      };
      break;
      
    case ConflictType.ALLOCATION_CONFLICT:
      localData = {
        allocations: [createMockAllocation({ supplyId: localSupply.supplyId, quantity: 5 })],
        quantity: { ...localSupply.quantity, allocated: 5 },
        updatedAt: currentTimestamp - (120000) // 2 minutes ago
      };
      remoteData = {
        allocations: [createMockAllocation({ supplyId: remoteSupply.supplyId, quantity: 7 })],
        quantity: { ...remoteSupply.quantity, allocated: 7 },
        updatedAt: currentTimestamp - (90000) // 1.5 minutes ago
      };
      break;
      
    case ConflictType.CONDITION_DIFFERENCE:
      localData = {
        condition: ConditionStatus.GOOD,
        updatedAt: currentTimestamp - (300000) // 5 minutes ago
      };
      remoteData = {
        condition: ConditionStatus.FAIR,
        updatedAt: currentTimestamp - (180000) // 3 minutes ago
      };
      break;
      
    case ConflictType.STATUS_CHANGE:
      localData = {
        status: SupplyStatus.AVAILABLE,
        updatedAt: currentTimestamp - (240000) // 4 minutes ago
      };
      remoteData = {
        status: SupplyStatus.UNDER_MAINTENANCE,
        updatedAt: currentTimestamp - (120000) // 2 minutes ago
      };
      break;
      
    case ConflictType.LOCATION_CONFLICT:
      localData = {
        location: {
          ...localSupply.location,
          room: 'Room 201',
          shelf: 'Cabinet A-1'
        },
        updatedAt: currentTimestamp - (180000) // 3 minutes ago
      };
      remoteData = {
        location: {
          ...remoteSupply.location,
          room: 'Room 205',
          shelf: 'Cabinet B-3'
        },
        updatedAt: currentTimestamp - (60000) // 1 minute ago
      };
      break;
      
    default:
      localData = { updatedAt: currentTimestamp - (120000) };
      remoteData = { updatedAt: currentTimestamp - (60000) };
  }
  
  // Set appropriate resolution strategy based on conflict type and educational priority
  let resolutionStrategy;
  switch (conflictType) {
    case ConflictType.QUANTITY_MISMATCH:
      resolutionStrategy = 'manual_review'; // Quantity conflicts need manual verification
      break;
    case ConflictType.CONDITION_DIFFERENCE:
      resolutionStrategy = 'latest_wins'; // Most recent condition assessment takes precedence
      break;
    case ConflictType.ALLOCATION_CONFLICT:
      resolutionStrategy = 'supply_officer_priority'; // Supply officer resolves allocation conflicts
      break;
    default:
      resolutionStrategy = 'latest_wins';
  }
  
  // Add metadata for conflict detection and resolution timing
  // Include user context for resolution decision tracking
  // Set manual review requirements for complex conflicts
  // Apply educational priority rules for conflict resolution
  const conflictData: SupplyConflictData = {
    conflictId,
    supplyId: localSupply.supplyId,
    conflictType,
    localData,
    remoteData,
    detectedAt: currentTimestamp,
    resolutionStrategy: resolutionStrategy as any,
    resolvedAt: null,
    resolvedBy: null,
    resolutionNotes: null
  };
  
  // Validate conflict scenario for realistic test conditions
  return conflictData;
}

/**
 * Generate a comprehensive set of related supply data including diverse categories, 
 * allocation records, and audit trails for performance and bulk operation testing
 * with realistic educational scenarios and compliance requirements.
 * 
 * @param supplyCount - Number of supplies to generate for bulk testing
 * @param schoolId - School identifier for educational context
 * @returns Object containing arrays of supplies, allocations, conflicts, photos, and audit entries
 */
export function generateSupplyDataSet(
  supplyCount: number,
  schoolId: string = MOCK_SCHOOL_ID
): {
  supplies: Supply[];
  allocations: AllocationRecord[];
  conflicts: SupplyConflictData[];
  photos: SupplyPhoto[];
  audits: SupplyAuditEntry[];
} {
  const supplies: Supply[] = [];
  const allocations: AllocationRecord[] = [];
  const conflicts: SupplyConflictData[] = [];
  const photos: SupplyPhoto[] = [];
  const audits: SupplyAuditEntry[] = [];
  
  // Generate specified number of supplies with diverse categories and conditions
  const categories = Object.values(SupplyCategory);
  const statuses = Object.values(SupplyStatus);
  const conditions = Object.values(ConditionStatus);
  
  for (let i = 0; i < supplyCount; i++) {
    // Ensure appropriate distribution across all educational supply categories
    const categoryIndex = i % categories.length;
    const statusIndex = i % statuses.length;
    const conditionIndex = i % conditions.length;
    
    const supply = createMockSupply({
      category: categories[categoryIndex],
      status: statuses[statusIndex],
      condition: conditions[conditionIndex] as ConditionStatus,
      quantity: {
        available: Math.floor(Math.random() * 50) + 1,
        allocated: Math.floor(Math.random() * 10),
        total: 0, // Will be calculated
        minimum: Math.floor(Math.random() * 10) + 5,
        maximum: Math.floor(Math.random() * 100) + 50,
        reorderPoint: Math.floor(Math.random() * 20) + 10,
        lastUpdated: Date.now() - (Math.random() * 30 * 24 * 60 * 60 * 1000)
      }
    });
    
    // Calculate total quantity properly
    supply.quantity.total = supply.quantity.available + supply.quantity.allocated;
    
    supplies.push(supply);
    
    // Generate corresponding allocation records for allocated supplies
    if (supply.quantity.allocated > 0) {
      const allocationTypes = Object.values(AllocationType);
      const allocationStatuses = Object.values(AllocationStatus);
      
      for (let j = 0; j < Math.min(supply.quantity.allocated, 3); j++) {
        const allocation = createMockAllocation({
          supplyId: supply.supplyId,
          allocationType: allocationTypes[j % allocationTypes.length],
          status: allocationStatuses[j % allocationStatuses.length],
          quantity: Math.floor(supply.quantity.allocated / Math.max(supply.quantity.allocated, 1))
        });
        allocations.push(allocation);
      }
    }
    
    // Create sync conflict scenarios for offline testing (10% of supplies)
    if (i % 10 === 0 && i > 0) {
      const conflictTypes = Object.values(ConflictType);
      const conflictType = conflictTypes[i % conflictTypes.length];
      
      const localSupply = { ...supply };
      const remoteSupply = { ...supply };
      
      const conflict = createConflictScenario(localSupply, remoteSupply, conflictType);
      conflicts.push(conflict);
    }
    
    // Generate photo documentation for visual asset tracking (50% of supplies)
    if (i % 2 === 0) {
      const photo: SupplyPhoto = {
        photoId: `PHOTO${generateId()}`,
        filename: `supply_${supply.supplyId}_${Date.now()}.jpg`,
        url: `${DEFAULT_PHOTO_URL}supply_${supply.supplyId}.jpg`,
        thumbnailUrl: `${DEFAULT_THUMBNAIL_URL}supply_${supply.supplyId}_thumb.jpg`,
        caption: `Photo documentation for ${supply.itemName}`,
        category: PhotoCategory.GENERAL,
        metadata: {
          fileSize: Math.floor(Math.random() * 5000000) + 1000000, // 1-5MB
          dimensions: {
            width: 1920 + Math.floor(Math.random() * 1080),
            height: 1080 + Math.floor(Math.random() * 720)
          },
          format: 'JPEG',
          compression: 80 + Math.floor(Math.random() * 15),
          deviceInfo: {
            model: ['iPhone 13', 'Samsung Galaxy S22', 'Google Pixel 6'][Math.floor(Math.random() * 3)],
            operatingSystem: ['iOS 16.0', 'Android 12', 'Android 13'][Math.floor(Math.random() * 3)],
            browser: 'Mobile Safari',
            cameraSpecs: '12MP'
          },
          checksum: `sha256:${generateId()}`
        },
        takenBy: MOCK_USER_IDS[Math.floor(Math.random() * MOCK_USER_IDS.length)],
        takenAt: Date.now() - (Math.random() * 90 * 24 * 60 * 60 * 1000),
        gpsLocation: supply.location.gpsCoordinates,
        isPublic: Math.random() > 0.3,
        relatedAllocation: null,
        relatedMaintenance: null
      };
      photos.push(photo);
    }
    
    // Create comprehensive audit trail entries for all operations
    const auditEntry: SupplyAuditEntry = {
      auditId: `${AUDIT_ID_PREFIX}${generateId()}`,
      supplyId: supply.supplyId,
      action: [AuditAction.CREATED, AuditAction.UPDATED, AuditAction.ALLOCATED][Math.floor(Math.random() * 3)],
      userId: MOCK_USER_IDS[Math.floor(Math.random() * MOCK_USER_IDS.length)],
      userName: `User ${Math.floor(Math.random() * 100)}`,
      userRole: ['teacher', 'supply_officer', 'principal', 'maintenance'][Math.floor(Math.random() * 4)],
      timestamp: Date.now() - (Math.random() * 180 * 24 * 60 * 60 * 1000),
      description: `Bulk data generation audit entry for testing purposes`,
      changes: {
        fieldName: 'bulk_generation',
        oldValue: null,
        newValue: 'Generated for testing',
        changeType: 'create'
      },
      ipAddress: `192.168.1.${Math.floor(Math.random() * 254) + 1}`,
      deviceInfo: 'Test Data Generation System',
      sessionId: `SESSION${generateId()}`,
      relatedEntities: [],
      complianceImpact: Math.random() > 0.8,
      costImpact: supply.procurement.totalCost
    };
    audits.push(auditEntry);
  }
  
  // Ensure data relationships and referential integrity
  // Include low stock items for alert testing (10% of supplies)
  const lowStockCount = Math.floor(supplyCount * 0.1);
  for (let i = 0; i < lowStockCount; i++) {
    const lowStockSupply = createMockSupplyLowStock();
    supplies[i] = lowStockSupply; // Replace some regular supplies with low stock ones
  }
  
  // Include technology supplies for high-value asset testing (5% of supplies)
  const technologyCount = Math.floor(supplyCount * 0.05);
  for (let i = 0; i < technologyCount; i++) {
    const technologySupply = createMockSupplyTechnology();
    supplies[supplies.length - 1 - i] = technologySupply; // Replace from end
  }
  
  // Validate complete dataset for educational realism and compliance
  return {
    supplies,
    allocations,
    conflicts,
    photos,
    audits
  };
}

// ===================================================================
// PREDEFINED MOCK SUPPLY OBJECTS
// ===================================================================

/**
 * Mock classroom supply (pencils, paper, etc.) for testing basic educational supply workflows
 */
export const mockSupplyClassroom: Supply = createMockSupply({
  category: SupplyCategory.CLASSROOM_SUPPLIES,
  itemName: 'Premium #2 Pencils - Pack of 12',
  description: 'High-quality wooden pencils with latex-free erasers. Perfect for standardized testing and daily classroom use.',
  quantity: {
    available: 25,
    allocated: 5,
    total: 30,
    minimum: 10,
    maximum: 100,
    reorderPoint: 15,
    lastUpdated: Date.now()
  },
  condition: ConditionStatus.EXCELLENT,
  status: SupplyStatus.AVAILABLE
});

/**
 * Mock technology equipment (tablets, laptops) for testing high-value asset management and warranty tracking
 */
export const mockSupplyTechnology: Supply = createMockSupplyTechnology();

/**
 * Mock textbook supply for testing educational content resource management and allocation workflows
 */
export const mockSupplyTextbook: Supply = createMockSupply({
  category: SupplyCategory.TEXTBOOKS,
  itemName: 'Elementary Mathematics - Grade 3 Student Edition',
  description: 'Comprehensive mathematics textbook aligned with Common Core standards. Includes practice exercises and assessment tools.',
  brand: 'McGraw Hill Education',
  model: 'Math Connects Grade 3',
  quantity: {
    available: 28,
    allocated: 12,
    total: 40,
    minimum: 30,
    maximum: 45,
    reorderPoint: 32,
    lastUpdated: Date.now()
  },
  condition: ConditionStatus.GOOD,
  status: SupplyStatus.ALLOCATED
});

/**
 * Mock laboratory equipment for testing specialized educational equipment and safety compliance
 */
export const mockSupplyLaboratory: Supply = createMockSupply({
  category: SupplyCategory.LABORATORY_EQUIPMENT,
  itemName: 'Student Microscope - 400x Magnification',
  description: 'Educational microscope designed for elementary and middle school science classes. Includes LED illumination and storage case.',
  brand: 'AmScope',
  model: 'M30-ABS-KT2-W',
  serialNumber: `MICRO${generateId()}`,
  quantity: {
    available: 8,
    allocated: 4,
    total: 12,
    minimum: 6,
    maximum: 15,
    reorderPoint: 8,
    lastUpdated: Date.now()
  },
  condition: ConditionStatus.VERY_GOOD,
  status: SupplyStatus.AVAILABLE
});

/**
 * Mock sports equipment for testing physical education resource management and safety tracking
 */
export const mockSupplySports: Supply = createMockSupply({
  category: SupplyCategory.SPORTS_EQUIPMENT,
  itemName: 'Basketball - Official Size 7',
  description: 'Official size basketball for middle and high school physical education classes and team practice.',
  brand: 'Spalding',
  model: 'NBA Official Game Ball',
  quantity: {
    available: 10,
    allocated: 6,
    total: 16,
    minimum: 8,
    maximum: 20,
    reorderPoint: 10,
    lastUpdated: Date.now()
  },
  condition: ConditionStatus.GOOD,
  status: SupplyStatus.ALLOCATED
});

/**
 * Mock medical supplies for testing health and safety compliance and controlled substance tracking
 */
export const mockSupplyMedical: Supply = createMockSupply({
  category: SupplyCategory.MEDICAL_SUPPLIES,
  itemName: 'Digital Thermometer - Non-Contact Infrared',
  description: 'Professional-grade non-contact thermometer for health screening and medical office use. FDA approved.',
  brand: 'Braun',
  model: 'ThermoScan 7',
  serialNumber: `THERMO${generateId()}`,
  quantity: {
    available: 3,
    allocated: 2,
    total: 5,
    minimum: 2,
    maximum: 6,
    reorderPoint: 3,
    lastUpdated: Date.now()
  },
  condition: ConditionStatus.EXCELLENT,
  status: SupplyStatus.AVAILABLE
});

/**
 * Mock supply with low stock levels for testing inventory alerts and procurement workflows
 */
export const mockSupplyLowStock: Supply = createMockSupplyLowStock();

/**
 * Mock damaged supply for testing condition assessment and maintenance workflows
 */
export const mockSupplyDamaged: Supply = createMockSupply({
  itemName: 'Classroom Projector - Needs Repair',
  category: SupplyCategory.TECHNOLOGY_EQUIPMENT,
  condition: ConditionStatus.POOR,
  status: SupplyStatus.DAMAGED,
  quantity: {
    available: 0,
    allocated: 0,
    total: 1,
    minimum: 1,
    maximum: 3,
    reorderPoint: 2,
    lastUpdated: Date.now()
  }
});

/**
 * Mock allocated supply for testing allocation tracking and return management workflows
 */
export const mockSupplyAllocated: Supply = createMockSupply({
  itemName: 'Scientific Calculator - TI-84 Plus',
  category: SupplyCategory.TECHNOLOGY_EQUIPMENT,
  status: SupplyStatus.ALLOCATED,
  quantity: {
    available: 0,
    allocated: 15,
    total: 15,
    minimum: 10,
    maximum: 20,
    reorderPoint: 12,
    lastUpdated: Date.now()
  },
  allocations: [
    createMockAllocation({
      allocationType: AllocationType.CLASS,
      status: AllocationStatus.ALLOCATED,
      quantity: 15,
      allocatedTo: {
        entityId: 'CLASS_MATH_101',
        entityType: 'class',
        entityName: 'Advanced Mathematics - Room 301',
        contactInfo: {
          primaryContact: 'Dr. Sarah Wilson',
          email: 'sarah.wilson@school.edu',
          phone: '+1-555-0198',
          emergencyContact: '+1-555-0199'
        },
        responsibility: {
          responsiblePerson: 'Dr. Sarah Wilson',
          responsibleRole: 'Mathematics Teacher',
          liabilityAmount: 1200.00,
          insuranceCoverage: true,
          signedAgreement: true,
          agreementDate: Date.now() - (7 * 24 * 60 * 60 * 1000)
        }
      }
    })
  ]
});

// ===================================================================
// ALLOCATION TEST OBJECTS
// ===================================================================

/**
 * Mock allocation to student for testing individual student supply distribution workflows
 */
export const mockAllocationToStudent: AllocationRecord = createMockAllocation({
  allocationType: AllocationType.STUDENT,
  status: AllocationStatus.ALLOCATED,
  quantity: 2,
  purpose: 'Individual student assignment completion and homework support'
});

/**
 * Mock allocation to class for testing classroom-wide supply distribution and management
 */
export const mockAllocationToClass: AllocationRecord = createMockAllocation({
  allocationType: AllocationType.CLASS,
  status: AllocationStatus.APPROVED,
  quantity: 25,
  allocatedTo: {
    entityId: 'CLASS_ART_202',
    entityType: 'class',
    entityName: 'Art Class - Grade 4',
    contactInfo: {
      primaryContact: 'Ms. Jennifer Martinez',
      email: 'jennifer.martinez@school.edu',
      phone: '+1-555-0176',
      emergencyContact: '+1-555-0177'
    },
    responsibility: {
      responsiblePerson: 'Ms. Jennifer Martinez',
      responsibleRole: 'Art Teacher',
      liabilityAmount: 150.00,
      insuranceCoverage: false,
      signedAgreement: true,
      agreementDate: Date.now() - (3 * 24 * 60 * 60 * 1000)
    }
  },
  purpose: 'Classroom art project supplies for quarterly creative expression unit'
});

/**
 * Mock allocation to facility for testing infrastructure supply management and maintenance
 */
export const mockAllocationToFacility: AllocationRecord = createMockAllocation({
  allocationType: AllocationType.FACILITY,
  status: AllocationStatus.ALLOCATED,
  quantity: 10,
  allocatedTo: {
    entityId: MOCK_FACILITY_IDS[1],
    entityType: 'facility',
    entityName: 'Science Laboratory Building',
    contactInfo: {
      primaryContact: 'Mike Rodriguez',
      email: 'mike.rodriguez@school.edu',
      phone: '+1-555-0134',
      emergencyContact: '+1-555-0135'
    },
    responsibility: {
      responsiblePerson: 'Mike Rodriguez',
      responsibleRole: 'Facilities Manager',
      liabilityAmount: 500.00,
      insuranceCoverage: true,
      signedAgreement: true,
      agreementDate: Date.now() - (14 * 24 * 60 * 60 * 1000)
    }
  },
  purpose: 'Laboratory maintenance and equipment upkeep supplies'
});

/**
 * Mock overdue allocation for testing return tracking and accountability workflows
 */
export const mockAllocationOverdue: AllocationRecord = createMockAllocation({
  status: AllocationStatus.OVERDUE,
  allocationDate: Date.now() - (21 * 24 * 60 * 60 * 1000), // 21 days ago
  expectedReturnDate: Date.now() - (7 * 24 * 60 * 60 * 1000), // 7 days ago
  actualReturnDate: null,
  notes: 'Supply return is overdue. Multiple reminder notices sent to responsible party.'
});

// ===================================================================
// CONFLICT SCENARIO TEST OBJECTS
// ===================================================================

/**
 * Mock quantity conflict for testing sync conflict resolution in supply count discrepancies
 */
export const mockSupplyConflictQuantity: SupplyConflictData = createConflictScenario(
  mockSupplyClassroom,
  mockSupplyClassroom,
  ConflictType.QUANTITY_MISMATCH
);

/**
 * Mock condition conflict for testing sync resolution in supply condition assessment differences
 */
export const mockSupplyConflictCondition: SupplyConflictData = createConflictScenario(
  mockSupplyTechnology,
  mockSupplyTechnology,
  ConflictType.CONDITION_DIFFERENCE
);

/**
 * Mock location conflict for testing sync resolution in supply location tracking discrepancies
 */
export const mockSupplyConflictLocation: SupplyConflictData = createConflictScenario(
  mockSupplyLaboratory,
  mockSupplyLaboratory,
  ConflictType.LOCATION_CONFLICT
);

// ===================================================================
// COMPREHENSIVE DATASETS FOR BULK TESTING
// ===================================================================

/**
 * Comprehensive array of mock supplies representing diverse categories and statuses for bulk operations and performance testing
 */
export const mockSuppliesDataset: Supply[] = generateSupplyDataSet(50, MOCK_SCHOOL_ID).supplies;

/**
 * Array of invalid supply data for testing validation rules, error handling, and data integrity scenarios
 */
export const mockInvalidSupplyData: Partial<Supply>[] = [
  // Invalid quantity values
  {
    itemName: 'Invalid Quantity Supply',
    quantity: {
      available: -5, // Negative quantity
      allocated: 10,
      total: 5, // Total less than allocated
      minimum: 0,
      maximum: 0,
      reorderPoint: 0,
      lastUpdated: Date.now()
    }
  },
  
  // Missing required fields
  {
    // Missing itemName and category
    description: 'Supply missing required fields',
    quantity: {
      available: 5,
      allocated: 0,
      total: 5,
      minimum: 2,
      maximum: 10,
      reorderPoint: 3,
      lastUpdated: Date.now()
    }
  },
  
  // Invalid condition rating
  {
    itemName: 'Invalid Condition Supply',
    category: SupplyCategory.OTHER,
    condition: 10 as ConditionStatus, // Invalid condition value
    quantity: {
      available: 3,
      allocated: 0,
      total: 3,
      minimum: 1,
      maximum: 5,
      reorderPoint: 2,
      lastUpdated: Date.now()
    }
  },
  
  // Invalid cost values
  {
    itemName: 'Invalid Cost Supply',
    category: SupplyCategory.OFFICE_SUPPLIES,
    procurement: {
      purchaseOrderId: 'PO001',
      invoiceNumber: 'INV001',
      purchaseDate: Date.now(),
      receivedDate: null,
      unitCost: -25.50, // Negative cost
      totalCost: null,
      currency: 'USD',
      fundingSource: 'Test Fund',
      budgetCategory: 'Test Category',
      approvedBy: MOCK_USER_IDS[0],
      procuredBy: MOCK_USER_IDS[1]
    } as ProcurementInfo,
    quantity: {
      available: 1,
      allocated: 0,
      total: 1,
      minimum: 1,
      maximum: 5,
      reorderPoint: 2,
      lastUpdated: Date.now()
    }
  }
];

// ===================================================================
// VALIDATION TEST OBJECTS
// ===================================================================

/**
 * Valid supply validation result for testing successful validation scenarios
 */
export const mockValidSupplyValidation: SupplyValidation = {
  isValid: true,
  errors: [],
  warnings: [],
  validatedAt: Date.now(),
  validatedBy: MOCK_USER_IDS[0]
};

/**
 * Invalid supply validation result with comprehensive error reporting for testing validation failure scenarios
 */
export const mockInvalidSupplyValidation: SupplyValidation = {
  isValid: false,
  errors: [
    {
      field: 'itemName',
      message: 'Item name is required and must be between 2 and 200 characters',
      code: 'REQUIRED_FIELD_MISSING',
      severity: 'error',
      suggestion: 'Please provide a descriptive item name for the supply'
    },
    {
      field: 'quantity.available',
      message: 'Available quantity cannot be negative',
      code: 'INVALID_QUANTITY',
      severity: 'error',
      suggestion: 'Ensure available quantity is zero or positive'
    },
    {
      field: 'condition',
      message: 'Condition rating must be between 1 and 5',
      code: 'INVALID_CONDITION_RATING',
      severity: 'error',
      suggestion: 'Use condition ratings: 1 (Poor), 2 (Fair), 3 (Good), 4 (Very Good), 5 (Excellent)'
    }
  ],
  warnings: [
    {
      field: 'reorderPoint',
      message: 'Reorder point is not set, which may lead to stock shortages',
      suggestion: 'Consider setting a reorder point based on usage patterns',
      impact: 'moderate'
    },
    {
      field: 'photos',
      message: 'No photos attached for visual identification',
      suggestion: 'Add photos to help with supply identification and condition assessment',
      impact: 'minor'
    }
  ],
  validatedAt: Date.now(),
  validatedBy: MOCK_USER_IDS[0]
};