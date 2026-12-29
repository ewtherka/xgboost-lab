"use strict";
(() => {
  // One boosting round is already fitted. All nine gradients belong to the parent.
  const lambda = 0.25, gamma = 0;
  const rows = homes.map((r,i) => {
    const p = rounds[0].p[i];
    return {...r,i,p,g:p-r.y,h:p*(1-p)};
  });
  const known = rows.filter(r=>r.rent!=null).sort((a,b)=>a.rent-b.rent);
  const absent = rows.filter(r=>r.rent==null);
  const prices = [...new Set(known.map(r=>r.rent))];
  const groups = prices.map(x=>known.filter(r=>r.rent===x));
  const cuts = prices.slice(1).map((x,i)=>(x+prices[i])/2);
  const sum = list => list.reduce((a,r)=>({g:a.g+r.g,h:a.h+r.h}),{g:0,h:0});
  const total = sum(rows), observed = sum(known), missing = sum(absent);
  const score = v => v.g**2/(v.h+lambda);
  const n = prices.length;

  // Algorithm 3. Fold equal prices together, then derive the opposite side by subtraction.
  // At the last step of either pass one leaf contains only the missing entries.
  function sweep(reverse) {
    let acc = {g:0,h:0};
    const order = reverse ? [...groups].reverse() : groups;
    return order.map((batch,j)=>{
      const before = acc;
      acc = sum([acc,...batch]);
      const rest = {g:total.g-acc.g,h:total.h-acc.h};
      const [left,right] = reverse ? [rest,acc] : [acc,rest];
      const index = j===n-1 ? n-1 : reverse ? n-2-j : j;
      const count = reverse ? n-1-j : j+1;
      const boundary = prices[count] ?? Infinity;
      const gain = (score(left)+score(right)-score(total))/2-gamma;
      return {reverse,batch,before,acc,left,right,index,count,gain,j,
        L:known.filter(r=>r.rent<boundary).concat(reverse?absent:[]),
        R:known.filter(r=>r.rent>=boundary).concat(reverse?[]:absent)};
    });
  }
  const scans = [...sweep(false),...sweep(true)];
  const best = scans.reduce((a,b)=>a.gain>=b.gain?a:b);
  const end = scans.length+1;
  const byCut = (i,reverse) => scans.find(s=>s.index===i && s.reverse===reverse);
  const num = v => v.toFixed(4).replace(".",",").replace("-","−");
  const arg = v => v<0?"("+num(v)+")":num(v);
  const tex = v => num(v).replace("−","-").replace(",","{,}");
  const math = src => katex.renderToString(src,{output:"mathml",displayMode:true});
  const names = list => list.map(r=>r.id).join(", ");
  const side = s => s.reverse?"trái":"phải";
  const limit = s => s.index===n-1?"Tách B":fmt(cuts[s.index]);
  const split = s => s.index===n-1?"Tách riêng phòng B":"Giá thuê < "+limit(s)+" triệu";
  const header = $("operation");
  const track = $("track"), work = $("work"), guide = $("guide");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let step=0, timer=null, reached=0;
  let inspected=best;
  if (!new URLSearchParams(location.search).has("room")) selected=absent[0].i;
  const current = () => step===end ? inspected : scans[step-1];
  const stage = () => step===0?0:step===end?3:step<=n?1:2;

  function buildTrack(){
    const label = '<div class="labels"><b>Phòng</b><span>Giá thuê</span><i>g<sub>i</sub></i><i>h<sub>i</sub></i></div>';
    track.innerHTML = label + [...known,...absent].map(r=>
      `<button data-room="${r.i}" class="sample ${r.rent==null?"absent":""}" aria-label="Phòng ${r.id}, ${r.rent==null?"thiếu giá":fmt(r.rent)+" triệu"}, g bằng ${num(r.g)}, h bằng ${num(r.h)}">
      <b>${r.id}</b><span>${r.rent==null?"Thiếu":fmt(r.rent)}</span>
      <span>${num(r.g)}</span><span>${num(r.h)}</span></button>`).join("")+
      '<div id="cursor" hidden></div>';
  }
  function paintTrack(s){
    const mark=$("cursor");
    mark.hidden=!s;
    for(const button of track.querySelectorAll(".sample")){
      const r=rows[+button.dataset.room];
      const group=s && s.batch.includes(r);
      const left=s && s.L.includes(r);
      button.classList.toggle("is-left",!!left);
      button.classList.toggle("is-right",!!s&&!left);
      button.classList.toggle("fresh",!!group && step!==end);
      button.setAttribute("aria-pressed",s?!!group:selected===r.i);
      button.disabled=!!s && r.rent==null;
      if(group && step!==end && !motion.matches)
        button.animate([{transform:"translateY(-4px)"},{transform:"none"}],{duration:350});
    }
    if(s){
      // B has no coordinate on the price axis. The cursor only crosses known rooms.
      const k=s.L.length-(s.reverse?absent.length:0);
      mark.style.left=(100*(1+k)/(rows.length+1))+"%";
      const strip=track.parentElement;
      if(strip.scrollWidth>strip.clientWidth){
        const cell=track.clientWidth/(rows.length+1);
        const center=Math.round((strip.clientWidth/cell+1)/2);
        strip.scrollTo({left:(1+k-center)*cell,behavior:motion.matches?"instant":"smooth"});
      }
    }else{
      const button=track.querySelector('[aria-pressed="true"]');
      track.parentElement.scrollLeft=button.offsetLeft-track.parentElement.clientWidth/2;
    }
  }

  function preparation(){
    const r=rows[selected];
    header.textContent="Giá thuê tăng dần · triệu đồng/tháng";
    guide.innerHTML="Chọn một phòng để xem phép tính. <b>B thiếu giá</b> nên đứng riêng, nhưng vẫn góp vào tổng của cả 9 phòng.";
    work.innerHTML=`<section class="origin">
      <h3>Phòng ${r.id} <small>Sau cây 1</small></h3>
      <div class="givens"><span>Xác suất thuê <b>p = ${num(r.p)}</b></span><span>Nhãn thật <b>y = ${r.y}</b></span></div>
      <div class="line">g<sub>${r.id}</sub> = p − y ≈ ${num(r.p)} − ${r.y} ≈ <b>${num(r.g)}</b></div>
      <div class="line">h<sub>${r.id}</sub> = p(1 − p) ≈ ${num(r.p)} × ${num(1-r.p)} ≈ <b>${num(r.h)}</b></div>
      <p>g là gradient, h là độ cong của hàm mất mát.</p>
    </section>
    <section class="parent">
      <h3>Tổng tại nút gốc <small>Cây 2</small></h3>
      <div class="overviewSum">
        <span></span><span>8 phòng có giá</span><span>Phòng B</span><span>Tổng</span>
        ${["g","h"].map(k=>`<b>${k.toUpperCase()}</b><span>${num(observed[k])}</span><span class="fromB">+ ${arg(missing[k])}</span><strong>≈ ${num(total[k])}</strong>`).join("")}
      </div>
      <p>Quét 8 phòng theo giá tăng dần để thử B ở nhánh phải. Đảo chiều quét để thử B ở nhánh trái.</p>
    </section>`;
  }

  const badges = (list,s) => list.map(r=>`<span data-id="${r.id}" class="${r.rent==null?"missing":s.batch.includes(r)&&step!==end?"new":""}">${r.id}</span>`).join("");
  function branch(s,isLeft){
    const id=isLeft?"L":"R", accumulating=s.reverse!==isLeft;
    const value=isLeft?s.left:s.right;
    const contents=isLeft?s.L:s.R;
    const equations=["g","h"].map(k=>{
      const operands=accumulating
        ? [s.j===0?"0":num(s.before[k]),...s.batch.map(r=>`<em>${arg(r[k])}</em>`)].join(" + ")
        : num(total[k])+" − "+arg(s.acc[k]);
      return `<div class="calc"><i>${k.toUpperCase()}<sub>${id}</sub></i> = ${operands} ≈ <b>${num(value[k])}</b></div>`;
    }).join("");
    return `<section class="branch ${isLeft?"left":"right"} ${accumulating?"addition":"subtraction"}">
      <h3>${isLeft?"Trái":"Phải"} <small>${accumulating?"Cộng dồn":"Lấy tổng trừ đi"}</small></h3>
      <div class="badges">${badges(contents,s)}</div>${equations}</section>`;
  }
  function gainLine(s){
    const fraction = v=>`\\frac{(${tex(v.g)})^2}{${tex(v.h)}+${tex(lambda)}}`;
    return `<div class="gainLine"><div class="substitute">${math(`\\mathrm{Gain} = \\tfrac12\\left[${fraction(s.left)}+${fraction(s.right)}-${fraction(total)}\\right]-${fmt(gamma)}`)}</div>
      <div class="shortGain">Gain ≈ ½ × (${num(score(s.left))} + ${num(score(s.right))} − ${num(score(total))})</div>
      <strong>≈ ${num(s.gain)}</strong></div>`;
  }
  function scoreboard(s){
    const visible=scans.slice(0,reached);
    const leader=visible.reduce((a,b)=>a.gain>=b.gain?a:b);
    const body=Array.from({length:n},(_,i)=>{
      const cells=[false,true].map(rev=>{
        const test=byCut(i,rev), seen=visible.includes(test);
        const key=scans.indexOf(test);
        return `<td><button data-test="${key}" class="${test===leader?"leader":""}" aria-pressed="${test===s}" aria-label="${limit(test)}, B sang ${side(test)}${seen?", Gain "+num(test.gain):", xem phép tính"}">
          ${seen?`<span style="width:${100*test.gain/best.gain}%"></span>${num(test.gain)}`:"—"}</button></td>`;
      }).join("");
      return `<tr class="${i===s.index?"at":""}"><th scope="row">${i===n-1?"Tách B":fmt(cuts[i])}</th>${cells}</tr>`;
    }).join("");
    return `<section class="board"><h3>Gain theo ngưỡng</h3>
      <table aria-label="Chọn ô để xem phép tính Gain"><thead><tr><th>Ngưỡng</th><th>B → phải</th><th>B → trái</th></tr></thead><tbody>${body}</tbody></table></section>`;
  }
  function calculation(s){
    const done=step===end;
    header.textContent=done?"So sánh hai hướng của B":`${s.reverse?"← Quét giảm":"Quét tăng →"} · Thêm ${names(s.batch)} vào nhánh ${s.reverse?"phải":"trái"}`;
    const hint=s.j===n-1?"Đã quét hết 8 phòng có giá. B nằm riêng ở nhánh còn lại.":
      s.batch.length>1?`${names(s.batch)} cùng giá ${fmt(s.batch[0].rent)} triệu nên được cộng cùng lúc.`:
      `Ngưỡng ở giữa ${fmt(prices[s.index])} và ${fmt(prices[s.index+1])} triệu. B ở nhánh ${side(s)} trong suốt lượt này.`;
    guide.innerHTML=done?`Ở ngưỡng tốt nhất ${limit(best)} triệu, Gain khi B sang ${side(best)} là <b>${num(best.gain)}</b> so với ${num(byCut(best.index,!best.reverse).gain)} ở nhánh kia. <b>Chọn nhánh ${side(best)}.</b>`:hint;
    const oldPositions=new Map([...work.querySelectorAll("[data-id]")].map(el=>[el.dataset.id,el.getBoundingClientRect()]));
    work.innerHTML=`<div class="detail">
      <div class="rule"><b>${split(s)}</b><div class="directions" role="group" aria-label="Đổi hướng mặc định cho B">B →
        ${[false,true].map(rev=>`<button data-dir="${Number(rev)}" aria-pressed="${rev===s.reverse}">${rev?"Trái":"Phải"}</button>`).join("")}
      </div></div>
      <div class="branches">${branch(s,true)}${branch(s,false)}</div>
      ${gainLine(s)}
      </div>${scoreboard(s)}`;
    if(motion.matches)return;
    if(!done){
      for(const [selector,delay] of [[".addition .calc",180],[".subtraction .calc",500],[".gainLine",800],[".board [aria-pressed=true]",970]]){
        for(const el of work.querySelectorAll(selector))
          el.animate([{opacity:0,transform:"translateY(4px)"},{opacity:1,transform:"none"}],
            {duration:250,delay,fill:"backwards",easing:"ease-out"});
      }
    }
    for(const el of work.querySelectorAll("[data-id]")){
      const from=oldPositions.get(el.dataset.id);
      if(!from)continue;
      const to=el.getBoundingClientRect();
      const scale=to.width/el.offsetWidth;
      if(scale>0 && Math.abs(from.x-to.x)>2)
        el.animate([{transform:`translate(${(from.x-to.x)/scale}px,${(from.y-to.y)/scale}px)`,zIndex:2},{transform:"none",zIndex:2}],
          {duration:430,easing:"cubic-bezier(.22,.72,.32,1)"});
    }
  }
  function render(){
    const s=current();
    for(const b of $("phases").children)b.setAttribute("aria-pressed",+b.dataset.stage===stage());
    $("counter").textContent=!s?"Cây 2 · 9 phòng":step===end?scans.length+" lượt tính":`B → ${side(s)} · ${s.j+1}/${n}`;
    paintTrack(s);
    if(s)calculation(s);else preparation();
    $("prev").disabled=!step;
    $("next").textContent=!step?"Quét tăng →":step===n?"Quét giảm →":step===end-1?"So sánh Gain →":step===end?"Làm lại ↺":"Bước tiếp →";
    $("announce").textContent=header.textContent+(s?`. ${split(s)}, B sang ${side(s)}, Gain ${num(s.gain)}.`:"");
    updatePlay();
  }
  function go(to){
    step=to;
    reached=Math.max(reached,Math.min(step,scans.length));
    if(step===end){inspected=best;stop();}
    render();
  }
  function reset(){
    stop(); reached=0; go(0);
  }
  function updatePlay(){
    $("play").hidden=step===end;
    $("play").textContent=timer?"Ⅱ   Tạm dừng":"▷   Tự chạy";
  }
  function stop(){
    clearInterval(timer);timer=null;updatePlay();
  }
  function jump(test){
    if(step===end){inspected=test;render();}
    else go(scans.indexOf(test)+1);
  }
  $("body").onclick=e=>{
    const b=e.target.closest("button");
    if(!b)return;
    if(b.id==="play"){
      if(timer)stop();
      else{
        timer=setInterval(()=>go(step+1),3000);
        go(step+1);
      }
      return;
    }
    stop();
    const d=b.dataset;
    if(b.id==="prev")go(step-1);
    if(b.id==="next")step===end?reset():go(step+1);
    if(b.id==="restart")reset();
    if(b.id==="formula")explain();
    if(d.stage!=null)go([0,1,n+1,end][+d.stage]);
    if(d.dir!=null){
      jump(byCut(current().index,d.dir==="1"));
      work.querySelector(`[data-dir="${d.dir}"]`).focus({preventScroll:true});
    }
    if(d.test!=null){
      jump(scans[+d.test]);
      work.querySelector(`[data-test="${d.test}"]`).focus({preventScroll:true});
    }
    if(d.room!=null){
      const r=rows[+d.room];
      if(step===0){selected=r.i;linkRoom();render();}
      else jump(scans.find(t=>t.reverse===current().reverse && t.batch.includes(r)));
    }
  };
  $("reset").onclick=reset;
  $("dataLink").addEventListener("click",stop);
  $("records").onclick=e=>{
    const button=e.target.closest("[data-pick]");
    if(!button)return;
    selected=+button.dataset.pick;
    linkRoom(); $("dialog").close(); go(0);
  };
  document.addEventListener("keydown",e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||document.querySelector("dialog[open]")||$("catalog").contains(e.target))return;
    if(!["ArrowLeft","ArrowRight"].includes(e.key))return;
    e.preventDefault();stop();
    if(e.key==="ArrowLeft" && step>0)go(step-1);
    if(e.key==="ArrowRight" && step<end)go(step+1);
  });
  function explain(){
    const s=current();
    $("derivation").innerHTML=`
      <p>Với p là xác suất sau cây 1 và y là nhãn thật của phòng, ta tính gradient và độ cong của Log Loss.</p>
      ${math("g_i=p_i-y_i,\\quad h_i=p_i(1-p_i)")}
      <p>Tổng của nút gốc bao gồm cả phòng B. Chỉ các phòng có giá mới tham gia hai lượt quét.</p>
      ${math("G=\\sum_i g_i,\\qquad H=\\sum_i h_i")}
      <p>Quét tăng, giữ B ở nhánh phải. Khởi tạo G<sub>L</sub> = H<sub>L</sub> = 0.</p>
      ${math("G_L\\gets G_L+g_i,\\quad G_R=G-G_L")}
      <p>Quét giảm, giữ B ở nhánh trái. Khởi tạo G<sub>R</sub> = H<sub>R</sub> = 0.</p>
      ${math("G_R\\gets G_R+g_i,\\quad G_L=G-G_R")}
      <p>Tính H tương tự với h. Mỗi lượt bắt đầu từ 0 và cộng các phòng cùng giá trước khi xét ngưỡng. B luôn nằm ở nhánh tính bằng phép trừ.</p>
      <p>Gain đo mức giảm của hàm mục tiêu xấp xỉ. Ở đây λ = 0,25 và γ = 0.</p>
      ${math("\\mathrm{Gain}=\\frac12\\left[\\frac{G_L^2}{H_L+\\lambda}+\\frac{G_R^2}{H_R+\\lambda}-\\frac{G^2}{H+\\lambda}\\right]-\\gamma")}
      ${s?gainLine(s):""}
      <p>§3.4 · Thuật toán 3 và công thức (7). Thuật toán 3 so sánh điểm bằng hai lần Gain khi γ = 0. Demo chỉ làm tròn khi hiển thị.</p>`;
    $("equations").showModal();
  }
  buildTrack();linkRoom();render();
})();
