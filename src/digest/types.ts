export type RunStatus = 'ok' | 'retry' | 'fail';

// One row per job in a night's run log.
export type DigestRow = {
  job: string;
  owner: string | null; // null in the log; the view shows —
  runs: number;
  retries: number;
  lastStatus: RunStatus;
  lastError: string | null;
  first: string; // `at` as logged, offset kept
  last: string;
};

export type Night = { rows: DigestRow[]; bad: number };

// Rows sorted by job, plus the count of lines that didn't parse. null: no file for that night.
export type ReadNight = (runsDir: string, night: string) => Night | null;
