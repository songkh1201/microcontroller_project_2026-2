# Cirkit Designer 배선도

Wokwi 에 없던 TB6612FNG, DC 기어모터, DC 잭까지 실제 부품 그림으로 넣은 배선도. 화살표 서보 2개도 모두 그렸다.
https://app.cirkitdesigner.com 에서 파일 > 가져오기 > 로컬 Cirkit 파일 가져오기 로 `space_pad_wiring.ckt` 를 열면 같은 회로가 열린다.

![배선도](wiring.png)

- 브레드보드 왼쪽 레일 = UNO 5V / GND : 초음파, DHT22, 가변저항, TB6612 로직 (VCC, STBY, AIN1), 노란 LED 음극, 버튼, 부저
- 브레드보드 오른쪽 레일 = DC 잭 (어댑터 5V 3A) : 서보 2개, NeoPixel, 릴레이 모듈 전원과 COM, 빨간 LED 음극, TB6612 VM
- 두 레일의 GND 는 점퍼 1개로 묶는다. 어댑터 5V 는 UNO 5V 핀에 연결하지 않는다
- **서보 2개는 신호선을 둘 다 D9 에 연결** 해서 같이 움직인다. 전원은 둘 다 어댑터 레일. 펌웨어는 바꿀 필요 없다
- 버튼 GND 는 버튼끼리 줄줄이 이어서 1개만 레일로 간다 (내부 풀업이라 저항 없음)
- 릴레이 NO → 220Ω → 빨간 LED 2개. 노란 LED 는 A2, A3 → 330Ω → LED (핀 하나에 2개씩)
- TB6612 AIN2 는 GND 고정, A01/A02 → DC 모터 (한 방향만)
- NeoPixel 은 Cirkit 에 16개짜리가 없어서 12개 링 그림을 썼다. 실제는 16개 링, 연결 방법은 같다
- 선 65개. 파일 안의 연결 정보로 다시 확인했다: 어댑터 5V 망과 UNO 5V 망이 따로이고, GND 는 하나로 이어져 있다
- 핀 배정은 `include/pins.h`, `docs/design.md` 4장과 같다
