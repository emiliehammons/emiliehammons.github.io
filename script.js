// Scroll reveal: fade sections in as they scroll into view
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('visible'));
}

// Count-up animation for the big numbers
const counters = document.querySelectorAll('.metric-num[data-count]');
const countIO = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const target = Number(el.dataset.count);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const start = performance.now();
    const duration = 1400;
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + Math.round(target * eased).toLocaleString() + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    countIO.unobserve(el);
  });
}, { threshold: 0.6 });
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  counters.forEach((el) => countIO.observe(el));
}

// Experience pop-ups
document.querySelectorAll('[data-modal]').forEach((btn) => {
  btn.addEventListener('click', (e) => { e.preventDefault(); document.getElementById(btn.dataset.modal).showModal(); });
});
// Close with a smooth animation
function closeModal(modal) {
  if (!modal.open || modal.classList.contains('closing')) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { modal.close(); return; }
  modal.classList.add('closing');
  modal.addEventListener('animationend', () => { modal.classList.remove('closing'); modal.close(); }, { once: true });
}
document.querySelectorAll('.modal').forEach((modal) => {
  modal.querySelector('.modal-close')?.addEventListener('click', () => closeModal(modal));
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(modal); }); // click outside to close
  modal.addEventListener('cancel', (e) => { e.preventDefault(); closeModal(modal); }); // Esc key
});

// "See the full campaign" expand button
document.querySelectorAll('.expand-btn[aria-controls]').forEach((btn) => {
  const panel = document.getElementById(btn.getAttribute('aria-controls'));
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    panel.hidden = open;
    btn.textContent = open ? 'See the full campaign ↓' : 'Hide the full campaign ↑';
  });
});

// Mobile menu
const toggle = document.querySelector('.nav-toggle');
const links = document.querySelector('.nav-links');
toggle.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
links.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => links.classList.remove('open')));

// Instagram-style carousels: arrows + dots, swipe works natively
document.querySelectorAll('.carousel').forEach((car) => {
  const track = car.querySelector('.track');
  const slides = [...track.children];
  const dots = car.querySelector('.dots');
  const prev = car.querySelector('.prev');
  const next = car.querySelector('.next');
  slides.forEach(() => dots.appendChild(document.createElement('span')));
  const current = () => Math.round(track.scrollLeft / track.clientWidth);
  const update = () => {
    const i = current();
    [...dots.children].forEach((d, j) => d.classList.toggle('on', j === i));
    prev.disabled = i === 0;
    next.disabled = i === slides.length - 1;
    // pause any video that's scrolled out of view
    slides.forEach((s, j) => { const v = s.tagName === 'VIDEO' ? s : s.querySelector('video'); if (j !== i && v) v.pause(); });
  };
  const go = (dir) => track.scrollTo({ left: (current() + dir) * track.clientWidth });
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  update();
});

// Only one video plays at a time
document.querySelectorAll('video').forEach((v) => {
  v.addEventListener('play', () => {
    document.querySelectorAll('video').forEach((o) => { if (o !== v) o.pause(); });
  });
});

// ============ Content planner pop-up (read-only December sample) ============
(() => {
  const dlg = document.getElementById('planner');
  if (!dlg || !window.PLANNER) return;
  const P = { F: 'Flow With Me', P: 'Pose Breakdown', B: 'Back to Basics', C: 'Personal Connection' };
  const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const posts = window.PLANNER.filter((p) => p.d.startsWith('2026-12'));
  const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const grid = document.getElementById('pl-grid');
  const detail = document.getElementById('pl-detail');
  const y = 2026, m = 11;

  function render() {
    const start = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    let h = DOW.map((d) => `<div class="pl-dow">${d}</div>`).join('');
    for (let i = 0; i < start; i++) h += '<div class="pl-cell out"></div>';
    for (let d = 1; d <= days; d++) {
      const k = `2026-12-${String(d).padStart(2, '0')}`;
      const chips = posts.map((p, i) => [p, i]).filter(([p]) => p.d === k).map(([p, i]) =>
        `<button class="pl-chip pc-${p.p}" data-i="${i}">${esc(p.t)}<span>${esc(p.f)}</span></button>`).join('');
      h += `<div class="pl-cell"><span class="pl-num">${d}</span>${chips}</div>`;
    }
    grid.innerHTML = h;
    detail.hidden = true;
  }

  function show(i) {
    const p = posts[i];
    const dt = new Date(p.d + 'T12:00');
    detail.innerHTML = `<button class="pl-close" aria-label="Close details">×</button>
      <span class="pl-tag pc-${p.p}">${P[p.p]}</span>
      <strong>${esc(p.t)}</strong>
      <span class="pl-meta">${DOW[dt.getDay()]}, Dec ${dt.getDate()} · ${esc(p.f)} · Planned</span>
      ${p.n ? `<p>${esc(p.n)}</p>` : ''}`;
    detail.hidden = false;
  }

  dlg.addEventListener('click', (e) => {
    const chip = e.target.closest('.pl-chip'); if (chip) { show(+chip.dataset.i); return; }
    if (e.target.closest('.pl-close')) detail.hidden = true;
  });
  document.querySelectorAll('[data-open-planner]').forEach((b) => b.addEventListener('click', () => { render(); dlg.showModal(); }));
})();

// Copy sample scroller
document.querySelectorAll('.case-samples').forEach(box => {
  const track = box.querySelector('.copy-track'); if (!track) return;
  const step = () => track.querySelector('.copy-card').offsetWidth + 14;
  box.querySelector('.copy-prev')?.addEventListener('click', () => track.scrollBy({ left: -step() }));
  box.querySelector('.copy-next')?.addEventListener('click', () => track.scrollBy({ left: step() }));
});

// Expand/collapse copy cards
document.querySelectorAll('.copy-toggle').forEach(btn => {
  btn.addEventListener('click', () => {
    const card = btn.closest('.copy-card');
    const open = card.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? 'Show less' : 'Read full copy';
  });
});

// Tap-to-play videos
document.querySelectorAll('.tap-video').forEach(box => {
  const v = box.querySelector('video');
  box.addEventListener('click', () => { v.paused ? v.play() : v.pause(); });
  v.addEventListener('play', () => box.classList.add('playing'));
  v.addEventListener('pause', () => box.classList.remove('playing'));
  v.addEventListener('ended', () => { box.classList.remove('playing'); v.currentTime = 0; v.load(); });
});

// Deep links: index.html#exp-cra, #campaign-pdf, #planner open that pop-up directly
(function () {
  const open = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    if (id === 'planner') { document.querySelector('[data-open-planner]')?.click(); return; }
    const d = document.getElementById(id);
    if (d && d.tagName === 'DIALOG' && !d.open) d.showModal();
  };
  window.addEventListener('load', open);
  window.addEventListener('hashchange', open);
})();
