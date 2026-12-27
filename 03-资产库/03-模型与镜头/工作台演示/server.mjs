import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export async function start() {
  const repo = process.cwd();
  const {launchCanvas,header} = await import(pathToFileURL(path.join(repo,'github-repos/dsh-openui/evals/canvas-runtime.mjs')));
  const {browser,script} = await launchCanvas();
  const scripts = ['models.js','actor.js','liu-dadan-stage.js'];
  const server = http.createServer(async (req,res)=>{
    let route = new URL(req.url,'http://localhost').pathname.slice(1);
    const type = route.endsWith('.css')?'text/css':route.endsWith('.js')?'text/javascript':'text/html';
    res.setHeader('Content-Type',type+'; charset=utf-8');
    if (route==='renderer.js') {res.end(script);return;}
    if(!route || route==='app') route='app.html';
    if (route==='app.html' || route==='style.css' || scripts.includes(route)) {
      res.end(await readFile(path.join(import.meta.dirname,route)));
      return;
    }
    res.statusCode=404;
    res.end('Not found');
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url = 'http://127.0.0.1:'+server.address().port+'/app';
  return {url,browser,close:async()=>{await browser.close();server.close();},header};
}
