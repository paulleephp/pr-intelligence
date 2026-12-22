# All set in a gitignored terraform.tfvars (terraform.tfvars.example). None of them goes in the repo.

variable "zone_id" {
  description = "The site's zone ID."
  type        = string
}

variable "server_ipv4" {
  description = "The server's IPv4 address, the content of the apex and www records."
  type        = string

  validation {
    condition     = can(cidrhost("${var.server_ipv4}/32", 0))
    error_message = "server_ipv4 must be an IPv4 address."
  }
}

variable "apex_record_id" {
  description = "ID of the existing apex A record, for the first import."
  type        = string
}

variable "www_record_id" {
  description = "ID of the existing www A record, for the first import."
  type        = string
}

variable "rate_limit_ruleset_id" {
  description = "ID of the zone's existing http_ratelimit ruleset, for the first import."
  type        = string
}

variable "cache_ruleset_id" {
  description = "ID of the zone's http_request_cache_settings ruleset, if one exists, for its import."
  type        = string
  default     = null
}
