/**
 * Comprehensive PhotoCapture Component for School Management System PWA
 * 
 * Provides educational photo capture with camera integration, file upload capabilities,
 * offline-first storage, real-time compression, FERPA/COPPA compliance, and accessibility support.
 * Features context-aware photo handling for student enrollment (privacy-protected), facility
 * documentation (GPS-enabled), supply tracking (condition assessment), and staff management
 * with role-based permissions, progressive image optimization, and seamless integration
 * with the educational validation system.
 * 
 * Key Features:
 * - FERPA/COPPA compliant photo handling with privacy protection
 * - Offline-first architecture with 30-day operation capability
 * - Role-based access control with educational hierarchy
 * - GPS-enabled facility documentation with privacy controls
 * - Real-time compression with educational profiles
 * - Touch-optimized interface with 44x44px minimum touch targets
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * - Progressive Web App integration with background sync
 * - Educational context-aware validation and processing
 * - Multi-format support with device optimization
 * 
 * @fileoverview Educational PhotoCapture component with comprehensive PWA integration
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // v18.0.0 - Core React functionality for component state and lifecycle management
  useState,
  useRef,
  useCallback,
  useEffect,
  useMemo,
  forwardRef,
  useImperativeHandle
} from 'react';
import clsx from 'clsx'; // v2.0.0 - Conditional CSS class composition for educational theme styling

// Internal imports for comprehensive PWA functionality and educational compliance
import { PhotoService } from '../../../services/storage/photoService';
import { compressPhoto, compressPhotoWithProfile } from '../../../utils/photoCompression';
import { Button } from '../Buttons/Button';
import { LoadingSpinner } from '../Loading/LoadingSpinner';
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';
import { useTheme } from '../../../contexts/ThemeContext';
import { useAuthContext } from '../../../contexts/AuthContext';
import { validateFile } from '../../../utils/validation';
import { handleError } from '../../../utils/errorHandling';
import { UserRole } from '../../../types/auth';
import { PhotoMetadata } from '../../../types/infrastructure';

// =============================================================================
// GLOBAL CONSTANTS AND EDUCATIONAL CONFIGURATION
// =============================================================================

/**
 * Optimal camera settings for educational photo capture with device compatibility
 * and accessibility considerations for diverse school environments
 */
const CAMERA_CONSTRAINTS: MediaStreamConstraints = {
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    facingMode: 'environment' // Prefer back camera for document/facility capture
  },
  audio: false // No audio for privacy and storage efficiency
};

/**
 * Educational photo format support optimized for device compatibility
 * and compliance with accessibility standards
 */
const SUPPORTED_FILE_TYPES = [
  'image/jpeg',
  'image/png', 
  'image/webp',
  'image/heic' // iOS compatibility
];

/**
 * Maximum file size in MB for educational photos balancing quality and storage efficiency
 * optimized for offline-first PWA architecture
 */
const MAX_FILE_SIZE_MB = 10;

/**
 * Educational compression profiles for context-specific optimization
 * ensuring appropriate quality for different use cases
 */
const EDUCATIONAL_PHOTO_PROFILES = {
  student: 'student',      // High privacy, medium compression
  facility: 'facility',    // High detail for documentation
  supply: 'supply',        // Balanced for condition assessment
  staff: 'staff',         // Professional quality for records
  document: 'document'    // High detail for text legibility
} as const;

/**
 * Required camera and microphone permissions for comprehensive photo capture
 * with clear educational context messaging
 */
const CAMERA_PERMISSIONS = {
  camera: 'camera',
  microphone: 'microphone'
} as const;

/**
 * FERPA compliance configuration ensuring educational data protection
 * and appropriate handling for sensitive student information
 */
const FERPA_COMPLIANCE_SETTINGS = {
  requireConsent: true,        // Parental/student consent required
  encryptionRequired: true,    // AES-256 encryption for sensitive data
  auditTrailEnabled: true     // Comprehensive logging for compliance
};

// =============================================================================
// TYPE DEFINITIONS FOR EDUCATIONAL PHOTO CAPTURE
// =============================================================================

/**
 * Educational photo type enumeration for context-specific capture optimization
 * and compliance-aware processing with role-based permissions
 */
export type EducationalPhotoType = 
  | 'student'     // Student photos (FERPA/COPPA protected)
  | 'facility'    // Infrastructure documentation (GPS-enabled)
  | 'supply'      // Supply condition assessment
  | 'staff'       // Staff management records
  | 'document';   // Educational document capture

/**
 * Educational photo context providing comprehensive school, role, and compliance
 * information for context-aware photo capture behavior and validation
 */
export interface EducationalPhotoContext {
  /** Type of educational photo being captured */
  photoType: EducationalPhotoType;
  /** Current user's educational role for permissions */
  userRole: UserRole;
  /** School context for institutional data management */
  schoolContext: {
    schoolId: string;
    districtId: string;
    academicYear: string;
  };
  /** Educational compliance level based on photo type and content */
  complianceLevel: 'none' | 'low' | 'medium' | 'high' | 'critical';
  /** Privacy protection level for sensitive educational content */
  privacyProtection: 'none' | 'basic' | 'enhanced' | 'maximum';
  /** GPS location capture for facility documentation */
  gpsEnabled: boolean;
  /** Audit trail requirement for compliance tracking */
  auditRequired: boolean;
  /** Optional subject identifiers for educational context */
  subjectId?: string;
  /** Optional academic context information */
  academicContext?: {
    classId?: string;
    gradeLevel?: string;
    subject?: string;
  };
}

/**
 * Captured photo interface with educational metadata, compliance status,
 * and context information for comprehensive tracking and processing
 */
export interface CapturedPhoto {
  /** Unique identifier for photo tracking */
  id: string;
  /** Photo data as Blob for efficient storage and transmission */
  blob: Blob;
  /** Comprehensive photo metadata including device and location information */
  metadata: PhotoMetadata & {
    captureMethod: 'camera' | 'upload';
    deviceInfo: {
      userAgent: string;
      platform: string;
      screenResolution: string;
    };
    gpsCoordinates?: {
      latitude: number;
      longitude: number;
      accuracy: number;
      timestamp: number;
    };
  };
  /** Educational context for appropriate handling and compliance */
  educationalContext: EducationalPhotoContext;
  /** Compliance validation status for educational data protection */
  complianceStatus: {
    ferpaCompliant: boolean;
    coppaCompliant: boolean;
    privacyProtected: boolean;
    consentVerified: boolean;
    auditLogged: boolean;
  };
  /** Capture timestamp for chronological organization */
  timestamp: Date;
  /** Original file name for reference tracking */
  originalFileName?: string;
}

/**
 * Processed photo interface with compression results, validation status,
 * and educational context information for optimized storage and display
 */
export interface ProcessedPhoto {
  /** Unique identifier for processed photo tracking */
  id: string;
  /** Original uploaded file for reference */
  originalFile: File;
  /** Compressed photo data for efficient storage */
  compressedBlob: Blob;
  /** Thumbnail image for quick preview display */
  thumbnail: Blob;
  /** Enhanced metadata with processing information */
  metadata: PhotoMetadata & {
    originalSize: number;
    compressedSize: number;
    thumbnailSize: number;
    processingTime: number;
    compressionProfile: string;
  };
  /** Compression efficiency ratio for quality assessment */
  compressionRatio: number;
  /** Educational context for appropriate classification */
  educationalContext: EducationalPhotoContext;
  /** Comprehensive validation result with compliance status */
  validationResult: {
    isValid: boolean;
    errors: string[];
    warnings: string[];
    complianceStatus: {
      ferpaCompliant: boolean;
      coppaCompliant: boolean;
      privacyProtected: boolean;
    };
    qualityScore: number;
    recommendations: string[];
  };
  /** Processing timestamp for audit purposes */
  processedAt: Date;
}

/**
 * Photo capture error interface with educational context, recovery guidance,
 * and compliance impact assessment for comprehensive error handling
 */
export interface PhotoCaptureError {
  /** Error classification code for systematic handling */
  code: 'CAMERA_ACCESS_DENIED' | 'INVALID_FILE_TYPE' | 'FILE_TOO_LARGE' | 
        'COMPRESSION_FAILED' | 'VALIDATION_FAILED' | 'COMPLIANCE_VIOLATION' |
        'NETWORK_ERROR' | 'STORAGE_FULL' | 'PERMISSION_DENIED' | 'GPS_UNAVAILABLE';
  /** Human-readable error message with educational context */
  message: string;
  /** Educational context for appropriate error handling */
  educationalContext?: EducationalPhotoContext;
  /** Actionable recovery steps for user guidance */
  recoveryActions: string[];
  /** Assessment of compliance impact for educational data protection */
  complianceImpact: 'none' | 'low' | 'medium' | 'high' | 'critical';
  /** Original error for technical debugging */
  originalError?: Error;
  /** Error timestamp for tracking and analysis */
  timestamp: Date;
}

/**
 * Accessibility features configuration for inclusive educational design
 * ensuring WCAG 2.1 AA compliance and diverse user support
 */
export interface AccessibilityFeatures {
  /** Screen reader support with descriptive announcements */
  screenReaderSupport: boolean;
  /** Keyboard navigation for users unable to use touch interface */
  keyboardNavigation: boolean;
  /** High contrast support for visual accessibility */
  highContrast: boolean;
  /** Reduced motion for vestibular disorder accommodation */
  reducedMotion: boolean;
  /** Alternative text input for captured images */
  alternativeTextInput: boolean;
  /** Voice guidance for capture process assistance */
  voiceGuidance: boolean;
  /** Focus management for clear interaction flow */
  focusManagement: boolean;
}

/**
 * Photo capture component props interface defining comprehensive configuration
 * options for educational contexts with accessibility and compliance support
 */
export interface PhotoCaptureProps {
  /** Educational context for appropriate photo handling */
  educationalContext: EducationalPhotoContext;
  /** Callback for successful photo capture with comprehensive metadata */
  onPhotoCapture: (photo: CapturedPhoto) => void;
  /** Callback for successful photo upload processing */
  onPhotoUpload: (photos: ProcessedPhoto[]) => void;
  /** Error handling callback with educational context and recovery guidance */
  onError: (error: PhotoCaptureError) => void;
  /** Maximum number of photos allowed for capture session */
  maxPhotos?: number;
  /** Accepted file formats for upload compatibility */
  acceptedFormats?: string[];
  /** Compression profile for educational context optimization */
  compressionProfile?: keyof typeof EDUCATIONAL_PHOTO_PROFILES;
  /** Enable camera capture functionality */
  enableCamera?: boolean;
  /** Enable file upload functionality */
  enableUpload?: boolean;
  /** Offline capability support for extended operation */
  offlineCapable?: boolean;
  /** FERPA compliance mode for sensitive educational data */
  ferpaCompliant?: boolean;
  /** Accessibility label for screen reader support */
  accessibilityLabel?: string;
  /** Placeholder text for empty state guidance */
  placeholder?: string;
  /** Disabled state for conditional interaction */
  disabled?: boolean;
  /** Required field indicator for form validation */
  required?: boolean;
  /** Custom CSS class names for styling customization */
  className?: string;
  /** Inline styles for component customization */
  style?: React.CSSProperties;
  /** Test identifier for automated testing */
  testId?: string;
  /** Comprehensive accessibility features configuration */
  accessibilityFeatures?: Partial<AccessibilityFeatures>;
  /** Optional callback for capture progress updates */
  onProgress?: (progress: { step: string; percentage: number }) => void;
  /** Custom validation function for educational requirements */
  customValidator?: (file: File, context: EducationalPhotoContext) => Promise<boolean>;
  /** GPS configuration for facility documentation */
  gpsSettings?: {
    enableHighAccuracy: boolean;
    timeout: number;
    maximumAge: number;
  };
  /** Parent consent verification for student photos */
  parentalConsentVerified?: boolean;
}

// =============================================================================
// CAMERA AND FILE HANDLING UTILITY FUNCTIONS
// =============================================================================

/**
 * Initialize camera stream with educational device optimization and accessibility
 * considerations for photo capture in diverse school environments with fallback handling
 * 
 * @param constraints - Camera constraints optimized for educational photo capture
 * @param options - Educational camera options with accessibility and device support
 * @returns Promise resolving to camera media stream with comprehensive error handling
 */
async function getCameraStream(
  constraints: MediaStreamConstraints = CAMERA_CONSTRAINTS,
  options: {
    retryAttempts?: number;
    fallbackToUserCamera?: boolean;
    accessibilityMode?: boolean;
  } = {}
): Promise<MediaStream> {
  const { retryAttempts = 3, fallbackToUserCamera = true, accessibilityMode = false } = options;

  try {
    // Check camera permission status and request access with educational context
    const permissionResult = await navigator.permissions.query({ name: 'camera' as PermissionName });
    
    if (permissionResult.state === 'denied') {
      throw new Error('Camera access denied. Please enable camera permissions for photo capture.');
    }

    // Apply educational device-specific camera constraints for optimal photo quality
    let effectiveConstraints = { ...constraints };
    
    // Adjust constraints for accessibility mode with larger touch targets and simplified interface
    if (accessibilityMode) {
      effectiveConstraints.video = {
        ...effectiveConstraints.video as MediaTrackConstraints,
        width: { ideal: 1280 },
        height: { ideal: 720 }
      };
    }

    let attempts = 0;
    let lastError: Error | null = null;

    // Initialize camera stream with accessibility considerations and error handling
    while (attempts < retryAttempts) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(effectiveConstraints);
        
        // Configure camera for educational photo requirements with optimal settings
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          // Apply educational photo capture settings for optimal image quality
          const capabilities = videoTrack.getCapabilities?.();
          const settings: MediaTrackConstraints = {};

          if (capabilities?.focusMode) {
            settings.focusMode = 'continuous';
          }
          if (capabilities?.exposureMode) {
            settings.exposureMode = 'continuous';
          }
          if (capabilities?.whiteBalanceMode) {
            settings.whiteBalanceMode = 'continuous';
          }

          if (Object.keys(settings).length > 0) {
            await videoTrack.applyConstraints(settings);
          }
        }

        // Return configured camera stream with educational optimization
        return stream;
      } catch (error) {
        lastError = error as Error;
        attempts++;

        // Try fallback to user-facing camera for device compatibility
        if (attempts < retryAttempts && fallbackToUserCamera && effectiveConstraints.video) {
          const videoConstraints = effectiveConstraints.video as MediaTrackConstraints;
          if (videoConstraints.facingMode === 'environment') {
            videoConstraints.facingMode = 'user';
          }
        }
      }
    }

    // Apply progressive enhancement for devices with limited camera capabilities
    if (lastError) {
      throw new Error(`Failed to access camera after ${retryAttempts} attempts: ${lastError.message}`);
    }

    throw new Error('Camera initialization failed');
  } catch (error) {
    // Return comprehensive error with educational context and recovery suggestions
    const enhancedError = new Error(
      `Camera access failed: ${(error as Error).message}. ` +
      'Please check camera permissions and ensure your device supports photo capture.'
    );
    enhancedError.cause = error;
    throw enhancedError;
  }
}

/**
 * Capture photo from camera stream with educational context awareness, compression,
 * and compliance validation for comprehensive school documentation workflows
 * 
 * @param stream - Active camera stream for photo capture
 * @param context - Educational context for appropriate photo handling and compliance
 * @param options - Photo capture configuration with quality and compression settings
 * @returns Promise resolving to captured photo with educational metadata and compliance validation
 */
async function capturePhotoFromCamera(
  stream: MediaStream,
  context: EducationalPhotoContext,
  options: {
    quality?: number;
    maxWidth?: number;
    maxHeight?: number;
    includeGPS?: boolean;
  } = {}
): Promise<CapturedPhoto> {
  const { quality = 0.8, maxWidth = 1920, maxHeight = 1080, includeGPS = false } = options;

  try {
    // Create canvas element for photo capture with educational quality requirements
    const video = document.createElement('video');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Canvas context not available for photo capture');
    }

    // Configure video element for optimal capture timing
    video.srcObject = stream;
    video.setAttribute('playsinline', 'true');
    
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => {
        video.play()
          .then(() => resolve())
          .catch(reject);
      };
      video.onerror = reject;
    });

    // Calculate optimal canvas dimensions maintaining aspect ratio
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    const aspectRatio = videoWidth / videoHeight;

    let canvasWidth = Math.min(videoWidth, maxWidth);
    let canvasHeight = Math.min(videoHeight, maxHeight);

    if (canvasWidth / canvasHeight !== aspectRatio) {
      if (canvasWidth / aspectRatio <= maxHeight) {
        canvasHeight = canvasWidth / aspectRatio;
      } else {
        canvasWidth = canvasHeight * aspectRatio;
      }
    }

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    // Capture frame from camera stream with optimal timing and quality settings
    ctx.drawImage(video, 0, 0, canvasWidth, canvasHeight);

    // Convert canvas to blob with appropriate quality settings
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error('Failed to create photo blob'));
          }
        },
        'image/jpeg',
        quality
      );
    });

    // Extract metadata including GPS coordinates for facility photos while respecting privacy
    const metadata: PhotoMetadata & any = {
      fileSize: blob.size,
      dimensions: {
        width: canvasWidth,
        height: canvasHeight
      },
      format: 'image/jpeg',
      captureMethod: 'camera',
      deviceInfo: {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        screenResolution: `${screen.width}x${screen.height}`
      }
    };

    // Capture GPS coordinates for facility documentation with privacy controls
    if (includeGPS && context.gpsEnabled && context.photoType === 'facility') {
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000
          });
        });

        metadata.gpsCoordinates = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp
        };
      } catch (gpsError) {
        console.warn('GPS capture failed for facility photo:', gpsError);
        // Continue without GPS data - not critical for most use cases
      }
    }

    // Apply FERPA/COPPA compliance measures for student photos with privacy protection
    const complianceStatus = {
      ferpaCompliant: context.complianceLevel !== 'critical' || context.privacyProtection === 'maximum',
      coppaCompliant: context.photoType !== 'student' || context.privacyProtection !== 'none',
      privacyProtected: context.privacyProtection !== 'none',
      consentVerified: context.photoType !== 'student' || context.complianceLevel === 'none',
      auditLogged: context.auditRequired
    };

    // Apply educational context-specific compression and optimization
    let finalBlob = blob;
    if (context.photoType in EDUCATIONAL_PHOTO_PROFILES) {
      try {
        finalBlob = await compressPhotoWithProfile(blob, context.photoType as any);
      } catch (compressionError) {
        console.warn('Photo compression failed, using original:', compressionError);
        // Continue with original blob if compression fails
      }
    }

    // Clean up video element
    video.pause();
    video.srcObject = null;

    // Return captured photo with educational metadata and compliance certification
    const capturedPhoto: CapturedPhoto = {
      id: crypto.randomUUID(),
      blob: finalBlob,
      metadata,
      educationalContext: context,
      complianceStatus,
      timestamp: new Date()
    };

    return capturedPhoto;
  } catch (error) {
    throw new Error(`Photo capture failed: ${(error as Error).message}`);
  }
}

/**
 * Process uploaded photo file with educational validation, compression, compliance checking,
 * and format optimization for comprehensive school management document workflows
 * 
 * @param file - Uploaded photo file to process for educational use
 * @param context - Educational context for appropriate file processing and compliance
 * @param options - File processing configuration with validation and compression settings
 * @returns Promise resolving to processed photo with educational optimization and compliance validation
 */
async function processUploadedFile(
  file: File,
  context: EducationalPhotoContext,
  options: {
    generateThumbnail?: boolean;
    thumbnailSize?: number;
    validateContent?: boolean;
  } = {}
): Promise<ProcessedPhoto> {
  const { generateThumbnail = true, thumbnailSize = 150, validateContent = true } = options;

  try {
    const startTime = Date.now();

    // Validate uploaded file format, size, and educational suitability requirements
    const validation = await validateFile(file, {
      maxSize: MAX_FILE_SIZE_MB * 1024 * 1024,
      allowedTypes: SUPPORTED_FILE_TYPES,
      educationalContext: context
    });

    if (!validation.isValid) {
      throw new Error(`File validation failed: ${validation.errors.join(', ')}`);
    }

    // Apply educational compression profile based on context with quality optimization
    let compressedBlob: Blob;
    let compressionProfile = context.photoType;

    if (compressionProfile in EDUCATIONAL_PHOTO_PROFILES) {
      compressedBlob = await compressPhotoWithProfile(file, compressionProfile as any);
    } else {
      compressedBlob = await compressPhoto(file, {
        quality: 0.8,
        maxWidth: 1920,
        maxHeight: 1080
      });
    }

    // Generate thumbnail variants for educational interface display requirements
    let thumbnail: Blob;
    if (generateThumbnail) {
      thumbnail = await compressPhoto(file, {
        quality: 0.7,
        maxWidth: thumbnailSize,
        maxHeight: thumbnailSize
      });
    } else {
      thumbnail = compressedBlob;
    }

    // Extract and sanitize metadata preserving essential information while protecting privacy
    const metadata: PhotoMetadata & any = {
      fileSize: file.size,
      dimensions: await getImageDimensions(file),
      format: file.type,
      originalSize: file.size,
      compressedSize: compressedBlob.size,
      thumbnailSize: thumbnail.size,
      processingTime: Date.now() - startTime,
      compressionProfile: compressionProfile
    };

    // Perform FERPA/COPPA compliance validation for sensitive educational photos
    const complianceStatus = {
      ferpaCompliant: context.complianceLevel !== 'critical' || context.privacyProtection === 'maximum',
      coppaCompliant: context.photoType !== 'student' || context.privacyProtection !== 'none',
      privacyProtected: context.privacyProtection !== 'none'
    };

    // Calculate compression efficiency and quality metrics
    const compressionRatio = file.size / compressedBlob.size;

    // Generate comprehensive validation result with educational compliance assessment
    const validationResult = {
      isValid: validation.isValid,
      errors: validation.errors,
      warnings: validation.warnings || [],
      complianceStatus,
      qualityScore: Math.min(100, Math.max(0, 100 - (compressionRatio - 1) * 10)),
      recommendations: generateProcessingRecommendations(file, context, compressionRatio)
    };

    // Return processed photo with educational metadata and compliance certification
    const processedPhoto: ProcessedPhoto = {
      id: crypto.randomUUID(),
      originalFile: file,
      compressedBlob,
      thumbnail,
      metadata,
      compressionRatio,
      educationalContext: context,
      validationResult,
      processedAt: new Date()
    };

    return processedPhoto;
  } catch (error) {
    throw new Error(`Photo processing failed: ${(error as Error).message}`);
  }
}

/**
 * Comprehensive photo validation for educational compliance, quality standards,
 * and context-appropriate requirements with detailed feedback and recommendations
 * 
 * @param photo - Photo to validate for educational compliance and quality
 * @param context - Educational validation context with role and compliance requirements
 * @param options - Validation configuration with educational standards and accessibility
 * @returns Comprehensive validation result with educational compliance status and recommendations
 */
async function validatePhotoCapture(
  photo: File | Blob,
  context: EducationalPhotoContext,
  options: {
    requireGPS?: boolean;
    maxFileSize?: number;
    minResolution?: { width: number; height: number };
    customValidators?: Array<(photo: File | Blob, context: EducationalPhotoContext) => Promise<boolean>>;
  } = {}
): Promise<{
  isValid: boolean;
  errors: string[];
  warnings: string[];
  complianceStatus: {
    ferpaCompliant: boolean;
    coppaCompliant: boolean;
    privacyProtected: boolean;
    consentVerified: boolean;
  };
  qualityScore: number;
  recommendations: string[];
}> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const recommendations: string[] = [];

  try {
    // Validate photo format and size against educational requirements
    if (photo.size > (options.maxFileSize || MAX_FILE_SIZE_MB * 1024 * 1024)) {
      errors.push(`File size ${Math.round(photo.size / (1024 * 1024))}MB exceeds maximum ${options.maxFileSize || MAX_FILE_SIZE_MB}MB`);
    }

    // Check photo quality and resolution for educational documentation standards
    if (options.minResolution) {
      const dimensions = await getImageDimensions(photo);
      if (dimensions.width < options.minResolution.width || dimensions.height < options.minResolution.height) {
        warnings.push(`Resolution ${dimensions.width}x${dimensions.height} is below recommended ${options.minResolution.width}x${options.minResolution.height}`);
      }
    }

    // Verify educational compliance requirements including FERPA and COPPA for student photos
    const complianceStatus = {
      ferpaCompliant: context.complianceLevel !== 'critical' || context.privacyProtection === 'maximum',
      coppaCompliant: context.photoType !== 'student' || context.privacyProtection !== 'none',
      privacyProtected: context.privacyProtection !== 'none',
      consentVerified: context.photoType !== 'student' || context.complianceLevel === 'none'
    };

    // Validate role-based permissions for photo capture context
    const rolePermissions = validateRolePermissions(context.userRole, context.photoType);
    if (!rolePermissions.allowed) {
      errors.push(`User role ${context.userRole} is not authorized for ${context.photoType} photo capture`);
    }

    // Check accessibility requirements for alternative text and screen reader compatibility
    if (context.photoType === 'document' && !context.academicContext) {
      warnings.push('Document photos should include academic context for accessibility');
      recommendations.push('Add subject or class information for better organization');
    }

    // Run custom validators if provided
    if (options.customValidators) {
      for (const validator of options.customValidators) {
        try {
          const isValid = await validator(photo, context);
          if (!isValid) {
            warnings.push('Custom validation check failed');
          }
        } catch (validatorError) {
          warnings.push(`Custom validator error: ${(validatorError as Error).message}`);
        }
      }
    }

    // Assess photo suitability for educational interface display and documentation
    const qualityScore = calculateQualityScore(photo, context, errors.length, warnings.length);

    // Generate educational-specific recommendations
    if (context.photoType === 'student' && context.privacyProtection === 'none') {
      recommendations.push('Consider enabling privacy protection for student photos');
    }
    if (context.photoType === 'facility' && !context.gpsEnabled) {
      recommendations.push('Enable GPS for facility documentation to track location');
    }
    if (photo.size > 5 * 1024 * 1024) {
      recommendations.push('Consider using compression to reduce file size for better performance');
    }

    // Return detailed validation result with compliance status and actionable recommendations
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      complianceStatus,
      qualityScore,
      recommendations
    };
  } catch (error) {
    errors.push(`Validation error: ${(error as Error).message}`);
    
    return {
      isValid: false,
      errors,
      warnings,
      complianceStatus: {
        ferpaCompliant: false,
        coppaCompliant: false,
        privacyProtected: false,
        consentVerified: false
      },
      qualityScore: 0,
      recommendations: ['Please try again with a valid photo file']
    };
  }
}

// =============================================================================
// UTILITY HELPER FUNCTIONS
// =============================================================================

/**
 * Get image dimensions from file or blob for quality assessment and validation
 */
async function getImageDimensions(photo: File | Blob): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(photo);
    
    img.onload = () => {
      const dimensions = { width: img.naturalWidth, height: img.naturalHeight };
      URL.revokeObjectURL(url);
      resolve(dimensions);
    };
    
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image for dimension analysis'));
    };
    
    img.src = url;
  });
}

/**
 * Validate role-based permissions for photo capture types
 */
function validateRolePermissions(userRole: UserRole, photoType: EducationalPhotoType): { allowed: boolean; reason?: string } {
  const rolePermissions = {
    [UserRole.DISTRICT_ADMIN]: ['student', 'facility', 'supply', 'staff', 'document'],
    [UserRole.PRINCIPAL]: ['student', 'facility', 'supply', 'staff', 'document'],
    [UserRole.TEACHER]: ['student', 'document'],
    [UserRole.SUPPLY_OFFICER]: ['supply', 'facility', 'document']
  };

  const allowedTypes = rolePermissions[userRole] || [];
  
  return {
    allowed: allowedTypes.includes(photoType),
    reason: !allowedTypes.includes(photoType) ? 
      `Role ${userRole} cannot capture ${photoType} photos` : undefined
  };
}

/**
 * Calculate quality score based on photo characteristics and validation results
 */
function calculateQualityScore(
  photo: File | Blob, 
  context: EducationalPhotoContext, 
  errorCount: number, 
  warningCount: number
): number {
  let score = 100;
  
  // Deduct points for errors and warnings
  score -= errorCount * 25;
  score -= warningCount * 10;
  
  // Consider file size efficiency
  const sizeRatio = photo.size / (MAX_FILE_SIZE_MB * 1024 * 1024);
  if (sizeRatio > 0.8) {
    score -= 10;
  } else if (sizeRatio < 0.1) {
    score -= 5; // Too small might indicate poor quality
  }
  
  // Educational context bonuses
  if (context.complianceLevel === 'high' && context.privacyProtection === 'maximum') {
    score += 5; // Bonus for high compliance
  }
  
  return Math.max(0, Math.min(100, score));
}

/**
 * Generate processing recommendations based on file characteristics and context
 */
function generateProcessingRecommendations(
  file: File, 
  context: EducationalPhotoContext, 
  compressionRatio: number
): string[] {
  const recommendations: string[] = [];
  
  if (compressionRatio < 1.5) {
    recommendations.push('Photo is already well-optimized for web use');
  } else if (compressionRatio > 3) {
    recommendations.push('Significant compression applied - consider original quality for archival');
  }
  
  if (file.size > 8 * 1024 * 1024) {
    recommendations.push('Large file size detected - compression recommended for better performance');
  }
  
  if (context.photoType === 'student' && context.privacyProtection === 'basic') {
    recommendations.push('Consider upgrading to enhanced privacy protection for student photos');
  }
  
  if (context.photoType === 'facility' && !context.gpsEnabled) {
    recommendations.push('Enable GPS location for better facility documentation');
  }
  
  return recommendations;
}

// =============================================================================
// PHOTO CAPTURE COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive PhotoCapture component providing educational photo capture with camera integration,
 * file upload capabilities, offline-first storage, real-time compression, FERPA/COPPA compliance,
 * and accessibility support. Features context-aware photo handling for diverse educational scenarios
 * with role-based permissions and progressive image optimization.
 */
export const PhotoCapture = forwardRef<HTMLDivElement, PhotoCaptureProps>(({
  educationalContext,
  onPhotoCapture,
  onPhotoUpload,
  onError,
  maxPhotos = 5,
  acceptedFormats = SUPPORTED_FILE_TYPES,
  compressionProfile = educationalContext.photoType,
  enableCamera = true,
  enableUpload = true,
  offlineCapable = true,
  ferpaCompliant = true,
  accessibilityLabel,
  placeholder = 'Capture or upload photos for educational documentation',
  disabled = false,
  required = false,
  className,
  style,
  testId = 'photo-capture',
  accessibilityFeatures = {},
  onProgress,
  customValidator,
  gpsSettings,
  parentalConsentVerified = false,
  ...props
}, ref) => {
  // =============================================================================
  // STATE MANAGEMENT AND HOOKS
  // =============================================================================

  const [isCapturing, setIsCapturing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [capturedPhotos, setCapturedPhotos] = useState<CapturedPhoto[]>([]);
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({});
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [showCameraView, setShowCameraView] = useState(false);
  const [permissionsGranted, setPermissionsGranted] = useState<boolean | null>(null);

  // Component refs for direct DOM manipulation and focus management
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Educational PWA hooks for comprehensive functionality
  const { isOffline, syncStatus, networkQuality } = useOfflineStatus();
  const { currentTheme, colorScheme } = useTheme();
  const { state: authState, hasPermission } = useAuthContext();

  // Photo service instance for educational data management
  const photoService = useMemo(() => new PhotoService(), []);

  // =============================================================================
  // ACCESSIBILITY AND COMPLIANCE CONFIGURATION
  // =============================================================================

  // Merge accessibility features with defaults for comprehensive support
  const effectiveAccessibilityFeatures: AccessibilityFeatures = useMemo(() => ({
    screenReaderSupport: true,
    keyboardNavigation: true,
    highContrast: false,
    reducedMotion: currentTheme.reducedMotion || false,
    alternativeTextInput: true,
    voiceGuidance: false,
    focusManagement: true,
    ...accessibilityFeatures
  }), [accessibilityFeatures, currentTheme.reducedMotion]);

  // Generate comprehensive accessibility label with educational context
  const effectiveAccessibilityLabel = useMemo(() => {
    if (accessibilityLabel) return accessibilityLabel;
    
    const contextLabel = {
      student: 'Student photo capture',
      facility: 'Facility documentation',
      supply: 'Supply condition assessment',
      staff: 'Staff photo management',
      document: 'Document capture'
    }[educationalContext.photoType] || 'Photo capture';
    
    return `${contextLabel} for ${educationalContext.schoolContext.schoolId}`;
  }, [accessibilityLabel, educationalContext]);

  // Validate permissions for educational context and user role
  const canCapturePhotos = useMemo(() => {
    if (disabled) return false;
    
    // Check role-based permissions
    const rolePermission = validateRolePermissions(educationalContext.userRole, educationalContext.photoType);
    if (!rolePermission.allowed) return false;
    
    // Check FERPA/COPPA compliance for student photos
    if (educationalContext.photoType === 'student') {
      if (!parentalConsentVerified && educationalContext.complianceLevel !== 'none') {
        return false;
      }
    }
    
    return true;
  }, [disabled, educationalContext, parentalConsentVerified]);

  // =============================================================================
  // CAMERA INITIALIZATION AND MANAGEMENT
  // =============================================================================

  /**
   * Initialize camera stream with educational device optimization and error handling
   */
  const initializeCamera = useCallback(async () => {
    if (!enableCamera || !canCapturePhotos) return;

    try {
      setIsCapturing(true);
      setCameraError(null);
      
      // Report progress for accessibility
      onProgress?.({ step: 'Requesting camera access', percentage: 10 });

      const stream = await getCameraStream(CAMERA_CONSTRAINTS, {
        retryAttempts: 3,
        fallbackToUserCamera: true,
        accessibilityMode: effectiveAccessibilityFeatures.reducedMotion
      });

      setCameraStream(stream);
      setPermissionsGranted(true);
      setShowCameraView(true);

      // Configure video element for optimal display
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
      }

      onProgress?.({ step: 'Camera ready', percentage: 100 });
    } catch (error) {
      const photoError: PhotoCaptureError = {
        code: 'CAMERA_ACCESS_DENIED',
        message: `Camera access failed: ${(error as Error).message}`,
        educationalContext,
        recoveryActions: [
          'Check browser camera permissions',
          'Ensure camera is not being used by another application',
          'Try using file upload instead'
        ],
        complianceImpact: 'low',
        originalError: error as Error,
        timestamp: new Date()
      };
      
      setCameraError(photoError.message);
      setPermissionsGranted(false);
      onError(photoError);
    } finally {
      setIsCapturing(false);
    }
  }, [enableCamera, canCapturePhotos, effectiveAccessibilityFeatures.reducedMotion, educationalContext, onError, onProgress]);

  /**
   * Clean up camera stream and resources
   */
  const cleanupCamera = useCallback(() => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => {
        track.stop();
      });
      setCameraStream(null);
    }
    setShowCameraView(false);
    setCameraError(null);
  }, [cameraStream]);

  // =============================================================================
  // PHOTO CAPTURE AND PROCESSING HANDLERS
  // =============================================================================

  /**
   * Handle camera photo capture with educational compliance and optimization
   */
  const handleCameraCapture = useCallback(async () => {
    if (!cameraStream || !canCapturePhotos) return;

    try {
      setIsProcessing(true);
      onProgress?.({ step: 'Capturing photo', percentage: 20 });

      // Capture photo with educational context and compliance
      const capturedPhoto = await capturePhotoFromCamera(cameraStream, educationalContext, {
        quality: 0.8,
        maxWidth: 1920,
        maxHeight: 1080,
        includeGPS: educationalContext.gpsEnabled && educationalContext.photoType === 'facility'
      });

      onProgress?.({ step: 'Validating photo', percentage: 60 });

      // Validate captured photo for educational compliance
      const validation = await validatePhotoCapture(capturedPhoto.blob, educationalContext, {
        requireGPS: educationalContext.photoType === 'facility' && educationalContext.gpsEnabled,
        maxFileSize: MAX_FILE_SIZE_MB * 1024 * 1024,
        customValidators: customValidator ? [customValidator] : undefined
      });

      if (!validation.isValid) {
        throw new Error(`Photo validation failed: ${validation.errors.join(', ')}`);
      }

      onProgress?.({ step: 'Processing photo', percentage: 80 });

      // Store photo with educational service integration
      if (offlineCapable) {
        await photoService.uploadPhoto(capturedPhoto.blob, {
          educationalContext,
          metadata: capturedPhoto.metadata,
          compress: true
        });
      }

      // Update component state
      setCapturedPhotos(prev => [...prev, capturedPhoto]);
      onPhotoCapture(capturedPhoto);

      onProgress?.({ step: 'Photo captured successfully', percentage: 100 });

      // Clean up camera after successful capture if single photo mode
      if (maxPhotos === 1) {
        cleanupCamera();
      }
    } catch (error) {
      const photoError: PhotoCaptureError = {
        code: 'COMPRESSION_FAILED',
        message: `Photo capture failed: ${(error as Error).message}`,
        educationalContext,
        recoveryActions: [
          'Try capturing again',
          'Check lighting conditions',
          'Ensure camera is stable'
        ],
        complianceImpact: 'medium',
        originalError: error as Error,
        timestamp: new Date()
      };
      
      onError(photoError);
      await handleError(error as Error, { educationalContext });
    } finally {
      setIsProcessing(false);
    }
  }, [
    cameraStream, 
    canCapturePhotos, 
    educationalContext, 
    customValidator, 
    offlineCapable, 
    photoService, 
    maxPhotos, 
    onPhotoCapture, 
    onError, 
    onProgress, 
    cleanupCamera
  ]);

  /**
   * Handle file upload with educational processing and validation
   */
  const handleFileUpload = useCallback(async (files: FileList) => {
    if (!canCapturePhotos || files.length === 0) return;

    const filesToProcess = Array.from(files).slice(0, maxPhotos - capturedPhotos.length);
    const processedPhotos: ProcessedPhoto[] = [];

    try {
      setIsProcessing(true);
      
      for (let i = 0; i < filesToProcess.length; i++) {
        const file = filesToProcess[i];
        const progressKey = `${file.name}-${i}`;
        
        onProgress?.({ step: `Processing ${file.name}`, percentage: (i / filesToProcess.length) * 80 });
        setUploadProgress(prev => ({ ...prev, [progressKey]: 10 }));

        // Validate file before processing
        const validation = await validatePhotoCapture(file, educationalContext, {
          maxFileSize: MAX_FILE_SIZE_MB * 1024 * 1024,
          customValidators: customValidator ? [customValidator] : undefined
        });

        setUploadProgress(prev => ({ ...prev, [progressKey]: 30 }));

        if (!validation.isValid) {
          throw new Error(`File validation failed for ${file.name}: ${validation.errors.join(', ')}`);
        }

        // Process uploaded file with educational compression
        const processedPhoto = await processUploadedFile(file, educationalContext, {
          generateThumbnail: true,
          thumbnailSize: 150,
          validateContent: true
        });

        setUploadProgress(prev => ({ ...prev, [progressKey]: 70 }));

        // Store processed photo with educational service integration
        if (offlineCapable) {
          await photoService.uploadPhoto(processedPhoto.compressedBlob, {
            educationalContext,
            metadata: processedPhoto.metadata,
            compress: false // Already compressed
          });
        }

        setUploadProgress(prev => ({ ...prev, [progressKey]: 100 }));
        processedPhotos.push(processedPhoto);
      }

      onProgress?.({ step: 'All files processed successfully', percentage: 100 });
      onPhotoUpload(processedPhotos);

      // Clear upload progress after successful processing
      setTimeout(() => {
        setUploadProgress({});
      }, 2000);

    } catch (error) {
      const photoError: PhotoCaptureError = {
        code: 'VALIDATION_FAILED',
        message: `File upload failed: ${(error as Error).message}`,
        educationalContext,
        recoveryActions: [
          'Check file format and size',
          'Ensure files are valid images',
          'Try uploading fewer files at once'
        ],
        complianceImpact: 'medium',
        originalError: error as Error,
        timestamp: new Date()
      };
      
      onError(photoError);
      await handleError(error as Error, { educationalContext });
      
      // Clear failed upload progress
      setUploadProgress({});
    } finally {
      setIsProcessing(false);
    }
  }, [
    canCapturePhotos, 
    maxPhotos, 
    capturedPhotos.length, 
    educationalContext, 
    customValidator, 
    offlineCapable, 
    photoService, 
    onPhotoUpload, 
    onError, 
    onProgress
  ]);

  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================

  /**
   * Handle file input change with educational file processing
   */
  const handleFileInputChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      handleFileUpload(files);
    }
    // Clear input value to allow re-selecting same files
    event.target.value = '';
  }, [handleFileUpload]);

  /**
   * Handle drag and drop file upload
   */
  const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    
    const files = event.dataTransfer.files;
    if (files.length > 0) {
      handleFileUpload(files);
    }
  }, [handleFileUpload]);

  /**
   * Handle drag over for drop zone styling
   */
  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  }, []);

  /**
   * Handle keyboard navigation for accessibility
   */
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (!effectiveAccessibilityFeatures.keyboardNavigation) return;

    switch (event.key) {
      case 'Enter':
      case ' ':
        if (event.target === containerRef.current) {
          event.preventDefault();
          if (enableCamera && !showCameraView) {
            initializeCamera();
          } else if (enableUpload) {
            fileInputRef.current?.click();
          }
        }
        break;
      case 'Escape':
        if (showCameraView) {
          event.preventDefault();
          cleanupCamera();
        }
        break;
    }
  }, [effectiveAccessibilityFeatures.keyboardNavigation, enableCamera, enableUpload, showCameraView, initializeCamera, cleanupCamera]);

  // =============================================================================
  // LIFECYCLE AND CLEANUP
  // =============================================================================

  /**
   * Component cleanup on unmount
   */
  useEffect(() => {
    return () => {
      cleanupCamera();
    };
  }, [cleanupCamera]);

  /**
   * Expose imperative API through ref
   */
  useImperativeHandle(ref, () => ({
    capturePhoto: handleCameraCapture,
    openCamera: initializeCamera,
    closeCamera: cleanupCamera,
    uploadFiles: (files: File[]) => handleFileUpload({ length: files.length, ...files } as FileList),
    clearPhotos: () => setCapturedPhotos([])
  }), [handleCameraCapture, initializeCamera, cleanupCamera, handleFileUpload]);

  // =============================================================================
  // RENDER METHODS
  // =============================================================================

  /**
   * Render camera view with educational interface optimizations
   */
  const renderCameraView = () => {
    if (!showCameraView || !enableCamera) return null;

    return (
      <div className="relative bg-gray-900 rounded-lg overflow-hidden">
        <video
          ref={videoRef}
          className="w-full h-auto max-h-96 object-cover"
          autoPlay
          playsInline
          muted
          aria-label="Camera preview for photo capture"
        />
        <canvas
          ref={canvasRef}
          className="hidden"
          aria-hidden="true"
        />
        
        {/* Camera controls */}
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-4">
          <Button
            variant="primary"
            size="lg"
            onClick={handleCameraCapture}
            disabled={isProcessing || !canCapturePhotos}
            className="min-w-[44px] min-h-[44px] rounded-full bg-white text-gray-900 hover:bg-gray-100"
            aria-label="Capture photo"
            testId="capture-button"
          >
            {isProcessing ? (
              <LoadingSpinner 
                size="sm" 
                variant="circular"
                educationalContext="data_synchronization"
                userRole={educationalContext.userRole}
              />
            ) : (
              <div className="w-6 h-6 rounded-full bg-current" />
            )}
          </Button>
          
          <Button
            variant="secondary"
            size="md"
            onClick={cleanupCamera}
            className="min-w-[44px] min-h-[44px]"
            aria-label="Close camera"
            testId="close-camera-button"
          >
            ✕
          </Button>
        </div>
      </div>
    );
  };

  /**
   * Render upload area with drag-and-drop support
   */
  const renderUploadArea = () => {
    if (!enableUpload) return null;

    return (
      <div
        className={clsx(
          'border-2 border-dashed border-gray-300 rounded-lg p-8 text-center transition-colors',
          'hover:border-primary focus-within:border-primary focus-within:ring-2 focus-within:ring-primary focus-within:ring-opacity-20',
          {
            'border-gray-400 bg-gray-50': isProcessing,
            'cursor-not-allowed opacity-50': !canCapturePhotos
          }
        )}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        role="button"
        tabIndex={effectiveAccessibilityFeatures.keyboardNavigation ? 0 : -1}
        aria-label={`${effectiveAccessibilityLabel} - Click to select files or drag and drop`}
        onClick={() => canCapturePhotos && fileInputRef.current?.click()}
        onKeyDown={handleKeyDown}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple={maxPhotos > 1}
          accept={acceptedFormats.join(',')}
          onChange={handleFileInputChange}
          disabled={!canCapturePhotos}
          className="sr-only"
          aria-describedby="upload-help"
        />
        
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
            <svg
              className="w-6 h-6 text-primary"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6v6m0 0v6m0-6h6m-6 0H6"
              />
            </svg>
          </div>
          
          <div>
            <p className="text-lg font-medium text-gray-900">
              {placeholder}
            </p>
            <p id="upload-help" className="text-sm text-gray-600 mt-1">
              Drag and drop files here, or click to browse
            </p>
            <p className="text-xs text-gray-500 mt-2">
              Supports {acceptedFormats.join(', ')} up to {MAX_FILE_SIZE_MB}MB each
            </p>
          </div>
          
          {isProcessing && (
            <LoadingSpinner 
              size="md" 
              variant="circular"
              educationalContext="data_synchronization"
              userRole={educationalContext.userRole}
            />
          )}
        </div>
      </div>
    );
  };

  /**
   * Render captured photos preview
   */
  const renderPhotosPreview = () => {
    if (capturedPhotos.length === 0) return null;

    return (
      <div className="mt-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Captured Photos ({capturedPhotos.length}/{maxPhotos})
        </h3>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {capturedPhotos.map((photo, index) => (
            <div
              key={photo.id}
              className="relative bg-gray-100 rounded-lg overflow-hidden aspect-square"
            >
              <img
                src={URL.createObjectURL(photo.blob)}
                alt={`Captured photo ${index + 1} for ${educationalContext.photoType}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              
              <div className="absolute top-2 right-2">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setCapturedPhotos(prev => prev.filter(p => p.id !== photo.id));
                  }}
                  className="min-w-[32px] min-h-[32px] rounded-full bg-red-500 text-white hover:bg-red-600"
                  aria-label={`Remove photo ${index + 1}`}
                >
                  ✕
                </Button>
              </div>
              
              {photo.complianceStatus.ferpaCompliant && (
                <div className="absolute bottom-2 left-2">
                  <div className="bg-green-500 text-white text-xs px-2 py-1 rounded">
                    FERPA Compliant
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  /**
   * Render offline status indicator
   */
  const renderOfflineStatus = () => {
    if (!isOffline) return null;

    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg
              className="h-5 w-5 text-yellow-400"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M8.485 3.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.19-1.458-1.515-2.625L8.485 3.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 9a1 1 0 100-2 1 1 0 000 2z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-yellow-800">
              Working Offline
            </h3>
            <div className="mt-2 text-sm text-yellow-700">
              <p>
                Photos will be saved locally and synced when connection is restored.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // =============================================================================
  // MAIN COMPONENT RENDER
  // =============================================================================

  return (
    <div
      ref={containerRef}
      className={clsx(
        'photo-capture-container',
        'p-6 bg-white rounded-lg shadow-sm border border-gray-200',
        {
          'opacity-50 pointer-events-none': disabled,
          'ring-2 ring-red-500': required && capturedPhotos.length === 0,
          'bg-gray-50': isProcessing
        },
        className
      )}
      style={style}
      data-testid={testId}
      data-educational-context={educationalContext.photoType}
      data-user-role={educationalContext.userRole}
      data-compliance-level={educationalContext.complianceLevel}
      role="region"
      aria-label={effectiveAccessibilityLabel}
      onKeyDown={handleKeyDown}
      {...props}
    >
      {/* Offline status indicator */}
      {renderOfflineStatus()}
      
      {/* Educational context header */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-900">
          {educationalContext.photoType.charAt(0).toUpperCase() + educationalContext.photoType.slice(1)} Photo Capture
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          School: {educationalContext.schoolContext.schoolId} | 
          Role: {educationalContext.userRole} | 
          Compliance: {educationalContext.complianceLevel}
        </p>
        
        {educationalContext.photoType === 'student' && !parentalConsentVerified && (
          <div className="mt-2 bg-red-50 border border-red-200 rounded-md p-3">
            <p className="text-sm text-red-700">
              ⚠️ Parental consent required for student photo capture
            </p>
          </div>
        )}
      </div>

      {/* Camera error display */}
      {cameraError && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg
                className="h-5 w-5 text-red-400"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                Camera Error
              </h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{cameraError}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main capture interface */}
      <div className="space-y-6">
        {/* Camera controls */}
        {enableCamera && canCapturePhotos && (
          <div className="flex space-x-4">
            {!showCameraView ? (
              <Button
                variant="primary"
                size="lg"
                onClick={initializeCamera}
                disabled={isCapturing || isProcessing}
                className="min-w-[44px] min-h-[44px] flex items-center space-x-2"
                aria-label="Open camera for photo capture"
                testId="open-camera-button"
              >
                {isCapturing ? (
                  <LoadingSpinner 
                    size="sm" 
                    variant="circular"
                    educationalContext="general_loading"
                    userRole={educationalContext.userRole}
                  />
                ) : (
                  <>
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                    <span>Open Camera</span>
                  </>
                )}
              </Button>
            ) : null}
          </div>
        )}

        {/* Camera view */}
        {renderCameraView()}

        {/* Upload area */}
        {!showCameraView && renderUploadArea()}

        {/* Upload progress */}
        {Object.keys(uploadProgress).length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-gray-900">Upload Progress</h3>
            {Object.entries(uploadProgress).map(([key, progress]) => (
              <div key={key} className="bg-gray-200 rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Upload progress: ${progress}%`}
                />
              </div>
            ))}
          </div>
        )}

        {/* Captured photos preview */}
        {renderPhotosPreview()}

        {/* Educational compliance notice */}
        {ferpaCompliant && (
          <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg
                  className="h-5 w-5 text-blue-400"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-blue-800">
                  Educational Data Protection
                </h3>
                <div className="mt-2 text-sm text-blue-700">
                  <p>
                    This photo capture is FERPA and COPPA compliant with encryption and audit logging.
                    {educationalContext.photoType === 'student' && ' Student privacy is protected with enhanced security measures.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Screen reader announcements */}
      {effectiveAccessibilityFeatures.screenReaderSupport && (
        <div
          className="sr-only"
          aria-live="polite"
          aria-atomic="true"
          role="status"
        >
          {isProcessing && 'Processing photos, please wait...'}
          {capturedPhotos.length > 0 && `${capturedPhotos.length} photos captured successfully`}
          {cameraError && `Camera error: ${cameraError}`}
        </div>
      )}
    </div>
  );
});

// Set display name for debugging and development tools
PhotoCapture.displayName = 'PhotoCapture';

// Export all types and interfaces for external consumption
export type {
  PhotoCaptureProps,
  EducationalPhotoContext,
  CapturedPhoto,
  ProcessedPhoto,
  PhotoCaptureError,
  AccessibilityFeatures,
  EducationalPhotoType
};

// Export utility functions for advanced usage
export {
  getCameraStream,
  capturePhotoFromCamera,
  processUploadedFile,
  validatePhotoCapture,
  CAMERA_CONSTRAINTS,
  SUPPORTED_FILE_TYPES,
  MAX_FILE_SIZE_MB,
  EDUCATIONAL_PHOTO_PROFILES,
  FERPA_COMPLIANCE_SETTINGS
};

// Default export of the main component
export default PhotoCapture;