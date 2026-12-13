// 레이저, 적 총알, 폭발, 불꽃 효과
//   빛나는 것은 모두 'lighter' (빛 더하기) 로 그려서 배경 위에서 빛처럼 보이게 한다.

const Fx = {
  parts: [],   // 불꽃 조각 { x, y, vx, vy, life, max, size, color }
  rings: [],   // 폭발 빛 고리 { x, y, r, life, max }
  flares: [],  // 명중 섬광 { X, Y, r, life, max }
  shake: 0,    // 화면 흔들림 (내가 맞았을 때)
  last: 0,

  burst(x, y, size, n, colors) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = size * (0.5 + Math.random() * 2.5);
      const life = 0.4 + Math.random() * 0.8;
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, size: size * (0.03 + Math.random() * 0.07), color: colors[i % colors.length] });
    }
  },

  // 적 격추 : 흰 섬광 -> 주황 불덩이 -> 빛 고리 -> 파편
  explode(x, y, size) {
    this.rings.push({ x, y, r: size, life: 0.9, max: 0.9 });
    this.burst(x, y, size * 0.7, 40, ["120,110,105", "90,85,80"]); // 어두운 파편 (빛 더하기라 흐리게 보임)
    this.burst(x, y, size, 70, ["255,240,200", "255,170,60", "255,90,30", "180,180,190"]);
  },

  step(dt) {
    for (const p of this.parts) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 1.6 * dt;
      p.vy *= 1 - 1.6 * dt;
      p.life -= dt;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const f of this.flares) f.life -= dt;
    this.flares = this.flares.filter((f) => f.life > 0);
    this.shake = Math.max(0, this.shake - dt * 2.5);
  },

  draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const r of this.rings) {
      const t = 1 - r.life / r.max; // 0 -> 1
      // 가운데 불덩이 (처음에 크게, 점점 작아짐)
      const fr = r.r * (0.5 + t * 0.8);
      const g = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, fr);
      const a = 1 - t;
      g.addColorStop(0, `rgba(255,250,230,${a})`);
      g.addColorStop(0.3, `rgba(255,170,60,${a * 0.85})`);
      g.addColorStop(0.7, `rgba(200,60,20,${a * 0.4})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(r.x, r.y, fr, 0, Math.PI * 2);
      ctx.fill();
      // 퍼지는 고리
      ctx.strokeStyle = `rgba(255,200,140,${a * a * 0.35})`; // 고리는 옅게, 빨리 사라지게
      ctx.lineWidth = r.r * 0.12 * a + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r * (0.3 + t * 2.2), 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const f of this.flares) {
      const a = f.life / f.max, r = f.r * (2 - a);
      const g = ctx.createRadialGradient(f.X, f.Y, 0, f.X, f.Y, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.3, `rgba(120,255,190,${a * 0.7})`);
      g.addColorStop(1, "rgba(0,255,140,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.X, f.Y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(220,255,235,${a})`; // 가로 빛살 (렌즈 번짐)
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(f.X - r * 1.4, f.Y);
      ctx.lineTo(f.X + r * 1.4, f.Y);
      ctx.stroke();
    }
    for (const p of this.parts) {
      const a = p.life / p.max;
      ctx.strokeStyle = `rgba(${p.color},${a})`;
      ctx.lineWidth = p.size * (0.4 + a);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); // 움직이는 방향으로 꼬리
      ctx.stroke();
    }
    ctx.restore();
  },
};

// 적이 그려진 자리를 기억 (폭발 위치)
const _drawE = R.objDraw.E;
R.objDraw.E = (ctx, G, o, S, now, i) => {
  _drawE(ctx, G, o, S, now, i);
  const P = R.project(G, o.n[0] / 100, o.n[1] / 100, ENEMY_DEPTH);
  Fx.enemyAt = { X: P.X, Y: P.Y, w: G.cell * 1.3 * P.s };
};

// 내 레이저
//   보드는 총알 위치를 60 ms 마다 한 번 보내서 (0.4초에 7번) 그대로 그리면 뚝뚝 끊긴다.
//   그래서 새 총알이 보이면 PC 가 혼자 빛줄기 (Bolt) 를 만들어 매 프레임 부드럽게 날린다.
//   맞았는지 판정은 여전히 보드가 한다 (EHIT 사건).
const Bolts = {
  list: [],        // { side, x, y, t0, dur, hit }
  lastShot: { "-1": 0, "1": 0 },
  glow: { "-1": 0, "1": 0 }, // 조종석이 레이저 빛으로 물드는 정도
  kick: 0,         // 쏠 때 화면이 살짝 밀리는 반동

  // 총구 위치 : 화면 아래 양쪽 (날개 아래 총이라고 생각)
  muzzle(G, side) {
    return { X: G.cx + side * G.W * 0.3, Y: G.H * 0.8 };
  },

  fire(G, x, y, spd, now) {
    const side = x < 0 ? -1 : 1;
    if (now - this.lastShot[side] < 250) return; // 이미 만든 총알
    this.lastShot[side] = now;
    const dur = 400 / (spd || 1);
    // 한 번에 두 줄기 (40 ms 차이) : 연사 느낌
    for (const [k, d] of [[0, 0], [1, 45]]) this.list.push({ side, x, y, t0: now + d, dur, lane: k });
    this.glow[side] = 1;
    this.kick = 1;
  },

  head(G, b, q) {
    const m = this.muzzle(G, b.side);
    const T = R.project(G, b.x, b.y, ENEMY_DEPTH);
    const e = 1 - (1 - q) * (1 - q); // 가까울 때 빠르고 멀수록 느려짐 (원근)
    const off = (b.lane ? 1 : -1) * G.cell * 0.05 * (1 - e); // 두 줄기 간격, 멀어지면 모임
    return { X: m.X + (T.X - m.X) * e + off, Y: m.Y + (T.Y - m.Y) * e, e };
  },

  draw(ctx, G, now) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const b of this.list) {
      const q = (now - b.t0) / b.dur;
      if (q < 0) continue;
      if (q >= 1) {
        b.done = true;
        const T = this.head(G, b, 1);
        Fx.burst(T.X, T.Y, G.cell * 0.18, 6, ["200,255,240", "80,255,200"]); // 끝에서 작게 튐
        Fx.flares.push({ X: T.X, Y: T.Y, r: G.cell * 0.18, life: 0.15, max: 0.15 });
        continue;
      }
      const H = this.head(G, b, q), Tl = this.head(G, b, Math.max(0, q - 0.4)); // 길게 늘어진 빛줄기
      const w = G.cell * 0.065 * (1 - H.e * 0.7) * (0.85 + Math.random() * 0.3); // 멀어지면 가늘게 + 떨림
      // 앞이 두껍고 뒤가 가는 빛줄기 (사다리꼴)
      const dx = H.X - Tl.X, dy = H.Y - Tl.Y, L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L, ny = dx / L;
      const shape = (k) => {
        ctx.beginPath();
        ctx.moveTo(Tl.X + nx * w * 0.1 * k, Tl.Y + ny * w * 0.1 * k);
        ctx.lineTo(H.X + nx * w * k, H.Y + ny * w * k);
        ctx.arc(H.X, H.Y, w * k, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, true);
        ctx.lineTo(Tl.X - nx * w * 0.1 * k, Tl.Y - ny * w * 0.1 * k);
        ctx.closePath();
      };
      const lg = ctx.createLinearGradient(Tl.X, Tl.Y, H.X, H.Y);
      lg.addColorStop(0, "rgba(20,255,140,0)");
      lg.addColorStop(1, "rgba(40,255,160,0.35)");
      ctx.fillStyle = lg;
      shape(2.6); // 바깥 번짐
      ctx.fill();
      ctx.globalCompositeOperation = "source-over"; // 밝은 성운 위에서도 초록이 보이게
      const lg2 = ctx.createLinearGradient(Tl.X, Tl.Y, H.X, H.Y);
      lg2.addColorStop(0, "rgba(30,230,120,0)");
      lg2.addColorStop(1, "rgba(60,255,150,0.9)");
      ctx.fillStyle = lg2;
      shape(1);
      ctx.fill();
      ctx.globalCompositeOperation = "lighter";
      const lg3 = ctx.createLinearGradient(Tl.X, Tl.Y, H.X, H.Y);
      lg3.addColorStop(0, "rgba(255,255,255,0)");
      lg3.addColorStop(1, "rgba(240,255,245,1)");
      ctx.fillStyle = lg3;
      shape(0.35); // 흰 심
      ctx.fill();
      // 머리 빛
      const hg = ctx.createRadialGradient(H.X, H.Y, 0, H.X, H.Y, w * 2.5);
      hg.addColorStop(0, "rgba(200,255,220,0.6)");
      hg.addColorStop(1, "rgba(40,255,140,0)");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(H.X, H.Y, w * 2.5, 0, Math.PI * 2);
      ctx.fill();
      // 지나간 자리에 남는 작은 빛 가루
      if (Math.random() < 0.6)
        Fx.parts.push({ x: H.X, y: H.Y, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 0.35, max: 0.35, size: w * 0.5, color: "90,255,170" });
      // 총구 섬광 (쏜 뒤 0.1초)
      const age = now - b.t0;
      if (age < 100) {
        const m = this.muzzle(G, b.side), k = 1 - age / 100, r = G.cell * 0.5 * k;
        const mg = ctx.createRadialGradient(m.X, m.Y, 0, m.X, m.Y, r);
        mg.addColorStop(0, `rgba(240,255,240,${k})`);
        mg.addColorStop(0.3, `rgba(80,255,160,${0.7 * k})`);
        mg.addColorStop(1, "rgba(0,255,120,0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(m.X, m.Y, r, 0, Math.PI * 2);
        ctx.fill();
        // 별 모양 빛살
        ctx.strokeStyle = `rgba(220,255,230,${k})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(m.X - r, m.Y);
        ctx.lineTo(m.X + r, m.Y);
        ctx.moveTo(m.X, m.Y - r);
        ctx.lineTo(m.X, m.Y + r);
        ctx.stroke();
      }
    }
    ctx.restore();
    this.list = this.list.filter((b) => !b.done);
  },

  // 조종석 금속이 레이저 빛을 받아 초록으로 물듦 (조종석을 그린 뒤에 덧칠)
  light(ctx, G, dt) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const side of [-1, 1]) {
      const k = this.glow[side];
      if (k <= 0) continue;
      const m = this.muzzle(G, side);
      const g = ctx.createRadialGradient(m.X, G.H * 0.9, 0, m.X, G.H * 0.9, G.W * 0.35);
      g.addColorStop(0, `rgba(60,255,150,${0.35 * k})`);
      g.addColorStop(1, "rgba(0,255,120,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, G.H * 0.5, G.W, G.H * 0.5);
      this.glow[side] = Math.max(0, k - dt * 5);
    }
    ctx.restore();
    this.kick = Math.max(0, this.kick - dt * 9);
  },
};

// 보드가 보낸 총알은 직접 그리지 않고 새 총알인지만 본다
R.objDraw.B = (ctx, G, o, S, now) => {
  if (o.n[2] < 30) Bolts.fire(G, o.n[0] / 100, o.n[1] / 100, S.spd, now);
};

// 적 총알 : 붉은 플라스마 덩어리 + 지나온 길 꼬리
R.objDraw.b = (ctx, G, o, S, now) => {
  const x = o.n[0] / 100, y = o.n[1] / 100, ox = o.n[2] / 100, oy = o.n[3] / 100, p = o.n[4] / 100;
  const from = R.project(G, ox, oy, ENEMY_DEPTH);
  const to = R.project(G, x, y, 1);
  const pos = (q) => ({ X: from.X + (to.X - from.X) * q, Y: from.Y + (to.Y - from.Y) * q });
  const P = pos(p), T = pos(Math.max(0, p - 0.12));
  const r = G.cell * (0.03 + 0.12 * p * p);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = "rgba(255,60,40,0.35)";
  ctx.lineWidth = r * 1.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(T.X, T.Y);
  ctx.lineTo(P.X, P.Y);
  ctx.stroke();
  const flick = 1 + 0.15 * Math.sin(now / 30);
  const g = ctx.createRadialGradient(P.X, P.Y, 0, P.X, P.Y, r * 2.4 * flick);
  g.addColorStop(0, "rgba(255,255,230,1)");
  g.addColorStop(0.25, "rgba(255,120,80,0.95)");
  g.addColorStop(0.6, "rgba(255,40,30,0.35)");
  g.addColorStop(1, "rgba(255,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(P.X, P.Y, r * 2.4 * flick, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

// 사건에 효과 붙이기
const _onEvent = R.onEvent;
R.onEvent = (name, arg) => {
  _onEvent(name, arg);
  const e = Fx.enemyAt;
  if (name === "EHIT" && e) {
    const hx = e.X + (Math.random() - 0.5) * e.w * 0.3;
    Fx.burst(hx, e.Y, e.w * 0.3, 22, ["255,240,200", "120,255,190", "255,180,90"]);
    Fx.flares.push({ X: hx, Y: e.Y, r: e.w * 0.22, life: 0.25, max: 0.25 });
  }
  if (name === "EDOWN" && e) Fx.explode(e.X, e.Y, e.w * 0.6);
  if (name === "HIT") Fx.shake = 1;
};

// 앞유리 효과 전에 폭발을 그리고, 내가 맞으면 화면을 흔든다
const _drawGlass = R.drawGlass;
R.drawGlass = (ctx, G, S, now) => {
  const dt = Math.min(0.05, (now - (Fx.last || now)) / 1000);
  Fx.last = now;
  Fx.step(dt);
  Fx.dt = dt;
  Bolts.draw(ctx, G, now);
  Fx.draw(ctx);
  _drawGlass(ctx, G, S, now);
};

const _drawCockpit = R.drawCockpit;
R.drawCockpit = function (ctx, G, S, now) {
  _drawCockpit.call(this, ctx, G, S, now);
  Bolts.light(ctx, G, Fx.dt || 0.016);
};

const _draw = R.draw;
R.draw = function (ctx, ...rest) {
  if (Fx.shake > 0 || Bolts.kick > 0) {
    const k = Fx.shake * Fx.shake * 10;
    ctx.save();
    // 맞으면 마구 흔들리고, 쏘면 살짝 위로 튐 (반동)
    ctx.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k - Bolts.kick * 3);
    _draw.call(this, ctx, ...rest);
    ctx.restore();
  } else _draw.call(this, ctx, ...rest);
};
