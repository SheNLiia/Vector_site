import Lenis from 'lenis';

/* ---------- Сброс позиции скролла при перезагрузке ---------- */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

/* ---------- Lenis smooth-scroll ---------- */
const lenis = new Lenis({ smoothWheel: true });
function raf(t) { lenis.raf(t); requestAnimationFrame(raf); }
requestAnimationFrame(raf);

/* ---------- Блокировка скролла ---------- */
let scrollEnabled = true;
const htmlEl = document.documentElement;
function stopScroll() {
  scrollEnabled = false;
  lenis.stop();
  htmlEl.style.position = 'relative';
  htmlEl.style.overflow = 'hidden';
  htmlEl.style.height = '100%';
}
function startScroll() {
  scrollEnabled = true;
  lenis.start();
  htmlEl.style.removeProperty('position');
  htmlEl.style.removeProperty('overflow');
  htmlEl.style.removeProperty('height');
}

/* ---------- Плавный переход к секции ---------- */
function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  setTimeout(() => {
    lenis.scrollTo(el, { offset: 0, duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 3) });
  }, 50);
}

/* ---------- Адаптивная сетка > 1920px ---------- */
function applyAdaptiveGrid() {
  const FONT_BASE = 16, baseWidth = 1920, coef = 0.6666;
  const w = window.innerWidth;
  if (w > baseWidth) {
    const widthReduction = ((baseWidth - w) / baseWidth) * 100;
    const size = FONT_BASE - (FONT_BASE * (widthReduction * coef)) / 100;
    document.documentElement.style.fontSize = size + 'px';
  } else {
    document.documentElement.style.removeProperty('font-size');
  }
}
applyAdaptiveGrid();
window.addEventListener('resize', applyAdaptiveGrid);

/* ============================================================
   Текущий год в подвале (автоматически)
   ============================================================ */
const footerYearEl = document.getElementById('footerYear');
if (footerYearEl) footerYearEl.textContent = new Date().getFullYear();

/* ============================================================
   Fade-переход между страницами
   ============================================================ */
const currentPage = (location.pathname.split('/').pop() || 'index.html');

function showPage() {
  document.body.classList.remove('is-leaving');
  document.body.classList.add('is-ready');
}
showPage();
// Восстановление из bfcache (кнопка «назад») — снова показываем страницу
window.addEventListener('pageshow', (e) => { if (e.persisted) showPage(); });

function handleEntryHash(delay = 100) {
  if (!location.hash) return;
  const id = location.hash.slice(1);
  if (document.getElementById(id)) setTimeout(() => scrollToId(id), delay);
}

/* ============================================================
   0) ЭКРАН ЗАГРУЗКИ (только если присутствует #loader)
   ============================================================ */
const loader = document.getElementById('loader');
const headerEl = document.getElementById('header');

function triggerHeroReveals() {
  if (headerEl) setTimeout(() => headerEl.classList.add('is-in'), 150);
  const wm = document.getElementById('heroWatermark');
  if (wm) setTimeout(() => wm.classList.add('is-in'), 300);
  $$('[data-hero-reveal]').forEach((el) => {
    const d = parseInt(el.dataset.delay || '0', 10);
    setTimeout(() => el.classList.add('is-in'), d);
  });
  handleEntryHash(700);
}

if (loader) {
  const loaderFill = document.getElementById('loaderFill');
  const loaderCount = document.getElementById('loaderCount');
  const FILL_MS = 1300;
  stopScroll();

  const easeInOutCubic = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const loaderStart = performance.now();
  let loaderEnded = false;

  const endLoader = () => {
    if (loaderEnded) return;
    loaderEnded = true;
    startScroll();
    if (loader.parentNode) loader.remove();
    triggerHeroReveals();
  };
  const onLoaderTransEnd = (e) => { if (e.target === loader && e.propertyName === 'transform') endLoader(); };

  // Жёсткий фолбэк: гарантирует завершение даже если rAF приостановлен
  // (например, страница открыта в фоновой/скрытой вкладке).
  setTimeout(endLoader, FILL_MS + 1400);

  const tickLoader = (now) => {
    const t = Math.min((now - loaderStart) / FILL_MS, 1);
    const val = Math.round(easeInOutCubic(t) * 100);
    loaderFill.style.width = val + '%';
    loaderCount.textContent = String(val).padStart(3, '0');
    if (t < 1) {
      requestAnimationFrame(tickLoader);
    } else {
      loader.classList.add('is-out');
      loader.addEventListener('transitionend', onLoaderTransEnd);
      setTimeout(endLoader, 1000);
    }
  };
  requestAnimationFrame(tickLoader);
} else {
  // Внутренние страницы: шапка появляется сразу
  if (headerEl) headerEl.classList.add('is-in');
  handleEntryHash(150);
}

/* ============================================================
   HeroCard — мини-карусель услуг (только на главной)
   ============================================================ */
(function heroCarousel() {
  const slidesWrap = document.getElementById('hcSlides');
  const dotsWrap = document.getElementById('hcDots');
  const prevBtn = document.getElementById('hcPrev');
  const nextBtn = document.getElementById('hcNext');
  if (!slidesWrap || !dotsWrap || !prevBtn || !nextBtn) return;
  const slides = Array.from(slidesWrap.children);
  const dots = Array.from(dotsWrap.children);
  let cur = 0, timer = null;

  function goTo(idx) {
    const prev = cur;
    cur = (idx + slides.length) % slides.length;
    slides.forEach((s, i) => { s.dataset.state = i === cur ? 'active' : (i === prev ? 'exit' : 'enter'); });
    dots.forEach((d, i) => d.classList.toggle('is-active', i === cur));
  }
  function startAuto() { stopAuto(); timer = setInterval(() => goTo(cur + 1), 3500); }
  function stopAuto() { if (timer) clearInterval(timer); }

  nextBtn.addEventListener('click', () => { goTo(cur + 1); startAuto(); });
  prevBtn.addEventListener('click', () => { goTo(cur - 1); startAuto(); });
  [prevBtn, nextBtn].forEach((b) => b.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); }
  }));
  if (!reduceMotion) startAuto();
})();

/* ============================================================
   Живые локальные часы
   ============================================================ */
const MONTHS = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const clockEl = document.getElementById('timeClock');
const dateEl = document.getElementById('timeDate');
const navClockEl = document.getElementById('navClock');
function updateClock() {
  const now = new Date();
  const clock = now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0');
  const date = now.getDate() + ' ' + MONTHS[now.getMonth()] + ' ' + now.getFullYear();
  if (clockEl) clockEl.textContent = clock;
  if (dateEl) dateEl.textContent = date;
  if (navClockEl) navClockEl.textContent = clock;
}
updateClock();
setInterval(updateClock, 1000);

/* ============================================================
   Появление текста / блоков (IntersectionObserver)
   ============================================================ */
function buildWords(el) {
  if (el.dataset.built) return;
  el.dataset.built = '1';
  const parts = Array.from(el.children);
  const frag = document.createDocumentFragment();
  let wi = 0;
  parts.forEach((part) => {
    const cls = part.className;
    part.textContent.split(/(\s+)/).forEach((tok) => {
      if (tok.trim() === '') { frag.appendChild(document.createTextNode(tok)); return; }
      const w = document.createElement('span');
      w.className = 'word ' + cls;
      w.textContent = tok;
      w.style.transitionDelay = (wi * 35) + 'ms';
      wi++;
      frag.appendChild(w);
    });
  });
  el.innerHTML = '';
  el.appendChild(frag);
}

const revealIO = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target;
    if (el.hasAttribute('data-words')) {
      buildWords(el);
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));
    } else {
      el.classList.add('is-in');
    }
    revealIO.unobserve(el);
  });
}, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
$$('[data-reveal], [data-words], .fade-up, .line-reveal[data-line]:not([data-hero-reveal])').forEach((el) => revealIO.observe(el));

/* CreateBand — каскад пилюль */
const bandEl = document.getElementById('createBand');
if (bandEl) {
  const bandIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      $$('#createBand .band-pill').forEach((p, i) => setTimeout(() => p.classList.add('is-in'), i * 120));
      bandIO.unobserve(en.target);
    });
  }, { threshold: 0.25 });
  bandIO.observe(bandEl);
}

/* ============================================================
   Stats — счётчик цифр при скролле
   ============================================================ */
const statsBlock = document.getElementById('stats');
if (statsBlock) {
  const statVals = $$('.stat__val');
  const statIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); statIO.unobserve(en.target); } });
  }, { threshold: 0.25 });
  statIO.observe(statsBlock);

  let statTickAt = 0;
  const updateCounters = () => {
    const now = Date.now();
    if (now - statTickAt < 30) return;
    statTickAt = now;
    const rect = statsBlock.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const startTop = vh;
    const endTop = (vh / 2) - (rect.height / 2);
    let p = (startTop - rect.top) / (startTop - endTop);
    p = Math.max(0, Math.min(1, p));
    statVals.forEach((v) => { v.textContent = Math.round(p * (parseInt(v.dataset.count, 10) || 0)); });
  };
  lenis.on('scroll', updateCounters);
  window.addEventListener('resize', updateCounters);
  updateCounters();
}

/* ============================================================
   NavMenu — полноэкранное меню
   ============================================================ */
const navMenu = document.getElementById('navMenu');
const navLinks = $$('#navLinks .nav-link');
function onMenuEsc(e) { if (e.key === 'Escape') closeMenu(); }
function openMenu() {
  if (!navMenu) return;
  navLinks.forEach((l, i) => { l.style.transitionDelay = (i * 45 + 80) + 'ms'; });
  navMenu.classList.add('is-open');
  navMenu.setAttribute('aria-hidden', 'false');
  stopScroll();
  document.addEventListener('keydown', onMenuEsc);
}
function closeMenu() {
  if (!navMenu) return;
  navMenu.classList.remove('is-open');
  navMenu.setAttribute('aria-hidden', 'true');
  navLinks.forEach((l) => { l.style.transitionDelay = '0ms'; });
  startScroll();
  document.removeEventListener('keydown', onMenuEsc);
}
const menuOpenBtn = document.getElementById('menuOpen');
const menuCloseBtn = document.getElementById('menuClose');
if (menuOpenBtn) menuOpenBtn.addEventListener('click', openMenu);
if (menuCloseBtn) menuCloseBtn.addEventListener('click', closeMenu);

/* ============================================================
   RequestModal — модальное окно заявки
   ============================================================ */
const modal = document.getElementById('modal');
function onModalEsc(e) { if (e.key === 'Escape') closeModal(); }
function openModal() {
  if (!modal) return;
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  stopScroll();
  document.addEventListener('keydown', onModalEsc);
}
function closeModal() {
  if (!modal) return;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  startScroll();
  document.removeEventListener('keydown', onModalEsc);
  setTimeout(resetModalForm, 300);
}
let modalSubmitLabel = null;
let modalForm = null;
function resetModalForm() {
  if (!modal) return;
  modal.classList.remove('is-success');
  if (modalForm) modalForm.reset();
  if (modalSubmitLabel) modalSubmitLabel.textContent = 'Отправить заявку';
}
if (modal) {
  const modalPanel = document.getElementById('modalPanel');
  modalForm = document.getElementById('requestForm');
  const submitBtn = document.getElementById('submitBtn');
  modalSubmitLabel = submitBtn ? submitBtn.querySelector('.pill-label') : null;
  const modalClose = document.getElementById('modalClose');
  const successClose = document.getElementById('successClose');

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (successClose) successClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  if (modalPanel) modalPanel.addEventListener('click', (e) => e.stopPropagation());

  if (modalForm) modalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (modalSubmitLabel) modalSubmitLabel.textContent = 'Отправка...';
    setTimeout(() => modal.classList.add('is-success'), 800);
  });
}

/* ============================================================
   Контактная форма на странице «Контакты»
   ============================================================ */
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  const panel = contactForm.closest('.contact-panel');
  const label = contactForm.querySelector('#contactSubmit .pill-label');
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (label) label.textContent = 'Отправка...';
    setTimeout(() => { if (panel) panel.classList.add('is-sent'); }, 800);
  });
}

/* ============================================================
   Глобальные клики: переходы между страницами, скролл, модалка
   ============================================================ */
function navigateTo(href) {
  document.body.classList.add('is-leaving');
  setTimeout(() => { window.location.href = href; }, reduceMotion ? 0 : 200);
}

$$('a[data-page-link]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || a.target === '_blank') return;
    const [path, hash] = href.split('#');
    const targetPage = path || currentPage;
    e.preventDefault();
    if (navMenu && navMenu.classList.contains('is-open')) closeMenu();
    if (targetPage === currentPage) {
      // та же страница — без перезагрузки
      if (hash) scrollToId(hash);
      else lenis.scrollTo(0, { duration: 1 });
      return;
    }
    navigateTo(href);
  });
});

$$('[data-modal-open]').forEach((el) => {
  el.addEventListener('click', (e) => { e.preventDefault(); openModal(); });
});

$$('[data-scroll]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    if (navMenu && navMenu.classList.contains('is-open')) closeMenu();
    scrollToId(el.dataset.scroll);
  });
});

// Пункт «Контакты» (страница) и «Начать проект» (модалка) внутри меню
const navContact = document.getElementById('navContact');
if (navContact) navContact.addEventListener('click', (e) => {
  e.preventDefault();
  closeMenu();
  navigateTo('contact.html');
});
const menuStart = document.getElementById('menuStart');
if (menuStart) menuStart.addEventListener('click', (e) => { e.preventDefault(); closeMenu(); openModal(); });
