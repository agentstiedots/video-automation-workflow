const fs = require('node:fs');
const path = require('node:path');
const {build} = require('esbuild');

async function exportPreview(output, sketch = false) {
  const title = sketch ? "刘大胆 · 像素与手绘" : "刘大胆 · 压键与逐批回落";
  const names = ['paper.png', 'front.svg', 'side.svg', 'inspect.svg', 'reach.svg', 'tap.svg', 'crouch.svg', 'walk-a.svg', 'walk-b.svg'];
  const assets = Object.fromEntries(names.map(name => {
    const mime = name.endsWith('.png') ? 'image/png' : 'image/svg+xml';
    return [name, `data:${mime};base64,${fs.readFileSync(path.join(__dirname, 'public', name)).toString('base64')}`];
  }));
  const bundle = await build({
    stdin: {
      resolveDir: __dirname,
      loader: 'tsx',
      contents: `
        import React from 'react';
        import {createRoot} from 'react-dom/client';
        import {Player} from '@remotion/player';
        import {ToolAction, fps, paperStart, paperLength, previewStart, previewLength} from './tool-action-scene';
        const root = createRoot(document.getElementById('preview'));
        root.render(<Player component={ToolAction} inputProps={{sound:false,offset:${sketch ? 'paperStart' : 'previewStart'},sketch:${sketch}}}
          compositionWidth={1920} compositionHeight={1080} durationInFrames={${sketch ? 'paperLength' : 'previewLength'}}
          fps={fps} controls style={{width:'100%',height:'100%'}}
          ref={player => {
            window.motionPreview = player;
            if (player) {
              document.getElementById('opening').onclick = () => player.seekTo(0);
              document.getElementById('press').onclick = () => player.seekTo(${sketch ? 47 : 142});
            }
          }}/>);
      `,
    },
    bundle: true,
    minify: true,
    write: false,
    define: {'process.env.NODE_ENV': '"production"', '__PACKAGED_ASSETS__': JSON.stringify(assets)},
    plugins: [{
      name: 'portable-scene-assets',
      setup(builder) {
        builder.onLoad({filter: /\/(tool-action-scene|stage)\.tsx$/}, ({path: source}) => ({
          contents: "const packagedAsset = (name) => __PACKAGED_ASSETS__[name] ?? '';\n" +
            fs.readFileSync(source, 'utf8').replace(/\bstaticFile\(/g, 'packagedAsset('),
          loader: 'tsx',
        }));
      },
    }],
  });
  const javascript = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  fs.writeFileSync(output, `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
:root{color-scheme:light;font-family:PingFang SC,system-ui,sans-serif;background:#eef1e8;color:#223a31}
body{margin:0;display:grid;place-content:center;min-height:100svh}
main{width:min(94vw,1280px);padding:24px 0}
h1{font-size:clamp(18px,2.4vw,27px);font-weight:650;margin:0 0 14px}
#preview{aspect-ratio:16/9;border-radius:13px;overflow:hidden;background:#dfe7da;box-shadow:0 18px 62px #1f402e20}
nav{display:flex;gap:9px;margin-top:13px}
button{background:#f9fbf5;border:1px solid #adbcaf;border-radius:8px;padding:7px 12px;color:#223a31;font:inherit;font-size:14px;cursor:pointer}
button:focus-visible{outline:2px solid #2f684c;outline-offset:3px}
</style>
</head>
<body>
<main><h1>${title}</h1>
<div id="preview"></div><nav aria-label="审看片段"><button id="opening" type="button">从头看</button><button id="press" type="button">看点按</button></nav>
</main>
<script>${javascript}</script>
</body></html>`);
}

exportPreview(process.argv[2], process.argv.includes('--sketch')).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
