import { verboseRegex } from './verbose'

// Review size and the largest file in blast radius: files and changes left out of the
// counted lines (S7-T26). Boilerplate and data, not logic a reviewer has to read.

// Matches: `src/__mocks__/api.ts`, `src/mocks/users.ts`  Doesn't match: `src/mockup.ts`
// (review-size.test.ts)
export const MOCK_FOLDER = verboseRegex('i')`
  (?: ^ | / )          # start of the path, or after a /
  (?: __mocks__ | mocks? ) /   # __mocks__, mock or mocks, as a folder
`

// Matches: `src/locales/en.ts`, `i18n/de.js`  Doesn't match: `src/locale.ts`
// (review-size.test.ts)
export const LOCALE_FOLDER = verboseRegex('i')`
  (?: ^ | / )          # start of the path, or after a /
  (?:
    i18n
    | locales
    | translations
  )
  /                    # as a folder
`

// A Storybook story.
//   Matches: `src/Button.stories.tsx`  Doesn't match: `src/stories/list.ts`
//   (review-size.test.ts)
export const STORIES_FILE = verboseRegex('i')`
  \. stories \.        # .stories.
  [^/]+                # then the rest of the file name
  $
`
