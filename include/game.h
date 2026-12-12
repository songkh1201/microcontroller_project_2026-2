// 게임 상태와 규칙
#pragma once
#include <Arduino.h>

// 1칸 = 1000. 모든 물체 위치는 "내 비행선 기준 상대 위치" 로 저장한다.
// 내가 움직이면 물체들을 반대로 민다 -> 나는 항상 가운데 칸.
const int16_t CELL = 1000;

// 버튼 이동 속도 : 20ms 마다 50 -> 초당 2.5칸
const int16_t MOVE_PER_TICK = 50;

struct Game
{
    int32_t travelX; // 지금까지 움직인 거리 (PC 배경 스크롤용)
    int32_t travelY;
};

extern Game g;

void game_begin();

// 내 비행선을 (dx, dy) 만큼 움직인다 (= 세상을 반대로 민다)
void game_movePlayer(int16_t dx, int16_t dy);
