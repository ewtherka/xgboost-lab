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
const objStages = [
  ["Lỗi của phòng A", "Cộng lỗi 9 phòng"],
  ["Tổng lỗi của 9 phòng", "Tính số hạng phạt"],
  ["Số hạng phạt của từng cây", "Cộng vào hàm mục tiêu"],
  ["So sánh hai mô hình", "Làm lại"]
];

function objectiveLoss(models) {
  const y = homes[0].y;
  return `<section class="objExample">
    <div class="objDefinition">
      <h2>Lỗi logistic</h2>
      ${objMath`\ell(y_i,\hat y_i)=\ln(1+e^{\hat y_i})-y_i\hat y_i`}
    </div>
    ${models.map(({z, losses}, k) => `
      <div class="objWork">
        <div class="objGiven"><strong>${k ? "f₁ + f₂" : "f₁"}</strong>
          ${objMath`y_1=${y}`}
          ${objMath`\hat y_1${k ? "\\approx" : "="}${objNum(z[0],4)}`}
          ${objMath`p_1\approx${objNum(100*sigmoid(z[0]),2)}\%`}
        </div>
        <div class="objCalc">
          ${objMath`\ell_1${k ? "\\approx" : "="}\ln(1+e^{${objNum(z[0],4)}})-${y}\cdot${objFactor(z[0])}`}
          <strong>≈ ${fmt(losses[0])}</strong>
        </div>
      </div>`).join("")}
  </section>`;
}

function objectiveRooms(models) {
  return `<table class="objRooms" aria-label="Điểm dự đoán và lỗi của mỗi phòng">
    <thead><tr><th rowspan="2" scope="col">Phòng</th><th rowspan="2" scope="col">${objMath`y_i`}</th>
      <th colspan="2" scope="colgroup">f₁</th><th colspan="2" scope="colgroup">f₁ + f₂</th></tr>
      <tr>${models.map(()=>`<th scope="col">${objMath`\hat y_i`}</th><th scope="col">${objMath`\ell_i`}</th>`).join("")}</tr>
    </thead>
    <tbody>${homes.map(({id,y}, i) => `
      <tr style="--i:${i}"><th scope="row">${id}</th><td>${y}</td>
      ${models.map(({z,losses})=>`<td>${fmt(z[i],4)}</td><td class="objValue"><span>${fmt(losses[i])}</span></td>`).join("")}</tr>`).join("")}
    </tbody>
    <tfoot><tr style="--i:${homes.length}"><th colspan="2" scope="row">Tổng lỗi</th>
      ${models.map(({error})=>`<td colspan="2" class="objValue"><span>${fmt(error)}</span></td>`).join("")}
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
      ${range("lambda","λ · Phạt điểm lá",0,1.25,.01,.25)}
    </div>
    <div class="objSums">
      <h2>Tổng phạt theo mô hình</h2>
      <div><strong>f₁</strong><span id="feeOne"></span></div>
      <div><strong>f₁ + f₂</strong><span id="feeBoth"></span></div>
    </div>
  </div>`;
}

function objectiveBars(models) {
  // Hai thanh dùng chung thang đo, kể cả khi thay đổi γ, λ.
  const limit = 10;
  return `<section class="objCompare" aria-label="Giá trị hàm mục tiêu">
    <div class="objRow objHead"><span>Mô hình</span>
      <div class="objAxis">${[0,2,4,6,8,10].map(n=>`<span>${n}</span>`).join("")}</div>
      <span class="objLoss">Tổng lỗi</span><span>+</span><span class="objPenalty">Tổng phạt</span><span>=</span>${objMath`\mathcal L(\phi)`}
    </div>
    ${models.map(({error},k)=>`<div class="objRow">
      <strong>${k ? "f₁ + f₂" : "f₁"}</strong>
      <div class="objTrack" aria-hidden="true"><i style="width:${100*error/limit}%"></i><i id="fill${k}" style="width:${100/limit}%"></i></div>
      <span class="objLoss">${fmt(error)}</span><span>+</span>
      <span class="objPenalty" id="barFee${k}"></span><span>≈</span><strong class="objTotal" id="total${k}"></strong>
    </div>`).join("")}
  </section>`;
}

function objectiveBoard(models) {
  return `<div class="objNav">
    <h1 id="objTitle" aria-live="polite"></h1>
    <span id="objProgress"></span>
    <button id="objBack" aria-label="Bước trước">←</button>
    <button id="objNext" class="primary"></button>
  </div>
  <div class="objStage"><div class="objBoard">
    <div class="objLeft">
      <div class="objFormula">
        ${objMath`\mathcal L(\phi)=`}
        <span class="objLoss">${objMath`\displaystyle\sum_{i=1}^{n}\ell(y_i,\hat y_i)`}</span>
        <span>+</span>
        <span class="objPenalty">${objMath`\displaystyle\sum_{k=1}^{K}\Omega(f_k)`}</span>
      </div>
      ${objectiveLoss(models)}
      <section class="objExample objCost">
        <div class="objDefinition"><h2>Phạt mỗi cây</h2>
          ${objMath`\Omega(f_k)=\gamma T_k+\dfrac{\lambda}{2}\sum_{j=1}^{T_k}w_{kj}^2`}</div>
        ${models.map(({weights},k)=>`<div class="objWork">
          <div class="objGiven"><strong>f${k ? "₂" : "₁"}</strong>
            ${objMath`T_${k+1}=${weights.length}`}
            ${objMath`w_${k+1}\approx(${weights.map(w=>objNum(w,4)).join(";\\,")})`}
          </div><div class="objCalc" id="cost${k}"></div>
        </div>`).join("")}
      </section>
    </div>
    ${objectiveRooms(models)}${objectiveTrees(models)}
  </div>
  ${objectiveBars(models)}</div>`;
}

function updateObjectiveCosts(models, gamma, lambda, done) {
  const digits = Math.abs(models[0].total - models[1].total) < .001 ? 4 : 3;
  const best = Math.min(...models.map(m=>m.total));
  models.forEach(({weights,omega,penalty,total},k)=>{
    const squares = weights.map(w=>`${objFactor(w)}^2`).join("+");
    $("cost"+k).innerHTML = objMath`\Omega(f_${k+1})\approx ${objNum(gamma)}\cdot${weights.length}+\dfrac{${objNum(lambda)}}{2}(${squares})`
      + `<strong>≈ ${fmt(omega)}</strong>`;
    $("treeFee"+k).textContent = fmt(omega);
    $("fill"+k).style.setProperty("--amount",penalty);
    $("barFee"+k).textContent = done ? fmt(penalty) : "—";
    $("total"+k).textContent = done ? fmt(total,digits) : "—";
    $("total"+k).classList.toggle("best",done && total===best);
  });
  $("feeOne").innerHTML = objMath`\Omega(f_1)\approx${objNum(models[0].omega)}`;
  $("feeBoth").innerHTML = objMath`${objNum(models[0].omega)}+${objNum(models[1].omega)}\approx${objNum(models[1].penalty)}`;
}

function renderObjective() {
  const step = V("step",0), gamma = V("gamma",0), lambda = V("lambda",.25);
  const models = objectiveModels(gamma,lambda);
  if (fresh) {
    base("", "", objectiveBoard(models), "", `
      <p>Phòng A có nhãn thật y₁ = 1. Điểm dự đoán ŷᵢ là tổng điểm lá của các cây, cũng là zᵢ trong bài 01. Hàm sigmoid đổi điểm này thành xác suất thuê pᵢ. Công thức lỗi logistic dùng trực tiếp điểm ŷᵢ.</p>
      <p>Với mỗi mô hình, cộng lỗi của n = 9 phòng. Khi thêm cây thứ hai, ta tính lại lỗi từ tổng điểm của cả hai cây.</p>
      <p>Với mỗi cây, Tₖ là số lá và wₖⱼ là điểm của lá thứ j. Mỗi lá chỉ được tính một lần. Cộng số hạng phạt của K cây để có tổng phạt của mô hình.</p>
      <p>Hai thanh trượt chỉ thay đổi cách tính phạt. Điểm lá vẫn giữ nguyên như khi huấn luyện với γ = 0 và λ = 0,25. Các tổng dùng số liệu trước khi làm tròn. Giá trị hàm mục tiêu càng nhỏ càng tốt.</p>`);
    $("body").querySelector(":scope > h1").remove();
    // Các thanh trượt thuộc bảng kết quả nên được gắn sau khi base tạo #visual.
    $("visual").oninput = ({target}) => {
      state[target.id] = Number(target.value);
      renderObjective();
    };
    $("objBack").onclick = () => { state.step = Math.max(0, V("step",0)-1); renderObjective(); };
    $("objNext").onclick = () => {
      if (state.step === objStages.length-1) {
        state.gamma = $("gamma").value = 0;
        state.lambda = $("lambda").value = .25;
        state.step = 0;
      } else state.step = V("step",0)+1;
      renderObjective();
    };
  }
  linkRoom();
  const board = $("visual");
  if (board.dataset.step !== String(step)) {
    board.classList.toggle("fillLoss",step===1 && board.dataset.step==="0");
    board.dataset.step = step;
    board.classList.toggle("hasCost",step>=2);
    $("objTitle").textContent = objStages[step][0];
    $("objProgress").textContent = `${step+1} / ${objStages.length}`;
    if (!step && document.activeElement === $("objBack")) $("objNext").focus({preventScroll:true});
    $("objBack").disabled = !step;
    $("objNext").textContent = objStages[step][1] + (step===3 ? " ↺" : " →");
  }
  $("gammaout").textContent = fmt(gamma);
  $("lambdaout").textContent = fmt(lambda);
  updateObjectiveCosts(models,gamma,lambda,step===3);
}
