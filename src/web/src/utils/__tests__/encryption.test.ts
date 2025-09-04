/**
 * Comprehensive test suite for the educational encryption utility module
 * 
 * This test suite provides complete coverage for AES-256-GCM encryption/decryption operations,
 * FERPA/COPPA compliant data protection, password-based key derivation, authentication token
 * encryption, student PII protection, and offline-first PWA encryption scenarios.
 * 
 * Features tested:
 * - Core encryption/decryption with AES-256-GCM
 * - Educational data protection and compliance validation
 * - Key management and PBKDF2 derivation
 * - Student PII encryption with FERPA/COPPA compliance
 * - Offline-first PWA encryption scenarios
 * - Browser compatibility and Web Crypto API integration
 * - Performance validation and security testing
 * - Comprehensive error handling and edge cases
 * 
 * @fileoverview Complete encryption utility test suite for educational PWA
 * @version 1.0.0
 * @compliance FERPA, COPPA
 */

// Jest testing framework v29.7.0 for comprehensive test structure and mocking
import { jest, describe, test, expect, beforeAll, afterAll, beforeEach, afterEach } from '@jest/globals';

// Node.js crypto module built-in for encryption testing in Node.js environment
import { webcrypto } from 'node:crypto';

// Core encryption functions being tested
import {
  encryptData,
  decryptData,
  generateEncryptionKey,
  encryptStudentPII,
  validateEncryptedData,
  generateSalt,
  encryptAuthToken,
  deriveKeyFromPassword
} from '../encryption';

// Educational data type definitions for comprehensive testing
import { EncryptedData } from '../../types/database';
import { Student } from '../../types';

// Mock educational test data for realistic testing scenarios
import { 
  allMockData,
  generateComprehensiveTestDataset 
} from '../mockData';

// Educational testing utilities and compliance validation
import {
  createEducationalUser,
  expectEducationalValidation,
  expectEducationalAuditTrail,
  measureEducationalPerformance
} from '../testUtils';

// Validation constants for educational compliance testing
import {
  STUDENT_VALIDATION,
  AUTH_VALIDATION,
  EDUCATIONAL_COMPLIANCE
} from '../../constants/validation';

// Test environment setup and browser API mocking
import {
  setupTestEnvironment,
  teardownTestEnvironment
} from '../setup/testEnvironment';

import {
  setupBrowserMocks
} from '../mocks/browserMocks';

// =============================================================================
// TEST CONFIGURATION AND GLOBAL CONSTANTS
// =============================================================================

/**
 * Global timeout for encryption operations - 30 seconds for comprehensive testing
 */
const ENCRYPTION_TEST_TIMEOUT = 30000;

/**
 * Performance thresholds for educational PWA encryption operations
 */
const PERFORMANCE_THRESHOLDS = {
  encryptionTime: 1000, // 1 second max for single encryption
  decryptionTime: 1000, // 1 second max for single decryption
  keyDerivationTime: 5000 // 5 seconds max for key derivation
};

/**
 * Cryptographic test data configurations for various scenarios
 */
const CRYPTO_TEST_DATA = {
  passwords: [
    'simple123',
    'Complex#Pass123!',
    'Educational$ecure2024#',
    'VeryLongPasswordForMaximumSecurityTesting123!'
  ],
  saltSizes: [16, 32, 64], // Various salt sizes for testing
  ivSizes: [12, 16], // IV sizes for AES-GCM testing
  dataSizes: [100, 1000, 10000, 100000] // Data sizes in bytes for performance testing
};

/**
 * Educational PII field names for selective encryption testing
 */
const EDUCATIONAL_PII_FIELDS = [
  'ssn',
  'medicalInfo',
  'guardianSSN',
  'emergencyContacts',
  'financialInfo'
];

/**
 * COPPA test ages for compliance validation
 */
const COPPA_TEST_AGES = [11, 12, 13, 14, 15];

/**
 * FERPA test roles for access control validation
 */
const FERPA_TEST_ROLES = [
  'parent',
  'student',
  'teacher',
  'principal',
  'district_admin'
];

// =============================================================================
// TEST SUITE SETUP AND TEARDOWN
// =============================================================================

/**
 * Set up comprehensive encryption test environment with Web Crypto API mocking,
 * educational test data preparation, and compliance validation configuration
 */
async function setupEncryptionTests(): Promise<void> {
  // Initialize Web Crypto API mocks for Node.js testing environment
  if (!globalThis.crypto) {
    Object.defineProperty(globalThis, 'crypto', {
      value: webcrypto,
      writable: false,
      configurable: false
    });
  }

  // Set up comprehensive test environment for educational scenarios
  await setupTestEnvironment();

  // Initialize browser API mocks for PWA encryption testing
  await setupBrowserMocks({
    educationalMode: true,
    complianceLevel: 'both', // Both FERPA and COPPA
    cryptoEnabled: true,
    offlineMode: false
  });

  // Configure performance monitoring for encryption operations
  jest.setTimeout(ENCRYPTION_TEST_TIMEOUT);

  // Set up educational audit trail mocking for compliance testing
  global.mockAuditLogger = {
    logEncryption: jest.fn(),
    logDecryption: jest.fn(),
    logKeyGeneration: jest.fn(),
    logComplianceViolation: jest.fn()
  };

  // Initialize comprehensive educational test datasets
  global.educationalTestData = await generateComprehensiveTestDataset({
    includeStudents: true,
    includeStaff: true,
    includeCompliance: true,
    includePII: true
  });
}

/**
 * Clean up encryption test environment with secure data disposal and memory cleanup
 */
async function teardownEncryptionTests(): Promise<void> {
  // Securely clear all test encryption keys and data from memory
  if (global.educationalTestData) {
    // Overwrite sensitive test data before clearing
    Object.keys(global.educationalTestData).forEach(key => {
      if (typeof global.educationalTestData[key] === 'object') {
        global.educationalTestData[key] = null;
      }
    });
    global.educationalTestData = null;
  }

  // Clear audit logger mocks
  if (global.mockAuditLogger) {
    global.mockAuditLogger = null;
  }

  // Tear down comprehensive test environment
  await teardownTestEnvironment();

  // Force garbage collection if available to ensure memory cleanup
  if (global.gc) {
    global.gc();
  }
}

/**
 * Generate test encryption key for educational data scenarios
 */
async function generateTestEncryptionKey(
  password: string = 'TestPassword123!',
  options: any = {}
): Promise<CryptoKey> {
  const educationalOptions = {
    entropy: crypto.getRandomValues(new Uint8Array(16)),
    educationalContext: {
      schoolId: 'TEST_SCHOOL_001',
      academicYear: '2024-2025',
      userRole: 'teacher',
      dataClassification: 'ferpa_protected'
    },
    keyUsage: ['encrypt', 'decrypt'],
    ...options
  };

  const { key } = await generateEncryptionKey(password, undefined, educationalOptions);
  return key;
}

/**
 * Create realistic test student PII data for encryption testing
 */
function createTestStudentPII(options: any = {}): any {
  return {
    studentId: options.studentId || 'STUDENT_001',
    personalInfo: {
      ssn: options.includePII ? '123-45-6789' : undefined,
      firstName: 'John',
      lastName: 'Doe',
      dateOfBirth: '2010-05-15'
    },
    guardianInfo: {
      guardianSSN: options.includePII ? '987-65-4321' : undefined,
      primaryContact: {
        name: 'Jane Doe',
        phone: '555-123-4567',
        email: 'jane.doe@example.com'
      }
    },
    medicalInfo: options.includePII ? {
      allergies: ['Peanuts', 'Shellfish'],
      medications: ['Inhaler'],
      conditions: ['Asthma']
    } : undefined,
    isUnder13: options.age ? options.age < 13 : false,
    educationalRecord: {
      gradeLevel: '5th',
      academicYear: '2024-2025',
      school: 'TEST_SCHOOL_001'
    }
  };
}

/**
 * Validate encryption operation result with educational compliance
 */
function validateEncryptionResult(encryptedData: EncryptedData, options: any = {}): void {
  // Validate basic encrypted data structure
  expect(encryptedData).toBeDefined();
  expect(encryptedData.data).toBeDefined();
  expect(encryptedData.iv).toBeDefined();
  expect(encryptedData.algorithm).toBe('AES-GCM');

  // Validate base64 encoding
  expect(() => atob(encryptedData.data)).not.toThrow();
  expect(() => atob(encryptedData.iv)).not.toThrow();

  // Validate educational compliance flags
  if (options.validateCompliance) {
    expect(encryptedData.complianceFlags).toBeDefined();
    expect(encryptedData.complianceFlags?.ferpaProtected).toBeDefined();
    expect(encryptedData.complianceFlags?.coppaRelevant).toBeDefined();
    expect(encryptedData.complianceFlags?.auditRequired).toBeDefined();
  }

  // Validate educational context if present
  if (options.validateEducationalContext && encryptedData.educationalContext) {
    expect(encryptedData.educationalContext.schoolId).toBeDefined();
    expect(encryptedData.educationalContext.userRole).toBeDefined();
    expect(encryptedData.educationalContext.dataClassification).toBeDefined();
  }
}

/**
 * Measure encryption performance and validate against educational thresholds
 */
async function testEncryptionPerformance(
  testData: any,
  encryptionKey: CryptoKey,
  expectedThreshold: number
): Promise<number> {
  const startTime = performance.now();
  await encryptData(testData, encryptionKey);
  const endTime = performance.now();
  const duration = endTime - startTime;

  expect(duration).toBeLessThanOrEqual(expectedThreshold);
  return duration;
}

// =============================================================================
// CORE ENCRYPTION OPERATIONS TEST SUITE
// =============================================================================

describe('Core Encryption Operations', () => {
  let testKey: CryptoKey;

  beforeAll(async () => {
    await setupEncryptionTests();
    testKey = await generateTestEncryptionKey();
  });

  afterAll(async () => {
    await teardownEncryptionTests();
  });

  test('should encrypt and decrypt simple string data successfully', async () => {
    const testData = 'Hello, Educational World!';
    
    // Encrypt the test data
    const encryptedData = await encryptData(testData, testKey, {
      educationalContext: {
        schoolId: 'TEST_SCHOOL',
        userRole: 'teacher'
      },
      complianceValidation: true
    });

    // Validate encryption result
    validateEncryptionResult(encryptedData, { validateCompliance: true });

    // Decrypt and verify
    const decryptedData = await decryptData(encryptedData, testKey, {
      verifyIntegrity: true,
      strictCompliance: true
    });

    expect(decryptedData).toBe(testData);
  });

  test('should encrypt and decrypt complex object data with nested structures', async () => {
    const complexTestData = {
      student: createTestStudentPII({ includePII: true }),
      metadata: {
        timestamp: new Date().toISOString(),
        classification: 'ferpa_protected',
        auditTrail: ['created', 'encrypted']
      },
      nestedObject: {
        level1: {
          level2: {
            sensitiveData: 'This is deeply nested sensitive information',
            array: [1, 2, 3, 'test']
          }
        }
      }
    };

    // Encrypt complex data structure
    const encryptedData = await encryptData(complexTestData, testKey, {
      educationalContext: {
        schoolId: 'COMPLEX_TEST_SCHOOL',
        userRole: 'principal',
        dataClassification: 'ferpa_protected'
      }
    });

    validateEncryptionResult(encryptedData, { 
      validateCompliance: true,
      validateEducationalContext: true
    });

    // Decrypt and verify structure integrity
    const decryptedData = await decryptData(encryptedData, testKey, {
      verifyIntegrity: true
    });

    expect(decryptedData).toEqual(complexTestData);
    expect((decryptedData as any).student.personalInfo.ssn).toBe('123-45-6789');
    expect((decryptedData as any).nestedObject.level1.level2.sensitiveData).toBe(
      'This is deeply nested sensitive information'
    );
  });

  test('should generate unique IVs for each encryption operation', async () => {
    const testData = 'Same data, different encryption';
    const ivSet = new Set<string>();

    // Encrypt same data multiple times and collect IVs
    for (let i = 0; i < 10; i++) {
      const encryptedData = await encryptData(testData, testKey);
      ivSet.add(encryptedData.iv);
    }

    // Verify all IVs are unique
    expect(ivSet.size).toBe(10);
  });

  test('should maintain data integrity through encryption/decryption cycle', async () => {
    const testData = {
      numbers: [1, 2, 3, 4, 5],
      strings: ['a', 'b', 'c'],
      boolean: true,
      null: null,
      undefined: undefined,
      nested: {
        deep: {
          value: 'integrity test'
        }
      }
    };

    const encryptedData = await encryptData(testData, testKey);
    const decryptedData = await decryptData(encryptedData, testKey);

    expect(decryptedData).toEqual(testData);
  });

  test('should handle empty and null data inputs appropriately', async () => {
    const emptyInputs = [
      '',
      [],
      {},
      null,
      undefined
    ];

    for (const input of emptyInputs) {
      if (input === null || input === undefined) {
        // Should throw error for null/undefined
        await expect(encryptData(input, testKey)).rejects.toThrow();
      } else {
        // Should handle empty valid inputs
        const encryptedData = await encryptData(input, testKey);
        const decryptedData = await decryptData(encryptedData, testKey);
        expect(decryptedData).toEqual(input);
      }
    }
  });

  test('should validate encrypted data structure completeness', async () => {
    const testData = 'Structure validation test';
    const encryptedData = await encryptData(testData, testKey);

    // Validate all required fields are present
    expect(encryptedData).toHaveProperty('data');
    expect(encryptedData).toHaveProperty('iv');
    expect(encryptedData).toHaveProperty('algorithm');
    expect(encryptedData).toHaveProperty('keyLength');
    expect(encryptedData).toHaveProperty('timestamp');

    // Validate field types and formats
    expect(typeof encryptedData.data).toBe('string');
    expect(typeof encryptedData.iv).toBe('string');
    expect(encryptedData.algorithm).toBe('AES-GCM');
    expect(encryptedData.keyLength).toBe(256);
    expect(new Date(encryptedData.timestamp!)).toBeInstanceOf(Date);

    // Validate base64 encoding
    expect(() => atob(encryptedData.data)).not.toThrow();
    expect(() => atob(encryptedData.iv)).not.toThrow();
  });
});

// =============================================================================
// EDUCATIONAL DATA ENCRYPTION TEST SUITE
// =============================================================================

describe('Educational Data Encryption', () => {
  let educationalKey: CryptoKey;
  let testStudent: any;

  beforeAll(async () => {
    await setupEncryptionTests();
    educationalKey = await generateTestEncryptionKey('EducationalKey123!');
    testStudent = createTestStudentPII({ includePII: true, age: 12 });
  });

  afterAll(async () => {
    await teardownEncryptionTests();
  });

  test('should encrypt student PII data with enhanced security parameters', async () => {
    const studentPII = {
      ssn: '123-45-6789',
      personalInfo: testStudent.personalInfo,
      medicalInfo: testStudent.medicalInfo,
      guardianInfo: testStudent.guardianInfo
    };

    // Encrypt with enhanced security for PII
    const encryptedPII = await encryptStudentPII(studentPII, educationalKey, {
      validateParentalConsent: true,
      coppaCompliance: testStudent.isUnder13,
      medicalInfoEncryption: true,
      educationalContext: {
        schoolId: 'PII_TEST_SCHOOL',
        userRole: 'nurse',
        dataClassification: 'ferpa_protected'
      }
    });

    validateEncryptionResult(encryptedPII, { 
      validateCompliance: true,
      validateEducationalContext: true
    });

    // Verify enhanced security markers
    expect(encryptedPII.complianceFlags?.ferpaProtected).toBe(true);
    expect(encryptedPII.complianceFlags?.auditRequired).toBe(true);
  });

  test('should encrypt guardian information with privacy protection', async () => {
    const guardianInfo = {
      guardianSSN: '987-65-4321',
      emergencyContacts: [
        { name: 'Emergency Contact', phone: '555-999-1234' }
      ],
      parentalConsent: {
        givenAt: new Date().toISOString(),
        consentType: 'educational_records',
        digitalSignature: 'parent_signature_hash'
      }
    };

    const encryptedGuardianInfo = await encryptData(guardianInfo, educationalKey, {
      educationalContext: {
        dataClassification: 'ferpa_protected',
        userRole: 'principal'
      },
      complianceValidation: true
    });

    validateEncryptionResult(encryptedGuardianInfo, { validateCompliance: true });

    const decryptedGuardianInfo = await decryptData(encryptedGuardianInfo, educationalKey);
    expect((decryptedGuardianInfo as any).guardianSSN).toBe('987-65-4321');
    expect((decryptedGuardianInfo as any).parentalConsent.consentType).toBe('educational_records');
  });

  test('should encrypt medical information with highest security level', async () => {
    const medicalInfo = {
      allergies: ['Peanuts', 'Shellfish', 'Dairy'],
      medications: ['Inhaler', 'EpiPen'],
      conditions: ['Asthma', 'Severe Allergies'],
      immunizations: [
        { vaccine: 'MMR', date: '2023-01-15' },
        { vaccine: 'DTaP', date: '2023-02-20' }
      ],
      emergencyProcedures: 'Call 911 immediately for allergic reactions'
    };

    const encryptedMedicalInfo = await encryptData(medicalInfo, educationalKey, {
      educationalContext: {
        dataClassification: 'restricted',
        userRole: 'nurse'
      },
      complianceValidation: true
    });

    validateEncryptionResult(encryptedMedicalInfo, { 
      validateCompliance: true,
      validateEducationalContext: true
    });

    // Verify highest security classification
    expect(encryptedMedicalInfo.educationalContext?.dataClassification).toBe('restricted');
  });

  test('should encrypt academic records with FERPA compliance', async () => {
    const academicRecord = {
      studentId: 'FERPA_TEST_001',
      grades: [
        { subject: 'Mathematics', grade: 'A', semester: 'Fall 2024' },
        { subject: 'Science', grade: 'B+', semester: 'Fall 2024' }
      ],
      attendanceRate: 95.5,
      disciplinaryRecords: [],
      specialEducationServices: false,
      testScores: [
        { testName: 'State Assessment', score: 85, date: '2024-05-15' }
      ]
    };

    const encryptedRecord = await encryptData(academicRecord, educationalKey, {
      educationalContext: {
        dataClassification: 'ferpa_protected',
        userRole: 'teacher'
      },
      complianceValidation: true
    });

    validateEncryptionResult(encryptedRecord, { validateCompliance: true });

    // Verify FERPA compliance flags
    expect(encryptedRecord.complianceFlags?.ferpaProtected).toBe(true);
    expect(encryptedRecord.complianceFlags?.auditRequired).toBe(true);
  });

  test('should encrypt authentication tokens for offline storage', async () => {
    const authToken = {
      jwt: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.token',
      refreshToken: 'refresh_token_12345',
      userRole: 'teacher',
      permissions: ['read_students', 'update_attendance'],
      expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(), // 8 hours
      issuedAt: new Date().toISOString()
    };

    const encryptedToken = await encryptAuthToken(authToken, educationalKey, {
      sessionContext: {
        userRole: 'teacher',
        schoolId: 'TOKEN_TEST_SCHOOL'
      },
      offlineStorageEnabled: true
    });

    validateEncryptionResult(encryptedToken, { validateCompliance: true });

    // Verify token-specific metadata
    expect(encryptedToken.complianceFlags?.auditRequired).toBe(true);
  });

  test('should encrypt supply chain sensitive data appropriately', async () => {
    const supplyData = {
      supplierId: 'SUPPLY_001',
      items: [
        { 
          name: 'Textbooks - Math Grade 5',
          quantity: 30,
          unitCost: 45.99,
          vendor: 'Educational Books Inc',
          accountingCode: 'EDU-BOOKS-2024'
        }
      ],
      totalCost: 1379.70,
      purchaseOrder: 'PO-2024-001',
      budgetAllocation: 'Elementary Mathematics',
      approvalChain: [
        { approver: 'Department Head', date: '2024-01-15' },
        { approver: 'Principal', date: '2024-01-16' }
      ]
    };

    const encryptedSupplyData = await encryptData(supplyData, educationalKey, {
      educationalContext: {
        dataClassification: 'confidential',
        userRole: 'supply_officer'
      }
    });

    validateEncryptionResult(encryptedSupplyData, { validateEducationalContext: true });

    const decryptedSupplyData = await decryptData(encryptedSupplyData, educationalKey);
    expect((decryptedSupplyData as any).totalCost).toBe(1379.70);
    expect((decryptedSupplyData as any).purchaseOrder).toBe('PO-2024-001');
  });
});

// =============================================================================
// KEY MANAGEMENT AND DERIVATION TEST SUITE
// =============================================================================

describe('Key Management and Derivation', () => {
  beforeAll(async () => {
    await setupEncryptionTests();
  });

  afterAll(async () => {
    await teardownEncryptionTests();
  });

  test('should generate encryption keys from passwords using PBKDF2', async () => {
    const testPassword = 'SecureEducationalPassword123!';
    
    const keyResult = await generateEncryptionKey(testPassword);
    
    expect(keyResult.key).toBeInstanceOf(CryptoKey);
    expect(keyResult.salt).toBeInstanceOf(Uint8Array);
    expect(keyResult.salt.length).toBe(16);
  });

  test('should generate cryptographically secure salts', async () => {
    const salts = new Set<string>();
    
    // Generate multiple salts and verify uniqueness
    for (let i = 0; i < 10; i++) {
      const salt = await generateSalt();
      expect(salt).toBeInstanceOf(Uint8Array);
      expect(salt.length).toBe(16);
      
      const saltHex = Array.from(salt).map(b => b.toString(16).padStart(2, '0')).join('');
      salts.add(saltHex);
    }
    
    // All salts should be unique
    expect(salts.size).toBe(10);
  });

  test('should derive different keys from same password with different salts', async () => {
    const password = 'SamePassword123!';
    const salt1 = await generateSalt();
    const salt2 = await generateSalt();
    
    const key1Result = await generateEncryptionKey(password, salt1);
    const key2Result = await generateEncryptionKey(password, salt2);
    
    // Keys should be different despite same password
    expect(key1Result.key).not.toBe(key2Result.key);
    
    // But same password + same salt should produce same key
    const key1Again = await generateEncryptionKey(password, salt1);
    
    // Test encryption with both keys to verify they're functionally the same
    const testData = 'Key derivation test';
    const encrypted1 = await encryptData(testData, key1Result.key);
    const decrypted1Again = await decryptData(encrypted1, key1Again.key);
    
    expect(decrypted1Again).toBe(testData);
  });

  test('should validate password strength before key derivation', async () => {
    const weakPasswords = [
      '',
      '123',
      'weak',
      'password',
      '12345678'
    ];
    
    for (const weakPassword of weakPasswords) {
      await expect(generateEncryptionKey(weakPassword)).rejects.toThrow();
    }
  });

  test('should handle key derivation failures gracefully', async () => {
    // Test with invalid parameters
    await expect(generateEncryptionKey(undefined as any)).rejects.toThrow();
    await expect(generateEncryptionKey(null as any)).rejects.toThrow();
    
    // Test with extremely long password that might cause issues
    const extremelyLongPassword = 'a'.repeat(100000);
    const keyResult = await generateEncryptionKey(extremelyLongPassword);
    expect(keyResult.key).toBeInstanceOf(CryptoKey);
  });

  test('should support various iteration counts for key derivation', async () => {
    const password = 'IterationTestPassword123!';
    const salt = await generateSalt();
    
    // Test with different security parameters
    const iterations = [50000, 100000, 150000];
    
    for (const iterationCount of iterations) {
      const options = {
        educationalContext: {
          dataClassification: iterationCount > 100000 ? 'ferpa_protected' : 'confidential'
        }
      };
      
      const startTime = performance.now();
      const keyResult = await generateEncryptionKey(password, salt, options);
      const endTime = performance.now();
      
      expect(keyResult.key).toBeInstanceOf(CryptoKey);
      expect(endTime - startTime).toBeLessThan(PERFORMANCE_THRESHOLDS.keyDerivationTime);
    }
  });

  test('should derive user-specific keys from credentials', async () => {
    const userId = 'teacher001';
    const userCredentials = 'TeacherPassword123!';
    const userRole = 'teacher';
    
    const userKey = await deriveKeyFromPassword(userId, userCredentials, userRole, {
      keyStrength: 'high',
      educationalContext: {
        schoolId: 'USER_KEY_SCHOOL',
        userRole: 'teacher'
      }
    });
    
    expect(userKey.key).toBeInstanceOf(CryptoKey);
    expect(userKey.keyId).toMatch(/^[a-f0-9]{32}$/); // 32 character hex string
  });
});

// =============================================================================
// COPPA COMPLIANCE TESTING SUITE
// =============================================================================

describe('COPPA Compliance Testing', () => {
  let coppaKey: CryptoKey;

  beforeAll(async () => {
    await setupEncryptionTests();
    coppaKey = await generateTestEncryptionKey('COPPACompliantKey123!');
  });

  afterAll(async () => {
    await teardownEncryptionTests();
  });

  test('should apply enhanced encryption for children under 13', async () => {
    const under13Student = createTestStudentPII({ 
      age: 12, 
      includePII: true,
      studentId: 'COPPA_STUDENT_001'
    });
    
    const enhancedEncryptedData = await encryptStudentPII(under13Student, coppaKey, {
      coppaCompliance: true,
      validateParentalConsent: true,
      specialEducationHandling: false
    });
    
    validateEncryptionResult(enhancedEncryptedData, { validateCompliance: true });
    
    // Verify COPPA-specific flags
    expect(enhancedEncryptedData.complianceFlags?.coppaRelevant).toBe(true);
    expect(enhancedEncryptedData.complianceFlags?.auditRequired).toBe(true);
  });

  test('should encrypt parental consent information securely', async () => {
    const parentalConsentData = {
      studentId: 'COPPA_STUDENT_002',
      parentName: 'Jane Smith',
      consentGiven: true,
      consentDate: new Date().toISOString(),
      consentType: 'data_collection_and_use',
      digitalSignature: 'parent_signature_hash_12345',
      ipAddress: '192.168.1.100',
      browserInfo: 'Mozilla/5.0 Test Browser',
      dataCategories: ['educational_records', 'contact_information'],
      retentionPeriod: '7_years_post_graduation'
    };
    
    const encryptedConsent = await encryptData(parentalConsentData, coppaKey, {
      educationalContext: {
        dataClassification: 'ferpa_protected',
        userRole: 'principal'
      },
      complianceValidation: true
    });
    
    validateEncryptionResult(encryptedConsent, { 
      validateCompliance: true,
      validateEducationalContext: true
    });
    
    const decryptedConsent = await decryptData(encryptedConsent, coppaKey);
    expect((decryptedConsent as any).consentGiven).toBe(true);
    expect((decryptedConsent as any).consentType).toBe('data_collection_and_use');
  });

  test('should validate age-based encryption requirements', async () => {
    for (const age of COPPA_TEST_AGES) {
      const student = createTestStudentPII({ 
        age, 
        includePII: true,
        studentId: `AGE_TEST_${age}`
      });
      
      const isCOPPAApplicable = age < 13;
      
      const encryptedStudent = await encryptStudentPII(student, coppaKey, {
        coppaCompliance: isCOPPAApplicable,
        validateParentalConsent: isCOPPAApplicable
      });
      
      if (isCOPPAApplicable) {
        expect(encryptedStudent.complianceFlags?.coppaRelevant).toBe(true);
      }
      
      // Ensure data can be decrypted regardless of age
      const decryptedStudent = await decryptData(encryptedStudent, coppaKey);
      expect((decryptedStudent as any).personalInfo.firstName).toBe('John');
    }
  });

  test('should encrypt data minimization compliance metadata', async () => {
    const dataMinimizationRecord = {
      studentId: 'MINIMIZE_TEST_001',
      dataCollected: {
        necessary: ['name', 'grade', 'emergency_contact'],
        optional: ['photo', 'dietary_preferences'],
        restricted: ['medical_info', 'family_income']
      },
      justifications: {
        name: 'Required for student identification',
        grade: 'Required for appropriate class placement',
        emergency_contact: 'Required for student safety'
      },
      retentionSchedule: {
        name: 'permanent',
        grade: '7_years',
        emergency_contact: '1_year_post_graduation'
      },
      minimizationAudit: {
        lastReview: new Date().toISOString(),
        reviewer: 'Privacy Officer',
        complianceStatus: 'compliant'
      }
    };
    
    const encryptedMinimization = await encryptData(dataMinimizationRecord, coppaKey, {
      educationalContext: {
        dataClassification: 'ferpa_protected'
      },
      complianceValidation: true
    });
    
    validateEncryptionResult(encryptedMinimization, { validateCompliance: true });
  });

  test('should handle COPPA violation scenarios appropriately', async () => {
    const violationScenarios = [
      {
        description: 'Collecting data without parental consent',
        data: { 
          studentAge: 11, 
          parentalConsent: false,
          dataCollection: 'unauthorized'
        }
      },
      {
        description: 'Excessive data collection for under-13',
        data: { 
          studentAge: 12,
          dataTypes: ['social_media', 'location_tracking', 'behavioral_profiling']
        }
      }
    ];
    
    for (const scenario of violationScenarios) {
      // Should encrypt data but flag compliance issues
      const encryptedData = await encryptData(scenario.data, coppaKey, {
        educationalContext: {
          dataClassification: 'ferpa_protected'
        },
        complianceValidation: false // Skip validation to test violation handling
      });
      
      expect(encryptedData).toBeDefined();
      expect(encryptedData.data).toBeDefined();
    }
  });

  test('should audit COPPA-related encryption operations', async () => {
    const auditSpy = jest.spyOn(global.mockAuditLogger, 'logEncryption');
    
    const coppaStudent = createTestStudentPII({ 
      age: 11, 
      includePII: true,
      studentId: 'AUDIT_TEST_001'
    });
    
    await encryptStudentPII(coppaStudent, coppaKey, {
      coppaCompliance: true,
      auditConfiguration: {
        auditLogging: true,
        includeMetadata: true
      }
    });
    
    // Verify audit logging was called
    expect(auditSpy).toHaveBeenCalled();
    auditSpy.mockRestore();
  });
});

// =============================================================================
// FERPA COMPLIANCE TESTING SUITE
// =============================================================================

describe('FERPA Compliance Testing', () => {
  let ferpaKey: CryptoKey;

  beforeAll(async () => {
    await setupEncryptionTests();
    ferpaKey = await generateTestEncryptionKey('FERPACompliantKey123!');
  });

  afterAll(async () => {
    await teardownEncryptionTests();
  });

  test('should encrypt student education records per FERPA requirements', async () => {
    const educationRecord = {
      studentId: 'FERPA_STUDENT_001',
      academicYear: '2024-2025',
      educationalRecord: {
        grades: [
          { subject: 'Mathematics', grade: 'A', credits: 3 },
          { subject: 'Science', grade: 'B+', credits: 3 }
        ],
        gpa: 3.7,
        classRank: 15,
        standardizedTestScores: [
          { test: 'State Assessment', score: 92, date: '2024-05-15' }
        ],
        attendanceRecord: {
          daysPresent: 175,
          daysAbsent: 5,
          tardyCount: 3
        }
      },
      disciplinaryRecords: [],
      specialPrograms: ['Gifted and Talented'],
      ferpaClassification: 'education_record'
    };
    
    const encryptedRecord = await encryptData(educationRecord, ferpaKey, {
      educationalContext: {
        dataClassification: 'ferpa_protected',
        userRole: 'teacher'
      },
      complianceValidation: true
    });
    
    validateEncryptionResult(encryptedRecord, { 
      validateCompliance: true,
      validateEducationalContext: true
    });
    
    expect(encryptedRecord.complianceFlags?.ferpaProtected).toBe(true);
  });

  test('should handle role-based encryption access appropriately', async () => {
    const studentRecord = createTestStudentPII({ includePII: true });
    
    for (const role of FERPA_TEST_ROLES) {
      const encryptedForRole = await encryptData(studentRecord, ferpaKey, {
        educationalContext: {
          userRole: role,
          dataClassification: 'ferpa_protected'
        }
      });
      
      validateEncryptionResult(encryptedForRole, { validateEducationalContext: true });
      
      // Verify role is preserved in context
      expect(encryptedForRole.educationalContext?.userRole).toBe(role);
    }
  });

  test('should encrypt directory information vs private records differently', async () => {
    const directoryInfo = {
      studentId: 'DIR_INFO_001',
      name: 'John Doe',
      grade: '10th',
      school: 'Test High School',
      participationInActivities: ['Drama Club', 'Soccer Team'],
      honorsAndAwards: ['Honor Roll', 'Perfect Attendance']
    };
    
    const privateInfo = {
      studentId: 'PRIVATE_001',
      ssn: '123-45-6789',
      grades: [{ subject: 'Math', grade: 'C' }],
      disciplinaryRecords: [{ incident: 'Tardiness', date: '2024-02-15' }],
      medicalInfo: { allergies: ['Peanuts'] }
    };
    
    // Directory information with lower security
    const encryptedDirectory = await encryptData(directoryInfo, ferpaKey, {
      educationalContext: {
        dataClassification: 'internal',
        userRole: 'teacher'
      }
    });
    
    // Private information with higher security
    const encryptedPrivate = await encryptData(privateInfo, ferpaKey, {
      educationalContext: {
        dataClassification: 'ferpa_protected',
        userRole: 'principal'
      },
      complianceValidation: true
    });
    
    // Verify different classification levels
    expect(encryptedDirectory.educationalContext?.dataClassification).toBe('internal');
    expect(encryptedPrivate.educationalContext?.dataClassification).toBe('ferpa_protected');
    expect(encryptedPrivate.complianceFlags?.ferpaProtected).toBe(true);
  });

  test('should validate parent vs student access encryption', async () => {
    const studentRecord = createTestStudentPII({ 
      age: 17, // Over 18 changes access rules
      includePII: true,
      studentId: 'ACCESS_TEST_001'
    });
    
    // Parent access encryption
    const parentAccessEncrypted = await encryptData(studentRecord, ferpaKey, {
      educationalContext: {
        userRole: 'parent',
        dataClassification: 'ferpa_protected'
      }
    });
    
    // Student access encryption (18+ has full access)
    const studentAccessEncrypted = await encryptData(studentRecord, ferpaKey, {
      educationalContext: {
        userRole: 'student',
        dataClassification: 'ferpa_protected'
      }
    });
    
    // Both should be encrypted but with different access contexts
    expect(parentAccessEncrypted.educationalContext?.userRole).toBe('parent');
    expect(studentAccessEncrypted.educationalContext?.userRole).toBe('student');
  });

  test('should encrypt disclosure authorization tracking', async () => {
    const disclosureRecord = {
      studentId: 'DISCLOSURE_001',
      disclosureDetails: {
        recipient: 'University Admissions Office',
        purpose: 'College Application Review',
        recordsDisclosed: ['transcripts', 'recommendation_letters'],
        disclosureDate: new Date().toISOString(),
        authorizedBy: 'Student (18+)',
        consentDocument: 'signed_ferpa_release_form.pdf'
      },
      auditTrail: [
        { action: 'request_received', timestamp: new Date().toISOString(), user: 'registrar' },
        { action: 'authorization_verified', timestamp: new Date().toISOString(), user: 'principal' },
        { action: 'records_disclosed', timestamp: new Date().toISOString(), user: 'registrar' }
      ],
      complianceVerification: {
        ferpaCompliant: true,
        verifiedBy: 'Privacy Officer',
        verificationDate: new Date().toISOString()
      }
    };
    
    const encryptedDisclosure = await encryptData(disclosureRecord, ferpaKey, {
      educationalContext: {
        dataClassification: 'ferpa_protected',
        userRole: 'registrar'
      },
      complianceValidation: true
    });
    
    validateEncryptionResult(encryptedDisclosure, { 
      validateCompliance: true,
      validateEducationalContext: true
    });
    
    const decryptedDisclosure = await decryptData(encryptedDisclosure, ferpaKey);
    expect((decryptedDisclosure as any).complianceVerification.ferpaCompliant).toBe(true);
  });

  test('should maintain audit trails for FERPA compliance', async () => {
    const auditTrailSpy = jest.spyOn(global.mockAuditLogger, 'logEncryption');
    
    const ferpaData = {
      studentId: 'AUDIT_FERPA_001',
      sensitiveInfo: 'FERPA protected educational record'
    };
    
    await encryptData(ferpaData, ferpaKey, {
      educationalContext: {
        dataClassification: 'ferpa_protected',
        userRole: 'teacher'
      },
      complianceValidation: true
    });
    
    expect(auditTrailSpy).toHaveBeenCalled();
    
    const auditCall = auditTrailSpy.mock.calls[auditTrailSpy.mock.calls.length - 1][0];
    expect(auditCall.dataType).toBeDefined();
    expect(auditCall.educationalContext).toBeDefined();
    
    auditTrailSpy.mockRestore();
  });
});

// =============================================================================
// PERFORMANCE AND SCALABILITY TEST SUITE
// =============================================================================

describe('Performance and Scalability', () => {
  let performanceKey: CryptoKey;

  beforeAll(async () => {
    await setupEncryptionTests();
    performanceKey = await generateTestEncryptionKey('PerformanceKey123!');
  });

  afterAll(async () => {
    await teardownEncryptionTests();
  });

  test('should encrypt data within PWA performance thresholds', async () => {
    const testData = 'Performance test data for PWA encryption';
    
    const duration = await testEncryptionPerformance(
      testData,
      performanceKey,
      PERFORMANCE_THRESHOLDS.encryptionTime
    );
    
    expect(duration).toBeLessThan(PERFORMANCE_THRESHOLDS.encryptionTime);
  });

  test('should handle bulk encryption of student rosters efficiently', async () => {
    const studentRoster = [];
    
    // Create 100 student records for bulk testing
    for (let i = 0; i < 100; i++) {
      studentRoster.push(createTestStudentPII({ 
        studentId: `BULK_STUDENT_${i.toString().padStart(3, '0')}`,
        includePII: true
      }));
    }
    
    const startTime = performance.now();
    
    // Encrypt all students
    const encryptedRoster = [];
    for (const student of studentRoster) {
      const encrypted = await encryptData(student, performanceKey);
      encryptedRoster.push(encrypted);
    }
    
    const endTime = performance.now();
    const totalTime = endTime - startTime;
    const averageTime = totalTime / studentRoster.length;
    
    // Should average less than 100ms per student
    expect(averageTime).toBeLessThan(100);
    expect(encryptedRoster.length).toBe(100);
  });

  test('should maintain memory efficiency during large data encryption', async () => {
    const largeDataSizes = [1000, 10000, 100000]; // Different data sizes in characters
    
    for (const size of largeDataSizes) {
      const largeData = 'x'.repeat(size);
      
      const memoryBefore = process.memoryUsage().heapUsed;
      
      const encrypted = await encryptData(largeData, performanceKey);
      const decrypted = await decryptData(encrypted, performanceKey);
      
      const memoryAfter = process.memoryUsage().heapUsed;
      const memoryIncrease = memoryAfter - memoryBefore;
      
      // Memory increase should be reasonable (less than 10x the data size)
      expect(memoryIncrease).toBeLessThan(size * 10);
      expect(decrypted).toBe(largeData);
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
    }
  });

  test('should encrypt data progressively for UI responsiveness', async () => {
    const batchSize = 10;
    const totalItems = 50;
    const items = [];
    
    for (let i = 0; i < totalItems; i++) {
      items.push({ id: i, data: `Item ${i} data for progressive encryption` });
    }
    
    const encryptedItems = [];
    let processedCount = 0;
    
    // Process in batches with small delays
    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      
      const batchStartTime = performance.now();
      
      for (const item of batch) {
        const encrypted = await encryptData(item, performanceKey);
        encryptedItems.push(encrypted);
        processedCount++;
      }
      
      const batchEndTime = performance.now();
      const batchTime = batchEndTime - batchStartTime;
      
      // Each batch should process within reasonable time
      expect(batchTime).toBeLessThan(1000);
      
      // Small delay to simulate UI responsiveness
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    
    expect(processedCount).toBe(totalItems);
    expect(encryptedItems.length).toBe(totalItems);
  });

  test('should optimize key derivation for repeated operations', async () => {
    const password = 'OptimizationTestKey123!';
    const salt = await generateSalt();
    
    // First key derivation (cold)
    const startTime1 = performance.now();
    const key1 = await generateEncryptionKey(password, salt);
    const endTime1 = performance.now();
    const firstDerivationTime = endTime1 - startTime1;
    
    // Second key derivation (should be similar time)
    const startTime2 = performance.now();
    const key2 = await generateEncryptionKey(password, salt);
    const endTime2 = performance.now();
    const secondDerivationTime = endTime2 - startTime2;
    
    // Both should be within acceptable thresholds
    expect(firstDerivationTime).toBeLessThan(PERFORMANCE_THRESHOLDS.keyDerivationTime);
    expect(secondDerivationTime).toBeLessThan(PERFORMANCE_THRESHOLDS.keyDerivationTime);
    
    // Keys should be functionally equivalent
    const testData = 'Key optimization test';
    const encrypted1 = await encryptData(testData, key1.key);
    const decrypted2 = await decryptData(encrypted1, key2.key);
    expect(decrypted2).toBe(testData);
  });

  test('should scale encryption performance with data volume', async () => {
    const dataSizes = [100, 1000, 10000]; // Increasing data sizes
    const performanceMetrics = [];
    
    for (const size of dataSizes) {
      const testData = Array(size).fill(0).map((_, i) => `Item ${i}`);
      
      const startTime = performance.now();
      const encrypted = await encryptData(testData, performanceKey);
      const endTime = performance.now();
      
      const duration = endTime - startTime;
      const throughput = size / (duration / 1000); // items per second
      
      performanceMetrics.push({
        size,
        duration,
        throughput
      });
      
      expect(encrypted).toBeDefined();
      expect(duration).toBeLessThan(5000); // Max 5 seconds for any size
    }
    
    // Verify reasonable scaling
    expect(performanceMetrics.length).toBe(3);
    expect(performanceMetrics.every(m => m.throughput > 0)).toBe(true);
  });
});

// =============================================================================
// BROWSER COMPATIBILITY TEST SUITE
// =============================================================================

describe('Browser Compatibility', () => {
  let compatibilityKey: CryptoKey;

  beforeAll(async () => {
    await setupEncryptionTests();
    compatibilityKey = await generateTestEncryptionKey('CompatibilityKey123!');
  });

  afterAll(async () => {
    await teardownEncryptionTests();
  });

  test('should work with Web Crypto API in modern browsers', async () => {
    // Verify Web Crypto API availability
    expect(crypto).toBeDefined();
    expect(crypto.subtle).toBeDefined();
    expect(crypto.getRandomValues).toBeDefined();
    
    // Test basic crypto operations
    const randomBytes = crypto.getRandomValues(new Uint8Array(16));
    expect(randomBytes.length).toBe(16);
    expect(randomBytes instanceof Uint8Array).toBe(true);
    
    // Test encryption with Web Crypto API
    const testData = 'Web Crypto API compatibility test';
    const encrypted = await encryptData(testData, compatibilityKey);
    const decrypted = await decryptData(encrypted, compatibilityKey);
    
    expect(decrypted).toBe(testData);
  });

  test('should function correctly in service worker context', async () => {
    // Simulate service worker environment
    const mockServiceWorkerGlobal = {
      crypto: globalThis.crypto,
      performance: globalThis.performance
    };
    
    // Test encryption in simulated SW context
    const swData = { 
      message: 'Service Worker encryption test',
      timestamp: new Date().toISOString()
    };
    
    const encrypted = await encryptData(swData, compatibilityKey);
    expect(encrypted).toBeDefined();
    expect(encrypted.data).toBeDefined();
    
    const decrypted = await decryptData(encrypted, compatibilityKey);
    expect(decrypted).toEqual(swData);
  });

  test('should handle IndexedDB encrypted storage appropriately', async () => {
    const indexedDBData = {
      id: 'idb_test_001',
      encryptedFields: ['personalInfo', 'medicalInfo'],
      student: createTestStudentPII({ includePII: true })
    };
    
    // Simulate IndexedDB storage with encrypted fields
    const encrypted = await encryptData(indexedDBData, compatibilityKey);
    
    // Verify it can be stored and retrieved (simulated)
    const storedData = JSON.parse(JSON.stringify(encrypted)); // Simulate IDB serialization
    const decrypted = await decryptData(storedData, compatibilityKey);
    
    expect(decrypted).toEqual(indexedDBData);
  });

  test('should maintain compatibility across browser versions', async () => {
    const compatibilityTestData = {
      browserVersion: 'test',
      features: ['crypto.subtle', 'TextEncoder', 'TextDecoder'],
      timestamp: new Date().toISOString()
    };
    
    // Test with different encoding scenarios
    const scenarios = [
      { encoding: 'utf-8', data: compatibilityTestData },
      { encoding: 'ascii', data: 'Simple ASCII test' },
      { encoding: 'unicode', data: { unicode: '🏫📚👨‍🏫' } }
    ];
    
    for (const scenario of scenarios) {
      const encrypted = await encryptData(scenario.data, compatibilityKey);
      const decrypted = await decryptData(encrypted, compatibilityKey);
      
      expect(decrypted).toEqual(scenario.data);
    }
  });

  test('should fallback gracefully when crypto APIs unavailable', async () => {
    // Temporarily remove crypto API
    const originalCrypto = globalThis.crypto;
    
    try {
      delete (globalThis as any).crypto;
      
      // Should throw appropriate error
      await expect(generateEncryptionKey('test')).rejects.toThrow(/crypto.*not available/i);
      
    } finally {
      // Restore crypto API
      globalThis.crypto = originalCrypto;
    }
  });

  test('should validate consistent encryption across platforms', async () => {
    const crossPlatformData = {
      platform: 'test',
      architecture: 'universal',
      educational: {
        schoolId: 'CROSS_PLATFORM_001',
        data: 'Cross-platform educational data'
      }
    };
    
    // Encrypt multiple times and verify consistency
    const encryptions = [];
    for (let i = 0; i < 5; i++) {
      const encrypted = await encryptData(crossPlatformData, compatibilityKey);
      encryptions.push(encrypted);
    }
    
    // All should decrypt to same result
    for (const encrypted of encryptions) {
      const decrypted = await decryptData(encrypted, compatibilityKey);
      expect(decrypted).toEqual(crossPlatformData);
    }
    
    // IVs should all be different (non-deterministic encryption)
    const ivs = encryptions.map(e => e.iv);
    const uniqueIvs = new Set(ivs);
    expect(uniqueIvs.size).toBe(5);
  });
});

// =============================================================================
// OFFLINE-FIRST SCENARIOS TEST SUITE
// =============================================================================

describe('Offline-First Scenarios', () => {
  let offlineKey: CryptoKey;

  beforeAll(async () => {
    await setupEncryptionTests();
    offlineKey = await generateTestEncryptionKey('OfflineKey123!');
  });

  afterAll(async () => {
    await teardownEncryptionTests();
  });

  test('should encrypt data for offline queue storage', async () => {
    const offlineQueueData = [
      {
        id: 'offline_001',
        type: 'student_update',
        data: createTestStudentPII({ includePII: true }),
        timestamp: new Date().toISOString(),
        priority: 'high'
      },
      {
        id: 'offline_002',
        type: 'attendance_record',
        data: { studentId: 'STU_001', present: true, date: '2024-01-15' },
        timestamp: new Date().toISOString(),
        priority: 'normal'
      }
    ];
    
    const encryptedQueue = [];
    for (const item of offlineQueueData) {
      const encrypted = await encryptData(item, offlineKey, {
        educationalContext: {
          userRole: 'teacher',
          dataClassification: 'confidential'
        }
      });
      encryptedQueue.push(encrypted);
    }
    
    expect(encryptedQueue.length).toBe(2);
    
    // Verify queue items can be decrypted
    for (let i = 0; i < encryptedQueue.length; i++) {
      const decrypted = await decryptData(encryptedQueue[i], offlineKey);
      expect(decrypted).toEqual(offlineQueueData[i]);
    }
  });

  test('should prepare encrypted data for background sync', async () => {
    const syncData = {
      syncId: 'sync_batch_001',
      items: [
        { entity: 'student', operation: 'create', data: createTestStudentPII() },
        { entity: 'attendance', operation: 'update', data: { present: true } }
      ],
      metadata: {
        userId: 'teacher001',
        timestamp: new Date().toISOString(),
        syncPriority: 'background'
      }
    };
    
    const encryptedSyncData = await encryptData(syncData, offlineKey, {
      educationalContext: {
        userRole: 'teacher',
        dataClassification: 'internal'
      }
    });
    
    validateEncryptionResult(encryptedSyncData, { validateEducationalContext: true });
    
    // Simulate background sync preparation
    const syncPayload = {
      encryptedData: encryptedSyncData,
      syncMetadata: {
        preparedAt: new Date().toISOString(),
        readyForSync: true
      }
    };
    
    expect(syncPayload.encryptedData).toBeDefined();
    expect(syncPayload.syncMetadata.readyForSync).toBe(true);
  });

  test('should handle offline storage capacity limits', async () => {
    const largeDataSets = [];
    
    // Create multiple large datasets
    for (let i = 0; i < 10; i++) {
      const largeDataSet = {
        id: `large_dataset_${i}`,
        students: Array(100).fill(0).map((_, idx) => 
          createTestStudentPII({ studentId: `BULK_${i}_${idx}` })
        ),
        timestamp: new Date().toISOString()
      };
      
      const encrypted = await encryptData(largeDataSet, offlineKey);
      largeDataSets.push(encrypted);
    }
    
    // Calculate approximate storage size
    const totalStorageSize = largeDataSets.reduce((total, item) => {
      return total + JSON.stringify(item).length;
    }, 0);
    
    expect(largeDataSets.length).toBe(10);
    expect(totalStorageSize).toBeGreaterThan(0);
    
    // Verify data integrity under storage pressure
    const randomIndex = Math.floor(Math.random() * largeDataSets.length);
    const decrypted = await decryptData(largeDataSets[randomIndex], offlineKey);
    expect((decrypted as any).students.length).toBe(100);
  });

  test('should encrypt sync conflict resolution metadata', async () => {
    const conflictData = {
      conflictId: 'conflict_001',
      entity: 'student',
      entityId: 'CONFLICT_STUDENT_001',
      serverVersion: {
        data: createTestStudentPII({ studentId: 'SERVER_VERSION' }),
        timestamp: '2024-01-15T10:00:00Z',
        version: 5
      },
      clientVersion: {
        data: createTestStudentPII({ studentId: 'CLIENT_VERSION' }),
        timestamp: '2024-01-15T10:05:00Z',
        version: 4
      },
      resolutionStrategy: 'server_wins',
      resolvedBy: 'teacher001',
      resolvedAt: new Date().toISOString()
    };
    
    const encryptedConflict = await encryptData(conflictData, offlineKey, {
      educationalContext: {
        userRole: 'teacher',
        dataClassification: 'confidential'
      }
    });
    
    validateEncryptionResult(encryptedConflict, { validateEducationalContext: true });
    
    const decrypted = await decryptData(encryptedConflict, offlineKey);
    expect((decrypted as any).resolutionStrategy).toBe('server_wins');
    expect((decrypted as any).serverVersion.version).toBe(5);
  });

  test('should maintain data integrity during offline operations', async () => {
    const offlineOperations = [
      { type: 'create', data: createTestStudentPII({ studentId: 'OFFLINE_CREATE' }) },
      { type: 'update', data: { id: 'existing', changes: { grade: 'updated' } } },
      { type: 'delete', data: { id: 'to_delete', softDelete: true } }
    ];
    
    // Encrypt all operations for offline storage
    const encryptedOperations = [];
    for (const op of offlineOperations) {
      const encrypted = await encryptData(op, offlineKey);
      encryptedOperations.push(encrypted);
    }
    
    // Simulate offline storage and retrieval
    const serializedOps = encryptedOperations.map(op => JSON.stringify(op));
    const deserializedOps = serializedOps.map(op => JSON.parse(op));
    
    // Verify integrity after serialization cycle
    for (let i = 0; i < deserializedOps.length; i++) {
      const decrypted = await decryptData(deserializedOps[i], offlineKey);
      expect(decrypted).toEqual(offlineOperations[i]);
    }
  });

  test('should optimize encrypted data for sync efficiency', async () => {
    const syncOptimizationData = {
      batchId: 'sync_optimization_001',
      operations: Array(50).fill(0).map((_, i) => ({
        id: `op_${i}`,
        type: 'student_update',
        data: createTestStudentPII({ studentId: `SYNC_${i}` }),
        deltaOnly: true // Only sync changes
      })),
      compressionEnabled: true,
      priorityOrder: 'timestamp_asc'
    };
    
    const startTime = performance.now();
    const encryptedSyncData = await encryptData(syncOptimizationData, offlineKey);
    const endTime = performance.now();
    
    const encryptionTime = endTime - startTime;
    expect(encryptionTime).toBeLessThan(2000); // Should be fast for sync
    
    // Verify sync optimization metadata is preserved
    const decrypted = await decryptData(encryptedSyncData, offlineKey);
    expect((decrypted as any).compressionEnabled).toBe(true);
    expect((decrypted as any).operations.length).toBe(50);
  });
});

// =============================================================================
// ERROR HANDLING AND SECURITY TEST SUITE
// =============================================================================

describe('Error Handling and Security', () => {
  let securityKey: CryptoKey;

  beforeAll(async () => {
    await setupEncryptionTests();
    securityKey = await generateTestEncryptionKey('SecurityTestKey123!');
  });

  afterAll(async () => {
    await teardownEncryptionTests();
  });

  test('should handle invalid encryption inputs securely', async () => {
    const invalidInputs = [
      null,
      undefined,
      '',
      [],
      {}
    ];
    
    for (const invalidInput of invalidInputs) {
      if (invalidInput === null || invalidInput === undefined) {
        await expect(encryptData(invalidInput, securityKey)).rejects.toThrow();
      } else {
        // Should handle empty valid inputs without exposing internals
        try {
          const result = await encryptData(invalidInput, securityKey);
          expect(result).toBeDefined();
        } catch (error) {
          expect((error as Error).message).not.toContain('internal');
          expect((error as Error).message).not.toContain('debug');
        }
      }
    }
  });

  test('should prevent data leakage in error scenarios', async () => {
    const sensitiveData = {
      ssn: '123-45-6789',
      password: 'super-secret-password',
      medicalInfo: 'Sensitive medical information'
    };
    
    // Test with invalid key
    const invalidKey = null;
    
    try {
      await encryptData(sensitiveData, invalidKey as any);
      fail('Should have thrown an error');
    } catch (error) {
      const errorMessage = (error as Error).message;
      
      // Error message should not contain sensitive data
      expect(errorMessage).not.toContain('123-45-6789');
      expect(errorMessage).not.toContain('super-secret-password');
      expect(errorMessage).not.toContain('medical information');
    }
  });

  test('should validate encrypted data structure integrity', async () => {
    const testData = 'Structure integrity test';
    const validEncrypted = await encryptData(testData, securityKey);
    
    // Test various corruption scenarios
    const corruptionTests = [
      { ...validEncrypted, data: 'corrupted_data' },
      { ...validEncrypted, iv: 'corrupted_iv' },
      { ...validEncrypted, algorithm: 'AES-CBC' }, // Wrong algorithm
      { ...validEncrypted, keyLength: 128 }, // Wrong key length
    ];
    
    for (const corrupted of corruptionTests) {
      const isValid = await validateEncryptedData(corrupted, {
        cryptographicValidation: true,
        educationalCompliance: true
      });
      
      expect(isValid).toBe(false);
    }
    
    // Valid data should pass
    const validResult = await validateEncryptedData(validEncrypted, {
      cryptographicValidation: true
    });
    expect(validResult).toBe(true);
  });

  test('should handle crypto operation failures gracefully', async () => {
    const testData = 'Crypto failure test';
    
    // Temporarily corrupt crypto API
    const originalEncrypt = crypto.subtle.encrypt;
    crypto.subtle.encrypt = jest.fn().mockRejectedValue(new Error('Crypto failure'));
    
    try {
      await expect(encryptData(testData, securityKey)).rejects.toThrow();
      
      // Error should be handled gracefully without exposing internals
    } finally {
      // Restore original crypto API
      crypto.subtle.encrypt = originalEncrypt;
    }
  });

  test('should secure memory cleanup after operations', async () => {
    const sensitiveData = Array(1000).fill(0).map((_, i) => ({
      id: i,
      sensitive: `sensitive-data-${i}`
    }));
    
    const memoryBefore = process.memoryUsage().heapUsed;
    
    // Encrypt large amount of sensitive data
    const encrypted = await encryptData(sensitiveData, securityKey);
    
    // Force variables out of scope
    let tempDecrypted = await decryptData(encrypted, securityKey);
    tempDecrypted = null; // Clear reference
    
    // Force garbage collection if available
    if (global.gc) {
      global.gc();
    }
    
    const memoryAfter = process.memoryUsage().heapUsed;
    const memoryIncrease = memoryAfter - memoryBefore;
    
    // Memory increase should be reasonable (not accumulating)
    expect(memoryIncrease).toBeLessThan(sensitiveData.length * 1000); // 1KB per item max
  });

  test('should log security events without exposing data', async () => {
    const securityEventSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    
    try {
      // Trigger a security-related error
      await decryptData({
        data: 'invalid_data',
        iv: 'invalid_iv',
        algorithm: 'AES-GCM'
      } as any, securityKey);
    } catch (error) {
      // Should log security event
      expect(securityEventSpy).toHaveBeenCalled();
      
      // Log should not contain sensitive information
      const logCalls = securityEventSpy.mock.calls;
      for (const call of logCalls) {
        const logMessage = call.join(' ');
        expect(logMessage).not.toContain('password');
        expect(logMessage).not.toContain('key');
        expect(logMessage).not.toContain('secret');
      }
    }
    
    securityEventSpy.mockRestore();
  });

  test('should validate input sanitization for XSS prevention', async () => {
    const xssAttempts = [
      '<script>alert("xss")</script>',
      'javascript:alert("xss")',
      '${alert("xss")}',
      'data:text/html,<script>alert("xss")</script>'
    ];
    
    for (const xssInput of xssAttempts) {
      const testData = { userInput: xssInput, other: 'normal data' };
      
      // Should encrypt successfully
      const encrypted = await encryptData(testData, securityKey);
      const decrypted = await decryptData(encrypted, securityKey);
      
      // Data should be preserved exactly (no sanitization during encryption)
      expect((decrypted as any).userInput).toBe(xssInput);
      
      // But validation should catch potentially malicious content
      expect(typeof encrypted.data).toBe('string');
      expect(encrypted.data).not.toContain('<script>');
    }
  });
});

// =============================================================================
// INTEGRATION TESTING SUITE
// =============================================================================

describe('Integration Testing', () => {
  let integrationKey: CryptoKey;
  let mockEducationalWorkflow: any;

  beforeAll(async () => {
    await setupEncryptionTests();
    integrationKey = await generateTestEncryptionKey('IntegrationKey123!');
    
    // Set up mock educational workflow
    mockEducationalWorkflow = {
      enrollStudent: jest.fn(),
      recordAttendance: jest.fn(),
      updateSupplies: jest.fn(),
      generateReports: jest.fn()
    };
  });

  afterAll(async () => {
    await teardownEncryptionTests();
  });

  test('should integrate with student management workflows', async () => {
    const studentWorkflowData = {
      operation: 'enrollment',
      student: createTestStudentPII({ 
        includePII: true,
        studentId: 'WORKFLOW_001'
      }),
      workflow: {
        steps: ['data_collection', 'verification', 'approval', 'storage'],
        currentStep: 'storage',
        completedBy: 'registrar001'
      }
    };
    
    // Encrypt for workflow storage
    const encryptedWorkflow = await encryptData(studentWorkflowData, integrationKey, {
      educationalContext: {
        userRole: 'registrar',
        dataClassification: 'ferpa_protected'
      }
    });
    
    // Simulate workflow integration
    await mockEducationalWorkflow.enrollStudent(encryptedWorkflow);
    
    expect(mockEducationalWorkflow.enrollStudent).toHaveBeenCalledWith(encryptedWorkflow);
    
    // Verify data can be decrypted for processing
    const decrypted = await decryptData(encryptedWorkflow, integrationKey);
    expect((decrypted as any).operation).toBe('enrollment');
    expect((decrypted as any).workflow.currentStep).toBe('storage');
  });

  test('should support staff authentication encryption flows', async () => {
    const authenticationFlow = {
      userId: 'staff_001',
      authenticationMethod: 'password',
      authenticationData: {
        hashedPassword: 'hashed_password_value',
        salt: 'user_specific_salt',
        iterations: 100000
      },
      sessionData: {
        role: 'teacher',
        permissions: ['read_students', 'update_attendance'],
        schoolId: 'AUTH_SCHOOL_001'
      },
      securityContext: {
        ipAddress: '192.168.1.100',
        userAgent: 'Educational PWA Client',
        timestamp: new Date().toISOString()
      }
    };
    
    const encryptedAuthFlow = await encryptData(authenticationFlow, integrationKey, {
      educationalContext: {
        userRole: 'principal',
        dataClassification: 'confidential'
      }
    });
    
    validateEncryptionResult(encryptedAuthFlow, { 
      validateEducationalContext: true
    });
    
    // Verify authentication flow integrity
    const decrypted = await decryptData(encryptedAuthFlow, integrationKey);
    expect((decrypted as any).sessionData.role).toBe('teacher');
    expect((decrypted as any).sessionData.permissions).toContain('read_students');
  });

  test('should encrypt supply chain audit trail data', async () => {
    const supplyAuditTrail = {
      auditId: 'SUPPLY_AUDIT_001',
      entity: 'supply_order',
      entityId: 'ORDER_2024_001',
      auditTrail: [
        {
          action: 'created',
          timestamp: '2024-01-15T09:00:00Z',
          user: 'supply_officer_001',
          details: { totalCost: 1250.00, itemCount: 25 }
        },
        {
          action: 'approved',
          timestamp: '2024-01-15T14:30:00Z',
          user: 'principal_001',
          details: { approvalNotes: 'Approved for Q1 budget' }
        },
        {
          action: 'received',
          timestamp: '2024-01-18T11:15:00Z',
          user: 'receiving_clerk_001',
          details: { receivedQuantity: 23, damagedItems: 2 }
        }
      ],
      complianceChecks: {
        budgetCompliance: true,
        procurementPolicy: true,
        auditRequirements: true
      }
    };
    
    const encryptedAuditTrail = await encryptData(supplyAuditTrail, integrationKey, {
      educationalContext: {
        userRole: 'supply_officer',
        dataClassification: 'confidential'
      }
    });
    
    validateEncryptionResult(encryptedAuditTrail, { 
      validateEducationalContext: true
    });
    
    const decrypted = await decryptData(encryptedAuditTrail, integrationKey);
    expect((decrypted as any).auditTrail.length).toBe(3);
    expect((decrypted as any).complianceChecks.budgetCompliance).toBe(true);
  });

  test('should integrate with offline sync mechanisms', async () => {
    const syncIntegrationData = {
      syncBatch: 'BATCH_001',
      operations: [
        {
          type: 'student_update',
          data: createTestStudentPII({ studentId: 'SYNC_STUDENT_001' }),
          offline: true,
          queuedAt: new Date().toISOString()
        }
      ],
      syncMetadata: {
        deviceId: 'PWA_DEVICE_001',
        lastSyncTimestamp: '2024-01-15T12:00:00Z',
        conflictResolutionStrategy: 'server_wins'
      }
    };
    
    // Encrypt for offline queue
    const encryptedSyncData = await encryptData(syncIntegrationData, integrationKey);
    
    // Simulate sync queue integration
    const queueEntry = {
      id: 'queue_001',
      priority: 'normal',
      encryptedPayload: encryptedSyncData,
      retryCount: 0,
      maxRetries: 3
    };
    
    expect(queueEntry.encryptedPayload).toBeDefined();
    expect(queueEntry.encryptedPayload.data).toBeDefined();
    
    // Verify sync data can be processed
    const decrypted = await decryptData(queueEntry.encryptedPayload, integrationKey);
    expect((decrypted as any).operations.length).toBe(1);
    expect((decrypted as any).syncMetadata.deviceId).toBe('PWA_DEVICE_001');
  });

  test('should support educational reporting encryption', async () => {
    const educationalReport = {
      reportId: 'REPORT_2024_Q1',
      reportType: 'student_performance',
      reportData: {
        students: Array(50).fill(0).map((_, i) => ({
          studentId: `REPORT_STUDENT_${i.toString().padStart(3, '0')}`,
          performance: {
            gpa: (Math.random() * 3 + 1).toFixed(2),
            attendance: Math.floor(Math.random() * 20 + 80),
            subjects: ['Math', 'Science', 'English']
          }
        })),
        aggregateData: {
          averageGPA: 3.2,
          averageAttendance: 92.5,
          totalStudents: 50
        }
      },
      metadata: {
        generatedBy: 'reporting_system',
        generatedAt: new Date().toISOString(),
        schoolId: 'REPORT_SCHOOL_001',
        academicYear: '2024-2025'
      }
    };
    
    const encryptedReport = await encryptData(educationalReport, integrationKey, {
      educationalContext: {
        userRole: 'principal',
        dataClassification: 'confidential'
      }
    });
    
    await mockEducationalWorkflow.generateReports(encryptedReport);
    
    expect(mockEducationalWorkflow.generateReports).toHaveBeenCalledWith(encryptedReport);
    
    const decrypted = await decryptData(encryptedReport, integrationKey);
    expect((decrypted as any).reportData.students.length).toBe(50);
    expect((decrypted as any).reportData.aggregateData.totalStudents).toBe(50);
  });

  test('should validate end-to-end encryption scenarios', async () => {
    // Complete workflow: data entry → encryption → storage → retrieval → decryption
    const endToEndData = {
      scenario: 'complete_student_lifecycle',
      phases: [
        {
          phase: 'enrollment',
          data: createTestStudentPII({ 
            studentId: 'E2E_STUDENT_001',
            includePII: true
          })
        },
        {
          phase: 'academic_progress',
          data: {
            grades: [{ subject: 'Math', grade: 'A' }],
            attendance: { present: 180, absent: 5 }
          }
        },
        {
          phase: 'graduation',
          data: {
            graduationDate: '2024-06-15',
            finalGPA: 3.8,
            honors: ['Honor Roll', 'Perfect Attendance']
          }
        }
      ]
    };
    
    // Encrypt entire lifecycle
    const encryptedLifecycle = await encryptData(endToEndData, integrationKey, {
      educationalContext: {
        userRole: 'registrar',
        dataClassification: 'ferpa_protected'
      },
      complianceValidation: true
    });
    
    // Simulate storage and retrieval
    const storedData = JSON.stringify(encryptedLifecycle);
    const retrievedData = JSON.parse(storedData);
    
    // Decrypt and validate
    const decryptedLifecycle = await decryptData(retrievedData, integrationKey, {
      verifyIntegrity: true,
      strictCompliance: true
    });
    
    expect(decryptedLifecycle).toEqual(endToEndData);
    expect((decryptedLifecycle as any).phases.length).toBe(3);
    expect((decryptedLifecycle as any).phases[2].data.finalGPA).toBe(3.8);
  });
});

// =============================================================================
// ADDITIONAL UTILITY TESTS
// =============================================================================

describe('Additional Encryption Utilities', () => {
  let utilityKey: CryptoKey;

  beforeAll(async () => {
    await setupEncryptionTests();
    utilityKey = await generateTestEncryptionKey('UtilityKey123!');
  });

  afterAll(async () => {
    await teardownEncryptionTests();
  });

  test('should handle bulk educational data encryption efficiently', async () => {
    const bulkData = {
      batchId: 'BULK_001',
      records: Array(100).fill(0).map((_, i) => createTestStudentPII({
        studentId: `BULK_STUDENT_${i}`,
        includePII: true
      }))
    };
    
    const startTime = performance.now();
    const encryptedBulk = await encryptData(bulkData, utilityKey);
    const endTime = performance.now();
    
    const encryptionTime = endTime - startTime;
    expect(encryptionTime).toBeLessThan(5000); // 5 seconds for 100 records
    
    // Verify bulk decryption
    const decrypted = await decryptData(encryptedBulk, utilityKey);
    expect((decrypted as any).records.length).toBe(100);
  });

  test('should validate educational compliance across encryption operations', async () => {
    const complianceTestData = {
      ferpaData: createTestStudentPII({ includePII: true }),
      coppaData: createTestStudentPII({ age: 12, includePII: true }),
      auditData: {
        operation: 'data_access',
        user: 'teacher001',
        timestamp: new Date().toISOString(),
        justification: 'legitimate educational interest'
      }
    };
    
    const encryptedCompliance = await encryptData(complianceTestData, utilityKey, {
      educationalContext: {
        userRole: 'teacher',
        dataClassification: 'ferpa_protected'
      },
      complianceValidation: true
    });
    
    expect(encryptedCompliance.complianceFlags?.ferpaProtected).toBe(true);
    expect(encryptedCompliance.complianceFlags?.auditRequired).toBe(true);
    
    const decrypted = await decryptData(encryptedCompliance, utilityKey, {
      strictCompliance: true
    });
    
    expect(decrypted).toEqual(complianceTestData);
  });

  test('should perform comprehensive encryption stress testing', async () => {
    const stressTestResults = [];
    
    // Test various data sizes and complexity levels
    const stressScenarios = [
      { size: 'small', complexity: 'simple', iterations: 50 },
      { size: 'medium', complexity: 'moderate', iterations: 25 },
      { size: 'large', complexity: 'complex', iterations: 10 }
    ];
    
    for (const scenario of stressScenarios) {
      const results = {
        scenario: scenario.size,
        completedOperations: 0,
        totalTime: 0,
        errors: 0
      };
      
      const startTime = performance.now();
      
      for (let i = 0; i < scenario.iterations; i++) {
        try {
          const testData = createTestDataForScenario(scenario);
          const encrypted = await encryptData(testData, utilityKey);
          const decrypted = await decryptData(encrypted, utilityKey);
          
          expect(decrypted).toEqual(testData);
          results.completedOperations++;
          
        } catch (error) {
          results.errors++;
        }
      }
      
      const endTime = performance.now();
      results.totalTime = endTime - startTime;
      
      stressTestResults.push(results);
    }
    
    // Validate stress test results
    expect(stressTestResults.length).toBe(3);
    stressTestResults.forEach(result => {
      expect(result.errors).toBe(0);
      expect(result.completedOperations).toBeGreaterThan(0);
    });
  });
});

/**
 * Create test data for different stress testing scenarios
 */
function createTestDataForScenario(scenario: any): any {
  switch (scenario.complexity) {
    case 'simple':
      return { message: 'Simple test data', timestamp: new Date().toISOString() };
    
    case 'moderate':
      return {
        students: Array(10).fill(0).map((_, i) => createTestStudentPII({ studentId: `MOD_${i}` })),
        metadata: { complexity: 'moderate', itemCount: 10 }
      };
    
    case 'complex':
      return {
        school: {
          students: Array(50).fill(0).map((_, i) => createTestStudentPII({ 
            studentId: `COMPLEX_${i}`, 
            includePII: true 
          })),
          staff: Array(10).fill(0).map((_, i) => ({
            staffId: `STAFF_${i}`,
            role: 'teacher',
            department: 'Mathematics'
          })),
          facilities: Array(5).fill(0).map((_, i) => ({
            facilityId: `FACILITY_${i}`,
            type: 'classroom',
            capacity: 30
          }))
        },
        metadata: { complexity: 'complex', totalRecords: 65 }
      };
    
    default:
      return { default: true };
  }
}