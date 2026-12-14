// 조종석 : 전투기형 캐노피 (V 자 기둥), 육각 계기판 + 비스듬한 화면 3개, 아래 측면 콘솔
//   사용자가 고른 참고 이미지의 '구성과 분위기' (기둥 배치, 화면 3개, 어두운 금속 + 청록 띠 + 붉은 등) 만 따르고
//   그림은 모두 코드로 새로 그렸다 (참고 이미지 자체는 쓰지 않음).
//   움직이지 않는 몸체는 화면 크기가 바뀔 때 한 번만 그리고, 화면 3개와 등만 매 프레임 그린다.
//   붉은 등 = 릴레이 운석 경고 LED, 노란 등 = 이동 버튼 LED (컨트롤러와 같이 켜짐)

const Cockpit = {
  layer: null,
  key: "",

  // 화면 3개의 모양 (비율 좌표) : 왼쪽 / 오른쪽은 바깥으로 기울어진 사다리꼴
  shapes(G) {
    const { W, H } = G;
    const P = (pts) => pts.map(([x, y]) => [x * W, y * H]);
    return {
      L: P([[0.262, 0.792], [0.372, 0.758], [0.392, 0.912], [0.302, 0.94]]),
      C: P([[0.402, 0.756], [0.598, 0.756], [0.592, 0.928], [0.408, 0.928]]),
      R: P([[0.628, 0.758], [0.738, 0.792], [0.698, 0.94], [0.608, 0.912]]),
    };
  },

  bbox(pts) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, pts };
  },

  rects(G) {
    const s = this.shapes(G);
    return { L: this.bbox(s.L), C: this.bbox(s.C), R: this.bbox(s.R) };
  },

  poly(g, pts) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
  },

  // 어두운 금속 : 위가 살짝 밝고 아래로 어두움
  metal(g, x0, y0, x1, y1, k = 1) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, `rgb(${58 * k},${63 * k},${70 * k})`);
    gr.addColorStop(0.35, `rgb(${30 * k},${33 * k},${38 * k})`);
    gr.addColorStop(1, `rgb(${10 * k},${11 * k},${13 * k})`);
    return gr;
  },

  // 판 하나 : 채우고, 위쪽 모서리에 빛, 둘레에 어두운 홈
  plate(g, pts, u, k = 1, lit = [0]) {
    const b = this.bbox(pts);
    this.poly(g, pts);
    g.fillStyle = this.metal(g, b.x, b.y, b.x + b.w * 0.3, b.y + b.h, k);
    g.fill();
    g.strokeStyle = "rgba(0,0,0,0.85)";
    g.lineWidth = 2 * u;
    g.stroke();
    g.strokeStyle = "rgba(200,215,230,0.35)"; // 빛 받는 모서리
    g.lineWidth = 1.3 * u;
    for (const i of lit) {
      const a = pts[i], c = pts[(i + 1) % pts.length];
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(c[0], c[1]);
      g.stroke();
    }
  },

  // 빛나는 청록 띠
  strip(g, x0, y0, x1, y1, u, w = 2) {
    g.save();
    g.globalCompositeOperation = "lighter";
    g.strokeStyle = "rgba(60,230,220,0.9)";
    g.shadowColor = "rgba(60,230,220,1)";
    g.shadowBlur = 8 * u;
    g.lineWidth = w * u;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
    g.restore();
  },

  // 긁힘과 얼룩 (판 위에만)
  grime(g, pts, nz, n, u) {
    const b = this.bbox(pts);
    g.save();
    this.poly(g, pts);
    g.clip();
    for (let i = 0; i < n; i++) {
      g.fillStyle = nz.rnd() < 0.5 ? `rgba(255,255,255,${nz.rnd() * 0.04})` : `rgba(0,0,0,${nz.rnd() * 0.15})`;
      g.fillRect(b.x + nz.rnd() * b.w, b.y + nz.rnd() * b.h, (1 + nz.rnd() * 3) * u, 1 * u);
    }
    g.restore();
  },

  build(G) {
    const { W, H } = G;
    const u = Math.min(W, H) / 600;
    const nz = Noise.make(77);

    // ── 기둥 (가까이 있어서 살짝 흐리게 : 별도 캔버스에 그려 blur) ──
    const fc = document.createElement("canvas");
    fc.width = W;
    fc.height = H;
    const f = fc.getContext("2d");
    for (const s of [-1, 1]) {
      const X = (x) => (s < 0 ? x * W : W - x * W);
      // 계기판 옆에서 위쪽 모서리로 올라가는 굵은 기둥
      const beam = [[X(0.255), 0.745 * H], [X(0.205), 0.75 * H], [X(-0.02), 0.2 * H], [X(0.03), 0.16 * H]];
      this.plate(f, beam, u, 1.1, [2]);
      this.grime(f, beam, nz, 400, u);
      // 기둥 안쪽 면 (두께감)
      const inner = [[X(0.255), 0.745 * H], [X(0.03), 0.16 * H], [X(0.045), 0.17 * H], [X(0.265), 0.735 * H]];
      this.poly(f, inner);
      f.fillStyle = "#0c0e11";
      f.fill();
      this.strip(f, X(0.235), 0.70 * H, X(0.19), 0.6 * H, u); // 안쪽 청록 띠
      // 기둥 가운데의 등 받침 (붉은 경고등이 달림)
      const blk = [[X(0.115), 0.4 * H], [X(0.165), 0.47 * H], [X(0.13), 0.53 * H], [X(0.08), 0.46 * H]];
      this.plate(f, blk, u, 1.35, [0, 3]);
      // 위쪽 테두리 보 (화면 위 모서리에서 가운데로)
      const top = [[X(-0.01), 0.0], [X(0.5), 0.0], [X(0.5), 0.035 * H], [X(-0.01), 0.1 * H]];
      this.plate(f, top, u, 0.8, [2]);
    }
    // 위쪽 가운데 등 (꺼진 청록 등)
    f.save();
    f.globalCompositeOperation = "lighter";
    const tg = f.createRadialGradient(W / 2, 0.035 * H, 0, W / 2, 0.035 * H, 40 * u);
    tg.addColorStop(0, "rgba(80,240,200,0.35)");
    tg.addColorStop(1, "rgba(80,240,200,0)");
    f.fillStyle = tg;
    f.fillRect(W / 2 - 40 * u, 0, 80 * u, 0.1 * H);
    f.restore();

    // ── 아래 측면 콘솔 (양쪽 아래 구석) ──
    for (const s of [-1, 1]) {
      const X = (x) => (s < 0 ? x * W : W - x * W);
      const sill = [[X(0.0), 0.78 * H], [X(0.205), 0.75 * H], [X(0.3), 1.0 * H], [X(0.0), 1.0 * H]];
      this.plate(f, sill, u, 1.0, [0, 1]);
      this.grime(f, sill, nz, 500, u);
      this.strip(f, X(0.02), 0.805 * H, X(0.19), 0.775 * H, u, 1.6);
      // 콘솔 위 작은 판과 스위치
      const pad = [[X(0.03), 0.86 * H], [X(0.17), 0.84 * H], [X(0.19), 0.93 * H], [X(0.04), 0.96 * H]];
      this.plate(f, pad, u, 0.7, [0]);
      for (let i = 0; i < 5; i++) {
        const x = X(0.05 + i * 0.025), y = (0.885 + i * -0.003) * H;
        f.fillStyle = "#07080a";
        f.fillRect(x - 4 * u, y - 3 * u, 8 * u, 6 * u);
        f.fillStyle = ["#1f3a35", "#3a1c1c", "#1f3a35", "#333", "#1f2f3a"][i];
        f.fillRect(x - 3 * u, y - 2 * u, 6 * u, 3 * u);
      }
    }

    // ── 계기판 몸체 (가운데 육각 틀) ──
    const body = [[0.235 * W, 0.8 * H], [0.29 * W, 0.735 * H], [0.38 * W, 0.718 * H], [0.62 * W, 0.718 * H], [0.71 * W, 0.735 * H], [0.765 * W, 0.8 * H], [0.73 * W, 0.97 * H], [0.27 * W, 0.97 * H]];
    this.plate(f, body, u, 1.05, [0, 1, 2, 3, 4]);
    this.grime(f, body, nz, 700, u);
    // 계기판 아래 어두운 다리 공간과 조종간
    f.fillStyle = "#050607";
    this.poly(f, [[0.3 * W, 0.97 * H], [0.7 * W, 0.97 * H], [0.68 * W, H], [0.32 * W, H]]);
    f.fill();
    f.fillStyle = "#16191d";
    f.fillRect(W / 2 - 8 * u, 0.955 * H, 16 * u, 0.05 * H);
    f.fillStyle = "#3a0d10";
    f.fillRect(W / 2 - 5 * u, 0.965 * H, 10 * u, 6 * u);

    // 화면 테두리 (청록 가장자리 빛)
    const sh = this.shapes(G);
    for (const k of ["L", "C", "R"]) {
      const pts = sh[k];
      f.save();
      this.poly(f, pts);
      f.strokeStyle = "#020304";
      f.lineWidth = 7 * u;
      f.stroke();
      f.restore();
      f.save();
      f.globalCompositeOperation = "lighter";
      this.poly(f, pts);
      f.strokeStyle = "rgba(70,230,215,0.35)";
      f.lineWidth = 1.2 * u;
      f.stroke();
      f.restore();
    }
    // 계기판 아래쪽 청록 띠 2개 + 작은 붉은 표시등
    this.strip(f, 0.31 * W, 0.955 * H, 0.38 * W, 0.94 * H, u, 1.4);
    this.strip(f, 0.69 * W, 0.955 * H, 0.62 * W, 0.94 * H, u, 1.4);
    for (const x of [0.47, 0.49, 0.51, 0.53]) {
      f.fillStyle = "#5a1414";
      f.beginPath();
      f.arc(x * W, 0.945 * H, 2 * u, 0, Math.PI * 2);
      f.fill();
    }

    // HUD 투영기 : 계기판 위 가운데 가는 기둥 2개와 옅은 유리
    f.save();
    this.poly(f, [[0.445 * W, 0.718 * H], [0.555 * W, 0.718 * H], [0.545 * W, 0.678 * H], [0.455 * W, 0.678 * H]]);
    f.fillStyle = "rgba(120,200,210,0.07)";
    f.fill();
    f.strokeStyle = "rgba(20,22,26,0.95)";
    f.lineWidth = 2.2 * u;
    f.stroke();
    f.restore();
    for (const s of [-1, 1]) {
      f.strokeStyle = "#1a1d21";
      f.lineWidth = 3.5 * u;
      f.lineCap = "round";
      f.beginPath();
      f.moveTo(W / 2 + s * 0.022 * W, 0.718 * H);
      f.quadraticCurveTo(W / 2 + s * 0.018 * W, 0.69 * H, W / 2 + s * 0.012 * W, 0.665 * H);
      f.stroke();
    }

    // 몸체 전체를 아주 살짝 흐리게 (가까운 물체 초점 흐림) 하고 결과 캔버스에 붙임
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");
    g.filter = `blur(${Math.max(0.6, 0.9 * u)}px)`;
    g.drawImage(fc, 0, 0);
    g.filter = "none";

    this.layer = c;
    this.key = W + "x" + H;
    this.u = u;
  },

  // 화면 바탕 : 짙은 청록 유리, 세로 줄무늬, 글자 빛
  screenStart(ctx, r, tint) {
    ctx.save();
    this.poly(ctx, r.pts);
    ctx.clip();
    ctx.fillStyle = "#010401";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    const gr = ctx.createRadialGradient(r.x + r.w / 2, r.y + r.h * 0.45, 0, r.x + r.w / 2, r.y + r.h / 2, r.w * 0.7);
    gr.addColorStop(0, `rgba(${tint},0.04)`);
    gr.addColorStop(1, `rgba(${tint},0.01)`);
    ctx.fillStyle = gr;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = `rgba(${tint},0.03)`; // 세로 줄무늬
    for (let x = r.x; x < r.x + r.w; x += 3) ctx.fillRect(x, r.y, 1, r.h);
    ctx.shadowColor = `rgba(${tint},0.9)`;
    ctx.shadowBlur = 6;
  },

  screenEnd(ctx, r) {
    ctx.shadowBlur = 0;
    // 유리 반사 (위쪽 대각선으로 옅게)
    const rg = ctx.createLinearGradient(r.x, r.y, r.x + r.w * 0.6, r.y + r.h);
    rg.addColorStop(0, "rgba(255,255,255,0.06)");
    rg.addColorStop(0.4, "rgba(255,255,255,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.restore();
  },

  lamp(ctx, x, y, r, on, color) {
    ctx.fillStyle = "#0a0b0d";
    ctx.beginPath();
    ctx.roundRect(x - r * 1.8, y - r * 1.1, r * 3.6, r * 2.2, r * 0.6);
    ctx.fill();
    ctx.fillStyle = on ? color : "rgba(70,40,35,0.9)";
    if (on) {
      ctx.shadowColor = color;
      ctx.shadowBlur = r * 4;
    }
    ctx.beginPath();
    ctx.roundRect(x - r * 1.3, y - r * 0.6, r * 2.6, r * 1.2, r * 0.4);
    ctx.fill();
    ctx.shadowBlur = 0;
  },

  // 왼쪽 : 전술 레이더
  radar(ctx, r, S, now) {
    const T = "20,238,20"; // 원래 모델 모니터처럼 단색 초록 (0,239,0)
    this.screenStart(ctx, r, T);
    const cx = r.x + r.w * 0.52, cy = r.y + r.h * 0.55, R = Math.min(r.w, r.h) * 0.36;
    ctx.strokeStyle = `rgba(${T},0.55)`;
    ctx.lineWidth = 1;
    for (const k of [1, 0.66, 0.33]) {
      ctx.beginPath();
      ctx.arc(cx, cy, R * k, 0, Math.PI * 2);
      ctx.stroke();
    }
    const c = R / 1.6;
    ctx.strokeStyle = `rgba(${T},0.2)`;
    ctx.beginPath();
    for (const o of [-1.5, -0.5, 0.5, 1.5]) {
      ctx.moveTo(cx + o * c, cy - 1.5 * c);
      ctx.lineTo(cx + o * c, cy + 1.5 * c);
      ctx.moveTo(cx - 1.5 * c, cy + o * c);
      ctx.lineTo(cx + 1.5 * c, cy + o * c);
    }
    ctx.stroke();
    const a = (now / 1400) % (Math.PI * 2);
    if (ctx.createConicGradient) {
      const sw = ctx.createConicGradient(a, cx, cy);
      sw.addColorStop(0, `rgba(${T},0.35)`);
      sw.addColorStop(0.12, `rgba(${T},0)`);
      sw.addColorStop(1, `rgba(${T},0)`);
      ctx.fillStyle = sw;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const o of S.objs) {
      const x = o.n[0] / 100, y = o.n[1] / 100;
      if (Math.abs(x) > 1.6 || Math.abs(y) > 1.6) continue;
      const X = cx + x * c, Y = cy - y * c;
      if (o.t === "M") {
        ctx.fillStyle = Math.floor(now / 200) % 2 ? "#ff6a3a" : "#ffb03a";
        ctx.beginPath();
        ctx.arc(X, Y, 1.5 + 3 * (o.n[2] / 100), 0, Math.PI * 2);
        ctx.fill();
      } else if (o.t === "E") {
        ctx.fillStyle = "#ff4a4a";
        ctx.beginPath();
        ctx.moveTo(X, Y + 5);
        ctx.lineTo(X - 5, Y - 4);
        ctx.lineTo(X + 5, Y - 4);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.fillStyle = `rgb(${T})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `bold ${Math.min(r.h * 0.085, r.w * 0.1)}px Consolas, monospace`;
    ctx.textBaseline = "top";
    ctx.fillText("TACTICAL", r.x + r.w * 0.3, r.y + r.h * 0.12);
    this.screenEnd(ctx, r);
  },

  // 가운데 : 조준 원 + 선체 (HP) 막대 + 점수
  hull(ctx, r, S) {
    const T = "20,238,20"; // 원래 모델 모니터처럼 단색 초록 (0,239,0)
    this.screenStart(ctx, r, T);
    const cx = r.x + r.w / 2, cy = r.y + r.h * 0.58, R = r.h * 0.24;
    const ty = r.y + r.h * 0.2; // 윗줄 글자 : 아치 틀 윗모서리가 비스듬히 깎여 있어 조금 내림
    const col = S.hp <= 4 ? "#ff3b30" : S.hp <= 8 ? "#ffd23a" : "#18ee18";
    // HP 고리 16칸
    ctx.lineWidth = r.h * 0.055;
    for (let i = 0; i < 16; i++) {
      const a0 = -Math.PI / 2 + (i / 16) * Math.PI * 2 + 0.05, a1 = a0 + (Math.PI * 2) / 16 - 0.1;
      ctx.strokeStyle = i < S.hp ? col : "rgba(20,70,20,0.6)";
      ctx.shadowColor = i < S.hp ? col : "transparent";
      ctx.beginPath();
      ctx.arc(cx, cy, R, a0, a1);
      ctx.stroke();
    }
    // 가로 조준선
    ctx.shadowColor = `rgba(${T},0.9)`;
    ctx.strokeStyle = `rgba(${T},0.6)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(r.x + r.w * 0.08, cy);
    ctx.lineTo(cx - R * 1.25, cy);
    ctx.moveTo(cx + R * 1.25, cy);
    ctx.lineTo(r.x + r.w * 0.92, cy);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#8dff7d";
    ctx.font = `bold ${r.h * 0.16}px Consolas, monospace`;
    ctx.fillText(String(S.score), cx, cy);
    ctx.textBaseline = "top";
    ctx.font = `bold ${r.h * 0.075}px Consolas, monospace`;
    ctx.textAlign = "left";
    ctx.fillStyle = `rgba(${T},0.6)`;
    ctx.fillText("HULL", r.x + r.w * 0.1, ty);
    ctx.fillStyle = `rgb(${T})`;
    ctx.fillText(`${S.hp}/16`, r.x + r.w * 0.23, ty);
    const names = { R: "STANDBY", P: "ENGAGED", Z: "PAUSED", G: "DESTROYED" };
    ctx.textAlign = "right";
    ctx.fillText(names[S.st] || "-", r.x + r.w * 0.9, ty);
    ctx.textAlign = "center";
    ctx.fillStyle = `rgba(${T},0.7)`;
    ctx.fillText("SCORE", cx, r.y + r.h * 0.86);
    ctx.textAlign = "left";
    this.screenEnd(ctx, r);
  },

  // 오른쪽 : 시스템 (난이도, 배속, 습도, 앞유리, 적 방향)
  status(ctx, r, S) {
    const T = "20,238,20"; // 원래 모델 모니터처럼 단색 초록 (0,239,0)
    this.screenStart(ctx, r, T);
    const fs = Math.min(r.h * 0.085, r.w * 0.085);
    const x = r.x + r.w * 0.2;
    ctx.font = `bold ${fs}px Consolas, monospace`;
    ctx.textBaseline = "top";
    ctx.fillStyle = `rgb(${T})`;
    ctx.fillText("SYSTEMS", x, r.y + r.h * 0.09);
    // 조도센서 : 밤이면 NIGHT, 낮이면 DAY (모르면 표시 안 함)
    if (S.lux >= 0) {
      ctx.font = `${fs * 0.8}px Consolas, monospace`;
      ctx.textAlign = "right";
      ctx.fillStyle = S.dark ? "#ffd27a" : `rgba(${T},0.6)`;
      ctx.fillText(S.dark ? "☾ NIGHT" : "DAY", r.x + r.w * 0.86, r.y + r.h * 0.1);
      ctx.textAlign = "left";
    }
    ctx.font = `${fs}px Consolas, monospace`;
    let y = r.y + r.h * 0.24;
    const row = (label, val, color) => {
      ctx.fillStyle = `rgba(${T},0.7)`;
      ctx.fillText(label, x, y);
      ctx.fillStyle = color || "#8dff7d";
      ctx.fillText(val, x + r.w * 0.3, y);
      y += fs * 1.45;
    };
    row("LVL", "■".repeat(S.diff) + "□".repeat(5 - S.diff));
    row("SPD", S.spd === 2 ? "2x ▶▶" : "1x ▶", S.spd === 2 ? "#b8ff9a" : null);
    row("HUM", S.hum < 0 ? "--" : (S.hum / 10).toFixed(1) + "%");
    row("GLS", S.smudge > 0 ? `${S.smudge}%` : "CLEAR", S.smudge > 0 ? "#ffb05a" : "#18ee18");
    // 적 방향 (서보 화살표와 같은 뜻) : 점선 상자 안의 바늘
    const e = S.objs.find((o) => o.t === "E");
    const ax = r.x + r.w * 0.55, ay = r.y + r.h * 0.86, ar = r.h * 0.11;
    ctx.strokeStyle = `rgba(${T},0.45)`;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(ax, ay, ar, Math.PI, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    if (e) {
      const ang = Math.max(-1, Math.min(1, e.n[0] / 150)) * (Math.PI / 3);
      ctx.strokeStyle = "#ff5a4a";
      ctx.shadowColor = "#ff5a4a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + Math.sin(ang) * ar, ay - Math.cos(ang) * ar);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    this.screenEnd(ctx, r);
  },
};

// ── render.js 의 그리기 함수를 바꿔 끼움 ──────────────────

R.drawCockpit = function (ctx, G, S, now) {
  const C3 = window.Cockpit3D;
  let rc;
  if (C3 && C3.frame(G.W, G.H)) {
    // 3D 모델 조종석 (cockpit3d.js) : 화면 비율에 맞춰 그린 한 장 + 모델 모니터 위치
    ctx.drawImage(C3.canvas, 0, 0, G.W, G.H);
    rc = C3.screens;
    Cockpit.u = Math.min(G.W, G.H) / 600;
  } else {
    if (Cockpit.key !== G.W + "x" + G.H) Cockpit.build(G);
    ctx.drawImage(Cockpit.layer, 0, 0);
    rc = Cockpit.rects(G);
  }
  Cockpit.radar(ctx, rc.L, S, now);
  Cockpit.hull(ctx, rc.C, S);
  Cockpit.status(ctx, rc.R, S, now);

  // 컨트롤러 LED 와 같이 켜지는 등
  //   빨강 = 운석 경고 (릴레이) : 양쪽 기둥의 등 받침에
  //   노랑 = 이동 버튼 : 양쪽 아래 콘솔에
  const u = Cockpit.u;
  const { W, H } = G;
  const meteor = S.st === "P" && S.objs.some((o) => o.t === "M");
  const blink = meteor && Math.floor(now / 240) % 2 === 0;
  const play = S.st === "P";
  if (C3 && C3.ready) {
    // 3D 조종석 : 양쪽 모니터 위 한 줄에 붉은 등 1개 + 그 바깥쪽으로 노란 등 2개 (예전 2D 조종석처럼 한쪽에 노랑 2개)
    //   시행착오 : 노란 등을 모니터 옆 (바깥 0.35 높이) 에 1개씩 두었더니 잘 안 보였음
    const L = rc.L, Rr = rc.R;
    const ly = L.y - 7 * u, ry = Rr.y - 7 * u, lx = L.x + L.w * 0.5, rx = Rr.x + Rr.w * 0.5;
    Cockpit.lamp(ctx, lx, ly, 4 * u, blink, "#ff3a2a");
    Cockpit.lamp(ctx, rx, ry, 4 * u, blink, "#ff3a2a");
    for (const k of [1, 2]) {
      Cockpit.lamp(ctx, lx - k * 15 * u, ly, 3.5 * u, play && S.keys & 1, "#ffc83a");
      Cockpit.lamp(ctx, rx + k * 15 * u, ry, 3.5 * u, play && S.keys & 2, "#ffc83a");
    }
    return;
  }
  Cockpit.lamp(ctx, 0.122 * W, 0.465 * H, 4 * u, blink, "#ff3a2a");
  Cockpit.lamp(ctx, W - 0.122 * W, 0.465 * H, 4 * u, blink, "#ff3a2a");
  for (const [x, side] of [[0.07, 1], [0.11, 1], [0.89, 2], [0.93, 2]])
    Cockpit.lamp(ctx, x * W, 0.81 * H, 3.5 * u, play && S.keys & side, "#ffc83a");
};

// HUD : 3 x 3 칸은 모서리 표시만 (화면을 덜 가리게), 가운데 칸은 조금 더 진하게
R.drawGrid = function (ctx, G) {
  const { cx, cy, cell } = G;
  const k = cell * 0.12;
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.shadowColor = "rgba(90,255,190,0.8)";
  ctx.shadowBlur = 6;
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const x0 = cx + (i - 0.5) * cell + 4, y0 = cy + (j - 0.5) * cell + 4;
      const x1 = x0 + cell - 8, y1 = y0 + cell - 8;
      ctx.strokeStyle = i === 0 && j === 0 ? "rgba(120,255,200,0.55)" : "rgba(120,255,200,0.28)";
      ctx.beginPath();
      for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
        ctx.moveTo(x + sx * k, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + sy * k);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
};

R.drawReticle = function (ctx, G) {
  const { cx, cy, cell } = G;
  const k = cell * 0.1;
  ctx.save();
  ctx.strokeStyle = "rgba(140,255,210,0.95)";
  ctx.shadowColor = "rgba(90,255,190,0.9)";
  ctx.shadowBlur = 8;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, k * 0.45, 0, Math.PI * 2);
  ctx.moveTo(cx - k * 2.2, cy);
  ctx.lineTo(cx - k, cy);
  ctx.moveTo(cx + k, cy);
  ctx.lineTo(cx + k * 2.2, cy);
  ctx.moveTo(cx, cy - k * 1.6);
  ctx.lineTo(cx, cy - k * 0.9);
  ctx.stroke();
  // 총구 표시 (±0.3칸) : 작은 ⊢ ⊣ 모양
  for (const s of [-1, 1]) {
    const x = cx + s * 0.3 * cell;
    ctx.beginPath();
    ctx.moveTo(x, cy - k * 0.5);
    ctx.lineTo(x, cy + k * 0.5);
    ctx.moveTo(x, cy);
    ctx.lineTo(x - s * k * 0.4, cy);
    ctx.stroke();
  }
  ctx.restore();
};
