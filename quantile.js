"use strict";
(() => {
  const params = new URLSearchParams(location.search);
  const mode = idx === 9 ? (params.get("view") === "prune" ? "prune" : "merge") : idx === 7 ? "split" : "rank";
  const root = $("body");
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const sum = (rows, key) => rows.reduce((s, r) => s + r[key], 0);
  const f = (n) => fmt(n, 4);
  const percent = (n) => fmt(100 * n, 2) + "%";
  const list = (rows) => rows.map((r) => r.id).join(", ");
  const sub = (n) => "₀₁₂₃₄₅₆₇₈₉"[n];
  const names = {
    split: [
      "Điểm chia xấp xỉ",
      "§3.2",
      "Thử thay đổi ε để xem các phòng được xếp lại và những ngưỡng nào còn được xét.",
    ],
    rank: [
      "Phân vị có trọng số",
      "§3.3",
      "Khoảng cách của chín phòng vẫn như cũ. Khi mỗi phòng có trọng số khác nhau, phòng nào chứa vạch 50%?",
    ],
    merge: [
      "Gộp hai bản tóm tắt",
      "Phụ lục A.3",
      "Hai máy giữ các nhóm phòng khác nhau. Chọn một giá thuê rồi gộp trọng số tại từng mức giá.",
    ],
    prune: [
      "Rút gọn các mốc",
      "Phụ lục A.4",
      "Thay đổi ngân sách b để xem những khoảng cách nào còn được lưu trong bản tóm tắt.",
    ],
  };
  const [title, ref, question] = names[mode];
  const steps = mode === "merge" || mode === "prune";
  let track = params.has("room");
  const defaults = () => ({
    feature: "rent",
    eps: 0.4,
    cut: null,
    tree: 1,
    price: 3.5,
    merged: false,
    b: 2,
    query: 1,
  });
  let state = defaults();
  if (mode === "rank" && !params.has("room")) selected = 4;
  if (params.has("room") && homes[selected].rent != null) state.price = homes[selected].rent;
  document.title = title + " · XGBoost Lab";
  root.dataset.mode = mode;
  root.innerHTML = `
    <div class="location"><a href="index.html#labs">Thí nghiệm ${idx === 9 ? (mode === "merge" ? "09a" : "09b") : "0" + idx}</a> · ${ref}</div>
    <div class="qtop"><h1>${title}</h1>${steps ? `<div class="qviews"><a href="09.html" ${mode === "merge" ? 'aria-current="page"' : ""}>Gộp</a><a href="09.html?view=prune" ${mode === "prune" ? 'aria-current="page"' : ""}>Rút gọn</a></div>` : ""}</div>
    <p class="intro">${question}</p>
    <div id="qtools"></div>
    <section id="qboard" aria-label="${title}"></section>
    <div id="qanswer" role="status" aria-atomic="true"></div>
    <details id="qmore"><summary>Cách tính và số liệu</summary><div></div></details>`;
  if (mode === "merge") {
    const next = document.querySelector("footer a:last-child");
    next.href = "09.html?view=prune";
    next.firstChild.textContent = "Rút gọn các mốc ";
  }
  if (mode === "prune") document.querySelector("footer a").href = "09.html";

  // Dùng xác suất ngay trước mỗi cây của lần chạy Kaggle 384406822.
  function samples(tree) {
    return homes.map((r, i) => {
      const p = tree === 1 ? 0.5 : rounds[0].p[i];
      return { ...r, i, p, g: p - r.y, h: p * (1 - p) };
    });
  }
  const button = (action, value, label, active, cls = "") =>
    `<button class="${cls}" data-action="${action}" data-val="${value}" ${active == null ? "" : 'aria-pressed="' + active + '"'}>${label}</button>`;
  const options = (key, label, choices) =>
    `<div class="qoptions" role="group" aria-label="${label}">${choices.map(([v, t]) => button(key, v, t, state[key] === v)).join("")}</div>`;
  const table = (labels, rows) =>
    `<div class="tableBox"><table><thead><tr>${labels.map((l) => `<th scope="col">${l}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const note = (lead, text) => `<strong>${lead}</strong><span>${text}</span>`;
  const field = (label, value) => `<div><span>${label}</span><b>${value}</b></div>`;
  function renderParts(tools, board, answer, details) {
    $("qtools").innerHTML = tools;
    $("qboard").innerHTML = board;
    $("qanswer").innerHTML = answer;
    $("qmore").querySelector("div").innerHTML = details;
    linkRoom();
    for (const a of root.querySelectorAll(".qviews a")) {
      const url = new URL(a.href);
      url.searchParams.set("room", homes[selected].id);
      a.href = url;
    }
  }

  // §3.2. Tại mỗi ngưỡng, thử cả hai hướng cho dữ liệu thiếu, theo (7).
  function evaluate(rows, feature, cut) {
    const score = (group) => sum(group, "g") ** 2 / (sum(group, "h") + 0.25);
    const trials = [true, false].map((missingLeft) => {
      const left = rows.filter((r) => (r[feature] == null ? missingLeft : r[feature] <= cut));
      const right = rows.filter((r) => !left.includes(r));
      return { cut, left, right, missingLeft, gain: (score(left) + score(right) - score(rows)) / 2 };
    });
    const best = trials[0].gain >= trials[1].gain ? trials[0] : trials[1];
    return { ...best, trials };
  }
  const bestOf = (scores) => scores.reduce((best, s) => (s.gain > best.gain ? s : best));
  function split() {
    const { feature, eps } = state;
    const rent = feature === "rent";
    const unit = rent ? "triệu/tháng" : "km";
    const rows = samples(1);
    const sorted = rows.filter((r) => r[feature] != null).sort((a, b) => a[feature] - b[feature]);
    const keys = [...new Set(sorted.map((r) => r[feature]))];
    // Bản minh họa rời rạc: thêm cả nhóm trùng giá khi tỷ lệ vẫn nhỏ hơn ε.
    // Kiểm tra trực tiếp (9) ở các mốc, không chuyển ε thành max_bin.
    const bins = [];
    for (const k of keys) {
      const group = sorted.filter((r) => r[feature] === k);
      // Kiểm tra cả [mốc trước, k) của (9) và (mốc trước, k] của Thuật toán 2.
      const prev = bins.at(-2)?.at(-1)?.[feature] ?? keys[0];
      const delta = sorted.filter((r) => r[feature] >= prev && r[feature] < k).length / sorted.length;
      if (!bins.length || (bins.at(-1).length + group.length) / sorted.length >= eps || delta >= eps)
        bins.push([]);
      bins.at(-1).push(...group);
    }
    const cuts = bins.slice(0, -1).map((b) => b.at(-1)[feature]);
    const scores = keys.slice(0, -1).map((k) => evaluate(rows, feature, k));
    const candidates = scores.filter((s) => cuts.includes(s.cut));
    const best = bestOf(candidates);
    const focus = candidates.find((s) => s.cut === state.cut) || best;
    const exact = bestOf(scores);
    const groups = bins
      .map((group, i) => {
        const cut = cuts[i];
        return `<div class="qbin" style="flex:${group.length}">
        <b>B${sub(i + 1)}</b>
        <div class="qrooms">${group.map((r) => `<span class="${track && selected === r.i ? "tracking" : ""}" data-move="room${r.id}"><small>${r.id}</small>${fmt(r[feature])}</span>`).join("")}</div>
        <div class="qgh"><span>G = ${f(sum(group, "g"))}</span><span>H = ${f(sum(group, "h"))}</span></div>
        ${cut != null ? `<div class="qcut ${cut === focus.cut ? "on" : ""}"><b>S${sub(i + 1)} = ${fmt(cut)}</b></div>` : ""}
      </div>`;
      })
      .join("");
    const bars = scores
      .map((s) => {
        const viable = cuts.includes(s.cut);
        const caption = `<span>${f(s.gain)}</span><i style="--bar:${s.gain / exact.gain}"></i><b>≤ ${fmt(s.cut)}</b>`;
        return viable
          ? button("cut", s.cut, caption, s.cut === focus.cut, "qbar" + (s === best ? " best" : ""))
          : `<div class="qbar skipped">${caption}</div>`;
      })
      .join("");
    const marks = [keys[0], ...cuts.filter((k) => k !== keys[0]), keys.at(-1)];
    const ranks = marks.map((k) => sorted.filter((r) => r[feature] < k).length / sorted.length);
    const missing = rent ? `B vào nhánh ${focus.missingLeft ? "trái" : "phải"}.` : "";
    renderParts(
      options("feature", "Đặc trưng", [
        ["rent", "Giá thuê"],
        ["x", "Khoảng cách"],
      ]) +
        `<div class="qchoice">ε ${options(
          "eps",
          "Mức xấp xỉ ε",
          [0.56, 0.4, 0.26].map((n) => [n, fmt(n)]),
        )}</div>`,
      `<div class="qcaption"><b>${rent ? "Giá thuê" : "Khoảng cách"} (${unit})</b><span>${rent ? "B thiếu giá, còn 8 phòng để chia khoảng" : "9 phòng theo thứ tự gần đến xa"}</span></div>
      <div class="qbins">${groups}</div>
      <div class="qcaption"><b>Gain theo ngưỡng</b><span class="qlegend"><i></i>Đang xét <i></i>Bỏ qua</span></div>
      <div class="qbars">${bars}</div>`,
      note(
        `≤ ${fmt(focus.cut)} ${unit} · Gain ${f(focus.gain)}`,
        `${cuts.length === 1 ? "Chỉ có một ứng viên." : focus === best ? "Tốt nhất trong " + cuts.length + " ứng viên." : "Tốt nhất tại ≤ " + fmt(best.cut) + "."} ${missing} Quét đủ đạt ${f(exact.gain)}.`,
      ),
      `<p>Cây 1 có p = 0,5 và h = 0,25 cho mọi phòng. Ta xếp theo ${rent ? "giá thuê" : "khoảng cách"}, giữ các giá trị bằng nhau trong cùng một khoảng. Mỗi khoảng nhận thêm phòng khi tỷ lệ số phòng và chênh lệch hạng giữa hai mốc vẫn nhỏ hơn ε. Đây là cách minh họa trên tập nhỏ theo (8)–(9). Các mốc có thể khác với lệnh approx của thư viện.</p>
      <p>Với r(z) là tỷ lệ có giá trị nhỏ hơn z, chênh lệch hạng lớn nhất giữa các mốc ${marks.map((n) => fmt(n)).join(" · ")} là ${f(Math.max(...ranks.slice(1).map((v, i) => v - ranks[i])))} &lt; ${fmt(eps)}. Các mốc gồm cả hai đầu miền.</p>
      <p>Thuật toán 2 cộng G = ∑gᵢ và H = ∑hᵢ theo khoảng. Chọn một cột màu để xem phép chia. Các cột xám cho biết kết quả khi quét đủ trên cùng đặc trưng.</p>
      ${table(
        ["Nhánh", "Phòng", "G", "H"],
        [focus.left, focus.right].map((g, i) => [i ? "Phải" : "Trái", list(g), f(sum(g, "g")), f(sum(g, "h"))]),
      )}
      <p>Gain = ½ [Gₗ²/(Hₗ + λ) + Gᵣ²/(Hᵣ + λ) − G²/(H + λ)] − γ, với λ = 0,25 và γ = 0.</p>
      ${rent ? `<p>Với ngưỡng ≤ ${fmt(focus.cut)}, Gain khi B sang trái là ${f(focus.trials[0].gain)}, khi B sang phải là ${f(focus.trials[1].gain)}.</p>` : ""}
      <p>Biến thể toàn cục dùng lại các mốc từ gốc. Biến thể cục bộ chọn lại mốc tại từng nút con. Hai cây trong demo chỉ sâu một tầng.</p>`,
    );
  }

  // Hạng chưa chuẩn hóa cộng cả nhóm phòng đồng giá.
  function at(rows, key, z) {
    const before = sum(
      rows.filter((r) => r[key] < z),
      "h",
    );
    const hits = rows.filter((r) => r[key] === z);
    const mass = sum(hits, "h");
    return { z, before, after: before + mass, mass, hits };
  }
  function distance(tree) {
    const rows = samples(tree);
    const W = sum(rows, "h");
    const marks = rows.map((r) => ({ ...r, ...at(rows, "x", r.x) }));
    return { marks, W };
  }
  function summaryTable(marks) {
    return table(
      ["Phòng", "Km", "pᵢ", "hᵢ = ω", "r⁻", "r⁺"],
      marks.map((m) => [m.id, m.x, f(m.p), f(m.h), f(m.before), f(m.after)]),
    );
  }
  function ruler(marks, W, chosen, pruning = false) {
    return `<div class="qruler">${marks
      .map(
        (m) =>
          `<button data-move="block${m.id}" data-action="room" data-val="${m.i}" style="width:${(m.h / W) * 100}%" class="qblock ${chosen.includes(m.id) ? "lit" : ""}" aria-pressed="${selected === m.i}" aria-label="Phòng ${m.id}, ${m.x} km, trọng số ${f(m.h)}">
        <b>${m.id}</b><span>${m.x} km</span><small>${pruning ? f(m.h) : percent(m.h / W)}</small></button>`,
      )
      .join("")}</div>`;
  }
  function rank() {
    const { marks, W } = distance(state.tree);
    const median = marks.find((m) => m.after >= W / 2);
    const chosen = marks[selected];
    renderParts(
      options("tree", "Thời điểm", [
        [1, "Trước cây 1"],
        [2, "Trước cây 2"],
      ]) + `<span>Tổng trọng số <b>W = ${f(W)}</b></span>`,
      `<div class="qcaption"><b>Khoảng cách đến trường</b><span>Độ rộng mỗi phòng = hᵢ / W</span></div>
      <div class="qscale">${ruler(marks, W, [median.id])}<div class="qhalf"><b>50%</b></div>
      <div class="qextent"><span>0%</span><span>100%</span></div></div>
      <div class="qcaption"><b>Phòng ${chosen.id} · ${chosen.x} km</b><span>Chọn một phòng để tra hạng</span></div>
      <div class="qvalues">${field("Xác suất pᵢ", percent(chosen.p))}${field("Trọng số hᵢ", f(chosen.h))}${field("Trước " + chosen.id + " · r(" + chosen.x + ")", percent(chosen.before / W))}${field("Đến hết " + chosen.id, percent(chosen.after / W))}</div>`,
      note(
        `Trung vị ở ${median.id} · ${median.x} km`,
        `Đến hết E đạt ${percent(marks[4].after / W)}. ${median.id === "E" ? "Vạch 50% nằm trong E." : "Thêm F mới vượt 50%."}`,
      ),
      `<p>Với mất mát logistic, trọng số hᵢ = pᵢ(1 − pᵢ). Trước cây 1, pᵢ = 0,5. Trước cây 2, pᵢ là xác suất XGBoost dự đoán sau cây 1. Độ rộng của mỗi đoạn là tỷ lệ trọng số của phòng đó.</p>
      <p>Phương trình (8) chỉ cộng các phòng có khoảng cách nhỏ hơn z. Tại z = ${chosen.x} km, r(z) = ${f(chosen.before)} / ${f(W)} ≈ ${percent(chosen.before / W)}. Cột r⁺ cộng cả phòng tại z. Phòng đầu tiên có r⁺ ≥ W/2 = ${f(W / 2)} chứa trung vị.</p>
      ${summaryTable(marks)}`,
    );
  }
  function merge() {
    const rows = samples(2).filter((r) => r.rent != null);
    const keys = [...new Set(rows.map((r) => r.rent))].sort((a, b) => a - b);
    const machines = [rows.filter((r) => r.i < 4), rows.filter((r) => r.i >= 4)];
    const parts = machines.map((group) => keys.map((z) => at(group, "rent", z)));
    const combined = keys.map((z, i) => {
      const a = parts[0][i],
        b = parts[1][i];
      return {
        z,
        before: a.before + b.before,
        after: a.after + b.after,
        mass: a.mass + b.mass,
        hits: a.hits.concat(b.hits),
      };
    });
    const { price, merged } = state;
    const k = keys.indexOf(price);
    const line = (name, group, j) =>
      `<div class="qmrow ${j === 2 ? "qsum" : ""}"><b>${name}</b>${group
        .map(
          (c, i) =>
            `<div class="${price === c.z ? "chosen" : ""}" data-cell="${j}-${i}">${c.mass ? `<strong>${f(c.mass)}</strong><small>${list(c.hits)}</small>` : "—"}</div>`,
        )
        .join("")}</div>`;
    const formulas = [
      ["r⁻", "before"],
      ["ω", "mass"],
      ["r⁺", "after"],
    ]
      .map(([symbol, key]) =>
        field(
          symbol + "(" + fmt(price) + ")",
          `${f(parts[0][k][key])} + ${f(parts[1][k][key])} = ${merged ? f(combined[k][key]) : "?"}`,
        ),
      )
      .join("");
    renderParts(
      `<span>Trước cây 2 · <b>8 phòng có giá</b></span>` +
        button("merge", "toggle", merged ? "Tách hai máy" : "Gộp hai máy", null, "primary"),
      `<div class="qcaption"><b>Trọng số theo giá thuê (triệu/tháng)</b><span>B thiếu giá</span></div>
      <div class="qmatrix ${merged ? "joined" : ""}">
      <div class="qmrow qprices"><b>Giá thuê</b>${keys.map((v) => button("price", v, fmt(v), v === price)).join("")}</div>
      ${line("Máy 1", parts[0], 0)}${line("Máy 2", parts[1], 1)}${line("Sau gộp", combined, 2)}
      </div>
      <div class="qvalues qmcalc">${formulas}</div>`,
      note(
        `${fmt(price)} triệu · ${list(combined[k].hits)}`,
        merged
          ? `Trọng số tại giá này là ${f(combined[k].mass)}. Tổng cả 6 mức giá là ${f(sum(rows, "h"))}.`
          : "Chọn một mức giá rồi bấm “Gộp hai máy” để cộng từng cột.",
      ),
      `<p>Máy 1 giữ A–D, máy 2 giữ E–I. Phòng B thiếu giá. Dấu gạch ngang nghĩa là máy không có phòng nào đúng mức giá đang xét. Mỗi máy cộng hᵢ của các phòng cùng giá.</p>
      <p>Tại mỗi giá z, r⁻ cộng trọng số dưới z, ω cộng trọng số đúng bằng z và r⁺ cộng trọng số đến hết z. Theo (26)–(28), cộng từng đại lượng giữa hai máy. Phép tính dùng số chưa làm tròn.</p>
      ${table(
        ["Giá", "ω₁", "ω₂", "r⁻ sau gộp", "ω sau gộp", "r⁺ sau gộp"],
        combined.map((c, i) => [
          fmt(c.z),
          f(parts[0][i].mass),
          f(parts[1][i].mass),
          f(c.before),
          f(c.mass),
          f(c.after),
        ]),
      )}
      <p>Định lý A.1 cho cận sai số sau gộp là max(ε₁, ε₂). Hai bản tóm tắt ở đây lưu đủ mốc nên đều có sai số bằng 0.</p>`,
    );
  }

  // Thuật toán 4 trên tóm tắt chính xác: r⁺(xᵢ) = r⁻(xᵢ₊₁).
  // Khi d trùng biên, phép so sánh nghiêm ngặt chọn mốc bên phải.
  function query(marks, d) {
    return marks.find((m) => d < m.after) || marks.at(-1);
  }
  function prune() {
    const { marks, W } = distance(2);
    const { b } = state;
    const requests = Array.from({ length: b + 1 }, (_, j) => ({ d: (j * W) / b, m: query(marks, (j * W) / b) }));
    const kept = [...new Set(requests.map((r) => r.m))];
    const gap = Math.max(...kept.slice(1).map((m, i) => m.before - kept[i].after));
    const current = requests[state.query];
    const active = marks[selected];
    renderParts(
      `<div class="qchoice">Ngân sách b ${options("b", "Ngân sách b", [
        [2, "2"],
        [3, "3"],
        [4, "4"],
      ])}</div><span>Trước cây 2 · <b>W = ${f(W)}</b></span>`,
      `<div class="qcaption"><b>9 mốc khoảng cách · trọng số hᵢ</b><span>Giữ tối đa b + 1 mốc</span></div>
      <div class="qprune">${ruler(
        marks,
        W,
        kept.map((m) => m.id),
        true,
      )}
      ${requests.map(({ d }, i) => `<i style="left:${(100 * d) / W}%" class="qtarget ${state.query === i ? "picked" : ""}"></i>`).join("")}</div>
      <div class="qcaption"><b>Tra hạng d = jW / b</b><span>Chọn một hạng để xem mốc giữ lại</span></div>
      <div class="qkept">${requests.map(({ d, m }, i) => `<button data-action="query" data-val="${i}" data-move="keep${m.id}" aria-pressed="${i === state.query}"><small>d = ${f(d)}</small><b>${m.id} · ${m.x} km</b></button>`).join("")}</div>
      <div class="qcaption qlookup"><b>Phòng ${active.id} · r⁻ = ${f(active.before)} · r⁺ = ${f(active.after)}</b><span>${kept.includes(active) ? "Giữ lại" : "Lược bỏ"}</span></div>`,
      note(
        `Giữ ${kept.length}/9 mốc`,
        `Độ bất định hạng lớn nhất ${percent(gap / W)} ≤ 1/${b} = ${percent(1 / b)}.`,
      ),
      `<p>Bắt đầu với bản tóm tắt đầy đủ theo khoảng cách. Thuật toán 4 tra các hạng cách đều từ 0 đến W. ${state.query < 0 ? "Phòng " + active.id + " không thuộc các mốc được giữ." : "Với j = " + state.query + ", d = " + f(current.d) + " ứng với phòng " + current.m.id + "."} Các truy vấn trùng mốc chỉ lưu một lần.</p>
      <p>Khoảng trống lớn nhất giữa hai mốc được giữ là ${f(gap)}. Chia cho W được ${percent(gap / W)} theo (22)–(23). Định lý A.2 cho cận ε + 1/b với ε ban đầu bằng 0. Cận này áp dụng cho thứ hạng, không bảo đảm Gain hay độ chính xác dự đoán.</p>${summaryTable(marks)}`,
    );
  }

  function draw(animate = false, merging = false) {
    const previous = new Map();
    const key = document.activeElement?.dataset;
    const enabled = animate && motion.matches && typeof root.animate === "function";
    if (enabled)
      for (const el of root.querySelectorAll("[data-move]"))
        previous.set(el.dataset.move, {
          box: el.getBoundingClientRect(),
          bg: getComputedStyle(el).backgroundColor,
          fg: getComputedStyle(el).color,
        });
    ({ split, rank, merge, prune })[mode]();
    if (key?.action)
      root.querySelector(`[data-action="${key.action}"][data-val="${key.val}"]`)?.focus({ preventScroll: true });
    if (!enabled) return;
    // Chuyển động theo vị trí thực, kể cả khi CodePen thu phóng vùng Result.
    const zoom = root.getBoundingClientRect().width / root.offsetWidth;
    const timing = { duration: 540, easing: "cubic-bezier(.22,.72,.2,1)" };
    if (mode === "split") {
      for (const bar of root.querySelectorAll(".qbar[data-action] i")) {
        bar.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 360 });
      }
    }
    for (const el of root.querySelectorAll("[data-move]")) {
      const old = previous.get(el.dataset.move),
        from = old?.box,
        to = el.getBoundingClientRect();
      if (from && to.width) {
        const dx = (from.x + from.width / 2 - to.x - to.width / 2) / zoom;
        const dy = (from.y - to.y) / zoom;
        el.animate(
          [
            {
              backgroundColor: old.bg,
              color: old.fg,
              transform: `translate(${dx}px,${dy}px) scaleX(${from.width / to.width})`,
            },
            { transform: "none" },
          ],
          timing,
        );
      } else
        el.animate(
          [
            { opacity: 0, transform: "translateY(-10px)" },
            { opacity: 1, transform: "none" },
          ],
          timing,
        );
    }
    if (merging) {
      root.querySelector(".qmatrix").classList.add("moving");
      for (const cell of root.querySelectorAll(".qsum [data-cell]")) {
        const i = cell.dataset.cell.split("-")[1];
        const dest = cell.getBoundingClientRect();
        for (const row of [0, 1]) {
          const source = root.querySelector(`[data-cell="${row}-${i}"]`);
          if (!source.querySelector("strong")) continue;
          const ghost = source.cloneNode(true);
          ghost.removeAttribute("data-cell");
          ghost.classList.add("qghost");
          ghost.setAttribute("aria-hidden", "true");
          source.append(ghost);
          const dist = (dest.top - source.getBoundingClientRect().top) / zoom;
          const frames = [
            { opacity: 0, transform: "translateY(0)" },
            { opacity: 0.94, offset: 0.24 },
            { opacity: 0, transform: `translateY(${dist}px)` },
          ];
          ghost.animate(frames, { ...timing, direction: state.merged ? "normal" : "reverse" }).finished.then(
            () => ghost.remove(),
            () => ghost.remove(),
          );
        }
      }
    }
    $("qanswer").animate([{ opacity: 0.68 }, { opacity: 1 }], { duration: 300 });
  }
  function selectRoom(i) {
    selected = i;
    track = true;
    if (mode === "merge" && homes[i].rent != null) state.price = homes[i].rent;
    if (mode === "prune") {
      const { marks, W } = distance(2);
      state.query = Array.from({ length: state.b + 1 }, (_, j) => query(marks, (j * W) / state.b).i).indexOf(i);
    }
  }
  function selectRank() {
    const { marks, W } = distance(2);
    selected = query(marks, (state.query * W) / state.b).i;
  }
  root.addEventListener("click", (event) => {
    const target = event.target.closest("button[data-action]");
    if (!target) return;
    const { action, val } = target.dataset;
    if (action === "merge") state.merged = !state.merged;
    else if (action === "room") selectRoom(+val);
    else {
      state[action] = action === "feature" ? val : +val;
      if (action === "feature" || action === "eps") state.cut = null;
      if (action === "price") selected = homes.findIndex((r) => r.rent === state.price);
      if (action === "b") state.query = Math.floor(state.b / 2);
      if (action === "query" || action === "b") selectRank();
    }
    draw(true, action === "merge");
  });
  $("records").onclick = (event) => {
    const target = event.target.closest("[data-pick]");
    if (target) {
      selectRoom(+target.dataset.pick);
      $("dialog").close();
      draw(true);
    }
  };
  $("reset").onclick = () => {
    state = defaults();
    track = false;
    selected = mode === "rank" ? 4 : 0;
    if (mode === "prune") selectRank();
    draw(true);
  };
  if (mode === "prune") {
    if (params.has("room")) selectRoom(selected);
    else selectRank();
  }
  draw();
})();
