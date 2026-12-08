// Key used to persist the selected language in localStorage
const LANG_KEY = 'app_lang';
let translations = {};

// Return the active language code, defaulting to English
function getCurrentLang() {
  return localStorage.getItem(LANG_KEY) || 'en';
}

// Look up a translation key with optional fallback text
function t(key, fallback = '') {
  return translations[key] || fallback || key;
}

// Update DOM text, placeholders, titles, and the language toggle button
function applyTranslations() {
  document.documentElement.lang = getCurrentLang();

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (translations[key]) {
      el.textContent = translations[key];
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (translations[key]) {
      el.placeholder = translations[key];
    }
  });

  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (translations[key]) {
      el.title = translations[key];
    }
  });

  // Display the opposite language code as the switch target
  const langBtn = document.getElementById('lang-toggle-btn');
  if (langBtn) {
    langBtn.textContent = getCurrentLang() === 'en' ? 'FI' : 'EN';
    langBtn.title = getCurrentLang() === 'en' ? 'Vaihda suomeksi' : 'Switch to English';
  }
}

// Inject the FI/EN toggle button into the navbar if not already there
function renderLangButton() {
  const nav = document.getElementById('nav');
  if (!nav || document.getElementById('lang-toggle-btn')) return;

  const container = nav.querySelector('.login-logout') || nav;
  const btn = document.createElement('button');
  btn.id = 'lang-toggle-btn';
  btn.type = 'button';
  btn.textContent = getCurrentLang() === 'en' ? 'FI' : 'EN';

  btn.addEventListener('click', () => {
    const nextLang = getCurrentLang() === 'en' ? 'fi' : 'en';
    setLanguage(nextLang);
  });

  container.appendChild(btn);
}

// Load the locale JSON file, apply translations, notify dynamic scripts
async function setLanguage(lang) {
  const targetLang = lang === 'fi' ? 'fi' : 'en';
  localStorage.setItem(LANG_KEY, targetLang);

  try {
    const res = await fetch(`locales/${targetLang}.json`);
    if (res.ok) {
      translations = await res.json();
    }
  } catch {
    // Keep existing text if the locale file fails to load
  }

  renderLangButton();
  applyTranslations();
  // Trigger re-rendering of JS-generated UI strings (for example in auth.js)
  window.dispatchEvent(new Event('language-changed'));
}

// Expose translation helpers globally for other scripts
window.i18n = {
  t,
  getCurrentLang,
  setLanguage,
  applyTranslations,
};

// Initialize translations on page load
setLanguage(getCurrentLang());