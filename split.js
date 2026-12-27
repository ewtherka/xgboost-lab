(()=>{
"use strict";
// First boosting round, with base probability 0.5 and unit learning rate.
const rooms=[...homes].sort((a,b)=>a.x-b.x);
const $=id=>document.getElementById(id);
const fmt=(v,p=6)=>v.toFixed(p).replace('.',',').replace('-','−');
const short=v=>fmt(v,2).replace(/,00$/,'').replace(/0$/,'')||'0';
const math=src=>katex.renderToString(src,{output:'mathml',displayMode:true});
const tex=v=>short(v).replace('−','-').replace(',','{,}');
const motion=matchMedia('(prefers-reduced-motion: no-preference)');
const lambda=.25,gamma=0;
function stats(data){
 const g=data.reduce((s,r)=>s+.5-r.y,0),h=data.length*.25;
 return {data,g,h,w:-g/(h+lambda),q:-.5*g*g/(h+lambda)};
}
const parentQ=stats(rooms).q;
const choices=rooms.slice(1).map((r,k)=>{
 const cut=(r.x+rooms[k].x)/2;
 const left=stats(rooms.slice(0,k+1)),right=stats(rooms.slice(k+1));
 return {cut,left,right,gain:parentQ-left.q-right.q-gamma};
});
const best=choices.reduce((a,b)=>a.gain>b.gain?a:b);
const pretty=v=>fmt(v).replace(/0+$/,'').replace(/,$/,'');
const signed=v=>(v>0?'+':'')+pretty(v);
function graph({g,h,q,w},side){
 const X=x=>39+(x+2.5)*104,Y=y=>70-34*y;
 const cx=X(w),cy=Y(q);
 const coords=Array.from({length:161},(_,i)=>{
   const x=i*5/160-2.5;
   return X(x).toFixed(2)+' '+Y(g*x+.5*(h+lambda)*x*x).toFixed(2);
 });
 return '<svg aria-label="Parabol có cực tiểu tại '+pretty(w)+' và '+pretty(q)+'" role="img" class="graph" viewBox="0 0 580 180">'+
 '<defs><clipPath id="box'+side+'"><rect x="39" y="13" width="520" height="133"/></clipPath></defs>'+
 [-2,-1,0,1,2].map(n=>'<path d="M'+X(n)+' 13V146" stroke="#e2e9f1"/><text x="'+X(n)+'" y="166" text-anchor="middle">'+short(n)+'</text>').join('')+
 [-1,0,1].map(n=>'<path d="M39 '+Y(n)+'H559" stroke="#e2e9f1"/><text x="30" y="'+(Y(n)+5)+'" text-anchor="end">'+short(n)+'</text>').join('')+
 '<path d="M39 70H558m-6 -4l6 4 -6 4 M299 146V10m-4 6l4 -6 4 6" stroke="#91a4b9" fill="none" stroke-width="1.4"/>'+
 '<text x="308" y="17" class="axis">Q(w)</text><text x="560" y="59" class="axis">w</text>'+
 '<path class="curve" clip-path="url(#box'+side+')" d="M'+coords.join('L')+'"/>'+
 '<circle class="point" cx="'+cx+'" cy="'+cy+'" r="6"/>'+
 '<text class="value" x="'+cx+'" y="'+(cy+31)+'" text-anchor="middle">('+pretty(w)+' ; '+pretty(q)+')</text></svg>';
}
// Below the minimum, the label cannot cross the curve. Keep its full width
// on the same side of the vertical axis as the point, even on small screens.
function placeLabels(){
 if(!$main.classList.contains('charts')||!$main.classList.contains('open'))return;
 for(const plot of document.querySelectorAll('.graph')){
  const label=plot.querySelector('.value');
  const x=Number(plot.querySelector('.point').getAttribute('cx'));
  const half=label.getComputedTextLength()/2;
  const [lo,hi]=x<299?[39,299]:[299,559];
  label.setAttribute('x',Math.max(lo+14+half,Math.min(x,hi-14-half)));
 }
}
function leaf(side,data){
 const {g,h,w,q}=data,l=side==='L';
 const cells=fn=>data.data.map(fn).join('');
 const calc=(formula,num)=>'<div class="formula">'+math(formula)+'<b>'+(Math.abs(num-Number(num.toFixed(6)))<1e-10?'= ':'≈ ')+pretty(num)+'</b></div>';
 const a=tex(g),b=tex(h)+'+0{,}25',sq=g<0?'('+a+')^2':a+'^2';
 const button=$('score'+side);
 button.querySelector('span').textContent=signed(w);
 button.setAttribute('aria-label',(l?'Có':'Không')+', '+signed(w)+', chi tiết hai nhánh');
 $(side).innerHTML='<table aria-label="Nhãn, gradient và Hessian của nhánh '+(l?'Có':'Không')+'"><thead><tr><th>Phòng</th>'+
 cells(r=>'<th scope="col" class="y'+r.y+'"><span data-room="'+r.id+'">'+r.id+'</span></th>')+
 '<th scope="col">Tổng</th></tr></thead><tbody><tr><th scope="row">'+math('y_i')+'</th>'+
 cells(r=>'<td>'+r.y+'</td>')+'<td></td></tr><tr><th scope="row">'+math('g_i')+'</th>'+
 cells(r=>'<td>'+short(.5-r.y)+'</td>')+'<td>G = '+short(g)+'</td></tr><tr><th scope="row">'+math('h_i')+'</th>'+
 cells(()=>'<td>0,25</td>')+'<td>H = '+short(h)+'</td></tr></tbody></table>'+
 '<div class="lower">'+graph(data,side)+'<div class="calc">'+
 calc('w^* = -\\frac{'+a+'}{'+b+'}',w)+
 calc('Q^* = -\\frac{1}{2}\\cdot\\frac{'+sq+'}{'+b+'}',q)+'</div></div>';
}
let index=-1,mode='manual',timer;
const $main=document.querySelector('main');
const narrow=matchMedia('(max-width:740px) and (max-aspect-ratio:4/3)');
function fit(){ $main.style.zoom=narrow.matches?document.documentElement.clientWidth/540:Math.min(document.documentElement.clientWidth/1280,innerHeight/720) }
fit();
addEventListener('resize',()=>{fit();placeLabels()});
document.fonts.ready.then(placeLabels);
document.fonts.addEventListener('loadingdone',placeLabels);
$('points').innerHTML=rooms.map((r,k)=>'<div class="room y'+r.y+'" style="left:'+k*12.5+'%"><b>'+r.id+'</b><i class="dot"></i><span>'+r.x+'</span></div>').join('');
const bars=choices.map(({cut,gain},k)=>{
 const b=document.createElement('button');b.className='bar';
 b.innerHTML='<i style="height:0"></i><b></b><span>'+short(cut)+'</span>';
 b.title=short(cut)+' km · Gain '+fmt(gain);b.onclick=()=>{if(mode==='done')show(k)};
 $('hist').append(b);return b;
});
function markRoom(){
 for (const cell of document.querySelectorAll('[data-room]'))
  cell.classList.toggle('tracked',cell.dataset.room===tracked);
}
let tracked;
window.showRoom=i=>{
 tracked=homes[i].id;
 markRoom();
 expand(true);
};
function show(k){
 const {cut,left,right,gain}=choices[k];
 if(k!==index){
 const pos=new Map([...document.querySelectorAll('[data-room]')].map(e=>[e.dataset.room,e.getBoundingClientRect().left]));
 $('grip').style.left=(k+.5)*12.5+'%';
 $('cut').textContent=short(cut);
 $('splits').setAttribute('aria-valuenow',cut);
 $('splits').setAttribute('aria-valuetext',short(cut)+' km');
 $('rule').textContent='Khoảng cách < '+short(cut)+' km?';
 leaf('L',left);leaf('R',right);
 if(tracked)markRoom();
 placeLabels();
 if(motion.matches&&pos.size){
 for(const e of document.querySelectorAll('[data-room]')){
  const dx=(pos.get(e.dataset.room)-e.getBoundingClientRect().left)/Number($main.style.zoom);
  if(Math.abs(dx)>1)e.animate([{transform:'translateX('+dx+'px)'},{transform:'translateX(0)'}],{duration:315,easing:'cubic-bezier(.2,.75,.25,1)'});
 }
 }
 for(const [id,v] of Object.entries({pval:parentQ,lval:left.q,rval:right.q,gain}))$(id).textContent=(id==='lval'||id==='rval')&&v<0?'('+fmt(v)+')':fmt(v);
 $('eq').textContent=[left.q,right.q,gain].every(v=>Math.abs(v-Number(v.toFixed(6)))<1e-10)?'=':'≈';
 $('gain').style.color=gain>0?'#b9dcff':gain<0?'#ff9f96':'#d6e1ee';
 index=k;
 }
 bars.forEach((b,i)=>b.setAttribute('aria-pressed',k===i));
}
function setMode(m){
 mode=m;
 $('distance').hidden=m!=='manual';$('hist').hidden=m==='manual';
 $('action').innerHTML=m==='manual'?'<svg viewBox="0 0 18 18" width="17" height="17"><path fill="currentColor" d="M3 2L16 9 3 16Z"/></svg>Tìm ngưỡng tốt nhất':m==='scan'?'Dừng quét':'← Điều chỉnh ngưỡng';
}
function start(){
 setMode('scan');
 bars.forEach(b=>{b.disabled=true;b.classList.remove('best');b.children[0].style.height='0';b.children[1].textContent=''});
 let k=0;
 const step=()=>{
  if(k===choices.length){
   setMode('done');const i=choices.indexOf(best);show(i);bars[i].classList.add('best');bars.forEach(b=>b.disabled=false);
   return;
  }
  show(k);
  const {gain}=choices[k],height=gain/best.gain*51;
  const b=bars[k];b.children[0].style.height=height+'px';b.children[1].style.bottom=height+32+'px';b.children[1].textContent=fmt(gain,4);
  k++;timer=setTimeout(step,motion.matches?720:70);
 };
 step();
}
$('action').onclick=()=>{if(mode==='manual')start();else{clearTimeout(timer);setMode('manual')}};
function pick(e){
 const r=$('ruler').getBoundingClientRect();
 show(Math.max(0,Math.min(7,Math.floor((e.clientX-r.left)*8/r.width))));
}
const slider=$('splits');
slider.onpointerdown=e=>{if(e.button===0){slider.setPointerCapture(e.pointerId);pick(e)}};
slider.onpointermove=e=>{if(slider.hasPointerCapture(e.pointerId))pick(e)};
slider.onkeydown=e=>{
 const next={ArrowLeft:index-1,ArrowRight:index+1,ArrowDown:index-1,ArrowUp:index+1,Home:0,End:7}[e.key];
 if(next!==undefined){e.preventDefault();show(Math.min(7,Math.max(0,next)))}
};
const scores=[$('scoreL'),$('scoreR')];
let trigger=scores[0];
function expand(open){
 if(!open&&mode==='scan'){clearTimeout(timer);setMode('manual')}
 $main.classList.toggle('open',open);
 if(open)placeLabels();
 scores.forEach(b=>b.setAttribute('aria-expanded',open));
 document.querySelectorAll('.extra').forEach(e=>e.inert=!open);
 if(!open){trigger.focus({preventScroll:true});if(narrow.matches)scrollTo(0,0)}
}
for(const b of scores)b.onclick=()=>{trigger=b;expand(!$main.classList.contains('open'))};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$main.classList.contains('open'))expand(false);
});
let switchEnd;
$('views').onchange=e=>{
 $main.classList.toggle('charts',e.target.value==='chart');
 placeLabels();
 $main.classList.add('switching');
 clearTimeout(switchEnd);
 switchEnd=setTimeout(()=>$main.classList.remove('switching'),240);
};
setMode('manual');show(2);
})();
