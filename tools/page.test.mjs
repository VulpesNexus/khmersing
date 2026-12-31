// Runs the browser checks (tools/*.test.html) without a window. They need a web address of their own, since they read and
// clear the saved readings, so a small server on this machine gives them one for as long as they run.
import assert from 'node:assert/strict';
import {existsSync,readFile} from 'node:fs';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {extname,join,normalize} from 'node:path';
import {fileURLToPath} from 'node:url';

const {open,available}=createRequire(import.meta.url)('./browser.js');
const root=fileURLToPath(new URL('../',import.meta.url));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
// The checks of the editor and the expanded edition are kept for local use.
const checks=['saved.test.html','inline-editor.test.html'].filter(name=>existsSync(join(root,'tools',name)));
const pages=checks.flatMap(name=>existsSync(join(root,'work/khmeroman/index.html'))?[name,name+'?local']:[name]);

async function check(page){
  const server=createServer((request,response)=>{
    const path=normalize(join(root,decodeURIComponent(request.url.split('?')[0])));
    readFile(path.startsWith(root)?path:'',(error,data)=>{
      response.writeHead(error?404:200,{'content-type':types[extname(path)]||'application/octet-stream','cache-control':'no-store'});
      response.end(data);
    });
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await open({width:1300,height:1000});
  try {
    await browser.send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/tools/'+page});
    let text='';
    for(let i=0;i<600&&!/^(PASS|FAIL)/.test(text);i++){
      await new Promise(resolve=>setTimeout(resolve,200));
      text=await browser.run("document.querySelector('output')?.textContent.trim()||''").catch(()=>'');
    }
    assert.match(text,/^PASS/,page+': '+text);
    return page+': '+text;
  } finally {
    await browser.close();
    server.close();
  }
}
const outcome=available?(await Promise.all(pages.map(check))).join('\n'):'Page checks skipped: no Edge or Chrome found.';
console.log(outcome);
export default outcome;
