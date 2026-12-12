/*
  출력 장치

  노란 LED : A2 (왼쪽 2개), A3 (오른쪽 2개)
    핀 -> 330Ω -> LED 양극, LED 음극 -> GND  (HIGH = 켜짐)
    핀 하나에 LED 2개 (각자 저항) -> 약 9mA x 2 = 18mA

  릴레이 (1채널) : D10, 점퍼 H (HIGH = 켜짐)
    COM <- 어댑터 5V,  NO -> 빨간 LED 2개 (각 220Ω) -> GND
    운석이 다가오는 동안 240ms 마다 붙였다 떼서 두 LED 가 함께 깜빡인다 (방향은 알려주지 않음).

  DC 모터 (TB6612FNG) : PWMA = D5 (Timer0 OC0B, analogWrite 약 980Hz)
    STBY, AIN1 -> 5V 고정,  AIN2 -> GND 고정  (한 방향으로만 돈다)
    HP 1~16 -> 듀티 30~100% (77~255) 를 16단계로.  HP 0 -> 정지
    기어드 모터는 듀티가 너무 낮으면 돌지 않아서 30% 부터 시작한다.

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

    pinMode(PIN_MOTOR_PWM, OUTPUT);
    analogWrite(PIN_MOTOR_PWM, 0);

    pinMode(PIN_RELAY, OUTPUT);
    digitalWrite(PIN_RELAY, LOW);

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

void outputs_meteorWarning(bool active)
{
    // 24틱 (480ms) 한 주기 : 앞 12틱 켜짐, 뒤 12틱 꺼짐 -> 약 2Hz.  운석이 나타나면 켜짐부터
    static uint8_t phase = 0;
    bool on = false;
    if (active)
    {
        on = (phase < 12);
        phase = (phase + 1) % 24;
    }
    else
        phase = 0;
    digitalWrite(PIN_RELAY, on ? HIGH : LOW);
}

void outputs_setPropeller(uint8_t hp)
{
    const uint8_t DUTY_MIN = 77; // 30%
    static int16_t shown = -1;
    if (hp == shown)
        return;
    shown = hp;

    uint8_t duty = 0;
    if (hp > 0)
        duty = DUTY_MIN + (uint16_t)(hp - 1) * (255 - DUTY_MIN) / (HP_MAX - 1);
    analogWrite(PIN_MOTOR_PWM, duty);
}
