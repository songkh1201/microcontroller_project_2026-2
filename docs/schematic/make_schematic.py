from cdgen import *
d=Doc(1600,1400)
def gnd(x,y): d.c('ground',x,y,10,voltage=0,frequency=50,showvoltage='True',t='Ground')
def rail5(x,y,face='L',ext=False):
    # face L : 선이 오른쪽 끝에서 끝나고 글씨가 왼쪽 / R : 글씨가 오른쪽 / U : 위로 (글씨 위)
    show='False' if ext else 'True'
    if face=='L': d.c('rail',x-10,y,10,voltage=5,frequency=50,showvoltage=show,t='Rail')
    elif face=='R': d.c('rail',x+10,y,10,flp=True,voltage=5,frequency=50,showvoltage=show,t='Rail')
    else: d.c('rail',x,y-10,10,'v',voltage=5,frequency=50,showvoltage=show,t='Rail')
    if ext:
        if face=='L': lab(d,x-52,y,'5V EXT')
        elif face=='R': lab(d,x+22,y,'5V EXT')
        else: lab(d,x+6,y-16,'5V EXT')
def pins(x,y,labels):
    ic(d,x,y,labels); P={}
    for i,l in enumerate(labels):
        P[l if l else f'_{i}']=(x if i%2==0 else x+120, y-80+20*(i//2))
    return P
def push(x,y): d.c('push',x,y,60,t='Push',closed='False')
def ledv(x,y,sz=40): d.c('led',x,y,sz,'v',t='LED')

# ── Arduino UNO ────────────────────────────
AX,AY=700,600
d.c('uno',AX,AY,130)
L=lambda dy:(AX,AY+dy); R=lambda dy:(AX+130,AY+dy)
pin={'5V':L(-20),'GND':L(0),'A0':L(30),'A1':L(40),'A2':L(50),'A3':L(60),'A4':L(70),
     'D12':R(-50),'D11':R(-40),'D10':R(-30),'D9':R(-20),'D8':R(-10),'D7':R(10),'D6':R(20),'D5':R(30),'D4':R(40),'D3':R(50),'D2':R(60)}
lab(d,AX+20,AY-130,'Arduino UNO (USB = UART 115200 8N1 to PC)')
# UNO 5V, GND
d.path(pin['5V'],(680,580)); rail5(680,580,'L')
d.path(pin['GND'],(660,600)); gnd(660,600)

def route(p,col,Y,x_end):
    d.path(p,(col,p[1]),(col,Y),(x_end,Y))

XR=1050
# ── 오른쪽 위로 가는 줄 (D12, D11, D10, D9, D8) ──
# HC-SR04
H=pins(XR,230,['TRIG','VCC','ECHO','GND'])
lab(d,XR,128,'HC-SR04 ultrasonic')
route(pin['D12'],870,150,XR)
d.path(H['ECHO'],(1020,170)); lab(d,983,170,'ECHO')
d.path(pin['D4'],(845,640)); lab(d,848,640,'ECHO')
d.path(H['VCC'],(1190,150)); rail5(1190,150,'R')
d.path(H['GND'],(1190,170)); gnd(1190,170)
# Buzzer
route(pin['D11'],890,250,XR)
d.c('buzzer',XR,250,60)
d.path((XR+60,250),(1130,250)); gnd(1130,250)
lab(d,XR,226,'Passive buzzer (Timer2 OC2A)')
# Relay module
Rl=pins(XR,410,['IN','COM','VCC','NO','GND','NC'])
lab(d,XR,308,'Relay module (jumper H)')
route(pin['D10'],910,330,XR)
d.path(Rl['VCC'],(1030,350)); rail5(1030,350,'L',ext=True)
d.path(Rl['GND'],(1030,370)); gnd(1030,370)
d.path(Rl['COM'],(1180,330),(1180,300)); rail5(1180,300,'U',ext=True)
# NO -> 220R -> red LED x2
d.path(Rl['NO'],(1210,350))
for yy in (350,395):
    if yy!=350: d.path((1210,350),(1210,yy))
    res(d,1210,yy,220,60); d.c('led',1270,yy,60,t='LED'); d.path((1330,yy),(1350,yy)); gnd(1350,yy)
lab(d,1365,372,'Red LED x2')
# Servos (both D9)
S1=pins(XR,520,['SIG','VCC','','GND'])
S2=pins(1290,520,['SIG','VCC','','GND'])
lab(d,XR,418,'SG90 servo 1'); lab(d,1290,418,'SG90 servo 2')
route(pin['D9'],930,440,XR)
d.path((1020,440),(1020,505),(1270,505),(1270,440),(1290,440))
for S in (S1,S2):
    x=S['VCC'][0]; d.path(S['VCC'],(x+15,440)); rail5(x+15,440,'R',ext=True)
    d.path(S['GND'],(x+15,460)); gnd(x+15,460)
# Fire R
route(pin['D8'],950,540,XR); push(XR,540); d.path((XR+60,540),(1130,540)); gnd(1130,540)
lab(d,XR,516,'FIRE R button (PCINT0)')

# ── 오른쪽 아래로 가는 줄 (D7, D6, D5, D3, D2) ──
route(pin['D7'],980,700,XR); push(XR,700); d.path((XR+60,700),(1130,700)); gnd(1130,700)
lab(d,XR,676,'FIRE L button (PCINT2)')
N=pins(XR,860,['DIN','5V','','GND'])
lab(d,XR,758,'NeoPixel Ring 16 (GRBW)')
route(pin['D6'],960,780,XR)
d.path(N['5V'],(1190,780)); rail5(1190,780,'R',ext=True)
d.path(N['GND'],(1190,800)); gnd(1190,800)
T=pins(XR,960,['PWMA','VM','STBY','VCC','AIN1','AO1','AIN2','AO2','GND',''])
lab(d,XR,858,'TB6612FNG motor driver')
route(pin['D5'],940,880,XR)
d.path(T['STBY'],(1030,900)); rail5(1030,900,'L')
d.path(T['AIN1'],(1030,920)); rail5(1030,920,'L')
d.path(T['AIN2'],(1030,940),(1030,960)); d.path(T['GND'],(1030,960)); gnd(1030,960)
d.path(T['VM'],(1190,880)); rail5(1190,880,'R',ext=True)
d.path(T['VCC'],(1190,900)); rail5(1190,900,'R')
d.path(T['AO1'],(1250,920)); d.c('motor',1250,920,60,'v',t='Generic')
d.path(T['AO2'],(1200,940),(1200,980),(1250,980))
lab(d,1270,950,'DC gear motor (propeller)')
route(pin['D3'],920,1040,XR); push(XR,1040); d.path((XR+60,1040),(1130,1040)); gnd(1130,1040)
lab(d,XR,1016,'MOVE R button (INT1)')
route(pin['D2'],900,1120,XR); push(XR,1120); d.path((XR+60,1120),(1130,1120)); gnd(1130,1120)
lab(d,XR,1096,'MOVE L button (INT0)')

# ── 왼쪽 아래로 가는 줄 (A0 ~ A4) ──
cols={'A0':650,'A1':660,'A2':670,'A3':680,'A4':690}
# A0 potentiometer
route(pin['A0'],cols['A0'],720,590)
d.c('pot',560,680,80,'v',style='US',text='',resistance=10000,showResistance='True',t='Potentiometer')
rail5(560,680,'U'); gnd(560,760)
lab(d,330,700,'B10K pot (A0: difficulty / 2x speed)')
# A1 DHT22
D=pins(480,900,['VCC','DATA','','GND'])
route(pin['A1'],cols['A1'],820,600)
lab(d,480,798,'DHT22')
d.path(D['VCC'],(460,820)); rail5(460,820,'L')
d.path(D['GND'],(620,840)); gnd(620,840)
# A2, A3 yellow LEDs
def yellow(sig,Y,name):
    route(pin[sig],cols[sig],Y,520)
    for x in (580,520):
        res(d,x,Y,330,40,'v'); ledv(x,Y+40,40); gnd(x,Y+80)
    lab(d,360,Y+40,name)
yellow('A2',900,'Yellow LED x2 (left)')
yellow('A3',1040,'Yellow LED x2 (right)')
# A4 LDR divider
route(pin['A4'],cols['A4'],1260,560)
d.c('ldr',560,1200,60,'v',style='US',text='',resistance=10000,showResistance='False',t='LDR')
rail5(560,1200,'U')
res(d,560,1260,10000,60,'v'); gnd(560,1320)
lab(d,370,1230,'GL5528 LDR (top of pad)')

# ── 어댑터 ──
d.c('cell',300,420,80,voltage=5,frequency=50,showvoltage='True',t='DC')
d.path((300,420),(280,420)); rail5(280,420,'L',ext=True)
d.path((380,420),(400,420)); gnd(400,420)
lab(d,280,385,'5V 3A adapter (DC jack)')
lab(d,200,470,'5V EXT: servos, NeoPixel, relay, TB6612 VM')
lab(d,200,490,'+5V: UNO 5V pin (USB)')
lab(d,200,510,'Adapter GND = UNO GND (one jumper)')
lab(d,200,530,'Adapter 5V is NOT connected to UNO 5V')
d.save('space_pad_schematic.cddx')
print('ok', len(d.els))
