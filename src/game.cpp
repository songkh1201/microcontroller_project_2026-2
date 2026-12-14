/*
  게임 규칙 (docs/design.md 2장)

  좌표 : 1칸 = 1000, 모든 물체는 "나 기준 상대 위치".
         내가 오른쪽으로 dx 움직이면 물체들의 x 에서 dx 를 뺀다.
*/
#include "game.h"
#include "light.h"
#include "protocol.h"
#include "buzzer.h"
#include "timer1.h"
#include "smudge.h"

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

// 난이도가 높을수록 자주 : 난이도 1 은 9.1~11.1초, 5 는 5.5~7.5초 간격
// (처음엔 1 이 5.8~7.3초, 5 가 3~4.5초였는데 1단계도 너무 어려워서 약 1.6배로 늘림)
static int32_t meteorGap()
{
    return 10000L - g.diff * 900L + random(0, 2000);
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

// ── 적과 총알 ─────────────────────────────────────────
const uint8_t MAX_SHOT = 4;  // 내 총알
const uint8_t MAX_ESHOT = 3; // 적 총알

struct Enemy
{
    bool on;
    int16_t x, y;   // 나 기준 상대 위치 (내가 움직이면 같이 밀림)
    int16_t tx, ty; // 가려는 곳 (나 기준, 밀리지 않음 -> 적이 나를 따라온다)
    uint8_t hp, hpMax;
    uint8_t tier; // 0~3 : 클수록 체력 많고 자주 쏨
    int32_t fireWait;
};

struct Shot // 내 총알 : 총구 위치에서 곧장 앞으로
{
    bool on;
    int16_t x, y;
    uint16_t left;
};

struct EShot // 적 총알 : 쏜 순간 내가 있던 곳으로
{
    bool on;
    int16_t x, y;   // 떨어질 곳
    int16_t ox, oy; // 쏜 곳 (그림용)
    uint16_t left;
};

static Enemy en;
static int32_t enemyWait; // 다음 적까지 남은 시간 (ms)
static uint8_t kills;      // 이번 판에 격추한 적 수 -> 다음 적의 단계
static Shot shots[MAX_SHOT];
static EShot eshots[MAX_ESHOT];
static int16_t fireCd[2]; // 총마다 다음 연사까지 남은 시간 (ms)
static bool firePrev[2];

static int32_t enemyFireGap()
{
    return (3000L - g.diff * 300L) * ENEMY_FIRE_PCT[en.tier] / 100 + random(0, 800);
}

static void spawnEnemy()
{
    en.on = true;
    en.x = randomCell();
    en.y = randomCell();
    en.tx = en.x;
    en.ty = en.y;
    en.tier = kills < ENEMY_TIERS - 1 ? kills : ENEMY_TIERS - 1;
    en.hpMax = g.diff * (ENEMY_HP_PER_DIFF + en.tier);
    en.hp = en.hpMax;
    en.fireWait = 1500;
    sendEvent("ENEMY", en.hp);
    buzzer_play(SND_ENEMY);
}

// 한 축을 목표 쪽으로 최대 step 만큼
static int16_t approach(int16_t v, int16_t target, int16_t step)
{
    if (v < target)
        return (target - v > step) ? v + step : target;
    return (v - target > step) ? v - step : target;
}

static void stepEnemy(uint16_t dt)
{
    if (!en.on)
    {
        enemyWait -= dt;
        if (enemyWait <= 0)
            spawnEnemy();
        return;
    }

    // 떠다니기 : 목표에 닿으면 3 x 3 안의 다른 곳을 고른다
    const int16_t step = (int16_t)((uint32_t)dt * ENEMY_SPEED / 1000);
    en.x = approach(en.x, en.tx, step);
    en.y = approach(en.y, en.ty, step);
    if (en.x == en.tx && en.y == en.ty)
    {
        en.tx = (int16_t)random(-CELL, CELL + 1);
        en.ty = (int16_t)random(-CELL, CELL + 1);
    }

    // 쏘기 : 지금 내 위치 (0, 0) 를 겨눈다
    en.fireWait -= dt;
    if (en.fireWait <= 0)
    {
        en.fireWait = enemyFireGap();
        for (uint8_t i = 0; i < MAX_ESHOT; i++)
        {
            if (!eshots[i].on)
            {
                eshots[i] = {true, 0, 0, en.x, en.y, ESHOT_MS};
                break;
            }
        }
    }
}

static void stepShots(uint16_t dt)
{
    // 내 총알 : 도착 순간 적 몸통 폭 안이면 맞음
    for (uint8_t i = 0; i < MAX_SHOT; i++)
    {
        Shot &s = shots[i];
        if (!s.on)
            continue;
        if (s.left > dt)
        {
            s.left -= dt;
            continue;
        }
        s.on = false;
        if (en.on && abs(s.x - en.x) < ENEMY_HALF_W && abs(s.y - en.y) < HIT_HALF)
        {
            en.hp--;
            sendEvent("EHIT", en.hp);
            if (en.hp == 0)
            {
                en.on = false;
                g.score += 100 * (en.tier + 1);
                if (kills < 255)
                    kills++;
                enemyWait = ENEMY_RESPAWN_MS;
                sendEvent("EDOWN", g.score);
            }
        }
    }

    // 적 총알 : 도착 순간 내 칸이면 HP -1
    for (uint8_t i = 0; i < MAX_ESHOT && g.state == ST_PLAY; i++)
    {
        EShot &e = eshots[i];
        if (!e.on)
            continue;
        if (e.left > dt)
        {
            e.left -= dt;
            continue;
        }
        e.on = false;
        if (abs(e.x) < HIT_HALF && abs(e.y) < HIT_HALF)
            damage(ESHOT_DAMAGE);
    }
}

static void fire(uint8_t side) // 0 왼쪽 총, 1 오른쪽 총
{
    for (uint8_t i = 0; i < MAX_SHOT; i++)
    {
        if (!shots[i].on)
        {
            shots[i] = {true, (int16_t)(side ? GUN_OFFSET : -GUN_OFFSET), 0, SHOT_MS};
            return;
        }
    }
}

// ── 공통 ──────────────────────────────────────────────
void game_reset()
{
    g.state = ST_READY;
    g.hp = HP_MAX;
    g.score = 0;
    smudge_reset();
    g.travelX = 0;
    g.travelY = 0;
    for (uint8_t i = 0; i < MAX_METEOR; i++)
        met[i].on = false;
    meteorWait = 3000; // 시작하고 3초 뒤 첫 운석

    en.on = false;
    kills = 0;
    enemyWait = 4000; // 시작하고 4초 뒤 첫 적 (처음엔 2초)
    for (uint8_t i = 0; i < MAX_SHOT; i++)
        shots[i].on = false;
    for (uint8_t i = 0; i < MAX_ESHOT; i++)
        eshots[i].on = false;
    firePrev[0] = firePrev[1] = false;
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
    g.speed = 1; // 시작은 1배속, 가변저항이 절반을 넘으면 바로 2배속으로 바뀜
    g.state = ST_PLAY;
    proto_send("E,START");
}

void game_step(uint16_t dt)
{
    if (g.state != ST_PLAY)
        return;
    stepMeteors(dt);
    stepEnemy(dt);
    stepShots(dt);
    smudge_step(dt);
}

void game_guns(bool left, bool right)
{
    const bool now[2] = {left, right};
    for (uint8_t i = 0; i < 2; i++)
    {
        if (now[i] && !firePrev[i])
        {
            fire(i); // 누르는 순간 1발
            fireCd[i] = FIRE_REPEAT_MS;
        }
        else if (now[i])
        {
            fireCd[i] -= TICK_MS; // 연사 간격은 배속과 상관없이 실제 시간
            if (fireCd[i] <= 0)
            {
                fire(i); // 누르고 있으면 0.5초마다 1발
                fireCd[i] += FIRE_REPEAT_MS;
            }
        }
        firePrev[i] = now[i];
    }
}

bool game_enemyX(int16_t *x)
{
    if (!en.on)
        return false;
    *x = en.x;
    return true;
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
    en.x = clampPos((int32_t)en.x - dx);
    en.y = clampPos((int32_t)en.y - dy);
    for (uint8_t i = 0; i < MAX_SHOT; i++)
    {
        shots[i].x = clampPos((int32_t)shots[i].x - dx);
        shots[i].y = clampPos((int32_t)shots[i].y - dy);
    }
    for (uint8_t i = 0; i < MAX_ESHOT; i++)
    {
        EShot &e = eshots[i];
        e.x = clampPos((int32_t)e.x - dx);
        e.y = clampPos((int32_t)e.y - dy);
        e.ox = clampPos((int32_t)e.ox - dx);
        e.oy = clampPos((int32_t)e.oy - dy);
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

// $S,상태,난이도,배속,HP,점수,얼룩,습도x10,버튼,이동X,이동Y,밝기,어두움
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
    proto_putChar(',');
    proto_putInt(light_value());
    proto_putChar(',');
    proto_putInt(light_dark() ? 1 : 0);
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
    // 적 E:x:y:체력:최대체력:단계
    if (en.on)
    {
        putObj('E', en.x, en.y);
        proto_putChar(':');
        proto_putInt(en.hp);
        proto_putChar(':');
        proto_putInt(en.hpMax);
        proto_putChar(':');
        proto_putInt(en.tier);
    }
    // 내 총알 B:x:y:진행%
    for (uint8_t i = 0; i < MAX_SHOT; i++)
    {
        if (!shots[i].on)
            continue;
        putObj('B', shots[i].x, shots[i].y);
        proto_putChar(':');
        proto_putInt((int32_t)(SHOT_MS - shots[i].left) * 100 / SHOT_MS);
    }
    // 적 총알 b:x:y:쏜x:쏜y:진행%
    for (uint8_t i = 0; i < MAX_ESHOT; i++)
    {
        const EShot &e = eshots[i];
        if (!e.on)
            continue;
        putObj('b', e.x, e.y);
        proto_putChar(':');
        proto_putInt(e.ox / 10);
        proto_putChar(':');
        proto_putInt(e.oy / 10);
        proto_putChar(':');
        proto_putInt((int32_t)(ESHOT_MS - e.left) * 100 / ESHOT_MS);
    }
    proto_end();
}
