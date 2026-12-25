import React, { useEffect, useState } from 'react';
import { EditorStudio } from './components/EditorStudio';
import { HomepageView } from './components/HomepageView';
import { ProfileData } from './types';
import { getDefaultProfile, loadProfile, saveProfile } from './utils/storage';

export const App: React.FC = () => {
  const isProd = import.meta.env.PROD;
  const [mode, setMode] = useState<'view' | 'edit'>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'edit' ? 'edit' : 'view';
  });

  // In production public view, show the published profile.json directly unless user enters edit mode
  const [data, setData] = useState<ProfileData>(() =>
    isProd && new URLSearchParams(window.location.search).get('mode') !== 'edit'
      ? getDefaultProfile()
      : loadProfile()
  );

  const handleEditChange = (next: ProfileData) => {
    setData(next);
    saveProfile(next);
  };

  useEffect(() => {
    const title = data.basics.englishName
      ? `${data.basics.englishName} / Homepage`
      : data.basics.name || 'Personal Homepage';
    document.title = mode === 'edit' ? `编辑中 · ${title}` : title;
  }, [data.basics.name, data.basics.englishName, mode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setMode((prev) => {
          const nextMode = prev === 'view' ? 'edit' : 'view';
          if (nextMode === 'edit') {
            setData(loadProfile());
          }
          return nextMode;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleTheme = () => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'light' ? 'dark' : 'light',
      },
    }));
  };

  if (mode === 'edit') {
    return (
      <EditorStudio
        data={data}
        onChange={handleEditChange}
        onExitEdit={() => setMode('view')}
      />
    );
  }

  return (
    <HomepageView
      data={data}
      onEnterEdit={isProd ? undefined : () => setMode('edit')}
      onToggleTheme={toggleTheme}
    />
  );
};

export default App;
