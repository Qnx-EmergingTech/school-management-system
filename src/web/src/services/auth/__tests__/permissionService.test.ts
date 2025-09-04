import {
  PermissionService,
  checkPermission,
  checkMultiplePermissions,
  evaluateRoleHierarchy,
  validateConstraints,
  checkEducationalCompliance,
  PermissionCache
} from '../permissionService';
import {
  AuthUser,
  Permission,
  UserRole,
  PermissionAction,
  PermissionConstraint,
  ConstraintType,
  AuditLog
} from '../../types/auth';
import {
  setupTestFramework,
  teardownTestFramework,
  createTestUser,
  setupOfflineFirstTesting,
  setupComplianceTesting
} from '../../__tests__/setup/testSetup';
import { mockStudentData } from '../../__tests__/fixtures/studentData';
import { mockBrowserStorage } from '../../__tests__/mocks/browserMocks';
import { PERMISSIONS } from '../../constants/permissions';
import { ROLE_PERMISSIONS_MAP } from '../../constants/roles';

// Jest Testing Framework v29.7.0 - Comprehensive testing framework with mocking and assertion capabilities
import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  beforeAll,
  afterAll,
  jest
} from '@jest/globals';

// Global test configuration constants
const TEST_SCHOOL_ID = 'TEST_SCHOOL_001';
const TEST_ACADEMIC_YEAR = '2024-2025';
const PERMISSION_TEST_TIMEOUT = 30000;
const MOCK_PERMISSIONS_CACHE_TTL = 300000;
const TEST_CONSTRAINT_VALUES = {
  schoolScope: 'TEST_SCHOOL_001',
  classIds: ['CLASS_001', 'CLASS_002'],
  gradeLevel: '5',
  timeWindow: { start: '08:00', end: '15:00' }
};
const EDUCATIONAL_COMPLIANCE_CONFIG = {
  ferpaEnabled: true,
  coppaEnabled: true,
  auditingEnabled: true,
  encryptionEnabled: true
};
const OFFLINE_PERMISSION_SCENARIOS = {
  shortOffline: 3600000,    // 1 hour
  mediumOffline: 86400000,  // 24 hours
  longOffline: 2592000000   // 30 days
};

/**
 * Utility function to create mock AuthUser objects with educational roles
 * and realistic permission sets for comprehensive testing scenarios
 */
function createMockPermissionUser(
  role: UserRole,
  schoolId: string,
  overrides: Partial<AuthUser> = {}
): AuthUser {
  const baseUser: AuthUser = {
    id: `USER_${role}_${Date.now()}`,
    username: `${role.toLowerCase()}@${schoolId.toLowerCase()}.edu`,
    email: `${role.toLowerCase()}@${schoolId.toLowerCase()}.edu`,
    role,
    permissions: ROLE_PERMISSIONS_MAP[role] || [],
    schoolId,
    department: role === UserRole.SUPPLY_OFFICER ? 'Operations' : 'Academic',
    isActive: true,
    lastLogin: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides
  };

  return baseUser;
}

/**
 * Factory function to create test Permission objects with educational constraints
 * and compliance settings for comprehensive testing scenarios
 */
function createTestPermission(
  resource: string,
  action: PermissionAction,
  constraints: PermissionConstraint[] = []
): Permission {
  return {
    id: `PERM_${resource}_${action}_${Date.now()}`,
    resource,
    action,
    constraints,
    description: `Permission to ${action} ${resource}`,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

/**
 * Utility to simulate offline permission scenarios with various durations
 * and sync conflict generation for comprehensive offline testing
 */
async function simulateOfflinePermissionScenario(
  duration: number,
  generateConflicts: boolean = false
): Promise<{ conflicts: any[], syncStatus: string }> {
  // Simulate network disconnection
  Object.defineProperty(navigator, 'onLine', { value: false, writable: true });
  
  // Store timestamp for offline duration calculation
  const offlineStart = Date.now();
  
  // Simulate offline operations
  await new Promise(resolve => setTimeout(resolve, Math.min(duration, 100)));
  
  // Generate conflicts if requested
  const conflicts = generateConflicts ? [
    { type: 'permission_update', entity: 'student_access', resolution: 'pending' }
  ] : [];
  
  // Simulate network restoration
  Object.defineProperty(navigator, 'onLine', { value: true, writable: true });
  
  return {
    conflicts,
    syncStatus: conflicts.length > 0 ? 'conflicts_detected' : 'synced'
  };
}

/**
 * Utility to validate audit log entries for FERPA/COPPA compliance
 * and educational requirements with comprehensive validation rules
 */
function validateAuditCompliance(
  auditLog: AuditLog,
  complianceType: 'FERPA' | 'COPPA' | 'GENERAL' = 'GENERAL'
): boolean {
  const requiredFields = ['userId', 'action', 'timestamp', 'resource'];
  const hasRequiredFields = requiredFields.every(field => auditLog[field]);
  
  if (!hasRequiredFields) return false;
  
  // FERPA-specific validation
  if (complianceType === 'FERPA' && auditLog.resource?.includes('student')) {
    return Boolean(auditLog.educationalInterest && auditLog.consentStatus);
  }
  
  // COPPA-specific validation for users under 13
  if (complianceType === 'COPPA' && auditLog.studentAge && auditLog.studentAge < 13) {
    return Boolean(auditLog.parentalConsent);
  }
  
  return true;
}

/**
 * Utility to create realistic educational constraints for permission testing
 * scenarios including school scope, class assignments, and time windows
 */
function createEducationalConstraints(
  constraintType: ConstraintType,
  educationalContext: Record<string, any> = {}
): PermissionConstraint[] {
  const baseConstraint: Partial<PermissionConstraint> = {
    id: `CONSTRAINT_${constraintType}_${Date.now()}`,
    type: constraintType,
    operator: 'EQUALS',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  switch (constraintType) {
    case ConstraintType.SCHOOL_SCOPE:
      return [{
        ...baseConstraint,
        type: ConstraintType.SCHOOL_SCOPE,
        value: educationalContext.schoolId || TEST_SCHOOL_ID,
        description: 'Access limited to assigned school'
      } as PermissionConstraint];
    
    case ConstraintType.CLASS_ASSIGNMENT:
      return [{
        ...baseConstraint,
        type: ConstraintType.CLASS_ASSIGNMENT,
        value: educationalContext.classIds || TEST_CONSTRAINT_VALUES.classIds,
        operator: 'IN',
        description: 'Access limited to assigned classes'
      } as PermissionConstraint];
    
    case ConstraintType.TIME_WINDOW:
      return [{
        ...baseConstraint,
        type: ConstraintType.TIME_WINDOW,
        value: educationalContext.timeWindow || TEST_CONSTRAINT_VALUES.timeWindow,
        description: 'Access limited to school hours'
      } as PermissionConstraint];
    
    case ConstraintType.FERPA_LEVEL:
      return [{
        ...baseConstraint,
        type: ConstraintType.FERPA_LEVEL,
        value: educationalContext.ferpaLevel || 'directory_information',
        description: 'FERPA compliance level restriction'
      } as PermissionConstraint];
    
    default:
      return [];
  }
}

/**
 * Comprehensive test suite for PermissionService class covering all permission checking methods,
 * educational compliance, offline capabilities, and caching mechanisms with realistic scenarios
 */
describe('PermissionService Class', () => {
  let permissionService: PermissionService;
  let mockUser: AuthUser;
  let permissionCache: PermissionCache;

  beforeAll(async () => {
    // Initialize test framework with educational RBAC configuration
    await setupTestFramework();
    
    // Set up IndexedDB mocks for offline permission storage
    await setupOfflineFirstTesting();
    
    // Configure FERPA/COPPA compliance testing infrastructure
    await setupComplianceTesting();
  });

  beforeEach(async () => {
    // Initialize PermissionService with educational configuration
    permissionService = new PermissionService({
      cacheConfig: {
        ttl: MOCK_PERMISSIONS_CACHE_TTL,
        maxSize: 1000,
        encryptionEnabled: EDUCATIONAL_COMPLIANCE_CONFIG.encryptionEnabled
      },
      complianceConfig: EDUCATIONAL_COMPLIANCE_CONFIG,
      offlineConfig: {
        maxOfflineDays: 30,
        syncRetryAttempts: 3,
        conflictResolutionStrategy: 'server_wins'
      }
    });

    // Create test user with specific role and permissions
    mockUser = createMockPermissionUser(UserRole.TEACHER, TEST_SCHOOL_ID);
    
    // Initialize permission cache
    permissionCache = new PermissionCache({
      ttl: MOCK_PERMISSIONS_CACHE_TTL,
      encryptionEnabled: true
    });

    // Set up browser storage mocks
    mockBrowserStorage.setItem('auth_user', JSON.stringify(mockUser));
  });

  afterEach(async () => {
    // Clear permission cache and reset mocks
    await permissionCache.invalidate();
    jest.clearAllMocks();
    mockBrowserStorage.clear();
  });

  afterAll(async () => {
    await teardownTestFramework();
  });

  describe('PermissionService Initialization', () => {
    it('should initialize PermissionService with educational configuration', async () => {
      // Test PermissionService constructor with comprehensive educational PWA configuration
      const service = new PermissionService({
        cacheConfig: {
          ttl: MOCK_PERMISSIONS_CACHE_TTL,
          maxSize: 1000,
          encryptionEnabled: true
        },
        complianceConfig: EDUCATIONAL_COMPLIANCE_CONFIG,
        offlineConfig: {
          maxOfflineDays: 30,
          syncRetryAttempts: 3
        }
      });

      // Verify initialization of permission cache with TTL and encryption
      expect(service).toBeInstanceOf(PermissionService);
      expect(service.cacheConfig.encryptionEnabled).toBe(true);
      expect(service.cacheConfig.ttl).toBe(MOCK_PERMISSIONS_CACHE_TTL);
      
      // Confirm educational role hierarchy configuration
      expect(service.roleHierarchy).toBeDefined();
      expect(Object.keys(service.roleHierarchy)).toContain(UserRole.DISTRICT_ADMIN);
      expect(Object.keys(service.roleHierarchy)).toContain(UserRole.TEACHER);
      
      // Validate FERPA/COPPA compliance logging setup
      expect(service.complianceConfig.ferpaEnabled).toBe(true);
      expect(service.complianceConfig.coppaEnabled).toBe(true);
      
      // Check offline permission evaluation capabilities
      expect(service.offlineConfig.maxOfflineDays).toBe(30);
      
      // Verify constraint evaluation engine initialization
      expect(service.constraintEngine).toBeDefined();
    });

    it('should configure permission cache with educational TTL settings', async () => {
      // Test cache configuration with educational-specific settings
      const cache = new PermissionCache({
        ttl: MOCK_PERMISSIONS_CACHE_TTL,
        maxSize: 500,
        encryptionEnabled: true
      });

      // Verify cache initialization
      expect(cache.config.ttl).toBe(MOCK_PERMISSIONS_CACHE_TTL);
      expect(cache.config.encryptionEnabled).toBe(true);
      
      // Test cache storage and retrieval
      const testPermission = createTestPermission('students', PermissionAction.READ);
      await cache.set('test_permission', testPermission);
      
      const cached = await cache.get('test_permission');
      expect(cached).toEqual(testPermission);
    });
  });

  describe('District Admin Full Access Permissions', () => {
    beforeEach(() => {
      mockUser = createMockPermissionUser(UserRole.DISTRICT_ADMIN, TEST_SCHOOL_ID);
    });

    it('should check permission for district admin with full access', async () => {
      // Test permission checking for district administrator with comprehensive system access
      const hasStudentAccess = await permissionService.hasPermission(
        mockUser,
        createTestPermission('students', PermissionAction.READ)
      );
      
      const hasAdminAccess = await permissionService.hasPermission(
        mockUser,
        createTestPermission('system_config', PermissionAction.UPDATE)
      );
      
      const hasMultiSchoolAccess = await permissionService.hasPermission(
        mockUser,
        createTestPermission('schools', PermissionAction.READ)
      );

      // District admin has access to all educational resources
      expect(hasStudentAccess).toBe(true);
      expect(hasAdminAccess).toBe(true);
      expect(hasMultiSchoolAccess).toBe(true);
      
      // Verify audit logging for admin permission checks
      const auditLogs = await permissionService.getAuditLogs(mockUser.id);
      expect(auditLogs.length).toBeGreaterThan(0);
      expect(auditLogs[0].action).toContain('permission_check');
      expect(validateAuditCompliance(auditLogs[0], 'FERPA')).toBe(true);
    });

    it('should allow policy management and system configuration access', async () => {
      // Test administrative function permissions for district admin
      const policyAccess = await permissionService.hasPermission(
        mockUser,
        createTestPermission('policies', PermissionAction.UPDATE)
      );
      
      const systemConfigAccess = await permissionService.hasPermission(
        mockUser,
        createTestPermission('system_config', PermissionAction.CREATE)
      );
      
      // Administrative functions are accessible
      expect(policyAccess).toBe(true);
      expect(systemConfigAccess).toBe(true);
      
      // Test multi-school oversight capabilities
      const multiSchoolPermissions = await permissionService.hasAllPermissions(
        mockUser,
        [
          createTestPermission('school_001_students', PermissionAction.READ),
          createTestPermission('school_002_students', PermissionAction.READ)
        ]
      );
      
      expect(multiSchoolPermissions).toBe(true);
    });
  });

  describe('Teacher Role Permission Restrictions', () => {
    beforeEach(() => {
      mockUser = createMockPermissionUser(UserRole.TEACHER, TEST_SCHOOL_ID, {
        assignedClasses: ['CLASS_001', 'CLASS_002'],
        subjects: ['Mathematics', 'Science']
      });
    });

    it('should restrict teacher access to assigned classes only', async () => {
      // Test teacher role permission restrictions with FERPA compliance
      const assignedClassAccess = await permissionService.canAccessClass(
        mockUser,
        'CLASS_001'
      );
      
      const unassignedClassAccess = await permissionService.canAccessClass(
        mockUser,
        'CLASS_999'
      );
      
      // Teacher can access only assigned class data
      expect(assignedClassAccess).toBe(true);
      expect(unassignedClassAccess).toBe(false);
      
      // Test constraint enforcement for class assignments
      const classConstraints = createEducationalConstraints(
        ConstraintType.CLASS_ASSIGNMENT,
        { classIds: mockUser.assignedClasses }
      );
      
      const constraintValidation = await validateConstraints(
        mockUser,
        createTestPermission('students', PermissionAction.READ, classConstraints)
      );
      
      expect(constraintValidation.isValid).toBe(true);
      expect(constraintValidation.violatedConstraints).toHaveLength(0);
    });

    it('should provide read-only supply access for classroom supplies', async () => {
      // Test limited supply management permissions for teachers
      const classroomSupplyAccess = await permissionService.hasPermission(
        mockUser,
        createTestPermission('classroom_supplies', PermissionAction.READ)
      );
      
      const supplyAllocationAccess = await permissionService.hasPermission(
        mockUser,
        createTestPermission('supply_allocation', PermissionAction.CREATE)
      );
      
      // Supply access is read-only for classroom supplies
      expect(classroomSupplyAccess).toBe(true);
      expect(supplyAllocationAccess).toBe(false);
      
      // Verify FERPA compliance is maintained for all data access
      const studentDataAccess = await permissionService.canAccessStudent(
        mockUser,
        'STU_001',
        'directory_information'
      );
      
      expect(studentDataAccess).toBe(true);
      
      // Verify audit trail for teacher access
      const auditLogs = await permissionService.getAuditLogs(mockUser.id);
      expect(auditLogs.some(log => 
        validateAuditCompliance(log, 'FERPA') && log.resource === 'students'
      )).toBe(true);
    });
  });

  describe('Permission Caching for Offline Operation', () => {
    it('should handle permission caching for offline operation', async () => {
      // Test permission caching mechanism with encryption and TTL management
      const testPermission = createTestPermission('students', PermissionAction.READ);
      
      // Cache permissions for educational user with encryption
      await permissionCache.set(
        `${mockUser.id}_${testPermission.resource}`,
        testPermission
      );
      
      // Verify encrypted storage in IndexedDB
      const stored = await permissionCache.get(`${mockUser.id}_${testPermission.resource}`);
      expect(stored).toEqual(testPermission);
      
      // Test offline permission retrieval and decryption
      Object.defineProperty(navigator, 'onLine', { value: false, writable: true });
      
      const offlinePermissions = await permissionService.evaluateOfflinePermissions(
        mockUser,
        [testPermission]
      );
      
      // Offline permission retrieval works correctly
      expect(offlinePermissions.results[0].granted).toBe(true);
      expect(offlinePermissions.cacheHit).toBe(true);
      
      // Validate cache TTL and expiration handling
      const cacheMetadata = await permissionCache.getMetadata(`${mockUser.id}_${testPermission.resource}`);
      expect(cacheMetadata.ttl).toBe(MOCK_PERMISSIONS_CACHE_TTL);
      expect(cacheMetadata.expires).toBeInstanceOf(Date);
      
      // Confirm audit logging for cached permission usage
      const auditLogs = await permissionService.getAuditLogs(mockUser.id);
      expect(auditLogs.some(log => log.action.includes('cache_hit'))).toBe(true);
    });

    it('should invalidate cache on role changes', async () => {
      // Test cache invalidation when user role changes
      const originalPermission = createTestPermission('students', PermissionAction.READ);
      await permissionCache.set(`${mockUser.id}_permissions`, [originalPermission]);
      
      // Simulate role change
      const updatedUser = { ...mockUser, role: UserRole.PRINCIPAL };
      
      // Cache invalidation works on role changes
      await permissionService.invalidateUserCache(updatedUser.id);
      
      const cachedPermissions = await permissionCache.get(`${mockUser.id}_permissions`);
      expect(cachedPermissions).toBeNull();
      
      // Verify educational context is preserved in cache
      const newPermissions = await permissionService.getUserPermissions(updatedUser);
      expect(newPermissions.some(p => p.resource === 'school_management')).toBe(true);
    });
  });

  describe('Educational Role Hierarchy Evaluation', () => {
    it('should evaluate role hierarchy with proper inheritance', async () => {
      // Test role hierarchy evaluation with permission inheritance
      const principalUser = createMockPermissionUser(UserRole.PRINCIPAL, TEST_SCHOOL_ID);
      const teacherUser = createMockPermissionUser(UserRole.TEACHER, TEST_SCHOOL_ID);
      
      const hierarchyResult = await evaluateRoleHierarchy(principalUser, teacherUser);
      
      // Higher role permissions are inherited correctly
      expect(hierarchyResult.canOverride).toBe(true);
      expect(hierarchyResult.inheritedPermissions).toContain('student_management');
      
      // Test constraint application across role hierarchy
      const constraints = createEducationalConstraints(ConstraintType.SCHOOL_SCOPE);
      const constraintValidation = await validateConstraints(principalUser, 
        createTestPermission('students', PermissionAction.READ, constraints)
      );
      
      // Role-specific constraints are properly applied
      expect(constraintValidation.isValid).toBe(true);
      
      // Educational context is maintained in inheritance
      expect(hierarchyResult.educationalContext.schoolId).toBe(TEST_SCHOOL_ID);
      
      // Audit trails capture inheritance decisions
      const auditLogs = await permissionService.getAuditLogs(principalUser.id);
      expect(auditLogs.some(log => log.action.includes('hierarchy_evaluation'))).toBe(true);
    });

    it('should enforce separation of duties in educational roles', async () => {
      // Test prevention of conflicting role assignments
      const teacherSupplyOfficer = createMockPermissionUser(
        UserRole.TEACHER, 
        TEST_SCHOOL_ID, 
        { secondaryRoles: ['supply_officer'] }
      );
      
      const separationCheck = await permissionService.validateSeparationOfDuties(teacherSupplyOfficer);
      
      // Conflicting role assignments are prevented
      expect(separationCheck.isValid).toBe(false);
      expect(separationCheck.violations).toContain('teacher_supply_officer_conflict');
      
      // Test emergency access override procedures
      const emergencyOverride = await permissionService.requestEmergencyAccess(
        teacherSupplyOfficer,
        createTestPermission('emergency_supplies', PermissionAction.READ),
        'natural_disaster'
      );
      
      // Emergency access procedures work correctly
      expect(emergencyOverride.granted).toBe(true);
      expect(emergencyOverride.requiresApproval).toBe(true);
      
      // Separation violations are logged and audited
      const auditLogs = await permissionService.getAuditLogs(teacherSupplyOfficer.id);
      expect(auditLogs.some(log => 
        log.action.includes('separation_violation') && 
        validateAuditCompliance(log)
      )).toBe(true);
    });
  });

  describe('Permission Constraint Validation', () => {
    it('should enforce school scope constraints', async () => {
      // Test school scope constraint enforcement with boundary validation
      const teacherUser = createMockPermissionUser(UserRole.TEACHER, TEST_SCHOOL_ID);
      const outsideSchoolUser = createMockPermissionUser(UserRole.TEACHER, 'OTHER_SCHOOL_001');
      
      const schoolConstraints = createEducationalConstraints(
        ConstraintType.SCHOOL_SCOPE,
        { schoolId: TEST_SCHOOL_ID }
      );
      
      const ownSchoolAccess = await validateConstraints(
        teacherUser,
        createTestPermission('students', PermissionAction.READ, schoolConstraints)
      );
      
      const otherSchoolAccess = await validateConstraints(
        outsideSchoolUser,
        createTestPermission('students', PermissionAction.READ, schoolConstraints)
      );
      
      // School scope constraints are properly enforced
      expect(ownSchoolAccess.isValid).toBe(true);
      expect(otherSchoolAccess.isValid).toBe(false);
      
      // Verify district admin maintains cross-school access
      const districtAdmin = createMockPermissionUser(UserRole.DISTRICT_ADMIN, 'DISTRICT_HQ');
      const districtAccess = await validateConstraints(
        districtAdmin,
        createTestPermission('students', PermissionAction.READ, schoolConstraints)
      );
      
      expect(districtAccess.isValid).toBe(true);
      
      // Educational context is preserved in scope checks
      expect(ownSchoolAccess.context.schoolId).toBe(TEST_SCHOOL_ID);
    });

    it('should validate time-based constraints with academic calendar', async () => {
      // Test time-based constraint validation with school hours and holidays
      const timeConstraints = createEducationalConstraints(
        ConstraintType.TIME_WINDOW,
        { 
          timeWindow: { 
            start: '08:00', 
            end: '15:00',
            timezone: 'America/New_York',
            excludeWeekends: true,
            excludeHolidays: true
          }
        }
      );
      
      // Mock current time during school hours
      const mockDate = new Date('2024-03-15T10:00:00.000Z'); // Friday 10 AM
      jest.spyOn(global.Date, 'now').mockReturnValue(mockDate.getTime());
      
      const duringSchoolHours = await validateConstraints(
        mockUser,
        createTestPermission('students', PermissionAction.READ, timeConstraints)
      );
      
      // School hour constraints are properly enforced
      expect(duringSchoolHours.isValid).toBe(true);
      
      // Test outside school hours
      const afterHours = new Date('2024-03-15T18:00:00.000Z'); // Friday 6 PM
      jest.spyOn(global.Date, 'now').mockReturnValue(afterHours.getTime());
      
      const afterSchoolHours = await validateConstraints(
        mockUser,
        createTestPermission('students', PermissionAction.READ, timeConstraints)
      );
      
      expect(afterSchoolHours.isValid).toBe(false);
      expect(afterSchoolHours.violatedConstraints[0].type).toBe(ConstraintType.TIME_WINDOW);
      
      // Test emergency access override
      const emergencyAccess = await permissionService.requestEmergencyAccess(
        mockUser,
        createTestPermission('students', PermissionAction.READ, timeConstraints),
        'student_safety_emergency'
      );
      
      // Emergency access procedures override time constraints
      expect(emergencyAccess.granted).toBe(true);
      expect(emergencyAccess.overrideReason).toBe('student_safety_emergency');
    });

    it('should enforce FERPA-level constraints for sensitive data', async () => {
      // Test FERPA compliance constraint enforcement
      const ferpaConstraints = createEducationalConstraints(
        ConstraintType.FERPA_LEVEL,
        { ferpaLevel: 'educational_records' }
      );
      
      // Test directory information access (allowed)
      const directoryAccess = await checkEducationalCompliance(
        mockUser,
        createTestPermission('student_directory', PermissionAction.READ, ferpaConstraints),
        { dataType: 'directory_information' }
      );
      
      // Test educational record protection
      const educationalRecordAccess = await checkEducationalCompliance(
        mockUser,
        createTestPermission('student_grades', PermissionAction.READ, ferpaConstraints),
        { dataType: 'educational_records', requiresConsent: false }
      );
      
      // FERPA constraints are properly enforced
      expect(directoryAccess.compliant).toBe(true);
      expect(educationalRecordAccess.compliant).toBe(true);
      
      // Test medical information restrictions
      const medicalAccess = await checkEducationalCompliance(
        mockUser,
        createTestPermission('student_medical', PermissionAction.READ, ferpaConstraints),
        { dataType: 'medical_records', requiresConsent: true }
      );
      
      // Medical information access is restricted
      expect(medicalAccess.compliant).toBe(false);
      expect(medicalAccess.violations).toContain('medical_data_unauthorized_access');
      
      // Complete audit trails meet FERPA requirements
      const auditLogs = await permissionService.getAuditLogs(mockUser.id);
      const ferpaLogs = auditLogs.filter(log => validateAuditCompliance(log, 'FERPA'));
      expect(ferpaLogs.length).toBeGreaterThan(0);
      expect(ferpaLogs[0].educationalInterest).toBeDefined();
    });
  });

  describe('Offline Permission Evaluation', () => {
    it('should evaluate permissions in offline mode', async () => {
      // Simulate network disconnection for comprehensive offline testing
      const offlineResult = await simulateOfflinePermissionScenario(
        OFFLINE_PERMISSION_SCENARIOS.shortOffline
      );
      
      expect(offlineResult.syncStatus).toBeDefined();
      
      // Test cached permission retrieval and decryption
      const testPermissions = [
        createTestPermission('students', PermissionAction.READ),
        createTestPermission('attendance', PermissionAction.UPDATE)
      ];
      
      // Pre-cache permissions
      for (const permission of testPermissions) {
        await permissionCache.set(`${mockUser.id}_${permission.resource}`, permission);
      }
      
      const offlineEvaluation = await permissionService.evaluateOfflinePermissions(
        mockUser,
        testPermissions
      );
      
      // Offline permission evaluation works correctly
      expect(offlineEvaluation.success).toBe(true);
      expect(offlineEvaluation.results).toHaveLength(2);
      expect(offlineEvaluation.results[0].granted).toBe(true);
      
      // Constraint evaluation works offline
      const constrainedPermission = createTestPermission(
        'students',
        PermissionAction.READ,
        createEducationalConstraints(ConstraintType.SCHOOL_SCOPE)
      );
      
      const constraintResult = await validateConstraints(mockUser, constrainedPermission);
      expect(constraintResult.isValid).toBe(true);
      
      // Offline audit logging is maintained
      expect(offlineEvaluation.auditTrail).toBeDefined();
      expect(offlineEvaluation.auditTrail.length).toBeGreaterThan(0);
    }, PERMISSION_TEST_TIMEOUT);

    it('should maintain permissions for extended offline periods', async () => {
      // Test 30-day offline permission functionality
      const extendedOfflineResult = await simulateOfflinePermissionScenario(
        OFFLINE_PERMISSION_SCENARIOS.longOffline
      );
      
      // Populate cache with comprehensive permissions
      const comprehensivePermissions = [
        createTestPermission('students', PermissionAction.READ),
        createTestPermission('students', PermissionAction.UPDATE),
        createTestPermission('attendance', PermissionAction.CREATE),
        createTestPermission('classes', PermissionAction.READ)
      ];
      
      for (const permission of comprehensivePermissions) {
        await permissionCache.set(
          `${mockUser.id}_${permission.resource}_${permission.action}`,
          permission,
          { 
            ttl: OFFLINE_PERMISSION_SCENARIOS.longOffline,
            encrypted: true 
          }
        );
      }
      
      // Verify permissions remain valid for 30 days offline
      const longTermEvaluation = await permissionService.evaluateOfflinePermissions(
        mockUser,
        comprehensivePermissions
      );
      
      expect(longTermEvaluation.success).toBe(true);
      expect(longTermEvaluation.cacheIntegrity).toBe(true);
      
      // Educational workflows continue to function
      const workflowTest = await permissionService.validateEducationalWorkflow(
        mockUser,
        'daily_attendance',
        { offline: true }
      );
      
      expect(workflowTest.canExecute).toBe(true);
      expect(workflowTest.requiredPermissions.every(p => p.available)).toBe(true);
      
      // Cache cleanup and optimization works properly
      const cacheStats = await permissionCache.getStats();
      expect(cacheStats.size).toBeLessThanOrEqual(1000); // Max cache size
      expect(cacheStats.hitRate).toBeGreaterThan(0.8); // 80% hit rate minimum
    }, PERMISSION_TEST_TIMEOUT);

    it('should synchronize permissions when connectivity restored', async () => {
      // Test permission synchronization with conflict resolution
      const syncScenario = await simulateOfflinePermissionScenario(
        OFFLINE_PERMISSION_SCENARIOS.mediumOffline,
        true // Generate conflicts
      );
      
      expect(syncScenario.conflicts.length).toBeGreaterThan(0);
      
      // Test automatic permission synchronization
      const syncResult = await permissionService.synchronizePermissions(mockUser);
      
      // Permission sync is triggered automatically
      expect(syncResult.initiated).toBe(true);
      expect(syncResult.conflicts).toBeDefined();
      
      // Conflicts are detected and resolved properly
      if (syncResult.conflicts.length > 0) {
        const resolutionResult = await permissionService.resolvePermissionConflicts(
          mockUser,
          syncResult.conflicts
        );
        
        expect(resolutionResult.resolved).toBeGreaterThan(0);
        expect(resolutionResult.strategy).toBe('server_wins');
      }
      
      // Educational context is preserved during sync
      const postSyncPermissions = await permissionService.getUserPermissions(mockUser);
      expect(postSyncPermissions.some(p => 
        p.constraints?.some(c => c.type === ConstraintType.SCHOOL_SCOPE)
      )).toBe(true);
      
      // Sync process is fully audited
      const auditLogs = await permissionService.getAuditLogs(mockUser.id);
      expect(auditLogs.some(log => log.action.includes('sync_completed'))).toBe(true);
    }, PERMISSION_TEST_TIMEOUT);
  });

  describe('Educational Resource Access Control', () => {
    it('should control student data access with FERPA compliance', async () => {
      // Test comprehensive FERPA-compliant student data access
      const studentAccess = await permissionService.canAccessStudent(
        mockUser,
        'STU_001',
        'educational_records'
      );
      
      // Student data access is properly controlled
      expect(studentAccess.allowed).toBe(true);
      expect(studentAccess.ferpaCompliant).toBe(true);
      
      // Test legitimate educational interest validation
      const educationalInterestCheck = await permissionService.validateEducationalInterest(
        mockUser,
        'STU_001',
        'grade_assignment'
      );
      
      expect(educationalInterestCheck.legitimate).toBe(true);
      expect(educationalInterestCheck.justification).toContain('assigned_teacher');
      
      // Directory information controls work correctly
      const directoryAccess = await permissionService.canAccessStudent(
        mockUser,
        'STU_001',
        'directory_information'
      );
      
      expect(directoryAccess.allowed).toBe(true);
      expect(directoryAccess.requiresConsent).toBe(false);
      
      // Medical information access is restricted
      const medicalAccess = await permissionService.canAccessStudent(
        mockUser,
        'STU_001',
        'medical_records'
      );
      
      expect(medicalAccess.allowed).toBe(false);
      expect(medicalAccess.reason).toBe('insufficient_permissions');
      
      // FERPA audit trails are comprehensive
      const auditLogs = await permissionService.getAuditLogs(mockUser.id);
      const studentAccessLogs = auditLogs.filter(log => 
        log.resource?.includes('student') && validateAuditCompliance(log, 'FERPA')
      );
      expect(studentAccessLogs.length).toBeGreaterThan(0);
    });

    it('should manage class access with teacher assignments', async () => {
      // Test class management access control based on assignments
      const assignedClassAccess = await permissionService.canAccessClass(
        mockUser,
        'CLASS_001'
      );
      
      const unassignedClassAccess = await permissionService.canAccessClass(
        mockUser,
        'CLASS_999'
      );
      
      // Class access is based on teacher assignments
      expect(assignedClassAccess).toBe(true);
      expect(unassignedClassAccess).toBe(false);
      
      // Test principal oversight of all school classes
      const principalUser = createMockPermissionUser(UserRole.PRINCIPAL, TEST_SCHOOL_ID);
      const principalClassAccess = await permissionService.canAccessClass(
        principalUser,
        'CLASS_999'
      );
      
      expect(principalClassAccess).toBe(true);
      
      // Academic year-based restrictions are enforced
      const previousYearAccess = await permissionService.canAccessClass(
        mockUser,
        'CLASS_001',
        { academicYear: '2023-2024' }
      );
      
      expect(previousYearAccess).toBe(false);
      
      // Class access is fully audited
      const auditLogs = await permissionService.getAuditLogs(mockUser.id);
      expect(auditLogs.some(log => 
        log.resource?.includes('class') && log.action.includes('access_check')
      )).toBe(true);
    });
  });

  describe('Audit Logging and Compliance Tracking', () => {
    it('should generate comprehensive audit logs for all permission checks', async () => {
      // Test comprehensive audit log generation with FERPA compliance
      const permissions = [
        createTestPermission('students', PermissionAction.READ),
        createTestPermission('attendance', PermissionAction.UPDATE),
        createTestPermission('grades', PermissionAction.CREATE)
      ];
      
      // Execute multiple permission checks
      for (const permission of permissions) {
        await permissionService.hasPermission(mockUser, permission);
      }
      
      const auditLogs = await permissionService.getAuditLogs(mockUser.id);
      
      // All permission checks generate audit logs
      expect(auditLogs.length).toBeGreaterThanOrEqual(permissions.length);
      
      // Audit logs are complete and accurate
      const permissionCheckLogs = auditLogs.filter(log => 
        log.action.includes('permission_check')
      );
      expect(permissionCheckLogs.length).toBe(permissions.length);
      
      // FERPA-required information is included
      permissionCheckLogs.forEach(log => {
        expect(validateAuditCompliance(log, 'FERPA')).toBe(true);
        expect(log.userId).toBe(mockUser.id);
        expect(log.timestamp).toBeDefined();
        expect(log.resource).toBeDefined();
      });
      
      // Audit logs are encrypted and secure
      const logIntegrity = await permissionService.verifyAuditLogIntegrity(auditLogs[0].id);
      expect(logIntegrity.valid).toBe(true);
      expect(logIntegrity.tamperEvident).toBe(true);
    });

    it('should track permission violations and security events', async () => {
      // Test comprehensive violation tracking and alerting
      const unauthorizedPermission = createTestPermission(
        'system_admin',
        PermissionAction.DELETE
      );
      
      // Attempt unauthorized access
      const violationResult = await permissionService.hasPermission(
        mockUser,
        unauthorizedPermission
      );
      
      expect(violationResult).toBe(false);
      
      // Permission violations are detected and logged
      const securityLogs = await permissionService.getSecurityEvents(mockUser.id);
      expect(securityLogs.some(log => 
        log.eventType === 'permission_violation' &&
        log.resource === 'system_admin'
      )).toBe(true);
      
      // Test automated alerting for violations
      const alerts = await permissionService.getSecurityAlerts(mockUser.id);
      expect(alerts.length).toBeGreaterThan(0);
      expect(alerts[0].severity).toBe('HIGH');
      expect(alerts[0].alertType).toBe('unauthorized_access_attempt');
      
      // Violation pattern analysis works
      const patterns = await permissionService.analyzeViolationPatterns(mockUser.id);
      expect(patterns.riskLevel).toBeDefined();
      expect(patterns.recommendedActions).toContain('additional_monitoring');
    });

    it('should maintain audit trail integrity and compliance', async () => {
      // Test audit trail integrity with tamper detection
      const testActions = [
        'student_grade_update',
        'attendance_modification',
        'parent_notification_sent'
      ];
      
      // Generate audit entries
      for (const action of testActions) {
        await permissionService.logAction(mockUser, action, {
          resource: 'students',
          targetId: 'STU_001',
          details: { previousValue: 'A', newValue: 'A+' }
        });
      }
      
      const auditLogs = await permissionService.getAuditLogs(mockUser.id);
      const recentLogs = auditLogs.slice(-testActions.length);
      
      // Audit trail integrity is maintained
      for (const log of recentLogs) {
        const integrityCheck = await permissionService.verifyAuditLogIntegrity(log.id);
        expect(integrityCheck.valid).toBe(true);
        expect(integrityCheck.hash).toBeDefined();
      }
      
      // Audit records meet FERPA compliance
      recentLogs.forEach(log => {
        expect(validateAuditCompliance(log, 'FERPA')).toBe(true);
      });
      
      // Educational transparency is supported
      const transparencyReport = await permissionService.generateTransparencyReport(
        mockUser.id,
        { startDate: new Date(Date.now() - 86400000) } // Last 24 hours
      );
      
      expect(transparencyReport.totalActions).toBe(testActions.length);
      expect(transparencyReport.compliantActions).toBe(testActions.length);
    });
  });

  describe('Performance and Scalability Testing', () => {
    it('should perform permission checks within acceptable time limits', async () => {
      // Test single permission check performance
      const startTime = performance.now();
      
      await permissionService.hasPermission(
        mockUser,
        createTestPermission('students', PermissionAction.READ)
      );
      
      const singleCheckTime = performance.now() - startTime;
      
      // Single permission checks complete <100ms
      expect(singleCheckTime).toBeLessThan(100);
      
      // Test batch permission check efficiency
      const batchPermissions = Array.from({ length: 10 }, (_, i) => 
        createTestPermission(`resource_${i}`, PermissionAction.READ)
      );
      
      const batchStartTime = performance.now();
      const batchResults = await permissionService.hasAllPermissions(
        mockUser,
        batchPermissions
      );
      const batchTime = performance.now() - batchStartTime;
      
      // Batch permission checks are optimized
      expect(batchTime).toBeLessThan(500);
      expect(batchResults).toBeDefined();
      
      // Test cached permission retrieval speed
      const cacheStartTime = performance.now();
      await permissionService.hasPermission(
        mockUser,
        createTestPermission('students', PermissionAction.READ) // Should hit cache
      );
      const cacheTime = performance.now() - cacheStartTime;
      
      // Cached permissions retrieve <50ms
      expect(cacheTime).toBeLessThan(50);
    }, PERMISSION_TEST_TIMEOUT);

    it('should optimize cache performance for educational workflows', async () => {
      // Test cache hit ratio for educational patterns
      const educationalPermissions = [
        createTestPermission('students', PermissionAction.READ),
        createTestPermission('attendance', PermissionAction.CREATE),
        createTestPermission('grades', PermissionAction.UPDATE),
        createTestPermission('parent_communication', PermissionAction.CREATE)
      ];
      
      // Prime the cache
      for (const permission of educationalPermissions) {
        await permissionService.hasPermission(mockUser, permission);
      }
      
      // Test repeated access (should hit cache)
      const cacheTestPromises = educationalPermissions.map(permission => 
        permissionService.hasPermission(mockUser, permission)
      );
      
      await Promise.all(cacheTestPromises);
      
      const cacheStats = await permissionCache.getStats();
      
      // Cache hit ratio exceeds 90% for educational patterns
      expect(cacheStats.hitRate).toBeGreaterThan(0.9);
      
      // Memory usage is optimized
      expect(cacheStats.memoryUsage).toBeLessThan(256 * 1024 * 1024); // 256MB limit
      
      // Cache eviction policies work effectively
      expect(cacheStats.evictionCount).toBeDefined();
      
      // Cache integrity is maintained under stress
      const integrityCheck = await permissionCache.verifyIntegrity();
      expect(integrityCheck.valid).toBe(true);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle permission evaluation errors gracefully', async () => {
      // Test database connection failure simulation
      const mockDbError = new Error('Database connection failed');
      jest.spyOn(permissionService, 'getUserPermissions').mockRejectedValueOnce(mockDbError);
      
      const errorResult = await permissionService.hasPermission(
        mockUser,
        createTestPermission('students', PermissionAction.READ)
      );
      
      // Database failures are handled gracefully
      expect(errorResult).toBe(false); // Fail-safe behavior
      
      // Test constraint evaluation error recovery
      const invalidConstraint = {
        ...createEducationalConstraints(ConstraintType.SCHOOL_SCOPE)[0],
        value: null, // Invalid constraint value
        operator: 'INVALID_OPERATOR' as any
      };
      
      const constraintResult = await validateConstraints(
        mockUser,
        createTestPermission('students', PermissionAction.READ, [invalidConstraint])
      );
      
      // Constraint errors don't break evaluation
      expect(constraintResult.isValid).toBe(false);
      expect(constraintResult.error).toBeDefined();
      
      // Educational context is preserved during errors
      expect(constraintResult.context?.schoolId).toBe(TEST_SCHOOL_ID);
    });

    it('should handle edge cases in educational scenarios', async () => {
      // Test permission evaluation during role transitions
      const transitioningUser = createMockPermissionUser(
        UserRole.TEACHER,
        TEST_SCHOOL_ID,
        { roleTransition: { from: UserRole.TEACHER, to: UserRole.PRINCIPAL, inProgress: true } }
      );
      
      const transitionResult = await permissionService.hasPermission(
        transitioningUser,
        createTestPermission('school_management', PermissionAction.READ)
      );
      
      // Role transitions are handled smoothly
      expect(transitionResult).toBeDefined();
      
      // Test academic year boundary behavior
      const yearBoundaryDate = new Date('2024-08-31T23:59:59.999Z'); // End of academic year
      jest.spyOn(global.Date, 'now').mockReturnValue(yearBoundaryDate.getTime());
      
      const yearBoundaryAccess = await permissionService.canAccessClass(
        mockUser,
        'CLASS_001',
        { academicYear: TEST_ACADEMIC_YEAR }
      );
      
      // Academic year boundaries don't break permissions
      expect(yearBoundaryAccess).toBeDefined();
      
      // Test emergency access override scenarios
      const emergencyResult = await permissionService.requestEmergencyAccess(
        mockUser,
        createTestPermission('emergency_systems', PermissionAction.UPDATE),
        'natural_disaster'
      );
      
      // Emergency access works in edge cases
      expect(emergencyResult.granted).toBe(true);
      expect(emergencyResult.temporaryAccess).toBe(true);
      
      // Edge cases are properly audited
      const auditLogs = await permissionService.getAuditLogs(mockUser.id);
      expect(auditLogs.some(log => 
        log.action.includes('emergency_access') || log.action.includes('role_transition')
      )).toBe(true);
    });

    it('should recover from system failures and corruption', async () => {
      // Test recovery from permission cache corruption
      await permissionCache.simulateCorruption(); // Mock method for testing
      
      const corruptionRecovery = await permissionService.recoverFromCacheCorruption(mockUser);
      
      // Permission cache corruption is recoverable
      expect(corruptionRecovery.success).toBe(true);
      expect(corruptionRecovery.permissions).toBeDefined();
      
      // Test educational context reconstruction
      const reconstructedContext = await permissionService.reconstructEducationalContext(mockUser);
      
      expect(reconstructedContext.schoolId).toBe(TEST_SCHOOL_ID);
      expect(reconstructedContext.role).toBe(mockUser.role);
      
      // Test service restart recovery
      const restartRecovery = await permissionService.handleServiceRestart(mockUser);
      
      // Service restarts don't lose critical data
      expect(restartRecovery.stateRestored).toBe(true);
      expect(restartRecovery.permissionsIntact).toBe(true);
      
      // Complete system recovery is possible
      const systemRecovery = await permissionService.performSystemRecovery();
      expect(systemRecovery.success).toBe(true);
      expect(systemRecovery.dataIntegrity).toBe(true);
    });
  });
});

/**
 * Performance Tests for Permission Evaluation Operations
 * Testing single checks, batch operations, and constraint validation
 * with educational workload simulation and realistic user patterns
 */
describe('Permission Evaluation Performance Benchmarks', () => {
  let permissionService: PermissionService;
  let testUsers: AuthUser[];

  beforeAll(async () => {
    await setupTestFramework();
    permissionService = new PermissionService({
      cacheConfig: { ttl: MOCK_PERMISSIONS_CACHE_TTL, maxSize: 1000 },
      complianceConfig: EDUCATIONAL_COMPLIANCE_CONFIG
    });

    // Create test users for performance testing
    testUsers = [
      createMockPermissionUser(UserRole.DISTRICT_ADMIN, TEST_SCHOOL_ID),
      createMockPermissionUser(UserRole.PRINCIPAL, TEST_SCHOOL_ID),
      createMockPermissionUser(UserRole.TEACHER, TEST_SCHOOL_ID),
      createMockPermissionUser(UserRole.SUPPLY_OFFICER, TEST_SCHOOL_ID)
    ];
  });

  afterAll(async () => {
    await teardownTestFramework();
  });

  it('should maintain performance targets for concurrent permission checks', async () => {
    // Test 500 concurrent permission checks
    const concurrentPromises = Array.from({ length: 500 }, (_, i) => {
      const user = testUsers[i % testUsers.length];
      return permissionService.hasPermission(
        user,
        createTestPermission('students', PermissionAction.READ)
      );
    });

    const startTime = performance.now();
    const results = await Promise.all(concurrentPromises);
    const totalTime = performance.now() - startTime;

    // Support 500 concurrent permission checks
    expect(results.length).toBe(500);
    expect(results.every(result => typeof result === 'boolean')).toBe(true);
    
    // Maintain < 200ms response time under educational load
    const averageTime = totalTime / 500;
    expect(averageTime).toBeLessThan(200);
    
    // Memory usage < 256MB for 1000 users
    const memoryUsage = process.memoryUsage().heapUsed;
    expect(memoryUsage).toBeLessThan(256 * 1024 * 1024);
  }, PERMISSION_TEST_TIMEOUT);
});

/**
 * Compliance Validation Tests for FERPA and Educational Standards
 * Comprehensive validation of FERPA-compliant audit trails, COPPA consent management,
 * and educational role-based access control with complete coverage
 */
describe('Educational Compliance Validation', () => {
  let permissionService: PermissionService;
  let complianceUser: AuthUser;

  beforeAll(async () => {
    await setupTestFramework();
    await setupComplianceTesting();
    
    permissionService = new PermissionService({
      complianceConfig: EDUCATIONAL_COMPLIANCE_CONFIG,
      auditConfig: { retentionYears: 7, encryptionEnabled: true }
    });

    complianceUser = createMockPermissionUser(UserRole.TEACHER, TEST_SCHOOL_ID);
  });

  afterAll(async () => {
    await teardownTestFramework();
  });

  it('should validate comprehensive FERPA audit trail requirements', async () => {
    // Test FERPA-compliant audit trail generation
    const studentAccessActions = [
      'view_student_grades',
      'update_attendance',
      'access_parent_contact'
    ];

    for (const action of studentAccessActions) {
      await permissionService.logAction(complianceUser, action, {
        resource: 'students',
        studentId: 'STU_001',
        educationalInterest: 'legitimate',
        dataType: 'educational_records'
      });
    }

    const auditLogs = await permissionService.getAuditLogs(complianceUser.id);
    const ferpaLogs = auditLogs.filter(log => validateAuditCompliance(log, 'FERPA'));

    // All educational data access is logged with required FERPA information
    expect(ferpaLogs.length).toBe(studentAccessActions.length);
    
    // Audit logs are immutable and tamper-evident for compliance
    ferpaLogs.forEach(log => {
      expect(log.hash).toBeDefined();
      expect(log.signature).toBeDefined();
      expect(log.educationalInterest).toBe('legitimate');
    });

    // Log retention periods meet FERPA requirements for educational records
    const retentionCheck = await permissionService.validateLogRetention(ferpaLogs[0].id);
    expect(retentionCheck.retentionYears).toBe(7);
    
    // Educational context is properly captured in all audit entries
    ferpaLogs.forEach(log => {
      expect(log.schoolId).toBe(TEST_SCHOOL_ID);
      expect(log.userRole).toBe(UserRole.TEACHER);
    });
  });

  it('should validate COPPA consent management for students under 13', async () => {
    const underageStudent = {
      ...mockStudentData.createTestStudent(),
      dateOfBirth: '2015-03-15', // Under 13
      parentalConsent: true
    };

    // Test COPPA compliance for data access
    const coppaValidation = await checkEducationalCompliance(
      complianceUser,
      createTestPermission('student_photos', PermissionAction.READ),
      {
        studentAge: 9,
        dataType: 'photos',
        parentalConsent: true
      }
    );

    // Parental consent is required and validated for users under 13
    expect(coppaValidation.compliant).toBe(true);
    expect(coppaValidation.coppaApplies).toBe(true);
    
    // Test without parental consent
    const noConsentValidation = await checkEducationalCompliance(
      complianceUser,
      createTestPermission('student_photos', PermissionAction.READ),
      {
        studentAge: 9,
        dataType: 'photos',
        parentalConsent: false
      }
    );

    // Data access is limited for COPPA-protected students
    expect(noConsentValidation.compliant).toBe(false);
    expect(noConsentValidation.violations).toContain('missing_parental_consent');
  });
});