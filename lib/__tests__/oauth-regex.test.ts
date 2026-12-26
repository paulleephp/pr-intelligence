/**
 * R019's regexes (lib/diff/regex/oauth.ts, S7.2-T22): LITERAL_STATE_OR_NONCE, a `state=` or
 * `nonce=` parameter whose whole value is literal, and OAUTH_REQUEST_PARAM, a parameter only an
 * OAuth or OpenID Connect request has. The rule: rules.R019.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { LITERAL_STATE_OR_NONCE, OAUTH_REQUEST_PARAM } from '@/lib/diff/regex/oauth'
import { js } from './fixtures/rules'

describe('LITERAL_STATE_OR_NONCE', () => {
  it.each([
    ['&state=fj8o3n7bdy1op5&nonce=x', '&state=fj8o3n7bdy1op5'],
    ['?nonce=13sfaed52le09&redirect_uri=', '?nonce=13sfaed52le09'],
    ['"/auth?state=fixed"', '?state=fixed'],
    ["'/auth?state=fixed'", '?state=fixed'],
    ['`/auth?state=fixed`', '?state=fixed'],
    ['/auth?state=a-b_c#frag', '?state=a-b_c'],
    ['/auth?state=abc rest', '?state=abc'],
    ['/auth?state=abc', '?state=abc'],
  ])('matches %s, quoting %s', (line, match) => {
    expect(LITERAL_STATE_OR_NONCE.exec(line)?.[0]).toBe(match)
  })

  it.each([
    ['an interpolated value', js('&state=#{crypto.randomUUID()}&')],
    ['a literal then an interpolation', js('&state=abc#{suffix}')],
    ['an empty value before concatenation', "'&state=' + state"],
    ['a value ending in another character', '&state=abc%20def'],
    ['a name that only ends in state', '&appstate=abc&'],
    ['no ? or & before it', 'state=abc&'],
    ['a capitalised name', '&State=abc&'],
    ['a value after a colon', '{ state: "abc" }'],
  ])('does not match %s: %s', (_, line) => {
    expect(LITERAL_STATE_OR_NONCE.test(line)).toBe(false)
  })
})

describe('OAUTH_REQUEST_PARAM', () => {
  it.each(['?client_id=', '&redirect_uri=x', '?response_type=code'])('matches %s', (line) => {
    expect(OAUTH_REQUEST_PARAM.test(line)).toBe(true)
  })

  it.each([
    ['another parameter', '?state=open&per_page=100'],
    ['a name in an object', '{ client_id: id }'],
    ['without ? or &', 'client_id=x'],
    ['a longer name', '&my_client_id=x'],
  ])('does not match %s: %s', (_, line) => {
    expect(OAUTH_REQUEST_PARAM.test(line)).toBe(false)
  })
})
