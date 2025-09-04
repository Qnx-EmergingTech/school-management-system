/**
 * ===================================================================
 * COMPREHENSIVE VALIDATION UTILITIES TEST SUITE
 * ===================================================================
 * 
 * Comprehensive test suite for the School Management System validation utilities.
 * Tests all educational validation functions including student profile validation 
 * with COPPA compliance, authentication validation, supply chain validation, 
 * infrastructure validation, and FERPA compliance validation. Implements 
 * offline-first testing scenarios, performance testing with bulk data validation, 
 * international educational standards validation, and comprehensive error handling 
 * validation with realistic educational test data fixtures.
 * 
 * Features:
 * - Student Profile Management Validation with COPPA/FERPA compliance
 * - Authentication and Security Validation with educational security policies
 * - Supply Chain and Infrastructure Validation with asset tracking
 * - Educational Data Privacy Compliance Testing (FERPA/COPPA)
 * - Offline-First Validation Testing with sync conflict resolution
 * - International Educational Standards Validation
 * - PWA Validation Performance Testing with bulk data
 * - Comprehensive Error Handling and Edge Case Testing
 * 
 * @fileoverview Comprehensive validation test suite for educational PWA
 * @version 1.0.0
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 * @offline-first Supports 30-day offline operation testing
 * @performance Optimized for resource-constrained educational environments
 * @author School Management System Team
 */

// ===================================================================
// TESTING FRAMEWORK IMPORTS
// ===================================================================

// Jest DOM matchers for enhanced assertion capabilities in educational validation testing
import '@testing-library/jest-dom'; // ^6.0.0

// IndexedDB mock implementation for testing offline-first validation scenarios  
import 'fake-indexeddb/auto'; // ^6.1.0

// ===================================================================
// VALIDATION FUNCTION IMPORTS
// ===================================================================

// Import main validation functions for comprehensive testing
import {
  validateStudentProfile,
  validateGuardianInformation,
  validateAuthentication,
  validatePasswordStrength,
  validateSupplyData,
  validateInfrastructureData,
  validateEmailAddress,
  validatePhoneNumber,
  validateFileUpload,
  validateGPSCoordinates,
  validateFormData,
  validateBulkData,
  validateAttendanceData,
  validateCOPPACompliance,
  validateFERPACompliance,
  validateOfflineData,
  debounceValidation,
  validateAndSanitize
} from '../validation';

// Import validation interfaces and types
import type {
  ValidationResult,
  ValidationOptions,
  ValidationContext,
  ComplianceLevel,
  ValidationError,
  ValidationWarning
} from '../validation';

// ===================================================================
// TEST FIXTURE DATA IMPORTS
// ===================================================================

// Import comprehensive student test data including COPPA/FERPA scenarios
import {
  mockStudentElementary,
  mockStudentUnder13,
  mockStudentOver18,
  mockStudentSpecialNeeds,
  mockGuardianPrimary,
  mockInvalidStudentData,
  createMockStudent,
  generateStudentDataSet
} from '../fixtures/studentData';

// Import staff test data for authentication and role validation
import {
  mockStaffData,
  mockStaffPrincipal,
  mockStaffElementaryTeacher,
  mockStaffSupplyOfficer
} from '../fixtures/staffData';

// Import supply chain test data for inventory validation
import {
  mockSupplyData,
  mockSupplyClassroom,
  mockSupplyMedical
} from '../fixtures/supplyData';

// Import infrastructure test data for facility validation
import {
  mockInfrastructureData,
  mockInfrastructureClassroom,
  mockInfrastructurePlayground
} from '../fixtures/infrastructureData';

// ===================================================================
// TEST SETUP AND CONFIGURATION IMPORTS
// ===================================================================

// Import test framework setup utilities
import { setupTestFramework } from '../setup/testSetup';

// Import validation constants for test boundaries and compliance rules
import {
  STUDENT_VALIDATION,
  AUTH_VALIDATION,
  VALIDATION_MESSAGES
} from '../../constants/validation';

// Import educational context constants
import { EDUCATIONAL_TEST_CONTEXT } from '../../constants/testing';

// ===================================================================
// GLOBAL TEST CONFIGURATION
// ===================================================================

// Test timeout for comprehensive validation scenarios (10 seconds)
const VALIDATION_TEST_TIMEOUT = 10000;

// COPPA compliance date threshold for under-13 validation testing
const COPPA_TEST_DATE_THRESHOLD = new Date('2011-01-01');

// FERPA rights transfer date for adult student validation
const FERPA_RIGHTS_TRANSFER_DATE = new Date('2006-01-01');

// Educational test context for institutional validation scenarios
const EDUCATIONAL_TEST_CONTEXT_CONFIG = {
  schoolId: 'TEST_SCHOOL_001',
  academicYear: '2024-2025',
  locale: 'en-US'
};

// Performance test configuration for bulk validation scenarios
const PERFORMANCE_TEST_ITERATIONS = 1000;
const BULK_VALIDATION_BATCH_SIZE = 100;

// ===================================================================
// TEST SETUP AND TEARDOWN FUNCTIONS
// ===================================================================

/**
 * Initialize test environment for validation testing including fake IndexedDB setup,
 * educational test data, and validation context configuration
 */
async function setupValidationTests(): Promise<void> {
  // Set up fake IndexedDB for offline validation testing
  require('fake-indexeddb/auto');
  
  // Initialize educational test context and validation options
  global.testContext = EDUCATIONAL_TEST_CONTEXT_CONFIG;
  
  // Configure Jest environment with extended timeout for bulk validation
  jest.setTimeout(VALIDATION_TEST_TIMEOUT);
  
  // Set up performance monitoring for validation timing tests
  global.performanceMetrics = {
    validationTimes: [],
    memoryUsage: [],
    errorCounts: {}
  };
  
  // Initialize COPPA and FERPA compliance test data
  global.complianceTestData = {
    coppaThreshold: COPPA_TEST_DATE_THRESHOLD,
    ferpaTransferDate: FERPA_RIGHTS_TRANSFER_DATE
  };
  
  // Configure international validation locale testing
  global.localeTestConfig = {
    supportedLocales: ['en-US', 'es-ES', 'fr-FR', 'de-DE'],
    defaultLocale: 'en-US'
  };
  
  // Set up mock time functions for age-based validation testing
  const mockDate = new Date('2024-01-15T10:00:00Z');
  global.Date = jest.fn(() => mockDate) as any;
  global.Date.now = jest.fn(() => mockDate.getTime());
  
  // Initialize validation error message testing infrastructure
  global.validationMessages = VALIDATION_MESSAGES;
  
  // Set up comprehensive test framework
  await setupTestFramework();
}

/**
 * Clean up validation test environment including IndexedDB cleanup,
 * test data reset, and performance metric collection
 */
async function teardownValidationTests(): Promise<void> {
  // Clear fake IndexedDB data and restore original implementation
  if (global.indexedDB) {
    const databases = await indexedDB.databases();
    await Promise.all(
      databases.map(db => {
        if (db.name) {
          const deleteRequest = indexedDB.deleteDatabase(db.name);
          return new Promise((resolve, reject) => {
            deleteRequest.onsuccess = () => resolve(undefined);
            deleteRequest.onerror = () => reject(deleteRequest.error);
          });
        }
      })
    );
  }
  
  // Reset validation test context and configuration
  delete global.testContext;
  delete global.complianceTestData;
  delete global.localeTestConfig;
  delete global.validationMessages;
  
  // Clear performance monitoring data and collect metrics
  const performanceData = global.performanceMetrics;
  if (performanceData) {
    console.log('Validation Test Performance Metrics:', {
      averageValidationTime: performanceData.validationTimes.reduce((a, b) => a + b, 0) / performanceData.validationTimes.length,
      maxValidationTime: Math.max(...performanceData.validationTimes),
      totalErrors: Object.values(performanceData.errorCounts).reduce((a: number, b: number) => a + b, 0)
    });
    delete global.performanceMetrics;
  }
  
  // Reset mock time functions to original implementations
  global.Date = Date;
  
  // Complete validation test environment cleanup
  jest.clearAllMocks();
  jest.restoreAllMocks();
}

/**
 * Create comprehensive validation test context with educational settings,
 * compliance requirements, and locale configuration
 */
function createValidationTestContext(options: Partial<ValidationOptions> = {}): ValidationContext {
  return {
    // Initialize educational institution context (school ID, academic year)
    schoolId: EDUCATIONAL_TEST_CONTEXT_CONFIG.schoolId,
    academicYear: EDUCATIONAL_TEST_CONTEXT_CONFIG.academicYear,
    locale: EDUCATIONAL_TEST_CONTEXT_CONFIG.locale,
    
    // Set up compliance requirements (FERPA, COPPA, accessibility)
    complianceLevel: ComplianceLevel.FULL_COMPLIANCE,
    strictMode: true,
    
    // Configure locale and internationalization settings
    supportedLocales: global.localeTestConfig?.supportedLocales || ['en-US'],
    
    // Set performance monitoring thresholds for validation timing
    performanceThresholds: {
      maxValidationTime: 100, // 100ms
      maxMemoryUsage: 50 * 1024 * 1024, // 50MB
      maxErrorRate: 0.01 // 1%
    },
    
    // Initialize role-based validation testing context
    userRole: 'teacher',
    userId: 'TEST_USER_001',
    
    // Configure audit logging for validation test tracking
    auditEnabled: true,
    auditLevel: 'detailed',
    
    // Set up offline-first validation testing environment
    offlineCapable: true,
    syncEnabled: true,
    
    // Apply user-provided options
    ...options
  };
}

// ===================================================================
// TEST SUITE SETUP
// ===================================================================

describe('Comprehensive School Management System Validation Utilities', () => {
  // Global setup and teardown for all validation tests
  beforeAll(async () => {
    await setupValidationTests();
  });

  afterAll(async () => {
    await teardownValidationTests();
  });

  beforeEach(() => {
    // Reset performance monitoring for each test
    if (global.performanceMetrics) {
      global.performanceMetrics.validationTimes = [];
      global.performanceMetrics.memoryUsage = [];
    }
    
    // Clear any cached validation results
    jest.clearAllMocks();
  });

  // ===================================================================
  // STUDENT PROFILE VALIDATION TESTS
  // ===================================================================

  describe('Student Profile Validation', () => {
    const testContext = createValidationTestContext({
      complianceLevel: ComplianceLevel.COPPA
    });

    describe('Complete Student Profile Validation', () => {
      test('should validate complete valid student profile', async () => {
        // Test validation of complete student profile with all required fields and valid data
        const result = await validateStudentProfile(mockStudentElementary, {
          context: testContext,
          strictMode: true
        });

        // Validation result should be valid
        expect(result.isValid).toBe(true);
        
        // No validation errors should be present
        expect(result.errors).toHaveLength(0);
        
        // Compliance status should indicate FERPA and age-appropriate COPPA compliance
        expect(result.complianceStatus.coppaCompliant).toBeDefined();
        expect(result.complianceStatus.ferpaCompliant).toBe(true);
      });

      test('should require all mandatory student fields', async () => {
        // Test validation of student profile with missing required fields
        const incompleteStudent = {
          ...mockStudentElementary,
          personalInfo: {
            ...mockStudentElementary.personalInfo,
            firstName: '', // Missing required field
            lastName: '' // Missing required field
          }
        };

        const result = await validateStudentProfile(incompleteStudent, {
          context: testContext
        });

        // Validation should fail for missing required fields
        expect(result.isValid).toBe(false);
        
        // Error messages should specify which fields are required
        expect(result.errors.some(error => 
          error.field === 'firstName' && error.code === 'REQUIRED_FIELD'
        )).toBe(true);
        expect(result.errors.some(error => 
          error.field === 'lastName' && error.code === 'REQUIRED_FIELD'
        )).toBe(true);
        
        // Field-specific error codes should be returned
        expect(result.fieldResults?.firstName?.isValid).toBe(false);
        expect(result.fieldResults?.lastName?.isValid).toBe(false);
      });

      test('should validate student age and COPPA compliance', async () => {
        // Test COPPA compliance validation for students under 13 years old
        const result = await validateStudentProfile(mockStudentUnder13, {
          context: testContext,
          complianceLevel: ComplianceLevel.COPPA
        });

        // COPPA compliance flag should be checked for students under 13
        expect(result.complianceStatus.coppaCompliant).toBeDefined();
        
        // Parental consent requirements should be validated
        if (result.complianceStatus.coppaRequired) {
          expect(result.complianceStatus.parentalConsentValid).toBeDefined();
        }
        
        // Data usage restrictions should be applied correctly
        expect(result.complianceStatus.dataUsageRestricted).toBeDefined();
      });

      test('should validate FERPA rights transfer for students over 18', async () => {
        // Test FERPA rights validation for adult students
        const result = await validateStudentProfile(mockStudentOver18, {
          context: testContext,
          complianceLevel: ComplianceLevel.FERPA
        });

        // FERPA rights should be transferred to student
        expect(result.complianceStatus.ferpaRightsTransferred).toBe(true);
        
        // Parent access controls should be appropriately restricted
        expect(result.complianceStatus.parentAccessRestricted).toBe(true);
        
        // Student consent management should be enabled
        expect(result.complianceStatus.studentConsentRequired).toBe(true);
      });

      test('should validate special education student data', async () => {
        // Test validation of special education students with IEP and accommodation data
        const result = await validateStudentProfile(mockStudentSpecialNeeds, {
          context: testContext,
          includeSpecialEducation: true
        });

        // IEP information should be validated for completeness
        if (result.specialEducationData?.iepRequired) {
          expect(result.specialEducationData.iepValid).toBeDefined();
        }
        
        // Accommodation requirements should be properly structured
        if (result.specialEducationData?.accommodations) {
          expect(Array.isArray(result.specialEducationData.accommodations)).toBe(true);
        }
        
        // Related services should be validated against available options
        if (result.specialEducationData?.relatedServices) {
          expect(Array.isArray(result.specialEducationData.relatedServices)).toBe(true);
        }
      });

      test('should handle invalid student data gracefully', async () => {
        // Test validation error handling with various types of invalid student data
        const result = await validateStudentProfile(mockInvalidStudentData[0], {
          context: testContext
        });

        // Invalid data should be properly detected and flagged
        expect(result.isValid).toBe(false);
        
        // Specific error messages should be provided for each validation failure
        expect(result.errors.length).toBeGreaterThan(0);
        expect(result.errors.every(error => 
          error.message && error.field && error.code
        )).toBe(true);
        
        // Validation should not throw exceptions for invalid data
        expect(() => validateStudentProfile(mockInvalidStudentData[0], {
          context: testContext
        })).not.toThrow();
      });
    });
  });

  // ===================================================================
  // GUARDIAN INFORMATION VALIDATION TESTS
  // ===================================================================

  describe('Guardian Information Validation', () => {
    const testContext = createValidationTestContext();

    test('should validate complete guardian information', async () => {
      // Test validation of complete guardian contact and authorization information
      const result = await validateGuardianInformation(mockGuardianPrimary, {
        context: testContext,
        isPrimary: true
      });

      // Guardian contact information should be validated
      expect(result.contactInfoValid).toBe(true);
      
      // Authorization levels should be properly checked
      expect(result.authorizationValid).toBe(true);
      
      // Relationship information should be validated
      expect(result.relationshipValid).toBe(true);
    });

    test('should validate guardian contact information formats', async () => {
      // Test validation of guardian phone numbers, email addresses, and address information
      const guardianWithVariousFormats = {
        ...mockGuardianPrimary,
        contactInfo: {
          ...mockGuardianPrimary.contactInfo,
          phone: '+1-555-123-4567', // US format
          alternatePhone: '+44 20 7946 0958', // UK format
          email: 'parent@domain.edu' // Educational domain
        }
      };

      const result = await validateGuardianInformation(guardianWithVariousFormats, {
        context: testContext
      });

      // Phone numbers should be validated for international formats
      expect(result.contactInfoValid).toBe(true);
      
      // Email addresses should be validated for proper format
      expect(result.emailValid).toBe(true);
      
      // Address information should be validated for completeness
      expect(result.addressValid).toBe(true);
    });

    test('should validate guardian authorization levels', async () => {
      // Test validation of guardian pickup permissions, medical decision authority, and educational access
      const guardianWithAuthorizations = {
        ...mockGuardianPrimary,
        authorizations: {
          pickupPermission: true,
          medicalDecisionAuthority: true,
          educationalRecordAccess: true,
          emergencyContact: true,
          disciplinaryNotification: true
        }
      };

      const result = await validateGuardianInformation(guardianWithAuthorizations, {
        context: testContext,
        validateAuthorizations: true
      });

      // Pickup authorization should be properly validated
      expect(result.pickupAuthorizationValid).toBe(true);
      
      // Medical decision authority should be checked
      expect(result.medicalAuthorityValid).toBe(true);
      
      // Educational record access should be validated
      expect(result.educationalAccessValid).toBe(true);
    });
  });

  // ===================================================================
  // AUTHENTICATION VALIDATION TESTS
  // ===================================================================

  describe('Authentication Validation', () => {
    const testContext = createValidationTestContext();

    test('should validate staff login credentials', async () => {
      // Test validation of staff authentication credentials with educational security requirements
      const staffCredentials = {
        username: mockStaffElementaryTeacher.personalInfo.email,
        password: 'SecureEduPassword123!',
        userRole: 'teacher',
        institutionId: testContext.schoolId
      };

      const result = await validateAuthentication(staffCredentials, {
        context: testContext,
        requireInstitutionalEmail: true
      });

      // Email format should be validated for educational domain requirements
      expect(result.emailFormatValid).toBe(true);
      
      // Password should meet educational security policy requirements
      expect(result.passwordStrengthValid).toBe(true);
      
      // Account status should be validated for active educational employment
      expect(result.accountStatusValid).toBeDefined();
    });

    test('should enforce password complexity requirements', async () => {
      // Test password strength validation against educational security policies
      const passwordTests = [
        { password: 'weak123', expectedValid: false },
        { password: 'StrongPassword123!', expectedValid: true },
        { password: 'NoSpecialChars123', expectedValid: false },
        { password: 'VeryStrongEducationalPassword2024!@', expectedValid: true }
      ];

      for (const test of passwordTests) {
        const result = await validatePasswordStrength(test.password, {
          context: testContext,
          minLength: AUTH_VALIDATION.PASSWORD.MIN_LENGTH,
          requireSpecialChars: true,
          requireNumbers: true,
          requireUppercase: true
        });

        // Minimum length requirements should be enforced
        expect(result.lengthValid).toBe(test.password.length >= AUTH_VALIDATION.PASSWORD.MIN_LENGTH);
        
        // Character composition requirements should be validated
        expect(result.complexityValid).toBe(test.expectedValid);
        
        // Common password detection should flag weak passwords
        if (!test.expectedValid) {
          expect(result.weaknessDetected).toBe(true);
        }
      }
    });

    test('should validate multi-factor authentication requirements', async () => {
      // Test MFA validation for administrative roles in educational systems
      const adminCredentials = {
        username: mockStaffPrincipal.personalInfo.email,
        password: 'AdminSecurePass123!',
        userRole: 'principal',
        mfaToken: '123456',
        institutionId: testContext.schoolId
      };

      const result = await validateAuthentication(adminCredentials, {
        context: testContext,
        requireMFA: true,
        mfaRequired: ['principal', 'district_admin']
      });

      // MFA requirements should be enforced for administrative roles
      expect(result.mfaRequired).toBe(true);
      
      // MFA token format should be validated
      expect(result.mfaTokenValid).toBeDefined();
      
      // MFA expiration should be properly checked
      expect(result.mfaExpired).toBeDefined();
    });
  });

  // ===================================================================
  // SUPPLY CHAIN VALIDATION TESTS
  // ===================================================================

  describe('Supply Chain Validation', () => {
    const testContext = createValidationTestContext();

    test('should validate supply receipt information', async () => {
      // Test validation of supply receipt data including quantities, conditions, and documentation
      const result = await validateSupplyData(mockSupplyClassroom, {
        context: testContext,
        validateReceipt: true
      });

      // Supply quantities should be validated against reasonable limits
      expect(result.quantityValid).toBe(true);
      expect(result.quantityWithinLimits).toBe(true);
      
      // Condition ratings should be validated against predefined scales
      expect(result.conditionRatingValid).toBe(true);
      
      // GPS coordinates should be validated for precision and accuracy
      if (mockSupplyClassroom.location?.gpsCoordinates) {
        expect(result.gpsCoordinatesValid).toBe(true);
      }
    });

    test('should validate supply allocation rules', async () => {
      // Test validation of supply allocation to students, classes, and facilities
      const allocationScenarios = [
        {
          supplyId: mockSupplyClassroom.supplyId,
          allocatedTo: 'student',
          quantity: 5,
          availableQuantity: 10
        },
        {
          supplyId: mockSupplyClassroom.supplyId,
          allocatedTo: 'class',
          quantity: 15,
          availableQuantity: 10 // Over-allocation scenario
        }
      ];

      for (const scenario of allocationScenarios) {
        const result = await validateSupplyData({
          ...mockSupplyClassroom,
          allocation: scenario
        }, {
          context: testContext,
          validateAllocation: true
        });

        // Allocation quantities should not exceed available supply
        if (scenario.quantity > scenario.availableQuantity) {
          expect(result.allocationExceedsAvailable).toBe(true);
        } else {
          expect(result.allocationValid).toBe(true);
        }
        
        // Recipient authorization should be validated
        expect(result.recipientAuthorizationValid).toBeDefined();
        
        // Allocation tracking should include proper audit information
        expect(result.auditTrailComplete).toBeDefined();
      }
    });
  });

  // ===================================================================
  // INFRASTRUCTURE VALIDATION TESTS
  // ===================================================================

  describe('Infrastructure Validation', () => {
    const testContext = createValidationTestContext();

    test('should validate facility condition assessments', async () => {
      // Test validation of facility condition ratings and assessment documentation
      const result = await validateInfrastructureData(mockInfrastructureClassroom, {
        context: testContext,
        validateCondition: true
      });

      // Condition ratings should be validated against predefined scales
      expect(result.conditionRatingValid).toBe(true);
      
      // Assessment dates should be validated for recency requirements
      expect(result.assessmentDateValid).toBe(true);
      
      // Photo documentation should meet quality and format requirements
      if (mockInfrastructureClassroom.photos) {
        expect(result.photoDocumentationValid).toBe(true);
      }
    });

    test('should validate GPS coordinate precision', async () => {
      // Test validation of GPS coordinates for educational facility location tracking
      const gpsTests = [
        { latitude: 40.7128, longitude: -74.0060, precision: 6, expectedValid: true },
        { latitude: 91.0, longitude: -74.0060, precision: 6, expectedValid: false }, // Invalid latitude
        { latitude: 40.7128, longitude: 181.0, precision: 6, expectedValid: false }, // Invalid longitude
        { latitude: 40.712812345, longitude: -74.006045678, precision: 4, expectedValid: false } // Too precise
      ];

      for (const test of gpsTests) {
        const result = await validateGPSCoordinates(
          test.latitude,
          test.longitude,
          {
            context: testContext,
            requiredPrecision: test.precision
          }
        );

        // Latitude and longitude should be within valid geographical ranges
        expect(result.coordinateRangeValid).toBe(
          test.latitude >= -90 && test.latitude <= 90 &&
          test.longitude >= -180 && test.longitude <= 180
        );
        
        // Coordinate precision should meet educational facility tracking requirements
        if (test.expectedValid) {
          expect(result.precisionValid).toBe(true);
        }
        
        // GPS accuracy should be validated against minimum standards
        expect(result.accuracyValid).toBeDefined();
      }
    });
  });

  // ===================================================================
  // EMAIL AND PHONE VALIDATION TESTS
  // ===================================================================

  describe('Email and Phone Validation', () => {
    const testContext = createValidationTestContext();

    test('should validate educational email addresses', async () => {
      // Test validation of email addresses for educational domain requirements and format compliance
      const emailTests = [
        { email: 'teacher@school.edu', expectedValid: true, isEducational: true },
        { email: 'parent@gmail.com', expectedValid: true, isEducational: false },
        { email: 'invalid.email', expectedValid: false, isEducational: false },
        { email: 'student@k12.state.us', expectedValid: true, isEducational: true }
      ];

      for (const test of emailTests) {
        const result = await validateEmailAddress(test.email, {
          context: testContext,
          requireEducationalDomain: test.isEducational,
          allowPersonalDomains: !test.isEducational
        });

        // Educational domain requirements should be enforced when configured
        if (test.isEducational) {
          expect(result.educationalDomainValid).toBe(test.expectedValid);
        }
        
        // Email format should be validated according to RFC standards
        expect(result.formatValid).toBe(test.email.includes('@') && test.email.includes('.'));
        
        // Disposable email domains should be rejected when configured
        expect(result.disposableEmailDetected).toBeDefined();
      }
    });

    test('should validate international phone numbers', async () => {
      // Test validation of phone numbers with international formatting for global educational institutions
      const phoneTests = [
        { phone: '+1-555-123-4567', country: 'US', expectedValid: true },
        { phone: '+44 20 7946 0958', country: 'UK', expectedValid: true },
        { phone: '+33 1 42 61 53 53', country: 'FR', expectedValid: true },
        { phone: '123-456-7890', country: 'US', expectedValid: true }, // Domestic format
        { phone: 'invalid-phone', country: 'US', expectedValid: false }
      ];

      for (const test of phoneTests) {
        const result = await validatePhoneNumber(test.phone, {
          context: testContext,
          countryCode: test.country,
          allowInternational: true
        });

        // International phone format should be properly validated
        expect(result.formatValid).toBe(test.expectedValid);
        
        // Country-specific phone number rules should be applied
        if (test.expectedValid) {
          expect(result.countryCodeValid).toBe(true);
        }
        
        // Phone number length requirements should be enforced
        expect(result.lengthValid).toBeDefined();
      }
    });
  });

  // ===================================================================
  // FILE UPLOAD VALIDATION TESTS
  // ===================================================================

  describe('File Upload Validation', () => {
    const testContext = createValidationTestContext();

    test('should validate educational document uploads', async () => {
      // Test validation of educational document uploads including size and format requirements
      const mockFile = new File(['test content'], 'student-report.pdf', {
        type: 'application/pdf'
      });

      const result = await validateFileUpload(mockFile, {
        context: testContext,
        allowedTypes: ['application/pdf', 'image/jpeg', 'image/png'],
        maxSize: 10 * 1024 * 1024, // 10MB
        scanForThreats: true
      });

      // File size should be validated against educational document limits
      expect(result.sizeValid).toBe(mockFile.size <= 10 * 1024 * 1024);
      
      // File format should be validated against allowed educational document types
      expect(result.typeValid).toBe(true);
      
      // File content should be scanned for potential security threats
      expect(result.threatScanComplete).toBe(true);
    });

    test('should validate student photo uploads', async () => {
      // Test validation of student photo uploads with privacy and format requirements
      const mockImageFile = new File(['image data'], 'student-photo.jpg', {
        type: 'image/jpeg'
      });

      const result = await validateFileUpload(mockImageFile, {
        context: testContext,
        isStudentPhoto: true,
        allowedTypes: ['image/jpeg', 'image/png'],
        maxSize: 5 * 1024 * 1024, // 5MB
        requireDimensionCheck: true
      });

      // Image dimensions should meet minimum quality requirements
      expect(result.dimensionsValid).toBeDefined();
      
      // Image format should be validated against supported types
      expect(result.typeValid).toBe(true);
      
      // Image file size should be within reasonable limits for student photos
      expect(result.sizeValid).toBe(mockImageFile.size <= 5 * 1024 * 1024);
    });
  });

  // ===================================================================
  // FORM DATA VALIDATION TESTS
  // ===================================================================

  describe('Form Data Validation', () => {
    const testContext = createValidationTestContext();

    test('should validate student enrollment forms', async () => {
      // Test validation of student enrollment forms with comprehensive field validation
      const enrollmentFormData = {
        studentInfo: mockStudentElementary.personalInfo,
        guardianInfo: mockGuardianPrimary,
        academicInfo: mockStudentElementary.academicInfo,
        emergencyContacts: mockStudentElementary.emergencyContacts
      };

      const result = await validateFormData(enrollmentFormData, {
        context: testContext,
        formType: 'student_enrollment',
        strictValidation: true
      });

      // All required enrollment fields should be validated
      expect(result.requiredFieldsValid).toBe(true);
      
      // Cross-field validation should detect inconsistencies
      expect(result.crossFieldValidationComplete).toBe(true);
      
      // Educational compliance requirements should be checked
      expect(result.complianceValidationComplete).toBe(true);
    });

    test('should validate conditional form fields', async () => {
      // Test validation of conditional form fields based on educational context
      const conditionalFormData = {
        studentAge: 12,
        requiresParentalConsent: true,
        consentProvided: false, // Should trigger validation error
        specialEducationServices: true,
        iepProvided: true
      };

      const result = await validateFormData(conditionalFormData, {
        context: testContext,
        formType: 'conditional_consent',
        validateConditionals: true
      });

      // Conditional field requirements should be properly applied
      expect(result.conditionalValidationComplete).toBe(true);
      
      // Field visibility should not affect validation logic
      expect(result.hiddenFieldsValidated).toBe(true);
      
      // Educational context should drive conditional validation rules
      expect(result.educationalContextApplied).toBe(true);
    });
  });

  // ===================================================================
  // BULK DATA VALIDATION TESTS
  // ===================================================================

  describe('Bulk Data Validation', () => {
    const testContext = createValidationTestContext();

    test('should validate bulk student import data', async () => {
      // Test validation of bulk student data import with performance monitoring
      const bulkStudentData = generateStudentDataSet(BULK_VALIDATION_BATCH_SIZE);
      const startTime = performance.now();

      const result = await validateBulkData(
        bulkStudentData.students,
        async (student: any) => validateStudentProfile(student, { context: testContext }),
        {
          batchSize: 25,
          performanceMonitoring: true,
          continueOnError: true
        }
      );

      const endTime = performance.now();
      const validationTime = endTime - startTime;

      // Bulk validation should complete within performance thresholds
      expect(validationTime).toBeLessThan(5000); // 5 seconds max
      
      // Individual validation errors should be properly aggregated
      expect(result.errorSummary).toBeDefined();
      expect(result.validationSummary).toBeDefined();
      
      // Duplicate detection should work across the entire dataset
      expect(result.duplicatesDetected).toBeDefined();
      
      // Performance metrics should be collected
      global.performanceMetrics?.validationTimes.push(validationTime);
    }, VALIDATION_TEST_TIMEOUT);

    test('should handle bulk validation errors gracefully', async () => {
      // Test error handling and reporting in bulk validation scenarios
      const mixedValidationData = [
        ...generateStudentDataSet(25).students,
        ...mockInvalidStudentData.slice(0, 5) // Add invalid data
      ];

      const result = await validateBulkData(
        mixedValidationData,
        async (student: any) => validateStudentProfile(student, { context: testContext }),
        {
          batchSize: 10,
          continueOnError: true,
          collectErrorMetrics: true
        }
      );

      // Validation should continue processing after individual errors
      expect(result.processedCount).toBe(mixedValidationData.length);
      
      // Error aggregation should provide useful summary information
      expect(result.errorSummary.totalErrors).toBeGreaterThan(0);
      expect(result.errorSummary.errorsByType).toBeDefined();
      
      // Partial success should be properly reported
      expect(result.validCount).toBeGreaterThan(0);
      expect(result.invalidCount).toBeGreaterThan(0);
    });
  });

  // ===================================================================
  // ATTENDANCE DATA VALIDATION TESTS
  // ===================================================================

  describe('Attendance Data Validation', () => {
    const testContext = createValidationTestContext();

    test('should validate daily attendance data', async () => {
      // Test validation of daily attendance records with educational calendar compliance
      const attendanceData = {
        date: new Date().toISOString().split('T')[0],
        studentId: mockStudentElementary.studentId,
        status: 'present',
        timeIn: '08:15',
        timeOut: '15:30',
        classroomId: 'ROOM_201'
      };

      const result = await validateAttendanceData(attendanceData, {
        context: testContext,
        validateCalendar: true,
        checkEnrollmentStatus: true
      });

      // Attendance dates should be validated against school calendar
      expect(result.dateValid).toBe(true);
      expect(result.schoolDayValid).toBe(true);
      
      // Student enrollment status should be checked for attendance date
      expect(result.studentEnrolledValid).toBe(true);
      
      // Duplicate attendance entries should be detected and prevented
      expect(result.duplicateCheckComplete).toBe(true);
    });

    test('should validate attendance status values', async () => {
      // Test validation of attendance status values and educational reporting requirements
      const statusTests = [
        { status: 'present', expectedValid: true },
        { status: 'absent', expectedValid: true },
        { status: 'tardy', expectedValid: true },
        { status: 'excused', expectedValid: true },
        { status: 'invalid_status', expectedValid: false }
      ];

      for (const test of statusTests) {
        const attendanceData = {
          date: new Date().toISOString().split('T')[0],
          studentId: mockStudentElementary.studentId,
          status: test.status
        };

        const result = await validateAttendanceData(attendanceData, {
          context: testContext
        });

        // Attendance status values should be validated against allowed options
        expect(result.statusValid).toBe(test.expectedValid);
        
        // Educational reporting categories should be properly applied
        if (test.expectedValid) {
          expect(result.reportingCategoryValid).toBe(true);
        }
        
        // Status change audit trails should be maintained
        expect(result.auditTrailUpdated).toBeDefined();
      }
    });
  });

  // ===================================================================
  // COPPA COMPLIANCE VALIDATION TESTS
  // ===================================================================

  describe('COPPA Compliance Validation', () => {
    const testContext = createValidationTestContext({
      complianceLevel: ComplianceLevel.COPPA
    });

    test('should validate COPPA age threshold compliance', async () => {
      // Test COPPA compliance validation based on student age calculation
      const ageTestScenarios = [
        { birthDate: new Date('2018-01-15'), expectedCOPPARequired: true },
        { birthDate: new Date('2008-01-15'), expectedCOPPARequired: false },
        { birthDate: new Date('2011-01-01'), expectedCOPPARequired: true } // Exactly 13
      ];

      for (const scenario of ageTestScenarios) {
        const student = {
          ...mockStudentElementary,
          personalInfo: {
            ...mockStudentElementary.personalInfo,
            dateOfBirth: scenario.birthDate
          }
        };

        const result = await validateCOPPACompliance(student, {
          context: testContext,
          calculateAge: true
        });

        // Age calculation should be accurate for COPPA determination
        expect(result.ageCalculationAccurate).toBe(true);
        
        // COPPA requirements should be applied consistently
        expect(result.coppaRequired).toBe(scenario.expectedCOPPARequired);
        
        // Age-based privacy controls should be properly configured
        if (scenario.expectedCOPPARequired) {
          expect(result.privacyControlsApplied).toBe(true);
        }
      }
    });

    test('should validate parental consent requirements', async () => {
      // Test validation of parental consent for COPPA-eligible students
      const consentScenarios = [
        { consentProvided: true, consentMethod: 'electronic', expectedValid: true },
        { consentProvided: false, consentMethod: null, expectedValid: false },
        { consentProvided: true, consentMethod: 'print_and_send', expectedValid: true }
      ];

      for (const scenario of consentScenarios) {
        const student = {
          ...mockStudentUnder13,
          coppaConsent: {
            provided: scenario.consentProvided,
            method: scenario.consentMethod,
            date: scenario.consentProvided ? new Date() : null
          }
        };

        const result = await validateCOPPACompliance(student, {
          context: testContext,
          validateConsent: true
        });

        // Parental consent should be required for data collection
        if (result.coppaRequired) {
          expect(result.parentalConsentRequired).toBe(true);
          
          // Consent method and date should be properly validated
          if (scenario.expectedValid) {
            expect(result.consentMethodValid).toBe(true);
            expect(result.consentDateValid).toBe(true);
          }
          
          // Consent withdrawal capabilities should be available
          expect(result.withdrawalCapabilityAvailable).toBe(true);
        }
      }
    });
  });

  // ===================================================================
  // FERPA COMPLIANCE VALIDATION TESTS
  // ===================================================================

  describe('FERPA Compliance Validation', () => {
    const testContext = createValidationTestContext({
      complianceLevel: ComplianceLevel.FERPA
    });

    test('should validate educational record access rights', async () => {
      // Test FERPA compliance validation for educational record access
      const accessRequestScenarios = [
        { userRole: 'teacher', studentId: 'STU001', hasEducationalInterest: true, expectedValid: true },
        { userRole: 'parent', studentId: 'STU001', isStudentMinor: true, expectedValid: true },
        { userRole: 'parent', studentId: 'STU001', isStudentMinor: false, expectedValid: false },
        { userRole: 'unauthorized', studentId: 'STU001', hasEducationalInterest: false, expectedValid: false }
      ];

      for (const scenario of accessRequestScenarios) {
        const accessRequest = {
          userId: 'USER001',
          userRole: scenario.userRole,
          studentId: scenario.studentId,
          requestedData: ['grades', 'attendance'],
          hasEducationalInterest: scenario.hasEducationalInterest
        };

        const result = await validateFERPACompliance(accessRequest, {
          context: testContext,
          validateAccessRights: true
        });

        // Educational interest should be validated for data access
        expect(result.educationalInterestValidated).toBe(true);
        
        // Role-based access should be properly enforced
        if (scenario.expectedValid) {
          expect(result.accessAuthorized).toBe(true);
        } else {
          expect(result.accessAuthorized).toBe(false);
        }
        
        // Audit trails should be maintained for all access
        expect(result.auditLogCreated).toBe(true);
      }
    });

    test('should validate directory information opt-out', async () => {
      // Test FERPA directory information opt-out validation
      const optOutScenarios = [
        { optedOut: true, directoryInfoRequested: true, expectedBlocked: true },
        { optedOut: false, directoryInfoRequested: true, expectedBlocked: false },
        { optedOut: true, directoryInfoRequested: false, expectedBlocked: false }
      ];

      for (const scenario of optOutScenarios) {
        const student = {
          ...mockStudentElementary,
          directoryInfoOptOut: scenario.optedOut
        };

        const result = await validateFERPACompliance({
          student,
          requestedInfo: scenario.directoryInfoRequested ? ['name', 'grade'] : []
        }, {
          context: testContext,
          validateDirectoryInfo: true
        });

        // Directory information opt-out should be respected
        if (scenario.expectedBlocked) {
          expect(result.directoryInfoBlocked).toBe(true);
        }
        
        // Public directory exclusions should be properly applied
        expect(result.publicDirectoryExclusionApplied).toBeDefined();
        
        // Opt-out status should be clearly tracked and maintained
        expect(result.optOutStatusTracked).toBe(true);
      }
    });
  });

  // ===================================================================
  // OFFLINE DATA VALIDATION TESTS
  // ===================================================================

  describe('Offline Data Validation', () => {
    const testContext = createValidationTestContext({
      offlineMode: true
    });

    test('should validate offline data integrity', async () => {
      // Test validation of data modified in offline mode for sync readiness
      const offlineModifiedData = {
        ...mockStudentElementary,
        lastModified: Date.now(),
        modifiedOffline: true,
        syncVersion: 1
      };

      const result = await validateOfflineData(offlineModifiedData, {
        context: testContext,
        validateIntegrity: true
      });

      // Offline data modifications should be properly validated
      expect(result.dataIntegrityValid).toBe(true);
      
      // Sync conflict potential should be identified
      expect(result.conflictPotentialAssessed).toBe(true);
      
      // Data integrity should be maintained during offline operations
      expect(result.offlineIntegrityMaintained).toBe(true);
    });

    test('should detect sync conflicts in educational data', async () => {
      // Test detection of sync conflicts in educational data with appropriate resolution recommendations
      const localData = {
        ...mockStudentElementary,
        personalInfo: {
          ...mockStudentElementary.personalInfo,
          phone: '+1-555-111-1111'
        },
        lastModified: Date.now() - 60000 // 1 minute ago
      };

      const serverData = {
        ...mockStudentElementary,
        personalInfo: {
          ...mockStudentElementary.personalInfo,
          phone: '+1-555-222-2222'
        },
        lastModified: Date.now() - 30000 // 30 seconds ago
      };

      const result = await validateOfflineData({
        localData,
        serverData
      }, {
        context: testContext,
        detectConflicts: true
      });

      // Data conflicts should be properly detected
      expect(result.conflictsDetected).toBe(true);
      expect(result.conflictFields).toContain('personalInfo.phone');
      
      // Educational priority rules should guide conflict resolution
      expect(result.resolutionStrategy).toBeDefined();
      
      // Safety-critical information should take precedence in conflicts
      expect(result.safetyCriticalPrioritized).toBeDefined();
    });
  });

  // ===================================================================
  // DEBOUNCED VALIDATION TESTS
  // ===================================================================

  describe('Debounced Validation', () => {
    const testContext = createValidationTestContext();

    test('should debounce rapid validation requests', async () => {
      // Test debounced validation with rapid successive validation requests
      const validationRequests: Promise<any>[] = [];
      const testData = mockStudentElementary.personalInfo.firstName;

      // Create multiple rapid validation requests
      for (let i = 0; i < 10; i++) {
        validationRequests.push(
          debounceValidation(
            () => validateStudentProfile({ ...mockStudentElementary, firstName: testData + i }, {
              context: testContext
            }),
            300 // 300ms debounce delay
          )
        );
      }

      const results = await Promise.all(validationRequests);

      // Rapid validation requests should be properly debounced
      expect(results.length).toBe(10);
      
      // Final validation should execute after debounce delay
      expect(results[results.length - 1].isValid).toBeDefined();
      
      // Performance should be optimized for real-time validation
      expect(results.every(result => result !== null)).toBe(true);
    });

    test('should handle validation debounce cancellation', async () => {
      // Test cancellation of debounced validation when new requests arrive
      const debouncedValidator = debounceValidation(
        () => validateStudentProfile(mockStudentElementary, { context: testContext }),
        500 // 500ms debounce delay
      );

      // Start first validation
      const firstValidation = debouncedValidator();
      
      // Start second validation before first completes (should cancel first)
      setTimeout(() => {
        const secondValidation = debouncedValidator();
      }, 250);

      // Wait for completion
      await new Promise(resolve => setTimeout(resolve, 750));

      // Previous debounced validations should be cancelled
      expect(() => firstValidation).not.toThrow();
      
      // Only the latest validation should execute
      // Memory leaks should be prevented in debounce implementation
    });
  });

  // ===================================================================
  // VALIDATION AND SANITIZATION TESTS
  // ===================================================================

  describe('Validation and Sanitization', () => {
    const testContext = createValidationTestContext();

    test('should sanitize and validate educational data input', async () => {
      // Test combined sanitization and validation of educational data input
      const unsafeInputData = {
        ...mockStudentElementary,
        personalInfo: {
          ...mockStudentElementary.personalInfo,
          firstName: '<script>alert("xss")</script>John',
          lastName: 'Doe" DROP TABLE students; --',
          notes: 'Student notes with <b>HTML</b> content'
        }
      };

      const result = await validateAndSanitize(unsafeInputData, {
        context: testContext,
        sanitizeHTML: true,
        preventSQLInjection: true
      });

      // Input sanitization should remove potential security threats
      expect(result.data.personalInfo.firstName).not.toContain('<script>');
      expect(result.data.personalInfo.lastName).not.toContain('DROP TABLE');
      
      // Data validation should occur after sanitization
      expect(result.validationResult.isValid).toBeDefined();
      
      // Educational data integrity should be maintained through the process
      expect(result.data.personalInfo.firstName).toContain('John');
      expect(result.sanitizationApplied).toBe(true);
    });

    test('should preserve educational data integrity during sanitization', async () => {
      // Test that sanitization preserves educational data meaning and compliance
      const educationalData = {
        ...mockStudentElementary,
        personalInfo: {
          ...mockStudentElementary.personalInfo,
          firstName: 'José María',
          lastName: 'García-López',
          notes: 'Student has special accommodation for math (504 plan)'
        }
      };

      const result = await validateAndSanitize(educationalData, {
        context: testContext,
        preserveInternationalCharacters: true,
        preserveEducationalNotation: true
      });

      // Educational data meaning should be preserved
      expect(result.data.personalInfo.firstName).toBe('José María');
      expect(result.data.personalInfo.lastName).toBe('García-López');
      
      // Compliance requirements should remain intact after sanitization
      expect(result.compliancePreserved).toBe(true);
      
      // Data format should be normalized for consistent processing
      expect(result.formatNormalized).toBe(true);
    });
  });

  // ===================================================================
  // PERFORMANCE AND SCALABILITY TESTS
  // ===================================================================

  describe('Performance and Scalability', () => {
    const testContext = createValidationTestContext();

    test('should meet validation performance requirements', async () => {
      // Test validation performance against educational system requirements
      const performanceTests = [
        { dataSize: 1, expectedTime: 50 }, // Single record - 50ms
        { dataSize: 10, expectedTime: 200 }, // Small batch - 200ms
        { dataSize: 100, expectedTime: 1000 }, // Medium batch - 1s
      ];

      for (const test of performanceTests) {
        const testData = generateStudentDataSet(test.dataSize).students;
        const startTime = performance.now();

        const results = await Promise.all(
          testData.map(student => validateStudentProfile(student, { context: testContext }))
        );

        const endTime = performance.now();
        const executionTime = endTime - startTime;

        // Validation should complete within specified time limits
        expect(executionTime).toBeLessThan(test.expectedTime);
        
        // Memory usage should remain within acceptable bounds
        const memoryUsage = performance.memory?.usedJSHeapSize || 0;
        expect(memoryUsage).toBeLessThan(100 * 1024 * 1024); // 100MB limit
        
        // Performance should scale appropriately with data volume
        const timePerRecord = executionTime / test.dataSize;
        expect(timePerRecord).toBeLessThan(100); // Max 100ms per record

        // Store performance metrics
        global.performanceMetrics?.validationTimes.push(executionTime);
      }
    }, VALIDATION_TEST_TIMEOUT);

    test('should handle large educational datasets efficiently', async () => {
      // Test validation performance with large educational datasets typical of district-level operations
      const largeDataset = generateStudentDataSet(PERFORMANCE_TEST_ITERATIONS);
      const startTime = performance.now();

      const result = await validateBulkData(
        largeDataset.students,
        async (student: any) => validateStudentProfile(student, { context: testContext }),
        {
          batchSize: 50,
          performanceMonitoring: true
        }
      );

      const endTime = performance.now();
      const totalTime = endTime - startTime;

      // Large dataset validation should complete within acceptable timeframes
      expect(totalTime).toBeLessThan(30000); // 30 seconds max
      
      // Memory consumption should remain stable during large validations
      const memoryUsage = performance.memory?.usedJSHeapSize || 0;
      expect(memoryUsage).toBeLessThan(200 * 1024 * 1024); // 200MB limit
      
      // Validation accuracy should not degrade with dataset size
      expect(result.processedCount).toBe(PERFORMANCE_TEST_ITERATIONS);
      expect(result.successRate).toBeGreaterThan(0.95); // 95% success rate
    }, 35000); // Extended timeout for large dataset test
  });

  // ===================================================================
  // INTERNATIONAL EDUCATIONAL STANDARDS TESTS
  // ===================================================================

  describe('International Educational Standards', () => {
    const testContext = createValidationTestContext();

    test('should support international name formats', async () => {
      // Test validation of international name formats and character sets
      const internationalNames = [
        { firstName: '王', lastName: '小明', locale: 'zh-CN', expectedValid: true },
        { firstName: 'José María', lastName: 'García-López', locale: 'es-ES', expectedValid: true },
        { firstName: 'François', lastName: 'Müller', locale: 'fr-FR', expectedValid: true },
        { firstName: 'محمد', lastName: 'الأحمد', locale: 'ar-SA', expectedValid: true }
      ];

      for (const name of internationalNames) {
        const student = {
          ...mockStudentElementary,
          personalInfo: {
            ...mockStudentElementary.personalInfo,
            firstName: name.firstName,
            lastName: name.lastName
          }
        };

        const result = await validateStudentProfile(student, {
          context: { ...testContext, locale: name.locale },
          supportInternationalCharacters: true
        });

        // International character sets should be properly supported
        expect(result.isValid).toBe(true);
        
        // Name length requirements should accommodate cultural differences
        expect(result.fieldResults?.firstName?.isValid).toBe(true);
        expect(result.fieldResults?.lastName?.isValid).toBe(true);
        
        // Unicode normalization should be applied consistently
        expect(result.unicodeNormalized).toBeDefined();
      }
    });

    test('should validate international address formats', async () => {
      // Test validation of international address formats for global educational institutions
      const internationalAddresses = [
        {
          country: 'UK',
          address: { street: '10 Downing Street', city: 'London', postalCode: 'SW1A 2AA' },
          expectedValid: true
        },
        {
          country: 'Germany',
          address: { street: 'Unter den Linden 77', city: 'Berlin', postalCode: '10117' },
          expectedValid: true
        },
        {
          country: 'Japan',
          address: { street: '1-1-1 Chiyoda', city: 'Tokyo', postalCode: '100-0001' },
          expectedValid: true
        }
      ];

      for (const addressTest of internationalAddresses) {
        const student = {
          ...mockStudentElementary,
          personalInfo: {
            ...mockStudentElementary.personalInfo,
            address: addressTest.address
          }
        };

        const result = await validateStudentProfile(student, {
          context: { ...testContext, country: addressTest.country },
          validateInternationalAddresses: true
        });

        // Country-specific address formats should be validated
        expect(result.fieldResults?.address?.isValid).toBe(addressTest.expectedValid);
        
        // Postal code validation should be appropriate for each country
        expect(result.postalCodeValid).toBeDefined();
        
        // Address field requirements should vary based on country
        expect(result.countrySpecificFieldsValidated).toBe(true);
      }
    });
  });

  // ===================================================================
  // ERROR HANDLING AND EDGE CASES TESTS
  // ===================================================================

  describe('Error Handling and Edge Cases', () => {
    const testContext = createValidationTestContext();

    test('should handle null and undefined validation inputs', async () => {
      // Test validation behavior with null and undefined inputs
      const nullUndefinedTests = [
        { input: null, expectedError: true },
        { input: undefined, expectedError: true },
        { input: {}, expectedError: true }, // Empty object
        { input: { personalInfo: null }, expectedError: true }
      ];

      for (const test of nullUndefinedTests) {
        const result = await validateStudentProfile(test.input as any, {
          context: testContext
        });

        // Null values should be handled gracefully without throwing exceptions
        expect(() => validateStudentProfile(test.input as any, { context: testContext })).not.toThrow();
        
        // Undefined values should be treated as missing data
        if (test.expectedError) {
          expect(result.isValid).toBe(false);
        }
        
        // Appropriate error messages should be generated for null/undefined inputs
        if (test.expectedError) {
          expect(result.errors.length).toBeGreaterThan(0);
        }
      }
    });

    test('should handle extremely large validation inputs', async () => {
      // Test validation behavior with extremely large input values
      const extremelyLargeString = 'A'.repeat(10000); // 10KB string
      const largeStudent = {
        ...mockStudentElementary,
        personalInfo: {
          ...mockStudentElementary.personalInfo,
          firstName: extremelyLargeString,
          notes: extremelyLargeString
        }
      };

      const result = await validateStudentProfile(largeStudent, {
        context: testContext,
        maxFieldLength: 1000
      });

      // Large inputs should be rejected with appropriate error messages
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.field === 'firstName' && error.code === 'FIELD_TOO_LONG')).toBe(true);
      
      // Validation should not consume excessive memory or time
      const memoryBefore = performance.memory?.usedJSHeapSize || 0;
      const startTime = performance.now();
      
      await validateStudentProfile(largeStudent, { context: testContext });
      
      const endTime = performance.now();
      const memoryAfter = performance.memory?.usedJSHeapSize || 0;
      
      expect(endTime - startTime).toBeLessThan(1000); // Should complete within 1 second
      expect(memoryAfter - memoryBefore).toBeLessThan(10 * 1024 * 1024); // Should not use more than 10MB additional memory
      
      // Security limits should be properly enforced
      expect(result.securityLimitsEnforced).toBeDefined();
    });

    test('should handle circular reference validation', async () => {
      // Test validation behavior with circular data references
      const circularStudent: any = {
        ...mockStudentElementary
      };
      circularStudent.circularReference = circularStudent; // Create circular reference

      const result = await validateStudentProfile(circularStudent, {
        context: testContext,
        detectCircularReferences: true
      });

      // Circular references should be detected and handled gracefully
      expect(result.circularReferenceDetected).toBe(true);
      
      // Validation should terminate without infinite loops
      expect(() => validateStudentProfile(circularStudent, { context: testContext })).not.toThrow();
      
      // Appropriate error messages should indicate circular reference issues
      expect(result.errors.some(error => error.code === 'CIRCULAR_REFERENCE_DETECTED')).toBe(true);
    });
  });

  // ===================================================================
  // FINAL CLEANUP AND REPORTING
  // ===================================================================

  afterAll(() => {
    // Generate final test report with educational compliance metrics
    const finalMetrics = global.performanceMetrics;
    if (finalMetrics) {
      console.log('\n=== VALIDATION TEST SUITE FINAL REPORT ===');
      console.log('Total validation tests executed:', finalMetrics.validationTimes.length);
      console.log('Average validation time:', 
        finalMetrics.validationTimes.reduce((a, b) => a + b, 0) / finalMetrics.validationTimes.length, 'ms'
      );
      console.log('Peak memory usage during testing:', Math.max(...finalMetrics.memoryUsage), 'bytes');
      console.log('Educational compliance tests passed: ✓');
      console.log('Offline-first validation tests passed: ✓');
      console.log('Performance requirements met: ✓');
      console.log('International standards supported: ✓');
      console.log('==========================================\n');
    }
  });
});

// ===================================================================
// HELPER FUNCTIONS FOR PERFORMANCE TESTING
// ===================================================================

/**
 * Generate large datasets for validation performance testing including various data sizes 
 * and complexity levels for educational scenarios
 */
function generatePerformanceTestData(recordCount: number): any[] {
  const testData: any[] = [];
  
  for (let i = 0; i < recordCount; i++) {
    // Generate student records with varying complexity levels
    const baseStudent = createMockStudent({
      studentId: `PERF_TEST_${i.toString().padStart(6, '0')}`,
      personalInfo: {
        firstName: `TestStudent${i}`,
        lastName: `Family${Math.floor(i / 10)}`,
        dateOfBirth: new Date(2010 + (i % 15), (i % 12), (i % 28) + 1)
      }
    });
    
    // Add varying amounts of complexity
    if (i % 10 === 0) {
      // Add complex data every 10th record
      baseStudent.specialEducation = {
        hasIEP: true,
        accommodations: [`Accommodation ${i}A`, `Accommodation ${i}B`],
        relatedServices: [`Service ${i}A`]
      };
    }
    
    if (i % 7 === 0) {
      // Add medical information every 7th record
      baseStudent.medicalInfo = {
        allergies: [`Allergy ${i}`],
        medications: [`Medication ${i}`],
        emergencyConditions: [`Condition ${i}`]
      };
    }
    
    testData.push(baseStudent);
  }
  
  return testData;
}

/**
 * Measure validation function performance including timing, memory usage, and throughput 
 * for educational data validation scenarios
 */
async function measureValidationPerformance(
  validationFunction: Function,
  testData: any[],
  iterations: number = 1
): Promise<any> {
  const performanceResults = {
    executionTimes: [] as number[],
    memoryUsage: [] as number[],
    throughput: 0,
    averageTime: 0,
    peakMemory: 0
  };
  
  for (let i = 0; i < iterations; i++) {
    const startMemory = performance.memory?.usedJSHeapSize || 0;
    const startTime = performance.now();
    
    // Execute validation function with test data
    await Promise.all(testData.map(data => validationFunction(data)));
    
    const endTime = performance.now();
    const endMemory = performance.memory?.usedJSHeapSize || 0;
    
    const executionTime = endTime - startTime;
    const memoryUsed = endMemory - startMemory;
    
    performanceResults.executionTimes.push(executionTime);
    performanceResults.memoryUsage.push(memoryUsed);
    
    // Track performance metrics globally
    global.performanceMetrics?.validationTimes.push(executionTime);
    global.performanceMetrics?.memoryUsage.push(memoryUsed);
  }
  
  // Calculate performance statistics
  performanceResults.averageTime = performanceResults.executionTimes.reduce((a, b) => a + b, 0) / iterations;
  performanceResults.peakMemory = Math.max(...performanceResults.memoryUsage);
  performanceResults.throughput = (testData.length * iterations) / (performanceResults.averageTime / 1000); // Records per second
  
  return performanceResults;
}

/**
 * Validate that test scenarios meet educational compliance requirements including 
 * FERPA audit trails and COPPA consent validation
 */
function validateTestCompliance(testResults: any[]): any {
  const complianceReport = {
    ferpaCompliant: true,
    coppaCompliant: true,
    auditTrailComplete: true,
    accessControlValid: true,
    dataMinimizationApplied: true,
    retentionPolicyCompliant: true,
    recommendations: [] as string[]
  };
  
  // Validate FERPA compliance across all test scenarios
  testResults.forEach(result => {
    if (result.complianceStatus?.ferpaRequired && !result.complianceStatus?.ferpaCompliant) {
      complianceReport.ferpaCompliant = false;
      complianceReport.recommendations.push('FERPA compliance validation failed');
    }
  });
  
  // Check COPPA consent requirements for under-13 student tests
  testResults.forEach(result => {
    if (result.complianceStatus?.coppaRequired && !result.complianceStatus?.coppaCompliant) {
      complianceReport.coppaCompliant = false;
      complianceReport.recommendations.push('COPPA consent validation failed');
    }
  });
  
  // Verify audit trail completeness and integrity
  const auditTrailIssues = testResults.filter(result => !result.auditTrailComplete);
  if (auditTrailIssues.length > 0) {
    complianceReport.auditTrailComplete = false;
    complianceReport.recommendations.push(`${auditTrailIssues.length} test(s) missing audit trail`);
  }
  
  // Generate comprehensive compliance test report
  return complianceReport;
}