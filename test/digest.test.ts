import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

const base = { adapter: 'shim', installed: '2026-10-29T14:06:00+01:00', beatEverySeconds: 60 };
const line = (job: string, status: string, owner: string | null = 'rook') => JSON.stringify({ at: '2026-10-29T01:00:00+01:00', job, status, owner });

function appWith(files: Record<string, string>) {
  const runsDir = mkdtempSync(join(tmpdir(), 'runs-'));
  for (const [night, body] of Object.entries(files)) writeFileSync(join(runsDir, `${night}.jsonl`), body);
  return createApp({ ...base, runsDir });
}

describe('digest', () => {
  it('renders the real night, sorted, and page and JSON agree', async () => {
    const app = createApp({ ...base, runsDir: 'runs' });
    const page = await app.request('/digest/2026-10-28');
    const html = await page.text();
    const json = await (await app.request('/api/digest/2026-10-28')).json();
    expect(page.status).toBe(200);
    expect(json.rows.map((r: { job: string }) => r.job)).toEqual(['digest/render', 'fixtures/refresh', 'lane/sync', 'notes/backup', 'rig/rotate-logs']);
    expect(json.bad).toBe(1);
    const order = json.rows.map((r: { job: string }) => html.indexOf(r.job));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order).not.toContain(-1);
    expect(html).toContain('1 unreadable line skipped');
    expect(html).toContain('—'); // null owner kept
    expect(html).toContain('3 !'); // fixtures/refresh retried 3 times
  });

  it('404s a night with no file', async () => {
    const app = appWith({});
    expect((await app.request('/digest/2026-01-01')).status).toBe(404);
    expect((await app.request('/api/digest/2026-01-01')).status).toBe(404);
    expect((await app.request('/digest/..%2Frig')).status).toBe(404);
  });

  it('says nothing ran for an empty night', async () => {
    const app = appWith({ '2026-02-02': '' });
    const res = await app.request('/digest/2026-02-02');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('nothing ran');
    expect(await (await app.request('/api/digest/2026-02-02')).json()).toEqual({ night: '2026-02-02', rows: [], bad: 0 });
  });

  it('counts bad lines without throwing', async () => {
    const app = appWith({ '2026-03-03': `${line('a', 'ok')}\nnot json\n{"job":1}\n${line('b', 'fail', null)}\n` });
    const json = await (await app.request('/api/digest/2026-03-03')).json();
    expect(json.bad).toBe(2);
    expect(json.rows).toHaveLength(2);
    expect(json.rows[1]).toMatchObject({ job: 'b', owner: null, lastStatus: 'fail' });
  });

  it('board links each night with counts', async () => {
    const html = await (await createApp({ ...base, runsDir: 'runs' }).request('/')).text();
    expect(html).toContain('href="/digest/2026-10-28"');
    expect(html).toContain('href="/digest/2026-10-27"');
  });
});
