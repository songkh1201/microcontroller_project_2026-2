// 우주 배경 : 우주 사진 (없으면 코드로 그린 성운과 별), 푸른 행성, 앞으로 날아가는 느낌의 먼지, 먼 곳의 전투 섬광
//   무거운 그림 (성운, 행성) 은 화면 크기가 바뀔 때 한 번만 그려 두고 (Space.build),
//   매 프레임에는 그 그림을 기울여 붙이고 움직이는 것만 새로 그린다.

const Space = {
  bg: null,
  key: "",
  dust: [],
  flashes: [],
  lasers: [],
  lastCam: null,

  build(W, H) {
    const BW = Math.ceil(W * 1.3), BH = Math.ceil(H * 1.3); // 기울여도 빈 곳이 안 보이게 크게
    const c = document.createElement("canvas");
    c.width = BW;
    c.height = BH;
    const g = c.getContext("2d");
    const nz = Noise.make(4242);

    if (this.photo.complete && this.photo.naturalWidth) {
      this.drawPhoto(g, BW, BH);
    } else {
      this.drawNebula(g, nz, BW, BH); // 사진을 못 읽으면 코드로 그린 성운
    }

    // ── 행성 (왼쪽 아래) ──
    this.planet(g, nz, BW * 0.07, BH * 0.98, BH * 0.55); // 원래 BH*1.08 : 넓은 화면에서 옆 벽에 가려 안 보였음

    // 가장자리를 어둡게 (렌즈 느낌)
    const vg = g.createRadialGradient(BW / 2, BH / 2, BH * 0.35, BW / 2, BH / 2, BW * 0.62);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,6,0.55)");
    g.fillStyle = vg;
    g.fillRect(0, 0, BW, BH);

    this.bg = c;
    this.key = W + "x" + H;

    // 앞으로 날아가는 먼지 (3D 점)
    this.dust = [];
    for (let i = 0; i < 160; i++) this.dust.push(this.newDust(nz.rnd, true));
  },

  // 실제 우주 사진 (허블 망원경, 황소자리 암흑 성운 Dobashi 4173 '빛과 어둠')
  //   출처 : ESA/Hubble & NASA  (CC BY 4.0)  — art/img/CREDITS.md
  photo: (() => {
    const im = new Image();
    im.onload = () => (Space.key = ""); // 다 읽으면 배경을 다시 만든다
    im.src = "art/img/space_dark.jpg";
    return im;
  })(),

  drawPhoto(g, BW, BH) {
    const im = this.photo;
    const k = Math.max(BW / im.naturalWidth, BH / im.naturalHeight); // 빈 곳 없이 꽉 채움
    const w = im.naturalWidth * k, h = im.naturalHeight * k;
    g.imageSmoothingQuality = "high";
    // 원래 어두운 사진이라 거의 그대로 쓴다 (예전 카리나 사진은 너무 밝아서 42% 로 눌렀었음)
    g.filter = "brightness(0.9) saturate(0.9)";
    g.drawImage(im, (BW - w) / 2, (BH - h) / 2, w, h);
    g.filter = "none";
  },

  drawNebula(g, nz, BW, BH) {
    // ── 성운 (낮은 해상도로 계산 후 부드럽게 키움) ──
    const LW = Math.ceil(BW / 3), LH = Math.ceil(BH / 3);
    const low = document.createElement("canvas");
    low.width = LW;
    low.height = LH;
    const lg = low.getContext("2d");
    const img = lg.createImageData(LW, LH);
    const px = img.data;
    const coreX = 0.6, coreY = 0.36;
    for (let y = 0; y < LH; y++) {
      for (let x = 0; x < LW; x++) {
        const u = x / LW, v = y / LH;
        const nx = u * 3.2, ny = v * 3.2 * (LH / LW) * 1.7;
        // 노이즈 좌표를 노이즈로 비틀어 연기처럼 휘게 (도메인 워핑)
        const w1 = nz.fbm(nx + 5.2, ny + 1.3, 4), w2 = nz.fbm(nx + 1.7, ny + 9.2, 4);
        const d = nz.fbm(nx + 2.0 * w1, ny + 2.0 * w2, 6);
        const rx = (u - coreX) * 1.25, ry = v - coreY;
        const fall = clamp01(1.1 - Math.sqrt(rx * rx + ry * ry) * 1.7);
        let dens = clamp01((d - 0.34) * 2.6) * (0.15 + 0.85 * fall);
        // 어두운 먼지 띠
        const dust = nz.fbm(nx * 1.8 + 3.1, ny * 1.8 + 7.7, 5);
        dens *= 1 - 0.92 * clamp01((dust - 0.5) * 4);
        const hot = clamp01((dens - 0.5) * 2.8) * fall * fall; // 가운데 밝게 타는 곳

        // 색 : 우주 남색 -> 짙은 빨강 -> 주황 -> 노란 흰색
        let r = 6, gg = 8, b = 20;
        r = mix(r, 125, clamp01(dens * 2.2));
        gg = mix(gg, 22, clamp01(dens * 2.2));
        b = mix(b, 30, clamp01(dens * 2.2));
        r = mix(r, 235, clamp01((dens - 0.35) * 2.5));
        gg = mix(gg, 95, clamp01((dens - 0.35) * 2.5));
        b = mix(b, 35, clamp01((dens - 0.35) * 2.5));
        r = mix(r, 255, hot);
        gg = mix(gg, 214, hot);
        b = mix(b, 150, hot);
        // 성운 바깥쪽에 푸른 기운 조금
        const blue = (1 - fall) * clamp01((nz.fbm(nx + 11, ny + 4, 5) - 0.42) * 2.4) * (1 - clamp01(dens * 2));
        r += 10 * blue;
        gg += 45 * blue;
        b += 110 * blue;

        const i = (y * LW + x) * 4;
        px[i] = r;
        px[i + 1] = gg;
        px[i + 2] = b;
        px[i + 3] = 255;
      }
    }
    lg.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.drawImage(low, 0, 0, BW, BH);

    // 빛 번짐 : 흐리게 한 성운을 한 번 더 더해서 밝은 곳이 퍼져 보이게
    g.save();
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 0.45;
    g.filter = `blur(${Math.round(BW / 60)}px)`;
    g.drawImage(low, 0, 0, BW, BH);
    g.restore();

    // ── 별 ──
    for (let i = 0; i < 2600; i++) {
      const x = nz.rnd() * BW, y = nz.rnd() * BH;
      const m = Math.pow(nz.rnd(), 3);
      const t = nz.rnd();
      g.fillStyle = `rgba(${200 + 55 * t},${210 + 30 * t},${255 - 40 * t},${0.25 + 0.75 * m})`;
      const s = 0.6 + m * 1.6;
      g.fillRect(x, y, s, s);
    }
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 28; i++) {
      const x = nz.rnd() * BW, y = nz.rnd() * BH, r = 4 + nz.rnd() * 10;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(255,250,235,0.95)");
      gr.addColorStop(0.2, "rgba(255,220,180,0.35)");
      gr.addColorStop(1, "rgba(255,200,150,0)");
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
      g.fillStyle = "rgba(255,240,220,0.35)";
      g.fillRect(x - r * 1.8, y - 0.5, r * 3.6, 1);
      g.fillRect(x - 0.5, y - r * 1.8, 1, r * 3.6);
    }
    g.globalCompositeOperation = "source-over";
  },

  // 지구 사진 (NASA '블루 마블' 서반구, 퍼블릭 도메인) — 가운데 (640, 640), 실제 지구 반지름 약 615 px
  //   (그 바깥은 원본 PNG 의 흰 테두리라서 614 px 밖은 검게 지워 둠)
  earth: (() => {
    const im = new Image();
    im.onload = () => (Space.key = "");
    im.src = "art/img/earth.jpg";
    return im;
  })(),

  planetPhoto(g, cx, cy, R) {
    // 후처리를 많이 했더니 사진 느낌이 죽어서, 사진을 거의 그대로 쓴다
    const im = this.earth, k = R / 612;
    g.save();
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.clip();
    g.imageSmoothingQuality = "high";
    g.filter = "brightness(1.4)"; // 화면 구석이라 가장자리 어둡게 하기에 눌려서 밝게 (118% -> 140%)
    g.drawImage(im, cx - 640 * k, cy - 640 * k, im.naturalWidth * k, im.naturalHeight * k);
    g.filter = "none";
    g.restore();
    // 가장자리 쪽만 밝게 : 색을 덧칠하지 않고, 같은 사진을 더 밝게 (brightness 는 색 비율을 그대로 둠)
    // 그린 것을 원 안쪽 70% 부터 가장자리로 갈수록 진하게 겹친다
    const S = Math.ceil(R * 2), o = document.createElement("canvas");
    o.width = S;
    o.height = S;
    const og = o.getContext("2d");
    og.filter = "brightness(1.8)";
    og.drawImage(im, R - 640 * k, R - 640 * k, im.naturalWidth * k, im.naturalHeight * k);
    og.filter = "none";
    og.globalCompositeOperation = "destination-in";
    const rim = og.createRadialGradient(R, R, R * 0.7, R, R, R);
    rim.addColorStop(0, "rgba(0,0,0,0)");
    rim.addColorStop(1, "rgba(0,0,0,0.8)");
    og.fillStyle = rim;
    og.beginPath();
    og.arc(R, R, R, 0, Math.PI * 2);
    og.fill();
    g.drawImage(o, cx - R, cy - R);
    // 원 바깥에 아주 얇은 대기 빛만
    g.save();
    g.globalCompositeOperation = "lighter";
    const at = g.createRadialGradient(cx, cy, R * 0.995, cx, cy, R * 1.03);
    at.addColorStop(0, "rgba(90,150,255,0.18)"); // 흰빛이 아니라 옅은 파란 대기
    at.addColorStop(1, "rgba(60,120,255,0)");
    g.fillStyle = at;
    g.beginPath();
    g.arc(cx, cy, R * 1.03, 0, Math.PI * 2);
    g.fill();
    g.restore();
  },

  planet(g, nz, cx, cy, R) {
    if (this.earth.complete && this.earth.naturalWidth) return this.planetPhoto(g, cx, cy, R);
    const S = Math.ceil(R * 2 / 2); // 반 해상도
    const pc = document.createElement("canvas");
    pc.width = S;
    pc.height = S;
    const pg = pc.getContext("2d");
    const img = pg.createImageData(S, S);
    const d = img.data;
    const L = [0.55, -0.62, 0.56]; // 빛 : 오른쪽 위 (성운 쪽)
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const dx = (x / S) * 2 - 1, dy = (y / S) * 2 - 1;
        const rr = dx * dx + dy * dy;
        if (rr > 1) continue;
        const z = Math.sqrt(1 - rr);
        const lam = clamp01(dx * L[0] + dy * L[1] + z * L[2]);
        // 구 위의 좌표로 노이즈 (가장자리로 갈수록 눌려 보이게)
        const u = dx / (z + 0.6) * 2.2, v = dy / (z + 0.6) * 2.2;
        const land = nz.fbm(u + 20, v + 3, 5);
        const cloud = nz.fbm(u * 1.6 + 40, v * 3.2 + 9, 5);
        let r = 18, gg = 52, b = 120; // 바다
        if (land > 0.53) {
          const k = clamp01((land - 0.53) * 6);
          r = mix(r, 70, k);
          gg = mix(gg, 95, k);
          b = mix(b, 80, k);
        }
        const cl = clamp01((cloud - 0.5) * 3.2);
        r = mix(r, 235, cl);
        gg = mix(gg, 240, cl);
        b = mix(b, 250, cl);
        const shade = 0.03 + 0.97 * Math.pow(lam, 1.2);
        const i = (y * S + x) * 4;
        d[i] = r * shade;
        d[i + 1] = gg * shade;
        d[i + 2] = b * shade;
        d[i + 3] = 255 * clamp01((1 - rr) * 40); // 가장자리 부드럽게
      }
    }
    pg.putImageData(img, 0, 0);
    g.drawImage(pc, cx - R, cy - R, R * 2, R * 2);

    // 대기 : 빛 받는 쪽 가장자리가 푸르게 빛남
    g.globalCompositeOperation = "lighter";
    const at = g.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.12);
    at.addColorStop(0, "rgba(90,170,255,0.55)");
    at.addColorStop(0.35, "rgba(60,130,255,0.22)");
    at.addColorStop(1, "rgba(40,90,255,0)");
    g.fillStyle = at;
    g.beginPath();
    g.arc(cx, cy, R * 1.12, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = "source-over";
  },

  newDust(rnd, anyZ) {
    return { x: (rnd() - 0.5) * 8, y: (rnd() - 0.5) * 5, z: anyZ ? 0.2 + rnd() * 6 : 6, k: rnd() };
  },

  draw(ctx, G, S, now, dt) {
    const { W, H } = G;
    if (this.key !== W + "x" + H) this.build(W, H);

    // 기울기 (좌우 이동) + 수평 흔들림 (상하 이동)
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(S.bank * 0.06);
    ctx.translate(-W / 2 + S.bank * -W * 0.015, -H / 2 + S.pitch * H * 0.03);
    ctx.drawImage(this.bg, -(this.bg.width - W) / 2, -(this.bg.height - H) / 2);

    // 먼 곳의 전투 : 가끔 폭발 섬광과 레이저 줄
    if (Math.random() < dt * 0.0012) this.flashes.push({ x: Math.random() * W, y: Math.random() * H * 0.6, t: 0, r: 6 + Math.random() * 18 });
    if (Math.random() < dt * 0.002) {
      const x = Math.random() * W, y = Math.random() * H * 0.6, a = Math.random() * Math.PI;
      this.lasers.push({ x, y, dx: Math.cos(a), dy: Math.sin(a), t: 0, c: Math.random() < 0.5 ? "120,255,140" : "255,90,80" });
    }
    ctx.globalCompositeOperation = "lighter";
    this.flashes = this.flashes.filter((f) => (f.t += dt / 700) < 1);
    for (const f of this.flashes) {
      const r = f.r * (0.4 + f.t * 1.4), a = (1 - f.t) * 0.9;
      const gr = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
      gr.addColorStop(0, `rgba(255,240,200,${a})`);
      gr.addColorStop(0.4, `rgba(255,140,50,${a * 0.6})`);
      gr.addColorStop(1, "rgba(255,80,20,0)");
      ctx.fillStyle = gr;
      ctx.fillRect(f.x - r, f.y - r, r * 2, r * 2);
    }
    this.lasers = this.lasers.filter((l) => (l.t += dt / 400) < 1);
    for (const l of this.lasers) {
      const p = l.t * 60, len = 14;
      ctx.strokeStyle = `rgba(${l.c},${1 - l.t})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(l.x + l.dx * p, l.y + l.dy * p);
      ctx.lineTo(l.x + l.dx * (p + len), l.y + l.dy * (p + len));
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.restore();

    // 앞으로 날아가는 먼지 : 가운데에서 밖으로 퍼지며 길어짐. 옆으로 움직이면 반대로 흐름
    const dcx = this.lastCam ? S.camX - this.lastCam.x : 0;
    const dcy = this.lastCam ? S.camY - this.lastCam.y : 0;
    this.lastCam = { x: S.camX, y: S.camY };
    const fly = S.st === "P" ? (S.spd === 2 ? 2 : 1) : 0.15;
    const f = Math.min(W, H) * 0.9;
    ctx.lineCap = "round";
    for (let i = 0; i < this.dust.length; i++) {
      const d = this.dust[i];
      const z0 = d.z;
      d.z -= dt * 0.0018 * fly;
      d.x -= dcx * 0.9;
      d.y -= dcy * 0.9;
      if (d.z < 0.15 || Math.abs(d.x) > 6 || Math.abs(d.y) > 4) {
        this.dust[i] = this.newDust(Math.random, false);
        continue;
      }
      const X = G.cx + (d.x / d.z) * f * 0.2, Y = G.cy - (d.y / d.z) * f * 0.2;
      const X0 = G.cx + (d.x / z0) * f * 0.2, Y0 = G.cy - (d.y / z0) * f * 0.2;
      const a = clamp01((6 - d.z) / 4) * (0.25 + 0.5 * d.k);
      ctx.strokeStyle = `rgba(255,${200 + 40 * d.k},${170 + 60 * d.k},${a})`;
      ctx.lineWidth = 0.6 + 1.8 / d.z;
      ctx.beginPath();
      ctx.moveTo(X0 - (X - X0) * 2, Y0 - (Y - Y0) * 2);
      ctx.lineTo(X, Y);
      ctx.stroke();
    }
  },
};

R.drawSky = function (ctx, G, S, now) {
  const dt = Math.min(50, now - (this._lastNow || now));
  this._lastNow = now;
  Space.draw(ctx, G, S, now, dt);
};
