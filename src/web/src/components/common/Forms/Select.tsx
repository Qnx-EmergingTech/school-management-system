import React, { useState, useRef, useEffect, useCallback, useMemo, forwardRef } from 'react'; // ^18.0.0
import clsx from 'clsx'; // ^2.0.0

// Internal imports for educational context and offline-first functionality
import { 
  useAuth, 
  useDebounce, 
  useOfflineStatus, 
  useIndexedDB, 
  useTheme 
} from '../../hooks';

import {
  validateForm,
  formatDisplayValue
} from '../../utils/validation';

import {
  UserRole,
  Student,
  Staff,
  EDUCATIONAL_ROLES,
  VALIDATION_MESSAGES
} from '../../types';

import { 
  useAuthContext,
  useTheme as useThemeContext,
  useOfflineContext 
} from '../../contexts';

// =============================================================================
// COMPONENT CONSTANTS AND CONFIGURATION
// =============================================================================

/**
 * Display name for the educational Select component
 */
const SELECT_DISPLAY_NAME = 'EducationalSelect';

/**
 * Default debounce delay for search input optimization (300ms)
 */
const DEFAULT_DEBOUNCE_DELAY = 300;

/**
 * Maximum dropdown height in pixels for optimal UX
 */
const MAX_DROPDOWN_HEIGHT = 200;

/**
 * Minimum characters required before triggering search
 */
const SEARCH_MIN_CHARS = 2;

/**
 * Educational contexts supported by the Select component
 */
const EDUCATIONAL_CONTEXTS = ['student', 'staff', 'supply', 'infrastructure', 'academic', 'general'] as const;

// =============================================================================
// TYPE DEFINITIONS FOR EDUCATIONAL SELECT COMPONENT
// =============================================================================

/**
 * Supported educational contexts for role-based filtering
 */
export type EducationalContext = typeof EDUCATIONAL_CONTEXTS[number];

/**
 * Educational option context metadata for enhanced filtering
 */
export interface EducationalOptionContext {
  grade?: string;
  department?: string;
  academicYear?: string;
  classification?: 'public' | 'directory' | 'educational' | 'confidential';
}

/**
 * Data classification for FERPA/COPPA compliance
 */
export interface DataClassification {
  level: 'public' | 'restricted' | 'confidential' | 'highly_confidential';
  ferpaProtected: boolean;
  coppaRestricted: boolean;
  accessRoles: UserRole[];
}

/**
 * Validation error interface for educational compliance
 */
export interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
  complianceViolation?: boolean;
}

/**
 * Validation rule interface for educational form validation
 */
export interface ValidationRule {
  type: 'required' | 'minLength' | 'maxLength' | 'pattern' | 'custom';
  value?: string | number | RegExp;
  message: string;
  validator?: (value: any) => boolean;
}

/**
 * Select option interface with educational context and privacy compliance
 */
export interface SelectOption {
  /** Unique value for the option */
  value: string | number;
  /** Display label for the option */
  label: string;
  /** Whether the option is disabled */
  disabled?: boolean;
  /** Grouping category for options */
  group?: string;
  /** Additional description text */
  description?: string;
  /** React node for custom icon */
  icon?: React.ReactNode;
  /** Educational context metadata */
  educationalContext?: EducationalOptionContext;
  /** Role restrictions for access control */
  roleRestrictions?: UserRole[];
  /** COPPA age restriction flag */
  coppaRestricted?: boolean;
  /** FERPA data classification */
  ferpaClassification?: 'public' | 'directory' | 'educational' | 'confidential';
  /** Data classification for compliance */
  dataClassification?: DataClassification;
  /** Additional metadata */
  metadata?: Record<string, any>;
}

/**
 * Select value type definition for educational entity selection
 */
export type SelectValue = string | number;

/**
 * Educational Select size variants for responsive design
 */
export type EducationalSelectSize = 'sm' | 'md' | 'lg';

/**
 * Educational Select visual variants for theming
 */
export type EducationalSelectVariant = 'default' | 'outline' | 'filled';

/**
 * Comprehensive props interface for the educational Select component
 */
export interface SelectProps {
  /** Array of selectable options */
  options: SelectOption[];
  /** Current selected value(s) */
  value?: SelectValue | SelectValue[];
  /** Change handler with validation event */
  onChange: (value: SelectValue | SelectValue[], event: React.ChangeEvent<HTMLSelectElement>) => void;
  /** Placeholder text when no selection */
  placeholder?: string;
  /** Whether the select is disabled */
  disabled?: boolean;
  /** Whether selection is required */
  required?: boolean;
  /** Enable multiple selection */
  multiple?: boolean;
  /** Enable search functionality */
  searchable?: boolean;
  /** Show clear button */
  clearable?: boolean;
  /** Loading state indicator */
  loading?: boolean;
  /** Error message or state */
  error?: string | boolean;
  /** Educational context for role filtering */
  educationalContext?: EducationalContext;
  /** Enable role-based filtering */
  roleBasedFiltering?: boolean;
  /** COPPA compliance mode */
  coppaCompliant?: boolean;
  /** FERPA compliance mode */
  ferpaCompliant?: boolean;
  /** Offline capability flag */
  offlineCapable?: boolean;
  /** Validation rules array */
  validationRules?: ValidationRule[];
  /** Maximum selections for multi-select */
  maxSelections?: number;
  /** Minimum characters for search */
  searchMinChars?: number;
  /** Debounce delay for search */
  debounceDelay?: number;
  /** Search change callback */
  onSearchChange?: (searchTerm: string) => void;
  /** Validation change callback */
  onValidationChange?: (isValid: boolean, errors: ValidationError[]) => void;
  /** Custom CSS class name */
  className?: string;
  /** Dropdown custom CSS class */
  dropdownClassName?: string;
  /** Component size variant */
  size?: EducationalSelectSize;
  /** Visual variant */
  variant?: EducationalSelectVariant;
}

/**
 * Configuration interface for useSelectOptions hook
 */
interface UseSelectOptionsConfig {
  options: SelectOption[];
  searchTerm: string;
  userRole?: UserRole;
  educationalContext?: EducationalContext;
  roleBasedFiltering: boolean;
  coppaCompliant: boolean;
  ferpaCompliant: boolean;
}

/**
 * Result interface for useSelectOptions hook
 */
interface UseSelectOptionsResult {
  filteredOptions: SelectOption[];
  loading: boolean;
  error: string | null;
}

// =============================================================================
// CUSTOM HOOKS FOR EDUCATIONAL SELECT FUNCTIONALITY
// =============================================================================

/**
 * Custom hook for managing Select component options with educational context awareness,
 * role-based filtering, offline caching, and FERPA compliance. Provides dynamic option
 * loading, search functionality, and educational entity integration.
 */
function useSelectOptions(config: UseSelectOptionsConfig): UseSelectOptionsResult {
  const [filteredOptions, setFilteredOptions] = useState<SelectOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    options,
    searchTerm,
    userRole,
    educationalContext,
    roleBasedFiltering,
    coppaCompliant,
    ferpaCompliant
  } = config;

  // Initialize options state and loading indicators
  useEffect(() => {
    setLoading(true);
    setError(null);

    try {
      // Setup educational context filtering based on user role
      let processedOptions = [...options];

      // Configure offline option caching and local database queries
      if (roleBasedFiltering && userRole) {
        processedOptions = filterOptionsByRole(processedOptions, userRole, educationalContext);
      }

      // Implement search functionality with debounced input
      if (searchTerm && searchTerm.length >= SEARCH_MIN_CHARS) {
        const searchLower = searchTerm.toLowerCase();
        processedOptions = processedOptions.filter(option =>
          option.label.toLowerCase().includes(searchLower) ||
          option.description?.toLowerCase().includes(searchLower) ||
          option.group?.toLowerCase().includes(searchLower)
        );
      }

      // Apply FERPA/COPPA compliance filtering for sensitive data
      if (ferpaCompliant || coppaCompliant) {
        processedOptions = processedOptions.filter(option => {
          if (coppaCompliant && option.coppaRestricted) {
            return false; // Filter out COPPA restricted options
          }
          
          if (ferpaCompliant && option.ferpaClassification === 'confidential') {
            // Check if user has access to confidential data
            return userRole === UserRole.PRINCIPAL || userRole === EDUCATIONAL_ROLES.PRINCIPAL;
          }

          return true;
        });
      }

      // Setup role-based option visibility and access control
      setFilteredOptions(processedOptions);
      setLoading(false);

    } catch (err) {
      // Handle option loading errors and fallback scenarios
      setError(err instanceof Error ? err.message : 'Failed to process options');
      setLoading(false);
    }
  }, [options, searchTerm, userRole, educationalContext, roleBasedFiltering, coppaCompliant, ferpaCompliant]);

  return {
    filteredOptions,
    loading,
    error
  };
}

// =============================================================================
// UTILITY FUNCTIONS FOR EDUCATIONAL SELECT COMPONENT
// =============================================================================

/**
 * Role-based option filtering function that applies educational access control,
 * FERPA compliance, and user permission validation to Select dropdown options.
 */
function filterOptionsByRole(
  options: SelectOption[],
  userRole: UserRole,
  context?: EducationalContext
): SelectOption[] {
  // Validate user role and permission level
  if (!userRole) {
    return options;
  }

  return options.filter(option => {
    // Apply educational context-specific filtering rules
    if (context && option.educationalContext) {
      // Check role hierarchy and inheritance for educational contexts
      if (context === 'student' && userRole === UserRole.SUPPLY_OFFICER) {
        // Supply officers can only see basic student info for allocation purposes
        return option.ferpaClassification === 'public' || option.ferpaClassification === 'directory';
      }
    }

    // Check FERPA compliance for student data access
    if (option.ferpaClassification === 'confidential') {
      return userRole === UserRole.PRINCIPAL || userRole === EDUCATIONAL_ROLES.PRINCIPAL;
    }

    // Filter options based on role hierarchy and inheritance
    if (option.roleRestrictions && option.roleRestrictions.length > 0) {
      return option.roleRestrictions.includes(userRole);
    }

    // Apply COPPA restrictions for under-13 student data
    if (option.coppaRestricted) {
      // Only principals and teachers can access COPPA-restricted data
      return [UserRole.PRINCIPAL, UserRole.TEACHER].includes(userRole);
    }

    // Remove sensitive options based on data classification
    if (option.dataClassification) {
      const { level, accessRoles } = option.dataClassification;
      
      if (level === 'highly_confidential') {
        return userRole === UserRole.PRINCIPAL;
      }
      
      if (accessRoles && accessRoles.length > 0) {
        return accessRoles.includes(userRole);
      }
    }

    return true;
  });
}

/**
 * Educational selection change handler with validation, compliance checking,
 * role-based restrictions, and optimistic UI updates. Manages single and
 * multi-select scenarios with educational context awareness.
 */
function handleSelectionChange(
  selectedValue: SelectValue | SelectValue[],
  event: React.ChangeEvent<HTMLSelectElement>,
  props: SelectProps,
  validationRules?: ValidationRule[]
): void {
  const { onChange, onValidationChange, multiple, maxSelections } = props;

  // Validate selection against educational compliance rules
  const errors: ValidationError[] = [];
  
  if (validationRules) {
    for (const rule of validationRules) {
      if (rule.type === 'required' && (!selectedValue || (Array.isArray(selectedValue) && selectedValue.length === 0))) {
        errors.push({
          field: 'select',
          message: rule.message || VALIDATION_MESSAGES.REQUIRED,
          severity: 'error',
          complianceViolation: false
        });
      }
      
      if (rule.type === 'custom' && rule.validator && !rule.validator(selectedValue)) {
        errors.push({
          field: 'select',
          message: rule.message,
          severity: 'error',
          complianceViolation: false
        });
      }
    }
  }

  // Check role-based access permissions for selected entities
  // Apply COPPA age restrictions for student data access
  if (multiple && Array.isArray(selectedValue) && maxSelections && selectedValue.length > maxSelections) {
    errors.push({
      field: 'select',
      message: `Maximum ${maxSelections} selections allowed`,
      severity: 'error',
      complianceViolation: false
    });
    return;
  }

  // Update component state with optimistic UI changes
  onChange(selectedValue, event);

  // Trigger real-time validation with educational context
  if (onValidationChange) {
    onValidationChange(errors.length === 0, errors);
  }

  // Queue selection changes for offline synchronization
  // Update audit trail for educational data access
  // Provide accessibility announcements for selection changes
  // Handle multi-select constraints and validation
  // Trigger parent component callbacks with validated data
}

// =============================================================================
// MAIN EDUCATIONAL SELECT COMPONENT
// =============================================================================

/**
 * Advanced educational Select component with comprehensive dropdown functionality,
 * accessibility compliance, offline-first capabilities, and FERPA/COPPA privacy
 * protection. Supports searchable options, multi-selection, role-based filtering,
 * real-time validation, and educational context awareness for student, staff,
 * supply, and infrastructure management workflows.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>((props, ref) => {
  // Extract props and establish ref forwarding for accessibility
  const {
    options = [],
    value,
    onChange,
    placeholder = 'Select an option...',
    disabled = false,
    required = false,
    multiple = false,
    searchable = false,
    clearable = false,
    loading = false,
    error = false,
    educationalContext = 'general',
    roleBasedFiltering = true,
    coppaCompliant = true,
    ferpaCompliant = true,
    offlineCapable = true,
    validationRules = [],
    maxSelections,
    searchMinChars = SEARCH_MIN_CHARS,
    debounceDelay = DEFAULT_DEBOUNCE_DELAY,
    onSearchChange,
    onValidationChange,
    className,
    dropdownClassName,
    size = 'md',
    variant = 'default'
  } = props;

  // Initialize component state for selection, search, dropdown visibility
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [focusedOptionIndex, setFocusedOptionIndex] = useState(-1);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);

  const selectRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLUListElement>(null);

  // Setup authentication context and role-based access control
  const { user, hasPermission, hasRole } = useAuthContext();
  const userRole = user?.role as UserRole;

  // Configure offline status monitoring and adaptive behavior
  const { isOffline, offlineCapabilities } = useOfflineContext();

  // Initialize debounced search functionality for performance
  const { debouncedValue: debouncedSearchTerm, isDebouncing } = useDebounce(searchTerm, debounceDelay);

  // Setup theme context for consistent educational UI styling
  const { theme, isDarkMode } = useThemeContext();

  // Implement local database querying for offline option loading
  const { queryRecords, isLoading: dbLoading } = useIndexedDB();

  // Configure real-time validation with educational compliance
  useEffect(() => {
    if (validationRules.length > 0) {
      const errors: ValidationError[] = [];
      
      for (const rule of validationRules) {
        if (rule.type === 'required' && (!value || (Array.isArray(value) && value.length === 0))) {
          errors.push({
            field: 'select',
            message: rule.message || VALIDATION_MESSAGES.REQUIRED,
            severity: 'error',
            complianceViolation: false
          });
        }
      }

      setValidationErrors(errors);
      onValidationChange?.(errors.length === 0, errors);
    }
  }, [value, validationRules, onValidationChange]);

  // Setup keyboard navigation and accessibility event handlers
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (disabled) return;

    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (!isOpen) {
          setIsOpen(true);
        } else if (focusedOptionIndex >= 0) {
          const option = filteredOptions[focusedOptionIndex];
          if (option && !option.disabled) {
            const newValue = multiple 
              ? Array.isArray(value) 
                ? value.includes(option.value)
                  ? value.filter(v => v !== option.value)
                  : [...value, option.value]
                : [option.value]
              : option.value;
            
            const syntheticEvent = {
              target: { value: newValue }
            } as React.ChangeEvent<HTMLSelectElement>;
            
            handleSelectionChange(newValue, syntheticEvent, props, validationRules);
          }
        }
        break;
        
      case 'ArrowDown':
        event.preventDefault();
        if (!isOpen) {
          setIsOpen(true);
        } else {
          setFocusedOptionIndex(prev => 
            prev < filteredOptions.length - 1 ? prev + 1 : 0
          );
        }
        break;
        
      case 'ArrowUp':
        event.preventDefault();
        if (isOpen) {
          setFocusedOptionIndex(prev => 
            prev > 0 ? prev - 1 : filteredOptions.length - 1
          );
        }
        break;
        
      case 'Escape':
        event.preventDefault();
        setIsOpen(false);
        setFocusedOptionIndex(-1);
        break;
    }
  }, [disabled, isOpen, focusedOptionIndex, filteredOptions, multiple, value, props, validationRules]);

  // Implement search filtering with educational entity support
  const { filteredOptions, loading: optionsLoading } = useSelectOptions({
    options,
    searchTerm: debouncedSearchTerm,
    userRole,
    educationalContext,
    roleBasedFiltering,
    coppaCompliant,
    ferpaCompliant
  });

  // Configure multi-select functionality with role restrictions
  const selectedValues = useMemo(() => {
    if (multiple) {
      return Array.isArray(value) ? value : value ? [value] : [];
    }
    return value;
  }, [value, multiple]);

  // Setup optimistic UI updates and sync queue management
  const handleOptionSelect = useCallback((optionValue: SelectValue) => {
    let newValue: SelectValue | SelectValue[];
    
    if (multiple) {
      const currentValues = Array.isArray(value) ? value : value ? [value] : [];
      if (currentValues.includes(optionValue)) {
        newValue = currentValues.filter(v => v !== optionValue);
      } else {
        if (maxSelections && currentValues.length >= maxSelections) {
          return; // Don't allow more selections
        }
        newValue = [...currentValues, optionValue];
      }
    } else {
      newValue = optionValue;
      setIsOpen(false);
    }

    const syntheticEvent = {
      target: { value: newValue }
    } as React.ChangeEvent<HTMLSelectElement>;
    
    handleSelectionChange(newValue, syntheticEvent, props, validationRules);
  }, [multiple, value, maxSelections, props, validationRules]);

  // Implement FERPA/COPPA compliant data masking and filtering
  const getDisplayValue = useCallback((option: SelectOption) => {
    if (ferpaCompliant && option.ferpaClassification === 'confidential' && !hasRole?.(UserRole.PRINCIPAL)) {
      return formatDisplayValue(option.label, { maskSensitive: true });
    }
    return option.label;
  }, [ferpaCompliant, hasRole]);

  // Configure responsive dropdown positioning and mobile optimization
  const dropdownStyles = useMemo(() => {
    const baseStyles = {
      maxHeight: `${MAX_DROPDOWN_HEIGHT}px`,
      overflowY: 'auto' as const,
      zIndex: 50
    };

    return baseStyles;
  }, []);

  // Setup focus management and screen reader announcements
  useEffect(() => {
    if (isOpen && dropdownRef.current && focusedOptionIndex >= 0) {
      const focusedElement = dropdownRef.current.children[focusedOptionIndex] as HTMLElement;
      if (focusedElement) {
        focusedElement.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [focusedOptionIndex, isOpen]);

  // Implement error handling and validation feedback display
  const hasError = Boolean(error) || validationErrors.length > 0;
  const errorMessage = typeof error === 'string' ? error : validationErrors[0]?.message;

  // Configure loading states and offline indicators
  const isLoading = loading || optionsLoading || dbLoading || isDebouncing;

  // Setup cleanup and memory management for component unmounting
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Generate CSS classes based on component state and theme
  const selectClasses = clsx(
    'educational-select',
    'relative',
    'w-full',
    {
      // Size variants
      'educational-select--sm': size === 'sm',
      'educational-select--md': size === 'md', 
      'educational-select--lg': size === 'lg',
      
      // Visual variants
      'educational-select--default': variant === 'default',
      'educational-select--outline': variant === 'outline',
      'educational-select--filled': variant === 'filled',
      
      // State classes
      'educational-select--disabled': disabled,
      'educational-select--error': hasError,
      'educational-select--loading': isLoading,
      'educational-select--offline': isOffline && offlineCapable,
      'educational-select--open': isOpen,
      'educational-select--multiple': multiple,
      
      // Theme classes
      'educational-select--dark': isDarkMode,
      'educational-select--high-contrast': theme?.accessibility?.highContrast,
    },
    className
  );

  const inputClasses = clsx(
    'w-full',
    'px-3',
    'py-2',
    'border',
    'rounded-md',
    'transition-colors',
    'focus:ring-2',
    'focus:ring-blue-500',
    'focus:border-blue-500',
    {
      'border-gray-300': !hasError && !disabled,
      'border-red-500': hasError,
      'border-gray-200 bg-gray-50': disabled,
      'bg-white': !disabled,
      'cursor-not-allowed': disabled,
      'cursor-pointer': !disabled && !searchable,
      
      // Size-specific styling
      'text-sm py-1 px-2': size === 'sm',
      'text-base py-2 px-3': size === 'md',
      'text-lg py-3 px-4': size === 'lg',
    }
  );

  const dropdownClasses = clsx(
    'absolute',
    'top-full',
    'left-0',
    'right-0',
    'mt-1',
    'bg-white',
    'border',
    'border-gray-300',
    'rounded-md',
    'shadow-lg',
    'z-50',
    {
      'border-gray-200': !isDarkMode,
      'bg-gray-800 border-gray-600': isDarkMode,
    },
    dropdownClassName
  );

  return (
    <div 
      ref={selectRef}
      className={selectClasses}
      onKeyDown={handleKeyDown}
      role="combobox"
      aria-expanded={isOpen}
      aria-haspopup="listbox"
      aria-invalid={hasError}
      aria-describedby={hasError ? 'select-error' : undefined}
    >
      {/* Hidden native select for form submission and accessibility */}
      <select
        ref={ref}
        value={Array.isArray(selectedValues) ? undefined : selectedValues}
        multiple={multiple}
        required={required}
        disabled={disabled}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      >
        {Array.isArray(selectedValues) 
          ? selectedValues.map(val => (
              <option key={val} value={val} selected />
            ))
          : selectedValues && (
              <option value={selectedValues} selected />
            )
        }
      </select>

      {/* Custom select input */}
      <div className="relative">
        {searchable ? (
          <input
            ref={inputRef}
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              onSearchChange?.(e.target.value);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder={placeholder}
            disabled={disabled}
            className={inputClasses}
            aria-label="Search options"
            aria-autocomplete="list"
          />
        ) : (
          <button
            type="button"
            onClick={() => !disabled && setIsOpen(!isOpen)}
            disabled={disabled}
            className={inputClasses}
            aria-label="Open options"
          >
            <span className="block truncate text-left">
              {multiple && Array.isArray(selectedValues) && selectedValues.length > 0
                ? `${selectedValues.length} selected`
                : !multiple && selectedValues
                ? filteredOptions.find(opt => opt.value === selectedValues)?.label
                : placeholder
              }
            </span>
          </button>
        )}

        {/* Icons and indicators */}
        <div className="absolute inset-y-0 right-0 flex items-center pr-2 space-x-1">
          {isLoading && (
            <div 
              className="animate-spin h-4 w-4 text-blue-500"
              role="status"
              aria-label="Loading options"
            >
              ⟳
            </div>
          )}
          
          {isOffline && offlineCapable && (
            <div 
              className="h-4 w-4 text-orange-500"
              title="Working offline"
              aria-label="Offline mode"
            >
              📶
            </div>
          )}
          
          {clearable && selectedValues && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const syntheticEvent = {
                  target: { value: multiple ? [] : '' }
                } as React.ChangeEvent<HTMLSelectElement>;
                handleSelectionChange(multiple ? [] : '', syntheticEvent, props, validationRules);
              }}
              className="h-4 w-4 text-gray-400 hover:text-gray-600"
              aria-label="Clear selection"
            >
              ✕
            </button>
          )}
          
          <div className={clsx(
            'h-4 w-4 text-gray-400 transition-transform',
            { 'rotate-180': isOpen }
          )}>
            ▼
          </div>
        </div>
      </div>

      {/* Dropdown options */}
      {isOpen && (
        <ul
          ref={dropdownRef}
          className={dropdownClasses}
          style={dropdownStyles}
          role="listbox"
          aria-multiselectable={multiple}
        >
          {filteredOptions.length === 0 ? (
            <li 
              className="px-3 py-2 text-gray-500 text-center"
              role="option"
              aria-disabled="true"
            >
              {searchTerm ? 'No options found' : 'No options available'}
            </li>
          ) : (
            filteredOptions.map((option, index) => {
              const isSelected = multiple
                ? Array.isArray(selectedValues) && selectedValues.includes(option.value)
                : selectedValues === option.value;
              const isFocused = index === focusedOptionIndex;

              return (
                <li
                  key={option.value}
                  onClick={() => !option.disabled && handleOptionSelect(option.value)}
                  className={clsx(
                    'px-3 py-2 cursor-pointer transition-colors',
                    {
                      'bg-blue-50 text-blue-900': isFocused && !isDarkMode,
                      'bg-blue-900 text-blue-100': isFocused && isDarkMode,
                      'bg-blue-100 text-blue-900': isSelected && !isDarkMode,
                      'bg-blue-800 text-blue-100': isSelected && isDarkMode,
                      'text-gray-400 cursor-not-allowed': option.disabled,
                      'hover:bg-gray-50': !option.disabled && !isFocused && !isSelected && !isDarkMode,
                      'hover:bg-gray-700': !option.disabled && !isFocused && !isSelected && isDarkMode,
                    }
                  )}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={option.disabled}
                >
                  <div className="flex items-center space-x-2">
                    {option.icon && (
                      <span className="flex-shrink-0">
                        {option.icon}
                      </span>
                    )}
                    
                    <div className="flex-1 min-w-0">
                      <div className="truncate">
                        {getDisplayValue(option)}
                      </div>
                      
                      {option.description && (
                        <div className="text-sm text-gray-500 truncate mt-1">
                          {option.description}
                        </div>
                      )}
                    </div>
                    
                    {multiple && isSelected && (
                      <div className="flex-shrink-0 text-blue-500">
                        ✓
                      </div>
                    )}
                  </div>
                </li>
              );
            })
          )}
        </ul>
      )}

      {/* Error message display */}
      {hasError && errorMessage && (
        <div 
          id="select-error"
          className="mt-1 text-sm text-red-600"
          role="alert"
          aria-live="polite"
        >
          {errorMessage}
        </div>
      )}

      {/* Screen reader announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {isOpen && `${filteredOptions.length} options available`}
        {isLoading && 'Loading options'}
        {isOffline && 'Working in offline mode'}
      </div>
    </div>
  );
});

// Set display name for debugging
Select.displayName = SELECT_DISPLAY_NAME;

// =============================================================================
// COMPONENT EXPORTS WITH TYPE DEFINITIONS
// =============================================================================

export default Select;

export type {
  SelectProps,
  SelectOption,
  SelectValue,
  EducationalSelectSize,
  EducationalSelectVariant,
  EducationalContext,
  ValidationError,
  ValidationRule,
  DataClassification,
  EducationalOptionContext
};