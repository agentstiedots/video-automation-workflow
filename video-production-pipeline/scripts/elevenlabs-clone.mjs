#!/usr/bin/env node
/**
 * ElevenLabs 声音克隆（IVC，Instant Voice Cloning）
 *
 * 用法：
 *   node scripts/elevenlabs-clone.mjs --sample ../voice/src/ref-44k.wav --name sevi-ivc
 *   node scripts/elevenlabs-clone.mjs --check          # 只看账号：套餐、额度、已有音色
 *
 * 需要 .env：ELEVENLABS_API_KEY=sk_...
 *
 * 三个坑，先说清楚：
 *   1. IVC 要付费档（Free 不开放克隆），Starter $5/月 就有
 *   2. 样本越干净越好；我们的录音底噪 -58dB，所以默认不做降噪——
 *      官方原话：样本没底噪时开降噪「会让质量变差」
 *   3. 样本 30 秒到 3 分钟最稳；我们的 92 秒正好在区间里
 *
 * 产出：data/voice-elevenlabs.json
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const BASE = 'https://api.elevenlabs.io';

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
const KEY = process.env.ELEVENLABS_API_KEY || loadEnv().ELEVENLABS_API_KEY;
if (!KEY) {
  console.error('✗ 缺 ELEVENLABS_API_KEY（写进 .env）');
  process.exit(1);
}

const args = process.argv.slice(2);
const pick = (f, d) => (args.includes(f) ? args[args.indexOf(f) + 1] : d);
const auth = { 'xi-api-key': KEY };

async function api(label, url, init) {
  const res = await fetch(BASE + url, init);
  const text = await res.text();
  let j = null;
  try {
    j = JSON.parse(text);
  } catch {}
  if (!res.ok) {
    const msg = j?.detail?.message ?? j?.detail ?? text.slice(0, 300);
    console.error(`✗ ${label}  HTTP ${res.status}  ${typeof msg === 'string' ? msg : JSON.stringify(msg)}`);
    if (res.status === 401) console.error('   → key 不对或没生效');
    if (res.status === 403) console.error('   → 套餐不够：克隆要 Starter 及以上');
    return { ok: false, j, status: res.status };
  }
  return { ok: true, j };
}

async function showAccount() {
  const u = await api('GET /v1/user', '/v1/user', { headers: auth });
  if (u.ok) {
    const s = u.j?.subscription ?? {};
    console.log(`套餐：${s.tier ?? '?'}   已用 ${s.character_count ?? '?'} / ${s.character_limit ?? '?'} 字符`);
    console.log(`克隆额度：${s.voice_limit ?? '?'} 个音色`);
  }
  const v = await api('GET /v1/voices', '/v1/voices', { headers: auth });
  if (v.ok) {
    const list = v.j?.voices ?? [];
    console.log(`已有音色 ${list.length} 个：`);
    for (const x of list) console.log(`  ${x.voice_id}  ${x.name}  (${x.category})`);
  }
  return u.ok;
}

if (args.includes('--check') || args.length === 0) {
  console.log('查账号…\n');
  await showAccount();
  process.exit(0);
}

const sample = pick('--sample', path.join(ROOT, '..', 'voice', 'src', 'ref-44k.wav'));
const name = pick('--name', `sevi-ivc-${Date.now().toString().slice(-5)}`);
const denoise = args.includes('--denoise');

if (!fs.existsSync(sample)) {
  console.error(`✗ 找不到样本：${sample}`);
  process.exit(1);
}
const mb = (fs.statSync(sample).size / 1048576).toFixed(1);
console.log(`\n样本：${path.relative(ROOT, sample)}（${mb} MB）`);
console.log(`音色名：${name}`);
console.log(`降噪：${denoise ? '开' : '关（样本干净，官方建议关）'}\n`);

console.log('上传样本、建音色…');
const form = new FormData();
form.append('name', name);
form.append('remove_background_noise', String(denoise));
form.append('description', '本人的中文口播声线。样本为 92 秒试音：一人一麦一房间，无填充词。');
form.append('files', new Blob([fs.readFileSync(sample)], { type: 'audio/wav' }), path.basename(sample));

const r = await fetch(`${BASE}/v1/voices/add`, { method: 'POST', headers: auth, body: form });
const text = await r.text();
let j = null;
try {
  j = JSON.parse(text);
} catch {}
if (!r.ok) {
  console.error(`✗ 建音色失败 HTTP ${r.status}`);
  console.error('  ', (j?.detail?.message ?? text).slice(0, 400));
  process.exit(2);
}

const voiceId = j?.voice_id;
if (!voiceId) {
  console.error('✗ 没拿到 voice_id：', text.slice(0, 300));
  process.exit(3);
}

const rec = { provider: 'elevenlabs', voiceId, name, sample: path.relative(ROOT, sample), createdAt: new Date().toISOString() };
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'data', 'voice-elevenlabs.json'), JSON.stringify(rec, null, 2));

console.log(`\n✓ 建好了：${voiceId}`);
console.log(`✓ data/voice-elevenlabs.json`);
console.log(`\n下一步试听：\n  node scripts/tts-elevenlabs.mjs --text "谷歌研究院开源了一个项目，叫 Harness 平方。" --voice ${voiceId}`);
