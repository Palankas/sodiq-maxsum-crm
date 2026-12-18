import fs from 'node:fs';
const assets={};
for(const [name,type] of [['v41.js','text/javascript; charset=utf-8'],['v40.js','text/javascript; charset=utf-8'],['index.html','text/html; charset=utf-8'],['ortho-pdf.js','text/javascript; charset=utf-8'],['ortho-chart.js','text/javascript; charset=utf-8'],['report-export.js','text/javascript; charset=utf-8'],['clinic.webp','image/webp'],['favicon.ico','image/x-icon'],['settings.js','text/javascript; charset=utf-8'],['translations.js','text/javascript; charset=utf-8'],['settings.css','text/css; charset=utf-8']])assets['/'+name]={type,data:fs.readFileSync('web/'+name).toString('base64')};
fs.mkdirSync('dist/server',{recursive:true});
fs.cpSync('drizzle','dist/server/drizzle',{recursive:true});
fs.writeFileSync('dist/server/index.js','const ASSETS='+JSON.stringify(assets)+';\n'+fs.readFileSync('worker/staff.js','utf8')+'\n'+fs.readFileSync('worker/v40.js','utf8')+'\n'+fs.readFileSync('worker/settings.js','utf8')+'\n'+fs.readFileSync('worker/index.js','utf8'));
