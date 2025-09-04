/**
 * Advanced PhotoModal Component for the School Management System PWA
 * 
 * Provides comprehensive photo viewing, editing, and management capabilities with educational 
 * context awareness, offline-first functionality, FERPA/COPPA compliance, and accessibility 
 * support. Features high-resolution photo display with zoom controls, metadata viewing, 
 * educational context labeling, photo rotation and basic editing tools, thumbnail navigation 
 * for photo galleries, download and sharing capabilities, GPS location display for facility 
 * photos, compliance status indicators, and role-based action permissions.
 *
 * Features:
 * - Advanced photo viewing with zoom, rotation, and navigation controls
 * - Educational context awareness with role-based permissions and compliance
 * - Offline-first photo access with local caching and sync coordination
 * - FERPA/COPPA compliant photo handling with audit trails and access controls
 * - WCAG 2.1 AA accessibility compliance with screen reader and keyboard support
 * - Educational photo metadata display with GPS location and facility context
 * - Comprehensive photo management with download, edit, and delete capabilities
 * - Progressive photo loading with compression and optimization
 * - Thumbnail navigation for educational photo galleries
 * - Emergency mode support for extended offline operations
 *
 * @fileoverview Advanced PhotoModal component for educational photo management
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0 - React core functionality for component development
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
  KeyboardEvent,
  TouchEvent,
  MouseEvent
} from 'react';
import clsx from 'clsx'; // ^2.0.0 - Utility for conditional CSS class composition

// Internal component imports for modal foundation and UI elements
import { Modal } from './Modal';
import { IconButton } from '../Buttons/IconButton';
import { LoadingSpinner } from '../Loading/LoadingSpinner';

// Service imports for photo management and compression
import { 
  PhotoService, 
  EducationalPhotoManager 
} from '../../../services/storage/photoService';
import { compressPhoto } from '../../../utils/photoCompression';

// Hook imports for PWA functionality and educational context
import { useTheme } from '../../../contexts/ThemeContext';
import { useOfflineStatus } from '../../../hooks/useOfflineStatus';
import { usePermissions } from '../../../hooks/usePermissions';

// Type imports for educational photo management and infrastructure
import {
  FacilityPhoto,
  PhotoCategory,
  PhotoMetadata,
  ComplianceLevel,
  EducationalPhotoContext,
  InfrastructureType,
  MaintenanceStatus
} from '../../../types/infrastructure';
import { UserRole, Permission } from '../../../types/auth';

// Global constants for photo modal functionality and educational compliance
const PHOTO_ZOOM_LEVELS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4]; // Supported zoom levels for educational photo viewing
const PHOTO_ROTATION_STEPS = 90; // Rotation step in degrees for photo orientation correction
const PHOTO_LOADING_TIMEOUT = 10000; // Maximum photo loading timeout in milliseconds
const KEYBOARD_NAVIGATION_KEYS = {
  zoom_in: '+',
  zoom_out: '-',
  rotate: 'r',
  previous: 'ArrowLeft',
  next: 'ArrowRight',
  escape: 'Escape'
}; // Keyboard shortcuts for photo modal navigation
const EDUCATIONAL_PHOTO_CONTEXTS = {
  student: 'student',
  facility: 'facility',
  supply: 'supply',
  staff: 'staff',
  document: 'document'
}; // Educational photo context types
const FERPA_COMPLIANCE_INDICATORS = {
  compliant: 'compliant',
  pending: 'pending',
  violation: 'violation',
  exempt: 'exempt'
}; // FERPA compliance status indicators

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Photo zoom state management interface for detailed photo examination
 */
export interface PhotoZoomState {
  level: number;
  centerX: number;
  centerY: number;
  isZooming: boolean;
}

/**
 * Photo navigation state interface for gallery browsing and accessibility
 */
export interface PhotoNavigationState {
  currentIndex: number;
  totalPhotos: number;
  hasNext: boolean;
  hasPrevious: boolean;
  isNavigating: boolean;
}

/**
 * Zoom controls interface for photo manipulation
 */
export interface ZoomControls {
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  setZoom: (level: number) => void;
}

/**
 * Rotation controls interface for photo orientation
 */
export interface RotationControls {
  rotateLeft: () => void;
  rotateRight: () => void;
  resetRotation: () => void;
}

/**
 * Navigation controls interface for photo gallery
 */
export interface NavigationControls {
  previous: () => void;
  next: () => void;
  goToFirst: () => void;
  goToLast: () => void;
  goToIndex: (index: number) => void;
}

/**
 * Action controls interface for photo management
 */
export interface ActionControls {
  download: () => Promise<void>;
  delete: () => Promise<void>;
  edit: () => void;
  share: () => Promise<void>;
}

/**
 * Accessibility controls interface for inclusive design
 */
export interface AccessibilityControls {
  announceZoom: (level: number) => void;
  announceNavigation: (index: number, total: number) => void;
  announceAction: (action: string, result: string) => void;
}

/**
 * Comprehensive photo modal controls interface
 */
export interface PhotoModalControls {
  zoom: ZoomControls;
  rotation: RotationControls;
  navigation: NavigationControls;
  actions: ActionControls;
  accessibility: AccessibilityControls;
}

/**
 * Educational context interface for school-specific photo management
 */
export interface EducationalPhotoContextExtended extends EducationalPhotoContext {
  photoType: keyof typeof EDUCATIONAL_PHOTO_CONTEXTS;
  entityType: InfrastructureType;
  entityId: string;
  userRole: UserRole;
  schoolContext: {
    schoolId: string;
    schoolName: string;
    academicYear: string;
    district?: string;
  };
  privacyLevel: 'public' | 'internal' | 'restricted' | 'confidential';
  complianceRequired: boolean;
  auditRequired: boolean;
}

/**
 * Accessibility features configuration interface
 */
export interface AccessibilityFeatures {
  screenReaderSupport: boolean;
  keyboardNavigation: boolean;
  highContrastMode: boolean;
  reducedMotion: boolean;
  alternativeText: boolean;
  captionSupport: boolean;
}

/**
 * Main PhotoModal component props interface
 */
export interface PhotoModalProps {
  // Core modal state
  isOpen: boolean;
  onClose: () => void;
  
  // Photo data and navigation
  photos: FacilityPhoto[];
  currentPhotoIndex: number;
  onPhotoChange?: (index: number) => void;
  
  // Educational context and permissions
  educationalContext: EducationalPhotoContextExtended;
  allowDownload?: boolean;
  allowEdit?: boolean;
  allowDelete?: boolean;
  showMetadata?: boolean;
  showGPSLocation?: boolean;
  complianceLevel: ComplianceLevel;
  
  // Event handlers
  onPhotoUpdate?: (photo: FacilityPhoto) => void;
  onPhotoDelete?: (photoId: string) => void;
  
  // Styling and accessibility
  className?: string;
  accessibilityLabel?: string;
  accessibilityFeatures?: AccessibilityFeatures;
  testId?: string;
}

// =============================================================================
// COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Advanced PhotoModal component for comprehensive educational photo viewing and management
 */
export const PhotoModal: React.FC<PhotoModalProps> = ({
  isOpen,
  onClose,
  photos,
  currentPhotoIndex,
  onPhotoChange,
  educationalContext,
  allowDownload = false,
  allowEdit = false,
  allowDelete = false,
  showMetadata = true,
  showGPSLocation = false,
  complianceLevel,
  onPhotoUpdate,
  onPhotoDelete,
  className,
  accessibilityLabel,
  accessibilityFeatures = {
    screenReaderSupport: true,
    keyboardNavigation: true,
    highContrastMode: false,
    reducedMotion: false,
    alternativeText: true,
    captionSupport: true
  },
  testId = 'photo-modal'
}) => {
  // =============================================================================
  // HOOKS AND STATE MANAGEMENT
  // =============================================================================

  // Theme and styling context
  const { currentTheme } = useTheme();
  
  // Offline status and PWA functionality
  const { 
    isOffline, 
    canOperate, 
    offlineCapabilities,
    emergencyMode 
  } = useOfflineStatus({
    educationalContext: {
      schoolId: educationalContext.schoolContext.schoolId,
      userRole: educationalContext.userRole,
      academicYear: educationalContext.schoolContext.academicYear,
      classAssignments: [],
      permissions: []
    }
  });

  // Permission validation and RBAC
  const { 
    checkPermission, 
    checkResourceAccess,
    validateCompliance,
    canAccessResource
  } = usePermissions();

  // Component state management
  const [currentPhoto, setCurrentPhoto] = useState<FacilityPhoto | null>(
    photos[currentPhotoIndex] || null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoomState, setZoomState] = useState<PhotoZoomState>({
    level: 1,
    centerX: 0.5,
    centerY: 0.5,
    isZooming: false
  });
  const [rotation, setRotation] = useState(0);
  const [navigationState, setNavigationState] = useState<PhotoNavigationState>({
    currentIndex: currentPhotoIndex,
    totalPhotos: photos.length,
    hasNext: currentPhotoIndex < photos.length - 1,
    hasPrevious: currentPhotoIndex > 0,
    isNavigating: false
  });

  // Service instances
  const photoServiceRef = useRef<PhotoService>(new PhotoService());
  const educationalPhotoManagerRef = useRef<EducationalPhotoManager>(
    new EducationalPhotoManager(photoServiceRef.current)
  );

  // DOM references
  const photoImageRef = useRef<HTMLImageElement>(null);
  const photoContainerRef = useRef<HTMLDivElement>(null);
  const thumbnailContainerRef = useRef<HTMLDivElement>(null);

  // Touch and gesture handling
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);
  const [touchEnd, setTouchEnd] = useState<{ x: number; y: number } | null>(null);

  // =============================================================================
  // PERMISSION AND COMPLIANCE VALIDATION
  // =============================================================================

  // Validate photo access permissions
  const photoAccessPermissions = useMemo(() => {
    if (!currentPhoto) return { canView: false, canEdit: false, canDelete: false, canDownload: false };

    const basePermissions = {
      canView: canAccessResource('photos', 'read', educationalContext),
      canEdit: allowEdit && canAccessResource('photos', 'write', educationalContext),
      canDelete: allowDelete && canAccessResource('photos', 'delete', educationalContext),
      canDownload: allowDownload && canAccessResource('photos', 'export', educationalContext)
    };

    // Apply compliance restrictions
    const complianceValidation = validateCompliance({
      resourceType: 'photo',
      resourceId: currentPhoto.photoId,
      operation: 'view',
      userRole: educationalContext.userRole,
      context: educationalContext
    });

    if (!complianceValidation.isCompliant) {
      return { canView: false, canEdit: false, canDelete: false, canDownload: false };
    }

    return basePermissions;
  }, [currentPhoto, allowEdit, allowDelete, allowDownload, educationalContext, canAccessResource, validateCompliance]);

  // =============================================================================
  // PHOTO MANAGEMENT FUNCTIONS
  // =============================================================================

  /**
   * Handle photo zoom functionality with educational accessibility considerations
   */
  const handlePhotoZoom = useCallback((
    zoomLevel: number,
    options: { centerX?: number; centerY?: number; smooth?: boolean } = {}
  ): void => {
    const { centerX = 0.5, centerY = 0.5, smooth = true } = options;

    // Validate zoom level within supported range
    const validatedZoom = Math.max(PHOTO_ZOOM_LEVELS[0], Math.min(PHOTO_ZOOM_LEVELS[PHOTO_ZOOM_LEVELS.length - 1], zoomLevel));

    setZoomState(prev => ({
      ...prev,
      level: validatedZoom,
      centerX,
      centerY,
      isZooming: smooth
    }));

    // Accessibility announcement for screen readers
    if (accessibilityFeatures.screenReaderSupport) {
      const announcement = `Photo zoomed to ${Math.round(validatedZoom * 100)}%`;
      announceToScreenReader(announcement);
    }

    // Reset zooming state after transition
    if (smooth) {
      setTimeout(() => {
        setZoomState(prev => ({ ...prev, isZooming: false }));
      }, 300);
    }
  }, [accessibilityFeatures.screenReaderSupport]);

  /**
   * Handle photo rotation with educational workflow optimization
   */
  const handlePhotoRotation = useCallback((rotationAngle: number): void => {
    // Normalize rotation angle
    const normalizedAngle = ((rotationAngle % 360) + 360) % 360;
    setRotation(normalizedAngle);

    // Update photo metadata if edit permissions are available
    if (photoAccessPermissions.canEdit && onPhotoUpdate && currentPhoto) {
      const updatedPhoto: FacilityPhoto = {
        ...currentPhoto,
        metadata: {
          ...currentPhoto.metadata,
          rotation: normalizedAngle,
          lastModified: new Date().toISOString()
        }
      };
      onPhotoUpdate(updatedPhoto);
    }

    // Accessibility announcement
    if (accessibilityFeatures.screenReaderSupport) {
      const rotationDescription = `Photo rotated to ${normalizedAngle} degrees`;
      announceToScreenReader(rotationDescription);
    }
  }, [photoAccessPermissions.canEdit, onPhotoUpdate, currentPhoto, accessibilityFeatures.screenReaderSupport]);

  /**
   * Download photo with educational compliance validation and audit trail
   */
  const downloadPhoto = useCallback(async (): Promise<void> => {
    if (!currentPhoto || !photoAccessPermissions.canDownload) {
      throw new Error('Download not permitted for this photo');
    }

    try {
      setIsLoading(true);
      setError(null);

      // Validate compliance for download operation
      const complianceCheck = validateCompliance({
        resourceType: 'photo',
        resourceId: currentPhoto.photoId,
        operation: 'export',
        userRole: educationalContext.userRole,
        context: educationalContext
      });

      if (!complianceCheck.isCompliant) {
        throw new Error('Download not permitted due to compliance restrictions');
      }

      // Use educational photo manager for compliant download
      await educationalPhotoManagerRef.current.downloadPhoto(
        currentPhoto.photoId,
        {
          includeMetadata: showMetadata,
          applyWatermark: complianceLevel === 'restricted',
          auditDownload: true,
          educationalContext
        }
      );

      // Accessibility announcement
      if (accessibilityFeatures.screenReaderSupport) {
        announceToScreenReader(`Photo ${currentPhoto.caption || 'image'} downloaded successfully`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to download photo';
      setError(errorMessage);
      
      // Accessibility error announcement
      if (accessibilityFeatures.screenReaderSupport) {
        announceToScreenReader(`Download failed: ${errorMessage}`);
      }
    } finally {
      setIsLoading(false);
    }
  }, [currentPhoto, photoAccessPermissions.canDownload, validateCompliance, educationalContext, showMetadata, complianceLevel, accessibilityFeatures.screenReaderSupport]);

  /**
   * Handle photo navigation with keyboard accessibility and touch gestures
   */
  const handlePhotoNavigation = useCallback((direction: 'previous' | 'next' | 'first' | 'last' | number): void => {
    if (navigationState.isNavigating) return;

    setNavigationState(prev => ({ ...prev, isNavigating: true }));

    let newIndex = navigationState.currentIndex;

    if (typeof direction === 'number') {
      newIndex = Math.max(0, Math.min(photos.length - 1, direction));
    } else {
      switch (direction) {
        case 'previous':
          newIndex = Math.max(0, navigationState.currentIndex - 1);
          break;
        case 'next':
          newIndex = Math.min(photos.length - 1, navigationState.currentIndex + 1);
          break;
        case 'first':
          newIndex = 0;
          break;
        case 'last':
          newIndex = photos.length - 1;
          break;
      }
    }

    // Update navigation state
    setNavigationState(prev => ({
      ...prev,
      currentIndex: newIndex,
      hasNext: newIndex < photos.length - 1,
      hasPrevious: newIndex > 0,
      isNavigating: false
    }));

    // Update current photo
    setCurrentPhoto(photos[newIndex]);
    
    // Reset zoom and rotation for new photo
    setZoomState({
      level: 1,
      centerX: 0.5,
      centerY: 0.5,
      isZooming: false
    });
    setRotation(0);

    // Notify parent component
    onPhotoChange?.(newIndex);

    // Accessibility announcement
    if (accessibilityFeatures.screenReaderSupport) {
      const photo = photos[newIndex];
      const announcement = `Photo ${newIndex + 1} of ${photos.length}${photo.caption ? `: ${photo.caption}` : ''}`;
      announceToScreenReader(announcement);
    }
  }, [navigationState, photos, onPhotoChange, accessibilityFeatures.screenReaderSupport]);

  /**
   * Handle keyboard navigation for accessibility compliance
   */
  const handleKeyboardNavigation = useCallback((event: KeyboardEvent<HTMLDivElement>): void => {
    if (!accessibilityFeatures.keyboardNavigation) return;

    const key = event.key;
    let handled = false;

    switch (key) {
      case KEYBOARD_NAVIGATION_KEYS.zoom_in:
      case '=': // Also handle = key for zoom in
        event.preventDefault();
        const nextZoomIndex = PHOTO_ZOOM_LEVELS.findIndex(level => level > zoomState.level);
        if (nextZoomIndex !== -1) {
          handlePhotoZoom(PHOTO_ZOOM_LEVELS[nextZoomIndex]);
        }
        handled = true;
        break;

      case KEYBOARD_NAVIGATION_KEYS.zoom_out:
      case '_': // Also handle _ key for zoom out
        event.preventDefault();
        const prevZoomIndex = PHOTO_ZOOM_LEVELS.findIndex(level => level >= zoomState.level) - 1;
        if (prevZoomIndex >= 0) {
          handlePhotoZoom(PHOTO_ZOOM_LEVELS[prevZoomIndex]);
        }
        handled = true;
        break;

      case KEYBOARD_NAVIGATION_KEYS.rotate:
      case 'R': // Handle both cases
        event.preventDefault();
        handlePhotoRotation(rotation + PHOTO_ROTATION_STEPS);
        handled = true;
        break;

      case KEYBOARD_NAVIGATION_KEYS.previous:
        event.preventDefault();
        if (navigationState.hasPrevious) {
          handlePhotoNavigation('previous');
        }
        handled = true;
        break;

      case KEYBOARD_NAVIGATION_KEYS.next:
        event.preventDefault();
        if (navigationState.hasNext) {
          handlePhotoNavigation('next');
        }
        handled = true;
        break;

      case KEYBOARD_NAVIGATION_KEYS.escape:
        event.preventDefault();
        onClose();
        handled = true;
        break;

      case 'Home':
        event.preventDefault();
        handlePhotoNavigation('first');
        handled = true;
        break;

      case 'End':
        event.preventDefault();
        handlePhotoNavigation('last');
        handled = true;
        break;
    }

    // Announce keyboard action if handled
    if (handled && accessibilityFeatures.screenReaderSupport) {
      announceToScreenReader(`Keyboard action: ${key}`);
    }
  }, [
    accessibilityFeatures.keyboardNavigation,
    accessibilityFeatures.screenReaderSupport,
    zoomState.level,
    rotation,
    navigationState,
    handlePhotoZoom,
    handlePhotoRotation,
    handlePhotoNavigation,
    onClose
  ]);

  // =============================================================================
  // TOUCH AND GESTURE HANDLING
  // =============================================================================

  /**
   * Handle touch start for gesture recognition
   */
  const handleTouchStart = useCallback((event: TouchEvent<HTMLDivElement>): void => {
    const touch = event.touches[0];
    setTouchStart({ x: touch.clientX, y: touch.clientY });
    setTouchEnd(null);
  }, []);

  /**
   * Handle touch end for swipe gesture navigation
   */
  const handleTouchEnd = useCallback((event: TouchEvent<HTMLDivElement>): void => {
    if (!touchStart) return;

    const touch = event.changedTouches[0];
    setTouchEnd({ x: touch.clientX, y: touch.clientY });

    const deltaX = touchStart.x - touch.clientX;
    const deltaY = touchStart.y - touch.clientY;
    const swipeThreshold = 50;

    // Horizontal swipe for navigation
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > swipeThreshold) {
      if (deltaX > 0 && navigationState.hasNext) {
        handlePhotoNavigation('next');
      } else if (deltaX < 0 && navigationState.hasPrevious) {
        handlePhotoNavigation('previous');
      }
    }

    setTouchStart(null);
    setTouchEnd(null);
  }, [touchStart, navigationState, handlePhotoNavigation]);

  // =============================================================================
  // UTILITY FUNCTIONS
  // =============================================================================

  /**
   * Announce message to screen readers for accessibility
   */
  const announceToScreenReader = useCallback((message: string): void => {
    if (!accessibilityFeatures.screenReaderSupport) return;

    // Create or update live region for announcements
    let liveRegion = document.getElementById('photo-modal-announcements');
    if (!liveRegion) {
      liveRegion = document.createElement('div');
      liveRegion.id = 'photo-modal-announcements';
      liveRegion.setAttribute('aria-live', 'polite');
      liveRegion.setAttribute('aria-atomic', 'true');
      liveRegion.className = 'sr-only';
      document.body.appendChild(liveRegion);
    }

    liveRegion.textContent = message;
  }, [accessibilityFeatures.screenReaderSupport]);

  // =============================================================================
  // EFFECTS AND LIFECYCLE
  // =============================================================================

  // Update current photo when index changes
  useEffect(() => {
    if (photos[currentPhotoIndex]) {
      setCurrentPhoto(photos[currentPhotoIndex]);
      setNavigationState(prev => ({
        ...prev,
        currentIndex: currentPhotoIndex,
        totalPhotos: photos.length,
        hasNext: currentPhotoIndex < photos.length - 1,
        hasPrevious: currentPhotoIndex > 0
      }));
    }
  }, [currentPhotoIndex, photos]);

  // Cleanup live region on unmount
  useEffect(() => {
    return () => {
      const liveRegion = document.getElementById('photo-modal-announcements');
      if (liveRegion) {
        document.body.removeChild(liveRegion);
      }
    };
  }, []);

  // =============================================================================
  // RENDER HELPERS
  // =============================================================================

  /**
   * Render photo metadata panel with educational context
   */
  const renderMetadataPanel = (): JSX.Element | null => {
    if (!showMetadata || !currentPhoto) return null;

    const { metadata } = currentPhoto;

    return (
      <div className={clsx(
        'bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm rounded-lg p-4 space-y-3',
        'max-w-sm overflow-y-auto max-h-96',
        currentTheme.highContrast && 'border-2 border-gray-900 dark:border-white'
      )}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Photo Information
          </h3>
          <IconButton
            variant="ghost"
            size="sm"
            onClick={() => setShowMetadata(false)}
            icon="close"
            aria-label="Close metadata panel"
          />
        </div>

        {/* Photo Caption */}
        {currentPhoto.caption && (
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Caption</dt>
            <dd className="text-sm text-gray-900 dark:text-white mt-1">{currentPhoto.caption}</dd>
          </div>
        )}

        {/* Photo Category */}
        <div>
          <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Category</dt>
          <dd className="text-sm text-gray-900 dark:text-white mt-1 capitalize">
            {currentPhoto.category.replace('_', ' ').toLowerCase()}
          </dd>
        </div>

        {/* Educational Context */}
        <div>
          <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Context</dt>
          <dd className="text-sm text-gray-900 dark:text-white mt-1 capitalize">
            {educationalContext.photoType}
          </dd>
        </div>

        {/* GPS Location */}
        {showGPSLocation && metadata.gpsLocation && (
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Location</dt>
            <dd className="text-sm text-gray-900 dark:text-white mt-1">
              {metadata.gpsLocation.latitude.toFixed(6)}, {metadata.gpsLocation.longitude.toFixed(6)}
            </dd>
          </div>
        )}

        {/* File Information */}
        <div>
          <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">File Size</dt>
          <dd className="text-sm text-gray-900 dark:text-white mt-1">
            {metadata.fileSize ? `${(metadata.fileSize / 1024 / 1024).toFixed(2)} MB` : 'Unknown'}
          </dd>
        </div>

        {/* Date Taken */}
        {metadata.dateTaken && (
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Date Taken</dt>
            <dd className="text-sm text-gray-900 dark:text-white mt-1">
              {new Date(metadata.dateTaken).toLocaleDateString()}
            </dd>
          </div>
        )}

        {/* Compliance Status */}
        <div>
          <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Compliance Status</dt>
          <dd className={clsx(
            'text-sm mt-1 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium',
            complianceLevel === 'compliant' && 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
            complianceLevel === 'pending' && 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
            complianceLevel === 'restricted' && 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
          )}>
            {complianceLevel}
          </dd>
        </div>
      </div>
    );
  };

  /**
   * Render photo navigation thumbnail strip
   */
  const renderThumbnailNavigation = (): JSX.Element | null => {
    if (photos.length <= 1) return null;

    return (
      <div className="flex items-center justify-center space-x-2 p-4">
        <div 
          ref={thumbnailContainerRef}
          className="flex space-x-2 overflow-x-auto max-w-full pb-2"
          role="tablist"
          aria-label="Photo gallery navigation"
        >
          {photos.map((photo, index) => (
            <button
              key={photo.photoId}
              type="button"
              role="tab"
              aria-selected={index === navigationState.currentIndex}
              aria-label={`View photo ${index + 1}: ${photo.caption || 'Untitled'}`}
              className={clsx(
                'flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all duration-200',
                'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
                index === navigationState.currentIndex 
                  ? 'border-blue-500 dark:border-blue-400' 
                  : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500',
                currentTheme.highContrast && 'border-4'
              )}
              onClick={() => handlePhotoNavigation(index)}
            >
              <img
                src={photo.thumbnailUrl || photo.url}
                alt={photo.caption || `Photo ${index + 1}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      </div>
    );
  };

  /**
   * Render photo control toolbar
   */
  const renderPhotoControls = (): JSX.Element => {
    return (
      <div className="flex items-center justify-center space-x-2 p-4 bg-black/50 backdrop-blur-sm">
        {/* Navigation Controls */}
        <IconButton
          variant="secondary"
          size="sm"
          onClick={() => handlePhotoNavigation('previous')}
          disabled={!navigationState.hasPrevious}
          icon="chevron-left"
          aria-label="Previous photo"
        />
        
        <span className="text-white text-sm font-medium px-2">
          {navigationState.currentIndex + 1} / {navigationState.totalPhotos}
        </span>
        
        <IconButton
          variant="secondary"
          size="sm"
          onClick={() => handlePhotoNavigation('next')}
          disabled={!navigationState.hasNext}
          icon="chevron-right"
          aria-label="Next photo"
        />

        <div className="w-px h-6 bg-gray-400 mx-2" />

        {/* Zoom Controls */}
        <IconButton
          variant="secondary"
          size="sm"
          onClick={() => {
            const currentIndex = PHOTO_ZOOM_LEVELS.findIndex(level => level >= zoomState.level);
            const nextIndex = Math.min(PHOTO_ZOOM_LEVELS.length - 1, currentIndex + 1);
            handlePhotoZoom(PHOTO_ZOOM_LEVELS[nextIndex]);
          }}
          disabled={zoomState.level >= PHOTO_ZOOM_LEVELS[PHOTO_ZOOM_LEVELS.length - 1]}
          icon="zoom-in"
          aria-label="Zoom in"
        />
        
        <span className="text-white text-sm font-medium px-2">
          {Math.round(zoomState.level * 100)}%
        </span>
        
        <IconButton
          variant="secondary"
          size="sm"
          onClick={() => {
            const currentIndex = PHOTO_ZOOM_LEVELS.findIndex(level => level >= zoomState.level);
            const prevIndex = Math.max(0, currentIndex - 1);
            handlePhotoZoom(PHOTO_ZOOM_LEVELS[prevIndex]);
          }}
          disabled={zoomState.level <= PHOTO_ZOOM_LEVELS[0]}
          icon="zoom-out"
          aria-label="Zoom out"
        />

        <div className="w-px h-6 bg-gray-400 mx-2" />

        {/* Rotation Controls */}
        {photoAccessPermissions.canEdit && (
          <>
            <IconButton
              variant="secondary"
              size="sm"
              onClick={() => handlePhotoRotation(rotation + PHOTO_ROTATION_STEPS)}
              icon="rotate-right"
              aria-label="Rotate right"
            />
            <div className="w-px h-6 bg-gray-400 mx-2" />
          </>
        )}

        {/* Action Controls */}
        {photoAccessPermissions.canDownload && (
          <IconButton
            variant="secondary"
            size="sm"
            onClick={downloadPhoto}
            disabled={isLoading || isOffline}
            icon="download"
            aria-label="Download photo"
          />
        )}

        {photoAccessPermissions.canDelete && (
          <IconButton
            variant="secondary"
            size="sm"
            onClick={async () => {
              if (currentPhoto && onPhotoDelete) {
                await onPhotoDelete(currentPhoto.photoId);
              }
            }}
            disabled={isLoading}
            icon="delete"
            aria-label="Delete photo"
            className="text-red-400 hover:text-red-300"
          />
        )}
      </div>
    );
  };

  // =============================================================================
  // MAIN COMPONENT RENDER
  // =============================================================================

  if (!currentPhoto) {
    return null;
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={currentPhoto.caption || 'Photo Viewer'}
      className={clsx(
        'photo-modal max-w-7xl mx-auto',
        currentTheme.reducedMotion && 'motion-reduce',
        className
      )}
      closeOnClickOutside={true}
      closeOnEscape={true}
      educationalContext={{
        entityType: 'photo_modal',
        operationType: 'photo_viewing',
        schoolId: educationalContext.schoolContext.schoolId
      }}
      complianceLevel={complianceLevel}
      testId={testId}
    >
      <div
        className="relative w-full h-full flex flex-col bg-black/95"
        onKeyDown={handleKeyboardNavigation}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        tabIndex={0}
        role="application"
        aria-label={accessibilityLabel || `Photo viewer: ${currentPhoto.caption || 'Untitled photo'}`}
        aria-describedby="photo-description"
      >
        {/* Loading Overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50">
            <LoadingSpinner
              size="lg"
              educationalContext={{
                entityType: 'photo',
                operationType: 'loading',
                schoolId: educationalContext.schoolContext.schoolId
              }}
            />
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-40">
            <div className="bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-200 px-4 py-3 rounded">
              <div className="flex items-center">
                <IconButton
                  variant="ghost"
                  size="sm"
                  icon="exclamation-triangle"
                  className="text-red-500 mr-2"
                  disabled
                />
                <span className="text-sm">{error}</span>
                <IconButton
                  variant="ghost"
                  size="sm"
                  icon="close"
                  className="ml-2 text-red-500"
                  onClick={() => setError(null)}
                  aria-label="Dismiss error"
                />
              </div>
            </div>
          </div>
        )}

        {/* Offline Status Indicator */}
        {isOffline && (
          <div className="absolute top-4 right-4 z-40">
            <div className="bg-yellow-100 dark:bg-yellow-900 border border-yellow-400 text-yellow-700 dark:text-yellow-200 px-3 py-2 rounded-lg text-sm">
              <div className="flex items-center">
                <IconButton
                  variant="ghost"
                  size="sm"
                  icon="offline"
                  className="text-yellow-500 mr-2"
                  disabled
                />
                {emergencyMode ? 'Emergency Mode' : 'Offline Mode'}
              </div>
            </div>
          </div>
        )}

        {/* Main Photo Display */}
        <div 
          ref={photoContainerRef}
          className="flex-1 flex items-center justify-center p-4 relative overflow-hidden"
        >
          <img
            ref={photoImageRef}
            src={currentPhoto.url}
            alt={currentPhoto.caption || 'Educational facility photo'}
            className={clsx(
              'max-w-full max-h-full object-contain transition-transform duration-300',
              !accessibilityFeatures.reducedMotion && 'transition-transform',
              zoomState.isZooming && 'transition-transform duration-300'
            )}
            style={{
              transform: `scale(${zoomState.level}) rotate(${rotation}deg)`,
              transformOrigin: `${zoomState.centerX * 100}% ${zoomState.centerY * 100}%`
            }}
            loading="eager"
            draggable={false}
            onLoad={() => setIsLoading(false)}
            onError={() => setError('Failed to load photo')}
            id="photo-description"
            aria-describedby="photo-metadata"
          />
        </div>

        {/* Photo Controls */}
        {renderPhotoControls()}

        {/* Thumbnail Navigation */}
        {renderThumbnailNavigation()}

        {/* Metadata Panel */}
        {showMetadata && renderMetadataPanel()}
      </div>
    </Modal>
  );
};

// Export default component and related types
export default PhotoModal;
export type {
  PhotoModalProps,
  PhotoZoomState,
  PhotoNavigationState,
  PhotoModalControls,
  EducationalPhotoContextExtended,
  AccessibilityFeatures
};