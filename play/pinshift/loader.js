// ArdensPlayer v0.25.16, Peter Brown, MIT (Ardens-LICENSE.txt).
var Module={
 canvas:document.getElementById('canvas'),
 onRuntimeInitialized:async function(){
   Module.ccall('setparam',null,['string','string'],['loading','1'])
   const response=await fetch('Pinshift.hex')
   if(!response.ok)throw Error('Pinshift download failed')
   const bytes=new Uint8Array(await response.arrayBuffer()),ptr=Module._malloc(bytes.length)
   try{
     Module.HEAPU8.set(bytes,ptr)
     Module.ccall('load_file','number',['string','string','number','number'],['file','Pinshift.hex',ptr,bytes.length])
   }finally{Module._free(ptr)}
   document.getElementById('loading').hidden=true
 }
}
