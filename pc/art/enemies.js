// 적 그림 : 이 게임만의 전투기 2종 (나중에 외계 종족 추가)
//   한 번 그려 둔 그림 (400 x 220 을 2배로) 을 붙인다. 적이 나타날 때마다 다음 종류로 바뀐다.
//   적은 우리를 향해 날아오므로 앞쪽 조금 위에서 본 모습 (코가 아래 = 우리 쪽).

const Enemies = {
  sprites: {},
  order: ["raptor", "manta"],
  current: -1, // 첫 적이 나타나면 0 번

  canvas() {
    const c = document.createElement("canvas");
    c.width = 800; // 2배 크기로 그려서 또렷하게
    c.height = 440;
    const g = c.getContext("2d");
    g.scale(2, 2);
    g.translate(200, 110);
    return { c, g };
  },

  glow(g, x, y, r, inner, outer) {
    g.save();
    g.globalCompositeOperation = "lighter";
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, inner);
    gr.addColorStop(0.35, outer);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.restore();
  },

  // 랩터 : 회백색 선체, 앞으로 꺾인 날개, 붉은 줄, 엔진 2개
  raptor() {
    const { c, g } = this.canvas();
    for (const s of [-1, 1]) {
      // 날개
      g.beginPath();
      g.moveTo(s * 34, -14);
      g.lineTo(s * 188, 18);
      g.lineTo(s * 176, 44);
      g.lineTo(s * 40, 30);
      g.closePath();
      const wg = g.createLinearGradient(0, -14, 0, 44);
      wg.addColorStop(0, "#d9dde2");
      wg.addColorStop(0.5, "#8e959e");
      wg.addColorStop(1, "#3a3f46");
      g.fillStyle = wg;
      g.fill();
      g.strokeStyle = "rgba(255,255,255,0.55)";
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(s * 34, -14);
      g.lineTo(s * 188, 18);
      g.stroke();
      // 붉은 줄
      g.fillStyle = "#b8231c";
      g.beginPath();
      g.moveTo(s * 128, 5);
      g.lineTo(s * 150, 10);
      g.lineTo(s * 144, 38);
      g.lineTo(s * 122, 35);
      g.closePath();
      g.fill();
      // 판 이음선
      g.strokeStyle = "rgba(20,24,28,0.6)";
      g.lineWidth = 1;
      for (const t of [0.35, 0.6]) {
        g.beginPath();
        g.moveTo(s * mix(34, 188, t), mix(-14, 18, t));
        g.lineTo(s * mix(40, 176, t), mix(30, 44, t));
        g.stroke();
      }
      // 날개 끝 포
      g.fillStyle = "#2a2e33";
      g.fillRect(s * 182 - 4, 16, 8, 34);
      this.glow(g, s * 182, 52, 9, "rgba(255,200,200,1)", "rgba(255,50,40,0.7)");
      // 엔진
      g.fillStyle = "#2b2f35";
      g.beginPath();
      g.ellipse(s * 24, -46, 13, 15, 0, 0, Math.PI * 2);
      g.fill();
      this.glow(g, s * 24, -48, 26, "rgba(255,245,220,1)", "rgba(255,140,40,0.8)");
    }
    // 몸통
    g.beginPath();
    g.moveTo(0, -60);
    g.bezierCurveTo(40, -55, 46, 20, 14, 70);
    g.lineTo(-14, 70);
    g.bezierCurveTo(-46, 20, -40, -55, 0, -60);
    const bg = g.createLinearGradient(-40, -60, 40, 70);
    bg.addColorStop(0, "#f0f2f5");
    bg.addColorStop(0.45, "#a3aab3");
    bg.addColorStop(1, "#2f343a");
    g.fillStyle = bg;
    g.fill();
    g.strokeStyle = "rgba(10,12,14,0.7)";
    g.lineWidth = 1.2;
    g.stroke();
    g.beginPath();
    g.moveTo(0, -60);
    g.lineTo(0, -20);
    g.moveTo(-26, 10);
    g.lineTo(26, 10);
    g.stroke();
    // 조종석 유리
    g.beginPath();
    g.ellipse(0, 28, 13, 22, 0, 0, Math.PI * 2);
    const cg = g.createLinearGradient(0, 6, 0, 50);
    cg.addColorStop(0, "#1b2a3a");
    cg.addColorStop(0.6, "#05080c");
    cg.addColorStop(1, "#3a1a10");
    g.fillStyle = cg;
    g.fill();
    g.fillStyle = "rgba(255,170,110,0.55)";
    g.beginPath();
    g.ellipse(-4, 18, 4, 8, -0.3, 0, Math.PI * 2);
    g.fill();
    return c;
  },

  // 만타 : 넓고 납작한 보랏빛 검은 선체, 청록색 발광 틈, 가운데 붉은 감지기
  manta() {
    const { c, g } = this.canvas();
    g.beginPath();
    g.moveTo(0, -48);
    g.bezierCurveTo(70, -50, 150, -30, 194, 30);
    g.bezierCurveTo(150, 18, 110, 26, 60, 52);
    g.quadraticCurveTo(0, 74, -60, 52);
    g.bezierCurveTo(-110, 26, -150, 18, -194, 30);
    g.bezierCurveTo(-150, -30, -70, -50, 0, -48);
    const bg = g.createLinearGradient(0, -50, 0, 70);
    bg.addColorStop(0, "#5b4a74");
    bg.addColorStop(0.4, "#2a2238");
    bg.addColorStop(1, "#0d0a12");
    g.fillStyle = bg;
    g.fill();
    g.strokeStyle = "rgba(190,170,230,0.45)";
    g.lineWidth = 1.5;
    g.stroke();
    // 가운데 등줄기
    g.beginPath();
    g.moveTo(0, -48);
    g.quadraticCurveTo(22, 0, 0, 66);
    g.quadraticCurveTo(-22, 0, 0, -48);
    const rg = g.createLinearGradient(-20, 0, 20, 0);
    rg.addColorStop(0, "#1a1424");
    rg.addColorStop(0.5, "#7a6a96");
    rg.addColorStop(1, "#1a1424");
    g.fillStyle = rg;
    g.fill();
    // 청록 발광 틈
    g.save();
    g.globalCompositeOperation = "lighter";
    g.strokeStyle = "rgba(80,255,230,0.9)";
    g.shadowColor = "rgba(80,255,230,1)";
    g.shadowBlur = 10;
    g.lineWidth = 2.5;
    for (const s of [-1, 1]) {
      for (const k of [0, 1, 2]) {
        g.beginPath();
        g.moveTo(s * (50 + k * 34), -14 + k * 8);
        g.quadraticCurveTo(s * (62 + k * 34), 0 + k * 8, s * (58 + k * 34), 18 + k * 6);
        g.stroke();
      }
    }
    g.restore();
    // 감지기
    this.glow(g, 0, 22, 22, "rgba(255,230,230,1)", "rgba(255,40,60,0.8)");
    g.fillStyle = "#1a0508";
    g.beginPath();
    g.arc(0, 22, 4, 0, Math.PI * 2);
    g.fill();
    // 날개 끝 불빛
    for (const s of [-1, 1]) this.glow(g, s * 188, 28, 12, "rgba(220,255,250,1)", "rgba(60,240,220,0.7)");
    return c;
  },

  // 평면 그림을 덜 평면적으로 : 빛 방향 음영, 때 묻은 질감, 빛 받는 쪽 테두리 빛 (rim light)
  finish(src, rimColor) {
    const W = src.width, H = src.height;
    const out = document.createElement("canvas");
    out.width = W;
    out.height = H;
    const g = out.getContext("2d");
    g.drawImage(src, 0, 0);

    // 빛 방향 음영 (오른쪽 위 밝게, 왼쪽 아래 어둡게) : 그림이 있는 곳에만
    g.globalCompositeOperation = "source-atop";
    const sh = g.createLinearGradient(W, 0, 0, H);
    sh.addColorStop(0, "rgba(255,235,210,0.18)");
    sh.addColorStop(0.5, "rgba(0,0,0,0)");
    sh.addColorStop(1, "rgba(0,0,10,0.45)");
    g.fillStyle = sh;
    g.fillRect(0, 0, W, H);

    // 때, 긁힘
    const nz = Noise.make(W + H);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = `rgba(0,0,0,${nz.rnd() * 0.18})`;
      g.fillRect(nz.rnd() * W, nz.rnd() * H, 1 + nz.rnd() * 3, 1);
    }

    // 테두리 빛 : 실루엣에서 빛 반대쪽으로 민 실루엣을 빼면 빛 쪽 가장자리만 남는다
    const rim = document.createElement("canvas");
    rim.width = W;
    rim.height = H;
    const rg = rim.getContext("2d");
    rg.drawImage(src, 0, 0);
    rg.globalCompositeOperation = "source-in";
    rg.fillStyle = rimColor;
    rg.fillRect(0, 0, W, H);
    rg.globalCompositeOperation = "destination-out";
    rg.drawImage(src, -4, 4);
    g.globalCompositeOperation = "lighter";
    g.drawImage(rim, 0, 0);
    return out;
  },

  sprite(name) {
    if (!this.sprites[name]) {
      const rims = {
        raptor: "rgba(255,170,110,0.9)",
        manta: "rgba(255,140,120,0.7)",
        vesp: "rgba(255,200,140,0.7)",
        mire: "rgba(255,190,255,0.5)",
        kroa: "rgba(255,190,120,0.8)",
      };
      this.sprites[name] = this.finish(this[name](), rims[name] || "rgba(255,170,110,0.8)");
    }
    return this.sprites[name];
  },

  // 적이 새로 나타날 때 다음 종류로
  next() {
    this.current = (this.current + 1) % this.order.length;
  },
};

const ENEMY_DEPTH = 0.45; // 적은 항상 같은 거리 (진행 0.45 위치) 에 떠 있다

R.objDraw.E = (ctx, G, o, S, now) => {
  const x = o.n[0] / 100, y = o.n[1] / 100, hp = o.n[2], max = o.n[3];
  const P = R.project(G, x, y, ENEMY_DEPTH);
  // 3D 모델 (art/enemy3d.js) : 단계 (5번째 값, 없으면 0) 마다 다른 모델. 준비 전이면 아래 코드 그림
  const E3 = window.Enemy3D, tier = o.n.length > 4 ? o.n[4] : 0;
  const r3 = E3 && E3.draw(tier, P.X, P.Y, G.cell * P.s, FX.enemyHit, now);
  let w, h;
  if (r3) {
    w = G.cell * 2.2 * P.s * r3.k; // 3D 캔버스는 정사각형, 모델은 가운데 약 60 %
    h = w;
    ctx.drawImage(r3.canvas, P.X - w / 2, P.Y - h / 2, w, h);
    h = w * 0.6; // 체력 막대 위치용 (모델 높이)
  } else {
    const name = Enemies.order[Math.max(0, Enemies.current)];
    const sp = Enemies.sprite(name);
    w = G.cell * 1.3 * P.s; // 몸통 폭 ±0.45칸 + 날개 끝
    h = (w * sp.height) / sp.width;
    ctx.save();
    ctx.translate(P.X, P.Y + Math.sin(now / 500) * G.cell * 0.02);
    ctx.rotate(Math.sin(now / 900) * 0.05);
    ctx.drawImage(sp, -w / 2, -h / 2, w, h);
    // 맞았을 때 붉게 번쩍
    if (FX.enemyHit > 0) {
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = FX.enemyHit * 0.8;
      ctx.drawImage(sp, -w / 2, -h / 2, w, h);
    }
    ctx.restore();
  }

  // 체력 : 얇은 막대 + 칸
  const bw = (r3 ? w * 0.6 : w) * 0.55, bh = Math.max(3, G.cell * 0.025), bx = P.X - bw / 2, by = P.Y - h * 0.62;
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
  ctx.fillStyle = "#ff4a3a";
  ctx.shadowColor = "#ff4a3a";
  ctx.shadowBlur = 6;
  ctx.fillRect(bx, by, (bw * hp) / max, bh);
  ctx.shadowBlur = 0;
};
