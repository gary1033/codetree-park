import {build} from 'esbuild';
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const result=await build({entryPoints:['editor.js'], format:'iife',globalName:'CodeTreeEditor',
  outfile:'../../src/runtime/editor.min.js',bundle:true, minify:true, target:'es2021',
  supported:{'inline-script':false},metafile:true,write:false,charset:'ascii',legalComments:'none'});
// The minifier emits literal tabs and a unit separator in CM's strings.
// Escape them so the embedded JS also survives HTML parsers and CRLF checkouts.
const bundle=result.outputFiles[0];
await writeFile(bundle.path,bundle.text.replace(/\t/g,'\\t').replace(/\x1f/g,'\\x1f'));
const modules=new Set(Object.keys(result.metafile.inputs).filter(p=>p.startsWith('node_modules/'))
  .map(p=>p.split('/').slice(1,p.startsWith('node_modules/@')?3:2).join('/')));
const licenses=[];
for(const name of [...modules].sort()){
  const from='node_modules/'+name+'/';
  const {version}=JSON.parse(await readFile(from+'package.json','utf8'));
  const license=await readFile(from+'LICENSE','utf8');
  licenses.push(name+' '+version+'\n\n'+license.replace(/\r/g,'').replace(/[ \t]+$/gm,'').trim());
}
await writeFile('../../docs/engine/editor-LICENSE.txt',licenses.join('\n\n----------------\n\n')+'\n');
