import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const cwd=mkdtempSync(join(tmpdir(),'verify-'))
const run=(cmd,...args)=>execFileSync(cmd,args,{cwd,encoding:'utf8'})
const render=form=>fetch('http://127.0.0.1:8787/api/render',{method:'POST',headers:{'x-studio':'render'},body:form})
try{
  const form=new FormData()
  form.set('script',' ')
  assert.equal((await render(form)).status,400)
  run('ffmpeg','-loglevel','error','-f','lavfi','-i','testsrc2=s=640x360:r=24','-f','lavfi','-i','sine=frequency=880','-t','0.6','clip.mp4')
  run('ffmpeg','-loglevel','error','-f','lavfi','-i','gradients=s=600x800:c0=0xf56842:c1=0x582fb8','-frames:v','1','still.png')
  const lines=['Watch the colors move.','Now the picture stands still.','Three scenes, one local export.']
  form.set('script',lines.join('\n'))
  for(const [i,file,type] of [[0,'clip.mp4','video/mp4'],[1,'still.png','image/png']]){
    form.set('media'+i,new Blob([readFileSync(join(cwd,file))],{type}),file)
    form.set('text'+i,lines[i])
  }
  for(const mode of ['spoken','silent']){
    form.set('voice',mode)
    const r=await render(form)
    if(!r.ok)throw Error(await r.text())
    const bytes=Buffer.from(await r.arrayBuffer())
    writeFileSync(join(cwd,'out.mp4'),bytes)
    const info=JSON.parse(run('ffprobe','-v','error','-show_streams','-of','json','out.mp4'))
    const [v,a]=info.streams
    console.log(mode,v.codec_name,v.width,v.height,v.r_frame_rate,v.duration,a.codec_name,a.duration)
    assert.deepEqual([v.codec_name,v.width,v.height,v.r_frame_rate,a.codec_name],['h264',720,1280,'24/1','aac'])
    assert.ok(+v.duration>5 && Math.abs(v.duration-a.duration)<0.1)
    run('ffmpeg','-v','error','-xerror','-i','out.mp4','-f','null','-')
    const pcm=execFileSync('ffmpeg',['-v','error','-i','out.mp4','-f','s16le','-'],{cwd,maxBuffer:5000000})
    assert.equal(pcm.some(x=>x!==0),mode==='spoken')
    if(mode==='spoken'&&process.env.SAMPLE)writeFileSync(process.env.SAMPLE,bytes,{flag:'wx'})
  }
}finally{rmSync(cwd,{recursive:true,force:true})}
