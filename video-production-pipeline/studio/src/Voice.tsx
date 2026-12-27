import React, { useEffect, useRef, useState } from 'react';

type Part = {
  no: number;
  text: string;
  file: string;
  start: number;
  end: number;
  sim?: number;
  cer?: number;
  f0?: number | null;
  score?: number;
  hyp?: string;
};

type Data = {
  id: string;
  voice?: string;
  total?: number;
  parts?: Part[];
  error?: string;
};

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/** 声纹相似度：0.95 以上基本听不出；0.90 附近「像但不是」；0.75 以下换人了 */
const simTone = (v?: number) => (v == null ? 'muted' : v >= 0.93 ? 'good' : v >= 0.88 ? 'mid' : 'bad');

export const Voice: React.FC<{ id?: string }> = ({ id = '002-harness2' }) => {
  const [data, setData] = useState<Data | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    fetch(`/api/voice?id=${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then(setData)
      .catch((e) => setData({ id, error: String(e) }));
  }, [id]);

  if (!data) return <div className="empty">读配音…</div>;
  if (data.error) return <div className="empty">还没有配音：{data.error}</div>;

  const parts = data.parts ?? [];
  const avg = parts.length ? parts.reduce((a, p) => a + (p.sim ?? 0), 0) / parts.length : 0;

  const play = (p: Part) => {
    if (!audio.current) audio.current = new Audio();
    if (playing === p.no) {
      audio.current.pause();
      setPlaying(null);
      return;
    }
    audio.current.src = `/media/episodes/${id}/audio/${p.file}`;
    audio.current.onended = () => setPlaying(null);
    audio.current.play();
    setPlaying(p.no);
  };

  return (
    <>
      <h1>配音</h1>
      <div className="sub">
        {data.voice ?? '—'} · {parts.length} 句 · 全长 {fmt(data.total ?? 0)} ·
        平均声纹相似度 <b>{avg.toFixed(3)}</b>（你自己 8 段之间的一致性 0.967）
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 18 }}>
        <div className="sub" style={{ margin: '0 0 8px' }}>整条（按 timeline 拼好的）</div>
        <audio controls style={{ width: '100%' }} src={`/media/episodes/${id}/audio/full.wav`} />
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ textAlign: 'left', opacity: 0.55, fontSize: 12 }}>
            <th style={{ padding: '6px 8px', width: 40 }}>#</th>
            <th style={{ padding: '6px 8px' }}>台词</th>
            <th style={{ padding: '6px 8px', width: 60 }}>时长</th>
            <th style={{ padding: '6px 8px', width: 70 }}>相似</th>
            <th style={{ padding: '6px 8px', width: 60 }}>错字</th>
            <th style={{ padding: '6px 8px', width: 56 }}>试听</th>
          </tr>
        </thead>
        <tbody>
          {parts.map((p) => (
            <tr key={p.no} style={{ borderTop: '1px solid rgba(255,255,255,.08)' }}>
              <td style={{ padding: '8px', opacity: 0.5 }}>{String(p.no).padStart(2, '0')}</td>
              <td style={{ padding: '8px', lineHeight: 1.5 }}>{p.text}</td>
              <td style={{ padding: '8px', opacity: 0.7 }}>{(p.end - p.start).toFixed(1)}s</td>
              <td style={{ padding: '8px' }}>
                <span
                  style={{
                    padding: '1px 7px',
                    borderRadius: 99,
                    fontSize: 12,
                    background:
                      simTone(p.sim) === 'good'
                        ? 'rgba(90,200,140,.16)'
                        : simTone(p.sim) === 'mid'
                          ? 'rgba(230,190,90,.16)'
                          : 'rgba(230,110,110,.16)',
                    color:
                      simTone(p.sim) === 'good' ? '#7fd8a6' : simTone(p.sim) === 'mid' ? '#e8c777' : '#ef8f8f',
                  }}
                >
                  {p.sim?.toFixed(3) ?? '—'}
                </span>
              </td>
              <td style={{ padding: '8px', opacity: p.cer && p.cer > 0.1 ? 1 : 0.6, color: p.cer && p.cer > 0.1 ? '#ef8f8f' : undefined }}>
                {p.cer != null ? p.cer.toFixed(2) : '—'}
              </td>
              <td style={{ padding: '8px' }}>
                <button className="chip" onClick={() => play(p)}>
                  {playing === p.no ? '■' : '▶'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {parts.some((p) => (p.cer ?? 0) > 0.1) ? (
        <div className="sub" style={{ marginTop: 14 }}>
          红色错字 = 转写回头核对发现念错/吞字，该句需要重生成
        </div>
      ) : null}
    </>
  );
};
