# The site's pages, cached at the CDN's edge (S7.2-T1), so a page load doesn't go to the server.
# Caddy sends them with no-cache; the edge keeps them anyway, and browsers still revalidate.
# Every deploy and rollback purges them (deploy/purge-html.sh), so the edge TTL can be long.
#
# Only requests with no query string: a purge by URL can't reach /?url=… copies, and the free plan
# can't leave the query out of the cache key. Those go to the server, as before. /assets/ is left
# out too: its files have a hash in their names and keep the origin's one-year cache. So is
# /_next/, the hashed folder before the Vite build (S7-T15), until no open tab can ask for it.
#
# PURGE must be among the methods: a purge by URL evicts nothing a rule caches unless that rule
# also matches PURGE, while the API still answers success (Cloudflare's single-file purge docs;
# card 296: the home page outlived a deploy's purge). A visitor's own PURGE request gets Caddy's
# 405, and status_code_ttl keeps 4xx answers out of the cache.
locals {
  page_edge_ttl_seconds = 86400
  # -1 is no-store: a 404 or an error is never kept at the edge.
  error_status_no_store = -1
}

resource "cloudflare_ruleset" "cache" {
  zone_id = var.zone_id
  name    = "default"
  kind    = "zone"
  phase   = "http_request_cache_settings"

  rules = [
    {
      description = "Pages"
      expression = join(" and ", [
        "http.host eq \"prrev.you\"",
        "http.request.method in {\"GET\" \"HEAD\" \"PURGE\"}",
        "http.request.uri.query eq \"\"",
        "not starts_with(http.request.uri.path, \"/api/\")",
        "http.request.uri.path ne \"/health\"",
        "not starts_with(http.request.uri.path, \"/assets/\")",
        "not starts_with(http.request.uri.path, \"/_next/\")",
      ])
      action  = "set_cache_settings"
      enabled = true
      action_parameters = {
        cache = true
        edge_ttl = {
          mode    = "override_origin"
          default = local.page_edge_ttl_seconds
          status_code_ttl = [
            {
              status_code_range = { from = 400, to = 599 }
              value             = local.error_status_no_store
            },
          ]
        }
        browser_ttl = { mode = "respect_origin" }
      }
    },
  ]
}
