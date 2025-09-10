/**
 * Educational StaffCard Component for School Management System PWA
 * 
 * Comprehensive staff information display component with role-based access control,
 * FERPA-compliant data presentation, and offline-first PWA capabilities. Provides
 * user-friendly interface for viewing and managing teacher and staff profiles with
 * accessibility features and educational design system compliance.
 * 
 * Features:
 * - Role-based access control with educational hierarchy
 * - FERPA-compliant staff data display with privacy protection
 * - Multiple display variants (default, compact, detailed)
 * - Touch-optimized mobile interface with 44px minimum touch targets
 * - Offline-first capabilities with sync status indicators
 * - Educational design system compliance with staff-specific theming
 * - WCAG 2.1 AA accessibility compliance with screen reader support
 * - Performance optimized with memoization and lazy loading
 * - Comprehensive staff information formatting and display
 * 
 * @fileoverview Educational staff card component with RBAC and PWA optimization
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 */

import React, { useMemo, useCallback, useState } from 'react'; // ^18.2.0
import clsx from 'clsx'; // ^2.0.0

// Internal component imports for educational system integration
import { Card, CardProps, CardVariant } from './Card';
import { Button, ButtonProps } from '../Buttons/Button';
import { StaffIcon, LocationIcon, CalendarIcon } from '../../../assets/icons';

// Type definitions for comprehensive staff data modeling
import { 
  Staff, 
  StaffStatus, 
  StaffDepartment, 
  EmploymentStatus, 
  SyncStatus 
} from '../../../types/staff';
import { UserRole } from '../../../types/auth';

// Educational RBAC and permission management
import { usePermissions } from '../../../hooks/usePermissions';

// Utility functions for staff data formatting and display
import { 
  formatPhoneNumber, 
  formatEnumValue, 
  formatAddress,
  capitalizeText,
  truncateText
} from '../../../utils/formatting';
import { 
  formatDate, 
  calculateAge,
  formatRelativeTime 
} from '../../../utils/dateTime';

// =============================================================================
// CONSTANTS AND CONFIGURATION
// =============================================================================

// Global staff card styling and behavior constants
const STAFF_CARD_VARIANTS = {
  staff: 'staff',
  compact: 'compact', 
  detailed: 'detailed'
} as const;

const DEFAULT_STAFF_PHOTO = '/assets/images/placeholder-avatar.png';

const STAFF_CARD_ACTIONS = {
  VIEW_PROFILE: 'view-profile',
  EDIT_STAFF: 'edit-staff',
  MANAGE_ASSIGNMENTS: 'manage-assignments'
};

// Touch target minimum size for PWA accessibility (44px)
const MIN_TOUCH_TARGET = 44;

// Department color mapping for visual hierarchy
const DEPARTMENT_COLORS = {
  [StaffDepartment.ADMINISTRATION]: 'blue',
  [StaffDepartment.ELEMENTARY]: 'green', 
  [StaffDepartment.MIDDLE_SCHOOL]: 'yellow',
  [StaffDepartment.HIGH_SCHOOL]: 'red',
  [StaffDepartment.SPECIAL_EDUCATION]: 'purple',
  [StaffDepartment.SUPPORT_SERVICES]: 'gray'
};

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

/**
 * Staff card display variant enumeration for different interface contexts
 */
export type StaffCardVariant = 'default' | 'compact' | 'detailed';

/**
 * Staff card action definition interface with permission control
 */
export interface StaffCardAction {
  id: string;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  permission: string;
  onClick: (staff: Staff) => void;
}

/**
 * Comprehensive staff card props interface with educational context
 */
export interface StaffCardProps {
  /** Staff member data object */
  staff: Staff;
  /** Display variant for different contexts */
  variant?: StaffCardVariant;
  /** Show action buttons based on permissions */
  showActions?: boolean;
  /** Show contact information section */
  showContactInfo?: boolean;
  /** Show department information */
  showDepartment?: boolean;
  /** Show tenure information */
  showTenure?: boolean;
  /** View profile action callback */
  onViewProfile?: (staff: Staff) => void;
  /** Edit staff action callback */
  onEditStaff?: (staff: Staff) => void;
  /** Manage assignments action callback */
  onManageAssignments?: (staff: Staff) => void;
  /** Additional CSS classes */
  className?: string;
  /** Test ID for automated testing */
  testId?: string;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Format staff member's full name with proper capitalization and FERPA-compliant display
 * for educational interfaces
 * 
 * @param staff - Staff member object
 * @param showFullName - Whether full name display is permitted
 * @returns Formatted staff display name with professional formatting
 */
function getStaffDisplayName(staff: Staff, showFullName: boolean = true): string {
  if (!staff?.personalInfo) {
    return 'Unknown Staff Member';
  }

  const { firstName, lastName, preferredName, title } = staff.personalInfo;
  
  if (!firstName || !lastName) {
    return 'Unknown Staff Member';
  }

  try {
    // Apply proper name capitalization formatting
    const formattedFirstName = capitalizeText(firstName, 'proper');
    const formattedLastName = capitalizeText(lastName, 'proper');
    const formattedPreferredName = preferredName ? 
      capitalizeText(preferredName, 'proper') : null;

    // Check if full name display is permitted for current user role
    if (!showFullName) {
      // Return initials for privacy protection
      const firstInitial = formattedFirstName.charAt(0);
      const lastInitial = formattedLastName.charAt(0);
      return `${firstInitial}.${lastInitial}.`;
    }

    // Include professional title if available
    let displayName = '';
    if (title) {
      displayName = `${capitalizeText(title, 'title')} `;
    }

    // Use preferred name if available, otherwise use first name
    const displayFirstName = formattedPreferredName || formattedFirstName;
    displayName += `${displayFirstName} ${formattedLastName}`;

    return displayName;
  } catch (error) {
    console.error('Error formatting staff display name:', error);
    return 'Name Display Error';
  }
}

/**
 * Determine appropriate color coding for staff employment status with educational 
 * design system compliance
 * 
 * @param status - Employment status enum value
 * @returns CSS color class for status indicator
 */
function getStaffStatusColor(status: EmploymentStatus): string {
  const statusColorMap: Record<EmploymentStatus, string> = {
    [EmploymentStatus.ACTIVE]: 'text-green-600 bg-green-50',
    [EmploymentStatus.INACTIVE]: 'text-gray-600 bg-gray-50',
    [EmploymentStatus.ON_LEAVE]: 'text-yellow-600 bg-yellow-50',
    [EmploymentStatus.SUSPENDED]: 'text-red-600 bg-red-50',
    [EmploymentStatus.TERMINATED]: 'text-red-800 bg-red-100',
    [EmploymentStatus.RETIRED]: 'text-blue-600 bg-blue-50',
    [EmploymentStatus.RESIGNED]: 'text-purple-600 bg-purple-50'
  };

  return statusColorMap[status] || 'text-gray-600 bg-gray-50';
}

/**
 * Determine available actions for staff card based on user permissions and educational
 * role hierarchy
 * 
 * @param staff - Staff member object
 * @param currentUserRole - Current user's role
 * @param hasPermission - Permission checking function
 * @returns Array of permitted actions for current user
 */
function getVisibleStaffActions(
  staff: Staff,
  currentUserRole: UserRole | null,
  hasPermission: (permission: string) => boolean
): StaffCardAction[] {
  const actions: StaffCardAction[] = [];

  // Check current user's role and permissions
  if (!currentUserRole) {
    return actions;
  }

  // View Profile action - available to most roles
  if (hasPermission('staff:read')) {
    actions.push({
      id: STAFF_CARD_ACTIONS.VIEW_PROFILE,
      label: 'View Profile',
      icon: StaffIcon,
      permission: 'staff:read',
      onClick: () => {} // Will be set by component
    });
  }

  // Edit Staff action - requires higher permissions
  if (hasPermission('staff:update') && 
      (currentUserRole === UserRole.PRINCIPAL || currentUserRole === UserRole.DISTRICT_ADMIN)) {
    actions.push({
      id: STAFF_CARD_ACTIONS.EDIT_STAFF,
      label: 'Edit Staff',
      icon: StaffIcon,
      permission: 'staff:update',
      onClick: () => {} // Will be set by component
    });
  }

  // Manage Assignments - for principals and district admins
  if (hasPermission('staff:manage') && 
      (currentUserRole === UserRole.PRINCIPAL || currentUserRole === UserRole.DISTRICT_ADMIN)) {
    actions.push({
      id: STAFF_CARD_ACTIONS.MANAGE_ASSIGNMENTS,
      label: 'Assignments',
      icon: CalendarIcon,
      permission: 'staff:manage',
      onClick: () => {} // Will be set by component
    });
  }

  return actions;
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Educational StaffCard component with comprehensive staff information display,
 * role-based access control, and PWA optimization
 */
export const StaffCard: React.FC<StaffCardProps> = React.memo(({
  staff,
  variant = 'default',
  showActions = true,
  showContactInfo = true,
  showDepartment = true,
  showTenure = false,
  onViewProfile,
  onEditStaff,
  onManageAssignments,
  className,
  testId = 'staff-card'
}) => {
  // Initialize permissions hook for RBAC access control
  const { 
    checkPermission, 
    getUserPermissions, 
    isLoading: permissionsLoading 
  } = usePermissions({
    enableCaching: true,
    enableCompliance: true,
    auditTrail: true
  });

  // State for image loading and error handling
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  // Get current user permissions and role information
  const userPermissions = useMemo(() => getUserPermissions(true), [getUserPermissions]);
  const currentUserRole = userPermissions.role;

  // Format staff information using educational formatting utilities
  const formattedStaffInfo = useMemo(() => {
    if (!staff) return null;

    const displayName = getStaffDisplayName(
      staff, 
      checkPermission('staff:read_sensitive', { resource: 'staff', resourceId: staff.staffId })
    );

    const formattedPhone = staff.contactInfo?.primaryPhone ? 
      formatPhoneNumber(staff.contactInfo.primaryPhone) : null;

    const formattedDepartment = staff.employmentInfo?.department ? 
      formatEnumValue(staff.employmentInfo.department) : 'Unknown Department';

    const formattedJobTitle = staff.employmentInfo?.jobTitle ? 
      capitalizeText(staff.employmentInfo.jobTitle, 'title') : 'Staff Member';

    const hireDate = staff.employmentInfo?.hireDate ? 
      formatDate(staff.employmentInfo.hireDate) : null;

    const tenure = staff.employmentInfo?.hireDate ? 
      formatRelativeTime(staff.employmentInfo.hireDate) : null;

    return {
      displayName,
      formattedPhone,
      formattedDepartment,
      formattedJobTitle,
      hireDate,
      tenure,
      email: staff.contactInfo?.email || null,
      status: staff.status || StaffStatus.ACTIVE,
      syncStatus: staff.syncStatus || SyncStatus.SYNCED,
      photoUrl: staff.personalInfo?.staffPhoto?.photoUrl
    };
  }, [staff, checkPermission]);

  // Generate available actions based on user permissions
  const availableActions = useMemo(() => {
    if (!showActions || permissionsLoading) {
      return [];
    }

    const actions = getVisibleStaffActions(staff, currentUserRole, checkPermission);

    // Set click handlers for actions
    return actions.map(action => ({
      ...action,
      onClick: (staffMember: Staff) => {
        switch (action.id) {
          case STAFF_CARD_ACTIONS.VIEW_PROFILE:
            onViewProfile?.(staffMember);
            break;
          case STAFF_CARD_ACTIONS.EDIT_STAFF:
            onEditStaff?.(staffMember);
            break;
          case STAFF_CARD_ACTIONS.MANAGE_ASSIGNMENTS:
            onManageAssignments?.(staffMember);
            break;
          default:
            console.warn('Unknown staff action:', action.id);
        }
      }
    }));
  }, [
    showActions, 
    permissionsLoading, 
    staff, 
    currentUserRole, 
    checkPermission, 
    onViewProfile, 
    onEditStaff, 
    onManageAssignments
  ]);

  // Handle staff photo loading and error states
  const handleImageLoad = useCallback(() => {
    setImageLoading(false);
  }, []);

  const handleImageError = useCallback(() => {
    setImageError(true);
    setImageLoading(false);
  }, []);

  // Generate CSS classes based on variant and educational design system
  const cardClasses = useMemo(() => {
    const baseClasses = [
      'staff-card',
      `staff-card--${variant}`,
      'transition-all duration-200'
    ];

    // Add status-based classes
    if (formattedStaffInfo?.status) {
      baseClasses.push(`staff-card--${formattedStaffInfo.status.toLowerCase()}`);
    }

    // Add role-based classes for educational hierarchy
    if (currentUserRole) {
      baseClasses.push(`staff-card--viewer-${currentUserRole.toLowerCase()}`);
    }

    // Add department-based classes
    if (staff.employmentInfo?.department) {
      baseClasses.push(`staff-card--dept-${staff.employmentInfo.department.toLowerCase()}`);
    }

    return clsx(baseClasses, className);
  }, [variant, formattedStaffInfo?.status, currentUserRole, staff.employmentInfo?.department, className]);

  // Generate sync status indicator classes and content
  const syncStatusInfo = useMemo(() => {
    if (!formattedStaffInfo?.syncStatus) return null;

    const statusMap = {
      [SyncStatus.SYNCED]: { 
        class: 'text-green-600', 
        label: 'Synced', 
        icon: '✓' 
      },
      [SyncStatus.PENDING]: { 
        class: 'text-yellow-600 animate-pulse', 
        label: 'Syncing', 
        icon: '⟲' 
      },
      [SyncStatus.ERROR]: { 
        class: 'text-red-600', 
        label: 'Sync Error', 
        icon: '⚠' 
      }
    };

    return statusMap[formattedStaffInfo.syncStatus] || statusMap[SyncStatus.SYNCED];
  }, [formattedStaffInfo?.syncStatus]);

  // Early return if no staff data
  if (!staff || !formattedStaffInfo) {
    return (
      <Card
        variant="outlined"
        className="staff-card staff-card--loading"
        testId={`${testId}-loading`}
        educationalContext={{ contentType: 'staff' }}
      >
        <div className="p-6 text-center text-gray-500">
          <StaffIcon className="w-8 h-8 mx-auto mb-2" />
          <p>Staff information unavailable</p>
        </div>
      </Card>
    );
  }

  // Render staff card layout based on variant
  const renderCardContent = () => {
    switch (variant) {
      case 'compact':
        return (
          <div className="flex items-center space-x-3">
            {/* Staff Photo - Compact */}
            <div className="relative flex-shrink-0">
              <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-100 border-2 border-white shadow-sm">
                {!imageError && formattedStaffInfo.photoUrl ? (
                  <img
                    src={formattedStaffInfo.photoUrl}
                    alt={`${formattedStaffInfo.displayName} photo`}
                    className={clsx(
                      'w-full h-full object-cover',
                      imageLoading && 'opacity-0'
                    )}
                    onLoad={handleImageLoad}
                    onError={handleImageError}
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-200">
                    <StaffIcon className="w-6 h-6 text-gray-400" />
                  </div>
                )}
              </div>
              
              {/* Sync Status Indicator */}
              {syncStatusInfo && (
                <div 
                  className={clsx(
                    'absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white text-xs flex items-center justify-center',
                    syncStatusInfo.class
                  )}
                  title={syncStatusInfo.label}
                >
                  {syncStatusInfo.icon}
                </div>
              )}
            </div>

            {/* Staff Info - Compact */}
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-gray-900 truncate">
                {formattedStaffInfo.displayName}
              </h3>
              <p className="text-xs text-gray-600 truncate">
                {formattedStaffInfo.formattedJobTitle}
              </p>
              {showDepartment && (
                <p className="text-xs text-gray-500 truncate">
                  {formattedStaffInfo.formattedDepartment}
                </p>
              )}
            </div>

            {/* Status Badge - Compact */}
            <div className={clsx(
              'flex-shrink-0 px-2 py-1 rounded-full text-xs font-medium',
              getStaffStatusColor(formattedStaffInfo.status)
            )}>
              {formatEnumValue(formattedStaffInfo.status)}
            </div>
          </div>
        );

      case 'detailed':
        return (
          <div className="space-y-4">
            {/* Header Section */}
            <div className="flex items-start space-x-4">
              {/* Staff Photo - Detailed */}
              <div className="relative flex-shrink-0">
                <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 border shadow-sm">
                  {!imageError && formattedStaffInfo.photoUrl ? (
                    <img
                      src={formattedStaffInfo.photoUrl}
                      alt={`${formattedStaffInfo.displayName} photo`}
                      className={clsx(
                        'w-full h-full object-cover',
                        imageLoading && 'opacity-0'
                      )}
                      onLoad={handleImageLoad}
                      onError={handleImageError}
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-200">
                      <StaffIcon className="w-10 h-10 text-gray-400" />
                    </div>
                  )}
                </div>
                
                {/* Sync Status Indicator */}
                {syncStatusInfo && (
                  <div 
                    className={clsx(
                      'absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white text-sm flex items-center justify-center',
                      syncStatusInfo.class
                    )}
                    title={syncStatusInfo.label}
                  >
                    {syncStatusInfo.icon}
                  </div>
                )}
              </div>

              {/* Basic Info - Detailed */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {formattedStaffInfo.displayName}
                    </h3>
                    <p className="text-sm text-gray-600 mb-1">
                      {formattedStaffInfo.formattedJobTitle}
                    </p>
                    {showDepartment && (
                      <div className="flex items-center text-sm text-gray-500">
                        <LocationIcon className="w-4 h-4 mr-1" />
                        {formattedStaffInfo.formattedDepartment}
                      </div>
                    )}
                  </div>
                  
                  {/* Status Badge - Detailed */}
                  <div className={clsx(
                    'px-3 py-1 rounded-full text-sm font-medium',
                    getStaffStatusColor(formattedStaffInfo.status)
                  )}>
                    {formatEnumValue(formattedStaffInfo.status)}
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Information - Detailed */}
            {showContactInfo && (formattedStaffInfo.formattedPhone || formattedStaffInfo.email) && (
              <div className="border-t pt-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Contact Information</h4>
                <div className="space-y-2">
                  {formattedStaffInfo.formattedPhone && (
                    <div className="flex items-center text-sm text-gray-600">
                      <span className="font-medium mr-2">Phone:</span>
                      <a 
                        href={`tel:${staff.contactInfo?.primaryPhone}`}
                        className="hover:text-blue-600 transition-colors"
                      >
                        {formattedStaffInfo.formattedPhone}
                      </a>
                    </div>
                  )}
                  {formattedStaffInfo.email && (
                    <div className="flex items-center text-sm text-gray-600">
                      <span className="font-medium mr-2">Email:</span>
                      <a 
                        href={`mailto:${formattedStaffInfo.email}`}
                        className="hover:text-blue-600 transition-colors truncate"
                      >
                        {formattedStaffInfo.email}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Employment Information - Detailed */}
            {(showTenure && formattedStaffInfo.hireDate) && (
              <div className="border-t pt-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Employment</h4>
                <div className="space-y-2">
                  <div className="flex items-center text-sm text-gray-600">
                    <CalendarIcon className="w-4 h-4 mr-2" />
                    <span className="font-medium mr-2">Hired:</span>
                    {formattedStaffInfo.hireDate}
                  </div>
                  {formattedStaffInfo.tenure && (
                    <div className="flex items-center text-sm text-gray-600">
                      <span className="font-medium mr-2">Tenure:</span>
                      {formattedStaffInfo.tenure}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        );

      default: // 'default' variant
        return (
          <div className="space-y-4">
            {/* Header Section */}
            <div className="flex items-center space-x-4">
              {/* Staff Photo - Default */}
              <div className="relative flex-shrink-0">
                <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-100 border-2 border-white shadow-sm">
                  {!imageError && formattedStaffInfo.photoUrl ? (
                    <img
                      src={formattedStaffInfo.photoUrl}
                      alt={`${formattedStaffInfo.displayName} photo`}
                      className={clsx(
                        'w-full h-full object-cover',
                        imageLoading && 'opacity-0'
                      )}
                      onLoad={handleImageLoad}
                      onError={handleImageError}
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-200">
                      <StaffIcon className="w-8 h-8 text-gray-400" />
                    </div>
                  )}
                </div>
                
                {/* Sync Status Indicator */}
                {syncStatusInfo && (
                  <div 
                    className={clsx(
                      'absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white text-sm flex items-center justify-center',
                      syncStatusInfo.class
                    )}
                    title={syncStatusInfo.label}
                  >
                    {syncStatusInfo.icon}
                  </div>
                )}
              </div>

              {/* Basic Info - Default */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-semibold text-gray-900 truncate">
                      {formattedStaffInfo.displayName}
                    </h3>
                    <p className="text-sm text-gray-600 truncate">
                      {formattedStaffInfo.formattedJobTitle}
                    </p>
                    {showDepartment && (
                      <div className="flex items-center text-sm text-gray-500 mt-1">
                        <LocationIcon className="w-4 h-4 mr-1 flex-shrink-0" />
                        <span className="truncate">{formattedStaffInfo.formattedDepartment}</span>
                      </div>
                    )}
                  </div>
                  
                  {/* Status Badge - Default */}
                  <div className={clsx(
                    'ml-4 flex-shrink-0 px-2 py-1 rounded-full text-sm font-medium',
                    getStaffStatusColor(formattedStaffInfo.status)
                  )}>
                    {formatEnumValue(formattedStaffInfo.status)}
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Information - Default */}
            {showContactInfo && (formattedStaffInfo.formattedPhone || formattedStaffInfo.email) && (
              <div className="border-t pt-3">
                <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                  {formattedStaffInfo.formattedPhone && (
                    <a 
                      href={`tel:${staff.contactInfo?.primaryPhone}`}
                      className="hover:text-blue-600 transition-colors"
                    >
                      {formattedStaffInfo.formattedPhone}
                    </a>
                  )}
                  {formattedStaffInfo.email && (
                    <a 
                      href={`mailto:${formattedStaffInfo.email}`}
                      className="hover:text-blue-600 transition-colors truncate"
                    >
                      {formattedStaffInfo.email}
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        );
    }
  };

  // Render action buttons
  const renderActions = () => {
    if (!showActions || availableActions.length === 0) {
      return null;
    }

    return (
      <div className="border-t pt-4">
        <div className={clsx(
          'flex gap-2',
          variant === 'compact' ? 'justify-end' : 'justify-start flex-wrap'
        )}>
          {availableActions.map((action) => (
            <Button
              key={action.id}
              variant="ghost"
              size={variant === 'compact' ? 'xs' : 'sm'}
              onClick={() => action.onClick(staff)}
              permission={action.permission}
              educationalContext={{
                resource: 'staff',
                resourceId: staff.staffId,
                operation: action.id,
                complianceRequired: true,
                auditTrail: true
              }}
              className={clsx(
                'flex items-center',
                variant === 'compact' && 'min-w-0'
              )}
              aria-label={`${action.label} for ${formattedStaffInfo.displayName}`}
            >
              <action.icon className={clsx(
                'flex-shrink-0',
                variant === 'compact' ? 'w-3 h-3' : 'w-4 h-4 mr-1'
              )} />
              {variant !== 'compact' && (
                <span className="hidden sm:inline">{action.label}</span>
              )}
            </Button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <Card
      variant="outlined"
      className={cardClasses}
      testId={testId}
      educationalContext={{ 
        contentType: 'staff',
        resourceId: staff.staffId,
        department: staff.employmentInfo?.department
      }}
      syncStatus={formattedStaffInfo.syncStatus}
      isInteractive={!!onViewProfile}
      onClick={onViewProfile ? () => onViewProfile(staff) : undefined}
      role="article"
      aria-label={`Staff card for ${formattedStaffInfo.displayName}`}
    >
      <div className={clsx(
        'p-4',
        variant === 'compact' && 'p-3',
        variant === 'detailed' && 'p-6'
      )}>
        {renderCardContent()}
        {renderActions()}
      </div>
    </Card>
  );
});

// Set display name for debugging and development tools
StaffCard.displayName = 'StaffCard';

// =============================================================================
// EXPORTS
// =============================================================================

export type { StaffCardProps, StaffCardVariant, StaffCardAction };
export { STAFF_CARD_VARIANTS, STAFF_CARD_ACTIONS };
export default StaffCard;