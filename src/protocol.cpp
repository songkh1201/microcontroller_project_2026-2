/*
  UART 프로토콜 (자세한 명세는 docs/protocol.md)

    115200 bps, 8 데이터 비트, 패리티 없음, 1 스톱 비트
    한 줄 = $본문*HH\n    (본문 = 쉼표로 나눈 필드, HH = 본문 글자 XOR 16진수 2자리)

  받기
    - 글자를 버퍼에 모으다가 \n 이 오면 한 줄로 처리한다. \r 은 무시.
    - 줄이 버퍼보다 길면 \n 까지 버리고 ERR 5.
    - *HH 가 있으면 반드시 맞아야 한다 (틀리면 ERR 1).
      시리얼 모니터에서 손으로 칠 수 있도록 *HH 를 빼는 것은 허용한다.
*/
#include "protocol.h"
#include <string.h>
#include <stdlib.h>

const uint8_t LINE_MAX = 40;

static char line[LINE_MAX + 1];
static uint8_t len = 0;
static bool overflow = false;
static uint8_t txSum = 0;

// ── 보내기 ────────────────────────────────────────────
void proto_start()
{
    txSum = 0;
    Serial.write('$');
}

void proto_putChar(char c)
{
    txSum ^= (uint8_t)c;
    Serial.write(c);
}

void proto_put(const char *s)
{
    while (*s)
        proto_putChar(*s++);
}

void proto_putInt(int32_t v)
{
    char buf[12];
    ltoa(v, buf, 10);
    proto_put(buf);
}

void proto_end()
{
    static const char HEX_DIGITS[] = "0123456789ABCDEF";
    Serial.write('*');
    Serial.write(HEX_DIGITS[txSum >> 4]);
    Serial.write(HEX_DIGITS[txSum & 0x0F]);
    Serial.write('\n');
}

void proto_send(const char *body)
{
    proto_start();
    proto_put(body);
    proto_end();
}

static void sendErr(ProtoErr e, const char *detail)
{
    proto_start();
    proto_put("ERR,");
    proto_putInt(e);
    proto_putChar(',');
    proto_put(detail);
    proto_end();
}

// ── 받기 ──────────────────────────────────────────────
static int8_t hexVal(char c)
{
    if (c >= '0' && c <= '9')
        return c - '0';
    if (c >= 'A' && c <= 'F')
        return c - 'A' + 10;
    if (c >= 'a' && c <= 'f')
        return c - 'a' + 10;
    return -1;
}

static void handleLine()
{
    if (len == 0)
        return; // 빈 줄은 조용히 무시

    if (line[0] != '$')
    {
        sendErr(ERR_FORMAT, "$");
        return;
    }

    char *body = line + 1;

    // *HH 확인
    char *star = strchr(body, '*');
    if (star)
    {
        *star = '\0';
        const int8_t h = hexVal(star[1]);
        const int8_t l = hexVal(star[2]);
        uint8_t sum = 0;
        for (char *p = body; *p; p++)
            sum ^= (uint8_t)*p;
        if (h < 0 || l < 0 || star[3] != '\0' || sum != (uint8_t)((h << 4) | l))
        {
            sendErr(ERR_CHECKSUM, body);
            return;
        }
    }

    // 명령,인자
    char *arg = strchr(body, ',');
    if (arg)
        *arg++ = '\0';

    const ProtoErr e = proto_onCommand(body, arg);
    if (e == ERR_NONE)
    {
        proto_start();
        proto_put("OK,");
        proto_put(body);
        proto_end();
    }
    else if (e != ERR_REPLIED)
    {
        sendErr(e, body);
    }
}

void proto_begin()
{
    Serial.begin(BAUD);
    proto_send("HELLO,SPACEPAD,1");
}

void proto_poll()
{
    while (Serial.available() > 0)
    {
        const char c = (char)Serial.read();
        if (c == '\r')
            continue;

        if (c == '\n')
        {
            if (overflow)
                sendErr(ERR_TOO_LONG, "LINE");
            else
            {
                line[len] = '\0';
                handleLine();
            }
            len = 0;
            overflow = false;
            continue;
        }

        if (len < LINE_MAX)
            line[len++] = c;
        else
            overflow = true;
    }
}
