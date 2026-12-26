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

# A CNAME to the apex, as it was made by hand, so it follows the apex's address.
resource "cloudflare_dns_record" "www" {
  zone_id = var.zone_id
  name    = "www.prrev.you"
  type    = "CNAME"
  content = "prrev.you"
  proxied = true
  ttl     = local.automatic_ttl
}
