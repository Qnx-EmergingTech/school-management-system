/**
 * Comprehensive mock service implementations for testing the School Management System PWA.
 * Provides realistic mock implementations of all core services including authentication, 
 * database operations, synchronization, API communication, notifications, and photo management.
 * These mocks simulate offline-first behaviors, educational data operations, FERPA compliance 
 * workflows, and PWA-specific functionality to enable thorough testing of educational workflows,
 * error scenarios, and edge cases in isolated test environments.
 * 
 * Features:
 * - Complete authentication and RBAC simulation with JWT tokens
 * - IndexedDB operations with educational data structures
 * - Offline-first sync engine with conflict resolution
 * - Multi-channel notification delivery simulation
 * - Photo management with FERPA/COPPA compliance
 * - Network condition simulation for PWA testing
 * - Comprehensive mock data generation utilities
 * 
 * @fileoverview Mock service implementations for educational PWA testing
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

// Import type definitions for comprehensive type safety
import { 
  AuthUser, 
  AuthResult, 
  LoginCredentials, 
  AuthToken, 
  UserRole, 
  Permission,
  AuthSession,
  MfaRequest,
  MfaVerification,
  MfaResult,
  PasswordChangeRequest,
  PasswordChangeResult
} from '../../types/auth';

import { 
  Student, 
  Staff, 
  Gender, 
  GradeLevel, 
  StudentStatus,
  StaffStatus,
  Guardian,
  GuardianRelationship,
  ContactMethod
} from '../../types/student';

import { 
  Staff as StaffType, 
  EmploymentType, 
  Department,
  StaffPersonalInfo,
  StaffContactInfo
} from '../../types/staff';

import { 
  Notification, 
  NotificationType, 
  NotificationPriority, 
  NotificationChannel, 
  NotificationStatus,
  NotificationSender,
  NotificationRecipient,
  NotificationContent,
  DeliveryStatus
} from '../../types/notification';

import { 
  SyncOperation, 
  SyncOperationType, 
  SyncPriority, 
  SyncStatus, 
  ConflictResolution,
  ConflictResolutionStrategy,
  SyncResult,
  NetworkCondition
} from '../../types/sync';

import { 
  ApiResponse, 
  ApiError, 
  AuthenticatedRequest,
  ValidationError
} from '../../types/api';

// Global mock configuration constants
const MOCK_DELAY_MS = 100; // Default delay for mock async operations to simulate realistic response times
const MOCK_NETWORK_STATUS = true; // Mock network connectivity status for testing offline scenarios
const ENABLE_MOCK_ERRORS = false; // Flag to enable/disable mock error scenarios for testing
const MAX_RETRY_ATTEMPTS = 3; // Maximum retry attempts for failed operations
const MOCK_JWT_SECRET = 'mock-jwt-secret-key-for-testing'; // Mock JWT secret for token generation
const MOCK_SESSION_TIMEOUT = 8 * 60 * 60 * 1000; // 8-hour session timeout for educational environments

// Global mock data stores
const MOCK_USERS = new Map<string, AuthUser>(); // Mock user database for authentication testing
const MOCK_STUDENTS = new Map<string, Student>(); // Mock student database for educational data testing
const MOCK_STAFF = new Map<string, StaffType>(); // Mock staff database for educational staff testing
const MOCK_SYNC_QUEUE: SyncOperation[] = []; // Mock synchronization queue for testing offline operations
const MOCK_NOTIFICATIONS: Notification[] = []; // Mock notification queue for testing notification operations
const MOCK_PHOTOS = new Map<string, Blob>(); // Mock photo storage for testing photo operations
const MOCK_COMPLIANCE_VIOLATIONS: any[] = []; // Mock compliance violations for testing educational compliance

// Mock authentication state
const MOCK_AUTH_STATE = {
  isAuthenticated: false,
  currentUser: null as AuthUser | null,
  currentToken: null as AuthToken | null,
  currentSession: null as AuthSession | null,
  mfaRequired: false,
  lastActivity: Date.now()
};

// Mock sync status
const MOCK_SYNC_STATUS = {
  isOnline: true,
  isSyncing: false,
  lastSync: new Date(),
  queueSize: 0,
  conflicts: new Map<string, ConflictResolution>()
};

/**
 * Creates a realistic delay for mock operations to simulate network latency and processing time
 * in educational testing scenarios. Provides configurable delays for different operation types.
 */
export const createMockDelay = async (milliseconds?: number): Promise<void> => {
  const delay = milliseconds || MOCK_DELAY_MS;
  return new Promise(resolve => setTimeout(resolve, delay));
};

/**
 * Generates unique mock identifiers for testing educational entities with consistent format
 * and collision avoidance. Uses timestamp and random components for uniqueness.
 */
export const generateMockId = (prefix: string): string => {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `${prefix}_${timestamp}_${random}`.toUpperCase();
};

/**
 * Creates realistic mock student data for testing educational workflows with FERPA-compliant
 * structure and comprehensive attributes. Generates complete student profiles with academic data.
 */
export const createMockStudent = (overrides: Partial<Student> = {}): Student => {
  const studentId = generateMockId('STU');
  const firstName = `Student${Math.floor(Math.random() * 1000)}`;
  const lastName = `Lastname${Math.floor(Math.random() * 1000)}`;
  
  const mockStudent: Student = {
    studentId,
    personalInfo: {
      firstName,
      lastName,
      middleName: null,
      preferredName: null,
      dateOfBirth: new Date(2010 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
      age: 8 + Math.floor(Math.random() * 10),
      gender: Object.values(Gender)[Math.floor(Math.random() * Object.values(Gender).length)],
      ethnicity: null,
      nationality: 'United States',
      primaryLanguage: 'English',
      additionalLanguages: [],
      address: {
        street: `${Math.floor(Math.random() * 9999)} Mock Street`,
        street2: null,
        city: 'Mock City',
        state: 'Mock State',
        zipCode: `${Math.floor(Math.random() * 90000) + 10000}`,
        country: 'United States'
      },
      studentPhoto: null,
      ssn: null,
      stateId: null
    },
    academicInfo: {
      gradeLevel: Object.values(GradeLevel)[Math.floor(Math.random() * Object.values(GradeLevel).length)],
      academicYear: '2024-2025',
      semester: null,
      currentClassId: generateMockId('CLS'),
      previousClassIds: [],
      schoolId: 'MOCK_SCHOOL_001',
      studentIdNumber: `S${Math.floor(Math.random() * 100000)}`,
      gpa: Math.round((3.0 + Math.random() * 1.0) * 100) / 100,
      attendanceRate: Math.round((85 + Math.random() * 15) * 100) / 100,
      promotionStatus: 'promoted' as any
    },
    enrollmentInfo: {
      applicationDate: new Date(2024, 7, 15),
      enrollmentDate: new Date(2024, 8, 1),
      enrollmentType: 'new_enrollment' as any,
      residencyStatus: 'resident' as any,
      tuitionStatus: 'free' as any
    },
    guardians: [
      {
        guardianId: generateMockId('GRD'),
        firstName: 'Parent',
        lastName: lastName,
        relationship: GuardianRelationship.MOTHER,
        isPrimary: true,
        hasLegalCustody: true,
        canPickup: true,
        emergencyContact: true,
        contactInfo: {
          primaryPhone: `555-${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 9000) + 1000}`,
          secondaryPhone: null,
          email: `parent${Math.floor(Math.random() * 1000)}@mockemail.com`,
          alternateEmail: null,
          preferredContactMethod: ContactMethod.EMAIL,
          communicationLanguage: 'English',
          availabilityHours: null
        },
        authorizations: []
      }
    ],
    medicalInfo: null,
    specialNeeds: null,
    academicHistory: [],
    documents: [],
    isUnder13: true,
    coppaConsent: {
      hasConsent: true,
      consentDate: new Date(2024, 7, 1),
      consentMethod: 'electronic_signature' as any,
      parentGuardianId: generateMockId('GRD')
    },
    ferpaRights: {
      rightsTransferred: false,
      parentAccess: true,
      directoryInfoOptOut: false,
      disclosureAuthorizations: [],
      accessRequests: []
    },
    status: StudentStatus.ACTIVE,
    enrollmentDate: new Date(2024, 8, 1),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    syncStatus: 'synced' as SyncStatus,
    ...overrides
  };

  return mockStudent;
};

/**
 * Creates mock authenticated user with educational role, permissions, and school context
 * for testing role-based access control scenarios. Generates complete user profiles with RBAC.
 */
export const createMockAuthUser = (role: UserRole, overrides: Partial<AuthUser> = {}): AuthUser => {
  const userId = generateMockId('USR');
  const rolePermissions = getMockPermissionsByRole(role);
  
  const mockUser: AuthUser = {
    id: userId,
    email: `${role.toLowerCase()}${Math.floor(Math.random() * 100)}@mockschool.edu`,
    firstName: `${role}User`,
    lastName: 'MockUser',
    role: role,
    permissions: rolePermissions,
    schoolId: 'MOCK_SCHOOL_001',
    schoolName: 'Mock Elementary School',
    districtId: 'MOCK_DISTRICT_001',
    profilePhoto: null,
    lastLoginAt: Date.now(),
    isActive: true,
    emailVerified: true,
    mfaEnabled: false,
    preferences: {
      language: 'en',
      theme: 'light',
      timezone: 'America/New_York',
      dateFormat: 'MM/DD/YYYY',
      timeFormat: '12',
      notifications: {
        email: true,
        push: true,
        sms: false,
        categories: {},
        quietHours: null
      },
      accessibility: {
        highContrast: false,
        largeText: false,
        screenReader: false,
        keyboardNavigation: false,
        reducedMotion: false,
        colorBlindness: null
      },
      dashboardLayout: {}
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides
  };

  return mockUser;
};

/**
 * Gets mock permissions based on user role for RBAC testing scenarios.
 * Implements educational hierarchy permission structure.
 */
const getMockPermissionsByRole = (role: UserRole): Permission[] => {
  const basePermissions: Permission[] = [];
  
  // Common permissions for all roles
  basePermissions.push({
    id: generateMockId('PRM'),
    resource: 'profile',
    action: 'read' as any,
    constraints: [],
    context: null,
    description: 'Read own profile',
    complianceLevel: 'GENERAL' as any,
    offlineSupported: true,
    auditRequired: false
  });

  // Role-specific permissions
  switch (role) {
    case UserRole.DISTRICT_ADMIN:
      basePermissions.push(
        {
          id: generateMockId('PRM'),
          resource: '*',
          action: 'manage' as any,
          constraints: [],
          context: null,
          description: 'Full system access',
          complianceLevel: 'HIGH_SECURITY' as any,
          offlineSupported: true,
          auditRequired: true
        }
      );
      break;
    
    case UserRole.PRINCIPAL:
      basePermissions.push(
        {
          id: generateMockId('PRM'),
          resource: 'students',
          action: 'manage' as any,
          constraints: [{ type: 'SCHOOL_SCOPE' as any, value: 'MOCK_SCHOOL_001', operator: 'EQUALS' as any, description: 'School scope restriction' }],
          context: { schoolId: 'MOCK_SCHOOL_001', districtId: 'MOCK_DISTRICT_001', classId: null, gradeLevel: null, academicYear: null, department: null, timeConstraints: null },
          description: 'Manage school students',
          complianceLevel: 'FERPA' as any,
          offlineSupported: true,
          auditRequired: true
        }
      );
      break;
    
    case UserRole.TEACHER:
      basePermissions.push(
        {
          id: generateMockId('PRM'),
          resource: 'students',
          action: 'read' as any,
          constraints: [{ type: 'CLASS_ASSIGNMENT' as any, value: 'assigned_classes', operator: 'IN' as any, description: 'Assigned classes only' }],
          context: { schoolId: 'MOCK_SCHOOL_001', districtId: null, classId: null, gradeLevel: null, academicYear: '2024-2025', department: null, timeConstraints: null },
          description: 'View assigned students',
          complianceLevel: 'FERPA' as any,
          offlineSupported: true,
          auditRequired: true
        }
      );
      break;
    
    case UserRole.SUPPLY_OFFICER:
      basePermissions.push(
        {
          id: generateMockId('PRM'),
          resource: 'supplies',
          action: 'manage' as any,
          constraints: [],
          context: { schoolId: 'MOCK_SCHOOL_001', districtId: null, classId: null, gradeLevel: null, academicYear: null, department: null, timeConstraints: null },
          description: 'Manage school supplies',
          complianceLevel: 'GENERAL' as any,
          offlineSupported: true,
          auditRequired: false
        }
      );
      break;
  }

  return basePermissions;
};

/**
 * Simulates various network conditions for testing offline-first behaviors and network
 * transition scenarios in educational environments. Supports realistic network simulation.
 */
export const simulateNetworkCondition = async (condition: string, duration: number): Promise<void> => {
  const previousStatus = MOCK_SYNC_STATUS.isOnline;
  
  switch (condition) {
    case 'offline':
      MOCK_SYNC_STATUS.isOnline = false;
      break;
    case 'slow':
      MOCK_SYNC_STATUS.isOnline = true;
      // Simulate slow network with increased delays
      break;
    case 'intermittent':
      // Simulate intermittent connectivity
      MOCK_SYNC_STATUS.isOnline = Math.random() > 0.5;
      break;
    case 'online':
    default:
      MOCK_SYNC_STATUS.isOnline = true;
      break;
  }

  // Maintain condition for specified duration
  setTimeout(() => {
    MOCK_SYNC_STATUS.isOnline = previousStatus;
  }, duration);

  return createMockDelay(50);
};

/**
 * Creates mock compliance violations for testing educational data protection workflows
 * and FERPA compliance scenarios. Generates realistic violation scenarios.
 */
export const createMockComplianceViolation = (violationType: string, context: any): any => {
  const violation = {
    id: generateMockId('VIO'),
    type: violationType,
    timestamp: Date.now(),
    context: context,
    severity: ['low', 'medium', 'high', 'critical'][Math.floor(Math.random() * 4)],
    description: `Mock ${violationType} violation for testing`,
    affectedEntities: [],
    remediation: `Remediate ${violationType} violation`,
    resolved: false
  };

  MOCK_COMPLIANCE_VIOLATIONS.push(violation);
  return violation;
};

/**
 * Mock authentication service providing realistic authentication behaviors for testing
 * educational PWA authentication workflows, session management, and role-based access control.
 */
export class MockAuthService {
  private mockUsers: Map<string, AuthUser> = MOCK_USERS;
  private currentUser: AuthUser | null = null;
  private isAuthenticated: boolean = false;
  private currentToken: AuthToken | null = null;
  private sessionExpiry: Map<string, Date> = new Map();
  private mfaChallenges: Map<string, MfaRequest> = new Map();

  constructor() {
    // Initialize with default test users for each role
    this.initializeMockUsers();
  }

  /**
   * Initialize mock users for testing with predefined credentials and roles
   */
  private initializeMockUsers(): void {
    const roles = [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER];
    
    roles.forEach(role => {
      const mockUser = createMockAuthUser(role, {
        email: `${role.toLowerCase()}@mockschool.edu`
      });
      this.mockUsers.set(mockUser.email, mockUser);
    });
  }

  /**
   * Mock user login with realistic authentication flow simulation
   */
  async login(credentials: LoginCredentials): Promise<AuthResult> {
    await createMockDelay();

    // Simulate authentication processing
    const user = this.mockUsers.get(credentials.email);
    
    if (!user) {
      return {
        success: false,
        user: null,
        token: null,
        session: null,
        mfaRequired: false,
        mfaChallenge: null,
        error: 'Invalid email or password',
        warnings: []
      };
    }

    // For testing, accept any password for mock users
    if (credentials.password !== 'password123' && !credentials.email.includes('mock')) {
      return {
        success: false,
        user: null,
        token: null,
        session: null,
        mfaRequired: false,
        mfaChallenge: null,
        error: 'Invalid email or password',
        warnings: []
      };
    }

    // Generate mock JWT token
    const token: AuthToken = {
      accessToken: `mock-jwt-${generateMockId('TOK')}`,
      refreshToken: `mock-refresh-${generateMockId('TOK')}`,
      tokenType: 'Bearer',
      expiresAt: Date.now() + MOCK_SESSION_TIMEOUT,
      issuedAt: Date.now(),
      scope: ['read', 'write'],
      audience: 'school-management-system',
      issuer: 'mock-auth-service',
      jwtId: generateMockId('JWT'),
      offlineCapable: true
    };

    // Create mock session
    const session: AuthSession = {
      id: generateMockId('SES'),
      userId: user.id,
      token: token,
      user: user,
      isOfflineCapable: true,
      expiresAt: token.expiresAt,
      lastActivity: Date.now(),
      deviceInfo: {
        deviceId: 'mock-device-001',
        deviceName: 'Mock Test Device',
        deviceType: 'desktop',
        operatingSystem: 'Mock OS',
        isTrusted: false,
        lastUsed: Date.now(),
        isRegistered: true
      },
      ipAddress: '192.168.1.100',
      userAgent: 'Mock User Agent',
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    // Update mock authentication state
    this.currentUser = user;
    this.isAuthenticated = true;
    this.currentToken = token;
    MOCK_AUTH_STATE.currentUser = user;
    MOCK_AUTH_STATE.isAuthenticated = true;
    MOCK_AUTH_STATE.currentToken = token;
    MOCK_AUTH_STATE.currentSession = session;
    MOCK_AUTH_STATE.lastActivity = Date.now();

    return {
      success: true,
      user: user,
      token: token,
      session: session,
      mfaRequired: false,
      mfaChallenge: null,
      error: null,
      warnings: []
    };
  }

  /**
   * Mock user logout with session cleanup
   */
  async logout(): Promise<void> {
    await createMockDelay();

    // Clear authentication state
    this.currentUser = null;
    this.isAuthenticated = false;
    this.currentToken = null;
    MOCK_AUTH_STATE.currentUser = null;
    MOCK_AUTH_STATE.isAuthenticated = false;
    MOCK_AUTH_STATE.currentToken = null;
    MOCK_AUTH_STATE.currentSession = null;
  }

  /**
   * Get current authenticated user
   */
  getCurrentUser(): AuthUser | null {
    return this.currentUser;
  }

  /**
   * Check authentication status
   */
  isUserAuthenticated(): boolean {
    return this.isAuthenticated && this.currentUser !== null;
  }

  /**
   * Mock permission checking for RBAC testing
   */
  async hasPermission(resource: string, action: string): Promise<boolean> {
    await createMockDelay(50);

    if (!this.isAuthenticated || !this.currentUser) {
      return false;
    }

    // Check user permissions
    return this.currentUser.permissions.some(permission => 
      (permission.resource === resource || permission.resource === '*') &&
      (permission.action === action || permission.action === 'manage' as any)
    );
  }

  /**
   * Mock token refresh for session management testing
   */
  async refreshToken(): Promise<string | null> {
    await createMockDelay();

    if (!this.currentToken || !this.isAuthenticated) {
      return null;
    }

    // Generate new mock token
    const newToken = `mock-jwt-${generateMockId('TOK')}`;
    this.currentToken.accessToken = newToken;
    this.currentToken.expiresAt = Date.now() + MOCK_SESSION_TIMEOUT;
    
    if (MOCK_AUTH_STATE.currentToken) {
      MOCK_AUTH_STATE.currentToken.accessToken = newToken;
      MOCK_AUTH_STATE.currentToken.expiresAt = Date.now() + MOCK_SESSION_TIMEOUT;
    }

    return newToken;
  }

  /**
   * Mock MFA challenge initiation
   */
  async initiateMfaChallenge(userId: string, method: string): Promise<MfaRequest> {
    await createMockDelay();

    const challenge: MfaRequest = {
      userId,
      method: method as any,
      challengeId: generateMockId('MFA'),
      destination: method === 'sms' ? '555-***-1234' : 'user@example.com',
      expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes
      attempts: 0,
      createdAt: Date.now()
    };

    this.mfaChallenges.set(challenge.challengeId, challenge);
    return challenge;
  }

  /**
   * Mock MFA verification
   */
  async verifyMfaChallenge(verification: MfaVerification): Promise<MfaResult> {
    await createMockDelay();

    const challenge = this.mfaChallenges.get(verification.challengeId);
    if (!challenge) {
      return {
        success: false,
        token: null,
        deviceTrusted: false,
        trustExpiresAt: null,
        error: 'Invalid challenge ID',
        attemptsRemaining: 0
      };
    }

    // For testing, accept '123456' as valid MFA code
    if (verification.code === '123456') {
      return {
        success: true,
        token: this.currentToken,
        deviceTrusted: verification.trustDevice,
        trustExpiresAt: verification.trustDevice ? Date.now() + 30 * 24 * 60 * 60 * 1000 : null,
        error: null,
        attemptsRemaining: 3
      };
    } else {
      challenge.attempts++;
      return {
        success: false,
        token: null,
        deviceTrusted: false,
        trustExpiresAt: null,
        error: 'Invalid verification code',
        attemptsRemaining: Math.max(0, 3 - challenge.attempts)
      };
    }
  }

  /**
   * Mock password change functionality
   */
  async changePassword(request: PasswordChangeRequest): Promise<PasswordChangeResult> {
    await createMockDelay();

    if (!this.isAuthenticated || !this.currentUser) {
      return {
        success: false,
        error: 'User not authenticated',
        passwordExpiresAt: null,
        mustLogoutOtherSessions: false,
        warnings: []
      };
    }

    // For testing, validate current password
    if (request.currentPassword !== 'password123') {
      return {
        success: false,
        error: 'Current password is incorrect',
        passwordExpiresAt: null,
        mustLogoutOtherSessions: false,
        warnings: []
      };
    }

    if (request.newPassword !== request.confirmPassword) {
      return {
        success: false,
        error: 'New password and confirmation do not match',
        passwordExpiresAt: null,
        mustLogoutOtherSessions: false,
        warnings: []
      };
    }

    return {
      success: true,
      error: null,
      passwordExpiresAt: Date.now() + 90 * 24 * 60 * 60 * 1000, // 90 days
      mustLogoutOtherSessions: request.forceLogoutOtherSessions,
      warnings: []
    };
  }
}

/**
 * Mock IndexedDB service providing realistic database operations for testing educational
 * data management, offline-first behaviors, and CRUD operations with educational context.
 */
export class MockIndexedDBService {
  private mockStores: Map<string, Map<string, any>> = new Map();
  private isInitialized: boolean = false;
  private auditLog: any[] = [];
  private encryptedData: Map<string, any> = new Map();
  private transactionId: number = 0;

  constructor() {
    this.initializeMockStores();
  }

  /**
   * Initialize mock database stores for educational entities
   */
  private initializeMockStores(): void {
    const storeNames = ['students', 'staff', 'classes', 'attendance', 'supplies', 'infrastructure', 'notifications'];
    
    storeNames.forEach(storeName => {
      this.mockStores.set(storeName, new Map());
    });

    // Add sample data
    this.populateWithSampleData();
    this.isInitialized = true;
  }

  /**
   * Populate stores with sample educational data
   */
  private populateWithSampleData(): void {
    // Create sample students
    for (let i = 0; i < 5; i++) {
      const student = createMockStudent();
      this.mockStores.get('students')?.set(student.studentId, student);
    }

    // Create sample staff
    const roles = [UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER];
    roles.forEach(role => {
      const staff = this.createMockStaff(role);
      this.mockStores.get('staff')?.set(staff.staffId, staff);
    });
  }

  /**
   * Create mock staff member
   */
  private createMockStaff(role: UserRole): StaffType {
    const staffId = generateMockId('STF');
    return {
      staffId,
      personalInfo: {
        firstName: `${role}User`,
        lastName: 'MockStaff',
        middleName: null,
        preferredName: null,
        title: role === UserRole.PRINCIPAL ? 'Dr.' : 'Ms.',
        dateOfBirth: new Date(1980, 5, 15),
        gender: Gender.FEMALE,
        nationality: 'United States',
        primaryLanguage: 'English',
        additionalLanguages: [],
        address: {
          street: '123 Staff Street',
          street2: null,
          city: 'Mock City',
          state: 'Mock State',
          zipCode: '12345',
          country: 'United States'
        },
        staffPhoto: null,
        ssn: null,
        taxId: null
      },
      employmentInfo: {
        employeeId: `EMP${Math.floor(Math.random() * 10000)}`,
        hireDate: new Date(2020, 8, 1),
        startDate: new Date(2024, 8, 1),
        endDate: null,
        employmentType: EmploymentType.FULL_TIME,
        contractType: 'PERMANENT' as any,
        department: Department.ADMINISTRATION,
        primaryRole: role,
        jobTitle: role.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase()),
        workload: 1.0,
        salary: {
          amount: 50000 + Math.random() * 30000,
          currency: 'USD',
          frequency: 'MONTHLY' as any,
          effectiveDate: new Date(2024, 8, 1),
          salaryGrade: 'Grade A',
          stepLevel: 3
        },
        benefits: {
          healthInsurance: true,
          dentalInsurance: true,
          visionInsurance: true,
          retirementPlan: true,
          lifeInsurance: true,
          paidTimeOff: 20,
          sickLeave: 12,
          personalLeave: 3,
          professionalDevelopmentFund: 1500
        },
        schedule: {
          workDays: [],
          totalHoursPerWeek: 40,
          scheduleType: 'FIXED' as any,
          effectiveDate: new Date(2024, 8, 1),
          isFlexible: false
        },
        supervisor: null,
        directReports: []
      },
      contactInfo: {
        primaryPhone: '555-123-4567',
        secondaryPhone: null,
        workPhone: '555-234-5678',
        email: `${role.toLowerCase()}@mockschool.edu`,
        workEmail: `${role.toLowerCase()}.work@mockschool.edu`,
        alternateEmail: null,
        preferredContactMethod: ContactMethod.EMAIL,
        availabilityHours: {
          morning: { startTime: '08:00', endTime: '12:00' },
          afternoon: { startTime: '13:00', endTime: '17:00' },
          evening: null,
          weekends: false
        },
        communicationLanguage: 'English'
      },
      roleAssignments: [],
      subjectAssignments: [],
      classAssignments: [],
      qualifications: [],
      professionalDevelopment: [],
      performanceEvaluations: [],
      emergencyContacts: [],
      documents: [],
      permissions: getMockPermissionsByRole(role),
      status: StaffStatus.ACTIVE,
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: 'synced' as SyncStatus
    };
  }

  /**
   * Mock entity creation with educational context validation
   */
  async create(storeName: string, data: any): Promise<string> {
    await createMockDelay();

    if (!this.isInitialized) {
      throw new Error('Database not initialized');
    }

    const store = this.mockStores.get(storeName);
    if (!store) {
      throw new Error(`Store ${storeName} does not exist`);
    }

    // Generate entity ID if not provided
    const entityId = data.id || data.studentId || data.staffId || generateMockId('ENT');
    
    // Add metadata
    const entityData = {
      ...data,
      id: entityId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: 'pending' as SyncStatus
    };

    // Store entity
    store.set(entityId, entityData);

    // Create audit log entry
    this.auditLog.push({
      id: generateMockId('AUD'),
      timestamp: Date.now(),
      operation: 'CREATE',
      storeName,
      entityId,
      userId: MOCK_AUTH_STATE.currentUser?.id || 'system',
      changes: { created: entityData }
    });

    return entityId;
  }

  /**
   * Mock entity retrieval with educational context
   */
  async read(storeName: string, id: string): Promise<any> {
    await createMockDelay(50);

    if (!this.isInitialized) {
      throw new Error('Database not initialized');
    }

    const store = this.mockStores.get(storeName);
    if (!store) {
      throw new Error(`Store ${storeName} does not exist`);
    }

    const entity = store.get(id);
    if (!entity) {
      return null;
    }

    // Log data access for audit trail
    this.auditLog.push({
      id: generateMockId('AUD'),
      timestamp: Date.now(),
      operation: 'READ',
      storeName,
      entityId: id,
      userId: MOCK_AUTH_STATE.currentUser?.id || 'system'
    });

    return { ...entity };
  }

  /**
   * Mock entity update with educational validation
   */
  async update(storeName: string, id: string, updates: any): Promise<boolean> {
    await createMockDelay();

    if (!this.isInitialized) {
      throw new Error('Database not initialized');
    }

    const store = this.mockStores.get(storeName);
    if (!store) {
      throw new Error(`Store ${storeName} does not exist`);
    }

    const existingEntity = store.get(id);
    if (!existingEntity) {
      return false;
    }

    // Merge updates with existing data
    const updatedEntity = {
      ...existingEntity,
      ...updates,
      updatedAt: Date.now(),
      syncStatus: 'pending' as SyncStatus
    };

    store.set(id, updatedEntity);

    // Create audit log entry
    this.auditLog.push({
      id: generateMockId('AUD'),
      timestamp: Date.now(),
      operation: 'UPDATE',
      storeName,
      entityId: id,
      userId: MOCK_AUTH_STATE.currentUser?.id || 'system',
      changes: { before: existingEntity, after: updatedEntity }
    });

    return true;
  }

  /**
   * Mock entity deletion with educational compliance validation
   */
  async delete(storeName: string, id: string): Promise<boolean> {
    await createMockDelay();

    if (!this.isInitialized) {
      throw new Error('Database not initialized');
    }

    const store = this.mockStores.get(storeName);
    if (!store) {
      throw new Error(`Store ${storeName} does not exist`);
    }

    const entity = store.get(id);
    if (!entity) {
      return false;
    }

    // Check educational data retention policies
    const retentionCheck = this.checkRetentionPolicies(storeName, entity);
    if (!retentionCheck.canDelete) {
      throw new Error(`Cannot delete entity due to retention policy: ${retentionCheck.reason}`);
    }

    store.delete(id);

    // Create audit log entry
    this.auditLog.push({
      id: generateMockId('AUD'),
      timestamp: Date.now(),
      operation: 'DELETE',
      storeName,
      entityId: id,
      userId: MOCK_AUTH_STATE.currentUser?.id || 'system',
      changes: { deleted: entity }
    });

    return true;
  }

  /**
   * Mock database query with educational filtering
   */
  async query(storeName: string, criteria: any): Promise<any[]> {
    await createMockDelay(100);

    if (!this.isInitialized) {
      throw new Error('Database not initialized');
    }

    const store = this.mockStores.get(storeName);
    if (!store) {
      throw new Error(`Store ${storeName} does not exist`);
    }

    let results = Array.from(store.values());

    // Apply criteria filters
    if (criteria.status) {
      results = results.filter(entity => entity.status === criteria.status);
    }

    if (criteria.schoolId) {
      results = results.filter(entity => 
        entity.schoolId === criteria.schoolId || 
        entity.academicInfo?.schoolId === criteria.schoolId
      );
    }

    if (criteria.gradeLevel) {
      results = results.filter(entity => 
        entity.gradeLevel === criteria.gradeLevel || 
        entity.academicInfo?.gradeLevel === criteria.gradeLevel
      );
    }

    if (criteria.limit) {
      results = results.slice(0, criteria.limit);
    }

    // Log query operation
    this.auditLog.push({
      id: generateMockId('AUD'),
      timestamp: Date.now(),
      operation: 'QUERY',
      storeName,
      entityId: null,
      userId: MOCK_AUTH_STATE.currentUser?.id || 'system',
      criteria
    });

    return results.map(entity => ({ ...entity }));
  }

  /**
   * Check educational data retention policies
   */
  private checkRetentionPolicies(storeName: string, entity: any): { canDelete: boolean; reason?: string } {
    // Mock retention policy checks
    if (storeName === 'students' && entity.status === StudentStatus.ACTIVE) {
      return { canDelete: false, reason: 'Cannot delete active student records' };
    }

    if (storeName === 'audit_logs') {
      const retentionPeriod = 7 * 365 * 24 * 60 * 60 * 1000; // 7 years
      if (Date.now() - entity.timestamp < retentionPeriod) {
        return { canDelete: false, reason: 'Audit logs must be retained for 7 years' };
      }
    }

    return { canDelete: true };
  }

  /**
   * Get database statistics for monitoring
   */
  async getStats(): Promise<any> {
    await createMockDelay(50);

    const stats: any = {
      totalStores: this.mockStores.size,
      totalEntities: 0,
      storeStats: {},
      auditLogCount: this.auditLog.length,
      lastActivity: Date.now()
    };

    this.mockStores.forEach((store, storeName) => {
      const count = store.size;
      stats.totalEntities += count;
      stats.storeStats[storeName] = {
        entityCount: count,
        lastUpdated: Math.max(...Array.from(store.values()).map(entity => entity.updatedAt || 0))
      };
    });

    return stats;
  }
}

/**
 * Mock synchronization engine providing realistic sync behaviors for testing offline-first
 * operations, conflict resolution, and background synchronization scenarios.
 */
export class MockSyncEngine {
  private syncQueue: SyncOperation[] = MOCK_SYNC_QUEUE;
  private isOnline: boolean = MOCK_SYNC_STATUS.isOnline;
  private isSyncing: boolean = false;
  private lastSyncTime: Date = MOCK_SYNC_STATUS.lastSync;
  private conflicts: Map<string, ConflictResolution> = new Map();
  private syncStats = {
    totalOperations: 0,
    successfulOperations: 0,
    failedOperations: 0,
    conflictsDetected: 0,
    conflictsResolved: 0
  };

  constructor() {
    // Initialize with some sample sync operations for testing
    this.initializeSampleOperations();
  }

  /**
   * Initialize sample sync operations for testing
   */
  private initializeSampleOperations(): void {
    // Add some sample operations to the queue
    for (let i = 0; i < 3; i++) {
      const operation: SyncOperation = {
        operationId: generateMockId('SOP'),
        entityType: 'students',
        entityId: generateMockId('STU'),
        operation: SyncOperationType.UPDATE,
        data: { name: `Updated Student ${i}` },
        previousData: { name: `Original Student ${i}` },
        priority: SyncPriority.NORMAL,
        timestamp: Date.now() - (i * 1000),
        userId: MOCK_AUTH_STATE.currentUser?.id || 'system',
        userRole: MOCK_AUTH_STATE.currentUser?.role || UserRole.TEACHER,
        educationalContext: {
          schoolId: 'MOCK_SCHOOL_001',
          schoolName: 'Mock Elementary School',
          districtId: 'MOCK_DISTRICT_001',
          academicYear: '2024-2025',
          semester: null,
          gradeLevel: null,
          classId: null,
          department: null,
          workflowType: 'ENROLLMENT' as any,
          urgencyLevel: 'NORMAL' as any,
          complianceRequired: true,
          ferpaProtected: true,
          coppaRelevant: false
        },
        dependencies: [],
        version: '1.0',
        checksum: `checksum-${i}`,
        retryCount: 0,
        maxRetries: MAX_RETRY_ATTEMPTS,
        status: 'pending' as SyncStatus,
        error: null,
        complianceFlags: [],
        auditRequired: true,
        scheduledAt: null,
        completedAt: null
      };

      this.syncQueue.push(operation);
    }
  }

  /**
   * Start the sync engine
   */
  async start(): Promise<void> {
    await createMockDelay();
    
    // Initialize background sync processes
    this.setupPeriodicSync();
    this.setupNetworkMonitoring();
    
    console.log('Mock Sync Engine started');
  }

  /**
   * Set up periodic sync scheduling
   */
  private setupPeriodicSync(): void {
    // Mock periodic sync - in real implementation this would use Background Sync API
    setInterval(() => {
      if (this.isOnline && this.syncQueue.length > 0 && !this.isSyncing) {
        this.sync();
      }
    }, 10000); // Sync every 10 seconds when online
  }

  /**
   * Set up network status monitoring
   */
  private setupNetworkMonitoring(): void {
    // Mock network status changes
    setInterval(() => {
      const wasOnline = this.isOnline;
      this.isOnline = MOCK_SYNC_STATUS.isOnline;
      
      if (!wasOnline && this.isOnline && this.syncQueue.length > 0) {
        // Network restored, trigger sync
        setTimeout(() => this.sync(), 1000);
      }
    }, 2000);
  }

  /**
   * Perform synchronization operation
   */
  async sync(options?: any): Promise<any> {
    if (this.isSyncing) {
      return { status: 'already_syncing', message: 'Sync operation already in progress' };
    }

    this.isSyncing = true;
    const startTime = Date.now();
    const operationsToSync = [...this.syncQueue];
    const results: SyncResult[] = [];

    await createMockDelay(200); // Simulate sync startup delay

    try {
      // Process each operation in the queue
      for (const operation of operationsToSync) {
        const result = await this.processSyncOperation(operation);
        results.push(result);

        if (result.success) {
          // Remove successful operation from queue
          const index = this.syncQueue.findIndex(op => op.operationId === operation.operationId);
          if (index >= 0) {
            this.syncQueue.splice(index, 1);
          }
          this.syncStats.successfulOperations++;
        } else {
          // Handle failed operation
          operation.retryCount++;
          if (operation.retryCount >= operation.maxRetries) {
            // Remove operation after max retries
            const index = this.syncQueue.findIndex(op => op.operationId === operation.operationId);
            if (index >= 0) {
              this.syncQueue.splice(index, 1);
            }
          }
          this.syncStats.failedOperations++;
        }

        this.syncStats.totalOperations++;
      }

      // Update sync status
      this.lastSyncTime = new Date();
      MOCK_SYNC_STATUS.lastSync = this.lastSyncTime;
      MOCK_SYNC_STATUS.queueSize = this.syncQueue.length;

      const duration = Date.now() - startTime;
      
      return {
        success: true,
        duration,
        operationsProcessed: operationsToSync.length,
        operationsSuccessful: results.filter(r => r.success).length,
        operationsFailed: results.filter(r => !r.success).length,
        conflictsDetected: results.filter(r => r.conflicts && r.conflicts.length > 0).length,
        queueSize: this.syncQueue.length,
        results
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown sync error',
        duration: Date.now() - startTime,
        operationsProcessed: 0,
        queueSize: this.syncQueue.length
      };
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Process individual sync operation
   */
  private async processSyncOperation(operation: SyncOperation): Promise<SyncResult> {
    await createMockDelay(Math.random() * 200 + 50); // Simulate variable processing time

    const startTime = Date.now();
    
    // Simulate network condition effects
    if (!this.isOnline) {
      return {
        operationId: operation.operationId,
        success: false,
        status: 'failed' as SyncStatus,
        data: null,
        conflicts: [],
        errors: [{
          errorId: generateMockId('ERR'),
          code: 'NETWORK_ERROR' as any,
          message: 'No network connection available',
          severity: 'ERROR' as any,
          operationId: operation.operationId,
          entityType: operation.entityType,
          entityId: operation.entityId,
          timestamp: Date.now(),
          retryable: true,
          educationalContext: 'Offline sync operation',
          stackTrace: null,
          userMessage: 'Operation will retry when network is available',
          technicalDetails: {},
          resolution: 'Retry when online'
        }],
        warnings: [],
        executionTime: Date.now() - startTime,
        retryAttempt: operation.retryCount,
        networkCondition: NetworkCondition.OFFLINE,
        educationalValidation: {
          isValid: true,
          educationalRulesValid: true,
          ferpaCompliant: true,
          coppaCompliant: true,
          workflowValid: true,
          violations: [],
          warnings: [],
          recommendations: [],
          educationalImpact: {
            operationalImpact: 'NONE' as any,
            affectedStudentCount: 0,
            affectedClassCount: 0,
            affectedStaffCount: 0,
            workflowDisruption: 'NONE' as any,
            complianceRisk: 'NONE' as any,
            parentNotificationRequired: false,
            immediateActionRequired: false,
            estimatedResolutionTime: null,
            recommendedActions: []
          }
        },
        complianceStatus: {
          overall: 'COMPLIANT' as any,
          ferpa: 'COMPLIANT' as any,
          coppa: 'COMPLIANT' as any,
          auditRequired: operation.auditRequired,
          flags: operation.complianceFlags,
          lastValidated: Date.now()
        },
        auditEntry: operation.auditRequired ? {
          auditId: generateMockId('AUD'),
          operationId: operation.operationId,
          userId: operation.userId,
          userRole: operation.userRole,
          entityType: operation.entityType,
          entityId: operation.entityId,
          operation: operation.operation,
          beforeData: operation.previousData,
          afterData: operation.data,
          educationalContext: operation.educationalContext,
          complianceFlags: operation.complianceFlags,
          result: 'FAILURE' as any,
          timestamp: Date.now(),
          ipAddress: null,
          userAgent: null,
          sessionId: MOCK_AUTH_STATE.currentSession?.id || 'mock-session'
        } : null,
        recommendations: ['Retry when network connection is restored'],
        timestamp: Date.now()
      };
    }

    // Simulate potential conflicts (10% chance)
    const hasConflict = Math.random() < 0.1;
    const conflicts: ConflictResolution[] = [];

    if (hasConflict) {
      const conflict = this.generateMockConflict(operation);
      conflicts.push(conflict);
      this.conflicts.set(conflict.conflictId, conflict);
      this.syncStats.conflictsDetected++;
    }

    // Simulate operation success (90% chance if no conflicts)
    const success = !hasConflict && Math.random() < 0.9;

    if (success) {
      operation.status = 'synced' as SyncStatus;
      operation.completedAt = Date.now();
    } else if (!hasConflict) {
      operation.status = 'failed' as SyncStatus;
    } else {
      operation.status = 'conflict' as SyncStatus;
    }

    return {
      operationId: operation.operationId,
      success,
      status: operation.status,
      data: success ? operation.data : null,
      conflicts,
      errors: success ? [] : [{
        errorId: generateMockId('ERR'),
        code: 'SERVER_ERROR' as any,
        message: 'Mock server error for testing',
        severity: 'ERROR' as any,
        operationId: operation.operationId,
        entityType: operation.entityType,
        entityId: operation.entityId,
        timestamp: Date.now(),
        retryable: true,
        educationalContext: operation.educationalContext.workflowType,
        stackTrace: null,
        userMessage: 'There was a problem syncing your data',
        technicalDetails: { mockError: true },
        resolution: 'Operation will be retried automatically'
      }],
      warnings: [],
      executionTime: Date.now() - startTime,
      retryAttempt: operation.retryCount,
      networkCondition: NetworkCondition.GOOD,
      educationalValidation: {
        isValid: true,
        educationalRulesValid: true,
        ferpaCompliant: operation.educationalContext.ferpaProtected,
        coppaCompliant: !operation.educationalContext.coppaRelevant,
        workflowValid: true,
        violations: [],
        warnings: [],
        recommendations: [],
        educationalImpact: {
          operationalImpact: 'LOW' as any,
          affectedStudentCount: operation.entityType === 'students' ? 1 : 0,
          affectedClassCount: operation.entityType === 'classes' ? 1 : 0,
          affectedStaffCount: operation.entityType === 'staff' ? 1 : 0,
          workflowDisruption: 'NONE' as any,
          complianceRisk: 'LOW' as any,
          parentNotificationRequired: false,
          immediateActionRequired: false,
          estimatedResolutionTime: null,
          recommendedActions: []
        }
      },
      complianceStatus: {
        overall: 'COMPLIANT' as any,
        ferpa: 'COMPLIANT' as any,
        coppa: 'COMPLIANT' as any,
        auditRequired: operation.auditRequired,
        flags: operation.complianceFlags,
        lastValidated: Date.now()
      },
      auditEntry: operation.auditRequired ? {
        auditId: generateMockId('AUD'),
        operationId: operation.operationId,
        userId: operation.userId,
        userRole: operation.userRole,
        entityType: operation.entityType,
        entityId: operation.entityId,
        operation: operation.operation,
        beforeData: operation.previousData,
        afterData: operation.data,
        educationalContext: operation.educationalContext,
        complianceFlags: operation.complianceFlags,
        result: success ? 'SUCCESS' : 'FAILURE',
        timestamp: Date.now(),
        ipAddress: null,
        userAgent: null,
        sessionId: MOCK_AUTH_STATE.currentSession?.id || 'mock-session'
      } : null,
      recommendations: success ? [] : ['Review data and retry operation'],
      timestamp: Date.now()
    };
  }

  /**
   * Generate mock conflict for testing conflict resolution
   */
  private generateMockConflict(operation: SyncOperation): ConflictResolution {
    return {
      conflictId: generateMockId('CNF'),
      operationId: operation.operationId,
      entityType: operation.entityType,
      entityId: operation.entityId,
      conflictType: 'DATA_CONFLICT' as any,
      localData: operation.data,
      remoteData: { ...operation.data, modifiedBy: 'another-user', lastModified: Date.now() + 1000 },
      resolvedData: null,
      resolutionStrategy: ConflictResolutionStrategy.MANUAL_RESOLUTION,
      resolvedBy: null,
      resolvedAt: null,
      educationalImpact: {
        operationalImpact: 'LOW' as any,
        affectedStudentCount: 1,
        affectedClassCount: 0,
        affectedStaffCount: 0,
        workflowDisruption: 'MINOR' as any,
        complianceRisk: 'LOW' as any,
        parentNotificationRequired: false,
        immediateActionRequired: false,
        estimatedResolutionTime: 5 * 60 * 1000, // 5 minutes
        recommendedActions: ['Review conflicting changes', 'Contact data modifier']
      },
      manualReviewRequired: true,
      conflictReason: 'Data was modified by another user while offline',
      resolutionNotes: null,
      complianceImplications: [],
      affectedUsers: [operation.userId, 'another-user'],
      detectedAt: Date.now(),
      expiresAt: Date.now() + 24 * 60 * 60 * 1000 // 24 hours
    };
  }

  /**
   * Add operation to sync queue
   */
  async enqueue(operation: SyncOperation): Promise<void> {
    await createMockDelay(50);

    // Validate operation
    if (!operation.operationId || !operation.entityType || !operation.entityId) {
      throw new Error('Invalid sync operation: missing required fields');
    }

    // Set defaults
    operation.timestamp = operation.timestamp || Date.now();
    operation.status = 'queued' as SyncStatus;
    operation.retryCount = operation.retryCount || 0;
    operation.maxRetries = operation.maxRetries || MAX_RETRY_ATTEMPTS;

    // Add to queue with priority ordering
    const insertIndex = this.findInsertionIndex(operation.priority);
    this.syncQueue.splice(insertIndex, 0, operation);

    MOCK_SYNC_STATUS.queueSize = this.syncQueue.length;

    // Trigger sync if online and not currently syncing
    if (this.isOnline && !this.isSyncing) {
      setTimeout(() => this.sync(), 500);
    }
  }

  /**
   * Find correct insertion index for priority-based queue
   */
  private findInsertionIndex(priority: SyncPriority): number {
    const priorityOrder: SyncPriority[] = ['EMERGENCY', 'CRITICAL', 'HIGH', 'NORMAL', 'LOW', 'BACKGROUND'];
    const targetPriorityIndex = priorityOrder.indexOf(priority);

    for (let i = 0; i < this.syncQueue.length; i++) {
      const queueItemPriorityIndex = priorityOrder.indexOf(this.syncQueue[i].priority);
      if (targetPriorityIndex < queueItemPriorityIndex) {
        return i;
      }
    }

    return this.syncQueue.length;
  }

  /**
   * Get sync engine status
   */
  getStatus(): any {
    return {
      isOnline: this.isOnline,
      isSyncing: this.isSyncing,
      queueSize: this.syncQueue.length,
      lastSyncTime: this.lastSyncTime,
      conflictCount: this.conflicts.size,
      stats: this.syncStats,
      pendingOperations: this.syncQueue.map(op => ({
        operationId: op.operationId,
        entityType: op.entityType,
        priority: op.priority,
        retryCount: op.retryCount,
        timestamp: op.timestamp
      })),
      recentConflicts: Array.from(this.conflicts.values())
        .sort((a, b) => b.detectedAt - a.detectedAt)
        .slice(0, 5)
    };
  }

  /**
   * Resolve a conflict manually
   */
  async resolveConflict(conflictId: string, resolution: any): Promise<boolean> {
    await createMockDelay();

    const conflict = this.conflicts.get(conflictId);
    if (!conflict) {
      return false;
    }

    conflict.resolvedData = resolution.resolvedData;
    conflict.resolutionStrategy = resolution.strategy;
    conflict.resolvedBy = MOCK_AUTH_STATE.currentUser?.id || 'system';
    conflict.resolvedAt = Date.now();
    conflict.resolutionNotes = resolution.notes;
    conflict.manualReviewRequired = false;

    this.syncStats.conflictsResolved++;

    return true;
  }

  /**
   * Clear resolved conflicts
   */
  async clearResolvedConflicts(): Promise<number> {
    await createMockDelay(50);

    const resolvedConflicts = Array.from(this.conflicts.values())
      .filter(conflict => conflict.resolvedAt !== null);
    
    resolvedConflicts.forEach(conflict => {
      this.conflicts.delete(conflict.conflictId);
    });

    return resolvedConflicts.length;
  }
}

/**
 * Mock API client providing realistic HTTP communication simulation for testing external
 * API interactions, authentication, and network error scenarios.
 */
export class MockApiClient {
  private authToken: string | null = null;
  private isOnline: boolean = MOCK_NETWORK_STATUS;
  private responseCache: Map<string, any> = new Map();
  private requestLog: any[] = [];
  private failureRate: number = 0.05; // 5% failure rate for testing
  private networkLatency: number = 100; // Base network latency in ms

  constructor() {
    this.setupNetworkSimulation();
  }

  /**
   * Set up network condition simulation
   */
  private setupNetworkSimulation(): void {
    // Monitor mock network status changes
    setInterval(() => {
      this.isOnline = MOCK_SYNC_STATUS.isOnline;
    }, 1000);
  }

  /**
   * Mock HTTP GET request
   */
  async get(url: string, options: any = {}): Promise<ApiResponse> {
    const request = {
      method: 'GET',
      url,
      options,
      timestamp: Date.now(),
      requestId: generateMockId('REQ')
    };

    this.requestLog.push(request);

    await this.simulateNetworkDelay();

    if (!this.isOnline) {
      // Try to serve from cache when offline
      const cachedResponse = this.responseCache.get(url);
      if (cachedResponse) {
        return {
          success: true,
          data: cachedResponse.data,
          metadata: {
            requestId: request.requestId,
            timestamp: Date.now(),
            version: 'v1',
            processingTime: 50,
            cache: {
              hit: true,
              key: url,
              age: Date.now() - cachedResponse.timestamp,
              ttl: cachedResponse.ttl,
              source: 'INDEXED_DB' as any
            }
          }
        };
      }

      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: 'No network connection available',
          statusCode: 0,
          retryable: true,
          timestamp: Date.now()
        }
      };
    }

    // Simulate potential network errors
    if (ENABLE_MOCK_ERRORS && Math.random() < this.failureRate) {
      return this.generateErrorResponse(request.requestId, 'SERVER_ERROR', 500);
    }

    // Generate mock response based on URL pattern
    const mockData = this.generateMockResponseData(url, 'GET', options);
    
    // Cache successful responses
    this.responseCache.set(url, {
      data: mockData,
      timestamp: Date.now(),
      ttl: 5 * 60 * 1000 // 5 minutes
    });

    return {
      success: true,
      data: mockData,
      metadata: {
        requestId: request.requestId,
        timestamp: Date.now(),
        version: 'v1',
        processingTime: Math.random() * 100 + 50,
        cache: {
          hit: false,
          key: url,
          source: 'NETWORK' as any
        }
      }
    };
  }

  /**
   * Mock HTTP POST request
   */
  async post(url: string, data: any, options: any = {}): Promise<ApiResponse> {
    const request = {
      method: 'POST',
      url,
      data,
      options,
      timestamp: Date.now(),
      requestId: generateMockId('REQ')
    };

    this.requestLog.push(request);

    await this.simulateNetworkDelay();

    if (!this.isOnline) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: 'No network connection available',
          statusCode: 0,
          retryable: true,
          timestamp: Date.now()
        }
      };
    }

    // Validate authentication if required
    if (this.requiresAuth(url) && !this.authToken) {
      return this.generateErrorResponse(request.requestId, 'AUTHENTICATION_ERROR', 401);
    }

    // Simulate validation errors
    const validationErrors = this.validateRequestData(data, url);
    if (validationErrors.length > 0) {
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request data validation failed',
          statusCode: 400,
          retryable: false,
          timestamp: Date.now()
        },
        validationErrors
      };
    }

    // Simulate potential server errors
    if (ENABLE_MOCK_ERRORS && Math.random() < this.failureRate) {
      return this.generateErrorResponse(request.requestId, 'SERVER_ERROR', 500);
    }

    // Generate mock response
    const mockData = this.generateMockResponseData(url, 'POST', { ...options, body: data });

    return {
      success: true,
      data: mockData,
      metadata: {
        requestId: request.requestId,
        timestamp: Date.now(),
        version: 'v1',
        processingTime: Math.random() * 200 + 100
      }
    };
  }

  /**
   * Set authentication token
   */
  setAuthToken(token: string): void {
    this.authToken = token;
  }

  /**
   * Clear authentication token
   */
  clearAuthToken(): void {
    this.authToken = null;
  }

  /**
   * Mock network delay simulation
   */
  private async simulateNetworkDelay(): Promise<void> {
    // Simulate variable network latency based on connection quality
    let delay = this.networkLatency;
    
    if (!this.isOnline) {
      delay = 0; // Immediate failure for offline
    } else {
      // Add random variation
      delay += Math.random() * 100;
    }

    await createMockDelay(delay);
  }

  /**
   * Check if URL requires authentication
   */
  private requiresAuth(url: string): boolean {
    const publicEndpoints = ['/auth/login', '/auth/register', '/health'];
    return !publicEndpoints.some(endpoint => url.includes(endpoint));
  }

  /**
   * Validate request data
   */
  private validateRequestData(data: any, url: string): ValidationError[] {
    const errors: ValidationError[] = [];

    // Mock validation rules based on URL
    if (url.includes('/students') && !data.personalInfo?.firstName) {
      errors.push({
        field: 'personalInfo.firstName',
        code: 'REQUIRED_FIELD' as any,
        message: 'First name is required',
        value: data.personalInfo?.firstName,
        constraint: 'required'
      });
    }

    if (url.includes('/auth/login')) {
      if (!data.email) {
        errors.push({
          field: 'email',
          code: 'REQUIRED_FIELD' as any,
          message: 'Email is required',
          value: data.email,
          constraint: 'required'
        });
      }
      if (!data.password) {
        errors.push({
          field: 'password',
          code: 'REQUIRED_FIELD' as any,
          message: 'Password is required',
          value: data.password,
          constraint: 'required'
        });
      }
    }

    return errors;
  }

  /**
   * Generate mock response data based on URL
   */
  private generateMockResponseData(url: string, method: string, options: any): any {
    if (url.includes('/students')) {
      if (method === 'GET') {
        return {
          students: Array.from({ length: 5 }, () => createMockStudent()),
          pagination: {
            page: 1,
            pageSize: 5,
            totalItems: 25,
            totalPages: 5,
            hasNextPage: true,
            hasPreviousPage: false
          }
        };
      } else if (method === 'POST') {
        return {
          student: createMockStudent(options.body),
          message: 'Student created successfully'
        };
      }
    }

    if (url.includes('/staff')) {
      return {
        staff: [UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER]
          .map(role => createMockAuthUser(role))
      };
    }

    if (url.includes('/auth/login')) {
      const user = createMockAuthUser(UserRole.TEACHER);
      return {
        user,
        token: {
          accessToken: `mock-token-${generateMockId('TOK')}`,
          refreshToken: `mock-refresh-${generateMockId('TOK')}`,
          expiresIn: 3600
        }
      };
    }

    if (url.includes('/sync')) {
      return {
        syncResult: {
          success: true,
          operationsProcessed: Math.floor(Math.random() * 10) + 1,
          conflictsDetected: Math.floor(Math.random() * 3),
          timestamp: Date.now()
        }
      };
    }

    // Default response
    return {
      message: 'Mock API response',
      timestamp: Date.now(),
      requestId: generateMockId('REQ')
    };
  }

  /**
   * Generate error response
   */
  private generateErrorResponse(requestId: string, code: string, statusCode: number): ApiResponse {
    return {
      success: false,
      error: {
        code,
        message: `Mock ${code} for testing`,
        statusCode,
        retryable: statusCode >= 500,
        timestamp: Date.now()
      },
      metadata: {
        requestId,
        timestamp: Date.now(),
        version: 'v1',
        processingTime: Math.random() * 50 + 10
      }
    };
  }

  /**
   * Get request statistics
   */
  getRequestStats(): any {
    const totalRequests = this.requestLog.length;
    const recentRequests = this.requestLog.slice(-100); // Last 100 requests

    return {
      totalRequests,
      recentRequests: recentRequests.length,
      cacheSize: this.responseCache.size,
      authTokenSet: !!this.authToken,
      isOnline: this.isOnline,
      averageLatency: this.networkLatency,
      failureRate: this.failureRate
    };
  }

  /**
   * Clear request cache
   */
  clearCache(): void {
    this.responseCache.clear();
  }

  /**
   * Set network condition for testing
   */
  setNetworkCondition(condition: { online: boolean; latency?: number; failureRate?: number }): void {
    this.isOnline = condition.online;
    if (condition.latency !== undefined) {
      this.networkLatency = condition.latency;
    }
    if (condition.failureRate !== undefined) {
      this.failureRate = condition.failureRate;
    }
  }
}

/**
 * Mock notification service providing realistic multi-channel notification simulation
 * for testing educational communication workflows and delivery tracking scenarios.
 */
export class MockNotificationService {
  private notificationQueue: Notification[] = MOCK_NOTIFICATIONS;
  private deliveryStatus: Map<string, any> = new Map();
  private sentNotifications: any[] = [];
  private isProcessing: boolean = false;
  private channels = {
    email: { available: true, successRate: 0.95, averageDelay: 2000 },
    sms: { available: true, successRate: 0.90, averageDelay: 1000 },
    push: { available: true, successRate: 0.98, averageDelay: 500 },
    in_app: { available: true, successRate: 0.99, averageDelay: 100 }
  };

  constructor() {
    this.startProcessingQueue();
  }

  /**
   * Start background processing of notification queue
   */
  private startProcessingQueue(): void {
    setInterval(async () => {
      if (!this.isProcessing && this.notificationQueue.length > 0) {
        await this.processQueue();
      }
    }, 5000); // Process queue every 5 seconds
  }

  /**
   * Send notification with multi-channel delivery simulation
   */
  async send(notification: Notification): Promise<any> {
    await createMockDelay();

    // Add notification to queue
    notification.notificationId = notification.notificationId || generateMockId('NOT');
    notification.status = NotificationStatus.QUEUED;
    notification.createdAt = Date.now();
    notification.updatedAt = Date.now();
    notification.syncStatus = 'pending' as SyncStatus;

    this.notificationQueue.push(notification);

    // Initialize delivery tracking
    this.deliveryStatus.set(notification.notificationId, {
      notificationId: notification.notificationId,
      status: NotificationStatus.QUEUED,
      deliveryAttempts: [],
      recipientResults: notification.recipients.map(recipient => ({
        recipientId: recipient.recipientId,
        status: DeliveryStatus.PENDING,
        deliveredAt: null,
        error: null
      })),
      createdAt: Date.now(),
      lastUpdated: Date.now()
    });

    // Process high-priority notifications immediately
    if (notification.priority === NotificationPriority.EMERGENCY || 
        notification.priority === NotificationPriority.CRITICAL) {
      setTimeout(() => this.processNotification(notification), 100);
    }

    return {
      success: true,
      notificationId: notification.notificationId,
      status: NotificationStatus.QUEUED,
      recipientCount: notification.recipients.length,
      estimatedDelivery: this.estimateDeliveryTime(notification)
    };
  }

  /**
   * Send batch notifications
   */
  async sendBatch(notifications: Notification[]): Promise<any> {
    await createMockDelay(notifications.length * 10);

    const results = [];
    const totalRecipients = notifications.reduce((sum, n) => sum + n.recipients.length, 0);

    for (const notification of notifications) {
      try {
        const result = await this.send(notification);
        results.push(result);
      } catch (error) {
        results.push({
          success: false,
          notificationId: notification.notificationId,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    return {
      success: true,
      batchId: generateMockId('BCH'),
      totalNotifications: notifications.length,
      totalRecipients,
      results,
      successfulNotifications: results.filter(r => r.success).length,
      failedNotifications: results.filter(r => !r.success).length
    };
  }

  /**
   * Get notification delivery status
   */
  async getStatus(notificationId: string): Promise<any> {
    await createMockDelay(50);

    const status = this.deliveryStatus.get(notificationId);
    if (!status) {
      return null;
    }

    return {
      ...status,
      deliveryRate: this.calculateDeliveryRate(status.recipientResults),
      averageDeliveryTime: this.calculateAverageDeliveryTime(status.recipientResults)
    };
  }

  /**
   * Process notification queue
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.notificationQueue.length === 0) {
      return;
    }

    this.isProcessing = true;

    try {
      // Sort by priority and creation time
      this.notificationQueue.sort((a, b) => {
        const priorityOrder = {
          [NotificationPriority.EMERGENCY]: 0,
          [NotificationPriority.CRITICAL]: 1,
          [NotificationPriority.HIGH]: 2,
          [NotificationPriority.NORMAL]: 3,
          [NotificationPriority.LOW]: 4
        };

        const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
        if (priorityDiff !== 0) return priorityDiff;

        return a.createdAt - b.createdAt;
      });

      // Process up to 10 notifications at a time
      const batch = this.notificationQueue.splice(0, Math.min(10, this.notificationQueue.length));

      for (const notification of batch) {
        await this.processNotification(notification);
      }

    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process individual notification
   */
  private async processNotification(notification: Notification): Promise<void> {
    const status = this.deliveryStatus.get(notification.notificationId);
    if (!status) return;

    status.status = NotificationStatus.SENDING;
    status.lastUpdated = Date.now();

    try {
      // Process each recipient
      for (const recipient of notification.recipients) {
        const recipientResult = status.recipientResults.find(
          (r: any) => r.recipientId === recipient.recipientId
        );

        if (!recipientResult) continue;

        recipientResult.status = DeliveryStatus.SENT;

        // Simulate channel-specific delivery
        const channelInfo = this.channels[notification.channel as keyof typeof this.channels];
        await createMockDelay(channelInfo.averageDelay);

        // Simulate delivery success/failure
        const deliverySuccess = Math.random() < channelInfo.successRate;

        if (deliverySuccess) {
          recipientResult.status = DeliveryStatus.DELIVERED;
          recipientResult.deliveredAt = Date.now();

          // Simulate read status (30% chance within 1 hour)
          if (Math.random() < 0.3) {
            setTimeout(() => {
              recipientResult.status = DeliveryStatus.READ;
              recipientResult.readAt = Date.now();
            }, Math.random() * 60 * 60 * 1000);
          }
        } else {
          recipientResult.status = DeliveryStatus.FAILED;
          recipientResult.error = this.generateDeliveryError(notification.channel);
        }
      }

      // Update overall notification status
      const allDelivered = status.recipientResults.every(
        (r: any) => r.status === DeliveryStatus.DELIVERED || r.status === DeliveryStatus.READ
      );
      const anyFailed = status.recipientResults.some(
        (r: any) => r.status === DeliveryStatus.FAILED
      );

      if (allDelivered) {
        status.status = NotificationStatus.DELIVERED;
      } else if (anyFailed) {
        status.status = NotificationStatus.FAILED;
      } else {
        status.status = NotificationStatus.SENT;
      }

      // Add to sent notifications history
      this.sentNotifications.push({
        notificationId: notification.notificationId,
        type: notification.type,
        priority: notification.priority,
        channel: notification.channel,
        recipientCount: notification.recipients.length,
        deliveryStatus: status.status,
        processedAt: Date.now()
      });

      // FERPA/COPPA compliance logging
      if (this.requiresComplianceLogging(notification)) {
        this.createComplianceLog(notification, status);
      }

    } catch (error) {
      status.status = NotificationStatus.FAILED;
      status.error = error instanceof Error ? error.message : 'Unknown processing error';
    }

    status.lastUpdated = Date.now();
  }

  /**
   * Generate delivery error message
   */
  private generateDeliveryError(channel: NotificationChannel): string {
    const errors = {
      [NotificationChannel.EMAIL]: [
        'Invalid email address',
        'Mailbox full',
        'Email server error',
        'Spam filter blocked'
      ],
      [NotificationChannel.SMS]: [
        'Invalid phone number',
        'SMS service error',
        'Message blocked by carrier',
        'Recipient opted out'
      ],
      [NotificationChannel.PUSH]: [
        'Push subscription expired',
        'Device offline',
        'Push service error',
        'Permission denied'
      ],
      [NotificationChannel.IN_APP]: [
        'User not logged in',
        'App not installed',
        'Notification permission denied'
      ]
    };

    const channelErrors = errors[channel] || ['Delivery failed'];
    return channelErrors[Math.floor(Math.random() * channelErrors.length)];
  }

  /**
   * Estimate delivery time based on channel and priority
   */
  private estimateDeliveryTime(notification: Notification): number {
    const baseDelay = this.channels[notification.channel as keyof typeof this.channels].averageDelay;
    const priorityMultiplier = {
      [NotificationPriority.EMERGENCY]: 0.1,
      [NotificationPriority.CRITICAL]: 0.3,
      [NotificationPriority.HIGH]: 0.6,
      [NotificationPriority.NORMAL]: 1.0,
      [NotificationPriority.LOW]: 2.0
    };

    return Date.now() + baseDelay * priorityMultiplier[notification.priority];
  }

  /**
   * Calculate delivery rate for recipients
   */
  private calculateDeliveryRate(recipientResults: any[]): number {
    if (recipientResults.length === 0) return 0;
    
    const delivered = recipientResults.filter(
      r => r.status === DeliveryStatus.DELIVERED || r.status === DeliveryStatus.READ
    ).length;
    
    return Math.round((delivered / recipientResults.length) * 100);
  }

  /**
   * Calculate average delivery time
   */
  private calculateAverageDeliveryTime(recipientResults: any[]): number | null {
    const deliveredResults = recipientResults.filter(r => r.deliveredAt);
    if (deliveredResults.length === 0) return null;

    const totalTime = deliveredResults.reduce((sum, r) => sum + (r.deliveredAt - r.sentAt), 0);
    return Math.round(totalTime / deliveredResults.length);
  }

  /**
   * Check if notification requires compliance logging
   */
  private requiresComplianceLogging(notification: Notification): boolean {
    return notification.compliance?.ferpaCompliant || 
           notification.compliance?.coppaCompliant ||
           notification.educationalContext.schoolId !== null;
  }

  /**
   * Create compliance log entry
   */
  private createComplianceLog(notification: Notification, status: any): void {
    const complianceLog = {
      id: generateMockId('CMP'),
      notificationId: notification.notificationId,
      type: 'NOTIFICATION_DELIVERY',
      timestamp: Date.now(),
      schoolId: notification.educationalContext.schoolId,
      complianceType: [
        ...(notification.compliance?.ferpaCompliant ? ['FERPA'] : []),
        ...(notification.compliance?.coppaCompliant ? ['COPPA'] : [])
      ],
      details: {
        recipientCount: notification.recipients.length,
        deliveryStatus: status.status,
        channel: notification.channel,
        dataClassification: notification.compliance?.dataClassification
      },
      auditTrail: notification.compliance?.auditTrail
    };

    MOCK_COMPLIANCE_VIOLATIONS.push(complianceLog);
  }

  /**
   * Get notification statistics
   */
  getStats(): any {
    return {
      queueSize: this.notificationQueue.length,
      totalSent: this.sentNotifications.length,
      isProcessing: this.isProcessing,
      channelStats: Object.entries(this.channels).map(([channel, info]) => ({
        channel,
        available: info.available,
        successRate: info.successRate,
        averageDelay: info.averageDelay,
        sentCount: this.sentNotifications.filter(n => n.channel === channel).length
      })),
      recentDeliveries: this.sentNotifications
        .slice(-10)
        .map(n => ({
          notificationId: n.notificationId,
          type: n.type,
          status: n.deliveryStatus,
          processedAt: n.processedAt
        }))
    };
  }
}

/**
 * Mock photo service providing realistic photo management simulation for testing
 * educational photo operations, compliance validation, and file handling workflows.
 */
export class MockPhotoService {
  private photoStorage: Map<string, Blob> = MOCK_PHOTOS;
  private photoMetadata: Map<string, any> = new Map();
  private thumbnails: Map<string, Blob> = new Map();
  private uploadQueue: any[] = [];
  private maxFileSize = 10 * 1024 * 1024; // 10MB
  private allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  private thumbnailSizes = [150, 300, 600]; // pixels

  constructor() {
    this.initializeSamplePhotos();
  }

  /**
   * Initialize with sample photo data
   */
  private initializeSamplePhotos(): void {
    // Create mock photo blobs for testing
    for (let i = 0; i < 3; i++) {
      const photoId = generateMockId('PHO');
      const mockBlob = new Blob(['mock-photo-data'], { type: 'image/jpeg' });
      
      this.photoStorage.set(photoId, mockBlob);
      this.photoMetadata.set(photoId, {
        photoId,
        fileName: `mock-photo-${i}.jpg`,
        originalName: `Student Photo ${i}.jpg`,
        size: mockBlob.size,
        mimeType: 'image/jpeg',
        uploadedAt: Date.now() - (i * 24 * 60 * 60 * 1000),
        uploadedBy: MOCK_AUTH_STATE.currentUser?.id || 'system',
        associatedEntity: {
          type: 'student',
          id: generateMockId('STU')
        },
        ferpaProtected: true,
        coppaRelevant: true,
        accessLevel: 'RESTRICTED',
        tags: ['student-photo', 'profile'],
        dimensions: { width: 800, height: 600 },
        isActive: true
      });
    }
  }

  /**
   * Mock photo upload with processing and compliance validation
   */
  async upload(file: File, options: any = {}): Promise<any> {
    await createMockDelay(200);

    // Validate file
    const validation = this.validateFile(file);
    if (!validation.isValid) {
      return {
        success: false,
        error: validation.error,
        violations: validation.violations
      };
    }

    const photoId = generateMockId('PHO');
    const uploadId = generateMockId('UPL');

    try {
      // Simulate upload processing
      await this.processUpload(file, photoId, options);

      // Store metadata
      const metadata = {
        photoId,
        fileName: `${photoId}.${file.name.split('.').pop()}`,
        originalName: file.name,
        size: file.size,
        mimeType: file.type,
        uploadedAt: Date.now(),
        uploadedBy: MOCK_AUTH_STATE.currentUser?.id || 'system',
        associatedEntity: options.associatedEntity || null,
        ferpaProtected: options.ferpaProtected || false,
        coppaRelevant: options.coppaRelevant || false,
        accessLevel: options.accessLevel || 'GENERAL',
        tags: options.tags || [],
        dimensions: await this.extractDimensions(file),
        isActive: true,
        processingStatus: 'completed',
        thumbnailUrls: this.thumbnailSizes.map(size => `${photoId}_thumb_${size}.jpg`),
        uploadOptions: options
      };

      this.photoMetadata.set(photoId, metadata);

      // FERPA/COPPA compliance checking
      if (metadata.ferpaProtected || metadata.coppaRelevant) {
        const complianceResult = await this.validateCompliance(metadata);
        if (!complianceResult.compliant) {
          // Log compliance issue but don't fail upload
          this.logComplianceIssue(photoId, complianceResult);
        }
      }

      return {
        success: true,
        photoId,
        uploadId,
        metadata,
        thumbnailUrls: metadata.thumbnailUrls,
        accessUrl: this.generateAccessUrl(photoId),
        complianceStatus: metadata.ferpaProtected || metadata.coppaRelevant ? 
          'compliance_checked' : 'not_applicable'
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload processing failed',
        photoId: null
      };
    }
  }

  /**
   * Mock photo download with access control
   */
  async download(photoId: string, options: any = {}): Promise<any> {
    await createMockDelay(100);

    const metadata = this.photoMetadata.get(photoId);
    if (!metadata) {
      return {
        success: false,
        error: 'Photo not found'
      };
    }

    // Check access permissions
    const accessCheck = await this.checkAccess(metadata, options.userId);
    if (!accessCheck.allowed) {
      return {
        success: false,
        error: 'Access denied',
        reason: accessCheck.reason
      };
    }

    // Get photo blob
    const photoBlob = this.photoStorage.get(photoId);
    if (!photoBlob) {
      return {
        success: false,
        error: 'Photo data not found'
      };
    }

    // Log access for audit trail
    this.logPhotoAccess(photoId, options.userId, 'download');

    // Return photo data
    return {
      success: true,
      photoId,
      blob: photoBlob,
      metadata,
      downloadUrl: this.generateDownloadUrl(photoId),
      expiresAt: Date.now() + 60 * 60 * 1000 // 1 hour expiry
    };
  }

  /**
   * Mock photo deletion with compliance validation
   */
  async delete(photoId: string, options: any = {}): Promise<boolean> {
    await createMockDelay(50);

    const metadata = this.photoMetadata.get(photoId);
    if (!metadata) {
      return false;
    }

    // Check deletion permissions
    const deletionCheck = await this.checkDeletionPermissions(metadata, options.userId);
    if (!deletionCheck.allowed) {
      throw new Error(`Cannot delete photo: ${deletionCheck.reason}`);
    }

    // Check retention policies
    const retentionCheck = this.checkRetentionPolicies(metadata);
    if (!retentionCheck.canDelete) {
      throw new Error(`Cannot delete photo due to retention policy: ${retentionCheck.reason}`);
    }

    // Delete photo data
    this.photoStorage.delete(photoId);
    
    // Delete thumbnails
    this.thumbnailSizes.forEach(size => {
      const thumbnailKey = `${photoId}_thumb_${size}`;
      this.thumbnails.delete(thumbnailKey);
    });

    // Mark metadata as deleted (soft delete for audit trail)
    metadata.isDeleted = true;
    metadata.deletedAt = Date.now();
    metadata.deletedBy = options.userId || MOCK_AUTH_STATE.currentUser?.id || 'system';
    metadata.deletionReason = options.reason || 'User requested';

    // Log deletion for audit
    this.logPhotoDeletion(photoId, options.userId, options.reason);

    return true;
  }

  /**
   * Validate uploaded file
   */
  private validateFile(file: File): { isValid: boolean; error?: string; violations?: any[] } {
    const violations = [];

    // Check file size
    if (file.size > this.maxFileSize) {
      violations.push({
        type: 'FILE_SIZE',
        message: `File size exceeds maximum limit of ${this.maxFileSize / 1024 / 1024}MB`,
        limit: this.maxFileSize,
        actual: file.size
      });
    }

    // Check file type
    if (!this.allowedTypes.includes(file.type)) {
      violations.push({
        type: 'FILE_TYPE',
        message: `File type ${file.type} is not allowed`,
        allowedTypes: this.allowedTypes,
        actualType: file.type
      });
    }

    // Check file name
    if (!/^[\w\-. ]+$/.test(file.name)) {
      violations.push({
        type: 'FILE_NAME',
        message: 'File name contains invalid characters',
        fileName: file.name
      });
    }

    return {
      isValid: violations.length === 0,
      error: violations.length > 0 ? violations[0].message : undefined,
      violations: violations.length > 0 ? violations : undefined
    };
  }

  /**
   * Process photo upload (compression, thumbnail generation)
   */
  private async processUpload(file: File, photoId: string, options: any): Promise<void> {
    await createMockDelay(300); // Simulate processing time

    // Simulate image compression and optimization
    const processedBlob = new Blob([await file.arrayBuffer()], { type: file.type });
    this.photoStorage.set(photoId, processedBlob);

    // Generate thumbnails
    for (const size of this.thumbnailSizes) {
      await this.generateThumbnail(file, photoId, size);
    }
  }

  /**
   * Generate thumbnail
   */
  private async generateThumbnail(file: File, photoId: string, size: number): Promise<void> {
    await createMockDelay(100);

    // Mock thumbnail generation
    const thumbnailBlob = new Blob(['mock-thumbnail-data'], { type: 'image/jpeg' });
    const thumbnailKey = `${photoId}_thumb_${size}`;
    this.thumbnails.set(thumbnailKey, thumbnailBlob);
  }

  /**
   * Extract image dimensions
   */
  private async extractDimensions(file: File): Promise<{ width: number; height: number }> {
    // Mock dimension extraction
    return {
      width: 800 + Math.floor(Math.random() * 400),
      height: 600 + Math.floor(Math.random() * 400)
    };
  }

  /**
   * Validate FERPA/COPPA compliance
   */
  private async validateCompliance(metadata: any): Promise<{ compliant: boolean; issues?: any[] }> {
    await createMockDelay(100);

    const issues = [];

    // Check FERPA compliance
    if (metadata.ferpaProtected) {
      if (!metadata.associatedEntity || metadata.associatedEntity.type !== 'student') {
        issues.push({
          type: 'FERPA',
          message: 'FERPA-protected photo must be associated with a student',
          severity: 'HIGH'
        });
      }

      if (metadata.accessLevel !== 'RESTRICTED') {
        issues.push({
          type: 'FERPA',
          message: 'FERPA-protected photos should have RESTRICTED access level',
          severity: 'MEDIUM'
        });
      }
    }

    // Check COPPA compliance
    if (metadata.coppaRelevant) {
      // Mock: Check if associated student is under 13
      const isUnder13 = Math.random() < 0.3; // 30% chance for testing
      if (isUnder13 && !metadata.parentalConsent) {
        issues.push({
          type: 'COPPA',
          message: 'COPPA requires parental consent for photos of children under 13',
          severity: 'CRITICAL'
        });
      }
    }

    return {
      compliant: issues.length === 0,
      issues: issues.length > 0 ? issues : undefined
    };
  }

  /**
   * Check photo access permissions
   */
  private async checkAccess(metadata: any, userId?: string): Promise<{ allowed: boolean; reason?: string }> {
    await createMockDelay(50);

    const currentUser = MOCK_AUTH_STATE.currentUser;
    if (!currentUser && !userId) {
      return { allowed: false, reason: 'Authentication required' };
    }

    // Check access level restrictions
    if (metadata.accessLevel === 'RESTRICTED') {
      // Only allow access to authorized users
      const authorizedRoles = [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL];
      if (currentUser && !authorizedRoles.includes(currentUser.role)) {
        return { allowed: false, reason: 'Insufficient permissions for restricted content' };
      }
    }

    // Check FERPA restrictions
    if (metadata.ferpaProtected) {
      const hasEducationalNeed = await this.checkEducationalNeed(metadata, userId || currentUser?.id);
      if (!hasEducationalNeed) {
        return { allowed: false, reason: 'FERPA: No legitimate educational interest' };
      }
    }

    return { allowed: true };
  }

  /**
   * Check deletion permissions
   */
  private async checkDeletionPermissions(metadata: any, userId?: string): Promise<{ allowed: boolean; reason?: string }> {
    await createMockDelay(50);

    const currentUser = MOCK_AUTH_STATE.currentUser;
    if (!currentUser && !userId) {
      return { allowed: false, reason: 'Authentication required' };
    }

    // Only allow deletion by uploader or administrators
    if (metadata.uploadedBy !== (userId || currentUser?.id)) {
      const authorizedRoles = [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL];
      if (currentUser && !authorizedRoles.includes(currentUser.role)) {
        return { allowed: false, reason: 'Only the uploader or administrators can delete photos' };
      }
    }

    return { allowed: true };
  }

  /**
   * Check educational need for FERPA compliance
   */
  private async checkEducationalNeed(metadata: any, userId?: string): Promise<boolean> {
    // Mock: Check if user has legitimate educational interest
    // In real implementation, this would check role, assignments, etc.
    const currentUser = MOCK_AUTH_STATE.currentUser;
    if (!currentUser) return false;

    const educationalRoles = [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.TEACHER];
    return educationalRoles.includes(currentUser.role);
  }

  /**
   * Check retention policies
   */
  private checkRetentionPolicies(metadata: any): { canDelete: boolean; reason?: string } {
    // Mock retention policy checks
    const age = Date.now() - metadata.uploadedAt;
    const retentionPeriod = 7 * 365 * 24 * 60 * 60 * 1000; // 7 years

    if (metadata.ferpaProtected && age < retentionPeriod) {
      return { 
        canDelete: false, 
        reason: 'FERPA-protected photos must be retained for 7 years' 
      };
    }

    return { canDelete: true };
  }

  /**
   * Generate secure access URL
   */
  private generateAccessUrl(photoId: string): string {
    const token = `access-${generateMockId('TOK')}`;
    return `/api/photos/${photoId}/access?token=${token}&expires=${Date.now() + 3600000}`;
  }

  /**
   * Generate secure download URL
   */
  private generateDownloadUrl(photoId: string): string {
    const token = `download-${generateMockId('TOK')}`;
    return `/api/photos/${photoId}/download?token=${token}&expires=${Date.now() + 3600000}`;
  }

  /**
   * Log photo access for audit trail
   */
  private logPhotoAccess(photoId: string, userId?: string, action = 'view'): void {
    const logEntry = {
      id: generateMockId('LOG'),
      photoId,
      action,
      userId: userId || MOCK_AUTH_STATE.currentUser?.id || 'system',
      timestamp: Date.now(),
      ipAddress: '192.168.1.100',
      userAgent: 'Mock User Agent',
      sessionId: MOCK_AUTH_STATE.currentSession?.id || 'mock-session'
    };

    // In real implementation, this would be stored in audit database
    console.log('Photo access logged:', logEntry);
  }

  /**
   * Log photo deletion for audit trail
   */
  private logPhotoDeletion(photoId: string, userId?: string, reason?: string): void {
    const logEntry = {
      id: generateMockId('LOG'),
      photoId,
      action: 'delete',
      userId: userId || MOCK_AUTH_STATE.currentUser?.id || 'system',
      reason: reason || 'User requested',
      timestamp: Date.now(),
      ipAddress: '192.168.1.100',
      userAgent: 'Mock User Agent',
      sessionId: MOCK_AUTH_STATE.currentSession?.id || 'mock-session'
    };

    console.log('Photo deletion logged:', logEntry);
  }

  /**
   * Log compliance issue
   */
  private logComplianceIssue(photoId: string, complianceResult: any): void {
    const violation = createMockComplianceViolation('PHOTO_COMPLIANCE', {
      photoId,
      issues: complianceResult.issues,
      timestamp: Date.now()
    });

    console.log('Photo compliance issue logged:', violation);
  }

  /**
   * Get photo service statistics
   */
  getStats(): any {
    return {
      totalPhotos: this.photoStorage.size,
      totalMetadata: this.photoMetadata.size,
      totalThumbnails: this.thumbnails.size,
      queueSize: this.uploadQueue.length,
      storageUsed: Array.from(this.photoStorage.values()).reduce((sum, blob) => sum + blob.size, 0),
      averageFileSize: this.photoStorage.size > 0 ? 
        Array.from(this.photoStorage.values()).reduce((sum, blob) => sum + blob.size, 0) / this.photoStorage.size : 0,
      recentUploads: Array.from(this.photoMetadata.values())
        .sort((a, b) => b.uploadedAt - a.uploadedAt)
        .slice(0, 10)
        .map(m => ({
          photoId: m.photoId,
          fileName: m.fileName,
          size: m.size,
          uploadedAt: m.uploadedAt,
          ferpaProtected: m.ferpaProtected
        }))
    };
  }

  /**
   * Search photos by criteria
   */
  async searchPhotos(criteria: any): Promise<any[]> {
    await createMockDelay(100);

    let results = Array.from(this.photoMetadata.values()).filter(m => !m.isDeleted);

    // Apply filters
    if (criteria.associatedEntityType) {
      results = results.filter(m => m.associatedEntity?.type === criteria.associatedEntityType);
    }

    if (criteria.ferpaProtected !== undefined) {
      results = results.filter(m => m.ferpaProtected === criteria.ferpaProtected);
    }

    if (criteria.uploadedBy) {
      results = results.filter(m => m.uploadedBy === criteria.uploadedBy);
    }

    if (criteria.tags && criteria.tags.length > 0) {
      results = results.filter(m => 
        criteria.tags.some((tag: string) => m.tags.includes(tag))
      );
    }

    if (criteria.dateRange) {
      results = results.filter(m => 
        m.uploadedAt >= criteria.dateRange.start && 
        m.uploadedAt <= criteria.dateRange.end
      );
    }

    // Sort results
    if (criteria.sortBy) {
      results.sort((a, b) => {
        const direction = criteria.sortOrder === 'desc' ? -1 : 1;
        return (a[criteria.sortBy] - b[criteria.sortBy]) * direction;
      });
    }

    // Apply pagination
    const limit = criteria.limit || 20;
    const offset = criteria.offset || 0;
    const paginatedResults = results.slice(offset, offset + limit);

    return paginatedResults.map(metadata => ({
      ...metadata,
      accessUrl: this.generateAccessUrl(metadata.photoId),
      thumbnailUrls: metadata.thumbnailUrls
    }));
  }
}

// Export all mock services and utilities
export {
  MockAuthService,
  MockIndexedDBService,
  MockSyncEngine,
  MockApiClient,
  MockNotificationService,
  MockPhotoService
};

// Export mock data and state for testing access
export const MockData = {
  users: MOCK_USERS,
  students: MOCK_STUDENTS,
  staff: MOCK_STAFF,
  syncQueue: MOCK_SYNC_QUEUE,
  notifications: MOCK_NOTIFICATIONS,
  photos: MOCK_PHOTOS,
  authState: MOCK_AUTH_STATE,
  syncStatus: MOCK_SYNC_STATUS,
  complianceViolations: MOCK_COMPLIANCE_VIOLATIONS
};

// Export configuration and utilities
export const MockConfig = {
  DELAY_MS: MOCK_DELAY_MS,
  NETWORK_STATUS: MOCK_NETWORK_STATUS,
  ENABLE_ERRORS: ENABLE_MOCK_ERRORS,
  MAX_RETRIES: MAX_RETRY_ATTEMPTS,
  SESSION_TIMEOUT: MOCK_SESSION_TIMEOUT
};

// Default export for convenience
export default {
  MockAuthService,
  MockIndexedDBService,
  MockSyncEngine,
  MockApiClient,
  MockNotificationService,
  MockPhotoService,
  createMockDelay,
  generateMockId,
  createMockStudent,
  createMockAuthUser,
  simulateNetworkCondition,
  createMockComplianceViolation,
  MockData,
  MockConfig
};