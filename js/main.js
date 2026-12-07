(() => {
  const views = [...document.querySelectorAll('.view')];
  const links = [...document.querySelectorAll('.nav a')];
  const curtain = document.querySelector('.curtain');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- split headings into letters ---------- */
  document.querySelectorAll('[data-split]').forEach(el => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          // keep words together so lines only break between words
          child.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(document.createTextNode(' ')); return; }
            const word = document.createElement('span');
            word.style.display = 'inline-block';
            word.style.whiteSpace = 'nowrap';
            [...part].forEach(c => {
              const s = document.createElement('span');
              s.className = 'ch';
              s.style.setProperty('--i', i++);
              s.textContent = c;
              word.append(s);
            });
            frag.append(word);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
          walk(child);
        }
      });
    };
    walk(el);
    el.querySelectorAll('br').forEach(br => br.before(' '));
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  });

  document.addEventListener('mouseover', e => {
    const ch = e.target.closest && e.target.closest('.ch');
    if (!ch || ch.classList.contains('bounce') || reduceMotion) return;
    ch.classList.add('bounce');
    ch.addEventListener('animationend', () => ch.classList.remove('bounce'), { once: true });
  });

  const sections = views.filter(v => !v.classList.contains('project'));
  const projects = views.filter(v => v.classList.contains('project'));
  const closeBtn = document.querySelector('.close');
  const baseTitle = 'Spandana N · Software Developer';

  const sweep = () => {
    if (reduceMotion) return;
    curtain.classList.remove('go');
    void curtain.offsetWidth;
    curtain.classList.add('go');
  };
  const setActiveLink = name => links.forEach(a => a.classList.toggle('active', a.dataset.link === name));

  /* ---------- reveal sections as they scroll into view ---------- */
  const revealer = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('is-active'); });
  }, { threshold: 0.15 });
  sections.forEach(s => revealer.observe(s));

  /* ---------- highlight the menu item for the section in the middle of the screen ---------- */
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      setActiveLink(e.target.id);
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => spy.observe(s));

  const cloudWatch = new IntersectionObserver(entries => {
    entries.forEach(e => { cloud.running = e.isIntersecting; });
  });

  /* ---------- project panels ---------- */
  let openProject = null;
  const closeProject = () => {
    if (!openProject) return;
    openProject.classList.remove('is-active');
    openProject = null;
    closeBtn.classList.remove('show');
    document.body.classList.remove('locked');
    document.title = baseTitle;
  };
  const openPanel = panel => {
    if (openProject === panel) return;
    if (openProject) openProject.classList.remove('is-active');
    sweep();
    panel.scrollTop = 0;
    panel.classList.add('is-active');
    openProject = panel;
    closeBtn.classList.add('show');
    document.body.classList.add('locked');
    setActiveLink('work');
    const h = panel.querySelector('h2');
    document.title = `${h ? h.getAttribute('aria-label') : 'Project'} · Spandana N`;
    closeBtn.focus({ preventScroll: true });
  };

  /* ---------- router: #section scrolls, #work-x opens a panel ---------- */
  const route = (smooth = true) => {
    const name = (location.hash || '#home').slice(1);
    const panel = projects.find(p => p.id === name);
    if (panel) { openPanel(panel); return; }
    const wasOpen = !!openProject;
    closeProject();
    const target = sections.find(s => s.id === name) || sections[0];
    target.scrollIntoView({ behavior: smooth && !wasOpen && !reduceMotion ? 'smooth' : 'auto' });
  };

  // handle clicks ourselves so clicking the current item scrolls again
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    const name = a.getAttribute('href').slice(1);
    if (location.hash === '#' + name) route();
    else location.hash = name;
  });
  closeBtn.addEventListener('click', () => { location.hash = 'work'; });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && openProject) location.hash = 'work';
  });

  /* ---------- 3D word cloud ---------- */
  const words = [
    'Go', 'OpenTelemetry', 'ClickHouse', 'Kafka', 'React', 'TypeScript',
    'GitHub Actions', 'Starlark', 'KeyDB', 'Redis', 'Grafana', 'rrweb',
    'Python', 'Bash', 'Linux', 'Docker', 'Jest', 'Playwright', 'Tracing',
    'Next.js', 'JavaScript', 'CI/CD', 'Observability', 'REST', 'SQL',
    'Microservices', 'Git', 'W3C traceparent'
  ];
  const cloudEl = document.getElementById('cloud');
  const cloud = { running: false, items: [], ax: 0.0025, ay: 0.004, tx: 0.0025, ty: 0.004 };

  const n = words.length;
  words.forEach((w, k) => {
    // even spread over a sphere (Fibonacci lattice)
    const y = 1 - (k / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = k * Math.PI * (3 - Math.sqrt(5));
    const span = document.createElement('span');
    span.textContent = w;
    cloudEl.append(span);
    cloud.items.push({ el: span, x: Math.cos(th) * r, y, z: Math.sin(th) * r });
  });

  cloudEl.addEventListener('mousemove', e => {
    const b = cloudEl.getBoundingClientRect();
    const dx = (e.clientX - b.left) / b.width - 0.5;
    const dy = (e.clientY - b.top) / b.height - 0.5;
    cloud.ty = dx * 0.03;
    cloud.tx = -dy * 0.03;
  });
  cloudEl.addEventListener('mouseleave', () => { cloud.tx = 0.0025; cloud.ty = 0.004; });

  const tick = () => {
    if (cloud.running) {
      cloud.ax += (cloud.tx - cloud.ax) * 0.05;
      cloud.ay += (cloud.ty - cloud.ay) * 0.05;
      const R = cloudEl.clientWidth * 0.4;
      const cx = Math.cos(cloud.ax), sx = Math.sin(cloud.ax);
      const cy = Math.cos(cloud.ay), sy = Math.sin(cloud.ay);
      cloud.items.forEach(p => {
        // rotate around X, then Y
        const y1 = p.y * cx - p.z * sx;
        const z1 = p.y * sx + p.z * cx;
        const x2 = p.x * cy + z1 * sy;
        const z2 = -p.x * sy + z1 * cy;
        p.x = x2; p.y = y1; p.z = z2;
        const scale = 0.65 + (z2 + 1) * 0.35;
        p.el.style.transform =
          `translate(-50%, -50%) translate3d(${x2 * R}px, ${y1 * R}px, 0) scale(${scale})`;
        p.el.style.opacity = (0.25 + (z2 + 1) * 0.375).toFixed(2);
        p.el.style.zIndex = Math.round((z2 + 1) * 100);
      });
    }
    requestAnimationFrame(tick);
  };

  if (reduceMotion) {
    // static layout: still readable, just not spinning
    cloud.running = true; tick(); cloud.running = false;
  } else {
    requestAnimationFrame(tick);
  }

  /* ---------- work deck: rolls forever in both directions ---------- */
  const deck = document.querySelector('.deck');
  const cards = [...deck.querySelectorAll('.card')];
  const countEl = document.querySelector('.deck-count');
  const total = cards.length;
  let front = 0;
  let busy = false;

  const layout = () => {
    cards.forEach((c, i) => {
      const pos = (i - front + total) % total;
      c.dataset.pos = pos;
      c.setAttribute('aria-hidden', pos === 0 ? 'false' : 'true');
      c.tabIndex = pos === 0 ? 0 : -1;
    });
    countEl.textContent = `${String(front + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  };

  const roll = dir => {
    if (busy) return;
    busy = true;
    const leaving = cards[front];
    front = (front + dir + total) % total;
    if (!reduceMotion) {
      // next: the front card drops away and slides in at the back
      // previous: the back card rises up to the front
      const mover = dir > 0 ? leaving : cards[front];
      const cls = dir > 0 ? 'to-back' : 'to-front';
      mover.classList.add(cls);
      mover.addEventListener('animationend', () => mover.classList.remove(cls), { once: true });
    }
    layout();
    setTimeout(() => { busy = false; }, reduceMotion ? 0 : 650);
  };

  document.querySelectorAll('.deck-btn').forEach(b =>
    b.addEventListener('click', () => roll(Number(b.dataset.dir))));

  // scrolling inside the deck rolls the cards instead of the page
  let wheelSum = 0;
  deck.addEventListener('wheel', e => {
    if (openProject) return;
    e.preventDefault();
    wheelSum += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(wheelSum) > 40) { roll(wheelSum > 0 ? 1 : -1); wheelSum = 0; }
  }, { passive: false });

  // sideways swipe on touch screens (up/down still scrolls the page)
  let touchX = null, touchY = null;
  deck.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; }, { passive: true });
  deck.addEventListener('touchend', e => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) roll(dx < 0 ? 1 : -1);
    touchX = touchY = null;
  });

  deck.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); roll(1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); roll(-1); }
  });

  layout();

  cloudWatch.observe(cloudEl);
  window.addEventListener('hashchange', () => route());
  if (location.hash) route(false);
})();
