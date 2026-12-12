/*
  초음파 HC-SR04
    Trig : D12, Echo : D4 (PCINT20)

  pulseIn() 은 Echo 가 끝날 때까지 최대 수십 ms 를 멈춰 있으므로 쓰지 않는다.
  Echo 가 HIGH 가 되는 순간과 LOW 가 되는 순간을 핀 변화 인터럽트로 잡아서
  그 사이 시간을 잰다.  loop() 는 멈추지 않는다.

    거리(mm) = 시간(us) x 0.343 / 2 = 시간 x 343 / 2000

  상하 이동 : 손 거리가 변한 만큼 움직인다.
    3cm (30mm) 변화 = 1칸.  8mm 보다 작은 변화는 떨림으로 보고 무시.
    한 번에 150mm 넘게 튀면 손을 넣고 뺀 것으로 보고 기준만 다시 잡는다.
*/
#include "sonar.h"
#include "pins.h"
#include "game.h"

const int16_t MM_MIN = 20;
const int16_t MM_MAX = 500;
const int16_t MM_PER_CELL = 30;
const int16_t DEADBAND_MM = 8;
const int16_t JUMP_MM = 150;
const int8_t UP_SIGN = +1; // 손이 멀어지면 위로. 반대로 달았으면 -1

static volatile uint32_t riseUs;
static volatile uint32_t widthUs;
static volatile bool done;

static int16_t anchor = -1; // 기준 거리 (mm), -1 = 없음

void sonar_echoEdge(bool high)
{
    if (high)
    {
        riseUs = micros();
    }
    else
    {
        widthUs = micros() - riseUs;
        done = true;
    }
}

void sonar_begin()
{
    pinMode(PIN_TRIG, OUTPUT);
    digitalWrite(PIN_TRIG, LOW);
    pinMode(PIN_ECHO, INPUT);

    PCMSK2 |= (1 << PCINT20); // D4 Echo
    PCICR |= (1 << PCIE2);
}

int16_t sonar_cycle()
{
    int16_t mm = -1;

    noInterrupts();
    const bool ok = done;
    const uint32_t w = widthUs;
    done = false;
    interrupts();

    if (ok)
    {
        const uint32_t d = w * 343UL / 2000UL;
        if (d >= (uint32_t)MM_MIN && d <= (uint32_t)MM_MAX)
            mm = (int16_t)d;
    }

    // 다음 측정 : Trig 에 10us HIGH
    digitalWrite(PIN_TRIG, HIGH);
    delayMicroseconds(10);
    digitalWrite(PIN_TRIG, LOW);

    return mm;
}

int16_t sonar_toMove(int16_t mm)
{
    if (mm < 0)
    {
        anchor = -1; // 손이 없으면 기준을 버림 -> 다시 넣으면 그 자리가 기준
        return 0;
    }
    if (anchor < 0)
    {
        anchor = mm;
        return 0;
    }

    const int16_t d = mm - anchor;
    if (d > JUMP_MM || d < -JUMP_MM)
    {
        anchor = mm;
        return 0;
    }
    if (d < DEADBAND_MM && d > -DEADBAND_MM)
        return 0;

    anchor = mm;
    return (int16_t)((int32_t)d * CELL / MM_PER_CELL * UP_SIGN);
}
