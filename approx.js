"use strict";
(() => {
  const root = $("body");
  const f = (n) => fmt(n, 4);
  const pct = (n) => fmt(n * 100, 2) + "%";
  const keys = ["x", "rent"];
  const feature = { rent: "Giá thuê", x: "Khoảng cách" };
  const unit = { rent: "triệu/tháng", x: "km" };
  const letters = (rows) => rows.map((r) => r.id).join(" ");
  const total = (rows, k) => rows.reduce((s, r) => s + r[k], 0);
  const stats = (rows) => ({ g: total(rows, "g"), h: total(rows, "h") });
  const add = (a, b) => ({ g: a.g + b.g, h: a.h + b.h });
  const minus = (a, b) => ({ g: a.g - b.g, h: a.h - b.h });
  const score = ({ g, h }) => (g * g) / (h + 0.25);
  const top = (items) => items.reduce((a, b) => (a.gain >= b.gain ? a : b));
  const normal = matchMedia("(prefers-reduced-motion: no-preference)");
  const resetState = () => ({
    step: 0,
    tree: 2,
    key: "rent",
    eps: 0.4,
    phase: 0,
    mark: 0,
    bin: 0,
    scan: 0,
    final: false,
  });
  let s = resetState();
  if (!new URLSearchParams(location.search).has("room")) selected = 6;

  function samples() {
    return homes.map((r, i) => {
      const p = s.tree === 1 ? 0.5 : rounds[0].p[i];
      const margin = s.tree === 1 ? 0 : rounds[0].z[i];
      return { ...r, i, p, margin, g: p - r.y, h: p * (1 - p) };
    });
  }
  // Tóm tắt cục bộ lưu đủ các giá trị phân biệt. Chỉ sắp xếp các khóa tóm tắt.
  function summary(rows, k) {
    const weights = new Map();
    for (const r of rows) weights.set(r[k], (weights.get(r[k]) || 0) + r.h);
    return weights;
  }
  function merge(parts) {
    const values = [...new Set(parts.flatMap((q) => [...q.keys()]))].sort((a, b) => a - b);
    let running = 0;
    return values.map((z) => {
      const mass = parts.map((q) => q.get(z) || 0);
      const before = running,
        weight = mass[0] + mass[1];
      running += weight;
      return { z, mass, weight, before, after: running };
    });
  }
  // A.4 trên tóm tắt chính xác. Cận Prune chưa đủ để bảo đảm (9).
  function prune(q, eps) {
    const W = q.at(-1).after;
    if (q.some((m) => m.weight / W >= eps)) throw new Error("ε quá nhỏ so với trọng số tại một giá trị.");
    for (let b = Math.ceil(1 / eps); ; b++) {
      const queries = Array.from({ length: b + 1 }, (_, j) => {
        const d = (j * W) / b;
        return q.find((m) => d < m.after) || q.at(-1);
      });
      const kept = [...new Set(queries)];
      if (kept.slice(1).every((m, i) => (m.before - kept[i].before) / W < eps)) {
        const gap = Math.max(...kept.slice(1).map((m, i) => m.before - kept[i].after)) / W;
        return { b, kept, W, gap };
      }
    }
  }
  function propose({ kept, W }, eps) {
    // Giữ min, max. Kéo mốc kế tiếp xa nhất có thể mà vẫn thỏa (9).
    const chosen = [kept[0]];
    let start = 0;
    while (start < kept.length - 1) {
      let next = start + 1;
      while (next + 1 < kept.length && (kept[next + 1].before - kept[start].before) / W < eps) next++;
      chosen.push(kept[next]);
      start = next;
    }
    // Nếu nhóm đầu chứa quá nhiều trọng số, dùng cả min làm ngưỡng.
    const limits = chosen[1].after / W < eps ? chosen.slice(1) : chosen;
    return { chosen, limits };
  }
  function pipeline(rows, k) {
    const valid = rows.filter((r) => r[k] != null),
      missing = rows.filter((r) => r[k] == null);
    const parts = [valid.filter((r) => r.i < 4), valid.filter((r) => r.i >= 4)].map((group) => summary(group, k));
    const q = merge(parts);
    const reduced = prune(q, s.eps);
    const { chosen, limits } = propose(reduced, s.eps);
    const bins = limits.map((m) => ({ z: m.z, rows: [], g: 0, h: 0 }));
    for (const r of valid) {
      const bin = bins.find((b) => r[k] <= b.z);
      bin.rows.push(r);
      bin.g += r.g;
      bin.h += r.h;
    }
    const parent = stats(rows),
      absent = stats(missing);
    let prefix = { g: 0, h: 0 };
    const scores = bins.slice(0, -1).map((bin, index) => {
      prefix = add(prefix, bin);
      const trials = (missing.length ? [true, false] : [false]).map((leftB) => {
        const left = leftB ? add(prefix, absent) : prefix;
        const right = minus(parent, left);
        return { leftB, left, right, gain: (score(left) + score(right) - score(parent)) / 2 };
      });
      return { ...top(trials), trials, index, z: bin.z, k };
    });
    return { k, valid, q, ...reduced, chosen, bins, scores };
  }

  const steps = ["Đạo hàm", "Gộp và nén", "Ứng viên", "Chia khoảng", "Chọn điểm chia"];
  const btn = (action, val, label, on, cls = "") =>
    `<button data-act="${action}" data-v="${val}" class="${cls}" ${on == null ? "" : 'aria-pressed="' + on + '"'}>${label}</button>`;
  const toggle = (action, pairs, label) =>
    `<div class="switches" role="group" aria-label="${label}">${pairs.map(([v, t]) => btn(action, v, t, s[action] === v)).join("")}</div>`;
  const row = (name, items, cls = "") =>
    `<div class="dataRow ${cls}"><b>${name}</b>${items.map((v) => `<span>${v}</span>`).join("")}</div>`;
  const heading = (title, aside) => `<div class="how"><h2>${title}</h2><span>${aside}</span></div>`;
  const line = (a, b) => `<div class="explain"><b>${a}</b><span>${b}</span></div>`;
  const pair = (o) => `(${f(o.g)} · ${f(o.h)})`;
  const threshold = (o) => `${feature[o.k].toLowerCase()} ≤ ${fmt(o.z)} ${unit[o.k]}`;
  const fact = (name, value) => `<div><small>${name}</small><b>${value}</b></div>`;
  const info = (...facts) => `<div class="facts">${facts.join("")}</div>`;
  function gradients(rows, a) {
    const r = rows[selected];
    return [
      heading("Tính gᵢ và hᵢ cho từng phòng", "Chọn một phòng để xem phép tính") +
        `<div class="numbers">` +
        row(
          "Phòng",
          rows.map((m) => btn("room", m.i, m.id, m.i === selected)),
        ) +
        row(
          s.key === "rent" ? "Giá thuê" : "Km",
          rows.map((m) => (m[a.k] == null ? "Thiếu" : fmt(m[a.k]))),
        ) +
        row(
          "Nhãn yᵢ",
          rows.map((m) => m.y),
        ) +
        row(
          "Điểm trước",
          rows.map((m) => f(m.margin)),
        ) +
        row(
          "pᵢ = σ(ŷᵢ)",
          rows.map((m) => f(m.p)),
        ) +
        row(
          "gᵢ",
          rows.map((m) => f(m.g)),
          "blue",
        ) +
        row(
          "hᵢ",
          rows.map((m) => f(m.h)),
          "merged",
        ) +
        `</div>` +
        line(
          "Phòng " + r.id,
          "gᵢ = " +
            f(r.p) +
            " − " +
            r.y +
            " ≈ " +
            f(r.g) +
            "　·　hᵢ = " +
            f(r.p) +
            " × (1 − " +
            f(r.p) +
            ") ≈ " +
            f(r.h),
        ),
      "Đạo hàm của 9 phòng",
      "G = " + f(total(rows, "g")) + "　·　H = " + f(total(rows, "h")),
      "Tại gốc cây " +
        s.tree +
        ", ŷᵢ là tổng điểm trước khi thêm cây. Hàm sigmoid σ đổi điểm thành xác suất pᵢ. Với mất mát logistic, gᵢ = pᵢ − yᵢ và hᵢ = pᵢ(1 − pᵢ). Trọng số hᵢ sẽ đi cùng từng giá trị đặc trưng ở bước 2.",
    ];
  }
  function sketches(rows, a) {
    const { q, kept, b, W } = a;
    const progress = toggle(
      "phase",
      [
        [0, "Hai máy"],
        [1, "Merge"],
        [2, "Prune"],
      ],
      "Thao tác tóm tắt",
    );
    const cells = (j) => q.map((m) => (m.mass[j] ? f(m.mass[j]) : "—"));
    const visible = s.phase > 0;
    return [
      heading("Tóm tắt trọng số theo " + feature[a.k].toLowerCase(), progress) +
        `<div class="numbers mergeGrid" data-phase="${s.phase}">` +
        row(
          a.k === "x" ? "Km" : "Giá thuê",
          q.map((m) => fmt(m.z)),
          "keys",
        ) +
        row("Máy 1 · A–D", cells(0)) +
        row("Máy 2 · E–I", cells(1)) +
        row(
          "Gộp · ω",
          q.map((m) => (visible ? f(m.weight) : "·")),
          "merged",
        ) +
        row(
          "Giữ lại",
          q.map((m) => (s.phase === 2 ? (kept.includes(m) ? fmt(m.z) : "—") : "·")),
          "blue",
        ) +
        "</div>" +
        line(
          s.phase === 2 ? "b = " + b : "W = " + f(W),
          [
            a.k === "rent" ? "B thiếu giá. Hai máy tóm tắt 8 phòng có giá." : "Cả 9 phòng đều có khoảng cách.",
            "Cộng trọng số cùng giá trị. Tổng sau gộp W = " + f(W) + ".",
            "Tra d = jW/b. Độ bất định lớn nhất " + pct(a.gap) + " ≤ 1/" + b + " ≤ ε.",
          ][s.phase],
        ),
      ["Tóm tắt từng máy", "Gộp hai bản tóm tắt", "Giữ " + kept.length + "/" + q.length + " mốc"][s.phase],
      [
        "Mỗi ô là tổng hᵢ tại một giá trị.",
        "Mỗi giá trị xuất hiện một lần sau khi gộp.",
        "Các mốc còn lại đi vào bước 3.",
      ][s.phase],
      "Mỗi máy gộp các phòng trùng giá trị thành một mốc, lưu đủ mốc cục bộ nên cận ban đầu bằng 0. Merge cộng r⁻, r⁺ và ω theo (26)–(28). Prune tra b + 1 hạng đều nhau trên [0, W], bỏ mốc trùng. Theo A.2, cận mới là 1/b. Demo bắt đầu từ b = ⌈1/ε⌉ và tăng b nếu các mốc còn lại chưa thỏa (9). Mỗi đặc trưng có bản tóm tắt riêng.",
    ];
  }
  function candidates(rows, a) {
    const { chosen, W, kept } = a;
    const gaps = chosen.slice(1).map((m, i) => (m.before - chosen[i].before) / W);
    const i = s.mark;
    const left = chosen[i],
      right = chosen[i + 1];
    return [
      heading("Chọn mốc theo hạng có trọng số", "W = " + f(W)) +
        `<div class="numbers">` +
        row(
          "Sau Prune",
          kept.map((m) => fmt(m.z)),
        ) +
        row(
          "r(z)",
          kept.map((m) => pct(m.before / W)),
        ) +
        row(
          "Tập Sₖ",
          kept.map((m) => (chosen.includes(m) ? fmt(m.z) : "—")),
          "blue",
        ) +
        `</div>
      <div class="gapList">${gaps.map((g, j) => btn("mark", j, `<small>${fmt(chosen[j].z)} → ${fmt(chosen[j + 1].z)}</small><b>${pct(g)}</b>`, i === j)).join("")}</div>` +
        line("Chênh lệch hạng", `r(${fmt(right.z)}) − r(${fmt(left.z)}) ≈ ${pct(gaps[i])} &lt; ${pct(s.eps)}`),
      `Sₖ = {${chosen.map((m) => fmt(m.z)).join(" · ")}}`,
      "Chênh lệch lớn nhất " + pct(Math.max(...gaps)) + " < ε.",
      "Theo (8), r(z) = r⁻(z)/W. Từ mốc nhỏ nhất, chọn mốc xa nhất còn thỏa (9) rồi lặp đến mốc lớn nhất. Số mốc chỉ xấp xỉ 1/ε. Biến thể toàn cục làm bước 2–3 một lần cho cả cây. Biến thể cục bộ tính lại ở mỗi nút cần tách. Cây trong demo chỉ sâu một tầng.",
    ];
  }
  function buckets(rows, a) {
    const current = a.bins[s.bin];
    const lower = s.bin ? fmt(a.bins[s.bin - 1].z) + " < " : "";
    const expr = (key) => current.rows.map((r) => (r[key] < 0 ? "(" + f(r[key]) + ")" : f(r[key]))).join(" + ");
    return [
      heading(
        "Cộng G và H trong từng khoảng",
        a.k === "rent" ? "B thiếu giá, xét riêng ở bước 5" : "Mỗi phòng thuộc đúng một khoảng",
      ) +
        `<div class="buckets">${a.bins.map((b, i) => btn("bin", i, `<b>B${i + 1} · ≤ ${fmt(b.z)}</b><span class="rooms">${b.rows.map((r) => `<span>${r.id}<small>${fmt(r[a.k])}</small></span>`).join("")}</span><span>G = ${f(b.g)}</span><span>H = ${f(b.h)}</span>`, s.bin === i)).join("")}</div>` +
        line(
          `B${s.bin + 1} · ${lower}x ≤ ${fmt(current.z)}`,
          `<span>G = ${expr("g")} ≈ ${f(current.g)}</span><span>H = ${expr("h")} ≈ ${f(current.h)}</span>`,
        ),
      a.bins.length + " khoảng · " + a.valid.length + " phòng",
      "∑G = " + f(total(a.bins, "g")) + "　·　∑H = " + f(total(a.bins, "h")),
      "Quét các phòng theo thứ tự ban đầu. Một phòng đi vào khoảng đầu tiên có cận trên lớn hơn hoặc bằng giá trị của nó. Cận dưới mở, cận trên đóng, khoảng đầu chứa cả giá trị nhỏ nhất. Nếu khoảng đầu đã đủ hẹp thì min chỉ đánh dấu đầu miền. Mốc cuối cùng đóng miền và không tách được hai nhánh có dữ liệu.",
    ];
  }
  function scan(rows, a, models) {
    const all = keys.flatMap((k) => models[k].scores);
    const winner = top(all);
    const focus = s.final ? winner : a.scores[s.scan];
    const { left, right, k, index } = focus;
    const bins = models[k].bins;
    const track = (k) =>
      `<div class="scanRow"><b>${feature[k]}</b>${models[k].scores.map((o) => btn("scan", k + "-" + o.index, `<small>≤ ${fmt(o.z)}</small><span class="bar ${o.gain < 0 ? "neg" : ""}"><i style="transform:scaleX(${Math.abs(o.gain) / Math.max(...all.map((v) => Math.abs(v.gain)))})"></i></span><b>${f(o.gain)}</b>`, focus === o)).join("")}</div>`;
    const missing =
      k === "rent"
        ? `B sang ${focus.leftB ? "trái" : "phải"} · Gain trái ${f(focus.trials[0].gain)}, phải ${f(focus.trials[1].gain)}`
        : "Đặc trưng này có đủ 9 giá trị";
    return [
      heading(
        "So sánh Gain của hai đặc trưng",
        btn("nextCut", 0, "Ngưỡng kế tiếp", null) + btn("best", 0, "Chốt điểm chia", s.final),
      ) +
        `<div class="scans">${track("x")}${track("rent")}</div>` +
        info(
          fact(
            "Trái · " +
              letters(bins.slice(0, index + 1).flatMap((b) => b.rows)) +
              (k === "rent" && focus.leftB ? " B" : ""),
            pair(left),
          ),
          fact(
            "Phải · " +
              letters(bins.slice(index + 1).flatMap((b) => b.rows)) +
              (k === "rent" && !focus.leftB ? " B" : ""),
            pair(right),
          ),
          fact("Gain", f(focus.gain)),
        ) +
        line("Mỗi nhánh ghi (G · H)", missing),
      (s.final ? "Chọn " : "Xét ") + threshold(focus),
      s.final
        ? `Gain lớn nhất ${f(winner.gain)} trong ${all.length} ứng viên.`
        : `Đã cộng ${index + 1}/${bins.length} khoảng vào nhánh trái.`,
      "Mỗi lần dịch ngưỡng sang phải, cộng G và H của khoảng tiếp theo vào nhánh trái, lấy tổng trừ đi phần bên trái để có nhánh phải. Khi xét giá thuê, thử cả hai hướng mặc định cho phòng B. Phương trình (7) cho Gain = ½[Gₗ²/(Hₗ + λ) + Gᵣ²/(Hᵣ + λ) − G²/(H + λ)] − γ với λ = 0,25 và γ = 0. Các phép tính dùng số chưa làm tròn.",
    ];
  }
  const screens = [gradients, sketches, candidates, buckets, scan];
  root.innerHTML = `<div class="location"><a href="index.html#labs">Xây dựng cây</a> · §3.2–3.3 và Phụ lục A</div>
    <div id="scope"></div><div id="steps" role="group" aria-label="Các bước tìm điểm chia"></div>
    <section id="stage" aria-label="Phép tính"></section>
    <div id="bottom"></div>
    <details id="math"><summary>Cách tính và nguồn số liệu</summary><div id="logic"></div></details>`;
  function modelsForState() {
    const rows = samples();
    return { rows, x: pipeline(rows, "x"), rent: pipeline(rows, "rent") };
  }
  function show(dir = 0) {
    const focused = document.activeElement?.dataset;
    const models = modelsForState();
    const [board, result, comment, logic] = screens[s.step](models.rows, models[s.key], models);
    $("scope").innerHTML = `<h1>Tìm điểm chia xấp xỉ</h1>
      ${toggle(
        "tree",
        [
          [1, "Cây 1"],
          [2, "Cây 2"],
        ],
        "Trước khi xây cây",
      )}
      ${toggle(
        "key",
        [
          ["rent", "Giá thuê"],
          ["x", "Khoảng cách"],
        ],
        "Đặc trưng",
      )}
      <div class="epsilon">ε ${toggle(
        "eps",
        [0.56, 0.4, 0.26].map((n) => [n, fmt(n)]),
        "Mức xấp xỉ",
      )}</div>`;
    $("steps").innerHTML = steps
      .map((name, i) => btn("step", i, `<span>${i + 1}</span>${name}`, s.step === i, i < s.step ? "done" : ""))
      .join("");
    $("stage").innerHTML = board;
    if (s.step === 2)
      root.querySelectorAll(".gapList button").forEach((el, i) => {
        const { chosen, W } = models[s.key];
        el.style.setProperty("--delta", ((chosen[i + 1].before - chosen[i].before) / W / s.eps) * 100 + "%");
      });
    $("bottom").innerHTML =
      `${btn("prev", 0, s.step === 0 && s.phase === 0 ? "Đặt lại" : "Quay lại")}<div role="status" aria-atomic="true"><b>${result}</b><span>${comment}</span></div>${btn("next", 0, s.step === 1 && s.phase < 2 ? (s.phase === 0 ? "Gộp" : "Nén") : s.step === 4 ? (s.final ? "Làm lại" : "Chốt") : "Tiếp tục", null, "primary")}`;
    $("logic").innerHTML =
      `<p>${logic}</p><p>Minh họa Thuật toán 2 trên 9 phòng Kaggle 384406822. Điểm trước cây và xác suất lấy từ XGBoost 3.4.1 với η = 1. Bước 2–5 tính lại theo paper với ε đã chọn. Kết quả có thể khác ngưỡng của thư viện. Đổi cây sẽ dùng dự đoán gốc của vòng đó.</p>`;
    linkRoom();
    if (focused?.act)
      root.querySelector(`[data-act="${focused.act}"][data-v="${focused.v}"]`)?.focus({ preventScroll: true });
    if (normal.matches && dir && $("stage").animate) {
      const timing = { duration: 360, easing: "cubic-bezier(.2,.75,.24,1)" };
      $("stage").animate(
        [
          { opacity: 0.45, transform: `translateX(${dir * 14}px)` },
          { opacity: 1, transform: "none" },
        ],
        timing,
      );
      if (s.step === 1 && s.phase) {
        const cells = $("stage").querySelectorAll(s.phase === 1 ? ".merged span" : ".blue span");
        cells.forEach((cell, i) =>
          cell.animate(
            [
              { opacity: 0, transform: "translateY(-24px)" },
              { opacity: 1, transform: "none" },
            ],
            { ...timing, delay: i * 32, fill: "backwards" },
          ),
        );
      }
      if (s.step === 3)
        $("stage")
          .querySelectorAll(".buckets button")
          .forEach((el, i) =>
            el.animate(
              [
                { transform: "translateY(12px)", opacity: 0.1 },
                { transform: "none", opacity: 1 },
              ],
              { ...timing, delay: i * 50, fill: "backwards" },
            ),
          );
    }
  }
  function go(step) {
    s.step = step;
    if (step !== 1) s.phase = step > 1 ? 2 : 0;
    s.final = false;
  }
  function restart() {
    s = resetState();
    selected = 6;
  }
  function chooseCut(key, index, final = false) {
    if (s.key !== key) s.bin = s.mark = 0;
    s.key = key;
    s.scan = index;
    s.final = final;
  }
  let timer;
  function cancelScan() {
    clearTimeout(timer);
  }
  function finishScan() {
    const m = modelsForState();
    const all = [...m[s.key].scores, ...m[keys.find((k) => k !== s.key)].scores];
    const best = top(all);
    const reveal = () => {
      chooseCut(best.k, best.index, true);
      show();
    };
    if (!normal.matches) {
      reveal();
      return;
    }
    let pos = 0;
    function tick() {
      if (pos === all.length) {
        reveal();
        return;
      }
      const focus = all[pos++];
      chooseCut(focus.k, focus.index);
      show();
      timer = setTimeout(tick, 520);
    }
    tick();
  }
  root.addEventListener("click", (e) => {
    const target = e.target.closest("[data-act]");
    if (!target) return;
    cancelScan();
    const { act, v } = target.dataset;
    const prior = s.step;
    if (act === "next" && s.step === 1 && s.phase < 2) s.phase++;
    else if (act === "prev" && s.step === 1 && s.phase > 0) s.phase--;
    else if ((act === "prev" && !s.step) || (act === "next" && s.final)) restart();
    else if (act === "best" || (act === "next" && s.step === 4)) {
      finishScan();
      return;
    } else if (act === "nextCut") {
      const m = modelsForState(),
        arr = keys.flatMap((k) => m[k].scores);
      const next = arr[(arr.indexOf(m[s.key].scores[s.scan]) + 1) % arr.length];
      chooseCut(next.k, next.index);
    } else if (act === "prev" || act === "next") go(prior + (act === "prev" ? -1 : 1));
    else if (act === "step") {
      go(+v);
      if (+v === 1) s.phase = 0;
    } else if (act === "scan") {
      const [k, i] = v.split("-");
      chooseCut(k, +i);
    } else if (act === "room") selected = +v;
    else if (["tree", "key", "eps"].includes(act)) {
      s[act] = act === "key" ? v : +v;
      s.bin = s.mark = s.scan = 0;
      s.final = false;
    } else s[act] = +v;
    show(
      prior === s.step
        ? act === "phase" || act === "next" || act === "prev"
          ? 1
          : 0
        : Math.sign(s.step - prior),
    );
  });
  $("records").onclick = (e) => {
    const btn = e.target.closest("[data-pick]");
    if (btn) {
      cancelScan();
      selected = +btn.dataset.pick;
      $("dialog").close();
      go(0);
      show(-1);
    }
  };
  $("reset").onclick = () => {
    cancelScan();
    restart();
    show(-1);
  };
  root.addEventListener("keydown", (e) => {
    if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.altKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if ((e.key === "ArrowLeft" && s.step === 0) || (e.key === "ArrowRight" && s.final)) return;
    $("bottom")
      .querySelector(e.key === "ArrowRight" ? "[data-act=next]" : "[data-act=prev]")
      .click();
  });
  show();
})();
