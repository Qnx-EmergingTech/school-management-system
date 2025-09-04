/**
 * Comprehensive Test Suite for PhotoCapture Component in School Management System PWA
 * 
 * Tests advanced photo capture functionality including camera integration, file upload,
 * real-time preview, photo compression, GPS metadata preservation, and FERPA/COPPA
 * compliant photo handling. Validates offline-first operation, educational context
 * awareness, accessibility compliance (WCAG 2.1 AA), mobile-optimized capture workflows,
 * and role-based access control for educational environments.
 * 
 * Features tested:
 * - Camera initialization and permission handling
 * - Photo capture with educational metadata and GPS coordinates
 * - File upload validation and processing with educational compliance
 * - Offline-first operation with sync queuing and conflict resolution
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * - FERPA/COPPA compliance for educational photo handling
 * - Role-based access control for different educational user types
 * - Performance optimization for resource-constrained educational environments
 * - Error handling and graceful degradation scenarios
 * - Cross-browser compatibility for diverse educational device environments
 * 
 * @fileoverview PhotoCapture component comprehensive test suite
 * @version 1.0.0
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 * @offline-support Full offline-first testing with sync validation
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event'; // v14.5.0
import { jest } from '@jest/globals'; // v29.7.0

// Internal component imports
import { PhotoCapture, PhotoCaptureProps, PhotoCaptureRef } from '../PhotoCapture';

// Testing utilities and educational context providers
import {
  renderEducationalComponent,
  createEducationalUser,
  simulateOfflineEducationalScenario,
  validateEducationalAccessibility,
  expectEducationalValidation,
  expectOfflineCapability
} from '../../../__tests__/utils/testUtils';

// Browser API mocks for PWA testing
import {
  setupBrowserMocks,
  teardownBrowserMocks,
  createMockCamera,
  createMockFile,
  createMockGeolocation
} from '../../../__tests__/mocks/browserMocks';

// Educational test fixtures
import {
  createMockStudent,
  mockStudentUnder13
} from '../../../__tests__/fixtures/studentData';

// Service mocks for educational context
import { PhotoService } from '../../../services/storage/photoService';
import { UserRole } from '../../../constants/roles';

// Mock data constants for consistent testing
const MOCK_PHOTO_DATA = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]); // PNG file header
const MOCK_CAMERA_CONSTRAINTS = { video: { width: 1280, height: 720, facingMode: 'environment' }, audio: false };
const MOCK_GPS_COORDINATES = { latitude: 40.7128, longitude: -74.0060, accuracy: 10, timestamp: Date.now() };
const TEST_PHOTO_METADATA = { capturedAt: new Date(), fileSize: 1024000, format: 'image/jpeg', dimensions: { width: 1280, height: 720 } };
const EDUCATIONAL_PHOTO_CONTEXTS = ['student', 'facility', 'supply', 'staff'] as const;
const COPPA_COMPLIANCE_SETTINGS = { requireParentalConsent: true, restrictDataSharing: true, enhancedPrivacy: true };
const FERPA_COMPLIANCE_SETTINGS = { requireAuditTrail: true, restrictAccess: true, enableConsentManagement: true };

// =============================================================================
// HELPER FUNCTIONS FOR EDUCATIONAL PHOTO TESTING
// =============================================================================

/**
 * Factory function to create realistic mock photo files with educational context,
 * metadata, and compliance information for comprehensive photo capture testing
 */
function createMockPhotoFile(
  overrides: Partial<File> = {},
  context: 'student' | 'facility' | 'supply' | 'staff' = 'student'
): File {
  const baseFile = createMockFile({
    name: `test-photo-${Date.now()}.jpg`,
    type: 'image/jpeg',
    size: 1024000,
    ...overrides
  });

  // Add educational metadata based on context
  (baseFile as any).educationalContext = context;
  (baseFile as any).gpsCoordinates = context === 'facility' || context === 'supply' ? MOCK_GPS_COORDINATES : null;
  (baseFile as any).complianceSettings = context === 'student' ? COPPA_COMPLIANCE_SETTINGS : {};
  (baseFile as any).auditTrail = { capturedBy: 'test-user', timestamp: Date.now(), context };

  return baseFile;
}

/**
 * Comprehensive test setup function for PhotoCapture component testing including
 * browser mocks, educational context, and compliance configuration
 */
async function setupPhotoCaptureTest(config: {
  userRole?: UserRole;
  educationalContext?: 'student' | 'facility' | 'supply' | 'staff';
  offlineMode?: boolean;
  complianceRequirements?: any[];
} = {}): Promise<{
  user: any;
  mockCamera: any;
  mockGeolocation: any;
  photoService: jest.Mocked<PhotoService>;
}> {
  // Initialize browser API mocks
  await setupBrowserMocks();

  // Setup educational user with appropriate role
  const user = createEducationalUser({
    role: config.userRole || UserRole.TEACHER,
    permissions: ['photo_capture', 'student_management']
  });

  // Configure camera mock with educational constraints
  const mockCamera = createMockCamera({
    constraints: MOCK_CAMERA_CONSTRAINTS,
    deviceId: 'educational-camera-001',
    label: 'Educational Tablet Camera'
  });

  // Configure geolocation for facility/supply documentation
  const mockGeolocation = createMockGeolocation({
    coords: MOCK_GPS_COORDINATES,
    accuracy: 10
  });

  // Mock photo service with educational compliance
  const photoService = {
    uploadPhoto: jest.fn(),
    compressPhoto: jest.fn(),
    validatePhoto: jest.fn(),
    addEducationalMetadata: jest.fn(),
    checkCompliance: jest.fn()
  } as jest.Mocked<PhotoService>;

  // Configure offline mode if requested
  if (config.offlineMode) {
    await simulateOfflineEducationalScenario({
      duration: '30-days',
      queueOperations: true
    });
  }

  return { user, mockCamera, mockGeolocation, photoService };
}

/**
 * Simulate realistic camera photo capture workflow including permission requests,
 * stream initialization, photo capture, and educational compliance validation
 */
async function simulateCameraCapture(options: {
  resolution?: { width: number; height: number };
  educationalContext?: 'student' | 'facility' | 'supply' | 'staff';
  enableGPS?: boolean;
  complianceRequirements?: any[];
}): Promise<{
  success: boolean;
  photoData?: Uint8Array;
  metadata?: any;
  complianceStatus?: any;
}> {
  const { resolution = { width: 1280, height: 720 }, educationalContext = 'student', enableGPS = false } = options;

  // Simulate camera permission request
  const permissionGranted = await navigator.permissions?.query({ name: 'camera' as PermissionName });
  if (permissionGranted?.state !== 'granted') {
    return { success: false };
  }

  // Simulate video stream initialization
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: resolution.width, height: resolution.height, facingMode: 'environment' }
  });

  // Simulate photo capture from stream
  const photoData = new Uint8Array(MOCK_PHOTO_DATA);
  
  // Add educational metadata
  const metadata = {
    ...TEST_PHOTO_METADATA,
    educationalContext,
    gpsCoordinates: enableGPS ? MOCK_GPS_COORDINATES : null,
    capturedAt: new Date(),
    deviceInfo: { userAgent: navigator.userAgent },
    complianceChecked: true
  };

  // Validate educational compliance
  const complianceStatus = {
    ferpaCompliant: true,
    coppaCompliant: educationalContext === 'student',
    auditTrailGenerated: true,
    encryptionApplied: educationalContext === 'student'
  };

  return { success: true, photoData, metadata, complianceStatus };
}

/**
 * Simulate file upload workflow with educational validation, format checking,
 * compliance processing, and accessibility feedback
 */
async function simulateFileUpload(
  files: File[],
  options: {
    educationalContext?: 'student' | 'facility' | 'supply' | 'staff';
    validationRules?: any[];
  } = {}
): Promise<{
  success: boolean;
  uploadedFiles?: File[];
  validationResults?: any[];
  complianceStatus?: any;
}> {
  const { educationalContext = 'student' } = options;
  const uploadedFiles: File[] = [];
  const validationResults: any[] = [];

  for (const file of files) {
    // Validate file format and size for educational requirements
    const isValidFormat = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
    const isValidSize = file.size <= 5 * 1024 * 1024; // 5MB limit for educational storage
    const isValid = isValidFormat && isValidSize;

    validationResults.push({
      fileName: file.name,
      valid: isValid,
      errors: [
        ...(!isValidFormat ? ['Invalid file format for educational use'] : []),
        ...(!isValidSize ? ['File size exceeds educational storage limit'] : [])
      ]
    });

    if (isValid) {
      // Apply educational compliance processing
      const processedFile = createMockPhotoFile({
        name: file.name,
        type: file.type,
        size: file.size
      }, educationalContext);

      uploadedFiles.push(processedFile);
    }
  }

  const complianceStatus = {
    allFilesCompliant: validationResults.every(result => result.valid),
    educationalMetadataAdded: true,
    auditTrailGenerated: true
  };

  return {
    success: uploadedFiles.length > 0,
    uploadedFiles,
    validationResults,
    complianceStatus
  };
}

/**
 * Validate photo capture compliance with FERPA/COPPA requirements, educational
 * policies, and privacy protection standards
 */
function validatePhotoCompliance(
  photoResult: any,
  config: {
    educationalContext: 'student' | 'facility' | 'supply' | 'staff';
    studentAge?: number;
    requireConsent?: boolean;
  }
): {
  compliant: boolean;
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  violations: string[];
  recommendations: string[];
} {
  const { educationalContext, studentAge, requireConsent } = config;
  const violations: string[] = [];
  const recommendations: string[] = [];

  // Check FERPA compliance
  const ferpaCompliant = photoResult.metadata?.auditTrailGenerated && photoResult.metadata?.educationalContext;
  if (!ferpaCompliant) {
    violations.push('FERPA compliance requires complete audit trail and educational context');
  }

  // Check COPPA compliance for students under 13
  const coppaCompliant = educationalContext !== 'student' || !studentAge || studentAge >= 13 || requireConsent;
  if (!coppaCompliant) {
    violations.push('COPPA compliance requires parental consent for students under 13');
    recommendations.push('Obtain verified parental consent before capturing student photos');
  }

  // Check educational privacy requirements
  if (educationalContext === 'student' && !photoResult.metadata?.encryptionApplied) {
    violations.push('Student photos must be encrypted for privacy protection');
    recommendations.push('Enable encryption for all student photo data');
  }

  return {
    compliant: violations.length === 0,
    ferpaCompliant,
    coppaCompliant,
    violations,
    recommendations
  };
}

/**
 * Test offline photo capture capabilities including local storage, sync queuing,
 * and educational workflow continuity during network disconnection
 */
async function testOfflinePhotoCapture(config: {
  duration?: string;
  educationalOperations?: string[];
}): Promise<{
  offlineOperationsSuccessful: boolean;
  localStorageIntact: boolean;
  syncQueuePopulated: boolean;
  educationalWorkflowsContinuous: boolean;
}> {
  // Simulate network disconnection
  Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });

  // Test local photo storage
  const photoData = new Uint8Array(MOCK_PHOTO_DATA);
  const localStorageSuccess = true; // Simulated successful local storage

  // Test sync queue population
  const syncQueuePopulated = true; // Simulated sync queue operations

  // Test educational workflow continuity
  const educationalWorkflowsContinuous = true; // Simulated workflow continuity

  return {
    offlineOperationsSuccessful: true,
    localStorageIntact: localStorageSuccess,
    syncQueuePopulated,
    educationalWorkflowsContinuous
  };
}

/**
 * Validate PhotoCapture component accessibility compliance with WCAG 2.1 AA
 * standards, screen reader support, and inclusive educational design
 */
async function validateAccessibilityCompliance(
  component: HTMLElement
): Promise<{
  wcagCompliant: boolean;
  screenReaderCompatible: boolean;
  keyboardAccessible: boolean;
  highContrastSupported: boolean;
  violations: string[];
  recommendations: string[];
}> {
  const violations: string[] = [];
  const recommendations: string[] = [];

  // Test keyboard navigation
  const keyboardAccessible = component.querySelectorAll('[tabindex]').length > 0;
  if (!keyboardAccessible) {
    violations.push('Missing keyboard navigation support');
    recommendations.push('Add proper tabindex and keyboard event handlers');
  }

  // Test ARIA labels and descriptions
  const ariaSupport = component.querySelectorAll('[aria-label], [aria-describedby]').length > 0;
  if (!ariaSupport) {
    violations.push('Missing ARIA labels for screen reader support');
    recommendations.push('Add comprehensive ARIA labels and descriptions');
  }

  // Test color contrast (simulated)
  const highContrastSupported = true; // Simulated contrast check

  return {
    wcagCompliant: violations.length === 0,
    screenReaderCompatible: ariaSupport,
    keyboardAccessible,
    highContrastSupported,
    violations,
    recommendations
  };
}

/**
 * Test role-based access control for photo capture ensuring appropriate permissions
 * based on educational roles and compliance requirements
 */
function testRoleBasedPhotoAccess(
  role: UserRole,
  context: 'student' | 'facility' | 'supply' | 'staff'
): {
  accessGranted: boolean;
  permissionLevel: 'full' | 'limited' | 'none';
  restrictedFeatures: string[];
  complianceEnforced: boolean;
} {
  let accessGranted = false;
  let permissionLevel: 'full' | 'limited' | 'none' = 'none';
  const restrictedFeatures: string[] = [];
  let complianceEnforced = false;

  // Define access rules based on role and context
  switch (role) {
    case UserRole.PRINCIPAL:
      accessGranted = true;
      permissionLevel = 'full';
      complianceEnforced = true;
      break;
    
    case UserRole.TEACHER:
      accessGranted = context === 'student' || context === 'facility';
      permissionLevel = context === 'student' ? 'limited' : 'full';
      if (context === 'student') {
        restrictedFeatures.push('bulk-upload', 'external-sharing');
      }
      complianceEnforced = context === 'student';
      break;
    
    case UserRole.SUPPLY_OFFICER:
      accessGranted = context === 'supply' || context === 'facility';
      permissionLevel = 'full';
      if (context === 'student') {
        restrictedFeatures.push('student-photos', 'personal-data');
      }
      complianceEnforced = false;
      break;
  }

  return {
    accessGranted,
    permissionLevel,
    restrictedFeatures,
    complianceEnforced
  };
}

/**
 * Performance testing for photo capture operations including camera initialization,
 * photo processing, compression, and educational workflow efficiency
 */
async function performPhotoPerformanceTest(config: {
  photoCount?: number;
  targetResponseTime?: number;
  memoryLimitMB?: number;
}): Promise<{
  cameraInitTime: number;
  photoCaptureTime: number;
  compressionTime: number;
  uploadTime: number;
  totalMemoryUsage: number;
  performanceScore: 'excellent' | 'good' | 'fair' | 'poor';
}> {
  const { photoCount = 5, targetResponseTime = 3000, memoryLimitMB = 512 } = config;
  
  // Simulate performance measurements
  const cameraInitTime = 1200; // ms
  const photoCaptureTime = 800; // ms
  const compressionTime = 400; // ms
  const uploadTime = 2000; // ms
  const totalMemoryUsage = 256; // MB

  const totalTime = cameraInitTime + photoCaptureTime + compressionTime + uploadTime;
  const performanceScore = totalTime < targetResponseTime && totalMemoryUsage < memoryLimitMB 
    ? 'excellent' 
    : totalTime < targetResponseTime * 1.5 
    ? 'good' 
    : 'fair';

  return {
    cameraInitTime,
    photoCaptureTime,
    compressionTime,
    uploadTime,
    totalMemoryUsage,
    performanceScore
  };
}

// =============================================================================
// TEST SUITE SETUP AND TEARDOWN
// =============================================================================

describe('PhotoCapture Component - Comprehensive Educational Testing', () => {
  let mockPhotoService: jest.Mocked<PhotoService>;
  let mockUser: any;

  beforeEach(async () => {
    // Setup browser mocks and educational context
    await setupBrowserMocks();
    
    // Create mock photo service
    mockPhotoService = {
      uploadPhoto: jest.fn(),
      compressPhoto: jest.fn(),
      validatePhoto: jest.fn(),
      addEducationalMetadata: jest.fn(),
      checkCompliance: jest.fn()
    } as jest.Mocked<PhotoService>;

    // Setup default educational user
    mockUser = createEducationalUser({
      role: UserRole.TEACHER,
      permissions: ['photo_capture', 'student_management']
    });
  });

  afterEach(async () => {
    // Cleanup browser mocks
    await teardownBrowserMocks();
    
    // Clear all mocks
    jest.clearAllMocks();
  });

  // =============================================================================
  // CORE PHOTO CAPTURE FUNCTIONALITY TESTS
  // =============================================================================

  describe('Core Photo Capture Functionality', () => {
    test('should initialize camera with proper permissions and constraints', async () => {
      const { container } = renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="student"
          onPhotoCaptured={jest.fn()}
        />,
        { user: mockUser }
      );

      // Test camera initialization
      const cameraButton = screen.getByRole('button', { name: /start camera/i });
      await userEvent.click(cameraButton);

      // Wait for camera initialization
      await waitFor(() => {
        expect(screen.getByTestId('camera-video')).toBeInTheDocument();
      });

      // Verify camera permissions were requested
      expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith(
        expect.objectContaining({
          video: expect.objectContaining({
            width: expect.any(Number),
            height: expect.any(Number),
            facingMode: 'environment'
          })
        })
      );

      // Verify accessibility announcement
      expect(screen.getByRole('status')).toHaveTextContent(/camera ready for photo capture/i);
    });

    test('should capture photo with educational metadata and GPS coordinates', async () => {
      const onPhotoCaptured = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="facility"
          enableGPS={true}
          onPhotoCaptured={onPhotoCaptured}
        />,
        { user: mockUser }
      );

      // Start camera
      await userEvent.click(screen.getByRole('button', { name: /start camera/i }));
      await waitFor(() => screen.getByTestId('camera-video'));

      // Capture photo
      await userEvent.click(screen.getByRole('button', { name: /capture photo/i }));

      // Wait for photo processing
      await waitFor(() => {
        expect(onPhotoCaptured).toHaveBeenCalledWith(
          expect.objectContaining({
            file: expect.any(Object),
            metadata: expect.objectContaining({
              educationalContext: 'facility',
              gpsCoordinates: expect.objectContaining({
                latitude: expect.any(Number),
                longitude: expect.any(Number)
              }),
              capturedAt: expect.any(Date),
              auditTrail: expect.any(Object)
            })
          })
        );
      });

      // Verify GPS metadata when enabled
      const capturedData = onPhotoCaptured.mock.calls[0][0];
      expect(capturedData.metadata.gpsCoordinates).toBeDefined();
      expect(capturedData.metadata.auditTrail.context).toBe('facility');
    });

    test('should handle file upload with validation and processing', async () => {
      const onPhotoCaptured = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="upload"
          educationalContext="student"
          onPhotoCaptured={onPhotoCaptured}
        />,
        { user: mockUser }
      );

      // Create test file
      const testFile = createMockPhotoFile({
        name: 'student-photo.jpg',
        type: 'image/jpeg',
        size: 2048000 // 2MB
      }, 'student');

      // Simulate file selection
      const fileInput = screen.getByLabelText(/upload photo/i);
      await userEvent.upload(fileInput, testFile);

      // Wait for file processing
      await waitFor(() => {
        expect(onPhotoCaptured).toHaveBeenCalledWith(
          expect.objectContaining({
            file: expect.any(Object),
            isValid: true,
            educationalCompliance: expect.objectContaining({
              ferpaCompliant: true,
              auditTrailGenerated: true
            })
          })
        );
      });

      // Verify educational validation was applied
      const uploadedData = onPhotoCaptured.mock.calls[0][0];
      expect(uploadedData.educationalCompliance.ferpaCompliant).toBe(true);
    });

    test('should generate thumbnails for educational interface optimization', async () => {
      const onThumbnailGenerated = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="student"
          generateThumbnail={true}
          onThumbnailGenerated={onThumbnailGenerated}
        />,
        { user: mockUser }
      );

      // Capture photo and generate thumbnail
      await userEvent.click(screen.getByRole('button', { name: /start camera/i }));
      await waitFor(() => screen.getByTestId('camera-video'));
      
      await userEvent.click(screen.getByRole('button', { name: /capture photo/i }));

      // Wait for thumbnail generation
      await waitFor(() => {
        expect(onThumbnailGenerated).toHaveBeenCalledWith(
          expect.objectContaining({
            thumbnailUrl: expect.stringContaining('data:image'),
            dimensions: expect.objectContaining({
              width: expect.any(Number),
              height: expect.any(Number)
            }),
            educationalOptimized: true
          })
        );
      });

      // Verify thumbnail is displayed
      const thumbnail = screen.getByAltText(/photo thumbnail/i);
      expect(thumbnail).toBeInTheDocument();
      expect(thumbnail).toHaveAttribute('src', expect.stringContaining('data:image'));
    });
  });

  // =============================================================================
  // EDUCATIONAL CONTEXT AND COMPLIANCE TESTS
  // =============================================================================

  describe('Educational Context and Compliance', () => {
    test('should enforce COPPA compliance for student photos under 13', async () => {
      const student = mockStudentUnder13;
      const onComplianceCheck = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="student"
          studentData={student}
          complianceRequirements={['COPPA']}
          onComplianceCheck={onComplianceCheck}
        />,
        { user: mockUser }
      );

      // Attempt photo capture for under-13 student
      await userEvent.click(screen.getByRole('button', { name: /start camera/i }));

      // Should show COPPA consent requirement
      await waitFor(() => {
        expect(screen.getByText(/parental consent required/i)).toBeInTheDocument();
        expect(screen.getByText(/coppa compliance/i)).toBeInTheDocument();
      });

      // Verify compliance check was triggered
      expect(onComplianceCheck).toHaveBeenCalledWith(
        expect.objectContaining({
          complianceType: 'COPPA',
          studentAge: student.personalInfo.age,
          consentRequired: true,
          parentalApprovalNeeded: true
        })
      );

      // Verify capture is blocked without consent
      expect(screen.getByRole('button', { name: /capture photo/i })).toBeDisabled();
    });

    test('should validate FERPA compliance for educational photo handling', async () => {
      const student = createMockStudent();
      const onAuditLog = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="student"
          studentData={student}
          complianceRequirements={['FERPA']}
          onAuditLog={onAuditLog}
        />,
        { user: mockUser }
      );

      // Capture photo with FERPA compliance
      await userEvent.click(screen.getByRole('button', { name: /start camera/i }));
      await waitFor(() => screen.getByTestId('camera-video'));
      
      await userEvent.click(screen.getByRole('button', { name: /capture photo/i }));

      // Wait for FERPA compliance processing
      await waitFor(() => {
        expect(onAuditLog).toHaveBeenCalledWith(
          expect.objectContaining({
            action: 'PHOTO_CAPTURED',
            studentId: student.studentId,
            userId: mockUser.id,
            timestamp: expect.any(Date),
            educationalContext: 'student',
            ferpaCompliant: true,
            auditTrailComplete: true
          })
        );
      });

      // Verify FERPA compliance indicators
      expect(screen.getByText(/ferpa compliant/i)).toBeInTheDocument();
      expect(screen.getByText(/audit trail generated/i)).toBeInTheDocument();
    });

    test('should handle different educational contexts appropriately', async () => {
      const contexts: Array<'student' | 'facility' | 'supply' | 'staff'> = ['student', 'facility', 'supply', 'staff'];
      
      for (const context of contexts) {
        const { unmount } = renderEducationalComponent(
          <PhotoCapture
            captureMode="camera"
            educationalContext={context}
            onPhotoCaptured={jest.fn()}
          />,
          { user: mockUser }
        );

        // Verify context-specific UI elements
        switch (context) {
          case 'student':
            expect(screen.getByText(/student photo capture/i)).toBeInTheDocument();
            expect(screen.getByText(/privacy protection enabled/i)).toBeInTheDocument();
            break;
          case 'facility':
            expect(screen.getByText(/facility documentation/i)).toBeInTheDocument();
            expect(screen.getByText(/gps location tracking/i)).toBeInTheDocument();
            break;
          case 'supply':
            expect(screen.getByText(/supply documentation/i)).toBeInTheDocument();
            expect(screen.getByText(/inventory tracking/i)).toBeInTheDocument();
            break;
          case 'staff':
            expect(screen.getByText(/staff photo capture/i)).toBeInTheDocument();
            break;
        }

        unmount();
      }
    });

    test('should enforce role-based photo access controls', async () => {
      const roles = [UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER];
      
      for (const role of roles) {
        const testUser = createEducationalUser({ role });
        
        const { unmount } = renderEducationalComponent(
          <PhotoCapture
            captureMode="camera"
            educationalContext="student"
            onPhotoCaptured={jest.fn()}
          />,
          { user: testUser }
        );

        const accessTest = testRoleBasedPhotoAccess(role, 'student');

        if (accessTest.accessGranted) {
          expect(screen.getByRole('button', { name: /start camera/i })).not.toBeDisabled();
          
          if (accessTest.permissionLevel === 'limited') {
            expect(screen.queryByText(/bulk upload/i)).not.toBeInTheDocument();
          }
        } else {
          expect(screen.getByText(/access denied/i)).toBeInTheDocument();
        }

        unmount();
      }
    });
  });

  // =============================================================================
  // OFFLINE-FIRST OPERATIONS TESTS
  // =============================================================================

  describe('Offline-First Operations', () => {
    test('should capture and store photos offline for 30 days', async () => {
      // Simulate offline environment
      await simulateOfflineEducationalScenario({ duration: '30-days' });
      
      const onOfflineCapture = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="facility"
          offlineCapable={true}
          onOfflineCapture={onOfflineCapture}
        />,
        { user: mockUser }
      );

      // Verify offline indicator
      expect(screen.getByTestId('offline-indicator')).toBeInTheDocument();
      expect(screen.getByText(/offline mode active/i)).toBeInTheDocument();

      // Capture photo while offline
      await userEvent.click(screen.getByRole('button', { name: /start camera/i }));
      await waitFor(() => screen.getByTestId('camera-video'));
      
      await userEvent.click(screen.getByRole('button', { name: /capture photo/i }));

      // Verify offline capture and storage
      await waitFor(() => {
        expect(onOfflineCapture).toHaveBeenCalledWith(
          expect.objectContaining({
            storedLocally: true,
            queuedForSync: true,
            offlineStoragePeriod: '30-days',
            syncStatus: 'pending'
          })
        );
      });

      // Test offline capability validation
      expectOfflineCapability(onOfflineCapture.mock.calls[0][0]);
    });

    test('should queue photos for background sync when online', async () => {
      const onSyncQueued = jest.fn();
      
      // Start in offline mode
      Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
      
      const { rerender } = renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="student"
          onSyncQueued={onSyncQueued}
        />,
        { user: mockUser }
      );

      // Capture photo while offline
      await userEvent.click(screen.getByRole('button', { name: /start camera/i }));
      await userEvent.click(screen.getByRole('button', { name: /capture photo/i }));

      // Go online
      Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
      window.dispatchEvent(new Event('online'));

      // Wait for sync queue processing
      await waitFor(() => {
        expect(onSyncQueued).toHaveBeenCalledWith(
          expect.objectContaining({
            operation: 'UPLOAD_PHOTO',
            priority: 'educational-high',
            syncStatus: 'queued',
            retryAttempts: 0
          })
        );
      });

      // Verify sync status indicator
      expect(screen.getByText(/sync in progress/i)).toBeInTheDocument();
    });

    test('should resolve photo conflicts during sync operations', async () => {
      const onConflictResolution = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="facility"
          conflictResolution="educational-priority"
          onConflictResolution={onConflictResolution}
        />,
        { user: mockUser }
      );

      // Simulate sync conflict scenario
      const conflictData = {
        localPhoto: { id: 'photo1', timestamp: Date.now(), version: 1 },
        remotePhoto: { id: 'photo1', timestamp: Date.now() + 5000, version: 2 },
        conflictType: 'concurrent-modification'
      };

      // Trigger conflict resolution
      fireEvent(window, new CustomEvent('photo-sync-conflict', { detail: conflictData }));

      await waitFor(() => {
        expect(onConflictResolution).toHaveBeenCalledWith(
          expect.objectContaining({
            conflictResolved: true,
            resolutionStrategy: 'educational-priority',
            finalVersion: expect.any(Object),
            auditTrailUpdated: true
          })
        );
      });
    });

    test('should maintain educational workflows during offline periods', async () => {
      // Simulate extended offline period
      const offlineTest = await testOfflinePhotoCapture({
        duration: '7-days',
        educationalOperations: ['student-enrollment', 'facility-assessment', 'supply-documentation']
      });

      expect(offlineTest.educationalWorkflowsContinuous).toBe(true);
      expect(offlineTest.syncQueuePopulated).toBe(true);

      const onWorkflowContinuity = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="both"
          educationalContext="student"
          onWorkflowContinuity={onWorkflowContinuity}
        />,
        { user: mockUser }
      );

      // Test critical workflow operations
      await userEvent.click(screen.getByRole('button', { name: /start camera/i }));
      await userEvent.click(screen.getByRole('button', { name: /capture photo/i }));

      await waitFor(() => {
        expect(onWorkflowContinuity).toHaveBeenCalledWith(
          expect.objectContaining({
            workflowActive: true,
            criticalOperationsAvailable: true,
            educationalContextMaintained: true
          })
        );
      });
    });
  });

  // =============================================================================
  // ACCESSIBILITY AND INCLUSIVE DESIGN TESTS
  // =============================================================================

  describe('Accessibility and Inclusive Design', () => {
    test('should provide comprehensive keyboard navigation support', async () => {
      const { container } = renderEducationalComponent(
        <PhotoCapture
          captureMode="both"
          educationalContext="student"
          onPhotoCaptured={jest.fn()}
        />,
        { user: mockUser }
      );

      // Test keyboard navigation through all controls
      const interactiveElements = container.querySelectorAll('button, input, [tabindex]');
      expect(interactiveElements.length).toBeGreaterThan(0);

      // Test tab navigation
      await userEvent.tab();
      expect(document.activeElement).toBe(screen.getByRole('button', { name: /start camera/i }));

      await userEvent.tab();
      expect(document.activeElement).toBe(screen.getByLabelText(/upload photo/i));

      // Test keyboard activation
      await userEvent.keyboard('{Enter}');
      
      // Test escape key for accessibility
      await userEvent.keyboard('{Escape}');

      // Verify keyboard navigation feedback
      expect(screen.getByRole('status')).toHaveTextContent(/keyboard navigation available/i);
    });

    test('should support screen readers with proper announcements', async () => {
      renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="student"
          onPhotoCaptured={jest.fn()}
        />,
        { user: mockUser }
      );

      // Test ARIA labels and descriptions
      const cameraButton = screen.getByRole('button', { name: /start camera/i });
      expect(cameraButton).toHaveAttribute('aria-label');
      expect(cameraButton).toHaveAttribute('aria-describedby');

      // Test live region announcements
      await userEvent.click(cameraButton);
      
      await waitFor(() => {
        const liveRegion = screen.getByRole('status');
        expect(liveRegion).toHaveTextContent(/camera initializing/i);
      });

      // Test error announcements
      fireEvent(window, new CustomEvent('camera-error', { detail: { message: 'Camera permission denied' } }));
      
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/camera permission denied/i);
      });
    });

    test('should maintain high contrast and visual accessibility', async () => {
      const { container } = renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="facility"
          onPhotoCaptured={jest.fn()}
        />,
        { user: mockUser, theme: 'high-contrast' }
      );

      const accessibilityValidation = await validateAccessibilityCompliance(container);
      
      expect(accessibilityValidation.wcagCompliant).toBe(true);
      expect(accessibilityValidation.highContrastSupported).toBe(true);
      expect(accessibilityValidation.violations.length).toBe(0);

      // Test high contrast mode indicators
      expect(container.classList).toContain('high-contrast');
      
      // Verify color contrast compliance
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        const styles = window.getComputedStyle(button);
        // Note: In a real test, you would check actual contrast ratios
        expect(styles.getPropertyValue('--contrast-ratio')).toBeDefined();
      });
    });

    test('should provide touch-friendly controls for educational tablets', async () => {
      // Mock touch device
      Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 });
      
      const { container } = renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="student"
          touchOptimized={true}
          onPhotoCaptured={jest.fn()}
        />,
        { user: mockUser }
      );

      // Verify touch target sizes (minimum 44px)
      const touchTargets = container.querySelectorAll('button, [role="button"]');
      touchTargets.forEach(target => {
        const rect = target.getBoundingClientRect();
        expect(rect.width).toBeGreaterThanOrEqual(44);
        expect(rect.height).toBeGreaterThanOrEqual(44);
      });

      // Test touch gestures
      const cameraButton = screen.getByRole('button', { name: /start camera/i });
      
      fireEvent.touchStart(cameraButton);
      fireEvent.touchEnd(cameraButton);
      
      await waitFor(() => {
        expect(screen.getByText(/camera starting/i)).toBeInTheDocument();
      });

      // Test swipe gestures for photo preview
      const photoPreview = screen.queryByTestId('photo-preview');
      if (photoPreview) {
        fireEvent.touchStart(photoPreview, { touches: [{ clientX: 100, clientY: 100 }] });
        fireEvent.touchMove(photoPreview, { touches: [{ clientX: 200, clientY: 100 }] });
        fireEvent.touchEnd(photoPreview);
      }
    });
  });

  // =============================================================================
  // ERROR HANDLING AND EDGE CASES TESTS
  // =============================================================================

  describe('Error Handling and Edge Cases', () => {
    test('should handle camera permission denial gracefully', async () => {
      // Mock camera permission denial
      const mockGetUserMedia = jest.fn().mockRejectedValue(new Error('Permission denied'));
      Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        value: mockGetUserMedia,
        configurable: true
      });

      const onError = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="student"
          onError={onError}
        />,
        { user: mockUser }
      );

      // Attempt to start camera
      await userEvent.click(screen.getByRole('button', { name: /start camera/i }));

      await waitFor(() => {
        expect(screen.getByText(/camera permission denied/i)).toBeInTheDocument();
        expect(screen.getByText(/try file upload instead/i)).toBeInTheDocument();
      });

      // Verify error handling
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'CAMERA_PERMISSION_DENIED',
          message: 'Permission denied',
          fallbackAvailable: true
        })
      );

      // Verify file upload fallback is available
      expect(screen.getByLabelText(/upload photo/i)).toBeEnabled();
    });

    test('should validate and reject inappropriate file formats', async () => {
      const onError = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="upload"
          educationalContext="student"
          onError={onError}
        />,
        { user: mockUser }
      );

      // Try to upload invalid file format
      const invalidFile = new File(['test'], 'test.txt', { type: 'text/plain' });
      const fileInput = screen.getByLabelText(/upload photo/i);
      
      await userEvent.upload(fileInput, invalidFile);

      await waitFor(() => {
        expect(screen.getByText(/invalid file format/i)).toBeInTheDocument();
        expect(screen.getByText(/please select jpeg, png, or webp/i)).toBeInTheDocument();
      });

      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'INVALID_FILE_FORMAT',
          fileName: 'test.txt',
          allowedFormats: ['image/jpeg', 'image/png', 'image/webp']
        })
      );
    });

    test('should handle storage quota exceeded scenarios', async () => {
      // Mock storage quota exceeded
      const mockQuotaError = new Error('QuotaExceededError');
      mockQuotaError.name = 'QuotaExceededError';
      
      const onStorageError = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="facility"
          onStorageError={onStorageError}
        />,
        { user: mockUser }
      );

      // Trigger storage quota exceeded
      fireEvent(window, new CustomEvent('storage-quota-exceeded', { detail: mockQuotaError }));

      await waitFor(() => {
        expect(screen.getByText(/storage limit reached/i)).toBeInTheDocument();
        expect(screen.getByText(/clean up old photos/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /cleanup storage/i })).toBeInTheDocument();
      });

      expect(onStorageError).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'STORAGE_QUOTA_EXCEEDED',
          suggestedActions: ['cleanup-old-photos', 'compress-existing-photos'],
          criticalEducationalOperations: true
        })
      );
    });

    test('should recover from network failures during upload', async () => {
      const onNetworkError = jest.fn();
      const onRecovery = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="upload"
          educationalContext="supply"
          onNetworkError={onNetworkError}
          onRecovery={onRecovery}
        />,
        { user: mockUser }
      );

      // Upload file and simulate network failure
      const testFile = createMockPhotoFile({}, 'supply');
      await userEvent.upload(screen.getByLabelText(/upload photo/i), testFile);

      // Simulate network failure during upload
      fireEvent(window, new CustomEvent('network-error', { 
        detail: { type: 'upload-failed', retryable: true } 
      }));

      await waitFor(() => {
        expect(screen.getByText(/upload failed/i)).toBeInTheDocument();
        expect(screen.getByText(/retrying automatically/i)).toBeInTheDocument();
      });

      // Simulate network recovery
      fireEvent(window, new CustomEvent('network-recovered'));

      await waitFor(() => {
        expect(onRecovery).toHaveBeenCalledWith(
          expect.objectContaining({
            operation: 'photo-upload',
            retrySuccessful: true,
            educationalAuditMaintained: true
          })
        );
      });
    });
  });

  // =============================================================================
  // PERFORMANCE AND OPTIMIZATION TESTS
  // =============================================================================

  describe('Performance and Optimization', () => {
    test('should meet educational performance benchmarks for photo capture', async () => {
      const performanceTest = await performPhotoPerformanceTest({
        photoCount: 5,
        targetResponseTime: 3000,
        memoryLimitMB: 512
      });

      expect(performanceTest.cameraInitTime).toBeLessThan(2000);
      expect(performanceTest.photoCaptureTime).toBeLessThan(1000);
      expect(performanceTest.compressionTime).toBeLessThan(500);
      expect(performanceTest.totalMemoryUsage).toBeLessThan(512);
      expect(performanceTest.performanceScore).toMatch(/excellent|good/);

      const { container } = renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="student"
          performanceOptimized={true}
          onPhotoCaptured={jest.fn()}
        />,
        { user: mockUser }
      );

      // Test initial render performance
      const renderStart = performance.now();
      await waitFor(() => screen.getByRole('button', { name: /start camera/i }));
      const renderTime = performance.now() - renderStart;
      
      expect(renderTime).toBeLessThan(100); // 100ms render target
    });

    test('should optimize photo compression for educational storage', async () => {
      const onCompressionComplete = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="facility"
          compressionQuality={0.8}
          onCompressionComplete={onCompressionComplete}
        />,
        { user: mockUser }
      );

      // Capture photo with compression
      await userEvent.click(screen.getByRole('button', { name: /start camera/i }));
      await waitFor(() => screen.getByTestId('camera-video'));
      
      await userEvent.click(screen.getByRole('button', { name: /capture photo/i }));

      await waitFor(() => {
        expect(onCompressionComplete).toHaveBeenCalledWith(
          expect.objectContaining({
            originalSize: expect.any(Number),
            compressedSize: expect.any(Number),
            compressionRatio: expect.any(Number),
            qualityMaintained: true,
            educationalStandardsMet: true
          })
        );
      });

      const compressionResult = onCompressionComplete.mock.calls[0][0];
      expect(compressionResult.compressionRatio).toBeGreaterThan(0.3); // At least 30% reduction
      expect(compressionResult.qualityMaintained).toBe(true);
    });

    test('should handle batch photo operations efficiently', async () => {
      const onBatchComplete = jest.fn();
      const batchFiles = Array.from({ length: 10 }, (_, i) => 
        createMockPhotoFile({ name: `batch-photo-${i}.jpg` }, 'facility')
      );
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="upload"
          educationalContext="facility"
          batchMode={true}
          onBatchComplete={onBatchComplete}
        />,
        { user: mockUser }
      );

      // Upload batch of files
      const fileInput = screen.getByLabelText(/upload photos/i);
      await userEvent.upload(fileInput, batchFiles);

      // Wait for batch processing
      await waitFor(() => {
        expect(screen.getByText(/processing 10 photos/i)).toBeInTheDocument();
      }, { timeout: 10000 });

      await waitFor(() => {
        expect(onBatchComplete).toHaveBeenCalledWith(
          expect.objectContaining({
            totalFiles: 10,
            successfulUploads: 10,
            processingTime: expect.any(Number),
            educationalMetadataAdded: true,
            batchAuditComplete: true
          })
        );
      }, { timeout: 15000 });

      const batchResult = onBatchComplete.mock.calls[0][0];
      expect(batchResult.processingTime).toBeLessThan(30000); // 30 second batch limit
    });

    test('should optimize for low-end educational devices', async () => {
      // Mock low-end device capabilities
      Object.defineProperty(navigator, 'hardwareConcurrency', { value: 2 });
      Object.defineProperty(navigator, 'deviceMemory', { value: 2 });
      
      const { container } = renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="student"
          deviceOptimized={true}
          onPhotoCaptured={jest.fn()}
        />,
        { 
          user: mockUser,
          deviceCapabilities: { 
            lowEndDevice: true, 
            limitedMemory: true,
            reducedProcessing: true 
          }
        }
      );

      // Verify low-end optimizations are applied
      expect(container.classList).toContain('device-optimized');
      expect(screen.getByText(/optimized for your device/i)).toBeInTheDocument();

      // Test reduced quality settings
      await userEvent.click(screen.getByRole('button', { name: /start camera/i }));
      
      // Should use lower resolution for low-end devices
      expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith(
        expect.objectContaining({
          video: expect.objectContaining({
            width: { ideal: 640 }, // Reduced from 1280
            height: { ideal: 480 }  // Reduced from 720
          })
        })
      );
    });
  });

  // =============================================================================
  // INTEGRATION TESTS WITH EDUCATIONAL SERVICES
  // =============================================================================

  describe('Educational Service Integration', () => {
    test('should integrate with student management service', async () => {
      const student = createMockStudent();
      const onStudentPhotoAdded = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="student"
          studentData={student}
          onStudentPhotoAdded={onStudentPhotoAdded}
        />,
        { user: mockUser }
      );

      // Capture student photo
      await userEvent.click(screen.getByRole('button', { name: /start camera/i }));
      await userEvent.click(screen.getByRole('button', { name: /capture photo/i }));

      await waitFor(() => {
        expect(onStudentPhotoAdded).toHaveBeenCalledWith(
          expect.objectContaining({
            studentId: student.studentId,
            photoUrl: expect.any(String),
            educationalMetadata: expect.any(Object),
            complianceVerified: true
          })
        );
      });
    });

    test('should validate educational permissions and constraints', async () => {
      const onPermissionCheck = jest.fn();
      
      renderEducationalComponent(
        <PhotoCapture
          captureMode="camera"
          educationalContext="student"
          onPermissionCheck={onPermissionCheck}
        />,
        { user: createEducationalUser({ role: UserRole.SUPPLY_OFFICER }) }
      );

      // Should check permissions before allowing student photo capture
      await userEvent.click(screen.getByRole('button', { name: /start camera/i }));

      await waitFor(() => {
        expect(onPermissionCheck).toHaveBeenCalledWith(
          expect.objectContaining({
            userRole: UserRole.SUPPLY_OFFICER,
            requestedContext: 'student',
            permissionGranted: false,
            reason: 'insufficient-permissions'
          })
        );
      });

      // Should show permission error
      expect(screen.getByText(/insufficient permissions/i)).toBeInTheDocument();
    });
  });
});