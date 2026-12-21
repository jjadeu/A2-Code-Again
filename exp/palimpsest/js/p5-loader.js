/* Loads p5.js once, on demand. Returns a promise for the p5 constructor. */
let p5Promise;
function loadP5() {
  return p5Promise ??= new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://cdn.jsdelivr.net/npm/p5@1.11.11/lib/p5.min.js';
    script.integrity='sha384-b3rcWzNQmjjHUqszp/maTZjXDLuTyYXuLCOWSTjS5cWTk0r4RjeycB4hZQg44ZnE';
    script.crossOrigin='anonymous';
    script.onload=()=>resolve(window.p5);
    script.onerror=reject;
    document.head.append(script);
  });
}
