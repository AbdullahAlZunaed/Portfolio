(() => {
  const projects = window.PROJECTS || [];
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const pad = n => String(n).padStart(2, '0');
  const isBn = s => /[\u0980-\u09FF]/.test(s || '');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ytId = url => (String(url).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1] || '';
  const img = name => `assets/img/${name}`;

  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animate = hasGsap && !reduceMotion;

  $('#year').textContent = new Date().getFullYear();

  /* ---------------- render projects ---------------- */
  const list = $('#projects');
  list.innerHTML = projects.map((p, i) => {
    const n = pad(i + 1);
    const bn = isBn(p.title);
    const long = !bn && p.title.length > 70;
    const clip = p.clip
      ? `<video class="p-clip" data-src="assets/video/${esc(p.clip)}" muted playsinline preload="none" ${p.clipCycle ? 'data-cycle' : 'loop'} aria-hidden="true"></video>`
      : '';
    const media = p.image
      ? `<div class="p-media-inner"><img src="${img(p.image)}" alt="${esc(p.titleEn || p.title)}" loading="lazy" />${clip}</div>`
      : `<div class="p-media-inner p-cover"><span class="p-cover-meta">Project ${n} · ${esc(p.type)}</span><span class="p-cover-word">${esc(p.cover || p.type)}</span></div>`;
    const fit = p.fit === 'contain' ? ' is-contain' : p.fit === 'zoom' ? ' is-zoom' : '';
    const style = p.image ? `style="--img:url('${img(p.image)}');--zh:${(p.zoom || 1) * 100}%"` : '';
    return `
      <article class="project" id="project-${n}">
        <span class="p-num" aria-hidden="true">${n}</span>
        <div class="p-media${fit}" ${style} data-open="${i}" data-cursor="view" role="button" tabindex="0" aria-label="Open project ${n}">
          ${media}
          ${p.video ? '<span class="p-play"><i>▶</i>Watch</span>' : ''}
          ${p.credit ? `<span class="p-credit">${esc(p.credit)}</span>` : ''}
        </div>
        <div class="p-text">
          <p class="p-meta"><b>${esc(p.course)}</b><span>${esc(p.courseName)}</span><span>${esc(p.semester)}</span></p>
          <h3 class="p-title${bn ? ' is-bn' : ''}${long ? ' is-long' : ''}" data-split>${esc(p.title)}</h3>
          ${p.titleEn ? `<p class="p-title-en">${esc(p.titleEn)}</p>` : ''}
          <p class="p-summary">${esc(p.summary)}</p>
          ${p.theme ? `<p class="p-theme">CI Theme: ${esc(p.theme)}</p>` : ''}
          <ul class="p-tags">${(p.tags || []).map(t => `<li>${esc(t)}</li>`).join('')}<li>${esc(p.type)}</li></ul>
          <div class="p-actions">
            <button class="btn" type="button" data-open="${i}"><span>Read more</span><i>→</i></button>
            ${p.pages ? `<button class="btn" type="button" data-open="${i}" data-to-doc><span>View work · ${p.pages} pages</span><i>▤</i></button>` : ''}
            ${p.video ? `<a class="btn" href="${esc(p.video)}" target="_blank" rel="noopener"><span>Watch</span><i>↗</i></a>` : ''}
          </div>
        </div>
      </article>`;
  }).join('');

  $('#indexList').innerHTML = projects.map((p, i) => `
    <li style="--i:${i}">
      <a href="#project-${pad(i + 1)}" data-index-link data-img="${p.image ? img(p.image) : ''}">
        <span class="i-num">${pad(i + 1)}</span>
        <span class="i-title${isBn(p.titleEn || p.title) ? ' is-bn' : ''}">${esc(p.titleEn || p.title)}</span>
        <span class="i-sem">${esc(p.type)} · ${esc(p.semester)}</span>
      </a>
    </li>`).join('');

  /* ---------------- thumbnail clips: play only while on screen ---------------- */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const play = v => {
      if (!v.src) v.src = v.dataset.src;
      v.play().catch(() => {});
    };
    /* cycling clips show the photo first, then the clip */
    const later = (v, ms) => {
      clearTimeout(v.wait);
      v.wait = setTimeout(() => v.visible && play(v), ms);
    };
    const clipIO = new IntersectionObserver(entries => entries.forEach(({ target: v, isIntersecting }) => {
      v.visible = isIntersecting;
      clearTimeout(v.wait);
      if (!isIntersecting) return v.pause();
      if ('cycle' in v.dataset && !v.classList.contains('is-on')) later(v, 2500);
      else play(v);
    }), { threshold: 0.35 });
    $$('.p-clip').forEach(v => {
      v.addEventListener('playing', () => v.classList.add('is-on'));
      v.addEventListener('ended', () => {
        v.classList.remove('is-on');
        v.currentTime = 0;
        later(v, 3500);
      });
      clipIO.observe(v);
    });
  }

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (animate && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const stopScroll = () => (lenis ? lenis.stop() : (document.body.style.overflow = 'hidden'));
  const startScroll = () => (lenis ? lenis.start() : (document.body.style.overflow = ''));
  const scrollTo = target => {
    if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
    else (typeof target === 'number' ? window.scrollTo({ top: target, behavior: 'smooth' }) : target.scrollIntoView({ behavior: 'smooth' }));
  };

  $$('[data-scroll]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    e.preventDefault();
    if (id === '#top') return scrollTo(0);
    const el = $(id);
    if (el) scrollTo(el);
  }));

  /* ---------------- index menu ---------------- */
  const menuBtn = $('.nav-index');
  const menu = $('#indexMenu');
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-hidden', !open);
    open ? stopScroll() : startScroll();
  };
  menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('[data-index-link]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    setMenu(false);
    const el = $(a.getAttribute('href'));
    setTimeout(() => el && scrollTo(el), 350);
  }));

  const preview = $('.index-preview');
  if (hasGsap && preview) {
    const px = gsap.quickTo(preview, 'x', { duration: 0.5, ease: 'power3' });
    const py = gsap.quickTo(preview, 'y', { duration: 0.5, ease: 'power3' });
    menu.addEventListener('mousemove', e => { px(e.clientX + 30); py(e.clientY - 110); });
    $$('[data-index-link]').forEach(a => {
      a.addEventListener('mouseenter', () => {
        if (!a.dataset.img) return gsap.to(preview, { opacity: 0, scale: 0.8, duration: 0.3 });
        preview.querySelector('img').src = a.dataset.img;
        gsap.to(preview, { opacity: 1, scale: 1, duration: 0.4, ease: 'power3' });
      });
      a.addEventListener('mouseleave', () => gsap.to(preview, { opacity: 0, scale: 0.8, duration: 0.3 }));
    });
  }

  /* ---------------- project detail panel ---------------- */
  const panel = $('#panel');
  const panelContent = $('#panelContent');
  let lastFocus = null;
  let current = 0;

  const fillPanel = i => {
    const p = projects[i];
    const n = pad(i + 1);
    const id = ytId(p.video);
    const isShort = /shorts\//.test(p.video || '');
    /* prefer the still photo; only embed YouTube when there is no project image */
    const media = p.image
      ? `<div class="panel-media"><img src="${img(p.image)}" alt="${esc(p.titleEn || p.title)}" /></div>${p.credit ? `<p class="panel-credit">${esc(p.credit)}</p>` : ''}`
      : id
        ? `<div class="panel-media panel-video${isShort ? ' is-short' : ''}"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0" title="${esc(p.titleEn || p.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`
        : '';
    panelContent.innerHTML = `
      <div class="panel-num">${n}</div>
      <p class="p-meta"><b>${esc(p.course)}</b><span>${esc(p.courseName)}</span><span>${esc(p.type)}</span><span>${esc(p.semester)}</span></p>
      <h2 class="panel-title${isBn(p.title) ? ' is-bn' : ''}" id="panelTitle">${esc(p.title)}</h2>
      ${p.titleEn ? `<p class="p-title-en">${esc(p.titleEn)}</p>` : ''}
      ${p.theme ? `<p class="p-theme">CI Theme: ${esc(p.theme)}</p>` : ''}
      ${media}
      <h4>Project description</h4>
      <p>${esc(p.description)}</p>
      <h4>Why it matters</h4>
      <p>${esc(p.justification)}</p>
      ${p.pages ? docViewer(i, p.pages) : ''}
      ${p.outcome ? `<h4>Learning outcome</h4><p>${esc(p.outcome)}</p>` : ''}
      ${p.video ? `<div class="panel-links"><a class="btn btn-solid" href="${esc(p.video)}" target="_blank" rel="noopener"><span>Watch on YouTube</span><i>↗</i></a></div>` : ''}
      <div class="panel-nav">
        <button type="button" data-step="-1">← ${i > 0 ? 'Previous' : 'Last'}</button>
        <button type="button" data-step="1">${i < projects.length - 1 ? 'Next' : 'First'} →</button>
      </div>`;
    $('.panel-body').scrollTop = 0;
    current = i;
    setupDoc();
  };

  /* ---------------- project document viewer ---------------- */
  function docViewer(i, count) {
    const dir = `assets/projects/p${pad(i + 1)}`;
    const pages = Array.from({ length: count }, (_, k) =>
      `<div class="doc-page"><img src="${dir}/${pad(k + 1)}.webp" alt="Page ${k + 1}" loading="lazy" draggable="false" /></div>`).join('');
    return `
      <h4 id="panelDoc">Project document</h4>
      <div class="doc" data-doc>
        <div class="doc-bar">
          <span class="doc-count">Page <b>1</b> / ${count}</span>
          <div class="doc-tools">
            <button type="button" data-zoom="-1" aria-label="Zoom out">−</button>
            <span class="doc-zoom">100%</span>
            <button type="button" data-zoom="1" aria-label="Zoom in">+</button>
            <button type="button" data-full>Full screen</button>
          </div>
        </div>
        <div class="doc-scroll" data-lenis-prevent>
          <div class="doc-pages">${pages}</div>
        </div>
      </div>`;
  }

  let docZoom = 1;
  let docObserver = null;
  function setupDoc() {
    docZoom = 1;
    docObserver && docObserver.disconnect();
    const doc = $('[data-doc]', panelContent);
    if (!doc) return;
    const scroller = $('.doc-scroll', doc);
    const count = $('.doc-count b', doc);
    const pages = $$('.doc-page', doc);
    docObserver = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) count.textContent = pages.indexOf(e.target) + 1; });
    }, { root: scroller, rootMargin: '-45% 0px -45% 0px' });
    pages.forEach(p => docObserver.observe(p));
    doc.addEventListener('contextmenu', e => e.preventDefault());
    doc.addEventListener('dragstart', e => e.preventDefault());
  }
  const setZoom = (doc, z) => {
    docZoom = Math.min(2.5, Math.max(0.6, Math.round(z * 10) / 10));
    $('.doc-pages', doc).style.setProperty('--zoom', docZoom);
    $('.doc-zoom', doc).textContent = Math.round(docZoom * 100) + '%';
  };
  const toggleFull = (doc, on) => {
    const full = on ?? !doc.classList.contains('is-full');
    doc.classList.toggle('is-full', full);
    $('[data-full]', doc).textContent = full ? 'Exit full screen' : 'Full screen';
  };

  const openPanel = (i, toDoc) => {
    lastFocus = document.activeElement;
    fillPanel(i);
    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
    stopScroll();
    setTimeout(() => {
      $('.panel-close').focus({ preventScroll: true });
      const target = toDoc && $('#panelDoc');
      if (target) $('.panel-body').scrollTo({ top: target.offsetTop - 20, behavior: 'smooth' });
    }, toDoc ? 650 : 50);
  };
  const closePanel = () => {
    panel.classList.remove('is-open');
    panel.setAttribute('aria-hidden', 'true');
    startScroll();
    setTimeout(() => { if (!panel.classList.contains('is-open')) panelContent.innerHTML = ''; }, 700);
    lastFocus && lastFocus.focus({ preventScroll: true });
  };

  document.addEventListener('click', e => {
    const opener = e.target.closest('[data-open]');
    if (opener) return openPanel(+opener.dataset.open, opener.hasAttribute('data-to-doc'));
    if (e.target.closest('[data-close]')) return closePanel();
    const step = e.target.closest('[data-step]');
    if (step) return fillPanel((current + +step.dataset.step + projects.length) % projects.length);
    const zoom = e.target.closest('[data-zoom]');
    if (zoom) return setZoom(zoom.closest('[data-doc]'), docZoom + 0.2 * +zoom.dataset.zoom);
    const full = e.target.closest('[data-full]');
    if (full) toggleFull(full.closest('[data-doc]'));
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const fullDoc = $('.doc.is-full');
      if (fullDoc) toggleFull(fullDoc, false);
      else if (panel.classList.contains('is-open')) closePanel();
      else if (document.body.classList.contains('menu-open')) setMenu(false);
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.p-media[data-open]')) {
      e.preventDefault();
      openPanel(+e.target.dataset.open);
    }
  });

  /* Without GSAP (blocked CDN or reduced motion) the site stays fully usable, just without motion. */
  if (!animate) {
    if (!hasGsap) document.documentElement.classList.remove('js');
    else {
      $('.loader').remove();
      $('.hero-mask').remove();
      gsap.set('.fade-up', { opacity: 1, y: 0 });
      $$('[data-count]').forEach(el => (el.textContent = el.dataset.count));
    }
    return;
  }

  /* =================================================
     ANIMATIONS
     ================================================= */
  gsap.registerPlugin(ScrollTrigger);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  stopScroll();

  /* split text into words that slide up */
  const splitWords = el => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => `<span class="line" style="display:inline-block"><span>${esc(w)}</span></span>`).join(' ');
    return $$('.line > span', el);
  };

  /* custom cursor */
  const cursor = $('.cursor');
  if (matchMedia('(pointer: fine)').matches && cursor) {
    const cx = gsap.quickTo(cursor, 'x', { duration: 0.25, ease: 'power3' });
    const cy = gsap.quickTo(cursor, 'y', { duration: 0.25, ease: 'power3' });
    window.addEventListener('mousemove', e => { cx(e.clientX); cy(e.clientY); });
    document.addEventListener('mouseover', e => {
      const view = e.target.closest('[data-cursor="view"]');
      const link = e.target.closest('a, button');
      cursor.classList.toggle('is-view', !!view);
      cursor.classList.toggle('is-link', !view && !!link);
    });
  }

  /* hide nav on scroll down, show on scroll up */
  const nav = $('.nav');
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: self => nav.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > window.innerHeight * 0.5)
  });

  /* ---------- loader ---------- */
  const heroLines = $$('.hero-title .line > span, .hero-content .reveal-line > span');
  gsap.set(heroLines, { yPercent: 115 });
  gsap.set('.hero-hint, .hero-top', { opacity: 0 });
  gsap.set('.loader-name span', { yPercent: 110 });

  const counter = { v: 0 };
  const loadTl = gsap.timeline();
  loadTl
    .to('.loader-name span', { yPercent: 0, duration: 1, stagger: 0.08, ease: 'expo.out' })
    .to(counter, { v: 100, duration: 1.6, ease: 'power2.inOut', onUpdate: () => ($('#loaderCount').textContent = Math.round(counter.v)) }, 0)
    .to('.loader-bar i', { scaleX: 1, duration: 1.6, ease: 'power2.inOut' }, 0);

  const ready = Promise.all([
    new Promise(r => (document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true }))),
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise(r => loadTl.eventCallback('onComplete', r))
  ]);
  /* never keep visitors waiting on a slow connection */
  const timeout = new Promise(r => setTimeout(r, 5000));

  gsap.set('.loader', { clipPath: 'inset(0% 0% 0% 0%)' });
  const portrait = window.innerWidth < window.innerHeight;
  const pan = portrait
    ? [{ objectPosition: '40% 50%' }, { objectPosition: '60% 50%' }]
    : [{ objectPosition: '50% 12%', xPercent: 4 }, { objectPosition: '50% 36%', xPercent: 0 }];
  gsap.set('.hero-img', { x: 0, ...pan[0] });

  /* on tall screens, frame the viewBox tightly around the name so it fills the width */
  function fitMask() {
    if (!portrait) return;
    try {
      const b = $('#maskText').getBBox();
      const padX = b.width * 0.06, padY = b.height * 0.1;
      $('.hero-mask').setAttribute('viewBox', `${b.x - padX} ${b.y - padY} ${b.width + padX * 2} ${b.height + padY * 2}`);
    } catch (_) { /* keep default */ }
  }

  Promise.race([ready, timeout]).then(() => {
    window.scrollTo(0, 0);
    lenis && lenis.scrollTo(0, { immediate: true, force: true });
    fitMask();
    const origin = zoomOrigin();
    gsap.set('#maskText, #maskOutline', { svgOrigin: origin, scale: 0.92, opacity: 0 });
    gsap.set('.hero-img', { filter: 'brightness(1.35) contrast(1.05)' });
    gsap.set('.hero-shade', { opacity: 0 });
    gsap.set('.hero-bg', { filter: 'blur(30px) brightness(0.9)' });
    gsap.timeline({
      onComplete: () => { $('.loader').remove(); setupHero(origin); startScroll(); ScrollTrigger.refresh(); }
    })
      .to('.loader-name span, .loader-count, .loader-bar', { yPercent: -110, opacity: 0, duration: 0.6, stagger: 0.04, ease: 'power3.in' })
      .to('.loader', { clipPath: 'inset(0% 0% 100% 0%)', duration: 1, ease: 'expo.inOut' }, '-=0.15')
      .to('#maskText, #maskOutline', { scale: 1.08, opacity: 1, duration: 1.6, ease: 'expo.out' }, '-=0.6')
      .from('.hero-img', { scale: 1.06, duration: 2, ease: 'expo.out' }, '<')
      .to('.hero-hint, .hero-top', { opacity: 1, duration: 0.8 }, '-=1');
  });

  /* the zoom heads into the stem of the "L" in "AL" so the screen fills with the photo */
  function zoomOrigin() {
    try {
      const r = $('#maskLine2').getExtentOfChar(1);
      return `${r.x + r.width * 0.25} ${r.y + r.height * 0.5}`;
    } catch (_) {
      return '800 450';
    }
  }

  /* ---------- hero: zoom through the name ---------- */
  function setupHero(origin) {
    const text = $$('#maskText, #maskOutline');
    const [ox, oy] = origin.split(' ');

    const tl = gsap.timeline({
      scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=220%', scrub: 1, pin: true, anticipatePin: 1, refreshPriority: 1 }
    });
    tl.to('.hero-hint, .hero-top', { opacity: 0, duration: 0.1 }, 0)
      .fromTo(text, { scale: 1.08 }, { scale: 90, svgOrigin: `${ox} ${oy}`, ease: 'power3.in', duration: 1, immediateRender: false }, 0)
      .to('.hero-mask', { opacity: 0, duration: 0.2, ease: 'none' }, 0.8)
      .to('.hero-img', { filter: 'brightness(1) contrast(1.05)', duration: 0.4, ease: 'none' }, 0.7)
      .to('.hero-shade', { opacity: 1, duration: 0.4, ease: 'none' }, 0.75)
      .to('.hero-bg', { filter: 'blur(30px) brightness(0.45)', duration: 0.4, ease: 'none' }, 0.7)
      .fromTo('.hero-img', { scale: 1.02 }, { scale: 1, ease: 'power1.out', duration: 1.3, immediateRender: false }, 0)
      .fromTo('.hero-img', pan[0], { ...pan[1], ease: 'sine.inOut', duration: 1.3, immediateRender: false }, 0)
      .to(heroLines, { yPercent: 0, stagger: 0.06, duration: 0.3, ease: 'power3.out' }, 0.95)
      .to({}, { duration: 0.25 });
  }

  /* ---------- statement: words light up while scrolling ---------- */
  $$('[data-words]').forEach(el => {
    const html = el.innerHTML.trim();
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    const out = [];
    tmp.childNodes.forEach(node => {
      if (node.nodeType === 3) node.textContent.split(/(\s+)/).forEach(w => out.push(/^\s+$/.test(w) || !w ? w : `<span class="w">${esc(w)}</span>`));
      else out.push(node.textContent.split(/(\s+)/).map(w => (/^\s+$/.test(w) || !w ? w : `<span class="w"><em>${esc(w)}</em></span>`)).join(''));
    });
    el.innerHTML = out.join('');
    gsap.fromTo($$('.w', el), { opacity: 0.12 }, {
      opacity: 1, stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 40%', scrub: true }
    });
  });

  /* ---------- generic reveals ---------- */
  $$('.section-title[data-split], .p-title[data-split]').forEach(el => {
    if (el.classList.contains('is-bn')) {
      return gsap.from(el, {
        y: 40, opacity: 0, duration: 1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' }
      });
    }
    const words = splitWords(el);
    gsap.from(words, {
      yPercent: 110, duration: 1, stagger: 0.035, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' }
    });
  });

  $$('.work-title .line > span, .reflection-big .line > span').forEach(el => {
    gsap.from(el, {
      yPercent: 110, duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: el.parentElement, start: 'top 90%', toggleActions: 'play none none reverse' }
    });
  });

  ScrollTrigger.batch('.fade-up', {
    start: 'top 90%',
    onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 1, stagger: 0.08, ease: 'power3.out', overwrite: true }),
    onLeaveBack: els => gsap.to(els, { opacity: 0, y: 30, duration: 0.4, overwrite: true })
  });

  /* counters */
  $$('[data-count]').forEach(el => {
    const end = +el.dataset.count;
    const dec = +(el.dataset.decimals || 0);
    const obj = { v: end > 1000 ? end - 40 : 0 };
    el.textContent = obj.v.toFixed(dec);
    gsap.to(obj, {
      v: end, duration: 2, ease: 'power3.out',
      onUpdate: () => (el.textContent = obj.v.toFixed(dec)),
      scrollTrigger: { trigger: el, start: 'top 92%', once: true }
    });
  });

  /* about photo */
  gsap.fromTo('.about-photo-inner', { clipPath: 'inset(100% 0% 0% 0%)' }, {
    clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut',
    scrollTrigger: { trigger: '.about-photo', start: 'top 80%' }
  });
  gsap.fromTo('.about-photo-inner img', { yPercent: -12 }, {
    yPercent: 0, ease: 'none',
    scrollTrigger: { trigger: '.about-photo', start: 'top bottom', end: 'bottom top', scrub: true }
  });

  /* marquee reacts to scroll speed */
  if (lenis) {
    const tracks = $$('.marquee-track');
    lenis.on('scroll', ({ velocity }) => {
      const rate = 1 + Math.min(Math.abs(velocity) / 8, 4);
      tracks.forEach(t => t.getAnimations().forEach(a => (a.playbackRate = rate)));
    });
  }

  /* ---------- projects ---------- */
  $$('.project').forEach(card => {
    const media = $('.p-media', card);
    const inner = $('.p-media-inner', card);
    const num = $('.p-num', card);
    const bits = $$('.p-meta, .p-title-en, .p-summary, .p-theme, .p-tags, .p-actions', card);

    gsap.fromTo(media, { clipPath: 'inset(14% 10% 14% 10% round 4px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 4px)', ease: 'none',
      scrollTrigger: { trigger: card, start: 'top 90%', end: 'top 25%', scrub: true }
    });
    if (inner.classList.contains('p-cover')) {
      gsap.from($('.p-cover-word', card), {
        yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: card, start: 'top 55%', toggleActions: 'play none none reverse' }
      });
    } else {
      const framed = media.matches('.is-zoom, .is-contain');
      gsap.fromTo(inner, { scale: framed ? 1.06 : 1.3 }, {
        scale: 1, ease: 'none',
        scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }
    gsap.fromTo(num, { yPercent: 40 }, {
      yPercent: -40, ease: 'none',
      scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true }
    });
    gsap.from(bits, {
      y: 40, opacity: 0, duration: 1, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: card, start: 'top 60%', toggleActions: 'play none none reverse' }
    });
  });

  /* project counter on the right side */
  const wp = $('.work-progress');
  const wpNum = $('.wp-current');
  ScrollTrigger.create({
    trigger: '#projects', start: 'top center', end: 'bottom center',
    onToggle: self => wp.classList.toggle('is-on', self.isActive),
    onUpdate: self => gsap.set('.wp-bar i', { scaleY: self.progress })
  });
  $$('.project').forEach((card, i) => ScrollTrigger.create({
    trigger: card, start: 'top center', end: 'bottom center',
    onToggle: self => self.isActive && (wpNum.textContent = pad(i + 1))
  }));

  /* ---------- gallery: horizontal scroll on larger screens ---------- */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 761px)', () => {
    const track = $('.gallery-track');
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
    gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: { trigger: '.gallery', start: 'top top', end: () => '+=' + distance(), pin: true, scrub: 1, invalidateOnRefresh: true }
    });
  });
  gsap.to('.g-img img', {
    scale: 1, ease: 'none',
    scrollTrigger: { trigger: '.gallery', start: 'top bottom', end: 'bottom top', scrub: true }
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
