import { ProfileData } from '../types';

const GH_CONFIG_KEY = 'minimal_homepage_gh_publish_v1';

export interface GitHubPublishConfig {
  owner: string;
  repo: string;
  branch: string;
  token: string;
}

export function loadGitHubConfig(): GitHubPublishConfig {
  const defaults: GitHubPublishConfig = {
    owner: 'BMRETURN',
    repo: 'BMRETURN.github.io',
    branch: 'main',
    token: '',
  };
  try {
    const raw = localStorage.getItem(GH_CONFIG_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...(JSON.parse(raw) as Partial<GitHubPublishConfig>) };
  } catch {
    return defaults;
  }
}

export function saveGitHubConfig(cfg: GitHubPublishConfig): void {
  try {
    localStorage.setItem(GH_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore
  }
}

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function publishProfileToGitHub(
  data: ProfileData,
  cfg: GitHubPublishConfig
): Promise<void> {
  const owner = cfg.owner.trim();
  const repo = cfg.repo.trim();
  const branch = cfg.branch.trim() || 'main';
  const token = cfg.token.trim();

  if (!owner || !repo || !token) {
    throw new Error('请先填写 GitHub 仓库信息和 Personal Access Token');
  }

  const filePath = 'src/data/profile.json';
  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${filePath}`;

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };

  let sha: string | undefined;
  const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
  if (getRes.ok) {
    const existing = (await getRes.json()) as { sha?: string };
    sha = existing.sha;
  } else if (getRes.status === 401 || getRes.status === 403) {
    throw new Error('GitHub Token 无效或权限不足，请检查是否勾选了 Contents: Read and write 权限');
  } else if (getRes.status !== 404) {
    throw new Error(`读取仓库文件失败 (${getRes.status})`);
  }

  const content = JSON.stringify(data, null, 2) + '\n';
  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: 'chore: update homepage profile via web editor',
      content: toBase64Utf8(content),
      branch,
      ...(sha ? { sha } : {}),
    }),
  });

  if (!putRes.ok) {
    const errText = await putRes.text().catch(() => '');
    throw new Error(`发布失败 (${putRes.status})${errText ? `: ${errText.slice(0, 120)}` : ''}`);
  }
}
