/* The page below the 3D flight: a statement that lights up word by word, and job cards that stack.
   Without JavaScript, or with reduced motion, everything simply shows in its final state. */
const clamp = (v) => Math.min(1, Math.max(0, v));

export function story() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const text = document.querySelector('#statement'), cards = [...document.querySelectorAll('.job')];
  const words = text.textContent.trim().split(/\s+/).map((word) => { const s = document.createElement('span'); s.textContent = word; return s; });
  text.replaceChildren(...words.flatMap((s) => [s, ' ']));

  let queued = false;
  const update = () => {
    queued = false;
    const vh = innerHeight, box = text.getBoundingClientRect();
    if (box.top < vh * 1.2 && box.bottom > -vh) {
      const lit = clamp((vh * .85 - box.top) / (box.height + vh * .35)) * (words.length + 4);
      words.forEach((s, i) => { s.style.opacity = .2 + .8 * clamp((lit - i) / 4); }); // four words wide, so the edge is soft
    }
    /* each card shrinks a little as the next one slides over it */
    const stacked = getComputedStyle(cards[0]).position === 'sticky';
    const tops = cards.map((c) => c.getBoundingClientRect().top);
    cards.forEach((c, i) => {
      const covered = stacked && i < cards.length - 1 ? clamp(1 - (tops[i + 1] - tops[i] - 28) / c.offsetHeight) : 0;
      c.style.transform = covered ? `scale(${1 - covered * .04 * (cards.length - 1 - i)})` : '';
    });
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();
}
