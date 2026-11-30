/* ============================================================
   Yabello Ifa Boru — Main JavaScript
   Handles: mobile nav, image preview, campus and content sliders
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

  /* ---------- MOBILE NAV ---------- */
  const navToggle = document.getElementById('navToggle');
  const mainNav = document.getElementById('mainNav');

  if (navToggle && mainNav) {
    navToggle.addEventListener('click', () => {
      mainNav.classList.toggle('hidden');
      mainNav.classList.toggle('flex');
      mainNav.classList.toggle('absolute');
      mainNav.classList.toggle('top-full');
      mainNav.classList.toggle('left-0');
      mainNav.classList.toggle('w-full');
      mainNav.classList.toggle('bg-brand-600');
      mainNav.classList.toggle('border-b');
      mainNav.classList.toggle('border-brand-700');
      mainNav.classList.toggle('px-6');
      mainNav.classList.toggle('py-3');

      const icon = navToggle.querySelector('i');
      icon.classList.toggle('fa-bars');
      icon.classList.toggle('fa-xmark');
    });
  }

  function enableMouseDrag(track) {
    let pointerId = null;
    let startX = 0;
    let startScrollLeft = 0;
    let dragged = false;
    let previousScrollBehavior = '';

    track.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('button, a')) return;

      pointerId = event.pointerId;
      startX = event.clientX;
      startScrollLeft = track.scrollLeft;
      dragged = false;
      previousScrollBehavior = track.style.scrollBehavior;
      track.style.scrollBehavior = 'auto';
      track.style.cursor = 'grabbing';
      track.setPointerCapture(pointerId);
    });

    track.addEventListener('pointermove', event => {
      if (event.pointerId !== pointerId) return;

      const distance = event.clientX - startX;
      if (Math.abs(distance) > 5) dragged = true;
      if (dragged) {
        track.scrollLeft = startScrollLeft - distance;
        event.preventDefault();
      }
    });

    function endDrag(event) {
      if (event.pointerId !== pointerId) return;

      const wasDragged = dragged;
      if (track.hasPointerCapture(pointerId)) track.releasePointerCapture(pointerId);
      pointerId = null;
      dragged = false;
      track.style.scrollBehavior = previousScrollBehavior;
      track.style.cursor = '';
      if (event.type === 'pointerup' && wasDragged) track.dataset.dragged = 'true';
    }

    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('click', event => {
      if (track.dataset.dragged !== 'true') return;

      event.preventDefault();
      event.stopPropagation();
      delete track.dataset.dragged;
    }, true);
  }

  /* ---------- SLIDER IMAGE PREVIEW ---------- */
  const sliderImages = Array.from(document.querySelectorAll('[id$="Track"] img'));
  const heroSlides = Array.from(document.querySelectorAll('#heroBackground .hero-slide'));

  if (sliderImages.length || heroSlides.length) {
    const modal = document.createElement('div');
    const image = document.createElement('img');
    const closeButton = document.createElement('button');
    let activeTrigger = null;
    let previousOverflow = '';

    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Image preview');
    modal.hidden = true;
    modal.style.cssText = 'position:fixed;inset:0;z-index:1000;display:none;align-items:center;justify-content:center;padding:24px;background:rgba(8,14,30,.9);';

    image.alt = '';
    image.style.cssText = 'display:block;max-width:92vw;max-height:88vh;object-fit:contain;border-radius:8px;box-shadow:0 12px 40px rgba(0,0,0,.4);';

    closeButton.type = 'button';
    closeButton.textContent = '×';
    closeButton.setAttribute('aria-label', 'Close image preview');
    closeButton.style.cssText = 'position:absolute;top:16px;right:16px;width:44px;height:44px;border:0;border-radius:50%;background:#fff;color:#102345;font-size:32px;line-height:1;cursor:pointer;';

    modal.append(image, closeButton);
    document.body.appendChild(modal);

    function closePreview() {
      modal.hidden = true;
      modal.style.display = 'none';
      document.body.style.overflow = previousOverflow;
      if (activeTrigger && activeTrigger.isConnected) activeTrigger.focus();
      activeTrigger = null;
    }

    function openPreview(src, alt, trigger) {
      image.src = src;
      image.alt = alt;
      activeTrigger = trigger;
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      modal.hidden = false;
      modal.style.display = 'flex';
      closeButton.focus();
    }

    function registerImage(img) {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', `Open image: ${img.alt || 'preview'}`);
      img.style.cursor = 'zoom-in';
      img.addEventListener('click', () => openPreview(img.src, img.alt, img));
      img.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openPreview(img.src, img.alt, img);
        }
      });
    }

    sliderImages.forEach(registerImage);
    heroSlides.forEach((slide, index) => {
      slide.style.cursor = 'zoom-in';
      slide.addEventListener('click', () => {
        const backgroundImage = getComputedStyle(slide).backgroundImage;
        const match = backgroundImage.match(/^url\(["']?(.*?)["']?\)$/);
        if (match) openPreview(match[1], `Slideshow image ${index + 1}`, slide);
      });
    });

    closeButton.addEventListener('click', closePreview);
    modal.addEventListener('click', event => {
      if (event.target === modal) closePreview();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !modal.hidden) closePreview();
    });
  }

  /* ---------- TEAM SLIDER (scroll-snap, accurate dots) ---------- */
  (() => {
    const track = document.getElementById('teamTrack');
    const prevBtn = document.getElementById('teamPrev');
    const nextBtn = document.getElementById('teamNext');
    const dotsWrap = document.getElementById('teamDots');

    if (!track || !prevBtn || !nextBtn || !dotsWrap) return;

    const slides = Array.from(track.children);
    let dots = [];
    enableMouseDrag(track);

    function visibleCount() {
      if (!slides.length) return 1;
      const slideW = slides[0].getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      const trackW = track.getBoundingClientRect().width;
      return Math.max(1, Math.round(trackW / (slideW + gap)));
    }

    function pageCount() {
      return Math.max(1, slides.length - visibleCount() + 1);
    }

    function buildDots() {
      dotsWrap.innerHTML = '';
      dots = [];
      const count = pageCount();
      for (let i = 0; i < count; i++) {
        const dot = document.createElement('button');
        dot.className = 'w-2.5 h-2.5 rounded-full transition bg-brand-200';
        dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
        dot.addEventListener('click', () => scrollToPage(i));
        dotsWrap.appendChild(dot);
        dots.push(dot);
      }
      updateActiveDot();
    }

    function currentPage() {
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      const slideW = slides[0].getBoundingClientRect().width + gap;
      return Math.round(track.scrollLeft / slideW);
    }

    function updateActiveDot() {
      const page = currentPage();
      dots.forEach((dot, i) => {
        dot.className = 'w-2.5 h-2.5 rounded-full transition ' +
          (i === page ? 'bg-brand-600 scale-110' : 'bg-brand-200');
      });
    }

    function scrollToPage(index) {
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      const slideW = slides[0].getBoundingClientRect().width + gap;
      const maxIndex = slides.length - visibleCount();
      const target = Math.max(0, Math.min(index, maxIndex));
      track.scrollTo({ left: target * slideW, behavior: 'smooth' });
    }

    nextBtn.addEventListener('click', () => {
      const lastPage = Math.max(0, slides.length - visibleCount());
      scrollToPage(currentPage() >= lastPage ? 0 : currentPage() + 1);
    });
    prevBtn.addEventListener('click', () => {
      const lastPage = Math.max(0, slides.length - visibleCount());
      scrollToPage(currentPage() <= 0 ? lastPage : currentPage() - 1);
    });

    let scrollRaf = null;
    track.addEventListener('scroll', () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        updateActiveDot();
        scrollRaf = null;
      });
    }, { passive: true });

    let lastVisible = visibleCount();
    window.addEventListener('resize', () => {
      const now = visibleCount();
      if (now !== lastVisible) {
        lastVisible = now;
        buildDots();
      }
    });

    buildDots();
  })();

    /* ---------- CLUB SPOTLIGHT SLIDER ---------- */
  (() => {
    const track = document.getElementById('clubTrack');
    const prevBtn = document.getElementById('clubPrev');
    const nextBtn = document.getElementById('clubNext');
    const dotsWrap = document.getElementById('clubDots');
    if (!track || !prevBtn || !nextBtn || !dotsWrap) return;

    const slides = Array.from(track.children);
    let dots = [];
    enableMouseDrag(track);

    const visibleCount = () => {
      const slideW = slides[0].getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      const trackW = track.getBoundingClientRect().width;
      return Math.max(1, Math.round(trackW / (slideW + gap)));
    };

    const pageCount = () => Math.max(1, slides.length - visibleCount() + 1);

    const buildDots = () => {
      dotsWrap.innerHTML = '';
      dots = [];
      for (let i = 0; i < pageCount(); i++) {
        const dot = document.createElement('button');
        dot.className = 'w-2.5 h-2.5 rounded-full transition bg-brand-200';
        dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
        dot.addEventListener('click', () => scrollToPage(i));
        dotsWrap.appendChild(dot);
        dots.push(dot);
      }
      updateActiveDot();
    };

    const currentPage = () => {
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      const slideW = slides[0].getBoundingClientRect().width + gap;
      return Math.round(track.scrollLeft / slideW);
    };

    const updateActiveDot = () => {
      const page = currentPage();
      dots.forEach((d, i) => {
        d.className = 'w-2.5 h-2.5 rounded-full transition ' +
          (i === page ? 'bg-brand-600 scale-110' : 'bg-brand-200');
      });
    };

    const scrollToPage = (index) => {
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      const slideW = slides[0].getBoundingClientRect().width + gap;
      const maxIndex = slides.length - visibleCount();
      const target = Math.max(0, Math.min(index, maxIndex));
      track.scrollTo({ left: target * slideW, behavior: 'smooth' });
    };

    nextBtn.addEventListener('click', () => {
      const lastPage = Math.max(0, slides.length - visibleCount());
      scrollToPage(currentPage() >= lastPage ? 0 : currentPage() + 1);
    });
    prevBtn.addEventListener('click', () => {
      const lastPage = Math.max(0, slides.length - visibleCount());
      scrollToPage(currentPage() <= 0 ? lastPage : currentPage() - 1);
    });

    let raf = null;
    track.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { updateActiveDot(); raf = null; });
    }, { passive: true });

    let lastVisible = visibleCount();
    window.addEventListener('resize', () => {
      const now = visibleCount();
      if (now !== lastVisible) { lastVisible = now; buildDots(); }
    });

    buildDots();
  })();

  /* ---------- DOCODER SLIDER ---------- */
  (() => {
    const track = document.getElementById('docoderTrack');
    const prevBtn = document.getElementById('docoderPrev');
    const nextBtn = document.getElementById('docoderNext');
    const dotsWrap = document.getElementById('docoderDots');
    if (!track || !prevBtn || !nextBtn || !dotsWrap) return;

    const slides = Array.from(track.children);
    let dots = [];
    enableMouseDrag(track);

    const visibleCount = () => {
      const slideW = slides[0].getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      const trackW = track.getBoundingClientRect().width;
      return Math.max(1, Math.round(trackW / (slideW + gap)));
    };

    const pageCount = () => Math.max(1, slides.length - visibleCount() + 1);

    const buildDots = () => {
      dotsWrap.innerHTML = '';
      dots = [];
      for (let i = 0; i < pageCount(); i++) {
        const dot = document.createElement('button');
        dot.className = 'w-2.5 h-2.5 rounded-full transition bg-brand-200';
        dot.setAttribute('aria-label', `Go to image ${i + 1}`);
        dot.addEventListener('click', () => scrollToPage(i));
        dotsWrap.appendChild(dot);
        dots.push(dot);
      }
      updateActiveDot();
    };

    const currentPage = () => {
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      const slideW = slides[0].getBoundingClientRect().width + gap;
      return Math.round(track.scrollLeft / slideW);
    };

    const updateActiveDot = () => {
      const page = currentPage();
      dots.forEach((d, i) => {
        d.className = 'w-2.5 h-2.5 rounded-full transition ' +
          (i === page ? 'bg-brand-600 scale-110' : 'bg-brand-200');
      });
    };

    const scrollToPage = (index) => {
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      const slideW = slides[0].getBoundingClientRect().width + gap;
      const maxIndex = slides.length - visibleCount();
      const target = Math.max(0, Math.min(index, maxIndex));
      track.scrollTo({ left: target * slideW, behavior: 'smooth' });
    };

    nextBtn.addEventListener('click', () => {
      const lastPage = Math.max(0, slides.length - visibleCount());
      scrollToPage(currentPage() >= lastPage ? 0 : currentPage() + 1);
    });
    prevBtn.addEventListener('click', () => {
      const lastPage = Math.max(0, slides.length - visibleCount());
      scrollToPage(currentPage() <= 0 ? lastPage : currentPage() - 1);
    });

    let raf = null;
    track.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { updateActiveDot(); raf = null; });
    }, { passive: true });

    let lastVisible = visibleCount();
    window.addEventListener('resize', () => {
      const now = visibleCount();
      if (now !== lastVisible) { lastVisible = now; buildDots(); }
    });

    buildDots();
  })();

   

  /* ---------- ACHIEVEMENT GALLERY SLIDER (4 per view) ---------- */
  (() => {
    const track = document.getElementById('galleryTrack');
    const prevBtn = document.getElementById('galleryPrev');
    const nextBtn = document.getElementById('galleryNext');
    const dotsWrap = document.getElementById('galleryDots');
    if (!track || !prevBtn || !nextBtn || !dotsWrap) return;

    const slides = Array.from(track.children);
    let current = 0;
    let dots = [];

    // How many slides fit in the viewport
    function visibleCount() {
      const slideW = slides[0].getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      const trackW = track.getBoundingClientRect().width;
      return Math.max(1, Math.round((trackW + gap) / (slideW + gap)));
    }

    function maxIndex() {
      return Math.max(0, slides.length - visibleCount());
    }

    function buildDots() {
      dotsWrap.innerHTML = '';
      dots = [];
      for (let i = 0; i <= maxIndex(); i++) {
        const dot = document.createElement('button');
        dot.className = 'w-2.5 h-2.5 rounded-full transition bg-brand-200';
        dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
        dot.addEventListener('click', () => goTo(i));
        dotsWrap.appendChild(dot);
        dots.push(dot);
      }
      updateDots();
    }

    function updateDots() {
      dots.forEach((d, i) => {
        d.className = 'w-2.5 h-2.5 rounded-full transition ' +
          (i === current ? 'bg-brand-600 scale-110' : 'bg-brand-200');
      });
    }

    function render() {
      // Translate by one slide (incl. gap) per step
      const slideW = slides[0].getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      track.style.transform = `translateX(-${current * (slideW + gap)}px)`;
      updateDots();
    }

    function goTo(i) {
      current = Math.max(0, Math.min(i, maxIndex()));
      render();
    }

    nextBtn.addEventListener('click', () => goTo(current >= maxIndex() ? 0 : current + 1));
    prevBtn.addEventListener('click', () => goTo(current <= 0 ? maxIndex() : current - 1));

    let raf = null;
    window.addEventListener('resize', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        current = Math.min(current, maxIndex());
        buildDots();
        render();
        raf = null;
      });
    });

    buildDots();
    render();
  })();

    /* ---------- CONTACT FORM ---------- */
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const nameInput = document.getElementById('fullName');
      const name = nameInput.value.trim() || 'friend';

      // Hide form, show success message with the person's name
      contactForm.classList.add('hidden');

      const success = document.getElementById('formSuccess');
      const greeting = document.getElementById('successGreeting');
      greeting.textContent = `Thank you, ${name}.`;
      success.classList.remove('hidden');

      // Scroll the success message into view smoothly
      success.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }
  

});