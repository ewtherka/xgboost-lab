"use strict";

// (2) Chấm lại hai mô hình đã học ở (1), giữ nguyên mọi điểm lá.
function objectiveModels(gamma, lambda) {
  let penalty = 0;
  return rounds.map(({tree, z}) => {
    const weights = tree.children.map(node => node.leaf);
    const norm2 = sum(weights.map(w => w * w));
    const omega = gamma * weights.length + lambda * norm2 / 2;
    penalty += omega;
    const losses = homes.map((r, i) => loss(z[i], r.y));
    const error = sum(losses);
    return {z, losses, weights, norm2, omega, error, penalty, total: error + penalty};
  });
}

function objMath(parts, ...values) {
  return katex.renderToString(String.raw(parts, ...values), {output:"mathml"});
}
const objNum = (n, d=3) => fmt(n,d).replace(",", "{,}");
const objFactor = w => w < 0 ? `(${objNum(w,4)})` : objNum(w,4);

function objectiveLoss(models) {
  const {y} = chosen(), i = selected + 1;
  return models.map(({z, losses}, k) => {
    const point = z[selected];
    const relation = point === Number(point.toFixed(4)) ? "=" : "\\approx";
    return `<div class="objWork">
      <div class="objGiven"><strong>${k ? "f₁ + f₂" : "f₁"}</strong><span class="objKnown">Đã có</span>
        ${objMath`y_${i}=${y}`}
        ${objMath`\hat y_${i}${relation}${objNum(point,4)}`}
      </div>
      <div class="objCalc">
        ${objMath`\ell_${i}${relation}\ln(1+e^{${objNum(point,4)}})-${y}\cdot${objFactor(point)}`}
        <strong>≈ ${fmt(losses[selected])}</strong>
      </div>
    </div>`;
  }).join("");
}

function objectiveRooms(models) {
  return `<table class="objRooms" aria-label="Lỗi dự đoán theo phòng">
    <thead><tr><th scope="col">Phòng</th>
      <th scope="col">${objMath`\ell_i(f_1)`}</th><th scope="col">${objMath`\ell_i(f_1+f_2)`}</th></tr>
    </thead>
    <tbody>${homes.map(({id}, i) => `
      <tr><th scope="row"><button data-pick="${i}" aria-label="Xem phép tính phòng ${id}">${id}</button></th>
      ${models.map(({losses})=>`<td class="objValue"><span>${fmt(losses[i])}</span></td>`).join("")}</tr>`).join("")}
    </tbody>
    <tfoot><tr><th scope="row"><i class="sumRule" aria-hidden="true"></i>
      <button type="button" id="sumLoss" aria-label="Tính tổng lỗi 9 phòng" title="Tính tổng lỗi 9 phòng">${objMath`\sum_i\ell_i`}</button></th>
      ${models.map(({error})=>`<td class="objValue"><span>${fmt(error)}</span></td>`).join("")}
    </tr></tfoot>
  </table>`;
}

function objectiveTrees(models) {
  return `<div class="objTrees">
    <table aria-label="Điểm lá và số hạng phạt từng cây">
      <thead><tr><th scope="col">Cây</th><th scope="col">Lá trái</th><th scope="col">Lá phải</th><th scope="col">${objMath`\Omega(f_k)`}</th></tr></thead>
      <tbody>${models.map(({weights},k)=>`<tr><th scope="row">f${k ? "₂" : "₁"}</th>
        ${weights.map(w=>`<td>${fmt(w,4)}</td>`).join("")}<td class="objValue" id="treeFee${k}"></td></tr>`).join("")}</tbody>
    </table>
    <div class="objSettings">
      ${range("gamma","γ · Phạt mỗi lá",0,1,.01,0)}
      ${range("lambda","λ · Phạt độ lớn điểm lá",0,1.25,.01,.25)}
    </div>
    <div class="objSums">
      <h2>Tổng phạt theo mô hình</h2>
      <div><strong>f₁</strong><span id="feeOne"></span></div>
      <div><strong>f₁ + f₂</strong><span id="feeBoth"></span></div>
    </div>
  </div>`;
}

function objectiveBars(models) {
  return `<section class="objCompare" aria-label="Giá trị hàm mục tiêu">
    <div class="objRow objHead">
      <button id="objReset" type="button" title="Đặt lại thí nghiệm">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4v6h6M4 10a8 8 0 1 1 1 7"/></svg> Reset
      </button>
      <div class="objAxis">${[0,2,4,6,8,10].map(n=>`<span>${n}</span>`).join("")}</div>
      <span class="objLoss">Tổng lỗi</span><span>+</span><span class="objPenalty">Tổng phạt</span><span>=</span>${objMath`\mathcal L(\phi)`}
    </div>
    ${models.map((_,k)=>`<div class="objRow">
      <strong>${k ? "f₁ + f₂" : "f₁"}</strong>
      <div class="objTrack" aria-hidden="true"><i></i><i></i><i></i></div>
      <span class="objLoss" id="barLoss${k}"></span><span>+</span>
      <span class="objPenalty" id="barFee${k}"></span><span>≈</span><strong class="objTotal" id="total${k}"></strong>
    </div>`).join("")}
  </section>`;
}

function objectiveBoard(models) {
  return `${objectiveBars(models)}
  <div class="objBoard">
    <div class="objFormula" role="tablist" aria-label="Thành phần hàm mục tiêu">
      ${objMath`\mathcal L(\phi)=`}
      <button id="lossTab" role="tab" aria-label="Tổng lỗi" aria-selected="true">
        ${objMath`\displaystyle\sum_{i=1}^{n}\ell(y_i,\hat y_i)`}</button>
      <span>+</span>
      <button id="costTab" role="tab" aria-label="Tổng phạt" aria-selected="false" tabindex="-1">
        ${objMath`\displaystyle\sum_{k=1}^{K}\Omega(f_k)`}</button>
    </div>
    <section id="lossPanel" role="tabpanel" aria-labelledby="lossTab">
      <div class="objExample">
        <div class="objDefinition">${objMath`\ell(y_i,\hat y_i)=\ln(1+e^{\hat y_i})-y_i\hat y_i`}</div>
        <div class="objDetails" id="roomDetails" aria-live="polite"></div>
      </div>
      ${objectiveRooms(models)}
    </section>
    <section id="costPanel" role="tabpanel" aria-labelledby="costTab" hidden>
      <div class="objExample">
        <div class="objDefinition">
          ${objMath`\Omega(f_k)=`}
          <span class="objTerm"><math><mi class="gamma">γ</mi></math>${objMath`T_k`}</span>+
          <span class="objTerm"><math displaystyle="true"><mfrac><mi class="lambda">λ</mi><mn>2</mn></mfrac></math>${objMath`\sum_{j=1}^{T_k}w_{kj}^2`}</span>
        </div>
        <div class="objDetails">
          ${models.map(({weights},k)=>`<div class="objWork">
            <div class="objGiven"><strong>f${k ? "₂" : "₁"}</strong><span class="objKnown">Đã có</span>
              ${objMath`T_${k+1}=${weights.length}`}
              ${objMath`w_${k+1}\approx(${weights.map(w=>objNum(w,4)).join(";\\,")})`}
            </div>
            <div class="objCalc">
              ${objMath`\Omega(f_${k+1})\approx`}
              <span class="objTerm"><math><mn class="gamma" id="gamma${k}"></mn></math>${objMath`\cdot${weights.length}`}</span>+
              <span class="objTerm"><math displaystyle="true"><mfrac><mn class="lambda" id="lambda${k}"></mn><mn>2</mn></mfrac></math>${objMath`(${weights.map(w=>objFactor(w)+"^2").join("+")})`}</span>
              <strong id="cost${k}"></strong>
            </div>
          </div>`).join("")}
        </div>
      </div>
      ${objectiveTrees(models)}
    </section>
  </div>`;
}

// Các mốc trên cả hai thanh đều đo từ 0 đến 10. Mỗi phần có độ dài
// đúng bằng đóng góp của nó, kể cả khi người xem mở phần phạt trước.
function updateObjectiveBars(models,gamma) {
  const done = Boolean(state.summed && state.seenCost);
  const digits = Math.abs(models[0].total - models[1].total) < .001 ? 4 : 3;
  const best = Math.min(...models.map(m=>m.total));
  let leaves = 0;
  const tracks = $("visual").querySelectorAll(".objTrack");
  models.forEach(({weights,losses,error,penalty,total},k)=>{
    leaves += weights.length;
    const start = state.summed ? error : sum([...state.visited].map(i=>losses[i]));
    const cuts = [0,start,start+(state.seenCost ? gamma*leaves : 0),start+(state.seenCost ? penalty : 0)];
    [...tracks[k].children].forEach((part,i)=>{
      part.style.clipPath = `inset(0 ${100-10*cuts[i+1]}% 0 ${10*cuts[i]}%)`;
    });
    $("barLoss"+k).textContent = state.summed || state.visited.size ? fmt(start) : "—";
    $("barFee"+k).textContent = state.seenCost ? fmt(penalty) : "—";
    $("total"+k).textContent = done ? fmt(total,digits) : "—";
    $("total"+k).classList.toggle("best",done && total===best);
  });
}

function updateObjectiveCosts(models,gamma,lambda) {
  models.forEach(({omega},k)=>{
    $("gamma"+k).textContent = fmt(gamma);
    $("lambda"+k).textContent = fmt(lambda);
    $("cost"+k).textContent = "≈ "+fmt(omega);
    $("treeFee"+k).textContent = fmt(omega);
  });
  $("gammaout").textContent = fmt(gamma);
  $("lambdaout").textContent = fmt(lambda);
  $("feeOne").innerHTML = objMath`\Omega(f_1)\approx${objNum(models[0].omega)}`;
  $("feeBoth").innerHTML = objMath`\Omega(f_1)+\Omega(f_2)\approx${objNum(models[1].penalty)}`;
}

function objectiveTab(cost) {
  for (const key of ["loss","cost"]) {
    const active = (key==="cost")===cost;
    $(key+"Tab").setAttribute("aria-selected",active);
    $(key+"Tab").tabIndex = active ? 0 : -1;
    $(key+"Panel").hidden = !active;
  }
  // Khi chuyển tab nhanh, kết thúc nhịp cộng để không che giá trị đã có.
  $("visual").getAnimations({subtree:true}).filter(a=>a.id==="sum").forEach(a=>a.cancel());
  $("visual").classList.toggle("onCost",cost);
  if (cost && !state.seenCost) {
    state.seenCost = true;
    renderObjective();
  }
}

function bindObjective() {
  const visual = $("visual");
  visual.classList.remove("onCost");
  $("objReset").onclick = ()=>{
    $("reset").click();
    $("objReset").focus({preventScroll:true});
  };
  for (const tab of [$("lossTab"),$("costTab")]) {
    tab.onclick = ()=>objectiveTab(tab.id==="costTab");
    tab.onkeydown = e=>{
      const target = {ArrowLeft:tab!==$("costTab"),ArrowRight:tab!==$("costTab"),Home:false,End:true}[e.key];
      if (target===undefined) return;
      e.preventDefault();
      objectiveTab(target);
      $(target ? "costTab" : "lossTab").focus();
    };
  }
  // Chỉ thao tác trên dòng mới cộng lỗi, kể cả khi phòng đó đã được chọn sẵn.
  for (const button of visual.querySelectorAll(".objRooms [data-pick]")) {
    button.onclick = ()=>{
      state.visited.add(Number(button.dataset.pick));
      if (state.visited.size === homes.length) state.summed = true;
    };
  }
  $("sumLoss").onclick = ()=>{
    const pending = visual.querySelectorAll(".objRooms tbody tr:not(.known)");
    const parts = [...visual.querySelectorAll(".objTrack i")];
    const before = parts.map(part=>part.style.clipPath);
    state.visited = new Set(homes.keys());
    state.summed = true;
    renderObjective();
    // Có thể bấm lại để trình diễn phép cộng mà không mất phòng đang chọn.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animate = (el,frames,delay,duration)=>{
      el.getAnimations().filter(a=>a.id==="sum").forEach(a=>a.cancel());
      el.animate(frames,{id:"sum",delay,duration,fill:"backwards",easing:"cubic-bezier(.2,.75,.25,1)"});
    };
    const show = (el,delay,duration=300,from={opacity:0,transform:"translateY(.35em)"})=>{
      animate(el,[from,{opacity:1,transform:"none"}],delay,duration);
    };
    pending.forEach((row,i)=>{
      row.querySelectorAll(".objValue span").forEach(el=>show(el,75*i,260));
    });
    const delay = pending.length*75;
    show(visual.querySelector(".sumRule"),delay,300,{transform:"scaleX(0)"});
    visual.querySelectorAll("tfoot .objValue span").forEach(el=>show(el,delay+180));
    visual.querySelectorAll(".objRow:not(.objHead) .objLoss").forEach(el=>show(el,delay+260));
    if (state.seenCost) visual.querySelectorAll(".objTotal").forEach(el=>show(el,delay+320));
    // Nối tiếp phần đã cộng, kể cả khi người xem đã mở tab phạt.
    parts.forEach((part,i)=>{
      part.getAnimations().filter(a=>a.transitionProperty==="clip-path").forEach(a=>a.cancel());
      animate(part,[{clipPath:before[i]},{clipPath:part.style.clipPath}],delay+220,480);
    });
  };
  visual.oninput = ({target})=>{
    state[target.id] = Number(target.value);
    renderObjective();
  };
}

function renderObjective() {
  const gamma = V("gamma",0), lambda = V("lambda",.25);
  const models = objectiveModels(gamma,lambda);
  if (fresh) {
    base("", "", objectiveBoard(models), "", `
      <p>Bấm một dòng để xem phép tính và cộng lỗi của phòng đó vào hai thanh. Mỗi phòng chỉ được cộng một lần. Nhãn thật là yᵢ. Điểm dự đoán ŷᵢ là tổng điểm lá của các cây, cũng là zᵢ trong bài 01.</p>
      <p>Bấm ∑ ℓᵢ dưới bảng để cộng lỗi của cả 9 phòng. Khi thêm cây thứ hai, ta tính lại lỗi từ tổng điểm của cả hai cây.</p>
      <p>Chọn ∑ Ω(fₖ) trong công thức để xem số hạng phạt. Tₖ là số lá của cây thứ k và wₖⱼ là điểm của lá thứ j. Mỗi lá chỉ được tính một lần.</p>
      <p>Hai thanh trượt chỉ thay đổi cách tính phạt. Điểm lá vẫn giữ nguyên như khi huấn luyện với γ = 0 và λ = 0,25. Các tổng dùng số liệu trước khi làm tròn. Giá trị hàm mục tiêu càng nhỏ càng tốt.</p>`);
    bindObjective();
    state.visited = new Set();
  }
  linkRoom();
  if (state.room !== selected) {
    state.room = selected;
    $("roomDetails").innerHTML = objectiveLoss(models);
  }
  $("visual").querySelectorAll(".objRooms tbody tr").forEach((row,i)=>{
    row.classList.toggle("active",i===selected && state.visited.has(i));
    row.querySelector("button").setAttribute("aria-pressed",i===selected && state.visited.has(i));
    row.classList.toggle("known",state.visited.has(i));
  });
  $("visual").classList.toggle("summed",!!state.summed);
  updateObjectiveCosts(models,gamma,lambda);
  updateObjectiveBars(models,gamma);
}
