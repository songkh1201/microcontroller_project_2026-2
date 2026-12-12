// UART 연결과 프로토콜 (docs/protocol.md)
//   한 줄 = $본문*HH\n,  HH = 본문 글자들의 XOR (16진수 대문자 2자리)
//   명령을 보내면 OK/ERR 답을 기다리고, 400ms 안에 답이 없으면 최대 3번 다시 보낸다.

const Proto = {
  port: null,
  writer: null,
  reader: null,
  onLine: null,      // (fields[]) => void   : 검사를 통과한 줄
  onBad: null,       // (raw, why) => void   : 검사에 실패한 줄
  onLog: null,       // (dir, text) => void
  pending: new Map(), // 명령 이름 -> { resolve, timer }
  stats: { rx: 0, bad: 0, retry: 0 },

  checksum(body) {
    let s = 0;
    for (let i = 0; i < body.length; i++) s ^= body.charCodeAt(i);
    return s.toString(16).toUpperCase().padStart(2, "0");
  },

  async connect() {
    this.port = await navigator.serial.requestPort();
    await this.port.open({ baudRate: 115200, dataBits: 8, parity: "none", stopBits: 1 });
    this.writer = this.port.writable.getWriter();
    this.readLoop();
  },

  async readLoop() {
    const dec = new TextDecoderStream();
    this.port.readable.pipeTo(dec.writable).catch(() => {});
    this.reader = dec.readable.getReader();
    let buf = "";
    try {
      for (;;) {
        const { value, done } = await this.reader.read();
        if (done) break;
        buf += value;
        let i;
        while ((i = buf.indexOf("\n")) >= 0) {
          const raw = buf.slice(0, i).replace(/\r$/, "");
          buf = buf.slice(i + 1);
          this.handleRaw(raw);
        }
        if (buf.length > 512) buf = ""; // 줄바꿈이 오지 않는 쓰레기 값
      }
    } catch (e) {
      if (this.onLog) this.onLog("!", "읽기 오류: " + e.message);
    }
  },

  handleRaw(raw) {
    if (raw.length === 0) return;
    const star = raw.lastIndexOf("*");
    if (raw[0] !== "$" || star < 0 || star + 3 !== raw.length) {
      this.stats.bad++;
      if (this.onBad) this.onBad(raw, "형식");
      return;
    }
    const body = raw.slice(1, star);
    if (this.checksum(body) !== raw.slice(star + 1).toUpperCase()) {
      this.stats.bad++;
      if (this.onBad) this.onBad(raw, "체크섬");
      return;
    }
    this.stats.rx++;
    const f = body.split(",");
    if (f[0] !== "S" && f[0] !== "O" && this.onLog) this.onLog("<", raw);

    // 기다리던 답인지
    let key = null;
    if (f[0] === "OK") key = f[1];
    else if (f[0] === "ERR") key = f[2];
    else if (f[0] === "PONG") key = "PING";
    if (key && this.pending.has(key)) {
      const p = this.pending.get(key);
      clearTimeout(p.timer);
      this.pending.delete(key);
      p.resolve(f);
    }

    if (this.onLine) this.onLine(f);
  },

  async writeLine(body) {
    const line = "$" + body + "*" + this.checksum(body) + "\n";
    if (this.onLog) this.onLog(">", line.trim());
    await this.writer.write(new TextEncoder().encode(line));
  },

  // 명령 보내고 답 기다리기. 답: ["OK",cmd] / ["ERR",code,cmd] / ["PONG"] / null(실패)
  send(cmd, arg) {
    if (!this.writer) return Promise.resolve(null);
    const body = arg === undefined ? cmd : cmd + "," + arg;
    return new Promise((resolve) => {
      let tries = 0;
      const attempt = () => {
        tries++;
        if (tries > 3) {
          this.pending.delete(cmd);
          if (this.onLog) this.onLog("!", cmd + " 답 없음 (3번 시도)");
          resolve(null);
          return;
        }
        if (tries > 1) this.stats.retry++;
        const timer = setTimeout(attempt, 400);
        this.pending.set(cmd, { resolve, timer });
        this.writeLine(body).catch(() => {});
      };
      attempt();
    });
  },
};
