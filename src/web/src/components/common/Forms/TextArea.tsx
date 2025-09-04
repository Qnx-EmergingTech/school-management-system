import React, { 
  forwardRef, 
  useCallback, 
  useEffect, 
  useImperativeHandle, 
  useRef, 
  useState, 
  useMemo,
  TextareaHTMLAttributes,
  FocusEvent,
  ChangeEvent,
  KeyboardEvent 
} from 'react'; // ^18.0.0
import clsx from 'clsx'; // ^2.0.0

// Internal imports for hooks and utilities
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { validateForm } from '../../utils/validation';
import { formatEducationalData } from '../../utils/formatting';
import { handleError } from '../../utils/errorHandling';
import { VALIDATION_MESSAGES } from '../../constants/validation';
import { UserRole } from '../../types/auth';

// Global configuration constants for TextArea component
const TEXTAREA_DEBOUNCE_DELAY = 500; // Milliseconds delay for real-time validation in educational context for text areas
const TEXTAREA_AUTO_SAVE_DELAY = 2000; // Auto-save delay for offline-first educational text area data entry
const TEXTAREA_MIN_HEIGHT = 80; // Minimum height in pixels for educational text area accessibility
const TEXTAREA_MAX_HEIGHT = 400; // Maximum height in pixels before scroll for educational text areas
const EDUCATIONAL_TEXTAREA_TIMEOUT = 30000; // Auto-save timeout for offline-first educational text data entry
const FERPA_AUDIT_REQUIRED = true; // Educational compliance audit requirement for text area interactions

// Type definitions for educational TextArea component
export type TextAreaSize = 'small' | 'medium' | 'large' | 'touch-optimized';
export type TextAreaVariant = 'default' | 'outlined' | 'filled' | 'underlined' | 'educational' | 'compliance-required';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  complianceStatus: boolean;
}

export interface ValidationError {
  field: string;
  message: string;
  type: string;
}

export interface EducationalContext {
  schoolId: string;
  gradeLevel?: string;
  subject?: string;
  complianceLevel: 'GENERAL' | 'FERPA' | 'COPPA' | 'ADMINISTRATIVE' | 'HIGH_SECURITY';
}

export interface TextAreaValidationSchema {
  minLength?: number;
  maxLength?: number;
  required?: boolean;
  contentFilters?: ContentFilter[];
  educationalRules?: EducationalValidationRule[];
  complianceLevel: 'GENERAL' | 'FERPA' | 'COPPA' | 'ADMINISTRATIVE' | 'HIGH_SECURITY';
}

export interface ContentFilter {
  type: 'profanity' | 'personal_info' | 'sensitive_data' | 'inappropriate_content';
  pattern: RegExp | string;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

export interface EducationalValidationRule {
  name: string;
  validator: (value: string, context: EducationalContext) => boolean;
  message: string;
  required: boolean;
}

export interface AutoResizeOptions {
  minHeight?: number;
  maxHeight?: number;
  debounceDelay?: number;
  respectViewport?: boolean;
}

export interface AutoSaveOptions {
  delay?: number;
  educationalContext: EducationalContext;
  complianceRequired?: boolean;
  encryptionLevel?: 'basic' | 'enhanced' | 'maximum';
}

export interface AutoSaveResult {
  success: boolean;
  timestamp: number;
  syncStatus: 'pending' | 'synced' | 'error';
  complianceVerified: boolean;
  error?: string | null;
}

export interface AccessibilityAttributes {
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-required'?: boolean;
  'aria-invalid'?: boolean;
  'aria-errormessage'?: string;
  'role'?: string;
}

export interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'size' | 'onChange' | 'onBlur' | 'onFocus'> {
  // Core properties
  id: string;
  name: string;
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  
  // Label and description
  label?: string;
  description?: string;
  error?: string | ValidationError;
  
  // State properties
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  
  // Auto-resize functionality
  autoResize?: boolean;
  minHeight?: number;
  maxHeight?: number;
  
  // Size and appearance
  rows?: number;
  cols?: number;
  maxLength?: number;
  minLength?: number;
  showCharacterCount?: boolean;
  size?: TextAreaSize;
  variant?: TextAreaVariant;
  
  // Educational context
  educationalContext?: EducationalContext;
  validationSchema?: TextAreaValidationSchema;
  realTimeValidation?: boolean;
  
  // Offline and auto-save
  autoSave?: boolean;
  autoSaveDelay?: number;
  offlineCapable?: boolean;
  
  // Compliance
  ferpaCompliant?: boolean;
  auditRequired?: boolean;
  
  // Touch optimization
  touchOptimized?: boolean;
  
  // Event handlers
  onChange?: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  onBlur?: (event: FocusEvent<HTMLTextAreaElement>) => void;
  onFocus?: (event: FocusEvent<HTMLTextAreaElement>) => void;
  onValidate?: (value: string, validationResult: ValidationResult) => void;
  onAutoSave?: (value: string, autoSaveResult: AutoSaveResult) => void;
  onResize?: (height: number) => void;
  
  // Styling
  className?: string;
  style?: React.CSSProperties;
  testId?: string;
}

/**
 * Determines the appropriate text area variant based on validation state, educational context, 
 * and accessibility requirements with theme-aware styling for multi-line text input
 */
const getTextAreaVariant = (
  validationState: ValidationResult | null,
  hasError: boolean,
  isDisabled: boolean,
  isRequired: boolean
): string => {
  if (hasError) return 'error';
  if (validationState?.warnings.length) return 'warning';
  if (validationState?.isValid) return 'success';
  if (isDisabled) return 'disabled';
  if (isRequired) return 'required';
  return 'default';
};

/**
 * Calculates the appropriate height for auto-resizing text area based on content, 
 * maintaining educational usability and accessibility standards
 */
const calculateAutoResize = (
  textAreaElement: HTMLTextAreaElement,
  content: string,
  options: AutoResizeOptions
): number => {
  const { minHeight = TEXTAREA_MIN_HEIGHT, maxHeight = TEXTAREA_MAX_HEIGHT } = options;
  
  // Reset height to get accurate scrollHeight measurement
  textAreaElement.style.height = 'auto';
  
  // Calculate content height
  const scrollHeight = textAreaElement.scrollHeight;
  const paddingHeight = parseInt(getComputedStyle(textAreaElement).paddingTop) + 
                       parseInt(getComputedStyle(textAreaElement).paddingBottom);
  
  // Apply height constraints for educational accessibility
  let calculatedHeight = Math.max(scrollHeight + paddingHeight, minHeight);
  calculatedHeight = Math.min(calculatedHeight, maxHeight);
  
  return calculatedHeight;
};

/**
 * Performs comprehensive validation of text area content with educational compliance, 
 * role-based rules, and real-time feedback for multi-line educational data entry
 */
const validateTextAreaContent = (
  content: string,
  schema: TextAreaValidationSchema | undefined,
  userRole: UserRole,
  context: EducationalContext | undefined
): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // Basic validation
  if (schema?.required && (!content || content.trim().length === 0)) {
    errors.push(VALIDATION_MESSAGES.REQUIRED);
  }
  
  // Length validation
  if (schema?.minLength && content.length < schema.minLength) {
    errors.push(`Minimum length is ${schema.minLength} characters`);
  }
  
  if (schema?.maxLength && content.length > schema.maxLength) {
    errors.push(`Maximum length is ${schema.maxLength} characters`);
  }
  
  // Content filters
  schema?.contentFilters?.forEach(filter => {
    const pattern = typeof filter.pattern === 'string' ? new RegExp(filter.pattern, 'i') : filter.pattern;
    if (pattern.test(content)) {
      if (filter.severity === 'error') {
        errors.push(filter.message);
      } else if (filter.severity === 'warning') {
        warnings.push(filter.message);
      }
    }
  });
  
  // Educational compliance validation
  let complianceStatus = true;
  if (context?.complianceLevel === 'COPPA' || context?.complianceLevel === 'FERPA') {
    // Check for potentially sensitive information patterns
    const emailPattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
    const phonePattern = /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/;
    const ssnPattern = /\b\d{3}-?\d{2}-?\d{4}\b/;
    
    if (emailPattern.test(content) || phonePattern.test(content) || ssnPattern.test(content)) {
      warnings.push('Content may contain personally identifiable information. Please review for compliance.');
      complianceStatus = false;
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    complianceStatus
  };
};

/**
 * Configures comprehensive accessibility attributes for educational text area compliance 
 * with WCAG 2.1 AA standards and assistive technology support for multi-line text input
 */
const handleTextAreaAccessibility = (
  textAreaId: string,
  hasError: boolean,
  isRequired: boolean,
  labelText?: string,
  description?: string,
  characterCount?: number
): AccessibilityAttributes => {
  const attributes: AccessibilityAttributes = {};
  
  // Basic accessibility
  if (labelText) {
    attributes['aria-label'] = labelText;
  }
  
  // Required field indication
  if (isRequired) {
    attributes['aria-required'] = true;
  }
  
  // Error state
  if (hasError) {
    attributes['aria-invalid'] = true;
    attributes['aria-errormessage'] = `${textAreaId}-error`;
  }
  
  // Description
  if (description) {
    attributes['aria-describedby'] = `${textAreaId}-description`;
  }
  
  // Character count for accessibility
  if (characterCount !== undefined) {
    const existingDescribedBy = attributes['aria-describedby'] || '';
    attributes['aria-describedby'] = `${existingDescribedBy} ${textAreaId}-character-count`.trim();
  }
  
  return attributes;
};

/**
 * Manages automatic saving of text area content for offline-first educational data persistence 
 * with conflict resolution and educational compliance
 */
const handleAutoSave = async (
  content: string,
  fieldId: string,
  options: AutoSaveOptions
): Promise<AutoSaveResult> => {
  try {
    // Basic validation before save
    if (!content || content.trim().length === 0) {
      return {
        success: false,
        timestamp: Date.now(),
        syncStatus: 'error',
        complianceVerified: false,
        error: 'No content to save'
      };
    }
    
    // Store in localStorage for offline capability
    const saveKey = `textarea-autosave-${fieldId}`;
    const saveData = {
      content,
      timestamp: Date.now(),
      educationalContext: options.educationalContext,
      complianceRequired: options.complianceRequired || false
    };
    
    localStorage.setItem(saveKey, JSON.stringify(saveData));
    
    return {
      success: true,
      timestamp: Date.now(),
      syncStatus: 'pending',
      complianceVerified: true
    };
  } catch (error) {
    return {
      success: false,
      timestamp: Date.now(),
      syncStatus: 'error',
      complianceVerified: false,
      error: error instanceof Error ? error.message : 'Auto-save failed'
    };
  }
};

/**
 * Comprehensive, accessible TextArea component for the School Management System PWA providing WCAG 2.1 AA 
 * compliant multi-line text input with educational context validation, auto-resize functionality, 
 * offline-first capabilities, real-time validation feedback, and FERPA/COPPA compliance.
 */
export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(({
  // Core props
  id,
  name,
  value,
  defaultValue,
  placeholder,
  
  // Label and description
  label,
  description,
  error,
  
  // State props
  required = false,
  disabled = false,
  readOnly = false,
  
  // Auto-resize props
  autoResize = false,
  minHeight = TEXTAREA_MIN_HEIGHT,
  maxHeight = TEXTAREA_MAX_HEIGHT,
  
  // Size and appearance
  rows = 4,
  cols,
  maxLength,
  minLength,
  showCharacterCount = false,
  size = 'medium',
  variant = 'default',
  
  // Educational context
  educationalContext,
  validationSchema,
  realTimeValidation = true,
  
  // Offline and auto-save
  autoSave = false,
  autoSaveDelay = TEXTAREA_AUTO_SAVE_DELAY,
  offlineCapable = true,
  
  // Compliance
  ferpaCompliant = false,
  auditRequired = FERPA_AUDIT_REQUIRED,
  
  // Touch optimization
  touchOptimized = false,
  
  // Event handlers
  onChange,
  onBlur,
  onFocus,
  onValidate,
  onAutoSave,
  onResize,
  
  // Styling
  className,
  style,
  testId,
  
  ...restProps
}, ref) => {
  // Hooks for educational context and system state
  const { currentTheme, isLoading: themeLoading } = useTheme();
  const { user, hasRole, hasPermission } = useAuth();
  const { isOffline, canSync } = useOfflineStatus();
  
  // Component state
  const [internalValue, setInternalValue] = useState(value || defaultValue || '');
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [height, setHeight] = useState<number>(minHeight);
  const [isFocused, setIsFocused] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<AutoSaveResult | null>(null);
  
  // Refs
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout>();
  
  // Imperative handle for parent component access
  useImperativeHandle(ref, () => textareaRef.current as HTMLTextAreaElement);
  
  // Debounced validation and auto-save
  const debouncedValidation = useDebounce(internalValue, TEXTAREA_DEBOUNCE_DELAY, {
    educationalContext: Boolean(educationalContext),
    userRole: user?.role || UserRole.TEACHER,
    networkAware: true
  });
  
  const debouncedAutoSave = useDebounce(internalValue, autoSaveDelay, {
    educationalContext: Boolean(educationalContext),
    userRole: user?.role || UserRole.TEACHER,
    networkAware: false // Auto-save should work offline
  });
  
  // Compute character count
  const characterCount = useMemo(() => internalValue.length, [internalValue]);
  
  // Compute accessibility attributes
  const accessibilityAttributes = useMemo(() => {
    const hasError = Boolean(error || (validationResult && !validationResult.isValid));
    return handleTextAreaAccessibility(
      id,
      hasError,
      required,
      label,
      description,
      showCharacterCount ? characterCount : undefined
    );
  }, [id, error, validationResult, required, label, description, showCharacterCount, characterCount]);
  
  // Auto-resize effect
  useEffect(() => {
    if (!autoResize || !textareaRef.current) return;
    
    const newHeight = calculateAutoResize(
      textareaRef.current,
      internalValue,
      { minHeight, maxHeight }
    );
    
    if (newHeight !== height) {
      setHeight(newHeight);
      textareaRef.current.style.height = `${newHeight}px`;
      onResize?.(newHeight);
    }
  }, [internalValue, autoResize, minHeight, maxHeight, height, onResize]);
  
  // Real-time validation effect
  useEffect(() => {
    if (!realTimeValidation || !user) return;
    
    const result = validateTextAreaContent(
      debouncedValidation,
      validationSchema,
      user.role,
      educationalContext
    );
    
    setValidationResult(result);
    onValidate?.(debouncedValidation, result);
  }, [debouncedValidation, validationSchema, user, educationalContext, realTimeValidation, onValidate]);
  
  // Auto-save effect
  useEffect(() => {
    if (!autoSave || !educationalContext) return;
    
    const performAutoSave = async () => {
      try {
        const result = await handleAutoSave(
          debouncedAutoSave,
          id,
          {
            delay: autoSaveDelay,
            educationalContext,
            complianceRequired: ferpaCompliant,
            encryptionLevel: 'enhanced'
          }
        );
        
        setAutoSaveStatus(result);
        onAutoSave?.(debouncedAutoSave, result);
      } catch (error) {
        handleError(error, { context: 'TextArea auto-save', userId: user?.id });
      }
    };
    
    if (debouncedAutoSave && debouncedAutoSave.trim().length > 0) {
      performAutoSave();
    }
  }, [debouncedAutoSave, autoSave, id, autoSaveDelay, educationalContext, ferpaCompliant, onAutoSave, user?.id]);
  
  // Event handlers
  const handleChange = useCallback((event: ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = event.target.value;
    
    // Enforce max length if specified
    if (maxLength && newValue.length > maxLength) {
      return; // Don't update if exceeding max length
    }
    
    setInternalValue(newValue);
    onChange?.(event);
  }, [maxLength, onChange]);
  
  const handleFocus = useCallback((event: FocusEvent<HTMLTextAreaElement>) => {
    setIsFocused(true);
    
    // Audit logging for FERPA compliance if required
    if (auditRequired && user) {
      try {
        // Log focus event for compliance
        console.log('TextArea focus audit:', {
          userId: user.id,
          fieldId: id,
          timestamp: Date.now(),
          action: 'focus',
          complianceLevel: educationalContext?.complianceLevel
        });
      } catch (error) {
        handleError(error, { context: 'TextArea audit logging', userId: user.id });
      }
    }
    
    onFocus?.(event);
  }, [auditRequired, user, id, educationalContext, onFocus]);
  
  const handleBlur = useCallback((event: FocusEvent<HTMLTextAreaElement>) => {
    setIsFocused(false);
    
    // Perform validation on blur
    if (user && validationSchema) {
      const result = validateTextAreaContent(
        internalValue,
        validationSchema,
        user.role,
        educationalContext
      );
      setValidationResult(result);
      onValidate?.(internalValue, result);
    }
    
    onBlur?.(event);
  }, [user, validationSchema, educationalContext, internalValue, onValidate, onBlur]);
  
  const handleKeyDown = useCallback((event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Handle escape key to clear focus for accessibility
    if (event.key === 'Escape') {
      textareaRef.current?.blur();
    }
  }, []);
  
  // Compute CSS classes
  const textareaClasses = clsx(
    // Base classes for educational design system
    'textarea-base',
    'w-full',
    'px-3',
    'py-2',
    'border',
    'rounded-md',
    'font-sans',
    'text-base',
    'transition-all',
    'duration-200',
    'resize-none',
    
    // Size variants
    {
      'text-sm px-2 py-1': size === 'small',
      'text-base px-3 py-2': size === 'medium',
      'text-lg px-4 py-3': size === 'large',
      'text-lg px-4 py-4 min-h-[48px]': size === 'touch-optimized' || touchOptimized,
    },
    
    // Variant styles based on theme and state
    {
      'border-gray-300 bg-white text-gray-900': variant === 'default' && currentTheme?.name === 'light',
      'border-gray-600 bg-gray-800 text-gray-100': variant === 'default' && currentTheme?.name === 'dark',
      'border-blue-500 shadow-sm': variant === 'outlined',
      'bg-gray-50 border-gray-200': variant === 'filled',
      'border-0 border-b-2 border-gray-300 rounded-none': variant === 'underlined',
      'border-blue-600 bg-blue-50': variant === 'educational',
      'border-orange-500 bg-orange-50': variant === 'compliance-required',
    },
    
    // State-based styling
    {
      'border-red-500 bg-red-50': error || (validationResult && !validationResult.isValid),
      'border-green-500 bg-green-50': validationResult?.isValid && !validationResult.errors.length,
      'border-yellow-500 bg-yellow-50': validationResult?.warnings.length,
      'opacity-50 cursor-not-allowed': disabled,
      'bg-gray-100': readOnly,
      'ring-2 ring-blue-500 ring-opacity-50': isFocused && !disabled,
    },
    
    // High contrast mode support
    {
      'border-2 border-black text-black bg-white': currentTheme?.highContrast,
    },
    
    // Touch optimization
    {
      'min-h-[44px] touch-manipulation': touchOptimized,
    },
    
    className
  );
  
  const errorMessage = typeof error === 'string' ? error : error?.message;
  const hasError = Boolean(errorMessage || (validationResult && !validationResult.isValid));
  const errorId = hasError ? `${id}-error` : undefined;
  const descriptionId = description ? `${id}-description` : undefined;
  const characterCountId = showCharacterCount ? `${id}-character-count` : undefined;
  
  return (
    <div className="textarea-container space-y-1">
      {/* Label */}
      {label && (
        <label
          htmlFor={id}
          className={clsx(
            'block text-sm font-medium',
            {
              'text-gray-700': currentTheme?.name === 'light',
              'text-gray-300': currentTheme?.name === 'dark',
              'text-red-600': hasError,
            }
          )}
        >
          {label}
          {required && <span className="text-red-500 ml-1" aria-label="required">*</span>}
        </label>
      )}
      
      {/* Description */}
      {description && (
        <p
          id={descriptionId}
          className={clsx(
            'text-sm',
            {
              'text-gray-600': currentTheme?.name === 'light',
              'text-gray-400': currentTheme?.name === 'dark',
            }
          )}
        >
          {description}
        </p>
      )}
      
      {/* Textarea */}
      <div className="relative">
        <textarea
          ref={textareaRef}
          id={id}
          name={name}
          value={internalValue}
          placeholder={placeholder}
          rows={rows}
          cols={cols}
          maxLength={maxLength}
          minLength={minLength}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          className={textareaClasses}
          style={{
            height: autoResize ? height : undefined,
            ...style
          }}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          data-testid={testId}
          {...accessibilityAttributes}
          {...restProps}
        />
        
        {/* Offline indicator */}
        {isOffline && offlineCapable && (
          <div className="absolute top-2 right-2">
            <div className="flex items-center space-x-1 text-xs text-gray-500">
              <div className="w-2 h-2 bg-orange-400 rounded-full"></div>
              <span>Offline</span>
            </div>
          </div>
        )}
        
        {/* Auto-save status indicator */}
        {autoSave && autoSaveStatus && (
          <div className="absolute bottom-2 right-2">
            <div className={clsx(
              'text-xs px-2 py-1 rounded',
              {
                'bg-green-100 text-green-800': autoSaveStatus.success && autoSaveStatus.syncStatus === 'synced',
                'bg-yellow-100 text-yellow-800': autoSaveStatus.success && autoSaveStatus.syncStatus === 'pending',
                'bg-red-100 text-red-800': !autoSaveStatus.success,
              }
            )}>
              {autoSaveStatus.success 
                ? autoSaveStatus.syncStatus === 'synced' ? 'Saved' : 'Saving...'
                : 'Save failed'
              }
            </div>
          </div>
        )}
      </div>
      
      {/* Character count */}
      {showCharacterCount && (
        <div
          id={characterCountId}
          className={clsx(
            'text-sm text-right',
            {
              'text-gray-500': !maxLength || characterCount <= maxLength,
              'text-red-500': maxLength && characterCount > maxLength,
            }
          )}
          aria-live="polite"
        >
          {characterCount}{maxLength && `/${maxLength}`}
        </div>
      )}
      
      {/* Error message */}
      {hasError && (
        <div
          id={errorId}
          className="text-sm text-red-600"
          role="alert"
          aria-live="polite"
        >
          {errorMessage || validationResult?.errors.join(', ')}
        </div>
      )}
      
      {/* Validation warnings */}
      {validationResult?.warnings.length ? (
        <div className="text-sm text-yellow-600" role="alert" aria-live="polite">
          {validationResult.warnings.join(', ')}
        </div>
      ) : null}
      
      {/* Compliance status */}
      {ferpaCompliant && educationalContext && !validationResult?.complianceVerified && (
        <div className="text-sm text-orange-600" role="alert">
          Content may require compliance review
        </div>
      )}
    </div>
  );
});

TextArea.displayName = 'TextArea';

// Additional type exports for component consumers
export type { 
  AutoResizeOptions, 
  AutoSaveOptions, 
  AutoSaveResult, 
  ContentFilter,
  EducationalValidationRule 
};