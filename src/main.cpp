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
    game_movePlayer(dx, 0);

    outputs_setYellow(k.left, k.right);
}

void setup()
{
    outputs_begin();
    input_begin();
    game_begin();
    timer1_begin();
}

void loop()
{
    while (timer1_takeTick())
        onTick();
}
