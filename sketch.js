"use strict";
(() => {
  const input = homes.map((room, i) => {
    const p = rounds[0].p[i];
    return {...room, h:p*(1-p), machine:Number(i>=4)};
  }).filter(room=>room.rent!==null);
  const groups = [0,1].map(m=>input.filter(room=>room.machine===m));
  const prices = [...new Set(input.map(room=>room.rent))].sort((a,b)=>a-b);
  const sum = rows => rows.reduce((total,room)=>total+room.h,0);
  const num = v => v.toFixed(4).replace(".",",");
  const rent = v => fmt(v,1);
  const W = sum(input);
  const local = groups.map(rows=>prices.map(x=>{
    const below=rows.filter(room=>room.rent<x), equal=rows.filter(room=>room.rent===x);
    const low=sum(below), weight=sum(equal);
    // For a missing local key, extend the exact summary with zero mass.
    return {x,below,equal,low,weight,high:low+weight};
  }));
  const merged = prices.map((x,i)=>{
    const [a,b]=local.map(rows=>rows[i]);
    return {x,low:a.low+b.low,weight:a.weight+b.weight,high:a.high+b.high};
  });
  // Algorithm 4 uses a local index t here, separate from the prune request i.
  const midpoint = r => (r.low+r.high)/2;
  function queryRank(rows,d) {
    const first=rows[0], last=rows.at(-1);
    if(d<midpoint(first))return {d,row:first,branch:'first'};
    if(d>=midpoint(last))return {d,row:last,branch:'last'};
    const right=rows.findIndex(r=>midpoint(r)>d);
    const a=rows[right-1], b=rows[right];
    const A=a.low+a.weight, B=b.high-b.weight;
    const threshold=A+B;
    const takeLeft=2*d<threshold;
    const sign=Math.abs(d-threshold/2)<=Number.EPSILON*W?'=':takeLeft?'<':'>';
    return {d,row:takeLeft?a:b,branch:takeLeft?'left':'right',a,b,A,B,threshold,sign,t:right};
  }
  // With zero-based ranks d_i = iW/b, Appendix A.4 gives x'_(i+1) = g(Q, d_i).
  function queries(b) {
    return Array.from({length:b+1},(_,index)=>queryRank(merged,index===b?W:index*W/b));
  }

  const query = new URLSearchParams(location.search);
  const chapters=[0,4,10];
  const lowerRank=7, upperRank=8;
  const views=["","merge","prune"];
  const initial=chapters[views.indexOf(query.get("view"))] ?? 0;
  const catalog=$("catalog");
  const links=[...catalog.querySelectorAll('a[href^="sketch.html"]')];
  if(!embedded && query.has("room"))linkRoom();
  function syncChapter(chapter){
    const view=views[chapters.indexOf(chapter)];
    for(const link of links){
      const target=new URL(link.href).searchParams.get("view") || "";
      if(target===view)link.setAttribute("aria-current","page");
      else link.removeAttribute("aria-current");
    }
    const url=new URL(location.href);
    if(!url.protocol.startsWith("http") || (url.searchParams.get("view") || "")===view)return;
    if(view)url.searchParams.set("view",view);
    else url.searchParams.delete("view");
    history.replaceState(null,"",url);
  }
  let step=initial, key=1, budget=3, current=0;
  let queryTab='data';
  const visited=new Set();
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const scene=$("scene"), options=$("options");
  const ease="cubic-bezier(.22,.76,.28,1)";
  const move=(el,frames,duration=560,delay=0,easing=ease)=>{
    if(el?.animate && !motion.matches)
      el.animate(frames,{duration,delay,easing,fill:"backwards"});
  };
  const html=(items,render)=>items.map(render).join("");
  const shift=(x,y)=>`translate(${x}px,${y}px)`;
  const chip=(name,id,label,active)=>`<button data-${name}="${id}" aria-pressed="${active}">${label}</button>`;

  // Use the same local KaTeX renderer as the objective demo.
  const formulas=new Map();
  function math(strings,...args){
    const tex=String.raw(strings,...args);
    if(!formulas.has(tex)) formulas.set(tex,katex.renderToString(tex,{output:'mathml'}));
    return formulas.get(tex);
  }
  const decimal=s=>s.replace(',','{,}');
  const price=x=>decimal(rent(x));
  const number=x=>decimal(num(x));
  const summary=math`Q(\mathcal D)`;
  const shortened=math`Q'(\mathcal D)`;
  $('qLabel').innerHTML=summary;
  const symbols=['r^-','\\omega','r^+'];
  const rules=['<','=','\\le','>'];
  const machine=m=>math`Q(\mathcal D_{${m+1}})`;
  function bins(m) {
    const {below,equal,x}=local[m][key];
    return [below,equal,[...below,...equal],groups[m].filter(r=>r.rent>x)];
  }
  const rentTable=$('rentTable');
  rentTable.innerHTML=`<thead><tr><th scope="row">Phòng</th>
    ${html(homes,r=>`<th scope="col">${r.id}</th>`)}</tr></thead>
    <tbody><tr><th scope="row">Giá ${math`x_i`}</th>
    ${html(homes,r=>`<td>${r.rent===null?'Thiếu':rent(r.rent)}</td>`)}</tr></tbody>`;
  function station(sets,m) {
    const y=price(prices[key]), rows=groups[m];
    const source=r=>[27,119+rows.indexOf(r)*52];
    const binX=i=>i===3?6:154+i*148;
    function block(room,i,n) {
      const [sx,sy]=source(room);
      const compact=i>=0&&sets[i].length>3;
      const hoverY=130-n*(compact?21:32);
      const [left,top]=step===0?[sx,sy]:[binX(i)+20,step===2?312-n*32:hoverY];
      return `<div class="block" data-room="${room.id}" data-bin="${i}" data-n="${n}" data-source="${sx},${sy}" data-hover="${hoverY}" data-compact="${compact}" style="left:${left}px;top:${top}px">
        <div class="solid" style="${step===1&&compact?'scale:1 .78':''}"><span class="face">${room.id} · ${num(room.h)}</span></div></div>`;
    }
    const rack=step?"":`<div class="slot"><b>Phòng · ${math`h_i`}</b>Giá thuê</div>
      ${html(rows,r=>`<div class="slot" style="top:${source(r)[1]+29}px">${r.id} · ${rent(r.rent)} triệu</div>${block(r,-1,0)}`)}`;
    return `<div class="rig ${m?'second':''}">
      <div class="machine">Máy ${m+1} · ${m?'E–I':'A–D'}<small>${m?'':'B thiếu giá'}</small></div>
      ${rack}
      ${html(sets,(set,i)=>{
        const tray=i===3;
        if(!step&&tray)return '';
        const cond=math`x_i ${rules[i]} ${y}`;
        return `<div class="weigh ${tray?'tray':''}" style="left:${binX(i)}px">
          <div class="well"></div><div class="glass"></div>
          ${tray?'<div class="exclude">Bỏ qua</div>':`<div class="scale" data-bin="${i}">${num(step===2?sum(set):0)}</div>`}
          <strong>${tray?'':math`${symbols[i]}(y)`} ${cond}</strong></div>`;
      })}
      ${step?html(sets,(set,i)=>html(set,(r,n)=>block(r,i,n))):''}
    </div>`;
  }
  function animateBlocks(){
    for(const cube of scene.querySelectorAll('.block')){
      const {bin,n,source,hover}=cube.dataset;
      const [x,y]=source.split(',').map(Number);
      const dx=x-parseInt(cube.style.left),dy=(step===1?y:+hover)-parseInt(cube.style.top);
      if(step===1){
        move(cube,[{transform:shift(dx,dy),opacity:+bin===2?0:1},
          {transform:shift(dx*.58+(+bin===3?32:0),dy*.58-28)+' rotate(-4deg)',opacity:1,offset:.45},
          {transform:'none'}],650,n*65+(+bin===2?230:0));
      }else{
        if(cube.dataset.compact==='true'){
          move(cube.firstElementChild,[{scale:'1 .78'},{scale:'1 1'}],310,n*125);
        }
        move(cube,[{transform:shift(0,dy),easing:'cubic-bezier(.44,.02,.82,.56)'},
          {transform:'scale(1.06,.92) translateY(2px)',offset:.69},
          {transform:'translateY(-6px)',offset:.82},{transform:'none'}],650,n*125);
      }
    }
    if(step===1)scene.querySelectorAll('.tray').forEach(el=>move(el,[{opacity:0},{opacity:1}],280,180));
    if(step!==2)return;
    scene.querySelectorAll('.rig').forEach((rig,m)=>{
      const sets=bins(m);
      for(const scale of rig.querySelectorAll('.scale')){
        const parts=sets[scale.dataset.bin];
        if(!parts.length)continue;
        scale.textContent=num(0);
        parts.forEach((_,i)=>{
          const delay=448+i*125;
          move(scale,[{transform:'none'},{transform:'translateY(3px)'},{transform:'none'}],120,delay);
          setTimeout(()=>{
            if(scale.isConnected) scale.textContent=num(sum(parts.slice(0,i+1)));
          },delay);
        });
      }
    });
  }

  const labels=(argument='y')=>`<div class="row labels">${html([argument,...symbols.map(s=>s+'('+argument+')')],s=>`<span>${math`${s}`}</span>`)}</div>`;
  function rowMarkup(row,classes="",pendingHigh=false) {
    return `<div class="row ${classes}" data-price="${row.x}"><b>${rent(row.x)}</b><span>${num(row.low)}</span><span>${num(row.weight)}</span><span>${pendingHigh?'—':num(row.high)}</span></div>`;
  }
  function tables(){
    return html(local,(rows,m)=>`<section class="sheet ${m?'second':''}">
      <h2>Máy ${m+1} · ${machine(m)}<small>${math`W_{${m+1}}\approx ${number(sum(groups[m]))}`}</small></h2>
      ${labels()}${html(rows.filter(r=>r.weight),r=>rowMarkup(r,r.x===prices[key]?'focus':''))}
    </section>`);
  }
  function weightRow(r,side){
    const rooms=input.filter(room=>room.rent===r.x&&(side===2||room.machine===side));
    const color=side===2?(rooms.some(room=>room.machine!==rooms[0].machine)?'mix':'m'+rooms[0].machine):'m'+side;
    return `<div class="weight ${color}" data-price="${r.x}"><b>${rent(r.x)}</b><span>${rooms.map(r=>r.id).join(' + ')}</span><b>${num(r.weight)}</b></div>`;
  }
  function weights(){
    return html([0,2,1],side=>{
      const center=side===2;
      const filled=!center||step===6;
      const rows=center?merged:local[side];
      const shown=step===4?rows.filter(r=>r.weight):rows;
      const blank='<div class="blank"></div>';
      return `<section class="lane ${center?"total":step===6?"local source":"local"}" data-side="${side}">
        <h2>${center?summary:machine(side)}</h2>
        <div class="weight titles"><span>${math`y`}</span><span>Phòng</span><span>${center?math`\omega`:math`\omega_{${side+1}}`}</span></div>
        ${html(shown,r=>filled&&r.weight?weightRow(r,side):blank)}
        ${blank.repeat(prices.length-shown.length)}
      </section>`;
    });
  }
  function animateWeights(){
    if(step===5){
      scene.querySelectorAll('.local').forEach(lane=>{
        lane.querySelectorAll('.weight[data-price]').forEach((el,i)=>{
          const from=i-prices.indexOf(+el.dataset.price);
          move(el,[{transform:shift(0,54*from)},{transform:'none'}],620,i*65);
        });
      });
      return;
    }
    scene.querySelectorAll('.source [data-price]').forEach(el=>{
      move(el,[{opacity:0},{opacity:1}],350,400+90*prices.indexOf(+el.dataset.price));
    });
    scene.querySelectorAll('.total [data-price]').forEach((el,i)=>{
      const delay=i*90;
      const distance=410;
      if(!el.classList.contains('mix')){
        const origin=el.classList.contains('m0')?-distance:distance;
        move(el,[{transform:shift(origin,0)},{transform:'none'}],710,delay,'cubic-bezier(.48,0,.23,1)');
        return;
      }
      // Only matching prices coalesce. Other rows travel with their values intact.
      local.forEach((rows,m)=>{
        const wrap=document.createElement('div');
        wrap.innerHTML=weightRow(rows[i],m);
        const copy=wrap.firstChild;
        copy.classList.add('fly');
        el.parentNode.append(copy);
        copy.style.top=el.offsetTop+'px';
        const origin=m?distance:-distance;
        move(copy,[{transform:shift(origin,0),opacity:1},
          {transform:shift(origin*.28,0)+' scale(.68,.94)',borderRadius:'32px',opacity:1,offset:.6},
          {transform:'scale(.52,1.1)',opacity:0}],760,delay,'ease-in-out');
        copy.getAnimations()[0].onfinish=()=>copy.remove();
        for(const item of copy.children){
          item.style.opacity=0;
          move(item,[{opacity:1},{opacity:0}],210,delay+190);
        }
      });
      move(el,[{opacity:0,transform:'scale(.5,1.12)'},{opacity:1,transform:'scale(1.04,.95)'},{opacity:1,transform:'none'}],480,delay+475);
    });
  }
  // An absent price has zero local mass but can have nonzero cumulative ranks.
  function ranks(){
    return html([0,2,1],side=>{
      const center=side===2;
      const suffix=center?'':'_'+(side+1);
      return `<section class="lane ranks ${center?'total':'local'}" data-side="${side}">
        <h2>${center?summary:machine(side)}</h2>
        <div class="weight titles">${html(['y','r^-'+suffix,'\\omega'+suffix,'r^+'+suffix],s=>`<span>${math`${s}`}</span>`)}</div>
        ${html(center?merged:local[side],(r,i)=>rowMarkup(r,
          (r.weight?'':'extended ')+(key===i?'focus':''),center&&step===lowerRank))}
      </section>`;
    });
  }
  function animateRanks(){
    const lower=step===lowerRank;
    if(lower)scene.querySelectorAll('.ranks.local .extended').forEach(el=>
      move(el,[{opacity:0},{opacity:1}],340));
    const col=lower?2:4;
    const delay=lower?350:0;
    scene.querySelectorAll(`.ranks.local .row > :nth-child(${col})`).forEach(cell=>{
      move(cell,[{backgroundColor:'transparent'},{backgroundColor:'#b6d3ff'},{backgroundColor:'transparent'}],640,delay);
    });
    scene.querySelectorAll(`.ranks.total .row > :nth-child(${col})`).forEach((cell,i)=>{
      move(cell,[{opacity:0,transform:shift(0,7)},{opacity:1,transform:'none'}],360,delay+160+i*38);
    });
  }

  function join(){
    const a=local[0][key],b=local[1][key],r=merged[key];
    return `<section class="sheet joined"><h2>${summary}<small>${math`W\approx ${number(W)}`}</small></h2>
      ${labels()}${html(merged,(row,i)=>rowMarkup(row,(i===key?'focus ':'')+
         (local[0][i].weight&&local[1][i].weight?'shared':'')))}</section>
      <div class="sums"><h2>${math`y=${price(r.x)}`}</h2>
      ${html(['low','weight','high'],(name,i)=>`<p>${math`${symbols[i]}(y)\approx ${number(a[name])}+${number(b[name])}\approx ${number(r[name])}`}</p>`)}</div>`;
  }

  function weightStrip(targets,mark,target){
    const cut=step>=11;
    return `<div class="strips">
        <div class="split">${cut?html(targets.slice(1),()=>`<div class="piece">${math`W/${budget}`}<small>${math`\approx ${number(W/budget)}`}</small></div>`):`<div class="piece">${math`W`}</div>`}</div>
        <div class="ruler">${html(merged,r=>`<div class="mass ${mark(r)?'hit':''}" style="width:${100*r.weight/W}%"><span>${rent(r.x)}</span></div>`)}
          ${target?.a?`<span class="cut-line" style="left:${50*target.threshold/W}%"></span>`:''}
        </div>
        ${cut?html(targets,({d},i)=>{
          const end=i===0||i===budget;
          const active=step===12&&i===current;
          return `<div class="marker ${end?'outer':''}" ${active?'aria-current="step"':''} style="left:${i*100/budget}%">
            <button class="rank" data-rank="${i}" aria-label="Xét d${i}, ${num(d)}" aria-pressed="${active}">${math`d_{${i}}`}<span>${num(d)}</span></button></div>`;
        }):''}
        <div class="ends"><span>0</span><span>${math`x`} · Giá thuê (triệu đồng/tháng)</span><span>${math`W`}</span></div>
      </div>`;
  }

  function queryCode(target){
    const {branch,a,b,A,B,d,threshold,sign,row}=target||{};
    const interior=!!a;
    const line=(id,active,body)=>`<li class="${active?'trace ':''}${id===branch?'returns':''}">${body}</li>`;
    const code=`<ol class="algorithm">
      ${line('first',branch==='first',math`\textbf{if }\ d < m_1\quad \textbf{return }\ x_1`)}
      ${line('last',branch==='last',math`\textbf{if }\ d \ge m_k\quad \textbf{return }\ x_k`)}
      ${line('find',interior,`Tìm ${math`t`} sao cho ${math`m_t\le d<m_{t+1}`}`)}
      ${line('test',interior,math`\textbf{if }\ 2d < \tilde r^-(x_t)+\tilde\omega(x_t)+\tilde r^+(x_{t+1})-\tilde\omega(x_{t+1})`)}
      ${line('left',branch==='left',math`\qquad\textbf{return }\ x_t`)}
      ${line('right',branch==='right',math`\textbf{else }\ \textbf{return }\ x_{t+1}`)}
    </ol>`;
    const title=`<h2>Thuật toán 4 · ${math`g(Q,d)`}<span>${math`m_t=\tfrac{1}{2}[\tilde r^-(x_t)+\tilde r^+(x_t)]`}</span></h2>`;
    if(!target)return `${title}${code}<div class="workings">Chọn một mốc ${math`d_i`} trên thanh trọng số.</div>`;
    if(interior)return `${title}${code}
      <div class="workings derivation">
        <div>${math`A=\tilde r^-(x_t)+\tilde\omega(x_t)\approx ${number(a.low)}+${number(a.weight)}\approx ${number(A)}`}</div>
        <div>${math`B=\tilde r^+(x_{t+1})-\tilde\omega(x_{t+1})\approx ${number(b.high)}-${number(b.weight)}\approx ${number(B)}`}</div>
        <div class="decision">${math`2d_{${current}}${sign}A+B\quad\Longleftrightarrow\quad d_{${current}}${sign==='='?'':'\\approx '+number(d)}${sign}\dfrac{A+B}{2}\approx ${number(threshold/2)}`}</div>
      </div>`;
    const first=branch==='first';
    return `${title}${code}
      <div class="workings">
        <div>${math`m_{${first?1:merged.length}} \approx (${number(row.low)}+${number(row.high)})/2\approx ${number(midpoint(row))}`}</div>
        <div class="decision">${math`d_{${current}}\approx ${number(d)}\ ${first?'<':'\\ge'}\ ${number(midpoint(row))}\quad\Rightarrow\quad x'_{${current+1}}=x_{${merged.indexOf(row)+1}}=${price(row.x)}`}</div>
      </div>`;
  }

  function queryPanels(target){
    const showCode=queryTab==='code';
    const table=target?queryTable(target):labels('x')+html(merged,r=>rowMarkup(r));
    return `<section class="sheet query-panels">
      <div role="tablist" aria-label="Nội dung truy vấn">
        <button role="tab" id="dataTab" aria-controls="dataPanel" aria-selected="${!showCode}" tabindex="${showCode?-1:0}">Bản tóm tắt ${summary}</button>
        <button role="tab" id="codeTab" aria-controls="codePanel" aria-selected="${showCode}" tabindex="${showCode?0:-1}">Giả mã &amp; phép tính</button>
      </div>
      <div role="tabpanel" aria-labelledby="dataTab" id="dataPanel" class="query-data" ${showCode?'hidden':''}>${table}</div>
      <div role="tabpanel" aria-labelledby="codeTab" id="codePanel" class="query-code" ${showCode?'':'hidden'}>${queryCode(target)}</div>
    </section>`;
  }

  function queryTable({row,a,b}){
    const rows=merged.map((r,j)=>{
      const state=r===row?'answer':r===a||r===b?'neighbor':'';
      return `<tr class="${state}"><td>${j+1}</td><th scope="row">${rent(r.x)}</th>
        <td>${num(r.low)}</td><td>${num(r.weight)}</td><td>${num(r.high)}</td><td>${num(midpoint(r))}</td></tr>`;
    }).join('');
    return `<table aria-label="Bản tóm tắt và trung điểm từng mốc">
        <thead><tr>${html([math`t`,math`x_t`,math`\tilde r^-`,math`\tilde\omega`,math`\tilde r^+`,math`m_t`],s=>`<th scope="col">${s}</th>`)}</tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
  }

  function queryProgress(targets){
    const d=targets[current].d;
    $('requests').innerHTML=html(targets,({d,row},i)=>`<li${i===current?' aria-current="step"':''}>
      <button data-jump="${i}" aria-label="Xét d${i}">${math`d_{${i}}\approx ${number(d)}`}
      <strong>${visited.has(i)?math`x'_{${i+1}}=${price(row.x)}`:'—'}</strong></button></li>`);
    return `<span class="request-value">${math`d_{${current}}=\frac{${current}}{${budget}}\,W\approx \frac{${current}}{${budget}}\cdot ${number(W)}\approx ${number(d)}`}</span>`;
  }

  // Zoom in on the two adjacent masses using their true rank coordinates.
  function boundaryView({a,b,d,threshold,row,sign,t}){
    const cut=threshold/2;
    const pos=value=>100*(value-a.low)/(b.high-a.low);
    const tie=sign==='=';
    const pair=[a,b];
    // Keep the query line visible even when d is close to a cell midpoint.
    const labelOffset=r=>Math.abs(d-midpoint(r))<.22*r.weight?(d<midpoint(r)?24:-24):0;
    return `<section class="boundary" aria-label="So sánh mốc truy vấn với ngưỡng">
      <div class="comparison">
        <span>${math`d_{${current}}`}</span>
        ${math`${sign}`}
        <span>${math`\dfrac{A+B}{2}`}</span>
      </div>
      <div class="detail-track" style="--cut:${pos(cut)}%;--d:${pos(d)}%">
        ${html(pair,r=>`<div class="detail-mass ${r===row?'chosen':''}" style="width:${pos(r.high)-pos(r.low)}%">
          <span style="left:${labelOffset(r)}%">${rent(r.x)}</span></div>`)}
        <span class="cut-line"></span><span class="query-line"></span>
        ${tie?'':'<span class="distance" aria-hidden="true"></span>'}
        <span class="limit first">${num(a.low)}</span><span class="limit last">${num(b.high)}</span>
        ${html(pair,(r,i)=>`<span class="mid" style="left:${pos(midpoint(r))}%">${math`m_{${t+i}}`}<b>${num(midpoint(r))}</b></span>`)}
      </div>
    </section>`;
  }

  function prune(){
    const targets=queries(budget);
    const target=step===12?targets[current]:null;
    const kept=[...new Set(targets.map(t=>t.row))];
    const cut=step>=11, marked=step>=13, done=step===14;
    const mark=r=>target?r===target.row:marked&&kept.includes(r);
    const values=kept.map(r=>price(r.x)).join(';\\,');
    const message=done?math`S'=\{${values}\}`:marked?
      `<div class="targets">${html(targets,({row},i)=>`<div class="target">${math`x'_{${i+1}}`}<b>${rent(row.x)}</b></div>`)}</div>`:'';
    const panel=step===11||target?queryPanels(target):`<section class="sheet">
      <h2>${done?shortened:summary}<small>${marked?'Giữ '+kept.length+' / '+merged.length:''}</small></h2>
      ${labels('x')}${html(done?kept:merged,r=>rowMarkup(r,done?'kept':mark(r)?'hit':''))}</section>`;
    return `<section class="prune${!message?' overview':''}${target?' querying':''}">
      <h2>${math`W\approx ${number(W)}`}${target?queryProgress(targets):cut?math`d_i=\frac{i}{b}\,W,\quad i=0,\ldots,b`:''}</h2>
      ${weightStrip(targets,mark,target)}
      ${target?.a?boundaryView(target):''}
      ${message?`<div class="message">${message}</div>`:''}
      </section>
      ${panel}`;
  }

  function animatePrune(){
    if(step===11){
      const original=document.createElement('div');
      original.className="piece uncut";
      original.innerHTML=math`W`;
      scene.querySelector('.split').append(original);
      move(original,[{opacity:1},{opacity:0}],230,190);
      original.getAnimations()[0].onfinish=()=>original.remove();
      scene.querySelectorAll('.marker').forEach((el,i)=>move(el,[{transform:'translateY(-15px)',opacity:0},{transform:'none',opacity:1}],350,i*85));
      scene.querySelectorAll('.piece:not(.uncut)').forEach((el,i)=>{
        const dx=(i-(budget-1)/2)*12;
        move(el.querySelector('small'),[{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],340,490);
        move(el,[{transform:'none'},{transform:shift(dx,5)+' scaleX(.90)'},{transform:'none'}],650,220);
      });
    }
    if(step===12){
      const animateIn=[{opacity:0,transform:shift(0,6)},{opacity:1,transform:'none'}];
      move(scene.querySelector('.marker[aria-current] .rank'),[{opacity:.55},{opacity:1}],220);
      move(scene.querySelector('.boundary'),animateIn,230);
      scene.querySelectorAll('.trace').forEach((line,i)=>move(line,animateIn,230,i*70));
      scene.querySelectorAll('.workings > div').forEach((line,i)=>move(line,animateIn,280,120+i*100));
      return;
    }
    if(step===13){
      move(scene.querySelector('.strips'),[{transform:shift(0,60)},{transform:'none'}],350);
      scene.querySelectorAll('.target').forEach((el,i)=>{
        const delay=i*155;
        move(el,[{opacity:0,transform:shift(0,10)},{opacity:1,transform:'none'}],340,delay);
        const marker=scene.querySelectorAll('.marker')[i];
        move(marker,[{transform:'scaleY(.92)'},{transform:'none'}],330,delay);
        for(const selector of ['.row.hit','.mass.hit']){
          const row=scene.querySelectorAll(selector)[i];
          move(row,[{backgroundColor:'#e6efff',color:'#102443'},{backgroundColor:'#10336f',color:'#fff'}],420,delay);
        }
      });
    }
    if(step===14){
      const sheet=scene.querySelector('.sheet');
      const rows=[...sheet.querySelectorAll('.kept')];
      const y0=rows[0].offsetTop;
      rows.forEach((el,i)=>{
        const offset=prices.indexOf(+el.dataset.price)-i;
        move(el,[{transform:shift(0,54*offset)},{transform:'none'}],560,290);
      });
      merged.forEach((row,i)=>{
        if(rows.some(el=>+el.dataset.price===row.x))return;
        const box=document.createElement('div');
        box.innerHTML=rowMarkup(row,'ghost');
        const el=box.firstChild;
        el.style.cssText=`left:16px;top:${y0+i*54}px;width:calc(100% - 32px)`;
        sheet.append(el);
        move(el,[{opacity:1},{transform:'translateX(27px) scale(.97)',opacity:0}],320);
        el.getAnimations()[0].onfinish=()=>el.remove();
      });
    }
  }
  function render(animate=false){
    const chapter=chapters.findLast(s=>s<=step);
    const rankStep=step===lowerRank||step===upperRank;
    const titles=[
      'Trọng số trước cây thứ hai','Phân nhóm theo giá','Trọng số tích lũy',
      'Bản tóm tắt của hai máy','Trọng số theo từng máy','Căn hàng theo giá thuê','Gộp trọng số','Tổng r⁻ của hai máy','Cộng trọng số tích lũy r⁺','Bản tóm tắt chung',
      'Tổng trọng số','Chia đều trọng số','Truy vấn','Các mốc cần giữ','Sau khi tỉa'
    ];
    const actions=['Xếp khối','Thả khối','Xem hai bảng','Sang bước gộp','Căn theo giá','Gộp trọng số','Cộng r⁻','Cộng r⁺','Xem bảng chung','Sang bước tỉa','Chia thành '+budget+' đoạn','Xét d₀',current<budget?'Xét d'+'₀₁₂₃₄₅'[current+1]:'Xem các mốc giữ lại','Tỉa bảng','Làm lại từ đầu'];
    if(!embedded)syncChapter(chapter);
    document.querySelectorAll('header nav button').forEach(btn=>{
      if(+btn.dataset.stage===chapter)btn.setAttribute("aria-current","step");
      else btn.removeAttribute("aria-current");
    });
    $("heading").hidden=step===lowerRank;
    if(step===12)$("heading").innerHTML=`Truy vấn ${current+1}/${budget+1} · ${math`x'_{${current+1}}=g(Q,d_{${current}})`}`;
    else $("heading").textContent=titles[step];
    $("next").textContent=actions[step]+(step===14?'  ↺':'  →');
    $("back").disabled=step===0;
    const priceLabel='Mốc giá thuê '+math`y`+(rankStep?'':' (triệu đồng/tháng)');
    options.innerHTML=chapter===chapters[2]?'Số đoạn '+math`b`+html([2,3,4,5],b=>chip("budget",b,b,b===budget)):
      (step>=3&&step<lowerRank?'Giá thuê · triệu đồng/tháng':priceLabel+html(prices,(p,i)=>chip("key",i,rent(p),key===i)));
    if(rankStep)options.insertAdjacentHTML("afterbegin",`<span class="rankKey">Nét đứt · ${math`\omega_i(y)=0`}</span>`);
    const sets=step<=2?groups.map((_,m)=>bins(m)):null;
    scene.innerHTML=sets?html(sets,station):step===3?tables():step<=6?weights():rankStep?ranks():step===9?join():prune();
    rentTable.hidden=step>2;
    $('requests').hidden=step!==12;
    fit();
    if(!animate||motion.matches||!scene.animate)return;
    if(step===1||step===2)animateBlocks();
    else if(step===5||step===6)animateWeights();
    else if(rankStep)animateRanks();
    else if(step>=11)animatePrune();
    else move(scene,[{opacity:0,transform:shift(0,9)},{opacity:1,transform:'none'}],350);
  }
  function go(to,animate=true,index=0){
    const old=step;
    if(to<=11)visited.clear();
    if(to<=10)queryTab='data';
    if(to===12)visited.add(index);
    step=to;
    current=index;
    render(animate && (old+1===step || step===12 || chapters.includes(step)));
  }
  $("next").onclick=()=>{
    if(step===12 && current<budget)go(12,true,current+1);
    else go((step+1)%15);
  };
  $("back").onclick=()=>{
    if(step===12 && current>0)go(12,false,current-1);
    else go(Math.max(0,step-1),false,step===13?budget:0);
  };
  $("reset").onclick=()=>go(chapters.findLast(s=>s<=step));
  document.querySelector("header nav").onclick=e=>{
    const btn=e.target.closest('[data-stage]');
    if(btn)go(+btn.dataset.stage);
  };
  options.onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    const prop=btn.hasAttribute("data-key")?'key':'budget', value=+btn.dataset[prop];
    if(prop==='key'){
      key=value;
      if(step<3)step=0;
    }else{
      if(budget===value)return;
      budget=value;
      visited.clear();
      current=0;
      if(step>=12)step=11;
    }
    render(false);
    options.querySelector(`[data-${prop}="${value}"]`).focus({preventScroll:true});
  };
  function selectTab(tab){
    const active=tab.getAttribute('aria-controls');
    queryTab=active==='codePanel'?'code':'data';
    for(const btn of scene.querySelectorAll('[role=tab]')){
      btn.setAttribute('aria-selected',btn===tab);
      btn.tabIndex=btn===tab?0:-1;
      $(btn.getAttribute('aria-controls')).hidden=btn!==tab;
    }
    tab.focus({preventScroll:true});
    move($(active),[{opacity:.6,transform:shift(0,4)},{opacity:1,transform:'none'}],190);
  }
  $('requests').onclick=e=>{
    const button=e.target.closest('[data-jump]');
    if(!button)return;
    const index=Number(button.dataset.jump);
    go(12,true,index);
    if(e.detail===0)$('requests').querySelector(`[data-jump="${index}"]`).focus({preventScroll:true});
  };
  scene.addEventListener('click',e=>{
    const tab=e.target.closest('[role=tab]');
    if(tab)return selectTab(tab);
    const strips=e.target.closest('.strips');
    if(!strips||step<11||e.target.closest('.ends'))return;
    const marker=e.target.closest('.marker');
    const bounds=strips.getBoundingClientRect();
    const position=Math.max(0,Math.min(1,(e.clientX-bounds.left)/bounds.width));
    const index=marker?Number(marker.querySelector('button').dataset.rank):Math.round(position*budget);
    go(12,true,index);
    if(e.detail===0)scene.querySelector(`[data-rank="${index}"]`).focus({preventScroll:true});
  });
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.repeat||catalog.contains(e.target))return;
    if(e.target.matches('[role=tab]')&&['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){
      e.preventDefault();
      selectTab(e.key==='Home'?$('dataTab'):e.key==='End'?$('codeTab'):scene.querySelector('[role=tab][aria-selected=false]'));
      return;
    }
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      (e.key==='ArrowRight'?$("next"):$("back")).click();
    }
  });
  function fit(){
    const frame=$('body');
    const gap=embedded?0:24;
    const sidebar=embedded || catalog.hasAttribute("popover") ? 0 : catalog.offsetWidth;
    frame.style.zoom=Math.min((innerWidth-sidebar-gap)/1280,(innerHeight-gap)/frame.offsetHeight,embedded?3:1.45);
  }
  render();
  document.fonts.ready.then(fit);
  window.addEventListener("resize",fit);
})();
