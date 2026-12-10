/* Phase 1 readiness/cleanup only; CSS owns every motion track. */
  (() => {
    const root = document.documentElement;
    const preference = matchMedia('(prefers-reduced-motion:no-preference)');
    if (!preference.matches) return;
    let fontTimer, cleanupTimer, finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(fontTimer);
      clearTimeout(cleanupTimer);
      root.classList.remove('register-hero-pending', 'register-hero-playing');
      document.removeEventListener('animationstart', onStart);
      document.removeEventListener('animationend', onEnd);
      document.removeEventListener('focusin', onFocus);
      preference.removeEventListener('change', onPreference);
    };
    const onStart = event => {
      // Anchor cleanup to the first actual CSS animation, not parser/font startup.
      if (event.animationName === 'register-hero-register' && cleanupTimer === undefined) {
        cleanupTimer = setTimeout(finish, 1500);
      }
    };
    const onEnd = event => {
      if ((event.animationName === 'register-hero-ink' && event.target.matches('.hero .ink-swatches i:nth-child(1)')) || (event.animationName === 'register-hero-cta' && event.target.matches('.hero .outline-button') && matchMedia('(max-width:760px)').matches)) finish();
    };
    const onFocus = event => { if (event.target.closest('.hero')) finish(); };
    const onPreference = event => { if (!event.matches) finish(); };
    const start = () => {
      if (finished) return;
      clearTimeout(fontTimer);
      if (!preference.matches) return finish();
      root.classList.replace('register-hero-pending', 'register-hero-playing');
    };
    document.addEventListener('animationstart', onStart);
    document.addEventListener('animationend', onEnd);
    document.addEventListener('focusin', onFocus);
    preference.addEventListener('change', onPreference);
    root.classList.add('register-hero-pending');
    const deadline = new Promise(resolve => { fontTimer = setTimeout(resolve, 150); });
    Promise.race([Promise.resolve(document.fonts?.ready).catch(() => undefined), deadline]).then(start, finish);
  })();
