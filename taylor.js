'use strict';
const formatTaylor=(n,p=6)=>n.toFixed(p).replace('.',',').replace('-','−');
const tex=(n,p=6)=>formatTaylor(n,p).replace('−','-').replace(',','{,}');
const math=s=>katex.renderToString(s,{output:'mathml'});
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const motion=matchMedia('(prefers-reduced-motion: no-preference)');
const mobile=matchMedia('(max-width:740px) and (max-aspect-ratio:4/3)');
const names=['Loss thực','Taylor bậc 1','Taylor bậc 2'];
const inks=['#00758a','#c03a5d','#81501a'];
const svg=$('plot'),slider=$('slider');
const visible=[true,false,false];
const lambda=.25, gamma=0;
const sumOf=(rows,fn)=>rows.reduce((s,r)=>s+fn(r),0);
// z is the score before this round. The slider scales the new tree as a whole.
const logistic=(y,z)=>Math.max(z,0)-y*z+Math.log1p(Math.exp(-Math.abs(z)));
function samples(t){
  return homes.map(({id,y},i)=>{
    const z=t===1?0:rounds[0].z[i],p=1/(1+Math.exp(-z));
    const w=rounds[t-1].z[i]-z;
    return {id,y,z,p,w,g:p-y,h:p*(1-p),loss:logistic(y,z)};
  });
}
let room=null,round=2,alpha=0,rows,model,values;
let spanY,originY;
const spanX=2.4;
function objective(data){
  const base=sumOf(data,r=>r.loss);
  const first=sumOf(data,r=>r.g*r.w);
  const second=sumOf(data,r=>r.h*r.w*r.w/2);
  const leaves=rounds[round-1].tree.children;
  const reg=lambda*sumOf(leaves,r=>r.leaf*r.leaf)/2;
  const penalty=a=>gamma*leaves.length+reg*a*a;
  const loss=a=>sumOf(data,r=>logistic(r.y,r.z+a*r.w));
  const evaluate=(j,a,penalized,drop)=>{
    const raw=j===0?loss(a):base+a*first+(j===2?a*a*second:0);
    return raw+Number(penalized)*penalty(a)-drop*base;
  };
  return {base,first,second,penalty,loss,evaluate};
}
const penalized=()=>room===null&&$('penalty').checked;
const dropped=()=>$('drop').checked;
function setupChoices(id,labels,choose){
  $(id).replaceChildren(...labels.map((s,j)=>{
    const b=document.createElement('button');b.textContent=s;
    b.onclick=()=>choose(j);return b;
  }));
}
function press(id,active){
  Array.from($(id).children).forEach((b,j)=>b.setAttribute('aria-pressed',active(j)));
}
setupChoices('rounds',[1,2],j=>{round=j+1;selectSample()});
setupChoices('legend',names,j=>{
  if(visible[j]&&visible.filter(Boolean).length===1)return;
  visible[j]=!visible[j];
  updateControls();change(alpha);moveTo(focused?detailView():centered(target.k));
});
names.forEach((name,j)=>{
  const btn=$('legend').children[j];
  btn.innerHTML=`<span><i aria-hidden="true" class="swatch s${j}" style="--c:${inks[j]}"></i>${name}</span><b id="v${j}"></b>`;
  btn.setAttribute('aria-label',name);
});
function updateControls(){
  names[0]=penalized()?(dropped()?'Δ Mục tiêu':'Mục tiêu'):dropped()?'Δ Loss':'Loss thực';
  const exact=$('legend').firstElementChild;
  exact.querySelector('span').lastChild.textContent=names[0];
  exact.setAttribute('aria-label',names[0]);
  press('legend',j=>visible[j]);
  Array.from($('legend').children).forEach((b,j)=>b.setAttribute('aria-disabled',visible[j]&&visible.filter(Boolean).length===1));
  const table=$('rows').closest('table');
  table.classList.toggle('linear',visible[1]||visible[2]);
  table.classList.toggle('quadratic',visible[2]);
  $('penalty').disabled=room!==null;
  $('penalty').parentElement.title=room===null?'γ = 0, λ = 0,25':'Số hạng phạt tính cho toàn cây';
  $('penalty').parentElement.hidden=room!==null;
  fitRange();
}
function showRoom(index,reset=false){
  if(reset){
    selected=index;
    document.dispatchEvent(new CustomEvent('roomchange',{detail:selected}));
    round=2;alpha=0;visible.splice(0,3,true,false,false);
    $('penalty').checked=$('drop').checked=false;
    room=null;
  }else room=index;
  if(room!==null){
    selected=room;
    document.dispatchEvent(new CustomEvent('roomchange',{detail:room}));
  }
  selectSample();
}
$('all').onclick=()=>showRoom(null);
$('rows').onclick=e=>{
  const tr=e.target.closest('tr');
  if(tr)showRoom(room===tr.sectionRowIndex?null:tr.sectionRowIndex);
};
function selectSample(){
  press('rounds',j=>j+1===round);
  rows=samples(round);
  model=objective(room===null?rows:[rows[room]]);
  $('scope').textContent=room===null?'Tổng 9 phòng':'Phòng '+rows[room].id;
  $('all').hidden=room===null;
  $('prev').innerHTML=math('\\hat y_i^{('+(round-1)+')}');
  $('step').innerHTML=math('f_'+round+'(x_i)');
  const prevFocus=document.activeElement.closest('#rows tr')?.sectionRowIndex;
  $('rows').innerHTML=rows.map((r,i)=>`<tr class="${i===room?'active':''}">
    <th scope="row"><button aria-pressed="${i===room}" aria-label="Phòng ${r.id}">${r.id}</button></th>
    <td>${r.y}</td><td>${formatTaylor(r.z,3)}</td><td>${formatTaylor(r.w,3)}</td>
    <td>${formatTaylor(r.g,3)}</td><td>${formatTaylor(r.h,3)}</td><td id="loss${i}"></td></tr>`).join('');
  if(prevFocus!==undefined)$('rows').rows[prevFocus].querySelector('button').focus({preventScroll:true});
  updateControls();
  change(alpha);
  moveTo(baseView(),0);
}
// Use the same scale before and after subtracting the constant. Reserve
// vertical space for the displacement, even if the loss is nearly flat.
function fitRange(){
  const bounds=[];
  for(let step=0;step<=40;step++){
    for(const j of [0,1,2]){
      if(visible[j])bounds.push(model.evaluate(j,step/20,penalized(),0));
    }
  }
  const min=Math.min(...bounds),max=Math.max(...bounds);
  const margin=Math.min(model.base,(max-min)*.32);
  spanY=Math.max(.2,(max-min+margin)*1.14);
  originY=(min+max-margin)/2-(dropped()?model.base-margin:0);
}
const formulas=new Map();
function formula(key){
  if(!formulas.has(key))formulas.set(key,math(key));
  return formulas.get(key);
}
function readout(){
  const order=visible[2]?2:visible[1]?1:0;
  const {base,first,second,penalty,loss}=model;
  const n=room===null?'9 phòng':'phòng '+rows[room].id;
  const term=(title,value,cls='')=>`<div class="metric ${cls}"><span>${title}</span><b>${formatTaylor(value)}</b></div>`;
  const op=sign=>`<span class="op">${sign}</span>`;
  let s='';
  function add(title,value){
    const hasTerm=s.length>0;
    if(hasTerm)s+=op(value<0?'−':'+');
    s+=term(title,hasTerm?Math.abs(value):value);
  }
  const factor=alpha===1?'':slider.value+'\\%\\,';
  if(order){
    if(!dropped())add('Loss cũ',base);
    const sum=room===null?'\\sum_i ':'';
    const step=factor+'f_'+round+'(x_i)';
    add(formula(sum+'g_i\\,'+(factor?'('+step+')':step)),first*alpha);
    if(order===2)add(formula(sum+'\\tfrac12 h_i('+step+')^2'),second*alpha**2);
  }else{
    add(room===null?'Tổng loss mới':'Loss thực',loss(alpha));
    if(dropped())add('Loss cũ',-base);
  }
  if(penalized())add(formula('\\Omega('+factor+'f_'+round+')'),penalty(alpha));
  if(order||penalized()||dropped()){
    const title=order===2&&dropped()&&penalized()?'Mục tiêu (3)':order?'Taylor bậc '+order:penalized()?'Mục tiêu':'Thay đổi loss';
    s+=op('≈')+term(title,values[order],'result');
  }else{
    s+=op('−')+term('Loss cũ · '+n,base)+op('≈')+term('Thay đổi',values[0]-base,'result');
  }
  $('values').innerHTML=s;
}
function change(a){
  alpha=a;
  const percent=Math.round(a*100);
  slider.value=percent;
  slider.setAttribute('aria-valuetext',percent+'%');
  $('num').textContent=percent+'%';
  press('presets',j=>percent===j*100);
  values=names.map((_,j)=>model.evaluate(j,a,penalized(),Number(dropped())));
  values.forEach((v,j)=>{
    $('v'+j).textContent=visible[j]?formatTaylor(v):'';
  });
  rows.forEach((r,i)=>$('loss'+i).textContent=formatTaylor(logistic(r.y,r.z+a*r.w),3));
  const r=rows[room];
  $('detail').innerHTML=r?
    math('z_{'+(room+1)+'}\\approx '+tex(r.z,3)+(a*r.w<0?'-':'+')+tex(Math.abs(a*r.w),3)+'\\approx '+tex(r.z+a*r.w,4)):
    '<span>Tổng loss</span><strong>'+formatTaylor(model.loss(a))+'</strong>';
  readout();
}
function setContribution(percent){
  change(percent/100);
  moveTo(focused?detailView():centered(target.k),0);
}
slider.oninput=()=>setContribution(slider.valueAsNumber);
for(const button of $('presets').children)button.onclick=()=>setContribution(Number(button.value));
for(const id of ['penalty','drop'])$(id).onchange=()=>{
  updateControls();change(alpha);moveTo(focused?detailView():baseView(),380);
};
let W,H,L,R,T,B;
function fit(){
  document.querySelector('main').style.zoom=mobile.matches?1:Math.min(innerWidth/1280,innerHeight/720);
  W=mobile.matches?540:736; H=mobile.matches?402:323;
  L=mobile.matches?94:78; R=W-26; T=41; B=H-30;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  if(view)draw();
}

let view,target,animation=0,focused=false;
const baseView=()=>({x:1,y:originY,k:1});
function centered(k){
  const a=baseView(),j=visible[0]?0:visible[2]?2:1;
  const u=Math.max(1,k*k);
  return {x:alpha+(a.x-alpha)/u,y:values[j]+(a.y-values[j])/u,k};
}
function detailView(){
  const ys=values.filter((_,j)=>visible[j]).sort((a,b)=>a-b);
  const gaps=ys.slice(1).map((v,j)=>v-ys[j]);
  const j=gaps.indexOf(Math.min(...gaps)),gap=gaps[j]??0;
  return {x:alpha,y:j<0?ys[0]:(ys[j]+ys[j+1])/2,k:gap?clamp(Math.round(.19*spanY/gap),2,512):16,detail:true};
}
function moveTo(goal,ms=240){
  cancelAnimationFrame(animation);
  goal={...goal,opacity:visible.map(Number),range:spanY,cut:Number(dropped()),reg:Number(penalized())};
  target=goal;focused=!!goal.detail;
  $('closer').setAttribute('aria-pressed',focused);
  if(!view||!motion.matches||!ms||(view.x===goal.x&&view.y===goal.y&&view.k===goal.k&&view.range===goal.range&&view.cut===goal.cut&&view.reg===goal.reg&&view.opacity.every((o,j)=>o===goal.opacity[j]))){view=goal;draw();return}
  const from=view,start=performance.now();
  // Interpolate on a logarithmic scale. Keep the anchor stable throughout zoom.
  function tick(time){
    const t=clamp((time-start)/ms,0,1),u=1-(1-t)**3;
    const k=from.k*(goal.k/from.k)**u;
    const v=Math.abs(from.k-goal.k)<1e-7?u:(1/k-1/from.k)/(1/goal.k-1/from.k);
    const mix=(a,b)=>a+(b-a)*u;
    view=t===1?goal:{
      k,range:mix(from.range,goal.range),cut:mix(from.cut,goal.cut),reg:mix(from.reg,goal.reg),
      opacity:from.opacity.map((o,j)=>mix(o,goal.opacity[j])),
      x:from.x+(goal.x-from.x)*v,y:from.y+(goal.y-from.y)*v
    };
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
  const l=(1-view.cut)*model.base;
  const f=names.map((_,j)=>a=>model.evaluate(j,a,view.reg,view.cut));
  const values=f.map(fn=>fn(alpha));
  const {x,y,k}=view,sx=spanX/k,sy=view.range/k;
  const X=a=>L+(R-L)*(.5+(a-x)/sx),Y=b=>B-(B-T)*(.5+(b-y)/sy);
  let s=`<defs><clipPath id="bounds"><rect x="${L}" y="${T}" width="${R-L}" height="${B-T}"/></clipPath></defs>`;
  const grid=(path,n)=>`<path stroke="${n?'#e0e7ef':'#9aaabd'}" d="${path}"/>`;
  for(const [n,text] of ticks((x-sx/2)*100,(x+sx/2)*100,mobile.matches?5:9))
    s+=grid('M'+X(n/100)+' '+T+' V'+B,n)+label(X(n/100),B+23,text+'%');
  for(const [n,text] of ticks(y-sy/2,y+sy/2,8))
    s+=grid('M'+L+' '+Y(n)+' H'+R,n)+label(L-11,Y(n)+5,text,'end');
  const px=X(alpha),center=L<=px&&px<=R;
  s+=label(6,24,names[0],'start','tag');
  if(center){
    const tx=clamp(px,mobile.matches?167:143,R-29);
    s+=label(tx,24,slider.value+'%','middle','tag');
    s+=`<path d="M${tx} 30 L${px} ${T} V${B}" stroke="#53657a" stroke-width="1.45" stroke-dasharray="5 5" fill="none"/>`;
  }
  s+='<g clip-path="url(#bounds)">';
  for(const [j,fn] of f.entries()){
    if(!view.opacity[j])continue;
    let path='';
    for(let i=0;i<=200;i++){
      const u=i/200;
      path+=(i?' L':'M')+(L+(R-L)*u).toFixed(2)+' '+Y(fn(x+(u-.5)*sx)).toFixed(2);
    }
    s+=`<path d="${path}" fill="none" stroke="${inks[j]}" opacity="${view.opacity[j]}" stroke-width="${j===0?3.6:3}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${['none','11 7','2 6'][j]}"/>`;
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
    if(Math.hypot(px-X(0),py-Y(l))<10)continue;
    s+=mark(px,py,group.map(pt=>inks[pt.j]));
    merged ||= group.length>1;
  }
  if(view.detail&&groups.length===2&&!merged&&groups[1][0].y-groups[0][0].y>=38){
    for(const [pos,group] of groups.entries()){
      const {j,y:py}=group[0], dy=pos?1:-1, dir=f[j](alpha+.0001)<f[j](alpha)?-dy:dy;
      const dx=mobile.matches?24:44,length=mobile.matches?180:226;
      const x0=dir>0?px+dx:px-dx-length;
      const ty=py+dy*40;
      s+='<path stroke="'+inks[j]+'" d="M'+(px+dir*6)+' '+py+' L'+(px+dx*dir)+' '+ty+'"/>';
      s+='<rect x="'+x0+'" y="'+(ty-16)+'" width="'+length+'" height="32" rx="6" fill="white" stroke="'+inks[j]+'"/>';
      s+='<text x="'+(x0+length/2)+'" y="'+(ty+5)+'" text-anchor="middle" style="fill:'+inks[j]+';font-weight:700;font-size:'+(mobile.matches?15:16)+'px">'+names[j]+' · '+formatTaylor(values[j])+'</text>';
    }
  }
  s+=mark(X(0),Y(l),['#142239'])+'</g>';
  svg.innerHTML=s;
  const outside=visible.map((vis,j)=>vis&&(Y(values[j])<T||Y(values[j])>B)?names[j]:'').filter(Boolean);
  document.querySelector('.footnote span').style.visibility=X(0)<L||X(0)>R||Y(l)<T||Y(l)>B?'hidden':'visible';
  const note=!center?'Mức đã chọn nằm ngoài khung':outside.length===1?outside[0]+' nằm ngoài khung':'';
  if($('shared').textContent!==note)$('shared').textContent=note;
  $('home').textContent=formatTaylor(k,k<10&&Math.abs(k-Math.round(k))>.045?1:0)+'×';
}
window.addEventListener('resize',fit);
fit();selectSample();
