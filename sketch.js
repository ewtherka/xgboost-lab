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
  // In the full exact table, consecutive ranks touch. Algorithm 4 then
  // picks the interval [low,high); the last value also owns the endpoint W.
  function queries(b) {
    return Array.from({length:b+1},(_,i)=>{
      const d = i*W/b;
      const row = i===b ? merged.at(-1) : merged.find(r=>r.high-d>Number.EPSILON*W*4);
      return {d,row};
    });
  }

  const query = new URLSearchParams(location.search);
  const chapters=[0,3,6];
  const initial=query.get("view")==="prune"?6:query.get("view")==="merge"?3:0;
  let step=initial, key=1, budget=3, current=1;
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
  const rule=["&lt;","=","≤"];
  const names=["r⁻","ω","r⁺"];
  const groupTitle=m=>`Máy ${m+1} · ${m?"E–I":"A–D"}`;
  function station(m) {
    const x=prices[key], data=local[m][key], rows=groups[m];
    const sets=[data.below,data.equal,[...data.below,...data.equal]];
    const binX=i=>154+i*148;
    const source=room=>[27,119+rows.indexOf(room)*52];
    const above=(i,n)=>[binX(i)+20,130-n*(i>=0&&sets[i].length>3?21:32)];
    const inside=(i,n)=>[binX(i)+20,312-n*32];
    function block(room,i,n) {
      const [sx,sy]=source(room), [ax,ay]=above(i,n);
      const [left,top]=step===2&&i>=0?inside(i,n):step===1&&i>=0?[ax,ay]:[sx,sy];
      const compact=step===1&&i>=0&&sets[i].length>3;
      return `<div class="block" data-bin="${i}" data-n="${n}" data-source="${sx},${sy}" data-hover="${ax},${ay}" style="left:${left}px;top:${top}px">
        <div class="solid" style="${compact?'scale:1 .78':''}"><span class="face">${room.id} · ${num(room.h)}</span></div></div>`;
    }
    const remains=step===0?rows:rows.filter(r=>r.rent>x);
    return `<div class="rig ${m?'second':''}">
      <div class="machine">${groupTitle(m)}<small>${m?'5 phòng có giá':'B thiếu giá · còn 3 phòng'}</small></div>
      <div class="slot"><b>Phòng · hᵢ</b>Giá thuê</div>
      ${html(rows,r=>{
        const [,y]=source(r);
        return `<div class="slot" style="top:${y+29}px">${r.id} · ${rent(r.rent)} triệu</div>`;
      })}
      ${html(sets,(set,i)=>`<div class="weigh" style="left:${binX(i)}px">
        <div class="well"></div><div class="glass"></div>
        <div class="scale" data-count="${set.length}">${num(step===2?sum(set):0)}</div>
        <strong><i>${names[i]}</i> (x ${rule[i]} ${rent(x)})</strong></div>`)}
      ${html(remains,r=>block(r,-1,0))}
      ${step?html(sets,(set,i)=>html(set,(r,n)=>block(r,i,n))):''}
      <div class="rackLabel">${step?`<b>${remains.length} phòng</b>giá &gt; ${rent(x)}`:'Trọng số'}</div>
    </div>`;
  }
  function animateBlocks() {
    for(const cube of scene.querySelectorAll('.block')) {
      const {bin,n,source,hover}=cube.dataset;
      if(+bin<0) continue;
      const [x,y]=(step===1?source:hover).split(',').map(Number);
      const dx=x-parseInt(cube.style.left), dy=y-parseInt(cube.style.top);
      if(step===1){
        move(cube,[{transform:shift(dx,dy),opacity:+bin===2?0:1},
          {transform:shift(dx*.58,dy*.58-40)+' rotate(-4deg)',opacity:1,offset:.45},
          {transform:'none'}],650,n*65+(+bin===2?260:0));
      }else{
        move(cube,[{transform:shift(0,dy),easing:'cubic-bezier(.44,.02,.82,.56)'},
          {transform:'scale(1.07,.91) translateY(2px)',offset:.69},
          {transform:'translateY(-7px)',offset:.82},{transform:'none'}],650,n*130);
      }
    }
    if(step===2) for(const scale of scene.querySelectorAll('.scale')){
      if(+scale.dataset.count===0 || motion.matches) continue;
      const delay=430+(scale.dataset.count-1)*130;
      move(scale,[{transform:'none'},{transform:'translateY(4px)'},{transform:'none'}],270,delay);
      const set=local[Number(scale.closest('.second')!==null)][key];
      const bin=[...scale.closest('.rig').querySelectorAll('.scale')].indexOf(scale);
      const parts=[set.below,set.equal,[...set.below,...set.equal]][bin];
      scale.textContent=num(0);
      parts.forEach((_,i)=>setTimeout(()=>{
        if(scale.isConnected) scale.textContent=num(sum(parts.slice(0,i+1)));
      },430+i*130));
    }
  }

  const labels='<div class="row labels"><span>Giá</span><span>r⁻</span><span>ω</span><span>r⁺</span></div>';
  function rowMarkup(row,classes="") {
    return `<div class="row ${classes}" data-price="${row.x}"><b>${rent(row.x)}</b><span>${num(row.low)}</span><span>${num(row.weight)}</span><span>${num(row.high)}</span></div>`;
  }
  function tables(aligned) {
    return html(local,(rows,m)=>`<section class="sheet ${m?'second':''}">
      <h2>Q(D${m?'₂':'₁'}) · ${groupTitle(m)}<small>W${m?'₂':'₁'} = ${num(sum(groups[m]))}</small></h2>
      ${labels}${html(rows.filter(r=>aligned||r.weight),r=>rowMarkup(r,!r.weight?'extra':r.x===prices[key]?'focus':''))}
      ${aligned?'':`<p class="footnote">${m?'G và A cùng giá 3,5 triệu nhưng nằm trên hai máy.':'C và D cùng giá 5 triệu nên cùng góp vào một hàng.'}</p>`}
    </section>`);
  }
  function join() {
    const a=local[0][key], b=local[1][key], r=merged[key];
    return `<div class="note"><h2>Giá ${rent(r.x)} triệu</h2>
      <p>${a.weight&&b.weight?'Cả hai máy đều có phòng ở mức giá này.':'Máy '+(a.weight?'2':'1')+' không có phòng ở mức giá này. Trọng số tại mốc bằng 0.'}</p>
      <p>Cộng từng cột của hai máy để có một hàng chung.</p></div>
      <section class="sheet joined"><h2>Q(D) sau khi gộp<small>W = ${num(W)}</small></h2>
      ${labels}${html(merged,(row,i)=>rowMarkup(row,(i===key?'focus ':'')+
         (local[0][i].weight?(local[1][i].weight?'shared':''):'onlyB')))}</section>
      <div class="note right">${html(['low','weight','high'],(name,i)=>`<p><b>${names[i]} ≈ ${num(r[name])}</b>${num(a[name])} + ${num(b[name])}</p>`)}</div>`;
  }
  function animateTables() {
    if(step===4) {
      scene.querySelectorAll('.sheet').forEach((sheet,m)=>{
        let offset=0;
        sheet.querySelectorAll('[data-price]').forEach((row,i)=>{
          if(!local[m][i].weight) {
            offset+=54;
            move(row,[{opacity:0,transform:'scaleY(.6)'},{opacity:1,transform:'none'}],440,460+i*55);
          }else move(row,[{transform:shift(0,-offset)},{transform:'none'}],660,i*40);
        });
      });
    }
    if(step!==5 || motion.matches || !scene.animate) return;
    scene.querySelectorAll('.note').forEach(el=>move(el,[{opacity:0},{opacity:1}],400,910));
    scene.querySelectorAll('.joined [data-price]').forEach((el,i)=>{
      const delay=i*95;
      const full=local.every(table=>table[i].weight);
      move(el,[{opacity:0,transform:'scale(.78,1.14)'},{opacity:1,transform:full?'scale(1.07,.93)':'scale(1.02,1)'},{transform:'none',opacity:1}],430,delay+475);
      local.forEach((table,m)=>{
        const ghost=document.createElement("div");
        ghost.innerHTML=rowMarkup(table[i],`ghost ${m?'second':''} ${table[i].weight?'':'extra'}`);
        const row=ghost.firstChild;
        row.style.left=(m?639:17)+'px';
        row.style.top=(el.offsetTop+1)+'px';
        scene.append(row);
        const dir=m?-1:1;
        for(const cell of row.children){
          cell.style.opacity='0';
          move(cell,[{opacity:1},{opacity:0}],180,delay);
        }
        move(row,[{transform:'none',opacity:1,borderRadius:'10px'},
          {transform:shift(dir*196,0)+' scale(.65,.90)',opacity:1,borderRadius:'28px',offset:.53},
          {transform:shift(dir*311,0)+' scale(.42,1.16)',opacity:1,borderRadius:'32px',offset:.81},
          {transform:shift(dir*311,0)+' scale(.85,1)',opacity:0,borderRadius:'14px'}],635,delay,'cubic-bezier(.44,0,.42,1)');
        row.getAnimations()[0].onfinish=()=>row.remove();
      });
    });
  }
  const fraction=i=>i===0?'0':i===budget?'W':(i===1?'':i)+'W/'+budget;
  function prune() {
    const targets=queries(budget), {d,row}=targets[current];
    const kept=[...new Set(targets.map(t=>t.row))];
    const cut=step>6, active=step===8, done=step===9;
    const cuts=targets.slice(1,-1);
    const explain=active?`${num(row.low)} ≤ ${num(d)} ${current===budget?'≤':'&lt;'} ${num(row.high)}`:'';
    let message=`<p class="instruction"><strong>Chia W thành ${budget} phần bằng nhau</strong>Thanh dưới biểu diễn các mức giá. Mỗi đoạn có chiều dài bằng tổng trọng số ω của những phòng cùng giá.</p>`;
    if(step===7) message=`<p class="instruction"><strong>${budget} đoạn có ${budget+1} đầu mút</strong>Mỗi đoạn dài W/${budget} ≈ ${num(W/budget)}. Đếm từ trái sang phải, vị trí thứ j tính từ 0 là dⱼ = j × W/${budget}.</p>`;
    if(active) message=`<div class="targets">${html(targets,({d,row},i)=>`<button class="target" data-target="${i}" aria-pressed="${i===current}"><span>${fraction(i)}</span><b>${num(d)}</b><span>Giá ${rent(row.x)}</span></button>`)}</div>
       <p class="check">${explain} &nbsp;→&nbsp; Giữ giá ${rent(row.x)}</p>`;
    if(done) message=`<div class="result">Giữ ${kept.length} trong ${merged.length} mốc giá<strong>${kept.map(r=>rent(r.x)).join('  ·  ')}</strong>Các phòng vẫn góp đủ trọng số vào W.</div>`;
    return `<section class="prune">
      <h2>W = ${num(W)} <small>${active?'Chọn một trong '+targets.length+' vị trí': '8 phòng có giá thuê'}</small></h2>
      <div class="strips"><div class="split">${cut?html(targets.slice(1),()=>`<div class="piece">W/${budget}<small>≈ ${num(W/budget)}</small></div>`):'<div class="piece">W</div>'}</div>
      <div class="ruler">${html(merged,r=>`<div class="mass ${active&&r===row||done&&kept.includes(r)?'hit':''}" style="width:${100*r.weight/W}%"><span>${rent(r.x)}</span></div>`)}</div>
      ${cut?html(cuts,(_,i)=>`<div class="cut" style="left:${(i+1)*100/budget}%"></div>`):''}
      ${active?`<div class="pin" style="left:${100*current/budget}%"></div>`:''}
      <div class="ends"><span>0</span><span>Giá thuê · Độ rộng mỗi đoạn bằng ω</span><span>W</span></div></div>
      ${message}
      </section>
      <section class="sheet"><h2>${done?'Q′(D) sau khi tỉa':'Q(D) sau khi gộp'}<small>${done?'Giữ nguyên số liệu từng hàng':'Bản chính xác'}</small></h2>
      ${labels}${html(done?kept:merged,r=>rowMarkup(r,active&&r===row?'hit':done?'kept':''))}
      ${done&&kept.length<6?`<p class="footnote">Bỏ mốc ${merged.filter(r=>!kept.includes(r)).map(r=>rent(r.x)).join(' và ')} khỏi bảng tóm tắt.</p>`:''}</section>`;
  }
  function animatePrune(oldPin) {
    if(step===7) {
      const original=document.createElement('div');
      original.className="piece uncut";
      original.textContent="W";
      if(!motion.matches && original.animate){
        scene.querySelector('.split').append(original);
        move(original,[{opacity:1},{opacity:0}],230,190);
        original.getAnimations()[0].onfinish=()=>original.remove();
      }
      scene.querySelectorAll('.cut').forEach((el,i)=>move(el,[{transform:'translateY(-32px)',opacity:0},{transform:'none',opacity:1}],350,i*110));
      scene.querySelectorAll('.piece').forEach((el,i)=>{
        const dx=(i-(budget-1)/2)*12;
        move(el.querySelector('small'),[{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],340,590);
        move(el,[{transform:'none'},{transform:shift(dx,5)+' scaleX(.90)'},{transform:'none'}],650,220);
      });
    }
    if(step===8) {
      const pin=scene.querySelector('.pin');
      move(pin,[{transform:shift((oldPin??0)-pin.offsetLeft-2,0)},{transform:'translateX(-2px)'}],520);
      if(oldPin==null) scene.querySelectorAll('.target').forEach((el,i)=>move(el,[{opacity:0,transform:shift(0,12)},{opacity:1,transform:'none'}],410,i*90));
    }
    if(step===9) {
      const sheet=scene.querySelector('.sheet');
      const rows=[...sheet.querySelectorAll('.kept')];
      const y0=rows[0].offsetTop;
      rows.forEach((el,i)=>{
        const offset=prices.indexOf(+el.dataset.price)-i;
        move(el,[{transform:shift(0,54*offset)},{transform:'none'}],560,290);
      });
      if(!motion.matches && sheet.animate) merged.forEach((row,i)=>{
        if(rows.some(el=>+el.dataset.price===row.x))return;
        const box=document.createElement('div');
        box.innerHTML=rowMarkup(row,'ghost');
        const el=box.firstChild;
        el.style.cssText=`left:16px;top:${y0+i*54}px;width:calc(100% - 32px)`;
        sheet.append(el);
        move(el,[{opacity:1},{transform:'translateX(27px) scale(.97)',opacity:0}],320);
        el.getAnimations()[0].onfinish=()=>el.remove();
      });
      move(sheet.querySelector('.footnote'),[{opacity:0},{opacity:1}],300,810);
    }
  }
  function render(animate=false,oldPin=null) {
    const chapter=chapters.findLast(s=>s<=step);
    const x=rent(prices[key]);
    const a=merged[key];
    const labels=[
      'Cân trọng số ở từng máy','Xếp khối lên miệng hộp','Đọc ba chiếc cân',
      'Hai bản tóm tắt chính xác','Căn hàng theo giá thuê','Cộng các hàng cùng giá',
      'Từ trọng số đến vị trí cần tìm', 'Chia đều tổng trọng số', 'Vị trí này thuộc mức giá nào?', 'Các mốc giá được giữ lại'
    ];
    const actions=['Xếp khối','Thả khối','Xem hai bảng','Căn theo giá','Gộp hai bảng','Sang bước tỉa','Chia thành '+budget+' đoạn','Tra vị trí','Tỉa bảng','Làm lại từ đầu'];
    const details=[
      `Mỗi khối mang trọng số hᵢ của một phòng. So sánh giá thuê x với <b>${x} triệu</b> để xếp khối.`,
      `Nhóm giá thấp hơn ${x} vào r⁻, nhóm giá bằng ${x} vào ω. Sao chép cả hai nhóm sang r⁺.`,
      `Trên mỗi máy, <b>r⁺ = r⁻ + ω</b>. Các cân hiển thị kết quả làm tròn đến 4 chữ số thập phân.`,
      'Mỗi hàng ghi kết quả ba cân tại một mức giá. Mỗi máy chỉ lưu các mức giá của mình.',
      'Hàng nét đứt có <b>ω = 0</b>. Máy vẫn tính phần trọng số của các phòng có giá thấp hơn.',
      `Tại giá ${x} triệu, <b>${num(a.low)} + ${num(a.weight)} ≈ ${num(a.high)}</b>. Các số hiển thị đã làm tròn.`,
      'Chiều dài thanh W bằng tổng hᵢ của 8 phòng có giá. Chọn b để thay đổi số đoạn.',
      `Đo từ đầu trái, mỗi bước đi thêm <b>${num(W/budget)}</b> đơn vị trọng số. Tính cả đầu 0 và cuối W.`,
      current*2===budget?'Vạch vừa chạm cuối đoạn giá 4. Theo Thuật toán 4, ta chọn <b>mức giá kế tiếp là 5</b>.':current===budget?'Vị trí cuối cùng <b>d = W</b> luôn giữ mức giá lớn nhất.':'Trong bảng chính xác, tìm hàng đầu tiên có <b>r⁺ &gt; d</b>. Chọn từng vị trí để thử.',
      'Chỉ bỏ các hàng không được chọn. Trọng số tích lũy ở các hàng còn lại vẫn giữ nguyên.'
    ];
    document.querySelectorAll('nav button').forEach(btn=>{
      if(+btn.dataset.stage===chapter)btn.setAttribute("aria-current","step");
      else btn.removeAttribute("aria-current");
    });
    $("heading").textContent=labels[step];
    $("next").textContent=actions[step]+(step===9?'  ↺':'  →');
    $("back").disabled=step===0;
    $("detail").innerHTML=details[step];
    options.innerHTML=chapter===6?'Số đoạn b '+html([2,3,4,5],b=>chip("budget",b,b,b===budget)):
      (step===3||step===4?'Giá thuê · triệu đồng/tháng':'Giá thuê '+html(prices,(p,i)=>chip("key",i,rent(p),key===i)));
    scene.innerHTML=step<=2?html(groups,(_,m)=>station(m)):step<=4?tables(step===4):step===5?join():prune();
    if(!animate)return;
    if(step===1||step===2) animateBlocks();
    else if(step===4||step===5)animateTables();
    else if(step>=7) animatePrune(oldPin);
    else move(scene,[{opacity:0,transform:shift(0,9)},{opacity:1,transform:'none'}],350);
  }
  function go(to,animate=true){
    const old=step;
    step=to;
    if(step===8)current=1;
    render(animate && (old+1===step || chapters.includes(step)));
  }
  $("next").onclick=()=>go((step+1)%10);
  $("back").onclick=()=>go(Math.max(0,step-1),false);
  $("reset").onclick=()=>go(chapters.findLast(s=>s<=step));
  document.querySelector("nav").onclick=e=>{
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
      budget=value;
      current=Math.min(budget,current);
    }
    render(false);
    options.querySelector(`[data-${prop}="${value}"]`).focus({preventScroll:true});
  };
  scene.onclick=e=>{
    const btn=e.target.closest('[data-target]');
    if(!btn)return;
    current=+btn.dataset.target;
    render(true,scene.querySelector('.pin').offsetLeft);
    scene.querySelector(`[data-target="${current}"]`).focus({preventScroll:true});
  };
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      (e.key==='ArrowRight'?$("next"):$("back")).click();
    }
  });
  function fit(){
    const frame=$('body');
    const gap=embedded?0:24;
    frame.style.zoom=Math.min((innerWidth-gap)/1280,(innerHeight-gap)/frame.offsetHeight,embedded?3:1.45);
  }
  render();
  fit();
  document.fonts.ready.then(fit);
  window.addEventListener("resize",fit);
})();
