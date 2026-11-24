import {execFileSync} from 'node:child_process';
import {cpSync, mkdirSync} from 'node:fs';
import {join, resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const episode='out/smoke';
const target=join(root,episode);
const voice=join(root,'public','voice');
mkdirSync(voice,{recursive:true});
cpSync(join(root,'examples','smoke'),target,{recursive:true});
execFileSync('ffmpeg',['-v','error','-y','-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','3','-af','volume=0.12',join(voice,'smoke.wav')]);
execFileSync(process.execPath,['scripts/pipeline.mjs',episode],{cwd:root,stdio:'inherit'});
