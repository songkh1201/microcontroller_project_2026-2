// 입력: 버튼 4개 (인터럽트)
#pragma once
#include <Arduino.h>

struct Keys
{
    bool left;  // 왼쪽 이동
    bool right; // 오른쪽 이동
    bool fireL; // 왼쪽 총
    bool fireR; // 오른쪽 총
};

void input_begin();

// ISR 이 기록해 둔 지금 버튼 상태 (눌림 = true)
Keys input_keys();
