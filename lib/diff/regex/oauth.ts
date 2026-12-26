import { verboseRegex } from './verbose'

// R019: an OAuth or OpenID Connect request whose `state` or `nonce` is a fixed value. A fixed
// state removes the login-CSRF protection, a fixed nonce the replay protection.

// A `state=` or `nonce=` query parameter whose whole value is literal.
export const LITERAL_STATE_OR_NONCE = verboseRegex`
  [?&]
  (?: state | nonce ) =
  [\w-]+                            # letters, digits, - and _, so not \${…} or a variable
  (?=                               # and nothing else in the value: then the next parameter,
    [&#"'\`\s]                       #   a fragment, the end of the string or a space
    | $
  )
`

// A parameter only an OAuth or OpenID Connect request has, so `?state=open` elsewhere isn't one.
export const OAUTH_REQUEST_PARAM = verboseRegex`
  [?&]
  (?: client_id | redirect_uri | response_type ) =
`
