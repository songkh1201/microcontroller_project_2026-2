// 조도센서 (ADC) : 어두우면 PC 화면을 다크모드로
#pragma once
#include <Arduino.h>

void light_begin();

// 20ms 틱마다 부른다. 0.5초마다 읽고, 어두움이 바뀌면 $E,DARK,0/1 을 보낸다
void light_tick();

uint16_t light_value(); // 마지막으로 읽은 밝기 0~1023 (클수록 밝음)
bool light_dark();      // 지금 어두움으로 보고 있는지
