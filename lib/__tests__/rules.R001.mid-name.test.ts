/**
 * R001 gaps closed in S7-T39 (#185): an auth keyword may also start a Next.js route group
 * (`(auth)/`) or a camelCase word mid-name (`useAuth.ts`), and sign-in and sign-up are keywords.
 * A keyword inside a lowercase word still isn't one (`author.ts`, `mysession.ts`).
 */
import { describe, expect, it } from 'vitest'
import { ruleIds } from './fixtures/rules'

const flags = (filename: string): boolean => ruleIds(filename, 'modified').includes('R001')

describe('R001 - route groups (S7-T39)', () => {
  it.each([
    'app/(auth)/page.tsx',
    'app/(auth)/[id]/page.tsx',
    'app/(sign-in)/page.tsx',
    'app/(Login)/layout.tsx',
    'app/[locale]/(dashboard)/(session)/page.tsx',
  ])('flags %s', (filename) => {
    expect(flags(filename)).toBe(true)
  })

  it.each([
    'app/(marketing)/page.tsx',
    'app/(authors)/page.tsx',
    'app/(shop)/[sessionId]/page.tsx',
    'app/(signing)/page.tsx',
  ])("doesn't flag %s", (filename) => {
    expect(flags(filename)).toBe(false)
  })
})

describe('R001 - a keyword mid-name, after a camelCase capital (S7-T39)', () => {
  it.each([
    'src/useAuth.ts',
    'src/getSession.ts',
    'src/hooks/useAuth.tsx',
    'src/v2Auth.ts',
    'src/requireLogin.ts',
    'src/checkPermissions.ts',
    'src/withOAuth.ts',
    'src/useSignIn.ts',
    // An accepted false alarm (user, 2026-12-18).
    'src/useSessionStorage.ts',
  ])('flags %s', (filename) => {
    expect(flags(filename)).toBe(true)
  })

  it.each([
    'src/getAuthor.ts',
    'src/mysession.ts',
    'src/useauth.ts',
    'src/getAuthority.ts',
    'src/USEAUTH.ts',
    'src/useSessionless.ts',
  ])("doesn't flag %s", (filename) => {
    expect(flags(filename)).toBe(false)
  })
})

describe('R001 - sign-in and sign-up (S7-T39)', () => {
  it.each([
    'src/sign-in/form.tsx',
    'src/signin.ts',
    'src/sign-up/x.ts',
    'src/signup.ts',
    'src/SignInForm.tsx',
    'src/SignUp.tsx',
    'src/pages/sign-in/redirect.ts',
    'app/(auth)/sign-in/[id]/page.tsx',
  ])('flags %s', (filename) => {
    expect(flags(filename)).toBe(true)
  })

  it.each([
    'src/signing/key.ts',
    'src/signage.ts',
    'src/signups-export/x.ts',
    'src/sign/x.ts',
    'src/design-in/x.ts',
  ])("doesn't flag %s", (filename) => {
    expect(flags(filename)).toBe(false)
  })
})

// The new keyword start is for auth only: R014's security keywords still need a path segment.
describe('R014 - unchanged by S7-T39', () => {
  it('flags src/security/x.ts', () => {
    expect(ruleIds('src/security/x.ts', 'modified')).toContain('R014')
  })

  it.each(['src/useSecurity.ts', 'app/(security)/page.tsx'])("doesn't flag %s", (filename) => {
    expect(ruleIds(filename, 'modified')).not.toContain('R014')
  })
})
