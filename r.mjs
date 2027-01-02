import {chromium} from 'playwright-core';import {spawn} from 'child_process';import fs from 'fs';import http from 'http';import path from 'path';
const mode=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(process.cwd(),decodeURI(q.url.split('?')[0]));const f2=f.endsWith('/')?f+'index.html':f;if(!fs.existsSync(f2)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.js':'text/javascript','.html':'text/html','.json':'application/json'}[path.extname(f2)]||'application/octet-stream'});r.end(fs.readFileSync(f2))}).listen(0);
const port=srv.address().port;
const b=await chromium.launch({executablePath:process.env.CH||'/opt/pw-browsers/chromium_headless_shell',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-sandbox']});
const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('console',m=>/error|Error/.test(m.text())&&console.log('LOG',m.text().slice(0,600)));p.on('pageerror',e=>console.log('ERR',e.message,e.stack?.slice(0,300)));
await p.goto(`http://127.0.0.1:${port}/`);await p.waitForFunction('window.ready',null,{timeout:120000});
if(mode==='q'){console.log(JSON.stringify(await p.evaluate('Q')));await b.close();process.exit(0)}
const get=async t=>Buffer.from((await p.evaluate(t=>frame(t),t)).split(',')[1],'base64');
if(mode==='still'){for(const t of process.argv.slice(3).map(Number)){const s=Date.now();fs.writeFileSync(`st/${t.toFixed(2).padStart(5,'0')}.jpg`,await get(t));console.log(t,Date.now()-s)}}
else{const [a,z,out]=[+process.argv[3],+process.argv[4],process.argv[5]];const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709:out_range=tv','-video_track_timescale','30000',out+'.tmp.mp4'],{stdio:['pipe','inherit','inherit']});
 for(let i=a;i<z;i++){const d=await get(i/30);if(!ff.stdin.write(d))await new Promise(r=>ff.stdin.once('drain',r))}
 ff.stdin.end();const c=await new Promise(r=>ff.on('close',r));if(c===0)fs.renameSync(out+'.tmp.mp4',out);console.log(out,c)}
await b.close();srv.close();
