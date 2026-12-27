import React from 'react';

/**
 * 极简 Markdown 渲染：够用就行。
 * 支持 # 标题、表格、列表、引用、代码块、行内 **粗体** 和 `代码`。
 * 不引依赖，是因为看板只需要读稿，不需要完整解析。
 */
const inline = (s: string): React.ReactNode[] => {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    const t = m[0];
    if (t.startsWith('**')) out.push(<strong key={k++}>{t.slice(2, -2)}</strong>);
    else out.push(<code key={k++}>{t.slice(1, -1)}</code>);
    last = m.index + t.length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
};

export const Markdown: React.FC<{ text: string }> = ({ text }) => {
  const lines = (text ?? '').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // 代码块
    if (line.startsWith('```')) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      i++;
      blocks.push(
        <pre className="md-code" key={key++}>
          {buf.join('\n')}
        </pre>,
      );
      continue;
    }

    // 表格
    if (line.trim().startsWith('|') && lines[i + 1]?.includes('---')) {
      const head = line.split('|').slice(1, -1).map((c) => c.trim());
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(lines[i].split('|').slice(1, -1).map((c) => c.trim()));
        i++;
      }
      blocks.push(
        <div className="md-table-wrap" key={key++}>
          <table className="md-table">
            <thead>
              <tr>
                {head.map((h, j) => (
                  <th key={j}>{inline(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {r.map((c, ci) => (
                    <td key={ci}>{inline(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // 图片（独占一行）：分镜稿靠它把素材直接摆到镜头旁边
    const img = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (img) {
      blocks.push(
        <figure className="md-fig" key={key++}>
          <img src={img[2]} alt={img[1]} loading="lazy" />
          {img[1] ? <figcaption>{img[1]}</figcaption> : null}
        </figure>,
      );
      i++;
      continue;
    }

    // 标题
    if (/^#{1,4}\s/.test(line)) {
      const lvl = line.match(/^#+/)![0].length;
      const txt = line.replace(/^#+\s*/, '');
      const Tag = (lvl <= 1 ? 'h2' : lvl === 2 ? 'h3' : 'h4') as keyof JSX.IntrinsicElements;
      blocks.push(<Tag key={key++}>{inline(txt)}</Tag>);
      i++;
      continue;
    }

    // 引用
    if (line.startsWith('>')) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^>\s?/, ''));
      blocks.push(
        <blockquote className="md-quote" key={key++}>
          {buf.map((b, j) => (
            <div key={j}>{inline(b)}</div>
          ))}
        </blockquote>,
      );
      continue;
    }

    // 列表
    if (/^\s*[-*]\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*]\s/, ''));
      blocks.push(
        <ul className="md-list" key={key++}>
          {items.map((it, j) => (
            <li key={j}>{inline(it)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (line.trim() === '---') {
      blocks.push(<hr key={key++} />);
      i++;
      continue;
    }

    if (line.trim() === '') {
      i++;
      continue;
    }

    blocks.push(<p key={key++}>{inline(line)}</p>);
    i++;
  }

  return <div className="md">{blocks}</div>;
};
