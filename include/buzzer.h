// 수동 부저 (Timer2)
#pragma once
#include <Arduino.h>

enum Sound : uint8_t
{
    SND_NONE,
    SND_METEOR, // 운석 : 높은 삑삑 3번
    SND_ENEMY   // 적 : 낮은 소리에서 높은 소리로 올라가는 사이렌 2번
};

void buzzer_begin();

// 소리 시작. 운석 소리가 나는 중이면 적 소리는 무시한다 (운석 우선).
void buzzer_play(Sound s);

// 20ms 마다 부른다
void buzzer_tick();
