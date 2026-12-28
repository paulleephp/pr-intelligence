// D30 (S7.4-T1): from 1024 px, Files by type goes at the end of the column
// that is shorter without it; a tie goes right. Runs before the first paint
// (loaded at the end of <body>, not deferred) and again when a column changes
// size: fonts loading, the window crossing a width, a card growing.
const WIDE = window.matchMedia('(min-width: 1024px)')
const COPIES = '.ft-left, .ft-right'

/** The choice: two heights in (whole px), a column out. A tie goes right. */
function shorterColumn(left, right) {
  return left < right ? 'left' : 'right'
}

/** A column's height with Files by type left out. */
function heightWithout(col) {
  const cards = [...col.children].filter((card) => !card.matches(COPIES))
  const last = cards.at(-1)
  if (!last) return 0
  return Math.round(last.getBoundingClientRect().bottom - col.getBoundingClientRect().top)
}

/** Shows what was measured, in the grid-states samples only. */
function report(sections, text) {
  const readout = sections.previousElementSibling
  if (readout?.matches('.ft-readout')) readout.textContent = text
}

function place(sections) {
  if (!WIDE.matches) {
    delete sections.dataset.ft
    report(sections, 'Below 1024 px: one column, Files by type last.')
    return
  }
  const [left, right] = [...sections.querySelectorAll(':scope > .col')].map(heightWithout)
  const side = shorterColumn(left, right)
  // Only a real change in the heights moves it, so a settled grid stays put.
  if (sections.dataset.ft !== side) sections.dataset.ft = side
  report(sections, `Without Files by type: left ${left} px, right ${right} px → ${side}.`)
}

const grids = [...document.querySelectorAll('.sections')].filter((sections) =>
  sections.querySelector(COPIES),
)
const placeAll = () => {
  grids.forEach(place)
}

placeAll()
const observer = new ResizeObserver(placeAll)
grids.forEach((sections) => {
  sections.querySelectorAll(':scope > .col').forEach((col) => {
    observer.observe(col)
  })
})
WIDE.addEventListener('change', placeAll)
