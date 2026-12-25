export interface SocialLinks {
  email?: string;
  github?: string;
  huggingface?: string;
  scholar?: string;
  linkedin?: string;
  twitter?: string;
  cv?: string;
  website?: string;
}

export interface ProfileBasics {
  name: string;
  englishName: string;
  role: string;
  affiliation: string;
  affiliationUrl?: string;
  secondaryRole?: string;
  secondaryAffiliation?: string;
  secondaryAffiliationUrl?: string;
  location: string;
  status?: string;
  statusDesc?: string;
  statusDescEn?: string;
  avatarUrl: string;
  bio: string;
  bioEn?: string;
  interests: string[];
  highlightAuthorNames: string[];
  links: SocialLinks;
}

export interface NewsItem {
  id: string;
  date: string;
  content: string;
}

export interface EducationItem {
  id: string;
  school: string;
  degree: string;
  advisor?: string;
  startDate: string;
  endDate: string;
  logoUrl?: string;
  url?: string;
}

export interface PaperLinks {
  pdf?: string;
  code?: string;
  dataset?: string;
  arxiv?: string;
  project?: string;
}

export interface PaperItem {
  id: string;
  title: string;
  shortName?: string;
  keyword?: string;
  authors: string;
  venue: string;
  year: string;
  highlight?: string;
  selected: boolean;
  tldr?: string;
  abstract?: string;
  imageUrl?: string;
  links: PaperLinks;
  bibtex?: string;
}

export interface InternshipItem {
  id: string;
  company: string;
  role: string;
  team?: string;
  location?: string;
  startDate: string;
  endDate: string;
  highlights: string[];
  logoUrl?: string;
  url?: string;
}

export interface HonorItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  level?: string;
  description?: string;
  logoUrl?: string;
}

export type TemplateId = 'sidebar' | 'single';
export type FontStyleId = 'classic' | 'outfit' | 'serif';
export type SectionKey = 'news' | 'experience' | 'papers' | 'honors';

export interface SiteSettings {
  template: TemplateId;
  theme: 'light' | 'dark';
  accent: 'plum' | 'navy' | 'forest' | 'ink';
  fontStyle: FontStyleId;
  defaultPaperFilter?: 'all' | 'selected';
  sectionOrder: SectionKey[];
  showSections: {
    news: boolean;
    experience: boolean;
    papers: boolean;
    honors: boolean;
  };
}

export interface ProfileData {
  basics: ProfileBasics;
  news: NewsItem[];
  education: EducationItem[];
  papers: PaperItem[];
  internships: InternshipItem[];
  honors: HonorItem[];
  settings: SiteSettings;
}
