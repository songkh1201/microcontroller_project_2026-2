// 게임 상태와 규칙
#pragma once
#include <Arduino.h>

// 1칸 = 1000. 모든 물체 위치는 "내 비행선 기준 상대 위치" 로 저장한다.
// 내가 움직이면 물체들을 반대로 민다 -> 나는 항상 가운데 칸.
const int16_t CELL = 1000;

// 버튼 이동 속도 : 20ms 마다 50 -> 초당 2.5칸
const int16_t MOVE_PER_TICK = 50;
const int16_t PEND_Y_MAX = 2000; // 상하 : 아직 못 간 거리는 2칸까지만 모아 둔다

const uint8_t HP_MAX = 16;

// 운석 : 5초 동안 다가오고, 도착 순간 내 칸 (가로세로 ±500) 이면 HP -2
const uint16_t METEOR_MS = 5000;
const uint8_t METEOR_DAMAGE = 2;
const int16_t HIT_HALF = 500;

// 적 : 초당 0.6칸으로 떠다님, 쓰러뜨리면 6초 뒤 새 적 (처음엔 3초, 너무 어려워서 늘림)
//   단계 (tier) 0~3 : 격추할 때마다 다음 단계 적이 나옴 (3 단계부터는 계속 3)
//   체력 = 난이도 x (2 + 단계)       예) 난이도 1 : 2, 3, 4, 5
//   쏘는 간격 = 기본 간격 x 단계별 % 예) 100, 80, 65, 50 %
//   점수 = 100 x (단계 + 1)
const uint8_t ENEMY_HP_PER_DIFF = 2;
const uint8_t ENEMY_TIERS = 4;
const uint8_t ENEMY_FIRE_PCT[ENEMY_TIERS] = {100, 80, 65, 50};
const int16_t ENEMY_SPEED = 600; // 1초에 (1000 = 1칸)
const int16_t ENEMY_HALF_W = 450; // 적 몸통 폭의 절반
const int32_t ENEMY_RESPAWN_MS = 6000;

// 적 총알 : 쏜 순간 내 위치로 1.5초, 맞으면 HP -1
const uint16_t ESHOT_MS = 1500;
const uint8_t ESHOT_DAMAGE = 1;

// 내 총 : 중심에서 좌우 0.3칸, 총알 0.4초, 누르고 있으면 0.5초마다
const int16_t GUN_OFFSET = 300;
const uint16_t SHOT_MS = 400;
const int16_t FIRE_REPEAT_MS = 500;

enum GameState : uint8_t
{
    ST_READY, // 난이도 고르는 중
    ST_PLAY,
    ST_PAUSE,
    ST_OVER
};

struct Game
{
    GameState state;
    uint8_t diff;  // 난이도 1~5
    uint8_t speed; // 배속 1 또는 2
    uint8_t hp;
    uint16_t score;
    uint8_t smudge; // 앞유리 얼룩 0~100
    int16_t hum10;  // 마지막 습도 x10, 모르면 -1
    int32_t travelX; // 지금까지 움직인 거리 (PC 배경 스크롤용)
    int32_t travelY;
};

extern Game g;

void game_begin();

// READY -> PLAY
void game_start();

// 아무 상태 -> READY (처음 상태로)
void game_reset();

// 게임 세계를 dtMs 만큼 진행 (배속이면 2배 시간)
void game_step(uint16_t dtMs);

// 총 버튼 상태 (20ms 마다). 누르는 순간 1발, 누르고 있으면 0.5초마다 1발
void game_guns(bool left, bool right);

// 적이 있으면 x 위치를 알려주고 true (서보 화살표용)
bool game_enemyX(int16_t *x);

// 다가오는 운석이 있는지 (경고 LED 용)
bool game_meteorActive();

// 내 비행선을 (dx, dy) 만큼 움직인다 (= 세상을 반대로 민다)
void game_movePlayer(int16_t dx, int16_t dy);

// 상태 줄과 물체 줄을 PC 로 보낸다
void game_sendFrames(uint8_t keys);
