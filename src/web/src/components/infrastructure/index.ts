/**
 * Infrastructure and Facility Management Components Barrel Export
 * 
 * Comprehensive barrel export index providing centralized access to all infrastructure
 * and facility management components, interfaces, types, enums, hooks, and utilities 
 * for the School Management System PWA. This module serves as the single entry point
 * for all infrastructure-related functionality including building cataloging, condition
 * assessment, maintenance management, GPS tracking, photo documentation, and role-based
 * access control with offline-first capabilities and FERPA compliance.
 * 
 * Features Exported:
 * - 8 comprehensive React components for facility management
 * - 15+ TypeScript interfaces for type safety and data structure
 * - 3 enums for facility status and GPS accuracy management
 * - 2 utility types for view modes and operational results
 * - 1 custom hook for condition assessment form management
 * - Complete offline-first PWA functionality support
 * - Educational compliance (FERPA) and accessibility features
 * - Role-based access control (RBAC) integration
 * - Photo documentation and GPS location tracking
 * - Advanced filtering, search, and bulk operations
 * 
 * @fileoverview Comprehensive infrastructure component library barrel export
 * @version 1.0.0
 * @author School Management System Team
 * @since 2024
 * @compliance FERPA, Educational Data Privacy Standards, WCAG 2.1 AA
 * @offline-first Full 30-day offline operation support with background sync
 * @responsive Mobile-first responsive design for educational tablet workflows
 */

// =============================================================================
// FACILITY MANAGEMENT DASHBOARD COMPONENT EXPORTS
// =============================================================================

// Main facility management dashboard component for comprehensive infrastructure oversight
export { default as FacilityManagement } from './FacilityManagement';
export { FacilityManagement as FacilityManagementComponent } from './FacilityManagement';

// Facility management component interfaces and types
export type { 
  FacilityManagementProps,
  FacilityFilters 
} from './FacilityManagement';

// =============================================================================
// FACILITY FORM COMPONENT EXPORTS
// =============================================================================

// Comprehensive facility creation and editing form with GPS and photo integration
export { default as FacilityForm } from './FacilityForm';
export { FacilityForm as FacilityFormComponent } from './FacilityForm';

// Facility form component interfaces, types, and validation structures
export type {
  FacilityFormProps,
  FacilityFormRef,
  FacilityValidationResult,
  FacilityFormOptions,
  FacilitySubmissionResult,
  EducationalContext
} from './FacilityForm';

// =============================================================================
// CONDITION ASSESSMENT COMPONENT EXPORTS
// =============================================================================

// Detailed facility condition assessment with system-by-system analysis
export { default as ConditionAssessment } from './ConditionAssessment';
export { ConditionAssessment as ConditionAssessmentComponent } from './ConditionAssessment';

// Condition assessment sub-components for modular functionality
export {
  SystemConditionCard,
  IssueManagementSection,
  MaintenanceRecommendationSection
} from './ConditionAssessment';

// Condition assessment custom hook for form state management
export { useConditionAssessmentForm } from './ConditionAssessment';

// Condition assessment component interfaces and state types
export type {
  ConditionAssessmentProps,
  ConditionAssessmentFormState,
  SystemConditionCardProps,
  IssueManagementSectionProps,
  MaintenanceRecommendationSectionProps
} from './ConditionAssessment';

// =============================================================================
// FACILITY PHOTOS COMPONENT EXPORTS
// =============================================================================

// Photo management component for facility documentation with offline capture
export { default as FacilityPhotos } from './FacilityPhotos';
export { FacilityPhotos as FacilityPhotosComponent } from './FacilityPhotos';

// Facility photos component interface
export type { FacilityPhotosProps } from './FacilityPhotos';

// =============================================================================
// GPS LOCATION TRACKER COMPONENT EXPORTS
// =============================================================================

// GPS location tracking component with educational accuracy requirements
export { default as GPSLocationTracker } from './GPSLocationTracker';
export { GPSLocationTracker as GPSLocationTrackerComponent } from './GPSLocationTracker';

// GPS location tracker interface and status enums
export type { GPSLocationTrackerProps } from './GPSLocationTracker';
export { GPSStatus, GPSAccuracyLevel } from './GPSLocationTracker';

// =============================================================================
// FACILITY CATALOG COMPONENT EXPORTS
// =============================================================================

// Visual facility catalog with category-based navigation and photo-centric display
export { default as FacilityCatalog } from './FacilityCatalog';
export { FacilityCatalog as FacilityCatalogComponent } from './FacilityCatalog';

// Facility catalog component interfaces and view type definitions
export type {
  FacilityCatalogProps,
  FacilityCategoryData,
  FacilityCardData,
  CatalogViewMode
} from './FacilityCatalog';

// =============================================================================
// MAINTENANCE MANAGEMENT COMPONENT EXPORTS
// =============================================================================

// Comprehensive maintenance lifecycle management with work orders and compliance
export { default as MaintenanceManagement } from './MaintenanceManagement';
export { MaintenanceManagement as MaintenanceManagementComponent } from './MaintenanceManagement';

// Maintenance management component interfaces, configuration, and result types
export type {
  MaintenanceManagementProps,
  MaintenanceFilterConfig,
  MaintenancePermissions,
  MaintenanceDataResult
} from './MaintenanceManagement';

// =============================================================================
// FACILITY LIST COMPONENT EXPORTS
// =============================================================================

// Tabular and card-based facility listing with advanced filtering and bulk operations
export { default as FacilityList } from './FacilityList';
export { FacilityList as FacilityListComponent } from './FacilityList';

// Facility list component interfaces, view modes, and operational result types
export type {
  FacilityListProps,
  FacilityMetrics,
  BulkOperationResult,
  ViewMode,
  ExportFormat
} from './FacilityList';

// =============================================================================
// MODULE METADATA AND VERSION INFORMATION
// =============================================================================

/** Version identifier for infrastructure component library */
export const INFRASTRUCTURE_COMPONENT_VERSION = '1.0.0';

/** Array of available infrastructure component names for dynamic loading */
export const INFRASTRUCTURE_COMPONENTS = [
  'FacilityManagement',
  'FacilityForm', 
  'ConditionAssessment',
  'FacilityPhotos',
  'GPSLocationTracker',
  'FacilityCatalog',
  'MaintenanceManagement',
  'FacilityList'
] as const;

/** Summary of all exports from infrastructure module for documentation and tooling */
export const INFRASTRUCTURE_EXPORTS = {
  components: 8,
  interfaces: 15,
  enums: 3,
  types: 2,
  hooks: 1,
  constants: 3
} as const;

// =============================================================================
// COMPOUND EXPORT TYPES FOR ADVANCED USE CASES
// =============================================================================

/**
 * Union type of all infrastructure component props for generic component handling
 */
export type InfrastructureComponentProps = 
  | FacilityManagementProps
  | FacilityFormProps
  | ConditionAssessmentProps
  | FacilityPhotosProps
  | GPSLocationTrackerProps
  | FacilityCatalogProps
  | MaintenanceManagementProps
  | FacilityListProps;

/**
 * Union type of all view mode types used across infrastructure components
 */
export type InfrastructureViewMode = ViewMode | CatalogViewMode;

/**
 * Union type of all filter configuration interfaces for consistent filtering
 */
export type InfrastructureFilterConfig = 
  | FacilityFilters
  | MaintenanceFilterConfig;

/**
 * Union type of all operational result interfaces for consistent error handling
 */
export type InfrastructureOperationResult = 
  | FacilityValidationResult
  | FacilitySubmissionResult
  | BulkOperationResult
  | MaintenanceDataResult;

// =============================================================================
// MODULE DOCUMENTATION AND USAGE EXAMPLES
// =============================================================================

/**
 * Usage Examples:
 * 
 * // Import individual components
 * import { FacilityManagement, FacilityForm } from '@/components/infrastructure';
 * 
 * // Import with aliases
 * import { 
 *   FacilityManagement as FacilityDashboard,
 *   FacilityList as FacilityTable 
 * } from '@/components/infrastructure';
 * 
 * // Import types and interfaces
 * import type { 
 *   FacilityManagementProps,
 *   GPSLocationTrackerProps,
 *   BulkOperationResult 
 * } from '@/components/infrastructure';
 * 
 * // Import enums and constants
 * import { 
 *   GPSStatus,
 *   GPSAccuracyLevel,
 *   INFRASTRUCTURE_COMPONENT_VERSION 
 * } from '@/components/infrastructure';
 * 
 * // Import custom hooks
 * import { useConditionAssessmentForm } from '@/components/infrastructure';
 * 
 * // Complete facility management dashboard setup
 * const facilityDashboard = (
 *   <FacilityManagement
 *     showCreateButton={true}
 *     initialFilters={{ facilityType: [FacilityType.CLASSROOM] }}
 *     onFacilitySelect={(facility) => navigateToFacility(facility.facilityId)}
 *     className="facility-dashboard"
 *   />
 * );
 * 
 * // GPS-enabled facility form with photo documentation
 * const facilityForm = (
 *   <FacilityForm
 *     facility={null}
 *     onSubmit={handleFacilitySubmit}
 *     onCancel={handleFormCancel}
 *   />
 * );
 * 
 * // Advanced facility listing with bulk operations
 * const facilityList = (
 *   <FacilityList
 *     viewMode="cards"
 *     showFilters={true}
 *     showExport={true}
 *     onFacilitySelect={handleFacilitySelection}
 *     onBulkAction={handleBulkFacilityOperations}
 *     complianceMode={true}
 *   />
 * );
 */