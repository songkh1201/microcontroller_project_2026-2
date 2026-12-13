# Wokwi 배선도

실제 부품 그림으로 본 배선. https://wokwi.com/projects/new/arduino-uno 에서 `diagram.json` 탭에 이 폴더의 `diagram.json` 을 붙여 넣으면 같은 그림이 열린다.

![배선도](wiring.jpg)

- 브레드보드 위쪽 레일 = DC 잭 (어댑터 5V 3A) : 서보, NeoPixel, 릴레이 COM (빨간 LED), TB6612 VM
- 브레드보드 아래쪽 레일 = UNO 5V : 릴레이 모듈 전원, 초음파, DHT22, 가변저항, TB6612 로직
- 두 레일의 GND 는 오른쪽 끝에서 점퍼 1개로 묶는다. 어댑터 5V 는 UNO 5V 핀에 연결하지 않는다
- 버튼은 내부 풀업 : 한쪽은 핀, 한쪽은 GND. LED 음극과 부저 - 는 GND 레일에 바로 꽂는다
- Wokwi 에 없는 부품 (TB6612, DC 모터, DC 잭) 은 그림 안 글자로 적었다
- 핀 배정은 `include/pins.h`, `docs/design.md` 4장과 같다
