import test from 'node:test'
import assert from 'node:assert/strict'
import {worker} from './worker.mjs'
import {validate,direct,storyboard} from './director.mjs'
const input={mode:'script',text:'Look at Earth. The oceans are moving.',tone:'Cinematic',seconds:15}
test('manual scripts bypass Codex and never use supplied paths',async()=>{
  const story=await direct(validate(input))
  assert.equal(story.scenes.map(s=>s.text).join(' '),input.text)
  assert.equal(story.scenes[1].shot,'wave')
  assert.throws(()=>validate({...input,mode:'run'}))
  assert.throws(()=>validate({...input,seconds:2}))
  assert.throws(()=>validate({...input,text:'a '.repeat(100)}))
  const generated=storyboard(input,{scenes:[{text:'Hello there.',shot:'../file'}]})
  assert.equal(generated.scenes[0].shot,'type')
})
test('worker restricts origins, blocks parallel jobs and supports cancel',async t=>{
  const service=worker(direct,async(story,progress,signal)=>{
    await new Promise(resolve=>signal.addEventListener('abort',resolve,{once:true}))
    signal.throwIfAborted()
  })
  await new Promise(resolve=>service.listen(0,'127.0.0.1',resolve))
  t.after(()=>service.close())
  const url='http://127.0.0.1:'+service.address().port
  const headers={'content-type':'application/json','x-studio':'cinema',origin:'http://127.0.0.1:8787'}
  const options={method:'POST',headers,body:JSON.stringify(input)}
  assert.equal((await fetch(url+'/job',{...options,headers:{...headers,origin:'https://example.org'}})).status,403)
  assert.equal((await fetch(url+'/job',options)).status,202)
  assert.equal((await fetch(url+'/job',options)).status,409)
  await fetch(url+'/cancel',options)
  const job=await (await fetch(url+'/job',{headers})).json()
  assert.equal(job.message,'Production canceled.')
})
