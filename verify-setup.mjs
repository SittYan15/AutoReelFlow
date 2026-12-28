import {execFileSync} from 'node:child_process'
import {readFile,access} from 'node:fs/promises'
import {produce} from './produce.mjs'
import assert from 'node:assert/strict'

const docker=(...args)=>execFileSync('docker',args,{encoding:'utf8',stdio:['ignore','pipe','inherit']})
const origin='http://127.0.0.1:8787'
const id='circle-check'
const root='data/productions/'+id
const assets='data/work/'+id
const manifest=JSON.parse(await readFile(assets+'/brief.json','utf8'))
const html=await (await fetch(origin)).text()
assert.ok(html.includes('Prepare a ChatGPT brief')&&html.includes('Finished videos'),'Rebuild the studio first')
const exists=await access(root).then(()=>true,()=>false)
if(!exists)await produce(assets+'/brief.json')
const file='movie.mp4'
const local=await readFile(root+'/'+file)
const result=await fetch(origin+'/api/productions')
assert.equal(result.status,200)
const entry=(await result.json()).find(v=>v.id===id)
assert.equal(entry?.title,manifest.title)
const url=origin+'/api/productions/'+id
const slice=await fetch(url,{headers:{range:'bytes=0-31'}})
assert.equal(slice.status,206)
assert.deepEqual(Buffer.from(await slice.arrayBuffer()),local.subarray(0,32))
const full=await fetch(url)
assert.equal(full.status,200)
assert.ok(Buffer.from(await full.arrayBuffer()).equals(local),'Downloaded bytes differ from the export')
const movie='/app/'+root+'/'+file
const exec=(...args)=>docker('compose','exec','-T','studio',...args)
const metadata=JSON.parse(exec('ffprobe','-v','error','-show_streams','-of','json',movie))
const [video,audio]=metadata.streams
assert.deepEqual([video.width,video.height,video.codec_name,audio.codec_name],[720,1280,'h264','aac'])
assert.ok(Number(video.duration)>3&&Math.abs(video.duration-audio.duration)<0.1)
exec('ffmpeg','-v','error','-xerror','-i',movie,'-f','null','-')
const running=docker('ps','--filter','label=com.docker.compose.project=autoreelflow','--filter','label=com.docker.compose.service=ollama','--format','{{.Names}}').trim().split(/\r?\n/)
if(running.includes('autoreelflow-ollama-1'))docker('stop','autoreelflow-ollama-1')
console.log('Verified the production gallery, seeking, download and decoded MP4.',video.duration,'seconds')
