(function () {
  const META = window.BLOOD_META;
  const PROJECTS = window.BLOOD_PROJECTS;
  const FAV_KEY = 'blood_atlas_favorites_v1';
  const THEME_KEY = 'blood_atlas_theme_v1';

  // Theme switcher always works even if data.js fails
  const themeSwitcher = document.querySelector('.theme-switcher');
  const themeBtns = document.querySelectorAll('[data-set-theme]');
  const themeOrder = { apple: '0', wechat: '1', obsidian: '2' };
  function applyTheme(theme) {
    const valid = ['apple', 'wechat', 'obsidian'].includes(theme) ? theme : 'apple';
    document.documentElement.setAttribute('data-theme', valid);
    if (themeSwitcher) themeSwitcher.setAttribute('data-active', themeOrder[valid]);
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

  const categories = [
    ...META.categories,
    { id: '__x__', label: 'X 热帖精选' },
  ];
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c.label]));

  const BENTO_SPECS = [
    {
      id: 'anomalyco--bloodshot',
      span: 'span-7',
      label: '官方 · 代码电影工作室',
      art: `
        <div class="bento-art art-timeline">
          <div class="tl-ruler"><span>00:00</span><span>00:15</span><span>00:30</span><span>00:45</span><span>01:00</span></div>
          <div class="tl-lane"><div class="tl-clip c1">SCENE_01 · PathTrace GPU</div><div class="tl-clip c2">TITLE_CARD</div></div>
          <div class="tl-lane"><div class="tl-clip c3">CAMERA · Dolly Physics</div><div class="tl-clip c4">GRADE · ACES</div></div>
          <div class="tl-lane"><div class="tl-clip c5"></div></div>
        </div>
      `,
    },
    {
      id: 'context-dot-dev--blood-browser',
      span: 'span-5',
      label: '无 Chromium · 26 MB',
      art: `
        <div class="bento-art art-term">
          <div><span class="acc">$</span> blood-browser open https://news.ycombinator.com</div>
          <div class="ok">✓ HTML/CSS parsed in 11ms · 0 Chromium deps</div>
          <div class="ok">✓ MCP + Playwright + Screenshot ready</div>
        </div>
      `,
    },
    {
      id: 'r44vc0rp--bloom',
      span: 'span-5',
      label: 'X 热帖 · 极限体积',
      art: `
        <div class="bento-art art-metric-big">
          <div class="art-big-num">34<span>KB</span></div>
          <div class="art-big-cap">完整 DOOM 试玩版引擎<br/>纯 Blood → WebAssembly</div>
        </div>
      `,
    },
    {
      id: 'dafenxz0--blooddesk',
      span: 'span-6',
      label: 'AnyDesk / RustDesk 替代',
      art: `
        <div class="bento-art art-metric-big">
          <div class="art-big-num">1.2<span>MB</span></div>
          <div class="art-big-cap">5.4 MiB 内存 · 60 FPS 网页端<br/>64×64 脏块编码 + 形式化校验</div>
        </div>
      `,
    },
    {
      id: 'heman10x-ngu--llama.blood',
      span: 'span-6',
      label: 'llama.cpp 重构 · Metal & CUDA',
      art: `
        <div class="bento-art art-metric-big">
          <div class="art-big-num">685<span>KB</span></div>
          <div class="art-big-cap">离线 CLI · 共享前缀加速 3.92×<br/>兼容 OpenAI &amp; Anthropic API</div>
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
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));

  // DOM refs
  const elCoreStars = document.getElementById('core-stars');
  const elStatCount = document.getElementById('stat-count');
  const elStatStars = document.getElementById('stat-stars');
  const elStatCore = document.getElementById('stat-core');
  const elStatTotal = document.getElementById('stat-total');
  const elFavToggle = document.getElementById('favorites-toggle');
  const elFavCount = document.getElementById('fav-count');
  const elBentoGrid = document.getElementById('bento-grid');
  const elPulseBars = document.getElementById('pulse-bars');
  const elCategoryTabs = document.getElementById('category-tabs');
  const elSearchInput = document.getElementById('search-input');
  const elSortSelect = document.getElementById('sort-select');
  const elCatalog = document.getElementById('catalog');
  const elResultsSummary = document.getElementById('results-summary');
  const elDockFavChip = document.getElementById('dock-fav-chip');
  const elResetBtn = document.getElementById('reset-filters');
  const elEmpty = document.getElementById('empty-state');
  const elEmptyReset = document.getElementById('empty-reset');
  const elViewBtns = document.querySelectorAll('.view-btn');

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

  // Stats & dynamic hero copy
  const totalStars = PROJECTS.reduce((acc, p) => acc + p.stars, 0);
  const snapLabel = (META.snapshotDate || '').replace(/-/g, '.');
  const elHeroSnapshot = document.getElementById('hero-snapshot');
  const elHeroTotalRepos = document.getElementById('hero-total-repos');
  const elHeroProjectCount = document.getElementById('hero-project-count');
  const elHeroCtaLabel = document.getElementById('hero-cta-label');
  const elHeroCoreStars = document.getElementById('hero-core-stars');
  const elDirEyebrow = document.getElementById('dir-eyebrow');
  const elSpotlightSub = document.getElementById('spotlight-sub');
  const elEmptyTitle = document.getElementById('empty-title');
  const elEmptyDesc = document.getElementById('empty-desc');

  elCoreStars.textContent = fmtShort(META.coreRepo.stars);
  elStatCount.textContent = fmtNum(PROJECTS.length);
  elStatStars.textContent = fmtNum(totalStars);
  elStatCore.textContent = fmtNum(META.coreRepo.stars);
  elStatTotal.textContent = META.totalMatchedRepos;
  if (elHeroSnapshot && snapLabel) elHeroSnapshot.textContent = `GITHUB × X 生态精选 · ${snapLabel} 快照`;
  if (elHeroTotalRepos) elHeroTotalRepos.textContent = META.totalMatchedRepos;
  if (elHeroProjectCount) elHeroProjectCount.textContent = `${fmtNum(PROJECTS.length)} 个已核验的真实仓库`;
  if (elHeroCtaLabel) elHeroCtaLabel.textContent = `探索全部 ${fmtNum(PROJECTS.length)} 个项目`;
  if (elHeroCoreStars) elHeroCoreStars.textContent = `★ ${fmtNum(META.coreRepo.stars)}`;
  if (elDirEyebrow) elDirEyebrow.textContent = `FULL ARCHIVE · ${fmtNum(PROJECTS.length)} REPOS`;
  if (elSpotlightSub) elSpotlightSub.textContent = `${BENTO_SPECS.length} 款最具代表性的「不可能这么小、这么快」的 Blood 应用，点击任意卡片打开详情。`;

  function renderBento() {
    elBentoGrid.innerHTML = BENTO_SPECS.map((spec) => {
      const p = PROJECTS.find((item) => item.id === spec.id);
      if (!p) return '';
      return `
        <button type="button" class="bezel-shell bento-card ${spec.span} reveal" data-open-id="${esc(p.id)}">
          <div class="bezel-core">
            <div>
              <div class="bento-top">
                <span class="bento-badge">${esc(spec.label)}</span>
                <span class="bento-stars mono-num">★ ${fmtNum(p.stars)}</span>
              </div>
              <h3 class="bento-title">${esc(p.zhTitle)}</h3>
              <p class="bento-desc">${esc(p.zhDesc)}</p>
            </div>
            ${spec.art}
            <div class="bento-foot">
              <span class="mono-num">${esc(p.fullName)}</span>
              <span class="bento-arrow">查看详情 ↗</span>
            </div>
          </div>
        </button>
      `;
    }).join('');
  }

  function renderPulseBars() {
    const sums = {};
    for (const p of PROJECTS) {
      sums[p.category] = (sums[p.category] || 0) + p.stars;
    }
    const items = META.categories
      .filter((c) => c.id !== 'all')
      .map((c) => ({ ...c, stars: sums[c.id] || 0 }))
      .sort((a, b) => b.stars - a.stars);
    const maxStars = Math.max(...items.map((i) => i.stars), 1);

    elPulseBars.innerHTML = items.map((item) => {
      const ratio = Math.max(0.06, item.stars / maxStars);
      return `
        <button type="button" class="bar-row" data-jump-cat="${esc(item.id)}" role="listitem">
          <span class="bar-label">${esc(item.label)}</span>
          <span class="bar-track"><span class="bar-fill" style="width:${(ratio * 100).toFixed(1)}%;display:block;"></span></span>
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

  function getFiltered() {
    const q = state.query.trim().toLowerCase();
    const list = PROJECTS.filter((p) => {
      if (state.onlyFavs && !state.favorites.has(p.id)) return false;
      if (state.category === '__x__' && p.badge !== '热帖') return false;
      if (state.category !== 'all' && state.category !== '__x__' && p.category !== state.category) return false;
      if (!q) return true;
      return [
        p.zhTitle,
        p.name,
        p.fullName,
        p.owner,
        p.zhDesc,
        p.enDesc,
        p.highlight,
        p.badge,
        catMap[p.category] || '',
        ...(p.topics || []),
      ].join(' ').toLowerCase().includes(q);
    });

    const isOfficial = (p) => p.badge === '官方' || (p.owner || '').toLowerCase() === 'anomalyco';
    if (state.sort === 'stars') {
      list.sort((a, b) => (Number(isOfficial(b)) - Number(isOfficial(a))) || (b.stars - a.stars));
    } else if (state.sort === 'pushed') {
      list.sort((a, b) => b.pushedAt.localeCompare(a.pushedAt) || (Number(isOfficial(b)) - Number(isOfficial(a))) || (b.stars - a.stars));
    } else if (state.sort === 'name') {
      list.sort((a, b) => a.zhTitle.localeCompare(b.zhTitle));
    }
    return list;
  }

  const bookmarkSvg = () => `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>`;

  function badgeHtml(p) {
    const arr = [];
    if (p.badge === '官方') arr.push(`<span class="tag tag-official">官方</span>`);
    else if (p.badge === '热门') arr.push(`<span class="tag tag-hot">热门</span>`);
    else if (p.badge === '热帖') arr.push(`<span class="tag tag-x">X 热帖</span>`);
    if (p.highlight) arr.push(`<span class="tag">${esc(p.highlight)}</span>`);
    arr.push(`<span class="tag">${esc(catMap[p.category] || p.category)}</span>`);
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
      if (elEmptyTitle && elEmptyDesc) {
        if (state.onlyFavs && state.favorites.size === 0) {
          elEmptyTitle.textContent = '你还没有收藏任何项目';
          elEmptyDesc.textContent = '点击任意项目卡片右上角的书签图标，把喜欢的仓库收进这里。';
        } else {
          elEmptyTitle.textContent = '当前筛选下没有匹配项目';
          elEmptyDesc.textContent = '换个关键词，或者回到「全部精选」继续逛。';
        }
      }
      elEmpty.hidden = false;
      return;
    }
    elEmpty.hidden = true;

    elCatalog.innerHTML = list.map((p) => {
      const saved = state.favorites.has(p.id);
      return `
        <article class="card-shell">
          <div class="card-core" data-open-id="${esc(p.id)}">
            <div class="card-head">
              <div class="card-owner">
                <img class="card-avatar" src="${esc(p.avatar)}&s=64" alt="${esc(p.owner)}" loading="lazy" />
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
                <span class="mono-num">${esc(p.pushedAt.slice(5))}</span>
              </div>
              <button type="button" class="card-open" data-open-id="${esc(p.id)}">详情 →</button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  let lastFocusedEl = null;

  function openDrawer(id) {
    const p = PROJECTS.find((item) => item.id === id);
    if (!p) return;
    lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    state.activeProject = p;

    elDrawerBadges.innerHTML = badgeHtml(p);
    elDrawerAvatar.src = `${p.avatar}&s=128`;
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
    elDrawerPushed.textContent = p.pushedAt;

    const topics = p.topics || [];
    elDrawerTopics.innerHTML = topics.map((t) => `<span class="tag mono-num">#${esc(t)}</span>`).join('');
    elDrawerTopics.hidden = topics.length === 0;

    elDrawerClone.textContent = `git clone https://github.com/${p.fullName}.git`;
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
    if (islandNavWrap) {
      navHiddenBeforeDrawer = islandNavWrap.classList.contains('is-hidden');
      islandNavWrap.classList.add('is-hidden');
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
    if (islandNavWrap) {
      islandNavWrap.classList.toggle('is-hidden', navHiddenBeforeDrawer);
    }
    if (typeof syncNavVisibility === 'function') syncNavVisibility();
    if (lastFocusedEl && lastFocusedEl.isConnected) {
      lastFocusedEl.focus({ preventScroll: true });
    }
    lastFocusedEl = null;
  }

  function toggleFavorite(id) {
    if (state.favorites.has(id)) state.favorites.delete(id);
    else state.favorites.add(id);
    saveFavorites();
    renderCatalog();
    syncDrawerFav();
  }

  function resetAll() {
    state.category = 'all';
    state.query = '';
    state.onlyFavs = false;
    elSearchInput.value = '';
    renderCategories();
    renderCatalog();
  }

  // Pointer-tracking hardware sheen on fine-pointer hover devices only
  if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let sheenRaf = 0;
    let lastCard = null;
    let lastX = 0;
    let lastY = 0;
    elCatalog.addEventListener('pointermove', (e) => {
      const card = e.target.closest('.card-shell');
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

  // Scroll Reveal via IntersectionObserver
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
    }, { threshold: 0.08 });
    items.forEach((el) => io.observe(el));
  }

  // Event bindings
  elCategoryTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    state.category = btn.dataset.cat;
    renderCategories();
    renderCatalog();
  });

  elPulseBars.addEventListener('click', (e) => {
    const row = e.target.closest('[data-jump-cat]');
    if (!row) return;
    state.category = row.dataset.jumpCat;
    state.query = '';
    state.onlyFavs = false;
    elSearchInput.value = '';
    renderCategories();
    renderCatalog();
    document.getElementById('directory').scrollIntoView({ behavior: 'smooth' });
  });

  elSearchInput.addEventListener('input', (e) => {
    state.query = e.target.value;
    renderCatalog();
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
    document.getElementById('directory').scrollIntoView({ behavior: 'smooth' });
  });

  if (elDockFavChip) {
    elDockFavChip.addEventListener('click', () => {
      state.onlyFavs = false;
      renderCatalog();
    });
  }

  elResetBtn.addEventListener('click', resetAll);
  elEmptyReset.addEventListener('click', resetAll);

  document.addEventListener('click', (e) => {
    const favBtn = e.target.closest('[data-fav-id]');
    if (favBtn) {
      e.stopPropagation();
      toggleFavorite(favBtn.dataset.favId);
      return;
    }
    const openEl = e.target.closest('[data-open-id]');
    if (openEl) openDrawer(openEl.dataset.openId);
  });

  elDrawerClose.addEventListener('click', closeDrawer);
  elBackdrop.addEventListener('click', closeDrawer);
  elDrawerFavBtn.addEventListener('click', () => {
    if (state.activeProject) toggleFavorite(state.activeProject.id);
  });

  elCopyClone.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(elDrawerClone.textContent);
      elCopyClone.textContent = '已复制';
      setTimeout(() => { elCopyClone.textContent = '复制'; }, 1600);
    } catch {
      elCopyClone.textContent = '请手动复制';
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !elDrawer.hidden) closeDrawer();
    else if (e.key === '/' && document.activeElement !== elSearchInput && elDrawer.hidden) {
      e.preventDefault();
      elSearchInput.focus();
    }
  });

  // Direction-aware auto-hide floating island nav (accumulates delta across slow scrolling)
  const islandNavWrap = document.querySelector('.island-nav-wrap');
  const directorySection = document.getElementById('directory');
  let navHiddenBeforeDrawer = false;
  let suppressNavHideUntil = 0;
  let syncNavVisibility = null;
  if (islandNavWrap && directorySection) {
    let ticking = false;
    let anchorY = window.scrollY;
    syncNavVisibility = () => {
      if (state.activeProject) {
        islandNavWrap.classList.add('is-hidden');
        ticking = false;
        return;
      }
      const curY = window.scrollY;
      const delta = curY - anchorY;
      const dirTop = directorySection.getBoundingClientRect().top;
      if (dirTop > 96 || islandNavWrap.contains(document.activeElement) || Date.now() < suppressNavHideUntil) {
        islandNavWrap.classList.remove('is-hidden');
        anchorY = curY;
      } else if (delta > 12) {
        islandNavWrap.classList.add('is-hidden');
        anchorY = curY;
      } else if (delta < -24) {
        islandNavWrap.classList.remove('is-hidden');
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
    islandNavWrap.addEventListener('focusin', () => islandNavWrap.classList.remove('is-hidden'));
    syncNavVisibility();
  }

  // Render
  renderBento();
  renderPulseBars();
  renderCategories();
  renderCatalog();
  initReveal();
})();
