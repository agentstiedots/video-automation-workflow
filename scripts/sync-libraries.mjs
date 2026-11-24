import {execFileSync} from 'node:child_process';
import {cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const locks=JSON.parse(readFileSync(join(root,'libraries.lock.json'),'utf8'));
const cache=join(root,'.cache','libraries');
mkdirSync(cache,{recursive:true});

function loadLibrary({repository,revision}) {
  const name=repository.split('/').at(-1).replace(/\.git$/,'');
  const local=resolve(root,'..',name);
  const checkout=join(cache,name);
  const git=(dir,args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8'}).trim();
  if (existsSync(join(local,'.git')) && git(local,['rev-parse','HEAD'])===revision && !git(local,['status','--porcelain'])) return local;
  if (!existsSync(checkout)) execFileSync('git',['clone','--no-checkout',repository,checkout],{stdio:'inherit'});
  if (git(checkout,['rev-list','--all']).split('\n').includes(revision)===false) git(checkout,['fetch','origin',revision]);
  git(checkout,['checkout','--detach',revision]);
  if (git(checkout,['rev-parse','HEAD'])!==revision) throw new Error(`仓库版本与锁文件不符 ${name}`);
  return checkout;
}

const motion=loadLibrary(locks.motion);
const mascot=loadLibrary(locks.mascot);
const installs=[
  [join(motion,'src'),join(root,'src')],
  [join(motion,'public','textures'),join(root,'public','textures')],
  [join(motion,'public','fixtures'),join(root,'public','fixtures')],
  [join(mascot,'sprites'),join(root,'public','brand','pixel-guide-v3')],
];
for (const [asset,destination] of installs) {
  const staging=destination+'.installing';
  rmSync(staging,{recursive:true,force:true});
  cpSync(asset,staging,{recursive:true});
  rmSync(destination,{recursive:true,force:true});
  renameSync(staging,destination);
}
mkdirSync(join(root,'public','voice'),{recursive:true});
console.log('已同步锁定版本的动效库及像素角色。');
