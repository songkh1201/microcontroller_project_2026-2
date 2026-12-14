/*
  Space Pad - 우주선 조종 게임 컨트롤러 (Arduino UNO)

  구조
    ISR      : 버튼, 초음파 Echo, Timer1 틱 -> 깃발/값만 저장
    loop()   : 받은 명령 처리, 틱이 쌓여 있으면 20ms 단위로 게임을 한 번씩 진행

  상태 (game.h)
    READY --(START / 총 두 개)--> PLAY --(PAUSE)--> PAUSE --(RESUME)--> PLAY
    PLAY --(HP 0)--> OVER --(RESET / 총 두 개)--> READY
    RESET 명령은 어느 상태에서나 READY 로
*/
#include <Arduino.h>
#include <string.h>
#include "pins.h"
#include "timer1.h"
#include "input.h"
#include "outputs.h"
#include "game.h"
#include "sonar.h"
#include "protocol.h"
#include "buzzer.h"
#include "pot.h"
#include "smudge.h"
#include "light.h"

static bool streamOn = true; // 상태 줄을 계속 보낼지

// 서보 : 적이 1.5칸 옆에 있으면 가운데에서 60도 돌림. 화살표가 반대로 가면 DIR 을 -1 로
const int16_t SERVO_SWING = 60;
const int8_t SERVO_DIR = -1; // 서보는 각도가 커질수록 반시계(왼쪽)로 돈다

// PC 에서 온 명령 (protocol.cpp 가 부른다)
ProtoErr proto_onCommand(const char *cmd, const char *arg)
{
    if (strcmp(cmd, "PING") == 0)
    {
        proto_send("PONG");
        return ERR_REPLIED;
    }
    if (strcmp(cmd, "START") == 0)
    {
        if (g.state != ST_READY)
            return ERR_STATE;
        game_start();
        return ERR_NONE;
    }
    if (strcmp(cmd, "PAUSE") == 0)
    {
        if (g.state != ST_PLAY)
            return ERR_STATE;
        g.state = ST_PAUSE;
        return ERR_NONE;
    }
    if (strcmp(cmd, "RESUME") == 0)
    {
        if (g.state != ST_PAUSE)
            return ERR_STATE;
        g.state = ST_PLAY;
        return ERR_NONE;
    }
    if (strcmp(cmd, "RESET") == 0)
    {
        game_reset();
        return ERR_NONE;
    }
    if (strcmp(cmd, "SMUDGE") == 0) // 시연용 : 얼룩 바로 만들기
    {
        if (g.state != ST_PLAY)
            return ERR_STATE;
        smudge_start();
        return ERR_NONE;
    }
    if (strcmp(cmd, "STREAM") == 0)
    {
        if (!arg || (strcmp(arg, "0") != 0 && strcmp(arg, "1") != 0))
            return ERR_ARG;
        streamOn = (arg[0] == '1');
        return ERR_NONE;
    }
    if (strcmp(cmd, "BEEP") == 0) // 시연용 : 부저 소리 듣기 (1 = 운석, 2 = 적)
    {
        if (!arg || (strcmp(arg, "1") != 0 && strcmp(arg, "2") != 0))
            return ERR_ARG;
        buzzer_play(arg[0] == '1' ? SND_METEOR : SND_ENEMY);
        return ERR_NONE;
    }
    return ERR_UNKNOWN;
}

// 가변저항 : 시작 전에는 난이도, 비행 중에는 배속
static void readPot()
{
    const uint16_t v = pot_read();
    if (g.state == ST_READY)
    {
        g.diff = 1 + (uint32_t)v * 5 / 1024; // 1~5
    }
    else if (g.state == ST_PLAY)
    {
        // 가운데 근처에서 1x/2x 가 왔다갔다 하지 않게 ±30 여유 (히스테리시스)
        uint8_t sp = g.speed;
        if (v >= 512 + 30)
            sp = 2;
        else if (v < 512 - 30)
            sp = 1;
        if (sp != g.speed)
        {
            g.speed = sp;
            proto_start();
            proto_put("E,SPEED,");
            proto_putInt(sp);
            proto_end();
        }
    }
}

// 총 버튼 두 개를 함께 누르면 : READY -> 시작, OVER -> READY
static void checkBothFire(const Keys &k)
{
    static bool prevBoth = false;
    const bool both = k.fireL && k.fireR;
    if (both && !prevBoth)
    {
        if (g.state == ST_READY)
            game_start();
        else if (g.state == ST_OVER)
            game_reset();
    }
    prevBoth = both;
}

// 20ms 마다 한 번
static void onTick()
{
    const Keys k = input_keys();
    readPot();
    checkBothFire(k);
    const bool playing = (g.state == ST_PLAY);

    // 좌우 이동 : 누르고 있는 동안만 움직이고, 떼면 멈춘다
    int16_t dx = 0;
    if (k.left)
        dx -= MOVE_PER_TICK;
    if (k.right)
        dx += MOVE_PER_TICK;

    // 상하 이동 : 60ms (3틱) 마다 초음파 거리 변화만큼 '갈 거리' 에 쌓고,
    // 매 틱 좌우와 같은 속도 (MOVE_PER_TICK) 로 조금씩 간다.
    // (예전엔 60ms 마다 쌓인 거리를 한 번에 옮겨서 뚝뚝 끊겨 보였다)
    static int16_t pendY = 0;
    static uint8_t div3 = 0;
    const bool every3 = (++div3 >= 3);
    if (every3)
    {
        div3 = 0;
        const int16_t m = sonar_toMove(sonar_cycle());
        pendY = constrain(pendY + m, -PEND_Y_MAX, PEND_Y_MAX); // 너무 밀리지 않게
    }
    if (!playing)
        pendY = 0;
    const int16_t dy = constrain(pendY, -MOVE_PER_TICK, MOVE_PER_TICK);
    pendY -= dy;

    if (playing)
    {
        game_movePlayer(dx, dy);
        game_guns(k.fireL, k.fireR);
        game_step(TICK_MS * g.speed);
    }

    // 서보 화살표 : 적이 있는 쪽 (좌우만). 적이 없으면 가운데
    int16_t ex;
    if (playing && game_enemyX(&ex))
    {
        ex = constrain(ex, -1500, 1500);
        timer1_setServo((uint8_t)(90 + (int32_t)ex * SERVO_SWING * SERVO_DIR / 1500));
    }
    else
        timer1_setServo(90);

    outputs_setYellow(playing && k.left, playing && k.right);
    outputs_setHp(g.hp);
    outputs_meteorWarning(playing && game_meteorActive());
    outputs_setPropeller(playing ? g.hp : 0); // 비행 중에만 돈다
    buzzer_tick();
    smudge_tick();
    light_tick();

    // 60ms 마다 PC 로 상태 보내기
    if (every3 && streamOn)
    {
        const uint8_t keys = (k.left ? 1 : 0) | (k.right ? 2 : 0) | (k.fireL ? 4 : 0) | (k.fireR ? 8 : 0);
        game_sendFrames(keys);
    }
}

void setup()
{
    randomSeed(analogRead(A5) ^ micros()); // A5 는 비어 있어 값이 흔들림
    outputs_begin();
    buzzer_begin();
    input_begin();
    sonar_begin();
    pot_begin();
    smudge_begin();
    light_begin();
    game_begin();
    proto_begin();
    timer1_begin();
}

void loop()
{
    proto_poll();
    while (timer1_takeTick())
        onTick();
}
