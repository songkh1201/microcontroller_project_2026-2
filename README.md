# Space Pad — 우주선 조종 게임 컨트롤러

마이크로컨트롤러응용 기말 프로젝트 (2026-2).
PS5 DualSense 모양으로 3D 프린팅한 Arduino UNO 컨트롤러로 우주선을 조종합니다.
PC(Chrome) 에는 우주를 나는 조종석 시점의 게임 화면이 보입니다.

## 기능

- 3 x 3 칸, 내 비행선은 항상 가운데. 운석과 적을 피하고 적을 격추
- 왼쪽 버튼 2개: 누르고 있는 동안 좌우 이동, 그쪽 노란 LED 켜짐
- 초음파: 손 높이를 바꾼 만큼 위아래 이동 (3cm = 1칸)
- 오른쪽 버튼 2개: 왼쪽/오른쪽 날개 총. 누르고 있으면 0.5초마다 연사
- 운석: 5초 동안 다가옴, 맞으면 HP -2. 다가오는 동안 릴레이로 빨간 LED 깜빡임, 나타날 때 높은 경고음
- 적: 4단계로 점점 강해짐 (체력 = 난이도 x (2 + 단계), 강할수록 자주 쏨), 총에 맞으면 HP -1. 서보 화살표가 적 방향을 가리킴, 나타날 때 사이렌
- NeoPixel 16칸 = HP (4 이하 빨강, 8 이하 노랑, 그 이상 초록), 프로펠러 속도도 HP 에 따라
- 가변저항: 시작 전에는 난이도 1~5, 비행 중에는 절반 이상이면 2배속
- 자동 다크모드: 게임기 위쪽 조도센서가 어두움을 느끼면 (밤) PC 화면이 어두워지고 SYSTEMS 에 NIGHT 표시
- 앞유리 얼룩: 무작위로 생김, DHT22 에 입김을 불면 습도가 오른 만큼 지워짐
- UART 양방향: UNO → PC 상태·물체·사건, PC → UNO 시작/일시정지/재시작/얼룩 명령

결과보고서: [docs/report/report.pdf](docs/report/report.pdf) (블록 다이어그램 [그림](docs/report/block_diagram.png), 회로도 [docs/schematic](docs/schematic/schematic.png))

자세한 내용

- 설계 (규칙, 핀, 배선, 타이머): [docs/design.md](docs/design.md)
- UART 프로토콜 명세: [docs/protocol.md](docs/protocol.md)
- 코드 체계도 (블록 다이어그램, 파일·함수, ISR/loop, 상태 전이): [docs/code.md](docs/code.md)

## 준비물

- 실습 키트: Arduino UNO, USB 케이블, 택트 스위치 4, HC-SR04, B10K 가변저항, DHT22, 조도센서 GL5528 + 10kΩ,
  NeoPixel Ring 16, 1채널 릴레이 모듈, SG90 서보 2개 (둘 다 D9), DC 기어드모터 + TB6612FNG, 수동 부저,
  노란 LED 4 + 빨간 LED 2, 저항 330Ω x 4 / 220Ω x 2, 5V 3A 어댑터
- PC: Chrome 또는 Edge (Web Serial 지원), VS Code + PlatformIO

배선은 [docs/design.md 4장](docs/design.md#4-핀) 의 핀 표를 따릅니다. 부품 그림 배선도는 [docs/cirkit](docs/cirkit/README.md).
서보, 모터 VM, 릴레이 부하는 어댑터 5V 를 쓰고 어댑터 GND 와 UNO GND 를 연결합니다.

## 업로드

```powershell
pio run -t upload
```

VS Code 라면 PlatformIO 아래쪽 막대의 → (Upload) 버튼을 눌러도 됩니다.
라이브러리 (Adafruit NeoPixel, DHT sensor library) 는 `platformio.ini` 에 적혀 있어 자동으로 받아집니다.

## PC 프로그램 실행

1. UNO 를 USB 로 연결합니다. (시리얼 모니터는 닫아 둡니다. 포트를 하나만 열 수 있음)
2. `pc/index.html` 을 Chrome 으로 엽니다.
   - 파일로 열었을 때 연결 버튼이 동작하지 않으면 `pc` 폴더에서 `python -m http.server` 를 실행하고
     `http://localhost:8000` 으로 엽니다.
3. 오른쪽 위 **[컨트롤러 연결]** 을 누르고 UNO 의 COM 포트를 고릅니다.

## 조작 순서

1. 가변저항을 돌려 난이도(1~5)를 고릅니다. 화면에 바로 보입니다.
2. 총 버튼 두 개를 함께 누르거나 [시작] / Enter 로 시작합니다.
3. 왼쪽 버튼으로 좌우, 초음파 위에서 손을 올리고 내려 위아래로 움직입니다.
4. 붉게 표시된 칸(운석이 떨어질 곳)과 붉은 적 총알을 피하고, 오른쪽 버튼으로 적을 쏩니다.
   적이 왼쪽으로 치우쳐 있으면 왼쪽 총, 오른쪽이면 오른쪽 총이 맞습니다.
5. 비행 중에 가변저항을 절반 넘게 돌리면 2배속입니다.
6. 앞유리가 더러워지면 DHT22 에 입김을 붑니다.
7. HP 가 0 이 되면 게임 오버. 총 버튼 두 개 또는 [재시작] / R 로 처음으로.

[일시정지] / P / 스페이스로 멈추고 다시 이어갑니다. [얼룩] 은 시연용으로 얼룩을 바로 만듭니다.
[통신 기록] 을 누르면 주고받는 줄을 볼 수 있습니다.

## 문제 해결

| 증상 | 확인할 것 |
|---|---|
| [컨트롤러 연결] 에 포트가 없음 | USB 케이블 (충전 전용 아닌지), 장치 관리자의 COM 포트 |
| 연결은 되는데 "신호 없음" | 시리얼 모니터나 다른 프로그램이 포트를 잡고 있는지, 업로드 직후라면 몇 초 기다리기 |
| 서보 화살표가 반대로 가리킴 | `src/main.cpp` 의 `SERVO_DIR` 을 1 로 |
| 손을 올렸는데 아래로 감 | `src/sonar.cpp` 의 `UP_SIGN` 을 -1 로 |
| 프로펠러가 돌지 않음 | 어댑터 연결, TB6612 STBY/AIN1 이 5V 인지, `outputs.cpp` 의 `DUTY_MIN` 올리기 |
| 얼룩이 안 지워짐 | 습도 값이 화면에 나오는지 (A1 배선), 입김을 센서 가까이 2~4초 |
| 서보가 떨리거나 UNO 가 재부팅 | 서보/모터 전원이 어댑터인지, GND 공통인지 |
| 화면 위 "UNO 가 거절" 알림 | 지금 상태에서 할 수 없는 명령 (예: 비행 중 시작). 통신 기록에서 ERR 코드 확인 |

## 그림 출처

- 배경 사진: 암흑 성운 Dobashi 4173 '빛과 어둠' (허블 우주 망원경) — ESA/Hubble & NASA, CC BY 4.0 ([esahubble.org/images/potw1434a](https://esahubble.org/images/potw1434a/)). 자세한 내용은 `pc/art/img/CREDITS.md`.
- 행성 사진: NASA '블루 마블' 서반구 지구 — 퍼블릭 도메인 ([위키미디어 커먼스](https://commons.wikimedia.org/wiki/File:Earth_Western_Hemisphere_transparent_background.png)).
- 조종석 3D 모델: "Spacefighter Cockpit (Wasp Interdictor)" — Comrade1280, CC BY 4.0 ([sketchfab.com](https://sketchfab.com/3d-models/spacefighter-cockpit-wasp-interdictor-db4aa67fe1164ec088083d7dac2d273f)). three.js (MIT) 로 그림. 유리를 숨기고 큰 텍스처를 JPEG 로 줄인 것 외에는 그대로.
- 적 3D 모델 (CC BY 4.0, Sketchfab, 약한 적 -> 강한 적 순): "Scifi Drone" — Doverlock, "Luminaris Starship" — iggy-design, "Spaceship Free 001" — Andrey Sannikov (ritordp), "ship of the aliens?" — jackzerobear159. 텍스처 크기만 줄임. 링크는 `pc/art/img/CREDITS.md`.
- 조종석 화면 3개와 등, 운석, 효과는 모두 코드로 직접 그렸다. 적의 움직임 (기울기, 구르기, 맞으면 흔들림) 도 코드.
