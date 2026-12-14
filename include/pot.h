// 가변저항 (ADC)
#pragma once
#include <Arduino.h>

void pot_begin();

// 0~1023 (4번 읽어 평균)
uint16_t pot_read();

// 아날로그 핀 pin 을 4번 읽어 평균 (조도센서도 같이 씀)
uint16_t adc_read4(uint8_t pin);
