import { Hono } from 'hono';
import { loadConfig, type RigConfig } from './config.js';
import { readNight } from './digest/read.js';
import { lane } from './lane.js';
import { readStatus } from './status.js';
import { Layout } from './views/layout.js';
import { Digest } from './views/digest.js';
import { StatusBoard } from './views/status.js';

export function createApp(config: RigConfig = loadConfig()) {
  const app = new Hono();

  app.get('/health', (c) => c.json({ ok: true, lane: lane().id }));

  app.get('/', (c) =>
    c.html(
      <Layout title="status" lane={lane()}>
        <StatusBoard status={readStatus(config)} />
      </Layout>,
    ),
  );

  // One read feeds both routes, so page and JSON can't disagree (ADR 0001).
  const night = (runsDir: string, name: string) => (/^\d{4}-\d{2}-\d{2}$/.test(name) ? readNight(runsDir, name) : null);

  app.get('/digest/:night', (c) => {
    const data = night(config.runsDir, c.req.param('night'));
    if (!data) return c.text('no such night', 404);
    return c.html(
      <Layout title={`digest ${c.req.param('night')}`} lane={lane()}>
        <Digest night={c.req.param('night')} data={data} />
      </Layout>,
    );
  });

  app.get('/api/digest/:night', (c) => {
    const data = night(config.runsDir, c.req.param('night'));
    return data ? c.json({ night: c.req.param('night'), ...data }) : c.json({ error: 'no such night' }, 404);
  });

  return app;
}
