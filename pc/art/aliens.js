// 외계 종족 적 3종 (이 게임만의 종족)
//   베스프 : 날개 4장으로 나는 곤충형, 겹눈 4개와 큰 턱
//   마이어 : 우주를 떠다니는 해파리형, 속이 빛남
//   크로아 : 유리 돔 비행 접시를 모는 파충류형 조종사
//   enemies.js 와 같은 방식 (400 x 220 을 2배로 그리고 finish 로 다듬음)

Object.assign(Enemies, {
  vesp() {
    const { c, g } = this.canvas();
    // 날개 (반투명, 빛을 더함)
    g.save();
    g.globalCompositeOperation = "lighter";
    for (const s of [-1, 1]) {
      for (const [ang, len, w, y] of [[-0.35, 150, 32, -18], [0.12, 120, 24, 8]]) {
        g.save();
        g.translate(s * 30, y);
        g.rotate(s * ang);
        g.scale(s, 1);
        const wg = g.createLinearGradient(0, 0, len, 0);
        wg.addColorStop(0, "rgba(170,255,235,0.45)");
        wg.addColorStop(1, "rgba(120,200,255,0.12)");
        g.fillStyle = wg;
        g.beginPath();
        g.ellipse(len / 2, 0, len / 2, w, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "rgba(200,255,245,0.35)";
        g.lineWidth = 1;
        for (let k = -2; k <= 2; k++) {
          g.beginPath();
          g.moveTo(4, 0);
          g.quadraticCurveTo(len * 0.5, k * w * 0.35, len * 0.95, k * w * 0.2);
          g.stroke();
        }
        g.restore();
      }
    }
    g.restore();
    // 몸통 마디
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.ellipse(0, 30 + k * 18, 26 - k * 6, 13, 0, 0, Math.PI * 2);
      const bg = g.createLinearGradient(-26, 20, 26, 60);
      bg.addColorStop(0, "#3d6b5a");
      bg.addColorStop(1, "#0d1f1a");
      g.fillStyle = bg;
      g.fill();
      g.strokeStyle = "rgba(0,0,0,0.6)";
      g.stroke();
    }
    // 머리 껍질
    g.beginPath();
    g.moveTo(0, -62);
    g.bezierCurveTo(48, -60, 58, -6, 22, 26);
    g.quadraticCurveTo(0, 36, -22, 26);
    g.bezierCurveTo(-58, -6, -48, -60, 0, -62);
    const hg = g.createRadialGradient(-14, -40, 4, 0, -16, 64);
    hg.addColorStop(0, "#b8f0c8");
    hg.addColorStop(0.3, "#4f9a74");
    hg.addColorStop(1, "#0f2a22");
    g.fillStyle = hg;
    g.fill();
    g.strokeStyle = "rgba(0,0,0,0.65)";
    g.lineWidth = 1.5;
    g.stroke();
    // 가운데 홈
    g.strokeStyle = "rgba(10,30,22,0.7)";
    g.beginPath();
    g.moveTo(0, -60);
    g.lineTo(0, -30);
    g.stroke();
    // 겹눈 4개
    const eye = (x, y, rx, ry) => {
      const eg = g.createRadialGradient(x - rx * 0.3, y - ry * 0.3, 1, x, y, rx);
      eg.addColorStop(0, "#ffd0a0");
      eg.addColorStop(0.35, "#e2401c");
      eg.addColorStop(1, "#3a0606");
      g.fillStyle = eg;
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(0,0,0,0.25)"; // 겹눈 무늬
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++) {
          g.beginPath();
          g.arc(x + i * rx * 0.35, y + j * ry * 0.35, 1.1, 0, Math.PI * 2);
          g.fill();
        }
      g.fillStyle = "rgba(255,255,255,0.85)";
      g.beginPath();
      g.ellipse(x - rx * 0.35, y - ry * 0.4, rx * 0.22, ry * 0.15, -0.5, 0, Math.PI * 2);
      g.fill();
    };
    eye(-22, -18, 15, 12);
    eye(22, -18, 15, 12);
    eye(-13, -40, 7, 6);
    eye(13, -40, 7, 6);
    // 큰 턱
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 10, 18);
      g.quadraticCurveTo(s * 30, 40, s * 6, 56);
      g.quadraticCurveTo(s * 18, 38, s * 4, 24);
      g.closePath();
      g.fillStyle = "#2b1a10";
      g.fill();
      g.strokeStyle = "rgba(255,210,160,0.35)";
      g.stroke();
    }
    // 더듬이
    g.strokeStyle = "#1c3a2e";
    g.lineWidth = 2.5;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 8, -58);
      g.quadraticCurveTo(s * 30, -100, s * 58, -96);
      g.stroke();
      this.glow(g, s * 58, -96, 10, "rgba(230,255,220,1)", "rgba(120,255,160,0.7)");
    }
    return c;
  },

  mire() {
    const { c, g } = this.canvas();
    // 촉수
    g.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      const x = -54 + i * 13.5;
      g.strokeStyle = `rgba(230,120,255,${0.45 - Math.abs(i - 4) * 0.04})`;
      g.lineWidth = 4 - Math.abs(i - 4) * 0.3;
      g.beginPath();
      g.moveTo(x, 10);
      g.bezierCurveTo(x + 14, 40, x - 16, 70, x + 6 * Math.sin(i), 104);
      g.stroke();
    }
    // 갓 (반투명)
    g.beginPath();
    g.moveTo(-86, 14);
    g.bezierCurveTo(-86, -90, 86, -90, 86, 14);
    for (let k = 0; k <= 10; k++) g.quadraticCurveTo(86 - k * 17.2 + 8.6, 26, 86 - (k + 1) * 17.2, 14); // 물결 가장자리
    g.closePath();
    const dg = g.createRadialGradient(-20, -40, 6, 0, -10, 100);
    dg.addColorStop(0, "rgba(255,220,255,0.95)");
    dg.addColorStop(0.35, "rgba(200,90,230,0.75)");
    dg.addColorStop(1, "rgba(70,20,110,0.55)");
    g.fillStyle = dg;
    g.fill();
    g.strokeStyle = "rgba(255,200,255,0.6)";
    g.lineWidth = 1.5;
    g.stroke();
    // 갓 안의 줄무늬
    g.strokeStyle = "rgba(255,230,255,0.25)";
    for (let k = -3; k <= 3; k++) {
      g.beginPath();
      g.moveTo(k * 22, 14);
      g.quadraticCurveTo(k * 16, -30, k * 4, -54);
      g.stroke();
    }
    // 빛나는 속
    this.glow(g, 0, -18, 44, "rgba(220,255,255,1)", "rgba(60,230,255,0.7)");
    this.glow(g, -30, -6, 10, "rgba(255,255,255,0.9)", "rgba(255,120,240,0.6)");
    this.glow(g, 32, -2, 8, "rgba(255,255,255,0.9)", "rgba(255,120,240,0.6)");
    return c;
  },

  kroa() {
    const { c, g } = this.canvas();
    // 접시 아래쪽
    g.beginPath();
    g.ellipse(0, 30, 170, 34, 0, 0, Math.PI * 2);
    const sg = g.createLinearGradient(0, 0, 0, 64);
    sg.addColorStop(0, "#c9ced6");
    sg.addColorStop(0.5, "#6b727c");
    sg.addColorStop(1, "#1d2025");
    g.fillStyle = sg;
    g.fill();
    g.strokeStyle = "rgba(0,0,0,0.6)";
    g.stroke();
    // 접시 둘레 불빛
    for (let k = -4; k <= 4; k++) this.glow(g, k * 36, 44 - Math.abs(k) * 2, 8, "rgba(255,250,220,1)", "rgba(255,190,60,0.7)");
    // 조종사 (파충류형)
    g.save();
    g.beginPath();
    g.ellipse(0, 4, 80, 70, 0, Math.PI, 0);
    g.clip();
    // 어깨, 옷깃
    g.fillStyle = "#2a2f3a";
    g.beginPath();
    g.ellipse(0, 22, 58, 26, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#d0682a";
    g.fillRect(-46, 4, 92, 6);
    // 머리
    g.beginPath();
    g.moveTo(0, -60);
    g.bezierCurveTo(34, -58, 38, -10, 18, 6);
    g.quadraticCurveTo(0, 14, -18, 6);
    g.bezierCurveTo(-38, -10, -34, -58, 0, -60);
    const hg = g.createRadialGradient(-10, -42, 3, 0, -24, 52);
    hg.addColorStop(0, "#d8e98a");
    hg.addColorStop(0.4, "#6f9a3a");
    hg.addColorStop(1, "#1f3312");
    g.fillStyle = hg;
    g.fill();
    // 비늘 점
    g.fillStyle = "rgba(20,40,10,0.35)";
    const nz = Noise.make(91);
    for (let i = 0; i < 60; i++) {
      const a = nz.rnd() * Math.PI * 2, r = nz.rnd() * 28;
      g.beginPath();
      g.arc(Math.cos(a) * r, -26 + Math.sin(a) * r * 1.1, 1.4, 0, Math.PI * 2);
      g.fill();
    }
    // 볏
    g.fillStyle = "#e0582a";
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 10, -56);
      g.quadraticCurveTo(s * 44, -80, s * 40, -40);
      g.quadraticCurveTo(s * 28, -50, s * 16, -46);
      g.closePath();
      g.fill();
    }
    // 눈 (노란 눈, 세로 동공)
    for (const s of [-1, 1]) {
      const eg = g.createRadialGradient(s * 13, -28, 1, s * 13, -28, 10);
      eg.addColorStop(0, "#fff6a0");
      eg.addColorStop(1, "#c88a10");
      g.fillStyle = eg;
      g.beginPath();
      g.ellipse(s * 13, -28, 10, 7, s * 0.25, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#120a02";
      g.beginPath();
      g.ellipse(s * 13, -28, 1.8, 6, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(255,255,255,0.9)";
      g.beginPath();
      g.arc(s * 13 - 3, -31, 1.6, 0, Math.PI * 2);
      g.fill();
    }
    // 입
    g.strokeStyle = "rgba(20,30,8,0.8)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-10, -6);
    g.quadraticCurveTo(0, -2, 10, -6);
    g.stroke();
    g.restore();
    // 유리 돔
    g.beginPath();
    g.ellipse(0, 4, 80, 70, 0, Math.PI, 0);
    g.closePath();
    const gg = g.createLinearGradient(-80, -66, 80, 4);
    gg.addColorStop(0, "rgba(180,220,255,0.35)");
    gg.addColorStop(0.5, "rgba(120,170,220,0.08)");
    gg.addColorStop(1, "rgba(180,220,255,0.25)");
    g.fillStyle = gg;
    g.fill();
    g.strokeStyle = "rgba(220,240,255,0.6)";
    g.lineWidth = 2;
    g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.7)";
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(0, 4, 68, 60, 0, Math.PI * 1.15, Math.PI * 1.35);
    g.stroke();
    return c;
  },
});

Enemies.order.push("vesp", "mire", "kroa");
