"use strict";
const isHome = !document.body.hasAttribute("data-lab");
const idx = Number(document.body.dataset.lab);
const $ = id => document.getElementById(id);
const part=document.body.dataset.part;
const embedded=!!part || (!isHome && new URLSearchParams(location.search).get("embed")==="1");
const wideFrame=matchMedia("(min-aspect-ratio: 7/3)");
// Taylor và demo (4)–(7) tự điều chỉnh bố cục trên điện thoại.
const useFrame = embedded && idx!==3 && part!=="4-7";
if (useFrame) document.body.classList.add("embedded");
if (useFrame && !$("body")?.classList.contains("quantile")) {
  // Dùng chiều cao thật của nội dung khi thanh công cụ thu hẹp vùng Result.
  const main=$("main");
  function fitFrame() {
    const height=Math.max(wideFrame.matches || idx===2 ? 0 : 720,Math.min(980,main.offsetHeight+5));
    document.body.style.zoom=Math.min(window.innerWidth/1280,window.innerHeight/height);
  }
  fitFrame();
  new ResizeObserver(fitFrame).observe(main);
  window.addEventListener("resize",fitFrame);
}
const homes = [["A", 1, 3.5, 1], ["B", 2, null, 1], ["C", 3, 5, 1], ["D", 4, 5, 0], ["E", 5, 3, 0], ["F", 6, 5.5, 0], ["G", 7, 3.5, 1], ["H", 8, 4, 1], ["I", 9, 6, 0]].map(([id, x, rent, y]) => ({ id, x, rent, y }));
const rounds = [{"tree": {"nodeid": 0, "depth": 0, "split": "x", "split_condition": 3.5, "yes": 1, "no": 2, "missing": 1, "children": [{"nodeid": 1, "leaf": 1.5}, {"nodeid": 2, "leaf": -0.571428597}]}, "nodes": [1, 1, 1, 2, 2, 2, 2, 2, 2], "z": [1.5, 1.5, 1.5, -0.5714285969734192, -0.5714285969734192, -0.5714285969734192, -0.5714285969734192, -0.5714285969734192, -0.5714285969734192], "p": [0.8175744414329529, 0.8175744414329529, 0.8175744414329529, 0.36090725660324097, 0.36090725660324097, 0.36090725660324097, 0.36090725660324097, 0.36090725660324097, 0.36090725660324097]}, {"tree": {"nodeid": 0, "depth": 0, "split": "rent", "split_condition": 4.5, "yes": 1, "no": 2, "missing": 1, "children": [{"nodeid": 1, "leaf": 1.03376472}, {"nodeid": 2, "leaf": -0.825122535}]}, "nodes": [1, 1, 2, 2, 1, 2, 1, 1, 2], "z": [2.5337648391723633, 2.5337648391723633, 0.6748774647712708, -1.3965511322021484, 0.46233612298965454, -1.3965511322021484, 0.46233612298965454, 0.46233612298965454, -1.3965511322021484], "p": [0.9264752268791199, 0.9264752268791199, 0.6625944375991821, 0.19836395978927612, 0.6135682463645935, 0.19836395978927612, 0.6135682463645935, 0.6135682463645935, 0.19836395978927612]}];
const fmt = (n, d = 3) => Number(n.toFixed(d)).toLocaleString("vi-VN", { maximumFractionDigits: d });

let selected = Math.max(0,homes.findIndex(r=>r.id===new URLSearchParams(location.search).get("room")));
if (part && !new URLSearchParams(location.search).has("room"))
  selected=homes.findIndex(r=>r.id==="G");
let linkedRoom;
function linkRoom() {
  if (linkedRoom===selected && (!idx || document.querySelector(".location a")?.search)) return;
  linkedRoom=selected;
  for (const link of document.querySelectorAll('#catalog a, .workspace footer a, .preview, .location a, .brand, .cta')) {
    const url = new URL(link.href);
    url.searchParams.set("room", homes[selected].id);
    link.href = url.href;
  }
}
function dataTable() {
  return `<div class="tableBox" tabindex="0" role="region" aria-label="Thông tin 9 phòng"><table class="data"><thead><tr><th scope="col">Tên phòng</th><th scope="col">Khoảng cách<small>(km)</small></th><th scope="col">Giá thuê<small>(triệu đồng/tháng)</small></th><th scope="col">Đã thuê<small>sau 7 ngày</small></th></tr></thead><tbody>${homes.map((r, i) => `<tr class="${selected === i ? "active" : ""}"><th scope="row"><button aria-pressed="${selected === i}" data-pick="${i}" aria-label="Chọn phòng ${r.id}">${r.id}</button></th><td>${r.x}</td><td>${r.rent == null ? "Chưa ghi" : fmt(r.rent)}</td><td>${r.y ? "Có · 1" : "Chưa · 0"}</td></tr>`).join("")}</tbody></table></div>`;
}

if ($("dialog")) {
  $("dataLink").onclick = () => {
    $("records").innerHTML = dataTable();
    $("dialog").showModal();
  };
  $("dismiss").onclick = () => $("dialog").close();
}
if ($("catalog")) {
  const narrow = matchMedia("(max-width: 65rem)");
  function layoutNav() {
    const nav = $("catalog");
    if (narrow.matches && "showPopover" in nav) nav.setAttribute("popover", "auto");
    else nav.removeAttribute("popover");
  }
  layoutNav();
  narrow.addEventListener("change",layoutNav);
  if (!("showPopover" in HTMLElement.prototype)) {
    $("list").removeAttribute("popovertarget");
    $("list").onclick=()=>location.assign("index.html#labs");
  }
} else if (isHome) {
  $("records").onclick = e => {
    const btn = e.target.closest("[data-pick]");
    if (btn) location.assign("01.html?room="+homes[+btn.dataset.pick].id);
  };
  const filters=document.querySelectorAll("[data-filter]");
  const topic = new URLSearchParams(location.search).get("topic");
  for(const btn of filters) btn.onclick=()=>{
    for(const item of filters) item.setAttribute("aria-pressed",item===btn);
    let count=0;
    for(const card of document.querySelectorAll("[data-topic]")){
      card.hidden=btn.dataset.filter!=="-1" && btn.dataset.filter!==card.dataset.topic;
      if(!card.hidden) count++;
    }
    document.querySelector("#labs h2 span").textContent="("+count+")";
    const url=new URL(location.href);
    if(btn.dataset.filter==="-1") url.searchParams.delete("topic");
    else url.searchParams.set("topic",btn.dataset.filter);
    if(location.protocol.startsWith("http")) history.replaceState(null,"",url);
  };
  if(topic!==null) {
    [...filters].find(b=>b.dataset.filter===topic)?.click();
  }
}

// Bốn mặt tương ứng với bốn cặp lá thực sự có trong tập huấn luyện.
// Tất cả các phòng cùng cặp lá đều có cùng tổng điểm.
function showTerrain() {
  const [first,second]=rounds;
  const xCut=first.tree.split_condition, yCut=second.tree.split_condition;
  const point=(d,r,z)=>[62+38*(d-1)+68*(r-3),240-13*(d-1)+22*(r-3)-51*z];
  const polygon=points=>points.map(p=>p.join(",")).join(" ");
  const panels=[];
  for (const [x1,x2,left] of [[.5,xCut,true],[xCut,9.5,false]]) {
    for (const [y1,y2,cheap] of [[2.75,yCut,true],[yCut,6.25,false]]) {
      const i=homes.findIndex(h=>h.rent!=null && (h.x<xCut)===left && (h.rent<yCut)===cheap);
      const z=second.z[i], shade=z>0?"sky":"sand";
      const top=[[x1,y1],[x2,y1],[x2,y2],[x1,y2]].map(([d,r])=>point(d,r,z));
      const [a,,c,d]=top;
      const base=([x,y])=>[x,y+8];
      let grid="";
      const stroke=(u,v)=>`<path d="M${u}L${v}"/>`;
      for(let x=x1+.5;x<x2;x+=.5) grid+=stroke(point(x,y1,z),point(x,y2,z));
      for(let y=y1+.25;y<y2;y+=.25) grid+=stroke(point(x1,y,z),point(x2,y,z));
      panels.push(`<g class="${shade}">
        <polygon points="${polygon([a,d,c,base(c),base(d),base(a)])}" fill="currentColor"/>
        <polygon points="${polygon(top)}" fill="url(#${shade})" stroke="white" stroke-opacity=".85" stroke-width="1.4"/>
        <g stroke="white" stroke-opacity=".28" stroke-width=".85">${grid}</g></g>`);
    }
  }
  let pins="";
  homes.forEach(({id,x,rent},i)=>{
    if(rent===null) return;
    const [u,v]=point(x,rent,second.z[i]);
    pins+=`<button class="pin" style="left:${u/6}%;top:${v/3.8}%" data-room="${i}"
      aria-label="Phòng ${id}, ${x} km, ${fmt(rent)} triệu/tháng">${id}</button>`;
  });
  $("terrain").innerHTML=`<svg viewBox="0 0 600 380" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2=".55" y2="1">
        <stop stop-color="#69d4ff"/><stop offset=".55" stop-color="#397dff"/><stop offset="1" stop-color="#254dd3"/>
      </linearGradient>
      <linearGradient id="sand" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#ffce86"/><stop offset="1" stop-color="#e76b39"/>
      </linearGradient>
    </defs>
    <g stroke="#95c5ff" stroke-width="1" stroke-dasharray="4 5" opacity=".66">
      ${[[.5,2.75],[.5,yCut],[xCut,2.75],[xCut,yCut],[9.5,yCut],[xCut,6.25]].map(([d,r])=>
        `<path d="M${point(d,r,-1.8)} V${point(d,r,2.65)[1]}"/>`).join("")}
    </g>
    ${panels.join("")}
    </svg>${pins}`;
  const pinsList=document.querySelectorAll(".pin");
  function choose(i) {
    selected=i;
    for (const btn of pinsList) btn.setAttribute("aria-pressed",Number(btn.dataset.room)===i);
    const r=homes[i];
    $("inspect").href=`01.html?room=${r.id}#phan-loai`;
    $("inspect").innerHTML=`<span>Phòng ${r.id} · Xác suất thuê</span><strong>${fmt(100*second.p[i],2)}%</strong>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 16 16 4M5 4h11v11"/></svg>`;
    linkRoom();
  }
  for (const btn of pinsList) btn.onclick=()=>choose(+btn.dataset.room);
  choose(new URLSearchParams(location.search).has("room") ? selected : homes.findIndex(h=>h.id==="G"));
}
// Khung ngang của CodePen dùng một cột cho mỗi phòng.
function horizontalTable() {
  const row=(label,value)=>`<tr><th scope="row">${label}</th>${homes.map(r=>`<td>${value(r)}</td>`).join("")}</tr>`;
  return `<table class="horizontal" aria-label="Dữ liệu 9 phòng trọ">
    <thead><tr><th scope="col">Phòng</th>${homes.map(({id},i)=>
      `<th scope="col"><button data-pick="${i}" aria-label="Chọn phòng ${id}">${id}</button></th>`).join("")}</tr></thead>
    <tbody>
      ${row("X · Cách trường (km)",r=>r.x)}
      ${row("Y · Giá thuê (triệu đồng/tháng)",r=>r.rent==null ? "Thiếu" : fmt(r.rent))}
      ${row("Nhãn sau 7 ngày",r=>r.y)}
    </tbody>
  </table><p class="key"><b>1</b> Đã có người thuê <b>0</b> Còn trống</p>`;
}
if (isHome) showTerrain();
else if (idx===0) {
  function renderTable() {
    $("records").innerHTML=embedded && wideFrame.matches ? horizontalTable() : dataTable();
    trackRoom(selected);
  }
  function trackRoom(i) {
    selected=i;
    for (const btn of $("records").querySelectorAll("[data-pick]")) {
      const active=+btn.dataset.pick===i;
      btn.setAttribute("aria-pressed",active);
      if(!btn.closest(".horizontal")) btn.closest("tr").classList.toggle("active",active);
    }
    for(const row of $("records").querySelectorAll(".horizontal tr")) {
      for(const cell of row.cells) cell.classList.toggle("active",cell.cellIndex===i+1);
    }
    $("begin").querySelector("span").textContent="Dự đoán phòng "+homes[i].id;
    linkRoom();
  }
  $("records").onclick=e=>{
    const btn=e.target.closest("[data-pick]");
    if (btn) trackRoom(+btn.dataset.pick);
  };
  renderTable();
  if(embedded) wideFrame.addEventListener("change",renderTable);
}
