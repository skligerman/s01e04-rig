import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DigestRow, Night, ReadNight, RunStatus } from './types.js';

type Entry = { at: string; job: string; status: RunStatus; owner: string | null; error?: string };

const statuses: unknown[] = ['ok', 'retry', 'fail'];

// Parse at the edge: a line is an Entry or it is bad.
function parseLine(line: string): Entry | null {
  try {
    const e = JSON.parse(line);
    if (typeof e?.at !== 'string' || typeof e.job !== 'string' || !statuses.includes(e.status)) return null;
    return { at: e.at, job: e.job, status: e.status, owner: typeof e.owner === 'string' ? e.owner : null, error: typeof e.error === 'string' ? e.error : undefined };
  } catch {
    return null;
  }
}

export const readNight: ReadNight = (runsDir, night) => {
  let text: string;
  try {
    text = readFileSync(join(runsDir, `${night}.jsonl`), 'utf8');
  } catch {
    return null;
  }
  const jobs = new Map<string, DigestRow>();
  let bad = 0;
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const e = parseLine(line);
    if (!e) {
      bad++;
      continue;
    }
    const row = jobs.get(e.job);
    jobs.set(e.job, {
      job: e.job,
      owner: e.owner,
      runs: (row?.runs ?? 0) + 1,
      retries: (row?.retries ?? 0) + (e.status === 'retry' ? 1 : 0),
      lastStatus: e.status,
      lastError: e.error ?? null,
      first: row?.first ?? e.at,
      last: e.at,
    });
  }
  const rows = [...jobs.values()].sort((a, b) => (a.job < b.job ? -1 : a.job > b.job ? 1 : 0));
  return { rows, bad } satisfies Night;
};
