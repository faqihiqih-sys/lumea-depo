import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// ============================================================================
// EDITORIAL KINETIC TYPOGRAPHY & DISTINCT CARDS — 6 SUB-HALAMAN LUMEA
// Semua efek kinetic tetap aktif, tetapi bebas blank frame, bebas area kosong,
// bebas huruf terpotong, dan tidak meredupkan paragraf biasa.
// (Footer spotlight .giant-wordmark tetap dikelola penuh oleh pages.js)
// ============================================================================

const EXCLUDE_SELECTOR = [
  '#site-header',
  '.site-header',
  'nav',
  '#mobile-menu',
  'footer',
  '.giant-wordmark',
  '#custom-cursor',
  '#floating-preview',
  '#preloader',
  '#article-modal',
  '.article-modal',
  'button',
  'input',
  'textarea',
  'select',
  'label',
  'form',
  'table',
  'script',
  'style',
  'svg',
  '[data-no-kinetic]',
  '.no-kinetic',
].join(', ');

function isExcluded(el) {
  return !el || Boolean(el.closest(EXCLUDE_SELECTOR));
}

function isInViewport(el, ratio = 0.98) {
  const rect = el.getBoundingClientRect();
  return rect.top < window.innerHeight * ratio && rect.bottom > 0;
}

function parseRgba(str) {
  const m = str && str.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(',').map((v) => parseFloat(v.trim()));
  return { r: p[0], g: p[1], b: p[2], a: Number.isFinite(p[3]) ? p[3] : 1 };
}

function isLightSurface(el) {
  let cur = el;
  while (cur && cur !== document.documentElement) {
    const bg = parseRgba(getComputedStyle(cur).backgroundColor);
    if (bg && bg.a > 0.25) {
      const luma = 0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b;
      return luma > 145;
    }
    cur = cur.parentElement;
  }
  return false;
}

// Pecah teks jadi span kata tanpa merusak inline tag (em, span, strong)
function splitElementIntoTokens(el, wordClass, maskClass = '') {
  if (el.dataset.ktSplit === 'true') {
    return Array.from(el.querySelectorAll(`.${wordClass}`));
  }

  const words = [];

  function walk(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const value = node.nodeValue || '';
      if (!value.trim()) return;

      const frag = document.createDocumentFragment();
      value.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
          return;
        }

        const inner = document.createElement('span');
        inner.className = wordClass;
        inner.textContent = part;

        if (maskClass) {
          const mask = document.createElement('span');
          mask.className = maskClass;
          mask.appendChild(inner);
          frag.appendChild(mask);
        } else {
          frag.appendChild(inner);
        }
        words.push(inner);
      });

      node.parentNode?.replaceChild(frag, node);
      return;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const tag = node.tagName.toLowerCase();
      if (tag === 'br' || tag === 'svg' || tag === 'img' || tag === 'i' || tag === 'button') return;
      if ((maskClass && node.classList.contains(maskClass)) || node.classList.contains(wordClass)) {
        return;
      }
      Array.from(node.childNodes).forEach(walk);
    }
  }

  Array.from(el.childNodes).forEach(walk);
  el.dataset.ktSplit = 'true';
  return words;
}

// Debounced refresh supaya posisi trigger akurat setelah gambar/font selesai dimuat
let refreshTimer = null;
function scheduleRefresh(delay = 120) {
  if (refreshTimer) clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    ScrollTrigger.refresh();
  }, delay);
}

// ----------------------------------------------------------------------------
// 1. TOP SCROLL PROGRESS HAIRLINE
// ----------------------------------------------------------------------------
function initScrollProgress() {
  if (document.querySelector('.kt-scroll-bar')) return;
  const bar = document.createElement('div');
  bar.className = 'kt-scroll-bar';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  gsap.fromTo(
    bar,
    { scaleX: 0 },
    {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.12,
      },
    }
  );
}

// ----------------------------------------------------------------------------
// 2. VERTICAL KINETIC ROLL (khusus [data-kinetic="roll"])
// ----------------------------------------------------------------------------
function initRoll(el) {
  if (el.children.length > 0 || el.dataset.ktRollInit === 'true') return;
  const text = (el.textContent || '').trim();
  if (!text) return;

  el.dataset.ktRollInit = 'true';
  el.classList.add('kt-roll');
  el.setAttribute('aria-label', text);
  el.innerHTML = `
    <span class="kt-roll-track" aria-hidden="true">
      <span class="kt-roll-item">${text}</span>
      <span class="kt-roll-item kt-roll-clone">${text}</span>
    </span>
  `;
}

// ----------------------------------------------------------------------------
// 3. DETEKSI CARD ASLI (lewati split 2-kolom gambar + teks seperti LAYANAN / Tahap)
// ----------------------------------------------------------------------------
function isMediaOnlyBlock(el) {
  return Boolean(el.querySelector('img')) && (el.textContent || '').trim().length < 28;
}

function isLikelyCard(el, containerWidth, isMobile) {
  if (!el || isExcluded(el)) return false;
  if (!['DIV', 'ARTICLE', 'LI', 'A', 'FIGURE'].includes(el.tagName)) return false;
  if (el.classList.contains('accordion-panel') || el.matches('[data-filter-group] *')) return false;

  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  if (rect.height < 85 || rect.width < 150) return false;
  if (!isMobile && containerWidth > 420 && rect.width > containerWidth * 0.94) return false;

  return (
    Boolean(el.querySelector('h2, h3, h4, img, .count-num')) ||
    (el.textContent || '').trim().length >= 28
  );
}

function collectCards(isMobile) {
  const registered = new Set();
  const entries = [];

  const register = (el, variant, localIdx) => {
    if (!el || registered.has(el) || isExcluded(el)) return;
    if (el.classList.contains('is-hidden') || el.hidden) return;
    if (Array.from(registered).some((prev) => prev.contains(el) || el.contains(prev))) return;
    registered.add(el);
    entries.push({ el, variant, idx: localIdx });
  };

  // A. FAQ / Accordion rows
  document.querySelectorAll('.accordion-item').forEach((el, i) => register(el, 'row', i));

  // B. Metrics grid (profil-depo.html)
  const metricCandidates = new Set([
    ...document.querySelectorAll('#metrics-grid > *'),
    ...Array.from(document.querySelectorAll('.count-num'))
      .map((num) => num.closest('#metrics-grid > *, [class*="metric"], [class*="stat"], li, div'))
      .filter(Boolean),
  ]);
  Array.from(metricCandidates).forEach((el, i) => register(el, 'metric', i));

  // C. Editorial / Jurnal (jurnal.html)
  document
    .querySelectorAll('[data-article], .journal-card, main article')
    .forEach((el, i) => register(el, 'editorial', i));

  // D. Filterable Unit Catalog (tipe-unit.html)
  document.querySelectorAll('[data-filter-item]').forEach((el, i) => register(el, 'unit', i));

  // E. Deteksi otomatis card grid sejati (mis. 3 pilar di profil-depo.html)
  const rootScope = document.querySelector('main') || document.body;
  const pool = ['panel', 'editorial', 'unit'];
  let poolCursor = 0;

  rootScope.querySelectorAll('div, ul, section').forEach((container) => {
    if (isExcluded(container) || registered.has(container)) return;
    if (container.closest('#metrics-grid, [data-filter-group], .accordion')) return;

    const style = getComputedStyle(container);
    const isGrid = style.display === 'grid' || style.display === 'inline-grid';
    const isWrapFlex =
      (style.display === 'flex' || style.display === 'inline-flex') && style.flexWrap !== 'nowrap';
    if (!isGrid && !isWrapFlex) return;

    const children = Array.from(container.children).filter(
      (child) => child.nodeType === Node.ELEMENT_NODE
    );
    if (children.length < 2) return;

    const cRect = container.getBoundingClientRect();
    const validChildren = children.filter(
      (child) => !registered.has(child) && isLikelyCard(child, cRect.width, isMobile)
    );
    if (validChildren.length < 2) return;

    // Lewati split feature row 2-kolom (1 sisi gambar saja, 1 sisi teks saja)
    if (
      validChildren.length === 2 &&
      isMediaOnlyBlock(validChildren[0]) !== isMediaOnlyBlock(validChildren[1])
    ) {
      return;
    }

    const hasNested = validChildren.some((c) =>
      Array.from(registered).some((prev) => c.contains(prev))
    );
    if (hasNested) return;

    const variant = pool[poolCursor % pool.length];
    poolCursor += 1;
    validChildren.forEach((child, i) => register(child, variant, i));
  });

  return entries;
}

// ----------------------------------------------------------------------------
// 4. HOVER SHEEN RINGAN (Desktop GPU)
// ----------------------------------------------------------------------------
function attachCardSheen(card, isDesktop) {
  if (!isDesktop) return;
  let rafId = null;
  let px = 0;
  let py = 0;

  card.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const rect = card.getBoundingClientRect();
      px = e.clientX - rect.left;
      py = e.clientY - rect.top;
      card.classList.add('is-spot');
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          rafId = null;
          card.style.setProperty('--mx', `${px}px`);
          card.style.setProperty('--my', `${py}px`);
        });
      }
    },
    { passive: true }
  );

  card.addEventListener('pointerleave', () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    card.classList.remove('is-spot');
  });
}

function getCardMediaBox(card) {
  const img = card.querySelector('img');
  if (!img || !img.parentElement || img.parentElement === card) return { img: null, mediaBox: null };
  const box = img.parentElement;
  if (box.querySelector('h1, h2, h3, h4, p')) return { img: null, mediaBox: null };
  box.classList.add('kt-media');
  return { img, mediaBox: box };
}

// ----------------------------------------------------------------------------
// 5. ANIMASI BERBEDA TIAP TIPE CARD (tanpa opacity 0 / tanpa kotak kosong)
// ----------------------------------------------------------------------------
function animateCard(entry, isMobile, isDesktop) {
  const { el: card, variant, idx } = entry;
  const light = isLightSurface(card);
  card.classList.add('kt-card', `kt-card--${variant}`, light ? 'kt-on-light' : 'kt-on-dark');
  card.dataset.ktCard = variant;

  const { img, mediaBox } = getCardMediaBox(card);

  // A. UNIT / KATALOG — Vertical Partial Curtain + Subtle Parallax + Bottom Hairline
  if (variant === 'unit') {
    attachCardSheen(card, isDesktop);

    if (mediaBox && img) {
      if (!isInViewport(card, 0.98)) {
        gsap.fromTo(
          mediaBox,
          { clipPath: 'inset(20% 0% 0% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.62,
            delay: (idx % 3) * 0.035,
            ease: 'power3.out',
            clearProps: 'clipPath',
            scrollTrigger: { trigger: card, start: 'top 99%', once: true },
          }
        );
      }

      gsap.fromTo(
        img,
        { scale: 1.1, yPercent: -3.5 },
        {
          scale: 1.03,
          yPercent: 4,
          ease: 'none',
          scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: 0.45 },
        }
      );
    }

    if (!isInViewport(card, 0.98)) {
      gsap.fromTo(
        card,
        { y: isMobile ? 16 : 22, opacity: 0.68 },
        {
          y: 0,
          opacity: 1,
          duration: 0.54,
          delay: (idx % 3) * 0.035,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: card, start: 'top 99%', once: true },
        }
      );
    }
    return;
  }

  // B. EDITORIAL / JURNAL — Horizontal Partial Curtain + Parallax (sebaris tetap rata!)
  if (variant === 'editorial') {
    if (mediaBox && img) {
      if (!isInViewport(card, 0.98)) {
        gsap.fromTo(
          mediaBox,
          { clipPath: 'inset(0% 18% 0% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.64,
            delay: (idx % 3) * 0.03,
            ease: 'power3.out',
            clearProps: 'clipPath',
            scrollTrigger: { trigger: card, start: 'top 99%', once: true },
          }
        );
      }

      gsap.fromTo(
        img,
        { yPercent: -4.5, scale: 1.1 },
        {
          yPercent: 4.5,
          scale: 1.1,
          ease: 'none',
          scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: 0.5 },
        }
      );
    }

    if (!isInViewport(card, 0.98)) {
      gsap.fromTo(
        card,
        { y: isMobile ? 14 : 20, opacity: 0.72 },
        {
          y: 0,
          opacity: 1,
          duration: 0.52,
          delay: (idx % 3) * 0.03,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: card, start: 'top 99%', once: true },
        }
      );
    }
    return;
  }

  // C. METRIC MONOLITH — Scrubbed Top Laser Rule + Clean Rise
  if (variant === 'metric') {
    gsap.fromTo(
      card,
      { '--kt-line': 0.15 },
      {
        '--kt-line': 1,
        ease: 'none',
        scrollTrigger: { trigger: card, start: 'top 98%', end: 'top 58%', scrub: 0.4 },
      }
    );

    if (!isInViewport(card, 0.98)) {
      gsap.fromTo(
        card,
        { y: 18, opacity: 0.72 },
        {
          y: 0,
          opacity: 1,
          duration: 0.5,
          delay: (idx % 4) * 0.035,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: card, start: 'top 99%', once: true },
        }
      );
    }
    return;
  }

  // D. PANEL (mis. 3 pilar Fondasi Kerja LUMEA) — Surface + Corner Index + Cursor Sheen
  if (variant === 'panel') {
    attachCardSheen(card, isDesktop);
    const hasImg = Boolean(card.querySelector('img'));
    const hasLeadingNum = /^\s*0?\d\b/.test(card.textContent || '');
    if (!hasImg && !hasLeadingNum && !card.querySelector('.count-num')) {
      card.dataset.ktIdx = String((idx % 9) + 1).padStart(2, '0');
    }

    if (!isInViewport(card, 0.98)) {
      gsap.fromTo(
        card,
        { y: isMobile ? 16 : 22, opacity: 0.72 },
        {
          y: 0,
          opacity: 1,
          duration: 0.52,
          delay: (idx % 3) * 0.035,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: card, start: 'top 99%', once: true },
        }
      );
    }
    return;
  }

  // E. ROW / ACCORDION — Horizontal Settle + Lime Hairline
  if (!isInViewport(card, 0.98)) {
    gsap.fromTo(
      card,
      { x: isMobile ? -10 : -16, opacity: 0.72 },
      {
        x: 0,
        opacity: 1,
        duration: 0.48,
        delay: (idx % 5) * 0.03,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: card, start: 'top 99%', once: true },
      }
    );
  }
}

// ----------------------------------------------------------------------------
// 6. FOTO SPLIT FEATURE ROW (LAYANAN 01-04 & Tahap 01-03) — Curtain Halus + Parallax
// ----------------------------------------------------------------------------
function initSplitMediaImages(heroSection) {
  document.querySelectorAll('main img').forEach((img) => {
    if (isExcluded(img) || img.closest('[data-kt-card], .kt-media')) return;
    if (heroSection && heroSection.contains(img)) return;
    const box = img.parentElement;
    if (!box || box.querySelector('h1, h2, h3, h4, p')) return;

    box.classList.add('kt-media');

    if (!isInViewport(box, 0.98)) {
      gsap.fromTo(
        box,
        { clipPath: 'inset(16% 0% 0% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.62,
          ease: 'power3.out',
          clearProps: 'clipPath',
          scrollTrigger: { trigger: box, start: 'top 99%', once: true },
        }
      );
    }

    gsap.fromTo(
      img,
      { yPercent: -4.5, scale: 1.09 },
      {
        yPercent: 4.5,
        scale: 1.09,
        ease: 'none',
        scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: 0.45 },
      }
    );
  });
}

// ----------------------------------------------------------------------------
// 7. RE-ANIMASI FILTER KATEGORI (instan tanpa flash kosong)
// ----------------------------------------------------------------------------
function bindFilterReanimation() {
  document.addEventListener('lumea:filter', (e) => {
    const items = Array.from(e.detail?.items || []);
    const visible = items.filter((item) => !item.classList.contains('is-hidden'));
    if (!visible.length) return;

    visible.forEach((item) => {
      ScrollTrigger.getAll().forEach((st) => {
        if (st.trigger === item) st.kill();
      });
    });

    gsap.fromTo(
      visible,
      { y: 12, opacity: 0.72 },
      {
        y: 0,
        opacity: 1,
        duration: 0.34,
        stagger: 0.03,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      }
    );

    scheduleRefresh(160);
  });
}

// ----------------------------------------------------------------------------
// 8. INISIALISASI UTAMA
// ----------------------------------------------------------------------------
export function initSubpageKinetic() {
  if (document.documentElement.dataset.ktInit === 'true') return;
  document.documentElement.dataset.ktInit = 'true';

  const isHomePage = Boolean(
    document.getElementById('pinned-track') && document.getElementById('manifesto-text')
  );
  if (isHomePage) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('kt-reduced');
    return;
  }

  const isDesktop = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isMobile = window.innerWidth <= 768;

  initScrollProgress();
  bindFilterReanimation();

  // A. Card Choreography
  const cardEntries = collectCards(isMobile);
  cardEntries.forEach((entry) => animateCard(entry, isMobile, isDesktop));

  // B. Hero Kinetic Stage — LANGSUNG TERLIHAT DI FRAME 00:00 (tanpa blank!)
  const heroH1 = Array.from(document.querySelectorAll('h1')).find((el) => !isExcluded(el)) || null;
  const heroSection = heroH1?.closest('main > section, section, header:not(#site-header)') || null;

  if (heroH1) {
    heroH1.classList.add('kt-hero-safe');
    const heroWords = splitElementIntoTokens(heroH1, 'kt-word', 'kt-mask');

    if (heroWords.length) {
      gsap.fromTo(
        heroWords,
        { yPercent: 46, opacity: 0.74 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.56,
          stagger: 0.025,
          delay: 0,
          ease: 'power3.out',
        }
      );
    }

    if (heroSection) {
      gsap.to(heroH1, {
        y: isMobile ? -14 : -26,
        ease: 'none',
        force3D: true,
        scrollTrigger: {
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.45,
        },
      });

      const heroSub = heroSection.querySelector('p');
      if (heroSub && !isExcluded(heroSub) && !heroSub.closest('[data-kt-card]')) {
        heroSub.classList.add('kt-hero-safe');
        gsap.fromTo(
          heroSub,
          { y: 12, opacity: 0.78 },
          { y: 0, opacity: 1, duration: 0.5, delay: 0.04, ease: 'power3.out' }
        );

        gsap.to(heroSub, {
          y: isMobile ? -8 : -14,
          ease: 'none',
          force3D: true,
          scrollTrigger: {
            trigger: heroSection,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.45,
          },
        });
      }

      // Breadcrumb / eyebrow hero wipe parsial (tetap terbaca sejak awal)
      heroSection.querySelectorAll('a, span, div').forEach((el) => {
        if (el === heroH1 || heroH1.contains(el) || el.closest('[data-kt-card], button')) return;
        const cls = typeof el.className === 'string' ? el.className : '';
        if (/breadcrumb|eyebrow|kicker|label/i.test(cls)) {
          el.classList.add('kt-hero-safe');
          gsap.fromTo(
            el,
            { clipPath: 'inset(0% 24% 0% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.55,
              ease: 'power3.out',
              clearProps: 'clipPath',
            }
          );
        }
      });

      heroSection.querySelectorAll('img').forEach((img) => {
        if (img.closest('[data-kt-card]')) return;
        gsap.fromTo(
          img,
          { scale: 1.07 },
          {
            scale: 1,
            yPercent: 6,
            ease: 'none',
            scrollTrigger: {
              trigger: heroSection,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.45,
            },
          }
        );
      });
    }
  }

  // C. Split Feature Images (LAYANAN 01-04 & Tahap 01-03)
  initSplitMediaImages(heroSection);

  // D. Manifesto Scroll Illumination — HANYA pernyataan besar / quote / opt-in
  const manifestoSet = new Set();
  document
    .querySelectorAll('[data-kinetic="manifesto"], main blockquote, main p, main h2')
    .forEach((el) => {
      if (isExcluded(el) || el.dataset.ktSplit === 'true') return;
      if (heroSection && heroSection.contains(el)) return;
      if (el.closest('[data-kt-card], .accordion-panel, h1')) return;

      const wordsCount = (el.textContent || '').trim().split(/\s+/).filter(Boolean).length;
      const fontSize = parseFloat(getComputedStyle(el).fontSize) || 0;
      const isOptIn = el.dataset.kinetic === 'manifesto' || el.tagName === 'BLOCKQUOTE';
      const isLargeStatementP = el.tagName === 'P' && fontSize >= 22 && wordsCount >= 8 && wordsCount <= 85;
      const isLongEditorialH2 = el.tagName === 'H2' && wordsCount >= 12 && wordsCount <= 60;

      if (isOptIn || isLargeStatementP || isLongEditorialH2) {
        manifestoSet.add(el);
      }
    });

  manifestoSet.forEach((el) => {
    el.classList.add('kt-manifesto', isLightSurface(el) ? 'kt-on-light' : 'kt-on-dark');
    el.dataset.ktManifesto = 'true';
    const words = splitElementIntoTokens(el, 'kt-m-word');
    if (!words.length) return;

    const updateProgress = (progress) => {
      const floatIdx = progress * (words.length + 0.5);
      const activeIdx = Math.floor(floatIdx);
      words.forEach((w, i) => {
        if (i < activeIdx) {
          w.classList.add('is-lit');
          w.classList.remove('is-active');
        } else if (i === activeIdx && progress > 0.02 && progress < 0.98) {
          w.classList.add('is-lit', 'is-active');
        } else {
          w.classList.remove('is-lit', 'is-active');
        }
      });
    };

    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const initProgress = Math.max(0, Math.min(1, (vh * 0.92 - rect.top) / (vh * 0.5)));
    updateProgress(initProgress);

    ScrollTrigger.create({
      trigger: el,
      start: 'top 92%',
      end: 'top 42%',
      scrub: true,
      onUpdate: (self) => updateProgress(self.progress),
    });
  });

  // E. Heading H2 / H3: Word Rise + Word Convergence + Italic Accent Glide
  const headings = Array.from(document.querySelectorAll('h2, h3, [data-kinetic="split"]')).filter(
    (el) =>
      el !== heroH1 &&
      !manifestoSet.has(el) &&
      !isExcluded(el) &&
      !el.closest('[data-kt-card]') &&
      !el.matches('[data-kinetic="roll"]')
  );

  headings.forEach((el) => {
    if (el.parentElement?.closest('[data-kt-split="true"]')) return;

    const words = splitElementIntoTokens(el, 'kt-word', 'kt-mask');
    if (!words.length) return;

    const isBig = el.tagName === 'H2' || el.dataset.kinetic === 'split';

    if (!isInViewport(el, 0.98)) {
      gsap.fromTo(
        words,
        { yPercent: isBig ? 48 : 38, opacity: 0.58 },
        {
          yPercent: 0,
          opacity: 1,
          duration: isBig ? 0.54 : 0.46,
          stagger: isBig ? 0.022 : 0.016,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 99%', once: true },
        }
      );
    }

    // Word Convergence halus pada .kt-mask (desktop, lurus tanpa miring/skew)
    if (isBig && !isMobile) {
      const masks = Array.from(el.querySelectorAll('.kt-mask'));
      if (masks.length >= 2 && masks.length <= 9) {
        const mid = (masks.length - 1) / 2;
        masks.forEach((mask, i) => {
          const delta = i - mid;
          if (Math.abs(delta) < 0.05) return;
          const startX = Math.max(-18, Math.min(18, delta * 10));
          gsap.fromTo(
            mask,
            { x: startX },
            {
              x: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top 99%',
                end: 'top 52%',
                scrub: 0.35,
              },
            }
          );
        });
      }
    }

    // Italic Accent Glide (hanya untuk frasa pendek 1–3 kata agar wrap tetap aman)
    el.querySelectorAll('em, span[class*="accent"], span[class*="lime"]').forEach((acc) => {
      if (acc.classList.contains('kt-mask') || acc.classList.contains('kt-word')) return;
      const count = (acc.textContent || '').trim().split(/\s+/).filter(Boolean).length;
      if (count === 0 || count > 3) return;
      acc.classList.add('kt-accent-glide');
      gsap.fromTo(
        acc,
        { y: 9 },
        {
          y: -4,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top 98%',
            end: 'bottom 25%',
            scrub: 0.45,
          },
        }
      );
    });
  });

  // F. Eyebrow / Kicker Clean Line Wipe (tetap terbaca sejak awal, tanpa scramble)
  document
    .querySelectorAll(
      'main [class*="eyebrow"], main [class*="kicker"], main [class*="section-label"], main [class*="sub-label"]'
    )
    .forEach((el) => {
      if (isExcluded(el) || el.closest('h1, h2, h3, [data-kt-card], .count-num')) return;
      if (heroSection && heroSection.contains(el)) return;
      if (!(el.textContent || '').trim()) return;

      el.classList.add('kt-eyebrow', isLightSurface(el) ? 'kt-on-light' : 'kt-on-dark');
      if (!isInViewport(el, 0.98)) {
        gsap.fromTo(
          el,
          { clipPath: 'inset(0% 25% 0% 0%)', '--kt-rule': 0 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            '--kt-rule': 1,
            duration: 0.56,
            ease: 'power3.out',
            clearProps: 'clipPath',
            scrollTrigger: { trigger: el, start: 'top 99%', once: true },
          }
        );
      }
    });

  // G. Paragraf deskripsi biasa — tetap tajam & terbaca penuh (tanpa diredupkan!)
  document.querySelectorAll('main p, section p').forEach((el) => {
    if (
      isExcluded(el) ||
      el.dataset.ktSplit === 'true' ||
      el.dataset.ktManifesto === 'true' ||
      (heroSection && heroSection.contains(el)) ||
      el.closest('[data-kt-card], .accordion-panel, h1, h2, h3')
    ) {
      return;
    }
    if (!(el.textContent || '').trim()) return;
    if (isInViewport(el, 0.98)) return;

    gsap.fromTo(
      el,
      { y: 14, opacity: 0.72 },
      {
        y: 0,
        opacity: 1,
        duration: 0.46,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: el, start: 'top 99%', once: true },
      }
    );
  });

  // H. Drift & Roll eksplisit
  document.querySelectorAll('[data-kinetic="drift"]').forEach((el) => {
    if (isExcluded(el)) return;
    const shift = Number(el.dataset.driftX || -70);
    gsap.fromTo(
      el,
      { x: 0 },
      {
        x: shift,
        ease: 'none',
        scrollTrigger: {
          trigger: el.closest('section') || el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.4,
        },
      }
    );
  });

  document.querySelectorAll('[data-kinetic="roll"]').forEach((el) => {
    if (!isExcluded(el)) initRoll(el);
  });

  // I. Refresh otomatis saat font & semua gambar selesai dimuat
  document.querySelectorAll('main img').forEach((img) => {
    if (!img.complete) {
      img.addEventListener('load', () => scheduleRefresh(120), { once: true });
      img.addEventListener('error', () => scheduleRefresh(120), { once: true });
    }
  });
  ScrollTrigger.refresh();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => scheduleRefresh(80));
  }
  window.addEventListener('load', () => scheduleRefresh(100), { once: true });

  console.info('[LUMEA] Subpage kinetic aktif:', {
    headings: headings.length,
    manifesto: manifestoSet.size,
    cards: cardEntries.length,
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSubpageKinetic, { once: true });
} else {
  initSubpageKinetic();
}