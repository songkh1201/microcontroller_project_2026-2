// 앞유리 얼룩 + DHT22 입김 닦기
#pragma once
#include <Arduino.h>

void smudge_begin();

// 새 게임 : 얼룩 없음, 다음 얼룩 시간 정하기
void smudge_reset();

// 게임 시간 진행 (배속 적용). 때가 되면 얼룩이 생긴다
void smudge_step(uint16_t dtMs);

// 지금 바로 얼룩 만들기 (무작위 사건, PC 의 SMUDGE 명령)
void smudge_start();

// 20ms 마다 (실제 시간). 얼룩이 있으면 2초마다 습도를 읽어 얼룩을 줄인다
void smudge_tick();
