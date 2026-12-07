const LANG_KEY = 'app_lang';
let translations = {};

function getCurrentLang() {
  return localStorage.getItem(LANG_KEY) || 'en';
}

function t(key, fallback = '') {
  return translations[key] || fallback || key;
}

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

  const langBtn = document.getElementById('lang-toggle-btn');
  if (langBtn) {
    langBtn.textContent = getCurrentLang() === 'en' ? 'FI' : 'EN';
    langBtn.title = getCurrentLang() === 'en' ? 'Vaihda suomeksi' : 'Switch to English';
  }
}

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

async function setLanguage(lang) {
  const targetLang = lang === 'fi' ? 'fi' : 'en';
  localStorage.setItem(LANG_KEY, targetLang);

  try {
    const res = await fetch(`locales/${targetLang}.json`);
    if (res.ok) {
      translations = await res.json();
    }
  } catch {
    // Pidetään nykyiset tekstit jos lataus epäonnistuu
  }

  renderLangButton();
  applyTranslations();
  window.dispatchEvent(new Event('language-changed'));
}

window.i18n = {
  t,
  getCurrentLang,
  setLanguage,
  applyTranslations,
};

setLanguage(getCurrentLang());