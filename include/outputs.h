// 출력 장치 (LED, ...)
#pragma once
#include <Arduino.h>

void outputs_begin();

// 노란 LED : 이동 버튼을 누르고 있는 쪽만 켠다
void outputs_setYellow(bool left, bool right);
