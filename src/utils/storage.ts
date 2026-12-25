import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HomepageView } from '../components/HomepageView';
import defaultProfile from '../data/profile.json';
import rawCss from '../styles.css?raw';
import { FontStyleId, ProfileData, SectionKey, SiteSettings, TemplateId } from '../types';

const STORAGE_KEY = 'minimal_homepage_profile_v3';

const VALID_TEMPLATES: TemplateId[] = ['classic', 'bento', 'readcv', 'sidebar', 'editorial'];
const VALID_FONTS: FontStyleId[] = ['outfit', 'serif', 'mono'];
const VALID_ACCENTS: SiteSettings['accent'][] = ['navy', 'ink', 'indigo', 'forest'];
const VALID_SECTIONS: SectionKey[] = ['news', 'experience', 'papers', 'honors'];

export function getDefaultProfile(): ProfileData {
  return JSON.parse(JSON.stringify(defaultProfile)) as ProfileData;
}

export function loadProfile(): ProfileData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<ProfileData>;
    const fallback = getDefaultProfile();

    const template = VALID_TEMPLATES.includes(parsed.settings?.template as TemplateId)
      ? (parsed.settings!.template as TemplateId)
      : fallback.settings.template;

    const fontStyle = VALID_FONTS.includes(parsed.settings?.fontStyle as FontStyleId)
      ? (parsed.settings!.fontStyle as FontStyleId)
      : fallback.settings.fontStyle;

    const accent = VALID_ACCENTS.includes(parsed.settings?.accent as SiteSettings['accent'])
      ? (parsed.settings!.accent as SiteSettings['accent'])
      : fallback.settings.accent;

    const sectionOrder =
      Array.isArray(parsed.settings?.sectionOrder) &&
      parsed.settings!.sectionOrder.every((k) => VALID_SECTIONS.includes(k))
        ? parsed.settings!.sectionOrder
        : fallback.settings.sectionOrder;

    return {
      basics: {
        ...fallback.basics,
        ...(parsed.basics ?? {}),
        links: {
          ...fallback.basics.links,
          ...(parsed.basics?.links ?? {}),
        },
      },
      news: Array.isArray(parsed.news) ? parsed.news : fallback.news,
      education: Array.isArray(parsed.education) ? parsed.education : fallback.education,
      papers: Array.isArray(parsed.papers) ? parsed.papers : fallback.papers,
      internships: Array.isArray(parsed.internships)
        ? parsed.internships
        : fallback.internships,
      honors: Array.isArray(parsed.honors) ? parsed.honors : fallback.honors,
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
        template,
        fontStyle,
        accent,
        sectionOrder,
        showSections: {
          ...fallback.settings.showSections,
          ...(parsed.settings?.showSections ?? {}),
        },
      },
    };
  } catch {
    return getDefaultProfile();
  }
}

export function saveProfile(data: ProfileData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

export function clearSavedProfile(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportProfileJson(data: ProfileData): void {
  downloadFile(
    'profile.json',
    JSON.stringify(data, null, 2),
    'application/json;charset=utf-8'
  );
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportStandaloneHtml(data: ProfileData): void {
  const markup = renderToStaticMarkup(
    React.createElement(HomepageView, { data, isEmbedded: true })
  );
  const titleText = data.basics.englishName
    ? `${data.basics.englishName} / Homepage`
    : data.basics.name || 'Personal Homepage';

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(titleText)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&family=Noto+Sans+SC:wght@300;400;500;600&family=Noto+Serif+SC:wght@400;500;600&family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
  <style>${rawCss}</style>
</head>
<body>
  ${markup}
</body>
</html>`;

  downloadFile('index.html', html, 'text/html;charset=utf-8');
}
