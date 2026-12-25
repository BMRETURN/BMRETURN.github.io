import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Check,
  Code2,
  Copy,
  FileText,
  Globe,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  Megaphone,
  Moon,
  Pencil,
  Printer,
  Smile,
  Sun,
  Twitter,
  User,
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
  const [paperFilter, setPaperFilter] = useState<'all' | 'selected'>(
    settings.defaultPaperFilter ?? 'all'
  );
  const [openAbstractId, setOpenAbstractId] = useState<string | null>(null);
  const [openBibtexId, setOpenBibtexId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);

  const hasBilingualBio = Boolean(basics.bio?.trim() && basics.bioEn?.trim());
  const activeBio =
    hasBilingualBio && bioLang === 'en' ? basics.bioEn : basics.bio || basics.bioEn;

  const activeCalloutDesc =
    bioLang === 'zh'
      ? basics.statusDesc || basics.statusDescEn
      : basics.statusDescEn || basics.statusDesc;

  const hasSelectedPapers = useMemo(() => papers.some((p) => p.selected), [papers]);

  const visiblePapers = useMemo(() => {
    if (paperFilter === 'selected' && hasSelectedPapers) {
      return papers.filter((p) => p.selected);
    }
    return papers;
  }, [papers, paperFilter, hasSelectedPapers]);

  const identities = [
    (basics.role || basics.affiliation) && {
      role: basics.role,
      affiliation: basics.affiliation,
      url: basics.affiliationUrl,
    },
    (basics.secondaryRole || basics.secondaryAffiliation) && {
      role: basics.secondaryRole,
      affiliation: basics.secondaryAffiliation,
      url: basics.secondaryAffiliationUrl,
    },
  ].filter(Boolean) as Array<{ role?: string; affiliation?: string; url?: string }>;

  const handleCopyBibtex = async (paper: PaperItem) => {
    if (!paper.bibtex) return;
    try {
      await navigator.clipboard.writeText(paper.bibtex);
      setCopiedId(paper.id);
      setTimeout(() => setCopiedId((prev) => (prev === paper.id ? null : prev)), 1800);
    } catch {
      // Ignore
    }
  };

  const handleCopyEmail = async () => {
    if (!basics.links.email) return;
    try {
      await navigator.clipboard.writeText(basics.links.email);
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  const renderSection = (key: SectionKey) => {
    if (!settings.showSections[key]) return null;

    if (key === 'news') {
      if (news.length === 0) return null;
      return (
        <section key="news" id="news" className="acad-section">
          <div className="acad-section-head">
            <h1>
              <Megaphone size={19} className="acad-section-icon" />
              <span>News</span>
            </h1>
          </div>
          <ul className="acad-ul">
            {news.map((item) => (
              <li key={item.id}>
                <em className="acad-date">{item.date}</em>:{' '}
                <RichText text={item.content} />
              </li>
            ))}
          </ul>
        </section>
      );
    }

    if (key === 'papers') {
      return (
        <section key="papers" id="publications" className="acad-section">
          <div className="acad-section-head">
            <h1>
              <FileText size={19} className="acad-section-icon" />
              <span>Selected Publications</span>
            </h1>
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
                const primaryUrl =
                  paper.links.pdf || paper.links.arxiv || paper.links.code;

                return (
                  <article key={paper.id} id={paper.id} className="paper-box">
                    {paper.imageUrl && (
                      <div className="paper-box-image">
                        {paper.venue && (
                          <div className="paper-badge">
                            {paper.venue}
                            {paper.highlight ? ` · ${paper.highlight}` : ''}
                          </div>
                        )}
                        <a href={paper.imageUrl} target="_blank" rel="noreferrer" title="点击查看大图">
                          <img src={paper.imageUrl} alt={paper.title} />
                        </a>
                      </div>
                    )}

                    <div className="paper-box-text">
                      <div className="paper-meta-inline">
                        {!paper.imageUrl && paper.venue && (
                          <span className="paper-badge">
                            {paper.venue}
                            {paper.highlight ? ` · ${paper.highlight}` : ''}
                          </span>
                        )}
                        {paper.keyword && (
                          <span className="paper-keyword-tag">{paper.keyword}</span>
                        )}
                      </div>

                      <p className="paper-title-line">
                        {primaryUrl ? (
                          <a href={primaryUrl} target="_blank" rel="noreferrer">
                            {paper.title}
                          </a>
                        ) : (
                          paper.title
                        )}
                      </p>

                      <p className="paper-authors">
                        {segs.map((seg, idx) =>
                          seg.highlighted ? (
                            <strong key={idx}>{seg.text}</strong>
                          ) : (
                            <React.Fragment key={idx}>{seg.text}</React.Fragment>
                          )
                        )}
                      </p>

                      {paper.tldr && (
                        <ul className="acad-ul" style={{ marginTop: 4 }}>
                          <li style={{ marginBottom: 0, fontSize: 14 }}>
                            <RichText text={paper.tldr} />
                          </li>
                        </ul>
                      )}

                      <div className="paper-links-row">
                        {paper.links.pdf && (
                          <a
                            className="paper-link-chip"
                            href={paper.links.pdf}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Paper
                          </a>
                        )}
                        {paper.links.arxiv && paper.links.arxiv !== paper.links.pdf && (
                          <a
                            className="paper-link-chip"
                            href={paper.links.arxiv}
                            target="_blank"
                            rel="noreferrer"
                          >
                            arXiv
                          </a>
                        )}
                        {paper.links.code && (
                          <a
                            className="paper-link-chip"
                            href={paper.links.code}
                            target="_blank"
                            rel="noreferrer"
                          >
                            GitHub
                          </a>
                        )}
                        {paper.links.dataset && (
                          <a
                            className="paper-link-chip"
                            href={paper.links.dataset}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Dataset
                          </a>
                        )}
                        {paper.links.project && (
                          <a
                            className="paper-link-chip"
                            href={paper.links.project}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Project
                          </a>
                        )}
                        {paper.abstract && (
                          <button
                            type="button"
                            className="paper-link-chip"
                            onClick={() => {
                              setOpenBibtexId(null);
                              setOpenAbstractId(isAbstractOpen ? null : paper.id);
                            }}
                          >
                            Abstract
                          </button>
                        )}
                        {paper.bibtex && (
                          <button
                            type="button"
                            className="paper-link-chip"
                            onClick={() => {
                              setOpenAbstractId(null);
                              setOpenBibtexId(isBibtexOpen ? null : paper.id);
                            }}
                          >
                            BibTeX
                          </button>
                        )}
                      </div>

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
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {basics.links.scholar && (
            <p className="paper-full-link">
              →{' '}
              <a href={basics.links.scholar} target="_blank" rel="noreferrer">
                Full List of Publications (Google Scholar)
              </a>
            </p>
          )}
        </section>
      );
    }

    if (key === 'experience') {
      const hasEdu = education.length > 0;
      const hasIntern = internships.length > 0;
      if (!hasEdu && !hasIntern) return null;

      return (
        <section key="experience" id="experiences" className="acad-section">
          <div className="acad-section-head">
            <h1>
              <Briefcase size={19} className="acad-section-icon" />
              <span>Experiences &amp; Education</span>
            </h1>
          </div>

          {hasEdu && (
            <div style={{ marginBottom: hasIntern ? 22 : 0 }}>
              <h3 className="acad-subhead">Education</h3>
              <ul className="acad-ul">
                {education.map((edu) => (
                  <li key={edu.id}>
                    <em className="acad-date">
                      {edu.startDate} – {edu.endDate}
                    </em>
                    , <strong>{edu.degree}</strong>,{' '}
                    {edu.url ? (
                      <a href={edu.url} target="_blank" rel="noreferrer">
                        {edu.school}
                      </a>
                    ) : (
                      edu.school
                    )}
                    {edu.advisor && (
                      <>
                        . <RichText text={edu.advisor} />
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {hasIntern && (
            <div>
              <h3 className="acad-subhead">Research &amp; Internships</h3>
              <ul className="acad-ul">
                {internships.map((item) => (
                  <li key={item.id}>
                    <em className="acad-date">
                      {item.startDate} – {item.endDate}
                    </em>
                    ,{' '}
                    <strong>
                      {item.url ? (
                        <a href={item.url} target="_blank" rel="noreferrer">
                          {item.company}
                        </a>
                      ) : (
                        item.company
                      )}
                    </strong>
                    {' — '}
                    {item.role}
                    {item.team ? ` (${item.team})` : ''}
                    {item.highlights.filter(Boolean).length > 0 && (
                      <ul className="acad-sub-ul">
                        {item.highlights.filter(Boolean).map((h, i) => (
                          <li key={i}>
                            <RichText text={h} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      );
    }

    return (
      <section key="honors" id="awards" className="acad-section">
        <div className="acad-section-head">
          <h1>
            <Award size={19} className="acad-section-icon" />
            <span>Honors &amp; Awards</span>
          </h1>
        </div>
        {honors.length === 0 ? (
          <div className="empty-state">暂无荣誉奖项，可在编辑界面中添加。</div>
        ) : (
          <ul className="acad-ul">
            {honors.map((honor) => (
              <li key={honor.id}>
                <em className="acad-date">{honor.date}</em>,{' '}
                <strong>{honor.title}</strong>
                {honor.issuer ? `, ${honor.issuer}` : ''}
                {honor.description ? (
                  <>
                    {' — '}
                    <RichText text={honor.description} />
                  </>
                ) : null}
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
      data-template={settings.template || 'sidebar'}
      data-theme={settings.theme}
      data-accent={settings.accent}
      data-font={settings.fontStyle}
    >
      <header className="acad-masthead">
        <div className="acad-masthead-inner">
          <div className="acad-nav-left">
            <a href="#about-me" className="acad-home-link">
              Homepage
            </a>
            <nav className="acad-nav-links" aria-label="Main navigation">
              <a href="#about-me">About Me</a>
              {settings.showSections.news && news.length > 0 && <a href="#news">News</a>}
              {settings.showSections.papers && <a href="#publications">Selected Publications</a>}
              {settings.showSections.experience && <a href="#experiences">Experiences</a>}
              {settings.showSections.honors && <a href="#awards">Honors &amp; Awards</a>}
            </nav>
          </div>

          {!isEmbedded && (
            <div className="acad-nav-tools">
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
      </header>

      <div className="acad-main">
        <aside className="acad-sidebar">
          <div className="acad-avatar-wrap">
            {basics.avatarUrl ? (
              <img src={basics.avatarUrl} alt={basics.englishName || basics.name} />
            ) : (
              <span className="avatar-monogram" style={{ fontSize: 42 }}>
                {getInitials(basics.name, basics.englishName)}
              </span>
            )}
          </div>

          <div className="acad-sidebar-info">
            <h3 className="acad-author-name">
              {basics.englishName || basics.name}
              {basics.englishName && basics.name ? ` (${basics.name})` : ''}
            </h3>

            {identities.length > 0 && (
              <div className="acad-identities">
                {identities.map((idItem, idx) => (
                  <div key={idx} className="acad-identity-row">
                    <GraduationCap size={14} className="acad-identity-icon" />
                    <div className="acad-identity-text">
                      {idItem.role && <div className="acad-identity-role">{idItem.role}</div>}
                      {idItem.affiliation && (
                        <div className="acad-identity-affil">
                          {idItem.url ? (
                            <a href={idItem.url} target="_blank" rel="noreferrer">
                              {idItem.affiliation}
                            </a>
                          ) : (
                            idItem.affiliation
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <ul className="acad-author-urls">
              {basics.location && (
                <li>
                  <MapPin size={15} />
                  <span>{basics.location}</span>
                </li>
              )}
              {basics.links.email && (
                <li className="acad-email-row">
                  <a href={`mailto:${basics.links.email}`} className="acad-email-link">
                    <Mail size={15} />
                    <span>{basics.links.email}</span>
                  </a>
                  <button
                    type="button"
                    className="acad-copy-mini"
                    onClick={handleCopyEmail}
                    title="复制邮箱"
                    aria-label="Copy email"
                  >
                    {emailCopied ? <Check size={12} /> : <Copy size={12} />}
                  </button>
                </li>
              )}
              {basics.links.scholar && (
                <li>
                  <a href={basics.links.scholar} target="_blank" rel="noreferrer">
                    <BookOpen size={15} />
                    <span>Google Scholar</span>
                  </a>
                </li>
              )}
              {basics.links.github && (
                <li>
                  <a href={basics.links.github} target="_blank" rel="noreferrer">
                    <Code2 size={15} />
                    <span>GitHub</span>
                  </a>
                </li>
              )}
              {basics.links.huggingface && (
                <li>
                  <a href={basics.links.huggingface} target="_blank" rel="noreferrer">
                    <Smile size={15} />
                    <span>Hugging Face</span>
                  </a>
                </li>
              )}
              {basics.links.linkedin && (
                <li>
                  <a href={basics.links.linkedin} target="_blank" rel="noreferrer">
                    <Linkedin size={15} />
                    <span>LinkedIn</span>
                  </a>
                </li>
              )}
              {basics.links.twitter && (
                <li>
                  <a href={basics.links.twitter} target="_blank" rel="noreferrer">
                    <Twitter size={15} />
                    <span>X / Twitter</span>
                  </a>
                </li>
              )}
              {basics.links.cv && (
                <li>
                  <a href={basics.links.cv} target="_blank" rel="noreferrer">
                    <FileText size={15} />
                    <span>Curriculum Vitae</span>
                  </a>
                </li>
              )}
              {basics.links.website && (
                <li>
                  <a href={basics.links.website} target="_blank" rel="noreferrer">
                    <Globe size={15} />
                    <span>Website</span>
                  </a>
                </li>
              )}
            </ul>
          </div>
        </aside>

        <main className="acad-content">
          <section id="about-me" className="acad-section">
            <div className="acad-section-head">
              <h1>
                <User size={19} className="acad-section-icon" />
                <span>About Me</span>
              </h1>
              {hasBilingualBio && (
                <div className="acad-lang-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={bioLang === 'en'}
                    className={`acad-lang-btn ${bioLang === 'en' ? 'active' : ''}`}
                    onClick={() => setBioLang('en')}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={bioLang === 'zh'}
                    className={`acad-lang-btn ${bioLang === 'zh' ? 'active' : ''}`}
                    onClick={() => setBioLang('zh')}
                  >
                    中文
                  </button>
                </div>
              )}
            </div>

            {activeBio && (
              <div className="acad-bio">
                <RichText text={activeBio} />
              </div>
            )}

            {(basics.status || activeCalloutDesc) && (
              <aside className="acad-callout">
                {basics.status && <h2>{basics.status}</h2>}
                {activeCalloutDesc && (
                  <p>
                    <RichText text={activeCalloutDesc} />
                  </p>
                )}
              </aside>
            )}
          </section>

          {settings.sectionOrder.map((secKey) => renderSection(secKey))}

          <footer className="acad-footer">
            © {new Date().getFullYear()} {basics.englishName || basics.name}
          </footer>
        </main>
      </div>
    </div>
  );
};
