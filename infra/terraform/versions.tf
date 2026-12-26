# The CDN's settings for the site (S7.1-T1). Terraform manages only these; the server is set up by
# infra/ansible. The user runs init, plan and apply (the private DEPLOY.md); agents run fmt and
# validate.
terraform {
  required_version = "~> 1.17"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.30"
    }
  }

  # The state lives in an R2 bucket, never in the repo. The bucket and endpoint come from a
  # gitignored backend.hcl (backend.hcl.example), the keys from AWS_ACCESS_KEY_ID and
  # AWS_SECRET_ACCESS_KEY. The skip_ settings are for R2, which isn't AWS.
  backend "s3" {
    key                         = "prrev/terraform.tfstate"
    region                      = "auto"
    use_path_style              = true
    skip_credentials_validation = true
    skip_metadata_api_check     = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    skip_s3_checksum            = true
  }
}

# The API token comes from CLOUDFLARE_API_TOKEN. It's scoped to this zone only: DNS edit, zone
# settings, rulesets, Cache Rules (S7.2-T1) and Bot Management (for Bot Fight Mode). Purging the
# cache uses a separate token, in the deploy workflows only.
provider "cloudflare" {}
