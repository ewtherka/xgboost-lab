"use strict";
const get=id=>document.getElementById(id);
const base=new URL("../",location.href);
function displayDemo() {
  const opt=get("demo").selectedOptions[0];
  const frame=get("example");
  frame.title=opt.textContent+" · XGBoost Lab";
  frame.src=new URL(opt.dataset.frame,base).href;
  get("url").value=new URL(opt.value,base).href;
  get("code").value=`<iframe src="${frame.src}" title="${frame.title}" width="1280" height="720" style="display:block;width:100%;height:auto;aspect-ratio:16/9;border:0"></iframe>`;
  get("status").textContent="";
}
get("demo").onchange=displayDemo;
displayDemo();
for(const btn of document.querySelectorAll("[data-copy]")) {
  btn.onclick=async()=>{
    const field=get(btn.dataset.copy);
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
