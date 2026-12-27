"use strict";
const demoURL=new URL("embed/4-7.html",location.href);
demoURL.search=location.search;
if (embedded) {
  location.replace(demoURL);
} else {
  if (!demoURL.searchParams.has("room")) selected=homes.findIndex(room=>room.id==="G");
  linkRoom();
  const frame=$("split");
  frame.onload=()=>{
    const demo=frame.contentDocument.querySelector("main");
    if (!demo) return;
    // Khi bung cây trên điện thoại, hai bảng xếp dọc và cuộn cùng trang.
    const fit=()=>{
      frame.style.setProperty("--portrait-ratio",Math.min(1,demo.offsetWidth/demo.offsetHeight));
    };
    new ResizeObserver(fit).observe(demo);
    fit();
    $("records").onclick=event=>{
      const button=event.target.closest("[data-pick]");
      if (!button) return;
      selected=Number(button.dataset.pick);
      linkRoom();
      $("dialog").close();
      frame.contentWindow.showRoom(selected);
    };
    $("reset").onclick=()=>frame.contentWindow.location.reload();
  };
  frame.src=demoURL.href;
}
