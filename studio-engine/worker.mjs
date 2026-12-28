import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve,join} from 'node:path'
import {mkdir,writeFile,rename,rm,mkdtemp} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {direct,validate} from './director.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const output=join(root,'data','productions')
const credits=`Earth textures adapted from Solar System Scope, https://www.solarsystemscope.com/textures/ (projection, lighting, color and animation). Piper LibriTTS-R, Yuma Koizumi et al., LibriTTS-R: A Restored Multi-Speaker Text-to-Speech Corpus (2023), https://www.openslr.org/141/. CC BY 4.0 https://creativecommons.org/licenses/by/4.0/`

export async function makeVideo(story,progress,signal,destination=output){
  await mkdir(destination,{recursive:true})
  const stage=await mkdtemp(join(destination,'.render-'))
  const id='short-'+randomUUID()
  try{
    const info={...story,id,created:Date.now(),script:story.scenes.map(s=>s.text).join('\n'),
      notes:story.scenes.map((s,i)=>(i+1)+'. '+s.visual).join('\n')+'\n\n'+story.description+'\n\n'+credits}
    await writeFile(join(stage,'info.json'),JSON.stringify(info,null,2))
    await writeFile(join(stage,'description.txt'),story.title+'\n\n'+story.description+'\n\n'+credits)
    progress('Preparing local renderer')
    await new Promise((done,fail)=>{
      const child=spawn(process.platform==='win32'?'python3.14':'python3',[join(root,'studio-engine','film.py')],{
        cwd:stage,windowsHide:true,signal,timeout:900000,env:{...process.env,PYTHONPATH:join(root,'data','cinema','lib'),PYTHONUTF8:'1'}
      })
      let error=''
      child.stderr.on('data',chunk=>{error=(error+chunk).slice(-1800)})
      createInterface({input:child.stdout}).on('line',line=>progress(line))
      child.on('error',()=>fail(Error('Unable to start the local video renderer. Check Python 3.14.')))
      child.on('close',code=>{
        if(code===0)return done()
        console.error(error)
        fail(Error(error.includes('Too much narration')?'Too much speech. Shorten your script or select a longer duration.':'Rendering failed. Check the cinema assets and Python packages.'))
      })
    })
    signal.throwIfAborted()
    await rename(stage,join(destination,id))
    return id
  }finally{await rm(stage,{force:true,recursive:true,maxRetries:4})}
}

export function worker(planner=direct,renderer=makeVideo){
  let job={state:'idle'}
  let active
  let lastTopic=0
  const server=createServer(async(req,res)=>{
    const origin=req.headers.origin
    res.setHeader('Cache-Control','no-store')
    const send=(code,data)=>{
      res.writeHead(code,{'Content-Type':'application/json'})
      res.end(JSON.stringify(data))
    }
    if(!['http://127.0.0.1:8787','http://localhost:8787'].includes(origin)||req.headers.host!=='127.0.0.1:'+server.address().port)return send(403,'Local studio only')
    res.setHeader('Access-Control-Allow-Origin',origin)
    res.setHeader('Access-Control-Allow-Methods','GET, POST')
    res.setHeader('Access-Control-Allow-Headers','Content-Type, X-Studio')
    if(req.method==='OPTIONS')return send(200,true)
    if(req.url==='/job'&&req.method==='GET')return send(200,job)
    if(req.method!=='POST'||req.headers['x-studio']!=='cinema'||req.headers['content-type']!=='application/json')return send(403,'Invalid request')
    if(req.url==='/cancel'){
      active?.abort()
      return send(200,true)
    }
    if(req.url!=='/job')return send(404,'Unknown route')
    if(active)return send(409,'A video is already in production.')
    let input
    try{
      let body=''
      req.setEncoding('utf8')
      for await(const chunk of req){
        body+=chunk
        if(body.length>16000)return send(413,'Brief too long.')
      }
      input=validate(JSON.parse(body))
    }catch(e){return send(400,e.message)}
    if(active)return send(409,'A video is already in production.')
    if(input.mode==='topic'){
      if(Date.now()-lastTopic<15000)return send(429,'Wait a few seconds before requesting another topic.')
      lastTopic=Date.now()
    }
    active=new AbortController()
    const signal=active.signal
    job={state:'running',message:input.mode==='topic'?'Codex is writing your storyboard':'Planning scenes',started:Date.now()}
    send(202,job)
    try{
      const story=await planner(input,signal)
      signal.throwIfAborted()
      const id=await renderer(story,message=>{job.message=message},signal)
      job={state:'done',title:story.title,id}
    }catch(e){
      job={state:'error',message:signal.aborted?'Production canceled.':e.message.slice(0,220)}
    }finally{active=null}
  })
  return server
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const instance=worker()
  instance.on('error',e=>{if(e.code!=='EADDRINUSE')throw e})
  instance.listen(8788,'127.0.0.1',()=>console.log('AutoReelFlow studio worker ready'))
}
