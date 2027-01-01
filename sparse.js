"use strict";
(() => {
  // One boosting round is already fitted. All nine gradients belong to the parent.
  const lambda = 0.25, gamma = 0;
  const rows = homes.map((r,i) => {
    const p = rounds[0].p[i];
    return {...r,i,p,g:p-r.y,h:p*(1-p)};
  });
  // In the one-hot example only the active indicator is stored. An explicit
  // zero in a dense column would instead take part in the ordered scan.
  const bands = ["1–3 km","4–6 km","7–9 km"];
  const bandOf = r => Math.floor((r.x-1)/3);
  let oneHot=false, band=bandOf(rows[selected]);
  let known, absent, values, groups, cuts, observed, missing, n, scans, best, end;
  const absentLabel = () => oneHot ? "Số 0" : "B";
  const isAbsent = r => oneHot ? bandOf(r)!==band : r.rent==null;
  const columnValue = r => oneHot ? 1 : r.rent;
  const sum = list => list.reduce((a,r)=>({g:a.g+r.g,h:a.h+r.h}),{g:0,h:0});
  const total = sum(rows);
  const score = v => v.g**2/(v.h+lambda);
  function prepareColumn(){
    known=rows.filter(r=>!isAbsent(r)).sort((a,b)=>columnValue(a)-columnValue(b));
    absent=rows.filter(isAbsent);
    values=[...new Set(known.map(columnValue))];
    groups=values.map(x=>known.filter(r=>columnValue(r)===x));
    cuts=values.slice(1).map((x,i)=>(x+values[i])/2);
    observed=sum(known);
    missing=sum(absent);
    n=groups.length;
    scans=[...sweep(false),...sweep(true)];
    best=scans.reduce((a,b)=>a.gain>=b.gain?a:b);
    end=scans.length;
  }

  // Algorithm 3. Fold equal values together, then derive the opposite side by subtraction.
  // At the last step of either pass one leaf contains only the absent entries.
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
      const boundary = values[count] ?? Infinity;
      const gain = (score(left)+score(right)-score(total))/2-gamma;
      return {reverse,batch,before,acc,left,right,index,count,gain,j,
        L:(reverse?absent:[]).concat(known.filter(r=>columnValue(r)<boundary)),
        R:known.filter(r=>columnValue(r)>=boundary).concat(reverse?[]:absent)};
    });
  }
  const byCut = (i,reverse) => scans.find(s=>s.index===i && s.reverse===reverse);
  const num = v => v.toFixed(4).replace(".",",").replace("-","−");
  const arg = v => v<0?"("+num(v)+")":num(v);
  const tex = v => num(v).replace("−","-").replace(",","{,}");
  const math = src => katex.renderToString(src,{output:"mathml",displayMode:true});
  const names = list => list.map(r=>r.id).join(", ");
  const side = s => s.reverse?"trái":"phải";
  const limit = s => oneHot?"1 và 0":s.index===n-1?"Tách B":fmt(cuts[s.index]);
  const split = s => oneHot?bands[band]+" · Tách 1 và 0":s.index===n-1?"Tách riêng phòng B":"Giá thuê < "+limit(s)+" triệu";
  const header = $("operation");
  const track = $("track"), work = $("work"), guide = $("guide");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let step=0, timer=null, reached=0;
  const current = () => scans[step-1];
  const stage = () => step===0?0:step<=n?1:2;

  function buildTrack(){
    prepareColumn();
    for(const b of $("examples").children)b.setAttribute("aria-pressed",oneHot===(b.dataset.example==="onehot"));
    const matrix=$("encoding");
    matrix.hidden=!oneHot;
    if(oneHot){
      matrix.innerHTML=`<p><span id="codeExample"></span> Mỗi phòng có số 1 ở đúng một nhóm khoảng cách. Dạng thưa chỉ lưu <b>9 số 1</b> trong 27 ô.</p>
        <div class="bandRow"><b>Nhóm</b>${rows.map(r=>`<b>${r.id}</b>`).join("")}</div>
        ${bands.map((name,j)=>`<button class="bandRow" data-band="${j}" aria-pressed="${j===band}" aria-label="${name}, gồm phòng ${names(rows.filter(r=>bandOf(r)===j))}">
          <b>${name}</b>${rows.map(r=>bandOf(r)===j?"<b>1</b>":"<span>0</span>").join("")}</button>`).join("")}`;
    }
    track.parentElement.setAttribute("aria-label",oneHot?"Cột one-hot "+bands[band]:"Dữ liệu đã sắp xếp theo giá thuê");
    const label = `<div class="labels"><b>Phòng</b><span>${oneHot?"Mã":"Giá thuê"}</span><i>g<sub>i</sub></i><i>h<sub>i</sub></i></div>`;
    track.innerHTML = label + [...known,...absent].map(r=>{
      const skip=isAbsent(r);
      const value=oneHot?(skip?"0, không lưu":"1"):(skip?"thiếu giá":fmt(r.rent)+" triệu");
      return `<button data-room="${r.i}" class="sample ${skip?"absent":""}" aria-label="Phòng ${r.id}, ${value}, g bằng ${num(r.g)}, h bằng ${num(r.h)}">
      <b>${r.id}</b><span>${skip?(oneHot?"—":"Thiếu"):fmt(columnValue(r))}</span>
      <span>${num(r.g)}</span><span>${num(r.h)}</span></button>`;
    }).join("")+'<div id="cursor" hidden></div>';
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
      button.classList.toggle("fresh",!!group);
      button.setAttribute("aria-pressed",s?!!group:selected===r.i);
      button.disabled=!!s && isAbsent(r);
      if(group && !motion.matches)
        button.animate([{transform:"translateY(-4px)"},{transform:"none"}],{duration:350});
    }
    if(s){
      // The divider follows every displayed left-branch room, including absent entries on the reverse pass.
      const k=s.L.length;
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
    if(oneHot){
      const code=bands.map((_,j)=>Number(bandOf(r)===j));
      $("codeExample").innerHTML=`Phòng ${r.id} cách trường ${r.x} km nên có mã <b>(${code.join(", ")})</b>.`;
    }
    header.textContent=oneHot?`Nhóm ${bands[band]} · ${known.length} số 1 được lưu`:"Giá thuê tăng dần · triệu đồng/tháng";
    guide.innerHTML=oneHot
      ? `<b>${names(known)}</b> thuộc nhóm ${bands[band]}. Dấu <b>—</b> là số 0 không lưu. Cây chỉ quét ${known.length} số 1 nhưng vẫn tính tổng trên cả 9 phòng.`
      : "Phòng <b>B</b> không ghi giá thuê. Cây chỉ quét 8 giá đã biết. Nếu đưa B sang trái hoặc sang phải, cách chia nào giảm lỗi nhiều hơn?";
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
        <span></span><span>${oneHot?"3 số 1":"8 phòng có giá"}</span><span>${oneHot?"6 số 0":"Phòng B"}</span><span>Tổng</span>
        ${["g","h"].map(k=>`<b>${k.toUpperCase()}</b><span>${num(observed[k])}</span><span class="fromB">+ ${arg(missing[k])}</span><strong>≈ ${num(total[k])}</strong>`).join("")}
      </div>
      <p>${oneHot?"Đây là ví dụ tách theo nhóm khoảng cách sau cây 1. Sáu phòng ngoài nhóm cùng đi theo nhánh mặc định. Nếu lưu trực tiếp các số 0, cây sẽ so sánh chúng với ngưỡng như mọi giá trị khác.":"Cây thử cho B sang phải khi quét tăng và sang trái khi quét giảm. Nhánh cho mức giảm hàm mục tiêu (Gain) lớn nhất trở thành nhánh mặc định."}</p>
    </section>`;
  }

  const badges = (list,s) => list.map(r=>`<span data-id="${r.id}" class="${isAbsent(r)?"missing":s.batch.includes(r)?"new":""}">${r.id}</span>`).join("");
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
        return `<td><button data-test="${key}" class="${seen && test.gain===leader.gain?"leader":""}" aria-pressed="${test===s}" aria-label="${limit(test)}, ${absentLabel()} sang ${side(test)}${seen?", Gain "+num(test.gain):", xem phép tính"}">
          ${seen?`<span style="width:${100*Math.max(0,test.gain)/best.gain}%"></span>${num(test.gain)}`:"—"}</button></td>`;
      }).join("");
      return `<tr class="${i===s.index?"at":""}"><th scope="row">${limit(byCut(i,false))}</th>${cells}</tr>`;
    }).join("");
    return `<section class="board${step===end?" complete":""}"><h3>${oneHot?"Gain theo hướng":"Gain theo ngưỡng"}</h3>
      <table aria-label="Gain theo hướng mặc định"><thead><tr><th>${oneHot?"Tách":"Ngưỡng"}</th><th>${absentLabel()} → phải</th><th>${absentLabel()} → trái</th></tr></thead><tbody>${body}</tbody></table>
      ${oneHot?`<p>Ba số 1 bằng nhau nên được cộng cùng lúc. Sáu phòng có mã 0 ở nhóm này đi về nhánh còn lại.</p>`:""}</section>`;
  }
  function calculation(s){
    const done=step===end;
    header.textContent=`${s.reverse?"← Quét giảm":"Quét tăng →"} · Thêm ${names(s.batch)} vào nhánh ${s.reverse?"phải":"trái"}`;
    if(oneHot){
      guide.innerHTML=done
        ? `<b>Hai hướng cho cùng Gain ≈ ${num(s.gain)}.</b> Nhóm ${names(known)} và nhóm ${names(absent)} chỉ đổi chỗ cho nhau.`
        : `Ba phòng thuộc nhóm <b>${bands[band]}</b> vào nhánh trái. Sáu số 0 không lưu đi theo nhánh mặc định bên phải.`;
    }else{
      const hint=s.j===n-1?"Đã quét hết 8 phòng có giá. B nằm riêng ở nhánh còn lại.":
        s.batch.length>1?`${names(s.batch)} cùng giá ${fmt(s.batch[0].rent)} triệu nên được cộng cùng lúc.`:
        `Ngưỡng ở giữa ${fmt(values[s.index])} và ${fmt(values[s.index+1])} triệu. B ở nhánh ${side(s)} trong suốt lượt này.`;
      guide.innerHTML=done?`Ở ngưỡng tốt nhất ${limit(best)} triệu, Gain khi B sang ${side(best)} là <b>${num(best.gain)}</b> so với ${num(byCut(best.index,!best.reverse).gain)} ở nhánh kia. <b>Chọn nhánh ${side(best)}.</b>`:hint;
    }
    const oldPositions=new Map([...work.querySelectorAll("[data-id]")].map(el=>[el.dataset.id,el.getBoundingClientRect()]));
    work.innerHTML=`<div class="detail">
      <div class="rule"><b>${split(s)}</b><div class="directions" role="group" aria-label="Hướng mặc định">${absentLabel()} →
        ${[false,true].map(rev=>`<button data-dir="${Number(rev)}" aria-pressed="${rev===s.reverse}">${rev?"Trái":"Phải"}</button>`).join("")}
      </div></div>
      <div class="branches">${branch(s,true)}${branch(s,false)}</div>
      ${gainLine(s)}
      </div>${scoreboard(s)}`;
    if(motion.matches)return;
    for(const [selector,delay] of [[".addition .calc",180],[".subtraction .calc",500],[".gainLine",800],[".board [aria-pressed=true]",970]]){
      for(const el of work.querySelectorAll(selector))
        el.animate([{opacity:0,transform:"translateY(4px)"},{opacity:1,transform:"none"}],
          {duration:250,delay,fill:"backwards",easing:"ease-out"});
    }
    if(done)guide.animate([{opacity:0},{opacity:1}],{duration:260,delay:1200,fill:"backwards"});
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
    $("counter").textContent=!s?"Cây 2 · 9 phòng":`${absentLabel()} → ${side(s)} · ${s.j+1}/${n}`;
    paintTrack(s);
    if(s)calculation(s);else preparation();
    $("prev").disabled=!step;
    $("next").textContent=!step?"Quét tăng →":step===n?"Quét giảm →":step===end?"Làm lại ↺":"Bước tiếp →";
    $("announce").textContent=header.textContent+(s?`. ${split(s)}, ${absentLabel()} sang ${side(s)}, Gain ${num(s.gain)}.`:"")+
      (step===end?" "+guide.textContent:"");
    updatePlay();
  }
  function go(to){
    step=to;
    reached=Math.max(reached,step);
    if(step===end)stop();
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
    go(scans.indexOf(test)+1);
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
    if(d.example || d.band!=null){
      if(d.example)oneHot=d.example==="onehot";
      if(d.band!=null)band=+d.band;
      buildTrack();
      reset();
      if(d.band!=null)$("encoding").querySelector(`[data-band="${band}"]`).focus({preventScroll:true});
      return;
    }
    if(b.id==="prev")go(step-1);
    if(b.id==="next")step===end?reset():go(step+1);
    if(b.id==="restart")reset();
    if(b.id==="formula")explain();
    if(d.stage!=null)go([0,1,n+1][+d.stage]);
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
    linkRoom(); $("dialog").close(); reset();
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
      <p>Tổng tại nút gốc gồm cả 9 phòng. ${oneHot?`Cột ${bands[band]} chỉ lưu số 1 của ${names(known)}. Sáu số 0 đã lược bỏ được xử lý như các ô vắng trong ma trận thưa.`:"Chỉ 8 phòng có giá mới tham gia hai lượt quét."}</p>
      ${math("G=\\sum_i g_i,\\qquad H=\\sum_i h_i")}
      <p>Quét tăng, giữ ${oneHot?"6 phòng ngoài nhóm":"B"} ở nhánh phải. Khởi tạo G<sub>L</sub> = H<sub>L</sub> = 0.</p>
      ${math("G_L\\gets G_L+g_i,\\quad G_R=G-G_L")}
      <p>Quét giảm, giữ ${oneHot?"6 phòng ngoài nhóm":"B"} ở nhánh trái. Khởi tạo G<sub>R</sub> = H<sub>R</sub> = 0.</p>
      ${math("G_R\\gets G_R+g_i,\\quad G_L=G-G_R")}
      <p>Tính H tương tự với h. Mỗi lượt bắt đầu từ 0 và cộng các phòng có cùng giá trị trước khi xét ngưỡng. Nhánh tính bằng phép trừ luôn chứa các phòng có ô không được lưu.</p>
      <p>Gain đo mức giảm của hàm mục tiêu xấp xỉ. Ở đây λ = 0,25 và γ = 0.</p>
      ${math("\\mathrm{Gain}=\\frac12\\left[\\frac{G_L^2}{H_L+\\lambda}+\\frac{G_R^2}{H_R+\\lambda}-\\frac{G^2}{H+\\lambda}\\right]-\\gamma")}
      ${s?gainLine(s):""}
      <p>§3.4 · Thuật toán 3 và công thức (7). Thuật toán 3 so sánh điểm bằng hai lần Gain khi γ = 0. Demo chỉ làm tròn khi hiển thị.</p>`;
    $("equations").showModal();
  }
  buildTrack();linkRoom();render();
})();
