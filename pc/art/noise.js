// 그림용 노이즈 (값 노이즈 + fBm). 성운, 바위 표면 질감을 만드는 데 쓴다.
//   같은 seed 면 항상 같은 그림이 나온다.

const Noise = {
  make(seed) {
    let s = seed % 2147483647 || 1;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const N = 256;
    const tab = new Float32Array(N * N);
    for (let i = 0; i < tab.length; i++) tab[i] = rnd();
    const at = (x, y) => tab[(y & (N - 1)) * N + (x & (N - 1))];
    const fade = (t) => t * t * (3 - 2 * t);

    const value = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      const u = fade(x - xi), v = fade(y - yi);
      const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };

    // 여러 크기의 노이즈를 겹친 것 (0~1 근처)
    const fbm = (x, y, oct = 5) => {
      let sum = 0, amp = 0.5, f = 1, norm = 0;
      for (let i = 0; i < oct; i++) {
        sum += value(x * f, y * f) * amp;
        norm += amp;
        amp *= 0.5;
        f *= 2.03;
      }
      return sum / norm;
    };

    return { rnd, value, fbm };
  },
};

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a, b, t) => a + (b - a) * t;
