// 3D 조종석 : Sketchfab "Spacefighter Cockpit (Wasp Interdictor)" (comrade1280, CC BY 4.0)
//   art/model/scene.gltf 를 three.js 로 조종사 눈높이에서 그린다.
//   - 화면 크기가 바뀔 때만 다시 그리고 (한 장), 평소에는 그 그림을 재사용 -> 게임이 느려지지 않음
//   - 창 크기 비율에 맞춰 카메라 비율을 바꾸므로 넓은 화면에서도 찌그러지지 않음
//   - 유리 (투명 재질) 는 숨겨서 그 뒤로 우주 배경이 보이게
//   - 모델이 없거나 불러오기 실패하면 ready = false 로 남고, cockpit.js 의 코드 그림을 그대로 씀
import * as THREE from "three";
import { GLTFLoader } from "../lib/GLTFLoader.js";

const C3 = {
  ready: false,
  key: "",
  canvas: null,
  // 조종사 눈 위치와 보는 곳 (모델 단위). 모델을 보고 맞춘 값
  //   모델은 +z 가 앞, y 가 위. 좌석은 z 약 -1.2, 모니터 3개는 z 약 -0.6
  eye: new THREE.Vector3(0, 2.66, -1.08),
  look: new THREE.Vector3(0, 2.36, 2),
  fovV: 62, // 세로 시야각 (도). 넓은 화면은 자동으로 가로가 넓어짐
  side: { Y0: 1.95, ramp: 0.3, d: 0.13, Yc: 2.8, dc: 0.14, x0: 0.27, x1: 0.36 }, // 양옆 벽 낮추기 (lowerSides). Yc 위 캐노피 틀은 dc 만큼 더
  sill: { xa: 0.03, xb: 0.106, xc: 0.132, y0: 2.3, y1: 2.382, z0: -0.7, z1: -0.55 }, // 아래 테두리 늘리기 (stretchX)
  // 가운데 아치 틀 안쪽 구멍 (화면 왼쪽 = +x). 아랫변은 늘린 모니터 아래 테두리 윗면 (2.377). 왼위, 오른위, 오른옆 위, 오른아래, 왼아래, 왼옆 위
  archC: [[0.083, 2.497, -0.58], [-0.083, 2.497, -0.58], [-0.112, 2.458, -0.587], [-0.112, 2.377, -0.614], [0.112, 2.377, -0.614], [0.112, 2.458, -0.587]].map((a) => new THREE.Vector3(...a)),
  screens: null, // 모니터 3개의 화면 위 사각형 (cockpit.js 가 그 위에 레이더/선체/시스템을 그림)

  init() {
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.6; // 원래 1.0 은 실내가 너무 어두웠음
    this.canvas = this.renderer.domElement;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(this.fovV, 16 / 9, 0.01, 100);

    // 조명 : 우주 쪽 (앞 위) 에서 오는 차가운 빛 + 실내를 살짝 밝히는 빛
    this.scene.add(new THREE.HemisphereLight(0x9fb6d0, 0x101014, 0.9));
    const key = new THREE.DirectionalLight(0xdfe8ff, 2.2);
    key.position.set(-2, 4, -3);
    this.scene.add(key);
    const fill = new THREE.PointLight(0x40e0d0, 1.5, 4);
    fill.position.set(0, 0.8, -0.6);
    this.scene.add(fill);

    new GLTFLoader().load(
      "art/model/scene.gltf",
      (gltf) => {
        const root = gltf.scene;
        root.traverse((o) => {
          if (!o.isMesh) return;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          // 유리 : 투명하거나 이름에 glass / canopy / window 가 있는 재질은 숨김
          const glass = mats.some((m) => (m.transparent && m.opacity < 0.9) || /glass|canopy|window|visor/i.test(m.name + " " + o.name));
          if (glass) o.visible = false;
        });
        this.scene.add(root);
        root.updateMatrixWorld(true);
        // 계기판 앞 덮개 (환풍구 2개 + 안내판이 붙은 큰 덩어리) 를 지움 : 앞이 가려서 사용자가 없애 달라고 함
        //   center 메시 안에 같이 들어 있어서, 모니터 (z 약 -0.6) 보다 앞 (z > -0.45), 높이 2.15 위,
        //   가운데 폭 (|x| < 0.45) 에 걸친 삼각형만 뺀다. 안내판 (placards) 도 그 자리 것만 뺀다
        //   시행착오 : 무게중심으로 고르면 길쭉한 기둥 삼각형이 남았음 -> 꼭짓점 최댓값으로 고름
        //             z > -0.58 까지 지우면 모니터 덮개 뒷면이 보여서 -0.45 로
        this.cut(root, /^center/, (zx, yx, ax) => ax < 0.45 && zx > -0.45 && yx > 2.15);
        this.cut(root, /^placards/, (zx, yx, ax) => ax < 0.2 && zx > -0.5);
        // 양옆 벽을 캐노피 틀과 이어진 채로 낮춤 : 넓은 화면 (크롬 2.3:1) 에서 벽이 화면 절반까지 올라와 지구를 가렸음
        //   양옆 (|x| 0.27 -> 0.36 로 점점) 에서 높이 Y0 ~ Y1 사이는 k 배로 누르고, Y1 위 (캐노피 틀) 는 그만큼 통째로 내림
        //   시행착오 : 벽 윗부분을 잘라 내는 방법도 해 봤지만, 사용자는 캐노피 틀이 보여도 벽과 이어지길 원했음
        this.lowerSides(root, this.side);
        this.shrink(root, /^steering/, 0.7); // 조종간 (빨간 손잡이) 이 가운데 화면을 가려서 70 % 로
        this.stretchX(root, /^center/, this.sill); // 모니터 아래 테두리를 아치 기둥까지
        // 모니터 3개 : monitors 메시의 꼭짓점을 x 로 왼쪽 / 가운데 / 오른쪽에 나눠 둠
        this.monPts = { L: [], C: [], R: [] };
        root.traverse((o) => {
          if (!o.isMesh || !/monitor/i.test(o.name)) return;
          const pos = o.geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            const v = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
            this.monPts[v.x < -0.08 ? "R" : v.x > 0.08 ? "L" : "C"].push(v); // 카메라가 +z 를 보므로 x 가 클수록 화면 왼쪽
          }
        });
        // 계기판 맨 위 (가운데 줄) : 눈에서 앞-아래로 광선을 쏴서 처음 닿는 곳
        const solid = [];
        root.traverse((o) => o.isMesh && o.visible && solid.push(o));
        const ray = new THREE.Raycaster();
        for (let deg = 0; deg < 45 && !this.hood; deg += 0.25) {
          const r = (deg * Math.PI) / 180;
          ray.set(this.eye, new THREE.Vector3(0, -Math.tan(r), 1).normalize());
          const hit = ray.intersectObjects(solid, false)[0];
          if (hit && hit.distance < 3) this.hood = hit.point;
        }
        this.root = root;
        this.ready = true;
        this.key = "";
        console.log("[cockpit3d] 모델 불러옴");
      },
      undefined,
      () => console.log("[cockpit3d] 모델 없음 -> 코드 그림 사용")
    );
  },

  // 양옆 벽 낮추기 : 꼭짓점 높이를 바꿈 (면을 지우지 않아서 벽과 캐노피 틀이 이어진 채로 내려옴)
  lowerSides(root, { Y0, ramp, d, Yc, dc, x0, x1 }) {
    // 누르지 않고 통째로 d 만큼 내림 (모양 = 입체감 유지). 바닥 (Y0) 쪽은 ramp 구간에서 0 -> d 로 서서히
    //   시행착오 : 높이를 눌러 (k 배) 낮췄더니 벽이 납작해져 2D 처럼 보였음
    const v = new THREE.Vector3(), inv = new THREE.Matrix4();
    root.traverse((o) => {
      if (!o.isMesh || !/^(cockpit|center|placards)/.test(o.name)) return;
      const pos = o.geometry.attributes.position;
      inv.copy(o.matrixWorld).invert();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        const w = Math.min(1, Math.max(0, (Math.abs(v.x) - x0) / (x1 - x0)));
        if (w <= 0 || v.y <= Y0) continue;
        // 캐노피 틀 (Yc 위) 은 더 내려서 보이게 : 벽만 더 내리면 벽이 화면 밖으로 빠졌음
        const extra = v.y > Yc ? dc * Math.min(1, (v.y - Yc) / 0.2) : 0;
        v.y -= w * (d * Math.min(1, (v.y - Y0) / ramp) + extra);
        v.applyMatrix4(inv);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      pos.needsUpdate = true;
      o.geometry.computeBoundingSphere();
      o.geometry.computeBoundingBox();
    });
  },

  // 이름이 맞는 메시에서, 꼭짓점 (z 최댓값, y 최댓값, |x| 최댓값, y 최솟값, |x| 최솟값) 이 조건에 맞는 삼각형을 뺌
  // 가운데 모니터의 아래 금속 테두리 (모델 원래 부품) 를 옆으로 늘려 아치 기둥에 닿게
  //   |x| 가 xa ~ xb 인 꼭짓점을 xa ~ xc 로 펼침 (높이 y0 ~ y1, 깊이 z0 ~ z1 안만)
  //   시행착오 : 새 3D 막대 (BoxGeometry) 를 넣었더니 사용자가 새로 만들지 말고 원래 테두리를 늘리라 함
  stretchX(root, re, { xa, xb, xc, y0, y1, z0, z1 }) {
    const v = new THREE.Vector3(), inv = new THREE.Matrix4();
    root.traverse((o) => {
      if (!o.isMesh || !re.test(o.name)) return;
      const pos = o.geometry.attributes.position;
      inv.copy(o.matrixWorld).invert();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        const ax = Math.abs(v.x);
        if (ax <= xa || ax > xb || v.y < y0 || v.y > y1 || v.z < z0 || v.z > z1) continue;
        v.x = Math.sign(v.x) * (xa + ((ax - xa) * (xc - xa)) / (xb - xa));
        v.applyMatrix4(inv);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      pos.needsUpdate = true;
      o.geometry.computeBoundingSphere();
      o.geometry.computeBoundingBox();
    });
  },

  // 메시를 바닥 가운데 기준으로 s 배
  shrink(root, re, s) {
    const v = new THREE.Vector3(), inv = new THREE.Matrix4();
    root.traverse((o) => {
      if (!o.isMesh || !re.test(o.name)) return;
      const b = new THREE.Box3().setFromObject(o), c = new THREE.Vector3();
      b.getCenter(c);
      c.y = b.min.y;
      const pos = o.geometry.attributes.position;
      inv.copy(o.matrixWorld).invert();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).sub(c).multiplyScalar(s).add(c).applyMatrix4(inv);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      pos.needsUpdate = true;
      o.geometry.computeBoundingSphere();
      o.geometry.computeBoundingBox();
    });
  },

  cut(root, re, drop) {
    const v = new THREE.Vector3();
    root.traverse((o) => {
      if (!o.isMesh || !re.test(o.name)) return;
      const g = o.geometry, pos = g.attributes.position;
      const src = g.index ? g.index.array : [...Array(pos.count).keys()];
      const keep = [];
      for (let i = 0; i < src.length; i += 3) {
        let zx = -1e9, yx = -1e9, ax = 0, yn = 1e9, an = 1e9;
        for (let k = 0; k < 3; k++) {
          v.fromBufferAttribute(pos, src[i + k]).applyMatrix4(o.matrixWorld);
          zx = Math.max(zx, v.z);
          yx = Math.max(yx, v.y);
          ax = Math.max(ax, Math.abs(v.x));
          yn = Math.min(yn, v.y);
          an = Math.min(an, Math.abs(v.x));
        }
        if (!drop(zx, yx, ax, yn, an)) keep.push(src[i], src[i + 1], src[i + 2]);
      }
      g.setIndex(keep);
    });
  },

  // 화면 크기 W x H 에 맞는 그림을 준비
  frame(W, H) {
    const k = W + "x" + H;
    if (!this.ready || this.key === k) return this.ready;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(W, H, false);
    this.camera.aspect = W / H;
    this.fit(W, H);
    this.renderer.render(this.scene, this.camera);
    this.screens = {};
    for (const n of ["L", "C", "R"]) this.screens[n] = this.quad(this.monPts[n].map((v) => this.toScreen(v, W, H)));
    // 가운데 화면 : 모델의 작은 모니터 대신, 그 위 두꺼운 금속 아치 틀의 안쪽 구멍을 꽉 채움
    //   (윗변은 양 모서리가 비스듬히 깎인 육각형). 틀 안쪽 꼭짓점은 크롬에서 광선으로 틀을 찾아 잰 값
    //   시행착오 : 처음엔 모니터 사각형을 1.35 x 2 배로 키우고 테두리를 그렸는데, 모델 틀과 안 맞았음
    this.screens.C = Cockpit.bbox(this.archC.map((v) => this.toScreen(v, W, H)));
    this.key = k;
    return true;
  },

  // 화면 비율마다 카메라를 맞춤
  //   - 시야각은 고정 (세로가 긴 화면만 조금 넓힘). 넓게 하면 물고기 눈처럼 휘어 보였음
  //   - 모니터 3개 아래 끝이 화면 맨 아래에 오도록 위아래 보는 각도만 맞춤
  //   - 그때 계기판 맨 위가 어디에 오는지 (hoodR, 0~1) 를 남김 -> render.js 가 3x3 칸을 그 위에 맞춤
  //   (처음엔 반대로 계기판을 3x3 칸 아래로 밀었는데, 넓은 화면에서는 시야각이 100도가 되거나
  //    눈을 뒤로 빼면 좌석 안으로 들어가 화면이 까매져서 이 방법으로 바꿈)
  fit(W, H) {
    const a = W / H;
    const cam = this.camera;
    cam.fov = a < 1.6 ? this.fovV * (1.6 / a) ** 0.5 : this.fovV;
    const monT = H * 0.985;
    let pitch = 0.09;
    for (let i = 0; i < 40; i++) {
      cam.position.copy(this.eye);
      cam.lookAt(this.eye.x, this.eye.y - Math.tan(pitch), this.eye.z + 1);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      let ym = 0;
      for (const n of ["L", "R"]) for (const v of this.monPts[n]) ym = Math.max(ym, this.toScreen(v, W, H)[1]);
      pitch += ((ym - monT) / H) * 0.5; // 모니터가 잘리면 아래를 봄
    }
    this.hoodR = this.hood ? this.toScreen(this.hood, W, H)[1] / H : 0.8;
  },

  // 화면에 찍힌 점들 -> 네 모서리 (왼위, 오른위, 오른아래, 왼아래) 와 둘레 상자
  quad(P) {
    const pick = (f) => P.reduce((a, b) => (f(b) > f(a) ? b : a));
    const pts = [pick((p) => -p[0] - p[1]), pick((p) => p[0] - p[1]), pick((p) => p[0] + p[1]), pick((p) => -p[0] + p[1])];
    return Cockpit.bbox(pts);
  },

  // 모델 위의 3D 점 -> 화면 좌표 (계기판 화면을 모델에 맞춰 올릴 때 사용)
  toScreen(v, W, H) {
    const p = v.clone().project(this.camera);
    return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H];
  },
};

C3.THREE = THREE; // 화면 맞출 때 콘솔에서 쓰려고
window.Cockpit3D = C3;
C3.init();
