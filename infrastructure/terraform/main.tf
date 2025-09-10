# =============================================================================
# School Management System Progressive Web Application Infrastructure
# Main Terraform Configuration for AWS Amplify Deployment
# =============================================================================
# Comprehensive AWS infrastructure for educational multi-tenant PWA supporting
# offline-first operations, FERPA/COPPA compliance, cost optimization
# targeting $0.10-0.25 per student monthly, and global CDN distribution
# =============================================================================

terraform {
  required_version = ">= 1.6.0"
  
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.20.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.5.0"
    }
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.4.0"
    }
  }
}

# AWS Provider Configuration with Default Tags
provider "aws" {
  region = var.aws_region
  
  default_tags {
    tags = local.common_tags
  }
}

# =============================================================================
# DATA SOURCES
# =============================================================================

# Current AWS region information
data "aws_region" "current" {}

# Current AWS account identity
data "aws_caller_identity" "current" {}

# CloudFront managed cache policies
data "aws_cloudfront_cache_policy" "disabled" {
  name = "Managed-CachingDisabled"
}

data "aws_cloudfront_cache_policy" "optimized" {
  name = "Managed-CachingOptimized"
}

# CloudFront managed origin request policies
data "aws_cloudfront_origin_request_policy" "cors_s3_origin" {
  name = "Managed-CORS-S3Origin"
}

data "aws_cloudfront_origin_request_policy" "all_viewer" {
  name = "Managed-AllViewer"
}

# =============================================================================
# RANDOM RESOURCES
# =============================================================================

# Random suffix for tenant identification
resource "random_id" "tenant_suffix" {
  byte_length = 4
}

# Random suffix for KMS key identification
resource "random_id" "kms_key_suffix" {
  byte_length = 4
}

# Random suffix for S3 bucket naming
resource "random_id" "bucket_suffix" {
  byte_length = 8
}

# =============================================================================
# LOCAL VALUES
# =============================================================================

locals {
  # Common tags for all resources
  common_tags = {
    Project              = "School Management System"
    ManagedBy           = "Terraform"
    Environment         = var.environment
    ComplianceFramework = "FERPA-COPPA"
    DeploymentModel     = "MultiTenant"
    CostOptimization    = "Educational"
    DataClassification  = "Educational"
    BackupRequired      = "true"
    MonitoringEnabled   = "true"
  }

  # Educational resource prefix for consistent naming
  educational_resource_prefix = "${var.app_name}-${var.environment}-${var.school_size_tier}"

  # Multi-tenant prefix for tenant isolation
  multi_tenant_prefix = "${var.app_name}-tenant-${random_id.tenant_suffix.hex}"

  # Compliance-specific prefix
  compliance_prefix = "${var.app_name}-compliance-${var.environment}"

  # PWA build specification for Amplify
  pwa_build_spec = yamlencode({
    version = "1.0"
    frontend = {
      phases = {
        preBuild = {
          commands = [
            "npm ci",
            "npm run test:ci",
            "npm run lint",
            "npm run accessibility:check"
          ]
        }
        build = {
          commands = [
            "npm run build",
            "npm run pwa:audit",
            "npm run compliance:check"
          ]
        }
      }
      artifacts = {
        baseDirectory = "build"
        files = ["**/*"]
      }
      cache = {
        paths = ["node_modules/**/*"]
      }
    }
  })

  # Educational environment variables for PWA
  educational_environment_variables = {
    REACT_APP_AWS_REGION                = data.aws_region.current.name
    REACT_APP_AMPLIFY_APP_ID           = aws_amplify_app.school_management_app.id
    REACT_APP_COGNITO_USER_POOL_ID     = aws_cognito_user_pool.educational_user_pool.id
    REACT_APP_COGNITO_USER_POOL_CLIENT_ID = aws_cognito_user_pool_client.educational_app_client.id
    REACT_APP_S3_BUCKET                = aws_s3_bucket.educational_storage.bucket
    REACT_APP_CLOUDFRONT_DOMAIN        = aws_cloudfront_distribution.educational_cdn.domain_name
    REACT_APP_API_URL                  = "https://${aws_amplify_app.school_management_app.default_domain}/api"
    REACT_APP_APP_VERSION              = var.app_version
    REACT_APP_ENVIRONMENT              = var.environment
    REACT_APP_SCHOOL_SIZE_TIER         = var.school_size_tier
    REACT_APP_COMPLIANCE_MODE          = "FERPA_COPPA"
    REACT_APP_OFFLINE_DAYS             = "30"
  }

  # CloudFront cache behaviors for PWA optimization
  cloudfront_cache_behaviors = [
    {
      path_pattern                 = "/sw.js"
      target_origin_id            = "Educational-S3-Origin"
      cache_policy_id             = data.aws_cloudfront_cache_policy.disabled.id
      origin_request_policy_id    = data.aws_cloudfront_origin_request_policy.cors_s3_origin.id
      response_headers_policy_id  = aws_cloudfront_response_headers_policy.educational_security_headers.id
      viewer_protocol_policy      = "redirect-to-https"
      allowed_methods             = ["GET", "HEAD", "OPTIONS"]
      cached_methods              = ["GET", "HEAD"]
      compress                    = true
    },
    {
      path_pattern                 = "/manifest.json"
      target_origin_id            = "Educational-S3-Origin"
      cache_policy_id             = data.aws_cloudfront_cache_policy.optimized.id
      origin_request_policy_id    = data.aws_cloudfront_origin_request_policy.cors_s3_origin.id
      response_headers_policy_id  = aws_cloudfront_response_headers_policy.educational_security_headers.id
      viewer_protocol_policy      = "redirect-to-https"
      allowed_methods             = ["GET", "HEAD", "OPTIONS"]
      cached_methods              = ["GET", "HEAD"]
      compress                    = true
    },
    {
      path_pattern                 = "/api/*"
      target_origin_id            = "Educational-API-Origin"
      cache_policy_id             = data.aws_cloudfront_cache_policy.disabled.id
      origin_request_policy_id    = data.aws_cloudfront_origin_request_policy.all_viewer.id
      response_headers_policy_id  = aws_cloudfront_response_headers_policy.educational_security_headers.id
      viewer_protocol_policy      = "redirect-to-https"
      allowed_methods             = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
      cached_methods              = ["GET", "HEAD"]
      compress                    = true
    },
    {
      path_pattern                 = "/static/*"
      target_origin_id            = "Educational-S3-Origin"
      cache_policy_id             = data.aws_cloudfront_cache_policy.optimized.id
      origin_request_policy_id    = data.aws_cloudfront_origin_request_policy.cors_s3_origin.id
      response_headers_policy_id  = aws_cloudfront_response_headers_policy.educational_security_headers.id
      viewer_protocol_policy      = "redirect-to-https"
      allowed_methods             = ["GET", "HEAD", "OPTIONS"]
      cached_methods              = ["GET", "HEAD"]
      compress                    = true
    }
  ]

  # Educational storage lifecycle configuration
  educational_storage_lifecycle = [
    {
      id     = "educational_data_lifecycle"
      status = "Enabled"
      transition = [
        {
          days          = 30
          storage_class = "STANDARD_IA"
        },
        {
          days          = 90
          storage_class = "GLACIER"
        },
        {
          days          = 365
          storage_class = "DEEP_ARCHIVE"
        }
      ]
      expiration = {
        days = var.data_retention_policies.student_records_years * 365
      }
    }
  ]

  # Lambda environment variables
  educational_lambda_environment = {
    ENVIRONMENT                     = var.environment
    AWS_REGION                     = data.aws_region.current.name
    DYNAMODB_TABLE_EDUCATIONAL_DATA = aws_dynamodb_table.educational_data.name
    DYNAMODB_TABLE_AUDIT_LOGS      = aws_dynamodb_table.audit_logs.name
    S3_BUCKET_EDUCATIONAL_STORAGE  = aws_s3_bucket.educational_storage.bucket
    S3_BUCKET_STUDENT_PHOTOS       = aws_s3_bucket.student_photos.bucket
    KMS_KEY_ID                     = aws_kms_key.educational_encryption_key.key_id
    COGNITO_USER_POOL_ID          = aws_cognito_user_pool.educational_user_pool.id
    SCHOOL_SIZE_TIER              = var.school_size_tier
    COMPLIANCE_MODE               = "FERPA_COPPA"
    OFFLINE_SYNC_ENABLED          = "true"
    MULTI_TENANT_MODE             = var.enable_multi_tenant
    COST_OPTIMIZATION_TARGET      = var.cost_optimization_target
  }
}

# =============================================================================
# AWS AMPLIFY INFRASTRUCTURE
# =============================================================================

# Main Amplify application for PWA hosting
resource "aws_amplify_app" "school_management_app" {
  name                          = local.educational_resource_prefix
  description                   = "School Management System Progressive Web Application with offline-first capabilities"
  repository                    = var.github_repository
  oauth_token                   = var.github_oauth_token
  platform                      = "WEB"
  build_spec                    = local.pwa_build_spec
  environment_variables         = local.educational_environment_variables
  enable_auto_build_on_push     = true
  enable_branch_auto_build      = true
  enable_branch_auto_deletion   = false
  enable_basic_auth             = false

  # PWA-specific custom rules for routing
  custom_rules {
    source = "/sw.js"
    target = "/sw.js"
    status = "200"
  }

  custom_rules {
    source = "/manifest.json"
    target = "/manifest.json"
    status = "200"
  }

  custom_rules {
    source = "</^[^.]+$|\\.(?!(css|gif|ico|jpg|jpeg|js|png|txt|svg|woff|ttf|map|json)$)([^.]*$)/>"
    target = "/index.html"
    status = "200"
  }

  tags = local.common_tags
}

# Production branch configuration
resource "aws_amplify_branch" "main_branch" {
  app_id              = aws_amplify_app.school_management_app.id
  branch_name         = "main"
  description         = "Production branch for School Management System"
  display_name        = "Production"
  enable_auto_build   = true
  enable_basic_auth   = false
  enable_notification = true
  enable_performance_mode = true
  framework           = "React"
  stage              = "PRODUCTION"
  environment_variables = local.educational_environment_variables

  tags = local.common_tags
}

# Development branch configuration
resource "aws_amplify_branch" "develop_branch" {
  app_id              = aws_amplify_app.school_management_app.id
  branch_name         = "develop"
  description         = "Development branch for School Management System"
  display_name        = "Development"
  enable_auto_build   = true
  enable_basic_auth   = false
  enable_notification = false
  enable_performance_mode = false
  framework           = "React"
  stage              = "DEVELOPMENT"
  environment_variables = merge(local.educational_environment_variables, {
    REACT_APP_ENVIRONMENT = "development"
  })

  tags = local.common_tags
}

# =============================================================================
# CLOUDFRONT CDN INFRASTRUCTURE
# =============================================================================

# Origin Access Identity for S3 bucket access
resource "aws_cloudfront_origin_access_identity" "educational_oai" {
  comment = "OAI for Educational S3 bucket access"
}

# Security headers policy for educational compliance
resource "aws_cloudfront_response_headers_policy" "educational_security_headers" {
  name    = "${local.educational_resource_prefix}-security-headers"
  comment = "Security headers for educational PWA compliance"

  security_headers_config {
    strict_transport_security {
      access_control_max_age_sec = 31536000
      include_subdomains         = true
      override                   = true
    }
    content_type_options {
      override = true
    }
    frame_options {
      frame_option = "SAMEORIGIN"
      override     = true
    }
    referrer_policy {
      referrer_policy = "strict-origin-when-cross-origin"
      override        = true
    }
  }

  custom_headers_config {
    items {
      header   = "X-Educational-Compliance"
      value    = "FERPA-COPPA"
      override = true
    }
    items {
      header   = "X-PWA-Enabled"
      value    = "true"
      override = true
    }
  }
}

# CloudFront distribution for global PWA delivery
resource "aws_cloudfront_distribution" "educational_cdn" {
  enabled             = true
  is_ipv6_enabled     = var.enable_ipv6
  comment             = "Educational PWA Distribution for School Management System"
  default_root_object = "index.html"
  price_class         = var.cloudfront_price_class
  aliases             = var.domain_name != null ? [var.domain_name] : []
  web_acl_id          = aws_wafv2_web_acl.educational_protection.arn

  # Amplify origin
  origin {
    domain_name = aws_amplify_app.school_management_app.default_domain
    origin_id   = "Educational-Amplify-Origin"
    origin_path = ""

    custom_origin_config {
      http_port                = 80
      https_port               = 443
      origin_protocol_policy   = "https-only"
      origin_ssl_protocols     = ["TLSv1.2"]
      origin_keepalive_timeout = 5
      origin_read_timeout      = 30
    }
  }

  # S3 origin for static assets
  origin {
    domain_name = aws_s3_bucket.educational_storage.bucket_regional_domain_name
    origin_id   = "Educational-S3-Origin"
    origin_path = ""

    s3_origin_config {
      origin_access_identity = aws_cloudfront_origin_access_identity.educational_oai.cloudfront_access_identity_path
    }
  }

  # Default cache behavior
  default_cache_behavior {
    target_origin_id         = "Educational-Amplify-Origin"
    cache_policy_id          = data.aws_cloudfront_cache_policy.optimized.id
    origin_request_policy_id = data.aws_cloudfront_origin_request_policy.all_viewer.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.educational_security_headers.id
    viewer_protocol_policy   = "redirect-to-https"
    allowed_methods          = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
    cached_methods           = ["GET", "HEAD"]
    compress                 = true
    field_level_encryption_id = ""
    smooth_streaming         = false
    trusted_signers          = []
    trusted_key_groups       = []
  }

  # Ordered cache behaviors for PWA optimization
  dynamic "ordered_cache_behavior" {
    for_each = local.cloudfront_cache_behaviors
    content {
      path_pattern                = ordered_cache_behavior.value.path_pattern
      target_origin_id           = ordered_cache_behavior.value.target_origin_id
      cache_policy_id            = ordered_cache_behavior.value.cache_policy_id
      origin_request_policy_id   = ordered_cache_behavior.value.origin_request_policy_id
      response_headers_policy_id = ordered_cache_behavior.value.response_headers_policy_id
      viewer_protocol_policy     = ordered_cache_behavior.value.viewer_protocol_policy
      allowed_methods            = ordered_cache_behavior.value.allowed_methods
      cached_methods             = ordered_cache_behavior.value.cached_methods
      compress                   = ordered_cache_behavior.value.compress
    }
  }

  # Custom error responses for PWA routing
  custom_error_response {
    error_code            = 403
    response_code         = 200
    response_page_path    = "/index.html"
    error_caching_min_ttl = 300
  }

  custom_error_response {
    error_code            = 404
    response_code         = 200
    response_page_path    = "/index.html"
    error_caching_min_ttl = 300
  }

  # Geographic restrictions
  restrictions {
    geo_restriction {
      restriction_type = var.enable_geo_restriction ? "whitelist" : "none"
      locations        = var.allowed_countries
    }
  }

  # SSL/TLS certificate configuration
  viewer_certificate {
    cloudfront_default_certificate = var.domain_name == null
    acm_certificate_arn            = var.domain_name != null ? aws_acm_certificate.educational_ssl[0].arn : null
    ssl_support_method             = var.domain_name != null ? "sni-only" : null
    minimum_protocol_version       = "TLSv1.2_2021"
  }

  tags = local.common_tags
}

# SSL Certificate for custom domain (optional)
resource "aws_acm_certificate" "educational_ssl" {
  count             = var.domain_name != null ? 1 : 0
  domain_name       = var.domain_name
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }

  tags = local.common_tags
}

# =============================================================================
# AUTHENTICATION INFRASTRUCTURE
# =============================================================================

# Cognito User Pool for educational authentication
resource "aws_cognito_user_pool" "educational_user_pool" {
  name                = "${local.educational_resource_prefix}-user-pool"
  alias_attributes    = ["email"]
  auto_verified_attributes = ["email"]

  username_configuration {
    case_sensitive = false
  }

  password_policy {
    minimum_length                   = var.password_policy.min_length
    require_lowercase                = var.password_policy.require_lowercase
    require_numbers                  = var.password_policy.require_numbers
    require_symbols                  = var.password_policy.require_symbols
    require_uppercase                = var.password_policy.require_uppercase
    temporary_password_validity_days = 7
  }

  mfa_configuration = var.enable_mfa ? "OPTIONAL" : "OFF"

  account_recovery_setting {
    recovery_mechanism {
      name     = "verified_email"
      priority = 1
    }
  }

  admin_create_user_config {
    allow_admin_create_user_only = false
    invite_message_template {
      email_message = "Welcome to the School Management System! Your username is {username} and temporary password is {####}"
      email_subject = "School Management System - Welcome"
      sms_message   = "Your School Management System username is {username} and temporary password is {####}"
    }
  }

  device_configuration {
    challenge_required_on_new_device      = true
    device_only_remembered_on_user_prompt = true
  }

  user_attribute_update_settings {
    attributes_require_verification_before_update = ["email"]
  }

  verification_message_template {
    default_email_option = "CONFIRM_WITH_CODE"
    email_message        = "Your School Management System verification code is {####}"
    email_subject        = "School Management System Email Verification"
  }

  # Educational user attributes schema
  schema {
    attribute_data_type      = "String"
    name                    = "email"
    required                = true
    mutable                 = true
  }

  schema {
    attribute_data_type      = "String"
    name                    = "given_name"
    required                = true
    mutable                 = true
  }

  schema {
    attribute_data_type      = "String"
    name                    = "family_name"
    required                = true
    mutable                 = true
  }

  schema {
    attribute_data_type        = "String"
    name                      = "role"
    required                  = false
    mutable                   = true
    developer_only_attribute  = false
  }

  schema {
    attribute_data_type        = "String"
    name                      = "school_id"
    required                  = false
    mutable                   = true
    developer_only_attribute  = false
  }

  schema {
    attribute_data_type        = "String"
    name                      = "district_id"
    required                  = false
    mutable                   = true
    developer_only_attribute  = false
  }

  tags = local.common_tags
}

# Cognito User Pool Client
resource "aws_cognito_user_pool_client" "educational_app_client" {
  name         = "${local.educational_resource_prefix}-app-client"
  user_pool_id = aws_cognito_user_pool.educational_user_pool.id

  generate_secret                      = false
  refresh_token_validity               = 30
  access_token_validity                = var.session_timeout_hours
  id_token_validity                    = var.session_timeout_hours
  token_validity_units {
    access_token  = "hours"
    id_token      = "hours"
    refresh_token = "days"
  }

  explicit_auth_flows = [
    "ADMIN_NO_SRP_AUTH",
    "USER_PASSWORD_AUTH",
    "ALLOW_REFRESH_TOKEN_AUTH",
    "ALLOW_USER_SRP_AUTH"
  ]

  supported_identity_providers                = ["COGNITO"]
  prevent_user_existence_errors              = "ENABLED"
  enable_token_revocation                    = true
  enable_propagate_additional_user_context_data = false
}

# Educational user groups for RBAC
resource "aws_cognito_user_group" "district_admin_group" {
  name         = "DISTRICT_ADMIN"
  user_pool_id = aws_cognito_user_pool.educational_user_pool.id
  description  = "District and national level administrators with full system access"
  precedence   = 1
  role_arn     = aws_iam_role.district_admin_role.arn
}

resource "aws_cognito_user_group" "principal_group" {
  name         = "PRINCIPAL"
  user_pool_id = aws_cognito_user_pool.educational_user_pool.id
  description  = "School principals with school-wide management access"
  precedence   = 2
  role_arn     = aws_iam_role.principal_role.arn
}

resource "aws_cognito_user_group" "teacher_group" {
  name         = "TEACHER"
  user_pool_id = aws_cognito_user_pool.educational_user_pool.id
  description  = "Teachers with class and student management access"
  precedence   = 3
  role_arn     = aws_iam_role.teacher_role.arn
}

resource "aws_cognito_user_group" "supply_officer_group" {
  name         = "SUPPLY_OFFICER"
  user_pool_id = aws_cognito_user_pool.educational_user_pool.id
  description  = "Supply officers with inventory and asset management access"
  precedence   = 4
  role_arn     = aws_iam_role.supply_officer_role.arn
}

# =============================================================================
# STORAGE INFRASTRUCTURE
# =============================================================================

# Primary educational storage bucket
resource "aws_s3_bucket" "educational_storage" {
  bucket = "${local.educational_resource_prefix}-storage-${random_id.bucket_suffix.hex}"
  tags   = local.common_tags
}

# Student photos storage bucket
resource "aws_s3_bucket" "student_photos" {
  bucket = "${local.educational_resource_prefix}-photos-${random_id.bucket_suffix.hex}"
  tags   = local.common_tags
}

# Educational documents storage bucket
resource "aws_s3_bucket" "educational_documents" {
  bucket = "${local.educational_resource_prefix}-documents-${random_id.bucket_suffix.hex}"
  tags   = local.common_tags
}

# System backups storage bucket
resource "aws_s3_bucket" "system_backups" {
  bucket = "${local.educational_resource_prefix}-backups-${random_id.bucket_suffix.hex}"
  tags   = local.common_tags
}

# S3 bucket versioning configurations
resource "aws_s3_bucket_versioning" "educational_storage_versioning" {
  bucket = aws_s3_bucket.educational_storage.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_versioning" "student_photos_versioning" {
  bucket = aws_s3_bucket.student_photos.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_versioning" "educational_documents_versioning" {
  bucket = aws_s3_bucket.educational_documents.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_versioning" "system_backups_versioning" {
  bucket = aws_s3_bucket.system_backups.id
  versioning_configuration {
    status = "Enabled"
  }
}

# S3 bucket encryption configurations
resource "aws_s3_bucket_server_side_encryption_configuration" "educational_storage_encryption" {
  bucket = aws_s3_bucket.educational_storage.id

  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.educational_encryption_key.arn
      sse_algorithm     = "aws:kms"
    }
    bucket_key_enabled = true
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "student_photos_encryption" {
  bucket = aws_s3_bucket.student_photos.id

  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.educational_encryption_key.arn
      sse_algorithm     = "aws:kms"
    }
    bucket_key_enabled = true
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "educational_documents_encryption" {
  bucket = aws_s3_bucket.educational_documents.id

  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.educational_encryption_key.arn
      sse_algorithm     = "aws:kms"
    }
    bucket_key_enabled = true
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "system_backups_encryption" {
  bucket = aws_s3_bucket.system_backups.id

  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.educational_encryption_key.arn
      sse_algorithm     = "aws:kms"
    }
    bucket_key_enabled = true
  }
}

# S3 lifecycle configurations
resource "aws_s3_bucket_lifecycle_configuration" "educational_storage_lifecycle" {
  bucket = aws_s3_bucket.educational_storage.id

  dynamic "rule" {
    for_each = local.educational_storage_lifecycle
    content {
      id     = rule.value.id
      status = rule.value.status

      dynamic "transition" {
        for_each = rule.value.transition
        content {
          days          = transition.value.days
          storage_class = transition.value.storage_class
        }
      }

      expiration {
        days = rule.value.expiration.days
      }
    }
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "student_photos_lifecycle" {
  bucket = aws_s3_bucket.student_photos.id

  rule {
    id     = "student_photos_lifecycle"
    status = "Enabled"

    transition {
      days          = 30
      storage_class = "STANDARD_IA"
    }

    transition {
      days          = 365
      storage_class = "GLACIER"
    }

    expiration {
      days = var.data_retention_policies.student_records_years * 365
    }
  }
}

# CORS configuration for educational storage
resource "aws_s3_bucket_cors_configuration" "educational_storage_cors" {
  bucket = aws_s3_bucket.educational_storage.id

  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["GET", "PUT", "POST", "DELETE", "HEAD"]
    allowed_origins = ["*"]
    expose_headers  = ["ETag"]
    max_age_seconds = 3600
  }
}

# =============================================================================
# DATABASE INFRASTRUCTURE
# =============================================================================

# Primary educational data DynamoDB table
resource "aws_dynamodb_table" "educational_data" {
  name           = "${local.educational_resource_prefix}-educational-data"
  billing_mode   = "ON_DEMAND"
  hash_key       = "PK"
  range_key      = "SK"
  stream_enabled = true
  stream_view_type = "NEW_AND_OLD_IMAGES"

  attribute {
    name = "PK"
    type = "S"
  }

  attribute {
    name = "SK"
    type = "S"
  }

  attribute {
    name = "GSI1PK"
    type = "S"
  }

  attribute {
    name = "GSI1SK"
    type = "S"
  }

  attribute {
    name = "GSI2PK"
    type = "S"
  }

  attribute {
    name = "GSI2SK"
    type = "S"
  }

  global_secondary_index {
    name            = "GSI1"
    hash_key        = "GSI1PK"
    range_key       = "GSI1SK"
    projection_type = "ALL"
  }

  global_secondary_index {
    name            = "GSI2"
    hash_key        = "GSI2PK"
    range_key       = "GSI2SK"
    projection_type = "ALL"
  }

  server_side_encryption {
    enabled     = true
    kms_key_id  = aws_kms_key.educational_encryption_key.arn
  }

  point_in_time_recovery {
    enabled = true
  }

  tags = local.common_tags
}

# Audit logs DynamoDB table
resource "aws_dynamodb_table" "audit_logs" {
  name           = "${local.educational_resource_prefix}-audit-logs"
  billing_mode   = "ON_DEMAND"
  hash_key       = "PK"
  range_key      = "SK"
  stream_enabled = true
  stream_view_type = "NEW_AND_OLD_IMAGES"

  attribute {
    name = "PK"
    type = "S"
  }

  attribute {
    name = "SK"
    type = "S"
  }

  attribute {
    name = "TimestampGSI"
    type = "S"
  }

  global_secondary_index {
    name            = "TimestampIndex"
    hash_key        = "TimestampGSI"
    range_key       = "SK"
    projection_type = "ALL"
  }

  server_side_encryption {
    enabled     = true
    kms_key_id  = aws_kms_key.educational_encryption_key.arn
  }

  point_in_time_recovery {
    enabled = true
  }

  tags = local.common_tags
}

# =============================================================================
# LAMBDA INFRASTRUCTURE
# =============================================================================

# Archive files for Lambda functions
data "archive_file" "educational_sync_processor" {
  type        = "zip"
  source_dir  = "${path.module}/../../src/lambda/sync-processor"
  output_path = "${path.module}/../../dist/sync-processor.zip"
}

data "archive_file" "educational_compliance_monitor" {
  type        = "zip"
  source_dir  = "${path.module}/../../src/lambda/compliance-monitor"
  output_path = "${path.module}/../../dist/compliance-monitor.zip"
}

data "archive_file" "educational_notification_service" {
  type        = "zip"
  source_dir  = "${path.module}/../../src/lambda/notification-service"
  output_path = "${path.module}/../../dist/notification-service.zip"
}

data "archive_file" "educational_backup_service" {
  type        = "zip"
  source_dir  = "${path.module}/../../src/lambda/backup-service"
  output_path = "${path.module}/../../dist/backup-service.zip"
}

# Educational sync processor Lambda function
resource "aws_lambda_function" "educational_sync_processor" {
  filename         = data.archive_file.educational_sync_processor.output_path
  function_name    = "${local.educational_resource_prefix}-sync-processor"
  role            = aws_iam_role.lambda_execution_role.arn
  handler         = "index.handler"
  source_code_hash = data.archive_file.educational_sync_processor.output_base64sha256
  runtime         = "nodejs18.x"
  memory_size     = 256
  timeout         = 30
  kms_key_arn     = aws_kms_key.educational_encryption_key.arn

  environment {
    variables = local.educational_lambda_environment
  }

  dead_letter_config {
    target_arn = aws_sqs_queue.educational_dlq.arn
  }

  tags = local.common_tags
}

# Educational compliance monitor Lambda function
resource "aws_lambda_function" "educational_compliance_monitor" {
  filename         = data.archive_file.educational_compliance_monitor.output_path
  function_name    = "${local.educational_resource_prefix}-compliance-monitor"
  role            = aws_iam_role.lambda_execution_role.arn
  handler         = "index.handler"
  source_code_hash = data.archive_file.educational_compliance_monitor.output_base64sha256
  runtime         = "nodejs18.x"
  memory_size     = 512
  timeout         = 60
  kms_key_arn     = aws_kms_key.educational_encryption_key.arn

  environment {
    variables = merge(local.educational_lambda_environment, {
      COMPLIANCE_FRAMEWORKS = jsonencode(var.compliance_frameworks)
    })
  }

  tags = local.common_tags
}

# Educational notification service Lambda function
resource "aws_lambda_function" "educational_notification_service" {
  filename         = data.archive_file.educational_notification_service.output_path
  function_name    = "${local.educational_resource_prefix}-notification-service"
  role            = aws_iam_role.lambda_execution_role.arn
  handler         = "index.handler"
  source_code_hash = data.archive_file.educational_notification_service.output_base64sha256
  runtime         = "nodejs18.x"
  memory_size     = 256
  timeout         = 30
  kms_key_arn     = aws_kms_key.educational_encryption_key.arn

  environment {
    variables = merge(local.educational_lambda_environment, {
      SNS_TOPIC_ARN = aws_sns_topic.educational_alerts.arn
    })
  }

  tags = local.common_tags
}

# Educational backup service Lambda function
resource "aws_lambda_function" "educational_backup_service" {
  filename         = data.archive_file.educational_backup_service.output_path
  function_name    = "${local.educational_resource_prefix}-backup-service"
  role            = aws_iam_role.lambda_execution_role.arn
  handler         = "index.handler"
  source_code_hash = data.archive_file.educational_backup_service.output_base64sha256
  runtime         = "nodejs18.x"
  memory_size     = 1024
  timeout         = 300
  kms_key_arn     = aws_kms_key.educational_encryption_key.arn

  environment {
    variables = merge(local.educational_lambda_environment, {
      BACKUP_BUCKET = aws_s3_bucket.system_backups.bucket
    })
  }

  tags = local.common_tags
}

# Dead letter queue for Lambda functions
resource "aws_sqs_queue" "educational_dlq" {
  name                      = "${local.educational_resource_prefix}-dlq"
  message_retention_seconds = 1209600 # 14 days
  kms_master_key_id        = aws_kms_key.educational_encryption_key.id

  tags = local.common_tags
}

# =============================================================================
# SECURITY INFRASTRUCTURE
# =============================================================================

# KMS key for educational data encryption
resource "aws_kms_key" "educational_encryption_key" {
  description             = "KMS key for educational data encryption with FERPA compliance"
  key_usage              = "ENCRYPT_DECRYPT"
  key_spec               = "SYMMETRIC_DEFAULT"
  enable_key_rotation    = true
  deletion_window_in_days = 30

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "Enable IAM User Permissions"
        Effect = "Allow"
        Principal = {
          AWS = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:root"
        }
        Action   = "kms:*"
        Resource = "*"
      },
      {
        Sid    = "Allow Educational Services"
        Effect = "Allow"
        Principal = {
          Service = [
            "s3.amazonaws.com",
            "dynamodb.amazonaws.com",
            "lambda.amazonaws.com",
            "amplify.amazonaws.com"
          ]
        }
        Action = [
          "kms:Decrypt",
          "kms:GenerateDataKey*",
          "kms:DescribeKey"
        ]
        Resource = "*"
      }
    ]
  })

  tags = local.common_tags
}

# KMS key alias for easier reference
resource "aws_kms_alias" "educational_encryption_key_alias" {
  name          = "alias/${local.educational_resource_prefix}-encryption"
  target_key_id = aws_kms_key.educational_encryption_key.key_id
}

# WAF Web ACL for educational protection
resource "aws_wafv2_web_acl" "educational_protection" {
  name        = "${local.educational_resource_prefix}-protection"
  description = "WAF protection for educational PWA with rate limiting and threat protection"
  scope       = "CLOUDFRONT"

  default_action {
    allow {}
  }

  # Educational rate limiting rule
  rule {
    name     = "EducationalRateLimitRule"
    priority = 1

    action {
      block {}
    }

    statement {
      rate_based_statement {
        limit              = var.waf_rate_limit
        aggregate_key_type = "IP"
      }
    }

    visibility_config {
      sampled_requests_enabled   = true
      cloudwatch_metrics_enabled = true
      metric_name                = "EducationalRateLimitRule"
    }
  }

  # Geographic blocking rule
  rule {
    name     = "EducationalGeoBlockingRule"
    priority = 2

    action {
      block {}
    }

    statement {
      geo_match_statement {
        country_codes = var.blocked_countries
      }
    }

    visibility_config {
      sampled_requests_enabled   = true
      cloudwatch_metrics_enabled = true
      metric_name                = "EducationalGeoBlockingRule"
    }
  }

  # AWS Managed Rules Common Rule Set
  rule {
    name     = "AWSManagedRulesCommonRuleSet"
    priority = 10

    override_action {
      none {}
    }

    statement {
      managed_rule_group_statement {
        name        = "AWSManagedRulesCommonRuleSet"
        vendor_name = "AWS"
      }
    }

    visibility_config {
      sampled_requests_enabled   = true
      cloudwatch_metrics_enabled = true
      metric_name                = "CommonRuleSetMetric"
    }
  }

  visibility_config {
    sampled_requests_enabled   = true
    cloudwatch_metrics_enabled = true
    metric_name                = "EducationalWebACL"
  }

  tags = local.common_tags
}

# =============================================================================
# IAM INFRASTRUCTURE
# =============================================================================

# District admin IAM role
resource "aws_iam_role" "district_admin_role" {
  name        = "${local.educational_resource_prefix}-district-admin-role"
  description = "IAM role for district and national administrators with full system access"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRoleWithWebIdentity"
        Effect = "Allow"
        Principal = {
          Federated = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:oidc-provider/cognito-idp.${data.aws_region.current.name}.amazonaws.com/${aws_cognito_user_pool.educational_user_pool.id}"
        }
        Condition = {
          StringEquals = {
            "cognito-identity.amazonaws.com:aud" = aws_cognito_user_pool.educational_user_pool.id
          }
        }
      }
    ]
  })

  tags = local.common_tags
}

# Principal IAM role
resource "aws_iam_role" "principal_role" {
  name        = "${local.educational_resource_prefix}-principal-role"
  description = "IAM role for school principals with school-wide management access"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRoleWithWebIdentity"
        Effect = "Allow"
        Principal = {
          Federated = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:oidc-provider/cognito-idp.${data.aws_region.current.name}.amazonaws.com/${aws_cognito_user_pool.educational_user_pool.id}"
        }
        Condition = {
          StringEquals = {
            "cognito-identity.amazonaws.com:aud" = aws_cognito_user_pool.educational_user_pool.id
          }
        }
      }
    ]
  })

  tags = local.common_tags
}

# Teacher IAM role
resource "aws_iam_role" "teacher_role" {
  name        = "${local.educational_resource_prefix}-teacher-role"
  description = "IAM role for teachers with class and student management access"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRoleWithWebIdentity"
        Effect = "Allow"
        Principal = {
          Federated = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:oidc-provider/cognito-idp.${data.aws_region.current.name}.amazonaws.com/${aws_cognito_user_pool.educational_user_pool.id}"
        }
        Condition = {
          StringEquals = {
            "cognito-identity.amazonaws.com:aud" = aws_cognito_user_pool.educational_user_pool.id
          }
        }
      }
    ]
  })

  tags = local.common_tags
}

# Supply officer IAM role
resource "aws_iam_role" "supply_officer_role" {
  name        = "${local.educational_resource_prefix}-supply-officer-role"
  description = "IAM role for supply officers with inventory and asset management access"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRoleWithWebIdentity"
        Effect = "Allow"
        Principal = {
          Federated = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:oidc-provider/cognito-idp.${data.aws_region.current.name}.amazonaws.com/${aws_cognito_user_pool.educational_user_pool.id}"
        }
        Condition = {
          StringEquals = {
            "cognito-identity.amazonaws.com:aud" = aws_cognito_user_pool.educational_user_pool.id
          }
        }
      }
    ]
  })

  tags = local.common_tags
}

# Lambda execution role
resource "aws_iam_role" "lambda_execution_role" {
  name        = "${local.educational_resource_prefix}-lambda-execution-role"
  description = "IAM role for Lambda function execution with educational services access"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "lambda.amazonaws.com"
        }
      }
    ]
  })

  tags = local.common_tags
}

# Lambda execution policy
resource "aws_iam_role_policy_attachment" "lambda_basic_execution" {
  role       = aws_iam_role.lambda_execution_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# Lambda DynamoDB access policy
resource "aws_iam_role_policy" "lambda_dynamodb_policy" {
  name = "${local.educational_resource_prefix}-lambda-dynamodb-policy"
  role = aws_iam_role.lambda_execution_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem",
          "dynamodb:PutItem",
          "dynamodb:UpdateItem",
          "dynamodb:DeleteItem",
          "dynamodb:Query",
          "dynamodb:Scan",
          "dynamodb:BatchGetItem",
          "dynamodb:BatchWriteItem"
        ]
        Resource = [
          aws_dynamodb_table.educational_data.arn,
          "${aws_dynamodb_table.educational_data.arn}/index/*",
          aws_dynamodb_table.audit_logs.arn,
          "${aws_dynamodb_table.audit_logs.arn}/index/*"
        ]
      }
    ]
  })
}

# =============================================================================
# MONITORING INFRASTRUCTURE
# =============================================================================

# CloudWatch dashboard for educational monitoring
resource "aws_cloudwatch_dashboard" "educational_monitoring" {
  dashboard_name = "${local.educational_resource_prefix}-monitoring"

  dashboard_body = jsonencode({
    widgets = [
      {
        type   = "metric"
        x      = 0
        y      = 0
        width  = 12
        height = 6
        properties = {
          metrics = [
            ["AWS/Amplify", "Requests", "App", aws_amplify_app.school_management_app.name],
            ["AWS/CloudFront", "Requests", "DistributionId", aws_cloudfront_distribution.educational_cdn.id],
            ["AWS/DynamoDB", "ConsumedReadCapacityUnits", "TableName", aws_dynamodb_table.educational_data.name],
            ["AWS/S3", "BucketRequests", "BucketName", aws_s3_bucket.educational_storage.bucket, "FilterId", "EntireBucket"]
          ]
          period = 300
          stat   = "Sum"
          region = data.aws_region.current.name
          title  = "Educational System Request Metrics"
          view   = "timeSeries"
          stacked = false
        }
      }
    ]
  })
}

# CloudWatch log groups
resource "aws_cloudwatch_log_group" "educational_application_logs" {
  name              = "/aws/amplify/${aws_amplify_app.school_management_app.name}"
  retention_in_days = var.log_retention_days
  kms_key_id        = aws_kms_key.educational_encryption_key.arn

  tags = local.common_tags
}

resource "aws_cloudwatch_log_group" "educational_audit_logs" {
  name              = "/educational/audit-logs"
  retention_in_days = var.data_retention_policies.audit_logs_years * 365
  kms_key_id        = aws_kms_key.educational_encryption_key.arn

  tags = local.common_tags
}

# CloudWatch metric alarms
resource "aws_cloudwatch_metric_alarm" "educational_app_error_rate" {
  alarm_name          = "${local.educational_resource_prefix}-app-error-rate"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "4xxErrorRate"
  namespace           = "AWS/Amplify"
  period              = "300"
  statistic           = "Average"
  threshold           = "5.0"
  alarm_description   = "Educational application error rate is too high"
  alarm_actions       = [aws_sns_topic.educational_alerts.arn]

  dimensions = {
    App = aws_amplify_app.school_management_app.name
  }

  tags = local.common_tags
}

resource "aws_cloudwatch_metric_alarm" "educational_cloudfront_error_rate" {
  alarm_name          = "${local.educational_resource_prefix}-cloudfront-error-rate"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "4xxErrorRate"
  namespace           = "AWS/CloudFront"
  period              = "300"
  statistic           = "Average"
  threshold           = "5.0"
  alarm_description   = "Educational CloudFront error rate is too high"
  alarm_actions       = [aws_sns_topic.educational_alerts.arn]

  dimensions = {
    DistributionId = aws_cloudfront_distribution.educational_cdn.id
  }

  tags = local.common_tags
}

# SNS topic for educational alerts
resource "aws_sns_topic" "educational_alerts" {
  name              = "${local.educational_resource_prefix}-alerts"
  description       = "SNS topic for educational system alerts and notifications"
  kms_master_key_id = aws_kms_key.educational_encryption_key.id

  tags = local.common_tags
}

# =============================================================================
# OUTPUT VALUES
# =============================================================================

# Amplify outputs
output "amplify_app_url" {
  value       = "https://${aws_amplify_app.school_management_app.default_domain}"
  description = "Primary URL for the School Management System PWA"
}

output "amplify_app_id" {
  value       = aws_amplify_app.school_management_app.id
  description = "AWS Amplify application identifier for CI/CD integration"
}

# CloudFront outputs
output "cloudfront_distribution_domain" {
  value       = aws_cloudfront_distribution.educational_cdn.domain_name
  description = "CloudFront CDN domain name for global educational content distribution"
}

output "cloudfront_distribution_id" {
  value       = aws_cloudfront_distribution.educational_cdn.id
  description = "CloudFront distribution ID for cache invalidation and monitoring"
}

# Authentication outputs
output "cognito_user_pool_id" {
  value       = aws_cognito_user_pool.educational_user_pool.id
  description = "Cognito User Pool ID for educational authentication (REACT_APP_COGNITO_USER_POOL_ID)"
}

output "cognito_user_pool_client_id" {
  value       = aws_cognito_user_pool_client.educational_app_client.id
  description = "Cognito User Pool Client ID for PWA authentication (REACT_APP_COGNITO_USER_POOL_CLIENT_ID)"
}

# Storage outputs
output "educational_storage_buckets" {
  value = {
    primary_storage        = aws_s3_bucket.educational_storage.bucket
    student_photos        = aws_s3_bucket.student_photos.bucket
    educational_documents = aws_s3_bucket.educational_documents.bucket
    system_backups       = aws_s3_bucket.system_backups.bucket
  }
  description = "Map of S3 bucket names for different educational data types"
}

# Security outputs
output "educational_encryption_key_id" {
  value       = aws_kms_key.educational_encryption_key.key_id
  description = "KMS key ID for educational data encryption (client-side encryption key reference)"
}

output "educational_iam_roles" {
  value = {
    district_admin = aws_iam_role.district_admin_role.arn
    principal      = aws_iam_role.principal_role.arn
    teacher        = aws_iam_role.teacher_role.arn
    supply_officer = aws_iam_role.supply_officer_role.arn
  }
  description = "Map of educational IAM role ARNs for Cognito group assignment"
}

# Monitoring outputs
output "cloudwatch_dashboard_url" {
  value       = "https://${data.aws_region.current.name}.console.aws.amazon.com/cloudwatch/home?region=${data.aws_region.current.name}#dashboards:name=${aws_cloudwatch_dashboard.educational_monitoring.dashboard_name}"
  description = "CloudWatch dashboard URL for educational system monitoring"
}

output "sns_alerts_topic_arn" {
  value       = aws_sns_topic.educational_alerts.arn
  description = "SNS topic ARN for educational system alerts and notifications"
}