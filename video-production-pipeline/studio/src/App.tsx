import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { CATALOG, type CatalogEntry } from '../../src/catalog';
import { REGISTRY } from '../../src/registry';
import { SAMPLES as LEGACY_SAMPLES } from './samples';
import { FRED_TEMPLATES, fredPreview } from '../../src/fred/Template';
import { Review } from './Review';
import { Doc } from './Doc';
import { Materials } from './Materials';
import { Voice } from './Voice';

const SAMPLES: Record<string, Record<string, unknown>> = {
  ...LEGACY_SAMPLES,
  ...Object.fromEntries(FRED_TEMPLATES.map(spec => [spec.id, fredPreview(spec)])),
};

const W = 1920;
const H = 1080;
const FPS = 30;
const DURATION = 150;

/** 单个组件渲染崩了不能拖垮整个库 */
class Boundary extends React.Component<{ children: React.ReactNode }, { err: string | null }> {
  state = { err: null as string | null };
  static getDerivedStateFromError(e: Error) {
    return { err: e.message };
  }
  render() {
    if (this.state.err) return <div className="placeholder">渲染失败：{this.state.err}</div>;
    return this.props.children;
  }
}

const Thumb: React.FC<{ id: string; props?: Record<string, unknown> }> = ({ id, props }) => {
  const Comp = REGISTRY[id];
  if (!Comp) return <div className="placeholder">缺组件 {id}</div>;
  return (
    <Boundary>
      <Player
        component={Comp}
        durationInFrames={DURATION}
        fps={FPS}
        compositionWidth={W}
        compositionHeight={H}
        initialFrame={45}
        style={{ width: '100%', height: '100%' }}
        acknowledgeRemotionLicense
        inputProps={props ?? SAMPLES[id] ?? {}}
      />
    </Boundary>
  );
};

const Card: React.FC<{ entry: CatalogEntry; onOpen: () => void }> = ({ entry, onOpen }) => {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<PlayerRef>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setNear(true);
      },
      { rootMargin: '320px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="card" onClick={onOpen}>
      <div
        className="thumb"
        ref={host}
        onMouseEnter={() => player.current?.play()}
        onMouseLeave={() => player.current?.pause()}
      >
        {near ? (
          <Boundary>
            <Player
              ref={player}
              component={REGISTRY[entry.id] ?? (() => null)}
              durationInFrames={DURATION}
              fps={FPS}
              compositionWidth={W}
              compositionHeight={H}
              initialFrame={45}
              inputProps={SAMPLES[entry.id] ?? {}}
              loop
              style={{ width: '100%', height: '100%' }}
              acknowledgeRemotionLicense
            />
          </Boundary>
        ) : (
          <div className="placeholder">…</div>
        )}
      </div>
      <div className="meta">
        <div className="idline">
          <span className="id">{entry.id}</span>
          <span className="label">{entry.label}</span>
        </div>
        <p className="desc">{entry.desc}</p>
        <div className="tags">
          {entry.use.map((u) => (
            <span className="tag" key={u}>
              {u}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

const Detail: React.FC<{ entry: CatalogEntry; onClose: () => void }> = ({ entry, onClose }) => {
  const [text, setText] = useState(() => JSON.stringify(SAMPLES[entry.id] ?? {}, null, 2));
  const [applied, setApplied] = useState<Record<string, unknown>>(SAMPLES[entry.id] ?? {});
  const [err, setErr] = useState<string | null>(null);

  const apply = () => {
    try {
      const v = JSON.parse(text || '{}');
      if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error('必须是一个 JSON 对象');
      setApplied(v);
      setErr(null);
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal" onClick={onClose}>
      <div className="panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head">
          <div>
            <div className="idline">
              <span className="id">{entry.id}</span>
              <span className="label">{entry.label}</span>
            </div>
            <p className="desc" style={{ margin: '6px 0 0' }}>
              {entry.desc} · <code style={{ opacity: 0.6 }}>src/{entry.file}</code>
            </p>
          </div>
          <button className="act ghost" onClick={onClose}>
            关闭 (Esc)
          </button>
        </div>
        <div className="panel-body">
          <div style={{ aspectRatio: '16/9', background: '#14141a', borderRadius: 10, overflow: 'hidden' }}>
            <Thumb id={entry.id} props={applied} />
          </div>
          <div>
            <p className="desc" style={{ marginTop: 0 }}>
              props（JSON，改完点应用）
            </p>
            <textarea value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button className="act" onClick={apply}>
                应用
              </button>
              <button
                className="act ghost"
                onClick={() => {
                  setText(JSON.stringify(SAMPLES[entry.id] ?? {}, null, 2));
                  setApplied(SAMPLES[entry.id] ?? {});
                  setErr(null);
                }}
              >
                重置
              </button>
            </div>
            {err ? <div className="err">JSON 错误：{err}</div> : null}
          </div>
        </div>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  const pick = (): 'library' | 'review' | 'doc' | 'shots' | 'assets' | 'motion' | 'materials' =>
    location.hash.startsWith('#/review')
      ? 'review'
      : location.hash.startsWith('#/doc')
        ? 'doc'
        : location.hash.startsWith('#/shots')
          ? 'shots'
          : location.hash.startsWith('#/assets')
            ? 'assets'
            : location.hash.startsWith('#/motion')
              ? 'motion'
              : location.hash.startsWith('#/materials')
                ? 'materials'
                : 'library';
  const [view, setView] = useState<'library' | 'review' | 'doc' | 'shots' | 'assets' | 'motion' | 'materials'>(pick);
  useEffect(() => {
    const onHash = () => setView(pick());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const [q, setQ] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  const [open, setOpen] = useState<CatalogEntry | null>(null);

  const [allTags, setAllTags] = useState(false);
  // 标签按使用频次排序：低频标签堆在顶上只会淹没有用的那几个
  const tags = useMemo(() => {
    const n = new Map<string, number>();
    CATALOG.forEach((c) => c.use.forEach((u) => n.set(u, (n.get(u) ?? 0) + 1)));
    return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([t, c]) => ({ t, c }));
  }, []);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return CATALOG.filter((c) => {
      if (tag && !c.use.includes(tag)) return false;
      if (!t) return true;
      return (
        c.id.toLowerCase().includes(t) ||
        c.label.toLowerCase().includes(t) ||
        c.desc.toLowerCase().includes(t) ||
        c.use.join(' ').toLowerCase().includes(t)
      );
    });
  }, [q, tag]);

  return (
    <div className="wrap">
      <header>
        <div className="nav">
          <button className="chip" data-on={view === 'library'} onClick={() => (location.hash = '#/library')}>
            素材库
          </button>
          <button className="chip" data-on={view === 'review'} onClick={() => (location.hash = '#/review')}>
            验收台
          </button>
          <button className="chip" data-on={view === 'doc'} onClick={() => (location.hash = '#/doc')}>
            完整稿
          </button>
          <button className="chip" data-on={view === 'shots'} onClick={() => (location.hash = '#/shots')}>
            分镜稿
          </button>
          <button className="chip" data-on={view === 'assets'} onClick={() => (location.hash = '#/assets')}>
            素材盘点
          </button>
          <button className="chip" data-on={view === 'motion'} onClick={() => (location.hash = '#/motion')}>
            动效规格
          </button>
          <button className="chip" data-on={view === 'materials'} onClick={() => (location.hash = '#/materials')}>
            素材预览
          </button>
          <button className="chip" data-on={view === 'voice'} onClick={() => (location.hash = '#/voice')}>
            配音
          </button>
        </div>
        {view === 'doc' ? (
          <Doc id="" />
        ) : view === 'shots' ? (
          <Doc id="" field="shots" />
        ) : view === 'assets' ? (
          <Doc id="" field="assets" />
        ) : view === 'motion' ? (
          <Doc id="" field="motion" />
        ) : view === 'materials' ? (
          <Materials />
        ) : view === 'voice' ? (
          <Voice id="" />
        ) : view === 'review' ? (
          <Review id="" />
        ) : (
          <>
            <h1>画面素材库</h1>
            <div className="sub">
              历史库 · {CATALOG.length} 项 · 仅供还原旧工程。新片用 <code>node scripts/find.mjs --all</code> 查精选镜头
            </div>
            <div className="row" style={{ marginBottom: 12 }}>
              <input
                type="search"
                placeholder="搜 id / 名字 / 描述 / 用途，例如「终端」「对比」「terminal」"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <span className="sub" style={{ margin: 0 }}>
                {list.length} / {CATALOG.length}
              </span>
            </div>
            <div className="chips">
              <button className="chip" data-on={tag === null} onClick={() => setTag(null)}>
                全部
              </button>
              {(allTags ? tags : tags.slice(0, 18)).map(({ t, c }) => (
                <button key={t} className="chip" data-on={tag === t} onClick={() => setTag(tag === t ? null : t)}>
                  {t} <span style={{ opacity: 0.45 }}>{c}</span>
                </button>
              ))}
              <button className="chip ghostchip" onClick={() => setAllTags(!allTags)}>
                {allTags ? '收起' : `更多 ${tags.length - 18}`}
              </button>
            </div>
          </>
        )}
      </header>

      {view === 'library' ? (
        list.length === 0 ? (
          <div className="empty">没有匹配的组件。换个词，或者点「全部」。</div>
        ) : (
          <div className="gallery">
            {list.map((e) => (
              <Card key={e.id} entry={e} onOpen={() => setOpen(e)} />
            ))}
          </div>
        )
      ) : null}

      {open ? <Detail entry={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
};
