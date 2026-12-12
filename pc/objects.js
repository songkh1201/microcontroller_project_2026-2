// 물체 그리기 (운석, 적, 총알) 와 사건 효과

const FX = {
  flash: 0,       // 맞았을 때 붉은 번쩍임 (1 -> 0)
  enemyHit: 0,    // 적이 맞았을 때 붉게 (1 -> 0)
  banner: null,   // { text, color, until }
};

// 운석 : 멀리서 작게 나타나 5초 동안 커지며 다가온다
R.objDraw.M = (ctx, G, o) => {
  const x = o.n[0] / 100, y = o.n[1] / 100, p = o.n[2] / 100;
  const P = R.project(G, x, y, p);

  // 도착 1.5초 전부터 떨어질 칸을 붉게 표시
  if (p > 0.7) {
    const a = (p - 0.7) / 0.3;
    ctx.fillStyle = `rgba(255,60,40,${0.08 + 0.2 * a})`;
    ctx.fillRect(G.cx + (x - 0.5) * G.cell, G.cy - (y + 0.5) * G.cell, G.cell, G.cell);
  }

  // 불꽃 꼬리 (가까울수록 길게)
  const tail = P.r * (0.6 + p);
  const grad = ctx.createRadialGradient(P.X, P.Y, P.r * 0.4, P.X, P.Y, P.r + tail);
  grad.addColorStop(0, "rgba(255,170,60,0.7)");
  grad.addColorStop(1, "rgba(255,90,20,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(P.X, P.Y, P.r + tail, 0, Math.PI * 2);
  ctx.fill();

  // 바위
  const rock = ctx.createRadialGradient(P.X - P.r * 0.35, P.Y - P.r * 0.35, P.r * 0.1, P.X, P.Y, P.r);
  rock.addColorStop(0, "#a08670");
  rock.addColorStop(1, "#3b2c22");
  ctx.fillStyle = rock;
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const rr = P.r * (0.82 + 0.18 * Math.sin(i * 2.7));
    ctx.lineTo(P.X + Math.cos(a) * rr, P.Y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
};

// 적은 항상 같은 거리 (진행 0.45 위치) 에 떠 있다
const ENEMY_DEPTH = 0.45;

R.objDraw.E = (ctx, G, o, S, now) => {
  const x = o.n[0] / 100, y = o.n[1] / 100, hp = o.n[2], max = o.n[3];
  const P = R.project(G, x, y, ENEMY_DEPTH);
  const w = G.cell * 0.9 * P.s, h = w * 0.42; // 폭 = 맞는 범위 (±0.45칸)
  const hitGlow = FX.enemyHit > 0 ? FX.enemyHit : 0;

  ctx.save();
  ctx.translate(P.X, P.Y);
  ctx.rotate(Math.sin(now / 600) * 0.06);
  // 날개
  ctx.fillStyle = hitGlow ? `rgb(${120 + 135 * hitGlow},60,60)` : "#3b4350";
  ctx.beginPath();
  ctx.moveTo(-w / 2, h * 0.1);
  ctx.lineTo(0, -h * 0.25);
  ctx.lineTo(w / 2, h * 0.1);
  ctx.lineTo(w * 0.15, h * 0.3);
  ctx.lineTo(-w * 0.15, h * 0.3);
  ctx.closePath();
  ctx.fill();
  // 몸통
  ctx.fillStyle = "#59616e";
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.13, h * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  // 조종석, 엔진 불빛
  ctx.fillStyle = "#e4483a";
  ctx.beginPath();
  ctx.arc(0, -h * 0.1, w * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255,120,60,${0.6 + 0.4 * Math.sin(now / 80)})`;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * w * 0.3, h * 0.2, w * 0.035, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 몸통 폭 (맞는 범위 ±0.45칸) 을 아래에 얇게 표시
  ctx.strokeStyle = "rgba(255,90,70,0.6)";
  ctx.lineWidth = 2;
  const half = w / 2;
  ctx.beginPath();
  ctx.moveTo(P.X - half, P.Y + h * 0.75);
  ctx.lineTo(P.X + half, P.Y + h * 0.75);
  ctx.stroke();

  // 체력 막대
  const bw = w * 0.9, bh = Math.max(4, h * 0.12);
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(P.X - bw / 2, P.Y - h * 0.9, bw, bh);
  ctx.fillStyle = "#ff5a4a";
  ctx.fillRect(P.X - bw / 2, P.Y - h * 0.9, (bw * hp) / max, bh);
};

// 내 총알 : 화면 아래 총구에서 출발해 적 거리 (진행 100%) 까지 곧장 앞으로
R.objDraw.B = (ctx, G, o) => {
  const x = o.n[0] / 100, y = o.n[1] / 100, p = o.n[2] / 100;
  const at = (q) => {
    const P = R.project(G, x, y, 1 - (1 - ENEMY_DEPTH) * q);
    P.Y += G.cell * 1.1 * (1 - q) * (1 - q); // 총구는 조준선보다 아래에 있다
    return P;
  };
  const a = at(p), b = at(Math.max(0, p - 0.25));
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(60,255,200,0.35)";
  ctx.lineWidth = G.cell * 0.08;
  ctx.beginPath();
  ctx.moveTo(b.X, b.Y);
  ctx.lineTo(a.X, a.Y);
  ctx.stroke();
  ctx.strokeStyle = "rgba(220,255,245,1)";
  ctx.lineWidth = G.cell * 0.025;
  ctx.stroke();
};

// 적 총알 : 쏜 곳에서 떨어질 곳 (나 쪽) 으로 커지며 날아옴
R.objDraw.b = (ctx, G, o) => {
  const x = o.n[0] / 100, y = o.n[1] / 100, ox = o.n[2] / 100, oy = o.n[3] / 100, p = o.n[4] / 100;
  const from = R.project(G, ox, oy, ENEMY_DEPTH);
  const to = R.project(G, x, y, 1);
  const X = from.X + (to.X - from.X) * p, Y = from.Y + (to.Y - from.Y) * p;
  const r = G.cell * (0.03 + 0.12 * p * p);
  const g = ctx.createRadialGradient(X, Y, 0, X, Y, r * 2);
  g.addColorStop(0, "rgba(255,255,200,1)");
  g.addColorStop(0.4, "rgba(255,80,60,0.9)");
  g.addColorStop(1, "rgba(255,40,20,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(X, Y, r * 2, 0, Math.PI * 2);
  ctx.fill();
};

// 레이더 (오른쪽 계기판)
R.radarDraw = (ctx, cx, cy, c, S, now) => {
  for (const o of S.objs) {
    const x = o.n[0] / 100, y = o.n[1] / 100;
    if (Math.abs(x) > 1.6 || Math.abs(y) > 1.6) continue;
    if (o.t === "M") {
      ctx.fillStyle = Math.floor(now / 200) % 2 ? "#ff5a3a" : "#ffb03a";
      ctx.beginPath();
      ctx.arc(cx + x * c, cy - y * c, c * (0.08 + 0.12 * o.n[2] / 100), 0, Math.PI * 2);
      ctx.fill();
    } else if (o.t === "E") {
      const X = cx + x * c, Y = cy - y * c, k = c * 0.18;
      ctx.fillStyle = "#ff4a4a";
      ctx.beginPath();
      ctx.moveTo(X, Y + k);
      ctx.lineTo(X - k, Y - k);
      ctx.lineTo(X + k, Y - k);
      ctx.closePath();
      ctx.fill();
    }
  }
};

// 앞유리 얼룩 : 한 번만 만들어 두고 얼룩 값 (0~100) 만큼 진하게 덮는다
const Smudge = {
  canvas: null,
  w: 0,
  h: 0,
  build(W, H) {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.fillStyle = "rgba(185,170,140,0.45)"; // 전체 뿌연 막
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * W, y = rnd() * H * 0.8, r = (0.04 + rnd() * 0.12) * Math.min(W, H);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      const a = 0.25 + rnd() * 0.45;
      grad.addColorStop(0, `rgba(110,95,70,${a})`);
      grad.addColorStop(0.6, `rgba(140,125,95,${a * 0.5})`);
      grad.addColorStop(1, "rgba(140,125,95,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(x, y, r, r * (0.5 + rnd() * 0.6), rnd() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    this.canvas = c;
    this.w = W;
    this.h = H;
  },
  draw(ctx, G, k) {
    if (!this.canvas || this.w !== G.W || this.h !== G.H) this.build(G.W, G.H);
    ctx.globalAlpha = k;
    ctx.drawImage(this.canvas, 0, 0);
    ctx.globalAlpha = 1;
  },
};

// 사건
R.onEvent = (name, arg) => {
  const now = performance.now();
  if (name === "METEOR") FX.banner = { text: "⚠ 운석 접근", color: "#ff8a3a", until: now + 1500 };
  if (name === "HIT") FX.flash = 1;
  if (name === "ENEMY") FX.banner = { text: "적기 출현", color: "#ff5a5a", until: now + 1500 };
  if (name === "EHIT") FX.enemyHit = 1;
  if (name === "SMUDGE") FX.banner = { text: "앞유리가 더러워졌다! 입김을 불어 닦으세요", color: "#ffd27a", until: now + 2500 };
  if (name === "CLEAN") FX.banner = { text: "깨끗해졌다! +20", color: "#7dffb0", until: now + 1500 };
  if (name === "SPEED")
    FX.banner = arg === "2"
      ? { text: "▶▶ 2배속", color: "#ffe27a", until: now + 1200 }
      : { text: "▶ 1배속", color: "#cfe", until: now + 1200 };
  if (name === "EDOWN") FX.banner = { text: "격추! +100", color: "#7dffb0", until: now + 1500 };
};

// 앞유리 위 효과
R.drawGlass = (ctx, G, S, now) => {
  FX.enemyHit = Math.max(0, FX.enemyHit - 0.06);
  // 얼룩은 부드럽게 따라가게 (DHT22 는 2초마다 한 번만 바뀌므로)
  FX.smudge = (FX.smudge || 0) + (S.smudge - (FX.smudge || 0)) * 0.05;
  if (FX.smudge > 0.5) {
    Smudge.draw(ctx, G, Math.min(1, FX.smudge / 100));
    if (S.smudge > 0) {
      ctx.font = `bold ${G.cell * 0.14}px "Malgun Gothic", sans-serif`;
      ctx.fillStyle = "rgba(60,40,20,0.9)";
      ctx.fillText(`얼룩 ${S.smudge}%  —  습도 센서에 입김을 부세요`, G.cx - G.cell * 1.5, G.cy - G.cell * 1.62); // 오른쪽 위 버튼과 겹치지 않게 왼쪽 정렬
    }
  }
  if (FX.flash > 0) {
    ctx.fillStyle = `rgba(255,30,20,${FX.flash * 0.35})`;
    ctx.fillRect(0, 0, G.W, G.H);
    FX.flash = Math.max(0, FX.flash - 0.03);
  }
  if (FX.banner && now < FX.banner.until) {
    ctx.font = `bold ${G.cell * 0.22}px "Malgun Gothic", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    const y = G.cy + G.cell * 1.72; // 3x3 칸 아래, 계기판 위
    ctx.strokeText(FX.banner.text, G.cx, y);
    ctx.fillStyle = FX.banner.color;
    ctx.fillText(FX.banner.text, G.cx, y);
    ctx.textAlign = "left";
  }
};
