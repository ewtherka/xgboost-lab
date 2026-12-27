"use strict";
// Mỗi dòng là một tin đăng. x đo bằng km, rent tính theo triệu đồng mỗi tháng.
const modelEta = 1.0;
const modelVersion = "3.4.1";
const titles = [
  "Bài toán và dữ liệu",
  "Boosting · Cây sau sửa dự đoán thế nào?",
  "Lỗi và số hạng phạt",
  "Cộng thêm điểm có giúp dự đoán tốt hơn?",
  "Điểm lá tối ưu",
  "Tìm ngưỡng chia",
  "Tốc độ học · Mỗi cây sửa bao nhiêu?",
  "Điểm chia xấp xỉ",
  "Phân vị có trọng số",
  "Gộp và rút gọn",
  "Khi tin đăng thiếu giá",
  "Đọc dữ liệu theo khối",
  "Đánh giá kết quả",
];
const refs = [
  "",
  "§2.1–2.2",
  "§2.1",
  "§2.2",
  "§2.2",
  "§3.1",
  "§2.3",
  "§3.2",
  "§3.3",
  "Phụ lục A",
  "§3.4",
  "§4",
  "§5–7",
];
let state={},fresh=true;
const V = (key, def) => Number(state[key] ?? def);
const pct = (p) => fmt(p * 100, 1) + "%",
  signed = (x) => (x > 0 ? "+" : "") + fmt(x);
const cobalt = "#315fe9",
  orange = "#bc530e",
  blue = "#162544",
  ink = "#162544",
  gray = "#cbd8ee";
const range = (id, label, min, max, step, value) =>
  `<label for="${id}">${label}<input aria-label="${label}" id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"><output for="${id}" id="${id}out">${fmt(value)}</output></label>`;
const pick = (id, label, options, v) =>
  `<label for="${id}">${label}<select id="${id}">${options.map((t, k) => `<option value="${k}" ${v === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>`;
const table = (headers, rows) =>
  `<div class="tableBox"><table><thead><tr>${headers.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((t) => `<td>${t}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const line = (x, y, X, Y, c = ink, w = 1, dash = "") =>
  `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}"/>`;
const text = (x, y, t, c = ink, a = "middle", s = 15) =>
  `<text x="${x}" y="${y}" fill="${c}" font-size="${s}" text-anchor="${a}">${t}</text>`;
const dot = (x, y, c, r = 5) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="white" stroke-width="1.6"/>`;
const svg = (w, h, label, body, cls = "") =>
  `<svg class="${cls}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
function legend(...entries) {
  return (
    '<div class="legend">' +
    entries
      .map(
        ([label, color, shape = "box"]) =>
          `<span><svg viewBox="0 0 32 17" aria-hidden="true">${shape === "dot" ? dot(16, 8, color, 6) : shape === "box" ? `<rect x="6" y="2" width="20" height="13" rx="3" fill="${color}"/>` : `<path d="${shape === "curve" ? "M2 14 Q12 -4 30 10" : "M2 9 H30"}" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="${shape === "dash" ? "5 3" : ""}"/>`}</svg>${label}</span>`,
      )
      .join("") +
    "</div>"
  );
}
const sum = (a) => a.reduce((s, x) => s + x, 0),
  xs = homes.map((r) => r.x),
  gs = homes.map((r) => 0.5 - r.y);
const sigmoid = (z) => 1 / (1 + Math.exp(-z)),
  loss = (z, y) => Math.log1p(Math.exp(z)) - y * z;
const score = (g, h, l = 0.25) => (g * g) / (h + l);
function stats(group, z = homes.map(() => 0)) {
  const probs = group.map((r) => sigmoid(z[r.x - 1]));
  return { G: sum(probs.map((p, i) => p - group[i].y)), H: sum(probs.map((p) => p * (1 - p))) };
}
const leaf = ({ G, H }, l = 0.25) => -G / (H + l);
function improvement(a, b, l = 0.25) {
  return (score(a.G, a.H, l) + score(b.G, b.H, l) - score(a.G + b.G, a.H + b.H, l)) / 2;
}
const gain = (t, l = 0.25) => improvement(stats(homes.slice(0, t)), stats(homes.slice(t)), l);
const near = (r) => r.x <= 3,
  cheap = (r, left = true) => (r.rent == null ? left : r.rent < rounds[1].tree.split_condition);
const sides = (test, group = homes) => [group.filter((r) => test(r)), group.filter((r) => !test(r))];
function train(tests, eta = modelEta) {
  let z = homes.map(() => 0);
  return tests.map((test) => {
    const weights = sides(test).map((g) => leaf(stats(g, z)));
    z = z.map((value, i) => value + eta * weights[test(homes[i]) ? 0 : 1]);
    return { z, weights, loss: sum(homes.map((r, i) => loss(z[i], r.y))) };
  });
}
const chosen = () => homes[selected],
  room = (r) =>
    `Phòng ${r.id} · ${r.x} km · ${r.rent == null ? "thiếu giá" : fmt(r.rent) + " triệu/tháng"}`;
function base(question, controls, visual, result, more, extra = "") {
  if (fresh) {
    $("body").innerHTML =
      `<div class="location"><a href="index.html#labs">Thí nghiệm</a><span>/</span>${idx} trên 12 <span>·</span> ${refs[idx]}</div><h1>${titles[idx]}</h1><p id="question" class="intro"></p><div class="controls">${controls}</div>${extra ? `<details class="extra"><summary>${extra[0]}</summary><div class="controls">${extra[1]}</div></details>` : ""}<div class="figure" id="visual" role="group"></div><div class="result" id="result" aria-live="polite"></div><details id="math"><summary>Giải thích và công thức</summary><div id="more"></div></details>`;
    $("body")
      .querySelectorAll("input,select")
      .forEach(
        (el) =>
          (el.oninput = () => {
            if (el.id === "home") selected = Number(el.value);
            else state[el.id] = Number(el.value);
            render();
          }),
      );
    if ($("zoom"))
      $("zoom").onclick = () => {
        state.zoom = !state.zoom;
        render();
      };
    if ($("space"))
      $("space").onclick = () => {
        state.space = !state.space;
        render();
      };
    fresh = false;
  }
  linkRoom();
  $("body").classList.toggle("focus", !!state.zoom);
  $("question").innerHTML = question;
  $("visual").innerHTML = visual;
  $("result").innerHTML = result;
  $("more").innerHTML = more + equations[idx].map((m) => `<div class="eq">${m}</div>`).join("");
  $("body")
    .querySelectorAll("input")
    .forEach((el) => ($(el.id + "out").textContent = fmt(+el.value)));
  if ($("zoom")) $("zoom").textContent = state.zoom ? "Thu nhỏ" : "Phóng to";
  if ($("space")) $("space").textContent = state.space ? "Về 2D" : "Xoay 3D";
  bindRotation();
}
const zoom = '<button id="zoom">Phóng to</button>',
  space = '<button id="space">Xoay 3D</button>';

// Trục luôn chứa 0. Khung nhìn bao hết các đường, kể cả tiếp tuyến âm.
function plot(xmin, xmax, xticks, xlabel, ylabel, curves, points, guide = null, domain = null) {
  const small = window.innerWidth < 520;
  const width = small ? 440 : state.zoom ? 660 : 810,
    height = small ? (state.zoom ? 455 : 370) : state.zoom ? 465 : 380,
    L = small ? 51 : 65,
    R = width - 28,
    T = 40,
    B = height - 49;
  const data = curves.map((c) =>
    Array.from({ length: 161 }, (_, i) => {
      const x = xmin + (i * (xmax - xmin)) / 160;
      return [x, c.fn(x)];
    }),
  );
  const vals = data
    .flat()
    .map((a) => a[1])
    .concat(
      points.map((a) => a[1]),
      0,
    );
  const span = Math.max(...vals) - Math.min(...vals);
  const dy = domain?.[2] ?? (span > 9 ? 2 : span > 4.4 ? 1 : span > 2 ? 0.5 : 0.25);
  const low = domain?.[0] ?? Math.floor((Math.min(...vals) - 0.02) / dy) * dy,
    high = domain?.[1] ?? Math.ceil((Math.max(...vals) + 0.02) / dy) * dy;
  const X = (x) => L + ((x - xmin) * (R - L)) / (xmax - xmin),
    Y = (y) => B - ((y - low) * (B - T)) / (high - low);
  let g = "";
  for (let y = low; y <= high + 0.0001; y += dy)
    g += line(L, Y(y), R, Y(y), gray) + text(L - 10, Y(y) + 5, fmt(y), ink, "end", 16);
  for (const x of xticks)
    g += line(X(x), T, X(x), B, gray) + text(X(x), B + 20, fmt(x), ink, "middle", 16);
  g +=
    line(L, Y(0), R + 10, Y(0), ink, 1.6) +
    line(X(0), B, X(0), T - 11, ink, 1.6) +
    `<path d="M${X(0) - 5} ${T - 6}l5 -8 5 8 M${R + 4} ${Y(0) - 5}l8 5 -8 5" fill="${ink}"/>`;
  g += text(L, 18, ylabel, ink, "start", 16) + text((L + R) / 2, height - 4, xlabel, ink, "middle", 16);
  if (guide != null) g += line(X(guide), T, X(guide), B, "#6c8191", 1.6, "4 4");
  curves.forEach((c, i) => {
    g += `<polyline points="${data[i].map(([x, y]) => X(x).toFixed(2) + "," + Y(y).toFixed(2)).join(" ")}" fill="none" stroke="${c.c}" stroke-width="${c.w || 3}" stroke-dasharray="${c.d || ""}"/>`;
  });
  for (const [x, y, c, r] of points) g += dot(X(x), Y(y), c, r);
  return svg(width, height, xlabel + " và " + ylabel, g, "plot");
}
// Chiếu các điểm (đầu vào, λ, giá trị) sau khi xoay quanh trục đứng và nâng góc nhìn.
function surface(fn, x0, x1, n, selectedX, lambda, xname, zname, discrete = false, pair = false) {
  const m = 16,
    u = (i) => x0 + ((x1 - x0) * i) / n,
    y0 = pair ? x0 : 0, y1 = pair ? x1 : 1,
    vAt = j => y0 + (y1 - y0) * j / m;
  const heights = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: m + 1 }, (_, j) => fn(u(i), vAt(j))),
  );
  const lo = Math.floor(Math.min(0, ...heights.flat())),
    hi = Math.ceil(Math.max(...heights.flat()));
  const xc = pair ? "#2948c5" : "#9c4808", yc = pair ? "#162544" : "#4347a1";
  const ticks = Array.from({length:discrete ? n+1 : 5}, (_,i) => u(discrete ? i : i*n/4));
  const ys = pair ? ticks : [0,0.5,1];
  const divisions = (hi-lo)%3 === 0 ? 3 : 2;
  function draw() {
    const view=state.surfaceView ?? defaultView;
    const transform=camera(view,290,260);
    function project(x,y,z) {
      return transform(((x-x0)/(x1-x0)-0.5)*340,((y-y0)/(y1-y0)-0.5)*230,((z-lo)/(hi-lo)-0.5)*169);
    }
    // Đo nét đứt trong không gian 3D để từng nét co ngắn cùng đường dóng khi xoay.
    function segment(a,b,c,w=1,d="") {
      if (!d) return line(a[0],a[1],b[0],b[1],c,w);
      const length=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
      if (length<1e-6) return "";
      return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" pathLength="${length}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d}"/>`;
    }
    const point = (i, j) => project(u(i), vAt(j), heights[i][j]);
    let g = "",
      faces = [];
    const gridX=pair || discrete ? ticks : Array.from({length:n/4+1},(_,i)=>u(i*4));
    const gridY=pair ? ys : [0,.25,.5,.75,1];
    for(const y of gridY) g+=segment(project(ticks[0],y,lo),project(ticks.at(-1),y,lo),gray);
    for(const x of gridX) g+=segment(project(x,ys[0],lo),project(x,ys.at(-1),lo),gray);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const vertices = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)],
          v = (heights[i][j] - lo) / (hi - lo);
        faces.push([
          sum(vertices.map((t) => t[2])),
          `<polygon points="${vertices.map((t) => t[0] + "," + t[1]).join(" ")}" fill="hsl(${211 + 24 * v} 49% ${77 - 32 * v}%)" stroke="${"#284399"}" stroke-width="0.65"/>`,
        ]);
      }
    const zs=Array.from({length:divisions+1},(_,i)=>lo+(hi-lo)*i/divisions);
    const here = project(selectedX, lambda, fn(selectedX, lambda));
    const axes=axes3D(project,ticks,ys,lo,hi,zs,xc,yc,[here]);
    const below=Math.sin(view.pitch)<0;
    const axesInFront=below || (Math.sin(view.yaw)<0 && Math.cos(view.yaw)>0);
    const grid=g;
    g=(below ? "" : grid)+(axesInFront ? "" : axes.strokes);
    g += faces
      .sort((a, b) => a[0] - b[0])
      .map((t) => t[1])
      .join("");
    if (pair) {
      const foot = project(selectedX,lambda,lo);
      g += segment(foot,project(selectedX,y0,lo),xc,2.5,"5 3")
         + segment(foot,project(x0,lambda,lo),yc,2.5,"5 3");
    } else {
      const trace = Array.from({length:n+1},(_,i) => project(u(i),lambda,fn(u(i),lambda)));
      g += `<polyline fill="none" points="${trace.map(t => t[0]+","+t[1]).join(" ")}" stroke="#f79639" stroke-width="4"/>`;
      if (discrete) g += trace.map(t => dot(t[0],t[1],orange,4)).join("");
    }
    g += segment(here,project(selectedX,lambda,lo),ink,2,"4 4") + dot(here[0],here[1],ink,8);
    return g+(below ? grid : "")+(axesInFront ? axes.strokes : "")+axes.labels;
  }
  const yname = pair ? "Điểm lá phải" : "Hệ số phạt λ";
  return (
    `<div class="axisKey"><b style="color:${xc}">X · ${xname}</b><b style="color:${yc}">Y · ${yname}</b><b>Z · ${zname}</b></div>` +
    orbitChart(580,520,`${zname} theo ${xname} và ${yname}`,"mesh",draw) +
    (pair ? `<p class="caption"><b>● Đáy</b> · X = ${signed(selectedX)} &nbsp; Y = ${signed(lambda)}</p>` :
      legend(["Lát cắt tại λ = " + fmt(lambda), orange, "line"], ["Điểm đang chọn", ink, "dot"])) +
    (discrete ? '<p class="caption">Chỉ các ngưỡng nguyên có ý nghĩa.</p>' : "")
  );
}
// Chỉ chiếu lại hình học. Tên trục và các nút giữ nguyên vị trí khi xoay.
const defaultView = { yaw: -0.63, pitch: 0.63, roll: 0 };
const planeView = { yaw: 0.54, pitch: 0.30, roll: 0 };
let drawScene;
function orbitChart(width,height,label,cls,draw) {
  drawScene = draw;
  return `<div class="orbit" role="group" tabindex="0" aria-label="${label}. Kéo hoặc dùng phím mũi tên để xoay. Q và E để xoay quanh hướng nhìn. Home để đặt lại.">
    ${svg(width,height,label,draw(),"surface "+cls)}
    </div><div class="orbitTools">
      <button data-turn="-1" aria-label="Xoay trái 15 độ">←</button>
      <button data-tilt="1" aria-label="Xoay lên 15 độ">↑</button>
      <button data-roll="-1" aria-label="Xoay ngược chiều kim đồng hồ 15 độ">↶</button>
      <button data-turn="0">Góc ban đầu</button>
      <button data-roll="1" aria-label="Xoay theo chiều kim đồng hồ 15 độ">↷</button>
      <button data-tilt="-1" aria-label="Xoay xuống 15 độ">↓</button>
      <button data-turn="1" aria-label="Xoay phải 15 độ">→</button>
    </div>`;
}
function bindRotation() {
  const host = document.querySelector(".orbit");
  if (!host) return;
  const scene = host.querySelector("svg");
  const key = state.classify ? "planesView" : "surfaceView";
  const start = state.classify ? planeView : defaultView;
  const view = () => state[key] ?? start;
  const draw = drawScene;
  drawScene = null;
  let frame, drag;
  function rotate(yaw,pitch,roll) {
    const full=2*Math.PI;
    state[key] = {yaw:yaw%full, pitch:pitch%full, roll:roll%full};
    if (!frame) frame = requestAnimationFrame(() => {
      frame = null;
      if (scene.isConnected) scene.innerHTML = draw();
    });
  }
  const reset = () => rotate(start.yaw,start.pitch,start.roll);
  function turn(horizontal,vertical,roll=0) {
    const v=view(), step=Math.PI/12;
    rotate(v.yaw+step*horizontal,v.pitch+step*vertical,v.roll+step*roll);
  }
  host.nextElementSibling.querySelectorAll("button").forEach(btn => {
    const x=Number(btn.dataset.turn ?? 0), y=Number(btn.dataset.tilt ?? 0);
    const roll=Number(btn.dataset.roll ?? 0);
    btn.title=btn.getAttribute("aria-label") || "Đặt lại góc nhìn";
    btn.onclick = x || y || roll ? () => turn(x,y,roll) : reset;
  });
  const keys = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1],q:[0,0,-1],e:[0,0,1]};
  host.onkeydown = e => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key==="Home") reset();
    else if (Object.hasOwn(keys,e.key)) turn(...keys[e.key]);
    else return;
    e.preventDefault();
  };
  host.ondblclick = reset;
  host.onpointerdown = e => {
    if (!e.isPrimary || e.button!==0) return;
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,...view(),spin:e.shiftKey,sx:2*Math.PI/scene.clientWidth,sy:2*Math.PI/scene.clientHeight};
  };
  host.onpointermove = e => {
    if (e.pointerId!==drag?.id) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    // Một lần bấm vẫn chọn được phòng, chỉ bắt con trỏ khi bắt đầu kéo.
    if (!host.hasPointerCapture(e.pointerId)) {
      if (Math.hypot(dx,dy)<4) return;
      host.setPointerCapture(e.pointerId);
    }
    if (drag.spin) rotate(drag.yaw,drag.pitch,drag.roll+dx*drag.sx);
    else rotate(drag.yaw+dx*drag.sx,drag.pitch+dy*drag.sy,drag.roll);
  };
  const stop = e => { if (e.pointerId===drag?.id) drag=null; };
  host.onpointerup = host.onpointercancel = stop;
  // Khi chạm, SVG con tự bắt con trỏ trước khi chuyển cho khung xoay.
  host.onlostpointercapture = e => { if (e.target===host) stop(e); };
  host.onpointerleave = e => { if (!host.hasPointerCapture(e.pointerId)) stop(e); };
}

// Một hệ tọa độ cố định cho mặt, điểm, trục và các đường dóng.
// Giá trị thứ ba là độ sâu theo hướng nhìn, dùng để vẽ từ xa đến gần.
function camera({yaw,pitch,roll=0},cx,cy) {
  const ca=Math.cos(yaw), sa=Math.sin(yaw);
  const cp=Math.cos(pitch), sp=Math.sin(pitch);
  const cr=Math.cos(roll), sr=Math.sin(roll);
  return (x,y,z) => {
    const u=x*ca+y*sa, depth=x*sa-y*ca;
    const v=depth*sp-z*cp;
    return [cx+u*cr-v*sr,cy+u*sr+v*cr,depth*cp+z*sp];
  };
}

// Vạch chia luôn nằm đúng vị trí chiếu. Nhãn đi theo pháp tuyến cố định
// của từng trục, không đổi phía khi góc nhìn đi qua mặt đáy.
function axes3D(project,xs,ys,lo,hi,zs,xc,yc,obstacles=[]) {
  const x0=xs[0], y0=ys[0], [x,y]=project(x0,y0,lo);
  const [cx,cy]=project((x0+xs.at(-1))/2,(y0+ys.at(-1))/2,(lo+hi)/2);
  // Chỉ gộp khi cả ba cận dưới thật sự bằng nhau tại cùng một đỉnh.
  const sharedCorner=x0===y0 && y0===lo;
  const boxes=obstacles.map(([u,v])=>[u,v,17,17]);
  let strokes="";
  function axis(name,at,values,color,side) {
    const [u,v]=at(values.at(-1));
    const length=Math.hypot(u-x,v-y);
    // Nhìn thẳng dọc trục thì tất cả các vạch trùng nhau.
    const tx=length>1e-6 ? (u-x)/length : 1;
    const ty=length>1e-6 ? (v-y)/length : 0;
    const nx=-ty*side, ny=tx*side;
    strokes+=line(x,y,u,v,color,2);
    const ticks=values.map(t=>{
      const [a,b]=at(t), label=fmt(t,2);
      if(!sharedCorner || t!==values[0]) strokes+=line(a,b,a+nx*6,b+ny*6,color,1.5);
      return {a,b,label,half:label.length*4.8};
    });
    // Khi trục bị thu ngắn, giãn đều hàng số và nối mỗi số về đúng vạch.
    const spacing=length/(ticks.length-1);
    const width=Math.max(...ticks.slice(1).map(({half},i)=>half+ticks[i].half))+5;
    const step=Math.max(spacing,Math.min(width/Math.abs(tx),21/Math.abs(ty)));
    const extra=step-spacing;
    // Dịch cả dãy dọc trục trước nếu một đầu sắp ra ngoài khung.
    let shift=0;
    for(const [i,{a,b,half}] of ticks.entries()) {
      const along=extra*(i-(ticks.length-1)/2);
      for(const [pos,tangent,limit] of [[a+22*nx-cx,tx,cx-half-5],[b+22*ny-cy,ty,cy-14]]) {
        const edge=pos+(along+shift)*tangent;
        if(Math.abs(edge)>limit && Math.abs(tangent)>1e-6)
          shift+=(Math.sign(edge)*limit-edge)/tangent;
      }
    }
    let last=-Infinity;
    function place(a,b,label,half,along,offset,paint=color) {
      // Chỉ dịch nhãn ra xa trục hoặc dọc theo trục để tránh tên phòng,
      // mép hình và các nhãn của trục khác. Không bỏ vạch khi hết chỗ.
      let px,py,backup;
      search: for(let radius=0;radius<=400;radius+=5) {
        for(let d=0;d*2<=radius;d+=5) {
          const dist=offset+radius-2*d;
          for(const delta of (d ? [-d,d] : [0])) {
            px=a+tx*(along+delta)+nx*dist;
            py=b+ty*(along+delta)+ny*dist;
            if(px<half+4 || px>2*cx-half-4 || py<13 || py>2*cy-13) continue;
            if(boxes.some(([bx,by,w,h])=>Math.abs(px-bx)<half+w+3 && Math.abs(py-by)<h+10)) continue;
            if(!offset || (px-x)*tx+(py-y)*ty>=last+4) {
              backup=null;
              break search;
            }
            backup??=[px,py];
          }
        }
      }
      if(backup) [px,py]=backup;
      last=(px-x)*tx+(py-y)*ty;
      boxes.push([px,py,half,10]);
      if(Math.hypot(px-a,py-b)>Math.max(22,offset+2)) strokes+=line(a,b,px,py,paint,.85);
      return text(px,py+5,label,paint,"middle",16);
    }
    const numbers=ticks.map(({a,b,label,half},i)=>{
      if(sharedCorner && i===0) {
        if(name!=="X") return "";
        return place(a,b,label,half,-10,24,ink);
      }
      return place(a,b,label,half,shift+extra*(i-(ticks.length-1)/2),22);
    }).join("");
    const title=place(u,v,name,6,19,0);
    return `<g data-axis="${name}">${title}${numbers}</g>`;
  }
  const labels=axis("X",t=>project(t,y0,lo),xs,xc,1)
    +axis("Y",t=>project(x0,t,lo),ys,yc,-1)
    +axis("Z",t=>project(x0,y0,t),zs,ink,-1);
  return {strokes,labels:`<g class="axis" pointer-events="none">${labels}</g>`};
}

const navy = "#142343", positiveBlue = "#2452d1";
function tree(question, left, w) {
  const rect = (x, y, width, fill) =>
    `<rect x="${x}" y="${y}" width="${width}" height="39" rx="8" fill="${fill}"/>`;
  let body = rect(43, 6, 254, "#c4dfff") + text(170, 31, question);
  for (const i of [0, 1]) {
    const active = i === Number(!left),
      x = i ? 263 : 77;
    body +=
      line(170, 45, x, 105, active ? "#173ea5" : "#aebfe6", 2) +
      text(x, 78, i ? "Không" : "Có", active ? positiveBlue : "#404b70");
    body +=
      rect(x - 63, 105, 126, active ? positiveBlue : "#ebf4ff") +
      text(x, 130, signed(w[i]), active ? "white" : navy, "middle", 17);
  }
  return `<div class="tree">${svg(340, 155, question, body)}</div>`;
}
// Phát lại dự đoán đã học trên cả 9 mẫu. Thứ tự xem không ảnh hưởng mô hình.
// Với cấu trúc cây 2 đã chọn, tính G, H theo các lá MỚI từ dự đoán của cây 1.
function leafGroups(k) {
  const current = rounds[k], root = current.tree;
  return [root.yes, root.no].map(id => {
    const indices = homes.map((_, i) => i).filter(i => current.nodes[i] === id);
    const probs = indices.map(i => rounds[k-1]?.p[i] ?? 0.5);
    return {
      indices, active: current.nodes[selected] === id,
      weight: root.children.find(node => node.nodeid === id).leaf,
      R: sum(indices.map((i,j) => homes[i].y - probs[j])),
      H: sum(probs.map(v => v * (1-v))),
    };
  });
}

function sigmoidMath(z, p) {
  return `<p class="sig"><b>Sigmoid</b>
    <math display="block"><mi>p</mi><mo>=</mo><mfrac><mn>1</mn>
      <mrow><mn>1</mn><mo>+</mo><msup><mi>e</mi><mn>${fmt(-z)}</mn></msup></mrow>
    </mfrac><mo>≈</mo><mn>${pct(p)}</mn></math></p>`;
}
const amber = "#b34b10";
const probLabel = p => fmt(100*p,2) + "%";
const signedScore = w => (w > 0 ? "+" : "") + fmt(w,5);
function lessonControls(stage) {
  const steps = ["Cây 1", "Phần dư", "Cây 2", "Phân loại"];
  const tabs = steps.map((s,i) =>
    `<button data-stage="${i}" aria-pressed="${i===stage}">${s}</button>`).join("");
  const rooms = homes.map((r,i) =>
    `<button data-pick="${i}" aria-label="${room(r)}" aria-pressed="${i===selected}">${r.id}</button>`).join("");
  return `<div class="lesson" role="group" aria-label="Các bước boosting">${tabs}</div>` +
    (stage===1 ? "" : `<div class="roomStrip" role="group" aria-label="Chọn phòng"><span>Chọn phòng</span>${rooms}<strong id="roomInfo"></strong></div>`);
}
function updateRooms() {
  $("roomInfo").textContent = room(chosen());
  document.querySelectorAll(".roomStrip button").forEach((b,i) => b.setAttribute("aria-pressed",i===selected));
}
function changeStage(stage) {

  state.bridge = state.space = stage===1;
  state.classify = stage===3;
  state.step = (stage>=2 ? homes.length : 0) + selected;
  fresh = true;
  render();
  document.querySelector('.lesson [aria-pressed="true"]').focus({preventScroll:true});
}
const correctColor = "#087637", wrongColor = "#c21f30";
const rightAt = (k,i) => Number(rounds[k].p[i]>=0.5)===homes[i].y;
const gradeColor = (k,i) => rightAt(k,i) ? correctColor : wrongColor;

function stepPlot(k,groups) {
  const root=rounds[k].tree, cut=root.split_condition;
  const low=k ? 2.5 : 0, high=k ? 6.5 : 10;
  const L=62, R=572, X=v=>L+(v-low)*(R-L)/(high-low), Y=v=>180-82*v;
  const ticks=k ? [3,3.5,4,4.5,5,5.5,6] : [0,1,2,3,3.5,4,5,6,7,8,9,10];
  let g=text(20,20,k ? "Điểm điều chỉnh" : "Điểm lá",navy,"start",17);
  for (const v of [-1,-0.5,0,0.5,1,1.5]) {
    g+=line(L,Y(v),R,Y(v),v ? "#d8dfeb" : "#8495af",v ? 1 : 1.4)
      +line(L-6,Y(v),L,Y(v),navy,1.5)
      +text(L-12,Y(v)+5,fmt(v),navy,"end",16);
  }
  g+=line(L,30,L,306,navy,1.6)+line(L,306,R,306,navy,1.6)
    +line(X(cut),30,X(cut),306,positiveBlue,1.8,"6 5");
  for(const t of ticks) {
    g+=line(X(t),306,X(t),312,navy,1.5)
      +text(X(t),t===cut && !k ? 346 : 330,fmt(t),navy,"middle",16);
  }
  g+=text((L+R)/2,378,k ? "Giá thuê (triệu đồng/tháng)" : "Khoảng cách đến trường (km)",navy,"middle",18);
  groups.forEach(({indices,weight,active},j)=>{
    const x1=X(j ? cut : low), x2=X(j ? high : cut), y=Y(weight);
    g+=line(x1,y,x2,y,active ? positiveBlue : navy,active ? 4 : 2.5)
      +`<circle cx="${X(cut)}" cy="${y}" r="5" stroke="${navy}" stroke-width="2" fill="${j ? navy : 'white'}"/>`
      +`<g class="plotNumber">${text((x1+x2)/2,y-10,signedScore(weight),active ? positiveBlue : navy,"middle",16)}</g>`;
    for(const i of indices) {
      const v=homes[i][root.split];
      if(v==null) continue;
      const same=indices.filter(a=>homes[a][root.split]===v);
      const offset=(same.indexOf(i)-(same.length-1)/2)*32;
      const cx=X(v)+offset, cy=y+31, color=gradeColor(k,i);
      g+=`<g data-pick="${i}" class="grade"><title>${room(homes[i])} · ${rightAt(k,i) ? "Đúng" : "Sai"}</title>`+
        line(X(v),y,cx,cy,"transparent",14)+line(X(v),y,cx,cy,navy,1.3)+dot(X(v),y,navy,4)+
        `<circle cx="${cx}" cy="${cy}" r="14" fill="${selected===i ? color : "white"}" stroke="${color}" stroke-width="1.6"/>`+
        text(cx,cy+6,homes[i].id,selected===i ? "white" : color,"middle",18)+"</g>";
    }
  });
  return svg(596,390,"Điểm lá theo từng phòng. Tên xanh khi đúng, đỏ khi sai.",g,"graph");
}

// Dùng trực tiếp km và triệu đồng/tháng. Chỉ đổi sang pixel khi vẽ.
const roomCoords = homes.map(({x,rent}) => [x,rent]);
const distanceTicks = xs;
const priceTicks = [3,3.5,4,4.5,5,5.5,6];
const axisNames = `<div class="axisKey"><b style="color:${positiveBlue}">X · Khoảng cách (km)</b><b style="color:${amber}">Y · Giá thuê (triệu/tháng)</b></div>`;

function roomPoint(i,x,y,cutZ) {
  const active=i===selected, color=rounds[1].z[i]>=cutZ ? positiveBlue : amber;
  return `<g data-pick="${i}"><title>${room(homes[i])} · z ≈ ${fmt(rounds[1].z[i])}</title>
    <circle cx="${x}" cy="${y}" r="15" fill="${active ? color : 'white'}" stroke="${color}" stroke-width="${active ? 3 : 2}"/>
    ${text(x,y+6,homes[i].id,active ? "white" : color,"middle",17)}</g>`;
}

function featureMap(cutZ) {
  const X=d=>76+60*(d-1), Y=r=>335-90*(r-3);
  const left=X(1),right=X(9),top=Y(6),bottom=Y(3);
  const splitX=X(rounds[0].tree.split_condition);
  const splitY=Y(rounds[1].tree.split_condition);
  const priceLeaves=leafGroups(1);
  let g="", labels="";
  for(const [i,a] of leafGroups(0).entries()) {
    for(const [j,b] of priceLeaves.entries()) {
      const positive=a.weight+b.weight>=cutZ;
      const x=i ? splitX : left, y=j ? top : splitY;
      const w=(i ? right : splitX)-x, h=(j ? splitY : bottom)-y;
      g+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${positive ? "#ddecff" : "#ffeadc"}"/>`;
      labels+=`<g class="splitTick">${text(i ? x+66 : splitX-46,j ? y+27 : bottom-18,positive ? "Positive" : "Negative",positive ? positiveBlue : amber,"middle",16)}</g>`;
    }
  }
  for(const t of distanceTicks) {
    g+=line(X(t),top,X(t),bottom+5,"#aab7cf",.8)
      +text(X(t),bottom+35,t,navy,"middle",18);
  }
  for(const t of priceTicks) {
    g+=line(left-5,Y(t),right,Y(t),"#aab7cf",.8)
      +text(left-25,Y(t)+6,fmt(t),t===4.5 ? amber : navy,"end",17);
  }
  g+=line(splitX,top,splitX,bottom+5,positiveBlue,2,"6 4")
    +text(splitX,top-16,fmt(rounds[0].tree.split_condition),positiveBlue,"middle",18)
    +line(left-5,splitY,right,splitY,amber,2,"6 4")
    +text(right+37,bottom+6,"X",positiveBlue,"middle",19)+text(left,top-29,"Y",amber,"middle",19);
  // Giữ nhãn vùng trên các đường lưới, tránh nét dóng của điểm đang chọn.
  const [d,rent]=roomCoords[selected];
  if(rent!=null) {
    g+=line(X(d),Y(rent),X(d),bottom,positiveBlue,2,"4 4")+
       line(X(d),Y(rent),left,Y(rent),amber,2,"4 4");
  }
  g+=labels;
  roomCoords.forEach(([x,y],i)=>{
    if(y!=null) g+=roomPoint(i,X(x),Y(y),cutZ);
    else {
      const c=rounds[1].z[i]>=cutZ ? positiveBlue : amber;
      g+=`<g data-pick="${i}"><title>${room(homes[i])}</title>`+
        line(X(x),top,X(x),bottom,"transparent",24)+line(X(x),top,X(x),bottom,c,selected===i ? 4 : 2,"7 5")+
        text(X(x),top-16,homes[i].id,c,"middle",18)+"</g>";
    }
  });
  return axisNames+svg(620,385,"X là khoảng cách (km), Y là giá thuê (triệu đồng/tháng). Phòng B thiếu giá.",g,"graph scatter");
}

function scoreCloud(cutZ) {
  function draw() {
    const view=state.planesView ?? planeView;
    const transform=camera(view,310,285);
    const project=(x,y,z)=>transform(35*(x-5),94*(y-4.5),58*(z-.5));
    const corners=[[1,3],[9,3],[9,6],[1,6]].map(([x,y])=>project(x,y,cutZ).slice(0,2));
    const plane=`<polygon points="${corners.join(" ")}" fill="#5170ff" fill-opacity=".24" stroke="#315fe9" stroke-width="1.8"/>`;
    const points=[];
    roomCoords.forEach(([x,y],i)=>{
      if(y==null) return;
      const [u,v,depth]=project(x,y,rounds[1].z[i]);
      points.push({i,u,v,depth,shape:roomPoint(i,u,v,cutZ)});
    });
    // Khi hai điểm trùng nhau theo hướng nhìn, ưu tiên hiển thị phòng đang chọn.
    points.sort((a,b)=>Number(a.i===selected)-Number(b.i===selected) || a.depth-b.depth);
    const [x,y]=roomCoords[selected];
    let guides="";
    if(y!=null) {
      const [u,v]=project(x,y,-2);
      for(const [a,b,z,color] of [[x,y,rounds[1].z[selected],ink],[x,3,-2,positiveBlue],[1,y,-2,amber]]) {
        const [ex,ey]=project(a,b,z);
        guides+=line(u,v,ex,ey,color,1.6,"4 4");
      }
      guides+=dot(u,v,ink,4);
    }
    const axes=axes3D(project,distanceTicks,priceTicks,-2,3,[-2,-1,0,1,2,3],
      positiveBlue,amber,points.map(({u,v})=>[u,v]));
    return plane+guides+axes.strokes+points.map(point=>point.shape).join("")+axes.labels;
  }
  return axisNames+`<div class="axisKey"><b>Z · Tổng điểm (logit)</b></div>`
    +orbitChart(620,570,"X là khoảng cách (km), Y là giá thuê (triệu đồng/tháng). Độ cao là tổng điểm z. Mặt xanh là ngưỡng phân loại.","graph planes",draw);
}

function roomPrediction(r,threshold,cutZ) {
  const z=rounds[1].z[selected], p=rounds[1].p[selected];
  const first=rounds[0].z[selected], positive=p>=threshold, correct=Number(positive)===r.y;
  const color=positive ? positiveBlue : amber;
  return `<aside class="prediction" aria-label="Dự đoán cho phòng ${r.id}">
    <h2 class="eyebrow">Phòng ${r.id} · Sau hai cây</h2>
    <table aria-label="Dữ liệu gốc của phòng ${r.id}">
      <thead><tr><th scope="col">X · Cách trường<small>km</small></th><th scope="col">Y · Giá thuê<small>triệu/tháng</small></th><th scope="col">Nhãn thật<small>0 / 1</small></th></tr></thead>
      <tbody><tr><td>${fmt(r.x)}</td><td>${r.rent==null ? "Thiếu" : fmt(r.rent)}</td><td>${r.y}</td></tr></tbody>
    </table>
    <dl>
      <div><dt>Điểm cây 1</dt><dd>${signedScore(first)}</dd></div>
      <div><dt>Điểm cây 2</dt><dd>${signedScore(z-first)}</dd></div>
      <div class="total"><dt>Tổng z (logit)</dt><dd>${fmt(z,5)}</dd></div>
    </dl>
    <div class="probability"><span>Xác suất thuê · p = σ(z)</span><strong style="color:${color}">${probLabel(p)}</strong></div>
    <div class="verdict">
      <b style="color:${color}">${positive ? "Positive · Đã thuê" : "Negative · Còn trống"}</b>
      <p>z ${positive ? "≥" : "&lt;"} ${fmt(cutZ)} · p ${positive ? "≥" : "&lt;"} ${probLabel(threshold)}</p>
      <b style="color:${correct ? correctColor : wrongColor}">${correct ? "✓ Đúng" : "✗ Sai"}</b> · Thực tế ${r.y ? "đã thuê" : "còn trống"}
    </div>
  </aside>`;
}

function classification() {
  const threshold=V("threshold",50)/100, cutZ=Math.log(threshold/(1-threshold));
  const {p,z}=rounds[1], r=chosen();
  const correct=homes.filter((h,i)=>Number(p[i]>=threshold)===h.y).length;
  const predicted=p[selected]>=threshold, spatial=!!state.spatial;
  base(
    "Cộng điểm hai cây để được tổng điểm <b>z</b>. Hàm sigmoid đổi z thành xác suất <b>p</b>. Kéo ngưỡng để xem những phòng nào đổi nhóm dù điểm vẫn giữ nguyên.",
    lessonControls(3)+`<div class="cutControl">
      <div class="chartModes" role="group" aria-label="Dạng đồ thị"><button id="flat">2D</button><button id="spatial">3D</button></div>
      ${range("threshold","Ngưỡng (%)",15,94,1,threshold*100)}<button id="half">Về 50%</button></div>`,
    `<div class="labPlot"><section><h2>Phân loại ở ngưỡng ${probLabel(threshold)}</h2>
      ${spatial ? scoreCloud(cutZ) : featureMap(cutZ)}
      <p class="caption"><b>${spatial ? `Mặt phẳng ngưỡng · z = ${fmt(cutZ)}` : "Hai đường chia ứng với 3,5 km và 4,5 triệu đồng/tháng."}</b></p>
      <p class="caption">${spatial ? "B thiếu giá nên không có điểm trong không gian 3D." : "Đường nét đứt biểu diễn B vì phòng này thiếu giá."}</p></section>
      ${roomPrediction(r,threshold,cutZ)}</div>`,
    `Dự đoán đúng ${correct}/9 phòng đã dùng để học. ${r.id} được dự đoán ${predicted ? "đã thuê" : "còn trống"}, ${predicted===!!r.y ? "đúng với" : "khác"} thực tế.`,
    `Trục X biểu diễn khoảng cách đến trường (km), trục Y biểu diễn giá thuê (triệu đồng/tháng). Ví dụ, phòng G cách trường 7 km và giá thuê 3,5 triệu đồng/tháng nên X = 7 và Y = 3,5. Hai đường chia cố định tạo bốn vùng. Kéo ngưỡng xác suất chỉ đổi cách phân loại từng vùng. Trong hình 3D, mỗi phòng có đủ dữ liệu nằm ở độ cao z bằng tổng điểm hai lá. Đây là logit của xác suất p, tức z = ln(p / (1 − p)). Với ngưỡng xác suất t, ta dự đoán đã thuê khi p ≥ t, tương đương z ≥ ln(t / (1 − t)). Ở 50%, ngưỡng điểm bằng 0. B đi sang trái ở cây 2 theo hướng mặc định nên vẫn có dự đoán.
     ${table(["Phòng","Cây 1","Cây 2","Tổng z","p","Dự đoán","Thực tế"],homes.map((h,i)=>[h.id,fmt(rounds[0].z[i]),fmt(z[i]-rounds[0].z[i],5),fmt(z[i],5),probLabel(p[i]),Number(p[i]>=threshold),h.y]))}`
  );
  updateRooms();
  for (const id of ["flat","spatial"]) {
    $(id).setAttribute("aria-pressed", (id==="spatial")===spatial);
    $(id).onclick=()=>{ state.spatial=id==="spatial"; render(); };
  }
  $("half").onclick=()=>{ $("threshold").value=state.threshold=50; render(); };
}

function betweenTrees() {
  const groups = leafGroups(1);
  const [a,b] = groups;
  const [pA,,,,pE] = rounds[0].p;
  const optimum = g => g.R / (g.H + 0.25);
  const cost = (g,w) => -g.R*w + (g.H+0.25)*w*w/2;
  const q = (x,y) => cost(a,x) + cost(b,y);
  const cards = groups.map((g,j) => {
    const items = g.indices.map(i => `<span class="${i===selected ? "watched" : ""}">${homes[i].id}<b>${signed(homes[i].y-rounds[0].p[i])}</b></span>`).join("");
    return `<section><b>${j ? "Lá phải · Từ 4,5 triệu" : "Lá trái · Dưới 4,5 triệu hoặc thiếu giá"}</b>
      <div class="contributions">${items}</div>
      Tổng phần dư ≈ <b>${signed(g.R)}</b> → cần ${g.R>0 ? "tăng" : "giảm"} điểm
      <strong>Điểm lá tối ưu ≈ ${signed(g.weight)}</strong></section>`;
  }).join("");
  const calculations = groups.map((g,j) => {
    const terms = g.indices.map(i => homes[i].y-rounds[0].p[i]);
    const addition = terms.map((x,i) => (x<0 ? " − " : i ? " + " : "") + fmt(Math.abs(x),5)).join("");
    const curvature = g.indices.map(i => rounds[0].p[i]).map(p => fmt(p*(1-p))).join(" + ");
    return `<section><b>${j ? "Lá phải" : "Lá trái"} · ${g.indices.map(i => homes[i].id).join(", ")}</b>
      <p>Tổng phần dư ≈ ${addition} ≈ <b>${signed(g.R)}</b>.</p>
      G ≈ ${signed(-g.R)} &nbsp;·&nbsp; H ≈ ${curvature} ≈ ${fmt(g.H)}
      <math display="block"><msup><mi>w</mi><mo>∗</mo></msup><mo>≈</mo>
      <mfrac><mn>${fmt(g.R)}</mn><mrow><mn>${fmt(g.H)}</mn><mo>+</mo><mn>0,25</mn></mrow></mfrac>
      <mo>≈</mo><mn>${signed(optimum(g))}</mn></math>
      </section>`;
  }).join("");
  const rows = homes.map((r,i) => {
    const p = rounds[0].p[i];
    return [r.id,fmt(p),signed(r.y-p),fmt(p-r.y),fmt(p*(1-p)),a.indices.includes(i) ? "Trái" : "Phải"];
  });
  base(
    `<b>Cây 1 dự đoán G và H chỉ có ${pct(rounds[0].p[6])} cơ hội được thuê.</b> Cả hai thực tế đã có người thuê. Cây 2 thử chia lại theo giá. Tổng phần dư cho biết nên tăng hay giảm điểm. Vậy mỗi lá cần điều chỉnh bao nhiêu?`,
    lessonControls(1) + '<div class="stageFoot"><button id="backRoom">← Xem lại cây 1</button><button class="primary" id="nextRoom">Sang cây 2 →</button></div>',
    `<div class="bridge"><div>
      ${surface(q,-2,2,32,optimum(a),optimum(b),"Điểm lá trái","Mục tiêu xấp xỉ",false,true)}
    </div><div class="leafCards">
      <p><b>Phần dư sau cây 1</b> · Mỗi phòng giữ nguyên phần dư. Ta cộng lại theo hai lá của cây 2.</p>
      ${cards}
      <p class="note">Tổng được tính trước khi làm tròn. B thiếu giá nên đi sang trái theo hướng cây đã học.</p></div></div>`,
    "Mỗi điểm trên mặt là một cách sửa cho hai nhóm. Ở đáy, mục tiêu xấp xỉ của vòng này nhỏ nhất. X và Y là điểm của lá trái và lá phải của cây 2. G và H được tăng xác suất, nhưng E vẫn trống cũng được tăng theo.",
    `<b>Từ phần dư đến điểm sửa.</b> Ví dụ, A đã có người thuê nên phần dư là 1 − ${fmt(pA)} ≈ ${signed(1-pA)}. E còn trống nên phần dư là 0 − ${fmt(pE)} ≈ ${signed(-pE)}. Các phòng chung lá nhận cùng một mức sửa.
    <p>Với xác suất p từ cây 1, độ dốc của mỗi phòng là g = p − y và độ cong là h = p(1 − p). Cộng từng đại lượng trong một lá mới được G và H. Vì thế G bằng âm tổng phần dư. Với tốc độ học η = ${fmt(modelEta)}, cây 2 dùng nguyên điểm tối ưu của mỗi lá.</p>
    <div class="leafCards">${calculations}</div><p>` +
    `<b>Vì sao mặt cong?</b> Gọi w là điểm của một lá. Mỗi lá đóng góp −(tổng phần dư) × w + (H + λ) × w² / 2. Khi chỉ đổi một điểm lá, ta đi theo một đường cong có độ cong H + λ. Đường càng cong, chọn lệch khỏi đáy càng tốn kém. Ở đây λ = 0,25. Hình bỏ các hằng số không phụ thuộc vào hai điểm lá.</p>
     <p>Theo (5), điểm tối ưu của từng lá j là
     <math><msubsup><mi>w</mi><mi>j</mi><mo>∗</mo></msubsup><mo>=</mo><mo>−</mo><mfrac><msub><mi>G</mi><mi>j</mi></msub><mrow><msub><mi>H</mi><mi>j</mi></msub><mo>+</mo><mi>λ</mi></mrow></mfrac></math>.
     Với A, h ≈ ${fmt(pA)} × (1 − ${fmt(pA)}) ≈ ${fmt(pA*(1-pA))}. Dùng số chưa làm tròn khi cộng. Phòng B thiếu giá nên đi theo nhánh mặc định bên trái (mục 10).</p>
     ${table(["Tên phòng","p","Phần dư","g = p − y","h = p(1 − p)","Lá mới"],rows)}`
  );
  $("backRoom").onclick = () => { changeStage(0); };
  $("nextRoom").onclick = () => { changeStage(2); };
}
function showStep(step) {
  if (state.bridge || state.classify || Math.floor(state.step/9)!==Math.floor(step/9)) {
    state.classify = state.bridge = state.space = false;
    fresh = true;
  }
  state.step = step;
  selected = step % homes.length;
  if ($("home")) $("home").value = selected;
  render();
}
function boost() {
  const n = homes.length;
  if (state.classify) return classification();
  if (state.bridge) return betweenTrees();

  const k = Math.floor(V("step", 0) / n);
  state.step = k * n + selected;
  const current = rounds[k], root = current.tree, previous = rounds[k - 1];
  const r = chosen(), z = current.z[selected], p = current.p[selected];
  const before = previous?.z[selected] ?? 0, startP = previous?.p[selected] ?? 0.5;
  const residual = (round, i) => homes[i].y - round.p[i];
  const question = root.split === "x" ? "Khoảng cách < " + fmt(root.split_condition) + " km?"
    : "Giá thuê < " + fmt(root.split_condition) + " triệu/tháng?";
  const branches = leafGroups(k);
  const leaf = branches.find(group => group.active);
  const color = navy;
  const rows=homes.map((h,i)=>[h.id,h.y,probLabel(current.p[i]),signed(residual(current,i)),branches[0].indices.includes(i) ? "Trái" : "Phải"]);
  const result = k
    ? `Cây 2 đưa xác suất của ${r.id} từ ${probLabel(startP)} ${p<startP ? "xuống" : "lên"} ${probLabel(p)}.` +
      ` Dự đoán ${Math.abs(r.y-p)<Math.abs(r.y-startP) ? "gần" : "xa"} nhãn thật hơn. Các phòng cùng lá đều nhận một mức sửa.`
    : `Phòng ${r.id} thực tế ${r.y ? "đã có người thuê" : "còn trống"}. Phần dư ${signed(r.y-p)} cho thấy xác suất cần ${r.y ? "tăng" : "giảm"}.`;
  base(
    k ? "Cây 2 chia lại theo <b>giá thuê r</b>. Điểm lá lần này được cộng vào điểm cây 1. Hãy so sánh E với G và H để xem cùng một mức tăng có giúp cả ba phòng không."
      : "Ban đầu mỗi phòng có xác suất được thuê là 50%. Cây 1 chia 9 phòng theo <b>khoảng cách d đến trường</b>. Mỗi nhánh kết thúc ở một lá. Hàm sigmoid đổi điểm của lá thành xác suất.",
    lessonControls(k*2),
    `<div class="labPlot"><section>
      <h2 style="color:${color}">Cây ${k+1} · ${k ? "Điểm điều chỉnh f₂(r)" : "Điểm theo khoảng cách f₁(d)"}</h2>
      ${stepPlot(k,branches)}
      ${legend(["Dự đoán đúng",correctColor,"dot"],["Dự đoán sai",wrongColor,"dot"])}
      ${k ? `<button class="missingB" style="color:${gradeColor(1,1)}" data-pick="1" aria-pressed="${selected===1}">B · Thiếu giá → lá trái mặc định</button>` : ""}
    </section><aside>
      <h2 class="eyebrow">Phòng ${r.id} · ${r.y ? "Đã thuê" : "Còn trống"}</h2>
      ${tree(question,leaf===branches[0],branches.map(g=>g.weight))}
      <p>${k && r.rent==null ? "Thiếu giá → lá trái" : leaf===branches[0] ? "Lá trái" : "Lá phải"} · ${leaf.indices.map(i=>homes[i].id).join(", ")}</p>
      <div class="calc">Điểm cũ + điểm lá</div>
      <b>${fmt(before,5)} ${leaf.weight<0 ? "−" : "+"} ${fmt(Math.abs(leaf.weight),5)} ≈ ${fmt(z,5)}</b>
      <p>Xác suất được thuê</p>
      <div class="value" style="color:${color}">${probLabel(startP)} → ${probLabel(p)}</div>
      <div class="calc">Phần dư = nhãn thật − xác suất</div>
      <b>${r.y} − ${fmt(p,4)} ≈ ${signed(r.y-p)}</b>
    </aside></div>
    <div class="stageFoot"><button id="backRoom">← Phòng trước</button><button id="nextRoom">Phòng sau →</button>
    <button class="primary" data-stage="${k ? 3 : 1}">${k ? "Phân loại" : "Xem phần dư"} →</button></div>`,
    result,
    `${sigmoidMath(z,p)}
    ${table(["Phòng","Nhãn","Xác suất","Phần dư","Lá"],rows)}
    <p>${branches.map((g,j)=> (j ? "Lá phải" : "Lá trái")+" · tổng phần dư sau cây "+(k+1)+" ≈ "+signed(sum(g.indices.map(i=>residual(current,i))))).join(" &nbsp; | &nbsp; ")}</p>
    <b>Mỗi phòng có một phần dư ở mỗi vòng.</b> Hai tổng tương ứng với hai lá. Ta giữ phần dư từng phòng để có thể thử nhiều cách chia lại ở vòng sau. Các tổng dùng số chưa làm tròn.
    <p>Với lỗi logistic, phần dư y − p là âm của độ dốc g. Độ cong h = p(1 − p) cho biết độ dốc thay đổi nhanh thế nào khi đổi điểm. Khi học cây ${k+1}, ta dùng xác suất ${k ? "sau cây 1" : "ban đầu (50%)"} để tính hai đại lượng này.</p>
    <p>Ở lá của ${r.id}, tổng phần dư là ${signed(leaf.R)}, tổng độ cong là ${fmt(leaf.H)}. Theo (5), chia tổng phần dư cho tổng độ cong cộng hệ số phạt 0,25. Với tốc độ học η = ${fmt(modelEta)}, ta dùng trọn điểm lá này.
    <math display="block"><msup><mi>w</mi><mo>∗</mo></msup><mo>≈</mo>
      <mfrac><mn>${fmt(leaf.R)}</mn><mrow><mn>${fmt(leaf.H)}</mn><mo>+</mo><mn>0,25</mn></mrow></mfrac>
      <mo>≈</mo><mn>${signed(leaf.weight)}</mn></math></p>
    <p>XGBoost ${modelVersion} · Hai cây sâu 1, mỗi cây hỏi một câu. Với 9 khoảng cách nguyên, &lt; 3,5 km chia cùng nhóm với ≤ 3 km ở mục 2. Khi dự đoán phòng mới, chỉ cần cộng điểm hai lá rồi áp dụng sigmoid (e ≈ 2,718).</p>`
  );
  updateRooms();
  $("backRoom").disabled = selected===0;
  $("nextRoom").disabled = selected===n-1;
  $("backRoom").onclick = () => stepRoom(-1);
  $("nextRoom").onclick = () => stepRoom(1);
}
function stepRoom(direction) {
  chooseRoom(selected+direction);
  const next = direction > 0 ? $("nextRoom") : $("backRoom");
  (next.disabled ? document.querySelector('.roomStrip [aria-pressed="true"]') : next).focus({preventScroll:true});
}
function chooseRoom(i) {

  selected = i;
  if (state.classify || state.bridge) render();
  else showStep(Math.floor(state.step/homes.length)*homes.length+i);
}
function tiles(cut) {
  return `<div class="tiles">${homes.map((r, i) => `<span class="${r.x > cut ? "other" : ""} ${i === selected ? "current" : ""}">${r.id}<small>${r.x} km</small></span>`).join("")}</div>`;
}
function gainBars(active, marks = xs.slice(0, -1), l = 0.25) {
  const small = window.innerWidth < 520,
    width = small ? 380 : 720,
    left = 32, right = width - 8, step = (right - left) / 8,
    zero = 192, unit = 72;
  let bars = text(left, 19, "Gain · Mức giảm hàm mục tiêu xấp xỉ", ink, "start", 16);
  for (let v = 0; v <= 2; v += 0.5) {
    const y = zero - v * unit;
    bars += text(left - 15, y + 5, fmt(v)) + line(left, y, right, y, v ? gray : ink);
  }
  bars += line(left, 33, left, zero + 8);
  for (let t = 1; t <= 8; t++) {
    const value = gain(t, l), h = value * unit,
      x = left + (t - 0.5) * step,
      fill = t === active ? orange : marks.includes(t) ? cobalt : "#dae3e5";
    bars +=
      `<rect x="${x - step * 0.3}" y="${zero - Math.max(h, 0)}" width="${step * 0.6}" height="${Math.abs(h)}" fill="${fill}" stroke="${t === 3 ? blue : "none"}" stroke-width="2" rx="2"/>` +
      text(x, zero + 24, t);
    if (t === active) bars += text(x, zero - Math.max(h, 0) - 8, fmt(value, 2), ink, "middle", 14);
  }
  return (
    svg(width, 246, "Gain, mức giảm hàm mục tiêu xấp xỉ theo ngưỡng khoảng cách", bars + text(width / 2, 240, "Ngưỡng khoảng cách (km)")) +
    legend(
      ["Đang chọn", orange],
      ["Ứng viên khác", cobalt],
      ["Tốt nhất khi quét đủ", blue, "line"],
      ...(marks.length < 8 ? [["Bỏ qua", "#dae3e5"]] : []),
    )
  );
}

function query(vals, weights, d) {
  let lo = 0,
    hi = 0,
    arr = vals.map((x, i) => {
      let a = lo;
      lo += weights[i];
      return { x, lo: a, hi: lo, w: weights[i] };
    });
  if (d < (arr[0].lo + arr[0].hi) / 2) return arr[0].x;
  let last = arr.at(-1);
  if (d >= (last.lo + last.hi) / 2) return last.x;
  for (let i = 0; i < arr.length - 1; i++) {
    let a = arr[i],
      b = arr[i + 1];
    if (d >= (a.lo + a.hi) / 2 && d < (b.lo + b.hi) / 2)
      return 2 * d < a.lo + a.w + b.hi - b.w ? a.x : b.x;
  }
}
function prune(vals, w, b) {
  let W = w.reduce((a, x) => a + x, 0);
  return [...new Set(Array.from({ length: b + 1 }, (_, i) => query(vals, w, (i * W) / b)))];
}
function render() {
  const r = chosen(),
    y = r.y;
  if (idx === 1) return boost();
  if (idx === 2) {
    const gamma = V("gamma", 1),
      groups = [[homes], sides(near)];
    const objectives = groups.map((list) => {
      let error = 0,
        reg = 0;
      for (const g of list) {
        const gh = stats(g), w = leaf(gh);
        // Xấp xỉ Taylor quanh điểm 0, giữ cả lỗi ban đầu để đọc được hai thanh.
        error += g.length * Math.log(2) + gh.G * w + 0.5 * gh.H * w * w;
        reg += 0.125 * w * w;
      }
      let penalty = reg + gamma * list.length;
      return { error, penalty, total: error + penalty };
    });
    const benefit = gain(3), net = benefit - gamma;
    const prob = (group) => pct(sigmoid(leaf(stats(group))));
    base(
      `Nếu cứ chia nhỏ để khớp với 9 tin đã biết, cây có thể dự đoán kém trên tin mới. Đó là <b>quá khớp</b>. Để hạn chế điều này, ta phạt mỗi lá thêm γ. Từ điểm ban đầu bằng 0, ta có hai lựa chọn.<br>
      <b>Giữ một lá</b> · Cả 9 phòng nhận cùng điểm dự đoán ${fmt(leaf(stats(homes)))}, tức cùng xác suất ${prob(homes)}.<br>
      <b>Chia tại 3 km</b> · A–C nhận xác suất ${prob(groups[1][0])}, D–I nhận ${prob(groups[1][1])}. Khi nào lợi ích của việc tách nhóm không đủ bù chi phí thêm một lá?`,
      range("gamma", "Mức phạt mỗi lá γ", 0, 5, 0.1, gamma),
      legend(["Tổng lỗi xấp xỉ", cobalt], ["Số hạng phạt (penalty)", orange]) +
        objectives
          .map(
            (o, i) =>
              `<div class="scale"><strong>${i ? "Hai lá · chia tại 3 km" : "Một lá · cả 9 phòng"}</strong><span>${fmt(o.error)} + ${fmt(o.penalty)} = ${fmt(o.total)}</span></div><div class="bar"><span style="width:${(o.error / 16) * 100}%;background:${cobalt}"></span><span style="width:${(o.penalty / 16) * 100}%;background:${orange}"></span></div>`,
          )
          .join(""),
      `Thêm một lá giúp giảm ${fmt(benefit)} trước khi trừ γ. Gain = ${fmt(benefit)} − ${fmt(gamma)} = ${fmt(net)}. ${net > 0 ? "Nên chia vì tổng sau phạt nhỏ hơn." : "Giữ một lá vì chia thêm không làm giảm tổng sau phạt."}`,
      "Thanh ngắn hơn ứng với giá trị mục tiêu nhỏ hơn. Phần màu cam gồm γ nhân số lá T và khoản phạt độ lớn điểm lá w với λ = 0,25. Để so sánh đúng theo (7), ta xấp xỉ lỗi logistic của (2) quanh điểm 0 bằng Taylor (mục 3), rồi tính điểm lá tối ưu (mục 4). Lợi ích trước γ đã tính khoản phạt theo λ. Gain đã trừ γ nên chỉ cần so với 0. Ta dùng điểm lá tối ưu để xét phép chia. Ở mục 1, cây cũng dùng trọn điểm này khi dự đoán.",
    );
  }
  if (idx === 3) {
    const z = V("z", 0),
      d = V("d", 1),
      p = sigmoid(z),
      g = p - y,
      h = p * (1 - p),
      f = (x) => loss(x, y),
      t = (x) => f(z) + g * (x - z),
      q = (x) => t(x) + (h * (x - z) ** 2) / 2;
    const next = z + d, actual = f(next), estimate = q(next),
      xmin = state.zoom ? Math.min(0, z, next) - 0.5 : Math.min(-3, next),
      xmax = state.zoom ? Math.max(0, z, next) + 0.5 : Math.max(3, next);
    const ticks = Array.from({ length: 9 }, (_, i) => i - 4).filter((x) => x >= xmin && x <= xmax);
    base(
      `Phòng ${r.id} <b>${y ? "đã" : "chưa"} có người thuê</b>. Dự đoán ${y ? "90%" : "10%"} hợp với kết quả này hơn 50%, nên chịu <b>lỗi nhỏ hơn</b>. Điểm hiện tại là z. Nếu cây mới cộng thêm d điểm, xác suất và lỗi thay đổi thế nào?`,
      range("z", "Điểm hiện tại z", -2, 2, 0.1, z) + range("d", "Điểm cộng d", -2, 2, 0.05, d) + zoom,
      `<div class="split">
        <section><b>Hiện tại · ${fmt(z)} điểm</b><br>Xác suất ${pct(p)}<br>Lỗi ${fmt(f(z),4)}</section>
        <section><b>Thay đổi ${signed(d)} điểm</b><br>Xác suất ${pct(sigmoid(next))}<br>Lỗi ${fmt(actual,4)}</section>
       </div>
       <p><b>${d === 0 ? "Chưa đổi điểm nên lỗi giữ nguyên." : actual < f(z) ? "Lỗi giảm. Dự đoán tốt hơn." : "Lỗi tăng. Dự đoán kém đi."}</b> Để tìm điểm cộng cho cả nhóm, XGBoost ước lượng lỗi bằng một đường cong đơn giản hơn (Taylor). Tại vạch dọc, Taylor cho <b>${fmt(estimate,4)}</b>, còn lỗi tính trực tiếp là <b>${fmt(actual,4)}</b>.</p>` +
      legend(
        ["Lỗi tính trực tiếp", cobalt, "curve"],
        ["Ước lượng Taylor", blue, "dash"],
        ["Điểm hiện tại", ink, "dot"],
      ) +
        plot(
          xmin,
          xmax,
          ticks,
          "Tổng điểm dự đoán",
          "Lỗi logistic · càng thấp càng tốt",
          [
            { fn: f, c: cobalt, w: 5 },
            { fn: q, c: blue, w: 2.4, d:"7 5" },
          ],
          [
            [next, actual, cobalt, 8],
            [next, estimate, blue, 4],
            [z, f(z), ink, 6],
          ],
          next,
        ),
      `Ở ${fmt(next)} điểm, hai cách tính cho kết quả chênh nhau ${fmt(Math.abs(actual - estimate), 6)}. ${d === 0 ? "Hai đường gặp nhau đúng tại điểm hiện tại." : "Ở d = 0, hai đường trùng nhau. Càng xa điểm đó, ước lượng có thể càng lệch."}`,
      `<b>Đọc đồ thị.</b> Đi sang phải nghĩa là tăng điểm, nên xác suất được thuê tăng. Với phòng ${r.id} (nhãn ${y}), điều này làm lỗi ${y ? "giảm" : "tăng"}. Lỗi logistic bằng âm logarit tự nhiên của xác suất dành cho kết quả đã xảy ra. Ở đây ta lấy ${y ? "p" : "1 − p"}, trong đó p là xác suất có người thuê. Lỗi không phải phần dư y − p của mục 1.
       <p><b>Vì sao dùng Taylor?</b> Biết độ cao hiện tại (lỗi ${fmt(f(z),4)}) và độ dốc (${fmt(g,4)}) giúp ta vẽ một đường thẳng. Nhưng độ dốc cũng thay đổi. Thêm độ cong (${fmt(h,4)}) giúp đường ước lượng uốn theo đường thật gần chấm đen.</p>
       <p>Với d = ${fmt(d)}, nếu chỉ dùng độ dốc ta ước lượng ${fmt(t(next),4)}. Cộng thêm phần do độ cong ${fmt(h*d*d/2,4)} thì được khoảng ${fmt(estimate,4)}. Đó là xấp xỉ Taylor bậc hai. Theo (3), khi so các cách cập nhật, ta bỏ được phần lỗi ban đầu vì nó giống nhau. Cộng các độ dốc g và độ cong h của những phòng cùng lá giúp tính ngay điểm tốt nhất cho lá ở mục 4.</p>`,
    );
  }
  if (idx === 4) {
    const l = V("lambda", 0.25),
      w = V("w", 0),
      group = homes.filter((a) => near(r) === near(a)),
      { G, H } = stats(group),
      opt = leaf({ G, H }, l),
      q = (x, k = l) => G * x + ((H + k) * x * x) / 2;
    base(
      `Chia tại 3 km đưa phòng ${r.id} vào nhóm ${group.map((x) => x.id).join(", ")}. Mọi phòng trong lá này nhận cùng số điểm cộng w. Điểm quá lớn sẽ bị phạt. Đáy đường cong cho biết điểm lá tốt nhất. Khi hệ số phạt λ tăng, đáy dịch về đâu?`,
      range("w", "Điểm lá w", -2, 2, 0.05, w) + range("lambda", "Hệ số phạt λ", 0, 1, 0.05, l) + space,
      state.space
        ? surface(q, -2, 2, 28, w, l, "Điểm lá w", "Mục tiêu")
        : legend(
            ["Mục tiêu của lá", cobalt, "curve"],
            ["Đang thử", orange, "dot"],
            ["Cực tiểu", blue, "dot"],
          ) +
            plot(
              -2,
              2,
              [-2, -1, 0, 1, 2],
              "Điểm lá w",
              "Mục tiêu của lá",
              [{ fn: q, c: cobalt }],
              [
                [opt, q(opt), blue, 8],
                [w, q(w), orange, 5],
              ],
            ),
      `Điểm tối ưu w* = ${fmt(opt)}. So với điểm đang thử, mục tiêu giảm được ${fmt(q(w) - q(opt))}.`,
      `Đầu vòng 1, mỗi phòng có xác suất 50%. I là tập các phòng ở cùng lá. Tổng độ dốc G = ${fmt(G)}, tổng độ cong H = ${fmt(H)}. Theo (4)–(6), giữ nguyên cấu trúc cây rồi tối thiểu hóa phần bậc hai của lá. λ càng lớn thì điểm lá càng gần 0. Đây là điểm trước khi nhân tốc độ học.`,
    );
  }
  if (idx === 5) {
    const t = V("t", 5),
      l = V("lambda", 0.25),
      a = stats(homes.slice(0, t)),
      b = stats(homes.slice(t));
    base(
      `Vì sao cây đầu hỏi mốc 3 km? Mỗi ngưỡng t đưa các phòng cách trường tối đa t km sang trái, các phòng còn lại sang phải. <b>Trục đứng biểu diễn Gain</b>, tức giá trị hàm mục tiêu xấp xỉ trước khi chia trừ đi giá trị sau khi chia. Càng cao càng tốt. Ở đây γ = 0.${state.space ? " Hai trục đáy là ngưỡng khoảng cách và hệ số phạt λ." : ""}`,
      range("t", "Ngưỡng t (km)", 1, 8, 1, t) + range("lambda", "Hệ số phạt λ", 0, 1, 0.05, l) + space,
      state.space
        ? surface(gain, 1, 8, 7, t, l, "Ngưỡng (km)", "Gain", true)
        : tiles(t) + gainBars(t, xs.slice(0, -1), l),
      `Chia tại ${t} km cho Gain ${fmt(gain(t, l), 4)}. ${gain(t,l) <= 0 ? "Phép chia này không giúp giảm mục tiêu. " : ""}Quét đủ 8 ngưỡng cho kết quả tốt nhất tại 3 km với Gain ${fmt(gain(3, l), 4)}.`,
      `Thuật toán 1 quét từng khoảng cách đã sắp xếp. L và R ký hiệu trái và phải. Nhóm trái có G = ${fmt(a.G)}, H = ${fmt(a.H)}. Nhóm phải có G = ${fmt(b.G)}, H = ${fmt(b.H)}. Cả 9 phòng có G = ${fmt(sum(gs))} và H = 2,25. Công thức (7) trừ điểm của nút cha và mức phạt γ, ở đây γ = 0. ${state.space ? "Mỗi lát cắt giữ λ cố định." : "Phòng " + r.id + " có viền đậm."}`,
    );
  }
  if (idx === 6) {
    const n = V("round", 2),
      eta = V("eta", modelEta),
      col = V("col", 0);
    const history = train(
      Array.from({ length: n }, (_, i) =>
        col === 0 ? (i % 2 ? cheap : near) : col === 1 ? near : cheap,
      ),
      eta,
    );
    const probs = [0.5, ...history.map((o) => sigmoid(o.z[selected]))],
      res = probs.map((p) => Math.abs(y - p));
    const interp = (x) => {
      const i = Math.floor(x);
      return res[i] + (x - i) * ((res[i + 1] ?? res[i]) - res[i]);
    };
    base(
      `<b>Đã tìm được đáy, vì sao đôi khi chỉ đi một phần quãng đường?</b> Ở mục 1, mỗi cây dùng trọn điểm lá (η = 1). Với tốc độ học η = 0,5, mỗi cây chỉ dùng một nửa điểm lá, để các cây sau tiếp tục sửa. Xác suất của phòng ${r.id} có tiến gần nhãn thật ${y} (${y ? "đã" : "chưa"} có người thuê) hơn không?`,
      range("round", "Số cây", 1, 6, 1, n) + range("eta", "Tốc độ học η", 0.1, 1, 0.1, eta),
      plot(
        0,
        n,
        probs.map((_, i) => i),
        "Số cây đã cộng",
        "Sai số tuyệt đối",
        [{ fn: interp, c: cobalt }],
        res.map((v, i) => [i, v, cobalt]),
        null,
        [0, 1, 0.25],
      ),
      `Sau ${n} cây, xác suất phòng ${r.id} có người thuê là ${pct(probs.at(-1))}. Sai số tuyệt đối còn ${fmt(res.at(-1))}.`,
      `Bước nhỏ hơn giúp hạn chế ảnh hưởng của từng cây và để các cây sau tiếp tục sửa, qua đó có thể giảm quá khớp. Mỗi vòng tính lại g, h từ dự đoán hiện tại rồi nhân điểm lá mới với η. Khi hai cột luân phiên với η = ${fmt(modelEta)}, hai vòng đầu cho cùng kết quả như mục 1. Ở đây, thứ tự dùng cột được cố định để tách riêng ảnh hưởng của từng đặc trưng. Mục 2.3 của bài báo lấy mẫu cột ngẫu nhiên. Sai số trên hình là khoảng cách giữa nhãn thật và xác suất, còn hàm lỗi dùng để học là logistic.${table(
        ["Vòng", "Điểm cộng", "Xác suất", "Sai số"],
        history.map((o, i) => [
          i + 1,
          signed(o.z[selected] - (history[i - 1]?.z[selected] ?? 0)),
          pct(probs[i + 1]),
          fmt(res[i + 1]),
        ]),
      )}`,
      [
        "Đặc trưng ở mỗi vòng",
        pick("col", "Đặc trưng", ["Luân phiên hai cột", "Chỉ khoảng cách", "Chỉ giá thuê"], col),
      ],
    );
  }

  if (idx === 7) {
    const b = V("budget", 2),
      local = V("local", 0);
    const all = prune(
      xs,
      xs.map(() => 1),
      b,
    );
    function binGain(values, marks) {
      const cuts = marks.filter((v) => v >= values[0] && v < values.at(-1));
      let from = values[0];
      const bins = [...cuts, values.at(-1)].map((end) => {
        const block = gs.slice(from - 1, end);
        const row = [
          from === end ? end : from + "–" + end,
          block.reduce((a, g) => a + g, 0),
          block.length / 4,
        ];
        from = end + 1;
        return row;
      });
      const G = bins.reduce((s, r) => s + r[1], 0),
        H = values.length / 4;
      let gl = 0,
        hl = 0;
      const gains = cuts.map((t, i) => {
        gl += bins[i][1];
        hl += bins[i][2];
        return { t, g: 0.5 * (score(gl, hl) + score(G - gl, H - hl) - score(G, H)) };
      });
      return { bins, gains, win: gains.reduce((a, x) => (x.g > a.g ? x : a)) };
    }
    const root = binGain(xs, all),
      child = xs.slice(1, 7);
    const sub = binGain(
      child,
      local
        ? prune(
            child,
            child.map(() => 1),
            b,
          )
        : all,
    );

    base(
      `Với 9 phòng, ta thử được cả 8 ngưỡng. Khi có hàng triệu tin, ta có thể tiết kiệm công bằng cách chỉ thử một số mốc đại diện. Ngân sách b giới hạn số mốc. Với b = 2 và b = 4, trường hợp nào giữ được mốc tốt nhất là 3 km? Nếu chỉ còn nhóm B–G, dùng lại mốc cũ hay chọn lại trong nhóm?`,
      range("budget", "Ngân sách b", 2, 4, 2, b) +
        pick("local", "Nút con B–G", ["Dùng mốc toàn cục", "Tạo lại mốc cục bộ"], local),
      gainBars(
        root.win.t,
        root.gains.map((a) => a.t),
      ) +
        `<p class="caption">Tại gốc thử ${root.gains.length}/8 ngưỡng. Nút con B–G thử các mốc ${sub.gains.map((a) => a.t).join(", ")} km và chọn ${sub.win.t} km (Gain ${fmt(sub.win.g)}).</p>`,
      `Ở gốc, ngưỡng ${root.win.t} km đạt Gain ${fmt(root.win.g, 4)}. ${root.win.t === 3 ? "Tìm lại được kết quả quét đủ." : "Quét đủ đạt " + fmt(gain(3), 4) + " tại 3 km."}`,
      `Ngân sách b cho phép giữ tối đa b + 1 mốc. Các mốc giữ lại là ${all.join(", ")} km. Loại 9 km vì nhánh phải sẽ rỗng. Thuật toán 2 cộng dồn G và H theo khoảng, với h = 0,25 mỗi phòng và λ = 0,25 như mặc định tại mục 5. Nút con giả định chỉ chứa các phòng B–G để so sánh cách dùng lại mốc với cách tính lại tại chỗ.${table(["Khoảng (km)", "Tổng G", "Tổng H"], root.bins)}`,
    );
  }
  if (idx === 8) {
    const w = V("w3", 1),
      z = V("zrank", 5),
      weights = xs.map((x) => (x === 3 ? w : 1)),
      W = sum(weights),
      before = sum(weights.slice(0, z - 1));
    let acc = 0;
    const med = xs.find((x, i) => (acc += weights[i]) >= W / 2);
    base(
      `Muốn chọn ít ngưỡng mà vẫn đại diện cho dữ liệu, ta chia theo tổng trọng số. Mỗi phòng chiếm một đoạn rộng theo trọng số của nó. Nếu C có trọng số 5, phòng này chiếm chỗ bằng 5 tin có trọng số 1. Khoảng cách không đổi, vì sao vạch giữa lại chuyển sang phòng khác?`,
      range("w3", "Trọng số của C", 1, 5, 1, w) + range("zrank", "Mốc z (km)", 1, 9, 1, z),
      `<div style="position:relative;padding-top:10px"><div style="position:absolute;left:50%;top:0;height:27px;border-left:2px dashed #263f7a"></div><div style="display:flex">${xs.map((x, i) => `<div style="flex:${weights[i]};background:${x === 3 ? "#f9cc96" : "#c4dfff"};padding:20px 0 8px;text-align:center;min-width:0;box-shadow:inset 0 0 0 1px white">${homes[i].id}<br>${x}</div>`).join("")}</div></div>
 ${legend(["Phòng C", "#f9cc96"], ["Mốc 50%", "#263f7a", "dash"])}
 <p>Trọng số của các phòng gần hơn ${z} km · ${before}/${W}</p><div style="height:11px;background:#e1e8eb"><div style="height:100%;background:#455a94;width:${(100 * before) / W}%"></div></div>`,
      `Trung vị có trọng số là ${med} km (phòng ${homes[med - 1].id}). Thứ hạng r(${z}) = ${pct(before / W)}.`,
      "Mỗi đoạn rộng theo trọng số. Lúc đầu, cả chín độ cong đều bằng 0,25. Chia cho 0,25 để mỗi phòng có một đơn vị. Trọng số 5 của C tương ứng với năm bản ghi giống nhau. Trung vị lấy mốc đầu tiên có tổng tích lũy đạt ít nhất 50%. Công thức (8) chỉ đếm khoảng cách nhỏ hơn z. Theo (9), các mốc ứng viên cần gần nhau về thứ hạng. Ở biểu thức cuối, f là điểm mà cây mới cộng vào và g, h là độ dốc, độ cong. Phép hoàn bình phương dưới đây suy ra từ (3) với h dương. Dòng sau (9) trong bản Markdown có dấu khác, cần lưu ý khi đối chiếu.",
    );
  }

  if (idx === 9) {
    const b = V("budget", 2),
      dup = V("dup", 0);
    function exactPart(values) {
      return (x) => [
        values.filter((v) => v < x).length,
        values.filter((v) => v <= x).length,
        values.filter((v) => v === x).length,
      ];
    }
    const q1 = exactPart(xs.filter((x) => x % 2)),
      q2 = exactPart([...xs.filter((x) => !(x % 2)), ...Array(dup ? 4 : 0).fill(3)]);
    const merged = xs.map((x) => q1(x).map((v, j) => v + q2(x)[j]));
    const weights = merged.map((row) => row[2]),
      W = merged.at(-1)[1],
      d = Math.min(V("rank", 4.5), W);
    const keep = prune(xs, weights, b),
      result = query(xs, weights, d);
    const rows = xs.map((x, i) => [x, q1(x)[2], q2(x)[2], ...merged[i], keep.includes(x) ? "✓" : "–"]);
    const gap = Math.max(
      ...keep.slice(1).map((v, j) => {
        const lo = merged[keep[j] - 1],
          hi = merged[v - 1];
        return hi[1] - hi[2] - lo[0] - lo[2];
      }),
    );
    const strip = (label, fn) =>
      `<div class="rankrow"><b>${label}</b>${xs.map((x) => `<span class="${fn(x) ? "kept" : ""} ${label === "Gộp" && x === result ? "queried" : ""}">${fn(x) || "·"}</span>`).join("")}</div>`;
    base(
      `Giả sử hai máy giữ riêng các tin có số km lẻ và chẵn. Để tìm mốc chia chung mà không gửi từng tin, mỗi máy gửi bảng đếm theo khoảng cách. Hai bảng được gộp rồi rút gọn theo ngân sách b. Các tin trùng với C được tính vào cùng một mốc. Với tối đa b + 1 mốc, ta còn xác định thứ hạng chính xác đến đâu?`,
      range("budget", "Ngân sách b", 2, 4, 2, b) +
        pick("dup", "Phòng C", ["Một mẫu", "Thêm 4 mẫu trùng"], dup),
      `<div class="ranks">${strip("Km", (x) => x)}${strip("Phần 1", (x) => q1(x)[2])}${strip("Phần 2", (x) => q2(x)[2])}${strip("Gộp", (x) => weights[x - 1])}${strip("Giữ lại", (x) => (keep.includes(x) ? x : 0))}</div>
 <p>Hai phần ghi số tin theo khoảng cách x. Ô có viền đánh dấu kết quả tra hạng d trong bản gộp.</p>`,
      `Tra d = ${d} được x = ${result}. Giữ ${keep.length} mốc trên tối đa ${b + 1}. Khoảng bất định thứ hạng lớn nhất là ${gap}/${W} ≤ 1/${b}.`,
      `Mỗi bản ghi có trọng số quy đổi bằng 1 như mục 8. Tại x, r⁻ đếm mẫu nhỏ hơn x, r⁺ đếm mẫu nhỏ hơn hoặc bằng x. Trọng số ω tại x bằng r⁺ − r⁻ với bản chính xác. Khi gộp, cộng các đại lượng tương ứng kể cả tại mốc vắng theo (16)–(18). Định lý A.1 cho cận lớn hơn trong hai cận đầu vào, ở đây cả hai bằng 0.
 ${table(["x", "ω₁", "ω₂", "r⁻", "r⁺", "ω", "Giữ"], rows)}
 Thuật toán 4 chọn g(Q,d) gần hạng d. Rút gọn bằng cách tra iW/b với i từ 0 đến b rồi loại mốc trùng. W = ${W} là tổng trọng số. Định lý A.2 cho cận ε + 1/b, ở đây ε = 0. Cận này chỉ áp dụng cho thứ hạng, không bảo đảm Gain hay độ chính xác dự đoán. Đo trực tiếp theo (22)–(23) vì bản Markdown ở chứng minh Bổ đề A.2 ghi r⁺ tại vị trí mà (18) dùng r⁻. Ở trường hợp cuối của chứng minh A.4, dấu trước ω cũng đáng ngờ so với (33). Lab dùng Thuật toán 4.`,
      ["Tra một thứ hạng", range("rank", "Hạng cần tra d", 0, W, 0.5, d)],
    );
    const slider = $("rank");
    slider.max = W;
    slider.value = d;
    state.rank = d;
    $("rankout").textContent = fmt(d);
  }

  if (idx === 10) {
    const z = rounds[0].z,
      dir = V("dir", 0),
      groups = sides((a) => cheap(a, dir === 0));
    const gains = [true, false].map((left) =>
      improvement(...sides((a) => cheap(a, left)).map((group) => stats(group, z))),
    );
    base(
      `Cây 2 ở mục 1 hỏi giá thuê có dưới 4,5 triệu mỗi tháng không. B bỏ trống giá nên ta chưa biết chọn nhánh nào. Trong lúc học, ta thử cả hai hướng và giữ hướng làm giảm mục tiêu nhiều hơn (Gain lớn hơn). Vậy nhánh nào phù hợp hơn cho B?`,
      pick("dir", "Đưa B sang", ["Trái · Có", "Phải · Không"], dir),
      `<div class="split">${groups
        .map((g, i) => {
          const { G, H } = stats(g, z);
          return `<section><b>${i ? "Phải · từ 4,5 triệu" : "Trái · dưới 4,5 triệu"}</b>
 <p>${g.map((t) => (t.id === "B" ? '<span class="missing">B</span>' : t.id)).join(" · ")}</p>
 <div>${g.length} phòng</div><div>G = ${fmt(G)} · H = ${fmt(H)}</div></section>`;
        })
        .join("")}</div>
 <p class="caption">Cùng 9 tin · Chỉ phòng B đổi nhánh.</p>`,
      `Gain bên trái là ${fmt(gains[0])}, bên phải là ${fmt(gains[1])}. Cây dùng nhánh trái làm hướng mặc định khi thiếu giá.`,
      `Sau cây 1, xác suất của B là ${pct(sigmoid(z[1]))}. Độ dốc của B là ${fmt(stats([homes[1]],z).G)}, độ cong là ${fmt(stats([homes[1]],z).H)}. Đưa B sang nhánh nào thì cộng hai số này vào tổng độ dốc G và tổng độ cong H của nhánh đó. Thuật toán 3 so sánh hai hướng với cùng một ngưỡng. Ở đây λ = 0,25 và γ = 0. Khi dự đoán tin mới thiếu giá, cây dùng hướng đã học.`,
    );
  }
  if (idx === 11) {
    const step = V("step", 0),
      mode = V("mode", 0),
      input = [2, 0, 1, 5, 3, 4, 8, 6, 7].map((i) => homes[i]);
    const blocks = Array.from({ length: 3 }, (_, i) => input.slice(i * 3, i * 3 + 3));
    const labels = mode ? ["Hai đĩa", "Bộ nhớ", "Bộ xử lý"] : ["Bộ nhớ", "Bộ đệm", "Bộ xử lý"];
    const fields = [
      [mode ? "1, 3  /  2" : "1, 2, 3", "Trống", "Chờ"],
      ["2, 3", mode ? "Giải nén 1" : "Nạp 1", "Chờ"],
      ["3", "Đọc trước 2", "Xử lý 1"],
      ["—", "Đọc trước 3", "Xử lý 2"],
    ][step];
    const blocksView = blocks
      .map(
        (g, i) =>
          `<div style="flex:1;text-align:center;background:${step >= 2 && i === step - 2 ? "#c4dfff" : "#ebf4ff"};padding:8px 0;border-radius:6px"><b>Khối ${i + 1}</b><br>${(step ? [...g].sort((a, b) => a.x - b.x) : g).map((t) => t.id + " · " + t.x + " km").join("<br>")}</div>`,
      )
      .join("");
    const scheme = labels
      .map(
        (label, i) =>
          `<rect x="${i * 214 + 3}" y="10" width="176" height="77" rx="7" fill="${i === Math.min(2, step) ? "#c4dfff" : "#e4e9f4"}"/>${text(i * 214 + 91, 40, label)}${text(i * 214 + 91, 68, fields[i])}${i < 2 ? text(i * 214 + 197, 55, "→") : ""}`,
      )
      .join("");
    base(
      `Mỗi lần tìm ngưỡng, cây cần đọc lại nhiều giá trị. Nếu phải chờ dữ liệu, bộ xử lý sẽ mất thời gian. Ta chia 9 tin thành ba khối và sắp khoảng cách trong từng khối. Trong lúc tính trên khối 1, hệ thống đang chuẩn bị khối nào?`,
      range("step", "Bước mô phỏng", 0, 3, 1, step) +
        pick("mode", "Lưu trữ", ["Trong bộ nhớ", "Nén và chia hai đĩa"], mode),
      `<div class="split">${blocksView}</div>` + svg(610, 100, "Thứ tự đọc khối", scheme),
      [
        mode
          ? "Đĩa thứ nhất lưu khối 1 và 3, đĩa thứ hai lưu khối 2."
          : "Các khối đang nằm trong bộ nhớ, theo thứ tự tin đến.",
        "Khi sắp xếp trong từng khối, hệ thống giữ tên phòng để tra đúng độ dốc.",
        "Khi xử lý 1, hệ thống nạp trước 2.",
        "Khối 2 đã sẵn sàng, hệ thống bắt đầu nạp 3.",
      ][step],
      "Mô phỏng mục 4. Mỗi cột có thể được quét song song và tái sử dụng sau khi sắp. Bộ nhớ đệm giúp giảm thời gian chờ đọc. Khi dữ liệu vượt bộ nhớ, nén khối và phân bố trên nhiều đĩa có thể giảm thời gian truyền. Công thức dưới đây chỉ đếm số khối của ví dụ với n tin và sức chứa B, không dự báo thời gian chạy.",
    );
  }
  if (idx === 12) {
    const n = V("round", 2),
      column = V("feature", 0),
      run = train(
        Array.from({ length: n }, (_, i) =>
          column === 0 ? (i % 2 ? cheap : near) : column === 1 ? near : cheap,
        ),
      );
    const probabilities = run.at(-1).z.map(sigmoid),
      correct = homes.filter((h, i) => Number(probabilities[i] >= 0.5) === h.y).length;
    const bars = homes
      .map((h, i) => {
        let x = 50 + i * 72,
          v = probabilities[i] * 150;
        return `<rect x="${x}" y="${175 - v}" width="39" height="${v}" rx="4" fill="${h.y ? cobalt : orange}"/>${text(x + 19, 166 - v, pct(probabilities[i]), ink, "middle", 13)}${text(x + 19, 198, h.id)}`;
      })
      .join("");
    base(
      `Ta đã biết kết quả thuê sau 7 ngày của cả 9 phòng. Sau ${n} cây, ta dự đoán “đã thuê” nếu xác suất đạt ít nhất 50%. Dự đoán cho từng phòng khác nhau thế nào khi mô hình chỉ biết giá thuê hoặc chỉ biết khoảng cách? Cả 9 tin đều đã dùng để học, nên kết quả này chỉ cho biết mô hình khớp dữ liệu cũ đến đâu.`,
      range("round", "Số cây", 1, 6, 1, n) +
        pick("feature", "Đặc trưng", ["Luân phiên hai cột", "Chỉ khoảng cách", "Chỉ giá thuê"], column),
      legend(["Đã thuê", cobalt], ["Chưa thuê", orange], ["Ngưỡng 50%", blue, "dash"]) +
        svg(
          710,
          211,
          "Xác suất của chín phòng",
          bars +
            line(38, 100, 700, 100, blue, 2, "6 4") +
            text(34, 105, "50%", blue, "end", 13) +
            line(38, 175, 700, 175, ink),
        ),
      `Đúng ${correct}/9 tin đã dùng để học. Phòng ${r.id} đạt ${pct(probabilities[selected])}. Chưa thể suy ra độ chính xác với tin mới.`,
      `Cùng quy tắc ở mục 6 với η = ${fmt(modelEta)}. Một dự đoán đúng nếu trùng nhãn thật. Mục 5 của bài báo liên hệ việc lấy mẫu cột với Random Forest. Giới hạn cột cho thấy tác động của việc bỏ đi một đặc trưng. Mục 7 nhấn mạnh cách xử lý dữ liệu thưa, phân vị có trọng số, bộ nhớ đệm và cách tổ chức khối. Mục 6.5–6.6 còn xét dữ liệu ngoài bộ nhớ và hệ phân tán. Bảng 3 và 4 trình bày kết quả đo của tác giả trên hai bộ dữ liệu khác.`,
    );
    if (!$("bench")) {
      $("body").insertAdjacentHTML(
        "beforeend",
        `<details id="bench"><summary>Đối chiếu riêng với Bảng 3 và 4 của bài báo (2016)</summary><div class="controls">${pick("dataset", "Dữ liệu", ["Higgs-1M", "Yahoo LTRC"], 0)}${pick("metric", "Chỉ số", ["Giây/cây", "Chất lượng"], 0)}</div><div id="evidence"></div></details>`,
      );
      $("dataset").oninput = $("metric").oninput = benchmark;
      benchmark();
    }
  }
}
function benchmark() {
  const dataset = +$("dataset").value,
    metric = +$("metric").value;
  const values = dataset
    ? [
        ["XGBoost", 0.826, 0.7892],
        ["XGBoost (50% cột)", 0.506, 0.7913],
        ["pGBRT", 2.576, 0.7915],
      ]
    : [
        ["XGBoost", 0.6841, 0.8304],
        ["XGBoost (50% cột)", 0.6401, 0.8245],
        ["scikit-learn", 28.51, 0.8302],
        ["R.gbm", 1.032, 0.6224],
      ];
  const label = metric ? (dataset ? "NDCG@10" : "AUC") : "Giây/cây",
    max = metric ? 1 : Math.max(...values.map((row) => row[1]));
  $("evidence").innerHTML =
    `<p>Bảng ${dataset ? 4 : 3} · 500 cây · ${label}. ${metric ? (dataset ? "NDCG@10 đánh giá chất lượng xếp hạng của mười kết quả đầu." : "AUC đo khả năng xếp một mẫu dương cao hơn một mẫu âm.") + " Cao hơn là tốt hơn." : "Thời gian thấp hơn là tốt hơn."}</p>` +
    values
      .map(
        (row) =>
          `<div class="scale"><span>${row[0]}</span><b>${fmt(row[1 + metric], 4)}</b></div><div class="bar" style="height:10px"><span style="background:${cobalt};width:${(row[1 + metric] * 100) / max}%"></span></div>`,
      )
      .join("");
}


$("reset").onclick=()=>{
  state={};
  fresh=true;
  selected=0;
  render();
};
document.addEventListener("click", (e) => {
  const stage = e.target.closest("[data-stage]");
  if (stage) {
    changeStage(+stage.dataset.stage);
    return;
  }
  const button = e.target.closest("[data-pick]");
  if (!button) return;
  if (idx === 1) {
    if ($("dialog").open) $("dialog").close();
    chooseRoom(+button.dataset.pick);
    if (button.matches("button.missingB")) document.querySelector(".missingB").focus({preventScroll:true});
    return;
  }
  selected = +button.dataset.pick;
  if ($("dialog").open) $("dialog").close();
  if ($("home")) $("home").value = selected;
  render();
});
window.addEventListener("resize", () => {
  if ([3, 4, 5, 6, 7].includes(idx)) render();
});
// Công thức LaTeX đã được biên dịch thành MathML bằng KaTeX. Mỗi thẻ annotation giữ mã TeX gốc.
const equations = [
  [],
  [
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><msub><mi>z</mi><mi>i</mi></msub><mo>=</mo><munderover><mo>∑</mo><mrow><mi>k</mi><mo>=</mo><mn>1</mn></mrow><mi>K</mi></munderover><msub><mi>f</mi><mi>k</mi></msub><mo stretchy="false">(</mo><msub><mi mathvariant="bold">x</mi><mi>i</mi></msub><mo stretchy="false">)</mo><mo separator="true">,</mo><mspace width="2em"/><msub><mi>p</mi><mi>i</mi></msub><mo>=</mo><mi>σ</mi><mo stretchy="false">(</mo><msub><mi>z</mi><mi>i</mi></msub><mo stretchy="false">)</mo><mo>=</mo><mfrac><mn>1</mn><mrow><mn>1</mn><mo>+</mo><msup><mi>e</mi><mrow><mo>−</mo><msub><mi>z</mi><mi>i</mi></msub></mrow></msup></mrow></mfrac></mrow><annotation encoding="application/x-tex">z_i=\\sum_{k=1}^{K}f_k(\\mathbf{x}_i),\\qquad p_i=\\sigma(z_i)=\\frac{1}{1+e^{-z_i}}</annotation></semantics></math></span>',
  ],
  [
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><mi mathvariant="script">L</mi><mo>=</mo><munder><mo>∑</mo><mi>i</mi></munder><mi mathvariant="normal">ℓ</mi><mo stretchy="false">(</mo><msub><mi>y</mi><mi>i</mi></msub><mo separator="true">,</mo><msub><mi>z</mi><mi>i</mi></msub><mo stretchy="false">)</mo><mo>+</mo><munder><mo>∑</mo><mi>k</mi></munder><mi mathvariant="normal">Ω</mi><mo stretchy="false">(</mo><msub><mi>f</mi><mi>k</mi></msub><mo stretchy="false">)</mo></mrow><annotation encoding="application/x-tex">\\mathcal L=\\sum_i\\ell(y_i,z_i)+\\sum_k\\Omega(f_k)</annotation></semantics></math></span>',
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><mi mathvariant="normal">Ω</mi><mo stretchy="false">(</mo><mi>f</mi><mo stretchy="false">)</mo><mo>=</mo><mi>γ</mi><mi>T</mi><mo>+</mo><mfrac><mi>λ</mi><mn>2</mn></mfrac><munderover><mo>∑</mo><mrow><mi>j</mi><mo>=</mo><mn>1</mn></mrow><mi>T</mi></munderover><msubsup><mi>w</mi><mi>j</mi><mn>2</mn></msubsup></mrow><annotation encoding="application/x-tex">\\Omega(f)=\\gamma T+\\frac{\\lambda}{2}\\sum_{j=1}^{T}w_j^2</annotation></semantics></math></span>',
  ],
  [
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><mi mathvariant="normal">ℓ</mi><mo stretchy="false">(</mo><mi>y</mi><mo separator="true">,</mo><mi>z</mi><mo stretchy="false">)</mo><mo>=</mo><mi>ln</mi><mo>⁡</mo><mo stretchy="false">(</mo><mn>1</mn><mo>+</mo><msup><mi>e</mi><mi>z</mi></msup><mo stretchy="false">)</mo><mo>−</mo><mi>y</mi><mi>z</mi></mrow><annotation encoding="application/x-tex">\\ell(y,z)=\\ln(1+e^z)-yz</annotation></semantics></math></span>',
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><mi>g</mi><mo>=</mo><mi>p</mi><mo>−</mo><mi>y</mi><mo separator="true">,</mo><mspace width="2em"/><mi>h</mi><mo>=</mo><mi>p</mi><mo stretchy="false">(</mo><mn>1</mn><mo>−</mo><mi>p</mi><mo stretchy="false">)</mo></mrow><annotation encoding="application/x-tex">g=p-y,\\qquad h=p(1-p)</annotation></semantics></math></span>',
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><mi mathvariant="normal">ℓ</mi><mo stretchy="false">(</mo><mi>y</mi><mo separator="true">,</mo><mi>z</mi><mo>+</mo><mi>d</mi><mo stretchy="false">)</mo><mo>≈</mo><mi mathvariant="normal">ℓ</mi><mo stretchy="false">(</mo><mi>y</mi><mo separator="true">,</mo><mi>z</mi><mo stretchy="false">)</mo><mo>+</mo><mi>g</mi><mi>d</mi><mo>+</mo><mfrac><mn>1</mn><mn>2</mn></mfrac><mi>h</mi><msup><mi>d</mi><mn>2</mn></msup></mrow><annotation encoding="application/x-tex">\\ell(y,z+d)\\approx\\ell(y,z)+g d+\\frac12 h d^2</annotation></semantics></math></span>',
  ],
  [
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><mi>G</mi><mo>=</mo><munder><mo>∑</mo><mrow><mi>i</mi><mo>∈</mo><mi>I</mi></mrow></munder><msub><mi>g</mi><mi>i</mi></msub><mo separator="true">,</mo><mspace width="2em"/><mi>H</mi><mo>=</mo><munder><mo>∑</mo><mrow><mi>i</mi><mo>∈</mo><mi>I</mi></mrow></munder><msub><mi>h</mi><mi>i</mi></msub></mrow><annotation encoding="application/x-tex">G=\\sum_{i\\in I}g_i,\\qquad H=\\sum_{i\\in I}h_i</annotation></semantics></math></span>',
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><mi>q</mi><mo stretchy="false">(</mo><mi>w</mi><mo stretchy="false">)</mo><mo>=</mo><mi>G</mi><mi>w</mi><mo>+</mo><mfrac><mrow><mi>H</mi><mo>+</mo><mi>λ</mi></mrow><mn>2</mn></mfrac><msup><mi>w</mi><mn>2</mn></msup></mrow><annotation encoding="application/x-tex">q(w)=Gw+\\frac{H+\\lambda}{2}w^2</annotation></semantics></math></span>',
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><msup><mi>w</mi><mo>∗</mo></msup><mo>=</mo><mo>−</mo><mfrac><mi>G</mi><mrow><mi>H</mi><mo>+</mo><mi>λ</mi></mrow></mfrac><mo separator="true">,</mo><mspace width="2em"/><mi>q</mi><mo stretchy="false">(</mo><msup><mi>w</mi><mo>∗</mo></msup><mo stretchy="false">)</mo><mo>=</mo><mo>−</mo><mfrac><msup><mi>G</mi><mn>2</mn></msup><mrow><mn>2</mn><mo stretchy="false">(</mo><mi>H</mi><mo>+</mo><mi>λ</mi><mo stretchy="false">)</mo></mrow></mfrac></mrow><annotation encoding="application/x-tex">w^*=-\\frac{G}{H+\\lambda},\\qquad q(w^*)=-\\frac{G^2}{2(H+\\lambda)}</annotation></semantics></math></span>',
  ],
  [
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><mrow><mi mathvariant="normal">G</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">n</mi></mrow><mo>=</mo><mfrac><mn>1</mn><mn>2</mn></mfrac><mrow><mo fence="true">(</mo><mfrac><msubsup><mi>G</mi><mi>L</mi><mn>2</mn></msubsup><mrow><msub><mi>H</mi><mi>L</mi></msub><mo>+</mo><mi>λ</mi></mrow></mfrac><mo>+</mo><mfrac><msubsup><mi>G</mi><mi>R</mi><mn>2</mn></msubsup><mrow><msub><mi>H</mi><mi>R</mi></msub><mo>+</mo><mi>λ</mi></mrow></mfrac><mo>−</mo><mfrac><mrow><mo stretchy="false">(</mo><msub><mi>G</mi><mi>L</mi></msub><mo>+</mo><msub><mi>G</mi><mi>R</mi></msub><msup><mo stretchy="false">)</mo><mn>2</mn></msup></mrow><mrow><msub><mi>H</mi><mi>L</mi></msub><mo>+</mo><msub><mi>H</mi><mi>R</mi></msub><mo>+</mo><mi>λ</mi></mrow></mfrac><mo fence="true">)</mo></mrow><mo>−</mo><mi>γ</mi></mrow><annotation encoding="application/x-tex">\\mathrm{Gain}=\\frac12\\left(\\frac{G_L^2}{H_L+\\lambda}+\\frac{G_R^2}{H_R+\\lambda}-\\frac{(G_L+G_R)^2}{H_L+H_R+\\lambda}\\right)-\\gamma</annotation></semantics></math></span>',
  ],
  [
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><msubsup><mi>z</mi><mi>i</mi><mrow><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo></mrow></msubsup><mo>=</mo><msubsup><mi>z</mi><mi>i</mi><mrow><mo stretchy="false">(</mo><mi>t</mi><mo>−</mo><mn>1</mn><mo stretchy="false">)</mo></mrow></msubsup><mo>+</mo><mi>η</mi><msub><mi>f</mi><mi>t</mi></msub><mo stretchy="false">(</mo><msub><mi mathvariant="bold">x</mi><mi>i</mi></msub><mo stretchy="false">)</mo></mrow><annotation encoding="application/x-tex">z_i^{(t)}=z_i^{(t-1)}+\\eta f_t(\\mathbf x_i)</annotation></semantics></math></span>',
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><msubsup><mi>p</mi><mi>i</mi><mrow><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo></mrow></msubsup><mo>=</mo><mi>σ</mi><mo stretchy="false">(</mo><msubsup><mi>z</mi><mi>i</mi><mrow><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo></mrow></msubsup><mo stretchy="false">)</mo><mo separator="true">,</mo><mspace width="2em"/><msubsup><mi>e</mi><mi>i</mi><mrow><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo></mrow></msubsup><mo>=</mo><mrow><mo fence="true">∣</mo><msub><mi>y</mi><mi>i</mi></msub><mo>−</mo><msubsup><mi>p</mi><mi>i</mi><mrow><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo></mrow></msubsup><mo fence="true">∣</mo></mrow></mrow><annotation encoding="application/x-tex">p_i^{(t)}=\\sigma(z_i^{(t)}),\\qquad e_i^{(t)}=\\left|y_i-p_i^{(t)}\\right|</annotation></semantics></math></span>',
  ],
  [
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><msub><mi>G</mi><mi>j</mi></msub><mo>=</mo><munder><mo>∑</mo><mrow><mi>i</mi><mo>:</mo><mtext> </mtext><msub><mi>s</mi><mrow><mi>j</mi><mo>−</mo><mn>1</mn></mrow></msub><mo>&lt;</mo><msub><mi>x</mi><mi>i</mi></msub><mo>≤</mo><msub><mi>s</mi><mi>j</mi></msub></mrow></munder><msub><mi>g</mi><mi>i</mi></msub><mo separator="true">,</mo><mspace width="2em"/><msub><mi>H</mi><mi>j</mi></msub><mo>=</mo><munder><mo>∑</mo><mrow><mi>i</mi><mo>:</mo><mtext> </mtext><msub><mi>s</mi><mrow><mi>j</mi><mo>−</mo><mn>1</mn></mrow></msub><mo>&lt;</mo><msub><mi>x</mi><mi>i</mi></msub><mo>≤</mo><msub><mi>s</mi><mi>j</mi></msub></mrow></munder><msub><mi>h</mi><mi>i</mi></msub></mrow><annotation encoding="application/x-tex">G_j=\\sum_{i:\\,s_{j-1}&lt;x_i\\le s_j}g_i,\\qquad H_j=\\sum_{i:\\,s_{j-1}&lt;x_i\\le s_j}h_i</annotation></semantics></math></span>',
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><msub><mi>G</mi><mi>L</mi></msub><mo stretchy="false">(</mo><msub><mi>s</mi><mi>k</mi></msub><mo stretchy="false">)</mo><mo>=</mo><munder><mo>∑</mo><mrow><mi>j</mi><mo>≤</mo><mi>k</mi></mrow></munder><msub><mi>G</mi><mi>j</mi></msub><mo separator="true">,</mo><mspace width="2em"/><msub><mi>H</mi><mi>L</mi></msub><mo stretchy="false">(</mo><msub><mi>s</mi><mi>k</mi></msub><mo stretchy="false">)</mo><mo>=</mo><munder><mo>∑</mo><mrow><mi>j</mi><mo>≤</mo><mi>k</mi></mrow></munder><msub><mi>H</mi><mi>j</mi></msub></mrow><annotation encoding="application/x-tex">G_L(s_k)=\\sum_{j\\le k}G_j,\\qquad H_L(s_k)=\\sum_{j\\le k}H_j</annotation></semantics></math></span>',
  ],
  [
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><mi>r</mi><mo stretchy="false">(</mo><mi>z</mi><mo stretchy="false">)</mo><mo>=</mo><mfrac><mrow><munder><mo>∑</mo><mrow><mi>i</mi><mo>:</mo><mtext> </mtext><msub><mi>x</mi><mi>i</mi></msub><mo>&lt;</mo><mi>z</mi></mrow></munder><msub><mi>h</mi><mi>i</mi></msub></mrow><mrow><munder><mo>∑</mo><mi>i</mi></munder><msub><mi>h</mi><mi>i</mi></msub></mrow></mfrac></mrow><annotation encoding="application/x-tex">r(z)=\\frac{\\sum_{i:\\,x_i&lt;z}h_i}{\\sum_i h_i}</annotation></semantics></math></span>',
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><mrow><mo fence="true">∣</mo><mi>r</mi><mo stretchy="false">(</mo><msub><mi>s</mi><mi>j</mi></msub><mo stretchy="false">)</mo><mo>−</mo><mi>r</mi><mo stretchy="false">(</mo><msub><mi>s</mi><mrow><mi>j</mi><mo>+</mo><mn>1</mn></mrow></msub><mo stretchy="false">)</mo><mo fence="true">∣</mo></mrow><mo>&lt;</mo><mi>ϵ</mi></mrow><annotation encoding="application/x-tex">\\left|r(s_j)-r(s_{j+1})\\right|&lt;\\epsilon</annotation></semantics></math></span>',
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><mi>g</mi><mi>f</mi><mo>+</mo><mstyle displaystyle="false" scriptlevel="0"><mfrac><mn>1</mn><mn>2</mn></mfrac></mstyle><mi>h</mi><msup><mi>f</mi><mn>2</mn></msup><mo>=</mo><mstyle displaystyle="false" scriptlevel="0"><mfrac><mn>1</mn><mn>2</mn></mfrac></mstyle><mi>h</mi><msup><mrow><mo fence="true">(</mo><mi>f</mi><mo>+</mo><mfrac><mi>g</mi><mi>h</mi></mfrac><mo fence="true">)</mo></mrow><mn>2</mn></msup><mo>−</mo><mfrac><msup><mi>g</mi><mn>2</mn></msup><mrow><mn>2</mn><mi>h</mi></mrow></mfrac></mrow><annotation encoding="application/x-tex">g f+\\tfrac12 h f^2=\\tfrac12 h\\left(f+\\frac{g}{h}\\right)^2-\\frac{g^2}{2h}</annotation></semantics></math></span>',
  ],
  [
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><msup><mi>r</mi><mo>−</mo></msup><mo stretchy="false">(</mo><mi>x</mi><mo stretchy="false">)</mo><mo>=</mo><munder><mo>∑</mo><mrow><msub><mi>x</mi><mi>i</mi></msub><mo>&lt;</mo><mi>x</mi></mrow></munder><msub><mi>w</mi><mi>i</mi></msub><mo separator="true">,</mo><mspace width="1em"/><msup><mi>r</mi><mo>+</mo></msup><mo stretchy="false">(</mo><mi>x</mi><mo stretchy="false">)</mo><mo>=</mo><munder><mo>∑</mo><mrow><msub><mi>x</mi><mi>i</mi></msub><mo>≤</mo><mi>x</mi></mrow></munder><msub><mi>w</mi><mi>i</mi></msub></mrow><annotation encoding="application/x-tex">r^-(x)=\\sum_{x_i&lt;x}w_i,\\quad r^+(x)=\\sum_{x_i\\le x}w_i</annotation></semantics></math></span>',
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><msub><mi>ϵ</mi><mrow><mi mathvariant="normal">m</mi><mi mathvariant="normal">e</mi><mi mathvariant="normal">r</mi><mi mathvariant="normal">g</mi><mi mathvariant="normal">e</mi></mrow></msub><mo>≤</mo><mi>max</mi><mo>⁡</mo><mo stretchy="false">(</mo><msub><mi>ϵ</mi><mn>1</mn></msub><mo separator="true">,</mo><msub><mi>ϵ</mi><mn>2</mn></msub><mo stretchy="false">)</mo></mrow><annotation encoding="application/x-tex">\\epsilon_{\\rm merge}\\le\\max(\\epsilon_1,\\epsilon_2)</annotation></semantics></math></span>',
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><msup><mi>S</mi><mo mathvariant="normal" lspace="0em" rspace="0em">′</mo></msup><mo>=</mo><mrow><mo fence="true">{</mo><mi>g</mi><mrow><mo fence="true">(</mo><mi>Q</mi><mo separator="true">,</mo><mfrac><mrow><mi>i</mi><mi>W</mi></mrow><mi>b</mi></mfrac><mo fence="true">)</mo></mrow><mo>∣</mo><mi>i</mi><mo>=</mo><mn>0</mn><mo separator="true">,</mo><mo>…</mo><mo separator="true">,</mo><mi>b</mi><mo fence="true">}</mo></mrow></mrow><annotation encoding="application/x-tex">S&#x27;=\\left\\{g\\left(Q,\\frac{iW}{b}\\right)\\mid i=0,\\ldots,b\\right\\}</annotation></semantics></math></span>',
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><msub><mi>ϵ</mi><mrow><mi mathvariant="normal">p</mi><mi mathvariant="normal">r</mi><mi mathvariant="normal">u</mi><mi mathvariant="normal">n</mi><mi mathvariant="normal">e</mi></mrow></msub><mo>≤</mo><mi>ϵ</mi><mo>+</mo><mfrac><mn>1</mn><mi>b</mi></mfrac><mo separator="true">,</mo><mspace width="2em"/><mi mathvariant="normal">∣</mi><msup><mi>S</mi><mo mathvariant="normal" lspace="0em" rspace="0em">′</mo></msup><mi mathvariant="normal">∣</mi><mo>≤</mo><mi>b</mi><mo>+</mo><mn>1</mn></mrow><annotation encoding="application/x-tex">\\epsilon_{\\rm prune}\\le\\epsilon+\\frac1b,\\qquad |S&#x27;|\\le b+1</annotation></semantics></math></span>',
  ],
  [
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><msup><mi>d</mi><mo>∗</mo></msup><mo>=</mo><mi><munder><mo><mi>arg</mi><mo>⁡</mo><mi>max</mi><mo>⁡</mo></mo><mrow><mi>d</mi><mo>∈</mo><mo stretchy="false">{</mo><mi>L</mi><mo separator="true">,</mo><mi>R</mi><mo stretchy="false">}</mo></mrow></munder></mi><mtext> </mtext><mrow><mi mathvariant="normal">G</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">n</mi></mrow><mo stretchy="false">(</mo><mi>d</mi><mo stretchy="false">)</mo></mrow><annotation encoding="application/x-tex">d^*=\\underset{d\\in\\{L,R\\}}{\\arg\\max}\\ \\mathrm{Gain}(d)</annotation></semantics></math></span>',
  ],
  [
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><msub><mi>N</mi><mrow><mi mathvariant="normal">b</mi><mi mathvariant="normal">l</mi><mi mathvariant="normal">o</mi><mi mathvariant="normal">c</mi><mi mathvariant="normal">k</mi><mi mathvariant="normal">s</mi></mrow></msub><mo>=</mo><mrow><mo fence="true">⌈</mo><mfrac><mi>n</mi><mi>B</mi></mfrac><mo fence="true">⌉</mo></mrow><mo>=</mo><mrow><mo fence="true">⌈</mo><mfrac><mn>9</mn><mn>3</mn></mfrac><mo fence="true">⌉</mo></mrow><mo>=</mo><mn>3</mn></mrow><annotation encoding="application/x-tex">N_{\\rm blocks}=\\left\\lceil\\frac nB\\right\\rceil=\\left\\lceil\\frac93\\right\\rceil=3</annotation></semantics></math></span>',
  ],
  [
    '<span class="katex"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><semantics><mrow><msub><mover accent="true"><mi>y</mi><mo>^</mo></mover><mi>i</mi></msub><mo>=</mo><mn mathvariant="bold">1</mn><mo stretchy="false">{</mo><msub><mi>p</mi><mi>i</mi></msub><mo>≥</mo><mn>0.5</mn><mo stretchy="false">}</mo><mo separator="true">,</mo><mspace width="2em"/><mrow><mi mathvariant="normal">A</mi><mi mathvariant="normal">c</mi><mi mathvariant="normal">c</mi><mi mathvariant="normal">u</mi><mi mathvariant="normal">r</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">c</mi><mi mathvariant="normal">y</mi></mrow><mo>=</mo><mfrac><mn>1</mn><mi>n</mi></mfrac><munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></munderover><mn mathvariant="bold">1</mn><mo stretchy="false">{</mo><msub><mover accent="true"><mi>y</mi><mo>^</mo></mover><mi>i</mi></msub><mo>=</mo><msub><mi>y</mi><mi>i</mi></msub><mo stretchy="false">}</mo></mrow><annotation encoding="application/x-tex">\\hat y_i=\\mathbf 1\\{p_i\\ge0.5\\},\\qquad \\mathrm{Accuracy}=\\frac1n\\sum_{i=1}^n\\mathbf 1\\{\\hat y_i=y_i\\}</annotation></semantics></math></span>',
  ],
];
function openLesson() {
  const hash=location.hash;
  state.bridge=state.space=hash==="#phan-du";
  state.spatial=hash==="#phan-loai-3d";
  state.classify=state.spatial || hash==="#phan-loai";
  state.step=selected;
  fresh=true;
  render();
}
if (idx===1) {
  window.addEventListener("hashchange",openLesson);
  openLesson();
} else render();
