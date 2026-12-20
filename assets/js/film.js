/* Erlebniswerk – Arbeitsweise-Film „Vom Gespräch zur fertigen Website“ (17.12.2026).
   Übernommen aus der Variante gptsite/werk (Ismail: „Arbeitsweise-Film nehmen wir so“), eingebaut in unsere Seite:
   Bedienleiste (Pause, Schieberegler, Neu starten), fünf anklickbare Schritte, „Bewegung reduzieren“ wird beachtet.
   studioMotion(): kalibrierte Bewegungen in den drei Fotos (WebGL, Rückfall Canvas). */
(function () {
'use strict';
var film = document.querySelector('.film');
if (!film) return;
/* Erst kurz bevor der Film ins Bild kommt: Code-Schrift laden (Klasse .nah) und Fotos/Bewegung vorbereiten.
   Spart auf dem Handy Rechenzeit beim Seitenaufbau. */
var gestartet = false;
function nah() { if (gestartet) return; gestartet = true; film.classList.add('nah'); starte(); }
if ('IntersectionObserver' in window) {
  var mo = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { mo.disconnect(); nah(); } }, { rootMargin: '600px 0px' });
  mo.observe(film);
} else nah();
// The three lenses have different positions, depth of field and viewing angles.
// All joints and contact points are calibrated in the native camera frames.
function studioMotion(room,call,notes,readTime){
 const PI=Math.PI,{sin,cos,abs,min,max}=Math
 const clamp=x=>max(0,min(1,x))
 const smooth=x=>clamp(x)**2*(3-2*clamp(x))
 const fade=(x,a,b)=>1-smooth((x-a)/(b-a))
 const frames=[call.querySelector('img'),notes.querySelector('img'),room.querySelector('.room-photo')]
 const cups=[
  {x:1670,y:701,r:54,size:62,tilt:.025,arc:.21,blur:4.7},
  {x:1618,y:631,r:59,size:67,tilt:.018,arc:.20,blur:1.75},
  {x:1602,y:700,r:55,size:64,tilt:.008,arc:.22,blur:.6}
 ]
 function printLogo(ctx,c){
  // The mark sits left of the handle, wrapped away from the viewer.
  // Project each edge, including the horizontal strokes, onto the glaze.
  const scale=c.size/48
  function project(x,y){
   const h=(y-24)*scale
   const radius=c.r-h*.053-.00095*h*h
   const theta=(x-24)*scale/c.r-.29
   const side=radius*sin(theta)
   return [c.x+side+.019*h,c.y+h+c.arc*radius*(cos(theta)-1)+c.tilt*side]
  }
  function shape(x,y,w,h,r,fill){
   ctx.beginPath()
   for(let j=0;j<4;j++){
    const cx=x+(j===0||j===3?w-r:r),cy=y+(j<2?h-r:r)
    for(let i=0;i<=12;i++){
     const a=(j+i/12)*PI/2
     ctx.lineTo(...project(cx+r*cos(a),cy+r*sin(a)))
    }
    const next=project(x+(j===0?r:j===1?0:j===2?w-r:w),y+(j===0?h:j===1?r:j===2?0:h-r))
    if(j===0||j===2){
     const start=j===0?x+w-r:x+r
     for(let k=1;k<=20;k++)ctx.lineTo(...project(start+(j===0?-1:1)*(w-2*r)*k/20,j===0?y+h:y))
    }else ctx.lineTo(...next)
   }
   ctx.closePath()
   ctx.fillStyle=fill
   ctx.fill()
  }
  const layer=document.createElement('canvas')
  layer.width=layer.height=108
  const dest=ctx
  ctx=layer.getContext('2d')
  ctx.translate(54-c.x,54-c.y)
  shape(1.5,1.5,45,45,10.5,'#67435f')
  for(let i=0;i<3;i++)shape(12,12+i*9.75,i===1?15.75:24,4.5,2.25,'#fff8ec')
  shape(30,21,6,6,3,'#73865b')
  // Transfer diffuse light, highlights and fine surface variations from
  // the unprinted ceramic. Do not light the blue and white independently.
  const ink=ctx.getImageData(0,0,108,108)
  let ceramic
  try{ceramic=dest.getImageData(c.x-54,c.y-54,108,108).data}catch{}
  for(let i=0;i<ink.data.length;i+=4){
   if(!ink.data[i+3])continue
   const u=(i/4%108-54)/c.r
   const light=ceramic?clamp((ceramic[i]*.42+ceramic[i+1]*.58-45)/138):clamp(.42-.54*u)
   const reflection=ceramic?clamp((ceramic[i+1]-111)/78):0
   const strength=.38+.61*light
   const rgb=ink.data
   rgb[i]=rgb[i]*strength+17+reflection*65
   rgb[i+1]=rgb[i+1]*strength*.88+6+reflection*52
   rgb[i+2]=rgb[i+2]*strength*.73+4+reflection*32
  }
  ctx.putImageData(ink,0,0)
  dest.save()
  dest.filter='blur('+c.blur+'px)'
  dest.globalAlpha=.96
  dest.drawImage(layer,c.x-54,c.y-54)
  dest.restore()
 }

 // A short line of pencil strokes, with two lifts and a return to the page.
 function pencil(t){
  const u=clamp((t-3.38)/3.35)
  const a=PI*u*28
  const lift=max(0,1-abs(u-.36)*19,1-abs(u-.72)*20)
  return [924+u*53+2.6*sin(a),741+u*7+3.1*cos(a)+1.2*sin(2*a)-lift*6,lift]
 }
 function pose(shot,t){
  const wristTilt=sin(t*3.1)+.46*sin(t*5.7)
  const breath=sin(t*2.35)
  const [px,py]=pencil(t)
  const activity=(1-smooth((t-20.4)/.8))*(.5+.5*smooth((t-14.4)/.7))
  const stroke=(t-14.8)*7.95
  // Rotation about a joint in camera space, followed by perspective division.
  function joint(cx,cy,depth,roll,pitch,yaw,tx=0,ty=0){
   const cr=cos(roll),sr=sin(roll),cp=cos(pitch),sp=sin(pitch),cyaw=cos(yaw),syaw=sin(yaw)
   return (x,y,z,weight,out)=>{
    if(weight<=0)return
    const a=x-cx,b=y-cy
    const v=b*cp-z*sp,d=b*sp+z*cp
    const u=a*cyaw+d*syaw
    const k=depth/(depth+z-d*cyaw+a*syaw)
    out[0]+=weight*((u*cr-v*sr)*k-a+tx)
    out[1]+=weight*((u*sr+v*cr)*k-b+ty)
   }
  }
  if(shot<2){
   const close=shot===0
   // Keep the ear and phone in contact. Only the grip shifts slightly.
   const earX=close?644:510,earY=close?222:217
   const grip=joint(earX,earY,1640,.005*sin(t*2.1),.008*breath,.006*sin(t*1.6))
   const write=joint(946,744,1750,.012*sin(t*23),.018*cos(t*18),.014*sin(t*10),px-946,py-744)
   return (x,y,out)=>{
    const hand=close?fade(abs(x-710-.49*(y-330)),132,184)*smooth((y-114)/100):fade(abs(x-536-.18*(y-330)),98,130)*smooth((y-130)/90)
    grip(x,y,90,hand*fade(y,close?573:502,close?815:648),out)
    if(!close&&x>650&&y>430){
     const shaft=fade(abs(x-(810+(y-521)*.61)),13,57)*smooth((y-470)/43)
     const palm=smooth((y-555)/61)*fade(x,952,1042)
     const wrist=smooth((x-655)/172)*max(shaft,palm)*fade(y,748,780)
     write(x,y,0,wrist,out)
    }
   }
  }
  const wrists=[joint(340,750,2100,.035*sin(t*5),.05*breath,.035*wristTilt,3*sin(t*3),-1.6*breath),
                joint(472,777,2100,.048*cos(t*4),.065*wristTilt,.052*breath,4*sin(t*3.5),-2*wristTilt)]
  const fingers=[396,427,502,532,554,573].map((x,i)=>{
   const phase=stroke-i*1.91
   const press=activity*max(0,cos(phase))**4
   return [x,joint(x-14,747,1900,.045*press,.32*press,-.04*press,0,2*press)]
  })
  return (x,y,out)=>{
   if(y<628||x<295||x>645)return
   // Follow the knuckles instead of translating the surrounding desk.
   const left=smooth((y-678)/17)*fade(y,747,767)*fade(x,426,449)
   const right=smooth((y-690)/18)*smooth((x+y-1178)/18)*fade(x,565,585)*fade(y,777,808)
   const area=max(left,right)*smooth((x-295)/65)
   if(!area)return
   wrists[Number(x>447)](x,y,18,area*smooth(abs(x-447)/23),out)
   for(const [cx,bend] of fingers)bend(x,y,-19,fade(abs(x-cx),4,21)*area*fade(y,713,738),out)
  }
 }
 // Native image coordinates. Hold the window, mullions and plants fixed.
 // Profiles run down the silhouette; fade inward rather than into the room.
 const outlines=[
  [[0,270,744],[65,220,749],[130,209,713],[210,234,722],[270,252,711],[328,270,749],[412,280,840],[505,200,907],[640,150,980]],
  [[0,342,570],[64,284,632],[127,256,671],[177,265,622],[255,252,606],[312,199,570],[400,130,626],[500,100,638],[620,70,631]],
  [[0,0,0],[150,0,0],[177,0,99],[212,0,160],[257,0,192],[298,0,172],[355,0,149],[421,0,140],[478,0,112],[553,0,145],[610,0,220]]
 ]
 function silhouette(id,x,y){
  if(y>630||id===1&&x>=662&&y>470)return 1
  const lines=outlines[id]
  let i=1
  while(i<lines.length-1&&lines[i][0]<y)i++
  const a=lines[i-1],b=lines[i],u=clamp((y-a[0])/(b[0]-a[0]))
  const left=a[1]+u*(b[1]-a[1]),right=a[2]+u*(b[2]-a[2])
  return smooth((right-x-6)/42)*(id===2?1:smooth((x-left-9)/45))
 }
 // Apply lens softness once, before animating the hands. Coordinates
 // follow the foreground silhouette in each of the three camera views.
 function softenForeground(paint,id){
  const paths=[
   'M0 0H784L752 220L920 355L974 610L1150 822H0Z',
   'M0 0H704L675 165L628 289L692 578L790 570L793 493L835 496L899 589L1000 645L990 760L680 764V822H0Z',
   'M0 107L222 178L233 295L148 468L230 542L340 657L584 677L610 783L556 822H0Z'
  ]
  const w=[1200,1060,670][id],h=paint.canvas.height
  const soft=document.createElement('canvas')
  soft.width=w;soft.height=h
  const ctx=soft.getContext('2d')
  const radius=[6,5,5][id]
  if('filter' in ctx){
   ctx.filter='blur('+radius+'px)'
   ctx.drawImage(paint.canvas,0,0)
   ctx.globalCompositeOperation='destination-in'
   ctx.filter='blur(16px)'
   ctx.fill(new Path2D(paths[id]))
   paint.drawImage(soft,0,0)
  }else{
   const small=document.createElement('canvas')
   small.width=Math.round(w/(radius*2));small.height=Math.round(h/(radius*2))
   small.getContext('2d').drawImage(paint.canvas,0,0,w,h,0,0,small.width,small.height)
   paint.save()
   paint.clip(new Path2D(paths[id]))
   paint.drawImage(small,0,0,w,h)
   paint.restore()
  }
 }
 function setup(img,id){
  const W=img.naturalWidth,H=img.naturalHeight
  const base=document.createElement('canvas')
  base.width=W;base.height=H
  const paint=base.getContext('2d')
  paint.drawImage(img,0,0)
  softenForeground(paint,id)
  printLogo(paint,cups[id])
  const surface=document.createElement('canvas')
  surface.width=W;surface.height=H
  surface.setAttribute('aria-hidden','true')
  img.after(surface)
  let trace
  if(id===1){
   trace=document.createElement('canvas')
   trace.width=W;trace.height=H
   surface.after(trace)
  }
  // Datei direkt geöffnet (file://): Das Foto gilt als fremd, WebGL und getImageData sind gesperrt.
  // Dann das weichgezeichnete Foto mit Tassenlogo still zeigen, statt einer schwarzen Fläche.
  let tainted=false
  try{paint.getImageData(0,0,1,1)}catch(e){tainted=true}
  const gl=tainted?null:surface.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true})
  const grid=id===2?5:9
  const cols=Math.ceil((id===2?665:1155)/grid),rows=Math.ceil(H/grid)
  const points=[],indices=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   points.push(i*grid,j*grid)
   const k=i+j*(cols+1)
   if(i<cols&&j<rows)indices.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)
  }
  const src=new Float32Array(points),dst=new Float32Array(points.length)
  const weights=new Float32Array(src.length/2)
  for(let k=0;k<src.length;k+=2){
   const x=src[k],y=src[k+1]
   weights[k/2]=smooth(min(x,y,H-y)/45)*silhouette(id,x,y)
  }
  let buffer,render
  if(tainted){
   base.setAttribute('aria-hidden','true')
   surface.replaceWith(base)
   render=()=>{}
  }else if(gl){
   const program=gl.createProgram()
   function shader(type,source){
    const sh=gl.createShader(type)
    gl.shaderSource(sh,source)
    gl.compileShader(sh)
    gl.attachShader(program,sh)
   }
   shader(gl.VERTEX_SHADER,'attribute vec2 pos,uv;varying vec2 v;uniform vec2 size;void main(){v=uv/size;gl_Position=vec4((pos/size-.5)*vec2(2.,-2.),0.,1.);}')
   shader(gl.FRAGMENT_SHADER,'precision highp float;uniform sampler2D photo;varying vec2 v;void main(){gl_FragColor=texture2D(photo,v);}')
   gl.linkProgram(program)
   if(!gl.getProgramParameter(program,gl.LINK_STATUS)){surface.replaceWith(base);return ()=>{}}
   gl.useProgram(program)
   gl.uniform2f(gl.getUniformLocation(program,'size'),W,H)
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
   try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,base)}catch(e){base.setAttribute('aria-hidden','true');surface.replaceWith(base);return ()=>{}}
   function attribute(name,data){
    const b=gl.createBuffer(),loc=gl.getAttribLocation(program,name)
    gl.bindBuffer(gl.ARRAY_BUFFER,b)
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0)
    return b
   }
   // The rest of the desk stays fixed on a separate pair of triangles.
   const fixed=[cols*grid,0,W,0,W,H,cols*grid,H]
   const n=src.length/2
   indices.push(n,n+1,n+2,n,n+2,n+3)
   attribute('uv',new Float32Array([...src,...fixed]))
   buffer=attribute('pos',new Float32Array([...src,...fixed]))
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
   render=()=>{
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,dst)
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
   }
   surface.addEventListener('webglcontextlost',()=>surface.replaceWith(base))
  }else{
   // Canvas fallback for browsers without accelerated 3D.
   const ctx=surface.getContext('2d')
   ctx.drawImage(base,0,0)
   const rgb=paint.getImageData(0,0,W,H).data
   const target=ctx.createImageData(cols*grid,H)
   const pixels=target.data
   render=()=>{
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
     const a=2*(j*(cols+1)+i),b=a+2*(cols+1)
     for(let v=0;v<grid&&j*grid+v<H;v++){
      const f=v/grid,y=j*grid+v
      const x0=dst[a]*(1-f)+dst[b]*f,y0=dst[a+1]*(1-f)+dst[b+1]*f
      const dx=((1-f)*dst[a+2]+f*dst[b+2]-x0)/grid,dy=((1-f)*dst[a+3]+f*dst[b+3]-y0)/grid
      for(let u=0;u<grid;u++){
       const x=i*grid+u
       const sx=max(0,min(W-2,2*x-x0-dx*u)),sy=max(0,min(H-2,2*y-y0-dy*u))
       const ix=sx|0,iy=sy|0,k=(iy*W+ix)*4,l=(y*cols*grid+x)*4
       const fx=sx-ix,fy=sy-iy
       for(let c=0;c<3;c++)pixels[l+c]=(1-fy)*((1-fx)*rgb[k+c]+fx*rgb[k+c+4])+fy*((1-fx)*rgb[k+c+4*W]+fx*rgb[k+c+4*W+4])
       pixels[l+3]=255
      }
     }
    }
    ctx.putImageData(target,0,0)
   }
  }
  return t=>{
   const deform=pose(id,t),out=[0,0]
   for(let k=0;k<src.length;k+=2){
    const x=src[k],y=src[k+1]
    out[0]=out[1]=0
    deform(x,y,out)
    const edge=weights[k/2]
    dst[k]=x+edge*out[0];dst[k+1]=y+edge*out[1]
   }
   render()
   if(trace){
    const ctx=trace.getContext('2d')
    ctx.clearRect(900,710,110,60)
    ctx.beginPath()
    for(let a=3.38;a<min(t,6.74);a+=.008){
     const [x,y,lift]=pencil(a)
     if(lift>.16)ctx.moveTo(x,y)
     else ctx.lineTo(x,y)
    }
    ctx.strokeStyle='#49321eb5';ctx.lineWidth=1.35;ctx.stroke()
   }
  }
 }
 const renderers=[]
 function draw(t){
  if(t<=3.65)renderers[0]?.(t)
  if(t>=3.08&&t<=7.25)renderers[1]?.(t)
  if(t>=6.5)renderers[2]?.(t)
 }
 frames.forEach((img,id)=>{
  const init=()=>{
   if(!img.naturalWidth)return
   renderers[id]=setup(img,id)
   draw(readTime())
  }
  if(img.complete)init()
  else img.addEventListener('load',init,{once:true})
 })
 return draw
}

// Rechnet ein Rechteck auf die vier Bildschirm-Ecken um. Die perspektivische
// Division gilt für die gesamte Ebene, einschließlich Schrift und Bildern.
function monitorProjection(corners, width, height) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const determinant = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / determinant;
  const h = (dx1 * dy3 - dx3 * dy1) / determinant;

  return [
    x1 - x0 + g * x1, (y1 - y0 + g * y1) * height / width, 0, g / width,
    (x3 - x0 + h * x3) * width / height, y3 - y0 + h * y3, 0, h / height,
    0, 0, 1, 0,
    x0 * width, y0 * height, 0, 1,
  ];
}

function projectMonitors() {
  const planes = [...film.querySelectorAll('.monitor-plane[data-corners]')].map((plane) => ({
    plane,
    frame: plane.parentElement,
    corners: plane.dataset.corners.split(' ').map((point) => point.split(',').map(Number)),
  }));

  function align() {
    for (const { plane, frame, corners } of planes) {
      const { width, height } = frame.getBoundingClientRect();
      if (!width || !height) continue;
      const matrix = monitorProjection(corners, width, height);
      plane.style.transform = `matrix3d(${matrix.join(',')})`;
      plane.classList.add('is-projected');
    }
  }

  align();
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(align);
    planes.forEach(({ frame }) => observer.observe(frame));
  } else {
    window.addEventListener('resize', align);
  }
}

function starte() {
var $ = function (s) { return film.querySelector(s); };
var all = function (s) { return Array.prototype.slice.call(film.querySelectorAll(s)); };
var chapters = [0, 7, 11, 15, 21];
var steps = all('.film-steps button'), pause = $('.f-pause'), slider = $('.f-scrub'), clock = $('.f-time'), replay = $('.f-replay');
var bars = all('.signal-bars').flatMap(function (signal) { return Array.from({ length: 26 }, function () { return signal.appendChild(document.createElement('i')); }); });
var reduce = matchMedia('(prefers-reduced-motion: reduce)');
var time = 0, playing = !reduce.matches, onScreen = false, frame, previous;
var code = ['<!-- Elektro Albers -->', '<main>', '  <h1>Strom, der einfach', '      funktioniert.</h1>', '  <a href="#festpreise">', '    Festpreise ansehen', '  </a>', '</main>', '', 'h1 { color: #141414; }'].join('\n');
var clamp = function (x) { return Math.min(1, Math.max(0, x)); };
var ease = function (x) { return (1 - Math.cos(Math.PI * clamp(x))) / 2; };
var picture = $('.wide'), call = $('.call'), notes = $('.notes'), caption = $('.quote'), conversation = $('.conversation');
var paths = all('.screen-right path'), steam = all('.vapour path'), codeBox = $('.screen-left pre'), brief = $('.brief'), site = $('.built'), test = $('.testing');
var briefItems = all('.brief li'), testImgs = all('.testing img');
projectMonitors();
var animateStudio = studioMotion(picture, call, notes, function () { return time; });
steps.forEach(function (button, i) {
  button.addEventListener('click', function () {
    var c = $('.cinema');
    if (c.getBoundingClientRect().top < 0) c.scrollIntoView({ block: 'center', behavior: reduce.matches ? 'instant' : 'smooth' });
    time = chapters[i]; playing = !reduce.matches;
    if (!playing) time += i === 0 ? 1 : 3;
    sync();
  });
});
function draw() {
  var t = time;
  animateStudio(t);
  call.style.opacity = 1 - ease((t - 3.1) / .52);
  notes.style.opacity = 1 - ease((t - 6.55) / .65);
  conversation.style.opacity = (1 - ease((t - 6.2) / .62)) * (1 - .98 * Math.exp(-((t - 3.36) * (t - 3.36)) / .04));
  var line = t < 3.36 ? '„Was fragen Ihre Kunden am Telefon?“' : '„Was kostet eine zusätzliche Steckdose?“';
  if (caption.textContent !== line) caption.textContent = line;
  bars.forEach(function (bar, i) { bar.style.transform = 'scaleY(' + (.12 + .88 * Math.abs(Math.sin(t * 7 + i * .49) * Math.cos(i * .17 - t * 2))) + ')'; });
  paths.forEach(function (el, i) { el.style.strokeDasharray = 1; el.style.strokeDashoffset = 1 - ease((t - 7.15 - i * .64) / .85); });
  briefItems.forEach(function (el, i) { el.style.opacity = ease((t - 7 - i * .78) / .65); });
  brief.hidden = t >= 14.8;
  codeBox.textContent = code.slice(0, Math.floor(code.length * clamp((t - 14.8) / 5.7)));
  site.style.clipPath = 'inset(0 0 ' + (100 - 100 * ease((t - 11) / 3.3)) + '% 0)';
  site.style.transform = 'translateY(' + (-36 * ease((t - 15) / 4) + 36 * ease((t - 19) / 2.3)) + '%)';
  test.style.opacity = ease((t - 21) / .65);
  testImgs.forEach(function (img, i) { img.style.transform = 'translateY(' + (-25 * ease((t - 21.7 - i * .4) / 2.2) + 25 * ease((t - 24.2) / 1.8)) + '%)'; });
  steam.forEach(function (el, i) {
    var x = (t * .32 + i / 3) % 1;
    el.style.opacity = .44 * Math.sin(Math.PI * x);
    el.style.transform = 'translate(' + Math.sin(x * 5) * 4 + 'px,' + (-28 * x) + 'px)';
  });
  steps.forEach(function (button, i) { button.setAttribute('aria-current', t >= chapters[i] && t < (i + 1 < chapters.length ? chapters[i + 1] : 27) ? 'step' : 'false'); });
  slider.value = t;
  slider.setAttribute('aria-valuetext', Math.floor(t) + ' von 26 Sekunden');
  var label = '0:' + String(Math.floor(t)).padStart(2, '0') + ' / 0:26';
  if (clock.textContent !== label) clock.textContent = label;
  var p = t >= 26 ? 'Wiederholen' : playing ? 'Pause' : 'Abspielen';
  if (pause.textContent !== p) pause.textContent = p;
}
function tick(now) {
  if (now - previous >= 32) { time = Math.min(26, time + (now - previous) / 1000); previous = now; draw(); }
  if (time < 26) frame = requestAnimationFrame(tick); else { playing = false; draw(); }
}
function sync() {
  cancelAnimationFrame(frame);
  draw();
  previous = performance.now();
  if (playing && onScreen && !document.hidden) frame = requestAnimationFrame(tick);
}
pause.addEventListener('click', function () { if (time >= 26) time = 0; playing = !playing; sync(); });
replay.addEventListener('click', function () { time = 0; playing = true; sync(); });
slider.addEventListener('input', function () { time = +slider.value; playing = false; sync(); });
reduce.addEventListener ? reduce.addEventListener('change', function () { playing = !reduce.matches; sync(); }) : 0;
document.addEventListener('visibilitychange', sync);
new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting && en[0].intersectionRatio >= .3; sync(); }, { threshold: [0, .3] }).observe($('.cinema'));
sync();
}
})();
