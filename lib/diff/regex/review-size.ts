import { verboseRegex } from './verbose'

// Review size (R008) and the largest file in blast radius: files and changes left out of the
// counted lines (S7-T26). Boilerplate and data, not logic a reviewer has to read.

// RX-126
//   Matches: `src/__mocks__/api.ts`, `test/fixtures/users.ts`  Doesn't match: `src/mockup.ts`
//   (review-size.test.ts)
export const FIXTURE_OR_MOCK_FOLDER = verboseRegex('i')`
  (?: ^ | / )          # start of the path, or after a /
  (?:
    __fixtures__       # __fixtures__
    | fixtures?        # or fixture, fixtures
    | __mocks__        # or __mocks__
    | mocks?           # or mock, mocks
  )
  /                    # as a folder
`

// RX-127
//   Matches: `src/locales/en.ts`, `i18n/de.js`  Doesn't match: `src/locale.ts`
//   (review-size.test.ts)
export const LOCALE_FOLDER = verboseRegex('i')`
  (?: ^ | / )          # start of the path, or after a /
  (?:
    i18n
    | locales
    | translations
  )
  /                    # as a folder
`

// RX-128: a tool's config file, such as `eslint.config.js` or `tailwind.config.ts`.
//   Matches: `tailwind.config.ts`  Doesn't match: `src/config.ts`, `app.config.json`
//   (review-size.test.ts)
export const CONFIG_FILE = verboseRegex('i')`
  \. config            # .config
  \. [cm]? [jt]s       # then .js, .mjs, .cjs, .ts, .mts or .cts
  $
`

// RX-129: a Storybook story.
//   Matches: `src/Button.stories.tsx`  Doesn't match: `src/stories/list.ts`
//   (review-size.test.ts)
export const STORIES_FILE = verboseRegex('i')`
  \. stories \.        # .stories.
  [^/]+                # then the rest of the file name
  $
`
