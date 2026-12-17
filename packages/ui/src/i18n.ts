import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '../messages/en.json';
import ru from '../messages/ru.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en };
  }
}

const resources = { en: { translation: en }, ru: { translation: ru } };

i18next.on('languageChanged', (language) => {
  document.documentElement.lang = language;
});

await i18next.use(initReactI18next).init({
  resources,
  lng: navigator.language,
  fallbackLng: 'en',
  supportedLngs: Object.keys(resources),
  nonExplicitSupportedLngs: true,
  // React already escapes values.
  interpolation: { escapeValue: false },
});
