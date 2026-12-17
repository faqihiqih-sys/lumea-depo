import './style.css';
import './pages.css';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// 1. LENIS SMOOTH SCROLL
const lenis = new Lenis({
  duration: 1.15,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
});

lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => {
  lenis.raf(time * 1000);
});
gsap.ticker.lagSmoothing(0);

// 2. AUTO-HIDE NAVBAR & MOBILE MENU
const header = document.getElementById('site-header');
const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
const mobileMenu = document.getElementById('mobile-menu');
let lastScrollY = window.scrollY;

function setMobileMenu(open) {
  if (!mobileMenu || !mobileMenuToggle || !header) return;
  mobileMenu.classList.toggle('is-open', open);
  header.classList.toggle('menu-open', open);
  header.classList.remove('nav-hidden');
  mobileMenuToggle.textContent = open ? 'CLOSE' : 'MENU';
  mobileMenuToggle.setAttribute('aria-expanded', String(open));
  mobileMenu.setAttribute('aria-hidden', String(!open));
  if (open) lenis.stop();
  else lenis.start();
}

mobileMenuToggle?.addEventListener('click', () => {
  setMobileMenu(!mobileMenu.classList.contains('is-open'));
});

mobileMenu?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMobileMenu(false));
});

window.addEventListener('resize', () => {
  if (window.innerWidth > 960 && mobileMenu?.classList.contains('is-open')) {
    setMobileMenu(false);
  }
});

window.addEventListener(
  'scroll',
  () => {
    if (!header || mobileMenu?.classList.contains('is-open')) return;
    const currentScrollY = window.scrollY;
    if (currentScrollY <= 60) {
      header.classList.remove('nav-hidden', 'nav-scrolled');
    } else if (currentScrollY > lastScrollY && currentScrollY > 110) {
      header.classList.add('nav-hidden');
    } else if (currentScrollY < lastScrollY) {
      header.classList.remove('nav-hidden');
      header.classList.add('nav-scrolled');
    }
    lastScrollY = currentScrollY;
  },
  { passive: true }
);

// 3. CUSTOM MAGNETIC CURSOR
const cursor = document.getElementById('custom-cursor');
const cursorLabel = document.getElementById('cursor-label');
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let cursorX = mouseX;
let cursorY = mouseY;

window.addEventListener('mousemove', (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
});

function animateCursor() {
  cursorX += (mouseX - cursorX) * 0.16;
  cursorY += (mouseY - cursorY) * 0.16;
  if (cursor) {
    cursor.style.left = `${cursorX}px`;
    cursor.style.top = `${cursorY}px`;
  }
  requestAnimationFrame(animateCursor);
}
animateCursor();

document.querySelectorAll('[data-cursor]').forEach((el) => {
  el.addEventListener('mouseenter', () => {
    if (!cursor || !cursorLabel) return;
    cursorLabel.textContent = el.dataset.cursor;
    cursor.classList.add('active');
  });
  el.addEventListener('mouseleave', () => {
    cursor?.classList.remove('active');
  });
});

// 4. ANIMASI MASUK HERO & ELEMEN SCROLL
const heroItems = document.querySelectorAll('.sub-anim');
if (heroItems.length) {
  gsap.from(heroItems, {
    y: 28,
    opacity: 0,
    duration: 0.95,
    stagger: 0.1,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
  });
}

gsap.utils.toArray('.reveal-up').forEach((el) => {
  gsap.from(el, {
    y: 40,
    opacity: 0,
    duration: 0.9,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
    scrollTrigger: {
      trigger: el,
      start: 'top 86%',
      once: true,
    },
  });
});

// 5. COUNT-UP METRICS (profil-depo.html)
const countNums = document.querySelectorAll('.count-num');
if (countNums.length) {
  let counted = false;
  ScrollTrigger.create({
    trigger: '#metrics-grid',
    start: 'top 82%',
    onEnter: () => {
      if (counted) return;
      counted = true;
      countNums.forEach((el) => {
        const target = Number(el.dataset.target);
        const obj = { val: 0 };
        gsap.to(obj, {
          val: target,
          duration: 1.7,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = Math.floor(obj.val).toLocaleString('id-ID');
          },
        });
      });
    },
  });
}

// 6. FILTER KATEGORI INTERAKTIF (tipe-unit.html & jurnal.html)
document.querySelectorAll('[data-filter-group]').forEach((bar) => {
  const groupName = bar.dataset.filterGroup;
  const items = document.querySelectorAll(`[data-filter-item="${groupName}"]`);
  bar.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      bar.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      items.forEach((item) => {
        const match = filter === 'all' || item.dataset.category === filter;
        item.classList.toggle('is-hidden', !match);
      });
      ScrollTrigger.refresh();
    });
  });
});

// 7. ACCORDION FAQ (alur-kerja.html & kontak.html)
document.querySelectorAll('.accordion-trigger').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const item = trigger.closest('.accordion-item');
    const panel = item?.querySelector('.accordion-panel');
    if (!item || !panel) return;
    const isOpen = item.classList.contains('is-open');

    item.parentElement?.querySelectorAll('.accordion-item.is-open').forEach((openItem) => {
      openItem.classList.remove('is-open');
      const openPanel = openItem.querySelector('.accordion-panel');
      if (openPanel) openPanel.style.maxHeight = null;
    });

    if (!isOpen) {
      item.classList.add('is-open');
      panel.style.maxHeight = `${panel.scrollHeight}px`;
    }
  });
});

// 8. MODAL BACA ARTIKEL (jurnal.html)
const modal = document.getElementById('article-modal');
if (modal) {
  const modalImg = document.getElementById('modal-img');
  const modalMeta = document.getElementById('modal-meta');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');

  function openArticle(card) {
    if (modalImg) modalImg.src = card.dataset.img || '';
    if (modalMeta) modalMeta.textContent = card.dataset.meta || '';
    if (modalTitle) modalTitle.textContent = card.dataset.title || '';
    if (modalBody) {
      const paragraphs = (card.dataset.content || '').split('||');
      modalBody.innerHTML = paragraphs.map((p) => `<p>${p.trim()}</p>`).join('');
    }
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    lenis.stop();
  }

  function closeArticle() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    lenis.start();
  }

  document.querySelectorAll('[data-article]').forEach((card) => {
    card.addEventListener('click', () => openArticle(card));
  });

  document.getElementById('modal-close')?.addEventListener('click', closeArticle);
  modal.querySelector('.article-modal-backdrop')?.addEventListener('click', closeArticle);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeArticle();
  });
}

// 9. FORM KONTAK & FOOTER NEWSLETTER
document.getElementById('contact-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;
  const nama = form.nama.value.trim();
  const perusahaan = form.perusahaan.value.trim();
  const layanan = form.layanan.value;
  const pesan = form.pesan.value.trim();
  const waText = encodeURIComponent(
    `Halo Tim LUMEA, saya ${nama}${perusahaan ? ` dari ${perusahaan}` : ''}.\nKebutuhan: ${layanan}\nPesan: ${pesan}`
  );
  const feedback = document.getElementById('contact-feedback');
  if (feedback) {
    feedback.innerHTML = `Permintaan tercatat. Untuk respon cepat, lanjutkan via <a href="https://wa.me/6285930411943?text=${waText}" target="_blank" rel="noopener">WhatsApp 085930411943</a>.`;
  }
  form.reset();
});

document.getElementById('email-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const fb = document.getElementById('form-feedback');
  if (fb) fb.textContent = 'Terima kasih. Tim operasional LUMEA akan segera menghubungi Anda.';
  e.target.reset();
});

document.getElementById('back-to-top')?.addEventListener('click', () => {
  lenis.scrollTo(0, { duration: 1.4 });
});

// 10. GIANT FOOTER WORDMARK — SPOTLIGHT LAMP (IDENTIK DENGAN HOMEPAGE)
const giantWordmark = document.querySelector('.giant-wordmark');
if (giantWordmark) {
  const rawText = giantWordmark.textContent.trim();
  giantWordmark.setAttribute('aria-label', rawText);
  giantWordmark.innerHTML = `
    <span class="gw-stage" aria-hidden="true">
      <span class="gw-beam"></span>
      <span class="gw-layer gw-base">${rawText}</span>
      <span class="gw-layer gw-halo">${rawText}</span>
      <span class="gw-layer gw-lit">${rawText}</span>
    </span>
  `;

  const gwStage = giantWordmark.querySelector('.gw-stage');
  const gwBeam = giantWordmark.querySelector('.gw-beam');
  let spotX = 0;
  let spotY = 0;
  let targetX = 0;
  let targetY = 0;
  let spotOpacity = 0;
  let targetOpacity = 0;
  let spotLerp = 0.18;
  let spotRafId = null;

  function applySpotlight() {
    gwStage.style.setProperty('--spot-x', `${spotX}px`);
    gwStage.style.setProperty('--spot-y', `${spotY}px`);
    gwStage.style.setProperty('--spot-opacity', spotOpacity.toFixed(3));
    gwBeam.style.transform = `translate3d(${spotX}px, ${spotY}px, 0) translate(-50%, -50%)`;
  }

  function tickSpotlight() {
    spotX += (targetX - spotX) * spotLerp;
    spotY += (targetY - spotY) * spotLerp;
    spotOpacity += (targetOpacity - spotOpacity) * 0.12;
    applySpotlight();
    const settled =
      Math.abs(targetX - spotX) < 0.25 &&
      Math.abs(targetY - spotY) < 0.25 &&
      Math.abs(targetOpacity - spotOpacity) < 0.005;
    if (!settled) {
      spotRafId = requestAnimationFrame(tickSpotlight);
    } else {
      spotX = targetX;
      spotY = targetY;
      spotOpacity = targetOpacity;
      applySpotlight();
      spotRafId = null;
    }
  }

  function ensureSpotlightLoop() {
    if (!spotRafId) spotRafId = requestAnimationFrame(tickSpotlight);
  }

  function setSpotTarget(clientX, clientY, lerpSpeed = 0.18) {
    const rect = gwStage.getBoundingClientRect();
    targetX = clientX - rect.left;
    targetY = clientY - rect.top;
    spotLerp = lerpSpeed;
    if (spotOpacity < 0.04) {
      spotX = targetX;
      spotY = targetY;
    }
    targetOpacity = 1;
    ensureSpotlightLoop();
  }

  function hideSpotlight() {
    targetOpacity = 0;
    ensureSpotlightLoop();
  }

  giantWordmark.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') setSpotTarget(e.clientX, e.clientY, 0.18);
  });
  giantWordmark.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') setSpotTarget(e.clientX, e.clientY, 0.18);
  });
  giantWordmark.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') hideSpotlight();
  });
  giantWordmark.addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches[0];
      if (t) setSpotTarget(t.clientX, t.clientY, 0.3);
    },
    { passive: true }
  );
  giantWordmark.addEventListener(
    'touchmove',
    (e) => {
      const t = e.touches[0];
      if (t) setSpotTarget(t.clientX, t.clientY, 0.3);
    },
    { passive: true }
  );
  giantWordmark.addEventListener('touchend', hideSpotlight, { passive: true });
  giantWordmark.addEventListener('touchcancel', hideSpotlight, { passive: true });

  gsap.fromTo(
    gwStage,
    { y: 40, opacity: 0 },
    {
      y: 0,
      opacity: 1,
      duration: 1.05,
      ease: 'power3.out',
      scrollTrigger: { trigger: giantWordmark, start: 'top 92%', once: true },
    }
  );
}