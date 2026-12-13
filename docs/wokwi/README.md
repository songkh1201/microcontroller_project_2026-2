# Wokwi 배선도

실제 부품 그림으로 본 배선. 선은 모두 가로/세로로 꺾어 그렸다. https://wokwi.com/projects/new/arduino-uno 에서 `diagram.json` 탭에 이 폴더의 `diagram.json` 을 붙여 넣으면 같은 그림이 열린다.

![배선도](wiring.jpg)

- 브레드보드 위쪽 레일 = UNO 5V : 초음파, DHT22, 가변저항, TB6612 로직
- 브레드보드 아래쪽 레일 = DC 잭 (어댑터 5V 3A) : 서보, NeoPixel, 릴레이 모듈 전원과 COM (빨간 LED), TB6612 VM
- 두 레일의 GND 는 오른쪽 끝에서 점퍼 1개로 묶는다. 어댑터 5V 는 UNO 5V 핀에 연결하지 않는다
- 버튼 GND 는 버튼끼리 줄줄이 이어서 1개만 레일로 간다. 초음파 GND 는 UNO 위쪽 GND 핀, 부저 GND 는 릴레이 GND 와 같이 쓴다
- 노란 LED 는 핀 → 330Ω → LED → GND 레일. 한 핀(A2, A3)에 2개씩 저항을 나눠 단다
- 서보는 2개다 (둘 다 D9). 이 그림에는 1개만 있다. 모든 부품을 그린 그림은 [../cirkit](../cirkit/README.md)
- Wokwi 에 없는 부품 (TB6612, DC 모터, DC 잭) 은 그림 안 글자로 적었다
- 핀 배정은 `include/pins.h`, `docs/design.md` 4장과 같다
