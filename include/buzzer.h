// 수동 부저 (Timer2)
#pragma once
#include <Arduino.h>

enum Sound : uint8_t
{
    SND_NONE,
    SND_METEOR // 운석 : 높은 삑삑 3번
};

void buzzer_begin();

// 소리 시작
void buzzer_play(Sound s);

// 20ms 마다 부른다
void buzzer_tick();
