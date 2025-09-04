/**
 * Specialized student filtering component for the School Management System PWA providing 
 * comprehensive student data filtering with educational context awareness, FERPA/COPPA 
 * compliance, and offline-first functionality. Implements role-based filtering options, 
 * real-time search with debouncing, multi-criteria filtering, and mobile-optimized 
 * interface for educational workflows. Integrates seamlessly with student management 
 * workflows while maintaining data privacy and educational compliance standards.
 * 
 * @fileoverview Advanced student filtering component with educational compliance
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // ^18.2.0
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from 'react';
import clsx from 'clsx'; // ^2.0.0

// Internal type imports for student data structures
import {
  Student,
  StudentFilter as IStudentFilter,
  GradeLevel,
  StudentStatus,
  DateRange
} from '../../types/student';

// Database query types for filtering operations
import {
  QueryFilter,
  FilterOperator
} from '../../types/database';

// Form components with educational context support
import { Input } from '../common/Forms/Input';
import { Select, type SelectOption } from '../common/Forms/Select';
import { DatePicker } from '../common/Forms/DatePicker';
import { Button } from '../common/Buttons/Button';

// Educational hooks for functionality
import { useDebounce } from '../../hooks/useDebounce';
import { usePermissions } from '../../hooks/usePermissions';
import { useLocalStorage } from '../../hooks/useLocalStorage';

// Utility functions for date and data formatting
import { formatDate } from '../../utils/dateTime';

// Validation constants for educational compliance
import {
  STUDENT_VALIDATION,
  VALIDATION_MESSAGES
} from '../../constants/validation';

// =============================================================================
// GLOBAL CONSTANTS FOR STUDENT FILTERING
// =============================================================================

/** Debounce delay for student search input in milliseconds */
const STUDENT_SEARCH_DEBOUNCE_DELAY = 500;

/** Maximum number of multi-select filter selections */
const MAX_FILTER_SELECTIONS = 10;

/** LocalStorage key for student filter preferences */
const STUDENT_FILTER_STORAGE_KEY = 'studentFilter_preferences';

/** Current academic year for default filtering */
const ACADEMIC_YEAR_CURRENT = `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`;

/** Grade level options for educational filtering */
const GRADE_LEVEL_OPTIONS: SelectOption[] = [
  { value: GradeLevel.KINDERGARTEN, label: 'Kindergarten', group: 'Elementary' },
  { value: GradeLevel.GRADE_1, label: '1st Grade', group: 'Elementary' },
  { value: GradeLevel.GRADE_2, label: '2nd Grade', group: 'Elementary' },
  { value: GradeLevel.GRADE_3, label: '3rd Grade', group: 'Elementary' },
  { value: GradeLevel.GRADE_4, label: '4th Grade', group: 'Elementary' },
  { value: GradeLevel.GRADE_5, label: '5th Grade', group: 'Elementary' },
  { value: GradeLevel.GRADE_6, label: '6th Grade', group: 'Middle School' },
  { value: GradeLevel.GRADE_7, label: '7th Grade', group: 'Middle School' },
  { value: GradeLevel.GRADE_8, label: '8th Grade', group: 'Middle School' },
  { value: GradeLevel.GRADE_9, label: '9th Grade', group: 'High School' },
  { value: GradeLevel.GRADE_10, label: '10th Grade', group: 'High School' },
  { value: GradeLevel.GRADE_11, label: '11th Grade', group: 'High School' },
  { value: GradeLevel.GRADE_12, label: '12th Grade', group: 'High School' }
];

/** Student status options for filtering */
const STUDENT_STATUS_OPTIONS: SelectOption[] = [
  { 
    value: StudentStatus.ACTIVE, 
    label: 'Active', 
    description: 'Currently enrolled students',
    ferpaClassification: 'directory'
  },
  { 
    value: StudentStatus.INACTIVE, 
    label: 'Inactive', 
    description: 'Temporarily inactive students',
    ferpaClassification: 'educational'
  },
  { 
    value: StudentStatus.GRADUATED, 
    label: 'Graduated', 
    description: 'Students who have graduated',
    ferpaClassification: 'educational'
  },
  { 
    value: StudentStatus.TRANSFERRED, 
    label: 'Transferred', 
    description: 'Students who have transferred',
    ferpaClassification: 'educational'
  },
  { 
    value: StudentStatus.WITHDRAWN, 
    label: 'Withdrawn', 
    description: 'Students who have withdrawn',
    ferpaClassification: 'confidential'
  }
];

// =============================================================================
// COMPONENT INTERFACES
// =============================================================================

/**
 * Student filter component props interface with educational context and compliance
 */
export interface StudentFilterProps {
  /** Callback function triggered when filter criteria changes */
  onFilterChange: (filters: QueryFilter[]) => void;
  /** Initial filter values for component setup */
  initialFilters?: IStudentFilter | undefined;
  /** Show advanced filtering options */
  showAdvancedFilters?: boolean;
  /** Enable compact mode for limited space layouts */
  compactMode?: boolean;
  /** Disable all filtering interactions */
  disabled?: boolean;
  /** Additional CSS class names */
  className?: string | undefined;
}

/**
 * Validation result interface for filter validation
 */
interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  complianceStatus: {
    ferpaCompliant: boolean;
    coppaCompliant: boolean;
  };
}

/**
 * Student filter preset interface for saved filter configurations
 */
interface FilterPreset {
  name: string;
  filters: IStudentFilter;
  created: Date;
  userRole: string;
  isDefault: boolean;
}

// =============================================================================
// MAIN COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Advanced student filtering component with educational compliance, role-based access control,
 * and offline-first functionality for comprehensive student data management.
 */
export const StudentFilter: React.FC<StudentFilterProps> = ({
  onFilterChange,
  initialFilters,
  showAdvancedFilters = true,
  compactMode = false,
  disabled = false,
  className
}) => {
  // =============================================================================
  // COMPONENT STATE AND HOOKS
  // =============================================================================

  // Filter state management
  const [searchTerm, setSearchTerm] = useState<string>(initialFilters?.searchTerm || '');
  const [selectedGradeLevels, setSelectedGradeLevels] = useState<GradeLevel[]>(
    initialFilters?.gradeLevels || []
  );
  const [selectedStatuses, setSelectedStatuses] = useState<StudentStatus[]>(
    initialFilters?.statuses || [StudentStatus.ACTIVE]
  );
  const [enrollmentDateRange, setEnrollmentDateRange] = useState<DateRange | null>(
    initialFilters?.enrollmentDateRange || null
  );
  const [hasSpecialNeeds, setHasSpecialNeeds] = useState<boolean | null>(
    initialFilters?.hasSpecialNeeds || null
  );
  const [ageRange, setAgeRange] = useState<{ min: number | null; max: number | null }>({
    min: initialFilters?.ageRange?.min || null,
    max: initialFilters?.ageRange?.max || null
  });

  // Component state
  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Refs for accessibility and focus management
  const searchInputRef = useRef<HTMLInputElement>(null);
  const filterFormRef = useRef<HTMLFormElement>(null);

  // Educational hooks for functionality and compliance
  const { hasPermission, userRole, checkStudentAccess } = usePermissions({
    cacheEnabled: true,
    educationalContext: {
      resource: 'student',
      operation: 'filter'
    }
  });

  // Debounced search with educational context
  const { debouncedValue: debouncedSearchTerm, isDebouncing } = useDebounce(
    searchTerm,
    {
      delay: STUDENT_SEARCH_DEBOUNCE_DELAY,
      educationalContext: 'student-search',
      userRole: userRole || 'teacher'
    }
  );

  // Persistent filter preferences with educational compliance
  const {
    value: savedPreferences,
    setValue: setSavedPreferences
  } = useLocalStorage<IStudentFilter>(
    STUDENT_FILTER_STORAGE_KEY,
    {
      searchTerm: '',
      gradeLevels: [],
      statuses: [StudentStatus.ACTIVE],
      enrollmentDateRange: null,
      hasSpecialNeeds: null,
      ageRange: null
    },
    {
      encrypted: true,
      educationalContext: {
        schoolId: 'current',
        userRole: userRole || 'teacher',
        academicYear: ACADEMIC_YEAR_CURRENT,
        complianceLevel: 'FERPA'
      }
    }
  );

  // =============================================================================
  // MEMOIZED COMPUTATIONS
  // =============================================================================

  /**
   * Determines available grade level options based on user role, school configuration, 
   * and academic year with role-based access control and educational context.
   */
  const getAvailableGradeLevels = useMemo((): SelectOption[] => {
    let availableOptions = [...GRADE_LEVEL_OPTIONS];

    // Apply role-based filtering
    if (!hasPermission('student:read:all')) {
      // Filter based on teacher assignments or limited access
      if (userRole === 'teacher') {
        // In a real implementation, this would filter based on assigned classes
        availableOptions = availableOptions.filter(option => 
          ['KINDERGARTEN', 'GRADE_1', 'GRADE_2', 'GRADE_3', 'GRADE_4', 'GRADE_5'].includes(option.value as string)
        );
      }
    }

    // Sort in educational progression order
    return availableOptions.sort((a, b) => {
      const gradeOrder = Object.values(GradeLevel);
      return gradeOrder.indexOf(a.value as GradeLevel) - gradeOrder.indexOf(b.value as GradeLevel);
    });
  }, [hasPermission, userRole]);

  /**
   * Builds optimized database query from active student filters with educational context,
   * RBAC constraints, and FERPA compliance for secure student data retrieval.
   */
  const buildStudentQuery = useMemo((): QueryFilter[] => {
    const filters: QueryFilter[] = [];

    // Search term filter for names and IDs with FERPA compliance
    if (debouncedSearchTerm && debouncedSearchTerm.trim().length > 0) {
      const searchValue = debouncedSearchTerm.trim();
      
      // Check if search term might be a student ID
      if (/^\d+$/.test(searchValue) || searchValue.toUpperCase().startsWith('STU')) {
        filters.push({
          field: 'studentId',
          operator: FilterOperator.CONTAINS,
          value: searchValue
        });
      } else {
        // Full-text search for names with privacy protection
        filters.push({
          field: 'fullName',
          operator: FilterOperator.CONTAINS,
          value: searchValue
        });
      }
    }

    // Grade level filter
    if (selectedGradeLevels.length > 0) {
      filters.push({
        field: 'gradeLevel',
        operator: FilterOperator.IN,
        value: selectedGradeLevels
      });
    }

    // Status filter
    if (selectedStatuses.length > 0) {
      filters.push({
        field: 'status',
        operator: FilterOperator.IN,
        value: selectedStatuses
      });
    }

    // Enrollment date range filter
    if (enrollmentDateRange) {
      if (enrollmentDateRange.startDate) {
        filters.push({
          field: 'enrollmentDate',
          operator: FilterOperator.GREATER_THAN_OR_EQUAL,
          value: enrollmentDateRange.startDate
        });
      }
      if (enrollmentDateRange.endDate) {
        filters.push({
          field: 'enrollmentDate',
          operator: FilterOperator.LESS_THAN_OR_EQUAL,
          value: enrollmentDateRange.endDate
        });
      }
    }

    // Special needs filter with privacy protection
    if (hasSpecialNeeds !== null && hasPermission('student:read:special_needs')) {
      filters.push({
        field: 'hasSpecialNeeds',
        operator: FilterOperator.EQUALS,
        value: hasSpecialNeeds
      });
    }

    // Age range filter with COPPA compliance
    if (ageRange.min !== null) {
      filters.push({
        field: 'age',
        operator: FilterOperator.GREATER_THAN_OR_EQUAL,
        value: ageRange.min
      });
    }
    if (ageRange.max !== null) {
      filters.push({
        field: 'age',
        operator: FilterOperator.LESS_THAN_OR_EQUAL,
        value: ageRange.max
      });
    }

    // Apply automatic role-based access constraints
    if (userRole === 'teacher') {
      filters.push({
        field: 'assignedTeachers',
        operator: FilterOperator.CONTAINS,
        value: userRole // Would be actual teacher ID in real implementation
      });
    }

    return filters;
  }, [
    debouncedSearchTerm,
    selectedGradeLevels,
    selectedStatuses,
    enrollmentDateRange,
    hasSpecialNeeds,
    ageRange,
    hasPermission,
    userRole
  ]);

  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================

  /**
   * Processes student search input changes with debouncing, educational validation,
   * and FERPA compliance checking for secure and efficient student search.
   */
  const handleSearchChange = useCallback((searchTerm: string): void => {
    // Validate search term length
    if (searchTerm.length > 100) {
      return; // Prevent excessively long search terms
    }

    // Apply FERPA-compliant search restrictions
    if (searchTerm.length > 0 && searchTerm.length < 2) {
      return; // Require minimum search length for privacy
    }

    // Update search state
    setSearchTerm(searchTerm);

    // Add to recent searches if valid and not empty
    if (searchTerm.trim().length >= 2 && !recentSearches.includes(searchTerm.trim())) {
      setRecentSearches(prev => [searchTerm.trim(), ...prev.slice(0, 4)]);
    }

    // Trigger accessibility announcement
    if (searchInputRef.current) {
      searchInputRef.current.setAttribute('aria-describedby', 
        searchTerm.length > 0 ? 'search-status' : ''
      );
    }
  }, [recentSearches]);

  /**
   * Manages grade level filter changes with educational validation, multi-selection 
   * support, and role-based access restrictions for comprehensive grade filtering.
   */
  const handleGradeLevelChange = useCallback((selectedGradeLevels: GradeLevel[]): void => {
    // Validate selection count
    if (selectedGradeLevels.length > MAX_FILTER_SELECTIONS) {
      return;
    }

    // Apply role-based restrictions
    const availableGrades = getAvailableGradeLevels.map(option => option.value);
    const validSelections = selectedGradeLevels.filter(grade => 
      availableGrades.includes(grade)
    );

    setSelectedGradeLevels(validSelections);

    // Persist preferences
    setSavedPreferences(prev => prev ? {
      ...prev,
      gradeLevels: validSelections
    } : null);
  }, [getAvailableGradeLevels, setSavedPreferences]);

  /**
   * Processes student status filter changes with lifecycle validation and 
   * educational workflow support for comprehensive status-based filtering.
   */
  const handleStatusChange = useCallback((selectedStatuses: StudentStatus[]): void => {
    // Validate against StudentStatus enumeration
    const validStatuses = selectedStatuses.filter(status => 
      Object.values(StudentStatus).includes(status)
    );

    // Apply role-based status visibility restrictions
    const accessibleStatuses = validStatuses.filter(status => {
      if (status === StudentStatus.WITHDRAWN && !hasPermission('student:read:withdrawn')) {
        return false;
      }
      return true;
    });

    setSelectedStatuses(accessibleStatuses.length > 0 ? accessibleStatuses : [StudentStatus.ACTIVE]);

    // Update preferences
    setSavedPreferences(prev => prev ? {
      ...prev,
      statuses: accessibleStatuses
    } : null);
  }, [hasPermission, setSavedPreferences]);

  /**
   * Manages enrollment date range filtering with academic calendar validation
   * and FERPA compliance for secure educational date-based filtering.
   */
  const handleDateRangeChange = useCallback((dateRange: DateRange): void => {
    // Validate date range logical consistency
    if (dateRange.startDate && dateRange.endDate && dateRange.startDate > dateRange.endDate) {
      return; // Invalid date range
    }

    // Apply FERPA data retention limitations
    const minDate = new Date();
    minDate.setFullYear(minDate.getFullYear() - 7); // 7-year retention policy

    if (dateRange.startDate && dateRange.startDate < minDate) {
      return; // Outside retention policy
    }

    setEnrollmentDateRange(dateRange);

    // Update preferences
    setSavedPreferences(prev => prev ? {
      ...prev,
      enrollmentDateRange: dateRange
    } : null);
  }, [setSavedPreferences]);

  /**
   * Manages special needs filtering with IEP/504 plan awareness and privacy protection
   * for secure special education data access with enhanced compliance.
   */
  const handleSpecialNeedsFilter = useCallback((hasSpecialNeeds: boolean): void => {
    // Validate permissions for special needs data
    if (!hasPermission('student:read:special_needs')) {
      console.warn('Insufficient permissions for special needs data access');
      return;
    }

    setHasSpecialNeeds(hasSpecialNeeds);

    // Log access for compliance
    console.info('Special education data access requested', {
      timestamp: new Date().toISOString(),
      userRole,
      hasSpecialNeeds
    });

    // Update preferences with privacy protection
    setSavedPreferences(prev => prev ? {
      ...prev,
      hasSpecialNeeds
    } : null);
  }, [hasPermission, userRole, setSavedPreferences]);

  /**
   * Resets all student filters to default state while preserving role-based 
   * constraints and user preferences for consistent filtering experience.
   */
  const clearAllFilters = useCallback((): void => {
    // Reset all filter states
    setSearchTerm('');
    setSelectedGradeLevels([]);
    setSelectedStatuses([StudentStatus.ACTIVE]);
    setEnrollmentDateRange(null);
    setHasSpecialNeeds(null);
    setAgeRange({ min: null, max: null });

    // Clear validation state
    setValidationResult(null);

    // Update local storage with cleared state
    setSavedPreferences({
      searchTerm: '',
      gradeLevels: [],
      statuses: [StudentStatus.ACTIVE],
      enrollmentDateRange: null,
      hasSpecialNeeds: null,
      ageRange: null
    });

    // Focus search input for accessibility
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }

    // Trigger accessibility announcement
    if (filterFormRef.current) {
      const announcement = document.createElement('div');
      announcement.setAttribute('aria-live', 'polite');
      announcement.className = 'sr-only';
      announcement.textContent = 'All student filters have been cleared';
      filterFormRef.current.appendChild(announcement);
      setTimeout(() => announcement.remove(), 1000);
    }
  }, [setSavedPreferences]);

  /**
   * Validates filter combination for logical consistency and educational compliance
   * with comprehensive FERPA and COPPA compliance checking.
   */
  const validateFilterCombination = useCallback(async (filters: IStudentFilter): Promise<ValidationResult> => {
    const errors: string[] = [];
    const warnings: string[] = [];
    let ferpaCompliant = true;
    let coppaCompliant = true;

    try {
      setIsValidating(true);

      // Validate search term
      if (filters.searchTerm && filters.searchTerm.length > 100) {
        errors.push('Search term is too long');
      }

      // Validate grade level selection
      if (filters.gradeLevels && filters.gradeLevels.length > MAX_FILTER_SELECTIONS) {
        errors.push(`Maximum ${MAX_FILTER_SELECTIONS} grade levels can be selected`);
      }

      // Validate date range
      if (filters.enrollmentDateRange) {
        const { startDate, endDate } = filters.enrollmentDateRange;
        if (startDate && endDate && startDate > endDate) {
          errors.push('Start date must be before end date');
        }
      }

      // Check FERPA compliance
      if (filters.hasSpecialNeeds !== null && !hasPermission('student:read:special_needs')) {
        errors.push('Insufficient permissions to filter by special needs');
        ferpaCompliant = false;
      }

      // Check COPPA compliance for age filtering
      if (filters.ageRange && (filters.ageRange.min !== null || filters.ageRange.max !== null)) {
        if (filters.ageRange.min !== null && filters.ageRange.min < STUDENT_VALIDATION.AGE.COPPA_THRESHOLD) {
          warnings.push('Filtering by age under 13 requires enhanced privacy protection');
        }
      }

      return {
        isValid: errors.length === 0,
        errors,
        warnings,
        complianceStatus: {
          ferpaCompliant,
          coppaCompliant
        }
      };
    } catch (error) {
      console.error('Filter validation error:', error);
      return {
        isValid: false,
        errors: ['Validation error occurred'],
        warnings: [],
        complianceStatus: {
          ferpaCompliant: false,
          coppaCompliant: false
        }
      };
    } finally {
      setIsValidating(false);
    }
  }, [hasPermission]);

  /**
   * Saves current student filter configuration as a named preset for future use
   * with educational metadata and compliance tracking.
   */
  const saveFilterPreset = useCallback(async (presetName: string): Promise<void> => {
    if (!presetName.trim() || presetName.length > 50) {
      throw new Error('Invalid preset name');
    }

    const preset: FilterPreset = {
      name: presetName.trim(),
      filters: {
        searchTerm,
        gradeLevels: selectedGradeLevels,
        statuses: selectedStatuses,
        enrollmentDateRange,
        hasSpecialNeeds,
        ageRange
      },
      created: new Date(),
      userRole: userRole || 'teacher',
      isDefault: false
    };

    // Save to local storage (in real implementation, this would sync to server)
    const existingPresets = JSON.parse(localStorage.getItem('studentFilterPresets') || '[]');
    const updatedPresets = [...existingPresets.filter((p: FilterPreset) => p.name !== presetName), preset];
    localStorage.setItem('studentFilterPresets', JSON.stringify(updatedPresets));

    console.info('Filter preset saved:', preset.name);
  }, [
    searchTerm,
    selectedGradeLevels,
    selectedStatuses,
    enrollmentDateRange,
    hasSpecialNeeds,
    ageRange,
    userRole
  ]);

  // =============================================================================
  // EFFECTS
  // =============================================================================

  // Trigger filter change callback when filters update
  useEffect(() => {
    const filters = buildStudentQuery;
    onFilterChange(filters);
  }, [buildStudentQuery, onFilterChange]);

  // Validate filters when they change
  useEffect(() => {
    const currentFilters: IStudentFilter = {
      searchTerm,
      gradeLevels: selectedGradeLevels,
      statuses: selectedStatuses,
      enrollmentDateRange,
      hasSpecialNeeds,
      ageRange
    };

    validateFilterCombination(currentFilters).then(setValidationResult);
  }, [
    searchTerm,
    selectedGradeLevels,
    selectedStatuses,
    enrollmentDateRange,
    hasSpecialNeeds,
    ageRange,
    validateFilterCombination
  ]);

  // Load saved preferences on mount
  useEffect(() => {
    if (savedPreferences && !initialFilters) {
      setSearchTerm(savedPreferences.searchTerm || '');
      setSelectedGradeLevels(savedPreferences.gradeLevels || []);
      setSelectedStatuses(savedPreferences.statuses || [StudentStatus.ACTIVE]);
      setEnrollmentDateRange(savedPreferences.enrollmentDateRange);
      setHasSpecialNeeds(savedPreferences.hasSpecialNeeds);
      setAgeRange(savedPreferences.ageRange || { min: null, max: null });
    }
  }, [savedPreferences, initialFilters]);

  // =============================================================================
  // COMPONENT RENDER
  // =============================================================================

  const containerClasses = clsx(
    'student-filter',
    'bg-white rounded-lg shadow-sm border border-gray-200 p-6',
    'space-y-6',
    {
      'student-filter--compact': compactMode,
      'student-filter--disabled': disabled,
      'opacity-50 pointer-events-none': disabled
    },
    className
  );

  const gridClasses = clsx(
    'grid gap-4',
    compactMode ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
  );

  return (
    <div className={containerClasses} role="search" aria-label="Student Filter">
      <form ref={filterFormRef} onSubmit={(e) => e.preventDefault()}>
        {/* Filter Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Filter Students</h3>
            <p className="text-sm text-gray-600 mt-1">
              Search and filter student records with educational compliance
            </p>
          </div>
          
          {/* Filter Actions */}
          <div className="flex items-center space-x-2">
            {isDebouncing && (
              <div className="text-xs text-blue-600 flex items-center">
                <div className="animate-spin h-3 w-3 border border-blue-600 border-t-transparent rounded-full mr-1" />
                Searching...
              </div>
            )}
            
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAllFilters}
              disabled={disabled}
              ariaLabel="Clear all student filters"
            >
              Clear All
            </Button>
          </div>
        </div>

        {/* Main Filter Controls */}
        <div className={gridClasses}>
          {/* Search Input */}
          <div className="col-span-full">
            <Input
              ref={searchInputRef}
              name="search"
              label="Search Students"
              placeholder="Search by name or student ID..."
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              disabled={disabled}
              educationalContext={{
                dataType: 'student',
                userRole: userRole || 'teacher',
                schoolContext: {
                  schoolId: 'current',
                  districtId: 'current',
                  academicYear: ACADEMIC_YEAR_CURRENT
                },
                complianceLevel: 'high',
                ferpaRequired: true,
                coppaRequired: false
              }}
              realTimeValidation={false}
              touchOptimized={true}
              size="medium"
              className="w-full"
            />
          </div>

          {/* Grade Level Filter */}
          <div>
            <Select
              options={getAvailableGradeLevels}
              value={selectedGradeLevels}
              onChange={(values) => handleGradeLevelChange(values as GradeLevel[])}
              placeholder="Select grade levels..."
              disabled={disabled}
              multiple={true}
              searchable={true}
              clearable={true}
              maxSelections={MAX_FILTER_SELECTIONS}
              educationalContext="student"
              roleBasedFiltering={true}
              ferpaCompliant={true}
              size="md"
            />
          </div>

          {/* Status Filter */}
          <div>
            <Select
              options={STUDENT_STATUS_OPTIONS}
              value={selectedStatuses}
              onChange={(values) => handleStatusChange(values as StudentStatus[])}
              placeholder="Select status..."
              disabled={disabled}
              multiple={true}
              clearable={false}
              educationalContext="student"
              roleBasedFiltering={true}
              ferpaCompliant={true}
              size="md"
            />
          </div>

          {/* Enrollment Date Range - Advanced Filters Only */}
          {showAdvancedFilters && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Enrollment Date Range
              </label>
              <div className="space-y-2">
                <DatePicker
                  value={enrollmentDateRange?.startDate || null}
                  onChange={(date) => handleDateRangeChange({
                    ...enrollmentDateRange,
                    startDate: date
                  } as DateRange)}
                  placeholder="Start date"
                  disabled={disabled}
                  educationalContext="academic-calendar"
                  enableAcademicYearValidation={true}
                  academicYear={ACADEMIC_YEAR_CURRENT}
                  size="medium"
                  maxDate={enrollmentDateRange?.endDate || undefined}
                />
                <DatePicker
                  value={enrollmentDateRange?.endDate || null}
                  onChange={(date) => handleDateRangeChange({
                    ...enrollmentDateRange,
                    endDate: date
                  } as DateRange)}
                  placeholder="End date"
                  disabled={disabled}
                  educationalContext="academic-calendar"
                  enableAcademicYearValidation={true}
                  academicYear={ACADEMIC_YEAR_CURRENT}
                  size="medium"
                  minDate={enrollmentDateRange?.startDate || undefined}
                />
              </div>
            </div>
          )}
        </div>

        {/* Advanced Filters Section */}
        {showAdvancedFilters && (
          <div className="border-t border-gray-200 pt-6">
            <h4 className="text-md font-medium text-gray-800 mb-4">Advanced Filters</h4>
            
            <div className={gridClasses}>
              {/* Special Needs Filter */}
              {hasPermission('student:read:special_needs') && (
                <div>
                  <Select
                    options={[
                      { value: true, label: 'Has Special Needs', ferpaClassification: 'confidential' },
                      { value: false, label: 'No Special Needs', ferpaClassification: 'educational' }
                    ]}
                    value={hasSpecialNeeds}
                    onChange={(value) => handleSpecialNeedsFilter(value as boolean)}
                    placeholder="Special needs status..."
                    disabled={disabled}
                    clearable={true}
                    educationalContext="student"
                    ferpaCompliant={true}
                    size="md"
                  />
                </div>
              )}

              {/* Age Range Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Age Range
                </label>
                <div className="flex space-x-2">
                  <Input
                    name="minAge"
                    type="number"
                    label="Min Age"
                    value={ageRange.min?.toString() || ''}
                    onChange={(e) => setAgeRange(prev => ({
                      ...prev,
                      min: e.target.value ? parseInt(e.target.value) : null
                    }))}
                    disabled={disabled}
                    placeholder="Min"
                    size="small"
                    min={STUDENT_VALIDATION.AGE.MIN_AGE}
                    max={STUDENT_VALIDATION.AGE.MAX_AGE}
                  />
                  <Input
                    name="maxAge"
                    type="number"
                    label="Max Age"
                    value={ageRange.max?.toString() || ''}
                    onChange={(e) => setAgeRange(prev => ({
                      ...prev,
                      max: e.target.value ? parseInt(e.target.value) : null
                    }))}
                    disabled={disabled}
                    placeholder="Max"
                    size="small"
                    min={ageRange.min || STUDENT_VALIDATION.AGE.MIN_AGE}
                    max={STUDENT_VALIDATION.AGE.MAX_AGE}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Validation Status */}
        {validationResult && (!validationResult.isValid || validationResult.warnings.length > 0) && (
          <div className="mt-4 p-4 rounded-md border">
            {validationResult.errors.length > 0 && (
              <div className="mb-3">
                <h5 className="text-sm font-medium text-red-800 mb-2">Filter Errors:</h5>
                <ul className="text-sm text-red-700 space-y-1">
                  {validationResult.errors.map((error, index) => (
                    <li key={index} className="flex items-center">
                      <span className="mr-2">•</span>
                      {error}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            
            {validationResult.warnings.length > 0 && (
              <div>
                <h5 className="text-sm font-medium text-yellow-800 mb-2">Compliance Notices:</h5>
                <ul className="text-sm text-yellow-700 space-y-1">
                  {validationResult.warnings.map((warning, index) => (
                    <li key={index} className="flex items-center">
                      <span className="mr-2">⚠</span>
                      {warning}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Compliance Status Indicators */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <div className="flex items-center space-x-4 text-xs">
            <div className="flex items-center">
              <span className={clsx(
                'w-2 h-2 rounded-full mr-2',
                validationResult?.complianceStatus.ferpaCompliant ? 'bg-green-400' : 'bg-red-400'
              )} />
              <span className="text-gray-600">FERPA Compliant</span>
            </div>
            
            <div className="flex items-center">
              <span className={clsx(
                'w-2 h-2 rounded-full mr-2',
                validationResult?.complianceStatus.coppaCompliant ? 'bg-green-400' : 'bg-red-400'
              )} />
              <span className="text-gray-600">COPPA Compliant</span>
            </div>
            
            {isValidating && (
              <div className="flex items-center text-blue-600">
                <div className="animate-spin h-3 w-3 border border-blue-600 border-t-transparent rounded-full mr-2" />
                <span>Validating...</span>
              </div>
            )}
          </div>

          {/* Active Filters Count */}
          <div className="text-xs text-gray-500">
            {buildStudentQuery.length} active {buildStudentQuery.length === 1 ? 'filter' : 'filters'}
          </div>
        </div>

        {/* Hidden status announcements for screen readers */}
        <div id="search-status" className="sr-only" aria-live="polite">
          {isDebouncing ? 'Searching for students...' : ''}
        </div>
      </form>
    </div>
  );
};

// Set display name for debugging
StudentFilter.displayName = 'StudentFilter';

// Export interfaces for external use
export type { StudentFilterProps };

// Default export
export default StudentFilter;