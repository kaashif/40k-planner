"""uv run --with reportlab python scripts/custodes-priority.py"""
from math import comb, atan2, cos, sin
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit

out = Path(__file__).resolve().parents[1]/'public/matchups/custodes-priority.pdf'
c = Canvas(str(out), pagesize=(842,595), invariant=1)
c.setTitle('Monster Mash  |  Take and Hold vs Priority Assets')
navy, blue, red, green, gold, ink = ['#112D40','#195C97','#A74336','#006957','#F9C65F','#1A3444']
def fill(col): c.setFillColor(HexColor(col))
def label(x,y,msg,size=11,col=ink,bold=False,center=False):
    fill(col)
    c.setFont('Helvetica-Bold' if bold else 'Helvetica',size)
    (c.drawCentredString if center else c.drawString)(x,595-y,msg)
def para(x,y,msg,width=387,size=11.4):
    lines=simpleSplit(msg,'Helvetica',size,width)
    for j,line in enumerate(lines): label(x,y+j*14,line,size)
    return y+len(lines)*14
def box(x,y,w,h,col):
    fill(col);c.rect(x,595-y-h,w,h,fill=1,stroke=0)
def badge(x,y,n):
    fill(gold);c.setStrokeColor(HexColor(navy));c.setLineWidth(1.5)
    c.circle(x,595-y,10,fill=1)
    label(x,y+3.7,str(n),11,navy,True,True)
def header(k,title):
    box(0,0,842,595,'#FCFBF7');box(0,0,842,61,navy)
    label(24,21,'MONSTER MASH    /    TAKE AND HOLD     vs     CUSTODES    /    PRIORITY ASSETS',10,gold,True)
    label(24,48,title,21,'#FFFFFF',True)
    label(786,41,k,21,gold,True,True)
def footer(links):
    box(0,564,842,31,navy)
    x=23
    for name,url in links:
        label(x,583,name,9.5,'#FFFFFF',True)
        w=c.stringWidth(name,'Helvetica-Bold',9.5)
        c.linkURL(url,(x,6,x+w,24),relative=0)
        x+=w+23
    assert x<849,x
    c.showPage()
wiki='https://wahapedia.ru/wh40k11ed/'
core=wiki+'the-rules/core-rules/'
mission=wiki+'the-rules/warhammer-event-companion/'
cust=wiki+'factions/adeptus-custodes/'
daemon=wiki+'factions/chaos-daemons/'
vod='https://www.youtube.com/watch?v=6RpQQeGGKoQ&t=35730s'
vod2='https://www.youtube.com/watch?v=b9ZfIN7i8_0&t=11350s'
# Tactical sketches in inches. Ordered polygons are our home, near centre,
# expansion, far expansion, enemy home and far centre.
layouts=[
('A','Hold the diagonal and turn left',
[(0,0),(44,0),(0,30)],[(44,60),(0,60),(44,30)],
['27,48 39,48 39,55 27,55','18,33 30,33 18,41','3,45 13,39 17,45 7,51','27,15 37,9 41,15 31,21','5,5 17,5 17,12 5,12','14,27 26,19 26,27'],
[(21,51,-34),(34,40,-34),(34,30,90),(10,30,90),(10,20,-34),(23,9,-34),(7,35,0),(37,25,0)],
dict(H=(33,52),P=(13,54),B=(25,48),L=(31,44),S=(42,33)),
[(27,22.75),(29.6,21),(32.2,19.2)],[(11,48),(37,20),(25,37)],
['Hold the bottom-right footprint. Fan out behind it to deny an Annihilator or Allarus drop. Keep at least one Hound inside.',
'Start on the lower-left tip of blue, opposite the sloping expansion. Move 6" toward its back edge. Re-roll the Advance if the diagonal makes it too far.',
'Run the three bases parallel to the red diagonal above the centre. Cover the Scout route onto their upper-right expansion. Slide along the line if the Sisters deploy further left.',
'Start at the far-right tip. Measure to the lower corner of their expansion. A straight 14" move is tight. Advance to steal it only if you can survive or deny points.',
'Keep both behind the blue diagonal. The lines are about 24.8" apart. Leave 2" behind yours if Trajann leads. On turn two push Be’lakor toward the lower triangle and angle the Lord right.']),
('B','Split their attention across the long front',
[(0,0),(44,0),(44,18),(0,18)],[(0,42),(44,42),(44,60),(0,60)],
['26,46 38,46 38,53 26,53','18,33 32,33 28,40','3,30 10,30 10,41 3,41','34,19 41,19 41,30 34,30','6,7 18,7 18,14 6,14','12,27 16,20 26,27'],
[(17,46,0),(8,49,0),(35,39,90),(15,38,0),(28,14,0),(35,11,0),(9,21,90),(29,22,0)],
dict(H=(32,50),P=(6,45),B=(22,49),L=(30,46.5),S=(40,44)),
[(33.5,27.2),(36.5,27.2),(39.5,27.2)],[(6,39),(40,29.5),(26,37)],
['Hold the lower-right ruin. Spread along its rear edge with room to keep coherency. Keep the right board edge screened when the Screamers leave.',
'Line up directly below the left expansion. Get the front rank inside it on turn one. Keep the Bilepiper out of the front rank and measure his 6" aura from his base.',
'Place the bases across the right expansion, parallel to red. This blocks the direct Scout move from the top. If Sisters deploy centrally, shift left to cover the gap by the small ruin.',
'Use the extreme right lane around the vertical wall. Put the lead base close to the line if safe. The 12" gap from blue to the expansion leaves little margin for detours.',
'The deployment lines are 24" apart. Leave more than 2" behind blue if Trajann leads. Stage as a pair by home, then move Be’lakor toward the near triangle and shoot through the right lane.']),
('C','Win the lower flank and guard the short crossing',
[(0,0),(12,0),(12,60),(0,60)],[(32,0),(44,0),(44,60),(32,60)],
['33,32 40,32 40,44 33,44','15,31 29,33 29,35 19,39','14,44 21,44 21,55 14,55','23,5 30,5 30,17 23,17','4,16 11,16 11,28 4,28','15,25 26,21 29,29 15,27'],
[(28,51,60),(29,48,-28),(9,34,-62),(8,50,70),(35,26,-64),(36,13,70),(16,9,65),(15,14,-25)],
dict(H=(39,38),P=(35,54),B=(40.5,29),L=(40.5,21),S=(34,8)),
[(21.2,8),(21.2,11),(21.2,14)],[(20,54),(28,9),(26,34)],
['Anchor the right side of home. Keep the nearest bases beyond x = 38" if Allarus can charge down this lane. Measure from the left board edge.',
'Start low on the right. The bottom expansion is 11" from your line even before detours. Advance with the re-roll and plan to finish the crossing on turn two.',
'Set up vertically just left of the top expansion. Block the straight Scout route from the left. If the Sisters face your natural instead, mirror this screen down to the bottom lane.',
'The top expansion is close. Stage beside the upper wall and wait for the Sisters to commit. If exposed to Allarus, deploy deeper on the right and exploit the short crossing.',
'The gap is just 20". Put the nearest edge of each monster more than 6" behind blue for safety. Move left together on turn two. Keep the lower triangle open for the GUO.'])]
for letter,title,enemy,ours,areas,walls,units,nurglings,ends,tips in layouts:
    header('0'+str(ord(letter)-64),letter+'   /   '+title)
    def xy(pt): return (25+7.35*pt[0],595-80-7.35*pt[1])
    def poly(points,color,stroke='#A3B1B4'):
        p=c.beginPath();p.moveTo(*xy(points[0]))
        for pt in points[1:]:p.lineTo(*xy(pt))
        p.close();fill(color);c.setStrokeColor(HexColor(stroke));c.setLineWidth(.85);c.drawPath(p,fill=1)
    poly([(0,0),(44,0),(44,60),(0,60)],'#F2EDE3')
    poly(enemy,'#F5D7CB',red);poly(ours,'#D0E4F6',blue)
    for n,area in enumerate(areas):
        poly([tuple(map(int,a.split(','))) for a in area.split()], '#AADACA',green)
    for x,y,angle in walls:
        c.saveState();c.translate(*xy((x,y)));c.rotate(-angle)
        fill('#849298');c.rect(-21,-6,42,12,stroke=0,fill=1)
        fill('#465C65');c.rect(-16,-1.6,32,3.2,stroke=0,fill=1);c.restoreState()
    # Distances normal to the opposing deployment line, measured from base edges.
    def distance(x,y):
        return {'A':(30*x+44*y-1320)/(30**2+44**2)**.5,'B':y-18,'C':x-12}[letter]
    from math import dist
    radius=20/25.4
    assert all(distance(*pt)-radius>8 for pt in nurglings)
    assert all(2*radius<=dist(a,b)<=2*radius+2 for a,b in zip(nurglings,nurglings[1:]))
    assert all(distance(*units[k])-50/25.4>26 for k in ('B','L'))
    assert dist(units['B'],units['L'])<6+100/25.4
    c.saveState()
    clip=c.beginPath();clip.rect(25,595-521,44*7.35,60*7.35);c.clipPath(clip,stroke=0)
    c.setStrokeColor(HexColor('#9B4531'));c.setLineWidth(1);c.setDash(3,2)
    for pt in nurglings:
        c.circle(*xy(pt),(8+radius)*7.35,stroke=1)
    c.restoreState()
    for start,end in zip([units['P'],units['S'],units['B']],ends):
        x,y=xy(start);u,v=xy(end);a=atan2(v-y,u-x)
        c.saveState();c.translate(x,y);c.rotate(a*180/3.14159265)
        length=((u-x)**2+(v-y)**2)**.5
        c.setStrokeColor(HexColor(navy));c.setLineWidth(2.4)
        c.line(0,0,length,0);c.line(length-6,3.5,length,0);c.line(length-6,-3.5,length,0);c.restoreState()
    for pt in nurglings:
        fill(red);c.circle(*xy(pt),radius*7.35,fill=1,stroke=0)
    x,y=xy(nurglings[1]);label(x,595-y+2.6,'N',7,'#FFFFFF',True,True)
    names=['H    Flesh Hounds on home','P    Plaguebearers + Sloppity to your natural','N    Nurglings block Scouts 7"','S    Screamers threaten their natural','B + L    Be’lakor and Lord of Change']
    for k,pt in units.items():
        x,y=xy(pt);badge(x,595-y,k)
    label(25,539,'Blue deploys here. Rotate 180 degrees if you play red.',10,navy,True)
    label(25,553,'Green = objectives. Dashed circles = 8" from Nurgling bases.',9)
    for j,(name,msg) in enumerate(zip(names,tips)):
        y=89+74*j
        label(369,y,name,13,navy,True)
        assert para(369,y+16,msg,450,11.2)<=y+60,(letter,j)
    box(368,451,452,104,'#E2F0EA')
    label(380,470,'DEEP STRIKE    /    910 of 1,000 points',11,green,True)
    para(380,487,'GUO 285 on the near triangle. Skarbrand 330 opposite the exposed tank or Allarus. Bloodcrushers + Skullmaster 295 on the open flank. Check room for all seven bases. Bring them in from round two, with room to defer a blocked drop to round three.',426,11)
    label(380,545,'Positions are guides. Measure from actual bases and check solid walls.',10,navy,True)
    footer([('Exact layout '+letter, wiki+'img/maps/layouts/'+str(ord(letter)-31)+'_Take_and_Hold_vs_Priority_Assets_Layout_'+letter+'.png'),('Event Companion',mission),('Core 20, 24',core),('Witchseekers',cust+'Witchseeker-Squad'),('Nurglings',daemon+'Nurglings'),('Plaguebearers',daemon+'Plaguebearers')])
def binom(n,p,k):
    return comb(n,k)*p**k*(1-p)**(n-k)
def kill(n,h,fail=.5,reroll=False,wounds=10):
    # One defender save re-roll if there is a failure. Each failed save deals six.
    def fnp(m):
        return sum(binom(m*6,2/3,j) for j in range(wounds,6*m+1))
    return sum(binom(n,h*5/6*fail,k)*(fnp(k) if not reroll else
               fail*fnp(k)+(1-fail)*fnp(k-1)) for k in range(1,n+1))
def guards(n,p,per):
    return [sum(binom(n,p,k) for k in range(i*per,n+1)) for i in (1,2,3)]
def pct(p):return f'{100*p:.1f}%'
header('04','Skarbrand   /   Strike profile and Epic Challenge')
label(24,85,'Three full Allarus with Trajann attached',15,navy,True)
para(24,104,'Use the strike profile. Each failed 4++ kills one 6W Allarus. Sweep needs three failures per model. With no modifiers, strike averages 2.51 dead and sweep averages just 0.85. Removing three vexilla-buffed Allarus takes 9 OC off the objective.',790)
label(24,153,'Without Precision',13,green,True)
label(446,153,'Epic Challenge   /   1 CP',13,green,True)
para(24,170,'Expected bodyguard kills and chance to kill at least two or all three. No defensive re-rolls.',370,10.8)
para(446,170,'Chance to kill Trajann from 10W through his 5+++ with strike. RR columns include one enemy save re-roll.',368,10.8)
def table(x,y,widths,rows):
    for j,row in enumerate(rows):
        box(x,y+j*23,sum(widths),23,navy if not j else ('#E0EFEB' if j%2 else '#EFF2F4'))
        pos=x
        for v,w in zip(row,widths):
            label(pos+6,y+15+j*23,v,10,'#FFFFFF' if not j else navy,True)
            pos+=w
hits=[('Normal',5/6),('Shadow Lord',35/36),('Kaptaris',2/3),('Both',7/9)]
left=[['Strike','Mean','2+ dead','3 dead']]
right=[['Strike','4++','4++ RR','3++','3++ RR']]
for name,h in hits:
    g=guards(9,h*5/12,1)
    left.append([name,f'{sum(g):.2f}',pct(g[1]),pct(g[2])])
    right.append([name]+[pct(kill(9,h,f,r)) for f in (.5,1/3) for r in (False,True)])
table(24,199,[143,65,79,85],left)
table(446,199,[108,60,70,60,70],right)
label(24,337,'Make the decision after their defensive choices',14,navy,True)
para(24,356,'At the start of EITHER player’s Fight phase, watch for Kaptaris (-1 to hit if readied) and Moment Shackle (3++ on Trajann or +3 axe attacks). Spend 1 CP just after selecting Skarbrand to fight if Trajann is visible and killing him matters more than the objective. If Trajann is alone, attack him directly for free.',380,11)
para(24,440,'At 1-7 wounds, Skarbrand has 11 strikes. Against Trajann with his normal 4++, that is '+pct(kill(11,5/6))+' to kill, or '+pct(kill(11,35/36))+' with Shadow Lord. If Trajann has only 6W left, nine normal strikes kill him '+pct(kill(9,5/6,wounds=6))+' of the time. No Kaptaris or save re-roll here.',380,11)
label(446,337,'Budget for the charge',14,navy,True)
para(446,356,'From just over 6" away, roll 7+ (58.3%) or 82.6% with a full charge re-roll. From just over 8", roll 9+ (27.8%) or 47.8% with the re-roll. Allow room for the base and a legal path. With a 7+ charge and no re-rolls, the normal chance to reach and kill Trajann is '+pct(kill(9,5/6)*21/36)+'.',368,11)
para(446,440,'Assumptions: Skarbrand fights once with his own aura, 9 strikes at 2+ to hit and 2+ to wound, AP -4 and damage 6. Shadow Lord re-rolls hit rolls of 1 within 6". Kaptaris changes hits to 3+. No other modifiers. Each player can normally target a unit with only one stratagem per phase.',368,11)
footer([('Core 05, 11, 15, 24',core),('Skarbrand',daemon+'Skarbrand'),('Trajann',cust+'Trajann-Valoris'),('Allarus',cust+'Allarus-Custodians'),('Kaptaris',cust),('Terminators   3:09:10',vod2)])
assert round(sum(guards(17,5/24,3)),2)==.85
header('05','Win the third objective and make them leave it')
def section(x,y,title,body):
    label(x,y,title,14,green,True)
    stop=para(x,y+19,body,375,11.5)
    assert stop<y+143,(title,stop)
section(25,91,'01    Open with Wreathed in Shadows',
    'Keep the Lord of Change within 6" of Be’lakor. While Wreathed is active, enemy models must be within 18" to shoot those units. Check the tank’s position after it moves. The Caladius Annihilator can Deep Strike, so screen behind the monsters too. If the tank has no shot, let it sit. If it holds a scoring lane, threaten it with Skarbrand or Screamers rather than sending both.')
section(25,241,'02    Keep home and make your natural sticky',
    'Hold home with Hounds. Hold your expansion with Plaguebearers until the end of YOUR next Command phase to make it sticky. Secure the near centre with the GUO. If both sides hold three, you get 5 VP at your main check and 4 at turn end. Flip one of theirs for a 4-2 split before your check and the same turn can pay 13 VP instead of 9.')
section(25,391,'03    Deny the Custodes action',
    'Secure Asset begins in THEIR Shooting phase on a non-home objective. They need control at the end of THEIR turn for 4 VP. Beat their OC before then. Engaging them can fail to stop the action because Conservai permits it. They also score 2 VP for destroying a unit that began their turn on a central objective. Keep expendable screens off the triangle when possible.')
section(443,91,'04    Make the Allarus commit first',
    'Guardians of the Throne can spend 1 CP to advance and charge. Allarus move 7" and get +1 to wound tougher targets in melee. Calistus can let them move through models, so leave depth behind the Nurglings. Keep Skarbrand and the Crushers offset. If Allarus can only charge one threat, the other can hit back. Lions of the Emperor’s pickup and damage reduction do not apply here.')
section(443,241,'05    Bring the countercharge',
    'Start Skarbrand in Deep Strike. From round 2, Rapid Ingress for 1 CP at the end of THEIR Movement phase can set up your next move. Deep Strike more than 8" away, or more than 6" if wholly in existing Shadow via Warp Rifts. During YOUR Movement phase, Denizens can buy the shorter drop. Never count his own arriving aura.')
section(443,391,'06    Save a way to reach their home',
    'At Nailhammer, watch Be’lakor reposition near the last Sister at 9:55:30. The players identify losing home as decisive at 10:05:20. For this mission, save Screamers or a Realm of Chaos pickup to threaten the 5 VP battle-end bonus. In the second VOD at 3:09:10, the players discuss the Terminators’ ingress and shooting. Both games predate the December update. Use them for positioning.')
footer([('Secure Asset',mission),('Guardians',cust),('Caladius',cust+'Caladius-Annihilator-Grav-Tank'),('Warp Rifts',daemon),('Nailhammer   9:55:30',vod),('Debrief   10:05:20',vod.split('&')[0]+'&t=36320s'),('Second VOD   3:09:10',vod2)])
header('06','If they deploy on the line')
section(25,91,'01    Block the Sisters before the roll-off',
    'If they show the Witchseekers, place Nurglings opposite them. If you must commit first, cover the approach to their expansion. Infiltrators must set up more than 8" horizontally from their deployment zone and all enemy units. Put the nearest base edges about 8.5" from the line. Space the 40 mm centres 3" apart. Check the actual terrain and every base.')
section(25,241,'02    Check the ends of the screen',
    'Witchseekers can Scout up to 7" but must finish more than 8" from every Nurgling. On the straight approach, an 8.5" gap leaves less than half an inch of forward Scout movement. They can still go around or stay still. The restriction ends after Scouts. Slide the screen along the line if needed. Leave room for the Screamers to land unengaged.')
section(25,391,'03    Decide whether to commit Screamers',
    'Move 14" normally or 12" if taking to the skies. Declare that choice before moving. After a Normal move over the Sisters, roll one die per Screamer for Slashing Dive. Each 4+ deals one mortal wound. Advancing gives up the dive. Three Screamers have only 3 OC, so count enemy models before going in. Hold back if Allarus can take them for free.')
section(443,91,'04    Respect the 1 CP advance and charge',
    'Guardians of the Throne can use Unlimited Endurance at the end of an Advance in THEIR Movement phase. The unit can shoot with Assault and charge. A readied unit can also use Calistus to pass through models during that Advance. It cannot finish engaged. The Scout screen alone will not protect your monsters.')
section(443,241,'05    Measure the nearest base, not its centre',
    'Allarus can cover 7" + D6 + 2D6. With no re-rolls, a clear 20" gap gives a 25.9% chance to reach you. At 22" or 24" it is 9.3% or 1.9%. A leading Trajann moves 8" if coherent. At 20", 22" and 24" he has 37.5%, 16.2% and 4.6%. Stay over 25" from Allarus and over 26" from Trajann to rule out both.')
section(443,391,'06    Stage for turn two',
    'Hounds stay home. Push the led Plaguebearers onto your expansion. Take a third objective with Be’lakor only if the return charge is poor. Holding three scores 4 VP at the end of YOUR turn. From round two, holding two scores 5 VP and holding more adds 4 at the end of YOUR Command phase (end of YOUR turn in round five). Enemy home adds 5 VP at battle end.')
footer([('Core 03, 09, 11, 24',core),('Guardians and Calistus',cust),('Allarus',cust+'Allarus-Custodians'),('Trajann',cust+'Trajann-Valoris'),('Screamers',daemon+'Screamers'),('Mission',mission)])
c.save()
