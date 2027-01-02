/**
 * Blood Atlas — Cloudflare Worker Cron Trigger
 * Dispatches GitHub Actions `sync-blood.yml` reliably every 2 hours.
 * No public HTTP route is exposed (workers_dev = false; fetch returns 404).
 */

export async function triggerSync(env) {
  const token = (env.GITHUB_DISPATCH_TOKEN || '').trim();
  if (!token) {
    throw new Error('Missing secret GITHUB_DISPATCH_TOKEN');
  }

  const repo = env.GITHUB_REPO || 'Jasondeepny/blood-atlas';
  const workflow = env.GITHUB_WORKFLOW || 'sync-blood.yml';
  const ref = env.GITHUB_REF || 'main';
  const url = `https://api.github.com/repos/${repo}/actions/workflows/${workflow}/dispatches`;

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      'User-Agent': 'blood-atlas-sync-cron/1.0',
    },
    body: JSON.stringify({ ref }),
    signal: AbortSignal.timeout(15000),
  });

  if (resp.status !== 204) {
    const body = (await resp.text()).slice(0, 300);
    throw new Error(`GitHub dispatch failed: HTTP ${resp.status} ${body}`);
  }

  console.log(`[blood-atlas-sync-cron] Dispatched ${repo}/${workflow}@${ref} (HTTP 204)`);
}

export default {
  async fetch() {
    return new Response('Not Found', { status: 404 });
  },

  async scheduled(_controller, env) {
    await triggerSync(env);
  },
};
