
const {chromium}=require('playwright');const fs=require('fs');const {spawn}=require('child_process');
const D=(process.env.OUT||'/tmp/beast-out');fs.mkdirSync(D,{recursive:true});const ALL=(process.argv[2]||'rabbit,polar,tabby,brown').split(',');
if(!process.argv[3]){let t=Date.now();Promise.all(ALL.map(a=>new Promise(r=>spawn(process.execPath,[__filename,a,'one'],{stdio:'inherit'}).on('exit',r)))).then(()=>console.log('all',Date.now()-t))}
else (async()=>{const a=ALL[0];const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>/Driver/.test(m.text())||console.log(m.text()));await p.goto('http://localhost:8123/tools/beast-lab/bake.html');await p.waitForFunction(()=>window.ready);
const sv=(n,u)=>fs.writeFileSync(D+'/'+n+'.webp',Buffer.from(u.split(',')[1],'base64'));
sv(a+'_c',await p.evaluate(a=>still(a,512),a));sv(a+'_a',await p.evaluate(a=>plate(a,512),a));
await b.close()})();
