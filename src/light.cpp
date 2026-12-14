/*
  조도센서 GL5528 (CdS) : A4 (ADC4), 게임기 위쪽에 둔다

  회로 (전압 분배)
    5V - GL5528 - A4 - 10k - GND
    밝으면 GL5528 저항이 줄어 A4 전압이 올라간다 -> 값이 크면 밝음

  밤에 게임할 때 눈부시지 않게 어두우면 PC 화면을 다크모드로 바꾼다.
  경계 근처에서 깜빡이지 않게 켜는 값과 끄는 값을 다르게 둔다 (히스테리시스).
  두 값은 실제 방에서 상태 줄의 밝기 값을 보고 맞춘다.
*/
#include "light.h"
#include "pins.h"
#include "pot.h"
#include "protocol.h"

// 처음엔 250 / 350 이었는데, 실제 방 (불 켬) 에서 재 보니 89 ~ 130 이라 늘 다크모드였다.
// 불 켠 방보다 훨씬 어두울 때 (불 끈 방, 손으로 가림) 만 켜지게 낮춤
const uint16_t DARK_ON = 40;  // 이보다 어두우면 다크모드
const uint16_t DARK_OFF = 60; // 이보다 밝아지면 다크모드 끔
const uint8_t READ_TICKS = 25; // 25틱 x 20ms = 0.5초마다

static uint16_t value = 1023;
static bool dark = false;

void light_begin()
{
    pinMode(PIN_LDR, INPUT);
    value = adc_read4(PIN_LDR);
    dark = (value < DARK_ON);
}

void light_tick()
{
    static uint8_t n = 0;
    if (++n < READ_TICKS)
        return;
    n = 0;
    value = adc_read4(PIN_LDR);
    const bool next = dark ? (value < DARK_OFF) : (value < DARK_ON);
    if (next != dark)
    {
        dark = next;
        proto_start();
        proto_put("E,DARK,");
        proto_putInt(dark ? 1 : 0);
        proto_end();
    }
}

uint16_t light_value() { return value; }
bool light_dark() { return dark; }
