/**
 * Comprehensive Formatting Utility Library for School Management System Progressive Web Application
 * 
 * Provides educational-specific formatting functions including:
 * - Student profile display formatting with COPPA privacy protection
 * - Staff information presentation with professional titles
 * - Supply chain data formatting with inventory management
 * - Infrastructure assessment display with GPS and capacity formatting
 * - FERPA/COPPA compliant data masking and privacy-aware formatting
 * - PWA-optimized formatting operations for offline-first educational workflows
 * - International educational institution support with multi-locale formatting
 * - Role-based data masking with hierarchical educational access control
 * 
 * @version 1.0.0
 * @compliance FERPA, COPPA
 * @offline-first Supports 30-day offline operation without external dependencies
 */

// =============================================================================
// IMPORTS AND DEPENDENCIES
// =============================================================================

// Internal type imports for comprehensive educational data modeling
import type { 
  Student, 
  PersonalInfo, 
  Guardian 
} from '../types/student';

import type { 
  Staff, 
  StaffRole, 
  ContactInfo 
} from '../types/staff';

import type { 
  Supply, 
  ConditionRating 
} from '../types/supply';

import type { 
  Infrastructure, 
  GPSCoordinates 
} from '../types/infrastructure';

import type { 
  UserRole 
} from '../types/auth';

import type { 
  GradeLevel 
} from '../types/student';

import type { 
  AttendanceStatus 
} from '../types/attendance';

// Configuration imports for educational institution settings
import { 
  EDUCATIONAL_CONFIG 
} from '../constants/config';

// Validation pattern imports for data formatting compliance
import { 
  REGEX_PATTERNS 
} from '../constants/validation';

// Date/time utility imports for educational date formatting
import { 
  formatDate, 
  formatDateTime, 
  calculateAge 
} from './dateTime';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/**
 * Default locale for educational institution formatting with international support
 */
const DEFAULT_LOCALE: string = 'en-US';

/**
 * Default currency for supply cost formatting and budget management
 */
const DEFAULT_CURRENCY: string = 'USD';

/**
 * Character used for data masking in privacy protection and FERPA/COPPA compliance
 */
const MASKING_CHARACTER: string = '*';

/**
 * Phone number display format configurations for international educational institutions
 */
const PHONE_DISPLAY_FORMATS: Record<string, string> = {
  US: '(XXX) XXX-XXXX',
  INTERNATIONAL: '+X XXX XXX XXXX'
};

/**
 * Currency display options for educational budget and supply cost formatting
 */
const CURRENCY_DISPLAY_OPTIONS: Intl.NumberFormatOptions = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  style: 'currency'
};

/**
 * Percentage display options for educational analytics and performance metrics
 */
const PERCENTAGE_DISPLAY_OPTIONS: Intl.NumberFormatOptions = {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  style: 'percent'
};

/**
 * Number display options for general numeric formatting in educational context
 */
const NUMBER_DISPLAY_OPTIONS: Intl.NumberFormatOptions = {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
};

/**
 * GPS coordinate precision for facility location display (6 decimal places)
 */
const GPS_COORDINATE_PRECISION: number = 6;

/**
 * Capacity unit labels for educational facility management and space planning
 */
const CAPACITY_UNITS: Record<string, string> = {
  STUDENTS: 'students',
  SQUARE_FEET: 'sq ft',
  CUBIC_FEET: 'cu ft'
};

/**
 * Condition rating descriptive labels for educational asset management
 */
const CONDITION_RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent'
};

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Privacy level enumeration for educational data classification and FERPA/COPPA compliance
 */
export enum PrivacyLevel {
  PUBLIC = 'public',
  RESTRICTED = 'restricted',
  CONFIDENTIAL = 'confidential',
  COPPA_PROTECTED = 'coppa_protected'
}

/**
 * Comprehensive formatting options interface for configurable educational data formatting
 */
export interface FormattingOptions {
  /** Locale for international educational institution support */
  locale?: string;
  /** Viewer role for role-based data masking and privacy protection */
  viewerRole?: UserRole;
  /** Privacy level for FERPA/COPPA compliant data presentation */
  privacyLevel?: PrivacyLevel;
  /** Include units in formatted output for educational context */
  includeUnits?: boolean;
}

/**
 * Masking options interface for FERPA/COPPA compliant data privacy protection
 */
export interface MaskingOptions {
  /** Character used for masking sensitive information */
  maskCharacter?: string;
  /** Preserve original data length for formatting consistency */
  preserveLength?: boolean;
  /** Show first N characters for partial identification */
  showFirst?: number;
  /** Show last N characters for partial identification */
  showLast?: number;
}

/**
 * Address interface for comprehensive location formatting with privacy support
 */
interface Address {
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

// =============================================================================
// STUDENT DATA FORMATTING FUNCTIONS
// =============================================================================

/**
 * Format student name with COPPA-compliant privacy protection and role-based masking
 * Implements comprehensive privacy controls for educational display with age-based protection
 * 
 * @param student - Student object containing name and age information
 * @param viewerRole - Role of the user viewing the student data for access control
 * @param isFullDisplay - Whether to show full name or apply privacy masking
 * @param locale - Locale for name formatting conventions (default: en-US)
 * @returns Formatted student name with appropriate privacy masking based on viewer role and COPPA compliance
 */
export function formatStudentName(
  student: Student,
  viewerRole: UserRole = UserRole.TEACHER,
  isFullDisplay: boolean = false,
  locale: string = DEFAULT_LOCALE
): string {
  try {
    // Extract personal information with null safety checks
    const personalInfo = student.personalInfo;
    if (!personalInfo || !personalInfo.firstName || !personalInfo.lastName) {
      return 'Unknown Student';
    }

    // Check student age for COPPA protection (under 13)
    const studentAge = calculateAge(personalInfo.dateOfBirth);
    const isCOPPAProtected = studentAge < 13;

    // Apply role-based masking rules based on viewer permissions
    const hasFullAccess = viewerRole === UserRole.PRINCIPAL || viewerRole === UserRole.DISTRICT_ADMIN;
    const hasLimitedAccess = viewerRole === UserRole.TEACHER;

    // Handle COPPA-protected students with strict privacy controls
    if (isCOPPAProtected && !hasFullAccess) {
      // Show only initials for COPPA-protected students to unauthorized viewers
      const firstInitial = personalInfo.firstName.charAt(0).toUpperCase();
      const lastInitial = personalInfo.lastName.charAt(0).toUpperCase();
      return `${firstInitial}.${lastInitial}.`;
    }

    // Apply role-based masking for non-COPPA students
    if (!isFullDisplay && !hasFullAccess) {
      if (hasLimitedAccess) {
        // Teachers can see first name and last initial for their assigned students
        const lastInitial = personalInfo.lastName.charAt(0).toUpperCase();
        return `${personalInfo.firstName} ${lastInitial}.`;
      } else {
        // Other roles see initials only
        const firstInitial = personalInfo.firstName.charAt(0).toUpperCase();
        const lastInitial = personalInfo.lastName.charAt(0).toUpperCase();
        return `${firstInitial}.${lastInitial}.`;
      }
    }

    // Format name according to locale-specific conventions
    const firstName = capitalizeText(personalInfo.firstName, 'proper', locale, false);
    const lastName = capitalizeText(personalInfo.lastName, 'proper', locale, false);
    const middleName = personalInfo.middleName ? 
      capitalizeText(personalInfo.middleName, 'proper', locale, false) : '';

    // Handle locale-specific name ordering and formatting
    if (locale.startsWith('zh') || locale.startsWith('ja') || locale.startsWith('ko')) {
      // East Asian name format: Last First Middle
      return middleName ? `${lastName} ${firstName} ${middleName}` : `${lastName} ${firstName}`;
    } else {
      // Western name format: First Middle Last
      return middleName ? `${firstName} ${middleName} ${lastName}` : `${firstName} ${lastName}`;
    }
  } catch (error) {
    console.error('Error formatting student name:', error);
    return 'Name Display Error';
  }
}

/**
 * Format student ID with educational institution standards and privacy-aware display
 * Implements institutional ID formatting with role-based masking for identification security
 * 
 * @param studentId - Raw student ID string
 * @param viewerRole - Role of the user viewing the ID for access control
 * @param isFullDisplay - Whether to show full ID or apply partial masking
 * @param format - ID format style (default: standard institutional format)
 * @returns Formatted student ID with appropriate masking and educational institution formatting standards
 */
export function formatStudentId(
  studentId: string,
  viewerRole: UserRole = UserRole.TEACHER,
  isFullDisplay: boolean = false,
  format: string = 'standard'
): string {
  try {
    if (!studentId || typeof studentId !== 'string') {
      return 'No ID';
    }

    // Clean and validate student ID format
    const cleanId = studentId.trim().toUpperCase();
    
    // Validate ID format against institutional standards
    if (!REGEX_PATTERNS.STUDENT_ID.test(cleanId)) {
      return 'Invalid ID Format';
    }

    // Check viewer role permissions for full ID display
    const hasFullAccess = viewerRole === UserRole.PRINCIPAL || viewerRole === UserRole.DISTRICT_ADMIN;
    
    // Apply partial masking for unauthorized viewers
    if (!isFullDisplay && !hasFullAccess) {
      return maskSensitiveData(cleanId, viewerRole, 'studentId', {
        showFirst: 2,
        showLast: 2,
        maskCharacter: MASKING_CHARACTER
      });
    }

    // Apply educational institution ID formatting standards
    switch (format) {
      case 'standard':
        // Standard format: STU-2024-001234
        if (cleanId.length >= 8) {
          return `STU-${cleanId.substring(0, 4)}-${cleanId.substring(4)}`;
        }
        return `STU-${cleanId}`;
        
      case 'compact':
        // Compact format: S24001234
        return `S${cleanId.substring(2, 4)}${cleanId.substring(4)}`;
        
      case 'verbose':
        // Verbose format: Student-2024-Fall-001234
        const year = new Date().getFullYear();
        const term = new Date().getMonth() < 6 ? 'Spring' : 'Fall';
        return `Student-${year}-${term}-${cleanId.substring(4)}`;
        
      default:
        return cleanId;
    }
  } catch (error) {
    console.error('Error formatting student ID:', error);
    return 'ID Format Error';
  }
}

// =============================================================================
// STAFF DATA FORMATTING FUNCTIONS
// =============================================================================

/**
 * Format staff member name with professional title and role-appropriate display
 * Implements professional name formatting for educational directory with title integration
 * 
 * @param staff - Staff object containing name and role information
 * @param includeTitle - Whether to include professional title in formatted name
 * @param includeRole - Whether to include role designation for educational context
 * @param locale - Locale for name formatting conventions (default: en-US)
 * @returns Formatted staff name with professional title and role information for educational display
 */
export function formatStaffName(
  staff: Staff,
  includeTitle: boolean = false,
  includeRole: boolean = false,
  locale: string = DEFAULT_LOCALE
): string {
  try {
    // Extract staff personal information with null safety
    const personalInfo = staff.personalInfo;
    if (!personalInfo || !personalInfo.firstName || !personalInfo.lastName) {
      return 'Unknown Staff Member';
    }

    // Format name components with proper capitalization
    const firstName = capitalizeText(personalInfo.firstName, 'proper', locale, false);
    const lastName = capitalizeText(personalInfo.lastName, 'proper', locale, false);
    const middleName = personalInfo.middleName ? 
      capitalizeText(personalInfo.middleName, 'proper', locale, false) : '';

    // Build base name string
    let formattedName = middleName ? `${firstName} ${middleName} ${lastName}` : `${firstName} ${lastName}`;

    // Add professional title if requested and available
    if (includeTitle && staff.professionalTitle) {
      const title = capitalizeText(staff.professionalTitle, 'title', locale, true);
      formattedName = `${title} ${formattedName}`;
    }

    // Add role designation for educational context
    if (includeRole && staff.role) {
      const roleDisplayName = formatStaffRole(staff.role, locale);
      formattedName = `${formattedName}, ${roleDisplayName}`;
    }

    return formattedName;
  } catch (error) {
    console.error('Error formatting staff name:', error);
    return 'Staff Name Error';
  }
}

/**
 * Format staff employee ID with institutional standards and role-based display
 * Implements HR ID formatting with department and role indicators for educational context
 * 
 * @param staffId - Raw staff employee ID string
 * @param format - ID format style for institutional consistency
 * @param includeDepartment - Whether to include department prefix
 * @param includeRole - Whether to include role indicator
 * @returns Formatted staff ID with institutional formatting and optional department/role indicators
 */
export function formatStaffId(
  staffId: string,
  format: string = 'standard',
  includeDepartment: boolean = false,
  includeRole: boolean = false
): string {
  try {
    if (!staffId || typeof staffId !== 'string') {
      return 'No Staff ID';
    }

    // Clean and validate staff ID format
    const cleanId = staffId.trim().toUpperCase();
    
    // Validate ID format against institutional standards
    if (!REGEX_PATTERNS.STAFF_ID.test(cleanId)) {
      return 'Invalid Staff ID';
    }

    // Apply institutional employee ID formatting standards
    switch (format) {
      case 'standard':
        // Standard format: EMP-001234
        return `EMP-${cleanId.padStart(6, '0')}`;
        
      case 'department':
        // Department format: DEPT-001234 (if department info available)
        const deptCode = includeDepartment ? 'DEPT' : 'EMP';
        return `${deptCode}-${cleanId.padStart(6, '0')}`;
        
      case 'role':
        // Role format: TCH-001234 (Teacher), ADM-001234 (Admin), etc.
        const roleCode = includeRole ? 'TCH' : 'EMP';
        return `${roleCode}-${cleanId.padStart(6, '0')}`;
        
      case 'full':
        // Full format: EMP-DEPT-TCH-001234
        return `EMP-DEPT-TCH-${cleanId.padStart(6, '0')}`;
        
      default:
        return cleanId;
    }
  } catch (error) {
    console.error('Error formatting staff ID:', error);
    return 'Staff ID Error';
  }
}

// =============================================================================
// CONTACT INFORMATION FORMATTING FUNCTIONS
// =============================================================================

/**
 * Format phone numbers with international and US formatting support
 * Implements comprehensive phone number formatting for educational contact management
 * 
 * @param phoneNumber - Raw phone number string with any formatting
 * @param countryCode - ISO country code for regional formatting (default: US)
 * @param format - Phone number format style preference
 * @param includeCountryCode - Whether to include country code prefix
 * @returns Formatted phone number appropriate for educational contact display and international support
 */
export function formatPhoneNumber(
  phoneNumber: string,
  countryCode: string = 'US',
  format: string = 'standard',
  includeCountryCode: boolean = false
): string {
  try {
    if (!phoneNumber || typeof phoneNumber !== 'string') {
      return 'No Phone';
    }

    // Clean phone number of non-numeric characters
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    
    if (!cleanPhone) {
      return 'Invalid Phone';
    }

    // Detect phone number format (US vs international)
    const isUSPhone = REGEX_PATTERNS.PHONE_US.test(phoneNumber);
    const isInternationalPhone = REGEX_PATTERNS.PHONE_INTERNATIONAL.test(phoneNumber);

    // Handle US phone number formatting
    if (isUSPhone || (countryCode === 'US' && cleanPhone.length === 10)) {
      const area = cleanPhone.substring(0, 3);
      const exchange = cleanPhone.substring(3, 6);
      const number = cleanPhone.substring(6, 10);
      
      switch (format) {
        case 'standard':
          return `(${area}) ${exchange}-${number}`;
        case 'dots':
          return `${area}.${exchange}.${number}`;
        case 'dashes':
          return `${area}-${exchange}-${number}`;
        case 'compact':
          return cleanPhone;
        default:
          return `(${area}) ${exchange}-${number}`;
      }
    }

    // Handle international phone number formatting
    if (isInternationalPhone || cleanPhone.length > 10) {
      let formattedNumber = cleanPhone;
      
      // Apply country-specific formatting patterns
      if (includeCountryCode && !cleanPhone.startsWith('1')) {
        // Add default country code if not present
        const countryPrefix = getCountryCallingCode(countryCode);
        formattedNumber = `${countryPrefix}${cleanPhone}`;
      }

      // Format with international pattern: +X XXX XXX XXXX
      if (formattedNumber.length >= 10) {
        const countryCodePart = formattedNumber.substring(0, formattedNumber.length - 10);
        const mainNumber = formattedNumber.substring(formattedNumber.length - 10);
        const area = mainNumber.substring(0, 3);
        const exchange = mainNumber.substring(3, 6);
        const number = mainNumber.substring(6);
        
        return includeCountryCode ? 
          `+${countryCodePart} ${area} ${exchange} ${number}` :
          `${area} ${exchange} ${number}`;
      }
    }

    // Fallback formatting for unrecognized patterns
    return cleanPhone;
  } catch (error) {
    console.error('Error formatting phone number:', error);
    return 'Phone Format Error';
  }
}

/**
 * Format addresses with international support and privacy-aware display
 * Implements comprehensive address formatting with FERPA-compliant privacy masking
 * 
 * @param address - Address object with components
 * @param viewerRole - Role of user for privacy masking
 * @param isFullDisplay - Whether to show complete address
 * @param locale - Locale for address formatting conventions
 * @returns Formatted address with appropriate privacy masking and international formatting standards
 */
export function formatAddress(
  address: Address,
  viewerRole: UserRole = UserRole.TEACHER,
  isFullDisplay: boolean = false,
  locale: string = DEFAULT_LOCALE
): string {
  try {
    if (!address || Object.keys(address).length === 0) {
      return 'No Address Available';
    }

    // Check viewer permissions for full address display
    const hasFullAccess = viewerRole === UserRole.PRINCIPAL || viewerRole === UserRole.DISTRICT_ADMIN;
    
    // Apply role-based privacy masking for address components
    if (!isFullDisplay && !hasFullAccess) {
      // Show only city and state for privacy protection
      const city = address.city || '';
      const state = address.state || '';
      return city && state ? `${city}, ${state}` : 'Address Restricted';
    }

    // Format address according to international postal standards
    const components: string[] = [];
    
    if (address.street) {
      components.push(capitalizeText(address.street, 'title', locale, false));
    }
    
    if (address.city && address.state) {
      const cityState = `${capitalizeText(address.city, 'proper', locale, false)}, ${address.state.toUpperCase()}`;
      components.push(cityState);
    }
    
    if (address.postalCode) {
      // Apply locale-specific postal code formatting
      const formattedPostalCode = formatPostalCode(address.postalCode, locale);
      components.push(formattedPostalCode);
    }
    
    if (address.country && locale !== 'en-US') {
      components.push(capitalizeText(address.country, 'proper', locale, false));
    }

    // Return formatted address with appropriate line breaks
    return components.join('\n');
  } catch (error) {
    console.error('Error formatting address:', error);
    return 'Address Format Error';
  }
}

// =============================================================================
// FINANCIAL AND MEASUREMENT FORMATTING FUNCTIONS
// =============================================================================

/**
 * Format currency amounts for educational supply costs and budget display
 * Implements comprehensive currency formatting with international locale support
 * 
 * @param amount - Numeric amount to format
 * @param currencyCode - ISO currency code (default: USD)
 * @param locale - Locale for currency formatting
 * @param options - Additional Intl.NumberFormat options
 * @returns Formatted currency amount with proper locale and educational context display
 */
export function formatCurrency(
  amount: number,
  currencyCode: string = DEFAULT_CURRENCY,
  locale: string = DEFAULT_LOCALE,
  options?: Intl.NumberFormatOptions
): string {
  try {
    // Validate currency amount and apply rounding rules
    if (typeof amount !== 'number' || isNaN(amount)) {
      return 'Invalid Amount';
    }

    // Apply educational institution currency preferences
    const currencyOptions: Intl.NumberFormatOptions = {
      ...CURRENCY_DISPLAY_OPTIONS,
      currency: currencyCode,
      ...options
    };

    // Handle zero amounts and negative values appropriately
    if (amount === 0) {
      return new Intl.NumberFormat(locale, currencyOptions).format(0);
    }

    // Apply compact formatting for large amounts if needed
    if (Math.abs(amount) >= 1000000) {
      return new Intl.NumberFormat(locale, {
        ...currencyOptions,
        notation: 'compact',
        maximumFractionDigits: 1
      }).format(amount);
    }

    // Return properly formatted currency for educational budget display
    return new Intl.NumberFormat(locale, currencyOptions).format(amount);
  } catch (error) {
    console.error('Error formatting currency:', error);
    return 'Currency Error';
  }
}

/**
 * Format supply quantities with units and educational inventory display standards
 * Implements comprehensive quantity formatting for supply chain management
 * 
 * @param quantity - Numeric quantity to format
 * @param unit - Unit of measurement (optional)
 * @param includePlural - Whether to apply pluralization rules
 * @param locale - Locale for number formatting
 * @returns Formatted quantity with appropriate units and pluralization for educational inventory display
 */
export function formatQuantity(
  quantity: number,
  unit?: string,
  includePlural: boolean = true,
  locale: string = DEFAULT_LOCALE
): string {
  try {
    // Validate quantity input
    if (typeof quantity !== 'number' || isNaN(quantity)) {
      return 'Invalid Quantity';
    }

    // Format quantity number with locale-appropriate separators
    const formattedNumber = new Intl.NumberFormat(locale, NUMBER_DISPLAY_OPTIONS).format(quantity);

    // Handle unit display and pluralization
    if (!unit) {
      return formattedNumber;
    }

    // Apply educational inventory display standards
    let displayUnit = unit.toLowerCase();
    
    // Handle pluralization rules for different quantities
    if (includePlural) {
      if (Math.abs(quantity) !== 1) {
        displayUnit = pluralizeUnit(displayUnit, locale);
      }
    }

    // Return formatted quantity string for educational supply management
    return `${formattedNumber} ${displayUnit}`;
  } catch (error) {
    console.error('Error formatting quantity:', error);
    return 'Quantity Error';
  }
}

/**
 * Format percentage values for educational analytics and performance metrics
 * Implements precise percentage formatting with proper decimal precision
 * 
 * @param value - Decimal value to convert to percentage (0.85 = 85%)
 * @param decimals - Number of decimal places to display
 * @param locale - Locale for percentage formatting
 * @param includeSign - Whether to include the percentage sign
 * @returns Formatted percentage with proper precision for educational analytics and performance reporting
 */
export function formatPercentage(
  value: number,
  decimals: number = 1,
  locale: string = DEFAULT_LOCALE,
  includeSign: boolean = true
): string {
  try {
    // Validate percentage input
    if (typeof value !== 'number' || isNaN(value)) {
      return 'Invalid Percentage';
    }

    // Configure percentage formatting options
    const percentageOptions: Intl.NumberFormatOptions = {
      style: includeSign ? 'percent' : 'decimal',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    };

    // Convert decimal value to percentage format
    const percentageValue = includeSign ? value : value * 100;

    // Apply educational analytics display standards
    const formatted = new Intl.NumberFormat(locale, percentageOptions).format(percentageValue);

    // Return formatted percentage for educational performance metrics
    return formatted;
  } catch (error) {
    console.error('Error formatting percentage:', error);
    return 'Percentage Error';
  }
}

/**
 * Format file sizes for educational document and photo display
 * Implements comprehensive file size formatting with appropriate units
 * 
 * @param sizeInBytes - File size in bytes
 * @param decimals - Number of decimal places to display
 * @param locale - Locale for number formatting
 * @param useBinaryUnits - Whether to use binary (1024) or decimal (1000) calculations
 * @returns Formatted file size with appropriate units for educational document management
 */
export function formatFileSize(
  sizeInBytes: number,
  decimals: number = 1,
  locale: string = DEFAULT_LOCALE,
  useBinaryUnits: boolean = true
): string {
  try {
    // Validate file size input
    if (typeof sizeInBytes !== 'number' || sizeInBytes < 0 || isNaN(sizeInBytes)) {
      return 'Invalid Size';
    }

    // Handle zero file size
    if (sizeInBytes === 0) {
      return '0 bytes';
    }

    // Define unit calculations based on binary or decimal preference
    const base = useBinaryUnits ? 1024 : 1000;
    const units = useBinaryUnits 
      ? ['bytes', 'KiB', 'MiB', 'GiB', 'TiB']
      : ['bytes', 'KB', 'MB', 'GB', 'TB'];

    // Calculate appropriate file size units
    const unitIndex = Math.floor(Math.log(sizeInBytes) / Math.log(base));
    const adjustedIndex = Math.min(unitIndex, units.length - 1);
    const size = sizeInBytes / Math.pow(base, adjustedIndex);

    // Format with appropriate decimal precision
    const formattedSize = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals
    }).format(size);

    // Return formatted file size for educational document and media management
    return `${formattedSize} ${units[adjustedIndex]}`;
  } catch (error) {
    console.error('Error formatting file size:', error);
    return 'File Size Error';
  }
}

// =============================================================================
// FACILITY AND INFRASTRUCTURE FORMATTING FUNCTIONS
// =============================================================================

/**
 * Format GPS coordinates for educational facility location display
 * Implements precise GPS coordinate formatting with precision control and mapping integration
 * 
 * @param latitude - Latitude coordinate (-90 to 90)
 * @param longitude - Longitude coordinate (-180 to 180)
 * @param precision - Number of decimal places for coordinate display
 * @param format - Coordinate format style (decimal or DMS)
 * @returns Formatted GPS coordinates with specified precision for educational facility mapping
 */
export function formatGPSCoordinates(
  latitude: number,
  longitude: number,
  precision: number = GPS_COORDINATE_PRECISION,
  format: string = 'decimal'
): string {
  try {
    // Validate latitude and longitude ranges
    if (typeof latitude !== 'number' || typeof longitude !== 'number' ||
        latitude < -90 || latitude > 90 ||
        longitude < -180 || longitude > 180) {
      return 'Invalid Coordinates';
    }

    // Apply specified decimal precision for coordinate display
    const lat = parseFloat(latitude.toFixed(precision));
    const lng = parseFloat(longitude.toFixed(precision));

    // Format coordinates based on requested style
    switch (format) {
      case 'decimal':
        // Decimal degrees format: 34.052235, -118.243683
        return `${lat}, ${lng}`;
        
      case 'dms':
        // Degrees, Minutes, Seconds format: 34°03'08.0"N 118°14'37.3"W
        const latDMS = convertToDMS(lat, 'latitude');
        const lngDMS = convertToDMS(lng, 'longitude');
        return `${latDMS} ${lngDMS}`;
        
      case 'directional':
        // Include directional indicators: 34.052235°N, 118.243683°W
        const latDir = lat >= 0 ? 'N' : 'S';
        const lngDir = lng >= 0 ? 'E' : 'W';
        return `${Math.abs(lat)}°${latDir}, ${Math.abs(lng)}°${lngDir}`;
        
      default:
        return `${lat}, ${lng}`;
    }
  } catch (error) {
    console.error('Error formatting GPS coordinates:', error);
    return 'Coordinate Error';
  }
}

/**
 * Format facility capacity with appropriate units and educational space management display
 * Implements comprehensive capacity formatting for educational facility management
 * 
 * @param capacity - Numeric capacity value
 * @param capacityType - Type of capacity measurement
 * @param unit - Unit of measurement for capacity
 * @param includeLabel - Whether to include descriptive labels
 * @returns Formatted capacity with units and labels for educational facility management
 */
export function formatCapacity(
  capacity: number,
  capacityType: string = 'students',
  unit?: string,
  includeLabel: boolean = true
): string {
  try {
    // Validate capacity input
    if (typeof capacity !== 'number' || capacity < 0 || isNaN(capacity)) {
      return 'Invalid Capacity';
    }

    // Format capacity number with appropriate rounding
    const formattedCapacity = Math.round(capacity).toLocaleString();

    // Apply capacity type-specific units
    let capacityUnit = unit || CAPACITY_UNITS[capacityType.toUpperCase()] || capacityType;

    // Handle different capacity measurement standards
    if (capacity === 0) {
      return includeLabel ? `No ${capacityUnit} capacity` : '0';
    }

    // Apply space utilization formatting for educational facilities
    let displayText = `${formattedCapacity}`;
    
    if (includeLabel) {
      // Include descriptive labels for educational context
      const label = capacity === 1 ? capacityUnit.slice(0, -1) : capacityUnit;
      displayText = `${formattedCapacity} ${label}`;
    }

    // Return formatted capacity for educational facility display and planning
    return displayText;
  } catch (error) {
    console.error('Error formatting capacity:', error);
    return 'Capacity Error';
  }
}

/**
 * Format condition ratings for educational supplies and infrastructure
 * Implements comprehensive condition rating display with visual indicators
 * 
 * @param rating - Numeric condition rating (1-5 scale)
 * @param includeLabel - Whether to include descriptive condition labels
 * @param includeIcon - Whether to include visual condition indicators
 * @param format - Display format style
 * @returns Formatted condition rating with descriptive labels and visual indicators
 */
export function formatConditionRating(
  rating: number,
  includeLabel: boolean = true,
  includeIcon: boolean = false,
  format: string = 'standard'
): string {
  try {
    // Validate rating input range
    if (typeof rating !== 'number' || rating < 1 || rating > 5 || isNaN(rating)) {
      return 'Invalid Rating';
    }

    // Map numeric rating to descriptive condition labels
    const conditionLabel = CONDITION_RATING_LABELS[Math.round(rating)];
    
    // Apply color coding and visual indicators for condition status
    const conditionIcon = getConditionIcon(rating, includeIcon);
    
    // Format for educational asset management display standards
    switch (format) {
      case 'standard':
        return includeLabel ? 
          `${conditionIcon}${conditionLabel} (${rating}/5)` :
          `${conditionIcon}${rating}/5`;
          
      case 'label-only':
        return `${conditionIcon}${conditionLabel}`;
        
      case 'numeric':
        return `${conditionIcon}${rating}`;
        
      case 'verbose':
        return `${conditionIcon}Condition: ${conditionLabel} - Rating ${rating} out of 5`;
        
      default:
        return includeLabel ? 
          `${conditionIcon}${conditionLabel} (${rating}/5)` :
          `${conditionIcon}${rating}/5`;
    }
  } catch (error) {
    console.error('Error formatting condition rating:', error);
    return 'Rating Error';
  }
}

// =============================================================================
// EDUCATIONAL CONTEXT FORMATTING FUNCTIONS
// =============================================================================

/**
 * Format educational grade levels with proper academic naming conventions
 * Implements comprehensive grade level formatting with international education standards
 * 
 * @param gradeLevel - Grade level enumeration value
 * @param format - Display format style for grade levels
 * @param locale - Locale for educational terminology
 * @param includeAge - Whether to include typical age range for grade level
 * @returns Formatted grade level with educational standards and optional age range
 */
export function formatGradeLevel(
  gradeLevel: GradeLevel,
  format: string = 'standard',
  locale: string = DEFAULT_LOCALE,
  includeAge: boolean = false
): string {
  try {
    // Map grade level enum to display-friendly format
    const gradeDisplayMap: Record<GradeLevel, string> = {
      [GradeLevel.PREKINDERGARTEN]: 'Pre-K',
      [GradeLevel.KINDERGARTEN]: 'Kindergarten',
      [GradeLevel.GRADE_1]: '1st Grade',
      [GradeLevel.GRADE_2]: '2nd Grade',
      [GradeLevel.GRADE_3]: '3rd Grade',
      [GradeLevel.GRADE_4]: '4th Grade',
      [GradeLevel.GRADE_5]: '5th Grade',
      [GradeLevel.GRADE_6]: '6th Grade',
      [GradeLevel.GRADE_7]: '7th Grade',
      [GradeLevel.GRADE_8]: '8th Grade',
      [GradeLevel.GRADE_9]: '9th Grade',
      [GradeLevel.GRADE_10]: '10th Grade',
      [GradeLevel.GRADE_11]: '11th Grade',
      [GradeLevel.GRADE_12]: '12th Grade'
    };

    // Get base grade display name
    let gradeDisplay = gradeDisplayMap[gradeLevel] || 'Unknown Grade';

    // Apply educational naming conventions based on format
    switch (format) {
      case 'standard':
        break; // Use default mapping
        
      case 'short':
        gradeDisplay = gradeDisplay.replace(' Grade', '').replace('Kindergarten', 'K');
        break;
        
      case 'numeric':
        const numericMap: Record<GradeLevel, string> = {
          [GradeLevel.PREKINDERGARTEN]: 'PK',
          [GradeLevel.KINDERGARTEN]: 'K',
          [GradeLevel.GRADE_1]: '1',
          [GradeLevel.GRADE_2]: '2',
          [GradeLevel.GRADE_3]: '3',
          [GradeLevel.GRADE_4]: '4',
          [GradeLevel.GRADE_5]: '5',
          [GradeLevel.GRADE_6]: '6',
          [GradeLevel.GRADE_7]: '7',
          [GradeLevel.GRADE_8]: '8',
          [GradeLevel.GRADE_9]: '9',
          [GradeLevel.GRADE_10]: '10',
          [GradeLevel.GRADE_11]: '11',
          [GradeLevel.GRADE_12]: '12'
        };
        gradeDisplay = numericMap[gradeLevel] || 'N/A';
        break;
        
      case 'verbose':
        gradeDisplay = `Grade Level: ${gradeDisplay}`;
        break;
    }

    // Include typical age range for grade level if requested
    if (includeAge) {
      const ageRange = getTypicalAgeRange(gradeLevel);
      if (ageRange) {
        gradeDisplay = `${gradeDisplay} (Ages ${ageRange})`;
      }
    }

    // Return formatted grade level for educational academic display
    return gradeDisplay;
  } catch (error) {
    console.error('Error formatting grade level:', error);
    return 'Grade Error';
  }
}

/**
 * Format attendance status with visual indicators and educational display standards
 * Implements comprehensive attendance status formatting for daily tracking
 * 
 * @param status - Attendance status enumeration value
 * @param includeIcon - Whether to include visual status indicators
 * @param format - Display format style for attendance status
 * @param locale - Locale for attendance terminology
 * @returns Formatted attendance status with visual indicators for educational attendance management
 */
export function formatAttendanceStatus(
  status: AttendanceStatus,
  includeIcon: boolean = false,
  format: string = 'standard',
  locale: string = DEFAULT_LOCALE
): string {
  try {
    // Map attendance status enum to user-friendly display text
    const statusDisplayMap: Record<AttendanceStatus, string> = {
      [AttendanceStatus.PRESENT]: 'Present',
      [AttendanceStatus.ABSENT]: 'Absent',
      [AttendanceStatus.TARDY]: 'Tardy',
      [AttendanceStatus.EXCUSED_ABSENT]: 'Excused Absent',
      [AttendanceStatus.UNEXCUSED_ABSENT]: 'Unexcused Absent',
      [AttendanceStatus.EARLY_DISMISSAL]: 'Early Dismissal'
    };

    // Get base status display text
    let statusDisplay = statusDisplayMap[status] || 'Unknown Status';

    // Apply color coding and visual indicators for status types
    let statusIcon = '';
    if (includeIcon) {
      const iconMap: Record<AttendanceStatus, string> = {
        [AttendanceStatus.PRESENT]: '✓ ',
        [AttendanceStatus.ABSENT]: '✗ ',
        [AttendanceStatus.TARDY]: '⏰ ',
        [AttendanceStatus.EXCUSED_ABSENT]: '📋 ',
        [AttendanceStatus.UNEXCUSED_ABSENT]: '❌ ',
        [AttendanceStatus.EARLY_DISMISSAL]: '🏃 '
      };
      statusIcon = iconMap[status] || '';
    }

    // Apply educational attendance terminology and standards
    switch (format) {
      case 'standard':
        return `${statusIcon}${statusDisplay}`;
        
      case 'short':
        const shortMap: Record<AttendanceStatus, string> = {
          [AttendanceStatus.PRESENT]: 'P',
          [AttendanceStatus.ABSENT]: 'A',
          [AttendanceStatus.TARDY]: 'T',
          [AttendanceStatus.EXCUSED_ABSENT]: 'EA',
          [AttendanceStatus.UNEXCUSED_ABSENT]: 'UA',
          [AttendanceStatus.EARLY_DISMISSAL]: 'ED'
        };
        return `${statusIcon}${shortMap[status] || 'U'}`;
        
      case 'verbose':
        return `${statusIcon}Attendance Status: ${statusDisplay}`;
        
      default:
        return `${statusIcon}${statusDisplay}`;
    }
  } catch (error) {
    console.error('Error formatting attendance status:', error);
    return 'Status Error';
  }
}

// =============================================================================
// PRIVACY AND SECURITY FORMATTING FUNCTIONS
// =============================================================================

/**
 * Mask sensitive educational data with FERPA/COPPA compliance and role-based access control
 * Implements comprehensive data masking for privacy protection in educational displays
 * 
 * @param data - Sensitive data string to be masked
 * @param viewerRole - Role of the user viewing the data for access control
 * @param dataType - Type of sensitive data for specific masking rules
 * @param options - Masking configuration options
 * @returns Masked sensitive data with appropriate privacy protection based on viewer role
 */
export function maskSensitiveData(
  data: string,
  viewerRole: UserRole,
  dataType: string,
  options: MaskingOptions = {}
): string {
  try {
    if (!data || typeof data !== 'string') {
      return 'No Data';
    }

    // Extract masking options with defaults
    const {
      maskCharacter = MASKING_CHARACTER,
      preserveLength = true,
      showFirst = 0,
      showLast = 0
    } = options;

    // Determine data sensitivity level and privacy requirements
    const hasFullAccess = viewerRole === UserRole.PRINCIPAL || viewerRole === UserRole.DISTRICT_ADMIN;
    const hasLimitedAccess = viewerRole === UserRole.TEACHER;

    // Apply role-based masking rules based on educational access control
    if (hasFullAccess) {
      return data; // Full access - no masking required
    }

    // Use appropriate masking patterns for different data types
    const dataTypeRules: Record<string, MaskingOptions> = {
      'ssn': { showFirst: 0, showLast: 4, maskCharacter: 'X' },
      'studentId': { showFirst: 2, showLast: 2, maskCharacter: '*' },
      'phone': { showFirst: 3, showLast: 4, maskCharacter: '*' },
      'email': { showFirst: 2, showLast: 0, maskCharacter: '*' },
      'address': { showFirst: 0, showLast: 0, maskCharacter: '[RESTRICTED]' },
      'medicalInfo': { showFirst: 0, showLast: 0, maskCharacter: '[MEDICAL INFO RESTRICTED]' }
    };

    // Apply data type-specific rules
    const typeRules = dataTypeRules[dataType.toLowerCase()] || options;
    const finalShowFirst = typeRules.showFirst || showFirst;
    const finalShowLast = typeRules.showLast || showLast;
    const finalMaskChar = typeRules.maskCharacter || maskCharacter;

    // Apply FERPA and COPPA compliance masking requirements
    if (dataType === 'coppaProtected' || dataType === 'medicalInfo') {
      return '[PROTECTED DATA]';
    }

    // Generate masked string while preserving structure
    const dataLength = data.length;
    const maskedLength = Math.max(0, dataLength - finalShowFirst - finalShowLast);
    
    let maskedData = '';
    
    // Add visible first characters
    if (finalShowFirst > 0 && finalShowFirst < dataLength) {
      maskedData += data.substring(0, finalShowFirst);
    }
    
    // Add masked middle section
    if (maskedLength > 0) {
      if (preserveLength) {
        maskedData += finalMaskChar.repeat(maskedLength);
      } else {
        maskedData += finalMaskChar.repeat(3); // Fixed length masking
      }
    }
    
    // Add visible last characters
    if (finalShowLast > 0 && finalShowLast < dataLength) {
      maskedData += data.substring(dataLength - finalShowLast);
    }

    // Return masked data with maintained usability and privacy protection
    return maskedData || finalMaskChar.repeat(Math.min(data.length, 8));
  } catch (error) {
    console.error('Error masking sensitive data:', error);
    return '[MASKING ERROR]';
  }
}

// =============================================================================
// TEXT PROCESSING AND UTILITY FUNCTIONS
// =============================================================================

/**
 * Truncate text with educational context preservation and proper ellipsis handling
 * Implements intelligent text truncation for display optimization in educational interfaces
 * 
 * @param text - Text string to truncate
 * @param maxLength - Maximum length for truncated text
 * @param preserveWords - Whether to preserve word boundaries when truncating
 * @param ellipsis - Ellipsis character or string to append
 * @returns Truncated text with proper ellipsis and word boundary preservation
 */
export function truncateText(
  text: string,
  maxLength: number,
  preserveWords: boolean = true,
  ellipsis: string = '...'
): string {
  try {
    if (!text || typeof text !== 'string') {
      return '';
    }

    // Check if text length exceeds maximum display length
    if (text.length <= maxLength) {
      return text;
    }

    // Calculate available space accounting for ellipsis
    const availableLength = maxLength - ellipsis.length;
    
    if (availableLength <= 0) {
      return ellipsis;
    }

    // Handle word boundary preservation
    if (preserveWords) {
      // Find the last space within the available length
      const truncated = text.substring(0, availableLength);
      const lastSpace = truncated.lastIndexOf(' ');
      
      if (lastSpace > 0) {
        // Preserve important educational context when truncating
        return text.substring(0, lastSpace) + ellipsis;
      }
    }

    // Return truncated text optimized for educational interface display
    return text.substring(0, availableLength) + ellipsis;
  } catch (error) {
    console.error('Error truncating text:', error);
    return 'Truncation Error';
  }
}

/**
 * Capitalize text with educational naming conventions and proper noun handling
 * Implements comprehensive text capitalization for consistent educational data display
 * 
 * @param text - Text string to capitalize
 * @param format - Capitalization format style
 * @param locale - Locale for capitalization rules
 * @param preserveAcronyms - Whether to preserve existing acronyms and abbreviations
 * @returns Properly capitalized text following educational naming conventions
 */
export function capitalizeText(
  text: string,
  format: string = 'proper',
  locale: string = DEFAULT_LOCALE,
  preserveAcronyms: boolean = true
): string {
  try {
    if (!text || typeof text !== 'string') {
      return '';
    }

    // Clean input text
    const cleanText = text.trim();
    
    if (!cleanText) {
      return '';
    }

    // Apply capitalization format
    switch (format) {
      case 'proper':
      case 'title':
        // Handle educational terms and proper nouns appropriately
        return cleanText
          .toLowerCase()
          .split(' ')
          .map((word, index) => {
            // Preserve acronyms if requested
            if (preserveAcronyms && isLikelyAcronym(word)) {
              return word.toUpperCase();
            }
            
            // Handle educational title words that should remain lowercase
            const lowercaseWords = ['of', 'the', 'and', 'in', 'at', 'by', 'for', 'with', 'to'];
            if (index > 0 && lowercaseWords.includes(word.toLowerCase())) {
              return word.toLowerCase();
            }
            
            // Capitalize first letter
            return word.charAt(0).toUpperCase() + word.slice(1);
          })
          .join(' ');
          
      case 'sentence':
        // Sentence case: first letter capitalized
        return cleanText.charAt(0).toUpperCase() + cleanText.slice(1).toLowerCase();
        
      case 'upper':
        return cleanText.toUpperCase();
        
      case 'lower':
        return cleanText.toLowerCase();
        
      default:
        return cleanText;
    }
  } catch (error) {
    console.error('Error capitalizing text:', error);
    return text;
  }
}

/**
 * Format timestamps for educational records with timezone awareness and audit trail display
 * Implements comprehensive timestamp formatting for educational record keeping
 * 
 * @param timestamp - Timestamp as number or Date object
 * @param format - Timestamp display format style
 * @param locale - Locale for date/time formatting
 * @param timezone - Timezone for timestamp display
 * @returns Formatted timestamp with timezone awareness for educational record display
 */
export function formatTimestamp(
  timestamp: number | Date,
  format: string = 'standard',
  locale: string = DEFAULT_LOCALE,
  timezone?: string
): string {
  try {
    // Convert timestamp to appropriate Date object
    let date: Date;
    
    if (typeof timestamp === 'number') {
      date = new Date(timestamp);
    } else if (timestamp instanceof Date) {
      date = timestamp;
    } else {
      return 'Invalid Timestamp';
    }

    // Validate date object
    if (isNaN(date.getTime())) {
      return 'Invalid Date';
    }

    // Apply timezone conversion for international educational institutions
    const formatOptions: Intl.DateTimeFormatOptions = {
      timeZone: timezone || Intl.DateTimeFormat().resolvedOptions().timeZone
    };

    // Format according to educational record keeping standards
    switch (format) {
      case 'standard':
        return formatDateTime(date, 'MM/dd/yyyy HH:mm:ss', locale);
        
      case 'date-only':
        return formatDate(date, 'MM/dd/yyyy', locale);
        
      case 'time-only':
        return date.toLocaleTimeString(locale, formatOptions);
        
      case 'verbose':
        return date.toLocaleDateString(locale, {
          ...formatOptions,
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: 'numeric',
          minute: 'numeric'
        });
        
      case 'iso':
        return date.toISOString();
        
      case 'audit':
        // Special format for audit trail display
        return `${formatDate(date, 'yyyy-MM-dd', locale)} ${date.toLocaleTimeString(locale)} ${timezone || 'UTC'}`;
        
      default:
        return date.toLocaleDateString(locale, formatOptions);
    }
  } catch (error) {
    console.error('Error formatting timestamp:', error);
    return 'Timestamp Error';
  }
}

// =============================================================================
// UTILITY HELPER FUNCTIONS
// =============================================================================

/**
 * Get country calling code for international phone formatting
 * @param countryCode ISO country code
 * @returns Country calling code
 */
function getCountryCallingCode(countryCode: string): string {
  const callingCodes: Record<string, string> = {
    'US': '1',
    'CA': '1',
    'GB': '44',
    'AU': '61',
    'DE': '49',
    'FR': '33',
    'JP': '81',
    'CN': '86',
    'IN': '91',
    'MX': '52'
  };
  return callingCodes[countryCode.toUpperCase()] || '1';
}

/**
 * Convert decimal degrees to degrees, minutes, seconds format
 */
function convertToDMS(decimal: number, type: 'latitude' | 'longitude'): string {
  const absolute = Math.abs(decimal);
  const degrees = Math.floor(absolute);
  const minutesFloat = (absolute - degrees) * 60;
  const minutes = Math.floor(minutesFloat);
  const seconds = (minutesFloat - minutes) * 60;
  
  const direction = type === 'latitude' 
    ? (decimal >= 0 ? 'N' : 'S')
    : (decimal >= 0 ? 'E' : 'W');
    
  return `${degrees}°${minutes}'${seconds.toFixed(1)}"${direction}`;
}

/**
 * Get condition icon based on rating value
 */
function getConditionIcon(rating: number, includeIcon: boolean): string {
  if (!includeIcon) return '';
  
  const iconMap: Record<number, string> = {
    1: '🔴 ', // Poor
    2: '🟠 ', // Fair
    3: '🟡 ', // Good
    4: '🔵 ', // Very Good
    5: '🟢 '  // Excellent
  };
  
  return iconMap[Math.round(rating)] || '';
}

/**
 * Get typical age range for grade level
 */
function getTypicalAgeRange(gradeLevel: GradeLevel): string {
  const ageRanges: Record<GradeLevel, string> = {
    [GradeLevel.PREKINDERGARTEN]: '3-4',
    [GradeLevel.KINDERGARTEN]: '5-6',
    [GradeLevel.GRADE_1]: '6-7',
    [GradeLevel.GRADE_2]: '7-8',
    [GradeLevel.GRADE_3]: '8-9',
    [GradeLevel.GRADE_4]: '9-10',
    [GradeLevel.GRADE_5]: '10-11',
    [GradeLevel.GRADE_6]: '11-12',
    [GradeLevel.GRADE_7]: '12-13',
    [GradeLevel.GRADE_8]: '13-14',
    [GradeLevel.GRADE_9]: '14-15',
    [GradeLevel.GRADE_10]: '15-16',
    [GradeLevel.GRADE_11]: '16-17',
    [GradeLevel.GRADE_12]: '17-18'
  };
  
  return ageRanges[gradeLevel] || '';
}

/**
 * Check if a word is likely an acronym
 */
function isLikelyAcronym(word: string): boolean {
  if (word.length <= 1) return false;
  return word === word.toUpperCase() && !/\d/.test(word);
}

/**
 * Pluralize unit names based on locale rules
 */
function pluralizeUnit(unit: string, locale: string): string {
  // Simple English pluralization rules for common units
  const irregularPlurals: Record<string, string> = {
    'child': 'children',
    'person': 'people',
    'foot': 'feet',
    'inch': 'inches'
  };
  
  if (irregularPlurals[unit]) {
    return irregularPlurals[unit];
  }
  
  // Standard pluralization rules
  if (unit.endsWith('s') || unit.endsWith('x') || unit.endsWith('z') || 
      unit.endsWith('ch') || unit.endsWith('sh')) {
    return unit + 'es';
  }
  
  if (unit.endsWith('y') && unit.length > 1 && !'aeiou'.includes(unit[unit.length - 2])) {
    return unit.slice(0, -1) + 'ies';
  }
  
  return unit + 's';
}

/**
 * Format postal code based on locale conventions
 */
function formatPostalCode(postalCode: string, locale: string): string {
  const cleanCode = postalCode.replace(/\s/g, '');
  
  // US ZIP code formatting
  if (locale === 'en-US' || locale === 'en-CA') {
    if (cleanCode.length === 5) {
      return cleanCode;
    } else if (cleanCode.length === 9) {
      return `${cleanCode.substring(0, 5)}-${cleanCode.substring(5)}`;
    }
  }
  
  // Canadian postal code formatting
  if (locale === 'en-CA' && cleanCode.length === 6) {
    return `${cleanCode.substring(0, 3)} ${cleanCode.substring(3)}`;
  }
  
  return cleanCode;
}

/**
 * Format staff role for display
 */
function formatStaffRole(role: StaffRole, locale: string): string {
  const roleDisplayMap: Record<StaffRole, string> = {
    [StaffRole.PRINCIPAL]: 'Principal',
    [StaffRole.VICE_PRINCIPAL]: 'Vice Principal',
    [StaffRole.TEACHER]: 'Teacher',
    [StaffRole.SUBSTITUTE_TEACHER]: 'Substitute Teacher',
    [StaffRole.COUNSELOR]: 'Counselor',
    [StaffRole.LIBRARIAN]: 'Librarian',
    [StaffRole.NURSE]: 'School Nurse',
    [StaffRole.SECRETARY]: 'Secretary',
    [StaffRole.CUSTODIAN]: 'Custodian',
    [StaffRole.SECURITY]: 'Security Officer',
    [StaffRole.SUPPLY_OFFICER]: 'Supply Officer',
    [StaffRole.IT_SUPPORT]: 'IT Support',
    [StaffRole.MAINTENANCE]: 'Maintenance Staff'
  };
  
  return roleDisplayMap[role] || 'Staff Member';
}

// =============================================================================
// EXPORT CONFIGURATIONS AND UTILITIES
// =============================================================================

/**
 * Format utility constants and configurations for educational data display optimization
 */
export const FormatUtilities = {
  PHONE_DISPLAY_FORMATS,
  CURRENCY_DISPLAY_OPTIONS,
  CONDITION_RATING_LABELS,
  CAPACITY_UNITS
} as const;

// =============================================================================
// DEFAULT EXPORT
// =============================================================================

/**
 * Default export with all formatting functions for convenient import
 */
export default {
  // Student formatting functions
  formatStudentName,
  formatStudentId,
  
  // Staff formatting functions
  formatStaffName,
  formatStaffId,
  
  // Contact formatting functions
  formatPhoneNumber,
  formatAddress,
  
  // Financial and measurement functions
  formatCurrency,
  formatQuantity,
  formatPercentage,
  formatFileSize,
  
  // Facility and infrastructure functions
  formatGPSCoordinates,
  formatCapacity,
  formatConditionRating,
  
  // Educational context functions
  formatGradeLevel,
  formatAttendanceStatus,
  
  // Privacy and security functions
  maskSensitiveData,
  
  // Text processing functions
  truncateText,
  capitalizeText,
  formatTimestamp,
  
  // Utility constants
  FormatUtilities
};