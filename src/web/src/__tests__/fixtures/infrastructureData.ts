// Comprehensive Infrastructure Test Fixture for PWA School Management System
// Provides realistic facility data, GPS coordinates, condition assessments, 
// maintenance records, and compliance scenarios for testing infrastructure management

import {
  Infrastructure,
  FacilityType,
  FacilityCondition,
  FacilityStatus,
  MaintenanceType,
  MaintenanceStatus,
  MaintenancePriority,
  InspectionType,
  InspectionStatus,
  PhotoCategory,
  DocumentType,
  AuditAction,
  FacilitySystem,
  AssessmentPriority,
  ConditionAssessment,
  MaintenanceRecord,
  GPSCoordinates,
  SyncStatus,
  FacilityLocation,
  FacilityAddress,
  FacilitySpecifications,
  FacilityCapacity,
  SafetyInformation,
  AccessibilityFeatures,
  UtilityServices,
  FacilityPhoto,
  FacilityDocument,
  FacilityMetadata,
  InfrastructureAuditEntry,
  SystemCondition,
  ConditionIssue,
  MaintenanceRecommendation,
  ComplianceStatus,
  ContractorInfo,
  MaintenanceCost,
  MaintenancePart,
  WarrantyInfo
} from '../../types/infrastructure';

import {
  INFRASTRUCTURE_VALIDATION
} from '../../constants/validation';

// =============================================================================
// GLOBAL MOCK CONSTANTS
// =============================================================================

// Mock school GPS center coordinates (NYC area for testing)
const MOCK_SCHOOL_GPS_CENTER = { latitude: 40.7128, longitude: -74.0060 };

// Total number of mock facilities for comprehensive testing
const MOCK_FACILITY_COUNT = 25;

// Mock GPS accuracy for testing location precision
const GPS_ACCURACY_METERS = 5.0;

// Quarterly condition assessment schedule for testing
const CONDITION_ASSESSMENT_INTERVAL_DAYS = 90;

// Cost range for maintenance testing scenarios
const MAINTENANCE_COST_RANGE = { min: 100, max: 50000 };

// Current timestamp for consistent test data
const CURRENT_TIMESTAMP = Date.now();

// Academic year for test data context
const CURRENT_ACADEMIC_YEAR = new Date().getFullYear();

// =============================================================================
// UTILITY FUNCTIONS FOR MOCK DATA GENERATION
// =============================================================================

/**
 * Generates realistic GPS coordinates with specified accuracy for testing 
 * facility location tracking and emergency response coordination
 */
export function createMockGPSCoordinates(
  baseLat: number,
  baseLng: number,
  accuracyMeters: number = GPS_ACCURACY_METERS
): GPSCoordinates {
  // Generate GPS coordinates within accuracy radius of base coordinates
  const latOffset = (Math.random() - 0.5) * (accuracyMeters / 111320); // ~111.32km per degree
  const lngOffset = (Math.random() - 0.5) * (accuracyMeters / (111320 * Math.cos(baseLat * Math.PI / 180)));
  
  // Add realistic GPS accuracy metadata with precision up to 6 decimal places
  const latitude = Number((baseLat + latOffset).toFixed(6));
  const longitude = Number((baseLng + lngOffset).toFixed(6));
  
  // Set current timestamp for coordinate capture time
  const timestamp = CURRENT_TIMESTAMP - Math.floor(Math.random() * 86400000); // Within last 24 hours
  
  // Assign GPS source type based on accuracy level (GPS, network, manual)
  let source: 'gps' | 'network' | 'manual' = 'gps';
  if (accuracyMeters > 10) source = 'network';
  if (accuracyMeters > 50) source = 'manual';
  
  // Validate coordinate format and precision requirements
  const coordinatePattern = INFRASTRUCTURE_VALIDATION.GPS_COORDINATES.LATITUDE.VALIDATION_PATTERN;
  if (!coordinatePattern.test(latitude.toString()) || !coordinatePattern.test(longitude.toString())) {
    console.warn('Generated coordinates may not meet validation pattern requirements');
  }
  
  // Return complete GPS coordinate object with metadata
  return {
    latitude,
    longitude,
    altitude: Math.floor(Math.random() * 100), // Random altitude 0-100m
    accuracy: accuracyMeters,
    timestamp,
    source
  };
}

/**
 * Creates mock condition assessment data with realistic facility evaluation,
 * photo documentation references, and maintenance recommendations
 */
export function generateMockConditionAssessment(
  facilityId: string,
  overallCondition: FacilityCondition,
  assessorId: string = 'ASSESSOR_001'
): ConditionAssessment {
  // Generate unique assessment ID with consistent format
  const assessmentId = `ASSESS_${facilityId}_${Date.now().toString().slice(-6)}`;
  
  // Create realistic assessment date within academic year
  const assessmentDate = CURRENT_TIMESTAMP - Math.floor(Math.random() * 7776000000); // Within last 90 days
  
  // Generate system-level condition evaluations for HVAC, electrical, plumbing
  const systemConditions: SystemCondition[] = [
    {
      systemType: FacilitySystem.ELECTRICAL,
      condition: Math.max(1, overallCondition + Math.floor(Math.random() * 3) - 1) as FacilityCondition,
      notes: 'Electrical system inspection completed',
      lastMaintenance: assessmentDate - 2592000000, // 30 days ago
      nextMaintenance: assessmentDate + 7776000000 // 90 days from assessment
    },
    {
      systemType: FacilitySystem.HVAC,
      condition: Math.max(1, overallCondition + Math.floor(Math.random() * 3) - 1) as FacilityCondition,
      notes: 'HVAC system performance within acceptable range',
      lastMaintenance: assessmentDate - 5184000000, // 60 days ago
      nextMaintenance: assessmentDate + 5184000000 // 60 days from assessment
    },
    {
      systemType: FacilitySystem.PLUMBING,
      condition: Math.max(1, overallCondition + Math.floor(Math.random() * 3) - 1) as FacilityCondition,
      notes: 'Plumbing infrastructure functioning properly',
      lastMaintenance: assessmentDate - 1296000000, // 15 days ago
      nextMaintenance: assessmentDate + 15552000000 // 180 days from assessment
    }
  ];
  
  // Create condition issues with severity levels and safety risk indicators
  const issues: ConditionIssue[] = [];
  if (overallCondition <= FacilityCondition.FAIR) {
    issues.push({
      issueId: `ISSUE_${assessmentId}_001`,
      description: 'Minor wear on flooring requires attention',
      systemType: FacilitySystem.FLOORING,
      severity: 'minor',
      safetyRisk: false,
      affectsUsability: false,
      reportedAt: assessmentDate,
      reportedBy: assessorId,
      resolvedAt: null,
      resolution: null,
      photos: [`photo_${facilityId}_floor_001.jpg`],
      estimatedCost: Math.floor(Math.random() * 2000) + 500
    });
  }
  
  if (overallCondition <= FacilityCondition.POOR) {
    issues.push({
      issueId: `ISSUE_${assessmentId}_002`,
      description: 'HVAC filter replacement overdue',
      systemType: FacilitySystem.HVAC,
      severity: 'moderate',
      safetyRisk: false,
      affectsUsability: true,
      reportedAt: assessmentDate,
      reportedBy: assessorId,
      resolvedAt: null,
      resolution: null,
      photos: [`photo_${facilityId}_hvac_001.jpg`],
      estimatedCost: Math.floor(Math.random() * 500) + 100
    });
  }
  
  // Generate maintenance recommendations with priority and cost estimates
  const recommendations: MaintenanceRecommendation[] = [
    {
      recommendationId: `REC_${assessmentId}_001`,
      description: 'Schedule routine maintenance for optimal performance',
      systemType: FacilitySystem.STRUCTURAL,
      maintenanceType: MaintenanceType.ROUTINE,
      priority: MaintenancePriority.NORMAL,
      estimatedCost: Math.floor(Math.random() * 1000) + 200,
      estimatedDuration: Math.floor(Math.random() * 8) + 2, // 2-10 hours
      suggestedDate: assessmentDate + 2592000000, // 30 days from assessment
      requiresSpecialist: false,
      specialistType: null,
      notes: 'Preventive maintenance to maintain facility condition'
    }
  ];
  
  if (overallCondition <= FacilityCondition.FAIR) {
    recommendations.push({
      recommendationId: `REC_${assessmentId}_002`,
      description: 'Address flooring wear issues',
      systemType: FacilitySystem.FLOORING,
      maintenanceType: MaintenanceType.CORRECTIVE,
      priority: MaintenancePriority.HIGH,
      estimatedCost: Math.floor(Math.random() * 5000) + 1000,
      estimatedDuration: Math.floor(Math.random() * 16) + 8, // 8-24 hours
      suggestedDate: assessmentDate + 1296000000, // 15 days from assessment
      requiresSpecialist: true,
      specialistType: 'Flooring Contractor',
      notes: 'Flooring replacement required for safety and aesthetics'
    });
  }
  
  // Add photo references for visual condition documentation
  const photos = [
    `assessment_${facilityId}_overview.jpg`,
    `assessment_${facilityId}_detail_001.jpg`,
    `assessment_${facilityId}_systems.jpg`
  ];
  
  // Include compliance status for regulatory requirements
  const compliance: ComplianceStatus[] = [
    {
      regulationType: 'Fire Safety',
      status: InspectionStatus.PASSED,
      lastCheck: assessmentDate - 7776000000, // 90 days before assessment
      nextCheck: assessmentDate + 31536000000, // 1 year from assessment
      certificateNumber: `FIRE_CERT_${facilityId}`,
      expiryDate: assessmentDate + 31536000000,
      notes: 'Fire safety systems operational and compliant'
    },
    {
      regulationType: 'ADA Compliance',
      status: InspectionStatus.PASSED,
      lastCheck: assessmentDate - 15552000000, // 180 days before assessment
      nextCheck: assessmentDate + 31536000000, // 1 year from assessment
      certificateNumber: `ADA_CERT_${facilityId}`,
      expiryDate: assessmentDate + 31536000000,
      notes: 'Accessibility features meet ADA requirements'
    }
  ];
  
  // Set next assessment due date based on condition and facility type
  const nextAssessmentDue = assessmentDate + (CONDITION_ASSESSMENT_INTERVAL_DAYS * 24 * 60 * 60 * 1000);
  
  // Return comprehensive condition assessment object
  return {
    assessmentId,
    facilityId,
    overallCondition,
    assessmentDate,
    assessedBy: assessorId,
    assessorRole: 'Facility Inspector',
    systemConditions,
    issues,
    recommendations,
    photos,
    notes: `Comprehensive assessment completed. Overall condition: ${FacilityCondition[overallCondition]}`,
    nextAssessmentDue,
    estimatedCost: recommendations.reduce((sum, rec) => sum + (rec.estimatedCost || 0), 0),
    priority: overallCondition <= FacilityCondition.POOR ? AssessmentPriority.HIGH : AssessmentPriority.NORMAL,
    compliance,
    createdAt: assessmentDate,
    updatedAt: assessmentDate,
    syncStatus: 'synced' as SyncStatus
  };
}

/**
 * Creates mock maintenance records with work order details, cost tracking,
 * contractor information, and condition improvement documentation
 */
export function generateMockMaintenanceRecord(
  facilityId: string,
  maintenanceType: MaintenanceType,
  status: MaintenanceStatus = MaintenanceStatus.COMPLETED
): MaintenanceRecord {
  // Generate unique maintenance ID and work order number
  const maintenanceId = `MAINT_${facilityId}_${Date.now().toString().slice(-6)}`;
  const workOrderId = `WO_${maintenanceId}`;
  
  // Create realistic scheduled and completion dates
  const scheduledDate = CURRENT_TIMESTAMP - Math.floor(Math.random() * 15552000000); // Within last 180 days
  const startedDate = status !== MaintenanceStatus.SCHEDULED ? scheduledDate + Math.floor(Math.random() * 86400000) : null;
  const completedDate = status === MaintenanceStatus.COMPLETED ? (startedDate || scheduledDate) + Math.floor(Math.random() * 604800000) : null;
  
  // Generate maintenance cost breakdown with labor, materials, equipment
  const laborCost = Math.floor(Math.random() * 2000) + 500;
  const materialCost = Math.floor(Math.random() * 1500) + 200;
  const equipmentCost = Math.floor(Math.random() * 500);
  const contractorCost = maintenanceType === MaintenanceType.EMERGENCY ? Math.floor(Math.random() * 3000) + 1000 : 0;
  
  const cost: MaintenanceCost = {
    laborCost,
    materialCost,
    equipmentCost,
    contractorCost,
    totalCost: laborCost + materialCost + equipmentCost + contractorCost,
    currency: 'USD',
    budgetCategory: 'Facility Maintenance',
    fundingSource: 'Operational Budget'
  };
  
  // Add contractor information with licensing and insurance details
  let contractor: ContractorInfo | null = null;
  if (contractorCost > 0) {
    contractor = {
      contractorId: `CONTRACTOR_${Math.floor(Math.random() * 1000)}`,
      name: 'Professional Facility Services LLC',
      contact: {
        primaryContact: 'John Smith',
        email: 'john.smith@profacilityservices.com',
        phone: '(555) 123-4567',
        emergencyPhone: '(555) 987-6543',
        address: '123 Service Street, New York, NY 10001'
      },
      specialization: ['HVAC', 'Electrical', 'Plumbing', 'General Maintenance'],
      licenseNumber: 'LIC123456789',
      insuranceInfo: 'General Liability: $2M, Workers Comp: Current',
      rating: 4.5
    };
  }
  
  // Create parts used list with specifications and warranty information
  const partsUsed: MaintenancePart[] = [];
  if (materialCost > 0) {
    partsUsed.push({
      partName: 'Air Filter - HEPA Grade',
      partNumber: 'AF-HEPA-20x25x1',
      manufacturer: 'FilterTech Industries',
      quantity: Math.floor(Math.random() * 5) + 1,
      unitCost: 45.99,
      totalCost: 45.99 * (Math.floor(Math.random() * 5) + 1),
      supplier: 'Industrial Supply Co.',
      warrantyPeriod: 365 // 1 year warranty
    });
  }
  
  // Document condition before and after maintenance work
  const conditionBefore = Math.floor(Math.random() * 3) + 1 as FacilityCondition; // 1-3 (Poor to Good)
  const conditionAfter = Math.min(5, conditionBefore + Math.floor(Math.random() * 2) + 1) as FacilityCondition;
  
  // Add photo references for before/after documentation
  const photos = [
    `maintenance_${facilityId}_before.jpg`,
    `maintenance_${facilityId}_work_progress.jpg`,
    `maintenance_${facilityId}_after.jpg`
  ];
  
  // Include warranty information for work performed
  const warrantyInfo: WarrantyInfo = {
    hasWarranty: true,
    warrantyPeriod: 12,
    warrantyUnit: 'months',
    warrantyExpiry: (completedDate || CURRENT_TIMESTAMP) + (365 * 24 * 60 * 60 * 1000), // 1 year
    warrantyProvider: contractor?.name || 'School District Maintenance',
    warrantyTerms: 'Full parts and labor coverage for 12 months',
    warrantyDocument: `warranty_${maintenanceId}.pdf`
  };
  
  // Set follow-up requirements and next maintenance schedule
  const followUpRequired = maintenanceType === MaintenanceType.EMERGENCY || conditionAfter < FacilityCondition.GOOD;
  const followUpDate = followUpRequired ? (completedDate || CURRENT_TIMESTAMP) + (30 * 24 * 60 * 60 * 1000) : null;
  const nextMaintenanceDate = (completedDate || CURRENT_TIMESTAMP) + (90 * 24 * 60 * 60 * 1000); // 90 days
  
  // Return comprehensive maintenance record with audit trail
  return {
    maintenanceId,
    facilityId,
    workOrderId,
    type: maintenanceType,
    systemType: FacilitySystem.HVAC, // Default to HVAC for testing
    title: `${MaintenanceType[maintenanceType]} Maintenance - ${facilityId}`,
    description: `${maintenanceType} maintenance performed on facility systems including inspection, cleaning, and component replacement as required.`,
    priority: maintenanceType === MaintenanceType.EMERGENCY ? MaintenancePriority.EMERGENCY : MaintenancePriority.NORMAL,
    scheduledDate,
    startedDate,
    completedDate,
    status,
    assignedTo: 'MAINT_STAFF_001',
    performedBy: contractor ? contractor.contact.primaryContact : 'School Maintenance Team',
    contractor,
    cost,
    partsUsed,
    conditionBefore,
    conditionAfter,
    photos,
    documents: [`work_order_${workOrderId}.pdf`, `cost_summary_${maintenanceId}.pdf`],
    notes: `Maintenance completed successfully. Condition improved from ${FacilityCondition[conditionBefore]} to ${FacilityCondition[conditionAfter]}.`,
    followUpRequired,
    followUpDate,
    nextMaintenanceDate,
    warrantyInfo,
    createdAt: scheduledDate - 86400000, // Created 1 day before scheduled
    updatedAt: completedDate || startedDate || scheduledDate,
    syncStatus: 'synced' as SyncStatus
  };
}

/**
 * Factory function to generate mock facilities with type-specific characteristics,
 * realistic naming conventions, appropriate capacity limits, and educational facility standards
 */
export function generateMockFacilityByType(
  facilityType: FacilityType,
  index: number,
  baseCoordinates: GPSCoordinates = createMockGPSCoordinates(MOCK_SCHOOL_GPS_CENTER.latitude, MOCK_SCHOOL_GPS_CENTER.longitude)
): Infrastructure {
  // Generate facility name based on type and educational naming conventions
  const facilityNames = {
    [FacilityType.CLASSROOM]: `Classroom ${String.fromCharCode(65 + Math.floor(index / 10))}${(index % 10) + 1}`,
    [FacilityType.LABORATORY]: `Science Lab ${index + 1}`,
    [FacilityType.LIBRARY]: `Library ${index > 0 ? index + 1 : ''}`.trim(),
    [FacilityType.GYMNASIUM]: `Gymnasium ${index > 0 ? index + 1 : ''}`.trim(),
    [FacilityType.CAFETERIA]: `Cafeteria ${index > 0 ? index + 1 : ''}`.trim(),
    [FacilityType.AUDITORIUM]: `Main Auditorium ${index > 0 ? index + 1 : ''}`.trim(),
    [FacilityType.RESTROOM]: `Restroom ${Math.floor(index / 2) + 1}${index % 2 === 0 ? 'A' : 'B'}`,
    [FacilityType.ADMINISTRATIVE_OFFICE]: `Administrative Office ${index + 1}`,
    [FacilityType.TEACHERS_LOUNGE]: `Teachers Lounge ${index > 0 ? index + 1 : ''}`.trim(),
    [FacilityType.STORAGE_ROOM]: `Storage Room ${index + 1}`,
    [FacilityType.PLAYGROUND]: `Playground Area ${index + 1}`,
    [FacilityType.SPORTS_FIELD]: `Athletic Field ${index + 1}`,
    [FacilityType.PARKING_LOT]: `Parking Lot ${String.fromCharCode(65 + index)}`,
    [FacilityType.MEDICAL_ROOM]: `Nurse's Office ${index > 0 ? index + 1 : ''}`.trim(),
    [FacilityType.COMPUTER_LAB]: `Computer Lab ${index + 1}`,
    [FacilityType.ART_ROOM]: `Art Studio ${index + 1}`,
    [FacilityType.MUSIC_ROOM]: `Music Room ${index + 1}`,
    [FacilityType.COUNSELOR_OFFICE]: `Counselor Office ${index + 1}`,
    [FacilityType.PRINCIPAL_OFFICE]: 'Principal Office',
    [FacilityType.RECEPTION_AREA]: 'Main Reception',
    [FacilityType.CORRIDOR]: `Corridor ${String.fromCharCode(65 + Math.floor(index / 4))}-${index % 4 + 1}`,
    [FacilityType.STAIRWAY]: `Stairwell ${String.fromCharCode(65 + index)}`,
    [FacilityType.UTILITY_ROOM]: `Utility Room ${index + 1}`,
    [FacilityType.SECURITY_OFFICE]: 'Security Office',
    [FacilityType.OTHER]: `Facility ${index + 1}`
  };
  
  const facilityName = facilityNames[facilityType];
  const facilityId = `FAC_${facilityType.toUpperCase()}_${String(index + 1).padStart(3, '0')}`;
  const facilityCode = `${facilityType.substring(0, 3).toUpperCase()}${String(index + 1).padStart(2, '0')}`;
  
  // Set appropriate capacity limits based on facility type and educational standards
  const capacityLimits = {
    [FacilityType.CLASSROOM]: { max: 30, standard: 25, current: Math.floor(Math.random() * 25) + 15 },
    [FacilityType.LABORATORY]: { max: 24, standard: 20, current: Math.floor(Math.random() * 20) + 12 },
    [FacilityType.LIBRARY]: { max: 100, standard: 80, current: Math.floor(Math.random() * 80) + 20 },
    [FacilityType.GYMNASIUM]: { max: 500, standard: 400, current: Math.floor(Math.random() * 400) + 100 },
    [FacilityType.CAFETERIA]: { max: 300, standard: 250, current: Math.floor(Math.random() * 250) + 100 },
    [FacilityType.AUDITORIUM]: { max: 800, standard: 600, current: Math.floor(Math.random() * 600) + 200 },
    [FacilityType.RESTROOM]: { max: 15, standard: 12, current: Math.floor(Math.random() * 12) + 3 },
    [FacilityType.ADMINISTRATIVE_OFFICE]: { max: 10, standard: 8, current: Math.floor(Math.random() * 8) + 2 },
    [FacilityType.TEACHERS_LOUNGE]: { max: 25, standard: 20, current: Math.floor(Math.random() * 20) + 5 },
    [FacilityType.STORAGE_ROOM]: { max: 5, standard: 3, current: Math.floor(Math.random() * 3) + 1 },
    [FacilityType.PLAYGROUND]: { max: 200, standard: 150, current: Math.floor(Math.random() * 150) + 50 },
    [FacilityType.SPORTS_FIELD]: { max: 1000, standard: 800, current: Math.floor(Math.random() * 800) + 200 },
    [FacilityType.PARKING_LOT]: { max: 150, standard: 120, current: Math.floor(Math.random() * 120) + 50 },
    [FacilityType.MEDICAL_ROOM]: { max: 8, standard: 6, current: Math.floor(Math.random() * 6) + 2 },
    [FacilityType.COMPUTER_LAB]: { max: 30, standard: 25, current: Math.floor(Math.random() * 25) + 15 },
    [FacilityType.ART_ROOM]: { max: 25, standard: 20, current: Math.floor(Math.random() * 20) + 10 },
    [FacilityType.MUSIC_ROOM]: { max: 40, standard: 30, current: Math.floor(Math.random() * 30) + 15 },
    [FacilityType.COUNSELOR_OFFICE]: { max: 4, standard: 3, current: Math.floor(Math.random() * 3) + 1 },
    [FacilityType.PRINCIPAL_OFFICE]: { max: 6, standard: 4, current: Math.floor(Math.random() * 4) + 2 },
    [FacilityType.RECEPTION_AREA]: { max: 20, standard: 15, current: Math.floor(Math.random() * 15) + 5 },
    [FacilityType.CORRIDOR]: { max: 100, standard: 80, current: Math.floor(Math.random() * 80) + 20 },
    [FacilityType.STAIRWAY]: { max: 50, standard: 40, current: Math.floor(Math.random() * 40) + 10 },
    [FacilityType.UTILITY_ROOM]: { max: 3, standard: 2, current: Math.floor(Math.random() * 2) + 1 },
    [FacilityType.SECURITY_OFFICE]: { max: 5, standard: 4, current: Math.floor(Math.random() * 4) + 1 },
    [FacilityType.OTHER]: { max: 20, standard: 15, current: Math.floor(Math.random() * 15) + 5 }
  };
  
  const capacity = capacityLimits[facilityType];
  
  // Create type-specific specifications (dimensions, equipment, features)
  const yearBuilt = CURRENT_ACADEMIC_YEAR - Math.floor(Math.random() * 30); // Built within last 30 years
  const area = facilityType === FacilityType.GYMNASIUM ? { value: 5000, unit: 'sqft' as const } :
               facilityType === FacilityType.CLASSROOM ? { value: 800, unit: 'sqft' as const } :
               facilityType === FacilityType.AUDITORIUM ? { value: 3000, unit: 'sqft' as const } :
               { value: Math.floor(Math.random() * 1500) + 500, unit: 'sqft' as const };
  
  const specifications: FacilitySpecifications = {
    area,
    dimensions: {
      length: Math.sqrt(area.value * 1.2),
      width: Math.sqrt(area.value * 0.8),
      height: facilityType === FacilityType.GYMNASIUM ? 20 : facilityType === FacilityType.AUDITORIUM ? 25 : 10,
      unit: 'ft'
    },
    ceilingHeight: facilityType === FacilityType.GYMNASIUM ? 20 : facilityType === FacilityType.AUDITORIUM ? 25 : 9,
    yearBuilt,
    constructionMaterial: 'Brick and Steel Frame',
    roofType: 'Membrane Roof',
    floorType: facilityType === FacilityType.GYMNASIUM ? 'Hardwood Sports Floor' : 
               facilityType === FacilityType.RESTROOM ? 'Ceramic Tile' : 'Vinyl Composite Tile',
    wallType: 'Drywall with Paint',
    insulation: 'R-19 Fiberglass',
    ventilation: 'HVAC with Air Filtration',
    naturalLighting: ![FacilityType.STORAGE_ROOM, FacilityType.UTILITY_ROOM].includes(facilityType),
    acoustics: facilityType === FacilityType.AUDITORIUM ? 'Professional Sound System' : 
               facilityType === FacilityType.MUSIC_ROOM ? 'Sound Dampening Panels' : null,
    specifications: {
      facilityType,
      educationalStandards: true,
      lastRenovation: yearBuilt + Math.floor(Math.random() * 15)
    }
  };
  
  // Generate GPS coordinates relative to base school location
  const gpsCoordinates = createMockGPSCoordinates(
    baseCoordinates.latitude,
    baseCoordinates.longitude,
    Math.floor(Math.random() * 100) + 10 // Within 10-110 meters of base
  );
  
  // Set realistic condition based on facility age and maintenance history
  const facilityAge = CURRENT_ACADEMIC_YEAR - yearBuilt;
  const baseCondition = facilityAge < 5 ? FacilityCondition.EXCELLENT :
                       facilityAge < 15 ? FacilityCondition.GOOD :
                       facilityAge < 25 ? FacilityCondition.FAIR : FacilityCondition.POOR;
  const condition = Math.max(1, baseCondition + Math.floor(Math.random() * 3) - 1) as FacilityCondition;
  
  // Create facility location with address and GPS
  const facilityAddress: FacilityAddress = {
    street: '123 Education Boulevard',
    city: 'New York',
    state: 'NY',
    zipCode: '10001',
    country: 'US',
    region: 'Manhattan'
  };
  
  const location: FacilityLocation = {
    building: 'Main Academic Building',
    floor: Math.floor(index / 8) + 1 > 1 ? `${Math.floor(index / 8) + 1}` : '1',
    wing: ['North', 'South', 'East', 'West'][index % 4],
    room: facilityCode,
    address: facilityAddress,
    gpsCoordinates,
    description: `${facilityName} located in the ${['North', 'South', 'East', 'West'][index % 4]} wing`,
    landmarks: ['Main Entrance', 'Fire Exit B', 'Elevator 2'],
    lastVerified: CURRENT_TIMESTAMP - Math.floor(Math.random() * 2592000000) // Within last 30 days
  };
  
  // Add safety equipment and accessibility features as appropriate
  const safetyInformation: SafetyInformation = {
    emergencyExits: [
      {
        exitId: `EXIT_${facilityId}_001`,
        location: 'North Wall',
        width: 3.5,
        isOperational: true,
        lastInspected: CURRENT_TIMESTAMP - Math.floor(Math.random() * 7776000000),
        notes: 'Primary emergency exit - clear and accessible'
      }
    ],
    fireExtinguishers: [
      {
        equipmentId: `FE_${facilityId}_001`,
        type: 'ABC Dry Chemical',
        location: 'Near Main Door',
        installDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 31536000000),
        lastInspected: CURRENT_TIMESTAMP - Math.floor(Math.random() * 2592000000),
        nextInspection: CURRENT_TIMESTAMP + 31536000000,
        status: 'operational',
        notes: 'Monthly inspection current'
      }
    ],
    firstAidKits: [
      {
        equipmentId: `FAK_${facilityId}_001`,
        type: 'Standard First Aid Kit',
        location: 'Wall Mount Near Door',
        installDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 31536000000),
        lastInspected: CURRENT_TIMESTAMP - Math.floor(Math.random() * 7776000000),
        nextInspection: CURRENT_TIMESTAMP + 7776000000,
        status: 'operational',
        notes: 'Fully stocked and current'
      }
    ],
    smokDetectors: [
      {
        equipmentId: `SD_${facilityId}_001`,
        type: 'Photoelectric Smoke Detector',
        location: 'Ceiling Center',
        installDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 31536000000),
        lastInspected: CURRENT_TIMESTAMP - Math.floor(Math.random() * 15552000000),
        nextInspection: CURRENT_TIMESTAMP + 15552000000,
        status: 'operational',
        notes: 'Battery replaced annually'
      }
    ],
    sprinklerSystem: ![FacilityType.PLAYGROUND, FacilityType.SPORTS_FIELD, FacilityType.PARKING_LOT].includes(facilityType),
    securityCameras: facilityType === FacilityType.CORRIDOR || facilityType === FacilityType.RECEPTION_AREA ? [
      {
        equipmentId: `CAM_${facilityId}_001`,
        type: 'IP Security Camera',
        location: 'Ceiling Corner',
        model: 'SecureTech Pro 4K',
        installDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 15552000000),
        status: 'active',
        lastMaintenance: CURRENT_TIMESTAMP - Math.floor(Math.random() * 7776000000),
        coverage: '180-degree field of view'
      }
    ] : [],
    alarmSystems: [
      {
        equipmentId: `ALARM_${facilityId}_001`,
        type: 'Fire Alarm System',
        location: 'Wall Panel',
        model: 'FireGuard Central',
        installDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 63072000000),
        status: 'active',
        lastMaintenance: CURRENT_TIMESTAMP - Math.floor(Math.random() * 15552000000),
        coverage: 'Full facility coverage'
      }
    ],
    hazardousAreas: [],
    safetyProtocols: ['Emergency Evacuation Procedure', 'Fire Safety Protocol', 'Lockdown Procedure'],
    lastSafetyInspection: CURRENT_TIMESTAMP - Math.floor(Math.random() * 31536000000)
  };
  
  // Include utility connections and HVAC system information
  const utilities: UtilityServices = {
    electricity: {
      provider: 'Metropolitan Electric',
      accountNumber: `ELEC_${facilityId}`,
      meterNumber: `MTR_${facilityId}_E`,
      capacity: '200A Service',
      installDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 157680000000), // Within 5 years
      lastInspection: CURRENT_TIMESTAMP - Math.floor(Math.random() * 31536000000),
      status: 'connected',
      emergencyShutoff: 'Electrical Room - Panel A'
    },
    water: {
      provider: 'City Water Department',
      accountNumber: `WATER_${facilityId}`,
      meterNumber: `MTR_${facilityId}_W`,
      capacity: '4 inch main',
      installDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 315360000000), // Within 10 years
      lastInspection: CURRENT_TIMESTAMP - Math.floor(Math.random() * 31536000000),
      status: 'connected',
      emergencyShutoff: 'Utility Room - Main Valve'
    },
    sewer: {
      provider: 'City Sanitation',
      accountNumber: `SEWER_${facilityId}`,
      meterNumber: null,
      capacity: '6 inch main',
      installDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 315360000000),
      lastInspection: CURRENT_TIMESTAMP - Math.floor(Math.random() * 31536000000),
      status: 'connected',
      emergencyShutoff: null
    },
    gas: null,
    internet: {
      provider: 'EduNet Services',
      accountNumber: `NET_${facilityId}`,
      meterNumber: null,
      capacity: 'Gigabit Fiber',
      installDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 63072000000),
      lastInspection: CURRENT_TIMESTAMP - Math.floor(Math.random() * 15552000000),
      status: 'connected',
      emergencyShutoff: null
    },
    phone: {
      provider: 'School District Telecom',
      accountNumber: `PHONE_${facilityId}`,
      meterNumber: null,
      capacity: 'Digital PBX',
      installDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 94608000000),
      lastInspection: CURRENT_TIMESTAMP - Math.floor(Math.random() * 31536000000),
      status: 'connected',
      emergencyShutoff: null
    },
    hvac: {
      systemType: 'Central Air with Heat',
      brand: 'HVAC Systems Pro',
      model: 'CentralMax 5000',
      installDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 157680000000),
      capacity: '5 Ton Unit',
      energyRating: 'SEER 16',
      lastMaintenance: CURRENT_TIMESTAMP - Math.floor(Math.random() * 7776000000),
      maintenanceSchedule: 'Quarterly filter change, annual inspection',
      filterChangeDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 2592000000),
      warrantyExpiry: CURRENT_TIMESTAMP + 31536000000
    },
    backupPower: facilityType === FacilityType.AUDITORIUM || facilityType === FacilityType.GYMNASIUM ? {
      type: 'generator',
      capacity: '50kW',
      fuelType: 'Natural Gas',
      runtime: '24 hours continuous',
      installDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 94608000000),
      lastTested: CURRENT_TIMESTAMP - Math.floor(Math.random() * 2592000000),
      testSchedule: 'Monthly',
      status: 'operational'
    } : null
  };
  
  // Generate compliance metadata for educational and safety regulations
  const metadata: FacilityMetadata = {
    buildingCode: `BC_${facilityId}`,
    permitNumber: `PERMIT_${facilityId}`,
    zoneClassification: 'Educational Use',
    propertyId: `PROP_${facilityId}`,
    architect: 'Educational Design Associates',
    contractor: 'Premier Construction Group',
    customFields: {
      educationalCapacity: capacity.max,
      lastUpgrade: yearBuilt + Math.floor(Math.random() * 10),
      energyEfficiencyRating: 'Energy Star Certified'
    },
    importSource: 'Facility Management System',
    lastPhysicalInspection: CURRENT_TIMESTAMP - Math.floor(Math.random() * 15552000000),
    inspectionFrequency: 'quarterly',
    compliance: {
      regulatoryRequirements: ['Fire Safety', 'ADA Compliance', 'Building Code', 'Educational Standards'],
      certifications: ['Fire Safety Certificate', 'ADA Compliance Certificate'],
      restrictions: [],
      lastComplianceCheck: CURRENT_TIMESTAMP - Math.floor(Math.random() * 31536000000),
      complianceNotes: 'All requirements current and up to date',
      accessibilityCompliance: true,
      fireCodeCompliance: true,
      healthCodeCompliance: true
    },
    energyRating: 'Energy Star',
    sustainabilityFeatures: ['LED Lighting', 'Programmable Thermostats', 'Low-Flow Water Fixtures']
  };
  
  // Add accessibility features for ADA compliance
  const accessibility: AccessibilityFeatures = {
    wheelchairAccessible: true,
    rampAccess: !['STAIRWAY', 'UTILITY_ROOM'].includes(facilityType.toUpperCase()),
    elevatorAccess: Math.floor(index / 8) + 1 > 1,
    accessibleRestrooms: facilityType === FacilityType.RESTROOM,
    accessibleParking: facilityType === FacilityType.PARKING_LOT,
    visualAids: [
      {
        type: 'Braille Signage',
        location: 'Main Door',
        description: 'Room identification in Braille',
        installDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 63072000000),
        status: 'operational'
      }
    ],
    hearingAids: facilityType === FacilityType.AUDITORIUM ? [
      {
        type: 'Hearing Loop System',
        location: 'Seating Area',
        description: 'Assistive listening system',
        installDate: CURRENT_TIMESTAMP - Math.floor(Math.random() * 94608000000),
        status: 'operational'
      }
    ] : [],
    brailleSignage: true,
    audioAnnouncements: facilityType === FacilityType.AUDITORIUM || facilityType === FacilityType.CAFETERIA,
    lastAccessibilityAudit: CURRENT_TIMESTAMP - Math.floor(Math.random() * 31536000000),
    complianceLevel: 'Full ADA Compliance'
  };
  
  // Create initial maintenance and inspection history
  const maintenanceHistory: MaintenanceRecord[] = [];
  const inspectionHistory = [];
  const photos: FacilityPhoto[] = [];
  const documents: FacilityDocument[] = [];
  const auditTrail: InfrastructureAuditEntry[] = [];
  
  // Add a sample maintenance record
  if (Math.random() > 0.3) { // 70% chance of having maintenance history
    maintenanceHistory.push(generateMockMaintenanceRecord(facilityId, MaintenanceType.ROUTINE));
  }
  
  // Return complete facility object with educational compliance
  return {
    facilityId,
    facilityName,
    description: `${facilityName} - Modern educational facility with full accessibility and safety features`,
    facilityType,
    facilityCode,
    location,
    specifications,
    capacity: {
      maxOccupancy: capacity.max,
      standardCapacity: capacity.standard,
      currentOccupancy: capacity.current,
      capacityType: 'seated',
      lastUpdated: CURRENT_TIMESTAMP - Math.floor(Math.random() * 86400000),
      notes: 'Capacity based on fire safety and educational standards'
    },
    condition,
    conditionAssessment: Math.random() > 0.5 ? generateMockConditionAssessment(facilityId, condition) : null,
    maintenanceHistory,
    inspectionHistory,
    photos,
    documents,
    safetyInformation,
    accessibility,
    utilities,
    status: FacilityStatus.ACTIVE,
    assignedTo: 'FACILITY_MANAGER_001',
    tags: [facilityType, 'educational', condition <= FacilityCondition.FAIR ? 'needs_attention' : 'good_condition'].filter(Boolean),
    metadata,
    auditTrail,
    createdAt: CURRENT_TIMESTAMP - Math.floor(Math.random() * 94608000000), // Created within last 3 years
    updatedAt: CURRENT_TIMESTAMP - Math.floor(Math.random() * 2592000000), // Updated within last 30 days
    syncStatus: 'synced' as SyncStatus
  };
}

/**
 * Generates comprehensive infrastructure test scenarios including emergency response,
 * maintenance workflows, condition deterioration, and compliance testing
 */
export function createInfrastructureTestScenarios(baseInfrastructure: Infrastructure[]) {
  // Create emergency response scenarios with facility evacuations and safety protocols
  const emergencyScenarios = baseInfrastructure.slice(0, 3).map(facility => ({
    scenarioId: `EMERGENCY_${facility.facilityId}`,
    facilityId: facility.facilityId,
    scenarioType: 'Fire Emergency',
    description: 'Comprehensive fire emergency response test',
    evacuationPlan: `Evacuate via ${facility.safetyInformation?.emergencyExits?.[0]?.location}`,
    emergencyContacts: ['Fire Department: 911', 'School Admin: (555) 123-4567'],
    expectedResponseTime: '5 minutes',
    safetyEquipment: facility.safetyInformation?.fireExtinguishers?.map(fe => fe.equipmentId) || [],
    validationCriteria: [
      'All occupants evacuated safely',
      'Emergency equipment accessible',
      'Communication systems functional',
      'First responder access clear'
    ]
  }));
  
  // Generate maintenance workflow scenarios with scheduling and completion tracking
  const maintenanceScenarios = baseInfrastructure.slice(3, 8).map(facility => ({
    scenarioId: `MAINTENANCE_${facility.facilityId}`,
    facilityId: facility.facilityId,
    workflowType: 'Preventive Maintenance',
    description: 'Routine maintenance workflow testing',
    maintenanceTasks: [
      'HVAC filter replacement',
      'Safety equipment inspection',
      'Lighting system check',
      'Plumbing inspection'
    ],
    scheduledDuration: '4 hours',
    requiredPersonnel: ['Maintenance Technician', 'Safety Inspector'],
    validationCriteria: [
      'Work order generated correctly',
      'Parts and materials allocated',
      'Personnel scheduled appropriately',
      'Completion documented with photos'
    ]
  }));
  
  // Create condition deterioration scenarios with assessment and intervention timelines
  const conditionScenarios = baseInfrastructure
    .filter(f => f.condition <= FacilityCondition.FAIR)
    .slice(0, 5)
    .map(facility => ({
      scenarioId: `CONDITION_${facility.facilityId}`,
      facilityId: facility.facilityId,
      deteriorationType: 'Gradual Wear',
      currentCondition: facility.condition,
      projectedCondition: Math.max(1, facility.condition - 1),
      interventionRequired: true,
      timelineWeeks: 12,
      costEstimate: Math.floor(Math.random() * 10000) + 2000,
      validationCriteria: [
        'Condition tracking accurate',
        'Intervention triggers functional',
        'Cost estimates realistic',
        'Timeline projections valid'
      ]
    }));
  
  return {
    emergencyResponse: emergencyScenarios,
    maintenanceWorkflows: maintenanceScenarios,
    conditionDeteriorations: conditionScenarios,
    complianceTests: baseInfrastructure.slice(0, 5).map(f => ({
      facilityId: f.facilityId,
      complianceType: 'ADA Accessibility',
      lastAudit: f.accessibility?.lastAccessibilityAudit,
      nextAudit: (f.accessibility?.lastAccessibilityAudit || 0) + 31536000000,
      complianceLevel: f.accessibility?.complianceLevel,
      validationCriteria: ['Wheelchair accessibility', 'Visual aids present', 'Hearing assistance available']
    }))
  };
}

// =============================================================================
// MAIN MOCK DATA GENERATION
// =============================================================================

// Generate comprehensive mock infrastructure data
const generateMockInfrastructure = (): Infrastructure[] => {
  const facilities: Infrastructure[] = [];
  
  // Create diverse facility types for comprehensive testing
  const facilityDistribution = [
    { type: FacilityType.CLASSROOM, count: 8 },
    { type: FacilityType.LABORATORY, count: 3 },
    { type: FacilityType.LIBRARY, count: 1 },
    { type: FacilityType.GYMNASIUM, count: 2 },
    { type: FacilityType.CAFETERIA, count: 1 },
    { type: FacilityType.AUDITORIUM, count: 1 },
    { type: FacilityType.RESTROOM, count: 4 },
    { type: FacilityType.ADMINISTRATIVE_OFFICE, count: 2 },
    { type: FacilityType.COMPUTER_LAB, count: 2 },
    { type: FacilityType.ART_ROOM, count: 1 }
  ];
  
  let facilityIndex = 0;
  for (const distribution of facilityDistribution) {
    for (let i = 0; i < distribution.count; i++) {
      facilities.push(generateMockFacilityByType(distribution.type, i, 
        createMockGPSCoordinates(MOCK_SCHOOL_GPS_CENTER.latitude, MOCK_SCHOOL_GPS_CENTER.longitude)));
      facilityIndex++;
    }
  }
  
  return facilities;
};

// Generate primary mock infrastructure data
export const mockInfrastructureData = generateMockInfrastructure();

// =============================================================================
// SPECIALIZED EXPORTS FOR TESTING SCENARIOS
// =============================================================================

// Filtered arrays for specific testing scenarios
export const testClassrooms = mockInfrastructureData.filter(f => f.facilityType === FacilityType.CLASSROOM);

export const testLaboratories = mockInfrastructureData.filter(f => f.facilityType === FacilityType.LABORATORY);

export const facilitiesInPoorCondition = mockInfrastructureData.filter(f => f.condition <= FacilityCondition.POOR);

export const facilitiesRequiringMaintenance = mockInfrastructureData.filter(f => 
  f.maintenanceHistory.length > 0 || f.condition <= FacilityCondition.FAIR
);

export const accessibleFacilities = mockInfrastructureData.filter(f => 
  f.accessibility?.wheelchairAccessible && f.accessibility?.accessibleRestrooms
);

export const emergencyResponseFacilities = mockInfrastructureData.filter(f => 
  f.safetyInformation?.emergencyExits && f.safetyInformation.emergencyExits.length > 0
);

// Generate mock condition assessments for all facilities
export const mockConditionAssessments: ConditionAssessment[] = mockInfrastructureData.map(facility => 
  generateMockConditionAssessment(facility.facilityId, facility.condition)
);

// Generate mock maintenance records for facilities requiring maintenance
export const mockMaintenanceRecords: MaintenanceRecord[] = facilitiesRequiringMaintenance.flatMap(facility => [
  generateMockMaintenanceRecord(facility.facilityId, MaintenanceType.ROUTINE),
  generateMockMaintenanceRecord(facility.facilityId, MaintenanceType.PREVENTIVE)
]);

// =============================================================================
// CONFLICT SCENARIOS FOR OFFLINE TESTING
// =============================================================================

export const infrastructureConflictScenarios = {
  conditionDiscrepancies: mockInfrastructureData.slice(0, 3).map(facility => ({
    facilityId: facility.facilityId,
    serverCondition: facility.condition,
    clientCondition: Math.max(1, facility.condition + Math.floor(Math.random() * 3) - 1) as FacilityCondition,
    conflictType: 'condition_rating_mismatch',
    lastModified: {
      server: CURRENT_TIMESTAMP - 3600000, // 1 hour ago
      client: CURRENT_TIMESTAMP - 1800000   // 30 minutes ago
    },
    resolutionStrategy: 'manual_review_required'
  })),
  
  maintenanceConflicts: mockMaintenanceRecords.slice(0, 2).map(record => ({
    maintenanceId: record.maintenanceId,
    facilityId: record.facilityId,
    serverStatus: record.status,
    clientStatus: MaintenanceStatus.COMPLETED,
    conflictType: 'maintenance_status_conflict',
    lastModified: {
      server: record.updatedAt,
      client: record.updatedAt + 900000 // 15 minutes later
    },
    resolutionStrategy: 'latest_timestamp_wins'
  })),
  
  gpsCoordinateVariations: mockInfrastructureData.slice(0, 4).map(facility => ({
    facilityId: facility.facilityId,
    serverCoordinates: facility.location.gpsCoordinates,
    clientCoordinates: createMockGPSCoordinates(
      facility.location.gpsCoordinates.latitude,
      facility.location.gpsCoordinates.longitude,
      15 // Higher accuracy variation
    ),
    conflictType: 'gps_coordinate_drift',
    accuracyThreshold: 10, // meters
    resolutionStrategy: 'highest_accuracy_wins'
  })),
  
  capacityDisagreements: testClassrooms.slice(0, 2).map(classroom => ({
    facilityId: classroom.facilityId,
    serverCapacity: classroom.capacity?.maxOccupancy,
    clientCapacity: (classroom.capacity?.maxOccupancy || 0) + Math.floor(Math.random() * 6) - 3,
    conflictType: 'capacity_limit_discrepancy',
    validationRequired: true,
    resolutionStrategy: 'administrator_approval_required'
  }))
};

// =============================================================================
// COMPREHENSIVE TEST SCENARIOS
// =============================================================================

export const comprehensiveTestScenarios = createInfrastructureTestScenarios(mockInfrastructureData);

// =============================================================================
// SCHOOL INFRASTRUCTURE SUMMARY
// =============================================================================

export const schoolInfrastructureSummary = {
  totalFacilities: mockInfrastructureData.length,
  
  facilityTypeSummary: Object.values(FacilityType).map(type => {
    const facilities = mockInfrastructureData.filter(f => f.facilityType === type);
    return {
      facilityType: type,
      count: facilities.length,
      totalCapacity: facilities.reduce((sum, f) => sum + (f.capacity?.maxOccupancy || 0), 0),
      averageCondition: facilities.length > 0 
        ? facilities.reduce((sum, f) => sum + f.condition, 0) / facilities.length 
        : 0,
      utilizationRate: facilities.length > 0
        ? facilities.reduce((sum, f) => sum + ((f.capacity?.currentOccupancy || 0) / (f.capacity?.maxOccupancy || 1)), 0) / facilities.length * 100
        : 0
    };
  }).filter(summary => summary.count > 0),
  
  conditionSummary: Object.values(FacilityCondition).map(condition => {
    const count = mockInfrastructureData.filter(f => f.condition === condition).length;
    return {
      condition,
      count,
      percentage: (count / mockInfrastructureData.length) * 100
    };
  }).filter(summary => summary.count > 0),
  
  maintenanceOverdue: mockInfrastructureData.filter(f => 
    f.maintenanceHistory.some(m => m.status === MaintenanceStatus.OVERDUE) ||
    f.condition <= FacilityCondition.POOR
  ).length,
  
  inspectionOverdue: mockInfrastructureData.filter(f => {
    const lastInspection = f.conditionAssessment?.assessmentDate || 0;
    const overdueDays = 120; // 120 days
    return (CURRENT_TIMESTAMP - lastInspection) > (overdueDays * 24 * 60 * 60 * 1000);
  }).length,
  
  totalCapacity: mockInfrastructureData.reduce((sum, f) => sum + (f.capacity?.maxOccupancy || 0), 0),
  
  utilizationRate: mockInfrastructureData.length > 0 
    ? mockInfrastructureData.reduce((sum, f) => sum + ((f.capacity?.currentOccupancy || 0) / (f.capacity?.maxOccupancy || 1)), 0) / mockInfrastructureData.length * 100
    : 0,
  
  lastUpdated: CURRENT_TIMESTAMP
};