/*
  앞유리 얼룩 + DHT22 (A1)

  - 비행 중 15~30초마다 무작위로 얼룩이 생긴다 (g.smudge = 100).
  - 얼룩이 있는 동안 2초마다 습도를 읽는다 (DHT22 는 2초에 한 번만 잴 수 있음).
    처음 읽은 값이 기준. 입김을 불면 습도가 오른다.
      남은 얼룩 = 100 - (지금 습도 - 기준 습도) x 10
    -> 기준보다 10% 오르면 완전히 지워진다. 얼룩은 줄기만 하고 다시 늘지 않는다.
  - 다 지우면 +20점, 다음 얼룩 시간을 다시 정한다.

  DHT22 읽기는 약 4ms 동안 인터럽트를 막는다.
  그래서 얼룩이 있을 때만 읽고, PC 는 답이 없으면 명령을 다시 보낸다 (protocol.md).
*/
#include "smudge.h"
#include "pins.h"
#include "game.h"
#include "protocol.h"
#include <DHT.h>

const uint16_t READ_MS = 2000;
const uint8_t CLEAR_PER_PERCENT = 10; // 습도 1% 오를 때 줄어드는 얼룩

static DHT dht(PIN_DHT, DHT22);
static int32_t wait;      // 다음 얼룩까지 남은 게임 시간 (ms)
static float base;        // 기준 습도, 아직 없으면 NAN
static uint32_t lastRead; // 마지막으로 읽은 때 (millis)

static void sendEvent(const char *name, int32_t v)
{
    proto_start();
    proto_put("E,");
    proto_put(name);
    proto_putChar(',');
    proto_putInt(v);
    proto_end();
}

void smudge_begin()
{
    dht.begin();
}

void smudge_reset()
{
    g.smudge = 0;
    wait = random(15000, 30001);
    base = NAN;
}

void smudge_start()
{
    g.smudge = 100;
    base = NAN;
    lastRead = millis() - READ_MS; // 바로 기준 습도를 읽게
    sendEvent("SMUDGE", 100);
}

void smudge_step(uint16_t dt)
{
    if (g.smudge > 0)
        return;
    wait -= dt;
    if (wait <= 0)
        smudge_start();
}

void smudge_tick()
{
    if (g.state != ST_PLAY || g.smudge == 0)
        return;
    if (millis() - lastRead < READ_MS)
        return;
    lastRead = millis();

    const float h = dht.readHumidity();
    if (isnan(h))
        return; // 못 읽었으면 2초 뒤 다시
    g.hum10 = (int16_t)(h * 10);

    if (isnan(base) || h < base)
    {
        base = h; // 기준은 가장 낮았던 습도
        return;
    }

    const int16_t target = 100 - (int16_t)((h - base) * CLEAR_PER_PERCENT);
    if (target < (int16_t)g.smudge)
        g.smudge = (target < 0) ? 0 : target;

    if (g.smudge == 0)
    {
        g.score += 20;
        wait = random(15000, 30001);
        sendEvent("CLEAN", g.score);
    }
}
