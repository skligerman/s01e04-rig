import type { Night } from '../digest/types.js';

export function Digest({ night, data }: { night: string; data: Night }) {
  return (
    <>
      <h1>digest · {night}</h1>
      {data.bad > 0 && <p class="warn">{data.bad} unreadable {data.bad === 1 ? 'line' : 'lines'} skipped</p>}
      {data.rows.length === 0 ? (
        <p class="mute">nothing ran</p>
      ) : (
        <table>
          <thead>
            <tr><th>job</th><th>owner</th><th>runs</th><th>retries</th><th>last</th><th>error</th><th>first</th><th>last at</th></tr>
          </thead>
          <tbody>
            {data.rows.map((r) => (
              <tr>
                <td>{r.job}</td>
                <td>{r.owner ?? '—'}</td>
                <td>{r.runs}</td>
                <td class={r.retries >= 3 ? 'warn' : ''}>{r.retries}{r.retries >= 3 && ' !'}</td>
                <td class={r.lastStatus === 'fail' ? 'warn' : ''}>{r.lastStatus}</td>
                <td>{r.lastError ?? '—'}</td>
                <td>{r.first}</td>
                <td>{r.last}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
