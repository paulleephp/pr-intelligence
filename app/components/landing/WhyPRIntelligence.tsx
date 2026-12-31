import { RULES_URL } from '../_lib/repo'
import { CARD_TITLE } from '../_lib/surfaces'

// The copy is the user's, word for word (D31): no point may claim more than the tool does.
const POINTS = [
  {
    title: 'Same PR, same findings.',
    text: "Fixed rules, not a model: each finding names its rule, and its line when it's in the code, and a rerun gives the same answer.",
  },
  {
    title: 'Nothing to install.',
    text: 'Paste a public PR URL. No app on your repository, no sign-in.',
  },
  {
    title: 'Nothing goes to an AI unless you choose to ask Claude.',
    text: 'The analysis is all rules. "Ask Claude" gives you a prompt to send from your own Claude; anything that looks like a secret is left out.',
  },
  {
    title: 'Rules tied to OWASP categories.',
    text: 'Each security rule names the OWASP category it relates to.',
    rulesLink: true,
  },
]

// A green rule along the top, like the tear-off edge of a printout (D31).
const POINT =
  'rounded-card border border-border border-t-[3px] border-t-cta bg-card p-4 min-[641px]:px-6 min-[641px]:py-5'

/** "Why PR Intelligence" (S8-D1, D31): four points, two by two from 641 px. Static. */
export function WhyPRIntelligence() {
  return (
    <section className="mx-auto mb-10 max-w-3xl min-[641px]:mb-16">
      <h2 className={CARD_TITLE}>Why PR Intelligence</h2>
      <ul className="why-points grid grid-cols-1 gap-3 min-[641px]:grid-cols-2 min-[641px]:gap-4">
        {POINTS.map(({ title, text, rulesLink }) => (
          <li key={title} className={POINT}>
            <h3 className="font-semibold text-[1.0625rem] text-primary leading-[1.35]">{title}</h3>
            <p className="mt-1.5 text-secondary">
              {text}
              {rulesLink && (
                <>
                  {' '}
                  <a
                    href={RULES_URL}
                    target="_blank"
                    rel="noopener"
                    className="whitespace-nowrap underline underline-offset-2"
                  >
                    See the rules
                    <img
                      src="/images/icons/external-dark.svg"
                      alt="(opens in a new tab)"
                      width={16}
                      height={16}
                      loading="lazy"
                      decoding="async"
                      className="ml-[3px] inline align-[-2px]"
                    />
                  </a>
                </>
              )}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
