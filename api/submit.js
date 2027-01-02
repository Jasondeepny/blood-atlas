const fs = require('fs');
const path = require('path');

const TARGET_REPO = process.env.GITHUB_TARGET_REPO || 'Jasondeepny/blood-atlas';

const STRICT_GH_URL_RE = /^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9_.-]{1,100})(?:\.git)?\/?$/i;
const SHORTHAND_REPO_RE = /^([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9_.-]{1,100})(?:\.git)?$/;
const RESERVED_OWNERS = new Set([
  'topics', 'search', 'explore', 'settings', 'orgs', 'sponsors', 'features',
  'pricing', 'login', 'signup', 'join', 'marketplace', 'about', 'contact',
  'security', 'enterprise', 'apps', 'collections', 'events', 'trending',
  'notifications', 'pulls', 'issues', 'codespaces', 'copilot', 'site', 'blog',
]);
const SKIP_REPOS = new Set(['anomalyco/blood', 'hashgraph-online/awesome-blood']);

const NOISE_TERMS = [
  'bloodhound', 'active directory', 'bloodborne', 'blood bank', 'donation',
  'glucose', 'retinal', 'biomarker', 'blood pressure', 'blood cell',
  'clocktower', 'medical', 'clinical', 'donor', 'patient', 'diabetes',
  'insulin', 'vascular', 'platelet count', 'hematology', 'bloodmagic',
  'badblood', 'bloodyad', 'bloodbash', 'captain-blood', 'bloodstrike',
  'blood2src', 'awesome-stars', 'github-monthly-rank',
];

const BLOOD_SIGNAL_RE = new RegExp(
  '(?:' +
    '@blood_lang|' +
    '\\bblood[-_]?lang\\b|' +
    '#bloodlang\\b|' +
    'anomalyco/blood\\b|' +
    '\\bblood\\s+language\\b|' +
    '\\bblood[- ](?:native|web|wasm|compiler|runtime|sdk)\\b|' +
    '\\bblood\\s+(?:0\\.\\d|and\\s+metal)\\b|' +
    '\\b(?:written|built|rebuilt|rewritten|ported|implemented|coded|compiled)\\s+(?:from\\s+scratch\\s+)?(?:in|with)\\s+blood\\b|' +
    '\\bpure[- ]blood\\s+(?:implementation|compiler|engine|runtime|library|framework|app|cli|tool|browser|server|client|wasm|sdk|parser|db|database|vm|game|audio|video)\\b' +
  ')',
  'i'
);

const CAT_RULES = [
  ['ai', ['llm', 'gpt', 'whisper', 'asr', 'vad', 'inference', 'agent', 'mcp', 'model', 'autograd', 'neural', 'transformer', 'torch', 'vision', 'ocr', 'dictation']],
  ['games', ['doom', 'quake', 'game', '3d', 'webgpu', 'wgpu', 'terrain', 'minecraft', 'physics', 'graphics', 'renderer']],
  ['browser', ['browser', 'headless', 'playwright', 'scrape', 'crawl', 'remote desktop', 'websocket', 'ngrok', 'bittorrent', 'seo', 'http client', 'graphql']],
  ['creative', ['film', 'video', 'audio', 'sound', 'music', 'spotify', 'youtube', 'photo', 'shader', 'design', 'svg', 'icon', 'iptv', 'media', 'ffmpeg', 'gaussian', 'rgb']],
  ['database', ['database', 'sql', 'clickhouse', 'iceberg', 'olap', 'vector', 'raft', 'geocoder', 'db gui']],
  ['frameworks', ['framework', 'ui library', 'component', 'react', 'workers', 'runtime', 'v8', 'javascript engine', 'beam', 'tui']],
  ['desktop', ['macos', 'windows', 'linux', 'launcher', 'terminal', 'notes', 'obsidian', 'mail', 'file manager', 'disk', 'archive', 'recorder', 'office']],
  ['devtools', ['cli', 'compiler', 'editor', 'ide', 'decompiler', 'vm', 'microvm', 'scanner', 'lint', 'pdf', 'benchmark', 'package manager', 'container', 'dockerfile']],
];

const ALLOWED_ORIGINS = new Set([
  'https://bloodx.markertoown.com',
  'https://blood-atlas-lemon.vercel.app',
]);

// Global queue circuit breakers (works across cold starts because state lives in GitHub Issues)
const MAX_OPEN_SUBMISSIONS = 25;
const MAX_SUBMISSIONS_PER_HOUR = 10;

// Soft per-IP rate limiter & short slug dedupe cache on warm instances
const ipHits = new Map();
const recentSlugs = new Map();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const SLUG_DEDUPE_MS = 2 * 60 * 1000;

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isAllowedOrigin(origin) {
  const isProd = process.env.VERCEL_ENV === 'production';
  if (!origin) return !isProd;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  if (process.env.VERCEL_URL && origin === `https://${process.env.VERCEL_URL}`) return true;
  if (!isProd && /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin)) return true;
  return false;
}

function checkRateLimit(ip) {
  const now = Date.now();
  const prev = (ipHits.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (prev.length >= RATE_MAX) {
    ipHits.set(ip, prev);
    return false;
  }
  prev.push(now);
  ipHits.set(ip, prev);
  if (ipHits.size > 500) {
    for (const [k, v] of ipHits.entries()) {
      if (v.every((ts) => now - ts >= RATE_WINDOW_MS)) ipHits.delete(k);
    }
    if (ipHits.size > 500) {
      const oldestKey = ipHits.keys().next().value;
      if (oldestKey !== undefined) ipHits.delete(oldestKey);
    }
  }
  return true;
}

function parseRepoSlug(raw) {
  let s = String(raw || '').trim();
  if (!s || s.includes('…') || s.includes('...')) return '';
  if (/^github\.com\//i.test(s)) s = `https://${s}`;
  const m = STRICT_GH_URL_RE.exec(s) || SHORTHAND_REPO_RE.exec(s);
  if (!m) return '';
  const owner = m[1];
  const repo = m[2].replace(/\.git$/i, '');
  if (!repo || repo === '.' || repo === '..' || owner.endsWith('-')) return '';
  if (RESERVED_OWNERS.has(owner.toLowerCase())) return '';
  const fn = `${owner}/${repo}`;
  if (SKIP_REPOS.has(fn.toLowerCase())) return '';
  return fn;
}

function guessCategory(desc, topics) {
  const hay = `${desc || ''} ${(topics || []).join(' ')}`.toLowerCase();
  for (const [cat, keys] of CAT_RULES) {
    if (keys.some((k) => hay.includes(k))) return cat;
  }
  return 'devtools';
}

let cachedExisting = null;
function loadExistingRepos() {
  if (cachedExisting && process.env.LOCAL_DRY_RUN !== '1') return cachedExisting;
  const set = new Set();
  const ids = new Set();
  try {
    const filePath = path.join(__dirname, '..', 'data.js');
    const text = fs.readFileSync(filePath, 'utf8');
    const m = text.match(/window\.BLOOD_PROJECTS\s*=\s*(\[[\s\S]*\]);\s*$/);
    if (m) {
      const list = JSON.parse(m[1]);
      for (const p of list) {
        if (p && p.fullName) set.add(String(p.fullName).toLowerCase());
        if (p && p.id) ids.add(String(p.id).toLowerCase());
      }
    }
  } catch {
    // Non-fatal: GitHub precheck/approve still enforces hard dedupe
  }
  cachedExisting = { set, ids };
  return cachedExisting;
}

async function ghFetch(endpoint, token, options = {}) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'blood-atlas-submit-api',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(options.headers || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const resp = await fetch(`https://api.github.com/${endpoint.replace(/^\//, '')}`, {
      ...options,
      headers,
      signal: AbortSignal.timeout(4500),
    });
    let data = null;
    try {
      data = await resp.json();
    } catch {
      data = null;
    }
    return { status: resp.status, ok: resp.ok, data };
  } catch {
    return { status: 0, ok: false, data: null };
  }
}

async function verifyBloodRepo(repo, token) {
  const created = String(repo.created_at || '').slice(0, 10);
  if (created && created < '2026-12-01') {
    return { ok: false, message: `"${repo.full_name}" was created before Blood's public release (${created}).` };
  }
  const fn = String(repo.full_name || '');
  const desc = String(repo.description || '');
  const topics = Array.isArray(repo.topics) ? repo.topics.map(String) : [];
  const hay = `${fn} ${desc} ${topics.join(' ')}`;
  const hayLow = hay.toLowerCase();
  if (NOISE_TERMS.some((n) => hayLow.includes(n))) {
    return { ok: false, message: `"${fn}" does not appear to be a Blood programming language project.` };
  }
  if (BLOOD_SIGNAL_RE.test(hay)) {
    return { ok: true };
  }
  // Fallback 1: check root directory for .blood or blood config files
  const contentsResp = await ghFetch(`repos/${fn}/contents`, token);
  if (contentsResp.ok && Array.isArray(contentsResp.data)) {
    for (const item of contentsResp.data) {
      const name = String((item && item.name) || '').toLowerCase();
      if (name.endsWith('.blood') || ['blood.toml', 'blood.json', 'build.blood', 'main.blood'].includes(name)) {
        return { ok: true };
      }
    }
  }
  // Fallback 2: check README for explicit Blood language mention
  const readmeResp = await ghFetch(`repos/${fn}/readme`, token);
  if (readmeResp.ok && readmeResp.data && typeof readmeResp.data.content === 'string') {
    const text = Buffer.from(readmeResp.data.content, 'base64').toString('utf8').slice(0, 8000);
    if (BLOOD_SIGNAL_RE.test(text)) {
      return { ok: true };
    }
  }
  return {
    ok: false,
    message: `"${fn}" could not be verified as a Blood language project (no Blood signal in description, topics, root .blood files, or README).`,
  };
}

async function readJsonBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > 4096) throw new Error('PAYLOAD_TOO_LARGE');
      return JSON.parse(req.body);
    }
    return req.body;
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    req.on('data', (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > 4096) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'Method not allowed.' });
  }

  const origin = req.headers.origin || '';
  if (!isAllowedOrigin(origin)) {
    return sendJson(res, 403, { ok: false, code: 'forbidden_origin', message: 'Origin not allowed.' });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const code = err && err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
    return sendJson(res, code, { ok: false, code: 'invalid_body', message: 'Invalid JSON request body.' });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return sendJson(res, 400, { ok: false, code: 'invalid_body', message: 'JSON object expected.' });
  }

  // Silent honeypot trap for bots (non-semantic field name avoids password-manager autofill)
  if (String(body.hp_fax_code || '').trim() !== '') {
    return sendJson(res, 200, { ok: true, code: 'accepted' });
  }

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  if (!checkRateLimit(ip)) {
    return sendJson(res, 429, {
      ok: false,
      code: 'rate_limited',
      message: 'Too many submissions from your network. Please try again in 10 minutes.',
    });
  }

  const slug = parseRepoSlug(body.repoUrl);
  if (!slug) {
    return sendJson(res, 400, {
      ok: false,
      code: 'invalid_url',
      message: 'Please enter a valid public GitHub repository URL (e.g. https://github.com/owner/repo).',
    });
  }

  const token = process.env.GITHUB_SUBMIT_TOKEN || process.env.GITHUB_TOKEN || '';
  const isDryRun = process.env.LOCAL_DRY_RUN === '1';
  if (!token && !isDryRun) {
    return sendJson(res, 503, {
      ok: false,
      code: 'not_configured',
      message: 'Submission service is not configured yet. Please contact the maintainer.',
    });
  }

  // 1. Live GitHub repo lookup
  const repoResp = await ghFetch(`repos/${slug}`, token);
  if (!repoResp.ok || !repoResp.data || typeof repoResp.data.full_name !== 'string') {
    const status = repoResp.status === 404 ? 404 : 502;
    return sendJson(res, status, {
      ok: false,
      code: repoResp.status === 404 ? 'repo_not_found' : 'github_error',
      message: repoResp.status === 404
        ? `Repository "${slug}" was not found or is private.`
        : 'Could not verify repository with GitHub right now. Please try again shortly.',
    });
  }

  const repo = repoResp.data;
  const canon = repo.full_name;
  const canonLow = canon.toLowerCase();
  const entryId = canonLow.replace('/', '--');

  if (repo.private || repo.disabled) {
    return sendJson(res, 400, { ok: false, code: 'not_public', message: `"${canon}" is private or disabled.` });
  }
  if (repo.archived) {
    return sendJson(res, 400, { ok: false, code: 'archived', message: `"${canon}" is archived and cannot be listed.` });
  }
  if (repo.fork) {
    return sendJson(res, 400, { ok: false, code: 'fork', message: `"${canon}" is a fork. Please submit original repositories.` });
  }
  if (SKIP_REPOS.has(canonLow)) {
    return sendJson(res, 409, { ok: false, code: 'already_listed', message: `"${canon}" is already featured as a core repository.` });
  }

  // 2. Duplicate check against bundled data.js & recent warm submissions
  const { set, ids } = loadExistingRepos();
  if (set.has(canonLow) || ids.has(entryId)) {
    return sendJson(res, 409, {
      ok: false,
      code: 'already_listed',
      message: `"${canon}" is already listed in Blood Atlas.`,
    });
  }
  const recentIssueNum = recentSlugs.get(canonLow);
  if (recentIssueNum && Date.now() - recentIssueNum.ts < SLUG_DEDUPE_MS) {
    return sendJson(res, 409, {
      ok: false,
      code: 'already_pending',
      message: `"${canon}" is already in the review queue (#${recentIssueNum.num}).`,
    });
  }

  // 3. Pre-issue Blood verification (blocks random-repo spam before touching Issues)
  const bloodCheck = await verifyBloodRepo(repo, token);
  if (!bloodCheck.ok) {
    return sendJson(res, 400, {
      ok: false,
      code: 'not_blood_repo',
      message: bloodCheck.message,
    });
  }

  // 4. Global queue circuit breaker + exact slug duplicate check (fail-closed on GitHub error)
  if (token) {
    const openResp = await ghFetch(`repos/${TARGET_REPO}/issues?state=open&labels=submission&per_page=100`, token);
    if (!openResp.ok || !Array.isArray(openResp.data)) {
      return sendJson(res, 502, {
        ok: false,
        code: 'queue_check_failed',
        message: 'Could not verify the review queue right now. Please try again shortly.',
      });
    }

    const issues = openResp.data.filter((it) => !it.pull_request);
    const exactTitle = `[submit] ${canonLow}`;
    const exactUrlRe = new RegExp(`github\\.com/${escapeRegex(canonLow)}(?:\\.git)?(?:[^a-z0-9_.-]|$)`, 'i');
    const existingIssue = issues.find((it) => {
      const title = String(it.title || '').trim().toLowerCase();
      const text = String(it.body || '');
      return title === exactTitle || exactUrlRe.test(text);
    });
    if (existingIssue) {
      return sendJson(res, 409, {
        ok: false,
        code: 'already_pending',
        message: `"${canon}" is already in the review queue (#${existingIssue.number}).`,
      });
    }

    if (issues.length >= MAX_OPEN_SUBMISSIONS) {
      return sendJson(res, 429, {
        ok: false,
        code: 'queue_full',
        message: 'Review queue is temporarily full. Please try again later.',
      });
    }

    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    const recentCount = issues.filter((it) => Date.parse(it.created_at || '') >= oneHourAgo).length;
    if (recentCount >= MAX_SUBMISSIONS_PER_HOUR) {
      return sendJson(res, 429, {
        ok: false,
        code: 'hourly_limit',
        message: 'Hourly submission quota reached. Please try again shortly.',
      });
    }
  }

  const autoCategory = guessCategory(repo.description || '', Array.isArray(repo.topics) ? repo.topics : []);

  const issueBody = [
    '### GitHub Repository URL',
    '',
    `https://github.com/${canon}`,
    '',
    '### Source',
    '',
    'Submitted directly from Blood Atlas web form (auto-verified & categorized).',
  ].join('\n');

  if (isDryRun) {
    return sendJson(res, 200, {
      ok: true,
      dryRun: true,
      repo: {
        fullName: canon,
        stars: Number(repo.stargazers_count || 0),
        license: (repo.license && repo.license.spdx_id) || '—',
        category: autoCategory,
        description: repo.description || '',
      },
    });
  }

  // 5. Create GitHub Issue labeled "submission"
  const createResp = await ghFetch(`repos/${TARGET_REPO}/issues`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: `[Submit] ${canon}`,
      body: issueBody,
      labels: ['submission'],
    }),
  });

  if (!createResp.ok || !createResp.data) {
    return sendJson(res, 502, {
      ok: false,
      code: 'issue_create_failed',
      message: 'Failed to queue submission right now. Please try again shortly.',
    });
  }

  recentSlugs.set(canonLow, { num: createResp.data.number, ts: Date.now() });
  return sendJson(res, 201, {
    ok: true,
    issueNumber: createResp.data.number,
    repo: {
      fullName: canon,
      stars: Number(repo.stargazers_count || 0),
      category: autoCategory,
    },
  });
};
