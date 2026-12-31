(() => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const root = document.documentElement;

  // Theme
  const themeBtn = $('#theme');
  const label = () => themeBtn.setAttribute('aria-label', `Switch to ${root.dataset.theme === 'dark' ? 'light' : 'dark'} theme`);
  themeBtn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    label();
  });
  label();

  // Follow the device setting until the visitor picks a theme with the button
  const device = matchMedia('(prefers-color-scheme: light)');
  device.addEventListener?.('change', () => {
    try { if (localStorage.getItem('theme')) return; } catch (e) {}
    root.dataset.theme = device.matches ? 'light' : 'dark';
    label();
  });

  // Mobile menu
  const burger = $('#burger'), menu = $('#menu');
  const setMenu = (open) => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });
  document.addEventListener('click', (e) => { if (!e.target.closest('nav')) setMenu(false); });

  // Active section and back-to-top
  const sections = $$('main section'), links = $$('#menu a'), up = $('#up');
  const onScroll = () => {
    let current = sections[0].id;
    for (const s of sections) if (s.getBoundingClientRect().top <= 140) current = s.id;
    if (innerHeight + scrollY >= root.scrollHeight - 4) current = sections[sections.length - 1].id;
    links.forEach((a) => a.hash === '#' + current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    up.classList.toggle('show', scrollY > 600);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Scroll reveal
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.08 });
    $$('.reveal').forEach((el) => io.observe(el));
  } else $$('.reveal').forEach((el) => el.classList.add('in'));

  // Stack explorer
  const layers = $$('.layer'), projects = $$('.project'), result = $('#stack-result');
  layers.forEach((btn) => btn.addEventListener('click', () => {
    const on = btn.getAttribute('aria-pressed') !== 'true';
    layers.forEach((b) => b.setAttribute('aria-pressed', on && b === btn));
    const ids = on ? btn.dataset.projects.split(' ') : [];
    projects.forEach((p) => {
      p.classList.toggle('match', ids.includes(p.dataset.id));
      p.classList.toggle('dim', on && !ids.includes(p.dataset.id));
    });
    result.textContent = '';
    if (!on) return;
    result.append('Used in: ');
    const names = projects.filter((p) => ids.includes(p.dataset.id));
    names.forEach((p, i) => {
      const a = document.createElement('a');
      a.href = '#projects';
      a.textContent = p.querySelector('h3').textContent;
      a.addEventListener('click', (e) => { e.preventDefault(); p.scrollIntoView({ block: 'start' }); });
      result.append(a, i < names.length - 1 ? ', ' : '');
    });
  }));

  // Contact form (FormSubmit). Success is shown only when the service confirms it.
  const form = $('#form'), status = $('#status'), send = form.querySelector('button');
  const say = (type, text) => { status.dataset.type = type; status.textContent = text; };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    send.disabled = true; send.textContent = 'Sending…'; say('', '');
    const abort = new AbortController(), timer = setTimeout(() => abort.abort(), 15000);
    try {
      const res = await fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), {
        method: 'POST', signal: abort.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
      });
      const body = await res.json();
      if (!res.ok || String(body.success) !== 'true') throw new Error(body.message);
      form.reset();
      say('ok', 'Message sent. Thank you, I will reply by email.');
    } catch (err) {
      say('error', 'Your message was not sent. ');
      const a = document.createElement('a');
      a.href = `mailto:sanketghayal3@gmail.com?subject=${encodeURIComponent(data._subject)}&body=${encodeURIComponent(data.message + '\n\n' + data.name + ' (' + data.email + ')')}`;
      a.textContent = 'Send it from your email app instead';
      status.append(a);
    } finally {
      clearTimeout(timer); send.disabled = false; send.textContent = 'Send message';
    }
  });

  $('#year').textContent = new Date().getFullYear();
})();

// Motion extras
(() => {
  const root = document.documentElement;
  const bar = document.createElement('div');
  bar.id = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.append(bar);
  const progress = () => {
    const max = root.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(scrollY / max, 1) : 0})`;
  };
  addEventListener('scroll', progress, { passive: true });
  addEventListener('resize', progress);
  progress();

  // Cards in the same row appear one after another
  document.querySelectorAll('.grid.skills, .grid.certs').forEach((grid) =>
    [...grid.children].forEach((card, i) => card.style.setProperty('--d', `${(i % 3) * 0.12}s`)));

  const titles = document.querySelectorAll('section > h2');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }));
    titles.forEach((t) => io.observe(t));
  } else titles.forEach((t) => t.classList.add('in'));

  // Soft light that follows the mouse on cards
  document.querySelectorAll('.skill, .certs li').forEach((card) =>
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--x', `${e.clientX - r.left}px`);
      card.style.setProperty('--y', `${e.clientY - r.top}px`);
    }));
})();
