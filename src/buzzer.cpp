/*
  수동 부저 : D11 (OC2A)

  Timer2 CTC 모드, 분주 128, OC2A 토글
    16MHz / 128 = 125kHz
    핀이 OCR2A + 1 카운트마다 뒤집힘 -> 주파수 = 125000 / (2 x (OCR2A + 1))
    OCR2A = 62500 / f - 1          (f = 245Hz ~ 31kHz)

  핀은 하드웨어가 뒤집으므로 CPU 는 주파수만 바꿔 주면 된다.
  어떤 소리를 낼지는 20ms 틱마다 buzzer_tick() 이 정한다.
*/
#include "buzzer.h"
#include "pins.h"

static Sound cur = SND_NONE;
static uint8_t step = 0; // 소리 시작 후 지난 틱 수

static void toneOn(uint16_t hz)
{
    OCR2A = (uint8_t)(62500UL / hz - 1);
    TCCR2A = (1 << WGM21) | (1 << COM2A0); // CTC, OC2A 토글
    TCCR2B = (1 << CS22) | (1 << CS20);    // 분주 128
}

static void toneOff()
{
    TCCR2A = (1 << WGM21); // OC2A 끊기
    TCCR2B = 0;            // 타이머 정지
    digitalWrite(PIN_BUZZER, LOW);
}

void buzzer_begin()
{
    pinMode(PIN_BUZZER, OUTPUT);
    toneOff();
}

void buzzer_play(Sound s)
{
    if (s == SND_ENEMY && cur == SND_METEOR)
        return; // 운석 우선
    cur = s;
    step = 0;
}

void buzzer_tick()
{
    switch (cur)
    {
    case SND_METEOR:
        // 100ms 켜고 80ms 끄기 x 3번 (2400Hz)
        if (step >= 27)
            cur = SND_NONE;
        else if (step % 9 < 5)
            toneOn(2400);
        else
            toneOff();
        break;

    case SND_ENEMY:
        // 500 -> 1450Hz 로 올라가는 소리 2번 (각 400ms)
        if (step >= 40)
            cur = SND_NONE;
        else
            toneOn(500 + (step % 20) * 50);
        break;

    default:
        break;
    }

    if (cur == SND_NONE)
        toneOff();
    else
        step++;
}
