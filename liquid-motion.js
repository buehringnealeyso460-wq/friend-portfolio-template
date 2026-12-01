// Move the subtle light reflection with the pointer; the cover itself loops in CSS.
(() => {
  const shell = document.querySelector('.portfolio-shell');
  if (!shell || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  shell.addEventListener('pointermove', event => {
    const bounds = shell.getBoundingClientRect();
    shell.style.setProperty('--glow-x', `${((event.clientX - bounds.left) / bounds.width * 100).toFixed(1)}%`);
    shell.style.setProperty('--glow-y', `${((event.clientY - bounds.top) / bounds.height * 100).toFixed(1)}%`);
  }, { passive: true });
  shell.addEventListener('pointerleave', () => {
    shell.style.removeProperty('--glow-x');
    shell.style.removeProperty('--glow-y');
  });
})();

