import { useTranslation } from 'react-i18next';

export function App() {
  const { t } = useTranslation();
  return (
    <main className="flex h-full items-center justify-center">
      <h1 className="text-3xl font-semibold">{t('app.name')}</h1>
    </main>
  );
}
