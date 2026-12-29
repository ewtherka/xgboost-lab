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
    return {z, losses, weights, omega, penalty};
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
      <div class="objGiven"><strong>${k ? "f₁ + f₂" : "f₁"}</strong>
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

function objIcon(path) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
}

function objectiveRooms(models) {
  return `<div class="objLedger">
    <div class="objLedgerTitle"><h2>Lỗi từng phòng</h2><span id="ledgerHint">Bấm vào dòng để cộng</span></div>
    <table class="objRooms" aria-label="Nhãn thật và lỗi dự đoán theo phòng">
      <thead><tr><th scope="col">Phòng</th><th scope="col">${objMath`y_i`}</th>
        <th scope="col">${objMath`\ell_i(f_1)`}</th><th scope="col">${objMath`\ell_i(f_1+f_2)`}</th></tr></thead>
      <tbody>${homes.map(({id,y},i)=>`
        <tr><th scope="row"><button type="button" data-add="${i}">
          <span class="objMark">${objIcon("M5 12h14M12 5v14")}${objIcon("m4 12 5 5L20 6")}</span>${id}
        </button></th><td>${y}</td>
        ${models.map(({losses})=>`<td>${fmt(losses[i])}</td>`).join("")}</tr>`).join("")}
      </tbody>
      <tfoot><tr><th colspan="2" scope="row">
        <button type="button" id="sumLoss" aria-label="Cộng lỗi cả 9 phòng">${objMath`\sum`} Cộng cả 9</button></th>
        <td id="sumOne"></td><td id="sumBoth"></td>
      </tr></tfoot>
    </table>
  </div>`;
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
    <div class="objToolbar">
      <h2>Hàm mục tiêu</h2>
      <span class="objCount" id="objCount"></span>
      <button id="objReset" type="button" title="Đặt lại các phòng và hệ số phạt">
        ${objIcon("M3 4v6h6M3.5 10a8.5 8.5 0 1 1 1.8 8")} Đặt lại
      </button>
    </div>
    <div class="objRow objHead">
      <span>Mô hình</span>
      <div class="objAxis" aria-hidden="true">${[0,2,4,6,8,10].map(n=>`<span>${n}</span>`).join("")}</div>
      <span class="objLoss">Tổng lỗi</span><span></span><span class="objPenalty">Tổng phạt</span><span></span><span id="objLabel"></span>
    </div>
    ${models.map((_,k)=>`<div class="objRow">
      <strong>${k ? "f₁ + f₂" : "f₁"}</strong>
      <div class="objTrack" aria-hidden="true"><i></i><i></i></div>
      <span class="objLoss" id="barLoss${k}"></span><span>+</span>
      <span class="objPenalty" id="barFee${k}"></span><span>≈</span><strong class="objTotal" id="total${k}"></strong>
    </div>`).join("")}
    <span class="objSr" role="status" id="objStatus"></span>
  </section>`;
}

function objectiveBoard(models) {
  return `${objectiveBars(models)}
  <div class="objBoard">
    <div class="objFormula" role="tablist" aria-label="Thành phần hàm mục tiêu">
      ${objMath`\mathcal L(\phi)=`}
      <button id="lossTab" role="tab" aria-label="Tổng lỗi" aria-selected="true">
        ${objMath`\displaystyle\sum_{i=1}^{n}\ell(y_i,\hat y_i)`}<span>Tổng lỗi</span></button>
      <span>+</span>
      <button id="costTab" role="tab" aria-label="Tổng phạt" aria-selected="false" tabindex="-1">
        ${objMath`\displaystyle\sum_{k=1}^{K}\Omega(f_k)`}<span>Tổng phạt</span></button>
    </div>
    <section id="lossPanel" role="tabpanel" aria-labelledby="lossTab">
      <div class="objExample">
        <div class="objDefinition"><strong id="roomName"></strong>${objMath`\ell(y_i,\hat y_i)=\ln(1+e^{\hat y_i})-y_i\hat y_i`}</div>
        <div class="objDetails" id="roomDetails" aria-live="polite"></div>
      </div>
      ${objectiveRooms(models)}
    </section>
    <section id="costPanel" role="tabpanel" aria-labelledby="costTab" hidden>
      <div class="objExample">
        <div class="objDefinition">
          ${objMath`\Omega(f_k)=`}
          <span class="gamma">${objMath`\gamma T_k`}</span>+
          <span class="lambda">${objMath`\dfrac{\lambda}{2}\sum_{j=1}^{T_k}w_{kj}^2`}</span>
        </div>
        <div class="objDetails">
          ${models.map(({weights},k)=>`<div class="objWork">
            <div class="objGiven"><strong>f${k ? "₂" : "₁"}</strong>
              ${objMath`T_${k+1}=${weights.length}`}
              ${objMath`w_${k+1}\approx(${weights.map(w=>objNum(w,4)).join(";\\,")})`}
            </div>
            <div class="objCalc">
              ${objMath`\Omega(f_${k+1})\approx`}
              <span class="gamma" id="gamma${k}"></span>+
              <span class="lambda"><span id="lambda${k}"></span>${objMath`(${weights.map(w=>objFactor(w)+"^2").join("+")})`}</span>
              <strong id="cost${k}"></strong>
            </div>
          </div>`).join("")}
        </div>
      </div>
      ${objectiveTrees(models)}
    </section>
  </div>`;
}

// Giữ cùng thang đo cho cả hai mô hình trong suốt quá trình cộng.
function updateObjectiveBars(models) {
  const n = state.included.size;
  const done = n === homes.length;
  const scale = 10;
  const errors = models.map(m=>sum(m.losses.map((v,i)=>state.included.has(i) ? v : 0)));
  const totals = models.map((m,k)=>errors[k]+m.penalty);
  const digits = Math.abs(totals[0]-totals[1]) < .001 ? 4 : 3;
  const tracks = $("visual").querySelectorAll(".objTrack");
  models.forEach(({penalty},k)=>{
    const start = errors[k]/scale;
    const [lossBar, costBar] = tracks[k].children;
    lossBar.style.transform = `scaleX(${start})`;
    costBar.style.transform = `translateX(${100*start}%) scaleX(${penalty/scale})`;
    $("barLoss"+k).textContent = fmt(errors[k]);
    $(k ? "sumBoth" : "sumOne").textContent = fmt(errors[k]);
    $("barFee"+k).textContent = fmt(penalty);
    $("total"+k).textContent = fmt(totals[k],digits);
    $("total"+k).classList.toggle("best",done && totals[k]<totals[1-k]);
  });
  $("objLabel").textContent = done ? "Kết quả" : "Tạm tính";
  $("objCount").textContent = `Đã cộng ${n}/${homes.length} phòng`;
  $("objStatus").textContent = `${$("objCount").textContent}. Một cây ${$("total0").textContent}. Hai cây ${$("total1").textContent}.`;
  $("ledgerHint").textContent = done ? "Bấm để xem lại phép tính" : "Bấm vào dòng để cộng";
  $("sumLoss").disabled = done;
  $("sumLoss").setAttribute("aria-label", done ? "Tổng lỗi 9 phòng" : "Cộng lỗi cả 9 phòng");
  $("sumLoss").lastChild.textContent = done ? " Tổng lỗi" : " Cộng cả 9";
}

function updateObjectiveCosts(models,gamma,lambda) {
  models.forEach(({weights,omega},k)=>{
    $("gamma"+k).innerHTML = objMath`${objNum(gamma)}\cdot${weights.length}`;
    $("lambda"+k).innerHTML = objMath`\dfrac{${objNum(lambda)}}{2}`;
    $("cost"+k).textContent = "≈ "+fmt(omega);
    $("treeFee"+k).textContent = fmt(omega);
  });
  $("gammaout").textContent = fmt(gamma);
  $("lambdaout").textContent = fmt(lambda);
  $("feeOne").innerHTML = objMath`\Omega(f_1)\approx${objNum(models[0].omega)}`;
  $("feeBoth").innerHTML = objMath`${objNum(models[0].omega)}+${objNum(models[1].omega)}\approx${objNum(models[1].penalty)}`;
}

function objectiveTab(cost) {
  for (const key of ["loss","cost"]) {
    const active = (key==="cost")===cost;
    $(key+"Tab").setAttribute("aria-selected",active);
    $(key+"Tab").tabIndex = active ? 0 : -1;
    $(key+"Panel").hidden = !active;
  }
  $("visual").classList.toggle("onCost",cost);
}

function bindObjective() {
  const visual = $("visual");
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
  // Có thể xem lại một phòng mà không cộng lỗi lần thứ hai.
  for (const button of visual.querySelectorAll("[data-add]")) {
    button.onclick = ()=>{
      selected = Number(button.dataset.add);
      state.included.add(selected);
      renderObjective();
    };
  }
  $("sumLoss").onclick = ()=>{
    const remaining = visual.querySelectorAll(".objRooms tr:not(.known) .objMark");
    state.included = new Set(homes.keys());
    renderObjective();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      remaining.forEach((mark,i)=>mark.animate(
        [{opacity:0,transform:"scale(.65)"},{opacity:1,transform:"scale(1)"}],
        {duration:180,delay:i*38,fill:"backwards",easing:"ease-out"}
      ));
    }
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
      <p>Bấm một dòng để xem phép tính và cộng lỗi của phòng đó vào cả hai thanh. Mỗi phòng chỉ được cộng một lần. Nhãn thật là yᵢ. Điểm dự đoán ŷᵢ là tổng điểm lá của các cây, cũng là zᵢ trong bài 01.</p>
      <p>Bấm “Cộng cả 9” để thêm các phòng còn lại. Mỗi thanh bắt đầu với phần phạt của mô hình. Khi thêm cây thứ hai, ta tính lại lỗi từ tổng điểm của cả hai cây.</p>
      <p>Chọn ∑ Ω(fₖ) trong công thức để xem số hạng phạt. Tₖ là số lá của cây thứ k và wₖⱼ là điểm của lá thứ j. Mỗi lá chỉ được tính một lần.</p>
      <p>Hai thanh trượt chỉ thay đổi cách tính phạt. Điểm lá vẫn giữ nguyên như khi huấn luyện với γ = 0 và λ = 0,25. Các tổng dùng số liệu trước khi làm tròn. Giá trị hàm mục tiêu càng nhỏ càng tốt.</p>`);
    state.included = new Set();
    bindObjective();
  }
  linkRoom();
  if (state.room !== selected) {
    state.room = selected;
    $("roomName").textContent = "Phòng "+chosen().id;
    $("roomDetails").innerHTML = objectiveLoss(models);
  }
  $("visual").querySelectorAll(".objRooms tbody tr").forEach((row,i)=>{
    const added = state.included.has(i);
    row.classList.toggle("active",i===selected);
    row.classList.toggle("known",added);
    const button = row.querySelector("button");
    button.setAttribute("aria-pressed",i===selected);
    button.setAttribute("aria-label",`${added ? "Xem lại" : "Cộng lỗi"} phòng ${homes[i].id}`);
  });
  if (state.lastGamma !== gamma || state.lastLambda !== lambda) {
    updateObjectiveCosts(models,gamma,lambda);
    state.lastGamma = gamma;
    state.lastLambda = lambda;
  }
  updateObjectiveBars(models);
}
