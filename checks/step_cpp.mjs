// Build-time use of exactly the parser and instrumentation shipped on the page.
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {ctInsert} from '../src/steps/insert.mjs';
const read=path=>gunzipSync(readFileSync(new URL('../src/steps/parser/'+path+'.gz',import.meta.url)));
const {Parser,Language}=await import('data:text/javascript;base64,'+Buffer.from(read('tree-sitter.js').toString().replaceAll('import.meta.url',JSON.stringify(import.meta.url))).toString('base64'));
await Parser.init({wasmBinary:read('tree-sitter.wasm')});
const lang=await Language.load(new Uint8Array(read('tree-sitter-cpp.wasm')));
const parser=new Parser();
parser.setLanguage(lang);
const rows=JSON.parse(readFileSync(0,'utf8'));
for (const [k,code] of Object.entries(rows)){
  const tree=parser.parse(code);
  try {
    process.stdout.write(JSON.stringify([k,ctInsert(tree.rootNode,code,{batch:true})])+'\n');
  } catch(e){
    throw Error(k+' '+e.message);
  } finally {tree.delete()}
}
parser.delete();
