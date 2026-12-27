'use strict';
const formatTaylor=(n,p=6)=>n.toFixed(p).replace('.',',').replace('-','−');
const tex=(n,p=6)=>formatTaylor(n,p).replace('−','-').replace(',','{,}');
const math=s=>katex.renderToString(s,{output:'mathml'});
const signed=n=>(n>0?'+':'')+formatTaylor(n);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const motion=matchMedia('(prefers-reduced-motion: no-preference)');
const mobile=matchMedia('(max-width:740px) and (max-aspect-ratio:4/3)');
const names=['Loss thực','Taylor bậc 1','Taylor bậc 2'];
const inks=['#00758a','#c03a5d','#81501a'],lights=['#6ee0ef','#ff93af','#ffd194'];
const svg=$('plot'),slider=$('slider');
let room=selected, round=2, d, z, l, p, y, g, h, f, values, next, learned;
const visible=[true,true,true];
function setupChoices(id,labels,choose){
  $(id).replaceChildren(...labels.map((s,j)=>{
    const b=document.createElement('button');b.textContent=s;
    b.onclick=()=>choose(j);return b;
  }));
}
function press(id,active){
  Array.from($(id).children).forEach((b,j)=>b.setAttribute('aria-pressed',active(j)));
}
const swatch=(j,palette)=>`<i aria-hidden="true" class="swatch s${j}" style="--c:${palette[j]}"></i>`;
setupChoices('rooms',homes.map(r=>r.id),j=>{room=j;selectSample()});
setupChoices('rounds',[1,2],j=>{round=j+1;selectSample()});
setupChoices('legend',names,j=>{
  if(visible[j]&&visible.filter(Boolean).length===1) return;
  visible[j]=!visible[j];updateLegend();moveTo(baseView());
});
function updateLegend(){
  press('legend',j=>visible[j]);
  Array.from($('legend').children).forEach((b,j)=>b.setAttribute('aria-disabled',visible[j]&&visible.filter(Boolean).length===1));
}
names.forEach((name,j)=>{
  $('legend').children[j].insertAdjacentHTML('afterbegin',swatch(j,inks));
  $('values').insertAdjacentHTML('beforeend',`<div class="metric"><div class="mname">${swatch(j,lights)}${name}</div><b id="v${j}"></b><small id="e${j}"></small></div>`);
});
function selectSample(){
  selected=room;
  document.dispatchEvent(new CustomEvent('roomchange',{detail:room}));
  press('rooms',j=>j===room);press('rounds',j=>j+1===round);
  const k=room+1;
  z=round===1?0:rounds[0].z[room];
  y=homes[room].y;p=1/(1+Math.exp(-z));g=p-y;h=p*(1-p);
  learned=rounds[round-1].z[room]-z;
  const loss=x=>Math.log1p(Math.exp(x))-y*x;
  l=loss(z);
  f=[loss,x=>l+g*(x-z),x=>l+g*(x-z)+h*(x-z)**2/2];
  $('room').textContent='Phòng '+homes[room].id;
  $('truth').innerHTML=math('y_'+k+'='+y);
  $('prev').innerHTML=math('\\hat y_{'+k+'}^{('+(round-1)+')}'+(z?'\\approx '+tex(z):'=0'));
  $('prob').innerHTML=math('p_'+k+'\\approx '+tex(p*100,2)+'\\%');
  $('loss').innerHTML=math('\\ell_'+k+'\\approx '+tex(l));
  $('gradient').textContent=signed(g);$('hessian').textContent=formatTaylor(h);
  $('g').innerHTML=math('g_'+k+'\\approx '+tex(p)+'-'+y);
  $('h').innerHTML=math('h_'+k+'\\approx '+tex(p)+'\\cdot(1-'+tex(p)+')');
  $('what').innerHTML=math('f_'+round+'(x_{'+k+'})');
  change(learned);moveTo(baseView(),0);
}
function change(delta){
  d=delta;next=z+d;values=f.map(fn=>fn(next));
  slider.value=d;slider.setAttribute('aria-valuetext',signed(d));
  $('num').textContent=signed(d);$('score').textContent=formatTaylor(next);
  $('add').innerHTML=math('z\\approx '+tex(z,z?6:0)+(d<0?'-':'+')+tex(Math.abs(d)));
  values.forEach((v,j)=>{
    $('v'+j).textContent=formatTaylor(v);
    $('e'+j).innerHTML=j?'Sai số tuyệt đối <span>'+formatTaylor(Math.abs(values[0]-v))+'</span>':'z = '+formatTaylor(next);
  });
}
slider.oninput=()=>{change(Math.round(slider.valueAsNumber*100)/100);moveTo(focused?detailView():centered(target.k),0)};
slider.onkeydown=e=>{
  if(!['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(e.key))return;
  e.preventDefault();change(clamp(Math.round(d*100+(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1)),-200,200)/100);
  moveTo(focused?detailView():centered(target.k),0);
};
$('reset').onclick=()=>{change(learned);moveTo(baseView())};

// Coordinates stay in score and loss units. Zoom changes the visible domain only.
let W,H,L,R,T,B;
function fit(){
  document.querySelector('main').style.zoom=mobile.matches?1:Math.min(innerWidth/1280,innerHeight/720);
  W=mobile.matches?540:814; H=mobile.matches?402:350;
  L=mobile.matches?94:78; R=W-26; T=41; B=H-30;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  if(view)draw();
}
const spanX=6.6,spanY=4.1;
let view,target,animation=0,focused=false;
const baseView=()=>({x:z>1?1:0,y:1.2,k:1});
function centered(k){
  const a=baseView(),j=visible[0]?0:visible[2]?2:1;
  const u=Math.max(1,k*k);
  return {x:next+(a.x-next)/u,y:values[j]+(a.y-values[j])/u,k};
}
function detailView(){
  const ys=values.filter((_,j)=>visible[j]).sort((a,b)=>a-b);
  const gaps=ys.slice(1).map((v,j)=>v-ys[j]);
  const j=gaps.indexOf(Math.min(...gaps)),gap=gaps[j]??0;
  return {x:next,y:j<0?ys[0]:(ys[j]+ys[j+1])/2,k:gap?clamp(Math.round(.79/gap),2,512):16,detail:true};
}
function moveTo(goal,ms=240){
  cancelAnimationFrame(animation);
  target=goal;focused=!!goal.detail;
  $('closer').setAttribute('aria-pressed',focused);
  if(!view||!motion.matches||!ms||(view.x===goal.x&&view.y===goal.y&&view.k===goal.k)){view=goal;draw();return}
  const from=view,start=performance.now();
  // Interpolate on a logarithmic scale. Keep the anchor stable throughout zoom.
  function tick(time){
    const t=clamp((time-start)/ms,0,1),u=1-(1-t)**3;
    const k=from.k*(goal.k/from.k)**u;
    const v=Math.abs(from.k-goal.k)<1e-7?u:(1/k-1/from.k)/(1/goal.k-1/from.k);
    view=t===1?goal:{k,x:from.x+(goal.x-from.x)*v,y:from.y+(goal.y-from.y)*v};
    draw();
    if(t<1)animation=requestAnimationFrame(tick);
  }
  animation=requestAnimationFrame(tick);
}
function scaleBy(factor){
  const k=clamp(target.k*factor,.5,512);
  if(k===target.k)return;
  if(k<=1)return moveTo(centered(k));
  const a=target.x,b=target.y;
  if(focused||target.manual){
    moveTo({x:a,y:b,k,manual:true});
  }else moveTo(centered(k));
}
$('plus').onclick=()=>scaleBy(2);$('minus').onclick=()=>scaleBy(.5);
$('closer').onclick=()=>moveTo(focused?baseView():detailView(),370);
$('home').onclick=()=>moveTo(baseView());
svg.ondblclick=$('closer').onclick;
function coords(e){
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  return {x:(p.x-L)/(R-L)-.5,y:.5-(p.y-T)/(B-T)};
}
function zoomAround(a,b,old,k){
  return {x:old.x+spanX*(a.x/old.k-b.x/k),y:old.y+spanY*(a.y/old.k-b.y/k),k,manual:true};
}
svg.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  const pt=coords(e),n=e.deltaY*(e.deltaMode?18:1);
  const k=clamp(target.k*Math.exp(-clamp(n,-250,250)*.004),.5,512);
  moveTo(zoomAround(pt,pt,target,k),145);
},{passive:false});
const pointers=new Map();
function gesture(){
  const [a,b]=pointers.values();
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,dist:Math.hypot((a.x-b.x)*(R-L),(a.y-b.y)*(B-T))}:a;
}
svg.onpointerdown=e=>{
  if(e.button!==0||pointers.size>=2)return;
  svg.setPointerCapture(e.pointerId);pointers.set(e.pointerId,coords(e));
};
svg.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  const a=gesture();pointers.set(e.pointerId,coords(e));const b=gesture();
  moveTo(zoomAround(a,b,view,clamp(view.k*(a.dist?b.dist/a.dist:1),.5,512)),0);
};
svg.onlostpointercapture=e=>pointers.delete(e.pointerId);
svg.onkeydown=e=>{
  const {key}=e;
  if(e.ctrlKey||e.metaKey)return;
  if(['+','=','-'].includes(key))scaleBy(key==='-'?.5:2);
  else if(key==='Home')moveTo(baseView());
  else if(key.startsWith('Arrow')){
    const {x,y,k}=target;
    moveTo({x:x+(Number(key==='ArrowRight')-Number(key==='ArrowLeft'))*spanX/k/8,
            y:y+(Number(key==='ArrowUp')-Number(key==='ArrowDown'))*spanY/k/8,k,manual:true},130);
  }else return;
  e.preventDefault();
};
// Keep tick labels readable and use the same point radius at every scale.
function ticks(start,end,count){
  const raw=(end-start)/count,base=10**Math.floor(Math.log10(raw));
  const step=[1,2,5,10].find(n=>n*base>=raw)*base;
  const digits=Math.max(0,Math.ceil(-Math.log10(step)-1e-9));
  return Array.from({length:Math.max(0,Math.floor(end/step)-Math.ceil(start/step)+1)},(_,i)=>{
    const v=(Math.ceil(start/step)+i)*step;
    return [v,formatTaylor(v,digits)];
  });
}
const label=(x,y,text,anchor='middle',type='')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" class="${type}">${text}</text>`;
function mark(x,y,colors){
  const r=colors.length>1?4.4:3.25;
  let s=`<circle cx="${x}" cy="${y}" r="${r+.95}" fill="white"/>`;
  const at=j=>[x+r*Math.cos(j*2*Math.PI/colors.length),y+r*Math.sin(j*2*Math.PI/colors.length)].join(' ');
  if(colors.length===1)return s+`<circle cx="${x}" cy="${y}" r="${r}" fill="${colors[0]}"/>`;
  return s+colors.map((c,j)=>`<path fill="${c}" d="M${x} ${y} L${at(j)} A${r} ${r} 0 0 1 ${at(j+1)}Z"/>`).join('');
}
function draw(){
  const {x,y,k}=view,sx=spanX/k,sy=spanY/k;
  const X=a=>L+(R-L)*(.5+(a-x)/sx),Y=b=>B-(B-T)*(.5+(b-y)/sy);
  let s=`<defs><clipPath id="bounds"><rect x="${L}" y="${T}" width="${R-L}" height="${B-T}"/></clipPath></defs>`;
  const grid=(path,n)=>`<path stroke="${n?'#e0e7ef':'#9aaabd'}" d="${path}"/>`;
  for(const [n,text] of ticks(x-sx/2,x+sx/2,mobile.matches?5:9))
    s+=grid('M'+X(n)+' '+T+' V'+B,n)+label(X(n),B+23,text);
  for(const [n,text] of ticks(y-sy/2,y+sy/2,8))
    s+=grid('M'+L+' '+Y(n)+' H'+R,n)+label(L-11,Y(n)+5,text,'end');
  const px=X(next),center=L<=px&&px<=R;
  s+=label(L,24,'Loss','start','tag');
  if(center){
    const tx=clamp(px,L+(mobile.matches?180:140),R-(mobile.matches?115:96));
    s+=label(tx,24,'Điểm mới  z = '+formatTaylor(next,4),'middle','tag');
    s+=`<path d="M${tx} 30 L${px} ${T} V${B}" stroke="#53657a" stroke-width="1.45" stroke-dasharray="5 5" fill="none"/>`;
  }
  s+='<g clip-path="url(#bounds)">';
  for(const [j,fn] of f.entries()){
    if(!visible[j])continue;
    let path='';
    for(let i=0;i<=200;i++){
      const u=i/200;
      path+=(i?' L':'M')+(L+(R-L)*u).toFixed(2)+' '+Y(fn(x+(u-.5)*sx)).toFixed(2);
    }
    s+=`<path d="${path}" fill="none" stroke="${inks[j]}" stroke-width="${j===0?3.6:3}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${['none','11 7','2 6'][j]}"/>`;
  }
  const dots=values.map((v,j)=>({y:Y(v),j})).filter(pt=>visible[pt.j]&&pt.y>=T&&pt.y<=B&&center).sort((a,b)=>a.y-b.y);
  const groups=[];
  for(const pt of dots){
    const last=groups.at(-1);
    if(last&&pt.y-last[0].y<8)last.push(pt);
    else groups.push([pt]);
  }
  let merged=false;
  for(const group of groups){
    const py=group.reduce((sum,pt)=>sum+pt.y,0)/group.length;
    if(Math.hypot(px-X(z),py-Y(l))<10)continue;
    s+=mark(px,py,group.map(pt=>inks[pt.j]));
    merged ||= group.length>1;
  }
  if(view.detail&&groups.length===2&&!merged&&groups[1][0].y-groups[0][0].y>=38){
    for(const [pos,group] of groups.entries()){
      const {j,y:py}=group[0], dy=pos?1:-1, dir=y?-dy:dy;
      const dx=mobile.matches?24:44,length=mobile.matches?180:226;
      const x0=dir>0?px+dx:px-dx-length;
      const ty=py+dy*40;
      s+='<path stroke="'+inks[j]+'" d="M'+(px+dir*6)+' '+py+' L'+(px+dx*dir)+' '+ty+'"/>';
      s+='<rect x="'+x0+'" y="'+(ty-16)+'" width="'+length+'" height="32" rx="6" fill="white" stroke="'+inks[j]+'"/>';
      s+='<text x="'+(x0+length/2)+'" y="'+(ty+5)+'" text-anchor="middle" style="fill:'+inks[j]+';font-weight:700;font-size:'+(mobile.matches?15:16)+'px">'+names[j]+' · '+formatTaylor(values[j])+'</text>';
    }
  }
  s+=mark(X(z),Y(l),['#142239'])+'</g>';
  svg.innerHTML=s;
  const outside=visible.map((vis,j)=>vis&&(Y(values[j])<T||Y(values[j])>B)?names[j]:'').filter(Boolean);
  document.querySelector('.footnote span').style.visibility=X(z)<L||X(z)>R||Y(l)<T||Y(l)>B?'hidden':'visible';
  const note=!center?'Điểm mới nằm ngoài khung':outside.length===1?outside[0]+' nằm ngoài khung':merged?'Chấm chia màu khi các điểm quá gần nhau':d===0?'Ba đường trùng tại điểm khai triển':'';
  if($('shared').textContent!==note)$('shared').textContent=note;
  $('home').textContent=formatTaylor(k,k<10&&Math.abs(k-Math.round(k))>.045?1:0)+'×';
}
function showRoom(index,reset=false){
  if(reset){ round=2; visible.fill(true); updateLegend(); }
  room=index;
  selectSample();
}
window.addEventListener('resize',fit);
fit();updateLegend();selectSample();
