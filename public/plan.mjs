export const words=s=>s.trim()?s.trim().split(/\s+/).length:0
export function clock(t){
  return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}
export const duration=s=>clock(Math.ceil(words(s)/2.5))

const segmenter=new Intl.Segmenter('en',{granularity:'sentence'})

export function plan(script){
  const scenes=[]
  let count=0
  for(const line of script.split(/\r?\n/)){
    for(const {segment} of segmenter.segment(line.trim())){
      const tokens=segment.trim().split(/\s+/)
      for(let i=0;i<tokens.length;i+=18){
        const part=tokens.slice(i,i+18)
        const start=count/2.5
        count+=part.length
        scenes.push({text:part.join(' '),start,end:count/2.5})
      }
    }
  }
  return scenes
}

export function openingTip(script){
  const first=script.trim().split(/\r?\n/)[0]
  if(!first)return 'Add narration to preview your scenes.'
  const opener=segmenter.segment(first).containing(0).segment
  if(/^(hi everyone|hey guys|welcome back|in this video)\b/i.test(opener))return 'Try cutting the introduction and opening with the main idea.'
  if(words(opener)>12)return 'Your opener takes over five seconds. Try moving the key detail into a shorter first sentence.'
  if(opener.includes('?'))return 'Your opener asks a question. Give the viewer a clear answer before the end.'
  return 'Check that the first line gives viewers a specific reason to keep watching.'
}
