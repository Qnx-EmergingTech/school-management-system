# School Management System PWA - Component Library Documentation

## Table of Contents

1. [Introduction](#introduction)
2. [Architecture Overview](#architecture-overview)
3. [Component Hierarchy](#component-hierarchy)
4. [Common Components](#common-components)
5. [Educational Components](#educational-components)
6. [Role-Based Access Control](#role-based-access-control)
7. [Offline Capabilities](#offline-capabilities)
8. [Accessibility Features](#accessibility-features)
9. [Educational Compliance](#educational-compliance)
10. [TypeScript Interfaces](#typescript-interfaces)
11. [Usage Examples](#usage-examples)
12. [Testing Guidelines](#testing-guidelines)
13. [Performance Optimization](#performance-optimization)
14. [Troubleshooting](#troubleshooting)

---

## Introduction

The School Management System PWA Component Library provides a comprehensive set of React components designed specifically for educational institutions operating in resource-constrained environments. Built with offline-first principles, this library ensures uninterrupted school operations for up to 30 days without network connectivity while maintaining full compliance with FERPA and COPPA educational privacy regulations.

### Key Features

- **Offline-First Architecture**: Complete functionality without network dependency
- **Educational Compliance**: FERPA/COPPA compliant data handling and privacy protection
- **Role-Based Access Control**: Distinct interfaces for District Admins, Principals, Teachers, and Supply Officers
- **WCAG 2.1 AA Accessibility**: Full screen reader support and keyboard navigation
- **PWA Optimization**: Service worker integration with intelligent caching strategies
- **TypeScript-First**: Comprehensive type safety with educational domain modeling

### System Requirements

- React 18.2+
- TypeScript 5.3+
- TailwindCSS 3.4+
- IndexedDB-compatible browser
- Service Worker support

---

## Architecture Overview

### Component-Based Architecture

The School Management System uses a hierarchical component architecture that mirrors the educational organizational structure:

```mermaid
graph TB
    subgraph "Application Shell"
        A[App Component] --> B[Authentication Provider]
        B --> C[Role-Based Router]
    end
    
    subgraph "Core Layout"
        C --> D[Header Component]
        C --> E[Main Content Area]
        C --> F[Sidebar Navigation]
        C --> G[Footer Component]
    end
    
    subgraph "Educational Modules"
        E --> H[Student Management]
        E --> I[Academic Management]
        E --> J[Staff Management]
        E --> K[Supply Management]
        E --> L[Infrastructure Management]
    end
    
    subgraph "Common Components"
        M[Forms & Inputs]
        N[Data Tables]
        O[Charts & Analytics]
        P[Notifications]
    end
    
    H --> M
    I --> N
    J --> O
    K --> P
```

### Barrel Export Pattern

All components use a consistent barrel export pattern for clean imports and better tree-shaking:

```typescript
// Main component index
export * from './Layout';
export * from './Navigation';
export * from './Forms';
export * from './Tables';
export * from './Charts';
export * from './Notifications';
export * from './Cards';
export * from './Modals';
export * from './Buttons';
export * from './Loading';
export * from './ErrorBoundary';

// Educational modules
export * from './student';
export * from './academic';
export * from './staff';
export * from './supply';
export * from './infrastructure';
export * from './attendance';
export * from './reports';
export * from './dashboard';
export * from './settings';
export * from './onboarding';
export * from './auth';
```

### Service Worker Integration

Components seamlessly integrate with the service worker for offline-first operations:

```typescript
// Service worker communication pattern
interface PWAComponentProps {
  offlineMode?: boolean;
  syncStatus?: 'synced' | 'pending' | 'error';
  onOfflineAction?: (action: OfflineAction) => void;
}

// Example usage in components
const StudentForm: React.FC<StudentFormProps & PWAComponentProps> = ({
  offlineMode = false,
  syncStatus = 'synced',
  onOfflineAction
}) => {
  // Component implementation with offline support
};
```

---

## Component Hierarchy

### Level 1: Application Shell

#### App Component
- **Purpose**: Root application component with PWA shell architecture
- **Responsibilities**: Service worker registration, authentication routing, global error handling
- **Key Features**: Offline-first initialization, educational context setup

#### Authentication Provider
- **Purpose**: Centralized authentication state management
- **Responsibilities**: JWT token handling, role-based access control, offline session management
- **Key Features**: MFA support, 8-hour offline sessions, educational role hierarchy

### Level 2: Layout Components

#### Header Component
```typescript
interface HeaderProps {
  userRole: UserRole;
  schoolName: string;
  offlineMode: boolean;
  syncStatus: SyncStatus;
  onEmergencyAlert?: () => void;
}

const Header: React.FC<HeaderProps> = ({
  userRole,
  schoolName,
  offlineMode,
  syncStatus,
  onEmergencyAlert
}) => {
  // Role-based header with emergency notification capabilities
  return (
    <header className="bg-primary-600 text-white shadow-lg">
      <div className="flex items-center justify-between px-6 py-4">
        {/* School branding */}
        <div className="flex items-center space-x-3">
          <SchoolLogo className="h-8 w-8" />
          <h1 className="text-xl font-semibold">{schoolName}</h1>
        </div>
        
        {/* Status indicators */}
        <div className="flex items-center space-x-4">
          <OfflineIndicator isOffline={offlineMode} />
          <SyncStatusIndicator status={syncStatus} />
          {hasRole(userRole, [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN]) && (
            <EmergencyAlertButton onClick={onEmergencyAlert} />
          )}
        </div>
        
        {/* User menu */}
        <UserMenu userRole={userRole} />
      </div>
    </header>
  );
};
```

#### Sidebar Navigation
```typescript
interface SidebarProps {
  userRole: UserRole;
  currentPath: string;
  offlineCapable: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({
  userRole,
  currentPath,
  offlineCapable
}) => {
  const navigationItems = useMemo(() => 
    getNavigationForRole(userRole), [userRole]
  );

  return (
    <aside className="w-64 bg-gray-50 border-r border-gray-200">
      <nav className="mt-5 px-3">
        {navigationItems.map((item) => (
          <NavigationItem
            key={item.path}
            {...item}
            active={currentPath === item.path}
            disabled={!offlineCapable && item.requiresNetwork}
          />
        ))}
      </nav>
    </aside>
  );
};
```

### Level 3: Educational Modules

#### Student Management Module
- **Components**: StudentForm, StudentList, StudentProfile, StudentEnrollment
- **Features**: FERPA-compliant data handling, photo capture, bulk operations
- **Offline Support**: Local enrollment with background sync

#### Academic Management Module  
- **Components**: ClassManagement, GradeTracking, CurriculumPlanning
- **Features**: Academic year management, performance analytics
- **Offline Support**: Grade entry and attendance tracking

#### Supply Management Module
- **Components**: InventoryTracking, SupplyAllocation, AssetLifecycle
- **Features**: GPS-tagged asset tracking, photo documentation
- **Offline Support**: Supply distribution with location tracking

---

## Common Components

### Form Components

#### Input Component
```typescript
interface InputProps {
  label: string;
  type: 'text' | 'email' | 'password' | 'number' | 'tel';
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  educationalContext?: 'student' | 'staff' | 'supply';
  ferpaProtected?: boolean;
  validationRules?: ValidationRule[];
  ariaDescribedBy?: string;
}

const Input: React.FC<InputProps> = ({
  label,
  type,
  value,
  onChange,
  required = false,
  disabled = false,
  educationalContext,
  ferpaProtected = false,
  validationRules = [],
  ariaDescribedBy,
  ...props
}) => {
  const [errors, setErrors] = useState<string[]>([]);
  const [isFocused, setIsFocused] = useState(false);
  const inputId = useId();
  
  // Real-time validation with debouncing
  const debouncedValidation = useMemo(
    () => debounce((val: string) => {
      const validationErrors = validateField(val, validationRules);
      setErrors(validationErrors);
    }, 300),
    [validationRules]
  );

  useEffect(() => {
    if (value) {
      debouncedValidation(value);
    }
  }, [value, debouncedValidation]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    
    // Educational context-specific formatting
    const formattedValue = formatEducationalField(
      newValue,
      type,
      educationalContext
    );
    
    onChange(formattedValue);
  };

  return (
    <div className="mb-4">
      <label
        htmlFor={inputId}
        className={`block text-sm font-medium mb-2 ${
          required ? 'after:content-["*"] after:text-red-500' : ''
        }`}
      >
        {label}
        {ferpaProtected && (
          <span className="ml-2 text-xs text-blue-600" title="FERPA Protected">
            🔒
          </span>
        )}
      </label>
      
      <input
        id={inputId}
        type={type}
        value={value}
        onChange={handleChange}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        disabled={disabled}
        required={required}
        className={`
          w-full px-3 py-2 border rounded-md
          ${errors.length > 0 ? 'border-red-500' : 'border-gray-300'}
          ${isFocused ? 'ring-2 ring-primary-500' : ''}
          ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}
        `}
        aria-describedby={ariaDescribedBy || (errors.length > 0 ? `${inputId}-error` : undefined)}
        aria-invalid={errors.length > 0}
        {...props}
      />
      
      {errors.length > 0 && (
        <div id={`${inputId}-error`} className="mt-1 text-sm text-red-600">
          {errors.map((error, index) => (
            <p key={index}>{error}</p>
          ))}
        </div>
      )}
    </div>
  );
};
```

#### PhotoCapture Component
```typescript
interface PhotoCaptureProps {
  onPhotoCapture: (photo: CapturedPhoto) => void;
  maxFileSize?: number;
  requiredDimensions?: { width: number; height: number };
  educationalPurpose: 'student_id' | 'facility_condition' | 'supply_receipt';
  ferpaCompliant?: boolean;
}

const PhotoCapture: React.FC<PhotoCaptureProps> = ({
  onPhotoCapture,
  maxFileSize = 2 * 1024 * 1024, // 2MB
  requiredDimensions,
  educationalPurpose,
  ferpaCompliant = true
}) => {
  const [isCapturing, setIsCapturing] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment', // Prefer back camera
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCapturing(true);
      }
    } catch (error) {
      console.error('Camera access failed:', error);
      // Fallback to file input
    }
  };

  const capturePhoto = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const video = videoRef.current;
    const context = canvas.getContext('2d');
    
    if (!context) return;

    // Set canvas dimensions
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Draw video frame to canvas
    context.drawImage(video, 0, 0);
    
    // Get image data
    const imageData = canvas.toDataURL('image/jpeg', 0.8);
    
    // Compress and optimize for educational use
    const compressedPhoto = await compressPhotoForEducation(
      imageData,
      educationalPurpose,
      maxFileSize
    );
    
    // Add educational metadata
    const capturedPhoto: CapturedPhoto = {
      id: generateId('PHOTO'),
      dataUrl: compressedPhoto.dataUrl,
      blob: compressedPhoto.blob,
      filename: `${educationalPurpose}_${Date.now()}.jpg`,
      size: compressedPhoto.size,
      dimensions: {
        width: canvas.width,
        height: canvas.height
      },
      capturedAt: new Date().toISOString(),
      educationalPurpose,
      ferpaCompliant,
      metadata: {
        deviceInfo: navigator.userAgent,
        gpsCoordinates: await getCurrentGPSLocation(),
        compressionRatio: compressedPhoto.compressionRatio
      }
    };

    setPreview(imageData);
    onPhotoCapture(capturedPhoto);
    
    // Stop camera
    const stream = video.srcObject as MediaStream;
    stream.getTracks().forEach(track => track.stop());
    setIsCapturing(false);
  };

  return (
    <div className="photo-capture">
      {!isCapturing && !preview && (
        <div className="text-center">
          <button
            onClick={startCamera}
            className="btn-primary flex items-center gap-2"
          >
            <CameraIcon className="w-5 h-5" />
            Capture Photo
          </button>
          <p className="text-sm text-gray-600 mt-2">
            {ferpaCompliant && 'FERPA compliant photo capture'}
          </p>
        </div>
      )}

      {isCapturing && (
        <div className="relative">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full rounded-lg"
          />
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
            <button
              onClick={capturePhoto}
              className="bg-white rounded-full p-3 shadow-lg"
            >
              <div className="w-8 h-8 bg-red-500 rounded-full" />
            </button>
          </div>
        </div>
      )}

      {preview && (
        <div className="text-center">
          <img
            src={preview}
            alt="Captured photo preview"
            className="w-full max-w-md mx-auto rounded-lg"
          />
          <div className="mt-4 flex gap-2 justify-center">
            <button
              onClick={() => {
                setPreview(null);
                startCamera();
              }}
              className="btn-secondary"
            >
              Retake
            </button>
            <button
              onClick={() => setPreview(null)}
              className="btn-primary"
            >
              Use Photo
            </button>
          </div>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};
```

### Data Display Components

#### DataTable Component
```typescript
interface DataTableProps<T> {
  data: T[];
  columns: TableColumn<T>[];
  loading?: boolean;
  pagination?: PaginationConfig;
  sorting?: SortingConfig;
  filtering?: FilteringConfig;
  selection?: SelectionConfig<T>;
  educationalContext?: EducationalDataType;
  ferpaProtected?: boolean;
  onRowClick?: (row: T) => void;
  onBulkAction?: (action: string, selectedRows: T[]) => void;
}

const DataTable = <T extends Record<string, any>>({
  data,
  columns,
  loading = false,
  pagination,
  sorting,
  filtering,
  selection,
  educationalContext,
  ferpaProtected = false,
  onRowClick,
  onBulkAction
}: DataTableProps<T>) => {
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
  const [filterConfig, setFilterConfig] = useState<FilterConfig>({});
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  
  // Apply FERPA data masking based on user role
  const { user } = useAuthContext();
  const maskedData = useMemo(() => {
    if (!ferpaProtected) return data;
    
    return data.map(row => 
      maskEducationalData(row, user?.role, educationalContext)
    );
  }, [data, user?.role, ferpaProtected, educationalContext]);

  // Apply sorting and filtering
  const processedData = useMemo(() => {
    let processed = [...maskedData];
    
    // Apply filters
    Object.entries(filterConfig).forEach(([field, filter]) => {
      if (filter.value) {
        processed = processed.filter(row =>
          applyFilter(row[field], filter)
        );
      }
    });
    
    // Apply sorting
    if (sortConfig) {
      processed.sort((a, b) =>
        sortEducationalData(a, b, sortConfig, educationalContext)
      );
    }
    
    return processed;
  }, [maskedData, filterConfig, sortConfig, educationalContext]);

  const handleSort = (column: string) => {
    setSortConfig(prev => ({
      field: column,
      direction: prev?.field === column && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleRowSelection = (rowId: string, selected: boolean) => {
    setSelectedRows(prev => {
      const newSelection = new Set(prev);
      if (selected) {
        newSelection.add(rowId);
      } else {
        newSelection.delete(rowId);
      }
      return newSelection;
    });
  };

  if (loading) {
    return <TableSkeleton columns={columns.length} rows={10} />;
  }

  return (
    <div className="educational-data-table">
      {ferpaProtected && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
          <div className="flex items-center gap-2">
            <ShieldIcon className="w-5 h-5 text-blue-600" />
            <span className="text-sm text-blue-800">
              This data is protected under FERPA regulations
            </span>
          </div>
        </div>
      )}

      {filtering && (
        <FilterBar
          columns={columns}
          filterConfig={filterConfig}
          onChange={setFilterConfig}
          educationalContext={educationalContext}
        />
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {selection && (
                <th className="px-6 py-3 w-12">
                  <input
                    type="checkbox"
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedRows(new Set(processedData.map(row => row.id)));
                      } else {
                        setSelectedRows(new Set());
                      }
                    }}
                  />
                </th>
              )}
              {columns.map((column) => (
                <SortableHeader
                  key={column.key}
                  column={column}
                  sortConfig={sortConfig}
                  onSort={handleSort}
                />
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {processedData.map((row, index) => (
              <tr
                key={row.id || index}
                className="hover:bg-gray-50 cursor-pointer"
                onClick={() => onRowClick?.(row)}
              >
                {selection && (
                  <td className="px-6 py-4">
                    <input
                      type="checkbox"
                      checked={selectedRows.has(row.id)}
                      onChange={(e) => 
                        handleRowSelection(row.id, e.target.checked)
                      }
                      onClick={(e) => e.stopPropagation()}
                    />
                  </td>
                )}
                {columns.map((column) => (
                  <td key={column.key} className="px-6 py-4 whitespace-nowrap">
                    <TableCell
                      value={row[column.key]}
                      column={column}
                      educationalContext={educationalContext}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedRows.size > 0 && (
        <BulkActionBar
          selectedCount={selectedRows.size}
          availableActions={getBulkActionsForContext(educationalContext)}
          onAction={(action) =>
            onBulkAction?.(action, 
              processedData.filter(row => selectedRows.has(row.id))
            )
          }
        />
      )}

      {pagination && (
        <Pagination
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          pageSize={pagination.pageSize}
          onPageChange={pagination.onPageChange}
        />
      )}
    </div>
  );
};
```

### Notification Components

#### OfflineIndicator Component
```typescript
interface OfflineIndicatorProps {
  isOffline: boolean;
  syncStatus?: 'idle' | 'syncing' | 'error';
  pendingOperations?: number;
  onRetrySync?: () => void;
}

const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  isOffline,
  syncStatus = 'idle',
  pendingOperations = 0,
  onRetrySync
}) => {
  const [showDetails, setShowDetails] = useState(false);
  
  if (!isOffline && syncStatus === 'idle' && pendingOperations === 0) {
    return null;
  }

  return (
    <div className="offline-indicator">
      <button
        onClick={() => setShowDetails(!showDetails)}
        className={`
          flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium
          ${isOffline 
            ? 'bg-orange-100 text-orange-800 border border-orange-300' 
            : 'bg-green-100 text-green-800 border border-green-300'
          }
        `}
        aria-expanded={showDetails}
        aria-describedby="offline-details"
      >
        {isOffline ? (
          <WifiOffIcon className="w-4 h-4" />
        ) : (
          <WifiIcon className="w-4 h-4" />
        )}
        
        <span>
          {isOffline ? 'Offline Mode' : 'Online'}
          {pendingOperations > 0 && (
            <span className="ml-1 bg-white bg-opacity-50 px-2 py-1 rounded text-xs">
              {pendingOperations} pending
            </span>
          )}
        </span>
        
        {syncStatus === 'syncing' && (
          <LoadingSpinner className="w-4 h-4" />
        )}
        
        <ChevronDownIcon className="w-4 h-4" />
      </button>

      {showDetails && (
        <div
          id="offline-details"
          className="absolute top-full right-0 mt-2 w-72 bg-white border border-gray-200 rounded-lg shadow-lg p-4 z-50"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-medium">Connection Status</span>
              <span className={`
                px-2 py-1 rounded text-xs font-medium
                ${isOffline 
                  ? 'bg-orange-100 text-orange-800' 
                  : 'bg-green-100 text-green-800'
                }
              `}>
                {isOffline ? 'Offline' : 'Online'}
              </span>
            </div>

            {syncStatus === 'error' && (
              <div className="text-red-600 text-sm">
                <p>Sync failed. Some data may not be up to date.</p>
                {onRetrySync && (
                  <button
                    onClick={onRetrySync}
                    className="mt-2 text-blue-600 hover:text-blue-800"
                  >
                    Retry Sync
                  </button>
                )}
              </div>
            )}

            {pendingOperations > 0 && (
              <div className="text-sm">
                <p className="font-medium mb-1">Pending Operations:</p>
                <ul className="text-gray-600 space-y-1">
                  <li>• {pendingOperations} items waiting to sync</li>
                  <li>• Data will sync automatically when online</li>
                </ul>
              </div>
            )}

            {isOffline && (
              <div className="text-sm text-gray-600">
                <p className="font-medium mb-1">Offline Capabilities:</p>
                <ul className="space-y-1">
                  <li>• ✓ View and edit student records</li>
                  <li>• ✓ Record attendance</li>
                  <li>• ✓ Manage supply inventory</li>
                  <li>• ✓ Generate reports</li>
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
```

---

## Educational Components

### Student Management Components

#### StudentForm Component

The StudentForm component is a comprehensive multi-step wizard for managing student data with full FERPA/COPPA compliance and offline-first capabilities.

```typescript
interface StudentFormProps {
  mode: 'create' | 'edit' | 'view';
  studentId?: string;
  initialData?: Partial<Student>;
  onSubmit?: (student: Student) => Promise<void>;
  onCancel?: () => void;
  className?: string;
}

const StudentForm: React.FC<StudentFormProps> = ({
  mode,
  studentId,
  initialData,
  onSubmit,
  onCancel,
  className
}) => {
  // Multi-step form state management
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<StudentFormData>(() => 
    initialData ? transformToFormData(initialData) : getEmptyFormData()
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Educational context and permissions
  const { user, hasPermission, canAccessStudent } = useAuthContext();
  const { isOffline } = useOfflineStatus();
  
  // Student service for database operations
  const studentService = useMemo(() => new StudentService(), []);

  // Auto-save functionality for offline resilience
  const debouncedAutoSave = useMemo(
    () => debounce(async (data: StudentFormData) => {
      if (mode !== 'view') {
        try {
          await autoSaveFormData(`student-form-${studentId || 'new'}`, data);
        } catch (error) {
          console.error('Auto-save failed:', error);
        }
      }
    }, 2000),
    [mode, studentId]
  );

  // Auto-save on form data changes
  useEffect(() => {
    if (Object.keys(formData).length > 0) {
      debouncedAutoSave(formData);
    }
  }, [formData, debouncedAutoSave]);

  // Form steps configuration with educational context
  const formSteps = useMemo(() => [
    {
      id: 'basic-info',
      title: 'Basic Information',
      icon: UserIcon,
      fields: ['firstName', 'lastName', 'dateOfBirth', 'gender'],
      validation: validateBasicInfo,
      ferpaFields: ['firstName', 'lastName', 'dateOfBirth'],
      coppaRelevant: true
    },
    {
      id: 'guardian-info',
      title: 'Guardian Information',
      icon: UsersIcon,
      fields: ['guardianName', 'guardianPhone', 'guardianEmail', 'relationship'],
      validation: validateGuardianInfo,
      ferpaFields: ['guardianName', 'guardianPhone', 'guardianEmail'],
      required: (data: StudentFormData) => calculateAge(data.dateOfBirth) < 18
    },
    {
      id: 'academic-info',
      title: 'Academic Information',
      icon: AcademicCapIcon,
      fields: ['grade', 'academicYear', 'previousSchool', 'specialNeeds'],
      validation: validateAcademicInfo,
      ferpaFields: ['grade', 'academicYear', 'specialNeeds'],
      roleRestricted: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN]
    },
    {
      id: 'emergency-contacts',
      title: 'Emergency Contacts',
      icon: PhoneIcon,
      fields: ['emergencyContacts'],
      validation: validateEmergencyContacts,
      ferpaFields: ['emergencyContacts'],
      required: true
    },
    {
      id: 'medical-info',
      title: 'Medical Information',
      icon: HeartIcon,
      fields: ['allergies', 'medications', 'medicalConditions'],
      validation: validateMedicalInfo,
      ferpaFields: ['allergies', 'medications', 'medicalConditions'],
      sensitive: true,
      roleRestricted: [UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN]
    },
    {
      id: 'photo-documentation',
      title: 'Photo & Documentation',
      icon: CameraIcon,
      fields: ['photo', 'documents'],
      validation: validatePhotoAndDocs,
      optional: true,
      ferpaFields: ['photo']
    }
  ], []);

  // Calculate student age for COPPA/FERPA compliance
  const studentAge = useMemo(() => {
    if (!formData.dateOfBirth) return null;
    return calculateAge(formData.dateOfBirth);
  }, [formData.dateOfBirth]);

  // Determine compliance requirements
  const complianceInfo = useMemo(() => {
    const age = studentAge;
    return {
      isCOPPAApplicable: age !== null && age < 13,
      requiresParentalConsent: age !== null && age < 18,
      isFERPAProtected: true,
      canStudentAccessOwnRecords: age !== null && age >= 18
    };
  }, [studentAge]);

  // Step navigation with validation
  const canProceedToNextStep = useCallback(() => {
    const currentStepConfig = formSteps[currentStep];
    const stepErrors = currentStepConfig.validation(formData);
    
    // Check role-based restrictions
    if (currentStepConfig.roleRestricted && 
        !currentStepConfig.roleRestricted.includes(user?.role as UserRole)) {
      return false;
    }
    
    // Check required conditions
    if (typeof currentStepConfig.required === 'function') {
      if (!currentStepConfig.required(formData)) {
        return currentStepConfig.optional;
      }
    }
    
    return Object.keys(stepErrors).length === 0;
  }, [currentStep, formData, formSteps, user?.role]);

  const handleNextStep = () => {
    if (canProceedToNextStep() && currentStep < formSteps.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePreviousStep = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  // Handle form submission with educational compliance
  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      setErrors({});

      // Final validation across all steps
      const allErrors = formSteps.reduce((acc, step) => ({
        ...acc,
        ...step.validation(formData)
      }), {});

      if (Object.keys(allErrors).length > 0) {
        setErrors(allErrors);
        setIsSubmitting(false);
        return;
      }

      // Transform form data to student model
      const studentData: Student = await transformFormDataToStudent(formData, {
        mode,
        existingStudentId: studentId,
        complianceInfo,
        submittedBy: user?.id,
        submittedAt: new Date().toISOString(),
        offlineMode: isOffline
      });

      // Submit through service with offline support
      await studentService.saveStudent(studentData, {
        auditAction: mode === 'create' ? AuditAction.CREATE : AuditAction.UPDATE,
        complianceValidation: true,
        offlineCapable: true
      });

      // Clear auto-saved data on successful submission
      await clearAutoSavedData(`student-form-${studentId || 'new'}`);

      // Call parent callback
      await onSubmit?.(studentData);
      
    } catch (error) {
      console.error('Student form submission failed:', error);
      setErrors({
        submit: error instanceof Error ? error.message : 'Submission failed'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Render current step content
  const renderStepContent = () => {
    const step = formSteps[currentStep];
    
    return (
      <div className="step-content">
        {/* Compliance notices for sensitive steps */}
        {step.coppaRelevant && complianceInfo.isCOPPAApplicable && (
          <ComplianceNotice type="COPPA" />
        )}
        
        {step.ferpaFields.length > 0 && (
          <FERPANotice fields={step.ferpaFields} />
        )}

        {/* Step-specific form fields */}
        {step.id === 'basic-info' && (
          <BasicInfoStep
            data={formData}
            onChange={setFormData}
            errors={errors}
            mode={mode}
          />
        )}
        
        {step.id === 'guardian-info' && complianceInfo.requiresParentalConsent && (
          <GuardianInfoStep
            data={formData}
            onChange={setFormData}
            errors={errors}
            mode={mode}
            required={true}
          />
        )}
        
        {step.id === 'academic-info' && (
          <AcademicInfoStep
            data={formData}
            onChange={setFormData}
            errors={errors}
            mode={mode}
            userRole={user?.role}
          />
        )}
        
        {step.id === 'emergency-contacts' && (
          <EmergencyContactsStep
            data={formData}
            onChange={setFormData}
            errors={errors}
            mode={mode}
          />
        )}
        
        {step.id === 'medical-info' && 
         hasPermission('students', 'medical_records') && (
          <MedicalInfoStep
            data={formData}
            onChange={setFormData}
            errors={errors}
            mode={mode}
            sensitive={true}
          />
        )}
        
        {step.id === 'photo-documentation' && (
          <PhotoDocumentationStep
            data={formData}
            onChange={setFormData}
            errors={errors}
            mode={mode}
            ferpaCompliant={true}
          />
        )}
      </div>
    );
  };

  return (
    <div className={`student-form ${className || ''}`}>
      {/* Form header with progress indicator */}
      <div className="form-header mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-900">
            {mode === 'create' ? 'Enroll New Student' : 
             mode === 'edit' ? 'Edit Student Information' : 
             'Student Information'}
          </h2>
          
          {isOffline && (
            <div className="flex items-center gap-2 text-orange-600">
              <WifiOffIcon className="w-5 h-5" />
              <span className="text-sm">Offline Mode - Changes will sync when connected</span>
            </div>
          )}
        </div>

        {/* Progress indicator */}
        <StepProgress
          steps={formSteps}
          currentStep={currentStep}
          completedSteps={Array.from({ length: currentStep }, (_, i) => i)}
        />
      </div>

      {/* Form content */}
      <div className="form-body">
        {renderStepContent()}
      </div>

      {/* Form actions */}
      <div className="form-actions flex justify-between items-center mt-8 pt-6 border-t border-gray-200">
        <div className="flex gap-3">
          {currentStep > 0 && (
            <button
              type="button"
              onClick={handlePreviousStep}
              disabled={isSubmitting}
              className="btn-secondary"
            >
              Previous
            </button>
          )}
          
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="btn-outline"
          >
            Cancel
          </button>
        </div>

        <div className="flex gap-3">
          {currentStep < formSteps.length - 1 ? (
            <button
              type="button"
              onClick={handleNextStep}
              disabled={!canProceedToNextStep() || isSubmitting}
              className="btn-primary"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canProceedToNextStep() || isSubmitting}
              className="btn-primary flex items-center gap-2"
            >
              {isSubmitting && <LoadingSpinner className="w-4 h-4" />}
              {mode === 'create' ? 'Enroll Student' : 'Save Changes'}
            </button>
          )}
        </div>
      </div>

      {/* Error display */}
      {errors.submit && (
        <ErrorAlert
          message={errors.submit}
          className="mt-4"
        />
      )}
    </div>
  );
};
```

---

## Role-Based Access Control

### Role-Based Component Rendering

The system implements comprehensive role-based access control that governs component visibility and functionality:

```typescript
// Role-based wrapper component
interface RoleGuardProps {
  allowedRoles: UserRole[];
  fallbackComponent?: React.ComponentType;
  children: React.ReactNode;
}

const RoleGuard: React.FC<RoleGuardProps> = ({
  allowedRoles,
  fallbackComponent: Fallback,
  children
}) => {
  const { user } = useAuthContext();
  
  if (!user || !allowedRoles.includes(user.role)) {
    return Fallback ? <Fallback /> : null;
  }
  
  return <>{children}</>;
};

// Permission-based component visibility
interface PermissionGuardProps {
  resource: string;
  action: string;
  context?: any;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

const PermissionGuard: React.FC<PermissionGuardProps> = ({
  resource,
  action,
  context,
  fallback,
  children
}) => {
  const { hasPermission } = useAuthContext();
  
  if (!hasPermission(resource, action, context)) {
    return fallback ? <>{fallback}</> : null;
  }
  
  return <>{children}</>;
};

// Usage examples in educational components
const StudentManagementDashboard = () => {
  return (
    <div>
      {/* Principal and District Admin only */}
      <RoleGuard allowedRoles={[UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN]}>
        <EnrollmentStatistics />
        <BulkStudentActions />
      </RoleGuard>
      
      {/* Teachers can only see their assigned students */}
      <PermissionGuard resource="students" action="read">
        <StudentList 
          filter={user?.role === UserRole.TEACHER ? { teacherId: user.id } : undefined}
        />
      </PermissionGuard>
      
      {/* Supply officers cannot access student data */}
      <RoleGuard 
        allowedRoles={[UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN, UserRole.TEACHER]}
        fallbackComponent={() => <AccessDeniedMessage />}
      >
        <StudentDetailsPanel />
      </RoleGuard>
    </div>
  );
};
```

### Educational Role Hierarchy

```typescript
// Role hierarchy and permissions
const EDUCATIONAL_ROLE_HIERARCHY = {
  [UserRole.DISTRICT_ADMIN]: {
    level: 4,
    canAccessRoles: [UserRole.PRINCIPAL, UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    dataScope: 'district',
    capabilities: [
      'manage_all_schools',
      'system_administration',
      'policy_management',
      'cross_school_analytics',
      'user_management'
    ]
  },
  [UserRole.PRINCIPAL]: {
    level: 3,
    canAccessRoles: [UserRole.TEACHER, UserRole.SUPPLY_OFFICER],
    dataScope: 'school',
    capabilities: [
      'manage_school',
      'staff_oversight',
      'student_management',
      'facility_management',
      'budget_oversight',
      'emergency_management'
    ]
  },
  [UserRole.TEACHER]: {
    level: 2,
    canAccessRoles: [],
    dataScope: 'classroom',
    capabilities: [
      'manage_assigned_classes',
      'student_academic_records',
      'attendance_tracking',
      'grade_management',
      'parent_communication'
    ]
  },
  [UserRole.SUPPLY_OFFICER]: {
    level: 1,
    canAccessRoles: [],
    dataScope: 'supply_chain',
    capabilities: [
      'inventory_management',
      'supply_allocation',
      'asset_tracking',
      'procurement_requests',
      'condition_assessments'
    ]
  }
};

// Component-level role checking
const useRoleCapabilities = (requiredCapability: string) => {
  const { user } = useAuthContext();
  
  if (!user) return false;
  
  const roleConfig = EDUCATIONAL_ROLE_HIERARCHY[user.role];
  return roleConfig?.capabilities.includes(requiredCapability) || false;
};

// Educational context-aware permissions
const useEducationalPermissions = () => {
  const { user, hasPermission } = useAuthContext();
  
  return {
    canManageStudent: (studentId: string) => {
      if (!user) return false;
      
      // District admins and principals can manage all students in their scope
      if ([UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL].includes(user.role)) {
        return hasPermission('students', 'manage', { studentId, scope: user.scope });
      }
      
      // Teachers can only manage students in their assigned classes
      if (user.role === UserRole.TEACHER) {
        return hasPermission('students', 'manage', { 
          studentId, 
          teacherId: user.id,
          educationalInterest: true 
        });
      }
      
      return false;
    },
    
    canAllocateSupplies: () => {
      return [UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL, UserRole.SUPPLY_OFFICER]
        .includes(user?.role as UserRole);
    },
    
    canAccessFERPAData: (dataType: string, studentId?: string) => {
      if (!user) return false;
      
      // Check educational interest
      const hasEducationalInterest = hasPermission('students', 'ferpa_access', {
        dataType,
        studentId,
        educationalInterest: true,
        userRole: user.role
      });
      
      return hasEducationalInterest;
    }
  };
};
```

---

## Offline Capabilities

### Service Worker Integration

Components seamlessly integrate with service workers for offline functionality:

```typescript
// Offline-aware component hook
interface UseOfflineCapabilitiesProps {
  componentName: string;
  requiredData?: string[];
  fallbackData?: any;
}

const useOfflineCapabilities = ({
  componentName,
  requiredData = [],
  fallbackData
}: UseOfflineCapabilitiesProps) => {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [offlineData, setOfflineData] = useState(null);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'pending' | 'error'>('synced');
  
  useEffect(() => {
    // Listen to online/offline events
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    // Listen to service worker messages
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data.type === 'OFFLINE_DATA_READY') {
          setOfflineData(event.data.payload);
        }
        
        if (event.data.type === 'SYNC_STATUS_UPDATE') {
          setSyncStatus(event.data.payload.status);
        }
      });
    }
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  
  // Request offline data preparation
  useEffect(() => {
    if (isOffline && 'serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then((registration) => {
        registration.active?.postMessage({
          type: 'PREPARE_OFFLINE_DATA',
          payload: {
            componentName,
            requiredData
          }
        });
      });
    }
  }, [isOffline, componentName, requiredData]);
  
  const saveForOffline = async (data: any, key: string) => {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      registration.active?.postMessage({
        type: 'SAVE_OFFLINE_DATA',
        payload: { key, data }
      });
    }
  };
  
  const syncWhenOnline = async (operation: OfflineOperation) => {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      registration.active?.postMessage({
        type: 'QUEUE_SYNC_OPERATION',
        payload: operation
      });
    }
  };
  
  return {
    isOffline,
    offlineData: offlineData || fallbackData,
    syncStatus,
    saveForOffline,
    syncWhenOnline
  };
};

// Offline-capable form component
const OfflineCapableForm: React.FC<FormProps> = ({ onSubmit, ...props }) => {
  const { isOffline, syncWhenOnline } = useOfflineCapabilities({
    componentName: 'OfflineCapableForm'
  });
  
  const handleSubmit = async (formData: any) => {
    if (isOffline) {
      // Save locally and queue for sync
      await syncWhenOnline({
        type: 'FORM_SUBMISSION',
        data: formData,
        timestamp: Date.now(),
        componentId: props.id
      });
      
      // Show offline success message
      toast.success('Data saved offline. Will sync when connected.');
    } else {
      // Submit normally
      await onSubmit(formData);
    }
  };
  
  return (
    <form onSubmit={handleSubmit}>
      {isOffline && (
        <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-md">
          <div className="flex items-center gap-2">
            <WifiOffIcon className="w-5 h-5 text-orange-600" />
            <span className="text-sm text-orange-800">
              Working offline - changes will sync automatically when connected
            </span>
          </div>
        </div>
      )}
      
      {/* Form fields */}
      {props.children}
    </form>
  );
};
```

### Background Sync Integration

```typescript
// Background sync hook for educational data
const useBackgroundSync = () => {
  const [syncQueue, setSyncQueue] = useState<SyncOperation[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  
  useEffect(() => {
    // Register for background sync when service worker is ready
    if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
      navigator.serviceWorker.ready.then((registration) => {
        // Register sync events
        registration.sync.register('educational-data-sync');
        registration.sync.register('student-photos-sync');
        registration.sync.register('attendance-sync');
        registration.sync.register('supply-inventory-sync');
      });
    }
    
    // Listen for sync status updates
    const handleSyncMessage = (event: MessageEvent) => {
      if (event.data.type === 'SYNC_QUEUE_UPDATE') {
        setSyncQueue(event.data.payload);
      }
      
      if (event.data.type === 'SYNC_STATUS_CHANGE') {
        setIsSyncing(event.data.payload.isSyncing);
      }
    };
    
    navigator.serviceWorker?.addEventListener('message', handleSyncMessage);
    
    return () => {
      navigator.serviceWorker?.removeEventListener('message', handleSyncMessage);
    };
  }, []);
  
  const queueForSync = async (operation: SyncOperation) => {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      registration.active?.postMessage({
        type: 'QUEUE_SYNC_OPERATION',
        payload: operation
      });
    }
  };
  
  const forceSyncNow = async () => {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      registration.active?.postMessage({
        type: 'FORCE_SYNC_NOW'
      });
    }
  };
  
  return {
    syncQueue,
    isSyncing,
    queueForSync,
    forceSyncNow
  };
};

// Educational data sync component
const SyncStatusIndicator: React.FC = () => {
  const { syncQueue, isSyncing, forceSyncNow } = useBackgroundSync();
  const [showDetails, setShowDetails] = useState(false);
  
  const syncCategories = useMemo(() => {
    return syncQueue.reduce((categories, operation) => {
      const category = operation.category || 'general';
      categories[category] = (categories[category] || 0) + 1;
      return categories;
    }, {} as Record<string, number>);
  }, [syncQueue]);
  
  return (
    <div className="sync-status-indicator">
      <button
        onClick={() => setShowDetails(!showDetails)}
        className={`
          flex items-center gap-2 px-3 py-2 rounded-md text-sm
          ${isSyncing 
            ? 'bg-blue-100 text-blue-800' 
            : syncQueue.length > 0 
              ? 'bg-yellow-100 text-yellow-800' 
              : 'bg-green-100 text-green-800'
          }
        `}
      >
        {isSyncing ? (
          <LoadingSpinner className="w-4 h-4" />
        ) : syncQueue.length > 0 ? (
          <ClockIcon className="w-4 h-4" />
        ) : (
          <CheckCircleIcon className="w-4 h-4" />
        )}
        
        <span>
          {isSyncing ? 'Syncing...' : 
           syncQueue.length > 0 ? `${syncQueue.length} pending` : 'All synced'}
        </span>
      </button>
      
      {showDetails && (
        <div className="absolute top-full right-0 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg p-4 z-50">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium">Sync Status</h4>
            {syncQueue.length > 0 && (
              <button
                onClick={forceSyncNow}
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                Sync Now
              </button>
            )}
          </div>
          
          {Object.entries(syncCategories).map(([category, count]) => (
            <div key={category} className="flex justify-between items-center py-1">
              <span className="text-sm capitalize">{category.replace('_', ' ')}</span>
              <span className="text-sm text-gray-600">{count} items</span>
            </div>
          ))}
          
          {syncQueue.length === 0 && (
            <p className="text-sm text-gray-600">All data is synchronized</p>
          )}
        </div>
      )}
    </div>
  );
};
```

---

## Accessibility Features

### WCAG 2.1 AA Compliance Implementation

All components implement comprehensive accessibility features:

```typescript
// Accessible form component with educational context
interface AccessibleFormFieldProps {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  helpText?: string;
  required?: boolean;
  educationalContext?: string;
}

const AccessibleFormField: React.FC<AccessibleFormFieldProps> = ({
  id,
  label,
  type,
  value,
  onChange,
  error,
  helpText,
  required = false,
  educationalContext
}) => {
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;
  
  return (
    <div className="form-field">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-gray-700 mb-1"
      >
        {label}
        {required && (
          <span className="text-red-500 ml-1" aria-label="required">
            *
          </span>
        )}
        {educationalContext && (
          <span className="ml-2 text-xs text-blue-600">
            ({educationalContext})
          </span>
        )}
      </label>
      
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`
          block w-full px-3 py-2 border rounded-md shadow-sm
          focus:ring-2 focus:ring-primary-500 focus:border-primary-500
          ${error ? 'border-red-500' : 'border-gray-300'}
        `}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={`
          ${helpText ? helpId : ''} 
          ${error ? errorId : ''}
        `.trim()}
        required={required}
      />
      
      {helpText && (
        <p id={helpId} className="mt-1 text-sm text-gray-600">
          {helpText}
        </p>
      )}
      
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

// Screen reader announcements for educational actions
const useScreenReaderAnnouncements = () => {
  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', priority);
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = message;
    
    document.body.appendChild(announcement);
    
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  }, []);
  
  return {
    announceStudentEnrolled: (studentName: string) => 
      announce(`Student ${studentName} has been successfully enrolled`, 'polite'),
    
    announceAttendanceSaved: (classId: string, date: string) => 
      announce(`Attendance for ${classId} on ${date} has been saved`, 'polite'),
    
    announceSupplyAllocated: (itemName: string, recipient: string) => 
      announce(`${itemName} has been allocated to ${recipient}`, 'polite'),
    
    announceEmergencyAlert: (message: string) => 
      announce(`Emergency alert: ${message}`, 'assertive'),
    
    announceOfflineMode: () => 
      announce('Application is now in offline mode. Your work will be saved locally.', 'polite'),
    
    announceSyncComplete: (itemCount: number) => 
      announce(`Synchronization complete. ${itemCount} items updated.`, 'polite')
  };
};

// High contrast mode support
const useHighContrastMode = () => {
  const [isHighContrast, setIsHighContrast] = useState(() => {
    return window.matchMedia('(prefers-contrast: high)').matches;
  });
  
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-contrast: high)');
    const handler = (e: MediaQueryListEvent) => setIsHighContrast(e.matches);
    
    mediaQuery.addListener(handler);
    return () => mediaQuery.removeListener(handler);
  }, []);
  
  useEffect(() => {
    document.documentElement.classList.toggle('high-contrast', isHighContrast);
  }, [isHighContrast]);
  
  return { isHighContrast, toggleHighContrast: () => setIsHighContrast(prev => !prev) };
};

// Focus management for complex forms
const useFocusManagement = () => {
  const focusRingRef = useRef<HTMLElement | null>(null);
  
  const manageFocus = useCallback((element: HTMLElement) => {
    focusRingRef.current = element;
    element.focus();
    
    // Ensure focus is visible
    element.setAttribute('data-focus-visible', 'true');
  }, []);
  
  const restoreFocus = useCallback(() => {
    if (focusRingRef.current) {
      focusRingRef.current.focus();
    }
  }, []);
  
  const trapFocus = useCallback((container: HTMLElement) => {
    const focusableElements = container.querySelectorAll(
      'a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    
    const firstFocusable = focusableElements[0] as HTMLElement;
    const lastFocusable = focusableElements[focusableElements.length - 1] as HTMLElement;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        if (e.shiftKey) {
          if (document.activeElement === firstFocusable) {
            e.preventDefault();
            lastFocusable.focus();
          }
        } else {
          if (document.activeElement === lastFocusable) {
            e.preventDefault();
            firstFocusable.focus();
          }
        }
      }
    };
    
    container.addEventListener('keydown', handleKeyDown);
    firstFocusable?.focus();
    
    return () => {
      container.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
  
  return { manageFocus, restoreFocus, trapFocus };
};
```

### Keyboard Navigation Patterns

```typescript
// Educational keyboard shortcuts
const EDUCATIONAL_KEYBOARD_SHORTCUTS = {
  // Global shortcuts
  'ctrl+shift+s': 'Save current form/document',
  'ctrl+shift+a': 'Mark attendance (for teachers)',
  'ctrl+shift+e': 'Emergency alert (for principals)',
  'ctrl+shift+r': 'Generate report',
  'ctrl+shift+o': 'Go offline mode',
  
  // Navigation shortcuts
  'ctrl+1': 'Go to dashboard',
  'ctrl+2': 'Go to students',
  'ctrl+3': 'Go to classes',
  'ctrl+4': 'Go to supplies',
  'ctrl+5': 'Go to infrastructure',
  
  // Form navigation
  'ctrl+enter': 'Submit form',
  'escape': 'Cancel/close modal',
  'ctrl+shift+n': 'Create new record',
  'ctrl+shift+d': 'Delete selected'
};

const useEducationalKeyboardShortcuts = () => {
  const { user } = useAuthContext();
  const navigate = useNavigate();
  const { announce } = useScreenReaderAnnouncements();
  
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const shortcut = [
        e.ctrlKey && 'ctrl',
        e.shiftKey && 'shift',
        e.altKey && 'alt',
        e.key.toLowerCase()
      ].filter(Boolean).join('+');
      
      switch (shortcut) {
        case 'ctrl+shift+s':
          e.preventDefault();
          document.dispatchEvent(new CustomEvent('educational:save'));
          announce('Save command triggered');
          break;
          
        case 'ctrl+shift+a':
          if (user?.role === UserRole.TEACHER) {
            e.preventDefault();
            navigate('/attendance');
            announce('Navigating to attendance');
          }
          break;
          
        case 'ctrl+shift+e':
          if ([UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN].includes(user?.role as UserRole)) {
            e.preventDefault();
            document.dispatchEvent(new CustomEvent('educational:emergency-alert'));
            announce('Emergency alert dialog opened');
          }
          break;
          
        case 'ctrl+1':
          e.preventDefault();
          navigate('/dashboard');
          announce('Navigating to dashboard');
          break;
          
        case 'ctrl+2':
          e.preventDefault();
          navigate('/students');
          announce('Navigating to students');
          break;
          
        case 'escape':
          e.preventDefault();
          document.dispatchEvent(new CustomEvent('educational:cancel'));
          break;
      }
    };
    
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [user, navigate, announce]);
};

// Skip navigation for educational interfaces
const SkipNavigation: React.FC = () => {
  const { user } = useAuthContext();
  
  const skipLinks = useMemo(() => {
    const links = [
      { href: '#main-content', label: 'Skip to main content' },
      { href: '#primary-navigation', label: 'Skip to navigation' }
    ];
    
    // Role-specific skip links
    if (user?.role === UserRole.TEACHER) {
      links.push({ href: '#class-roster', label: 'Skip to class roster' });
      links.push({ href: '#attendance-section', label: 'Skip to attendance' });
    }
    
    if ([UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN].includes(user?.role as UserRole)) {
      links.push({ href: '#school-overview', label: 'Skip to school overview' });
      links.push({ href: '#alerts-section', label: 'Skip to alerts' });
    }
    
    if (user?.role === UserRole.SUPPLY_OFFICER) {
      links.push({ href: '#inventory-section', label: 'Skip to inventory' });
    }
    
    return links;
  }, [user?.role]);
  
  return (
    <div className="skip-navigation">
      {skipLinks.map((link) => (
        <a
          key={link.href}
          href={link.href}
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-primary-600 text-white px-4 py-2 rounded-md z-50"
        >
          {link.label}
        </a>
      ))}
    </div>
  );
};
```

---

## Educational Compliance

### FERPA Compliance Implementation

```typescript
// FERPA-compliant data handling component
interface FERPACompliantDataDisplayProps<T> {
  data: T[];
  fields: Array<keyof T>;
  sensitiveFields: Array<keyof T>;
  userRole: UserRole;
  educationalInterest?: boolean;
  auditRequired?: boolean;
  onDataAccess?: (field: keyof T, value: any) => void;
}

const FERPACompliantDataDisplay = <T extends Record<string, any>>({
  data,
  fields,
  sensitiveFields,
  userRole,
  educationalInterest = false,
  auditRequired = true,
  onDataAccess
}: FERPACompliantDataDisplayProps<T>) => {
  const { user } = useAuthContext();
  const auditService = useMemo(() => new AuditService(), []);
  
  // Determine data access permissions based on FERPA rules
  const canAccessField = useCallback((field: keyof T, record: T) => {
    // Directory information (generally accessible)
    const directoryInfo = ['name', 'grade', 'class', 'graduationYear'];
    if (directoryInfo.includes(field as string)) {
      return true;
    }
    
    // Sensitive information requires educational interest
    if (sensitiveFields.includes(field)) {
      // School officials with legitimate educational interest
      if ([UserRole.PRINCIPAL, UserRole.DISTRICT_ADMIN].includes(userRole)) {
        return true;
      }
      
      // Teachers can access data for students in their classes
      if (userRole === UserRole.TEACHER && educationalInterest) {
        return hasEducationalInterest(user?.id, record.id, field);
      }
      
      return false;
    }
    
    return true;
  }, [userRole, sensitiveFields, educationalInterest, user?.id]);
  
  // Mask sensitive data based on permissions
  const maskFieldValue = useCallback((field: keyof T, value: any, record: T) => {
    if (!canAccessField(field, record)) {
      if (sensitiveFields.includes(field)) {
        return '[FERPA Protected]';
      }
      return '[Restricted]';
    }
    
    // Audit data access for sensitive fields
    if (auditRequired && sensitiveFields.includes(field)) {
      auditService.logDataAccess({
        userId: user?.id,
        userRole,
        entityType: 'student',
        entityId: record.id,
        field: field as string,
        action: 'view',
        timestamp: new Date().toISOString(),
        educationalInterest,
        compliance: 'FERPA'
      });
      
      onDataAccess?.(field, value);
    }
    
    return value;
  }, [canAccessField, sensitiveFields, auditRequired, auditService, user, userRole, educationalInterest, onDataAccess]);
  
  return (
    <div className="ferpa-compliant-display">
      <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
        <div className="flex items-center gap-2">
          <ShieldCheckIcon className="w-5 h-5 text-blue-600" />
          <span className="text-sm text-blue-800">
            FERPA Protected Educational Records
          </span>
        </div>
      </div>
      
      {data.map((record, index) => (
        <div key={record.id || index} className="record-row border-b border-gray-200 py-4">
          {fields.map((field) => (
            <div key={field as string} className="field-display mb-2">
              <label className="text-sm font-medium text-gray-700 capitalize">
                {(field as string).replace(/([A-Z])/g, ' $1')}:
                {sensitiveFields.includes(field) && (
                  <span className="ml-2 text-xs text-blue-600" title="FERPA Protected">
                    🔒
                  </span>
                )}
              </label>
              <div className="text-sm text-gray-900">
                {maskFieldValue(field, record[field], record)}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

// COPPA consent management
interface COPPAConsentManagerProps {
  studentAge: number;
  currentConsent?: COPPAConsent;
  onConsentUpdate: (consent: COPPAConsent) => Promise<void>;
}

const COPPAConsentManager: React.FC<COPPAConsentManagerProps> = ({
  studentAge,
  currentConsent,
  onConsentUpdate
}) => {
  const [consentForm, setConsentForm] = useState<COPPAConsentForm>({
    parentName: '',
    parentEmail: '',
    consentGiven: false,
    dataCollectionConsent: false,
    communicationConsent: false,
    photoConsent: false,
    thirdPartySharing: false
  });
  
  const isCOPPAApplicable = studentAge < 13;
  
  if (!isCOPPAApplicable) {
    return (
      <div className="p-4 bg-gray-50 rounded-md">
        <p className="text-sm text-gray-600">
          COPPA consent not required for students 13 years or older.
        </p>
      </div>
    );
  }
  
  const handleConsentSubmit = async () => {
    const consent: COPPAConsent = {
      id: generateId('CONSENT'),
      studentId: currentConsent?.studentId || '',
      parentName: consentForm.parentName,
      parentEmail: consentForm.parentEmail,
      consentDate: new Date().toISOString(),
      consentGiven: consentForm.consentGiven,
      specificConsents: {
        dataCollection: consentForm.dataCollectionConsent,
        communication: consentForm.communicationConsent,
        photography: consentForm.photoConsent,
        thirdPartySharing: consentForm.thirdPartySharing
      },
      withdrawnDate: null,
      isActive: true,
      complianceVersion: '2024.1'
    };
    
    await onConsentUpdate(consent);
  };
  
  return (
    <div className="coppa-consent-manager">
      <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-md">
        <div className="flex items-center gap-2 mb-2">
          <ExclamationTriangleIcon className="w-5 h-5 text-yellow-600" />
          <span className="font-medium text-yellow-800">
            COPPA Parental Consent Required
          </span>
        </div>
        <p className="text-sm text-yellow-700">
          This student is under 13 years old. Parental consent is required under COPPA regulations 
          before collecting, using, or disclosing personal information.
        </p>
      </div>
      
      <form className="space-y-4">
        <AccessibleFormField
          id="parent-name"
          label="Parent/Guardian Full Name"
          type="text"
          value={consentForm.parentName}
          onChange={(value) => setConsentForm(prev => ({ ...prev, parentName: value }))}
          required={true}
          educationalContext="COPPA Compliance"
        />
        
        <AccessibleFormField
          id="parent-email"
          label="Parent/Guardian Email"
          type="email"
          value={consentForm.parentEmail}
          onChange={(value) => setConsentForm(prev => ({ ...prev, parentEmail: value }))}
          required={true}
          helpText="Required for consent verification and communication"
        />
        
        <div className="consent-checkboxes space-y-3">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={consentForm.consentGiven}
              onChange={(e) => setConsentForm(prev => ({ ...prev, consentGiven: e.target.checked }))}
              className="mt-1"
            />
            <div className="text-sm">
              <div className="font-medium">I give consent for data collection</div>
              <div className="text-gray-600">
                Allow collection of basic educational information (name, grade, attendance)
              </div>
            </div>
          </label>
          
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={consentForm.communicationConsent}
              onChange={(e) => setConsentForm(prev => ({ ...prev, communicationConsent: e.target.checked }))}
              className="mt-1"
            />
            <div className="text-sm">
              <div className="font-medium">I consent to educational communication</div>
              <div className="text-gray-600">
                Allow school to contact regarding academic progress and school activities
              </div>
            </div>
          </label>
          
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={consentForm.photoConsent}
              onChange={(e) => setConsentForm(prev => ({ ...prev, photoConsent: e.target.checked }))}
              className="mt-1"
            />
            <div className="text-sm">
              <div className="font-medium">I consent to photography for educational purposes</div>
              <div className="text-gray-600">
                Allow photos for student ID cards and educational documentation
              </div>
            </div>
          </label>
        </div>
        
        <button
          type="button"
          onClick={handleConsentSubmit}
          disabled={!consentForm.consentGiven || !consentForm.parentName || !consentForm.parentEmail}
          className="btn-primary"
        >
          Submit Parental Consent
        </button>
      </form>
    </div>
  );
};
```

---

## TypeScript Interfaces

### Core Educational Types

```typescript
// Student management types with FERPA compliance
export interface Student {
  // Basic identification
  id: string;
  studentId: string; // School-assigned student number
  firstName: string;
  middleName?: string;
  lastName: string;
  preferredName?: string;
  
  // Demographics (FERPA protected)
  dateOfBirth: string;
  gender: 'male' | 'female' | 'non-binary' | 'other' | 'prefer-not-to-say';
  ethnicity?: string[];
  nationality?: string;
  
  // Academic information
  grade: string;
  academicYear: string;
  enrollmentDate: string;
  graduationDate?: string;
  previousSchool?: string;
  
  // Contact information (FERPA protected)
  address?: Address;
  phone?: string;
  email?: string;
  
  // Guardian information (FERPA protected)
  guardians: Guardian[];
  emergencyContacts: EmergencyContact[];
  
  // Educational records (FERPA protected)
  specialNeeds?: SpecialNeed[];
  accommodations?: Accommodation[];
  disciplinaryRecords?: DisciplinaryRecord[];
  
  // Medical information (highly sensitive FERPA data)
  medicalInfo?: {
    allergies?: string[];
    medications?: string[];
    conditions?: string[];
    physicianContact?: string;
  };
  
  // System metadata
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  lastModifiedBy: string;
  
  // Compliance and audit
  ferpaConsent?: FERPAConsent;
  coppaConsent?: COPPAConsent; // Required if under 13
  dataRetentionPolicy: DataRetentionPolicy;
  auditTrail: AuditRecord[];
  
  // PWA and sync
  syncStatus: SyncStatus;
  lastSyncedAt?: string;
  offlineChanges?: StudentChange[];
  
  // Educational context
  classAssignments: ClassAssignment[];
  attendanceRecords?: AttendanceRecord[];
  academicPerformance?: AcademicRecord[];
  
  // Photo and documentation (FERPA protected)
  photo?: {
    id: string;
    url: string;
    thumbnail: string;
    capturedAt: string;
    ferpaConsent: boolean;
  };
  documents?: StudentDocument[];
}

// Class and academic management types
export interface Class {
  id: string;
  classId: string; // Human-readable class identifier
  className: string;
  grade: string;
  academicYear: string;
  
  // Teaching assignment
  primaryTeacher: string; // Teacher ID
  assistantTeachers?: string[];
  substitute?: string;
  
  // Class configuration
  subject?: string;
  maxCapacity: number;
  currentEnrollment: number;
  schedule: ClassSchedule;
  room?: string;
  
  // Student roster
  enrolledStudents: StudentEnrollment[];
  
  // Academic tracking
  curriculum?: Curriculum;
  assessments?: Assessment[];
  
  // System metadata
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  isActive: boolean;
  
  // PWA and sync
  syncStatus: SyncStatus;
  lastSyncedAt?: string;
}

// Staff management types with role-based permissions
export interface StaffMember {
  id: string;
  employeeId: string;
  
  // Personal information
  firstName: string;
  lastName: string;
  middleName?: string;
  preferredName?: string;
  
  // Contact information
  email: string;
  phone: string;
  address?: Address;
  
  // Employment details
  role: UserRole;
  department?: string;
  hireDate: string;
  terminationDate?: string;
  employmentStatus: 'active' | 'inactive' | 'terminated' | 'on-leave';
  
  // Educational assignments
  assignedClasses?: string[]; // Class IDs for teachers
  subjects?: string[];
  certifications?: Certification[];
  
  // Permissions and access
  permissions: Permission[];
  schoolId: string;
  canAccessStudentRecords: boolean;
  
  // Professional development
  trainings?: Training[];
  evaluations?: Evaluation[];
  
  // System metadata
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  
  // PWA and sync
  syncStatus: SyncStatus;
  lastSyncedAt?: string;
}

// Supply and inventory management types
export interface SupplyItem {
  id: string;
  itemCode: string;
  
  // Item details
  name: string;
  description?: string;
  category: SupplyCategory;
  subcategory?: string;
  
  // Inventory tracking
  currentQuantity: number;
  minThreshold: number;
  maxCapacity?: number;
  unit: string; // 'pieces', 'boxes', 'liters', etc.
  
  // Location and storage
  primaryLocation: string;
  storageRequirements?: string;
  facilityId?: string;
  
  // Supply lifecycle
  acquisitionDate?: string;
  expirationDate?: string;
  condition: 'new' | 'good' | 'fair' | 'poor' | 'damaged';
  
  // Financial information
  unitCost?: number;
  totalValue?: number;
  supplier?: string;
  purchaseOrderNumber?: string;
  
  // Allocation tracking
  allocations: SupplyAllocation[];
  reservations?: SupplyReservation[];
  
  // Documentation
  photos?: AssetPhoto[];
  receipts?: Document[];
  manuals?: Document[];
  
  // System metadata
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  lastInventoryCheck?: string;
  
  // PWA and sync
  syncStatus: SyncStatus;
  lastSyncedAt?: string;
  
  // Educational context
  educationalPurpose?: string;
  safetyRequirements?: string[];
  maintenanceSchedule?: MaintenanceSchedule;
}

// Infrastructure and facility management types
export interface Facility {
  id: string;
  facilityCode: string;
  
  // Basic information
  name: string;
  type: FacilityType;
  description?: string;
  
  // Location information
  address?: Address;
  gpsCoordinates?: GPSCoordinates;
  building?: string;
  floor?: string;
  room?: string;
  
  // Physical specifications
  dimensions?: {
    length: number;
    width: number;
    height?: number;
    area: number;
    unit: 'meters' | 'feet';
  };
  capacity?: number;
  
  // Condition and maintenance
  overallCondition: ConditionRating;
  lastInspectionDate?: string;
  nextInspectionDate?: string;
  
  // Assessment details
  structuralCondition?: ConditionAssessment;
  electricalCondition?: ConditionAssessment;
  plumbingCondition?: ConditionAssessment;
  hvacCondition?: ConditionAssessment;
  
  // Safety and accessibility
  accessibilityFeatures?: AccessibilityFeature[];
  safetyFeatures?: SafetyFeature[];
  emergencyExits?: EmergencyExit[];
  
  // Utilities and services
  utilities: UtilityStatus[];
  internetConnectivity?: ConnectivityStatus;
  
  // Documentation
  photos?: FacilityPhoto[];
  floorPlans?: Document[];
  permits?: Document[];
  
  // Maintenance history
  maintenanceRecords?: MaintenanceRecord[];
  workOrders?: WorkOrder[];
  
  // Educational usage
  currentOccupancy?: ClassAssignment[];
  maxOccupancy?: number;
  educationalPurpose?: string;
  equipment?: Equipment[];
  
  // System metadata
  createdAt: string;
  updatedAt: string;
  assessedBy?: string;
  lastModifiedBy: string;
  
  // PWA and sync
  syncStatus: SyncStatus;
  lastSyncedAt?: string;
  offlineAssessments?: FacilityAssessment[];
}
```

### Authentication and Authorization Types

```typescript
// Role-based access control types
export enum UserRole {
  DISTRICT_ADMIN = 'DISTRICT_ADMIN',
  PRINCIPAL = 'PRINCIPAL',
  TEACHER = 'TEACHER',
  SUPPLY_OFFICER = 'SUPPLY_OFFICER'
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  
  // Educational context
  schoolId: string;
  schoolName: string;
  districtId?: string;
  
  // Permissions and capabilities
  permissions: Permission[];
  capabilities: Capability[];
  
  // Class assignments (for teachers)
  assignedClasses?: string[];
  
  // System access
  lastLoginAt?: string;
  accountStatus: 'active' | 'inactive' | 'suspended';
  requiresPasswordReset: boolean;
  
  // Multi-factor authentication
  mfaEnabled: boolean;
  mfaMethods: MfaMethod[];
  
  // Compliance and audit
  dataAccessPermissions: FERPAPermission[];
  auditTrail: AuditRecord[];
  
  // PWA and offline
  offlineCapable: boolean;
  lastSyncedAt?: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: AuthUser | null;
  token: AuthToken | null;
  session: AuthSession | null;
  
  // Loading and error states
  isLoading: boolean;
  error: string | null;
  
  // Session management
  lastActivity: number;
  isOfflineMode: boolean;
  needsTokenRefresh: boolean;
  
  // Multi-factor authentication
  mfaRequired: boolean;
  mfaChallenge: MfaChallenge | null;
}

export interface Permission {
  resource: string;
  action: string;
  conditions?: PermissionCondition[];
  scope?: PermissionScope;
  educationalContext?: EducationalContext;
}

export interface PermissionScope {
  schoolId?: string;
  classIds?: string[];
  studentIds?: string[];
  facilityIds?: string[];
  dataTypes?: string[];
}

export interface EducationalContext {
  ferpaApplicable: boolean;
  educationalInterest: boolean;
  parentalConsent?: boolean;
  auditRequired: boolean;
  retentionPeriod?: number;
}
```

### PWA and Offline Types

```typescript
// Service Worker and caching types
export interface PWAConfig {
  // Service worker configuration
  serviceWorkerEnabled: boolean;
  serviceWorkerPath: string;
  offlinePagePath: string;
  
  // Caching strategies
  cacheStrategies: CacheStrategy[];
  maxCacheSize: number;
  cacheRetentionDays: number;
  
  // Background sync
  backgroundSyncEnabled: boolean;
  syncTags: string[];
  maxSyncRetries: number;
  
  // Push notifications
  pushNotificationsEnabled: boolean;
  vapidKeys: VAPIDKeys;
  notificationSettings: NotificationSettings;
  
  // Installation
  installPromptEnabled: boolean;
  installPromptDelay: number;
  
  // Educational customization
  educationalMode: boolean;
  offlineDurationTarget: number; // 30 days in milliseconds
  complianceLevel: 'basic' | 'ferpa' | 'full';
}

export interface SyncOperation {
  id: string;
  type: SyncOperationType;
  entityType: string;
  entityId: string;
  operation: 'create' | 'update' | 'delete';
  data: any;
  
  // Sync management
  priority: SyncPriority;
  retryCount: number;
  maxRetries: number;
  
  // Timestamps
  createdAt: string;
  scheduledAt: string;
  lastAttemptAt?: string;
  completedAt?: string;
  
  // Status and error handling
  status: SyncStatus;
  error?: string;
  conflictData?: ConflictData;
  
  // Educational context
  educationalPriority?: EducationalPriority;
  complianceRequired?: boolean;
  auditTrail?: AuditRecord[];
}

export interface OfflineCapability {
  // Component offline support
  componentName: string;
  supportsOfflineCreate: boolean;
  supportsOfflineRead: boolean;
  supportsOfflineUpdate: boolean;
  supportsOfflineDelete: boolean;
  
  // Data requirements
  requiredDataSets: string[];
  optionalDataSets: string[];
  maxOfflineDuration: number;
  
  // Educational context
  ferpaCompliantOffline: boolean;
  educationalWorkflows: EducationalWorkflow[];
  criticalForSchoolOperations: boolean;
}

export interface BackgroundSyncConfig {
  // Sync scheduling
  syncIntervals: {
    immediate: number; // High priority items
    standard: number;  // Regular sync
    bulk: number;     // Large data operations
  };
  
  // Educational priorities
  educationalSyncRules: {
    studentData: SyncRule;
    attendanceRecords: SyncRule;
    gradeBook: SyncRule;
    supplyInventory: SyncRule;
    facilityAssessments: SyncRule;
  };
  
  // Conflict resolution
  conflictResolutionStrategies: ConflictResolutionStrategy[];
  
  // Compliance and audit
  auditSyncOperations: boolean;
  retainSyncLogs: boolean;
  complianceValidation: boolean;
}
```

### Form and Validation Types

```typescript
// Educational form validation types
export interface ValidationRule {
  type: ValidationType;
  message: string;
  value?: any;
  educationalContext?: EducationalValidationContext;
}

export enum ValidationType {
  REQUIRED = 'required',
  MIN_LENGTH = 'minLength',
  MAX_LENGTH = 'maxLength',
  PATTERN = 'pattern',
  EMAIL = 'email',
  PHONE = 'phone',
  DATE = 'date',
  AGE_RANGE = 'ageRange',
  STUDENT_ID_FORMAT = 'studentIdFormat',
  FERPA_COMPLIANT = 'ferpaCompliant',
  COPPA_COMPLIANT = 'coppaCompliant'
}

export interface EducationalValidationContext {
  studentAge?: number;
  parentalConsent?: boolean;
  ferpaProtected?: boolean;
  educationalPurpose?: string;
  complianceLevel?: ComplianceLevel;
}

export interface FormFieldConfig {
  name: string;
  type: FormFieldType;
  label: string;
  placeholder?: string;
  helpText?: string;
  
  // Validation
  validationRules: ValidationRule[];
  required: boolean;
  
  // Educational context
  ferpaProtected: boolean;
  educationalPurpose?: string;
  sensitivityLevel: SensitivityLevel;
  
  // Accessibility
  ariaLabel?: string;
  ariaDescribedBy?: string;
  tabIndex?: number;
  
  // Conditional logic
  dependsOn?: string[];
  showIf?: ConditionalLogic[];
  enabledIf?: ConditionalLogic[];
  
  // Data handling
  encrypt?: boolean;
  auditAccess?: boolean;
  retentionPeriod?: number;
}

export interface MultiStepFormConfig {
  steps: FormStep[];
  validation: MultiStepValidation;
  persistence: FormPersistence;
  accessibility: AccessibilityConfig;
  compliance: ComplianceConfig;
}

export interface FormStep {
  id: string;
  title: string;
  description?: string;
  icon?: React.ComponentType;
  fields: string[];
  
  // Step logic
  required: boolean;
  conditional?: ConditionalLogic;
  validation: ValidationRule[];
  
  // Educational context
  ferpaFields: string[];
  coppaRelevant?: boolean;
  educationalPurpose?: string;
  
  // Role restrictions
  allowedRoles?: UserRole[];
  requiredPermissions?: Permission[];
  
  // Progressive enhancement
  offlineSupported: boolean;
  autoSave: boolean;
}
```

---

## Usage Examples

### Student Enrollment Workflow

```typescript
// Complete student enrollment implementation
const StudentEnrollmentWorkflow: React.FC = () => {
  const [currentStudent, setCurrentStudent] = useState<Partial<Student> | null>(null);
  const [enrollmentStep, setEnrollmentStep] = useState<'search' | 'form' | 'confirmation'>('search');
  const { user, hasPermission } = useAuthContext();
  const { isOffline } = useOfflineStatus();
  const { announce } = useScreenReaderAnnouncements();
  
  // Check if user can enroll students
  if (!hasPermission('students', 'create')) {
    return <AccessDeniedMessage />;
  }
  
  const handleStudentSearch = async (searchQuery: string) => {
    // Search for existing student records to prevent duplicates
    const existingStudents = await studentService.searchStudents({
      query: searchQuery,
      includeInactive: false,
      ferpaCompliant: true
    });
    
    if (existingStudents.length > 0) {
      // Show potential duplicates
      return { duplicates: existingStudents };
    }
    
    // Proceed to enrollment form
    setEnrollmentStep('form');
    return { proceed: true };
  };
  
  const handleEnrollmentSubmit = async (studentData: Student) => {
    try {
      // Validate student data
      const validation = await validateStudentData(studentData, {
        ferpaCompliance: true,
        coppaCompliance: true,
        educationalStandards: true
      });
      
      if (!validation.isValid) {
        throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
      }
      
      // Save student with audit trail
      const enrolledStudent = await studentService.enrollStudent(studentData, {
        enrolledBy: user?.id,
        schoolId: user?.schoolId,
        academicYear: getCurrentAcademicYear(),
        auditAction: AuditAction.CREATE,
        offlineCapable: isOffline
      });
      
      setCurrentStudent(enrolledStudent);
      setEnrollmentStep('confirmation');
      
      // Announce success for screen readers
      announce(`Student ${studentData.firstName} ${studentData.lastName} has been successfully enrolled`);
      
      // Show success notification
      toast.success(`${studentData.firstName} ${studentData.lastName} enrolled successfully!`);
      
    } catch (error) {
      console.error('Student enrollment failed:', error);
      toast.error('Enrollment failed. Please try again.');
    }
  };
  
  return (
    <div className="student-enrollment-workflow">
      <PageHeader
        title="Student Enrollment"
        subtitle="Enroll new students with FERPA compliance"
        actions={
          <div className="flex items-center gap-4">
            {isOffline && <OfflineIndicator isOffline={true} />}
            <HelpButton helpTopic="student-enrollment" />
          </div>
        }
      />
      
      {enrollmentStep === 'search' && (
        <StudentSearchStep
          onSearch={handleStudentSearch}
          onSkipSearch={() => setEnrollmentStep('form')}
        />
      )}
      
      {enrollmentStep === 'form' && (
        <StudentForm
          mode="create"
          onSubmit={handleEnrollmentSubmit}
          onCancel={() => setEnrollmentStep('search')}
          className="max-w-4xl mx-auto"
        />
      )}
      
      {enrollmentStep === 'confirmation' && currentStudent && (
        <EnrollmentConfirmation
          student={currentStudent}
          onComplete={() => {
            setEnrollmentStep('search');
            setCurrentStudent(null);
          }}
          onEnrollAnother={() => setEnrollmentStep('search')}
        />
      )}
    </div>
  );
};

// Student search component with duplicate detection
const StudentSearchStep: React.FC<{
  onSearch: (query: string) => Promise<any>;
  onSkipSearch: () => void;
}> = ({ onSearch, onSkipSearch }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any>(null);
  const [isSearching, setIsSearching] = useState(false);
  
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const results = await onSearch(searchQuery);
      setSearchResults(results);
    } catch (error) {
      console.error('Search failed:', error);
      toast.error('Search failed. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };
  
  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Search for Existing Student</CardTitle>
        <CardDescription>
          To prevent duplicate records, please search for the student first
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        <div className="space-y-4">
          <div className="flex gap-3">
            <Input
              placeholder="Enter student name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="flex-1"
            />
            <Button
              onClick={handleSearch}
              disabled={!searchQuery.trim() || isSearching}
              className="flex items-center gap-2"
            >
              {isSearching ? (
                <LoadingSpinner className="w-4 h-4" />
              ) : (
                <SearchIcon className="w-4 h-4" />
              )}
              Search
            </Button>
          </div>
          
          {searchResults?.duplicates && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
              <div className="flex items-center gap-2 mb-3">
                <ExclamationTriangleIcon className="w-5 h-5 text-yellow-600" />
                <span className="font-medium text-yellow-800">
                  Potential Duplicate Students Found
                </span>
              </div>
              
              <div className="space-y-2 mb-4">
                {searchResults.duplicates.map((student: Student) => (
                  <div key={student.id} className="flex justify-between items-center p-2 bg-white rounded border">
                    <div>
                      <div className="font-medium">{student.firstName} {student.lastName}</div>
                      <div className="text-sm text-gray-600">
                        Grade {student.grade} • Student ID: {student.studentId}
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      View Details
                    </Button>
                  </div>
                ))}
              </div>
              
              <p className="text-sm text-yellow-700">
                Please verify these are not the same student before proceeding.
              </p>
            </div>
          )}
          
          <div className="flex justify-center">
            <Button
              variant="outline"
              onClick={onSkipSearch}
              className="flex items-center gap-2"
            >
              <UserPlusIcon className="w-4 h-4" />
              Skip Search - Enroll New Student
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
```

### Attendance Tracking Interface

```typescript
// Daily attendance tracking component for teachers
const AttendanceTrackingInterface: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [attendanceData, setAttendanceData] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const { user } = useAuthContext();
  const { isOffline, syncWhenOnline } = useOfflineCapabilities({
    componentName: 'AttendanceTracking',
    requiredData: ['assigned-classes', 'student-rosters']
  });
  
  // Get teacher's assigned classes
  const assignedClasses = useMemo(() => {
    if (user?.role !== UserRole.TEACHER) return [];
    return user.assignedClasses?.map(classId => ({
      id: classId,
      name: `Class ${classId}` // Would normally come from class service
    })) || [];
  }, [user]);
  
  // Load attendance data for selected date and class
  useEffect(() => {
    if (!selectedClass) return;
    
    const loadAttendance = async () => {
      setIsLoading(true);
      try {
        const attendance = await attendanceService.getAttendanceForClass({
          classId: selectedClass,
          date: selectedDate.toISOString().split('T')[0],
          includeStudentDetails: true
        });
        
        setAttendanceData(attendance);
      } catch (error) {
        console.error('Failed to load attendance:', error);
        toast.error('Failed to load attendance data');
      } finally {
        setIsLoading(false);
      }
    };
    
    loadAttendance();
  }, [selectedClass, selectedDate]);
  
  const handleAttendanceChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceData(prev =>
      prev.map(record =>
        record.studentId === studentId
          ? { ...record, status, updatedAt: new Date().toISOString() }
          : record
      )
    );
  };
  
  const handleSaveAttendance = async () => {
    if (!selectedClass || attendanceData.length === 0) return;
    
    setIsSaving(true);
    try {
      const attendanceUpdate = {
        classId: selectedClass,
        date: selectedDate.toISOString().split('T')[0],
        records: attendanceData,
        recordedBy: user?.id,
        recordedAt: new Date().toISOString()
      };
      
      if (isOffline) {
        // Save locally and queue for sync
        await syncWhenOnline({
          type: 'ATTENDANCE_UPDATE',
          data: attendanceUpdate,
          priority: 'HIGH',
          educationalPriority: 'DAILY_OPERATIONS'
        });
        
        toast.success('Attendance saved offline. Will sync when connected.');
      } else {
        // Save directly to server
        await attendanceService.saveAttendance(attendanceUpdate);
        toast.success('Attendance saved successfully!');
      }
      
    } catch (error) {
      console.error('Failed to save attendance:', error);
      toast.error('Failed to save attendance');
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleBulkAttendance = (status: AttendanceStatus) => {
    setAttendanceData(prev =>
      prev.map(record => ({
        ...record,
        status,
        updatedAt: new Date().toISOString()
      }))
    );
  };
  
  if (user?.role !== UserRole.TEACHER) {
    return (
      <AccessDeniedMessage
        message="Only teachers can access attendance tracking"
        suggestedAction="Contact your administrator for assistance"
      />
    );
  }
  
  return (
    <div className="attendance-tracking-interface">
      <PageHeader
        title="Daily Attendance"
        subtitle={`Track student attendance for ${formatDate(selectedDate)}`}
        actions={
          <div className="flex items-center gap-4">
            {isOffline && (
              <OfflineIndicator
                isOffline={true}
                syncStatus="pending"
                pendingOperations={1}
              />
            )}
            <HelpButton helpTopic="attendance-tracking" />
          </div>
        }
      />
      
      {/* Date and Class Selection */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Select Date
              </label>
              <DatePicker
                selected={selectedDate}
                onChange={setSelectedDate}
                maxDate={new Date()}
                className="w-full"
                dateFormat="MMMM d, yyyy"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">
                Select Class
              </label>
              <Select
                value={selectedClass}
                onValueChange={setSelectedClass}
                disabled={assignedClasses.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a class..." />
                </SelectTrigger>
                <SelectContent>
                  {assignedClasses.map((classItem) => (
                    <SelectItem key={classItem.id} value={classItem.id}>
                      {classItem.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Bulk Actions */}
      {selectedClass && (
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="font-medium">Quick Actions:</span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkAttendance(AttendanceStatus.PRESENT)}
                  className="text-green-700 border-green-300"
                >
                  Mark All Present
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkAttendance(AttendanceStatus.ABSENT)}
                  className="text-red-700 border-red-300"
                >
                  Mark All Absent
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Attendance Grid */}
      {isLoading ? (
        <AttendanceLoadingSkeleton />
      ) : selectedClass && attendanceData.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Student Attendance</span>
              <span className="text-sm text-gray-600">
                {attendanceData.filter(r => r.status === AttendanceStatus.PRESENT).length} of {attendanceData.length} present
              </span>
            </CardTitle>
          </CardHeader>
          
          <CardContent>
            <div className="space-y-2">
              {attendanceData.map((record) => (
                <AttendanceRow
                  key={record.studentId}
                  record={record}
                  onChange={handleAttendanceChange}
                  disabled={isSaving}
                />
              ))}
            </div>
            
            <div className="mt-6 flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => window.history.back()}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveAttendance}
                disabled={isSaving || !selectedClass}
                className="flex items-center gap-2"
              >
                {isSaving && <LoadingSpinner className="w-4 h-4" />}
                Save Attendance
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : selectedClass && !isLoading ? (
        <EmptyState
          title="No Students Found"
          description="No students are enrolled in this class or attendance data is not available."
          action={
            <Button onClick={() => window.location.reload()}>
              Refresh Data
            </Button>
          }
        />
      ) : (
        <EmptyState
          title="Select a Class"
          description="Choose a class from the dropdown above to start taking attendance."
        />
      )}
    </div>
  );
};

// Individual attendance row component
const AttendanceRow: React.FC<{
  record: AttendanceRecord;
  onChange: (studentId: string, status: AttendanceStatus) => void;
  disabled?: boolean;
}> = ({ record, onChange, disabled = false }) => {
  const statusOptions = [
    { value: AttendanceStatus.PRESENT, label: 'Present', color: 'green' },
    { value: AttendanceStatus.ABSENT, label: 'Absent', color: 'red' },
    { value: AttendanceStatus.LATE, label: 'Late', color: 'yellow' },
    { value: AttendanceStatus.EXCUSED, label: 'Excused', color: 'blue' }
  ];
  
  return (
    <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
      <div className="flex items-center gap-3">
        {record.student.photo ? (
          <img
            src={record.student.photo.thumbnail}
            alt={`${record.student.firstName} ${record.student.lastName}`}
            className="w-10 h-10 rounded-full object-cover"
          />
        ) : (
          <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
            <UserIcon className="w-5 h-5 text-gray-600" />
          </div>
        )}
        
        <div>
          <div className="font-medium">
            {record.student.firstName} {record.student.lastName}
          </div>
          <div className="text-sm text-gray-600">
            ID: {record.student.studentId}
          </div>
        </div>
      </div>
      
      <div className="flex gap-2">
        {statusOptions.map((option) => (
          <button
            key={option.value}
            onClick={() => onChange(record.studentId, option.value)}
            disabled={disabled}
            className={`
              px-3 py-1 text-sm rounded-full border-2 transition-colors
              ${record.status === option.value
                ? `bg-${option.color}-100 border-${option.color}-500 text-${option.color}-800`
                : `border-gray-300 text-gray-600 hover:border-${option.color}-300`
              }
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            `}
            aria-pressed={record.status === option.value}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
};
```

---

## Testing Guidelines

### Component Testing Strategy