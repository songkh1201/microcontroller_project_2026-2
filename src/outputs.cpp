/*
  출력 장치

  노란 LED : A2 (왼쪽 2개), A3 (오른쪽 2개)
    핀 -> 330Ω -> LED 양극, LED 음극 -> GND  (HIGH = 켜짐)
    핀 하나에 LED 2개 (각자 저항) -> 약 9mA x 2 = 18mA
*/
#include "outputs.h"
#include "pins.h"

void outputs_begin()
{
    pinMode(PIN_LED_YL, OUTPUT);
    pinMode(PIN_LED_YR, OUTPUT);
    outputs_setYellow(false, false);
}

void outputs_setYellow(bool left, bool right)
{
    digitalWrite(PIN_LED_YL, left ? HIGH : LOW);
    digitalWrite(PIN_LED_YR, right ? HIGH : LOW);
}
