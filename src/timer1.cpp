/*
  Timer1
    모드 14 (Fast PWM, TOP = ICR1), 분주 8
    16MHz / 8 = 2MHz  -> 1카운트 = 0.5us
    ICR1 = 39999      -> 40000 x 0.5us = 20ms 주기

  넘칠 때마다 (20ms) 인터럽트가 틱을 하나 쌓는다.
  ISR 에서는 숫자만 올리고, 게임 계산은 loop() 에서 한다.
*/
#include "timer1.h"
#include <avr/interrupt.h>

static volatile uint8_t tickPending = 0;

ISR(TIMER1_OVF_vect)
{
    if (tickPending < 255)
        tickPending++;
}

void timer1_begin()
{
    TCCR1A = (1 << WGM11);
    TCCR1B = (1 << WGM13) | (1 << WGM12);
    ICR1 = 39999;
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
