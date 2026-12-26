# The records, settings and ruleset were made by hand (S7-T36). The first plan imports them, and
# must show no changes; if it does show one, make the code match what's live, not the other way
# round. These blocks can stay: once a resource is in the state, its import block does nothing.

import {
  to = cloudflare_dns_record.apex
  id = "${var.zone_id}/${var.apex_record_id}"
}

import {
  to = cloudflare_dns_record.www
  id = "${var.zone_id}/${var.www_record_id}"
}

import {
  to = cloudflare_zone_setting.ssl
  id = "${var.zone_id}/ssl"
}

import {
  to = cloudflare_zone_setting.always_use_https
  id = "${var.zone_id}/always_use_https"
}

import {
  to = cloudflare_bot_management.this
  id = var.zone_id
}

import {
  to = cloudflare_ruleset.rate_limit
  id = "zones/${var.zone_id}/${var.rate_limit_ruleset_id}"
}

# Only if the zone already has a cache ruleset (S7.2-T1); otherwise leave cache_ruleset_id unset.
import {
  for_each = var.cache_ruleset_id == null ? [] : [var.cache_ruleset_id]
  to       = cloudflare_ruleset.cache
  id       = "zones/${var.zone_id}/${each.value}"
}
