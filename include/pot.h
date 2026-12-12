// 가변저항 (ADC)
#pragma once
#include <Arduino.h>

void pot_begin();

// 0~1023 (4번 읽어 평균)
uint16_t pot_read();
