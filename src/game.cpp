/*
  게임 규칙 (docs/design.md 2장)

  좌표 : 1칸 = 1000, 모든 물체는 "나 기준 상대 위치".
         내가 오른쪽으로 dx 움직이면 물체들의 x 에서 dx 를 뺀다.
*/
#include "game.h"
#include "protocol.h"
#include "buzzer.h"

Game g;

static const char STATE_CHAR[] = {'R', 'P', 'Z', 'G'}; // READY PLAY PAUSE(Z) OVER(G)

// ── 운석 ──────────────────────────────────────────────
const uint8_t MAX_METEOR = 2;

struct Meteor
{
    bool on;
    int16_t x, y;  // 나 기준 상대 위치
    uint16_t left; // 도착까지 남은 시간 (ms)
};

static Meteor met[MAX_METEOR];
static int32_t meteorWait; // 다음 운석까지 남은 시간 (ms)

// 난이도가 높을수록 자주 : 난이도 1 은 5.8~7.3초, 5 는 3~4.5초 간격
static int32_t meteorGap()
{
    return 6500L - g.diff * 700L + random(0, 1500);
}

// 3 x 3 중 한 칸 (-1, 0, +1 칸)
static int16_t randomCell()
{
    return (int16_t)(random(-1, 2) * CELL);
}

static int16_t clampPos(int32_t v)
{
    if (v > 30000)
        return 30000;
    if (v < -30000)
        return -30000;
    return (int16_t)v;
}

static void sendEvent(const char *name, int32_t v)
{
    proto_start();
    proto_put("E,");
    proto_put(name);
    proto_putChar(',');
    proto_putInt(v);
    proto_end();
}

static void damage(uint8_t n)
{
    g.hp = (g.hp > n) ? g.hp - n : 0;
    sendEvent("HIT", n);
    if (g.hp == 0)
    {
        g.state = ST_OVER;
        sendEvent("OVER", g.score);
    }
}

static void spawnMeteor()
{
    for (uint8_t i = 0; i < MAX_METEOR; i++)
    {
        if (!met[i].on)
        {
            met[i].on = true;
            met[i].x = randomCell();
            met[i].y = randomCell();
            met[i].left = METEOR_MS;
            sendEvent("METEOR", i);
            buzzer_play(SND_METEOR);
            return;
        }
    }
}

static void stepMeteors(uint16_t dt)
{
    meteorWait -= dt;
    if (meteorWait <= 0)
    {
        spawnMeteor();
        meteorWait = meteorGap();
    }

    for (uint8_t i = 0; i < MAX_METEOR && g.state == ST_PLAY; i++)
    {
        Meteor &m = met[i];
        if (!m.on)
            continue;
        if (m.left > dt)
        {
            m.left -= dt;
            continue;
        }
        // 도착
        m.on = false;
        if (abs(m.x) < HIT_HALF && abs(m.y) < HIT_HALF)
            damage(METEOR_DAMAGE);
        else
            g.score += 10; // 피했음
    }
}

// ── 공통 ──────────────────────────────────────────────
void game_reset()
{
    g.state = ST_READY;
    g.hp = HP_MAX;
    g.score = 0;
    g.smudge = 0;
    g.travelX = 0;
    g.travelY = 0;
    for (uint8_t i = 0; i < MAX_METEOR; i++)
        met[i].on = false;
    meteorWait = 3000; // 시작하고 3초 뒤 첫 운석
}

void game_begin()
{
    g.diff = 1;
    g.speed = 1;
    g.hum10 = -1;
    game_reset();
}

void game_start()
{
    game_reset();
    g.state = ST_PLAY;
    proto_send("E,START");
}

void game_step(uint16_t dt)
{
    if (g.state != ST_PLAY)
        return;
    stepMeteors(dt);
}

bool game_meteorActive()
{
    for (uint8_t i = 0; i < MAX_METEOR; i++)
        if (met[i].on)
            return true;
    return false;
}

void game_movePlayer(int16_t dx, int16_t dy)
{
    g.travelX += dx;
    g.travelY += dy;
    for (uint8_t i = 0; i < MAX_METEOR; i++)
    {
        met[i].x = clampPos((int32_t)met[i].x - dx);
        met[i].y = clampPos((int32_t)met[i].y - dy);
    }
}

// ── PC 로 보내기 ──────────────────────────────────────
// 위치는 1/100 칸 단위 (x / 10) 로 줄여 보낸다
static void putObj(char type, int16_t x, int16_t y)
{
    proto_putChar(',');
    proto_putChar(type);
    proto_putChar(':');
    proto_putInt(x / 10);
    proto_putChar(':');
    proto_putInt(y / 10);
}

// $S,상태,난이도,배속,HP,점수,얼룩,습도x10,버튼,이동X,이동Y
// $O,물체,물체,...
void game_sendFrames(uint8_t keys)
{
    proto_start();
    proto_put("S,");
    proto_putChar(STATE_CHAR[g.state]);
    proto_putChar(',');
    proto_putInt(g.diff);
    proto_putChar(',');
    proto_putInt(g.speed);
    proto_putChar(',');
    proto_putInt(g.hp);
    proto_putChar(',');
    proto_putInt(g.score);
    proto_putChar(',');
    proto_putInt(g.smudge);
    proto_putChar(',');
    proto_putInt(g.hum10);
    proto_putChar(',');
    proto_putInt(keys);
    proto_putChar(',');
    proto_putInt((g.travelX / 10) % 10000); // 배경 스크롤에만 쓰므로 잘라서 보냄
    proto_putChar(',');
    proto_putInt((g.travelY / 10) % 10000);
    proto_end();

    proto_start();
    proto_put("O");
    // 운석 M:x:y:진행% (0 = 막 나타남, 100 = 도착)
    for (uint8_t i = 0; i < MAX_METEOR; i++)
    {
        if (!met[i].on)
            continue;
        putObj('M', met[i].x, met[i].y);
        proto_putChar(':');
        proto_putInt((int32_t)(METEOR_MS - met[i].left) * 100 / METEOR_MS);
    }
    proto_end();
}
