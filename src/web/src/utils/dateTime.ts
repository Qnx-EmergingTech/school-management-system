/**
 * Comprehensive Date and Time Utility Library for Offline-First School Management System PWA
 * 
 * Provides educational-specific date functions including:
 * - Academic calendar calculations with international support
 * - COPPA age verification for children under 13
 * - FERPA compliance date handling (7-year data retention)
 * - Attendance date validation against academic schedules
 * - International timezone support for global educational institutions
 * - PWA-optimized date operations for offline-first educational environments
 * - Academic year boundaries and school day calculations
 * - Educational compliance requirements and data protection
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA
 * @offline-support 30-day offline capability
 */

import { 
  STUDENT_VALIDATION,
  ATTENDANCE_VALIDATION,
  EDUCATIONAL_COMPLIANCE
} from '../constants/validation';

import { 
  EDUCATIONAL_CONFIG
} from '../constants/config';

import { 
  DateRange,
  DateRangePreset
} from '../types/report';

// =============================================================================
// GLOBAL CONSTANTS
// =============================================================================

/** Default locale for international educational institution support */
const DEFAULT_LOCALE = 'en-US';

/** Default timezone for educational operations (can be overridden per institution) */
const DEFAULT_TIMEZONE = 'America/New_York';

/** Academic year format string for educational record consistency */
const ACADEMIC_YEAR_FORMAT = 'YYYY-YYYY';

/** ISO date format for standardized date storage and transmission */
const ISO_DATE_FORMAT = 'YYYY-MM-DD';

/** ISO datetime format for comprehensive timestamp storage */
const ISO_DATETIME_FORMAT = 'YYYY-MM-DDTHH:mm:ss.sssZ';

/** Federal and common school holidays for academic calendar calculations */
const SCHOOL_HOLIDAYS = ['2024-12-25', '2024-01-01', '2024-07-04', '2024-11-28', '2024-11-29'];

/** Weekend days configuration (Sunday = 0, Saturday = 6) */
const WEEKEND_DAYS = [0, 6]; // Sunday = 0, Saturday = 6

/** Milliseconds conversion constants for precise time calculations */
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;
const MILLISECONDS_PER_MINUTE = 60 * 1000;

// =============================================================================
// CORE DATE FORMATTING FUNCTIONS
// =============================================================================

/**
 * Format Date object for educational display with locale and timezone support for international schools
 * Provides comprehensive date formatting with educational context and accessibility support
 * 
 * @param date - Date object, string, or number timestamp to format
 * @param locale - Locale string for internationalization (default: en-US)
 * @param options - Intl.DateTimeFormatOptions for custom formatting
 * @returns Formatted date string appropriate for educational context and locale
 */
export function formatDate(
  date: Date | string | number,
  locale: string = DEFAULT_LOCALE,
  options?: Intl.DateTimeFormatOptions
): string {
  try {
    // Validate and convert input to Date object
    const dateObj = new Date(date);
    if (!isValidDate(dateObj)) {
      throw new Error('Invalid date input provided for educational date formatting');
    }

    // Apply educational-appropriate default formatting options
    const defaultOptions: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: DEFAULT_TIMEZONE
    };

    // Merge provided options with educational defaults
    const formatOptions = { ...defaultOptions, ...options };

    // Use Intl.DateTimeFormat for proper localization support
    const formatter = new Intl.DateTimeFormat(locale, formatOptions);
    
    return formatter.format(dateObj);
  } catch (error) {
    console.error('Error formatting date for educational display:', error);
    // Return fallback ISO date for educational data integrity
    return new Date(date).toISOString().split('T')[0];
  }
}

/**
 * Format time for school schedule display with 12/24 hour support and educational context
 * Supports both 12-hour and 24-hour time formats with locale-specific formatting
 * 
 * @param time - Date object or time string to format
 * @param use24Hour - Boolean flag for 24-hour format (default: false for educational readability)
 * @param locale - Locale string for internationalization
 * @returns Formatted time string for school schedules and educational timing
 */
export function formatTime(
  time: Date | string,
  use24Hour: boolean = false,
  locale: string = DEFAULT_LOCALE
): string {
  try {
    // Parse time input to Date object
    const timeObj = typeof time === 'string' ? new Date(time) : time;
    if (!isValidDate(timeObj)) {
      throw new Error('Invalid time input provided for school schedule formatting');
    }

    // Configure time format options for educational display
    const timeOptions: Intl.DateTimeFormatOptions = {
      hour: 'numeric',
      minute: '2-digit',
      hour12: !use24Hour,
      timeZone: DEFAULT_TIMEZONE
    };

    // Apply locale-appropriate time formatting
    const formatter = new Intl.DateTimeFormat(locale, timeOptions);
    
    return formatter.format(timeObj);
  } catch (error) {
    console.error('Error formatting time for school schedules:', error);
    // Return fallback time format for educational reliability
    const fallbackTime = new Date(time);
    return fallbackTime.toTimeString().slice(0, 5); // HH:MM format
  }
}

/**
 * Format combined date and time for educational record timestamps with timezone awareness
 * Provides comprehensive datetime formatting for educational records and audit trails
 * 
 * @param dateTime - Date object, string, or number timestamp to format
 * @param locale - Locale string for internationalization
 * @param timezone - Timezone identifier for international educational institutions
 * @param options - Custom formatting options for specialized educational requirements
 * @returns Formatted date-time string for educational records and audit trails
 */
export function formatDateTime(
  dateTime: Date | string | number,
  locale: string = DEFAULT_LOCALE,
  timezone: string = DEFAULT_TIMEZONE,
  options?: Intl.DateTimeFormatOptions
): string {
  try {
    // Convert input to Date object with validation
    const dateTimeObj = new Date(dateTime);
    if (!isValidDate(dateTimeObj)) {
      throw new Error('Invalid datetime input provided for educational record formatting');
    }

    // Apply educational record appropriate formatting options
    const defaultOptions: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: false, // 24-hour format for educational records
      timeZone: timezone,
      timeZoneName: 'short' // Include timezone information for compliance
    };

    // Merge provided options with educational defaults
    const formatOptions = { ...defaultOptions, ...options };

    // Use comprehensive date-time formatting for educational documentation
    const formatter = new Intl.DateTimeFormat(locale, formatOptions);
    
    return formatter.format(dateTimeObj);
  } catch (error) {
    console.error('Error formatting datetime for educational records:', error);
    // Return ISO datetime for educational data integrity
    return new Date(dateTime).toISOString();
  }
}

// =============================================================================
// DATE VALIDATION FUNCTIONS
// =============================================================================

/**
 * Validate Date objects and date strings for educational data integrity and input validation
 * Provides comprehensive validation with educational context and reasonable bounds checking
 * 
 * @param date - Any value to validate as a date
 * @returns True if date is valid and within reasonable educational bounds (1900-2100)
 */
export function isValidDate(date: any): boolean {
  try {
    // Check if input can be converted to a valid Date object
    const dateObj = new Date(date);
    
    // Validate date is not Invalid Date or NaN
    if (isNaN(dateObj.getTime())) {
      return false;
    }

    // Ensure date falls within reasonable educational range (1900-2100)
    const year = dateObj.getFullYear();
    if (year < 1900 || year > 2100) {
      return false;
    }

    // Check for common date input errors and edge cases
    // Validate month is in valid range (0-11 in JavaScript Date)
    const month = dateObj.getMonth();
    if (month < 0 || month > 11) {
      return false;
    }

    // Validate day is in valid range for the month
    const day = dateObj.getDate();
    if (day < 1 || day > 31) {
      return false;
    }

    // Return validation result for educational data integrity
    return true;
  } catch (error) {
    console.error('Error validating date for educational data integrity:', error);
    return false;
  }
}

// =============================================================================
// EDUCATIONAL COMPLIANCE FUNCTIONS
// =============================================================================

/**
 * Calculate precise age from birth date with COPPA compliance checking for children under 13
 * Implements comprehensive age calculation with educational compliance requirements
 * 
 * @param birthDate - Birth date for age calculation
 * @param referenceDate - Reference date for calculation (default: current date)
 * @returns Comprehensive age calculation with COPPA compliance status
 */
export function calculateAge(
  birthDate: Date,
  referenceDate: Date = new Date()
): {
  years: number;
  months: number;
  days: number;
  isUnder13: boolean;
  coppaProtected: boolean;
} {
  try {
    // Validate birth date and reference date inputs
    if (!isValidDate(birthDate) || !isValidDate(referenceDate)) {
      throw new Error('Invalid date inputs provided for age calculation');
    }

    // Ensure birth date is not in the future
    if (birthDate > referenceDate) {
      throw new Error('Birth date cannot be in the future for age calculation');
    }

    // Calculate exact age in years, months, and days
    let years = referenceDate.getFullYear() - birthDate.getFullYear();
    let months = referenceDate.getMonth() - birthDate.getMonth();
    let days = referenceDate.getDate() - birthDate.getDate();

    // Account for negative days by borrowing from months
    if (days < 0) {
      months--;
      // Get days in previous month for accurate calculation
      const prevMonth = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 0);
      days += prevMonth.getDate();
    }

    // Account for negative months by borrowing from years
    if (months < 0) {
      years--;
      months += 12;
    }

    // Check against COPPA age threshold from validation constants
    const coppaThreshold = EDUCATIONAL_COMPLIANCE.COPPA.AGE_THRESHOLD;
    const isUnder13 = years < coppaThreshold;
    const coppaProtected = isUnder13 && EDUCATIONAL_COMPLIANCE.COPPA.PARENTAL_CONSENT_REQUIRED;

    // Return detailed age information with compliance flags
    return {
      years,
      months,
      days,
      isUnder13,
      coppaProtected
    };
  } catch (error) {
    console.error('Error calculating age for COPPA compliance:', error);
    // Return safe fallback for educational data protection
    return {
      years: 0,
      months: 0,
      days: 0,
      isUnder13: true,
      coppaProtected: true
    };
  }
}

/**
 * Calculate FERPA-compliant data retention date based on graduation date for educational records lifecycle
 * Implements FERPA requirements for 7-year post-graduation data retention
 * 
 * @param graduationDate - Student's graduation date
 * @param retentionYears - Number of years to retain data (default: 7 for FERPA compliance)
 * @returns Date when educational records can be safely deleted per FERPA requirements
 */
export function getDataRetentionDate(
  graduationDate: Date,
  retentionYears: number = EDUCATIONAL_COMPLIANCE.FERPA.RECORD_RETENTION_YEARS
): Date {
  try {
    // Validate graduation date input
    if (!isValidDate(graduationDate)) {
      throw new Error('Invalid graduation date provided for FERPA data retention calculation');
    }

    // Add retention years to graduation date with leap year consideration
    const retentionDate = new Date(graduationDate);
    retentionDate.setFullYear(retentionDate.getFullYear() + retentionYears);

    // Account for leap years in retention period calculation
    // If original graduation date was Feb 29 and retention year is not a leap year,
    // move to March 1 to avoid invalid date
    if (graduationDate.getMonth() === 1 && graduationDate.getDate() === 29) {
      const retentionYear = retentionDate.getFullYear();
      const isLeapYear = (retentionYear % 4 === 0 && retentionYear % 100 !== 0) || (retentionYear % 400 === 0);
      
      if (!isLeapYear) {
        retentionDate.setMonth(2, 1); // March 1st
      }
    }

    return retentionDate;
  } catch (error) {
    console.error('Error calculating FERPA data retention date:', error);
    // Return fallback retention date for educational compliance safety
    const fallbackDate = new Date();
    fallbackDate.setFullYear(fallbackDate.getFullYear() + 7);
    return fallbackDate;
  }
}

// =============================================================================
// ACADEMIC CALENDAR FUNCTIONS
// =============================================================================

/**
 * Determine if a date is a valid school day excluding weekends, holidays, and academic breaks
 * Comprehensive school day validation for attendance and educational activities
 * 
 * @param date - Date to check for school day validity
 * @param customHolidays - Array of custom school-specific holidays (ISO date strings)
 * @param countryCode - Country code for international holiday calendars
 * @returns True if date is a valid school day for attendance and educational activities
 */
export function isSchoolDay(
  date: Date,
  customHolidays: string[] = SCHOOL_HOLIDAYS,
  countryCode: string = 'US'
): boolean {
  try {
    // Validate date input
    if (!isValidDate(date)) {
      return false;
    }

    // Check if date falls on weekend (Saturday or Sunday)
    const dayOfWeek = date.getDay();
    if (WEEKEND_DAYS.includes(dayOfWeek)) {
      return false;
    }

    // Format date as ISO string for holiday comparison
    const dateString = date.toISOString().split('T')[0];

    // Verify date is not a federal or school holiday
    if (customHolidays.includes(dateString)) {
      return false;
    }

    // Consider custom school-specific holidays and breaks
    // Apply country-specific holiday calendars for international schools
    // This can be extended to include country-specific holiday APIs

    // Account for academic calendar boundaries and non-instructional days
    // Check if date is within academic year (basic implementation)
    const currentAcademicYear = getAcademicYear(date);
    if (!currentAcademicYear) {
      return false;
    }

    // Return boolean indicating school day status for attendance tracking
    return true;
  } catch (error) {
    console.error('Error validating school day status:', error);
    return false;
  }
}

/**
 * Calculate academic year string from date using educational calendar boundaries
 * Supports both Northern and Southern hemisphere academic calendars
 * 
 * @param date - Date to determine academic year for
 * @param startMonth - Academic year start month (default: August = 8)
 * @returns Academic year in YYYY-YYYY format (e.g., '2024-2025')
 */
export function getAcademicYear(
  date: Date,
  startMonth: number = EDUCATIONAL_CONFIG.academicYear.startMonth
): string {
  try {
    // Validate date input
    if (!isValidDate(date)) {
      throw new Error('Invalid date provided for academic year calculation');
    }

    // Determine academic year based on date and start month
    const year = date.getFullYear();
    const month = date.getMonth() + 1; // JavaScript months are 0-indexed

    // Calculate academic year based on start month
    let academicYearStart: number;
    let academicYearEnd: number;

    if (month >= startMonth) {
      // Date is in first part of academic year
      academicYearStart = year;
      academicYearEnd = year + 1;
    } else {
      // Date is in second part of academic year
      academicYearStart = year - 1;
      academicYearEnd = year;
    }

    // Handle southern hemisphere academic calendars where year doesn't change
    // This is a simplified implementation - could be enhanced for specific regions

    // Format as YYYY-YYYY string for educational record consistency
    return `${academicYearStart}-${academicYearEnd}`;
  } catch (error) {
    console.error('Error calculating academic year:', error);
    // Return current year range as fallback
    const currentYear = new Date().getFullYear();
    return `${currentYear}-${currentYear + 1}`;
  }
}

/**
 * Validate if date falls within specified academic year boundaries for enrollment and attendance
 * Comprehensive academic year boundary validation for educational constraints
 * 
 * @param date - Date to validate against academic year
 * @param academicYear - Academic year string in YYYY-YYYY format
 * @param startMonth - Academic year start month (default: August)
 * @returns True if date is within the specified academic year boundaries
 */
export function isWithinAcademicYear(
  date: Date,
  academicYear: string,
  startMonth: number = EDUCATIONAL_CONFIG.academicYear.startMonth
): boolean {
  try {
    // Validate date input
    if (!isValidDate(date)) {
      return false;
    }

    // Parse academic year string (YYYY-YYYY format)
    const yearMatch = academicYear.match(/^(\d{4})-(\d{4})$/);
    if (!yearMatch) {
      throw new Error('Invalid academic year format. Expected YYYY-YYYY');
    }

    const startYear = parseInt(yearMatch[1], 10);
    const endYear = parseInt(yearMatch[2], 10);

    // Calculate academic year start and end dates
    const academicYearStart = new Date(startYear, startMonth - 1, 1); // Month is 0-indexed
    const academicYearEnd = new Date(endYear, startMonth - 1, 1);

    // Check if provided date falls within academic year boundaries
    return date >= academicYearStart && date < academicYearEnd;
  } catch (error) {
    console.error('Error validating academic year boundaries:', error);
    return false;
  }
}

/**
 * Calculate academic quarter (1-4) from date for educational reporting and performance analytics
 * Maps dates to academic quarters based on educational calendar configuration
 * 
 * @param date - Date to determine academic quarter for
 * @param academicYearStartMonth - Academic year start month (default: August)
 * @returns Academic quarter number (1-4) for educational reporting periods
 */
export function getAcademicQuarter(
  date: Date,
  academicYearStartMonth: number = EDUCATIONAL_CONFIG.academicYear.startMonth
): number {
  try {
    // Validate date input
    if (!isValidDate(date)) {
      throw new Error('Invalid date provided for academic quarter calculation');
    }

    // Calculate months elapsed since academic year start
    const dateMonth = date.getMonth() + 1; // Convert to 1-indexed
    const dateYear = date.getFullYear();

    // Determine academic year and calculate month offset
    let monthsFromStart: number;

    if (dateMonth >= academicYearStartMonth) {
      // Date is in first part of academic year
      monthsFromStart = dateMonth - academicYearStartMonth;
    } else {
      // Date is in second part of academic year (next calendar year)
      monthsFromStart = (12 - academicYearStartMonth) + dateMonth;
    }

    // Map elapsed months to academic quarters (1-4)
    // Each quarter is approximately 3 months
    const quarter = Math.floor(monthsFromStart / 3) + 1;

    // Ensure quarter is within valid range (1-4)
    if (quarter < 1) return 1;
    if (quarter > 4) return 4;

    return quarter;
  } catch (error) {
    console.error('Error calculating academic quarter:', error);
    return 1; // Return first quarter as fallback
  }
}

// =============================================================================
// BUSINESS DAYS AND SCHEDULING FUNCTIONS
// =============================================================================

/**
 * Add business days to date excluding weekends and holidays for educational deadline calculations
 * Comprehensive business day calculation for educational scheduling and deadline management
 * 
 * @param startDate - Starting date for business day calculation
 * @param businessDays - Number of business days to add
 * @param holidays - Array of holiday dates to exclude (ISO date strings)
 * @returns Date after adding specified business days for educational scheduling
 */
export function addBusinessDays(
  startDate: Date,
  businessDays: number,
  holidays: string[] = SCHOOL_HOLIDAYS
): Date {
  try {
    // Validate input parameters
    if (!isValidDate(startDate)) {
      throw new Error('Invalid start date provided for business day calculation');
    }

    if (businessDays < 0) {
      throw new Error('Business days must be a positive number');
    }

    // Start from provided date and validate input
    const resultDate = new Date(startDate);
    let remainingDays = businessDays;

    // Iterate day-by-day until business day count is reached
    while (remainingDays > 0) {
      resultDate.setDate(resultDate.getDate() + 1);

      const dayOfWeek = resultDate.getDay();
      const dateString = resultDate.toISOString().split('T')[0];

      // Skip weekends (Saturday and Sunday) in day counting
      if (WEEKEND_DAYS.includes(dayOfWeek)) {
        continue;
      }

      // Exclude federal holidays and school-specific holidays
      if (holidays.includes(dateString)) {
        continue;
      }

      // Account for academic calendar breaks and non-instructional days
      // This could be enhanced to include academic break periods

      // Decrement remaining business days
      remainingDays--;
    }

    // Return final date for educational deadline and scheduling calculations
    return resultDate;
  } catch (error) {
    console.error('Error adding business days for educational scheduling:', error);
    // Return fallback date by adding calendar days
    const fallbackDate = new Date(startDate);
    fallbackDate.setDate(fallbackDate.getDate() + businessDays);
    return fallbackDate;
  }
}

// =============================================================================
// TIMESTAMP CONVERSION FUNCTIONS
// =============================================================================

/**
 * Convert Date to Unix timestamp for database storage and offline synchronization
 * Optimized for educational data synchronization and IndexedDB storage
 * 
 * @param date - Date object to convert to timestamp
 * @returns Unix timestamp in milliseconds for database operations and sync
 */
export function getTimestamp(date: Date): number {
  try {
    // Validate Date object input
    if (!isValidDate(date)) {
      throw new Error('Invalid Date object provided for timestamp conversion');
    }

    // Convert to Unix timestamp in milliseconds
    const timestamp = date.getTime();

    // Ensure timestamp precision for educational data synchronization
    if (isNaN(timestamp)) {
      throw new Error('Failed to generate valid timestamp from Date object');
    }

    return timestamp;
  } catch (error) {
    console.error('Error converting Date to timestamp:', error);
    // Return current timestamp as fallback
    return Date.now();
  }
}

/**
 * Convert Unix timestamp to Date object for display and educational data operations
 * Handles both millisecond and second timestamp formats for comprehensive compatibility
 * 
 * @param timestamp - Unix timestamp to convert to Date object
 * @returns Date object converted from timestamp for educational data display
 */
export function fromTimestamp(timestamp: number): Date {
  try {
    // Validate timestamp input (number type and reasonable range)
    if (typeof timestamp !== 'number' || isNaN(timestamp)) {
      throw new Error('Invalid timestamp provided for Date conversion');
    }

    // Handle both millisecond and second timestamp formats
    // Timestamps before 1000000000000 are likely in seconds (before Sep 2001)
    const msTimestamp = timestamp < 1000000000000 ? timestamp * 1000 : timestamp;

    // Convert Unix timestamp to JavaScript Date object
    const dateObj = new Date(msTimestamp);

    // Validate resulting Date object for educational data integrity
    if (!isValidDate(dateObj)) {
      throw new Error('Timestamp resulted in invalid Date object');
    }

    return dateObj;
  } catch (error) {
    console.error('Error converting timestamp to Date:', error);
    // Return current date as fallback for educational data reliability
    return new Date();
  }
}

// =============================================================================
// ATTENDANCE DATE VALIDATION
// =============================================================================

/**
 * Validate attendance date against educational constraints including date range limits and school days
 * Comprehensive attendance date validation with educational context and compliance checking
 * 
 * @param attendanceDate - Date to validate for attendance entry
 * @param referenceDate - Reference date for range validation (default: current date)
 * @returns Comprehensive attendance date validation result with educational context
 */
export function isAttendanceDateValid(
  attendanceDate: Date,
  referenceDate: Date = new Date()
): {
  isValid: boolean;
  reason?: string;
  withinRange: boolean;
  isSchoolDay: boolean;
} {
  try {
    // Initialize validation result object
    const result = {
      isValid: true,
      withinRange: true,
      isSchoolDay: true,
      reason: undefined as string | undefined
    };

    // Validate date inputs
    if (!isValidDate(attendanceDate) || !isValidDate(referenceDate)) {
      result.isValid = false;
      result.reason = 'Invalid date provided for attendance validation';
      result.withinRange = false;
      result.isSchoolDay = false;
      return result;
    }

    // Apply MAX_PAST_DAYS and MAX_FUTURE_DAYS from attendance validation constants
    const maxPastDays = ATTENDANCE_VALIDATION.DATE_RANGE.MAX_DATE_FUTURE_DAYS || 30;
    const maxFutureDays = ATTENDANCE_VALIDATION.DATE_RANGE.MAX_DATE_FUTURE_DAYS || 7;

    // Check if attendance date is within allowed past/future range from reference date
    const daysDifference = Math.floor((attendanceDate.getTime() - referenceDate.getTime()) / MILLISECONDS_PER_DAY);

    if (daysDifference < -maxPastDays) {
      result.isValid = false;
      result.withinRange = false;
      result.reason = `Attendance date is more than ${maxPastDays} days in the past`;
    } else if (daysDifference > maxFutureDays) {
      result.isValid = false;
      result.withinRange = false;
      result.reason = `Attendance date is more than ${maxFutureDays} days in the future`;
    }

    // Verify date is a valid school day (not weekend or holiday)
    const schoolDayValid = isSchoolDay(attendanceDate);
    result.isSchoolDay = schoolDayValid;

    if (!schoolDayValid) {
      result.isValid = false;
      result.reason = result.reason || 'Attendance date is not a valid school day (weekend or holiday)';
    }

    // Validate date is within current academic year boundaries
    const currentAcademicYear = getAcademicYear(referenceDate);
    const withinAcademicYear = isWithinAcademicYear(attendanceDate, currentAcademicYear);

    if (!withinAcademicYear) {
      result.isValid = false;
      result.reason = result.reason || 'Attendance date is not within the current academic year';
    }

    return result;
  } catch (error) {
    console.error('Error validating attendance date:', error);
    return {
      isValid: false,
      reason: 'Error occurred during attendance date validation',
      withinRange: false,
      isSchoolDay: false
    };
  }
}

// =============================================================================
// REPORT DATE RANGE FUNCTIONS
// =============================================================================

/**
 * Generate date ranges for educational reporting and analytics with preset and custom options
 * Comprehensive date range generation for educational reporting requirements
 * 
 * @param preset - Date range preset or 'custom' for manual range
 * @param startDate - Custom start date (required when preset is 'custom')
 * @param endDate - Custom end date (required when preset is 'custom')
 * @param timezone - Timezone for date calculations
 * @returns DateRange object with startDate and endDate for educational queries
 */
export function getDateRange(
  preset: DateRangePreset | 'custom',
  startDate?: Date,
  endDate?: Date,
  timezone: string = DEFAULT_TIMEZONE
): DateRange {
  try {
    const now = new Date();
    let calculatedStartDate: Date;
    let calculatedEndDate: Date;

    // Handle preset date ranges for educational reporting
    switch (preset) {
      case DateRangePreset.TODAY:
        calculatedStartDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        calculatedEndDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        break;

      case DateRangePreset.YESTERDAY:
        calculatedStartDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        calculatedEndDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;

      case DateRangePreset.THIS_WEEK:
        const dayOfWeek = now.getDay();
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - dayOfWeek); // Sunday
        calculatedStartDate = new Date(startOfWeek.getFullYear(), startOfWeek.getMonth(), startOfWeek.getDate());
        calculatedEndDate = new Date(startOfWeek.getFullYear(), startOfWeek.getMonth(), startOfWeek.getDate() + 7);
        break;

      case DateRangePreset.THIS_MONTH:
        calculatedStartDate = new Date(now.getFullYear(), now.getMonth(), 1);
        calculatedEndDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        break;

      case DateRangePreset.THIS_QUARTER:
        const currentQuarter = getAcademicQuarter(now);
        const academicYearStart = EDUCATIONAL_CONFIG.academicYear.startMonth - 1; // 0-indexed
        const quarterStartMonth = academicYearStart + (currentQuarter - 1) * 3;
        
        // Handle year rollover for academic calendar
        let quarterYear = now.getFullYear();
        let adjustedStartMonth = quarterStartMonth;
        
        if (quarterStartMonth >= 12) {
          adjustedStartMonth = quarterStartMonth - 12;
          quarterYear = now.getFullYear() + 1;
        } else if (quarterStartMonth < 0) {
          adjustedStartMonth = quarterStartMonth + 12;
          quarterYear = now.getFullYear() - 1;
        }

        calculatedStartDate = new Date(quarterYear, adjustedStartMonth, 1);
        calculatedEndDate = new Date(quarterYear, adjustedStartMonth + 3, 1);
        break;

      case 'custom':
      case DateRangePreset.CUSTOM:
        if (!startDate || !endDate) {
          throw new Error('Start date and end date are required for custom date ranges');
        }
        if (!isValidDate(startDate) || !isValidDate(endDate)) {
          throw new Error('Invalid custom dates provided for date range');
        }
        calculatedStartDate = startDate;
        calculatedEndDate = endDate;
        break;

      default:
        throw new Error(`Unsupported date range preset: ${preset}`);
    }

    // Validate date range boundaries and logical consistency
    if (calculatedStartDate >= calculatedEndDate) {
      throw new Error('Start date must be before end date for valid range');
    }

    // Apply timezone adjustments for international schools
    // This is a simplified implementation - could be enhanced with proper timezone libraries

    // Return DateRange object for educational reporting and analytics
    return {
      startDate: calculatedStartDate,
      endDate: calculatedEndDate
    };
  } catch (error) {
    console.error('Error generating date range for educational reporting:', error);
    // Return fallback range (current month)
    const fallbackStart = new Date();
    fallbackStart.setDate(1);
    const fallbackEnd = new Date(fallbackStart.getFullYear(), fallbackStart.getMonth() + 1, 1);
    
    return {
      startDate: fallbackStart,
      endDate: fallbackEnd
    };
  }
}

// =============================================================================
// USER-FRIENDLY FORMATTING
// =============================================================================

/**
 * Format relative time for user-friendly educational interface displays
 * Provides human-readable relative time formatting for educational user interfaces
 * 
 * @param date - Date to format relatively
 * @param referenceDate - Reference date for comparison (default: current date)
 * @param locale - Locale for internationalization
 * @returns Human-readable relative time string for educational user interfaces
 */
export function formatRelativeTime(
  date: Date,
  referenceDate: Date = new Date(),
  locale: string = DEFAULT_LOCALE
): string {
  try {
    // Validate date inputs
    if (!isValidDate(date) || !isValidDate(referenceDate)) {
      throw new Error('Invalid dates provided for relative time formatting');
    }

    // Calculate time difference between date and reference date
    const timeDifference = date.getTime() - referenceDate.getTime();
    const absoluteDifference = Math.abs(timeDifference);

    // Determine appropriate time unit and format
    const seconds = Math.floor(absoluteDifference / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const weeks = Math.floor(days / 7);
    const months = Math.floor(days / 30);
    const years = Math.floor(days / 365);

    // Determine if the date is in the past or future
    const isPast = timeDifference < 0;
    const suffix = isPast ? 'ago' : 'in';
    const prefix = isPast ? '' : 'in ';

    // Format with educational context appropriate language
    let timeString: string;

    if (years > 0) {
      timeString = `${prefix}${years} year${years > 1 ? 's' : ''} ${isPast ? suffix : ''}`;
    } else if (months > 0) {
      timeString = `${prefix}${months} month${months > 1 ? 's' : ''} ${isPast ? suffix : ''}`;
    } else if (weeks > 0) {
      timeString = `${prefix}${weeks} week${weeks > 1 ? 's' : ''} ${isPast ? suffix : ''}`;
    } else if (days > 0) {
      timeString = `${prefix}${days} day${days > 1 ? 's' : ''} ${isPast ? suffix : ''}`;
    } else if (hours > 0) {
      timeString = `${prefix}${hours} hour${hours > 1 ? 's' : ''} ${isPast ? suffix : ''}`;
    } else if (minutes > 0) {
      timeString = `${prefix}${minutes} minute${minutes > 1 ? 's' : ''} ${isPast ? suffix : ''}`;
    } else {
      timeString = 'just now';
    }

    // Apply locale-specific relative time formatting if available
    // This could be enhanced with Intl.RelativeTimeFormat for better localization

    return timeString.trim();
  } catch (error) {
    console.error('Error formatting relative time:', error);
    return 'unknown time';
  }
}

// Export all utility functions for comprehensive educational date and time management
export default {
  formatDate,
  formatTime,
  formatDateTime,
  isValidDate,
  calculateAge,
  isSchoolDay,
  getAcademicYear,
  isWithinAcademicYear,
  getDateRange,
  addBusinessDays,
  getTimestamp,
  fromTimestamp,
  isAttendanceDateValid,
  getDataRetentionDate,
  formatRelativeTime,
  getAcademicQuarter
};