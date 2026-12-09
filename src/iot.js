/* ---- IoT parts: drawn modules with labelled, colour-coded pins ---- */
const PCB={blue:'#1d4f91',red:'#8a2a2a',green:'#1e6a44',black:'#1d2027',purple:'#4b2a7a',teal:'#135e68',white:'#d9dde4'};
const GOLD='#d4a72c';
const pinCol=n=>/^(GND|G|−|-)$/i.test(n)?'#9aa3b2':/^(VCC|VIN|5V|3V3|3\.3V|\+|VDD|V\+|12V|IN\+|OUT\+|HV|LV|BAT\+)$/i.test(n)?'#ff6b6b':/^(SDA|SCL|TX|RX|TXD|RXD|TX0|RX0|TX1|TX2|RX2|U0R|U0T|MOSI|MISO|SCK|CS|CSN|CLK|DIN|DQ|DATA|SIG|SS|CE|IRQ|INT|DC|XDA|XCL)$/i.test(n)?'#5aa2ff':/^(A\d|AO|VP|VN|ADC|VRX|VRY|OUT)$/i.test(n)?'#ffa94d':'#e9e9ec';
const sR=(x,y,w,h,f,s='none',sw=1.4,rx=3)=>`<rect x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" width="${+w.toFixed(1)}" height="${+h.toFixed(1)}" rx="${rx}" fill="${f}" stroke="${s}" stroke-width="${sw}"/>`;
const sC=(x,y,r,f,s='none',sw=1.4)=>`<circle cx="${+x.toFixed(1)}" cy="${+y.toFixed(1)}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${sw}"/>`;
/* a breakout module: board, art, title, header pins along the bottom (and optionally the top) */
function mod(o){const bp=o.pins||[],tp=o.tpins||[],pp=o.pp||26,fs=o.fs||9,bw=Math.max(o.w||0,Math.max(bp.length,tp.length)*pp+20),bh=o.h||96,lead=16,ox=4,oy=tp.length?lead+4:4;
 const W=bw+8,H=oy+bh+(bp.length?lead+6:4);let b=sR(ox,oy,bw,bh,o.pcb||PCB.blue,'#e9e9ec',1.4,o.rx??7);
 if(o.art)b+=o.art(ox,oy,bw,bh);
 if(o.title)b+=sT(ox+bw/2,o.ty!=null?oy+o.ty:oy+(tp.length?40:18),o.title,o.tc||'#ffffff',o.ts||12.5,'middle',700);
 const row=(list,top)=>{const x0=ox+(bw-(list.length-1)*pp)/2;list.forEach((n,i)=>{const x=x0+i*pp;
  if(top){b+=sL(x,oy-lead,x,oy,GOLD,2)+sDot(x,oy-lead,GOLD)+sR(x-3.5,oy+2,7,7,GOLD,'none',0,1.5)+sT(x,oy+20,n,pinCol(n),fs,'middle',600);}
  else{b+=sR(x-3.5,oy+bh-9,7,7,GOLD,'none',0,1.5)+sT(x,oy+bh-13,n,pinCol(n),fs,'middle',600)+sL(x,oy+bh,x,oy+bh+lead,GOLD,2)+sDot(x,oy+bh+lead,GOLD);}});};
 row(bp,false);row(tp,true);return sv(W,H,b);}
/* a dev board with pins down both sides */
function brd(o){const L=o.left,Rt=o.right,n=Math.max(L.length,Rt.length),pitch=o.pp||19,top=o.top||74,bw=o.w||156,bh=top+n*pitch+(o.bot||46),lead=16,ox=lead+4,W=bw+2*lead+8,H=bh+8;
 let b=sR(ox,4,bw,bh,o.pcb||PCB.black,'#e9e9ec',1.4,8);if(o.art)b+=o.art(ox,4,bw,bh,top+4,n*pitch);
 L.forEach((p,i)=>{const y=4+top+i*pitch;b+=sL(4,y,ox,y,GOLD,2)+sDot(4,y,GOLD)+sC(ox+7,y,3.4,GOLD)+sT(ox+14,y+3.4,p,pinCol(p),9.5,'start',600);});
 Rt.forEach((p,i)=>{const y=4+top+i*pitch;b+=sL(ox+bw,y,W-4,y,GOLD,2)+sDot(W-4,y,GOLD)+sC(ox+bw-7,y,3.4,GOLD)+sT(ox+bw-14,y+3.4,p,pinCol(p),9.5,'end',600);});
 return sv(W,H,b+sT(ox+bw/2,o.ty||(top-8),o.title,'#ffffff',12.5,'middle',700));}
const chip=(x,y,w,h,label)=>sR(x,y,w,h,'#0d0f13','#5b6475',1.2,2)+(label?sT(x+w/2,y+h/2+3.5,label,'#9aa3b2',9,'middle',600):'');
const usb=(x,y)=>sR(x-14,y,28,14,'#aeb6c2','#e9e9ec',1,2)+sR(x-9,y+3,18,5,'#3a4150','none',0,1);
const antenna=(x,y,w)=>{let d=`M${x},${y+10}`;for(let i=0;i<6;i++)d+=` h${w/12} v-8 h${w/12} v8`;return `<path d="${d}" fill="none" stroke="${GOLD}" stroke-width="1.6"/>`;};
const screws=(x,y,labels,top)=>labels.map((l,i)=>sR(x+i*26,y,22,18,'#1f8a5b','#e9e9ec',1,2)+sC(x+i*26+11,y+9,5,'#c3cad4','#6b7383',1)+sL(x+i*26+8,y+9,x+i*26+14,y+9,'#4b5260',1.4)+sT(x+i*26+11,top?y-4:y+30,l,pinCol(l),8.5,'middle',700)).join('');
const IOT=[
 /* ESP and boards */
 {id:'i-esp32',cat:'esp',name:'ESP32 DevKit (30 pins)',make:()=>brd({title:'ESP32 DevKit V1',pcb:PCB.black,top:96,
  left:['EN','VP','VN','D34','D35','D32','D33','D25','D26','D27','D14','D12','D13','GND','VIN'],right:['D23','D22','TX0','RX0','D21','D19','D18','D5','TX2','RX2','D4','D2','D15','GND','3V3'],
  art:(x,y,w,h)=>antenna(x+w/2-34,y+6,68)+sR(x+w/2-34,y+22,68,40,'#9aa3b2','#e9e9ec',1,3)+sT(x+w/2,y+46,'ESP-WROOM-32','#1d2027',8.5,'middle',700)+usb(x+w/2,y+h-16)+sR(x+12,y+h-28,14,10,'#2b2f38','#9aa3b2',1,2)+sR(x+w-26,y+h-28,14,10,'#2b2f38','#9aa3b2',1,2)+sT(x+19,y+h-32,'EN','#9aa3b2',7.5)+sT(x+w-19,y+h-32,'BOOT','#9aa3b2',7.5)})},
 {id:'i-8266',cat:'esp',name:'ESP8266 NodeMCU',make:()=>brd({title:'NodeMCU ESP8266',pcb:PCB.black,top:96,
  left:['A0','RSV','RSV','SD3','SD2','SD1','CMD','SD0','CLK','GND','3V3','EN','RST','GND','VIN'],right:['D0','D1','D2','D3','D4','3V3','GND','D5','D6','D7','D8','RX','TX','GND','3V3'],
  art:(x,y,w,h)=>antenna(x+w/2-30,y+6,60)+sR(x+w/2-30,y+22,60,40,'#9aa3b2','#e9e9ec',1,3)+sT(x+w/2,y+46,'ESP-12E','#1d2027',9,'middle',700)+usb(x+w/2,y+h-16)})},
 {id:'i-esp01',cat:'esp',name:'ESP-01 (ESP8266)',make:()=>mod({title:'ESP-01',pcb:PCB.black,w:150,h:96,pins:['GND','IO2','IO0','RX','TX','EN','RST','VCC'],pp:26,art:(x,y,w)=>antenna(x+10,y+26,56)+chip(x+w-74,y+30,48,32,'ESP8266')})},
 {id:'i-esp32cam',cat:'esp',name:'ESP32-CAM',make:()=>brd({title:'ESP32-CAM',pcb:PCB.black,top:96,w:150,
  left:['5V','GND','IO12','IO13','IO15','IO14','IO2','IO4'],right:['3V3','IO16','IO0','GND','VCC','U0R','U0T','GND'],
  art:(x,y,w)=>sC(x+w/2,y+44,22,'#0d0f13','#9aa3b2',2)+sC(x+w/2,y+44,10,'#26303f','#5aa2ff',1.5)+sR(x+w-30,y+10,20,12,'#e9e9ec','none',0,2)})},
 {id:'i-nano',cat:'esp',name:'Arduino Nano',make:()=>brd({title:'Arduino Nano',pcb:PCB.teal,pp:19,w:150,
  left:['D13','3V3','REF','A0','A1','A2','A3','A4','A5','A6','A7','5V','RST','GND','VIN'],right:['D12','D11','D10','D9','D8','D7','D6','D5','D4','D3','D2','GND','RST','RX0','TX1'],
  art:(x,y,w,h)=>usb(x+w/2,y+6)+chip(x+w/2-22,y+h/2-22,44,44,'ATmega')})},
 {id:'i-uno',cat:'esp',name:'Arduino Uno',make:()=>mod({title:'Arduino Uno',pcb:PCB.teal,w:470,h:210,pp:25,fs:8,ty:104,
  tpins:['SCL','SDA','AREF','GND','13','12','11','10','9','8','7','6','5','4','3','2','TX','RX'],pins:['IOREF','RST','3V3','5V','GND','GND','VIN','A0','A1','A2','A3','A4','A5'],
  art:(x,y,w,h)=>sR(x-2,y+40,46,40,'#aeb6c2','#e9e9ec',1,3)+sR(x-2,y+118,40,34,'#1d2027','#9aa3b2',1,4)+chip(x+w-170,y+120,120,30,'ATmega328P')})},
 /* sensors */
 {id:'i-dht11',cat:'sen',name:'DHT11 temperature & humidity',make:()=>mod({title:'DHT11',pcb:PCB.blue,w:120,h:140,pins:['VCC','DATA','GND'],pp:30,ty:104,
  art:(x,y,w)=>{let s=sR(x+w/2-30,y+12,60,70,'#2f7bd6','#e9e9ec',1.2,4);for(let r=0;r<5;r++)for(let c=0;c<4;c++)s+=sR(x+w/2-22+c*12,y+20+r*12,7,7,'#173f72','none',0,1);return s;}})},
 {id:'i-dht22',cat:'sen',name:'DHT22 temperature & humidity',make:()=>mod({title:'DHT22',pcb:PCB.blue,w:120,h:140,pins:['VCC','DATA','GND'],pp:30,ty:104,
  art:(x,y,w)=>{let s=sR(x+w/2-30,y+12,60,70,'#eef1f5','#9aa3b2',1.2,4);for(let r=0;r<5;r++)for(let c=0;c<4;c++)s+=sR(x+w/2-22+c*12,y+20+r*12,7,7,'#b8c0cc','none',0,1);return s;}})},
 {id:'i-ds18',cat:'sen',name:'DS18B20 temperature probe',make:()=>{const W=230,H=86;let b=sR(6,30,70,26,'#b8c0cc','#e9e9ec',1.2,13)+sR(76,36,40,14,'#1d2027','#5b6475',1,3);
  [['VDD','#ff6b6b',34],['DQ','#ffd43b',43],['GND','#9aa3b2',52]].forEach(([n,c,y])=>{b+=`<path d="M116,${y} C150,${y} 160,${y-6+(y-43)*1.6} 196,${y-6+(y-43)*1.6}" fill="none" stroke="${c}" stroke-width="2.6"/>`+sDot(198,y-6+(y-43)*1.6,c)+sT(206,y-2+(y-43)*1.6,n,pinCol(n),10,'start',700);});
  return sv(W,H,b+sT(41,22,'DS18B20','#ffffff',12,'middle',700));}},
 {id:'i-hcsr04',cat:'sen',name:'HC-SR04 ultrasonic',make:()=>mod({title:'HC-SR04',pcb:PCB.blue,w:210,h:134,pins:['VCC','TRIG','ECHO','GND'],pp:34,ty:18,
  art:(x,y,w)=>[x+w/2-50,x+w/2+50].map((cx,i)=>sC(cx,y+56,30,'#aeb6c2','#e9e9ec',1.5)+sC(cx,y+56,22,'#3a4150')+sC(cx,y+56,14,'#2b2f38','#6b7383',1)+sT(cx,y+96,i?'R':'T','#cfd6e0',10,'middle',700)).join('')+chip(x+w/2-12,y+44,24,22)})},
 {id:'i-pir',cat:'sen',name:'PIR motion (HC-SR501)',make:()=>mod({title:'PIR HC-SR501',pcb:PCB.green,w:140,h:164,pins:['VCC','OUT','GND'],pp:34,ty:126,
  art:(x,y,w)=>{let s=sC(x+w/2,y+58,44,'#f1f3f6','#9aa3b2',1.5);for(let i=-2;i<=2;i++)s+=sL(x+w/2+i*15,y+20,x+w/2+i*15,y+96,'#c8ced8',1)+sL(x+w/2-38,y+58+i*15,x+w/2+38,y+58+i*15,'#c8ced8',1);return s;}})},
 {id:'i-ldr',cat:'sen',name:'Light sensor (LDR)',make:()=>mod({title:'LDR light',pcb:PCB.blue,w:130,h:96,pins:['VCC','GND','DO','AO'],pp:28,
  art:(x,y,w)=>sC(x+w/2,y+48,16,'#d9a441','#e9e9ec',1.2)+`<path d="M${x+w/2-10},${y+42} h5 v6 h5 v-6 h5 v6 h5" fill="none" stroke="#8a2a2a" stroke-width="1.6"/>`})},
 {id:'i-mq',cat:'sen',name:'Gas sensor (MQ-2 / MQ-5 / MQ-135)',make:()=>mod({title:'MQ gas',pcb:PCB.blue,w:140,h:142,pins:['VCC','GND','DO','AO'],pp:30,ty:104,
  art:(x,y,w)=>{let s=sC(x+w/2,y+48,36,'#aeb6c2','#e9e9ec',1.5)+sC(x+w/2,y+48,28,'#3a4150');for(let i=-3;i<=3;i++)s+=sL(x+w/2+i*7,y+24,x+w/2+i*7,y+72,'#6b7383',1)+sL(x+w/2-24,y+48+i*7,x+w/2+24,y+48+i*7,'#6b7383',1);return s;}})},
 {id:'i-soil',cat:'sen',name:'Soil moisture',make:()=>{const W=230,H=150;let b=`<path d="M14,10 h40 v120 l-8,12 l-8,-12 v-104 h-8 v104 l-8,12 l-8,-12 z" fill="#c9a227" stroke="#e9e9ec" stroke-width="1"/>`+sR(16,14,36,16,'#1d2027','none',0,2);
  return sv(W,H,b+mod({title:'Soil sensor',pcb:PCB.red,w:130,h:90,pins:['VCC','GND','DO','AO'],pp:28,art:(x,y,w)=>chip(x+w/2-20,y+32,40,22,'LM393')}).replace(/^<svg[^>]*>/,'<g transform="translate(86,12)">').replace(/<\/svg>$/,'</g>')+sL(56,40,90,52,'#e9e9ec',1.6)+sL(56,52,90,62,'#e9e9ec',1.6));}},
 {id:'i-ir',cat:'sen',name:'IR obstacle sensor',make:()=>mod({title:'IR obstacle',pcb:PCB.blue,w:140,h:96,pins:['VCC','GND','OUT'],pp:34,
  art:(x,y)=>sC(x+18,y+44,9,'#1d2027','#e9e9ec',1.2)+sC(x+18,y+66,9,'#dfe6ef','#e9e9ec',1.2)+chip(x+60,y+40,40,22,'LM393')})},
 {id:'i-flame',cat:'sen',name:'Flame sensor',make:()=>mod({title:'Flame',pcb:PCB.blue,w:130,h:96,pins:['VCC','GND','DO','AO'],pp:28,
  art:(x,y,w)=>sC(x+w/2,y+48,11,'#1d2027','#e9e9ec',1.2)+`<path d="M${x+w/2},${y+34} c8,6 6,12 0,16 c-6,-4 -8,-10 0,-16z" fill="#ff8a3d"/>`})},
 {id:'i-sound',cat:'sen',name:'Sound sensor (KY-038)',make:()=>mod({title:'Sound',pcb:PCB.red,w:130,h:96,pins:['AO','GND','VCC','DO'],pp:28,
  art:(x,y,w)=>sC(x+w/2,y+48,15,'#aeb6c2','#e9e9ec',1.2)+sC(x+w/2,y+48,8,'#2b2f38')})},
 {id:'i-rain',cat:'sen',name:'Rain / water sensor',make:()=>mod({title:'Rain sensor',pcb:PCB.red,w:150,h:110,pins:['VCC','GND','DO','AO'],pp:30,
  art:(x,y,w)=>{let s='';for(let i=0;i<6;i++)s+=sL(x+20,y+30+i*9,x+w-20,y+30+i*9,i%2?'#c9a227':'#e0b84a',2.2);return s;}})},
 {id:'i-touch',cat:'sen',name:'Touch sensor (TTP223)',make:()=>mod({title:'Touch',pcb:PCB.red,w:110,h:96,pins:['VCC','GND','SIG'],pp:30,art:(x,y,w)=>sC(x+w/2,y+48,17,'none','#e0b84a',3)+sC(x+w/2,y+48,8,'#e0b84a')})},
 {id:'i-mpu',cat:'sen',name:'MPU6050 accel + gyro',make:()=>mod({title:'MPU-6050',pcb:PCB.blue,w:220,h:96,pins:['VCC','GND','SCL','SDA','XDA','XCL','AD0','INT'],pp:26,
  art:(x,y,w)=>chip(x+w/2-16,y+32,32,32,'6050')+`<path d="M${x+20},${y+60} v-22 m0,0 l-4,6 m4,-6 l4,6 M${x+20},${y+60} h22 m0,0 l-6,-4 m6,4 l-6,4" fill="none" stroke="#e9e9ec" stroke-width="1.4"/>`})},
 {id:'i-bmp',cat:'sen',name:'BMP280 / BME280 pressure',make:()=>mod({title:'BMP280',pcb:PCB.purple,w:120,h:90,pins:['VCC','GND','SCL','SDA'],pp:26,art:(x,y,w)=>chip(x+w/2-9,y+34,18,18)})},
 {id:'i-acs',cat:'sen',name:'Current sensor (ACS712)',make:()=>mod({title:'ACS712',pcb:PCB.red,w:150,h:100,pins:['VCC','OUT','GND'],pp:34,ty:58,
  art:(x,y)=>screws(x+8,y+12,['IP+','IP−'],false)+chip(x+70,y+14,30,26,'712')})},
 {id:'i-rfid',cat:'sen',name:'RFID reader (RC522)',make:()=>mod({title:'RC522 RFID',pcb:PCB.blue,w:230,h:150,pins:['SDA','SCK','MOSI','MISO','IRQ','GND','RST','3V3'],pp:27,ty:20,
  art:(x,y,w)=>{let s='';for(let i=0;i<4;i++)s+=sR(x+40+i*8,y+30+i*8,w-80-i*16,84-i*16,'none',GOLD,1.6,10);return s;}})},
 {id:'i-joy',cat:'sen',name:'Joystick module',make:()=>mod({title:'Joystick',pcb:PCB.black,w:150,h:130,pins:['GND','5V','VRX','VRY','SW'],pp:27,
  art:(x,y,w)=>sC(x+w/2,y+58,34,'#2b2f38','#9aa3b2',1.4)+sC(x+w/2,y+58,18,'#1d2027','#e9e9ec',1.4)})},
 {id:'i-pot',cat:'sen',name:'Potentiometer',make:()=>mod({title:'Potentiometer',pcb:PCB.black,w:120,h:100,pins:['VCC','OUT','GND'],pp:30,art:(x,y,w)=>sC(x+w/2,y+50,22,'#2f7bd6','#e9e9ec',1.4)+sL(x+w/2,y+50,x+w/2,y+32,'#e9e9ec',3)})},
 {id:'i-btn',cat:'sen',name:'Push button',make:()=>mod({title:'Button',pcb:PCB.black,w:110,h:96,pins:['GND','OUT'],pp:40,art:(x,y,w)=>sR(x+w/2-18,y+30,36,36,'#aeb6c2','#e9e9ec',1.2,4)+sC(x+w/2,y+48,11,'#1d2027')})},
 {id:'i-keypad',cat:'sen',name:'Keypad 4×4',make:()=>mod({title:'Keypad 4×4',pcb:PCB.black,w:230,h:210,pins:['R1','R2','R3','R4','C1','C2','C3','C4'],pp:24,
  art:(x,y,w)=>{const k='123A456B789C*0#D';let s='';for(let i=0;i<16;i++){const cx=x+30+(i%4)*46,cy=y+32+Math.floor(i/4)*38;s+=sR(cx,cy,38,30,'#2b2f38','#9aa3b2',1,5)+sT(cx+19,cy+20,k[i],'#e9e9ec',13,'middle',700);}return s;},ty:20})},
 /* actuators */
 {id:'i-led',cat:'act',name:'LED',make:()=>{const W=90,H=120;return sv(W,H,`<path d="M27,64 V34 a18,18 0 0 1 36,0 V64 Z" fill="rgba(255,107,107,.55)" stroke="#ff6b6b" stroke-width="2"/>`+sR(23,62,44,8,'#ff6b6b','none',0,2)+sL(36,70,36,112,'#c3cad4',2)+sL(54,70,54,100,'#c3cad4',2)+sDot(36,112,'#c3cad4')+sDot(54,100,'#c3cad4')+sT(28,108,'+','#ff6b6b',13,'end',700)+sT(62,100,'−','#9aa3b2',13,'start',700));}},
 {id:'i-rgb',cat:'act',name:'RGB LED',make:()=>{const W=120,H=126;let b=`<path d="M34,62 V34 a26,24 0 0 1 52,0 V62 Z" fill="rgba(233,233,236,.25)" stroke="#e9e9ec" stroke-width="2"/>`+sR(30,60,60,8,'#e9e9ec','none',0,2);
  [['R','#ff6b6b',112],['−','#9aa3b2',120],['G','#3fd08a',112],['B','#5aa2ff',106]].forEach(([n,c,y],i)=>{const x=42+i*12;b+=sL(x,68,x,y,c,2)+sDot(x,y,c);});return sv(W,H,b+sT(42,124,'R','#ff6b6b',9.5)+sT(54,126,'−','#9aa3b2',10)+sT(66,124,'G','#3fd08a',9.5)+sT(78,118,'B','#5aa2ff',9.5));}},
 {id:'i-buzz',cat:'act',name:'Buzzer',make:()=>{const W=100,H=110;return sv(W,H,sC(50,44,34,'#1d2027','#9aa3b2',1.5)+sC(50,44,6,'#3a4150')+sT(50,24,'+','#ff6b6b',14,'middle',700)+sL(40,78,40,104,'#c3cad4',2)+sL(60,78,60,104,'#c3cad4',2)+sDot(40,104,'#c3cad4')+sDot(60,104,'#c3cad4')+sT(32,102,'+','#ff6b6b',12,'end',700)+sT(68,102,'−','#9aa3b2',12,'start',700));}},
 {id:'i-relay',cat:'act',name:'Relay module',make:()=>mod({title:'',pcb:PCB.blue,w:170,h:120,pins:['VCC','GND','IN'],pp:34,
  art:(x,y,w)=>screws(x+10,y+30,['NO','COM','NC'],true)+sR(x+90,y+16,64,54,'#2f7bd6','#e9e9ec',1.2,3)+sT(x+122,y+40,'RELAY','#ffffff',10,'middle',700)+sT(x+122,y+54,'5V','#cfd6e0',9)+sC(x+20,y+86,5,'#ff6b6b')})},
 {id:'i-servo',cat:'act',name:'Servo (SG90)',make:()=>{const W=220,H=110;let b=sR(10,30,96,48,'#2f7bd6','#e9e9ec',1.4,4)+sR(2,46,112,8,'#2f7bd6','#e9e9ec',1.2,2)+sC(80,30,14,'#eef1f5','#9aa3b2',1.2)+`<path d="M72,18 h44 a6,6 0 0 1 0,12 h-44z" fill="#eef1f5" stroke="#9aa3b2" stroke-width="1"/>`+sT(46,60,'SG90','#ffffff',11,'middle',700);
  [['GND','#8b5a2b',60],['VCC','#ff6b6b',68],['SIG','#ffa94d',76]].forEach(([n,c,y])=>{b+=`<path d="M106,${y} C140,${y} 150,${y} 184,${y+(y-68)*1.4}" fill="none" stroke="${c}" stroke-width="2.6"/>`+sDot(186,y+(y-68)*1.4,c)+sT(192,y+(y-68)*1.4+3,n,pinCol(n),9.5,'start',700);});return sv(W,H,b);}},
 {id:'i-motor',cat:'act',name:'DC motor',make:()=>{const W=150,H=100;return sv(W,H,sC(56,50,34,'#aeb6c2','#e9e9ec',1.5)+sT(56,57,'M','#1d2027',20,'middle',700)+sR(90,44,30,12,'#9aa3b2','none',0,2)+sL(40,84,40,96,'#ff6b6b',2.4)+sL(72,84,72,96,'#9aa3b2',2.4)+sT(32,96,'+','#ff6b6b',12,'end',700)+sT(80,96,'−','#9aa3b2',12,'start',700));}},
 {id:'i-l298n',cat:'act',name:'Motor driver (L298N)',make:()=>mod({title:'L298N',pcb:PCB.red,w:250,h:192,pins:['ENA','IN1','IN2','IN3','IN4','ENB'],pp:30,ty:150,
  art:(x,y,w)=>{let s='';for(let i=0;i<7;i++)s+=sR(x+w/2-40+i*12,y+24,8,62,'#1d2027','#5b6475',1,1);return s+screws(x+6,y+92,['OUT1','OUT2'],false)+screws(x+w-54,y+92,['OUT3','OUT4'],false)+screws(x+w/2-37,y+92,['12V','GND','5V'],false);}})},
 {id:'i-uln',cat:'act',name:'Stepper driver (ULN2003)',make:()=>mod({title:'ULN2003',pcb:PCB.green,w:160,h:110,pins:['IN1','IN2','IN3','IN4','+','−'],pp:24,
  art:(x,y,w)=>chip(x+20,y+30,60,24,'ULN2003')+[0,1,2,3].map(i=>sC(x+100+i*13,y+42,4,'#ff6b6b')).join('')+sR(x+w-56,y+62,48,12,'#eef1f5','none',0,2)})},
 {id:'i-stepper',cat:'act',name:'Stepper motor (28BYJ-48)',make:()=>{const W=170,H=130;return sv(W,H,sC(62,62,46,'#aeb6c2','#e9e9ec',1.5)+sC(62,40,10,'#eef1f5','#9aa3b2',1.2)+sT(62,80,'28BYJ-48','#1d2027',9.5,'middle',700)+sR(108,52,20,22,'#2f7bd6','#e9e9ec',1,2)+[0,1,2,3,4].map(i=>sL(128,55+i*4,160,55+i*4,['#5aa2ff','#ff6b6b','#ffa94d','#ffd43b','#ff6b6b'][i],1.8)).join('')+sR(150,50,14,24,'#eef1f5','none',0,2));}},
 {id:'i-pump',cat:'act',name:'Water pump',make:()=>{const W=170,H=100;return sv(W,H,sR(20,26,90,48,'#1d2027','#9aa3b2',1.4,8)+sR(110,40,40,14,'#9aa3b2','none',0,4)+sR(56,10,14,16,'#9aa3b2','none',0,3)+`<path d="M150,47 q12,-6 12,6" fill="none" stroke="#5aa2ff" stroke-width="2"/>`+sT(65,55,'PUMP','#e9e9ec',11,'middle',700)+sL(40,74,40,94,'#ff6b6b',2.4)+sL(60,74,60,94,'#9aa3b2',2.4)+sT(34,94,'+','#ff6b6b',12,'end',700)+sT(66,94,'−','#9aa3b2',12,'start',700));}},
 /* displays */
 {id:'i-oled',cat:'dsp',name:'OLED 0.96" (SSD1306, I2C)',make:()=>mod({title:'OLED 128×64',pcb:PCB.blue,w:150,h:140,pins:['GND','VCC','SCL','SDA'],pp:30,ty:20,
  art:(x,y,w)=>sR(x+12,y+30,w-24,74,'#06080b','#5b6475',1.2,2)+sT(x+w/2,y+62,'Hello!','#5aa2ff',15,'middle',700)+sL(x+30,y+78,x+w-30,y+78,'#5aa2ff',1.4)})},
 {id:'i-lcd',cat:'dsp',name:'LCD 16×2 (I2C)',make:()=>mod({title:'',pcb:PCB.green,w:300,h:120,pins:['GND','VCC','SDA','SCL'],pp:34,
  art:(x,y,w)=>{let s=sR(x+20,y+14,w-40,62,'#1f1f1f','#5b6475',1.4,3)+sR(x+28,y+20,w-56,50,'#4c8f2f','none',0,2);for(let r=0;r<2;r++)for(let c=0;c<16;c++)s+=sR(x+32+c*14.6,y+24+r*22,12,18,'#5fa83b','none',0,1);return s+sT(x+w/2,y+92,'LCD 1602 + I2C','#ffffff',11,'middle',700);}})},
 {id:'i-7seg',cat:'dsp',name:'7-segment digit',make:()=>{const W=120,H=170,x=30,y=16,l=50,t=9;const seg={a:[x+6,y,l,t,'h'],b:[x+l+6,y+6,t,l,'v'],c:[x+l+6,y+l+12,t,l,'v'],d:[x+6,y+2*l+12,l,t,'h'],e:[x-3,y+l+12,t,l,'v'],f:[x-3,y+6,t,l,'v'],g:[x+6,y+l+6,l,t,'h']};
  let b=sR(14,6,92,140,'#1d2027','#5b6475',1.4,6);for(const k in seg){const [sx,sy,w,h]=seg[k];b+=sR(sx,sy,w,h,'#ff5c5c','none',0,4)+sT(sx+w/2+(h>w?(k==='b'||k==='c'?12:-12):0),sy+h/2+4+(w>h?(k==='a'?-10:k==='d'?14:-8):0),k,'#ffd8d8',10,'middle',700);}
  return sv(W,H,b+sC(x+l+22,y+2*l+18,5,'#ff5c5c')+sT(x+l+22,y+2*l+32,'dp','#ffd8d8',9)+sT(60,164,'a b c d e f g dp + COM','#9aa3b2',8.5));}},
 {id:'i-tft',cat:'dsp',name:'TFT display (ILI9341, SPI)',make:()=>mod({title:'',pcb:PCB.red,w:260,h:170,pins:['VCC','GND','CS','RST','DC','MOSI','SCK','LED','MISO'],pp:27,
  art:(x,y,w)=>sR(x+18,y+12,w-36,118,'#0c1a2b','#5b6475',1.4,3)+sT(x+w/2,y+72,'ILI9341 TFT','#5aa2ff',13,'middle',700)})},
 {id:'i-max7219',cat:'dsp',name:'LED matrix 8×8 (MAX7219)',make:()=>mod({title:'MAX7219',pcb:PCB.blue,w:150,h:192,pins:['VCC','GND','DIN','CS','CLK'],pp:26,ty:152,
  art:(x,y,w)=>{let s=sR(x+15,y+12,w-30,w-30,'#1d2027','#5b6475',1,3);for(let r=0;r<8;r++)for(let c=0;c<8;c++)s+=sC(x+23+c*14.5,y+20+r*14.5,4.6,(r+c)%3?'#4a1e1e':'#ff5c5c');return s;}})},
 /* power and wireless */
 {id:'i-bb',cat:'pwr',name:'Breadboard (half)',make:()=>{const W=420,H=190;let b=sR(2,2,W-4,H-4,'#eef1f5','#9aa3b2',1.4,6);
  const rail=y=>sL(14,y,W-14,y,'#ff6b6b',1.6)+sL(14,y+22,W-14,y+22,'#5aa2ff',1.6);b+=rail(10)+rail(H-34);
  for(let r=0;r<2;r++)for(let c=0;c<26;c++)for(const yy of [16,26])b+=sR(20+c*15,(r?H-34:10)+yy-10+0,4,4,'#3a4150','none',0,1);
  for(let c=0;c<26;c++)for(let r=0;r<10;r++)b+=sR(20+c*15,50+r*10+(r>4?10:0),4,4,'#3a4150','none',0,1);
  return sv(W,H,b+sR(14,99,W-28,6,'#d5dae2','none',0,2));}},
 {id:'i-ams',cat:'pwr',name:'3.3V regulator (AMS1117)',make:()=>mod({title:'AMS1117 3.3V',pcb:PCB.blue,w:130,h:90,pins:['VIN','GND','3V3'],pp:34,art:(x,y,w)=>chip(x+w/2-22,y+30,44,26,'1117')})},
 {id:'i-buck',cat:'pwr',name:'Buck converter (LM2596)',make:()=>mod({title:'LM2596 buck',pcb:PCB.blue,w:200,h:110,pins:['IN+','IN−','OUT+','OUT−'],pp:42,
  art:(x,y)=>sC(x+48,y+52,22,'#1d2027','#9aa3b2',1.4)+sC(x+48,y+52,10,'#c9a227')+chip(x+92,y+40,40,26,'2596')+sR(x+150,y+36,22,30,'#2f7bd6','#e9e9ec',1,2)})},
 {id:'i-bat',cat:'pwr',name:'Battery (18650 / Li-ion)',make:()=>{const W=200,H=90;return sv(W,H,sR(20,20,150,48,'#3fb3a3','#e9e9ec',1.5,10)+sR(170,32,10,24,'#c3cad4','none',0,2)+sT(95,50,'3.7V 18650','#0d2b27',12,'middle',700)+sT(180,16,'+','#ff6b6b',14,'middle',700)+sT(12,50,'−','#9aa3b2',16,'middle',700));}},
 {id:'i-level',cat:'pwr',name:'Logic level converter',make:()=>mod({title:'Level shifter',pcb:PCB.red,w:170,h:100,ty:52,tpins:['HV1','HV2','HV','GND','HV3','HV4'],pins:['LV1','LV2','LV','GND','LV3','LV4'],pp:26})},
 {id:'i-hc05',cat:'pwr',name:'Bluetooth (HC-05)',make:()=>mod({title:'HC-05 Bluetooth',pcb:PCB.blue,w:190,h:96,pins:['STATE','RXD','TXD','GND','VCC','EN'],pp:30,art:(x,y,w)=>antenna(x+14,y+30,60)+chip(x+w-90,y+32,64,26,'BC417')})},
 {id:'i-nrf',cat:'pwr',name:'Radio (nRF24L01)',make:()=>mod({title:'nRF24L01',pcb:PCB.green,w:220,h:96,pins:['GND','VCC','CE','CSN','SCK','MOSI','MISO','IRQ'],pp:26,art:(x,y)=>antenna(x+12,y+30,80)+chip(x+120,y+30,40,30,'nRF24')})},
 {id:'i-sim800',cat:'pwr',name:'GSM (SIM800L)',make:()=>mod({title:'SIM800L',pcb:PCB.red,w:160,h:110,pins:['VCC','RST','RXD','TXD','GND'],pp:28,art:(x,y,w)=>sR(x+16,y+28,64,40,'#c3cad4','#e9e9ec',1,3)+chip(x+96,y+32,44,32,'800L')+`<path d="M${x+w-16},${y+28} l0,-8 m-4,4 a6,6 0 0 1 8,0" fill="none" stroke="${GOLD}" stroke-width="1.6"/>`})},
 {id:'i-gps',cat:'pwr',name:'GPS (NEO-6M)',make:()=>mod({title:'GPS NEO-6M',pcb:PCB.blue,w:150,h:120,pins:['VCC','RX','TX','GND'],pp:30,art:(x,y,w)=>sR(x+w/2-30,y+28,60,52,'#c9a227','#e9e9ec',1.2,4)+sR(x+w/2-18,y+40,36,28,'#b98f1f','none',0,2)})},
 /* circuit symbols */
 {id:'s-res',cat:'sym',name:'Resistor',make:()=>sv(150,50,`<path d="M6,25 H36 l6,-10 l10,20 l10,-20 l10,20 l10,-20 l10,20 l6,-10 H144" fill="none" stroke="${TC.ax}" stroke-width="2.2" stroke-linejoin="round"/>`+sT(75,12,'R','#ffa94d',12,'middle',700))},
 {id:'s-cap',cat:'sym',name:'Capacitor',make:()=>sv(120,60,sL(6,30,52,30,TC.ax,2.2)+sL(52,12,52,48,TC.ax,2.6)+sL(68,12,68,48,TC.ax,2.6)+sL(68,30,114,30,TC.ax,2.2)+sT(60,8,'C','#ffa94d',12,'middle',700))},
 {id:'s-ecap',cat:'sym',name:'Electrolytic capacitor',make:()=>sv(120,60,sL(6,30,52,30,TC.ax,2.2)+sL(52,12,52,48,TC.ax,2.6)+`<path d="M72,12 q-8,18 0,36" fill="none" stroke="${TC.ax}" stroke-width="2.6"/>`+sL(68,30,114,30,TC.ax,2.2)+sT(44,16,'+','#ff6b6b',12,'middle',700))},
 {id:'s-diode',cat:'sym',name:'Diode',make:()=>sv(130,56,sL(6,28,46,28,TC.ax,2.2)+`<path d="M46,12 L78,28 L46,44 Z" fill="${TC.fill}" stroke="${TC.ax}" stroke-width="2.2"/>`+sL(78,12,78,44,TC.ax,2.6)+sL(78,28,124,28,TC.ax,2.2)+sT(36,18,'A','#9aa3b2',10)+sT(92,18,'K','#9aa3b2',10))},
 {id:'s-led',cat:'sym',name:'LED symbol',make:()=>sv(130,70,sL(6,38,46,38,TC.ax,2.2)+`<path d="M46,22 L78,38 L46,54 Z" fill="rgba(255,107,107,.25)" stroke="${TC.ax}" stroke-width="2.2"/>`+sL(78,22,78,54,TC.ax,2.6)+sL(78,38,124,38,TC.ax,2.2)+sL(66,18,78,6,'#ff6b6b',1.8)+sA(80,4,-45,'#ff6b6b',7)+sL(76,22,88,10,'#ff6b6b',1.8)+sA(90,8,-45,'#ff6b6b',7))},
 {id:'s-npn',cat:'sym',name:'NPN transistor',make:()=>sv(120,110,sC(62,55,32,'none',TC.ax,1.6)+sL(6,55,50,55,TC.ax,2.2)+sL(50,32,50,78,TC.ax,2.8)+sL(50,44,80,24,TC.ax,2.2)+sL(80,24,80,4,TC.ax,2.2)+sL(50,66,80,86,TC.ax,2.2)+sL(80,86,80,106,TC.ax,2.2)+sA(80,86,34,TC.ax,9)+sT(12,48,'B','#9aa3b2',10,'start')+sT(88,14,'C','#9aa3b2',10,'start')+sT(88,102,'E','#9aa3b2',10,'start'))},
 {id:'s-sw',cat:'sym',name:'Switch',make:()=>sv(130,50,sL(6,34,44,34,TC.ax,2.2)+sDot(44,34)+sL(46,33,86,14,TC.ax,2.2)+sDot(88,34)+sL(88,34,124,34,TC.ax,2.2))},
 {id:'s-gnd',cat:'sym',name:'Ground and VCC',make:()=>sv(150,80,sL(40,6,40,40,TC.ax,2.2)+sL(22,40,58,40,TC.ax,2.4)+sL(28,48,52,48,TC.ax,2.2)+sL(34,56,46,56,TC.ax,2)+sT(40,74,'GND','#9aa3b2',10)+sL(110,70,110,30,TC.ax,2.2)+`<path d="M98,32 L110,12 L122,32 Z" fill="none" stroke="#ff6b6b" stroke-width="2"/>`+sT(110,8,'VCC','#ff6b6b',10,'middle',700))}
];
