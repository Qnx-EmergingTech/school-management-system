# =============================================================================
# School Management System Progressive Web Application Infrastructure Variables
# =============================================================================
# Comprehensive Terraform variable definitions for AWS Amplify deployment
# supporting educational multi-tenant architecture, FERPA/COPPA compliance,
# offline-first PWA capabilities, cost optimization, and scalable infrastructure
# =============================================================================

# =============================================================================
# BASIC CONFIGURATION VARIABLES
# =============================================================================

variable "app_name" {
  type        = string
  default     = "school-management-system"
  description = "Name of the School Management System application used for resource naming and identification across AWS services and educational infrastructure components"

  validation {
    condition     = can(regex("^[a-z0-9-]+$", var.app_name))
    error_message = "App name must contain only lowercase letters, numbers, and hyphens."
  }

  validation {
    condition     = length(var.app_name) >= 3 && length(var.app_name) <= 50
    error_message = "App name must be between 3 and 50 characters long."
  }
}

variable "environment" {
  type        = string
  default     = "production"
  description = "Deployment environment (development, staging, production) for educational infrastructure lifecycle management and resource allocation optimization"

  validation {
    condition     = contains(["development", "staging", "production"], var.environment)
    error_message = "Environment must be one of: development, staging, production."
  }
}

variable "aws_region" {
  type        = string
  default     = "us-east-1"
  description = "Primary AWS region for educational infrastructure deployment with global edge distribution via CloudFront CDN for optimal performance across diverse geographic locations"

  validation {
    condition     = can(regex("^[a-z0-9-]+$", var.aws_region))
    error_message = "AWS region must be a valid region identifier."
  }
}

variable "app_version" {
  type        = string
  default     = "1.0.0"
  description = "Application version for PWA deployment tracking and rollback capabilities, supporting semantic versioning for educational software lifecycle management"

  validation {
    condition     = can(regex("^\\d+\\.\\d+\\.\\d+(-[a-zA-Z0-9]+)?$", var.app_version))
    error_message = "App version must follow semantic versioning format (e.g., 1.0.0 or 1.0.0-beta)."
  }
}

# =============================================================================
# EDUCATIONAL CONFIGURATION VARIABLES
# =============================================================================

variable "school_size_tier" {
  type        = string
  default     = "medium"
  description = "Educational institution size tier for capacity planning and cost optimization (small: 100-300 students, medium: 300-800 students, large: 800-2000 students, district: 2000+ students)"

  validation {
    condition     = contains(["small", "medium", "large", "district"], var.school_size_tier)
    error_message = "School size tier must be one of: small, medium, large, district."
  }
}

variable "student_capacity" {
  type        = number
  default     = 800
  description = "Maximum number of students the system should support for resource allocation, performance optimization, and infrastructure scaling based on educational institution requirements"

  validation {
    condition     = var.student_capacity >= 50 && var.student_capacity <= 10000
    error_message = "Student capacity must be between 50 and 10,000 students."
  }
}

variable "supported_grade_levels" {
  type        = list(string)
  default     = ["Kindergarten", "Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6", "Grade 7", "Grade 8"]
  description = "List of grade levels supported by the educational institution for academic management configuration and student enrollment workflows"

  validation {
    condition     = length(var.supported_grade_levels) > 0
    error_message = "At least one grade level must be specified."
  }
}

variable "academic_year_format" {
  type        = string
  default     = "2024-2025"
  description = "Academic year format for educational calendar organization and data management (e.g., '2024-2025') supporting multi-year data retention and academic progression tracking"

  validation {
    condition     = can(regex("^\\d{4}-\\d{4}$", var.academic_year_format))
    error_message = "Academic year format must be in YYYY-YYYY format (e.g., 2024-2025)."
  }
}

variable "timezone" {
  type        = string
  default     = "America/New_York"
  description = "Timezone for educational institution operations and scheduling in IANA timezone format, supporting global deployment and accurate time-based operations"

  validation {
    condition     = can(regex("^[A-Za-z_/]+$", var.timezone))
    error_message = "Timezone must be in valid IANA format (e.g., America/New_York)."
  }
}

variable "educational_roles" {
  type = map(object({
    description      = string
    permissions      = list(string)
    hierarchy_level  = number
    max_users       = number
  }))
  default = {
    district_admin = {
      description     = "District and national level administrators with full system access across multiple schools and educational oversight responsibilities"
      permissions     = ["full_system_access", "multi_school_management", "policy_management", "system_administration"]
      hierarchy_level = 1
      max_users      = 10
    }
    principal = {
      description     = "School principals with school-wide management and oversight responsibilities including staff supervision and student administration"
      permissions     = ["school_management", "staff_oversight", "student_management", "resource_allocation", "reporting"]
      hierarchy_level = 2
      max_users      = 5
    }
    teacher = {
      description     = "Teachers with class management and student interaction capabilities for educational delivery and student performance tracking"
      permissions     = ["class_management", "student_records", "attendance_tracking", "academic_performance", "parent_communication"]
      hierarchy_level = 3
      max_users      = 100
    }
    supply_officer = {
      description     = "Supply officers with inventory and asset management responsibilities for educational resource allocation and tracking"
      permissions     = ["inventory_management", "supply_allocation", "asset_tracking", "audit_trail", "procurement_requests"]
      hierarchy_level = 4
      max_users      = 20
    }
  }
  description = "Educational role hierarchy configuration with permissions and access levels for comprehensive RBAC implementation supporting educational institution management structure"
}

# =============================================================================
# GITHUB INTEGRATION VARIABLES
# =============================================================================

variable "github_repository" {
  type        = string
  default     = null
  description = "GitHub repository URL for Amplify CI/CD integration and automated PWA deployment supporting continuous integration workflows for educational software development"

  validation {
    condition     = var.github_repository == null || can(regex("^https://github\\.com/[a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+(\\.git)?$", var.github_repository))
    error_message = "GitHub repository must be a valid GitHub URL."
  }
}

variable "github_oauth_token" {
  type        = string
  default     = null
  sensitive   = true
  description = "GitHub OAuth token for Amplify repository access and CI/CD pipeline automation (store in AWS Secrets Manager for enhanced security)"

  validation {
    condition     = var.github_oauth_token == null || length(var.github_oauth_token) >= 20
    error_message = "GitHub OAuth token must be at least 20 characters if provided."
  }
}

# =============================================================================
# MULTI-TENANT CONFIGURATION VARIABLES
# =============================================================================

variable "enable_multi_tenant" {
  type        = bool
  default     = false
  description = "Enable multi-tenant architecture for supporting multiple schools or districts in a single deployment with tenant isolation and resource sharing optimization"
}

variable "tenant_isolation_level" {
  type        = string
  default     = "shared"
  description = "Level of tenant isolation (shared, dedicated, hybrid) for multi-school deployment security and resource allocation strategies"

  validation {
    condition     = contains(["shared", "dedicated", "hybrid"], var.tenant_isolation_level)
    error_message = "Tenant isolation level must be one of: shared, dedicated, hybrid."
  }
}

variable "max_tenants" {
  type        = number
  default     = 10
  description = "Maximum number of tenants (schools/districts) supported in multi-tenant deployment for capacity planning and resource allocation"

  validation {
    condition     = var.max_tenants >= 1 && var.max_tenants <= 100
    error_message = "Maximum tenants must be between 1 and 100."
  }
}

variable "tenant_provisioning_mode" {
  type        = string
  default     = "manual"
  description = "Tenant provisioning mode (manual, automatic, hybrid) for onboarding new educational institutions and resource allocation automation"

  validation {
    condition     = contains(["manual", "automatic", "hybrid"], var.tenant_provisioning_mode)
    error_message = "Tenant provisioning mode must be one of: manual, automatic, hybrid."
  }
}

variable "tenant_resource_limits" {
  type = map(object({
    max_storage_gb         = number
    max_users             = number
    max_requests_per_day  = number
    max_api_calls_per_minute = number
  }))
  default = {
    small = {
      max_storage_gb         = 10
      max_users             = 50
      max_requests_per_day  = 100000
      max_api_calls_per_minute = 1000
    }
    medium = {
      max_storage_gb         = 50
      max_users             = 200
      max_requests_per_day  = 500000
      max_api_calls_per_minute = 5000
    }
    large = {
      max_storage_gb         = 200
      max_users             = 1000
      max_requests_per_day  = 2000000
      max_api_calls_per_minute = 20000
    }
  }
  description = "Resource limits per tenant for cost control, performance isolation, and capacity planning based on educational institution size and usage patterns"
}

# =============================================================================
# COMPLIANCE AND SECURITY VARIABLES
# =============================================================================

variable "compliance_frameworks" {
  type = map(bool)
  default = {
    ferpa      = true
    coppa      = true
    gdpr       = false
    section_508 = true
    wcag_aa    = true
  }
  description = "Educational compliance frameworks to enable for data protection and regulatory adherence supporting FERPA, COPPA, GDPR, and accessibility standards"
}

variable "enable_ferpa_compliance" {
  type        = bool
  default     = true
  description = "Enable FERPA (Family Educational Rights and Privacy Act) compliance features for student data protection and educational record management"
}

variable "enable_coppa_compliance" {
  type        = bool
  default     = true
  description = "Enable COPPA (Children's Online Privacy Protection Act) compliance features for children under 13 with parental consent management"
}

variable "enable_gdpr_compliance" {
  type        = bool
  default     = false
  description = "Enable GDPR (General Data Protection Regulation) compliance features for EU data protection and privacy rights management"
}

variable "enable_section_508_compliance" {
  type        = bool
  default     = true
  description = "Enable Section 508 accessibility compliance for federal educational institutions and inclusive design requirements"
}

variable "data_retention_policies" {
  type = object({
    student_records_years       = number
    audit_logs_years           = number
    attendance_records_years   = number
    supply_records_years       = number
    infrastructure_records_years = number
    staff_records_years        = number
  })
  default = {
    student_records_years       = 7
    audit_logs_years           = 10
    attendance_records_years   = 5
    supply_records_years       = 3
    infrastructure_records_years = 10
    staff_records_years        = 7
  }
  description = "Data retention policies for educational compliance and lifecycle management supporting FERPA requirements and institutional needs"

  validation {
    condition     = var.data_retention_policies.student_records_years >= 1 && var.data_retention_policies.student_records_years <= 50
    error_message = "Student records retention must be between 1 and 50 years."
  }
}

variable "password_policy" {
  type = object({
    min_length                     = number
    require_lowercase             = bool
    require_uppercase             = bool
    require_numbers               = bool
    require_symbols               = bool
    temporary_password_validity_days = number
  })
  default = {
    min_length                     = 12
    require_lowercase             = true
    require_uppercase             = true
    require_numbers               = true
    require_symbols               = true
    temporary_password_validity_days = 7
  }
  description = "Password policy configuration for educational user authentication security ensuring strong password requirements and temporary password management"

  validation {
    condition     = var.password_policy.min_length >= 8 && var.password_policy.min_length <= 64
    error_message = "Password minimum length must be between 8 and 64 characters."
  }
}

variable "enable_mfa" {
  type        = bool
  default     = true
  description = "Enable Multi-Factor Authentication for enhanced security of administrative accounts and sensitive educational data access"
}

variable "session_timeout_hours" {
  type        = number
  default     = 8
  description = "Session timeout in hours for educational user authentication security balancing security requirements with user productivity needs"

  validation {
    condition     = var.session_timeout_hours >= 1 && var.session_timeout_hours <= 24
    error_message = "Session timeout must be between 1 and 24 hours."
  }
}

variable "enable_encryption_at_rest" {
  type        = bool
  default     = true
  description = "Enable encryption at rest for all educational data storage using AWS KMS for comprehensive data protection and compliance requirements"
}

variable "enable_encryption_in_transit" {
  type        = bool
  default     = true
  description = "Enable encryption in transit for all educational data communications using TLS 1.3 for secure data transmission and privacy protection"
}

# =============================================================================
# INFRASTRUCTURE CONFIGURATION VARIABLES
# =============================================================================

variable "domain_name" {
  type        = string
  default     = null
  description = "Custom domain name for the educational PWA application (optional, will use CloudFront domain if not provided) supporting branded access for educational institutions"

  validation {
    condition     = var.domain_name == null || can(regex("^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\\.[a-zA-Z]{2,}$", var.domain_name))
    error_message = "Domain name must be a valid fully qualified domain name."
  }
}

variable "cloudfront_price_class" {
  type        = string
  default     = "PriceClass_100"
  description = "CloudFront price class for global educational content distribution cost optimization balancing performance and budget constraints"

  validation {
    condition     = contains(["PriceClass_All", "PriceClass_200", "PriceClass_100"], var.cloudfront_price_class)
    error_message = "CloudFront price class must be one of: PriceClass_All, PriceClass_200, PriceClass_100."
  }
}

variable "enable_ipv6" {
  type        = bool
  default     = true
  description = "Enable IPv6 support for CloudFront distribution to support modern educational network infrastructure and future-ready connectivity"
}

variable "enable_geo_restriction" {
  type        = bool
  default     = false
  description = "Enable geographic restriction for educational content distribution compliance with regional data protection regulations"
}

variable "allowed_countries" {
  type        = list(string)
  default     = []
  description = "List of ISO 3166-1 alpha-2 country codes allowed to access the educational application for geographic access control"

  validation {
    condition     = alltrue([for country in var.allowed_countries : can(regex("^[A-Z]{2}$", country))])
    error_message = "Country codes must be valid ISO 3166-1 alpha-2 codes (e.g., US, CA, MX)."
  }
}

variable "blocked_countries" {
  type        = list(string)
  default     = []
  description = "List of ISO 3166-1 alpha-2 country codes blocked from accessing the educational application for security and compliance requirements"

  validation {
    condition     = alltrue([for country in var.blocked_countries : can(regex("^[A-Z]{2}$", country))])
    error_message = "Country codes must be valid ISO 3166-1 alpha-2 codes (e.g., CN, RU, IR)."
  }
}

# =============================================================================
# MONITORING AND LOGGING VARIABLES
# =============================================================================

variable "log_retention_days" {
  type        = number
  default     = 30
  description = "CloudWatch log retention period in days for application and system logs supporting compliance requirements and operational monitoring"

  validation {
    condition     = contains([1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1827, 3653], var.log_retention_days)
    error_message = "Log retention days must be a valid CloudWatch retention period."
  }
}

variable "enable_detailed_monitoring" {
  type        = bool
  default     = true
  description = "Enable detailed CloudWatch monitoring for enhanced educational system observability and performance optimization"
}

variable "enable_xray_tracing" {
  type        = bool
  default     = true
  description = "Enable AWS X-Ray tracing for distributed request tracking and performance analysis supporting system optimization and debugging"
}

variable "cloudwatch_dashboard_enabled" {
  type        = bool
  default     = true
  description = "Enable CloudWatch dashboard for educational system monitoring and metrics visualization supporting operational oversight"
}

variable "sns_notification_email" {
  type        = string
  default     = null
  description = "Email address for SNS notifications and educational system alerts supporting proactive system management and incident response"

  validation {
    condition     = var.sns_notification_email == null || can(regex("^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$", var.sns_notification_email))
    error_message = "SNS notification email must be a valid email address."
  }
}

# =============================================================================
# SECURITY CONFIGURATION VARIABLES
# =============================================================================

variable "waf_rate_limit" {
  type        = number
  default     = 2000
  description = "WAF rate limiting threshold (requests per 5-minute period from single IP) for DDoS protection and educational system security"

  validation {
    condition     = var.waf_rate_limit >= 100 && var.waf_rate_limit <= 20000000
    error_message = "WAF rate limit must be between 100 and 20,000,000 requests per 5 minutes."
  }
}

variable "enable_waf_protection" {
  type        = bool
  default     = true
  description = "Enable AWS WAF protection for educational application security against common web attacks and malicious traffic"
}

variable "enable_shield_advanced" {
  type        = bool
  default     = false
  description = "Enable AWS Shield Advanced for enhanced DDoS protection (additional cost applies) for critical educational infrastructure protection"
}

variable "security_headers_enabled" {
  type        = bool
  default     = true
  description = "Enable security headers for educational PWA including HSTS, CSP, and frame options for comprehensive browser security"
}

variable "content_security_policy" {
  type        = string
  default     = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' *.amazonaws.com; worker-src 'self' blob:"
  description = "Content Security Policy configuration for educational PWA security controlling resource loading and script execution"
}

# =============================================================================
# DISASTER RECOVERY VARIABLES
# =============================================================================

variable "enable_disaster_recovery" {
  type        = bool
  default     = true
  description = "Enable disaster recovery infrastructure with multi-region backup and failover capabilities ensuring educational service continuity"
}

variable "backup_frequency" {
  type        = string
  default     = "daily"
  description = "Backup frequency for educational data (daily, weekly, monthly) for disaster recovery planning and data protection"

  validation {
    condition     = contains(["daily", "weekly", "monthly"], var.backup_frequency)
    error_message = "Backup frequency must be one of: daily, weekly, monthly."
  }
}

variable "recovery_time_objective_minutes" {
  type        = number
  default     = 240
  description = "Recovery Time Objective (RTO) in minutes for educational system restoration balancing recovery speed with cost considerations"

  validation {
    condition     = var.recovery_time_objective_minutes >= 15 && var.recovery_time_objective_minutes <= 2880
    error_message = "RTO must be between 15 minutes and 48 hours (2880 minutes)."
  }
}

variable "recovery_point_objective_minutes" {
  type        = number
  default     = 60
  description = "Recovery Point Objective (RPO) in minutes for maximum acceptable data loss in educational operations"

  validation {
    condition     = var.recovery_point_objective_minutes >= 5 && var.recovery_point_objective_minutes <= 1440
    error_message = "RPO must be between 5 minutes and 24 hours (1440 minutes)."
  }
}

variable "enable_automated_failover" {
  type        = bool
  default     = false
  description = "Enable automated failover for critical educational system components ensuring continuous service availability"
}

variable "enable_cross_region_replication" {
  type        = bool
  default     = true
  description = "Enable cross-region replication for enhanced disaster recovery and data protection across geographic locations"
}

variable "target_regions" {
  type        = list(string)
  default     = ["us-west-2", "eu-west-1"]
  description = "Target AWS regions for disaster recovery and cross-region replication supporting global educational deployment"

  validation {
    condition     = length(var.target_regions) <= 3
    error_message = "Maximum of 3 target regions supported for cost optimization."
  }
}

# =============================================================================
# COST OPTIMIZATION VARIABLES
# =============================================================================

variable "cost_optimization_target" {
  type        = number
  default     = 0.15
  description = "Target cost per student per month in USD for educational budget planning and optimization supporting sustainable educational technology deployment"

  validation {
    condition     = var.cost_optimization_target >= 0.05 && var.cost_optimization_target <= 1.00
    error_message = "Cost optimization target must be between $0.05 and $1.00 per student per month."
  }
}

variable "enable_intelligent_tiering" {
  type        = bool
  default     = true
  description = "Enable S3 Intelligent Tiering for automatic cost optimization of educational data storage based on access patterns"
}

variable "enable_reserved_capacity" {
  type        = bool
  default     = false
  description = "Enable reserved capacity purchasing for predictable educational workloads (requires commitment) for long-term cost optimization"
}

variable "budget_alert_threshold" {
  type        = number
  default     = 80
  description = "Budget alert threshold as percentage of monthly cost target for educational budget management and cost control"

  validation {
    condition     = var.budget_alert_threshold >= 50 && var.budget_alert_threshold <= 150
    error_message = "Budget alert threshold must be between 50% and 150%."
  }
}

variable "auto_scaling_policies" {
  type = object({
    scale_up_threshold      = number
    scale_down_threshold    = number
    cooldown_period_minutes = number
    max_capacity           = number
  })
  default = {
    scale_up_threshold      = 70
    scale_down_threshold    = 30
    cooldown_period_minutes = 5
    max_capacity           = 1000
  }
  description = "Auto-scaling policy configuration for educational workload optimization balancing performance and cost efficiency"

  validation {
    condition     = var.auto_scaling_policies.scale_up_threshold > var.auto_scaling_policies.scale_down_threshold
    error_message = "Scale up threshold must be greater than scale down threshold."
  }
}

# =============================================================================
# TAGGING AND METADATA VARIABLES
# =============================================================================

variable "project_tags" {
  type = map(string)
  default = {
    Project              = "School Management System"
    Environment         = "production"
    ManagedBy           = "Terraform"
    CostCenter          = "Education"
    DataClassification  = "Educational"
    ComplianceFramework = "FERPA-COPPA"
    BackupRequired      = "true"
    MonitoringEnabled   = "true"
  }
  description = "Common tags applied to all educational infrastructure resources for cost tracking, compliance management, and operational organization"
}

variable "resource_naming_prefix" {
  type        = string
  default     = ""
  description = "Prefix for educational resource naming convention for consistent identification and organizational structure"

  validation {
    condition     = var.resource_naming_prefix == "" || can(regex("^[a-z0-9-]+$", var.resource_naming_prefix))
    error_message = "Resource naming prefix must contain only lowercase letters, numbers, and hyphens."
  }
}

variable "organization" {
  type        = string
  default     = "Educational Institution"
  description = "Educational organization name for resource identification, billing organization, and compliance reporting"

  validation {
    condition     = length(var.organization) >= 2 && length(var.organization) <= 100
    error_message = "Organization name must be between 2 and 100 characters."
  }
}

variable "contact_email" {
  type        = string
  default     = "admin@example.edu"
  description = "Primary contact email for educational infrastructure management, notifications, and emergency communications"

  validation {
    condition     = can(regex("^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$", var.contact_email))
    error_message = "Contact email must be a valid email address."
  }
}

# =============================================================================
# OUTPUT VARIABLE DEFINITIONS
# These variables support the exports defined in the JSON specification
# =============================================================================

# All variables are automatically available as terraform_variables export
# with the specified member names for comprehensive infrastructure configuration
# supporting AWS Amplify Progressive Web Application deployment with
# educational multi-tenant architecture, FERPA/COPPA compliance, and
# cost optimization targeting $0.10-0.25 per student monthly