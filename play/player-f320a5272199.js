(() => {
 const shell=document.getElementById('player'), expand=document.getElementById('expand')
 const pin=document.body.dataset.game==='pinshift', loading=document.getElementById('loading')
 const keys=[...shell.querySelectorAll('[data-code]')]
 function full(){return !!document.fullscreenElement || shell.classList.contains('full')}
 function label(){expand.title=full()?'Exit fullscreen':'Fullscreen';expand.setAttribute('aria-label',expand.title)}
 expand.onclick=async()=>{
   if(document.fullscreenElement)await document.exitFullscreen()
   else if(shell.classList.contains('full'))shell.classList.remove('full')
   else try{await shell.requestFullscreen()}catch{shell.classList.add('full')}
   label()
 }
 document.addEventListener('fullscreenchange',label)
 function fail(reason){
   loading.textContent=reason+' Reload or try itch.io below.'
   loading.hidden=false
 }
 // Only the game's own scripts and WebAssembly startup can block play.
 window.addEventListener('error',e=>{
   if(e.target instanceof HTMLScriptElement && e.target.hasAttribute('data-runtime'))
     fail('Game script could not load.')
 },true)
 const wasmError='WebAssembly could not start in this browser.'
 if(typeof WebAssembly==='undefined')fail(wasmError)
 else window.addEventListener('unhandledrejection',({reason})=>{
   if(reason instanceof WebAssembly.CompileError || reason instanceof WebAssembly.LinkError ||
      reason instanceof WebAssembly.RuntimeError)fail(wasmError)
 })
 window.addEventListener('load',()=>{
   if(!pin&&loading.textContent==='Loading…')loading.hidden=true
   if(pin)setTimeout(()=>{if(!loading.hidden && loading.textContent==='Loading…')fail('Pinshift is taking too long to load.')},15000)
   if(matchMedia('(orientation:landscape) and (max-height:590px)').matches)shell.scrollIntoView({block:'center'})
 })
 const canvas=document.getElementById('canvas')
 const emit=(code,down)=>{
   const key=code.startsWith('Key')?code.slice(3).toLowerCase():code
   const value={ArrowUp:38,ArrowLeft:37,ArrowRight:39,ArrowDown:40,KeyA:65,KeyB:66}[code]
   canvas.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key,keyCode:value,which:value,bubbles:true,cancelable:true}))
 }
 // One contact can steer across the entire cross while another holds A or B.
 const pad=shell.querySelector('.pad'), contacts=new Map()
 const steering=()=>new Set([...contacts.values()].flat())
 function steer(id,codes){
   const before=steering()
   if(codes.length)contacts.set(id,codes)
   else contacts.delete(id)
   const after=steering()
   for(const code of before)if(!after.has(code))emit(code,false)
   for(const code of after)if(!before.has(code))emit(code,true)
 }
 function move(e){
   const r=pad.getBoundingClientRect()
   const x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5
   const codes=[]
   if(Math.max(Math.abs(x),Math.abs(y))>.115){
     if(Math.abs(x)>=.48*Math.abs(y))codes.push(x<0?'ArrowLeft':'ArrowRight')
     if(Math.abs(y)>=.48*Math.abs(x))codes.push(y<0?'ArrowUp':'ArrowDown')
   }
   steer(e.pointerId,codes)
 }
 pad.addEventListener('pointerdown',e=>{
   e.preventDefault();e.stopPropagation();pad.setPointerCapture(e.pointerId);move(e)
 },true)
 pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))move(e)}
 pad.onlostpointercapture=e=>steer(e.pointerId,[])
 pad.oncontextmenu=e=>e.preventDefault()
 window.addEventListener('blur',()=>{for(const id of contacts.keys())steer(id,[])})
 const pending=new Map()
 function press(b){
   clearTimeout(pending.get(b));pending.delete(b)
   b.dataset.since=performance.now();emit(b.dataset.code,true)
 }
 function release(b){
   const wait=65-(performance.now()-Number(b.dataset.since))
   const up=()=>{emit(b.dataset.code,false);pending.delete(b)}
   if(wait>0)pending.set(b,setTimeout(up,wait));else up()
 }
 keys.forEach(b=>{
   b.oncontextmenu=e=>e.preventDefault()
   if(pin){
     b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b)}
     b.onlostpointercapture=()=>release(b)
   }
   b.addEventListener('click',e=>{if(!e.detail){press(b);release(b)}})
 })
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
   if(e.code==='Escape'&&shell.classList.contains('full')){shell.classList.remove('full');label()}
   if(e.code==='Space'&&e.target instanceof HTMLButtonElement&&e.isTrusted){e.stopImmediatePropagation();return}
   const code=e.code==='Space'&&document.body.dataset.game==='kickshin'?'KeyA':e.code
   const b=keys.find(x=>x.dataset.code===code)
   if(b){if(pin)e.preventDefault();b.classList.toggle('on',type==='keydown')}
 },true)
 window.addEventListener('blur',()=>keys.forEach(b=>b.classList.remove('on')))
})()
