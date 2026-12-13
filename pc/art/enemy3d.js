// 적 3D : 단계 (0~3) 마다 다른 무료 3D 모델 (CC BY, 출처는 art/img/CREDITS.md) 을 three.js 로 그린다
//   작은 화면 밖 캔버스 (512 x 512, 투명 바탕) 에 매 프레임 적 하나만 그려서 objects 쪽이 붙여 넣는다
//   움직임 : 옆으로 움직이면 그쪽으로 기울고 (bank), 위아래로 움직이면 코를 들고 숙임,
//            가끔 한 바퀴 구르기 (회피), 맞으면 흔들리고 붉게, 둥둥 떠 있는 느낌
//   준비가 안 됐거나 모델을 못 읽으면 예전 코드 그림 (art/enemies.js) 을 쓴다
import * as THREE from "three";
import { GLTFLoader } from "../lib/GLTFLoader.js";

const E3 = {
  ready: false,
  size: 512,
  // 단계 순서 = 사용자가 정한 약한 적 -> 강한 적. rot : 코가 우리 쪽 (+z) 을 보게 돌리는 각도 [x, y, z]
  //   k : 화면에서 크기 배율 (모델마다 모양이 달라 보이는 크기가 다름)
  list: [
    { dir: "scifi_drone", rot: [0, 0, 0], k: 0.9 },
    { dir: "luminaris_starship", rot: [0.5, 0, 0], k: 1.1 },
    { dir: "spaceship_free_001", rot: [0, Math.PI + 0.5, 0], k: 1.15 },
    { dir: "ship_of_the_aliens", rot: [0, 0, 0], k: 0.85 },
  ],
  models: [],
  st: { x: 0, y: 0, vx: 0, vy: 0, bank: 0, pitch: 0, roll: 0, rollT: -1, nextRoll: 4000, last: 0, tier: -1 },

  init() {
    const c = document.createElement("canvas");
    c.width = c.height = this.size;
    this.canvas = c;
    const r = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true });
    r.setClearColor(0x000000, 0);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.3;
    r.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = r;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    this.camera.position.set(0, 0.35, 4.6);
    this.camera.lookAt(0, 0, 0);
    // 조명 : 위 앞에서 흰빛 (해), 뒤에서 푸른 테두리빛, 아래 약한 반사광
    this.scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x20160f, 1.0));
    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    sun.position.set(-2, 3, 4);
    this.scene.add(sun);
    const rim = new THREE.DirectionalLight(0x7fb8ff, 2.0);
    rim.position.set(2, 1, -4);
    this.scene.add(rim);
    this.hitLight = new THREE.PointLight(0xff3020, 0, 10);
    this.hitLight.position.set(0, 0.5, 3);
    this.scene.add(this.hitLight);
    // 엔진 불빛 (기체 뒤쪽에서 은은하게)
    this.engine = new THREE.PointLight(0x66ccff, 1.5, 6);
    this.engine.position.set(0, 0, -1.5);
    this.scene.add(this.engine);

    this.pivot = new THREE.Group(); // 기울기 / 구르기는 이 그룹에
    this.scene.add(this.pivot);

    const loader = new GLTFLoader();
    let left = this.list.length;
    this.list.forEach((m, i) => {
      loader.load(
        `art/enemy/${m.dir}/scene.gltf`,
        (gltf) => {
          this.models[i] = this.fitModel(gltf.scene, m);
          if (--left === 0) this.ready = true;
        },
        undefined,
        (e) => {
          console.warn("적 모델을 못 읽음", m.dir, e);
          if (--left === 0) this.ready = this.models.some(Boolean);
        },
      );
    });
  },

  // 가운데로 옮기고 가장 긴 변이 2 가 되게 크기를 맞춤
  fitModel(root, m) {
    const holder = new THREE.Group();
    root.rotation.set(...m.rot);
    holder.add(root);
    holder.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(root);
    const c = new THREE.Vector3(), s = new THREE.Vector3();
    b.getCenter(c);
    b.getSize(s);
    const k = 2 / Math.max(s.x, s.y, s.z);
    holder.scale.setScalar(k);
    root.position.copy(c.multiplyScalar(-1));
    holder.visible = false;
    this.pivot.add(holder);
    return holder;
  },

  // 화면 위 위치 (X, Y) 와 시간으로 움직임을 정하고 그림. 그린 캔버스를 돌려줌 (없으면 null)
  draw(tier, X, Y, unit, hit, now) {
    const t = Math.max(0, Math.min(3, tier | 0));
    const model = this.models[t] || this.models.find(Boolean);
    if (!this.ready || !model) return null;
    const st = this.st;
    const dt = Math.min(100, st.last ? now - st.last : 16);
    st.last = now;
    if (st.tier !== t) {
      // 새 적 : 위치 기억을 새로
      st.tier = t;
      st.x = X;
      st.y = Y;
      st.vx = st.vy = 0;
      st.rollT = -1;
      st.nextRoll = 2500 + Math.random() * 3000;
    }
    // 화면에서 움직인 속도 (1 칸 = unit px) -> 기울기
    const a = 1 - Math.exp(-dt / 120);
    st.vx += (((X - st.x) / Math.max(1, dt)) * 1000 / unit - st.vx) * a;
    st.vy += (((Y - st.y) / Math.max(1, dt)) * 1000 / unit - st.vy) * a;
    st.x = X;
    st.y = Y;
    st.bank += (-st.vx * 0.55 - st.bank) * a; // 오른쪽으로 가면 오른 날개가 내려감
    st.pitch += (st.vy * 0.25 - st.pitch) * a;
    st.bank = Math.max(-0.9, Math.min(0.9, st.bank));
    st.pitch = Math.max(-0.5, Math.min(0.5, st.pitch));
    // 가끔 한 바퀴 구르기 (강한 적일수록 자주)
    st.nextRoll -= dt;
    if (st.rollT < 0 && st.nextRoll <= 0) {
      st.rollT = 0;
      st.rollDir = Math.random() < 0.5 ? -1 : 1;
    }
    let roll = 0;
    if (st.rollT >= 0) {
      st.rollT += dt / 700;
      const p = Math.min(1, st.rollT);
      roll = st.rollDir * Math.PI * 2 * (p * p * (3 - 2 * p));
      if (p >= 1) {
        st.rollT = -1;
        st.nextRoll = (5000 - t * 900) * (0.7 + Math.random() * 0.6);
      }
    }
    // 맞으면 흔들림
    const shake = hit * 0.12;
    this.pivot.rotation.set(
      0.35 /* 코를 살짝 숙여 윗면이 보이게 */ + st.pitch + Math.sin(now / 700) * 0.04 + (Math.random() - 0.5) * shake,
      Math.sin(now / 1300) * 0.12 + (Math.random() - 0.5) * shake,
      st.bank + roll + Math.sin(now / 900) * 0.05,
    );
    this.pivot.position.y = Math.sin(now / 500) * 0.04;
    this.hitLight.intensity = hit * 60;
    this.engine.intensity = 1.2 + Math.sin(now / 60) * 0.3;
    this.models.forEach((m) => m && (m.visible = m === model));
    this.renderer.render(this.scene, this.camera);
    return { canvas: this.canvas, k: this.list[t].k };
  },
};

E3.THREE = THREE;
window.Enemy3D = E3;
E3.init();
