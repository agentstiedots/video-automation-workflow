#!/usr/bin/env node
/**
 * OpenAI 的声音克隆（从录音创建音色）——先验证账号有没有被放行
 *
 * OpenAI 的「从录音克隆」是白名单功能：普通 key 会直接失败。
 * 这个脚本做三件事，任何一步失败都能立刻判断卡在哪：
 *
 *   1. 读 /v1/models，确认 key 有效
 *   2. 上传「同意书」录音  POST /v1/audio/voice_consents
 *   3. 用同意书 + 样本创建音色 POST /v1/audio/voices (type=audio_sample)
 *
 * 用法：
 *   OPENAI_API_KEY=sk-... node scripts/openai-voice-clone.mjs \
 *     --consent voice/takes/consent.wav --sample ../voice/src/ref-clip.wav --name sevi-openai
 *
 * 同意书必须只有这一句中文（不能多字少字）：
 *   我是此声音的拥有者并授权OpenAI使用此声音创建语音合成模型
 *
 * 成功后写 data/voice-openai.json，可用 scripts/tts-openai.mjs 合成。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const BASE = process.env.OPENAI_BASE ?? 'https://api.openai.com';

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
const KEY = process.env.OPENAI_API_KEY || env.OPENAI_API_KEY;
if (!KEY) {
  console.error('✗ 缺 OPENAI_API_KEY（放 .env 或环境变量）');
  process.exit(1);
}

const args = process.argv.slice(2);
const pick = (f, d) => (args.includes(f) ? args[args.indexOf(f) + 1] : d);
const consent = pick('--consent');
const sample = pick('--sample', path.join(ROOT, '..', 'voice', 'src', 'ref-clip.wav'));
const name = pick('--name', `sevi-openai-${Date.now().toString().slice(-5)}`);
const lang = pick('--lang', 'zh');

if (!consent) {
  console.error('✗ 缺 --consent <同意书录音.wav>（自己念那一句中文）');
  process.exit(1);
}

const auth = { Authorization: `Bearer ${KEY}` };

async function show(label, res) {
  const text = await res.text();
  let j;
  try {
    j = JSON.parse(text);
  } catch {
    j = null;
  }
  const ok = res.ok;
  console.log(`${ok ? '✓' : '✗'} ${label}  HTTP ${res.status}`);
  if (!ok) {
    console.log('  ', (j?.error?.message ?? text).slice(0, 300));
    if (res.status === 403 || res.status === 404) {
      console.log('   → 这通常表示账号没被放行「从录音创建音色」。');
    }
  }
  return { ok, j, status: res.status };
}

/* 1. key 是否有效 */
console.log(`\n① 校验 key`);
const m = await show('GET /v1/models', await fetch(BASE + '/v1/models', { headers: auth }));

/* 2. 上传同意书 */
console.log(`\n② 上传同意书录音：${path.relative(ROOT, consent)}`);
const cf = new FormData();
cf.append('name', `${name}-consent`);
cf.append('language', lang);
cf.append('recording', new Blob([fs.readFileSync(consent)], { type: 'audio/wav' }), path.basename(consent));
const c = await show('POST /v1/audio/voice_consents', await fetch(BASE + '/v1/audio/voice_consents', {
  method: 'POST', headers: auth, body: cf,
}));
const consentId = c.j?.id;
if (!consentId) {
  console.log('\n停在这一步。要么账号没放行，要么同意书录音不合格（必须原句、单人、干净）。');
  process.exit(c.ok ? 3 : 2);
}
console.log(`   consent = ${consentId}`);

/* 3. 创建音色 */
console.log(`\n③ 用样本创建音色：${path.relative(ROOT, sample)}`);
const vf = new FormData();
vf.append('name', name);
vf.append('type', 'audio_sample');
vf.append('audio_sample', new Blob([fs.readFileSync(sample)], { type: 'audio/wav' }), path.basename(sample));
vf.append('consent', consentId);
const v = await show('POST /v1/audio/voices', await fetch(BASE + '/v1/audio/voices', {
  method: 'POST', headers: auth, body: vf,
}));
const voiceId = v.j?.id;
if (!voiceId) {
  console.log('\n同意书过了，但建音色没过。看上面那条 message。');
  process.exit(4);
}

const rec = {
  voiceId,
  name,
  provider: 'openai',
  consent: consentId,
  sample: path.relative(ROOT, sample),
  createdAt: new Date().toISOString(),
};
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'data', 'voice-openai.json'), JSON.stringify(rec, null, 2));

console.log(`\n✓ 建好了：${voiceId}`);
console.log(`✓ data/voice-openai.json`);
console.log(`\n下一步：node scripts/tts-openai.mjs --voice ${voiceId} --text "..." --out out/voice/test.mp3`);
