// In the order they stand on the floor line. Phones show only the printer. The width and
// height are the drawings' own, so their space is reserved before they load.
const MACHINES = [
  {
    name: 'mainframe',
    width: 230,
    height: 322,
    className: 'hidden w-[14%] min-[641px]:block',
    shownOnPhones: false,
  },
  {
    name: 'tape-drive',
    width: 190,
    height: 322,
    className: 'hidden w-[11.5%] min-[641px]:block',
    shownOnPhones: false,
  },
  {
    name: 'line-printer',
    width: 400,
    height: 322,
    className: 'w-[220px] min-[641px]:w-[35%]',
    shownOnPhones: true,
  },
  {
    name: 'card-punch',
    width: 270,
    height: 246,
    className: 'hidden w-[16.5%] min-[641px]:block',
    shownOnPhones: false,
  },
  {
    name: 'terminal',
    width: 214,
    height: 202,
    className: 'hidden w-[12%] min-[641px]:block',
    shownOnPhones: false,
  },
]

/** Cartoon machines from the greenbar years (D6), below the form on the landing page. */
export function Machines() {
  return (
    <div className="mx-auto mt-12 mb-10 flex max-w-[1080px] items-end justify-center gap-[2.5%] border-print-ink border-b-4 min-[641px]:mt-[72px] min-[641px]:mb-16">
      {MACHINES.map(({ name, width, height, className, shownOnPhones }) => (
        <img
          key={name}
          src={`/images/illustrations/${name}.svg`}
          alt=""
          width={width}
          height={height}
          // The printer is the page's largest image (LCP), right under the form, so it doesn't
          // wait for lazy loading (S6-T19). The others are lazy: hidden on phones, they are then
          // neither preloaded by the prerender nor fetched there (S7.2-T11); from 641 px they
          // are above the fold, so they load at once anyway.
          loading={shownOnPhones ? 'eager' : 'lazy'}
          decoding="async"
          className={`h-auto min-w-0 ${className}`}
        />
      ))}
    </div>
  )
}
