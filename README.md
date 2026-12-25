# Minimal Personal Homepage

一个参考 GitHub 经典学术/极简个人主页模板（如 al-folio、Jon Barron 等）设计的极简个人主页，内置**展示界面**与**分屏实时编辑界面**，支持论文、实习、荣誉管理及一键导出部署到 GitHub Pages。

## 功能特点

- **极简展示界面**：学术衬线（Newsreader）/ 现代无衬线（Inter）双字体切换，支持浅色纸感 / 深邃墨黑双主题与 4 种低饱和强调色。
- **论文模块 (Publications)**：支持 All / Selected 筛选、自动加粗本人作者名、Venue 与亮点标签（Oral / Spotlight）、摘要展开、BibTeX 一键复制。
- **实习模块 (Experience)**：清爽的双栏时间线布局，支持公司链接、团队、地点与多条工作亮点。
- **荣誉模块 (Honors & Awards)**：紧凑易扫读的奖项列表，支持颁发机构、时间与级别标签。
- **分屏编辑界面**：点击右上角「编辑」或按 `Cmd/Ctrl + E` 进入，左侧表单编辑（增删改、上下排序、本地上传头像），右侧实时桌面/手机预览，所有修改自动保存到浏览器本地。
- **打印 / 导出 PDF 简历**：点击右上角打印图标即可生成干净的简历排版。
- **一键部署到 GitHub Pages**：
  - **方式一（最简单）**：在编辑界面点击「导出单文件网页」，直接得到零依赖 `index.html`，上传到 `username.github.io` 仓库即可访问。
  - **方式二（源码部署）**：点击「导出 JSON」，替换 `src/data/profile.json` 后执行 `npm run build` 部署 `dist/`。

## 本地运行

```bash
npm install
npm run dev
```

构建生产版本：

```bash
npm run build
```
