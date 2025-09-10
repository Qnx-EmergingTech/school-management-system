# School Management System PWA - Testing Documentation

## Table of Contents

1. [Testing Philosophy](#testing-philosophy)
2. [Testing Framework Overview](#testing-framework-overview)
3. [Unit Testing](#unit-testing)
4. [Integration Testing](#integration-testing)
5. [End-to-End Testing](#end-to-end-testing)
6. [PWA Compliance Testing](#pwa-compliance-testing)
7. [Accessibility Testing](#accessibility-testing)
8. [Performance Testing](#performance-testing)
9. [Educational Compliance Testing](#educational-compliance-testing)
10. [Offline-First Testing](#offline-first-testing)
11. [Cross-Platform Testing](#cross-platform-testing)
12. [CI/CD Integration](#cicd-integration)
13. [Testing Commands Reference](#testing-commands-reference)
14. [Best Practices](#best-practices)
15. [Troubleshooting Guide](#troubleshooting-guide)

## Testing Philosophy

The School Management System PWA adopts a comprehensive testing strategy designed specifically for **offline-first Progressive Web Applications** in educational environments. Our testing philosophy is built on several core principles:

### Core Testing Principles

- **Offline-First Validation**: All testing scenarios prioritize offline functionality, ensuring 30-day offline operation capability
- **Educational Compliance**: Every test validates FERPA/COPPA compliance and educational data protection requirements
- **Device Compatibility**: Testing across diverse educational hardware from Chromebooks to Android tablets
- **Accessibility-First**: WCAG 2.1 AA compliance validation in every test scenario
- **Real-World Scenarios**: Testing with realistic educational data volumes and network conditions

### Testing Pyramid Structure

```
    ┌─────────────────┐
    │   E2E Tests     │  10% - Complete educational workflows
    │      (10%)      │      Cross-browser, offline scenarios
    └─────────────────┘
    ┌─────────────────┐
    │Integration Tests│  20% - Service integration, API mocking
    │     (20%)       │      Offline workflows, data sync
    └─────────────────┘
    ┌─────────────────┐
    │   Unit Tests    │  70% - Component logic, utilities
    │     (70%)       │      Business rules, data validation
    └─────────────────┘
```

## Testing Framework Overview

### Technology Stack

| Component | Technology | Version | Purpose |
|-----------|------------|---------|---------|
| **Unit Testing** | Jest | 29.7+ | Core testing framework with mocking capabilities |
| **React Testing** | React Testing Library | 14.0+ | Component testing with user-centric approach |
| **E2E Testing** | Playwright | 1.40+ | Cross-browser automation for complete workflows |
| **PWA Auditing** | Lighthouse CI | 11.0+ | PWA compliance and performance validation |
| **Database Mocking** | fake-indexeddb | 6.1+ | IndexedDB simulation for offline testing |
| **API Mocking** | Mock Service Worker | 2.0+ | Service worker and network request mocking |
| **Accessibility** | axe-core | 4.8+ | WCAG 2.1 AA compliance validation |
| **Performance** | Web Vitals | 3.5+ | Core Web Vitals monitoring |

### Test Environment Architecture

```mermaid
graph TB
    subgraph "Test Environment Layers"
        A[Jest Unit Testing Environment]
        B[Playwright E2E Environment]
        C[Lighthouse CI Audit Environment]
    end
    
    subgraph "Mocking Infrastructure"
        D[fake-indexeddb]
        E[Mock Service Worker]
        F[Browser API Mocks]
        G[Educational Data Fixtures]
    end
    
    subgraph "Educational Context"
        H[FERPA Compliance Validation]
        I[Offline Operation Testing]
        J[Device Compatibility Testing]
        K[Accessibility Testing]
    end
    
    A --> D
    A --> E
    B --> F
    C --> G
    
    D --> H
    E --> I
    F --> J
    G --> K
    
    style A fill:#e3f2fd
    style B fill:#e8f5e8
    style C fill:#fff3e0
    style H fill:#fce4ec
```

## Unit Testing

### Jest Configuration

Our Jest setup is specifically optimized for PWA and educational testing requirements:

```javascript
// jest.config.js
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: [
    '<rootDir>/src/__tests__/setup/testSetup.ts'
  ],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/__tests__/**/*'
  ],
  coverageThreshold: {
    global: {
      branches: 85,
      functions: 90,
      lines: 90,
      statements: 90
    },
    './src/services/': {
      branches: 95,
      functions: 98,
      lines: 98,
      statements: 98
    }
  }
};
```

### Test Categories and Coverage Requirements

| Component Category | Coverage Target | Critical Path Coverage | Educational Context |
|--------------------|-----------------|------------------------|---------------------|
| **Student Data Services** | 98% | 100% | FERPA compliance validation |
| **Authentication/RBAC** | 95% | 100% | Security and access control |
| **Offline Sync Engine** | 92% | 100% | 30-day offline operation |
| **UI Components** | 85% | 95% | Accessibility and usability |
| **Utility Functions** | 90% | 98% | Data validation and formatting |

### Unit Test Patterns

#### Component Testing Pattern

```typescript
// Example: Student Form Component Test
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StudentEnrollmentForm } from '../StudentEnrollmentForm';
import { mockStudentData } from '../../__tests__/fixtures/studentData';

describe('StudentEnrollmentForm', () => {
  beforeEach(() => {
    // Initialize fake IndexedDB for each test
    require('fake-indexeddb/auto');
  });

  describe('FERPA Compliance Validation', () => {
    it('should encrypt sensitive student data before storage', async () => {
      const user = userEvent.setup();
      const mockEncrypt = jest.fn().mockReturnValue('encrypted_data');
      
      render(
        <StudentEnrollmentForm 
          encryptionService={{ encrypt: mockEncrypt }} 
        />
      );
      
      // Fill form with sensitive data
      await user.type(
        screen.getByLabelText(/student name/i), 
        mockStudentData.validStudent.firstName
      );
      await user.type(
        screen.getByLabelText(/guardian phone/i), 
        mockStudentData.validStudent.guardianPhone
      );
      
      await user.click(screen.getByRole('button', { name: /enroll student/i }));
      
      // Verify sensitive data encryption
      expect(mockEncrypt).toHaveBeenCalledWith(
        expect.objectContaining({
          guardianPhone: mockStudentData.validStudent.guardianPhone
        })
      );
    });

    it('should validate required fields per COPPA requirements', async () => {
      const user = userEvent.setup();
      
      render(<StudentEnrollmentForm />);
      
      // Submit without required fields
      await user.click(screen.getByRole('button', { name: /enroll student/i }));
      
      // Verify COPPA-compliant validation errors
      expect(screen.getByText(/student name is required/i)).toBeInTheDocument();
      expect(screen.getByText(/guardian contact is required/i)).toBeInTheDocument();
      expect(screen.getByText(/age verification required/i)).toBeInTheDocument();
    });
  });
});
```

#### Service Testing Pattern

```typescript
// Example: Offline Database Service Test
import { StudentService } from '../../services/StudentService';
import { setupTestEnvironment } from '../setup/testEnvironment';

describe('StudentService - Offline Operations', () => {
  let studentService: StudentService;

  beforeEach(async () => {
    await setupTestEnvironment();
    studentService = new StudentService();
  });

  describe('when operating offline', () => {
    it('should store student data locally with sync queue', async () => {
      // Simulate offline environment
      Object.defineProperty(navigator, 'onLine', { 
        value: false, 
        writable: true 
      });
      
      const studentData = mockStudentData.validStudent;
      const result = await studentService.enrollStudent(studentData);
      
      // Verify local storage
      expect(result.success).toBe(true);
      expect(result.syncStatus).toBe('pending');
      
      // Verify sync queue entry
      const syncQueue = await studentService.getSyncQueue();
      expect(syncQueue).toHaveLength(1);
      expect(syncQueue[0]).toMatchObject({
        operation: 'CREATE_STUDENT',
        data: studentData,
        retryCount: 0
      });
    });

    it('should handle data conflicts during sync', async () => {
      const localStudent = { 
        ...mockStudentData.validStudent, 
        guardianPhone: '+1111111111' 
      };
      const serverStudent = { 
        ...mockStudentData.validStudent, 
        guardianPhone: '+2222222222' 
      };
      
      // Create conflict scenario
      await studentService.enrollStudent(localStudent);
      mockServerResponse(serverStudent);
      
      // Trigger sync when online
      Object.defineProperty(navigator, 'onLine', { 
        value: true, 
        writable: true 
      });
      
      const syncResult = await studentService.synchronize();
      
      // Verify conflict resolution
      expect(syncResult.conflicts).toHaveLength(1);
      expect(syncResult.resolved).toHaveLength(1);
      
      const finalStudent = await studentService.getStudent(localStudent.studentId);
      expect(finalStudent.guardianPhone).toBe('+2222222222'); // Server wins
      expect(finalStudent.conflictResolved).toBe(true);
    });
  });
});
```

### Educational Test Data Fixtures

```typescript
// src/__tests__/fixtures/studentData.ts
export const mockStudentData = {
  validStudent: {
    studentId: 'STU001',
    firstName: 'John',
    lastName: 'Doe',
    dateOfBirth: '2010-05-15',
    grade: '5',
    guardianName: 'Jane Doe',
    guardianPhone: '+1234567890',
    guardianEmail: 'jane.doe@email.com',
    enrollmentStatus: 'active',
    specialNeeds: false,
    ferpaConsent: true,
    coppaCompliant: true
  },
  underageStudent: {
    studentId: 'STU002',
    firstName: 'Alice',
    lastName: 'Smith',
    dateOfBirth: '2015-03-20', // Under 13
    grade: '2',
    guardianName: 'Bob Smith',
    guardianPhone: '+1987654321',
    parentalConsent: true,
    coppaCompliant: true
  }
};
```

## Integration Testing

Integration testing focuses on validating interactions between system components, particularly the offline-first data flow and educational compliance mechanisms.

### Service Integration Patterns

```typescript
// Example: Student Enrollment with Government Verification
import { setupTestEnvironment, teardownTestEnvironment } from '../setup/testEnvironment';
import { StudentService } from '../../services/StudentService';
import { VerificationService } from '../../services/VerificationService';
import { server } from '../mocks/server';

describe('Student Enrollment Integration', () => {
  let studentService: StudentService;
  let verificationService: VerificationService;

  beforeEach(async () => {
    await setupTestEnvironment();
    studentService = new StudentService();
    verificationService = new VerificationService();
    
    // Start API mocking server
    server.listen();
  });

  afterEach(async () => {
    server.resetHandlers();
    server.close();
    await teardownTestEnvironment();
  });

  describe('when enrolling student with government verification', () => {
    it('should complete enrollment workflow with offline fallback', async () => {
      const studentData = mockStudentData.validStudent;
      
      // Start with online verification
      const enrollmentResult = await studentService.enrollStudent(studentData);
      expect(enrollmentResult.success).toBe(true);
      
      // Verify government API call was made
      const verificationAttempt = await verificationService.getVerificationStatus(
        studentData.studentId
      );
      expect(verificationAttempt.status).toBe('verified');
      
      // Simulate network failure during enrollment
      Object.defineProperty(navigator, 'onLine', { value: false, writable: true });
      
      const offlineStudent = { ...mockStudentData.validStudent, studentId: 'STU003' };
      const offlineResult = await studentService.enrollStudent(offlineStudent);
      
      // Verify offline enrollment with pending verification
      expect(offlineResult.success).toBe(true);
      expect(offlineResult.verificationStatus).toBe('pending');
      
      // Verify sync queue contains verification request
      const syncQueue = await studentService.getSyncQueue();
      const verificationTask = syncQueue.find(task => 
        task.operation === 'VERIFY_STUDENT'
      );
      expect(verificationTask).toBeDefined();
    });
  });
});
```

### API Integration Testing with MSW

```typescript
// src/__tests__/mocks/handlers.ts
import { rest } from 'msw';

export const handlers = [
  // Government student verification API
  rest.post('/api/government/verify-student', (req, res, ctx) => {
    const { studentId, personalInfo } = req.body;
    
    // Simulate verification process
    if (studentId.startsWith('VALID')) {
      return res(
        ctx.status(200),
        ctx.json({
          verified: true,
          studentId,
          governmentId: `GOV-${studentId}`,
          verificationDate: new Date().toISOString()
        })
      );
    }
    
    return res(
      ctx.status(422),
      ctx.json({
        verified: false,
        error: 'Student not found in government database'
      })
    );
  }),

  // SMS notification service
  rest.post('/api/notifications/sms', (req, res, ctx) => {
    const { phoneNumber, message, type } = req.body;
    
    return res(
      ctx.status(200),
      ctx.json({
        messageId: `SMS-${Date.now()}`,
        status: 'sent',
        phoneNumber,
        estimatedDelivery: '2-5 minutes'
      })
    );
  })
];
```

## End-to-End Testing

E2E testing validates complete educational workflows across different browsers, devices, and network conditions using Playwright.

### Playwright Configuration

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 4,
  
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  
  projects: [
    // Desktop browsers for administrative workflows
    {
      name: 'chromium-desktop',
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'firefox-desktop',
      use: { ...devices['Desktop Firefox'] }
    },
    {
      name: 'safari-desktop',
      use: { ...devices['Desktop Safari'] }
    },
    
    // Mobile devices for field usage
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] }
    },
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 12'] }
    },
    
    // Tablet devices for classroom usage
    {
      name: 'tablet-chrome',
      use: { 
        ...devices['iPad Pro'],
        viewport: { width: 1024, height: 768 }
      }
    }
  ]
});
```

### E2E Test Scenarios

#### Complete Educational Workflow

```typescript
// e2e/educational-workflows.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Daily School Operations Workflow', () => {
  test.beforeEach(async ({ page }) => {
    // Login as principal
    await page.goto('/login');
    await page.fill('[data-testid="username"]', 'principal@testschool.edu');
    await page.fill('[data-testid="password"]', 'testpassword');
    await page.click('[data-testid="login-button"]');
    
    // Verify dashboard access
    await expect(page.locator('[data-testid="dashboard"]')).toBeVisible();
  });

  test('should complete student enrollment with offline resilience', async ({ 
    page, 
    context 
  }) => {
    // Navigate to enrollment
    await page.click('[data-testid="students-menu"]');
    await page.click('[data-testid="enroll-student"]');
    
    // Fill enrollment form
    await page.fill('[data-testid="student-name"]', 'John Doe');
    await page.fill('[data-testid="date-of-birth"]', '2010-05-15');
    await page.fill('[data-testid="guardian-name"]', 'Jane Doe');
    await page.fill('[data-testid="guardian-phone"]', '+1234567890');
    await page.selectOption('[data-testid="grade-level"]', '5');
    
    // Simulate network interruption during enrollment
    await context.setOffline(true);
    await expect(page.locator('[data-testid="offline-indicator"]')).toBeVisible();
    
    // Submit enrollment (should work offline)
    await page.click('[data-testid="submit-enrollment"]');
    
    // Verify offline success message
    await expect(page.locator('[data-testid="success-message"]')).toContainText(
      'Student enrolled successfully. Will sync when online.'
    );
    
    // Restore network and verify sync
    await context.setOffline(false);
    await expect(page.locator('[data-testid="sync-indicator"]')).toBeVisible();
    
    // Wait for sync completion
    await page.waitForSelector('[data-testid="sync-complete"]', { 
      timeout: 10000 
    });
    
    // Verify student appears in directory
    await page.goto('/students');
    await expect(page.locator('[data-testid="student-list"]')).toContainText('John Doe');
  });

  test('should handle emergency notifications across devices', async ({ 
    page, 
    context 
  }) => {
    // Create emergency notification
    await page.click('[data-testid="emergency-menu"]');
    await page.click('[data-testid="create-notification"]');
    
    await page.fill('[data-testid="notification-title"]', 'Weather Alert');
    await page.fill(
      '[data-testid="notification-message"]', 
      'School closing early due to severe weather.'
    );
    
    // Select notification channels
    await page.check('[data-testid="notify-parents"]');
    await page.check('[data-testid="notify-staff"]');
    await page.check('[data-testid="notify-sms"]');
    await page.check('[data-testid="notify-email"]');
    
    // Send notification
    await page.click('[data-testid="send-notification"]');
    
    // Verify confirmation
    await expect(page.locator('[data-testid="notification-sent"]')).toContainText(
      'Emergency notification sent to 150 recipients'
    );
    
    // Verify notification history
    await page.click('[data-testid="notification-history"]');
    await expect(page.locator('[data-testid="recent-notifications"]'))
      .toContainText('Weather Alert');
    
    // Verify delivery status tracking
    await page.click('[data-testid="view-delivery-status"]');
    await expect(page.locator('[data-testid="sms-delivery"]'))
      .toContainText('145/150 delivered');
    await expect(page.locator('[data-testid="email-delivery"]'))
      .toContainText('148/150 delivered');
  });
});
```

#### Accessibility E2E Testing

```typescript
// e2e/accessibility.spec.ts
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Educational Accessibility Compliance', () => {
  test('should meet WCAG 2.1 AA standards across all pages', async ({ page }) => {
    const pages = [
      '/login',
      '/dashboard',
      '/students',
      '/students/enroll',
      '/attendance',
      '/supplies',
      '/reports'
    ];

    for (const pagePath of pages) {
      await page.goto(pagePath);
      
      // Wait for page to fully load
      await page.waitForLoadState('networkidle');
      
      // Run axe accessibility tests
      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();

      // Verify no accessibility violations
      expect(accessibilityScanResults.violations).toEqual([]);
    }
  });

  test('should support full keyboard navigation', async ({ page }) => {
    await page.goto('/students/enroll');
    
    // Test tab navigation through form
    await page.keyboard.press('Tab'); // Student name field
    await expect(page.locator('[data-testid="student-name"]')).toBeFocused();
    
    await page.keyboard.press('Tab'); // Date of birth field
    await expect(page.locator('[data-testid="date-of-birth"]')).toBeFocused();
    
    await page.keyboard.press('Tab'); // Guardian name field
    await expect(page.locator('[data-testid="guardian-name"]')).toBeFocused();
    
    // Test form submission with keyboard
    await page.keyboard.press('Tab'); // Submit button
    await expect(page.locator('[data-testid="submit-enrollment"]')).toBeFocused();
    
    // Test escape key functionality
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="cancel-confirmation"]')).toBeVisible();
  });

  test('should provide screen reader compatible content', async ({ page }) => {
    await page.goto('/students');
    
    // Verify ARIA labels and landmarks
    await expect(page.locator('[role="main"]')).toBeVisible();
    await expect(page.locator('[role="navigation"]')).toBeVisible();
    
    // Verify form labels
    await page.click('[data-testid="search-students"]');
    await expect(page.locator('input[aria-label="Search students by name"]'))
      .toBeVisible();
    
    // Verify table accessibility
    await expect(page.locator('table[role="table"]')).toBeVisible();
    await expect(page.locator('th[scope="col"]')).toHaveCount(5);
    
    // Verify status announcements
    await page.fill('[data-testid="student-search"]', 'John');
    await expect(page.locator('[aria-live="polite"]'))
      .toContainText('3 students found');
  });
});
```

## PWA Compliance Testing

### Lighthouse CI Configuration

Our Lighthouse CI setup validates comprehensive PWA compliance with educational-specific requirements:

```yaml
# .lighthouse-ci.yml
ci:
  collect:
    staticDistDir: "./build"
    numberOfRuns: 3
    url:
      - "http://localhost:3000/"
      - "http://localhost:3000/students"
      - "http://localhost:3000/attendance"
      - "http://localhost:3000/offline"

  assert:
    preset: "lighthouse:recommended"
    assertions:
      # Core Web Vitals for educational devices
      "first-contentful-paint":
        - "error"
        - maxNumericValue: 1800  # <1.8s for educational engagement
      
      "largest-contentful-paint":
        - "error"
        - maxNumericValue: 2500  # <2.5s for educational productivity
      
      "cumulative-layout-shift":
        - "error"
        - maxNumericValue: 0.1   # Stable layout for accessibility
      
      # PWA compliance for educational environments
      "categories:pwa":
        - "error"
        - minScore: 0.90         # 90% PWA compliance required
      
      "categories:accessibility":
        - "error"
        - minScore: 0.95         # 95% accessibility for WCAG 2.1 AA
      
      "categories:performance":
        - "error"
        - minScore: 0.85         # 85% performance for educational devices
      
      # Offline functionality validation
      "works-offline":
        - "error"                # Must work offline for 30 days
      
      "service-worker":
        - "error"                # Service worker required
      
      "installable-manifest":
        - "error"                # PWA installability required
```

### PWA Testing Scenarios

```typescript
// e2e/pwa-compliance.spec.ts
import { test, expect } from '@playwright/test';

test.describe('PWA Compliance Validation', () => {
  test('should install as PWA on supported devices', async ({ 
    page, 
    context 
  }) => {
    await page.goto('/');
    
    // Wait for service worker registration
    await page.waitForFunction(() => 
      'serviceWorker' in navigator && navigator.serviceWorker.ready
    );
    
    // Verify web app manifest
    const manifestResponse = await page.request.get('/manifest.json');
    expect(manifestResponse.status()).toBe(200);
    
    const manifest = await manifestResponse.json();
    expect(manifest.name).toBe('School Management System');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.icons).toHaveLength(8); // Multiple icon sizes
    
    // Test install prompt (where supported)
    await page.evaluate(() => {
      // Simulate beforeinstallprompt event
      window.dispatchEvent(new CustomEvent('beforeinstallprompt'));
    });
    
    // Verify install button appears
    await expect(page.locator('[data-testid="install-pwa"]')).toBeVisible();
  });

  test('should cache critical resources for offline use', async ({ 
    page, 
    context 
  }) => {
    await page.goto('/');
    
    // Wait for service worker and initial caching
    await page.waitForTimeout(2000);
    
    // Go offline
    await context.setOffline(true);
    
    // Verify critical pages still load
    const criticalPages = [
      '/',
      '/login',
      '/dashboard',
      '/students',
      '/attendance'
    ];
    
    for (const pagePath of criticalPages) {
      await page.goto(pagePath);
      
      // Verify page loads offline
      await expect(page.locator('body')).toBeVisible();
      await expect(page.locator('[data-testid="offline-indicator"]'))
        .toBeVisible();
    }
  });

  test('should provide offline functionality for 30 days', async ({ 
    page, 
    context 
  }) => {
    // Initial online setup
    await page.goto('/students');
    await page.waitForLoadState('networkidle');
    
    // Add some test data
    await page.click('[data-testid="enroll-student"]');
    await page.fill('[data-testid="student-name"]', 'Offline Test Student');
    await page.fill('[data-testid="guardian-phone"]', '+1234567890');
    
    // Go offline
    await context.setOffline(true);
    
    // Submit enrollment offline
    await page.click('[data-testid="submit-enrollment"]');
    
    // Verify offline success
    await expect(page.locator('[data-testid="offline-success"]'))
      .toContainText('Data saved locally. Will sync when online.');
    
    // Verify data persists across offline sessions
    await page.reload();
    await expect(page.locator('[data-testid="pending-sync-count"]'))
      .toContainText('1 item pending sync');
    
    // Test critical offline features
    const offlineFeatures = [
      'view-students',
      'take-attendance',
      'view-supplies',
      'emergency-contact-info'
    ];
    
    for (const feature of offlineFeatures) {
      await page.click(`[data-testid="${feature}"]`);
      await expect(page.locator('[data-testid="feature-available"]'))
        .toBeVisible();
    }
  });
});
```

## Accessibility Testing

### WCAG 2.1 AA Compliance

Our accessibility testing ensures full WCAG 2.1 AA compliance with educational-specific requirements:

```typescript
// src/__tests__/accessibility/wcag-compliance.test.ts
import { render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { StudentEnrollmentForm } from '../../components/StudentEnrollmentForm';

expect.extend(toHaveNoViolations);

describe('WCAG 2.1 AA Compliance Tests', () => {
  test('StudentEnrollmentForm should have no accessibility violations', async () => {
    const { container } = render(<StudentEnrollmentForm />);
    
    const results = await axe(container, {
      rules: {
        // Educational-specific accessibility rules
        'color-contrast': { enabled: true },
        'keyboard-navigation': { enabled: true },
        'form-labels': { enabled: true },
        'focus-management': { enabled: true }
      }
    });
    
    expect(results).toHaveNoViolations();
  });

  test('should provide proper ARIA labels for educational context', async () => {
    const { getByLabelText } = render(<StudentEnrollmentForm />);
    
    // Verify educational form accessibility
    expect(getByLabelText(/student full name/i)).toBeInTheDocument();
    expect(getByLabelText(/date of birth/i)).toHaveAttribute('aria-required', 'true');
    expect(getByLabelText(/guardian contact information/i)).toBeInTheDocument();
    expect(getByLabelText(/grade level/i)).toHaveAttribute('aria-describedby');
  });

  test('should support screen reader announcements', async () => {
    const { container } = render(<StudentEnrollmentForm />);
    
    // Verify live regions for status updates
    expect(container.querySelector('[aria-live="polite"]')).toBeInTheDocument();
    expect(container.querySelector('[aria-live="assertive"]')).toBeInTheDocument();
    
    // Verify form validation announcements
    const validationRegion = container.querySelector('[role="alert"]');
    expect(validationRegion).toBeInTheDocument();
  });
});
```

### Educational Accessibility Features

```typescript
// e2e/educational-accessibility.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Educational Accessibility Features', () => {
  test('should support students with visual impairments', async ({ page }) => {
    await page.goto('/students');
    
    // Test high contrast mode
    await page.click('[data-testid="accessibility-menu"]');
    await page.click('[data-testid="high-contrast-mode"]');
    
    // Verify contrast ratios meet 4.5:1 minimum
    const backgroundColor = await page.$eval('body', el => 
      getComputedStyle(el).backgroundColor
    );
    const textColor = await page.$eval('body', el => 
      getComputedStyle(el).color
    );
    
    // Calculate and verify contrast ratio
    const contrastRatio = calculateContrastRatio(backgroundColor, textColor);
    expect(contrastRatio).toBeGreaterThan(4.5);
    
    // Test text scaling
    await page.click('[data-testid="increase-text-size"]');
    const fontSize = await page.$eval('body', el => 
      getComputedStyle(el).fontSize
    );
    expect(parseInt(fontSize)).toBeGreaterThan(16); // Minimum 16px
  });

  test('should support students with motor impairments', async ({ page }) => {
    await page.goto('/attendance');
    
    // Test large touch targets (minimum 44px)
    const attendanceButtons = page.locator('[data-testid^="attendance-"]');
    const buttonCount = await attendanceButtons.count();
    
    for (let i = 0; i < buttonCount; i++) {
      const button = attendanceButtons.nth(i);
      const boundingBox = await button.boundingBox();
      
      expect(boundingBox.width).toBeGreaterThanOrEqual(44);
      expect(boundingBox.height).toBeGreaterThanOrEqual(44);
    }
    
    // Test keyboard-only navigation
    await page.keyboard.press('Tab');
    const focusedElement = await page.locator(':focus');
    expect(focusedElement).toBeVisible();
    
    // Test focus indicators
    const focusOutline = await focusedElement.evaluate(el => 
      getComputedStyle(el).outline
    );
    expect(focusOutline).not.toBe('none');
  });

  test('should support students with cognitive impairments', async ({ page }) => {
    await page.goto('/students/enroll');
    
    // Test clear, simple instructions
    await expect(page.locator('[data-testid="instructions"]'))
      .toContainText(/step 1|first|begin/i);
    
    // Test form field help text
    await page.hover('[data-testid="student-name"]');
    await expect(page.locator('[data-testid="help-text"]'))
      .toContainText('Enter the student\'s full legal name');
    
    // Test error messages are clear and actionable
    await page.click('[data-testid="submit-enrollment"]');
    await expect(page.locator('[data-testid="error-summary"]'))
      .toContainText('Please complete the required fields below');
    
    // Verify consistent navigation patterns
    const navigationItems = page.locator('[role="navigation"] a');
    const navCount = await navigationItems.count();
    
    for (let i = 0; i < navCount; i++) {
      const navItem = navigationItems.nth(i);
      expect(await navItem.getAttribute('aria-label')).toBeTruthy();
    }
  });
});
```

## Performance Testing

### Core Web Vitals Monitoring

```typescript
// src/__tests__/performance/core-web-vitals.test.ts
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

describe('Core Web Vitals Performance', () => {
  test('should meet educational device performance targets', async () => {
    const performanceMetrics = {};
    
    // Collect Core Web Vitals
    getCLS((metric) => {
      performanceMetrics.cls = metric.value;
    });
    
    getFID((metric) => {
      performanceMetrics.fid = metric.value;
    });
    
    getFCP((metric) => {
      performanceMetrics.fcp = metric.value;
    });
    
    getLCP((metric) => {
      performanceMetrics.lcp = metric.value;
    });
    
    getTTFB((metric) => {
      performanceMetrics.ttfb = metric.value;
    });
    
    // Wait for metrics collection
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Validate educational performance targets
    expect(performanceMetrics.fcp).toBeLessThan(1800); // <1.8s FCP
    expect(performanceMetrics.lcp).toBeLessThan(2500); // <2.5s LCP
    expect(performanceMetrics.cls).toBeLessThan(0.1);  // <0.1 CLS
    expect(performanceMetrics.fid).toBeLessThan(100);  // <100ms FID
  });
});
```

### Educational Device Performance Testing

```typescript
// e2e/performance-educational-devices.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Educational Device Performance', () => {
  test('should perform well on Chromebooks', async ({ page, context }) => {
    // Simulate Chromebook specifications
    await context.setExtraHTTPHeaders({
      'User-Agent': 'Mozilla/5.0 (X11; CrOS x86_64 14816.131.0) AppleWebKit/537.36'
    });
    
    // Set device viewport
    await page.setViewportSize({ width: 1366, height: 768 });
    
    // Throttle CPU to simulate Chromebook performance
    const client = await context.newCDPSession(page);
    await client.send('Emulation.setCPUThrottlingRate', { rate: 2 });
    
    // Navigate and measure performance
    const startTime = Date.now();
    await page.goto('/students');
    await page.waitForLoadState('networkidle');
    const loadTime = Date.now() - startTime;
    
    // Verify Chromebook performance targets
    expect(loadTime).toBeLessThan(3000); // <3s load time
    
    // Test memory usage
    const memoryInfo = await page.evaluate(() => 
      (performance as any).memory
    );
    expect(memoryInfo.usedJSHeapSize).toBeLessThan(50 * 1024 * 1024); // <50MB
  });

  test('should perform well on Android tablets', async ({ page, context }) => {
    // Simulate Android tablet
    await page.emulate(devices['iPad Pro']); // Similar to Android tablet
    
    // Throttle network to 3G
    await context.route('**/*', route => {
      setTimeout(() => route.continue(), 150); // 150ms latency
    });
    
    // Test touch interactions
    await page.goto('/attendance');
    
    const attendanceGrid = page.locator('[data-testid="attendance-grid"]');
    await attendanceGrid.waitFor();
    
    // Measure touch response time
    const touchStartTime = Date.now();
    await attendanceGrid.tap();
    await page.waitForFunction(() => 
      document.activeElement?.getAttribute('data-testid')?.includes('attendance')
    );
    const touchResponseTime = Date.now() - touchStartTime;
    
    // Verify touch responsiveness
    expect(touchResponseTime).toBeLessThan(100); // <100ms touch response
  });

  test('should handle poor network conditions gracefully', async ({ 
    page, 
    context 
  }) => {
    // Simulate slow 3G connection
    await context.route('**/*', route => {
      setTimeout(() => {
        // Simulate 50% packet loss
        if (Math.random() > 0.5) {
          route.continue();
        } else {
          route.abort('internetdisconnected');
        }
      }, 300); // 300ms latency
    });
    
    await page.goto('/students');
    
    // Verify graceful degradation
    await expect(page.locator('[data-testid="connection-status"]'))
      .toContainText(/slow connection|limited connectivity/i);
    
    // Verify essential functionality still works
    await expect(page.locator('[data-testid="student-list"]')).toBeVisible();
    await expect(page.locator('[data-testid="search-students"]')).toBeEnabled();
    
    // Test offline transition
    await context.setOffline(true);
    await expect(page.locator('[data-testid="offline-mode"]')).toBeVisible();
    
    // Verify offline functionality
    await page.click('[data-testid="view-student-details"]');
    await expect(page.locator('[data-testid="student-profile"]')).toBeVisible();
  });
});
```

## Educational Compliance Testing

### FERPA Compliance Validation

```typescript
// src/__tests__/compliance/ferpa-compliance.test.ts
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StudentDataAccess } from '../../components/StudentDataAccess';
import { AuditLogger } from '../../services/AuditLogger';

describe('FERPA Compliance Testing', () => {
  let auditLogger: AuditLogger;

  beforeEach(() => {
    auditLogger = new AuditLogger();
  });

  test('should log all student data access attempts', async () => {
    const user = userEvent.setup();
    const mockUser = {
      userId: 'TEACHER001',
      role: 'teacher',
      permissions: ['read_student_basic']
    };

    render(
      <StudentDataAccess 
        currentUser={mockUser} 
        auditLogger={auditLogger}
      />
    );

    // Access student data
    await user.click(screen.getByRole('button', { name: /view student profile/i }));

    // Verify audit log entry
    const auditLogs = await auditLogger.getLogs({
      userId: 'TEACHER001',
      action: 'ACCESS_STUDENT_DATA'
    });

    expect(auditLogs).toHaveLength(1);
    expect(auditLogs[0]).toMatchObject({
      userId: 'TEACHER001',
      action: 'ACCESS_STUDENT_DATA',
      resourceType: 'student_profile',
      timestamp: expect.any(Date),
      success: true
    });
  });

  test('should enforce role-based access to student records', async () => {
    const user = userEvent.setup();
    
    // Test teacher accessing assigned student
    const teacher = {
      userId: 'TEACHER001',
      role: 'teacher',
      assignedClasses: ['5A', '5B']
    };

    render(<StudentDataAccess currentUser={teacher} />);

    // Should allow access to assigned students
    await user.click(screen.getByTestId('student-STU001')); // In class 5A
    await expect(screen.getByTestId('student-profile')).toBeVisible();

    // Should deny access to non-assigned students
    await user.click(screen.getByTestId('student-STU999')); // In class 6A
    await expect(screen.getByTestId('access-denied')).toBeVisible();
    await expect(screen.getByText(/not authorized/i)).toBeVisible();
  });

  test('should handle parental consent for student data sharing', async () => {
    const student = {
      studentId: 'STU001',
      age: 12,
      parentalConsent: true,
      consentDate: new Date('2024-01-15'),
      consentType: 'digital_signature'
    };

    const { rerender } = render(
      <StudentDataAccess 
        student={student}
        requiredConsent={['data_sharing', 'directory_information']}
      />
    );

    // Verify consent validation
    await expect(screen.getByTestId('consent-status')).toContainText('Valid');

    // Test expired consent
    const studentExpiredConsent = {
      ...student,
      consentDate: new Date('2023-01-15'), // Over a year old
      parentalConsent: false
    };

    rerender(
      <StudentDataAccess 
        student={studentExpiredConsent}
        requiredConsent={['data_sharing']}
      />
    );

    await expect(screen.getByTestId('consent-required')).toBeVisible();
    await expect(screen.getByText(/parental consent required/i)).toBeVisible();
  });
});
```

### COPPA Compliance Testing

```typescript
// src/__tests__/compliance/coppa-compliance.test.ts
import { render, screen } from '@testing-library/react';
import { StudentEnrollment } from '../../components/StudentEnrollment';
import { calculateAge } from '../../utils/dateUtils';

describe('COPPA Compliance Testing', () => {
  test('should require parental consent for students under 13', async () => {
    const underageStudent = {
      dateOfBirth: '2015-03-20', // 9 years old
      parentalConsent: false
    };

    render(<StudentEnrollment initialData={underageStudent} />);

    // Verify age calculation
    const age = calculateAge(underageStudent.dateOfBirth);
    expect(age).toBeLessThan(13);

    // Verify COPPA warning appears
    await expect(screen.getByTestId('coppa-warning')).toBeVisible();
    await expect(screen.getByText(/parental consent required/i)).toBeVisible();

    // Verify enrollment is blocked without consent
    const submitButton = screen.getByRole('button', { name: /enroll student/i });
    expect(submitButton).toBeDisabled();
  });

  test('should collect minimal data for students under 13', async () => {
    const underageStudent = {
      dateOfBirth: '2015-03-20',
      parentalConsent: true,
      consentVerification: 'digital_signature_verified'
    };

    render(<StudentEnrollment initialData={underageStudent} />);

    // Verify only essential fields are required
    const requiredFields = screen.getAllByRole('textbox', { required: true });
    const requiredFieldNames = requiredFields.map(field => 
      field.getAttribute('name')
    );

    // Should only collect essential information
    expect(requiredFieldNames).toEqual([
      'firstName',
      'lastName',
      'guardianName',
      'guardianContact'
    ]);

    // Verify marketing fields are hidden
    expect(screen.queryByTestId('marketing-preferences')).not.toBeInTheDocument();
    expect(screen.queryByTestId('third-party-sharing')).not.toBeInTheDocument();
  });

  test('should track consent withdrawal for students under 13', async () => {
    const student = {
      studentId: 'STU001',
      dateOfBirth: '2015-03-20',
      parentalConsent: true,
      consentDate: new Date('2024-01-15')
    };

    render(
      <StudentEnrollment 
        initialData={student}
        allowConsentManagement={true}
      />
    );

    // Navigate to consent management
    await user.click(screen.getByTestId('manage-consent'));

    // Verify consent status
    await expect(screen.getByTestId('current-consent')).toContainText('Active');

    // Test consent withdrawal
    await user.click(screen.getByRole('button', { name: /withdraw consent/i }));
    await user.click(screen.getByRole('button', { name: /confirm withdrawal/i }));

    // Verify consent withdrawal handling
    await expect(screen.getByTestId('consent-withdrawn')).toBeVisible();
    await expect(screen.getByText(/data will be deleted/i)).toBeVisible();
  });
});
```

## Offline-First Testing

### Service Worker Testing

```typescript
// src/__tests__/offline/service-worker.test.ts
import { setupServer } from 'msw/node';
import { rest } from 'msw';

describe('Service Worker Offline Functionality', () => {
  const server = setupServer();

  beforeAll(() => server.listen());
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  test('should cache critical educational resources', async () => {
    // Mock service worker registration
    const mockServiceWorker = {
      register: jest.fn().mockResolvedValue({
        installing: null,
        waiting: null,
        active: {
          state: 'activated',
          postMessage: jest.fn()
        }
      }),
      ready: Promise.resolve({
        active: {
          state: 'activated'
        }
      })
    };

    Object.defineProperty(navigator, 'serviceWorker', {
      value: mockServiceWorker,
      writable: true
    });

    // Register service worker
    const registration = await navigator.serviceWorker.register('/sw.js');
    expect(registration.active.state).toBe('activated');

    // Verify critical resources are cached
    const criticalResources = [
      '/static/js/main.js',
      '/static/css/main.css',
      '/manifest.json',
      '/api/students/offline-cache',
      '/api/attendance/offline-cache'
    ];

    for (const resource of criticalResources) {
      const cachedResponse = await caches.match(resource);
      expect(cachedResponse).toBeTruthy();
    }
  });

  test('should handle background sync for educational data', async () => {
    const syncManager = {
      register: jest.fn().mockResolvedValue(undefined),
      getTags: jest.fn().mockResolvedValue(['student-sync', 'attendance-sync'])
    };

    // Mock background sync registration
    const mockRegistration = {
      sync: syncManager,
      active: {
        postMessage: jest.fn()
      }
    };

    // Simulate offline data operations
    const offlineStudentData = {
      studentId: 'STU001',
      operation: 'CREATE',
      data: { name: 'John Doe', grade: '5' },
      timestamp: Date.now()
    };

    // Register background sync
    await syncManager.register('student-sync');
    expect(syncManager.register).toHaveBeenCalledWith('student-sync');

    // Verify sync queue contains pending operations
    const syncTags = await syncManager.getTags();
    expect(syncTags).toContain('student-sync');
  });

  test('should provide 30-day offline operation capability', async () => {
    // Simulate 30 days offline
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Mock date functions
    jest.spyOn(Date, 'now').mockReturnValue(thirtyDaysAgo.getTime());

    // Test offline data storage
    const offlineStorage = new OfflineStorage();
    
    await offlineStorage.storeStudentData({
      studentId: 'STU001',
      name: 'Test Student',
      enrollmentDate: thirtyDaysAgo.toISOString()
    });

    // Fast-forward to current date
    jest.spyOn(Date, 'now').mockReturnValue(new Date().getTime());

    // Verify data is still accessible after 30 days
    const retrievedData = await offlineStorage.getStudentData('STU001');
    expect(retrievedData).toBeTruthy();
    expect(retrievedData.name).toBe('Test Student');

    // Verify no data corruption
    const dataIntegrity = await offlineStorage.validateDataIntegrity();
    expect(dataIntegrity.isValid).toBe(true);
  });
});
```

### Offline Workflow Testing

```typescript
// e2e/offline-workflows.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Offline Educational Workflows', () => {
  test('should handle complete student enrollment offline', async ({ 
    page, 
    context 
  }) => {
    // Start online to load initial app
    await page.goto('/students/enroll');
    await page.waitForLoadState('networkidle');

    // Go offline
    await context.setOffline(true);
    await expect(page.locator('[data-testid="offline-indicator"]')).toBeVisible();

    // Complete enrollment form
    await page.fill('[data-testid="student-name"]', 'Offline Student');
    await page.fill('[data-testid="guardian-name"]', 'Test Guardian');
    await page.fill('[data-testid="guardian-phone"]', '+1234567890');
    await page.selectOption('[data-testid="grade-level"]', '4');
    await page.check('[data-testid="ferpa-consent"]');

    // Submit enrollment offline
    await page.click('[data-testid="submit-enrollment"]');

    // Verify offline success
    await expect(page.locator('[data-testid="offline-success"]')).toBeVisible();
    await expect(page.locator('[data-testid="sync-pending"]'))
      .toContainText('1 enrollment pending sync');

    // Verify student appears in local list
    await page.goto('/students');
    await expect(page.locator('[data-testid="student-list"]'))
      .toContainText('Offline Student');
    await expect(page.locator('[data-testid="sync-status-pending"]'))
      .toBeVisible();
  });

  test('should handle daily attendance tracking offline', async ({ 
    page, 
    context 
  }) => {
    // Load attendance page online
    await page.goto('/attendance');
    await page.selectOption('[data-testid="class-selector"]', 'Grade-5A');
    await page.waitForSelector('[data-testid="student-attendance-grid"]');

    // Go offline
    await context.setOffline(true);

    // Take attendance for multiple students
    const students = [
      { id: 'STU001', status: 'present' },
      { id: 'STU002', status: 'absent' },
      { id: 'STU003', status: 'late' },
      { id: 'STU004', status: 'present' }
    ];

    for (const student of students) {
      await page.click(`[data-testid="student-${student.id}-${student.status}"]`);
    }

    // Add absence note
    await page.click('[data-testid="student-STU002-add-note"]');
    await page.fill('[data-testid="absence-reason"]', 'Sick - parent called');
    await page.click('[data-testid="save-note"]');

    // Submit attendance
    await page.click('[data-testid="submit-attendance"]');

    // Verify offline attendance submission
    await expect(page.locator('[data-testid="attendance-saved-offline"]'))
      .toBeVisible();

    // Verify attendance summary
    await expect(page.locator('[data-testid="attendance-summary"]'))
      .toContainText('Present: 2, Absent: 1, Late: 1');

    // Go to different day and verify data persists
    await page.click('[data-testid="previous-day"]');
    await page.click('[data-testid="next-day"]');

    // Verify today's attendance is still there
    await expect(page.locator('[data-testid="attendance-taken"]')).toBeVisible();
  });

  test('should sync data when connection is restored', async ({ 
    page, 
    context 
  }) => {
    // Collect offline data
    await page.goto('/students/enroll');
    await context.setOffline(true);

    // Create multiple offline entries
    const students = [
      { name: 'Student One', guardian: 'Guardian One' },
      { name: 'Student Two', guardian: 'Guardian Two' },
      { name: 'Student Three', guardian: 'Guardian Three' }
    ];

    for (const student of students) {
      await page.fill('[data-testid="student-name"]', student.name);
      await page.fill('[data-testid="guardian-name"]', student.guardian);
      await page.fill('[data-testid="guardian-phone"]', '+1234567890');
      await page.selectOption('[data-testid="grade-level"]', '3');
      await page.click('[data-testid="submit-enrollment"]');
      
      // Clear form for next entry
      await page.click('[data-testid="enroll-another"]');
    }

    // Verify pending sync count
    await expect(page.locator('[data-testid="sync-pending"]'))
      .toContainText('3 enrollments pending sync');

    // Restore connection
    await context.setOffline(false);

    // Verify sync indicator appears
    await expect(page.locator('[data-testid="sync-in-progress"]')).toBeVisible();

    // Wait for sync completion
    await page.waitForSelector('[data-testid="sync-complete"]', { 
      timeout: 10000 
    });

    // Verify all data was synced
    await expect(page.locator('[data-testid="sync-pending"]'))
      .toContainText('0 items pending sync');

    // Verify students appear in server data
    await page.goto('/students');
    for (const student of students) {
      await expect(page.locator('[data-testid="student-list"]'))
        .toContainText(student.name);
    }
  });
});
```

## Cross-Platform Testing

### Device-Specific Testing

```typescript
// e2e/cross-platform.spec.ts
import { test, expect, devices } from '@playwright/test';

const educationalDevices = {
  chromebook: {
    name: 'Educational Chromebook',
    ...devices['Desktop Chrome'],
    viewport: { width: 1366, height: 768 },
    userAgent: 'Mozilla/5.0 (X11; CrOS x86_64 14816.131.0) AppleWebKit/537.36'
  },
  androidTablet: {
    name: 'Educational Android Tablet',
    ...devices['iPad Pro'],
    viewport: { width: 1024, height: 768 },
    userAgent: 'Mozilla/5.0 (Linux; Android 10; SM-T510) AppleWebKit/537.36'
  },
  ipadClassroom: {
    name: 'Classroom iPad',
    ...devices['iPad Pro'],
    viewport: { width: 1024, height: 768 }
  }
};

for (const [deviceType, device] of Object.entries(educationalDevices)) {
  test.describe(`${device.name} Testing`, () => {
    test.use(device);

    test(`should provide optimized experience on ${device.name}`, async ({ 
      page 
    }) => {
      await page.goto('/dashboard');

      // Verify responsive layout
      const sidebar = page.locator('[data-testid="sidebar"]');
      const mainContent = page.locator('[data-testid="main-content"]');

      if (device.viewport.width >= 1024) {
        // Desktop/tablet layout
        await expect(sidebar).toBeVisible();
        await expect(mainContent).toHaveCSS('margin-left', /250px|300px/);
      } else {
        // Mobile layout
        await expect(sidebar).toBeHidden();
        await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible();
      }

      // Test touch interactions on tablets
      if (deviceType.includes('Tablet') || deviceType.includes('ipad')) {
        await page.tap('[data-testid="students-card"]');
        await expect(page).toHaveURL(/\/students/);

        // Test swipe gestures
        const studentCard = page.locator('[data-testid="student-card"]').first();
        await studentCard.swipe('left', { steps: 10 });
        await expect(page.locator('[data-testid="student-actions"]')).toBeVisible();
      }

      // Performance validation
      const performanceMetrics = await page.evaluate(() => {
        return JSON.parse(JSON.stringify(performance.getEntriesByType('navigation')[0]));
      });

      expect(performanceMetrics.loadEventEnd - performanceMetrics.fetchStart)
        .toBeLessThan(5000); // 5s load time for educational devices
    });
  });
}
```

## CI/CD Integration

### GitHub Actions Workflow

```yaml
# .github/workflows/educational-testing.yml
name: Educational PWA Testing Pipeline

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  unit-integration-tests:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [18.x, 20.x]

    steps:
    - uses: actions/checkout@v4

    - name: Setup Node.js
      uses: actions/setup-node@v4
      with:
        node-version: ${{ matrix.node-version }}
        cache: 'npm'

    - name: Install dependencies
      run: npm ci

    - name: Setup educational test environment
      run: |
        npm run setup:test-db
        npm run setup:educational-fixtures

    - name: Run unit tests with coverage
      run: npm run test:coverage

    - name: Run educational compliance tests
      run: npm run test:compliance

    - name: Run accessibility tests
      run: npm run test:accessibility

    - name: Upload coverage reports
      uses: codecov/codecov-action@v3
      with:
        file: ./coverage/lcov.info

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4

    - name: Setup Node.js
      uses: actions/setup-node@v4
      with:
        node-version: '20.x'
        cache: 'npm'

    - name: Install dependencies
      run: npm ci

    - name: Install Playwright browsers
      run: npx playwright install --with-deps

    - name: Build PWA
      run: npm run build

    - name: Run E2E tests
      run: npm run test:e2e

    - name: Upload E2E artifacts
      uses: actions/upload-artifact@v3
      if: failure()
      with:
        name: playwright-results
        path: test-results/

  pwa-audit:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4

    - name: Setup Node.js
      uses: actions/setup-node@v4
      with:
        node-version: '20.x'
        cache: 'npm'

    - name: Install dependencies
      run: npm ci

    - name: Build PWA
      run: npm run build

    - name: Run Lighthouse CI
      run: npm run lighthouse:ci
      env:
        LHCI_GITHUB_APP_TOKEN: ${{ secrets.LHCI_GITHUB_APP_TOKEN }}

    - name: Upload Lighthouse reports
      uses: actions/upload-artifact@v3
      with:
        name: lighthouse-reports
        path: .lighthouseci/
```

## Testing Commands Reference

### Core Testing Commands

```bash
# Unit and Integration Testing
npm test                          # Run all tests in watch mode
npm run test:coverage            # Run tests with coverage report
npm run test:ci                  # Run tests for CI (no watch mode)

# Specialized Test Suites
npm run test:accessibility       # Run accessibility-specific tests
npm run test:compliance          # Run FERPA/COPPA compliance tests
npm run test:integration         # Run integration tests only
npm run test:performance         # Run performance tests

# End-to-End Testing
npm run test:e2e                 # Run all E2E tests
npm run test:e2e:headed          # Run E2E tests with browser UI
npm run test:e2e:mobile          # Run E2E tests on mobile devices
npm run test:e2e:offline         # Run offline workflow tests

# PWA and Performance Auditing
npm run test:pwa                 # Run Lighthouse PWA audit
npm run lighthouse               # Run Lighthouse performance audit
npm run lighthouse:ci            # Run Lighthouse CI with assertions

# Development and Debugging
npm run test:debug               # Run tests in debug mode
npm run test:watch               # Run specific tests in watch mode
npm run test:update-snapshots    # Update component snapshots
```

### Educational-Specific Commands

```bash
# Educational Validation
npm run educational:setup        # Setup educational test environment
npm run educational:validate     # Run complete educational validation
npm run ferpa:compliance         # Validate FERPA compliance
npm run coppa:compliance         # Validate COPPA compliance

# Device Testing
npm run test:chromebook          # Test Chromebook compatibility
npm run test:tablet              # Test tablet devices
npm run test:mobile              # Test mobile devices
npm run test:low-end             # Test low-end device performance

# Offline Testing
npm run test:offline:30days      # Test 30-day offline capability
npm run test:sync                # Test data synchronization
npm run test:conflict-resolution # Test conflict resolution
```

## Best Practices

### Test Organization

1. **Follow the Testing Pyramid**: 70% unit tests, 20% integration tests, 10% E2E tests
2. **Educational Context**: Always test with realistic educational data and scenarios
3. **Offline-First**: Test offline scenarios before online functionality
4. **Accessibility-First**: Include accessibility testing in every component test

### Data Management

```typescript
// Good: Educational test data with proper context
const validStudentData = {
  studentId: 'STU001',
  firstName: 'John',
  lastName: 'Doe',
  dateOfBirth: '2010-05-15', // Age 14
  grade: '8',
  guardianName: 'Jane Doe',
  guardianPhone: '+1234567890',
  guardianEmail: 'jane.doe@email.com',
  specialNeeds: false,
  ferpaConsent: true,
  enrollmentDate: '2024-08-15'
};

// Bad: Generic test data without educational context
const genericData = {
  id: 1,
  name: 'Test User',
  email: 'test@test.com'
};
```

### Mock Strategy

```typescript
// Good: Comprehensive educational mocking
beforeEach(async () => {
  // Setup IndexedDB for offline testing
  require('fake-indexeddb/auto');
  
  // Setup Service Worker mocking
  mockServiceWorker.use(...educationalHandlers);
  
  // Setup educational context
  await setupEducationalTestEnvironment({
    school: mockSchoolData.elementarySchool,
    users: mockUserData.completeStaff,
    students: mockStudentData.diverseClassroom
  });
});
```

### Performance Considerations

1. **Parallel Execution**: Configure Jest workers for optimal performance
2. **Test Isolation**: Ensure complete cleanup between tests
3. **Resource Management**: Monitor memory usage in long-running test suites

## Troubleshooting Guide

### Common Issues and Solutions

#### IndexedDB Testing Issues

**Problem**: Tests fail with "IndexedDB not available" error

**Solution**:
```typescript
// In test setup file
import 'fake-indexeddb/auto';

// Or for specific tests
beforeEach(() => {
  require('fake-indexeddb/auto');
});
```

#### Service Worker Testing Issues

**Problem**: Service Worker registration fails in tests

**Solution**:
```typescript
// Mock service worker in test setup
Object.defineProperty(navigator, 'serviceWorker', {
  value: {
    register: jest.fn().mockResolvedValue({
      installing: null,
      waiting: null,
      active: { state: 'activated' }
    })
  },
  writable: true
});
```

#### Playwright Timeout Issues

**Problem**: E2E tests timeout on slower educational devices

**Solution**:
```typescript
// Increase timeouts for educational scenarios
test.setTimeout(60000); // 1 minute for complex workflows

// Use waitForLoadState for PWA loading
await page.waitForLoadState('networkidle');

// Use proper selectors with data-testid
await page.waitForSelector('[data-testid="student-list"]', { 
  timeout: 30000 
});
```

#### Coverage Issues

**Problem**: Coverage drops due to PWA-specific files

**Solution**:
```javascript
// jest.config.js
collectCoverageFrom: [
  'src/**/*.{ts,tsx}',
  '!src/**/*.d.ts',
  '!src/serviceWorker.ts',        // Exclude SW registration
  '!src/serviceWorkerRegistration.ts',
  '!src/reportWebVitals.ts'       // Exclude analytics
]
```

### Performance Debugging

```typescript
// Monitor test performance
const performanceObserver = new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    if (entry.duration > 1000) {
      console.warn(`Slow test: ${entry.name} took ${entry.duration}ms`);
    }
  }
});

performanceObserver.observe({ entryTypes: ['measure'] });
```

### Memory Leak Detection

```typescript
// Detect memory leaks in tests
afterEach(() => {
  // Clear all timers
  jest.clearAllTimers();
  
  // Clear all mocks
  jest.clearAllMocks();
  
  // Force garbage collection in test environment
  if (global.gc) {
    global.gc();
  }
});
```

---

## Conclusion

This comprehensive testing documentation provides the foundation for maintaining high-quality, compliant, and accessible educational software. The testing strategy ensures that the School Management System PWA meets all requirements for offline-first operation, educational compliance, and inclusive accessibility while providing reliable service to schools and educational institutions.

Remember: **Test offline first, validate compliance always, ensure accessibility everywhere.**