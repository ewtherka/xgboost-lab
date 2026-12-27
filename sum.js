"use strict";

// (1) · Chỉ dùng các lá đã học. Hai bit thấp của mask bật f₁ và f₂.
const sumView = { yaw: 3*Math.PI/4, pitch: Math.asin(1/Math.sqrt(3)), roll: 0 };
function sumModel(mask, factors = [1,1]) {
  const trees = rounds.map(({tree,nodes},k)=>{
    const weights=[tree.yes,tree.no].map(id=>tree.children.find(n=>n.nodeid===id).leaf * factors[k]);
    return {
      enabled: Boolean(mask & (1<<k)), cut:tree.split_condition, weights,
      side: i=>Number(nodes[i]===tree.no)
    };
  });
  const score=(a,b)=>(trees[0].enabled ? trees[0].weights[a] : 0)
                    +(trees[1].enabled ? trees[1].weights[b] : 0);
  const at=i=>score(trees[0].side(i),trees[1].side(i));
  return {trees,score,at};
}

function sumReadout(model) {
  const z=model.at(selected), r=chosen();
  const weights=model.trees.map(t=>t.enabled ? t.weights[t.side(selected)] : 0);
  // Chỉ dùng dấu bằng khi các số đã làm tròn cộng lại đúng bằng tổng hiển thị.
  const micros=w=>Math.round(w*1e6);
  const relation=micros(weights[0])+micros(weights[1])===micros(z) ? "=" : "≈";
  const terms=model.trees.map((t,k)=>{
    const w=weights[k], term=fmt(w,6);
    return `<span><small>f${k?"₂":"₁"}(${r.id})${t.enabled?"":" · tắt"}</small>${k && w<0 ? `(${term})`:term}</span>`;
  });
  return `<div class="sumReadout" aria-live="polite"><div class="sumCalc">
    ${terms[0]}<b>+</b>${terms[1]}<b>${relation}</b>
    <span class="total"><small>Tổng điểm z</small>${fmt(z,6)}</span>
    <span class="prob"><small>Xác suất thuê</small>${fmt(100*sigmoid(z),2)}%</span>
  </div></div>`;
}

function sumTrees(model) {
  const r=chosen();
  return `<div class="pair">${model.trees.map((t,k)=>{
    const question=k ? `Giá < ${fmt(t.cut)} triệu/tháng?` : `Khoảng cách < ${fmt(t.cut)} km?`;
    const name=k ? "f₂ · Giá thuê" : "f₁ · Khoảng cách";
    const left=!t.side(selected);
    const route=k && r.rent==null ? "Thiếu giá → trái mặc định" : left ? "Có → lá trái" : "Không → lá phải";
    return `<section class="term">
      <div><h2>${name}</h2><button data-tree="${k}" aria-pressed="${t.enabled}" aria-label="Dùng cây ${k+1}">${t.enabled?"Bật":"Tắt"}</button></div>
      ${tree(question,left,t.weights,6)}
      <p>${t.enabled ? `Phòng ${r.id} · ${route}` : "Tạm bỏ qua cây này"}</p>
    </section>`;
  }).join("")}</div>${sumReadout(model)}`;
}

// Hai hình dùng chung khung hiển thị, kể cả phần ngoài khoảng dữ liệu quan sát.
const sumXs=[0,1,2,3,4,5,6,7,8,9], sumYs=[0,1,2,3,4,5,6];
const sumMaxX=sumXs.at(-1), sumMaxY=sumYs.at(-1);

// Một hàm đang bật cho hai mặt. Khi cộng mới tách thành bốn miền.
function sumRegions({trees:[a,b],score}) {
  const dx=a.enabled ? [0,a.cut,sumMaxX] : [0,sumMaxX];
  const dy=b.enabled ? [0,b.cut,sumMaxY] : [0,sumMaxY];
  return dx.slice(1).flatMap((x1,i)=>dy.slice(1).map((y1,j)=>
    ({x0:dx[i],x1,y0:dy[j],y1,z:score(i,j)})));
}

// Tách hai miền dương gần nhau (0,462 và 0,675). Giữ đường chiếu nhìn được qua mặt 3D.
function sumTint(z) {
  if(z<0) return z < -1 ? "#f49e6961" : "#ffc89761";
  if(z<.6) return "#a0d4ff55";
  if(z<2) return "#4794ff80";
  return "#123fca99";
}

function sumPoint(i,u,v,z,spatial=false) {
  const active=i===selected;
  const radius=spatial ? (active?11:8.5) : (active?16:12);
  const size=spatial ? 12 : 15;
  return `<g data-pick="${i}"><title>${room(homes[i])} · z ≈ ${fmt(z,6)}</title>
    ${spatial ? `<circle cx="${u}" cy="${v}" r="15" fill="transparent"/>` : ""}
    <circle cx="${u}" cy="${v}" r="${radius}" fill="${active?navy:"white"}" stroke="${active?"white":navy}" stroke-width="${spatial ? (active?2:1.2) : (active?3:1.5)}"/>
    ${text(u,v+size/3,homes[i].id,active?"white":navy,"middle",size)}</g>`;
}

function sumSurface(model,regions) {
  function draw(frame=model,faces=regions) {
    const view=state.surfaceView ?? sumView;
    const rotate=camera(view,310,285);
    // Một đơn vị trên cả ba trục có cùng độ dài trước phép chiếu.
    const unit=43;
    const project=(x,y,z)=>rotate(unit*(x-sumMaxX/2),unit*(y-sumMaxY/2),unit*(z-.5));
    const axes=axes3D(project,sumXs,sumYs,[-2,-1,0,1,2,3],positiveBlue,amber,[-26,0,0],0);
    const above=Math.sin(view.pitch)>=0;
    // Các mặt song song nên thứ tự vẽ theo z đảo chiều khi nhìn từ dưới.
    const layers=faces.concat({x0:0,x1:sumMaxX,y0:0,y1:sumMaxY,z:0,reference:true})
      .sort((a,b)=>above ? a.z-b.z : b.z-a.z);
    const [x,y]=roomCoords[selected];
    let guides="";
    if(y!=null) {
      const foot=project(x,y,0);
      guides=segment(foot,project(x,y,frame.at(selected)),ink,1.6,"4 4")
        +segment(foot,project(x,0,0),positiveBlue,1.6,"4 4")
        +segment(foot,project(0,y,0),amber,1.6,"4 4");
    }
    const body=layers.map(({x0,x1,y0,y1,z,reference})=>{
      const corners=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>project(x,y,z));
      const pts=corners.map(p=>p.slice(0,2).join(",")).join(" ");
      if(reference) return `<polygon points="${pts}" fill="#65789b" fill-opacity=".07" pointer-events="none"/>`+
        corners.map((p,i)=>segment(p,corners[(i+1)%4],"#a8b4c7",1.6,"6 4")).join("")
        +`<g pointer-events="none">${guides}</g>`;
      const face=`<polygon data-z="${z}" points="${pts}" fill="${sumTint(z)}" stroke="${z>0?positiveBlue:amber}" stroke-opacity=".5" stroke-width="1.6" pointer-events="none"/>`;
      const points=[];
      roomCoords.forEach(([x,y],i)=>{
        if(y==null || x<x0 || x>x1 || y<y0 || y>y1 || frame.at(i)!==z) return;
        const [u,v,depth]=project(x,y,z);
        points.push({depth,shape:sumPoint(i,u,v,z,true)});
      });
      return face+points.sort((a,b)=>a.depth-b.depth).map(p=>p.shape).join("");
    }).join("");
    return axes.back+body+axes.front;
  }
  return orbitChart(620,570,"Mặt điểm theo khoảng cách và giá thuê. Mặt xám ở z = 0.","sumPlot",draw);
}

function sumMap(model,regions) {
  const unit=56;
  const X=x=>46+unit*x, Y=y=>378-unit*y;
  const left=X(0), right=X(sumMaxX), bottom=Y(0), top=Y(sumMaxY);
  let g=regions.map(({x0,x1,y0,y1,z})=>`<rect data-z="${z}" x="${X(x0)}" y="${Y(y1)}" width="${X(x1)-X(x0)}" height="${Y(y0)-Y(y1)}" fill="${sumTint(z)}"/>`).join("");

  const [a,b]=model.trees;
  if(a.enabled) g+=line(X(a.cut),top,X(a.cut),bottom,ink,1.5,"9 5")+text(X(a.cut),top-10,fmt(a.cut));
  if(b.enabled) g+=line(left,Y(b.cut),right,Y(b.cut),ink,1.5,"9 5")+text(right+9,Y(b.cut)+5,fmt(b.cut),ink,"start");

  g+=line(left,bottom,right+20,bottom,positiveBlue,2)+text(right+34,bottom+5,"X",positiveBlue)
    +line(left,bottom,left,top-20,amber,2)+text(left,top-26,"Y",amber)
    +text(left-15,bottom+21,"0");
  for(const x of sumXs.slice(1)) {
    g+=line(X(x),bottom,X(x),bottom+6,positiveBlue,1.5)+text(X(x),bottom+24,x,positiveBlue);
  }
  for(const y of sumYs.slice(1)) {
    g+=line(left,Y(y),left-6,Y(y),amber,1.5)+text(left-13,Y(y)+5,y,amber,"end");
  }

  const [x,y]=roomCoords[selected];
  if(y!=null) {
    const guide=(u,v,color)=>line(X(x),Y(y),u,v,"#ffffffaa",4,"4 4")
      +line(X(x),Y(y),u,v,color,2,"4 4");
    g+=guide(X(x),bottom,positiveBlue)+guide(left,Y(y),amber);
  }
  roomCoords.forEach(([x,y],i)=>{
    if(y!=null) g+=sumPoint(i,X(x),Y(y),model.at(i));
  });
  return svg(600,418,"Điểm theo khoảng cách X và giá thuê Y",g,"sumPlot");
}

function sumRoomTable(model) {
  const r=chosen();
  const label=value=>value ? "Có · 1" : "Chưa · 0";
  const predicted=sigmoid(model.at(selected))>=.5;
  return `<table class="sumRoom" aria-label="Phòng ${r.id} · Thuê sau 7 ngày">
    <thead><tr>
      <th scope="col">Tên phòng</th>
      <th scope="col">Khoảng cách<small>(km)</small></th>
      <th scope="col">Giá thuê<small>(triệu đồng/tháng)</small></th>
      <th scope="col">Nhãn thật<small>sau 7 ngày</small></th>
      <th scope="col">Nhãn dự đoán<small>ngưỡng 50%</small></th>
    </tr></thead>
    <tbody aria-live="polite"><tr>
      <th scope="row"><span>${r.id}</span></th>
      <td>${r.x}</td><td>${r.rent==null ? "Chưa ghi" : fmt(r.rent)}</td>
      <td>${label(r.y)}</td><td>${label(predicted)}</td>
    </tr></tbody>
  </table>`;
}

function sumGraph(model,mask) {
  const regions=sumRegions(model);
  const mode=(id,label,active)=>`<button data-mode="${id}" aria-pressed="${active}">${label}</button>`;
  const legend=regions.slice().sort((a,b)=>a.z-b.z).map(({z})=>
    `<span><i style="background:${sumTint(z)}"></i>${signed(z)}</span>`).join("");
  return `<div class="sumGraph">
    <section class="sumScene">${state.flat?sumMap(model,regions):sumSurface(model,regions)}</section>
    <aside>
      <div class="sumModes">${mode(1,"f₁ · km",mask===1)}${mode(2,"f₂ · Giá",mask===2)}${mode(3,"f₁ + f₂",mask===3)}
        ${mode("3d","3D",!state.flat)}${mode("2d","2D",!!state.flat)}</div>
      ${sumReadout(model)}
      ${sumRoomTable(model)}
      <div class="sumKey"><strong>Điểm z</strong>${legend}</div>
      <p><b style="color:${positiveBlue}">X</b> · Khoảng cách (km) &nbsp; <b style="color:${amber}">Y</b> · Giá (triệu/tháng)${state.flat?"":" &nbsp; <b>Z</b> · Điểm"}</p>
      ${chosen().rent==null ? '<p class="sumNote">B thiếu giá nên không có tọa độ Y. Cây 2 mặc định đi trái.</p>' : ""}
    </aside></div>`;
}

// Chỉ nội suy độ cao. Tọa độ X, Y và góc nhìn giữ nguyên khi đổi hàm.
function animateSum(previous,next,draw) {
  const scene=document.querySelector(".orbit svg");
  if(!scene || previous===next || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const start=performance.now();
  function move(time) {
    if(!scene.isConnected) return;
    const u=Math.max(0,Math.min(1,(time-start)/420));
    if(u===1) {
      scene.innerHTML=draw();
      return;
    }
    const t=u*u*(3-2*u);
    const weights=[1,2].map(bit=>(previous&bit ? 1-t : 0)+(next&bit ? t : 0));
    const frame=sumModel(3,weights);
    scene.innerHTML=draw(frame,sumRegions(frame));
    requestAnimationFrame(move);
  }
  move(start);
}

function renderSum(previousMask) {
  const graph=state.equation==="1b";
  const mask=state.mask ?? 3;
  const model=sumModel(mask);
  const host=$("body");
  if(fresh) {
    fresh=false;
    host.innerHTML=`${part ? "" : `<div class="sumNav">
      <a href="#1a" ${graph?"":'aria-current="page"'}>1A · Cộng điểm hai cây</a>
      <a href="#1b" ${graph?'aria-current="page"':""}>1B · Cộng hai hàm cây</a>
    </div>`}
    <div class="sumRooms">${roomStrip()}</div>
    <div class="figure" id="visual"></div>
    ${embedded ? "" : `<details id="math"><summary>Giải thích và công thức</summary><div id="more">
      <p>Mỗi cây đưa phòng đã chọn đến một lá. Cộng điểm các lá đang bật để được z. Khi tắt cả hai cây, điểm ban đầu bằng 0. Hàm sigmoid đổi điểm thành xác suất thuê trong 7 ngày.</p>
      <div class="eq">${equations[1][0]}</div>
      <p>Cây 1 xét khoảng cách, cây 2 xét giá thuê. Với B thiếu giá, cây 2 dùng nhánh trái mặc định. B không xuất hiện trên đồ thị vì thiếu tọa độ giá.</p>
    </div></details>
    <div class="sumExtras">Khám phá thêm <a href="#cay-1">Từng cây</a><a href="#phan-du">Phần dư</a><a href="#phan-loai">Phân loại</a></div>`}`;
    host.onclick=e=>{
      const btn=e.target.closest("[data-tree],[data-mode]");
      if(!btn) return;
      const {tree,mode}=btn.dataset;
      const before=state.mask ?? 3;
      if(tree!=null) state.mask=(state.mask ?? 3) ^ (1<<Number(tree));
      else if(mode==="2d" || mode==="3d") state.flat=mode==="2d";
      else state.mask=Number(mode);
      renderSum(before);
      host.querySelector(tree!=null ? `[data-tree="${tree}"]` : `[data-mode="${mode}"]`).focus({preventScroll:true});
    };
  }
  updateRooms();
  linkRoom();
  $("visual").innerHTML=graph ? sumGraph(model,mask) : sumTrees(model);
  if(graph && !state.flat && previousMask!=null) animateSum(previousMask,mask,drawScene);
  bindRotation();
}
