// 운석 바위 그림 : 울퉁불퉁한 외곽, 분화구, 표면 높낮이에 따른 빛
//   처음 한 번 모양이 다른 바위 4개를 그려 두고 (256 x 256), 게임 중에는 돌려서 붙인다.
//   빛 : 오른쪽 위에서 따뜻한 주광, 왼쪽 아래에서 약한 붉은 보조광 + 붉은 바탕빛.

const Rock = {
  sprites: [],

  build() {
    for (let v = 0; v < 4; v++) this.sprites.push(this.make(1000 + v * 37));
  },

  make(seed) {
    const S = 256;
    const nz = Noise.make(seed);
    const off = nz.rnd() * 50;

    // 외곽선 : 각도마다 반지름이 다름
    const edge = new Float32Array(360);
    for (let i = 0; i < 360; i++) {
      const a = (i / 360) * Math.PI * 2;
      edge[i] = 0.78 + 0.24 * (nz.fbm(Math.cos(a) * 1.1 + off, Math.sin(a) * 1.1 + off, 3) - 0.5) * 2;
    }
    const edgeAt = (a) => {
      const f = ((a / (Math.PI * 2)) * 360 + 360) % 360;
      const i = Math.floor(f), t = f - i;
      return edge[i] * (1 - t) + edge[(i + 1) % 360] * t;
    };

    // 분화구
    const craters = [];
    for (let i = 0; i < 6; i++) craters.push({ x: (nz.rnd() - 0.5) * 1.0, y: (nz.rnd() - 0.5) * 1.0, r: 0.1 + nz.rnd() * 0.22 });

    // 높이 지도
    const Hm = new Float32Array(S * S);
    const inside = new Float32Array(S * S);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const dx = (x / S) * 2 - 1, dy = (y / S) * 2 - 1;
        const r = Math.hypot(dx, dy), b = edgeAt(Math.atan2(dy, dx));
        const k = r / b;
        const i = y * S + x;
        inside[i] = k;
        if (k >= 1.02) continue;
        let h = Math.sqrt(Math.max(0, 1 - k * k)) * 0.9; // 둥근 덩어리
        h += (nz.fbm(dx * 2.2 + off, dy * 2.2 + off, 4) - 0.5) * 0.5; // 큰 혹
        h += (nz.fbm(dx * 9 + off, dy * 9 + off, 2) - 0.5) * 0.06; // 잔 표면
        for (const c of craters) {
          const d = Math.hypot(dx - c.x, dy - c.y) / c.r;
          if (d < 1) h -= (1 - d * d) * c.r * 0.9;
          else if (d < 1.35) h += (1 - Math.abs(d - 1.15) / 0.2) * c.r * 0.18; // 둘레가 솟음
        }
        Hm[i] = h;
      }
    }

    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    const g = c.getContext("2d");
    const img = g.createImageData(S, S);
    const px = img.data;
    const L1 = [0.62, -0.58, 0.53], L2 = [-0.7, 0.62, 0.35];
    const step = 2 / S;
    for (let y = 1; y < S - 1; y++) {
      for (let x = 1; x < S - 1; x++) {
        const i = y * S + x;
        const k = inside[i];
        if (k >= 1.02) continue;
        // 기울기로 표면 방향 (법선)
        const hx = (Hm[i + 1] - Hm[i - 1]) / (2 * step), hy = (Hm[i + S] - Hm[i - S]) / (2 * step);
        let nx = -hx, ny = -hy, nzv = 1;
        const nl = Math.hypot(nx, ny, nzv);
        nx /= nl;
        ny /= nl;
        nzv /= nl;
        const d1 = Math.max(0, nx * L1[0] + ny * L1[1] + nzv * L1[2]);
        const d2 = Math.max(0, nx * L2[0] + ny * L2[1] + nzv * L2[2]);
        const dx = (x / S) * 2 - 1, dy = (y / S) * 2 - 1;
        const tone = 0.75 + 0.5 * (nz.fbm(dx * 5 + 9, dy * 5 + 3, 3) - 0.5); // 얼룩진 색
        const ao = 0.55 + 0.45 * Math.min(1, Hm[i] + 0.4); // 움푹한 곳은 어둡게
        const base = [195 * tone, 168 * tone, 146 * tone]; // 붉은기가 조금 도는 회갈색
        // 그늘 쪽이 검게 묻혀 안 보여서, 붉은 바탕빛을 깔아 그늘도 어두운 적갈색으로 보이게
        const amb = [0.15, 0.07, 0.05];
        const light = (ch, w1, w2) => base[ch] * (amb[ch] + d1 * w1 + d2 * w2) * ao;
        // 왼쪽 아래 보조광을 푸른빛 -> 붉은빛으로 (그늘이 남색으로 묻혀 안 보였음)
        px[i * 4] = light(0, 1.1, 0.2);
        px[i * 4 + 1] = light(1, 0.95, 0.12);
        px[i * 4 + 2] = light(2, 0.8, 0.06);
        px[i * 4 + 3] = 255 * clamp01((1.02 - k) * 25); // 가장자리 부드럽게
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  },

  // 불타는 꼬리 : 운석이 날아온 쪽 (오른쪽 위) 으로 늘어진 주황 불길 + 불티
  //   어두운 배경에서 운석이 묻혀 안 보여서 추가. 바위 뒤에 먼저 그린다.
  tail(ctx, G, P, p, now, idx) {
    const r = P.r * 1.15;
    const ang = -Math.PI / 4 + Math.sin(idx * 1.7) * 0.25; // 오른쪽 위 (운석마다 조금씩 다르게)
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    const len = r * (2.1 + 0.6 * p); // 바위 (반지름 약 1.25r) 뒤로 조금 삐져나올 정도 // 가까울수록 조금 길게 (예전 2.2~3.5 배는 너무 커서 가짜 같았음)
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.filter = `blur(${Math.max(1, r * 0.12)}px)`; // 경계를 흐려서 만화 같은 선이 안 보이게
    // 겹겹이 : 바깥 붉은 불길 -> 안쪽 주황 -> 가운데 노란 심
    for (const [wk, lk, c0, a0] of [[0.6, 1.0, "255,80,30", 0.32], [0.42, 0.75, "255,140,60", 0.42], [0.22, 0.5, "255,220,170", 0.55]]) {
      const L = len * lk * (0.9 + 0.1 * Math.sin(now / 70 + idx)); // 일렁임
      const w = r * wk;
      const tx = P.X + dx * L, ty = P.Y + dy * L;
      const gr = ctx.createLinearGradient(P.X, P.Y, tx, ty);
      gr.addColorStop(0, `rgba(${c0},${a0})`);
      gr.addColorStop(1, `rgba(${c0},0)`);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(P.X + nx * w, P.Y + ny * w);
      ctx.quadraticCurveTo(P.X + dx * L * 0.5 + nx * w * 0.6, P.Y + dy * L * 0.5 + ny * w * 0.6, tx, ty);
      ctx.quadraticCurveTo(P.X + dx * L * 0.5 - nx * w * 0.6, P.Y + dy * L * 0.5 - ny * w * 0.6, P.X - nx * w, P.Y - ny * w);
      ctx.arc(P.X, P.Y, w, Math.atan2(-ny, -nx), Math.atan2(ny, nx), true); // 앞쪽은 둥글게
      ctx.fill();
    }
    // 바위를 감싸는 열기
    const hg = ctx.createRadialGradient(P.X, P.Y, r * 0.6, P.X, P.Y, r * 1.5);
    hg.addColorStop(0, "rgba(255,110,40,0.22)");
    hg.addColorStop(1, "rgba(255,60,20,0)");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(P.X, P.Y, r * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // 불티 (effects.js 의 불꽃 조각을 같이 씀)
    if (typeof Fx !== "undefined" && Math.random() < 0.2) {
      const t = 0.35 + Math.random() * 0.5, sp = r * (1 + Math.random()); // 바위 위가 아니라 꼬리 쪽에서
      Fx.parts.push({
        x: P.X + dx * len * t + nx * (Math.random() - 0.5) * r,
        y: P.Y + dy * len * t + ny * (Math.random() - 0.5) * r,
        vx: dx * sp, vy: dy * sp, life: 0.5, max: 0.5,
        size: r * 0.025, color: Math.random() < 0.5 ? "255,170,60" : "255,90,30",
      });
    }
  },

  // 화면에 그리기 (X, Y 가운데, r 반지름, 회전 a)
  draw(ctx, X, Y, r, a, variant) {
    if (!this.sprites.length) this.build();
    const sp = this.sprites[variant % this.sprites.length];
    ctx.save();
    ctx.translate(X, Y);
    ctx.rotate(a);
    ctx.drawImage(sp, -r * 1.25, -r * 1.25, r * 2.5, r * 2.5);
    ctx.restore();
  },
};

// 운석 : 바위가 천천히 돌며 다가온다. 도착 1.5초 전부터 떨어질 칸을 붉게 표시
R.objDraw.M = (ctx, G, o, S, now, idx) => {
  const x = o.n[0] / 100, y = o.n[1] / 100, p = o.n[2] / 100;
  const P = R.project(G, x, y, p);

  if (p > 0.7) {
    const a = (p - 0.7) / 0.3;
    ctx.save();
    ctx.strokeStyle = `rgba(255,70,50,${0.35 + 0.5 * a})`;
    ctx.fillStyle = `rgba(255,60,40,${0.05 + 0.12 * a})`;
    ctx.shadowColor = "rgba(255,60,40,0.9)";
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2;
    const X0 = G.cx + (x - 0.5) * G.cell + 6, Y0 = G.cy - (y + 0.5) * G.cell + 6;
    ctx.fillRect(X0, Y0, G.cell - 12, G.cell - 12);
    ctx.strokeRect(X0, Y0, G.cell - 12, G.cell - 12);
    ctx.restore();
  }

  Rock.tail(ctx, G, P, p, now, idx);

  // 가까워질수록 앞쪽이 행성 빛을 더 받는 느낌으로 살짝 밝게
  ctx.save();
  ctx.globalAlpha = 0.55 + 0.45 * Math.min(1, p * 2);
  // 빛을 그림에 구워 넣었으므로 한 바퀴 돌리면 빛 방향도 돈다 -> 조금만 흔들리게
  Rock.draw(ctx, P.X, P.Y, P.r * 1.15, Math.sin(now / 1800 + idx * 2.1) * 0.22, idx);
  ctx.restore();
};
