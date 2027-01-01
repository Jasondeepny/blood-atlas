(function () {
  const META = window.BLOOD_META;
  const PROJECTS = window.BLOOD_PROJECTS;
  const FAV_KEY = 'blood_atlas_favorites_v1';
  const THEME_KEY = 'blood_atlas_theme_v1';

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

  // Stats
  const totalStars = PROJECTS.reduce((acc, p) => acc + p.stars, 0);
  elCoreStars.textContent = fmtShort(META.coreRepo.stars);
  elStatCount.textContent = fmtNum(PROJECTS.length);
  elStatStars.textContent = fmtNum(totalStars);
  elStatCore.textContent = fmtNum(META.coreRepo.stars);
  elStatTotal.textContent = META.totalMatchedRepos;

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

    if (state.sort === 'stars') list.sort((a, b) => b.stars - a.stars);
    else if (state.sort === 'pushed') list.sort((a, b) => b.pushedAt.localeCompare(a.pushedAt) || b.stars - a.stars);
    else if (state.sort === 'name') list.sort((a, b) => a.zhTitle.localeCompare(b.zhTitle));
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
    elResetBtn.hidden = !hasFilter;
    elResultsSummary.textContent = state.onlyFavs
      ? `收藏 · ${list.length} 项`
      : `显示 ${list.length} / ${PROJECTS.length}`;

    elCatalog.classList.toggle('is-list', state.view === 'list');
    if (list.length === 0) {
      elCatalog.innerHTML = '';
      elEmpty.hidden = false;
      return;
    }
    elEmpty.hidden = true;

    elCatalog.innerHTML = list.map((p) => {
      const saved = state.favorites.has(p.id);
      return `
        <article class="card-shell">
          <div class="card-core">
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
            <div class="card-body" data-open-id="${esc(p.id)}">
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

  function openDrawer(id) {
    const p = PROJECTS.find((item) => item.id === id);
    if (!p) return;
    state.activeProject = p;

    elDrawerBadges.innerHTML = badgeHtml(p);
    elDrawerAvatar.src = `${p.avatar}&s=128`;
    elDrawerAvatar.alt = p.owner;
    elDrawerRepo.textContent = p.fullName;
    elDrawerTitle.textContent = p.zhTitle;
    elDrawerZh.textContent = p.zhDesc;
    elDrawerEn.textContent = p.enDesc || '暂无英文简介。';
    elDrawerStars.textContent = fmtNum(p.stars);
    elDrawerForks.textContent = fmtNum(p.forks);
    elDrawerLicense.textContent = p.license || '—';
    elDrawerPushed.textContent = p.pushedAt;

    const topics = p.topics || [];
    elDrawerTopics.innerHTML = topics.map((t) => `<span class="tag mono-num">#${esc(t)}</span>`).join('');
    elDrawerTopics.hidden = topics.length === 0;

    elDrawerClone.textContent = `git clone https://github.com/${p.fullName}.git`;
    elCopyClone.textContent = '复制';
    elDrawerGithub.href = p.url;
    elDrawerHomepage.hidden = !p.homepage;
    if (p.homepage) elDrawerHomepage.href = p.homepage;

    syncDrawerFav();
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

  // Pointer-tracking hardware sheen on catalog cards
  elCatalog.addEventListener('pointermove', (e) => {
    const card = e.target.closest('.card-shell');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    card.style.setProperty('--my', `${e.clientY - rect.top}px`);
  });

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
    state.onlyFavs = false;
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
    document.getElementById('directory').scrollIntoView({ behavior: 'smooth' });
  });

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

  // Theme switcher with sliding thumb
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

  // Auto-hide floating island nav once scrolled into/past #directory ("全域应用图鉴")
  const islandNavWrap = document.querySelector('.island-nav-wrap');
  const directorySection = document.getElementById('directory');
  if (islandNavWrap && directorySection) {
    let ticking = false;
    const syncNavVisibility = () => {
      const rect = directorySection.getBoundingClientRect();
      // Hide when the top of "全域应用图鉴" reaches the navbar zone
      islandNavWrap.classList.toggle('is-hidden', rect.top <= 96);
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
    syncNavVisibility();
  }

  // Render
  renderBento();
  renderPulseBars();
  renderCategories();
  renderCatalog();
  initReveal();
})();
