// 물체 그리기 (운석, ...) 와 사건 효과

const FX = {
  flash: 0,       // 맞았을 때 붉은 번쩍임 (1 -> 0)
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
    }
  }
};

// 사건
R.onEvent = (name) => {
  const now = performance.now();
  if (name === "METEOR") FX.banner = { text: "⚠ 운석 접근", color: "#ff8a3a", until: now + 1500 };
  if (name === "HIT") FX.flash = 1;
};

// 앞유리 위 효과
R.drawGlass = (ctx, G, S, now) => {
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
