// PC 프로그램 본체 : UNO 가 보낸 줄을 상태로 바꾸고 화면을 그린다

const S = {
  connected: false,
  st: "R", diff: 1, spd: 1, hp: 16, score: 0, smudge: 0, hum: -1, keys: 0,
  lux: -1, dark: false, // 조도센서 밝기 0~1023, 어두우면 다크모드
  tx: null, ty: null, // 마지막으로 받은 이동 거리 (1/100칸, 10000 에서 한 바퀴)
  camX: 0, camY: 0,   // 이어 붙인 이동 거리 (칸)
  bank: 0, pitch: 0,  // 기울기 (화면 효과)
  objs: [],
  lastRx: 0,          // 마지막으로 상태 줄을 받은 때
  toast: null,        // { text, until } : 오류 알림
};

const ERR_TEXT = {
  1: "체크섬이 맞지 않음",
  2: "모르는 명령",
  3: "인자가 잘못됨",
  4: "지금 상태에서는 할 수 없음",
  5: "줄이 너무 김",
  6: "형식이 잘못됨",
};

const $ = (id) => document.getElementById(id);
const canvas = $("view");
const ctx = canvas.getContext("2d");
const logEl = $("log");

function log(dir, text) {
  const t = new Date().toLocaleTimeString();
  logEl.textContent += `${t} ${dir} ${text}\n`;
  if (logEl.textContent.length > 20000) logEl.textContent = logEl.textContent.slice(-15000);
  logEl.scrollTop = logEl.scrollHeight;
}

// 1/100칸 단위, 10000 에서 한 바퀴 도는 값의 변화량
function wrapDelta(now, prev) {
  let d = now - prev;
  if (d > 5000) d -= 10000;
  if (d < -5000) d += 10000;
  return d;
}

function onState(f) {
  // S,상태,난이도,배속,HP,점수,얼룩,습도x10,버튼,이동X,이동Y,밝기,어두움
  // (조도센서 전 펌웨어는 밝기, 어두움 없이 11개)
  if (f.length !== 11 && f.length !== 13) return;
  S.lastRx = performance.now();
  S.st = f[1];
  S.diff = +f[2];
  S.spd = +f[3];
  S.hp = +f[4];
  S.score = +f[5];
  S.smudge = +f[6];
  S.hum = +f[7];
  S.keys = +f[8];
  const tx = +f[9], ty = +f[10];
  if (S.tx !== null) {
    S.camX += wrapDelta(tx, S.tx) / 100;
    S.camY += wrapDelta(ty, S.ty) / 100;
    S.pitchTarget = Math.max(-1, Math.min(1, wrapDelta(ty, S.ty) / 30));
  }
  S.tx = tx;
  S.ty = ty;
  if (f.length === 13) {
    S.lux = +f[11];
    setDark(f[12] === "1");
  }
}

// 다크모드 : 화면 전체를 어둡게 (밤에 눈부시지 않게). 판단은 UNO 가 한다
function setDark(on) {
  if (on === S.dark) return;
  S.dark = on;
  document.body.classList.toggle("dark", on);
  log("·", on ? "어두움 → 다크모드" : "밝음 → 일반 화면");
}

function onEvent(name, arg) {
  if (name === "START") S.camX = S.camY = 0;
  if (name === "DARK") setDark(arg === "1");
  if (R.onEvent) R.onEvent(name, arg, S);
}

Proto.onLine = (f) => {
  S.connected = true;
  if (f[0] === "S") onState(f);
  else if (f[0] === "O") S.objs = parseObjects(f.slice(1));
  else if (f[0] === "E") onEvent(f[1], f[2]);
  else if (f[0] === "ERR") S.toast = { text: `UNO 가 거절: ${f[2]} (${ERR_TEXT[f[1]] || "오류 " + f[1]})`, until: performance.now() + 2500 };
};
Proto.onBad = (raw, why) => log("!", `버림 (${why}): ${raw}`);
Proto.onLog = log;

// O 줄의 물체들 (다음 단계에서 종류가 늘어남)
function parseObjects(items) {
  const out = [];
  for (const it of items) {
    const p = it.split(":");
    const t = p[0];
    const n = p.slice(1).map(Number);
    if (n.some(isNaN)) continue;
    out.push({ t, n });
  }
  return out;
}

// ── 버튼 ─────────────────────────────────────────────
$("btnConnect").onclick = async () => {
  if (!("serial" in navigator)) {
    alert("이 브라우저는 Web Serial 을 지원하지 않습니다. Chrome 이나 Edge 로 여세요.");
    return;
  }
  try {
    await Proto.connect();
    $("btnConnect").disabled = true;
    $("btnStart").disabled = false;
    $("btnReset").disabled = false;
    $("btnPause").disabled = false;
    $("btnSmudge").disabled = false;
    await Proto.send("PING");
  } catch (e) {
    log("!", "연결 실패: " + e.message);
  }
};
$("btnStart").onclick = () => Proto.send("START");
$("btnReset").onclick = () => Proto.send("RESET");
$("btnPause").onclick = () => togglePause();
$("btnSmudge").onclick = () => Proto.send("SMUDGE");

function togglePause() {
  if (S.st === "P") Proto.send("PAUSE");
  else if (S.st === "Z") Proto.send("RESUME");
}
$("btnLog").onclick = () => (logEl.hidden = !logEl.hidden);

addEventListener("keydown", (e) => {
  if (e.key === "Enter") Proto.send("START");
  else if (e.key === "r" || e.key === "R") Proto.send("RESET");
  else if (e.key === "p" || e.key === "P" || e.key === " ") togglePause();
});

// ── 화면 ─────────────────────────────────────────────
function resize() {
  canvas.width = innerWidth * devicePixelRatio;
  canvas.height = innerHeight * devicePixelRatio;
}
addEventListener("resize", resize);
resize();

function frame(now) {
  // 기울기 : 좌우 버튼을 누르고 있으면 그쪽으로 살짝
  const bankTarget = (S.keys & 2 ? 1 : 0) - (S.keys & 1 ? 1 : 0);
  S.bank += (bankTarget - S.bank) * 0.08;
  S.pitch += ((S.pitchTarget || 0) - S.pitch) * 0.08;
  S.pitchTarget = (S.pitchTarget || 0) * 0.95;

  $("btnPause").textContent = S.st === "Z" ? "계속" : "일시정지";
  S.stale = Proto.port && S.connected && now - S.lastRx > 1000; // 1초 넘게 상태 줄이 없음
  $("conn").textContent = Proto.port
    ? `수신 ${Proto.stats.rx} · 버림 ${Proto.stats.bad} · 재전송 ${Proto.stats.retry}`
    : "연결 안 됨";

  R.draw(ctx, canvas.width, canvas.height, S, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
