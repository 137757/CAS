const headline = document.querySelector('#hero-title');
const canTrack = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
let frame = 0;
let position;

function clearSpotlight() {
  cancelAnimationFrame(frame);
  frame = 0;
  headline.removeAttribute('data-pointer');
}

headline.addEventListener('pointermove', event => {
  if (!canTrack.matches || event.pointerType === 'touch') return;
  position = { x: event.clientX, y: event.clientY };
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    const { left, top } = headline.getBoundingClientRect();
    headline.style.setProperty('--headline-x', position.x - left + 'px');
    headline.style.setProperty('--headline-y', position.y - top + 'px');
    headline.setAttribute('data-pointer', '');
  });
}, { passive: true });
headline.addEventListener('pointerleave', clearSpotlight);
headline.addEventListener('pointercancel', clearSpotlight);
canTrack.addEventListener('change', clearSpotlight);
