import {studio} from './server.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,unlinkSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

test('draft lifecycle and persistence', async()=>{
  const dir=mkdtempSync(join(tmpdir(),'studio-'))
  const file=join(dir,'test.sqlite')
  let server,url
  async function start(){
    server=studio(file)
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
    url='http://127.0.0.1:'+server.address().port+'/api/projects'
  }
  const stop=()=>new Promise(resolve=>server.close(resolve))
  const list=async()=> (await fetch(url)).json()
  const save=async(p,expected=200)=>{
    const r=await fetch(url+(p.id?'/'+p.id:''),{method:p.id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)})
    assert.equal(r.status,expected)
  }
  await start()
  try{
    assert.equal((await list()).length,3)
    const draft={title:'My video',platform:'TikTok',script:'Hello',cover:2,archived:0}
    await save({...draft,title:' '},400)
    await save(draft)
    const p=(await list())[0]
    await save({...p,script:'Updated!',archived:1})
    await save({...p,updated:-1},409)
    await stop()
    await start()
    const rows=await list()
    assert.equal(rows.length,4)
    assert.equal(rows[0].script,'Updated!')
    assert.equal(rows[0].archived,1)
    await save({...rows[0],archived:0})
    assert.equal((await list())[0].archived,0)
  }finally{
    await stop()
    unlinkSync(file)
    rmdirSync(dir)
  }
})

import {plan,openingTip,duration} from './public/plan.mjs'

test('scene boundaries, long lines and hook tips',()=>{
  assert.deepEqual(plan('   '),[])
  assert.deepEqual(plan('Hello! Next step.\r\nLast part'),[
    {text:'Hello!',start:0,end:0.4},
    {text:'Next step.',start:0.4,end:1.2},
    {text:'Last part',start:1.2,end:2}
  ])
  const long='word '.repeat(38).trim()
  const scenes=plan(long)
  assert.equal(scenes.length,3)
  assert.equal(scenes.map(s=>s.text).join(' '),long)
  assert.equal(duration(long),'0:16')
  assert.match(openingTip('Where are we?'),/question/)
  assert.match(openingTip(long),/shorter/)
})


import {produce} from './produce.mjs'
import {writeFileSync,rmSync} from 'node:fs'

test('production assets, preview seeking, downloads and duplicate protection',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'gallery-'))
  const server=studio(join(dir,'studio.sqlite'))
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  try{
    const url='http://127.0.0.1:'+server.address().port+'/api/productions'
    const input=join(dir,'brief.json')
    const root=join(dir,'productions')
    const bytes=Buffer.from('0000ftypvideo')
    writeFileSync(join(dir,'test.png'),'test')
    writeFileSync(input,JSON.stringify({id:'demo',title:'A test',scenes:[{text:'My script.',media:'test.png'}]}))
    await produce(input,root,async(endpoint,{body})=>{
      assert.equal(body.get('text0'),'My script.')
      assert.equal(await body.get('media0').text(),'test')
      return new Response(bytes)
    })
    await assert.rejects(produce(input,root),/already exists/)
    assert.equal((await (await fetch(url)).json())[0].title,'A test')
    assert.equal(await (await fetch(url+'/demo')).text(),bytes.toString())
    const part=await fetch(url+'/demo',{headers:{range:'bytes=4-7'}})
    assert.equal(part.status,206)
    assert.equal(await part.text(),'ftyp')
    assert.equal((await fetch(url+'/demo',{headers:{range:'bytes=99-'}})).status,416)
    assert.equal((await fetch(url+'/demo/info.json')).status,404)
    assert.equal((await fetch(url+'/demo',{method:'POST'})).status,405)
  }finally{
    await new Promise(resolve=>server.close(resolve))
    rmSync(dir,{recursive:true,force:true})
  }
})
