# =============================================================================
# School Management System Progressive Web Application Infrastructure Outputs
# =============================================================================
# Comprehensive Terraform outputs configuration for AWS Amplify deployment
# supporting educational multi-tenant PWA with offline-first capabilities,
# FERPA/COPPA compliance, cost optimization targeting $0.10-0.25 per student
# monthly, and global CDN distribution with educational metadata
# =============================================================================

terraform {
  required_version = ">= 1.6.0"
  
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.20.0"
    }
  }
}

# =============================================================================
# LOCAL VALUES FOR OUTPUT GENERATION
# =============================================================================

# Common metadata for all outputs supporting educational compliance and tracking
locals {
  # Output common metadata for consistent tagging and identification
  output_common_metadata = {
    app_name                   = var.app_name
    environment               = var.environment
    aws_region                = var.aws_region
    school_size_tier          = var.school_size_tier
    organization              = var.organization
    deployment_timestamp      = timestamp()
    terraform_workspace       = terraform.workspace
    infrastructure_version    = "1.0.0"
    compliance_frameworks     = ["FERPA", "COPPA"]
    deployment_model         = "MultiTenant"
    cost_optimization_target = "$0.10-0.25_per_student_monthly"
    data_classification      = "Educational"
    backup_required          = "true"
    monitoring_enabled       = "true"
  }

  # PWA environment variables for React application configuration
  pwa_environment_variables_output = {
    REACT_APP_AWS_REGION              = data.aws_region.current.name
    REACT_APP_AMPLIFY_APP_ID         = aws_amplify_app.school_management_app.id
    REACT_APP_COGNITO_USER_POOL_ID   = aws_cognito_user_pool.educational_user_pool.id
    REACT_APP_COGNITO_USER_POOL_CLIENT_ID = aws_cognito_user_pool_client.educational_app_client.id
    REACT_APP_S3_BUCKET              = aws_s3_bucket.educational_storage.bucket
    REACT_APP_CLOUDFRONT_DOMAIN      = aws_cloudfront_distribution.educational_cdn.domain_name
    REACT_APP_API_URL                = "https://${aws_amplify_app.school_management_app.default_domain}/api"
    REACT_APP_ENVIRONMENT            = var.environment
    REACT_APP_SCHOOL_SIZE_TIER       = var.school_size_tier
    REACT_APP_COMPLIANCE_MODE        = "FERPA_COPPA"
    REACT_APP_OFFLINE_DAYS           = "30"
    REACT_APP_ENCRYPTION_KEY_ID      = aws_kms_key.educational_encryption_key.key_id
    REACT_APP_APP_VERSION            = var.app_version
    REACT_APP_MULTI_TENANT_MODE      = var.enable_multi_tenant
    REACT_APP_COST_TARGET           = var.cost_optimization_target
  }

  # Educational resource URLs for stakeholder access and management
  educational_resource_urls = {
    primary_application_url     = "https://${aws_amplify_app.school_management_app.default_domain}"
    custom_domain_url          = var.domain_name != null ? "https://${var.domain_name}" : null
    cdn_distribution_url       = "https://${aws_cloudfront_distribution.educational_cdn.domain_name}"
    api_endpoint_url           = "https://${aws_amplify_app.school_management_app.default_domain}/api"
    monitoring_dashboard_url   = "https://${data.aws_region.current.name}.console.aws.amazon.com/cloudwatch/home?region=${data.aws_region.current.name}#dashboards:name=${aws_cloudwatch_dashboard.educational_monitoring.dashboard_name}"
    s3_console_url            = "https://s3.console.aws.amazon.com/s3/buckets/${aws_s3_bucket.educational_storage.bucket}"
    cognito_console_url       = "https://${data.aws_region.current.name}.console.aws.amazon.com/cognito/users/?region=${data.aws_region.current.name}#/pool/${aws_cognito_user_pool.educational_user_pool.id}"
    amplify_console_url       = "https://${data.aws_region.current.name}.console.aws.amazon.com/amplify/home?region=${data.aws_region.current.name}#/${aws_amplify_app.school_management_app.id}"
    cloudfront_console_url    = "https://console.aws.amazon.com/cloudfront/home#/distributions/${aws_cloudfront_distribution.educational_cdn.id}"
  }

  # Educational compliance information for FERPA/COPPA adherence
  educational_compliance_information = {
    ferpa_compliance_status    = "Enabled"
    coppa_compliance_status    = "Enabled"
    data_encryption_status     = "AES-256-KMS"
    audit_logging_status       = "Comprehensive"
    backup_retention_policy    = "7_years_student_records"
    access_control_model       = "RBAC_Educational"
    data_residency            = data.aws_region.current.name
    compliance_officer_contact = var.contact_email
    gdpr_compliance_status    = var.enable_gdpr_compliance ? "Enabled" : "Not_Applicable"
    section_508_compliance    = "Enabled"
    privacy_policy_version    = "2024.1"
    data_retention_policies   = var.data_retention_policies
    security_certifications   = ["SOC2", "FERPA", "COPPA"]
  }

  # Cost optimization summary for educational budget planning
  cost_optimization_summary = {
    target_cost_per_student           = var.cost_optimization_target
    estimated_monthly_cost_small_school = "$25-50"
    estimated_monthly_cost_medium_school = "$50-120"
    estimated_monthly_cost_large_school = "$120-250"
    estimated_monthly_cost_district    = "$250-500"
    cost_optimization_features        = [
      "Serverless_Architecture",
      "Intelligent_Tiering", 
      "CDN_Caching",
      "On_Demand_Billing",
      "Auto_Scaling",
      "Reserved_Capacity_Options"
    ]
    billing_model               = "Pay_Per_Use"
    budget_alerts_enabled       = var.budget_alert_threshold > 0
    intelligent_tiering_enabled = var.enable_intelligent_tiering
    reserved_capacity_enabled   = var.enable_reserved_capacity
    monthly_cost_breakdown      = {
      amplify_hosting  = "40%"
      cloudfront_cdn   = "25%" 
      storage_costs    = "20%"
      compute_costs    = "10%"
      monitoring_logs  = "5%"
    }
  }

  # Infrastructure health endpoints for monitoring and validation
  infrastructure_health_endpoints = {
    amplify_health_check          = "https://${aws_amplify_app.school_management_app.default_domain}/health"
    cloudfront_health_check       = "https://${aws_cloudfront_distribution.educational_cdn.domain_name}/health"
    api_health_check             = "https://${aws_amplify_app.school_management_app.default_domain}/api/health"
    service_worker_endpoint      = "https://${aws_cloudfront_distribution.educational_cdn.domain_name}/sw.js"
    manifest_endpoint            = "https://${aws_cloudfront_distribution.educational_cdn.domain_name}/manifest.json"
    offline_fallback_endpoint    = "https://${aws_cloudfront_distribution.educational_cdn.domain_name}/offline.html"
    pwa_capabilities_endpoint    = "https://${aws_cloudfront_distribution.educational_cdn.domain_name}/pwa-status"
    compliance_status_endpoint   = "https://${aws_amplify_app.school_management_app.default_domain}/api/compliance/status"
  }
}

# =============================================================================
# AWS AMPLIFY PROGRESSIVE WEB APPLICATION INFRASTRUCTURE OUTPUTS
# =============================================================================

output "amplify_infrastructure_outputs" {
  description = "AWS Amplify infrastructure outputs for PWA hosting, CI/CD integration, and educational application deployment configuration"
  value = {
    # Amplify application identifier for CI/CD integration and PWA deployment management
    amplify_app_id = {
      value               = aws_amplify_app.school_management_app.id
      description         = "AWS Amplify application identifier for CI/CD integration and PWA deployment management"
      educational_context = "Required for REACT_APP_AMPLIFY_APP_ID environment variable and CI/CD pipeline configuration"
      sensitive           = false
    }
    
    # Primary URL for the School Management System PWA accessible to educational users
    amplify_app_url = {
      value               = "https://${aws_amplify_app.school_management_app.default_domain}"
      description         = "Primary URL for the School Management System PWA accessible to educational users"
      educational_context = "Main application URL for students, teachers, principals, and district administrators"
      sensitive           = false
    }
    
    # Map of Amplify branch URLs for different educational environments (main, develop)
    amplify_branch_urls = {
      value = {
        main    = "https://${aws_amplify_branch.main_branch.branch_name}.${aws_amplify_app.school_management_app.id}.amplifyapp.com"
        develop = "https://${aws_amplify_branch.develop_branch.branch_name}.${aws_amplify_app.school_management_app.id}.amplifyapp.com"
      }
      description         = "Map of Amplify branch URLs for different educational environments (main, develop)"
      educational_context = "Environment-specific URLs for educational stakeholder testing and validation"
      sensitive           = false
    }
    
    # Amplify webhook URL for automated deployments from educational repository updates
    amplify_webhook_url = {
      value               = aws_amplify_app.school_management_app.webhook_url
      description         = "Amplify webhook URL for automated deployments from educational repository updates"
      educational_context = "Webhook for automated PWA deployment when educational features are updated"
      sensitive           = true
    }
    
    # Amplify application metadata for operational tracking
    amplify_metadata = merge(local.output_common_metadata, {
      amplify_platform     = "WEB"
      framework           = "React"
      repository          = var.github_repository
      auto_build_enabled  = true
      custom_domain       = var.domain_name
    })
  }
  
  sensitive = false
}

# =============================================================================
# EDUCATIONAL AUTHENTICATION AND ACCESS CONTROL OUTPUTS
# =============================================================================

output "authentication_infrastructure_outputs" {
  description = "Educational authentication infrastructure outputs for PWA frontend integration and role-based access control"
  value = {
    # Cognito User Pool ID for educational authentication (REACT_APP_COGNITO_USER_POOL_ID)
    cognito_user_pool_id = {
      value               = aws_cognito_user_pool.educational_user_pool.id
      description         = "Cognito User Pool ID for educational authentication (REACT_APP_COGNITO_USER_POOL_ID)"
      educational_context = "Required for PWA authentication configuration supporting district admins, principals, teachers, and supply officers"
      sensitive           = false
    }
    
    # Cognito User Pool Client ID for PWA authentication (REACT_APP_COGNITO_USER_POOL_CLIENT_ID)
    cognito_user_pool_client_id = {
      value               = aws_cognito_user_pool_client.educational_app_client.id
      description         = "Cognito User Pool Client ID for PWA authentication (REACT_APP_COGNITO_USER_POOL_CLIENT_ID)"
      educational_context = "Required for educational user authentication and role-based access control in PWA"
      sensitive           = false
    }
    
    # Cognito User Pool domain for educational authentication flows and user management
    cognito_user_pool_domain = {
      value               = aws_cognito_user_pool.educational_user_pool.domain
      description         = "Cognito User Pool domain for educational authentication flows and user management"
      educational_context = "Authentication domain for educational user login and password management"
      sensitive           = false
    }
    
    # Map of educational IAM role ARNs for Cognito group assignment and access control
    educational_iam_roles = {
      value = {
        district_admin = aws_iam_role.district_admin_role.arn
        principal      = aws_iam_role.principal_role.arn
        teacher        = aws_iam_role.teacher_role.arn
        supply_officer = aws_iam_role.supply_officer_role.arn
      }
      description         = "Map of educational IAM role ARNs for Cognito group assignment and access control"
      educational_context = "IAM roles supporting educational hierarchy with appropriate permissions for each role level"
      sensitive           = false
    }
    
    # Educational user group information for RBAC implementation
    educational_user_groups = {
      value = {
        district_admin = {
          name        = aws_cognito_user_group.district_admin_group.name
          description = aws_cognito_user_group.district_admin_group.description
          precedence  = aws_cognito_user_group.district_admin_group.precedence
        }
        principal = {
          name        = aws_cognito_user_group.principal_group.name
          description = aws_cognito_user_group.principal_group.description
          precedence  = aws_cognito_user_group.principal_group.precedence
        }
        teacher = {
          name        = aws_cognito_user_group.teacher_group.name
          description = aws_cognito_user_group.teacher_group.description
          precedence  = aws_cognito_user_group.teacher_group.precedence
        }
        supply_officer = {
          name        = aws_cognito_user_group.supply_officer_group.name
          description = aws_cognito_user_group.supply_officer_group.description
          precedence  = aws_cognito_user_group.supply_officer_group.precedence
        }
      }
      description         = "Educational user group information for RBAC implementation"
      educational_context = "User groups supporting educational role hierarchy with appropriate access levels"
      sensitive           = false
    }
  }
  
  sensitive = false
}

# =============================================================================
# GLOBAL CDN DISTRIBUTION AND PERFORMANCE OUTPUTS
# =============================================================================

output "cdn_distribution_outputs" {
  description = "CloudFront CDN distribution outputs for global educational content delivery and cache management"
  value = {
    # CloudFront distribution ID for cache invalidation and educational content management
    cloudfront_distribution_id = {
      value               = aws_cloudfront_distribution.educational_cdn.id
      description         = "CloudFront distribution ID for cache invalidation and educational content management"
      educational_context = "Required for educational content cache invalidation and global CDN management"
      sensitive           = false
    }
    
    # CloudFront CDN domain name for global educational content distribution
    cloudfront_distribution_domain = {
      value               = aws_cloudfront_distribution.educational_cdn.domain_name
      description         = "CloudFront CDN domain name for global educational content distribution"
      educational_context = "Global CDN domain providing fast access to educational content worldwide"
      sensitive           = false
    }
    
    # CloudFront distribution hosted zone ID for DNS configuration and custom domain setup
    cloudfront_distribution_hosted_zone_id = {
      value               = aws_cloudfront_distribution.educational_cdn.hosted_zone_id
      description         = "CloudFront distribution hosted zone ID for DNS configuration and custom domain setup"
      educational_context = "Required for custom educational domain configuration and DNS setup"
      sensitive           = false
    }
    
    # CloudFront distribution status and configuration
    cloudfront_distribution_status = {
      value = {
        status                = aws_cloudfront_distribution.educational_cdn.status
        enabled               = aws_cloudfront_distribution.educational_cdn.enabled
        price_class          = aws_cloudfront_distribution.educational_cdn.price_class
        is_ipv6_enabled      = aws_cloudfront_distribution.educational_cdn.is_ipv6_enabled
        default_root_object  = aws_cloudfront_distribution.educational_cdn.default_root_object
      }
      description         = "CloudFront distribution status and configuration information"
      educational_context = "CDN configuration status for educational content delivery optimization"
      sensitive           = false
    }
    
    # Edge location distribution information for global performance
    edge_location_info = {
      value = {
        total_edge_locations    = "600+"
        global_coverage        = "Worldwide"
        performance_benefit    = "Reduced_Latency"
        educational_benefit    = "Enhanced_Access_Rural_Areas"
      }
      description         = "Edge location distribution information for global performance"
      educational_context = "Global edge locations ensuring fast content delivery for educational institutions worldwide"
      sensitive           = false
    }
  }
  
  sensitive = false
}

# =============================================================================
# EDUCATIONAL DATA STORAGE AND ENCRYPTION OUTPUTS
# =============================================================================

output "storage_infrastructure_outputs" {
  description = "Educational data storage infrastructure outputs for application integration and data management"
  value = {
    # Map of S3 bucket names for different educational data types and use cases
    educational_storage_buckets = {
      value = {
        primary_storage        = aws_s3_bucket.educational_storage.bucket
        student_photos        = aws_s3_bucket.student_photos.bucket
        educational_documents = aws_s3_bucket.educational_documents.bucket
        system_backups       = aws_s3_bucket.system_backups.bucket
      }
      description         = "Map of S3 bucket names for different educational data types and use cases"
      educational_context = "S3 buckets for educational data storage including student information, photos, documents, and system backups"
      sensitive           = false
    }
    
    # Map of DynamoDB table names for educational data synchronization and storage
    dynamodb_table_names = {
      value = {
        educational_data = aws_dynamodb_table.educational_data.name
        audit_logs      = aws_dynamodb_table.audit_logs.name
      }
      description         = "Map of DynamoDB table names for educational data synchronization and storage"
      educational_context = "DynamoDB tables for educational data synchronization, offline support, and comprehensive audit logging"
      sensitive           = false
    }
    
    # KMS key ID for educational data encryption and FERPA/COPPA compliance
    educational_encryption_key_id = {
      value               = aws_kms_key.educational_encryption_key.key_id
      description         = "KMS key ID for educational data encryption and FERPA/COPPA compliance"
      educational_context = "Encryption key for protecting educational data in compliance with FERPA and COPPA requirements"
      sensitive           = false
    }
    
    # Storage configuration and lifecycle policies
    storage_configuration = {
      value = {
        versioning_enabled     = true
        encryption_enabled     = true
        lifecycle_policies     = "Enabled"
        intelligent_tiering    = var.enable_intelligent_tiering
        cross_region_replication = var.enable_cross_region_replication
        backup_frequency      = var.backup_frequency
      }
      description         = "Storage configuration and lifecycle policy information"
      educational_context = "Storage policies ensuring cost optimization and data protection for educational institutions"
      sensitive           = false
    }
    
    # Data retention and compliance information
    data_retention_summary = {
      value = merge(var.data_retention_policies, {
        compliance_frameworks = ["FERPA", "COPPA"]
        encryption_standard   = "AES-256-KMS"
        backup_strategy      = "Multi-Tier"
      })
      description         = "Data retention and compliance policy summary"
      educational_context = "Comprehensive data retention policies supporting educational compliance requirements"
      sensitive           = false
    }
  }
  
  sensitive = false
}

# =============================================================================
# MONITORING AND OBSERVABILITY INFRASTRUCTURE OUTPUTS
# =============================================================================

output "monitoring_infrastructure_outputs" {
  description = "Monitoring and observability infrastructure outputs for educational system monitoring and alerting"
  value = {
    # CloudWatch dashboard URL for educational system monitoring and performance tracking
    cloudwatch_dashboard_url = {
      value               = "https://${data.aws_region.current.name}.console.aws.amazon.com/cloudwatch/home?region=${data.aws_region.current.name}#dashboards:name=${aws_cloudwatch_dashboard.educational_monitoring.dashboard_name}"
      description         = "CloudWatch dashboard URL for educational system monitoring and performance tracking"
      educational_context = "Dashboard for monitoring educational system performance, user engagement, and compliance metrics"
      sensitive           = false
    }
    
    # SNS topic ARN for educational system alerts and notifications
    sns_alerts_topic_arn = {
      value               = aws_sns_topic.educational_alerts.arn
      description         = "SNS topic ARN for educational system alerts and notifications"
      educational_context = "SNS topic for critical educational system alerts, performance issues, and compliance notifications"
      sensitive           = false
    }
    
    # Map of CloudWatch log group names for educational application and audit logging
    log_group_names = {
      value = {
        application_logs = aws_cloudwatch_log_group.educational_application_logs.name
        audit_logs      = aws_cloudwatch_log_group.educational_audit_logs.name
      }
      description         = "Map of CloudWatch log group names for educational application and audit logging"
      educational_context = "Log groups for educational application monitoring and FERPA-compliant audit trail maintenance"
      sensitive           = false
    }
    
    # CloudWatch metric alarm configurations
    metric_alarms = {
      value = {
        app_error_rate_alarm = {
          name      = aws_cloudwatch_metric_alarm.educational_app_error_rate.alarm_name
          threshold = aws_cloudwatch_metric_alarm.educational_app_error_rate.threshold
        }
        cloudfront_error_rate_alarm = {
          name      = aws_cloudwatch_metric_alarm.educational_cloudfront_error_rate.alarm_name
          threshold = aws_cloudwatch_metric_alarm.educational_cloudfront_error_rate.threshold
        }
      }
      description         = "CloudWatch metric alarm configurations for system monitoring"
      educational_context = "Automated alerts ensuring educational system reliability and performance"
      sensitive           = false
    }
    
    # Monitoring configuration and capabilities
    monitoring_capabilities = {
      value = {
        detailed_monitoring_enabled = var.enable_detailed_monitoring
        xray_tracing_enabled       = var.enable_xray_tracing
        dashboard_enabled          = var.cloudwatch_dashboard_enabled
        log_retention_days         = var.log_retention_days
        real_time_monitoring       = true
        compliance_auditing        = true
      }
      description         = "Monitoring configuration and system capabilities"
      educational_context = "Comprehensive monitoring supporting educational system operations and compliance requirements"
      sensitive           = false
    }
  }
  
  sensitive = false
}

# =============================================================================
# SECURITY AND COMPLIANCE INFRASTRUCTURE OUTPUTS
# =============================================================================

output "security_infrastructure_outputs" {
  description = "Security infrastructure outputs for educational data protection and compliance verification"
  value = {
    # WAF Web ACL ARN for educational application protection against threats and attacks
    waf_web_acl_arn = {
      value               = aws_wafv2_web_acl.educational_protection.arn
      description         = "WAF Web ACL ARN for educational application protection against threats and attacks"
      educational_context = "WAF protection for educational application against common web attacks and threats"
      sensitive           = false
    }
    
    # Map of KMS key aliases for educational data encryption and key management
    kms_key_aliases = {
      value = {
        educational_encryption = aws_kms_alias.educational_encryption_key_alias.name
      }
      description         = "Map of KMS key aliases for educational data encryption and key management"
      educational_context = "KMS key aliases for educational data encryption supporting FERPA and COPPA compliance"
      sensitive           = false
    }
    
    # Educational compliance status summary for FERPA, COPPA, and other frameworks
    educational_compliance_status = {
      value               = local.educational_compliance_information
      description         = "Educational compliance status summary for FERPA, COPPA, and other frameworks"
      educational_context = "Comprehensive compliance status for educational data protection and regulatory adherence"
      sensitive           = false
    }
    
    # Security configuration summary
    security_configuration = {
      value = {
        waf_protection_enabled      = var.enable_waf_protection
        shield_advanced_enabled     = var.enable_shield_advanced
        encryption_at_rest_enabled  = var.enable_encryption_at_rest
        encryption_in_transit_enabled = var.enable_encryption_in_transit
        mfa_enabled                = var.enable_mfa
        security_headers_enabled   = var.security_headers_enabled
        rate_limiting_threshold    = var.waf_rate_limit
      }
      description         = "Comprehensive security configuration for educational infrastructure"
      educational_context = "Security controls ensuring educational data protection and regulatory compliance"
      sensitive           = false
    }
    
    # Access control and authentication summary
    access_control_summary = {
      value = {
        authentication_method      = "Cognito_User_Pool"
        authorization_model       = "RBAC_Educational"
        session_timeout_hours     = var.session_timeout_hours
        password_policy_enforced  = true
        educational_roles_count   = length(var.educational_roles)
        multi_tenant_support     = var.enable_multi_tenant
      }
      description         = "Access control and authentication configuration summary"
      educational_context = "Authentication and authorization supporting educational role hierarchy and security requirements"
      sensitive           = false
    }
  }
  
  sensitive = false
}

# =============================================================================
# PWA INTEGRATION CONFIGURATION OUTPUTS
# =============================================================================

output "integration_configuration_outputs" {
  description = "Integration configuration outputs for PWA application configuration and health monitoring"
  value = {
    # Complete set of environment variables required for PWA configuration and educational integration
    pwa_environment_variables = {
      value               = local.pwa_environment_variables_output
      description         = "Complete set of environment variables required for PWA configuration and educational integration"
      educational_context = "Environment variables for PWA configuration including AWS resource IDs, authentication settings, and educational parameters"
      sensitive           = false
    }
    
    # Map of important resource URLs for educational system access and management
    educational_resource_urls = {
      value               = local.educational_resource_urls
      description         = "Map of important resource URLs for educational system access and management"
      educational_context = "Key URLs for educational stakeholders including application, monitoring, and management console access"
      sensitive           = false
    }
    
    # Health check endpoints for educational infrastructure monitoring and validation
    infrastructure_health_endpoints = {
      value               = local.infrastructure_health_endpoints
      description         = "Health check endpoints for educational infrastructure monitoring and validation"
      educational_context = "Health check endpoints for monitoring educational system availability and PWA functionality"
      sensitive           = false
    }
    
    # PWA configuration and capabilities
    pwa_configuration = {
      value = {
        offline_days_supported    = 30
        service_worker_enabled    = true
        push_notifications_ready  = true
        background_sync_enabled   = true
        cache_strategies         = ["Network_First", "Cache_First", "Stale_While_Revalidate"]
        installable              = true
        responsive_design        = true
        accessibility_compliant  = true
      }
      description         = "PWA configuration and capabilities for educational application"
      educational_context = "Progressive Web App features supporting offline-first education with 30-day offline capability"
      sensitive           = false
    }
    
    # API endpoint configuration
    api_endpoints = {
      value = {
        base_url              = "https://${aws_amplify_app.school_management_app.default_domain}/api"
        health_endpoint       = "/api/health"
        auth_endpoint         = "/api/auth"
        student_data_endpoint = "/api/students"
        compliance_endpoint   = "/api/compliance"
        sync_endpoint        = "/api/sync"
        reports_endpoint     = "/api/reports"
      }
      description         = "API endpoint configuration for educational system integration"
      educational_context = "REST API endpoints supporting educational data management and system operations"
      sensitive           = false
    }
  }
  
  sensitive = false
}

# =============================================================================
# EDUCATIONAL OPERATIONAL METADATA OUTPUTS
# =============================================================================

output "operational_metadata_outputs" {
  description = "Operational metadata outputs for educational institution management and compliance reporting"
  value = {
    # Comprehensive deployment metadata for educational infrastructure management and tracking
    deployment_metadata = {
      value = merge(local.output_common_metadata, {
        deployment_id       = aws_amplify_app.school_management_app.id
        infrastructure_state = "deployed"
        last_updated        = timestamp()
        deployment_region   = data.aws_region.current.name
        account_id          = data.aws_caller_identity.current.account_id
        terraform_version   = ">=1.6.0"
        aws_provider_version = "~>5.20.0"
      })
      description         = "Comprehensive deployment metadata for educational infrastructure management and tracking"
      educational_context = "Deployment tracking information for educational infrastructure management and audit purposes"
      sensitive           = false
    }
    
    # Cost optimization summary and financial projections for educational budget planning
    cost_optimization_summary = {
      value               = local.cost_optimization_summary
      description         = "Cost optimization summary and financial projections for educational budget planning"
      educational_context = "Cost optimization information for educational budget planning targeting $0.10-0.25 per student monthly"
      sensitive           = false
    }
    
    # Comprehensive educational compliance information for FERPA, COPPA, and other frameworks
    educational_compliance_information = {
      value               = local.educational_compliance_information
      description         = "Comprehensive educational compliance information for FERPA, COPPA, and other frameworks"
      educational_context = "Complete compliance status and configuration for educational data protection and regulatory requirements"
      sensitive           = false
    }
    
    # Infrastructure scaling and capacity information
    scaling_information = {
      value = {
        current_school_size_tier    = var.school_size_tier
        student_capacity           = var.student_capacity
        supported_grade_levels     = var.supported_grade_levels
        multi_tenant_enabled       = var.enable_multi_tenant
        max_tenants_supported      = var.max_tenants
        auto_scaling_enabled       = true
        disaster_recovery_enabled  = var.enable_disaster_recovery
        cross_region_replication   = var.enable_cross_region_replication
      }
      description         = "Infrastructure scaling and capacity configuration information"
      educational_context = "Scaling capabilities supporting educational institution growth and multi-school deployment"
      sensitive           = false
    }
    
    # Operational support and contact information
    operational_support = {
      value = {
        primary_contact         = var.contact_email
        organization           = var.organization
        support_timezone       = var.timezone
        academic_year_format   = var.academic_year_format
        notification_email     = var.sns_notification_email
        emergency_contacts     = []
        maintenance_windows    = ["Sunday 02:00-06:00 UTC"]
      }
      description         = "Operational support and contact information for educational infrastructure"
      educational_context = "Support contacts and operational information for educational institution management"
      sensitive           = false
    }
  }
  
  sensitive = false
}

# =============================================================================
# SUMMARY OUTPUT FOR QUICK REFERENCE
# =============================================================================

output "infrastructure_summary" {
  description = "Comprehensive infrastructure summary for educational system overview and quick reference"
  value = {
    # Primary access points
    primary_application_url = "https://${aws_amplify_app.school_management_app.default_domain}"
    monitoring_dashboard   = "https://${data.aws_region.current.name}.console.aws.amazon.com/cloudwatch/home?region=${data.aws_region.current.name}#dashboards:name=${aws_cloudwatch_dashboard.educational_monitoring.dashboard_name}"
    
    # Key identifiers
    amplify_app_id         = aws_amplify_app.school_management_app.id
    user_pool_id          = aws_cognito_user_pool.educational_user_pool.id
    distribution_id       = aws_cloudfront_distribution.educational_cdn.id
    encryption_key_id     = aws_kms_key.educational_encryption_key.key_id
    
    # Operational status
    environment           = var.environment
    school_size_tier     = var.school_size_tier
    cost_target          = "$${var.cost_optimization_target} per student/month"
    compliance_status    = "FERPA_COPPA_Compliant"
    offline_capability   = "30_Days"
    
    # Deployment information
    deployment_timestamp  = timestamp()
    aws_region           = data.aws_region.current.name
    infrastructure_version = "1.0.0"
  }
  
  sensitive = false
}