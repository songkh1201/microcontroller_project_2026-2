// 조종석 화면 그리기
//   맑은 하늘 + 구름 바다, 얇은 옆 기둥, 아래쪽 계기판.  위쪽은 가리지 않는다.
//   앞유리 가운데에 3 x 3 칸 (나는 항상 가운데 칸).

const R = {
  clouds: [],
  objDraw: {}, // 물체 종류별 그리기 함수 (M 운석, E 적, ...)

  init() {
    // 구름: 가로 0~1 (한 바퀴), 세로는 하늘 쪽 0~1, 깊이 0.3~1
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 14; i++) {
      this.clouds.push({ x: rnd(), y: rnd(), d: 0.3 + rnd() * 0.7, w: 0.6 + rnd() * 0.8 });
    }
  },

  // 화면 크기에 따른 기준값
  geom(W, H) {
    const cell = Math.min(W * 0.17, H * 0.2);
    return { W, H, cx: W / 2, cy: H * 0.4, cell, dashY: H * 0.8 };
  },

  // 상대 위치 (칸 단위) + 다가온 정도 p (0 멀리 ~ 1 도착) -> 화면 좌표, 크기
  //   멀리 있어도 어느 칸인지 알아보도록 위치는 조금만 가운데로 모은다 (s = 0.7 ~ 1)
  project(G, x, y, p) {
    const s = 0.7 + 0.3 * p;
    return { X: G.cx + x * G.cell * s, Y: G.cy - y * G.cell * s, r: G.cell * (0.08 + 0.34 * p * p), s };
  },

  draw(ctx, W, H, S, now) {
    const G = this.geom(W, H);
    ctx.save();
    this.drawSky(ctx, G, S, now);
    ctx.restore();

    this.drawGrid(ctx, G, S);
    for (const o of S.objs) if (this.objDraw[o.t]) this.objDraw[o.t](ctx, G, o, S, now);
    if (this.drawGlass) this.drawGlass(ctx, G, S, now);
    this.drawReticle(ctx, G, S);
    this.drawCockpit(ctx, G, S, now);
    this.drawOverlay(ctx, G, S, now);
  },

  drawSky(ctx, G, S, now) {
    const { W, H } = G;
    // 좌우로 움직이면 살짝 기울고, 위아래로 움직이면 수평선이 살짝 움직인다
    const bank = S.bank * 0.07;
    const horizon = H * 0.56 + S.pitch * H * 0.05;

    ctx.translate(W / 2, horizon);
    ctx.rotate(bank);
    ctx.translate(-W / 2, -horizon);

    const big = W * 2;
    const sky = ctx.createLinearGradient(0, horizon - H * 1.2, 0, horizon);
    sky.addColorStop(0, "#0d5cc4");
    sky.addColorStop(0.55, "#3f9be8");
    sky.addColorStop(1, "#d6eeff");
    ctx.fillStyle = sky;
    ctx.fillRect(-big, horizon - H * 2, W + big * 2, H * 2);

    // 해
    const sun = ctx.createRadialGradient(W * 0.78, H * 0.16, 0, W * 0.78, H * 0.16, H * 0.35);
    sun.addColorStop(0, "rgba(255,255,240,0.95)");
    sun.addColorStop(0.08, "rgba(255,255,230,0.6)");
    sun.addColorStop(1, "rgba(255,255,230,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(-big, horizon - H * 2, W + big * 2, H * 2);

    // 구름 바다 (수평선 아래)
    const sea = ctx.createLinearGradient(0, horizon, 0, horizon + H);
    sea.addColorStop(0, "#eef6ff");
    sea.addColorStop(0.4, "#c9e0f5");
    sea.addColorStop(1, "#8fb7dc");
    ctx.fillStyle = sea;
    ctx.fillRect(-big, horizon, W + big * 2, H * 2);

    // 떠 있는 구름 : 내가 움직인 만큼 반대로 흘러감 (가까운 구름일수록 많이)
    for (const c of this.clouds) {
      const span = W * 1.6;
      let x = ((c.x * span - S.camX * 0.25 * c.d * G.cell) % span + span) % span - W * 0.3;
      const y = horizon - H * (0.08 + 0.5 * c.y) * c.d + S.camY * 0.04 * c.d * G.cell % (H * 0.5);
      this.puff(ctx, x, y, G.cell * 0.7 * c.w * c.d, 0.45 + 0.35 * c.d);
    }
    // 수평선 근처 구름 띠
    for (let i = 0; i < 9; i++) {
      const span = W * 1.4;
      const x = ((i / 9) * span - S.camX * 0.05 * G.cell) % span;
      this.puff(ctx, (x + span) % span - W * 0.2, horizon + H * 0.015, G.cell * 1.3, 0.9);
    }
  },

  puff(ctx, x, y, r, a) {
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.ellipse(x - r * 0.45, y + r * 0.05, r * 0.5, r * 0.24, 0, 0, Math.PI * 2);
    ctx.ellipse(x + r * 0.4, y - r * 0.1, r * 0.55, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  },

  // 앞유리 HUD : 3 x 3 칸
  drawGrid(ctx, G) {
    const { cx, cy, cell } = G;
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const o = (i - 1.5) * cell;
      ctx.moveTo(cx - 1.5 * cell, cy + o);
      ctx.lineTo(cx + 1.5 * cell, cy + o);
      ctx.moveTo(cx + o, cy - 1.5 * cell);
      ctx.lineTo(cx + o, cy + 1.5 * cell);
    }
    this.hudStroke(ctx, 1.5, 0.45);
  },

  // 밝은 구름 위에서도 보이게 어두운 테두리를 먼저 긋고 초록 선을 긋는다
  hudStroke(ctx, w, a) {
    ctx.lineWidth = w + 2.5;
    ctx.strokeStyle = `rgba(0,40,30,${a * 0.6})`;
    ctx.stroke();
    ctx.lineWidth = w;
    ctx.strokeStyle = `rgba(60,255,160,${a + 0.25})`;
    ctx.stroke();
  },

  // 가운데 조준선 (내 위치)
  drawReticle(ctx, G) {
    const { cx, cy, cell } = G;
    const k = cell * 0.12;
    ctx.beginPath();
    ctx.arc(cx, cy, k * 0.5, 0, Math.PI * 2);
    ctx.moveTo(cx - k * 2.6, cy);
    ctx.lineTo(cx - k, cy);
    ctx.moveTo(cx + k, cy);
    ctx.lineTo(cx + k * 2.6, cy);
    ctx.moveTo(cx, cy + k);
    ctx.lineTo(cx, cy + k * 1.8);
    this.hudStroke(ctx, 2.5, 0.75);
    // 총구 위치 표시 (±0.3칸)
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + s * 0.3 * cell, cy, 4, 0, Math.PI * 2);
      this.hudStroke(ctx, 2, 0.7);
    }
  },

  drawCockpit(ctx, G, S, now) {
    const { W, H, dashY } = G;

    // 옆 기둥 (얇게, 위는 열어 둠)
    ctx.fillStyle = "#0c0f13";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W * 0.03, 0);
    ctx.lineTo(W * 0.1, dashY);
    ctx.lineTo(0, dashY);
    ctx.closePath();
    ctx.moveTo(W, 0);
    ctx.lineTo(W * 0.97, 0);
    ctx.lineTo(W * 0.9, dashY);
    ctx.lineTo(W, dashY);
    ctx.closePath();
    ctx.fill();

    // 계기판
    const dash = ctx.createLinearGradient(0, dashY - H * 0.06, 0, H);
    dash.addColorStop(0, "#2a3038");
    dash.addColorStop(0.15, "#161a20");
    dash.addColorStop(1, "#08090b");
    ctx.fillStyle = dash;
    ctx.beginPath();
    ctx.moveTo(0, dashY + H * 0.02);
    ctx.quadraticCurveTo(W / 2, dashY - H * 0.08, W, dashY + H * 0.02);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, dashY + H * 0.02);
    ctx.quadraticCurveTo(W / 2, dashY - H * 0.08, W, dashY + H * 0.02);
    ctx.stroke();

    const top = dashY + H * 0.01;
    const h = H - top - H * 0.03;
    this.mfdLeft(ctx, W * 0.2, top, W * 0.22, h, S);
    this.mfdCenter(ctx, W * 0.44, top - H * 0.02, W * 0.12, h + H * 0.02, S);
    this.mfdRight(ctx, W * 0.58, top, W * 0.22, h, S, now);
  },

  screen(ctx, x, y, w, h) {
    ctx.fillStyle = "#05080a";
    ctx.strokeStyle = "#3a434d";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();
  },

  hpColor(hp) {
    if (hp <= 4) return "#ff4040";
    if (hp <= 8) return "#ffd23a";
    return "#3dff7a";
  },

  mfdLeft(ctx, x, y, w, h, S) {
    this.screen(ctx, x, y, w, h);
    const f = h * 0.16;
    ctx.font = `bold ${f}px Consolas, monospace`;
    ctx.fillStyle = "#9fe";
    ctx.textBaseline = "top";
    ctx.fillText("HP", x + w * 0.05, y + h * 0.1);
    // HP 16칸
    const n = 16, gx = x + w * 0.2, gw = w * 0.75, seg = gw / n;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i < S.hp ? this.hpColor(S.hp) : "#1b2328";
      ctx.fillRect(gx + i * seg + 1, y + h * 0.1, seg - 2, f);
    }
    ctx.fillStyle = "#9fe";
    ctx.fillText(`난이도 ${S.diff}`, x + w * 0.05, y + h * 0.42);
    ctx.fillStyle = S.spd === 2 ? "#ffe27a" : "#9fe";
    ctx.fillText(`배속 ${S.spd}×`, x + w * 0.55, y + h * 0.42);
    ctx.fillStyle = "#9fe";
    ctx.fillText(`습도 ${S.hum < 0 ? "--" : (S.hum / 10).toFixed(1) + "%"}`, x + w * 0.05, y + h * 0.7);
  },

  mfdCenter(ctx, x, y, w, h, S) {
    this.screen(ctx, x, y, w, h);
    ctx.fillStyle = "#cfe";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = `${h * 0.12}px Consolas, monospace`;
    ctx.fillText("SCORE", x + w / 2, y + h * 0.1);
    ctx.font = `bold ${h * 0.22}px Consolas, monospace`;
    ctx.fillText(String(S.score), x + w / 2, y + h * 0.28);
    ctx.font = `${h * 0.12}px Consolas, monospace`;
    const names = { R: "대기", P: "비행 중", Z: "일시정지", G: "게임 오버" };
    ctx.fillText(names[S.st] || "-", x + w / 2, y + h * 0.66);
    ctx.textAlign = "left";
  },

  // 오른쪽 화면 : 3 x 3 레이더
  mfdRight(ctx, x, y, w, h, S, now) {
    this.screen(ctx, x, y, w, h);
    const size = h * 0.8, rx = x + (w - size) / 2, ry = y + h * 0.1, c = size / 3;
    ctx.strokeStyle = "rgba(110,255,180,0.4)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(rx, ry + i * c);
      ctx.lineTo(rx + size, ry + i * c);
      ctx.moveTo(rx + i * c, ry);
      ctx.lineTo(rx + i * c, ry + size);
      ctx.stroke();
    }
    ctx.fillStyle = "#6fc";
    ctx.beginPath();
    ctx.arc(rx + size / 2, ry + size / 2, c * 0.14, 0, Math.PI * 2);
    ctx.fill();
    if (this.radarDraw) this.radarDraw(ctx, rx + size / 2, ry + size / 2, c, S, now);
  },

  panel(ctx, G, lines) {
    const { cx, cy, cell } = G;
    const w = cell * 3.4, h = cell * (0.5 + lines.length * 0.36);
    ctx.fillStyle = "rgba(4,16,24,0.72)";
    ctx.strokeStyle = "rgba(120,255,190,0.6)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 14);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    lines.forEach((l, i) => {
      ctx.font = `${l.bold ? "bold " : ""}${cell * l.size}px "Malgun Gothic", sans-serif`;
      ctx.fillStyle = l.color || "#e6fff4";
      ctx.fillText(l.text, cx, cy - h / 2 + cell * 0.42 + i * cell * 0.36);
    });
    ctx.textAlign = "left";
  },

  drawOverlay(ctx, G, S) {
    if (!S.connected) {
      this.panel(ctx, G, [
        { text: "SPACE PAD", size: 0.3, bold: true },
        { text: "오른쪽 위 [컨트롤러 연결] 을 누르세요", size: 0.15 },
      ]);
      return;
    }
    if (S.st === "R") {
      this.panel(ctx, G, [
        { text: "SPACE PAD", size: 0.3, bold: true },
        { text: `난이도  ◀  ${S.diff}  ▶`, size: 0.24, bold: true, color: "#ffe27a" },
        { text: "가변저항을 돌려 난이도를 고르세요", size: 0.14 },
        { text: "총 버튼 두 개를 함께 누르거나 [시작] / Enter", size: 0.14 },
      ]);
    } else if (S.st === "Z") {
      this.panel(ctx, G, [
        { text: "일시정지", size: 0.3, bold: true, color: "#ffe27a" },
        { text: "[계속] 또는 P / 스페이스", size: 0.15 },
      ]);
    } else if (S.st === "G") {
      this.panel(ctx, G, [
        { text: "GAME OVER", size: 0.3, bold: true, color: "#ff6a5a" },
        { text: `점수 ${S.score}`, size: 0.22, bold: true },
        { text: "총 버튼 두 개를 함께 누르거나 [재시작] / R", size: 0.14 },
      ]);
    }
    if (S.stale) {
      this.panel(ctx, G, [
        { text: "신호 없음", size: 0.28, bold: true, color: "#ff8a6a" },
        { text: "USB 케이블과 컨트롤러 전원을 확인하세요", size: 0.14 },
      ]);
    }
    if (S.toast && performance.now() < S.toast.until) {
      ctx.font = `${G.cell * 0.13}px "Malgun Gothic", sans-serif`;
      ctx.textAlign = "center";
      const w = ctx.measureText(S.toast.text).width + G.cell * 0.3;
      ctx.fillStyle = "rgba(90,10,10,0.85)";
      ctx.beginPath();
      ctx.roundRect(G.cx - w / 2, G.H * 0.12, w, G.cell * 0.26, 8);
      ctx.fill();
      ctx.fillStyle = "#ffe";
      ctx.textBaseline = "middle";
      ctx.fillText(S.toast.text, G.cx, G.H * 0.12 + G.cell * 0.13);
      ctx.textAlign = "left";
    }
  },
};

R.init();
