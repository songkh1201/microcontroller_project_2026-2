// 물체 그리기 (운석, 적, 총알) 와 사건 효과

const FX = {
  flash: 0,       // 맞았을 때 붉은 번쩍임 (1 -> 0)
  enemyHit: 0,    // 적이 맞았을 때 붉게 (1 -> 0)
  banner: null,   // { text, color, until }
};

// 운석은 art/rock.js, 적은 art/enemies.js + art/aliens.js, 레이저와 폭발은 art/effects.js 에서 다시 그린다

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
  if (name === "ENEMY" && typeof Enemies !== "undefined") Enemies.next();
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
      // 새 조종석에서는 위쪽이 버튼 줄에 가려서 계기판 바로 위 가운데로 옮김
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      ctx.strokeText(`얼룩 ${S.smudge}%  —  습도 센서에 입김을 부세요`, G.cx, G.H * 0.66);
      ctx.fillStyle = "#ffd9a0";
      ctx.fillText(`얼룩 ${S.smudge}%  —  습도 센서에 입김을 부세요`, G.cx, G.H * 0.66);
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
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
