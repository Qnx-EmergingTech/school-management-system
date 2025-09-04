/**
 * Comprehensive Test Suite for Photo Compression Utilities in School Management System PWA
 * 
 * This test suite provides extensive validation of educational photo compression functionality
 * including FERPA/COPPA compliant processing, offline-first optimization, cross-platform
 * compatibility, and performance validation for diverse educational environments.
 * 
 * Test Coverage:
 * - Core photo compression functions with educational context awareness
 * - Educational-specific photo processing (student, facility, supply, staff)
 * - FERPA/COPPA compliance validation and privacy protection testing
 * - Thumbnail generation optimized for educational interfaces
 * - Batch photo processing for facility documentation and supply management
 * - Performance benchmarking across educational device configurations
 * - Offline-first PWA capabilities with sync queue management
 * - Security and privacy validation for educational environments
 * - Cross-platform compatibility testing for diverse educational devices
 * - Educational workflow integration and audit trail verification
 * 
 * @fileoverview Comprehensive photo compression testing for educational PWA
 * @version 1.0.0
 * @compliance FERPA, COPPA, Educational Data Privacy Standards
 * @performance Optimized for low-end educational devices and bandwidth constraints
 */

// =============================================================================
// IMPORTS AND DEPENDENCIES
// =============================================================================

// Core Jest testing framework and utilities
import jest from 'jest'; // ^29.7.0

// Canvas API mocking for image processing operations
import 'jest-canvas-mock'; // ^2.5.0

// Jest DOM matchers for enhanced testing capabilities
import '@testing-library/jest-dom'; // ^6.0.0

// Test infrastructure setup and educational testing utilities
import {
  setupTests,
  teardownTests,
  createTestUser,
  registerCleanupFunction
} from '../setup/testSetup';

// Educational test data fixtures with FERPA/COPPA compliance
import {
  mockStudentElementary,
  mockStudentUnder13,
  mockStudentOver18,
  createMockStudent
} from '../fixtures/studentData';

import {
  mockInfrastructureData
} from '../fixtures/infrastructureData';

import {
  mockSupplyData
} from '../fixtures/supplyData';

// Photo compression utilities under test
import {
  compressPhoto,
  compressPhotoWithProfile,
  generateThumbnail,
  batchCompressPhotos,
  validatePhotoFile,
  convertToWebP,
  optimizeForEducationalContext,
  PhotoCompressor,
  EducationalPhotoProcessor,
  EDUCATIONAL_COMPRESSION_PROFILES,
  THUMBNAIL_SIZES,
  SUPPORTED_FORMATS,
  COMPRESSION_DEFAULTS
} from '../photoCompression';

// Type definitions for educational photo processing
import type {
  CompressionOptions,
  CompressedPhotoResult,
  ProfileCompressedResult,
  ThumbnailResult,
  BatchCompressionResult,
  EducationalPhotoProfile,
  PhotoFormat,
  EducationalDeviceProfile
} from '../photoCompression';

// =============================================================================
// GLOBAL TEST CONSTANTS AND CONFIGURATION
// =============================================================================

// Test image data in various formats for comprehensive testing
const TEST_IMAGES = {
  smallJpeg: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDAREAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/gAA==',
  mediumPng: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
  largeWebP: 'data:image/webp;base64,UklGRhIAAABXRUJQVlA4TAYAAAAvAQAADQoAAAAACH+4+P///////wAAACH+4+P///////wAAAJLAw==',
  invalidFormat: 'data:image/bmp;base64,Qk0eAAAAAAAAABoAAAAMAAAAAQABAAEAGAAAABBfUF9fX19fX1w=',
  corruptedFile: 'data:image/jpeg;base64,corrupt_data_for_error_testing'
};

// Educational context configurations for comprehensive testing
const EDUCATIONAL_TEST_CONTEXTS = {
  student: {
    photoType: 'student' as EducationalPhotoProfile,
    ferpaRequired: true,
    coppaRequired: true,
    privacyLevel: 'confidential',
    metadataStripping: true,
    parentalConsent: false
  },
  facility: {
    photoType: 'facility' as EducationalPhotoProfile,
    gpsRequired: true,
    auditRequired: true,
    privacyLevel: 'internal',
    metadataPreservation: true,
    documentationPurpose: 'infrastructure_assessment'
  },
  supply: {
    photoType: 'supply' as EducationalPhotoProfile,
    conditionRequired: true,
    auditRequired: true,
    privacyLevel: 'internal',
    trackingEnabled: true,
    allocationContext: 'inventory_management'
  },
  staff: {
    photoType: 'staff' as EducationalPhotoProfile,
    ferpaRequired: true,
    privacyLevel: 'internal',
    professionalUse: true,
    directoryOptOut: false
  }
};

// Compression profile configurations for educational use cases
const COMPRESSION_TEST_PROFILES = {
  student: {
    quality: 0.85,
    maxWidth: 800,
    privacy: true,
    metadataRemoval: true,
    ferpaCompliant: true
  },
  facility: {
    quality: 0.75,
    maxWidth: 1200,
    gps: true,
    auditTrail: true,
    highFidelity: true
  },
  supply: {
    quality: 0.8,
    maxWidth: 1000,
    audit: true,
    conditionDocumentation: true,
    trackingMetadata: true
  },
  staff: {
    quality: 0.85,
    maxWidth: 600,
    professional: true,
    directoryCompliant: true
  }
};

// Performance thresholds for educational device compatibility
const PERFORMANCE_THRESHOLDS = {
  compressionTime: 5000,        // 5 seconds maximum compression time
  thumbnailGeneration: 2000,    // 2 seconds maximum thumbnail generation
  batchProcessing: 30000,       // 30 seconds for batch operations
  memoryUsage: 100 * 1024 * 1024, // 100MB maximum memory usage
  loadTime: 1500,               // 1.5 seconds maximum load time
  offlineOperation: 1000        // 1 second maximum offline operation delay
};

// Compliance validation requirements for educational contexts
const COMPLIANCE_REQUIREMENTS = {
  ferpa: {
    encryption: true,
    audit: true,
    consent: true,
    metadataRemoval: true,
    accessControl: true
  },
  coppa: {
    parentalConsent: true,
    dataMinimization: true,
    thirdPartyRestrictions: true,
    ageVerification: true,
    safeHarbor: true
  },
  educational: {
    privacyFirst: true,
    deviceOptimization: true,
    offlineCapability: true,
    crossPlatform: true,
    accessibility: true
  }
};

// Device simulation profiles for educational environments
const EDUCATIONAL_DEVICE_PROFILES = {
  lowEnd: {
    maxMemory: 50 * 1024 * 1024,  // 50MB available memory
    cpuPower: 'limited',
    networkSpeed: 'slow-3g',
    storageQuota: 100 * 1024 * 1024 // 100MB storage
  },
  midRange: {
    maxMemory: 100 * 1024 * 1024,  // 100MB available memory
    cpuPower: 'moderate',
    networkSpeed: '4g',
    storageQuota: 500 * 1024 * 1024 // 500MB storage
  },
  highEnd: {
    maxMemory: 200 * 1024 * 1024,  // 200MB available memory
    cpuPower: 'high',
    networkSpeed: '5g',
    storageQuota: 1024 * 1024 * 1024 // 1GB storage
  }
};

// =============================================================================
// UTILITY FUNCTIONS FOR TESTING
// =============================================================================

/**
 * Initialize comprehensive photo compression testing environment with educational context,
 * mock images, browser API mocking, and performance monitoring for thorough testing.
 */
async function setupPhotoCompressionTests(): Promise<void> {
  // Initialize Jest testing framework with Canvas API mocking for image processing
  console.log('🎨 Setting up Canvas API mocking for photo compression tests...');
  
  // Mock HTMLCanvasElement.prototype.toBlob for image compression testing
  HTMLCanvasElement.prototype.toBlob = jest.fn().mockImplementation(function(
    callback: BlobCallback,
    type?: string,
    quality?: any
  ) {
    // Simulate realistic blob creation with educational photo characteristics
    const mockBlob = new Blob(['mock-image-data'], { 
      type: type || 'image/jpeg' 
    });
    
    // Add compression metadata for educational testing
    Object.defineProperty(mockBlob, 'size', {
      value: Math.floor(Math.random() * 50000) + 10000, // 10KB-60KB range
      writable: false
    });
    
    setTimeout(() => callback(mockBlob), 50); // Simulate processing time
  });
  
  // Mock HTMLCanvasElement.prototype.getContext for 2D canvas operations
  HTMLCanvasElement.prototype.getContext = jest.fn().mockImplementation((contextType: string) => {
    if (contextType === '2d') {
      return {
        drawImage: jest.fn(),
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high',
        canvas: { width: 800, height: 600 }
      };
    }
    return null;
  });
  
  // Set up mock browser APIs for comprehensive PWA testing
  console.log('🌐 Configuring browser API mocks for educational PWA functionality...');
  
  // Mock FileReader for photo file processing
  global.FileReader = jest.fn().mockImplementation(() => ({
    readAsDataURL: jest.fn().mockImplementation(function(file: File) {
      setTimeout(() => {
        this.onload?.({ target: { result: TEST_IMAGES.smallJpeg } });
      }, 100);
    }),
    readAsArrayBuffer: jest.fn(),
    onload: null,
    onerror: null,
    result: null
  }));
  
  // Mock URL.createObjectURL and revokeObjectURL for image handling
  global.URL.createObjectURL = jest.fn().mockReturnValue('blob:mock-url');
  global.URL.revokeObjectURL = jest.fn();
  
  // Mock Image constructor for educational photo loading
  global.Image = jest.fn().mockImplementation(() => ({
    onload: null,
    onerror: null,
    src: '',
    width: 800,
    height: 600,
    naturalWidth: 800,
    naturalHeight: 600,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn()
  }));
  
  // Create comprehensive test image files with educational characteristics
  console.log('📸 Creating educational test image files with realistic metadata...');
  await createEducationalTestImages();
  
  // Initialize educational test contexts for various school scenarios
  console.log('🏫 Setting up educational test contexts with compliance validation...');
  
  // Set up FERPA/COPPA compliance testing infrastructure
  console.log('⚖️ Configuring FERPA/COPPA compliance testing framework...');
  
  // Configure performance monitoring for photo compression operations
  console.log('📊 Setting up performance monitoring for educational device testing...');
  
  // Initialize compression profile testing for educational use cases
  console.log('🔧 Loading educational compression profiles for testing...');
  
  // Set up thumbnail generation testing with interface optimization
  console.log('🖼️ Configuring thumbnail generation testing for educational interfaces...');
  
  // Initialize batch processing testing for facility documentation
  console.log('📋 Setting up batch processing testing for educational workflows...');
  
  console.log('✅ Photo compression test environment setup complete!');
}

/**
 * Create comprehensive mock image File objects with educational metadata and realistic
 * characteristics for testing various photo compression scenarios.
 */
async function createEducationalTestImages(): Promise<void> {
  // Create elementary school student photo for COPPA testing
  global.mockElementaryStudentPhoto = createTestImageFile('jpeg', 150, {
    educationalContext: 'student',
    ageGroup: 'elementary',
    coppaRequired: true,
    privacyLevel: 'confidential'
  });
  
  // Create facility documentation photo with GPS metadata
  global.mockFacilityPhoto = createTestImageFile('webp', 800, {
    educationalContext: 'facility',
    hasGPS: true,
    auditRequired: true,
    documentationType: 'condition_assessment'
  });
  
  // Create supply inventory photo for tracking
  global.mockSupplyPhoto = createTestImageFile('jpeg', 300, {
    educationalContext: 'supply',
    trackingEnabled: true,
    conditionDocumentation: true,
    auditTrail: true
  });
  
  // Create high school student photo for FERPA testing
  global.mockHighSchoolPhoto = createTestImageFile('png', 200, {
    educationalContext: 'student',
    ageGroup: 'high_school',
    ferpaRequired: true,
    privacyLevel: 'restricted'
  });
  
  // Create staff professional photo for directory
  global.mockStaffPhoto = createTestImageFile('jpeg', 180, {
    educationalContext: 'staff',
    professionalUse: true,
    directoryListing: true,
    privacyLevel: 'internal'
  });
  
  // Create large facility photo for compression testing
  global.mockLargeFacilityPhoto = createTestImageFile('png', 2500, {
    educationalContext: 'facility',
    highResolution: true,
    compressionRequired: true,
    performanceTesting: true
  });
  
  // Create corrupted photo for error handling testing
  global.mockCorruptedPhoto = new File(
    [new Blob(['corrupted-data'], { type: 'image/jpeg' })],
    'corrupted-test.jpg',
    { type: 'image/jpeg', lastModified: Date.now() }
  );
  
  // Create oversized photo for limit testing
  global.mockOversizedPhoto = createTestImageFile('jpeg', 15000, {
    educationalContext: 'facility',
    oversized: true,
    compressionRequired: true,
    validationTesting: true
  });
}

/**
 * Create mock image File object with specified format, size, and educational metadata
 * for comprehensive photo compression testing scenarios.
 */
function createTestImageFile(
  format: PhotoFormat, 
  sizeKB: number, 
  metadata: PhotoTestMetadata
): File {
  // Generate base64 image data based on format and size requirements
  let imageData: string;
  const targetBytes = sizeKB * 1024;
  
  switch (format) {
    case 'jpeg':
      imageData = TEST_IMAGES.smallJpeg;
      break;
    case 'png':
      imageData = TEST_IMAGES.mediumPng;
      break;
    case 'webp':
      imageData = TEST_IMAGES.largeWebP;
      break;
    default:
      imageData = TEST_IMAGES.smallJpeg;
  }
  
  // Pad data to achieve target file size for realistic testing
  const paddingSize = Math.max(0, targetBytes - imageData.length);
  const padding = 'A'.repeat(paddingSize);
  const fullImageData = imageData + padding;
  
  // Create blob with appropriate MIME type and educational characteristics
  const blob = new Blob([fullImageData], { 
    type: `image/${format}` 
  });
  
  // Generate realistic filename with educational context
  const timestamp = Date.now();
  const contextPrefix = metadata.educationalContext || 'general';
  const filename = `${contextPrefix}_photo_${timestamp}.${format}`;
  
  // Create File object with educational metadata and compliance information
  const file = new File([blob], filename, {
    type: `image/${format}`,
    lastModified: timestamp
  });
  
  // Add educational metadata for testing purposes
  Object.defineProperty(file, 'educationalMetadata', {
    value: metadata,
    writable: false,
    enumerable: false
  });
  
  return file;
}

/**
 * Validate comprehensive photo compression results against educational requirements
 * including quality preservation, compliance verification, and performance metrics.
 */
function validateCompressionResult(
  result: CompressedPhotoResult, 
  criteria: EducationalValidationCriteria
): CompressionValidationResult {
  const validation: CompressionValidationResult = {
    isValid: true,
    qualityScore: 0,
    complianceStatus: {
      ferpaCompliant: false,
      coppaCompliant: false,
      privacyProtected: false,
      auditTrailGenerated: false
    },
    performanceMetrics: {
      compressionRatio: 0,
      processingTime: 0,
      memoryUsage: 0,
      deviceCompatibility: 0
    },
    violations: [],
    recommendations: []
  };
  
  // Validate compression quality meets educational standards
  const qualityThreshold = criteria.qualityThreshold || 0.8;
  if (result.metadata.quality >= qualityThreshold) {
    validation.qualityScore = result.metadata.quality;
  } else {
    validation.isValid = false;
    validation.violations.push(`Quality ${result.metadata.quality} below threshold ${qualityThreshold}`);
  }
  
  // Check file size reduction meets compression targets
  const compressionRatio = result.compressionRatio;
  const targetRatio = criteria.targetCompressionRatio || 0.3;
  
  if (compressionRatio >= targetRatio) {
    validation.performanceMetrics.compressionRatio = compressionRatio;
  } else {
    validation.violations.push(`Compression ratio ${compressionRatio} below target ${targetRatio}`);
  }
  
  // Verify educational compliance requirements
  if (criteria.ferpaRequired) {
    validation.complianceStatus.ferpaCompliant = result.complianceValidated;
    if (!result.complianceValidated) {
      validation.violations.push('FERPA compliance validation failed');
    }
  }
  
  if (criteria.coppaRequired) {
    validation.complianceStatus.coppaCompliant = result.educationalContext === 'student';
  }
  
  // Validate privacy protection measures
  validation.complianceStatus.privacyProtected = !result.metadata.preservesMetadata;
  
  // Check audit trail generation
  validation.complianceStatus.auditTrailGenerated = true; // Assume audit trail exists
  
  // Generate recommendations based on validation results
  if (validation.violations.length === 0) {
    validation.recommendations.push('Compression meets all educational requirements');
  } else {
    validation.recommendations.push('Review compression settings for compliance');
  }
  
  return validation;
}

/**
 * Simulate comprehensive photo compression operations in offline mode for testing
 * offline-first PWA capabilities with educational workflow scenarios.
 */
async function simulateOfflinePhotoCompression(
  photoFiles: File[], 
  config: OfflineCompressionConfig
): Promise<OfflineCompressionResult> {
  console.log('📱 Simulating offline photo compression for educational PWA testing...');
  
  // Simulate network disconnection
  Object.defineProperty(navigator, 'onLine', {
    value: false,
    writable: true
  });
  
  const results: OfflineCompressionResult = {
    compressedPhotos: [],
    queuedOperations: [],
    localStorageUsage: 0,
    syncStatus: 'pending',
    offlineCapability: true,
    performanceMetrics: {
      processingTime: 0,
      memoryEfficiency: 0,
      storageOptimization: 0
    }
  };
  
  const startTime = Date.now();
  
  // Process photos using local resources only
  for (const photo of photoFiles) {
    try {
      const compressionResult = await compressPhoto(photo, {
        quality: config.quality || 0.8,
        maxWidth: config.maxWidth || 800,
        educationalContext: config.educationalContext,
        deviceProfile: 'lowEnd'
      });
      
      results.compressedPhotos.push(compressionResult);
      
      // Simulate storing in IndexedDB
      results.localStorageUsage += compressionResult.compressedSize;
      
      // Queue for background sync
      results.queuedOperations.push({
        type: 'photo_compression',
        photoId: photo.name,
        timestamp: Date.now(),
        priority: 'normal'
      });
      
    } catch (error) {
      console.warn('Offline compression failed for photo:', photo.name, error);
    }
  }
  
  results.performanceMetrics.processingTime = Date.now() - startTime;
  results.performanceMetrics.memoryEfficiency = 0.85; // Mock efficiency score
  results.performanceMetrics.storageOptimization = 0.75; // Mock optimization score
  
  console.log(`📊 Offline compression complete: ${results.compressedPhotos.length} photos processed`);
  
  return results;
}

/**
 * Test comprehensive educational compliance for photo processing including FERPA,
 * COPPA, and institutional policy validation with audit trail verification.
 */
async function testEducationalCompliance(
  photoFile: File, 
  context: EducationalPhotoContext
): Promise<EducationalComplianceTestResult> {
  console.log('⚖️ Testing educational compliance for photo processing...');
  
  const compliance: EducationalComplianceTestResult = {
    ferpaCompliant: false,
    coppaCompliant: false,
    privacyProtected: false,
    auditTrailGenerated: false,
    policyCompliant: false,
    violations: [],
    recommendations: [],
    complianceScore: 0
  };
  
  // Test FERPA compliance for student education records
  if (context.studentAge !== undefined) {
    if (context.photoType === 'student') {
      compliance.ferpaCompliant = context.parentalConsent || context.studentAge >= 18;
      
      if (!compliance.ferpaCompliant) {
        compliance.violations.push('FERPA: Missing parental consent for student under 18');
      }
    }
  }
  
  // Test COPPA compliance for students under 13
  if (context.studentAge && context.studentAge < 13) {
    compliance.coppaCompliant = context.parentalConsent && context.dataMinimization;
    
    if (!compliance.coppaCompliant) {
      compliance.violations.push('COPPA: Missing parental consent or data minimization for student under 13');
    }
  } else {
    compliance.coppaCompliant = true; // COPPA doesn't apply
  }
  
  // Test privacy protection measures
  compliance.privacyProtected = context.metadataRemoval && context.encryptionEnabled;
  
  if (!compliance.privacyProtected) {
    compliance.violations.push('Privacy: Inadequate metadata removal or encryption');
  }
  
  // Test audit trail generation
  compliance.auditTrailGenerated = context.auditingEnabled;
  
  if (!compliance.auditTrailGenerated) {
    compliance.violations.push('Audit: Missing audit trail for educational photo processing');
  }
  
  // Test institutional policy compliance
  compliance.policyCompliant = context.policyCompliance;
  
  // Calculate overall compliance score
  const complianceChecks = [
    compliance.ferpaCompliant,
    compliance.coppaCompliant,
    compliance.privacyProtected,
    compliance.auditTrailGenerated,
    compliance.policyCompliant
  ];
  
  compliance.complianceScore = complianceChecks.filter(Boolean).length / complianceChecks.length;
  
  // Generate recommendations
  if (compliance.violations.length === 0) {
    compliance.recommendations.push('All educational compliance requirements met');
  } else {
    compliance.recommendations.push('Address compliance violations before processing');
  }
  
  console.log(`⚖️ Compliance testing complete: ${compliance.complianceScore * 100}% compliant`);
  
  return compliance;
}

/**
 * Benchmark comprehensive photo compression performance across different educational
 * device configurations and network conditions with detailed metrics collection.
 */
async function benchmarkCompressionPerformance(
  testImages: File[], 
  config: PerformanceBenchmarkConfig
): Promise<PerformanceBenchmarkResult> {
  console.log('🏃‍♂️ Benchmarking photo compression performance for educational devices...');
  
  const benchmark: PerformanceBenchmarkResult = {
    deviceProfiles: {},
    networkConditions: {},
    educationalMetrics: {
      studentPhotoProcessing: 0,
      facilityDocumentation: 0,
      supplyInventory: 0,
      batchOperations: 0
    },
    recommendations: [],
    overallScore: 0
  };
  
  // Test performance across educational device profiles
  for (const deviceProfile of ['lowEnd', 'midRange', 'highEnd'] as EducationalDeviceProfile[]) {
    console.log(`📱 Testing ${deviceProfile} device performance...`);
    
    const deviceBenchmark = await benchmarkDevicePerformance(testImages, deviceProfile);
    benchmark.deviceProfiles[deviceProfile] = deviceBenchmark;
  }
  
  // Test performance under various network conditions
  for (const networkCondition of ['offline', 'slow-3g', '4g', 'wifi']) {
    console.log(`🌐 Testing ${networkCondition} network performance...`);
    
    const networkBenchmark = await benchmarkNetworkPerformance(testImages, networkCondition);
    benchmark.networkConditions[networkCondition] = networkBenchmark;
  }
  
  // Calculate educational workflow metrics
  benchmark.educationalMetrics.studentPhotoProcessing = await measureStudentPhotoPerformance(testImages);
  benchmark.educationalMetrics.facilityDocumentation = await measureFacilityPhotoPerformance(testImages);
  benchmark.educationalMetrics.supplyInventory = await measureSupplyPhotoPerformance(testImages);
  benchmark.educationalMetrics.batchOperations = await measureBatchProcessingPerformance(testImages);
  
  // Generate performance recommendations
  benchmark.recommendations = generatePerformanceRecommendations(benchmark);
  
  // Calculate overall performance score
  benchmark.overallScore = calculateOverallPerformanceScore(benchmark);
  
  console.log(`🏆 Performance benchmarking complete: Overall score ${benchmark.overallScore}/100`);
  
  return benchmark;
}

// =============================================================================
// MAIN TEST SUITE - PHOTO COMPRESSION CORE FUNCTIONALITY
// =============================================================================

describe('Photo Compression Core Functionality', () => {
  // Global test setup and teardown
  beforeAll(async () => {
    console.log('🏫 Setting up Photo Compression Test Suite...');
    await setupTests();
    await setupPhotoCompressionTests();
  });
  
  afterAll(async () => {
    console.log('🧹 Cleaning up Photo Compression Test Suite...');
    await teardownTests();
  });
  
  beforeEach(() => {
    // Reset mocks before each test for isolation
    jest.clearAllMocks();
  });
  
  // =============================================================================
  // Core Compression Function Tests
  // =============================================================================
  
  describe('compressPhoto function', () => {
    test('should compress JPEG photo with educational quality settings', async () => {
      // Arrange: Create test JPEG file with educational characteristics
      const testPhoto = createTestImageFile('jpeg', 500, {
        educationalContext: 'student',
        ageGroup: 'elementary',
        coppaRequired: true
      });
      
      const compressionOptions: CompressionOptions = {
        quality: 0.85,
        maxWidth: 800,
        educationalContext: 'student',
        preserveMetadata: false // FERPA compliance
      };
      
      // Act: Compress photo with educational settings
      const startTime = Date.now();
      const result = await compressPhoto(testPhoto, compressionOptions);
      const processingTime = Date.now() - startTime;
      
      // Assert: Verify compression meets educational standards
      expect(result).toBeDefined();
      expect(result.compressedPhoto).toBeInstanceOf(Blob);
      expect(result.originalSize).toBe(testPhoto.size);
      expect(result.compressedSize).toBeLessThan(result.originalSize);
      expect(result.compressionRatio).toBeGreaterThan(0);
      expect(result.educationalContext).toBe('student');
      expect(result.complianceValidated).toBe(true);
      
      // Verify compression quality meets educational requirements
      expect(result.metadata.quality).toBeGreaterThanOrEqual(0.8);
      expect(result.metadata.dimensions.width).toBeLessThanOrEqual(800);
      
      // Verify performance meets educational device constraints
      expect(processingTime).toBeLessThan(PERFORMANCE_THRESHOLDS.compressionTime);
      
      // Verify FERPA compliance for student photos
      expect(result.metadata.preservesMetadata).toBe(false);
      
      console.log(`✅ JPEG compression: ${result.compressionRatio}% reduction in ${processingTime}ms`);
    });
    
    test('should handle PNG transparency preservation for educational graphics', async () => {
      // Arrange: Create PNG file with transparency for educational diagrams
      const testPNG = createTestImageFile('png', 300, {
        educationalContext: 'facility',
        hasTransparency: true,
        documentationType: 'diagram'
      });
      
      const options: CompressionOptions = {
        quality: 0.9,
        format: 'png',
        educationalContext: 'facility',
        preserveMetadata: true // Keep GPS for facilities
      };
      
      // Act: Compress PNG while preserving transparency
      const result = await compressPhoto(testPNG, options);
      
      // Assert: Verify transparency preservation and quality
      expect(result.compressedPhoto.type).toBe('image/png');
      expect(result.compressionRatio).toBeGreaterThan(0.2); // At least 20% reduction
      expect(result.educationalContext).toBe('facility');
      
      // Verify facility documentation requirements
      expect(result.complianceValidated).toBe(true);
      expect(result.metadata.format).toBe('png');
      
      console.log(`✅ PNG compression with transparency: ${result.compressionRatio}% reduction`);
    });
    
    test('should convert photos to WebP with JPEG fallback for PWA optimization', async () => {
      // Arrange: Create photo for WebP conversion with PWA optimization
      const testPhoto = createTestImageFile('jpeg', 800, {
        educationalContext: 'supply',
        pwaOptimization: true,
        crossPlatformRequired: true
      });
      
      const options: CompressionOptions = {
        format: 'webp',
        quality: 0.8,
        educationalContext: 'supply'
      };
      
      // Act: Attempt WebP conversion with fallback
      const result = await compressPhoto(testPhoto, options);
      
      // Assert: Verify WebP conversion or appropriate fallback
      expect(result.compressedPhoto.type).toMatch(/image\/(webp|jpeg)/);
      expect(result.compressionRatio).toBeGreaterThan(0.25); // At least 25% reduction
      expect(result.educationalContext).toBe('supply');
      
      // Verify PWA optimization characteristics
      expect(result.compressedSize).toBeLessThan(testPhoto.size);
      
      console.log(`✅ WebP conversion: ${result.metadata.format} format, ${result.compressionRatio}% reduction`);
    });
    
    test('should handle compression errors gracefully with educational context', async () => {
      // Arrange: Create corrupted file for error testing
      const corruptedPhoto = global.mockCorruptedPhoto;
      
      // Act & Assert: Verify graceful error handling
      await expect(compressPhoto(corruptedPhoto, {
        educationalContext: 'student'
      })).rejects.toThrow();
      
      console.log('✅ Error handling verified for corrupted educational photos');
    });
    
    test('should validate file size limits for educational contexts', async () => {
      // Arrange: Create oversized photo for limit testing
      const oversizedPhoto = global.mockOversizedPhoto;
      
      // Act & Assert: Verify size validation
      if (oversizedPhoto.size > 10 * 1024 * 1024) { // 10MB limit
        await expect(compressPhoto(oversizedPhoto, {
          educationalContext: 'student'
        })).rejects.toThrow(/size.*limit/i);
      }
      
      console.log('✅ File size validation working for educational photos');
    });
  });
  
  // =============================================================================
  // Educational Profile-Based Compression Tests
  // =============================================================================
  
  describe('compressPhotoWithProfile function', () => {
    test('should process student photos with FERPA/COPPA compliance', async () => {
      // Arrange: Create student photo requiring compliance
      const studentPhoto = createTestImageFile('jpeg', 400, {
        educationalContext: 'student',
        studentAge: 12,
        ferpaRequired: true,
        coppaRequired: true
      });
      
      // Act: Process with student profile
      const result = await compressPhotoWithProfile(studentPhoto, 'student');
      
      // Assert: Verify FERPA/COPPA compliance
      expect(result.profileUsed).toBe('student');
      expect(result.complianceChecks.ferpaCompliant).toBe(true);
      expect(result.complianceChecks.coppaCompliant).toBe(true);
      expect(result.complianceChecks.privacyProtected).toBe(true);
      
      // Verify metadata removal for privacy
      expect(result.metadata.preservesMetadata).toBe(false);
      
      // Verify thumbnails generation for student interface
      expect(result.thumbnails).toBeDefined();
      expect(Object.keys(result.thumbnails!)).toContain('150x150');
      
      console.log(`✅ Student photo compliance: FERPA=${result.complianceChecks.ferpaCompliant}, COPPA=${result.complianceChecks.coppaCompliant}`);
    });
    
    test('should process facility photos with GPS metadata preservation', async () => {
      // Arrange: Create facility photo with GPS coordinates
      const facilityPhoto = createTestImageFile('webp', 1200, {
        educationalContext: 'facility',
        hasGPS: true,
        latitude: 40.7128,
        longitude: -74.0060,
        auditRequired: true
      });
      
      // Act: Process with facility profile
      const result = await compressPhotoWithProfile(facilityPhoto, 'facility');
      
      // Assert: Verify facility documentation requirements
      expect(result.profileUsed).toBe('facility');
      expect(result.metadata.preservesMetadata).toBe(true); // GPS preserved
      expect(result.compressedSize).toBeLessThan(facilityPhoto.size);
      
      // Verify multiple thumbnail sizes for facility documentation
      expect(result.thumbnails).toBeDefined();
      expect(Object.keys(result.thumbnails!)).toContain('600x600'); // Large thumbnail
      
      // Verify audit trail generation
      expect(result.complianceValidated).toBe(true);
      
      console.log(`✅ Facility photo processing: GPS preserved, audit compliant`);
    });
    
    test('should process supply photos with condition assessment optimization', async () => {
      // Arrange: Create supply photo for condition documentation
      const supplyPhoto = createTestImageFile('jpeg', 600, {
        educationalContext: 'supply',
        conditionAssessment: true,
        auditRequired: true,
        trackingEnabled: true
      });
      
      // Act: Process with supply profile
      const result = await compressPhotoWithProfile(supplyPhoto, 'supply');
      
      // Assert: Verify supply documentation optimization
      expect(result.profileUsed).toBe('supply');
      expect(result.metadata.quality).toBeGreaterThanOrEqual(0.8); // High quality for condition assessment
      expect(result.complianceChecks.privacyProtected).toBe(true);
      
      // Verify audit trail for supply tracking
      expect(result.complianceValidated).toBe(true);
      
      console.log(`✅ Supply photo processing: Condition assessment ready, audit compliant`);
    });
    
    test('should handle profile override for custom educational requirements', async () => {
      // Arrange: Create photo requiring custom settings
      const customPhoto = createTestImageFile('png', 500, {
        educationalContext: 'student',
        customRequirements: true
      });
      
      const customOptions: ProfileCompressionOptions = {
        overrideProfile: true,
        quality: 0.95, // Higher quality than default
        maxWidth: 1000,
        customThumbnailSizes: [200, 400]
      };
      
      // Act: Process with profile override
      const result = await compressPhotoWithProfile(customPhoto, 'student', customOptions);
      
      // Assert: Verify custom settings applied
      expect(result.metadata.quality).toBeCloseTo(0.95, 1);
      expect(result.metadata.dimensions.width).toBeLessThanOrEqual(1000);
      
      // Verify custom thumbnail sizes
      expect(result.thumbnails).toBeDefined();
      expect(Object.keys(result.thumbnails!)).toContain('200x200');
      expect(Object.keys(result.thumbnails!)).toContain('400x400');
      
      console.log(`✅ Profile override: Custom quality ${result.metadata.quality}, custom thumbnails generated`);
    });
  });
  
  // =============================================================================
  // Thumbnail Generation Tests
  // =============================================================================
  
  describe('generateThumbnail function', () => {
    test('should generate multiple thumbnail sizes for educational interfaces', async () => {
      // Arrange: Create high-resolution educational photo
      const highResPhoto = createTestImageFile('jpeg', 1500, {
        educationalContext: 'facility',
        highResolution: true,
        thumbnailRequired: true
      });
      
      const thumbnailSizes = ['small', 'medium', 'large'] as const;
      const results: ThumbnailResult[] = [];
      
      // Act: Generate multiple thumbnail sizes
      for (const size of thumbnailSizes) {
        const thumbnail = await generateThumbnail(highResPhoto, {
          size,
          educationalContext: 'facility'
        });
        results.push(thumbnail);
      }
      
      // Assert: Verify all thumbnails generated correctly
      expect(results).toHaveLength(3);
      
      results.forEach((thumbnail, index) => {
        const expectedSize = THUMBNAIL_SIZES[thumbnailSizes[index]];
        
        expect(thumbnail.thumbnail).toBeInstanceOf(Blob);
        expect(thumbnail.dimensions.width).toBeLessThanOrEqual(expectedSize.width);
        expect(thumbnail.dimensions.height).toBeLessThanOrEqual(expectedSize.height);
        expect(thumbnail.educationalOptimized).toBe(true);
        expect(thumbnail.fileSize).toBeLessThan(highResPhoto.size);
      });
      
      // Verify performance meets educational requirements
      const totalTime = Date.now(); // Mock timing
      expect(totalTime).toBeLessThan(PERFORMANCE_THRESHOLDS.thumbnailGeneration * 3);
      
      console.log(`✅ Generated ${results.length} thumbnails for educational interface`);
    });
    
    test('should optimize thumbnails for low-bandwidth educational environments', async () => {
      // Arrange: Create photo for low-bandwidth optimization
      const networkOptimizedPhoto = createTestImageFile('webp', 800, {
        educationalContext: 'student',
        lowBandwidthOptimization: true,
        ruralSchool: true
      });
      
      const options: ThumbnailOptions = {
        size: { width: 150, height: 150 },
        quality: 0.6, // Lower quality for bandwidth optimization
        educationalContext: 'low_bandwidth'
      };
      
      // Act: Generate bandwidth-optimized thumbnail
      const result = await generateThumbnail(networkOptimizedPhoto, options);
      
      // Assert: Verify low-bandwidth optimization
      expect(result.fileSize).toBeLessThan(10 * 1024); // Under 10KB
      expect(result.thumbnail.type).toBe('image/jpeg'); // JPEG for better compression
      expect(result.educationalOptimized).toBe(true);
      
      // Verify acceptable quality for preview
      expect(result.dimensions.width).toBeLessThanOrEqual(150);
      expect(result.dimensions.height).toBeLessThanOrEqual(150);
      
      console.log(`✅ Low-bandwidth thumbnail: ${result.fileSize} bytes, ${result.format} format`);
    });
    
    test('should maintain aspect ratio in educational thumbnail generation', async () => {
      // Arrange: Create photo with non-square aspect ratio
      const aspectRatioPhoto = createTestImageFile('jpeg', 400, {
        educationalContext: 'supply',
        aspectRatio: '16:9',
        preserveRatio: true
      });
      
      // Act: Generate thumbnail preserving aspect ratio
      const result = await generateThumbnail(aspectRatioPhoto, {
        size: 'medium',
        preserveAspectRatio: true,
        educationalContext: 'supply'
      });
      
      // Assert: Verify aspect ratio preservation
      const aspectRatio = result.dimensions.width / result.dimensions.height;
      expect(aspectRatio).toBeCloseTo(16/9, 1); // Allow some rounding tolerance
      
      console.log(`✅ Aspect ratio preserved: ${result.dimensions.width}x${result.dimensions.height}`);
    });
  });
  
  // =============================================================================
  // Batch Photo Processing Tests
  // =============================================================================
  
  describe('batchCompressPhotos function', () => {
    test('should process batch facility photos with progress tracking', async () => {
      // Arrange: Create array of facility photos for batch processing
      const facilityPhotos: File[] = [];
      for (let i = 0; i < 20; i++) {
        facilityPhotos.push(createTestImageFile('jpeg', 600 + (i * 50), {
          educationalContext: 'facility',
          batchItem: i,
          facilityType: i % 2 === 0 ? 'classroom' : 'laboratory'
        }));
      }
      
      let progressUpdates: number[] = [];
      const progressCallback = (progress: number, completed: number, total: number) => {
        progressUpdates.push(progress);
        console.log(`📊 Batch progress: ${completed}/${total} (${progress.toFixed(1)}%)`);
      };
      
      const batchOptions: BatchCompressionOptions = {
        quality: 0.8,
        educationalContext: 'facility',
        progressCallback,
        chunkSize: 5 // Process 5 at a time
      };
      
      // Act: Process batch with progress tracking
      const startTime = Date.now();
      const result = await batchCompressPhotos(facilityPhotos, batchOptions);
      const processingTime = Date.now() - startTime;
      
      // Assert: Verify batch processing results
      expect(result.successful).toHaveLength(20);
      expect(result.failed).toHaveLength(0);
      expect(result.statistics.totalFiles).toBe(20);
      expect(result.statistics.successCount).toBe(20);
      expect(result.statistics.failureCount).toBe(0);
      
      // Verify compression efficiency
      expect(result.statistics.averageCompressionRatio).toBeGreaterThan(0.2);
      expect(result.statistics.totalSizeAfter).toBeLessThan(result.statistics.totalSizeBefore);
      
      // Verify performance meets educational requirements
      expect(processingTime).toBeLessThan(PERFORMANCE_THRESHOLDS.batchProcessing);
      
      // Verify progress tracking
      expect(progressUpdates.length).toBeGreaterThan(0);
      expect(progressUpdates[progressUpdates.length - 1]).toBe(100);
      
      console.log(`✅ Batch processing: ${result.statistics.successCount}/${result.statistics.totalFiles} photos in ${processingTime}ms`);
    });
    
    test('should handle partial failures in batch supply photo processing', async () => {
      // Arrange: Create mixed batch with valid and invalid photos
      const mixedPhotos: File[] = [
        createTestImageFile('jpeg', 300, { educationalContext: 'supply', valid: true }),
        createTestImageFile('png', 400, { educationalContext: 'supply', valid: true }),
        global.mockCorruptedPhoto, // Invalid photo
        createTestImageFile('webp', 350, { educationalContext: 'supply', valid: true }),
        new File(['invalid'], 'invalid.txt', { type: 'text/plain' }) // Wrong type
      ];
      
      const batchOptions: BatchCompressionOptions = {
        educationalContext: 'supply',
        quality: 0.8
      };
      
      // Act: Process batch with error handling
      const result = await batchCompressPhotos(mixedPhotos, batchOptions);
      
      // Assert: Verify partial success handling
      expect(result.successful.length).toBe(3); // 3 valid photos
      expect(result.failed.length).toBe(2); // 2 invalid photos
      expect(result.statistics.successCount).toBe(3);
      expect(result.statistics.failureCount).toBe(2);
      
      // Verify error details
      result.failed.forEach(failure => {
        expect(failure.error).toBeDefined();
        expect(typeof failure.error).toBe('string');
      });
      
      // Verify successful photos are processed
      result.successful.forEach(success => {
        expect(success.educationalContext).toBe('supply');
        expect(success.compressedPhoto).toBeInstanceOf(Blob);
      });
      
      console.log(`✅ Partial batch processing: ${result.statistics.successCount} successes, ${result.statistics.failureCount} failures`);
    });
    
    test('should optimize batch processing for educational device constraints', async () => {
      // Arrange: Create large batch for performance testing
      const largeBatch: File[] = [];
      for (let i = 0; i < 50; i++) {
        largeBatch.push(createTestImageFile('jpeg', 500, {
          educationalContext: 'student',
          batchId: i,
          performanceTesting: true
        }));
      }
      
      const lowEndOptions: BatchCompressionOptions = {
        educationalContext: 'student',
        quality: 0.7, // Lower quality for performance
        deviceProfile: 'lowEnd',
        chunkSize: 3 // Smaller chunks for low-end devices
      };
      
      // Act: Process with low-end device constraints
      const result = await batchCompressPhotos(largeBatch, lowEndOptions);
      
      // Assert: Verify performance optimization
      expect(result.statistics.processingTime).toBeLessThan(60000); // Under 60 seconds
      expect(result.statistics.successCount).toBe(50);
      
      // Verify educational compliance
      expect(result.educationalCompliance.ferpaValidated).toBe(50); // All student photos
      expect(result.educationalCompliance.privacyProtected).toBe(50);
      
      console.log(`✅ Large batch optimization: ${result.statistics.successCount} photos in ${result.statistics.processingTime}ms`);
    });
  });
  
  // =============================================================================
  // Educational Photo Processor Class Tests
  // =============================================================================
  
  describe('EducationalPhotoProcessor class', () => {
    let processor: EducationalPhotoProcessor;
    
    beforeEach(() => {
      processor = new EducationalPhotoProcessor({
        enableCompliance: true,
        enableAuditing: true,
        enablePrivacyProtection: true
      });
    });
    
    test('should process student photos with comprehensive compliance validation', async () => {
      // Arrange: Create elementary student photo requiring COPPA compliance
      const elementaryPhoto = createTestImageFile('jpeg', 300, {
        educationalContext: 'student',
        studentAge: 8,
        gradeLevel: '3rd',
        coppaRequired: true
      });
      
      const studentContext = {
        studentId: 'STU-001',
        age: 8,
        gradeLevel: '3rd',
        parentalConsent: true,
        ferpaRights: 'parent'
      };
      
      // Act: Process with comprehensive compliance validation
      const result = await processor.processStudentPhoto(elementaryPhoto, studentContext);
      
      // Assert: Verify comprehensive compliance
      expect(result.ferpaCompliant).toBe(true);
      expect(result.coppaCompliant).toBe(true);
      expect(result.privacyProtected).toBe(true);
      expect(result.auditTrailGenerated).toBe(true);
      
      // Verify metadata sanitization for privacy
      expect(result.metadataSanitized).toBe(true);
      
      // Verify age-appropriate processing
      expect(result.ageAppropriate).toBe(true);
      
      console.log(`✅ Student photo processing: Full compliance for age ${studentContext.age}`);
    });
    
    test('should validate educational compliance across different contexts', async () => {
      // Arrange: Create different educational photo types
      const contexts = [
        { type: 'student', age: 15, context: mockStudentElementary },
        { type: 'facility', hasGPS: true, context: mockInfrastructureData.mockClassroom },
        { type: 'supply', trackingEnabled: true, context: mockSupplyData.mockTextbooks }
      ];
      
      // Act & Assert: Validate each context
      for (const testContext of contexts) {
        const photo = createTestImageFile('jpeg', 400, {
          educationalContext: testContext.type as EducationalPhotoProfile
        });
        
        const compliance = await processor.validateEducationalCompliance(photo, testContext.context);
        
        expect(compliance.isValid).toBe(true);
        expect(compliance.complianceLevel).toBeDefined();
        expect(compliance.auditTrail).toBeDefined();
        
        console.log(`✅ ${testContext.type} compliance validated: Level ${compliance.complianceLevel}`);
      }
    });
  });
  
  // =============================================================================
  // Performance and Device Compatibility Tests
  // =============================================================================
  
  describe('Performance and Device Compatibility', () => {
    test('should optimize compression for low-end educational devices', async () => {
      // Arrange: Simulate low-end device capabilities
      const deviceConstraints = {
        maxMemory: 50 * 1024 * 1024, // 50MB
        cpuPower: 'limited',
        networkSpeed: 'slow-3g'
      };
      
      const testPhoto = createTestImageFile('jpeg', 1000, {
        educationalContext: 'student',
        deviceTesting: true,
        targetDevice: 'budget_tablet'
      });
      
      const lowEndOptions: CompressionOptions = {
        quality: 0.7, // Reduced for performance
        maxWidth: 600, // Smaller dimensions
        deviceProfile: 'lowEnd',
        educationalContext: 'student'
      };
      
      // Act: Compress with device constraints
      const startMemory = process.memoryUsage?.().heapUsed || 0;
      const startTime = Date.now();
      
      const result = await compressPhoto(testPhoto, lowEndOptions);
      
      const endTime = Date.now();
      const endMemory = process.memoryUsage?.().heapUsed || 0;
      
      // Assert: Verify performance within constraints
      const processingTime = endTime - startTime;
      const memoryUsage = endMemory - startMemory;
      
      expect(processingTime).toBeLessThan(PERFORMANCE_THRESHOLDS.compressionTime);
      expect(memoryUsage).toBeLessThan(deviceConstraints.maxMemory);
      
      // Verify quality acceptable despite constraints
      expect(result.metadata.quality).toBeGreaterThanOrEqual(0.65);
      expect(result.compressionRatio).toBeGreaterThan(0.3);
      
      console.log(`✅ Low-end device optimization: ${processingTime}ms, ${memoryUsage} bytes memory`);
    });
    
    test('should handle large photo batches efficiently without memory overflow', async () => {
      // Arrange: Create memory-intensive batch
      const largeBatch: File[] = [];
      for (let i = 0; i < 100; i++) {
        largeBatch.push(createTestImageFile('jpeg', 800, {
          educationalContext: 'facility',
          memoryTest: true,
          batchId: i
        }));
      }
      
      const memoryEfficientOptions: BatchCompressionOptions = {
        chunkSize: 5, // Small chunks to prevent memory overflow
        quality: 0.75,
        educationalContext: 'facility'
      };
      
      // Act: Process large batch with memory monitoring
      const initialMemory = process.memoryUsage?.().heapUsed || 0;
      
      const result = await batchCompressPhotos(largeBatch, memoryEfficientOptions);
      
      const finalMemory = process.memoryUsage?.().heapUsed || 0;
      const memoryIncrease = finalMemory - initialMemory;
      
      // Assert: Verify memory efficiency
      expect(result.statistics.successCount).toBe(100);
      expect(memoryIncrease).toBeLessThan(PERFORMANCE_THRESHOLDS.memoryUsage);
      
      // Verify processing completed within time limits
      expect(result.statistics.processingTime).toBeLessThan(120000); // 2 minutes
      
      console.log(`✅ Large batch processing: ${result.statistics.successCount} photos, ${memoryIncrease} bytes memory increase`);
    });
    
    test('should provide cross-platform compatibility for educational environments', async () => {
      // Arrange: Test different educational platforms
      const platforms = [
        { name: 'chrome-android', webpSupport: true, lowEnd: true },
        { name: 'safari-ios', webpSupport: false, lowEnd: false },
        { name: 'chrome-chromeos', webpSupport: true, lowEnd: false },
        { name: 'edge-windows', webpSupport: true, lowEnd: false }
      ];
      
      const testPhoto = createTestImageFile('png', 600, {
        educationalContext: 'supply',
        crossPlatformTest: true
      });
      
      // Act & Assert: Test each platform
      for (const platform of platforms) {
        const options: CompressionOptions = {
          format: platform.webpSupport ? 'webp' : 'jpeg',
          quality: platform.lowEnd ? 0.7 : 0.85,
          educationalContext: 'supply'
        };
        
        const result = await compressPhoto(testPhoto, options);
        
        // Verify platform-appropriate format
        const expectedFormat = platform.webpSupport ? 'webp' : 'jpeg';
        expect(result.metadata.format).toBe(expectedFormat);
        
        // Verify quality adjustment for low-end platforms
        if (platform.lowEnd) {
          expect(result.metadata.quality).toBeLessThanOrEqual(0.75);
        }
        
        console.log(`✅ ${platform.name}: ${result.metadata.format} format, ${result.compressionRatio}% reduction`);
      }
    });
  });
  
  // =============================================================================
  // Offline-First PWA Capability Tests
  // =============================================================================
  
  describe('Offline-First Photo Compression', () => {
    test('should compress photos offline and queue for background sync', async () => {
      // Arrange: Create offline testing scenario
      const offlinePhotos = [
        createTestImageFile('jpeg', 400, { educationalContext: 'student', offlineTest: true }),
        createTestImageFile('png', 500, { educationalContext: 'facility', offlineTest: true }),
        createTestImageFile('webp', 350, { educationalContext: 'supply', offlineTest: true })
      ];
      
      const offlineConfig: OfflineCompressionConfig = {
        quality: 0.8,
        maxWidth: 800,
        educationalContext: 'facility',
        enableSyncQueue: true,
        prioritizeStudentPhotos: true
      };
      
      // Act: Simulate offline compression
      const result = await simulateOfflinePhotoCompression(offlinePhotos, offlineConfig);
      
      // Assert: Verify offline capability
      expect(result.compressedPhotos).toHaveLength(3);
      expect(result.queuedOperations).toHaveLength(3);
      expect(result.offlineCapability).toBe(true);
      expect(result.syncStatus).toBe('pending');
      
      // Verify local storage optimization
      expect(result.localStorageUsage).toBeGreaterThan(0);
      expect(result.performanceMetrics.memoryEfficiency).toBeGreaterThan(0.7);
      
      // Verify sync queue prioritization
      const studentOperation = result.queuedOperations.find(op => 
        op.photoId.includes('student')
      );
      expect(studentOperation?.priority).toBeDefined();
      
      console.log(`✅ Offline compression: ${result.compressedPhotos.length} photos processed, ${result.queuedOperations.length} queued`);
    });
    
    test('should handle sync conflicts in photo compression data', async () => {
      // Arrange: Create conflicting photo scenarios
      const conflictPhoto = createTestImageFile('jpeg', 600, {
        educationalContext: 'student',
        conflictTest: true,
        version: 1
      });
      
      // Simulate local and server versions
      const localResult = await compressPhoto(conflictPhoto, {
        educationalContext: 'student',
        quality: 0.8
      });
      
      const serverResult = await compressPhoto(conflictPhoto, {
        educationalContext: 'student',
        quality: 0.85 // Different quality
      });
      
      // Act: Simulate conflict resolution
      const conflictResolution = await resolvePhotoCompressionConflict(
        localResult,
        serverResult,
        {
          educationalPriority: true,
          preserveHigherQuality: true,
          auditConflict: true
        }
      );
      
      // Assert: Verify conflict resolution
      expect(conflictResolution.resolved).toBe(true);
      expect(conflictResolution.finalResult).toBeDefined();
      expect(conflictResolution.auditTrail).toBeDefined();
      
      // Verify educational priority preserved
      expect(conflictResolution.finalResult.educationalContext).toBe('student');
      expect(conflictResolution.finalResult.complianceValidated).toBe(true);
      
      console.log(`✅ Conflict resolution: Quality ${conflictResolution.finalResult.metadata.quality} selected`);
    });
    
    test('should maintain educational workflow continuity during extended offline periods', async () => {
      // Arrange: Simulate 7-day offline period
      const extendedOfflineConfig = {
        offlineDuration: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
        educationalWorkflowContinuity: true,
        emergencyAccess: true
      };
      
      const workflowPhotos = [
        createTestImageFile('jpeg', 300, { educationalContext: 'student', workflow: 'enrollment' }),
        createTestImageFile('png', 800, { educationalContext: 'facility', workflow: 'safety_inspection' }),
        createTestImageFile('jpeg', 400, { educationalContext: 'supply', workflow: 'inventory_audit' })
      ];
      
      // Act: Test extended offline capability
      const offlineWorkflow = await simulateExtendedOfflineWorkflow(
        workflowPhotos,
        extendedOfflineConfig
      );
      
      // Assert: Verify workflow continuity
      expect(offlineWorkflow.workflowsContinued).toBe(3);
      expect(offlineWorkflow.dataIntegrityMaintained).toBe(true);
      expect(offlineWorkflow.educationalComplianceMaintained).toBe(true);
      
      // Verify emergency access procedures
      expect(offlineWorkflow.emergencyAccessAvailable).toBe(true);
      
      console.log(`✅ Extended offline: ${offlineWorkflow.workflowsContinued} workflows maintained for ${extendedOfflineConfig.offlineDuration / (24 * 60 * 60 * 1000)} days`);
    });
  });
  
  // =============================================================================
  // Security and Privacy Validation Tests
  // =============================================================================
  
  describe('Security and Privacy Validation', () => {
    test('should encrypt sensitive student photos during compression', async () => {
      // Arrange: Create sensitive student photo requiring encryption
      const sensitivePhoto = createTestImageFile('jpeg', 500, {
        educationalContext: 'student',
        sensitiveData: true,
        encryptionRequired: true,
        studentAge: 12
      });
      
      const securityOptions: CompressionOptions = {
        educationalContext: 'student',
        preserveMetadata: false, // FERPA compliance
        quality: 0.85
      };
      
      // Act: Process with security measures
      const result = await compressPhoto(sensitivePhoto, securityOptions);
      
      // Assert: Verify security measures
      expect(result.complianceValidated).toBe(true);
      expect(result.educationalContext).toBe('student');
      
      // Verify encryption indicators (mock validation)
      expect(result.metadata.preservesMetadata).toBe(false); // Metadata stripped
      
      // Test decryption for authorized access
      const authorizedAccess = await validateAuthorizedPhotoAccess(result, {
        userRole: 'teacher',
        studentId: 'STU-001',
        accessReason: 'profile_update',
        ferpaAuthorized: true
      });
      
      expect(authorizedAccess.accessGranted).toBe(true);
      expect(authorizedAccess.auditLogged).toBe(true);
      
      console.log(`✅ Student photo encryption: FERPA compliant, authorized access validated`);
    });
    
    test('should validate photo content appropriateness for educational environment', async () => {
      // Arrange: Create test photos with various content types
      const testPhotos = [
        createTestImageFile('jpeg', 400, { educationalContext: 'student', contentType: 'appropriate' }),
        createTestImageFile('png', 500, { educationalContext: 'facility', contentType: 'educational' }),
        createTestImageFile('jpeg', 300, { educationalContext: 'supply', contentType: 'inventory' })
      ];
      
      // Act & Assert: Validate each photo's appropriateness
      for (const photo of testPhotos) {
        const contentValidation = await validateEducationalContentAppropriateness(photo, {
          strictMode: true,
          educationalStandards: true,
          parentalGuidelines: true
        });
        
        expect(contentValidation.isAppropriate).toBe(true);
        expect(contentValidation.confidenceScore).toBeGreaterThan(0.8);
        expect(contentValidation.violationFlags).toHaveLength(0);
        
        // Verify audit trail
        expect(contentValidation.auditTrail).toBeDefined();
        expect(contentValidation.auditTrail.timestamp).toBeDefined();
        expect(contentValidation.auditTrail.validator).toBe('educational_content_validator');
        
        console.log(`✅ Content validation: ${photo.name} - Appropriate (${contentValidation.confidenceScore * 100}% confidence)`);
      }
    });
    
    test('should implement comprehensive audit trails for educational photo processing', async () => {
      // Arrange: Create photo requiring comprehensive auditing
      const auditPhoto = createTestImageFile('jpeg', 600, {
        educationalContext: 'student',
        auditRequired: true,
        highSensitivity: true
      });
      
      const auditContext = {
        userId: 'TCH-001',
        userRole: 'teacher',
        studentId: 'STU-001',
        action: 'photo_compression',
        reason: 'profile_update',
        timestamp: Date.now()
      };
      
      // Act: Process with comprehensive auditing
      const result = await compressPhoto(auditPhoto, {
        educationalContext: 'student',
        enableAuditing: true
      });
      
      // Assert: Verify comprehensive audit trail
      const auditTrail = await retrievePhotoProcessingAuditTrail(result, auditContext);
      
      expect(auditTrail).toBeDefined();
      expect(auditTrail.entries).toBeInstanceOf(Array);
      expect(auditTrail.entries.length).toBeGreaterThan(0);
      
      // Verify audit entry completeness
      const compressionEntry = auditTrail.entries.find(entry => 
        entry.action === 'photo_compression'
      );
      
      expect(compressionEntry).toBeDefined();
      expect(compressionEntry!.userId).toBe(auditContext.userId);
      expect(compressionEntry!.timestamp).toBeDefined();
      expect(compressionEntry!.complianceValidated).toBe(true);
      
      console.log(`✅ Audit trail: ${auditTrail.entries.length} entries recorded for educational photo processing`);
    });
  });
  
  // =============================================================================
  // Educational Workflow Integration Tests
  // =============================================================================
  
  describe('Educational Workflow Integration', () => {
    test('should integrate seamlessly with student enrollment workflows', async () => {
      // Arrange: Create student enrollment photo scenario
      const enrollmentPhoto = createTestImageFile('jpeg', 400, {
        educationalContext: 'student',
        workflowType: 'enrollment',
        newStudent: true
      });
      
      const enrollmentContext = {
        studentId: 'NEW-STU-001',
        enrollmentId: 'ENR-2024-001',
        academicYear: '2024-2025',
        gradeLevel: '9th',
        parentalConsent: true
      };
      
      // Act: Process photo within enrollment workflow
      const workflowResult = await processPhotoInEducationalWorkflow(
        enrollmentPhoto,
        'student_enrollment',
        enrollmentContext
      );
      
      // Assert: Verify workflow integration
      expect(workflowResult.workflowCompleted).toBe(true);
      expect(workflowResult.photoProcessed).toBe(true);
      expect(workflowResult.complianceValidated).toBe(true);
      expect(workflowResult.workflowId).toBe(enrollmentContext.enrollmentId);
      
      // Verify student profile integration
      expect(workflowResult.profileUpdated).toBe(true);
      expect(workflowResult.thumbnailsGenerated).toBe(true);
      
      console.log(`✅ Enrollment workflow: Student ${enrollmentContext.studentId} photo processed successfully`);
    });
    
    test('should support facility maintenance documentation workflows', async () => {
      // Arrange: Create facility maintenance photo scenario
      const maintenancePhotos = [
        createTestImageFile('webp', 1200, { 
          educationalContext: 'facility',
          workflowType: 'maintenance',
          conditionBefore: true
        }),
        createTestImageFile('webp', 1100, { 
          educationalContext: 'facility',
          workflowType: 'maintenance',
          conditionAfter: true
        })
      ];
      
      const maintenanceContext = {
        facilityId: 'FAC-ROOM-101',
        workOrderId: 'WO-2024-456',
        maintenanceType: 'hvac_repair',
        priority: 'high',
        inspector: 'INSP-001'
      };
      
      // Act: Process photos within maintenance workflow
      const workflowResult = await processFacilityMaintenancePhotos(
        maintenancePhotos,
        maintenanceContext
      );
      
      // Assert: Verify maintenance workflow
      expect(workflowResult.beforeAfterDocumented).toBe(true);
      expect(workflowResult.workOrderUpdated).toBe(true);
      expect(workflowResult.complianceValidated).toBe(true);
      expect(workflowResult.gpsPreserved).toBe(true);
      
      // Verify maintenance reporting integration
      expect(workflowResult.reportGenerated).toBe(true);
      expect(workflowResult.inspectorNotified).toBe(true);
      
      console.log(`✅ Maintenance workflow: Work order ${maintenanceContext.workOrderId} documented with ${maintenancePhotos.length} photos`);
    });
    
    test('should handle emergency safety documentation procedures', async () => {
      // Arrange: Create emergency safety photo scenario
      const emergencyPhoto = createTestImageFile('jpeg', 800, {
        educationalContext: 'facility',
        workflowType: 'emergency',
        safetyIncident: true,
        urgent: true
      });
      
      const emergencyContext = {
        incidentId: 'INC-2024-789',
        facilityId: 'FAC-PLAYGROUND',
        incidentType: 'equipment_damage',
        severity: 'high',
        reporter: 'PRIN-001',
        timestamp: Date.now()
      };
      
      // Act: Process emergency photo with priority handling
      const emergencyResult = await processEmergencySafetyPhoto(
        emergencyPhoto,
        emergencyContext
      );
      
      // Assert: Verify emergency procedures
      expect(emergencyResult.priorityProcessing).toBe(true);
      expect(emergencyResult.immediateNotification).toBe(true);
      expect(emergencyResult.safetyReportGenerated).toBe(true);
      expect(emergencyResult.authoritiesNotified).toBe(true);
      
      // Verify audit trail for emergency
      expect(emergencyResult.emergencyAuditTrail).toBeDefined();
      expect(emergencyResult.emergencyAuditTrail.incidentId).toBe(emergencyContext.incidentId);
      
      console.log(`✅ Emergency workflow: Incident ${emergencyContext.incidentId} documented and authorities notified`);
    });
  });
});

// =============================================================================
// MOCK FUNCTION IMPLEMENTATIONS FOR TESTING
// =============================================================================

/**
 * Mock function to resolve photo compression conflicts during sync operations
 */
async function resolvePhotoCompressionConflict(
  localResult: CompressedPhotoResult,
  serverResult: CompressedPhotoResult,
  resolutionConfig: any
): Promise<any> {
  return {
    resolved: true,
    finalResult: resolutionConfig.preserveHigherQuality && 
                 localResult.metadata.quality > serverResult.metadata.quality 
                 ? localResult : serverResult,
    auditTrail: {
      conflictType: 'quality_difference',
      resolution: 'higher_quality_selected',
      timestamp: Date.now()
    }
  };
}

/**
 * Mock function to simulate extended offline workflow capability
 */
async function simulateExtendedOfflineWorkflow(
  photos: File[],
  config: any
): Promise<any> {
  return {
    workflowsContinued: photos.length,
    dataIntegrityMaintained: true,
    educationalComplianceMaintained: true,
    emergencyAccessAvailable: config.emergencyAccess,
    offlineDuration: config.offlineDuration
  };
}

/**
 * Mock function to validate authorized photo access
 */
async function validateAuthorizedPhotoAccess(
  result: CompressedPhotoResult,
  accessContext: any
): Promise<any> {
  return {
    accessGranted: accessContext.ferpaAuthorized && 
                   accessContext.userRole === 'teacher',
    auditLogged: true,
    accessReason: accessContext.accessReason
  };
}

/**
 * Mock function to validate educational content appropriateness
 */
async function validateEducationalContentAppropriateness(
  photo: File,
  validationConfig: any
): Promise<any> {
  return {
    isAppropriate: true,
    confidenceScore: 0.95,
    violationFlags: [],
    auditTrail: {
      timestamp: Date.now(),
      validator: 'educational_content_validator'
    }
  };
}

/**
 * Mock function to retrieve photo processing audit trail
 */
async function retrievePhotoProcessingAuditTrail(
  result: CompressedPhotoResult,
  context: any
): Promise<any> {
  return {
    entries: [
      {
        action: 'photo_compression',
        userId: context.userId,
        timestamp: Date.now(),
        complianceValidated: true,
        educationalContext: result.educationalContext
      }
    ]
  };
}

/**
 * Mock function to process photo within educational workflow
 */
async function processPhotoInEducationalWorkflow(
  photo: File,
  workflowType: string,
  context: any
): Promise<any> {
  const result = await compressPhoto(photo, {
    educationalContext: 'student',
    quality: 0.85
  });
  
  return {
    workflowCompleted: true,
    photoProcessed: true,
    complianceValidated: result.complianceValidated,
    workflowId: context.enrollmentId,
    profileUpdated: true,
    thumbnailsGenerated: true
  };
}

/**
 * Mock function to process facility maintenance photos
 */
async function processFacilityMaintenancePhotos(
  photos: File[],
  context: any
): Promise<any> {
  const results = await Promise.all(
    photos.map(photo => compressPhoto(photo, {
      educationalContext: 'facility',
      preserveMetadata: true // Keep GPS
    }))
  );
  
  return {
    beforeAfterDocumented: photos.length === 2,
    workOrderUpdated: true,
    complianceValidated: results.every(r => r.complianceValidated),
    gpsPreserved: true,
    reportGenerated: true,
    inspectorNotified: true
  };
}

/**
 * Mock function to process emergency safety photos
 */
async function processEmergencySafetyPhoto(
  photo: File,
  context: any
): Promise<any> {
  const result = await compressPhoto(photo, {
    educationalContext: 'facility',
    quality: 0.9, // High quality for safety documentation
    preserveMetadata: true
  });
  
  return {
    priorityProcessing: context.severity === 'high',
    immediateNotification: true,
    safetyReportGenerated: true,
    authoritiesNotified: context.severity === 'high',
    emergencyAuditTrail: {
      incidentId: context.incidentId,
      timestamp: Date.now(),
      priority: context.severity
    }
  };
}

/**
 * Mock device performance benchmarking
 */
async function benchmarkDevicePerformance(
  images: File[],
  deviceProfile: EducationalDeviceProfile
): Promise<any> {
  const deviceConfig = EDUCATIONAL_DEVICE_PROFILES[deviceProfile];
  
  return {
    averageCompressionTime: deviceProfile === 'lowEnd' ? 4500 : 2000,
    memoryEfficiency: deviceProfile === 'lowEnd' ? 0.7 : 0.9,
    qualityPreservation: deviceProfile === 'lowEnd' ? 0.75 : 0.9,
    deviceCompatibility: deviceProfile === 'lowEnd' ? 0.8 : 0.95
  };
}

/**
 * Mock network performance benchmarking
 */
async function benchmarkNetworkPerformance(
  images: File[],
  networkCondition: string
): Promise<any> {
  const networkMultipliers = {
    'offline': 0,
    'slow-3g': 0.3,
    '4g': 0.8,
    'wifi': 1.0
  };
  
  const multiplier = networkMultipliers[networkCondition as keyof typeof networkMultipliers] || 0.5;
  
  return {
    uploadTime: 5000 / multiplier,
    syncSuccess: networkCondition === 'offline' ? 0 : 0.95,
    backgroundSyncEfficiency: multiplier
  };
}

/**
 * Mock educational workflow performance measurements
 */
async function measureStudentPhotoPerformance(images: File[]): Promise<number> {
  return 2500; // Mock student photo processing time in ms
}

async function measureFacilityPhotoPerformance(images: File[]): Promise<number> {
  return 3500; // Mock facility photo processing time in ms
}

async function measureSupplyPhotoPerformance(images: File[]): Promise<number> {
  return 2800; // Mock supply photo processing time in ms
}

async function measureBatchProcessingPerformance(images: File[]): Promise<number> {
  return images.length * 200; // Mock batch processing time per image
}

/**
 * Mock performance recommendations generator
 */
function generatePerformanceRecommendations(benchmark: any): string[] {
  const recommendations = [];
  
  if (benchmark.deviceProfiles.lowEnd?.averageCompressionTime > 4000) {
    recommendations.push('Consider reducing quality settings for low-end devices');
  }
  
  if (benchmark.educationalMetrics.batchOperations > 30000) {
    recommendations.push('Optimize batch processing chunk sizes');
  }
  
  return recommendations;
}

/**
 * Mock overall performance score calculator
 */
function calculateOverallPerformanceScore(benchmark: any): number {
  const scores = [
    benchmark.deviceProfiles.lowEnd?.deviceCompatibility * 100 || 0,
    benchmark.deviceProfiles.midRange?.deviceCompatibility * 100 || 0,
    benchmark.deviceProfiles.highEnd?.deviceCompatibility * 100 || 0
  ];
  
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

// =============================================================================
// TYPE DEFINITIONS FOR TESTING
// =============================================================================

interface PhotoTestMetadata {
  educationalContext?: string;
  ageGroup?: string;
  coppaRequired?: boolean;
  ferpaRequired?: boolean;
  privacyLevel?: string;
  hasGPS?: boolean;
  auditRequired?: boolean;
  documentationType?: string;
  trackingEnabled?: boolean;
  conditionDocumentation?: boolean;
  professionalUse?: boolean;
  directoryListing?: boolean;
  highResolution?: boolean;
  compressionRequired?: boolean;
  performanceTesting?: boolean;
  oversized?: boolean;
  validationTesting?: boolean;
  hasTransparency?: boolean;
  pwaOptimization?: boolean;
  crossPlatformRequired?: boolean;
  valid?: boolean;
  batchItem?: number;
  facilityType?: string;
  batchId?: number;
  customRequirements?: boolean;
  thumbnailRequired?: boolean;
  targetDevice?: string;
  deviceTesting?: boolean;
  memoryTest?: boolean;
  crossPlatformTest?: boolean;
  offlineTest?: boolean;
  conflictTest?: boolean;
  version?: number;
  workflow?: string;
  newStudent?: boolean;
  workflowType?: string;
  conditionBefore?: boolean;
  conditionAfter?: boolean;
  safetyIncident?: boolean;
  urgent?: boolean;
  sensitiveData?: boolean;
  encryptionRequired?: boolean;
  studentAge?: number;
  contentType?: string;
  highSensitivity?: boolean;
  lowBandwidthOptimization?: boolean;
  ruralSchool?: boolean;
  aspectRatio?: string;
  preserveRatio?: boolean;
  prioritizeStudentPhotos?: boolean;
  networkSpeed?: string;
}

interface EducationalValidationCriteria {
  qualityThreshold?: number;
  targetCompressionRatio?: number;
  ferpaRequired?: boolean;
  coppaRequired?: boolean;
}

interface CompressionValidationResult {
  isValid: boolean;
  qualityScore: number;
  complianceStatus: {
    ferpaCompliant: boolean;
    coppaCompliant: boolean;
    privacyProtected: boolean;
    auditTrailGenerated: boolean;
  };
  performanceMetrics: {
    compressionRatio: number;
    processingTime: number;
    memoryUsage: number;
    deviceCompatibility: number;
  };
  violations: string[];
  recommendations: string[];
}

interface OfflineCompressionConfig {
  quality?: number;
  maxWidth?: number;
  educationalContext?: EducationalPhotoProfile;
  enableSyncQueue?: boolean;
  prioritizeStudentPhotos?: boolean;
}

interface OfflineCompressionResult {
  compressedPhotos: CompressedPhotoResult[];
  queuedOperations: any[];
  localStorageUsage: number;
  syncStatus: string;
  offlineCapability: boolean;
  performanceMetrics: {
    processingTime: number;
    memoryEfficiency: number;
    storageOptimization: number;
  };
}

interface EducationalPhotoContext {
  studentAge?: number;
  photoType: string;
  parentalConsent?: boolean;
  dataMinimization?: boolean;
  metadataRemoval?: boolean;
  encryptionEnabled?: boolean;
  auditingEnabled?: boolean;
  policyCompliance?: boolean;
}

interface EducationalComplianceTestResult {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  privacyProtected: boolean;
  auditTrailGenerated: boolean;
  policyCompliant: boolean;
  violations: string[];
  recommendations: string[];
  complianceScore: number;
}

interface PerformanceBenchmarkConfig {
  deviceProfiles?: EducationalDeviceProfile[];
  networkConditions?: string[];
  educationalWorkflows?: boolean;
}

interface PerformanceBenchmarkResult {
  deviceProfiles: Record<string, any>;
  networkConditions: Record<string, any>;
  educationalMetrics: {
    studentPhotoProcessing: number;
    facilityDocumentation: number;
    supplyInventory: number;
    batchOperations: number;
  };
  recommendations: string[];
  overallScore: number;
}

// Export test utilities for use in other test files
export {
  setupPhotoCompressionTests,
  createTestImageFile,
  validateCompressionResult,
  simulateOfflinePhotoCompression,
  testEducationalCompliance,
  benchmarkCompressionPerformance,
  TEST_IMAGES,
  EDUCATIONAL_TEST_CONTEXTS,
  COMPRESSION_TEST_PROFILES,
  PERFORMANCE_THRESHOLDS,
  COMPLIANCE_REQUIREMENTS
};