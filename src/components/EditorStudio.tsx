import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  Bell,
  BookOpen,
  Briefcase,
  ChevronDown,
  ChevronRight,
  Download,
  FileCode2,
  GraduationCap,
  Monitor,
  Moon,
  Palette,
  PanelLeft,
  Plus,
  RotateCcw,
  Send,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import {
  EducationItem,
  FontStyleId,
  HonorItem,
  InternshipItem,
  NewsItem,
  PaperItem,
  ProfileData,
  SectionKey,
  SiteSettings,
  TemplateId,
} from '../types';
import {
  compressImageFile,
  createId,
  getInitials,
  moveItem,
} from '../utils/helpers';
import {
  GitHubPublishConfig,
  loadGitHubConfig,
  publishProfileToGitHub,
  saveGitHubConfig,
  testGitHubConnection,
} from '../utils/github';
import {
  clearSavedProfile,
  exportProfileJson,
  exportStandaloneHtml,
  getDefaultProfile,
} from '../utils/storage';
import { HomepageView } from './HomepageView';
import { RichTextarea } from './RichTextarea';

type EditorTab =
  | 'basics'
  | 'news'
  | 'education'
  | 'internships'
  | 'papers'
  | 'honors'
  | 'appearance';
type LayoutMode = 'split' | 'editor-only';
type PreviewViewport = 'desktop' | 'mobile';

interface EditorStudioProps {
  data: ProfileData;
  onChange: (next: ProfileData) => void;
  onExitEdit: () => void;
}

const SECTION_LABELS: Record<SectionKey, string> = {
  news: '动态 (News)',
  papers: '论文发表 (Selected Publications)',
  experience: '教育与研究/实习 (Experiences & Education)',
  honors: '荣誉奖项 (Honors & Awards)',
};

const TEMPLATE_OPTIONS: Array<{
  id: TemplateId;
  name: string;
  desc: string;
}> = [
  {
    id: 'sidebar',
    name: '经典左栏双栏 (推荐)',
    desc: '与 liuhankai.github.io 一致：左侧固定头像名片栏 + 右侧正文流',
  },
  {
    id: 'single',
    name: '极简居中单栏',
    desc: '顶部横向名片 + 居中阅读栏，适合偏简历/轻量化展示',
  },
];

const FONT_OPTIONS: Array<{
  id: FontStyleId;
  label: string;
}> = [
  { id: 'classic', label: '经典学术 (Trebuchet + 思源黑体)' },
  { id: 'outfit', label: '现代几何 (Outfit + 思源黑体)' },
  { id: 'serif', label: '书卷衬线标题 (Georgia + 思源宋体)' },
];

const ACCENT_OPTIONS: Array<{
  id: SiteSettings['accent'];
  label: string;
  color: string;
}> = [
  { id: 'plum', label: '港中深紫 / 南开紫', color: '#7e1a6b' },
  { id: 'navy', label: '经典学术蓝', color: '#224b8d' },
  { id: 'forest', label: '中大森绿', color: '#166534' },
  { id: 'ink', label: '极简墨黑', color: '#27272a' },
];

export const EditorStudio: React.FC<EditorStudioProps> = ({
  data,
  onChange,
  onExitEdit,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('basics');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('split');
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [expandedPaperId, setExpandedPaperId] = useState<string | null>(
    data.papers[0]?.id ?? null
  );
  const [expandedInternId, setExpandedInternId] = useState<string | null>(
    data.internships[0]?.id ?? null
  );
  const [expandedEduId, setExpandedEduId] = useState<string | null>(
    data.education[0]?.id ?? null
  );
  const [expandedHonorId, setExpandedHonorId] = useState<string | null>(
    data.honors[0]?.id ?? null
  );
  const [toast, setToast] = useState<string | null>(null);
  const [ghConfig, setGhConfig] = useState<GitHubPublishConfig>(() => loadGitHubConfig());
  const [isPublishing, setIsPublishing] = useState(false);
  const [ghStatus, setGhStatus] = useState<string | null>(null);

  const jsonInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 4500);
  };

  const updateBasics = (patch: Partial<ProfileData['basics']>) => {
    onChange({
      ...data,
      basics: { ...data.basics, ...patch },
    });
  };

  const updateSocialLink = (key: keyof ProfileData['basics']['links'], value: string) => {
    onChange({
      ...data,
      basics: {
        ...data.basics,
        links: { ...data.basics.links, [key]: value },
      },
    });
  };

  const updateSettings = (patch: Partial<SiteSettings>) => {
    onChange({
      ...data,
      settings: { ...data.settings, ...patch },
    });
  };

  const updateGhConfig = (patch: Partial<GitHubPublishConfig>) => {
    const next = { ...ghConfig, ...patch };
    setGhConfig(next);
    saveGitHubConfig(next);
  };

  const handleTestGitHub = async () => {
    setGhStatus('正在检测连接...');
    try {
      const msg = await testGitHubConnection(ghConfig);
      setGhStatus(msg);
      showToast(msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '连接失败';
      setGhStatus(msg);
      showToast(msg);
    }
  };

  const handlePublishToGitHub = async () => {
    if (!ghConfig.token.trim()) {
      setActiveTab('appearance');
      showToast('请先在「外观与发布」中填写你的 GitHub Token');
      return;
    }
    setIsPublishing(true);
    setGhStatus('正在提交到 GitHub...');
    try {
      await publishProfileToGitHub(data, ghConfig);
      clearSavedProfile();
      const okMsg = '已成功推送到 GitHub！约 40 秒后主页自动构建生效';
      setGhStatus(okMsg);
      showToast(okMsg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '发布失败';
      setGhStatus(msg);
      showToast(msg);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 480);
      updateBasics({ avatarUrl: compressed });
      showToast('头像已更新并自动优化大小');
    } catch {
      showToast('头像读取失败，请重试');
    }
    e.target.value = '';
  };

  const handlePaperImageUpload = async (
    paperId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 900);
      updatePaper(paperId, { imageUrl: compressed });
      showToast('论文配图已上传并自动压缩优化');
    } catch {
      showToast('图片读取失败，请重试');
    }
    e.target.value = '';
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ProfileData;
        if (!parsed.basics || !Array.isArray(parsed.papers)) {
          throw new Error('Invalid format');
        }
        onChange(parsed);
        showToast('配置已成功导入');
      } catch {
        showToast('JSON 格式无效，请检查文件');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    if (!window.confirm('确定恢复为当前已发布版本的数据吗？本地未发布的草稿将被清除。')) {
      return;
    }
    clearSavedProfile();
    onChange(getDefaultProfile());
    showToast('已恢复为线上已发布版本');
  };

  // News CRUD
  const addNews = () => {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const next: NewsItem = {
      id: createId('news'),
      date: `${now.getFullYear()}.${mm}`,
      content: 'One paper accepted to **Conference 2026**!',
    };
    onChange({ ...data, news: [next, ...data.news] });
  };

  const updateNews = (id: string, patch: Partial<NewsItem>) => {
    onChange({
      ...data,
      news: data.news.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    });
  };

  // Education CRUD
  const addEducation = () => {
    const next: EducationItem = {
      id: createId('edu'),
      school: 'University Name',
      degree: 'M.S. / B.E. in Computer Science',
      advisor: 'Advised by [Prof. Name](https://example.com)',
      startDate: '2024.09',
      endDate: '2027.06',
      logoUrl: '',
      url: '',
    };
    onChange({ ...data, education: [next, ...data.education] });
    setExpandedEduId(next.id);
  };

  const updateEducation = (id: string, patch: Partial<EducationItem>) => {
    onChange({
      ...data,
      education: data.education.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    });
  };

  // Paper CRUD
  const addPaper = () => {
    const next: PaperItem = {
      id: createId('paper'),
      title: 'Untitled Paper Title',
      shortName: 'ShortName',
      keyword: 'Research Topic',
      authors: data.basics.englishName || data.basics.name || 'Author Name',
      venue: 'ArXiv 2026',
      year: String(new Date().getFullYear()),
      highlight: '',
      selected: true,
      tldr: '',
      abstract: '',
      imageUrl: '',
      links: {},
      bibtex: '',
    };
    onChange({ ...data, papers: [next, ...data.papers] });
    setExpandedPaperId(next.id);
  };

  const updatePaper = (id: string, patch: Partial<PaperItem>) => {
    onChange({
      ...data,
      papers: data.papers.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  // Internship CRUD
  const addInternship = () => {
    const next: InternshipItem = {
      id: createId('intern'),
      company: 'Company / Research Project',
      role: 'Research Intern / Project Lead',
      team: '',
      location: 'Shenzhen',
      startDate: '2026.01',
      endDate: 'Present',
      highlights: ['负责核心算法/系统模块研发。'],
      logoUrl: '',
      url: '',
    };
    onChange({ ...data, internships: [next, ...data.internships] });
    setExpandedInternId(next.id);
  };

  const updateInternship = (id: string, patch: Partial<InternshipItem>) => {
    onChange({
      ...data,
      internships: data.internships.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  // Honor CRUD
  const addHonor = () => {
    const next: HonorItem = {
      id: createId('honor'),
      title: '奖项名称',
      issuer: '颁发机构',
      date: `${new Date().getFullYear()}`,
      level: '',
      description: '',
      logoUrl: '',
    };
    onChange({ ...data, honors: [next, ...data.honors] });
    setExpandedHonorId(next.id);
  };

  const updateHonor = (id: string, patch: Partial<HonorItem>) => {
    onChange({
      ...data,
      honors: data.honors.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    });
  };

  return (
    <div
      className="studio-shell"
      data-theme={data.settings.theme}
      data-accent={data.settings.accent}
      data-font={data.settings.fontStyle}
    >
      <header className="studio-topbar">
        <div className="studio-topbar-left">
          <button type="button" className="btn" onClick={onExitEdit}>
            <ArrowLeft size={14} />
            <span>返回展示界面</span>
          </button>
          <span className="save-indicator">
            <span className="save-dot" />
            <span>草稿已自动保存</span>
          </span>
        </div>

        <div className="studio-topbar-center">
          <button
            type="button"
            className={`filter-pill ${layoutMode === 'split' && viewport === 'desktop' ? 'active' : ''}`}
            onClick={() => {
              setLayoutMode('split');
              setViewport('desktop');
            }}
          >
            <Monitor size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            分屏预览
          </button>
          <button
            type="button"
            className={`filter-pill ${layoutMode === 'split' && viewport === 'mobile' ? 'active' : ''}`}
            onClick={() => {
              setLayoutMode('split');
              setViewport('mobile');
            }}
          >
            <Smartphone size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            手机预览
          </button>
          <button
            type="button"
            className={`filter-pill ${layoutMode === 'editor-only' ? 'active' : ''}`}
            onClick={() => setLayoutMode('editor-only')}
          >
            <PanelLeft size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            仅编辑
          </button>
        </div>

        <div className="studio-topbar-right">
          <button
            type="button"
            className="btn"
            onClick={() =>
              updateSettings({ theme: data.settings.theme === 'light' ? 'dark' : 'light' })
            }
            title="切换明暗预览"
          >
            {data.settings.theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              exportProfileJson(data);
              showToast('已导出 profile.json');
            }}
          >
            <Download size={14} />
            <span>导出 JSON</span>
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={isPublishing}
            onClick={handlePublishToGitHub}
          >
            <Send size={13} />
            <span>{isPublishing ? '发布中...' : '发布到 GitHub'}</span>
          </button>
        </div>
      </header>

      <div className="studio-body">
        <aside className={`studio-editor-pane ${layoutMode === 'editor-only' ? 'full' : ''}`}>
          <div className="editor-tabs">
            <button
              type="button"
              className={`editor-tab ${activeTab === 'basics' ? 'active' : ''}`}
              onClick={() => setActiveTab('basics')}
            >
              <User size={13} /> 简介
            </button>
            <button
              type="button"
              className={`editor-tab ${activeTab === 'news' ? 'active' : ''}`}
              onClick={() => setActiveTab('news')}
            >
              <Bell size={13} /> 动态 <span className="tab-count">{data.news.length}</span>
            </button>
            <button
              type="button"
              className={`editor-tab ${activeTab === 'papers' ? 'active' : ''}`}
              onClick={() => setActiveTab('papers')}
            >
              <BookOpen size={13} /> 论文 <span className="tab-count">{data.papers.length}</span>
            </button>
            <button
              type="button"
              className={`editor-tab ${activeTab === 'education' ? 'active' : ''}`}
              onClick={() => setActiveTab('education')}
            >
              <GraduationCap size={13} /> 教育 <span className="tab-count">{data.education.length}</span>
            </button>
            <button
              type="button"
              className={`editor-tab ${activeTab === 'internships' ? 'active' : ''}`}
              onClick={() => setActiveTab('internships')}
            >
              <Briefcase size={13} /> 实习/项目 <span className="tab-count">{data.internships.length}</span>
            </button>
            <button
              type="button"
              className={`editor-tab ${activeTab === 'honors' ? 'active' : ''}`}
              onClick={() => setActiveTab('honors')}
            >
              <Award size={13} /> 荣誉 <span className="tab-count">{data.honors.length}</span>
            </button>
            <button
              type="button"
              className={`editor-tab ${activeTab === 'appearance' ? 'active' : ''}`}
              onClick={() => setActiveTab('appearance')}
            >
              <Palette size={13} /> 外观与发布
            </button>
          </div>

          <div className={`editor-scroll ${layoutMode === 'editor-only' ? 'centered' : ''}`}>
            {/* BASICS */}
            {activeTab === 'basics' && (
              <div>
                <div className="form-section-title">头像与姓名</div>
                <div className="avatar-editor-row">
                  <div className="avatar-preview-sm">
                    {data.basics.avatarUrl ? (
                      <img src={data.basics.avatarUrl} alt="avatar" className="avatar-img" />
                    ) : (
                      <span className="avatar-monogram" style={{ fontSize: 18 }}>
                        {getInitials(data.basics.name, data.basics.englishName)}
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => avatarInputRef.current?.click()}
                      >
                        <Upload size={12} /> 上传照片
                      </button>
                      {data.basics.avatarUrl && (
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => updateBasics({ avatarUrl: '' })}
                        >
                          清除
                        </button>
                      )}
                    </div>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleAvatarUpload}
                    />
                    <input
                      className="form-input"
                      placeholder="或粘贴头像图片 URL..."
                      value={data.basics.avatarUrl}
                      onChange={(e) => updateBasics({ avatarUrl: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid" style={{ marginBottom: 12 }}>
                  <div className="form-field">
                    <label className="form-label">英文名</label>
                    <input
                      className="form-input"
                      value={data.basics.englishName}
                      onChange={(e) => updateBasics({ englishName: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">中文名</label>
                    <input
                      className="form-input"
                      value={data.basics.name}
                      onChange={(e) => updateBasics({ name: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-section-title">身份信息（左侧栏逐条对应显示）</div>
                <div className="card-editor" style={{ padding: 12 }}>
                  <div className="form-grid" style={{ marginBottom: 10 }}>
                    <div className="form-field">
                      <label className="form-label">第一身份（如 M.S. Student）</label>
                      <input
                        className="form-input"
                        value={data.basics.role}
                        onChange={(e) => updateBasics({ role: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">对应学校 / 机构</label>
                      <input
                        className="form-input"
                        value={data.basics.affiliation}
                        onChange={(e) => updateBasics({ affiliation: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-field" style={{ marginBottom: 0 }}>
                    <label className="form-label">机构官网链接（可选）</label>
                    <input
                      className="form-input"
                      placeholder="https://..."
                      value={data.basics.affiliationUrl ?? ''}
                      onChange={(e) => updateBasics({ affiliationUrl: e.target.value })}
                    />
                  </div>
                </div>

                <div className="card-editor" style={{ padding: 12 }}>
                  <div className="form-grid" style={{ marginBottom: 10 }}>
                    <div className="form-field">
                      <label className="form-label">第二身份（如 Incoming Ph.D. Student）</label>
                      <input
                        className="form-input"
                        value={data.basics.secondaryRole ?? ''}
                        onChange={(e) => updateBasics({ secondaryRole: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">对应学校 / 实验室</label>
                      <input
                        className="form-input"
                        value={data.basics.secondaryAffiliation ?? ''}
                        onChange={(e) => updateBasics({ secondaryAffiliation: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-field" style={{ marginBottom: 0 }}>
                    <label className="form-label">第二机构/实验室链接（可选）</label>
                    <input
                      className="form-input"
                      placeholder="https://..."
                      value={data.basics.secondaryAffiliationUrl ?? ''}
                      onChange={(e) => updateBasics({ secondaryAffiliationUrl: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-section-title">About Me 个人简介（支持一键加粗 / 斜体 / 链接）</div>
                <div className="form-field">
                  <label className="form-label">英文简介 (English Bio)</label>
                  <RichTextarea
                    rows={5}
                    value={data.basics.bioEn ?? ''}
                    onChange={(val) => updateBasics({ bioEn: val })}
                  />
                </div>

                <div className="form-field">
                  <label className="form-label">中文简介 (Chinese Bio)</label>
                  <RichTextarea
                    rows={5}
                    value={data.basics.bio}
                    onChange={(val) => updateBasics({ bio: val })}
                  />
                </div>

                <div className="form-section-title">高亮提示框（Callout Box，留空则自动隐藏）</div>
                <div className="form-field">
                  <label className="form-label">提示框标题</label>
                  <input
                    className="form-input"
                    placeholder="例如：Actively Seeking Industry Internship Opportunities"
                    value={data.basics.status ?? ''}
                    onChange={(e) => updateBasics({ status: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">提示框英文说明</label>
                  <RichTextarea
                    rows={2}
                    value={data.basics.statusDescEn ?? ''}
                    onChange={(val) => updateBasics({ statusDescEn: val })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">提示框中文说明</label>
                  <RichTextarea
                    rows={2}
                    value={data.basics.statusDesc ?? ''}
                    onChange={(val) => updateBasics({ statusDesc: val })}
                  />
                </div>

                <div className="form-section-title">联系与学术主页链接</div>
                <div className="form-grid" style={{ marginBottom: 12 }}>
                  <div className="form-field">
                    <label className="form-label">所在城市</label>
                    <input
                      className="form-input"
                      value={data.basics.location}
                      onChange={(e) => updateBasics({ location: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Email（原样展示 @）</label>
                    <input
                      className="form-input"
                      value={data.basics.links.email ?? ''}
                      onChange={(e) => updateSocialLink('email', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Google Scholar</label>
                    <input
                      className="form-input"
                      value={data.basics.links.scholar ?? ''}
                      onChange={(e) => updateSocialLink('scholar', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">GitHub</label>
                    <input
                      className="form-input"
                      value={data.basics.links.github ?? ''}
                      onChange={(e) => updateSocialLink('github', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Hugging Face</label>
                    <input
                      className="form-input"
                      value={data.basics.links.huggingface ?? ''}
                      onChange={(e) => updateSocialLink('huggingface', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">LinkedIn</label>
                    <input
                      className="form-input"
                      value={data.basics.links.linkedin ?? ''}
                      onChange={(e) => updateSocialLink('linkedin', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">X / Twitter</label>
                    <input
                      className="form-input"
                      value={data.basics.links.twitter ?? ''}
                      onChange={(e) => updateSocialLink('twitter', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">CV PDF 链接</label>
                    <input
                      className="form-input"
                      value={data.basics.links.cv ?? ''}
                      onChange={(e) => updateSocialLink('cv', e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">论文作者自动加粗姓名（逗号分隔）</label>
                  <input
                    className="form-input"
                    value={data.basics.highlightAuthorNames.join(', ')}
                    onChange={(e) =>
                      updateBasics({
                        highlightAuthorNames: e.target.value
                          .split(/[,，]/)
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>
              </div>
            )}

            {/* NEWS */}
            {activeTab === 'news' && (
              <div>
                <div className="form-section-title">
                  <span>最新动态 News ({data.news.length})</span>
                  <button type="button" className="btn sm primary" onClick={addNews}>
                    <Plus size={13} /> 添加动态
                  </button>
                </div>
                {data.news.map((item, idx) => (
                  <div key={item.id} className="card-editor" style={{ padding: 12 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 8,
                      }}
                    >
                      <input
                        className="form-input"
                        style={{ width: 120 }}
                        placeholder="2026.05"
                        value={item.date}
                        onChange={(e) => updateNews(item.id, { date: e.target.value })}
                      />
                      <div className="card-editor-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          title="上移"
                          disabled={idx === 0}
                          onClick={() => onChange({ ...data, news: moveItem(data.news, idx, -1) })}
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title="下移"
                          disabled={idx === data.news.length - 1}
                          onClick={() => onChange({ ...data, news: moveItem(data.news, idx, 1) })}
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title="删除"
                          onClick={() =>
                            onChange({ ...data, news: data.news.filter((n) => n.id !== item.id) })
                          }
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <RichTextarea
                      rows={2}
                      value={item.content}
                      onChange={(val) => updateNews(item.id, { content: val })}
                      placeholder="输入动态内容，支持加粗、斜体与超链接..."
                    />
                  </div>
                ))}
              </div>
            )}

            {/* PAPERS */}
            {activeTab === 'papers' && (
              <div>
                <div className="form-section-title">
                  <span>论文发表 ({data.papers.length})</span>
                  <button type="button" className="btn sm primary" onClick={addPaper}>
                    <Plus size={13} /> 添加论文
                  </button>
                </div>
                {data.papers.map((paper, idx) => {
                  const isOpen = expandedPaperId === paper.id;
                  return (
                    <div key={paper.id} className="card-editor">
                      <div
                        className="card-editor-head"
                        onClick={() => setExpandedPaperId(isOpen ? null : paper.id)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          <div style={{ minWidth: 0 }}>
                            <div className="card-editor-title">{paper.title}</div>
                            <div className="card-editor-sub">
                              {paper.venue}
                              {paper.highlight ? ` · ${paper.highlight}` : ''}
                              {paper.imageUrl ? ' · 有配图' : ''}
                            </div>
                          </div>
                        </div>
                        <div className="card-editor-actions" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="icon-btn"
                            title="上移"
                            disabled={idx === 0}
                            onClick={() =>
                              onChange({ ...data, papers: moveItem(data.papers, idx, -1) })
                            }
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="下移"
                            disabled={idx === data.papers.length - 1}
                            onClick={() =>
                              onChange({ ...data, papers: moveItem(data.papers, idx, 1) })
                            }
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="删除"
                            onClick={() =>
                              onChange({
                                ...data,
                                papers: data.papers.filter((p) => p.id !== paper.id),
                              })
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                      {isOpen && (
                        <div className="card-editor-body">
                          <div className="form-field" style={{ marginBottom: 0 }}>
                            <label className="form-label">论文标题</label>
                            <input
                              className="form-input"
                              value={paper.title}
                              onChange={(e) => updatePaper(paper.id, { title: e.target.value })}
                            />
                          </div>
                          <div className="form-grid">
                            <div className="form-field">
                              <label className="form-label">会议 / 期刊（徽章文字）</label>
                              <input
                                className="form-input"
                                value={paper.venue}
                                onChange={(e) => updatePaper(paper.id, { venue: e.target.value })}
                              />
                            </div>
                            <div className="form-field">
                              <label className="form-label">亮点标签（First Author / Oral）</label>
                              <input
                                className="form-input"
                                value={paper.highlight ?? ''}
                                onChange={(e) =>
                                  updatePaper(paper.id, { highlight: e.target.value })
                                }
                              />
                            </div>
                          </div>
                          <div className="form-grid">
                            <div className="form-field">
                              <label className="form-label">研究主题关键词（斜体展示）</label>
                              <input
                                className="form-input"
                                value={paper.keyword ?? ''}
                                onChange={(e) => updatePaper(paper.id, { keyword: e.target.value })}
                              />
                            </div>
                            <div className="form-field">
                              <label className="form-label">发表年份</label>
                              <input
                                className="form-input"
                                value={paper.year}
                                onChange={(e) => updatePaper(paper.id, { year: e.target.value })}
                              />
                            </div>
                          </div>
                          <div className="form-field" style={{ marginBottom: 0 }}>
                            <label className="form-label">作者列表</label>
                            <input
                              className="form-input"
                              value={paper.authors}
                              onChange={(e) => updatePaper(paper.id, { authors: e.target.value })}
                            />
                          </div>
                          <div className="form-field" style={{ marginBottom: 0 }}>
                            <label className="form-label">论文配图 / Teaser 图（本地上传或 URL）</label>
                            <div style={{ display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center' }}>
                              <label className="btn sm" style={{ cursor: 'pointer' }}>
                                <Upload size={12} /> 上传本地配图
                                <input
                                  type="file"
                                  accept="image/*"
                                  style={{ display: 'none' }}
                                  onChange={(e) => handlePaperImageUpload(paper.id, e)}
                                />
                              </label>
                              {paper.imageUrl && (
                                <button
                                  type="button"
                                  className="btn sm"
                                  onClick={() => updatePaper(paper.id, { imageUrl: '' })}
                                >
                                  清除配图
                                </button>
                              )}
                            </div>
                            <input
                              className="form-input"
                              placeholder="https://raw.githubusercontent.com/..."
                              value={paper.imageUrl ?? ''}
                              onChange={(e) => updatePaper(paper.id, { imageUrl: e.target.value })}
                            />
                            {paper.imageUrl && (
                              <img
                                src={paper.imageUrl}
                                alt="preview"
                                style={{
                                  marginTop: 8,
                                  maxHeight: 110,
                                  maxWidth: '100%',
                                  objectFit: 'contain',
                                  borderRadius: 6,
                                  border: '1px solid var(--border)',
                                  background: '#fff',
                                  padding: 4,
                                }}
                              />
                            )}
                          </div>
                          <div className="form-field" style={{ marginBottom: 0 }}>
                            <label className="form-label">一句话亮点介绍（支持加粗/斜体/链接）</label>
                            <RichTextarea
                              rows={2}
                              value={paper.tldr ?? ''}
                              onChange={(val) => updatePaper(paper.id, { tldr: val })}
                            />
                          </div>
                          <label className="checkbox-row">
                            <input
                              type="checkbox"
                              checked={paper.selected}
                              onChange={(e) =>
                                updatePaper(paper.id, { selected: e.target.checked })
                              }
                            />
                            <span>标记为精选论文 (Selected)</span>
                          </label>
                          <div className="form-grid">
                            <div className="form-field">
                              <label className="form-label">Paper / PDF 链接</label>
                              <input
                                className="form-input"
                                value={paper.links.pdf ?? ''}
                                onChange={(e) =>
                                  updatePaper(paper.id, {
                                    links: { ...paper.links, pdf: e.target.value },
                                  })
                                }
                              />
                            </div>
                            <div className="form-field">
                              <label className="form-label">GitHub 代码链接</label>
                              <input
                                className="form-input"
                                value={paper.links.code ?? ''}
                                onChange={(e) =>
                                  updatePaper(paper.id, {
                                    links: { ...paper.links, code: e.target.value },
                                  })
                                }
                              />
                            </div>
                            <div className="form-field">
                              <label className="form-label">Dataset / HF 链接</label>
                              <input
                                className="form-input"
                                value={paper.links.dataset ?? ''}
                                onChange={(e) =>
                                  updatePaper(paper.id, {
                                    links: { ...paper.links, dataset: e.target.value },
                                  })
                                }
                              />
                            </div>
                            <div className="form-field">
                              <label className="form-label">arXiv 链接</label>
                              <input
                                className="form-input"
                                value={paper.links.arxiv ?? ''}
                                onChange={(e) =>
                                  updatePaper(paper.id, {
                                    links: { ...paper.links, arxiv: e.target.value },
                                  })
                                }
                              />
                            </div>
                            <div className="form-field">
                              <label className="form-label">Project 主页链接</label>
                              <input
                                className="form-input"
                                value={paper.links.project ?? ''}
                                onChange={(e) =>
                                  updatePaper(paper.id, {
                                    links: { ...paper.links, project: e.target.value },
                                  })
                                }
                              />
                            </div>
                          </div>
                          <div className="form-field" style={{ marginBottom: 0 }}>
                            <label className="form-label">BibTeX（可选）</label>
                            <textarea
                              className="form-textarea mono"
                              rows={3}
                              value={paper.bibtex ?? ''}
                              onChange={(e) => updatePaper(paper.id, { bibtex: e.target.value })}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* EDUCATION */}
            {activeTab === 'education' && (
              <div>
                <div className="form-section-title">
                  <span>教育背景 ({data.education.length})</span>
                  <button type="button" className="btn sm primary" onClick={addEducation}>
                    <Plus size={13} /> 添加学历
                  </button>
                </div>
                {data.education.map((edu, idx) => {
                  const isOpen = expandedEduId === edu.id;
                  return (
                    <div key={edu.id} className="card-editor">
                      <div
                        className="card-editor-head"
                        onClick={() => setExpandedEduId(isOpen ? null : edu.id)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          <div style={{ minWidth: 0 }}>
                            <div className="card-editor-title">{edu.school}</div>
                            <div className="card-editor-sub">
                              {edu.startDate} – {edu.endDate} · {edu.degree}
                            </div>
                          </div>
                        </div>
                        <div className="card-editor-actions" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="icon-btn"
                            title="上移"
                            disabled={idx === 0}
                            onClick={() =>
                              onChange({ ...data, education: moveItem(data.education, idx, -1) })
                            }
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="下移"
                            disabled={idx === data.education.length - 1}
                            onClick={() =>
                              onChange({ ...data, education: moveItem(data.education, idx, 1) })
                            }
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="删除"
                            onClick={() =>
                              onChange({
                                ...data,
                                education: data.education.filter((e) => e.id !== edu.id),
                              })
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                      {isOpen && (
                        <div className="card-editor-body">
                          <div className="form-grid">
                            <div className="form-field">
                              <label className="form-label">学校名称</label>
                              <input
                                className="form-input"
                                value={edu.school}
                                onChange={(e) => updateEducation(edu.id, { school: e.target.value })}
                              />
                            </div>
                            <div className="form-field">
                              <label className="form-label">学校官网链接（可选）</label>
                              <input
                                className="form-input"
                                placeholder="https://..."
                                value={edu.url ?? ''}
                                onChange={(e) => updateEducation(edu.id, { url: e.target.value })}
                              />
                            </div>
                          </div>
                          <div className="form-field" style={{ marginBottom: 0 }}>
                            <label className="form-label">学位与学院</label>
                            <input
                              className="form-input"
                              value={edu.degree}
                              onChange={(e) => updateEducation(edu.id, { degree: e.target.value })}
                            />
                          </div>
                          <div className="form-field" style={{ marginBottom: 0 }}>
                            <label className="form-label">导师 / GPA 备注（支持加粗和导师链接）</label>
                            <RichTextarea
                              rows={2}
                              value={edu.advisor ?? ''}
                              onChange={(val) => updateEducation(edu.id, { advisor: val })}
                            />
                          </div>
                          <div className="form-grid">
                            <div className="form-field">
                              <label className="form-label">开始时间</label>
                              <input
                                className="form-input"
                                value={edu.startDate}
                                onChange={(e) =>
                                  updateEducation(edu.id, { startDate: e.target.value })
                                }
                              />
                            </div>
                            <div className="form-field">
                              <label className="form-label">结束时间</label>
                              <input
                                className="form-input"
                                value={edu.endDate}
                                onChange={(e) =>
                                  updateEducation(edu.id, { endDate: e.target.value })
                                }
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* INTERNSHIPS / PROJECTS */}
            {activeTab === 'internships' && (
              <div>
                <div className="form-section-title">
                  <span>实习与研究项目 ({data.internships.length})</span>
                  <button type="button" className="btn sm primary" onClick={addInternship}>
                    <Plus size={13} /> 添加条目
                  </button>
                </div>
                {data.internships.map((item, idx) => {
                  const isOpen = expandedInternId === item.id;
                  return (
                    <div key={item.id} className="card-editor">
                      <div
                        className="card-editor-head"
                        onClick={() => setExpandedInternId(isOpen ? null : item.id)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          <div style={{ minWidth: 0 }}>
                            <div className="card-editor-title">{item.company}</div>
                            <div className="card-editor-sub">
                              {item.startDate} – {item.endDate} · {item.role}
                            </div>
                          </div>
                        </div>
                        <div className="card-editor-actions" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="icon-btn"
                            title="上移"
                            disabled={idx === 0}
                            onClick={() =>
                              onChange({
                                ...data,
                                internships: moveItem(data.internships, idx, -1),
                              })
                            }
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="下移"
                            disabled={idx === data.internships.length - 1}
                            onClick={() =>
                              onChange({
                                ...data,
                                internships: moveItem(data.internships, idx, 1),
                              })
                            }
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="删除"
                            onClick={() =>
                              onChange({
                                ...data,
                                internships: data.internships.filter((i) => i.id !== item.id),
                              })
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                      {isOpen && (
                        <div className="card-editor-body">
                          <div className="form-grid">
                            <div className="form-field">
                              <label className="form-label">公司 / 项目名称</label>
                              <input
                                className="form-input"
                                value={item.company}
                                onChange={(e) =>
                                  updateInternship(item.id, { company: e.target.value })
                                }
                              />
                            </div>
                            <div className="form-field">
                              <label className="form-label">主页 / 代码链接（可选）</label>
                              <input
                                className="form-input"
                                placeholder="https://..."
                                value={item.url ?? ''}
                                onChange={(e) =>
                                  updateInternship(item.id, { url: e.target.value })
                                }
                              />
                            </div>
                          </div>
                          <div className="form-grid">
                            <div className="form-field">
                              <label className="form-label">岗位 / 角色</label>
                              <input
                                className="form-input"
                                value={item.role}
                                onChange={(e) =>
                                  updateInternship(item.id, { role: e.target.value })
                                }
                              />
                            </div>
                            <div className="form-field">
                              <label className="form-label">所属团队 / 方向（可选）</label>
                              <input
                                className="form-input"
                                value={item.team ?? ''}
                                onChange={(e) =>
                                  updateInternship(item.id, { team: e.target.value })
                                }
                              />
                            </div>
                          </div>
                          <div className="form-grid">
                            <div className="form-field">
                              <label className="form-label">开始时间</label>
                              <input
                                className="form-input"
                                value={item.startDate}
                                onChange={(e) =>
                                  updateInternship(item.id, { startDate: e.target.value })
                                }
                              />
                            </div>
                            <div className="form-field">
                              <label className="form-label">结束时间</label>
                              <input
                                className="form-input"
                                value={item.endDate}
                                onChange={(e) =>
                                  updateInternship(item.id, { endDate: e.target.value })
                                }
                              />
                            </div>
                          </div>
                          <div className="form-field" style={{ marginBottom: 0 }}>
                            <label className="form-label">工作要点（每行一条，支持加粗/斜体/链接）</label>
                            <RichTextarea
                              rows={4}
                              value={item.highlights.join('\n')}
                              onChange={(val) =>
                                updateInternship(item.id, { highlights: val.split('\n') })
                              }
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* HONORS */}
            {activeTab === 'honors' && (
              <div>
                <div className="form-section-title">
                  <span>荣誉奖项 ({data.honors.length})</span>
                  <button type="button" className="btn sm primary" onClick={addHonor}>
                    <Plus size={13} /> 添加荣誉
                  </button>
                </div>
                {data.honors.map((honor, idx) => {
                  const isOpen = expandedHonorId === honor.id;
                  return (
                    <div key={honor.id} className="card-editor">
                      <div
                        className="card-editor-head"
                        onClick={() => setExpandedHonorId(isOpen ? null : honor.id)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          <div style={{ minWidth: 0 }}>
                            <div className="card-editor-title">{honor.title}</div>
                            <div className="card-editor-sub">
                              {honor.date} · {honor.issuer}
                            </div>
                          </div>
                        </div>
                        <div className="card-editor-actions" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="icon-btn"
                            title="上移"
                            disabled={idx === 0}
                            onClick={() =>
                              onChange({ ...data, honors: moveItem(data.honors, idx, -1) })
                            }
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="下移"
                            disabled={idx === data.honors.length - 1}
                            onClick={() =>
                              onChange({ ...data, honors: moveItem(data.honors, idx, 1) })
                            }
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="删除"
                            onClick={() =>
                              onChange({
                                ...data,
                                honors: data.honors.filter((h) => h.id !== honor.id),
                              })
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                      {isOpen && (
                        <div className="card-editor-body">
                          <div className="form-field" style={{ marginBottom: 0 }}>
                            <label className="form-label">荣誉 / 奖项名称</label>
                            <input
                              className="form-input"
                              value={honor.title}
                              onChange={(e) => updateHonor(honor.id, { title: e.target.value })}
                            />
                          </div>
                          <div className="form-grid">
                            <div className="form-field">
                              <label className="form-label">颁发机构</label>
                              <input
                                className="form-input"
                                value={honor.issuer}
                                onChange={(e) => updateHonor(honor.id, { issuer: e.target.value })}
                              />
                            </div>
                            <div className="form-field">
                              <label className="form-label">获奖时间</label>
                              <input
                                className="form-input"
                                value={honor.date}
                                onChange={(e) => updateHonor(honor.id, { date: e.target.value })}
                              />
                            </div>
                          </div>
                          <div className="form-field" style={{ marginBottom: 0 }}>
                            <label className="form-label">补充说明（可选，支持加粗/链接）</label>
                            <RichTextarea
                              rows={2}
                              value={honor.description ?? ''}
                              onChange={(val) => updateHonor(honor.id, { description: val })}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* APPEARANCE & PUBLISH */}
            {activeTab === 'appearance' && (
              <div>
                <div className="form-section-title">页面布局</div>
                <div className="template-card-grid">
                  {TEMPLATE_OPTIONS.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      className={`template-choice-card ${(data.settings.template || 'sidebar') === tpl.id ? 'active' : ''}`}
                      onClick={() => updateSettings({ template: tpl.id })}
                    >
                      <div className="template-choice-name">{tpl.name}</div>
                      <div className="template-choice-desc">{tpl.desc}</div>
                    </button>
                  ))}
                </div>

                <div className="form-section-title">配色、字体与展示选项</div>
                <div className="form-field">
                  <label className="form-label">明暗主题</label>
                  <div className="swatch-row">
                    <button
                      type="button"
                      className={`swatch-btn ${data.settings.theme === 'light' ? 'active' : ''}`}
                      onClick={() => updateSettings({ theme: 'light' })}
                    >
                      纯白浅色 (Light)
                    </button>
                    <button
                      type="button"
                      className={`swatch-btn ${data.settings.theme === 'dark' ? 'active' : ''}`}
                      onClick={() => updateSettings({ theme: 'dark' })}
                    >
                      暗夜深色 (Dark)
                    </button>
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">主题强调色</label>
                  <div className="swatch-row">
                    {ACCENT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`swatch-btn ${data.settings.accent === opt.id ? 'active' : ''}`}
                        onClick={() => updateSettings({ accent: opt.id })}
                      >
                        <span className="swatch-dot" style={{ background: opt.color }} />
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">字体风格</label>
                  <div className="swatch-row">
                    {FONT_OPTIONS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`swatch-btn ${data.settings.fontStyle === f.id ? 'active' : ''}`}
                        onClick={() => updateSettings({ fontStyle: f.id })}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">论文列表默认展示</label>
                  <div className="swatch-row">
                    <button
                      type="button"
                      className={`swatch-btn ${(data.settings.defaultPaperFilter ?? 'all') === 'all' ? 'active' : ''}`}
                      onClick={() => updateSettings({ defaultPaperFilter: 'all' })}
                    >
                      默认展示全部论文
                    </button>
                    <button
                      type="button"
                      className={`swatch-btn ${data.settings.defaultPaperFilter === 'selected' ? 'active' : ''}`}
                      onClick={() => updateSettings({ defaultPaperFilter: 'selected' })}
                    >
                      默认仅展示精选 (Selected)
                    </button>
                  </div>
                </div>

                <div className="form-section-title">模块开关与上下排序</div>
                {data.settings.sectionOrder.map((secKey, idx) => (
                  <div
                    key={secKey}
                    className="card-editor"
                    style={{
                      padding: '10px 12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={data.settings.showSections[secKey]}
                        onChange={(e) =>
                          updateSettings({
                            showSections: {
                              ...data.settings.showSections,
                              [secKey]: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>{SECTION_LABELS[secKey]}</span>
                    </label>
                    <div className="card-editor-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        title="上移"
                        disabled={idx === 0}
                        onClick={() =>
                          updateSettings({
                            sectionOrder: moveItem(data.settings.sectionOrder, idx, -1),
                          })
                        }
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        title="下移"
                        disabled={idx === data.settings.sectionOrder.length - 1}
                        onClick={() =>
                          updateSettings({
                            sectionOrder: moveItem(data.settings.sectionOrder, idx, 1),
                          })
                        }
                      >
                        <ArrowDown size={13} />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="form-section-title">在线一键发布到 GitHub Pages</div>
                <div className="export-card">
                  <h4>仅本人可用（Token 仅存在你当前浏览器）</h4>
                  <p>
                    填入具备 <code>repo</code> 或 <code>Contents: Read and write</code> 权限的 GitHub Token，点击「发布到 GitHub」即可自动触发部署更新线上主页。
                  </p>
                  <div className="form-grid" style={{ marginBottom: 10 }}>
                    <div className="form-field">
                      <label className="form-label">GitHub 用户名</label>
                      <input
                        className="form-input"
                        value={ghConfig.owner}
                        onChange={(e) => updateGhConfig({ owner: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">仓库名</label>
                      <input
                        className="form-input"
                        value={ghConfig.repo}
                        onChange={(e) => updateGhConfig({ repo: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label">GitHub Personal Access Token</label>
                    <input
                      className="form-input"
                      type="password"
                      placeholder="github_pat_... 或 ghp_..."
                      value={ghConfig.token}
                      onChange={(e) => updateGhConfig({ token: e.target.value })}
                    />
                  </div>
                  <div className="export-actions">
                    <button type="button" className="btn" onClick={handleTestGitHub}>
                      测试 Token 连接
                    </button>
                    <button
                      type="button"
                      className="btn primary"
                      disabled={isPublishing}
                      onClick={handlePublishToGitHub}
                    >
                      <Send size={13} /> {isPublishing ? '发布中...' : '立即发布到 GitHub'}
                    </button>
                  </div>
                  {ghStatus && (
                    <p
                      style={{
                        marginTop: 10,
                        marginBottom: 0,
                        fontSize: 12,
                        color: 'var(--acad-accent)',
                      }}
                    >
                      {ghStatus}
                    </p>
                  )}
                </div>

                <div className="form-section-title">备份与离线导出</div>
                <div className="export-card">
                  <h4>导出单文件网页或 JSON 配置</h4>
                  <p>可随时导出备份，或将未发布的本地草稿恢复为线上已发布版本。</p>
                  <div className="export-actions">
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        exportStandaloneHtml(data);
                        showToast('已导出 index.html');
                      }}
                    >
                      <FileCode2 size={14} /> 导出 index.html
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        exportProfileJson(data);
                        showToast('已导出 profile.json');
                      }}
                    >
                      <Download size={14} /> 导出 JSON
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => jsonInputRef.current?.click()}
                    >
                      <Upload size={14} /> 导入 JSON
                    </button>
                    <input
                      ref={jsonInputRef}
                      type="file"
                      accept="application/json,.json"
                      style={{ display: 'none' }}
                      onChange={handleImportJson}
                    />
                    <button type="button" className="btn danger" onClick={handleReset}>
                      <RotateCcw size={14} /> 恢复线上版本
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {layoutMode === 'split' && (
          <section className="studio-preview-pane hide-on-narrow">
            <div className={`preview-frame ${viewport === 'mobile' ? 'mobile' : ''}`}>
              <HomepageView data={data} isEmbedded />
            </div>
          </section>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
