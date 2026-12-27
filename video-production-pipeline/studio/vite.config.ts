import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const epRoot = path.join(repo, 'episodes');

/** 验收台 API：读期目录里的产物、写验收结论 */
function reviewApi() {
  const json = (res, code, body) => {
    res.statusCode = code;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(body));
  };
  const read = (p, fallback = null) => {
    try {
      return fs.readFileSync(p, 'utf8');
    } catch {
      return fallback;
    }
  };
  const list = (dir) => {
    try {
      return fs
        .readdirSync(dir)
        .filter((f) => !f.startsWith('.'))
        .map((f) => {
          const st = fs.statSync(path.join(dir, f));
          return { name: f, size: st.size, dir: st.isDirectory() };
        });
    } catch {
      return [];
    }
  };

  return {
    name: 'review-api',
    configureServer(server) {
      // 媒体直出：/media/episodes/<期号>/out.mp4 → 仓库里的真实文件
      server.middlewares.use('/media', (req, res) => {
        const rel = decodeURIComponent((req.url ?? '').split('?')[0]).replace(/^\/+/, '');
        const file = path.join(repo, rel);
        if (!file.startsWith(repo) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
          res.statusCode = 404;
          return res.end('not found');
        }
        const ext = path.extname(file).toLowerCase();
        const type =
          ext === '.mp4' ? 'video/mp4' :
          ext === '.mp3' ? 'audio/mpeg' :
          ext === '.png' ? 'image/png' :
          ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' :
          'application/octet-stream';
        res.setHeader('Content-Type', type);
        res.setHeader('Accept-Ranges', 'bytes');
        fs.createReadStream(file).pipe(res);
      });

      server.middlewares.use('/api', async (req, res) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const ep = url.searchParams.get('id') || 'helix-foundry';
        const dir = path.join(epRoot, ep);

        // 验收结论写入
        if (req.method === 'POST' && url.pathname === '/review') {
          let raw = '';
          for await (const chunk of req) raw += chunk;
          const body = JSON.parse(raw || '{}');
          const f = path.join(dir, 'review.json');
          const cur = JSON.parse(read(f) ?? '{}');
          cur[body.stage] = { decision: body.decision, at: new Date().toISOString(), note: body.note ?? '' };
          fs.writeFileSync(f, JSON.stringify(cur, null, 2));
          return json(res, 200, { ok: true, review: cur });
        }

        if (url.pathname === '/materials') {
          // 素材预览：检查器产出的报告 + manifest，一起给前端
          const rep = read(path.join(dir, 'asset-report.json'));
          const mf = read(path.join(dir, 'manifest.json'));
          if (!rep) return json(res, 404, { error: '还没跑 check-assets.mjs' });
          return json(res, 200, { report: JSON.parse(rep), manifest: JSON.parse(mf ?? '{}') });
        }

        if (url.pathname === '/voice') {
          const tl = read(path.join(dir, 'audio', 'timeline.json'));
          if (!tl) return json(res, 404, { error: '还没生成配音（audio/timeline.json）' });
          const t = JSON.parse(tl);
          return json(res, 200, { id: ep, voice: t.voice, total: t.total, parts: t.parts ?? [] });
        }

        if (url.pathname === '/episodes') {
          const eps = fs.existsSync(epRoot)
            ? fs
                .readdirSync(epRoot)
                .filter((d) => fs.statSync(path.join(epRoot, d)).isDirectory())
            : [];
          return json(res, 200, eps.map((id) => ({ id })));
        }

        if (url.pathname === '/episode') {
          return json(res, 200, {
            id: ep,
            script: read(path.join(dir, 'script.md'), ''),
            shots: read(path.join(dir, 'shots.md'), ''),
            assets: read(path.join(dir, 'assets.md'), ''),
            motion: read(path.join(dir, 'motion.md'), ''),
            manifest: JSON.parse(read(path.join(dir, 'manifest.json'), '{}') || '{}'),
            timeline: JSON.parse(read(path.join(dir, 'audio', 'timeline.json'), '{}') || '{}'),
            review: JSON.parse(read(path.join(dir, 'review.json'), '{}') || '{}'),
            meta: JSON.parse(read(path.join(dir, 'episode.json'), '{}') || '{}'),
            gate: read(path.join(dir, 'gate.txt'), ''),
            files: {
              shots: list(path.join(repo, 'public', 'shots')),
              video: list(path.join(repo, 'public', 'video')),
              music: list(path.join(repo, 'public', 'music')),
              voice: list(path.join(repo, 'public', 'voice')),
            },
            exists: {
              out: fs.existsSync(path.join(dir, 'out.mp4')),
              voice: fs.existsSync(path.join(repo, 'public', 'voice', 'full.mp3')),
            },
          });
        }

        return json(res, 404, { error: 'unknown api' });
      });
    },
  };
}

export default defineConfig({
  root: here,
  plugins: [react(), reviewApi()],
  publicDir: path.join(repo, 'public'),
  server: {
    port: 5180,
    strictPort: true,
    fs: { allow: [repo] },
  },
  resolve: {
    alias: { '@src': path.join(repo, 'src') },
  },
});
