import {readFile,writeFile,mkdir,mkdtemp,rename,rm,realpath,stat} from 'node:fs/promises'
import {dirname,join,relative,isAbsolute,extname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {plan} from './public/plan.mjs'
import {validId} from './productions.mjs'

const defaultRoot=fileURLToPath(new URL('./data/productions/',import.meta.url))
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  console.log(await produce(process.argv[2]))
}

export async function produce(input,root=defaultRoot,render=fetch){
  if(!input)throw Error('Usage: node produce.mjs path/to/brief.json')
  const dir=await realpath(dirname(resolve(input)))
  const manifest=JSON.parse((await readFile(input,'utf8')).replace(/^\uFEFF/,''))
  const {id,title,scenes,voice='spoken'}=manifest
  if(!validId(id)||typeof id!=='string'||!title?.trim()||!Array.isArray(scenes)||!scenes.length||scenes.length>24||!['silent','spoken'].includes(voice))throw Error('Check id, title, voice and scenes')
  const output=join(root,id)
  if(await stat(output).catch(()=>false))throw Error('Production already exists. Use a new id.')
  const form=new FormData()
  const script=scenes.map(s=>s.text.trim()).join('\n')
  const planned=plan(script)
  if(planned.length!==scenes.length||planned.some((s,i)=>s.text!==scenes[i].text.trim()))throw Error('Use one sentence of up to 18 words per scene, with single spaces.')
  form.set('script',script)
  form.set('voice',voice)
  let size=0
  const assets=[]
  for(const [i,s] of scenes.entries()){
    if(!s.media)continue
    const path=await realpath(resolve(dir,s.media))
    const rel=relative(dir,path)
    const ext=extname(path).toLowerCase()
    const type={'.mp4':'video/mp4','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg'}[ext]
    if(!type||rel.startsWith('..')||isAbsolute(rel))throw Error('Use local images or MP4s inside the production folder.')
    size+=(await stat(path)).size
    if(size>99*1024*1024)throw Error('Media exceeds 99 MiB')
    const name='scene-'+(i+1)+ext
    const bytes=await readFile(path)
    assets.push({name,bytes})
    s.media=name
    form.set('media'+i,new Blob([bytes],{type}),name)
    form.set('text'+i,planned[i].text)
  }
  const reply=await render('http://127.0.0.1:8787/api/render',{method:'POST',headers:{'X-Studio':'render'},body:form,redirect:'error'})
  if(!reply.ok)throw Error(await reply.text())
  const video=Buffer.from(await reply.arrayBuffer())
  if(video.toString('ascii',4,8)!=='ftyp')throw Error('Expected an MP4')
  await mkdir(root,{recursive:true})
  const stage=await mkdtemp(join(root,'.stage-'))
  try{
    const notes=scenes.map((s,i)=>(i+1)+'. '+(s.visual||s.media||'Animated colors')).join('\n')
    await writeFile(join(stage,'info.json'),JSON.stringify({...manifest,script,notes,created:Date.now()},null,2))
    for(const {name,bytes} of assets)await writeFile(join(stage,name),bytes)
    await writeFile(join(stage,'movie.mp4'),video)
    await rename(stage,output)
    return join(output,'movie.mp4')
  }finally{await rm(stage,{recursive:true,force:true})}
}
