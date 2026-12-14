// 핀 배치 (docs/design.md 4장과 같음)
#pragma once
#include <Arduino.h>

// ── 입력 ──────────────────────────────────────────────
const uint8_t PIN_BTN_LEFT = 2;  // 왼쪽 이동   INT0 (PD2)
const uint8_t PIN_BTN_RIGHT = 3; // 오른쪽 이동 INT1 (PD3)
const uint8_t PIN_ECHO = 4;      // 초음파 Echo PCINT20 (PD4)
const uint8_t PIN_FIRE_L = 7;    // 왼쪽 총     PCINT23 (PD7)
const uint8_t PIN_FIRE_R = 8;    // 오른쪽 총   PCINT0 (PB0)
const uint8_t PIN_TRIG = 12;     // 초음파 Trig
const uint8_t PIN_POT = A0;      // 가변저항 (ADC0)
const uint8_t PIN_DHT = A1;      // DHT22
const uint8_t PIN_LDR = A4;      // 조도센서 GL5528 (ADC4). 5V - 조도센서 - A4 - 10k - GND

// ── 출력 ──────────────────────────────────────────────
const uint8_t PIN_MOTOR_PWM = 5; // TB6612 PWMA, Timer0 OC0B
const uint8_t PIN_NEOPIXEL = 6;  // NeoPixel Ring DIN
const uint8_t PIN_SERVO = 9;     // 서보, Timer1 OC1A
const uint8_t PIN_RELAY = 10;    // 릴레이 IN (점퍼 H: HIGH = 켜짐)
const uint8_t PIN_BUZZER = 11;   // 부저, Timer2 OC2A
const uint8_t PIN_LED_YL = A2;   // 왼쪽 노란 LED 2개
const uint8_t PIN_LED_YR = A3;   // 오른쪽 노란 LED 2개
