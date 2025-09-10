/**
 * Comprehensive staff directory component for the School Management System PWA providing 
 * educational personnel browsing, search, and contact functionality. Features role-based 
 * access control (RBAC), offline-first operation with IndexedDB integration, FERPA-compliant 
 * staff data display, and responsive design optimized for mobile-first educational environments.
 * 
 * Supports directory grid/list views, advanced filtering, real-time search, and seamless 
 * navigation to individual staff profiles with professional photo display and contact 
 * information management.
 * 
 * @fileoverview Staff Directory Component for Educational Personnel Management
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, Educational Data Privacy Standards
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom'; // react-router-dom ^6.8.0
import styled from 'styled-components'; // styled-components ^5.3.0

// Internal imports for staff data management and operations
import { 
  Staff, 
  StaffFilter, 
  StaffStatus, 
  Department, 
  StaffPersonalInfo,
  EmploymentInfo,
  StaffContactInfo
} from '../../types/staff';
import { UserRole } from '../../types/auth';
import { staffService } from '../../services/database/staffService';

// Authentication and permission management hooks
import { useAuth } from '../../hooks/useAuth';
import { usePermissions } from '../../hooks/usePermissions';

// Utility hooks for performance and state management
import { useDebounce } from '../../hooks/useDebounce';
import { useLocalStorage } from '../../hooks/useLocalStorage';

// UI Components for staff display and interaction
import { StaffCard } from '../common/Cards/StaffCard';
import { DataTable } from '../common/Tables/DataTable';
import { FilterBar } from '../common/Tables/FilterBar';
import { LoadingSpinner } from '../common/Loading/LoadingSpinner';
import { OfflineIndicator } from '../common/Notifications/OfflineIndicator';

// Constants for routing and permissions
import { STAFF_ROUTES } from '../../constants/routes';
import { EDUCATIONAL_RESOURCES } from '../../constants/permissions';

// Global constants for directory configuration
const DEFAULT_ITEMS_PER_PAGE = 24;
const SEARCH_DEBOUNCE_MS = 300;
const DIRECTORY_VIEW_GRID = 'grid';
const DIRECTORY_VIEW_LIST = 'list';
const DIRECTORY_VIEW_TABLE = 'table';

/**
 * Directory view mode enumeration for different display layouts and user preferences
 */
export enum DirectoryViewMode {
  GRID = 'grid',
  LIST = 'list',
  TABLE = 'table'
}

/**
 * Props interface for StaffDirectory component configuration and behavior customization
 */
export interface StaffDirectoryProps {
  /** Optional initial filters to apply to the directory */
  initialFilters?: Partial<StaffFilter>;
  /** Default view mode for the directory display */
  defaultViewMode?: DirectoryViewMode;
  /** Whether to show the filter controls */
  showFilters?: boolean;
  /** Enable compact mode for limited screen space */
  compactMode?: boolean;
  /** Callback function when a staff member is selected */
  onStaffSelect?: (staff: Staff) => void;
}

/**
 * Internal state interface for StaffDirectory component managing data, filters, and UI state
 */
export interface StaffDirectoryState {
  /** Complete list of staff members */
  staffList: Staff[];
  /** Filtered and searched staff results */
  filteredStaff: Staff[];
  /** Current search term */
  searchTerm: string;
  /** Active filter criteria */
  activeFilters: StaffFilter;
  /** Current view mode */
  viewMode: DirectoryViewMode;
  /** Loading state indicator */
  isLoading: boolean;
  /** Error message if any */
  error: string | null;
  /** Current page number for pagination */
  currentPage: number;
  /** Total count of staff members */
  totalCount: number;
}

// Styled components for responsive and accessible design
const DirectoryContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 1rem;
  background-color: var(--color-background);
  
  @media (max-width: 768px) {
    padding: 0.75rem;
  }
`;

const DirectoryHeader = styled.div`
  display: flex;
  justify-content: between;
  align-items: center;
  margin-bottom: 1.5rem;
  gap: 1rem;
  flex-wrap: wrap;
  
  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
    gap: 0.75rem;
  }
`;

const DirectoryTitle = styled.h1`
  font-size: 2rem;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0;
  
  @media (max-width: 768px) {
    font-size: 1.75rem;
  }
`;

const ViewModeSelector = styled.div`
  display: flex;
  gap: 0.5rem;
  background-color: var(--color-surface);
  padding: 0.25rem;
  border-radius: 0.5rem;
  border: 1px solid var(--color-border);
`;

const ViewModeButton = styled.button<{ active: boolean }>`
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 0.375rem;
  background-color: ${props => props.active ? 'var(--color-primary)' : 'transparent'};
  color: ${props => props.active ? 'var(--color-primary-foreground)' : 'var(--color-text-secondary)'};
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 0.875rem;
  font-weight: 500;
  
  &:hover {
    background-color: ${props => props.active ? 'var(--color-primary-hover)' : 'var(--color-muted)'};
  }
  
  &:focus {
    outline: 2px solid var(--color-focus-ring);
    outline-offset: 2px;
  }
`;

const DirectoryContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  overflow: hidden;
`;

const GridContainer = styled.div<{ compactMode: boolean }>`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(${props => props.compactMode ? '280px' : '320px'}, 1fr));
  gap: ${props => props.compactMode ? '1rem' : '1.5rem'};
  padding: 1rem 0;
  overflow-y: auto;
  
  @media (max-width: 768px) {
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 1rem;
  }
`;

const ListContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem 0;
  overflow-y: auto;
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 3rem 1rem;
  text-align: center;
  color: var(--color-text-secondary);
  
  h3 {
    font-size: 1.25rem;
    font-weight: 600;
    margin-bottom: 0.5rem;
    color: var(--color-text-primary);
  }
  
  p {
    font-size: 0.875rem;
    max-width: 400px;
    line-height: 1.5;
  }
`;

const ErrorContainer = styled.div`
  padding: 1rem;
  background-color: var(--color-destructive-background);
  border: 1px solid var(--color-destructive);
  border-radius: 0.5rem;
  color: var(--color-destructive-foreground);
  margin-bottom: 1rem;
  
  h4 {
    font-weight: 600;
    margin-bottom: 0.5rem;
  }
  
  p {
    font-size: 0.875rem;
    margin: 0;
  }
`;

/**
 * Main staff directory React component providing comprehensive personnel browsing with search, 
 * filtering, and role-based access control. Features offline-first operation, responsive design, 
 * and FERPA-compliant staff data display for educational environments.
 */
const StaffDirectory: React.FC<StaffDirectoryProps> = ({
  initialFilters = {},
  defaultViewMode = DirectoryViewMode.GRID,
  showFilters = true,
  compactMode = false,
  onStaffSelect
}) => {
  const navigate = useNavigate();
  
  // Authentication and permission hooks for RBAC
  const { user, hasRole, hasPermission } = useAuth();
  const { checkPermission } = usePermissions();
  
  // Local storage for user preferences persistence
  const [viewMode, setViewMode] = useLocalStorage<DirectoryViewMode>('staff-directory-view', defaultViewMode);
  const [savedFilters, setSavedFilters] = useLocalStorage<Partial<StaffFilter>>('staff-directory-filters', initialFilters);
  
  // Component state management
  const [state, setState] = useState<StaffDirectoryState>({
    staffList: [],
    filteredStaff: [],
    searchTerm: '',
    activeFilters: {
      role: [],
      department: [],
      status: [StaffStatus.ACTIVE],
      searchText: '',
      ...savedFilters
    },
    viewMode: viewMode,
    isLoading: true,
    error: null,
    currentPage: 1,
    totalCount: 0
  });
  
  // Debounced search term for performance optimization
  const debouncedSearchTerm = useDebounce(state.searchTerm, SEARCH_DEBOUNCE_MS);
  
  // Check if user has permission to view staff directory
  const canViewStaffDirectory = useMemo(() => {
    return checkPermission(EDUCATIONAL_RESOURCES.STAFF, 'read');
  }, [checkPermission]);
  
  // Check if user can view full staff profiles
  const canViewFullProfiles = useMemo(() => {
    return hasRole([UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL]);
  }, [hasRole]);
  
  /**
   * Staff data loading function with offline-first capabilities, error handling, and role-based 
   * access control. Integrates with IndexedDB for seamless offline operation and background synchronization.
   */
  const loadStaffData = useCallback(async (forceRefresh: boolean = false): Promise<void> => {
    if (!canViewStaffDirectory) {
      setState(prev => ({
        ...prev,
        error: 'Insufficient permissions to view staff directory',
        isLoading: false
      }));
      return;
    }
    
    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));
      
      // Check network connectivity and determine data source priority
      const isOnline = navigator.onLine;
      
      // Load staff data using staffService with offline IndexedDB fallback
      const staffData = await staffService.getAllStaff({
        includeInactive: hasRole([UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL]),
        schoolId: user?.schoolId,
        forceRefresh: forceRefresh && isOnline
      });
      
      // Apply role-based filtering based on current user permissions
      const filteredStaffData = staffData.filter(staff => validateStaffAccess(staff, 'view'));
      
      setState(prev => ({
        ...prev,
        staffList: filteredStaffData,
        totalCount: filteredStaffData.length,
        isLoading: false
      }));
      
    } catch (error) {
      console.error('Error loading staff data:', error);
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to load staff data',
        isLoading: false
      }));
    }
  }, [canViewStaffDirectory, hasRole, user]);
  
  /**
   * Staff data access validation function implementing FERPA compliance, role-based permissions, 
   * and educational access control for staff directory visibility and interaction.
   */
  const validateStaffAccess = useCallback((staff: Staff, action: string): boolean => {
    // Check user authentication status and role permissions
    if (!user) return false;
    
    // Apply role-based access control for staff data visibility
    if (hasRole([UserRole.DISTRICT_ADMIN])) {
      return true; // District admin has full access
    }
    
    if (hasRole([UserRole.PRINCIPAL])) {
      // Principal can access school staff only
      return staff.employmentInfo?.schoolId === user.schoolId;
    }
    
    if (hasRole([UserRole.TEACHER, UserRole.SUPPLY_OFFICER])) {
      // Teachers and supply officers can view basic staff info from same school
      return staff.employmentInfo?.schoolId === user.schoolId && action === 'view';
    }
    
    return false;
  }, [user, hasRole]);
  
  /**
   * Debounced search handler for staff directory with IndexedDB integration and real-time filtering. 
   * Provides immediate feedback while optimizing performance for offline-first operation.
   */
  const handleSearch = useCallback(async (searchTerm: string): Promise<void> => {
    try {
      // Validate search term input and sanitize for security
      const sanitizedSearchTerm = searchTerm.trim().toLowerCase();
      
      if (!sanitizedSearchTerm) {
        // Reset to full list if search is cleared
        setState(prev => ({ ...prev, filteredStaff: prev.staffList }));
        return;
      }
      
      // Execute search using staffService with offline IndexedDB fallback
      const searchResults = await staffService.searchStaff(sanitizedSearchTerm, {
        includeFields: ['firstName', 'lastName', 'email', 'department', 'role'],
        schoolId: user?.schoolId
      });
      
      // Filter results based on current user's access permissions
      const accessibleResults = searchResults.filter(staff => validateStaffAccess(staff, 'view'));
      
      // Apply FERPA compliance filtering for staff data visibility
      const complianceFilteredResults = accessibleResults.map(staff => {
        if (!canViewFullProfiles) {
          // Mask sensitive information for users without full profile access
          return {
            ...staff,
            personalInfo: {
              ...staff.personalInfo,
              phone: staff.personalInfo?.phone ? '***-***-****' : undefined,
              emergencyContact: undefined
            } as StaffPersonalInfo
          };
        }
        return staff;
      });
      
      setState(prev => ({
        ...prev,
        filteredStaff: complianceFilteredResults,
        currentPage: 1
      }));
      
    } catch (error) {
      console.error('Error during staff search:', error);
      setState(prev => ({
        ...prev,
        error: 'Search operation failed. Please try again.'
      }));
    }
  }, [user, validateStaffAccess, canViewFullProfiles]);
  
  /**
   * Filter change handler for staff directory supporting multi-criteria filtering by role, department, 
   * status, and custom educational parameters with local storage persistence.
   */
  const handleFilterChange = useCallback(async (filterUpdates: Partial<StaffFilter>): Promise<void> => {
    try {
      // Validate filter update parameters and merge with existing filters
      const updatedFilters = {
        ...state.activeFilters,
        ...filterUpdates
      };
      
      // Apply role-based filter restrictions based on user permissions
      if (!hasRole([UserRole.DISTRICT_ADMIN, UserRole.PRINCIPAL])) {
        // Restrict certain filter options for non-administrative users
        if (updatedFilters.status?.includes(StaffStatus.ON_LEAVE)) {
          updatedFilters.status = updatedFilters.status.filter(status => status !== StaffStatus.ON_LEAVE);
        }
      }
      
      // Persist filter preferences to local storage for user experience
      setSavedFilters(updatedFilters);
      
      // Trigger staff data filtering using staffService filter methods
      const filteredResults = await staffService.filterStaff(updatedFilters, {
        schoolId: user?.schoolId
      });
      
      // Apply educational context constraints and access control
      const accessibleResults = filteredResults.filter(staff => validateStaffAccess(staff, 'view'));
      
      setState(prev => ({
        ...prev,
        activeFilters: updatedFilters,
        filteredStaff: accessibleResults,
        currentPage: 1
      }));
      
    } catch (error) {
      console.error('Error applying filters:', error);
      setState(prev => ({
        ...prev,
        error: 'Filter operation failed. Please try again.'
      }));
    }
  }, [state.activeFilters, hasRole, setSavedFilters, user, validateStaffAccess]);
  
  /**
   * View mode toggle handler for switching between grid, list, and table display modes with responsive 
   * breakpoint handling and user preference persistence.
   */
  const handleViewModeChange = useCallback((newViewMode: DirectoryViewMode): void => {
    // Validate view mode parameter against supported display options
    if (!Object.values(DirectoryViewMode).includes(newViewMode)) {
      console.warn('Invalid view mode provided:', newViewMode);
      return;
    }
    
    // Check device capabilities and responsive breakpoints for view mode
    const isMobile = window.innerWidth < 768;
    if (isMobile && newViewMode === DirectoryViewMode.TABLE) {
      // Table view not optimal for mobile, switch to list
      newViewMode = DirectoryViewMode.LIST;
    }
    
    // Update component state with new view mode selection
    setState(prev => ({ ...prev, viewMode: newViewMode }));
    
    // Persist view mode preference to local storage
    setViewMode(newViewMode);
  }, [setViewMode]);
  
  /**
   * Staff selection handler for navigation to individual staff profiles with permission validation 
   * and audit logging for educational compliance and FERPA requirements.
   */
  const handleStaffSelect = useCallback((staff: Staff): void => {
    // Validate user permissions for accessing selected staff profile
    if (!validateStaffAccess(staff, 'view')) {
      setState(prev => ({
        ...prev,
        error: 'Insufficient permissions to view this staff member\'s profile'
      }));
      return;
    }
    
    // Check FERPA compliance requirements for staff data access
    if (staff.personalInfo && !canViewFullProfiles) {
      // Log access attempt for audit trail
      console.info('Limited staff profile access:', {
        staffId: staff.staffId,
        userId: user?.id,
        timestamp: new Date().toISOString()
      });
    }
    
    // Call custom selection handler if provided
    if (onStaffSelect) {
      onStaffSelect(staff);
      return;
    }
    
    // Generate staff profile route with proper parameter encoding
    const profileRoute = STAFF_ROUTES.STAFF_PROFILE.replace(':id', staff.staffId);
    
    // Navigate to staff profile using React Router navigation
    navigate(profileRoute);
  }, [validateStaffAccess, canViewFullProfiles, user, onStaffSelect, navigate]);
  
  // Effect for initial data loading
  useEffect(() => {
    loadStaffData();
  }, [loadStaffData]);
  
  // Effect for search handling with debouncing
  useEffect(() => {
    if (debouncedSearchTerm !== state.searchTerm) {
      setState(prev => ({ ...prev, searchTerm: debouncedSearchTerm }));
      handleSearch(debouncedSearchTerm);
    }
  }, [debouncedSearchTerm, handleSearch]);
  
  // Effect for initial filtering
  useEffect(() => {
    if (state.staffList.length > 0 && state.filteredStaff.length === 0) {
      handleFilterChange({});
    }
  }, [state.staffList, state.filteredStaff.length, handleFilterChange]);
  
  // Table columns configuration for DataTable component
  const tableColumns = useMemo(() => [
    {
      key: 'personalInfo.firstName',
      header: 'Name',
      sortable: true,
      render: (staff: Staff) => (
        <div className="flex items-center space-x-2">
          {staff.personalInfo?.profilePhoto && (
            <img 
              src={staff.personalInfo.profilePhoto} 
              alt={`${staff.personalInfo?.firstName} ${staff.personalInfo?.lastName}`}
              className="w-8 h-8 rounded-full object-cover"
            />
          )}
          <span className="font-medium">
            {staff.personalInfo?.firstName} {staff.personalInfo?.lastName}
          </span>
        </div>
      )
    },
    {
      key: 'employmentInfo.role',
      header: 'Role',
      sortable: true,
      render: (staff: Staff) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
          {staff.employmentInfo?.role || 'N/A'}
        </span>
      )
    },
    {
      key: 'employmentInfo.department',
      header: 'Department',
      sortable: true
    },
    {
      key: 'contactInfo.email',
      header: 'Email',
      sortable: true,
      render: (staff: Staff) => canViewFullProfiles ? staff.contactInfo?.email : '***@***.***'
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (staff: Staff) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          staff.status === StaffStatus.ACTIVE 
            ? 'bg-green-100 text-green-800' 
            : 'bg-yellow-100 text-yellow-800'
        }`}>
          {staff.status}
        </span>
      )
    }
  ], [canViewFullProfiles]);
  
  // Filter configuration for FilterBar component
  const filterConfig = useMemo(() => [
    {
      key: 'searchText',
      type: 'search',
      placeholder: 'Search staff by name, email, or department...',
      value: state.activeFilters.searchText || '',
      onChange: (value: string) => {
        setState(prev => ({ ...prev, searchTerm: value }));
        handleFilterChange({ searchText: value });
      }
    },
    {
      key: 'role',
      type: 'multiselect',
      label: 'Role',
      options: Object.values(UserRole).map(role => ({ value: role, label: role })),
      value: state.activeFilters.role || [],
      onChange: (value: UserRole[]) => handleFilterChange({ role: value })
    },
    {
      key: 'department',
      type: 'multiselect',
      label: 'Department',
      options: Object.values(Department).map(dept => ({ value: dept, label: dept })),
      value: state.activeFilters.department || [],
      onChange: (value: Department[]) => handleFilterChange({ department: value })
    },
    {
      key: 'status',
      type: 'multiselect',
      label: 'Status',
      options: Object.values(StaffStatus).map(status => ({ value: status, label: status })),
      value: state.activeFilters.status || [],
      onChange: (value: StaffStatus[]) => handleFilterChange({ status: value })
    }
  ], [state.activeFilters, handleFilterChange]);
  
  // Show permission error if user cannot access staff directory
  if (!canViewStaffDirectory) {
    return (
      <DirectoryContainer>
        <ErrorContainer>
          <h4>Access Denied</h4>
          <p>You do not have permission to view the staff directory. Please contact your administrator.</p>
        </ErrorContainer>
      </DirectoryContainer>
    );
  }
  
  return (
    <DirectoryContainer>
      <OfflineIndicator />
      
      <DirectoryHeader>
        <DirectoryTitle>Staff Directory</DirectoryTitle>
        
        <ViewModeSelector>
          <ViewModeButton
            active={state.viewMode === DirectoryViewMode.GRID}
            onClick={() => handleViewModeChange(DirectoryViewMode.GRID)}
            aria-label="Grid view"
          >
            Grid
          </ViewModeButton>
          <ViewModeButton
            active={state.viewMode === DirectoryViewMode.LIST}
            onClick={() => handleViewModeChange(DirectoryViewMode.LIST)}
            aria-label="List view"
          >
            List
          </ViewModeButton>
          <ViewModeButton
            active={state.viewMode === DirectoryViewMode.TABLE}
            onClick={() => handleViewModeChange(DirectoryViewMode.TABLE)}
            aria-label="Table view"
          >
            Table
          </ViewModeButton>
        </ViewModeSelector>
      </DirectoryHeader>
      
      {showFilters && (
        <FilterBar
          filters={filterConfig}
          onFiltersChange={(filters) => handleFilterChange(filters as Partial<StaffFilter>)}
          onClearFilters={() => handleFilterChange({
            role: [],
            department: [],
            status: [StaffStatus.ACTIVE],
            searchText: ''
          })}
        />
      )}
      
      {state.error && (
        <ErrorContainer>
          <h4>Error</h4>
          <p>{state.error}</p>
        </ErrorContainer>
      )}
      
      <DirectoryContent>
        {state.isLoading ? (
          <LoadingSpinner size="large" message="Loading staff directory..." />
        ) : state.filteredStaff.length === 0 ? (
          <EmptyState>
            <h3>No Staff Found</h3>
            <p>
              {state.searchTerm || Object.values(state.activeFilters).some(filter => 
                Array.isArray(filter) ? filter.length > 0 : Boolean(filter)
              ) 
                ? 'No staff members match your current search and filter criteria. Try adjusting your filters or search terms.'
                : 'No staff members are currently available in the directory.'
              }
            </p>
          </EmptyState>
        ) : (
          <>
            {state.viewMode === DirectoryViewMode.GRID && (
              <GridContainer compactMode={compactMode}>
                {state.filteredStaff.map((staff) => (
                  <StaffCard
                    key={staff.staffId}
                    staff={staff}
                    onClick={() => handleStaffSelect(staff)}
                    showFullDetails={canViewFullProfiles}
                    compactMode={compactMode}
                  />
                ))}
              </GridContainer>
            )}
            
            {state.viewMode === DirectoryViewMode.LIST && (
              <ListContainer>
                {state.filteredStaff.map((staff) => (
                  <StaffCard
                    key={staff.staffId}
                    staff={staff}
                    onClick={() => handleStaffSelect(staff)}
                    showFullDetails={canViewFullProfiles}
                    variant="list"
                  />
                ))}
              </ListContainer>
            )}
            
            {state.viewMode === DirectoryViewMode.TABLE && (
              <DataTable
                data={state.filteredStaff}
                columns={tableColumns}
                onRowClick={handleStaffSelect}
                sortable
                pagination={{
                  currentPage: state.currentPage,
                  itemsPerPage: DEFAULT_ITEMS_PER_PAGE,
                  totalItems: state.filteredStaff.length,
                  onPageChange: (page: number) => setState(prev => ({ ...prev, currentPage: page }))
                }}
                loading={state.isLoading}
                emptyMessage="No staff members found"
              />
            )}
          </>
        )}
      </DirectoryContent>
    </DirectoryContainer>
  );
};

export default StaffDirectory;
export type { StaffDirectoryProps, StaffDirectoryState };