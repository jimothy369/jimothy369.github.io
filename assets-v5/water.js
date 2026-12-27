/* V5.1.1 CLEAR WATER — transparent idle and correct alpha compositing
   An original optical-water approximation. Damped traveling waves generate
   surface normals, directional reflected light and displacement of the actual
   photograph under the pointer. One transparent viewport-sized canvas covers
   all pages; no DOM screenshots, no network requests, no tracking.
   WebGL is preferred; a bounded CPU renderer provides the same interaction.
   Pause/reduced-motion/hidden-tab handling keeps the page usable. */
(()=>{
 'use strict';
 if(window.__fluidLoaded)return;window.__fluidLoaded=true;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let canvas=document.createElement('canvas');canvas.id='fluid-surface';canvas.setAttribute('aria-hidden','true');canvas.style.visibility='hidden';document.body.append(canvas);
 const button=document.createElement('button');button.id='fluid-control';button.type='button';button.hidden=true;document.body.append(button);
 const heroButton=document.querySelector('.motion-toggle');
 const waves=[];const MAX=12;let W=1,H=1,raf=0,last=0,prev=0,time=0,paused=false,photo=null,renderer=null,dirty=true;
 let prevX=-999,prevY=-999;
 const hero=document.querySelector('.water-hero');
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 try{paused=sessionStorage.getItem('fluid-paused')==='1'}catch(e){}
 // A photograph is sampled only when the pointer is actually over its displayed area.
 function findPhoto(x,y){const els=document.elementsFromPoint(x,y);for(const el of els){if(el.tagName==='IMG'&&el.complete&&el.naturalWidth&&el.naturalHeight){return el;}if(el.closest('input,textarea,select,button'))return null;}return null;}
 function rectFor(img){if(!img||!img.isConnected||!img.complete)return null;const r=img.getBoundingClientRect();if(r.width<10||r.height<10||r.bottom<=0||r.top>=H||r.right<=0||r.left>=W)return null;
  const s=getComputedStyle(img),fit=s.objectFit;let dw=r.width,dh=r.height;
  if(fit==='cover'||fit==='contain'||fit==='scale-down'){let k=fit==='cover'?Math.max(r.width/img.naturalWidth,r.height/img.naturalHeight):Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight);if(fit==='scale-down')k=Math.min(1,k);dw=img.naturalWidth*k;dh=img.naturalHeight*k;}
  const pos=s.objectPosition.split(' '),pct=(v)=>v&&v.endsWith('%')?parseFloat(v)/100:v==='left'||v==='top'?0:v==='right'||v==='bottom'?1:.5;
  const dx=r.left+(r.width-dw)*pct(pos[0]),dy=r.top+(r.height-dh)*pct(pos[1]);
  let l=Math.max(r.left,dx),t=Math.max(r.top,dy),rr=Math.min(r.right,dx+dw),bb=Math.min(r.bottom,dy+dh);
  for(let e=img.parentElement;e&&e!==document.body;e=e.parentElement){const cs=getComputedStyle(e);if(/hidden|clip|auto|scroll/.test(cs.overflow+cs.overflowX+cs.overflowY)){const q=e.getBoundingClientRect();l=Math.max(l,q.left);t=Math.max(t,q.top);rr=Math.min(rr,q.right);bb=Math.min(bb,q.bottom);}}
  return rr>l&&bb>t?{x:dx,y:dy,w:dw,h:dh,l,t,r:rr,b:bb}:null;
 }
 function heroInfo(){if(!hero)return [0,0,0,0];const r=hero.getBoundingClientRect();return r.bottom>0&&r.top<H?[r.left,r.top,r.width,r.height]:[0,0,0,0];}
 function updateControls(){const label=paused?'Resume water':'Pause water';button.hidden=motion.matches;button.textContent=label;button.setAttribute('aria-pressed',String(paused));if(heroButton)heroButton.hidden=true;canvas.classList.toggle('fluid-ready',!paused&&!motion.matches);if(paused||motion.matches){canvas.classList.remove('fluid-active');canvas.style.visibility='hidden';if(renderer)renderer.clear();}}
 function toggle(){paused=!paused;try{sessionStorage.setItem('fluid-paused',paused?'1':'0')}catch(e){}waves.length=0;photo=null;prev=0;updateControls();if(!paused)start();}
 button.addEventListener('click',toggle);if(heroButton)heroButton.addEventListener('click',toggle);
 function add(e,force=false){if(paused||motion.matches||e.target.closest('button,input,textarea,select,[contenteditable]'))return;const now=performance.now(),dist=Math.hypot(e.clientX-prevX,e.clientY-prevY);if(!force&&(now-last<47||dist<5))return;
  last=now;prevX=e.clientX;prevY=e.clientY;waves.push({x:e.clientX+window.scrollX,y:e.clientY+window.scrollY,t:time,a:force?1.25:clamp(.38+dist*.012,.45,.95)});if(waves.length>MAX)waves.shift();
  const img=findPhoto(e.clientX,e.clientY);if(img&&img!==photo){photo=img;dirty=true;}start();}
 document.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'||e.buttons)add(e);},{passive:true});document.addEventListener('pointerdown',e=>add(e,true),{passive:true});
 function resize(){W=Math.max(1,window.innerWidth);H=Math.max(1,window.innerHeight);dirty=true;if(renderer)renderer.resize();start();}
 function start(){if(!raf&&!paused&&!motion.matches&&!document.hidden)raf=requestAnimationFrame(draw);}
 function draw(now){raf=0;if(paused||motion.matches||document.hidden){prev=0;return;}const dt=prev?Math.min((now-prev)/1000,.07):.016;prev=now;time+=dt;
  while(waves.length&&time-waves[0].t>2.65)waves.shift();
  const h=[0,0,0,0],rect=rectFor(photo),sx=window.scrollX,sy=window.scrollY;
  // Each wave is anchored in document coordinates, so it follows the page while scrolling.
  const active=waves.map(w=>[w.x-sx,w.y-sy,time-w.t,w.a]);
  if(!renderer){return;}if(!active.length){renderer.clear();canvas.classList.remove('fluid-active');canvas.style.visibility='hidden';photo=null;prev=0;dirty=true;return;}renderer.render(active,rect,h,time,dirty);canvas.classList.add('fluid-active');canvas.style.visibility='visible';dirty=false;start();
 }
 window.addEventListener('resize',resize,{passive:true});window.addEventListener('scroll',()=>{start();},{passive:true});document.addEventListener('visibilitychange',()=>{prev=0;start();});motion.addEventListener('change',()=>{waves.length=0;updateControls();start();});
 // GPU surface: analytic height gradients approximate wave normals. Reflection is
 // a simulated sky/environment, while refraction samples the original image texture.
 function gpu(){let gl;try{gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'low-power'});}catch(e){}if(!gl)return null;
  const vertex='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const frag=`precision highp float;
 uniform vec2 size, pixels;uniform vec4 wave[12], photoRect, clipRect, heroRect;uniform float t, hasPhoto;uniform sampler2D image;
 void main(){vec2 p=vec2(gl_FragCoord.x/pixels.x*size.x,(1.-gl_FragCoord.y/pixels.y)*size.y);vec2 slope=vec2(0.);float energy=0.;
 for(int i=0;i<12;i++){vec4 w=wave[i];if(w.w>0.){vec2 d=p-w.xy;float r=length(d);float f=r-w.z*215.;float env=exp(-f*f/2700.)*exp(-w.z*1.35);float phase=f*.105;float g=(cos(phase)-sin(phase)*f*.007)*env*w.w;slope+=d/max(r,1.)*g;energy+=env*w.w;}}
 float hero=0.;if(heroRect.w>0.&&p.y>heroRect.y&&p.y<heroRect.y+heroRect.w){vec2 q=(p-heroRect.xy)/max(heroRect.zw,vec2(1.));hero=exp(-pow((q.x-.76)*2.5,2.)-pow((q.y-.56)*2.0,2.))*smoothstep(.14,.65,q.x);slope+=hero*.23*vec2(cos(p.x*.021+p.y*.018+t*.55)+.7*cos(p.y*.039-p.x*.013-t*.37),sin(p.y*.026+p.x*.017-t*.45)+.7*sin(p.x*.03+p.y*.016+t*.35));}
 vec3 n=normalize(vec3(-slope*.63,1.));vec3 ray=reflect(vec3(0.,0.,-1.),n);
 float light=pow(max(dot(ray,normalize(vec3(-.35,-.55,1.))),0.),20.);float glint=pow(max(dot(ray,normalize(vec3(.48,.32,1.))),0.),45.);float bands=.5+.5*sin(ray.x*8.+ray.y*5.);float fres=pow(1.-n.z,3.);
 float strength=smoothstep(.008,.055,energy)*clamp(energy*.84,0.,1.);if(strength<=0.){gl_FragColor=vec4(0.);return;}float shine=clamp(.17+.55*light+.26*glint+.13*bands+fres,0.,1.);vec3 col=mix(vec3(.25,.29,.32),vec3(1.),shine);float alpha=clamp(strength*(.06+.20*min(length(slope),1.)),0.,.26);
 if(hasPhoto>.5&&p.x>clipRect.x&&p.y>clipRect.y&&p.x<clipRect.z&&p.y<clipRect.w&&strength>.006){vec2 uv=clamp((p+clamp(slope*14.,-20.,20.)-photoRect.xy)/photoRect.zw,.002,.998);vec3 tex=texture2D(image,uv).rgb;col=mix(tex,col,.12*strength+.12*light*strength);alpha=clamp(strength*1.6,0.,.94);}
 gl_FragColor=vec4(col*alpha,alpha);}`;
  const compile=(type,s)=>{let sh=gl.createShader(type);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;};let program;
  try{program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));}catch(e){return null;}
  gl.useProgram(program);gl.disable(gl.BLEND);gl.clearColor(0,0,0,0);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const U={};for(const n of ['size','pixels','wave[0]','photoRect','clipRect','heroRect','t','hasPhoto','image'])U[n]=gl.getUniformLocation(program,n);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);gl.uniform1i(U.image,0);
  let loaded=null;const values=new Float32Array(MAX*4);
  return {name:'webgl',clear(){gl.clear(gl.COLOR_BUFFER_BIT);},resize(){const scale=Math.min(1,1250/W,800/H);canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);gl.viewport(0,0,canvas.width,canvas.height);},render(active,r,h,t){values.fill(0);active.forEach((w,i)=>values.set(w,i*4));gl.uniform4fv(U['wave[0]'],values);gl.uniform2f(U.size,W,H);gl.uniform2f(U.pixels,canvas.width,canvas.height);gl.uniform4fv(U.heroRect,h);gl.uniform1f(U.t,t);
   if(r&&photo!==loaded){try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo);loaded=photo;}catch(e){loaded=null;}}
   const ok=r&&loaded===photo;gl.uniform1f(U.hasPhoto,ok?1:0);if(ok){gl.uniform4f(U.photoRect,r.x,r.y,r.w,r.h);gl.uniform4f(U.clipRect,r.l,r.t,r.r,r.b);}gl.drawArrays(gl.TRIANGLES,0,6);}};
 }
 // CPU fallback. Bounded resolution and frame rate; actual photo pixels are
 // refracted by the same traveling-wave gradients. Text is never rasterized.
 function cpu(){const c=canvas.cloneNode();canvas.replaceWith(c);canvas=c;const ctx=c.getContext('2d',{alpha:true});if(!ctx)return null;let w,h,img,gx,gy,en,loaded=null,tex=null,tw=0,th=0,lastFrame=-1;
  return {name:'canvas',clear(){ctx.clearRect(0,0,c.width,c.height);},resize(){let s=Math.min(1,390/W,260/H);w=c.width=Math.max(1,Math.round(W*s));h=c.height=Math.max(1,Math.round(H*s));img=ctx.createImageData(w,h);gx=new Float32Array(w*h);gy=new Float32Array(w*h);en=new Float32Array(w*h);},render(active,r,hero,t,dirty){if(t-lastFrame<.033&&!dirty&&active.length)return;lastFrame=t;gx.fill(0);gy.fill(0);en.fill(0);const sx=W/w,sy=H/h;
   for(const wave of active){const [cx,cy,age,amp]=wave,rad=age*215,reach=rad+100;const x0=Math.max(0,Math.floor((cx-reach)/sx)),x1=Math.min(w-1,Math.ceil((cx+reach)/sx)),y0=Math.max(0,Math.floor((cy-reach)/sy)),y1=Math.min(h-1,Math.ceil((cy+reach)/sy));const fade=Math.exp(-age*1.35)*amp;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let dx=x*sx-cx,dy=y*sy-cy,dist=Math.hypot(dx,dy),f=dist-rad;if(Math.abs(f)>100)continue;let e=Math.exp(-f*f/2700)*fade,ph=f*.105,g=(Math.cos(ph)-Math.sin(ph)*f*.007)*e,i=y*w+x;gx[i]+=dx/Math.max(1,dist)*g;gy[i]+=dy/Math.max(1,dist)*g;en[i]+=e;}}
   if(r&&photo!==loaded){try{const tmp=document.createElement('canvas'),scale=Math.min(1,1000/photo.naturalWidth,1000/photo.naturalHeight);tw=tmp.width=Math.max(1,Math.round(photo.naturalWidth*scale));th=tmp.height=Math.max(1,Math.round(photo.naturalHeight*scale));const tc=tmp.getContext('2d',{willReadFrequently:true});tc.drawImage(photo,0,0,tw,th);tex=tc.getImageData(0,0,tw,th).data;loaded=photo;}catch(e){loaded=null;tex=null;}}
   const d=img.data,has=!!(r&&tex&&loaded===photo);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*w+x,k=i*4,px=x*sx,py=y*sy,nx=gx[i],ny=gy[i],energy=Math.min(1,en[i]*.84),he=0;const edge=clamp((en[i]-.008)/.047,0,1);energy*=edge*edge*(3-2*edge);
    if(hero[3]>0&&py>=hero[1]&&py<hero[1]+hero[3]){const qx=(px-hero[0])/hero[2],qy=(py-hero[1])/hero[3];he=Math.exp(-Math.pow((qx-.76)*2.5,2)-Math.pow((qy-.56)*2,2))*clamp((qx-.14)/.51,0,1);nx+=he*.23*(Math.cos(px*.021+py*.018+t*.55)+.7*Math.cos(py*.039-px*.013-t*.37));ny+=he*.23*(Math.sin(py*.026+px*.017-t*.45)+.7*Math.sin(px*.03+py*.016+t*.35));}
    if(energy<.004){d[k]=d[k+1]=d[k+2]=d[k+3]=0;continue;}let norm=1/(1+.3969*(nx*nx+ny*ny)),rx=-1.26*nx*norm,ry=-1.26*ny*norm,rz=2*norm-1;let light=Math.pow(Math.max(0,(-.35*rx-.55*ry+rz)/1.194),20),glint=Math.pow(Math.max(0,(.48*rx+.32*ry+rz)/1.154),45),shine=clamp(.17+.55*light+.26*glint+.13*(.5+.5*Math.sin(rx*8+ry*5)),0,1);let R=64+191*shine,G=74+181*shine,B=82+173*shine,A=clamp(energy*(.06+.20*Math.min(Math.hypot(nx,ny),1)),0,.26);
    if(has&&px>r.l&&py>r.t&&px<r.r&&py<r.b&&energy>.006){const u=clamp((px+clamp(nx*14,-20,20)-r.x)/r.w,0,.999),v=clamp((py+clamp(ny*14,-20,20)-r.y)/r.h,0,.999),j=(Math.floor(v*th)*tw+Math.floor(u*tw))*4,m=(.12+.12*light)*energy;R=tex[j]*(1-m)+R*m;G=tex[j+1]*(1-m)+G*m;B=tex[j+2]*(1-m)+B*m;A=Math.min(.94,energy*1.6);}
    d[k]=R;d[k+1]=G;d[k+2]=B;d[k+3]=Math.round(A*255);}
   ctx.putImageData(img,0,0);}};
 }
 renderer=gpu()||cpu();if(!renderer){canvas.remove();button.remove();return;}canvas.dataset.renderer=renderer.name;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=cpu();if(renderer){canvas.dataset.renderer=renderer.name;resize();updateControls();}});
 resize();updateControls();start();
})();
