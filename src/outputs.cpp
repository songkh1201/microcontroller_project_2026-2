/*
  출력 장치

  노란 LED : A2 (왼쪽 2개), A3 (오른쪽 2개)
    핀 -> 330Ω -> LED 양극, LED 음극 -> GND  (HIGH = 켜짐)
    핀 하나에 LED 2개 (각자 저항) -> 약 9mA x 2 = 18mA

  NeoPixel Ring 16 (GRBW) : D6
    HP 1칸 = LED 1개.  4 이하 빨강, 8 이하 노랑, 그 이상 초록.
    show() 는 약 0.6ms 동안 인터럽트를 막으므로 HP 가 바뀔 때만 부른다.
*/
#include "outputs.h"
#include "pins.h"
#include "game.h"
#include <Adafruit_NeoPixel.h>

const uint8_t RING_COUNT = 16;
const uint8_t RING_BRIGHTNESS = 40; // 0~255, 너무 밝지 않게 (전류도 줄임)

static Adafruit_NeoPixel ring(RING_COUNT, PIN_NEOPIXEL, NEO_GRBW + NEO_KHZ800);
static int16_t shownHp = -1;

void outputs_begin()
{
    pinMode(PIN_LED_YL, OUTPUT);
    pinMode(PIN_LED_YR, OUTPUT);
    outputs_setYellow(false, false);

    ring.begin();
    ring.setBrightness(RING_BRIGHTNESS);
    ring.clear();
    ring.show();
}

void outputs_setYellow(bool left, bool right)
{
    digitalWrite(PIN_LED_YL, left ? HIGH : LOW);
    digitalWrite(PIN_LED_YR, right ? HIGH : LOW);
}

void outputs_setHp(uint8_t hp)
{
    if (hp == shownHp)
        return;
    shownHp = hp;

    uint32_t color;
    if (hp <= 4)
        color = ring.Color(255, 0, 0, 0);
    else if (hp <= 8)
        color = ring.Color(255, 170, 0, 0);
    else
        color = ring.Color(0, 255, 0, 0);

    for (uint8_t i = 0; i < RING_COUNT; i++)
        ring.setPixelColor(i, i < hp ? color : 0);
    ring.show();
}
