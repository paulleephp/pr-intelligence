# The zone's TLS settings (S7-T36). Full, as it is live: the CDN encrypts the connection to the
# server but doesn't check its certificate. Moving to Full (strict) is its own step, tested on its
# own, because a certificate the CDN rejects makes every page fail (526). Bot Fight Mode stays off,
# because it can challenge the page's own API calls.

resource "cloudflare_zone_setting" "ssl" {
  zone_id    = var.zone_id
  setting_id = "ssl"
  value      = "full"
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
