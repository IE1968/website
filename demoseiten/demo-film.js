(() => {
  const films = document.querySelectorAll('video[data-demo-film]');
  if (!films.length || !('IntersectionObserver' in window)) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  const autoPlay = new Set(films);

  function synchronize(film) {
    if (reducedMotion.matches || document.hidden || !visible.has(film)) {
      if (!film.paused) {
        film.pause();
        autoPlay.add(film);
      }
    } else if (autoPlay.delete(film)) {
      film.play().catch(() => {
        // Native playback controls remain available if the browser blocks autoplay.
      });
    }
  }

  const observer = new IntersectionObserver((entries) => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio >= 0.25) visible.add(target);
      else visible.delete(target);
      synchronize(target);
    }
  }, { threshold: 0.25 });

  films.forEach((film) => observer.observe(film));
  document.addEventListener('visibilitychange', () => films.forEach(synchronize));
  reducedMotion.addEventListener('change', () => films.forEach(synchronize));
})();
