/*
  Space Pad - 우주선 조종 게임 컨트롤러 (Arduino UNO)

  구조
    ISR      : 버튼, 초음파 Echo, Timer1 틱 -> 깃발/값만 저장
    loop()   : 틱이 쌓여 있으면 20ms 단위로 게임을 한 번씩 진행
*/
#include <Arduino.h>
#include "pins.h"
#include "timer1.h"

void setup()
{
    timer1_begin();
}

void loop()
{
    while (timer1_takeTick())
    {
        // 20ms 마다 할 일 (다음 단계에서 채움)
    }
}
