/*
  Space Pad - 우주선 조종 게임 컨트롤러 (Arduino UNO)

  구조
    ISR      : 버튼, 초음파 Echo, Timer1 틱 -> 깃발/값만 저장
    loop()   : 틱이 쌓여 있으면 20ms 단위로 게임을 한 번씩 진행
*/
#include <Arduino.h>
#include "pins.h"
#include "timer1.h"
#include "input.h"
#include "outputs.h"
#include "game.h"
#include "sonar.h"

// 20ms 마다 한 번
static void onTick()
{
    const Keys k = input_keys();

    // 좌우 이동 : 누르고 있는 동안만 움직이고, 떼면 멈춘다
    int16_t dx = 0;
    if (k.left)
        dx -= MOVE_PER_TICK;
    if (k.right)
        dx += MOVE_PER_TICK;
    // 상하 이동 : 60ms (3틱) 마다 초음파 거리 변화만큼
    int16_t dy = 0;
    static uint8_t sonarDiv = 0;
    if (++sonarDiv >= 3)
    {
        sonarDiv = 0;
        dy = sonar_toMove(sonar_cycle());
    }

    game_movePlayer(dx, dy);

    outputs_setYellow(k.left, k.right);
}

void setup()
{
    outputs_begin();
    input_begin();
    sonar_begin();
    game_begin();
    timer1_begin();
}

void loop()
{
    while (timer1_takeTick())
        onTick();
}
