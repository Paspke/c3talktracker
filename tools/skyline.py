"""Draw the pixel skyline of Hamburg used in the header, on a 360 × 104 grid."""
from pathlib import Path
from random import Random
from math import sqrt

rng = Random(23)
rand = rng.randint
art = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 104" shape-rendering="crispEdges">']
art.append('''<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#0a3322" stop-opacity="0"/><stop offset="1" stop-color="#1f6a47"/></linearGradient>
<linearGradient id="edge"><stop stop-color="white" stop-opacity="0"/><stop offset=".24" stop-color="white"/><stop offset=".97" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
<linearGradient id="beam" x2="0" y2="1"><stop stop-color="#c8ffb4" stop-opacity=".7"/><stop offset="1" stop-color="#7df08c" stop-opacity=".08"/></linearGradient>
<linearGradient id="water" x2="0" y2="1"><stop stop-color="#052014"/><stop offset="1" stop-color="#052014" stop-opacity="0"/></linearGradient>
<mask id="fade"><rect width="360" height="104" fill="url(#edge)"/></mask>
</defs><g mask="url(#fade)">''')

def rect(x,y,w,h,c):
    art.append(f'<path fill="#{c}" d="M{x} {y}h{w}v{h}h-{w}z"/>')

def line(x,y,a,b,c):
    n = max(abs(a-x),abs(b-y),1)
    for i in range(n+1):
        rect(round(x+(a-x)*i/n),round(y+(b-y)*i/n),1,1,c)

dark,mid,teal,mint,yellow = "04190f","17523a","3f8f63","b4f2a2","ffb867"
art.append('<rect width="360" height="90" fill="url(#sky)"/>')
for i in range(90):
    x,y=rand(7,355),rand(16,66)
    rect(x,y,1,1,rng.choice([teal,teal,"5aa777","8fd694",mint]))
for x,y in [(52,37),(117,31),(200,19),(235,43),(318,23),(74,20),(286,20)]:
    rect(x-1,y,3,1,"7cc98a");rect(x,y-1,1,3,"7cc98a");rect(x,y,1,1,"efffd9")
for y in range(-27,28):
    w=round(sqrt(27**2-y**2))
    if y not in [5,10,15,16,21,22,23]:
        rect(265-w,53+y,w*2,1,"ffca7b" if y<-14 else "ffb162" if y<-5 else "ff9954" if y<5 else "ff7d50")
for x,y,c in [(15,54,mid),(102,47,"1b5c41"),(182,55,mid),(289,47,mid),(231,58,"1f6146"),(74,61,teal),(317,33,mid)]:
    for dx,dy,w in [(0,0,29),(6,-2,15),(10,-4,7),(27,0,9),(-5,2,12)]:
        rect(x+dx,y+dy,w,2,c)
for x in range(0,355,5):
    y=rand(62,78)
    rect(x,y,rand(6,11),90-y,"15503a")
    rect(x+1,y-2,2,2,"15503a")
    for j in range(3):rect(x+rand(0,4),y+rand(1,11),1,1,"33805a")
# TV tower
x=90
rect(x-1,32,3,54,mid);rect(x,10,1,65,teal);rect(x,9,1,1,"ff7951")
for y,w,h,c in [(24,1,10,teal),(30,2,3,dark),(35,5,2,teal),(37,6,3,dark),(38,5,1,mint),(40,4,2,mid),(43,7,2,dark),(45,5,1,teal),(46,3,2,mid)]:
    rect(x-w,y,2*w+1,h,c)
# Container cranes
for x,y in [(68,59),(212,51),(322,56)]:
    rect(x,y,2,36,dark);rect(x-6,y,29,2,dark);rect(x-5,y-3,6,3,dark)
    line(x,y,x+2,y-9,dark);line(x+2,y-9,x+19,y,dark);line(x+2,y-9,x-5,y,dark)
    rect(x+17,y,1,9,dark);rect(x+16,y+9,3,1,dark);rect(x+2,y-10,1,1,yellow)
    line(x+1,y+4,x+8,83,dark)
# church spires
for x,y in [(244,35),(300,45),(118,54)]:
    for i,w in [(0,0),(7,1),(14,2),(18,3),(20,2),(26,4),(29,3)]:
        rect(x-w,y+i,2*w+1,88-y-i,dark)
    rect(x,y+21,1,3,yellow);rect(x-1,y+31,3,3,"ff9e59");rect(x,y+31,1,2,dark)
    rect(x-1,y+2,3,1,dark)
for x in range(0,360,9):
    y=rand(73,85)
    rect(x,y,11,90-y,dark);rect(x+1,y-2,4,2,dark)
    for k in range(x+1,x+9,3):
        for j in range(y+2,88,3):
            rect(k,j,rand(1,2),1,rng.choice([mid,mid,mid,teal,yellow]))
# Elbphilharmonie
for x in range(34):
    y=round((61-5*((x-8)/8)**2) if x<16 else (65-14*((x-20)/13)**2))
    rect(254+x,y,1,87-y,dark);rect(254+x,y,1,1,"8fdc96")
    if x%3==1:
        for j in range(y+2,76,3):rect(254+x,j,1,2,rng.choice([teal,mid,"8fdc96"]))
rect(254,77,34,1,yellow)
for x in range(255,287,3):rect(x,80,1,3,mid)
# flying saucer and its passenger
art.append('<path d="M151 36h17l16 52h-49z" fill="url(#beam)"/>')
for i in range(24):rect(rand(149,170),rand(40,79),1,1, "7ec5a7")
for y,w,h,c in [(17,5,2,mint),(19,8,2,"66dab0"),(21,10,6,"38a894"),(24,11,4,"226466"),(27,15,2,mint),(29,20,2,"5dcaa4"),(31,23,3,dark),(34,19,2,"267473"),(36,13,2,dark),(37,8,2,mint)]:
    rect(160-w,y,2*w,h,c)
rect(154,21,3,2,"c0ffdb");rect(152,23,2,2,mint)
for x in range(141,181,6):rect(x,32,3,1,yellow)
for y,row in enumerate(["            x x","   xxx     xxxx","x xwwxxxxxxwwxx"," xxwwwwxxwwxwww","  xxwwwwwwwwxxx","  xwwxxwwwxx","  xxxxwwxxx","  x  x  x x"," x   x x   x"]):
    for x,c in enumerate(row):
        if c!=' ':rect(152+x,53+y,1,1,dark if c=='x' else "c5ffde")
for x,y in [(150,45),(163,48),(156,67),(167,69),(148,60),(173,73)]:
    rect(x,y,1,3,mint)
rect(0,87,360,4,dark)
art.append('<rect y="91" width="360" height="13" fill="url(#water)"/>')
for i in range(138):
    x,y=rand(1,354),rand(91,103)
    rect(x,y,rand(2,13),1,rng.choice([mid,mid,"1e6044",dark]))
for x,c in [(260,"e88450"),(160,"8fdc96"),(89,"4f9d6d"),(278,"f3b169")]:
    for y in range(91,104,2):
        rect(x+rand(-9,6),y,rand(3,13),1,c if y<99 else teal)
art.append('</g></svg>')
(Path(__file__).resolve().parents[1]/'public'/'skyline.svg').write_text(''.join(art))
