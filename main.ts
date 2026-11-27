import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRadar, checkBoard, dataScript, snapshotHash, type Snapshot } from './lib/model.ts';
import { qualityAudit } from './lib/audit.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const root=fileURLToPath(new URL('.',import.meta.url));
function arg(key:string,fallback:string){const i=process.argv.indexOf(`--${key}`);return i>=0?process.argv[i+1]!:fallback}
const input=arg('input',process.env.MAKEFUN_INPUT_DIR||'/input');
const inputFile=input.endsWith('.json')?input:join(input,'snapshot.json');
const out=arg('output',process.env.MAKEFUN_OUTPUT_DIR||'/output');
if(!existsSync(inputFile)){console.error(`Missing snapshot: ${inputFile}`);process.exit(2)}
const raw=readFileSync(inputFile,'utf8'); const snapshot=JSON.parse(raw) as Snapshot;
const radar=buildRadar(snapshot), issue=checkBoard(radar,snapshot);
if(issue){console.error(`Board check failed: ${issue}`);process.exit(1)}
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'board.json'),JSON.stringify({meta:{as_of:radar.as_of,source:'verified sealed snapshot',snapshot_sha256:snapshotHash(raw),watchlist_size:radar.watchlist_size,expansion_size:radar.expansion_size,model:'Category median market-cap/TVL proxy',audit:qualityAudit(radar.rows)},rows:radar.rows},null,2)+'\n');
writeFileSync(join(out,'data.js'),dataScript(radar));
function copyDir(from:string,to:string){mkdirSync(to,{recursive:true});for(const name of readdirSync(from)){if(name.startsWith('.'))continue;const src=join(from,name),dst=join(to,name);if(statSync(src).isFile())copyFileSync(src,dst);else if(statSync(src).isDirectory())copyDir(src,dst)}}
copyDir(join(root,'dashboard'),join(out,'dashboard'));copyDir(join(root,'screenshots'),join(out,'screenshots'));
writeFileSync(join(out,'dossier.json'),buildDossier(out,{text_max_bytes:65536,screenshots:{max:4,max_bytes:524288},dashboard:{max_files:400,max_bytes:4194304}}));
console.log(JSON.stringify({rows:radar.row_count,watchlist:radar.watchlist_size,expansion:radar.expansion_size,peer_global_n:radar.peer_global_count,files:['board.json','data.js','dashboard/','screenshots/','dossier.json']}));
