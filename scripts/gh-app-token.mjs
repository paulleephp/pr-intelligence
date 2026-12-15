#!/usr/bin/env node
// Prints a GitHub App installation token for the shared agents' App (S7-T29), and nothing else.
// The settings come from `github_app` in the local agents.yaml (gitignored, main checkout):
// app_id, installation_id and private_key_path. This file holds no secret. Never log, save,
// commit or message the token or the key. A token lasts an hour: make a new one per session or
// push.
//
// Get the token first and stop if that fails (`&&`): with an empty GH_TOKEN, gh and git fall
// back to the user's own login.
//
// gh:
//   t=$(node scripts/gh-app-token.mjs) && GH_TOKEN=$t env -u GITHUB_TOKEN gh pr list
//
// git push over HTTPS (the token stays in the environment, not in the command line or a file;
// the empty helper turns off the keychain, so it neither stores the token nor sends your login):
//   t=$(node scripts/gh-app-token.mjs) && GH_TOKEN=$t git -c credential.helper= \
//     -c credential.helper='!f() { echo username=x-access-token; echo "password=$GH_TOKEN"; }; f' \
//     push origin HEAD:<branch>
//
// agents.yaml is found at $AGENTS_YAML, else in the main checkout of this repo.

import { execFileSync } from 'node:child_process'
import { sign } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

const API = 'https://api.github.com'
const FIELDS = ['app_id', 'installation_id', 'private_key_path']
// GitHub allows up to 10 minutes; iat is set back a minute for clock drift.
const JWT_LIFETIME_SECONDS = 540
const CLOCK_DRIFT_SECONDS = 60

const fail = (message) => {
  process.stderr.write(`gh-app-token: ${message}\n`)
  process.exit(1)
}

const findAgentsYaml = () => {
  if (process.env.AGENTS_YAML) return process.env.AGENTS_YAML
  try {
    const commonDir = execFileSync(
      'git',
      ['rev-parse', '--path-format=absolute', '--git-common-dir'],
      {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    ).trim()
    return join(dirname(commonDir), 'agents.yaml')
  } catch {
    return resolve('agents.yaml')
  }
}

const unquote = (value) => value.replace(/^(['"])(.*)\1$/, '$2')

// Reads the indented `key: value` lines under `github_app:`. Only that block is needed, so
// there's no YAML dependency.
const readGithubApp = (text) => {
  const settings = {}
  let inBlock = false
  for (const line of text.split('\n')) {
    if (/^github_app:\s*(#.*)?$/.test(line)) {
      inBlock = true
      continue
    }
    if (!inBlock || /^\s*(#.*)?$/.test(line)) continue
    if (!/^\s/.test(line)) break
    const match = /^\s+([\w-]+):\s*(.*?)\s*(?:\s#.*)?$/.exec(line)
    if (match) settings[match[1]] = unquote(match[2])
  }
  return settings
}

const base64url = (data) => Buffer.from(data).toString('base64url')

const makeJwt = (appId, privateKey) => {
  const now = Math.floor(Date.now() / 1000)
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const payload = base64url(
    JSON.stringify({
      iat: now - CLOCK_DRIFT_SECONDS,
      exp: now + JWT_LIFETIME_SECONDS,
      iss: appId,
    }),
  )
  const unsigned = `${header}.${payload}`
  return `${unsigned}.${sign('RSA-SHA256', Buffer.from(unsigned), privateKey).toString('base64url')}`
}

const agentsYaml = findAgentsYaml()
if (!existsSync(agentsYaml))
  fail(`agents.yaml not found (looked at ${agentsYaml}; set AGENTS_YAML)`)

const settings = readGithubApp(readFileSync(agentsYaml, 'utf8'))
const missing = FIELDS.filter((field) => !settings[field])
if (missing.length > 0) fail(`github_app in agents.yaml is missing: ${missing.join(', ')}`)

const keyPath = settings.private_key_path.replace(/^~(?=\/|$)/, homedir())
let privateKey
try {
  privateKey = readFileSync(resolve(dirname(agentsYaml), keyPath), 'utf8')
} catch {
  fail('private_key_path in agents.yaml: the key file could not be read')
}

let jwt
try {
  jwt = makeJwt(settings.app_id, privateKey)
} catch {
  fail('private_key_path in agents.yaml: the file is not a valid private key')
}

const response = await fetch(`${API}/app/installations/${settings.installation_id}/access_tokens`, {
  method: 'POST',
  headers: {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${jwt}`,
    'User-Agent': 'gh-app-token',
    'X-GitHub-Api-Version': '2022-11-28',
  },
}).catch(() => fail('could not reach GitHub'))

if (!response.ok) {
  const { message } = await response.json().catch(() => ({}))
  fail(`GitHub refused the token request (${response.status}${message ? `: ${message}` : ''})`)
}

const { token } = await response.json()
if (!token) fail('GitHub sent no token')
process.stdout.write(`${token}\n`)
