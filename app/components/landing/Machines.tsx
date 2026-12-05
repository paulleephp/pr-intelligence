import Image from "next/image";

// In the order they stand on the floor line. Phones show only the printer. The width and
// height are the drawings' own, so their space is reserved before they load.
const MACHINES = [
  { name: "mainframe", width: 230, height: 322, className: "hidden w-[14%] min-[641px]:block" },
  { name: "tape-drive", width: 190, height: 322, className: "hidden w-[11.5%] min-[641px]:block" },
  { name: "line-printer", width: 400, height: 322, className: "w-[220px] min-[641px]:w-[35%]" },
  { name: "card-punch", width: 270, height: 246, className: "hidden w-[16.5%] min-[641px]:block" },
  { name: "terminal", width: 214, height: 202, className: "hidden w-[12%] min-[641px]:block" },
];

/** Cartoon machines from the greenbar years (D6), below the form on the landing page. */
export function Machines() {
  return (
    <div className="mx-auto mt-12 mb-10 flex max-w-[1080px] items-end justify-center gap-[2.5%] border-print-ink border-b-4 min-[641px]:mt-[72px] min-[641px]:mb-16">
      {MACHINES.map(({ name, width, height, className }) => (
        <Image
          key={name}
          src={`/images/illustrations/${name}.svg`}
          alt=""
          width={width}
          height={height}
          unoptimized
          // Right under the form, above the fold: the printer is the page's largest image
          // (LCP), so none of them waits for lazy loading. Small SVGs, so no cost (S6-T19).
          loading="eager"
          className={`h-auto min-w-0 ${className}`}
        />
      ))}
    </div>
  );
}
