import React, { useEffect, useState } from 'react';
import { Markdown } from './Markdown';

type Field = 'script' | 'shots' | 'assets' | 'motion';
type Data = { id: string; script: string; shots: string; assets: string; motion: string; meta: { title?: string } };
const FILE: Record<Field, string> = { script: 'script.md', shots: 'shots.md', assets: 'assets.md', motion: 'motion.md' };
const NAME: Record<Field, string> = { script: '完整稿', shots: '分镜稿', assets: '素材盘点', motion: '动效规格' };

/** 文稿：把 episodes/<期号>/ 下的 script.md 或 shots.md 原样渲染出来 */
export const Doc: React.FC<{ id?: string; field?: Field }> = ({ id: initial, field = 'script' }) => {
  const [id, setId] = useState(initial ?? '');
  const [eps, setEps] = useState<string[]>([]);
  const [d, setD] = useState<Data | null>(null);

  useEffect(() => {
    fetch('/api/episodes')
      .then((r) => r.json())
      .then((list: { id: string }[]) => {
        const num = (x: string) => Number((x.match(/^(\d+)/) ?? [0, '0'])[1]);
        const ids = list.map((x) => x.id).sort((a, b) => num(a) - num(b) || a.localeCompare(b));
        setEps(ids);
        if (ids.length && (!initial || !ids.includes(initial))) setId(ids[ids.length - 1]);
      })
      .catch(() => {});
  }, [initial]);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/episode?id=${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then(setD)
      .catch(() => {});
  }, [id]);

  return (
    <div className="doc">
      <div className="rv-head" style={{ marginBottom: 16 }}>
        <select
          value={id}
          onChange={(e) => setId(e.target.value)}
          style={{
            background: '#17171d', color: '#f2f2f5', border: '1px solid rgba(255,255,255,.16)',
            borderRadius: 8, padding: '6px 10px', fontFamily: 'inherit', fontSize: 12, marginBottom: 10,
          }}
        >
          {eps.map((e) => (
            <option key={e} value={e}>{e}</option>
          ))}
        </select>
        <div className="sub">
          {NAME[field]} · 来自 <code>episodes/{id}/{FILE[field]}</code>（改文件后刷新即可）
        </div>
      </div>
      {d ? (
        d[field] ? (
          <Markdown text={d[field]} />
        ) : (
          <div className="empty">这一期还没有 {FILE[field]}</div>
        )
      ) : (
        <div className="empty">读取中…</div>
      )}
    </div>
  );
};
