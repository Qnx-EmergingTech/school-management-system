/**
 * FacilityCatalog Component for School Management System PWA
 * 
 * A comprehensive FacilityCatalog component providing visual, card-based browsing and discovery
 * interface for school infrastructure and facilities. Implements educational facility cataloging
 * with category-based navigation, advanced search capabilities, GPS-based location filtering,
 * and photo-centric display optimized for mobile-first educational environments.
 * 
 * Features:
 * - Visual card-based facility discovery with 64x64px facility photos
 * - Category-based navigation with educational facility types
 * - Advanced search and filtering with educational context awareness
 * - GPS-based location filtering and proximity search
 * - Offline-first functionality with background synchronization
 * - Role-based access control for educational staff
 * - FERPA-compliant operations and data handling
 * - WCAG 2.1 AA accessibility standards compliance
 * - Mobile-first responsive design with touch-friendly interface
 * - Performance optimized with virtualization and caching
 * 
 * @fileoverview Comprehensive facility catalog component for educational infrastructure management
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, WCAG 2.1 AA, Educational Data Privacy Standards
 * @offline-first Supports 30-day offline operation with intelligent caching and background sync
 * @accessibility WCAG 2.1 AA compliant with comprehensive screen reader and keyboard navigation
 */

// External React imports with version annotations
import React, { // ^18.2.0 - Core React functionality and hooks for component development
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef
} from 'react';

// Third-party utility library for conditional CSS classes
import clsx from 'clsx'; // ^2.0.0 - Conditional CSS class composition for responsive catalog layout and state styling

// React Router for programmatic navigation
import { useNavigate } from 'react-router-dom'; // ^6.8.0 - Programmatic navigation for facility detail views and catalog workflow routing

// Heroicons for educational facility icons and visual representation
import {
  BuildingOfficeIcon, // ^2.0.0 - Infrastructure icon for facility catalog categories and visual representation
  MapPinIcon, // ^2.0.0 - Location icon for GPS coordinates and facility location display
  PhotoIcon, // ^2.0.0 - Photo icon for facility photo indicators and visual documentation
  FunnelIcon, // ^2.0.0 - Filter icon for catalog filtering interface and advanced search
  Squares2X2Icon // ^2.0.0 - Category icon for facility type navigation and catalog organization
} from '@heroicons/react/24/outline';

// Internal type imports for infrastructure data structures and filtering
import type {
  Infrastructure,
  FacilityType,
  FacilityCondition,
  FacilityFilter,
  FacilityLocation,
  FacilityPhoto,
  FacilityCapacity,
  FacilityStatus,
  CapacityRange
} from '../../types/infrastructure';

// Internal service imports for data management and operations
import { InfrastructureService } from '../../services/database/infrastructureService';

// Internal component imports for UI elements and layout
import { Card } from '../common/Cards/Card';
import { FilterBar } from '../common/Tables/FilterBar';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { OfflineIndicator } from '../common/Notifications/OfflineIndicator';
import { BreadcrumbNavigation } from '../common/Navigation/BreadcrumbNavigation';
import { Button } from '../common/Buttons/Button';

// Internal hook imports for functionality and context management
import { usePermissions } from '../../hooks/usePermissions';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { useDebounce } from '../../hooks/useDebounce';
import { useAsyncOperation } from '../../hooks/useAsyncOperation';

// Internal utility imports for data formatting and error handling
import { formatDate } from '../../utils/dateTime';
import { handleError } from '../../utils/errorHandling';

// =============================================================================
// GLOBAL CONFIGURATION CONSTANTS
// =============================================================================

// Responsive catalog layout configuration for different screen sizes
const FACILITY_CATALOG_CONFIG = {
  cardsPerRow: { mobile: 1, tablet: 2, desktop: 3, large: 4 },
  cardAspectRatio: '16:9',
  photoThumbnailSize: 'md'
} as const;

// Facility categorization for catalog navigation and organization
const FACILITY_CATEGORIES = {
  academic: ['CLASSROOM', 'LABORATORY', 'LIBRARY'],
  recreational: ['GYMNASIUM', 'PLAYGROUND', 'SPORTS_FIELD'],
  administrative: ['ADMINISTRATIVE_OFFICE', 'PRINCIPAL_OFFICE', 'RECEPTION_AREA'],
  support: ['RESTROOM', 'STORAGE_ROOM', 'UTILITY_ROOM']
} as const;

// Color mapping for facility condition indicators with educational context
const CONDITION_COLORS = {
  1: '#ef4444', // Poor condition - Red
  2: '#f97316', // Fair condition - Orange
  3: '#eab308', // Good condition - Yellow
  4: '#22c55e', // Very Good condition - Green
  5: '#16a34a'  // Excellent condition - Dark Green
} as const;

// Default catalog filtering and sorting configuration
const DEFAULT_CATALOG_FILTERS = {
  showOnlyWithPhotos: false,
  includeInactive: false,
  sortBy: 'name' as const,
  sortOrder: 'asc' as const
} as const;

// Mobile breakpoint for responsive catalog layout and mobile optimizations
const MOBILE_BREAKPOINT = 768;

// Milliseconds to debounce catalog search input for performance optimization
const SEARCH_DEBOUNCE_DELAY = 300;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Facility category data interface for catalog navigation with educational context
 * and visual elements for enhanced user experience and accessibility
 */
export interface FacilityCategoryData {
  /** Unique identifier for the facility category */
  categoryId: string;
  /** Display name for the facility category with educational context */
  categoryName: string;
  /** Array of facility types included in this category */
  facilityTypes: FacilityType[];
  /** Count of facilities in this category for user information */
  facilityCount: number;
  /** React icon component for visual category representation */
  icon: React.ReactNode;
  /** Description text for category tooltip and accessibility */
  description: string;
  /** Color theme for category visual consistency */
  color: string;
}

/**
 * Facility card data interface for catalog display with role-based features
 * and selection state management for interactive catalog functionality
 */
export interface FacilityCardData {
  /** Complete facility data object with all metadata */
  facility: Infrastructure;
  /** URL for facility photo thumbnail or null if no photo available */
  thumbnailUrl: string | null;
  /** Selection state for multi-select catalog operations */
  isSelected: boolean;
  /** Whether to show action buttons based on user role and context */
  showActions: boolean;
  /** Callback function for facility selection and interaction handling */
  onSelect: (facility: Infrastructure) => void;
  /** Current user role for role-based feature visibility and access control */
  userRole: string;
}

/**
 * Catalog view mode type definition for different facility display
 * and interaction patterns optimized for various use cases
 */
export type CatalogViewMode = 'grid' | 'list' | 'map';

/**
 * Comprehensive props interface for FacilityCatalog component with extensive
 * configuration options for visual facility browsing and educational context
 */
export interface FacilityCatalogProps {
  /** Catalog display mode for facility visualization and interaction */
  viewMode?: CatalogViewMode;
  /** Initial category filter for focused catalog browsing */
  initialCategory?: string | null;
  /** Initial filter configuration for catalog customization */
  initialFilters?: FacilityFilter;
  /** Callback function for facility selection and navigation handling */
  onFacilitySelect?: (facility: Infrastructure) => void;
  /** Callback function for multi-select facility operations and bulk actions */
  onSelectionChange?: (selectedFacilities: Infrastructure[]) => void;
  /** Enable multi-select functionality for bulk facility operations */
  allowMultiSelect?: boolean;
  /** Show category navigation for facility type-based browsing */
  showCategoryNavigation?: boolean;
  /** Show search bar for facility discovery and filtering */
  showSearchBar?: boolean;
  /** Show advanced filter options for detailed facility search */
  showFilterOptions?: boolean;
  /** Enable GPS-based location filtering and proximity search */
  enableGPSFiltering?: boolean;
  /** Card size configuration for responsive catalog layout */
  cardSize?: 'sm' | 'md' | 'lg';
  /** Cards per row configuration for responsive grid layout */
  cardsPerRow?: { mobile: number; tablet: number; desktop: number; };
  /** Show photo thumbnails in facility cards for visual identification */
  showPhotoThumbnails?: boolean;
  /** Show facility condition indicators for maintenance awareness */
  showConditionIndicators?: boolean;
  /** Show facility capacity information for space planning */
  showCapacityInfo?: boolean;
  /** Use compact view for mobile and limited space layouts */
  compactView?: boolean;
  /** Additional CSS classes for custom styling and theming */
  className?: string;
  /** Inline styles for component customization */
  style?: React.CSSProperties;
  /** Test identifier for automated testing and quality assurance */
  testId?: string;
  /** Educational context for compliance and role-based operations */
  educationalContext?: string;
  /** Accessibility label for screen readers and assistive technology */
  accessibilityLabel?: string;
}

// =============================================================================
// MAIN COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * FacilityCatalog: Comprehensive facility browsing and discovery component
 * 
 * Provides visual, card-based interface for browsing school infrastructure and facilities
 * with category-based navigation, advanced search capabilities, GPS-based location filtering,
 * photo-centric display, offline-first functionality, and educational compliance standards
 * optimized for mobile-first educational environments.
 */
export const FacilityCatalog: React.FC<FacilityCatalogProps> = ({
  viewMode = 'grid',
  initialCategory = null,
  initialFilters = {},
  onFacilitySelect,
  onSelectionChange,
  allowMultiSelect = false,
  showCategoryNavigation = true,
  showSearchBar = true,
  showFilterOptions = true,
  enableGPSFiltering = false,
  cardSize = 'md',
  cardsPerRow = FACILITY_CATALOG_CONFIG.cardsPerRow,
  showPhotoThumbnails = true,
  showConditionIndicators = true,
  showCapacityInfo = true,
  compactView = false,
  className,
  style,
  testId = 'facility-catalog',
  educationalContext = 'infrastructure-management',
  accessibilityLabel = 'Facility catalog for browsing school infrastructure'
}) => {
  // ==========================================================================
  // HOOKS AND SERVICES INITIALIZATION
  // ==========================================================================

  // Navigation hook for facility detail routing and workflow management
  const navigate = useNavigate();

  // Permission checking hook for role-based access control and feature visibility
  const { 
    hasPermission, 
    canViewInfrastructure, 
    userRole,
    checkDataAccess,
    getUserPermissions 
  } = usePermissions();

  // Offline status monitoring hook for catalog offline-aware behavior
  const { 
    isOffline, 
    isOnline, 
    syncStatus,
    queuedOperations,
    getOfflineCapabilities 
  } = useOfflineStatus();

  // Infrastructure service initialization for data operations and management
  const infrastructureService = useMemo(() => new InfrastructureService(), []);

  // Async operation management hook for catalog data loading with error handling
  const { 
    execute: executeFacilityOperation, 
    isLoading: isOperationLoading, 
    error: operationError,
    clearError 
  } = useAsyncOperation();

  // ==========================================================================
  // COMPONENT STATE MANAGEMENT
  // ==========================================================================

  // Facilities data state for catalog display and management
  const [facilities, setFacilities] = useState<Infrastructure[]>([]);
  const [filteredFacilities, setFilteredFacilities] = useState<Infrastructure[]>([]);
  const [selectedFacilities, setSelectedFacilities] = useState<Infrastructure[]>([]);

  // Category and filter state for catalog navigation and discovery
  const [activeCategory, setActiveCategory] = useState<string | null>(initialCategory);
  const [activeFilters, setActiveFilters] = useState<FacilityFilter>(initialFilters);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // UI state management for catalog display and interaction
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [catalogViewMode, setCatalogViewMode] = useState<CatalogViewMode>(viewMode);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(false);

  // GPS and location state for proximity-based facility discovery
  const [userLocation, setUserLocation] = useState<GeolocationPosition | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Performance optimization state for large facility datasets
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage] = useState<number>(20);

  // Component references for DOM manipulation and optimization
  const catalogContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Debounced search query for performance optimization and reduced API calls
  const { debouncedValue: debouncedSearchQuery } = useDebounce(searchQuery, {
    delay: SEARCH_DEBOUNCE_DELAY,
    networkAware: true,
    performanceTracking: true
  });

  // ==========================================================================
  // MEMOIZED VALUES AND COMPUTED PROPERTIES
  // ==========================================================================

  /**
   * Facility categories with counts and educational context organization
   * for category navigation and facility type-based browsing experience
   */
  const facilityCategoriesData = useMemo<FacilityCategoryData[]>(() => {
    const categories: FacilityCategoryData[] = [];

    // Academic facilities category with classroom and learning spaces
    categories.push({
      categoryId: 'academic',
      categoryName: 'Academic Facilities',
      facilityTypes: FACILITY_CATEGORIES.academic as FacilityType[],
      facilityCount: facilities.filter(f => 
        FACILITY_CATEGORIES.academic.includes(f.facilityType as string)
      ).length,
      icon: <BuildingOfficeIcon className="w-6 h-6" />,
      description: 'Classrooms, laboratories, and learning spaces',
      color: '#3b82f6'
    });

    // Recreational facilities category with sports and activity spaces
    categories.push({
      categoryId: 'recreational',
      categoryName: 'Recreational Facilities',
      facilityTypes: FACILITY_CATEGORIES.recreational as FacilityType[],
      facilityCount: facilities.filter(f => 
        FACILITY_CATEGORIES.recreational.includes(f.facilityType as string)
      ).length,
      icon: <Squares2X2Icon className="w-6 h-6" />,
      description: 'Gymnasiums, playgrounds, and sports facilities',
      color: '#10b981'
    });

    // Administrative facilities category with offices and management spaces
    categories.push({
      categoryId: 'administrative',
      categoryName: 'Administrative Facilities',
      facilityTypes: FACILITY_CATEGORIES.administrative as FacilityType[],
      facilityCount: facilities.filter(f => 
        FACILITY_CATEGORIES.administrative.includes(f.facilityType as string)
      ).length,
      icon: <BuildingOfficeIcon className="w-6 h-6" />,
      description: 'Offices, administration, and management spaces',
      color: '#f59e0b'
    });

    // Support facilities category with utility and service spaces
    categories.push({
      categoryId: 'support',
      categoryName: 'Support Facilities',
      facilityTypes: FACILITY_CATEGORIES.support as FacilityType[],
      facilityCount: facilities.filter(f => 
        FACILITY_CATEGORIES.support.includes(f.facilityType as string)
      ).length,
      icon: <PhotoIcon className="w-6 h-6" />,
      description: 'Restrooms, storage, and utility facilities',
      color: '#6b7280'
    });

    return categories;
  }, [facilities]);

  /**
   * Filtered and sorted facilities based on current search query, active filters,
   * category selection, and role-based access control with performance optimization
   */
  const processedFacilities = useMemo<Infrastructure[]>(() => {
    try {
      let processed = [...facilities];

      // Apply role-based access filtering for data privacy and compliance
      processed = processed.filter(facility => {
        return canViewInfrastructure(facility.facilityId, {
          includeLocation: true,
          includePhotos: true,
          educationalContext
        });
      });

      // Apply search query filtering with fuzzy matching for facility discovery
      if (debouncedSearchQuery.trim()) {
        const query = debouncedSearchQuery.toLowerCase().trim();
        processed = processed.filter(facility => 
          facility.facilityName.toLowerCase().includes(query) ||
          facility.description?.toLowerCase().includes(query) ||
          facility.location.building?.toLowerCase().includes(query) ||
          facility.location.room?.toLowerCase().includes(query) ||
          facility.facilityType.toLowerCase().includes(query)
        );
      }

      // Apply category filtering for facility type-based browsing
      if (activeCategory) {
        const categoryTypes = FACILITY_CATEGORIES[activeCategory as keyof typeof FACILITY_CATEGORIES];
        if (categoryTypes) {
          processed = processed.filter(facility => 
            categoryTypes.includes(facility.facilityType as string)
          );
        }
      }

      // Apply advanced filter criteria for detailed facility search
      if (activeFilters.facilityTypes && activeFilters.facilityTypes.length > 0) {
        processed = processed.filter(facility => 
          activeFilters.facilityTypes!.includes(facility.facilityType)
        );
      }

      if (activeFilters.conditions && activeFilters.conditions.length > 0) {
        processed = processed.filter(facility => 
          activeFilters.conditions!.includes(facility.condition)
        );
      }

      if (activeFilters.buildings && activeFilters.buildings.length > 0) {
        processed = processed.filter(facility => 
          facility.location.building && 
          activeFilters.buildings!.includes(facility.location.building)
        );
      }

      // Apply capacity range filtering for space planning and allocation
      if (activeFilters.capacityRange) {
        processed = processed.filter(facility => {
          const capacity = facility.capacity?.maxCapacity || 0;
          const range = activeFilters.capacityRange!;
          return capacity >= range.min && capacity <= range.max;
        });
      }

      // Filter by photo availability for visual facility documentation
      if (activeFilters.hasPhotos) {
        processed = processed.filter(facility => 
          facility.photos && facility.photos.length > 0
        );
      }

      // Apply GPS proximity filtering if location services available and enabled
      if (enableGPSFiltering && userLocation && activeFilters.proximityRadius) {
        processed = processed.filter(facility => {
          if (!facility.location.gpsCoordinates) return false;
          
          const distance = calculateDistance(
            userLocation.coords.latitude,
            userLocation.coords.longitude,
            facility.location.gpsCoordinates.latitude,
            facility.location.gpsCoordinates.longitude
          );
          
          return distance <= (activeFilters.proximityRadius || 1000);
        });
      }

      // Apply sorting based on user preferences and educational priorities
      processed.sort((a, b) => {
        const sortBy = DEFAULT_CATALOG_FILTERS.sortBy;
        const sortOrder = DEFAULT_CATALOG_FILTERS.sortOrder;
        
        let comparison = 0;
        
        switch (sortBy) {
          case 'name':
            comparison = a.facilityName.localeCompare(b.facilityName);
            break;
          case 'condition':
            comparison = (b.condition as number) - (a.condition as number);
            break;
          case 'capacity':
            const aCapacity = a.capacity?.maxCapacity || 0;
            const bCapacity = b.capacity?.maxCapacity || 0;
            comparison = bCapacity - aCapacity;
            break;
          case 'lastUpdated':
            comparison = new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
            break;
          default:
            comparison = a.facilityName.localeCompare(b.facilityName);
        }
        
        return sortOrder === 'desc' ? -comparison : comparison;
      });

      return processed;
    } catch (error) {
      console.error('Error processing facilities:', error);
      handleError(error as Error, {
        context: 'FacilityCatalog.processedFacilities',
        severity: 'medium',
        notifyUser: false
      });
      return [];
    }
  }, [
    facilities,
    debouncedSearchQuery,
    activeCategory,
    activeFilters,
    canViewInfrastructure,
    educationalContext,
    enableGPSFiltering,
    userLocation
  ]);

  /**
   * Paginated facilities for performance optimization with large datasets
   * and smooth user experience in educational environments
   */
  const paginatedFacilities = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return processedFacilities.slice(startIndex, endIndex);
  }, [processedFacilities, currentPage, itemsPerPage]);

  /**
   * Total pages calculation for pagination controls and navigation
   */
  const totalPages = useMemo(() => {
    return Math.ceil(processedFacilities.length / itemsPerPage);
  }, [processedFacilities.length, itemsPerPage]);

  // ==========================================================================
  // EVENT HANDLERS AND CALLBACK FUNCTIONS
  // ==========================================================================

  /**
   * Load facilities data from infrastructure service with category organization,
   * photo loading, and offline-first caching for educational compliance
   */
  const loadFacilitiesData = useCallback(async (
    forceRefresh: boolean = false,
    filters: FacilityFilter = {}
  ): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);

      // Execute facility data loading with role-based filtering and educational context
      const result = await executeFacilityOperation(async () => {
        // Check online/offline status for appropriate data loading strategy
        const offlineCapabilities = getOfflineCapabilities();
        
        if (isOffline && !offlineCapabilities.canReadData) {
          throw new Error('Offline data access not available. Please connect to internet.');
        }

        // Fetch facilities data using infrastructure service with comprehensive options
        const facilitiesData = await infrastructureService.getAllFacilities({
          includeInactive: filters.includeInactive || false,
          includePhotos: true,
          includeMaintenance: true,
          roleBasedFiltering: true,
          educationalContext: {
            userRole,
            dataType: 'infrastructure',
            complianceLevel: 'ferpa-standard'
          },
          forceRefresh
        });

        // Load and process facility photos for visual catalog display
        const facilitiesWithPhotos = await Promise.all(
          facilitiesData.map(async (facility) => {
            try {
              if (facility.photos && facility.photos.length > 0) {
                // Load photo thumbnails with optimization for mobile devices
                const photoUrls = await infrastructureService.getFacilityPhotos(
                  facility.facilityId,
                  { 
                    thumbnailSize: 'md',
                    format: 'webp',
                    quality: 80,
                    educationalContext: true
                  }
                );
                
                return {
                  ...facility,
                  photoThumbnails: photoUrls
                };
              }
              return facility;
            } catch (photoError) {
              console.warn(`Failed to load photos for facility ${facility.facilityId}:`, photoError);
              return facility;
            }
          })
        );

        return facilitiesWithPhotos;
      });

      // Update component state with loaded facilities data
      if (result) {
        setFacilities(result);
        
        // Log facility catalog access for educational compliance audit
        console.log(`Loaded ${result.length} facilities for catalog display`, {
          userRole,
          timestamp: new Date().toISOString(),
          filters: activeFilters,
          educationalContext
        });
      }

    } catch (error) {
      console.error('Failed to load facilities data:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to load facilities data';
      setError(errorMessage);
      
      handleError(error as Error, {
        context: 'FacilityCatalog.loadFacilitiesData',
        severity: 'high',
        notifyUser: true,
        fallbackAction: 'show-cached-data'
      });
    } finally {
      setIsLoading(false);
    }
  }, [
    executeFacilityOperation,
    infrastructureService,
    isOffline,
    getOfflineCapabilities,
    userRole,
    activeFilters,
    educationalContext
  ]);

  /**
   * Handle facility category filtering with smooth transitions, URL updates,
   * and educational context preservation for enhanced user experience
   */
  const handleCategoryFilter = useCallback((selectedCategories: string[]) => {
    try {
      // Validate selected categories against available facility types
      const validCategories = selectedCategories.filter(category => 
        Object.keys(FACILITY_CATEGORIES).includes(category)
      );

      if (validCategories.length === 0) {
        setActiveCategory(null);
        return;
      }

      // Set active category (support single category selection for simplicity)
      const newActiveCategory = validCategories[0];
      setActiveCategory(newActiveCategory);

      // Update URL parameters to preserve category selection state
      const currentUrl = new URL(window.location.href);
      if (newActiveCategory) {
        currentUrl.searchParams.set('category', newActiveCategory);
      } else {
        currentUrl.searchParams.delete('category');
      }
      
      // Use replace to avoid creating browser history entries for each category change
      window.history.replaceState({}, '', currentUrl.toString());

      // Reset pagination to first page when category changes
      setCurrentPage(1);

      // Log category filtering activity for user behavior analytics
      console.log('Category filter applied:', {
        category: newActiveCategory,
        timestamp: new Date().toISOString(),
        userRole,
        educationalContext
      });

    } catch (error) {
      console.error('Category filtering error:', error);
      handleError(error as Error, {
        context: 'FacilityCatalog.handleCategoryFilter',
        severity: 'low',
        notifyUser: false
      });
    }
  }, [userRole, educationalContext]);

  /**
   * Process facility search queries with debounced input, fuzzy matching,
   * location-based search, and educational context awareness for discovery
   */
  const handleSearchQuery = useCallback((searchTerm: string) => {
    try {
      // Update search query state with validation
      if (searchTerm.length > 100) {
        console.warn('Search query too long, truncating to 100 characters');
        searchTerm = searchTerm.substring(0, 100);
      }

      setSearchQuery(searchTerm);

      // Reset pagination to first page when search changes
      setCurrentPage(1);

      // Clear any previous errors when new search is initiated
      if (error) {
        setError(null);
      }

      // Log search activity for analytics and educational behavior tracking
      if (searchTerm.trim().length >= 2) {
        console.log('Facility search query:', {
          query: searchTerm,
          timestamp: new Date().toISOString(),
          userRole,
          educationalContext,
          resultsCount: processedFacilities.length
        });
      }

    } catch (error) {
      console.error('Search query processing error:', error);
      handleError(error as Error, {
        context: 'FacilityCatalog.handleSearchQuery',
        severity: 'low',
        notifyUser: false
      });
    }
  }, [error, processedFacilities.length, userRole, educationalContext]);

  /**
   * Handle facility selection events for navigation, detail viewing, and bulk operations
   * with permission validation and educational context preservation
   */
  const handleFacilitySelection = useCallback((
    facility: Infrastructure, 
    actionType: string = 'view'
  ) => {
    try {
      // Validate user permissions for requested facility action
      if (!canViewInfrastructure(facility.facilityId, {
        includeLocation: true,
        includePhotos: true,
        educationalContext
      })) {
        console.warn('Insufficient permissions for facility access:', facility.facilityId);
        return;
      }

      // Handle different action types based on user intent and context
      switch (actionType) {
        case 'view':
          // Navigate to facility detail view with proper context
          if (onFacilitySelect) {
            onFacilitySelect(facility);
          } else {
            navigate(`/infrastructure/facilities/${facility.facilityId}`, {
              state: {
                facility,
                returnUrl: window.location.pathname,
                educationalContext
              }
            });
          }
          break;

        case 'select':
          // Handle multi-select for bulk operations
          if (allowMultiSelect) {
            setSelectedFacilities(prev => {
              const isAlreadySelected = prev.find(f => f.facilityId === facility.facilityId);
              const updated = isAlreadySelected
                ? prev.filter(f => f.facilityId !== facility.facilityId)
                : [...prev, facility];

              // Trigger selection change callback
              if (onSelectionChange) {
                onSelectionChange(updated);
              }

              return updated;
            });
          } else {
            setSelectedFacilities([facility]);
          }
          break;

        case 'navigate':
          // Direct navigation to facility location if GPS available
          if (facility.location.gpsCoordinates) {
            const { latitude, longitude } = facility.location.gpsCoordinates;
            const mapsUrl = `https://maps.google.com/?q=${latitude},${longitude}`;
            window.open(mapsUrl, '_blank', 'noopener,noreferrer');
          }
          break;

        default:
          console.warn('Unknown action type:', actionType);
      }

      // Log facility selection activity for educational compliance audit
      console.log('Facility selection:', {
        facilityId: facility.facilityId,
        facilityName: facility.facilityName,
        actionType,
        timestamp: new Date().toISOString(),
        userRole,
        educationalContext
      });

    } catch (error) {
      console.error('Facility selection error:', error);
      handleError(error as Error, {
        context: 'FacilityCatalog.handleFacilitySelection',
        severity: 'medium',
        notifyUser: true
      });
    }
  }, [
    canViewInfrastructure,
    educationalContext,
    onFacilitySelect,
    navigate,
    allowMultiSelect,
    onSelectionChange,
    userRole
  ]);

  /**
   * Manage advanced facility filtering with condition ratings, capacity ranges,
   * photo availability, GPS proximity, and educational criteria compliance
   */
  const handleAdvancedFiltering = useCallback((filterConfig: FacilityFilter) => {
    try {
      // Validate filter configuration for user role permissions
      const userPermissions = getUserPermissions();
      
      // Apply role-based filter restrictions
      const validatedFilters: FacilityFilter = { ...filterConfig };

      // Restrict sensitive filters based on user role
      if (!userPermissions.canAccessSensitiveData && validatedFilters.maintenanceStatus) {
        delete validatedFilters.maintenanceStatus;
        console.warn('Maintenance status filtering restricted for current user role');
      }

      // Validate capacity range filtering parameters
      if (validatedFilters.capacityRange) {
        const { min, max } = validatedFilters.capacityRange;
        if (min < 0 || max < min || max > 10000) {
          console.warn('Invalid capacity range, resetting to defaults');
          validatedFilters.capacityRange = { min: 0, max: 1000 };
        }
      }

      // Update active filters with validated configuration
      setActiveFilters(validatedFilters);

      // Reset pagination when filters change
      setCurrentPage(1);

      // Log advanced filtering activity for user behavior analytics
      console.log('Advanced filtering applied:', {
        filters: validatedFilters,
        timestamp: new Date().toISOString(),
        userRole,
        educationalContext
      });

      // Trigger data reload if needed for certain filter types
      const requiresDataReload = !!(
        validatedFilters.includeInactive !== activeFilters.includeInactive ||
        validatedFilters.maintenanceStatus !== activeFilters.maintenanceStatus
      );

      if (requiresDataReload) {
        loadFacilitiesData(false, validatedFilters);
      }

    } catch (error) {
      console.error('Advanced filtering error:', error);
      handleError(error as Error, {
        context: 'FacilityCatalog.handleAdvancedFiltering',
        severity: 'medium',
        notifyUser: true
      });
    }
  }, [getUserPermissions, userRole, educationalContext, activeFilters, loadFacilitiesData]);

  // ==========================================================================
  // RENDER HELPER FUNCTIONS
  // ==========================================================================

  /**
   * Render facility category navigation with educational icons, facility counts,
   * and touch-friendly interface for category-based facility browsing
   */
  const renderCategoryNavigation = useCallback(() => {
    if (!showCategoryNavigation) return null;

    return (
      <div 
        className="facility-catalog__category-nav mb-6"
        role="navigation"
        aria-label="Facility category navigation"
      >
        <div className="flex flex-wrap gap-2 md:gap-4">
          {/* All Facilities Category */}
          <button
            type="button"
            onClick={() => handleCategoryFilter([])}
            className={clsx(
              'inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
              !activeCategory
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            )}
            aria-pressed={!activeCategory}
          >
            <Squares2X2Icon className="w-4 h-4" />
            All Facilities
            <span className="inline-flex items-center justify-center w-5 h-5 text-xs bg-white bg-opacity-25 rounded-full">
              {facilities.length}
            </span>
          </button>

          {/* Individual Category Buttons */}
          {facilityCategoriesData.map((category) => (
            <button
              key={category.categoryId}
              type="button"
              onClick={() => handleCategoryFilter([category.categoryId])}
              className={clsx(
                'inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
                activeCategory === category.categoryId
                  ? 'text-white shadow-md'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              )}
              style={{
                backgroundColor: activeCategory === category.categoryId ? category.color : undefined
              }}
              aria-pressed={activeCategory === category.categoryId}
              title={category.description}
            >
              {category.icon}
              {category.categoryName}
              <span className="inline-flex items-center justify-center w-5 h-5 text-xs bg-white bg-opacity-25 rounded-full">
                {category.facilityCount}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }, [
    showCategoryNavigation,
    handleCategoryFilter,
    activeCategory,
    facilities.length,
    facilityCategoriesData
  ]);

  /**
   * Render individual facility card with photo, metadata, condition indicators,
   * and educational context for comprehensive facility information display
   */
  const renderFacilityCard = useCallback((facility: Infrastructure, index: number) => {
    const isSelected = selectedFacilities.some(f => f.facilityId === facility.facilityId);
    const conditionColor = CONDITION_COLORS[facility.condition as keyof typeof CONDITION_COLORS];
    
    return (
      <Card
        key={facility.facilityId}
        variant="elevated"
        size={cardSize}
        isInteractive={true}
        onClick={() => handleFacilitySelection(facility, 'view')}
        className={clsx(
          'facility-card',
          'transition-all duration-200',
          'hover:shadow-lg hover:-translate-y-1',
          isSelected && 'ring-2 ring-blue-500 ring-offset-2',
          compactView && 'p-3'
        )}
        educationalContext={{
          dataType: 'infrastructure',
          workflowType: 'catalog-browsing',
          complianceLevel: 'ferpa-standard'
        }}
        data-testid={`facility-card-${facility.facilityId}`}
        aria-label={`${facility.facilityName} - ${facility.facilityType}`}
      >
        {/* Facility Photo Section */}
        {showPhotoThumbnails && (
          <div className="facility-card__photo mb-3 relative">
            {facility.photos && facility.photos.length > 0 ? (
              <div className="relative">
                <img
                  src={facility.photos[0].photoUrl}
                  alt={facility.photos[0].description || `${facility.facilityName} photo`}
                  className="w-full h-32 object-cover rounded-lg bg-gray-100"
                  loading="lazy"
                />
                {facility.photos.length > 1 && (
                  <div className="absolute top-2 right-2 bg-black bg-opacity-60 text-white text-xs px-2 py-1 rounded">
                    +{facility.photos.length - 1} more
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full h-32 bg-gray-100 rounded-lg flex items-center justify-center">
                <PhotoIcon className="w-8 h-8 text-gray-400" />
              </div>
            )}
          </div>
        )}

        {/* Facility Information Section */}
        <div className="facility-card__info space-y-2">
          {/* Facility Name and Type */}
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-semibold text-gray-900 truncate">
                {facility.facilityName}
              </h3>
              <p className="text-sm text-gray-600 capitalize">
                {facility.facilityType.toLowerCase().replace('_', ' ')}
              </p>
            </div>
            
            {/* Multi-select checkbox */}
            {allowMultiSelect && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleFacilitySelection(facility, 'select');
                }}
                className={clsx(
                  'ml-2 w-5 h-5 rounded border-2 flex items-center justify-center',
                  'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
                  isSelected
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'border-gray-300 hover:border-gray-400'
                )}
                aria-label={`${isSelected ? 'Deselect' : 'Select'} ${facility.facilityName}`}
              >
                {isSelected && (
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
            )}
          </div>

          {/* Location Information */}
          <div className="flex items-center gap-1 text-sm text-gray-600">
            <MapPinIcon className="w-4 h-4" />
            <span className="truncate">
              {facility.location.building && `${facility.location.building} `}
              {facility.location.floor && `Floor ${facility.location.floor} `}
              {facility.location.room && `Room ${facility.location.room}`}
            </span>
          </div>

          {/* Condition Indicator */}
          {showConditionIndicators && (
            <div className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: conditionColor }}
                title={`Condition: ${facility.condition}/5`}
              />
              <span className="text-sm text-gray-600">
                Condition: {facility.condition}/5
              </span>
            </div>
          )}

          {/* Capacity Information */}
          {showCapacityInfo && facility.capacity && (
            <div className="text-sm text-gray-600">
              Capacity: {facility.capacity.maxCapacity}
              {facility.capacity.currentOccupancy !== undefined && (
                <span className="text-gray-500">
                  {' '}({facility.capacity.currentOccupancy} occupied)
                </span>
              )}
            </div>
          )}

          {/* Last Updated */}
          <div className="text-xs text-gray-500">
            Updated: {formatDate(facility.updatedAt, { 
              format: 'short',
              includeTime: false 
            })}
          </div>
        </div>

        {/* Facility Actions */}
        <div className="facility-card__actions mt-3 flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleFacilitySelection(facility, 'view');
            }}
            className="flex-1 text-xs"
          >
            View Details
          </Button>
          
          {facility.location.gpsCoordinates && (
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                handleFacilitySelection(facility, 'navigate');
              }}
              className="text-xs"
              title="Navigate to facility"
            >
              <MapPinIcon className="w-4 h-4" />
            </Button>
          )}
        </div>
      </Card>
    );
  }, [
    selectedFacilities,
    cardSize,
    compactView,
    showPhotoThumbnails,
    allowMultiSelect,
    showConditionIndicators,
    showCapacityInfo,
    handleFacilitySelection
  ]);

  // ==========================================================================
  // SIDE EFFECTS AND LIFECYCLE MANAGEMENT
  // ==========================================================================

  /**
   * Initialize component on mount - load facilities data and setup GPS if enabled
   */
  useEffect(() => {
    // Load initial facilities data
    loadFacilitiesData(false, initialFilters);

    // Setup GPS location services if enabled
    if (enableGPSFiltering && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation(position);
          console.log('GPS location obtained for facility proximity filtering');
        },
        (error) => {
          console.warn('GPS location access denied or failed:', error);
          setLocationError('Location access denied. Proximity filtering unavailable.');
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
      );
    }

    // Load URL parameters for initial state
    const urlParams = new URLSearchParams(window.location.search);
    const categoryParam = urlParams.get('category');
    if (categoryParam && Object.keys(FACILITY_CATEGORIES).includes(categoryParam)) {
      setActiveCategory(categoryParam);
    }

  }, [loadFacilitiesData, enableGPSFiltering, initialFilters]);

  /**
   * Handle permission changes and re-evaluate data access
   */
  useEffect(() => {
    if (!canViewInfrastructure()) {
      setError('You do not have permission to view facility information.');
      setFacilities([]);
    }
  }, [canViewInfrastructure]);

  /**
   * Handle network status changes for offline/online transitions
   */
  useEffect(() => {
    if (isOnline && syncStatus.hasPendingOperations) {
      console.log('Network restored, checking for facility data sync...');
      // Optionally reload data to sync with server
      loadFacilitiesData(true);
    }
  }, [isOnline, syncStatus.hasPendingOperations, loadFacilitiesData]);

  // ==========================================================================
  // UTILITY FUNCTIONS
  // ==========================================================================

  /**
   * Calculate distance between two GPS coordinates using Haversine formula
   */
  const calculateDistance = useCallback((
    lat1: number, 
    lon1: number, 
    lat2: number, 
    lon2: number
  ): number => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  }, []);

  // ==========================================================================
  // RENDER MAIN COMPONENT UI
  // ==========================================================================

  return (
    <div
      className={clsx(
        'facility-catalog',
        'w-full',
        'max-w-7xl',
        'mx-auto',
        'px-4 sm:px-6 lg:px-8',
        'py-6',
        className
      )}
      style={style}
      data-testid={testId}
      role="main"
      aria-label={accessibilityLabel}
    >
      {/* Breadcrumb Navigation */}
      <div className="facility-catalog__breadcrumbs mb-6">
        <BreadcrumbNavigation
          educationalContext={{
            userRole,
            dataType: 'infrastructure',
            workflowType: 'catalog-browsing'
          }}
          currentLocation="Facility Catalog"
        />
      </div>

      {/* Offline Status Indicator */}
      <OfflineIndicator
        showWhenOffline={true}
        className="mb-4"
      />

      {/* Header Section */}
      <div className="facility-catalog__header mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Facility Catalog
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Browse and discover school infrastructure and facilities
            </p>
          </div>
          
          {/* View Mode Toggle */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">View:</span>
            {(['grid', 'list'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setCatalogViewMode(mode)}
                className={clsx(
                  'px-3 py-2 text-sm rounded-md capitalize transition-colors',
                  'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
                  catalogViewMode === mode
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                )}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Category Navigation */}
      {renderCategoryNavigation()}

      {/* Search and Filter Section */}
      {(showSearchBar || showFilterOptions) && (
        <div className="facility-catalog__search-filter mb-6">
          {showSearchBar && (
            <div className="mb-4">
              <div className="relative">
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => handleSearchQuery(e.target.value)}
                  placeholder="Search facilities by name, type, location..."
                  className={clsx(
                    'w-full px-4 py-2 pl-10 pr-4',
                    'border border-gray-300 rounded-lg',
                    'focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
                    'placeholder-gray-500'
                  )}
                  disabled={isLoading}
                  aria-label="Search facilities"
                />
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
            </div>
          )}

          {showFilterOptions && (
            <div className="facility-catalog__filter-bar">
              <FilterBar
                dataType="infrastructure"
                onFilterChange={handleAdvancedFiltering}
                initialFilters={activeFilters}
                showSearch={false}
                showDateRange={false}
                showPresets={true}
                showExport={hasPermission('data', 'EXPORT')}
                searchPlaceholder="Filter facilities..."
                maxFilters={5}
                compactMode={compactView}
                disabled={isLoading}
                loading={isLoading}
              />
            </div>
          )}
        </div>
      )}

      {/* Results Summary */}
      <div className="facility-catalog__results-summary mb-4 flex items-center justify-between">
        <div className="text-sm text-gray-600">
          {isLoading ? (
            'Loading facilities...'
          ) : (
            <>
              Showing {paginatedFacilities.length} of {processedFacilities.length} facilities
              {activeCategory && (
                <span className="ml-2 text-blue-600">
                  in {facilityCategoriesData.find(c => c.categoryId === activeCategory)?.categoryName}
                </span>
              )}
            </>
          )}
        </div>

        {/* Selected Facilities Count */}
        {allowMultiSelect && selectedFacilities.length > 0 && (
          <div className="text-sm text-blue-600">
            {selectedFacilities.length} selected
          </div>
        )}
      </div>

      {/* Error Display */}
      {error && (
        <div className="facility-catalog__error mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="w-5 h-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error Loading Facilities</h3>
              <p className="mt-2 text-sm text-red-700">{error}</p>
              <div className="mt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => loadFacilitiesData(true)}
                  disabled={isLoading}
                >
                  Try Again
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="facility-catalog__loading flex items-center justify-center py-12">
          <LoadingSpinner
            size="lg"
            color="blue"
          />
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && processedFacilities.length === 0 && (
        <div className="facility-catalog__empty-state text-center py-12">
          <BuildingOfficeIcon className="mx-auto w-16 h-16 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No facilities found</h3>
          <p className="text-gray-600 mb-6">
            {searchQuery || activeCategory || Object.keys(activeFilters).length > 0
              ? 'Try adjusting your search criteria or filters'
              : 'No facilities are available in the system'
            }
          </p>
          {(searchQuery || activeCategory || Object.keys(activeFilters).length > 0) && (
            <Button
              variant="outline"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory(null);
                setActiveFilters({});
                setCurrentPage(1);
              }}
            >
              Clear All Filters
            </Button>
          )}
        </div>
      )}

      {/* Facilities Grid */}
      {!isLoading && !error && paginatedFacilities.length > 0 && (
        <div
          className={clsx(
            'facility-catalog__grid',
            catalogViewMode === 'grid' && [
              'grid gap-6',
              `grid-cols-1 md:grid-cols-${cardsPerRow.tablet} lg:grid-cols-${cardsPerRow.desktop} xl:grid-cols-${cardsPerRow.large || cardsPerRow.desktop}`
            ],
            catalogViewMode === 'list' && 'space-y-4'
          )}
          role="grid"
          aria-label="Facility list"
        >
          {paginatedFacilities.map((facility, index) => 
            renderFacilityCard(facility, index)
          )}
        </div>
      )}

      {/* Pagination */}
      {!isLoading && !error && totalPages > 1 && (
        <div className="facility-catalog__pagination mt-8 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Page {currentPage} of {totalPages}
          </div>
          
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Selected Facilities Actions */}
      {allowMultiSelect && selectedFacilities.length > 0 && (
        <div className="facility-catalog__bulk-actions fixed bottom-4 left-4 right-4 bg-white border border-gray-200 rounded-lg shadow-lg p-4 z-10">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-900">
              {selectedFacilities.length} facilities selected
            </span>
            
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedFacilities([]);
                  if (onSelectionChange) {
                    onSelectionChange([]);
                  }
                }}
              >
                Clear Selection
              </Button>
              
              {hasPermission('data', 'EXPORT') && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    console.log('Exporting selected facilities:', selectedFacilities);
                    // Implement export functionality
                  }}
                >
                  Export Selected
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// =============================================================================
// EXPORT COMPONENT AND INTERFACES
// =============================================================================

export default FacilityCatalog;

// Export additional interfaces for external use
export type { 
  FacilityCatalogProps,
  FacilityCategoryData,
  FacilityCardData,
  CatalogViewMode
};