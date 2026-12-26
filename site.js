"use strict";
const idx = Number(document.body.dataset.lab);
const $ = id => document.getElementById(id);
const homes = [["A", 1, 3.5, 1], ["B", 2, null, 1], ["C", 3, 5, 1], ["D", 4, 5, 0], ["E", 5, 3, 0], ["F", 6, 5.5, 0], ["G", 7, 3.5, 1], ["H", 8, 4, 1], ["I", 9, 6, 0]].map(([id, x, rent, y]) => ({ id, x, rent, y }));
const fmt = (n, d = 3) => Number(n.toFixed(d)).toLocaleString("vi-VN", { maximumFractionDigits: d });

let selected = Math.max(0,homes.findIndex(r=>r.id===new URLSearchParams(location.search).get("room")));
function dataTable() {
  return `<div class="tableBox"><table class="data"><thead><tr><th scope="col">Tên phòng</th><th scope="col">Khoảng cách<small>(km)</small></th><th scope="col">Giá thuê<small>(triệu đồng/tháng)</small></th><th scope="col">Đã thuê<small>sau 7 ngày</small></th></tr></thead><tbody>${homes.map((r, i) => `<tr class="${selected === i ? "active" : ""}"><td><button data-pick="${i}" aria-label="Chọn phòng ${r.id}">${r.id}</button></td><td>${r.x}</td><td>${r.rent == null ? "Chưa ghi" : fmt(r.rent)}</td><td>${r.y ? "Có · 1" : "Chưa · 0"}</td></tr>`).join("")}</tbody></table></div>`;
}

$("dataLink").onclick = () => {
  $("records").innerHTML = dataTable();
  $("dialog").showModal();
};
$("dismiss").onclick = () => $("dialog").close();
if (idx) {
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
} else {
  $("records").onclick = e => {
    const btn = e.target.closest("[data-pick]");
    if (btn) location.assign("01.html?room="+homes[+btn.dataset.pick].id);
  };
  const filters=document.querySelectorAll("[data-filter]");
  for(const btn of filters) btn.onclick=()=>{
    for(const item of filters) item.setAttribute("aria-pressed",item===btn);
    let count=0;
    for(const card of document.querySelectorAll("[data-topic]")){
      card.hidden=btn.dataset.filter!=="-1" && btn.dataset.filter!==card.dataset.topic;
      if(!card.hidden) count++;
    }
    document.querySelector("#labs h2 span").textContent=count;
  };
}
