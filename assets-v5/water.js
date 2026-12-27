/* Original, dependency-free WebGL water surface. Pointer positions generate damped
   traveling waves; the shader derives the surface normal and reflected light.
   No pointer tracking outside this hero, no audio, no external network requests. */
(()=>{
 const canvas=document.querySelector('#water');if(!canvas)return;
 const hero=canvas.closest('.water-hero'),stage=canvas.parentElement,toggle=hero.querySelector('.motion-toggle');
 const media=matchMedia('(prefers-reduced-motion: reduce)');if(media.matches)return;
 // Canvas 2D fallback: a damped finite-difference wave simulation with reflected light.
 function fallback(){
  const c=canvas.cloneNode();canvas.replaceWith(c);const ctx=c.getContext('2d',{alpha:false});if(!ctx)return;
  let w,h,A,B,img,paused=false,visible=true,raf=0,last=0,t=0;
  function resize(){const r=stage.getBoundingClientRect(),scale=Math.min(1,300/r.width,180/r.height);w=c.width=Math.max(40,Math.round(r.width*scale));h=c.height=Math.max(40,Math.round(r.height*scale));A=new Float32Array(w*h);B=new Float32Array(w*h);img=ctx.createImageData(w,h);}
  function drop(x,y,amp){for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){let i=x+dx,j=y+dy;if(i>1&&i<w-2&&j>1&&j<h-2)A[j*w+i]+=amp*Math.exp(-(dx*dx+dy*dy)/9);}}
  function impulse(e,force){if(paused||media.matches)return;const now=performance.now();if(now-last<35&&!force)return;last=now;const r=stage.getBoundingClientRect();drop(Math.round((e.clientX-r.left)/r.width*w),Math.round((e.clientY-r.top)/r.height*h),force?2.8:1.35);}
  function draw(){raf=0;if(paused||!visible||media.matches||document.hidden)return;t+=.024;
   for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x;B[i]=((A[i-1]+A[i+1]+A[i-w]+A[i+w])*.5-B[i])*.982;}
   let tmp=A;A=B;B=tmp;let data=img.data;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*w+x,k=i*4;let px=(x-w*.73)/h,py=(y-h*.51)/h,d=Math.hypot(px,py);let shape=Math.exp(-(px*px*.82+py*py*1.5)*3.5);let theta=d*31-t*1.4;let baseX=.20*Math.cos(px*17+py*12+t)*Math.sin(py*12-t*.7)+.22*Math.cos(theta)*px/(d+.03);let baseY=.18*Math.sin(px*17+py*12+t)*Math.cos(py*12-t*.7)+.22*Math.cos(theta)*py/(d+.03);let nx=baseX+(x>0&&x<w-1?(A[i-1]-A[i+1])*.43:0),ny=baseY+(y>0&&y<h-1?(A[i-w]-A[i+w])*.43:0);let shine=Math.pow(Math.max(0,1-Math.hypot(nx-.16,ny+.13)*1.8),5)*55;let shadow=Math.sin((nx+ny)*8)*15-ny*25;let light=(shine+shadow)*shape;data[k]=245-68*shape+light;data[k+1]=247-44*shape+light;data[k+2]=249-28*shape+light;data[k+3]=255;}
   ctx.putImageData(img,0,0);stage.classList.add('ready');raf=requestAnimationFrame(draw);}
  function start(){if(!raf&&!paused&&visible&&!media.matches&&!document.hidden)raf=requestAnimationFrame(draw)}
  hero.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')impulse(e,false)},{passive:true});hero.addEventListener('pointerdown',e=>{if(!e.target.closest('a,button'))impulse(e,true)},{passive:true});toggle.hidden=false;toggle.addEventListener('click',()=>{paused=!paused;toggle.textContent=paused?'Resume motion':'Pause motion';toggle.setAttribute('aria-pressed',String(paused));if(!paused)start()});new ResizeObserver(()=>{resize();start()}).observe(stage);new IntersectionObserver(es=>{visible=es[0].isIntersecting;start()}).observe(hero);document.addEventListener('visibilitychange',start);media.addEventListener('change',()=>{toggle.hidden=media.matches;start()});resize();start();
 }
 let gl;try{gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'})}catch(e){}if(!gl){fallback();return;}
 const vs=`attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
 const fs=`precision mediump float;uniform vec2 res;uniform float time;uniform vec4 rip[16];
 float wave(vec2 p){float v=0.; for(int i=0;i<16;i++){vec4 r=rip[i];float age=time-r.z;if(age>=0.&&age<3.5){float d=length(p-r.xy);float x=d-age*.34;float env=exp(-abs(x)*13.)*exp(-age*1.15);v+=sin(x*39.)*env*r.w;}}return v;}
 void main(){vec2 p=(gl_FragCoord.xy-res*.5)/res.y; float a=res.x/res.y;vec2 c=vec2(a*.22,-.035);vec2 q=p-c;
 float d=length(q);float t=time*.33;float h=.025*sin(q.x*15.+q.y*9.+t)*sin(q.y*12.-t*.8)+.025*sin(d*31.-t*1.5)*exp(-d*1.6)+wave(p)*.10;
 float e=.004;float hx=.025*sin((q.x+e)*15.+q.y*9.+t)*sin(q.y*12.-t*.8)+.025*sin(length(q+vec2(e,0.))*31.-t*1.5)*exp(-length(q+vec2(e,0.))*1.6)+wave(p+vec2(e,0.))*.10;
 float hy=.025*sin(q.x*15.+(q.y+e)*9.+t)*sin((q.y+e)*12.-t*.8)+.025*sin(length(q+vec2(0.,e))*31.-t*1.5)*exp(-length(q+vec2(0.,e))*1.6)+wave(p+vec2(0.,e))*.10;
 vec3 n=normalize(vec3((h-hx)/e,(h-hy)/e,1.));vec3 r=reflect(vec3(0.,0.,-1.),n);
 float l=dot(r,normalize(vec3(-.4,.7,1.)));float spec=pow(max(l,0.),12.);float glint=pow(max(dot(r,normalize(vec3(.8,-.3,1.))),0.),25.);
 float shape=exp(-dot(q*vec2(.86,1.2),q*vec2(.86,1.2))*2.9);vec3 base=mix(vec3(.96,.97,.98),vec3(.49,.64,.73),shape*.72);
 vec3 water=base+vec3(.18,.19,.20)*spec*shape+vec3(.22,.23,.24)*glint*shape-vec3(.12,.14,.15)*max(-n.y,0.)*shape;
 water+=vec3(.09,.11,.12)*sin((r.x+r.y)*9.)*shape;gl_FragColor=vec4(clamp(water,0.,1.),1.);}`;
 function compile(type,src){let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
 let prog;try{prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,vs));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));}catch(e){fallback();return;}
 gl.useProgram(prog);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 const u={res:gl.getUniformLocation(prog,'res'),time:gl.getUniformLocation(prog,'time'),rip:gl.getUniformLocation(prog,'rip[0]')};const rip=new Float32Array(64);for(let i=0;i<16;i++)rip[i*4+2]=-100;
 let t=0,idx=0,last=0,frame=0,prev=0,paused=false,visible=true,lost=false;
 function resize(){const r=stage.getBoundingClientRect();const scale=Math.min(1,1050/r.width,650/r.height);canvas.width=Math.max(1,Math.round(r.width*scale));canvas.height=Math.max(1,Math.round(r.height*scale));gl.viewport(0,0,canvas.width,canvas.height);}
 function draw(now){frame=0;if(lost||paused||!visible||media.matches||document.hidden){prev=0;return;}t+=prev?Math.min((now-prev)/1000,.05):0;prev=now;gl.uniform2f(u.res,canvas.width,canvas.height);gl.uniform1f(u.time,t);gl.uniform4fv(u.rip,rip);gl.drawArrays(gl.TRIANGLES,0,6);stage.classList.add('ready');frame=requestAnimationFrame(draw);}
 function start(){if(!frame&&!lost&&!paused&&visible&&!media.matches&&!document.hidden)frame=requestAnimationFrame(draw);}
 function impulse(e,force){if(paused||media.matches||lost)return;const now=performance.now();if(now-last<45&&!force)return;last=now;const r=stage.getBoundingClientRect(),i=(idx++%16)*4;rip[i]=(e.clientX-r.left-r.width/2)/r.height;rip[i+1]=(r.height/2-e.clientY+r.top)/r.height;rip[i+2]=t;rip[i+3]=force?.9:.37;}
 hero.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')impulse(e,false)},{passive:true});hero.addEventListener('pointerdown',e=>{if(!e.target.closest('a,button'))impulse(e,true)},{passive:true});
 toggle.hidden=false;toggle.addEventListener('click',()=>{paused=!paused;toggle.textContent=paused?'Resume motion':'Pause motion';toggle.setAttribute('aria-pressed',String(paused));if(!paused)start();});
 new ResizeObserver(()=>{resize();start()}).observe(stage);new IntersectionObserver(es=>{visible=es[0].isIntersecting;start()}).observe(hero);document.addEventListener('visibilitychange',start);media.addEventListener('change',()=>{stage.classList.toggle('ready',!media.matches);toggle.hidden=media.matches;start()});canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;stage.classList.remove('ready');toggle.hidden=true});resize();start();
})();
