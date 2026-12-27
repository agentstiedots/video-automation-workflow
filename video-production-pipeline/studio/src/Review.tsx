import React, { useEffect, useMemo, useState } from 'react';

type Seg = {
  id: string;
  start: number;
  end: number;
  component: string;
  props?: Record<string, unknown>;
};
type Part = { no: number; text: string; file: string; start: number; end: number };
type Data = {
  id: string;
  script: string;
  shots: string;
  manifest: { episode?: string; fps?: number; segments?: Seg[]; subtitles?: unknown[]; motionBlur?: boolean };
  timeline: { total?: number; parts?: Part[] };
  review: Record<string, { decision: string; at: string; note?: string }>;
  meta: { title?: string; hook?: string; summary?: string; tags?: string[] };
  files: Record<'shots' | 'video' | 'music' | 'voice', { name: string; size: number }[]>;
  exists: { out: boolean; voice: boolean };
  gate: string;
};

const STAGES = [
  { key: 's1', n: '01', name: '主题' },
  { key: 's2', n: '02', name: '逐字稿' },
  { key: 's3', n: '03', name: '分镜稿 · 提示词' },
  { key: 's4', n: '04', name: '素材' },
  { key: 's5', n: '05', name: '配音' },
  { key: 's6', n: '06', name: '成片' },
  { key: 's7', n: '07', name: '配乐' },
];

const mb = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${(n / 1024).toFixed(0)} KB`);

const shotLine = (s: Seg) => {
  const p = (s.props ?? {}) as Record<string, unknown>;
  const t = p.title ?? p.text ?? p.command ?? p.label ?? '';
  return typeof t === 'string' ? t : '';
};

const Badge: React.FC<{ d?: string }> = ({ d }) => {
  if (d === 'pass') return <span className="badge ok">已通过</span>;
  if (d === 'reject') return <span className="badge bad">已打回</span>;
  return <span className="badge wait">待验收</span>;
};

const Card: React.FC<{
  stage: (typeof STAGES)[number];
  decision?: string;
  onDecide: (stage: string, d: 'pass' | 'reject') => void;
  children: React.ReactNode;
  todo?: string;
}> = ({ stage, decision, onDecide, children, todo }) => (
  <section className="stage">
    <header className="stage-head">
      <div>
        <span className="stage-n">{stage.n}</span>
        <span className="stage-name">{stage.name}</span>
        <Badge d={decision} />
      </div>
      <div className="stage-actions">
        <button className="act ghost" onClick={() => onDecide(stage.key, 'reject')}>
          打回
        </button>
        <button className="act" onClick={() => onDecide(stage.key, 'pass')}>
          通过
        </button>
      </div>
    </header>
    {todo ? <p className="todo">{todo}</p> : null}
    <div className="stage-body">{children}</div>
  </section>
);

export const Review: React.FC<{ id: string }> = ({ id: initial }) => {
  const [id, setId] = useState(initial);
  const [eps, setEps] = useState<string[]>([]);
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/episodes')
      .then((r) => r.json())
      .then((list: { id: string }[]) => {
        const num = (x: string) => Number((x.match(/^(\d+)/) ?? [0, '0'])[1]);
        const ids = list.map((x) => x.id).sort((a, b) => num(a) - num(b) || a.localeCompare(b));
        setEps(ids);
        // 默认打开最新一期（期号最大的）
        if (ids.length && (!initial || !ids.includes(initial))) setId(ids[ids.length - 1]);
      })
      .catch(() => {});
  }, [initial]);

  const load = () =>
    fetch(`/api/episode?id=${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then(setD)
      .catch((e) => setErr(String(e)));

  useEffect(() => {
    load();
  }, [id]);

  const decide = async (stage: string, decision: 'pass' | 'reject') => {
    await fetch(`/api/review?id=${encodeURIComponent(id)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage, decision }),
    });
    load();
  };

  const lines = useMemo(
    () =>
      (d?.script ?? '')
        .split('\n')
        .map((l) => l.match(/^(\d+)\s*\[([\d.]+)s\]\s*(.+)$/))
        .filter(Boolean)
        .map((m) => ({ no: Number(m![1]), sec: Number(m![2]), text: m![3] })),
    [d],
  );

  const segs = d?.manifest?.segments ?? [];
  const total = segs.length ? segs[segs.length - 1].end : 0;
  const chars = lines.reduce((a, l) => a + l.text.length, 0);
  const parts = d?.timeline?.parts ?? [];

  if (err) return <div className="empty">读取失败：{err}</div>;
  if (!d) return <div className="empty">读取中…</div>;

  return (
    <div className="review">
      <div className="rv-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select
            value={id}
            onChange={(e) => setId(e.target.value)}
            style={{ background: '#17171d', color: '#f2f2f5', border: '1px solid rgba(255,255,255,.16)', borderRadius: 8, padding: '6px 10px', fontFamily: 'inherit', fontSize: 12 }}
          >
            {eps.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
          <h2 style={{ margin: 0 }}>{d.meta?.title ?? d.id}</h2>
        </div>
        <div className="sub">
          第 {d.id} 期 · 目标 60–90 秒 · 七步流程，每一步都要你点头
        </div>
      </div>

      <Card stage={STAGES[0]} decision={d.review.s1?.decision} onDecide={decide}>
        <p className="kv">
          <b>标题</b> {d.meta?.title ?? '—'}
        </p>
        <p className="kv">
          <b>钩子</b> {d.meta?.hook ?? '—'}
        </p>
        <p className="kv">
          <b>标签</b> {(d.meta?.tags ?? []).join(' · ') || '—'}
        </p>
        <p className="kv">
          <b>摘要</b> {d.meta?.summary ?? '—'}
        </p>
      </Card>

      <Card
        stage={STAGES[1]}
        decision={d.review.s2?.decision}
        onDecide={decide}
        todo={`${lines.length} 句 · ${chars} 字 · 现片长 ${total.toFixed(1)}s`}
      >
        <div className="script">
          {lines.map((l) => (
            <div className="sline" key={l.no}>
              <span className="sno">{String(l.no).padStart(2, '0')}</span>
              <span className="ssec">{l.sec}s</span>
              <span>{l.text}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card
        stage={STAGES[2]}
        decision={d.review.s3?.decision}
        onDecide={decide}
        todo={`${segs.length} 镜 · 画面设计提示词见 shots.md（内容/动效/特效/素材）`}
      >
        <table className="tbl">
          <thead>
            <tr>
              <th>镜</th>
              <th>时长</th>
              <th>组件</th>
              <th>画面</th>
            </tr>
          </thead>
          <tbody>
            {segs.map((s) => (
              <tr key={s.id}>
                <td className="mono">{s.id}</td>
                <td className="mono">{(s.end - s.start).toFixed(1)}s</td>
                <td className="mono">{s.component}</td>
                <td>{shotLine(s)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card
        stage={STAGES[3]}
        decision={d.review.s4?.decision}
        onDecide={decide}
        todo="截图 / 录屏 / 配乐 / 生图 都在这；缺的会标出来"
      >
        <div className="files">
          {(['shots', 'video', 'music', 'voice'] as const).map((k) => (
            <div key={k}>
              <b>{k}</b> {d.files[k].length ? '' : '（空）'}
              <ul>
                {d.files[k].map((f) => (
                  <li key={f.name}>
                    <span className="mono">{f.name}</span> <span className="dim">{mb(f.size)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <Card
        stage={STAGES[4]}
        decision={d.review.s5?.decision}
        onDecide={decide}
        todo={`${parts.length} 句合成 · 总长 ${(d.timeline.total ?? 0).toFixed(1)}s · 音色 MiniMax 复刻`}
      >
        {d.exists.voice ? <audio controls src={`/media/public/voice/full.mp3`} style={{ width: '100%' }} /> : <p className="dim">还没有音轨</p>}
        <table className="tbl" style={{ marginTop: 12 }}>
          <thead>
            <tr>
              <th>句</th>
              <th>起</th>
              <th>止</th>
              <th>文本</th>
            </tr>
          </thead>
          <tbody>
            {parts.map((p) => (
              <tr key={p.no}>
                <td className="mono">{p.no}</td>
                <td className="mono">{p.start.toFixed(2)}</td>
                <td className="mono">{p.end.toFixed(2)}</td>
                <td>{p.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card
        stage={STAGES[5]}
        decision={d.review.s6?.decision}
        onDecide={decide}
        todo={d.exists.out ? `${total.toFixed(1)}s · 1080p30` : '还没渲染'}
      >
        {d.exists.out ? (
          <video controls src={`/media/episodes/${d.id}/out.mp4`} style={{ width: '100%', borderRadius: 10 }} />
        ) : (
          <p className="dim">还没有成片</p>
        )}
      </Card>

      <Card
        stage={STAGES[6]}
        decision={d.review.s7?.decision}
        onDecide={decide}
        todo={d.files.music.length ? `${d.files.music.length} 首候选` : '还没有配乐：需要你或 Suno 给一首（无人声）'}
      >
        {d.files.music.length ? (
          <ul className="files-list">
            {d.files.music.map((f) => (
              <li key={f.name}>
                <audio controls src={`/media/public/music/${f.name}`} style={{ height: 32 }} /> {f.name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="dim">没有配乐时成片也能出，只是没有人聲以外的氛围。</p>
        )}
      </Card>
    </div>
  );
};
