# School Management System PWA

A comprehensive Progressive Web Application (PWA) for educational institutions featuring offline-first architecture, FERPA/COPPA compliance, and 30-day offline operation capability. Built with React 18.2+, TypeScript 5.3+, and advanced service worker technologies for uninterrupted educational operations in resource-constrained environments.

## 📚 Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Quick Start](#quick-start)
- [Architecture](#architecture)
- [Installation](#installation)
- [Development](#development)
- [Testing](#testing)
- [Deployment](#deployment)
- [Educational Compliance](#educational-compliance)
- [Offline Capabilities](#offline-capabilities)
- [API Reference](#api-reference)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## 🎯 Overview

The School Management System PWA is designed specifically for educational institutions operating in diverse environments, including areas with limited internet connectivity. This offline-first application ensures continuous educational operations with comprehensive student information management, attendance tracking, supply chain oversight, and infrastructure monitoring.

### Target Audience

- **Educational IT Administrators**: System implementation and maintenance
- **School Principals**: Administrative oversight and reporting
- **Teachers**: Daily classroom management and student tracking
- **Supply Officers**: Inventory management and resource allocation
- **District Administrators**: Multi-school coordination and analytics
- **Developers**: System customization and extension

### Project Philosophy

Built on the principle that **education should never be interrupted by technology limitations**, this PWA prioritizes reliability, accessibility, and compliance with educational data protection standards.

## 🌟 Key Features

### 📱 Progressive Web Application
- **Native App Experience**: Installable on any device with app-like interface
- **Cross-Platform Compatibility**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- **Responsive Design**: Optimized for desktop, tablet, and mobile devices
- **Offline Installation**: Works without internet connection after initial setup

### 🔄 Offline-First Architecture
- **30-Day Offline Operation**: Complete functionality without internet connectivity
- **Intelligent Sync**: Automatic background synchronization when online
- **Conflict Resolution**: Advanced algorithms for data consistency
- **Emergency Mode**: Automatic fallback during extended outages

### 👥 Student Management
- **FERPA-Compliant Enrollment**: Secure student data handling with privacy protection
- **Academic Progress Tracking**: Grade-level progression with performance analytics
- **Guardian Integration**: Parent/guardian contact management with consent tracking
- **Photo Documentation**: Student identification with privacy controls

### 📊 Attendance Management
- **Real-Time Tracking**: Live attendance recording with offline capability
- **Bulk Operations**: Efficient class-wide attendance management
- **Historical Analytics**: Attendance patterns and truancy identification
- **Parent Notifications**: Automated alerts for absences and tardiness

### 📦 Supply Chain Management
- **Inventory Tracking**: Real-time supply levels with photo documentation
- **GPS Location Tracking**: Asset location monitoring and history
- **Allocation Management**: Supply distribution with complete audit trails
- **Automated Alerts**: Low stock notifications and reorder recommendations

### 🏗️ Infrastructure Monitoring
- **Asset Cataloging**: Comprehensive building and facility inventory
- **Condition Assessment**: Regular monitoring with photo documentation
- **Maintenance Scheduling**: Preventive maintenance planning and work orders
- **Safety Compliance**: Regulatory compliance reporting and tracking

### 🔐 Educational Compliance
- **FERPA Compliance**: Student privacy protection and access controls
- **COPPA Compliance**: Children's online privacy with parental consent
- **WCAG 2.1 AA**: Full accessibility compliance for inclusive education
- **Data Encryption**: End-to-end encryption for sensitive information

### 👤 Role-Based Access Control
- **Educational Hierarchy**: District Admin → Principal → Teacher → Supply Officer
- **Granular Permissions**: Fine-tuned access control for educational data
- **Geographic Restrictions**: Location-based data access limitations
- **Time-Based Controls**: Working hours and academic calendar restrictions

## 🚀 Quick Start

### Prerequisites

Ensure your system meets these minimum requirements:

```bash
Node.js >= 18.17.0
npm >= 9.0.0
Git (latest version)
Modern web browser with PWA support
AWS account (for production deployment)
```

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-org/school-management-pwa.git
   cd school-management-pwa/src/web
   ```

2. **Install dependencies**
   ```bash
   npm ci
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start development server**
   ```bash
   npm start
   ```

5. **Verify installation**
   ```bash
   npm run educational:validate
   ```

The application will be available at `http://localhost:3000` with PWA functionality enabled.

### Verification Commands

```bash
# Run comprehensive test suite
npm run test:coverage

# Validate PWA compliance
npm run lighthouse:ci

# Check accessibility compliance
npm run test:accessibility

# Verify educational compliance
npm run test:compliance
```

## 🏗️ Architecture

### System Overview

The School Management System follows a **monolithic Progressive Web Application** architecture optimized for offline-first educational operations:

```
┌─────────────────────────────────────────────────────────────┐
│                    React 18.2+ PWA Frontend                │
├─────────────────────────────────────────────────────────────┤
│  Context Providers: Auth | Offline | Sync | Theme | Notify │
├─────────────────────────────────────────────────────────────┤
│         Service Worker (Workbox 7.0+) + Cache API          │
├─────────────────────────────────────────────────────────────┤
│              IndexedDB (30-day offline storage)            │
├─────────────────────────────────────────────────────────────┤
│                  AWS Amplify Hosting                       │
├─────────────────────────────────────────────────────────────┤
│    CloudFront CDN + S3 Storage + DynamoDB + Cognito       │
└─────────────────────────────────────────────────────────────┘
```

### Core Components

- **React Frontend**: Component-based UI with TypeScript for type safety
- **Service Worker**: Workbox-powered caching and background sync
- **IndexedDB**: Local database for offline data persistence
- **AWS Amplify**: Hosting, authentication, and backend services
- **Context Architecture**: Centralized state management with providers

### Data Flow

1. **Online Operations**: Direct API calls with local caching
2. **Offline Operations**: Local IndexedDB queries with sync queuing
3. **Background Sync**: Intelligent data synchronization when connectivity returns
4. **Conflict Resolution**: Educational-priority conflict resolution algorithms

## 💾 Installation

### Development Environment Setup

1. **System Requirements Verification**
   ```bash
   # Check Node.js version
   node --version  # Should be >= 18.17.0
   
   # Check npm version
   npm --version   # Should be >= 9.0.0
   
   # Verify Git installation
   git --version
   ```

2. **Project Setup**
   ```bash
   # Clone repository
   git clone https://github.com/your-org/school-management-pwa.git
   
   # Navigate to web directory
   cd school-management-pwa/src/web
   
   # Install dependencies with exact versions
   npm ci --production=false
   ```

3. **Environment Configuration**
   ```bash
   # Copy environment template
   cp .env.example .env
   
   # Configure required variables
   cat >> .env << EOF
   REACT_APP_NAME="School Management System"
   REACT_APP_VERSION="1.0.0"
   REACT_APP_EDUCATIONAL_MODE=true
   REACT_APP_FERPA_COMPLIANCE=true
   REACT_APP_COPPA_COMPLIANCE=true
   REACT_APP_PWA_MODE=true
   REACT_APP_OFFLINE_MODE_ENABLED=true
   EOF
   ```

4. **IndexedDB Setup**
   ```bash
   # Initialize educational test database
   npm run setup:test-db
   
   # Setup mock services
   npm run setup:mock-services
   ```

5. **Service Worker Configuration**
   ```bash
   # Generate service worker
   npm run workbox:generate
   
   # Validate PWA configuration
   npm run validate:pwa
   ```

### Production Deployment Setup

1. **AWS Amplify CLI Installation**
   ```bash
   npm install -g @aws-amplify/cli
   amplify configure
   ```

2. **Environment Variables for Production**
   ```bash
   # Required AWS configuration
   REACT_APP_AWS_REGION=us-east-1
   REACT_APP_COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
   REACT_APP_COGNITO_USER_POOL_CLIENT_ID=xxxxxxxxxxxxxxxxxx
   REACT_APP_S3_BUCKET_NAME=school-management-storage
   
   # Security configuration
   REACT_APP_ENCRYPTION_KEY=your-256-bit-encryption-key
   REACT_APP_JWT_SECRET=your-jwt-secret-key
   
   # Feature flags
   REACT_APP_ANALYTICS_ENABLED=true
   REACT_APP_PUSH_NOTIFICATIONS_ENABLED=true
   ```

3. **SSL Certificate Setup** (Required for PWA)
   ```bash
   # Generate development certificates
   mkdir ssl
   openssl req -x509 -newkey rsa:4096 -keyout ssl/key.pem -out ssl/cert.pem -days 365 -nodes
   ```

## 🛠️ Development

### Development Workflow

1. **Start Development Server**
   ```bash
   # Start with hot reload and PWA features
   npm start
   
   # Start with HTTPS (required for some PWA features)
   npm run serve:https
   ```

2. **Code Quality Checks**
   ```bash
   # Run linting
   npm run lint
   
   # Fix linting issues
   npm run lint:fix
   
   # Format code
   npm run format
   
   # Type checking
   npm run type-check
   ```

3. **Testing During Development**
   ```bash
   # Run tests in watch mode
   npm test
   
   # Run specific test suites
   npm run test:accessibility
   npm run test:compliance
   npm run test:integration
   ```

### Project Structure

```
src/web/
├── public/                 # Static assets and PWA manifest
│   ├── manifest.json      # PWA configuration
│   ├── icons/             # App icons for different sizes
│   └── screenshots/       # App store screenshots
├── src/
│   ├── components/        # React components
│   │   ├── common/        # Reusable components
│   │   ├── auth/          # Authentication components
│   │   ├── students/      # Student management
│   │   ├── attendance/    # Attendance tracking
│   │   ├── supplies/      # Supply management
│   │   └── infrastructure/# Infrastructure monitoring
│   ├── contexts/          # React context providers
│   ├── hooks/             # Custom React hooks
│   ├── services/          # Business logic and API calls
│   │   ├── api/           # External API integration
│   │   ├── database/      # IndexedDB operations
│   │   ├── sync/          # Background synchronization
│   │   └── auth/          # Authentication services
│   ├── utils/             # Utility functions
│   ├── types/             # TypeScript type definitions
│   ├── constants/         # Configuration and constants
│   └── __tests__/         # Test files and fixtures
├── amplify.yml            # AWS Amplify build configuration
├── package.json           # Dependencies and scripts
└── README.md              # This file
```

### Available Scripts

```bash
# Development
npm start                  # Start development server
npm run build             # Production build
npm run serve             # Serve built application

# Testing
npm test                  # Interactive test runner
npm run test:coverage     # Tests with coverage report
npm run test:ci          # CI-friendly test run
npm run test:e2e         # End-to-end tests
npm run test:accessibility # Accessibility tests
npm run test:compliance  # FERPA/COPPA compliance tests

# Code Quality
npm run lint             # ESLint code analysis
npm run lint:fix         # Auto-fix linting issues
npm run format           # Prettier code formatting
npm run type-check       # TypeScript type checking

# PWA Tools
npm run lighthouse       # PWA audit with Lighthouse
npm run lighthouse:ci    # Automated Lighthouse CI
npm run analyze          # Bundle size analysis

# Educational Tools
npm run educational:setup    # Setup educational environment
npm run educational:validate # Comprehensive validation

# Deployment
npm run deploy:development  # Deploy to development
npm run deploy:staging     # Deploy to staging
npm run deploy:production  # Deploy to production
```

### Development Guidelines

#### Component Development
- Use functional components with hooks
- Implement proper TypeScript typing
- Follow accessibility guidelines (WCAG 2.1 AA)
- Include comprehensive error handling
- Add educational context to user interactions

#### State Management
- Use React Context for global state
- Implement proper offline state handling
- Apply educational data validation
- Maintain FERPA/COPPA compliance

#### Testing Requirements
- Minimum 90% test coverage
- Include accessibility tests
- Test offline functionality
- Validate educational compliance
- End-to-end test critical workflows

## 🧪 Testing

The testing strategy ensures comprehensive validation of educational functionality, accessibility compliance, and offline-first capabilities.

### Test Categories

#### Unit Tests (Jest + React Testing Library)
```bash
# Run all unit tests
npm run test:unit

# Run with coverage report
npm run test:coverage

# Test specific components
npm test -- StudentEnrollmentForm
```

**Example Unit Test:**
```typescript
describe('StudentEnrollmentForm', () => {
  it('should encrypt sensitive data before storage', async () => {
    const mockEncrypt = jest.fn().mockReturnValue('encrypted_data');
    render(<StudentEnrollmentForm encryptionService={{ encrypt: mockEncrypt }} />);
    
    await user.type(screen.getByLabelText(/guardian phone/i), '555-123-4567');
    await user.click(screen.getByRole('button', { name: /enroll student/i }));
    
    expect(mockEncrypt).toHaveBeenCalledWith(
      expect.objectContaining({ guardianPhone: '555-123-4567' })
    );
  });
});
```

#### Integration Tests
```bash
# Run integration tests
npm run test:integration
```

**Focus Areas:**
- Offline data synchronization
- Service worker lifecycle
- IndexedDB operations
- Cross-component workflows

#### End-to-End Tests (Playwright)
```bash
# Run E2E tests
npm run test:e2e

# Run in headed mode for debugging
npm run test:e2e:headed

# Test specific workflows
npx playwright test --grep "attendance workflow"
```

**Example E2E Test:**
```typescript
test('should complete daily attendance workflow in poor network conditions', async ({ page, context }) => {
  // Simulate poor network conditions
  await context.route('**/*', route => {
    setTimeout(() => route.continue(), Math.random() * 2000);
  });
  
  await page.goto('/attendance');
  await page.selectOption('[data-testid="class-selector"]', 'Grade-5A');
  
  // Mark attendance for all students
  const studentRows = page.locator('[data-testid="student-row"]');
  const count = await studentRows.count();
  
  for (let i = 0; i < count; i++) {
    await studentRows.nth(i).locator('[data-testid="attendance-present"]').click();
  }
  
  await page.click('[data-testid="submit-attendance"]');
  
  await expect(page.locator('[data-testid="success-message"]'))
    .toContainText('Attendance recorded successfully');
});
```

#### Accessibility Tests (axe-core)
```bash
# Run accessibility tests
npm run test:accessibility
```

**Automated Checks:**
- WCAG 2.1 AA compliance
- Keyboard navigation
- Screen reader compatibility
- Color contrast ratios
- Focus management

#### Educational Compliance Tests
```bash
# Run FERPA/COPPA compliance tests
npm run test:compliance
```

**Validation Areas:**
- Data encryption implementation
- Access control enforcement
- Audit logging functionality
- Parental consent workflows
- Data retention policies

#### PWA Tests (Lighthouse CI)
```bash
# Run PWA compliance audit
npm run test:pwa
```

**PWA Criteria:**
- Service worker registration
- Web app manifest
- Offline functionality
- Performance benchmarks
- Progressive enhancement

### Coverage Requirements

| Component Type | Coverage Target | Critical Path Coverage |
|---------------|----------------|----------------------|
| Student Data Management | 98% | 100% |
| Authentication & Authorization | 95% | 100% |
| Offline Synchronization | 92% | 100% |
| UI Components | 85% | 95% |

### Continuous Testing

```bash
# Pre-commit testing
npm run precommit

# CI/CD pipeline testing
npm run test:ci

# Performance regression testing
npm run test:performance
```

## 🚀 Deployment

### Deployment Architecture

The School Management System PWA uses AWS Amplify for hosting with a comprehensive CI/CD pipeline that ensures educational compliance and performance optimization.

#### Environment Strategy
- **Development**: Feature development and testing with mock data
- **Staging**: Pre-production validation with anonymized data
- **Production**: Live educational operations with full compliance

### AWS Amplify Deployment

#### Prerequisites
```bash
# Install AWS Amplify CLI
npm install -g @aws-amplify/cli

# Configure AWS credentials
amplify configure
```

#### Deployment Process

1. **Initialize Amplify Project**
   ```bash
   amplify init
   ```

2. **Configure Build Settings**
   The `amplify.yml` file contains comprehensive build configuration:
   ```yaml
   version: 1
   applications:
     - appRoot: src/web
       frontend:
         phases:
           preBuild:
             commands:
               - npm ci --production=false --audit=true
               - npm run educational:setup
           build:
             commands:
               - npm run lint:check
               - npm run type-check
               - npm run test:ci --coverage
               - npm run test:accessibility
               - npm run test:compliance
               - npm run build:production
           postBuild:
             commands:
               - npm run lighthouse:ci
               - npm run educational:validate
   ```

3. **Deploy to Environments**
   ```bash
   # Deploy to development
   npm run deploy:development
   
   # Deploy to staging
   npm run deploy:staging
   
   # Deploy to production (requires validation)
   npm run deploy:production
   ```

#### Deployment Environments

**Development Environment**
- Automatic deployment from feature branches
- Mock API integration
- Debug mode enabled
- Educational test data

**Staging Environment**  
- Deployment from `develop` branch
- Production-like configuration
- Anonymous production data
- Full test suite execution

**Production Environment**
- Deployment from `main` branch
- Comprehensive validation gates
- Live educational data
- Performance monitoring

### CI/CD Pipeline Features

#### Build Phases

1. **Pre-Build**
   - Dependency installation with security audit
   - Educational environment setup
   - Compliance configuration validation

2. **Build**
   - Code quality validation (ESLint, Prettier)
   - TypeScript type checking
   - Comprehensive test suite (unit, integration, accessibility)
   - Educational compliance validation
   - Production-optimized build

3. **Post-Build**
   - PWA compliance audit (Lighthouse CI)
   - Bundle size analysis
   - Performance validation
   - Educational deployment readiness check

#### Quality Gates

| Gate | Threshold | Blocking |
|------|-----------|----------|
| Unit Test Coverage | >90% | Yes |
| PWA Score | >90 | Yes |
| Accessibility Score | >95% | Yes |
| Performance Score | >85 | Yes |
| Bundle Size | <5MB | Warning |

#### Automated Rollback

```yaml
# Automatic rollback triggers
- Health check failure (< 2 minutes)
- Error rate spike (< 3 minutes)
- Performance degradation (< 5 minutes)
```

### Performance Optimization

#### Build Optimizations
- **Code Splitting**: Lazy-loaded routes and components
- **Tree Shaking**: Unused code elimination
- **Asset Optimization**: Image compression and modern formats
- **Bundle Analysis**: Size monitoring and optimization

#### CDN Configuration
```yaml
# CloudFront distribution settings
CacheBehaviors:
  - PathPattern: "/static/*"
    CachePolicyId: "static-assets-cache-policy"
    TTL: 31536000  # 1 year
  - PathPattern: "/api/*" 
    CachePolicyId: "api-cache-policy"
    TTL: 300  # 5 minutes
```

#### Progressive Enhancement
- **Critical CSS**: Inline critical styles
- **Resource Hints**: DNS prefetch and preload
- **Service Worker**: Aggressive caching strategies
- **Offline Fallbacks**: Graceful degradation

### Monitoring and Alerting

#### Real-time Monitoring
```bash
# CloudWatch metrics
- Application errors
- Performance metrics
- User engagement
- PWA installation rates
```

#### Educational Metrics
- Daily active users by role
- Offline operation success rate
- Data synchronization health
- Compliance audit results

### Security Deployment

#### HTTPS Enforcement
```yaml
# SSL/TLS configuration
Certificate: AWS Certificate Manager
MinProtocolVersion: TLSv1.2
SecurityPolicy: TLS-1-2-2019-07
```

#### Content Security Policy
```yaml
# CSP headers for educational data protection
script-src: 'self' 'unsafe-inline'
connect-src: 'self' *.amazonaws.com
img-src: 'self' data: blob:
```

## 🔐 Educational Compliance

The School Management System PWA is built with educational data protection as a core requirement, implementing comprehensive compliance frameworks to protect student privacy and ensure institutional accountability.

### FERPA Compliance (Family Educational Rights and Privacy Act)

#### Data Protection Framework
- **Student Record Classification**: Automatic identification and protection of educational records
- **Access Controls**: Role-based permissions with administrative oversight
- **Disclosure Tracking**: Complete audit trails for all data access and sharing
- **Parent Rights**: Digital consent management and data correction workflows

#### Technical Implementation
```typescript
// Example FERPA compliance validation
export const validateFERPACompliance = {
  dataAccess: (userId: string, studentId: string) => {
    return auditService.logDataAccess({
      userId,
      studentId,
      timestamp: new Date(),
      purpose: 'educational_record_access',
      ferpaJustification: true
    });
  },
  
  dataDisclosure: (records: StudentRecord[], recipient: string) => {
    return complianceService.validateDisclosure({
      records,
      recipient,
      legalBasis: 'legitimate_educational_interest',
      parentalConsent: true
    });
  }
};
```

#### FERPA Features
- **Directory Information**: Configurable public/private data classification
- **Educational Purpose**: Automated validation of data access justification
- **Retention Policies**: Automatic data lifecycle management
- **Correction Rights**: Student/parent data modification workflows

### COPPA Compliance (Children's Online Privacy Protection Act)

#### Age Verification System
- **Automated Age Detection**: Birth date validation and flagging
- **Parental Consent**: Digital consent management for children under 13
- **Data Minimization**: Reduced data collection for protected age groups
- **Safe Technologies**: Child-safe communication and interaction features

#### Implementation Example
```typescript
// COPPA compliance for children under 13
export const COPPAProtection = {
  validateAge: (birthDate: Date) => {
    const age = calculateAge(birthDate);
    return {
      isUnder13: age < 13,
      requiresParentalConsent: age < 13,
      dataCollectionLevel: age < 13 ? 'minimal' : 'standard'
    };
  },
  
  parentalConsent: async (studentId: string) => {
    const consent = await consentService.getParentalConsent(studentId);
    return consent.verified && consent.active;
  }
};
```

### WCAG 2.1 AA Accessibility Compliance

#### Accessibility Features
- **Keyboard Navigation**: Full application accessibility via keyboard
- **Screen Reader Support**: ARIA labels and semantic HTML structure
- **Color Contrast**: Minimum 4.5:1 contrast ratios throughout
- **Responsive Text**: Scalable fonts up to 200% without horizontal scrolling

#### Technical Standards
```typescript
// Accessibility configuration
export const AccessibilityConfig = {
  colorContrast: {
    normal: 4.5,
    large: 3.0,
    enhanced: 7.0
  },
  keyboardNavigation: {
    focusIndicators: true,
    skipLinks: true,
    tabOrder: 'logical'
  },
  screenReader: {
    ariaLabels: 'comprehensive',
    liveRegions: 'dynamic',
    roleAttributes: 'semantic'
  }
};
```

### Data Protection and Encryption

#### Encryption Strategy
- **Data at Rest**: AES-256-GCM encryption for IndexedDB storage
- **Data in Transit**: TLS 1.3 for all network communications
- **Key Management**: Browser-based key derivation with secure storage
- **Educational Context**: Special protection for sensitive educational data

#### Implementation
```typescript
// Educational data encryption service
export class EducationalEncryptionService {
  async encryptStudentData(data: StudentData): Promise<EncryptedData> {
    // Special handling for educational records
    const sensitiveFields = ['ssn', 'healthRecords', 'disciplinaryRecords'];
    
    return await this.encryptWithEducationalContext(data, {
      algorithm: 'AES-256-GCM',
      keyDerivation: 'PBKDF2',
      saltRounds: 12,
      complianceLevel: 'FERPA_COMPLIANT'
    });
  }
}
```

### Audit Logging and Compliance Reporting

#### Comprehensive Audit Trails
- **Data Access Logging**: Every student record access logged with context
- **System Changes**: Administrative actions with approval workflows
- **Compliance Events**: FERPA/COPPA compliance violations and resolutions
- **Performance Monitoring**: System availability for educational continuity

#### Audit Configuration
```typescript
// Audit service for educational compliance
export const AuditConfig = {
  retention: {
    dataAccess: '7 years',      // FERPA requirement
    systemLogs: '3 years',      // Administrative requirement
    complianceEvents: '10 years' // Legal requirement
  },
  
  realTimeMonitoring: {
    suspiciousAccess: true,
    bulkDataExport: true,
    unauthorizedChanges: true,
    complianceViolations: true
  },
  
  reportGeneration: {
    frequency: 'monthly',
    recipients: ['compliance_officer', 'it_administrator'],
    format: ['pdf', 'csv', 'json']
  }
};
```

### Privacy Protection Measures

#### Student Privacy Framework
- **Data Minimization**: Collect only necessary educational information
- **Purpose Limitation**: Use data exclusively for educational purposes
- **Storage Limitation**: Automatic data retention and deletion policies
- **Consent Management**: Digital consent tracking and withdrawal processes

#### Parent Rights Management
```typescript
// Parent rights and consent management
export const ParentRightsService = {
  // Right to review educational records
  requestRecordAccess: async (parentId: string, studentId: string) => {
    return await recordService.generateParentAccessReport(studentId, {
      includeGrades: true,
      includeAttendance: true,
      includeDisciplinary: true,
      excludeSensitive: false,
      ferpaCompliant: true
    });
  },
  
  // Right to request corrections
  requestDataCorrection: async (correctionRequest: DataCorrectionRequest) => {
    return await complianceService.initiateCorrection({
      ...correctionRequest,
      reviewRequired: true,
      notifySchool: true,
      ferpaProcess: true
    });
  }
};
```

### Compliance Monitoring and Validation

#### Automated Compliance Checks
```bash
# Run comprehensive compliance validation
npm run test:compliance

# Generate compliance report
npm run compliance:report

# Validate FERPA configuration
npm run ferpa:validate

# Check COPPA implementation
npm run coppa:verify
```

#### Compliance Dashboard
- **Real-time Compliance Status**: Green/yellow/red indicator system
- **Violation Alerts**: Immediate notification of compliance issues
- **Audit Preparation**: Automated report generation for regulatory reviews
- **Training Tracking**: Staff compliance training completion monitoring

## 📱 Offline Capabilities

The School Management System PWA is designed with an offline-first architecture that ensures uninterrupted educational operations for up to 30 days without internet connectivity.

### 30-Day Offline Operation

#### Comprehensive Offline Functionality
- **Full Feature Access**: Complete student management, attendance tracking, and reporting
- **Data Persistence**: Robust IndexedDB storage with 2GB capacity for educational data
- **Intelligent Sync**: Automatic background synchronization when connectivity returns
- **Conflict Resolution**: Advanced algorithms to merge data changes from multiple sources

#### Storage Architecture
```typescript
// Offline storage configuration
export const OfflineStorageConfig = {
  capacity: {
    total: 2 * 1024 * 1024 * 1024,    // 2GB total storage
    student_data: 500 * 1024 * 1024,   // 500MB for student records
    attendance: 300 * 1024 * 1024,     // 300MB for attendance data
    supplies: 200 * 1024 * 1024,       // 200MB for supply tracking
    infrastructure: 200 * 1024 * 1024, // 200MB for infrastructure
    cache: 800 * 1024 * 1024           // 800MB for application cache
  },
  
  retention: {
    critical_data: 30, // days
    sync_queue: 7,     // days  
    cache: 1,          // days
    logs: 3            // days
  }
};
```

### Service Worker Implementation

#### Advanced Caching Strategies
The PWA uses Workbox 7.0+ for sophisticated caching strategies optimized for educational workflows:

```javascript
// Service worker caching strategies
const cachingStrategies = {
  // Static educational content - Cache first
  staticAssets: {
    pattern: /\.(js|css|html|png|jpg|svg|woff2)$/,
    strategy: 'CacheFirst',
    maxAge: 30 * 24 * 60 * 60 // 30 days
  },
  
  // Student data API - Network first with offline fallback
  studentAPI: {
    pattern: /\/api\/students/,
    strategy: 'NetworkFirst',
    networkTimeout: 3000,
    fallbackToCache: true
  },
  
  // Attendance tracking - Stale while revalidate
  attendanceAPI: {
    pattern: /\/api\/attendance/,
    strategy: 'StaleWhileRevalidate',
    maxEntries: 100,
    maxAge: 24 * 60 * 60 // 1 day
  }
};
```

#### Background Synchronization
```typescript
// Background sync for offline operations
export class OfflineSync {
  async syncWhenOnline() {
    const syncTasks = [
      this.syncStudentData(),
      this.syncAttendanceRecords(),
      this.syncSupplyUpdates(),
      this.syncInfrastructureChanges()
    ];
    
    return await Promise.allSettled(syncTasks);
  }
  
  async handleConflicts(conflicts: DataConflict[]) {
    return conflicts.map(conflict => {
      switch (conflict.type) {
        case 'attendance':
          return this.resolveAttendanceConflict(conflict);
        case 'grades':
          return this.resolveGradeConflict(conflict);
        default:
          return this.defaultConflictResolution(conflict);
      }
    });
  }
}
```

### Data Synchronization

#### Intelligent Conflict Resolution
The system implements educational-specific conflict resolution algorithms:

```typescript
// Educational conflict resolution
export const ConflictResolution = {
  // Teacher-entered attendance takes priority
  attendanceConflict: (local: AttendanceRecord, remote: AttendanceRecord) => {
    if (local.enteredBy.role === 'teacher' && remote.enteredBy.role !== 'teacher') {
      return local;
    }
    return remote.timestamp > local.timestamp ? remote : local;
  },
  
  // Most recent grade with teacher verification
  gradeConflict: (local: GradeRecord, remote: GradeRecord) => {
    if (local.teacherVerified && !remote.teacherVerified) {
      return local;
    }
    if (!local.teacherVerified && remote.teacherVerified) {
      return remote;
    }
    return remote.lastModified > local.lastModified ? remote : local;
  },
  
  // Administrative data requires manual review
  enrollmentConflict: (local: EnrollmentRecord, remote: EnrollmentRecord) => {
    return {
      requiresManualReview: true,
      localVersion: local,
      remoteVersion: remote,
      suggestedResolution: 'admin_priority'
    };
  }
};
```

### Offline User Experience

#### Seamless Offline Transition
```typescript
// Offline status management
export const OfflineStatusManager = {
  async detectConnectivity() {
    const online = navigator.onLine && await this.testConnection();
    
    if (!online && this.wasOnline) {
      await this.enterOfflineMode();
      this.showOfflineNotification();
    } else if (online && !this.wasOnline) {
      await this.enterOnlineMode();
      this.showOnlineNotification();
    }
    
    this.wasOnline = online;
    return online;
  },
  
  async enterOfflineMode() {
    // Switch to local data sources
    await this.configureOfflineMode();
    
    // Show offline indicator
    this.updateUIForOfflineMode();
    
    // Queue sync operations
    await this.initializeSyncQueue();
  }
};
```

#### Offline Indicators
- **Status Bar**: Persistent offline/online indicator
- **Contextual Alerts**: Offline-specific user guidance
- **Sync Status**: Real-time synchronization progress
- **Data Freshness**: Timestamps for offline data aging

### Emergency Operation Mode

#### Extended Offline Scenarios
For situations requiring operation beyond 30 days:

```typescript
// Emergency operation configuration
export const EmergencyMode = {
  triggers: {
    extendedOffline: 25, // days
    lowStorage: 0.9,     // 90% capacity
    syncFailures: 10     // consecutive failures
  },
  
  actions: {
    dataCompression: true,
    nonEssentialPurge: true,
    emergencyNotification: true,
    reducedFunctionality: true
  },
  
  preserveCritical: [
    'student_enrollment',
    'daily_attendance',
    'emergency_contacts',
    'medical_information'
  ]
};
```

#### Data Prioritization
```typescript
// Critical data preservation
export const DataPriority = {
  critical: {
    retention: 'permanent',
    compression: 'minimal',
    data: ['enrollment', 'attendance', 'emergency_contacts']
  },
  
  important: {
    retention: '30_days',
    compression: 'moderate', 
    data: ['grades', 'assignments', 'parent_communications']
  },
  
  supplementary: {
    retention: '7_days',
    compression: 'aggressive',
    data: ['analytics', 'logs', 'cached_reports']
  }
};
```

### Performance Optimization

#### Offline Performance
- **Lazy Loading**: Load educational modules on demand
- **Virtual Scrolling**: Efficient rendering of large student lists
- **Data Compression**: Intelligent compression for storage efficiency
- **Background Processing**: Non-blocking sync operations

#### Storage Management
```typescript
// Storage optimization for educational data
export class OfflineStorageManager {
  async optimizeStorage() {
    // Compress old attendance records
    await this.compressHistoricalData('attendance', 30);
    
    // Archive completed academic terms
    await this.archiveCompletedTerms();
    
    // Clean up temporary files
    await this.cleanupTemporaryData();
    
    // Optimize database indexes
    await this.optimizeIndexes();
  }
  
  async checkStorageHealth() {
    const usage = await this.getStorageUsage();
    
    if (usage.percentage > 0.8) {
      await this.showStorageWarning();
      await this.suggestCleanup();
    }
    
    return usage;
  }
}
```

## 📡 API Reference

The School Management System PWA provides comprehensive RESTful APIs for integration with external educational systems, government databases, and third-party services.

### Authentication API

#### JWT-Based Authentication
All API requests require authentication using JSON Web Tokens with educational role-based access control.

```typescript
// Authentication endpoints
POST /api/auth/login
POST /api/auth/refresh
POST /api/auth/logout
GET  /api/auth/profile
PUT  /api/auth/profile
```

**Login Example:**
```typescript
// Login request
const loginRequest = {
  email: 'teacher@school.edu',
  password: 'securePassword123',
  role: 'teacher',
  schoolId: 'school-123'
};

// Response
const loginResponse = {
  accessToken: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...',
  refreshToken: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...',
  user: {
    id: 'user-456',
    email: 'teacher@school.edu',
    role: 'teacher',
    permissions: ['read:students', 'write:attendance'],
    schoolId: 'school-123'
  },
  expiresIn: 3600
};
```

### Student Management API

#### Comprehensive Student Data Operations
```typescript
// Student endpoints with FERPA compliance
GET    /api/students                    // List students with pagination
POST   /api/students                    // Create new student (admin only)
GET    /api/students/:id                // Get student details
PUT    /api/students/:id                // Update student information
DELETE /api/students/:id                // Soft delete student (admin only)
GET    /api/students/:id/attendance     // Student attendance history
GET    /api/students/:id/grades         // Student academic records
POST   /api/students/:id/photos         // Upload student photo
```

**Student Record Structure:**
```typescript
interface StudentRecord {
  id: string;
  studentId: string;              // School-assigned ID
  personalInfo: {
    firstName: string;
    lastName: string;
    middleName?: string;
    dateOfBirth: string;          // ISO date string
    gender: 'male' | 'female' | 'other';
    ethnicity?: string;
    primaryLanguage: string;
  };
  enrollmentInfo: {
    grade: string;
    classId: string;
    enrollmentDate: string;
    status: 'active' | 'inactive' | 'transferred';
    academicYear: string;
  };
  contactInfo: {
    guardians: GuardianContact[];
    emergency: EmergencyContact[];
    address: AddressInfo;
  };
  academicInfo: {
    gpa?: number;
    attendanceRate: number;
    specialPrograms: string[];
    accommodations: string[];
  };
  complianceInfo: {
    ferpaConsent: boolean;
    coppaConsent?: boolean;
    photoConsent: boolean;
    lastUpdated: string;
  };
}
```

### Attendance Management API

#### Real-Time Attendance Tracking
```typescript
// Attendance endpoints with offline sync
GET    /api/attendance                        // Get attendance records
POST   /api/attendance                        // Record attendance
PUT    /api/attendance/:id                   // Update attendance record
GET    /api/attendance/class/:classId        // Class attendance
GET    /api/attendance/student/:studentId    // Student attendance history
GET    /api/attendance/reports               // Attendance reports
POST   /api/attendance/bulk                  // Bulk attendance entry
```

**Attendance Record Example:**
```typescript
interface AttendanceRecord {
  id: string;
  studentId: string;
  classId: string;
  date: string;                 // ISO date string
  status: 'present' | 'absent' | 'tardy' | 'excused';
  timeIn?: string;              // ISO datetime string
  timeOut?: string;
  notes?: string;
  enteredBy: {
    userId: string;
    name: string;
    role: string;
    timestamp: string;
  };
  syncStatus: 'synced' | 'pending' | 'conflict';
  lastModified: string;
}

// Bulk attendance entry
const bulkAttendance = {
  classId: 'class-123',
  date: '2024-01-15',
  attendanceRecords: [
    { studentId: 'student-001', status: 'present', timeIn: '08:00:00' },
    { studentId: 'student-002', status: 'absent', notes: 'Sick' },
    { studentId: 'student-003', status: 'tardy', timeIn: '08:15:00' }
  ]
};
```

### Supply Management API

#### Comprehensive Inventory Tracking
```typescript
// Supply management with GPS tracking
GET    /api/supplies                    // List supplies with filters
POST   /api/supplies                    // Add new supply item
GET    /api/supplies/:id               // Get supply details
PUT    /api/supplies/:id               // Update supply information
DELETE /api/supplies/:id               // Remove supply item
GET    /api/supplies/low-stock         // Low stock alerts
POST   /api/supplies/:id/allocate      // Allocate supplies
GET    /api/supplies/reports           // Supply reports
POST   /api/supplies/:id/photos        // Upload supply photos
```

**Supply Item Structure:**
```typescript
interface SupplyItem {
  id: string;
  itemCode: string;
  name: string;
  description: string;
  category: string;
  specifications: {
    brand?: string;
    model?: string;
    serialNumber?: string;
    dimensions?: string;
    weight?: string;
  };
  inventory: {
    quantity: number;
    unit: string;
    minimumStock: number;
    maximumStock: number;
    reorderPoint: number;
    cost: number;
    lastInventoryDate: string;
  };
  location: {
    building: string;
    room: string;
    coordinates?: {
      latitude: number;
      longitude: number;
    };
    lastLocationUpdate: string;
  };
  status: 'available' | 'allocated' | 'maintenance' | 'disposed';
  allocations: AllocationRecord[];
  photos: PhotoRecord[];
  auditTrail: AuditRecord[];
}
```

### Infrastructure Monitoring API

#### Facility and Asset Management
```typescript
// Infrastructure management endpoints
GET    /api/infrastructure                    // List infrastructure items
POST   /api/infrastructure                    // Add infrastructure item
GET    /api/infrastructure/:id               // Get item details
PUT    /api/infrastructure/:id               // Update item information
GET    /api/infrastructure/maintenance        // Maintenance schedules
POST   /api/infrastructure/inspections       // Record inspections
GET    /api/infrastructure/reports           // Infrastructure reports
POST   /api/infrastructure/:id/photos        // Upload infrastructure photos
```

### Reporting and Analytics API

#### Educational Insights and Compliance Reporting
```typescript
// Advanced reporting endpoints
GET    /api/reports/attendance                // Attendance analytics
GET    /api/reports/academic                  // Academic performance
GET    /api/reports/supplies                  // Supply utilization
GET    /api/reports/infrastructure            // Facility conditions
GET    /api/reports/compliance               // FERPA/COPPA compliance
POST   /api/reports/custom                   // Generate custom report
GET    /api/reports/:id/export               // Export report data
```

**Report Generation Example:**
```typescript
// Custom report request
const reportRequest = {
  type: 'attendance_summary',
  parameters: {
    dateRange: {
      start: '2024-01-01',
      end: '2024-01-31'
    },
    classIds: ['class-123', 'class-456'],
    includeDetails: true,
    format: 'pdf'
  },
  deliveryOptions: {
    email: 'principal@school.edu',
    downloadLink: true,
    ferpaCompliant: true
  }
};

// Report response
const reportResponse = {
  reportId: 'report-789',
  status: 'generating',
  estimatedCompletion: '2024-01-15T10:30:00Z',
  downloadUrl: null,
  complianceChecked: true
};
```

### Synchronization API

#### Offline-First Data Synchronization
```typescript
// Sync endpoints for offline operations
POST   /api/sync/push                  // Push local changes
GET    /api/sync/pull                  // Pull remote changes
POST   /api/sync/resolve-conflicts     // Resolve data conflicts
GET    /api/sync/status               // Sync status and health
POST   /api/sync/queue                // Queue sync operations
```

**Sync Operation Example:**
```typescript
// Push local changes to server
const syncPush = {
  operations: [
    {
      type: 'CREATE',
      entity: 'attendance',
      data: attendanceRecord,
      timestamp: '2024-01-15T09:00:00Z',
      conflicts: []
    },
    {
      type: 'UPDATE',
      entity: 'student',
      data: studentUpdate,
      timestamp: '2024-01-15T09:15:00Z',
      conflicts: ['concurrent_modification']
    }
  ],
  deviceId: 'device-abc123',
  lastSyncTimestamp: '2024-01-14T15:30:00Z'
};
```

### API Response Formats

#### Standard Response Structure
```typescript
// Success response
interface APIResponse<T> {
  success: true;
  data: T;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    hasMore?: boolean;
  };
  timestamp: string;
}

// Error response
interface APIError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
    educationalContext?: {
      entityType: string;
      complianceImpact: 'LOW' | 'MEDIUM' | 'HIGH';
      suggestedAction: string;
    };
  };
  timestamp: string;
}
```

### Rate Limiting and Security

#### API Protection Measures
```typescript
// Rate limiting configuration
const rateLimits = {
  authentication: '5 requests per minute',
  dataRetrieval: '100 requests per minute',
  dataModification: '50 requests per minute',
  reporting: '10 requests per hour',
  bulkOperations: '5 requests per hour'
};

// Security headers
const securityHeaders = {
  'X-API-Version': '1.0',
  'X-Educational-Compliance': '2024-01',
  'X-Rate-Limit-Remaining': '95',
  'X-Rate-Limit-Reset': '1642248000'
};
```

## 🔧 Troubleshooting

Common issues and solutions for the School Management System PWA, organized by category with educational context and specific resolution procedures.

### Installation and Setup Issues

#### Node.js Version Compatibility
**Problem**: Build failures due to Node.js version mismatch
```bash
Error: The engine "node" is incompatible with this module
```

**Solution**:
```bash
# Check current Node.js version
node --version

# Install correct version using nvm
nvm install 18.17.0
nvm use 18.17.0

# Verify version
node --version  # Should show v18.17.0+

# Clear npm cache and reinstall
npm cache clean --force
rm -rf node_modules package-lock.json
npm ci
```

#### Educational Environment Variables Missing
**Problem**: Application fails to start due to missing educational configuration
```bash
Error: Educational compliance configuration not found
```

**Solution**:
```bash
# Create complete .env file
cat > .env << EOF
# Educational Configuration
REACT_APP_EDUCATIONAL_MODE=true
REACT_APP_FERPA_COMPLIANCE=true
REACT_APP_COPPA_COMPLIANCE=true

# PWA Configuration  
REACT_APP_PWA_MODE=true
REACT_APP_OFFLINE_MODE_ENABLED=true

# Security Configuration
REACT_APP_ENCRYPTION_KEY=your-256-bit-encryption-key-here
REACT_APP_JWT_SECRET=your-jwt-secret-key-here

# AWS Configuration (Production)
REACT_APP_AWS_REGION=us-east-1
REACT_APP_COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
EOF

# Validate configuration
npm run educational:setup
```

### Service Worker and PWA Issues

#### Service Worker Registration Failures
**Problem**: PWA functionality not working, offline capabilities unavailable

**Symptoms**:
- No offline mode available
- Application doesn't work without internet
- Missing PWA installation prompt

**Diagnosis**:
```bash
# Check service worker status in browser console
navigator.serviceWorker.getRegistrations()
  .then(registrations => console.log(registrations));

# Verify service worker file exists
ls -la public/service-worker.js
ls -la build/service-worker.js
```

**Solution**:
```bash
# Regenerate service worker
npm run workbox:generate

# Clear browser cache
# Chrome: Dev Tools → Application → Storage → Clear Storage
# Firefox: Dev Tools → Storage → Clear All

# Restart development server
npm start

# Verify PWA configuration
npm run lighthouse:ci
```

#### IndexedDB Storage Issues
**Problem**: Offline data not persisting, storage quota exceeded

**Symptoms**:
```javascript
Error: QuotaExceededError: Failed to execute 'add' on 'IDBObjectStore'
```

**Solution**:
```typescript
// Check storage usage
const checkStorageUsage = async () => {
  if ('storage' in navigator && 'estimate' in navigator.storage) {
    const estimate = await navigator.storage.estimate();
    console.log(`Storage used: ${estimate.usage} bytes`);
    console.log(`Storage available: ${estimate.quota} bytes`);
    console.log(`Usage percentage: ${(estimate.usage / estimate.quota * 100).toFixed(2)}%`);
  }
};

// Clear old data
const cleanupStorage = async () => {
  // Open IndexedDB
  const db = await openDB('school-management-db');
  
  // Clear old attendance records (older than 90 days)
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - 90);
  
  const transaction = db.transaction(['attendance'], 'readwrite');
  const store = transaction.objectStore('attendance');
  const index = store.index('date');
  
  const range = IDBKeyRange.upperBound(cutoffDate.toISOString());
  await index.delete(range);
};
```

### Educational Compliance Issues

#### FERPA Compliance Validation Errors
**Problem**: FERPA compliance tests failing

**Common Issues**:
- Audit logging not working
- Unauthorized data access
- Missing parental consent tracking

**Solution**:
```typescript
// Verify FERPA configuration
const validateFERPA = async () => {
  const config = {
    auditLogging: process.env.REACT_APP_AUDIT_LOGGING === 'true',
    accessControls: process.env.REACT_APP_RBAC_ENABLED === 'true',
    dataEncryption: process.env.REACT_APP_ENCRYPTION_ENABLED === 'true',
    parentalRights: process.env.REACT_APP_PARENTAL_RIGHTS === 'true'
  };
  
  console.log('FERPA Configuration:', config);
  
  // Test audit logging
  await auditService.logDataAccess({
    userId: 'test-user',
    studentId: 'test-student',
    action: 'view_record',
    timestamp: new Date(),
    ferpaCompliant: true
  });
  
  return config;
};

// Run FERPA validation
npm run test:ferpa-compliance
```

#### COPPA Age Verification Issues
**Problem**: Age verification failing for students under 13

**Solution**:
```typescript
// Fix COPPA age verification
const fixCOPPAVerification = async () => {
  // Update student records with proper age calculation
  const students = await studentService.getAllStudents();
  
  for (const student of students) {
    const age = calculateAge(new Date(student.dateOfBirth));
    
    if (age < 13) {
      // Require parental consent
      await consentService.requireParentalConsent(student.id);
      
      // Limit data collection
      await dataService.applyDataMinimization(student.id);
      
      // Update compliance flags
      await studentService.updateComplianceStatus(student.id, {
        coppaProtected: true,
        parentalConsentRequired: true,
        dataCollectionLevel: 'minimal'
      });
    }
  }
};
```

### Performance and Network Issues

#### Slow Loading in Educational Environments
**Problem**: Application loads slowly on school networks

**Diagnosis**:
```bash
# Run Lighthouse performance audit
npm run lighthouse

# Analyze bundle size
npm run analyze

# Check network requests
# Browser DevTools → Network tab
```

**Optimization Solutions**:
```bash
# Enable compression
# In .htaccess or server configuration
<IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE text/plain
    AddOutputFilterByType DEFLATE text/html
    AddOutputFilterByType DEFLATE text/css
    AddOutputFilterByType DEFLATE application/javascript
</IfModule>

# Optimize images
npm install --save-dev imagemin imagemin-webpack-plugin
npm run build:optimized

# Enable service worker caching
npm run workbox:generate-sw
```

#### Offline Sync Conflicts
**Problem**: Data conflicts when going back online after extended offline use

**Symptoms**:
- Duplicate attendance records
- Conflicting student information
- Lost data changes

**Resolution Strategy**:
```typescript
// Implement educational conflict resolution
const resolveEducationalConflicts = async (conflicts: DataConflict[]) => {
  const resolutions = await Promise.all(
    conflicts.map(async (conflict) => {
      switch (conflict.entityType) {
        case 'attendance':
          // Teacher-entered data takes priority
          return await resolveAttendanceConflict(conflict);
        
        case 'grades':
          // Most recent with teacher verification
          return await resolveGradeConflict(conflict);
        
        case 'enrollment':
          // Requires administrative review
          return await flagForAdminReview(conflict);
        
        default:
          return await defaultResolution(conflict);
      }
    })
  );
  
  return resolutions;
};

// Manual conflict resolution interface
const showConflictResolutionUI = (conflicts: DataConflict[]) => {
  // Display conflicts to authorized user
  // Allow manual resolution choice
  // Update all affected records
};
```

### Authentication and Authorization Issues

#### JWT Token Expiration Problems
**Problem**: Users getting logged out frequently during educational activities

**Solution**:
```typescript
// Implement token refresh strategy
const setupTokenRefresh = () => {
  // Check token expiration before each request
  axios.interceptors.request.use(async (config) => {
    const token = getStoredToken();
    
    if (token && isTokenExpiringSoon(token)) {
      try {
        const newToken = await refreshToken();
        setStoredToken(newToken);
        config.headers.Authorization = `Bearer ${newToken}`;
      } catch (error) {
        // Redirect to login if refresh fails
        window.location.href = '/login';
      }
    }
    
    return config;
  });
  
  // Handle 401 responses
  axios.interceptors.response.use(
    response => response,
    async (error) => {
      if (error.response?.status === 401) {
        try {
          const newToken = await refreshToken();
          setStoredToken(newToken);
          // Retry original request
          return axios.request(error.config);
        } catch (refreshError) {
          window.location.href = '/login';
        }
      }
      return Promise.reject(error);
    }
  );
};
```

### Deployment and CI/CD Issues

#### AWS Amplify Build Failures
**Problem**: Deployment failing in CI/CD pipeline

**Common Build Errors**:
```bash
# Memory allocation error
Error: JavaScript heap out of memory

# Solution: Increase memory limit
export NODE_OPTIONS="--max-old-space-size=8192"
npm run build
```

**Amplify Configuration Debug**:
```yaml
# In amplify.yml - Add debugging
version: 1
applications:
  - appRoot: src/web
    frontend:
      phases:
        preBuild:
          commands:
            - echo "Node version:" $(node --version)
            - echo "NPM version:" $(npm --version)
            - echo "Available memory:" $(free -h)
            - npm ci --production=false
            
        build:
          commands:
            - echo "Starting educational PWA build..."
            - export NODE_OPTIONS="--max-old-space-size=8192"
            - npm run educational:validate
            - npm run build:production
            - echo "Build completed successfully"
```

#### Lighthouse CI Failures
**Problem**: PWA compliance tests failing in CI/CD

**Solution**:
```bash
# Local debugging
npm run lighthouse:ci -- --verbose

# Fix common PWA issues
# 1. Ensure manifest.json is valid
npx pwa-asset-generator logo.svg public/icons --manifest public/manifest.json

# 2. Fix service worker issues
npm run workbox:generate-sw

# 3. Verify HTTPS in production
# Check amplify.yml for HTTPS configuration
```

### Browser Compatibility Issues

#### iOS Safari PWA Problems
**Problem**: PWA features not working properly on iOS devices

**Solutions**:
```html
<!-- Add iOS-specific meta tags -->
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="School Management">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
```

```typescript
// Handle iOS-specific service worker issues
const isiOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

if (isiOS) {
  // iOS-specific PWA handling
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    // Custom iOS installation instructions
    showIOSInstallationInstructions();
  });
}
```

### Emergency Troubleshooting

#### Complete System Reset
**When all else fails, use the nuclear option:**

```bash
# 1. Clear all caches and storage
rm -rf node_modules
rm package-lock.json
npm cache clean --force

# 2. Clear browser data
# Go to browser settings and clear all site data for the application

# 3. Reset IndexedDB
# Browser DevTools → Application → Storage → IndexedDB → Delete database

# 4. Reinstall with exact versions
npm ci

# 5. Regenerate all configuration
npm run educational:setup
npm run workbox:generate

# 6. Verify everything works
npm run educational:validate
npm test
npm run lighthouse:ci
```

### Getting Help

#### Support Channels
1. **Internal IT Support**: Contact your school's IT administrator
2. **Developer Documentation**: Check `/docs` folder for detailed guides
3. **Community Forums**: Educational technology implementation support
4. **Professional Support**: Enterprise support for large deployments

#### Diagnostic Information
When reporting issues, include:
```bash
# System information
echo "Node.js: $(node --version)"
echo "npm: $(npm --version)"
echo "OS: $(uname -a)"

# Application information
echo "App version: $(npm run version --silent)"
echo "Build timestamp: $(cat build/build-info.json)"

# Browser information (from browser console)
console.log('Browser:', navigator.userAgent);
console.log('PWA support:', 'serviceWorker' in navigator);
console.log('IndexedDB support:', 'indexedDB' in window);
```

## 🤝 Contributing

We welcome contributions from the educational technology community! The School Management System PWA is built to serve educational institutions worldwide, and community input helps ensure it meets diverse educational needs.

### Code of Conduct

This project follows a comprehensive code of conduct focused on educational values:

- **Educational Focus**: All contributions should prioritize student learning and educational outcomes
- **Privacy First**: Respect student privacy and educational data protection requirements
- **Inclusive Design**: Ensure accessibility and inclusivity for all educational stakeholders
- **Collaboration**: Foster collaborative development that mirrors educational best practices
- **Compliance**: Maintain strict adherence to educational regulations and standards

### Getting Started as a Contributor

#### 1. Development Environment Setup
```bash
# Fork and clone the repository
git clone https://github.com/your-username/school-management-pwa.git
cd school-management-pwa/src/web

# Set up development environment
npm ci
cp .env.example .env

# Run initial setup and validation
npm run educational:setup
npm run test:ci
```

#### 2. Understanding the Educational Context
Before contributing, familiarize yourself with:
- **FERPA Requirements**: Student privacy and data protection
- **COPPA Compliance**: Children's online privacy protection
- **WCAG 2.1 AA**: Accessibility standards for educational inclusion
- **Offline-First Design**: Ensuring educational continuity without connectivity

#### 3. Development Workflow
```bash
# Create feature branch with educational context
git checkout -b feature/attendance-bulk-entry-enhancement

# Make changes following educational coding standards
# Run comprehensive validation
npm run lint
npm run type-check
npm run test:coverage
npm run test:accessibility
npm run test:compliance

# Commit with educational impact description
git commit -m "feat(attendance): Add bulk entry for large classes

- Enables teachers to efficiently record attendance for 30+ students
- Maintains FERPA compliance with audit trails
- Supports offline operation for poor connectivity areas
- Includes accessibility features for keyboard navigation

Educational Impact: Reduces attendance recording time by 60%
Compliance: Maintains full FERPA audit logging"
```

### Contribution Types

#### 🎓 Educational Feature Enhancements
- **Student Management**: Enrollment, academic tracking, parent communication
- **Classroom Operations**: Attendance, gradebook, assignment management
- **Administrative Tools**: Reporting, compliance monitoring, data analysis
- **Communication Systems**: Parent notifications, staff coordination

#### 🔧 Technical Improvements
- **Performance Optimization**: Faster loading for low-bandwidth environments
- **Offline Capabilities**: Enhanced 30-day offline operation features  
- **PWA Enhancements**: Better native app experience and installation
- **Security Hardening**: Additional data protection and privacy measures

#### ♿ Accessibility Improvements
- **Screen Reader Support**: Enhanced ARIA labels and semantic structure
- **Keyboard Navigation**: Complete keyboard accessibility for all features
- **Visual Accessibility**: High contrast modes and scalable interfaces
- **Cognitive Accessibility**: Simplified workflows and clear information architecture

#### 🛡️ Compliance and Security
- **FERPA Enhancements**: Improved student data protection measures
- **COPPA Features**: Better parental consent and data minimization
- **Audit Capabilities**: Enhanced logging and compliance reporting
- **Privacy Controls**: Additional user privacy and data control features

### Educational Testing Requirements

All contributions must pass comprehensive educational testing:

#### 1. Functional Testing
```bash
# Educational workflow testing
npm run test:educational-workflows

# Role-based access testing
npm run test:rbac

# Data privacy testing
npm run test:privacy-protection
```

#### 2. Compliance Testing
```bash
# FERPA compliance validation
npm run test:ferpa-compliance

# COPPA compliance validation  
npm run test:coppa-compliance

# Accessibility compliance (WCAG 2.1 AA)
npm run test:accessibility
```

#### 3. Performance Testing
```bash
# Educational device performance testing
npm run test:performance

# Offline operation testing
npm run test:offline-capabilities

# PWA compliance testing
npm run test:pwa-compliance
```

### Documentation Standards

#### Code Documentation
```typescript
/**
 * Records student attendance with FERPA compliance and offline support
 * 
 * @param attendanceData - Student attendance information with validation
 * @param options - Recording options including offline mode and audit settings
 * @returns Promise resolving to attendance record with compliance metadata
 * 
 * @educational_impact Enables teachers to efficiently track student presence
 * @ferpa_compliance All attendance access is logged with user identification
 * @offline_support Works completely offline with sync when connection returns
 * 
 * @example
 * ```typescript
 * const attendance = await recordAttendance({
 *   studentId: 'student-123',
 *   status: 'present',
 *   classId: 'math-grade5',
 *   recordedBy: 'teacher-456'
 * }, {
 *   auditLog: true,
 *   offlineMode: true
 * });
 * ```
 */
export async function recordAttendance(
  attendanceData: AttendanceRecord,
  options: RecordingOptions = {}
): Promise<AttendanceResult> {
  // Implementation with educational context
}
```

#### Educational Feature Documentation
Each new educational feature requires comprehensive documentation:

1. **Educational Context**: Why the feature benefits student learning
2. **Role-Based Usage**: How different educational roles interact with the feature
3. **Compliance Impact**: How the feature maintains or enhances regulatory compliance
4. **Offline Behavior**: How the feature works without internet connectivity
5. **Accessibility Support**: How the feature supports users with disabilities

### Pull Request Process

#### 1. Educational Impact Assessment
Before submitting, evaluate your contribution's educational impact:

```markdown
## Educational Impact Assessment

### Learning Outcome Improvement
- How does this change improve student learning outcomes?
- What educational workflows are enhanced?
- Which educational stakeholders benefit most?

### Accessibility Enhancement
- Does this improve accessibility for students with disabilities?
- Are there new keyboard navigation features?
- Is screen reader compatibility maintained or improved?

### Compliance Strengthening  
- How does this maintain or improve FERPA compliance?
- Are there COPPA considerations for younger students?
- Does this enhance data privacy protection?

### Operational Efficiency
- How much time does this save educators?
- Does this reduce administrative burden?
- Are there workflow improvements for daily operations?
```

#### 2. Pull Request Template
```markdown
## Educational Feature Enhancement

### Summary
Brief description of the educational problem solved and solution implemented.

### Changes Made
- [ ] Student management improvements
- [ ] Attendance tracking enhancements  
- [ ] Supply management features
- [ ] Infrastructure monitoring updates
- [ ] Compliance and security hardening
- [ ] Accessibility improvements
- [ ] Performance optimizations

### Educational Context
Detailed explanation of how this benefits educational institutions and student learning.

### Compliance Verification
- [ ] FERPA compliance maintained/improved
- [ ] COPPA requirements addressed
- [ ] WCAG 2.1 AA accessibility verified
- [ ] Data privacy protection enhanced

### Testing Completed
- [ ] Unit tests (90%+ coverage)
- [ ] Integration tests with educational workflows
- [ ] Accessibility testing with screen readers
- [ ] Compliance testing with educational scenarios
- [ ] Performance testing on educational devices
- [ ] Offline functionality verification

### Breaking Changes
List any breaking changes and migration instructions.

### Screenshots/Recordings
Visual demonstration of new educational features.
```

#### 3. Review Process
1. **Automated Testing**: All tests must pass including educational compliance
2. **Educational Review**: Assessment by educational stakeholders
3. **Technical Review**: Code quality and architecture review
4. **Accessibility Review**: Verification of inclusive design principles
5. **Security Review**: Privacy and compliance verification

### Community Guidelines

#### Educational Stakeholder Involvement
- **Teachers**: Classroom workflow expertise and daily usage feedback
- **Administrators**: School operations and compliance requirements  
- **IT Staff**: Technical implementation and security considerations
- **Students/Parents**: End-user experience and accessibility needs

#### Communication Standards
- Use educational terminology correctly and consistently
- Provide context for non-educational developers
- Respect privacy requirements in all discussions
- Foster inclusive and supportive communication

#### Recognition and Attribution
Contributors are recognized in multiple ways:
- **Code Contributors**: Attribution in source code and documentation
- **Educational Advisors**: Recognition in educational impact assessments
- **Accessibility Champions**: Special recognition for inclusive design contributions
- **Community Leaders**: Acknowledgment for fostering educational technology collaboration

### Long-term Vision

The School Management System PWA aims to:
- **Bridge the Digital Divide**: Provide equal educational technology access regardless of connectivity
- **Enhance Educational Equity**: Support all students with comprehensive accessibility features
- **Strengthen Data Privacy**: Set new standards for educational data protection
- **Foster Global Education**: Support diverse educational systems and requirements worldwide

Your contributions help achieve these goals and improve education for students globally. Thank you for supporting educational technology advancement!

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

### Educational Use Permissions

This software is specifically designed for educational institutions and includes additional permissions for educational use:

- **Educational Institution Use**: Free for all public and private educational institutions
- **Student Data Protection**: Built-in compliance with FERPA, COPPA, and international privacy laws
- **Non-Commercial Educational Use**: Unrestricted use for educational purposes without commercial intent
- **Research and Development**: Academic research and educational technology development permitted

### Compliance Statement

This software has been designed and tested to meet the following educational compliance standards:
- **FERPA (Family Educational Rights and Privacy Act)**: Full compliance with student record privacy requirements
- **COPPA (Children's Online Privacy Protection Act)**: Complete adherence to children's online privacy protection
- **WCAG 2.1 AA (Web Content Accessibility Guidelines)**: Comprehensive accessibility compliance
- **Section 508**: Federal accessibility requirements for educational technology

---

*Built with ❤️ for education by the educational technology community*

**Version**: 1.0.0  
**Last Updated**: January 2024  
**Educational Compliance**: FERPA, COPPA, WCAG 2.1 AA  
**PWA Score**: 95+  
**Offline Capability**: 30 days  
**Browser Support**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+

For technical support, educational implementation guidance, or compliance questions, please contact our educational support team or review our comprehensive documentation in the `/docs` directory.