// Timer1 : 20ms 게임 틱 + 서보 PWM (D9, OC1A)
#pragma once
#include <Arduino.h>

const uint8_t TICK_MS = 20;

void timer1_begin();

// 쌓인 틱이 있으면 하나 꺼내고 true
bool timer1_takeTick();

// 서보 각도 (0~180도)
void timer1_setServo(uint8_t deg);
