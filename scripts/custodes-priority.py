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
[(33,52),(23,35),(10,46),(34,14),(11,8)],[(29,46),(13,54),(38,32),(24,12)],
['Deploy Plaguebearers on home. Keep the Lord of Change on the right with an angle up the diagonal. Cover both with Wreathed if the tank can see them.',
'Stage the GUO behind the diagonal. Step onto the near triangle with its rear edge protected. Leave Skarbrand a route around the wall for the countercharge.',
'Send the Hounds up the lower-left lane. Touch the near edge of the expansion with OC. Screen beyond it with Nurglings if enemy deployment allows.',
'If Trajann walks left, pressure the upper-right expansion with Screamers. Use the Lord of Change to clear its holders before their next turn.',
'If the left lane opens, use the longer flank to threaten home. If both expansions are yours, stay put and preserve the three-objective score.']),
('B','Split their attention across the long front',
[(0,0),(44,0),(44,18),(0,18)],[(0,42),(44,42),(44,60),(0,60)],
['26,46 38,46 38,53 26,53','18,33 32,33 28,40','3,30 10,30 10,41 3,41','34,19 41,19 41,30 34,30','6,7 18,7 18,14 6,14','12,27 16,20 26,27'],
[(17,46,0),(8,49,0),(35,39,90),(15,38,0),(28,14,0),(35,11,0),(9,21,90),(29,22,0)],
[(32,50),(25,35),(6,35),(38,25),(12,10)],[(25,44),(6,45),(39,43),(7,24)],
['Make home sticky with Plaguebearers. Leave a rear screen against Allarus. Put Be’lakor between the GUO and Lord of Change if the Caladius has a lane.',
'The near triangle is close to your line. Use the GUO to reach it, then keep Bloodcrushers behind the front edge until a countercharge wins the objective.',
'Start Hounds opposite the left expansion. Bring the Bilepiper unit across after home is safe. The low wall makes a direct route awkward for large bases.',
'If the tank camps the right lane, keep Screamers hidden. If it moves away, use their 14" move to threaten the far expansion or set up a later charge.',
'From the left expansion, look up the flank for a late home steal. Keep the GUO on the near triangle if losing it would give away a third objective.']),
('C','Win the lower flank and guard the short crossing',
[(0,0),(12,0),(12,60),(0,60)],[(32,0),(44,0),(44,60),(32,60)],
['33,32 40,32 40,44 33,44','15,31 29,33 29,35 19,39','14,44 21,44 21,55 14,55','23,5 30,5 30,17 23,17','4,16 11,16 11,28 4,28','15,25 26,21 29,29 15,27'],
[(28,51,60),(29,48,-28),(9,34,-62),(8,50,70),(35,26,-64),(36,13,70),(16,9,65),(15,14,-25)],
[(37,38),(22,34),(17,50),(27,11),(7,22)],[(32,37),(34,55),(34,9),(11,42)],
['Blue deploys on the right. Anchor home with Plaguebearers. Stage Be’lakor and the GUO toward the middle, protecting the short approach to home.',
'Use the lower triangle as your first central objective. Send the GUO toward its right tip. Keep Skarbrand offset so Trajann cannot tag both at once.',
'Start Hounds low on the right. Go around the angled ruins to the bottom expansion. Keep the Bloodcrushers free to punish anything crossing from the left.',
'Hold Screamers high on the right. When Allarus commit low, move onto the top expansion if you can beat the OC there. Otherwise preserve the unit.',
'The red home is a short crossing from the upper centre. Check for an empty edge after their last move before spending CP to reposition.'])]
for letter,title,enemy,ours,areas,walls,spots,starts,tips in layouts:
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
    for start,end in zip(starts,spots[1:]):
        x,y=xy(start);u,v=xy(end);a=atan2(v-y,u-x)
        c.saveState();c.translate(x,y);c.rotate(a*180/3.14159265)
        length=((u-x)**2+(v-y)**2)**.5-11
        c.setStrokeColor(HexColor(navy));c.setLineWidth(2.8)
        c.line(0,0,length,0);c.line(length-7,4,length,0);c.line(length-7,-4,length,0);c.restoreState()
    for j,pt in enumerate(spots):
        x,y=xy(pt);badge(x,595-y,j+1)
    label(25,540,'BLUE   Daemons      RED   Custodes      GREEN   Objectives',10,navy,True)
    label(25,554,'Rotate 180° if playing red. Arrows show intent over several turns.',9)
    for j,(name,msg) in enumerate(zip(['Secure home','Hold the near centre','Claim the third objective','Pressure their action','Round five opportunity'],tips)):
        y=92+74*j
        badge(380,y-4,j+1);label(398,y,name,14,navy,True)
        assert para(398,y+16,msg,415,11.2)<=y+60
    box(368,452,452,103,'#E2F0EA')
    label(380,471,'INESCAPABLE DOMINION    /    Your primary',11,green,True)
    para(380,488,'End of YOUR turn, every round: 4 VP for holding three or more. From round 2, end of YOUR Command phase (end of YOUR turn in round 5): 5 VP for two or more, plus 4 VP for holding more than them. Enemy home is worth 5 VP at battle end.',426,11)
    label(380,545,'Count OC inside the terrain footprint. Nurglings have OC 0.',10,navy,True)
    footer([('Schematic only   /   Check exact layout '+letter, wiki+'img/maps/layouts/'+str(ord(letter)-31)+'_Take_and_Hold_vs_Priority_Assets_Layout_'+letter+'.png'),('Event Companion',mission),('Core 14',core),('Daemons',daemon),('Custodes',cust),('Nailhammer   9:55:30',vod)])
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
    'Keep the GUO and Lord of Change within 6" of Be’lakor. While Wreathed is active, enemy models must be within 18" to shoot those units. Check the tank’s position after it moves. The Caladius Annihilator can Deep Strike, so screen behind the monsters too. If the tank has no shot, let it sit. If it holds a scoring lane, threaten it with Skarbrand or Screamers rather than sending both.')
section(25,241,'02    Make home sticky, then count to three',
    'End of YOUR Command phase: use Plaguebearers to keep home under your control. Screen the approach while Allarus are in reserve. Use the GUO and Hounds to claim two more objectives. If both sides hold three, you get 5 VP at your main check and 4 at turn end. Flip one of theirs for a 4-2 split before your check and the same turn can pay 13 VP instead of 9.')
section(25,391,'03    Deny the Custodes action',
    'Secure Asset begins in THEIR Shooting phase on a non-home objective. They need control at the end of THEIR turn for 4 VP. Beat their OC before then. Engaging them can fail to stop the action because Conservai permits it. They also score 2 VP for destroying a unit that began their turn on a central objective. Keep expendable screens off the triangle when possible.')
section(443,91,'04    Make the Allarus commit first',
    'Guardians of the Throne can spend 1 CP to advance and charge. Allarus move 7" and get +1 to wound tougher targets in melee. Calistus can let them move through models, so leave depth behind the Nurglings. Keep Skarbrand and the Crushers offset. If Allarus can only charge one threat, the other can hit back. Lions of the Emperor’s pickup and damage reduction do not apply here.')
section(443,241,'05    Bring the countercharge',
    'Default to staging Skarbrand behind cover. If you cannot hide him, keep him in reserve. From round 2, Rapid Ingress for 1 CP at the end of THEIR Movement phase can set up your next move. Deep Strike more than 8" away, or more than 6" if wholly in existing Shadow via Warp Rifts. During YOUR Movement phase, Denizens can buy the shorter drop. Never count his own arriving aura.')
section(443,391,'06    Save a way to reach their home',
    'At Nailhammer, watch Be’lakor reposition near the last Sister at 9:55:30. The players identify losing home as decisive at 10:05:20. For this mission, save Hounds or a Realm of Chaos pickup to threaten the 5 VP battle-end bonus. In the second VOD at 3:09:10, the players discuss the Terminators’ ingress and shooting. Both games predate the December update. Use them for positioning.')
footer([('Secure Asset',mission),('Guardians',cust),('Caladius',cust+'Caladius-Annihilator-Grav-Tank'),('Warp Rifts',daemon),('Nailhammer   9:55:30',vod),('Debrief   10:05:20',vod.split('&')[0]+'&t=36320s'),('Second VOD   3:09:10',vod2)])
c.save()
