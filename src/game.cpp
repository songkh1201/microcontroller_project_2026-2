/*
  게임 규칙 (docs/design.md 2장)
*/
#include "game.h"
#include "protocol.h"

Game g;

static const char STATE_CHAR[] = {'R', 'P', 'Z', 'G'}; // READY PLAY PAUSE(Z) OVER(G)

void game_reset()
{
    g.state = ST_READY;
    g.hp = HP_MAX;
    g.score = 0;
    g.smudge = 0;
    g.travelX = 0;
    g.travelY = 0;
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

void game_movePlayer(int16_t dx, int16_t dy)
{
    g.travelX += dx;
    g.travelY += dy;
}

// $S,상태,난이도,배속,HP,점수,얼룩,습도x10,버튼,이동X,이동Y
// $O,물체1,물체2,...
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
    proto_putInt((g.travelX / 10) % 10000); // 1/100 칸 단위, 배경 스크롤에만 쓰므로 잘라서 보냄
    proto_putChar(',');
    proto_putInt((g.travelY / 10) % 10000);
    proto_end();

    proto_start();
    proto_put("O");
    proto_end();
}
