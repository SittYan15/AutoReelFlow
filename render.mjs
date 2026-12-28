import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {plan} from './public/plan.mjs'

const run=promisify(execFile)
const font='/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf'
const palettes=['0x121332:0x6547ca:0x182753','0x062334:0x13847e:0x162242','0x331731:0xbc5064:0x271942']
class InputError extends Error {}
function check(ok,message){if(!ok)throw new InputError(message)}

function lines(text){
  const rows=[]
  for(const token of text.split(' ')){
    for(const word of token.match(/.{1,20}/gu)){
      const last=rows.at(-1)
      if(last&&last.length+word.length<20)rows[rows.length-1]+=' '+word
      else rows.push(word)
    }
  }
  return rows
}

async function compose(form,cwd,signal){
  const script=form.get('script')
  check(typeof script==='string'&&script.trim()&&script.length<=1800,'Use 1–1800 characters for video export.')
  const scenes=plan(script)
  check(scenes.length<=24,'Use at most 24 scenes per export.')
  const muted=form.get('voice')==='silent'
  const options={cwd,signal,timeout:90000,maxBuffer:1024*1024,killSignal:'SIGKILL'}
  const ffmpeg=args=>run('ffmpeg',['-nostdin','-loglevel','error','-y',...args],options)
  const files=[]
  let total=0
  for(const [i,scene] of scenes.entries()){
    const rows=lines(scene.text)
    check(rows.length<=8,'Shorten scene '+(i+1)+' to fit the captions.')
    let seconds=scene.end-scene.start
    let audio=['-f','lavfi','-i','anullsrc=r=48000:cl=mono']
    if(!muted){
      await writeFile(join(cwd,'speech.txt'),scene.text)
      await run('espeak-ng',['-v','en-us','-s','150','-f','speech.txt','-w','speech.wav'],options)
      const {stdout}=await run('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0','speech.wav'],options)
      seconds=Number(stdout)+0.15
      audio=['-i','speech.wav']
    }
    const length=Math.ceil(Math.max(1.5,seconds)*24)/24
    total+=length
    check(total<=180,'Shorten the script to under three minutes.')
    const asset=form.get('media'+i)
    const [a,b,c]=palettes[i%3].split(':')
    let visual=['-f','lavfi','-i',`gradients=s=720x1280:r=24:n=3:speed=0.035:c0=${a}:c1=${b}:c2=${c}`]
    if(asset){
      check(form.get('text'+i)===scene.text,'Scene text changed. Select media again.')
      const type={'video/mp4':'mov','image/jpeg':'jpeg_pipe','image/png':'png_pipe'}
      check(asset.size>0&&Object.hasOwn(type,asset.type),'Choose a valid JPEG, PNG or MP4.')
      await writeFile(join(cwd,'asset'),new Uint8Array(await asset.arrayBuffer()))
      visual=['-protocol_whitelist','file','-f',type[asset.type],...(asset.type==='video/mp4'?['-stream_loop','-1']:['-loop','1']),'-i','asset']
    }
    const filters=['fps=24','scale=720:1280:force_original_aspect_ratio=increase','crop=720:1280','setsar=1',
      'drawbox=x=0:y=0:w=iw:h=ih:color=black@0.21:t=fill',
      'drawbox=x=60:y=130:w=600:h=5:color=white@0.3:t=fill',
      'drawbox=x=60:y=130:w='+Math.round(600*(i+1)/scenes.length)+':h=5:color=white:t=fill',
      'drawtext=fontfile='+font+':text='+String(i+1).padStart(2,'0')+' / '+scenes.length+':fontsize=24:fontcolor=white:x=60:y=85']
    for(const [j,row] of rows.entries()){
      await writeFile(join(cwd,j+'.txt'),row)
      const y=760+(j-(rows.length-1)/2)*65
      const size=Math.min(48,Math.floor(600/[...row].reduce((n,c)=>n+(/[WM@%]/.test(c)?1.16:/[A-Z]/.test(c)?.87:.72),0)))
      filters.push('drawtext=fontfile='+font+':textfile='+j+'.txt:expansion=none:fontsize='+size+':fontcolor=white:box=1:boxcolor=0x08091d@0.80:boxborderw=10:x=(w-text_w)/2:y='+y)
    }
    try{
      await ffmpeg([...visual,...audio,'-map','0:v:0','-map','1:a:0','-vf',filters.join(','),'-af','aresample=48000,apad','-t',String(length),'-c:v','libx264','-threads','4','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-c:a','pcm_s16le','-ac','1',i+'.mkv'])
    }catch(e){
      if(asset&&!signal.aborted)throw new InputError('Could not process scene '+(i+1)+'. Try another image or MP4.')
      throw e
    }
    files.push('file '+i+'.mkv')
  }
  await writeFile(join(cwd,'list.txt'),files.join('\n')+'\n')
  await ffmpeg(['-f','concat','-safe','1','-i','list.txt','-c:v','copy','-c:a','aac','-b:a','128k','-movflags','+faststart','movie.mp4'])
  return readFile(join(cwd,'movie.mp4'))
}

let busy=false
export async function render(req,res,send){
  if(busy)return send(429,'Another video is rendering. Try again shortly.')
  if(!req.headers['content-type']?.startsWith('multipart/form-data;'))return send(400,'Expected an export form.')
  const limit=100*1024*1024
  if(!(Number(req.headers['content-length'])<=limit))return send(413,'Keep the total upload under 100 MB.')
  busy=true
  const controller=new AbortController()
  res.on('close',()=>controller.abort())
  let cwd
  try{
    const chunks=[]
    for await(const chunk of req)chunks.push(chunk)
    const form=await new Response(Buffer.concat(chunks),{headers:{'Content-Type':req.headers['content-type']}}).formData()
    cwd=await mkdtemp(join(tmpdir(),'reel-'))
    const movie=await compose(form,cwd,AbortSignal.any([controller.signal,AbortSignal.timeout(600000)]))
    res.writeHead(200,{'Content-Type':'video/mp4','Content-Length':movie.length,'Cache-Control':'no-store'})
    res.end(movie)
  }catch(e){
    if(res.destroyed)return
    if(e instanceof InputError)return send(400,e.message)
    console.error(e.message)
    send(500,'Export failed. Check the studio Docker logs.')
  }finally{
    busy=false
    if(cwd)await rm(cwd,{recursive:true,force:true}).catch(console.error)
  }
}
