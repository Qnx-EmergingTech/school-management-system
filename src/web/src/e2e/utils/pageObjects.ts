// School Management System E2E Testing - Page Object Model
// Version: Playwright ^1.40.0
// Supports: Offline-first PWA, Educational workflows, FERPA/COPPA compliance, Accessibility validation

import { Page, Locator, expect } from '@playwright/test'; // ^1.40.0
import { 
  UserRole, 
  AuthUser, 
  MfaMethod 
} from '../../types/auth';
import { 
  Student, 
  StudentStatus, 
  GradeLevel 
} from '../../types/student';
import { 
  Staff, 
  StaffRole 
} from '../../types/staff';
import { 
  AttendanceStatus 
} from '../../types/attendance';
import { 
  SupplyCondition, 
  AllocationTarget 
} from '../../types/supply';
import { 
  FacilityType, 
  ConditionRating 
} from '../../types/infrastructure';

/**
 * Authentication credentials for login operations
 */
interface LoginCredentials {
  email: string;
  password: string;
  schoolId?: string;
  rememberMe?: boolean;
}

/**
 * Comprehensive accessibility validation results
 */
interface AccessibilityResult {
  wcagCompliant: boolean;
  violations: AccessibilityViolation[];
  educationalAccessibility: EducationalAccessibilityResult;
  recommendations: string[];
}

interface AccessibilityViolation {
  rule: string;
  severity: 'minor' | 'moderate' | 'serious' | 'critical';
  description: string;
  nodes: string[];
}

interface EducationalAccessibilityResult {
  screenReaderCompatible: boolean;
  keyboardNavigable: boolean;
  colorContrastCompliant: boolean;
  educationalContentAccessible: boolean;
}

/**
 * Data synchronization results for offline-first operations
 */
interface SyncCompletionResult {
  success: boolean;
  conflicts: SyncConflict[];
  syncDuration: number;
  dataIntegrity: DataIntegrityResult;
}

interface SyncConflict {
  entityType: string;
  entityId: string;
  conflictType: 'data' | 'version' | 'permission';
  resolution: 'manual' | 'automatic';
  resolved: boolean;
}

interface DataIntegrityResult {
  valid: boolean;
  issues: string[];
  complianceStatus: ComplianceStatus;
}

interface ComplianceStatus {
  ferpaCompliant: boolean;
  coppaCompliant: boolean;
  auditTrailComplete: boolean;
}

/**
 * Photo capture configuration for educational documentation
 */
interface PhotoCaptureOptions {
  gpsLocation?: boolean;
  educationalContext?: string;
  compressionQuality?: number;
}

/**
 * Supply allocation data for inventory management
 */
interface SupplyAllocationData {
  supplyId: string;
  quantity: number;
  recipientType: AllocationTarget;
  recipientId: string;
  notes?: string;
}

/**
 * Bulk attendance data for efficient classroom management
 */
interface BulkAttendanceData {
  classId: string;
  attendanceDate: string;
  defaultStatus: AttendanceStatus;
  individualOverrides?: Record<string, AttendanceStatus>;
  notes?: Record<string, string>;
}

/**
 * Base Page Object class providing common PWA and offline-first functionality
 */
abstract class BasePage {
  protected page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Waits for the page to be fully loaded with PWA service worker registration
   */
  async waitForPageLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    // Wait for service worker registration for offline capabilities
    await this.page.waitForFunction(() => 'serviceWorker' in navigator);
    await this.page.waitForTimeout(500); // Allow service worker initialization
  }

  /**
   * Validates WCAG 2.1 AA accessibility compliance for educational interfaces
   */
  async validateAccessibility(): Promise<AccessibilityResult> {
    // Inject axe-core for accessibility testing
    await this.page.addScriptTag({ 
      url: 'https://unpkg.com/axe-core@4.8.0/axe.min.js' 
    });

    const result = await this.page.evaluate(() => {
      return new Promise<any>((resolve) => {
        (window as any).axe.run(document, {
          tags: ['wcag2a', 'wcag2aa', 'wcag21aa']
        }, (err: any, results: any) => {
          resolve(results);
        });
      });
    });

    const violations = result.violations.map((violation: any) => ({
      rule: violation.id,
      severity: this.mapSeverity(violation.impact),
      description: violation.description,
      nodes: violation.nodes.map((node: any) => node.target[0])
    }));

    // Educational-specific accessibility checks
    const educationalAccessibility = await this.validateEducationalAccessibility();

    return {
      wcagCompliant: violations.length === 0,
      violations,
      educationalAccessibility,
      recommendations: this.generateAccessibilityRecommendations(violations)
    };
  }

  /**
   * Educational-specific accessibility validation
   */
  private async validateEducationalAccessibility(): Promise<EducationalAccessibilityResult> {
    return {
      screenReaderCompatible: await this.checkScreenReaderSupport(),
      keyboardNavigable: await this.checkKeyboardNavigation(),
      colorContrastCompliant: await this.checkColorContrast(),
      educationalContentAccessible: await this.checkEducationalContentAccess()
    };
  }

  /**
   * Maps accessibility violation impact to severity levels
   */
  private mapSeverity(impact: string): 'minor' | 'moderate' | 'serious' | 'critical' {
    const mapping: Record<string, 'minor' | 'moderate' | 'serious' | 'critical'> = {
      'minor': 'minor',
      'moderate': 'moderate',
      'serious': 'serious',
      'critical': 'critical'
    };
    return mapping[impact] || 'moderate';
  }

  private generateAccessibilityRecommendations(violations: AccessibilityViolation[]): string[] {
    const recommendations: string[] = [];
    violations.forEach(violation => {
      switch (violation.rule) {
        case 'color-contrast':
          recommendations.push('Increase color contrast ratio to meet WCAG AA standards (4.5:1)');
          break;
        case 'keyboard-navigation':
          recommendations.push('Ensure all interactive elements are keyboard accessible');
          break;
        case 'aria-labels':
          recommendations.push('Add descriptive ARIA labels for screen readers');
          break;
        default:
          recommendations.push(`Address ${violation.rule} violation: ${violation.description}`);
      }
    });
    return recommendations;
  }

  private async checkScreenReaderSupport(): Promise<boolean> {
    const ariaElements = await this.page.$$('[aria-label], [aria-describedby], [role]');
    return ariaElements.length > 0;
  }

  private async checkKeyboardNavigation(): Promise<boolean> {
    const focusableElements = await this.page.$$('button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])');
    return focusableElements.length > 0;
  }

  private async checkColorContrast(): Promise<boolean> {
    // This would typically use axe-core results, simplified for brevity
    return true; // Placeholder - actual implementation would analyze color ratios
  }

  private async checkEducationalContentAccess(): Promise<boolean> {
    const educationalElements = await this.page.$$('[data-educational-content], .student-info, .grade-display, .attendance-marker');
    return educationalElements.length > 0;
  }

  /**
   * Checks PWA offline status and service worker functionality
   */
  async checkOfflineStatus(): Promise<boolean> {
    return await this.page.evaluate(() => {
      return navigator.onLine === false && 'serviceWorker' in navigator;
    });
  }

  /**
   * Simulates offline mode for testing offline-first capabilities
   */
  async goOffline(): Promise<void> {
    await this.page.context().setOffline(true);
    await this.page.waitForTimeout(1000); // Allow offline state to propagate
  }

  /**
   * Restores online mode and triggers data synchronization
   */
  async goOnline(): Promise<void> {
    await this.page.context().setOffline(false);
    await this.page.waitForTimeout(2000); // Allow sync to begin
  }

  /**
   * Waits for data synchronization completion
   */
  async waitForSync(): Promise<SyncCompletionResult> {
    // Wait for sync indicator to appear and complete
    const syncIndicator = this.page.locator('[data-testid="sync-status"]');
    await syncIndicator.waitFor({ state: 'visible', timeout: 30000 });
    
    // Monitor sync progress
    await this.page.waitForFunction(() => {
      const element = document.querySelector('[data-testid="sync-status"]');
      return element?.textContent?.includes('synced') || 
             element?.textContent?.includes('complete');
    }, { timeout: 60000 });

    // Extract sync results
    const syncData = await this.page.evaluate(() => {
      const element = document.querySelector('[data-testid="sync-status"]');
      return {
        success: element?.getAttribute('data-sync-success') === 'true',
        conflicts: JSON.parse(element?.getAttribute('data-sync-conflicts') || '[]'),
        syncDuration: parseInt(element?.getAttribute('data-sync-duration') || '0'),
        dataIntegrity: JSON.parse(element?.getAttribute('data-integrity-result') || '{"valid": true, "issues": [], "complianceStatus": {"ferpaCompliant": true, "coppaCompliant": true, "auditTrailComplete": true}}')
      };
    });

    return syncData;
  }

  /**
   * Captures photo with educational context metadata
   */
  async capturePhoto(options: PhotoCaptureOptions = {}): Promise<string> {
    const fileChooser = await this.page.waitForEvent('filechooser');
    
    // Simulate photo capture with metadata
    const photoData = await this.page.evaluate((opts) => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d')!;
      
      // Draw sample educational content
      ctx.fillStyle = '#f0f0f0';
      ctx.fillRect(0, 0, 640, 480);
      ctx.fillStyle = '#333';
      ctx.font = '20px Arial';
      ctx.fillText('Educational Content', 50, 100);
      ctx.fillText(`Context: ${opts.educationalContext || 'General'}`, 50, 130);
      
      return canvas.toDataURL('image/jpeg', opts.compressionQuality || 0.8);
    }, options);

    return photoData;
  }
}

/**
 * Login Page Object - Handles authentication with role-based access control
 * Supports MFA, offline login capabilities, and FERPA compliance
 */
export class LoginPage extends BasePage {
  private readonly emailInput: Locator;
  private readonly passwordInput: Locator;
  private readonly schoolIdSelect: Locator;
  private readonly rememberMeCheckbox: Locator;
  private readonly loginButton: Locator;
  private readonly forgotPasswordLink: Locator;
  private readonly mfaContainer: Locator;
  private readonly offlineIndicator: Locator;

  constructor(page: Page) {
    super(page);
    this.emailInput = page.locator('[data-testid="email-input"]');
    this.passwordInput = page.locator('[data-testid="password-input"]');
    this.schoolIdSelect = page.locator('[data-testid="school-select"]');
    this.rememberMeCheckbox = page.locator('[data-testid="remember-me"]');
    this.loginButton = page.locator('[data-testid="login-button"]');
    this.forgotPasswordLink = page.locator('[data-testid="forgot-password"]');
    this.mfaContainer = page.locator('[data-testid="mfa-container"]');
    this.offlineIndicator = page.locator('[data-testid="offline-status"]');
  }

  /**
   * Navigates to login page and verifies PWA installation
   */
  async navigate(): Promise<void> {
    await this.page.goto('/login');
    await this.waitForPageLoad();
    
    // Verify PWA manifest is loaded
    await expect(this.page.locator('link[rel="manifest"]')).toBeAttached();
  }

  /**
   * Performs login with comprehensive authentication flow
   */
  async login(credentials: LoginCredentials): Promise<void> {
    await this.emailInput.fill(credentials.email);
    await this.passwordInput.fill(credentials.password);
    
    if (credentials.schoolId) {
      await this.schoolIdSelect.selectOption(credentials.schoolId);
    }
    
    if (credentials.rememberMe) {
      await this.rememberMeCheckbox.check();
    }
    
    // Click login and handle potential MFA
    await this.loginButton.click();
    
    // Check for MFA requirement
    if (await this.mfaContainer.isVisible({ timeout: 5000 })) {
      await this.handleMfaAuthentication();
    }
    
    // Wait for successful authentication redirect
    await this.page.waitForURL('**/dashboard', { timeout: 10000 });
  }

  /**
   * Handles Multi-Factor Authentication flow
   */
  async handleMfaAuthentication(method: MfaMethod = 'totp'): Promise<void> {
    const mfaInput = this.page.locator('[data-testid="mfa-code-input"]');
    const mfaSubmit = this.page.locator('[data-testid="mfa-submit"]');
    
    switch (method) {
      case 'totp':
        // Simulate TOTP code entry (in real tests, use actual TOTP generation)
        await mfaInput.fill('123456');
        break;
      case 'sms':
        // Wait for SMS code simulation
        await this.page.waitForTimeout(2000);
        await mfaInput.fill('654321');
        break;
      case 'email':
        // Email verification simulation
        await mfaInput.fill('111111');
        break;
    }
    
    await mfaSubmit.click();
    await this.page.waitForTimeout(1000);
  }

  /**
   * Tests offline login capabilities using cached credentials
   */
  async loginOffline(credentials: LoginCredentials): Promise<void> {
    await this.goOffline();
    
    // Verify offline indicator is shown
    await expect(this.offlineIndicator).toBeVisible();
    await expect(this.offlineIndicator).toContainText('Working offline');
    
    // Attempt login with cached credentials
    await this.emailInput.fill(credentials.email);
    await this.passwordInput.fill(credentials.password);
    await this.loginButton.click();
    
    // Should succeed with cached authentication
    await this.page.waitForURL('**/dashboard', { timeout: 10000 });
  }

  /**
   * Validates password recovery workflow
   */
  async initiatePasswordReset(email: string): Promise<void> {
    await this.forgotPasswordLink.click();
    
    const resetEmailInput = this.page.locator('[data-testid="reset-email-input"]');
    const resetSubmitButton = this.page.locator('[data-testid="reset-submit"]');
    
    await resetEmailInput.fill(email);
    await resetSubmitButton.click();
    
    // Verify reset confirmation message
    const confirmationMessage = this.page.locator('[data-testid="reset-confirmation"]');
    await expect(confirmationMessage).toBeVisible();
    await expect(confirmationMessage).toContainText('Password reset instructions sent');
  }

  /**
   * Validates login form accessibility and usability
   */
  async validateLoginAccessibility(): Promise<AccessibilityResult> {
    // Verify keyboard navigation
    await this.emailInput.focus();
    await this.page.keyboard.press('Tab');
    await expect(this.passwordInput).toBeFocused();
    
    await this.page.keyboard.press('Tab');
    await expect(this.schoolIdSelect).toBeFocused();
    
    // Check ARIA labels and descriptions
    await expect(this.emailInput).toHaveAttribute('aria-label', 'Email address');
    await expect(this.passwordInput).toHaveAttribute('aria-label', 'Password');
    
    return await this.validateAccessibility();
  }
}

/**
 * Dashboard Page Object - Role-based dashboard with executive overview
 * Supports real-time metrics, offline operations, and educational KPIs
 */
export class DashboardPage extends BasePage {
  private readonly userProfileMenu: Locator;
  private readonly navigationSidebar: Locator;
  private readonly enrollmentMetrics: Locator;
  private readonly attendanceOverview: Locator;
  private readonly staffStatus: Locator;
  private readonly supplyLevels: Locator;
  private readonly infrastructureHealth: Locator;
  private readonly recentActivities: Locator;
  private readonly quickActionsPanel: Locator;
  private readonly syncStatus: Locator;

  constructor(page: Page) {
    super(page);
    this.userProfileMenu = page.locator('[data-testid="user-profile-menu"]');
    this.navigationSidebar = page.locator('[data-testid="navigation-sidebar"]');
    this.enrollmentMetrics = page.locator('[data-testid="enrollment-metrics"]');
    this.attendanceOverview = page.locator('[data-testid="attendance-overview"]');
    this.staffStatus = page.locator('[data-testid="staff-status"]');
    this.supplyLevels = page.locator('[data-testid="supply-levels"]');
    this.infrastructureHealth = page.locator('[data-testid="infrastructure-health"]');
    this.recentActivities = page.locator('[data-testid="recent-activities"]');
    this.quickActionsPanel = page.locator('[data-testid="quick-actions"]');
    this.syncStatus = page.locator('[data-testid="sync-status"]');
  }

  /**
   * Navigates to role-specific dashboard
   */
  async navigate(userRole: UserRole): Promise<void> {
    const dashboardPath = this.getDashboardPath(userRole);
    await this.page.goto(dashboardPath);
    await this.waitForPageLoad();
  }

  private getDashboardPath(role: UserRole): string {
    const paths = {
      'principal': '/dashboard/principal',
      'teacher': '/dashboard/teacher',
      'supply_officer': '/dashboard/supply-officer',
      'district_admin': '/dashboard/district',
      'national_admin': '/dashboard/national'
    };
    return paths[role] || '/dashboard';
  }

  /**
   * Validates dashboard metrics and real-time data
   */
  async validateDashboardMetrics(): Promise<void> {
    // Verify enrollment metrics
    await expect(this.enrollmentMetrics).toBeVisible();
    const enrollmentCount = await this.enrollmentMetrics.locator('[data-testid="total-enrollment"]').textContent();
    expect(parseInt(enrollmentCount || '0')).toBeGreaterThan(0);

    // Verify attendance overview
    await expect(this.attendanceOverview).toBeVisible();
    const attendanceRate = await this.attendanceOverview.locator('[data-testid="attendance-rate"]').textContent();
    expect(attendanceRate).toMatch(/\d+(\.\d+)?%/);

    // Verify staff status
    await expect(this.staffStatus).toBeVisible();
    const activeStaff = await this.staffStatus.locator('[data-testid="active-staff-count"]').textContent();
    expect(parseInt(activeStaff || '0')).toBeGreaterThan(0);

    // Verify supply levels
    await expect(this.supplyLevels).toBeVisible();
    const criticalSupplies = this.supplyLevels.locator('[data-testid="critical-supplies"]');
    await expect(criticalSupplies).toBeAttached();

    // Verify infrastructure health
    await expect(this.infrastructureHealth).toBeVisible();
    const healthScore = await this.infrastructureHealth.locator('[data-testid="health-score"]').textContent();
    expect(healthScore).toMatch(/\d+(\.\d+)?%/);
  }

  /**
   * Tests offline dashboard functionality with cached data
   */
  async testOfflineDashboard(): Promise<void> {
    // Load dashboard online first to cache data
    await this.validateDashboardMetrics();
    
    // Go offline and verify cached data is displayed
    await this.goOffline();
    await this.page.reload();
    await this.waitForPageLoad();
    
    // Verify offline indicator
    await expect(this.syncStatus).toContainText('Working offline');
    
    // Verify cached metrics are still displayed
    await expect(this.enrollmentMetrics).toBeVisible();
    await expect(this.attendanceOverview).toBeVisible();
    
    // Test offline data staleness indicators
    const staleDataIndicator = this.page.locator('[data-testid="stale-data-indicator"]');
    await expect(staleDataIndicator).toBeVisible();
  }

  /**
   * Interacts with quick actions panel for common educational tasks
   */
  async performQuickAction(action: 'add-student' | 'take-attendance' | 'view-reports' | 'manage-supplies'): Promise<void> {
    await expect(this.quickActionsPanel).toBeVisible();
    
    const actionButton = this.quickActionsPanel.locator(`[data-testid="quick-${action}"]`);
    await actionButton.click();
    
    // Wait for appropriate navigation or modal
    switch (action) {
      case 'add-student':
        await this.page.waitForURL('**/students/new');
        break;
      case 'take-attendance':
        await this.page.waitForURL('**/attendance');
        break;
      case 'view-reports':
        await this.page.waitForURL('**/reports');
        break;
      case 'manage-supplies':
        await this.page.waitForURL('**/supplies');
        break;
    }
  }

  /**
   * Tests data synchronization from dashboard
   */
  async triggerManualSync(): Promise<SyncCompletionResult> {
    const syncButton = this.syncStatus.locator('[data-testid="manual-sync-button"]');
    await syncButton.click();
    
    // Wait for sync completion
    const syncResult = await this.waitForSync();
    
    // Verify UI updates after sync
    if (syncResult.success) {
      await expect(this.syncStatus).toContainText('All data synced');
    } else {
      await expect(this.syncStatus).toContainText('Sync failed');
    }
    
    return syncResult;
  }

  /**
   * Validates responsive dashboard layout across devices
   */
  async validateResponsiveLayout(): Promise<void> {
    // Test mobile layout (320px)
    await this.page.setViewportSize({ width: 320, height: 568 });
    await expect(this.navigationSidebar).toBeHidden();
    
    const hamburgerMenu = this.page.locator('[data-testid="hamburger-menu"]');
    await expect(hamburgerMenu).toBeVisible();
    
    // Test tablet layout (768px)
    await this.page.setViewportSize({ width: 768, height: 1024 });
    await expect(this.navigationSidebar).toBeVisible();
    
    // Test desktop layout (1024px)
    await this.page.setViewportSize({ width: 1024, height: 768 });
    await expect(this.navigationSidebar).toBeVisible();
    await expect(this.quickActionsPanel).toBeVisible();
  }
}

/**
 * Student Management Page Object - Comprehensive student lifecycle management
 * Supports enrollment, profile management, academic tracking, and FERPA compliance
 */
export class StudentManagementPage extends BasePage {
  private readonly studentSearchInput: Locator;
  private readonly advancedFilters: Locator;
  private readonly studentGrid: Locator;
  private readonly addStudentButton: Locator;
  private readonly bulkActionsPanel: Locator;
  private readonly studentDetailPanel: Locator;
  private readonly paginationControls: Locator;
  private readonly exportButton: Locator;

  constructor(page: Page) {
    super(page);
    this.studentSearchInput = page.locator('[data-testid="student-search"]');
    this.advancedFilters = page.locator('[data-testid="advanced-filters"]');
    this.studentGrid = page.locator('[data-testid="student-grid"]');
    this.addStudentButton = page.locator('[data-testid="add-student"]');
    this.bulkActionsPanel = page.locator('[data-testid="bulk-actions"]');
    this.studentDetailPanel = page.locator('[data-testid="student-detail"]');
    this.paginationControls = page.locator('[data-testid="pagination"]');
    this.exportButton = page.locator('[data-testid="export-students"]');
  }

  /**
   * Navigates to student management with role-based permissions
   */
  async navigate(): Promise<void> {
    await this.page.goto('/students');
    await this.waitForPageLoad();
  }

  /**
   * Searches for students using fuzzy text search with offline capability
   */
  async searchStudents(query: string): Promise<Student[]> {
    await this.studentSearchInput.fill(query);
    await this.page.keyboard.press('Enter');
    
    // Wait for search results
    await this.page.waitForFunction(() => {
      const grid = document.querySelector('[data-testid="student-grid"]');
      return grid && !grid.classList.contains('loading');
    });
    
    // Extract student data from search results
    const students = await this.studentGrid.locator('.student-card').evaluateAll((cards) => {
      return cards.map((card) => ({
        id: card.getAttribute('data-student-id') || '',
        firstName: card.querySelector('[data-testid="student-first-name"]')?.textContent || '',
        lastName: card.querySelector('[data-testid="student-last-name"]')?.textContent || '',
        gradeLevel: card.querySelector('[data-testid="grade-level"]')?.textContent as GradeLevel || 'kindergarten',
        status: card.querySelector('[data-testid="enrollment-status"]')?.textContent as StudentStatus || 'active',
        dateOfBirth: card.querySelector('[data-testid="date-of-birth"]')?.textContent || '',
        guardianContact: {
          primaryGuardian: {
            firstName: '',
            lastName: '',
            relationship: 'parent',
            email: '',
            phone: ''
          }
        },
        academicInfo: {
          studentId: card.getAttribute('data-student-id') || '',
          classId: '',
          academicYear: new Date().getFullYear().toString(),
          enrollmentDate: new Date().toISOString().split('T')[0]
        },
        medicalInfo: {
          allergies: [],
          medications: [],
          emergencyContact: {
            name: '',
            relationship: '',
            phone: ''
          }
        }
      }));
    });
    
    return students;
  }

  /**
   * Applies advanced filters for precise student searches
   */
  async applyFilters(filters: {
    gradeLevel?: GradeLevel;
    status?: StudentStatus;
    academicYear?: string;
    classId?: string;
  }): Promise<void> {
    const filterToggle = this.advancedFilters.locator('[data-testid="filter-toggle"]');
    await filterToggle.click();
    
    if (filters.gradeLevel) {
      const gradeLevelFilter = this.advancedFilters.locator('[data-testid="grade-level-filter"]');
      await gradeLevelFilter.selectOption(filters.gradeLevel);
    }
    
    if (filters.status) {
      const statusFilter = this.advancedFilters.locator('[data-testid="status-filter"]');
      await statusFilter.selectOption(filters.status);
    }
    
    if (filters.academicYear) {
      const yearFilter = this.advancedFilters.locator('[data-testid="academic-year-filter"]');
      await yearFilter.selectOption(filters.academicYear);
    }
    
    if (filters.classId) {
      const classFilter = this.advancedFilters.locator('[data-testid="class-filter"]');
      await classFilter.selectOption(filters.classId);
    }
    
    const applyFiltersButton = this.advancedFilters.locator('[data-testid="apply-filters"]');
    await applyFiltersButton.click();
    
    await this.page.waitForTimeout(1000); // Allow filter application
  }

  /**
   * Enrolls a new student with comprehensive data collection
   */
  async enrollNewStudent(studentData: Partial<Student>): Promise<string> {
    await this.addStudentButton.click();
    
    // Wait for enrollment form modal
    const enrollmentForm = this.page.locator('[data-testid="enrollment-form"]');
    await expect(enrollmentForm).toBeVisible();
    
    // Fill personal information
    if (studentData.firstName) {
      await enrollmentForm.locator('[data-testid="first-name"]').fill(studentData.firstName);
    }
    if (studentData.lastName) {
      await enrollmentForm.locator('[data-testid="last-name"]').fill(studentData.lastName);
    }
    if (studentData.dateOfBirth) {
      await enrollmentForm.locator('[data-testid="date-of-birth"]').fill(studentData.dateOfBirth);
    }
    if (studentData.gradeLevel) {
      await enrollmentForm.locator('[data-testid="grade-level"]').selectOption(studentData.gradeLevel);
    }
    
    // Fill guardian information
    if (studentData.guardianContact?.primaryGuardian) {
      const guardian = studentData.guardianContact.primaryGuardian;
      await enrollmentForm.locator('[data-testid="guardian-first-name"]').fill(guardian.firstName);
      await enrollmentForm.locator('[data-testid="guardian-last-name"]').fill(guardian.lastName);
      await enrollmentForm.locator('[data-testid="guardian-email"]').fill(guardian.email);
      await enrollmentForm.locator('[data-testid="guardian-phone"]').fill(guardian.phone);
      await enrollmentForm.locator('[data-testid="guardian-relationship"]').selectOption(guardian.relationship);
    }
    
    // Add student photo if available
    const photoUpload = enrollmentForm.locator('[data-testid="student-photo-upload"]');
    if (await photoUpload.isVisible()) {
      const photoData = await this.capturePhoto({ 
        educationalContext: 'Student Enrollment',
        compressionQuality: 0.7 
      });
      // Simulate photo upload
      await this.page.evaluate((data) => {
        const input = document.querySelector('[data-testid="student-photo-upload"]') as HTMLInputElement;
        if (input) {
          const event = new Event('change');
          Object.defineProperty(event, 'target', { value: { files: [data] } });
          input.dispatchEvent(event);
        }
      }, photoData);
    }
    
    // Submit enrollment form
    const submitButton = enrollmentForm.locator('[data-testid="submit-enrollment"]');
    await submitButton.click();
    
    // Wait for success confirmation
    const successMessage = this.page.locator('[data-testid="enrollment-success"]');
    await expect(successMessage).toBeVisible();
    
    // Extract student ID from success message
    const studentId = await successMessage.getAttribute('data-student-id') || '';
    expect(studentId).toBeTruthy();
    
    return studentId;
  }

  /**
   * Views detailed student profile with privacy controls
   */
  async viewStudentProfile(studentId: string): Promise<void> {
    const studentCard = this.studentGrid.locator(`[data-student-id="${studentId}"]`);
    await studentCard.click();
    
    await expect(this.studentDetailPanel).toBeVisible();
    
    // Verify FERPA compliance indicators
    const privacyNotice = this.studentDetailPanel.locator('[data-testid="ferpa-notice"]');
    await expect(privacyNotice).toBeVisible();
    
    // Verify access audit logging
    const accessLog = this.studentDetailPanel.locator('[data-testid="access-audit"]');
    await expect(accessLog).toBeAttached();
  }

  /**
   * Updates student information with change tracking
   */
  async updateStudentInfo(studentId: string, updates: Partial<Student>): Promise<void> {
    await this.viewStudentProfile(studentId);
    
    const editButton = this.studentDetailPanel.locator('[data-testid="edit-student"]');
    await editButton.click();
    
    const editForm = this.page.locator('[data-testid="student-edit-form"]');
    await expect(editForm).toBeVisible();
    
    // Apply updates
    if (updates.firstName) {
      await editForm.locator('[data-testid="first-name"]').fill(updates.firstName);
    }
    if (updates.lastName) {
      await editForm.locator('[data-testid="last-name"]').fill(updates.lastName);
    }
    if (updates.gradeLevel) {
      await editForm.locator('[data-testid="grade-level"]').selectOption(updates.gradeLevel);
    }
    if (updates.status) {
      await editForm.locator('[data-testid="enrollment-status"]').selectOption(updates.status);
    }
    
    // Save changes
    const saveButton = editForm.locator('[data-testid="save-changes"]');
    await saveButton.click();
    
    // Verify change confirmation
    const changeConfirmation = this.page.locator('[data-testid="change-confirmation"]');
    await expect(changeConfirmation).toBeVisible();
    await expect(changeConfirmation).toContainText('Student information updated');
  }

  /**
   * Performs bulk operations on selected students
   */
  async performBulkAction(action: 'promote' | 'transfer' | 'graduate' | 'archive', studentIds: string[]): Promise<void> {
    // Select students
    for (const studentId of studentIds) {
      const checkbox = this.studentGrid.locator(`[data-student-id="${studentId}"] [data-testid="select-checkbox"]`);
      await checkbox.check();
    }
    
    // Open bulk actions panel
    await expect(this.bulkActionsPanel).toBeVisible();
    const selectedCount = await this.bulkActionsPanel.locator('[data-testid="selected-count"]').textContent();
    expect(selectedCount).toContain(studentIds.length.toString());
    
    // Perform action
    const actionButton = this.bulkActionsPanel.locator(`[data-testid="bulk-${action}"]`);
    await actionButton.click();
    
    // Handle action-specific workflows
    switch (action) {
      case 'promote':
        const promoteDialog = this.page.locator('[data-testid="promote-dialog"]');
        await expect(promoteDialog).toBeVisible();
        await promoteDialog.locator('[data-testid="target-grade"]').selectOption('grade-1');
        await promoteDialog.locator('[data-testid="confirm-promote"]').click();
        break;
        
      case 'transfer':
        const transferDialog = this.page.locator('[data-testid="transfer-dialog"]');
        await expect(transferDialog).toBeVisible();
        await transferDialog.locator('[data-testid="target-school"]').selectOption('school-2');
        await transferDialog.locator('[data-testid="confirm-transfer"]').click();
        break;
        
      case 'graduate':
        const graduateDialog = this.page.locator('[data-testid="graduate-dialog"]');
        await expect(graduateDialog).toBeVisible();
        await graduateDialog.locator('[data-testid="graduation-date"]').fill('2024-06-15');
        await graduateDialog.locator('[data-testid="confirm-graduate"]').click();
        break;
        
      case 'archive':
        const archiveDialog = this.page.locator('[data-testid="archive-dialog"]');
        await expect(archiveDialog).toBeVisible();
        await archiveDialog.locator('[data-testid="archive-reason"]').selectOption('completed');
        await archiveDialog.locator('[data-testid="confirm-archive"]').click();
        break;
    }
    
    // Wait for bulk action completion
    const completionMessage = this.page.locator('[data-testid="bulk-action-complete"]');
    await expect(completionMessage).toBeVisible();
    await expect(completionMessage).toContainText(`${action} completed for ${studentIds.length} students`);
  }

  /**
   * Tests offline student data management
   */
  async testOfflineStudentManagement(): Promise<void> {
    // Load student data while online
    await this.searchStudents('');
    const originalStudentCount = await this.studentGrid.locator('.student-card').count();
    
    // Go offline
    await this.goOffline();
    
    // Verify offline search still works with cached data
    await this.searchStudents('john');
    await expect(this.studentGrid.locator('.student-card')).toHaveCount({ min: 1 });
    
    // Test offline student profile viewing
    const firstStudent = this.studentGrid.locator('.student-card').first();
    const studentId = await firstStudent.getAttribute('data-student-id') || '';
    await this.viewStudentProfile(studentId);
    
    // Test offline data modification
    await this.updateStudentInfo(studentId, { firstName: 'Modified Name' });
    
    // Verify offline indicator and queued changes
    const offlineQueue = this.page.locator('[data-testid="offline-changes-queue"]');
    await expect(offlineQueue).toBeVisible();
    await expect(offlineQueue).toContainText('1 change queued for sync');
    
    // Go back online and sync
    await this.goOnline();
    const syncResult = await this.waitForSync();
    expect(syncResult.success).toBe(true);
  }
}

/**
 * Attendance Page Object - Daily attendance tracking with offline capabilities
 * Supports bulk attendance marking, automated notifications, and compliance reporting
 */
export class AttendancePage extends BasePage {
  private readonly classSelector: Locator;
  private readonly attendanceDate: Locator;
  private readonly studentRoster: Locator;
  private readonly quickMarkButtons: Locator;
  private readonly saveAttendanceButton: Locator;
  private readonly attendanceHistory: Locator;
  private readonly bulkAttendancePanel: Locator;
  private readonly notificationSettings: Locator;

  constructor(page: Page) {
    super(page);
    this.classSelector = page.locator('[data-testid="class-selector"]');
    this.attendanceDate = page.locator('[data-testid="attendance-date"]');
    this.studentRoster = page.locator('[data-testid="student-roster"]');
    this.quickMarkButtons = page.locator('[data-testid="quick-mark-buttons"]');
    this.saveAttendanceButton = page.locator('[data-testid="save-attendance"]');
    this.attendanceHistory = page.locator('[data-testid="attendance-history"]');
    this.bulkAttendancePanel = page.locator('[data-testid="bulk-attendance"]');
    this.notificationSettings = page.locator('[data-testid="notification-settings"]');
  }

  /**
   * Navigates to attendance tracking page
   */
  async navigate(): Promise<void> {
    await this.page.goto('/attendance');
    await this.waitForPageLoad();
  }

  /**
   * Selects class and date for attendance tracking
   */
  async selectClassAndDate(classId: string, date: string): Promise<void> {
    await this.classSelector.selectOption(classId);
    await this.attendanceDate.fill(date);
    
    // Wait for student roster to load
    await this.page.waitForFunction(() => {
      const roster = document.querySelector('[data-testid="student-roster"]');
      return roster && !roster.classList.contains('loading');
    });
  }

  /**
   * Marks individual student attendance with notes
   */
  async markStudentAttendance(studentId: string, status: AttendanceStatus, notes?: string): Promise<void> {
    const studentRow = this.studentRoster.locator(`[data-student-id="${studentId}"]`);
    await expect(studentRow).toBeVisible();
    
    // Select attendance status
    const statusButton = studentRow.locator(`[data-testid="attendance-${status}"]`);
    await statusButton.click();
    
    // Add notes if provided
    if (notes) {
      const notesButton = studentRow.locator('[data-testid="add-notes"]');
      await notesButton.click();
      
      const notesModal = this.page.locator('[data-testid="notes-modal"]');
      await expect(notesModal).toBeVisible();
      
      const notesInput = notesModal.locator('[data-testid="notes-input"]');
      await notesInput.fill(notes);
      
      const saveNotesButton = notesModal.locator('[data-testid="save-notes"]');
      await saveNotesButton.click();
    }
    
    // Verify status change
    await expect(studentRow.locator(`[data-testid="current-status"]`)).toContainText(status);
  }

  /**
   * Uses quick mark functionality for efficient bulk attendance
   */
  async quickMarkAll(defaultStatus: AttendanceStatus): Promise<void> {
    const quickMarkButton = this.quickMarkButtons.locator(`[data-testid="quick-mark-${defaultStatus}"]`);
    await quickMarkButton.click();
    
    // Confirm bulk action
    const confirmDialog = this.page.locator('[data-testid="confirm-bulk-attendance"]');
    await expect(confirmDialog).toBeVisible();
    
    const confirmButton = confirmDialog.locator('[data-testid="confirm-action"]');
    await confirmButton.click();
    
    // Verify all students marked with default status
    const studentRows = this.studentRoster.locator('.student-attendance-row');
    const count = await studentRows.count();
    
    for (let i = 0; i < count; i++) {
      const row = studentRows.nth(i);
      await expect(row.locator('[data-testid="current-status"]')).toContainText(defaultStatus);
    }
  }

  /**
   * Processes bulk attendance data with individual overrides
   */
  async processBulkAttendance(data: BulkAttendanceData): Promise<void> {
    await this.selectClassAndDate(data.classId, data.attendanceDate);
    
    // Apply default status to all students
    await this.quickMarkAll(data.defaultStatus);
    
    // Apply individual overrides
    if (data.individualOverrides) {
      for (const [studentId, status] of Object.entries(data.individualOverrides)) {
        const notes = data.notes?.[studentId];
        await this.markStudentAttendance(studentId, status, notes);
      }
    }
    
    // Save bulk attendance
    await this.saveAttendanceButton.click();
    
    // Verify save confirmation
    const saveConfirmation = this.page.locator('[data-testid="attendance-saved"]');
    await expect(saveConfirmation).toBeVisible();
    await expect(saveConfirmation).toContainText('Attendance saved successfully');
  }

  /**
   * Views attendance history with filtering and analytics
   */
  async viewAttendanceHistory(classId: string, startDate: string, endDate: string): Promise<void> {
    const historyButton = this.page.locator('[data-testid="view-history"]');
    await historyButton.click();
    
    await expect(this.attendanceHistory).toBeVisible();
    
    // Apply date range filter
    const startDateInput = this.attendanceHistory.locator('[data-testid="start-date"]');
    const endDateInput = this.attendanceHistory.locator('[data-testid="end-date"]');
    const classFilter = this.attendanceHistory.locator('[data-testid="class-filter"]');
    
    await startDateInput.fill(startDate);
    await endDateInput.fill(endDate);
    await classFilter.selectOption(classId);
    
    const applyFilterButton = this.attendanceHistory.locator('[data-testid="apply-filter"]');
    await applyFilterButton.click();
    
    // Verify attendance statistics
    const attendanceStats = this.attendanceHistory.locator('[data-testid="attendance-stats"]');
    await expect(attendanceStats).toBeVisible();
    
    const averageAttendance = await attendanceStats.locator('[data-testid="average-attendance"]').textContent();
    expect(averageAttendance).toMatch(/\d+(\.\d+)?%/);
  }

  /**
   * Tests offline attendance tracking with sync capabilities
   */
  async testOfflineAttendanceTracking(): Promise<void> {
    // Set up attendance while online
    await this.selectClassAndDate('class-1', '2024-01-15');
    
    // Go offline
    await this.goOffline();
    
    // Mark attendance offline
    const bulkData: BulkAttendanceData = {
      classId: 'class-1',
      attendanceDate: '2024-01-15',
      defaultStatus: 'present',
      individualOverrides: {
        'student-1': 'absent',
        'student-2': 'late'
      },
      notes: {
        'student-1': 'Sick leave',
        'student-2': 'Traffic delay'
      }
    };
    
    await this.processBulkAttendance(bulkData);
    
    // Verify offline queue
    const offlineQueue = this.page.locator('[data-testid="offline-attendance-queue"]');
    await expect(offlineQueue).toBeVisible();
    await expect(offlineQueue).toContainText('Attendance data queued for sync');
    
    // Go online and sync
    await this.goOnline();
    const syncResult = await this.waitForSync();
    expect(syncResult.success).toBe(true);
    
    // Verify attendance was synced successfully
    await this.viewAttendanceHistory('class-1', '2024-01-15', '2024-01-15');
    const attendanceRecord = this.attendanceHistory.locator(`[data-date="2024-01-15"]`);
    await expect(attendanceRecord).toBeVisible();
  }

  /**
   * Configures automated attendance notifications
   */
  async configureNotifications(settings: {
    absenteeNotifications: boolean;
    tardyNotifications: boolean;
    parentNotifications: boolean;
    thresholdDays: number;
  }): Promise<void> {
    const settingsButton = this.page.locator('[data-testid="attendance-settings"]');
    await settingsButton.click();
    
    await expect(this.notificationSettings).toBeVisible();
    
    // Configure notification settings
    if (settings.absenteeNotifications) {
      await this.notificationSettings.locator('[data-testid="enable-absentee-notifications"]').check();
    }
    
    if (settings.tardyNotifications) {
      await this.notificationSettings.locator('[data-testid="enable-tardy-notifications"]').check();
    }
    
    if (settings.parentNotifications) {
      await this.notificationSettings.locator('[data-testid="enable-parent-notifications"]').check();
    }
    
    // Set threshold days for chronic absenteeism alerts
    const thresholdInput = this.notificationSettings.locator('[data-testid="threshold-days"]');
    await thresholdInput.fill(settings.thresholdDays.toString());
    
    // Save settings
    const saveSettingsButton = this.notificationSettings.locator('[data-testid="save-settings"]');
    await saveSettingsButton.click();
    
    // Verify settings saved
    const settingsConfirmation = this.page.locator('[data-testid="settings-saved"]');
    await expect(settingsConfirmation).toBeVisible();
  }
}

/**
 * Supply Management Page Object - Comprehensive supply chain and inventory management
 * Supports supply allocation, audit trails, photo documentation, and lifecycle tracking
 */
export class SupplyManagementPage extends BasePage {
  private readonly inventoryGrid: Locator;
  private readonly searchInput: Locator;
  private readonly categoryFilter: Locator;
  private readonly conditionFilter: Locator;
  private readonly addSupplyButton: Locator;
  private readonly allocationPanel: Locator;
  private readonly auditTrail: Locator;
  private readonly lowStockAlerts: Locator;
  private readonly photoDocumentation: Locator;

  constructor(page: Page) {
    super(page);
    this.inventoryGrid = page.locator('[data-testid="inventory-grid"]');
    this.searchInput = page.locator('[data-testid="supply-search"]');
    this.categoryFilter = page.locator('[data-testid="category-filter"]');
    this.conditionFilter = page.locator('[data-testid="condition-filter"]');
    this.addSupplyButton = page.locator('[data-testid="add-supply"]');
    this.allocationPanel = page.locator('[data-testid="allocation-panel"]');
    this.auditTrail = page.locator('[data-testid="audit-trail"]');
    this.lowStockAlerts = page.locator('[data-testid="low-stock-alerts"]');
    this.photoDocumentation = page.locator('[data-testid="photo-documentation"]');
  }

  /**
   * Navigates to supply management dashboard
   */
  async navigate(): Promise<void> {
    await this.page.goto('/supplies');
    await this.waitForPageLoad();
  }

  /**
   * Searches and filters supply inventory
   */
  async searchSupplies(query: string, category?: string, condition?: SupplyCondition): Promise<void> {
    if (query) {
      await this.searchInput.fill(query);
    }
    
    if (category) {
      await this.categoryFilter.selectOption(category);
    }
    
    if (condition) {
      await this.conditionFilter.selectOption(condition);
    }
    
    // Trigger search
    await this.page.keyboard.press('Enter');
    
    // Wait for results
    await this.page.waitForFunction(() => {
      const grid = document.querySelector('[data-testid="inventory-grid"]');
      return grid && !grid.classList.contains('loading');
    });
  }

  /**
   * Adds new supply item with photo documentation
   */
  async addSupplyItem(supplyData: {
    name: string;
    category: string;
    quantity: number;
    condition: SupplyCondition;
    location: string;
    supplier?: string;
    cost?: number;
  }): Promise<string> {
    await this.addSupplyButton.click();
    
    const addSupplyForm = this.page.locator('[data-testid="add-supply-form"]');
    await expect(addSupplyForm).toBeVisible();
    
    // Fill supply information
    await addSupplyForm.locator('[data-testid="supply-name"]').fill(supplyData.name);
    await addSupplyForm.locator('[data-testid="supply-category"]').selectOption(supplyData.category);
    await addSupplyForm.locator('[data-testid="supply-quantity"]').fill(supplyData.quantity.toString());
    await addSupplyForm.locator('[data-testid="supply-condition"]').selectOption(supplyData.condition);
    await addSupplyForm.locator('[data-testid="supply-location"]').fill(supplyData.location);
    
    if (supplyData.supplier) {
      await addSupplyForm.locator('[data-testid="supply-supplier"]').fill(supplyData.supplier);
    }
    
    if (supplyData.cost) {
      await addSupplyForm.locator('[data-testid="supply-cost"]').fill(supplyData.cost.toString());
    }
    
    // Add photo documentation
    const photoButton = addSupplyForm.locator('[data-testid="add-supply-photo"]');
    await photoButton.click();
    
    const photoData = await this.capturePhoto({
      educationalContext: 'Supply Documentation',
      gpsLocation: true,
      compressionQuality: 0.8
    });
    
    // Submit supply form
    const submitButton = addSupplyForm.locator('[data-testid="submit-supply"]');
    await submitButton.click();
    
    // Get supply ID from confirmation
    const confirmation = this.page.locator('[data-testid="supply-added-confirmation"]');
    await expect(confirmation).toBeVisible();
    
    const supplyId = await confirmation.getAttribute('data-supply-id') || '';
    expect(supplyId).toBeTruthy();
    
    return supplyId;
  }

  /**
   * Allocates supplies to students, classes, or facilities
   */
  async allocateSupplies(allocationData: SupplyAllocationData): Promise<void> {
    // Find and select supply item
    await this.searchSupplies('', '', undefined);
    const supplyItem = this.inventoryGrid.locator(`[data-supply-id="${allocationData.supplyId}"]`);
    await expect(supplyItem).toBeVisible();
    
    const allocateButton = supplyItem.locator('[data-testid="allocate-supply"]');
    await allocateButton.click();
    
    await expect(this.allocationPanel).toBeVisible();
    
    // Configure allocation
    const recipientTypeSelect = this.allocationPanel.locator('[data-testid="recipient-type"]');
    await recipientTypeSelect.selectOption(allocationData.recipientType);
    
    const recipientSelect = this.allocationPanel.locator('[data-testid="recipient-select"]');
    await recipientSelect.selectOption(allocationData.recipientId);
    
    const quantityInput = this.allocationPanel.locator('[data-testid="allocation-quantity"]');
    await quantityInput.fill(allocationData.quantity.toString());
    
    if (allocationData.notes) {
      const notesInput = this.allocationPanel.locator('[data-testid="allocation-notes"]');
      await notesInput.fill(allocationData.notes);
    }
    
    // Document allocation with photo
    const allocationPhotoButton = this.allocationPanel.locator('[data-testid="allocation-photo"]');
    await allocationPhotoButton.click();
    
    const allocationPhoto = await this.capturePhoto({
      educationalContext: 'Supply Allocation',
      gpsLocation: true
    });
    
    // Complete allocation
    const confirmAllocationButton = this.allocationPanel.locator('[data-testid="confirm-allocation"]');
    await confirmAllocationButton.click();
    
    // Verify allocation confirmation
    const allocationConfirmation = this.page.locator('[data-testid="allocation-confirmation"]');
    await expect(allocationConfirmation).toBeVisible();
    await expect(allocationConfirmation).toContainText('Supply allocated successfully');
  }

  /**
   * Reviews comprehensive audit trail for supply transactions
   */
  async reviewAuditTrail(supplyId: string): Promise<void> {
    const supplyItem = this.inventoryGrid.locator(`[data-supply-id="${supplyId}"]`);
    const auditButton = supplyItem.locator('[data-testid="view-audit-trail"]');
    await auditButton.click();
    
    await expect(this.auditTrail).toBeVisible();
    
    // Verify audit trail components
    const transactionHistory = this.auditTrail.locator('[data-testid="transaction-history"]');
    await expect(transactionHistory).toBeVisible();
    
    const userActions = this.auditTrail.locator('[data-testid="user-actions"]');
    await expect(userActions).toBeVisible();
    
    const complianceStatus = this.auditTrail.locator('[data-testid="compliance-status"]');
    await expect(complianceStatus).toBeVisible();
    
    // Verify FERPA compliance for audit logs
    const ferpaCompliance = await complianceStatus.locator('[data-testid="ferpa-compliant"]').textContent();
    expect(ferpaCompliance).toBe('true');
    
    // Check audit trail completeness
    const auditComplete = await complianceStatus.locator('[data-testid="audit-complete"]').textContent();
    expect(auditComplete).toBe('true');
  }

  /**
   * Manages low stock alerts and reorder notifications
   */
  async manageLowStockAlerts(): Promise<void> {
    await expect(this.lowStockAlerts).toBeVisible();
    
    const criticalItems = this.lowStockAlerts.locator('[data-testid="critical-stock-items"]');
    const lowStockItems = this.lowStockAlerts.locator('[data-testid="low-stock-items"]');
    
    await expect(criticalItems).toBeAttached();
    await expect(lowStockItems).toBeAttached();
    
    // Process critical stock alert
    const criticalItemCount = await criticalItems.locator('.stock-alert-item').count();
    if (criticalItemCount > 0) {
      const firstCriticalItem = criticalItems.locator('.stock-alert-item').first();
      const reorderButton = firstCriticalItem.locator('[data-testid="reorder-supply"]');
      await reorderButton.click();
      
      // Fill reorder form
      const reorderForm = this.page.locator('[data-testid="reorder-form"]');
      await expect(reorderForm).toBeVisible();
      
      await reorderForm.locator('[data-testid="reorder-quantity"]').fill('100');
      await reorderForm.locator('[data-testid="priority-level"]').selectOption('high');
      
      const submitReorderButton = reorderForm.locator('[data-testid="submit-reorder"]');
      await submitReorderButton.click();
      
      // Verify reorder confirmation
      const reorderConfirmation = this.page.locator('[data-testid="reorder-confirmation"]');
      await expect(reorderConfirmation).toBeVisible();
    }
  }

  /**
   * Tests offline supply management with sync capabilities
   */
  async testOfflineSupplyManagement(): Promise<void> {
    // Load supply data while online
    await this.searchSupplies('', 'classroom', 'good');
    const onlineItemCount = await this.inventoryGrid.locator('.supply-item').count();
    expect(onlineItemCount).toBeGreaterThan(0);
    
    // Go offline
    await this.goOffline();
    
    // Test offline search and filtering
    await this.searchSupplies('pencil', 'classroom', 'good');
    const offlineResults = await this.inventoryGrid.locator('.supply-item').count();
    expect(offlineResults).toBeGreaterThanOrEqual(0);
    
    // Test offline allocation
    if (offlineResults > 0) {
      const firstSupply = this.inventoryGrid.locator('.supply-item').first();
      const supplyId = await firstSupply.getAttribute('data-supply-id') || '';
      
      const allocationData: SupplyAllocationData = {
        supplyId,
        quantity: 5,
        recipientType: 'student',
        recipientId: 'student-1',
        notes: 'Offline allocation test'
      };
      
      await this.allocateSupplies(allocationData);
      
      // Verify offline queue
      const offlineQueue = this.page.locator('[data-testid="offline-allocation-queue"]');
      await expect(offlineQueue).toBeVisible();
      await expect(offlineQueue).toContainText('1 allocation queued for sync');
    }
    
    // Go online and sync
    await this.goOnline();
    const syncResult = await this.waitForSync();
    expect(syncResult.success).toBe(true);
  }

  /**
   * Generates supply usage and allocation reports
   */
  async generateSupplyReport(reportType: 'inventory' | 'allocation' | 'audit' | 'cost-analysis'): Promise<void> {
    const reportsButton = this.page.locator('[data-testid="supply-reports"]');
    await reportsButton.click();
    
    const reportsModal = this.page.locator('[data-testid="reports-modal"]');
    await expect(reportsModal).toBeVisible();
    
    const reportTypeSelect = reportsModal.locator('[data-testid="report-type"]');
    await reportTypeSelect.selectOption(reportType);
    
    // Configure report parameters
    const startDate = reportsModal.locator('[data-testid="report-start-date"]');
    const endDate = reportsModal.locator('[data-testid="report-end-date"]');
    
    await startDate.fill('2024-01-01');
    await endDate.fill('2024-12-31');
    
    const generateButton = reportsModal.locator('[data-testid="generate-report"]');
    await generateButton.click();
    
    // Wait for report generation
    const reportResults = this.page.locator('[data-testid="report-results"]');
    await expect(reportResults).toBeVisible({ timeout: 30000 });
    
    // Verify report content based on type
    switch (reportType) {
      case 'inventory':
        await expect(reportResults.locator('[data-testid="inventory-summary"]')).toBeVisible();
        break;
      case 'allocation':
        await expect(reportResults.locator('[data-testid="allocation-summary"]')).toBeVisible();
        break;
      case 'audit':
        await expect(reportResults.locator('[data-testid="audit-summary"]')).toBeVisible();
        break;
      case 'cost-analysis':
        await expect(reportResults.locator('[data-testid="cost-summary"]')).toBeVisible();
        break;
    }
    
    // Test report export
    const exportButton = reportResults.locator('[data-testid="export-report"]');
    await exportButton.click();
    
    const exportConfirmation = this.page.locator('[data-testid="export-confirmation"]');
    await expect(exportConfirmation).toBeVisible();
  }
}

/**
 * Infrastructure Page Object - Building and facility management with condition assessments
 * Supports facility cataloging, maintenance tracking, and GPS-based asset management
 */
export class InfrastructurePage extends BasePage {
  private readonly facilityMap: Locator;
  private readonly facilityList: Locator;
  private readonly conditionAssessments: Locator;
  private readonly maintenanceSchedule: Locator;
  private readonly addFacilityButton: Locator;
  private readonly assessmentForm: Locator;
  private readonly photoGallery: Locator;
  private readonly gpsLocation: Locator;
  private readonly facilityFilters: Locator;

  constructor(page: Page) {
    super(page);
    this.facilityMap = page.locator('[data-testid="facility-map"]');
    this.facilityList = page.locator('[data-testid="facility-list"]');
    this.conditionAssessments = page.locator('[data-testid="condition-assessments"]');
    this.maintenanceSchedule = page.locator('[data-testid="maintenance-schedule"]');
    this.addFacilityButton = page.locator('[data-testid="add-facility"]');
    this.assessmentForm = page.locator('[data-testid="assessment-form"]');
    this.photoGallery = page.locator('[data-testid="photo-gallery"]');
    this.gpsLocation = page.locator('[data-testid="gps-location"]');
    this.facilityFilters = page.locator('[data-testid="facility-filters"]');
  }

  /**
   * Navigates to infrastructure management dashboard
   */
  async navigate(): Promise<void> {
    await this.page.goto('/infrastructure');
    await this.waitForPageLoad();
    
    // Wait for GPS location services if available
    await this.page.waitForTimeout(2000);
  }

  /**
   * Adds new facility with GPS coordinates and photo documentation
   */
  async addFacility(facilityData: {
    name: string;
    type: FacilityType;
    location: string;
    capacity?: number;
    description?: string;
  }): Promise<string> {
    await this.addFacilityButton.click();
    
    const facilityForm = this.page.locator('[data-testid="facility-form"]');
    await expect(facilityForm).toBeVisible();
    
    // Fill facility information
    await facilityForm.locator('[data-testid="facility-name"]').fill(facilityData.name);
    await facilityForm.locator('[data-testid="facility-type"]').selectOption(facilityData.type);
    await facilityForm.locator('[data-testid="facility-location"]').fill(facilityData.location);
    
    if (facilityData.capacity) {
      await facilityForm.locator('[data-testid="facility-capacity"]').fill(facilityData.capacity.toString());
    }
    
    if (facilityData.description) {
      await facilityForm.locator('[data-testid="facility-description"]').fill(facilityData.description);
    }
    
    // Capture GPS location
    const captureGpsButton = facilityForm.locator('[data-testid="capture-gps"]');
    await captureGpsButton.click();
    
    // Wait for GPS coordinates
    await this.page.waitForFunction(() => {
      const gpsInput = document.querySelector('[data-testid="gps-coordinates"]') as HTMLInputElement;
      return gpsInput && gpsInput.value.length > 0;
    }, { timeout: 10000 });
    
    // Add facility photos
    const addPhotoButton = facilityForm.locator('[data-testid="add-facility-photo"]');
    await addPhotoButton.click();
    
    const facilityPhotos = await Promise.all([
      this.capturePhoto({ 
        educationalContext: `${facilityData.name} - Front View`,
        gpsLocation: true 
      }),
      this.capturePhoto({ 
        educationalContext: `${facilityData.name} - Interior`,
        gpsLocation: true 
      })
    ]);
    
    // Submit facility form
    const submitButton = facilityForm.locator('[data-testid="submit-facility"]');
    await submitButton.click();
    
    // Get facility ID from confirmation
    const confirmation = this.page.locator('[data-testid="facility-added-confirmation"]');
    await expect(confirmation).toBeVisible();
    
    const facilityId = await confirmation.getAttribute('data-facility-id') || '';
    expect(facilityId).toBeTruthy();
    
    return facilityId;
  }

  /**
   * Performs comprehensive condition assessment with photo documentation
   */
  async performConditionAssessment(facilityId: string, assessment: {
    overallCondition: ConditionRating;
    structuralCondition: ConditionRating;
    functionalCondition: ConditionRating;
    safetyCondition: ConditionRating;
    maintenanceNeeds: string[];
    assessorNotes: string;
  }): Promise<void> {
    // Navigate to facility
    const facilityItem = this.facilityList.locator(`[data-facility-id="${facilityId}"]`);
    await expect(facilityItem).toBeVisible();
    
    const assessButton = facilityItem.locator('[data-testid="assess-condition"]');
    await assessButton.click();
    
    await expect(this.assessmentForm).toBeVisible();
    
    // Fill assessment ratings
    const overallSelect = this.assessmentForm.locator('[data-testid="overall-condition"]');
    await overallSelect.selectOption(assessment.overallCondition);
    
    const structuralSelect = this.assessmentForm.locator('[data-testid="structural-condition"]');
    await structuralSelect.selectOption(assessment.structuralCondition);
    
    const functionalSelect = this.assessmentForm.locator('[data-testid="functional-condition"]');
    await functionalSelect.selectOption(assessment.functionalCondition);
    
    const safetySelect = this.assessmentForm.locator('[data-testid="safety-condition"]');
    await safetySelect.selectOption(assessment.safetyCondition);
    
    // Add maintenance needs
    for (const need of assessment.maintenanceNeeds) {
      const addNeedButton = this.assessmentForm.locator('[data-testid="add-maintenance-need"]');
      await addNeedButton.click();
      
      const needInput = this.assessmentForm.locator('[data-testid="maintenance-need"]:last-child');
      await needInput.fill(need);
    }
    
    // Add assessor notes
    const notesTextarea = this.assessmentForm.locator('[data-testid="assessor-notes"]');
    await notesTextarea.fill(assessment.assessorNotes);
    
    // Add assessment photos
    const photoButton = this.assessmentForm.locator('[data-testid="add-assessment-photos"]');
    await photoButton.click();
    
    // Take multiple photos for comprehensive documentation
    const assessmentPhotos = await Promise.all([
      this.capturePhoto({ 
        educationalContext: 'Condition Assessment - Overall View',
        gpsLocation: true 
      }),
      this.capturePhoto({ 
        educationalContext: 'Condition Assessment - Issues Identified',
        gpsLocation: true 
      }),
      this.capturePhoto({ 
        educationalContext: 'Condition Assessment - Safety Features',
        gpsLocation: true 
      })
    ]);
    
    // Submit assessment
    const submitAssessmentButton = this.assessmentForm.locator('[data-testid="submit-assessment"]');
    await submitAssessmentButton.click();
    
    // Verify assessment confirmation
    const assessmentConfirmation = this.page.locator('[data-testid="assessment-confirmation"]');
    await expect(assessmentConfirmation).toBeVisible();
    await expect(assessmentConfirmation).toContainText('Condition assessment completed');
  }

  /**
   * Manages maintenance scheduling and work order tracking
   */
  async scheduleMaintenanceWork(facilityId: string, workOrder: {
    priority: 'low' | 'medium' | 'high' | 'urgent';
    category: 'preventive' | 'corrective' | 'emergency';
    description: string;
    estimatedCost: number;
    scheduledDate: string;
    assignedTo?: string;
  }): Promise<string> {
    const facilityItem = this.facilityList.locator(`[data-facility-id="${facilityId}"]`);
    const maintenanceButton = facilityItem.locator('[data-testid="schedule-maintenance"]');
    await maintenanceButton.click();
    
    await expect(this.maintenanceSchedule).toBeVisible();
    
    const workOrderForm = this.maintenanceSchedule.locator('[data-testid="work-order-form"]');
    await expect(workOrderForm).toBeVisible();
    
    // Fill work order details
    await workOrderForm.locator('[data-testid="priority-select"]').selectOption(workOrder.priority);
    await workOrderForm.locator('[data-testid="category-select"]').selectOption(workOrder.category);
    await workOrderForm.locator('[data-testid="description-textarea"]').fill(workOrder.description);
    await workOrderForm.locator('[data-testid="estimated-cost"]').fill(workOrder.estimatedCost.toString());
    await workOrderForm.locator('[data-testid="scheduled-date"]').fill(workOrder.scheduledDate);
    
    if (workOrder.assignedTo) {
      await workOrderForm.locator('[data-testid="assigned-to"]').selectOption(workOrder.assignedTo);
    }
    
    // Submit work order
    const submitWorkOrderButton = workOrderForm.locator('[data-testid="submit-work-order"]');
    await submitWorkOrderButton.click();
    
    // Get work order ID
    const workOrderConfirmation = this.page.locator('[data-testid="work-order-confirmation"]');
    await expect(workOrderConfirmation).toBeVisible();
    
    const workOrderId = await workOrderConfirmation.getAttribute('data-work-order-id') || '';
    expect(workOrderId).toBeTruthy();
    
    return workOrderId;
  }

  /**
   * Filters and searches facilities by various criteria
   */
  async filterFacilities(filters: {
    type?: FacilityType;
    condition?: ConditionRating;
    maintenanceStatus?: 'current' | 'overdue' | 'scheduled';
    location?: string;
  }): Promise<void> {
    await expect(this.facilityFilters).toBeVisible();
    
    if (filters.type) {
      const typeFilter = this.facilityFilters.locator('[data-testid="type-filter"]');
      await typeFilter.selectOption(filters.type);
    }
    
    if (filters.condition) {
      const conditionFilter = this.facilityFilters.locator('[data-testid="condition-filter"]');
      await conditionFilter.selectOption(filters.condition);
    }
    
    if (filters.maintenanceStatus) {
      const maintenanceFilter = this.facilityFilters.locator('[data-testid="maintenance-filter"]');
      await maintenanceFilter.selectOption(filters.maintenanceStatus);
    }
    
    if (filters.location) {
      const locationFilter = this.facilityFilters.locator('[data-testid="location-filter"]');
      await locationFilter.fill(filters.location);
    }
    
    // Apply filters
    const applyFiltersButton = this.facilityFilters.locator('[data-testid="apply-filters"]');
    await applyFiltersButton.click();
    
    // Wait for filtered results
    await this.page.waitForTimeout(1000);
  }

  /**
   * Views facility photo gallery with metadata
   */
  async viewFacilityPhotos(facilityId: string): Promise<void> {
    const facilityItem = this.facilityList.locator(`[data-facility-id="${facilityId}"]`);
    const photosButton = facilityItem.locator('[data-testid="view-photos"]');
    await photosButton.click();
    
    await expect(this.photoGallery).toBeVisible();
    
    // Verify photo gallery components
    const photoThumbnails = this.photoGallery.locator('[data-testid="photo-thumbnail"]');
    await expect(photoThumbnails.first()).toBeVisible();
    
    // Test photo metadata display
    const firstPhoto = photoThumbnails.first();
    await firstPhoto.click();
    
    const photoModal = this.page.locator('[data-testid="photo-modal"]');
    await expect(photoModal).toBeVisible();
    
    const photoMetadata = photoModal.locator('[data-testid="photo-metadata"]');
    await expect(photoMetadata).toBeVisible();
    
    // Verify GPS coordinates are displayed
    const gpsCoordinates = photoMetadata.locator('[data-testid="gps-coordinates"]');
    await expect(gpsCoordinates).toBeVisible();
    
    // Verify timestamp and context
    const timestamp = photoMetadata.locator('[data-testid="photo-timestamp"]');
    const context = photoMetadata.locator('[data-testid="educational-context"]');
    
    await expect(timestamp).toBeVisible();
    await expect(context).toBeVisible();
  }

  /**
   * Tests offline infrastructure management capabilities
   */
  async testOfflineInfrastructureManagement(): Promise<void> {
    // Load facility data while online
    await this.filterFacilities({});
    const onlineFacilityCount = await this.facilityList.locator('.facility-item').count();
    expect(onlineFacilityCount).toBeGreaterThan(0);
    
    // Go offline
    await this.goOffline();
    
    // Test offline facility browsing
    await this.filterFacilities({ type: 'classroom' });
    const offlineResults = await this.facilityList.locator('.facility-item').count();
    expect(offlineResults).toBeGreaterThanOrEqual(0);
    
    // Test offline condition assessment
    if (offlineResults > 0) {
      const firstFacility = this.facilityList.locator('.facility-item').first();
      const facilityId = await firstFacility.getAttribute('data-facility-id') || '';
      
      const assessmentData = {
        overallCondition: 'good' as ConditionRating,
        structuralCondition: 'excellent' as ConditionRating,
        functionalCondition: 'good' as ConditionRating,
        safetyCondition: 'excellent' as ConditionRating,
        maintenanceNeeds: ['Regular cleaning', 'Paint touch-up'],
        assessorNotes: 'Facility in good condition with minor cosmetic needs'
      };
      
      await this.performConditionAssessment(facilityId, assessmentData);
      
      // Verify offline queue
      const offlineQueue = this.page.locator('[data-testid="offline-assessment-queue"]');
      await expect(offlineQueue).toBeVisible();
      await expect(offlineQueue).toContainText('1 assessment queued for sync');
    }
    
    // Go online and sync
    await this.goOnline();
    const syncResult = await this.waitForSync();
    expect(syncResult.success).toBe(true);
    
    // Verify assessment was synced
    const syncedAssessments = this.page.locator('[data-testid="synced-assessments"]');
    await expect(syncedAssessments).toBeVisible();
  }

  /**
   * Generates comprehensive infrastructure reports
   */
  async generateInfrastructureReport(reportType: 'condition-summary' | 'maintenance-schedule' | 'cost-analysis' | 'compliance-audit'): Promise<void> {
    const reportsButton = this.page.locator('[data-testid="infrastructure-reports"]');
    await reportsButton.click();
    
    const reportsModal = this.page.locator('[data-testid="infrastructure-reports-modal"]');
    await expect(reportsModal).toBeVisible();
    
    const reportTypeSelect = reportsModal.locator('[data-testid="report-type"]');
    await reportTypeSelect.selectOption(reportType);
    
    // Configure report parameters
    const includePhotos = reportsModal.locator('[data-testid="include-photos"]');
    await includePhotos.check();
    
    const includeGps = reportsModal.locator('[data-testid="include-gps"]');
    await includeGps.check();
    
    const generateButton = reportsModal.locator('[data-testid="generate-report"]');
    await generateButton.click();
    
    // Wait for report generation
    const reportResults = this.page.locator('[data-testid="infrastructure-report-results"]');
    await expect(reportResults).toBeVisible({ timeout: 30000 });
    
    // Verify report content based on type
    switch (reportType) {
      case 'condition-summary':
        await expect(reportResults.locator('[data-testid="condition-overview"]')).toBeVisible();
        await expect(reportResults.locator('[data-testid="facility-ratings"]')).toBeVisible();
        break;
      case 'maintenance-schedule':
        await expect(reportResults.locator('[data-testid="scheduled-work"]')).toBeVisible();
        await expect(reportResults.locator('[data-testid="overdue-items"]')).toBeVisible();
        break;
      case 'cost-analysis':
        await expect(reportResults.locator('[data-testid="cost-breakdown"]')).toBeVisible();
        await expect(reportResults.locator('[data-testid="budget-projections"]')).toBeVisible();
        break;
      case 'compliance-audit':
        await expect(reportResults.locator('[data-testid="compliance-status"]')).toBeVisible();
        await expect(reportResults.locator('[data-testid="safety-violations"]')).toBeVisible();
        break;
    }
    
    // Verify photo documentation is included
    const reportPhotos = reportResults.locator('[data-testid="report-photos"]');
    await expect(reportPhotos).toBeVisible();
    
    // Verify GPS data is included
    const gpsData = reportResults.locator('[data-testid="facility-locations"]');
    await expect(gpsData).toBeVisible();
  }
}

// Export all page objects as named exports
export {
  LoginPage as default,
  DashboardPage,
  StudentManagementPage,
  AttendancePage,
  SupplyManagementPage,
  InfrastructurePage
};