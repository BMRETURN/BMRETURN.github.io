import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Code2,
  Copy,
  FileText,
  Globe,
  Linkedin,
  Mail,
  Moon,
  Pencil,
  Printer,
  Smile,
  Sun,
  Twitter,
} from 'lucide-react';
import { PaperItem, ProfileData, SectionKey } from '../types';
import { getInitials, splitAuthorsForHighlight } from '../utils/helpers';
import { RichText } from './RichText';

interface HomepageViewProps {
  data: ProfileData;
  isEmbedded?: boolean;
  onEnterEdit?: () => void;
  onToggleTheme?: () => void;
}

export const HomepageView: React.FC<HomepageViewProps> = ({
  data,
  isEmbedded = false,
  onEnterEdit,
  onToggleTheme,
}) => {
  const { basics, news, education, papers, internships, honors, settings } = data;
  const [bioLang, setBioLang] = useState<'zh' | 'en'>(basics.bioEn ? 'en' : 'zh');
  const [paperFilter, setPaperFilter] = useState<'all' | 'selected'>('all');
  const [openAbstractId, setOpenAbstractId] = useState<string | null>(null);
  const [openBibtexId, setOpenBibtexId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const hasBilingualBio = Boolean(basics.bio?.trim() && basics.bioEn?.trim());
  const activeBio =
    hasBilingualBio && bioLang === 'en' ? basics.bioEn : basics.bio || basics.bioEn;

  const hasSelectedPapers = useMemo(() => papers.some((p) => p.selected), [papers]);

  const visiblePapers = useMemo(() => {
    if (paperFilter === 'selected' && hasSelectedPapers) {
      return papers.filter((p) => p.selected);
    }
    return papers;
  }, [papers, paperFilter, hasSelectedPapers]);

  const venueSummary = useMemo(() => {
    const map = new Map<string, PaperItem[]>();
    for (const p of papers) {
      const venueKey = (p.venue || 'Preprint')
        .replace(/\b20\d{2}\b/g, '')
        .trim() || p.venue || 'Preprint';
      const list = map.get(venueKey) ?? [];
      list.push(p);
      map.set(venueKey, list);
    }
    return Array.from(map.entries());
  }, [papers]);

  const handleCopyBibtex = async (paper: PaperItem) => {
    if (!paper.bibtex) return;
    try {
      await navigator.clipboard.writeText(paper.bibtex);
      setCopiedId(paper.id);
      setTimeout(() => setCopiedId((prev) => (prev === paper.id ? null : prev)), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const socialItems = [
    basics.links.email && {
      key: 'email',
      label: 'Email',
      href: `mailto:${basics.links.email}`,
      icon: <Mail size={11} />,
    },
    basics.links.scholar && {
      key: 'scholar',
      label: 'Google Scholar',
      href: basics.links.scholar,
      icon: <BookOpen size={11} />,
    },
    basics.links.github && {
      key: 'github',
      label: 'GitHub',
      href: basics.links.github,
      icon: <Code2 size={11} />,
    },
    basics.links.huggingface && {
      key: 'huggingface',
      label: 'Hugging Face',
      href: basics.links.huggingface,
      icon: <Smile size={11} />,
    },
    basics.links.linkedin && {
      key: 'linkedin',
      label: 'LinkedIn',
      href: basics.links.linkedin,
      icon: <Linkedin size={11} />,
    },
    basics.links.twitter && {
      key: 'twitter',
      label: 'X',
      href: basics.links.twitter,
      icon: <Twitter size={11} />,
    },
    basics.links.cv && {
      key: 'cv',
      label: 'CV',
      href: basics.links.cv,
      icon: <FileText size={11} />,
    },
    basics.links.website && {
      key: 'website',
      label: 'Website',
      href: basics.links.website,
      icon: <Globe size={11} />,
    },
  ].filter(Boolean) as Array<{
    key: string;
    label: string;
    href: string;
    icon: React.ReactNode;
  }>;

  const brandName = basics.englishName || basics.name || 'Personal';

  const renderSection = (key: SectionKey) => {
    if (!settings.showSections[key]) return null;

    if (key === 'news') {
      if (news.length === 0) return null;
      return (
        <section key="news" id="news" className="classic-card">
          <div className="classic-card-head">
            <h2>News</h2>
          </div>
          <div className="classic-news-box">
            <ul className="classic-news-list">
              {news.map((item) => (
                <li key={item.id}>
                  <span className="classic-news-date">{item.date}</span>
                  <span>
                    <RichText text={item.content} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      );
    }

    if (key === 'experience') {
      const hasEdu = education.length > 0;
      const hasIntern = internships.length > 0;
      if (!hasEdu && !hasIntern) return null;
      return (
        <section
          key="experience"
          id="experience"
          className={`classic-card classic-exp-card ${!hasEdu || !hasIntern ? 'single-col' : ''}`}
        >
          {hasEdu && (
            <div className="classic-exp-col">
              <h2>Education</h2>
              <ul className="classic-exp-list">
                {education.map((edu) => (
                  <li key={edu.id} className="classic-exp-item">
                    <div className="classic-org-logo">
                      {edu.logoUrl ? (
                        <img src={edu.logoUrl} alt={edu.school} />
                      ) : (
                        getInitials(edu.school)
                      )}
                    </div>
                    <div>
                      <div className="classic-exp-name">
                        {edu.url ? (
                          <a href={edu.url} target="_blank" rel="noreferrer">
                            {edu.school}
                          </a>
                        ) : (
                          edu.school
                        )}
                      </div>
                      <div className="classic-exp-role">{edu.degree}</div>
                      <div className="classic-exp-subrow">
                        <span className="classic-exp-advisor">
                          <RichText text={edu.advisor} />
                        </span>
                        <span className="classic-exp-date">
                          {edu.startDate} – {edu.endDate}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {hasIntern && (
            <div className="classic-exp-col">
              <h2>Experience &amp; Research</h2>
              <ul className="classic-exp-list">
                {internships.map((item) => (
                  <li key={item.id} className="classic-exp-item">
                    <div className="classic-org-logo">
                      {item.logoUrl ? (
                        <img src={item.logoUrl} alt={item.company} />
                      ) : (
                        getInitials(item.company)
                      )}
                    </div>
                    <div>
                      <div className="classic-exp-name">
                        {item.url ? (
                          <a href={item.url} target="_blank" rel="noreferrer">
                            {item.company}
                          </a>
                        ) : (
                          item.company
                        )}
                      </div>
                      <div className="classic-exp-subrow">
                        <span className="classic-exp-role">
                          {item.role}
                          {item.team ? ` · ${item.team}` : ''}
                        </span>
                        <span className="classic-exp-date">
                          {item.startDate} – {item.endDate}
                        </span>
                      </div>
                      {item.highlights.filter(Boolean).length > 0 && (
                        <ul className="exp-bullets">
                          {item.highlights.filter(Boolean).map((h, i) => (
                            <li key={i}>
                              <RichText text={h} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      );
    }

    if (key === 'papers') {
      return (
        <section key="papers" id="publications" className="classic-card">
          <div className="classic-card-head">
            <h2>Publications</h2>
            {hasSelectedPapers && papers.length > 1 && (
              <div className="filter-pills">
                <button
                  type="button"
                  className={`filter-pill ${paperFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setPaperFilter('all')}
                >
                  All ({papers.length})
                </button>
                <button
                  type="button"
                  className={`filter-pill ${paperFilter === 'selected' ? 'active' : ''}`}
                  onClick={() => setPaperFilter('selected')}
                >
                  Selected
                </button>
              </div>
            )}
          </div>

          {papers.length > 0 && (
            <div className="classic-core-summary">
              <div className="classic-core-head">
                <h3>Core Papers</h3>
                <span>{papers.length} papers</span>
              </div>
              <dl className="classic-venue-grid">
                {venueSummary.map(([venueName, list]) => (
                  <div key={venueName} className="classic-venue-group">
                    <dt>
                      {venueName} × {list.length}
                    </dt>
                    <dd>
                      {list.map((p, i) => (
                        <React.Fragment key={p.id}>
                          <a href={`#${p.id}`}>
                            {p.shortName || p.title.split(':')[0].slice(0, 22)}
                          </a>
                          {i < list.length - 1 ? ', ' : ''}
                        </React.Fragment>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="classic-author-legend">
                * Equal contribution · † Corresponding author
              </p>
            </div>
          )}

          {visiblePapers.length === 0 ? (
            <div className="empty-state">暂无论文记录，可在编辑界面中添加。</div>
          ) : (
            <div>
              {visiblePapers.map((paper) => {
                const segs = splitAuthorsForHighlight(
                  paper.authors,
                  basics.highlightAuthorNames
                );
                const isAbstractOpen = openAbstractId === paper.id;
                const isBibtexOpen = openBibtexId === paper.id;

                const resourceLinks: React.ReactNode[] = [];
                if (paper.links.pdf) {
                  resourceLinks.push(
                    <a key="pdf" href={paper.links.pdf} target="_blank" rel="noreferrer">
                      Paper
                    </a>
                  );
                }
                if (paper.links.arxiv && paper.links.arxiv !== paper.links.pdf) {
                  resourceLinks.push(
                    <a key="arxiv" href={paper.links.arxiv} target="_blank" rel="noreferrer">
                      arXiv
                    </a>
                  );
                }
                if (paper.links.code) {
                  resourceLinks.push(
                    <a key="code" href={paper.links.code} target="_blank" rel="noreferrer">
                      GitHub
                    </a>
                  );
                }
                if (paper.links.dataset) {
                  resourceLinks.push(
                    <a key="dataset" href={paper.links.dataset} target="_blank" rel="noreferrer">
                      Dataset
                    </a>
                  );
                }
                if (paper.links.project) {
                  resourceLinks.push(
                    <a key="project" href={paper.links.project} target="_blank" rel="noreferrer">
                      Project Page
                    </a>
                  );
                }
                if (paper.abstract) {
                  resourceLinks.push(
                    <button
                      key="abs"
                      type="button"
                      onClick={() => {
                        setOpenBibtexId(null);
                        setOpenAbstractId(isAbstractOpen ? null : paper.id);
                      }}
                    >
                      Abstract
                    </button>
                  );
                }
                if (paper.bibtex) {
                  resourceLinks.push(
                    <button
                      key="bib"
                      type="button"
                      onClick={() => {
                        setOpenAbstractId(null);
                        setOpenBibtexId(isBibtexOpen ? null : paper.id);
                      }}
                    >
                      BibTeX
                    </button>
                  );
                }

                return (
                  <article key={paper.id} id={paper.id} className="classic-pub-row">
                    <div className={`classic-pub-grid ${paper.imageUrl ? '' : 'no-thumb'}`}>
                      {paper.imageUrl && (
                        <div className="classic-pub-thumb">
                          <img src={paper.imageUrl} alt={paper.title} />
                        </div>
                      )}
                      <div>
                        <div className="classic-pub-title-row">
                          <h4 className="classic-pub-title">
                            {paper.links.pdf || paper.links.arxiv || paper.links.code ? (
                              <a
                                href={paper.links.pdf || paper.links.arxiv || paper.links.code}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {paper.title}
                              </a>
                            ) : (
                              paper.title
                            )}
                          </h4>
                          {paper.keyword && (
                            <span className="classic-pub-keyword">{paper.keyword}</span>
                          )}
                        </div>

                        <p className="classic-pub-authors">
                          {segs.map((seg, idx) =>
                            seg.highlighted ? (
                              <strong key={idx}>{seg.text}</strong>
                            ) : (
                              <React.Fragment key={idx}>{seg.text}</React.Fragment>
                            )
                          )}
                        </p>

                        <div className="classic-pub-meta">
                          {paper.venue && (
                            <span className="classic-pub-venue">{paper.venue}</span>
                          )}
                          {paper.highlight && (
                            <span className="classic-pub-badge">{paper.highlight}</span>
                          )}
                          {resourceLinks.length > 0 && (
                            <span className="classic-pub-links">
                              {resourceLinks.map((node, idx) => (
                                <React.Fragment key={idx}>
                                  {idx > 0 && <span className="classic-pub-sep">·</span>}
                                  {node}
                                </React.Fragment>
                              ))}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {paper.tldr && (
                      <p className="classic-pub-tldr">
                        <strong>TL;DR</strong>
                        <RichText text={paper.tldr} />
                      </p>
                    )}

                    {isAbstractOpen && paper.abstract && (
                      <div className="paper-drawer">{paper.abstract}</div>
                    )}

                    {isBibtexOpen && paper.bibtex && (
                      <div className="paper-drawer">
                        <div className="bibtex-head">
                          <span>BibTeX</span>
                          <button
                            type="button"
                            className="btn sm"
                            onClick={() => handleCopyBibtex(paper)}
                          >
                            {copiedId === paper.id ? (
                              <>
                                <Check size={12} /> Copied
                              </>
                            ) : (
                              <>
                                <Copy size={12} /> Copy
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="bibtex-pre">{paper.bibtex}</pre>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      );
    }

    return (
      <section key="honors" id="awards" className="classic-card">
        <div className="classic-card-head">
          <h2>Honors &amp; Awards</h2>
        </div>
        {honors.length === 0 ? (
          <div className="empty-state">暂无荣誉奖项，可在编辑界面中添加。</div>
        ) : (
          <ul className="classic-award-grid">
            {honors.map((honor) => (
              <li
                key={honor.id}
                className={`classic-award-item ${honor.logoUrl ? '' : 'no-logo'}`}
              >
                {honor.logoUrl && (
                  <div className="classic-award-logo">
                    <img src={honor.logoUrl} alt={honor.issuer} />
                  </div>
                )}
                <span className="classic-award-title">
                  {honor.title}
                  {honor.level ? ` (${honor.level})` : ''}
                </span>
                <span className="classic-award-date">{honor.date}</span>
                <span className="classic-award-meta">
                  {honor.issuer}
                  {honor.description ? (
                    <>
                      {' — '}
                      <RichText text={honor.description} />
                    </>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  };

  return (
    <div
      className={`homepage-shell ${isEmbedded ? 'is-embedded' : ''}`}
      data-template={settings.template || 'classic'}
      data-theme={settings.theme}
      data-accent={settings.accent}
      data-font={settings.fontStyle}
    >
      <header className="classic-masthead">
        <div className="classic-masthead-inner">
          <a href="#about" className="classic-brand">
            {brandName} / Homepage
          </a>

          <div className="classic-nav-right">
            <nav className="classic-nav-links" aria-label="Main navigation">
              {settings.showSections.news && news.length > 0 && <a href="#news">News</a>}
              {settings.showSections.experience && <a href="#experience">Experience</a>}
              {settings.showSections.papers && <a href="#publications">Pub</a>}
              {settings.showSections.honors && <a href="#awards">Awards</a>}
              {basics.links.cv && (
                <a href={basics.links.cv} target="_blank" rel="noreferrer">
                  CV
                </a>
              )}
            </nav>

            {!isEmbedded && (
              <div className="classic-nav-tools">
                {onToggleTheme && (
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={onToggleTheme}
                    title="切换明暗主题"
                    aria-label="Toggle theme"
                  >
                    {settings.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                  </button>
                )}
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => window.print()}
                  title="打印 / 导出 PDF"
                  aria-label="Print"
                >
                  <Printer size={15} />
                </button>
                {onEnterEdit && (
                  <button
                    type="button"
                    className="icon-btn primary-outline"
                    onClick={onEnterEdit}
                    title="进入编辑界面 (Cmd/Ctrl + E)"
                  >
                    <Pencil size={13} />
                    <span>编辑</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="classic-main">
        <section id="about" className="classic-card classic-profile-card">
          <div className="classic-profile-overview">
            <figure className="classic-portrait">
              {basics.avatarUrl ? (
                <img className="avatar-img" src={basics.avatarUrl} alt={basics.name} />
              ) : (
                <span className="avatar-monogram" style={{ fontSize: 44 }}>
                  {getInitials(basics.name, basics.englishName)}
                </span>
              )}
            </figure>

            <h1 className="classic-profile-name">
              {basics.englishName || basics.name || 'Your Name'}
              {basics.englishName && basics.name && <span>({basics.name})</span>}
            </h1>

            <div className="classic-profile-meta">
              <div className="classic-roles">
                {(basics.role || basics.affiliation) && (
                  <div className="classic-role-col">
                    <span className="classic-role-label">{basics.role}</span>
                    <span className="classic-role-affil">
                      {basics.affiliationUrl ? (
                        <a href={basics.affiliationUrl} target="_blank" rel="noreferrer">
                          {basics.affiliation}
                        </a>
                      ) : (
                        basics.affiliation
                      )}
                    </span>
                  </div>
                )}
                {(basics.secondaryRole || basics.secondaryAffiliation) && (
                  <div className="classic-role-col">
                    <span className="classic-role-label">{basics.secondaryRole}</span>
                    <span className="classic-role-affil">
                      {basics.secondaryAffiliationUrl ? (
                        <a href={basics.secondaryAffiliationUrl} target="_blank" rel="noreferrer">
                          {basics.secondaryAffiliation}
                        </a>
                      ) : (
                        basics.secondaryAffiliation
                      )}
                    </span>
                  </div>
                )}
              </div>

              {hasBilingualBio && (
                <div className="classic-lang-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={bioLang === 'en'}
                    className={`classic-lang-tab ${bioLang === 'en' ? 'active' : ''}`}
                    onClick={() => setBioLang('en')}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={bioLang === 'zh'}
                    className={`classic-lang-tab ${bioLang === 'zh' ? 'active' : ''}`}
                    onClick={() => setBioLang('zh')}
                  >
                    中文
                  </button>
                </div>
              )}
            </div>

            {basics.status && (
              <div>
                <span className="classic-status-badge">
                  <span className="classic-status-dot" />
                  {basics.status}
                </span>
              </div>
            )}

            {activeBio && (
              <div className="classic-bio">
                <RichText text={activeBio} />
              </div>
            )}

            {basics.interests.length > 0 && (
              <div className="classic-interests">
                {basics.interests.map((tag, idx) => (
                  <span key={idx} className="classic-interest-chip">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {socialItems.length > 0 && (
              <nav className="classic-social-bar" aria-label="Contact and social profiles">
                {socialItems.map((item) => (
                  <a
                    key={item.key}
                    href={item.href}
                    className="classic-social-link"
                    target={item.key === 'email' ? undefined : '_blank'}
                    rel={item.key === 'email' ? undefined : 'noreferrer'}
                  >
                    <span className={`social-badge-icon ${item.key}`}>{item.icon}</span>
                    <span>{item.label}</span>
                  </a>
                ))}
              </nav>
            )}
          </div>
        </section>

        {settings.sectionOrder.map((secKey) => renderSection(secKey))}

        <footer className="classic-footer">
          © {new Date().getFullYear()} {basics.englishName || basics.name}
          {basics.location ? ` · ${basics.location}` : ''}
        </footer>
      </main>
    </div>
  );
};
