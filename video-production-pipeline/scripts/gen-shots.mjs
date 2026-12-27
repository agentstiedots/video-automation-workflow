#!/usr/bin/env node
/**
 * 生成分镜稿（阶段 3 的交付物）
 *
 * 用法：node scripts/gen-shots.mjs episodes/<期号>
 * 产物：episodes/<期号>/shots.md
 *
 * 每个分镜四件事：画面里出现什么、怎么动、加什么特效、素材从哪来。
 * 时间/组件/台词从 manifest 和 timeline 读，所以改完分镜重跑一次就同步。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const epArg = process.argv[2];
if (!epArg) {
  console.error('用法: node scripts/gen-shots.mjs episodes/<期号>');
  process.exit(1);
}
const epDir = path.join(ROOT, epArg);

/** 每镜的画面设计：内容 / 动效 / 特效与素材 */
const NOTES = {
  s01: {
    look: '四格大数字：2142 star、312 fork、24 天、15 个连接器',
    move: '数字从 0 滚到目标值，四格错峰入场（间隔约 80ms），入场后停住',
    fx: '强调色描边 + 全局颗粒扫光；数字是唯一亮色，压住黑底',
  },
  s02: {
    look: '真实节点图：22 个节点、13 条边，左栏标签统计，右栏实体属性',
    move: '窗口内两次推镜换焦点（1.30× → 1.55×），推进落在节点聚集处',
    fx: '窗口装裱（圆角+描边+投影）+ 暗角；实机录屏，不额外加光',
  },
  s03: {
    look: '三层立体斜贴片：Notion / Stripe / Postgres，各带一句互相矛盾的话',
    move: '三层依次抬升，最上层（Notion）高亮，另两层压暗后退',
    fx: '紫色辉光只给最上层；其余层用低饱和灰，形成"谁在说谎"的视觉主张',
  },
  s04: {
    look: '真实界面：21 张表排队，状态从 Queued 往下走，左侧四步流程',
    move: '原速播放真实操作，光标自然移动，不加运镜',
    fx: '浏览器边框 + 窗口装裱；这一镜靠"事情真的在发生"取胜',
  },
  s05: {
    look: '左右对撞：通常做法 vs Helix Foundry，各三条，底部一句结论',
    move: '两侧条目自上而下逐条出现，右侧面板从暗到亮',
    fx: '左冷右暖；底部结论单独一行，字重拉满',
  },
  s06: {
    look: '真实探索器截图 + 两条箭头标注（冲突在这、来源可追）',
    move: '箭头从起点生长到终点，文字跟随箭头末端淡入',
    fx: '标注处压暗 dim 0.5，形成"聚光灯"；箭头用强调色',
  },
  s07: {
    look: '终端窗口：`sed -n 8632,8633p types.pb.go` 与三行源码注释',
    move: '命令逐字打出，输出行逐行落下，末尾光标闪烁',
    fx: '终端底 + 扫描线；整体放大 1.38× 保证字号可读',
  },
  s08: {
    look: '论点在上（它不替你决定 / 但永远记得），下面压一张 Analyst 真实截图',
    move: '标题先出，图片后推入并轻微上浮，落定后不再动',
    fx: '纸白卡片 + 窗口投影；这一镜的亮度跳变是刻意的"换气"',
  },
  s09: {
    look: '真实界面：本体版本页，Drafted by the ontology agent 徽标',
    move: '窗口内轻微推镜（1.26×），停在徽标与摘要处',
    fx: '窗口装裱 + 暗角；不提速，让观众读一眼"这是机器写的"',
  },
  s10: {
    look: '探索器截图 + 括号聚焦一块区域，标注"只报第一个失败的守卫"',
    move: '括号从中心向两侧张开，标注字随后淡入',
    fx: '聚焦区外压暗 0.4；括号用细线，不抢文字',
  },
  s11: {
    look: '两条横条：报出来的问题 20 个 / 你会改的 1 个',
    move: '条形从 0 长到目标值，数字跟着跳，第二条晚 0.3s',
    fx: '第一条用暗红，第二条用强调紫；比例悬殊就是论据',
  },
  s12: {
    look: '代码 diff：`0.0.0.0:3000` 改成 `127.0.0.1:3000`',
    move: '删行先出现并划掉，增行随后落下，高亮一闪',
    fx: '红绿 diff 底；整体放大 1.3× 让一个字符的差别看得见',
  },
  s13: {
    look: '真实连接器页：2 connections / 21 tables / 75,985 records，Synced 状态',
    move: '窗口内推近到统计行（1.28×），停住',
    fx: '窗口装裱；数字是全片"一个人也能用"最硬的证据',
  },
  s14: {
    look: '两根立体柱：15 个源 vs 1 张图，顶部标题与一句注解',
    move: '柱子从底部升起，透明度从 0 到 1，底座先亮',
    fx: '强调紫只给"1 张图"那根；另一根压成灰，形成反差',
  },
  s15: {
    look: 'Analyst 答案区聚焦，标注"只给答案，不给责任"',
    move: '聚焦框从大到小收拢到目标区，缩放 1.2×',
    fx: '圈外压暗；这一镜是批评，画面要克制，不加光效',
  },
  s16: {
    look: '真实答案页：绿色柱状图 + 11 条编号来源',
    move: '原速播放，光标从图表移到来源列表',
    fx: '浏览器边框；靠"有来源"本身说服，不装饰',
  },
  s17: {
    look: '深色结论卡：趋势 / 诚实的成本 / 竞争从能建图转向能维护图',
    move: '三层依次升起，副标题最后淡入，落定后静止 1.5s',
    fx: '全片唯一的"静"，前后都有动效，所以它站得住',
  },
  s18: {
    look: '打字机收尾：诚实还得人来签，末尾光标闪烁',
    move: '逐字打出，打完停在光标上不消失',
    fx: '无背景图，纯黑+颗粒；最后一个字落定时给一记极轻的快门闪',
  },
};

const manifest = JSON.parse(fs.readFileSync(path.join(epDir, 'manifest.json'), 'utf8'));
const tlPath = path.join(epDir, 'audio', 'timeline.json');
const parts = fs.existsSync(tlPath) ? JSON.parse(fs.readFileSync(tlPath, 'utf8')).parts ?? [] : [];

const segs = manifest.segments ?? [];
const total = segs.length ? segs[segs.length - 1].end : 0;

const rows = segs.map((s, i) => {
  const n = NOTES[s.id] ?? { look: '（待补）', move: '（待补）', fx: '（待补）' };
  const line = parts[i];
  const dur = (s.end - s.start).toFixed(1);
  const props = JSON.stringify(s.props ?? {});
  const src = (props.match(/"shots?\/[^"]+\.(png|jpg|mp4)"/) ?? props.match(/"video\/[^"]+\.mp4"/) ?? [''])[0].replace(/"/g, '');
  return { s, i, line, n, dur, src };
});

const md = `# 第 001 期 · 分镜稿

> 阶段 3 交付物。目标片长 ${total.toFixed(1)}s，${segs.length} 镜，平均 ${(total / segs.length).toFixed(1)}s/镜。
> 重新生成：\`node scripts/gen-shots.mjs episodes/helix-foundry\`（时间与台词从 manifest / timeline 读，改完自动同步）

## 一眼看完

| 镜 | 时间 | 组件 | 画面内容 | 动效 | 特效 / 素材 |
| --- | --- | --- | --- | --- | --- |
${rows
  .map(
    ({ s, line, n, dur, src }) =>
      `| **${s.id}** | ${s.start.toFixed(1)}–${s.end.toFixed(1)}s (${dur}s) | \`${s.component}\` | ${n.look} | ${n.move} | ${n.fx}${src ? ` · 素材 \`${src}\`` : ''} |`,
  )
  .join('\n')}

## 逐镜交付说明

${rows
  .map(
    ({ s, line, n, dur, src }) => `### ${s.id} · ${s.component} · ${dur}s
- **台词**：${line ? line.text : '（无配音）'}
- **画面**：${n.look}
- **动效**：${n.move}
- **特效**：${n.fx}
- **素材**：${src ? `\`${src}\`` : '组件内置，不需要外部素材'}
`,
  )
  .join('\n')}

## 素材清单（本片用到的外部文件）

- \`public/shots/hf-explorer.png\` —— 探索器截图（产品自带）
- \`public/shots/hf-analyst.png\` —— Analyst 截图（产品自带）
- \`public/video/hf-graph.mp4\` / \`hf-ontology.mp4\` / \`hf-version.mp4\` / \`hf-connectors.mp4\` / \`hf-answer.mp4\` —— 从官方产品录像切出的 5 段实机录屏
- \`public/video/broll-keyboard.mp4\` —— 背景层（Mixkit 免费素材）
- \`public/voice/full.mp3\` —— MiniMax 复刻配音

## 未解决的

- 配乐还没定（阶段 7）：需要一首无人声的曲子，且要拿到小节时间码用于卡点
- s03 的三层斜贴片文字被透视压扁，可读性差（已在审查里记为"弱"）
`;

fs.writeFileSync(path.join(epDir, 'shots.md'), md, 'utf8');
console.log(`✓ ${path.relative(ROOT, epDir)}/shots.md（${segs.length} 镜）`);
