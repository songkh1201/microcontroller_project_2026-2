# 코드 체계도

## 1. 블록 다이어그램

```mermaid
flowchart LR
  subgraph 입력
    B1[왼쪽 이동 버튼 D2] --> UNO
    B2[오른쪽 이동 버튼 D3] --> UNO
    B3[왼쪽 총 버튼 D7] --> UNO
    B4[오른쪽 총 버튼 D8] --> UNO
    US[초음파 HC-SR04 D12/D4] --> UNO
    POT[가변저항 A0] --> UNO
    DHT[DHT22 A1] --> UNO
    LDR[조도센서 A4 다크모드] --> UNO
  end
  UNO[Arduino UNO<br/>게임 진행]
  subgraph 출력
    UNO --> NEO[NeoPixel 16 HP D6]
    UNO --> SV[서보 화살표 2개 D9]
    UNO --> MOT[TB6612 + DC 모터 D5]
    UNO --> RLY[릴레이 → 빨간 LED D10]
    UNO --> YL[노란 LED A2/A3]
    UNO --> BZ[부저 D11]
  end
  UNO <-- "UART 115200 ($...*HH)" --> PC[PC: Chrome Web Serial<br/>조종석 화면]
```

전원: UNO 는 USB, 서보·DC 모터(VM)·릴레이 부하는 5V 3A 어댑터. 어댑터 GND 와 UNO GND 를 연결.

## 2. 파일과 함수

### 펌웨어 (`src/`, `include/`)

| 파일 | 하는 일 | 주요 함수 |
|---|---|---|
| `pins.h` | 핀 번호 | |
| `main.cpp` | setup/loop, 20ms 틱 처리, PC 명령 처리, 가변저항 | `onTick`, `proto_onCommand`, `readPot`, `checkBothFire` |
| `timer1.cpp` | Timer1: 20ms 틱 인터럽트 + 서보 PWM | `timer1_begin`, `timer1_takeTick`, `timer1_setServo`, `ISR(TIMER1_OVF_vect)` |
| `input.cpp` | 버튼 4개 인터럽트 | `input_begin`, `input_keys`, `ISR(INT0/INT1/PCINT0/PCINT2)` |
| `sonar.cpp` | 초음파 거리, 상하 이동량 | `sonar_cycle`, `sonar_toMove`, `sonar_echoEdge` |
| `pot.cpp` | ADC 레지스터로 가변저항 읽기 | `pot_read`, `adc_read4` |
| `light.cpp` | 조도센서, 어두움 판단 (히스테리시스) | `light_tick`, `light_value`, `light_dark` |
| `game.cpp` | 게임 규칙: 운석, 적, 총알, HP, 점수, PC 로 상태 보내기 | `game_start`, `game_reset`, `game_step`, `game_guns`, `game_movePlayer`, `game_sendFrames` |
| `smudge.cpp` | 앞유리 얼룩, DHT22 | `smudge_step`, `smudge_tick`, `smudge_start` |
| `outputs.cpp` | 노란 LED, 릴레이, NeoPixel, DC 모터 | `outputs_setYellow`, `outputs_meteorWarning`, `outputs_setHp`, `outputs_setPropeller` |
| `buzzer.cpp` | Timer2 로 부저 소리 | `buzzer_play`, `buzzer_tick` |
| `protocol.cpp` | UART 줄 받기/보내기, 체크섬, 오류 답 | `proto_poll`, `proto_send`, `proto_start/put/end` |

### PC (`pc/`)

| 파일 | 하는 일 |
|---|---|
| `index.html`, `style.css` | 화면 틀, 버튼 |
| `serial.js` | Web Serial 연결, 줄 나누기, 체크섬 검사, 명령 다시 보내기 |
| `app.js` | 받은 줄 → 상태, 버튼/키보드 → 명령 |
| `render.js` | 그리기 순서, 원근 계산, 안내 화면 (READY / PAUSE / OVER) |
| `objects.js` | 앞유리 얼룩, 사건 배너, 맞았을 때 붉은 번쩍임 |
| `art/noise.js` | 그림용 잡음 함수 (값 잡음, fbm) |
| `art/space.js` | 성운, 별, 행성 배경 (한 번 그려 둠), 먼지, 먼 곳 섬광 |
| `art/cockpit.js` | 계기판 화면 3개 (레이더 / 선체 HP / 시스템), LED 등, HUD. 3D 모델이 없을 때 쓰는 코드 그림 조종석 |
| `art/cockpit3d.js` | 3D 조종석 모델 (`art/model`) 을 three.js (`lib/`) 로 화면 비율에 맞춰 그림. 모니터 위치와 계기판 높이를 알려 줌 |
| `art/rock.js` | 높이 지도로 칠한 바위 운석 4종 |
| `art/enemy3d.js` | 적 3D 모델 4종 (`art/enemy`, 단계마다 하나) 을 three.js 로 그림. 움직이는 쪽으로 기울기, 가끔 구르기, 맞으면 흔들림 |
| `art/enemies.js` | 적을 화면에 붙이고 체력 막대를 그림. 3D 모델 준비 전에 쓰는 코드 그림 전투기 2종 (랩터, 만타) |
| `art/aliens.js` | 외계 종족 적 3종 (베스프, 마이어, 크로아) |
| `art/effects.js` | 레이저, 적 플라스마, 폭발, 불꽃, 화면 흔들림 |

## 3. ISR 과 loop() 의 관계

```
 ISR (짧게, 값만 저장)                 loop()
 ───────────────────                  ──────────────────────────────
 TIMER1_OVF (20ms) → tickPending++    proto_poll()      : 받은 글자 → 명령 실행
 INT0/INT1         → kLeft/kRight     while 틱이 있으면 onTick():
 PCINT2 (D7, D4)   → kFireL, Echo 시간    input_keys() 로 버튼 상태 복사
 PCINT0 (D8)       → kFireR               readPot, 총 두 개 확인
                                          60ms 마다 sonar_cycle → 갈 거리, 매 틱 조금씩 상하 이동
                                          PLAY 면 이동, 총, game_step(20ms x 배속)
                                          서보, LED, 릴레이, NeoPixel, 모터, 부저, 얼룩
                                          60ms 마다 상태/물체 줄 보내기
```

- ISR 안에서는 Serial 을 쓰지 않는다.
- ISR 과 loop 가 같이 쓰는 값은 `volatile` 이고, loop 에서 읽을 때 `noInterrupts()` 로 감싸 복사한다.
- 틱은 쌓이므로 loop 가 잠깐 늦어도 (줄 보내기, DHT22 읽기) 게임 시간이 밀리지 않는다.

## 4. 상태 전이

```mermaid
stateDiagram-v2
  [*] --> READY
  READY --> PLAY: START 명령 / 총 버튼 두 개
  PLAY --> PAUSE: PAUSE 명령
  PAUSE --> PLAY: RESUME 명령
  PLAY --> OVER: HP 0
  OVER --> READY: RESET 명령 / 총 버튼 두 개
  PLAY --> READY: RESET 명령
  PAUSE --> READY: RESET 명령
```

| 상태 | 가변저항 | 출력 장치 |
|---|---|---|
| READY | 난이도 1~5 | 모두 꺼짐, 서보 가운데 |
| PLAY | 절반 이상이면 2배속 | 모두 동작 |
| PAUSE | - | 노란 LED, 릴레이, 모터 꺼짐 (게임 멈춤) |
| OVER | - | NeoPixel 꺼짐 (HP 0), 모터 정지 |

## 5. 타이머 분담

| 타이머 | 용도 | 사용 기법 |
|---|---|---|
| Timer0 | millis(), DC 모터 PWM (D5) | PWM |
| Timer1 | 20ms 틱 인터럽트, 서보 50Hz PWM (D9) | 타이머 인터럽트, PWM |
| Timer2 | 부저 주파수 (D11 토글) | 타이머 CTC |
| ADC | 가변저항 | ADC |
| INT0/INT1, PCINT | 버튼, 초음파 Echo | 외부 인터럽트 |
