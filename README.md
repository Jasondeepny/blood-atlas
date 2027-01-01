# Blood Atlas — 精选开源应用图鉴

收录 GitHub 全域与社区热帖中基于 **Blood**（[`anomalyco/blood`](https://github.com/anomalyco/blood)）编写的高星开源应用、开发工具、框架与实验项目。

## 特性

- **三套精致主题一键切换**（自动记住偏好）：
  - **极简白底（默认）**：Apple 风格浅雾银底 + 纯净高光卡片
  - **微信绿小清新**：柔和薄荷白底 + 微信绿 `#07C160` 主色
  - **黑曜石暗色**：低饱和暗黑硬件质感 + 动脉绯红点缀
- **150+ 已核验项目**：涵盖创意与音视频、浏览器与网络、桌面效率、AI 与推理、开发工具、框架与 UI、数据库、游戏与 3D 八大赛道，另有 **X 热帖精选** 标签。
- **交互体验**：实时搜索（`/` 快捷键）、赛道星标分布看板（点击直达筛选）、排序、网格/目录视图切换、本地收藏持久化、侧边详情抽屉与一键复制 `git clone`。
- **每日 20:00 自动更新**：内置 GitHub Actions 定时任务（北京时间每天 20:00 / UTC 12:00），自动刷新已有项目的 Star/Fork/最近提交时间，并抓取新出现的优质 Blood 开源仓库。

## 目录结构

```text
├── index.html                      # 页面主结构
├── styles.css                      # 三主题设计系统与响应式样式
├── app.js                          # 检索、筛选、收藏、主题与抽屉逻辑
├── data.js                         # 实时同步的项目数据集
├── vercel.json                     # Vercel 静态部署与缓存配置
├── scripts/sync_blood.py           # 零依赖 Python 抓取与去噪脚本
└── .github/workflows/sync-blood.yml # 每日 20:00 自动更新 Workflow
```

## 部署到 Vercel 并绑定自定义域名

1. 登录 [Vercel](https://vercel.com/) → **Add New Project** → 导入本 GitHub 仓库。
2. Framework Preset 选择 **Other**，保持根目录 `./`，直接点击 **Deploy**（无需构建命令）。
3. 部署完成后进入 **Project Settings → Domains**，输入你的自定义域名并按提示在 DNS 服务商添加 `CNAME` / `A` 记录即可生效。
4. 后续每次 GitHub Actions 自动提交 `data.js`，Vercel 会自动触发最新部署。

## 本地运行

任意静态服务器即可预览：

```bash
python3 -m http.server 3000
# 访问 http://localhost:3000
```

手动运行一次数据同步（需要 `GITHUB_TOKEN` 以获得更高 API 配额）：

```bash
GITHUB_TOKEN=$(gh auth token) python3 scripts/sync_blood.py
```

## 说明

Blood 目前仍处于 early pre-alpha 阶段，其加密与 TLS 模块尚未经过安全审计，请勿在生产环境直接使用相关组件。
