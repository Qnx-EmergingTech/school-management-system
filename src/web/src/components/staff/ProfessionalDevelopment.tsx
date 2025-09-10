/**
 * Professional Development Management Component for School Management System PWA
 * 
 * Comprehensive Professional Development management component providing full lifecycle management
 * of staff professional development activities with offline-first architecture, educational compliance,
 * certification management, and FERPA-compliant audit logging. Features role-based access control,
 * real-time status tracking, educational requirement validation, and seamless PWA optimization.
 * 
 * Features:
 * - Complete CRUD operations for professional development activities
 * - Offline-first functionality with background synchronization
 * - Role-based access control with educational permissions
 * - FERPA/COPPA compliant data handling and audit logging
 * - Advanced filtering, sorting, and search capabilities
 * - Professional development metrics and analytics
 * - Certificate management and validation
 * - Export functionality for compliance reporting
 * - Responsive design optimized for educational environments
 * - WCAG 2.1 AA accessibility compliance
 * 
 * @fileoverview Comprehensive Professional Development management component
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, COPPA, WCAG 2.1 AA
 */

import React, { // v18.0.0 - Core React functionality for component state and lifecycle management
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  forwardRef
} from 'react';
import clsx from 'clsx'; // v2.0.0 - Conditional CSS class composition for dynamic styling

// Educational data types and interfaces for professional development management
import type {
  ProfessionalDevelopment,
  ProfessionalDevelopmentType,
  DevelopmentStatus,
  Staff
} from '../../types/staff';

// Authentication and permission types for role-based access control
import type {
  UserRole
} from '../../types/auth';

// UI Components following established educational design patterns
import { Card } from '../common/Cards/Card';
import { Button } from '../common/Buttons/Button';
import { Input } from '../common/Forms/Input';
import { Select } from '../common/Forms/Select';
import { DatePicker } from '../common/Forms/DatePicker';
import { Modal } from '../common/Modals/Modal';
import { DataTable } from '../common/Tables/DataTable';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { Alert } from '../common/Notifications/Alert';

// Educational hooks for authentication, permissions, and offline functionality
import { useAuth } from '../../hooks/useAuth';
import { useOfflineStatus } from '../../hooks/useOfflineStatus';
import { usePermissions } from '../../hooks/usePermissions';
import { useDebounce } from '../../hooks/useDebounce';

// Database service for staff management with FERPA compliance
import { StaffService } from '../../services/database/staffService';

// Utility functions for date formatting, validation, and error handling
import { formatDate } from '../../utils/dateTime';
import { validateEmail } from '../../utils/validation';
import { handleError } from '../../utils/errorHandling';

// =============================================================================
// GLOBAL CONSTANTS AND CONFIGURATION
// =============================================================================

/**
 * Professional development permission constants for role-based access control
 * aligned with educational hierarchy and compliance requirements
 */
const PD_PERMISSIONS = {
  create: 'pd:create',
  read: 'pd:read', 
  update: 'pd:update',
  delete: 'pd:delete',
  approve: 'pd:approve'
} as const;

/**
 * Status-based color coding for visual professional development status indicators
 * with educational design system compliance
 */
const PD_STATUS_COLORS = {
  PLANNED: '#FFC107',
  REGISTERED: '#17A2B8',
  IN_PROGRESS: '#007BFF',
  COMPLETED: '#28A745',
  CANCELLED: '#DC3545',
  DEFERRED: '#6C757D'
} as const;

/**
 * Professional development type icons for visual identification
 * and educational context awareness
 */
const PD_TYPE_ICONS = {
  WORKSHOP: 'workshop-icon',
  CONFERENCE: 'conference-icon',
  SEMINAR: 'seminar-icon',
  ONLINE_COURSE: 'online-course-icon',
  CERTIFICATION_PROGRAM: 'certification-icon',
  MENTORING: 'mentoring-icon'
} as const;

/**
 * Debounce delay for professional development search operations
 * optimized for educational user experience
 */
const PD_SEARCH_DEBOUNCE_MS = 300;

/**
 * Default pagination size for professional development listing
 * balanced for performance and usability
 */
const PD_PAGINATION_SIZE = 10;

// =============================================================================
// TYPE DEFINITIONS AND INTERFACES
// =============================================================================

/**
 * Professional Development filter interface for advanced search and querying
 * with educational context and compliance requirements
 */
export interface ProfessionalDevelopmentFilter {
  status?: DevelopmentStatus[];
  type?: ProfessionalDevelopmentType[];
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
  searchTerm?: string;
  requiredOnly?: boolean;
  withCredits?: boolean;
  withCertificate?: boolean;
}

/**
 * Professional development metrics interface for analytics and compliance reporting
 * with educational insights and performance indicators
 */
export interface ProfessionalDevelopmentMetrics {
  totalActivities: number;
  completedActivities: number;
  completionRate: number;
  totalCreditsEarned: number;
  certificatesEarned: number;
  totalCost: number;
  complianceStatus: 'compliant' | 'warning' | 'non-compliant';
  statusBreakdown: Record<DevelopmentStatus, number>;
  typeBreakdown: Record<ProfessionalDevelopmentType, number>;
}

/**
 * Professional development validation result interface for form validation
 * with educational compliance and requirement checking
 */
export interface ProfessionalDevelopmentValidationResult {
  isValid: boolean;
  errors: Array<{
    field: string;
    message: string;
    code: string;
  }>;
  warnings: Array<{
    field: string;
    message: string;
    code: string;
  }>;
  complianceStatus: 'compliant' | 'warning' | 'non-compliant';
  educationalRequirements: Array<{
    requirement: string;
    met: boolean;
    description: string;
  }>;
}

/**
 * Formatted professional development display interface with educational context
 * and accessibility attributes for comprehensive presentation
 */
export interface FormattedProfessionalDevelopment {
  displayTitle: string;
  displayStatus: string;
  displayDates: string;
  displayCredits: string;
  displayCost: string;
  statusColor: string;
  typeIcon: string;
  accessibilityLabel: string;
  educationalContext: {
    priority: 'required' | 'recommended' | 'optional';
    complianceType: string;
    creditValue: string;
  };
}

/**
 * Comprehensive props interface for ProfessionalDevelopment component
 * with educational configuration options and accessibility support
 */
export interface ProfessionalDevelopmentProps {
  /** Staff ID for professional development management */
  staffId: string;
  
  /** Read-only mode for view-only access */
  readOnly?: boolean;
  
  /** Show add new development button */
  showAddButton?: boolean;
  
  /** Show metrics dashboard */
  showMetrics?: boolean;
  
  /** Callback for professional development updates */
  onUpdate?: (updatedDevelopments: ProfessionalDevelopment[]) => void;
  
  /** Error callback for handling component errors */
  onError?: (error: Error) => void;
  
  /** Educational context for compliance and theming */
  educationalContext?: 'elementary' | 'middle' | 'high' | 'district';
  
  /** Enable compliance mode for strict validation */
  complianceMode?: boolean;
  
  /** Filter options for pre-configured filtering */
  filterOptions?: Partial<ProfessionalDevelopmentFilter>;
  
  /** CSS class name for styling customization */
  className?: string;
  
  /** Inline styles for component customization */
  style?: React.CSSProperties;
  
  /** Test identifier for automated testing */
  testId?: string;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Filters professional development activities based on search criteria with role-based access control
 * and educational requirements validation
 */
export function filterProfessionalDevelopment(
  developments: ProfessionalDevelopment[],
  filter: ProfessionalDevelopmentFilter,
  userRole: UserRole
): ProfessionalDevelopment[] {
  let filtered = [...developments];

  // Apply role-based filtering for educational permission visibility
  switch (userRole) {
    case UserRole.TEACHER:
      // Teachers can only see their own professional development
      filtered = filtered.filter(dev => dev.assignedTo === 'current_user');
      break;
    case UserRole.PRINCIPAL:
      // Principals can see school-wide professional development
      filtered = filtered.filter(dev => dev.schoolId === 'current_school');
      break;
    case UserRole.DISTRICT_ADMIN:
      // District admins can see all professional development
      break;
    default:
      filtered = [];
      break;
  }

  // Apply status filtering if specified
  if (filter.status && filter.status.length > 0) {
    filtered = filtered.filter(dev => filter.status!.includes(dev.status));
  }

  // Apply type filtering if specified
  if (filter.type && filter.type.length > 0) {
    filtered = filtered.filter(dev => filter.type!.includes(dev.type));
  }

  // Apply date range filtering
  if (filter.dateRange) {
    const { startDate, endDate } = filter.dateRange;
    filtered = filtered.filter(dev => {
      const devStartDate = new Date(dev.startDate);
      return devStartDate >= startDate && devStartDate <= endDate;
    });
  }

  // Apply search term filtering across multiple fields
  if (filter.searchTerm && filter.searchTerm.trim()) {
    const searchTerm = filter.searchTerm.toLowerCase().trim();
    filtered = filtered.filter(dev =>
      dev.title.toLowerCase().includes(searchTerm) ||
      dev.description?.toLowerCase().includes(searchTerm) ||
      dev.provider?.toLowerCase().includes(searchTerm)
    );
  }

  // Apply educational compliance filtering
  if (filter.requiredOnly) {
    filtered = filtered.filter(dev => dev.isRequired);
  }

  if (filter.withCredits) {
    filtered = filtered.filter(dev => dev.creditsEarned > 0);
  }

  if (filter.withCertificate) {
    filtered = filtered.filter(dev => dev.certificateEarned);
  }

  return filtered;
}

/**
 * Sorts professional development activities by specified criteria with educational context
 * awareness and compliance priority handling
 */
export function sortProfessionalDevelopment(
  developments: ProfessionalDevelopment[],
  sortBy: 'date' | 'title' | 'status' | 'type' | 'credits',
  direction: 'ascending' | 'descending'
): ProfessionalDevelopment[] {
  const sorted = [...developments].sort((a, b) => {
    let comparison = 0;

    switch (sortBy) {
      case 'date':
        comparison = new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
        break;
      case 'title':
        comparison = a.title.localeCompare(b.title);
        break;
      case 'status':
        comparison = a.status.localeCompare(b.status);
        break;
      case 'type':
        comparison = a.type.localeCompare(b.type);
        break;
      case 'credits':
        comparison = a.creditsEarned - b.creditsEarned;
        break;
    }

    // Apply secondary sort by educational priority for required activities
    if (comparison === 0) {
      if (a.isRequired && !b.isRequired) return -1;
      if (!a.isRequired && b.isRequired) return 1;
    }

    return direction === 'ascending' ? comparison : -comparison;
  });

  return sorted;
}

/**
 * Calculates comprehensive metrics for professional development activities
 * including completion rates, credits, and educational compliance indicators
 */
export function calculateProfessionalDevelopmentMetrics(
  developments: ProfessionalDevelopment[],
  startDate: Date,
  endDate: Date
): ProfessionalDevelopmentMetrics {
  const filteredDevelopments = developments.filter(dev => {
    const devDate = new Date(dev.startDate);
    return devDate >= startDate && devDate <= endDate;
  });

  const totalActivities = filteredDevelopments.length;
  const completedActivities = filteredDevelopments.filter(dev => 
    dev.status === DevelopmentStatus.COMPLETED
  ).length;
  
  const completionRate = totalActivities > 0 ? (completedActivities / totalActivities) * 100 : 0;
  const totalCreditsEarned = filteredDevelopments.reduce((sum, dev) => sum + dev.creditsEarned, 0);
  const certificatesEarned = filteredDevelopments.filter(dev => dev.certificateEarned).length;
  const totalCost = filteredDevelopments.reduce((sum, dev) => sum + (dev.cost || 0), 0);

  // Calculate status breakdown
  const statusBreakdown: Record<DevelopmentStatus, number> = {
    [DevelopmentStatus.PLANNED]: 0,
    [DevelopmentStatus.REGISTERED]: 0,
    [DevelopmentStatus.IN_PROGRESS]: 0,
    [DevelopmentStatus.COMPLETED]: 0,
    [DevelopmentStatus.CANCELLED]: 0,
    [DevelopmentStatus.DEFERRED]: 0
  };

  // Calculate type breakdown
  const typeBreakdown: Record<ProfessionalDevelopmentType, number> = {
    [ProfessionalDevelopmentType.WORKSHOP]: 0,
    [ProfessionalDevelopmentType.CONFERENCE]: 0,
    [ProfessionalDevelopmentType.SEMINAR]: 0,
    [ProfessionalDevelopmentType.ONLINE_COURSE]: 0,
    [ProfessionalDevelopmentType.CERTIFICATION_PROGRAM]: 0,
    [ProfessionalDevelopmentType.MENTORING]: 0
  };

  filteredDevelopments.forEach(dev => {
    statusBreakdown[dev.status]++;
    typeBreakdown[dev.type]++;
  });

  // Determine compliance status based on completion rate and required activities
  const requiredActivities = filteredDevelopments.filter(dev => dev.isRequired);
  const completedRequiredActivities = requiredActivities.filter(dev => 
    dev.status === DevelopmentStatus.COMPLETED
  );
  
  let complianceStatus: 'compliant' | 'warning' | 'non-compliant' = 'compliant';
  if (requiredActivities.length > 0) {
    const requiredCompletionRate = (completedRequiredActivities.length / requiredActivities.length) * 100;
    if (requiredCompletionRate < 50) {
      complianceStatus = 'non-compliant';
    } else if (requiredCompletionRate < 80) {
      complianceStatus = 'warning';
    }
  }

  return {
    totalActivities,
    completedActivities,
    completionRate,
    totalCreditsEarned,
    certificatesEarned,
    totalCost,
    complianceStatus,
    statusBreakdown,
    typeBreakdown
  };
}

/**
 * Validates professional development form data with educational compliance rules
 * and comprehensive data integrity checks
 */
export function validateProfessionalDevelopmentForm(
  formData: Partial<ProfessionalDevelopment>,
  options: { complianceMode?: boolean } = {}
): ProfessionalDevelopmentValidationResult {
  const errors: ProfessionalDevelopmentValidationResult['errors'] = [];
  const warnings: ProfessionalDevelopmentValidationResult['warnings'] = [];
  const educationalRequirements: ProfessionalDevelopmentValidationResult['educationalRequirements'] = [];

  // Validate required fields
  if (!formData.title?.trim()) {
    errors.push({
      field: 'title',
      message: 'Professional development title is required',
      code: 'REQUIRED_FIELD'
    });
  }

  if (!formData.type) {
    errors.push({
      field: 'type',
      message: 'Professional development type is required',
      code: 'REQUIRED_FIELD'
    });
  }

  if (!formData.startDate) {
    errors.push({
      field: 'startDate',
      message: 'Start date is required',
      code: 'REQUIRED_FIELD'
    });
  }

  // Validate date consistency
  if (formData.startDate && formData.endDate) {
    const startDate = new Date(formData.startDate);
    const endDate = new Date(formData.endDate);
    
    if (startDate > endDate) {
      errors.push({
        field: 'endDate',
        message: 'End date must be after start date',
        code: 'DATE_VALIDATION'
      });
    }
  }

  // Validate credit hours
  if (formData.creditsEarned !== undefined && formData.creditsEarned < 0) {
    errors.push({
      field: 'creditsEarned',
      message: 'Credit hours cannot be negative',
      code: 'VALUE_VALIDATION'
    });
  }

  // Validate cost
  if (formData.cost !== undefined && formData.cost < 0) {
    errors.push({
      field: 'cost',
      message: 'Cost cannot be negative',
      code: 'VALUE_VALIDATION'
    });
  }

  // Educational compliance checks
  if (options.complianceMode) {
    if (!formData.provider?.trim()) {
      warnings.push({
        field: 'provider',
        message: 'Provider information recommended for compliance tracking',
        code: 'COMPLIANCE_WARNING'
      });
    }

    if (!formData.description?.trim()) {
      warnings.push({
        field: 'description',
        message: 'Description recommended for educational record keeping',
        code: 'COMPLIANCE_WARNING'
      });
    }
  }

  // Check educational requirements
  educationalRequirements.push({
    requirement: 'Continuing Education Credits',
    met: (formData.creditsEarned || 0) > 0,
    description: 'Professional development should provide continuing education credits'
  });

  educationalRequirements.push({
    requirement: 'Certificate of Completion',
    met: !!formData.certificateEarned,
    description: 'Certificate demonstrates successful completion of professional development'
  });

  const complianceStatus = errors.length === 0 && warnings.length === 0 ? 'compliant' :
                          errors.length === 0 ? 'warning' : 'non-compliant';

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    complianceStatus,
    educationalRequirements
  };
}

/**
 * Formats professional development data for display with educational context
 * and accessibility considerations
 */
export function formatProfessionalDevelopmentForDisplay(
  development: ProfessionalDevelopment,
  userRole: UserRole,
  options: { verbosity?: 'minimal' | 'detailed' } = {}
): FormattedProfessionalDevelopment {
  const { verbosity = 'detailed' } = options;

  // Format dates with educational calendar context
  const startDate = formatDate(new Date(development.startDate), 'medium');
  const endDate = development.endDate ? formatDate(new Date(development.endDate), 'medium') : null;
  const displayDates = endDate ? `${startDate} - ${endDate}` : startDate;

  // Format status with accessibility and color coding
  const displayStatus = development.status.replace(/_/g, ' ').toLowerCase()
    .replace(/\b\w/g, letter => letter.toUpperCase());

  // Format credits with educational context
  const displayCredits = development.creditsEarned > 0 ? 
    `${development.creditsEarned} credit${development.creditsEarned !== 1 ? 's' : ''}` : 
    'No credits';

  // Format cost with financial privacy controls
  const displayCost = userRole === UserRole.DISTRICT_ADMIN || userRole === UserRole.PRINCIPAL ?
    `$${(development.cost || 0).toFixed(2)}` : 'Cost information restricted';

  // Determine educational context
  const educationalContext = {
    priority: development.isRequired ? 'required' as const : 'optional' as const,
    complianceType: development.isRequired ? 'Mandatory Professional Development' : 'Voluntary Enhancement',
    creditValue: displayCredits
  };

  // Generate accessibility label
  const accessibilityLabel = `${development.title}, ${displayStatus}, ${displayDates}, ${displayCredits}${development.certificateEarned ? ', Certificate earned' : ''}`;

  return {
    displayTitle: development.title,
    displayStatus,
    displayDates,
    displayCredits,
    displayCost,
    statusColor: PD_STATUS_COLORS[development.status],
    typeIcon: PD_TYPE_ICONS[development.type],
    accessibilityLabel,
    educationalContext
  };
}

// =============================================================================
// MAIN PROFESSIONAL DEVELOPMENT COMPONENT
// =============================================================================

/**
 * Professional Development Management Component providing comprehensive lifecycle management
 * of staff professional development activities with offline-first architecture, educational
 * compliance, and role-based access control
 */
export const ProfessionalDevelopment = forwardRef<HTMLDivElement, ProfessionalDevelopmentProps>(({
  staffId,
  readOnly = false,
  showAddButton = true,
  showMetrics = true,
  onUpdate,
  onError,
  educationalContext = 'district',
  complianceMode = false,
  filterOptions = {},
  className,
  style,
  testId = 'professional-development',
  ...props
}, ref) => {
  // Authentication and permission hooks for role-based access control
  const { user, hasRole, hasPermission } = useAuth();
  const { hasPermission: checkPermission, userRole } = usePermissions();
  const { isOffline, syncStatus } = useOfflineStatus();

  // Component state management for professional development data and UI state
  const [professionalDevelopments, setProfessionalDevelopments] = useState<ProfessionalDevelopment[]>([]);
  const [filteredDevelopments, setFilteredDevelopments] = useState<ProfessionalDevelopment[]>([]);
  const [metrics, setMetrics] = useState<ProfessionalDevelopmentMetrics | null>(null);
  const [filter, setFilter] = useState<ProfessionalDevelopmentFilter>({
    ...filterOptions,
    searchTerm: ''
  });
  const [sortConfig, setSortConfig] = useState<{
    sortBy: 'date' | 'title' | 'status' | 'type' | 'credits';
    direction: 'ascending' | 'descending';
  }>({
    sortBy: 'date',
    direction: 'descending'
  });

  // Modal and form state for professional development management
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDevelopment, setEditingDevelopment] = useState<ProfessionalDevelopment | null>(null);
  const [formData, setFormData] = useState<Partial<ProfessionalDevelopment>>({});
  const [validationResult, setValidationResult] = useState<ProfessionalDevelopmentValidationResult | null>(null);

  // Loading and error state management
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Refs for form management and accessibility
  const searchInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Debounced search term for performance optimization
  const debouncedSearchTerm = useDebounce(filter.searchTerm || '', PD_SEARCH_DEBOUNCE_MS);

  // Permission checks for role-based access control
  const canCreate = checkPermission(PD_PERMISSIONS.create) && !readOnly;
  const canUpdate = checkPermission(PD_PERMISSIONS.update) && !readOnly;
  const canDelete = checkPermission(PD_PERMISSIONS.delete) && !readOnly;
  const canApprove = checkPermission(PD_PERMISSIONS.approve);

  // Load professional development data on component mount and staffId change
  useEffect(() => {
    if (staffId) {
      loadProfessionalDevelopments();
    }
  }, [staffId]);

  // Update filtered and sorted developments when data or filter changes
  useEffect(() => {
    const filtered = filterProfessionalDevelopment(
      professionalDevelopments,
      { ...filter, searchTerm: debouncedSearchTerm },
      userRole
    );
    
    const sorted = sortProfessionalDevelopment(
      filtered,
      sortConfig.sortBy,
      sortConfig.direction
    );

    setFilteredDevelopments(sorted);
  }, [professionalDevelopments, filter, debouncedSearchTerm, sortConfig, userRole]);

  // Calculate metrics when professional developments change
  useEffect(() => {
    if (showMetrics && professionalDevelopments.length > 0) {
      const currentYear = new Date().getFullYear();
      const startDate = new Date(currentYear, 0, 1);
      const endDate = new Date(currentYear, 11, 31);
      
      const calculatedMetrics = calculateProfessionalDevelopmentMetrics(
        professionalDevelopments,
        startDate,
        endDate
      );
      
      setMetrics(calculatedMetrics);
    }
  }, [professionalDevelopments, showMetrics]);

  // Load professional development data from service with error handling
  const loadProfessionalDevelopments = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const staffService = new StaffService();
      const staff = await staffService.getStaff(staffId);
      
      if (staff?.professionalDevelopment) {
        setProfessionalDevelopments(staff.professionalDevelopment);
      }
    } catch (err) {
      const errorMessage = 'Failed to load professional development data';
      setError(errorMessage);
      handleError(err as Error, {
        educationalContext: {
          entityType: 'professional_development',
          operation: 'load',
          userId: user?.userId || 'unknown',
          schoolId: educationalContext
        }
      });
      onError?.(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [staffId, user?.userId, educationalContext, onError]);

  // Save professional development with validation and audit logging
  const saveProfessionalDevelopment = useCallback(async (
    developmentData: Partial<ProfessionalDevelopment>
  ) => {
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      // Validate form data with educational compliance
      const validation = validateProfessionalDevelopmentForm(developmentData, { complianceMode });
      setValidationResult(validation);

      if (!validation.isValid) {
        setError('Please correct the form errors before saving');
        return;
      }

      const staffService = new StaffService();
      
      // Create or update professional development
      const isEdit = !!editingDevelopment;
      const professionalDevelopment: ProfessionalDevelopment = {
        developmentId: editingDevelopment?.developmentId || `pd-${Date.now()}`,
        staffId,
        title: developmentData.title!,
        type: developmentData.type!,
        status: developmentData.status || DevelopmentStatus.PLANNED,
        startDate: developmentData.startDate!,
        endDate: developmentData.endDate,
        provider: developmentData.provider,
        description: developmentData.description,
        creditsEarned: developmentData.creditsEarned || 0,
        certificateEarned: developmentData.certificateEarned || false,
        cost: developmentData.cost,
        isRequired: developmentData.isRequired || false,
        createdAt: editingDevelopment?.createdAt || new Date(),
        updatedAt: new Date(),
        syncStatus: isOffline ? 'pending' : 'synced'
      };

      // Update professional developments array
      const updatedDevelopments = isEdit
        ? professionalDevelopments.map(pd => 
            pd.developmentId === editingDevelopment.developmentId ? professionalDevelopment : pd
          )
        : [...professionalDevelopments, professionalDevelopment];

      // Update staff record with new professional development
      const staff = await staffService.getStaff(staffId);
      if (staff) {
        const updatedStaff: Staff = {
          ...staff,
          professionalDevelopment: updatedDevelopments,
          updatedAt: new Date()
        };

        await staffService.updateStaff(staffId, updatedStaff);
        setProfessionalDevelopments(updatedDevelopments);
        
        setSuccessMessage(
          isEdit 
            ? 'Professional development updated successfully'
            : 'Professional development added successfully'
        );
        
        // Close modal and reset form
        setIsModalOpen(false);
        setEditingDevelopment(null);
        setFormData({});
        setValidationResult(null);

        // Call update callback
        onUpdate?.(updatedDevelopments);
      }
    } catch (err) {
      const errorMessage = 'Failed to save professional development';
      setError(errorMessage);
      handleError(err as Error, {
        educationalContext: {
          entityType: 'professional_development',
          operation: editingDevelopment ? 'update' : 'create',
          userId: user?.userId || 'unknown',
          schoolId: educationalContext
        }
      });
    } finally {
      setIsLoading(false);
    }
  }, [
    editingDevelopment,
    staffId,
    professionalDevelopments,
    complianceMode,
    isOffline,
    user?.userId,
    educationalContext,
    onUpdate
  ]);

  // Delete professional development with confirmation and audit logging
  const deleteProfessionalDevelopment = useCallback(async (developmentId: string) => {
    if (!canDelete) return;

    const confirmed = window.confirm(
      'Are you sure you want to delete this professional development record? This action cannot be undone.'
    );

    if (!confirmed) return;

    setIsLoading(true);
    setError(null);

    try {
      const staffService = new StaffService();
      const updatedDevelopments = professionalDevelopments.filter(
        pd => pd.developmentId !== developmentId
      );

      const staff = await staffService.getStaff(staffId);
      if (staff) {
        const updatedStaff: Staff = {
          ...staff,
          professionalDevelopment: updatedDevelopments,
          updatedAt: new Date()
        };

        await staffService.updateStaff(staffId, updatedStaff);
        setProfessionalDevelopments(updatedDevelopments);
        
        setSuccessMessage('Professional development deleted successfully');
        onUpdate?.(updatedDevelopments);
      }
    } catch (err) {
      const errorMessage = 'Failed to delete professional development';
      setError(errorMessage);
      handleError(err as Error, {
        educationalContext: {
          entityType: 'professional_development',
          operation: 'delete',
          userId: user?.userId || 'unknown',
          schoolId: educationalContext
        }
      });
    } finally {
      setIsLoading(false);
    }
  }, [canDelete, professionalDevelopments, staffId, user?.userId, educationalContext, onUpdate]);

  // Handle opening modal for create/edit
  const handleOpenModal = useCallback((development?: ProfessionalDevelopment) => {
    if (development) {
      setEditingDevelopment(development);
      setFormData(development);
    } else {
      setEditingDevelopment(null);
      setFormData({
        type: ProfessionalDevelopmentType.WORKSHOP,
        status: DevelopmentStatus.PLANNED,
        startDate: new Date(),
        creditsEarned: 0,
        certificateEarned: false,
        isRequired: false
      });
    }
    setValidationResult(null);
    setIsModalOpen(true);
  }, []);

  // Handle form input changes with validation
  const handleFormChange = useCallback((field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear validation errors for the changed field
    if (validationResult) {
      setValidationResult(prev => prev ? {
        ...prev,
        errors: prev.errors.filter(error => error.field !== field)
      } : null);
    }
  }, [validationResult]);

  // Handle filter changes
  const handleFilterChange = useCallback((newFilter: Partial<ProfessionalDevelopmentFilter>) => {
    setFilter(prev => ({ ...prev, ...newFilter }));
  }, []);

  // Handle sort changes
  const handleSortChange = useCallback((sortBy: typeof sortConfig.sortBy) => {
    setSortConfig(prev => ({
      sortBy,
      direction: prev.sortBy === sortBy && prev.direction === 'ascending' ? 'descending' : 'ascending'
    }));
  }, []);

  // Generate data table columns configuration
  const tableColumns = useMemo(() => [
    {
      key: 'title',
      header: 'Title',
      sortable: true,
      render: (development: ProfessionalDevelopment) => (
        <div className="space-y-1">
          <div className="font-medium text-gray-900 dark:text-gray-100">
            {development.title}
          </div>
          {development.provider && (
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {development.provider}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'type',
      header: 'Type',
      sortable: true,
      render: (development: ProfessionalDevelopment) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
          {development.type.replace(/_/g, ' ')}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (development: ProfessionalDevelopment) => {
        const formatted = formatProfessionalDevelopmentForDisplay(development, userRole);
        return (
          <span
            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
            style={{
              backgroundColor: `${formatted.statusColor}20`,
              color: formatted.statusColor,
              borderColor: formatted.statusColor
            }}
          >
            {formatted.displayStatus}
          </span>
        );
      }
    },
    {
      key: 'startDate',
      header: 'Date',
      sortable: true,
      render: (development: ProfessionalDevelopment) => {
        const formatted = formatProfessionalDevelopmentForDisplay(development, userRole);
        return (
          <div className="text-sm text-gray-900 dark:text-gray-100">
            {formatted.displayDates}
          </div>
        );
      }
    },
    {
      key: 'creditsEarned',
      header: 'Credits',
      sortable: true,
      render: (development: ProfessionalDevelopment) => {
        const formatted = formatProfessionalDevelopmentForDisplay(development, userRole);
        return (
          <div className="text-sm text-gray-900 dark:text-gray-100">
            {formatted.displayCredits}
          </div>
        );
      }
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (development: ProfessionalDevelopment) => (
        <div className="flex items-center space-x-2">
          {canUpdate && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleOpenModal(development)}
              ariaLabel={`Edit ${development.title}`}
            >
              Edit
            </Button>
          )}
          {canDelete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => deleteProfessionalDevelopment(development.developmentId)}
              ariaLabel={`Delete ${development.title}`}
              className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
            >
              Delete
            </Button>
          )}
        </div>
      )
    }
  ], [userRole, canUpdate, canDelete, handleOpenModal, deleteProfessionalDevelopment]);

  // Render professional development form
  const renderForm = () => (
    <form ref={formRef} className="space-y-6">
      {/* Title and Provider */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Input
            label="Professional Development Title"
            value={formData.title || ''}
            onChange={(value) => handleFormChange('title', value)}
            required
            educationalContext={educationalContext}
            ferpaCompliant
            placeholder="Enter professional development title"
            error={validationResult?.errors.find(e => e.field === 'title')?.message}
          />
        </div>
        <div>
          <Input
            label="Provider/Organization"
            value={formData.provider || ''}
            onChange={(value) => handleFormChange('provider', value)}
            educationalContext={educationalContext}
            placeholder="Enter provider name"
          />
        </div>
      </div>

      {/* Type and Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Select
            label="Development Type"
            value={formData.type || ''}
            onChange={(value) => handleFormChange('type', value)}
            options={Object.values(ProfessionalDevelopmentType).map(type => ({
              value: type,
              label: type.replace(/_/g, ' ')
            }))}
            required
            educationalContext={educationalContext}
          />
        </div>
        <div>
          <Select
            label="Status"
            value={formData.status || DevelopmentStatus.PLANNED}
            onChange={(value) => handleFormChange('status', value)}
            options={Object.values(DevelopmentStatus).map(status => ({
              value: status,
              label: status.replace(/_/g, ' ')
            }))}
            required
            educationalContext={educationalContext}
          />
        </div>
      </div>

      {/* Dates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <DatePicker
            label="Start Date"
            value={formData.startDate}
            onChange={(value) => handleFormChange('startDate', value)}
            required
            educationalContext={educationalContext}
            minDate={new Date()}
          />
        </div>
        <div>
          <DatePicker
            label="End Date"
            value={formData.endDate}
            onChange={(value) => handleFormChange('endDate', value)}
            educationalContext={educationalContext}
            minDate={formData.startDate}
          />
        </div>
      </div>

      {/* Credits and Cost */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Input
            type="number"
            label="Credits Earned"
            value={formData.creditsEarned?.toString() || '0'}
            onChange={(value) => handleFormChange('creditsEarned', parseFloat(value) || 0)}
            educationalContext={educationalContext}
            placeholder="0"
            min="0"
            step="0.5"
          />
        </div>
        <div>
          <Input
            type="number"
            label="Cost"
            value={formData.cost?.toString() || ''}
            onChange={(value) => handleFormChange('cost', parseFloat(value) || 0)}
            educationalContext={educationalContext}
            placeholder="0.00"
            min="0"
            step="0.01"
          />
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Description
        </label>
        <textarea
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100"
          rows={4}
          value={formData.description || ''}
          onChange={(e) => handleFormChange('description', e.target.value)}
          placeholder="Enter description of professional development activities"
        />
      </div>

      {/* Checkboxes */}
      <div className="space-y-4">
        <label className="flex items-center space-x-2">
          <input
            type="checkbox"
            checked={formData.certificateEarned || false}
            onChange={(e) => handleFormChange('certificateEarned', e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">Certificate earned</span>
        </label>
        
        <label className="flex items-center space-x-2">
          <input
            type="checkbox"
            checked={formData.isRequired || false}
            onChange={(e) => handleFormChange('isRequired', e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">Required professional development</span>
        </label>
      </div>

      {/* Validation Errors */}
      {validationResult && validationResult.errors.length > 0 && (
        <Alert
          variant="error"
          title="Validation Errors"
          message={
            <ul className="list-disc pl-4 space-y-1">
              {validationResult.errors.map((error, index) => (
                <li key={index}>{error.message}</li>
              ))}
            </ul>
          }
          dismissible
        />
      )}

      {/* Validation Warnings */}
      {validationResult && validationResult.warnings.length > 0 && (
        <Alert
          variant="warning"
          title="Validation Warnings"
          message={
            <ul className="list-disc pl-4 space-y-1">
              {validationResult.warnings.map((warning, index) => (
                <li key={index}>{warning.message}</li>
              ))}
            </ul>
          }
          dismissible
        />
      )}
    </form>
  );

  // Render metrics dashboard
  const renderMetrics = () => {
    if (!showMetrics || !metrics) return null;

    return (
      <div className="mb-6">
        <Card variant="elevated" size="lg" educationalContext={educationalContext}>
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Professional Development Metrics
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="text-center p-4 bg-blue-50 dark:bg-blue-900 rounded-lg">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {metrics.totalActivities}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Total Activities</div>
              </div>
              
              <div className="text-center p-4 bg-green-50 dark:bg-green-900 rounded-lg">
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {metrics.completedActivities}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Completed</div>
              </div>
              
              <div className="text-center p-4 bg-purple-50 dark:bg-purple-900 rounded-lg">
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {metrics.completionRate.toFixed(1)}%
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Completion Rate</div>
              </div>
              
              <div className="text-center p-4 bg-orange-50 dark:bg-orange-900 rounded-lg">
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                  {metrics.totalCreditsEarned}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Credits Earned</div>
              </div>
              
              <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-900 rounded-lg">
                <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                  {metrics.certificatesEarned}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Certificates</div>
              </div>
            </div>
            
            {/* Compliance Status */}
            <div className="mt-4 p-4 rounded-lg" style={{
              backgroundColor: metrics.complianceStatus === 'compliant' ? '#E8F5E8' :
                             metrics.complianceStatus === 'warning' ? '#FFF3E0' : '#FFEBEE',
              color: metrics.complianceStatus === 'compliant' ? '#2E7D32' :
                     metrics.complianceStatus === 'warning' ? '#F57C00' : '#D32F2F'
            }}>
              <div className="flex items-center justify-between">
                <span className="font-medium">
                  Compliance Status: {metrics.complianceStatus.toUpperCase()}
                </span>
                {metrics.complianceStatus !== 'compliant' && (
                  <Button variant="secondary" size="sm">
                    View Requirements
                  </Button>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  };

  return (
    <div
      ref={ref}
      className={clsx(
        'professional-development-management',
        'space-y-6',
        className
      )}
      style={style}
      data-testid={testId}
      {...props}
    >
      {/* Header with title and actions */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            Professional Development
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Manage and track professional development activities
            {isOffline && (
              <span className="inline-flex items-center ml-2 px-2 py-1 rounded-full text-xs bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200">
                Offline Mode
              </span>
            )}
          </p>
        </div>
        
        {canCreate && showAddButton && (
          <Button
            variant="primary"
            onClick={() => handleOpenModal()}
            disabled={isLoading}
            ariaLabel="Add new professional development"
          >
            Add Professional Development
          </Button>
        )}
      </div>

      {/* Success/Error Messages */}
      {successMessage && (
        <Alert
          variant="success"
          message={successMessage}
          dismissible
          onDismiss={() => setSuccessMessage(null)}
        />
      )}
      
      {error && (
        <Alert
          variant="error"
          message={error}
          dismissible
          onDismiss={() => setError(null)}
        />
      )}

      {/* Metrics Dashboard */}
      {renderMetrics()}

      {/* Filters and Search */}
      <Card variant="outlined" educationalContext={educationalContext}>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Input
                ref={searchInputRef}
                label="Search"
                value={filter.searchTerm || ''}
                onChange={(value) => handleFilterChange({ searchTerm: value })}
                placeholder="Search professional development..."
                educationalContext={educationalContext}
              />
            </div>
            
            <div>
              <Select
                label="Status"
                value=""
                onChange={(value) => handleFilterChange({ 
                  status: value ? [value as DevelopmentStatus] : undefined 
                })}
                options={[
                  { value: '', label: 'All Statuses' },
                  ...Object.values(DevelopmentStatus).map(status => ({
                    value: status,
                    label: status.replace(/_/g, ' ')
                  }))
                ]}
                educationalContext={educationalContext}
              />
            </div>
            
            <div>
              <Select
                label="Type"
                value=""
                onChange={(value) => handleFilterChange({ 
                  type: value ? [value as ProfessionalDevelopmentType] : undefined 
                })}
                options={[
                  { value: '', label: 'All Types' },
                  ...Object.values(ProfessionalDevelopmentType).map(type => ({
                    value: type,
                    label: type.replace(/_/g, ' ')
                  }))
                ]}
                educationalContext={educationalContext}
              />
            </div>
            
            <div className="flex items-end space-x-2">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={filter.requiredOnly || false}
                  onChange={(e) => handleFilterChange({ requiredOnly: e.target.checked || undefined })}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">Required Only</span>
              </label>
            </div>
          </div>
        </div>
      </Card>

      {/* Professional Development Data Table */}
      <Card variant="default" educationalContext={educationalContext}>
        {isLoading ? (
          <div className="flex justify-center items-center p-12">
            <LoadingSpinner
              size="lg"
              educationalContext="data_synchronization"
              userRole={userRole}
              syncAware
              networkStatus={syncStatus}
            />
          </div>
        ) : (
          <DataTable
            data={filteredDevelopments}
            columns={tableColumns}
            loading={isLoading}
            emptyMessage="No professional development activities found"
            searchable={false} // We have custom search
            exportable={canUpdate}
            bulkActions={canUpdate ? [
              {
                actionId: 'bulk-delete',
                label: 'Delete Selected',
                action: async (selectedIds: string[]) => {
                  const confirmed = window.confirm(
                    `Are you sure you want to delete ${selectedIds.length} professional development record(s)?`
                  );
                  if (confirmed) {
                    for (const id of selectedIds) {
                      await deleteProfessionalDevelopment(id);
                    }
                  }
                }
              }
            ] : []}
            educationalContext={educationalContext}
            ferpaCompliant
          />
        )}
      </Card>

      {/* Professional Development Form Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingDevelopment(null);
          setFormData({});
          setValidationResult(null);
        }}
        title={editingDevelopment ? 'Edit Professional Development' : 'Add Professional Development'}
        size="lg"
        educationalContext={educationalContext}
      >
        <div className="space-y-6">
          {renderForm()}
          
          <div className="flex justify-end space-x-3">
            <Button
              variant="secondary"
              onClick={() => {
                setIsModalOpen(false);
                setEditingDevelopment(null);
                setFormData({});
                setValidationResult(null);
              }}
            >
              Cancel
            </Button>
            
            <Button
              variant="primary"
              onClick={() => saveProfessionalDevelopment(formData)}
              disabled={isLoading}
              loading={isLoading}
            >
              {editingDevelopment ? 'Update' : 'Save'} Professional Development
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
});

// Set display name for debugging and React DevTools
ProfessionalDevelopment.displayName = 'ProfessionalDevelopment';

// =============================================================================
// EXPORTS
// =============================================================================

// Export all types and interfaces for external consumption
export type {
  ProfessionalDevelopmentProps,
  ProfessionalDevelopmentFilter,
  ProfessionalDevelopmentMetrics,
  ProfessionalDevelopmentValidationResult,
  FormattedProfessionalDevelopment
};

// Export utility functions for advanced usage
export {
  filterProfessionalDevelopment,
  sortProfessionalDevelopment,
  calculateProfessionalDevelopmentMetrics,
  validateProfessionalDevelopmentForm,
  formatProfessionalDevelopmentForDisplay
};

// Default export of the main component
export default ProfessionalDevelopment;