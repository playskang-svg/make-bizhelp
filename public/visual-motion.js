(() => {
  const root = document.documentElement;
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controls = [...document.querySelectorAll('.motion-toggle')];
  const scenes = [...document.querySelectorAll('.motion-scene')];
  const films = [...document.querySelectorAll('.hero-film')];
  const visibleFilms = new Set(films);
  let userPaused = false;
  try { userPaused = sessionStorage.getItem('bizhelp-motion-paused') === 'true'; } catch {}

  function sync() {
    const paused = userPaused || preference.matches;
    root.dataset.motionPaused = String(paused);
    root.classList.toggle('motion-sleep', document.hidden);
    controls.forEach(button => {
      button.setAttribute('aria-pressed', String(paused));
      button.disabled = preference.matches;
      button.querySelector('.motion-label').textContent = preference.matches
        ? '기기 설정에 따라 움직임 꺼짐'
        : paused ? '배경 움직임 켜기' : '배경 움직임 끄기';
      button.firstElementChild.textContent = paused ? '▷' : 'Ⅱ';
    });
    films.forEach(film => {
      if (paused || document.hidden || !visibleFilms.has(film)) film.pause();
      else film.play().catch(() => {});
    });
    document.dispatchEvent(new Event('site-motion-change'));
  }
  controls.forEach(button => button.addEventListener('click', () => {
    userPaused = !userPaused;
    try { sessionStorage.setItem('bizhelp-motion-paused', String(userPaused)); } catch {}
    sync();
  }));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        target.classList.toggle('motion-offscreen', !isIntersecting);
        if (films.includes(target)) {
          if (isIntersecting) visibleFilms.add(target); else visibleFilms.delete(target);
        }
      });
      sync();
    }, { rootMargin: '80px', threshold: 0 });
    [...scenes, ...films].forEach(element => observer.observe(element));
  }
  preference.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  sync();
})();
