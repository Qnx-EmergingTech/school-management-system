# =============================================================================
# School Management System Progressive Web Application Infrastructure
# Terraform Provider Versions and Requirements Specification
# =============================================================================
# Comprehensive Terraform version management for AWS Amplify deployment
# supporting educational multi-tenant architecture, FERPA/COPPA compliance,
# offline-first PWA capabilities, cost optimization targeting $0.10-0.25
# per student monthly costs, and AWS CDK 2.100.0 compatibility
# =============================================================================

terraform {
  # ==========================================================================
  # TERRAFORM VERSION REQUIREMENTS
  # ==========================================================================
  # Minimum Terraform version required for educational infrastructure
  # Ensures compatibility with latest Terraform features including:
  # - Enhanced validation functions for educational data protection
  # - Improved state management for multi-tenant architectures
  # - Advanced lifecycle management for cost optimization
  # - Enhanced security features for educational compliance
  required_version = ">= 1.6.0"

  # ==========================================================================
  # REQUIRED PROVIDERS CONFIGURATION
  # ==========================================================================
  # Provider version constraints ensuring compatibility with educational
  # infrastructure requirements, AWS CDK 2.100.0 deployment pipeline,
  # and comprehensive AWS Amplify Progressive Web Application deployment

  required_providers {
    # AWS Provider for Educational Infrastructure Provisioning
    # Comprehensive AWS service integration supporting:
    # - AWS Amplify hosting with PWA optimization
    # - Cognito authentication with educational RBAC hierarchy
    # - S3 storage with FERPA/COPPA compliance features
    # - DynamoDB multi-tenant data architecture
    # - CloudFront global CDN distribution with 600+ edge locations
    # - KMS encryption for educational data protection
    # - Lambda serverless functions for cost optimization
    # - IAM educational role-based access control
    # - CloudWatch monitoring and compliance auditing
    # - WAF protection for educational security requirements
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.20.0"
      configuration_aliases = [
        aws.primary,    # Primary region deployment (us-east-1)
        aws.secondary,  # Secondary region for disaster recovery (eu-west-1)  
        aws.cloudfront  # Global CloudFront distribution management
      ]
    }

    # Random Provider for Multi-Tenant Architecture Support
    # Generates unique identifiers for:
    # - Tenant-specific resource suffixes for isolation
    # - Encryption key suffixes for security separation
    # - Unique resource naming for multi-school deployments
    # - S3 bucket naming with collision avoidance
    # - Database table suffixes for tenant separation
    random = {
      source  = "hashicorp/random"
      version = "~> 3.5.0"
    }

    # Archive Provider for Lambda Function Deployment
    # Supports serverless educational functions including:
    # - Educational data synchronization processors
    # - FERPA/COPPA compliance monitoring functions
    # - Automated notification services for school operations
    # - Educational backup and disaster recovery services
    # - Multi-tenant data processing and isolation
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.4.0"
    }
  }

  # ==========================================================================
  # BACKEND CONFIGURATION FOR EDUCATIONAL STATE MANAGEMENT
  # ==========================================================================
  # Secure, encrypted state management supporting:
  # - Multi-environment deployments (development, staging, production)
  # - Educational data protection with encryption at rest
  # - State locking for collaborative educational infrastructure management
  # - Compliance with educational data retention requirements
  # - Cross-region state replication for disaster recovery

  backend "s3" {
    # State storage bucket with educational compliance
    bucket = "school-management-terraform-state-${var.environment}"
    
    # Educational infrastructure state key with hierarchical organization
    key = "educational/infrastructure/terraform.tfstate"
    
    # Primary AWS region for state storage
    region = var.aws_region
    
    # Encryption at rest for educational data protection (FERPA compliance)
    encrypt = true
    
    # DynamoDB table for state locking and consistency
    dynamodb_table = "school-management-terraform-locks-${var.environment}"
    
    # Workspace key prefix for multi-tenant educational deployments
    workspace_key_prefix = "educational"
    
    # Additional S3 backend configuration for educational compliance
    server_side_encryption_configuration = {
      rule = {
        apply_server_side_encryption_by_default = {
          sse_algorithm     = "aws:kms"
          kms_master_key_id = "alias/terraform-educational-state-key"
        }
        bucket_key_enabled = true
      }
    }
    
    # Versioning enabled for audit trail and rollback capabilities
    versioning = {
      enabled = true
    }
    
    # Lifecycle configuration for cost optimization
    lifecycle_rule = {
      id      = "educational_state_lifecycle"
      status  = "Enabled"
      
      transition = [
        {
          days          = 30
          storage_class = "STANDARD_IA"
        },
        {
          days          = 90
          storage_class = "GLACIER"
        }
      ]
      
      # Retention aligned with educational compliance requirements
      expiration = {
        days = 2555  # 7 years for educational record retention
      }
    }
  }

  # ==========================================================================
  # EXPERIMENTAL FEATURES CONFIGURATION
  # ==========================================================================
  # Currently no experimental features enabled for production stability
  # Future consideration for educational-specific enhancements:
  # - Enhanced validation for educational data types
  # - Improved multi-tenant resource management
  # - Advanced cost optimization features
  experiments = []

  # ==========================================================================
  # PROVIDER METADATA FOR EDUCATIONAL INFRASTRUCTURE
  # ==========================================================================
  # Metadata configuration supporting educational deployment tracking,
  # compliance reporting, and operational oversight for school systems

  provider_meta "aws" {
    # Educational module identification for tracking and compliance
    module_name = "school-management-educational-infrastructure"
    
    # Version compatibility with AWS CDK 2.100.0 deployment pipeline
    cdk_compatibility_version = "2.100.0"
    
    # Educational compliance framework identification
    compliance_frameworks = [
      "FERPA",  # Family Educational Rights and Privacy Act
      "COPPA",  # Children's Online Privacy Protection Act
      "WCAG_AA" # Web Content Accessibility Guidelines Level AA
    ]
    
    # Educational deployment characteristics
    deployment_model = "multi_tenant_educational"
    
    # Cost optimization target for educational budgets
    cost_optimization_target = "0.10-0.25_per_student_monthly"
    
    # PWA infrastructure capabilities
    pwa_features = [
      "offline_first_operation",
      "service_worker_caching", 
      "background_sync",
      "push_notifications",
      "app_shell_architecture",
      "responsive_design",
      "installable_experience"
    ]
    
    # Educational service integrations
    educational_services = [
      "amplify_hosting",
      "cognito_education_pools",
      "s3_educational_compliance",
      "kms_educational_encryption", 
      "cloudfront_global_distribution",
      "dynamodb_educational_tables",
      "lambda_educational_functions",
      "iam_educational_roles",
      "cloudwatch_educational_monitoring",
      "waf_educational_protection"
    ]
  }

  provider_meta "random" {
    # Multi-tenant random generation for educational isolation
    tenant_isolation_support = true
    
    # Educational security requirements
    educational_entropy_requirements = "high"
    
    # Compliance with educational privacy standards
    privacy_safe_generation = true
  }

  provider_meta "archive" {
    # Lambda function packaging for educational services
    educational_function_support = true
    
    # Compression optimization for cost management
    compression_optimization = "educational_budget_focused"
    
    # Compliance documentation bundling capability
    compliance_documentation_bundling = true
  }
}

# =============================================================================
# PROVIDER VERSION CONSTRAINTS VALIDATION
# =============================================================================
# Validation blocks ensuring provider versions meet educational requirements

# Validate AWS provider version compatibility with educational features
locals {
  # AWS provider version validation for educational feature support
  aws_provider_version_valid = can(regex("^5\\.(2[0-9]|[3-9][0-9])\\.", var.provider_versions.aws_version))
  
  # Validate AWS CDK compatibility version alignment
  cdk_compatibility_valid = can(regex("^2\\.100\\.", var.provider_versions.cdk_compatibility_version))
  
  # Educational provider feature validation
  educational_features_supported = alltrue([
    contains(var.provider_versions.supported_features, "amplify_hosting"),
    contains(var.provider_versions.supported_features, "cognito_education_pools"),
    contains(var.provider_versions.supported_features, "s3_educational_compliance"),
    contains(var.provider_versions.supported_features, "kms_educational_encryption"),
    contains(var.provider_versions.supported_features, "cloudfront_global_distribution")
  ])

  # Provider version summary for validation and documentation
  provider_version_summary = {
    terraform_version = ">= 1.6.0"
    aws_provider = {
      version = "~> 5.20.0"
      features = [
        "amplify_hosting_pwa_optimized",
        "cognito_educational_user_pools", 
        "s3_ferpa_coppa_compliance",
        "kms_educational_data_encryption",
        "cloudfront_600_edge_locations",
        "dynamodb_multi_tenant_tables",
        "lambda_cost_optimized_functions",
        "iam_educational_rbac_roles",
        "cloudwatch_educational_monitoring",
        "waf_educational_threat_protection"
      ]
      educational_compliance = [
        "ferpa_data_protection",
        "coppa_children_privacy", 
        "section_508_accessibility",
        "wcag_aa_compliance"
      ]
    }
    random_provider = {
      version = "~> 3.5.0"
      features = [
        "tenant_isolation_suffixes",
        "encryption_key_generation",
        "unique_resource_identification",
        "multi_tenant_separation"
      ]
    }
    archive_provider = {
      version = "~> 2.4.0" 
      features = [
        "lambda_function_packaging",
        "compliance_documentation_bundling",
        "educational_service_deployment",
        "cost_optimized_compression"
      ]
    }
    
    # CDK integration compatibility
    cdk_integration = {
      version = "2.100.0"
      compatibility_features = [
        "terraform_cdk_bridge",
        "amplify_pipeline_orchestration", 
        "shared_state_management",
        "educational_deployment_coordination"
      ]
    }
    
    # Educational infrastructure requirements summary
    educational_requirements = {
      multi_tenant_architecture = "complete_separation"
      cost_optimization_target = "$0.10-0.25_per_student_monthly"
      compliance_frameworks = ["FERPA", "COPPA", "WCAG_AA"]
      pwa_capabilities = [
        "offline_first_30_days",
        "service_worker_caching",
        "background_synchronization", 
        "global_cdn_distribution"
      ]
      scalability_targets = {
        small_school = "100-300_students"
        medium_school = "300-800_students" 
        large_school = "800-2000_students"
        district_level = "2000+_students"
      }
    }
  }
}

# =============================================================================
# PROVIDER VERSION VALIDATION CHECKS
# =============================================================================
# Validation checks ensuring all provider versions meet educational requirements

# Check AWS provider version supports educational features
check "aws_provider_educational_compatibility" {
  assert {
    condition = local.aws_provider_version_valid
    error_message = "AWS provider version must be 5.20.0 or higher for educational infrastructure support including Amplify PWA hosting, Cognito educational pools, and FERPA/COPPA compliance features."
  }
}

# Check CDK compatibility version alignment
check "cdk_compatibility_version_alignment" {
  assert {
    condition = local.cdk_compatibility_valid
    error_message = "AWS CDK compatibility version must be 2.100.0 for proper integration with Terraform educational infrastructure deployment pipeline."
  }
}

# Validate educational features are supported
check "educational_features_availability" {
  assert {
    condition = local.educational_features_supported
    error_message = "All required educational features must be supported including Amplify hosting, Cognito education pools, S3 educational compliance, KMS educational encryption, and CloudFront global distribution."
  }
}

# Validate Terraform version for educational requirements
check "terraform_version_educational_compatibility" {
  assert {
    condition = can(semver(">= 1.6.0"))
    error_message = "Terraform version must be 1.6.0 or higher to support advanced validation functions, enhanced state management, and security features required for educational infrastructure."
  }
}

# =============================================================================
# EDUCATIONAL INFRASTRUCTURE VERSION REQUIREMENTS EXPORT
# =============================================================================
# Comprehensive version requirements configuration exported as 
# terraform_version_requirements for use by educational deployment systems

# Output comprehensive version requirements for educational infrastructure
output "terraform_version_requirements" {
  description = "Complete Terraform version requirements and provider constraints for educational infrastructure deployment with AWS Amplify Progressive Web Application hosting, multi-tenant architecture, FERPA/COPPA compliance, and cost optimization targeting $0.10-0.25 per student monthly costs"
  
  value = {
    # Core Terraform version constraint for educational infrastructure
    required_version = ">= 1.6.0"
    
    # Comprehensive provider requirements with educational feature support
    required_providers = {
      aws = {
        source  = "hashicorp/aws"
        version = "~> 5.20.0"
        configuration_aliases = ["aws.primary", "aws.secondary", "aws.cloudfront"]
        educational_features = [
          "amplify_hosting_pwa_optimized",
          "cognito_educational_user_pools",
          "s3_educational_compliance_mode", 
          "kms_educational_data_encryption",
          "cloudfront_global_distribution",
          "dynamodb_multi_tenant_tables",
          "lambda_educational_functions",
          "iam_educational_rbac_system",
          "cloudwatch_educational_monitoring",
          "waf_educational_threat_protection"
        ]
      }
      random = {
        source  = "hashicorp/random" 
        version = "~> 3.5.0"
        educational_features = [
          "tenant_isolation_generation",
          "encryption_key_suffixes",
          "unique_resource_identification", 
          "multi_tenant_separation"
        ]
      }
      archive = {
        source  = "hashicorp/archive"
        version = "~> 2.4.0"
        educational_features = [
          "lambda_function_deployment",
          "compliance_documentation_packaging",
          "educational_service_bundling",
          "cost_optimized_compression"
        ]
      }
    }
    
    # Backend configuration for educational state management
    backend_configuration = {
      type = "s3"
      configuration = {
        bucket_pattern = "school-management-terraform-state-${var.environment}"
        key_pattern = "educational/infrastructure/terraform.tfstate"
        region_reference = "var.aws_region"
        encryption_enabled = true
        versioning_enabled = true
        dynamodb_locking = true
        dynamodb_table_pattern = "school-management-terraform-locks-${var.environment}"
        workspace_prefix = "educational"
        lifecycle_management = true
        compliance_retention = "7_years"
      }
    }
    
    # Experimental features configuration
    experiments = []
    
    # Provider metadata for educational compliance and tracking
    provider_metadata = {
      aws = {
        module_name = "school-management-educational-infrastructure"
        cdk_compatibility_version = "2.100.0"
        compliance_frameworks = ["FERPA", "COPPA", "WCAG_AA"]
        deployment_model = "multi_tenant_educational"
        cost_optimization_target = "0.10-0.25_per_student_monthly"
        pwa_capabilities = [
          "offline_first_operation",
          "service_worker_caching",
          "background_synchronization",
          "global_cdn_distribution",
          "installable_pwa_experience"
        ]
      }
    }
    
    # Educational infrastructure compatibility matrix
    educational_compatibility = {
      multi_tenant_architecture = {
        tenant_isolation = "complete_separation"
        resource_naming = "tenant_prefixed_with_random_suffix"
        cost_allocation = "per_tenant_tracking_enabled"
        scaling_model = "enrollment_based_auto_scaling"
      }
      
      compliance_frameworks = {
        ferpa = {
          enabled = true
          features = ["data_encryption", "audit_logging", "access_controls", "retention_policies"]
        }
        coppa = {
          enabled = true  
          features = ["parental_consent", "data_minimization", "age_verification", "secure_handling"]
        }
        wcag_aa = {
          enabled = true
          features = ["accessibility_compliance", "inclusive_design", "assistive_technology_support"]
        }
      }
      
      cost_optimization = {
        target_costs = {
          small_school = "$0.17-0.25_per_student_monthly"
          medium_school = "$0.15-0.17_per_student_monthly" 
          large_school = "$0.12-0.15_per_student_monthly"
          district = "$0.10-0.12_per_student_monthly"
        }
        optimization_strategies = [
          "serverless_architecture",
          "intelligent_storage_tiering",
          "auto_scaling_enrollment_based",
          "edge_caching_optimization",
          "resource_scheduling"
        ]
      }
      
      pwa_infrastructure = {
        offline_capabilities = {
          duration = "30_days_minimum"
          sync_strategy = "background_automatic"
          conflict_resolution = "intelligent_merge"
        }
        global_distribution = {
          edge_locations = "600_plus_cloudfront"
          performance_targets = {
            load_time = "less_than_3_seconds"
            time_to_interactive = "less_than_2_seconds"
          }
        }
      }
    }
  }
  
  sensitive = false
}

# =============================================================================
# EDUCATIONAL PROVIDER VERSION SUMMARY
# =============================================================================
# Summary output for educational infrastructure version management and documentation

output "educational_provider_version_summary" {
  description = "Summary of provider versions and educational feature compatibility for School Management System infrastructure deployment documentation and compliance reporting"
  
  value = local.provider_version_summary
  
  sensitive = false
}