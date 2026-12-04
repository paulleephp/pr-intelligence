// Buttons for the sample carousel (D9). Swiping and snapping are CSS only.
// Without this script the buttons stay hidden and the cards can still be swiped.
const track = document.querySelector(".samples");
const nav = document.querySelector(".sample-nav");
const cards = [...track.children];
const last = cards.length - 1;
let current = 0;
let settle;

function show(index) {
  current = index;
  for (const button of nav.querySelectorAll("[data-go]")) {
    button.setAttribute("aria-current", String(Number(button.dataset.go) === index));
  }
  // aria-disabled, not disabled: the button keeps keyboard focus at either end.
  nav.querySelector('[data-step="-1"]').setAttribute("aria-disabled", String(index === 0));
  nav.querySelector('[data-step="1"]').setAttribute("aria-disabled", String(index === last));
}

nav.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { go, step } = button.dataset;
  const index = go ? Number(go) : Math.min(Math.max(current + Number(step), 0), last);
  show(index);
  // Slides or jumps depending on scroll-behavior in sample.css.
  track.scrollTo({ left: cards[index].offsetLeft - cards[0].offsetLeft });
});

// After a swipe, mark the card that ended up in view.
track.addEventListener("scroll", () => {
  clearTimeout(settle);
  settle = setTimeout(() => {
    const step = cards[1].offsetLeft - cards[0].offsetLeft;
    show(Math.round(track.scrollLeft / step));
  }, 120);
});

show(0);
nav.hidden = false;
