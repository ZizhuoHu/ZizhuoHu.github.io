const LANGUAGE_STORAGE_KEY = 'zizhuo-portfolio-language';
const supportedLanguages = ['zh', 'en'];
const languageCache = new Map();
const scriptBaseUrl = new URL('.', document.currentScript.src);

async function loadLanguageFile(language) {
  if (languageCache.has(language)) return languageCache.get(language);
  const response = await fetch(new URL(`i18n/${language}.json`, scriptBaseUrl));
  if (!response.ok) throw new Error(`Unable to load ${language} translations.`);
  const translations = await response.json();
  languageCache.set(language, translations);
  return translations;
}

function setTranslatedAttribute(selector, keyAttribute, targetAttribute, translations) {
  document.querySelectorAll(selector).forEach((element) => {
    const key = element.dataset[keyAttribute];
    if (key && Object.hasOwn(translations, key)) element.setAttribute(targetAttribute, translations[key]);
  });
}

function syncLocalizedVideos(language) {
  document.querySelectorAll('iframe[data-video-zh][data-video-en]').forEach((frame) => {
    const source = language === 'zh' ? frame.dataset.videoZh : frame.dataset.videoEn;
    if (source && frame.getAttribute('src') !== source) frame.setAttribute('src', source);
  });
}

async function applyLanguage(language, persist = true) {
  const selectedLanguage = supportedLanguages.includes(language) ? language : 'zh';

  try {
    const translations = await loadLanguageFile(selectedLanguage);

    document.querySelectorAll('[data-i18n]').forEach((element) => {
      const key = element.dataset.i18n;
      if (Object.hasOwn(translations, key)) element.textContent = translations[key];
    });

    document.querySelectorAll('[data-i18n-html]').forEach((element) => {
      const key = element.dataset.i18nHtml;
      if (Object.hasOwn(translations, key)) element.innerHTML = translations[key];
    });

    setTranslatedAttribute('[data-i18n-alt]', 'i18nAlt', 'alt', translations);
    setTranslatedAttribute('[data-i18n-title]', 'i18nTitle', 'title', translations);
    setTranslatedAttribute('[data-i18n-placeholder]', 'i18nPlaceholder', 'placeholder', translations);
    setTranslatedAttribute('[data-i18n-aria-label]', 'i18nAriaLabel', 'aria-label', translations);
    setTranslatedAttribute('[data-i18n-lightbox-alt]', 'i18nLightboxAlt', 'data-lightbox-alt', translations);

    const titleKey = document.body.dataset.titleKey;
    const descriptionKey = document.body.dataset.descriptionKey;
    if (titleKey && Object.hasOwn(translations, titleKey)) document.title = translations[titleKey];
    if (descriptionKey && Object.hasOwn(translations, descriptionKey)) {
      document.querySelector('meta[name="description"]')?.setAttribute('content', translations[descriptionKey]);
    }

    document.documentElement.lang = selectedLanguage === 'zh' ? 'zh-CN' : 'en';
    document.body.dataset.language = selectedLanguage;
    syncLocalizedVideos(selectedLanguage);
    document.querySelectorAll('[data-lang]').forEach((button) => {
      const isActive = button.dataset.lang === selectedLanguage;
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
    document.querySelectorAll('.language-switcher').forEach((switcher) => {
      switcher.dataset.activeLanguage = selectedLanguage;
    });

    if (persist) localStorage.setItem(LANGUAGE_STORAGE_KEY, selectedLanguage);
    document.dispatchEvent(new CustomEvent('portfolio-language-change', { detail: { language: selectedLanguage } }));
  } catch (error) {
    console.error(error);
  }
}

document.querySelectorAll('[data-lang]').forEach((button) => {
  button.addEventListener('click', () => applyLanguage(button.dataset.lang));
});

const savedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY);
applyLanguage(supportedLanguages.includes(savedLanguage) ? savedLanguage : 'zh', false);

const mobileToggle = document.querySelector('.mobile-toggle');
const navLinks = document.querySelector('.nav-links');
const dropdowns = document.querySelectorAll('.dropdown');

if (mobileToggle && navLinks) {
  mobileToggle.setAttribute('aria-expanded', 'false');
  mobileToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    mobileToggle.setAttribute('aria-expanded', String(isOpen));
    dropdowns.forEach((dropdown) => {
      dropdown.classList.remove('open');
      dropdown.querySelector('.drop-trigger')?.setAttribute('aria-expanded', 'false');
    });
  });
}

const setDropdownState = (dropdown, isOpen) => {
  dropdown.classList.toggle('open', isOpen);
  dropdown.querySelector('.drop-trigger')?.setAttribute('aria-expanded', String(isOpen));
};

const closeOtherDropdowns = (activeDropdown) => {
  dropdowns.forEach((dropdown) => {
    if (dropdown !== activeDropdown) setDropdownState(dropdown, false);
  });
};

dropdowns.forEach((dropdown) => {
  const dropTrigger = dropdown.querySelector('.drop-trigger');
  dropTrigger?.setAttribute('aria-haspopup', 'menu');
  dropTrigger?.setAttribute('aria-expanded', 'false');
  dropTrigger?.addEventListener('click', (event) => {
    event.preventDefault();
    const shouldOpen = window.matchMedia('(min-width: 901px)').matches
      ? true
      : !dropdown.classList.contains('open');
    closeOtherDropdowns(dropdown);
    setDropdownState(dropdown, shouldOpen);
  });

  dropdown.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'touch' && window.matchMedia('(min-width: 901px)').matches) {
      closeOtherDropdowns(dropdown);
      setDropdownState(dropdown, true);
    }
  });

  dropdown.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'touch' && window.matchMedia('(min-width: 901px)').matches) {
      setDropdownState(dropdown, false);
    }
  });

  dropdown.addEventListener('focusin', () => {
    if (window.matchMedia('(min-width: 901px)').matches) {
      closeOtherDropdowns(dropdown);
      setDropdownState(dropdown, true);
    }
  });

  dropdown.addEventListener('focusout', (event) => {
    if (!dropdown.contains(event.relatedTarget)) setDropdownState(dropdown, false);
  });
});

document.addEventListener('click', (event) => {
  dropdowns.forEach((dropdown) => {
    if (!dropdown.contains(event.target)) setDropdownState(dropdown, false);
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    dropdowns.forEach((dropdown) => setDropdownState(dropdown, false));
  }
});

document.querySelectorAll('[data-media-carousel]').forEach((carousel) => {
  const thumbnails = [...carousel.querySelectorAll('.media-thumb, .media-thumbnails .gallery-item')];
  const mediaStage = carousel.querySelector('.media-stage');
  const videoPanel = carousel.querySelector('.media-stage-video');
  const videoFrame = videoPanel?.querySelector('iframe');
  const imagePanel = carousel.querySelector('.media-stage-image');
  const stageImage = imagePanel?.querySelector('img');
  const stageCaption = imagePanel?.querySelector('span');
  const thumbnailRail = carousel.querySelector('.media-thumbnails');
  let activeIndex = 0;

  function syncStageText() {
    const thumbnail = thumbnails[activeIndex];
    if (!thumbnail) return;
    if (thumbnail.dataset.mediaKind === 'video') {
      const title = thumbnail.getAttribute('aria-label') || '';
      if (videoFrame && title) videoFrame.title = title;
      return;
    }
    if (!stageImage) return;
    const thumbnailImage = thumbnail.querySelector('img');
    const thumbnailCaption = thumbnail.querySelector('span');
    const alt = thumbnailImage?.alt || '';
    stageImage.alt = alt;
    if (imagePanel) imagePanel.dataset.lightboxAlt = alt;
    if (stageCaption) stageCaption.textContent = thumbnailCaption?.textContent || '';
  }

  function activateMedia(index, scrollThumbnail = true) {
    if (!thumbnails.length) return;
    mediaStage?.classList.add('is-switching');
    activeIndex = (index + thumbnails.length) % thumbnails.length;
    const selected = thumbnails[activeIndex];
    const isVideo = selected.dataset.mediaKind === 'video';

    thumbnails.forEach((thumbnail, thumbnailIndex) => {
      const isActive = thumbnailIndex === activeIndex;
      thumbnail.classList.toggle('active', isActive);
      if (isActive) thumbnail.setAttribute('aria-current', 'true');
      else thumbnail.removeAttribute('aria-current');
    });

    if (videoPanel) videoPanel.hidden = !isVideo;
    if (imagePanel) imagePanel.classList.toggle('active', !isVideo);

    if (isVideo && videoFrame) {
      const videoZh = selected.dataset.videoZh || videoFrame.dataset.videoZh;
      const videoEn = selected.dataset.videoEn || videoFrame.dataset.videoEn;
      if (videoZh) videoFrame.dataset.videoZh = videoZh;
      if (videoEn) videoFrame.dataset.videoEn = videoEn;
      const language = document.body.dataset.language === 'en' ? 'en' : 'zh';
      const source = language === 'zh' ? videoZh : videoEn;
      if (source && videoFrame.getAttribute('src') !== source) videoFrame.setAttribute('src', source);
      syncStageText();
    }

    if (!isVideo && imagePanel && stageImage) {
      const source = selected.dataset.mediaSrc || selected.dataset.lightboxSrc || '';
      stageImage.src = source;
      imagePanel.dataset.lightboxSrc = source;
      syncStageText();
      if (videoFrame?.src) videoFrame.src = videoFrame.src;
    }

    if (scrollThumbnail) selected.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    window.setTimeout(() => mediaStage?.classList.remove('is-switching'), 140);
  }

  thumbnails.forEach((thumbnail, index) => {
    if (!thumbnail.dataset.mediaKind) thumbnail.dataset.mediaKind = 'image';
    thumbnail.addEventListener('click', () => activateMedia(index));
  });

  carousel.querySelector('.media-prev')?.addEventListener('click', () => activateMedia(activeIndex - 1));
  carousel.querySelector('.media-next')?.addEventListener('click', () => activateMedia(activeIndex + 1));
  carousel.querySelector('.media-strip-prev')?.addEventListener('click', () => thumbnailRail?.scrollBy({ left: -thumbnailRail.clientWidth * 0.75, behavior: 'smooth' }));
  carousel.querySelector('.media-strip-next')?.addEventListener('click', () => thumbnailRail?.scrollBy({ left: thumbnailRail.clientWidth * 0.75, behavior: 'smooth' }));
  carousel.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') activateMedia(activeIndex - 1);
    if (event.key === 'ArrowRight') activateMedia(activeIndex + 1);
  });
  document.addEventListener('portfolio-language-change', syncStageText);

  activateMedia(0, false);
});

const lightbox = document.querySelector('.lightbox');
const lightboxImage = lightbox?.querySelector('img');
const lightboxCaption = lightbox?.querySelector('p');
const lightboxClose = lightbox?.querySelector('.lightbox-close');
let lastGalleryTrigger = null;

function closeLightbox() {
  if (!lightbox) return;
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('lightbox-active');
  if (lightboxImage) lightboxImage.src = '';
  lastGalleryTrigger?.focus();
}

document.querySelectorAll('[data-lightbox-src]').forEach((item) => {
  if (item.closest('.media-thumbnails')) return;
  item.addEventListener('click', () => {
    if (!lightbox || !lightboxImage) return;
    lastGalleryTrigger = item;
    lightboxImage.src = item.dataset.lightboxSrc;
    lightboxImage.alt = item.dataset.lightboxAlt || '';
    if (lightboxCaption) lightboxCaption.textContent = item.querySelector('span')?.textContent || '';
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lightbox-active');
    lightboxClose?.focus();
  });
});

lightboxClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) closeLightbox();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && lightbox?.classList.contains('open')) closeLightbox();
});

function initProjectDevelopmentIndex() {
  const layout = document.querySelector('.project-layout');
  const infoCard = layout?.querySelector(':scope > .side-card');
  const stages = [...(layout?.querySelectorAll('.process-stage') || [])];
  if (!layout || !infoCard || !stages.length) return;

  const sidebar = document.createElement('div');
  sidebar.className = 'project-sidebar';
  layout.insertBefore(sidebar, infoCard);
  sidebar.appendChild(infoCard);

  const indexCard = document.createElement('nav');
  indexCard.className = 'side-card project-toc';
  indexCard.setAttribute('aria-label', 'Development Index');
  indexCard.innerHTML = '<h3 data-i18n="common.pageContents"></h3><div class="project-toc-list"></div>';
  sidebar.appendChild(indexCard);

  const list = indexCard.querySelector('.project-toc-list');
  const entries = stages.map((stage, index) => {
    const heading = stage.querySelector('.process-stage-head h3, h3');
    const id = stage.id || `process-stage-${String(index + 1).padStart(2, '0')}`;
    stage.id = id;
    const link = document.createElement('a');
    link.className = 'project-toc-link';
    link.href = `#${id}`;
    link.innerHTML = `<span>${String(index + 1).padStart(2, '0')}</span><strong></strong>`;
    link.addEventListener('click', (event) => {
      event.preventDefault();
      stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.pushState(null, '', `#${id}`);
    });
    list.appendChild(link);
    return { stage, heading, link };
  });

  async function syncIndexText() {
    const currentLanguage = document.body.dataset.language || (supportedLanguages.includes(savedLanguage) ? savedLanguage : 'zh');
    const translations = await loadLanguageFile(currentLanguage);
    const title = indexCard.querySelector('h3');
    title.textContent = translations['common.pageContents'] || (currentLanguage === 'en' ? 'Development Index' : '开发目录');
    indexCard.setAttribute('aria-label', title.textContent);
    entries.forEach(({ heading, link }) => {
      const key = heading?.dataset.i18n;
      link.querySelector('strong').textContent = (key && translations[key]) || heading?.textContent || '';
    });
  }

  const setActive = (activeStage) => {
    entries.forEach(({ stage, link }) => link.classList.toggle('active', stage === activeStage));
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((observations) => {
      const visible = observations.filter((observation) => observation.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActive(visible[0].target);
    }, { rootMargin: '-18% 0px -68% 0px', threshold: 0 });
    stages.forEach((stage) => observer.observe(stage));
  } else {
    setActive(stages[0]);
  }

  document.addEventListener('portfolio-language-change', syncIndexText);
  syncIndexText();
}

initProjectDevelopmentIndex();

function initPortfolioMotion() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealItems = [...document.querySelectorAll([
    '.project-group-title',
    '.work-card',
    '.content-card',
    '.contact-card',
    '.resume-entry',
    '.hobby-card',
    '.gaming-title-card',
    '.gaming-proof-item',
    '.time-row'
  ].join(','))];

  if (!reduceMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('motion-ready');
    revealItems.forEach((item, index) => {
      item.classList.add('reveal-target');
      item.style.setProperty('--reveal-delay', `${Math.min(index % 5, 4) * 45}ms`);
    });

    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });

    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  requestAnimationFrame(() => document.body.classList.add('page-enter'));

  const topbar = document.querySelector('.topbar');
  const syncTopbar = () => topbar?.classList.toggle('scrolled', window.scrollY > 18);
  syncTopbar();
  window.addEventListener('scroll', syncTopbar, { passive: true });

  document.querySelectorAll('a[href]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (reduceMotion || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (link.hasAttribute('download') || link.target === '_blank') return;
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      const target = new URL(link.href, window.location.href);
      if (target.origin !== window.location.origin || !target.pathname.toLowerCase().endsWith('.html')) return;
      event.preventDefault();
      document.body.classList.add('page-leaving');
      window.setTimeout(() => { window.location.href = target.href; }, 190);
    });
  });
}

initPortfolioMotion();

function initBackToTop() {
  const pageName = window.location.pathname.split('/').pop()?.toLowerCase() || 'index.html';
  const isProjectPage = window.location.pathname.toLowerCase().includes('/projects/');
  if (!isProjectPage && !['index.html', 'gaming.html', 'about.html'].includes(pageName)) return;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'back-to-top';
  button.innerHTML = '<span class="back-to-top-arrow" aria-hidden="true">↑</span><span class="back-to-top-label" aria-hidden="true">TOP</span>';
  document.body.appendChild(button);

  const syncLanguage = () => {
    button.setAttribute('aria-label', document.body.dataset.language === 'en' ? 'Back to top' : '返回顶部');
  };
  const syncVisibility = () => {
    button.classList.toggle('visible', window.scrollY > 520);
  };

  button.addEventListener('click', () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  document.addEventListener('portfolio-language-change', syncLanguage);
  window.addEventListener('scroll', syncVisibility, { passive: true });
  syncLanguage();
  syncVisibility();
}

initBackToTop();
