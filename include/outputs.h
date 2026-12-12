// 출력 장치 (LED, NeoPixel, ...)
#pragma once
#include <Arduino.h>

void outputs_begin();

// 노란 LED : 이동 버튼을 누르고 있는 쪽만 켠다
void outputs_setYellow(bool left, bool right);

// NeoPixel 링 : HP 칸 수만큼 켠다 (바뀌었을 때만 실제로 보냄)
void outputs_setHp(uint8_t hp);

// 빨간 LED 2개 (릴레이) : 운석이 다가오는 동안 함께 깜빡임. 20ms 마다 부른다
void outputs_meteorWarning(bool active);

// 프로펠러 (DC 모터) : HP 한 칸마다 속도 단계. 0 이면 정지
void outputs_setPropeller(uint8_t hp);
