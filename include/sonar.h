// 초음파 HC-SR04 : 손 높이 변화 -> 상하 이동
#pragma once
#include <Arduino.h>

void sonar_begin();

// input.cpp 의 PCINT2 ISR 이 Echo 핀이 바뀔 때마다 부른다
void sonar_echoEdge(bool high);

// 60ms 마다 부른다. 지난번 측정 결과(mm)를 꺼내고 새로 Trig 를 쏜다.
// 잴 수 없었으면 -1
int16_t sonar_cycle();

// 거리(mm) 변화를 상하 이동량으로 바꾼다 (1칸 = 1000, 위 = +)
int16_t sonar_toMove(int16_t mm);
