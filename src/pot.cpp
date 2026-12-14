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

static uint16_t readOnce(uint8_t ch)
{
    ADMUX = (1 << REFS0) | (ch & 0x07); // AVcc 기준, 채널 ch
    ADCSRA |= (1 << ADSC);
    while (ADCSRA & (1 << ADSC))
        ;
    return ADC;
}

uint16_t adc_read4(uint8_t pin)
{
    const uint8_t ch = pin - A0;
    readOnce(ch); // 채널을 바꾼 직후 첫 값은 버린다 (샘플 커패시터가 덜 충전됨)
    uint16_t sum = 0;
    for (uint8_t i = 0; i < 4; i++)
        sum += readOnce(ch);
    return sum / 4;
}

uint16_t pot_read()
{
    return adc_read4(PIN_POT);
}
