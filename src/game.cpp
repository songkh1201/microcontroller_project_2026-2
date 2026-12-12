/*
  게임 규칙 (docs/design.md 2장)
*/
#include "game.h"

Game g;

void game_begin()
{
    g.travelX = 0;
    g.travelY = 0;
}

void game_movePlayer(int16_t dx, int16_t dy)
{
    g.travelX += dx;
    g.travelY += dy;
}
