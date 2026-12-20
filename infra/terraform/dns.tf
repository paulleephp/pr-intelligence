# The apex and www records, proxied, so visitors reach the CDN and never the server directly.
# Caddy redirects www to the apex.
locals {
  # ttl 1 means "automatic", which proxied records require.
  automatic_ttl = 1
}

resource "cloudflare_dns_record" "apex" {
  zone_id = var.zone_id
  name    = "prrev.you"
  type    = "A"
  content = var.server_ipv4
  proxied = true
  ttl     = local.automatic_ttl
}

resource "cloudflare_dns_record" "www" {
  zone_id = var.zone_id
  name    = "www.prrev.you"
  type    = "A"
  content = var.server_ipv4
  proxied = true
  ttl     = local.automatic_ttl
}
