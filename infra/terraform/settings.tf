# The zone's TLS settings (S7-T36). Full (strict): the CDN checks the origin certificate on the
# server. Bot Fight Mode stays off, because it can challenge the page's own API calls.

resource "cloudflare_zone_setting" "ssl" {
  zone_id    = var.zone_id
  setting_id = "ssl"
  value      = "strict"
}

resource "cloudflare_zone_setting" "always_use_https" {
  zone_id    = var.zone_id
  setting_id = "always_use_https"
  value      = "on"
}

resource "cloudflare_bot_management" "this" {
  zone_id    = var.zone_id
  fight_mode = false
}
