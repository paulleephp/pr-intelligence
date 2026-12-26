# A backstop against floods on the API (S7-T36). It's looser than the app's own limit, so normal
# visitors still get the app's 429 with its message. The free plan allows one rule, counted per IP
# and per CDN location, over 10 seconds.
locals {
  api_requests_per_period = 20
  api_period_seconds      = 10
  api_block_seconds       = 10
}

resource "cloudflare_ruleset" "rate_limit" {
  zone_id = var.zone_id
  name    = "default"
  kind    = "zone"
  phase   = "http_ratelimit"

  rules = [
    {
      description = "API"
      expression  = "(starts_with(http.request.uri.path, \"/api/\"))"
      action      = "block"
      enabled     = true
      ratelimit = {
        characteristics     = ["ip.src", "cf.colo.id"]
        period              = local.api_period_seconds
        requests_per_period = local.api_requests_per_period
        mitigation_timeout  = local.api_block_seconds
      }
    },
  ]
}
