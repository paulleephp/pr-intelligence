// Dots for the sample carousel (D9). Swiping and snapping are CSS only.
// Without this script the dots stay hidden and the cards can still be swiped.
const track = document.querySelector(".samples");
const nav = document.querySelector(".sample-nav");
const cards = [...track.children];
const dots = [...nav.children];
let settle;

function show(index) {
  dots.forEach((dot, i) => {
    dot.setAttribute("aria-current", String(i === index));
  });
}

dots.forEach((dot, index) => {
  dot.addEventListener("click", () => {
    show(index);
    // Slides or jumps depending on scroll-behavior in sample.css.
    track.scrollTo({ left: cards[index].offsetLeft - cards[0].offsetLeft });
  });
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
