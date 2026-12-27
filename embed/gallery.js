"use strict";
const get=id=>document.getElementById(id);
const base=new URL("../",location.href);
const slug=opt=>opt.dataset.key || opt.value.split("/").pop().replace(/\.html$/,"");
function displayDemo() {
  const opt=get("demo").selectedOptions[0];
  const frame=get("example");
  frame.title=opt.textContent+" · XGBoost Lab";
  frame.src=new URL(opt.dataset.frame,base).href;
  get("url").value=new URL(opt.value,base).href;
  get("code").value=`<iframe src="${frame.src}" title="${frame.title}" width="1280" height="720" style="display:block;width:100%;height:auto;aspect-ratio:16/9;border:0"></iframe>`;
  // CodePen đặt đoạn HTML này trong vùng Result, có thể khác tỉ lệ 16:9.
  const preview=document.createElement("iframe");
  preview.src=frame.src;
  preview.title=frame.title;
  preview.style.cssText="position:fixed;inset:0;width:100%;height:100%;border:0";
  get("penHTML").value=preview.outerHTML;
  get("penData").value=JSON.stringify({
    title:frame.title,
    description:"XGBoost Lab · "+get("url").value,
    html:preview.outerHTML,
    editors:"100"
  });
  get("status").textContent="";
}
function selectFromLink() {
  const hash=location.hash.slice(1);
  const key=hash==="09" ? "09a" : hash==="03" ? "3a" : ["04","05"].includes(hash) ? "4-7" : hash;
  const opt=[...get("demo").options].find(option=>slug(option)===key);
  if(opt) get("demo").value=opt.value;
  displayDemo();
}
get("demo").onchange=()=>{
  history.replaceState(null,"","#"+slug(get("demo").selectedOptions[0]));
  displayDemo();
};
window.addEventListener("hashchange",selectFromLink);
selectFromLink();
for(const btn of document.querySelectorAll("[data-copy]")) {
  btn.onclick=async()=>{
    const field=get(btn.dataset.copy);
    const status=get("status");
    (btn.closest("details")||btn.parentElement).append(status);
    try {
      await navigator.clipboard.writeText(field.value);
      get("status").textContent="Đã sao chép.";
    } catch {
      field.focus();
      field.select();
      get("status").textContent="Nhấn Ctrl + C hoặc ⌘ + C để sao chép.";
    }
  };
}

// Tạo URL ngay trên máy. Không tải Pen hay gửi liên kết người dùng nhập.
function sizePen() {
  const raw=get("savedPen").value.trim();
  const height=get("penHeight");
  const validHeight=height.validity.valid;
  const validPen=/^https:\/\/codepen\.io\/[\w-]+\/pen\/[\w-]+\/?([?#].*)?$/i.test(raw);
  let link="";
  if (validHeight && validPen) {
    const url=new URL(raw);
    url.searchParams.set("_height",height.valueAsNumber);
    url.searchParams.set("_theme","light");
    link=url.href;
  }
  get("canvaURL").value=link;
  document.querySelector('[data-copy="canvaURL"]').disabled=!link;
  get("status").textContent="";
  get("sizeHelp").textContent=!validHeight ? "Nhập chiều cao từ 200 đến 1200 px." :
    raw && !validPen ? "Cần link Pen công khai dạng https://codepen.io/tên/pen/mã." : "";
  get("savedPen").setAttribute("aria-invalid",String(!!raw && !validPen));
  // Ước tính 82 px dành cho hai thanh công cụ của CodePen.
  get("example").style.aspectRatio=get("sizing").open && validHeight ?
    `800 / ${height.valueAsNumber-82}` : "";
}
get("sizing").addEventListener("toggle",sizePen);
get("savedPen").addEventListener("input",sizePen);
get("penHeight").addEventListener("input",sizePen);
