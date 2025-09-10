// Global constants for educational compliance and system constraints
export const COPPA_AGE_THRESHOLD = 13; // COPPA age threshold for enhanced privacy protection
export const FERPA_RIGHTS_TRANSFER_AGE = 18; // Age at which FERPA rights transfer from parent to student
export const MAX_FILE_SIZE_MB = 50; // Maximum file size for educational document uploads
export const GPS_PRECISION_DECIMAL_PLACES = 6; // Required GPS coordinate precision for facility tracking
export const DEFAULT_VALIDATION_TIMEOUT = 5000; // Default timeout for validation operations in milliseconds

// Student validation constants with FERPA and COPPA compliance
export const STUDENT_VALIDATION = {
  AGE: {
    MIN_AGE: 3, // Minimum age for early childhood programs
    MAX_AGE: 25, // Maximum age for extended education programs
    COPPA_THRESHOLD: COPPA_AGE_THRESHOLD,
    FERPA_TRANSFER_AGE: FERPA_RIGHTS_TRANSFER_AGE,
    VALIDATION_RULES: {
      REQUIRED: true,
      MUST_BE_POSITIVE: true,
      FUTURE_DATE_INVALID: true,
      MIN_DATE: new Date('1900-01-01').toISOString(),
      MAX_DATE: new Date().toISOString()
    }
  },
  NAME: {
    MIN_LENGTH: 1,
    MAX_LENGTH: 100,
    FIRST_NAME: {
      MIN_LENGTH: 1,
      MAX_LENGTH: 50,
      REQUIRED: true,
      SANITIZATION: true,
      SPECIAL_CHARS_ALLOWED: true,
      UNICODE_SUPPORT: true
    },
    LAST_NAME: {
      MIN_LENGTH: 1,
      MAX_LENGTH: 50,
      REQUIRED: true,
      SANITIZATION: true,
      SPECIAL_CHARS_ALLOWED: true,
      UNICODE_SUPPORT: true
    },
    MIDDLE_NAME: {
      MIN_LENGTH: 0,
      MAX_LENGTH: 50,
      REQUIRED: false,
      SANITIZATION: true,
      SPECIAL_CHARS_ALLOWED: true,
      UNICODE_SUPPORT: true
    },
    VALIDATION_RULES: {
      NO_NUMBERS: true,
      TRIM_WHITESPACE: true,
      CAPITALIZE_FIRST_LETTER: true,
      PROFANITY_FILTER: true
    }
  },
  STUDENT_ID: {
    MIN_LENGTH: 6,
    MAX_LENGTH: 20,
    FORMAT: 'ALPHANUMERIC',
    PREFIX_REQUIRED: true,
    DEFAULT_PREFIX: 'STU',
    VALIDATION_RULES: {
      UNIQUE_REQUIRED: true,
      AUTO_GENERATE: true,
      CHECK_DIGIT: false,
      CASE_SENSITIVE: false
    }
  },
  GUARDIAN: {
    NAME: {
      MIN_LENGTH: 2,
      MAX_LENGTH: 100,
      REQUIRED: true,
      MULTIPLE_GUARDIANS_ALLOWED: true,
      PRIMARY_GUARDIAN_REQUIRED: true
    },
    PHONE: {
      MIN_LENGTH: 10,
      MAX_LENGTH: 15,
      REQUIRED: true,
      INTERNATIONAL_FORMAT: true,
      SMS_CAPABLE_VERIFICATION: true,
      MULTIPLE_NUMBERS_ALLOWED: true,
      PRIMARY_REQUIRED: true
    },
    EMAIL: {
      MAX_LENGTH: 254,
      REQUIRED: true,
      VERIFICATION_REQUIRED: true,
      MULTIPLE_EMAILS_ALLOWED: true,
      PRIMARY_REQUIRED: true
    },
    ADDRESS: {
      REQUIRED: true,
      COMPLETE_ADDRESS_REQUIRED: true,
      GEOCODING_VALIDATION: false,
      PO_BOX_ALLOWED: true
    },
    RELATIONSHIP: {
      REQUIRED: true,
      VALID_TYPES: ['parent', 'guardian', 'grandparent', 'relative', 'foster_parent', 'other'],
      PRIMARY_CONTACT_REQUIRED: true
    },
    COPPA_CONSENT: {
      REQUIRED_UNDER_13: true,
      DIGITAL_SIGNATURE: true,
      RENEWAL_REQUIRED: true,
      ANNUAL_CONFIRMATION: true
    }
  },
  ACADEMIC: {
    GRADE_LEVEL: {
      VALID_GRADES: ['pre-k', 'k', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
      REQUIRED: true,
      PROGRESSION_RULES: true,
      AGE_GRADE_CORRELATION: true
    },
    ENROLLMENT_DATE: {
      REQUIRED: true,
      FUTURE_DATE_ALLOWED: true,
      ACADEMIC_YEAR_VALIDATION: true,
      CUTOFF_DATE_ENFORCEMENT: true
    },
    ACADEMIC_YEAR: {
      FORMAT: 'YYYY-YYYY',
      CURRENT_YEAR_DEFAULT: true,
      VALIDATION_PATTERN: /^\d{4}-\d{4}$/
    },
    SPECIAL_NEEDS: {
      DOCUMENTATION_REQUIRED: false,
      PRIVACY_PROTECTED: true,
      IEP_TRACKING: true,
      ACCOMMODATION_NOTES: true
    },
    PREVIOUS_SCHOOL: {
      REQUIRED: false,
      TRANSCRIPT_VERIFICATION: false,
      RECORDS_TRANSFER: false
    }
  },
  ADDRESS: {
    STREET_ADDRESS: {
      MIN_LENGTH: 5,
      MAX_LENGTH: 200,
      REQUIRED: true,
      VALIDATION_RULES: {
        APARTMENT_NUMBER_ALLOWED: true,
        PO_BOX_ALLOWED: true
      }
    },
    CITY: {
      MIN_LENGTH: 2,
      MAX_LENGTH: 100,
      REQUIRED: true
    },
    STATE: {
      LENGTH: 2,
      FORMAT: 'UPPERCASE',
      REQUIRED: true,
      VALID_STATES: ['AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY']
    },
    ZIP_CODE: {
      MIN_LENGTH: 5,
      MAX_LENGTH: 10,
      REQUIRED: true,
      VALIDATION_PATTERN: /^\d{5}(-\d{4})?$/
    },
    COUNTRY: {
      DEFAULT: 'US',
      REQUIRED: true,
      ISO_CODE_FORMAT: true
    }
  },
  MEDICAL: {
    ALLERGIES: {
      REQUIRED: false,
      SEVERITY_LEVELS: ['mild', 'moderate', 'severe', 'life-threatening'],
      DOCUMENTATION_REQUIRED: false,
      PRIVACY_PROTECTED: true
    },
    MEDICATIONS: {
      REQUIRED: false,
      ADMINISTRATION_REQUIRED: false,
      PRIVACY_PROTECTED: true,
      DOCTOR_AUTHORIZATION: false
    },
    EMERGENCY_CONTACTS: {
      MIN_CONTACTS: 1,
      MAX_CONTACTS: 5,
      RELATIONSHIP_REQUIRED: true,
      PHONE_VERIFICATION: true
    },
    MEDICAL_CONDITIONS: {
      REQUIRED: false,
      IEP_CORRELATION: false,
      PRIVACY_PROTECTED: true,
      ACCOMMODATION_NOTES: true
    }
  }
} as const;

// Staff validation constants for educational human resources management
export const STAFF_VALIDATION = {
  NAME: {
    FIRST_NAME: {
      MIN_LENGTH: 1,
      MAX_LENGTH: 50,
      REQUIRED: true
    },
    LAST_NAME: {
      MIN_LENGTH: 1,
      MAX_LENGTH: 50,
      REQUIRED: true
    },
    MIDDLE_INITIAL: {
      LENGTH: 1,
      REQUIRED: false,
      FORMAT: 'ALPHABETIC'
    },
    PREFERRED_NAME: {
      MIN_LENGTH: 1,
      MAX_LENGTH: 50,
      REQUIRED: false
    }
  },
  EMAIL: {
    MAX_LENGTH: 254,
    REQUIRED: true,
    DOMAIN_VALIDATION: true,
    SCHOOL_DOMAIN_PREFERRED: true,
    VERIFICATION_REQUIRED: true,
    UNIQUE_REQUIRED: true
  },
  PHONE: {
    HOME_PHONE: {
      MIN_LENGTH: 10,
      MAX_LENGTH: 15,
      REQUIRED: false,
      FORMAT_VALIDATION: true
    },
    WORK_PHONE: {
      MIN_LENGTH: 10,
      MAX_LENGTH: 15,
      REQUIRED: false,
      EXTENSION_ALLOWED: true
    },
    MOBILE_PHONE: {
      MIN_LENGTH: 10,
      MAX_LENGTH: 15,
      REQUIRED: true,
      SMS_CAPABLE: true,
      EMERGENCY_CONTACT: true
    }
  },
  EMPLOYEE_ID: {
    MIN_LENGTH: 4,
    MAX_LENGTH: 20,
    FORMAT: 'ALPHANUMERIC',
    PREFIX_REQUIRED: true,
    DEFAULT_PREFIX: 'EMP',
    UNIQUE_REQUIRED: true,
    AUTO_GENERATE: true
  },
  ROLE: {
    VALID_ROLES: [
      'principal',
      'vice_principal',
      'teacher',
      'substitute_teacher',
      'counselor',
      'librarian',
      'nurse',
      'custodian',
      'cafeteria_staff',
      'bus_driver',
      'security',
      'administrative_assistant',
      'supply_officer',
      'maintenance',
      'volunteer'
    ],
    REQUIRED: true,
    HIERARCHY_VALIDATION: true,
    PERMISSION_MAPPING: true,
    ROLE_CHANGE_AUDIT: true
  },
  EMPLOYMENT: {
    START_DATE: {
      REQUIRED: true,
      FUTURE_DATE_ALLOWED: true,
      BACKGROUND_CHECK_REQUIRED: true
    },
    END_DATE: {
      REQUIRED: false,
      FUTURE_DATE_ALLOWED: true,
      VALIDATION_AFTER_START: true
    },
    EMPLOYMENT_TYPE: {
      VALID_TYPES: ['full_time', 'part_time', 'substitute', 'volunteer', 'contractor'],
      REQUIRED: true
    },
    DEPARTMENT: {
      REQUIRED: true,
      VALID_DEPARTMENTS: [
        'administration',
        'elementary',
        'middle_school',
        'high_school',
        'special_education',
        'english_language_arts',
        'mathematics',
        'science',
        'social_studies',
        'physical_education',
        'arts',
        'music',
        'library',
        'counseling',
        'nursing',
        'food_service',
        'custodial',
        'transportation',
        'security',
        'maintenance'
      ]
    },
    SALARY_GRADE: {
      REQUIRED: false,
      PRIVACY_PROTECTED: true,
      AUDIT_TRAIL_REQUIRED: true
    }
  },
  QUALIFICATIONS: {
    EDUCATION_LEVEL: {
      VALID_LEVELS: [
        'high_school',
        'some_college',
        'associates',
        'bachelors',
        'masters',
        'doctorate',
        'professional'
      ],
      REQUIRED: true,
      VERIFICATION_REQUIRED: false
    },
    CERTIFICATIONS: {
      TEACHING_LICENSE: {
        REQUIRED_FOR_TEACHERS: true,
        EXPIRATION_TRACKING: true,
        RENEWAL_ALERTS: true,
        STATE_SPECIFIC: true
      },
      BACKGROUND_CHECK: {
        REQUIRED: true,
        ANNUAL_RENEWAL: true,
        FINGERPRINT_REQUIRED: true,
        CLEARANCE_LEVELS: ['local', 'state', 'federal']
      },
      PROFESSIONAL_DEVELOPMENT: {
        REQUIRED_HOURS: 40,
        TRACKING_REQUIRED: true,
        ANNUAL_REQUIREMENT: true
      }
    },
    SUBJECTS_QUALIFIED: {
      REQUIRED_FOR_TEACHERS: true,
      MULTIPLE_SUBJECTS_ALLOWED: true,
      GRADE_LEVEL_SPECIFIC: true
    }
  }
} as const;

// Authentication validation constants for secure educational system access
export const AUTH_VALIDATION = {
  PASSWORD: {
    MIN_LENGTH: 12,
    MAX_LENGTH: 128,
    REQUIRED_COMPLEXITY: {
      UPPERCASE: true,
      LOWERCASE: true,
      NUMBERS: true,
      SPECIAL_CHARS: true,
      NO_DICTIONARY_WORDS: true,
      NO_PERSONAL_INFO: true,
      NO_COMMON_PATTERNS: true
    },
    HISTORY_CHECK: 5, // Number of previous passwords to check
    EXPIRATION_DAYS: 90, // Password expiration for admin roles
    STRENGTH_LEVELS: ['weak', 'fair', 'good', 'strong', 'very_strong'],
    ENTROPY_MINIMUM: 60, // Minimum entropy bits required
    BLACKLIST_CHECK: true,
    REAL_TIME_VALIDATION: true
  } as const,
  USERNAME: {
    MIN_LENGTH: 3,
    MAX_LENGTH: 50,
    REQUIRED: true,
    UNIQUE_REQUIRED: true,
    CASE_SENSITIVE: false,
    SPECIAL_CHARS_ALLOWED: ['_', '.', '-'],
    RESERVED_USERNAMES: ['admin', 'administrator', 'root', 'system', 'guest', 'test'],
    EMAIL_AS_USERNAME: true,
    FORMAT_VALIDATION: true
  },
  SESSION: {
    TIMEOUT_MINUTES: 480, // 8 hours default session timeout
    IDLE_TIMEOUT_MINUTES: 30, // Idle timeout for security
    CONCURRENT_SESSIONS_ALLOWED: 3,
    REMEMBER_ME_DAYS: 30,
    REFRESH_THRESHOLD_MINUTES: 15,
    SESSION_FINGERPRINTING: true,
    SECURE_COOKIE_REQUIRED: true,
    SAME_SITE_POLICY: 'strict',
    HTTPONLY_REQUIRED: true
  },
  MFA: {
    REQUIRED_ROLES: ['principal', 'district_admin', 'system_admin'],
    OPTIONAL_ROLES: ['teacher', 'counselor', 'nurse'],
    METHODS: {
      SMS: {
        ENABLED: true,
        CODE_LENGTH: 6,
        EXPIRATION_MINUTES: 10,
        RATE_LIMIT: 3 // attempts per hour
      },
      EMAIL: {
        ENABLED: true,
        CODE_LENGTH: 8,
        EXPIRATION_MINUTES: 15,
        RATE_LIMIT: 5 // attempts per hour
      },
      AUTHENTICATOR_APP: {
        ENABLED: true,
        TIME_STEP: 30, // seconds
        WINDOW_SIZE: 1,
        ALGORITHM: 'SHA1'
      },
      BACKUP_CODES: {
        ENABLED: true,
        COUNT: 10,
        LENGTH: 8,
        USE_ONCE: true
      }
    },
    ENROLLMENT_REQUIRED: false,
    GRACE_PERIOD_DAYS: 7,
    BYPASS_CODES_ADMIN: true
  },
  LOCKOUT: {
    MAX_FAILED_ATTEMPTS: 5,
    LOCKOUT_DURATION_MINUTES: 15,
    PROGRESSIVE_DELAY: true, // Increase delay with each failure
    IP_BASED_LOCKOUT: true,
    ACCOUNT_BASED_LOCKOUT: true,
    AUTOMATIC_UNLOCK: true,
    ADMIN_OVERRIDE: true,
    NOTIFICATION_REQUIRED: true
  },
  TOKEN: {
    JWT_EXPIRATION_HOURS: 8,
    REFRESH_TOKEN_DAYS: 30,
    ALGORITHM: 'HS256',
    ISSUER: 'school-management-system',
    AUDIENCE: 'school-users',
    CLAIMS: {
      ROLES: true,
      PERMISSIONS: true,
      SCHOOL_ID: true,
      USER_ID: true,
      SESSION_ID: true
    },
    REVOCATION_CHECK: true,
    BLACKLIST_SUPPORT: true
  }
} as const;

// Supply chain and inventory validation constants
export const SUPPLY_VALIDATION = {
  ITEM_NAME: {
    MIN_LENGTH: 2,
    MAX_LENGTH: 200,
    REQUIRED: true,
    TRIM_WHITESPACE: true,
    SPECIAL_CHARS_ALLOWED: true,
    DUPLICATE_CHECK: true,
    SEARCH_OPTIMIZATION: true
  },
  QUANTITY: {
    MIN_QUANTITY: 0,
    MAX_QUANTITY: 999999,
    REQUIRED: true,
    DECIMAL_PLACES: 2,
    NEGATIVE_ALLOWED: false,
    ZERO_ALLOWED: true,
    UNIT_VALIDATION: true,
    THRESHOLD_ALERTS: true,
    AUTOMATIC_REORDER: false
  },
  CATEGORY: {
    VALID_CATEGORIES: [
      'textbooks',
      'workbooks',
      'classroom_supplies',
      'art_supplies',
      'science_equipment',
      'sports_equipment',
      'technology',
      'furniture',
      'maintenance_supplies',
      'food_service',
      'medical_supplies',
      'office_supplies',
      'cleaning_supplies',
      'safety_equipment',
      'library_materials',
      'musical_instruments'
    ],
    REQUIRED: true,
    SUBCATEGORY_SUPPORT: true,
    CUSTOM_CATEGORIES: true,
    HIERARCHY_VALIDATION: true
  },
  CONDITION: {
    VALID_CONDITIONS: ['new', 'excellent', 'good', 'fair', 'poor', 'damaged', 'obsolete'],
    REQUIRED: true,
    PHOTO_DOCUMENTATION: true,
    CONDITION_NOTES: true,
    DEPRECIATION_TRACKING: true,
    REPAIR_TRACKING: true
  },
  LOCATION: {
    BUILDING_ID: {
      REQUIRED: true,
      REFERENCE_VALIDATION: true
    },
    ROOM_NUMBER: {
      MAX_LENGTH: 20,
      REQUIRED: true,
      ALPHANUMERIC: true
    },
    STORAGE_UNIT: {
      MAX_LENGTH: 50,
      REQUIRED: false,
      HIERARCHICAL: true // Building > Room > Cabinet > Shelf
    },
    GPS_COORDINATES: {
      PRECISION: GPS_PRECISION_DECIMAL_PLACES,
      VALIDATION_PATTERN: /^-?([1-8]?[1-9]|[1-9]0)\.{1}\d{1,6}$/,
      REQUIRED: false
    },
    QR_CODE_SUPPORT: true,
    BARCODE_SUPPORT: true
  },
  ALLOCATION: {
    ALLOCATION_TYPE: {
      VALID_TYPES: ['permanent', 'temporary', 'loan', 'checkout'],
      REQUIRED: true
    },
    ALLOCATED_TO: {
      ENTITY_TYPES: ['student', 'teacher', 'classroom', 'department', 'school'],
      REQUIRED: true,
      REFERENCE_VALIDATION: true
    },
    ALLOCATION_DATE: {
      REQUIRED: true,
      FUTURE_DATE_ALLOWED: false,
      DEFAULT_TODAY: true
    },
    RETURN_DATE: {
      REQUIRED_FOR_TEMPORARY: true,
      FUTURE_DATE_REQUIRED: true,
      REMINDER_SYSTEM: true
    },
    APPROVAL_REQUIRED: true,
    APPROVAL_WORKFLOW: true,
    AUDIT_TRAIL: true
  },
  SUPPLIER: {
    SUPPLIER_NAME: {
      MIN_LENGTH: 2,
      MAX_LENGTH: 200,
      REQUIRED: true
    },
    SUPPLIER_ID: {
      FORMAT: 'ALPHANUMERIC',
      REQUIRED: false,
      UNIQUE: true
    },
    CONTACT_INFO: {
      EMAIL: {
        REQUIRED: false,
        VALIDATION: true
      },
      PHONE: {
        REQUIRED: false,
        FORMAT_VALIDATION: true
      },
      ADDRESS: {
        REQUIRED: false,
        COMPLETE_ADDRESS: false
      }
    },
    TAX_ID: {
      REQUIRED: false,
      FORMAT_VALIDATION: true,
      PRIVACY_PROTECTED: true
    },
    PAYMENT_TERMS: {
      REQUIRED: false,
      VALID_TERMS: ['net_30', 'net_60', 'net_90', 'cod', 'prepaid']
    }
  }
} as const;

// Infrastructure and facility management validation constants
export const INFRASTRUCTURE_VALIDATION = {
  FACILITY_NAME: {
    MIN_LENGTH: 2,
    MAX_LENGTH: 200,
    REQUIRED: true,
    UNIQUE_PER_SCHOOL: true,
    SPECIAL_CHARS_ALLOWED: true,
    BUILDING_CODES_REFERENCE: true
  },
  FACILITY_TYPE: {
    VALID_TYPES: [
      'classroom',
      'laboratory',
      'library',
      'gymnasium',
      'cafeteria',
      'auditorium',
      'office',
      'restroom',
      'storage',
      'playground',
      'parking_lot',
      'maintenance_facility',
      'sports_field',
      'computer_lab',
      'art_room',
      'music_room',
      'nurse_office',
      'counselor_office',
      'principal_office',
      'meeting_room',
      'corridor',
      'stairwell',
      'elevator',
      'mechanical_room',
      'electrical_room'
    ],
    REQUIRED: true,
    SUBCATEGORY_SUPPORT: true,
    CUSTOM_TYPES: true,
    ADA_COMPLIANCE_TRACKING: true
  },
  CAPACITY: {
    OCCUPANCY_LIMIT: {
      MIN_VALUE: 1,
      MAX_VALUE: 2000,
      REQUIRED: true,
      FIRE_CODE_VALIDATION: true,
      ADA_CONSIDERATIONS: true
    },
    STUDENT_CAPACITY: {
      REQUIRED_FOR_CLASSROOMS: true,
      TEACHER_RATIO_VALIDATION: true,
      OPTIMAL_CAPACITY_TRACKING: true
    },
    EQUIPMENT_CAPACITY: {
      REQUIRED: false,
      WEIGHT_LIMITATIONS: true,
      VOLUME_LIMITATIONS: true
    },
    PARKING_SPACES: {
      REQUIRED_FOR_PARKING_LOTS: true,
      ADA_SPACES_REQUIRED: true,
      VISITOR_SPACES: true,
      STAFF_SPACES: true
    }
  },
  CONDITION_RATING: {
    RATING_SCALE: {
      MIN_RATING: 1,
      MAX_RATING: 10,
      REQUIRED: true,
      DECIMAL_ALLOWED: true
    },
    CONDITION_LEVELS: [
      { level: 'excellent', range: [9, 10], description: 'Like new condition' },
      { level: 'good', range: [7, 8.9], description: 'Minor wear, fully functional' },
      { level: 'fair', range: [5, 6.9], description: 'Moderate wear, functional with minor issues' },
      { level: 'poor', range: [3, 4.9], description: 'Significant wear, major repairs needed' },
      { level: 'critical', range: [1, 2.9], description: 'Unsafe or non-functional' }
    ],
    INSPECTION_REQUIRED: true,
    PHOTO_DOCUMENTATION: true,
    INSPECTOR_CERTIFICATION: false,
    RATING_HISTORY: true,
    IMPROVEMENT_TRACKING: true
  },
  GPS_COORDINATES: {
    LATITUDE: {
      MIN_VALUE: -90,
      MAX_VALUE: 90,
      PRECISION: GPS_PRECISION_DECIMAL_PLACES,
      REQUIRED: true,
      VALIDATION_PATTERN: /^-?([1-8]?[0-9]|90)\.{1}\d{1,6}$/
    },
    LONGITUDE: {
      MIN_VALUE: -180,
      MAX_VALUE: 180,
      PRECISION: GPS_PRECISION_DECIMAL_PLACES,
      REQUIRED: true,
      VALIDATION_PATTERN: /^-?([1-9]?[0-9]|1[0-7][0-9]|180)\.{1}\d{1,6}$/
    },
    ALTITUDE: {
      REQUIRED: false,
      UNIT: 'meters',
      PRECISION: 2
    },
    ACCURACY_RADIUS: {
      MAX_VALUE: 10, // meters
      REQUIRED: false
    },
    COORDINATE_SYSTEM: 'WGS84',
    VERIFICATION_REQUIRED: false
  },
  MAINTENANCE: {
    LAST_INSPECTION_DATE: {
      REQUIRED: true,
      FUTURE_DATE_INVALID: true,
      OVERDUE_ALERTS: true
    },
    NEXT_INSPECTION_DATE: {
      REQUIRED: true,
      PAST_DATE_INVALID: true,
      AUTOMATIC_CALCULATION: true,
      REMINDER_SYSTEM: true
    },
    MAINTENANCE_SCHEDULE: {
      FREQUENCY_TYPES: ['daily', 'weekly', 'monthly', 'quarterly', 'semi-annual', 'annual'],
      REQUIRED: true,
      SEASONAL_ADJUSTMENTS: true
    },
    MAINTENANCE_HISTORY: {
      REQUIRED: false,
      COST_TRACKING: true,
      VENDOR_TRACKING: true,
      WARRANTY_TRACKING: true
    },
    PRIORITY_LEVELS: {
      EMERGENCY: { response_time: '2 hours', description: 'Immediate safety concern' },
      HIGH: { response_time: '24 hours', description: 'Urgent repair needed' },
      MEDIUM: { response_time: '1 week', description: 'Scheduled maintenance' },
      LOW: { response_time: '1 month', description: 'Preventive maintenance' }
    }
  },
  SAFETY: {
    SAFETY_FEATURES: [
      'fire_exits',
      'sprinkler_system',
      'fire_extinguishers',
      'smoke_detectors',
      'security_cameras',
      'emergency_lighting',
      'ada_accessibility',
      'first_aid_stations',
      'emergency_communication',
      'lockdown_capabilities'
    ],
    COMPLIANCE_CERTIFICATIONS: {
      FIRE_SAFETY: {
        REQUIRED: true,
        ANNUAL_INSPECTION: true,
        CERTIFICATION_BODY: true
      },
      ADA_COMPLIANCE: {
        REQUIRED: true,
        ACCESSIBILITY_AUDIT: true,
        REMEDIATION_TRACKING: true
      },
      BUILDING_CODE: {
        REQUIRED: true,
        LOCAL_COMPLIANCE: true,
        STATE_COMPLIANCE: true
      },
      ENVIRONMENTAL_SAFETY: {
        ASBESTOS_TESTING: false,
        LEAD_TESTING: false,
        MOLD_TESTING: false,
        AIR_QUALITY_MONITORING: false
      }
    },
    EVACUATION_PLANS: {
      REQUIRED: true,
      POSTED_VISIBLY: true,
      REGULAR_UPDATES: true,
      DRILL_TRACKING: true
    },
    INCIDENT_REPORTING: {
      REQUIRED: true,
      IMMEDIATE_NOTIFICATION: true,
      FOLLOW_UP_REQUIRED: true,
      INVESTIGATION_TRACKING: true
    }
  }
} as const;

// File upload and document management validation constants
export const FILE_VALIDATION = {
  SIZE_LIMITS: {
    DOCUMENT_MAX_MB: MAX_FILE_SIZE_MB,
    IMAGE_MAX_MB: 25,
    VIDEO_MAX_MB: 200,
    AUDIO_MAX_MB: 50,
    TOTAL_UPLOAD_MAX_MB: 500, // Per session
    SINGLE_FILE_MAX_MB: MAX_FILE_SIZE_MB,
    COMPRESSED_ARCHIVE_MAX_MB: 100
  },
  SUPPORTED_FORMATS: {
    DOCUMENTS: [
      'pdf', 'doc', 'docx', 'txt', 'rtf', 'odt',
      'xls', 'xlsx', 'ods', 'csv',
      'ppt', 'pptx', 'odp'
    ],
    IMAGES: [
      'jpg', 'jpeg', 'png', 'gif', 'bmp', 'tiff', 'webp', 'svg'
    ],
    VIDEO: [
      'mp4', 'avi', 'mov', 'wmv', 'flv', 'webm', 'mkv'
    ],
    AUDIO: [
      'mp3', 'wav', 'aac', 'ogg', 'flac', 'm4a'
    ],
    ARCHIVES: [
      'zip', 'rar', '7z', 'tar', 'gz'
    ],
    FORBIDDEN_EXTENSIONS: [
      'exe', 'bat', 'com', 'scr', 'pif', 'vbs', 'js', 'jar',
      'cmd', 'msi', 'dll', 'sys', 'ini'
    ]
  },
  IMAGE_REQUIREMENTS: {
    MIN_WIDTH: 100,
    MIN_HEIGHT: 100,
    MAX_WIDTH: 4096,
    MAX_HEIGHT: 4096,
    ASPECT_RATIO_VALIDATION: false,
    COLOR_SPACE: ['RGB', 'sRGB', 'CMYK'],
    DPI_REQUIREMENTS: {
      MIN_DPI: 72,
      RECOMMENDED_DPI: 150,
      MAX_DPI: 600
    },
    METADATA_PRESERVATION: true,
    THUMBNAIL_GENERATION: true,
    EXIF_DATA_REMOVAL: true // For privacy
  },
  DOCUMENT_REQUIREMENTS: {
    TEXT_EXTRACTABLE: true,
    SEARCHABLE_CONTENT: true,
    VERSION_CONTROL: true,
    DIGITAL_SIGNATURE_SUPPORT: false,
    PASSWORD_PROTECTION_ALLOWED: true,
    ANNOTATION_SUPPORT: true,
    ACCESSIBILITY_COMPLIANCE: true,
    OCR_PROCESSING: false
  },
  COMPRESSION: {
    AUTO_COMPRESS_THRESHOLD_MB: 10,
    IMAGE_QUALITY: 85, // JPEG quality percentage
    PDF_OPTIMIZATION: true,
    LOSSLESS_PREFERRED: false,
    COMPRESSION_ALGORITHMS: ['gzip', 'deflate', 'brotli'],
    MAINTAIN_QUALITY: true
  },
  SECURITY: {
    VIRUS_SCANNING: true,
    MALWARE_DETECTION: true,
    CONTENT_SCANNING: true,
    FILE_SIGNATURE_VALIDATION: true,
    QUARANTINE_SUSPICIOUS: true,
    WHITELIST_VALIDATION: true,
    ENCRYPTION_AT_REST: true,
    SECURE_UPLOAD_PROTOCOL: true,
    FILE_INTEGRITY_CHECKING: true,
    ACCESS_LOGGING: true,
    GDPR_COMPLIANCE: true,
    FERPA_COMPLIANCE: true,
    RETENTION_POLICIES: true,
    SECURE_DELETION: true
  }
} as const;

// Attendance tracking and management validation constants
export const ATTENDANCE_VALIDATION = {
  DATE_RANGE: {
    MIN_DATE: '1900-01-01',
    MAX_DATE_FUTURE_DAYS: 365,
    ACADEMIC_YEAR_CONSTRAINT: true,
    WEEKEND_VALIDATION: false, // Allow weekend events
    HOLIDAY_VALIDATION: false, // Allow holiday events
    SCHOOL_CALENDAR_INTEGRATION: true
  },
  STATUS_VALUES: [
    'present',
    'absent',
    'tardy',
    'excused_absence',
    'unexcused_absence',
    'early_dismissal',
    'field_trip',
    'suspended',
    'medical_leave',
    'family_emergency'
  ] as const,
  TIME_CONSTRAINTS: {
    EARLIEST_TIME: '05:00',
    LATEST_TIME: '23:59',
    TIME_FORMAT: '24_hour',
    TIMEZONE_TRACKING: true,
    DAYLIGHT_SAVING_HANDLING: true,
    CLASS_PERIOD_VALIDATION: true,
    GRACE_PERIOD_MINUTES: 15,
    TARDY_THRESHOLD_MINUTES: 10
  },
  BULK_ENTRY: {
    MAX_STUDENTS_PER_BATCH: 200,
    MAX_DATES_PER_BATCH: 30,
    VALIDATION_REQUIRED: true,
    CONFIRMATION_REQUIRED: true,
    ROLLBACK_SUPPORT: true,
    PROGRESS_TRACKING: true,
    ERROR_REPORTING: true,
    PARTIAL_SUCCESS_HANDLING: true
  },
  NOTES: {
    MAX_LENGTH: 500,
    REQUIRED_FOR_ABSENCE: false,
    REQUIRED_FOR_TARDY: false,
    PROFANITY_FILTER: true,
    PRIVACY_COMPLIANT: true,
    SEARCHABLE: true,
    AUDIT_TRAIL: true,
    TEACHER_COMMENTS: true,
    PARENT_NOTIFICATION: true
  }
} as const;

// Generic form validation constants for consistent UI behavior
export const FORM_VALIDATION = {
  REQUIRED_FIELDS: {
    INDICATOR: '*',
    ERROR_MESSAGE: 'This field is required',
    HIGHLIGHT_COLOR: '#ff6b6b',
    VALIDATION_ON_BLUR: true,
    VALIDATION_ON_SUBMIT: true,
    DYNAMIC_REQUIREMENTS: true
  },
  FIELD_LENGTHS: {
    SHORT_TEXT: 50,
    MEDIUM_TEXT: 200,
    LONG_TEXT: 1000,
    TEXTAREA: 5000,
    PHONE_NUMBER: 15,
    EMAIL: 254,
    URL: 2083,
    PASSWORD: 128,
    NAME: 100,
    ADDRESS: 200,
    POSTAL_CODE: 10
  },
  DEBOUNCE_DELAYS: {
    SEARCH_INPUT: 300,
    VALIDATION_INPUT: 500,
    AUTO_SAVE: 2000,
    REAL_TIME_FEEDBACK: 150,
    API_CALLS: 1000
  },
  VALIDATION_TRIGGERS: {
    ON_CHANGE: true,
    ON_BLUR: true,
    ON_SUBMIT: true,
    ON_FOCUS_OUT: true,
    REAL_TIME: false,
    ON_PASTE: true,
    ON_CUT: true
  },
  ERROR_DISPLAY: {
    INLINE_ERRORS: true,
    SUMMARY_ERRORS: true,
    TOAST_NOTIFICATIONS: false,
    HIGHLIGHT_FIELDS: true,
    SCROLL_TO_ERROR: true,
    FOCUS_FIRST_ERROR: true,
    ERROR_PERSISTENCE: true,
    CLEAR_ON_FIX: true,
    ACCESSIBILITY_COMPLIANT: true
  }
} as const;

// Pagination validation constants for data browsing optimization
export const PAGINATION_VALIDATION = {
  PAGE_SIZE: {
    MIN_SIZE: 10,
    MAX_SIZE: 100,
    DEFAULT_SIZE: 25,
    ALLOWED_SIZES: [10, 25, 50, 100],
    USER_CONFIGURABLE: true,
    REMEMBER_PREFERENCE: true
  },
  MAX_RESULTS: {
    TOTAL_LIMIT: 10000,
    SEARCH_LIMIT: 1000,
    EXPORT_LIMIT: 5000,
    PERFORMANCE_WARNING_THRESHOLD: 500,
    PROGRESSIVE_LOADING: true
  },
  OFFSET_LIMITS: {
    MAX_OFFSET: 10000,
    CURSOR_BASED_ALTERNATIVE: true,
    DEEP_PAGINATION_WARNING: 1000,
    PERFORMANCE_OPTIMIZATION: true
  },
  SORT_VALIDATION: {
    ALLOWED_FIELDS: [
      'name', 'created_at', 'updated_at', 'id', 'grade',
      'date', 'status', 'category', 'quantity', 'location'
    ],
    SORT_ORDERS: ['asc', 'desc'],
    MULTIPLE_SORT: true,
    MAX_SORT_FIELDS: 3,
    DEFAULT_SORT: { field: 'created_at', order: 'desc' },
    CASE_SENSITIVE: false
  }
} as const;

// Data synchronization validation constants for offline-first operations
export const SYNC_VALIDATION = {
  BATCH_SIZE: {
    MIN_BATCH: 1,
    MAX_BATCH: 100,
    DEFAULT_BATCH: 25,
    LARGE_OBJECT_BATCH: 10,
    CRITICAL_DATA_BATCH: 50,
    BACKGROUND_SYNC_BATCH: 20
  },
  TIMEOUT_LIMITS: {
    SINGLE_OPERATION_MS: DEFAULT_VALIDATION_TIMEOUT,
    BATCH_OPERATION_MS: 30000,
    NETWORK_TIMEOUT_MS: 10000,
    RETRY_TIMEOUT_MS: 60000,
    SYNC_SESSION_MS: 300000,
    HEARTBEAT_INTERVAL_MS: 5000
  },
  RETRY_RULES: {
    MAX_RETRIES: 5,
    INITIAL_DELAY_MS: 1000,
    BACKOFF_MULTIPLIER: 2,
    MAX_DELAY_MS: 30000,
    JITTER_ENABLED: true,
    CIRCUIT_BREAKER_THRESHOLD: 10,
    EXPONENTIAL_BACKOFF: true
  },
  CONFLICT_RESOLUTION: {
    DEFAULT_STRATEGY: 'server_wins',
    STRATEGIES: [
      'server_wins',
      'client_wins',
      'last_modified_wins',
      'merge_fields',
      'manual_resolution'
    ],
    AUTOMATIC_RESOLUTION_FIELDS: [
      'updated_at', 'sync_version', 'status', 'metadata'
    ],
    MANUAL_RESOLUTION_FIELDS: [
      'name', 'contact_info', 'academic_data', 'financial_data'
    ],
    CONFLICT_NOTIFICATION: true,
    CONFLICT_LOGGING: true,
    RESOLUTION_AUDIT_TRAIL: true
  },
  DATA_INTEGRITY: {
    CHECKSUM_VALIDATION: true,
    REFERENTIAL_INTEGRITY: true,
    FOREIGN_KEY_VALIDATION: true,
    DATA_TYPE_VALIDATION: true,
    REQUIRED_FIELD_VALIDATION: true,
    BUSINESS_RULE_VALIDATION: true,
    ORPHAN_RECORD_CLEANUP: true,
    DUPLICATE_DETECTION: true,
    CONSTRAINT_ENFORCEMENT: true
  }
} as const;

// Standardized validation error messages for consistent user feedback
export const VALIDATION_MESSAGES = {
  REQUIRED: 'This field is required',
  INVALID_FORMAT: 'Please enter a valid format',
  COPPA_VIOLATION: 'Parental consent required for children under 13',
  FERPA_VIOLATION: 'Access denied: Educational record privacy protection',
  PASSWORD_WEAK: 'Password does not meet security requirements',
  FILE_TOO_LARGE: `File size exceeds ${MAX_FILE_SIZE_MB}MB limit`,
  UNSUPPORTED_FORMAT: 'File format not supported',
  DUPLICATE_ENTRY: 'This entry already exists',
  SYNC_CONFLICT: 'Data conflict detected during synchronization',
  OFFLINE_ERROR: 'This action requires an internet connection',
  EMAIL_INVALID: 'Please enter a valid email address',
  PHONE_INVALID: 'Please enter a valid phone number',
  DATE_INVALID: 'Please enter a valid date',
  DATE_FUTURE_INVALID: 'Date cannot be in the future',
  DATE_PAST_INVALID: 'Date cannot be in the past',
  AGE_INVALID: 'Age must be between 3 and 25',
  GRADE_INVALID: 'Please select a valid grade level',
  QUANTITY_INVALID: 'Quantity must be a positive number',
  GPS_INVALID: 'Please enter valid GPS coordinates',
  SESSION_EXPIRED: 'Your session has expired. Please log in again.',
  ACCESS_DENIED: 'You do not have permission to perform this action',
  NETWORK_ERROR: 'Network connection error. Please try again.',
  SERVER_ERROR: 'Server error occurred. Please try again later.',
  VALIDATION_TIMEOUT: 'Validation timeout. Please try again.',
  DATA_CORRUPTED: 'Data corruption detected. Please refresh and try again.'
} as const;

// Regular expression patterns for common validation scenarios
export const REGEX_PATTERNS = {
  EMAIL: /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/,
  PHONE_INTERNATIONAL: /^\+?[1-9]\d{1,14}$/,
  PHONE_US: /^(\+1|1)?[-.\s]?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})$/,
  STUDENT_ID: /^STU[A-Z0-9]{6,17}$/i,
  STAFF_ID: /^EMP[A-Z0-9]{4,17}$/i,
  NAME_PATTERN: /^[a-zA-ZÀ-ÖØ-öø-ÿĀ-žḀ-ỿ\s\-'.]+$/,
  POSTAL_CODE: /^[A-Z0-9\s\-]{3,10}$/i,
  GPS_COORDINATES: /^-?([1-8]?[1-9]|[1-9]0)\.{1}\d{1,6}$/,
  PASSWORD_STRENGTH: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{12,}$/,
  USERNAME: /^[a-zA-Z0-9._-]{3,50}$/,
  ACADEMIC_YEAR: /^\d{4}-\d{4}$/,
  TIME_24H: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/,
  URL: /^https?:\/\/(?:[-\w.])+(?:[:\d]+)?(?:\/(?:[\w._~!$&'()*+,;=:@]|%[0-9A-Fa-f]{2})*)*(?:\?(?:[\w._~!$&'()*+,;=:@/?]|%[0-9A-Fa-f]{2})*)?(?:#(?:[\w._~!$&'()*+,;=:@/?]|%[0-9A-Fa-f]{2})*)?$/,
  IPV4_ADDRESS: /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
  ALPHANUMERIC: /^[a-zA-Z0-9]+$/,
  ALPHANUMERIC_SPACE: /^[a-zA-Z0-9\s]+$/,
  NUMERIC: /^\d+$/,
  DECIMAL: /^\d+\.?\d*$/,
  HEX_COLOR: /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/
} as const;

// Educational compliance validation constants for regulatory adherence
export const EDUCATIONAL_COMPLIANCE = {
  FERPA: {
    AGE_THRESHOLD: FERPA_RIGHTS_TRANSFER_AGE,
    CONSENT_REQUIRED: true,
    ACCESS_LOGGING: true,
    DATA_MINIMIZATION: true,
    DISCLOSURE_TRACKING: true,
    DIRECTORY_INFORMATION: [
      'name', 'address', 'phone', 'email', 'photo',
      'date_and_place_of_birth', 'major_field_of_study',
      'participation_activities', 'weight_height_athletes',
      'dates_of_attendance', 'grade_level', 'enrollment_status',
      'degrees_honors_awards', 'most_recent_school'
    ],
    PARENT_NOTIFICATION_REQUIRED: true,
    RECORD_RETENTION_YEARS: 7,
    CORRECTION_RIGHTS: true,
    HEARING_RIGHTS: true
  },
  COPPA: {
    AGE_THRESHOLD: COPPA_AGE_THRESHOLD,
    PARENTAL_CONSENT_REQUIRED: true,
    CONSENT_METHODS: [
      'signed_form', 'credit_card_verification',
      'call_toll_free', 'digital_signature',
      'video_conference'
    ],
    DATA_COLLECTION_LIMITS: true,
    DISCLOSURE_RESTRICTIONS: true,
    ACCESS_RIGHTS: true,
    DELETION_RIGHTS: true,
    SAFE_HARBOR_PROVISIONS: true,
    NOTIFICATION_REQUIREMENTS: true
  },
  ACCESSIBILITY: {
    WCAG_LEVEL: 'AA',
    SECTION_508_COMPLIANCE: true,
    KEYBOARD_NAVIGATION: true,
    SCREEN_READER_SUPPORT: true,
    COLOR_CONTRAST_RATIO: 4.5,
    ALTERNATIVE_TEXT_REQUIRED: true,
    CAPTIONING_REQUIRED: true,
    ASSISTIVE_TECHNOLOGY_COMPATIBLE: true,
    MULTIPLE_INPUT_METHODS: true
  },
  DATA_RETENTION: {
    STUDENT_RECORDS_YEARS: 7,
    STAFF_RECORDS_YEARS: 7,
    FINANCIAL_RECORDS_YEARS: 7,
    AUDIT_LOGS_YEARS: 10,
    INCIDENT_REPORTS_YEARS: 10,
    MEDICAL_RECORDS_YEARS: 6,
    DISCIPLINARY_RECORDS_YEARS: 5,
    AUTOMATIC_PURGING: true,
    LEGAL_HOLD_SUPPORT: true,
    RETENTION_POLICY_NOTIFICATION: true
  },
  AUDIT_REQUIREMENTS: {
    ACCESS_LOGGING: true,
    MODIFICATION_LOGGING: true,
    DELETION_LOGGING: true,
    LOGIN_LOGGING: true,
    PERMISSION_CHANGE_LOGGING: true,
    DATA_EXPORT_LOGGING: true,
    SYSTEM_ADMIN_LOGGING: true,
    LOG_INTEGRITY_PROTECTION: true,
    LOG_RETENTION_YEARS: 7,
    REAL_TIME_MONITORING: true,
    ANOMALY_DETECTION: false,
    COMPLIANCE_REPORTING: true
  },
  PRIVACY_LEVELS: {
    PUBLIC: {
      level: 0,
      description: 'Publicly available information',
      examples: ['school_name', 'public_events', 'general_announcements']
    },
    DIRECTORY: {
      level: 1,
      description: 'FERPA directory information',
      examples: ['student_name', 'grade_level', 'participation_activities']
    },
    INTERNAL: {
      level: 2,
      description: 'Internal school use only',
      examples: ['academic_records', 'attendance', 'behavior_records']
    },
    CONFIDENTIAL: {
      level: 3,
      description: 'Highly sensitive information',
      examples: ['medical_records', 'disciplinary_actions', 'special_needs']
    },
    RESTRICTED: {
      level: 4,
      description: 'Extremely sensitive, legal restrictions',
      examples: ['ssn', 'financial_information', 'legal_documents']
    }
  }
} as const;