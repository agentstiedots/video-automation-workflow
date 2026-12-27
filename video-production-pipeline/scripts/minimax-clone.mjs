#!/usr/bin/env node
/**
 * MiniMax 语音克隆：把一段样本变成你自己的 voice_id
 *
 * 用法：
 *   node scripts/minimax-clone.mjs voice/sample.wav [自定义 voice_id]
 *
 * 需要 .env：
 *   MINIMAX_API_KEY=...
 *   MINIMAX_GROUP_ID=...       # 平台「账户管理 › 基本信息」里的 GroupId
 *
 * 产出：data/voice.json  { voiceId, name, source, createdAt, model }
 * 之后直接：
 *   node scripts/voice-episode.mjs episodes/<期号> --voice <voiceId> --speed 1.0
 *
 * 三个接口（MiniMax v1）：
 *   POST /v1/files/upload?group_id=   multipart，purpose=voice_clone
 *   POST /v1/voice_clone?group_id=    { file_id, voice_id, text }
 *   POST /v1/t2a_v2                   逐句合成（由 voice-episode.mjs 调）
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const BASE = process.env.MINIMAX_BASE ?? 'https://api.minimaxi.com';

/**
 * ⛔ 花钱的接口：MiniMax 每个新音色 ¥9.90（首次合成时扣）。
 *    没有 MINIMAX_ALLOW_CLONE=yes 就直接退出——这是用户明确定的规矩。
 */
if (process.env.MINIMAX_ALLOW_CLONE !== 'yes') {
  console.error('✗ 建音色被拦下：每个新音色 ¥9.90，需要用户明确同意。');
  console.error('  同意后这样跑：MINIMAX_ALLOW_CLONE=yes node scripts/minimax-clone.mjs ...');
  process.exit(9);
}

const sample = process.argv[2] ?? path.join(ROOT, 'voice', 'sample.wav');
const voiceId = process.argv[3] ?? `sevi${Date.now().toString().slice(-6)}`;

function loadEnv() {
  const f = path.join(ROOT, '.env');
  if (!fs.existsSync(f)) return {};
  const out = {};
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
  }
  return out;
}

const env = loadEnv();
const KEY = env.MINIMAX_API_KEY;
const GROUP = env.MINIMAX_GROUP_ID;

if (!KEY) {
  console.error('✗ 缺 MINIMAX_API_KEY（写进 .env）');
  process.exit(1);
}
if (!fs.existsSync(sample)) {
  console.error(`✗ 找不到样本：${sample}`);
  process.exit(1);
}

const q = (p) => (GROUP ? `${p}${p.includes('?') ? '&' : '?'}group_id=${encodeURIComponent(GROUP)}` : p);
const auth = { Authorization: `Bearer ${KEY}` };

async function call(url, init, label) {
  const res = await fetch(url, init);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`${label}: 非 JSON 响应 HTTP ${res.status} → ${text.slice(0, 300)}`);
  }
  const code = json?.base_resp?.status_code;
  if (!res.ok || (code !== undefined && code !== 0)) {
    throw new Error(`${label}: HTTP ${res.status} code=${code} msg=${json?.base_resp?.status_msg ?? text.slice(0, 300)}`);
  }
  return json;
}

const sizeMb = (fs.statSync(sample).size / 1048576).toFixed(1);
console.log(`\n样本：${path.relative(ROOT, sample)}（${sizeMb} MB）`);
console.log(`目标 voice_id：${voiceId}`);
console.log(`GroupId：${GROUP ? '已配置' : '未配置（部分账号要求必填，缺了会报错）'}\n`);

/* 1. 上传样本 */
console.log('1/2 上传样本…');
const form = new FormData();
form.append('purpose', 'voice_clone');
form.append('file', new Blob([fs.readFileSync(sample)], { type: 'audio/wav' }), path.basename(sample));

const up = await call(BASE + q('/v1/files/upload'), { method: 'POST', headers: auth, body: form }, '上传');
const fileId = up?.file?.file_id ?? up?.file_id;
if (!fileId) throw new Error(`上传成功但没拿到 file_id：${JSON.stringify(up).slice(0, 300)}`);
console.log(`   file_id = ${fileId}`);

/* 2. 复刻音色 */
console.log('2/2 复刻音色（通常几十秒到几分钟）…');
const clone = await call(
  BASE + q('/v1/voice_clone'),
  {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ file_id: fileId, voice_id: voiceId }),
  },
  '复刻',
);

const finalId = clone?.voice_id ?? voiceId;
const out = {
  voiceId: finalId,
  name: voiceId,
  source: path.relative(ROOT, sample),
  provider: 'minimax',
  model: 'speech-02-hd',
  createdAt: new Date().toISOString(),
};
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'data', 'voice.json'), JSON.stringify(out, null, 2), 'utf8');

console.log(`\n✓ 克隆完成：${finalId}`);
console.log(`✓ data/voice.json 已写入`);
console.log(`\n下一步：\n  node scripts/voice-episode.mjs episodes/helix-foundry --voice ${finalId} --speed 1.0\n`);
