/**
 * buildSecretFinding (lib/diff/util/format-data.ts): R03's finding for each kind of secret
 * check. S8-C21 merged four builders into one with a message table; the messages must stay
 * word for word. No rule-eval case reaches the apiKey or ssh message, so this is their check.
 */
import { describe, expect, it } from 'vitest'
import { buildSecretFinding } from '@/lib/diff/util/format-data'
import type { SecretScanType } from '@/lib/types/diff/secret'

const FILE = 'src/config.ts'

describe('buildSecretFinding', () => {
  it.each<[SecretScanType, string, string]>([
    [
      'secret',
      'JWT',
      `JWT found: check whether it's a secret. Public keys, such as a Supabase anon key, are fine.`,
    ],
    ['secret', 'AWS_ACCESS_KEY', 'Potential secret detected: AWS_ACCESS_KEY'],
    ['apiKey', 'stripe_key', 'Potential API key detected: stripe_key'],
    ['password', 'db_password', 'Potential password detected: db_password'],
    ['ssh', 'ssh_key', 'Potential SSH key detected'],
  ])('gives a %s check named %s the message "%s"', (type, pattern, message) => {
    expect(buildSecretFinding(type, FILE, pattern)).toEqual({
      ruleId: 'R03',
      severity: 'critical',
      filename: FILE,
      message,
      evidence: `Pattern found in file: ${FILE}`,
    })
  })
})
