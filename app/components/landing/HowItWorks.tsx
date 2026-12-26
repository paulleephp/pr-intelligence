import { cn } from '../_lib/cn'

const STEPS = [
  { title: 'Paste a PR link.', text: 'Any public GitHub pull request.' },
  {
    title: 'The rules check the changes.',
    text: 'Fixed rules look for risky patterns, mainly in JavaScript and TypeScript. No AI involved.',
  },
  {
    title: 'See where to look first.',
    text: 'Findings by severity, the areas affected and how far the change spreads.',
  },
]

const CASE =
  'relative rounded-2xl border-4 border-print-ink bg-case p-1.5 min-[641px]:rounded-t-[28px] min-[641px]:rounded-b-[14px] min-[641px]:pt-7 min-[641px]:pr-28 min-[641px]:pb-9 min-[641px]:pl-9'

// The scan lines only darken the screen, so the text's contrast never drops.
const SCREEN =
  'rounded-[10px] border-2 border-print-ink bg-screen bg-[repeating-linear-gradient(transparent_0_2px,rgb(0_0_0/14%)_2px_4px)] p-4 font-mono text-screen-text text-sm leading-[1.6] text-shadow-[0_0_8px_rgb(143_227_184/30%)] min-[641px]:rounded-[40px/28px] min-[641px]:border-4 min-[641px]:px-8 min-[641px]:py-7 min-[641px]:text-[0.9375rem]'

// Mono is loaded in 400 only (D17). font-normal, not no weight: preflight gives <strong>
// "bolder", which would ask for Mono 700 and get a fake bold.
const TITLE = 'font-normal text-screen-bright'

/** "How it works" on the screen of an old terminal (D8). Phones get a thin case only. */
export function HowItWorks() {
  return (
    <section className="mx-auto mb-10 max-w-3xl min-[641px]:mb-16">
      <div className={CASE}>
        <div className={SCREEN}>
          <h2 className={cn(TITLE, 'text-lg leading-[1.4]')}>How it works</h2>
          <ol className="mt-3 grid list-decimal gap-3 pl-[3ch] marker:text-screen-bright">
            {STEPS.map(({ title, text }) => (
              <li key={title}>
                <strong className={cn(TITLE, 'block')}>{title}</strong> {text}
              </li>
            ))}
          </ol>
        </div>
        <img
          src="/images/illustrations/terminal-panel.svg"
          alt=""
          width={60}
          height={230}
          loading="lazy"
          decoding="async"
          className="absolute top-1/2 right-6 hidden -translate-y-1/2 min-[641px]:block"
        />
      </div>
      <img
        src="/images/illustrations/terminal-keyboard.svg"
        alt=""
        width={640}
        height={100}
        loading="lazy"
        decoding="async"
        className="mx-auto mt-2.5 hidden h-auto w-[83%] min-[641px]:block"
      />
    </section>
  )
}
