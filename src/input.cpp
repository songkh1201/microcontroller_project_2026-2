/*
  버튼 4개 : 내부 풀업, 누르면 LOW

    D2 왼쪽 이동   INT0      (값이 바뀔 때마다)
    D3 오른쪽 이동 INT1      (값이 바뀔 때마다)
    D7 왼쪽 총     PCINT23   (PCINT2 그룹, 포트 D)
    D8 오른쪽 총   PCINT0    (PCINT0 그룹, 포트 B)

  ISR 은 핀을 읽어 "지금 눌려 있는지" 만 저장한다.
  누르고 있는 동안 움직이기 / 연사는 20ms 틱에서 이 값을 보고 처리한다.
  (틱 간격 20ms 가 채터링보다 길어서 따로 디바운스하지 않아도 된다)

  D4 초음파 Echo 도 PCINT2 그룹이라 같은 ISR 에서 sonar 로 넘긴다.
*/
#include "input.h"
#include "pins.h"
#include "sonar.h"
#include <avr/interrupt.h>

static volatile bool kLeft, kRight, kFireL, kFireR;

ISR(INT0_vect) { kLeft = !(PIND & (1 << PD2)); }
ISR(INT1_vect) { kRight = !(PIND & (1 << PD3)); }

// PCINT2 그룹 (포트 D) 에는 D7 왼쪽 총과 D4 초음파 Echo 가 같이 있다.
// 어느 핀이 바뀌었는지는 이전 값과 비교해서 안다.
static bool lastEcho = false;

ISR(PCINT2_vect)
{
    const uint8_t pd = PIND;
    kFireL = !(pd & (1 << PD7));

    const bool echo = pd & (1 << PD4);
    if (echo != lastEcho)
    {
        lastEcho = echo;
        sonar_echoEdge(echo);
    }
}

ISR(PCINT0_vect) { kFireR = !(PINB & (1 << PB0)); }

void input_begin()
{
    pinMode(PIN_BTN_LEFT, INPUT_PULLUP);
    pinMode(PIN_BTN_RIGHT, INPUT_PULLUP);
    pinMode(PIN_FIRE_L, INPUT_PULLUP);
    pinMode(PIN_FIRE_R, INPUT_PULLUP);

    // 처음 상태
    kLeft = !(PIND & (1 << PD2));
    kRight = !(PIND & (1 << PD3));
    kFireL = !(PIND & (1 << PD7));
    kFireR = !(PINB & (1 << PB0));

    // INT0, INT1 : 값이 바뀔 때마다 (ISCn1 = 0, ISCn0 = 1)
    EICRA = (1 << ISC10) | (1 << ISC00);
    EIFR = (1 << INTF1) | (1 << INTF0);
    EIMSK = (1 << INT1) | (1 << INT0);

    // PCINT : D7 (PCINT23), D8 (PCINT0)
    PCMSK2 |= (1 << PCINT23);
    PCMSK0 |= (1 << PCINT0);
    PCIFR = (1 << PCIF2) | (1 << PCIF0);
    PCICR |= (1 << PCIE2) | (1 << PCIE0);
}

Keys input_keys()
{
    Keys k;
    noInterrupts();
    k.left = kLeft;
    k.right = kRight;
    k.fireL = kFireL;
    k.fireR = kFireR;
    interrupts();
    return k;
}
