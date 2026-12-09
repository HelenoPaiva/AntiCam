import {cp,mkdir,rm,access,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const out=resolve('_site'),vendor=resolve('node_modules/pdfjs-dist');
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
for(const name of ['index.html','style.css','app.mjs','engine.mjs','processor.worker.mjs','assets','examples'])await cp(name,resolve(out,name),{recursive:true});
const dst=resolve(out,'vendor/pdfjs');await mkdir(dst,{recursive:true});
for(const name of ['pdf.min.mjs','pdf.worker.min.mjs'])await cp(resolve(vendor,'build',name),resolve(dst,name));
for(const name of ['cmaps','standard_fonts','wasm','iccs','LICENSE']){try{await access(resolve(vendor,name));}catch{continue;}await cp(resolve(vendor,name),resolve(dst,name),{recursive:true});}
await writeFile(resolve(out,'.nojekyll'),'');console.log('Site estático pronto: _site/');
