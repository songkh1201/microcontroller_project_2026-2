// UART 프로토콜 (docs/protocol.md)
#pragma once
#include <Arduino.h>

const uint32_t BAUD = 115200;

// 오류 코드 ($ERR,<코드>,<내용>)
enum ProtoErr : uint8_t
{
    ERR_NONE = 0,
    ERR_CHECKSUM = 1, // *HH 가 맞지 않음
    ERR_UNKNOWN = 2,  // 모르는 명령
    ERR_ARG = 3,      // 인자가 잘못됨
    ERR_STATE = 4,    // 지금 상태에서는 할 수 없는 명령
    ERR_TOO_LONG = 5, // 줄이 너무 김
    ERR_FORMAT = 6,   // $ 로 시작하지 않음
    ERR_REPLIED = 255 // 오류 아님: 명령 처리기가 직접 답을 보냈음
};

void proto_begin();

// 받은 글자를 처리한다. 한 줄이 완성되면 proto_onCommand() 를 부른다.
void proto_poll();

// 명령 처리기 (main.cpp 에 있음). 성공하면 ERR_NONE -> "$OK,<명령>" 이 자동으로 나간다.
ProtoErr proto_onCommand(const char *cmd, const char *arg);

// 한 줄 보내기 : $ + 본문 + *HH + \n   (HH = 본문 글자들의 XOR)
void proto_send(const char *body);

// 긴 줄을 조각으로 보내기 : start -> put... -> end
void proto_start();
void proto_put(const char *s);
void proto_putInt(int32_t v);
void proto_putChar(char c);
void proto_end();
