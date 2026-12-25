import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HomepageView } from '../components/HomepageView';
import defaultProfile from '../data/profile.json';
import rawCss from '../styles.css?raw';
import { FontStyleId, ProfileData, SectionKey, SiteSettings, TemplateId } from '../types';

const STORAGE_KEY = 'minimal_homepage_profile_v3';

const VALID_TEMPLATES: TemplateId[] = ['sidebar', 'single'];
const VALID_FONTS: FontStyleId[] = ['classic', 'outfit', 'serif'];
const VALID_ACCENTS: SiteSettings['accent'][] = ['plum', 'navy', 'forest', 'ink'];
const VALID_SECTIONS: SectionKey[] = ['news', 'experience', 'papers', 'honors'];

function normalizeProfile(parsed: Partial<ProfileData>): ProfileData {
  const fallback = JSON.parse(JSON.stringify(defaultProfile)) as ProfileData;

  const rawTpl = parsed.settings?.template as string | undefined;
  const template: TemplateId = VALID_TEMPLATES.includes(rawTpl as TemplateId)
    ? (rawTpl as TemplateId)
    : 'sidebar';

  const rawFont = parsed.settings?.fontStyle as string | undefined;
  const fontStyle: FontStyleId = VALID_FONTS.includes(rawFont as FontStyleId)
    ? (rawFont as FontStyleId)
    : 'classic';

  const rawAccent = parsed.settings?.accent as string | undefined;
  const accent: SiteSettings['accent'] = VALID_ACCENTS.includes(
    rawAccent as SiteSettings['accent']
  )
    ? (rawAccent as SiteSettings['accent'])
    : 'plum';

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
}

export function getDefaultProfile(): ProfileData {
  return normalizeProfile(defaultProfile as Partial<ProfileData>);
}

export function loadProfile(): ProfileData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProfile();
    return normalizeProfile(JSON.parse(raw) as Partial<ProfileData>);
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
