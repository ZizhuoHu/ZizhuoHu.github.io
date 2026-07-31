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
  mobileToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
}

dropdowns.forEach((dropdown) => {
  const dropTrigger = dropdown.querySelector('.drop-trigger');
  dropTrigger?.addEventListener('click', (event) => {
    event.preventDefault();
    dropdowns.forEach((otherDropdown) => {
      if (otherDropdown !== dropdown) otherDropdown.classList.remove('open');
    });
    dropdown.classList.toggle('open');
  });
});

document.addEventListener('click', (event) => {
  dropdowns.forEach((dropdown) => {
    if (!dropdown.contains(event.target)) dropdown.classList.remove('open');
  });
});

document.querySelectorAll('[data-media-carousel]').forEach((carousel) => {
  const thumbnails = [...carousel.querySelectorAll('.media-thumb, .media-thumbnails .gallery-item')];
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
