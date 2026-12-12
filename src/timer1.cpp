/*
  Timer1
    모드 14 (Fast PWM, TOP = ICR1), 분주 8
    16MHz / 8 = 2MHz  -> 1카운트 = 0.5us
    ICR1 = 39999      -> 40000 x 0.5us = 20ms 주기

  넘칠 때마다 (20ms) 인터럽트가 틱을 하나 쌓는다.
  ISR 에서는 숫자만 올리고, 게임 계산은 loop() 에서 한다.

  같은 주기 20ms 가 서보 SG90 의 펄스 주기와 같으므로 OC1A (D9) 로 서보 펄스도 낸다.
    OCR1A = 펄스 폭(us) x 2
    0도 500us, 90도 1450us, 180도 2400us  (10차시 실습 값)
  하드웨어가 펄스를 만들어서 NeoPixel 이 인터럽트를 막아도 서보가 떨리지 않는다.
*/
#include "timer1.h"
#include "pins.h"
#include <avr/interrupt.h>

static volatile uint8_t tickPending = 0;

ISR(TIMER1_OVF_vect)
{
    if (tickPending < 255)
        tickPending++;
}

void timer1_begin()
{
    pinMode(PIN_SERVO, OUTPUT);
    TCCR1A = (1 << COM1A1) | (1 << WGM11); // OC1A : 비교 일치에서 LOW, BOTTOM 에서 HIGH
    TCCR1B = (1 << WGM13) | (1 << WGM12);
    ICR1 = 39999;
    OCR1A = 1450 * 2; // 90도
    TCNT1 = 0;
    TIMSK1 = (1 << TOIE1);
    TCCR1B |= (1 << CS11); // 분주 8 로 시작
}

bool timer1_takeTick()
{
    bool got = false;
    noInterrupts();
    if (tickPending > 0)
    {
        tickPending--;
        got = true;
    }
    interrupts();
    return got;
}

void timer1_setServo(uint8_t deg)
{
    if (deg > 180)
        deg = 180;
    const uint16_t us = 500 + (uint32_t)deg * 1900 / 180;
    OCR1A = us * 2; // 16비트 레지스터 : 컴파일러가 TEMP 순서를 맞춰 쓴다 (loop 에서만 씀)
}
