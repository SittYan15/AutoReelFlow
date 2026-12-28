import {dirname,join} from 'node:path'
import {readFile,readdir,stat} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {pipeline} from 'node:stream/promises'

export const validId=id=>/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)

export async function serveProductions(db,req,res,send){
  const root=join(dirname(db),'productions')
  if(!['GET','HEAD'].includes(req.method))return send(405,'Read only')
  if(req.url==='/api/productions'){
    const entries=await readdir(root,{withFileTypes:true}).catch(e=>{
      if(e.code==='ENOENT')return []
      throw e
    })
    const list=[]
    for(const entry of entries){
      const id=entry.name
      if(!entry.isDirectory()||!validId(id))continue
      try{
        const {title,script,notes,created}=JSON.parse(await readFile(join(root,id,'info.json'),'utf8'))
        if((await stat(join(root,id,'movie.mp4'))).isFile())list.push({id,title,script,notes,created})
      }catch{continue}
    }
    return send(200,list.sort((a,b)=>b.created-a.created))
  }
  const id=req.url.slice('/api/productions/'.length)
  if(!req.url.startsWith('/api/productions/')||!validId(id))return send(404,'Unknown production')
  const file=join(root,id,'movie.mp4')
  const size=(await stat(file).catch(()=>null))?.size
  if(!size)return send(404,'Missing video')
  let start=0,end=size-1
  const range=req.headers.range
  if(range){
    const parts=/^bytes=(\d*)-(\d*)$/.exec(range)
    if(parts){
      start=parts[1]?Number(parts[1]):Math.max(size-Number(parts[2]),0)
      if(parts[1]&&parts[2])end=Math.min(end,Number(parts[2]))
    }
    if(!parts||start>end){
      res.writeHead(416,{'Content-Range':'bytes */'+size})
      return res.end()
    }
    res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)
  }
  res.writeHead(range?206:200,{'Content-Type':'video/mp4','Content-Length':end-start+1,'Accept-Ranges':'bytes'})
  if(req.method==='HEAD')return res.end()
  await pipeline(createReadStream(file,{start,end}),res).catch(()=>res.destroy())
}
