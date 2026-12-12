/*
  가변저항 B10K : A0 (ADC0)

  ADC 레지스터
    ADMUX  : REFS0 = 1 -> 기준 전압 AVcc (5V),  MUX = 0 -> ADC0
    ADCSRA : ADEN 켜기, 분주 128 -> 16MHz / 128 = 125kHz (ADC 는 50~200kHz 권장)
    ADSC 를 1 로 쓰면 변환 시작, 끝나면 0 으로 돌아온다 (약 104us)

  쓰임 (main.cpp)
    READY  : 난이도 1~5 (0~1023 을 5구간)
    PLAY   : 절반 이상이면 2배속
*/
#include "pot.h"
#include "pins.h"

void pot_begin()
{
    pinMode(PIN_POT, INPUT);
    ADCSRA = (1 << ADEN) | (1 << ADPS2) | (1 << ADPS1) | (1 << ADPS0);
}

static uint16_t readOnce()
{
    ADMUX = (1 << REFS0) | (PIN_POT - A0); // AVcc 기준, ADC0
    ADCSRA |= (1 << ADSC);
    while (ADCSRA & (1 << ADSC))
        ;
    return ADC;
}

uint16_t pot_read()
{
    uint16_t sum = 0;
    for (uint8_t i = 0; i < 4; i++)
        sum += readOnce();
    return sum / 4;
}
