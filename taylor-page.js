"use strict";
const demoURL=new URL("embed/3a.html",location.href);
if (new URLSearchParams(location.search).has("room")) demoURL.searchParams.set("room",homes[selected].id);
else selected=homes.findIndex(r=>r.id==="G");

if (embedded) {
  // Giữ các liên kết CodePen đã lưu dưới dạng 03.html?embed=1.
  location.replace(demoURL);
} else {
  linkRoom();
  const frame=$("taylor");
  frame.onload=()=>{
    const doc=frame.contentDocument;
    const demo=doc.querySelector("main");
    if (!demo) return;
    doc.addEventListener("roomchange",event=>{
      selected=event.detail;
      linkRoom();
    });
    const adjustHeight=()=>{
      frame.style.height=frame.clientWidth<=740 ? Math.ceil(demo.getBoundingClientRect().height)+"px" : "";
    };
    new ResizeObserver(adjustHeight).observe(demo);
    adjustHeight();
    $("records").onclick=event=>{
      const button=event.target.closest("[data-pick]");
      if (!button) return;
      frame.contentWindow.showRoom(Number(button.dataset.pick));
      $("dialog").close();
    };
    $("reset").onclick=()=>frame.contentWindow.showRoom(homes.findIndex(r=>r.id==="G"),true);
  };
  frame.src=demoURL.href;
}
