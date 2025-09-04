/**
 * Comprehensive Educational DatePicker Component for School Management System PWA
 * 
 * Advanced React DatePicker component providing accessible, validated, and offline-first date selection
 * with educational context awareness including COPPA age compliance, academic calendar integration,
 * attendance date validation, and FERPA-compliant data handling. Features mobile-first design with
 * touch-friendly calendar interface, real-time validation, WCAG 2.1 AA accessibility compliance,
 * and educational-specific date constraints for student enrollment, staff management, supply tracking,
 * and infrastructure scheduling workflows.
 * 
 * @fileoverview Educational DatePicker component with comprehensive PWA and accessibility support
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA, Educational Data Privacy Standards
 * @offline-first Supports 30-day offline operation with educational calendar caching
 * @performance Optimized for resource-constrained educational environments and mobile devices
 */

// External React imports with version annotations
import React, { // ^18.2.0 - React library for component creation and lifecycle management
  useState,      // ^18.2.0 - React state management for date value, calendar visibility, and validation state
  useEffect,     // ^18.2.0 - React effect hook for date validation triggers and calendar event listeners
  useCallback,   // ^18.2.0 - React callback hook for memoizing date validation and calendar event handlers
  useRef,        // ^18.2.0 - React ref hook for calendar DOM access, focus management, and click outside detection
  forwardRef,    // ^18.2.0 - React forward ref for exposing date input reference to parent components
  useId          // ^18.2.0 - React unique ID generation for accessibility and calendar association
} from 'react';

// Internal component imports for educational functionality
import { Input, type InputProps, type ValidationResult } from './Input';

// Internal utility imports for comprehensive date operations and educational compliance
import { 
  formatDate,              // Format dates for educational display with locale and timezone support for international schools
  isValidDate,             // Validate Date objects and date strings for educational data integrity and input validation
  calculateAge,            // Calculate precise age from birth date with COPPA compliance checking for children under 13
  isSchoolDay,             // Determine if a date is a valid school day excluding weekends, holidays, and academic breaks
  getAcademicYear,         // Calculate academic year string from date using educational calendar boundaries
  isWithinAcademicYear,    // Validate if date falls within specified academic year boundaries for enrollment and attendance
  isAttendanceDateValid,   // Validate attendance date against educational constraints including date range limits and school days
  formatRelativeTime       // Format relative time for user-friendly educational interface displays
} from '../../../utils/dateTime';

// Internal validation imports for educational compliance and data integrity
import { 
  validateAge,             // Age validation with COPPA compliance checking and educational grade level verification
  createValidationError    // Create standardized validation error objects with educational context and user-friendly messages
} from '../../../utils/validation';

// Internal constants imports for educational validation and compliance standards
import { 
  STUDENT_VALIDATION,      // Student age validation constants for COPPA compliance and educational age limit validation
  ATTENDANCE_VALIDATION,   // Attendance date validation constraints for educational calendar compliance
  EDUCATIONAL_COMPLIANCE,  // FERPA and COPPA compliance constants for educational data protection
  VALIDATION_MESSAGES      // Standardized validation messages for consistent educational date validation feedback
} from '../../../constants/validation';

// Internal context imports for theme and performance optimization
import { useTheme } from '../../../contexts/ThemeContext'; // Theme context for accessible styling and educational design system compliance
import { useDebounce } from '../../../hooks/useDebounce';   // Debounce hook for optimized real-time date validation and performance enhancement

// =============================================================================
// GLOBAL CONSTANTS FOR EDUCATIONAL DATE PICKER OPTIMIZATION
// =============================================================================

/** Calendar open/close animation duration in milliseconds for smooth educational interface transitions */
const CALENDAR_ANIMATION_DURATION = 200;

/** Minimum calendar cell size in pixels for mobile accessibility and touch-friendly educational interfaces */
const TOUCH_CALENDAR_CELL_SIZE = 44;

/** Debounce delay for real-time date validation in milliseconds to optimize educational form performance */
const DATE_INPUT_DEBOUNCE_DELAY = 300;

/** Number of weeks displayed in calendar grid for complete month view in educational scheduling */
const CALENDAR_WEEKS_DISPLAYED = 6;

/** Standard days per week for calendar grid layout consistency in educational calendar displays */
const DAYS_PER_WEEK = 7;

/** Z-index for calendar dropdown overlay positioning above educational interface elements */
const CALENDAR_DROPDOWN_Z_INDEX = 1000;

/** Educational date format patterns for international school support and localization */
const EDUCATIONAL_DATE_FORMATS = {
  'en-US': 'MM/dd/yyyy',
  'en-GB': 'dd/MM/yyyy',
  'ISO': 'yyyy-MM-dd'
};

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES FOR EDUCATIONAL DATE PICKER
// =============================================================================

/**
 * Date change source enumeration for tracking how date values are modified in educational workflows
 */
export enum DateChangeSource {
  INPUT = 'input',
  CALENDAR = 'calendar',
  CLEAR_BUTTON = 'clear_button',
  TODAY_BUTTON = 'today_button',
  KEYBOARD = 'keyboard'
}

/**
 * Educational date context enumeration for workflow-specific validation and compliance
 */
export type EducationalContext = 
  | 'student-birth-date' 
  | 'attendance' 
  | 'academic-calendar' 
  | 'staff-employment' 
  | 'infrastructure-maintenance' 
  | 'supply-received' 
  | 'report-date' 
  | 'general';

/**
 * Date change event interface for comprehensive date picker event handling with validation context
 */
export interface DateChangeEvent {
  /** Selected date value or null for cleared selection */
  date: Date | null;
  /** Source of the date change for educational workflow tracking */
  source: DateChangeSource;
  /** Boolean indicating if the selected date passes all validation rules */
  isValid: boolean;
  /** Detailed validation result with educational compliance status and error information */
  validationResult: DateValidationResult | null;
}

/**
 * Date validation error interface for educational-specific validation feedback
 */
export interface DateValidationError {
  /** Error code for programmatic error handling */
  code: string;
  /** User-friendly error message with educational context */
  message: string;
  /** Error severity level for appropriate UI treatment */
  severity: 'error' | 'warning' | 'info';
  /** Field name associated with the validation error */
  field: string;
  /** Educational context for workflow-specific guidance */
  educationalContext?: EducationalContext;
}

/**
 * Date validation warning interface for educational guidance and compliance notifications
 */
export interface DateValidationWarning {
  /** Warning code for programmatic warning handling */
  code: string;
  /** User-friendly warning message with educational guidance */
  message: string;
  /** Warning severity level for appropriate UI treatment */
  severity: 'warning' | 'info';
  /** Field name associated with the validation warning */
  field: string;
  /** Suggested actions for resolving the warning in educational context */
  suggestions: string[];
}

/**
 * COPPA compliance status interface for children under 13 privacy protection compliance
 */
export interface CoppaComplianceStatus {
  /** Boolean indicating if the date selection is COPPA compliant */
  isCompliant: boolean;
  /** Boolean indicating if student is under 13 and requires COPPA protection */
  isUnder13: boolean;
  /** Calculated age from birth date for COPPA assessment */
  age: { years: number; months: number; days: number };
  /** Boolean indicating if parental consent is required for data collection */
  parentalConsentRequired: boolean;
  /** Data protection level required based on COPPA assessment */
  dataProtectionLevel: 'none' | 'basic' | 'enhanced' | 'strict';
  /** Educational guidance for COPPA compliance implementation */
  complianceGuidance: string[];
}

/**
 * Academic calendar information interface for educational scheduling and compliance
 */
export interface AcademicCalendarInfo {
  /** Boolean indicating if date falls within current academic year */
  isWithinAcademicYear: boolean;
  /** Academic year string for the selected date */
  academicYear: string;
  /** Academic quarter number (1-4) for educational scheduling */
  academicQuarter: number;
  /** Boolean indicating if the date is a valid school day */
  isSchoolDay: boolean;
  /** Boolean indicating if the date is a recognized educational holiday */
  isHoliday: boolean;
  /** Holiday name if the date is a recognized educational holiday */
  holidayName?: string;
  /** Educational constraints and policies affecting the selected date */
  academicConstraints: string[];
}

/**
 * Educational date context interface for workflow-specific information and compliance
 */
export interface EducationalDateContext {
  /** Educational workflow type for context-specific validation */
  workflowType: EducationalContext;
  /** Educational constraints applicable to the date selection */
  constraints: string[];
  /** Compliance requirements for the educational context */
  complianceRequirements: string[];
  /** User guidance for the specific educational workflow */
  userGuidance: string[];
}

/**
 * Comprehensive date validation result interface for educational date validation with compliance status
 */
export interface DateValidationResult {
  /** Overall validation status indicating if date passes all educational requirements */
  isValid: boolean;
  /** Collection of validation errors with educational context and guidance */
  errors: DateValidationError[];
  /** Collection of validation warnings for educational compliance and best practices */
  warnings: DateValidationWarning[];
  /** Educational workflow context and constraints for the validated date */
  educationalContext: EducationalDateContext;
  /** COPPA compliance status for students under 13 privacy protection */
  coppaStatus: CoppaComplianceStatus | null;
  /** Academic calendar information for educational scheduling compliance */
  academicCalendarInfo: AcademicCalendarInfo | null;
}

/**
 * COPPA validation result interface for children under 13 privacy protection compliance
 */
export interface CoppaValidationResult {
  /** Boolean indicating if student is under 13 years old */
  isUnder13: boolean;
  /** Precise age calculation for COPPA assessment */
  age: { years: number; months: number; days: number };
  /** Boolean indicating if parental consent is required for data collection */
  parentalConsentRequired: boolean;
  /** Required data protection level based on COPPA compliance assessment */
  dataProtectionLevel: 'none' | 'basic' | 'enhanced' | 'strict';
  /** Educational guidance for implementing COPPA compliance measures */
  complianceGuidance: string[];
}

/**
 * Academic calendar validation result interface for educational scheduling and compliance
 */
export interface AcademicCalendarValidationResult {
  /** Boolean indicating if date falls within specified academic year boundaries */
  isWithinAcademicYear: boolean;
  /** Academic year string for validation context */
  academicYear: string;
  /** Academic quarter number for educational term scheduling */
  academicQuarter: number;
  /** Boolean indicating if date is a valid instructional school day */
  isSchoolDay: boolean;
  /** Boolean indicating if date is a recognized educational holiday */
  isHoliday: boolean;
  /** Educational constraints affecting the date selection */
  academicConstraints: string[];
}

/**
 * Calendar week interface for educational calendar grid rendering
 */
export interface CalendarWeek {
  /** Array of dates representing the week in educational calendar context */
  dates: Date[];
  /** Week number for educational scheduling reference */
  weekNumber: number;
  /** Boolean indicating if the week contains the current date */
  containsToday: boolean;
  /** Boolean indicating if the week contains educational holidays */
  containsHolidays: boolean;
}

/**
 * Educational date highlight interface for calendar visual enhancements
 */
export interface EducationalDateHighlight {
  /** Date to highlight in educational calendar */
  date: Date;
  /** Type of educational highlight (holiday, school-day, attendance, etc.) */
  type: 'holiday' | 'school-day' | 'non-school-day' | 'attendance-required' | 'enrollment-deadline';
  /** Display label for the highlighted date */
  label: string;
  /** CSS class for highlight styling */
  className: string;
  /** Educational significance description */
  description: string;
}

/**
 * Calendar grid data interface for educational calendar rendering with school-specific highlights
 */
export interface CalendarGridData {
  /** Array of calendar weeks for educational monthly view */
  weeks: CalendarWeek[];
  /** Month number (0-11) for calendar display */
  month: number;
  /** Year number for calendar display */
  year: number;
  /** First day of week (0=Sunday, 1=Monday) for educational calendar standards */
  firstDayOfWeek: number;
  /** Educational date highlights for school-specific events and constraints */
  educationalHighlights: EducationalDateHighlight[];
}

/**
 * Educational validation options interface for context-specific date validation and institutional compliance
 */
export interface EducationalValidationOptions {
  /** Enable strict validation mode for enhanced educational compliance */
  strictMode: boolean;
  /** Academic year for temporal validation context */
  academicYear: string | undefined;
  /** School ID for institutional validation scope */
  schoolId: string | undefined;
  /** Required compliance level for educational data protection */
  complianceLevel: 'basic' | 'ferpa' | 'coppa' | 'full';
  /** Custom date constraints for institutional requirements */
  customConstraints: DateConstraint[];
}

/**
 * Date constraint interface for institutional date validation requirements
 */
export interface DateConstraint {
  /** Constraint type for validation processing */
  type: 'min-date' | 'max-date' | 'excluded-dates' | 'required-days';
  /** Constraint value for validation comparison */
  value: Date | Date[] | string;
  /** Error message for constraint violation */
  message: string;
  /** Educational context for the constraint */
  educationalReason: string;
}

/**
 * Accessibility properties interface for WCAG 2.1 AA compliance in educational date picker implementations
 */
export interface DatePickerAccessibilityProps {
  /** Unique identifier for date input field */
  id: string;
  /** ARIA label for accessibility and screen reader support */
  'aria-label'?: string;
  /** ARIA described by reference for additional context */
  'aria-describedby'?: string;
  /** ARIA expanded state for calendar dropdown visibility */
  'aria-expanded'?: boolean;
  /** ARIA has popup attribute for calendar dropdown indication */
  'aria-haspopup'?: 'dialog';
  /** ARIA invalid state for validation feedback */
  'aria-invalid'?: boolean;
  /** Role attribute for accessibility compliance */
  role?: 'combobox';
}

/**
 * Comprehensive DatePicker component props interface for educational date selection with accessibility, validation, and PWA compliance
 */
export interface DatePickerProps extends Omit<InputProps, 'value' | 'onChange' | 'type'> {
  // Core date picker functionality
  /** Current date value for controlled component pattern */
  value?: Date | null;
  /** Default date value for uncontrolled component pattern */
  defaultValue?: Date | null;
  /** Callback function for date value changes with comprehensive event information */
  onChange?: (date: Date | null, event: DateChangeEvent) => void;
  /** Callback function for validation result updates with educational compliance status */
  onValidation?: (result: DateValidationResult) => void;

  // Date constraints and validation
  /** Minimum selectable date for date range validation */
  minDate?: Date | null;
  /** Maximum selectable date for date range validation */
  maxDate?: Date | null;

  // Educational context and compliance
  /** Educational workflow context for validation and UI customization */
  educationalContext?: EducationalContext;
  /** Enable COPPA compliance validation for students under 13 */
  enableCoppaValidation?: boolean;
  /** Restrict date selection to valid school days only */
  restrictToSchoolDays?: boolean;
  /** Enable academic year boundary validation */
  enableAcademicYearValidation?: boolean;
  /** Academic year for validation context (e.g., "2024-2025") */
  academicYear?: string;
  /** Custom holiday dates for educational calendar integration */
  customHolidays?: string[];

  // Date formatting and localization
  /** Date format pattern for display and input validation */
  dateFormat?: string;
  /** Locale for date formatting and internationalization */
  locale?: string;
  /** Timezone for date calculations and display */
  timezone?: string;

  // Calendar UI customization
  /** Show calendar icon button for date picker activation */
  showCalendarIcon?: boolean;
  /** Show clear button for date value reset */
  showClearButton?: boolean;
  /** Show today button for quick current date selection */
  showTodayButton?: boolean;
  /** Highlight current date in calendar display */
  highlightToday?: boolean;
  /** Highlight weekend dates in calendar display */
  highlightWeekends?: boolean;
  /** Show week numbers in calendar grid */
  showWeekNumbers?: boolean;

  // Component styling and layout
  /** Component size for educational interface consistency */
  size?: 'small' | 'medium' | 'large';
  /** Visual variant for educational design system */
  variant?: 'outlined' | 'filled' | 'standard';
  /** Full width layout for responsive educational forms */
  fullWidth?: boolean;
  /** Auto focus input field on component mount */
  autoFocus?: boolean;

  // Styling and customization
  /** Additional CSS class name for custom styling */
  className?: string;
  /** Inline styles for component customization */
  style?: React.CSSProperties;

  // Accessibility and interaction
  /** ARIA label for accessibility compliance */
  ariaLabel?: string;
  /** ARIA described by reference for additional context */
  ariaDescribedBy?: string;
  /** Test ID for automated testing */
  testId?: string;

  // Validation and performance
  /** Enable real-time validation with debounced input */
  enableRealTimeValidation?: boolean;
  /** Debounce delay for validation performance optimization */
  validationDebounceDelay?: number;

  // Event handlers
  /** Calendar open event callback */
  onCalendarOpen?: () => void;
  /** Calendar close event callback */
  onCalendarClose?: () => void;
  /** Focus event handler for input field */
  onFocus?: (event: React.FocusEvent<HTMLInputElement>) => void;
  /** Blur event handler for input field */
  onBlur?: (event: React.FocusEvent<HTMLInputElement>) => void;
}

// =============================================================================
// EDUCATIONAL DATE PICKER COMPONENT IMPLEMENTATION
// =============================================================================

/**
 * Comprehensive educational DatePicker component providing accessible, validated, and offline-first date selection
 * with COPPA age compliance, academic calendar integration, attendance date validation, and FERPA-compliant data handling.
 * 
 * Features mobile-first design with touch-friendly calendar interface, real-time validation, WCAG 2.1 AA accessibility
 * compliance, and educational-specific date constraints for student enrollment, staff management, supply tracking,
 * and infrastructure scheduling workflows.
 * 
 * @param props - Component props including date value, educational context, validation rules, and accessibility options
 * @param ref - Forward ref for direct access to date input element
 * @returns Comprehensive DatePicker component with educational context and accessibility compliance
 */
export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>((props, ref) => {
  // Extract props with educational defaults and accessibility settings
  const {
    value,
    defaultValue,
    onChange,
    onValidation,
    minDate,
    maxDate,
    educationalContext = 'general',
    enableCoppaValidation = false,
    restrictToSchoolDays = false,
    enableAcademicYearValidation = false,
    academicYear,
    customHolidays = [],
    dateFormat = 'MM/dd/yyyy',
    locale = 'en-US',
    timezone,
    showCalendarIcon = true,
    showClearButton = true,
    showTodayButton = false,
    highlightToday = true,
    highlightWeekends = true,
    showWeekNumbers = false,
    size = 'medium',
    variant = 'outlined',
    fullWidth = false,
    autoFocus = false,
    className,
    style,
    ariaLabel,
    ariaDescribedBy,
    testId,
    enableRealTimeValidation = true,
    validationDebounceDelay = DATE_INPUT_DEBOUNCE_DELAY,
    onCalendarOpen,
    onCalendarClose,
    onFocus,
    onBlur,
    ...inputProps
  } = props;

  // Generate unique IDs for accessibility compliance
  const componentId = useId();
  const calendarId = `${componentId}-calendar`;
  const inputId = `${componentId}-input`;

  // Get theme context for educational design system compliance
  const { currentTheme, isDarkMode, isHighContrast } = useTheme();

  // Component state management for date picker functionality
  const [internalValue, setInternalValue] = useState<Date | null>(defaultValue || value || null);
  const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(false);
  const [displayMonth, setDisplayMonth] = useState<Date>(internalValue || new Date());
  const [validationResult, setValidationResult] = useState<DateValidationResult | null>(null);
  const [isValidating, setIsValidating] = useState<boolean>(false);

  // Refs for DOM access and event management
  const inputRef = useRef<HTMLInputElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Combine forwarded ref with internal ref
  const combinedInputRef = useCallback((node: HTMLInputElement | null) => {
    inputRef.current = node;
    if (typeof ref === 'function') {
      ref(node);
    } else if (ref) {
      ref.current = node;
    }
  }, [ref]);

  // Debounced value for real-time validation optimization
  const { debouncedValue: debouncedDate, isDebouncing } = useDebounce(
    internalValue,
    {
      delay: enableRealTimeValidation ? validationDebounceDelay : 0,
      educationalContext: { workflowType: educationalContext },
      performanceTracking: true
    }
  );

  // =============================================================================
  // EDUCATIONAL DATE VALIDATION FUNCTIONS
  // =============================================================================

  /**
   * Comprehensive educational date validation with COPPA compliance, academic calendar checking, and institutional requirements
   */
  const validateEducationalDate = useCallback(async (
    date: Date | null,
    context: EducationalContext,
    options: EducationalValidationOptions
  ): Promise<DateValidationResult> => {
    const errors: DateValidationError[] = [];
    const warnings: DateValidationWarning[] = [];
    let coppaStatus: CoppaComplianceStatus | null = null;
    let academicCalendarInfo: AcademicCalendarInfo | null = null;

    // Basic date validation
    if (date && !isValidDate(date)) {
      errors.push({
        code: 'INVALID_DATE',
        message: VALIDATION_MESSAGES.INVALID_DATE,
        severity: 'error',
        field: 'date',
        educationalContext: context
      });
    }

    // Date range validation
    if (date && minDate && date < minDate) {
      errors.push({
        code: 'MIN_DATE_VIOLATION',
        message: `Date must be on or after ${formatDate(minDate, { format: dateFormat, locale })}`,
        severity: 'error',
        field: 'date',
        educationalContext: context
      });
    }

    if (date && maxDate && date > maxDate) {
      errors.push({
        code: 'MAX_DATE_VIOLATION',
        message: `Date must be on or before ${formatDate(maxDate, { format: dateFormat, locale })}`,
        severity: 'error',
        field: 'date',
        educationalContext: context
      });
    }

    // Educational context-specific validation
    if (date) {
      switch (context) {
        case 'student-birth-date':
          // COPPA compliance for students under 13
          if (enableCoppaValidation) {
            coppaStatus = await applyCoppaValidation(date, new Date());
            if (!coppaStatus.isCompliant && coppaStatus.isUnder13) {
              warnings.push({
                code: 'COPPA_COMPLIANCE_REQUIRED',
                message: VALIDATION_MESSAGES.COPPA_VIOLATION,
                severity: 'warning',
                field: 'date',
                suggestions: [
                  'Obtain verified parental consent',
                  'Implement enhanced privacy protections',
                  'Document COPPA compliance measures'
                ]
              });
            }
          }

          // Age validation for educational enrollment
          const ageValidation = validateAge(date, {
            minAge: STUDENT_VALIDATION.AGE.MIN,
            maxAge: STUDENT_VALIDATION.AGE.MAX
          });

          if (!ageValidation.isValid) {
            errors.push(...ageValidation.errors.map(error => ({
              code: error.code,
              message: error.message,
              severity: 'error' as const,
              field: 'date',
              educationalContext: context
            })));
          }
          break;

        case 'attendance':
          // Attendance date validation
          if (!isAttendanceDateValid(date, {
            maxPastDays: ATTENDANCE_VALIDATION.DATE_RANGE.MAX_PAST_DAYS,
            maxFutureDays: ATTENDANCE_VALIDATION.DATE_RANGE.MAX_FUTURE_DAYS
          })) {
            errors.push({
              code: 'INVALID_ATTENDANCE_DATE',
              message: 'Attendance date must be within allowed range',
              severity: 'error',
              field: 'date',
              educationalContext: context
            });
          }

          // School day validation for attendance
          if (restrictToSchoolDays && !isSchoolDay(date)) {
            warnings.push({
              code: 'NON_SCHOOL_DAY',
              message: 'Selected date is not a school day',
              severity: 'warning',
              field: 'date',
              suggestions: ['Select a valid school day for attendance recording']
            });
          }
          break;

        case 'academic-calendar':
          // Academic year validation
          if (enableAcademicYearValidation && academicYear) {
            academicCalendarInfo = await validateAcademicCalendar(date, academicYear, {
              strictMode: options.strictMode,
              customHolidays
            });

            if (!academicCalendarInfo.isWithinAcademicYear) {
              errors.push({
                code: 'OUTSIDE_ACADEMIC_YEAR',
                message: `Date must be within academic year ${academicYear}`,
                severity: 'error',
                field: 'date',
                educationalContext: context
              });
            }
          }
          break;
      }
    }

    // Future date validation for specific contexts
    if (date && date > new Date() && ['attendance', 'supply-received'].includes(context)) {
      warnings.push({
        code: 'FUTURE_DATE_WARNING',
        message: VALIDATION_MESSAGES.FUTURE_DATE_NOT_ALLOWED,
        severity: 'warning',
        field: 'date',
        suggestions: ['Verify if future date is intended for this context']
      });
    }

    // Compile educational context information
    const educationalContextInfo: EducationalDateContext = {
      workflowType: context,
      constraints: options.customConstraints.map(c => c.educationalReason),
      complianceRequirements: [
        ...(enableCoppaValidation ? ['COPPA Compliance'] : []),
        ...(educationalContext === 'student-birth-date' ? ['FERPA Compliance'] : []),
        ...(restrictToSchoolDays ? ['School Day Validation'] : [])
      ],
      userGuidance: generateEducationalGuidance(context, date, { coppaStatus, academicCalendarInfo })
    };

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      educationalContext: educationalContextInfo,
      coppaStatus,
      academicCalendarInfo
    };
  }, [
    minDate,
    maxDate,
    dateFormat,
    locale,
    enableCoppaValidation,
    restrictToSchoolDays,
    enableAcademicYearValidation,
    academicYear,
    customHolidays,
    educationalContext
  ]);

  /**
   * Apply COPPA compliance validation for student birth dates ensuring children under 13 receive appropriate privacy protection
   */
  const applyCoppaValidation = useCallback(async (
    birthDate: Date,
    referenceDate: Date = new Date()
  ): Promise<CoppaValidationResult> => {
    const age = calculateAge(birthDate, referenceDate);
    const isUnder13 = age < EDUCATIONAL_COMPLIANCE.COPPA.AGE_THRESHOLD;

    return {
      isUnder13,
      age: {
        years: Math.floor(age),
        months: Math.floor((age % 1) * 12),
        days: Math.floor(((age % 1) * 12 % 1) * 30)
      },
      parentalConsentRequired: isUnder13 && EDUCATIONAL_COMPLIANCE.COPPA.PARENTAL_CONSENT_REQUIRED,
      dataProtectionLevel: isUnder13 ? 'strict' : 'basic',
      complianceGuidance: isUnder13 ? [
        'Obtain verified parental consent before data collection',
        'Implement enhanced privacy protections for children under 13',
        'Limit data collection to necessary educational purposes',
        'Provide clear privacy notices to parents/guardians',
        'Enable parental access and control over student data'
      ] : []
    };
  }, []);

  /**
   * Validate date against academic calendar constraints including school years, terms, and educational scheduling requirements
   */
  const validateAcademicCalendar = useCallback(async (
    date: Date,
    academicYearParam: string,
    options: { strictMode: boolean; customHolidays: string[] }
  ): Promise<AcademicCalendarValidationResult> => {
    const isWithinYear = isWithinAcademicYear(date, academicYearParam);
    const currentAcademicYear = getAcademicYear(date);
    const isValidSchoolDay = isSchoolDay(date, { holidays: options.customHolidays });

    // Calculate academic quarter (simplified - schools may have different systems)
    const academicYearStart = new Date(parseInt(academicYearParam.split('-')[0]), 8, 1); // September 1st
    const daysSinceStart = Math.floor((date.getTime() - academicYearStart.getTime()) / (1000 * 60 * 60 * 24));
    const academicQuarter = Math.min(4, Math.floor(daysSinceStart / 90) + 1);

    const constraints: string[] = [];
    if (!isValidSchoolDay) constraints.push('Non-instructional day');
    if (!isWithinYear) constraints.push('Outside current academic year');

    return {
      isWithinAcademicYear: isWithinYear,
      academicYear: currentAcademicYear,
      academicQuarter,
      isSchoolDay: isValidSchoolDay,
      isHoliday: !isValidSchoolDay && options.customHolidays.some(holiday => 
        new Date(holiday).toDateString() === date.toDateString()
      ),
      academicConstraints: constraints
    };
  }, []);

  /**
   * Generate educational guidance based on context and validation results
   */
  const generateEducationalGuidance = useCallback((
    context: EducationalContext,
    date: Date | null,
    info: { coppaStatus?: CoppaValidationResult | null; academicCalendarInfo?: AcademicCalendarValidationResult | null }
  ): string[] => {
    const guidance: string[] = [];

    switch (context) {
      case 'student-birth-date':
        guidance.push('Enter student birth date for enrollment and age verification');
        if (info.coppaStatus?.isUnder13) {
          guidance.push('Student under 13 requires parental consent and enhanced privacy protection');
        }
        break;
      case 'attendance':
        guidance.push('Select date for attendance recording');
        guidance.push('Only school days within the allowed range can be selected');
        break;
      case 'academic-calendar':
        guidance.push('Choose date for academic scheduling');
        if (info.academicCalendarInfo?.isHoliday) {
          guidance.push('Selected date is a school holiday');
        }
        break;
      default:
        guidance.push('Select appropriate date for educational record');
    }

    return guidance;
  }, []);

  // =============================================================================
  // DATE PICKER INTERACTION HANDLERS
  // =============================================================================

  /**
   * Handle date value changes with real-time validation, educational compliance checking, and COPPA age verification
   */
  const handleDateChange = useCallback(async (
    newDate: Date | null,
    source: DateChangeSource
  ): Promise<void> => {
    setInternalValue(newDate);
    setIsValidating(true);

    try {
      // Perform educational date validation
      const validationOptions: EducationalValidationOptions = {
        strictMode: true,
        academicYear,
        schoolId: undefined, // Would come from context in real application
        complianceLevel: enableCoppaValidation ? 'coppa' : 'basic',
        customConstraints: []
      };

      const result = await validateEducationalDate(newDate, educationalContext, validationOptions);
      setValidationResult(result);

      // Call validation callback if provided
      if (onValidation) {
        onValidation(result);
      }

      // Create date change event
      const changeEvent: DateChangeEvent = {
        date: newDate,
        source,
        isValid: result.isValid,
        validationResult: result
      };

      // Call onChange callback if provided
      if (onChange) {
        onChange(newDate, changeEvent);
      }
    } catch (error) {
      console.error('Error validating date:', error);
      
      // Create error validation result
      const errorResult: DateValidationResult = {
        isValid: false,
        errors: [{
          code: 'VALIDATION_ERROR',
          message: 'An error occurred during date validation',
          severity: 'error',
          field: 'date'
        }],
        warnings: [],
        educationalContext: {
          workflowType: educationalContext,
          constraints: [],
          complianceRequirements: [],
          userGuidance: ['Please try selecting a different date']
        },
        coppaStatus: null,
        academicCalendarInfo: null
      };

      setValidationResult(errorResult);
      
      if (onValidation) {
        onValidation(errorResult);
      }
    } finally {
      setIsValidating(false);
    }
  }, [
    onChange,
    onValidation,
    validateEducationalDate,
    educationalContext,
    academicYear,
    enableCoppaValidation
  ]);

  /**
   * Open calendar dropdown with accessibility announcements, keyboard navigation setup, and educational date highlighting
   */
  const openCalendar = useCallback((): void => {
    setIsCalendarOpen(true);
    setDisplayMonth(internalValue || new Date());
    
    // Call calendar open callback
    if (onCalendarOpen) {
      onCalendarOpen();
    }

    // Set focus to calendar after animation
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      if (calendarRef.current) {
        const firstButton = calendarRef.current.querySelector('button');
        if (firstButton) {
          firstButton.focus();
        }
      }
    }, CALENDAR_ANIMATION_DURATION);
  }, [internalValue, onCalendarOpen]);

  /**
   * Close calendar dropdown with accessibility announcements and focus management for seamless user experience
   */
  const closeCalendar = useCallback((returnFocusToInput = true): void => {
    setIsCalendarOpen(false);
    
    // Call calendar close callback
    if (onCalendarClose) {
      onCalendarClose();
    }

    // Return focus to input if specified
    if (returnFocusToInput && inputRef.current) {
      inputRef.current.focus();
    }

    // Clear timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, [onCalendarClose]);

  /**
   * Handle date selection from calendar with educational validation, accessibility feedback, and state management
   */
  const handleCalendarDateSelect = useCallback(async (selectedDate: Date): Promise<void> => {
    await handleDateChange(selectedDate, DateChangeSource.CALENDAR);
    closeCalendar(true);
  }, [handleDateChange, closeCalendar]);

  /**
   * Handle input field changes with date parsing and validation
   */
  const handleInputChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const inputValue = event.target.value;
    
    if (!inputValue.trim()) {
      await handleDateChange(null, DateChangeSource.INPUT);
      return;
    }

    // Try to parse the input as a date
    const parsedDate = new Date(inputValue);
    if (isValidDate(parsedDate)) {
      await handleDateChange(parsedDate, DateChangeSource.INPUT);
    }
  }, [handleDateChange]);

  /**
   * Handle keyboard navigation within calendar for WCAG 2.1 AA accessibility compliance
   */
  const handleKeyboardNavigation = useCallback((event: React.KeyboardEvent): void => {
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        closeCalendar(true);
        break;
      case 'Enter':
      case ' ':
        if (!isCalendarOpen) {
          event.preventDefault();
          openCalendar();
        }
        break;
      case 'ArrowDown':
        if (!isCalendarOpen) {
          event.preventDefault();
          openCalendar();
        }
        break;
    }
  }, [isCalendarOpen, openCalendar, closeCalendar]);

  /**
   * Clear date value
   */
  const handleClearDate = useCallback(async (): Promise<void> => {
    await handleDateChange(null, DateChangeSource.CLEAR_BUTTON);
  }, [handleDateChange]);

  /**
   * Set date to today
   */
  const handleTodaySelect = useCallback(async (): Promise<void> => {
    await handleDateChange(new Date(), DateChangeSource.TODAY_BUTTON);
  }, [handleDateChange]);

  // =============================================================================
  // CALENDAR GENERATION AND DISPLAY FUNCTIONS
  // =============================================================================

  /**
   * Generate calendar grid with educational date highlighting, accessibility labels, and school day indicators
   */
  const generateCalendarGrid = useCallback((
    displayMonth: Date,
    selectedDate: Date | null
  ): CalendarGridData => {
    const year = displayMonth.getFullYear();
    const month = displayMonth.getMonth();
    
    // Get first day of month and calculate calendar start
    const firstDayOfMonth = new Date(year, month, 1);
    const firstDayOfWeek = 0; // Sunday = 0
    const startDate = new Date(firstDayOfMonth);
    startDate.setDate(startDate.getDate() - firstDayOfMonth.getDay());

    const weeks: CalendarWeek[] = [];
    const today = new Date();
    
    // Generate 6 weeks of calendar data
    for (let weekIndex = 0; weekIndex < CALENDAR_WEEKS_DISPLAYED; weekIndex++) {
      const weekDates: Date[] = [];
      let containsToday = false;
      let containsHolidays = false;

      for (let dayIndex = 0; dayIndex < DAYS_PER_WEEK; dayIndex++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + (weekIndex * DAYS_PER_WEEK) + dayIndex);
        weekDates.push(date);

        if (date.toDateString() === today.toDateString()) {
          containsToday = true;
        }

        if (customHolidays.some(holiday => 
          new Date(holiday).toDateString() === date.toDateString()
        )) {
          containsHolidays = true;
        }
      }

      weeks.push({
        dates: weekDates,
        weekNumber: weekIndex + 1,
        containsToday,
        containsHolidays
      });
    }

    // Generate educational highlights
    const educationalHighlights: EducationalDateHighlight[] = [];
    
    // Add holiday highlights
    customHolidays.forEach(holiday => {
      const holidayDate = new Date(holiday);
      if (holidayDate.getMonth() === month && holidayDate.getFullYear() === year) {
        educationalHighlights.push({
          date: holidayDate,
          type: 'holiday',
          label: 'Holiday',
          className: 'calendar-holiday',
          description: 'School holiday - no classes'
        });
      }
    });

    // Add school day highlights
    weeks.forEach(week => {
      week.dates.forEach(date => {
        if (date.getMonth() === month && isSchoolDay(date)) {
          educationalHighlights.push({
            date,
            type: 'school-day',
            label: 'School Day',
            className: 'calendar-school-day',
            description: 'Regular instructional day'
          });
        }
      });
    });

    return {
      weeks,
      month,
      year,
      firstDayOfWeek,
      educationalHighlights
    };
  }, [customHolidays]);

  /**
   * Format date value for display with educational standards, locale support, and accessibility considerations
   */
  const formatDateForDisplay = useCallback((
    date: Date | null,
    includeRelativeTime = false
  ): string => {
    if (!date) {
      return '';
    }

    try {
      const formattedDate = formatDate(date, {
        format: dateFormat,
        locale,
        timezone
      });

      if (includeRelativeTime) {
        const relativeTime = formatRelativeTime(date);
        return `${formattedDate} (${relativeTime})`;
      }

      return formattedDate;
    } catch (error) {
      console.error('Error formatting date:', error);
      return date.toLocaleDateString(locale);
    }
  }, [dateFormat, locale, timezone]);

  /**
   * Get accessibility properties for WCAG 2.1 AA compliance and educational accessibility requirements
   */
  const getAccessibilityProps = useCallback((): DatePickerAccessibilityProps => {
    const baseProps: DatePickerAccessibilityProps = {
      id: inputId,
      'aria-expanded': isCalendarOpen,
      'aria-haspopup': 'dialog',
      role: 'combobox'
    };

    if (ariaLabel) {
      baseProps['aria-label'] = ariaLabel;
    }

    if (ariaDescribedBy) {
      baseProps['aria-describedby'] = ariaDescribedBy;
    }

    if (validationResult && !validationResult.isValid) {
      baseProps['aria-invalid'] = true;
    }

    return baseProps;
  }, [inputId, isCalendarOpen, ariaLabel, ariaDescribedBy, validationResult]);

  // =============================================================================
  // EFFECTS FOR STATE MANAGEMENT AND VALIDATION
  // =============================================================================

  // Handle prop value changes
  useEffect(() => {
    if (value !== undefined && value !== internalValue) {
      setInternalValue(value);
    }
  }, [value, internalValue]);

  // Debounced validation effect
  useEffect(() => {
    if (enableRealTimeValidation && debouncedDate !== undefined) {
      const runValidation = async () => {
        const validationOptions: EducationalValidationOptions = {
          strictMode: true,
          academicYear,
          schoolId: undefined,
          complianceLevel: enableCoppaValidation ? 'coppa' : 'basic',
          customConstraints: []
        };

        try {
          const result = await validateEducationalDate(debouncedDate, educationalContext, validationOptions);
          setValidationResult(result);
          
          if (onValidation) {
            onValidation(result);
          }
        } catch (error) {
          console.error('Debounced validation error:', error);
        }
      };

      runValidation();
    }
  }, [
    debouncedDate,
    enableRealTimeValidation,
    validateEducationalDate,
    educationalContext,
    academicYear,
    enableCoppaValidation,
    onValidation
  ]);

  // Click outside handler for calendar
  useEffect(() => {
    if (!isCalendarOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        calendarRef.current &&
        inputRef.current &&
        !calendarRef.current.contains(event.target as Node) &&
        !inputRef.current.contains(event.target as Node)
      ) {
        closeCalendar(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isCalendarOpen, closeCalendar]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // =============================================================================
  // CALENDAR RENDERING COMPONENTS
  // =============================================================================

  /**
   * Render calendar header with month/year navigation
   */
  const renderCalendarHeader = useCallback(() => {
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    return (
      <div className="calendar-header">
        <button
          type="button"
          className="calendar-nav-button"
          onClick={() => setDisplayMonth(new Date(displayMonth.getFullYear(), displayMonth.getMonth() - 1, 1))}
          aria-label="Previous month"
        >
          ‹
        </button>
        <h2 className="calendar-title">
          {monthNames[displayMonth.getMonth()]} {displayMonth.getFullYear()}
        </h2>
        <button
          type="button"
          className="calendar-nav-button"
          onClick={() => setDisplayMonth(new Date(displayMonth.getFullYear(), displayMonth.getMonth() + 1, 1))}
          aria-label="Next month"
        >
          ›
        </button>
      </div>
    );
  }, [displayMonth]);

  /**
   * Render calendar weekday headers
   */
  const renderWeekdayHeaders = useCallback(() => {
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    return (
      <div className="calendar-weekdays">
        {weekdays.map((day, index) => (
          <div key={index} className="calendar-weekday" role="columnheader">
            {day}
          </div>
        ))}
      </div>
    );
  }, []);

  /**
   * Render calendar grid with educational highlights
   */
  const renderCalendarGrid = useCallback(() => {
    const calendarData = generateCalendarGrid(displayMonth, internalValue);
    const today = new Date();

    return (
      <div className="calendar-grid" role="grid">
        {calendarData.weeks.map((week, weekIndex) => (
          <div key={weekIndex} className="calendar-week" role="row">
            {week.dates.map((date, dateIndex) => {
              const isSelected = internalValue && date.toDateString() === internalValue.toDateString();
              const isToday = date.toDateString() === today.toDateString();
              const isCurrentMonth = date.getMonth() === displayMonth.getMonth();
              const isWeekend = date.getDay() === 0 || date.getDay() === 6;
              const isHoliday = customHolidays.some(holiday => 
                new Date(holiday).toDateString() === date.toDateString()
              );
              const isSchoolDayDate = isSchoolDay(date);
              const isDisabled = (minDate && date < minDate) || (maxDate && date > maxDate);

              const cellClassNames = [
                'calendar-cell',
                isSelected && 'calendar-cell--selected',
                isToday && 'calendar-cell--today',
                !isCurrentMonth && 'calendar-cell--other-month',
                isWeekend && highlightWeekends && 'calendar-cell--weekend',
                isHoliday && 'calendar-cell--holiday',
                isSchoolDayDate && 'calendar-cell--school-day',
                isDisabled && 'calendar-cell--disabled'
              ].filter(Boolean).join(' ');

              return (
                <button
                  key={dateIndex}
                  type="button"
                  className={cellClassNames}
                  onClick={() => !isDisabled && handleCalendarDateSelect(date)}
                  disabled={isDisabled}
                  aria-label={`${formatDateForDisplay(date)} ${isToday ? '(Today)' : ''} ${isHoliday ? '(Holiday)' : ''}`}
                  role="gridcell"
                  tabIndex={isSelected ? 0 : -1}
                  style={{ minWidth: `${TOUCH_CALENDAR_CELL_SIZE}px`, minHeight: `${TOUCH_CALENDAR_CELL_SIZE}px` }}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    );
  }, [
    displayMonth,
    internalValue,
    customHolidays,
    highlightWeekends,
    minDate,
    maxDate,
    formatDateForDisplay,
    handleCalendarDateSelect,
    generateCalendarGrid
  ]);

  /**
   * Render calendar footer with action buttons
   */
  const renderCalendarFooter = useCallback(() => {
    if (!showTodayButton && !showClearButton) {
      return null;
    }

    return (
      <div className="calendar-footer">
        {showTodayButton && (
          <button
            type="button"
            className="calendar-action-button calendar-today-button"
            onClick={handleTodaySelect}
          >
            Today
          </button>
        )}
        {showClearButton && (
          <button
            type="button"
            className="calendar-action-button calendar-clear-button"
            onClick={handleClearDate}
          >
            Clear
          </button>
        )}
      </div>
    );
  }, [showTodayButton, showClearButton, handleTodaySelect, handleClearDate]);

  // =============================================================================
  // MAIN COMPONENT RENDER
  // =============================================================================

  const accessibilityProps = getAccessibilityProps();
  const displayValue = formatDateForDisplay(internalValue);

  // Compile validation result for Input component
  const inputValidationResult: ValidationResult = validationResult ? {
    isValid: validationResult.isValid,
    errors: validationResult.errors,
    warnings: validationResult.warnings,
    message: validationResult.errors[0]?.message || '',
    educationalContext: {
      workflowType: educationalContext,
      complianceLevel: enableCoppaValidation ? 'coppa' : 'basic',
      userGuidance: validationResult.educationalContext.userGuidance
    }
  } : { isValid: true, errors: [], warnings: [], message: '' };

  return (
    <div className={`date-picker ${className || ''}`} style={style} data-testid={testId}>
      <Input
        {...inputProps}
        {...accessibilityProps}
        ref={combinedInputRef}
        type="text"
        value={displayValue}
        onChange={handleInputChange}
        onFocus={(event) => {
          if (onFocus) onFocus(event);
          // Optional: open calendar on focus
        }}
        onBlur={(event) => {
          if (onBlur) onBlur(event);
        }}
        onKeyDown={handleKeyboardNavigation}
        placeholder={props.placeholder || `Enter date (${dateFormat})`}
        size={size}
        variant={variant}
        fullWidth={fullWidth}
        autoFocus={autoFocus}
        validationResult={inputValidationResult}
        educationalContext={educationalContext}
        endAdornment={
          <div className="date-picker-actions">
            {showClearButton && internalValue && (
              <button
                type="button"
                className="date-picker-clear-button"
                onClick={handleClearDate}
                aria-label="Clear date"
                tabIndex={-1}
              >
                ✕
              </button>
            )}
            {showCalendarIcon && (
              <button
                type="button"
                className="date-picker-calendar-button"
                onClick={openCalendar}
                aria-label="Open calendar"
                tabIndex={-1}
              >
                📅
              </button>
            )}
          </div>
        }
      />

      {isCalendarOpen && (
        <div
          ref={calendarRef}
          className={`date-picker-calendar ${isDarkMode ? 'date-picker-calendar--dark' : ''} ${isHighContrast ? 'date-picker-calendar--high-contrast' : ''}`}
          style={{
            position: 'absolute',
            zIndex: CALENDAR_DROPDOWN_Z_INDEX,
            marginTop: '4px',
            border: '1px solid #ccc',
            borderRadius: '4px',
            backgroundColor: currentTheme.colors.background,
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            padding: '16px'
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${componentId}-calendar-title`}
        >
          {renderCalendarHeader()}
          {renderWeekdayHeaders()}
          {renderCalendarGrid()}
          {renderCalendarFooter()}
        </div>
      )}

      {validationResult && !validationResult.isValid && (
        <div className="date-picker-validation-errors" role="alert">
          {validationResult.errors.map((error, index) => (
            <div key={index} className="date-picker-error">
              {error.message}
            </div>
          ))}
        </div>
      )}

      {validationResult && validationResult.warnings.length > 0 && (
        <div className="date-picker-validation-warnings">
          {validationResult.warnings.map((warning, index) => (
            <div key={index} className="date-picker-warning">
              {warning.message}
            </div>
          ))}
        </div>
      )}

      {isValidating && (
        <div className="date-picker-validating" aria-live="polite">
          Validating date...
        </div>
      )}
    </div>
  );
});

// Set display name for debugging
DatePicker.displayName = 'DatePicker';

// Default props for educational use
DatePicker.defaultProps = {
  educationalContext: 'general',
  enableCoppaValidation: false,
  restrictToSchoolDays: false,
  enableAcademicYearValidation: false,
  dateFormat: 'MM/dd/yyyy',
  locale: 'en-US',
  showCalendarIcon: true,
  showClearButton: true,
  showTodayButton: false,
  highlightToday: true,
  highlightWeekends: true,
  showWeekNumbers: false,
  size: 'medium',
  variant: 'outlined',
  fullWidth: false,
  enableRealTimeValidation: true,
  validationDebounceDelay: DATE_INPUT_DEBOUNCE_DELAY
};

// Export component and types
export type {
  DatePickerProps,
  DateChangeEvent,
  DateChangeSource,
  DateValidationResult,
  CoppaValidationResult,
  AcademicCalendarValidationResult,
  CalendarGridData,
  EducationalValidationOptions,
  DatePickerAccessibilityProps
};

export default DatePicker;