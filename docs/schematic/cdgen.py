# circuit-diagram.org CDDX 생성기
import zipfile, io, sys
NS='http://schemas.circuit-diagram.org/circuitDiagramDocument/2012/document'
P4='xmlns:p4="http://schemas.circuit-diagram.org/circuitDiagramDocument/2012/document/component-descriptions"'
COMMON='http://schemas.circuit-diagram.org/circuitDiagramDocument/2012/components/common'
MISC='http://schemas.circuit-diagram.org/circuitDiagramDocument/2012/components/misc'
DEFS={ # key: (col, item, guid, version)
 'rail':(COMMON,'rail','8979c617-b041-4069-8769-0b76dc0e6c52','1.2.1'),
 'ic':(COMMON,'microcontroller','e5f38005-4715-44a2-b746-a25d3b6c1980','2.0.0'),
 'pcap':(COMMON,'polarisedcapacitor','154b7831-58e6-4126-b582-8c1cc2bdeb13','4.0.0'),
 'servo':(COMMON,'motor','47f5c83d-a23b-484a-a1f3-2ea0d6c98e0b','1.0.0'),
 'cell':(COMMON,'cell','8979c617-b041-4069-8769-0b76dc0e6c52','1.2.1'),
 'pot':(COMMON,'potentiometer','dab6d52b-51a0-49b0-bc40-3cda966148aa','4.0.0'),
 'ldr':(COMMON,'ldr','dab6d52b-51a0-49b0-bc40-3cda966148aa','4.0.0'),
 'motor':(COMMON,'motor','be9baf1f-61e9-4463-8a18-17b5e021087f','2.0.0'),
 'buzzer':(COMMON,'buzzer','0391af33-e179-4e74-b36c-c9211a7b3ae8','1.0.1'),
 'ground':(COMMON,'ground','8979c617-b041-4069-8769-0b76dc0e6c52','1.2.1'),
 'push':(COMMON,'pushswitch','421694bf-755a-4d50-b2ca-7273216ca17d','1.0.0'),
 'led':(COMMON,'led','50cc071a-0abc-4276-a7a0-a5bff9cc0374','1.0.0'),
 'res':(COMMON,'resistor','dab6d52b-51a0-49b0-bc40-3cda966148aa','4.0.0'),
 'label':(MISC,'label','d93dd6a8-4f47-441a-83d9-e3aa719a2ecb','1.0.0'),
 'uno':(None,'Arduino Uno','385a441a-4d89-4f07-80d3-718c8276724a','1.0.0'),
}
def esc(s): return str(s).replace('&','&amp;').replace('<','&lt;').replace('>','&gt;').replace('"','&quot;')
class Doc:
    def __init__(s,w,h): s.W,s.H=w,h; s.els=[]; s.used=[]
    def tid(s,k):
        if k not in s.used: s.used.append(k)
        return s.used.index(k)
    def c(s,k,x,y,size,o="h",flp=False,**prs):
        s.els.append(("c",k,x,y,size,o,flp,prs))
    def w(s,x1,y1,x2,y2):
        if x1==x2 and y1==y2: return
        if y1==y2: s.els.append(('w',min(x1,x2),y1,abs(x2-x1),'h'))
        elif x1==x2: s.els.append(('w',x1,min(y1,y2),abs(y2-y1),'v'))
        else: raise ValueError((x1,y1,x2,y2))
    def path(s,*pts):
        for a,b in zip(pts,pts[1:]): s.w(*a,*b)
    def xml(s):
        for e in s.els:
            if e[0]=='c': s.tid(e[1])
        bycol={}
        for i,k in enumerate(s.used): bycol.setdefault(DEFS[k][0],[]).append((i,k))
        out=['<?xml version="1.0" encoding="utf-8"?>',f'<circuit version="1.4" xmlns="{NS}">',f'<properties><width>{s.W}</width><height>{s.H}</height></properties><definitions>']
        for col,items in bycol.items():
            out.append(f'<src col="{col}">' if col else '<src>')
            for i,k in items:
                d=DEFS[k]; out.append(f'<add id="{i}" item="{esc(d[1])}" p4:guid="{d[2]}" p4:version="{d[3]}" {P4} />')
            out.append('</src>')
        out.append('</definitions><elements>')
        n=0
        for e in s.els:
            if e[0]=='w':
                _,x,y,sz,o=e; out.append(f'<w x="{x}" y="{y}" o="{o}" sz="{sz}" flp="false" />')
            else:
                _,k,x,y,sz,o,flp,prs=e
                p=''.join(f'<p k="{esc(a)}" v="{esc(b)}" />' for a,b in prs.items())
                out.append(f'<c id="{n}" tp="{{{s.tid(k)}}}" x="{x}" y="{y}" o="{o}" sz="{sz}" flp="{str(flp).lower()}"><prs>{p}</prs><cns /></c>'); n+=1
        out.append('</elements></circuit>')
        return ''.join(out)
    def save(s,path):
        src=zipfile.ZipFile(sys.argv[0].replace('cdgen.py','sample.cddx') if False else 'sample.cddx')
        with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as z:
            for n in src.namelist():
                z.writestr(n, s.xml().encode('utf-8') if n=='circuitdiagram/Document.xml' else src.read(n))
def ic(d,x,y,labels,size=None):
    size=size or len(labels)
    prs={'sz':size}
    for i in range(28): prs[f'p{i}']=labels[i] if i<len(labels) else ''
    d.c('ic',x,y,120,**prs)
def res(d,x,y,ohm,sz=60,o='h'): d.c('res',x,y,sz,o,style='US',text='',resistance=ohm,showResistance='True',t='Standard')
def lab(d,x,y,text): d.c('label',x,y,50,text=text)
