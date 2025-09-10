// React v18.0.0 - Core React functionality for component state management, lifecycle, and accessibility features
import React, { 
  useState, 
  useEffect, 
  useCallback, 
  useMemo, 
  useRef, 
  forwardRef,
  ReactNode 
} from 'react';

// Internal imports for educational functionality and compliance
import { useDebounce } from '../../../hooks/useDebounce';
import { useTheme } from '../../../contexts/ThemeContext';
import { validateForm, validateRequired } from '../../../utils/validation';
import { VALIDATION_MESSAGES } from '../../../constants/validation';
import { handleError } from '../../../utils/errorHandling';

// Global constants for educational accessibility and touch-friendly design
const CHECKBOX_MIN_TOUCH_TARGET = 44; // Minimum touch target size in pixels for educational accessibility
const CHECKBOX_DEBOUNCE_DELAY = 150; // Debounce delay for checkbox changes in milliseconds
const ACCESSIBILITY_ANNOUNCEMENT_DELAY = 100; // Delay for screen reader announcements in milliseconds

// Educational checkbox styling variants map
const EDUCATIONAL_CHECKBOX_VARIANTS = {
  default: {
    base: 'relative inline-flex items-center cursor-pointer focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-2',
    checkbox: 'w-5 h-5 text-blue-600 bg-white border-2 border-gray-300 rounded focus:ring-blue-500 focus:ring-2',
    label: 'ml-3 text-sm font-medium text-gray-700 select-none',
    description: 'ml-8 text-xs text-gray-500',
    error: 'ml-8 text-xs text-red-600 font-medium'
  },
  educational: {
    base: 'relative inline-flex items-center cursor-pointer focus-within:ring-2 focus-within:ring-green-500 focus-within:ring-offset-2',
    checkbox: 'w-6 h-6 text-green-600 bg-white border-2 border-green-300 rounded-md focus:ring-green-500 focus:ring-2',
    label: 'ml-4 text-base font-medium text-gray-800 select-none',
    description: 'ml-10 text-sm text-gray-600',
    error: 'ml-10 text-sm text-red-700 font-semibold'
  },
  compliance: {
    base: 'relative inline-flex items-center cursor-pointer focus-within:ring-2 focus-within:ring-yellow-500 focus-within:ring-offset-2',
    checkbox: 'w-6 h-6 text-yellow-600 bg-white border-2 border-yellow-400 rounded focus:ring-yellow-500 focus:ring-2',
    label: 'ml-4 text-base font-semibold text-gray-900 select-none',
    description: 'ml-10 text-sm text-gray-700 font-medium',
    error: 'ml-10 text-sm text-red-800 font-bold'
  }
};

// =============================================================================
// TYPE DEFINITIONS FOR EDUCATIONAL CHECKBOX SYSTEM
// =============================================================================

/**
 * Educational context interface providing role-based configuration and compliance requirements
 */
export interface EducationalContext {
  /** Current user role for educational permissions and styling */
  userRole: 'PRINCIPAL' | 'TEACHER' | 'SUPPLY_OFFICER' | 'DISTRICT_ADMIN';
  /** School context information for data scoping */
  schoolContext: {
    schoolId: string;
    schoolName: string;
    districtId: string;
  };
  /** Educational data compliance level requirements */
  complianceLevel: 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  /** Accessibility requirements configuration */
  accessibilityRequirements: {
    screenReaderRequired: boolean;
    highContrastMode: boolean;
    keyboardNavigationOnly: boolean;
    textScalingFactor: number;
  };
}

/**
 * Validation result interface with educational compliance status
 */
export interface ValidationResult {
  /** Validation success status */
  isValid: boolean;
  /** Array of validation error messages */
  errors: string[];
  /** Educational compliance validation results */
  compliance: {
    ferpaCompliant: boolean;
    coppaCompliant: boolean;
    dataPrivacyValidated: boolean;
  };
  /** Field-specific validation details */
  fieldValidation?: Record<string, boolean>;
}

/**
 * Checkbox validation rules interface with educational compliance requirements
 */
export interface CheckboxValidationRules {
  /** Whether the checkbox is required */
  required?: boolean;
  /** Custom required field message */
  requiredMessage?: string;
  /** Educational compliance validation rules */
  educationalCompliance?: {
    ferpaRequired?: boolean;
    coppaRequired?: boolean;
    parentalConsentRequired?: boolean;
    dataRetentionPeriod?: number;
  };
  /** Custom validation function with educational context */
  customValidator?: (value: boolean, context: EducationalContext) => ValidationResult;
}

/**
 * Checkbox group validation rules interface for multiple selection scenarios
 */
export interface CheckboxGroupValidationRules {
  /** Minimum number of selections required */
  minSelections?: number;
  /** Maximum number of selections allowed */
  maxSelections?: number;
  /** Custom validation message for selection count */
  selectionMessage?: string;
  /** Educational compliance rules for group selections */
  educationalCompliance?: CheckboxValidationRules['educationalCompliance'];
}

/**
 * Individual checkbox option configuration interface with educational metadata
 */
export interface CheckboxOption {
  /** Unique value for the checkbox option */
  value: string;
  /** Display label for the checkbox option */
  label: string | ReactNode;
  /** Optional description text */
  description?: string;
  /** Whether this option is disabled */
  disabled?: boolean;
  /** Educational metadata for compliance and reporting */
  educationalMetadata?: {
    dataCategory: 'PERSONAL' | 'ACADEMIC' | 'BEHAVIORAL' | 'MEDICAL' | 'ADMINISTRATIVE';
    sensitivityLevel: 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED';
    complianceFlags: string[];
  };
}

/**
 * Educational metadata interface for compliance tracking and reporting
 */
export interface EducationalMetadata {
  /** Type of educational data being collected */
  dataType: 'STUDENT_INFO' | 'PARENT_INFO' | 'ACADEMIC_RECORD' | 'ATTENDANCE' | 'BEHAVIORAL';
  /** Data sensitivity classification */
  sensitivity: 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED';
  /** Required compliance certifications */
  requiredCompliance: ('FERPA' | 'COPPA' | 'PPRA' | 'STATE_PRIVACY')[];
  /** Data retention requirements in days */
  retentionPeriod: number;
  /** Audit trail requirements */
  auditRequired: boolean;
}

/**
 * TypeScript interface for checkbox component props with educational context and accessibility
 */
export interface CheckboxProps {
  /** Unique identifier for the checkbox */
  id?: string;
  /** Form field name */
  name?: string;
  /** Checkbox value when checked */
  value?: string;
  /** Controlled checked state */
  checked?: boolean;
  /** Default checked state for uncontrolled component */
  defaultChecked?: boolean;
  /** Indeterminate state for partial selections */
  indeterminate?: boolean;
  /** Whether the checkbox is disabled */
  disabled?: boolean;
  /** Whether the checkbox is required */
  required?: boolean;
  /** Checkbox label content */
  label?: string | ReactNode;
  /** Additional description text */
  description?: string;
  /** Error message to display */
  error?: string;
  /** Additional CSS classes */
  className?: string;
  /** Checkbox size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Visual variant for educational context */
  variant?: 'default' | 'educational' | 'compliance';
  /** Educational context for compliance and theming */
  educationalContext?: EducationalContext;
  /** Change event handler */
  onChange?: (checked: boolean, event: React.ChangeEvent<HTMLInputElement>) => void;
  /** Validation result handler */
  onValidation?: (result: ValidationResult) => void;
  /** Validation rules configuration */
  validationRules?: CheckboxValidationRules;
  /** Debounce delay override */
  debounceDelay?: number;
  /** Accessibility label override */
  'aria-label'?: string;
  /** Accessibility description reference */
  'aria-describedby'?: string;
  /** Accessibility invalid state */
  'aria-invalid'?: boolean;
  /** Test identifier */
  'data-testid'?: string;
}

/**
 * TypeScript interface for checkbox group component props with educational multi-selection
 */
export interface CheckboxGroupProps {
  /** Form field name for the group */
  name: string;
  /** Group label content */
  label?: string | ReactNode;
  /** Additional description for the group */
  description?: string;
  /** Array of checkbox options */
  options: CheckboxOption[];
  /** Array of selected values */
  value?: string[];
  /** Default selected values */
  defaultValue?: string[];
  /** Whether any selection is required */
  required?: boolean;
  /** Whether all options are disabled */
  disabled?: boolean;
  /** Error message for the group */
  error?: string;
  /** Layout orientation */
  orientation?: 'horizontal' | 'vertical';
  /** Minimum selections required */
  minSelections?: number;
  /** Maximum selections allowed */
  maxSelections?: number;
  /** Educational context for compliance */
  educationalContext?: EducationalContext;
  /** Change handler with selected values */
  onChange?: (value: string[], event: React.ChangeEvent<HTMLInputElement>) => void;
  /** Group validation result handler */
  onValidation?: (result: ValidationResult) => void;
  /** Group validation rules */
  validationRules?: CheckboxGroupValidationRules;
  /** Additional CSS classes */
  className?: string;
}

// =============================================================================
// UTILITY FUNCTIONS FOR EDUCATIONAL CHECKBOX OPERATIONS
// =============================================================================

/**
 * Generates unique, accessible checkbox IDs with educational context and compliance namespacing
 */
export const generateCheckboxId = (
  baseId: string,
  groupId?: string,
  context?: EducationalContext
): string => {
  // Validate baseId parameter for educational naming conventions
  if (!baseId || typeof baseId !== 'string') {
    throw new Error('Base ID is required and must be a string');
  }

  // Apply educational context prefix for proper namespacing
  const contextPrefix = context ? `${context.schoolContext.schoolId}-` : 'edu-';
  
  // Include group identifier if part of checkbox group
  const groupPrefix = groupId ? `${groupId}-` : '';
  
  // Generate timestamp-based suffix for uniqueness
  const timestamp = Date.now().toString(36);
  
  // Return fully qualified checkbox ID with educational compliance
  return `${contextPrefix}${groupPrefix}${baseId}-${timestamp}`;
};

/**
 * Validates checkbox values against educational requirements and FERPA compliance
 */
export const validateCheckboxValue = (
  value: boolean | boolean[],
  rules: CheckboxValidationRules,
  context?: EducationalContext
): ValidationResult => {
  const errors: string[] = [];
  let ferpaCompliant = true;
  let coppaCompliant = true;
  let dataPrivacyValidated = true;

  // Validate value type against expected checkbox value format
  if (typeof value !== 'boolean' && !Array.isArray(value)) {
    errors.push('Invalid checkbox value format');
    return {
      isValid: false,
      errors,
      compliance: { ferpaCompliant: false, coppaCompliant: false, dataPrivacyValidated: false }
    };
  }

  // Check required field validation for educational forms
  if (rules.required) {
    if (Array.isArray(value)) {
      if (value.length === 0 || !value.some(Boolean)) {
        errors.push(rules.requiredMessage || VALIDATION_MESSAGES.REQUIRED);
      }
    } else if (!value) {
      errors.push(rules.requiredMessage || VALIDATION_MESSAGES.REQUIRED);
    }
  }

  // Validate educational consent requirements (COPPA/FERPA)
  if (rules.educationalCompliance) {
    const compliance = rules.educationalCompliance;
    
    if (compliance.ferpaRequired && !value) {
      errors.push('FERPA consent is required for student data processing');
      ferpaCompliant = false;
    }
    
    if (compliance.coppaRequired && !value) {
      errors.push('COPPA parental consent is required for students under 13');
      coppaCompliant = false;
    }
    
    if (compliance.parentalConsentRequired && !value) {
      errors.push('Parental consent is required for this educational service');
      dataPrivacyValidated = false;
    }
  }

  // Apply educational context-specific validation rules
  if (context && rules.customValidator) {
    const customResult = rules.customValidator(value as boolean, context);
    if (!customResult.isValid) {
      errors.push(...customResult.errors);
      ferpaCompliant = ferpaCompliant && customResult.compliance.ferpaCompliant;
      coppaCompliant = coppaCompliant && customResult.compliance.coppaCompliant;
      dataPrivacyValidated = dataPrivacyValidated && customResult.compliance.dataPrivacyValidated;
    }
  }

  // Return comprehensive validation result with educational context
  return {
    isValid: errors.length === 0,
    errors,
    compliance: {
      ferpaCompliant,
      coppaCompliant,
      dataPrivacyValidated
    }
  };
};

/**
 * Formats checkbox labels with educational context and accessibility attributes
 */
export const formatCheckboxLabel = (
  label: string,
  required: boolean = false,
  context?: EducationalContext,
  a11yOptions?: {
    includeRequiredIndicator?: boolean;
    includeComplianceInfo?: boolean;
  }
): ReactNode => {
  // Validate label text against educational content guidelines
  if (!label || typeof label !== 'string') {
    return null;
  }

  const options = {
    includeRequiredIndicator: true,
    includeComplianceInfo: context?.complianceLevel !== 'NONE',
    ...a11yOptions
  };

  return (
    <span className="flex items-center gap-1">
      {/* Primary label text with educational formatting */}
      <span className="text-gray-900">{label}</span>
      
      {/* Required field indicator with accessibility attributes */}
      {required && options.includeRequiredIndicator && (
        <span 
          className="text-red-500 font-bold ml-1"
          aria-label="required field"
          role="img"
        >
          *
        </span>
      )}
      
      {/* Educational compliance information indicator */}
      {options.includeComplianceInfo && context?.complianceLevel === 'HIGH' && (
        <span 
          className="inline-flex items-center px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded-full ml-2"
          aria-label="FERPA/COPPA compliance required"
        >
          🛡️
        </span>
      )}
    </span>
  );
};

/**
 * Handles checkbox change events with educational validation, debouncing, and accessibility
 */
export const handleCheckboxChange = async (
  event: React.ChangeEvent<HTMLInputElement>,
  config: {
    onChange?: (checked: boolean, event: React.ChangeEvent<HTMLInputElement>) => void;
    onValidation?: (result: ValidationResult) => void;
    validationRules?: CheckboxValidationRules;
    educationalContext?: EducationalContext;
    debounceDelay?: number;
  }
): Promise<void> => {
  try {
    // Extract checkbox value and validate event target
    const checked = event.target.checked;
    const { onChange, onValidation, validationRules, educationalContext } = config;

    // Validate checkbox value against educational requirements
    if (validationRules) {
      const validationResult = validateCheckboxValue(checked, validationRules, educationalContext);
      
      // Trigger validation result handler
      if (onValidation) {
        onValidation(validationResult);
      }

      // Handle educational compliance logging
      if (educationalContext && !validationResult.isValid) {
        const complianceErrors = validationResult.errors.filter(error => 
          error.includes('FERPA') || error.includes('COPPA')
        );
        
        if (complianceErrors.length > 0) {
          await handleError(new Error(`Compliance validation failed: ${complianceErrors.join(', ')}`), {
            educationalContext: {
              userId: 'current-user', // Would be populated from auth context
              schoolId: educationalContext.schoolContext.schoolId,
              entityType: 'checkbox_validation',
              complianceImpact: 'HIGH' as any
            },
            userRole: educationalContext.userRole as any,
            notifyUser: true
          });
        }
      }
    }

    // Trigger parent component change handlers with validation results
    if (onChange) {
      onChange(checked, event);
    }

  } catch (error) {
    // Handle error states and accessibility feedback
    console.error('Checkbox change handling failed:', error);
    await handleError(error as Error, {
      educationalContext: {
        userId: 'current-user',
        schoolId: config.educationalContext?.schoolContext.schoolId || 'unknown',
        entityType: 'checkbox_error'
      },
      notifyUser: true
    });
  }
};

// =============================================================================
// MAIN CHECKBOX COMPONENT
// =============================================================================

/**
 * Primary accessible checkbox component with educational context, FERPA/COPPA compliance,
 * and comprehensive validation for the School Management System PWA
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(({
  id,
  name,
  value = '',
  checked,
  defaultChecked,
  indeterminate = false,
  disabled = false,
  required = false,
  label,
  description,
  error,
  className = '',
  size = 'md',
  variant = 'default',
  educationalContext,
  onChange,
  onValidation,
  validationRules,
  debounceDelay = CHECKBOX_DEBOUNCE_DELAY,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  'data-testid': testId,
  ...props
}, ref) => {
  // =============================================================================
  // STATE MANAGEMENT AND REFS
  // =============================================================================
  
  // Internal state for uncontrolled component behavior
  const [internalChecked, setInternalChecked] = useState(defaultChecked || false);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [hasUserInteracted, setHasUserInteracted] = useState(false);
  
  // Refs for accessibility and DOM manipulation
  const inputRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  
  // Combine external ref with internal ref
  const combinedRef = useCallback((element: HTMLInputElement | null) => {
    if (inputRef.current) {
      inputRef.current = element;
    }
    if (typeof ref === 'function') {
      ref(element);
    } else if (ref) {
      ref.current = element;
    }
  }, [ref]);

  // =============================================================================
  // HOOKS AND CONTEXT
  // =============================================================================
  
  // Educational theming with accessibility compliance and role-based styling
  const { theme, settings } = useTheme();
  
  // Performance optimization with network-aware debouncing
  const debouncedOnChange = useDebounce(
    useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
      handleCheckboxChange(event, {
        onChange,
        onValidation: (result) => {
          setValidationResult(result);
          if (onValidation) {
            onValidation(result);
          }
        },
        validationRules,
        educationalContext,
        debounceDelay
      });
    }, [onChange, onValidation, validationRules, educationalContext, debounceDelay]),
    debounceDelay,
    {
      educationalContext: educationalContext ? {
        userRole: educationalContext.userRole,
        priority: 'MEDIUM',
        networkSensitive: false
      } : undefined
    }
  );

  // =============================================================================
  // COMPUTED VALUES AND MEMOIZATION
  // =============================================================================
  
  // Generate unique ID with educational context
  const checkboxId = useMemo(() => 
    id || generateCheckboxId(name || 'checkbox', undefined, educationalContext),
    [id, name, educationalContext]
  );
  
  // Determine if checkbox is controlled or uncontrolled
  const isControlled = checked !== undefined;
  const currentChecked = isControlled ? checked : internalChecked;
  
  // Build styling classes based on theme and educational context
  const variantStyles = useMemo(() => {
    const baseVariant = EDUCATIONAL_CHECKBOX_VARIANTS[variant];
    const themeAdjustments = {
      ...baseVariant,
      // Apply high contrast mode if enabled
      checkbox: settings.accessibility.highContrast 
        ? `${baseVariant.checkbox} border-4 border-black`
        : baseVariant.checkbox,
      // Scale text based on accessibility requirements
      label: educationalContext?.accessibilityRequirements.textScalingFactor 
        ? `${baseVariant.label} text-${size === 'lg' ? 'lg' : size === 'sm' ? 'sm' : 'base'}`
        : baseVariant.label
    };
    
    return themeAdjustments;
  }, [variant, settings, educationalContext, size]);

  // Calculate touch target size for educational devices
  const touchTargetSize = useMemo(() => {
    const baseSize = size === 'lg' ? 48 : size === 'sm' ? 40 : CHECKBOX_MIN_TOUCH_TARGET;
    return Math.max(baseSize, CHECKBOX_MIN_TOUCH_TARGET);
  }, [size]);

  // Build comprehensive ARIA attributes
  const ariaAttributes = useMemo(() => {
    const attributes: Record<string, any> = {
      'aria-checked': indeterminate ? 'mixed' : currentChecked,
      'aria-required': required,
      'aria-invalid': ariaInvalid || (validationResult && !validationResult.isValid) || !!error,
      'aria-label': ariaLabel || (typeof label === 'string' ? label : undefined),
    };
    
    // Build describedBy references
    const describedByIds: string[] = [];
    if (ariaDescribedBy) describedByIds.push(ariaDescribedBy);
    if (description) describedByIds.push(`${checkboxId}-description`);
    if (error || (validationResult && !validationResult.isValid)) {
      describedByIds.push(`${checkboxId}-error`);
    }
    
    if (describedByIds.length > 0) {
      attributes['aria-describedby'] = describedByIds.join(' ');
    }
    
    return attributes;
  }, [indeterminate, currentChecked, required, ariaInvalid, validationResult, error, ariaLabel, label, ariaDescribedBy, description, checkboxId]);

  // =============================================================================
  // EFFECTS AND EVENT HANDLERS
  // =============================================================================
  
  // Handle indeterminate state
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);
  
  // Validate on mount and value changes
  useEffect(() => {
    if (hasUserInteracted && validationRules) {
      const result = validateCheckboxValue(currentChecked, validationRules, educationalContext);
      setValidationResult(result);
      if (onValidation) {
        onValidation(result);
      }
    }
  }, [currentChecked, validationRules, educationalContext, onValidation, hasUserInteracted]);

  // Handle controlled/uncontrolled state changes
  const handleChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setHasUserInteracted(true);
    
    if (!isControlled) {
      setInternalChecked(event.target.checked);
    }
    
    // Apply debounced change handling
    debouncedOnChange.current(event);
  }, [isControlled, debouncedOnChange]);

  // Handle keyboard navigation for accessibility
  const handleKeyDown = useCallback((event: React.KeyboardEvent<HTMLInputElement>) => {
    // Space key should toggle checkbox (handled by browser)
    // Enter key should also toggle for educational accessibility
    if (event.key === 'Enter' && !disabled) {
      event.preventDefault();
      const syntheticEvent = {
        ...event,
        target: { ...event.target, checked: !currentChecked },
        currentTarget: event.currentTarget
      } as React.ChangeEvent<HTMLInputElement>;
      handleChange(syntheticEvent);
    }
  }, [disabled, currentChecked, handleChange]);

  // =============================================================================
  // RENDER COMPONENT
  // =============================================================================
  
  return (
    <div 
      className={`
        ${variantStyles.base}
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        ${className}
      `}
      style={{ minHeight: touchTargetSize }}
      data-testid={testId}
    >
      <div className="flex items-start">
        {/* Hidden checkbox input for form submission and accessibility */}
        <input
          ref={combinedRef}
          type="checkbox"
          id={checkboxId}
          name={name}
          value={value}
          checked={currentChecked}
          disabled={disabled}
          required={required}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          className="sr-only"
          {...ariaAttributes}
          {...props}
        />
        
        {/* Visual checkbox representation */}
        <label
          htmlFor={checkboxId}
          className={`
            ${variantStyles.checkbox}
            ${disabled ? 'cursor-not-allowed bg-gray-100' : 'cursor-pointer hover:bg-gray-50'}
            ${currentChecked ? 'bg-current border-current' : 'bg-white'}
            ${indeterminate ? 'bg-current border-current' : ''}
            transition-colors duration-200 flex items-center justify-center
          `}
          style={{ 
            minWidth: touchTargetSize, 
            minHeight: touchTargetSize,
            width: size === 'lg' ? '28px' : size === 'sm' ? '20px' : '24px',
            height: size === 'lg' ? '28px' : size === 'sm' ? '20px' : '24px'
          }}
        >
          {/* Checkmark or indeterminate indicator */}
          {currentChecked && !indeterminate && (
            <svg 
              className="w-4 h-4 text-white" 
              fill="currentColor" 
              viewBox="0 0 20 20"
              aria-hidden="true"
            >
              <path 
                fillRule="evenodd" 
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                clipRule="evenodd" 
              />
            </svg>
          )}
          
          {indeterminate && (
            <svg 
              className="w-4 h-4 text-white" 
              fill="currentColor" 
              viewBox="0 0 20 20"
              aria-hidden="true"
            >
              <path 
                fillRule="evenodd" 
                d="M4 10a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1z" 
                clipRule="evenodd" 
              />
            </svg>
          )}
        </label>
        
        {/* Label and description content */}
        <div className="flex-1 min-w-0">
          {label && (
            <label 
              htmlFor={checkboxId}
              className={`
                ${variantStyles.label}
                ${disabled ? 'cursor-not-allowed text-gray-400' : 'cursor-pointer'}
              `}
            >
              {typeof label === 'string' 
                ? formatCheckboxLabel(label, required, educationalContext)
                : label
              }
            </label>
          )}
          
          {description && (
            <div
              ref={descriptionRef}
              id={`${checkboxId}-description`}
              className={variantStyles.description}
            >
              {description}
            </div>
          )}
          
          {/* Error message display */}
          {(error || (validationResult && !validationResult.isValid)) && (
            <div
              ref={errorRef}
              id={`${checkboxId}-error`}
              className={variantStyles.error}
              role="alert"
              aria-live="polite"
            >
              {error || (validationResult?.errors.join(', '))}
            </div>
          )}
          
          {/* Educational compliance notices */}
          {educationalContext?.complianceLevel === 'HIGH' && validationResult?.compliance && (
            <div className="ml-8 mt-1 text-xs text-gray-500 flex items-center gap-1">
              <span aria-hidden="true">🛡️</span>
              <span>
                FERPA: {validationResult.compliance.ferpaCompliant ? '✓' : '✗'} | 
                COPPA: {validationResult.compliance.coppaCompliant ? '✓' : '✗'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

// Set display name for debugging
Checkbox.displayName = 'Checkbox';

// =============================================================================
// CHECKBOX GROUP COMPONENT
// =============================================================================

/**
 * Checkbox group component for multiple selection scenarios in educational forms
 * with comprehensive validation and educational context support
 */
export const CheckboxGroup: React.FC<CheckboxGroupProps> = ({
  name,
  label,
  description,
  options,
  value = [],
  defaultValue = [],
  required = false,
  disabled = false,
  error,
  orientation = 'vertical',
  minSelections = 0,
  maxSelections,
  educationalContext,
  onChange,
  onValidation,
  validationRules,
  className = ''
}) => {
  // =============================================================================
  // STATE AND REFS
  // =============================================================================
  
  const [internalValue, setInternalValue] = useState<string[]>(defaultValue);
  const [groupValidation, setGroupValidation] = useState<ValidationResult | null>(null);
  const groupRef = useRef<HTMLFieldSetElement>(null);
  const isControlled = value !== undefined;
  const currentValue = isControlled ? value : internalValue;

  // =============================================================================
  // MEMOIZED VALUES
  // =============================================================================
  
  const groupId = useMemo(() => 
    generateCheckboxId(name, 'group', educationalContext),
    [name, educationalContext]
  );

  // Validate group selections
  const validateGroup = useCallback((selectedValues: string[]) => {
    const errors: string[] = [];
    let isValid = true;

    // Check minimum selections
    if (required && selectedValues.length === 0) {
      errors.push(VALIDATION_MESSAGES.REQUIRED);
      isValid = false;
    }

    if (minSelections > 0 && selectedValues.length < minSelections) {
      errors.push(`Please select at least ${minSelections} option${minSelections > 1 ? 's' : ''}`);
      isValid = false;
    }

    // Check maximum selections
    if (maxSelections && selectedValues.length > maxSelections) {
      errors.push(`Please select no more than ${maxSelections} option${maxSelections > 1 ? 's' : ''}`);
      isValid = false;
    }

    // Educational compliance validation
    const compliance = {
      ferpaCompliant: true,
      coppaCompliant: true,
      dataPrivacyValidated: true
    };

    if (validationRules?.educationalCompliance) {
      const complianceRules = validationRules.educationalCompliance;
      
      if (complianceRules.ferpaRequired && selectedValues.length === 0) {
        errors.push('FERPA consent acknowledgment is required');
        compliance.ferpaCompliant = false;
        isValid = false;
      }
      
      if (complianceRules.coppaRequired && selectedValues.length === 0) {
        errors.push('COPPA parental consent is required');
        compliance.coppaCompliant = false;
        isValid = false;
      }
    }

    return {
      isValid,
      errors,
      compliance
    };
  }, [required, minSelections, maxSelections, validationRules]);

  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================
  
  const handleOptionChange = useCallback((optionValue: string, checked: boolean, event: React.ChangeEvent<HTMLInputElement>) => {
    let newValue: string[];
    
    if (checked) {
      newValue = [...currentValue, optionValue];
    } else {
      newValue = currentValue.filter(val => val !== optionValue);
    }

    // Update internal state if uncontrolled
    if (!isControlled) {
      setInternalValue(newValue);
    }

    // Validate group selections
    const validationResult = validateGroup(newValue);
    setGroupValidation(validationResult);
    
    if (onValidation) {
      onValidation(validationResult);
    }

    // Call parent onChange
    if (onChange) {
      onChange(newValue, event);
    }
  }, [currentValue, isControlled, validateGroup, onValidation, onChange]);

  // =============================================================================
  // EFFECTS
  // =============================================================================
  
  // Validate on mount and when value changes
  useEffect(() => {
    const validationResult = validateGroup(currentValue);
    setGroupValidation(validationResult);
    if (onValidation) {
      onValidation(validationResult);
    }
  }, [currentValue, validateGroup, onValidation]);

  // =============================================================================
  // RENDER GROUP
  // =============================================================================
  
  return (
    <fieldset
      ref={groupRef}
      className={`border-0 p-0 m-0 ${className}`}
      aria-invalid={!!(error || (groupValidation && !groupValidation.isValid))}
    >
      {/* Group label and description */}
      {label && (
        <legend className="text-base font-medium text-gray-900 mb-3">
          {typeof label === 'string' 
            ? formatCheckboxLabel(label, required, educationalContext)
            : label
          }
        </legend>
      )}
      
      {description && (
        <div className="text-sm text-gray-600 mb-4">
          {description}
        </div>
      )}
      
      {/* Checkbox options */}
      <div 
        className={`
          space-y-3
          ${orientation === 'horizontal' ? 'sm:flex sm:space-x-6 sm:space-y-0' : ''}
        `}
        role="group"
        aria-labelledby={label ? `${groupId}-legend` : undefined}
      >
        {options.map((option, index) => (
          <Checkbox
            key={option.value}
            id={`${groupId}-${option.value}`}
            name={`${name}[]`}
            value={option.value}
            checked={currentValue.includes(option.value)}
            disabled={disabled || option.disabled}
            label={option.label}
            description={option.description}
            educationalContext={educationalContext}
            onChange={(checked, event) => handleOptionChange(option.value, checked, event)}
            variant={educationalContext?.complianceLevel === 'HIGH' ? 'compliance' : 'educational'}
            data-testid={`${name}-option-${index}`}
          />
        ))}
      </div>
      
      {/* Group error message */}
      {(error || (groupValidation && !groupValidation.isValid)) && (
        <div
          className="mt-2 text-sm text-red-600 font-medium"
          role="alert"
          aria-live="polite"
        >
          {error || groupValidation?.errors.join(', ')}
        </div>
      )}
      
      {/* Selection count display */}
      {(minSelections > 0 || maxSelections) && (
        <div className="mt-2 text-xs text-gray-500">
          {currentValue.length} selected
          {minSelections > 0 && ` (minimum: ${minSelections})`}
          {maxSelections && ` (maximum: ${maxSelections})`}
        </div>
      )}
      
      {/* Educational compliance status */}
      {educationalContext?.complianceLevel === 'HIGH' && groupValidation?.compliance && (
        <div className="mt-2 text-xs text-gray-500 flex items-center gap-1">
          <span aria-hidden="true">🛡️</span>
          <span>
            Group Compliance - FERPA: {groupValidation.compliance.ferpaCompliant ? '✓' : '✗'} | 
            COPPA: {groupValidation.compliance.coppaCompliant ? '✓' : '✗'}
          </span>
        </div>
      )}
    </fieldset>
  );
};

// Set display name for debugging
CheckboxGroup.displayName = 'CheckboxGroup';

// =============================================================================
// DEFAULT EXPORT
// =============================================================================

export default Checkbox;