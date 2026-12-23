/* Do It inside the portfolio's live display (../../index.html): takes the portfolio's grid, and tells it when to close. */
(() => {
  const inside = parent !== window, root = document.documentElement;
  root.classList.toggle('embedded', inside);
  if (!inside) return;
  const grid = () => { const cs = parent.getComputedStyle(parent.document.documentElement);
    for (const k of ['--u', '--m', '--cw', '--g']) root.style.setProperty(k, cs.getPropertyValue(k)); };
  grid(); addEventListener('resize', () => requestAnimationFrame(grid));
  const close = () => parent.postMessage('live:closed', location.origin);
  /* Escape first closes the piece's own layers (information, colour picker), then the display */
  addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('#info.open, #picker.open')) close(); }, true);
  addEventListener('message', e => { if (e.origin === location.origin && e.data === 'live:back') close(); });
})();
