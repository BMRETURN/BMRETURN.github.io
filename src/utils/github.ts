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

function buildHeaders(token: string): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

export async function testGitHubConnection(cfg: GitHubPublishConfig): Promise<string> {
  const owner = cfg.owner.trim();
  const repo = cfg.repo.trim();
  const token = cfg.token.trim();
  if (!owner || !repo || !token) {
    throw new Error('请先填写用户名、仓库名和 Token');
  }

  let res: Response;
  try {
    res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      { headers: buildHeaders(token), cache: 'no-store' }
    );
  } catch {
    throw new Error('无法连接 api.github.com，请检查网络/代理设置');
  }

  if (res.status === 401) {
    throw new Error('Token 无效或已过期 (401)');
  }
  if (res.status === 404) {
    throw new Error(`找不到仓库 ${owner}/${repo} 或 Token 无访问权限 (404)`);
  }
  if (!res.ok) {
    throw new Error(`连接失败 (HTTP ${res.status})`);
  }

  const info = (await res.json()) as { permissions?: { push?: boolean } };
  if (info.permissions && !info.permissions.push) {
    throw new Error('该 Token 只有只读权限，缺少 repo / Contents 写入权限');
  }
  return `连接成功！已获得 ${owner}/${repo} 写入权限`;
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
  const headers = buildHeaders(token);

  let sha: string | undefined;
  let getRes: Response;
  try {
    getRes = await fetch(
      `${apiUrl}?ref=${encodeURIComponent(branch)}&_t=${Date.now()}`,
      { headers, cache: 'no-store' }
    );
  } catch {
    throw new Error('网络请求失败：浏览器无法访问 api.github.com，请确认代理已开启');
  }

  if (getRes.ok) {
    const existing = (await getRes.json()) as { sha?: string };
    sha = existing.sha;
  } else if (getRes.status === 401) {
    throw new Error('Token 无效或已过期 (401)，请重新生成 Token');
  } else if (getRes.status === 403) {
    throw new Error('权限不足 (403)：Classic Token 需勾选 repo，Fine-grained 需勾选 Contents: Read and write');
  } else if (getRes.status !== 404) {
    throw new Error(`读取仓库文件失败 (HTTP ${getRes.status})`);
  }

  const content = JSON.stringify(data, null, 2) + '\n';
  let putRes: Response;
  try {
    putRes = await fetch(apiUrl, {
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
  } catch {
    throw new Error('提交失败：网络中断或无法连接 api.github.com');
  }

  if (!putRes.ok) {
    const errJson = (await putRes.json().catch(() => null)) as { message?: string } | null;
    const detail = errJson?.message ? ` (${errJson.message})` : '';
    if (putRes.status === 409) {
      throw new Error(`仓库文件刚被更新导致版本冲突 (409)，请再点一次发布即可${detail}`);
    }
    throw new Error(`发布失败 HTTP ${putRes.status}${detail}`);
  }
}
