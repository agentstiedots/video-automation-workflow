"""从已发布文件夹重建本地片单。只更新目录页，不改成片。"""
from pathlib import Path
from html import escape
from urllib.parse import quote
import json
import re
import subprocess

base = Path(__file__).resolve().parents[2] / 'output'
titles = {
    'liu-dadan-sap-erp': 'AI 时代，为什么 SAP 这家五十多年的老公司，反而越来越赚钱？',
    '2026-12-02 AI 软件验收': '聊到 95 分的方案，怎么做成了 50 分的软件？',
    '2026-12-04 刘大胆自我介绍': '我是刘大胆，把有意思的 AI 跑一遍',
    '2026-12-06 抖音 CLI 实测': 'AI 怎么复盘作品、找回收藏？',
    '2026-12-08 用抖音 CLI 学五种动画': '我用抖音 CLI 翻收藏，学做了五种动画',
    '2026-12-11 纸纹与装订': '同一张纸做的两本书，怎么只翘一本？',
    '2026-11-24 Harness²': '纠正过的 AI，换个任务还记得吗？',
    '2026-11-25 本体与 README': '本体真的不如 README 吗？',
    '2026-12-18 Astra 与马赛克': 'GPT 6.3 Astra 能破解马赛克了？'
}
def url(p):
    return quote(p.relative_to(base).as_posix())

def runtime(p):
    t = subprocess.check_output(['ffprobe','-v','error','-of','json','-show_entries','format=duration',p])
    sec = round(float(json.loads(t)['format']['duration']))
    return f'{sec//60}:{sec%60:02d}'

def priority(p):
    return (not any(s in p.name for s in ['发布版','背景稳镜版','抖音','正式发布版']), '无字幕' in p.name,p.name)

def make(d):
    media = sorted(d.glob('*.mp4'), key=priority)
    covers = sorted(f for f in d.iterdir() if f.suffix.lower() in ['.jpg','.jpeg','.png'])
    if not media or not covers:
        raise ValueError('缺少成片或封面 '+str(d))
    poster = next((p for p in covers if re.search('3[x比]4|竖',p.name) and '主页' not in p.name),covers[0])
    text = next((p for p in [d/'抖音发布原文.txt',d/'发布文案.txt',*d.glob('*文案*')] if p.is_file()),None)
    date = d.name[:10] if re.match(r'^\d{4}-\d\d-\d\d ',d.name) else '已发布'
    name = titles.get(d.name,d.name.removeprefix(date+' '))
    family = 'Foundry' if 'Foundry' in d.name else ('SAP' if 'SAP' in name else '其他')
    label = 'SAP' if family=='SAP' else d.name.removeprefix(date+' ').split(' ')[0]
    detail = ''.join(f'<a href="{url(p)}">{escape(p.name)}</a>' for p in sorted(d.iterdir()) if p.is_file() and not p.name.startswith('.'))
    body = f'<a href="{url(text)}">发布文案</a>' if text else ''
    return f'''<article data-group="{family}" data-title="{escape(d.name+' '+name,quote=True)}">
<a class="poster" href="{url(media[0])}" aria-label="播放 {escape(name,quote=True)}"><img src="{url(poster)}" alt=""><span>▶　{runtime(media[0])}</span></a>
<div class="meta"><b>{escape(label)}</b><time>{date}</time></div>
<h2><a href="{url(media[0])}">{escape(name)}</a></h2>
<footer>{body}<details><summary>全部文件</summary><div>{detail}</div></details></footer></article>'''

folders = [p for p in base.iterdir() if not p.is_symlink() and p.is_dir() and (p.name in titles or re.match(r'^\d{4}-\d\d-\d\d ',p.name))]
cards = [make(d) for d in sorted(folders,key=lambda d: '2026-12-27' if d.name=='liu-dadan-sap-erp' else d.name,reverse=True)]
template = '''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>刘大胆 · 已发布作品</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;max-width:1540px;padding:4vw 5vw 10vw;color:#10213a;background:#f7f9fd;font:15px/1.5 -apple-system,"PingFang SC",sans-serif}header,nav,.meta,footer{display:flex;align-items:center;justify-content:space-between;gap:12px}header{border-bottom:2px solid #14263c;padding-bottom:18px}h1{margin:0;letter-spacing:-.06em;font-size:clamp(26px,3vw,44px)}h1 i{display:inline-block;margin:0 12px;color:#1160d8;font-style:normal}input,button{font:inherit;border:0;color:inherit}input{background:#fff;border:1px solid #cbd7e8;border-radius:8px;padding:10px 14px;max-width:100%}button,summary{cursor:pointer}button{background:transparent;padding:5px 13px;border-radius:25px}button[aria-pressed=true]{background:#125dd5;color:white}nav{margin:24px 0;flex-wrap:wrap;color:#455775}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(226px,100%),1fr));gap:38px 25px}article{display:flex;flex-direction:column;min-width:0}article[hidden]{display:none}a{color:inherit;text-decoration:none}a:hover,summary:hover{color:#105fd3;text-decoration:underline}.poster{position:relative;display:block;aspect-ratio:3/4;border-radius:10px;overflow:hidden;background:#e3ebf5;box-shadow:0 4px 13px #163d6d12}img{width:100%;height:100%;object-fit:contain;display:block}.poster span{position:absolute;bottom:11px;right:11px;background:#0b1c36e3;color:white;border-radius:5px;font:bold 13px/1.4 ui-monospace,monospace;padding:4px 10px}.meta{font-size:13px;margin-top:15px;color:#0b5ac5}time{color:#53637b;font:13px ui-monospace,monospace}h2{font-size:19px;line-height:1.46;margin:8px 0 16px;letter-spacing:-.02em}footer{align-items:baseline;margin-top:auto;border-top:1px solid #d0daea;padding-top:10px;color:#315583;font-size:14px}details{position:relative}details div{position:absolute;right:0;top:26px;z-index:2;border-radius:10px;box-shadow:0 6px 25px #0e224326;background:white;width:min(350px,88vw);padding:10px;max-height:300px;overflow:auto}article:nth-child(1) details div{max-width:80vw}details a{display:block;padding:6px;overflow-wrap:anywhere}details[open]{z-index:3}details[open] div{position:static;width:auto;max-height:none;box-shadow:none;margin-top:8px}footer:has(details[open]){display:block}details[open] summary{margin-top:7px}@media(max-width:640px){header{align-items:stretch;flex-direction:column}main{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 14px}h2{font-size:16px}.meta,footer{font-size:12px;gap:6px;flex-wrap:wrap}time{font-size:11px}button{padding:4px 9px}body{padding-top:26px}}
</style><header><h1>刘大胆<i>/</i>已发布作品</h1><input aria-label="搜索作品" type="search" placeholder="搜索标题或产品"></header>
<nav><div><button aria-pressed="true">全部</button><button>Foundry</button><button>SAP</button><button>其他</button></div><span id="count"></span></nav>
<main>CARDS</main>
<script>
const input=document.querySelector('input'),buttons=[...document.querySelectorAll('button')],cards=[...document.querySelectorAll('article')];
let group='全部';
function render(){
 let n=0;for(const a of cards){a.hidden=(group!=='全部'&&a.dataset.group!==group)||!a.dataset.title.toLowerCase().includes(input.value.trim().toLowerCase());if(!a.hidden)n++}
 document.getElementById('count').textContent=n?'共 '+n+' 期':'没有找到相关作品';
 for(const b of buttons)b.setAttribute('aria-pressed',String(b.textContent===group));
}
for(const b of buttons)b.onclick=()=>{group=b.textContent;render()};input.oninput=render;render();
</script></html>'''
(base/'作品目录.html').write_text(template.replace('CARDS','\n'.join(cards)),encoding='utf-8')
print(len(cards),'期')
