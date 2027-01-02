(function () {
  const META = window.BLOOD_META;
  const PROJECTS = window.BLOOD_PROJECTS;
  const THEME_KEY = 'blood_atlas_theme_v2';
  const LANG_KEY = 'blood_atlas_lang_v2';

  const I18N = {
    zh: {
      docTitle: 'Blood Atlas — Blood 开源应用图鉴',
      navFeatured: '精选',
      navPulse: '生态',
      navDirectory: '图鉴',
      cmdPlaceholder: '快速检索…',
      cmdInputPlaceholder: '搜索任意 Blood 应用、作者或指令（Esc 关闭）…',
      searchPlaceholder: '搜索项目名、作者、平台或能力（DOOM、Metal、Wasm、MCP、Grafana…）',
      heroTitleHtml: '用 <em>Blood</em> 写出的开源杰作',
      heroLeadHtml: (total, count) =>
        `自 2026 年底开源以来，公开仓库已突破 <strong>${total}</strong>。从 34 KB WASM 版 DOOM 到无 Chromium 浏览器、1.2 MB 远程桌面与 11 MB Grafana——收录 <strong>${count} 个已核验的真实仓库</strong>，每 2 小时自动同步最新热门。`,
      snapshotLabel: (d) => `GITHUB × X 生态图鉴 · ${d} 快照`,
      kpiCurated: '已核验项目',
      kpiStars: '精选累计 Stars',
      kpiCore: '核心语言 Stars',
      kpiActive: '近 7 天活跃',
      heroCta: (n) => `探索 ${n} 项`,
      featuredTitle: '精选代表作',
      spotlightSub: (n) => `${n} 款最具代表性的 Blood 开源作品，左右滑动浏览`,
      pulseTitle: '赛道星标分布',
      pulseDesc: '点击右侧任意赛道，直接筛选下方对应项目。数据每 2 小时自动同步 X 热门与 GitHub 最新 Star。',
      legendHot: '近 7 天活跃',
      legendWarm: '近期更新',
      legendCool: '稳定留档',
      dirTitle: '全域应用图鉴',
      submitApp: '提交项目',
      cmdSubmitTitle: '提交你的 Blood 开源项目',
      cmdSubmitSub: '站内直接提交，实时校验，审核通过后自动上线',
      submitModalTitle: '提交 Blood 开源项目',
      submitModalSub: '无需跳转 GitHub · 自动验真与分类 · 审核通过即上线',
      submitRepoLbl: 'GitHub 仓库地址',
      submitRepoHint: '分类、简介与星标由后台自动从 GitHub 识别，无需手动填写。',
      submitCancel: '取消',
      submitSend: '提交审核',
      submitSending: '校验并提交中…',
      submitErrUrl: '请输入有效的公开 GitHub 仓库地址（如 https://github.com/owner/repo）',
      submitErrNet: '网络请求失败，请稍后重试。',
      submitOkLive: (fn, stars, cat, num) => `已提交 ${fn}（★ ${stars} · 自动归类：${cat}）进入审核队列${num ? `（#${num}）` : ''}，审核通过后自动展示！`,
      submitOkDry: (fn, stars, cat) => `本地试运行校验通过：${fn}（★ ${stars} · 自动归类：${cat}）已通过 Blood 验真与去重检查（预览模式未建远端 Issue）。`,
      sortStars: '推荐（官方优先 + Star）',
      sortPushed: '最近活跃',
      sortName: '名称 A–Z',
      onlyFavChip: '仅看收藏 ×',
      resetBtn: '重置',
      resetAllBtn: '重置全部筛选',
      backTopLabel: '回到顶部',
      footerNote: 'Blood 目前处于 early pre-alpha，请勿将未审计加密/TLS 用于生产环境。',
      drawerUpdated: '最近提交',
      drawerCloneLbl: '快速克隆',
      drawerBadgeLbl: 'README 徽章',
      copyBtn: '复制',
      copiedBtn: '已复制',
      copyFailBtn: '请手动复制',
      drawerGithub: '前往 GitHub 仓库',
      drawerHomepage: '项目主页 ↗',
      favAdd: '加入收藏',
      favRemove: '已收藏（点击取消）',
      detailsBtn: '详情 →',
      resultsFav: (n) => `收藏 · ${n} 项`,
      resultsAll: (shown, total) => `显示 ${shown} / ${total}`,
      resultsPaged: (from, to, matched, total) =>
        matched === total ? `第 ${from}–${to} 项 · 共 ${total} 项` : `第 ${from}–${to} 项 · 命中 ${matched} / ${total}`,
      pagePrev: '上一页',
      pageNext: '下一页',
      pageAria: '分页导航',
      pageGoto: (n) => `第 ${n} 页`,
      pageMeta: (cur, total) => `${cur} / ${total} 页`,
      emptyFavTitle: '你还没有收藏任何项目',
      emptyFavDesc: '点击任意项目卡片右上角的书签图标，把喜欢的仓库收进这里。',
      emptySearchTitle: '当前筛选下没有匹配项目',
      emptySearchDesc: '换个关键词，或者回到「全部精选」继续逛。',
      cmdNoMatch: (q) => `没有匹配「${q}」的项目`,
      actHot: '活跃',
      actWarm: '近期',
      actCool: '留档',
      badgeOfficial: '官方',
      badgeX: 'X 热帖',
      badgeHot: '热门',
      langSwitchTitle: 'Switch to English',
      langSwitchSub: '切换全站界面与项目介绍为英文',
      themeActions: [
        { id: 'apple', title: '切换主题 · 极简白底', sub: '清爽纯净的浅色风格' },
        { id: 'wechat', title: '切换主题 · 微信绿', sub: '柔和通透的小清新风格' },
        { id: 'obsidian', title: '切换主题 · 暗黑模式', sub: '深邃低饱和暗色风格' },
      ],
      catLabels: {
        all: '全部精选',
        creative: '创意与音视频',
        browser: '浏览器与网络',
        desktop: '桌面效率',
        ai: 'AI 与推理',
        devtools: '开发与系统工具',
        frameworks: '框架与 UI',
        database: '数据库与存储',
        games: '游戏与 3D',
        __x__: 'X 热帖精选',
      },
      showcase: {
        'anomalyco--bloodshot': '官方 · 代码电影',
        'context-dot-dev--blood-browser': '26 MB · 无 Chromium',
        'r44vc0rp--bloom': 'X 热帖 · 极限体积',
        'dafenxz0--blooddesk': '1.2 MB · 远程桌面',
        'heman10x-ngu--llama.blood': '685 KB · Metal/CUDA',
      },
      doomSub: '完整 DOOM · WASM',
    },
    en: {
      docTitle: 'Blood Atlas — Curated Blood Open-Source Apps',
      navFeatured: 'Featured',
      navPulse: 'Pulse',
      navDirectory: 'Directory',
      cmdPlaceholder: 'Search…',
      cmdInputPlaceholder: 'Search Blood apps, authors, or commands (Esc to close)…',
      searchPlaceholder: 'Search apps, owners, platforms or capabilities (DOOM, Metal, Wasm, MCP, Grafana…)',
      heroTitleHtml: 'Open-Source Gems Built in <em>Blood</em>',
      heroLeadHtml: (total, count) =>
        `Over <strong>${total}</strong> public repositories since late 2026. From a 34 KB WASM DOOM port to a zero-Chromium browser, 1.2 MB remote desktop, and 11 MB Grafana — <strong>${count} verified repos</strong>, auto-synced every 2 hours.`,
      snapshotLabel: (d) => `GITHUB × X DIRECTORY · ${d} SNAPSHOT`,
      kpiCurated: 'Curated Apps',
      kpiStars: 'Curated Stars',
      kpiCore: 'Core Lang Stars',
      kpiActive: 'Active (7d)',
      heroCta: (n) => `Browse ${n} Apps`,
      featuredTitle: 'Featured Standouts',
      spotlightSub: (n) => `${n} standout Blood open-source builds — scroll horizontally to explore`,
      pulseTitle: 'Stars by Category',
      pulseDesc: 'Click any category bar to jump straight to those projects. X viral picks and GitHub stars sync automatically every 2 hours.',
      legendHot: 'Active (7d)',
      legendWarm: 'Recent',
      legendCool: 'Stable',
      dirTitle: 'Full App Directory',
      submitApp: 'Submit App',
      cmdSubmitTitle: 'Submit your Blood open-source app',
      cmdSubmitSub: 'Submit right here — instant verification, auto-published on approval',
      submitModalTitle: 'Submit a Blood App',
      submitModalSub: 'No GitHub login needed · Auto-verified & categorized · Published on approval',
      submitRepoLbl: 'GitHub Repository URL',
      submitRepoHint: 'Category, description, and stars are detected automatically from GitHub.',
      submitCancel: 'Cancel',
      submitSend: 'Submit for Review',
      submitSending: 'Verifying & Submitting…',
      submitErrUrl: 'Please enter a valid public GitHub repository URL (e.g. https://github.com/owner/repo).',
      submitErrNet: 'Network error. Please try again in a moment.',
      submitOkLive: (fn, stars, cat, num) => `Submitted ${fn} (★ ${stars} · ${cat}) to the review queue${num ? ` (#${num})` : ''}. It will appear automatically once approved!`,
      submitOkDry: (fn, stars, cat) => `Local dry-run verified: ${fn} (★ ${stars} · ${cat}) passed Blood verification & dedupe checks (preview mode — no remote Issue created).`,
      sortStars: 'Featured (Official + Stars)',
      sortPushed: 'Recently Updated',
      sortName: 'Name A–Z',
      onlyFavChip: 'Bookmarks ×',
      resetBtn: 'Reset',
      resetAllBtn: 'Reset All Filters',
      backTopLabel: 'Back to top',
      footerNote: 'Blood is early pre-alpha. Do not use unaudited cryptography or TLS in production.',
      drawerUpdated: 'Last Push',
      drawerCloneLbl: 'Quick Clone',
      drawerBadgeLbl: 'README Badge',
      copyBtn: 'Copy',
      copiedBtn: 'Copied',
      copyFailBtn: 'Copy manually',
      drawerGithub: 'Open on GitHub',
      drawerHomepage: 'Homepage ↗',
      favAdd: 'Bookmark',
      favRemove: 'Bookmarked (remove)',
      detailsBtn: 'Details →',
      resultsFav: (n) => `Bookmarks · ${n}`,
      resultsAll: (shown, total) => `Showing ${shown} / ${total}`,
      resultsPaged: (from, to, matched, total) =>
        matched === total ? `Showing ${from}–${to} of ${total}` : `${from}–${to} of ${matched} (${total} total)`,
      pagePrev: 'Prev',
      pageNext: 'Next',
      pageAria: 'Pagination',
      pageGoto: (n) => `Page ${n}`,
      pageMeta: (cur, total) => `Page ${cur} / ${total}`,
      emptyFavTitle: 'No bookmarks yet',
      emptyFavDesc: 'Tap the bookmark icon on any project card to save it here.',
      emptySearchTitle: 'No matching projects',
      emptySearchDesc: 'Try a different keyword or reset filters to browse all curated apps.',
      cmdNoMatch: (q) => `No projects matching "${q}"`,
      actHot: 'Active',
      actWarm: 'Recent',
      actCool: 'Stable',
      badgeOfficial: 'Official',
      badgeX: 'X Viral',
      badgeHot: 'Trending',
      langSwitchTitle: '切换到中文界面',
      langSwitchSub: 'Switch UI and project descriptions back to Chinese',
      themeActions: [
        { id: 'apple', title: 'Theme · Minimal Light', sub: 'Clean Apple-inspired light surface' },
        { id: 'wechat', title: 'Theme · Mint Green', sub: 'Fresh green accent light surface' },
        { id: 'obsidian', title: 'Theme · Obsidian Dark', sub: 'Deep dark surface with crimson accent' },
      ],
      catLabels: {
        all: 'All Curated',
        creative: 'Creative & Media',
        browser: 'Browser & Net',
        desktop: 'Desktop Apps',
        ai: 'AI & Inference',
        devtools: 'DevTools & Sys',
        frameworks: 'Frameworks & UI',
        database: 'Database & Data',
        games: 'Games & 3D',
        __x__: 'X Viral Picks',
      },
      showcase: {
        'anomalyco--bloodshot': 'Official · Film Studio',
        'context-dot-dev--blood-browser': '26 MB · Zero Chromium',
        'r44vc0rp--bloom': 'X Viral · 34 KB Engine',
        'dafenxz0--blooddesk': '1.2 MB · Remote Desktop',
        'heman10x-ngu--llama.blood': '685 KB · Metal / CUDA',
      },
      doomSub: 'Full DOOM · WASM',
    },
  };

  function detectInitialLang() {
    const param = new URLSearchParams(location.search).get('lang');
    if (param === 'en' || param === 'zh') return param;
    const attr = document.documentElement.getAttribute('data-lang');
    if (attr === 'en' || attr === 'zh') return attr;
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'en' || saved === 'zh') return saved;
    } catch {
      // ignore
    }
    return 'en';
  }

  let currentLang = detectInitialLang();
  const T = () => I18N[currentLang];

  // Theme switcher works even if data.js fails (default: obsidian)
  const themeBtns = document.querySelectorAll('[data-set-theme]');
  function applyTheme(theme) {
    const valid = ['apple', 'wechat', 'obsidian'].includes(theme) ? theme : 'obsidian';
    document.documentElement.setAttribute('data-theme', valid);
    themeBtns.forEach((btn) => {
      const active = btn.dataset.setTheme === valid;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    try {
      localStorage.setItem(THEME_KEY, valid);
    } catch {
      // ignore storage errors
    }
  }
  themeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyTheme(btn.dataset.setTheme);
      btn.blur();
    });
  });
  applyTheme(document.documentElement.getAttribute('data-theme') || 'obsidian');

  // Guard against missing/corrupt data.js
  if (!META || !Array.isArray(META.categories) || !Array.isArray(PROJECTS)) {
    const emptyEl = document.getElementById('empty-state');
    const emptyTitle = document.getElementById('empty-title');
    const emptyDesc = document.getElementById('empty-desc');
    const emptyBtn = document.getElementById('empty-reset');
    if (emptyEl && emptyTitle && emptyDesc && emptyBtn) {
      emptyTitle.textContent = currentLang === 'en' ? 'Failed to load project data' : '项目数据加载失败';
      emptyDesc.textContent = currentLang === 'en' ? 'Could not read data.js. Please retry.' : '未能读取 data.js，请检查网络或点击下方按钮重试。';
      emptyBtn.textContent = currentLang === 'en' ? 'Reload' : '重新加载';
      emptyBtn.addEventListener('click', () => location.reload());
      emptyEl.hidden = false;
    }
    return;
  }

  document.documentElement.classList.add('js-reveal');

  function safeHttpUrl(url) {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed) return '';
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
    } catch {
      return '';
    }
  }

  function avatarUrl(raw, size) {
    const valid = safeHttpUrl(raw);
    if (!valid) return '';
    try {
      const u = new URL(valid);
      u.searchParams.set('s', String(size));
      return u.href;
    } catch {
      return valid;
    }
  }

  const categories = [...META.categories, { id: '__x__', label: 'X 热帖精选' }];
  const snapDate = new Date((META.snapshotDate || '2027-01-02') + 'T00:00:00Z');

  function getActivityTier(pushedAt) {
    if (!pushedAt) return 'cool';
    const d = new Date(pushedAt + 'T00:00:00Z');
    const days = Math.max(0, Math.round((snapDate - d) / 86400000));
    if (days <= 7) return 'hot';
    if (days <= 21) return 'warm';
    return 'cool';
  }

  function activityLabel(p) {
    const tr = T();
    if (p._actTier === 'hot') return tr.actHot;
    if (p._actTier === 'warm') return tr.actWarm;
    return p.pushedAt ? p.pushedAt.slice(5) : tr.actCool;
  }

  const CAP_PATTERNS = [
    ['Wasm', /\b(wasm|webassembly)\b/i],
    ['Metal', /\b(metal|apple silicon)\b/i],
    ['CUDA', /\bcuda\b/i],
    ['MCP', /\bmcp\b/i],
    ['WebGPU', /\b(webgpu|wgpu)\b/i],
    ['Native', /\b(native|原生)\b/i],
  ];

  // Precompute search index, activity tier & runtime capability badges once
  for (const p of PROJECTS) {
    const text = [
      p.zhTitle, p.name, p.fullName, p.owner, p.zhDesc, p.enDesc, p.highlight, p.badge,
      I18N.zh.catLabels[p.category] || '', I18N.en.catLabels[p.category] || '',
      ...(p.topics || []),
    ].join(' ');
    p._search = text.toLowerCase();
    p._actTier = getActivityTier(p.pushedAt);
    p._caps = [];
    for (const [label, re] of CAP_PATTERNS) {
      if (re.test(text)) p._caps.push(label);
      if (p._caps.length === 2) break;
    }
  }

  const SHOWCASE_SPECS = [
    {
      id: 'anomalyco--bloodshot',
      num: '01',
      art: () => `
        <div class="vignette v-timeline" aria-hidden="true">
          <div class="v-lane"><span class="v-clip a">SCENE_01 · PathTrace</span><span class="v-clip b">TITLE</span></div>
          <div class="v-lane"><span class="v-clip c">DOLLY · Physics</span><span class="v-clip d"></span></div>
        </div>
      `,
    },
    {
      id: 'context-dot-dev--blood-browser',
      num: '02',
      art: () => `
        <div class="vignette v-term" aria-hidden="true">
          <div><span class="prompt">$</span> blood-browser open hn.com</div>
          <div class="ok">✓ DOM parsed 11ms · 0 Chromium</div>
          <div class="ok">✓ MCP + Playwright ready</div>
        </div>
      `,
    },
    {
      id: 'r44vc0rp--bloom',
      num: '03',
      art: () => `
        <div class="vignette v-doom" aria-hidden="true">
          <div class="v-pixels">
            <i class="on"></i><i class="on"></i><i class="mid"></i><i></i><i class="on"></i><i class="on"></i>
            <i class="on"></i><i class="mid"></i><i class="on"></i><i class="on"></i><i class="mid"></i><i class="on"></i>
            <i class="mid"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="mid"></i>
          </div>
          <div class="v-stat-r"><strong>34<span>KB</span></strong><small>${esc(T().doomSub)}</small></div>
        </div>
      `,
    },
    {
      id: 'dafenxz0--blooddesk',
      num: '04',
      art: () => `
        <div class="vignette" aria-hidden="true">
          <div class="v-wave-head"><span>64×64 Dirty-Tile</span><b>60 FPS · 5.4 MiB</b></div>
          <div class="v-bars">
            <i style="height:44%"></i><i style="height:68%"></i><i style="height:52%"></i>
            <i style="height:82%"></i><i style="height:60%"></i><i style="height:92%"></i>
            <i style="height:74%"></i><i style="height:86%"></i><i style="height:64%"></i><i style="height:78%"></i>
          </div>
        </div>
      `,
    },
    {
      id: 'heman10x-ngu--llama.blood',
      num: '05',
      art: () => `
        <div class="vignette v-cmp" aria-hidden="true">
          <div class="v-cmp-row"><span>Blood</span><span class="v-cmp-track"><i class="v-cmp-fill blood" style="width:94%"></i></span><b>3.92×</b></div>
          <div class="v-cmp-row"><span>Baseline</span><span class="v-cmp-track"><i class="v-cmp-fill base" style="width:28%"></i></span><span>1.0×</span></div>
        </div>
      `,
    },
  ];

  const PAGE_SIZE = 24;

  const state = {
    category: 'all',
    query: '',
    sort: 'stars',
    view: 'grid',
    page: 1,
    activeProject: null,
  };

  const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');
  const fmtShort = (n) => (n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n));
  const esc = (str) => String(str || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));

  const projTitle = (p) => (currentLang === 'en' ? (p.name || p.zhTitle) : p.zhTitle);
  const projDesc = (p) => (currentLang === 'en' ? (p.enDesc || p.zhDesc) : p.zhDesc);
  const catLabel = (id) => (T().catLabels[id] || id);

  // DOM refs
  const elLangToggle = document.getElementById('lang-toggle');
  const elHeroSnapshot = document.getElementById('hero-snapshot');
  const elHeroTitle = document.getElementById('hero-title');
  const elHeroLead = document.getElementById('hero-lead');
  const elHeroCoreStars = document.getElementById('hero-core-stars');
  const elHeroCtaLabel = document.getElementById('hero-cta-label');
  const elStatCount = document.getElementById('stat-count');
  const elStatStars = document.getElementById('stat-stars');
  const elStatCore = document.getElementById('stat-core');
  const elStatActive = document.getElementById('stat-active');
  const elDirEyebrow = document.getElementById('dir-eyebrow');
  const elSpotlightSub = document.getElementById('spotlight-sub');
  const elShowcaseRail = document.getElementById('showcase-rail');
  const elRailPrev = document.getElementById('rail-prev');
  const elRailNext = document.getElementById('rail-next');
  const elPulseBars = document.getElementById('pulse-bars');
  const elCategoryTabs = document.getElementById('category-tabs');
  const elSearchInput = document.getElementById('search-input');
  const elSortSelect = document.getElementById('sort-select');
  const elCatalog = document.getElementById('catalog');
  const elPagination = document.getElementById('pagination');
  const elResultsSummary = document.getElementById('results-summary');
  const elResetBtn = document.getElementById('reset-filters');
  const elEmpty = document.getElementById('empty-state');
  const elEmptyTitle = document.getElementById('empty-title');
  const elEmptyDesc = document.getElementById('empty-desc');
  const elEmptyReset = document.getElementById('empty-reset');
  const elBackTop = document.getElementById('back-top');
  const elViewBtns = document.querySelectorAll('.view-btn');

  // Command palette refs
  const elCmdTrigger = document.getElementById('cmd-trigger');
  const elCmdBackdrop = document.getElementById('cmd-backdrop');
  const elCmdDialog = document.getElementById('cmd-dialog');
  const elCmdInput = document.getElementById('cmd-input');
  const elCmdResults = document.getElementById('cmd-results');

  // In-page submit modal refs
  const elSubmitBtn = document.getElementById('submit-app-btn');
  const elSubmitBackdrop = document.getElementById('submit-backdrop');
  const elSubmitDialog = document.getElementById('submit-dialog');
  const elSubmitClose = document.getElementById('submit-close');
  const elSubmitCancel = document.getElementById('submit-cancel');
  const elSubmitForm = document.getElementById('submit-form');
  const elSubmitRepo = document.getElementById('submit-repo-url');
  const elSubmitHp = document.getElementById('submit-honeypot');
  const elSubmitFeedback = document.getElementById('submit-feedback');
  const elSubmitGo = document.getElementById('submit-submit');
  const elSubmitGoLbl = document.getElementById('submit-submit-label');

  // Drawer refs
  const elBackdrop = document.getElementById('drawer-backdrop');
  const elDrawer = document.getElementById('detail-drawer');
  const elDrawerClose = document.getElementById('drawer-close');
  const elDrawerBadges = document.getElementById('drawer-badges');
  const elDrawerAvatar = document.getElementById('drawer-avatar');
  const elDrawerRepo = document.getElementById('drawer-repo');
  const elDrawerTitle = document.getElementById('drawer-title');
  const elDrawerZh = document.getElementById('drawer-zh-desc');
  const elDrawerEn = document.getElementById('drawer-en-desc');
  const elDrawerStars = document.getElementById('drawer-stars');
  const elDrawerForks = document.getElementById('drawer-forks');
  const elDrawerLicense = document.getElementById('drawer-license');
  const elDrawerPushed = document.getElementById('drawer-pushed');
  const elDrawerTopics = document.getElementById('drawer-topics');
  const elDrawerClone = document.getElementById('drawer-clone');
  const elCopyClone = document.getElementById('copy-clone');
  const elDrawerBadgeMd = document.getElementById('drawer-badge-md');
  const elCopyBadge = document.getElementById('copy-badge');
  const elDrawerGithub = document.getElementById('drawer-github');
  const elDrawerHomepage = document.getElementById('drawer-homepage');

  const islandWrap = document.querySelector('.island-wrap');
  const directorySection = document.getElementById('directory');
  let navHiddenBeforeDrawer = false;
  let suppressNavHideUntil = 0;
  let lastFocusedEl = null;
  let copyTimer = 0;
  let badgeCopyTimer = 0;

  const totalStars = PROJECTS.reduce((acc, p) => acc + p.stars, 0);
  const activeCount = PROJECTS.filter((p) => p._actTier === 'hot').length;
  const coreStars = META.coreRepo ? META.coreRepo.stars : 0;
  const snapLabel = (META.snapshotDate || '').replace(/-/g, '.');

  function applyStaticCopy() {
    const tr = T();
    document.documentElement.setAttribute('data-lang', currentLang);
    document.documentElement.lang = currentLang === 'en' ? 'en' : 'zh-CN';
    document.title = tr.docTitle;
    if (elLangToggle) elLangToggle.textContent = currentLang === 'en' ? 'ZH' : 'EN';

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (typeof tr[key] === 'string') el.textContent = tr[key];
    });

    if (elHeroTitle) elHeroTitle.innerHTML = tr.heroTitleHtml;
    if (elHeroLead) elHeroLead.innerHTML = tr.heroLeadHtml(esc(META.totalMatchedRepos || '6,000+'), fmtNum(PROJECTS.length));
    if (elHeroSnapshot && snapLabel) elHeroSnapshot.textContent = tr.snapshotLabel(snapLabel);
    if (elHeroCoreStars) elHeroCoreStars.textContent = `★ ${fmtNum(coreStars)}`;
    if (elHeroCtaLabel) elHeroCtaLabel.textContent = tr.heroCta(fmtNum(PROJECTS.length));
    if (elStatCount) elStatCount.textContent = fmtNum(PROJECTS.length);
    if (elStatStars) elStatStars.textContent = fmtNum(totalStars);
    if (elStatCore) elStatCore.textContent = fmtNum(coreStars);
    if (elStatActive) elStatActive.textContent = fmtNum(activeCount);
    if (elDirEyebrow) elDirEyebrow.textContent = `FULL ARCHIVE · ${fmtNum(PROJECTS.length)} REPOS`;
    if (elSpotlightSub) elSpotlightSub.textContent = tr.spotlightSub(SHOWCASE_SPECS.length);
    if (elSearchInput) elSearchInput.placeholder = tr.searchPlaceholder;
    if (elCmdInput) elCmdInput.placeholder = tr.cmdInputPlaceholder;
    if (elBackTop) {
      elBackTop.title = tr.backTopLabel;
      elBackTop.setAttribute('aria-label', tr.backTopLabel);
    }
  }

  function renderShowcaseRail() {
    const tr = T();
    elShowcaseRail.innerHTML = SHOWCASE_SPECS.map((spec) => {
      const p = PROJECTS.find((item) => item.id === spec.id);
      if (!p) return '';
      return `
        <button type="button" class="rail-card glass-pane" data-open-id="${esc(p.id)}">
          <div>
            <div class="rail-head">
              <span class="rail-num">${esc(spec.num)}</span>
              <span class="rail-badge">${esc(tr.showcase[spec.id] || '')}</span>
            </div>
            <h3 class="rail-title">${esc(projTitle(p))}</h3>
            <p class="rail-desc">${esc(projDesc(p))}</p>
          </div>
          ${spec.art()}
          <div class="rail-foot">
            <span class="mono-num">${esc(p.fullName)}</span>
            <span class="rail-stars mono-num">★ ${fmtNum(p.stars)}</span>
          </div>
        </button>
      `;
    }).join('');
  }

  function renderPulseBars() {
    const sums = {};
    for (const p of PROJECTS) sums[p.category] = (sums[p.category] || 0) + p.stars;
    const items = META.categories
      .filter((c) => c.id !== 'all')
      .map((c) => ({ ...c, stars: sums[c.id] || 0 }))
      .sort((a, b) => b.stars - a.stars);
    const maxStars = Math.max(...items.map((i) => i.stars), 1);

    elPulseBars.innerHTML = items.map((item) => {
      const ratio = Math.max(0.06, item.stars / maxStars);
      return `
        <button type="button" class="bar-row" data-jump-cat="${esc(item.id)}">
          <span class="bar-label">${esc(catLabel(item.id))}</span>
          <span class="bar-track"><span class="bar-fill" style="width:${(ratio * 100).toFixed(1)}%"></span></span>
          <span class="bar-num mono-num">★ ${fmtShort(item.stars)}</span>
        </button>
      `;
    }).join('');
  }

  function renderCategories() {
    const counts = { all: PROJECTS.length, __x__: 0 };
    for (const p of PROJECTS) {
      counts[p.category] = (counts[p.category] || 0) + 1;
      if (p.badge === '热帖') counts.__x__ += 1;
    }

    elCategoryTabs.innerHTML = categories.map((c) => `
      <button
        type="button"
        role="tab"
        aria-selected="${state.category === c.id}"
        class="cat-tab ${c.id === '__x__' ? 'is-x-tab' : ''} ${state.category === c.id ? 'active' : ''}"
        data-cat="${esc(c.id)}"
      >
        <span>${esc(catLabel(c.id))}</span>
        <span class="cat-count">${counts[c.id] || 0}</span>
      </button>
    `).join('');
  }

  function updateCategoryActive() {
    elCategoryTabs.querySelectorAll('[data-cat]').forEach((btn) => {
      const active = btn.dataset.cat === state.category;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  function getFiltered() {
    const q = state.query.trim().toLowerCase();
    const list = PROJECTS.filter((p) => {
      if (state.category === '__x__' && p.badge !== '热帖') return false;
      if (state.category !== 'all' && state.category !== '__x__' && p.category !== state.category) return false;
      return !q || p._search.includes(q);
    });

    const isOfficial = (p) => p.badge === '官方' || (p.owner || '').toLowerCase() === 'anomalyco';
    if (state.sort === 'stars') {
      list.sort((a, b) => (Number(isOfficial(b)) - Number(isOfficial(a))) || (b.stars - a.stars));
    } else if (state.sort === 'pushed') {
      list.sort((a, b) => (b.pushedAt || '').localeCompare(a.pushedAt || '') || (Number(isOfficial(b)) - Number(isOfficial(a))) || (b.stars - a.stars));
    } else if (state.sort === 'name') {
      const locale = currentLang === 'en' ? 'en' : 'zh-CN';
      list.sort((a, b) => projTitle(a).localeCompare(projTitle(b), locale));
    }
    return list;
  }

  function badgeHtml(p) {
    const tr = T();
    const arr = [];
    if (p.badge === '官方') arr.push(`<span class="tag tag-official">${esc(tr.badgeOfficial)}</span>`);
    else if (p.badge === '热帖') arr.push(`<span class="tag tag-x">${esc(tr.badgeX)}</span>`);
    else if (p.badge === '热门') arr.push(`<span class="tag tag-hot">${esc(tr.badgeHot)}</span>`);
    if (currentLang === 'zh' && p.highlight) arr.push(`<span class="tag">${esc(p.highlight)}</span>`);
    if (currentLang === 'en') arr.push(`<span class="tag">${esc(catLabel(p.category))}</span>`);
    for (const cap of p._caps || []) arr.push(`<span class="tag tag-cap">${esc(cap)}</span>`);
    return arr.join('');
  }

  function getPageRange(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages = [1];
    let start = Math.max(2, current - 1);
    let end = Math.min(total - 1, current + 1);
    if (current <= 3) { start = 2; end = 5; }
    else if (current >= total - 2) { start = total - 4; end = total - 1; }
    if (start > 2) pages.push('…');
    for (let i = start; i <= end; i += 1) pages.push(i);
    if (end < total - 1) pages.push('…');
    pages.push(total);
    return pages;
  }

  function renderPagination(totalItems) {
    if (!elPagination) return;
    const totalPages = Math.ceil(totalItems / PAGE_SIZE);
    if (totalPages <= 1) {
      elPagination.hidden = true;
      elPagination.innerHTML = '';
      return;
    }
    const tr = T();
    const cur = state.page;
    elPagination.hidden = false;
    elPagination.setAttribute('aria-label', tr.pageAria);

    const numsHtml = getPageRange(cur, totalPages).map((item) => {
      if (item === '…') return '<span class="page-ellipsis" aria-hidden="true">…</span>';
      const active = item === cur;
      return `<button type="button" class="page-num mono-num${active ? ' active' : ''}" data-page="${item}" aria-label="${esc(tr.pageGoto(item))}"${active ? ' aria-current="page"' : ''}>${item}</button>`;
    }).join('');

    elPagination.innerHTML = `
      <button type="button" class="page-nav" data-page="${cur - 1}" ${cur <= 1 ? 'disabled' : ''}>
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>
        <span>${esc(tr.pagePrev)}</span>
      </button>
      <div class="page-numbers">${numsHtml}</div>
      <div class="page-right">
        <span class="page-meta mono-num hide-sm">${esc(tr.pageMeta(cur, totalPages))}</span>
        <button type="button" class="page-nav" data-page="${cur + 1}" ${cur >= totalPages ? 'disabled' : ''}>
          <span>${esc(tr.pageNext)}</span>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>
      </div>
    `;
  }

  function renderCatalog() {
    const tr = T();
    const list = getFiltered();

    const hasFilter = state.category !== 'all' || state.query.trim() !== '';
    elResetBtn.hidden = !hasFilter;

    elCatalog.classList.toggle('is-list', state.view === 'list');
    if (list.length === 0) {
      elCatalog.innerHTML = '';
      elResultsSummary.textContent = tr.resultsAll(0, PROJECTS.length);
      renderPagination(0);
      elEmptyTitle.textContent = tr.emptySearchTitle;
      elEmptyDesc.textContent = tr.emptySearchDesc;
      elEmpty.hidden = false;
      return;
    }
    elEmpty.hidden = true;

    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    state.page = Math.min(Math.max(1, state.page), totalPages);
    const startIdx = (state.page - 1) * PAGE_SIZE;
    const pageItems = list.slice(startIdx, startIdx + PAGE_SIZE);

    elResultsSummary.textContent = totalPages > 1
      ? tr.resultsPaged(startIdx + 1, startIdx + pageItems.length, list.length, PROJECTS.length)
      : tr.resultsAll(list.length, PROJECTS.length);

    elCatalog.innerHTML = pageItems.map((p) => {
      const av = avatarUrl(p.avatar, 64);
      const title = projTitle(p);
      return `
        <article class="card" data-open-id="${esc(p.id)}">
          <div class="card-head">
            <div class="card-owner">
              ${av ? `<img class="card-avatar" src="${esc(av)}" alt="${esc(p.owner)}" loading="lazy" />` : ''}
              <div class="card-meta">
                <p class="card-repo">${esc(p.fullName)}</p>
                <h3 class="card-title">${esc(title)}</h3>
              </div>
            </div>
          </div>
          <div class="card-body">
            <p class="card-desc">${esc(projDesc(p))}</p>
            <div class="card-tags">${badgeHtml(p)}</div>
          </div>
          <div class="card-foot">
            <div class="card-metrics">
              <span class="metric-star mono-num">★ ${fmtNum(p.stars)}</span>
              <span class="metric-act mono-num" title="${esc(tr.drawerUpdated)}: ${esc(p.pushedAt || '—')}">
                <i class="act-dot ${esc(p._actTier)}"></i>${esc(activityLabel(p))}
              </span>
            </div>
            <button type="button" class="card-open" data-open-id="${esc(p.id)}">${esc(tr.detailsBtn)}</button>
          </div>
        </article>
      `;
    }).join('');
    renderPagination(list.length);
  }

  function trapFocus(container, e) {
    if (e.key !== 'Tab') return;
    const focusables = [...container.querySelectorAll('a[href]:not([hidden]), button:not([disabled]):not([hidden]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      .filter((el) => el.offsetParent !== null);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function populateDrawer(p) {
    const tr = T();
    elDrawerBadges.innerHTML = badgeHtml(p);
    const av = avatarUrl(p.avatar, 128);
    elDrawerAvatar.src = av;
    elDrawerAvatar.hidden = !av;
    elDrawerAvatar.alt = p.owner;
    elDrawerRepo.textContent = p.fullName;
    elDrawerTitle.textContent = projTitle(p);

    if (currentLang === 'en') {
      elDrawerZh.textContent = p.enDesc || p.zhDesc;
      elDrawerEn.textContent = '';
      elDrawerEn.hidden = true;
    } else {
      elDrawerZh.textContent = p.zhDesc;
      if (p.enDesc && p.enDesc.trim()) {
        elDrawerEn.textContent = p.enDesc.trim();
        elDrawerEn.hidden = false;
      } else {
        elDrawerEn.textContent = '';
        elDrawerEn.hidden = true;
      }
    }

    elDrawerStars.textContent = fmtNum(p.stars);
    elDrawerForks.textContent = fmtNum(p.forks);
    elDrawerLicense.textContent = p.license || '—';
    elDrawerPushed.textContent = p.pushedAt || '—';

    const topics = p.topics || [];
    elDrawerTopics.innerHTML = topics.map((t) => `<span class="tag mono-num">#${esc(t)}</span>`).join('');
    elDrawerTopics.hidden = topics.length === 0;

    elDrawerClone.textContent = `git clone https://github.com/${p.fullName}.git`;
    clearTimeout(copyTimer);
    elCopyClone.textContent = tr.copyBtn;

    if (elDrawerBadgeMd && elCopyBadge) {
      const appUrl = `https://bloodx.markertoown.com/?app=${encodeURIComponent(p.id)}`;
      elDrawerBadgeMd.textContent = `[![Featured on Blood Atlas](https://bloodx.markertoown.com/badge.svg)](${appUrl})`;
      clearTimeout(badgeCopyTimer);
      elCopyBadge.textContent = tr.copyBtn;
    }

    const validRepoUrl = safeHttpUrl(p.url);
    if (validRepoUrl) {
      elDrawerGithub.href = validRepoUrl;
      elDrawerGithub.hidden = false;
    } else {
      elDrawerGithub.removeAttribute('href');
      elDrawerGithub.hidden = true;
    }

    const validHome = safeHttpUrl(p.homepage);
    if (validHome) {
      elDrawerHomepage.href = validHome;
      elDrawerHomepage.hidden = false;
    } else {
      elDrawerHomepage.removeAttribute('href');
      elDrawerHomepage.hidden = true;
    }
  }

  function openDrawer(id) {
    const p = PROJECTS.find((item) => item.id === id);
    if (!p) return;
    closeCommandPalette(false);
    lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    state.activeProject = p;
    populateDrawer(p);

    if (islandWrap) {
      navHiddenBeforeDrawer = islandWrap.classList.contains('is-hidden');
      islandWrap.classList.add('is-hidden');
    }
    elBackdrop.hidden = false;
    elDrawer.hidden = false;
    document.body.style.overflow = 'hidden';
    elDrawerClose.focus();
  }

  function closeDrawer() {
    state.activeProject = null;
    elBackdrop.hidden = true;
    elDrawer.hidden = true;
    document.body.style.overflow = '';
    if (islandWrap) islandWrap.classList.toggle('is-hidden', navHiddenBeforeDrawer);
    if (typeof syncNavVisibility === 'function') syncNavVisibility();
    if (lastFocusedEl && lastFocusedEl.isConnected) lastFocusedEl.focus({ preventScroll: true });
    lastFocusedEl = null;
  }

  function setLanguage(lang) {
    currentLang = lang === 'en' ? 'en' : 'zh';
    try {
      localStorage.setItem(LANG_KEY, currentLang);
    } catch {
      // ignore
    }
    applyStaticCopy();
    renderShowcaseRail();
    renderPulseBars();
    renderCategories();
    renderCatalog();
    if (state.activeProject) populateDrawer(state.activeProject);
    if (!elCmdDialog.hidden) renderCommandResults(elCmdInput.value);
  }

  function renderCommandResults(rawQuery) {
    const tr = T();
    const q = (rawQuery || '').trim().toLowerCase();
    const matched = (q ? PROJECTS.filter((p) => p._search.includes(q)) : PROJECTS).slice(0, 12);
    const quickActions = !q ? [
      `<button type="button" class="cmd-item" data-cmd-submit="open"><span class="cmd-item-main"><span class="cmd-item-title">${esc(tr.cmdSubmitTitle)}</span><span class="cmd-item-sub">${esc(tr.cmdSubmitSub)}</span></span><span class="cmd-item-meta">SUBMIT</span></button>`,
      `<button type="button" class="cmd-item" data-cmd-lang="toggle"><span class="cmd-item-main"><span class="cmd-item-title">${esc(tr.langSwitchTitle)}</span><span class="cmd-item-sub">${esc(tr.langSwitchSub)}</span></span><span class="cmd-item-meta">LANG</span></button>`,
      ...tr.themeActions.map((t) => `<button type="button" class="cmd-item" data-cmd-theme="${t.id}"><span class="cmd-item-main"><span class="cmd-item-title">${esc(t.title)}</span><span class="cmd-item-sub">${esc(t.sub)}</span></span><span class="cmd-item-meta">THEME</span></button>`),
    ].join('') : '';

    const projHtml = matched.map((p) => `
      <button type="button" class="cmd-item" data-open-id="${esc(p.id)}">
        <span class="cmd-item-main">
          <span class="cmd-item-title">${esc(projTitle(p))}</span>
          <span class="cmd-item-sub">${esc(p.fullName)} · ${esc(projDesc(p))}</span>
        </span>
        <span class="cmd-item-meta">★ ${fmtNum(p.stars)}</span>
      </button>
    `).join('');

    elCmdResults.innerHTML = (projHtml || `<div class="cmd-item"><span class="cmd-item-sub">${esc(tr.cmdNoMatch(rawQuery))}</span></div>`) + quickActions;
  }

  function openCommandPalette() {
    if (!elDrawer.hidden) closeDrawer();
    if (elSubmitDialog && !elSubmitDialog.hidden) closeSubmitModal(false);
    lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    elCmdInput.value = '';
    renderCommandResults('');
    elCmdBackdrop.hidden = false;
    elCmdDialog.hidden = false;
    document.body.style.overflow = 'hidden';
    elCmdInput.focus();
  }

  function closeCommandPalette(restoreFocus = true) {
    if (elCmdDialog.hidden) return;
    elCmdBackdrop.hidden = true;
    elCmdDialog.hidden = true;
    document.body.style.overflow = '';
    if (restoreFocus && lastFocusedEl && lastFocusedEl.isConnected) {
      lastFocusedEl.focus({ preventScroll: true });
      lastFocusedEl = null;
    }
  }

  function setSubmitFeedback(kind, msg) {
    if (!elSubmitFeedback) return;
    if (!msg) {
      elSubmitFeedback.hidden = true;
      elSubmitFeedback.textContent = '';
      elSubmitFeedback.className = 'submit-feedback';
      return;
    }
    elSubmitFeedback.className = `submit-feedback is-${kind}`;
    elSubmitFeedback.textContent = msg;
    elSubmitFeedback.hidden = false;
  }

  function openSubmitModal() {
    if (!elSubmitDialog) return;
    const fromOverlay = !elCmdDialog.hidden || !elDrawer.hidden;
    if (!elDrawer.hidden) closeDrawer();
    closeCommandPalette(false);
    if (!fromOverlay) {
      lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    setSubmitFeedback('', '');
    if (elSubmitRepo) elSubmitRepo.removeAttribute('aria-invalid');
    elSubmitBackdrop.hidden = false;
    elSubmitDialog.hidden = false;
    document.body.style.overflow = 'hidden';
    if (islandWrap) islandWrap.classList.add('is-hidden');
    if (elSubmitRepo) elSubmitRepo.focus();
  }

  function closeSubmitModal(restoreFocus = true) {
    if (!elSubmitDialog || elSubmitDialog.hidden) return;
    elSubmitBackdrop.hidden = true;
    elSubmitDialog.hidden = true;
    document.body.style.overflow = '';
    if (typeof syncNavVisibility === 'function') syncNavVisibility();
    if (restoreFocus && lastFocusedEl && lastFocusedEl.isConnected) {
      lastFocusedEl.focus({ preventScroll: true });
      lastFocusedEl = null;
    }
  }

  function resetAll() {
    state.category = 'all';
    state.query = '';
    state.page = 1;
    elSearchInput.value = '';
    updateCategoryActive();
    renderCatalog();
  }

  // Pointer sheen on fine-pointer hover devices
  if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let sheenRaf = 0;
    let lastCard = null;
    let lastX = 0;
    let lastY = 0;
    elCatalog.addEventListener('pointermove', (e) => {
      const card = e.target.closest('.card');
      if (!card) return;
      lastCard = card;
      lastX = e.clientX;
      lastY = e.clientY;
      if (!sheenRaf) {
        sheenRaf = requestAnimationFrame(() => {
          if (lastCard) {
            const rect = lastCard.getBoundingClientRect();
            lastCard.style.setProperty('--mx', `${lastX - rect.left}px`);
            lastCard.style.setProperty('--my', `${lastY - rect.top}px`);
          }
          sheenRaf = 0;
        });
      }
    }, { passive: true });
  }

  // Auto-hide floating island once scrolled into/below #directory (never overlaps sticky .control-dock)
  let syncNavVisibility = null;
  if (islandWrap && directorySection) {
    let ticking = false;
    syncNavVisibility = () => {
      if (state.activeProject || !elCmdDialog.hidden || (elSubmitDialog && !elSubmitDialog.hidden)) {
        islandWrap.classList.add('is-hidden');
        if (elBackTop) elBackTop.classList.remove('is-visible');
        ticking = false;
        return;
      }
      const dirTop = directorySection.getBoundingClientRect().top;
      const kbFocused = document.activeElement && islandWrap.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
      const shouldHide = dirTop <= 96 && !kbFocused && Date.now() >= suppressNavHideUntil;
      islandWrap.classList.toggle('is-hidden', shouldHide);
      if (elBackTop) {
        elBackTop.classList.toggle('is-visible', window.scrollY > 420 && !state.activeProject && elCmdDialog.hidden);
      }
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(syncNavVisibility);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    islandWrap.addEventListener('focusin', () => {
      if (document.activeElement && document.activeElement.matches(':focus-visible')) {
        islandWrap.classList.remove('is-hidden');
      }
    });
    syncNavVisibility();
  }

  function initReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06 });
    items.forEach((el) => io.observe(el));
  }

  // Event bindings
  if (elBackTop) {
    elBackTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      elBackTop.blur();
    });
  }

  if (elLangToggle) {
    elLangToggle.addEventListener('click', () => {
      setLanguage(currentLang === 'en' ? 'zh' : 'en');
      elLangToggle.blur();
    });
  }

  if (elRailPrev && elRailNext) {
    elRailPrev.addEventListener('click', () => elShowcaseRail.scrollBy({ left: -376, behavior: 'smooth' }));
    elRailNext.addEventListener('click', () => elShowcaseRail.scrollBy({ left: 376, behavior: 'smooth' }));
  }

  elCategoryTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    state.category = btn.dataset.cat;
    state.page = 1;
    updateCategoryActive();
    renderCatalog();
  });

  if (elPagination) {
    elPagination.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-page]');
      if (!btn || btn.disabled) return;
      const next = Number(btn.dataset.page);
      if (!Number.isFinite(next) || next === state.page) return;
      const fromKeyboard = e.detail === 0;
      state.page = next;
      renderCatalog();
      if (fromKeyboard) {
        const curBtn = elPagination.querySelector(`.page-num[data-page="${state.page}"]`);
        if (curBtn) curBtn.focus({ preventScroll: true });
      }
      if (directorySection) {
        const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        directorySection.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  }

  elPulseBars.addEventListener('click', (e) => {
    const row = e.target.closest('[data-jump-cat]');
    if (!row) return;
    state.category = row.dataset.jumpCat;
    state.query = '';
    state.page = 1;
    elSearchInput.value = '';
    updateCategoryActive();
    renderCatalog();
    suppressNavHideUntil = Date.now() + 700;
    directorySection.scrollIntoView({ behavior: 'smooth' });
  });

  let searchTimer = 0;
  let isComposing = false;
  elSearchInput.addEventListener('compositionstart', () => { isComposing = true; });
  elSearchInput.addEventListener('compositionend', (e) => {
    isComposing = false;
    state.query = e.target.value;
    state.page = 1;
    renderCatalog();
  });
  elSearchInput.addEventListener('input', (e) => {
    if (isComposing) return;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = e.target.value;
      state.page = 1;
      renderCatalog();
    }, 90);
  });

  elSortSelect.addEventListener('change', (e) => {
    state.sort = e.target.value;
    state.page = 1;
    renderCatalog();
  });

  elViewBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.view = btn.dataset.view;
      elViewBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderCatalog();
    });
  });

  elResetBtn.addEventListener('click', resetAll);
  elEmptyReset.addEventListener('click', resetAll);

  if (elCmdTrigger) elCmdTrigger.addEventListener('click', openCommandPalette);
  elCmdBackdrop.addEventListener('click', () => closeCommandPalette(true));
  elCmdInput.addEventListener('input', (e) => renderCommandResults(e.target.value));
  elCmdResults.addEventListener('click', (e) => {
    if (e.target.closest('[data-cmd-submit]')) {
      openSubmitModal();
      return;
    }
    if (e.target.closest('[data-cmd-lang]')) {
      setLanguage(currentLang === 'en' ? 'zh' : 'en');
      closeCommandPalette(true);
      return;
    }
    const tBtn = e.target.closest('[data-cmd-theme]');
    if (tBtn) {
      applyTheme(tBtn.dataset.cmdTheme);
      closeCommandPalette(true);
      return;
    }
    const openEl = e.target.closest('[data-open-id]');
    if (openEl) openDrawer(openEl.dataset.openId);
  });

  document.addEventListener('click', (e) => {
    if (e.target.closest('#cmd-results')) return;
    const openEl = e.target.closest('[data-open-id]');
    if (openEl) openDrawer(openEl.dataset.openId);
  });

  elDrawerClose.addEventListener('click', closeDrawer);
  elBackdrop.addEventListener('click', closeDrawer);

  if (elSubmitBtn) elSubmitBtn.addEventListener('click', openSubmitModal);
  if (elSubmitClose) elSubmitClose.addEventListener('click', () => closeSubmitModal(true));
  if (elSubmitCancel) elSubmitCancel.addEventListener('click', () => closeSubmitModal(true));
  if (elSubmitBackdrop) elSubmitBackdrop.addEventListener('click', () => closeSubmitModal(true));

  if (elSubmitForm) {
    let submitting = false;
    elSubmitForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (submitting) return;
      const tr = T();
      const repoUrl = (elSubmitRepo.value || '').trim();
      if (!repoUrl) {
        setSubmitFeedback('error', tr.submitErrUrl);
        elSubmitRepo.setAttribute('aria-invalid', 'true');
        elSubmitRepo.focus();
        return;
      }
      elSubmitRepo.removeAttribute('aria-invalid');
      submitting = true;
      elSubmitForm.setAttribute('aria-busy', 'true');
      elSubmitGo.disabled = true;
      elSubmitGoLbl.textContent = tr.submitSending;
      setSubmitFeedback('', '');

      try {
        const resp = await fetch('/api/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            repoUrl,
            hp_fax_code: (elSubmitHp && elSubmitHp.value) || '',
          }),
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || !data.ok) {
          setSubmitFeedback('error', data.message || tr.submitErrNet);
          elSubmitRepo.setAttribute('aria-invalid', 'true');
          elSubmitRepo.focus();
          return;
        }
        const info = data.repo || {};
        const fn = info.fullName || repoUrl;
        const stars = fmtNum(info.stars || 0);
        const cat = catLabel(info.category || 'devtools');
        setSubmitFeedback(
          'success',
          data.dryRun ? tr.submitOkDry(fn, stars, cat) : tr.submitOkLive(fn, stars, cat, data.issueNumber)
        );
        elSubmitRepo.value = '';
      } catch {
        setSubmitFeedback('error', tr.submitErrNet);
      } finally {
        submitting = false;
        elSubmitForm.removeAttribute('aria-busy');
        elSubmitGo.disabled = false;
        elSubmitGoLbl.textContent = T().submitSend;
      }
    });
  }

  elCopyClone.addEventListener('click', async () => {
    const tr = T();
    clearTimeout(copyTimer);
    try {
      await navigator.clipboard.writeText(elDrawerClone.textContent);
      elCopyClone.textContent = tr.copiedBtn;
    } catch {
      elCopyClone.textContent = tr.copyFailBtn;
    }
    copyTimer = setTimeout(() => { elCopyClone.textContent = T().copyBtn; }, 1600);
  });

  if (elCopyBadge && elDrawerBadgeMd) {
    elCopyBadge.addEventListener('click', async () => {
      const tr = T();
      clearTimeout(badgeCopyTimer);
      try {
        await navigator.clipboard.writeText(elDrawerBadgeMd.textContent);
        elCopyBadge.textContent = tr.copiedBtn;
      } catch {
        elCopyBadge.textContent = tr.copyFailBtn;
      }
      badgeCopyTimer = setTimeout(() => { elCopyBadge.textContent = T().copyBtn; }, 1600);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (elSubmitDialog && !elSubmitDialog.hidden) {
      if (e.key === 'Escape') { closeSubmitModal(true); return; }
      trapFocus(elSubmitDialog, e);
      return;
    }
    if (!elCmdDialog.hidden) {
      if (e.key === 'Escape') { closeCommandPalette(true); return; }
      trapFocus(elCmdDialog, e);
      return;
    }
    if (!elDrawer.hidden) {
      if (e.key === 'Escape') { closeDrawer(); return; }
      trapFocus(elDrawer, e);
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommandPalette();
    } else if (e.key === '/' && document.activeElement !== elSearchInput) {
      e.preventDefault();
      elSearchInput.focus();
    }
  });

  // Apply URL deep-link params (?q=... for SearchAction, ?app=<id> for badge links)
  const urlParams = new URLSearchParams(location.search);
  const initialQuery = (urlParams.get('q') || '').trim();
  const initialApp = (urlParams.get('app') || '').trim();
  if (initialQuery) {
    state.query = initialQuery;
    elSearchInput.value = initialQuery;
  }

  // Initial render
  applyStaticCopy();
  renderShowcaseRail();
  renderPulseBars();
  renderCategories();
  renderCatalog();
  initReveal();

  if (initialApp && PROJECTS.some((p) => p.id === initialApp)) {
    openDrawer(initialApp);
  } else if (initialQuery && directorySection) {
    directorySection.scrollIntoView({ behavior: 'auto', block: 'start' });
  }
})();
