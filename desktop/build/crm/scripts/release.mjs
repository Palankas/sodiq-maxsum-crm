// Run only on the public source tree after checking the code and assets.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
const build=Number(process.argv[2]),notes=process.argv.slice(3).join(' ').trim();
const dir=resolve('../../../updates'),manifest=dir+'/stable.json';
const version=JSON.parse(readFileSync('package.json')).version;
if(!Number.isSafeInteger(build)||build<2026122103||!notes||notes.length>400)throw Error('Specify build and short release notes');
if(existsSync(manifest)&&JSON.parse(readFileSync(manifest)).build>=build)throw Error('Build must increase');
if(!readFileSync('web/index.html','utf8').includes('const seed=Array.from('))throw Error('Use the anonymized public repository');
for(const f of ['build','desk43','rx423','bridge421','test40','ui41','update-test']){
 const r=spawnSync(process.execPath,['scripts/'+f+'.mjs'],{stdio:'inherit'});
 if(r.status!==0)throw Error(f+' failed');
}
const bytes=readFileSync('dist/server/index.js');
if(bytes.length>3000000)throw Error('Oversized package');
const sha256=createHash('sha256').update(bytes).digest('hex');
mkdirSync(dir,{recursive:true});
writeFileSync(dir+'/stable.smupdate',bytes);
writeFileSync(manifest,JSON.stringify({product:'SM-CRM',api:1,version,build,notes,bytes:bytes.length,sha256},null,2)+'\n');
