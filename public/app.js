const $=s=>document.querySelector(s)
const icons={
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 folder:'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z',
 archive:'M2 4h20v5H2z M4 9v11h16V9 M10 13h4',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2l-2 2v1 M12 17h.01',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
 arrow:'M4 12h16m-6-6 6 6-6 6',add:'M12 4v16M4 12h16',
 text:'M5 3h10l4 4v14H5zM9 11h6M9 15h5',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2'
}
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon))

// Deterministic landscape illustrations for draft covers.
function paint(canvas,type){
  canvas.width=720
  canvas.height=320
  const c=canvas.getContext('2d')
  let seed=44
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  function gradient(y,h,colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    c.fillStyle=g
    c.fillRect(0,y,720,h)
  }
  gradient(0,240,[['#5967ac','#ffaaa0','#ffe4af'],['#130f42','#813995','#fb73ad'],['#e77b69','#ffb465','#ffe9b8']][type])
  function disc(x,y,r,color){
    c.fillStyle=color
    c.beginPath()
    c.arc(x,y,r,0,7)
    c.fill()
  }
  disc(445,134,type===1?70:46,'#fff4cf')
  if(type===1){
    for(let k=0;k<3;k++){
      for(let x=0;x<720;){
        const w=30+Math.floor(rand()*65),y=60+rand()*120+k*44-60*Math.abs(x-420)/420
        c.fillStyle=['#552569','#291655','#100e31'][k]
        c.fillRect(x,y,w,320-y)
        c.fillRect(x+w/2,y-27,3,30)
        for(let j=x+6;j<x+w-6;j+=9)for(let b=y+8;b<320;b+=12){
          if(rand()<.48)continue
          c.fillStyle=rand()<.5?'#ff83c2':'#79cfff'
          c.fillRect(j,b,4,5)
        }
        if(rand()<.5){
          c.fillStyle=rand()<.5?'#04c5ff':'#ff268e'
          c.fillRect(x+1,y+4,6,55)
        }
        x+=w
      }
    }
  }else if(type===0){
    for(let k=0;k<5;k++){
      let noise=0
      for(let x=0;x<720;x++){
        noise=noise*.96+rand()*6-3
        const y=145+k*39+Math.sin(x/62+k)*28+Math.sin(x/24+k)*9+noise- Math.abs(x-415)*.17
        c.fillStyle=['#c28298','#875d88','#534c79','#303860','#151d3e'][k]
        c.fillRect(x,y,1,320)
        if(k===4)c.fillRect(x,y-rand()*24,1,26)
      }
    }
  }else{
    gradient(190,130,['#d58768','#673f53'])
    for(let i=0;i<1400;i++){
      const y=rand()*130,x=rand()*720
      c.fillStyle=Math.abs(x-437)<rand()*(40+y*.7)?'#ffefae':'#ffd58655'
      c.fillRect(x,190+y,rand()*28,1+rand()*2)
    }
    c.fillStyle='#42283a'
    c.fill(new Path2D('M0 123Q110 135 160 189L268 228L110 264L0 320Z M720 210Q635 222 540 320H720Z'))
    for(let x of [70,105,650]){
      const y=x===650?139:x===70?47:85
      c.strokeStyle='#372335'
      c.lineWidth=10
      c.stroke(new Path2D('M'+x+' '+y+'q25 50 10 155'))
      for(let i=0;i<16;i++){
        c.save()
        c.translate(x,y)
        c.rotate(rand()*3.6-1.8)
        c.fill(new Path2D('M0 0Q36 -39 96 20Q42 -6 0 0'))
        c.restore()
      }
    }
  }
}
let page='Dashboard',projects=[],current
const search=$('.search input'),editor=$('#editor'),form=$('form'),fields=form.elements
import {words,duration,plan,openingTip} from './plan.mjs'
function render(){
  const q=search.value.toLowerCase().trim()
  const home=page==='Dashboard'&&!q
  $('header h2').textContent=page
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===page))
  $('#overview').hidden=!home
  $('#finished').hidden=!home
  $('#all').hidden=!home
  $('.heading .create').hidden=home||page==='Archive'
  const active=projects.filter(p=>!p.archived)
  $('#metrics').innerHTML=[['folder','Active projects',active.length],['text','With script text',active.filter(p=>words(p.script)).length],['archive','Archived',projects.length-active.length]].map(([i,label,n])=>'<article><i>'+icon(i)+'</i><div>'+label+'<b>'+n+'</b></div></article>').join('')
  const list=projects.filter(p=>!!p.archived===(page==='Archive')&&[p.title,p.script,p.platform].some(v=>v.toLowerCase().includes(q)))
  $('#heading').textContent=q?'Search results ('+list.length+')':home?'Recent projects':page==='Archive'?'Archived projects':'All projects'
  const cards=$('#cards')
  cards.replaceChildren()
  if(!list.length)cards.textContent=q?'No matching projects.':page==='Archive'?'Your archive is empty.':'Create a project to start your first draft.'
  for(const p of list.slice(0,home?3:undefined)){
    const card=document.createElement('button')
    card.className='card'
    card.innerHTML='<div class="cover"><canvas></canvas><span></span><time></time></div><h3></h3><sub></sub>'
    paint(card.querySelector('canvas'),p.cover)
    card.querySelector('span').textContent=p.sample?'Sample draft':p.archived?'Archived':'Draft'
    card.querySelector('time').textContent=duration(p.script)
    card.querySelector('h3').textContent=p.title
    card.querySelector('sub').textContent=p.platform+'  ·  '+new Date(p.updated).toLocaleDateString(undefined,{month:'short',day:'numeric'})
    card.onclick=()=>edit(p)
    cards.append(card)
  }
}
function navigate(name){
  page=name
  search.value=''
  render()
}
function edit(p){
  current=p
  form.reset()
  $('#ai').open=$('#plan').open=false
  $('#brief').hidden=true
  $('#notice').textContent='Paste the brief into your AutoReelFlow Codex chat. Includes your script if provided.'
  $('form h2').textContent=p?'Edit project':'New project'
  $('#archive').hidden=!p
  $('#archive').textContent=p?.archived?'Restore':'Archive'
  if(p)for(const key of ['title','script','platform','cover'])fields[key].value=p[key]
  $('form p').textContent=''
  fields.script.oninput()
  editor.showModal()
}
function preview(){
  const script=fields.script.value
  const scenes=plan(script)
  $('#feedback').textContent=openingTip(script)
  $('#plan summary').textContent='Scene preview · '+scenes.length
  $('#scenes').replaceChildren(...scenes.slice(0,100).map(({text,start,end},index)=>{
    const item=document.createElement('li'),label=document.createElement('b')
    label.textContent='Scene '+(index+1)+' · '+start.toFixed(1)+'–'+end.toFixed(1)+' s'
    item.append(label,text)
    if(index<24)mediaControls(item,index,text)
    return item
  }))
  if(scenes.length>100)$('#scenes').append('Showing the first 100 scenes. Your full script is saved when you select Save draft.')
}
fields.script.oninput=()=>{
  clearVideo()
  const updated=plan(fields.script.value)
  for(const [i,asset] of assets)if(updated[i]?.text!==asset.text)forget(i)
  $('#words').textContent=words(fields.script.value)+' words · Est. narration '+duration(fields.script.value)
  if($('#plan').open)preview()
  else $('#plan summary').textContent='Scene preview'
}
$('#plan').ontoggle=()=>{if($('#plan').open)preview()}
const assets=new Map()
let rendering
function forget(i){
  if(assets.has(i))URL.revokeObjectURL(assets.get(i).url)
  assets.delete(i)
}
function clearVideo(){
  rendering?.abort()
  rendering=null
  $('#renderVideo').textContent='Render vertical MP4'
  $('#progress').textContent=''
  if(!$('#result').hidden){
    const movie=$('#movie')
    URL.revokeObjectURL(movie.src)
    movie.removeAttribute('src')
    movie.load()
    $('#download').removeAttribute('href')
    $('#result').hidden=true
  }
}
editor.onclose=()=>{
  clearVideo()
  for(const i of assets.keys())forget(i)
}
function mediaControls(item,index,text){
  const picker=document.createElement('input')
  picker.type='file'
  picker.accept='video/mp4,image/jpeg,image/png'
  picker.setAttribute('aria-label','Scene '+(index+1)+' photo or MP4')
  picker.onchange=()=>{
    const file=picker.files[0]
    if(!file)return
    clearVideo()
    forget(index)
    assets.set(index,{file,text,url:URL.createObjectURL(file)})
    preview()
  }
  item.append(picker)
  const asset=assets.get(index)
  if(!asset)return
  const clip=asset.file.type==='video/mp4'
  const media=document.createElement(clip?'video':'img')
  if(clip){media.controls=true;media.muted=true;media.playsInline=true}
  media.src=asset.url
  const remove=document.createElement('button')
  remove.type='button'
  remove.textContent='Remove '+asset.file.name
  remove.onclick=()=>{clearVideo();forget(index);preview()}
  item.append(media,remove)
}
$('#voice').onchange=clearVideo
$('#renderVideo').onclick=async()=>{
  if(rendering){clearVideo();return}
  const formData=new FormData()
  formData.set('script',fields.script.value)
  formData.set('voice',$('#voice').value)
  for(const [i,{file,text}] of assets){
    formData.set('media'+i,file)
    formData.set('text'+i,text)
  }
  clearVideo()
  const task=rendering=new AbortController()
  $('#renderVideo').textContent='Cancel render'
  $('#progress').textContent='Composing scenes locally… Keep this editor open.'
  try{
    const response=await fetch('/api/render',{method:'POST',headers:{'X-Studio':'render'},body:formData,signal:task.signal})
    if(!response.ok)throw Error(await response.json())
    const blob=await response.blob()
    if(rendering!==task)return
    $('#movie').src=$('#download').href=URL.createObjectURL(blob)
    $('#download').download=(fields.title.value.trim()||'AutoReelFlow')+'.mp4'
    $('#progress').textContent='Ready · 720 × 1280 · 24 fps'
    $('#result').hidden=false
    $('#result').scrollIntoView({block:'nearest'})
  }catch(e){
    if(rendering===task)$('#progress').textContent=e.message
  }finally{
    if(rendering===task){
      rendering=null
      $('#renderVideo').textContent='Render vertical MP4'
    }
  }
}
$('#generate').onclick=async()=>{
  const topic=$('#topic').value.trim()||fields.title.value.trim()
  const script=fields.script.value.trim()
  const notice=$('#notice')
  if(!topic&&!script){notice.textContent='Enter a topic or script first.';return}
  const box=$('#brief')
  box.value=[
    'Produce a finished AutoReelFlow video in this workspace using AGENTS.md and the local YouTube skills. Render, verify and return the MP4. No publishing or paid services.',
    'Platform: '+fields.platform.value,
    'Tone: '+$('#tone').value,
    'Target: '+$('#seconds').value+' seconds',
    'Brief: '+topic,
    script?'Use this exact narration:\n'+script:'Write original narration.'
  ].join('\n')
  box.hidden=false
  try{
    await navigator.clipboard.writeText(box.value)
    notice.textContent='Copied. Paste into Codex to start production.'
  }catch{
    box.select()
    notice.textContent='Copy the selected text and paste it into Codex.'
  }
}
async function gallery(){
  const videos=$('#videos')
  try{
    const list=await requestVideos()
    videos.replaceChildren(...list.map(p=>{
      const card=document.createElement('div')
      card.className='card'
      const player=document.createElement('video')
      player.id='player-'+p.id
      player.controls=true
      player.preload='metadata'
      player.src='/api/productions/'+p.id
      const title=document.createElement('h3')
      title.textContent=p.title
      const link=document.createElement('a')
      link.href=player.src
      link.download=p.id+'.mp4'
      link.textContent='Download MP4'
      const details=document.createElement('details')
      const summary=document.createElement('summary')
      summary.textContent='Script and scene notes'
      details.append(summary,p.script+'\n\n'+p.notes)
      card.append(player,title,link,details)
      return card
    }))
    if(!list.length)videos.textContent='Ask Codex to produce a video here, then refresh.'
  }catch{videos.textContent='Could not load finished videos. Try Refresh.'}
}
async function requestVideos(){
  const response=await fetch('/api/productions')
  if(!response.ok)throw Error('Unavailable')
  return response.json()
}
$('#refresh').onclick=gallery
gallery()
async function request(path,options){
  const result=await fetch('/api/projects'+path,options)
  const body=await result.json()
  if(!result.ok)throw Error(body)
  return body
}
async function load(){
  try{
    projects=await request('')
    $('#status').textContent='Local server'
    $('#status').className='online'
    $('#error').textContent=''
    render()
  }catch(e){
    $('#status').textContent='Disconnected'
    $('#status').className=''
    $('#error').textContent='Could not refresh projects. Reload to retry. '+e.message
  }
}
async function save(data){
  const buttons=form.querySelectorAll('button')
  buttons.forEach(b=>b.disabled=true)
  try{
    await request(current?'/'+current.id:'',{method:current?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
    editor.close()
    navigate(page)
    await load()
  }catch(e){$('form p').textContent=e.message}
  finally{buttons.forEach(b=>b.disabled=false)}
}
form.onsubmit=e=>{
  e.preventDefault()
  save({...current,...Object.fromEntries(new FormData(form)),cover:Number(fields.cover.value),archived:current?.archived||0})
}
$('#archive').onclick=()=>save({...current,archived:1-current.archived})
search.oninput=render
document.onkeydown=e=>{
  if(e.key==='/'&&!$('dialog[open]')&&document.activeElement!==search){e.preventDefault();search.focus()}
}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>navigate(b.dataset.page))
document.querySelectorAll('.create').forEach(b=>b.onclick=()=>edit())
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())
$('#help').onclick=()=>$('#guide').showModal()
load()

const cinema=$('#cinema')
let mode='topic',lastFilm='',pollTimer
const drafts={topic:'',script:''}
function selectMode(next){
  drafts[mode]=$('#filmText').value
  mode=next
  const topic=mode==='topic'
  $('#fromTopic').setAttribute('aria-pressed',String(topic))
  $('#fromText').setAttribute('aria-pressed',String(!topic))
  $('#filmText').value=drafts[mode]
  $('#filmText').placeholder=topic?'What if Earth suddenly stopped spinning?':'Paste your English narration here…'
  $('#filmLabel').textContent=topic?'What’s your Short about?':'Narration'
  $('#filmTone').disabled=!topic
  $('#usage').textContent=topic?'Sends your topic to Codex using your ChatGPT allowance. Review facts before sharing.':'Your script stays on this computer. No Codex request. Aim for 60–75 words for 30 seconds.'
  $('#filmError').textContent=''
}
function openFilm(script){
  selectMode(script?'script':'topic')
  if(script)$('#filmText').value=script
  cinema.showModal()
  $('#filmText').focus()
}
$('#createFilm').onclick=()=>openFilm('')
$('#useScript').onclick=()=>openFilm(fields.script.value.trim())
$('#fromTopic').onclick=()=>selectMode('topic')
$('#fromText').onclick=()=>selectMode('script')
async function engine(path,data){
  const options=data?{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json','X-Studio':'cinema'}}:{}
  const response=await fetch('http://127.0.0.1:8788/'+path,{...options,signal:AbortSignal.timeout(6000)})
  const body=await response.json()
  if(!response.ok)throw Error(body)
  return body
}
function showJob(job){
  clearTimeout(pollTimer)
  const busy=job.state==='running',done=job.state==='done'
  $('#job').hidden=job.state==='idle'
  $('#cancelFilm').hidden=!busy
  $('#viewFilm').hidden=!done
  $('#startFilm').disabled=busy
  $('#job span').textContent=done?'Ready · '+job.title:job.message||''
  if(busy)pollTimer=setTimeout(()=>checkJob(false),1500)
  if(done&&lastFilm!==job.id){lastFilm=job.id;gallery()}
}
async function checkJob(initial){
  try{showJob(await engine('job'))}
  catch{
    if(initial)return
    $('#job span').textContent='Reconnecting to the video worker…'
    pollTimer=setTimeout(()=>checkJob(false),4000)
  }
}
$('#startFilm').onclick=async()=>{
  const text=$('#filmText').value.trim()
  if(!text){$('#filmError').textContent='Enter a topic or script first.';return}
  $('#startFilm').disabled=true
  try{
    const job=await engine('job',{mode,text,tone:$('#filmTone').value,seconds:Number($('#filmLength').value)})
    cinema.close()
    if(editor.open)$('#progress').textContent='Video started from your script. Save your draft to return to the dashboard and follow progress.'
    navigate('Dashboard')
    showJob(job)
    $('#job').scrollIntoView({block:'nearest'})
  }catch(e){
    $('#filmError').textContent=e instanceof TypeError?'Video worker is offline. Run Start.cmd in AutoReelFlow.':e.message
    $('#startFilm').disabled=false
  }
}
$('#cancelFilm').onclick=async()=>{
  try{await engine('cancel',{});await checkJob(false)}
  catch{$('#job span').textContent='Could not confirm cancellation.'}
}
$('#viewFilm').onclick=async()=>{
  await gallery()
  const player=document.getElementById('player-'+lastFilm)
  if(player){player.scrollIntoView({block:'center'});player.play().catch(()=>{})}
}
checkJob(true)
