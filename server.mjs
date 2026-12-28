import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {serveProductions} from './productions.mjs'
import {render} from './render.mjs'

export function studio(file){
  const db=new DatabaseSync(file)
  if (!db.prepare('PRAGMA user_version').get().user_version){
    db.exec(`BEGIN;
      CREATE TABLE projects(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT,script TEXT,platform TEXT,cover INTEGER,archived INTEGER DEFAULT 0,sample INTEGER DEFAULT 0,updated INTEGER);
      PRAGMA user_version=1;`)
    const seed=db.prepare('INSERT INTO projects(title,script,platform,cover,sample,updated) VALUES(?,?,?,?,1,?)')
    const now=Date.now()
    seed.run('Beyond the Peaks','The trail starts in darkness. Above the last trees, a thin band of gold appears. By the time we reach the ridge, the clouds are beneath us.','YouTube Shorts',0,now)
    seed.run('Neon Nights in Tokyo','When the sun goes down, Tokyo gets a second sky. Look down at the pavement after a rainstorm and see the whole city in a puddle.','Instagram Reels',1,now-1)
    seed.run('The Art of Slow Living','Leave your phone in another room. Make your morning coffee by hand. For the first five minutes of today, try doing just one thing.','Facebook Reels',2,now-2)
    db.exec('COMMIT')
  }
  const files={'/':['index.html','text/html'],'/style.css':['style.css','text/css'],'/app.js':['app.js','text/javascript'],'/hero.svg':['hero.svg','image/svg+xml']}
  files['/plan.mjs']=['plan.mjs','text/javascript']
  const server=createServer(async(req,res)=>{
    function send(code,data){
      res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'})
      res.end(JSON.stringify(data))
    }
    try{
      if(!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host)) return send(403,'Local access only')
      if(Object.hasOwn(files,req.url)&&req.method==='GET'){
        const [name,type]=files[req.url]
        const bytes=readFileSync(new URL('./public/'+name,import.meta.url))
        res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Content-Security-Policy':"default-src 'self'; connect-src 'self' http://127.0.0.1:8788; media-src 'self' blob:; img-src 'self' blob:; object-src 'none'; frame-ancestors 'none'"})
        return res.end(bytes)
      }
      if(req.url.startsWith('/api/productions'))return await serveProductions(file,req,res,send)
      if(req.url==='/api/render'&&req.method==='POST'){
        if(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host)return send(403,'Invalid source')
        if(req.headers['x-studio']!=='render')return send(403,'Invalid request')
        return await render(req,res,send)
      }
      const match=req.url.match(/^\/api\/projects(?:\/(\d+))?$/)
      if(!match)return send(404,'Unknown route')
      const id=Number(match[1])
      if(req.method==='GET'&&!match[1])return send(200,db.prepare('SELECT * FROM projects ORDER BY updated DESC,id DESC').all())
      if(req.headers['content-type']!=='application/json'||(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host))return send(403,'Invalid source')
      if(!(req.method==='POST'&&!match[1]||req.method==='PUT'&&id))return send(405,'Invalid method')
      let body=''
      req.setEncoding('utf8')
      for await(const chunk of req){
        body+=chunk
        if(body.length>150000)return send(413,'Draft too large')
      }
      const p=JSON.parse(body)
      if(typeof p?.title!=='string'||!p.title.trim()||p.title.length>100||typeof p.script!=='string'||p.script.length>20000||
        !['YouTube Shorts','Instagram Reels','Facebook Reels','TikTok'].includes(p.platform)||![0,1,2].includes(p.cover)||![0,1].includes(p.archived))return send(400,'Check your project fields')
      const args=[p.title.trim(),p.script,p.platform,p.cover,p.archived,Date.now()]
      if(id){
        const result=db.prepare('UPDATE projects SET title=?,script=?,platform=?,cover=?,archived=?,updated=?,sample=CASE WHEN title=? AND script=? AND platform=? AND cover=? THEN sample ELSE 0 END WHERE id=? AND updated=?').run(...args,...args.slice(0,4),id,p.updated)
        if(!result.changes)return send(409,'Project changed elsewhere. Copy your edits and refresh.')
      }else db.prepare('INSERT INTO projects(title,script,platform,cover,archived,updated) VALUES(?,?,?,?,?,?)').run(...args)
      send(200,true)
    }catch(err){
      if(err instanceof SyntaxError)return send(400,'Invalid JSON')
      console.error(err)
      send(500,'Storage error')
    }
  })
  server.on('close',()=>db.close())
  return server
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  mkdirSync('data',{recursive:true})
  studio('data/studio.sqlite').listen(8787,process.env.HOST||'127.0.0.1',()=>console.log('AutoReelFlow http://127.0.0.1:8787'))
}

