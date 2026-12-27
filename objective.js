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

function objectiveBars(models, count) {
  // Giữ thang 0–10 cho cả hai mô hình trên toàn khoảng của hai thanh trượt.
  const limit = 10;
  const best = Math.min(...models.map(m => m.total));
  const digits = Math.abs(models[0].total - models[1].total) < .001 ? 4 : 3;
  return `<div class="objCompare">
    <div class="objRow objHead">
      <span>Mô hình</span><span class="objLoss">∑ᵢ ℓᵢ</span><b>+</b>
      <span class="objPenalty">∑ₖ Ω(fₖ)</span><b>=</b><span>ℒ(ϕ)</span>
    </div>
    ${models.map(({error, penalty, total}, k) => `
      <div class="objRow">
        <button type="button" data-count="${k+1}" aria-pressed="${count === k+1}" aria-label="Xem phép tính với ${k+1} cây">${k ? "f₁ + f₂" : "f₁"}</button>
        <span class="objLoss">${fmt(error)}</span><b>+</b>
        <span class="objPenalty">${fmt(penalty)}</span><b>=</b>
        <strong class="objTotal ${total === best ? "best" : ""}">${fmt(total, digits)}</strong>
        <div class="objTrack" aria-hidden="true"><i style="width:${100 * error / limit}%"></i><i style="width:${100 * penalty / limit}%"></i></div>
      </div>`).join("")}
    <div class="objScale" aria-hidden="true">${[0,2,4,6,8,10].map(n=>`<span>${n}</span>`).join("")}</div>
  </div>`;
}


// Kết xuất LaTeX thành MathML tại chỗ, giữ dấu phẩy thập phân tiếng Việt.
function objMath(parts, ...values) {
  const tex = String.raw(parts, ...values);
  return katex.renderToString(tex, {output:"mathml"});
}
const objNum = (n, d=3) => fmt(n,d).replace(",", "{,}");
const objFactor = w => w < 0 ? `(${objNum(w,4)})` : objNum(w,4);

function objectiveRooms() {
  return `<strong>Chọn phòng</strong><div class="objRooms">${homes.map(({id},i) =>
    `<button data-pick="${i}" aria-label="Chọn phòng ${id}" aria-pressed="${i === selected}">${id}</button>`
  ).join("")}</div>`;
}

function objectiveLoss({z, losses, error}) {
  const r = chosen(), i = selected + 1, prediction = z[selected];
  const partial = sum(losses.slice(0, i));
  return `<section class="objLoss">
    <h2>Lỗi dự đoán <span>Phòng ${r.id} · i = ${i}</span></h2>
    <div class="objInputs">
      ${objMath`y_{${i}} = ${r.y}`}
      ${objMath`\hat y_{${i}} \approx ${objNum(prediction,4)}`}
      ${objMath`p_{${i}} \approx ${objNum(100*sigmoid(prediction),2)}\%`}
    </div>
    <div class="objSteps">
      ${objMath`\ell_{${i}}\approx \ln(1+e^{${objNum(prediction,4)}})-${r.y}\cdot ${objFactor(prediction)} \approx ${objNum(losses[selected])}`}
      <div class="objPartial">Cộng đến phòng ${r.id} ${objMath`\sum_{j=1}^{${i}}\ell_j\approx ${objNum(partial)}`}</div>
    </div>
    <div class="objSum"><strong>${homes.length} phòng</strong>${objMath`\sum_{i=1}^{${homes.length}}\ell_i \approx ${objNum(error)}`}</div>
  </section>`;
}

function objectivePenalty(trees, gamma, lambda) {
  const count = trees.length;
  const terms = trees.map(t=>objNum(t.omega)).join("+");
  const total = count > 1 ? "\\approx " + objNum(trees.at(-1).penalty) : "";
  return `<section class="objPenalty">
    <h2>Số hạng phạt <span>${trees[0].weights.length} lá mỗi cây</span></h2>
    <div class="objInputs">
      ${objMath`T=${trees[0].weights.length}`}
      ${trees.map(({weights:[a,b]}, k) => objMath`w_{${k+1}} \approx (${objNum(a,4)};${objNum(b,4)})`).join("")}
    </div>
    <div class="objSteps">
      ${trees.map(({weights, omega}, k) => {
        const squares = weights.map(w => `${objFactor(w)}^2`).join("+");
        return objMath`\Omega(f_{${k+1}})\approx ${objNum(gamma)}\cdot ${weights.length}+\frac{${objNum(lambda)}}{2}(${squares})\approx ${objNum(omega)}`;
      }).join("")}
    </div>
    <div class="objSum"><strong>${count} cây</strong>${objMath`\sum_{k=1}^{${count}}\Omega(f_k)\approx ${terms}${total}`}</div>
  </section>`;
}

function renderObjective() {
  if (fresh) {
    const id = new URLSearchParams(location.search).get("room") || "G";
    selected = Math.max(0, homes.findIndex(r => r.id === id));
    $("body").onclick = e => {
      const button = e.target.closest("[data-count]");
      if (!button) return;
      state.count = Number(button.dataset.count);
      renderObjective();
    };
  }
  const gamma = V("gamma", 0), lambda = V("lambda", .25), count = V("count", rounds.length);
  const models = objectiveModels(gamma, lambda);
  const focus = document.activeElement.closest("#body [data-pick], #body [data-count]");
  base(
    "",
    range("gamma", "γ · Phạt mỗi lá", 0, 1, .01, gamma) +
      range("lambda", "λ · Phạt độ lớn điểm lá", 0, 1.25, .01, lambda),
    objectiveBars(models, count) + `<div class="objParts" aria-live="polite">
      ${objectiveLoss(models[count-1])}${objectivePenalty(models.slice(0,count), gamma, lambda)}
    </div>`,
    objectiveRooms(),
    `<p>Điểm dự đoán ŷᵢ là tổng điểm zᵢ ở (1). Hàm sigmoid đổi điểm này thành xác suất thuê pᵢ. Demo dùng lỗi logistic với nhãn thật yᵢ bằng 0 hoặc 1. Ký hiệu ln chỉ lôgarit tự nhiên.</p>
     <p>Chọn một mô hình để xem phép tính. Chọn phòng để xem lỗi riêng của phòng đó và tổng lỗi từ A đến phòng đang chọn theo thứ tự trong bảng. Hàm mục tiêu luôn dùng đủ 9 phòng.</p>
     <p>T là số lá của một cây. Vectơ wₖ chứa điểm của từng lá trong cây thứ k. Mỗi lá chỉ được tính một lần khi cộng bình phương các điểm lá, dù có nhiều phòng cùng đi tới đó.</p>
     <p>Hai thanh trượt thay đổi số hạng phạt. Các cây giữ nguyên điểm lá đã học với γ = 0 và λ = 0,25. Các phép tính dùng số liệu trước khi làm tròn.</p>`,
  );
  if (focus) {
    const attr = focus.hasAttribute("data-pick") ? "data-pick" : "data-count";
    $("body").querySelector(`[${attr}][aria-pressed="true"]`).focus({preventScroll:true});
  }
}
