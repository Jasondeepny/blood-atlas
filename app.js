(function () {
  const META = window.BLOOD_META;
  const PROJECTS = window.BLOOD_PROJECTS;
  const FAV_KEY = 'blood_atlas_favorites_v1';
  const THEME_KEY = 'blood_atlas_theme_v1';

  // Theme switcher works even if data.js fails
  const themeBtns = document.querySelectorAll('[data-set-theme]');
  function applyTheme(theme) {
    const valid = ['apple', 'wechat', 'obsidian'].includes(theme) ? theme : 'apple';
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
    btn.addEventListener('click', () => applyTheme(btn.dataset.setTheme));
  });
  applyTheme(document.documentElement.getAttribute('data-theme') || 'apple');

  // Guard against missing/corrupt data.js
  if (!META || !Array.isArray(META.categories) || !Array.isArray(PROJECTS)) {
    const emptyEl = document.getElementById('empty-state');
    const emptyTitle = document.getElementById('empty-title');
    const emptyDesc = document.getElementById('empty-desc');
    const emptyBtn = document.getElementById('empty-reset');
    if (emptyEl && emptyTitle && emptyDesc && emptyBtn) {
      emptyTitle.textContent = '项目数据加载失败';
      emptyDesc.textContent = '未能读取 data.js，请检查网络或点击下方按钮重试。';
      emptyBtn.textContent = '重新加载';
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
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c.label]));

  // Derive runtime capability badges (max 2) & activity tier
  const snapDate = new Date((META.snapshotDate || '2027-01-02') + 'T00:00:00Z');
  function getActivity(pushedAt) {
    if (!pushedAt) return { cls: 'cool', label: '留档' };
    const d = new Date(pushedAt + 'T00:00:00Z');
    const days = Math.max(0, Math.round((snapDate - d) / 86400000));
    if (days <= 4) return { cls: 'hot', label: '活跃' };
    if (days <= 14) return { cls: 'warm', label: '近期' };
    return { cls: 'cool', label: pushedAt.slice(5) };
  }

  const CAP_PATTERNS = [
    ['Wasm', /\b(wasm|webassembly)\b/i],
    ['Metal', /\b(metal|apple silicon)\b/i],
    ['CUDA', /\bcuda\b/i],
    ['MCP', /\bmcp\b/i],
    ['WebGPU', /\b(webgpu|wgpu)\b/i],
    ['Native', /\b(native|原生)\b/i],
  ];

  // Precompute search text, activity & runtime badges once
  for (const p of PROJECTS) {
    const text = [p.zhTitle, p.name, p.fullName, p.owner, p.zhDesc, p.enDesc, p.highlight, p.badge, catMap[p.category] || '', ...(p.topics || [])].join(' ');
    p._search = text.toLowerCase();
    p._act = getActivity(p.pushedAt);
    p._caps = [];
    for (const [label, re] of CAP_PATTERNS) {
      if (re.test(text)) p._caps.push(label);
      if (p._caps.length === 2) break;
    }
  }

  // 5 Distinct Showcase Vignettes ("一卡一景")
  const SHOWCASE_SPECS = [
    {
      id: 'anomalyco--bloodshot',
      num: '01',
      badge: '官方 · 代码电影',
      art: `
        <div class="vignette v-timeline" aria-hidden="true">
          <div class="v-lane"><span class="v-clip a">SCENE_01 · PathTrace</span><span class="v-clip b">TITLE</span></div>
          <div class="v-lane"><span class="v-clip c">DOLLY · Physics</span><span class="v-clip d"></span></div>
        </div>
      `,
    },
    {
      id: 'context-dot-dev--blood-browser',
      num: '02',
      badge: '26 MB · 无 Chromium',
      art: `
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
      badge: 'X 热帖 · 极限体积',
      art: `
        <div class="vignette v-doom" aria-hidden="true">
          <div class="v-pixels">
            <i class="on"></i><i class="on"></i><i class="mid"></i><i></i><i class="on"></i><i class="on"></i>
            <i class="on"></i><i class="mid"></i><i class="on"></i><i class="on"></i><i class="mid"></i><i class="on"></i>
            <i class="mid"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="mid"></i>
          </div>
          <div class="v-stat-r"><strong>34<span>KB</span></strong><small>完整 DOOM · WASM</small></div>
        </div>
      `,
    },
    {
      id: 'dafenxz0--blooddesk',
      num: '04',
      badge: '1.2 MB · 远程桌面',
      art: `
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
      badge: '685 KB · Metal/CUDA',
      art: `
        <div class="vignette v-cmp" aria-hidden="true">
          <div class="v-cmp-row"><span>Blood</span><span class="v-cmp-track"><i class="v-cmp-fill blood" style="width:94%"></i></span><b>3.92×</b></div>
          <div class="v-cmp-row"><span>Baseline</span><span class="v-cmp-track"><i class="v-cmp-fill base" style="width:28%"></i></span><span>1.0×</span></div>
        </div>
      `,
    },
  ];

  const state = {
    category: 'all',
    query: '',
    sort: 'stars',
    view: 'grid',
    onlyFavs: false,
    favorites: loadFavorites(),
    activeProject: null,
  };

  function loadFavorites() {
    try {
      const parsed = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  function saveFavorites() {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify([...state.favorites]));
    } catch {
      // ignore storage errors
    }
  }

  const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');
  const fmtShort = (n) => (n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n));
  const esc = (str) => String(str || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));

  // DOM refs
  const elHeroSnapshot = document.getElementById('hero-snapshot');
  const elHeroCoreStars = document.getElementById('hero-core-stars');
  const elHeroTotalRepos = document.getElementById('hero-total-repos');
  const elHeroProjectCount = document.getElementById('hero-project-count');
  const elHeroCtaLabel = document.getElementById('hero-cta-label');
  const elStatCount = document.getElementById('stat-count');
  const elStatStars = document.getElementById('stat-stars');
  const elStatCore = document.getElementById('stat-core');
  const elStatActive = document.getElementById('stat-active');
  const elDirEyebrow = document.getElementById('dir-eyebrow');
  const elSpotlightSub = document.getElementById('spotlight-sub');
  const elFavToggle = document.getElementById('favorites-toggle');
  const elFavCount = document.getElementById('fav-count');
  const elShowcaseRail = document.getElementById('showcase-rail');
  const elRailPrev = document.getElementById('rail-prev');
  const elRailNext = document.getElementById('rail-next');
  const elPulseBars = document.getElementById('pulse-bars');
  const elCategoryTabs = document.getElementById('category-tabs');
  const elSearchInput = document.getElementById('search-input');
  const elSortSelect = document.getElementById('sort-select');
  const elCatalog = document.getElementById('catalog');
  const elResultsSummary = document.getElementById('results-summary');
  const elDockFavChip = document.getElementById('dock-fav-chip');
  const elResetBtn = document.getElementById('reset-filters');
  const elEmpty = document.getElementById('empty-state');
  const elEmptyTitle = document.getElementById('empty-title');
  const elEmptyDesc = document.getElementById('empty-desc');
  const elEmptyReset = document.getElementById('empty-reset');
  const elViewBtns = document.querySelectorAll('.view-btn');

  // Command palette refs
  const elCmdTrigger = document.getElementById('cmd-trigger');
  const elCmdBackdrop = document.getElementById('cmd-backdrop');
  const elCmdDialog = document.getElementById('cmd-dialog');
  const elCmdInput = document.getElementById('cmd-input');
  const elCmdResults = document.getElementById('cmd-results');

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
  const elDrawerGithub = document.getElementById('drawer-github');
  const elDrawerHomepage = document.getElementById('drawer-homepage');
  const elDrawerFavBtn = document.getElementById('drawer-fav-btn');

  // Nav & focus state
  const islandWrap = document.querySelector('.island-wrap');
  const directorySection = document.getElementById('directory');
  let navHiddenBeforeDrawer = false;
  let suppressNavHideUntil = 0;
  let lastFocusedEl = null;
  let copyTimer = 0;

  // Dynamic KPIs
  const totalStars = PROJECTS.reduce((acc, p) => acc + p.stars, 0);
  const activeCount = PROJECTS.filter((p) => p._act.cls === 'hot').length;
  const coreStars = META.coreRepo ? META.coreRepo.stars : 0;
  const snapLabel = (META.snapshotDate || '').replace(/-/g, '.');

  if (elHeroSnapshot && snapLabel) elHeroSnapshot.textContent = `GITHUB × X 生态图鉴 · ${snapLabel} 快照`;
  if (elHeroCoreStars) elHeroCoreStars.textContent = `★ ${fmtNum(coreStars)}`;
  if (elHeroTotalRepos) elHeroTotalRepos.textContent = META.totalMatchedRepos || '6,000+';
  if (elHeroProjectCount) elHeroProjectCount.textContent = `${fmtNum(PROJECTS.length)} 个已核验的真实仓库`;
  if (elHeroCtaLabel) elHeroCtaLabel.textContent = `探索 ${fmtNum(PROJECTS.length)} 项`;
  if (elStatCount) elStatCount.textContent = fmtNum(PROJECTS.length);
  if (elStatStars) elStatStars.textContent = fmtNum(totalStars);
  if (elStatCore) elStatCore.textContent = fmtNum(coreStars);
  if (elStatActive) elStatActive.textContent = `${fmtNum(activeCount)}`;
  if (elDirEyebrow) elDirEyebrow.textContent = `FULL ARCHIVE · ${fmtNum(PROJECTS.length)} REPOS`;
  if (elSpotlightSub) elSpotlightSub.textContent = `${SHOWCASE_SPECS.length} 款「一卡一景」的硬核代表作，左右滑动浏览`;

  function renderShowcaseRail() {
    elShowcaseRail.innerHTML = SHOWCASE_SPECS.map((spec) => {
      const p = PROJECTS.find((item) => item.id === spec.id);
      if (!p) return '';
      return `
        <button type="button" class="rail-card glass-pane reveal" data-open-id="${esc(p.id)}">
          <div>
            <div class="rail-head">
              <span class="rail-num">${esc(spec.num)}</span>
              <span class="rail-badge">${esc(spec.badge)}</span>
            </div>
            <h3 class="rail-title">${esc(p.zhTitle)}</h3>
            <p class="rail-desc">${esc(p.zhDesc)}</p>
          </div>
          ${spec.art}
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
          <span class="bar-label">${esc(item.label)}</span>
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
        <span>${esc(c.label)}</span>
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
      if (state.onlyFavs && !state.favorites.has(p.id)) return false;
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
      list.sort((a, b) => a.zhTitle.localeCompare(b.zhTitle, 'zh-CN'));
    }
    return list;
  }

  const bookmarkSvg = () => `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>`;

  function badgeHtml(p) {
    const arr = [];
    if (p.badge === '官方') arr.push(`<span class="tag tag-official">官方</span>`);
    else if (p.badge === '热帖') arr.push(`<span class="tag tag-x">X 热帖</span>`);
    else if (p.badge === '热门') arr.push(`<span class="tag tag-hot">热门</span>`);
    if (p.highlight) arr.push(`<span class="tag">${esc(p.highlight)}</span>`);
    for (const cap of p._caps || []) arr.push(`<span class="tag tag-cap">${esc(cap)}</span>`);
    return arr.join('');
  }

  function renderCatalog() {
    const list = getFiltered();
    elFavCount.textContent = String(state.favorites.size);
    elFavToggle.setAttribute('aria-pressed', String(state.onlyFavs));

    const hasFilter = state.category !== 'all' || state.query.trim() !== '' || state.onlyFavs;
    if (elDockFavChip) elDockFavChip.hidden = !state.onlyFavs;
    elResetBtn.hidden = !hasFilter;
    elResultsSummary.textContent = state.onlyFavs
      ? `收藏 · ${list.length} 项`
      : `显示 ${list.length} / ${PROJECTS.length}`;

    elCatalog.classList.toggle('is-list', state.view === 'list');
    if (list.length === 0) {
      elCatalog.innerHTML = '';
      if (state.onlyFavs && state.favorites.size === 0) {
        elEmptyTitle.textContent = '你还没有收藏任何项目';
        elEmptyDesc.textContent = '点击任意项目卡片右上角的书签图标，把喜欢的仓库收进这里。';
      } else {
        elEmptyTitle.textContent = '当前筛选下没有匹配项目';
        elEmptyDesc.textContent = '换个关键词，或者回到「全部精选」继续逛。';
      }
      elEmpty.hidden = false;
      return;
    }
    elEmpty.hidden = true;

    elCatalog.innerHTML = list.map((p) => {
      const saved = state.favorites.has(p.id);
      const av = avatarUrl(p.avatar, 64);
      return `
        <article class="card" data-open-id="${esc(p.id)}">
          <div class="card-head">
            <div class="card-owner">
              ${av ? `<img class="card-avatar" src="${esc(av)}" alt="${esc(p.owner)}" loading="lazy" />` : ''}
              <div class="card-meta">
                <p class="card-repo">${esc(p.fullName)}</p>
                <h3 class="card-title">${esc(p.zhTitle)}</h3>
              </div>
            </div>
            <button
              type="button"
              class="fav-btn ${saved ? 'saved' : ''}"
              data-fav-id="${esc(p.id)}"
              aria-label="${saved ? '取消收藏' : '收藏'} ${esc(p.zhTitle)}"
              aria-pressed="${saved}"
            >${bookmarkSvg()}</button>
          </div>
          <div class="card-body">
            <p class="card-desc">${esc(p.zhDesc)}</p>
            <div class="card-tags">${badgeHtml(p)}</div>
          </div>
          <div class="card-foot">
            <div class="card-metrics">
              <span class="metric-star mono-num">★ ${fmtNum(p.stars)}</span>
              <span class="metric-act mono-num" title="最近提交：${esc(p.pushedAt || '—')}">
                <i class="act-dot ${esc(p._act.cls)}"></i>${esc(p._act.label)}
              </span>
            </div>
            <button type="button" class="card-open" data-open-id="${esc(p.id)}">详情 →</button>
          </div>
        </article>
      `;
    }).join('');
  }

  // Focus trap helper for modal dialogs & drawer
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

  function openDrawer(id) {
    const p = PROJECTS.find((item) => item.id === id);
    if (!p) return;
    closeCommandPalette(false);
    lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    state.activeProject = p;

    elDrawerBadges.innerHTML = badgeHtml(p);
    const av = avatarUrl(p.avatar, 128);
    elDrawerAvatar.src = av;
    elDrawerAvatar.hidden = !av;
    elDrawerAvatar.alt = p.owner;
    elDrawerRepo.textContent = p.fullName;
    elDrawerTitle.textContent = p.zhTitle;
    elDrawerZh.textContent = p.zhDesc;
    if (p.enDesc && p.enDesc.trim()) {
      elDrawerEn.textContent = p.enDesc.trim();
      elDrawerEn.hidden = false;
    } else {
      elDrawerEn.textContent = '';
      elDrawerEn.hidden = true;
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
    elCopyClone.textContent = '复制';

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

    syncDrawerFav();
    if (islandWrap) {
      navHiddenBeforeDrawer = islandWrap.classList.contains('is-hidden');
      islandWrap.classList.add('is-hidden');
    }
    elBackdrop.hidden = false;
    elDrawer.hidden = false;
    document.body.style.overflow = 'hidden';
    elDrawerClose.focus();
  }

  function syncDrawerFav() {
    if (!state.activeProject) return;
    elDrawerFavBtn.textContent = state.favorites.has(state.activeProject.id)
      ? '已收藏（点击取消）'
      : '加入收藏';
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

  // Targeted favorite toggle (preserves keyboard focus when not filtering by favorites)
  function toggleFavorite(id) {
    const added = !state.favorites.has(id);
    if (added) state.favorites.add(id);
    else state.favorites.delete(id);
    saveFavorites();
    elFavCount.textContent = String(state.favorites.size);
    syncDrawerFav();

    if (state.onlyFavs) {
      renderCatalog();
    } else {
      document.querySelectorAll(`[data-fav-id="${CSS.escape(id)}"]`).forEach((btn) => {
        btn.classList.toggle('saved', added);
        btn.setAttribute('aria-pressed', String(added));
      });
    }
  }

  // Command Palette (⌘K)
  function renderCommandResults(rawQuery) {
    const q = (rawQuery || '').trim().toLowerCase();
    const matched = (q ? PROJECTS.filter((p) => p._search.includes(q)) : PROJECTS)
      .slice(0, 12);
    const quickActions = !q ? [
      `<button type="button" class="cmd-item" data-cmd-theme="apple"><span class="cmd-item-main"><span class="cmd-item-title">切换主题 · 冰晶白（Apple 极简）</span><span class="cmd-item-sub">明净通透的高光玻璃材质</span></span><span class="cmd-item-meta">THEME</span></button>`,
      `<button type="button" class="cmd-item" data-cmd-theme="wechat"><span class="cmd-item-main"><span class="cmd-item-title">切换主题 · 薄荷翡翠（微信绿）</span><span class="cmd-item-sub">清爽柔和的小清新风格</span></span><span class="cmd-item-meta">THEME</span></button>`,
      `<button type="button" class="cmd-item" data-cmd-theme="obsidian"><span class="cmd-item-main"><span class="cmd-item-title">切换主题 · 熏黑钛金（暗黑）</span><span class="cmd-item-sub">深邃黑曜石 + 动脉绯红</span></span><span class="cmd-item-meta">THEME</span></button>`,
    ].join('') : '';

    const projHtml = matched.map((p) => `
      <button type="button" class="cmd-item" data-open-id="${esc(p.id)}">
        <span class="cmd-item-main">
          <span class="cmd-item-title">${esc(p.zhTitle)}</span>
          <span class="cmd-item-sub">${esc(p.fullName)} · ${esc(p.zhDesc)}</span>
        </span>
        <span class="cmd-item-meta">★ ${fmtNum(p.stars)}</span>
      </button>
    `).join('');

    elCmdResults.innerHTML = (projHtml || `<div class="cmd-item"><span class="cmd-item-sub">没有匹配「${esc(rawQuery)}」的项目</span></div>`) + quickActions;
  }

  function openCommandPalette() {
    if (!elDrawer.hidden) closeDrawer();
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

  function resetAll() {
    state.category = 'all';
    state.query = '';
    state.onlyFavs = false;
    elSearchInput.value = '';
    updateCategoryActive();
    renderCatalog();
  }

  // Pointer sheen on fine-pointer hover devices (rAF throttled)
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

  // Direction-aware auto-hide floating island
  let syncNavVisibility = null;
  if (islandWrap && directorySection) {
    let ticking = false;
    let anchorY = window.scrollY;
    syncNavVisibility = () => {
      if (state.activeProject || !elCmdDialog.hidden) {
        islandWrap.classList.add('is-hidden');
        ticking = false;
        return;
      }
      const curY = window.scrollY;
      const delta = curY - anchorY;
      const dirTop = directorySection.getBoundingClientRect().top;
      if (dirTop > 96 || islandWrap.contains(document.activeElement) || Date.now() < suppressNavHideUntil) {
        islandWrap.classList.remove('is-hidden');
        anchorY = curY;
      } else if (delta > 12) {
        islandWrap.classList.add('is-hidden');
        anchorY = curY;
      } else if (delta < -24) {
        islandWrap.classList.remove('is-hidden');
        anchorY = curY;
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
    islandWrap.addEventListener('focusin', () => islandWrap.classList.remove('is-hidden'));
    syncNavVisibility();
  }

  // Reveal observer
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
  if (elRailPrev && elRailNext) {
    elRailPrev.addEventListener('click', () => elShowcaseRail.scrollBy({ left: -376, behavior: 'smooth' }));
    elRailNext.addEventListener('click', () => elShowcaseRail.scrollBy({ left: 376, behavior: 'smooth' }));
  }

  elCategoryTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    state.category = btn.dataset.cat;
    updateCategoryActive();
    renderCatalog();
  });

  elPulseBars.addEventListener('click', (e) => {
    const row = e.target.closest('[data-jump-cat]');
    if (!row) return;
    state.category = row.dataset.jumpCat;
    state.query = '';
    state.onlyFavs = false;
    elSearchInput.value = '';
    updateCategoryActive();
    renderCatalog();
    suppressNavHideUntil = Date.now() + 700;
    directorySection.scrollIntoView({ behavior: 'smooth' });
  });

  // Debounced IME-safe search
  let searchTimer = 0;
  let isComposing = false;
  elSearchInput.addEventListener('compositionstart', () => { isComposing = true; });
  elSearchInput.addEventListener('compositionend', (e) => {
    isComposing = false;
    state.query = e.target.value;
    renderCatalog();
  });
  elSearchInput.addEventListener('input', (e) => {
    if (isComposing) return;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = e.target.value;
      renderCatalog();
    }, 90);
  });

  elSortSelect.addEventListener('change', (e) => {
    state.sort = e.target.value;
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

  elFavToggle.addEventListener('click', () => {
    state.onlyFavs = !state.onlyFavs;
    renderCatalog();
    suppressNavHideUntil = Date.now() + 700;
    directorySection.scrollIntoView({ behavior: 'smooth' });
  });

  if (elDockFavChip) {
    elDockFavChip.addEventListener('click', () => {
      state.onlyFavs = false;
      renderCatalog();
    });
  }

  elResetBtn.addEventListener('click', resetAll);
  elEmptyReset.addEventListener('click', resetAll);

  // Command palette events
  if (elCmdTrigger) elCmdTrigger.addEventListener('click', openCommandPalette);
  elCmdBackdrop.addEventListener('click', () => closeCommandPalette(true));
  elCmdInput.addEventListener('input', (e) => renderCommandResults(e.target.value));
  elCmdResults.addEventListener('click', (e) => {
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
    const favBtn = e.target.closest('[data-fav-id]');
    if (favBtn) {
      e.stopPropagation();
      toggleFavorite(favBtn.dataset.favId);
      return;
    }
    if (e.target.closest('#cmd-results')) return;
    const openEl = e.target.closest('[data-open-id]');
    if (openEl) openDrawer(openEl.dataset.openId);
  });

  elDrawerClose.addEventListener('click', closeDrawer);
  elBackdrop.addEventListener('click', closeDrawer);
  elDrawerFavBtn.addEventListener('click', () => {
    if (state.activeProject) toggleFavorite(state.activeProject.id);
  });

  elCopyClone.addEventListener('click', async () => {
    clearTimeout(copyTimer);
    try {
      await navigator.clipboard.writeText(elDrawerClone.textContent);
      elCopyClone.textContent = '已复制';
    } catch {
      elCopyClone.textContent = '请手动复制';
    }
    copyTimer = setTimeout(() => { elCopyClone.textContent = '复制'; }, 1600);
  });

  document.addEventListener('keydown', (e) => {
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

  // Initial render
  renderShowcaseRail();
  renderPulseBars();
  renderCategories();
  renderCatalog();
  initReveal();
})();
